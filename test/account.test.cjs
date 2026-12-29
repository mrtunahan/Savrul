'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { pathToFileURL } = require('node:url');
const express = require('../server/signal/node_modules/express');
const { createRank } = require('../server/signal/rank');
const { providers } = require('../server/signal/auth');
const google = '123-test.apps.googleusercontent.com', apple = 'com.savrul.oyun';
const env = { GOOGLE_WEB_CLIENT_ID: google, APPLE_TEAM_ID: 'example', APPLE_KEY_ID: 'example', APPLE_PRIVATE_KEY_FILE: 'unused' };
let jose, rsa;
before(async t => {
  jose = await import(pathToFileURL(require.resolve('jose', { paths: [path.resolve(__dirname, '../server/signal')] })).href);
  rsa = await jose.generateKeyPair('RS256');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-apple-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pair = await jose.generateKeyPair('ES256', { extractable: true });
  env.APPLE_PRIVATE_KEY_FILE = path.join(dir, 'key.p8');
  fs.writeFileSync(env.APPLE_PRIVATE_KEY_FILE, await jose.exportPKCS8(pair.privateKey));
});
const signed = (nonce, name, sub, extra = {}) => new jose.SignJWT({
  nonce, sub, iss: name === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com',
  aud: name === 'google' ? google : apple, exp: Math.floor(Date.now() / 1000) + 120, ...extra
}).setIssuedAt().setProtectedHeader({ alg: 'RS256' }).sign(rsa.privateKey);

async function setup(t, provider) {
  let time = Date.now(), server;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-login-'));
  const file = path.join(dir, 'rank.json');
  const keys = { google: rsa.publicKey, apple: rsa.publicKey };
  provider ||= providers(env, keys);
  let rank;
  async function start() {
    if (server) { rank.flush(); server.close(); }
    rank = createRank({ file, now: () => time, provider });
    const app = express();
    app.use('/api/rank', rank.api);
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
  }
  await start();
  t.after(() => { rank.flush(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const call = async (url, body) => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + '/api/rank/' + url, {
      method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    return { status: r.status, ...await r.json() };
  };
  async function proof(sub, provider = 'google', purpose = 'login', extra) {
    const { nonce } = await call('auth/challenge', { provider, purpose });
    return { provider, nonce, idToken: await signed(nonce, provider, sub, extra) };
  }
  return { call, proof, file, start, advance: ms => { time += ms; }, db: () => rank._db() };
}

test('kimlik ayarları eksikken giriş kapalı, misafir kimliği çalışır', async t => {
  const { call } = await setup(t, providers({}));
  assert.deepEqual(await call('auth/config'), { status: 200, apple: false, googleClientId: null });
  assert.equal((await call('auth/challenge', { provider: 'google', purpose: 'login' })).status, 403);
  assert.ok((await call('hello', {})).key);
});

test('Google misafir skorunu ve ligi taşır, oturumları ve tekrar girişi ayırır', async t => {
  const { call, proof, db, file, advance, start } = await setup(t);
  const guest = await call('hello', {});
  db().all[1][guest.id] = 5;
  await call('league/me', guest);
  db().league.p[guest.id] = { lp: 320, peak: 320, games: 1, wins: 1 };
  const first = await proof('provider-subject');
  const a = await call('auth/login', { ...first, guest, name: 'Ece' });
  assert.equal(a.id, guest.id);
  assert.equal(a.adopted, true);
  assert.equal((await call('auth/login', first)).status, 401);
  assert.equal((await call('league/me', guest)).status, 401);
  assert.equal((await call('forget', a)).status, 403);
  const stored = fs.readFileSync(file, 'utf8');
  for (const secret of ['provider-subject', first.idToken, a.key]) assert.ok(!stored.includes(secret));
  await start();
  const other = await call('hello', {});
  const b = await call('auth/login', { ...await proof('provider-subject'), guest: other, name: 'Başka' });
  assert.equal(b.id, a.id);
  assert.equal(b.name, 'Ece');
  assert.notEqual(a.key, b.key);
  assert.equal((await call('league/me', b)).lp, 320);
  assert.equal(db().all[1][b.id], 5);
  assert.equal((await call('league/me', other)).status, 200);
  assert.equal((await call('auth/logout', a)).status, 200);
  assert.equal((await call('auth/me', a)).status, 401);
  assert.equal((await call('auth/me', b)).status, 200);
  advance(31 * 864e5);
  assert.equal((await call('auth/me', b)).status, 401);
});

test('yanlış hedef, sağlayıcı, süre, imza ve tek kullanımlık değer reddedilir', async t => {
  const { call, proof, advance } = await setup(t);
  for (const extra of [{ aud: 'wrong' }, { iss: 'unknown' }, { exp: 1 }, { nonce: 'invalid' }, { sub: '' }]) {
    assert.equal((await call('auth/login', await proof('one', 'google', 'login', extra))).status, 401);
  }
  const invalid = await proof('one');
  invalid.idToken = invalid.idToken.slice(0, -12) + 'unverifiable';
  assert.equal((await call('auth/login', invalid)).status, 401);
  const late = await proof('one');
  advance(301000);
  assert.equal((await call('auth/login', late)).status, 401);
  const guest = await call('hello', {});
  assert.equal((await call('auth/login', { ...await proof('one'), guest: { id: guest.id, key: 'wrong' } })).status, 409);
  assert.equal((await call('league/me', guest)).status, 200);
});

test('hesap silme aynı sağlayıcıdan yeni onay ister, diğer oturumlar da kapanır', async t => {
  const { call, proof, db } = await setup(t);
  const a = await call('auth/login', await proof('one'));
  const b = await call('auth/login', await proof('one'));
  const other = await call('auth/login', await proof('one', 'apple'));
  assert.notEqual(a.id, other.id);
  for (const invalid of [await proof('one'), await proof('two', 'google', 'delete')]) {
    assert.equal((await call('auth/delete', { ...a, ...invalid })).status, 403);
  }
  assert.ok(db().players[a.id]);
  const valid = await proof('one', 'google', 'delete');
  assert.equal((await call('auth/delete', { ...a, ...valid })).status, 200);
  assert.equal((await call('auth/me', b)).status, 401);
  assert.equal(db().players[a.id], undefined);
  assert.equal((await call('auth/me', other)).status, 200);
});

test('Apple izni iptal edilmezse hesap silinmez, başarılı iptalde belirteç saklanmaz', async t => {
  const pair = await jose.generateKeyPair('ES256', { extractable: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-apple-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'test.p8');
  fs.writeFileSync(file, await jose.exportPKCS8(pair.privateKey));
  let token, fail = true;
  const urls = [];
  const provider = providers({ ...env, APPLE_PRIVATE_KEY_FILE: file }, { apple: rsa.publicKey }, async (url, { body }) => {
    urls.push(url);
    await jose.jwtVerify(body.get('client_secret'), pair.publicKey, { issuer: 'example', subject: apple, audience: 'https://appleid.apple.com' });
    if (url.endsWith('/token')) return Response.json({ id_token: token, refresh_token: 'temporary-apple-secret' });
    assert.equal(body.get('token'), 'temporary-apple-secret');
    return new Response(null, { status: fail ? 500 : 200 });
  });
  const ctx = await setup(t, provider);
  const login = await ctx.call('auth/login', await ctx.proof('apple-sub', 'apple'));
  assert.equal(login.provider, 'apple');
  for (fail of [true, false]) {
    const fresh = await ctx.proof('apple-sub', 'apple', 'delete');
    token = fresh.idToken;
    const res = await ctx.call('auth/delete', { ...login, ...fresh, code: 'code' });
    assert.equal(res.status, fail ? 503 : 200);
    assert.equal(!!ctx.db().players[login.id], fail);
    assert.ok(!fs.readFileSync(ctx.file, 'utf8').includes('temporary-apple-secret'));
  }
  assert.deepEqual(urls.slice(-2), ['https://appleid.apple.com/auth/token', 'https://appleid.apple.com/auth/revoke']);
});

test('geçersiz Apple anahtarı yalnız Apple girişini kapatır', () => {
  const config = providers({ ...env, APPLE_PRIVATE_KEY_FILE: __filename }).config;
  assert.deepEqual(config, { googleClientId: google, apple: false });
});

test('disk hatasında misafir ve hesap korunur, silinen hesap yedekte kalmaz', async t => {
  const { call, file, proof } = await setup(t);
  const guest = await call('hello', {});
  const tmp = file + '.tmp';
  fs.mkdirSync(tmp);
  assert.equal((await call('auth/login', { ...await proof('one'), guest })).status, 503);
  assert.equal((await call('league/me', guest)).status, 200);
  fs.rmdirSync(tmp);
  const user = await call('auth/login', { ...await proof('one'), guest });
  assert.equal(user.adopted, true);
  assert.equal(JSON.parse(fs.readFileSync(file + '.bak')).players[user.id].k, undefined);
  fs.mkdirSync(tmp);
  assert.equal((await call('auth/logout', user)).status, 503);
  const remove = async () => call('auth/delete', { ...user, ...await proof('one', 'google', 'delete') });
  assert.equal((await remove()).status, 503);
  assert.equal((await call('auth/me', user)).status, 200);
  fs.rmdirSync(tmp);
  assert.equal((await remove()).status, 200);
  assert.equal(JSON.parse(fs.readFileSync(file + '.bak')).players[user.id], undefined);
});

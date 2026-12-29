'use strict';

// Kimlik sağlayıcılarından yalnız doğrulanmış "sub" kullanılır. E-posta, ad,
// sağlayıcı belirteci ve Apple yetkilendirme kodu kayda veya loga girmez.
const { createHash, createPrivateKey, randomBytes } = require('node:crypto');
const fs = require('node:fs');
const express = require('express');
const digest = value => createHash('sha256').update(value).digest('hex');
const random = () => randomBytes(32).toString('base64url');
const SESSION_MS = 30 * 864e5;
const CHALLENGE_MS = 300000;
const APP = 'com.savrul.oyun';
const APPLE = 'https://appleid.apple.com';
const issuer = { google: ['https://accounts.google.com', 'accounts.google.com'], apple: APPLE };
const urls = { google: 'https://www.googleapis.com/oauth2/v3/certs', apple: APPLE + '/auth/keys' };

function providers(env = process.env, keys = {}, send = fetch) {
  const client = env.GOOGLE_WEB_CLIENT_ID || '';
  const google = /^[0-9]+-[a-zA-Z0-9-]+\.apps\.googleusercontent\.com$/.test(client);
  // Silme akışında kullanılacak imza anahtarı olmadan Apple hesabı oluşturma.
  let signingKey;
  if (env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY_FILE) {
    try {
      const key = createPrivateKey(fs.readFileSync(env.APPLE_PRIVATE_KEY_FILE));
      if (key.asymmetricKeyDetails?.namedCurve === 'prime256v1') signingKey = key;
    } catch { /* Anahtar veya dosya yolunu günlüğe yazma. */ }
    if (!signingKey) console.warn('auth: Apple imza anahtarı okunamadı veya geçersiz');
  }
  const apple = !!signingKey;
  const enabled = name => (name === 'google' && google) || (name === 'apple' && apple);

  async function verify(name, token, nonce) {
    if (!enabled(name) || !token || typeof token !== 'string' || token.length > 8192) throw Error('token');
    const { createRemoteJWKSet, jwtVerify } = await import('jose');
    keys[name] ||= createRemoteJWKSet(new URL(urls[name]), { timeoutDuration: 5000 });
    const { payload } = await jwtVerify(token, keys[name], {
      algorithms: ['RS256'], issuer: issuer[name], audience: name === 'apple' ? APP : client,
      requiredClaims: ['sub', 'exp', 'iat', 'nonce'], maxTokenAge: '6m', clockTolerance: 15
    });
    if (typeof payload.sub !== 'string' || !payload.sub || payload.nonce !== nonce) throw Error('claims');
    return digest(name + ':' + payload.sub);
  }

  // Hesap silerken alınan yeni tek kullanımlık kod sayesinde, uzun ömürlü
  // Apple refresh token'ını oyun veritabanında saklamak gerekmez.
  async function revokeApple(code, subject, nonce) {
    if (!apple || !code || typeof code !== 'string' || code.length > 2048) throw Error('code');
    const { SignJWT } = await import('jose');
    const secret = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: env.APPLE_KEY_ID })
      .setIssuer(env.APPLE_TEAM_ID).setAudience(APPLE).setSubject(APP).setIssuedAt().setExpirationTime('5m').sign(signingKey);
    async function post(path, fields) {
      const r = await send(APPLE + '/auth/' + path, {
        method: 'POST', signal: AbortSignal.timeout(5000), redirect: 'error',
        body: new URLSearchParams({ client_id: APP, client_secret: secret, ...fields })
      });
      if (!r.ok) throw Error('apple');
      return r;
    }
    const tokens = await (await post('token', { code, grant_type: 'authorization_code' })).json();
    if (!tokens.refresh_token || await verify('apple', tokens.id_token, nonce) !== subject) throw Error('identity');
    await post('revoke', { token: tokens.refresh_token, token_type_hint: 'refresh_token' });
  }
  return { enabled, verify, revokeApple, config: { googleClientId: google ? client : null, apple } };
}

function accountSession(player, key, now) {
  return player.account.sessions.find(s => s.until > now && s.hash === digest(key));
}

function accounts({ db, now, allow, auth, removePlayer, createPlayer, rename, touch, flush, provider = providers() }) {
  const api = express.Router(), pending = new Map(), linked = new Map();
  for (const [id, p] of Object.entries(db.players)) if (p.account) linked.set(p.account.subject, id);
  const forget = player => { if (player?.account) linked.delete(player.account.subject); };
  const denied = res => res.status(401).json({ error: 'auth' });
  const unavailable = res => res.status(503).json({ error: 'unavailable' });
  const view = (id, p) => ({ id, name: p.hidden ? '' : p.name, provider: p.account.provider });
  api.get('/config', (_, res) => res.json(provider.config));

  api.post('/challenge', (req, res) => {
    const { provider: name, purpose } = req.body || {};
    if (!provider.enabled(name)) return res.status(403).json({ error: 'disabled' });
    if (!['login', 'delete'].includes(purpose)) return res.status(400).json({ error: 'purpose' });
    if (!allow('challenge:' + req.ip, 120, 60000)) return res.status(429).json({ error: 'slow' });
    const time = now();
    for (const [k, c] of pending) if (c.until <= time) pending.delete(k);
    if (pending.size >= 4096) return res.status(429).json({ error: 'slow' });
    const nonce = random();
    pending.set(nonce, { name, purpose, until: time + CHALLENGE_MS });
    res.json({ nonce, expiresIn: CHALLENGE_MS / 1000 });
  });

  async function proof(body, purpose) {
    const { provider: name, nonce, idToken } = body;
    const c = pending.get(nonce);
    pending.delete(nonce);
    if (!c || c.until <= now() || c.name !== name || c.purpose !== purpose) return null;
    try { return await provider.verify(name, idToken, nonce); } catch { return null; }
  }

  api.post('/login', async (req, res) => {
    const b = req.body || {}, subject = await proof(b, 'login');
    if (!subject) return denied(res);
    // Yeni hesap için yalnız anahtarı kanıtlanmış misafir kaydını bağla.
    // Var olan bir hesaba giriş başka cihazdaki skoru veya misafiri birleştirmez.
    let id = linked.get(subject), p = db.players[id], adopted = false;
    let previous = p && structuredClone(p);
    if (!p) {
      if (b.guest) {
        p = auth(b.guest);
        if (!p || p.account) return res.status(409).json({ error: 'guest' });
        id = b.guest.id;
        adopted = true;
        previous = structuredClone(p);
      } else {
        if (!allow('hello:' + req.ip, 150, 3600e3)) return res.status(429).json({ error: 'slow' });
        id = createPlayer();
        p = db.players[id];
      }
      if (p.banned) return res.status(403).json({ error: 'banned' });
      if (typeof b.name === 'string') rename(p, b.name);
      delete p.k;
      p.account = { subject, provider: b.provider, sessions: [] };
      linked.set(subject, id);
    }
    if (p.banned) return res.status(403).json({ error: 'banned' });
    const key = random(), until = now() + SESSION_MS;
    p.account.sessions = p.account.sessions.filter(s => s.until > now()).slice(-4);
    p.account.sessions.push({ hash: digest(key), until });
    touch();
    try { flush(adopted); } catch {
      // Misafir anahtarını ve önceki cihazların oturumlarını koru.
      if (!previous?.account) linked.delete(subject);
      if (previous) db.players[id] = previous;
      else delete db.players[id];
      return unavailable(res);
    }
    res.json({ ...view(id, p), key, until, adopted });
  });

  api.post('/me', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p?.account) return denied(res);
    res.json(view(b.id, p));
  });
  api.post('/logout', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p?.account) return denied(res);
    const previous = p.account.sessions;
    p.account.sessions = previous.filter(s => s.hash !== digest(b.key));
    touch();
    try { flush(); } catch { p.account.sessions = previous; return unavailable(res); }
    res.json({ ok: true });
  });
  api.post('/delete', async (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p?.account || p.account.provider !== b.provider) return denied(res);
    const subject = await proof(b, 'delete');
    if (subject !== p.account.subject) return res.status(403).json({ error: 'mismatch' });
    if (b.provider === 'apple') {
      try { await provider.revokeApple(b.code, subject, b.nonce); } catch { return unavailable(res); }
    }
    if (auth(b) !== p) return denied(res);
    try { removePlayer(b.id, { persist: true }); } catch {
      linked.set(subject, b.id);
      return unavailable(res);
    }
    res.json({ ok: true });
  });
  return { api, forget };
}

module.exports = { providers, accounts, accountSession };

'use strict';
// Sıralama sunucusu: bilet, imkânsız skor, haftalık/tüm zamanlar, şikâyet, yönetici, isim filtresi.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
let express;
try { express = require('../server/signal/node_modules/express'); } catch (e) {}
if (!express) { test('sıralama sunucusu (önce: cd server/signal && npm ci)', { skip: true }, () => {}); return; }
const { createRank, weekKey } = require('../server/signal/rank.js');
const names = require('../www/name-filter.js');

async function setup() {
  let t = Date.parse('2026-12-16T12:00:00Z');
  const clock = { now: () => t, add: s => { t += s * 1000; } };
  const rank = createRank({ now: clock.now, adminToken: 'adm' });
  const app = express();
  app.use('/api/rank', rank.api); app.use('/admin/rank', rank.admin);
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (m, p, body, headers = {}) => {
    const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  return { rank, clock, call, close: () => server.close() };
}
async function player(call) { return (await call('POST', '/api/rank/hello', {})).body; }
async function play(ctx, me, { diff = 1, foes = 3, lives = 3, secs = 60, ko = 4, name = 'Ali' } = {}) {
  const s = await ctx.call('POST', '/api/rank/start', { ...me, diff, foes, lives });
  ctx.clock.add(secs);
  return ctx.call('POST', '/api/rank/finish', { ...me, ticket: s.body.ticket, ko, name });
}

test('skor yalnız geçerli biletle ve bir kez sayılır', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  const r = await play(ctx, me);
  assert.equal(r.status, 200); assert.deepEqual(r.body.week, { rank: 1, score: 4 }); assert.deepEqual(r.body.all, { rank: 1, score: 4 });
  const again = await ctx.call('POST', '/api/rank/start', { ...me, diff: 1, foes: 3, lives: 3 });
  ctx.clock.add(30);
  await ctx.call('POST', '/api/rank/finish', { ...me, ticket: again.body.ticket, ko: 2 });
  const dup = await ctx.call('POST', '/api/rank/finish', { ...me, ticket: again.body.ticket, ko: 2 });
  assert.equal(dup.status, 400);
  const fake = await ctx.call('POST', '/api/rank/finish', { ...me, ticket: 'uydurma', ko: 9 });
  assert.equal(fake.status, 400);
  const wrongKey = await ctx.call('POST', '/api/rank/start', { id: me.id, key: 'x', diff: 1, foes: 3, lives: 3 });
  assert.equal(wrongKey.status, 401);
  const top = await ctx.call('GET', '/api/rank/top?diff=1&period=week&id=' + me.id);
  assert.equal(top.body.rows[0].s, 6); assert.equal(top.body.rows[0].me, true); assert.equal(top.body.rows[0].n, 'Ali');
  ctx.close();
});

test('imkânsız skorlar reddedilir', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  assert.equal((await play(ctx, me, { foes: 2, lives: 3, ko: 7, secs: 300 })).body.error, 'impossible'); // 2 rakip × 3 can = 6
  assert.equal((await play(ctx, me, { foes: 4, lives: 99, ko: 40, secs: 30 })).body.error, 'impossible'); // 30 sn'de 40 KO
  assert.equal((await play(ctx, me, { ko: 1, secs: 3 })).body.error, 'short');
  assert.equal((await play(ctx, me, { foes: 4, lives: 99, ko: 12, secs: 30 })).status, 200);
  ctx.close();
});

test('haftalık liste pazartesi yenilenir, tüm zamanlar kalır; zorluklar ayrı', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  await play(ctx, me, { diff: 2, ko: 5 });
  await play(ctx, me, { diff: 0, ko: 3 });
  ctx.clock.add(6 * 86400);
  const top = d => ctx.call('GET', `/api/rank/top?diff=${d}&period=week`), all = d => ctx.call('GET', `/api/rank/top?diff=${d}&period=all`);
  assert.equal((await top(2)).body.rows.length, 0);
  assert.equal((await all(2)).body.rows[0].s, 5);
  assert.equal((await all(0)).body.rows[0].s, 3);
  assert.equal((await all(1)).body.rows.length, 0);
  assert.ok((await top(2)).body.resetIn > 0);
  ctx.close();
});

test('hafta Türkiye saatiyle pazartesi 00:00 başlar', () => {
  assert.equal(weekKey(Date.parse('2026-12-20T20:59:00Z')), '2026-12-14'); // pazar 23:59
  assert.equal(weekKey(Date.parse('2026-12-20T21:00:00Z')), '2026-12-21'); // pazartesi 00:00
});

test('cihaz başına bilet sınırı', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  let last;
  for (let i = 0; i <= ctx.rank.LIMITS.startsPerHour; i++) last = await ctx.call('POST', '/api/rank/start', { ...me, diff: 1, foes: 3, lives: 3 });
  assert.equal(last.status, 429);
  ctx.close();
});

test('küfürlü isim gösterilmez; şikâyetle gizlenir; yönetici gizler ve kaldırır', async () => {
  const ctx = await setup();
  const a = await player(ctx.call), b = await player(ctx.call), c = await player(ctx.call), d = await player(ctx.call);
  await play(ctx, a, { name: 'orospu', ko: 4 });
  await play(ctx, b, { name: 'Veli', ko: 2 });
  let rows = (await ctx.call('GET', '/api/rank/top?diff=1&period=week')).body.rows;
  assert.match(rows[0].n, /^Oyuncu\d{4}$/);
  const target = rows.find(r => r.n === 'Veli').p;
  for (const who of [a, c, d]) await ctx.call('POST', '/api/rank/report', { ...who, p: target });
  rows = (await ctx.call('GET', '/api/rank/top?diff=1&period=week')).body.rows;
  assert.notEqual(rows.find(r => r.p === target).n, 'Veli');
  const h = { 'X-Admin-Token': 'adm' };
  assert.equal((await ctx.call('GET', '/admin/rank/reports')).status, 404);
  const reps = (await ctx.call('GET', '/admin/rank/reports', undefined, h)).body;
  assert.equal(reps[0].count, 3);
  assert.equal((await ctx.call('POST', '/admin/rank/unhide', { who: target }, h)).status, 200);
  assert.equal((await ctx.call('GET', '/api/rank/top?diff=1&period=week')).body.rows.find(r => r.p === target).n, 'Veli');
  assert.equal((await ctx.call('POST', '/admin/rank/ban', { who: target }, h)).status, 200);
  rows = (await ctx.call('GET', '/api/rank/top?diff=1&period=week')).body.rows;
  assert.equal(rows.some(r => r.p === target), false);
  assert.equal((await ctx.call('POST', '/api/rank/start', { ...b, diff: 1, foes: 3, lives: 3 })).status, 403);
  ctx.close();
});

test('oyuncu kendi kaydını silebilir', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  await play(ctx, me, { ko: 3 });
  assert.equal((await ctx.call('POST', '/api/rank/forget', me)).status, 200);
  assert.equal((await ctx.call('GET', '/api/rank/top?diff=1&period=all')).body.rows.length, 0);
  assert.equal((await ctx.call('POST', '/api/rank/start', { ...me, diff: 1, foes: 3, lives: 3 })).status, 401);
  ctx.close();
});

test('isim filtresi', () => {
  for (const n of ['0r0spu', 'F.U.C.K', 'amk', 'hijo de puta', 'شرموطة', 'Piç']) assert.ok(names.bad(n), n);
  for (const n of ['Müzik', 'Klasik', 'Kanal', 'Nazım', 'Peacock', 'Cumhur', 'محمد', 'As']) assert.ok(!names.bad(n), n);
  assert.equal(names.clean(' Ali\u202e  Veli '), 'Ali Veli');
});

test('isim değişikliği maç beklemeden listede görünür', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  await play(ctx, me, { name: 'Ali' });
  const top = async () => (await ctx.call('GET', '/api/rank/top?diff=1&period=week')).body.rows[0];
  assert.equal((await ctx.call('POST', '/api/rank/name', { ...me, name: 'Pamuk' })).body.name, 'Pamuk');
  assert.equal((await top()).n, 'Pamuk'); assert.equal((await top()).s, 4);
  assert.equal((await ctx.call('POST', '/api/rank/name', { id: me.id, key: 'x', name: 'Veli' })).status, 401);
  assert.equal((await ctx.call('POST', '/api/rank/name', { ...me })).status, 400);
  await ctx.call('POST', '/api/rank/name', { ...me, name: 'siktir' });
  assert.equal((await top()).n, names.fallback(me.id));
  let last; for (let i = 0; i < 20; i++) last = await ctx.call('POST', '/api/rank/name', { ...me, name: 'Ad' + i });
  assert.equal(last.status, 429);
  ctx.close();
});

test('skor başka listedeyse sunucu nerede olduğunu söyler', async () => {
  const ctx = await setup(); const me = await player(ctx.call);
  await play(ctx, me, { ko: 3 });
  ctx.clock.add(7 * 86400);
  const j = (await ctx.call('GET', '/api/rank/top?diff=1&period=week&id=' + me.id)).body;
  assert.equal(j.me, null);
  assert.deepEqual(j.mine, [{ period: 'all', diff: 1, rank: 1, score: 3 }]);
  assert.equal('mine' in (await ctx.call('GET', '/api/rank/top?diff=1&period=week')).body, false);
  ctx.close();
});

test('bozuk kayıt dosyası listeyi silmez, yedekten açılır', () => {
  const fs = require('fs'), file = require('path').join(fs.mkdtempSync(require('os').tmpdir() + '/rank-'), 'rank.json');
  const data = { v: 1, players: { abc: { k: 'x', name: 'Pamuk', t: 1 } }, all: { 0: {}, 1: { abc: 5 }, 2: {} }, weeks: {}, reports: [] };
  fs.writeFileSync(file, '{"v":1,"play'); fs.writeFileSync(file + '.bak', JSON.stringify(data));
  const log = console.error; console.error = () => {};
  const rank = createRank({ file }); console.error = log;
  assert.equal(rank._db().players.abc.name, 'Pamuk');
  assert.ok(fs.readdirSync(require('path').dirname(file)).some(f => f.startsWith('rank.json.bozuk-')));
});

test('yaygın kişi adları filtreye takılmaz', () => {
  for (const n of ['Amina', 'Yamina', 'Samina']) assert.ok(!names.bad(n), n);
  for (const n of ['amına koy', 'aminakoyim']) assert.ok(names.bad(n), n);
});

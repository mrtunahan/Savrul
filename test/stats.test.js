'use strict';
// Kimliksiz günlük sayılar: sunucu toplamları, sınırlar ve cihazın yalnız artışı göndermesi.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { runInNewContext } = require('node:vm');

function device({ native = true, cfg, days, first } = {}) {
  const data = new Map(), sent = [];
  let status = 200;
  if (cfg) data.set('savrul-cfg', JSON.stringify(cfg));
  const context = {
    window: native ? { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' } } : {},
    localStorage: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) },
    fetch: async (url, o) => { sent.push({ url, body: JSON.parse(o.body) }); return { ok: status === 200, status }; },
    location: { origin: 'https://baska.example' }, Date, JSON, Math, Object, String, Number, Boolean
  };
  runInNewContext(fs.readFileSync(path.join(__dirname, '../www/analytics.js'), 'utf8'), context);
  const key = [...(context.window.SavrulStats.track('app_open'), data.keys())].find(k => k !== 'savrul-cfg' && JSON.parse(data.get(k))?.days);
  if (days) data.set(key, JSON.stringify({ first, days }));
  return { stats: context.window.SavrulStats, sent, status: s => { status = s; } };
}

test('cihaz yalnız gönderilmemiş artışı gönderir, kimlik göndermez', () => {
  const { stats } = device();
  const data = { first: '2026-12-20', days: { '2026-12-16': { x: 1 }, '2026-12-20': { app_open: 2 }, '2026-12-22': { app_open: 3, match_start: 5 } } };
  const all = JSON.parse(JSON.stringify(stats.pending(data, {}, '2026-12-22')));
  assert.deepEqual(all, [{ day: '2026-12-20', s: 0, open: 1, ev: { app_open: 2 } }, { day: '2026-12-22', s: 2, open: 1, ev: { app_open: 3, match_start: 5 } }]);
  const rest = JSON.parse(JSON.stringify(stats.pending(data, { '2026-12-20': { open: 1, ev: { app_open: 2 } }, '2026-12-22': { open: 1, ev: { app_open: 3, match_start: 4 } } }, '2026-12-22')));
  assert.deepEqual(rest, [{ day: '2026-12-22', s: 2, open: 0, ev: { match_start: 1 } }]);
});

test('kapalıyken ve başka sitede hiç istek atılmaz; sunucu eskiyse sayılar kaybolmaz', async () => {
  const off = device({ cfg: { stats: 0 } }); await off.stats.beat(); assert.equal(off.sent.length, 0);
  off.stats.setShare(true); await off.stats.beat(); assert.equal(off.sent.length, 0, 'kapalıyken biriken gönderilmez');
  const web = device({ native: false }); await web.stats.beat(); assert.equal(web.sent.length, 0);
  const on = device(); on.status(404); await on.stats.beat();
  assert.equal(on.sent.length, 1); assert.deepEqual(Object.keys(on.sent[0].body).sort(), ['day', 'ev', 'lg', 'open', 'pf', 's']);
});

const express = require('../server/signal/node_modules/express');
test('sunucu toplar, geri dönüşü hesaplar, bozuk isteği saymaz', async c => {
  const { createStats } = require('../server/signal/stats.js');
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-stats-')), 'stats.json');
  let t = Date.parse('2026-12-20T12:00:00Z');
  const stats = createStats({ file, now: () => t }), app = express();
  app.use('/api/rank', stats.api);
  const server = http.createServer(app); await new Promise(r => server.listen(0, '127.0.0.1', r));
  c.after(() => { stats.flush(); server.closeAllConnections(); server.close(); });
  const beat = async b => (await fetch(`http://127.0.0.1:${server.address().port}/api/rank/beat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status;
  assert.equal(await beat({ day: '2026-12-20', s: 0, open: 1, pf: 'ios', lg: 'tr', ev: { match_start: 3, first_gift_prompt: 2, first_tutorial_open: 1, 'Kötü Ad': 1, __proto__x: 2, match_end: -4 } }), 200);
  assert.equal(await beat({ day: '2026-12-20', s: 0, open: 1, pf: 'uydurma', lg: 'xx', ev: {} }), 200);
  assert.equal(await beat({ day: '2026-12-20', s: 0, open: 0, ev: { match_start: 1e9 } }), 200);
  assert.equal(await beat({ day: '2026-12-01', s: 0, open: 1, ev: {} }), 400);
  assert.equal(await beat({ day: '2026-13-99', s: 0, open: 1, ev: {} }), 400);
  t += 864e5;
  assert.equal(await beat({ day: '2026-12-21', s: 1, open: 1, pf: 'ios', lg: 'tr', ev: { match_start: 1 } }), 200);
  t += 864e5;
  const d = stats._db().days['2026-12-20'];
  assert.equal(d.n, 2); assert.deepEqual(d.ev, { match_start: 3 + stats.LIMITS.count, first_gift_prompt: 2, first_tutorial_open: 1 }); assert.deepEqual(d.pf, { ios: 1, web: 1 });
  const row = stats.report().split('\n')[1].split(/\s+/);
  assert.deepEqual(row.slice(-2), ['2', '%50']);
  assert.deepEqual(row.slice(0, 5), ['2026-12-20', '2', '2', '%50', '-'], stats.report());
  stats.flush();
  assert.equal(createStats({ file })._db().days['2026-12-21'].n, 1);
  for (let i = 0; i < stats.LIMITS.perHour; i++) await beat({ day: '2026-12-22', s: 0, ev: {} });
  assert.equal(await beat({ day: '2026-12-22', s: 0, ev: {} }), 429);
});

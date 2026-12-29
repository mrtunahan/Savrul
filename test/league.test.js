'use strict';
// Hamur Ligi: kurallar (ortak dosya) ve sunucu uçları.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const R = require('../www/league-rules.js');

test('rütbe, kademe ve maç biçimi', () => {
  assert.equal(R.tierOf(0).label, 'Taze Hamur I');
  assert.equal(R.tierOf(299).label, 'Taze Hamur III');
  assert.equal(R.tierOf(300).label, 'Yoğrulmuş I');
  assert.equal(R.tierOf(1499).label, 'Fırınlanmış III');
  assert.equal(R.tierOf(2850).label, 'Efsane Hamur');
  assert.equal(R.tierOf(9999).next, null);
  assert.deepEqual([R.format(0).bo, R.format(0).ban, R.format(0).draft], [1, false, false]);
  assert.deepEqual([R.format(1050).bo, R.format(1050).ban], [1, true]);
  assert.deepEqual([R.format(1500).bo, R.format(1500).draft, R.format(1500).lives], [3, true, 2]);
  assert.ok(R.format(2850).bot.sk > R.format(0).bot.sk);
});

test('puan: galibiyet, 2-0 ek puanı, 1-2 daha az kayıp, hızlandırma, sıfırın altı yok', () => {
  assert.equal(R.delta({ lp: 100, bo: 1, w: 1, l: 0 }), 24);
  assert.equal(R.delta({ lp: 1600, bo: 3, w: 2, l: 0 }), 30);
  assert.equal(R.delta({ lp: 1600, bo: 3, w: 2, l: 1 }), 24);
  assert.equal(R.delta({ lp: 1600, bo: 3, w: 0, l: 2 }), -18);
  assert.equal(R.delta({ lp: 1600, bo: 3, w: 1, l: 2 }), -12);
  assert.equal(R.delta({ lp: 100, bo: 1, w: 1, l: 0, boostTo: 900 }), 26);
  assert.equal(R.delta({ lp: 5, bo: 1, w: 0, l: 1 }), -5);
  assert.ok(R.validResult(3, 2, 1) && R.validResult(1, 0, 1));
  assert.ok(!R.validResult(3, 2, 2) && !R.validResult(3, 1, 1) && !R.validResult(1, 1, 1));
});

test('sezon: ay sonu biter, 2 kademe düşülür', () => {
  const t = Date.parse('2027-01-31T20:59:00Z'); // Türkiye saatiyle 31 Ocak 23:59
  assert.equal(R.seasonKey(t), '2027-01');
  assert.equal(R.seasonKey(t + 120e3), '2027-02');
  assert.equal(R.seasonEnd(t), Date.parse('2027-01-31T21:00:00Z'));
  assert.equal(R.resetLp(1700), 1350);   // Sırlı II -> Fırınlanmış III
  assert.equal(R.resetLp(3500), 2350);   // Efsane -> Usta II
  assert.equal(R.resetLp(150), 0);
});

const express = require('../server/signal/node_modules/express');
const { createRank } = require('../server/signal/rank.js');

async function setup(start = '2027-01-10T12:00:00Z', file) {
  let t = Date.parse(start);
  const clock = { now: () => t, add: s => { t += s * 1000; }, set: iso => { t = Date.parse(iso); } };
  const rank = createRank({ file, now: clock.now, adminToken: 'adm' });
  const app = express();
  app.use('/api/rank', rank.api);
  const server = http.createServer(app);
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  server.unref();
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (m, p, body) => {
    const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const me = (await call('POST', '/api/rank/hello', {})).body;
  return { rank, clock, call, me, close: () => server.close() };
}
async function match(ctx, w, l, { secs = 90, forfeit } = {}) {
  const s = await ctx.call('POST', '/api/rank/league/start', ctx.me);
  ctx.clock.add(secs);
  return ctx.call('POST', '/api/rank/league/finish', { ...ctx.me, ticket: s.body.ticket, w, l, forfeit, name: 'Ayşe' });
}

test('lig maçı: bilet, puan, tek kullanım, sahte sonuç', async () => {
  const ctx = await setup();
  const r = await match(ctx, 1, 0);
  assert.equal(r.status, 200); assert.equal(r.body.after, 24); assert.equal(r.body.place.rank, 1);
  const bad = await match(ctx, 2, 0); // tek maçlık rütbede 2-0 olmaz; bilet açık kalır
  assert.equal(bad.status, 400);
  const fast = await match(ctx, 1, 0, { secs: 3 }); // önceki açık bilet yarıda bırakılmış sayılır: 24-8
  assert.equal(fast.status, 400);
  const s = await ctx.call('POST', '/api/rank/league/start', ctx.me); // 3 sn'lik bilet ceza almaz
  assert.equal(s.body.abandoned, null); assert.equal(s.body.lp, 16);
  ctx.clock.add(60);
  const ok = await ctx.call('POST', '/api/rank/league/finish', { ...ctx.me, ticket: s.body.ticket, w: 0, l: 1 });
  assert.equal(ok.body.after, 8);
  const dup = await ctx.call('POST', '/api/rank/league/finish', { ...ctx.me, ticket: s.body.ticket, w: 1, l: 0 });
  assert.equal(dup.status, 400);
  const st = await ctx.call('POST', '/api/rank/league/me', ctx.me);
  assert.deepEqual([st.body.lp, st.body.games, st.body.wins], [8, 3, 1]);
  const top = await ctx.call('GET', '/api/rank/league/top?id=' + ctx.me.id);
  assert.equal(top.body.rows[0].n, 'Ayşe'); assert.equal(top.body.rows[0].me, true);
  ctx.close();
});

test('yarıda bırakılan maç sonraki maçta yenilgi sayılır; pes etmek hemen sayılır', async () => {
  const ctx = await setup();
  await match(ctx, 1, 0); await match(ctx, 1, 0); // 48
  await ctx.call('POST', '/api/rank/league/start', ctx.me);
  ctx.clock.add(40);
  const next = await ctx.call('POST', '/api/rank/league/start', ctx.me);
  assert.equal(next.body.abandoned.delta, -8); assert.equal(next.body.lp, 40);
  ctx.clock.add(2);
  const ff = await ctx.call('POST', '/api/rank/league/finish', { ...ctx.me, ticket: next.body.ticket, w: 0, l: 1, forfeit: true });
  assert.equal(ff.status, 200); assert.equal(ff.body.after, 32);
  ctx.close();
});

test('3 turluk maç ve sezon sıfırlaması, hızlandırma, ödül', async () => {
  const ctx = await setup('2027-01-30T12:00:00Z');
  ctx.rank._db().league.p[ctx.me.id] = { lp: 1700, peak: 1700, games: 5, wins: 4, boostTo: 0 };
  const r = await match(ctx, 2, 0, { secs: 200 });
  assert.equal(r.body.after, 1730);
  ctx.clock.set('2027-02-02T12:00:00Z');
  const st = await ctx.call('POST', '/api/rank/league/me', ctx.me);
  assert.equal(st.body.season, '2027-02'); assert.equal(st.body.lp, 1350); assert.equal(st.body.boostTo, 1730);
  assert.deepEqual(st.body.prev, { season: '2027-01', lp: 1730, coins: 400 });
  const w = await match(ctx, 1, 0);
  assert.equal(w.body.delta, 26); assert.equal(w.body.boosted, true);
  const c1 = await ctx.call('POST', '/api/rank/league/claim', ctx.me);
  const c2 = await ctx.call('POST', '/api/rank/league/claim', ctx.me);
  assert.equal(c1.body.coins, 400); assert.equal(c2.body.coins, 0);
  ctx.close();
});

test('aynı makbuz tekrar okunur, başka istek veya sezon ikinci ödeme alamaz', async t => {
  const ctx = await setup();
  t.after(ctx.close);
  await match(ctx, 1, 0);
  ctx.clock.set('2027-02-01T00:10:00Z');
  const take = (id, season = '2027-01') => ctx.call('POST', '/api/rank/league/claim', {
    ...ctx.me, season, requestId: id.repeat(32)
  }).then(r => r.body);
  assert.equal((await take('a', '2026-12')).coins, 0);
  const first = await take('a');
  assert.equal(first.coins, 50);
  assert.deepEqual(await take('a'), first);
  assert.deepEqual(await take('b'), { coins: 0, claimed: true });
  assert.equal((await ctx.call('POST', '/api/rank/league/me', ctx.me)).body.prev, null);
  await match(ctx, 1, 0);
  ctx.clock.set('2027-03-02T00:00:00Z');
  assert.equal((await take('a')).coins, 0);
  assert.equal((await take('b', '2027-02')).coins, 50);
});

test('diskten yeniden açılınca aktif biletler ve ödeme makbuzu korunur, sonuç iki kez işlenmez', async t => {
  const fs = require('node:fs'), path = require('node:path');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'savrul-rank-'));
  const file = path.join(dir, 'rank.json');
  let ctx = await setup('2027-01-31T20:30:00Z', file);
  t.after(() => { ctx.rank.flush(); ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const who = ctx.me, post = (url, extra) => ctx.call('POST', '/api/rank/' + url, { ...who, ...extra });
  async function restart(time) {
    ctx.rank.flush();
    ctx.close();
    ctx = await setup(time, file);
  }
  const normal = (await post('start', { diff: 1, foes: 2, lives: 3 })).body;
  const league = (await post('league/start')).body;
  await restart('2027-01-31T20:32:00Z');
  const score = { ticket: normal.ticket, ko: 2 }, win = { ticket: league.ticket, w: 1, l: 0 };
  assert.equal((await post('finish', score)).status, 200);
  assert.equal((await post('league/finish', win)).status, 200);
  await restart('2027-01-31T21:05:00Z');
  assert.equal((await post('finish', score)).body.error, 'ticket');
  assert.equal((await post('league/finish', win)).body.error, 'ticket');
  const claim = { season: '2027-01', requestId: 'b'.repeat(32) };
  const receipt = (await post('league/claim', claim)).body;
  assert.equal(receipt.coins, 50);
  assert.equal(JSON.parse(fs.readFileSync(file)).league.prev[who.id].claimed, claim.requestId);
  const old = (await post('league/start')).body;
  await restart('2027-01-31T22:00:00Z');
  assert.deepEqual((await post('league/claim', claim)).body, receipt);
  assert.equal(ctx.rank._ltickets.has(old.ticket), false);
});

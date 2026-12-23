'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { RULE, MID, BODY, inside, step, save, flee } = require('../www/portals.js');
const { LIST } = require('../www/hazards.js');
const game = readFileSync(join(__dirname, '../www/game.js'), 'utf8');
const maps = new Function('return ' + game.match(/const MAPS=(\[[\s\S]*?\n[^\n]*\]);\nfor/)[1])().filter(m => m.po);
const G = +game.match(/G0=(\d+)/)[1];

const L = { x: 60, y: 500 }, R = { x: 1220, y: 500 }, pairs = [[L, R]], dt = 1 / 60, feet = a => a.y - MID + BODY;
const wait = (p, seconds, open) => { let go = null; for (let i = 0; i < seconds * 60 && !go; i++) go = step(p, pairs, dt, open); return go; };

test('entering either gate throws the player out of the other one, toward the stage', () => {
  const a = step({ x: 70, y: feet(L) }, pairs, dt), b = step({ x: 1200, y: feet(R) + 20 }, pairs, dt);
  assert.deepEqual([a.from, a.to, a.dir], [L, R, -1]); assert.ok(a.x < R.x);
  assert.deepEqual([b.from, b.to, b.dir], [R, L, 1]); assert.ok(b.x > L.x);
  for (const p of [{ x: 130, y: 480 }, { x: 60, y: 400 }, { x: 60, y: 560 }, { x: 640, y: 480 }]) assert.equal(step(p, pairs, dt), null);
});

test('a gate never bounces the player back and stays shut for everyone after an escape', () => {
  const p = { x: 60, y: feet(L) };
  const go = step(p, pairs, dt); p.x = go.x; p.y = go.y;
  assert.ok(inside(R, p)); assert.equal(wait(p, 5), null);
  const q = { x: 60, y: feet(L) };
  assert.equal(wait(q, 1, false), null);
  assert.ok(step(q, pairs, dt, true), 'açılınca halkadaki geçer');
  assert.match(game, /step\(p,pairs,dt,portalFull\(\)>=1\)/);
  assert.match(game, /portalFx\.clk=game\.clock/);
});

test('bots catch a gate while falling and flee to it when cornered', () => {
  assert.equal(save({ x: 120, y: 560, jumps: 1 }, pairs).x, 60);
  assert.equal(save({ x: 120, y: 560, jumps: 0 }, pairs), null);
  assert.equal(save({ x: 120, y: 640, jumps: 2 }, pairs), null);
  const hurt = { x: 220, y: 510, dmg: 90 };
  assert.equal(flee(hurt, { x: 330, y: 510 }, pairs), L);
  assert.equal(flee(hurt, { x: 150, y: 510 }, pairs), null, 'rakip kapı tarafında');
  assert.equal(flee({ ...hurt, dmg: 20 }, { x: 330, y: 510 }, pairs), null);
  assert.equal(flee({ ...hurt, x: 640 }, { x: 700, y: 510 }, pairs), null);
});

test('gates hang at both edges of the map, outside every platform and leaping hazard', () => {
  assert.equal(maps.length, 6);
  for (const m of maps) for (const [a, b] of m.po) {
    assert.equal(a[0] + b[0], 1280, m.n + ': iki uç simetrik'); assert.equal(a[1], b[1], m.n);
    assert.ok(a[0] >= 46 && a[0] <= 180, m.n + ': kenarda değil');
    const deck = m.p.reduce((u, v) => v[2] > u[2] ? v : u);
    for (const [x, y] of [a, b]) {
      assert.ok(x + 40 < deck[0] || x - 40 > deck[0] + deck[2], m.n + ': ana tahtanın üstünde');
      assert.ok(y <= 560, m.n + ': denize çok yakın');
      // Halka hiçbir tahtayla (hareketliler dahil) üst üste binmez.
      for (const [px, py, w, mx = 0, my = 0] of m.p) {
        const apartX = x + 42 < px - Math.abs(mx) || x - 42 > px + w + Math.abs(mx), apartY = y - 92 > py + Math.abs(my) + 24 || y + 14 < py - Math.abs(my);
        assert.ok(apartX || apartY, m.n + ': tahtayla çakışıyor');
      }
      for (const h of LIST[m.bg] || []) if (h.k === 'leap') assert.ok(Math.abs(x - h.x) >= Math.abs(h.dx) + h.w / 2 + 42, m.n + ': sıçrayan tuzakla çakışıyor');
    }
  }
});

test('an escaping player lands on the stage without touching the stick', () => {
  for (const m of maps) for (const [a, b] of m.po) for (const [from, to] of [[a, b], [b, a]]) {
    const gates = [[{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }]], p = { x: from[0], y: feet({ y: from[1] }) }, go = step(p, gates, dt);
    let x = go.x, y = go.y, vx = go.dir * RULE.vx, vy = RULE.hop, stun = RULE.stun, land = null;
    for (let i = 0; i < 180 && !land && y < 664; i++) {
      if (stun > 0) { stun -= dt; vx *= .5 ** dt; } else vx -= Math.sign(vx) * Math.min(Math.abs(vx), 1700 * dt);
      vy += G * dt; const y0 = y; x += vx * dt; y += vy * dt;
      // Hareketli tahtaya güvenilmez: yalnız sabit tahtalar sayılır, kenardan 20 birim içeride.
      if (vy > 0) land = m.p.find(([px, py, w, mx, my]) => !mx && !my && y0 <= py && y >= py && x > px + 20 && x < px + w - 20) || null;
    }
    assert.ok(land, m.n + ' ' + to + ': sahneye ulaşamıyor (' + (x | 0) + ',' + (y | 0) + ')');
  }
});

test('gates stay off in camp, training and rooms with an older version', () => {
  assert.match(game, /demo\|\|tut\|\|game\.kind==='camp'\|\|game\.kind==='online'&&!ON\?\.po/);
  assert.match(game, /ON\.hz=ON\.po=ON\.pl\.every/);
  // Portalı tahtaların üstünde bilen eski sürümle aynı odada açılmaz.
  assert.match(game, /ON\.po=g\.po===HAZ_V/); assert.match(game, /po:ON\.po\?HAZ_V:0/);
  assert.ok(+game.match(/const HAZ_V=(\d+)/)[1] >= 3);
});

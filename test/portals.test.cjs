'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { RULE, step, plan } = require('../www/portals.js');
const game = readFileSync(join(__dirname, '../www/game.js'), 'utf8');
const maps = new Function('return ' + game.match(/const MAPS=(\[[\s\S]*?\n[^\n]*\]);\nfor/)[1])();

const low = { x: 100, y: 500, pl: 'taban' }, high = { x: 900, y: 200, pl: 'tepe' }, pairs = [[low, high]], dt = 1 / 60;
const wait = (p, seconds) => { let go = null; for (let i = 0; i < seconds * 60 && !go; i++) go = step(p, pairs, dt); return go; };

test('a player entering either ring comes out of the other', () => {
  assert.deepEqual(step({ x: 95, y: 500 }, pairs, dt), { from: low, to: high });
  assert.deepEqual(step({ x: 910, y: 170 }, pairs, dt), { from: high, to: low });
  for (const p of [{ x: 140, y: 500 }, { x: 100, y: 420 }, { x: 100, y: 520 }, { x: 900, y: 500 }]) assert.equal(step(p, pairs, dt), null);
});

test('standing at the exit never bounces the player back', () => {
  const p = { x: 100, y: 500 };
  assert.ok(step(p, pairs, dt)); p.x = high.x; p.y = high.y;
  assert.equal(wait(p, 5), null);
  // Halkadan çıkıp geri dönünce yeniden çalışır; bekleme dolmadıysa halkada durmak yeter.
  p.x = 960; assert.equal(step(p, pairs, dt), null);
  p.x = 905; assert.ok(wait(p, .1));
  const q = { x: 100, y: 500 };
  step(q, pairs, dt); q.x = 960; q.y = 200; step(q, pairs, dt); q.x = 905;
  assert.equal(step(q, pairs, dt), null);
  assert.ok(wait(q, RULE.wait + .1));
});

test('bots take the portal only when it clearly shortens the way', () => {
  assert.equal(plan({ x: 200, y: 500 }, 'taban', 880, 200, pairs), 100);
  assert.equal(plan({ x: 200, y: 500 }, 'taban', 320, 500, pairs), null);
  assert.equal(plan({ x: 200, y: 500 }, 'başka', 880, 200, pairs), null);
  assert.equal(plan({ x: 100, y: 500, portIn: true }, 'taban', 880, 200, pairs), null);
});

test('every portal stands on its platform, clear of edges, hazards and the start line', () => {
  const list = maps.filter(m => m.po);
  assert.equal(list.length, 6);
  for (const m of list) for (const [a, b] of m.po) {
    for (const [i, o] of [a, b]) {
      const [x, , w] = m.p[i];
      assert.ok(o >= 40 && w - o >= 40, m.n);
      for (const t of m.tr || []) if (t.pl === i && t.w) assert.ok(Math.abs(t.o - o) > t.w / 2 + 40, m.n);
      for (const start of [400, 560, 720, 880, 420, 860]) if (i === 0) assert.ok(Math.abs(x + o - start) > 50, m.n);
    }
    const p = ([i, o]) => [m.p[i][0] + o, m.p[i][1]], [x0, y0] = p(a), [x1, y1] = p(b);
    assert.ok(Math.hypot(x1 - x0, y1 - y0) > 400, m.n + ': uçlar birbirine çok yakın');
  }
});

test('portals stay off in camp, training and rooms with an older version', () => {
  assert.match(game, /demo\|\|tut\|\|game\.kind==='camp'\|\|game\.kind==='online'&&!ON\?\.po/);
  assert.match(game, /ON\.hz=ON\.po=ON\.pl\.every/);
  assert.match(game, /ON\.po=!!g\.po/);
});

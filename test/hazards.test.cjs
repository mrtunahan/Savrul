'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const H = require('../www/hazards.js');
const game = readFileSync(join(__dirname, '../www/game.js'), 'utf8');
const maps = new Function('return ' + game.match(/const MAPS=(\[[\s\S]*?\n[^\n]*\]);\nfor/)[1])();
const envOf = map => ({ plats: map.p.map(([x, y, w]) => ({ x, y, w })), height: pl => pl.y });
const all = maps.flatMap(m => (H.LIST[m.bg] || []).map(h => ({ m, h, env: envOf(m) })));
const run = (h, env, from, to, fn, dt = 1 / 30) => { for (let c = from; c < to; c += dt) fn(H.at(h, c, env), c); };

test('every map has its own hazard, name and picture', () => {
  assert.equal(maps.length, 15);
  const names = new Set();
  for (const m of maps) {
    assert.ok(H.NAME[m.bg], m.n); names.add(H.NAME[m.bg]);
    assert.ok(H.LIST[m.bg] || m.tr.some(t => t.k === 'geyser'), m.n);
    for (const h of H.LIST[m.bg] || []) for (const a of [h.art, h.push].filter(Boolean)) assert.ok(existsSync(join(__dirname, '../www/assets/haz', a + '.webp')), a);
  }
  assert.equal(names.size, 15);
});

test('the same clock gives every device the same hazard', () => {
  for (const { h, env } of all) for (const c of [3, 9.4, 12.2, 31.7, 88.8]) assert.deepEqual(H.at(h, c, env), H.at(h, c, envOf({ p: env.plats.map(p => [p.x, p.y, p.w]) })));
});

test('timed hazards warn before they hurt and leave long quiet gaps', () => {
  for (const { m, h, env } of all) {
    if (['swing', 'bounce'].includes(h.k)) continue;
    let warned = 0, on = 0, total = 0, last = null;
    run(h, env, 0, 60, (s, c) => {
      total++;
      if (s?.on) { assert.ok(c > 5, m.n); on++; if (!last?.on) assert.ok(last?.warn > .8, m.n + ' uyarısız'); }
      if (s?.warn != null) warned++;
      last = s;
    });
    assert.ok(warned > 20 && on > 5, m.n); assert.ok(on / total < .45, m.n + ' ' + on / total);
  }
});

test('falling hazards always aim at a platform and hit only near the mark', () => {
  for (const { m, h, env } of all.filter(a => a.h.k === 'fall')) {
    const spots = new Set();
    run(h, env, 8, 90, s => {
      if (s?.warn == null) return;
      spots.add(Math.round(s.x));
      assert.ok(s.x > s.pl.x + 30 && s.x < s.pl.x + s.pl.w - 30, m.n); assert.equal(s.y, s.pl.y);
    });
    assert.ok(spots.size > 12, m.n);
    let s; run(h, env, 8, 14, v => { if (v?.land && !s) s = v; });
    assert.ok(H.touch(h, s, { x: s.tx + 20, y: s.ty, vy: 0 }).hit); assert.equal(H.touch(h, s, { x: s.tx + 90, y: s.ty, vy: 0 }), null);
  }
});

test('rolling hazards travel the deck, alternate sides and can be jumped', () => {
  for (const { m, h, env } of all.filter(a => a.h.k === 'roll')) {
    const dirs = new Set(); let far = 0;
    run(h, env, 9, 9 + h.every * 2, s => { if (s?.on) { dirs.add(s.dir); far = Math.max(far, Math.abs(s.x - env.plats[h.pl].x)); } });
    assert.equal(dirs.size, 2, m.n); assert.ok(far > (h.stop || env.plats[h.pl].w - 40), m.n);
    const s = H.at(h, 9 + 1.3 + h.dur * .5, env), feet = env.plats[h.pl].y;
    assert.ok(H.touch(h, s, { x: s.x, y: feet, vy: 0 }).hit); assert.equal(H.touch(h, s, { x: s.x, y: feet - 90, vy: 0 }), null);
    assert.deepEqual(H.sense(h, s, { x: s.x + s.dir * 90, y: feet, ground: s.pl }), { jump: true });
  }
});

test('helpers lift: pads launch only falling players, fish and lamps carry upwards', () => {
  for (const { h, env } of all) {
    if (h.k === 'bounce') {
      const s = H.at(h, 5, env);
      assert.equal(H.touch(h, s, { x: s.x, y: s.y, vy: 0 }), null); assert.equal(H.touch(h, s, { x: s.x, y: s.y - h.h * .7, vy: -200 }), null);
      assert.equal(H.touch(h, s, { x: s.x, y: s.y - h.h * .7, vy: 300 }).up, h.v);
    }
    if (h.k === 'leap') { let s; run(h, env, 7, 14, v => { if (v?.on && v.u > .4 && !s) s = v; }); assert.ok(H.touch(h, s, { x: s.x, y: s.y + 24, vy: 500 }).hit[1] < -1); }
    if (h.k === 'lift') { let s; run(h, env, 6, 12 + (h.ph || 0), v => { if (v.on && !s) s = v; }); assert.ok(H.touch(h, s, { x: s.x, y: s.y1, vy: 0 }).lift > 0); assert.equal(H.touch(h, s, { x: s.x, y: s.y0 + 20, vy: 0 }), null); }
  }
});

test('hazards never sit on a portal ring', () => {
  for (const m of maps) for (const h of H.LIST[m.bg] || []) for (const pair of m.po || []) for (const [pl, o] of pair) {
    const x = m.p[pl][0] + o, y = m.p[pl][1];
    if (h.k === 'bounce') assert.ok(m.p[h.pl][1] !== y || Math.abs(m.p[h.pl][0] + h.o - x) > 80, m.n);
    if (h.k === 'beam' || h.k === 'lift') assert.ok(Math.abs(h.x - x) > 60, m.n);
  }
});

test('hazards stay out of camp, league, training and rooms with an older version', () => {
  assert.match(game, /const hazOn=\(\)=>evOn\(\)&&state!=='layout'&&\(game\.kind!=='online'\|\|!!ON\?\.hz\)/);
  assert.match(game, /function evOn\(\)\{return !tut&&!demo&&!game\.noEv&&\['quick','custom','online'\]\.includes\(game\.kind\)\}/);
  assert.match(game, /ON\.hz=ON\.po=ON\.pl\.every\(q=>q\.id===ON\.net\.id\|\|isBot\(q\)\|\|ON\.hvs\.has\(q\.id\)\)/);
  assert.match(game, /if\(st\.hv>=HAZ_V\)ON\.hvs\.add\(from\)/);
});

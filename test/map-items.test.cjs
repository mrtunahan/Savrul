'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const L = require('../www/map-items.js');
const game = readFileSync(join(__dirname, '../www/game.js'), 'utf8');
const maps = new Function('return ' + game.match(/const MAPS=(\[[\s\S]*?\n[^\n]*\]);\nfor/)[1])();

test('every map drops its own item and every item has a picture and a short text', () => {
  const used = maps.map(m => L.BY_MAP[m.bg]);
  assert.equal(new Set(used).size, 15); assert.deepEqual([...used].sort(), [...L.KEYS].sort());
  for (const k of L.KEYS) { const I = L.ITEM[k]; assert.ok(I.n && I.d && I.d.length < 52, k); assert.ok(['buff', 'use', 'throw'].includes(I.type), k); assert.ok(existsSync(join(__dirname, '../www/assets/haz', k + '.webp')), k); if (I.type !== 'buff') assert.ok(I.uses > 0, k); }
  assert.ok(existsSync(join(__dirname, '../www/assets/haz/ozel_sandik.webp')));
});

test('buffs run out and leave the player as before', () => {
  const p = {}; L.clear(p);
  assert.deepEqual([L.speed(p), L.jump(p), L.extraJumps(p), L.power(p), L.guard(p), L.scale(p), L.fire(p), L.canJump(p)], [1, 1, 0, 1, 1, 1, 0, true]);
  Object.assign(p, { buf: 'dev', bufT: 9 }); assert.ok(L.power(p) > 1 && L.guard(p) < 1 && L.scale(p) > 1);
  for (let i = 0; i < 9 * 60 + 2; i++) L.tick(p, 1 / 60);
  assert.equal(p.buf, null); assert.equal(L.power(p), 1); assert.equal(L.scale(p), 1);
  Object.assign(p, { buf: 'pabuc', bufT: 5 }); assert.equal(L.extraJumps(p), 1); assert.equal(L.power(p), 1);
  Object.assign(p, { stickT: 1 }); assert.equal(L.canJump(p), false); assert.ok(L.speed(p) < .5);
  L.clear(p); assert.equal(L.speed(p), 1);
});

test('the boomerang goes out and always comes home', () => {
  const o = { x: 300, y: 500 }, b = { x: 330, y: 468, vx0: 860 }; let far = 0, home = false;
  for (let t = 0; t < 1.5 && !home; t += 1 / 60) { const r = L.boomerang(b, o, 1 / 60); b.x += r.dx; b.y += r.dy; far = Math.max(far, b.x); home = !!r.near; }
  assert.ok(far > 520 && far < 900, far); assert.ok(home);
});

test('network state is empty for ordinary players and survives a round trip', () => {
  const p = {}; L.clear(p); assert.equal(L.pack(p), 0);
  Object.assign(p, { buf: 'samba', bufT: 7.26, slowT: 1.5 }); const q = {}; L.unpack(q, JSON.parse(JSON.stringify(L.pack(p))));
  assert.equal(q.buf, 'samba'); assert.equal(q.bufT, 7.3); assert.equal(q.slowT, 1.5); assert.equal(q.frzT, 0);
  L.unpack(q, 0); assert.equal(q.buf, null); L.unpack(q, undefined); assert.equal(L.speed(q), 1);
});

test('new items follow the old ones so older item codes keep their meaning', () => {
  assert.match(game, /const ITEMS=\['bubble','bomb','bounce','cannon','buddy'\]/);
  assert.match(game, /for\(const k of LOOT\.KEYS\)\{ITEMS\.push\(k\);ITEM\[k\]=LOOT\.ITEM\[k\]\}/);
  assert.match(game, /const own=hazOn\(\)&&LOOT\.BY_MAP\[map\.bg\]/);
});

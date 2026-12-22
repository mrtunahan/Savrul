const { test } = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const ach = require('../www/achievements.js');

test('kademeler bir kez verilir, atlanan kademeler de gelir', () => {
  const life = {}, got = {}, at = { camp: 0, stars: 0, level: 1, streak: 0 };
  for (let i = 0; i < 24; i++) ach.bump(life, 'ko');
  assert.deepEqual(ach.collect(life, at, got), []);
  ach.bump(life, 'ko');
  assert.deepEqual(ach.collect(life, at, got), [{ id: 'ko', n: 'Savurgan', tier: 1, coin: 10 }]);
  assert.deepEqual(ach.collect(life, at, got), []);
  life.ko = 800;
  assert.deepEqual(ach.collect(life, at, got).map(x => x.tier), [2, 3]);
  assert.equal(ach.view(life, at)[0].full, true);
});

test('var olan ilerleme sayılır, seri bozulunca başarım geri gitmez', () => {
  const life = {}, got = {};
  assert.deepEqual(ach.collect(life, { camp: 15, stars: 12, level: 6, streak: 7 }, got).map(x => x.id + x.tier),
    ['camp1', 'camp2', 'camp3', 'stars1', 'level1', 'streak1', 'streak2']);
  assert.equal(ach.view(life, { streak: 1 }).find(x => x.id === 'streak').value, 7);
  assert.deepEqual(ach.collect(life, { streak: 1 }, got), []);
});

test('bozuk kayıt sayacı bozmaz; bilinmeyen olay yazılmaz; resimler var', () => {
  const life = { ko: 'abc', win: -4 };
  ach.bump(life, 'ko'); ach.bump(life, 'dj'); ach.bump(life, 'camp');
  assert.deepEqual(life, { ko: 1, win: -4 });
  assert.equal(ach.done(ach.view(null, null)), 0);
  for (const item of ach.LIST) { assert.ok(existsSync(join(__dirname, '../www', item.i)), item.i); assert.ok(item.g[0] < item.g[1] && item.g[1] < item.g[2]); }
});

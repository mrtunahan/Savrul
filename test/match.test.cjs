'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const advance = require('../www/match-clock');
const rewards = require('../www/match-rewards');
const protocol = require('../www/room-protocol');

test('20–90 Hz: geçen süre korunur, takılan tek bir kare en çok altı fizik adımı çalıştırır', () => {
  for (const hz of [20, 30, 60, 90]) {
    let physics = 0, clock = 0;
    for (let i = 0; i < hz * 3; i++) advance(1 / hz, (dt, real) => {
      assert.ok(dt <= 1 / 60 + 1e-9);
      physics += dt;
      clock += real;
    });
    assert.ok(Math.abs(physics - 3) < 1e-9);
    assert.ok(Math.abs(clock - 3) < 1e-9);
  }
  let calls = 0, wall = 0, work = 0;
  advance(2, (dt, real) => { calls++; wall += real; work += dt; });
  assert.equal(calls, 6);
  assert.ok(Math.abs(wall - 2) < 1e-9);
  assert.ok(Math.abs(work - 0.1) < 1e-9);
  advance(0, () => assert.fail('duraklatılmış'));
  advance(0.1, () => { calls++; return false; });
  assert.equal(calls, 7);
});

test('seviye, hasar sınırı, kamp tekrarı ve çevrimiçi galibiyet ödülleri', () => {
  assert.deepEqual(rewards.levelOf(350), { l: 3, x: 0, need: 250 });
  assert.equal(rewards.xp({ ko: 2, dmg: 800 }, true, true), 110);
  assert.equal(rewards.xp({ ko: 2, dmg: 16 }, false, false), 22);
  const sum = (...args) => rewards.coinItems(...args).reduce((n, [, amount]) => n + amount, 0);
  assert.equal(sum({ kind: 'camp', diff: 2 }, 7, true, true), 50);
  assert.equal(sum({ kind: 'camp', diff: 2 }, 0, true, false), 20);
  assert.equal(sum({ kind: 'online', diff: 2 }, 2, true), 14);
  assert.equal(sum({ kind: 'quick' }, 0, false), 0);
});

test('oda ayarları ve oyuncu profilleri yerel katalogla sınırlandırılır', () => {
  const room = protocol({ WPK: ['pistol'], hatCount: 2, mapCount: 15,
    cleanName: s => s.trim(), workshop: { skins: [{ id: 'gold' }], parts: { body: { items: [{ id: 'blue' }] } } } });
  assert.deepEqual(room.sanCfg({ map: 15, n: 17, lives: -1, time: 60 }), { map: -1, n: 5, lives: 1, time: 0 });
  assert.deepEqual(room.sanProf({ nm: ' <Ece> ', wp: 'unknown', ch: { a: {} } }),
    { nm: 'Ece', wp: 'pistol', sk: { pistol: 'original' }, ch: { a: { body: 'blue' } }, aim: 0 });
  assert.equal(room.sanPl(Array(10).fill(null)).length, 5);
  const state = { pl: ['Ece'], s: { B: Array.from({ length: 64 }, (_, i) => i), E: [], P: [1] } };
  const result = room.fitState(state, 100);
  assert.ok(JSON.stringify(result).length <= 100);
  assert.equal(result.s.B.at(-1), 63);
  assert.deepEqual(result.s.P, [1]);
});

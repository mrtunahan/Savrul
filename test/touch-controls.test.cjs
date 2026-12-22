'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { RULE, read, down, stick } = require('../www/touch-controls.js');

const pull = (deg, size = 1) => read(Math.sin(deg * Math.PI / 180) * size, Math.cos(deg * Math.PI / 180) * size);
const base = { pull: true, deep: true, key: false, fire: false, still: true, hang: false, below: true };
const run = (seconds, q, s = { from: null, at: 0 }, from = 0) => {
  for (let i = 0; i <= Math.round(seconds * 60); i++) if (down(s, { ...base, ...q, t: from + i / 60 })) return i / 60;
  return null;
};

test('walking with a thumb that drifts down never counts as pulling down', () => {
  for (const side of [-1, 1]) for (const deg of [50, 60, 75, 90]) {
    const c = pull(side * deg);
    assert.equal(c.pull, false, `${side * deg}`);
    assert.equal(c.deep, false);
    assert.equal(Math.sign(c.mx), side);
  }
  // Kısa çekiş: yönü ne olursa olsun aşağı sayılmaz.
  assert.equal(pull(0, .6).pull, false);
  // Çapraz çekiş havada hızlı inişe yeter, platformdan inmeye yetmez.
  assert.deepEqual([pull(40).pull, pull(40).deep], [true, false]);
  assert.deepEqual([pull(10).pull, pull(10).deep], [true, true]);
});

test('dropping from a platform needs a straight pull held for a moment', () => {
  const at = run(1, {});
  assert.ok(at >= RULE.hold - 1e-9 && at < RULE.hold + .04, `${at}`);
  assert.equal(run(RULE.hold * .6, {}), null);
  assert.equal(run(1, { deep: false }), null);
  const s = { from: null, at: 0 };
  // Dümdüz çekiş yarıda bozulursa süre baştan başlar.
  assert.equal(run(.1, {}, s), null);
  assert.equal(run(.1, { deep: false }, s, .1), null);
  assert.equal(run(.1, {}, s, .2), null);
  // Yeni maçta saat sıfırlanınca eski başlangıç anı erken inişe yol açmaz.
  assert.equal(run(.1, {}, { from: 'still', at: 40 }), null);
  assert.ok(run(1, {}, { from: 'still', at: 40 }) >= RULE.hold - 1e-9);
});

test('nobody drops into the water from the lowest platform', () => {
  assert.equal(run(3, { below: false }), null);
  assert.equal(run(3, { below: false, key: true, pull: false }), null);
  // Kenarda asılıyken bırakmak serbesttir.
  assert.ok(run(1, { below: false, hang: true }) != null);
});

test('the keyboard drops at once', () => {
  assert.equal(run(1, { key: true, pull: false, deep: false }), 0);
});

test('one pull goes down one level: the stick is released before the next drop', () => {
  const s = { from: null, at: 0 };
  assert.ok(run(1, {}, s) != null);
  assert.equal(down(s, { ...base, still: false, t: 1 }), true);
  assert.equal(run(2, {}, s, 1.1), null);
  assert.equal(down(s, { ...base, pull: false, deep: false, t: 3.2 }), false);
  assert.ok(run(1, {}, s, 3.3) != null);
});

test('fast fall works over platforms, ground pound also over water', () => {
  const air = q => down({ from: null, at: 0 }, { ...base, still: false, t: 0, ...q });
  assert.equal(air({ deep: false }), true);
  assert.equal(air({ below: false }), false);
  assert.equal(air({ below: false, fire: true }), true);
  assert.equal(air({ below: false, fire: true, deep: false }), false);
  assert.equal(air({ below: false, fire: true, key: true, pull: false, deep: false }), true);
});

test('the stick stays on screen and its touch area follows it', () => {
  const sa = { l: 47, r: 47, t: 0, b: 21 };
  for (const [cw, ch] of [[844, 390], [390, 844], [320, 568], [1024, 768]]) {
    const R = Math.max(30, Math.min(46, Math.min(cw, ch) * .1)) * 1.3, view = { cw, ch, sa };
    const auto = stick(null, [0, cw * .5], view, R);
    assert.deepEqual([auto.x, auto.y, auto.top], [cw * .25, ch - sa.b - R - 24, ch * .3]);
    for (const fx of [0, .2, .5, .8, 1]) for (const fy of [0, .3, .6, 1]) {
      const c = stick([fx, fy], [0, cw * .5], view, R);
      assert.ok(c.x - R >= sa.l && c.x + R <= cw - sa.r && c.y - R >= sa.t && c.y + R <= ch - sa.b);
      assert.ok(c.zone[0] <= Math.max(0, c.x - R) && c.zone[1] >= Math.min(cw, c.x + R) && c.top <= c.y - R);
    }
  }
});

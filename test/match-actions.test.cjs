const test = require('node:test');
const assert = require('node:assert/strict');
const actions = require('../www/match-actions.js');

function actor() {
  const p = { x: 0, vy: 500, jumps: 1, ground: true };
  actions.reset(p);
  return p;
}

test('neutral guard expires before its shared recovery ends', () => {
  const p = actor();
  assert.ok(actions.activate(p, 0));
  assert.ok(actions.protectedNow(p));
  actions.advance(p, .5);
  assert.equal(actions.protectedNow(p), false);
  assert.equal(actions.activate(p, 1), false);
  actions.advance(p, 2);
  assert.ok(actions.activate(p, -1));
  assert.ok(p.vx < 0);
});

test('air dash breaks a fall once without consuming a double jump', () => {
  const p = actor();
  p.ground = null;
  assert.ok(actions.activate(p, 1));
  assert.equal(p.vy, 0);
  assert.equal(p.jumps, 1);
  actions.advance(p, 3);
  assert.equal(actions.activate(p, -1), false);
  p.ground = true;
  actions.advance(p, .01);
  p.ground = null;
  assert.ok(actions.activate(p, -1));
  actions.reset(p);
  assert.equal(actions.protectedNow(p), false);
  p.stun = .12;
  assert.equal(actions.activate(p, 0), false);
});

test('the host clock drives alternating gusts with a two-second warning', () => {
  const p = actor();
  p.ground = null;
  actions.drift(p, actions.weather('bg_kyoto', 13), .1);
  assert.equal(p.x, 0);
  actions.drift(p, actions.weather('bg_kyoto', 14), .1);
  assert.ok(p.x > 0);
  actions.drift(p, actions.weather('bg_kyoto', 36), .1);
  assert.equal(p.x, 0);
  assert.equal(actions.weather('bg_kyoto', 18), null);
  const lift = actions.weather('bg_cappadocia', 15);
  actions.drift(p, lift, .1);
  assert.ok(p.vy < 500);
  const speed = p.vy;
  actions.activate(p, 0);
  actions.drift(p, lift, .1);
  assert.equal(p.vy, speed);
});

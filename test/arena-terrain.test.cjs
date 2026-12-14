const { test } = require('node:test');
const assert = require('node:assert/strict');
const terrain = require('../www/arena-terrain.js');

function platform(background, x = 0, y = 400, w = 500, index = 0) {
  return terrain.prepare({ x, y, w, dx: 0, dy: 0 }, background, index);
}

test('the ridge surface has a crest, and is sampled in world coordinates', () => {
  const ridge = platform('bg_cappadocia', 100, 450);
  assert.equal(terrain.height(ridge, 100), 466);
  assert.equal(terrain.height(ridge, 375), 406);
  assert.equal(terrain.height(ridge, 600), 459);
  assert.equal(terrain.height(ridge, 98), 466);
  assert.equal(terrain.effect(ridge).shape, 'puff');
  assert.equal(terrain.effect(platform('bg_iceland')).shape, 'shard');
  assert.equal(terrain.effect(platform('bg_venice')).shape, 'drop');
});

test('Hoplak Tepe turf follows the playable slope and reuses its canvas as the hill moves', t => {
  const hill = platform('bg_meadow', 100, 400, 345);
  assert.equal(terrain.textureName(hill), 'meadow');
  assert.equal(terrain.height(hill, 100 + .47 * hill.w), 371);
  const texture = { naturalWidth: 1024, naturalHeight: 200 };
  const columns = [];
  const brush = { drawImage: (...args) => columns.push(args) };
  global.document = { createElement: () => ({ getContext: () => brush }) };
  t.after(() => { delete global.document; });
  const frames = [];
  const screen = { drawImage: (...args) => frames.push(args) };
  terrain.draw(screen, hill, texture);
  hill.x += 23;
  hill.y -= 11;
  terrain.draw(screen, hill, texture);
  assert.equal(columns.length, hill.w);
  assert.equal(frames[1][0], frames[0][0]);
  const [, left, top] = frames[1];
  for (const [image, , , , , x, y] of columns) {
    assert.equal(image, texture);
    assert.ok(Math.abs(top + y - terrain.height(hill, left + x)) < 1.01);
  }
});

test('a falling fighter lands on the first surface crossed, regardless of platform order', () => {
  const upper = platform('bg_cappadocia');
  const lower = platform('bg_night', 0, 470);
  assert.equal(terrain.landing([lower, upper], 270, 300, 282, 500, 8), upper);
  assert.equal(terrain.landing([lower, upper], 270, 410, 282, 500, 8), lower);
  assert.equal(terrain.landing([upper], 270, 430, 280, 310, 8), null);
  assert.equal(terrain.landing([upper], 489, 380, 523, 510, 8), null);
});

test('an upward moving platform catches a crate at its local surface', () => {
  const float = platform('bg_venice', 0, 390, 235, 1);
  float.dy = -12;
  assert.equal(terrain.landing([float], 110, 396, 110, 399), float);
  assert.equal(terrain.landing([float], 110, 410, 110, 414), null);
});

test('a rocket meets the visible ridge instead of its old flat reference height', () => {
  const ridge = platform('bg_cappadocia');
  assert.equal(terrain.projectileEntry(ridge, 270, 340, 0, 35), .4);
  assert.equal(terrain.projectileEntry(ridge, 270, 391, 0, 15), Infinity);
  assert.equal(terrain.projectileEntry(ridge, 550, 340, 0, 60), Infinity);
});

test('the Bosphorus deck is level and its playable lanes end above the water', () => {
  const scenes = require('../www/arena-scenes.js');
  const bridge = platform('bg_istanbul', 172, 515, 936);
  assert.equal(bridge.material, 'suspension');
  assert.equal(scenes.theme('bg_istanbul').kind, 'water');
  for (const x of [172, 640, 1108]) {
    assert.equal(terrain.height(bridge, x), 515);
    assert.ok(terrain.height(bridge, x) < scenes.edge);
  }
});

test('every installed arena has a distinct title, a fall surface and a timed event', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const scenes = require('../www/arena-scenes.js');
  const actions = require('../www/match-actions.js');
  const backgrounds = fs.readdirSync(path.join(__dirname, '../www/assets'))
    .filter(file => /^bg_.*\.webp$/.test(file)).map(file => file.slice(0,-5));
  const names = new Set();
  for (const bg of backgrounds) {
    const scene = scenes.theme(bg);
    assert.ok(scene.kind && scene.name);
    assert.ok(actions.weather(bg, 15));
    names.add(scene.name);
  }
  assert.ok(names.size >= 14);
  assert.equal(names.size, backgrounds.length);
});

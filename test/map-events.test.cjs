const test = require('node:test');
const assert = require('node:assert');
const actions = require('../www/match-actions.js');
const gif = require('../www/gif-encoder.js');

test('every map has one larger event, warned three seconds ahead', () => {
  for (const bg of ['bg_sunset','bg_lake','bg_night','bg_meadow','bg_istanbul','bg_cappadocia','bg_kyoto','bg_paris','bg_venice','bg_rio','bg_cairo','bg_newyork','bg_iceland','bg_singapore','bg_pamukkale']) {
    assert.equal(actions.mapEvent(bg, 20), null);
    const warn = actions.mapEvent(bg, 33);
    assert.ok(warn && warn.warning && warn.left > 0, bg);
    const on = actions.mapEvent(bg, 40);
    assert.ok(on && !on.warning && on.t > 0 && on.t < on.length, bg);
    assert.equal(actions.mapEvent(bg, 47), null);
  }
});

test('events repeat on a fixed period and alternate direction', () => {
  const a = actions.mapEvent('bg_sunset', 40), b = actions.mapEvent('bg_sunset', 90);
  assert.equal(a.n + 1, b.n);
  assert.equal(a.dir, -b.dir);
});

test('the small gusts pause while a map event is announced or running', () => {
  assert.equal(actions.weather('bg_kyoto', 33), null);
  assert.equal(actions.weather('bg_kyoto', 40), null);
});

test('the GIF encoder writes a looping animation with one block per frame', async () => {
  const w = 12, h = 8, frames = [0, 1, 2].map(f => {
    const d = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { d[i * 4] = (i * 9 + f * 40) % 256; d[i * 4 + 1] = 120; d[i * 4 + 2] = f * 90; d[i * 4 + 3] = 255; }
    return d;
  });
  const out = await gif.encode(frames, w, h, { delay: 8 });
  assert.equal(String.fromCharCode(...out.slice(0, 6)), 'GIF89a');
  assert.equal(out[6] | out[7] << 8, w);
  assert.equal(out.at(-1), 0x3b);
  assert.equal(out.filter((v, i) => v === 0x21 && out[i + 1] === 0xf9 && out[i + 2] === 4).length, 3);
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const hudLayout = require('../www/hud-layout.js');

test('player cards, hit shake and ammo fit around the pause control on phones', () => {
  const sizes = [
    [320, 568, 0, 0], [390, 844, 0, 0], [568, 320, 0, 0], [667, 375, 0, 0],
    [812, 375, 44, 0], [844, 390, 47, 47], [932, 430, 0, 59], [1024, 768, 0, 0],
  ];
  for (const [width, height, l, r] of sizes) {
    for (const players of [2, 3, 4, 5]) {
      const {left, right, top, team, columns, h, w, stride, gap, bottom} =
        hudLayout(width, height, {l, r, t:20}, players, false, true);
      const shake = 3.5;
      const widest = columns * w + (columns - 1) * gap;
      assert.ok(left - shake >= l && right + shake + 1 <= width - r);
      assert.ok(top >= 20 && left + widest + shake + 1 <= width / 2 - 25);
      assert.ok(right - widest - shake >= width / 2 + 25);
      assert.ok(gap > 2 * shake + 1);
      assert.ok(w >= 62 && w >= h * 2.17);
      assert.ok(stride >= h + 14 + h * .45);
      assert.ok(bottom >= top + (Math.ceil(team / columns) - 1) * stride + h);
      assert.ok(bottom < height / 2);
      if (width > height) assert.equal(columns, team);
    }
  }
});

test('tutorial cards leave space for the center hint and right pause control', () => {
  const {left, right, top, w} = hudLayout(812, 375, {l:44, r:44, t:0}, 2, true, true);
  assert.ok(left > 44 && right < 812 - 44 - 54);
  assert.ok(right - left - 2 * w >= (812 - 88 - 74) * .6);
  assert.ok(top >= 8);
});

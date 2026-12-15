const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');

function art(reduce = false) {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, '../www/workshop-art.js'), 'utf8'), {
    window, matchMedia: () => ({ matches: reduce }),
    document: { createElement: () => ({}) },
    Image: class { complete = true; }
  });
  return window.SavrulWorkshopArt;
}

test('all six accessories stay between the head and the player marker for a full turn', () => {
  const { hasOrbit, orbitLayout, orbitHeight } = art();
  assert.equal(hasOrbit(null), false);
  assert.equal(hasOrbit({orbit:'none'}), false);
  assert.equal(hasOrbit({orbit:'unknown'}), false);
  for (let frame=0; frame<120; frame++) {
    const items = orbitLayout('all',frame/30);
    assert.deepEqual(new Set(items.map(i=>i.key)),new Set(['bird','star','daisy','feather','bolt','snow']));
    for (const [i,s] of items.entries()) {
      assert.ok(s.y-s.width/2 >= -orbitHeight && s.y+s.width/2 < 0);
      if (i) assert.ok(s.y >= items[i-1].y);
    }
  }
});

test('the bird completes a circle while reduced motion keeps the layout still', () => {
  const normal = art(), still = art(true);
  const [a,b,c,d,e] = [0,1,2,3,4].map(t => normal.orbitLayout('bird',t)[0]);
  assert.ok(a.x > 0 && c.x < 0 && b.y > a.y && d.y < a.y);
  assert.ok(Math.hypot(a.x-e.x,a.y-e.y) < 1e-8);
  assert.deepEqual(still.orbitLayout('snow',0), still.orbitLayout('snow',1.5));
  assert.ok(normal.headHeight({accessory:'wizard'}) > normal.headHeight({}));
});

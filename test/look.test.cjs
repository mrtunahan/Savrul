'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const www = path.join(__dirname, '..', 'www');
global.SavrulLookAtlas = require('../www/look-atlas.js');
const look = require('../www/look.js'), src = fs.readFileSync(path.join(www, 'look.js'), 'utf8'), game = fs.readFileSync(path.join(www, 'game.js'), 'utf8');
const player = o => ({ i: 0, x: 100, y: 300, vx: 0, vy: 0, face: 1, ground: {}, stun: 0, dmg: 0, cd: 0, punch: 0, hT: 0, tilt: 0, ...o });
const env = o => ({ T: 0, ex: 'normal', players: [], hat: null, win: false, rate: .6, lvl: 0, floor: () => null, ...o });
// Yalnız çağrıları yutan tuval; NaN gelirse yakalar.
const canvas = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} sayı değil`); return { addColorStop() {} }; }, set: (t, k, v) => { t[k] = v; return true; } });
global.document = { createElement: () => ({ width: 0, height: 0, getContext: canvas }) };

test('yeni görünüm varsayılan olarak kapalıdır', () => {
  assert.equal(look.on, false);
  look.on = true; assert.equal(look.on, false, 'görsel yüklenmeden açılmaz'); look.on = false;
  assert.match(game, /if\(LOOK&&window\.SAVRUL_PILOT\)/);
});
test('atlas gereken bütün parçaları taşır ve görselin içinde kalır', () => {
  const names = new Set([...src.matchAll(/put\(g, '([a-z]+)'/g)].map(m => m[1]).filter(n => !['rose'].includes(n)));
  for (const c of ['red', 'blue']) for (const k of ['0', '1', '2', 'Foot', 'Hand', 'Lid']) names.add(c + k);
  for (let k = 0; k < 5; k++) names.add('rose' + k);
  for (const n of ['blob', 'puff']) names.add(n);
  for (const n of names) assert.ok(global.SavrulLookAtlas[n], n + ' eksik');
  for (const [n, a] of Object.entries(global.SavrulLookAtlas)) { assert.equal(a.length, 7, n); assert.ok(a.every(Number.isFinite), n); assert.ok(a[0] >= 0 && a[0] + a[2] <= 1024, n); }
});
test('karakter her durumda sonlu sayılarla çizilir ve yaylar sınırda kalır', () => {
  look.reset(); let T = 0;
  const cases = [{}, { vx: 330 }, { ground: null, vy: -900 }, { ground: null, vy: 1400, vx: 2600, stun: .6 }, { slam: 1, ground: null, vy: 1200 }, { dash: 1, vx: 700 }, { guard: 1 }, { hT: .3, dmg: 180 }, { face: -1 }, { punch: .16, cd: .6 }];
  for (const c of cases) for (const ex of ['normal', 'kahkaha', 'kizgin', 'sirit', 'gul', 'havali', 'korku']) for (let k = 0; k < 12; k++) {
    T += k % 5 ? 1 / 60 : .12; const p = player(c), e = env({ T, ex, win: k > 9 }), g = canvas();
    const s = look.player(g, p, k % 2, e); look.glove(g, p, 0, s, e); look.rose(g, p, 0, s, e);
    assert.ok(Math.abs(s.str) <= .42 && Math.abs(s.sh) <= .34 && Math.abs(s.hat) <= .55, JSON.stringify([c, ex]));
  }
});
test('çizim oyuncunun durumunu değiştirmez', () => {
  look.reset(); const p = player({ vx: 200, dmg: 90 }), before = JSON.stringify(p);
  for (let k = 1; k < 20; k++) look.player(canvas(), p, 0, env({ T: k / 60 }));
  assert.equal(JSON.stringify(p), before);
});
test('iOS motorunda olmayan tuval filtresi kullanılmaz', () => assert.doesNotMatch(src, /\.filter\s*=/));

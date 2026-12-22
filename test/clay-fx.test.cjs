'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const www = path.join(__dirname, '..', 'www'), read = f => fs.readFileSync(path.join(www, f), 'utf8');
const source = read('clay-fx.js'), game = read('game.js');
const tick = () => new Promise(r => setImmediate(r));

// Tuval yerine çağrı sayan bir vekil: NaN gelirse hata verir.
function canvas(calls = {}) {
  return new Proxy({ globalAlpha: 1 }, { get: (t, k) => k in t ? t[k] : (...a) => {
    calls[k] = (calls[k] || 0) + 1;
    for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${String(k)} sonlu değil`);
    return { addColorStop() {} };
  } });
}
/* Katmanı sahte bir sayfada açar. Resimler istenince değil, deliver() ile gelir. */
function open({ search = '', fail = [], character = null, weapon = () => ({}) } = {}) {
  const asked = [], waiting = [];
  class Image {
    naturalWidth = 0;
    set src(v) { this._s = v; const id = v.match(/(\w+)\.webp/)[1]; asked.push(id); waiting.push([this, id]); }
    get src() { return this._s; }
    decode() { return Promise.resolve(); }
  }
  const window = { SavrulWorkshop: { standard: {}, character: () => character, weapon } };
  const made = {};
  vm.runInNewContext(source, { window, Image, Promise, setTimeout: () => 0, URLSearchParams, location: { search }, matchMedia: () => ({ matches: false }),
    document: { createElement: () => ({ getContext: () => canvas(made) }) } });
  const deliver = async () => { for (let k = 0; k < 40; k++) { for (const [im, id] of waiting.splice(0)) if (fail.includes(id)) im.onerror(); else { im.naturalWidth = im.naturalHeight = 100; im.onload(); } await tick(); } };
  return { fx: window.SavrulClay, asked, deliver, made };
}
const foe = o => ({ i: 0, x: 100, y: 300, face: 1, wp: 'pistol', inv: 0, ...o });

test('açılışta yalnız ilk maç için gereken resimler istenir, kalanı oyun yüklenince gelir', async () => {
  const { fx, asked, deliver } = open({ character: { body: 'cat' }, weapon: (i, w) => i === 0 && w === 'rose' ? { damage: 3 } : {} });
  assert.ok(asked.length <= 20, `${asked.length} resim`);
  for (const id of ['red', 'orange', 'cat', 'rose3', 'glove0', 'roller']) assert.ok(asked.includes(id), id);
  assert.ok(!asked.includes('dino'));
  await deliver(); assert.ok(asked.length <= 20, 'oyun istemeden devamı gelmez');
  fx.rest(); await deliver(); await fx.ready;
  assert.equal(new Set(asked).size, 57); assert.equal(asked.length, 57, 'hiçbir resim iki kez istenmez');
  assert.match(game, /if\(loaded===FILES\.length\)\{\s*clayFX\?\.rest\(\)/);
});
test('üst kademe gelmeden aynı silahın alt kademesi, hiçbiri yoksa eski görsel kullanılır', async () => {
  const { fx, asked, deliver } = open({ fail: ['smg0'] });
  assert.equal(fx.model({ name: 'glove', damage: 2 }), null);
  await deliver();
  assert.equal(fx.model({ name: 'glove', damage: 2 }), fx.images.glove2, 'istenen kademe öne alınıp yüklenir');
  assert.equal(fx.model({ name: 'gum', damage: 3 }), fx.images.gum0);
  assert.ok(asked.includes('gum3'));
  await deliver(); assert.equal(fx.model({ name: 'gum', damage: 3 }), fx.images.gum3);
  assert.equal(fx.model({ name: 'smg' }), null);
  assert.equal(fx.model({ name: 'octo', damage: 3 }), null);
});
test('geri tepme: atışta tam, 0,17 saniyede biter; silah değişince ve kayıt karesinde doğru kalır', () => {
  const { fx } = open(), p = foe();
  assert.equal(fx.recoil(p, 5), 0);
  fx.markShot(p, 5); assert.equal(fx.recoil(p, 5), 1);
  assert.ok(fx.recoil(p, 5.1) > .3); assert.equal(fx.recoil(p, 5.2), 0);
  assert.equal(fx.recoil(p, 1), 0, 'saat geri sarılınca takılı kalmaz');
  fx.markShot(p, 6); assert.equal(fx.recoil({ ...p, wp: 'glove' }, 6), 0);
  assert.equal(fx.recoil({ ...p, fire: .4 }, 99), .4, 'tekrar karesi kaydedilen değeri taşır');
});
test('konuk ve tekrar ekranı geri tepmeyi ve vuruş efektini alır', () => {
  assert.match(game, /dmg:p\.dmg,fire:clayFX\?clayFX\.recoil\(p,T\):0/);
  assert.match(game, /if\(clayFX&&!q\[7\]\)clayFX\.markShot\(sh,T\)/);
  assert.match(game, /p\.wp==='glove'&&v>p\.punch\+\.04&&v<\.17\)clayFX\.markShot/);
  // Yeni alanlar sona eklenir: eski sürümlerin okuduğu ilk sekiz alan aynı yerde kalır.
  assert.match(game, /EV\('h',q\.i,q\.x\|0,q\.y\|0,dx>0\?1:-1,kn\*m\|0,Math\.round\(dm\*10\)\/10,by,wp\)/);
});
test('ağdan gelen bozuk vuruş bilgisi efekt açmaz', () => {
  const { fx } = open();
  for (const n of ['constructor', '__proto__', 'toString', '', 'lazer']) assert.equal(fx.impact(foe(), foe({ i: 1, x: 140 }), n, 1), undefined, n);
  assert.equal(fx.impact(undefined, foe({ i: 1 }), 'glove', 1), undefined);
  assert.equal(fx.impact(foe(), foe({ i: 1, x: 140 }), 'glove', 1), true);
});
test('kalite düştükçe efektler azalır, kalabalıkta portal sayısı sınırlıdır', async () => {
  const { fx, deliver } = open(); await deliver();
  const five = [0, 1, 2, 3, 4].map(i => foe({ i, x: 100 + i * 10 })), work = [];
  for (const level of [0, 1, 2]) {
    fx.level = level; fx.clear();
    for (let k = 0; k < 6; k++) fx.nearby(five, 1 + k / 60, () => false);
    fx.impact(five[0], five[1], 'smg', 1.1);
    const calls = {}, g = canvas(calls);
    fx.portals(g, 1.2); fx.effects(g, 1.2);
    for (const t of ['rocket', 'swirl', 'smg']) fx.trail(g, { x: 10, y: 10, vx: 900, vy: 0, t }, 1.2, 3);
    work.push(Object.values(calls).reduce((a, b) => a + b, 0));
  }
  assert.ok(work[1] < work[0] * .7 && work[2] < work[1] * .7, work.join(' > '));
});
test('gövde ve yıldızlar kare başına yeni geçiş (gradient) kurmaz', async () => {
  const { fx, deliver } = open(); await deliver();
  const calls = {}, g = canvas(calls);
  for (let k = 0; k < 30; k++) { fx.body(g, 'red', -35, 42, { damage: 120, time: k / 60, flash: .5 }); fx.motion(g, 0, 0, 60, 34, { name: 'smg', damage: 3, fire: .5, time: k / 60 }); }
  assert.equal(calls.createRadialGradient || 0, 0); assert.equal(calls.createLinearGradient || 0, 0);
});
test('?clay=0 katmanı kapatır ve iOS motorunda olmayan tuval filtresi kullanılmaz', () => {
  assert.equal(open({ search: '?clay=0' }).fx, undefined);
  assert.doesNotMatch(source, /\.filter\s*=/);
});

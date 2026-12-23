const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const read = name => readFileSync(join(__dirname, '../www', name), 'utf8');
const ui = read('workshop-ui.js'), page = read('index.html'), game = read('game.js');
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

function open(save) {
  const storage = new Map([['savrul-workshop-v1', JSON.stringify(save)]]);
  const context = { window: {}, console, localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) } };
  runInNewContext(read('workshop.js'), context);
  return { shop: context.window.SavrulWorkshop, saved: () => JSON.parse(storage.get('savrul-workshop-v1')) };
}
const save = () => ({ coins: 200, owned: ['1', 'x', 'skin:lava'], clay: 1, characters: [null, null],
  weapons: [{ rocket: { skin: 'lava', perk: 2, damage: 1, duration: 1 } }, {}], credited: {} });

test('eski kayıt açılır, fiyatlar değişmedi ve bir yükseltme bir kez ödenir', () => {
  const { shop, saved } = open(save());
  same(shop.grades, { damage: [0, 35, 65, 100], duration: [0, 25, 50, 80], perk: [0, 40, 75, 120] });
  assert.equal(shop.coins(), 200);
  same(shop.weapon(0, 'rocket'), { skin: 'lava', perk: 2, damage: 1, duration: 1 });
  assert.equal(shop.upgrade(0, 'rocket', 'perk').ok, true);
  assert.equal(shop.coins(), 80);
  assert.equal(shop.upgrade(0, 'rocket', 'perk').ok, false, 'en yüksek seviyeden sonra alınmaz');
  assert.equal(shop.coins(), 80);
  same(saved().weapons[0].rocket, { skin: 'lava', perk: 3, damage: 1, duration: 1 });
});

test('satın alma yalnız karşılaştırma penceresinin düğmesinden geçer', () => {
  assert.equal(ui.split('shop.upgrade(').length, 2, 'tek satın alma yeri');
  assert.match(ui, /run: \(\) => buyUpgrade\(u, level\)/);
  assert.match(ui, /const run = onGo; onGo = null;/, 'çift dokunuş ikinci kez almaz');
  const compare = ui.slice(ui.indexOf('function openCompare'), ui.indexOf("$('upCancel').addEventListener"));
  assert.doesNotMatch(compare, /buyUpgrade|shop\.upgrade|selectSkin/, 'Karşılaştır satın alma yapmaz');
});

test('pencere sayfada var ve ekran değişince kapanır', () => {
  for (const id of ['upCompare', 'upTitle', 'upCancel', 'upGo', 'atelier-actions']) assert.equal(page.split(`id="${id}"`).length, 2, id);
  assert.match(page, /href="workshop-arms\.css"/);
  assert.match(game, /function hideAll\(\)\{for\(const d of \[[^\]]*'upCompare'/);
});

test('küçük resimler her yenilemede yeni tuvale kopyalanır (Safari yeniden takılan tuvali boş gösterir)', () => {
  const part = ui.slice(ui.indexOf('function sprite('), ui.indexOf('function starIcon('));
  assert.equal(part.split('drawImage(').length, 3);
  assert.doesNotMatch(part, /return (painted\.get|old\.cv)/);
});

test('silah ekranının birleşik metinleri dört dilde çevrilir', () => {
  const { shop } = open(save()), texts = ['Kademe 2 → 3', 'Seviye 2 → 3', '35 Hamur Coin eksik', '3. kademe · Altın', 'Atış dene · Hareketli', 'Sonraki · %16 daha fazla hasar', 'Sonraki · +20 sn · +2 kullanım'];
  for (const [name, perk] of Object.entries(shop.perks)) { texts.push(shop.arms[name], perk.name, 'Sonraki · ' + perk.effect(1), perk.effect(3)); if (perk.hint) texts.push(perk.hint); }
  for (const lang of ['en', 'fr', 'es', 'ar']) {
    const context = { location: { search: '?lang=' + lang, pathname: '/', hash: '' }, localStorage: { getItem: () => null, setItem() {} }, navigator: { languages: [] },
      document: { documentElement: {}, readyState: 'loading', write() {}, addEventListener() {} }, MutationObserver: class { observe() {} } };
    context.window = context;
    runInNewContext(read('i18n.js'), context);
    context.SavrulI18n.css = () => {};
    runInNewContext(read('lang/' + lang + '.js'), context);
    for (const text of texts) assert.notEqual(context.SavrulI18n.plain(text), text, lang + ': ' + text);
  }
});

// Safari (iPhone) tuval filtresi desteklemez: filtreyle boyanan kaplama orada hiç görünmez.
test('no canvas filter is used, so every skin also shows on iPhone', () => {
  const { readdirSync } = require('node:fs'), www = join(__dirname, '../www');
  for (const file of readdirSync(www).filter(f => f.endsWith('.js')))
    assert.doesNotMatch(readFileSync(join(www, file), 'utf8'), /(?<!style)\.filter\s*=(?!=)/, file);
});

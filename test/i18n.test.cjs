const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const www = join(__dirname, '../www');

function open(lang, dict) {
  const context = {
    location: { search: '?lang=' + lang, pathname: '/', hash: '' },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: { languages: [] },
    document: { documentElement: {}, readyState: 'loading', write() {}, addEventListener() {} },
    MutationObserver: class { observe() {} }
  };
  context.window = context;
  runInNewContext(readFileSync(join(www, 'i18n.js'), 'utf8'), context);
  const i18n = context.SavrulI18n;
  if (dict) i18n.add(dict);
  return i18n;
}

test('Turkish is left as written', () => {
  const i18n = open('tr', { 'Kazandın!': 'You won!' });
  assert.equal(i18n.t('Kazandın!'), 'Kazandın!');
});

test('exact entries, number slots and nested names are translated', () => {
  const i18n = open('en', {
    'Kazandın!': 'You won!', 'Altın': 'Gold', '{#} Hamur Coin': '{0} Hamur Coin',
    '{} kazandı!': '{0} wins!', 'Kırmızı': 'Red', 'Bölüm {#}': 'Level {0}', '{#}. seviye': 'level {0}'
  });
  assert.equal(i18n.t('  Kazandın! '), '  You won! ');
  assert.equal(i18n.t('Kırmızı kazandı!'), 'Red wins!');
  assert.equal(i18n.t('Bölüm 12'), 'Level 12');
  assert.equal(i18n.t('Bölüm on'), 'Bölüm on', '{#} only matches digits');
  // A comma list is split only when every worded part has an entry, even one that reads the same.
  assert.equal(i18n.t('Altın, 30 Hamur Coin'), 'Gold, 30 Hamur Coin');
  assert.equal(i18n.t('Altın, 2. seviye, 30 Hamur Coin'), 'Gold, level 2, 30 Hamur Coin');
  assert.equal(i18n.t('Altın, bilinmeyen'), 'Altın, bilinmeyen');
  assert.equal(i18n.t('Kırmızı · bilinmeyen'), 'Red · bilinmeyen');
});

test('Turkish number formats follow the chosen language, also outside notifications', () => {
  const dict = { '{#} Hamur Coin': '{0} Hamur Coin' };
  const en = open('en', dict), fr = open('fr', dict), ar = open('ar', { 'Kazandın!': 'فزت!' });
  assert.equal(en.t('1.250 Hamur Coin'), '1,250 Hamur Coin');
  assert.equal(en.t('1.250'), '1,250');
  assert.equal(en.t('2,5'), '2.5');
  assert.equal(en.t('12'), '12');
  assert.equal(fr.t('1.250'), '1\u202f250');
  assert.equal(ar.plain('Kazandın!'), 'فزت!', 'plain text has no direction marks');
});

test('Arabic output is isolated so it reads right to left inside the game layout', () => {
  const i18n = open('ar', { 'Kazandın!': 'فزت!' });
  assert.equal(i18n.t('Kazandın!'), '\u2067فزت!\u2069');
});

test('every language file has the same keys and keeps each placeholder', () => {
  const files = readdirSync(join(www, 'lang')).filter(f => f.endsWith('.js'));
  assert.deepEqual(files.sort(), ['ar.js', 'en.js', 'es.js', 'fr.js']);
  let keys;
  for (const file of files) {
    const added = [];
    const context = { SavrulI18n: { add: d => added.push(d), css() {} } };
    runInNewContext(readFileSync(join(www, 'lang', file), 'utf8'), context);
    const dict = Object.assign({}, ...added);
    const names = Object.keys(dict).sort();
    if (keys) assert.deepEqual(names, keys, file);
    keys = names;
    for (const [source, target] of Object.entries(dict)) {
      const slots = (source.match(/\{#?\}/g) || []).length;
      for (let i = 0; i < slots; i++) assert.ok(target.includes('{' + i + '}'), `${file}: ${source}`);
      assert.ok(target.trim(), `${file}: ${source} is empty`);
    }
  }
});

// Parçalardan kurulan atölye metinleri: her giysi, kaplama, silah ve yetenek adı dört dilde de çevrilir.
test('workshop phrases built from item names are translated in every language', () => {
  const context = { localStorage: { getItem: () => null, setItem() {} }, console }; context.window = context;
  runInNewContext(readFileSync(join(www, 'workshop.js'), 'utf8'), context);
  const { parts, skins, arms, perks, abilities } = context.SavrulWorkshop, same = new Set(['Neon', 'Mango']);
  const items = [...Object.values(parts).flatMap(p => p.items), ...skins.map(s => ({ ...s, name: s.name + ' kaplama' }))].filter(i => !same.has(i.name));
  const phrases = ['Tasarım 2 giyildi!', '20 Hamur Coin eklendi.', 'Günlük görev · +8–25 Hamur Coin. Ayrıntıları gör', '2 oyuncu · Zor · 4 can · Olaysız · Takım maçı', '✓ Balıkçı şapkası', 'Ali (sen)'];
  for (const { name, clay } of items) phrases.push(name, name + ' deneniyor', name + ' senin oldu!', name + ', 40 Hamur Coin', ...(clay ? [name + ' üretildi!', name + ' · ' + clay + ' hamur'] : []));
  for (const name of Object.keys(arms)) phrases.push(arms[name], ...[1, 2, 3].flatMap(l => [perks[name].effect(l), 'Sonraki · ' + perks[name].effect(l), perks[name].name + ' ' + l + '. seviye!']));
  for (const a of Object.values(abilities)) for (const l of [1, 2, 3]) phrases.push(l + '. seviye: ' + a.effect(l), 'Antrenmanda dene · ' + a.name + ' ' + l);
  for (const lang of ['en', 'fr', 'es', 'ar']) {
    const i18n = open(lang);
    runInNewContext(readFileSync(join(www, 'lang', lang + '.js'), 'utf8'), { SavrulI18n: { add: d => i18n.add(d), css() {} } });
    for (const text of phrases) {
      const out = i18n.t(text);
      assert.notEqual(out, text, lang + ': ' + text);
      assert.doesNotMatch(out, /[ğışİĞŞ]|deneniyor|senin|kaplama|giyildi|eklendi|hamur\b(?! Coin)/, lang + ': ' + text + ' → ' + out);
    }
  }
});

// Maçta tuvale çizilen süreler: silahın kalan süresi, rüzgâr ve harita olayı duyuruları (game.js ile aynı biçimde kurulur).
test('match timers and weather notices never show Turkish in other languages', () => {
  const actions = require('../www/match-actions.js');
  const maps = new Set(readFileSync(join(www, 'game.js'), 'utf8').match(/bg:'bg_\w+'/g).map(x => x.slice(4, -1)));
  const phrases = new Set(['7 sn', '3 · 7 sn', '12·7s']);
  for (const map of maps) for (let t = 0; t < 400; t += .5) {
    const wind = actions.weather(map, t), event = actions.mapEvent(map, t);
    if (wind) phrases.add(wind.name + ' →' + (wind.warning ? ' · 2 sn' : ''));
    if (event) phrases.add((event.warning ? '⚠ ' : '') + event.name + (event.warning ? ' · 3 sn' : ''));
  }
  assert.ok(phrases.size > 40, 'notices were collected');
  for (const lang of ['en', 'fr', 'es', 'ar']) {
    const i18n = open(lang), unit = lang === 'ar' ? 'ث' : 's';
    runInNewContext(readFileSync(join(www, 'lang', lang + '.js'), 'utf8'), { SavrulI18n: { add: d => i18n.add(d), css() {} } });
    assert.equal(i18n.plain('3 · 7 sn'), '3 · 7 ' + unit);
    assert.equal(i18n.plain('12·7s'), '12·7' + unit);
    for (const text of phrases) {
      const out = i18n.plain(text);
      if (/[a-zçğıöşü]{3}/i.test(text)) assert.notEqual(out, text, lang + ': ' + text);
      assert.doesNotMatch(out, /\d sn|[ğışİĞŞ]/, lang + ': ' + text + ' → ' + out);
    }
  }
});

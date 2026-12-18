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

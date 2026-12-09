const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const source = readFileSync(join(__dirname, '../www/workshop.js'), 'utf8');
function open(storage = new Map(), options = {}) {
  const context = {
    window: {}, console,
    localStorage: {
      getItem: key => storage.get(key),
      setItem: (key, data) => {
        if (options.rejectSave) throw new Error('Storage failure');
        storage.set(key, data);
      }
    }
  };
  runInNewContext(source, context);
  return context.window.SavrulWorkshop;
}

test('a blank clay preset is independent per player and free', () => {
  const storage = new Map();
  const atelier = open(storage);
  assert.equal(atelier.character(0), null);
  assert.equal(atelier.blankCharacter(1).ok, true);
  assert.equal(atelier.character(1).eyes, 'none');
  assert.equal(atelier.character(1).body, 'blue');
  assert.equal(atelier.character(0), null);
  assert.equal(open(storage).character(1).eyes, 'none');
  assert.equal(open(storage).coins(), 40);
});

test('unlocks are charged once and insufficient funds keep the previous choice', () => {
  const atelier = open();
  assert.equal(atelier.selectPart(0, 'ears', 'round').ok, true);
  assert.equal(atelier.selectPart(1, 'ears', 'round').ok, true);
  assert.equal(atelier.coins(), 25);
  assert.equal(atelier.selectPart(0, 'ears', 'bunny').ok, false);
  assert.equal(atelier.character(0).ears, 'round');
  assert.equal(atelier.coins(), 25);
});

test('coin credits are idempotent across reloads', () => {
  const storage = new Map();
  const transaction = { id: 'android:savrul_coin_100:receipt', amount: 100 };
  assert.equal(open(storage).credit([transaction, transaction]).amount, 100);
  const resumed = open(storage);
  assert.equal(resumed.credit([transaction]).amount, 0);
  assert.equal(resumed.coins(), 140);
});

test('a failed storage write exposes no uncommitted balance or upgrade', () => {
  const atelier = open(new Map(), { rejectSave: true });
  assert.equal(atelier.upgrade(0, 'pistol', 'damage').ok, false);
  assert.equal(atelier.weapon(0, 'pistol').damage, 0);
  assert.equal(atelier.coins(), 40);
});

test('competitive snapshots keep skins but remove stat boosts', () => {
  const atelier = open();
  atelier.credit([{ id: 'test', amount: 300 }]);
  assert.equal(atelier.selectSkin(0, 'smg', 'mint').ok, true);
  assert.equal(atelier.upgrade(0, 'smg', 'damage').ok, true);
  assert.equal(atelier.upgrade(0, 'smg', 'duration').ok, true);
  assert.equal(atelier.upgrade(0, 'pistol', 'duration').ok, false);
  const cooperative = atelier.snapshot(0, true).loadout.smg;
  const competitive = atelier.snapshot(0, false).loadout.smg;
  assert.equal(cooperative.damage, 1);
  assert.equal(cooperative.duration, 1);
  assert.equal(competitive.damage, 0);
  assert.equal(competitive.duration, 0);
  assert.equal(competitive.skin, 'mint');
});

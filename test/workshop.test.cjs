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

test('the workshop belongs to the local profile and the guest uses a default character', () => {
  const storage = new Map();
  const atelier = open(storage);
  const before = atelier.coins();
  assert.equal(atelier.character(0), null);
  assert.equal(atelier.blankCharacter(0).ok, true);
  assert.equal(atelier.blankCharacter(1).ok, false);
  assert.equal(atelier.character(1), null);
  assert.equal(open(storage).character(0).eyes, 'none');
  assert.equal(open(storage).coins(), before);
});

test('unlocks are charged once and insufficient funds keep the previous choice', () => {
  // Existing account with the one-off development grant already spent.
  const storage = new Map();
  open(storage);
  const key = 'savrul-workshop-v1';
  storage.set(key, JSON.stringify({ ...JSON.parse(storage.get(key)), coins: 40 }));
  const atelier = open(storage);
  assert.equal(atelier.selectPart(0, 'ears', 'round').ok, true);
  assert.equal(atelier.selectPart(0, 'ears', 'round').ok, true);
  assert.equal(atelier.coins(), 25);
  assert.equal(atelier.selectPart(0, 'ears', 'bunny').ok, false);
  assert.equal(atelier.character(0).ears, 'round');
  assert.equal(atelier.coins(), 25);
});

test('coin credits are idempotent across reloads', () => {
  const storage = new Map();
  const before = open(storage).coins();
  const transaction = { id: 'android:savrul_coin_100:receipt', amount: 100 };
  assert.equal(open(storage).credit([transaction, transaction]).amount, 100);
  const resumed = open(storage);
  assert.equal(resumed.credit([transaction]).amount, 0);
  assert.equal(resumed.coins(), before + 100);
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

test('monthly goals reset while rewards, arena cards and achievements persist', () => {
  const store = new Map();
  const shop = open(store);
  const day = new Date(2026, 11, 31);
  const next = new Date(2027, 0, 1);
  const match = { bg: 'bg_rio', won: true, ko: 3, falls: 0 };
  assert.equal(shop.finishMatch(match, day).earned, 7);
  assert.equal(shop.finishMatch(match, day).earned, 1);
  assert.equal(shop.finishMatch(match, day).earned, 4);
  const book = open(store).album(next);
  assert.equal(book.matches, 0);
  assert.equal(book.cards.length, 1);
  assert.equal(book.badges.length, 3);
  assert.equal(book.clay, 12);
});

test('crafting spends clay and coins once, in the same save', () => {
  const store = new Map();
  const shop = open(store);
  const before = shop.coins();
  assert.equal(shop.selectPart(0, 'motion', 'spring').ok, false);
  assert.equal(shop.coins(), before);
  shop.finishMatch({ bg: 'bg_lake', won: true, ko: 1, falls: 1 });
  assert.equal(open(store, { rejectSave: true }).selectPart(0, 'motion', 'spring').ok, false);
  assert.equal(open(store).album().clay, 3);
  assert.equal(shop.selectPart(0, 'motion', 'spring').ok, true);
  assert.equal(shop.selectPart(0, 'motion', 'spring').ok, true);
  assert.equal(open(store).album().clay, 0);
  assert.equal(shop.coins(), before - 10);
  assert.equal(open(store).character(0).motion, 'spring');
});

test('capacity follows the existing upgrade level only in eligible matches', () => {
  const shop = open();
  shop.upgrade(0, 'smg', 'duration');
  assert.equal(shop.extraUses('smg', shop.snapshot(0, true).loadout.smg), 8);
  assert.equal(shop.extraUses('smg', shop.snapshot(0, false).loadout.smg), 0);
  assert.equal(shop.extraUses('pistol', { duration: 2 }), 0);
});

test('weapon perks are bought per weapon, also for the pistol, and only reach eligible matches', () => {
  const store = new Map();
  const shop = open(store);
  const before = shop.coins();
  assert.equal(shop.upgrade(0, 'pistol', 'perk').ok, true);
  assert.equal(shop.upgrade(0, 'shot', 'perk').ok, true);
  assert.equal(shop.upgrade(0, 'shot', 'perk').ok, true);
  assert.equal(shop.coins(), before - 40 - 40 - 75);
  const reloaded = open(store);
  assert.equal(reloaded.weapon(0, 'pistol').perk, 1);
  assert.equal(reloaded.weapon(0, 'shot').perk, 2);
  assert.equal(reloaded.snapshot(0, true).loadout.shot.perk, 2);
  assert.equal(reloaded.snapshot(0, false).loadout.shot.perk, 0);
  assert.match(reloaded.perks.shot.effect(2), /\+2 saçma/);
});

test('character abilities level up to three, survive reloads and vanish from competitive snapshots', () => {
  const store = new Map();
  const shop = open(store);
  const before = shop.coins();
  for (let k = 0; k < 3; k++) assert.equal(shop.train(0, 'jump').ok, true);
  assert.equal(shop.train(0, 'jump').ok, false);
  assert.equal(shop.train(1, 'speed').ok, false);
  assert.equal(shop.train(0, 'flying').ok, false);
  assert.equal(shop.coins(), before - 40 - 80 - 130);
  const reloaded = open(store);
  assert.equal(reloaded.ability(0).jump, 3);
  assert.equal(reloaded.ability(0).armor, 0);
  assert.equal(reloaded.snapshot(0, true).abilities.jump, 3);
  assert.equal(reloaded.snapshot(0, false).abilities.jump, 0);
  assert.match(reloaded.abilities.guard.effect(2), /0,2 sn kalkan · 1,8 sn dolum/);
});

test('ability purchase needs coins and old saves without abilities still load', () => {
  const store = new Map();
  open(store);
  const key = 'savrul-workshop-v1';
  store.set(key, JSON.stringify({ ...JSON.parse(store.get(key)), coins: 30 }));
  const shop = open(store);
  assert.deepEqual({ ...shop.ability(0) }, { speed: 0, jump: 0, armor: 0, guard: 0 });
  assert.equal(shop.train(0, 'armor').ok, false);
  assert.equal(shop.coins(), 30);
});

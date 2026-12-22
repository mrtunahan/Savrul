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
  // The tests were written against the development balance; grant it here so they do not
  // depend on SAVRUL_TEST_COINS, which is 0 in release builds.
  const shop = context.window.SavrulWorkshop;
  if (!options.rejectSave) shop.credit([{ id: 'test:grant-5000', amount: 5000 }]);
  return shop;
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

test('rarity follows price and crafted parts are at least rare', () => {
  const shop = open();
  const find = (part, id) => shop.parts[part].items.find(item => item.id === id);
  assert.equal(shop.rarityOf(find('eyes', 'wide')), 'common');
  assert.equal(shop.rarityOf(find('body', 'gold')), 'rare');
  assert.equal(shop.rarityOf(find('body', 'galaxy')), 'epic');
  assert.equal(shop.rarityOf(find('hair', 'flame')), 'legendary');
  assert.equal(shop.rarityOf(find('body', 'lagoon')), 'rare');
  assert.equal(shop.rarityOf(find('body', 'snow')), 'epic');
});

test('seasonal recipes craft only in their season and stay owned afterwards', () => {
  const store = new Map();
  const shop = open(store);
  for (let k = 0; k < 4; k++) shop.finishMatch({ bg: 'bg_lake', won: false, ko: 0, falls: 1 }, new Date(2026, 11, 2));
  assert.equal(shop.seasonOf(new Date(2026, 11, 13)), 'kis');
  assert.equal(shop.seasonOf(new Date(2027, 6, 1)), 'yaz');
  assert.equal(shop.seasonDaysLeft(new Date(2026, 11, 13)), 78);
  assert.equal(shop.selectPart(0, 'body', 'mango', new Date(2026, 11, 13)).ok, false);
  assert.equal(shop.selectPart(0, 'body', 'snow', new Date(2026, 11, 13)).ok, true);
  assert.equal(open(store).character(0).body, 'snow');
  assert.equal(open(store).selectPart(0, 'body', 'snow', new Date(2027, 6, 1)).ok, true);
});

test('designs save, wear and delete with a cleaned character name', () => {
  const store = new Map();
  const shop = open(store);
  shop.selectPart(0, 'ears', 'bunny');
  assert.equal(shop.nameCharacter('  Hamur<b>cu\u0000 Kral Büyük  ').ok, true);
  assert.equal(open(store).characterName(), 'Hamurbcu Kral');
  assert.equal(shop.saveDesign(1, 'Tavşan').ok, true);
  shop.resetCharacter(0);
  assert.equal(shop.character(0), null);
  assert.equal(shop.wearDesign(0).ok, false);
  assert.equal(shop.wearDesign(1).ok, true);
  const again = open(store);
  assert.equal(again.character(0).ears, 'bunny');
  assert.equal(again.characterName(), 'Tavşan');
  assert.equal(again.designs()[1].name, 'Tavşan');
  assert.equal(again.saveDesign(4, 'x').ok, false);
  assert.equal(again.deleteDesign(1).ok, true);
  assert.equal(open(store).designs()[1], null);
});

test('share codes round-trip, reject typos and list the parts still to buy', () => {
  const shop = open();
  const setup = { ...shop.standard, body: 'galaxy', eyes: 'star', hair: 'flame', accessory: 'crown' };
  const code = shop.shareCode(setup);
  assert.match(code, /^SVR-[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]$/);
  const read = shop.readCode(code.toLowerCase().replace(/-/g, ' '));
  assert.deepEqual({ ...read.setup }, { ...setup });
  assert.deepEqual([...read.missing.map(m => m.id)].sort(), ['crown', 'flame', 'galaxy', 'star']);
  const typo = code.slice(0, 5) + (code[5] === 'A' ? 'B' : 'A') + code.slice(6);
  assert.equal(shop.readCode(typo), null);
  assert.equal(shop.readCode('SVR-1234'), null);
});

test('a shared setup is worn part by part and unowned parts keep the current look', () => {
  const store = new Map();
  const shop = open(store);
  shop.selectPart(0, 'ears', 'bunny');
  shop.selectPart(0, 'eyes', 'star');
  const result = shop.wearSetup(0, { ...shop.standard, body: 'blue', ears: 'bunny', eyes: 'heart', hair: 'flame' });
  assert.equal(result.ok, true);
  assert.equal(result.skipped, 2);
  const worn = open(store).character(0);
  assert.equal(worn.body, 'blue');
  assert.equal(worn.ears, 'bunny');
  assert.equal(worn.eyes, 'star');
  assert.equal(worn.hair, 'none');
  assert.equal(shop.wearSetup(1, shop.standard).ok, false);
  assert.equal(shop.wearSetup(0, null).ok, false);
});

test('the four free clay friends preserve customization, saved designs and sharing', () => {
  const storage = new Map();
  const shop = open(storage);
  const balance = shop.coins();
  assert.equal(shop.friends.length,4);
  for (const [i, f] of shop.friends.entries()) {
    assert.equal(shop.selectPart(0, 'body', f.id).ok, true);
    assert.equal(shop.selectPart(0, 'eyes', 'round').ok, true);
    assert.equal(shop.saveDesign(i, f.name).ok, true);
    const restored = open(storage);
    assert.equal(restored.designs()[i].setup.body, f.id);
    assert.equal(restored.readCode(shop.shareCode()).setup.body, f.id);
    assert.equal(restored.snapshot(0, false).appearance.body, f.id);
    assert.equal(restored.coins(), balance);
  }
});

test('ten toys keep network order, apply new attachments in solo play and keep only skins in competitive play', () => {
  const storage = new Map();
  const shop = open(storage);
  assert.deepEqual(Object.keys(shop.arms),['pistol','smg','shot','rocket','glove','gum','swirl','band','rose','octo']);
  shop.credit([{id:'toy-test',amount:3000}]);
  for (const [id,uses] of Object.entries({gum:3,swirl:2,band:4,rose:2,octo:2})) {
    assert.equal(shop.selectSkin(0,id,'mint').ok,true);
    for (const key of ['perk','damage','duration']) {
      for (let level=1;level<=3;level++) assert.equal(shop.upgrade(0,id,key).ok,true);
      assert.equal(shop.upgrade(0,id,key).ok,false);
    }
    const restored=open(storage);
    const solo=restored.snapshot(0,true).loadout[id];
    assert.equal(solo.perk,3);
    assert.equal(restored.extraUses(id,solo),uses*3);
    assert.equal(restored.extraSeconds(solo),30);
    assert.equal(restored.multiplier(solo),1.24);
    assert.deepEqual({...restored.snapshot(0,false).loadout[id]},
      {skin:'mint',perk:0,damage:0,duration:0});
    assert.equal(restored.snapshot(1,true).loadout[id].perk,0);
  }
});

test('head accessories persist independently of clothing and abilities, including old share codes', () => {
  const storage = new Map(), shop = open(storage);
  assert.equal(shop.readCode('SVR-2222-2222-9').setup.orbit, 'none');
  assert.equal(shop.selectPart(0,'accessory','bow').ok,true);
  const before = shop.coins();
  for (const id of ['bird','star','daisy','feather','bolt','snow','all','none']) {
    assert.equal(shop.selectPart(0,'orbit',id).ok,true);
    assert.equal(shop.saveDesign(0,'Baş üstü').ok,true);
    const saved = open(storage);
    assert.equal(saved.designs()[0].setup.orbit,id);
    assert.equal(saved.snapshot(0,false).appearance.orbit,id);
    assert.equal(saved.character(0).accessory,'bow');
    assert.equal(saved.coins(),before);
    assert.equal(saved.readCode(shop.shareCode()).setup.orbit,id);
  }
});

test('the Hamur Kartı levels with points, pays each tier once and resets monthly', () => {
  const store = new Map();
  const shop = open(store);
  const day = new Date(2026, 11, 10), later = new Date(2027, 0, 2);
  const coins = shop.coins();
  assert.equal(shop.card(day).tier, 0);
  assert.equal(shop.claimTier('free', 1, day).ok, false);
  const up = shop.cardXp(450, day);
  assert.deepEqual([up.before, up.after], [0, 2]);
  assert.equal(shop.card(day).into, 50);
  assert.equal(shop.card(day).ready, 2);
  // Gold rewards wait for the card; free ones are claimed once.
  assert.match(shop.claimTier('gold', 1, day).message, /Altın Kart/);
  assert.deepEqual([...shop.claimTier('free', 1, day).rewards.map(r => r.coins)], [8]);
  assert.equal(shop.claimTier('free', 1, day).ok, false);
  assert.equal(shop.claimTier('free', 3, day).ok, false);
  assert.equal(shop.coins(), coins + 8);
  // Buying the gold card unlocks the tiers already passed.
  assert.equal(shop.buyCard(day).ok, true);
  assert.equal(shop.buyCard(day).ok, false);
  assert.equal(shop.coins(), coins + 8 - 400);
  assert.equal(shop.card(day).ready, 3);
  const all = shop.claimAll(day);
  assert.equal(all.rewards.length, 3);
  assert.equal(open(store).card(day).ready, 0);
  assert.equal(shop.album(day).clay, 1);
  // The exclusive body needs tier 10 and cannot be bought in the workshop.
  const body = shop.card(day).set.body;
  assert.match(shop.selectPart(0, 'body', body).message, /Hamur Kartı/);
  shop.cardXp(10000, day);
  assert.equal(shop.card(day).tier, 30);
  assert.equal(shop.card(day).into, 200);
  const got = shop.claimTier('gold', 10, day).rewards[0];
  assert.deepEqual([got.part, got.id], ['body', body]);
  assert.equal(shop.selectPart(0, 'body', body).ok, true);
  assert.equal(shop.rarityOf(shop.parts.body.items.find(i => i.id === body)), 'legendary');
  // A new month starts a fresh card; owned parts stay.
  const fresh = open(store).card(later);
  assert.deepEqual([fresh.tier, fresh.gold, fresh.ready], [0, false, 0]);
  assert.equal(open(store).owns('body:' + body, 150), true);
});

test('a card part that is already owned pays coins instead', () => {
  const store = new Map();
  const shop = open(store);
  const a = new Date(2026, 11, 5), b = new Date(2027, 2, 5); // three months apart: same set
  const first = shop.card(a).set.body;
  assert.equal(shop.card(b).set.body, first);
  shop.buyCard(a); shop.cardXp(10 * 200, a);
  assert.equal(shop.claimTier('gold', 10, a).rewards[0].id, first);
  shop.buyCard(b); shop.cardXp(10 * 200, b);
  const before = shop.coins();
  const second = shop.claimTier('gold', 10, b).rewards[0];
  assert.equal(second.coins, 60);
  assert.equal(shop.coins(), before + 60);
});

test('the gift calendar pays once a day, waits over missed days and loops after seven', () => {
  const store = new Map();
  const shop = open(store);
  const coins = shop.coins();
  const day = n => new Date(2026, 11, 1 + n, 10);
  assert.equal(shop.login(day(0)).can, true);
  assert.equal(shop.claimLogin(day(0)).gift.coins, 10);
  assert.equal(shop.claimLogin(day(0)).ok, false);
  assert.equal(open(store).login(day(0)).can, false);
  // Five days away: the next gift is still the second one.
  assert.equal(shop.claimLogin(day(5)).gift.clay, 2);
  assert.equal(shop.album(day(5)).clay, 2);
  shop.claimLogin(day(6));
  assert.equal(shop.claimLogin(day(7)).gift.points, 100);
  assert.equal(shop.card(day(7)).xp, 100);
  for (const n of [8, 9]) shop.claimLogin(day(n));
  const big = shop.claimLogin(day(10));
  assert.deepEqual([big.day, big.gift.coins, big.gift.clay], [6, 50, 3]);
  assert.equal(shop.login(day(11)).day, 0);
  assert.equal(shop.login(day(11)).round, 2);
  assert.equal(shop.coins(), coins + 10 + 15 + 20 + 50);
});

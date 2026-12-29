const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const code = readFileSync(join(__dirname, '../www/cloud.js'), 'utf8');

function boot(data = new Map()) {
  const window = {};
  runInNewContext(code, { window, document: { readyState: 'loading', addEventListener() {} }, Object, JSON, TextEncoder,
    localStorage: { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) } });
  return { cloud: window.SavrulCloud, data };
}
const save = ({ xp = 0, camp = 0, coins = 40, credited = {}, owned = [], card, at = 1, name = 'Pamuk' } = {}) => ({ v: 1, at, d: {
  'savrul-prog': JSON.stringify({ xp, camp }), 'savrul-online': JSON.stringify({ nm: name }),
  'savrul-workshop-v1': JSON.stringify({ coins, owned, characters: [null, null], weapons: [{}, {}], credited, card }) } });
const text = o => JSON.stringify(save(o));

test('the most advanced backup of another install wins, the newest on a tie', () => {
  const { best } = boot().cloud._;
  const slots = { own: text({ xp: 999 }), a: text({ xp: 50, at: 9 }), b: text({ xp: 80, at: 1 }), c: text({ xp: 80, at: 5 }), empty: text(), broken: '{"v":1' };
  assert.equal(best(slots, 'own').id, 'c');
  assert.equal(best({ own: text({ xp: 9 }), empty: text() }, 'own'), null);
});

test('a fresh install restores, a played one asks only when the backup is ahead', () => {
  const { decide, best, info } = boot().cloud._, other = best({ a: text({ xp: 80 }) }, 'me');
  assert.equal(decide(info(save()), other), 'restore');
  assert.equal(decide(info(save({ xp: 10 })), other), 'ask');
  assert.equal(decide(info(save({ xp: 80 })), other), 'none');
  assert.equal(decide(info(save()), null), 'none');
});

test('a staged backup is written before the game starts, only known keys, language kept', () => {
  const s = save({ xp: 70 }); s.d.savrul_lang = 'fr'; s.d.other = 'x';
  const { cloud, data } = boot(new Map([['savrul-cloud-next', JSON.stringify(s)], ['savrul_lang', 'tr'], ['savrul_rank', '{"id":"new"}']]));
  assert.equal(cloud.restored, true);
  assert.equal(JSON.parse(data.get('savrul-prog')).xp, 70);
  assert.equal(data.get('savrul_lang'), 'tr');
  assert.equal(data.has('savrul_rank'), false);
  assert.equal(data.has('other'), false);
  assert.equal(data.has('savrul-cloud-next'), false);
  assert.equal(JSON.parse(data.get('savrul-cloud')).done, true);
});

test('a broken staged backup leaves the current save alone', () => {
  const { cloud, data } = boot(new Map([['savrul-cloud-next', '{"v":1,"d":{}}'], ['savrul-prog', '{"xp":5}']]));
  assert.equal(cloud.restored, false);
  assert.equal(data.get('savrul-prog'), '{"xp":5}');
});

test('coins and the card bought on this device survive a restore, once', () => {
  const { keepPurchases } = boot().cloud._;
  const local = save({ coins: 340, credited: { 'ios:savrul_coin_300:t1': true, 'ios:savrul_coin_100:t0': true, 'ios:savrul_hamur_karti:t2': true, 'login:1': true }, card: { month: 5, xp: 1, gold: true } });
  const out = JSON.parse(keepPurchases(save({ coins: 50, credited: { 'ios:savrul_coin_100:t0': true }, card: { month: 5, xp: 90, gold: false } }), local).d['savrul-workshop-v1']);
  assert.equal(out.coins, 350);
  assert.equal(out.card.gold, true); assert.equal(out.card.xp, 90);
  assert.equal('login:1' in out.credited, false);
});

test('old slots are dropped but never the most advanced one', () => {
  const { surplus } = boot().cloud._;
  const slots = { me: text({ xp: 1 }), old: text({ xp: 500, at: 1 }), b: text({ xp: 5, at: 2 }), c: text({ xp: 5, at: 3 }), d: text({ xp: 5, at: 4 }) };
  assert.deepEqual([...surplus(slots, 'me', 100)], ['b']);
  assert.deepEqual([...surplus(slots, 'me', 9e5 - 400)].includes('old'), text({ xp: 500 }).length > 400);
});

test('hediye, hamur, serbest tasarım ve eğitim tek başına ilerlemedir', () => {
  const { info, best, decide } = boot().cloud._;
  for (const extra of [{ login: { n: 1 }, coins: 50 }, { clay: 1 }, { designs: [null, { name: 'Kuş' }] },
    { characters: [{ body: 'blue' }] }, { charName: 'Kuş' }, { card: { xp: 10 } }]) {
    const s = save();
    s.d['savrul-workshop-v1'] = JSON.stringify({ ...JSON.parse(s.d['savrul-workshop-v1']), ...extra });
    assert.ok(best({ x: JSON.stringify(s) }, 'me'));
    assert.equal(decide(info(s), best({ new: text({ xp: 150 }) }, 'me')), 'ask');
  }
  assert.equal(info(save()).fresh, true);
  const s = save(); s.d['savrul-prog'] = '{"tut":true}';
  assert.equal(info(s).fresh, false);
});

test('ay geçişi eski satın alma işlemini yeni Altın Kart saymaz, yeni ayı geriye almaz', () => {
  const { keepPurchases } = boot().cloud._;
  const key = 'savrul-workshop-v1', id = 'ios:savrul_hamur_karti:nisan';
  const target = save({ card: { month: 5, xp: 700, free: [1], gold: false } });
  for (const receipt of [true, { month: 4, refund: 0 }]) {
    for (const card of [{ month: 4, gold: true }, { month: 5, gold: false }, { month: 5, gold: true }]) {
      const local = save({ credited: { [id]: receipt }, card });
      const out = keepPurchases(target, local);
      const expected = JSON.parse(target.d[key]).card;
      // Eski kayıt ancak kaynakta aynı ay için açık bir Altın Kart varsa bunu korur.
      if (receipt === true && card.month === 5 && card.gold) Object.assign(expected, { gold: true, goldClaimed: [] });
      assert.deepEqual(JSON.parse(out.d[key]).card, expected);
      assert.deepEqual(keepPurchases(out, local).d[key], out.d[key]);
    }
  }
});

test('yeni makbuz, aynı ayda alınan ödülleri ve tek seferlik iadeyi korur', () => {
  const { keepPurchases } = boot().cloud._, key = 'savrul-workshop-v1';
  const local = save({ credited: { 'ios:savrul_hamur_karti:t1': { month: 5, refund: 0 },
    'ios:savrul_hamur_karti:t2': { month: 5, refund: 400 } }, card: { month: 5, gold: true, goldClaimed: [1] } });
  const out = keepPurchases(save({ card: { month: 5, xp: 600, gold: false, goldClaimed: [2] } }), local);
  const data = JSON.parse(keepPurchases(out, local).d[key]);
  assert.equal(data.coins, 440);
  assert.deepEqual(data.card, { month: 5, xp: 600, gold: true, goldClaimed: [2, 1] });
  assert.equal(keepPurchases({ d: {} }, local).d[key], local.d[key]);
});

test('gerçek atölye kaydı hediye ve satın alma ayını taşır, Mayıs kartı ücretsiz kalır', () => {
  const data = new Map(), window = {};
  const storage = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
  runInNewContext(readFileSync(join(__dirname, '../www/workshop.js'), 'utf8'), { window, localStorage: storage });
  const shop = window.SavrulWorkshop, cloud = boot(data).cloud._;
  const april = new Date(2027, 3, 30), may = new Date(2027, 4, 1);
  const key = 'savrul-workshop-v1', id = 'ios:savrul_hamur_karti:real';
  shop.claimLogin(april);
  assert.equal(cloud.info(cloud.snapshot()).fresh, false);
  assert.equal(shop.giftCard(id, april).result, 'card');
  const receipt = JSON.parse(data.get(key)).credited[id];
  assert.equal(receipt.month, shop.card(april).month);
  shop.cardXp(100, may);
  const target = save({ card: { month: shop.card(may).month, xp: 500, gold: false } });
  const merged = cloud.keepPurchases(target, cloud.snapshot());
  assert.deepEqual(JSON.parse(merged.d[key]).card, JSON.parse(target.d[key]).card);
  assert.equal(shop.giftCard(id, may).result, 'skip');
});

test('iCloud kotası karakter yerine UTF-8 baytlarıyla ölçülür', () => {
  const { surplus } = boot().cloud._;
  const backup = text({ xp: 10, name: '🧸'.repeat(10) });
  assert.deepEqual([...surplus({ old: backup }, 'me', 9e5 - backup.length)], ['old']);
});

test('iCloud kota bildirimi ve yazma hatası görünür olur, ilk hediye cihazda kalır', async () => {
  const data = new Map([['savrul-cloud', '{"id":"me","done":true}'],
    ['savrul-workshop-v1', '{"login":{"n":1},"coins":50}']]);
  const events = {}, notes = [];
  let writes = 0;
  const plugin = {
    addListener(k, f) { events[k] = f; },
    async read() { return { slots: {} }; },
    async write() { writes++; throw Error('sync'); }
  };
  const document = { hidden: false, readyState: 'complete', addEventListener(k, f) { events[k] = f; } };
  const window = { Capacitor: { Plugins: { SavrulCloud: plugin } }, SavrulGame: { toast: msg => notes.push(msg) } };
  runInNewContext(code, { window, document, TextEncoder, setInterval() {},
    localStorage: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, String(v)) } });
  document.hidden = true;
  await events.visibilitychange();
  assert.equal(writes, 1);
  assert.equal(notes.length, 0);
  document.hidden = false;
  events.visibilitychange();
  assert.equal(notes.length, 1);
  assert.match(notes[0], /iCloud/);
  events.quota();
  assert.equal(notes.length, 1);
  assert.equal(JSON.parse(data.get('savrul-workshop-v1')).coins, 50);
});

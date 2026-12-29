const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { readFileSync } = require('node:fs');
const leagueClaims = require('../www/league-claim.js');
const who = { id: 'p1' }, prev = { season: '2027-01', coins: 100 };
const key = 'savrul_league_claim';
function setup() {
  const data = new Map(), calls = [], window = {};
  const storage = {
    getItem: k => data.get(k),
    setItem(k, v) { if (this.block === k) throw Error('quota'); data.set(k, v); },
    removeItem(k) { if (this.noRemove) throw Error('locked'); data.delete(k); }
  };
  runInNewContext(readFileSync(require.resolve('../www/workshop.js'), 'utf8'), { window, localStorage: storage });
  const shop = window.SavrulWorkshop;
  shop.claimLogin();
  const request = async body => { calls.push(body); if (storage.offline) throw Error('lost'); return prev; };
  const make = () => leagueClaims(storage, shop, request, () => 'a'.repeat(32));
  return { storage, calls, make, shop };
}
test('50 coin: dolu cüzdanda bekler, yeniden açılışta 150 olur, iki defa ödenmez', async () => {
  const { storage, calls, make, shop } = setup();
  storage.block = 'savrul-workshop-v1';
  await assert.rejects(make().deliver(who, prev));
  assert.equal(shop.coins(), 50);
  assert.equal(make().pending(who.id).confirmed, true);
  storage.block = null;
  storage.noRemove = true;
  await assert.rejects(make().deliver(who, null));
  assert.equal(shop.coins(), 150);
  storage.noRemove = false;
  assert.equal(await make().deliver(who, null), 0);
  assert.equal(shop.coins(), 150);
  assert.equal(make().pending(who.id), null);
  assert.equal(calls.length, 1);
});
test('bekleyen işlem saklanamıyorsa istek atılmaz, yanıt kaybında aynı kimlik kullanılır', async () => {
  const { storage, calls, make, shop } = setup();
  storage.block = key;
  await assert.rejects(make().deliver(who, prev));
  assert.equal(calls.length, 0);
  storage.block = null;
  storage.offline = true;
  await assert.rejects(make().deliver(who, prev));
  storage.offline = false;
  assert.equal(make().pending('p2'), null);
  const c = make();
  await Promise.all([c.deliver(who, null), c.deliver(who, null)]);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], calls[1]);
  assert.equal(shop.coins(), 150);
});

test('süresi dolmuş veya başka cihazda alınan ödül yeni sezonu engellemez', async () => {
  for (const reply of [{ coins: 0, expired: true }, { coins: 0, claimed: true }]) {
    const { storage, shop, make } = setup();
    const c = leagueClaims(storage, shop, async () => reply, () => 'a'.repeat(32));
    await c.deliver(who, prev);
    assert.equal(c.pending(who.id), null);
    assert.equal(shop.coins(), 50);
    assert.equal(await make().deliver(who, prev), 100);
  }
});

test('aynı cihazdaki iki hesap aynı sezonun ödülünü ayrı ayrı bir kez alır', async () => {
  const { storage, make, shop } = setup();
  storage.keyFor = (key, id) => key + ':' + id;
  const c = make();
  const other = { id: 'p2' };
  assert.deepEqual(await Promise.all([c.deliver(who, prev), c.deliver(other, prev)]), [100, 100]);
  assert.equal(await make().deliver(other, prev), 0);
  assert.equal(shop.coins(), 250);
});

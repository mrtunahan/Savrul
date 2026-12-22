const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const code = readFileSync(join(__dirname, '../www/cloud.js'), 'utf8');

function boot(data = new Map()) {
  const window = {};
  runInNewContext(code, { window, document: { readyState: 'loading', addEventListener() {} }, Object, JSON,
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

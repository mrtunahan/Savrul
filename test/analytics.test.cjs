const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

function open(plugin) {
  const data = new Map(), sent = [];
  const FirebaseAnalytics = plugin && {
    logEvent: async e => { sent.push(e); }, setUserProperty: async () => {}, setEnabled: async () => {}
  };
  const context = {
    window: FirebaseAnalytics ? { Capacitor: { Plugins: { FirebaseAnalytics } } } : {},
    localStorage: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }
  };
  for (const name of ['analytics', 'workshop']) runInNewContext(readFileSync(join(__dirname, '../www/' + name + '.js'), 'utf8'), context);
  return { stats: context.window.SavrulStats, shop: context.window.SavrulWorkshop, sent };
}

test('events are counted on the device and forwarded with clean names and values only', () => {
  const { stats, sent } = open(true);
  stats.track('Match End', { kind: 'quick', won: true, ko: 3, name: 'x'.repeat(300), obj: { a: 1 } });
  stats.track('match_end', { kind: 'camp', won: false });
  const s = stats.summary();
  assert.equal(s.totals.match_end, 2);
  assert.equal(s.activeDays, 1);
  assert.equal(sent[0].name, 'match_end');
  assert.deepEqual({ ...sent[0].params }, { kind: 'quick', won: 1, ko: 3, name: 'x'.repeat(100) });
  stats.setEnabled(false);
  stats.track('match_end');
  assert.equal(stats.summary().totals.match_end, 2);
});

test('the economy reports earnings and spending, but not the test grant', () => {
  const { stats, shop } = open(false);
  assert.equal(stats.connected(), false);
  assert.equal(stats.summary().totals.coins_earn, undefined);
  shop.credit([{ id: 'match:abc', amount: 14 }, { id: 'android:savrul_coin_300:t1', amount: 300 }]);
  shop.selectPart(0, 'body', 'gold');
  shop.upgrade(0, 'pistol', 'damage');
  const t = stats.summary().totals;
  assert.deepEqual([t.coins_earn, t.coins_earn_sum, t.coins_spend, t.coins_spend_sum], [2, 314, 2, 65]);
});

test('30 takvim günü sınırı, uzun ara ve kapalı paylaşımda gönderim kayıtları', () => {
  const date = n => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-');
  };
  const days = Object.fromEntries([60, 30, 29, 5, 3].map(n => [date(n), { app_open: 1 }]));
  const data = new Map([['savrul-stats-v1', JSON.stringify({ first: date(60), days })],
    ['savrul-stats-out', JSON.stringify(days)], ['savrul-cfg', '{"stats":0}']]);
  const window = {};
  runInNewContext(readFileSync(join(__dirname, '../www/analytics.js'), 'utf8'), {
    window, localStorage: { getItem: k => data.get(k), setItem: (k,v) => data.set(k,v) }
  });
  assert.deepEqual(Object.keys(JSON.parse(data.get('savrul-stats-v1')).days), [29,5,3].map(date));
  window.SavrulStats.track('app_open');
  assert.deepEqual(Object.keys(JSON.parse(data.get('savrul-stats-v1')).days), [29,5,3,0].map(date));
  assert.deepEqual(Object.keys(JSON.parse(data.get('savrul-stats-out'))), [date(3)]);
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { webcrypto } = require('node:crypto');

function open(plugins, config, debug = false, platform = 'android') {
  const data = new Map();
  const context = {
    window: {
      Capacitor: { getPlatform: () => platform, DEBUG: debug, Plugins: plugins },
      SavrulCoinConfig: { [platform]: config }
    },
    localStorage: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) },
    crypto: webcrypto, setTimeout, clearTimeout
  };
  for (const name of ['workshop', 'coin-store']) {
    runInNewContext(readFileSync(join(__dirname, '../www/' + name + '.js'), 'utf8'), context);
  }
  return { store: context.window.SavrulCoinStore, balance: context.window.SavrulWorkshop.coins, shop: context.window.SavrulWorkshop };
}

test('installed plugins without mobile keys leave both actions unavailable', async () => {
  const { store } = open({ Purchases: {}, AdMob: {} }, {});
  assert.equal(store.canPurchase, false);
  assert.equal(store.canAdvertise, false);
  await assert.rejects(store.products(), /Mağaza/);
  await assert.rejects(store.watchAd(), /reklam/);
});

test('cancelled purchases and previously credited receipts do not add coins', async () => {
  const product = { identifier: 'savrul_coin_300', priceString: '₺24,99' };
  const records = [];
  let cancel = true;
  const Purchases = {
    async configure() {},
    async getProducts() { return { products: [product, { identifier: 'unrelated' }] }; },
    async purchaseStoreProduct({ product }) {
      if (cancel) throw { userCancelled: true };
      records.push({ transactionIdentifier: 'receipt', productIdentifier: product.identifier });
      return this.getCustomerInfo();
    },
    async invalidateCustomerInfoCache() {},
    async getCustomerInfo() { return { customerInfo: { nonSubscriptionTransactions: records } }; }
  };
  const { store, balance } = open({ Purchases }, { revenueCatKey: 'test' });
  const initial = balance();
  assert.deepEqual(await store.products(), [product]);
  assert.equal(await store.buy(product), null);
  assert.equal(balance(), initial);
  cancel = false;
  assert.equal(await store.buy(product), 300);
  assert.equal(await store.checkTransactions(), 0);
  assert.equal(balance(), initial + 300);
});

test('only a completed rewarded ad credits the advertised amount', async () => {
  const listeners = new Map();
  let dismiss = true;
  const AdMob = {
    async requestConsentInfo() { return { status: 'NOT_REQUIRED' }; },
    async initialize() {},
    async prepareRewardVideoAd() {},
    async addListener(name, callback) {
      listeners.set(name, callback);
      return { remove: () => listeners.delete(name) };
    },
    async showRewardVideoAd() {
      if (!dismiss) return { amount: 1 };
      listeners.get('onRewardedVideoAdDismissed')();
      return { amount: 0 };
    }
  };
  const { store, balance } = open({ AdMob }, { rewardedUnit: 'test' });
  const initial = balance();
  assert.equal(await store.watchAd(), 0);
  assert.equal(balance(), initial);
  dismiss = false;
  assert.equal(await store.watchAd(), store.rewardCoins);
  assert.equal(balance(), initial + store.rewardCoins);
  assert.equal(listeners.size, 0);
});

test('a match bonus doubles once, needs a finished ad and stops at the daily limit', async () => {
  let finish = true;
  const listeners = new Map();
  const AdMob = {
    async requestConsentInfo() { return { status: 'NOT_REQUIRED' }; },
    async initialize() {},
    async prepareRewardVideoAd() {},
    async addListener(name, callback) { listeners.set(name, callback); return { remove: () => listeners.delete(name) }; },
    async showRewardVideoAd() {
      if (finish) return { amount: 1 };
      listeners.get('onRewardedVideoAdDismissed')();
      return { amount: 0 };
    }
  };
  const { store, balance } = open({ AdMob }, { rewardedUnit: 'test' });
  const start = balance();
  assert.equal(store.adsLeft(), store.dailyAds);
  finish = false;
  assert.equal(await store.doubleMatch({ sum: 14, id: 'm1' }), 0);
  assert.equal(balance(), start);
  assert.equal(store.adsLeft(), store.dailyAds);
  finish = true;
  assert.equal(await store.doubleMatch({ sum: 14, id: 'm1' }), 14);
  assert.equal(await store.doubleMatch({ sum: 14, id: 'm1' }), 0);
  assert.equal(await store.doubleMatch({ sum: 500, id: 'm2' }), 60);
  assert.equal(balance(), start + 74);
  while (store.adsLeft()) await store.watchAd();
  await assert.rejects(store.doubleMatch({ sum: 10, id: 'm3' }), /hakkın doldu/);
  await assert.rejects(store.watchAd(), /hakkın doldu/);
});

test('a gold card bought in the store opens only this month and is never applied twice', async () => {
  const product = { identifier: 'savrul_hamur_karti', priceString: '₺49,99' };
  const now = new Date(), old = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const records = [{ transactionIdentifier: 'last-month', productIdentifier: product.identifier, purchaseDate: old.toISOString() }];
  let cancel = true;
  const Purchases = {
    async configure() {},
    async getProducts() { return { products: [product] }; },
    async purchaseStoreProduct() {
      if (cancel) throw { userCancelled: true };
      records.push({ transactionIdentifier: 'card-' + records.length, productIdentifier: product.identifier, purchaseDate: new Date().toISOString() });
      return this.getCustomerInfo();
    },
    async invalidateCustomerInfoCache() {},
    async getCustomerInfo() { return { customerInfo: { nonSubscriptionTransactions: records } }; }
  };
  const { store, balance, shop } = open({ Purchases }, { revenueCatKey: 'test' });
  assert.equal((await store.products())[0].identifier, 'savrul_hamur_karti');
  // A restore finds last month's card but does not open this month's.
  assert.equal(await store.checkTransactions(), 0);
  assert.equal(shop.card().gold, false);
  assert.equal(await store.buyCard(product), null);
  assert.equal(shop.card().gold, false);
  cancel = false;
  const coins = balance();
  assert.equal(await store.buyCard(product), true);
  assert.equal(shop.card().gold, true);
  assert.equal(balance(), coins);
  await store.checkTransactions();
  assert.equal(balance(), coins);
  // A second purchase while the card is open returns its price as coins.
  assert.equal(await store.buyCard(product), true);
  assert.equal(balance(), coins + 400);
});

test('Android ve iOS debug sürümlerinde yalnız test reklamı istenir', async () => {
  for (const platform of ['android', 'ios']) for (const debug of [true, false]) {
    let options;
    const AdMob = {
      async requestConsentInfo() { return { status: 'NOT_REQUIRED' }; },
      async initialize() {},
      async prepareRewardVideoAd(o) { options = o; },
      async addListener() { return { remove() {} }; },
      async showRewardVideoAd() { return { amount: 1 }; }
    };
    const { store } = open({ AdMob }, { rewardedUnit: 'publisher' }, debug, platform);
    await store.watchAd();
    assert.equal(options.isTesting, debug);
    const sample = platform === 'android' ? '5224354917' : '1712485313';
    assert.equal(options.adId, debug ? 'ca-app-pub-3940256099942544/' + sample : 'publisher');
  }
});

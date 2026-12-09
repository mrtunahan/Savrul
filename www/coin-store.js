'use strict';

window.SavrulCoinStore = (() => {
  const shop = window.SavrulWorkshop;
  const cap = window.Capacitor;
  const platform = cap?.getPlatform?.();
  const config = window.SavrulCoinConfig?.[platform] || {};
  const ads = cap?.Plugins?.AdMob;
  const purchases = cap?.Plugins?.Purchases;
  const packs = { savrul_coin_100: 100, savrul_coin_300: 300, savrul_coin_800: 800 };
  const rewardCoins = 20;
  const canPurchase = Boolean(purchases && config.revenueCatKey);
  const canAdvertise = Boolean(ads && config.rewardedUnit);
  let configured, adInitialized, active = false;

  async function exclusive(action) {
    if (active) throw new Error('Önce açık işlemi tamamla.');
    active = true;
    try { return await action(); }
    finally { active = false; }
  }
  async function connect() {
    if (!canPurchase) throw new Error('Mağaza bu cihazda etkin değil.');
    configured ||= purchases.configure({ apiKey: config.revenueCatKey }).catch(error => {
      configured = null;
      throw error;
    });
    await configured;
  }
  function reconcile(transactions = []) {
    const entries = transactions.filter(transaction =>
      typeof transaction?.transactionIdentifier === 'string' &&
      transaction.transactionIdentifier && Object.hasOwn(packs, transaction.productIdentifier)
    ).map(transaction => ({
      id: platform+':'+transaction.productIdentifier+':'+transaction.transactionIdentifier,
      amount: packs[transaction.productIdentifier]
    }));
    if (!entries.length) return 0;
    const result = shop.credit(entries);
    if (!result.ok) throw new Error(result.message);
    return result.amount;
  }

  async function products() {
    await connect();
    const response = await purchases.getProducts({ productIdentifiers: Object.keys(packs), type: 'NON_SUBSCRIPTION' });
    return response.products.filter(product => Object.hasOwn(packs, product.identifier));
  }
  async function checkTransactions() {
    return exclusive(async () => {
      await connect();
      await purchases.invalidateCustomerInfoCache();
      const { customerInfo } = await purchases.getCustomerInfo();
      return reconcile(customerInfo?.nonSubscriptionTransactions);
    });
  }
  async function buy(product) {
    return exclusive(async () => {
      await connect();
      try {
        const { customerInfo } = await purchases.purchaseStoreProduct({ product });
        return reconcile(customerInfo?.nonSubscriptionTransactions);
      } catch (error) {
        if (error?.userCancelled || String(error?.code) === '1') return null;
        throw error;
      }
    });
  }
  async function watchAd() {
    return exclusive(async () => {
      if (!canAdvertise) throw new Error('Ödüllü reklam bu cihazda etkin değil.');
      let consent = await ads.requestConsentInfo();
      if (consent.status === 'REQUIRED' && consent.isConsentFormAvailable) consent = await ads.showConsentForm();
      if (!['NOT_REQUIRED', 'OBTAINED'].includes(consent.status)) {
        throw new Error('Reklam için gizlilik izni alınamadı.');
      }
      adInitialized ||= ads.initialize({}).catch(error => { adInitialized = null; throw error; });
      await adInitialized;
      await ads.prepareRewardVideoAd({ adId: config.rewardedUnit, npa: true });

      let finish;
      const closed = new Promise(resolve => { finish = resolve; });
      let timeout;
      const hooks = [];
      try {
        hooks.push(await ads.addListener('onRewardedVideoAdDismissed', () => finish(false)));
        hooks.push(await ads.addListener('onRewardedVideoAdFailedToShow', () => finish(false)));
        const earned = await Promise.race([
          ads.showRewardVideoAd().then(reward => Number(reward?.amount) > 0),
          closed,
          new Promise(resolve => { timeout = setTimeout(() => resolve(false), 120000); })
        ]);
        if (!earned) return 0;
        const result = shop.credit([{ id: 'reward:'+Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-'), amount: rewardCoins }]);
        if (!result.ok) throw new Error(result.message);
        return result.amount;
      } finally {
        clearTimeout(timeout);
        await Promise.allSettled(hooks.map(hook => hook.remove()));
      }
    });
  }
  return { packs, rewardCoins, canPurchase, canAdvertise, products, checkTransactions, buy, watchAd };
})();

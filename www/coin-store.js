'use strict';

window.SavrulCoinStore = (() => {
  const shop = window.SavrulWorkshop;
  const cap = window.Capacitor;
  const platform = cap?.getPlatform?.();
  const config = window.SavrulCoinConfig?.[platform] || {};
  const ads = cap?.Plugins?.AdMob;
  // Debug paketinde yayıncı kimliğini reklam isteğine hiç aktarma.
  const testing = cap?.DEBUG === true;
  const rewardedUnit = testing
    ? { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' }[platform]
    : config.rewardedUnit;
  const purchases = cap?.Plugins?.Purchases;
  const packs = { savrul_coin_100: 100, savrul_coin_300: 300, savrul_coin_800: 800 };
  // The gold Hamur Kartı as a consumable product: it opens the card of the month it was bought in.
  const cardProduct = 'savrul_hamur_karti';
  const sameMonth = (iso, now = new Date()) => { const d = new Date(iso); return !isNaN(d) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); };
  const rewardCoins = 20;
  // Rewarded ads per calendar day, shared by the reward box and the match bonus.
  const dailyAds = 8, adKey = 'savrul-ads';
  const today = () => new Date().toDateString();
  function adLog() {
    try {
      const log = JSON.parse(localStorage.getItem(adKey) || 'null');
      if (log && log.d === today() && Number.isSafeInteger(log.n) && log.n >= 0) return log;
    } catch {}
    return { d: today(), n: 0 };
  }
  const adsLeft = () => canAdvertise ? Math.max(0, dailyAds - adLog().n) : 0;
  function countAd() {
    const log = adLog(); log.n++;
    try { localStorage.setItem(adKey, JSON.stringify(log)); } catch {}
  }
  const canPurchase = Boolean(purchases && config.revenueCatKey);
  const canAdvertise = Boolean(ads && rewardedUnit);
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
  function reconcileCard(transactions = []) {
    let card = false;
    for (const t of transactions) {
      if (t?.productIdentifier !== cardProduct || typeof t.transactionIdentifier !== 'string' || !t.transactionIdentifier) continue;
      if (!sameMonth(t.purchaseDate)) continue;
      const r = shop.giftCard(platform + ':' + cardProduct + ':' + t.transactionIdentifier, new Date(t.purchaseDate));
      if (!r.ok) throw new Error(r.message);
      if (r.result !== 'skip') card = true;
    }
    return card;
  }
  function reconcile(transactions = []) {
    reconcileCard(transactions);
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
    const response = await purchases.getProducts({ productIdentifiers: [...Object.keys(packs), cardProduct], type: 'NON_SUBSCRIPTION' });
    return response.products.filter(product => Object.hasOwn(packs, product.identifier) || product.identifier === cardProduct);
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
        const n = reconcile(customerInfo?.nonSubscriptionTransactions);
        if (n) window.SavrulStats?.track('purchase', { product: product.identifier, coins: n });
        return n;
      } catch (error) {
        if (error?.userCancelled || String(error?.code) === '1') return null;
        throw error;
      }
    });
  }
  // Buys the gold card; true once this month's card is open (or its price came back as coins).
  async function buyCard(product) {
    return exclusive(async () => {
      await connect();
      try {
        const { customerInfo } = await purchases.purchaseStoreProduct({ product });
        const opened = reconcileCard(customerInfo?.nonSubscriptionTransactions);
        if (opened) window.SavrulStats?.track('purchase', { product: cardProduct });
        return opened;
      } catch (error) {
        if (error?.userCancelled || String(error?.code) === '1') return null;
        throw error;
      }
    });
  }
  // The match bonus repeats coins already credited for one match. Its id is
  // derived from that match, so the same result can never be doubled twice.
  const doubled = new Set();
  function doubleMatch(match) {
    const amount = Math.min(60, Math.max(0, Math.floor(match?.sum || 0)));
    if (!amount || !match.id || doubled.has(match.id)) return Promise.resolve(0);
    return rewarded('double:' + match.id, amount).then(n => { if (n) doubled.add(match.id); return n; });
  }
  function watchAd() {
    return rewarded('reward:'+Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-'), rewardCoins);
  }
  async function rewarded(id, amount) {
    return exclusive(async () => {
      if (!canAdvertise) throw new Error('Ödüllü reklam bu cihazda etkin değil.');
      if (!adsLeft()) throw new Error('Bugünkü reklam hakkın doldu. Yarın yine gel!');
      let consent = await ads.requestConsentInfo();
      if (consent.status === 'REQUIRED' && consent.isConsentFormAvailable) consent = await ads.showConsentForm();
      if (!['NOT_REQUIRED', 'OBTAINED'].includes(consent.status)) {
        throw new Error('Reklam için gizlilik izni alınamadı.');
      }
      adInitialized ||= ads.initialize({}).catch(error => { adInitialized = null; throw error; });
      await adInitialized;
      await ads.prepareRewardVideoAd({ adId: rewardedUnit, isTesting: testing, npa: true });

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
        countAd();
        window.SavrulStats?.track('ad_reward', { place: id.split(':')[0], amount });
        const result = shop.credit([{ id, amount }]);
        if (!result.ok) throw new Error(result.message);
        return result.amount;
      } finally {
        clearTimeout(timeout);
        await Promise.allSettled(hooks.map(hook => hook.remove()));
      }
    });
  }
  return { packs, cardProduct, buyCard, rewardCoins, dailyAds, adsLeft, canPurchase, canAdvertise, products, checkTransactions, buy, watchAd, doubleMatch };
})();

'use strict';
/* iCloud yedeği (yalnız iPhone/iPad uygulaması; web'de ve Android'de hiçbir şey yapmaz).
   Oyuncunun kendi iCloud'undaki küçük kayıt alanını (NSUbiquitousKeyValueStore) kullanır, giriş istemez.
   Yerel eklenti: ios/App/App/SceneDelegate.swift içindeki SavrulCloudPlugin.
   - Her kurulum kendi yuvasına yazar; yeni kurulum ya da ikinci cihaz eski yedeğin üstüne yazamaz.
   - Yeni kurulumda hiç ilerleme yoksa en ileri yedek kendiliğinden yüklenir; ilerleme varsa bir kez sorulur.
   - Yüklenecek yedek önce kenara konur, sayfa yenilenince diğer betiklerden ÖNCE yerine yazılır
     (çalışan oyun eski kaydı üstüne yazamasın). Bu yüzden bu dosya index.html'de ilk betiktir. */
window.SavrulCloud = (() => {
  const LANG = 'savrul_lang', PROG = 'savrul-prog', SHOP = 'savrul-workshop-v1', RANK = 'savrul_rank';
  const KEYS = [PROG, SHOP, 'savrul-online', 'savrul-cfg', RANK, 'savrul_rank_block', 'savrul_league', LANG];
  const META = 'savrul-cloud', NEXT = 'savrul-cloud-next';
  const WINDOW = 14 * 864e5;     // yedek sorma süresi: iCloud ilk indirmeyi geciktirebilir
  const GAP = 60e3, TICK = 5e3;  // oyundayken en sık yedek ve kontrol aralığı
  const MAX_SLOTS = 4, MAX_SIZE = 9e5; // iCloud sınırı toplam 1 MB

  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const parse = s => { try { const v = JSON.parse(s); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch (e) { return null; } };
  const num = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

  /* ---------- kayıt ---------- */
  function snapshot(at = Date.now()) {
    const d = {};
    for (const k of KEYS) { const v = get(k); if (typeof v === 'string') d[k] = v; }
    return { v: 1, at, d };
  }
  // Yedeğin ne kadar ileri olduğu her zaman içindeki veriden okunur.
  function info(save) {
    const p = parse(save.d[PROG]) || {}, w = parse(save.d[SHOP]) || {}, o = parse(save.d['savrul-online']) || {}, r = parse(save.d[RANK]) || {};
    return { xp: num(p.xp), camp: num(p.camp), coins: num(w.coins), name: typeof o.nm === 'string' ? o.nm.slice(0, 12) : '',
      fresh: !num(p.xp) && !num(p.camp) && !p.tut && !r.id && !num(w.login?.n) && !num(w.clay) &&
        !w.charName && !w.characters?.[0] && !(Array.isArray(w.designs) && w.designs.some(Boolean)) && !Object.keys(w.weapons?.[0] || {}).length &&
        !num(w.card?.xp) && !w.card?.gold && !(w.owned || []).length && !Object.keys(w.credited || {}).length };
  }
  function read(text) {
    const s = parse(text);
    if (!s || s.v !== 1 || !s.d || typeof s.d !== 'object' || !parse(s.d[PROG]) && !parse(s.d[SHOP])) return null;
    return { v: 1, at: num(s.at), d: Object.fromEntries(KEYS.filter(k => typeof s.d[k] === 'string').map(k => [k, s.d[k]])) };
  }
  const ahead = (a, b) => a.xp - b.xp || a.camp - b.camp;
  // slots: {yuva: metin}. Kendi yuvası dışındaki en ileri (eşitse en yeni) yedek.
  function best(slots, own) {
    return Object.entries(slots || {}).filter(([id]) => id !== own).map(([id, text]) => ({ id, save: read(text) })).filter(s => s.save)
      .map(s => ({ ...s, info: info(s.save) })).filter(s => !s.info.fresh)
      .sort((a, b) => ahead(b.info, a.info) || b.save.at - a.save.at)[0] || null;
  }
  function decide(local, other) {
    if (!other) return 'none';
    if (local.fresh) return 'restore';
    return ahead(other.info, local) > 0 ? 'ask' : 'none';
  }
  const bytes = text => typeof TextEncoder === 'function' ? new TextEncoder().encode(text).length : new Blob([text]).size;
  // Yer kalmazsa silinecek yuvalar: en ileri yedek hep kalır, sonra en yeniler.
  function surplus(slots, own, ownSize) {
    const top = best(slots, own);
    let n = 1, size = ownSize;
    return Object.entries(slots || {}).filter(([id]) => id !== own).map(([id, text]) => ({ id, size: bytes(text), at: read(text)?.at || 0 }))
      .sort((a, b) => (b.id === top?.id) - (a.id === top?.id) || b.at - a.at)
      .filter(s => { if (n < MAX_SLOTS && size + s.size <= MAX_SIZE) { n++; size += s.size; return false; } return true; }).map(s => s.id);
  }
  // Yedek yüklenirken bu cihazda parayla alınan coin ve Altın Kart kaybolmaz.
  function keepPurchases(save, local) {
    const from = parse(local.d[SHOP]), to = parse(save.d[SHOP]);
    if (!from?.credited) return save;
    // Eski yedekte atölye henüz açılmadıysa yerel cüzdanı silme.
    if (!to?.credited) return { ...save, d: { ...save.d, [SHOP]: local.d[SHOP] } };
    for (const [id, receipt] of Object.entries(from.credited)) {
      const m = /^ios:savrul_(?:coin_(100|300|800)|hamur_karti):/.exec(id);
      if (!m || Object.hasOwn(to.credited, id)) continue;
      to.credited[id] = receipt;
      if (m[1]) {
        to.coins = num(to.coins) + Number(m[1]);
        continue;
      }
      if (receipt?.refund > 0) {
        to.coins = num(to.coins) + num(receipt.refund);
        continue;
      }
      // Eski kayıt yalnız true tutuyordu. Kaynak kartın kendisi altınsa ancak
      // aynı ayın hakkını koru. Daha yeni bir kartı geçmiş bir makbuzla değiştirme.
      const card = from.card;
      if (!card?.gold || !Number.isSafeInteger(card.month) || to.card?.month > card.month) continue;
      if (receipt !== true && receipt?.month !== card.month) continue;
      if (to.card?.month === card.month) {
        to.card.gold = true;
        to.card.goldClaimed = [...new Set([...(to.card.goldClaimed || []), ...(card.goldClaimed || [])])];
      } else {
        to.card = { ...card };
      }
    }
    return { ...save, d: { ...save.d, [SHOP]: JSON.stringify(to) } };
  }

  /* ---------- açılışta yükleme (eşzamanlı) ---------- */
  const meta = parse(get(META)) || {};
  const saveMeta = () => put(META, JSON.stringify(meta));
  let restored = false;
  {
    const next = get(NEXT);
    if (next) {
      const save = read(next), before = Object.fromEntries(KEYS.map(k => [k, get(k)]));
      try { localStorage.removeItem(NEXT); } catch (e) {}
      if (save) {
        const set = (k, v) => v == null ? (localStorage.removeItem(k), true) : put(k, v);
        // Dil seçimi cihazda varsa korunur. Yazılamazsa eski hâle dönülür, yarım kayıt kalmaz.
        restored = KEYS.every(k => k === LANG && before[k] ? true : set(k, save.d[k]));
        if (restored) { meta.done = true; saveMeta(); } else KEYS.forEach(k => set(k, before[k]));
      }
    }
  }

  /* ---------- eklenti ---------- */
  const plugin = window.Capacitor?.Plugins?.SavrulCloud;
  let sent = '', sentAt = 0, offer = null, asking = false, leaving = false;

  let warned = false, deferredWarning = false;
  function warnBackup() {
    if (warned) return;
    if (document.hidden) { deferredWarning = true; return; }
    deferredWarning = false;
    warned = true;
    window.SavrulGame?.toast('iCloud yedeği güncellenemedi. Cihazdaki kayıt korunuyor.');
  }
  async function backup(force) {
    if (leaving || !force && Date.now() - sentAt < GAP) return;
    const save = snapshot(), body = JSON.stringify(save.d);
    if (body === sent || info(save).fresh) return;
    const text = JSON.stringify(save);
    const size = bytes(text);
    if (size > MAX_SIZE) return warnBackup();
    const old = sent, oldAt = sentAt;
    sent = body; sentAt = Date.now();
    try {
      const { slots } = await plugin.read();
      const drop = surplus(slots, meta.id, size);
      const top = best(slots, meta.id);
      if (top && drop.includes(top.id)) { sent = old; return warnBackup(); }
      for (const id of drop) await plugin.remove({ id });
      await plugin.write({ id: meta.id, value: text });
    } catch (e) { sent = old; sentAt = oldAt; warnBackup(); }
  }
  async function check() {
    if (meta.done || Date.now() - meta.first > WINDOW) return;
    try { const { slots } = await plugin.read(); offer = best(slots, meta.id); } catch (e) {}
    act();
  }
  function restore(other) {
    if (!put(NEXT, JSON.stringify(keepPurchases(other.save, snapshot())))) return false;
    leaving = true;
    location.reload();
    return true;
  }
  function act() {
    const game = window.SavrulGame;
    if (!offer || leaving || asking || meta.done || !game?.inMenu?.() || window.SavrulIntro?.active) return;
    const what = decide(info(snapshot()), offer);
    if (what === 'restore') return void restore(offer);
    if (what === 'ask' && !document.querySelector('dialog[open]')) ask(offer);
  }
  function ask(other) {
    const box = document.getElementById('cloudBox'), game = window.SavrulGame;
    if (!box) return;
    asking = true;
    document.getElementById('cloudName').textContent = other.info.name;
    document.getElementById('cloudLevel').textContent = 'Seviye ' + game.level(other.info.xp);
    document.getElementById('cloudCoins').textContent = other.info.coins + ' Hamur Coin';
    box.returnValue = '';
    box.addEventListener('close', () => {
      asking = false;
      if (box.returnValue === 'load') { if (!restore(other)) game.toast('Kayıt yüklenemedi, sonra tekrar dene.'); }
      else if (box.returnValue === 'keep') { meta.done = true; saveMeta(); }
      offer = null; // seçmeden kapatıldıysa bir sonraki açılışta yeniden sorulur
    }, { once: true });
    box.showModal();
  }

  function start() {
    if (restored) (window.SavrulIntro?.done || Promise.resolve()).then(() => setTimeout(() => window.SavrulGame?.toast('Kaydın iCloud’dan geri yüklendi.'), 600));
    if (!plugin) return;
    if (!meta.id) {
      meta.id = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('');
      meta.first = Date.now();
      if (!saveMeta()) return;
    }
    plugin.addListener('change', check);
    plugin.addListener('quota', () => { sent = ''; warnBackup(); });
    check();
    // Maç sürerken çalışmaz: yedek alma oyunu takmasın.
    setInterval(() => { act(); if (window.SavrulGame?.inMenu?.()) backup(); }, TICK);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return backup(true);
      if (deferredWarning) warnBackup();
      check();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  return { get restored() { return restored; }, _: { read, info, best, decide, surplus, keepPurchases, snapshot } };
})();

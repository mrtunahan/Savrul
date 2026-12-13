'use strict';

/* Hamur Atölyesi arayüzü: tam genişlik seçim paneli, dene-satın al, güçlendirmeler ve coin dükkânı. */
window.SavrulAtelier = (() => {
  const shop = window.SavrulWorkshop, art = window.SavrulWorkshopArt, coins = window.SavrulCoinStore;
  const $ = id => document.getElementById(id);
  const panel = $('atelier'), choices = $('atelier-choices');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = new Intl.NumberFormat('tr');
  const pictures = Object.fromEntries([...Object.keys(shop.arms)].map(name => {
    const image = new Image(); image.src = 'assets/w_'+name+'.webp'; return [name, image];
  }));
  const PLAYER = 0;
  let tab = 'character', category = 'body', weapon = 'pistol', busy = false;
  let products = null, loading = false, playCheer = () => {};
  let trial = null;            // {kind:'part'|'skin', part, id, cost, name}
  let popNext = false, toastTimer = 0;

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (text != null && text !== '') n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function btn(label, fn, { pressed, disabled, cls, value } = {}) {
    const b = el('button', label, cls); b.type = 'button';
    if (pressed != null) b.setAttribute('aria-pressed', String(pressed));
    if (value) b.dataset.choice = value;
    b.disabled = Boolean(disabled);
    b.addEventListener('click', fn);
    return b;
  }
  const coinIcon = () => { const i = el('i', '', 'hc'); i.setAttribute('aria-hidden', 'true'); return i; };
  const amount = n => fmt.format(n) + ' Hamur Coin';
  function priceTag(n, cls = 'price') { const s = el('span', '', cls); s.append(coinIcon(), fmt.format(n)); return s; }

  function toast(text) {
    const t = $('atelier-status'); t.textContent = text; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function balance() {
    const b = $('atelier-balance'); b.replaceChildren(coinIcon(), fmt.format(shop.coins()));
    b.setAttribute('aria-label', amount(shop.coins()));
  }
  function bumpBalance(diff) {
    const b = $('atelier-balance'); balance();
    b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    if (diff) {
      const r = b.getBoundingClientRect(), f = el('span', (diff > 0 ? '+' : '') + fmt.format(diff), 'at-fly');
      f.style.left = (r.left + r.width / 2 - 20) + 'px'; f.style.top = (r.bottom + 2) + 'px';
      document.body.append(f); setTimeout(() => f.remove(), 950);
    }
  }
  /* hamur kırıntısı patlaması: basılan düğmeden saçılır (DOM, sahne yok) */
  function burst(n = 14, colors = ['#e23b36', '#f3c13a', '#2a9d5c', '#2563eb', '#8b46d8', '#f07aa8'], from = document.activeElement) {
    if (reduce.matches) return;
    const src = from && from !== document.body && from.isConnected ? from : $('atelier-balance');
    const r = src.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let k = 0; k < Math.min(n, 24); k++) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 70, s = 5 + Math.random() * 5;
      const b = el('i', '', 'at-bit');
      b.style.cssText = `left:${cx}px;top:${cy}px;width:${s}px;height:${s * .75}px;background:${colors[k % colors.length]}`;
      document.body.append(b);
      const anim = b.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * v}px), calc(-50% + ${Math.sin(a) * v + 30}px)) rotate(${a * 90}deg) scale(.5)`, opacity: 0 }
      ], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.2,.7,.4,1)' });
      anim.onfinish = () => b.remove();
    }
  }
  function pop() { popNext = true; }

  /* tek bir yükseltme satırı: simge, ad + seviye noktaları, şimdiki → sonraki etki, satın alma */
  function upRow({ icon, iconCls, label, level, next, now, after, onBuy, value }) {
    const row = el('div', '', 'at-up');
    const txt = el('div'), st = el('strong', label), pips = el('span', '', 'pips');
    for (let k = 1; k <= 3; k++) pips.append(el('i', '', k <= level ? 'on' : ''));
    st.append(pips);
    txt.append(st, el('small', now));
    if (next) txt.append(el('small', '→ ' + after, 'nx'));
    const b = btn('', onBuy, { disabled: !next || shop.coins() < (next || 0), value });
    if (next) b.append('Yükselt', coinIcon(), fmt.format(next)); else b.append('En yüksek');
    if (next && shop.coins() < next) b.title = 'Hamur Coin yetersiz';
    row.append(el('span', icon, 'ic ' + iconCls), txt, b);
    return row;
  }
  function bought(label, level, before) {
    pop(); burst(20, ['#f3c13a', '#f08a24', '#e23b36', '#fff']); bumpBalance(shop.coins() - before);
    toast(label + ' ' + level + '. seviye!'); render();
  }
  const ABILITY_ICONS = { speed: ['»', 'spd'], jump: ['↑', 'jmp'], armor: ['◆', 'arm'], guard: ['◎', 'grd'] };
  function renderAbilities() {
    choices.append(el('p', 'Yetenekler bilgisayara karşı hızlı maçta ve özel maçta bedenine işler. Maç başında mor şeritte görünür.', 'at-note'));
    const list = el('div', '', 'at-ups'), have = shop.ability(PLAYER);
    for (const [key, info] of Object.entries(shop.abilities)) {
      const level = have[key], next = info.cost[level + 1];
      list.append(upRow({
        icon: ABILITY_ICONS[key][0], iconCls: ABILITY_ICONS[key][1], label: info.name, level, next, value: 'ab:' + key,
        now: level ? info.effect(level) : 'Henüz açılmadı', after: next ? info.effect(level + 1) : '',
        onBuy: () => { const before = shop.coins(), r = shop.train(PLAYER, key); if (!r.ok) { toast(r.message); return; } bought(info.name, level + 1, before); }
      }));
    }
    choices.append(list);
  }

  /* ---------- karakter ---------- */
  function currentSetup() {
    const base = shop.character(PLAYER) || { ...shop.standard, body: 'red' };
    if (trial && trial.kind === 'part') return { ...base, [trial.part]: trial.id };
    return base;
  }
  function thumbSetup(part, id) {
    const base = shop.character(PLAYER) || { ...shop.standard, body: 'red' };
    return { ...base, [part]: id };
  }
  function thumb(cv, drawFn) {
    const d = Math.min(2, devicePixelRatio || 1);
    requestAnimationFrame(() => {
      const r = cv.getBoundingClientRect(); if (!r.width) return;
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
      const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); drawFn(g, r.width, r.height);
    });
  }
  function tile(grid, i, { label, cost, owned, selected, trialOn, draw, onClick, value }) {
    const b = btn('', onClick, { pressed: selected, cls: 'at-tile' + (trialOn ? ' trial' : '') + (owned ? '' : ' locked'), value });
    b.style.setProperty('--i', i);
    const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');
    b.append(cv, el('b', label));
    if (!owned) { b.append(priceTag(cost), el('i', '', 'lock')); b.setAttribute('aria-label', label + ', ' + amount(cost)); }
    else b.append(el('span', selected ? 'Seçili' : cost ? 'Senin' : 'Ücretsiz', 'own'));
    grid.append(b); thumb(cv, draw);
    return b;
  }
  function select(part, item) {
    const owned = shop.owns(part + ':' + item.id, item.cost);
    if (!owned) {
      trial = { kind: 'part', part, id: item.id, cost: item.cost, name: item.name, clay: item.clay }; pop();
      if (part === 'cheer' && item.id !== 'none') playCheer(item.id, true);
      render(); return;
    }
    trial = null;
    const r = shop.selectPart(PLAYER, part, item.id);
    if (!r.ok) toast(r.message);
    else { pop(); burst(12); if (part === 'cheer' && item.id !== 'none') playCheer(item.id, true); }
    render();
  }
  function buyTrial() {
    if (!trial) return;
    const t = trial, before = shop.coins();
    const r = t.kind === 'part' ? shop.selectPart(PLAYER, t.part, t.id) : shop.selectSkin(PLAYER, t.weapon, t.id);
    if (!r.ok) { toast(r.message); return; }
    trial = null; pop(); burst(34);
    bumpBalance(shop.coins() - before);
    toast(t.name + ' senin oldu!');
    if (t.part === 'cheer') playCheer(t.id, true);
    render();
  }
  function buyBar() {
    if (!trial) return;
    const bar = el('div', '', 'at-buy');
    const can = shop.coins() >= trial.cost && shop.album().clay >= (trial.clay || 0);
    bar.append(el('span', trial.clay ? trial.name+' · '+trial.clay+' hamur' : trial.name + ' deneniyor'));
    const go = btn('', buyTrial, { cls: 'go', disabled: !can });
    go.append(can ? (trial.clay ? 'Üret' : 'Satın al') : 'Yetersiz', coinIcon(), fmt.format(trial.cost));
    bar.append(go, btn('Vazgeç', () => { trial = null; render(); }));
    choices.append(bar);
  }
  function renderCharacter() {
    const chips = el('div', '', 'at-chips');
    chips.append(btn('Yetenekler', () => {
      category = 'abilities'; trial = null; choices.scrollTop = 0; render();
    }, { pressed: category === 'abilities', value: 'abilities', cls: 'chip-up' }));
    chips.append(btn('Üret · '+shop.album().clay+' hamur', () => {
      category = 'recipes'; trial = null; choices.scrollTop = 0; render();
    }, { pressed: category === 'recipes', value: 'recipes' }));
    if (category === 'abilities') { choices.append(chips); renderAbilities(); return; }
    for (const [key, group] of Object.entries(shop.parts)) chips.append(btn(group.name, () => {
      category = key; trial = null; render();
    }, { pressed: category === key }));
    if (category === 'recipes') {
      choices.append(chips, el('p', 'Maçlardan ve Etkinlikler bölümünden hamur kazan. Üreteceğin parçayı seçip üzerinde dene.', 'at-note'));
      for (const recipe of shop.recipes) {
        const key = recipe.part + ':' + recipe.id;
        const owned = shop.owns(key, recipe.cost);
        const active = shop.character(PLAYER)?.[recipe.part] === recipe.id;
        const card = el('div', '', 'at-up');
        const cv = el('canvas');
        thumb(cv, (g,w,h) => art.paint(g, thumbSetup(recipe.part,recipe.id), w/2, h*.97, h*.75, { frame: 0, time: 0 }));
        const info = el('div');
        info.append(el('strong',recipe.name),el('small',shop.parts[recipe.part].name));
        const button = btn(owned ? (active ? 'Seçili' : 'Kullan') : 'Dene', () => select(recipe.part,recipe), {
          disabled: active, value: key
        });
        if (!owned) info.append(el('div',recipe.clay+' hamur · '+recipe.cost+' HC','recipe-price'));
        card.append(cv,info,button);
        choices.append(card);
      }
      buyBar();
      return;
    }
    const group = shop.parts[category], saved = shop.character(PLAYER) || { ...shop.standard, body: 'red' };
    const head = el('div', '', 'at-h'); head.append(group.name, el('small', category === 'cheer' ? 'Kazanınca dans eder ve bağırır' : category === 'motion' ? 'Yürürken böyle hareket eder' : 'Dokun, karakterinde dene'));
    const grid = el('div', '', 'at-grid');
    group.items.forEach((item, i) => {
      const owned = shop.owns(category + ':' + item.id, item.cost);
      if (item.clay && !owned) return;
      tile(grid, i, {
        label: item.name, cost: item.cost, owned, value: category + ':' + item.id,
        selected: saved[category] === item.id && !(trial && trial.part === category),
        trialOn: trial && trial.part === category && trial.id === item.id,
        onClick: () => select(category, item),
        draw: (g, w, h) => {
          const s = thumbSetup(category, item.id);
          if (category === 'body') { art.clay(g, w / 2, h / 2, h * .38, h * .36, item.color); return; }
          const big = ['eyes', 'mouth', 'accessory', 'hair', 'ears'].includes(category);
          const size = big ? h * .84 : h * .6;
          art.paint(g, s, w / 2, big ? h * 1.02 : h * .97, size, { yaw: category === 'ears' || category === 'hair' ? .5 : .25, frame: 0, time: 0,
            cheer: category === 'cheer' && item.id !== 'none' ? item.id : null, cheerTime: 0 });
          if (category === 'cheer' && art.CHEER_WORDS[item.id]) { g.font = '800 11px "Baloo 2",sans-serif'; g.fillStyle = '#8b46d8'; g.textAlign = 'left'; g.fillText(art.CHEER_WORDS[item.id], 4, 12); }
        }
      });
    });
    choices.append(chips, head, grid);
    const row = el('div', '', 'at-chips'); row.style.marginTop = '10px';
    if (shop.character(PLAYER)) row.append(btn('Hazır karaktere dön', () => { trial = null; shop.resetCharacter(PLAYER); pop(); render(); }));
    else row.append(btn('Boş hamurla başla', () => { trial = null; shop.blankCharacter(PLAYER); pop(); burst(10); render(); }));
    if (category === 'cheer') row.append(btn('Nidayı dinle', () => { const c = currentSetup().cheer; if (c !== 'none') playCheer(c, true); }));
    choices.append(row);
    buyBar();
  }

  /* ---------- silahlar ---------- */
  function weaponSkin() {
    if (trial && trial.kind === 'skin' && trial.weapon === weapon) return trial.id;
    return shop.weapon(PLAYER, weapon).skin;
  }
  function renderWeapons() {
    const chips = el('div', '', 'at-chips');
    for (const [key, name] of Object.entries(shop.arms)) {
      const b = btn('', () => { weapon = key; trial = null; pop(); render(); }, { pressed: weapon === key, value: key });
      const im = el('img'); im.src = 'assets/w_' + key + '.webp'; im.alt = ''; b.append(im, name); chips.append(b);
    }
    const current = shop.weapon(PLAYER, weapon);
    const head = el('div', '', 'at-h'); head.append('Kaplama', el('small', 'Bir kez al, bütün silahlarda kullan'));
    const grid = el('div', '', 'at-grid');
    shop.skins.forEach((item, i) => {
      const owned = shop.owns('skin:' + item.id, item.cost);
      tile(grid, i, {
        label: item.name, cost: item.cost, owned, value: 'skin:' + item.id,
        selected: current.skin === item.id && !(trial && trial.kind === 'skin'),
        trialOn: trial && trial.kind === 'skin' && trial.id === item.id,
        onClick: () => {
          if (!owned) { trial = { kind: 'skin', weapon, id: item.id, cost: item.cost, name: item.name + ' kaplama' }; pop(); render(); return; }
          trial = null; const r = shop.selectSkin(PLAYER, weapon, item.id); if (!r.ok) toast(r.message); else { pop(); burst(10); } render();
        },
        draw: (g, w, h) => {
          const im = pictures[weapon]; const go = () => { const k = Math.min(w * .8 / im.naturalWidth, h * .9 / im.naturalHeight);
            art.drawWeapon(g, im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k, item.id); };
          im.complete && im.naturalWidth ? go() : im.addEventListener('load', go, { once: true });
        }
      });
    });
    const h2 = el('div', '', 'at-h'); h2.style.marginTop = '12px'; h2.append('Güçlendirme', el('small', 'Maçta işe yarar, silahında görünür'));
    const ups = el('div', '', 'at-ups'), perk = shop.perks[weapon];
    const kinds = [
      ['perk', perk.name, '★', 'prk', l => perk.effect(l)],
      ['damage', 'Hasar', '+%', 'dmg', l => `+%${l * 8} hasar · ${['namlu halkası', 'hamur dikenleri', 'altın namlu ucu'][Math.max(0, l - 1)]}`],
      ['duration', 'Süre ve kapasite', 'sn', 'dur', l => `+${l * 10} sn · +${shop.extraUses(weapon, { duration: l })} kullanım`]
    ];
    for (const [type, label, icon, iconCls, effect] of kinds) {
      if (type === 'duration' && weapon === 'pistol') continue;
      const level = current[type], next = shop.grades[type][level + 1];
      ups.append(upRow({ icon, iconCls, label, level, next, value: type,
        now: level ? effect(level) : 'Henüz açılmadı', after: next ? effect(level + 1) : '',
        onBuy: () => { const before = shop.coins(), r = shop.upgrade(PLAYER, weapon, type); if (!r.ok) { toast(r.message); return; } bought(label, level + 1, before); } }));
    }
    choices.append(chips, head, grid, h2, ups,
      el('p', 'Güçlendirmeler bilgisayara karşı hızlı maçta ve özel maçta çalışır. Kaplamalar her modda görünür.', 'at-note'));
    buyBar();
  }

  /* ---------- coin dükkânı ---------- */
  async function storeAction(fn, success) {
    if (busy) return;
    busy = true; render();
    const before = shop.coins();
    try { const n = await fn(); toast(success(n)); if (shop.coins() > before) { bumpBalance(shop.coins() - before); burst(40, ['#f3c13a', '#ffe07a', '#d39a1e']); } }
    catch (error) { toast(error?.message ? 'İşlem tamamlanamadı. ' + error.message : 'İşlem tamamlanamadı.'); }
    finally { busy = false; render(); }
  }
  async function loadProducts() {
    if (loading || products !== null || !coins.canPurchase) return;
    loading = true;
    try { products = await coins.products(); } catch { products = []; toast('Mağaza ürünlerine ulaşılamadı.'); }
    finally { loading = false; if (tab === 'coins') render(); }
  }
  function coinPile(g, w, h, n) {
    const piles = n >= 800 ? 3 : n >= 300 ? 2 : 1, count = n >= 800 ? 6 : n >= 300 ? 5 : 4;
    for (let p = 0; p < piles; p++) {
      const x = w / 2 + (p - (piles - 1) / 2) * w * .26;
      for (let k = 0; k < count - p; k++) {
        const y = h * .86 - k * h * .1;
        g.fillStyle = '#b97a12'; g.beginPath(); g.ellipse(x, y + 3, w * .13, h * .07, 0, 0, 7); g.fill();
        g.fillStyle = k % 2 ? '#f3c13a' : '#f7c948'; g.beginPath(); g.ellipse(x, y, w * .13, h * .07, 0, 0, 7); g.fill();
      }
    }
    art.drawCoin3D(g, w / 2 + w * .22, h * .3, h * .17, .5);
  }
  function renderCoinShop() {
    const head = el('div', '', 'at-h'); head.append('Hamur Coin kazan', el('small', 'Oynadıkça birikir'));
    const earn = el('div', '', 'at-earn');
    const ways = [['assets/med_ko.webp', 'Galibiyet', '+10 · zorda +15'], ['assets/b_boom.webp', 'Her KO', '+2 · maçta 10’a kadar'],
      ['assets/ico_camp.webp', 'Hikâye bölümü', 'İlk kez +25'], ['assets/ico_daily.webp', 'Günlük görev', '+12–20 · bonus +15']];
    ways.forEach(([src, t, v], i) => { const d = el('div'); d.style.setProperty('--i', i); const im = el('img'); im.src = src; im.alt = ''; d.append(im, el('b', t), el('span', v)); earn.append(d); });
    choices.append(head, earn);
    const ad = btn('', () => storeAction(coins.watchAd, n => n ? amount(n) + ' eklendi.' : 'Reklam tamamlanmadı.'), { cls: 'at-wide ad', disabled: busy || !coins.canAdvertise });
    ad.append('Reklam izle', coinIcon(), '+' + coins.rewardCoins);
    choices.append(ad);
    if (!coins.canAdvertise) choices.append(el('p', 'Ödüllü reklam yalnızca mobil uygulamada açılır.', 'at-note'));
    const h2 = el('div', '', 'at-h'); h2.style.marginTop = '8px'; h2.append('Hamur Coin paketleri');
    const grid = el('div', '', 'at-grid');
    const list = coins.canPurchase && products && products.length ? products.map(p => ({ n: coins.packs[p.identifier], price: p.priceString, p }))
      : Object.values(coins.packs).map(n => ({ n, price: coins.canPurchase ? (loading || products === null ? 'Yükleniyor…' : '—') : 'Mobilde', p: null }));
    list.forEach((it, i) => {
      const b = btn('', () => it.p && storeAction(() => coins.buy(it.p), n => n === null ? 'Satın alma iptal edildi.' : n ? amount(n) + ' eklendi.' : 'İşlem kaydı bekleniyor.'),
        { cls: 'at-tile at-pack', disabled: busy || !it.p });
      b.style.setProperty('--i', i);
      const cv = el('canvas'); b.append(cv, el('b', fmt.format(it.n) + ' Hamur Coin'), el('span', it.price, 'price'));
      grid.append(b); thumb(cv, (g, w, h) => coinPile(g, w, h, it.n));
    });
    choices.append(h2, grid);
    if (coins.canPurchase) {
      if (products !== null && !products.length) choices.append(btn('Ürünleri yeniden yükle', () => { products = null; render(); }, { cls: 'at-wide', disabled: busy }));
      choices.append(btn('Satın alımlarımı kontrol et', () => storeAction(coins.checkTransactions, n => n ? amount(n) + ' eklendi.' : 'Yeni işlem kaydı yok.'), { cls: 'at-wide', disabled: busy }));
      void loadProducts();
    } else choices.append(el('p', 'Paketler mağaza bağlantısı olan mobil uygulamada satın alınır.', 'at-note'));
  }

  function render() {
    const keepScroll = choices.scrollTop;
    const focused = document.activeElement?.dataset?.choice;
    balance();
    panel.querySelectorAll('[data-atelier-tab]').forEach(b => b.setAttribute('aria-pressed', String(tab === b.dataset.atelierTab)));
    choices.replaceChildren();
    if (tab === 'character') renderCharacter();
    else if (tab === 'weapons') renderWeapons();
    else renderCoinShop();
    const selectedChip = choices.querySelector('.at-chips button[aria-pressed=true]');
    if (selectedChip) { // seçili çipi yalnız görünmüyorsa kaydır: baştaki Yetenekler/Üret çipleri gizlenmesin
      const row = selectedChip.parentElement, x = selectedChip.offsetLeft - row.offsetLeft;
      if (x < row.scrollLeft || x + selectedChip.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = x - 60;
    }
    choices.scrollTop = keepScroll;
    const again = focused && [...choices.querySelectorAll('[data-choice]')].find(b => b.dataset.choice === focused);
    if (again) { again.focus({ preventScroll: true }); if (popNext && !reduce.matches) again.classList.add('pop'); }
    popNext = false;
  }

  panel.querySelectorAll('[data-atelier-tab]').forEach(b => b.addEventListener('click', () => {
    tab = b.dataset.atelierTab; trial = null; choices.scrollTop = 0; render();
  }));
  function open(callback) {
    playCheer = callback; trial = null;
    render();
  }
  return { open };
})();

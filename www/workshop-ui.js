'use strict';

/* Hamur Atölyesi arayüzü: döndürülebilir sahne, dene-satın al, güçlendirmeler ve coin dükkânı. */
window.SavrulAtelier = (() => {
  const shop = window.SavrulWorkshop, art = window.SavrulWorkshopArt, coins = window.SavrulCoinStore;
  const $ = id => document.getElementById(id);
  const panel = $('atelier'), choices = $('atelier-choices'), preview = $('atelier-preview');
  const ui = preview.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = new Intl.NumberFormat('tr');
  const pictures = Object.fromEntries([...Object.keys(shop.arms)].map(name => {
    const image = new Image(); image.src = 'assets/w_'+name+'.webp'; return [name, image];
  }));
  const PLAYER = 0;
  let tab = 'character', category = 'body', weapon = 'pistol', running = 0, busy = false;
  let products = null, loading = false, playCheer = () => {};
  let trial = null;            // {kind:'part'|'skin', part, id, cost, name}
  let yaw = .35, pitch = 0, spin = false, dragged = false, drag = null, popAt = -9, cheerAt = 0;
  const parts = [];            // sahne parçacıkları
  let toastTimer = 0;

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
  function burst(n = 26, colors = ['#e23b36', '#f3c13a', '#2a9d5c', '#2563eb', '#8b46d8', '#f07aa8']) {
    if (reduce.matches) return;
    const r = preview.getBoundingClientRect();
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      parts.push({ x: r.width / 2, y: r.height * .52, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160,
        r: 3 + Math.random() * 4, c: colors[k % colors.length], life: 1, rot: Math.random() * 6 });
    }
  }
  function pop() { popAt = performance.now() / 1000; }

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
      if (part === 'cheer') { cheerAt = performance.now() / 1000; }
      render(); return;
    }
    trial = null;
    const r = shop.selectPart(PLAYER, part, item.id);
    if (!r.ok) toast(r.message);
    else { pop(); burst(12); if (part === 'cheer') { cheerAt = performance.now() / 1000; playCheer(item.id, true); } }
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
    if (t.part === 'cheer') { cheerAt = performance.now() / 1000; playCheer(t.id, true); }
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
    chips.append(btn('Üret · '+shop.album().clay+' hamur', () => {
      category = 'recipes'; trial = null; choices.scrollTop = 0; render();
    }, { pressed: category === 'recipes', value: 'recipes' }));
    for (const [key, group] of Object.entries(shop.parts)) chips.append(btn(group.name, () => {
      category = key; trial = null; if (key === 'cheer') cheerAt = performance.now() / 1000; render();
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
    if (category === 'cheer') row.append(btn('Dansı izle', () => { cheerAt = performance.now() / 1000; const c = currentSetup().cheer; if (c !== 'none') playCheer(c, true); }));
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
    const h2 = el('div', '', 'at-h'); h2.style.marginTop = '12px'; h2.append('Güçlendirme', el('small', 'Silahında görünür'));
    const ups = el('div');
    for (const [type, label] of [['damage', 'Hasar'], ['duration', 'Süre ve kapasite']]) {
      if (type === 'duration' && weapon === 'pistol') continue;
      const level = current[type], next = shop.grades[type][level + 1];
      const row = el('div', '', 'at-up');
      const ic = el('span', type === 'damage' ? '+%' : 'sn', 'ic ' + (type === 'damage' ? 'dmg' : 'dur'));
      const txt = el('div'); const st = el('strong', label); const pips = el('span', '', 'pips');
      for (let k = 1; k <= 3; k++) pips.append(el('i', '', k <= level ? 'on' : ''));
      st.append(pips);
      txt.append(st, el('small', type === 'damage' ? `+%${level * 8} hasar · ${['namlu halkası', 'hamur dikenleri', 'altın namlu ucu'][Math.min(2, level)]}${level ? '' : ' ile başla'}` :
        `+${level * 10} sn · +${shop.extraUses(weapon,current)} kullanım` +
        (next ? ` → +${(level+1)*10} sn · +${shop.extraUses(weapon,{duration:level+1})} kullanım` : '')));
      const b = btn('', () => {
        const before = shop.coins(); const r = shop.upgrade(PLAYER, weapon, type);
        if (!r.ok) { toast(r.message); return; }
        pop(); burst(40, ['#f3c13a', '#f08a24', '#e23b36', '#fff']); bumpBalance(shop.coins() - before);
        toast(label + ' ' + (level + 1) + '. seviye!'); render();
      }, { disabled: !next || shop.coins() < (next || 0), value: type });
      if (next) b.append('Yükselt', coinIcon(), fmt.format(next)); else b.append('En yüksek');
      row.append(ic, txt, b); ups.append(row);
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
    if (selectedChip) selectedChip.parentElement.scrollLeft = selectedChip.offsetLeft - selectedChip.parentElement.offsetLeft - 60;
    choices.scrollTop = keepScroll;
    if (focused) [...choices.querySelectorAll('[data-choice]')].find(b => b.dataset.choice === focused)?.focus({ preventScroll: true });
    $('atelier-hint').textContent = tab === 'coins' ? 'Sürükle, çevir' : 'Sürükle, döndür';
  }

  /* ---------- sahne ---------- */
  let last = 0;
  function draw(nowMs) {
    if (panel.hidden) { running = 0; return; }
    const now = nowMs / 1000, dt = Math.min(.05, now - (last || now)); last = now;
    const r = preview.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!r.width) { running = requestAnimationFrame(draw); return; }
    const W = Math.round(r.width * d), H = Math.round(r.height * d);
    if (preview.width !== W || preview.height !== H) { preview.width = W; preview.height = H; }
    const w = r.width, h = r.height, g = ui;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const still = reduce.matches;
    if (spin && !drag) yaw += dt * 1.4;
    else if (!dragged && !drag && !still && tab !== 'coins') yaw = .35 + Math.sin(now * .7) * .55;
    /* ışık halkası ve uçuşan hamur kırıntıları */
    const glow = g.createRadialGradient(w / 2, h * .45, 4, w / 2, h * .45, Math.max(w, h) * .55);
    glow.addColorStop(0, '#ffffffaa'); glow.addColorStop(1, '#ffffff00'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    if (!still) for (let k = 0; k < 7; k++) {
      const a = now * .3 + k * .9, x = w * (.1 + ((k * .137 + now * .02) % 1) * .8), y = h * (.15 + .5 * ((Math.sin(a) + 1) / 2));
      g.globalAlpha = .25; art.clay(g, x, y, 3 + (k % 3) * 2, 3 + (k % 3) * 2, ['#e23b36', '#f3c13a', '#2a9d5c', '#2563eb', '#8b46d8', '#f07aa8', '#f08a24'][k], 0, false);
    }
    g.globalAlpha = 1;
    /* pedestal: dönen hamur disk */
    const pw = Math.min(w * .36, h * .5), py = h * .82;
    g.fillStyle = '#7b3a1233'; g.beginPath(); g.ellipse(w / 2, py + 14, pw * 1.05, pw * .26, 0, 0, 7); g.fill();
    g.fillStyle = '#c58a46'; g.beginPath(); g.ellipse(w / 2, py + 8, pw, pw * .24, 0, 0, 7); g.fill();
    const top = g.createLinearGradient(0, py - pw * .24, 0, py + pw * .24);
    top.addColorStop(0, '#ffe9c2'); top.addColorStop(1, '#f0c98a');
    g.fillStyle = top; g.beginPath(); g.ellipse(w / 2, py, pw, pw * .24, 0, 0, 7); g.fill();
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2 + yaw, x = w / 2 + Math.sin(a) * pw * .82, y = py + Math.cos(a) * pw * .19;
      g.globalAlpha = .35 + .5 * (Math.cos(a) + 1) / 2; art.clay(g, x, y, 4.5, 3, ['#e23b36', '#f3c13a', '#2a9d5c', '#2563eb', '#8b46d8'][k % 5], 0, false);
    }
    g.globalAlpha = 1;
    /* basınca esneme */
    const pt = now - popAt, pk = pt < .6 && !still ? Math.sin(pt * 22) * Math.exp(-pt * 7) * .16 : 0;
    g.save(); g.translate(w / 2, py); g.scale(1 + pk, 1 - pk); g.translate(-w / 2, -py);
    if (tab === 'weapons') {
      const im = pictures[weapon];
      if (im.naturalWidth) {
        const k = Math.min(w * .46 / im.naturalWidth, h * .36 / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k;
        const lv = shop.weapon(PLAYER, weapon), bob = still ? 0 : Math.sin(now * 2) * 4;
        art.drawWeapon3D(g, im, w / 2, h * .46 + bob, iw, ih, weaponSkin(), { name: weapon, damage: lv.damage, duration: lv.duration, time: now }, yaw - .35, pitch);
      }
    } else if (tab === 'coins') {
      if (!drag && !still && !dragged) yaw += dt * 2.2;
      const R = Math.min(w, h) * .2, bob = still ? 0 : Math.sin(now * 2) * 5;
      art.drawCoin3D(g, w / 2, h * .48 + bob, R, yaw);
      if (!still) for (let k = 0; k < 3; k++) {
        const a = now * .8 + k * 2.1, x = w / 2 + Math.cos(a) * R * 1.9, y = h * .5 + Math.sin(a) * R * .5;
        art.drawCoin3D(g, x, y, R * .32, now * 3 + k);
      }
    } else {
      const setup = currentSetup();
      const size = Math.min(h * .42, w * .42);
      if ((category === 'motion' || trial?.part === 'motion') && !still) {
        const s = Math.sin(now * .9), dir = Math.cos(now * .9) >= 0 ? 1 : -1;
        const frame = setup.motion === 'slide' ? [1, 1, 2, 2][Math.floor(now * 7) % 4] : [1, 0, 2, 0][Math.floor(now * 7) % 4];
        g.save(); g.translate(w / 2 + s * w * .2, py); g.scale(dir, 1);
        art.paint(g, setup, 0, 0, size, { frame, time: now, yaw: .75 });
        g.restore();
      } else {
        const showCheer = (category === 'cheer' || trial?.part === 'cheer') && setup.cheer !== 'none';
        const ct = now - cheerAt;
        art.paint(g, setup, w / 2, py, size, { frame: 0, time: now, yaw: yaw - .35, cheer: showCheer ? setup.cheer : null, cheerTime: ct, bubble: showCheer, maxX: w - 6 });
      }
    }
    g.restore();
    /* parçacıklar */
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * .9; p.rot += dt * 8;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, p.life * 2); g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, p.r, p.r * .65, 0, 0, 7); g.fill(); g.restore();
    }
    g.globalAlpha = 1;
    running = requestAnimationFrame(draw);
  }
  /* sürükleyip döndür */
  preview.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; preview.setPointerCapture?.(e.pointerId); });
  preview.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) { dragged = true; spin = false; $('atelier-spin').setAttribute('aria-pressed', 'false'); $('atelier-hint').classList.add('gone'); }
    yaw = drag.yaw + dx * .013;
    if (tab === 'weapons') pitch = Math.max(-.7, Math.min(.7, drag.pitch + dy * .008));
  });
  const endDrag = () => { if (drag && !dragged) pop(); drag = null; };
  preview.addEventListener('pointerup', endDrag); preview.addEventListener('pointercancel', endDrag);
  preview.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { yaw -= .3; dragged = true; } if (e.key === 'ArrowRight') { yaw += .3; dragged = true; } });
  preview.tabIndex = 0;
  $('atelier-spin').addEventListener('click', () => { spin = !spin; dragged = true; $('atelier-spin').setAttribute('aria-pressed', String(spin)); });
  $('atelier-front').addEventListener('click', () => { spin = false; dragged = true; yaw = .35; pitch = 0; pop(); $('atelier-spin').setAttribute('aria-pressed', 'false'); });

  panel.querySelectorAll('[data-atelier-tab]').forEach(b => b.addEventListener('click', () => {
    tab = b.dataset.atelierTab; trial = null; pitch = 0; yaw = .35; dragged = false; spin = false; $('atelier-spin').setAttribute('aria-pressed', 'false'); choices.scrollTop = 0; pop(); render();
  }));
  function open(callback) {
    playCheer = callback; trial = null;
    render();
    if (!running) { last = 0; running = requestAnimationFrame(draw); }
  }
  return { open };
})();

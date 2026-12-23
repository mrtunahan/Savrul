'use strict';

/* Karakter ve silah sekmeleri tezgâhı paylaşır. Ödüller ve Dükkân tüm alanı kullanır. */
window.SavrulAtelier = (() => {
  const shop = window.SavrulWorkshop, art = window.SavrulWorkshopArt, coins = window.SavrulCoinStore, kit = window.SavrulStage;
  const $ = id => document.getElementById(id);
  const panel = $('atelier'), choices = $('atelier-choices');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = new Intl.NumberFormat('tr');
  const pictures = Object.fromEntries([...Object.keys(shop.arms)].map(name => {
    const image = new Image(); image.src = 'assets/w_' + name + '.webp'; return [name, image];
  }));
  const PLAYER = 0;
  let previewParts = false;
  let tab = 'character', category = 'body', weapon = 'pistol', busy = false;
  let reward = null, products = null, loading = false, playCheer = () => {};
  let trial = null;            // {kind:'part'|'skin'|'set', ...}
  let popNext = false, toastTimer = 0, treeSel = null, confirmSlot = -1, confirmTimer = 0, codeDraft = '';
  const bench = $('atelier-stage');
  const stage = kit.create(bench, { visible: () => !bench.hidden && !panel.hidden && !document.hidden, character: art.paint });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !panel.hidden && !bench.hidden) stage.start(); });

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
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2400);
  }
  function balance() {
    const clay = fmt.format(shop.album().clay);
    $('atelier-clay').textContent = clay;
    $('atelier-clay').setAttribute('aria-label', clay + ' hamur');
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
  /* hamur kırıntısı patlaması: basılan düğmeden saçılır */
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

  function thumb(cv, drawFn) {
    const d = Math.min(2, devicePixelRatio || 1);
    art.ready.then(()=>requestAnimationFrame(() => {
      const r = cv.getBoundingClientRect(); if (!r.width) return;
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
      const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); drawFn(g, r.width, r.height);
    }));
  }
  function partIcon(kind, level) {
    const cv = el('canvas', '', 'ic');
    cv.setAttribute('aria-hidden', 'true');
    const toy = kind === 'perk' ? weapon : null;
    thumb(cv, (g,w,h) => art.part(g,kind,w/2,h/2-1,Math.min(w,h)*.93,level,toy));
    return cv;
  }
  function clayIcon(kind, opts) {
    const cv = el('canvas', '', 'ic'); cv.setAttribute('aria-hidden', 'true');
    thumb(cv, (g, w, h) => kit.icon(g, kind, w / 2, h / 2 - 1, Math.min(w, h) * .4, opts));
    return cv;
  }

  /* tek bir yükseltme satırı: hamur simgesi, ad + seviye noktaları, şimdiki → sonraki etki, satın alma */
  function upRow({ kind, label, level, next, now, after, onBuy, value }) {
    const row = el('div', '', 'at-up');
    const txt = el('div'), st = el('strong', label), pips = el('span', '', 'pips');
    for (let k = 1; k <= 3; k++) pips.append(el('i', '', k <= level ? 'on' : ''));
    st.append(pips);
    txt.append(st, el('small', now));
    if (next) txt.append(el('small', '→ ' + after, 'nx'));
    const b = btn('', onBuy, { disabled: !next || shop.coins() < (next || 0), value });
    if (next) b.append('Yükselt', coinIcon(), fmt.format(next)); else b.append('En yüksek');
    if (next && shop.coins() < next) b.title = 'Hamur Coin yetersiz';
    row.append(partIcon(kind,level), txt, b);
    return row;
  }
  function trainButton(text, opts) {
    const b = btn('', () => startTraining(opts), { cls: 'at-wide at-train' });
    b.append(clayIcon('star', { hex: '#2a9d5c' }), text);
    return b;
  }
  function startTraining(opts) {
    if (!window.SavrulGame?.train) { toast('Antrenman şu an açılamıyor.'); return; }
    trial = null; window.SavrulGame.train(opts);
  }

  /* ---------- sürükle-bırak: kutucuğu sahneye at, karakterine giysin ---------- */
  let drag = null, suppressClick = 0;
  function makeDraggable(b, cv, onDrop) {
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('pointerdown', e => {
      if (e.button || drag) return;
      drag = { b, cv, onDrop, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, ghost: null };
      drag.timer = setTimeout(() => drag && !drag.on && begin(drag.x, drag.y), 360);
    });
  }
  function begin(x, y) {
    const d = drag; d.on = true; clearTimeout(d.timer);
    try { d.b.setPointerCapture(d.id); } catch { /* işaretçi bitti */ }
    const ghost = el('canvas', '', 'at-ghost'), r = d.cv.getBoundingClientRect();
    ghost.width = d.cv.width; ghost.height = d.cv.height; ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
    ghost.getContext('2d').drawImage(d.cv, 0, 0);
    document.body.append(ghost); d.ghost = ghost; d.b.classList.add('dragging');
    if (navigator.vibrate) navigator.vibrate(12);
    move(x, y);
  }
  function overStage(x, y) { const r = stage.rect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
  function move(x, y) {
    const d = drag; if (!d?.ghost) return;
    d.ghost.style.transform = `translate(${x - d.ghost.offsetWidth / 2}px, ${y - d.ghost.offsetHeight / 2}px) rotate(-6deg) scale(1.08)`;
    const over = overStage(x, y); d.ghost.classList.toggle('over', over); stage.hover(over);
  }
  function end(e, drop) {
    const d = drag; if (!d || (e && e.pointerId !== d.id)) return;
    clearTimeout(d.timer); drag = null;
    if (!d.on) return;
    suppressClick = performance.now() + 450;
    d.b.classList.remove('dragging'); d.ghost?.remove(); stage.hover(false);
    if (drop && e && overStage(e.clientX, e.clientY)) d.onDrop();
  }
  window.addEventListener('pointermove', e => {
    const d = drag; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) begin(e.clientX, e.clientY);
      else if (Math.hypot(dx, dy) > 10) { clearTimeout(d.timer); drag = null; }
      return;
    }
    move(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', e => end(e, true));
  window.addEventListener('pointercancel', e => end(e, false));
  choices.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, { passive: false });

  /* ---------- karakter ---------- */
  const savedSetup = () => shop.character(PLAYER) || { ...shop.standard, body: 'red' };
  function currentSetup() {
    const base = savedSetup();
    if (trial && trial.kind === 'part') return { ...base, [trial.part]: trial.id };
    if (trial && trial.kind === 'set') return { ...trial.setup };
    return base;
  }
  function thumbSetup(part, id) { return { ...savedSetup(), [part]: id }; }
  function rarityBadge(node, item) {
    const r = shop.rarityOf(item);
    if (r === 'common') return;
    node.classList.add('r-' + r);
    node.append(el('em', shop.rarities[r], 'rar ' + r));
  }
  function tile(grid, i, { label, cost, owned, selected, trialOn, draw, onClick, value, item, onDrop }) {
    const b = btn('', () => { if (performance.now() < suppressClick) return; onClick(); },
      { pressed: selected, cls: 'at-tile' + (trialOn ? ' trial' : '') + (owned ? '' : ' locked'), value });
    b.style.setProperty('--i', i);
    const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');
    b.append(cv, el('b', label));
    if (!owned) { b.append(priceTag(cost), el('i', '', 'lock')); b.setAttribute('aria-label', label + ', ' + amount(cost)); }
    else b.append(el('span', selected ? 'Seçili' : cost ? 'Senin' : 'Ücretsiz', 'own'));
    if (item) rarityBadge(b, item);
    grid.append(b); thumb(cv, draw);
    if (onDrop) makeDraggable(b, cv, onDrop);
    return b;
  }
  function select(part, item) {
    const owned = shop.owns(part + ':' + item.id, item.cost);
    if (part === 'cheer' && item.id !== 'none') { playCheer(item.id, true); stage.cheer(item.id); }
    if (!owned) {
      trial = { kind: 'part', part, id: item.id, cost: item.cost, name: item.name, clay: item.clay || 0, season: item.season };
      pop(); stage.play('pop'); render(); return;
    }
    trial = null;
    const r = shop.selectPart(PLAYER, part, item.id);
    if (!r.ok) toast(r.message);
    else { pop(); burst(12); stage.play('pop'); }
    render();
  }
  function trialOpen(t) { return !t.season || t.season === shop.seasonOf(); }
  function buyTrial() {
    if (!trial || stage.busy) return;
    const t = trial, before = shop.coins();
    if (t.kind === 'set') { buySet(t, before); return; }
    const r = t.kind === 'part' ? shop.selectPart(PLAYER, t.part, t.id) : shop.selectSkin(PLAYER, t.weapon, t.id);
    if (!r.ok) { toast(r.message); return; }
    trial = null; pop();
    bumpBalance(shop.coins() - before);
    if (t.clay) {
      const color = shop.recipes.find(x => x.id === t.id)?.color;
      stage.play('craft', { colors: [color || '#f08a24', '#f3c13a', '#2a9d5c', '#8b46d8'], text: t.name + ' üretildi!' });
      toast(t.name + ' üretildi!');
    } else { burst(34); stage.play(t.kind === 'skin' ? 'hammer' : 'pop', { text: t.name + '!' }); toast(t.name + ' senin oldu!'); }
    if (t.part === 'cheer') { playCheer(t.id, true); stage.cheer(t.id); }
    render();
  }
  function buySet(t, before) {
    for (const m of t.missing) {
      if (m.closed) continue;
      const r = shop.selectPart(PLAYER, m.part, m.id);
      if (!r.ok) { toast(m.name + ': ' + r.message); bumpBalance(shop.coins() - before); render(); return; }
    }
    const r = shop.wearSetup(PLAYER, t.setup);
    trial = null; pop(); burst(30); bumpBalance(shop.coins() - before);
    stage.play(t.clay ? 'craft' : 'pop', { colors: ['#f08a24', '#2563eb', '#e23b36'], text: 'Tasarım hazır!' });
    toast(r.skipped ? 'Tasarım giyildi · ' + r.skipped + ' parça mevsimi gelince' : 'Tasarım giyildi!');
    render();
  }
  function buyBar() {
    if (!trial) return;
    const bar = el('div', '', 'at-buy');
    let text, can, label = 'Satın al', cost = trial.cost;
    if (trial.kind === 'set') {
      const open = trial.missing.filter(m => !m.closed);
      cost = open.reduce((a, m) => a + m.cost, 0);
      const clay = open.reduce((a, m) => a + m.clay, 0), cards = trial.missing.filter(m => m.card).length, closed = trial.missing.length - open.length - cards;
      text = trial.missing.length + ' parça eksik' + (clay ? ' · ' + clay + ' hamur' : '') + (closed ? ' · ' + closed + ' mevsimi kapalı' : '') + (cards ? ' · ' + cards + ' Hamur Kartı ödülü' : '');
      can = open.length > 0 && shop.coins() >= cost && shop.album().clay >= clay;
      label = 'Hepsini al';
    } else {
      const open = trialOpen(trial);
      text = !open ? shop.seasons[trial.season].name + ' tarifi · mevsimi gelince' : trial.clay ? trial.name + ' · ' + trial.clay + ' hamur' : trial.name + ' deneniyor';
      can = open && shop.coins() >= trial.cost && shop.album().clay >= (trial.clay || 0);
      label = !open ? 'Kapalı' : trial.clay ? 'Üret' : 'Satın al';
    }
    bar.append(el('span', text));
    const go = btn('', buyTrial, { cls: 'go', disabled: !can });
    go.append(can || label === 'Kapalı' ? label : 'Yetersiz', coinIcon(), fmt.format(cost));
    bar.append(go, btn('Vazgeç', () => { trial = null; render(); }));
    choices.append(bar);
  }

  /* yetenek ağacı: dört dal, her dalda üç hamur düğüm */
  function renderAbilities() {
    const have = shop.ability(PLAYER), list = shop.abilities;
    if (!treeSel || !list[treeSel.key]) { const key = Object.keys(list).find(k => have[k] < 3) || 'speed'; treeSel = { key, k: Math.min(3, have[key] + 1) }; }
    const preview = treeSel.k > have[treeSel.key];
    const badge = { speed:'Kanat', jump:'Yaylı ayakkabı', armor:'Zırh', guard:'Can simidi' }[treeSel.key];
    const caption = (preview ? 'Önizleme' : 'Açık') + ' · ' + badge + ' · ' + treeSel.k + '. seviye';
    choices.append(el('p', caption + ' · Bilgisayara karşı hızlı ve özel maçta etkin.', 'at-note at-abil-note'));
    const wrap = el('div', '', 'at-tree'), bg = el('canvas', '', 'bg');
    bg.setAttribute('aria-hidden', 'true'); wrap.append(bg);
    thumb(bg, (g, w, h) => kit.tree(g, w, h, have, performance.now() / 1000));
    for (const [key, info] of Object.entries(list)) {
      kit.TREE[key].forEach(([x, y], i) => {
        const k = i + 1, own = have[key] >= k, next = have[key] === k - 1;
        const b = btn('', () => { treeSel = { key, k }; pop(); render(); },
          { pressed: treeSel.key === key && treeSel.k === k, cls: 'tn ' + (own ? 'own' : next ? 'next' : 'off'), value: 'tn:' + key + ':' + k });
        b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%';
        b.setAttribute('aria-label', info.name + ', ' + k + '. seviye, ' + (own ? 'açık' : next ? amount(info.cost[k]) : 'kilitli'));
        b.append(clayIcon(key, { dim: !own }), el('i', String(k)));
        wrap.append(b);
        if (k === 1) { const t = el('span', info.name, 'tl'); t.style.left = '28%'; t.style.top = y * 100 + '%'; wrap.append(t); }
      });
    }
    choices.append(wrap);
    const info = list[treeSel.key], level = have[treeSel.key], k = treeSel.k, own = level >= k, next = level === k - 1, cost = info.cost[k];
    const row = el('div', '', 'at-up at-node'), txt = el('div'), st = el('strong', info.name), pips = el('span', '', 'pips');
    for (let q = 1; q <= 3; q++) pips.append(el('i', '', q <= level ? 'on' : ''));
    st.append(pips); txt.append(st, el('small', k + '. seviye: ' + info.effect(k), own ? '' : 'nx'));
    if (!own) txt.append(el('small', level ? 'Şimdi: ' + info.effect(level) : 'Henüz açılmadı', 'was'));
    const buy = btn('', () => {
      const before = shop.coins(), r = shop.train(PLAYER, treeSel.key);
      if (!r.ok) { toast(r.message); return; }
      pop(); burst(20, ['#f3c13a', '#f08a24', kit.ICON_COLORS[treeSel.key], '#fff']); bumpBalance(shop.coins() - before);
      stage.play('level', { text: info.name + ' ' + k + '!', color: kit.ICON_COLORS[treeSel.key] });
      toast(info.name + ' ' + k + '. seviye!');
      render();
    }, { disabled: !next || shop.coins() < cost, value: 'buy:' + treeSel.key, cls: next ? 'go' : '' });
    if (own) buy.append('Açık ✓'); else if (next) buy.append('Yükselt', coinIcon(), fmt.format(cost)); else buy.append('Önce ' + (k - 1) + '. seviye');
    row.append(partIcon(treeSel.key,k), txt, buy);
    choices.append(row, trainButton('Antrenmanda dene · ' + info.name + ' ' + k, { ability: { key: treeSel.key, level: k } }));
  }

  /* tasarımlarım: isim, dört yuva, paylaşım kodu */
  function renderDesigns() {
    const nameBox = el('div', '', 'at-namebox'), input = el('input');
    input.id = 'at-charname'; input.maxLength = 14; input.placeholder = 'Karakterine isim ver'; input.value = shop.characterName();
    input.autocomplete = 'off'; input.enterKeyHint = 'done'; input.setAttribute('aria-label', 'Karakter adı');
    const saveName = () => {
      const r = shop.nameCharacter(input.value);
      if (!r.ok) { toast(r.message); return; }
      toast(shop.characterName() ? shop.characterName() + ' tezgâhta!' : 'İsim kaldırıldı.'); pop(); stage.play('pop'); render();
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveName(); input.blur(); } });
    nameBox.append(clayIcon('star', { hex: '#f08a24' }), input, btn('İsmi kaydet', saveName, { cls: 'go', value: 'name' }));
    const head = el('div', '', 'at-h'); head.append('Tasarımlarım', el('small', 'Görünümünü kaydet, sonra tek dokunuşla giy'));
    const slots = el('div', '', 'at-slots');
    shop.designs().forEach((d, i) => {
      const card = el('div', '', 'at-slot' + (d ? '' : ' empty')), cv = el('canvas');
      cv.setAttribute('aria-hidden', 'true'); card.style.setProperty('--i', i);
      card.append(cv, el('b', d ? d.name : (i + 1) + '. yuva boş'));
      const acts = el('div', '', 'acts');
      const store = () => { const r = shop.saveDesign(i, shop.characterName()); toast(r.ok ? (i + 1) + '. yuvaya kaydedildi.' : r.message); if (r.ok) { pop(); burst(12); } render(); };
      if (d) {
        acts.append(btn('Giy', () => { const r = shop.wearDesign(i); toast(r.ok ? d.name + ' giyildi!' : r.message); if (r.ok) { trial = null; pop(); stage.play('pop'); } render(); }, { cls: 'go', value: 'wear:' + i }));
        acts.append(btn('Kaydet', store, { value: 'save:' + i }));
        acts.append(btn(confirmSlot === i ? 'Emin misin?' : 'Sil', () => {
          if (confirmSlot !== i) { confirmSlot = i; clearTimeout(confirmTimer); confirmTimer = setTimeout(() => { confirmSlot = -1; if (!panel.hidden) render(); }, 3000); render(); return; }
          confirmSlot = -1; const r = shop.deleteDesign(i); toast(r.ok ? 'Yuva boşaltıldı.' : r.message); render();
        }, { cls: confirmSlot === i ? 'warn' : '', value: 'del:' + i }));
      } else acts.append(btn('Buraya kaydet', store, { value: 'save:' + i }));
      card.append(acts); slots.append(card);
      thumb(cv, (g, w, h) => {
        if (d) {
          kit.shadow(g, w / 2, h * .93, w * .26, h * .06, .3);
          const size=art.hasOrbit(d.setup) ? .92/(art.headHeight(d.setup)+art.orbitHeight) : .66;
          art.paint(g, d.setup, w / 2, h * .94, h * size, { frame: 0, time: 0, yaw: .35, orbit:true });
        }
        else { g.setLineDash([6, 5]); g.lineWidth = 2; g.strokeStyle = '#c9a77a'; g.beginPath(); g.ellipse(w / 2, h * .55, h * .3, h * .3, 0, 0, 7); g.stroke();
          g.font = '800 22px "Baloo 2",sans-serif'; g.fillStyle = '#c9a77a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', w / 2, h * .56); }
      });
    });
    const h2 = el('div', '', 'at-h'); h2.style.marginTop = '10px'; h2.append('Paylaşım kodu', el('small', 'Arkadaşın bu kodla karakterini dener'));
    const code = shop.shareCode(savedSetup()), share = el('div', '', 'at-code');
    const codeText = el('output', code, 'code'); codeText.setAttribute('aria-label', 'Paylaşım kodun ' + code);
    share.append(codeText, btn('Kopyala', () => {
      const done = () => toast('Kod kopyalandı: ' + code);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(done, () => toast('Kodu basılı tutup kopyala: ' + code));
      else toast('Kodu basılı tutup kopyala: ' + code);
    }, { value: 'copy' }));
    const imp = el('div', '', 'at-code'), field = el('input');
    field.placeholder = 'SVR-XXXX-XXXX-X'; field.maxLength = 20; field.autocomplete = 'off'; field.spellcheck = false; field.value = codeDraft;
    field.setAttribute('aria-label', 'Arkadaşının paylaşım kodu'); field.addEventListener('input', () => { codeDraft = field.value; });
    const load = () => {
      const r = shop.readCode(field.value);
      if (!r) { toast('Kod geçersiz. Harfleri kontrol et.'); return; }
      codeDraft = '';
      if (!r.missing.length) { const w = shop.wearSetup(PLAYER, r.setup); trial = null; toast(w.ok ? 'Paylaşılan tasarım giyildi!' : w.message); pop(); stage.play('pop'); render(); return; }
      const open = r.missing.filter(m => !m.closed);
      trial = { kind: 'set', setup: r.setup, missing: r.missing, cost: open.reduce((a, m) => a + m.cost, 0), clay: open.reduce((a, m) => a + m.clay, 0), name: 'Paylaşılan tasarım' };
      stage.play('pop'); toast('Tasarım tezgâhta, üzerinde dene.'); render();
    };
    field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); load(); field.blur(); } });
    imp.append(field, btn('Dene', load, { value: 'load' }));
    choices.append(nameBox, head, slots, h2, share, imp);
    buyBar();
  }

  function renderRecipes() {
    const sk = shop.seasonOf(), season = shop.seasons[sk];
    const banner = el('div', '', 'at-season ' + sk);
    banner.append(clayIcon('star', { hex: { kis: '#7fc4f0', ilkbahar: '#f07aa8', yaz: '#f3c13a', sonbahar: '#e8731c' }[sk] }), el('b', season.name + ' tarifleri'), el('span', shop.seasonDaysLeft() + ' gün kaldı'));
    choices.append(banner, el('p', 'Maçlardan ve Etkinlikler bölümünden hamur kazan. Parçayı seç, tezgâhta dene, sonra yoğurup üret.', 'at-note'));
    const sorted = [...shop.recipes].sort((a, b) => Number(shop.recipeOpen(b)) - Number(shop.recipeOpen(a)));
    let otherHead = false;
    for (const recipe of sorted) {
      const key = recipe.part + ':' + recipe.id, owned = shop.owns(key, recipe.cost), open = shop.recipeOpen(recipe);
      if (!open && !otherHead) { otherHead = true; const h = el('div', '', 'at-h'); h.style.marginTop = '8px'; h.append('Diğer mevsimler', el('small', 'Mevsimi gelince üretilir')); choices.append(h); }
      const active = shop.character(PLAYER)?.[recipe.part] === recipe.id, trying = trial?.kind === 'part' && trial.id === recipe.id;
      const card = el('div', '', 'at-up at-recipe' + (open || owned ? '' : ' closed') + (trying ? ' trial' : ''));
      const cv = el('canvas', '', 'ic');
      thumb(cv, (g, w, h) => art.paint(g, thumbSetup(recipe.part, recipe.id), w / 2, h * .97, h * .75, { frame: 0, time: 0 }));
      const info = el('div'), name = el('strong', recipe.name);
      info.append(name, el('small', shop.parts[recipe.part].name + (recipe.season ? ' · ' + shop.seasons[recipe.season].name : '')));
      if (!owned) info.append(el('div', recipe.clay + ' hamur · ' + recipe.cost + ' HC', 'recipe-price'));
      rarityBadge(info, recipe);
      const button = btn(owned ? (active ? 'Seçili' : 'Kullan') : trying ? 'Deneniyor' : 'Dene', () => select(recipe.part, recipe), { disabled: active, value: key });
      card.append(cv, info, button);
      choices.append(card);
    }
    buyBar();
  }

  // Dar ekranlarda yatay kaydırmaya ek olarak tek dokunuşla kategori değiştir.
  function categories(chips) {
    const bar = el('div', '', 'at-categories');
    function arrow(dir) {
      const b = btn(dir < 0 ? '‹' : '›', () => {
        const items = [...chips.children];
        const i = items.indexOf(chips.querySelector('[aria-pressed=true]'));
        items[(i + dir + items.length) % items.length].click();
      });
      b.dataset.choice = dir < 0 ? 'previous' : 'next';
      b.setAttribute('aria-label', dir < 0 ? 'Önceki seçenek' : 'Sonraki seçenek');
      return b;
    }
    bar.append(arrow(-1), chips, arrow(1));
    return bar;
  }
  function renderCharacter() {
    const chips = el('div', '', 'at-chips');
    const chipIcon = key => { const im = el('img'); im.src = 'assets/haz/k_' + key + '.webp'; im.alt = ''; im.draggable = false; return im; };
    const special = (label, value, cls) => {
      const b = btn(label, () => { category = value; trial = null; choices.scrollTop = 0; render(); }, { pressed: category === value, value, cls: 'tubchip ' + cls });
      b.prepend(chipIcon(value)); chips.append(b);
    };
    special('Yetenekler', 'abilities', 'chip-up');
    special('Üret', 'recipes', '');
    special('Tasarımlarım', 'designs', '');
    const tabs = ['body','orbit',...Object.keys(shop.parts).filter(k => k!=='body' && k!=='orbit')];
    for (const key of tabs) {
      const group = shop.parts[key];
      const b = btn(group.name, () => { category = key; trial = null; choices.scrollTop = 0; render(); }, { pressed: category === key, cls: 'tubchip', value: 'cat:' + key });
      b.prepend(chipIcon(key)); chips.append(b);
    }
    choices.append(categories(chips));
    if (category === 'abilities') { renderAbilities(); return; }
    if (category === 'designs') { renderDesigns(); return; }
    if (category === 'recipes') { renderRecipes(); return; }
    const group = shop.parts[category], saved = savedSetup();
    if (category === 'body') {
      const friends = el('div', '', 'at-grid at-friends');
      for (const [i, item] of shop.friends.entries()) {
        const choose = () => select('body', item);
        tile(friends,i,{
          label:item.name, value:'body:'+item.id, owned:true, item, selected:saved.body===item.id && !trial,
          onClick:choose, onDrop:choose,
          draw:(g,w,h)=>art.paint(g,thumbSetup('body',item.id),w/2,h*.97,Math.min(w*.83,h*.84),{yaw:.2})
        });
      }
      choices.append(el('div','Hamur dostları','at-h'),friends);
    }
    const head = el('div', '', 'at-h');
    const hints = { cheer:'Kazanınca dans eder ve bağırır', motion:'Tezgâhta yürüyüşünü izle' };
    head.append(group.name, el('small', hints[category] || 'Dokun ya da tezgâha sürükle'));
    const grid = el('div', '', category==='orbit' ? 'at-grid at-friends at-orbits' : ['eyes','mouth','ears','hair'].includes(category) ? 'at-grid at-faces' : 'at-grid');
    group.items.forEach((item, i) => {
      const owned = shop.owns(category + ':' + item.id, item.cost);
      if (shop.friends.includes(item) || ((item.clay || item.card) && !owned)) return;
      const part = category;
      tile(grid, i, {
        label: item.name, cost: item.cost, owned, value: part + ':' + item.id, item,
        selected: saved[part] === item.id && !(trial && trial.part === part),
        trialOn: trial && trial.part === part && trial.id === item.id,
        onClick: () => select(part, item), onDrop: () => select(part, item),
        draw: (g, w, h) => {
          if (part === 'orbit') {
            art.orbitIcon(g,item.id,w/2,h/2,Math.min(w/(item.id==='all'?1.5:1),h)*.98);
            return;
          }
          const s = thumbSetup(part, item.id);
          if (part === 'body') { kit.shadow(g, w / 2, h * .86, h * .34, h * .08, .28); art.clay(g, w / 2, h / 2, h * .38, h * .36, item.color, 0, true, art.PATTERNS[item.id] ? item.id : null); return; }
          const big = ['eyes', 'mouth', 'accessory', 'hair', 'ears'].includes(part);
          // Değişen parça net görünsün diye resim ona yaklaşır; ayaklar kutunun altında kalabilir.
          const [size, feet] = { eyes: [1.75, 1.5], mouth: [1.75, 1.32], ears: [1.12, 1.3], hair: [1.16, 1.3] }[part]?.map((n, i) => i ? h * (.5 + (n - .5) * Math.min(1, w / h / 1.25)) : n * Math.min(h, w / 1.25)) || (part === 'accessory' ? [h * (s.accessory === 'wizard' ? .68 : .8), h * .99] : [h * .74, h * .97]);
          art.paint(g, s, w / 2, feet, size, { yaw: part === 'ears' || part === 'hair' ? .5 : .25, frame: 0, time: 0,
            cheer: part === 'cheer' && item.id !== 'none' ? item.id : null, cheerTime: 0 });
          if (part === 'cheer' && art.CHEER_WORDS[item.id]) { g.font = '800 11px "Baloo 2",sans-serif'; g.fillStyle = '#8b46d8'; g.textAlign = 'left'; g.fillText(art.CHEER_WORDS[item.id], 4, shop.rarityOf(item) === 'common' ? 12 : 26); }
        }
      });
    });
    if (category !== 'orbit') choices.append(head);
    choices.append(grid);
    const row = el('div', '', 'at-chips'); row.style.marginTop = '10px';
    if (shop.character(PLAYER)) row.append(btn('Hazır karaktere dön', () => { trial = null; shop.resetCharacter(PLAYER); pop(); stage.play('pop'); render(); }));
    else row.append(btn('Boş hamurla başla', () => { trial = null; shop.blankCharacter(PLAYER); pop(); burst(10); stage.play('pop'); render(); }));
    if (category === 'cheer') row.append(btn('Nidayı dinle', () => { const c = currentSetup().cheer; if (c !== 'none') { playCheer(c, true); stage.cheer(c); } }));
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
      const b = btn('', () => { weapon = key; previewParts = false; trial = null; choices.scrollTop = 0; pop(); render(); }, { pressed: weapon === key, value: key });
      const chosen=shop.weapon(PLAYER,key);
      const icon=window.SavrulClay?.select(pictures[key],{...chosen,name:key})||pictures[key];
      b.append(art.toyIcon(icon,chosen.skin), name); chips.append(b);
    }
    const current = shop.weapon(PLAYER, weapon);
    const h2 = el('div', '', 'at-h at-parts');
    const complete = current.perk===3 && current.damage===3 && (weapon==='pistol'||current.duration===3);
    h2.append(el('strong',shop.arms[weapon]),btn(complete ? 'Tümü takılı' : previewParts ? 'Takılı parçalar' : 'Eklentileri dene', () => {
      previewParts = !previewParts; stage.play('pop'); render();
    }, { value:'preview-parts', pressed:previewParts, disabled:complete }));
    const ups = el('div', '', 'at-ups'), perk = shop.perks[weapon];
    const kinds = [
      ['perk', perk.name, 'perk', l => perk.effect(l)],
      ['damage', 'Hasar', 'damage', l => `+%${l * 8} hasar`],
      ['duration', 'Süre ve kapasite', 'duration', l => `+${l * 10} sn · +${shop.extraUses(weapon, { duration: l })} kullanım`]
    ];
    const tryLevels = {};
    for (const [type, label, kind, effect] of kinds) {
      if (type === 'duration' && weapon === 'pistol') continue;
      const level = current[type], next = shop.grades[type][level + 1];
      tryLevels[type] = Math.min(3, level + 1);
      const piece = { perk:art.motifs[weapon], damage:'Yıldız', duration:'Pil' }[type];
      ups.append(upRow({ kind, label: piece + ' · ' + label, level, next, value: type,
        now: level ? effect(level) : 'Henüz açılmadı', after: next ? effect(level + 1) : '',
        onBuy: () => {
          const before = shop.coins(), r = shop.upgrade(PLAYER, weapon, type);
          if (!r.ok) { toast(r.message); return; }
          previewParts = false; pop(); burst(20, ['#f3c13a', '#f08a24', '#e23b36', '#fff']); bumpBalance(shop.coins() - before);
          stage.play('hammer', { text: label + ' ' + (level + 1) + '!' }); toast(label + ' ' + (level + 1) + '. seviye!'); render();
        } }));
    }
    const head = el('div', '', 'at-h'); head.style.marginTop = '10px'; head.append('Kaplama', el('small', 'Bir kez al, bütün silahlarda kullan'));
    const grid = el('div', '', 'at-grid');
    shop.skins.filter(item => !item.card || shop.owns('skin:' + item.id, item.cost)).forEach((item, i) => {
      const owned = shop.owns('skin:' + item.id, item.cost);
      const choose = () => {
        if (!owned) { trial = { kind: 'skin', weapon, id: item.id, cost: item.cost, name: item.name + ' kaplama' }; pop(); stage.play('pop'); render(); return; }
        trial = null; const r = shop.selectSkin(PLAYER, weapon, item.id); if (!r.ok) toast(r.message); else { pop(); burst(10); stage.play('hammer', { text: item.name + '!' }); } render();
      };
      tile(grid, i, {
        label: item.name, cost: item.cost, owned, value: 'skin:' + item.id, item,
        selected: current.skin === item.id && !(trial && trial.kind === 'skin'),
        trialOn: trial && trial.kind === 'skin' && trial.id === item.id,
        onClick: choose, onDrop: choose,
        draw: (g, w, h) => {
          const im = window.SavrulClay?.select(pictures[weapon], { ...current,name:weapon }) || pictures[weapon]; const go = () => { const k = Math.min(w * .8 / im.naturalWidth, h * .9 / im.naturalHeight);
            art.drawWeapon(g, im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k, item.id, { time:1 }); };
          im.complete && im.naturalWidth ? go() : im.addEventListener('load', go, { once: true });
        }
      });
    });
    choices.append(categories(chips), h2);
    if (previewParts) choices.append(el('p','Önizleme · Sonraki seviye','at-note'));
    else if (perk.hint) choices.append(el('p',perk.hint,'at-note'));
    choices.append(ups,
      trainButton('Antrenmanda dene · sonraki seviyelerle', { wp: weapon, weapon: { name: weapon, ...tryLevels } }),
      head, grid,
      el('p', 'Güçlendirmeler bilgisayara karşı hızlı ve özel maçta çalışır. Kaplamalar her modda görünür.', 'at-note'));
    buyBar();
  }

  /* ---------- coin dükkânı ---------- */
  async function storeAction(fn, success) {
    if (busy) return;
    busy = true; render();
    try {
      const n = await fn();
      toast(success(n));
      if (n > 0 && !panel.hidden) {
        bumpBalance(n);
        burst(40, ['#f3c13a', '#ffe07a', '#d39a1e']);
      }
    }
    catch (error) { toast(error?.message ? 'İşlem tamamlanamadı. ' + error.message : 'İşlem tamamlanamadı.'); }
    finally { busy = false; if (!panel.hidden) render(); }
  }
  async function loadProducts() {
    if (loading || products !== null || !coins.canPurchase) return;
    loading = true;
    try { products = await coins.products(); } catch { products = []; if (!panel.hidden && tab === 'coins') toast('Mağaza ürünlerine ulaşılamadı.'); }
    finally { loading = false; if (!panel.hidden && tab === 'coins') render(); }
  }
  function prizeArt(id) {
    const art = el('i', '', 'prize-art prize-' + id);
    art.setAttribute('aria-hidden', 'true');
    return art;
  }
  // Match and mission rewards are credited by game.js. Opening a box
  // only shows its rules and a shortcut, never a second payout.
  const rewards = [
    { id:'win', title:'Galibiyet', value:'10', note:'Zor modda +15',
      detail:'Botlara karşı veya çevrimiçi bir maç kazan ve 10 Hamur Coin al. Zor botları yenersen 15 Hamur Coin kazanırsın.', action:'Özel Maç', target:'toCustom' },
    { id:'ko', title:'Her KO', value:'2', note:'Maç başına en çok 10',
      detail:'Botlara karşı veya çevrimiçi maçlarda düşürdüğün her rakip için 2 Hamur Coin kazan. Bir maçta ilk 5 KO sayılır.', action:'Özel Maç', target:'toCustom' },
    { id:'camp', title:'Kamp Alanı', value:'25', note:'Tekrarında +5',
      detail:'Bir bölümü ilk kez kazandığında 25, tekrar kazandığında 5 Hamur Coin alırsın.', action:'Kamp Alanı', target:'toCamp' },
    { id:'daily', title:'Günlük görev', value:'8–25', note:'Üçü bitince +15',
      detail:'Tamamladığın her görev 8–25 Hamur Coin kazandırır. Üçünü de bitirince 15 Hamur Coin daha alırsın.', action:'Görevleri gör', target:'toEvents' }
  ];
  function coinLabel(value) {
    const badge = el('span','','prize-value');
    badge.append(prizeArt('coin'), '+' + value);
    badge.setAttribute('aria-label','+' + value + ' Hamur Coin');
    return badge;
  }
  function renderRewards() {
    if (reward) {
      const box = reward;
      const info = el('article','','reward-detail');
      const body = el('div');
      const actions = el('div','','reward-actions');
      actions.append(btn('Kutulara dön', () => {
        reward = null; render();
        choices.querySelector('[data-choice="reward-' + box.id + '"]').focus({preventScroll:true});
      }), btn(box.action, () => { reward = null; $(box.target).click(); }, {cls:'prize-go'}));
      body.append(el('h3',box.title),el('p',box.detail),actions);
      info.append(prizeArt(box.id),body);
      choices.append(info);
      actions.firstChild.focus({preventScroll:true});
      return;
    }
    const grid = el('div','','prize-grid');
    for (const box of rewards) {
      const b = btn('', () => { reward = box; render(); },{cls:'prize-card',value:'reward-' + box.id});
      b.setAttribute('aria-label',box.title+' · +'+box.value+' Hamur Coin. Ayrıntıları gör');
      b.append(prizeArt(box.id),el('strong',box.title),coinLabel(box.value),el('small',box.note));
      grid.append(b);
    }
    const ad = btn('', () => storeAction(coins.watchAd, n => n ? amount(n)+' eklendi.' : 'Reklam tamamlanmadı.'),
      { cls:'reward-ad', value:'watch-ad', disabled:busy || !coins.adsLeft() });
    const name = el('strong',busy ? 'İşlem sürüyor…' : 'Reklam izle');
    ad.append(prizeArt('ad'), name, coinLabel(coins.rewardCoins));
    if (!coins.canAdvertise) ad.append(el('small','Şu anda kullanılamıyor'));
    else ad.append(el('small', coins.adsLeft() ? 'Bugün ' + coins.adsLeft() + ' hak kaldı' : 'Bugünkü hakların bitti · yarın yenilenir'));
    choices.append(grid,el('p','Hamur Coin ödülleri otomatik eklenir.','reward-caption'),ad);
  }

  const bundleArt = {100:['purse','Coin kesesi'],300:['jar','Coin kavanozu'],800:['chest','Coin sandığı']};
  function renderCoinShop() {
    const grid = el('div', '', 'pack-grid'), footer = el('div', '', 'pack-footer');
    const pending = coins.canPurchase && (products === null || loading);
    let missing = false;
    for (const [id, n] of Object.entries(coins.packs)) {
      const [art, title] = bundleArt[n];
      const product = products?.find(p => p.identifier === id && p.priceString?.trim());
      if (!product) missing = true;
      const b = btn('', () => product && storeAction(() => coins.buy(product),
        value => value === null ? 'Satın alma iptal edildi.' : value ? amount(value) + ' eklendi.' : 'İşlem kaydı bekleniyor.'),
        { cls:'pack-card', value:id, disabled:busy || !product });
      const price = product?.priceString || (pending ? 'Yükleniyor…' : coins.canPurchase ? 'Kullanılamıyor' : 'Mağaza kapalı');
      b.setAttribute('aria-label', amount(n) + ' · ' + (product ? 'Satın al · ' : '') + price);
      const action = el('span', price, 'pack-price');
      b.append(el('strong', title), prizeArt(art), el('span', amount(n), 'pack-amount'), action);
      grid.append(b);
    }
    choices.append(grid, footer);
    if (!coins.canPurchase) {
      footer.append(el('p','Satın almak için mobil uygulamanın mağazaya bağlanması gerekir.'));
      return;
    }
    if (missing && !pending) footer.append(btn('Tekrar yükle', () => { products = null; render(); }, { disabled:busy }));
    footer.append(btn('Satın alımlarımı kontrol et', () => storeAction(coins.checkTransactions,
      n => n ? amount(n) + ' eklendi.' : 'Yeni işlem kaydı yok.'), { disabled:busy || pending, value:'restore-coins' }));
    void loadProducts();
  }

  function sceneFor() {
    if (tab === 'weapons') {
      const extra = { ...shop.weapon(PLAYER, weapon), name: weapon };
      if (previewParts) for (const key of Object.keys(shop.grades)) {
        if (key !== 'duration' || weapon !== 'pistol') extra[key] = Math.min(3, extra[key] + 1);
      }
      return { kind:'weapon', image:pictures[weapon], skin:weaponSkin(), extra };
    }
    const abilities = shop.ability(PLAYER);
    if (category === 'abilities' && treeSel) abilities[treeSel.key] = treeSel.k;
    return { kind: 'character', abilities, setup: currentSetup(), name: shop.characterName(), walk: category === 'motion',
      ability: category === 'abilities' && treeSel ? { key: treeSel.key, level: treeSel.k } : null };
  }
  // Keep the selected tab in view when the phone rotates or the panel resizes.
  function alignSelection() {
    const chip = choices.querySelector('.at-chips button[aria-pressed=true]');
    if (!chip || !chip.offsetWidth) return;
    const row = chip.parentElement;
    if (chip.offsetLeft >= row.scrollLeft && chip.offsetLeft + chip.offsetWidth <= row.scrollLeft + row.clientWidth) return;
    row.scrollLeft = Math.max(0, chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2);
  }
  if (window.ResizeObserver) new ResizeObserver(alignSelection).observe(choices);

  function render() {
    const keepScroll = choices.scrollTop;
    const focused = document.activeElement?.dataset?.choice;
    balance();
    panel.querySelectorAll('[data-atelier-tab]').forEach(b => b.setAttribute('aria-pressed', String(tab === b.dataset.atelierTab)));
    panel.dataset.page = tab;
    bench.hidden = tab === 'coins' || tab === 'rewards';
    choices.replaceChildren();
    if (tab === 'character') renderCharacter();
    else if (tab === 'weapons') renderWeapons();
    else if (tab === 'rewards') renderRewards();
    else renderCoinShop();
    if (!bench.hidden) stage.set(sceneFor());
    alignSelection();
    choices.scrollTop = keepScroll;
    const again = focused && [...choices.querySelectorAll('[data-choice]')].find(b => b.dataset.choice === focused);
    if (again) { again.focus({ preventScroll: true }); if (popNext && !reduce.matches) again.classList.add('pop'); }
    popNext = false;
  }

  panel.querySelectorAll('[data-atelier-tab]').forEach(b => b.addEventListener('click', () => {
    tab = b.dataset.atelierTab; reward = null; previewParts = false; trial = null; choices.scrollTop = 0; render();
  }));
  function open(callback) {
    playCheer = callback; reward = null; previewParts = false; trial = null;
    render();
  }
  return { open };
})();

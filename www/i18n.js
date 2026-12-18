'use strict';

/* Dil desteği. Oyunun metinleri Türkçe yazılır ve sözlükte anahtar olarak kullanılır.
   Bu katman ekrana çıkan son metni çevirir: sayfadaki yazılar, erişilebilirlik etiketleri
   ve tuvale (canvas) çizilen yazılar. Kodda bir metni değiştirmek gerekmez; sözlükte
   karşılığı olmayan metin Türkçe kalır.

   Sözlük (lang/xx.js):
     'Kazandın!': 'You won!'                          tam eşleşme
     'Hamur Kartı {#}. kademe': 'Clay Pass tier {0}'   {#} sayı, {} herhangi metin; çeviride {0}, {1} sırası
   Parçalar da çevrilir: '{} kazandı!' kalıbındaki isim sözlükte varsa onun karşılığı yazılır. */
(() => {
  const LANGS = { tr: 'Türkçe', en: 'English', ar: 'العربية', fr: 'Français', es: 'Español' };
  const KEY = 'savrul_lang';
  const query = /[?&]lang=([a-z]{2})/.exec(location.search)?.[1];

  function pick() {
    if (LANGS[query]) return query;
    try { const saved = localStorage.getItem(KEY); if (LANGS[saved]) return saved; } catch {}
    for (const tag of navigator.languages?.length ? navigator.languages : [navigator.language || '']) {
      const code = String(tag).slice(0, 2).toLowerCase();
      if (LANGS[code]) return code;
    }
    return 'en';
  }

  const lang = pick();
  // Dil henüz hiç seçilmediyse oyun ilk açılışta seçim penceresini bir kez gösterir.
  let firstRun = false;
  try { firstRun = !LANGS[localStorage.getItem(KEY)]; } catch {}
  const exact = new Map(), patterns = [], cache = new Map();
  const debug = /[?&]i18n=debug/.test(location.search);
  const missing = debug ? new Set() : null;
  const LETTER = /\p{L}/u, ARABIC = /[\u0600-\u06FF]/;

  // Oyun sayıları Türkçe biçimde yazar (1.250 · 1,6); seçili dilin biçimine çevrilir.
  const LOCALES = { tr: 'tr-TR', en: 'en-US', ar: 'ar-u-nu-latn', fr: 'fr-FR', es: 'es-ES' };
  const locale = LOCALES[lang];
  const TR_NUMBER = /^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+,\d+$/;
  function number(text) {
    if (lang === 'tr' || !TR_NUMBER.test(text)) return text;
    const value = +text.replace(/\./g, '').replace(',', '.');
    return value.toLocaleString(locale, { maximumFractionDigits: 2 });
  }

  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function add(dict) {
    for (const [source, target] of Object.entries(dict)) {
      if (!/\{#?\}/.test(source)) { exact.set(source, target); continue; }
      // {#} yalnız sayıyla eşleşir (1, 12, 1.250, 1,6); {} herhangi bir metinle.
      const parts = source.split(/(\{#?\})/);
      let re = '^', weight = 0, slot = 0;
      const nums = new Set();
      for (const part of parts) {
        if (part === '{#}') { re += '(\\d[\\d.,]*)'; nums.add(slot++); }
        else if (part === '{}') { re += '([\\s\\S]+?)'; slot++; }
        else { re += escape(part); weight += part.length; }
      }
      patterns.push({ re: new RegExp(re + '$'), target, weight, nums });
    }
    patterns.sort((a, b) => b.weight - a.weight); // daha çok sabit metin içeren kalıp önce
    cache.clear();
  }

  // Karşılığı bulunamazsa undefined döner. Karşılık metnin kendisi de olabilir ("{#} Hamur Coin").
  function find(text, depth) {
    const hit = exact.get(text);
    if (hit !== undefined) return hit;
    if (depth < 4) for (const p of patterns) {
      const m = p.re.exec(text);
      if (m) return p.target.replace(/\{(\d)\}/g, (_, i) => {
        const part = m[+i + 1];
        return part === undefined ? '' : p.nums.has(+i) ? number(part) : look(part, depth + 1);
      });
    }
    // Birleşik etiketler: "Taç, 40 Hamur Coin", "Kırmızı · Tabanca". Virgülle bölme yalnız her
    // parçanın karşılığı varsa kabul edilir (cümleler bozulmasın); " · " ve " — " daha serbesttir.
    if (depth < 4) for (const sep of [', ', ' · ', ' — ']) {
      if (!text.includes(sep)) continue;
      const parts = text.split(sep), out = parts.map(p => find(p, depth + 1));
      const found = out.filter(p => p !== undefined).length;
      const wordy = parts.filter((p, i) => LETTER.test(p) && out[i] === undefined).length;
      if (found && (sep !== ', ' || !wordy))
        return out.map((p, i) => p === undefined ? parts[i] : p).join(lang === 'ar' && sep === ', ' ? '، ' : sep);
    }
    return undefined;
  }

  function look(text, depth) {
    const out = find(text, depth);
    if (out !== undefined) return out;
    if (missing && /[a-zçğıöşü]{2}/i.test(text) && !/[\u0600-\u06FF]/.test(text)) missing.add(text);
    return text;
  }

  // Bildirim ve paylaşım gibi sayfa dışına giden metinler: Arapça yön işaretleri olmadan.
  const plain = value => typeof value === 'string' ? t(value).replace(/[\u2067\u2069]/g, '') : value;

  function t(value) {
    if (lang === 'tr' || typeof value !== 'string') return value;
    if (!LETTER.test(value)) return value.replace(/\d[\d.,]*\d/g, number);
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(value), core = m[2];
    let out = cache.get(core);
    if (out === undefined) {
      out = look(core, 0);
      // Arapça cümleyi soldan sağa düzende de doğru sırayla göster (noktalama ve sayılar).
      if (out !== core && lang === 'ar' && ARABIC.test(out)) out = '\u2067' + out + '\u2069';
      if (cache.size > 5000) cache.clear();
      cache.set(core, out);
    }
    return out === core ? value : m[1] + out + m[3];
  }

  /* Sayfadaki metinler */
  const ATTRS = ['aria-label', 'alt', 'title', 'placeholder', 'aria-description', 'aria-valuetext'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT']);
  const seenText = new WeakMap(), seenAttr = new WeakMap();

  function text(node) {
    const parent = node.parentNode;
    if (!parent || SKIP.has(parent.nodeName) || parent.closest?.('[translate="no"]')) return;
    const value = node.nodeValue;
    if (seenText.get(node) === value) return;
    const out = t(value);
    seenText.set(node, out);
    if (out !== value) node.nodeValue = out;
  }
  function attrs(el) {
    if (el.getAttribute('translate') === 'no') return;
    let seen = seenAttr.get(el);
    for (const name of ATTRS) {
      const value = el.getAttribute(name);
      if (!value || seen?.[name] === value) continue;
      const out = t(value);
      if (!seen) seenAttr.set(el, seen = {});
      seen[name] = out;
      if (out !== value) el.setAttribute(name, out);
    }
  }
  function scan(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
    attrs(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === 3) text(node);
      else if (!SKIP.has(node.nodeName)) attrs(node);
    }
  }

  if (lang !== 'tr') {
    document.documentElement.lang = lang;
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attrs(m.target);
        else m.addedNodes.forEach(scan);
      }
    }).observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS
    });
    document.addEventListener('DOMContentLoaded', () => scan(document.body));

    /* Tuvale çizilen metinler (oyuncu kartları, duyurular, harita adları) */
    for (const proto of [window.CanvasRenderingContext2D?.prototype, window.OffscreenCanvasRenderingContext2D?.prototype]) {
      if (!proto) continue;
      for (const name of ['fillText', 'strokeText', 'measureText']) {
        const original = proto[name];
        proto[name] = function (value, ...rest) { return original.call(this, t(value), ...rest); };
      }
    }
    document.write('<script src="lang/' + lang + '.js"><\/script>');
  }

  function set(code) {
    if (!LANGS[code]) return;
    try { localStorage.setItem(KEY, code); } catch {}
    firstRun = false;
    if (code === lang) return;
    window.SavrulStats?.track('language_set', { language: code });
    location.replace(location.pathname + location.search.replace(/([?&])lang=[a-z]{2}&?/, '$1').replace(/[?&]$/, '') + location.hash);
  }

  /* Ayarlar'daki dil düğmesi ve seçim penceresi */
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('langBtn'), dialog = document.getElementById('langPick');
    if (!button || !dialog) return;
    document.getElementById('langName').textContent = LANGS[lang];
    const list = document.getElementById('langList');
    for (const [code, name] of Object.entries(LANGS)) {
      const choice = document.createElement('button');
      choice.type = 'button'; choice.lang = code; choice.textContent = name;
      if (code === lang) { choice.className = 'big'; choice.setAttribute('aria-pressed', 'true'); }
      choice.addEventListener('click', () => { set(code); if (code === lang) dialog.close(); });
      list.append(choice);
    }
    button.addEventListener('click', () => { dialog.showModal(); list.querySelector('.big')?.focus(); });
    // İlk açılışta pencere nasıl kapanırsa kapansın gösterilen dil seçilmiş sayılır.
    dialog.addEventListener('close', () => { if (firstRun) set(lang); });
  });

  /* Dil dosyası CSS'teki yazıları (content) değiştirebilir */
  // Oyunun kendi stil dosyalarından sonra eklenir ki aynı seçicide sözlüğün yazısı kazansın.
  function css(rules) {
    const style = document.createElement('style'); style.textContent = rules;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => document.head.append(style));
    else document.head.append(style);
  }

  window.SavrulI18n = { get firstRun() { return firstRun; }, lang, locale, langs: LANGS, t, plain, add, set, css, missing };
})();

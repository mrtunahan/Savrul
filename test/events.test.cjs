'use strict';
// Etkinlikler ekranı: sekme bağları, görev yönlendirmesi, sayfalama ve çeviriler. Tarayıcı gerekmez.
const { test } = require('node:test'), assert = require('node:assert/strict'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const www = join(__dirname, '../www'), read = f => readFileSync(join(www, f), 'utf8');
const source = read('game.js'), html = read('index.html'), css = read('events.css');
const cut = (from, to) => { const a = source.indexOf(from); assert.ok(a >= 0, from); const b = source.indexOf(to, a); assert.ok(b > a, to); return source.slice(a, b); };

test('beş sekme kendi panosuna bağlıdır, takvim paneli tektir', () => {
  for (const k of ['daily', 'card', 'season', 'album', 'calendar']) {
    assert.match(html, new RegExp(`id="${k}Tab"[^>]*aria-controls="${k}Content"`), k);
    assert.match(html, new RegExp(`id="${k}Content"[^>]*aria-labelledby="${k}Tab"`), k);
  }
  for (const id of ['loginPanel', 'loginSub', 'loginBig', 'loginIcon', 'loginDays', 'loginGet', 'evBadge', 'events-title'])
    assert.equal(html.split(`id="${id}"`).length, 2, id);
});

test('Etkinlikler diğer menülerle aynı çerçeveyi, Geri tuşunu ve bakiye etiketini kullanır', () => {
  const at = html.indexOf('<section id="events"'), part = html.slice(at, html.indexOf('</section>', at));
  assert.match(part, /^<section id="events" class="ov scr clay-menu"/);
  for (const c of ['clay-stage', 'clay-head', 'clay-back', 'clay-wallet', 'clay-body evboard']) assert.ok(part.includes(`class="${c}"`), c);
  assert.match(cut('function evBadge(', '// Tablette'), /'hc-pill'[\s\S]*'clay-pill'/);
  // Oyunun geri kalanı gibi yalnız 700 ve 800 kalınlık.
  for (const [, w] of css.matchAll(/font(?:-weight)?: (\d{3})\b/g)) assert.match(w, /^[78]00$/);
});

test('görevin düğmesi görevi ilerletebilen maça götürür', () => {
  const calls = [], cfg = {};
  const { taskPlay, DAILY } = new Function('cfg', 'openBook', 'showOnline', 'saveCfg', 'show', '$',
    cut('const DAILY=[', 'const DAILY_N=') + cut('function taskPlay(', '// Görevin yanındaki') + ';return{taskPlay,DAILY}')(
    cfg, () => calls.push('camp'), () => calls.push('online'), () => {}, s => calls.push(s), id => ({ click: () => calls.push(id) }));
  const go = (k, c) => { Object.keys(cfg).forEach(x => delete cfg[x]); Object.assign(cfg, { mode: 'ai', diff: 1, time: 0 }, c); calls.length = 0; taskPlay(k).go(); return calls.join(); };
  for (const { k } of DAILY) assert.equal(go(k), { camp: 'camp', online: 'online', win_hard: 'custom', win_timed: 'custom' }[k] || 'quick', k);
  go('win_hard'); assert.equal(cfg.diff, 2);
  go('win_timed'); assert.equal(cfg.time, 120);
  assert.equal(go('win_hard', { diff: 2 }), 'quick');
  assert.equal(go('win_timed', { time: 240 }), 'quick'); assert.equal(cfg.time, 240, 'seçilmiş süre değişmez');
  // Kazanma görevleri aynı cihazda iki kişilik maçta sayılmaz.
  assert.equal(go('win', { mode: '2p' }), 'custom'); assert.equal(cfg.mode, 'ai');
  assert.equal(go('dj', { mode: '2p' }), 'quick'); assert.equal(cfg.mode, '2p');
});

test('sayfa okları başa ve sona sarar', () => {
  const turn = new Function(cut('const evTurn=', '\n') + ';return evTurn')();
  assert.deepEqual([turn(0, -1, 6), turn(5, 1, 6), turn(2, 1, 6), turn(0, 1, 1)], [5, 0, 3, 0]);
});

test('hediye alındıktan sonra yarının hediyesi gösterilir, yedinci günden sonra başa döner', () => {
  const body = cut('function loginUI(', '\n/* ----------');
  assert.match(body, /next=L\.can\?L\.day:\(L\.day\+1\)%7/);
  assert.match(body, /\$\('loginGet'\)\.hidden=!L\.can/);
});

test('etkinliklerin yeni metinleri dört dilde de vardır', () => {
  const say = ['Görevler', 'Arenalar', 'Kalan görev', 'Günlük görev', 'Tamamlananlar · 2/3', 'Diğer görevler · 0/3', 'Son görevi de bitir', '2 görev daha bitir', 'Bütün görevler tamam!',
    'İlk kademeye 54 puan kaldı', '12. kademeye 50 puan kaldı', '146 / 200 puan', '30 / 30 kademe', 'Al', '6 maç oynadın', '1 maç oynadın', '1 maç daha oyna', '3 maç daha oyna', '7. maçta +3 hamur kazan.',
    'Tüm hedefler tamam!', '3 / 15 kart', 'Bugün', 'Yarın', 'Yarın 2 hamur seni bekliyor', 'Yarın 50 HC + 3 hamur seni bekliyor', 'Hediyen alındı! +10 HC', 'Görev serisi: 12 gün', 'Önceki sayfa',
    ...Array.from({ length: 12 }, (_, m) => new Date(2026, m, 1).toLocaleDateString('tr-TR', { month: 'long' }) + ' sezonu')];
  for (const lang of ['en', 'fr', 'es', 'ar']) {
    const context = { location: { search: '?lang=' + lang, pathname: '/', hash: '' }, localStorage: { getItem: () => null, setItem() {} }, navigator: { languages: [] },
      document: { documentElement: {}, head: { append() {} }, createElement: () => ({}), readyState: 'loading', write() {}, addEventListener() {} }, MutationObserver: class { observe() {} } };
    context.window = context;
    runInNewContext(read('i18n.js'), context); runInNewContext(read(`lang/${lang}.js`), context);
    for (const s of say) {
      const out = context.SavrulI18n.plain(s);
      assert.notEqual(out, s, lang + ': ' + s);
      assert.doesNotMatch(out, /hamur(?! Coin)|sezonu|seni|görev/i, lang + ': ' + s + ' → ' + out);
    }
  }
});

test('Etkinlikler stilleri başka ekranlara taşmaz', () => {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("data:[^"]*"\)/g, 'url()');
  const outer = list => { let depth = 0, at = ['']; for (const ch of list) { depth += ch === '(' ? 1 : ch === ')' ? -1 : 0; if (ch === ',' && !depth) at.push(''); else at[at.length - 1] += ch; } return at.map(s => s.trim()).filter(Boolean); };
  // Ortak hamur değişkenleri, harita resmi ve hediye penceresiyle paylaşılan onay işareti dışında her kural ev-/takvim sınıflarına bağlıdır.
  for (const m of plain.matchAll(/([^{}]+)\{/g)) for (const sel of outer(m[1])) {
    if (sel.startsWith('@') || /^(from|to|\d+%)$/.test(sel)) continue;
    assert.match(sel, /^(#events|#calendar|#season|#card|#album|\.ev|\.clay-body\.evboard$|\.clay-stage$|#tutorialHud$)/, sel);
  }
});

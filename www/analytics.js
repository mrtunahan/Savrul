'use strict';

/* Oyun içi analitik: önemli anları tek yerden kaydeder.
   - Cihazda son 30 günün olay sayıları tutulur (SavrulStats.summary() ile görülür).
   - Bir analitik eklentisi kuruluysa (Firebase Analytics) olaylar ona da iletilir.
   - Uygulamada ve kendi sitemizde bu günlük SAYILAR, cihaz kimliği olmadan kendi sunucumuza gider ve orada
     günün toplamına eklenir (server/signal/stats.js). Ayarlar'daki "Anonim istatistik" ile kapatılır.
   Kişisel veri gönderilmez: isim, karakter adı, oda kodu, e-posta yok; yalnızca olay adı ve sayılar. */
window.SavrulStats = (() => {
  const key = 'savrul-stats-v1', keepDays = 30;
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const plugin = () => window.Capacitor?.Plugins?.FirebaseAnalytics || null;
  // Firebase olay adı kuralları: harf ile başlar, en çok 40 karakter, harf/rakam/alt çizgi.
  const cleanName = n => String(n).toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^[^a-z]+/, '').slice(0, 40);
  function cleanParams(params) {
    const out = {};
    for (const [k, v] of Object.entries(params || {}).slice(0, 20)) {
      const name = cleanName(k);
      if (!name) continue;
      if (typeof v === 'number' && Number.isFinite(v)) out[name] = Math.round(v * 100) / 100;
      else if (typeof v === 'boolean') out[name] = v ? 1 : 0;
      else if (typeof v === 'string') out[name] = v.slice(0, 100);
    }
    return out;
  }
  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || 'null');
      if (data && typeof data === 'object' && data.days && typeof data.days === 'object') return data;
    } catch {}
    return { first: '', days: {} };
  }
  // ISO anahtarları yerel takvim günleri. Yaz saati değişimleri 30 günlük pencereyi kaydırmaz.
  function prune(days, limit, now = new Date()) {
    const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - limit + 1);
    const first = dayKey(cutoff), today = dayKey(now);
    for (const k of Object.keys(days)) if (k < first || k > today) delete days[k];
  }
  function write(data) {
    prune(data.days, keepDays);
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  // İlk olay veya paylaşım gerçekleşmese bile açılışta temizle.
  const initial = read();
  if (Object.keys(initial.days).length) write(initial);
  let enabled = true;
  const SUB = { match_start: 'kind', match_end: 'kind', level_up: 'level', camp_clear: 'level', purchase: 'product' };
  function track(name, params = {}) {
    const event = cleanName(name);
    if (!event || !enabled) return;
    const p = cleanParams(params), data = read(), day = dayKey();
    data.first ||= day;
    const today = data.days[day] ||= {};
    today[event] = (today[event] || 0) + 1;
    // Huninin okunabilmesi için birkaç olay türüne göre de sayılır: match_start_online, level_up_3 …
    const part = p[SUB[event]], sub = typeof part === 'number' ? (part <= 20 ? part : 0) : part;
    if (sub) { const k = cleanName(event + '_' + sub); today[k] = (today[k] || 0) + 1; }
    if (event === 'match_end' && p.won) today.match_win = (today.match_win || 0) + 1;
    if (event === 'coins_earn' || event === 'coins_spend') today[event + '_sum'] = (today[event + '_sum'] || 0) + (p.amount || 0);
    write(data);
    const fa = plugin();
    if (fa) fa.logEvent({ name: event, params: p }).catch?.(() => {});
  }
  function setProperty(name, value) {
    const fa = plugin();
    if (fa && enabled) fa.setUserProperty({ key: cleanName(name), value: String(value).slice(0, 36) }).catch?.(() => {});
  }
  function setEnabled(on) {
    enabled = Boolean(on);
    const fa = plugin();
    if (fa) fa.setEnabled({ enabled }).catch?.(() => {});
  }
  /* cihazdaki özet: kaç gün oynandı, ilk açılıştan bu yana kaçıncı gün, olay toplamları */
  function summary() {
    const data = read(), totals = {};
    for (const day of Object.values(data.days)) for (const [k, n] of Object.entries(day)) totals[k] = (totals[k] || 0) + n;
    const since = data.first ? Math.round((new Date(dayKey()) - new Date(data.first)) / 864e5) : 0;
    return { first: data.first, activeDays: Object.keys(data.days).length, daysSinceFirst: since, totals };
  }
  /* ---------- kimliksiz günlük sayılar ---------- */
  const outKey = 'savrul-stats-out', LIVE = 'https://oyun.dolcefarniente.com.tr';
  const gap = (a, b) => Math.round((new Date(a) - new Date(b)) / 864e5);
  // Paylaşım kapalıyken de eski gönderim sayaçlarını temizle.
  try {
    const out = JSON.parse(localStorage.getItem(outKey));
    if (out) { prune(out, 4); localStorage.setItem(outKey, JSON.stringify(out)); }
  } catch {}
  let share = true, busy = false, sentAt = 0;
  try { share = (JSON.parse(localStorage.getItem('savrul-cfg')) || {}).stats !== 0; } catch {}
  function target() {
    let test = '';
    try { test = localStorage.getItem('savrul-net-server') || ''; } catch {}
    if (test) return test;
    return window.Capacitor?.isNativePlatform?.() || typeof location === 'object' && location.origin === LIVE ? LIVE : '';
  }
  // Bugünün ve son 3 günün henüz gönderilmemiş artışı. out: gün → {open, ev: gönderilen sayılar}.
  function pending(data, out, today = dayKey()) {
    return Object.keys(data.days).filter(d => gap(today, d) >= 0 && gap(today, d) <= 3).sort().map(day => {
      const old = out[day] || { ev: {} }, ev = {};
      for (const [k, n] of Object.entries(data.days[day]).slice(0, 60)) { const more = Math.round(n - (old.ev[k] || 0)); if (more > 0) ev[k] = more; }
      return { day, s: data.first ? Math.max(0, gap(day, data.first)) : 0, open: old.open ? 0 : 1, ev };
    }).filter(b => b.open || Object.keys(b.ev).length);
  }
  async function beat() {
    const base = target();
    if (!share || !enabled || !base || busy || Date.now() - sentAt < 20000) return;
    busy = true; sentAt = Date.now();
    try {
      let out = {};
      try { out = JSON.parse(localStorage.getItem(outKey)) || {}; } catch {}
      const today = dayKey();
      for (const b of pending(read(), out, today)) {
        const r = await fetch(base + '/api/rank/beat', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...b, pf: window.Capacitor?.getPlatform?.() || 'web', lg: window.SavrulI18n?.lang || 'tr' }) });
        // Eski sunucu (404) ya da yoğunluk: sayılar cihazda kalır, sonra yeniden denenir.
        if (!r.ok && r.status !== 400) break;
        const o = out[b.day] ||= { ev: {} };
        o.open = 1;
        for (const [k, n] of Object.entries(b.ev)) o.ev[k] = (o.ev[k] || 0) + n;
        prune(out, 4);
        localStorage.setItem(outKey, JSON.stringify(out));
      }
    } catch {} finally { busy = false; }
  }
  // Yeniden açılırsa kapalıyken birikenler gönderilmez: bugüne kadarki sayılar gönderilmiş sayılır.
  function setShare(on) {
    if (on && !share) {
      const out = {};
      for (const [day, ev] of Object.entries(read().days)) if (gap(dayKey(), day) <= 3) out[day] = { open: 1, ev };
      try { localStorage.setItem(outKey, JSON.stringify(out)); } catch {}
    }
    share = Boolean(on);
  }
  if (typeof document === 'object') {
    setTimeout(beat, 5000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) beat(); });
  }
  return { beat, pending, setShare, track, setProperty, setEnabled, summary, connected: () => Boolean(plugin()) };
})();

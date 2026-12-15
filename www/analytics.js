'use strict';

/* Oyun içi analitik: önemli anları tek yerden kaydeder.
   - Cihazda son 30 günün olay sayıları tutulur (SavrulStats.summary() ile görülür).
   - Bir analitik eklentisi kuruluysa (Firebase Analytics) olaylar ona da iletilir.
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
  function write(data) {
    const keys = Object.keys(data.days).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - keepDays))) delete data.days[k];
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  let enabled = true;
  function track(name, params = {}) {
    const event = cleanName(name);
    if (!event || !enabled) return;
    const p = cleanParams(params), data = read(), day = dayKey();
    data.first ||= day;
    const today = data.days[day] ||= {};
    today[event] = (today[event] || 0) + 1;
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
  return { track, setProperty, setEnabled, summary, connected: () => Boolean(plugin()) };
})();

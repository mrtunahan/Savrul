'use strict';
/* Savrul! kimliksiz günlük sayılar: kaç cihaz açtı, ertesi gün kaçı döndü, hangi ekrana kadar gelindi.
   Cihaz kimliği, isim ya da IP saklanmaz; gelen sayılar o günün toplamına eklenir, istek atılır.
   İstemci: www/analytics.js. Okuma yalnız sunucunun içinden: GET /admin/rank/ozet (ADMIN_TOKEN). */
const fs = require('fs');
const path = require('path');
const express = require('express');

const LIMITS = { perHour: 900, opensPerDay: 40, keys: 60, keysPerDay: 400, count: 5000, keepDays: 400, late: 3 };
const PLATFORMS = ['ios', 'android', 'web'], LANGS = ['tr', 'en', 'ar', 'fr', 'es'];
const DAY = 864e5, dayOf = ms => new Date(ms).toISOString().slice(0, 10), msOf = day => Date.parse(day + 'T00:00:00Z');
const add = (o, k, n) => { o[k] = (Object.hasOwn(o, k) ? o[k] : 0) + n; };

function createStats({ file, now = () => Date.now() } = {}) {
  let db = { v: 1, days: {} };
  if (file && fs.existsSync(file)) {
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!saved || typeof saved.days !== 'object') throw new Error('gün listesi yok');
      db = saved;
    } catch (e) { console.error('stats: kayıt okunamadı', e.message); fs.renameSync(file, file + '.bozuk-' + now()); }
  }
  let dirty = false, timer = null;
  function save() {
    if (!file || !dirty) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + '.tmp', JSON.stringify(db));
    fs.renameSync(file + '.tmp', file);
    dirty = false;
  }
  function touch() {
    dirty = true;
    if (file && !timer) timer = setTimeout(() => { timer = null; try { save(); } catch (e) { console.error('stats: kayıt yazılamadı', e.message); } }, 10000);
  }
  function flush() { if (timer) { clearTimeout(timer); timer = null; } save(); }

  // IP yalnız bellekte, hız sınırı için tutulur.
  const hits = new Map();
  function allow(key, n, ms) {
    const t = now(), h = hits.get(key);
    if (!h || t - h.t > ms) { if (hits.size > 20000) hits.clear(); hits.set(key, { t, n: 1 }); return true; }
    return ++h.n <= n;
  }

  const api = express.Router();
  api.post('/beat', express.json({ limit: '4kb' }), (req, res) => {
    const b = req.body || {}, today = dayOf(now());
    if (!allow('h' + req.ip, LIMITS.perHour, 3600e3)) return res.status(429).json({ error: 'slow' });
    const day = typeof b.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(b.day) ? b.day : '', ago = (msOf(today) - msOf(day)) / DAY;
    // Saat dilimi farkı için yarın da kabul edilir.
    if (!(ago >= -1 && ago <= LIMITS.late) || !b.ev || typeof b.ev !== 'object' || Array.isArray(b.ev)) return res.status(400).json({ error: 'bad' });
    const d = db.days[day] || (db.days[day] = { n: 0, s: {}, pf: {}, lg: {}, ev: {} });
    if (b.open === 1 && allow('o' + day + req.ip, LIMITS.opensPerDay, DAY)) {
      const s = Number.isInteger(b.s) && b.s >= 0 ? Math.min(b.s, 31) : 31;
      d.n++; add(d.s, s, 1);
      add(d.pf, PLATFORMS.includes(b.pf) ? b.pf : 'web', 1);
      add(d.lg, LANGS.includes(b.lg) ? b.lg : 'en', 1);
    }
    for (const [k, n] of Object.entries(b.ev).slice(0, LIMITS.keys)) {
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(k) || !Number.isInteger(n) || n < 1) continue;
      if (!Object.hasOwn(d.ev, k) && Object.keys(d.ev).length >= LIMITS.keysPerDay) continue;
      add(d.ev, k, Math.min(n, LIMITS.count));
    }
    for (const old of Object.keys(db.days).sort().slice(0, -LIMITS.keepDays)) delete db.days[old];
    touch();
    res.set('Cache-Control', 'no-store').json({ ok: true });
  });

  // Son günlerin tablosu. D1/D7: o gün ilk kez açanların kaçı 1/7 gün sonra yeniden açtı.
  function report(count = 14) {
    const days = Object.keys(db.days).sort().slice(-count), today = dayOf(now());
    const rows = days.map(day => {
      const d = db.days[day], ev = d.ev, fresh = d.s[0] || 0;
      const back = k => { const t = dayOf(msOf(day) + k * DAY); return !fresh || t >= today ? '-' : '%' + Math.round(100 * (db.days[t]?.s[k] || 0) / fresh); };
      const gifts = ev.first_gift_prompt || 0;
      const tutorial = gifts ? '%' + Math.round(100 * (ev.first_tutorial_open || 0) / gifts) : '-';
      return [day, d.n, fresh, back(1), back(7), ev.tutorial_complete || 0, ev.match_start || 0, ev.match_start_online || 0, ev.online_bots || 0, ev.match_start_league || 0, ev.ad_reward || 0, ev.purchase || 0, gifts, tutorial];
    });
    const head = ['Gün', 'Açan', 'Yeni', 'D1', 'D7', 'Eğitim', 'Maç', 'Online', 'Botlu', 'Lig', 'Reklam', 'Satış', 'İlk hediye', 'Eğitime geçiş'];
    const width = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length)));
    const line = r => r.map((c, i) => i ? String(c).padStart(width[i]) : String(c).padEnd(width[i])).join('  ');
    const sum = key => { const o = {}; for (const day of days) for (const [k, n] of Object.entries(db.days[day][key])) add(o, k, n); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const list = (title, items) => title + ': ' + (items.map(([k, n]) => k + ' ' + n).join(', ') || '-');
    return [line(head), ...rows.map(line), '', list('Platform', sum('pf')), list('Dil', sum('lg')), list('Olaylar', sum('ev'))].join('\n') + '\n';
  }
  return { api, report, flush, _db: () => db, LIMITS };
}
module.exports = { createStats };

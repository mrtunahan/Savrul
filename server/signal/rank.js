'use strict';
/* Savrul! sıralaması: zorluk başına (kolay/orta/zor) en çok savuran, haftalık ve tüm zamanlar.
   Hesap yok: her cihaz bir kimlik (id) ve gizli anahtar (key) alır, profil adıyla görünür.
   Hile koruması:
   - Maç başlarken sunucu bir bilet verir; skor yalnız bu biletle ve bir kez gönderilir.
   - Sunucunun ölçtüğü maç süresine, rakip sayısına ve can sayısına göre imkânsız skorlar reddedilir.
   - Cihaz ve IP başına istek sınırı vardır.
   Apple (kullanıcı içeriği): isim filtresi, şikâyet, yöneticinin isim gizlemesi/kaldırması.
   Veriler tek bir JSON dosyasında tutulur (küçük oyun için yeterli, yedeklemesi kolay). */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
// İsim filtresi oyunla ortak dosyadır (www/name-filter.js); sunucuya kurulurken yanına kopyalanır.
const nameFilter = (() => { try { return require('./name-filter.js'); } catch (e) { return require('../../www/name-filter.js'); } })();

const LIMITS = {
  minSecs: 8,          // bundan kısa maç sayılmaz
  koEvery: 2,          // en hızlı ihtimalle 2 saniyede bir KO
  koBase: 2,           // bomba gibi çoklu KO payı
  ticketTtl: 45 * 60,  // bilet ömrü (sn)
  startsPerHour: 40,   // cihaz başına maç bileti
  helloPerHour: 20,    // IP başına yeni kimlik
  reqPerMin: 120,      // IP başına toplam istek
  reportsPerDay: 20,   // cihaz başına şikâyet
  autoHide: 3,         // bu kadar farklı kişi şikâyet edince isim incelemeye kadar gizlenir
  top: 50
};
const DIFFS = [0, 1, 2];
const TZ = 3 * 3600e3; // Türkiye saati (UTC+3, yaz saati yok): hafta pazartesi 00:00'da yenilenir

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const rid = n => crypto.randomBytes(n).toString('base64url');
const int = (v, lo, hi) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };

function weekStart(now = Date.now()) {
  const d = new Date(now + TZ), day = (d.getUTCDay() + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day) - TZ;
}
const weekKey = now => new Date(weekStart(now) + TZ).toISOString().slice(0, 10);

function createRank({ file, now = () => Date.now(), adminToken = '' } = {}) {
  let db = { v: 1, players: {}, all: { 0: {}, 1: {}, 2: {} }, weeks: {}, reports: [] };
  if (file && fs.existsSync(file)) {
    try { db = Object.assign(db, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) { console.error('rank: kayıt okunamadı', e.message); }
  }
  const tickets = new Map();
  const buckets = new Map();
  let dirty = false, timer = null, sorted = new Map();

  function save() {
    if (!file || !dirty) return;
    dirty = false;
    const tmp = file + '.tmp';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, file);
  }
  function touch() {
    dirty = true; sorted.clear();
    if (file && !timer) timer = setTimeout(() => { timer = null; try { save(); } catch (e) { console.error('rank: kayıt yazılamadı', e.message); } }, 3000);
  }
  function flush() { if (timer) { clearTimeout(timer); timer = null; } save(); }

  // Basit sayaç: anahtar başına pencere içinde en çok n istek.
  function allow(key, n, windowMs) {
    const t = now(), b = buckets.get(key);
    if (!b || t - b.t > windowMs) { buckets.set(key, { t, n: 1 }); return true; }
    if (b.n >= n) return false;
    b.n++; return true;
  }
  const sweep = setInterval(() => {
    const t = now();
    for (const [k, b] of buckets) if (t - b.t > 864e5) buckets.delete(k);
    for (const [k, v] of tickets) if (t - v.t0 > LIMITS.ticketTtl * 1000) tickets.delete(k);
  }, 600e3);
  sweep.unref?.();

  function week() {
    const k = weekKey(now());
    if (!db.weeks[k]) {
      db.weeks[k] = { 0: {}, 1: {}, 2: {} };
      for (const old of Object.keys(db.weeks).sort().slice(0, -2)) delete db.weeks[old]; // bu ve geçen hafta kalır
      touch();
    }
    return db.weeks[k];
  }
  const shown = (id, p) => p.hidden || !p.name ? nameFilter.fallback(id) : p.name;
  function auth(body) {
    const id = typeof body.id === 'string' ? body.id : '', p = db.players[id];
    if (!p || typeof body.key !== 'string' || sha(body.key) !== p.k) return null;
    return p;
  }

  function board(diff, period) {
    const key = period + diff + (period === 'week' ? weekKey(now()) : '');
    let list = sorted.get(key);
    if (!list) {
      const src = period === 'week' ? week()[diff] : db.all[diff];
      list = Object.entries(src).filter(([id, s]) => s > 0 && db.players[id] && !db.players[id].banned)
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      sorted.set(key, list);
    }
    return list;
  }
  function place(diff, period, id) {
    const list = board(diff, period), i = list.findIndex(e => e[0] === id);
    return i < 0 ? null : { rank: i + 1, score: list[i][1] };
  }

  const api = express.Router();
  api.use(express.json({ limit: '2kb' }));
  api.use((req, res, next) => {
    if (!allow('ip:' + req.ip, LIMITS.reqPerMin, 60e3)) return res.status(429).json({ error: 'slow' });
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Yeni cihaz kimliği.
  api.post('/hello', (req, res) => {
    if (!allow('hello:' + req.ip, LIMITS.helloPerHour, 3600e3)) return res.status(429).json({ error: 'slow' });
    let id;
    do id = rid(9); while (db.players[id]);
    const key = rid(24);
    db.players[id] = { k: sha(key), name: '', t: now() };
    touch();
    res.json({ id, key });
  });

  // Maç bileti: maç başlarken alınır.
  api.post('/start', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    if (p.banned) return res.status(403).json({ error: 'banned' });
    const diff = int(b.diff, 0, 2), foes = int(b.foes, 1, 4), lives = int(b.lives, 1, 99);
    if (diff === null || foes === null || lives === null) return res.status(400).json({ error: 'bad' });
    if (!allow('start:' + b.id, LIMITS.startsPerHour, 3600e3)) return res.status(429).json({ error: 'slow' });
    for (const [k, v] of tickets) if (v.id === b.id) tickets.delete(k); // cihaz başına tek açık bilet
    const ticket = rid(18);
    tickets.set(ticket, { id: b.id, diff, foes, lives, t0: now() });
    res.json({ ticket });
  });

  // Skor: bilet bir kez kullanılır.
  api.post('/finish', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    const tk = tickets.get(b.ticket);
    if (!tk || tk.id !== b.id) return res.status(400).json({ error: 'ticket' });
    tickets.delete(b.ticket);
    const ko = int(b.ko, 0, 999), secs = (now() - tk.t0) / 1000;
    if (ko === null) return res.status(400).json({ error: 'bad' });
    if (secs > LIMITS.ticketTtl) return res.status(400).json({ error: 'ticket' });
    if (secs < LIMITS.minSecs) return res.status(400).json({ error: 'short' });
    const byLives = tk.lives >= 99 ? Infinity : tk.foes * tk.lives;
    const byTime = Math.floor(LIMITS.koBase + secs / LIMITS.koEvery);
    if (ko > Math.min(byLives, byTime)) return res.status(400).json({ error: 'impossible' });
    if (typeof b.name === 'string') {
      const clean = nameFilter.clean(b.name);
      if (clean !== p.name) { p.name = clean; if (!p.reviewed) { p.hidden = false; p.rep = []; } touch(); }
    }
    if (ko > 0 && !p.banned) {
      const w = week();
      w[tk.diff][b.id] = (w[tk.diff][b.id] || 0) + ko;
      db.all[tk.diff][b.id] = (db.all[tk.diff][b.id] || 0) + ko;
      touch();
    }
    res.json({ ok: true, diff: tk.diff, week: place(tk.diff, 'week', b.id), all: place(tk.diff, 'all', b.id) });
  });

  // Liste: ?diff=0|1|2&period=week|all&id=...
  api.get('/top', (req, res) => {
    const diff = int(req.query.diff, 0, 2), period = req.query.period === 'all' ? 'all' : 'week';
    if (diff === null) return res.status(400).json({ error: 'bad' });
    const list = board(diff, period), id = typeof req.query.id === 'string' ? req.query.id : '';
    const rows = list.slice(0, LIMITS.top).map(([pid, s], i) => ({ r: i + 1, n: shown(pid, db.players[pid]), s, p: pid.slice(0, 6), me: pid === id || undefined }));
    res.json({ diff, period, rows, me: id ? place(diff, period, id) : null, total: list.length,
      resetIn: period === 'week' ? Math.max(0, Math.round((weekStart(now()) + 7 * 864e5 - now()) / 1000)) : null });
  });

  // Şikâyet: satırdaki kısa kimlikle (p) gelir.
  api.post('/report', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    if (!allow('report:' + b.id, LIMITS.reportsPerDay, 864e5)) return res.status(429).json({ error: 'slow' });
    const short = typeof b.p === 'string' ? b.p.slice(0, 6) : '';
    const target = Object.keys(db.players).find(k => k.slice(0, 6) === short);
    if (!target || target === b.id) return res.status(400).json({ error: 'bad' });
    const t = db.players[target];
    t.rep = t.rep || [];
    if (!t.rep.includes(b.id)) {
      t.rep.push(b.id);
      db.reports.push({ t: now(), by: b.id, id: target, name: t.name });
      if (db.reports.length > 2000) db.reports.splice(0, db.reports.length - 2000);
      if (t.rep.length >= LIMITS.autoHide && !t.reviewed) t.hidden = true;
      touch();
    }
    res.json({ ok: true });
  });

  // Oyuncu sıralamadan çıkmak isterse: tüm kaydı silinir.
  api.post('/forget', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    removePlayer(b.id);
    res.json({ ok: true });
  });

  function removePlayer(id) {
    delete db.players[id];
    for (const d of DIFFS) { delete db.all[d][id]; for (const w of Object.values(db.weeks)) delete w[d][id]; }
    for (const [k, v] of tickets) if (v.id === id) tickets.delete(k);
    touch();
  }

  // Yönetici: yalnız sunucunun içinden (nginx bu yolu dışarı açmaz) ve ADMIN_TOKEN ile.
  const admin = express.Router();
  admin.use(express.json({ limit: '2kb' }));
  admin.use((req, res, next) => {
    const local = /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '') && !req.headers['x-forwarded-for'];
    if (!local || !adminToken || req.headers['x-admin-token'] !== adminToken) return res.status(404).end();
    next();
  });
  const find = q => {
    q = String(q || '');
    if (db.players[q]) return q;
    return Object.keys(db.players).find(k => k.slice(0, 6) === q) || Object.keys(db.players).find(k => db.players[k].name === q) || null;
  };
  admin.get('/reports', (req, res) => {
    const byId = new Map();
    for (const r of db.reports) { const e = byId.get(r.id) || { id: r.id, p: r.id.slice(0, 6), count: 0, last: 0 }; e.count++; e.last = Math.max(e.last, r.t); byId.set(r.id, e); }
    res.json([...byId.values()].filter(e => db.players[e.id]).map(e => ({ ...e, name: db.players[e.id].name, hidden: !!db.players[e.id].hidden, reviewed: !!db.players[e.id].reviewed, last: new Date(e.last).toISOString() }))
      .sort((a, b) => b.count - a.count));
  });
  admin.post('/hide', (req, res) => { const id = find(req.body?.who); if (!id) return res.status(404).json({ error: 'yok' }); Object.assign(db.players[id], { hidden: true, reviewed: true }); touch(); res.json({ ok: true, id }); });
  admin.post('/unhide', (req, res) => { const id = find(req.body?.who); if (!id) return res.status(404).json({ error: 'yok' }); Object.assign(db.players[id], { hidden: false, reviewed: true, rep: [] }); touch(); res.json({ ok: true, id }); });
  admin.post('/ban', (req, res) => { const id = find(req.body?.who); if (!id) return res.status(404).json({ error: 'yok' }); const p = db.players[id]; removePlayer(id); db.players[id] = { k: p.k, name: '', t: p.t, banned: true, hidden: true, reviewed: true }; touch(); res.json({ ok: true, id }); });
  admin.post('/remove', (req, res) => { const id = find(req.body?.who); if (!id) return res.status(404).json({ error: 'yok' }); removePlayer(id); res.json({ ok: true, id }); });

  return { api, admin, flush, weekKey, _db: () => db, _tickets: tickets, LIMITS };
}

module.exports = { createRank, weekStart, weekKey };

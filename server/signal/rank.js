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
const { accounts, accountSession } = require('./auth.js');
// İsim filtresi oyunla ortak dosyadır (www/name-filter.js); sunucuya kurulurken yanına kopyalanır.
const nameFilter = (() => { try { return require('./name-filter.js'); } catch (e) { return require('../../www/name-filter.js'); } })();
// Hamur Ligi kuralları da oyunla ortaktır (www/league-rules.js).
const rules = (() => { try { return require('./league-rules.js'); } catch (e) { return require('../../www/league-rules.js'); } })();

const LIMITS = {
  minSecs: 8,          // bundan kısa maç sayılmaz
  koEvery: 2,          // en hızlı ihtimalle 2 saniyede bir KO
  koBase: 2,           // bomba gibi çoklu KO payı
  ticketTtl: 45 * 60,  // bilet ömrü (sn)
  startsPerHour: 40,   // cihaz başına maç bileti
  namesPerHour: 20,    // cihaz başına isim değişikliği
  // Mobil operatörler yüzlerce oyuncuyu tek IP'den çıkarır: IP sınırları kalabalığa göre, cihaz sınırları tek kişiye göre.
  helloPerHour: 150,   // IP başına yeni kimlik
  reqPerMin: 900,      // IP başına toplam istek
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

function createRank({ file, now = () => Date.now(), adminToken = '', provider } = {}) {
  let db = { v: 1, players: {}, all: { 0: {}, 1: {}, 2: {} }, weeks: {}, reports: [] };
  // Kayıt bozuksa üzerine boş liste yazılmaz: bozuk dosya kenara alınır, bir önceki günün yedeği açılır.
  const bak = file && file + '.bak';
  if (file) for (const f of [file, bak]) {
    if (!fs.existsSync(f)) continue;
    try {
      const saved = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (!saved || typeof saved.players !== 'object') throw new Error('oyuncu listesi yok');
      // Günlük yedekteki biletler o tarihten sonra kullanılmış olabilir.
      if (f === bak) {
        delete saved.active;
        // Çıkış yapılan bir cihaz yedekten geri yüklenince oturum açmış sayılmasın.
        for (const player of Object.values(saved.players)) if (player.account) player.account.sessions = [];
      }
      db = Object.assign(db, saved); break;
    } catch (e) {
      console.error('rank: kayıt okunamadı', f, e.message);
      fs.renameSync(f, f + '.bozuk-' + now());
    }
  }
  db.league = db.league || { season: null, p: {}, prev: {} };
  // Oyuncu puanı ve tüketilen bilet aynı anlık kayda ait olmalı.
  const valid = item => item && db.players[item.id] && Number.isFinite(item.t0) &&
    item.t0 <= now() && now() - item.t0 <= LIMITS.ticketTtl * 1000;
  const recover = list => new Map(Array.isArray(list) ? list.filter(pair =>
    Array.isArray(pair) && typeof pair[0] === 'string' && valid(pair[1])) : []);
  const tickets = recover(db.active?.rank);
  const ltickets = recover(db.active?.league);
  delete db.active;
  const buckets = new Map();
  let dirty = false, timer = null, sorted = new Map();

  function save(refreshBackup = false) {
    if (!file || !dirty) return;
    const start = performance.now();
    const tmp = file + '.tmp';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const active = { rank: [...tickets], league: [...ltickets] };
    fs.writeFileSync(tmp, JSON.stringify({ ...db, active }));
    // Hesap silindiğinde veya misafir anahtarı iptal edildiğinde yedek de güncel olmalı.
    if (refreshBackup) {
      fs.copyFileSync(tmp, bak + '.tmp');
      fs.renameSync(bak + '.tmp', bak);
    } else if (fs.existsSync(file) && (!fs.existsSync(bak) || now() - fs.statSync(bak).mtimeMs > 864e5)) {
      fs.copyFileSync(file, bak); fs.utimesSync(bak, now() / 1000, now() / 1000);
    }
    fs.renameSync(tmp, file);
    const ms = Math.round(performance.now() - start);
    if (ms >= 100) console.warn('rank: yavaş kayıt', ms, 'ms');
    dirty = false; // yazılamazsa (disk dolu) işaret kalır, sonraki denemede yine yazılır
  }
  function touch() {
    dirty = true; sorted.clear();
    if (file && !timer) timer = setTimeout(() => { timer = null; try { save(); } catch (e) { console.error('rank: kayıt yazılamadı', e.message); } }, 3000);
  }
  function flush(refreshBackup = false) { if (timer) { clearTimeout(timer); timer = null; } save(refreshBackup); }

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
    for (const [k, v] of ltickets) if (t - v.t0 > LIMITS.ticketTtl * 1000) ltickets.delete(k);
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
  function rename(p, name) {
    const clean = nameFilter.clean(name);
    if (clean !== p.name) { p.name = clean; if (!p.reviewed) { p.hidden = false; p.rep = []; } touch(); }
  }
  function auth(body) {
    const id = typeof body.id === 'string' ? body.id : '', p = db.players[id];
    if (!p || typeof body.key !== 'string' || !body.key) return null;
    if (p.account) return accountSession(p, body.key, now()) ? p : null;
    return sha(body.key) === p.k ? p : null;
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

  // Oyuncunun skoru olan bütün listeler: açık listede yoksa oyun nerede olduğunu söyleyebilsin.
  const mine = id => ['week', 'all'].flatMap(period => DIFFS.map(diff => ({ period, diff, ...place(diff, period, id) }))).filter(e => e.rank);

  const api = express.Router();

  api.use((req, res, next) => {
    if (!allow('ip:' + req.ip, LIMITS.reqPerMin, 60e3)) return res.status(429).json({ error: 'slow' });
    const start = performance.now();
    res.once('finish', () => {
      const ms = Math.round(performance.now() - start);
      if (ms >= 250) console.warn('rank: yavaş yanıt', req.route?.path || '-', res.statusCode, ms, 'ms');
    });
    res.set('Cache-Control', 'no-store');
    next();
  });

  function createPlayer() {
    let id;
    do id = rid(9); while (db.players[id]);
    db.players[id] = { name: '', t: now() };
    return id;
  }
  const login = accounts({ db, now, allow, auth, removePlayer, createPlayer, rename, touch, flush, provider });
  api.use('/auth', express.json({ limit: '12kb' }), login.api);
  api.use(express.json({ limit: '2kb' }));

  // Yeni cihaz kimliği.
  api.post('/hello', (req, res) => {
    if (!allow('hello:' + req.ip, LIMITS.helloPerHour, 3600e3)) return res.status(429).json({ error: 'slow' });
    const id = createPlayer(), key = rid(24);
    db.players[id].k = sha(key);
    touch();
    res.json({ id, key });
  });

  // İsim değişikliği: maç beklemeden listelere yansır.
  api.post('/name', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    if (p.banned) return res.status(403).json({ error: 'banned' });
    if (typeof b.name !== 'string') return res.status(400).json({ error: 'bad' });
    if (!allow('name:' + b.id, LIMITS.namesPerHour, 3600e3)) return res.status(429).json({ error: 'slow' });
    rename(p, b.name);
    res.json({ ok: true, name: shown(b.id, p) });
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
    touch();
    res.json({ ticket });
  });

  // Skor: bilet bir kez kullanılır.
  api.post('/finish', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    const tk = tickets.get(b.ticket);
    if (!tk || tk.id !== b.id) return res.status(400).json({ error: 'ticket' });
    tickets.delete(b.ticket);
    touch();
    const ko = int(b.ko, 0, 999), secs = (now() - tk.t0) / 1000;
    if (ko === null) return res.status(400).json({ error: 'bad' });
    if (secs > LIMITS.ticketTtl) return res.status(400).json({ error: 'ticket' });
    if (secs < LIMITS.minSecs) return res.status(400).json({ error: 'short' });
    const byLives = tk.lives >= 99 ? Infinity : tk.foes * tk.lives;
    const byTime = Math.floor(LIMITS.koBase + secs / LIMITS.koEvery);
    if (ko > Math.min(byLives, byTime)) return res.status(400).json({ error: 'impossible' });
    if (typeof b.name === 'string') rename(p, b.name);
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
    res.json({ diff, period, rows, me: id ? place(diff, period, id) : null, total: list.length, mine: id ? mine(id) : undefined,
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
    if (p.account) return res.status(403).json({ error: 'reauth' });
    removePlayer(b.id);
    res.json({ ok: true });
  });

  function removePlayer(id, { ban = false, persist = false } = {}) {
    // Silmeyi diske yazamazsak yalnız bu oyuncuyu etkileyen değişiklikleri geri al.
    const undo = [];
    function replace(obj, key, value) {
      const old = obj[key];
      if (old === value) return;
      if (persist) undo.push(() => { obj[key] = old; });
      if (value === undefined) delete obj[key];
      else obj[key] = value;
    }
    if (!ban) login.forget(db.players[id]);
    replace(db, 'reports', db.reports.filter(r => r.id !== id && r.by !== id));
    for (const p of Object.values(db.players)) if (p.rep?.includes(id)) replace(p, 'rep', p.rep.filter(by => by !== id));
    replace(db.players, id);
    replace(db.league.p, id);
    replace(db.league.prev, id);
    for (const d of DIFFS) {
      replace(db.all[d], id);
      for (const w of Object.values(db.weeks)) replace(w[d], id);
    }
    for (const list of [tickets, ltickets]) for (const [k, v] of list) if (v.id === id) {
      if (persist) undo.push(() => list.set(k, v));
      list.delete(k);
    }
    touch();
    if (persist) try { flush(true); } catch (e) {
      for (const restore of undo) restore();
      throw e;
    }
  }

  /* ---------- Hamur Ligi: botlara karşı dereceli, aylık sezon ---------- */
  // Sezon değişince: herkes 2 kademe düşer, geçen sezonun sonucu ödül için saklanır,
  // en iyi puana dönene kadar galibiyetler %10 hızlanır.
  function league() {
    const L = db.league, k = rules.seasonKey(now());
    if (L.season !== k) {
      if (L.season) {
        const prev = {}, next = {};
        for (const [id, s] of Object.entries(L.p)) {
          if (s.games > 0) prev[id] = { season: L.season, lp: s.lp, peak: s.peak };
          if (s.games > 0 || s.lp > 0) next[id] = { lp: rules.resetLp(s.lp), peak: 0, games: 0, wins: 0, boostTo: rules.boostTarget(Math.max(s.peak || 0, s.lp)) };
        }
        L.prev = prev; L.p = next;
      }
      L.season = k; touch();
    }
    return L;
  }
  const lrec = id => league().p[id] || (league().p[id] = { lp: 0, peak: 0, games: 0, wins: 0, boostTo: 0 });
  function lboard() {
    const key = 'league' + league().season;
    let list = sorted.get(key);
    if (!list) {
      list = Object.entries(league().p).filter(([id, s]) => s.games > 0 && db.players[id] && !db.players[id].banned)
        .sort((a, b) => b[1].lp - a[1].lp || (a[0] < b[0] ? -1 : 1)).map(([id, s]) => [id, s.lp]);
      sorted.set(key, list);
    }
    return list;
  }
  function lplace(id) { const list = lboard(), i = list.findIndex(e => e[0] === id); return i < 0 ? null : { rank: i + 1, lp: list[i][1] }; }
  // Sonucu uygula; maç sayılır.
  function lapply(id, bo, w, l) {
    const s = lrec(id), before = s.lp, boosted = w > l && s.lp < (s.boostTo || 0);
    const d = rules.delta({ lp: s.lp, bo, w, l, boostTo: s.boostTo || 0 });
    s.lp = Math.max(0, s.lp + d); s.peak = Math.max(s.peak || 0, s.lp); s.games++; if (w > l) s.wins++;
    touch();
    return { before, after: s.lp, delta: d, boosted };
  }
  function lstate(id) {
    const L = league(), s = L.p[id] || { lp: 0, peak: 0, games: 0, wins: 0, boostTo: 0 }, pv = L.prev[id];
    return { season: L.season, end: rules.seasonEnd(now()), lp: s.lp, peak: s.peak, games: s.games, wins: s.wins, boostTo: s.boostTo || 0,
      fmt: rules.format(s.lp), place: lplace(id), prev: pv && !pv.claimed ? { season: pv.season, lp: pv.lp, coins: rules.reward(pv.lp) } : null };
  }

  api.post('/league/me', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    res.json(lstate(b.id));
  });

  api.post('/league/start', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    if (p.banned) return res.status(403).json({ error: 'banned' });
    if (!allow('lstart:' + b.id, LIMITS.startsPerHour, 3600e3)) return res.status(429).json({ error: 'slow' });
    // Bitmemiş bilet kalmışsa (oyuncu maçı yarıda bıraktı) yenilgi sayılır.
    let abandoned = null;
    for (const [k, v] of ltickets) if (v.id === b.id) {
      ltickets.delete(k);
      if (valid(v) && (now() - v.t0) / 1000 >= 20) abandoned = lapply(b.id, v.bo, 0, rules.need(v.bo));
    }
    const s = lrec(b.id), fmt = rules.format(s.lp), ticket = rid(18);
    ltickets.set(ticket, { id: b.id, bo: fmt.bo, t0: now() });
    touch();
    res.json({ ticket, fmt, lp: s.lp, boostTo: s.boostTo || 0, abandoned });
  });

  api.post('/league/finish', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    const tk = ltickets.get(b.ticket);
    if (!tk || tk.id !== b.id) return res.status(400).json({ error: 'ticket' });
    const w = int(b.w, 0, 2), l = int(b.l, 0, 2), forfeit = b.forfeit === true, secs = (now() - tk.t0) / 1000;
    if (w === null || l === null || !rules.validResult(tk.bo, w, l)) return res.status(400).json({ error: 'bad' });
    if (forfeit && w > l) return res.status(400).json({ error: 'bad' });
    if (!forfeit && secs < LIMITS.minSecs * (w + l)) return res.status(400).json({ error: 'short' });
    ltickets.delete(b.ticket);
    touch();
    if (secs > LIMITS.ticketTtl) return res.status(400).json({ error: 'ticket' });
    if (typeof b.name === 'string') rename(p, b.name);
    const r = p.banned ? { before: 0, after: 0, delta: 0, boosted: false } : lapply(b.id, tk.bo, w, l);
    res.json({ ok: true, ...r, place: lplace(b.id), fmt: rules.format(r.after) });
  });

  api.post('/league/claim', (req, res) => {
    const b = req.body || {}, p = auth(b);
    if (!p) return res.status(401).json({ error: 'auth' });
    const L = league(), pv = L.prev[b.id];
    // Eski istemci tek kullanımlık cevabı bekler. Yeni istemci aynı istek
    // kimliğiyle, aynı sezon içinde yanıtı kaybolan makbuzu geri alabilir.
    const keyed = b.requestId !== undefined;
    if (keyed && (typeof b.requestId !== 'string' || !/^[a-f0-9]{32}$/.test(b.requestId) ||
        typeof b.season !== 'string')) return res.status(400).json({ error: 'bad' });
    if (!pv || (keyed && b.season !== pv.season)) return res.json({ coins: 0, claimed: false, expired: true });
    if (pv.claimed && (!keyed || pv.claimed !== b.requestId)) return res.json({ coins: 0, claimed: true });
    if (!pv.claimed) {
      pv.claimed = keyed ? b.requestId : true;
      pv.coins = rules.reward(pv.lp);
      touch();
    }
    try { flush(); } catch (e) {
      console.error('rank: makbuz yazılamadı', e.message);
      return res.status(503).json({ error: 'storage' });
    }
    res.json({ coins: pv.coins, season: pv.season, lp: pv.lp });
  });

  api.get('/league/top', (req, res) => {
    const list = lboard(), id = typeof req.query.id === 'string' ? req.query.id : '';
    const rows = list.slice(0, LIMITS.top).map(([pid, lp], i) => ({ r: i + 1, n: shown(pid, db.players[pid]), lp, p: pid.slice(0, 6), me: pid === id || undefined }));
    res.json({ season: league().season, end: rules.seasonEnd(now()), rows, me: id ? lplace(id) : null, total: list.length });
  });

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
  admin.post('/ban', (req, res) => { const id = find(req.body?.who); if (!id) return res.status(404).json({ error: 'yok' }); const p = db.players[id]; removePlayer(id, { ban: true }); db.players[id] = { k: p.k, account: p.account, name: '', t: p.t, banned: true, hidden: true, reviewed: true }; touch(); res.json({ ok: true, id }); });
  admin.post('/remove', (req, res) => { const id = find(req.body?.who); if (!id) return res.status(404).json({ error: 'yok' }); removePlayer(id); res.json({ ok: true, id }); });

  return { api, admin, flush, weekKey, _db: () => db, _tickets: tickets, _ltickets: ltickets, LIMITS };
}

module.exports = { createRank, weekStart, weekKey };

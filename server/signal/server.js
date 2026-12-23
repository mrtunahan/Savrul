'use strict';
/* Savrul! çevrimiçi oda sunucusu (Docker yok, systemd ile çalışır).
   - /peerjs        PeerJS sinyal sunucusu (oyuncular birbirini burada bulur; oyun verisi buradan geçmez).
   - /peerjs/ice    WebRTC bağlantı listesi: STUN + kısa süreli TURN şifresi (coturn "use-auth-secret").
   - /api/rank/beat Kimliksiz günlük sayılar (stats.js).
   - /api/rank      Sıralama (rank.js). /admin/rank yalnız sunucunun içinden, ADMIN_TOKEN ile.
   Ayarlar ortam değişkenlerinden okunur (/etc/savrul-signal.env):
     PORT=9100  HOST=127.0.0.1  TURN_SECRET=...  TURN_HOST=oyun.dolcefarniente.com.tr  TURN_TTL=43200
     RANK_FILE=/var/lib/savrul-signal/rank.json  ADMIN_TOKEN=... */
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const { ExpressPeerServer } = require('peer');
const { createRank } = require('./rank.js');
const { createStats } = require('./stats.js');

const PORT = +process.env.PORT || 9100;
const HOST = process.env.HOST || '127.0.0.1';
const SECRET = process.env.TURN_SECRET || '';
const TURN_HOST = process.env.TURN_HOST || 'oyun.dolcefarniente.com.tr';
const TTL = +process.env.TURN_TTL || 12 * 3600;
// Uygulama (capacitor://localhost, https://localhost) ve web sürümü bu sunucuyu çağırabilir.
const ORIGINS = new Set(['capacitor://localhost', 'https://localhost', 'http://localhost', 'https://oyun.dolcefarniente.com.tr',
  ...(process.env.EXTRA_ORIGINS || '').split(',').filter(Boolean)]);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback');
app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && ORIGINS.has(o)) {
    res.set('Access-Control-Allow-Origin', o); res.set('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', 'GET, POST');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.set('Access-Control-Max-Age', '86400');
      return res.status(204).end();
    }
  }
  next();
});

// Basit hız sınırı: aynı IP (bir mobil operatörün çıkışı olabilir) dakikada en fazla 150 ICE isteği.
const hits = new Map();
setInterval(() => hits.clear(), 60e3).unref();
app.get('/peerjs/ice', (req, res) => {
  const ip = req.ip || '';
  const n = (hits.get(ip) || 0) + 1; hits.set(ip, n);
  if (n > 150) return res.status(429).json({ error: 'slow down' });
  const ice = [{ urls: 'stun:' + TURN_HOST + ':3478' }, { urls: 'stun:stun.l.google.com:19302' }];
  if (SECRET) {
    const username = Math.floor(Date.now() / 1000 + TTL) + ':savrul';
    const credential = crypto.createHmac('sha1', SECRET).update(username).digest('base64');
    ice.push({ urls: ['turn:' + TURN_HOST + ':3478?transport=udp', 'turn:' + TURN_HOST + ':3478?transport=tcp'], username, credential });
  }
  res.set('Cache-Control', 'no-store').json({ iceServers: ice, ttl: TTL });
});
app.get('/peerjs/health', (req, res) => res.set('Cache-Control', 'no-store').json({ ok: true, peers: peers.size }));

const rank = createRank({ file: process.env.RANK_FILE || __dirname + '/data/rank.json', adminToken: process.env.ADMIN_TOKEN || '' });
// Kimliksiz günlük sayılar (stats.js): /api/rank altında durur ki nginx ayarı değişmesin.
const stats = createStats({ file: (process.env.RANK_FILE || __dirname + '/data/rank.json').replace(/[^/]*$/, 'stats.json') });
app.use('/api/rank', stats.api);
app.use('/api/rank', rank.api);
rank.admin.get('/ozet', (req, res) => res.type('text/plain').send(stats.report(Math.min(60, +req.query.gun || 14))));
app.use('/admin/rank', rank.admin);
function stop(code) {
  for (const part of [rank, stats]) try { part.flush(); } catch (e) { console.error('kayıt yazılamadı', e.message); }
  process.exit(code);
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => stop(0));
// Beklenmeyen bir hatada son skorlar yazılmadan kapanma; systemd yeniden başlatır.
process.on('uncaughtException', e => { console.error('beklenmeyen hata', e); stop(1); });

const server = http.createServer(app);
const peers = new Set();
const ps = ExpressPeerServer(server, { path: '/', proxied: true, allow_discovery: false, alive_timeout: 60000, concurrent_limit: 5000 });
ps.on('connection', c => peers.add(c.getId()));
ps.on('disconnect', c => peers.delete(c.getId()));
// Bozuk paket gönderen tek bir bağlantı kütüphanede hata olayı doğurur; dinlenmezse bütün sunucu kapanır.
ps.on('error', e => console.warn('peerjs:', e && e.message));
app.use('/peerjs', ps);

// Hatalı istek (ör. bozuk JSON): ayrıntı ve dosya yolu göstermeden kısa cevap.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const code = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (code === 500) console.error('istek hatası', err);
  res.status(code).json({ error: code === 500 ? 'server' : 'bad' });
});

server.listen(PORT, HOST, () => console.log(`savrul-signal ${HOST}:${PORT}  turn=${SECRET ? 'on' : 'off'}`));

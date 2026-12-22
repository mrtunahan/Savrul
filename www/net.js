'use strict';
/* Savrul! online rooms.
   One small API over two transports:
   - p2p:  PeerJS (WebRTC data channels) for the app and the web build;
   - room: the claude.ai artifact "room" capability, where WebRTC is not allowed.
   Every participant publishes one "state" object; the host publishes the
   game, clients publish their profile and input. Star topology: clients only
   listen to the host. */
window.SavrulNet = (() => {
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const ARTIFACT_URL = 'https://claude.ai/artifact/HjD4R1J3Tb9FMNU68oXN3f';
  const WEB_URL = 'https://oyun.dolcefarniente.com.tr/';
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ALPHA[b % ALPHA.length]).join('');
  const cleanCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  const host0 = () => {
    if (window.claude && typeof window.claude.use === 'function') return window.claude;
    try { const c = window.parent !== window && window.parent.claude; if (c && typeof c.use === 'function') return c; } catch (e) {}
    return null;
  };
  const inArtifact = () => !!host0();
  const testBus = () => { try { return localStorage.getItem('savrul-net-test') === '1' && 'BroadcastChannel' in window; } catch (e) { return false; } };
  const mode = () => inArtifact() ? 'room' : testBus() ? 'bus' : 'p2p';

  function linkFor(code) {
    const h = '#oda-' + code.toLowerCase();
    if (inArtifact()) return ARTIFACT_URL + h;
    if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname))
      return location.origin + location.pathname.replace(/(index|yatay)\.html$/, '') + h;
    return WEB_URL + h;
  }
  function codeFromHash() {
    let h = '';
    try { h = location.hash || ''; } catch (e) {}
    if (!h) { try { h = window.parent !== window ? window.parent.location.hash : ''; } catch (e) {} }
    const m = /^#oda-([a-z0-9]{5})$/i.exec(h);
    return m ? cleanCode(m[1]) : '';
  }

  function session(role, code) {
    const L = { state: [], leave: [], drop: [] };
    const S = {
      role, code, id: null, transport: mode(), dropped: false,
      send() {}, close() {},
      onState: f => L.state.push(f), onLeave: f => L.leave.push(f), onDrop: f => L.drop.push(f),
      _state: (from, st) => L.state.forEach(f => f(from, st)),
      _leave: id => L.leave.forEach(f => f(id)),
      _drop: why => { if (S.dropped) return; S.dropped = true; L.drop.forEach(f => f(why)); }
    };
    return S;
  }

  /* ---------- PeerJS ---------- */
  let pj = null;
  function loadPeer() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (!pj) pj = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/peerjs.min.js';
      s.onload = () => window.Peer ? res(window.Peer) : rej(new Error('Ağ kitaplığı yüklenemedi.'));
      s.onerror = () => { pj = null; rej(new Error('Ağ kitaplığı yüklenemedi.')); };
      document.head.append(s);
    });
    return pj;
  }
  const pid = code => 'savrul-oda-' + code.toLowerCase();
  /* Kendi oda sunucumuz (server/signal). Ulaşılamazsa herkes aynı şekilde PeerJS'in genel sunucusuna
     döner; böylece ev sahibi ile katılan yine aynı yerde buluşur. Test için localStorage
     'savrul-net-server' = 'http://localhost:9100' ile başka sunucu seçilebilir. */
  const SERVER = 'https://oyun.dolcefarniente.com.tr';
  let ice = null;
  async function peerOpts() {
    let base = SERVER;
    try { base = localStorage.getItem('savrul-net-server') || SERVER; } catch (e) {}
    if (ice && ice.base === base && Date.now() < ice.until) return ice.opts;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch(base + '/peerjs/ice', { signal: ctl.signal, cache: 'no-store' });
      clearTimeout(t);
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(), u = new URL(base), secure = u.protocol === 'https:';
      const opts = { debug: 0, host: u.hostname, port: +u.port || (secure ? 443 : 80), path: '/peerjs', secure, config: { iceServers: j.iceServers } };
      // Test: 'savrul-net-relay' = '1' bağlantıyı yalnız TURN üzerinden kurar (TURN çalışıyor mu?).
      try { if (localStorage.getItem('savrul-net-relay') === '1') opts.config.iceTransportPolicy = 'relay'; } catch (e) {}
      ice = { base, opts, until: Date.now() + Math.max(60, (j.ttl || 3600) / 2) * 1000 };
      return opts;
    } catch (e) {
      ice = { base, opts: { debug: 0 }, until: Date.now() + 60e3 };
      return ice.opts;
    }
  }
  const why = e => {
    const t = e && e.type;
    if (t === 'peer-unavailable') return 'Oda bulunamadı. Kodu kontrol et.';
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.';
    if (t === 'browser-incompatible') return 'Bu cihaz çevrimiçi oyunu desteklemiyor.';
    return 'Bağlantı kurulamadı.';
  };

  async function p2pHost() {
    const Peer = await loadPeer(), opts = await peerOpts();
    for (let tries = 0; tries < 4; tries++) {
      const code = newCode();
      try { return await p2pHostTry(Peer, code, opts); }
      catch (e) { if (!e || !e.retry) throw e; }
    }
    throw new Error('Oda kurulamadı, tekrar dene.');
  }
  function p2pHostTry(Peer, code, opts) {
    return new Promise((res, rej) => {
      const S = session('host', code), conns = new Map();
      let open = false;
      const pr = new Peer(pid(code), opts);
      pr.on('open', () => { open = true; S.id = 'host'; res(S); });
      pr.on('error', e => {
        if (!open) { try { pr.destroy(); } catch (x) {} rej(e && e.type === 'unavailable-id' ? { retry: 1 } : new Error(why(e))); }
        else if (e && (e.type === 'network' || e.type === 'server-error')) { /* lobby server lost: open data channels keep working */ }
      });
      pr.on('disconnected', () => { if (!S.dropped) setTimeout(() => { try { if (!pr.destroyed) pr.reconnect(); } catch (x) {} }, 1500); });
      pr.on('connection', c => {
        c.on('open', () => conns.set(c.peer, c));
        c.on('data', d => { if (d && typeof d === 'object') S._state(c.peer, d); });
        const gone = () => { if (conns.get(c.peer) === c) { conns.delete(c.peer); S._leave(c.peer); } };
        c.on('close', gone); c.on('error', gone);
      });
      S.send = st => { for (const c of conns.values()) if (c.open) { try { c.send(st); } catch (x) {} } };
      S.kick = id => { const c = conns.get(id); if (c) { conns.delete(id); try { c.close(); } catch (x) {} } };
      S.close = () => { S.dropped = true; try { pr.destroy(); } catch (x) {} };
    });
  }
  // gone: oda sunucusu bu odanın hiç olmadığını söyledi (yalnız zaman aşımı değil).
  const notFound = gone => Object.assign(new Error('Oda bulunamadı. Kodu kontrol et.'), { notFound: true, gone: !!gone });
  async function p2pJoin(code, wait = 15000) {
    const Peer = await loadPeer(), opts = await peerOpts();
    return new Promise((res, rej) => {
      const S = session('client', code);
      let done = false;
      const pr = new Peer(opts);
      const fail = e => { if (done) return; done = true; clearTimeout(to); try { pr.destroy(); } catch (x) {} rej(e); };
      const to = setTimeout(() => fail(notFound()), wait);
      pr.on('open', id => {
        S.id = id;
        const c = pr.connect(pid(code), { serialization: 'json', reliable: true });
        c.on('open', () => {
          done = true; clearTimeout(to);
          S.send = st => { if (c.open) { try { c.send(st); } catch (x) {} } };
          res(S);
        });
        c.on('data', d => { if (d && typeof d === 'object') S._state('host', d); });
        c.on('close', () => { if (done) S._drop('Oda kapandı.'); });
        c.on('error', () => { if (done) S._drop('Bağlantı koptu.'); });
      });
      pr.on('error', e => { if (!done) fail(e && e.type === 'peer-unavailable' ? notFound(true) : new Error(why(e))); else if (e && e.type === 'peer-unavailable') S._drop('Oda kapandı.'); });
      S.close = () => { S.dropped = true; try { pr.destroy(); } catch (x) {} };
    });
  }

  /* ---------- artifact room ---------- */
  async function roomOpen(role, code, wait = 9000) {
    let room = null;
    try { room = await host0().use('room'); } catch (e) {}
    if (!room) throw new Error('Bu görünümde çevrimiçi oda açılamıyor. Oyunu oturum açmış olarak, davetli kişilerle aç.');
    let r;
    try { r = await room.join('savrul-oda-' + code.toLowerCase()); }
    catch (e) { throw new Error(e && e.code === 'not_permitted' ? 'Çevrimiçi odalar bu görünümde kapalı.' : 'Odaya bağlanılamadı, tekrar dene.'); }
    const S = session(role, code), seen = new Map();
    S.hostPeer = null;
    S.send = st => { r.presence({ sv: { role, st } }).catch(() => {}); };
    const scan = peers => {
      for (const p of peers) {
        if (p.sameTab) { S.id = p.peer; continue; }
        const sv = p.presence && p.presence.sv;
        if (!sv || typeof sv !== 'object') continue;
        if (role === 'host' && sv.role === 'client') {
          if (seen.get(p.peer) !== sv.st) { seen.set(p.peer, sv.st); if (sv.st && typeof sv.st === 'object') S._state(p.peer, sv.st); }
        } else if (role === 'client' && sv.role === 'host' && (!S.hostPeer || S.hostPeer === p.peer)) {
          S.hostPeer = p.peer;
          if (seen.get(p.peer) !== sv.st) { seen.set(p.peer, sv.st); if (sv.st && typeof sv.st === 'object') S._state('host', sv.st); }
        }
      }
    };
    r.onPeers(ch => {
      scan(ch.peers);
      for (const p of ch.left) {
        if (role === 'host') S._leave(p.peer);
        else if (p.peer === S.hostPeer) S._drop('Oda kapandı.');
      }
    }, () => S._drop('Bağlantı koptu.'));
    S.close = () => { S.dropped = true; r.presence({ sv: null }).catch(() => {}); r.leave().catch(() => {}); };
    S.kick = () => {};
    const t0 = Date.now();
    while (!S.id && Date.now() - t0 < 4000) await new Promise(f => setTimeout(f, 100));
    if (!S.id) S.id = 'me-' + Math.random().toString(36).slice(2, 8);
    if (role === 'client') {
      S.send({ hello: 1 });
      while (!S.hostPeer && Date.now() - t0 < wait) { scan(r.peers()); await new Promise(f => setTimeout(f, 150)); }
      if (!S.hostPeer) { S.close(); throw notFound(); }
    }
    return S;
  }


  /* ---------- same-device test bus (only with localStorage savrul-net-test=1) ---------- */
  function busOpen(role, code, wait = 4000) {
    return new Promise((res, rej) => {
      const S = session(role, code), ch = new BroadcastChannel('savrul-bus-' + code), seen = new Map();
      S.id = role === 'host' ? 'host' : 'b' + Math.random().toString(36).slice(2, 8);
      let found = role === 'host';
      ch.onmessage = e => {
        const m = e.data || {};
        if (m.from === S.id) return;
        if (role === 'host' && m.to === 'host') { seen.set(m.from, Date.now()); if (m.bye) { seen.delete(m.from); S._leave(m.from); } else if (m.st) S._state(m.from, m.st); }
        if (role === 'client' && m.from === 'host') { found = true; seen.set('host', Date.now()); if (m.bye) S._drop('Oda kapandı.'); else if (m.st) S._state('host', m.st); }
      };
      const hb = setInterval(() => {
        ch.postMessage({ from: S.id, to: role === 'host' ? '*' : 'host', ping: 1 });
        for (const [id, t] of seen) if (Date.now() - t > 4000) { seen.delete(id); if (role === 'host') S._leave(id); else S._drop('Oda kapandı.'); }
      }, 500);
      S.send = st => ch.postMessage({ from: S.id, to: role === 'host' ? '*' : 'host', st });
      S.close = () => { S.dropped = true; clearInterval(hb); try { ch.postMessage({ from: S.id, to: role === 'host' ? '*' : 'host', bye: 1 }); ch.close(); } catch (e) {} };
      addEventListener('pagehide', () => S.close());
      if (role === 'host') { res(S); return; }
      S.send({ hello: 1 });
      const t0 = Date.now(), w = setInterval(() => {
        if (found) { clearInterval(w); res(S); } else if (Date.now() - t0 > wait) { clearInterval(w); S.close(); rej(notFound()); }
      }, 100);
    });
  }

  /* ---------- quick match ----------
     Eight public rooms with fixed codes (HZ1 + two letters; random codes never contain a 1).
     Everyone walks them in the same order, so players gather in the lowest open room.
     quick(i) gives a session for room i: host when it is free, client when someone already hosts it. */
  const QUICK = 8;
  const quickCode = i => 'HZ1' + ALPHA[0] + ALPHA[i];
  async function quick(i) {
    const code = quickCode(i);
    if (inArtifact() || testBus()) {
      // Presence rooms cannot refuse a second host, so look for one first.
      try { return await (inArtifact() ? roomOpen('client', code, 2500) : busOpen('client', code, 1500)); }
      catch (e) { if (!e || !e.notFound) throw e; }
      return inArtifact() ? roomOpen('host', code) : busOpen('host', code);
    }
    const Peer = await loadPeer(), opts = await peerOpts();
    try { return await p2pHostTry(Peer, code, opts); }
    catch (e) { if (!e || !e.retry) throw e; }
    return p2pJoin(code, 6000);
  }

  return {
    QUICK, quick,
    mode, linkFor, codeFromHash, cleanCode, inArtifact,
    host: () => inArtifact() ? roomOpen('host', newCode()) : testBus() ? busOpen('host', newCode()) : p2pHost(),
    join: (code, wait) => inArtifact() ? roomOpen('client', cleanCode(code), wait) : testBus() ? busOpen('client', cleanCode(code), wait) : p2pJoin(cleanCode(code), wait),
    maxBytes: () => inArtifact() || testBus() ? 3900 : 60000
  };
})();

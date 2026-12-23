'use strict';
/* Haritaya özel tuzaklar. Konum ve zaman yalnız ortak maç saatinden hesaplanır; çevrimiçinde herkes aynı
   tuzağı aynı anda görür, ek paket gitmez. Kurallar saf işlevlerdir (test/hazards.test.cjs).
   Görseller assets/haz/ altında, kaynakları art/haz/props.py içindedir. */
const SavrulHazards = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Su yüzeyi: sıçrayanlar buradan çıkar.
  const SEA = 664;
  const LIST = {
    bg_sunset: [{ k: 'swing', art: 'kutuk', x: 640, y: 292, len: 150, arc: 1, sp: 1.9, w: 104, rx: 50, ry: 18 }],
    bg_lake: [{ k: 'leap', art: 'balik', x: 465, dx: 10, top: 322, every: 6.4, ph: 0, w: 66 },
      { k: 'leap', art: 'balik', x: 815, dx: -10, top: 322, every: 6.4, ph: 3.2, w: 66 }],
    bg_night: [{ k: 'fall', art: 'yildiz', every: 4.2, slant: 250, seed: 3, w: 58 }],
    bg_meadow: [{ k: 'bounce', art: 'mantar', pl: 0, o: 340, w: 104, h: 72, v: 1130 }, { k: 'bounce', art: 'mantar', pl: 0, o: 716, w: 104, h: 72, v: 1130 }],
    bg_istanbul: [{ k: 'leap', art: 'yunus', x: 158, dx: 14, top: 396, every: 7.4, ph: 0, w: 104 },
      { k: 'leap', art: 'yunus', x: 1122, dx: -14, top: 396, every: 7.4, ph: 3.7, w: 104 }],
    bg_cappadocia: [{ k: 'roll', art: 'comlek', pl: 0, every: 13, dur: 4.6, r: 26, seed: 1 }],
    bg_kyoto: [{ k: 'swing', art: 'can', x: 277, y: 382, len: 74, arc: .95, sp: 1.7, w: 62, rx: 26, ry: 20, kn: 330, dm: 4 },
      { k: 'swing', art: 'can', x: 1002, y: 382, len: 74, arc: -.95, sp: 1.7, w: 62, rx: 26, ry: 20, kn: 330, dm: 4 }],
    bg_paris: [{ k: 'roll', art: 'kruvasan', pl: 0, every: 11, dur: 4.2, r: 25, seed: 0 }],
    bg_venice: [{ k: 'bounce', art: 'davul', pl: 0, o: 300, w: 78, h: 52, v: 1080 }, { k: 'bounce', art: 'davul', pl: 0, o: 580, w: 78, h: 52, v: 1080 }],
    bg_rio: [{ k: 'fall', art: 'mango', every: 4.6, slant: 0, seed: 7, w: 52 }],
    // Bokböceğinin topu iki uçtan ortadaki kızgın kuma kadar yuvarlanır ve orada batar.
    bg_cairo: [{ k: 'roll', art: 'kum_topu', push: 'bocek', pl: 0, every: 9, dur: 3, r: 27, seed: 0, stop: 420 }],
    bg_newyork: [{ k: 'beam', art: 'neon', x: 640, y0: 214, pl: 0, every: 8, first: 9 }],
    bg_iceland: [{ k: 'fall', art: 'sarkit', every: 4.4, slant: 0, seed: 11, w: 38, ice: true }],
    bg_singapore: [{ k: 'lift', art: 'lamba', x: 379, y0: 118, pl: 0, every: 9, ph: 0 }, { k: 'lift', art: 'lamba', x: 901, y0: 118, pl: 0, every: 9, ph: 4.5 }]
  };
  const NAME = { bg_sunset: 'Sallanan kütük', bg_lake: 'Sıçrayan balık', bg_night: 'Kayan yıldız', bg_meadow: 'Hoplak mantar', bg_istanbul: 'Sıçrayan yunus',
    bg_cappadocia: 'Yuvarlanan çömlek', bg_kyoto: 'Sallanan çan', bg_paris: 'Yuvarlanan kruvasan', bg_venice: 'Karnaval davulu', bg_rio: 'Düşen mango',
    bg_cairo: 'Bokböceği topu', bg_newyork: 'Neon ışın', bg_iceland: 'Buz sarkıtı', bg_singapore: 'Işık asansörü', bg_pamukkale: 'Sıcak su kaynağı' };
  // Zamanlar saniyedir. first: maç başında tuzaksız geçen süre.
  const LEAP = { first: 7, warn: .9, on: 1.3 }, FALL = { first: 8, warn: 1.15, drop: .5, r: 62 }, ROLL = { first: 9, warn: 1.3, drop: .3, off: .55 },
    BEAM = { first: 9, warn: 1.3, on: 1.1, w: 30 }, LIFT = { first: 6, warn: 1, on: 3.4, w: 38, v: 470 };
  const rand = (n, seed) => { let h = Math.imul(n + 1, 374761393) + Math.imul(seed + 1, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function cycle(clock, first, every, ph = 0) {
    const t = clock - first - ph;
    if (!(t >= 0)) return null;
    const n = Math.floor(t / every);
    return { n, t: t - n * every };
  }

  /* Tuzağın o andaki hâli. env: { plats, height(pl, x) }. Etkin değilse null ya da { warn }. */
  function at(h, clock, env) {
    if (h.k === 'swing') {
      const a = h.arc * Math.sin(clock * h.sp), dir = Math.sign(h.arc * Math.cos(clock * h.sp)) || 1;
      return { on: true, a, dir, x: h.x + Math.sin(a) * h.len, y: h.y + Math.cos(a) * h.len };
    }
    if (h.k === 'leap') {
      const c = cycle(clock, LEAP.first, h.every, h.ph);
      if (!c || c.t > LEAP.warn + LEAP.on) return null;
      if (c.t < LEAP.warn) return { warn: c.t / LEAP.warn, n: c.n, x: h.x - h.dx, y: SEA };
      const u = (c.t - LEAP.warn) / LEAP.on, s = 2 * u - 1, low = SEA + 50;
      return { on: true, n: c.n, u, x: h.x + h.dx * s, y: h.top + (low - h.top) * s * s, a: Math.atan2((low - h.top) * 4 * s, (h.dx < 0 ? -1 : 1) * 260), dir: h.dx < 0 ? -1 : 1 };
    }
    if (h.k === 'fall') {
      const c = cycle(clock, FALL.first, h.every);
      if (!c || c.t > FALL.warn + FALL.drop + .3) return null;
      const list = env.plats.filter(pl => !pl.ev), pl = list[Math.floor(rand(c.n, h.seed) * list.length)];
      if (!pl) return null;
      const x = pl.x + 34 + rand(c.n, h.seed + 50) * (pl.w - 68), y = env.height(pl, x), u = (c.t - FALL.warn) / FALL.drop;
      if (u < 0) return { warn: c.t / FALL.warn, n: c.n, x, y, pl };
      const k = Math.min(1, u) ** 1.35;
      return { on: u <= 1, land: u > 1, u, n: c.n, x: x - h.slant * (1 - k), y: y - 20 - 560 * (1 - k), tx: x, ty: y, pl };
    }
    if (h.k === 'roll') {
      const c = cycle(clock, ROLL.first, h.every);
      if (!c || c.t > ROLL.warn + h.dur + ROLL.off) return null;
      const pl = env.plats[h.pl]; if (!pl) return null;
      const dir = (c.n + h.seed) % 2 ? -1 : 1, x0 = dir > 0 ? pl.x + 34 : pl.x + pl.w - 34;
      const x1 = h.stop ? pl.x + h.stop : dir > 0 ? pl.x + pl.w + 6 : pl.x - 6, t = c.t - ROLL.warn;
      if (t < 0) return { warn: c.t / ROLL.warn, n: c.n, x: x0, y: env.height(pl, x0), dir, pl };
      const k = clamp((t - ROLL.drop) / (h.dur - ROLL.drop), 0, 1), x = x0 + (x1 - x0) * k, floor = env.height(pl, clamp(x, pl.x, pl.x + pl.w)) - h.r;
      const rot = (x - x0) / h.r, s = { on: true, n: c.n, dir, rot, x, y: floor, pl, u: k };
      if (t < ROLL.drop) s.y = floor - 420 * (1 - (t / ROLL.drop) ** 2);
      else if (t > h.dur) {
        const q = (t - h.dur) / ROLL.off;
        if (h.stop) { s.on = false; s.sink = q; s.y = floor + q * h.r * 1.7; } else { s.x = x1 + dir * q * 60; s.y = floor + q * q * 260; }
      }
      return s;
    }
    if (h.k === 'beam' || h.k === 'lift') {
      const R = h.k === 'beam' ? BEAM : LIFT, c = cycle(clock, h.first || R.first, h.every, h.ph), pl = env.plats[h.pl];
      if (!pl) return null;
      const s = { x: h.x, y0: h.y0, y1: env.height(pl, h.x), idle: true };
      if (!c || c.t > R.warn + R.on) return s;
      s.idle = false; s.n = c.n;
      if (c.t < R.warn) s.warn = c.t / R.warn; else { s.on = true; s.u = (c.t - R.warn) / R.on; }
      return s;
    }
    const pl = env.plats[h.pl];
    return pl ? { on: true, x: pl.x + h.o, y: env.height(pl, pl.x + h.o), pl } : null;
  }

  /* Oyuncuya etkisi: { hit: [yönX, yönY, savurma, hasar] } ya da { up: hız } ya da { lift: hız } ya da null. */
  function touch(h, s, p) {
    if (!s || !s.on && !s.land) return null;
    const dx = p.x - s.x, dy = p.y - 24 - s.y;
    if (h.k === 'swing') return Math.abs(dx) < h.rx + 18 && Math.abs(dy) < h.ry + 24 ? { hit: [s.dir, -.75, h.kn || 560, h.dm || 7] } : null;
    // Balık ve yunus yukarı atar: kenardaki oyuncuyu fırlatır, suya düşeni de kurtarabilir.
    if (h.k === 'leap') return Math.hypot(dx, dy) < h.w * .34 + 20 ? { hit: [(Math.sign(dx) || 1) * .3, -1.2, 660, 4] } : null;
    if (h.k === 'fall') {
      if (s.land) return s.u < 1.25 && Math.abs(p.x - s.tx) < FALL.r && Math.abs(p.y - s.ty) < 34 ? { hit: [Math.sign(p.x - s.tx) || 1, -1, 470, 7], ice: h.ice } : null;
      return Math.hypot(dx, dy) < 40 ? { hit: [Math.sign(dx) || 1, -.6, 520, 9], ice: h.ice } : null;
    }
    if (h.k === 'roll') return Math.hypot(dx, dy) < h.r + 21 ? { hit: [s.dir, -.85, 560, 8] } : null;
    if (h.k === 'beam') return Math.abs(dx) < BEAM.w / 2 + 16 && p.y > s.y0 && p.y - 46 < s.y1 ? { hit: [Math.sign(dx) || 1, -.55, 520, 10] } : null;
    if (h.k === 'lift') return Math.abs(dx) < LIFT.w && p.y > s.y0 + 60 && p.y <= s.y1 + 60 ? { lift: LIFT.v } : null;
    // Mantar ve davul yalnız üstüne düşeni zıplatır; yürüyen yanından geçer.
    if (h.k === 'bounce') return p.vy > 60 && Math.abs(dx) < h.w * .5 && p.y > s.y - h.h - 6 && p.y < s.y - h.h * .3 ? { up: h.v } : null;
    return null;
  }

  /* Bot için uyarı: { jump } ya da { away: ±1 } ya da null. */
  function sense(h, s, p) {
    if (!s) return null;
    if (h.k === 'roll' && (s.on || s.warn)) {
      if (p.ground !== s.pl) return null;
      const gap = (p.x - s.x) * s.dir;
      return s.on && gap > 0 && gap < 112 ? { jump: true } : s.warn && Math.abs(p.x - s.x) < 60 ? { away: s.dir } : null;
    }
    if (h.k === 'fall' && (s.warn || s.on)) {
      const x = s.on ? s.tx : s.x;
      return p.ground === s.pl && Math.abs(p.x - x) < FALL.r + 12 ? { away: Math.sign(p.x - x) || 1 } : null;
    }
    if (h.k === 'beam' && (s.warn || s.on)) return Math.abs(p.x - s.x) < BEAM.w + 34 && p.y > s.y0 ? { away: Math.sign(p.x - s.x) || 1 } : null;
    if (h.k === 'swing') return p.ground && Math.abs(p.y - 24 - (h.y + h.len)) < h.ry + 24 && Math.abs(p.x - h.x) < h.rx + h.len * Math.sin(Math.abs(h.arc)) + 22 ? { away: Math.sign(p.x - h.x) || 1 } : null;
    return null;
  }

  /* ---------- çizim ---------- */
  const pics = {};
  function pic(name) {
    if (typeof Image === 'undefined') return null;
    const im = pics[name] || (pics[name] = Object.assign(new Image(), { src: 'assets/haz/' + name + '.webp' }));
    return im.complete && im.naturalWidth ? im : null;
  }
  function prepare(bg) { for (const h of LIST[bg] || []) { pic(h.art); if (h.push) pic(h.push); } }
  function sprite(g, clay, name, w, color = '#e8413c') {
    const im = pic(name);
    if (!im) { clay(g, 0, 0, w * .4, w * .4, color); return; }
    const k = im.naturalHeight / im.naturalWidth; g.drawImage(im, -w / 2, -w * k / 2, w, w * k);
  }
  function mark(g, x, y, rx, k, color) { // iniş yeri: daralan hamur halka
    g.save(); g.translate(x, y - 2); g.scale(1, .28); g.globalAlpha = .25 + .5 * k; g.fillStyle = color; g.beginPath(); g.arc(0, 0, rx * (.35 + .55 * k), 0, TAU); g.fill();
    g.globalAlpha = .95; g.lineWidth = 9; g.strokeStyle = '#5b2333'; g.beginPath(); g.arc(0, 0, rx * (1.5 - .5 * k), 0, TAU); g.stroke();
    g.lineWidth = 5; g.strokeStyle = color; g.stroke(); g.restore();
  }
  function bang(g, clay, x, y, k, still) { // hamur ünlem: tuzak geliyor
    const s = still ? 1 : 1 + .12 * Math.sin(k * 26);
    g.save(); g.translate(x, y); g.scale(s, s); clay(g, 0, 0, 17, 17, '#ffc22e'); clay(g, 0, -4, 3.6, 7.5, '#c0392b'); clay(g, 0, 8.5, 3.6, 3.4, '#c0392b'); g.restore();
  }
  function draw(g, clay, rope, h, s, { t = 0, still = false, fx = true } = {}) {
    if (!s) return;
    g.save();
    if (h.k === 'swing') {
      const ox = h.art === 'kutuk' ? 34 : 0, c = Math.cos(s.a), n = Math.sin(s.a);
      for (const q of ox ? [-ox, ox] : [0]) rope(g, '#8a5a34', 4.5, [[h.x + q * .55, h.y], [s.x + q * c - n * 16, s.y - q * n - c * 18]]);
      for (const q of ox ? [-ox, ox] : [0]) clay(g, h.x + q * .55, h.y, 8, 7, '#ffc22e');
      g.translate(s.x, s.y); g.rotate(-s.a * (h.art === 'kutuk' ? .55 : 1)); sprite(g, clay, h.art, h.w * 1.16, '#a9683a');
    } else if (h.k === 'leap') {
      if (s.warn) {
        for (let i = 0; i < 4; i++) { const f = (s.warn * 3 + i / 4) % 1; g.globalAlpha = 1 - f; clay(g, s.x + (i - 1.5) * 13, s.y - 6 - f * 34, 6 * (1 - f * .4), 6 * (1 - f * .4), '#e9ffff'); }
        g.globalAlpha = .8; g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.beginPath(); g.ellipse(s.x, s.y - 3, 20 + 26 * s.warn, 6 + 5 * s.warn, 0, 0, TAU); g.stroke();
      } else {
        g.translate(s.x, s.y); g.scale(s.dir, 1); g.rotate(clamp(s.dir < 0 ? Math.PI - s.a : s.a, -Math.PI, Math.PI)); sprite(g, clay, h.art, h.w, '#3f8fe0');
      }
    } else if (h.k === 'fall') {
      if (s.warn) { mark(g, s.x, s.y, FALL.r, s.warn, h.ice ? '#7fd6f5' : '#ffc22e'); bang(g, clay, s.x, s.y - 64, s.warn * 4, still); }
      else {
        if (s.on) mark(g, s.tx, s.ty, FALL.r, 1, h.ice ? '#7fd6f5' : '#ffc22e');
        if (s.on && fx && h.slant) { g.globalAlpha = .75; for (let i = 1; i < 6; i++) { const q = i * 17; clay(g, s.x - h.slant / 560 * q * 1.2, s.y - q * 1.6, 11 - i * 1.7, 11 - i * 1.7, i % 2 ? '#fff0a8' : '#ffb84d'); } g.globalAlpha = 1; }
        const u = s.land ? clamp((s.u - 1) / .6, 0, 1) : 0; g.globalAlpha = 1 - u; g.translate(s.land ? s.tx : s.x, s.land ? s.ty - 18 : s.y); g.scale(1 + u * .5, 1 - u * .55);
        if (!h.ice && !still) g.rotate(s.u * (h.slant ? 7 : 3)); sprite(g, clay, h.art, h.w, '#ffcf2e');
      }
    } else if (h.k === 'roll') {
      if (s.warn) { mark(g, s.x, s.y, 44, s.warn, '#ffc22e'); bang(g, clay, s.x, s.y - 60, s.warn * 4, still); }
      else {
        if (s.sink != null) g.globalAlpha = 1 - s.sink;
        if (h.push && s.sink == null) { g.save(); g.translate(s.x - s.dir * (h.r + 20), s.y + h.r - 15 + (still ? 0 : Math.sin(t * 22) * 1.2)); g.scale(s.dir, 1); sprite(g, clay, h.push, 46, '#2b7f8f'); g.restore(); }
        g.translate(s.x, s.y); g.rotate(s.rot); sprite(g, clay, h.art, h.r * 2.5, '#c9683a');
      }
    } else if (h.k === 'bounce') {
      const q = clamp(1 - (t - (h.hitAt ?? -9)) / .45, 0, 1), sq = q ? Math.sin(q * 11) * .28 * q : 0;
      g.translate(s.x, s.y + 4); g.scale(1 + sq, 1 - sq); g.translate(0, -h.w * .417); sprite(g, clay, h.art, h.w);
    } else { // ışın ve asansör
      const lift = h.k === 'lift', on = s.on, w = lift ? LIFT.w : BEAM.w / 2, a = on ? Math.min(1, s.u * 8, (1 - s.u) * 8) : s.warn ? (still ? .25 : .12 + .22 * (Math.sin(s.warn * 40) > 0)) : 0;
      if (a > 0) {
        const wide = on ? w * (.7 + .3 * a) : lift ? w * .5 : 3, y0 = s.y0 + (lift ? 24 : 0), c = lift ? ['#fff3b0', '#ffffff'] : ['#ff4fa3', '#ffe3f3'];
        g.globalAlpha = a * (lift ? .42 : .8); g.fillStyle = c[0]; g.beginPath(); g.moveTo(s.x - wide * (lift ? .62 : 1), y0); g.lineTo(s.x + wide * (lift ? .62 : 1), y0); g.lineTo(s.x + wide * (lift ? 1.12 : 1), s.y1); g.lineTo(s.x - wide * (lift ? 1.12 : 1), s.y1); g.fill();
        g.globalAlpha = a * (lift ? .4 : 1); g.fillStyle = c[1]; g.fillRect(s.x - wide * .42, y0, wide * .84, s.y1 - y0);
        if (on && !still) { g.globalAlpha = a; for (let i = 0; i < (fx ? 7 : 3); i++) { const f = (t * (lift ? .7 : 2.4) + i / 7) % 1, y = lift ? s.y1 - f * (s.y1 - y0) : y0 + f * (s.y1 - y0); clay(g, s.x + Math.sin(i * 2.4 + t * 3) * w * .7, y, lift ? 4.5 : 3.5, lift ? 4.5 : 3.5, lift ? '#ffe45c' : '#35e5ff'); } }
        g.globalAlpha = 1;
      }
      if (lift) { rope(g, '#7a5a34', 4, [[s.x, -60], [s.x, s.y0 - 18]]); g.save(); g.translate(s.x, s.y0); sprite(g, clay, h.art, 78, '#3fae62'); g.restore(); }
      else for (const [y, f] of [[s.y0 - 12, 1], [s.y1 - 3, -1]]) { g.save(); g.translate(s.x, y); g.scale(1, f * (f < 0 ? .55 : .8)); sprite(g, clay, h.art, 46, '#2b2f5c'); g.restore(); }
    }
    g.restore();
  }
  return { LIST, NAME, SEA, LEAP, FALL, ROLL, BEAM, LIFT, at, touch, sense, draw, prepare, pic, rand };
})();
if (typeof module !== 'undefined') module.exports = SavrulHazards;

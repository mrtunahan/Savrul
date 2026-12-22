'use strict';

/* Yeni görünüm (görsel pilot): Blender'da ayrı ayrı çıkarılmış hamur parçalarını (gövde, göz, kapak,
   kaş, ayak, el, silah parçaları) her karede yaylarla canlandırır. Yalnızca çizer; oyun kurallarına,
   çarpışmaya ve ağ verisine dokunmaz. Kapalıyken oyun eski çizimi kullanır.
   Birimler oyun birimi: y = 0 ayak tabanı, +x karakterin baktığı yön. */
const SavrulLook = (() => {
  const A = typeof SavrulLookAtlas === 'undefined' ? {} : SavrulLookAtlas;
  const TAU = Math.PI * 2, SKINS = ['red', 'blue'], DARK = ['#8f1526', '#17358f'];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  let sheet = null, ready = false, on = false, still = false;

  function load(src) {
    sheet = new Image();
    sheet.onload = () => { ready = true; };
    sheet.src = src;
  }
  /* Parçanın merkezini (x, y)'ye koyar. u: bir model biriminin oyun birimi karşılığı. */
  function put(g, name, x, y, u, sx = 1, sy = 1, rot = 0) {
    const a = A[name];
    if (!a) return;
    const k = u / a[6];
    if (rot || sx !== 1 || sy !== 1) {
      g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy);
      g.drawImage(sheet, a[0], a[1], a[2], a[3], -a[4] * k, -a[5] * k, a[2] * k, a[3] * k);
      g.restore();
    } else g.drawImage(sheet, a[0], a[1], a[2], a[3], x - a[4] * k, y - a[5] * k, a[2] * k, a[3] * k);
  }

  /* ---------- yaylar ---------- */
  function spring(s, key, target, k, c, dt) {
    const v = key + 'V';
    // Büyük adımda yay patlamasın diye küçük adımlara bölünür.
    for (let left = Math.min(dt, .05); left > 0; left -= .008) {
      const h = Math.min(left, .008);
      s[v] += ((target - s[key]) * k - s[v] * c) * h;
      s[key] += s[v] * h;
    }
    return s[key];
  }
  const states = new Map();
  function stateOf(p, T) {
    let s = states.get(p.i);
    if (!s || T < s.t - .01 || T - s.t > .4) {
      s = { t: T, str: 0, strV: 0, sh: 0, shV: 0, turn: p.face, turnV: 0, hat: 0, hatV: 0, hatY: 0, hatYV: 0, gx: 0, gy: 0, gxV: 0, gyV: 0,
        ground: !!p.ground, vx: p.vx, vy: p.vy, punch: 9, shot: 9, cd: p.cd, blink: 2 + p.i, brow: 0, browV: 0, lid: 0, lidV: 0, ph: 0, wide: 0, wideV: 0 };
      states.set(p.i, s);
    }
    return s;
  }
  const FACES = { normal: [0, 0, 0], kahkaha: [-1.5, -.05, 0], kizgin: [2, .42, .26], sirit: [1, .18, .3], gul: [-2, -.08, 0], havali: [.5, .12, .28], korku: [-4, -.36, -.1] };

  function step(p, env) {
    const s = stateOf(p, env.T), dt = clamp(env.T - s.t, 0, .05);
    s.t = env.T;
    if (!dt) return s;
    // Yere iniş ezer, zıplayış uzatır; havada hız boyunca uzama.
    if (p.ground && !s.ground) s.strV -= clamp(s.vy / 900, .25, 1.25) * 7.5;
    if (!p.ground && s.ground && p.vy < -80) s.strV += 5.2;
    const hurt = p.stun > 0, sp = Math.hypot(p.vx, p.vy);
    let target = p.ground ? 0 : clamp(Math.abs(p.vy) / 4600, 0, .17);
    if (p.dash > 0) target = -.2; if (p.guard > 0) target = -.13; if (p.slam > 0) target = p.ground ? -.28 : .26; if (p.chg > 0) target = -.1 * clamp(p.chg, 0, 1);
    if (hurt && sp > 260) target = 0;
    spring(s, 'str', target, 330, 15, dt);
    s.str = clamp(s.str, -.42, .4);
    // Gövde jölesi: hızlanınca üst kısım geride kalır.
    s.shV -= clamp(p.vx - s.vx, -500, 500) * .0062;
    spring(s, 'sh', p.ground ? clamp(p.vx * .00016, -.07, .07) : clamp(-p.vx * .0002, -.08, .08), 240, 11, dt);
    s.sh = clamp(s.sh, -.34, .34);
    spring(s, 'turn', p.face, 420, 30, dt);
    // Şapka: gecikmeli sallanır, hızlı düşerken hafifçe kalkar.
    s.hatV -= clamp(p.vx - s.vx, -500, 500) * .012;
    spring(s, 'hat', 0, 170, 7, dt); s.hat = clamp(s.hat, -.55, .55);
    if (p.ground && !s.ground) s.hatYV -= 60;
    spring(s, 'hatY', p.ground ? 0 : clamp(p.vy / 130, -1, 6), 260, 12, dt);
    // Bakış: en yakın rakibe, savrulurken gidilen yöne.
    let gx = p.face * .55, gy = 0;
    if (hurt) { gx = Math.cos(env.T * 13) * .8; gy = Math.sin(env.T * 13) * .8; }
    else {
      let best = 620;
      for (const q of env.players) {
        if (q === p || q.i === p.i || q.dead || q.out) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
        if (d < best) { best = d; gx = dx / d; gy = dy / d; }
      }
      if (!p.ground && p.vy > 520) gy = .9;
    }
    spring(s, 'gx', gx, 190, 24, dt); spring(s, 'gy', gy, 190, 24, dt);
    s.blink -= dt; if (s.blink < -.13) s.blink = 1.4 + ((p.i * 7.3 + env.T * 3.7) % 1) * 3;
    const f = FACES[env.ex] || FACES.normal, effort = s.punch < .22 || s.shot < .12 || p.chg > 0;
    spring(s, 'brow', effort ? .4 : f[1], 260, 22, dt);
    spring(s, 'lid', effort ? .3 : f[2] + clamp(((p.dmg || 0) - 70) / 260, 0, .22), 260, 24, dt);
    spring(s, 'wide', env.ex === 'korku' || !p.ground && p.vy > 520 ? .16 : 0, 220, 18, dt);
    if (p.ground) s.ph += Math.abs(p.vx) * dt * .074;
    // Vuruş ve atış anları oyun sayaçlarından yakalanır.
    s.punch += dt; s.shot += dt;
    if (p.punch > .05 && p.punch > (s.pp || 0) + .02) s.punch = 0;
    if (p.cd > s.cd + .1) s.shot = 0;
    s.pp = Math.max(0, p.punch || 0); s.cd = p.cd; s.ground = !!p.ground; s.vx = p.vx; s.vy = p.vy;
    return s;
  }

  /* ---------- karakter ---------- */
  let soft = null;
  function shade() {
    if (soft) return soft;
    soft = document.createElement('canvas'); soft.width = 128; soft.height = 64;
    const g = soft.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    r.addColorStop(0, 'rgba(24,14,20,.85)'); r.addColorStop(.45, 'rgba(24,14,20,.5)'); r.addColorStop(1, 'rgba(24,14,20,0)');
    g.scale(1, .5); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return soft;
  }
  /* Hasar ısısı: düz daire yerine gövdenin çevresinde yumuşak parlama. */
  const heats = new Map();
  function heat(g, x, y, color, a) {
    let c = heats.get(color);
    if (!c) {
      if (heats.size > 40) heats.clear();
      c = document.createElement('canvas'); c.width = c.height = 96;
      const q = c.getContext('2d'), r = q.createRadialGradient(48, 48, 16, 48, 48, 47);
      r.addColorStop(0, '#fff'); r.addColorStop(.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      q.fillStyle = r; q.fillRect(0, 0, 96, 96); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, 96, 96);
      heats.set(color, c);
    }
    g.save(); g.globalAlpha = a; g.drawImage(c, x - 46, y - 46, 92, 92); g.restore();
  }
  /* Temas gölgesi: havadayken de zemine düşer, yükseldikçe genişleyip solar. */
  function shadow(g, p, env) {
    const hit = env.floor(p.x, p.y);
    if (!hit) return;
    const h = Math.max(0, hit.y - p.y);
    if (h > 300) return;
    const k = 1 - h / 300, w = 32 + h * .1;
    g.save(); g.globalAlpha = .85 * k * k; g.translate(p.x + 5 + h * .07, hit.y + 1); g.rotate(hit.slope);
    g.drawImage(shade(), -w, -w * .2, w * 2, w * .4); g.restore();
  }
  function eye(g, x, y, r, s, skin, lid, tilt, flip) {
    const open = 1 + s.wide;
    g.drawImage(shade(), x - r * 1.35, y - r * 1.15, r * 2.7, r * 2.7);
    put(g, 'eye', x, y, r, 1, open);
    const px = clamp(s.gx, -1, 1) * r * .36, py = clamp(s.gy, -1, 1) * r * .36, d = Math.hypot(px, py), m = r * .38, q = d > m ? m / d : 1;
    put(g, 'pupil', x + px * q, y + py * q, r * .56 * (1 - s.wide * .6));
    if (lid < .03) return;
    // Göz kapağı: ten rengi top, kapak çizgisine kadar kırpılır.
    const R = r * 1.1, line = y - R * open + 2 * R * open * lid;
    g.save(); g.beginPath();
    g.moveTo(x - R * 1.2, y - R * 1.5); g.lineTo(x + R * 1.2, y - R * 1.5);
    g.lineTo(x + R * 1.2, line + tilt * flip * R); g.lineTo(x - R * 1.2, line - tilt * flip * R); g.closePath(); g.clip();
    put(g, skin + 'Lid', x, y, R, 1, open); g.restore();
  }
  function mouth(g, x, y, ex, s, T, dark) {
    g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
    const line = path => {
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2.5; g.save(); g.translate(.3, .9); path(); g.stroke(); g.restore();
      g.strokeStyle = dark; g.lineWidth = 2.2; path(); g.stroke();
    };
    const open = (w, h, tongue) => {
      g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(.2, h * .5 + .9, w + .5, h * .72, 0, 0, TAU); g.fill();
      g.fillStyle = '#3d0d16'; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(0, -h * .35, w, 0); g.quadraticCurveTo(w * .8, h * 1.35, 0, h * 1.35); g.quadraticCurveTo(-w * .8, h * 1.35, -w, 0); g.fill();
      if (tongue) { g.save(); g.clip(); g.fillStyle = '#ff7d90'; g.beginPath(); g.ellipse(0, h * 1.25, w * .7, h * .55, 0, 0, TAU); g.fill(); g.restore(); }
    };
    if (s.punch < .22 || s.shot < .1) open(3.2, 3.4, false);
    else if (ex === 'kahkaha') open(5.4, 4.6 + (still ? 0 : Math.abs(Math.sin(T * 17)) * 1.6), true);
    else if (ex === 'gul') open(4.8, 3.4, true);
    else if (ex === 'korku') { if (s.wide > .08) open(2.7, 4.2, false); else line(() => { g.beginPath(); for (let k = 0; k <= 6; k++) g[k ? 'lineTo' : 'moveTo']((k - 3) * 1.7, k % 2 ? -1 : 1.1); }); }
    else if (ex === 'kizgin') line(() => { g.beginPath(); g.moveTo(-3.8, 2); g.quadraticCurveTo(0, -2.2, 3.8, 1.6); });
    else if (ex === 'sirit' || ex === 'havali') line(() => { g.beginPath(); g.moveTo(-3.6, .6); g.quadraticCurveTo(1, 3, 4.4, -1.8); });
    else line(() => { g.beginPath(); g.moveTo(-3.6, -.6); g.quadraticCurveTo(0, 3.2, 3.8, -1); });
    g.restore();
  }
  /* Karakteri (0, 0) ayak noktasına çizer. Gövde aynalanmaz: ışık hep güneşten, sol üstten gelir. */
  function player(g, p, row, env) {
    const s = step(p, env), T = env.T, skin = SKINS[row], F = s.turn, sp = Math.hypot(p.vx, p.vy), hurt = p.stun > 0, ex = env.ex;
    const run = p.ground && Math.abs(p.vx) > 30 && !hurt, idle = p.ground && !run && !still ? Math.sin(T * 3.4 + p.i * 1.7) : 0;
    const bob = run ? Math.abs(Math.sin(s.ph)) * 2.6 : idle * .5, cheer = env.win && !still;
    let str = s.str + idle * .014 + (run ? Math.cos(s.ph * 2) * .035 : 0), hop = 0, spin = 0;
    if (cheer) { const c = (T * 1.7) % 1; hop = Math.sin(c * Math.PI) * 30; str += c < .12 ? -.22 * (1 - c / .12) : c > .88 ? -.2 * ((c - .88) / .12) : .09; spin = Math.sin(T * 5.3) * .12; }
    if (p.hT > 0 && !still) str -= .15 * Math.sin(p.hT / .35 * Math.PI * 3) * (p.hT / .35);
    const wide = 1 - str * .72, tall = 1 + str;
    g.save(); g.translate(0, -hop); g.scale(1.14, 1.14);
    if (p.ground) g.rotate(p.tilt || 0);
    if (hurt && !still) g.rotate(Math.sin(T * 27) * .07 * Math.min(1, p.stun * 3));
    /* ayaklar */
    const foot = (side, back) => {
      const a = s.ph + (side > 0 ? 0 : Math.PI);
      let x = side * 9.5, y = -4.6, r = 0;
      if (run) { x = side * 3 + Math.cos(a) * 11 * Math.sign(p.vx); y = -4.6 - Math.max(0, Math.sin(a)) * 7; r = -Math.max(0, Math.sin(a)) * .5 * Math.sign(p.vx); }
      else if (!p.ground) { const up = clamp(-p.vy / 700, -1, 1); x = side * 8 - clamp(p.vx / 60, -6, 6); y = -5 + (up > 0 ? up * 5 : -up * -3) + (still ? 0 : Math.sin(T * 15 + side * 1.6) * 1.4); r = side * .3 + clamp(p.vx / 900, -.5, .5); }
      if (p.hang) { x = side * 6; y = 1 + (still ? 0 : Math.sin(T * 6 + side) * 1.5); }
      if (cheer) { x = side * 11; y = -4; r = side * -.25; }
      if (back) g.globalAlpha = 1;
      put(g, skin + 'Foot', x, y, 8.2, 1, 1, r);
    };
    foot(F > 0 ? -1 : 1, true); foot(F > 0 ? 1 : -1, false);
    /* gövde: önce hız yönünde uzama, sonra jöle */
    g.translate(0, -5 - bob);
    if (spin) g.rotate(spin);
    g.transform(1, 0, s.sh, 1, 0, 0);
    if (hurt && sp > 260 && !still) { const a = Math.atan2(p.vy, p.vx), k = clamp(sp / 4200, 0, .24); g.translate(0, -21); g.rotate(a); g.scale(1 + k, 1 - k * .62); g.rotate(-a); g.translate(0, 21); }
    g.scale(wide, tall);
    const cy = -21.5, R = 22, d = p.dmg || 0;
    const drawBody = (k, a) => { if (a <= .01) return; g.globalAlpha = Math.min(1, a); put(g, skin + k, 0, cy, R); g.globalAlpha = 1; };
    // Hasar arttıkça parmak ezikleri belirginleşir.
    if (d < 110) drawBody(0, 1);
    if (d < 170) drawBody(1, (d - 25) / 45);
    drawBody(2, (d - 90) / 50);
    /* şapka: kulaklık gözleri kapatmasın diye yüzden önce, diğerleri yüzden sonra çizilir */
    const wrap = !!env.hat && env.hat.n === 'headphones', hat = () => {
      const h = env.hat, w = h.w * (wrap ? 1.06 : .96), hh = w * h.im.naturalHeight / h.im.naturalWidth;
      g.save(); g.translate(F * 1.2, cy - R + 1.7 - Math.max(-1, wrap ? 0 : s.hatY)); g.rotate((wrap ? .3 : 1) * s.hat + F * .05); g.scale(F < 0 ? -1 : 1, 1);
      if (!wrap) { g.globalAlpha = .5; g.drawImage(shade(), -w * .42, -3, w * .84, 8); g.globalAlpha = 1; }
      g.drawImage(h.im, -w / 2, -hh + h.sink * .78, w, hh); g.restore();
    };
    if (wrap) hat();
    /* yüz: dönüşte gövdenin üstünde kayar */
    const fx = F * 7.4, near = clamp(1 - Math.abs(F), 0, 1), blink = s.blink < 0 ? 1 : 0;
    const shut = ex === 'kahkaha' && !hurt;
    for (const side of F > 0 ? [-1, 1] : [1, -1]) {
      const lead = side * Math.sign(F || 1) > 0, r = (lead ? 7.7 : 8.3) * (1 - near * .08), x = fx + side * 7.9, y = cy - 5;
      if (shut) {
        g.save(); g.lineCap = 'round'; g.strokeStyle = DARK[row]; g.lineWidth = 2.8; g.beginPath(); g.moveTo(x - 5, y + 2); g.quadraticCurveTo(x, y - 5.5, x + 5, y + 2); g.stroke(); g.restore();
      } else eye(g, x, y, r, s, skin, blink ? 1 : clamp(s.lid, 0, 1), s.brow, -side);
    }
    const brows = () => { for (const side of F > 0 ? [-1, 1] : [1, -1]) {
      const lead = side * Math.sign(F || 1) > 0, r = (lead ? 7.7 : 8.3) * (1 - near * .08), x = fx + side * 7.9, y = cy - 5;
      const by = y - r - (env.hat ? .6 : 2) - (FACES[ex] || FACES.normal)[0] * -.75 * (s.brow > .2 ? .4 : 1) - s.wide * 9;
      put(g, 'brow', x - side * s.brow * 1.6, by + s.brow * 2.4, 5.6, 1, .82, side * -s.brow * 1.15 + side * .1);
    } };
    if (ex === 'havali') glasses(g, fx, cy - 5);
    mouth(g, fx + F * .8, cy + 6.6, ex, s, T, '#3a0c14');
    if (env.hat && !wrap) hat();
    if (ex !== 'havali') brows();
    g.restore();
    return s;
  }
  function glasses(g, x, y) {
    g.save(); g.lineCap = 'round';
    for (const c of [-7.9, 7.9]) { g.fillStyle = '#1b1522'; g.beginPath(); g.ellipse(x + c, y + .6, 8.8, 7.2, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,215,255,.5)'; g.beginPath(); g.ellipse(x + c - 2.6, y - 2.2, 3, 1.5, -.5, 0, TAU); g.fill(); }
    g.strokeStyle = '#1b1522'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 15, y - 4.6); g.lineTo(x + 15, y - 4.6); g.stroke(); g.restore();
  }
  const hand = (g, row, x, y, r, rot = 0) => put(g, SKINS[row] + 'Hand', x, y, r, 1, 1, rot);

  /* ---------- silahlar ----------  (bağlam: +x nişan yönü, y = 0 ayak) */
  function coil(g, x0, y0, x1, y1, amp, turns, wob) {
    const n = turns * 14, dx = x1 - x0, dy = y1 - y0, pts = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n, a = u * turns * TAU, w = Math.sin(u * Math.PI) * wob;
      pts.push([x0 + dx * u + Math.cos(a) * amp * .34, y0 + dy * u + Math.sin(a) * amp + w, Math.cos(a)]);
    }
    const run = (front, color, width, oy) => {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath(); let pen = false;
      for (const [x, y, z] of pts) { if ((z >= -.12) === front || Math.abs(z) < .12) { g[pen ? 'lineTo' : 'moveTo'](x, y + oy); pen = true; } else pen = false; }
      g.stroke();
    };
    g.save(); g.lineCap = g.lineJoin = 'round';
    run(false, '#8a5a0c', 3.4, 0); run(false, '#c98e1c', 2.2, 0);
    run(true, '#a86c0f', 4, .3); run(true, '#ffc62e', 3, 0); run(true, 'rgba(255,248,214,.85)', .9, -.7);
    g.restore();
  }
  function glove(g, p, row, s, env) {
    const t = s.punch, lvl = env.lvl, far = 46 + 12 * lvl, U = 8.6;
    let e = 0, sx = 1, sy = 1, kick = 0, wob = 0;
    if (t < .06) { e = far * ease(t / .06); sx = 1.22; sy = .84; }
    else if (t < .16) { const k = (t - .06) / .1; e = far * (1 + .05 * Math.sin(k * Math.PI)); sx = 1 - .34 * Math.sin(k * Math.PI); sy = 1 + .28 * Math.sin(k * Math.PI); }
    else if (t < 1.1) { const u = t - .16; e = far * Math.exp(-7.5 * u) * Math.cos(16 * u); e = Math.max(e, -6); sx = 1 + .1 * Math.exp(-7 * u) * Math.sin(38 * u); sy = 2 - sx; wob = still ? 0 : 7 * Math.exp(-6 * u) * Math.sin(44 * u); }
    if (t < .3) kick = 6 * Math.exp(-13 * t);
    const idle = still ? 0 : Math.sin(env.T * 4 + p.i) * .7, hx = 27 - kick, hy = -12, nx = hx + 12.4, ny = hy - 6.6, fx = nx + 25 + e + (t > 1 ? idle : 0), fy = ny + (t > .16 ? wob * .35 : 0);
    if (t < .06 && !still) { // hız çizgileri
      g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,246,226,.8)';
      for (const k of [-1, 0, 1]) { g.lineWidth = 2.6 - Math.abs(k); g.beginPath(); g.moveTo(fx - 16, fy + k * 9); g.lineTo(fx - 16 - 26 * (1 - t / .06) - 8, fy + k * 9); g.stroke(); }
      g.restore();
    }
    coil(g, nx, ny, fx - 8.4, fy, 5.2, 6, wob);
    put(g, 'gun', hx + 6.4, hy - 5.8, U, 1, 1, -kick * .02);
    put(g, 'fist', fx, fy, 10.6, sx, sy);
    hand(g, row, hx, hy + 2.6, 6.2);
    // Çarpma yıldızı: eldivenin ezildiği anda.
    if (t > .045 && t < .18) { const k = (t - .045) / .135; g.save(); g.translate(fx + 13, fy); g.globalAlpha = 1 - k; g.fillStyle = '#fff6da'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = (i % 2 ? 7 : 17) * (.5 + k); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
  }
  function rose(g, p, row, s, env) {
    const rate = env.rate, t = s.shot, u = clamp(t / rate, 0, 1), U = 10.4, hx = 41, hy = -19;
    // Atıştan sonra kollar titreşir, sonra ok yeniden gerilir ve gül açılır.
    const draw = t < .16 ? 0 : .5 * ease(clamp((u - .3) / .6, 0, 1)) + (still ? 0 : Math.sin(env.T * 2.6) * .02);
    const ring = t < .5 && !still ? Math.exp(-11 * t) * Math.cos(t * 62) * .17 : 0, flex = .03 + draw * .17 + ring, kick = t < .3 ? 4 * Math.exp(-14 * t) : 0;
    g.save(); g.translate(hx - kick, hy); g.rotate(-.03);
    const tip = side => { const x = -.72 * U, y = side * 2.4 * U, a = flex * side, c = Math.cos(a), q = Math.sin(a); return [x * c - y * q, x * q + y * c]; };
    const up = tip(-1), dn = tip(1), nx = -7 - draw * 22, ny = 0, sag = ring * 26;
    /* ip */
    g.lineCap = g.lineJoin = 'round';
    for (const [c, w] of [['#b98a3a', 1.9], ['#fff3cf', 1.1]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(up[0], up[1]); if (draw > .03) g.lineTo(nx, ny); else g.quadraticCurveTo(nx + sag, ny, dn[0], dn[1]); if (draw > .03) g.lineTo(dn[0], dn[1]); g.stroke(); }
    put(g, 'limbu', 0, -2, U, 1.3, 1, -flex); put(g, 'limbl', 0, 2, U, 1.3, 1, flex);
    if (draw > .03) put(g, 'arrow', nx + 16, ny, 10.2);
    put(g, 'grip', 0, 0, U);
    const k = t < .07 ? 4 : t < .2 ? 1 : clamp(Math.floor(u * 4.4), 0, 4), pop = t < .16 ? 1 + .5 * Math.sin(t / .16 * Math.PI) : 1;
    put(g, 'rose' + k, 6.4, .4, 8.6 * pop, 1, 1, still ? 0 : Math.sin(env.T * 3 + p.i) * .06 + ring);
    g.restore();
    hand(g, row, hx - kick, hy + 1, 6.2); if (draw > .1) hand(g, row, hx - kick + nx, hy + 1, 5.4);
  }

  /* ---------- parçacıklar ---------- */
  const tints = new Map();
  function tint(name, color) {
    const key = name + color;
    let c = tints.get(key);
    if (c) return c;
    if (tints.size > 70) tints.clear();
    const a = A[name]; c = document.createElement('canvas'); c.width = c.height = 48;
    const g = c.getContext('2d'), k = 46 / Math.max(a[2], a[3]), w = a[2] * k, h = a[3] * k, dr = () => g.drawImage(sheet, a[0], a[1], a[2], a[3], 24 - w / 2, 24 - h / 2, w, h);
    dr(); g.globalCompositeOperation = 'multiply'; g.fillStyle = color.slice(0, 7); g.fillRect(0, 0, 48, 48); g.globalCompositeOperation = 'destination-in'; dr();
    tints.set(key, c); return c;
  }
  const HEX = /^#[0-9a-f]{6}/i;
  /* Düz daire yerine hacimli hamur topağı: hız yönünde uzar, küçülerek söner. */
  function particle(g, q, alpha) {
    if (q.c === '#fff') q.c = '#fffaf0';
    if (!HEX.test(q.c || '')) return false;
    const pale = q.c.length > 7 || q.c === '#fffaf0', soft = q.c.length > 7, im = tint(pale ? 'puff' : 'blob', q.c), sp = Math.hypot(q.vx, q.vy), k = pale ? 0 : clamp(sp / 900, 0, .45), r = q.r * (soft ? 1.6 : pale ? .95 : 1.2) * (pale ? 1 : clamp(q.l * 5, .35, 1));
    g.save(); g.globalAlpha = soft ? alpha * parseInt(q.c.slice(7, 9), 16) / 255 * 1.4 : clamp(q.l * 6, 0, 1); g.translate(q.x, q.y); g.rotate(k > .05 ? Math.atan2(q.vy, q.vx) : q.x * .05);
    g.drawImage(im, -r * (1 + k), -r * (1 - k * .5), r * 2 * (1 + k), r * 2 * (1 - k * .5)); g.restore(); return true;
  }
  const flying = [], vines = [], trail = new Map();
  function petals(x, y, n, sp, dir) {
    for (let k = 0; k < n && flying.length < 90; k++) { const a = dir == null ? k / n * TAU : dir + (Math.random() - .5) * 1.5, v = sp * (.45 + Math.random() * .75);
      flying.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 3.4 + Math.random() * 2.6, a: Math.random() * TAU, w: (Math.random() - .5) * 9, l: .9 + Math.random() * .9, n: Math.random() < .82 ? 'petal' : 'leaf', ph: Math.random() * 6 }); }
  }
  function bloom(x, y) {
    if (!on) return;
    petals(x, y, 12, 250);
    if (vines.length > 5) vines.shift();
    vines.push({ x, y, t: 0, a: Math.random() * TAU, d: Math.random() < .5 ? 1 : -1 });
  }
  function shot(p) { if (on) petals(p.x + p.face * 34, p.y - 20, 6, 210, p.face > 0 ? -.3 : Math.PI + .3); }
  /* Sarmaşık: isabet yerinden kıvrılarak büyür, gülü açtırır, toplanır. */
  function drawVines(g) {
    for (const v of vines) {
      const grow = ease(clamp(v.t / .24, 0, 1)), fade = clamp((1.05 - v.t) / .3, 0, 1);
      g.save(); g.translate(v.x, v.y); g.globalAlpha = fade; g.lineCap = g.lineJoin = 'round';
      for (let k = 0; k < 4; k++) {
        // Eğrelti ucu gibi: köke yakın düz, uca doğru sıklaşan kıvrım.
        const base = v.a + k * 1.62 + Math.sin(v.a * 9 + k * 5) * .3, d = k % 2 ? v.d : -v.d, long = .82 + .3 * Math.abs(Math.sin(v.a * 5 + k * 3)), pts = [], n = 26; let a = base, x = Math.cos(a) * 5, y = Math.sin(a) * 5;
        for (let i = 0; i <= n * grow; i++) { const u = i / n; pts.push([x, y]); a += d * (.03 + .62 * u * u * u); const h = 3.3 * long * (1 - u * .45); x += Math.cos(a) * h; y += Math.sin(a) * h; }
        if (pts.length < 2) continue;
        for (const [c, w, o] of [['#22701b', 4.2, .5], ['#46b52b', 3.1, 0], ['rgba(214,255,170,.7)', .9, -.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y + o)); g.stroke(); }
        for (const [i, q] of [[5, 1], [9, -1], [13, 1]]) if (pts[i]) put(g, 'leaf', pts[i][0] + Math.cos(base + q * 1.1) * 4.5, pts[i][1] + Math.sin(base + q * 1.1) * 4.5, 4.8, 1, 1, base + q * 1.1);
      }
      put(g, 'rose' + clamp(Math.floor(v.t / .07), 0, 4), 0, 0, 8.5 * (.5 + grow * .6), 1, 1, v.a * .1);
      g.restore();
    }
  }
  function tick(dt, bullets, fx) {
    for (const v of vines) v.t += dt;
    while (vines.length && vines[0].t > 1.05) vines.shift();
    for (let i = flying.length - 1; i >= 0; i--) { const q = flying[i]; q.l -= dt; if (q.l <= 0) { flying.splice(i, 1); continue; }
      q.vx *= Math.pow(.14, dt); q.vy = q.vy * Math.pow(.14, dt) + 170 * dt; q.x += (q.vx + Math.sin(q.ph + q.l * 6) * 26) * dt; q.y += q.vy * dt; q.a += q.w * dt; }
    if (!on || !fx) return;
    for (const b of bullets) if (b.t === 'rose' && !b.toss) { const n = (trail.get(b.id) || 0) + dt; if (n > .035) { trail.set(b.id, 0); if (flying.length < 90) flying.push({ x: b.x - Math.sign(b.vx) * 14, y: b.y, vx: b.vx * .12, vy: (Math.random() - .5) * 50, r: 2.4 + Math.random() * 1.6, a: Math.random() * 6, w: 6, l: .5 + Math.random() * .4, n: 'petal', ph: Math.random() * 6 }); } else trail.set(b.id, n); }
    if (trail.size > 40) trail.clear();
  }
  function drawFlying(g) { for (const q of flying) { g.globalAlpha = clamp(q.l * 3, 0, 1); put(g, q.n, q.x, q.y, q.r, 1, .45 + .55 * Math.abs(Math.sin(q.a * 1.3)), q.a); } g.globalAlpha = 1; }
  function arrow(g, b) {
    const a = Math.atan2(b.vy || 0, b.vx), gr = g.createLinearGradient(-58, 0, 4, 0);
    g.save(); g.translate(b.x, b.y); g.rotate(a); gr.addColorStop(0, 'rgba(255,120,150,0)'); gr.addColorStop(1, 'rgba(255,190,205,.75)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-58, 0); g.quadraticCurveTo(-10, -7, 6, 0); g.quadraticCurveTo(-10, 7, -58, 0); g.fill();
    put(g, 'arrow', -6, 0, 12, 1, 1, still ? 0 : Math.sin(b.x * .05) * .04); g.restore();
  }

  /* ---------- Hoplak Tepe ışığı ---------- */
  let rays = null, glow = null;
  /* Küçük tuvale iç içe takozlarla çizilir, büyütülünce yumuşar (ctx.filter iOS'ta yok). */
  function raySheet() {
    if (rays) return rays;
    rays = document.createElement('canvas'); rays.width = 256; rays.height = 144;
    const g = rays.getContext('2d'), sx = 27, sy = 17, L = 300;
    g.globalCompositeOperation = 'lighter';
    for (const [a, w, o] of [[.13, .06, .5], [.31, .04, .34], [.47, .09, .56], [.68, .045, .36], [.86, .1, .5], [1.1, .05, .34], [1.3, .07, .4]]) {
      for (let k = 1; k <= 6; k++) {
        const q = w * k / 6, r = g.createRadialGradient(sx, sy, 10, sx, sy, L * .9);
        r.addColorStop(0, 'rgba(255,214,110,0)'); r.addColorStop(.1, 'rgba(255,214,110,' + o * .25 / 6 + ')'); r.addColorStop(.26, 'rgba(255,214,110,' + o * .8 / 6 + ')'); r.addColorStop(.5, 'rgba(255,220,130,' + o * .55 / 6 + ')'); r.addColorStop(1, 'rgba(255,224,150,0)');
        g.fillStyle = r; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a - q) * L, sy + Math.sin(a - q) * L); g.lineTo(sx + Math.cos(a + q) * L, sy + Math.sin(a + q) * L); g.fill();
      }
    }
    const r = g.createRadialGradient(sx, sy, 2, sx, sy, 150);
    r.addColorStop(0, 'rgba(255,190,90,.16)'); r.addColorStop(.4, 'rgba(255,200,100,.12)'); r.addColorStop(1, 'rgba(255,210,110,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 144);
    return rays;
  }
  /* Canlı parlayan yakın bölge: güneşin çevresindeki huzmeler, kenara doğru söner. */
  let near = null;
  function nearSheet() {
    if (near) return near;
    near = document.createElement('canvas'); near.width = 104; near.height = 80;
    const g = near.getContext('2d'), r = g.createRadialGradient(27, 17, 22, 27, 17, 62);
    g.drawImage(raySheet(), 0, 0); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = r; g.fillRect(0, 0, 104, 80);
    return near;
  }
  /* Arka planın bir kez boyanan kopyası: güneş huzmeleri işlenir, güneşten uzak köşe serin gölgede kalır.
     Böylece ışığın büyük kısmı kare başına ek çizim istemez. */
  let graded = null;
  function backdrop(im) {
    if (graded) return graded;
    const c = document.createElement('canvas'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight, g = c.getContext('2d');
    g.drawImage(im, 0, 0, w, h);
    const r = g.createRadialGradient(w * .22, h * .2, w * .3, w * .22, h * .2, w * 1.02);
    r.addColorStop(0, 'rgba(22,30,86,0)'); r.addColorStop(1, 'rgba(22,30,86,.42)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .72; g.drawImage(raySheet(), 0, 0, w, h);
    return graded = c;
  }
  function glowDot() {
    if (glow) return glow; glow = document.createElement('canvas'); glow.width = glow.height = 32; const g = glow.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    r.addColorStop(0, 'rgba(255,252,220,1)'); r.addColorStop(.3, 'rgba(255,240,170,.6)'); r.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return glow;
  }
  /* Arka planın üstüne, dünyanın altına: tepelerde gezen bulut gölgeleri. */
  function sky(g, w, h, T) {
    const t = still ? 0 : T; g.save();
    for (const [o, y, s, v] of [[.2, .66, .6, 13]]) { const x = ((o * w * 1.8 + t * v * w / 1000) % (w * 1.8)) - w * .4; g.globalAlpha = .2; g.drawImage(shade(), x - w * s * .5, h * (y - .09), w * s, h * .2); }
    g.restore();
  }
  /* Dünyanın üstüne: güneş huzmeleri ve ışıkta süzülen polenler. */
  function sun(g, w, h, T) {
    const t = still ? 0 : T; g.save(); g.globalCompositeOperation = 'lighter';
    g.globalAlpha = .34 + .16 * Math.sin(t * .7); g.drawImage(nearSheet(), 0, 0, w * 104 / 256, h * 80 / 144);
    const d = glowDot();
    for (let i = 0; i < 9; i++) { const k = i * 137.5, x = ((k * 7.3 + t * (9 + i % 5 * 3)) % (w + 40)) - 20, y = ((k * 3.1 + Math.sin(t * .6 + i) * 22 + t * (i % 3 - 1) * 4) % h + h) % h, r = (2.2 + i % 4) * (h / 390); g.globalAlpha = (.35 + .35 * Math.sin(t * 1.3 + i * 2.1)) * .8 + .1; g.drawImage(d, x - r, y - r, r * 2, r * 2); }
    g.restore();
  }
  /* Havadaki platformların altındaki zemine düşen gölgesi (güneş solda, gölge sağa kayar). */
  function cast(g, plats, height) {
    for (const pl of plats) {
      if (pl.ev) continue;
      const x = pl.x + pl.w / 2 + 46, y0 = height(pl, pl.x + pl.w / 2); let y = 1e9, on = null;
      for (const q of plats) { if (q === pl || q.ev || x < q.x + 40 || x > q.x + q.w - 40) continue; const h = height(q, x); if (h > y0 + 60 && h < y) { y = h; on = q; } }
      if (!on) continue;
      const w = Math.min(pl.w * .56, x - on.x, on.x + on.w - x), a = Math.atan2(height(on, x + 30) - height(on, x - 30), 60);
      g.save(); g.globalAlpha = .34 * clamp(1.25 - (y - y0) / 620, .35, 1); g.translate(x, y + 20); g.rotate(a); g.drawImage(shade(), -w, -17, w * 2, 34); g.restore();
    }
  }
  let tuft = null;
  function tufts() {
    if (tuft) return tuft;
    tuft = [[64, 48], [64, 76]].map(([w, h], flower) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.translate(32, h - 4);
      for (const k of [-1, 1, 0]) { const a = k * .5, L = k ? 9 : 12.6; put(g, 'blade', k * 6 + Math.sin(a) * L, -Math.cos(a) * L, L, k < 0 ? -1 : 1, 1, a); }
      if (flower) {
        g.lineCap = 'round'; g.strokeStyle = '#3d9a24'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-3, -30, 2, -54); g.stroke();
        for (let q = 0; q < 5; q++) { const b = q / 5 * TAU - .3; put(g, 'petal', 2 + Math.cos(b) * 7, -56 + Math.sin(b) * 7, 6.4, 1, .8, b); }
        g.drawImage(tint('blob', '#ffcf3a'), -4, -62, 12, 12);
      }
      return c;
    });
    return tuft;
  }
  /* Çimen: rüzgârla dalgalanan, oyuncu geçince yana yatan hamur sapları. */
  function grass(g, plats, height, players, T) {
    const t = still ? 0 : T;
    for (const pl of plats) {
      if (pl.ev) continue;
      const n = Math.floor(pl.w / 58);
      for (let i = 0; i < n; i++) {
        const x = pl.x + 26 + (i + .5 + Math.sin(i * 12.9 + pl.w) * .32) * ((pl.w - 52) / n), y = height(pl, x) + 3; let push = Math.sin(t * 1.9 + x * .013) * .13, low = 1;
        for (const p of players) { const dx = x - p.x, dy = Math.abs(p.y - y); if (!p.dead && dy < 34 && Math.abs(dx) < 34) { push += (dx < 0 ? -1 : 1) * (1 - Math.abs(dx) / 34) * .85; if (Math.abs(dx) < 20) low = .35 + Math.abs(dx) / 31; } }
        const k = i % 4 === 1 ? 1 : 0, im = tufts()[k], z = (.92 + Math.sin(i * 7.7 + pl.x) * .2) * .5;
        // Demet tek parçadır; rüzgâr ve basma, kökten yana yatırmayla verilir.
        g.save(); g.transform(z, 0, -Math.tan(clamp(push, -1, 1)) * z, z * low, x, y); g.drawImage(im, -32, -im.height + 4); g.restore();
      }
    }
  }

  return { load, player, shadow, heat, hand, glove, rose, arrow, particle, tick, bloom, shot, drawVines, drawFlying, sky, backdrop, sun, cast, grass, stateOf,
    get ready() { return ready; }, get on() { return on && ready; }, set on(v) { on = !!v; }, set still(v) { still = !!v; },
    has: row => row >= 0 && row < SKINS.length, reset() { states.clear(); flying.length = vines.length = 0; } };
})();
if (typeof module !== 'undefined') module.exports = SavrulLook;

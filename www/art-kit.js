'use strict';

/* Savrul! kod ile çizilmiş görsel kiti.
   Konsept sayfasındaki her parça (karakterler, yüz ifadeleri, silahlar, ikonlar,
   para, rozetler, HUD, arka planlar, harita öğeleri, tuzaklar, logo) burada
   canvas yollarıyla çizilir. Hiçbir resim dosyasına ihtiyaç duymaz.
   Hepsi parlak hamur görünümündedir: üstte açık, altta koyu degrade, koyu kontur
   ve yumuşak bir parlama. */
window.SavrulKit = (() => {
  const TAU = Math.PI * 2;
  const RM = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- renk ---------- */
  const rgbCache = new Map();
  function rgb(hex) {
    if (rgbCache.has(hex)) return rgbCache.get(hex);
    const n = parseInt(hex.slice(1), 16), v = [n >> 16, n >> 8 & 255, n & 255];
    rgbCache.set(hex, v); return v;
  }
  const mix = (hex, to, a) => 'rgb(' + rgb(hex).map((v, i) => Math.round(v + (to[i] - v) * a)).join(',') + ')';
  const lt = (hex, a) => mix(hex, [255, 250, 240], a);
  const dk = (hex, a) => mix(hex, [30, 16, 40], a);
  const alpha = (hex, a) => 'rgba(' + rgb(hex).join(',') + ',' + a + ')';

  /* ---------- temel çizim ---------- */
  function rrect(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  /* Mevcut yolu parlak hamur gibi boya. */
  function gloss(g, col, y0, y1, o = {}) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, lt(col, o.hi ?? .42)); gr.addColorStop(.42, col); gr.addColorStop(1, dk(col, o.lo ?? .32));
    g.fillStyle = gr; g.fill();
    if (o.lw !== 0) { g.lineWidth = o.lw || 2.2; g.strokeStyle = o.line || dk(col, .58); g.stroke(); }
  }
  function spec(g, x, y, rx, ry, a = .5, rot = -.5) {
    if (rx <= 0 || ry <= 0) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
  }
  function ball(g, x, y, rx, ry, col, o = {}) {
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, o.rot || 0, 0, TAU);
    const gr = g.createRadialGradient(x - rx * .35, y - ry * .45, Math.min(rx, ry) * .08, x, y, Math.max(rx, ry) * 1.08);
    gr.addColorStop(0, lt(col, o.hi ?? .45)); gr.addColorStop(.55, col); gr.addColorStop(1, dk(col, o.lo ?? .35));
    g.fillStyle = gr; g.fill();
    if (o.lw !== 0) { g.lineWidth = o.lw || 2.2; g.strokeStyle = o.line || dk(col, .58); g.stroke(); }
    if (o.spec !== false) spec(g, x - rx * .32, y - ry * .48, rx * .38, ry * .22, o.sa ?? .55);
    g.restore();
  }
  /* Kalın hamur uzuv: kontur, gövde ve üstte ince parlama. */
  function limb(g, pts, w, col, lw = 2.2) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const path = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
    path(); g.strokeStyle = dk(col, .58); g.lineWidth = w + lw * 2; g.stroke();
    path(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
    g.translate(-w * .12, -w * .18); path(); g.strokeStyle = alpha('#ffffff', .22); g.lineWidth = w * .35; g.stroke();
    g.restore();
  }
  function cyl(g, x0, x1, cy, r, col, o = {}) { // yatay silindir (namlu)
    g.save(); rrect(g, x0, cy - r, x1 - x0, r * 2, o.round ?? r * .35);
    const gr = g.createLinearGradient(0, cy - r, 0, cy + r);
    gr.addColorStop(0, lt(col, .25)); gr.addColorStop(.25, lt(col, .5)); gr.addColorStop(.55, col); gr.addColorStop(1, dk(col, .4));
    g.fillStyle = gr; g.fill(); g.lineWidth = o.lw || 2.2; g.strokeStyle = dk(col, .58); g.stroke(); g.restore();
  }
  function starPath(g, x, y, R, r, n = 5, rot = -Math.PI / 2) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath();
  }
  function heartPath(g, x, y, s) {
    g.beginPath(); g.moveTo(x, y + s * .9);
    g.bezierCurveTo(x - s * 1.25, y + s * .1, x - s * .9, y - s * 1, x, y - s * .38);
    g.bezierCurveTo(x + s * .9, y - s * 1, x + s * 1.25, y + s * .1, x, y + s * .9); g.closePath();
  }
  function text(g, t, x, y, size, fill, o = {}) {
    g.save(); g.font = (o.weight || 800) + ' ' + size + 'px "Baloo 2",system-ui,sans-serif';
    g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (o.stroke) { g.lineWidth = o.sw || size * .22; g.strokeStyle = o.stroke; g.strokeText(t, x, y); }
    g.fillStyle = fill; g.fillText(t, x, y); g.restore();
  }

  /* ======================================================================
     KARAKTERLER
     Birim sistem: boy 100 birim, ayaklar (0,0), yukarı eksi. Yüz +x'e bakar.
     ====================================================================== */
  const SKIN = '#f3b48b', INKF = '#2b1d1a';
  const HEROES = {
    cap:     { n: 'Kep', t: 'Ters kepli hızlı çocuk', skin: SKIN, shirt: '#f8c22c', pants: '#3d4272', shoe: '#33304a', hand: SKIN, team: '#e5392f' },
    goggle:  { n: 'Lale', t: 'Gözlüklü mucit kız', skin: SKIN, shirt: '#f472b6', pants: '#5a46b0', shoe: '#3b2f5c', hand: SKIN, team: '#9a4fe0' },
    soldier: { n: 'Fıstık', t: 'Yeşil kasklı asker', skin: '#e7a77d', shirt: '#5a606b', pants: '#4a4f59', shoe: '#33363e', hand: '#9bd22c', team: '#7cc63a' },
    viking:  { n: 'Bora', t: 'Boynuzlu viking', skin: '#f0a987', shirt: '#e98a2c', pants: '#7a4a2e', shoe: '#563726', hand: SKIN, team: '#e2672a' },
    astro:   { n: 'Ay', t: 'Minik astronot', skin: SKIN, shirt: '#f1f0f8', pants: '#e7e6f2', shoe: '#7f70ea', hand: '#8b7cf2', team: '#8b7cf2' },
    ninja:   { n: 'Gölge', t: 'Kırmızı bantlı ninja', skin: SKIN, shirt: '#2f3a63', pants: '#283255', shoe: '#1f2440', hand: '#2f3a63', team: '#e53a3a' },
    robot:   { n: 'Bit', t: 'Ekran yüzlü robot', skin: '#4ec9c0', shirt: '#4ec9c0', pants: '#3b4a5c', shoe: '#2b3644', hand: '#9aa6b5', team: '#2bb8ae' },
    kedi:    { n: 'Pati', t: 'Kedi kapüşonlu', skin: SKIN, shirt: '#f59e3b', pants: '#3d4272', shoe: '#33304a', hand: SKIN, team: '#f59e3b' }
  };
  const HERO_IDS = Object.keys(HEROES);
  const EXPRESSIONS = ['normal', 'laugh', 'angry', 'grin', 'wink', 'cool'];
  const EXPR_NAMES = { normal: 'Normal', laugh: 'Kahkaha', angry: 'Kızgın', grin: 'Sırıtma', wink: 'Gülme', cool: 'Havalı' };
  /* Silahı tutan ön elin konumu (birim). */
  const HAND = { x: 13, y: -28 };

  /* ---------- yüz ---------- */
  const BROW = '#3a2418';
  function eye(g, x, y, s) {
    g.fillStyle = INKF; g.beginPath(); g.ellipse(x, y, 3.3 * s, 4.4 * s, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1 * s, y - 1.7 * s, 1.25 * s, 0, TAU); g.fill();
  }
  function stroke(g, w, col, fn) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = col; g.beginPath(); fn(); g.stroke(); g.restore(); }
  function brows(g, cx, cy, tilt, col = BROW, w = 3.4) {
    // tilt>0: içe doğru çatık (kızgın)
    stroke(g, w, col, () => { g.moveTo(cx - 12, cy - 10 - tilt * .6); g.quadraticCurveTo(cx - 8, cy - 12 - tilt * .2, cx - 3.5, cy - 9 + tilt); });
    stroke(g, w, col, () => { g.moveTo(cx + 3.5, cy - 9 + tilt); g.quadraticCurveTo(cx + 8.5, cy - 12 - tilt * .2, cx + 14, cy - 10 - tilt * .6); });
  }
  function openMouth(g, x, y, w, h) {
    g.save(); g.beginPath(); g.moveTo(x - w, y - h * .25); g.quadraticCurveTo(x, y - h * .45, x + w, y - h * .25);
    g.quadraticCurveTo(x + w * .9, y + h, x, y + h); g.quadraticCurveTo(x - w * .9, y + h, x - w, y - h * .25); g.closePath();
    g.fillStyle = '#7a1f2b'; g.fill(); g.clip();
    g.fillStyle = '#fff'; g.fillRect(x - w, y - h, w * 2, h * .62);
    g.fillStyle = '#ef6b7b'; g.beginPath(); g.ellipse(x, y + h * .95, w * .6, h * .45, 0, 0, TAU); g.fill();
    g.restore();
  }
  function face(g, expr, cx, cy, o = {}) {
    const blush = o.blush !== false;
    if (blush) {
      g.fillStyle = 'rgba(240,110,110,.28)';
      g.beginPath(); g.ellipse(cx - 13, cy + 5, 4.5, 2.8, 0, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(cx + 16, cy + 5, 4.5, 2.8, 0, 0, TAU); g.fill();
    }
    const ex1 = cx - 7.5, ex2 = cy - 2, ex3 = cx + 9;
    const bc = o.brow || BROW;
    switch (expr) {
      case 'laugh':
        brows(g, cx, cy - 1, -1, bc);
        stroke(g, 2.6, INKF, () => { g.moveTo(ex1 - 3.5, ex2 + 1); g.quadraticCurveTo(ex1, ex2 - 4, ex1 + 3.5, ex2 + 1); });
        stroke(g, 2.6, INKF, () => { g.moveTo(ex3 - 3.5, ex2 + 1); g.quadraticCurveTo(ex3, ex2 - 4, ex3 + 3.5, ex2 + 1); });
        if (!o.noMouth) openMouth(g, cx + 1, cy + 8, 7, 7);
        break;
      case 'angry':
        brows(g, cx, cy, 3.2, bc, 3.8);
        eye(g, ex1, ex2 + .5, .92); eye(g, ex3, ex2 + .5, 1);
        if (!o.noMouth) { g.fillStyle = '#7a1f2b'; g.beginPath(); g.ellipse(cx + 1.5, cy + 10, 3.4, 4.2, 0, 0, TAU); g.fill();
          g.fillStyle = '#ef6b7b'; g.beginPath(); g.ellipse(cx + 1.5, cy + 12.4, 2.2, 1.6, 0, 0, TAU); g.fill(); }
        break;
      case 'grin':
        brows(g, cx, cy, 2.6, bc);
        g.save(); g.beginPath(); g.rect(cx - 20, ex2 - 1.6, 40, 12); g.clip(); eye(g, ex1, ex2, .95); eye(g, ex3, ex2, 1); g.restore();
        stroke(g, 2.4, BROW, () => { g.moveTo(ex1 - 4, ex2 - 1.6); g.lineTo(ex1 + 4, ex2 - 1.6); g.moveTo(ex3 - 4, ex2 - 1.6); g.lineTo(ex3 + 4, ex2 - 1.6); });
        if (!o.noMouth) stroke(g, 2.3, '#7a3a2a', () => { g.moveTo(cx - 4, cy + 9); g.quadraticCurveTo(cx + 3, cy + 12, cx + 8, cy + 7); });
        break;
      case 'wink':
        brows(g, cx, cy, 1.8, bc);
        stroke(g, 2.6, INKF, () => { g.moveTo(ex1 - 3.5, ex2 - 3); g.lineTo(ex1 + 3, ex2); g.lineTo(ex1 - 3.5, ex2 + 3); });
        stroke(g, 2.6, INKF, () => { g.moveTo(ex3 + 3.5, ex2 - 3); g.lineTo(ex3 - 3, ex2); g.lineTo(ex3 + 3.5, ex2 + 3); });
        if (!o.noMouth) openMouth(g, cx + 1, cy + 8, 7.5, 6.5);
        break;
      case 'cool':
        brows(g, cx, cy - 2, 1.5, bc);
        g.save(); g.fillStyle = '#1b1a22'; rrect(g, ex1 - 7, ex2 - 5.5, 12, 10, 4); g.fill(); rrect(g, ex3 - 6, ex2 - 5.5, 13, 10, 4); g.fill();
        g.fillRect(ex1 + 4, ex2 - 3.5, ex3 - ex1 - 9, 2.4);
        g.strokeStyle = '#1b1a22'; g.lineWidth = 2; g.beginPath(); g.moveTo(ex1 - 7, ex2 - 3); g.lineTo(ex1 - 16, ex2 - 4); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex1 - 4, ex2 - 2.5); g.lineTo(ex1 - 1, ex2 - 4); g.moveTo(ex3 - 3, ex2 - 2.5); g.lineTo(ex3 + 1, ex2 - 4); g.stroke();
        g.restore();
        if (!o.noMouth) stroke(g, 2.3, '#7a3a2a', () => { g.moveTo(cx - 3, cy + 9); g.quadraticCurveTo(cx + 3, cy + 12, cx + 8, cy + 7.5); });
        break;
      case 'dizzy':
        for (const x of [ex1, ex3]) stroke(g, 1.8, INKF, () => { for (let a = 0; a < 12; a += .3) { const r = a * .38; g[a ? 'lineTo' : 'moveTo'](x + Math.cos(a + (o.t || 0) * 6) * r, ex2 + Math.sin(a + (o.t || 0) * 6) * r); } });
        if (!o.noMouth) stroke(g, 2.2, '#7a3a2a', () => { g.moveTo(cx - 5, cy + 10); g.quadraticCurveTo(cx - 2, cy + 7, cx + 1, cy + 10); g.quadraticCurveTo(cx + 4, cy + 13, cx + 7, cy + 10); });
        break;
      case 'scared':
        brows(g, cx, cy - 2, -2.4, bc);
        for (const [x, s] of [[ex1, .92], [ex3, 1]]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ex2, 4.2 * s, 5 * s, 0, 0, TAU); g.fill(); g.strokeStyle = INKF; g.lineWidth = 1.2; g.stroke(); g.fillStyle = INKF; g.beginPath(); g.arc(x + .8, ex2 + .5, 1.8 * s, 0, TAU); g.fill(); }
        if (!o.noMouth) { g.fillStyle = '#7a1f2b'; g.beginPath(); g.ellipse(cx + 1.5, cy + 10, 3.2, 4.6, 0, 0, TAU); g.fill(); }
        break;
      default:
        brows(g, cx, cy, 2.2, bc);
        eye(g, ex1, ex2, .92); eye(g, ex3, ex2, 1);
        if (!o.noMouth) stroke(g, 2.2, '#7a3a2a', () => { g.moveTo(cx - 4, cy + 8.5); g.quadraticCurveTo(cx + 2, cy + 12, cx + 7.5, cy + 8); });
    }
  }
  /* Robot ekran yüzü: aynı ifadeler, parlayan çizgiler. */
  function screenFace(g, expr, cx, cy, t) {
    const c = '#7af7ff';
    g.save(); g.shadowColor = c; g.shadowBlur = 6; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 2.6; g.lineCap = 'round';
    const e = (x, y) => { rrect(g, x - 3, y - 4.5, 6, 9, 3); g.fill(); };
    const L = cx - 8, R = cx + 8, y = cy - 3;
    g.beginPath();
    if (expr === 'laugh' || expr === 'wink') { g.moveTo(L - 4, y + 1); g.lineTo(L, y - 3); g.lineTo(L + 4, y + 1); g.moveTo(R - 4, y + 1); g.lineTo(R, y - 3); g.lineTo(R + 4, y + 1); g.stroke(); }
    else if (expr === 'angry') { g.moveTo(L - 4, y - 4); g.lineTo(L + 4, y); g.moveTo(R + 4, y - 4); g.lineTo(R - 4, y); g.stroke(); e(L, y + 3); e(R, y + 3); }
    else if (expr === 'cool') { g.fillRect(L - 6, y - 3, 28, 6); }
    else if (expr === 'dizzy') { g.font = '800 10px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@', L, y); g.fillText('@', R, y); }
    else if (expr === 'scared') { g.arc(L, y, 4, 0, TAU); g.moveTo(R + 4, y); g.arc(R, y, 4, 0, TAU); g.stroke(); }
    else { const blink = (t % 3.2) < .12; if (blink) { g.moveTo(L - 3, y); g.lineTo(L + 3, y); g.moveTo(R - 3, y); g.lineTo(R + 3, y); g.stroke(); } else { e(L, y); e(R, y); } }
    g.beginPath();
    if (expr === 'laugh' || expr === 'wink') { g.moveTo(cx - 7, cy + 6); g.quadraticCurveTo(cx, cy + 14, cx + 7, cy + 6); g.closePath(); g.fill(); }
    else if (expr === 'angry' || expr === 'scared') { g.arc(cx, cy + 9, 3, 0, TAU); g.stroke(); }
    else { g.moveTo(cx - 6, cy + 7); g.quadraticCurveTo(cx, cy + 11, cx + 6, cy + 7); g.stroke(); }
    g.restore();
  }

  /* ---------- karaktere özel parçalar ---------- */
  function head(g, H, id, expr, t, back) {
    const hx = 2, hy = -64;
    if (back) { // başın arkasında kalanlar
      if (id === 'goggle') {
        ball(g, -14, -52, 22, 27, '#9a4fe0', { spec: false });
        ball(g, -22, -34, 13, 14, '#8a42d4', { spec: false });
        ball(g, -6, -36, 11, 10, '#9a4fe0', { spec: false });
      } else if (id === 'ninja') {
        const w = RM.matches ? 0 : Math.sin(t * 9) * 3;
        limb(g, [[-22, -74], [-36, -70 + w], [-48, -74 - w]], 5, '#e53a3a', 1.6);
        limb(g, [[-22, -72], [-34, -62 - w], [-44, -58 + w]], 5, '#d12f30', 1.6);
      } else if (id === 'cap') {
        g.save(); g.beginPath(); g.ellipse(-24, -66, 14, 6, -.25, 0, TAU); gloss(g, '#c92b23', -72, -60); g.restore();
      }
      return;
    }
    if (id === 'astro') {
      ball(g, hx, hy, 31, 29, '#f3f2fa', { lw: 2.4, line: '#9b97b8' });
      ball(g, -25, hy + 1, 6, 10, '#8b7cf2', { lw: 2 });
      g.save(); g.beginPath(); g.ellipse(9, hy + 1, 22, 19, 0, 0, TAU);
      const v = g.createRadialGradient(2, hy - 8, 2, 9, hy, 24); v.addColorStop(0, '#3b3d63'); v.addColorStop(.6, '#15131f'); v.addColorStop(1, '#07060c');
      g.fillStyle = v; g.fill(); g.lineWidth = 3; g.strokeStyle = '#c9c6e2'; g.stroke(); g.clip();
      spec(g, 0, hy - 10, 11, 5, .7, -.4); g.fillStyle = 'rgba(160,170,255,.18)'; g.beginPath(); g.ellipse(20, hy + 10, 9, 5, -.4, 0, TAU); g.fill();
      g.restore();
      ball(g, 31, hy + 2, 4, 7, '#8b7cf2', { lw: 1.6 });
      return;
    }
    if (id === 'robot') {
      g.save(); rrect(g, -25, -90, 54, 48, 15); gloss(g, '#4ec9c0', -90, -42, { lw: 2.4 });
      spec(g, -12, -84, 10, 4, .6, -.2);
      rrect(g, -16, -82, 40, 30, 10); g.fillStyle = '#15232d'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#2d7a76'; g.stroke(); g.restore();
      screenFace(g, expr, 5, -66, t);
      ball(g, -25, -64, 5.5, 7, '#ff9f43', { lw: 1.8 });
      g.save(); g.strokeStyle = '#6a7686'; g.lineWidth = 3; g.beginPath(); g.moveTo(2, -90); g.lineTo(2, -100); g.stroke(); g.restore();
      ball(g, 2, -102, 4.5, 4.5, '#ff9f43', { lw: 1.6 });
      return;
    }
    // ten küresi
    const skinCol = id === 'ninja' ? '#2f3a63' : id === 'kedi' ? '#f59e3b' : H.skin;
    if (id === 'kedi') {
      for (const [ex, ey, r] of [[-15, -86, -.35], [15, -88, .3]]) {
        g.save(); g.translate(ex, ey); g.rotate(r); g.beginPath(); g.moveTo(-9, 8); g.lineTo(0, -12); g.lineTo(9, 8); g.closePath(); gloss(g, '#f59e3b', -12, 8);
        g.beginPath(); g.moveTo(-4.5, 6); g.lineTo(0, -5); g.lineTo(4.5, 6); g.closePath(); g.fillStyle = '#ffb4c4'; g.fill(); g.restore();
      }
      ball(g, hx, hy, 30, 28, '#f59e3b', { lw: 2.4 });
      for (const k of [-1, 0, 1]) { g.save(); g.strokeStyle = '#d97a1e'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6 + k * 9, -90); g.lineTo(-4 + k * 9, -84); g.stroke(); g.restore(); }
      ball(g, 9, -59, 21, 18, H.skin, { lw: 1.8, spec: false });
      face(g, expr, 9, -60, { t });
      g.save(); g.strokeStyle = 'rgba(120,70,40,.55)'; g.lineWidth = 1.4; g.lineCap = 'round';
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(9 + s * 14, -52); g.lineTo(9 + s * 20, -53); g.moveTo(9 + s * 14, -49); g.lineTo(9 + s * 20, -48); g.stroke(); }
      g.restore();
      return;
    }
    ball(g, hx, hy, 27, 25.5, skinCol, { lw: 2.4 });
    if (id === 'cap' || id === 'viking') { ball(g, -19, -58, 5.2, 6.6, H.skin, { lw: 2, spec: false }); stroke(g, 1.4, dk(H.skin, .35), () => g.arc(-19, -58, 2.6, -1.2, 1.4)); }
    if (id === 'cap') {
      // saç kenarları
      g.save(); g.beginPath(); g.ellipse(-4, -70, 25, 14, -.1, Math.PI * .85, Math.PI * 2.05); g.fillStyle = '#5a3424'; g.fill(); g.restore();
      ball(g, -15, -67, 5, 4, '#5a3424', { lw: 0, spec: false });
      // kep kubbesi
      g.save(); g.beginPath(); g.moveTo(-26, -68); g.bezierCurveTo(-26, -96, 30, -98, 30, -70); g.quadraticCurveTo(2, -74, -26, -68); g.closePath();
      gloss(g, '#e5392f', -94, -68, { lw: 2.4 }); spec(g, -6, -88, 12, 5, .55, -.15);
      // ters kepin ön açıklığı (saç görünür)
      g.beginPath(); g.ellipse(16, -76, 8, 6.5, -.1, Math.PI, TAU); g.lineTo(24, -73); g.fillStyle = '#4a2a1c'; g.fill();
      g.strokeStyle = '#a8231c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(8, -72.5); g.lineTo(24, -72.5); g.stroke();
      g.restore();
      face(g, expr, 9, -58, { t });
    } else if (id === 'goggle') {
      g.save(); g.beginPath(); g.moveTo(-27, -62); g.bezierCurveTo(-30, -96, 30, -98, 30, -66); g.quadraticCurveTo(22, -78, 8, -76); g.quadraticCurveTo(-8, -78, -16, -66); g.closePath();
      gloss(g, '#9a4fe0', -96, -62, { lw: 2.2 }); spec(g, -4, -86, 12, 5, .5, -.2); g.restore();
      ball(g, 27, -58, 5, 10, '#9a4fe0', { lw: 1.8, spec: false });
      face(g, expr, 9, -57, { t, brow: '#5b2a8a' });
      g.save(); g.strokeStyle = '#d4502e'; g.lineWidth = 4; g.beginPath(); g.moveTo(-24, -76); g.quadraticCurveTo(4, -90, 28, -80); g.stroke(); g.restore();
      for (const [x, y] of [[0, -84], [17, -81]]) {
        g.save(); g.beginPath(); g.arc(x, y, 7.5, 0, TAU); const lg = g.createRadialGradient(x - 2, y - 3, 1, x, y, 8); lg.addColorStop(0, '#f4efff'); lg.addColorStop(1, '#a998f2'); g.fillStyle = lg; g.fill();
        g.lineWidth = 4.5; g.strokeStyle = '#ff7f50'; g.stroke(); g.lineWidth = 1.4; g.strokeStyle = '#b0442b'; g.beginPath(); g.arc(x, y, 9.8, 0, TAU); g.stroke(); g.restore();
      }
    } else if (id === 'soldier') {
      face(g, 'normal', 9, -57, { noMouth: true, blush: false });
      g.save(); g.beginPath(); g.moveTo(-28, -62); g.bezierCurveTo(-30, -100, 32, -100, 31, -64); g.lineTo(-28, -62); g.closePath();
      gloss(g, '#9bd22c', -98, -62, { lw: 2.4 }); spec(g, -6, -88, 13, 6, .6, -.2); g.restore();
      ball(g, -18, -60, 9, 10, '#9bd22c', { lw: 2 }); ball(g, -18, -60, 4.5, 5, '#3c4148', { lw: 0, spec: false });
      // vizör
      g.save(); rrect(g, -10, -72, 42, 19, 9); gloss(g, '#2d3038', -72, -53, { lw: 2 });
      rrect(g, -6, -69, 35, 13, 6); const vg = g.createLinearGradient(0, -69, 0, -56); vg.addColorStop(0, '#5fb3c9'); vg.addColorStop(.5, '#2a6d86'); vg.addColorStop(1, '#173d52'); g.fillStyle = vg; g.fill();
      spec(g, 4, -66, 8, 2.6, .75, 0); g.restore();
      const m = { laugh: 1, wink: 1, angry: 2, scared: 2 }[expr] || 0;
      if (m === 1) openMouth(g, 10, -47, 6, 5); else if (m === 2) { g.fillStyle = '#7a1f2b'; g.beginPath(); g.ellipse(10, -45, 3, 3.6, 0, 0, TAU); g.fill(); }
      else stroke(g, 2.2, '#7a3a2a', () => { g.moveTo(5, -48); g.quadraticCurveTo(10, -44.5, 15, -48.5); });
    } else if (id === 'viking') {
      face(g, expr, 9, -60, { noMouth: true, brow: '#c4541f', t });
      ball(g, 12, -55, 4.6, 4, '#f0a987', { lw: 1.6 });
      // sakal ve bıyık
      g.save(); g.beginPath(); g.moveTo(-14, -56); g.bezierCurveTo(-16, -30, 4, -22, 12, -26); g.bezierCurveTo(26, -28, 34, -44, 30, -56);
      g.quadraticCurveTo(22, -46, 12, -48); g.quadraticCurveTo(-2, -46, -14, -56); g.closePath(); gloss(g, '#e2672a', -56, -24, { lw: 2.2 });
      g.strokeStyle = 'rgba(150,60,20,.5)'; g.lineWidth = 1.6; g.beginPath(); for (const x of [-4, 6, 16, 24]) { g.moveTo(x, -44); g.quadraticCurveTo(x + 2, -36, x, -30); } g.stroke(); g.restore();
      ball(g, 5, -50, 8, 4.5, '#d55a22', { lw: 1.6, rot: .2 }); ball(g, 18, -50, 8, 4.5, '#d55a22', { lw: 1.6, rot: -.2 });
      if (expr === 'laugh' || expr === 'wink') openMouth(g, 12, -44, 5, 4);
      // boynuzlar
      for (const s of [-1, 1]) {
        g.save(); const bx = s < 0 ? -22 : 26; g.beginPath(); g.moveTo(bx - 5 * s, -76); g.quadraticCurveTo(bx + 4 * s, -92, bx + 4 * s, -104); g.quadraticCurveTo(bx + 14 * s, -88, bx + 8 * s, -72); g.closePath();
        gloss(g, '#f3e6c8', -104, -72, { lw: 2 }); g.restore();
      }
      g.save(); g.beginPath(); g.moveTo(-26, -70); g.bezierCurveTo(-26, -98, 30, -98, 30, -70); g.closePath(); gloss(g, '#8d93a8', -96, -70, { lw: 2.4 }); spec(g, -4, -88, 11, 5, .55, -.2);
      rrect(g, -28, -75, 60, 9, 4.5); gloss(g, '#6f7488', -75, -66, { lw: 2 });
      g.fillStyle = '#c9ccd8'; for (const x of [-18, -4, 10, 24]) { g.beginPath(); g.arc(x, -70.5, 1.8, 0, TAU); g.fill(); }
      rrect(g, 0, -96, 6, 22, 3); gloss(g, '#7a8094', -96, -74, { lw: 1.6 }); g.restore();
    } else if (id === 'ninja') {
      g.save(); g.beginPath(); g.ellipse(hx, hy, 27, 25.5, 0, 0, TAU); g.clip();
      rrect(g, -12, -68, 46, 17, 8); g.fillStyle = H.skin; g.fill(); g.lineWidth = 1.6; g.strokeStyle = dk(H.skin, .5); g.stroke(); g.restore();
      face(g, expr, 9, -57, { noMouth: true, blush: false });
      g.save(); rrect(g, -27, -80, 58, 8, 4); gloss(g, '#e53a3a', -80, -72, { lw: 1.8 }); g.fillStyle = '#c9ccd8'; rrect(g, 10, -79, 10, 6, 2); g.fill(); g.restore();
    }
  }
  function torso(g, H, id) {
    g.save(); g.beginPath(); g.moveTo(-15, -44); g.lineTo(15, -44); g.quadraticCurveTo(19, -44, 19, -38); g.lineTo(20, -20); g.quadraticCurveTo(20, -14, 14, -14);
    g.lineTo(-14, -14); g.quadraticCurveTo(-20, -14, -20, -20); g.lineTo(-19, -38); g.quadraticCurveTo(-19, -44, -15, -44); g.closePath();
    gloss(g, H.shirt, -44, -14, { lw: 2.4 });
    g.clip();
    if (id === 'cap') {
      g.fillStyle = 'rgba(190,120,10,.35)'; rrect(g, -10, -29, 22, 9, 4); g.fill();
      g.strokeStyle = '#fff6e2'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(2, -42); g.lineTo(1, -33); g.moveTo(9, -42); g.lineTo(10, -34); g.stroke();
    } else if (id === 'goggle') {
      rrect(g, -12, -36, 26, 24, 4); gloss(g, '#6d3fc4', -36, -12, { lw: 1.8 });
      g.strokeStyle = '#4b2a8f'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, -36); g.lineTo(-12, -46); g.moveTo(12, -36); g.lineTo(13, -46); g.stroke();
      g.fillStyle = '#f9d55a'; g.beginPath(); g.arc(-8, -33, 1.8, 0, TAU); g.arc(10, -33, 1.8, 0, TAU); g.fill();
      g.fillStyle = '#e65aa0'; g.fillRect(-20, -21, 40, 3);
    } else if (id === 'soldier') {
      g.fillStyle = '#4a4f59'; rrect(g, -15, -32, 12, 10, 3); g.fill(); rrect(g, 5, -32, 12, 10, 3); g.fill();
      g.fillStyle = '#3a3e46'; g.fillRect(-20, -21, 40, 5); rrect(g, -3, -22, 8, 7, 2); g.fillStyle = '#9bd22c'; g.fill();
    } else if (id === 'viking') {
      g.fillStyle = '#6b3e22'; g.fillRect(-20, -23, 40, 6); rrect(g, -1, -24, 9, 8, 2); g.fillStyle = '#f3c13a'; g.fill();
      g.fillStyle = 'rgba(120,60,20,.25)'; g.fillRect(-20, -44, 40, 6);
    } else if (id === 'astro') {
      rrect(g, -5, -36, 15, 10, 3); gloss(g, '#b9afff', -36, -26, { lw: 1.6 });
      g.fillStyle = '#f36b6b'; g.beginPath(); g.arc(-1, -31, 1.6, 0, TAU); g.fill(); g.fillStyle = '#5fd18d'; g.beginPath(); g.arc(4, -31, 1.6, 0, TAU); g.fill();
      g.fillStyle = '#8b7cf2'; g.fillRect(-20, -20, 40, 4);
    } else if (id === 'ninja') {
      g.fillStyle = '#e53a3a'; g.fillRect(-20, -23, 40, 6);
      g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -44); g.lineTo(6, -24); g.stroke();
    } else if (id === 'robot') {
      rrect(g, -8, -38, 18, 14, 4); g.fillStyle = '#2b3d4f'; g.fill();
      ['#ff9f43', '#7af7ff', '#ff5d7a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(-3 + i * 6, -31, 2, 0, TAU); g.fill(); });
      g.fillStyle = '#3b4a5c'; g.fillRect(-20, -20, 40, 4);
    } else if (id === 'kedi') {
      g.fillStyle = '#fff1dc'; g.beginPath(); g.ellipse(2, -24, 11, 13, 0, 0, TAU); g.fill();
      g.strokeStyle = '#d97a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(-19, -32); g.lineTo(-12, -32); g.moveTo(-19, -24); g.lineTo(-13, -24); g.stroke();
    }
    g.restore();
    if (id === 'cap') { g.save(); g.beginPath(); g.ellipse(-4, -44, 15, 5.5, 0, 0, TAU); gloss(g, '#f0b320', -49, -39, { lw: 2 }); g.restore(); }
    if (id === 'astro') { g.save(); g.beginPath(); g.ellipse(2, -44, 16, 5, 0, 0, TAU); gloss(g, '#8b7cf2', -49, -39, { lw: 2 }); g.restore(); }
    if (id === 'soldier') { ball(g, -17, -40, 7, 6, '#9bd22c', { lw: 1.8 }); }
  }
  function tail(g, id, t) {
    if (id !== 'kedi') return;
    const w = RM.matches ? 0 : Math.sin(t * 4) * 4;
    limb(g, [[-14, -22], [-28, -26], [-34, -40 + w], [-30, -50 + w]], 7, '#f59e3b', 2);
  }
  function legs(g, H, pose) {
    const { la, lb, liftA, liftB, tuck } = pose;
    const leg = (x, dx, lift) => {
      const top = -18, foot = -4 - lift - tuck;
      g.save(); rrect(g, x - 5.5 + dx * .4, top, 11, foot - top + 2, 4); gloss(g, H.pants, top, foot, { lw: 2.2 }); g.restore();
      g.save(); g.beginPath(); g.ellipse(x + dx + 2.5, foot + 1, 8.5, 5, 0, 0, TAU); gloss(g, H.shoe, foot - 4, foot + 6, { lw: 2.2 });
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + dx - 5, foot + 3, 15, 1.6); g.restore();
    };
    leg(-7, lb, liftB); leg(7, la, liftA);
  }
  function arm(g, H, from, to) { limb(g, [from, to], 8.5, H.id === 'astro' || H.id === 'robot' || H.id === 'soldier' || H.id === 'ninja' ? H.shirt : H.shirt, 2.2); ball(g, to[0], to[1], 5.6, 5.4, H.hand, { lw: 2 }); }

  /* Ana karakter çizici.
     o.pose: idle | walk | air | jump | dizzy | fall | cheer, o.phase: yürüyüş fazı,
     o.expr: ifade, o.weapon(g): silahı (birim koordinatta, ön el HAND noktasında) çizen işlev. */
  function hero(g, id, x, y, size, o = {}) {
    const H = HEROES[id] || HEROES.cap; H.id = id in HEROES ? id : 'cap';
    const t = o.time || 0, pose = o.pose || 'idle', ph = o.phase || 0, still = RM.matches;
    let expr = o.expr || (pose === 'dizzy' ? 'dizzy' : pose === 'fall' ? 'scared' : 'normal');
    const P = { la: 0, lb: 0, liftA: 0, liftB: 0, tuck: 0, bob: 0, tilt: 0 };
    if (pose === 'walk') { const s = Math.sin(ph), c = Math.cos(ph); P.la = s * 7; P.lb = -s * 7; P.liftA = Math.max(0, c) * 3; P.liftB = Math.max(0, -c) * 3; P.bob = -Math.abs(c) * 2; }
    else if (pose === 'air' || pose === 'jump') { P.tuck = pose === 'jump' ? 6 : 3; P.la = 4; P.lb = -3; P.bob = -2; }
    else if (pose === 'fall') { P.la = 3 * Math.sin(t * 18); P.lb = -P.la; }
    else if (pose === 'dizzy') { P.tilt = still ? 0 : Math.sin(t * 7) * .1; }
    else if (pose === 'cheer') { P.bob = still ? 0 : -Math.abs(Math.sin(t * 7)) * 6; P.tuck = -P.bob * .5; }
    else if (!still) P.bob = Math.sin(t * 4.2) * .8;
    const u = size / 100;
    g.save(); g.translate(x, y); g.scale(u, u); g.lineJoin = 'round'; g.lineCap = 'round';
    legs(g, H, P);
    g.translate(0, P.bob);
    tail(g, H.id, t);
    head(g, H, H.id, expr, t, true);
    const armsUp = pose === 'fall' || pose === 'cheer';
    const hasW = !!o.weapon && !armsUp;
    const sB = [-11, -39], sF = [9, -39];
    const wave = still ? 0 : Math.sin(t * 16) * 4;
    // arka kol
    if (armsUp) arm(g, H, sB, [-20, -62 + wave]);
    else if (hasW) arm(g, H, sB, [HAND.x + 12, HAND.y - 3]);
    else arm(g, H, sB, [-19, -22 + (pose === 'walk' ? Math.sin(ph) * 3 : 0)]);
    torso(g, H, H.id);
    g.save(); g.translate(2, -44); g.rotate(P.tilt); g.translate(-2, 44);
    head(g, H, H.id, expr, t, false);
    g.restore();
    if (hasW) o.weapon(g, HAND.x, HAND.y);
    if (armsUp) arm(g, H, sF, [21, -62 - wave]);
    else if (hasW) arm(g, H, sF, [HAND.x, HAND.y]);
    else arm(g, H, sF, [19, -22 - (pose === 'walk' ? Math.sin(ph) * 3 : 0)]);
    g.restore();
  }
  /* Sadece kafa (profil kartı, uygulama ikonu, ifade listeleri). */
  function heroHead(g, id, x, y, size, expr = 'normal', t = 0) {
    const H = HEROES[id] || HEROES.cap; H.id = id in HEROES ? id : 'cap';
    const u = size / 70; g.save(); g.translate(x, y); g.scale(u, u); g.translate(-3, 64); g.lineJoin = 'round'; g.lineCap = 'round';
    head(g, H, H.id, expr, t, true); head(g, H, H.id, expr, t, false); g.restore();
  }

  /* ======================================================================
     SİLAHLAR — yerel birim: namlu +x'e, boy 0..100, kabza noktası grip.
     ====================================================================== */
  function grip(g, x, y, col, len = 22, tilt = -.18) {
    g.save(); g.translate(x, y); g.rotate(tilt);
    rrect(g, -6, -4, 13, len, 5); gloss(g, col, -4, len, { lw: 2.2 });
    g.beginPath(); g.moveTo(8, 2); g.quadraticCurveTo(15, 3, 13, 11); g.lineWidth = 2.6; g.strokeStyle = dk(col, .5); g.stroke();
    g.restore();
  }
  function muzzle(g, x, cy, ry, col, bore) {
    g.save(); g.beginPath(); g.ellipse(x, cy, ry * .38, ry, 0, 0, TAU); gloss(g, col, cy - ry, cy + ry, { lw: 2.2, hi: .55 });
    g.beginPath(); g.ellipse(x + .5, cy, ry * .2, ry * .62, 0, 0, TAU); g.fillStyle = bore; g.fill(); g.restore();
  }
  const WEAPONS = {
    pistol: { n: 'Hamur Blaster', grip: [26, 8], ring: [64, -1, 28], tip: [94, -1], bat: [22, -2],
      draw(g) {
        grip(g, 26, 6, '#f6a821');
        g.save(); g.beginPath(); g.ellipse(8, -2, 8, 12, 0, 0, TAU); gloss(g, '#2b86d6', -14, 10); g.restore();
        g.save(); rrect(g, 6, -14, 50, 24, 11); gloss(g, '#38a3ec', -14, 10); spec(g, 22, -9, 14, 3.5, .6, 0);
        rrect(g, 16, -3, 22, 6, 3); g.fillStyle = '#8a5cf0'; g.fill(); g.restore();
        g.save(); rrect(g, 20, -22, 13, 9, 4); gloss(g, '#f6c431', -22, -13); g.restore();
        cyl(g, 50, 92, -1, 14, '#f47a2a'); spec(g, 66, -9, 12, 3, .65, 0);
        muzzle(g, 92, -1, 14, '#ff9a4a', '#7b3fd8');
      } },
    smg: { n: 'Hamur Gatling', grip: [26, 10], ring: [56, -1, 30], tip: [96, -1], bat: [32, 4],
      draw(g) {
        grip(g, 26, 8, '#e3a514');
        g.save(); g.lineWidth = 6; g.strokeStyle = '#6b6f7d'; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, -14); g.lineTo(20, -27); g.lineTo(46, -27); g.lineTo(50, -14); g.stroke();
        g.lineWidth = 2.4; g.strokeStyle = '#9aa0ae'; g.beginPath(); g.moveTo(21, -28.5); g.lineTo(45, -28.5); g.stroke(); g.restore();
        g.save(); rrect(g, 4, -16, 58, 30, 12); gloss(g, '#f7c22e', -16, 14); spec(g, 20, -10, 14, 3.5, .6, 0);
        rrect(g, 10, -4, 10, 8, 3); g.fillStyle = '#f08a24'; g.fill(); g.restore();
        g.save(); g.beginPath(); g.ellipse(4, -1, 7, 13, 0, 0, TAU); gloss(g, '#6b6f7d', -14, 12); g.restore();
        cyl(g, 60, 90, -1, 13, '#5d6270', { round: 3 });
        g.save(); g.strokeStyle = '#3f434e'; g.lineWidth = 1.6; for (const yy of [-8, -3, 2, 7]) { g.beginPath(); g.moveTo(62, yy); g.lineTo(88, yy); g.stroke(); } g.restore();
        g.save(); g.beginPath(); g.ellipse(90, -1, 6, 15, 0, 0, TAU); gloss(g, '#7b8090', -16, 14);
        g.fillStyle = '#2a2d35'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.ellipse(90 + Math.cos(a) * 2.6, -1 + Math.sin(a) * 9, 1.8, 2.8, 0, 0, TAU); g.fill(); } g.restore();
      } },
    shot: { n: 'Kalp Saçar', grip: [22, 10], ring: [72, -2, 26], tip: [92, -2], bat: [16, -4],
      draw(g) {
        grip(g, 22, 8, '#a34fe6');
        g.save(); g.lineWidth = 6; g.strokeStyle = '#8a3dd0'; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, -15); g.lineTo(18, -26); g.lineTo(36, -26); g.lineTo(40, -15); g.stroke(); g.restore();
        g.save(); g.beginPath(); g.ellipse(24, -2, 26, 17, 0, 0, TAU); gloss(g, '#a34fe6', -19, 15); spec(g, 16, -11, 12, 4, .6, -.1); g.restore();
        g.save(); rrect(g, 12, -4, 10, 6, 3); g.fillStyle = '#f9c843'; g.fill(); g.restore();
        cyl(g, 44, 80, -2, 15, '#f7c6a0'); spec(g, 58, -11, 10, 3, .7, 0);
        g.save(); heartPath(g, 61, -2, 6.5); g.fillStyle = '#f9c843'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#c98f12'; g.stroke(); g.restore();
        cyl(g, 78, 88, -2, 12, '#e2449c', { round: 4 }); muzzle(g, 88, -2, 12, '#f06bb4', '#5b1f62');
      } },
    rocket: { n: 'Roketatar', grip: [26, 10], ring: [48, -1, 30], tip: [100, -1], bat: [16, 2],
      draw(g) {
        grip(g, 26, 8, '#c22a22');
        g.save(); g.lineWidth = 6; g.strokeStyle = '#6b6f7d'; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, -14); g.lineTo(26, -24); g.lineTo(46, -24); g.lineTo(50, -14); g.stroke(); g.restore();
        cyl(g, 0, 68, -1, 14, '#e8392f', { round: 9 }); spec(g, 22, -9, 16, 3.5, .6, 0);
        g.save(); g.fillStyle = '#f4f1ee'; for (const x of [10, 56]) { rrect(g, x, -15, 6, 28, 2); g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#b8b0aa'; g.stroke(); } g.restore();
        g.save(); g.beginPath(); g.moveTo(66, -16); g.bezierCurveTo(86, -16, 100, -6, 102, -1); g.bezierCurveTo(100, 4, 86, 14, 66, 14); g.closePath(); gloss(g, '#f5f2ee', -16, 14, { line: '#a9a19b' });
        g.clip(); g.fillStyle = '#e8392f'; g.beginPath(); g.ellipse(102, -1, 13, 16, 0, 0, TAU); g.fill(); g.restore();
        spec(g, 80, -9, 8, 3, .7, 0);
        g.save(); rrect(g, 30, 6, 14, 10, 3); gloss(g, '#9aa0ae', 6, 16, { lw: 1.6 }); g.restore();
      } },
    glove: { n: 'Yaylı Eldiven', grip: [14, 8], ring: [24, -1, 22], tip: [92, -2], bat: [12, -3],
      draw(g, o = {}) {
        const ext = o.ext || 0;
        grip(g, 14, 6, '#2b86d6', 20, -.1);
        cyl(g, 0, 32, -1, 11, '#38a3ec', { round: 6 });
        g.save(); g.strokeStyle = '#8f96a5'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); const L = 26 + ext;
        for (let k = 0; k <= 8; k++) { const x = 32 + k * L / 8, yy = k % 2 ? -8 : 6; g[k ? 'lineTo' : 'moveTo'](x, yy); } g.stroke(); g.restore();
        const gx = 58 + ext;
        g.save(); rrect(g, gx, -9, 8, 16, 3); gloss(g, '#f4f1ee', -9, 7, { lw: 1.8 }); g.restore();
        ball(g, gx + 24, -2, 18, 16, '#e5392f'); ball(g, gx + 13, -13, 7.5, 6.5, '#e5392f', { lw: 1.8 });
        g.save(); g.strokeStyle = '#a8231c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(gx + 20, -12); g.quadraticCurveTo(gx + 26, -2, gx + 20, 10); g.stroke(); g.restore();
      } },
    cannon: { n: 'Balon Topu', grip: [30, 12], ring: [62, -1, 32], tip: [98, -1], bat: [20, 4],
      draw(g) {
        grip(g, 30, 10, '#5da626');
        g.save(); rrect(g, 30, 8, 9, 8, 3); g.fillStyle = '#f6a821'; g.fill(); g.restore();
        cyl(g, 0, 92, -1, 15, '#7cc63a', { round: 10 }); spec(g, 30, -10, 20, 3.5, .6, 0);
        g.save(); g.fillStyle = 'rgba(40,90,20,.35)'; for (const x of [18, 50, 74]) { rrect(g, x, -16, 5, 30, 2); g.fill(); } g.restore();
        g.save(); rrect(g, 20, -24, 12, 9, 3); gloss(g, '#f6a821', -24, -15, { lw: 1.6 }); g.restore();
        g.save(); g.beginPath(); g.ellipse(-1, -1, 6, 14, 0, 0, TAU); gloss(g, '#5d6270', -15, 13); g.restore();
        muzzle(g, 94, -1, 18, '#6b7080', '#1f2228');
      } },
    frost: { n: 'Buz Atar', grip: [24, 10], ring: [60, -1, 24], tip: [94, -1], bat: [14, -2],
      draw(g) {
        grip(g, 24, 8, '#2b8fd0');
        g.save(); rrect(g, 4, -12, 54, 22, 10); gloss(g, '#5ec8f2', -12, 10); spec(g, 18, -7, 12, 3, .6, 0); g.restore();
        g.save(); rrect(g, 12, -30, 30, 16, 8); const tg = g.createLinearGradient(0, -30, 0, -14); tg.addColorStop(0, '#f2fdff'); tg.addColorStop(1, '#8fe3ff'); g.fillStyle = tg; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3a9fd0'; g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; g.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.moveTo(27 - Math.cos(a) * 5, -22 - Math.sin(a) * 5); g.lineTo(27 + Math.cos(a) * 5, -22 + Math.sin(a) * 5); } g.stroke(); g.restore();
        g.save(); g.beginPath(); g.moveTo(54, -11); g.lineTo(86, -7); g.lineTo(86, 5); g.lineTo(54, 9); g.closePath(); gloss(g, '#e8fbff', -11, 9, { line: '#5aa9d6' }); g.restore();
        g.save(); g.fillStyle = '#c9f3ff'; g.strokeStyle = '#5aa9d6'; g.lineWidth = 1.4; for (const [x, s] of [[64, -1], [74, -1], [68, 1]]) { g.beginPath(); g.moveTo(x - 3, s < 0 ? -9 : 7); g.lineTo(x, s < 0 ? -17 : 15); g.lineTo(x + 3, s < 0 ? -8 : 6); g.closePath(); g.fill(); g.stroke(); } g.restore();
        muzzle(g, 88, -1, 9, '#2b8fd0', '#0f3d5c');
      } },
    mine: { n: 'Yapışkan Bomba', grip: [22, 10], ring: [58, -1, 26], tip: [84, -1], bat: [14, 4],
      draw(g, o = {}) {
        grip(g, 22, 8, '#d94b8c');
        g.save(); g.beginPath(); g.ellipse(26, -1, 27, 16, 0, 0, TAU); gloss(g, '#ff6fae', -17, 15); spec(g, 18, -9, 12, 4, .6, -.1); g.restore();
        cyl(g, 48, 80, -1, 13, '#d94b8c', { round: 6 }); muzzle(g, 82, -1, 14, '#ff8cc0', '#4a1a35');
        ball(g, 26, -22, 9, 9, '#3b2f4a', { lw: 1.8 });
        g.save(); g.strokeStyle = '#8b6b4a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(30, -30); g.quadraticCurveTo(35, -36, 38, -33); g.stroke(); g.restore();
        if (!RM.matches) { g.save(); g.globalAlpha = .6 + .4 * Math.sin((o.t || 0) * 20); starPath(g, 39, -34, 4.5, 2, 5); g.fillStyle = '#ffd43b'; g.fill(); g.restore(); }
      } }
  };
  const WEAPON_IDS = Object.keys(WEAPONS);
  /* Görüntü kutusu: x -6..106, y -40..32 (silah resimleri için). */
  const BOX = { x0: -6, y0: -40, w: 112, h: 72 };
  function weapon(g, id, gx, gy, len, o = {}) {
    const d = WEAPONS[id] || WEAPONS.pistol;
    g.save(); g.translate(gx, gy); g.scale(len / 100, len / 100); g.translate(-d.grip[0], -d.grip[1]); g.lineJoin = 'round'; g.lineCap = 'round';
    d.draw(g, o); g.restore();
  }
  /* Kutudaki kesirli konumlar (yükseltme süsleri için). */
  function anchorOf(id) {
    const d = WEAPONS[id]; const fx = v => (v - BOX.x0) / BOX.w, fy = v => (v - BOX.y0) / BOX.h;
    return { ring: [fx(d.ring[0]), fy(d.ring[1]), d.ring[2] / BOX.h], tip: [fx(d.tip[0]), fy(d.tip[1])], bat: [fx(d.bat[0]), fy(d.bat[1])], grip: [fx(d.grip[0]), fy(d.grip[1])] };
  }

  /* ---------- mermiler ---------- */
  function bullet(g, type, x, y, vx, vy, t, lvl = 0) {
    const dir = vx < 0 ? -1 : 1, glow = ['', '#f08a24', '#e23b36', '#f3c13a'][lvl];
    g.save(); g.translate(x, y);
    if (glow) { const gr = g.createRadialGradient(0, 0, 1, 0, 0, 16 + lvl * 4); gr.addColorStop(0, alpha(glow === '#f3c13a' ? '#ffe07a' : glow, .65)); gr.addColorStop(1, alpha(glow, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 16 + lvl * 4, 0, TAU); g.fill(); }
    switch (type) {
      case 'smg': ball(g, 0, 0, 5, 4.4, '#f7c22e', { lw: 1.4 }); break;
      case 'shot': g.rotate(t * 8); heartPath(g, 0, 0, 6.5); gloss(g, '#f06bb4', -7, 7, { lw: 1.4 }); break;
      case 'rocket': g.scale(dir, 1); g.rotate(Math.atan2(vy || 0, Math.abs(vx || 1)));
        g.beginPath(); g.moveTo(-14, -5); g.lineTo(-18, -9); g.lineTo(-12, -5); g.moveTo(-14, 5); g.lineTo(-18, 9); g.lineTo(-12, 5); g.fillStyle = '#9aa0ae'; g.fill();
        cyl(g, -16, 6, 0, 6, '#e8392f', { round: 3, lw: 1.4 }); g.beginPath(); g.moveTo(5, -6); g.quadraticCurveTo(16, -3, 17, 0); g.quadraticCurveTo(16, 3, 5, 6); g.closePath(); gloss(g, '#f5f2ee', -6, 6, { lw: 1.4 });
        break;
      case 'cannon': ball(g, 0, 0, 12, 12, '#7cc63a', { lw: 2 }); g.strokeStyle = 'rgba(40,90,20,.45)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8, t * 6, t * 6 + 2); g.stroke(); break;
      case 'frost': g.rotate(Math.atan2(vy || 0, vx || 1)); g.beginPath(); g.moveTo(11, 0); g.lineTo(0, -5); g.lineTo(-9, 0); g.lineTo(0, 5); g.closePath(); gloss(g, '#bff2ff', -5, 5, { line: '#3a9fd0', lw: 1.4 }); break;
      case 'mine': ball(g, 0, 0, 8, 8, '#ff6fae', { lw: 1.6 }); g.fillStyle = '#3b2f4a'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); break;
      default: ball(g, 0, 0, 7, 7, '#f47a2a', { lw: 1.6 });
    }
    g.restore();
  }

  /* ======================================================================
     İKONLAR (s = kutu boyu, merkez x,y)
     ====================================================================== */
  function icon(g, name, x, y, s, o = {}) {
    const k = s / 40; g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
    const C = o.color;
    switch (name) {
      case 'trophy':
        g.save(); g.lineWidth = 4; g.strokeStyle = '#e0a20e'; g.beginPath(); g.arc(-12, -7, 6, Math.PI * .5, Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(12, -7, 6, -Math.PI * .6, Math.PI * .5); g.stroke(); g.restore();
        g.beginPath(); g.moveTo(-12, -15); g.lineTo(12, -15); g.quadraticCurveTo(12, 6, 0, 7); g.quadraticCurveTo(-12, 6, -12, -15); g.closePath(); gloss(g, '#f9c62b', -15, 7);
        rrect(g, -3, 6, 6, 6, 1); gloss(g, '#e9a815', 6, 12, { lw: 1.4 }); rrect(g, -10, 11, 20, 7, 3); gloss(g, '#f9c62b', 11, 18);
        starPath(g, 0, -5, 5, 2.2); g.fillStyle = '#fff4c2'; g.fill(); break;
      case 'star': starPath(g, 0, 1, 17, 8.5); gloss(g, C || '#fbc531', -16, 18); spec(g, -4, -5, 5, 3, .7); break;
      case 'crown': g.beginPath(); g.moveTo(-16, 10); g.lineTo(-18, -10); g.lineTo(-8, -1); g.lineTo(0, -15); g.lineTo(8, -1); g.lineTo(18, -10); g.lineTo(16, 10); g.closePath(); gloss(g, C || '#f9c62b', -15, 10);
        for (const [cx, cy, c] of [[0, 3, '#e5392f'], [-9, 4, '#3aa0f0'], [9, 4, '#5cc25b']]) ball(g, cx, cy, 2.8, 2.8, c, { lw: 1 }); break;
      case 'skull': ball(g, 0, -3, 15, 13, '#f3efe6', { line: '#8a8070' }); rrect(g, -8, 6, 16, 9, 3); gloss(g, '#f3efe6', 6, 15, { line: '#8a8070' });
        g.fillStyle = '#2c2630'; g.beginPath(); g.ellipse(-6, -2, 4.4, 4.8, 0, 0, TAU); g.ellipse(6, -2, 4.4, 4.8, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(0, 3); g.lineTo(-2, 7); g.lineTo(2, 7); g.fill();
        g.fillRect(-4, 9, 1.6, 6); g.fillRect(0, 9, 1.6, 6); g.fillRect(3.4, 9, 1.6, 6); break;
      case 'target': for (const [r, c] of [[17, '#e5392f'], [12, '#fff6ea'], [7, '#e5392f'], [3, '#fff6ea']]) ball(g, 0, 0, r, r, c, { lw: 1.6, spec: r === 17 }); break;
      case 'people': ball(g, 7, -7, 7, 7, '#b9a6ff', { lw: 1.6 }); g.beginPath(); g.ellipse(7, 11, 11, 9, 0, Math.PI, TAU); gloss(g, '#b9a6ff', 2, 11, { lw: 1.6 });
        ball(g, -6, -5, 8, 8, '#ffffff', { lw: 1.6, line: '#8f7fe0' }); g.beginPath(); g.ellipse(-6, 14, 13, 10, 0, Math.PI, TAU); gloss(g, '#ffffff', 4, 14, { lw: 1.6, line: '#8f7fe0' }); break;
      case 'mail': rrect(g, -17, -11, 34, 24, 5); gloss(g, '#f5f2ff', -11, 13, { line: '#8f7fe0' }); g.beginPath(); g.moveTo(-15, -8); g.lineTo(0, 4); g.lineTo(15, -8); g.lineWidth = 2.4; g.strokeStyle = '#8f7fe0'; g.stroke(); break;
      case 'gift': rrect(g, -15, -4, 30, 20, 3); gloss(g, '#5cc25b', -4, 16); rrect(g, -17, -11, 34, 9, 3); gloss(g, '#6fd36e', -11, -2);
        g.fillStyle = '#e5392f'; g.fillRect(-3, -11, 6, 27); g.beginPath(); g.ellipse(-6, -14, 6, 4, -.5, 0, TAU); g.ellipse(6, -14, 6, 4, .5, 0, TAU); g.fill(); break;
      case 'alert': ball(g, 0, 0, 16, 16, '#ef3b3b', { lw: 2 }); text(g, '!', 0, 1.5, 24, '#fff'); break;
      case 'gear': {
        g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 13 : 17.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
        gloss(g, C || '#e9ecf5', -17, 17, { line: '#7a7f99' }); ball(g, 0, 0, 6, 6, '#7a7f99', { lw: 0, spec: false }); break; }
      case 'calendar': rrect(g, -16, -12, 32, 28, 5); gloss(g, '#ffffff', -12, 16, { line: '#a9a6c0' }); rrect(g, -16, -12, 32, 9, 4); gloss(g, '#ef4b4b', -12, -3, { lw: 1.4 });
        for (const x of [-9, 9]) { rrect(g, x - 2, -17, 4, 8, 2); gloss(g, '#6b6f7d', -17, -9, { lw: 1 }); }
        g.fillStyle = '#3b3550'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-7 + (i % 2) * 14, 2 + (i >> 1) * 7, 2.6, 0, TAU); g.fill(); } break;
      case 'tasks': rrect(g, -15, -14, 30, 31, 5); gloss(g, '#ffe7b8', -14, 17, { line: '#c98f3a' }); rrect(g, -15, -14, 30, 8, 4); gloss(g, '#ef4b4b', -14, -6, { lw: 1.4 });
        g.lineWidth = 5; g.strokeStyle = '#2e9a46'; g.beginPath(); g.moveTo(-7, 3); g.lineTo(-1, 9); g.lineTo(9, -3); g.stroke(); break;
      case 'wrench': g.save(); g.rotate(-.75); rrect(g, -3.5, -6, 7, 26, 3.5); gloss(g, '#e9ecf5', -6, 20, { line: '#7a7f99' });
        g.beginPath(); g.arc(0, -11, 9, 0, TAU); gloss(g, '#e9ecf5', -20, -2, { line: '#7a7f99' }); g.fillStyle = '#4f4a8a'; g.fillRect(-3.5, -22, 7, 10); g.restore(); break;
      case 'smile': ball(g, 0, 0, 16, 16, '#ffffff', { line: '#a9a6c0' }); g.fillStyle = '#3b3550'; g.beginPath(); g.ellipse(-5.5, -4, 2.2, 3, 0, 0, TAU); g.ellipse(5.5, -4, 2.2, 3, 0, 0, TAU); g.fill();
        g.lineWidth = 2.6; g.strokeStyle = '#3b3550'; g.beginPath(); g.arc(0, 1, 8, .35, Math.PI - .35); g.stroke(); break;
      case 'gun': g.save(); g.translate(-18, 2); g.scale(.36, .36); WEAPONS.pistol.draw(g); g.restore(); break;
      case 'bars': for (const [x, h] of [[-12, 14], [0, 26], [12, 19]]) { rrect(g, x - 4.5, 14 - h, 9, h, 3); gloss(g, '#ffffff', 14 - h, 14, { line: '#a9a6c0' }); } break;
      case 'play': g.beginPath(); g.moveTo(-10, -15); g.lineTo(15, 0); g.lineTo(-10, 15); g.closePath(); g.lineJoin = 'round'; gloss(g, C || '#8a4a0c', -15, 15, { lw: 3, line: dk(C || '#8a4a0c', .3) }); break;
      case 'plus': g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.moveTo(0, -10); g.lineTo(0, 10); g.stroke(); break;
      case 'close': g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-9, -9); g.lineTo(9, 9); g.moveTo(9, -9); g.lineTo(-9, 9); g.stroke(); break;
      case 'left': case 'right': g.scale(name === 'left' ? 1 : -1, 1); g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(5, -11); g.lineTo(-7, 0); g.lineTo(5, 11); g.stroke(); break;
      case 'coin': coin(g, 0, 0, 17); break;
      case 'coins': coin(g, -6, 6, 11); coin(g, 6, 4, 11); coin(g, 0, -5, 12); break;
      case 'gem': gem(g, 0, 0, 17, C); break;
      case 'gems': gem(g, -8, 5, 10, '#5fc6ff'); gem(g, 8, 5, 10, '#5cd27a'); gem(g, 0, -4, 12, C); break;
      case 'heart': heartPath(g, 0, 1, 15); gloss(g, C || '#ef3b4f', -15, 15); spec(g, -6, -6, 5, 3, .7); break;
      case 'shield': g.beginPath(); g.moveTo(0, -17); g.lineTo(15, -11); g.quadraticCurveTo(15, 10, 0, 18); g.quadraticCurveTo(-15, 10, -15, -11); g.closePath(); gloss(g, C || '#3aa0f0', -17, 18); spec(g, -5, -8, 5, 4, .6); break;
      case 'bolt': g.beginPath(); g.moveTo(4, -18); g.lineTo(-11, 3); g.lineTo(-1, 3); g.lineTo(-5, 18); g.lineTo(11, -4); g.lineTo(1, -4); g.closePath(); gloss(g, C || '#7ee04a', -18, 18); break;
      case 'globe': ball(g, 0, 0, 16, 16, '#3aa0f0', { lw: 2 }); g.fillStyle = '#5cc25b'; g.beginPath(); g.ellipse(-4, -4, 6, 5, .5, 0, TAU); g.ellipse(6, 6, 5, 4, -.3, 0, TAU); g.fill(); break;
      case 'book': rrect(g, -15, -13, 30, 26, 4); gloss(g, '#e98a2c', -13, 13); g.fillStyle = '#fff6e2'; g.fillRect(-11, -9, 22, 18); g.fillStyle = '#e98a2c'; g.fillRect(-1, -13, 2, 26); break;
      case 'music': g.lineWidth = 3.4; g.strokeStyle = C || '#fff'; g.beginPath(); g.moveTo(-4, 10); g.lineTo(-4, -12); g.lineTo(12, -15); g.lineTo(12, 7); g.stroke(); ball(g, -8, 10, 5, 4, C || '#fff', { lw: 0 }); ball(g, 8, 7, 5, 4, C || '#fff', { lw: 0 }); break;
    }
    g.restore();
  }
  function coin(g, x, y, r) {
    g.save(); g.beginPath(); g.ellipse(x, y + r * .12, r, r * .98, 0, 0, TAU); g.fillStyle = '#c98510'; g.fill();
    ball(g, x, y, r, r * .95, '#fbc531', { lw: r * .1, line: '#b57408' });
    ball(g, x, y, r * .66, r * .62, '#f3a51c', { lw: r * .06, line: '#c98510', spec: false });
    starPath(g, x, y, r * .38, r * .17); g.fillStyle = '#fff1a8'; g.fill(); g.restore();
  }
  function gem(g, x, y, r, col = '#a24ef0') {
    g.save(); g.translate(x, y); const s = r / 17;
    g.beginPath(); g.moveTo(-17 * s, -5 * s); g.lineTo(-9 * s, -14 * s); g.lineTo(9 * s, -14 * s); g.lineTo(17 * s, -5 * s); g.lineTo(0, 16 * s); g.closePath(); gloss(g, col, -14 * s, 16 * s, { lw: 1.8 * s });
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(-9 * s, -14 * s); g.lineTo(-4 * s, -5 * s); g.lineTo(-17 * s, -5 * s); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-4 * s, -5 * s); g.lineTo(4 * s, -5 * s); g.lineTo(0, 16 * s); g.closePath(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(); g.restore();
  }

  /* ---------- rozetler ---------- */
  function pill(g, label, x, y, h, col) {
    g.save(); g.font = '800 ' + (h * .56) + 'px "Baloo 2",system-ui,sans-serif'; const w = g.measureText(label).width + h * 1.1;
    rrect(g, x - w / 2, y - h / 2, w, h, h / 2); gloss(g, col, y - h / 2, y + h / 2, { lw: h * .07 }); spec(g, x - w * .2, y - h * .22, w * .26, h * .12, .55, 0);
    text(g, label, x, y + h * .04, h * .56, '#fff', { stroke: dk(col, .45), sw: h * .12 }); g.restore(); return w;
  }
  function rank(g, tier, x, y, s) {
    const C = [['#d98b4a', '#a25a28'], ['#c9d0dc', '#8b94a6'], ['#f9c62b', '#c98f12'], ['#a24ef0', '#6c2bb0']][tier];
    g.save(); g.translate(x, y); const k = s / 40; g.scale(k, k);
    g.beginPath(); g.moveTo(0, -19); g.lineTo(17, -12); g.quadraticCurveTo(17, 10, 0, 20); g.quadraticCurveTo(-17, 10, -17, -12); g.closePath(); gloss(g, C[0], -19, 20, { line: C[1], lw: 2.4 });
    g.beginPath(); g.moveTo(0, -14); g.lineTo(12, -9); g.quadraticCurveTo(12, 7, 0, 15); g.quadraticCurveTo(-12, 7, -12, -9); g.closePath(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fill();
    if (tier < 2) text(g, tier ? '2' : '1', 0, 1, 18, '#fff', { stroke: C[1], sw: 4 }); else icon(g, 'crown', 0, 0, 24, { color: tier === 3 ? '#f9c62b' : '#fff1a8' });
    g.restore();
  }

  /* ---------- HUD çubukları ---------- */
  function bar(g, kind, x, y, w, h, v) {
    const C = { xp: '#5ec8f2', hp: '#ef3b4f', shield: '#3aa0f0', energy: '#7ee04a' }[kind];
    g.save(); rrect(g, x, y, w, h, h / 2); g.fillStyle = '#2b2450'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#191433'; g.stroke();
    if (v > 0) { rrect(g, x + 3, y + 3, Math.max(h - 6, (w - 6) * Math.min(1, v)), h - 6, (h - 6) / 2); gloss(g, C, y + 3, y + h - 3, { lw: 0, hi: .55 }); spec(g, x + w * .25, y + h * .34, w * .2, h * .12, .55, 0); }
    const ic = { xp: 'star', hp: 'heart', shield: 'shield', energy: 'bolt' }[kind];
    icon(g, ic, x + 2, y + h / 2, h * 1.5, { color: kind === 'xp' ? '#fbc531' : undefined });
    g.restore();
  }

  /* ======================================================================
     HARİTA ÖĞELERİ, TUZAKLAR, KAÇIŞ NOKTALARI (taban merkezi x,y; s ölçek)
     ====================================================================== */
  function prop(g, kind, x, y, s = 1, t = 0, o = {}) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    const anim = !RM.matches;
    switch (kind) {
      case 'crate':
        rrect(g, -20, -38, 40, 38, 5); gloss(g, '#d08a48', -38, 0, { line: '#7a4a22' });
        g.strokeStyle = '#a8662f'; g.lineWidth = 3; g.beginPath(); g.moveTo(-16, -34); g.lineTo(16, -4); g.moveTo(16, -34); g.lineTo(-16, -4); g.stroke();
        g.lineWidth = 2.2; g.strokeStyle = '#7a4a22'; g.strokeRect(-16, -34, 32, 30); spec(g, -8, -32, 8, 2.5, .5, 0); break;
      case 'barrel':
        rrect(g, -17, -42, 34, 42, 12); gloss(g, '#c47a3c', -42, 0, { line: '#6b3e1e' });
        g.fillStyle = '#7b8090'; for (const yy of [-35, -9]) { rrect(g, -17.5, yy, 35, 5, 2); g.fill(); }
        g.strokeStyle = 'rgba(90,50,20,.35)'; g.lineWidth = 1.6; g.beginPath(); for (const xx of [-8, 0, 8]) { g.moveTo(xx, -40); g.lineTo(xx, -2); } g.stroke(); spec(g, -8, -30, 4, 10, .4, 0); break;
      case 'flag': {
        rrect(g, -2, -70, 4, 70, 2); gloss(g, '#8b6b4a', -70, 0, { lw: 1.4 }); ball(g, 0, -72, 3.5, 3.5, '#f9c62b', { lw: 1 });
        const w = anim ? Math.sin(t * 5) * 3 : 0; g.beginPath(); g.moveTo(2, -68); g.quadraticCurveTo(18, -72 + w, 32, -66); g.lineTo(28, -56); g.lineTo(32, -46); g.quadraticCurveTo(18, -52 - w, 2, -48); g.closePath();
        gloss(g, o.color || '#e5392f', -70, -46); break; }
      case 'cone':
        g.beginPath(); g.moveTo(-6, -36); g.lineTo(6, -36); g.lineTo(13, -6); g.lineTo(-13, -6); g.closePath(); gloss(g, '#f6772a', -36, -6);
        g.fillStyle = '#fff6ea'; g.beginPath(); g.moveTo(-9.5, -21); g.lineTo(9.5, -21); g.lineTo(10.7, -15); g.lineTo(-10.7, -15); g.closePath(); g.fill();
        rrect(g, -18, -7, 36, 7, 3); gloss(g, '#e05a1a', -7, 0, { lw: 1.6 }); break;
      case 'bush': for (const [bx, by, r] of [[-14, -14, 13], [14, -14, 13], [0, -22, 16], [-4, -10, 12], [8, -9, 11]]) ball(g, bx, by, r, r * .92, '#5db83a', { line: '#2f7a22' }); break;
      case 'rock': g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(-24, -18, -10, -26); g.quadraticCurveTo(4, -34, 16, -22); g.quadraticCurveTo(26, -12, 22, 0); g.closePath(); gloss(g, '#9aa0b2', -32, 0, { line: '#5a5f72' });
        spec(g, -6, -22, 8, 3, .45, -.3); break;
      case 'sign':
        rrect(g, -3, -54, 6, 54, 2); gloss(g, '#8b6b4a', -54, 0, { lw: 1.6 });
        g.beginPath(); g.moveTo(-20, -52); g.lineTo(18, -52); g.lineTo(26, -45); g.lineTo(18, -38); g.lineTo(-20, -38); g.closePath(); gloss(g, '#d99a5a', -52, -38, { line: '#7a4a22' });
        g.beginPath(); g.moveTo(20, -34); g.lineTo(-18, -34); g.lineTo(-26, -27); g.lineTo(-18, -20); g.lineTo(20, -20); g.closePath(); gloss(g, '#c98848', -34, -20, { line: '#7a4a22' });
        if (o.label) text(g, o.label, 1, -45, 9, '#fff', { stroke: '#7a4a22', sw: 2.4 }); break;
      case 'windmill': {
        g.beginPath(); g.moveTo(-16, 0); g.lineTo(-11, -70); g.lineTo(11, -70); g.lineTo(16, 0); g.closePath(); gloss(g, '#efe1c8', -70, 0, { line: '#9a8a70' });
        g.beginPath(); g.moveTo(-15, -68); g.lineTo(0, -88); g.lineTo(15, -68); g.closePath(); gloss(g, '#d0473d', -88, -68, { line: '#7a2a24' });
        rrect(g, -5, -18, 10, 18, 5); g.fillStyle = '#7a4a22'; g.fill();
        const a = (anim ? t * 1.4 : .4); g.save(); g.translate(0, -70); g.rotate(a);
        for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); rrect(g, -3.5, -52, 9, 48, 2); gloss(g, '#f4ead8', -52, -4, { line: '#a0603a', lw: 1.6 });
          g.strokeStyle = 'rgba(160,96,58,.6)'; g.lineWidth = 1; g.beginPath(); for (let j = -48; j < -6; j += 7) { g.moveTo(-3, j); g.lineTo(5, j); } g.stroke(); }
        g.restore(); ball(g, 0, -70, 5, 5, '#7a4a22', { lw: 1.4 }); break; }
      case 'stall':
        rrect(g, -36, -34, 72, 34, 4); gloss(g, '#d08a48', -34, 0, { line: '#7a4a22' });
        for (const xx of [-34, 30]) { rrect(g, xx, -74, 4, 42, 2); gloss(g, '#8b6b4a', -74, -32, { lw: 1.2 }); }
        for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-40 + k * 13.3, -78); g.lineTo(-40 + (k + 1) * 13.3, -78); g.lineTo(-40 + (k + 1) * 13.3, -66); g.quadraticCurveTo(-40 + (k + .5) * 13.3, -60, -40 + k * 13.3, -66); g.closePath();
          gloss(g, k % 2 ? '#fff6ea' : '#e5392f', -78, -60, { lw: 1.4, line: '#8a2a24' }); }
        for (let k = 0; k < 5; k++) ball(g, -26 + k * 13, -38, 5.5, 5.5, ['#f6772a', '#5cc25b', '#e5392f', '#fbc531', '#a24ef0'][k], { lw: 1.2 }); break;
      case 'garland': {
        const w = o.w || 160; g.strokeStyle = '#6b4a2e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(0, 26, w / 2, 0); g.stroke();
        const n = Math.max(4, Math.round(w / 22)); for (let k = 1; k < n; k++) { const tt = k / n, px = -w / 2 + w * tt, py = 52 * tt * (1 - tt) * .5 * 2 * .5 * 2;
          g.save(); g.translate(px, py * 1); g.rotate(anim ? Math.sin(t * 3 + k) * .1 : 0); g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.lineTo(0, 13); g.closePath();
          gloss(g, ['#e5392f', '#fbc531', '#3aa0f0', '#5cc25b', '#a24ef0'][k % 5], 0, 13, { lw: 1 }); g.restore(); }
        break; }
      case 'target': rrect(g, -2.5, -30, 5, 30, 2); gloss(g, '#8b6b4a', -30, 0, { lw: 1.2 }); g.translate(0, -44); icon(g, 'target', 0, 0, 36); break;
      case 'fence': for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 12 - 4, 0); g.lineTo(k * 12 - 4, -26); g.lineTo(k * 12, -31); g.lineTo(k * 12 + 4, -26); g.lineTo(k * 12 + 4, 0); g.closePath(); gloss(g, '#e8d2ae', -31, 0, { line: '#9a7a50', lw: 1.6 }); }
        rrect(g, -30, -21, 60, 5, 2); gloss(g, '#d9bf96', -21, -16, { line: '#9a7a50', lw: 1.2 }); rrect(g, -30, -10, 60, 5, 2); gloss(g, '#d9bf96', -10, -5, { line: '#9a7a50', lw: 1.2 }); break;
      case 'lamp': rrect(g, -2.5, -64, 5, 64, 2); gloss(g, '#3b3550', -64, 0, { lw: 1.2 }); ball(g, 0, -68, 8, 9, '#ffd66b', { lw: 1.6, line: '#9a6a10' });
        { const gr = g.createRadialGradient(0, -68, 2, 0, -68, 40); gr.addColorStop(0, 'rgba(255,214,107,.5)'); gr.addColorStop(1, 'rgba(255,214,107,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, -68, 40, 0, TAU); g.fill(); } break;
      case 'tree': rrect(g, -5, -34, 10, 34, 4); gloss(g, '#8b5a32', -34, 0, { lw: 1.6 }); for (const [bx, by, r] of [[-12, -46, 16], [12, -46, 16], [0, -62, 20]]) ball(g, bx, by, r, r, '#4fae3a', { line: '#2a6e22' }); break;
      /* --- tuzaklar --- */
      case 'spikes': {
        const w = o.w || 80, n = Math.max(2, Math.round(w / 16));
        rrect(g, -w / 2, -6, w, 7, 3); gloss(g, '#6b5a7a', -6, 1, { lw: 1.4 });
        for (let k = 0; k < n; k++) { const sx = -w / 2 + (k + .5) * w / n; g.beginPath(); g.moveTo(sx - 7, -4); g.lineTo(sx, -22); g.lineTo(sx + 7, -4); g.closePath(); gloss(g, '#c9c2d6', -22, -4, { line: '#5b4f6e', lw: 1.6 }); }
        break; }
      case 'saw': {
        g.save(); g.rotate(anim ? t * 9 : 0); g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 20 : 26; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
        gloss(g, '#d9dde6', -26, 26, { line: '#59607a' }); ball(g, 0, 0, 12, 12, '#e5392f', { lw: 1.6 }); g.fillStyle = '#59607a'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
        g.restore(); break; }
      case 'lava': {
        const w = o.w || 120; g.beginPath(); g.moveTo(-w / 2, 0);
        for (let k = 0; k <= 12; k++) g.lineTo(-w / 2 + w * k / 12, -6 - (anim ? Math.sin(t * 4 + k) * 2.5 : 0)); g.lineTo(w / 2, 8); g.lineTo(-w / 2, 8); g.closePath();
        gloss(g, '#ff6a1a', -9, 8, { line: '#a12a0a', hi: .6 });
        if (anim) for (let k = 0; k < 3; k++) { const ph = (t * .8 + k * .37) % 1, bx = -w / 2 + w * ((k * .31 + .15) % 1); g.globalAlpha = 1 - ph; ball(g, bx, -6 - ph * 18, 3 + ph * 3, 3 + ph * 3, '#ffb347', { lw: 0 }); g.globalAlpha = 1; }
        break; }
      case 'fan': {
        rrect(g, -20, -10, 40, 10, 4); gloss(g, '#6b6f7d', -10, 0, { lw: 1.4 });
        g.save(); g.translate(0, -24); g.beginPath(); g.arc(0, 0, 17, 0, TAU); gloss(g, '#4f5566', -17, 17, { lw: 1.8 });
        g.rotate(anim ? t * 20 : 0); for (let k = 0; k < 3; k++) { g.rotate(TAU / 3); g.beginPath(); g.ellipse(0, -8, 4.5, 9, 0, 0, TAU); gloss(g, '#9ad8ff', -17, 0, { lw: 1 }); }
        g.restore(); ball(g, 0, -24, 4, 4, '#f9c62b', { lw: 1 });
        if (anim) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.4; const dir = o.dir || 1;
          for (let k = 0; k < 3; k++) { const ph = (t * 1.6 + k / 3) % 1; g.globalAlpha = 1 - ph; g.beginPath(); g.moveTo(dir * (22 + ph * 60), -36 + k * 10); g.quadraticCurveTo(dir * (34 + ph * 60), -40 + k * 10, dir * (44 + ph * 60), -36 + k * 10); g.stroke(); }
          g.globalAlpha = 1; }
        break; }
      /* --- kaçış noktaları --- */
      case 'spring': {
        const c = o.squash || 0; // 0..1
        rrect(g, -18, -6, 36, 6, 3); gloss(g, '#6b6f7d', -6, 0, { lw: 1.4 });
        g.strokeStyle = '#9aa0ae'; g.lineWidth = 3.2; g.beginPath(); const top = -6 - 16 * (1 - c * .7); for (let k = 0; k <= 6; k++) g.lineTo(k % 2 ? 9 : -9, -6 + (top + 6) * k / 6); g.stroke();
        g.beginPath(); g.ellipse(0, top - 3, 21, 7, 0, 0, TAU); gloss(g, '#ff4f8b', top - 10, top + 4, { line: '#9a1f4e' });
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-5, top - 4); g.lineTo(0, top - 9); g.lineTo(5, top - 4); g.closePath(); g.fill(); break; }
      case 'portal': {
        const col = o.color || '#a24ef0';
        g.save(); g.translate(0, -32); g.scale(1, 1.3);
        const gr = g.createRadialGradient(0, 0, 2, 0, 0, 24); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, lt(col, .4)); gr.addColorStop(1, alpha(col, .1)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill();
        g.lineWidth = 4.5; for (let k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? lt(col, .5) : col; g.beginPath(); g.arc(0, 0, 18 + k * 2, (anim ? t * (3 + k) : 0) + k, (anim ? t * (3 + k) : 0) + k + 3.6); g.stroke(); }
        g.restore(); break; }
      case 'balloon': {
        const b = anim ? Math.sin(t * 3) * 3 : 0; g.strokeStyle = '#6b4a2e'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(5, -12, 0, -24 + b); g.stroke();
        ball(g, 0, -42 + b, 16, 19, o.color || '#ff4f8b', { line: '#9a1f4e' }); g.beginPath(); g.moveTo(-3, -22 + b); g.lineTo(3, -22 + b); g.lineTo(0, -25 + b); g.closePath(); g.fillStyle = '#9a1f4e'; g.fill();
        text(g, '↑', 0, -42 + b, 16, '#fff', { stroke: '#9a1f4e', sw: 3 }); break; }
    }
    g.restore();
  }

  /* ---------- zemin karoları ---------- */
  const TILE = { grass: ['#6cc644', '#a3714a'], stone: ['#a8adbd', '#7d8296'], wood: ['#d9a066', '#a8662f'], ice: ['#bff0ff', '#6cc6ee'], lava: ['#ff7a2a', '#8a3a2a'], brick: ['#d26a4a', '#9a4632'], candy: ['#ff8ccf', '#f6d7a8'] };
  function tile(g, kind, x, y, w, h, t = 0) {
    const [top, body] = TILE[kind] || TILE.grass; g.save(); g.lineJoin = 'round';
    rrect(g, x, y, w, h, 7); gloss(g, body, y, y + h, { line: dk(body, .55) }); g.save(); rrect(g, x, y, w, h, 7); g.clip();
    if (kind === 'brick') { g.strokeStyle = dk(body, .35); g.lineWidth = 2; for (let r = 0; r < 3; r++) { const yy = y + h * (r + 1) / 3; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); for (let c = 0; c < 3; c++) { const xx = x + w * (c + (r % 2 ? .5 : 0)) / 2.5; g.beginPath(); g.moveTo(xx, yy - h / 3); g.lineTo(xx, yy); g.stroke(); } } }
    else if (kind === 'wood') { g.strokeStyle = dk(body, .3); g.lineWidth = 2; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x, y + h * k / 3); g.lineTo(x + w, y + h * k / 3); g.stroke(); } }
    else if (kind === 'stone') { g.fillStyle = dk(body, .18); for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + w * (.2 + k * .22), y + h * (.45 + (k % 2) * .25), w * .08, h * .1, 0, 0, TAU); g.fill(); } }
    else if (kind === 'ice') { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * .2, y + h * .3); g.lineTo(x + w * .45, y + h * .6); g.moveTo(x + w * .6, y + h * .25); g.lineTo(x + w * .78, y + h * .5); g.stroke(); }
    else if (kind === 'lava') { g.fillStyle = '#ffb347'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + w * (.25 + k * .25), y + h * (.5 + .2 * Math.sin(t * 3 + k)), h * .08, 0, TAU); g.fill(); } }
    g.restore();
    if (kind === 'grass' || kind === 'candy' || kind === 'ice' || kind === 'lava') { g.beginPath(); g.moveTo(x, y + h * .3); for (let k = 0; k <= 8; k++) g.quadraticCurveTo(x + w * (k - .5) / 8, y + h * .42 + (k % 2) * 3, x + w * k / 8, y + h * .3); g.lineTo(x + w, y + 6); g.arcTo(x + w, y, x, y, 7); g.arcTo(x, y, x, y + h, 7); g.closePath(); gloss(g, top, y, y + h * .42, { line: dk(top, .5) }); }
    spec(g, x + w * .3, y + h * .14, w * .2, h * .06, .6, 0);
    g.restore();
  }

  /* ======================================================================
     ARKA PLANLAR (1280x720, önbellekli)
     ====================================================================== */
  const bgCache = new Map();
  function rngOf(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function cloud(g, x, y, s, col = '#ffffff', a = 1) {
    g.save(); g.globalAlpha = a; for (const [cx, cy, r] of [[-30, 4, 22], [0, -8, 30], [32, 2, 24], [10, 10, 22], [-12, 12, 20]]) { g.beginPath(); g.arc(x + cx * s, y + cy * s, r * s, 0, TAU); g.fillStyle = col; g.fill(); }
    g.restore();
  }
  function island(g, x, y, w, r, top = '#6cc644', rock = '#a3714a') {
    g.save(); g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * .3, y + w * .5, x, y + w * .75); g.quadraticCurveTo(x + w * .3, y + w * .5, x + w / 2, y); g.closePath(); gloss(g, rock, y, y + w * .7, { lw: 0 });
    rrect(g, x - w / 2 - 4, y - 8, w + 8, 16, 8); gloss(g, top, y - 8, y + 8, { lw: 0 });
    for (let k = 0; k < 3; k++) { const tx = x - w * .25 + k * w * .25, th = w * (.18 + r() * .1); g.fillStyle = dk(top, .15); g.beginPath(); g.arc(tx, y - 8 - th * .6, th * .6, 0, TAU); g.fill(); }
    g.restore();
  }
  function hills(g, y, amp, col, r, W) {
    g.beginPath(); g.moveTo(0, 720); g.lineTo(0, y);
    for (let x = 0; x <= W; x += 80) g.quadraticCurveTo(x + 40, y - amp * (.6 + r() * .8), x + 80, y + (r() - .5) * amp * .4);
    g.lineTo(W, 720); g.closePath(); const gr = g.createLinearGradient(0, y - amp, 0, 720); gr.addColorStop(0, lt(col, .15)); gr.addColorStop(1, dk(col, .25)); g.fillStyle = gr; g.fill();
  }
  function bg(name, w = 1280, h = 720) {
    const key = name + w + 'x' + h; if (bgCache.has(key)) return bgCache.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.scale(w / 1280, h / 720); g.lineJoin = 'round'; g.lineCap = 'round';
    const r = rngOf(name.length * 977 + 31);
    if (name === 'kit_meadow') {
      let s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, '#2f9fe6'); s.addColorStop(.6, '#8fd6f6'); s.addColorStop(1, '#d9f3ff'); g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
      const sun = g.createRadialGradient(1080, 110, 10, 1080, 110, 260); sun.addColorStop(0, 'rgba(255,250,210,.9)'); sun.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = sun; g.fillRect(780, 0, 500, 400);
      for (let k = 0; k < 7; k++) cloud(g, r() * 1280, 60 + r() * 220, .7 + r() * .8, '#ffffff', .85);
      island(g, 180, 240, 150, r); island(g, 1040, 300, 120, r); island(g, 640, 170, 90, r);
      g.save(); g.strokeStyle = 'rgba(200,240,255,.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(175, 250); g.lineTo(175, 340); g.stroke(); g.restore();
      hills(g, 470, 70, '#7ccf5a', r, 1280); hills(g, 540, 50, '#5db83a', r, 1280);
      prop(g, 'windmill', 1110, 520, 1.5, .4); prop(g, 'tree', 120, 560, 1.6); prop(g, 'tree', 300, 548, 1.2); prop(g, 'tree', 920, 560, 1.3);
      prop(g, 'flag', 980, 520, 1.1, 0); prop(g, 'fence', 220, 600, 1.4); prop(g, 'bush', 1220, 620, 1.4);
      hills(g, 640, 30, '#4fae3a', r, 1280);
    } else if (name === 'kit_castle') {
      let s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, '#5b3f9e'); s.addColorStop(.45, '#f0768a'); s.addColorStop(.75, '#ffb36b'); s.addColorStop(1, '#ffd89a'); g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
      const sun = g.createRadialGradient(640, 430, 20, 640, 430, 300); sun.addColorStop(0, 'rgba(255,240,180,1)'); sun.addColorStop(.25, 'rgba(255,200,120,.8)'); sun.addColorStop(1, 'rgba(255,170,120,0)'); g.fillStyle = sun; g.fillRect(200, 100, 900, 600);
      for (let k = 0; k < 6; k++) cloud(g, r() * 1280, 80 + r() * 200, .8 + r() * .7, '#ffc7b0', .55);
      hills(g, 500, 80, '#b0577a', r, 1280);
      // kale
      g.save(); g.translate(760, 470); const cc = '#7a4a8c';
      const tower = (x, w, hh) => { rrect(g, x, -hh, w, hh, 4); gloss(g, cc, -hh, 0, { lw: 0 }); for (let k = 0; k < 3; k++) { g.fillStyle = cc; g.fillRect(x + k * w / 2.5, -hh - 10, w / 5, 12); } g.fillStyle = '#ffd36b'; rrect(g, x + w / 2 - 6, -hh * .6, 12, 18, 6); g.fill(); };
      tower(-160, 70, 170); tower(90, 70, 190); rrect(g, -100, -120, 200, 120, 4); gloss(g, '#8a5a9c', -120, 0, { lw: 0 }); tower(-40, 80, 240);
      for (const [x, hh] of [[-125, 170], [125, 190], [0, 240]]) { g.beginPath(); g.moveTo(x - 30 - (x ? 8 : 12), -hh - 8); g.lineTo(x, -hh - 70); g.lineTo(x + 30 + (x ? 8 : 12), -hh - 8); g.closePath(); gloss(g, '#d0473d', -hh - 70, -hh - 8, { lw: 0 }); prop(g, 'flag', x, -hh - 66, .6, 0); }
      rrect(g, -22, -60, 44, 60, 22); g.fillStyle = '#3b2450'; g.fill(); g.restore();
      hills(g, 580, 50, '#8a4a7a', r, 1280); prop(g, 'tree', 140, 600, 1.4); prop(g, 'tree', 1180, 610, 1.2); prop(g, 'garland', 300, 520, 1, 0, { w: 260 });
      hills(g, 650, 30, '#6e3a6a', r, 1280);
    } else if (name === 'kit_night') {
      let s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, '#141a44'); s.addColorStop(.6, '#2c3a7a'); s.addColorStop(1, '#4b4f9a'); g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
      for (let k = 0; k < 140; k++) { g.fillStyle = 'rgba(255,255,255,' + (.3 + r() * .7) + ')'; g.beginPath(); g.arc(r() * 1280, r() * 420, r() * 1.8 + .4, 0, TAU); g.fill(); }
      const moon = g.createRadialGradient(1050, 120, 10, 1050, 120, 160); moon.addColorStop(0, 'rgba(255,250,220,.5)'); moon.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = moon; g.fillRect(850, 0, 400, 320);
      ball(g, 1050, 120, 46, 46, '#fff4c8', { lw: 0 }); g.fillStyle = 'rgba(200,190,150,.35)'; g.beginPath(); g.arc(1035, 110, 9, 0, TAU); g.arc(1065, 135, 6, 0, TAU); g.fill();
      for (let k = 0; k < 4; k++) cloud(g, r() * 1280, 120 + r() * 200, .8 + r() * .6, '#5a68b0', .45);
      hills(g, 520, 50, '#2a2f66', r, 1280);
      let x = 0; while (x < 1280) { const w = 70 + r() * 70, hh = 110 + r() * 140, col = ['#3b3f86', '#46448f', '#353a7a'][k3(r)];
        g.save(); rrect(g, x, 640 - hh, w, hh, 6); gloss(g, col, 640 - hh, 640, { lw: 0 }); g.beginPath(); g.moveTo(x - 6, 640 - hh); g.lineTo(x + w / 2, 640 - hh - 40); g.lineTo(x + w + 6, 640 - hh); g.closePath(); gloss(g, '#7a3a6a', 640 - hh - 40, 640 - hh, { lw: 0 });
        for (let wy = 640 - hh + 20; wy < 610; wy += 34) for (let wx = x + 12; wx < x + w - 20; wx += 26) { const on = r() < .6; g.fillStyle = on ? '#ffd66b' : '#2a2c5e'; rrect(g, wx, wy, 14, 18, 4); g.fill(); if (on) { const gl = g.createRadialGradient(wx + 7, wy + 9, 1, wx + 7, wy + 9, 22); gl.addColorStop(0, 'rgba(255,214,107,.35)'); gl.addColorStop(1, 'rgba(255,214,107,0)'); g.fillStyle = gl; g.fillRect(wx - 16, wy - 14, 46, 46); } }
        g.restore(); x += w + 8 + r() * 30; }
      prop(g, 'lamp', 200, 660, 1.3); prop(g, 'lamp', 760, 660, 1.3); prop(g, 'garland', 480, 470, 1, 0, { w: 300 });
      hills(g, 660, 24, '#1e2250', r, 1280);
    } else if (name === 'kit_candy') {
      let s = g.createLinearGradient(0, 0, 0, 720); s.addColorStop(0, '#ff9ccf'); s.addColorStop(.6, '#ffd1e8'); s.addColorStop(1, '#fff0d6'); g.fillStyle = s; g.fillRect(0, 0, 1280, 720);
      for (let k = 0; k < 8; k++) cloud(g, r() * 1280, 60 + r() * 260, .6 + r() * .8, '#ffffff', .8);
      hills(g, 480, 70, '#f6c08a', r, 1280);
      for (let k = 0; k < 7; k++) { const lx = 80 + k * 180 + r() * 40, ly = 520 + r() * 40; g.save(); g.strokeStyle = '#fff6ea'; g.lineWidth = 7; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx, ly - 90); g.stroke();
        ball(g, lx, ly - 110, 26, 26, ['#ff5d8f', '#5ec8f2', '#7ee04a', '#fbc531'][k % 4], { lw: 0 }); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.beginPath(); for (let a = 0; a < 12; a += .4) g.lineTo(lx + Math.cos(a) * a * 1.9, ly - 110 + Math.sin(a) * a * 1.9); g.stroke(); g.restore(); }
      hills(g, 590, 40, '#ff8ccf', r, 1280); hills(g, 660, 24, '#e56aae', r, 1280);
    }
    bgCache.set(key, c); return c;
  }
  function k3(r) { return Math.floor(r() * 3); }

  /* ---------- logo ---------- */
  function logo(g, x, y, size, word = 'SAVRUL', t = 0) {
    g.save(); g.translate(x, y); g.font = '800 ' + size + 'px "Baloo 2",system-ui,sans-serif'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const chars = [...word], widths = chars.map(c => g.measureText(c).width * .92), total = widths.reduce((a, b) => a + b, 0);
    // kabarcıklar
    const bubbles = [[-.28, -.78, .16, '#7d3fd8'], [-.08, -.72, .12, '#f9c62b'], [.1, -.82, .1, '#5ec8f2'], [.22, -.7, .13, '#3aa0f0'], [-.42, -.6, .08, '#ff6fae']];
    for (const [bx, by, br, c] of bubbles) { const b = RM.matches ? 0 : Math.sin(t * 2 + bx * 9) * size * .03; ball(g, bx * total, by * size + b, br * size, br * size, c, { lw: size * .025 }); }
    let cx = -total / 2;
    chars.forEach((ch, i) => {
      const w = widths[i], lx = cx + w / 2, wob = RM.matches ? 0 : Math.sin(t * 3 + i * .8) * size * .02, rot = (i - (chars.length - 1) / 2) * .04;
      g.save(); g.translate(lx, wob + Math.abs(i - (chars.length - 1) / 2) * size * .05); g.rotate(rot); g.textAlign = 'center';
      g.lineWidth = size * .3; g.strokeStyle = '#3a1d7a'; g.strokeText(ch, 0, size * .04);
      g.lineWidth = size * .2; g.strokeStyle = '#7d3fd8'; g.strokeText(ch, 0, 0);
      const gr = g.createLinearGradient(0, -size * .45, 0, size * .45); gr.addColorStop(0, '#fff17a'); gr.addColorStop(.45, '#ffc42b'); gr.addColorStop(1, '#ff8a1c');
      g.fillStyle = gr; g.fillText(ch, 0, 0);
      g.save(); g.globalAlpha = .55; g.beginPath(); g.rect(-w, -size, w * 2, size * .62); g.clip(); g.fillStyle = '#fffbd0'; g.fillText(ch, -size * .02, -size * .04); g.globalAlpha = 1; g.restore();
      g.fillStyle = '#ffc42b'; g.fillText(ch, 0, size * .02);
      spec(g, -w * .18, -size * .24, w * .16, size * .06, .8, -.3);
      g.restore(); cx += w;
    });
    g.restore();
  }
  function appIcon(g, x, y, s, id = 'cap') {
    g.save(); rrect(g, x, y, s, s, s * .22); const gr = g.createLinearGradient(0, y, 0, y + s); gr.addColorStop(0, '#ffd84a'); gr.addColorStop(1, '#f39a1c'); g.fillStyle = gr; g.fill();
    g.lineWidth = s * .04; g.strokeStyle = '#c9700f'; g.stroke(); g.clip(); spec(g, x + s * .3, y + s * .16, s * .3, s * .08, .6, 0);
    heroHead(g, id, x + s * .5, y + s * .56, s * .82, 'grin'); g.restore();
  }

  /* ======================================================================
     Görüntü varlıkları: silah resimleri ve yüzler PNG'ye çevrilir; böylece
     <img> kullanan tüm ekranlar ve eski çizim kodu yeni görseli kullanır.
     ====================================================================== */
  const urls = new Map();
  function canvasOf(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g); return c; }
  function weaponCanvas(id, scale = 2.4) {
    return canvasOf(Math.round(BOX.w * scale), Math.round(BOX.h * scale), g => { g.scale(scale, scale); g.translate(-BOX.x0, -BOX.y0); g.lineJoin = 'round'; g.lineCap = 'round'; WEAPONS[id].draw(g, {}); });
  }
  function url(name) {
    if (urls.has(name)) return urls.get(name);
    let c = null, m;
    if ((m = /^w_(\w+)$/.exec(name)) && WEAPONS[m[1]]) c = weaponCanvas(m[1]);
    else if ((m = /^hface_(\w+)_(\w+)$/.exec(name)) && HEROES[m[1]]) c = canvasOf(160, 160, g => heroHead(g, m[1], 80, 92, 118, m[2]));
    else if ((m = /^kico_(\w+)$/.exec(name))) c = canvasOf(96, 96, g => icon(g, m[1], 48, 48, 88));
    else if (name === 'crate') c = canvasOf(96, 90, g => prop(g, 'crate', 48, 86, 2.15));
    else if (/^kit_\w+$/.test(name)) { const b = bg(name, 640, 360); urls.set(name, b.toDataURL('image/jpeg', .85)); return urls.get(name); }
    const u = c ? c.toDataURL('image/png') : 'assets/' + name + '.webp';
    urls.set(name, u); return u;
  }
  const provides = name => /^w_(\w+)$/.test(name) && !!WEAPONS[name.slice(2)] || /^hface_/.test(name) || /^kit_/.test(name) || /^kico_/.test(name) || name === 'crate';
  /* Sayfadaki <img src="assets/w_*.webp"> gibi resimleri kod çizimine çevir. */
  function swapImg(img) {
    const s = img.getAttribute('src'); if (!s) return; const m = /^assets\/([\w-]+)\.webp$/.exec(s);
    if (m && provides(m[1])) img.src = url(m[1]);
  }
  function watchDom() {
    const run = root => { if (root.tagName === 'IMG') swapImg(root); root.querySelectorAll && root.querySelectorAll('img').forEach(swapImg);
      root.querySelectorAll && root.querySelectorAll('img[data-k]').forEach(i => { if (!i.src) i.src = url(i.dataset.k); }); };
    run(document.body);
    new MutationObserver(list => { for (const r of list) { if (r.type === 'attributes') swapImg(r.target); else r.addedNodes.forEach(n => n.nodeType === 1 && run(n)); } })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
  }
  if (document.body) watchDom(); else addEventListener('DOMContentLoaded', watchDom);

  /* Atölyedeki yükseltme süslerinin yerleri yeni silah çizimine göre. */
  function syncAnchors(art) {
    if (!art || !art.ANCHOR) return;
    for (const id of WEAPON_IDS) { const a = anchorOf(id); art.ANCHOR[id] = { ring: a.ring, tip: a.tip, bat: a.bat }; }
  }

  return { TAU, HEROES, HERO_IDS, EXPRESSIONS, EXPR_NAMES, HAND, WEAPONS, WEAPON_IDS, BOX,
    hero, heroHead, face, weapon, anchorOf, bullet, icon, coin, gem, pill, rank, bar, prop, tile, bg, logo, appIcon, cloud,
    url, provides, syncAnchors, rrect, gloss, ball, spec, text, lt, dk, alpha };
})();

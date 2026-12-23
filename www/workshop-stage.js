'use strict';

/* Hamur Atölyesi tezgâhı: ahşap masa, parmakla çevrilen hamur platformu, hamur kutuları,
   oyuncak tamir aletleri, kavanozlar, keseler, ödül kutuları ve hamur simgeleri.
   Sahne her sekmede aynı kutuda çizilir; yalnızca içindekiler değişir. */
window.SavrulStage = (() => {
  const art = window.SavrulWorkshopArt;
  const TAU = Math.PI * 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const FONT = '"Baloo 2",system-ui,sans-serif';
  const wood = new Image(); wood.src = 'assets/terrain_wood.webp';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = t => 1 - (1 - t) ** 3;
  const backOut = t => { const c = 2.2; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  /* ---------- renk ---------- */
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function mix(hex, to, k) { const a = rgb(hex); return 'rgb(' + a.map((v, i) => Math.round(v + (to[i] - v) * k)).join(',') + ')'; }
  const dark = (hex, k = .35) => mix(hex, [40, 22, 30], k);
  const light = (hex, k = .35) => mix(hex, [255, 248, 230], k);
  const lightHex = (hex, k) => '#' + rgb(hex).map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('');

  /* ---------- temel çizimler ---------- */
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function shadow(g, x, y, rx, ry, a = .3) {
    if (rx <= 0 || ry <= 0) return;
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(70,35,10,${a})`); gr.addColorStop(.55, `rgba(70,35,10,${a * .6})`); gr.addColorStop(1, 'rgba(70,35,10,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
  }
  /* Düz bir şekli hamur dokusuyla doldurur: yolu kırpar, üstüne büyük bir hamur topu basar. */
  function clayFill(g, path, hex, x, y, w, h) {
    g.save(); path(); g.clip();
    g.fillStyle = dark(hex, .25); g.fillRect(x - 2, y - 2, w + 4, h + 4);
    art.clay(g, x + w / 2, y + h / 2, w * .74, h * .74, hex, 0, true);
    g.restore();
  }
  /* Catmull-Rom ile yumuşatılmış nokta listesi (hamur ipleri için). */
  function smooth(points, steps = 8) {
    if (points.length < 3) return points;
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(k => .5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }
  function ringPoints(x, y, rx, ry, a0 = 0, a1 = TAU, n = 28) {
    return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
  }

  /* ---------- hamur simgeleri ---------- */
  const ICON_COLORS = { speed: '#2563eb', jump: '#15a091', armor: '#9a6a3a', guard: '#2aa7cf', perk: '#8b46d8', damage: '#e23b36', duration: '#2a9d5c', lock: '#a8987f', coin: '#f3c13a', star: '#f08a24' };
  const SYMBOLS = {
    speed: () => [[[-.6, -.45], [-.15, 0], [-.6, .45]], [[.02, -.45], [.47, 0], [.02, .45]]],
    jump: () => [[[0, .58], [0, -.38]], [[-.42, -.02], [0, -.5], [.42, -.02]]],
    armor: () => [[[-.48, -.46], [0, -.6], [.48, -.46], [.44, .08], [0, .6], [-.44, .08], [-.48, -.46]]],
    guard: () => [ringPoints(0, 0, .52, .52, -1.2, 4.6, 24), [[.06, -.02], [.06, -.02]]],
    perk: () => [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .27 : .6; return [Math.cos(a) * r, Math.sin(a) * r + .04]; })],
    damage: () => [0, 1, 2, 3, 4, 5].map(i => { const a = i * TAU / 6 - Math.PI / 2; return [[Math.cos(a) * .2, Math.sin(a) * .2], [Math.cos(a) * .6, Math.sin(a) * .6]]; }),
    duration: () => [ringPoints(0, 0, .54, .54, 0, TAU, 26), [[0, 0], [0, -.32]], [[0, 0], [.26, .12]]],
    lock: () => [ringPoints(0, -.16, .28, .32, Math.PI, TAU, 12), [[-.38, .02], [.38, .02], [.38, .52], [-.38, .52], [-.38, .02]]],
    star: () => SYMBOLS.perk(),
    coin: () => [[[-.24, -.4], [-.24, .4]], [[.24, -.4], [.24, .4]], [[-.24, 0], [.24, 0]]]
  };
  function icon(g, kind, x, y, r, { dim = false, hex } = {}) {
    const own = hex || ICON_COLORS[kind] || '#f08a24', base = dim ? mix(own, [255, 240, 214], .52) : own;
    shadow(g, x, y + r * .82, r * .9, r * .22, .28);
    art.clay(g, x, y, r, r * .96, base);
    const lines = (SYMBOLS[kind] || SYMBOLS.star)(), w = Math.max(1.6, r * .2), s = r * .78;
    const pts = l => l.map(([px, py]) => [x + px * s, y + py * s]);
    for (const l of lines) art.rope(g, dark(own, dim ? .02 : .3), w * 1.05, pts(l).map(([px, py]) => [px, py + w * .28]), .55);
    for (const l of lines) art.rope(g, '#fff6e2', w, pts(l));
  }

  /* ---------- tezgâh ---------- */
  function wall(g, w, top) {
    const gr = g.createLinearGradient(0, 0, 0, top);
    gr.addColorStop(0, '#f8e2b8'); gr.addColorStop(1, '#e6b77a');
    g.fillStyle = gr; g.fillRect(0, 0, w, top);
    const step = clamp(w / 13, 15, 24);
    for (let y = step * .65, row = 0; y < top - 8; y += step, row++) {
      for (let x = step * (row % 2 ? 1 : .5); x < w; x += step) {
        g.fillStyle = 'rgba(120,64,24,.2)'; g.beginPath(); g.arc(x, y, 1.9, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,248,230,.4)'; g.beginPath(); g.arc(x, y + 1.3, 1.4, 0, Math.PI); g.fill();
      }
    }
    const sp = g.createRadialGradient(w * .5, top * .3, 0, w * .5, top * .3, Math.max(w, top) * .75);
    sp.addColorStop(0, 'rgba(255,252,240,.5)'); sp.addColorStop(1, 'rgba(255,252,240,0)');
    g.fillStyle = sp; g.fillRect(0, 0, w, top);
  }
  const patterns = new WeakMap();
  function desk(g, w, h, top) {
    const sh = g.createLinearGradient(0, top - 16, 0, top); sh.addColorStop(0, 'rgba(90,45,15,0)'); sh.addColorStop(1, 'rgba(90,45,15,.3)');
    g.fillStyle = sh; g.fillRect(0, top - 16, w, 16);
    g.fillStyle = '#b97a3e'; g.fillRect(0, top, w, h - top);
    if (wood.complete && wood.naturalWidth) {
      let pat = patterns.get(g); if (!pat) { pat = g.createPattern(wood, 'repeat'); patterns.set(g, pat); }
      const k = Math.max(.6, (h - top) / wood.naturalHeight * 1.25);
      pat.setTransform(new DOMMatrix([k, 0, 0, k * .6, 0, top]));
      g.globalAlpha = .9; g.fillStyle = pat; g.fillRect(0, top, w, h - top); g.globalAlpha = 1;
    } else {
      g.strokeStyle = 'rgba(110,60,20,.25)'; g.lineWidth = 1.5;
      for (let y = top + 8; y < h; y += 9) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 3, w * .6, y - 3, w, y + 1); g.stroke(); }
    }
    const tone = g.createLinearGradient(0, top, 0, h);
    tone.addColorStop(0, 'rgba(255,214,150,.28)'); tone.addColorStop(.5, 'rgba(160,90,30,.05)'); tone.addColorStop(1, 'rgba(80,35,10,.38)');
    g.fillStyle = tone; g.fillRect(0, top, w, h - top);
    g.fillStyle = 'rgba(255,226,170,.75)'; g.fillRect(0, top, w, 2.5);
    g.fillStyle = 'rgba(90,45,15,.35)'; g.fillRect(0, top + 2.5, w, 1.5);
  }
  /* bayrak süsü: hamur ipine dizili renkli üçgenler */
  function bunting(g, w, y, t) {
    const sag = 12, pts = Array.from({ length: 13 }, (_, i) => { const x = i / 12; return [x * w, y + Math.sin(x * Math.PI) * sag]; });
    art.rope(g, '#a2521c', 3, pts);
    const colors = ['#e23b36', '#f3c13a', '#2a9d5c', '#2563eb', '#8b46d8', '#f07aa8'];
    for (let i = 1; i < 12; i += 1) {
      const [x, yy] = pts[i], sw = reduce.matches ? 0 : Math.sin(t * 1.6 + i) * .06, s = clamp(w / 26, 7, 12);
      g.save(); g.translate(x, yy + 1); g.rotate(sw);
      clayFill(g, () => { g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.lineTo(0, s * 1.6); g.closePath(); }, colors[i % colors.length], -s, 0, s * 2, s * 1.6);
      g.restore();
    }
  }
  /* raf: duvara asılı tahta */
  function shelf(g, x, y, w) {
    g.fillStyle = 'rgba(90,45,15,.25)'; g.fillRect(x + 4, y + 6, w - 8, 6);
    clayFill(g, () => rr(g, x, y - 5, w, 10, 4), '#b4743a', x, y - 5, w, 10);
    for (const bx of [x + w * .15, x + w * .85]) { g.fillStyle = '#8a5a30'; g.beginPath(); g.moveTo(bx - 3, y + 4); g.lineTo(bx + 3, y + 4); g.lineTo(bx, y + 14); g.closePath(); g.fill(); }
  }

  /* dönen hamur platformu: yaw ile işaretler döner */
  function turntable(g, cx, cy, rx, ry, yaw, hex = '#f2e6cc', glow = 0) {
    const th = Math.max(6, ry * .5);
    shadow(g, cx, cy + th + ry * .3, rx * 1.18, ry * 1.3, .38);
    const side = g.createLinearGradient(cx - rx, 0, cx + rx, 0);
    side.addColorStop(0, dark(hex, .5)); side.addColorStop(.3, dark(hex, .2)); side.addColorStop(.55, dark(hex, .12)); side.addColorStop(1, dark(hex, .55));
    g.fillStyle = side; g.beginPath();
    g.moveTo(cx + rx, cy); g.lineTo(cx + rx, cy + th);
    g.ellipse(cx, cy + th, rx, ry, 0, 0, Math.PI, false);
    g.lineTo(cx - rx, cy); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,240,210,.25)'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(cx, cy + th * .55, rx * .995, ry, 0, .15, Math.PI - .15); g.stroke();
    art.clay(g, cx, cy, rx, ry, hex, 0, true);
    for (const k of [.38, .64, .88]) {
      g.lineWidth = 1.4; g.strokeStyle = 'rgba(90,50,20,.13)'; g.beginPath(); g.ellipse(cx, cy, rx * k, ry * k, 0, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,250,235,.35)'; g.beginPath(); g.ellipse(cx, cy + 1.2, rx * k, ry * k, 0, .2, Math.PI - .2); g.stroke();
    }
    for (let i = 0; i < 14; i++) { // parmak bastırma izleri: dönüşü gösterir
      const a = Math.PI / 2 - yaw + i * TAU / 14, x = cx + Math.cos(a) * rx * .76, y = cy + Math.sin(a) * ry * .76;
      const depth = .55 + .45 * Math.sin(a);
      g.fillStyle = `rgba(90,50,20,${.1 + .1 * depth})`; g.beginPath(); g.ellipse(x, y, rx * .05, ry * .1, 0, 0, TAU); g.fill();
      g.fillStyle = `rgba(255,250,235,${.25 * depth})`; g.beginPath(); g.ellipse(x, y + ry * .045, rx * .04, ry * .05, 0, 0, Math.PI); g.fill();
    }
    const a = Math.PI / 2 - yaw, mx = cx + Math.cos(a) * rx * .9, my = cy + Math.sin(a) * ry * .9;
    art.clay(g, mx, my, rx * .055, ry * .14, '#e23b36');
    if (glow > 0) {
      g.save(); g.globalAlpha = glow; g.lineWidth = 4; g.strokeStyle = '#8b46d8';
      g.setLineDash([10, 8]); g.lineDashOffset = -performance.now() / 40;
      g.beginPath(); g.ellipse(cx, cy, rx * 1.06, ry * 1.2, 0, 0, TAU); g.stroke(); g.restore();
    }
  }
  /* hamur kutusu: açık kapaklı, içinde kubbe hamur */
  function tub(g, x, y, s, hex, clayHex) {
    const rx = s / 2, ry = s * .17, h = s * .58, top = y - h, brx = rx * .86, bry = ry * .86;
    shadow(g, x, y, rx * 1.2, ry * 1.05, .32);
    const path = () => {
      g.beginPath(); g.moveTo(x - rx, top); g.lineTo(x - brx, y - bry * .3);
      g.ellipse(x, y - bry * .3, brx, bry, 0, Math.PI, 0, true); g.lineTo(x + rx, top);
      g.ellipse(x, top, rx, ry, 0, 0, Math.PI, false); g.closePath();
    };
    clayFill(g, path, hex, x - rx, top - ry, s, h + ry);
    const band = g.createLinearGradient(x - rx, 0, x + rx, 0);
    band.addColorStop(0, 'rgba(40,20,10,.28)'); band.addColorStop(.35, 'rgba(255,255,255,.12)'); band.addColorStop(1, 'rgba(40,20,10,.35)');
    g.save(); path(); g.clip(); g.fillStyle = band; g.fillRect(x - rx, top, s, h);
    g.fillStyle = 'rgba(255,246,226,.85)'; g.fillRect(x - rx, top + h * .38, s, h * .2); // etiket şeridi
    art.clay(g, x, top + h * .48, s * .07, s * .07, clayHex); g.restore();
    g.fillStyle = dark(hex, .55); g.beginPath(); g.ellipse(x, top, rx * .9, ry * .82, 0, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.moveTo(x - rx * .9, top); g.lineTo(x - rx * .9, top - s); g.lineTo(x + rx * .9, top - s); g.lineTo(x + rx * .9, top);
    g.ellipse(x, top, rx * .9, ry * .82, 0, 0, Math.PI, false); g.closePath(); g.clip();
    art.clay(g, x, top + ry * .2, rx * .86, ry * 2.1, clayHex); g.restore();
    g.lineWidth = Math.max(2, s * .06); g.strokeStyle = light(hex, .25);
    g.beginPath(); g.ellipse(x, top, rx * .95, ry * .9, 0, 0, Math.PI); g.stroke();
  }
  /* cam kavanoz: içinde renkli hamur ya da coin */
  function jar(g, x, y, s, contents, lidHex = '#e23b36', amount = .72) {
    const w = s * .78, h = s, top = y - h, neck = top + s * .16;
    shadow(g, x, y, w * .62, w * .14, .3);
    const body = () => {
      g.beginPath(); g.moveTo(x - w * .36, neck); g.quadraticCurveTo(x - w * .5, neck + s * .04, x - w * .5, neck + s * .16);
      g.lineTo(x - w * .5, y - s * .08); g.quadraticCurveTo(x - w * .5, y, x - w * .38, y);
      g.lineTo(x + w * .38, y); g.quadraticCurveTo(x + w * .5, y, x + w * .5, y - s * .08);
      g.lineTo(x + w * .5, neck + s * .16); g.quadraticCurveTo(x + w * .5, neck + s * .04, x + w * .36, neck); g.closePath();
    };
    g.save(); body(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x - w, top, w * 2, h);
    const fillTop = y - (y - neck) * amount;
    if (contents === 'coins') {
      for (let yy = y - s * .05, k = 0; yy > fillTop; yy -= s * .07, k++) {
        for (let i = -2; i <= 2; i++) {
          const cx = x + i * w * .2 + (k % 2) * w * .1, cy = yy + Math.sin(i * 3 + k) * 1.5;
          g.fillStyle = '#b97a12'; g.beginPath(); g.ellipse(cx, cy + 1.6, w * .13, s * .04, 0, 0, TAU); g.fill();
          g.fillStyle = (i + k) % 2 ? '#f3c13a' : '#f7d35a'; g.beginPath(); g.ellipse(cx, cy, w * .13, s * .04, 0, 0, TAU); g.fill();
        }
      }
    } else {
      const list = Array.isArray(contents) ? contents : [contents];
      list.forEach((hex, i) => {
        const band = (y - fillTop) / list.length, cy = y - band * (i + .5);
        art.clay(g, x - w * .12, cy, w * .42, band * .75, hex); art.clay(g, x + w * .2, cy + band * .1, w * .38, band * .7, hex);
      });
    }
    const glass = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    glass.addColorStop(0, 'rgba(255,255,255,.5)'); glass.addColorStop(.18, 'rgba(255,255,255,.08)'); glass.addColorStop(.8, 'rgba(255,255,255,0)'); glass.addColorStop(1, 'rgba(90,60,40,.25)');
    g.fillStyle = glass; g.fillRect(x - w / 2, top, w, h);
    g.restore();
    g.lineWidth = Math.max(1.5, s * .025); g.strokeStyle = 'rgba(255,255,255,.75)'; body(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(2, s * .04); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - w * .36, neck + s * .2); g.lineTo(x - w * .36, y - s * .2); g.stroke();
    clayFill(g, () => rr(g, x - w * .42, top, w * .84, s * .17, s * .05), lidHex, x - w * .42, top, w * .84, s * .17);
    g.strokeStyle = 'rgba(60,20,10,.22)'; g.lineWidth = 1;
    for (let i = 1; i < 7; i++) { const lx = x - w * .42 + w * .84 * i / 7; g.beginPath(); g.moveTo(lx, top + s * .03); g.lineTo(lx, top + s * .14); g.stroke(); }
  }
  /* coin kesesi */
  function pouch(g, x, y, s, hex = '#c98a4b') {
    const w = s * .95, h = s * .82;
    shadow(g, x, y, w * .52, w * .13, .32);
    const neckY = y - h * .76;
    for (let i = -1; i <= 1; i++) { // ağızdan taşan coinler
      const cx = x + i * w * .14, cy = neckY - s * .06 - (i ? 0 : s * .05);
      g.fillStyle = '#b97a12'; g.beginPath(); g.ellipse(cx, cy + 2, w * .12, s * .05, i * .3, 0, TAU); g.fill();
      g.fillStyle = '#f3c13a'; g.beginPath(); g.ellipse(cx, cy, w * .12, s * .05, i * .3, 0, TAU); g.fill();
    }
    const path = () => {
      g.beginPath(); g.moveTo(x - w * .17, neckY);
      g.bezierCurveTo(x - w * .66, y - h * .5, x - w * .6, y, x, y);
      g.bezierCurveTo(x + w * .6, y, x + w * .66, y - h * .5, x + w * .17, neckY); g.closePath();
    };
    clayFill(g, path, hex, x - w * .55, neckY, w * 1.1, h * .78);
    for (let i = -2; i <= 2; i++) art.clay(g, x + i * w * .085, neckY - s * .02, w * .07, s * .07, lightHex(hex, .12));
    art.rope(g, '#7a3f18', Math.max(2.5, s * .06), [[x - w * .2, neckY + s * .04], [x, neckY + s * .07], [x + w * .2, neckY + s * .04]]);
    art.clay(g, x, y - h * .34, s * .16, s * .16, '#f3c13a');
    g.font = `800 ${Math.round(s * .125)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a8670f';
    g.fillText('HC', x, y - h * .33, s * .27);
  }
  /* ödül kutusu: hamur kurdeleli, kapağı açılabilir */
  function box(g, x, y, s, hex = '#8b46d8', ribbon = '#f3c13a', open = 0, spill = false) {
    const w = s, h = s * .66, lidH = s * .2, top = y - h;
    shadow(g, x, y, w * .62, w * .14, .32);
    if (spill) for (let i = -2; i <= 2; i++) {
      const cx = x + i * w * .16, cy = top - s * .03 - (2 - Math.abs(i)) * s * .05;
      g.fillStyle = '#b97a12'; g.beginPath(); g.ellipse(cx, cy + 2, w * .1, s * .045, i * .2, 0, TAU); g.fill();
      g.fillStyle = '#f7d35a'; g.beginPath(); g.ellipse(cx, cy, w * .1, s * .045, i * .2, 0, TAU); g.fill();
    }
    clayFill(g, () => rr(g, x - w / 2, top, w, h, s * .08), hex, x - w / 2, top, w, h);
    g.fillStyle = 'rgba(40,20,10,.18)'; g.fillRect(x - w / 2, top, w, s * .05);
    clayFill(g, () => rr(g, x - s * .08, top, s * .16, h, s * .04), ribbon, x - s * .08, top, s * .16, h);
    g.save(); g.translate(x - w * .56, top - (open ? s * .2 * open : 0)); g.rotate(-open * .35);
    clayFill(g, () => rr(g, 0, -lidH * .8, w * 1.12, lidH, s * .06), lightHex(hex, .1), 0, -lidH * .8, w * 1.12, lidH);
    clayFill(g, () => rr(g, w * .56 - s * .085, -lidH * .8, s * .17, lidH, s * .04), ribbon, w * .56 - s * .085, -lidH * .8, s * .17, lidH);
    const bx = w * .56, by = -lidH * .85;
    art.clay(g, bx - s * .14, by - s * .08, s * .15, s * .09, ribbon, -.5);
    art.clay(g, bx + s * .14, by - s * .08, s * .15, s * .09, ribbon, .5);
    art.clay(g, bx, by - s * .05, s * .07, s * .065, ribbon);
    g.restore();
  }
  /* oyuncak tamir aletleri */
  function hammer(g, x, y, s, angle = 0) {
    g.save(); g.translate(x, y); g.rotate(angle);
    art.rope(g, '#f3c13a', s * .14, [[0, 0], [0, -s * .78]]);
    art.clay(g, 0, -s * .02, s * .1, s * .08, '#e9a92a');
    clayFill(g, () => rr(g, -s * .3, -s * .98, s * .6, s * .26, s * .1), '#e23b36', -s * .3, -s * .98, s * .6, s * .26);
    g.restore();
  }
  function wrench(g, x, y, s, angle = 0) {
    g.save(); g.translate(x, y); g.rotate(angle);
    art.rope(g, '#2563eb', s * .13, [[0, 0], [0, -s * .7]]);
    art.rope(g, '#2563eb', s * .13, ringPoints(0, -s * .82, s * .15, s * .15, -.9, Math.PI + .9, 14).map(([px, py]) => [px, py]));
    art.clay(g, 0, 0, s * .085, s * .085, '#2563eb');
    g.restore();
  }
  function driver(g, x, y, s, angle = 0) {
    g.save(); g.translate(x, y); g.rotate(angle);
    art.rope(g, '#b8c0cc', s * .06, [[0, -s * .38], [0, -s * .9]]);
    art.clay(g, 0, -s * .2, s * .12, s * .24, '#2a9d5c');
    g.restore();
  }
  function plaque(g, x, y, text, s) {
    g.font = `800 ${Math.round(s)}px ${FONT}`;
    const tw = Math.min(g.measureText(text).width, s * 9), w = tw + s * 1.4, h = s * 1.6;
    g.save(); g.translate(x, y); g.rotate(-.04);
    shadow(g, 0, h * .55, w * .55, h * .25, .3);
    clayFill(g, () => rr(g, -w / 2, -h / 2, w, h, h * .4), '#fff1d2', -w / 2, -h / 2, w, h);
    art.rope(g, '#d39a5c', Math.max(2, s * .16), (() => { const p = []; const r = h * .32, x0 = -w / 2 + h * .16, y0 = -h / 2 + h * .16, ww = w - h * .32, hh = h - h * .32;
      for (const [a, b] of [[x0 + r, y0], [x0 + ww - r, y0]]) p.push([a, b]);
      p.push(...ringPoints(x0 + ww - r, y0 + r, r, r, -Math.PI / 2, 0, 5).slice(1)); p.push([x0 + ww, y0 + hh - r]);
      p.push(...ringPoints(x0 + ww - r, y0 + hh - r, r, r, 0, Math.PI / 2, 5).slice(1)); p.push([x0 + r, y0 + hh]);
      p.push(...ringPoints(x0 + r, y0 + hh - r, r, r, Math.PI / 2, Math.PI, 5).slice(1)); p.push([x0, y0 + r]);
      p.push(...ringPoints(x0 + r, y0 + r, r, r, Math.PI, Math.PI * 1.5, 5).slice(1)); return p; })(), .9);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(text, 0, s * .1 + 1, tw);
    g.fillStyle = '#7b3a12'; g.fillText(text, 0, s * .1, tw);
    g.restore();
  }
  function sparkle(g, x, y, r, a = 1, color = '#ffe07a') {
    g.save(); g.globalAlpha *= a; g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rad = i % 2 ? r * .32 : r; g.lineTo(x + Math.cos(an) * rad, y + Math.sin(an) * rad); }
    g.closePath(); g.fill(); g.restore();
  }
  function label(g, x, y, text, size, a = 1, color = '#fff6e6', stroke = '#7b3a12') {
    g.save(); g.globalAlpha *= a; g.font = `800 ${Math.round(size)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * .28; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); g.restore();
  }

  /* ---------- yetenek ağacı (arka plan) ---------- */
  /* yana doğru büyüyen hamur ağacı: soldaki saksıdan dört dal, her dalda üç düğüm */
  const ROWS = { speed: .16, jump: .39, armor: .62, guard: .85 };
  const TREE = Object.fromEntries(Object.entries(ROWS).map(([k, y]) => [k, [[.5, y], [.7, y], [.9, y]]]));
  const ROOT = [.03, .5], TRUNK = [.14, .5], FORK = .27;
  function tree(g, w, h, levels, t = 0) {
    const P = ([x, y]) => [x * w, y * h], tw = clamp(h * .05, 9, 15);
    for (const [key, nodes] of Object.entries(TREE)) {
      const y = ROWS[key], line = smooth([ROOT, TRUNK, [FORK, y], ...nodes].map(P), 10), lvl = levels[key] || 0, color = ICON_COLORS[key];
      art.rope(g, '#b97d4a', tw * .8, line.slice(10));
      if (lvl) {
        art.rope(g, color, tw * .84, line.slice(10, (2 + lvl) * 10 + 1));
        for (let k = 0; k < lvl; k++) { // filiz yaprakları
          const [nx, ny] = P(nodes[k]), sw = reduce.matches ? 0 : Math.sin(t * 2 + k + nx) * .12, up = k % 2 ? 1 : -1;
          art.clay(g, nx - tw * 2.3, ny + up * tw * .9, tw * .7, tw * .34, '#4caf50', up * .5 + sw);
        }
      }
    }
    art.rope(g, '#8a5a30', tw * 1.5, [P(ROOT), P(TRUNK)]);
    const px = w * .045, py = h * .5, pw = clamp(w * .07, 22, 40), ph = pw * 1.15; // saksı
    shadow(g, px, py + ph * .55, pw * .8, pw * .2, .3);
    clayFill(g, () => { g.beginPath(); g.moveTo(px - pw * .62, py - ph * .45); g.lineTo(px + pw * .62, py - ph * .45); g.lineTo(px + pw * .45, py + ph * .52); g.lineTo(px - pw * .45, py + ph * .52); g.closePath(); }, '#c96a3a', px - pw * .62, py - ph * .45, pw * 1.24, ph);
    art.rope(g, '#d97c48', pw * .26, [[px - pw * .66, py - ph * .42], [px + pw * .66, py - ph * .42]]);
    for (let i = 0; i < 4; i++) art.clay(g, px + (i - 1.5) * pw * .3, py - ph * .5, pw * .16, pw * .12, ['#2a9d5c', '#f3c13a', '#e23b36', '#2563eb'][i]);
  }

  /* ---------- sahne denetleyicisi ---------- */
  /* Blender'da modellenen tezgâh arka planları (art/haz/tezgah.py). Tabla ortası resimde 600×633, yarıçapı 217. */
  const BENCH = { w: 1200, h: 800, cx: 600, cy: 633, rx: 217, ry: 60 }, scenes = {};
  function bench(kind) {
    const im = scenes[kind] || (scenes[kind] = Object.assign(new Image(), { src: 'assets/at/' + (kind === 'weapon' ? 'silah' : 'karakter') + '.webp' }));
    return im.complete && im.naturalWidth ? im : null;
  }
  function plate(g, L, yaw, glow, dots) { // tablanın dönen boncukları
    const { cx, cy, rx, ry } = L;
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 - yaw + i * TAU / 10, d = 1 + .12 * Math.sin(a);
      art.clay(g, cx + Math.cos(a) * rx * .8, cy - ry * .06 + Math.sin(a) * ry * .8, rx * .042 * d, rx * .026 * d, dots[i % dots.length]);
    }
    if (glow > 0) {
      g.save(); g.globalAlpha = glow; g.lineWidth = 4; g.strokeStyle = '#8b46d8'; g.setLineDash([10, 8]); g.lineDashOffset = -performance.now() / 40;
      g.beginPath(); g.ellipse(cx, cy, rx * 1.1, ry * 1.25, 0, 0, TAU); g.stroke(); g.restore();
    }
  }
  function create(host, { visible, character: paintChar }) {
    const cv = document.createElement('canvas'); host.append(cv);
    cv.setAttribute('role', 'img'); cv.tabIndex = 0;
    const g = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0;
    let yaw = .4, pitch = 0, vel = 0, drag = null, idle = 9, hinted = false, hover = 0, hoverOn = false;
    let scene = { kind: 'character' }, anims = [], cheer = null, crumbs = [];
    const time0 = performance.now();
    let shownAt = 0, walkUntil = 0, space; // space: silah tezgâhında düğmelerin açık bıraktığı [üst, alt] aralık

    function resize() {
      const r = host.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !r.height) return false;
      if (Math.round(r.width * dpr) !== cv.width || Math.round(r.height * dpr) !== cv.height) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      if (w !== r.width || h !== r.height) space = undefined;
      w = r.width; h = r.height; return true;
    }
    cv.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, yaw, pitch, lx: e.clientX, lt: performance.now() }; vel = 0; hinted = true;
      cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const now = performance.now(), dt = Math.max(8, now - drag.lt);
      yaw = drag.yaw - (e.clientX - drag.x) * .013;
      if (scene.kind === 'weapon') pitch = clamp(drag.pitch + (e.clientY - drag.y) * .006, -.55, .55);
      vel = -(e.clientX - drag.lx) * .013 / dt * 1000; drag.lx = e.clientX; drag.lt = now; idle = 0;
    });
    const up = () => { if (!drag) return; if (performance.now() - drag.lt > 90) vel = 0; drag = null; cv.style.cursor = ''; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { vel = (e.key === 'ArrowLeft' ? 1 : -1) * 4; idle = 0; hinted = true; e.preventDefault(); }
    });

    function addCrumbs(x, y, n, colors, power = 1) {
      if (reduce.matches) return;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = (90 + Math.random() * 160) * power;
        crumbs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5 + Math.random() * 3.5, c: colors[i % colors.length], l: .7 + Math.random() * .5, t: 0 });
      }
      if (crumbs.length > 90) crumbs.splice(0, crumbs.length - 90);
    }

    /* yerleşim: masa çizgisi, platform, karakter ölçüsü */
    function layout() {
      const wide = w / h > 1.25, top = h * (wide ? .56 : .6);
      const cx = w / 2, cy = h * (wide ? .8 : .79), rx = Math.min(w * (wide ? .23 : .3), h * .36), ry = rx * .28;
      const size = Math.min((cy - h * .13) / 1.42, w * .5), im = scene.kind === 'coins' ? null : bench(scene.kind);
      if (!im) return { wide, top, cx, cy, rx, ry, size };
      // Resim tablanın ortasından sabitlenir ve kutuyu her oranda kaplar.
      const k = Math.max(w / BENCH.w, cy / BENCH.cy, (h - cy) / (BENCH.h - BENCH.cy));
      return { wide, top, cx, cy, rx: BENCH.rx * k, ry: BENCH.ry * k, size, im, k };
    }

    function drawCharacterProps(L, t, setup) {
      const { top, wide } = L, s = clamp(Math.min(w, h * 1.4) * .17, 34, 70);
      bunting(g, w, h * .02, t);
      const leftX = wide ? w * .12 : w * .1, rightX = wide ? w * .88 : w * .9, y0 = top + (h - top) * .42;
      tub(g, leftX + s * .25, y0 - s * .12, s * .82, '#f3c13a', '#2563eb');
      tub(g, leftX - s * .05 + s * .55, y0 + s * .32, s * .92, '#e23b36', '#f3c13a');
      tub(g, rightX - s * .1, y0 + s * .1, s * .9, '#2a9d5c', shopColor(setup?.body) || '#e23b36');
      art.clay(g, rightX - s * .82, y0 + s * .5, s * .13, s * .12, '#8b46d8');
      art.clay(g, rightX - s * .62, y0 + s * .62, s * .1, s * .09, '#f07aa8');
      art.rope(g, '#f08a24', s * .11, smooth([[rightX - s * .2, y0 + s * .62], [rightX + s * .05, y0 + s * .7], [rightX + s * .2, y0 + s * .58]], 6));
    }
    function shopColor(id) { try { return window.SavrulWorkshop.pickColor(id); } catch { return null; } }

    function drawWeaponProps(L, t) {
      const { top } = L, s = clamp(Math.min(w, h * 1.4) * .2, 40, 84);
      const pegY = top * .78;
      hammer(g, w * .14, pegY, s, -.25); wrench(g, w * .26, pegY - s * .05, s * .9, .15); driver(g, w * .84, pegY, s * .95, .2);
      hammer(g, w * .74, pegY + s * .04, s * .7, .4);
      for (const [x, y] of [[w * .14, pegY - s * .98], [w * .26, pegY - s * .92], [w * .84, pegY - s * .9], [w * .74, pegY - s * .66]]) {
        g.fillStyle = '#8a5a30'; g.beginPath(); g.arc(x, y + 2, 2.6, 0, TAU); g.fill();
      }
      const y0 = top + (h - top) * .5;
      box(g, w * .1 + s * .1, y0 + s * .1, s * .62, '#2563eb', '#f3c13a');
      art.clay(g, w * .9 - s * .15, y0 + s * .45, s * .13, s * .12, '#b8c0cc');
      art.clay(g, w * .9 + s * .05, y0 + s * .5, s * .1, s * .09, '#b8c0cc');
      art.clay(g, w * .9 - s * .05, y0 + s * .28, s * .09, s * .08, '#e23b36');
    }
    function drawCoinProps(L, t) {
      const { top, wide } = L, s = clamp(Math.min(w, h * 1.4) * .17, 34, 66);
      const sy = top * .62; shelf(g, w * .06, sy, w * .88);
      const cols = [['#e23b36', '#f3c13a'], ['#2563eb', '#f07aa8'], ['#2a9d5c', '#8b46d8'], ['#f08a24', '#15bcb0']];
      const n = wide ? 4 : 5;
      for (let i = 0; i < n; i++) {
        const x = w * (.14 + i * .72 / (n - 1)), c = cols[i % cols.length];
        jar(g, x, sy - 5, s * (.82 + (i % 2) * .12), i === 1 ? 'coins' : [c[0], c[1], c[0]], c[1], .8);
      }
      const y0 = top + (h - top) * .36;
      pouch(g, w * .12 + s * .05, y0, s * .9);
      box(g, w * .88 - s * .05, y0, s * .8, '#8b46d8', '#f3c13a', 0, true);
    }

    function abilityFx(L, t, ab, x, y, size) {
      if (!ab) return { lift: 0, frame: 0 };
      const lvl = Math.max(1, ab.level), color = ICON_COLORS[ab.key];
      if (ab.key === 'speed') {
        g.save(); g.lineCap = 'round';
        for (let i = 0; i < 2 + lvl; i++) { // rüzgâr çizgileri
          const yy = y - size * (.25 + i * .2), span = size * .5, off = reduce.matches ? span * .3 : (t * 240 + i * 53) % span;
          g.globalAlpha = .85 * (1 - off / span); g.strokeStyle = i % 2 ? '#ffffff' : lightHex(color, .55); g.lineWidth = Math.max(2.5, size * .035);
          g.beginPath(); g.moveTo(x - size * .48 - off, yy); g.lineTo(x - size * .48 - off - size * .22, yy); g.stroke();
        }
        g.restore();
        const f = reduce.matches ? 0 : Math.floor(t * 9) % 4;
        return { lift: 0, frame: [1, 0, 2, 0][f] };
      }
      if (ab.key === 'jump') {
        const ph = reduce.matches ? .5 : (t * 1.3) % 1, hop = Math.sin(ph * Math.PI);
        const lift = hop * size * (.25 + lvl * .07);
        const coils = 4, pts = [];
        for (let i = 0; i <= coils * 2; i++) pts.push([x + (i % 2 ? 1 : -1) * size * .12 * (i && i < coils * 2 ? 1 : 0), y - (i / (coils * 2)) * Math.max(4, lift * .9 + 4)]);
        if (lift > 2) art.rope(g, '#b8c0cc', Math.max(2, size * .04), pts);
        return { lift, frame: hop > .1 ? (ph < .5 ? 3 : 4) : 5 };
      }
      return { lift: 0, frame: 0, after: () => {
        if (ab.key === 'armor') {
          for (let i = 0; i < 3 + lvl; i++) {
            const a = (reduce.matches ? 0 : t * .8) + i * TAU / (3 + lvl), px = x + Math.cos(a) * size * .62, py = y - size * .55 + Math.sin(a) * size * .22;
            if (Math.sin(a) > -.2) art.clay(g, px, py, size * .11, size * .085, '#9a6a3a', a);
          }
        } else if (ab.key === 'guard') {
          const r = size * (.68 + .04 * Math.sin(t * 3)), cy = y - size * .58;
          g.save(); g.globalAlpha = .18 + lvl * .06; g.fillStyle = '#7fdcf5'; g.beginPath(); g.ellipse(x, cy, r, r * 1.02, 0, 0, TAU); g.fill();
          g.globalAlpha = .7; g.lineWidth = 2 + lvl; g.strokeStyle = '#d6f6ff'; g.beginPath(); g.ellipse(x, cy, r, r * 1.02, 0, 0, TAU); g.stroke();
          g.globalAlpha = .9; g.lineWidth = 3; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.arc(x, cy, r * .82, -2.5, -1.9); g.stroke(); g.restore();
        }
      } };
    }

    function drawCharacter(L, t) {
      const { cx, cy, rx, ry } = L;
      if (L.im) plate(g, L, yaw, hover, ['#e8413c', '#ffc22e', '#2fae66', '#2f6fe0', '#7b3fc9']); else turntable(g, cx, cy, rx, ry, yaw, '#f2e6cc', hover);
      const craft = anims.find(a => a.kind === 'craft');
      const setup = scene.setup;
      if (!setup) return;
      let sx = 1, sy = 1, reveal = 1;
      const pop = anims.find(a => a.kind === 'pop' || a.kind === 'level');
      if (pop) { const k = pop.p; sy = 1 + Math.sin(k * Math.PI * 2.2) * .14 * (1 - k); sx = 1 - (sy - 1) * .7; }
      if (craft) reveal = craft.p < .72 ? 0 : backOut(seg(craft.p, .72, 1));
      if (reveal <= 0) return;
      const age = cheer ? Math.max(0, t - cheer.t0) : Infinity;
      const dance = age < art.CHEER_LEN ? cheer.id : null;
      const pose = dance ? art.cheerPose(dance, age) : null;
      const overhead = art.hasOrbit(setup);
      const demo = Math.max(0, walkUntil - t);
      const walking = !dance && !reduce.matches && (scene.walk || demo > 0 || scene.ability?.key === 'speed');
      const body = art.headHeight(setup);
      // Reserve the whole arc for the preview. Changing the zoom on each frame cancels the jump.
      const extra = scene.ability?.key === 'jump' ? .6 : dance || scene.focus === 'cheer' ? .50 :
        walking || scene.focus ? (setup.motion === 'spring' ? .31 : .15) : 0;
      const headroom = body + (overhead ? art.orbitHeight : 0) + extra;
      const size = scene.focus || overhead || dance
        ? Math.min(w * (dance ? .47 : .53), (cy - h * .10) / (headroom * Math.max(1,sy)))
        : L.size;
      const fx = abilityFx(L, t, scene.ability, cx, cy, size);
      const frame = fx.frame || (walking ? [1,0,2,0][Math.floor(t*7)%4] : 0);
      g.save(); g.translate(cx, cy); g.scale(sx * reveal, sy * reveal); g.translate(-cx, -cy);
      const airborne = fx.lift/size + (pose?.lift || 0)/100;
      shadow(g, cx+(pose?.dx || 0)*size/100, cy, size * .42 * (1 - Math.min(.5, airborne)), size * .09, .3);
      const turn = demo > 0 && !dance ? (reduce.matches ? .66 : .66 * Math.sin(demo * Math.PI / 2.4)) : 0;
      paintChar(g, setup, cx, cy - fx.lift, size, { yaw:yaw+turn, frame, walk:walking, time:t, pose, orbit:overhead,
        cheer:dance, cheerTime:age, bubble:!!dance, bubbleScale:.67, maxX:w-6 });
      g.restore();
      fx.after?.();
      // Show trained skills beside the workbench without covering the costume.
      const badge = Math.min(w*.13, h*.094);
      let row=0;
      for (const [key,level] of Object.entries(scene.abilities)) {
        if (!level) continue;
        const bx = w*.09, by = h*.11 + row++*badge*1.3; // hamur madalyon içinde
        shadow(g, bx, by + badge*.62, badge*.6, badge*.2, .25);
        art.clay(g, bx, by, badge*.68, badge*.66, '#ffc22e'); art.clay(g, bx, by, badge*.55, badge*.53, '#fff6e2');
        art.part(g,key,bx,by,badge*.84,level);
      }
    }
    function drawWeapon(L, t) {
      const { cx, cy, rx, ry, size } = L;
      void size;
      if (L.im) plate(g, L, yaw, hover, ['#ffc22e', '#2f7fc9', '#e8674a']); else turntable(g, cx, cy, rx * .92, ry * .92, yaw, '#e9dcc0', hover);
      const im = window.SavrulClay?.select(scene.image,scene.extra) || scene.image; if (!im || !im.complete || !im.naturalWidth) return;
      const hm = anims.find(a => a.kind === 'hammer');
      let squash = 1;
      if (hm) { for (const hit of [.28, .52, .76]) { const d = hm.p - hit; if (d > 0 && d < .1) squash = Math.min(squash, 1 - .12 * (1 - d / .1)); } }
      if (space === undefined) space = scene.space?.() || null;
      const fit = space ? Math.min(w * .66 / im.naturalWidth, (space[1] - space[0]) * 1.1 / im.naturalHeight) // resimlerin kenarı boş
        : Math.min(w * .58 / im.naturalWidth, (cy - L.top * .35) * (im.naturalHeight>im.naturalWidth ? .93 : .56) / im.naturalHeight);
      const bob = reduce.matches ? 0 : Math.sin(t * 2) * 3, ww = im.naturalWidth * fit, hh = im.naturalHeight * fit;
      const wy = (space ? (space[0] + space[1]) / 2 : cy - ry * .6 - hh * .72) + bob;
      art.clay(g, cx, cy - 2, size * .17, size * .075, '#e8674a');
      art.rope(g, '#e8674a', Math.max(6, size * .085), [[cx, cy - 3], [cx, wy + hh * .06]]);
      shadow(g, cx, cy + 2, ww * .4, ry * .5, .25);
      g.save(); g.translate(cx, wy); g.scale(1 / squash > 1 ? 1 + (1 - squash) * .5 : 1, squash); g.translate(-cx, -wy);
      art.drawWeapon3D(g, im, cx, wy, ww, hh, scene.skin, { ...scene.extra, time: t }, yaw - .4, pitch);
      g.restore();
      if (hm) {
        const p = hm.p, swing = Math.max(...[.28, .52, .76].map(hit => { const d = (p - hit + .14) / .14; return d > 0 && d < 1 ? Math.sin(d * Math.PI / 2) : d >= 1 && d < 1.7 ? 1 - (d - 1) / .7 : 0; }));
        const hx = cx + ww * .42, hy = wy - hh * .1, s = size * .7;
        g.save(); g.globalAlpha = Math.min(1, p * 8, (1 - p) * 6);
        hammer(g, hx + s * .5, hy + s * .55, s, -1.1 + swing * .95); g.restore();
        for (const hit of [.28, .52, .76]) if (p > hit && !hm[hit]) { hm[hit] = 1; addCrumbs(cx + ww * .15, wy - hh * .2, 10, ['#ffe07a', '#f3c13a', '#fff'], .9); }
        if (p > .8) label(g, cx, Math.max(wy - hh * .7 - (p - .8) * 60, space ? space[0] + 14 : 0), hm.text, clamp(size * .2, 15, 26), Math.min(1, (1 - p) * 6));
      }
    }
    function drawCoins(L, t) {
      const { cx, cy, rx, ry, size } = L;
      turntable(g, cx, cy, rx * .95, ry * .95, yaw, '#f6e7b8', hover);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.1, px = cx + Math.cos(a) * rx * .45, py = cy + Math.sin(a) * ry * .45;
        g.fillStyle = '#b97a12'; g.beginPath(); g.ellipse(px, py + 2, rx * .14, ry * .3, 0, 0, TAU); g.fill();
        g.fillStyle = '#f3c13a'; g.beginPath(); g.ellipse(px, py, rx * .14, ry * .3, 0, 0, TAU); g.fill();
      }
      const r = Math.min(size * .3, w * .15, (cy - L.top * .7) * .36), bob = reduce.matches ? 0 : Math.sin(t * 2.2) * 4;
      shadow(g, cx, cy, r * .8, ry * .45, .3);
      art.rope(g, '#d39a1e', Math.max(4, r * .14), [[cx, cy], [cx, cy - r * .9]]);
      art.drawCoin3D(g, cx, cy - r * 1.55 + bob, r, yaw);
      const rain = anims.find(a => a.kind === 'coins');
      if (rain) for (let i = 0; i < 12; i++) {
        const st = i / 16, p = seg(rain.p, st, st + .45); if (p <= 0 || p >= 1) continue;
        const px = cx + (((i * 37) % 11) / 10 - .5) * rx * 1.6, py = -20 + (cy - 10 + 20) * easeOut(p) ** 1.6;
        art.drawCoin3D(g, px, py, r * .28, t * 6 + i);
      }
    }
    function drawCraft(L, t, a) {
      const { cx, cy, size } = L, p = a.p, colors = a.colors;
      const center = [cx, cy - size * .55];
      const n = colors.length;
      if (p < .72) {
        const gather = easeOut(seg(p, 0, .38)), knead = seg(p, .36, .72);
        if (gather < 1) colors.forEach((c, i) => {
          const from = [i % 2 ? w * .9 : w * .1, h * (.66 + (i % 3) * .06)], ang = i / n * TAU + t * 3;
          const x = from[0] + (center[0] + Math.cos(ang) * size * .25 * (1 - gather) - from[0]) * gather;
          const y = from[1] + (center[1] - from[1]) * gather - Math.sin(gather * Math.PI) * size * .5;
          art.clay(g, x, y, size * .13, size * .12, c, ang);
        });
        if (p > .3) {
          const sq = Math.sin(knead * Math.PI * 6), r = size * (.22 + .1 * seg(p, .3, .5));
          const main = colors[0];
          shadow(g, center[0], cy, r * 1.1, r * .3, .28);
          const rx2 = r * (1 + sq * .22), ry2 = r * (1 - sq * .2), cy2 = center[1] + sq * r * .12;
          art.clay(g, center[0], cy2, rx2, ry2, main, knead * 4);
          for (let i = 1; i < n; i++) { // içine bastırılan renkli parçalar dönerek kaybolur
            const an = knead * 9 + i * TAU / (n - 1), fade = 1 - seg(knead, .35, 1), rr2 = r * .16 * (.4 + .6 * fade);
            if (fade <= 0) continue;
            g.globalAlpha = .4 + .6 * fade;
            art.clay(g, center[0] + Math.cos(an) * rx2 * .5, cy2 + Math.sin(an) * ry2 * .42, rr2, rr2 * .8, colors[i], an);
            g.globalAlpha = 1;
          }
          if (Math.abs(sq) > .9 && !reduce.matches && Math.random() < .3) addCrumbs(center[0] + (Math.random() - .5) * r, cy2 + ry2 * .6, 2, colors, .5);
        }
      }
      if (p >= .72 && !a.popped) { a.popped = 1; addCrumbs(center[0], center[1], 26, colors, 1.2); }
      if (p > .72) label(g, cx, h * .14 - (p - .72) * 30, a.text, clamp(size * .2, 15, 26), Math.min(1, (1 - p) * 5));
    }

    function frame(now) {
      raf = 0;
      if (!visible()) return;
      if (!resize()) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      const t = (now - time0) / 1000;
      if (!drag) {
        yaw += vel * dt; vel *= Math.pow(.05, dt); if (Math.abs(vel) < .05) vel = 0;
        idle += dt;
        if (idle > 3 && !vel && !reduce.matches) {
          if (scene.kind === 'character') { const face = scene.focus ? .18 : .4, home = face + Math.round((yaw - face) / TAU) * TAU; yaw += (home - yaw) * Math.min(1, dt * 1.6); }
          else yaw += dt * .45;
          pitch *= Math.pow(.3, dt);
        }
      }
      hover += ((hoverOn ? 1 : 0) - hover) * Math.min(1, dt * 10);
      for (const a of anims) { a.t += dt; a.p = Math.min(1, a.t / a.dur); }
      anims = anims.filter(a => a.p < 1);

      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const L = layout();
      if (L.im) { g.imageSmoothingQuality = 'high'; g.drawImage(L.im, L.cx - BENCH.cx * L.k, L.cy - BENCH.cy * L.k, BENCH.w * L.k, BENCH.h * L.k); }
      else { wall(g, w, L.top); desk(g, w, h, L.top); }
      const hint = !scene.space && !scene.focus && !hinted && t - shownAt < 7 ? Math.min(1, (t - shownAt) * 2, (7 - t + shownAt) * 1.5) : 0;
      if (scene.kind === 'weapon') { if (!L.im) drawWeaponProps(L, t); drawWeapon(L, t); }
      else if (scene.kind === 'coins') { drawCoinProps(L, t); drawCoins(L, t); }
      else {
        if (!L.im) drawCharacterProps(L, t, scene.setup); drawCharacter(L, t);
        const craft = anims.find(a => a.kind === 'craft'); if (craft) drawCraft(L, t, craft);
        if (scene.name != null && hint < 1) { g.save(); g.globalAlpha = 1 - hint; plaque(g, w * .5, h - clamp(h * .07, 13, 22), scene.name || 'İsimsiz hamur', clamp(h * .052, 11, 16)); g.restore(); }
        const lv = anims.find(a => a.kind === 'level');
        if (lv) {
          for (let i = 0; i < 8; i++) { const an = i * TAU / 8 + lv.p * 3, rr2 = L.size * (.5 + lv.p * .4); sparkle(g, L.cx + Math.cos(an) * rr2, L.cy - L.size * .55 + Math.sin(an) * rr2 * .8, 6 + 4 * Math.sin(lv.p * 9 + i), 1 - lv.p); }
          label(g, L.cx, L.cy - L.size * 1.25 - lv.p * 24, lv.text, clamp(L.size * .2, 15, 26), Math.min(1, (1 - lv.p) * 5));
        }
      }
      for (const c of crumbs) { c.t += dt; c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
      crumbs = crumbs.filter(c => c.t < c.l);
      for (const c of crumbs) { g.globalAlpha = Math.min(1, (c.l - c.t) * 4); art.clay(g, c.x, c.y, c.r, c.r * .85, c.c); }
      g.globalAlpha = 1;
      if (hint > 0) { // ipucu isim plakasının yerinde durur, karakteri ve tablayı kapatmaz
        const sw = reduce.matches ? 0 : Math.sin(t * 3) * 4;
        g.save(); g.globalAlpha = hint; g.font = `800 ${clamp(h * .05, 11, 15)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const text = '‹ çevirmek için sürükle ›', tw = g.measureText(text).width + 24, y = h - clamp(h * .07, 13, 22), hh = clamp(h * .1, 22, 32);
        shadow(g, w / 2 + sw, y + hh * .55, tw * .5, hh * .22, .3);
        g.fillStyle = '#c9851c'; rr(g, w / 2 - tw / 2 + sw, y - hh / 2 + 3, tw, hh, hh / 2); g.fill();
        g.fillStyle = '#ffd75a'; rr(g, w / 2 - tw / 2 + sw, y - hh / 2, tw, hh, hh / 2); g.fill();
        g.fillStyle = '#5b2a08'; g.fillText(text, w / 2 + sw, y + 1); g.restore();
      }
      if (hover > .02) { g.save(); g.globalAlpha = hover; label(g, L.cx, space ? space[0] + 16 : h * .1, 'Bırak, giydir!', clamp(h * .07, 15, 22), 1, '#fff6e6', '#4b2380'); g.restore(); }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    return {
      start,
      set(next) {
        const kindChanged = next.kind !== scene.kind;
        if (kindChanged || next.focus !== scene.focus) walkUntil = 0;
        if (kindChanged || next.setup?.cheer !== cheer?.id || next.focus !== 'cheer') cheer = null;
        if (next.focus && next.focus !== scene.focus) { yaw=.18; vel=0; idle=0; }
        scene = next; space = undefined;
        if (kindChanged || !shownAt) shownAt = (performance.now() - time0) / 1000;
        if (kindChanged) { pitch = 0; vel = 0; yaw = next.kind === 'weapon' ? .4 : .4; idle = 0; }
        cv.setAttribute('aria-label', next.kind === 'weapon' ? 'Silah tezgâhı. Çevirmek için sürükle.' : next.kind === 'coins' ? 'Dükkân tezgâhı.' : 'Karakter platformu. Çevirmek için sürükle.');
        start();
      },
      play(kind, data = {}) {
        if (reduce.matches && kind !== 'craft') return;
        anims = anims.filter(a => a.kind !== kind);
        const dur = { pop: .5, level: 1.2, hammer: 1.35, craft: 2.1, coins: 1.5 }[kind] || .6;
        anims.push({ kind, t: 0, p: 0, dur: reduce.matches ? .3 : dur, ...data });
        const L = w ? layout() : null;
        if (L && kind === 'pop') addCrumbs(L.cx, L.cy - L.size * .5, 12, data.colors || ['#e23b36', '#f3c13a', '#2a9d5c', '#2563eb', '#8b46d8']);
        if (L && kind === 'level') addCrumbs(L.cx, L.cy - L.size * .5, 18, ['#ffe07a', '#f3c13a', data.color || '#8b46d8']);
        idle = 0; start();
      },
      walk() { walkUntil = (performance.now()-time0)/1000 + 2.4; start(); },
      cheer(id) { cheer = { id, t0: (performance.now() - time0) / 1000 }; start(); },
      rect: () => host.getBoundingClientRect(),
      hover(on) { hoverOn = Boolean(on); start(); },
      get busy() { return anims.some(a => a.kind === 'craft'); }
    };
  }

  return { create, icon, tree, TREE, ICON_COLORS, jar, pouch, box, tub, shadow, label };
})();

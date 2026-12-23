'use strict';
/* Işınlayan portal: haritada iki sabit halka durur, birinden giren diğerinden çıkar.
   Kurallar saf işlevlerdir (test/portals.test.cjs). Çizim iki önbellekli resimden oluşur, kare başına geçiş kurmaz. */
const SavrulPortals = (() => {
  // dx/up/down: giriş alanı. wait: iki geçiş arası (sn). keep: çıkışta kalan yatay hız. hop: çıkıştaki küçük sıçrama.
  const RULE = { dx: 24, up: 62, down: 8, wait: .9, keep: .45, hop: -170 };
  const inside = (a, p) => Math.abs(p.x - a.x) < RULE.dx && a.y - p.y < RULE.up && a.y - p.y > -RULE.down;
  /* pairs: [[uç, uç], …], uç = { x, y, pl }. Geçiş olacaksa { from, to } döner.
     Çıkan oyuncu halkadan ayrılmadan geri dönmez; bekleme bitince halkada duran yeniden geçer. */
  function step(p, pairs, dt) {
    p.portT = Math.max(0, (p.portT || 0) - dt);
    for (const [a, b] of pairs) {
      const from = inside(a, p) ? a : inside(b, p) ? b : null;
      if (!from) continue;
      if (p.portIn || p.portT > 0) return null;
      p.portIn = true; p.portT = RULE.wait;
      return { from, to: from === a ? b : a };
    }
    p.portIn = false;
    return null;
  }
  /* Bot: hedefe portaldan gitmek belirgin biçimde kısaysa girilecek halkanın yeri, değilse null. */
  function plan(p, ground, tx, ty, pairs) {
    const far = (x, y, u, v) => Math.abs(x - u) + Math.abs(y - v) * 1.6;
    let best = null, cost = far(p.x, p.y, tx, ty) * .7;
    for (const [a, b] of pairs) for (const [s, e] of [[a, b], [b, a]]) {
      if (s.pl !== ground || p.portIn && inside(s, p)) continue;
      const via = Math.abs(s.x - p.x) + far(e.x, e.y, tx, ty) + 150;
      if (via < cost) { cost = via; best = s.x; }
    }
    return best;
  }
  /* ---------- çizim ---------- */
  const RX = 21, RY = 30, MID = 41, HOT = .4;
  let ring = null, swirl = null;
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function paintSwirl() {
    const c = canvas(128, 128), g = c.getContext('2d');
    g.translate(64, 64); g.beginPath(); g.arc(0, 0, 63, 0, 7); g.clip();
    const deep = g.createRadialGradient(0, 0, 4, 0, 0, 64);
    deep.addColorStop(0, '#fff6e2'); deep.addColorStop(.16, '#9ff5ee'); deep.addColorStop(.42, '#3aa9c9'); deep.addColorStop(.75, '#5a35b8'); deep.addColorStop(1, '#2e1766');
    g.fillStyle = deep; g.fillRect(-64, -64, 128, 128);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // Üç hamur kolu: önce koyu oyuk, üstüne açık şerit.
    for (const [color, width, shift] of [['#2e1766a0', 13, 3], ['#6fe9e2', 9, 0], ['#d9fffb', 3, -2.4]]) {
      g.strokeStyle = color; g.lineWidth = width;
      for (let arm = 0; arm < 3; arm++) {
        g.beginPath();
        for (let k = 0; k <= 22; k++) { const u = k / 22, a = arm * 2.094 + u * 3.5, r = 9 + u * 52; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + shift); }
        g.stroke();
      }
    }
    return c;
  }
  function paintRing(clay) {
    const c = canvas(210, 260), g = c.getContext('2d');
    g.scale(2.5, 2.5); g.translate(42, 50);
    for (const s of [-1, 1]) clay(g, s * 15, 40, 14, 8, '#6a3fc4');
    for (let k = 0; k < 20; k++) {
      const a = k / 20 * Math.PI * 2;
      clay(g, Math.cos(a) * (RX + 5), Math.sin(a) * (RY + 5), 8.6, 8.2, k % 5 === 0 ? '#ffd166' : k % 2 ? '#8d5bf0' : '#a77bff');
    }
    return c;
  }
  /* t: zaman (azaltılmış harekette 0), hot: son geçişten bu yana sn, level: kalite kademesi. */
  function draw(g, clay, at, { t = 0, hot = 9, sparks = false } = {}) {
    swirl ||= paintSwirl(); ring ||= paintRing(clay);
    const bump = hot < HOT ? 1 + .16 * Math.sin(Math.PI * hot / HOT) : 1;
    g.save(); g.translate(at.x, at.y); g.scale(bump, bump); g.translate(0, -MID);
    g.save(); g.scale((RX + 2) / 64, (RY + 2) / 64); g.rotate(t * 1.9); g.drawImage(swirl, -64, -64); g.restore();
    g.drawImage(ring, -42, -50, 84, 104);
    if (sparks) for (let k = 0; k < 3; k++) {
      const u = (t * .45 + k / 3) % 1, a = k * 2.3 + t;
      clay(g, Math.cos(a) * 31, 26 - u * 74, 3.4 * (1 - u), 3.4 * (1 - u), k % 2 ? '#d9fffb' : '#ffd166');
    }
    g.restore();
  }
  return { RULE, inside, step, plan, draw };
})();
if (typeof module !== 'undefined') module.exports = SavrulPortals;

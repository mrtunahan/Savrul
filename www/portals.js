'use strict';
/* Kaçış portalı: haritanın iki kenarında, tahtaların dışında boşlukta asılı iki halka.
   Savrulan ya da köşeye sıkışan birine girer, karşı kenardan sahneye doğru fırlar. Her kaçıştan sonra ikisi de kısa süre kapanır.
   Kurallar saf işlevlerdir (test/portals.test.cjs). Çizim iki önbellekli resimden oluşur, kare başına geçiş kurmaz. */
const SavrulPortals = (() => {
  // rx/ry: girişin yarı ölçüsü. shut: kaçıştan sonra kapalı süre. vx/hop: çıkıştaki fırlatma. stun: fırlatmanın korunduğu an. inv: çıkışta dokunulmazlık (sn).
  const RULE = { rx: 40, ry: 52, shut: 2.5, vx: 450, hop: -640, stun: .3, inv: .6 };
  const MID = 41, BODY = 24; // halkanın ve oyuncunun ortası, ayak hizasından yukarı
  const inside = (a, p) => ((p.x - a.x) / RULE.rx) ** 2 + ((p.y - BODY - a.y + MID) / RULE.ry) ** 2 < 1;
  /* pairs: [[sol uç, sağ uç], …], uç = { x, y }. Geçiş olacaksa { from, to, dir, x, y } döner: çıkış yeri ve içeri bakan yön.
     Çıkan oyuncu halkadan ayrılmadan geri dönmez; kapalıyken kimse geçemez. */
  function step(p, pairs, dt, open = true) {
    p.portT = Math.max(0, (p.portT || 0) - dt);
    for (const [a, b] of pairs) {
      const from = inside(a, p) ? a : inside(b, p) ? b : null;
      if (!from) continue;
      if (!open || p.portIn || p.portT > 0) return null;
      p.portIn = true; p.portT = .4;
      const to = from === a ? b : a, dir = Math.sign(from.x - to.x) || 1;
      return { from, to, dir, x: to.x + dir * 14, y: to.y - MID + BODY };
    }
    p.portIn = false;
    return null;
  }
  // Düşen botun tutunacağı yer: kapıya giriş hizası ve uzaklığı. Yetişemeyecekse null.
  function save(p, pairs) {
    let best = null;
    for (const a of pairs.flat()) {
      const y = a.y - MID + BODY;
      if (p.y > y + (p.jumps > 0 ? 110 : 20)) continue;
      const d = Math.abs(a.x - p.x) + Math.max(0, p.y - y) * .9 + 30;
      if (!best || d < best.d) best = { x: a.x, y: y + 10, d };
    }
    return best;
  }
  // Köşeye sıkışan bot: çok hasarlı, rakip iç tarafta ve yakında, kapı bir sıçrayış ötede.
  function flee(p, foe, pairs) {
    if (!foe || p.dmg < 60 || Math.abs(foe.x - p.x) > 200 || Math.abs(foe.y - p.y) > 90) return null;
    for (const a of pairs.flat()) {
      const dx = a.x - p.x;
      if (Math.abs(dx) < 300 && dx * (foe.x - p.x) < 0 && a.y > p.y - 150) return a;
    }
    return null;
  }
  /* ---------- çizim ---------- */
  const RX = 21, RY = 30, HOT = .4;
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
    // Halkayı boşlukta taşıyan hamur bulut.
    for (const [x, y, r] of [[-25, 41, 9], [25, 41, 9], [-13, 43, 11], [13, 43, 11], [0, 44, 12]]) clay(g, x, y, r * 1.15, r * .74, '#fff6e6');
    for (let k = 0; k < 20; k++) {
      const a = k / 20 * Math.PI * 2;
      clay(g, Math.cos(a) * (RX + 5), Math.sin(a) * (RY + 5), 8.6, 8.2, k % 5 === 0 ? '#ffd166' : k % 2 ? '#8d5bf0' : '#a77bff');
    }
    return c;
  }
  /* t: zaman (azaltılmış harekette 0), hot: son geçişten bu yana sn, full: 0 kapalı … 1 açık, call: düşen oyuncuyu çağırır. */
  function draw(g, clay, at, { t = 0, hot = 9, sparks = false, full = 1, call = false } = {}) {
    swirl ||= paintSwirl(); ring ||= paintRing(clay);
    const open = full >= 1, bump = (hot < HOT ? 1 + .16 * Math.sin(Math.PI * hot / HOT) : 1) * (call && open ? 1.06 + .06 * Math.sin(t * 11) : 1);
    g.save(); g.translate(at.x, at.y - MID + Math.sin(t * 1.7 + at.x) * 3); g.scale(bump, bump);
    if (!open) { g.fillStyle = '#3a2470'; g.beginPath(); g.ellipse(0, 0, RX + 1, RY + 1, 0, 0, 7); g.fill(); }
    const k = open ? 1 : .18 + .6 * full;
    g.save(); if (!open) g.globalAlpha = .75; g.scale((RX + 2) / 64 * k, (RY + 2) / 64 * k); g.rotate(t * (open ? 1.9 : .7)); g.drawImage(swirl, -64, -64); g.restore();
    g.drawImage(ring, -42, -50, 84, 104);
    if (sparks && open) for (let k = 0; k < 3; k++) {
      const u = (t * .45 + k / 3) % 1, a = k * 2.3 + t;
      clay(g, Math.cos(a) * 31, 26 - u * 74, 3.4 * (1 - u), 3.4 * (1 - u), k % 2 ? '#d9fffb' : '#ffd166');
    }
    g.restore();
  }
  return { RULE, MID, BODY, inside, step, save, flee, draw };
})();
if (typeof module !== 'undefined') module.exports = SavrulPortals;

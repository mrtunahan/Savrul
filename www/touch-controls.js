'use strict';
/* Kolun kuralları (saf işlevler; oyun durumunu değiştirmez, test/touch-controls.test.cjs tek başına sınar).
   Baş parmak yana giderken doğal olarak biraz aşağı kayar. Bu yüzden aşağı komutu yalnız çekiş
   gerçekten aşağıya dönükse sayılır ve yerdeyken kısa bir süre tutmak gerekir. */
const SavrulControls = (() => {
  // side: yana dönük sayılmayan pay. air: havada (45°), ground: yerde ve kenarda (yaklaşık 31°).
  const RULE = { dead: .2, air: .65, ground: .75, side: .6, hold: .18 };
  /* dx, dy: parmağın kol merkezine uzaklığı, kol yarıçapı cinsinden. */
  function read(dx, dy) {
    const side = Math.abs(dx);
    return {
      mx: side < RULE.dead ? 0 : Math.max(-1, Math.min(1, dx)),
      pull: dy > RULE.air && dy >= side,
      deep: dy > RULE.ground && side < dy * RULE.side,
    };
  }
  /* Aşağı komutu bu karede oyuna gitsin mi?
     s: oyuncunun saklanan durumu ({ from, at }).
     q: pull/deep (kol), key (klavye), fire, still (yerde ya da kenarda asılı), hang, below (altında platform var), t (oyun saati). */
  function down(s, q) {
    if (!q.pull && !q.key) { s.from = null; return false; }
    if (!q.still) {
      // Havada: altında platform yoksa hızlanmak yalnız suya götürür. Suyun üstünde yere çakmak
      // (ateşle birlikte) serbesttir ama dümdüz aşağı çekiş ister.
      s.from = 'air';
      return !!(q.below || q.fire && (q.key || q.deep));
    }
    // Havadayken başlayan çekiş, inince alttaki platforma geçirmez: önce kol bırakılır.
    if (s.from == null) { s.from = 'still'; s.at = q.t; }
    if (s.from !== 'still') return false;
    if (!q.key && !q.deep || q.t < s.at) { s.at = q.t; return false; }
    if (!q.hang && !q.below) return false;
    return !!q.key || q.t - s.at >= RULE.hold;
  }
  /* Kolun yeri: oyuncu seçtiyse orası, yoksa tuşların karşı yarısının alt ortası. point ekran oranıdır (0–1). */
  function stick(point, zone, view, R) {
    const { cw, ch, sa } = view;
    if (!point) return { x: (zone[0] + zone[1]) / 2, y: ch - sa.b - R - 24, R, zone, top: ch * .3 };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const x = clamp(point[0] * cw, sa.l + R + 4, cw - sa.r - R - 4), y = clamp(point[1] * ch, sa.t + R + 4, ch - sa.b - R - 4), reach = R * 1.3;
    // Dokunma alanı kolla birlikte taşınır; kol nerede duruyorsa parmak orada tutar.
    return { x, y, R, zone: x < cw / 2 ? [0, Math.max(cw / 2, x + reach)] : [Math.min(cw / 2, x - reach), cw], top: Math.min(ch * .3, y - reach) };
  }
  return { RULE, read, down, stick };
})();
if (typeof module !== 'undefined') module.exports = SavrulControls;

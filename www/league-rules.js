'use strict';
/* Hamur Ligi kuralları: oyun (window.SavrulLeagueRules) ve sunucu (require) aynı dosyayı kullanır.
   Puanı her zaman sunucu hesaplar; oyun bu dosyayı yalnız göstermek ve maçı kurmak için okur. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SavrulLeagueRules = api;
})(typeof self !== 'undefined' ? self : this, function () {
  // Rütbeler: Efsane Hamur hariç her biri I, II, III kademelerine ayrılır (I en alt).
  const TIERS = [
    { key: 'taze', n: 'Taze Hamur', at: 0, div: 100, loss: 8, loss12: 6, bot: { diff: 0, sk: .35 }, coins: 50, color: '#f4d9a8' },
    { key: 'yogrulmus', n: 'Yoğrulmuş', at: 300, div: 100, loss: 12, loss12: 8, bot: { diff: 1, sk: .6 }, coins: 100, color: '#e9a86b' },
    { key: 'sekilli', n: 'Şekilli', at: 600, div: 150, loss: 15, loss12: 10, bot: { diff: 1, sk: .8 }, coins: 175, color: '#7cc8a0' },
    { key: 'firin', n: 'Fırınlanmış', at: 1050, div: 150, loss: 16, loss12: 11, bot: { diff: 2, sk: .8 }, coins: 250, color: '#d9763f' },
    { key: 'sirli', n: 'Sırlı', at: 1500, div: 200, loss: 18, loss12: 12, bot: { diff: 2, sk: .95 }, coins: 400, color: '#5fb3e6' },
    { key: 'usta', n: 'Usta', at: 2100, div: 250, loss: 22, loss12: 15, bot: { diff: 2, sk: 1.05 }, coins: 600, color: '#9b6ce0' },
    { key: 'efsane', n: 'Efsane Hamur', at: 2850, div: 0, loss: 25, loss12: 17, bot: { diff: 2, sk: 1.15 }, coins: 1000, color: '#f3c13a' }
  ];
  const ROMAN = ['I', 'II', 'III'];
  const WIN = 24, SWEEP = 6, BOOST = .1, BOOST_CAP = 2100; // hızlandırma en çok Usta I'e kadar
  const UNLOCK_LEVEL = 5;
  const TZ = 3 * 3600e3; // Türkiye saati

  // Kademeler düz bir listede: [{t, d, at}] ; Efsane tek kademe.
  const DIVS = [];
  TIERS.forEach((T, t) => { if (!T.div) DIVS.push({ t, d: 0, at: T.at }); else for (let d = 0; d < 3; d++) DIVS.push({ t, d, at: T.at + d * T.div }); });

  function divIndex(lp) { let i = 0; while (i + 1 < DIVS.length && lp >= DIVS[i + 1].at) i++; return i; }
  function tierOf(lp) {
    lp = Math.max(0, lp | 0);
    const i = divIndex(lp), D = DIVS[i], T = TIERS[D.t], next = DIVS[i + 1] || null;
    return { i, t: D.t, d: D.d, key: T.key, name: T.n, label: T.div ? T.n + ' ' + ROMAN[D.d] : T.n, roman: T.div ? ROMAN[D.d] : '',
      color: T.color, at: D.at, next: next ? next.at : null, into: lp - D.at, span: next ? next.at - D.at : 0, lp };
  }
  // Maç biçimi rütbeye göre.
  function format(lp) {
    const t = tierOf(lp).t;
    return { bo: t >= 4 ? 3 : 1, ban: t >= 3, draft: t >= 4, bot: { ...TIERS[t].bot }, lives: t >= 4 ? 2 : 3, time: t >= 4 ? 120 : 180 };
  }
  const need = bo => bo === 3 ? 2 : 1;
  // Sonuç doğru mu: kazanan tam need turu almış olmalı.
  function validResult(bo, w, l) {
    const n = need(bo);
    if (!Number.isInteger(w) || !Number.isInteger(l) || w < 0 || l < 0) return false;
    return (w === n && l < n) || (l === n && w < n);
  }
  // Puan değişimi (sunucu kullanır).
  function delta({ lp, bo, w, l, boostTo = 0 }) {
    const T = TIERS[tierOf(lp).t], won = w > l;
    if (won) {
      let g = WIN + (bo === 3 && l === 0 ? SWEEP : 0);
      if (lp < boostTo) g = Math.round(g * (1 + BOOST));
      return g;
    }
    const lose = bo === 3 && w > 0 ? T.loss12 : T.loss;
    return -Math.min(lose, lp);
  }
  // Sezon: takvim ayı (Türkiye saati).
  function seasonKey(now = Date.now()) { const d = new Date(now + TZ); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); }
  function seasonEnd(now = Date.now()) { const d = new Date(now + TZ); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - TZ; }
  // Sezon sıfırlaması: 2 kademe aşağı.
  function resetLp(lp) { return DIVS[Math.max(0, divIndex(lp) - 2)].at; }
  const boostTarget = peak => Math.min(BOOST_CAP, Math.max(0, peak | 0));
  const reward = lp => TIERS[tierOf(lp).t].coins;

  return { TIERS, DIVS, ROMAN, WIN, SWEEP, BOOST, BOOST_CAP, UNLOCK_LEVEL, tierOf, format, need, validResult, delta, seasonKey, seasonEnd, resetLp, boostTarget, reward };
});

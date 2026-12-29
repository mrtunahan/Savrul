'use strict';

const SavrulMatchRewards = (() => {
  const campBonus = first => first ? 25 : 5;
  const xpNeed = level => 100 + level * 50;

  function levelOf(x) {
    let l = 1;
    while (x >= xpNeed(l)) { x -= xpNeed(l); l++; }
    return { l, x, need: xpNeed(l) };
  }

  function xp({ ko, dmg }, end, won) {
    const combat = ko * 10 + Math.min(40, Math.floor(dmg / 8));
    return end ? combat + 20 + (won ? 30 : 0) : combat;
  }

  function coinItems({ kind, diff }, knockouts, won, campFirst) {
    const items = [];
    if (won) items.push(['Galibiyet', kind !== 'online' && diff === 2 ? 15 : 10]);
    const ko = Math.min(5, knockouts | 0);
    if (ko) items.push([ko + ' KO', ko * 2]);
    if (kind === 'camp' && won) items.push([campFirst ? 'Yeni bölüm' : 'Bölüm tekrarı', campBonus(campFirst)]);
    return items;
  }
  return { campBonus, levelOf, xp, coinItems };
})();
if (typeof module !== 'undefined') module.exports = SavrulMatchRewards;

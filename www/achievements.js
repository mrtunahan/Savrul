'use strict';

/* Başarımlar: kalıcı, üç kademeli hedefler. Sayaçlar prog.life içinde durur ve günlük görevlerle aynı
   olaylardan artar (game.js daily). at: sayaç yerine var olan ilerlemeden okunan hedefler. */
const SavrulAch = (() => {
  const COINS = [10, 20, 40];
  const LIST = [
    { id: 'ko', n: 'Savurgan', d: n => n + ' rakip düşür', g: [25, 150, 750], i: 'assets/med_ko.webp' },
    { id: 'win', n: 'Şampiyon hamur', d: n => 'Botlara karşı ' + n + ' maç kazan', g: [5, 40, 200], i: 'assets/ev/trophy_s.webp' },
    { id: 'flawless', n: 'Dokunulmaz', d: n => n + ' maçı hiç düşmeden kazan', g: [3, 20, 80], i: 'assets/med_safe.webp' },
    { id: 'multi', n: 'Üçlü savurma', d: n => n + ' maçta en az 3 rakip düşür', g: [3, 20, 80], i: 'assets/med_dizzy.webp' },
    { id: 'ko_air', n: 'Hava avcısı', d: n => 'Havadayken ' + n + ' rakip düşür', g: [5, 30, 150], i: 'assets/med_light.webp' },
    { id: 'throw', n: 'Fırlatıcı', d: n => 'Kalkanlı ' + n + ' rakibi fırlat', g: [5, 30, 120], i: 'assets/ev/target.webp' },
    { id: 'ko_rocket', n: 'Roketçi', d: n => 'Roketle ' + n + ' rakip düşür', g: [10, 50, 200], i: 'assets/w_rocket.webp' },
    { id: 'ko_glove', n: 'Eldiven ustası', d: n => 'Yaylı eldivenle ' + n + ' rakip düşür', g: [5, 30, 120], i: 'assets/w_glove.webp' },
    { id: 'ko_octo', n: 'Ahtapot dostu', d: n => 'Ahtapot Kolu ile ' + n + ' rakip düşür', g: [5, 30, 120], i: 'assets/w_octo.webp' },
    { id: 'crate', n: 'Sandık avcısı', d: n => n + ' sandık topla', g: [20, 150, 600], i: 'assets/crate.webp' },
    { id: 'win_hard', n: 'Zorlu hamur', d: n => 'Zor botlara karşı ' + n + ' maç kazan', g: [3, 20, 80], i: 'assets/ev/bot.webp' },
    { id: 'online', n: 'Dünya hamuru', d: n => n + ' çevrimiçi maç oyna', g: [3, 25, 100], i: 'assets/ev/globe.webp' },
    { id: 'camp', at: true, n: 'Kampçı', d: n => 'Kamp alanında ' + n + ' bölüm geç', g: [5, 10, 15], i: 'assets/sc/pin.webp' },
    { id: 'stars', at: true, n: 'Yıldız toplayıcı', d: n => 'Kampta ' + n + ' yıldız topla', g: [10, 25, 45], i: 'assets/ev/star.webp' },
    { id: 'level', at: true, n: 'Usta hamur', d: n => 'Seviye ' + n + ' ol', g: [5, 15, 30], i: 'assets/hat_crown.webp' },
    { id: 'streak', at: true, n: 'Sadık hamur', d: n => n + ' gün üst üste görev yap', g: [3, 7, 30], i: 'assets/ev/cal.webp' }];
  const count = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  const tierOf = (item, value) => item.g.filter(goal => value >= goal).length;

  // life: prog.life · at: {camp, stars, level, streak}. Seri düşse de en iyisi sayılır.
  function view(life, at) {
    return LIST.map(item => {
      const value = Math.max(count(life?.[item.id]), item.at ? count(at?.[item.id]) : 0), tier = tierOf(item, value);
      return { ...item, value, tier, goal: item.g[Math.min(tier, 2)], coin: COINS[Math.min(tier, 2)], full: tier === 3 };
    });
  }
  function bump(life, id, n = 1) {
    if (!LIST.some(item => item.id === id && !item.at)) return false;
    life[id] = count(life[id]) + n;
    return true;
  }
  /* Yeni açılan kademeler. got: kimlik → daha önce ödülü verilen kademe; yerinde güncellenir. */
  function collect(life, at, got) {
    const fresh = [];
    for (const item of view(life, at)) {
      if (item.at) life[item.id] = item.value;
      const from = Math.min(3, count(got[item.id]));
      for (let tier = from; tier < item.tier; tier++) fresh.push({ id: item.id, n: item.n, tier: tier + 1, coin: COINS[tier] });
      if (item.tier > from) got[item.id] = item.tier;
    }
    return fresh;
  }
  const done = items => items.reduce((sum, item) => sum + item.tier, 0);
  return { LIST, COINS, view, bump, collect, done, total: LIST.length * 3 };
})();
if (typeof module !== 'undefined') module.exports = SavrulAch;

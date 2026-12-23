'use strict';
/* Haritaya özel sandıklar: her haritadan yalnız oraya ait bir eşya çıkar.
   Kural sayıları ve saf işlevler burada (test/map-items.test.cjs), dünyaya etkisi game.js içinde.
   Üç tür vardır: throw (elde taşınıp atılır), use (ateş tuşuyla kullanılır), buff (alınca kendiliğinden başlar). */
const SavrulLoot = (() => {
  const ITEM = {
    dev: { n: 'Dev hamur', d: 'Büyürsün: daha sert vurur, daha az savrulursun', type: 'buff', secs: 9, scale: 1.38, kn: 1.35, def: .7, spd: .93, c: '#d99a4e' },
    su_balonu: { n: 'Su balonu', d: 'Patlayınca yakındaki herkesi iter', type: 'throw', uses: 3, spd: 720, vy: -300, g: 1250, life: 3, r: 125, kn: 430, dm: 4, c: '#2fa8ee' },
    yildiz: { n: 'Yıldız yağmuru', d: 'Rakiplerin üstüne altı yıldız yağar', type: 'use', uses: 1, count: 6, kn: 480, dm: 6, life: 3, c: '#ffcf2e' },
    pabuc: { n: 'Hoplak pabuç', d: 'Daha yüksek ve bir kez fazla zıplarsın', type: 'buff', secs: 11, jmp: 1.16, jumps: 1, spd: 1.08, c: '#2f6fe0' },
    lokum: { n: 'Yapışkan lokum', d: 'Değdiği rakip yavaşlar ve zıplayamaz', type: 'throw', uses: 2, spd: 760, vy: -240, g: 1100, life: 3, kn: 120, dm: 5, stick: 2.2, c: '#ff7fae' },
    cep_balonu: { n: 'Kurtarma balonu', d: 'Düşersen seni bir kez yukarı çıkarır', type: 'buff', secs: 40, lift: -1180, float: 1.7, c: '#ff5a4d' },
    gong: { n: 'Gong dalgası', d: 'Çevrendeki rakipleri iter', type: 'use', uses: 2, r: 205, kn: 540, dm: 6, c: '#f0b02c' },
    kruvasan: { n: 'Bumerang kruvasan', d: 'Gider, döner, iki yönde de vurur', type: 'throw', uses: 3, spd: 860, vy: 0, g: 0, life: 1.5, turn: .42, kn: 430, dm: 7, c: '#e59a3a' },
    maske: { n: 'Takas maskesi', d: 'En yakın rakiple yer değiştirirsin', type: 'use', uses: 2, reach: 760, c: '#7b3fc9' },
    samba: { n: 'Samba ritmi', d: 'Hızlı koşar, daha sık ateş edersin', type: 'buff', secs: 10, spd: 1.24, fire: .6, c: '#22b07d' },
    kum_saati: { n: 'Kum saati', d: 'Rakiplerin 4 saniye yavaşlar', type: 'use', uses: 1, slow: 4, c: '#ffb52e' },
    simsek: { n: 'Neon şimşek', d: 'Yakındaki iki rakibi sersemletir', type: 'use', uses: 2, reach: 470, chain: 280, kn: 240, dm: 8, stun: .5, c: '#35d8f5' },
    kar_topu: { n: 'Kar topu', d: 'Değdiği rakip bir an donar', type: 'throw', uses: 3, spd: 900, vy: -170, g: 820, life: 2.4, kn: 90, dm: 4, freeze: 1.15, c: '#cfeafb' },
    ates_bocegi: { n: 'Ateş böcekleri', d: 'Çevrende döner, değen rakibi iter', type: 'buff', secs: 10, r: 58, orbs: 3, kn: 340, dm: 5, cd: .7, c: '#ffe95a' },
    sifa: { n: 'Şifalı su', d: 'Hasarını 45 azaltır', type: 'buff', secs: 0, heal: 45, c: '#4fd3dc' }
  };
  const KEYS = Object.keys(ITEM);
  const BY_MAP = { bg_sunset: 'dev', bg_lake: 'su_balonu', bg_night: 'yildiz', bg_meadow: 'pabuc', bg_istanbul: 'lokum', bg_cappadocia: 'cep_balonu', bg_kyoto: 'gong',
    bg_paris: 'kruvasan', bg_venice: 'maske', bg_rio: 'samba', bg_cairo: 'kum_saati', bg_newyork: 'simsek', bg_iceland: 'kar_topu', bg_singapore: 'ates_bocegi', bg_pamukkale: 'sifa' };
  const RATE = .24, SLOW = .5, STICK = .42;
  const B = p => p.bufT > 0 ? ITEM[p.buf] : null;
  const speed = p => (B(p)?.spd || 1) * (p.slowT > 0 ? SLOW : 1) * (p.stickT > 0 ? STICK : 1);
  const jump = p => (B(p)?.jmp || 1) * (p.slowT > 0 ? .8 : 1);
  const extraJumps = p => B(p)?.jumps || 0;
  const power = p => p && B(p)?.kn && ITEM[p.buf].scale ? ITEM[p.buf].kn : 1;
  const guard = p => B(p)?.def || 1;
  const scale = p => B(p)?.scale || 1;
  const fire = p => B(p)?.fire || 0; // saniye başına ek bekleme düşüşü
  const canJump = p => !(p.stickT > 0) && !(p.frzT > 0);
  function clear(p) { p.buf = null; p.bufT = p.slowT = p.stickT = p.frzT = p.floatT = 0; }
  function tick(p, dt) {
    for (const k of ['bufT', 'slowT', 'stickT', 'frzT', 'floatT']) p[k] = Math.max(0, (p[k] || 0) - dt);
    if (!p.bufT) p.buf = null;
  }
  // Ağ: yalnız etkin olan oyuncu için 6 sayı gider.
  const pack = p => p.bufT > 0 || p.slowT > 0 || p.stickT > 0 || p.frzT > 0 || p.floatT > 0 ? [p.buf ? KEYS.indexOf(p.buf) : -1, ...['bufT', 'slowT', 'stickT', 'frzT', 'floatT'].map(k => Math.round((p[k] || 0) * 10) / 10)] : 0;
  function unpack(p, a) { if (!Array.isArray(a)) { clear(p); return; } p.buf = KEYS[a[0]] || null; [p.bufT, p.slowT, p.stickT, p.frzT, p.floatT] = [1, 2, 3, 4, 5].map(i => +a[i] || 0); }
  // Bot bu eşyayı şimdi kullanmalı mı?
  function wise(k, p, foes) {
    const I = ITEM[k]; if (!I) return true;
    const near = foes.reduce((a, q) => Math.min(a, Math.hypot(q.x - p.x, q.y - p.y)), 1e9);
    if (k === 'gong') return near < I.r * .8;
    if (k === 'simsek') return near < I.reach * .9;
    if (k === 'maske') return near < I.reach && p.dmg > 40 && !p.ground;
    return near < 700;
  }
  // Bumerang: turn saniyede yavaşlayıp atana döner.
  function boomerang(b, owner, dt) {
    const I = ITEM.kruvasan; b.age = (b.age || 0) + dt;
    if (b.age < I.turn) { const k = 1 - (b.age / I.turn) ** 3 * .9; return { dx: b.vx0 * k * dt, dy: 0, back: false }; }
    const tx = owner ? owner.x : b.x - b.vx0, ty = owner ? owner.y - 30 : b.y, d = Math.hypot(tx - b.x, ty - b.y) || 1, v = Math.min(I.spd, 200 + (b.age - I.turn) * 2400);
    return { dx: (tx - b.x) / d * v * dt, dy: (ty - b.y) / d * v * dt, back: true, near: d < 34 };
  }
  return { ITEM, KEYS, BY_MAP, RATE, SLOW, STICK, speed, jump, extraJumps, power, guard, scale, fire, canJump, clear, tick, pack, unpack, wise, boomerang };
})();
if (typeof module !== 'undefined') module.exports = SavrulLoot;

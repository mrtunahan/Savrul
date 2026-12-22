'use strict';

// Host rules shared with the visual positions and the replay clock.
const SavrulProps = (() => {
  const reach = 300;
  const help = { kn:.22, cap:.35, inv:1, crate:.8 };

  function helpLevel(p, players, mode) {
    if (!p || p.out || p.dummy || !['quick','custom','online'].includes(mode)) return 0;
    let leader = 0;
    for (const other of players) {
      if (!other.out && !other.dummy) leader = Math.max(leader, other.lives);
    }
    return Math.min(2, Math.max(0, leader - p.lives));
  }

  function sawPosition(t, clock) {
    const offset = Math.sin(clock * t.sp);
    return { x:t.x + offset * t.mx, y:t.y + offset * t.my };
  }

  // Wind is displacement, like a moving floor. Applying acceleration after
  // steering let the next frame's braking cancel the entire gust.
  function wind(p, a, dir) {
    const dx = (p.x - a.x) * dir;
    if (p.hang || dx < 0 || dx >= reach || Math.abs(p.y + 10 - a.y) >= 110) return 0;
    return dir * (p.ground ? 145 : 215) * (1 - dx / reach);
  }

  // Sıcak su kaynağı: ortak maç saatinden hesaplanır, her cihazda aynı an fışkırır.
  const JET = { every:5.4, warn:1.1, on:.75, v:1230, h:190, first:4 };
  function geyser(t, clock) {
    const time = clock - JET.first - (t.ph || 0);
    if (!(time >= 0)) return { warn:false, on:false, u:0 };
    const phase = time % JET.every;
    return { warn:phase < JET.warn, on:phase >= JET.warn && phase < JET.warn + JET.on,
      u:Math.min(1, Math.max(0, (phase - JET.warn) / JET.on)) };
  }

  function contact(t, a, p) {
    if (p.dead || p.out || p.inv > 0 || p.trapT > 0) return false;
    if (t.k === 'saw') return Math.hypot(p.x - a.x, p.y - 24 - a.y) < 38;
    return (t.k === 'spikes' || t.k === 'lava') && !!a.pl &&
      p.ground === a.pl && Math.abs(p.x - a.x) < t.w / 2;
  }

  // Examine the first surface below the parachute. A higher platform can
  // intercept a drop even if we originally picked the one under the player.
  function supportX(p, platforms, traps, terrain, bias) {
    let best = null, cost = Infinity;
    for (let i = -6; i <= 6; i++) {
      const x = p.x + i * 20;
      let floor = null, y = Infinity;
      for (const pl of platforms) {
        if (pl.ev || !terrain.contains(pl,x)) continue;
        const top = terrain.height(pl,x);
        if (top < y) { y = top; floor = pl; }
      }
      if (!floor || !terrain.contains(floor,x,-26)) continue;
      if (traps.some(t => platforms[t.pl] === floor && (t.k === 'spikes' || t.k === 'lava')
          && Math.abs(x - floor.x - t.o) < t.w / 2 + 26)) continue;
      const score = Math.abs(x - p.x - bias) + Math.abs(p.y - y) * .8;
      if (score < cost) { cost = score; best = x; }
    }
    return best;
  }
  return { help, helpLevel, reach, wind, contact, sawPosition, supportX, geyser, JET };
})();
if (typeof module !== 'undefined') module.exports = SavrulProps;

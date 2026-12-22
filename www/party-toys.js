'use strict';

/* The host simulates the toys. Guests draw the positions and velocities
   already sent in the match snapshot, including turns and bounces. */
const SavrulToys = (() => {
  function launch(b, level) {
    if (b.t === 'rose') {
      // A shallow arc relative to the aim line, even for shots to the left.
      const wind = 1 + .1 * level;
      b.vx *= wind;
      b.vy = b.vy * wind - 92;
    } else if (b.t === 'gum') {
      b.bounces = 1 + level;
      b.vy -= 115;
    } else if (b.t === 'swirl') {
      b.turn = b.l / 2;
      b.vx *= 1 + .12 * level;
      b.vy *= 1 + .12 * level;
    } else if (b.t === 'octo') {
      b.vx *= 1 + .12 * level;
      b.vy *= 1 + .12 * level;
    } else if (b.t === 'band') {
      b.vx *= 1 + .1 * level;
      b.vy *= 1 + .1 * level;
      b.phase = 0;
      b.drift = b.vy;
    }
    return b;
  }

  function step(b, dt) {
    if (b.t === 'gum' || b.t === 'rose') {
      const gravity = b.t === 'rose' ? 250 : 960;
      const dy = b.vy * dt + gravity * dt * dt / 2;
      b.vy += gravity * dt;
      return { dx: b.vx * dt, dy };
    }
    if (b.t === 'swirl' && b.turn != null && b.l - dt <= b.turn) {
      // Split the final outgoing step at the turn to avoid frame-rate drift.
      const back = dt - 2 * (b.l - b.turn);
      b.vx *= -1;
      b.vy *= -1;
      b.turn = null;
      return { dx: b.vx * back, dy: b.vy * back };
    }
    if (b.t === 'band') {
      const before = b.phase;
      b.phase += dt * 17;
      const dy = b.drift * dt + 19 * (Math.sin(b.phase) - Math.sin(before));
      b.vy = b.drift + 323 * Math.cos(b.phase);
      return { dx: b.vx * dt, dy };
    }
    return { dx: b.vx * dt, dy: b.vy * dt };
  }

  function bounce(b, surface) {
    if (b.t !== 'gum' || !b.bounces || b.l <= 0) return false;
    b.bounces--;
    b.y = surface - 7;
    b.vy = -235;
    return true;
  }
  return { launch, step, bounce };
})();
if (typeof module !== 'undefined') module.exports = SavrulToys;

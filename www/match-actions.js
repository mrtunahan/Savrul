'use strict';

const SavrulActions = (() => {
  const cooldown = 2.4;
  const dashTime = .16;
  const dashSpeed = 820;

  function reset(p) {
    p.guard = p.dash = p.recovery = p.dashDir = 0;
    p.airUsed = false;
    p.hang = null; p.grabbed = 0; p.ledgeLock = 0;
  }

  function advance(p, dt) {
    const wasDashing = p.dash > 0;
    p.guard = Math.max(0, p.guard - dt);
    p.dash = Math.max(0, p.dash - dt);
    p.recovery = Math.max(0, p.recovery - dt);
    if (wasDashing && !p.dash) p.vx = p.dashDir * 240;
    if (p.ground) p.airUsed = false;
  }

  function activate(p, direction) {
    if (p.dead || p.stun > 0 || p.recovery > 0) return false;
    if (direction && !p.ground && p.airUsed) return false;
    p.recovery = cooldown - (p.guardCut || 0);   // Atölye: Kalkan ustası dolumu kısaltır
    p.jb = 0;
    if (!direction) {
      p.guard = .48 + (p.guardPlus || 0);
      return true;
    }
    p.dashDir = p.face = Math.sign(direction);
    p.dash = dashTime;
    p.vx = dashSpeed * p.dashDir;
    if (!p.ground) {
      p.airUsed = true;
      p.vy = Math.min(0, p.vy);
    }
    return true;
  }

  const protectedNow = p => p.guard > 0 || p.dash > 0;
  // The match clock comes from the host, including on remote devices.
  const climates = {
    bg_sunset: ['Kule rüzgârı', 'leaf', '#ffd785'],
    bg_lake: ['Göl esintisi', 'drop', '#aff5ff'],
    bg_night: ['Yıldız akımı', 'shard', '#fff6ad', true],
    bg_meadow: ['Çayır meltemi', 'leaf', '#beff89'],
    bg_istanbul: ['Boğaz lodosu', 'drop', '#cffbff'],
    bg_cappadocia: ['Sıcak hava', 'puff', '#ffcb92', true],
    bg_kyoto: ['Sakura rüzgârı', 'leaf', '#ffb5d4'],
    bg_paris: ['Seine esintisi', 'leaf', '#ffcf87'],
    bg_venice: ['Kanal meltemi', 'drop', '#a9faff'],
    bg_rio: ['Tropik akım', 'leaf', '#b4fc87', true],
    bg_cairo: ['Kum fırtınası', 'puff', '#ffe1a0'],
    bg_newyork: ['Çatı rüzgârı', 'puff', '#ddedff', true],
    bg_iceland: ['Kar fırtınası', 'shard', '#d3fbff'],
    bg_singapore: ['Muson yağmuru', 'drop', '#97eaff']
  };

  function weather(bg, clock) {
    if (!climates[bg] || clock < 12) return null;
    const phase = (clock - 12) % 22;
    if (phase >= 6) return null;
    const [name, shape, color, lift] = climates[bg];
    const dir = lift ? 0 : Math.floor((clock - 12) / 22) % 2 ? -1 : 1;
    return { name, shape, color, dir, warning: phase < 2 };
  }

  function drift(p, event, dt) {
    if (!event || event.warning || p.ground || protectedNow(p)) return;
    if (event.dir) p.x += event.dir * 92 * dt;
    else p.vy -= 620 * dt;
  }

  return { cooldown, dashSpeed, reset, advance, activate, protectedNow, weather, drift };
})();
if (typeof module !== 'undefined') module.exports = SavrulActions;

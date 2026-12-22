'use strict';

/* Çevrimiçi konuk ekranı için akıcı zaman çizgisi.
   Kurucu her durumu kendi saatiyle (tm) damgalar. Paketler düzensiz gelse de konuk, durumları
   damga aralıklarına göre oynatır; gecikme payı ağın o anki oynaklığına göre kendini ayarlar. */
const SavrulSmooth = (() => {
  const KEEP = 24, WINDOW = 80, MIN = 70, MAX = 230, STEP = 45, AHEAD = .1, RATE = .12, RESET = 450;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function timeline() {
    const buf = [], lags = [];
    let play = null, last = 0, base = 0, delay = 110;

    function push(s, tm, now) {
      // Eski sürüm kurucu saat göndermez: o zaman geliş anı kullanılır.
      const t = Number.isFinite(tm) ? tm : now, newest = buf.at(-1);
      if (newest && t <= newest.tm) return false;
      buf.push({ tm: t, at: now, s });
      if (buf.length > KEEP) buf.shift();
      lags.push(now - t);
      if (lags.length > WINDOW) lags.shift();
      const sorted = lags.slice().sort((a, b) => a - b);
      base = sorted[0];
      const late = sorted[Math.floor((sorted.length - 1) * .95)] - base;
      const want = clamp(STEP + late, MIN, MAX);
      delay += (want - delay) * (want > delay ? .25 : .03);
      return true;
    }

    // Kurucunun şu anki saati (en hızlı gelen pakete göre).
    const hostNow = now => now - base;

    function sample(now) {
      if (!buf.length) return null;
      const want = hostNow(now) - delay, newest = buf.at(-1);
      if (play === null || Math.abs(want - play) > RESET) play = want;
      else { const dt = Math.max(0, now - last); play += dt * (1 + clamp((want - (play + dt)) / 250, -RATE, RATE)); }
      last = now;
      if (play >= newest.tm) return { a: newest, b: newest, k: 1, ahead: Math.min(AHEAD, (play - newest.tm) / 1000), newest };
      let i = buf.length - 1;
      while (i > 0 && buf[i - 1].tm > play) i--;
      const b = buf[i], a = buf[Math.max(0, i - 1)];
      return { a, b, k: b.tm > a.tm ? clamp((play - a.tm) / (b.tm - a.tm), 0, 1) : 1, ahead: 0, newest };
    }

    return { push, sample, hostNow, newest: () => buf.at(-1) || null, delay: () => delay };
  }
  return { timeline };
})();
if (typeof module !== 'undefined') module.exports = SavrulSmooth;

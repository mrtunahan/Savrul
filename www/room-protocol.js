'use strict';

// Oda verisini yerel katalogla sınırla. Çizim ve ağ bağlantısı gerekmez.
function SavrulRoomProtocol({ WPK, workshop, hatCount, mapCount, cleanName }) {
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  function sanProf(o) {
    o = o && typeof o === 'object' ? o : {};
    const raw = String(o.nm || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]/g, '')
      .trim().slice(0, 12).replace(/[\ud800-\udbff]$/, '');
    const nm = cleanName(raw) || 'Oyuncu';
    const wp = WPK.includes(o.wp) ? o.wp : 'pistol';
    const sk = {};
    for (const w of WPK) sk[w] = workshop.skins.some(x => x.id === o.sk?.[w]) ? o.sk[w] : 'original';

    const c = o.ch && typeof o.ch === 'object' ? o.ch : {};
    let ch;
    if (c.a && typeof c.a === 'object') {
      const a = {};
      for (const [part, group] of Object.entries(workshop.parts)) {
        a[part] = group.items.some(it => it.id === c.a[part]) ? c.a[part] : group.items[0].id;
      }
      ch = { a };
    } else {
      const h = Number.isInteger(c.h) && c.h >= -1 && c.h < hatCount ? c.h : -1;
      ch = { r: clamp(Math.floor(+c.r) || 0, 0, 3), h };
    }
    return { nm, wp, sk, aim: o.aim ? 1 : 0, ch };
  }

  function sanCfg(c) {
    c = c && typeof c === 'object' ? c : {};
    return {
      map: Number.isInteger(c.map) && c.map >= -1 && c.map < mapCount ? c.map : -1,
      n: clamp(c.n | 0, 2, 5),
      lives: clamp(c.lives | 0, 1, 9),
      time: [0, 120, 180, 300].includes(c.time) ? c.time : 0
    };
  }

  function sanPl(pl) {
    return (Array.isArray(pl) ? pl : []).slice(0, 5)
      .map(q => ({ id: String(q?.id || '').slice(0, 64), ...sanProf(q) }));
  }

  // Durum paketi büyüdüğünde eski mermilere ve tekrar gönderilen profillere
  // öncelik vererek küçült. Ana oyuncu durumunu her durumda gönder.
  function fitState(st, maxBytes) {
    while (JSON.stringify(st).length * 1.1 > maxBytes) {
      if (st.s.B.length > 8) st.s.B = st.s.B.slice(-Math.floor(st.s.B.length / 2));
      else if (st.pl) delete st.pl;
      else if (st.s.E.length > 6) st.s.E = st.s.E.slice(-6);
      else if (st.s.B.length) st.s.B = [];
      else break;
    }
    return st;
  }

  return { sanProf, sanCfg, sanPl, fitState };
}
if (typeof module !== 'undefined') module.exports = SavrulRoomProtocol;

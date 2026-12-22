'use strict';
/* Görsel pilot: aynı maçta eski / yan yana / yeni görünüm karşılaştırması. */
(() => {
  const G = window.SavrulPilotGame;
  if (!G) return;
  const el = (tag, html, parent = document.body) => { const e = document.createElement(tag); e.innerHTML = html; parent.append(e); return e; };
  const seg = (cls, items) => `<div class="seg ${cls}" role="group">` + items.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('') + '</div>';
  const bar = el('div', seg('md', [['old', 'Eski'], ['split', 'Yan yana'], ['new', 'Yeni']]) + seg('wp', [['rose', 'Gül Yayı'], ['glove', 'Eldiven']]));
  bar.id = 'pilot'; bar.hidden = true;
  const fps = el('div', ''); fps.id = 'pilotFps'; fps.hidden = true;
  const line = el('div', '<b>Eski</b><b>Yeni</b><i></i>'); line.id = 'pilotLine'; line.hidden = true;
  let mode = 'new', wp = 'rose', x = .5, playing = false, over = 0;
  const paint = () => {
    for (const [cls, v] of [['.md', mode], ['.wp', wp]]) for (const b of bar.querySelectorAll(cls + ' button')) b.setAttribute('aria-pressed', b.dataset.v === v);
    line.hidden = !playing || mode !== 'split'; line.style.left = x * 100 + '%';
    G.mode(mode, x);
  };
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('.md')) mode = b.dataset.v; else { wp = b.dataset.v; if (playing) G.weapon(wp); }
    b.blur(); paint();
  });
  const drag = e => { x = Math.min(.94, Math.max(.06, e.clientX / innerWidth)); paint(); };
  line.addEventListener('pointerdown', e => { line.setPointerCapture(e.pointerId); drag(e); e.preventDefault(); });
  line.addEventListener('pointermove', e => { if (line.hasPointerCapture(e.pointerId)) drag(e); });
  const start = () => { G.start(); G.weapon(wp); playing = true; over = 0; bar.hidden = fps.hidden = false; paint(); };
  const wait = setInterval(() => { if (G.ready) { clearInterval(wait); start(); } }, 60);
  // Kazanma sevinci görünsün diye maç bitince kısa bir ara verilip yeniden başlanır.
  setInterval(() => {
    if (!playing) return;
    fps.textContent = Math.min(120, Math.round(G.fps)) + ' FPS';
    const s = G.state;
    if (s === 'menu') { playing = false; bar.hidden = fps.hidden = line.hidden = true; setTimeout(start, 50); return; }
    over = s === 'over' ? over + 1 : 0;
    if (over > 10) start();
  }, 400);
})();

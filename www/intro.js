/* Açılış videosu: uygulama her baştan açıldığında bir kez oynar, dokununca geçilir.
   Oynatılamazsa (eski tarayıcı, yavaş bağlantı, düşük güç kipi) oyunu bekletmeden menüye bırakır.
   game.js, SavrulIntro.active iken çizim yapmaz ve pencereleri SavrulIntro.done'dan sonra açar. */
window.SavrulIntro = (() => {
  'use strict';
  const KEY = 'savrul_intro', START_MS = 3000, STALL_MS = 2500;
  const api = { active: false, done: Promise.resolve() };
  let seen = false, cfg = {};
  try { seen = !!sessionStorage.getItem(KEY); } catch (e) {}
  try { cfg = JSON.parse(localStorage.getItem('savrul-cfg')) || {}; } catch (e) {}
  let invited = /^#oda-/i.test(location.hash);
  try { invited = invited || /^#oda-/i.test(window.parent.location.hash); } catch (e) {}
  // Dil değişince sayfa yenilenir, davet bağlantısı doğrudan odaya gider; ikisinde de video tekrarlanmaz.
  // Dikey tarayıcı yatay.html'e geçerken (savrulTurning) de başlatılmaz; video orada oynar.
  if (window.savrulTurning || seen || invited || matchMedia('(prefers-reduced-motion: reduce)').matches) return api;

  const root = document.createElement('div');
  root.id = 'logoIntro';
  const video = document.createElement('video');
  for (const a of ['playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback']) video.setAttribute(a, '');
  video.setAttribute('aria-hidden', 'true');
  video.tabIndex = -1;
  video.preload = 'auto';
  video.poster = 'assets/intro.webp';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.textContent = 'Geçmek için dokun';
  root.append(video, skip);

  let finish, watchdog, over = false;
  api.active = true;
  api.done = new Promise(r => { finish = r; });
  // iPhone'da sessiz tuşuna uy ve arkada çalan müziği kesme.
  const session = navigator.audioSession, oldType = session && session.type;
  try { if (session) session.type = 'ambient'; } catch (e) {}

  function end() {
    if (over) return;
    over = true;
    clearTimeout(watchdog);
    document.removeEventListener('visibilitychange', onHide);
    removeEventListener('keydown', onKey, true);
    video.pause();
    api.active = false;
    root.classList.add('bye');
    setTimeout(() => {
      root.remove();
      video.removeAttribute('src'); video.load();
      try { if (session) session.type = oldType || 'auto'; } catch (e) {}
      finish();
    }, 320);
  }
  const wait = ms => { if (over) return; clearTimeout(watchdog); watchdog = setTimeout(end, ms); };
  const onHide = () => { if (document.hidden) end(); };
  function onKey(e) {
    if (!['Escape', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); end();
  }
  video.addEventListener('playing', () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} wait(STALL_MS); });
  video.addEventListener('timeupdate', () => wait(STALL_MS));
  video.addEventListener('ended', end);
  video.addEventListener('error', end);
  root.addEventListener('click', end);
  document.addEventListener('visibilitychange', onHide);
  addEventListener('keydown', onKey, true);

  document.body.prepend(root);
  wait(START_MS);
  video.muted = cfg.sfx === 0 || cfg.sfx === false;
  video.src = 'assets/intro.mp4';
  // Tarayıcılar dokunmadan sesli oynatmaya izin vermez; o zaman sessiz oynar.
  video.play().catch(() => {
    if (over) return;
    video.muted = true;
    video.play().catch(end);
  });
  return api;
})();

'use strict';
/* Savrul! sıralaması (istemci): zorluk başına en çok savuranlar, haftalık ve tüm zamanlar.
   Sunucu: server/signal/rank.js. Misafir anahtarı ile doğrulanmış hesap oturumu birbirinden ayrıdır.
   Yalnız botlara karşı Hızlı Oyna ve Özel Maç sayılır (game.js karar verir). */
window.SavrulRank = (() => {
  const KEY = 'savrul_rank';
  const DIFF_N = ['Kolay', 'Orta', 'Zor'];
  const base = () => {
    // Oturum ve sağlayıcı belirteçleri değiştirilebilir bir oyun sunucusuna gitmez.
    if (!window.Capacitor?.isNativePlatform?.() && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
      try {
        const dev = new URL(localStorage.getItem('savrul-net-server'));
        if (['127.0.0.1', 'localhost'].includes(dev.hostname) && /^https?:$/.test(dev.protocol)) return dev.origin;
      } catch {}
    }
    return 'https://oyun.dolcefarniente.com.tr';
  };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = s => { if (s.provider) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  // Engellenen oyuncular yalnız bu cihazda tutulur; sıralamadan çıkıp girmek bunu silmez.
  const BKEY = 'savrul_rank_block';
  let blocked = (() => { try { return JSON.parse(localStorage.getItem(BKEY)) || []; } catch (e) { return []; } })();
  const saveBlocked = () => { try { localStorage.setItem(BKEY, JSON.stringify(blocked.slice(-200))); } catch (e) {} };
  let st = load();
  const session = window.SavrulSession;
  const ready = session.read().then(saved => {
    if (saved) changePlayer(saved);
  });
  function changePlayer(next, detail = {}) {
    st = next;
    ticket = null;
    seq++;
    cache.clear();
    shown = '';
    window.dispatchEvent(new CustomEvent('savrul-player', { detail }));
  }
  function profile() {
    return st.provider ? { provider: st.provider, name: st.name, id: st.id } : null;
  }
  function identity() { return { id: st.id, key: st.key }; }
  async function signIn(proof) {
    await ready;
    if (joining) await joining.catch(() => {});
    if (st.provider) throw Error('active');
    const guest = st.id && st.key && !st.off ? identity() : null;
    let result;
    try {
      result = await call('POST', '/auth/login', { ...proof, guest, name: window.SavrulGame?.name?.() }, 15000);
    } catch (e) {
      // Eski iCloud yedeğinden dönen, önceden bağlanmış misafir anahtarı.
      if (e.code === 'guest' && guest && st.key === guest.key) reset();
      throw e;
    }
    if (result.provider !== proof.provider || !result.id || !result.key || !(result.until > Date.now())) throw Error('invalid');
    const adopted = result.adopted || result.id === guest?.id;
    if (adopted) save({ off: false });
    try { await session.write(result); }
    catch {
      await call('POST', '/auth/logout', { id: result.id, key: result.key }).catch(() => {});
      if (adopted) changePlayer(load(), { adopted: result.id });
      throw Object.assign(Error('storage'), { code: 'storage' });
    }
    changePlayer({ ...result, sent: result.name }, { adopted: adopted ? result.id : null });
  }
  async function endSession(proof) {
    await ready;
    if (!st.provider) return;
    const before = st;
    try {
      await call('POST', proof ? '/auth/delete' : '/auth/logout', { ...identity(), ...proof }, 18000);
    } catch (e) {
      if (e.status !== 401) throw e;
      if (proof) { reset(); throw e; }
    }
    if (before.id !== st.id || !st.provider) return;
    await session.clear().catch(() => {});
    changePlayer(load(), { deleted: proof ? before.id : null });
  }
  async function checkSession() {
    await ready;
    if (!st.provider) return;
    const key = st.key;
    try {
      const current = await call('POST', '/auth/me', identity());
      if (st.key === key && current.name && current.name !== st.name) {
        changePlayer({ ...st, name: current.name, sent: current.name });
        await session.write(st);
      }
    }
    catch (e) { if (e.status === 401 && st.key === key) reset(); else throw e; }
  }


  async function call(method, path, body, ms = 6000) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(base() + '/api/rank' + path, {
        method, signal: ctl.signal, cache: 'no-store',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(j.error || 'http ' + r.status), { status: r.status, code: j.error });
      return j;
    } finally { clearTimeout(t); }
  }
  let joining = null;
  async function me() {
    await ready;
    if (st.provider && st.until <= Date.now()) reset();
    if (st.off) return null;
    if (st.id && st.key) return { id: st.id, key: st.key };
    // Maç ve lig aynı anda kimlik isterse ikinci bir kimlik açılmasın (skor iki kayda bölünürdü).
    return joining ||= (async () => {
      try {
        const j = await call('POST', '/hello', {});
        st = { ...st, id: j.id, key: j.key }; save(st);
        return { id: j.id, key: j.key };
      } finally { joining = null; }
    })();
  }
  function reset() {
    if (st.provider) {
      session.clear().catch(() => {});
      changePlayer(load());
      window.SavrulGame?.toast('Oturum sona erdi. Tekrar giriş yap.');
    } else { st = { off: st.off }; save(st); }
  }

  // Profil adı değiştiyse sunucuya bildir. Kaydı olmayan ya da sıralamada görünmeyen cihazdan bir şey gönderilmez;
  // başarısız olursa sıralama ya da lig açılınca yeniden denenir.
  let naming = null;
  function syncName() {
    const name = window.SavrulGame?.name?.();
    if (st.off || !st.id || !st.key || !name || st.sent === name) return naming || Promise.resolve();
    const run = (naming || Promise.resolve()).then(async () => {
      if (st.off || !st.id || st.sent === name) return;
      const id = st.id;
      try {
        await call('POST', '/name', { id, key: st.key, name });
        if (st.id === id) {
          st = { ...st, sent: name };
          if (st.provider) { st.name = name; await session.write(st); }
          else save(st);
          cache.clear();
        }
      } catch (e) { if (e.status === 401 && st.id === id) reset(); }
    }).finally(() => { if (naming === run) naming = null; });
    return naming = run;
  }

  /* ---------- maç bileti ve skor ---------- */
  let ticket = null;
  function start(m) {
    ticket = null;
    if (st.off) return;
    const req = (async () => {
      try {
        const who = await me();
        if (!who) return null;
        const j = await call('POST', '/start', { ...who, diff: m.diff, foes: m.foes, lives: Math.min(99, m.lives) });
        return j.ticket;
      } catch (e) { if (e.status === 401) reset(); return null; }
    })();
    ticket = { req, diff: m.diff };
  }
  // Sonuç: {diff, week:{rank,score}, all:{rank,score}} ya da null.
  async function finish(ko, name) {
    const t = ticket; ticket = null;
    if (!t || st.off) return null;
    const tk = await t.req;
    if (!tk) return null;
    try {
      const r = await call('POST', '/finish', { id: st.id, key: st.key, ticket: tk, ko: ko | 0, name });
      st = { ...st, last: { diff: r.diff, week: r.week, at: Date.now() } }; save(st);
      cache.clear();
      return r;
    } catch (e) { return null; }
  }
  const cancel = () => { ticket = null; };

  /* ---------- ekran ---------- */
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  let box = null, view = { period: 'week', diff: 1 }, seq = 0;

  function build() {
    box = mk('dialog', 'ov clay-menu');
    box.id = 'rankBox';
    box.setAttribute('aria-labelledby', 'rankTitle');
    box.innerHTML = `
     <div class="clay-stage">
      <header class="clay-head">
       <button type="button" class="clay-back" id="rankClose">Geri</button>
       <h2 id="rankTitle">Sıralama</h2>
       <label class="rk-opt"><span>Sıralamada görün</span><input type="checkbox" id="rankOn"></label>
      </header>
      <div class="clay-body">
       <div class="rk-summary">
        <div class="rk-scene" id="rankPodium" aria-hidden="true"></div>
        <div class="rk-personal">
         <b id="rankMe" hidden></b>
         <div>
          <h3 id="rankHeading">En çok savuranlar</h3>
          <p id="rankInfo" role="status"></p>
         </div>
         <span class="rk-s" id="rankScore" hidden></span>
        </div>
       </div>
       <div class="rk-panel">
        <div class="rk-tabs">
         <div class="rk-seg" id="rankPeriod" role="group" aria-label="Dönem">
          <button type="button" data-p="week">Bu hafta</button>
          <button type="button" data-p="all">Tüm zamanlar</button>
         </div>
         <div class="rk-seg" id="rankDiff" role="group" aria-label="Zorluk">
          <button type="button" data-d="0">Kolay</button>
          <button type="button" data-d="1">Orta</button>
          <button type="button" data-d="2">Zor</button>
         </div>
        </div>
        <div class="rk-results">
         <div class="rk-state" id="rankState">
          <div class="rk-illustration" aria-hidden="true"></div>
          <p id="rankMessage" role="status"></p>
          <button type="button" id="rankRetry" hidden>Tekrar dene</button>
         </div>
         <ol class="rk-list" id="rankList" aria-labelledby="rankTitle" tabindex="0" hidden></ol>
        </div>
       </div>
       <div class="rk-foot">
        <button type="button" id="rankRules" aria-expanded="false" aria-controls="rankNote">Sıralama kuralları</button>
        <p class="rk-note" id="rankNote" hidden>Botlara karşı Hızlı Oyna ve Özel Maç sayılır. Uygunsuz isimleri ⚑ ile şikâyet edip gizleyebilirsin. <span>Haftalık liste her pazartesi sıfırlanır; Tüm zamanlar listesi kalır.</span></p>
        <p id="rankNotice" role="status"></p>
        <span class="rk-leave" id="rankLeave" hidden><button type="button" class="rk-yes">Çık ve sil</button><button type="button" class="rk-no">Vazgeç</button></span>
        <button type="button" class="rk-unblock" id="rankMine" hidden></button>
        <button type="button" class="rk-unblock" id="rankUnblock" hidden></button>
       </div>
      </div>
     </div>`;
    document.body.append(box);
    box.querySelector('#rankRules').addEventListener('click', e => {
      const note = box.querySelector('#rankNote');
      note.hidden = !note.hidden;
      e.currentTarget.setAttribute('aria-expanded', String(!note.hidden));
    });
    const podium = box.querySelector('#rankPodium');
    for (const place of [2, 1, 3]) { const img = mascot(place); img.dataset.place = place; img.hidden = true; podium.append(img); }
    box.querySelector('#rankPeriod').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { view.period = b.dataset.p; render(); } });
    box.querySelector('#rankDiff').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { view.diff = +b.dataset.d; render(); } });
    box.querySelector('#rankClose').addEventListener('click', () => box.close());
    box.querySelector('#rankRetry').addEventListener('click', () => render(true));
    box.querySelector('#rankOn').addEventListener('change', onToggle);
    box.querySelector('#rankMine').addEventListener('click', e => { const b = e.currentTarget.dataset; view = { period: b.p, diff: +b.d }; render(); });
    box.querySelector('#rankLeave .rk-yes').addEventListener('click', leave);
    box.querySelector('#rankLeave .rk-no').addEventListener('click', () => askLeave(false));
    box.querySelector('#rankUnblock').addEventListener('click', () => { blocked = []; saveBlocked(); render(); });
  }

  function open(diff) {
    if (!box) build();
    box.querySelector('#rankNote').hidden = true;
    box.querySelector('#rankRules').setAttribute('aria-expanded', 'false');
    if (diff != null) view.diff = diff;
    box.querySelector('#rankOn').checked = !st.off;
    if (!box.open) box.showModal();
    box.querySelector('#rankClose').focus({ preventScroll: true });
    render(true);
  }

  function left(secs) {
    const d = Math.floor(secs / 86400), h = Math.floor(secs / 3600);
    return d >= 2 ? 'Yenilenmesine ' + d + ' gün' : 'Yenilenmesine ' + Math.max(1, h) + ' saat';
  }
  function showState(state, message) {
    const panel = box.querySelector('#rankState');
    panel.dataset.state = state;
    panel.hidden = state === 'list';
    box.querySelector('#rankMessage').textContent = message;
    box.querySelector('#rankRetry').hidden = state !== 'error';
    box.querySelector('#rankList').hidden = state !== 'list';
  }

  function updateUnblock() {
    const ub = box.querySelector('#rankUnblock');
    ub.hidden = !blocked.length;
    ub.textContent = 'Engellediğin isimleri geri getir (' + blocked.length + ')';
  }

  // /top yalnızca sıralamayı döndürür. Aynı derece kürsüde ve listede aynı maskotu taşır.
  function mascot(rank) {
    const img = mk('img', 'rk-mascot');
    img.alt = '';
    img.src = 'assets/sc/rival-' + ((rank - 1) % 5) + '.webp';
    return img;
  }
  function personal(result) {
    const number = box.querySelector('#rankMe'), score = box.querySelector('#rankScore');
    number.hidden = score.hidden = !result;
    box.querySelector('#rankHeading').textContent = result ? 'Senin sıran' : 'En çok savuranlar';
    if (result) {
      number.textContent = '#' + result.rank;
      score.textContent = result.score + ' KO';
    }
  }
  // Sekmeler arası geçişte ekran boşalmasın: son sonuçlar 60 sn saklanır, yenisi gelene kadar eski içerik kalır.
  const cache = new Map(), FRESH = 60e3;
  let shown = '';
  function paint(j, key) {
    const list = box.querySelector('#rankList'), podium = box.querySelector('#rankPodium');
    box.querySelector('#rankInfo').textContent = j.resetIn != null ? left(j.resetIn) : DIFF_N[view.diff] + ' · ' + j.total + ' oyuncu';
    const rows = j.rows.filter(r => r.me || !blocked.includes(r.p));
    list.replaceChildren(...rows.map(row));
    // Kürsüdeki üç resim yeniden yaratılmaz; yalnız gösterilir ya da gizlenir (yüklenirken büyüme olmasın).
    for (const img of podium.children) img.hidden = !rows.some(r => r.r === +img.dataset.place);
    if (rows.length) {
      showState('list', '');
      if (shown !== key) list.scrollTop = 0;
    } else {
      showState('empty', j.rows.length ? 'Tüm oyuncular gizli.' :
        view.period === 'week' ? 'Bu hafta henüz kimse yok. İlk sen ol!' : 'Henüz kimse yok. İlk sen ol!');
    }
    personal(j.me);
    // Bu listede skoru yoksa kaydının durduğu listeyi göster (hafta yenilendi ya da başka zorlukta oynadı).
    const go = box.querySelector('#rankMine'), other = !j.me && Array.isArray(j.mine) && (j.mine.find(m => m.period === view.period) || j.mine.find(m => m.diff === view.diff) || j.mine[0]);
    go.hidden = !other;
    if (other) {
      go.dataset.p = other.period; go.dataset.d = other.diff;
      go.textContent = 'Skorunu göster · ' + (other.period === 'week' ? 'Bu hafta' : 'Tüm zamanlar') + ' · ' + DIFF_N[other.diff] + ' · #' + other.rank;
    }
    shown = key;
  }
  async function render(force) {
    const my = ++seq, key = view.period + '|' + view.diff, hit = cache.get(key), panel = box.querySelector('.rk-panel');
    for (const b of box.querySelectorAll('#rankPeriod button')) b.setAttribute('aria-pressed', b.dataset.p === view.period);
    for (const b of box.querySelectorAll('#rankDiff button')) b.setAttribute('aria-pressed', +b.dataset.d === view.diff);
    askLeave(false);
    updateUnblock();
    if (hit) { paint(hit.j, key); if (!force && Date.now() - hit.at < FRESH) return; }
    else if (shown) panel.classList.add('rk-busy');
    else showState('loading', 'Yükleniyor…');
    if (force) { await syncName(); if (my !== seq) return; }
    let j;
    try {
      j = await call('GET', `/top?diff=${view.diff}&period=${view.period}${st.id && !st.off ? '&id=' + encodeURIComponent(st.id) : ''}`);
      if (!Array.isArray(j.rows)) throw new Error('Invalid leaderboard');
    } catch (e) {
      if (my !== seq) return;
      panel.classList.remove('rk-busy');
      if (!hit) { shown = ''; personal(null); showState('error', 'Sıralamaya bağlanılamadı. İnternet bağlantını kontrol et.'); }
      return;
    }
    cache.set(key, { j, at: Date.now() });
    if (my !== seq) return;
    panel.classList.remove('rk-busy');
    paint(j, key);
  }
  function row(r) {
    const li = mk('li', 'rk-row' + (r.me ? ' me' : '') + (r.r <= 3 ? ' top' + r.r : ''));
    const nm = mk('span', 'rk-n'), nb = mk('bdi', '', r.n); nb.setAttribute('translate', 'no'); nm.append(nb); if (r.me) nm.append(' ', mk('small', 'rk-you', '(sen)'));
    li.append(mk('b', 'rk-r', String(r.r)), mascot(r.r), nm, mk('span', 'rk-s', r.s + ' KO'));
    if (!r.me) li.append(flag(li, r));
    return li;
  }
  // Başkalarının adını gösteren her listede (sıralama ve lig) aynı şikâyet düğmesi.
  function flag(li, r) {
    const f = mk('button', 'rk-flag', '⚑'); f.type = 'button'; f.setAttribute('aria-label', 'Şikâyet et: ' + r.n);
    f.addEventListener('click', () => askReport(li, r));
    return f;
  }
  const isBlocked = p => blocked.includes(p);
  function askReport(li, r) {
    const old = [...li.childNodes];
    li.textContent = ''; li.classList.add('ask');
    const yes = mk('button', 'rk-yes', 'Şikâyet et ve gizle'), no = mk('button', 'rk-no', 'Vazgeç');
    yes.type = no.type = 'button';
    li.append(mk('span', 'rk-q', '“' + r.n + '” uygunsuz mu?'), yes, no);
    no.addEventListener('click', () => { li.classList.remove('ask'); li.textContent = ''; li.append(...old); });
    yes.addEventListener('click', async () => {
      yes.disabled = no.disabled = true;
      let ok = false;
      if (!blocked.includes(r.p)) { blocked.push(r.p); saveBlocked(); }
      if (box && box.contains(li) && r.r <= 3) { const img = box.querySelector('#rankPodium [data-place="' + r.r + '"]'); if (img) img.hidden = true; }
      cache.clear();
      try { const who = await me(); if (who) { await call('POST', '/report', { ...who, p: r.p }); ok = true; } } catch (e) {}
      li.textContent = ''; li.classList.remove('ask');
      if (box) updateUnblock();
      li.append(mk('span', 'rk-q', ok ? 'Teşekkürler, inceleyeceğiz. Bu ismi artık görmeyeceksin.' : st.off ? 'Bu ismi artık görmeyeceksin. Şikâyet için sıralamada görünmen gerekir.' : 'Bu ismi artık görmeyeceksin. Şikâyet gönderilemedi, sonra tekrar dene.'));
    });
  }
  function askLeave(on) {
    box.querySelector('#rankLeave').hidden = !on;
    box.querySelector('#rankNotice').textContent = on ? 'Sıralamadan çıkarsan sıralama ve lig puanların silinir, geri gelmez.' : '';
  }
  function onToggle(e) {
    const on = e.target.checked, info = box.querySelector('#rankNotice');
    if (st.provider) {
      e.target.checked = true;
      box.close();
      window.SavrulAccount.open();
      return;
    }
    if (on) { st = { off: false }; save(st); info.textContent = 'Bir sonraki maçından itibaren sıralamada görüneceksin.'; return; }
    // Silinecek kaydı varsa önce sor; yanlışlıkla dokunan oyuncu puanlarını kaybetmesin.
    if (st.id && st.key) { e.target.checked = true; askLeave(true); return; }
    leave();
  }
  async function leave() {
    const sw = box.querySelector('#rankOn'), info = box.querySelector('#rankNotice');
    askLeave(false);
    if (st.id && st.key) {
      sw.disabled = true;
      try { await call('POST', '/forget', { id: st.id, key: st.key }); }
      // 401: sunucuda böyle bir kayıt yok, silinecek bir şey de yok.
      catch (err) { if (err.status !== 401) { info.textContent = 'Kaydın silinemedi, internet bağlantını kontrol et.'; return; } }
      finally { sw.disabled = false; }
    }
    sw.checked = false;
    st = { off: true }; save(st);
    cache.clear(); shown = '';
    render(true);
    info.textContent = 'Sıralamadan çıktın; kaydın silindi.';
  }

  // Hamur Ligi aynı kimliği ve sunucuyu kullanır (league.js).
  async function who() { try { return await me(); } catch (e) { if (e.status === 401) reset(); throw e; } }
  const enable = () => { if (st.off) { st = { off: false }; save(st); } };
  const authFail = () => reset();

  return { ready, profile, signIn, endSession, checkSession, start, finish, cancel, open, who, call, enable, authFail, syncName, flag, isBlocked, DIFF_N, get last() { return st.last || null; }, get off() { return !!st.off; } };
})();

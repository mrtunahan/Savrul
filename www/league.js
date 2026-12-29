'use strict';
/* Hamur Ligi (istemci): botlara karşı dereceli maçlar.
   Kurallar league-rules.js'te, puanı sunucu (server/signal/rank.js) hesaplar. Kimlik sıralamayla ortaktır (rank.js).
   Akış: pano → (harita yasaklama) → duruş seçimi → maç (game.js 'league') → raund sonu → sonuç gönderimi. */
window.SavrulLeague = (() => {
  const R = window.SavrulLeagueRules, RK = () => window.SavrulRank, G = () => window.SavrulGame;
  const KEY = 'savrul_league';
  const playerKey = key => RK()?.profile()?.id ? key + ':' + RK().profile().id : key;
  const STN = { denge: 'Dengeli', guc: 'Güç', hiz: 'Hız', savunma: 'Savunma' };
  const STK = Object.keys(STN);
  const STD = { denge: 'Her şey normal', guc: 'Daha uzağa savurur, biraz yavaş', hiz: 'Daha hızlı ve yüksek zıplar', savunma: 'Daha az savrulur' };
  // Taslakta bot oyuncunun seçimine karşı oynar: Güç → Savunma, Hız → Güç, Savunma → Hız.
  const COUNTER = { guc: 'savunma', hiz: 'guc', savunma: 'hiz' };
  const DIFF_N = ['Kolay', 'Orta', 'Zor'];
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const pick = a => a[Math.random() * a.length | 0];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const load = () => { try { return JSON.parse(localStorage.getItem(playerKey(KEY))) || {}; } catch (e) { return {}; } };
  const save = () => { try { localStorage.setItem(playerKey(KEY), JSON.stringify(cache)); } catch (e) {} };
  // Gönderilemeyen maç sonucu ve alınmakta olan sezon ödülü cihazda bekler; bağlantı gelince tamamlanır.
  const OUT = 'savrul_league_out';
  const claims = window.SavrulLeagueClaims({
    keyFor: (key, id) => {
      const legacy = stash.get(key);
      if (legacy?.owner === id) return key;
      return RK()?.profile() ? key + ':' + id : key;
    },
    getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v),
    removeItem: k => localStorage.removeItem(k)
  }, window.SavrulWorkshop, body => RK().call('POST', '/league/claim', body),
  () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join(''));
  const stash = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) {} }
  };
  let cache = load();      // son bilinen durum: {season, lp}
  window.addEventListener('savrul-player', ({ detail }) => {
    const { adopted, deleted } = detail;
    if (adopted) {
      // İlk girişte gönderilemeyen son maç da aynı oyuncuya ait.
      for (const key of [KEY, OUT]) {
        const item = stash.get(key);
        if (!item) continue;
        try {
          localStorage.setItem(key + ':' + adopted, JSON.stringify(item));
          localStorage.removeItem(key);
        } catch {}
      }
    }
    if (deleted) {
      for (const key of [KEY, OUT, 'savrul_league_claim']) stash.set(key + ':' + deleted, null);
      if (stash.get('savrul_league_claim')?.owner === deleted) stash.set('savrul_league_claim', null);
    }
    ++seq;
    me = null;
    cache = load();
    notice = '';
    G()?.tag?.();
  });
  let me = null;           // sunucudan son /league/me cevabı
  let match = null;        // süren lig maçı
  let box = null, seq = 0, notice = '';

  const botName = bot => DIFF_N[bot.diff] + (bot.sk >= 1.15 ? '++' : bot.sk >= 1 ? '+' : '');
  const fmtText = f => [f.bo === 3 ? 'En iyi 3 raund' : 'Tek maç', f.ban ? 'Harita yasaklama' : '', f.draft ? 'Duruş taslağı' : 'Gizli duruş',
    f.lives + ' can', (f.time / 60) + ' dakika'].filter(Boolean).join(' · ');
  function left(ms) {
    const s = Math.max(0, ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600);
    return d >= 2 ? 'Sezon bitimine ' + d + ' gün' : 'Sezon bitimine ' + Math.max(1, h) + ' saat';
  }
  function remember(st) {
    if (st && typeof st.lp === 'number') { cache = { season: st.season || R.seasonKey(), lp: st.lp }; save(); }
  }
  // Menü plaketi için: bu sezonun rütbesi (ya da boş).
  function tag() {
    if (RK()?.off || cache.season !== R.seasonKey() || typeof cache.lp !== 'number') return '';
    return R.tierOf(cache.lp).label;
  }

  /* ---------- pano ---------- */
  function build() {
    box = mk('dialog', 'ov clay-menu');
    box.id = 'lgBox';
    box.setAttribute('aria-labelledby', 'lgTitle');
    box.innerHTML = `
     <div class="clay-stage">
      <header class="clay-head">
       <button type="button" class="clay-back" id="lgClose">Geri</button>
       <h2 id="lgTitle">Hamur Ligi</h2>
       <button type="button" class="lg-ko" id="lgKo">KO sıralaması</button>
      </header>
      <div class="clay-body" id="lgHub">
       <section class="lg-card" aria-labelledby="lgTier">
        <div class="lg-emblem" id="lgEmblem" aria-hidden="true"><b></b></div>
        <div class="lg-info">
         <h3 id="lgTier">Hamur Ligi</h3>
         <p class="lg-lp" id="lgLp"></p>
         <div class="lg-bar" id="lgBar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
         <p class="lg-next" id="lgNext"></p><p class="lg-boost" id="lgBoost" hidden>+%10 LP</p>
        </div>
        <div class="lg-road"><ol class="lg-ladder" id="lgLadder"></ol><p class="lg-prize" id="lgPrize" role="status"></p></div>
        <ul class="lg-facts" id="lgFacts"></ul>
        <p class="lg-status" id="lgStatus" role="status"></p>
        <div class="lg-claim" id="lgClaim" hidden><span id="lgClaimT"></span><button type="button" id="lgClaimB">Ödülü al</button></div>
        <button type="button" class="lg-play" id="lgPlay">Lig maçı</button>
       </section>
       <section class="lg-top" aria-labelledby="lgTopH">
        <h3 id="lgTopH">Sezonun en iyileri</h3>
        <div class="lg-state" id="lgState"><p id="lgMsg" role="status"></p><button type="button" id="lgRetry" hidden>Tekrar dene</button><button type="button" id="lgJoin" hidden>Lige katıl</button></div>
        <ol class="rk-list lg-list" id="lgList" aria-labelledby="lgTopH" tabindex="0" hidden></ol>
       </section>
      </div>
      <div class="clay-body lg-pick" id="lgPick" hidden>
       <h3 id="lgPickH"></h3>
       <p id="lgPickP" role="status"></p>
       <div class="lg-choices" id="lgChoices" role="group" aria-labelledby="lgPickH"></div>
       <div class="lg-pickfoot"><button type="button" id="lgPickBack">Vazgeç</button><button type="button" class="lg-play" id="lgGo" hidden>Başla</button></div>
      </div>
     </div>`;
    document.body.append(box);
    const q = s => box.querySelector(s);
    q('#lgClose').addEventListener('click', () => { if (!q('#lgPick').hidden && match && match.ticket) { backPick(); return; } close(); });
    q('#lgKo').addEventListener('click', () => { close(); RK()?.open(1); });
    q('#lgRetry').addEventListener('click', render);
    q('#lgJoin').addEventListener('click', () => { RK()?.enable(); render(); });
    q('#lgPlay').addEventListener('click', play);
    q('#lgClaimB').addEventListener('click', claim);
    q('#lgPickBack').addEventListener('click', backPick);
    q('#lgGo').addEventListener('click', go);
    // Esc / Android geri: ilkinde "Emin misin?" sorar, ikincisi vazgeçer. Seriden çekilmek için düğmeye basılır.
    box.addEventListener('cancel', e => {
      if (!match || !match.ticket || match.done) return;
      e.preventDefault();
      const b = q('#lgPickBack');
      if (!b.dataset.sure) { backPick(); return; }
      delete b.dataset.sure; b.textContent = 'Maçtan çekil';
    });
  }
  const $ = s => box.querySelector(s);
  function close() { if (box && box.open) box.close(); }

  function open() {
    if (!box) build();
    showHub();
    if (!box.open) box.showModal();
    $('#lgClose').focus({ preventScroll: true });
    render();
  }
  function showHub() { $('#lgHub').hidden = false; $('#lgPick').hidden = true; $('#lgTitle').textContent = 'Hamur Ligi'; }

  // Yedi rütbenin yolu: geçilenler renkli, sıradakiler soluk. Dokununca sezon sonu ödülü görünür.
  const medal = key => 'url(assets/lig/' + key + '.webp)';
  function ladder(now, pick) {
    $('#lgLadder').replaceChildren(...R.TIERS.map((T, i) => {
      const li = mk('li', i < now ? 'past' : i === now ? 'now' : ''), b = mk('button');
      b.type = 'button'; b.style.backgroundImage = medal(T.key);
      b.setAttribute('aria-label', T.n); b.setAttribute('aria-pressed', String(i === pick));
      b.addEventListener('click', () => { ladder(now, i); $('#lgLadder').children[i].firstChild.focus({ preventScroll: true }); });
      li.append(b); return li;
    }));
    const T = R.TIERS[pick];
    $('#lgPrize').replaceChildren(mk('b', '', T.n), mk('span', '', T.at + ' LP'), mk('span', 'coin', 'Sezon ödülü +' + T.coins));
  }
  function paintTier(lp) {
    const T = R.tierOf(lp), em = $('#lgEmblem');
    em.style.setProperty('--tc', T.color);
    em.dataset.tier = T.key;
    em.style.backgroundImage = medal(T.key);
    em.querySelector('b').textContent = T.roman;
    em.querySelector('b').hidden = !T.roman;
    ladder(T.t, Math.min(T.t + (T.t < R.TIERS.length - 1 ? 1 : 0), R.TIERS.length - 1));
    $('#lgTier').textContent = T.label;
    $('#lgLp').textContent = lp + ' LP';
    const pct = T.next ? Math.round(T.into / T.span * 100) : 100;
    $('#lgBar').querySelector('i').style.width = pct + '%';
    $('#lgBar').setAttribute('aria-valuenow', pct);
    $('#lgNext').textContent = T.next ? R.tierOf(T.next).label + ' için ' + (T.next - lp) + ' LP' : 'En üst rütbedesin!';
  }
  function setState(state, msg) {
    const st = $('#lgState');
    st.hidden = state === 'list'; st.dataset.state = state;
    $('#lgMsg').textContent = msg || '';
    $('#lgRetry').hidden = state !== 'error';
    $('#lgJoin').hidden = state !== 'off';
    $('#lgList').hidden = state !== 'list';
  }

  // Sunucu bu cihazı tanımıyorsa (kayıt silinmiş) kimliği yenile.
  const stale = e => { if (!e || e.status !== 401) return false; stash.set(playerKey(OUT), null); RK().authFail(); return true; };
  function facts(s) {
    const rows = [[left(s.end - Date.now()), 'cal'], [fmtText(s.fmt), 'fmt'], ['Rakip bot: ' + botName(s.fmt.bot), 'bot']];
    if (s.lp < s.boostTo) rows.push(['Hızlandırma: ' + R.tierOf(s.boostTo).label + ' rütbesine kadar galibiyetler +%10', 'boost']);
    $('#lgBoost').hidden = !(s.lp < s.boostTo);
    $('#lgFacts').replaceChildren(...rows.map(([text, cls]) => mk('li', cls, text)));
  }
  async function render(again) {
    again = again === true;
    const my = ++seq;
    $('#lgClaim').hidden = true;
    $('#lgStatus').textContent = notice; notice = '';
    const known = cache.season === R.seasonKey() ? cache.lp | 0 : 0;
    paintTier(known);
    facts({ lp: known, end: R.seasonEnd(Date.now()), fmt: R.format(known), boostTo: 0 });
    const lvl = G()?.level?.() ?? 99, locked = lvl < R.UNLOCK_LEVEL, play = $('#lgPlay');
    play.disabled = true;
    play.textContent = locked ? 'Lig ' + R.UNLOCK_LEVEL + '. seviyede açılır' : 'Lig maçı';
    if (RK()?.off) { setState('off', 'Lige katılınca adın sezon listesinde görünür.'); return; }
    setState('loading', 'Yükleniyor…');
    try {
      const who = await RK().who();
      if (!who) throw new Error('off');
      const [late] = await Promise.all([flush(), RK().syncName()]);
      if (my !== seq) return;
      if (late) $('#lgStatus').textContent = 'Bekleyen maç sonucu gönderildi: ' + (late.delta < 0 ? '-' : '+') + Math.abs(late.delta) + ' LP';
      const [st, top] = await Promise.all([
        RK().call('POST', '/league/me', who),
        RK().call('GET', '/league/top?id=' + encodeURIComponent(who.id))
      ]);
      if (my !== seq) return;
      me = st; remember(st);
      paintTier(st.lp);
      if (st.games) $('#lgLp').textContent = st.lp + ' LP · ' + st.wins + '/' + st.games + ' galibiyet' + (st.place ? ' · \u2066#' + st.place.rank + '\u2069' : '');
      facts(st);
      let retry = false;
      try { retry = !!claims.pending(who.id); } catch {}
      if (retry || st.prev?.coins) {
        $('#lgClaim').hidden = false;
        $('#lgClaimB').hidden = $('#lgClaimB').disabled = false;
        if (retry) claim();
        else $('#lgClaimT').textContent = 'Geçen sezon: ' + R.tierOf(st.prev.lp).label + ' · ' + st.prev.coins + ' Hamur Coin';
      }
      play.disabled = locked;
      list(top);
    } catch (e) {
      if (stale(e) && !again) { if (my === seq) return render(true); return; }
      if (my !== seq) return;
      setState('error', 'Lige bağlanılamadı. İnternet bağlantını kontrol et.');
    }
  }
  function list(j) {
    const ol = $('#lgList');
    ol.replaceChildren();
    const all = j.rows || [];
    for (const r of all) {
      if (!r.me && RK().isBlocked(r.p)) continue;
      const T = R.tierOf(r.lp), row = mk('li', 'rk-row lg-row' + (r.me ? ' me' : '') + (r.r <= 3 ? ' top' + r.r : ''));
      const nm = mk('span', 'rk-n'), nb = mk('bdi', '', r.n); nb.setAttribute('translate', 'no'); nm.append(nb);
      if (r.me) nm.append(' ', mk('small', 'rk-you', '(sen)'));
      const dot = mk('i', 'lg-dot'); dot.style.backgroundImage = medal(T.key);
      row.append(mk('b', 'rk-r', String(r.r)), nm, mk('span', 'lg-tl', T.label), mk('span', 'rk-s', r.lp + ' LP'));
      row.prepend(dot);
      if (!r.me) row.append(RK().flag(row, r));
      ol.append(row);
    }
    if (ol.childElementCount) { setState('list'); ol.scrollTop = 0; }
    else setState('empty', all.length ? 'Tüm oyuncular gizli.' : 'Bu sezon henüz kimse yok. İlk sen ol!');
  }
  async function claim() {
    const b = $('#lgClaimB'), my = seq, prev = me?.prev;
    b.disabled = true;
    try {
      const who = await RK().who();
      if (!who || my !== seq) return;
      const n = await claims.deliver(who, prev);
      if (my !== seq) return;
      if (n === null) return render();
      $('#lgClaimT').textContent = n ? '+' + n + ' Hamur Coin' : 'Ödül zaten alınmış.';
      b.hidden = true;
      G()?.walletChanged?.();
    } catch {
      if (my !== seq) return;
      $('#lgClaimT').textContent = 'Ödül alınamadı, sonra tekrar dene.';
      b.disabled = false;
    }
  }

  /* ---------- maç öncesi: yasaklama ve duruş ---------- */
  function play() {
    if (!me) return;
    const maps = G()?.maps?.() || [];
    const f = me.fmt;
    match = { fmt: f, pool: shuffle(maps.map(m => m.i)).slice(0, 5), maps: null, map: -1, st0: 'denge', st1: 'denge',
      w: 0, l: 0, round: 0, ticket: null, done: false, abandoned: null, before: me.lp };
    if (f.ban) banStep();
    else { match.maps = match.pool; match.map = pick(match.pool); stanceStep('blind'); }
  }
  function pickView(title, text) {
    $('#lgHub').hidden = true; $('#lgPick').hidden = false;
    $('#lgTitle').textContent = match.fmt.bo === 3 ? 'Raund ' + (match.round + 1) + ' · ' + match.w + '-' + match.l : 'Lig maçı';
    $('#lgPickH').textContent = title;
    $('#lgPickP').textContent = text || '';
    $('#lgChoices').replaceChildren();
    $('#lgGo').hidden = true;
    $('#lgPickBack').textContent = match.ticket ? 'Maçtan çekil' : 'Vazgeç';
    delete $('#lgPickBack').dataset.sure;
  }
  function mapButton(i, onPick) {
    const m = (G()?.maps?.() || []).find(x => x.i === i) || { n: '?', bg: null };
    const b = mk('button', 'lg-map'), pv = mk('i', 'evscene');
    b.type = 'button'; b.dataset.map = i;
    G()?.thumb?.(pv, m.bg);
    b.append(pv, mk('span', '', m.n));
    if (onPick) b.addEventListener('click', () => onPick(i, b));
    else b.disabled = true;
    return b;
  }
  const mapName = i => ((G()?.maps?.() || []).find(x => x.i === i) || {}).n || '?';

  function banStep() {
    pickView('Bir harita yasakla', 'Yasakladığın haritada oynanmaz. Bot da bir harita yasaklayacak.');
    for (const i of match.pool) $('#lgChoices').append(mapButton(i, (mine, b) => {
      for (const x of $('#lgChoices').children) x.disabled = true;
      b.classList.add('ban');
      const rest = match.pool.filter(x => x !== mine), botBan = pick(rest);
      const bb = $('#lgChoices').querySelector('[data-map="' + botBan + '"]'); if (bb) bb.classList.add('ban', 'bot');
      match.maps = rest.filter(x => x !== botBan);
      match.map = pick(match.maps);
      const sel = $('#lgChoices').querySelector('[data-map="' + match.map + '"]'); if (sel) sel.classList.add('sel');
      $('#lgPickP').textContent = 'Bot ' + mapName(botBan) + ' haritasını yasakladı. Harita: ' + mapName(match.map);
      const m = match;
      setTimeout(() => { if (match === m && !$('#lgPick').hidden) stanceStep(match.fmt.draft ? 'first' : 'blind'); }, 1400);
    }));
  }
  // Kaybeden raund sonrası haritayı seçer (yalnız En iyi 3).
  function mapStep() {
    pickView('Haritayı sen seç', 'Raundu kaybeden haritayı seçer.');
    for (const i of match.maps) $('#lgChoices').append(mapButton(i, mine => { match.map = mine; stanceStep('second'); }));
  }
  // order: 'blind' (ikisi gizli seçer), 'first' (sen önce, bot sana karşı), 'second' (bot önce seçti, sen sonra)
  function stanceStep(order) {
    if (order === 'second') match.st1 = pick(STK);
    const head = order === 'first' ? 'Duruşunu seç (önce sen)' : order === 'second' ? 'Duruşunu seç (sonra sen)' : 'Duruşunu seç';
    const info = 'Harita: ' + mapName(match.map) + ' · ' + (order === 'blind' ? 'Bot da gizlice seçiyor.' :
      order === 'first' ? 'Bot seçimini görüp sana karşı seçecek.' : 'Bot ' + STN[match.st1] + ' seçti.');
    pickView(head, info);
    for (const k of STK) {
      const b = mk('button', 'lg-stance'); b.type = 'button'; b.dataset.st = k;
      b.append(mk('i'), mk('b', '', STN[k]), mk('small', '', STD[k]));
      b.addEventListener('click', () => {
        for (const x of $('#lgChoices').children) { x.classList.toggle('sel', x === b); }
        match.st0 = k;
        if (order === 'blind') match.st1 = pick(STK);
        else if (order === 'first') match.st1 = COUNTER[k] || pick(['guc', 'hiz', 'savunma']);
        $('#lgPickP').textContent = 'Harita: ' + mapName(match.map) + ' · Sen: ' + STN[k] + (order === 'blind' ? '' : ' · Bot: ' + STN[match.st1]);
        $('#lgGo').hidden = false; $('#lgGo').focus({ preventScroll: true });
      });
      $('#lgChoices').append(b);
    }
  }
  function backPick() {
    const b = $('#lgPickBack');
    if (!match || !match.ticket) { match = null; showHub(); render(); return; }
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Emin misin? Yenilgi sayılır'; return; }
    leave(); showHub(); render();
  }
  async function go() {
    const btn = $('#lgGo');
    btn.disabled = true;
    try {
      if (!match.ticket) {
        $('#lgPickP').textContent = 'Hazırlanıyor…';
        const who = await RK().who();
        await flush();
        if (stash.get(playerKey(OUT))) throw new Error('bekleyen sonuç'); // önceki sonuç gitmeden başlarsak sunucu onu yenilgi sayar
        const j = await RK().call('POST', '/league/start', who);
        match.ticket = j.ticket; match.fmt = j.fmt; match.before = j.lp; match.abandoned = j.abandoned;
        if (j.abandoned) { cache.lp = j.lp; save(); }
      }
      box.close();
      G().league({ map: match.map, st0: match.st0, st1: match.st1, fmt: match.fmt, round: match.round, w: match.w, l: match.l });
    } catch (e) {
      stale(e);
      $('#lgPickP').textContent = e && e.code === 'slow' ? 'Çok fazla maç başlattın, biraz sonra tekrar dene.' :
        e && e.code === 'banned' ? 'Bu cihaz ligden çıkarıldı.' : 'Lige bağlanılamadı. İnternet bağlantını kontrol et.';
    } finally { btn.disabled = false; }
  }

  /* ---------- maç sonu ---------- */
  // game.js matchEnd çağırır. ui: {again, note(big,small), onNote(fn), title(t)}
  function ended(won, ui) {
    if (!match || !match.ticket || match.done) return false;
    if (won) match.w++; else match.l++;
    match.round++;
    match.lastWon = won;
    const need = R.need(match.fmt.bo), over = match.w >= need || match.l >= need;
    if (!over) {
      ui.note('Raund ' + match.round + ': ' + (won ? 'kazandın' : 'kaybettin'), 'Skor ' + match.w + '-' + match.l + ' · ' + need + ' raund alan kazanır');
      ui.again.textContent = 'Sonraki raund';
      ui.again.onclick = nextRound;
      return true;
    }
    match.done = true;
    ui.again.textContent = 'Lige dön';
    ui.again.onclick = open;
    ui.onNote(open);
    ui.pill('Puan hesaplanıyor…');
    const m = match, left = m.fmt.bo === 3 ? 'Lig maçı ' + m.w + '-' + m.l : 'Lig maçı';
    send(false).then(r => {
      if (match !== m) return; // oyuncu çoktan yeni maça geçti
      const t = resultText(r);
      ui.pill(t.pill, t.key, t.up);
      ui.note(left, t.small);
    });
    return true;
  }
  function nextRound() {
    if (!box) build();
    if (!active()) { open(); return; }
    if (!box.open) box.showModal();
    // Kaybeden haritayı seçer: bot kaybettiyse bot seçer (son haritayı tekrar seçmez), duruşu da ikinci seçer.
    if (match.lastWon) { const o = match.maps.filter(x => x !== match.map); match.map = pick(o.length ? o : match.maps); stanceStep('first'); }
    else mapStep();
  }
  async function send(forfeit) {
    const m = match;
    if (!m || !m.ticket) return null;
    const ticket = m.ticket; m.ticket = null;
    const need = R.need(m.fmt.bo), w = m.w, l = forfeit ? need : m.l;
    stash.set(playerKey(OUT), { ticket, w, l, forfeit, t: Date.now() });
    const r = await flush();
    return r ? { ...r, abandoned: m.abandoned } : { error: true, abandoned: m.abandoned };
  }
  // Bekleyen sonucu gönder. Bağlantı yoksa ya da sunucu geçici olarak reddettiyse sonuç cihazda kalır, sonra yine denenir.
  let sending = null;
  function flush() { return sending || (sending = flushOut().finally(() => { sending = null; })); }
  async function flushOut() {
    const key = playerKey(OUT), o = stash.get(key);
    if (!o) return null;
    if (Date.now() - o.t > 45 * 60e3) { stash.set(key, null); return null; } // sunucudaki bilet de düştü
    try {
      const who = await RK().who();
      const r = await RK().call('POST', '/league/finish', { ...who, ticket: o.ticket, w: o.w, l: o.l, forfeit: o.forfeit, name: G()?.name?.() });
      stash.set(key, null);
      if (key !== playerKey(OUT)) return null;
      cache = { season: R.seasonKey(), lp: r.after }; save();
      G()?.tag?.();
      return r;
    } catch (e) {
      if (e && (e.code === 'ticket' || e.code === 'bad')) stash.set(key, null); // sonuç zaten işlenmiş ya da geçersiz
      else if (key === playerKey(OUT)) stale(e);
      return null;
    }
  }
  function resultText(r) {
    if (!r || r.error) return { pill: 'Lig puanı gönderilemedi', small: stash.get(playerKey(OUT)) ? 'Sonuç saklandı, bağlantı gelince gönderilecek.' : 'İnternet bağlantını kontrol et.' };
    const a = R.tierOf(r.before), b = R.tierOf(r.after), d = r.delta;
    const bits = [];
    if (b.i > a.i) bits.push((b.t > a.t ? 'Yeni rütbe: ' : 'Terfi: ') + b.label + '!');
    else if (b.i < a.i) bits.push('Düştün: ' + b.label);
    else if (b.next) bits.push(R.tierOf(b.next).label + ' için ' + (b.next - r.after) + ' LP');
    if (r.boosted) bits.push('Hızlandırma +%10');
    if (r.place) bits.push('Sezon sırası #' + r.place.rank);
    if (r.abandoned) bits.push('Yarım kalan maç: ' + r.abandoned.delta + ' LP');
    return { pill: (d >= 0 ? '+' : '') + d + ' LP · ' + b.label, key: b.key, small: bits.join(' · '), up: b.i > a.i };
  }
  // Maçtan çıkış (duraklat → menü ya da raund arasında ayrılma): yenilgi sayılır.
  function leave() {
    if (!match || match.done || !match.ticket) { match = null; return; }
    match.done = true;
    send(true).then(r => { if (r && !r.error) notice = 'Maçtan çekildin: ' + r.delta + ' LP'; if (box && box.open && !$('#lgHub').hidden) render(); });
  }
  const active = () => !!(match && match.ticket && !match.done);

  return { open, tag, ended, leave, active, get match() { return match; } };
})();

'use strict';

// Google web bileşeni yalnız oyuncu giriş ekranını açarsa yüklenir.
// Mobilde kimlik seçimi sistem arayüzünde yapılır.
window.SavrulAccount = (() => {
  const el = id => document.getElementById(id);
  const rank = window.SavrulRank, cap = window.Capacitor, bridge = cap?.Plugins?.SavrulAuth;
  const platform = cap?.getPlatform?.() || 'web';
  const box = el('accountBox'), google = el('accountGoogle'), apple = el('accountApple'), web = el('accountWeb');
  const info = el('accountInfo'), initial = info.textContent;
  const status = el('accountStatus'), retry = el('accountRetry'), close = el('accountClose');
  const unavailable = 'Bu cihazda giriş henüz etkin değil. Misafir olarak oynayabilirsin.';
  const failure = 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';
  let seq = 0, busy = false, config, googleSDK, expiry;
  const label = () => {
    const linked = !!rank.profile();
    el('pfAccount').classList.toggle('linked', linked);
    el('pfAccount').textContent = linked ? 'Hesabım' : 'Giriş yap';
  };
  function lock(value) {
    busy = value;
    box.toggleAttribute('data-busy', value);
    for (const button of box.querySelectorAll('button')) button.disabled = value;
  }
  function script() {
    if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
    if (googleSDK) return googleSDK;
    return googleSDK = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'https://accounts.google.com/gsi/client';
      tag.async = true;
      const timer = setTimeout(() => { tag.remove(); reject(Error('network')); }, 10000);
      tag.onload = () => { clearTimeout(timer); resolve(window.google?.accounts?.id); };
      tag.onerror = () => { clearTimeout(timer); tag.remove(); reject(Error('network')); };
      document.head.append(tag);
    }).catch(e => { googleSDK = null; throw e; });
  }
  const challenge = (provider, purpose) => rank.call('POST', '/auth/challenge', { provider, purpose });

  async function webButton(my, purpose) {
    const [sdk, c] = await Promise.all([script(), challenge('google', purpose)]);
    if (my !== seq || !box.open) return;
    sdk.initialize({
      client_id: config.googleClientId, nonce: c.nonce, auto_select: false,
      callback: response => {
        if (my !== seq || !box.open || busy) return;
        submit('google', purpose, { nonce: c.nonce, idToken: response.credential });
      }
    });
    google.hidden = true;
    web.hidden = false;
    sdk.renderButton(web, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with',
      width: Math.min(320, box.clientWidth - 52), locale: document.documentElement.lang });
    expiry = setTimeout(() => {
      if (my === seq && box.open && !busy) render(purpose);
    }, 1000 * (c.expiresIn - 15));
  }

  async function render(purpose = 'login', message = '') {
    clearTimeout(expiry);
    const my = ++seq, user = rank.profile(), deleting = purpose === 'delete' && !!user;
    lock(false);
    label();
    box.scrollTop = 0;
    retry.hidden = true;
    web.hidden = true;
    web.replaceChildren();
    el('accountUser').hidden = !user;
    el('accountName').textContent = user?.name || '';
    el('accountProvider').textContent = user ? (user.provider === 'google' ? 'Google' : 'Apple') : '';
    el('accountActions').hidden = !user || deleting;
    el('accountOptions').hidden = !!user && !deleting;
    google.hidden = deleting && user.provider !== 'google';
    apple.hidden = platform !== 'ios' || (deleting && user.provider !== 'apple');
    google.disabled = apple.disabled = true;
    info.textContent = deleting ? 'Hesabın, sıralaman ve lig puanların kalıcı olarak silinecek. Onaylamak için tekrar giriş yap.'
      : user ? 'Sıralama ve lig puanların bu hesaba bağlı.' : initial;
    close.textContent = deleting ? 'Vazgeç' : 'Kapat';
    close.onclick = () => deleting ? render() : box.close();
    retry.onclick = () => render(purpose);
    status.textContent = message;
    if (user && !deleting) return;
    if (!message) status.textContent = 'Hesap kontrol ediliyor…';
    try {
      config = await rank.call('GET', '/auth/config');
      if (my !== seq || !box.open) return;
      const ios = platform === 'ios' && bridge && await bridge.options();
      if (my !== seq || !box.open) return;
      const canGoogle = !google.hidden && !!config.googleClientId &&
        (platform === 'web' || !!bridge && (platform !== 'ios' || ios?.google));
      const canApple = !apple.hidden && !!config.apple && !!bridge;
      if (canGoogle && platform === 'web') await webButton(my, purpose);
      if (my !== seq || !box.open) return;
      google.disabled = !canGoogle;
      apple.disabled = !canApple;
      google.onclick = () => submit('google', purpose);
      apple.onclick = () => submit('apple', purpose);
      status.textContent = message || (canGoogle || canApple ? '' : unavailable);
    } catch (e) {
      if (my !== seq || !box.open) return;
      status.textContent = message || (e.status === 404 ? unavailable : failure);
      retry.hidden = false;
    }
  }

  async function submit(provider, purpose, webResult) {
    if (busy) return;
    lock(true);
    status.textContent = 'Hesap kontrol ediliyor…';
    try {
      let result = webResult;
      if (!result) {
        const { nonce } = await challenge(provider, purpose);
        const credential = await bridge.signIn({ provider, nonce, clientId: config.googleClientId || '' });
        result = { nonce, idToken: credential.idToken, code: purpose === 'delete' ? credential.code : undefined };
      }
      if (purpose === 'delete') {
        await rank.endSession({ ...result, provider });
        await signOutProvider();
        await render('login', 'Hesabın silindi.');
      } else {
        await rank.signIn({ ...result, provider });
        await render();
      }
    } catch (e) {
      const msg = { cancel: '', storage: 'Oturum kaydedilemedi. Cihazda yer açıp tekrar dene.',
        credential: 'Giriş tamamlanamadı. Tekrar dene.', mismatch: 'Aynı hesapla tekrar giriş yap.',
        auth: 'Giriş doğrulanamadı. Tekrar dene.', disabled: unavailable,
        guest: 'Misafir kaydı doğrulanamadı. Tekrar giriş yap.' };
      await render(purpose, msg[e.code] ?? failure);
    }
  }

  async function signOutProvider() {
    try {
      if (platform === 'web') window.google?.accounts?.id?.disableAutoSelect();
      else await bridge?.signOut();
    } catch {}
  }
  el('accountLogout').onclick = async () => {
    if (busy) return;
    lock(true);
    try { await rank.endSession(); await signOutProvider(); await render('login', 'Çıkış yaptın.'); }
    catch { await render('login', failure); }
  };
  el('accountDelete').onclick = () => render('delete');
  async function open() {
    await rank.ready;
    if (box.open) return;
    box.showModal();
    if (rank.profile()) {
      lock(true);
      status.textContent = 'Hesap kontrol ediliyor…';
      try { await rank.checkSession(); } catch { /* Çevrimdışıyken yerel profil korunur. */ }
    }
    await render();
  }
  box.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
  box.addEventListener('close', () => { seq++; clearTimeout(expiry); web.replaceChildren(); });
  el('pfAccount').onclick = open;
  window.addEventListener('savrul-player', label);
  label();
  return { open };
})();

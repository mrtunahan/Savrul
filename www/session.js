'use strict';

// Oturum yerel oyun kaydından ve iCloud yedeğinden ayrı tutulur.
// Mobilde Keychain/Keystore, web'de yalnız bu sekmenin sessionStorage alanı.
window.SavrulSession = (() => {
  const key = 'savrul-account-v1';
  const cap = window.Capacitor;
  const native = !!cap?.isNativePlatform?.();
  const vault = cap?.Plugins?.SecureStorage;
  const options = { prefixedKey: key, sync: false, access: 1 };
  async function clear() {
    if (native) await vault.internalRemoveItem(options);
    else sessionStorage.removeItem(key);
  }
  async function read() {
    try {
      const value = native ? (await vault.internalGetItem(options)).data : sessionStorage.getItem(key);
      const s = value && JSON.parse(value);
      if (!s) return null;
      if (s.id && s.key && ['google', 'apple'].includes(s.provider) && s.until > Date.now()) return s;
      await clear();
    } catch {}
    return null;
  }
  async function write({ provider, id, key: secret, until, name }) {
    const data = JSON.stringify({ provider, id, key: secret, until, name });
    if (native) await vault.internalSetItem({ ...options, data });
    else sessionStorage.setItem(key, data);
  }
  return { read, write, clear };
})();

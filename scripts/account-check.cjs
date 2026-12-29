'use strict';
// Gerçek sıralama API'si, geçici test anahtarları ve sahte sağlayıcı ekranları.
// Tarayıcı yalnız yerel Express uygulamasına bağlanabilir.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const express = require('../server/signal/node_modules/express');
const { createRank } = require('../server/signal/rank');
const { providers } = require('../server/signal/auth');

async function run() {
  const jose = await import(pathToFileURL(require.resolve('jose', { paths: [path.resolve(__dirname, '../server/signal')] })).href);
  const pair = await jose.generateKeyPair('RS256');
  const clientId = '111-test.apps.googleusercontent.com';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-browser-'));
  const keyFile = path.join(dir, 'key.p8');
  const signing = await jose.generateKeyPair('ES256', { extractable: true });
  fs.writeFileSync(keyFile, await jose.exportPKCS8(signing.privateKey));
  const provider = providers({ GOOGLE_WEB_CLIENT_ID: clientId,
    APPLE_KEY_ID: 'test', APPLE_TEAM_ID: 'test', APPLE_PRIVATE_KEY_FILE: keyFile },
  { google: pair.publicKey, apple: pair.publicKey });
  fs.rmSync(dir, { recursive: true, force: true });
  let revoked = false;
  provider.revokeApple = async code => { assert.equal(code, 'apple-test'); revoked = true; };
  const app = express();
  const rank = createRank({ provider });
  app.use('/api/rank', rank.api);
  app.use(express.static(path.resolve(__dirname, '../www')));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  try {
    for (const platform of ['web', 'ios', 'android']) {
      const page = await browser.newPage({ viewport: { width: 568, height: 320 }, hasTouch: true,
        isMobile: true, locale: 'tr-TR', reducedMotion: 'reduce' });
      page.setDefaultTimeout(15000);
      page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
      await page.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin === base) return route.continue();
        if (url.hostname !== 'oyun.dolcefarniente.com.tr' || !url.pathname.startsWith('/api/rank/')) return route.abort();
        const headers = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST' };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        const r = await fetch(base + url.pathname + url.search, { method: req.method(), headers: { 'Content-Type': 'application/json' }, body: req.postData() });
        return route.fulfill({ status: r.status, body: await r.text(), contentType: 'application/json', headers });
      });
      await page.exposeFunction('testCredential', async (name, nonce) => {
        const google = name === 'google';
        return new jose.SignJWT({ sub: 'local-test', nonce, iss: google ? 'https://accounts.google.com' : 'https://appleid.apple.com',
          aud: google ? clientId : 'com.savrul.oyun' }).setProtectedHeader({ alg: 'RS256' }).setIssuedAt().setExpirationTime('2m').sign(pair.privateKey);
      });
      await page.addInitScript(platform => {
        localStorage.setItem('savrul_lang', 'tr');
        if (platform === 'web') {
          window.google = { accounts: { id: {
            initialize(options) { this.options = options; },
            renderButton(box) {
              const b = document.createElement('button');
              b.id = 'testGoogle';
              b.textContent = 'Google';
              b.onclick = async () => this.options.callback({ credential: await window.testCredential('google', this.options.nonce) });
              box.append(b);
            }
          } } };
          return;
        }
        window.Capacitor = { getPlatform: () => platform, isNativePlatform: () => true, Plugins: {
          SavrulAuth: {
            options: async () => ({ google: true }),
            signIn: async ({ provider, nonce }) => {
              if (window.userCancel) throw { code: 'cancel' };
              return { idToken: await window.testCredential(provider, nonce), code: 'apple-test' };
            },
            signOut: async () => {}
          },
          SecureStorage: {
            internalSetItem: async ({ data }) => { sessionStorage.testVault = data; },
            internalGetItem: async () => ({ data: sessionStorage.testVault }),
            internalRemoveItem: async () => { sessionStorage.removeItem('testVault'); }
          }
        } };
      }, platform);
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      await page.locator('#loginGet').click();
      await page.locator('#loginClose').click();
      const guest = await page.evaluate(async () => (await SavrulRank.who()).id);
      await page.locator('#mProf').click();
      await page.route('**/auth/config', route => route.fulfill({
        headers: { 'Access-Control-Allow-Origin': base }, json: { googleClientId: null, apple: false }
      }), { times: 1 });
      await page.locator('#pfAccount').click();
      await page.waitForFunction(() => document.querySelector('#accountStatus').textContent.includes('henüz etkin değil'));
      assert.equal(await page.locator('#accountGoogle').isDisabled(), true);
      assert.equal(await page.locator('#accountApple').isDisabled(), true);
      assert.equal(await page.evaluate(async () => (await SavrulRank.who()).id), guest);
      await page.locator('#accountClose').click();
      await page.locator('#pfAccount').click();
      const button = platform === 'web' ? '#testGoogle' : platform === 'ios' ? '#accountApple' : '#accountGoogle';
      await page.locator(button).waitFor();
      assert.equal(await page.locator('#accountApple').isVisible(), platform === 'ios');
      if (platform !== 'web') {
        await page.evaluate(() => { window.userCancel = true; });
        await page.locator(button).click();
        await page.waitForFunction(() => !document.querySelector('#accountBox').hasAttribute('data-busy'));
        assert.equal(await page.evaluate(() => SavrulRank.profile()), null);
        await page.evaluate(() => { window.userCancel = false; });
      }
      await page.locator(button).click();
      await page.locator('#accountLogout').waitFor();
      const id = await page.evaluate(() => SavrulRank.profile().id);
      assert.equal(id, guest);
      assert.equal(await page.evaluate(() => SavrulWorkshop.coins()), 50);
      assert.equal(await page.evaluate(async () => JSON.stringify(SavrulCloud._.snapshot()).includes((await SavrulRank.who()).key)), false);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!SavrulRank.profile());
      await page.locator('#mProf').click();
      await page.locator('#pfAccount').click();
      await page.locator('#accountLogout').click();
      await page.locator(button).waitFor();
      assert.equal(await page.evaluate(() => SavrulRank.profile()), null);
      const other = await page.evaluate(async () => (await SavrulRank.who()).id);
      assert.notEqual(id, other);
      await page.locator(button).click();
      await page.locator('#accountDelete').click();
      await page.locator(button).click();
      await page.waitForFunction(() => !SavrulRank.profile());
      assert.equal(rank._db().players[id], undefined);
      assert.equal(await page.evaluate(async () => (await SavrulRank.who()).id), other);
      assert.equal(await page.evaluate(() => SavrulWorkshop.coins()), 50);
      await page.close();
      console.log('✓ Hesap, yeniden açılış, çıkış, tekrar doğrulama ve silme (' + platform + ')');
    }
    assert.equal(revoked, true);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });

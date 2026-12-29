'use strict';
// Oyun kendi dosyalarını yükler. Gerçek analiz, mağaza ve sıralama uçlarına çıkılmaz.
const assert = require('node:assert/strict');
const path = require('node:path');
const { once } = require('node:events');
const { chromium } = require('playwright');
const express = require('../server/signal/node_modules/express');

async function run() {
  const app = express();
  app.use(express.static(path.resolve(__dirname, '../www')));
  const server = app.listen(0, '127.0.0.1');
  let browser;
  try {
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const errors = [];
    async function context(reducedMotion = 'reduce') {
      const ctx = await browser.newContext({
        viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'tr-TR', reducedMotion
      });
      ctx.setDefaultTimeout(15000);
      ctx.on('page', page => {
        page.on('pageerror', e => { errors.push(e.stack); console.error(e); });
        page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(origin)) errors.push(r.url()); });
      });
      await ctx.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
      return ctx;
    }
    async function open(ctx, hash = '') {
      const p = await ctx.newPage();
      await p.goto(origin + '/' + hash, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => !!window.__savrul && !document.querySelector('#quick').disabled);
      return p;
    }

    const first = await context();
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    // Kapadokya seçiliyken farklı bir arka planı beklemek düğmeyi engellememeli.
    let deferred = false;
    await first.route('**/bg_kyoto.webp', async r => { deferred = true; await gate; await r.continue(); });
    const p = await open(first);
    await p.locator('#langPick[open]').waitFor();
    assert.equal(await p.locator('#loginCal[open]').count(), 0);
    await p.locator('#langList [lang=tr]').click();
    await p.locator('#loginGet').click();
    await p.locator('#loginClose').click();
    assert.equal(await p.evaluate(() => SavrulWorkshop.coins()), 50);
    assert.equal(deferred, true);
    release();
    await p.locator('#toTut').click();
    await p.locator('#lessonBack').click();
    const totals = await p.evaluate(() => SavrulStats.summary().totals);
    assert.equal(totals.first_gift_prompt, 1);
    assert.equal(totals.first_tutorial_open, 1);
    console.log('✓ Hareket azaltma, geç yüklenen arena, dil seçimi ve ilk hediye');

    await p.evaluate(() => {
      const rank = SavrulRank;
      rank.who = async () => ({ id: 'test' });
      rank.syncName = async () => {};
      const prev = { season: 'test-season', coins: 100, lp: 310 };
      rank.call = async (method, url) => {
        if (url === '/league/me') return { season: SavrulLeagueRules.seasonKey(), lp: 100,
          end: Date.now() + 864000000, fmt: SavrulLeagueRules.format(100), prev };
        if (url.startsWith('/league/top')) return { rows: [] };
        if (url === '/league/claim') return prev;
        throw Error(url);
      };
      const put = Storage.prototype.setItem;
      window.restoreStorage = () => { Storage.prototype.setItem = put; };
      Storage.prototype.setItem = function (k, v) {
        if (k === 'savrul-workshop-v1') throw new DOMException('full', 'QuotaExceededError');
        return put.call(this, k, v);
      };
    });
    await p.locator('#toRank').click();
    const beforeCredit = await p.evaluate(() => SavrulStats.summary().totals.coins_earn_sum);
    await p.locator('#lgClaimB').click();
    await p.waitForFunction(() => document.querySelector('#lgClaimT').textContent.includes('tekrar dene'));
    assert.equal(await p.evaluate(() => SavrulWorkshop.coins()), 50);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.savrul_league_claim).confirmed), true);
    assert.equal(await p.evaluate(() => SavrulStats.summary().totals.coins_earn_sum), beforeCredit);
    await p.evaluate(() => restoreStorage());
    await p.locator('#lgClaimB').click();
    await p.waitForFunction(() => SavrulWorkshop.coins() === 150);
    assert.equal(await p.evaluate(() => localStorage.getItem('savrul_league_claim')), null);
    await first.close();
    console.log('✓ Dolu cüzdanda yeniden deneme, 50 → 150 Hamur Coin');

    const intro = await context('no-preference');
    const normal = await intro.newPage();
    await normal.goto(origin, { waitUntil: 'domcontentloaded' });
    await normal.locator('#logoIntro').click();
    await normal.locator('#langList [lang=en]').click();
    await normal.locator('html[lang=en] #loginCal[open]').waitFor();
    assert.equal(await normal.locator('#langPick[open]').count(), 0);
    assert.equal(await normal.evaluate(() => SavrulStats.summary().totals.first_gift_prompt), 1);
    await intro.close();

    const invite = await context();
    await invite.addInitScript(() => { if (location.protocol === 'http:') localStorage.setItem('savrul-net-test', '1'); });
    const link = await open(invite, '#oda-ABCDE');
    await link.locator('#online').waitFor();
    assert.equal(await link.locator('dialog[open]').count(), 0);
    await invite.close();
    console.log('✓ Video geçişi, İngilizceye geçiş ve oda daveti');

    const game = await context();
    await game.addInitScript(() => {
      if (location.protocol !== 'http:') return;
      localStorage.setItem('savrul_lang', 'tr');
      localStorage.setItem('savrul_rank', '{"off":true}');
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = function (fn) {
        if (fn.name === 'loop') { window.tick = fn; return 1; }
        return raf.call(window, fn);
      };
    });
    const arena = await open(game);
    await arena.setViewportSize({ width: 568, height: 320 });
    const times = await arena.evaluate(() => {
      const g = __savrul;
      g.cfg.saver = false;
      let now = performance.now() + 40;
      tick(now);
      return [20, 30, 60, 90].map(hz => {
        g.startGame('train', 0, {});
        for (let i = 0; i < 200 && g.state === 'count'; i++) g.step(1 / 60);
        const before = g.game.clock;
        for (let k = 0; k < hz * 3; k++) { now += 1000 / hz; tick(now); }
        return [hz, +(g.game.clock - before).toFixed(5)];
      });
    });
    for (const [hz, seconds] of times) assert.equal(seconds, 3, hz + ' Hz');
    console.log('✓ Maç saati (Hz, sn)', times);
    const paused = await arena.evaluate(() => {
      const g = __savrul;
      const before = g.game.clock;
      document.querySelector('#pz').click();
      tick(performance.now() + 30000);
      const stopped = g.state === 'paused' && g.game.clock === before;
      document.querySelector('#res').click();
      tick(performance.now() + 50);
      return stopped && g.state === 'count' && g.game.clock === before;
    });
    assert.equal(paused, true, 'Duraklatma süresi maça eklenmemeli');

    const matches = await arena.evaluate(() => {
      const g = __savrul;
      let n = 0;
      function check(kind, level) {
        g.startGame(kind, level);
        for (let i = 0; i < 1200 && ['count', 'play'].includes(g.state); i++) {
          g.step(1 / 60);
          for (const q of g.P) {
            if (![q.x, q.y, q.vx, q.vy].every(Number.isFinite)) throw Error(kind + ' / ' + level + ' / ' + g.game.rule);
          }
        }
        if (!(g.game.clock > 0.1)) throw Error('Maç başlamadı');
        n++;
      }
      for (const { i } of SavrulGame.maps()) for (const rule of ['ffa', 'team', 'hill', 'coin']) {
        Object.assign(g.cfg, { map: i, mode: 'ai', rule, bots: 3, diff: 1, lives: 5 });
        check('custom', 0);
      }
      g.CAMP.forEach((_, i) => check('camp', i));
      return n;
    });
    assert.equal(matches, 75);
    await game.close();
    console.log('✓ 15 arena × 4 maç türü ve 15 macera bölümü');

    const bus = await context();
    await bus.addInitScript(() => {
      if (location.protocol !== 'http:') return;
      localStorage.setItem('savrul-net-test', '1');
      localStorage.setItem('savrul_lang', 'tr');
    });
    async function player(name) {
      const tab = await bus.newPage();
      await tab.addInitScript(nm => { if (location.protocol === 'http:') localStorage.setItem('savrul-online', JSON.stringify({ nm, n: 2 })); }, name);
      await tab.goto(origin, { waitUntil: 'domcontentloaded' });
      await tab.locator('#loginClose').click();
      await tab.locator('#lobbyOnline').click();
      return tab;
    }
    const a = await player('Yağmur'), b = await player('Barış');
    await a.locator('button[data-t=host]').click();
    await a.locator('#onCreate').click();
    await a.waitForFunction(() => document.querySelector('#onCodeShow').textContent.trim().length === 5);
    await b.locator('button[data-t=join]').click();
    await b.locator('#onCode').fill((await a.locator('#onCodeShow').innerText()).trim());
    await b.locator('#onJoin').click();
    await Promise.all([a, b].map(tab => tab.waitForFunction(() =>
      __savrul.game.kind === 'online' && __savrul.state === 'play' && __savrul.P.length === 2, null, { timeout: 30000 })));
    await b.locator('#pz').click();
    await b.locator('#quit').click();
    if (await b.locator('#pauseAccept').isVisible()) await b.locator('#pauseAccept').click();
    await a.waitForFunction(() => ['ending', 'replay', 'over'].includes(__savrul.state));
    await bus.close();
    console.log('✓ Yerel odada iki sekme ve oyuncu ayrılması');
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });

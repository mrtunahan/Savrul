// Yalnız yerel www/ dosyaları. Sunuculara, analiz servisine veya gerçek bir odaya bağlanılmaz.
const fs = require('node:fs'),
  path = require('node:path'),
  { chromium } = require('playwright');
const www = path.resolve(__dirname, '../../../../www');
const rules = require(path.join(www, 'league-rules.js'));
const src = path.join(www, 'game.js'),
  game = fs.readFileSync(src, 'utf8');
const at = game.lastIndexOf('})();');
if (at < 0) throw Error('game.js sürümü uyumsuz');
// Oyun içindeki işlevlere ulaşmak için yalnızca tarayıcının belleğinde çekim girişini ekle.
// Tüm çizim ve DOM kodu doğrudan www/ içinden çalışır.
const gameWithCue =
  game.slice(0, at) +
  '\n' +
  fs.readFileSync(path.join(__dirname, 'scenes.js'), 'utf8') +
  '\n' +
  game.slice(at);
const { lang, device, viewport, dpr, locale, ids: shots, raw: out } = require('./format.cjs');
const origin = 'http://127.0.0.1:4173';
fs.mkdirSync(out, { recursive: true });
const names = ['Mateo', 'Lara', 'Yuki', 'Amira', 'Chloé', 'Leo', 'Hana', 'Ella'];
const rows = names.map((n, i) => ({
  n,
  lp: [1210, 980, 905, 820, 771, 685, 577, 420][i],
  r: i + 1,
  p: 'player' + i,
  me: i === 1,
}));
function reply(url) {
  if (url.endsWith('/league/top')) return { rows, total: rows.length };
  if (url.endsWith('/league/me'))
    return {
      season: rules.seasonKey(),
      end: Date.now() + 9 * 86400000,
      lp: rows[1].lp,
      fmt: rules.format(rows[1].lp),
      games: 68,
      wins: 51,
      place: { rank: 2 },
      boostTo: 0,
    };
  return {};
}
async function pageFor(b, errors, n) {
  const wide = device === 'iphone' && n === 6;
  const p = await b.newPage({
    viewport: wide ? { width: 1434, height: 660 } : viewport,
    deviceScaleFactor: wide ? 2 : dpr,
    isMobile: true,
    hasTouch: true,
    locale,
    serviceWorkers: 'block',
  });
  p.on('pageerror', (e) => errors.push(e.stack.slice(0, 350)));
  await p.routeWebSocket('**/*', (socket) => socket.close());
  await p.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort('blockedbyclient');
    if (url.pathname.startsWith('/api/rank/')) return route.fulfill({ json: reply(url.pathname) });
    const f = path.resolve(
      www,
      '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
    );
    if (!f.startsWith(www + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) {
      if (!url.pathname.includes('favicon')) errors.push('Eksik yerel dosya ' + url.pathname);
      return route.fulfill({ status: 404, body: '' });
    }
    return f === src
      ? route.fulfill({ contentType: 'application/javascript; charset=utf-8', body: gameWithCue })
      : route.fulfill({ path: f });
  });
  await p.addInitScript(
    ({ lang, origin }) => {
      const d = new Date(),
        last = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      localStorage.savrul_lang = lang;
      sessionStorage.savrul_intro = '1';
      const set = (key, v) => localStorage.setItem(key, JSON.stringify(v));
      localStorage.setItem('savrul-net-server', origin);
      set('savrul_rank', { id: 'player1', key: 'offline', sent: 'Lara' });
      set('savrul-online', { nm: 'Lara', ch: 'c0', wp: 'pistol' });
      set('savrul-cfg', { map: 5, stats: 0, sfx: 1, music: 1, notif: 0, hat0: 4, btn: 0, aim: 0 });
      set('savrul-prog', { xp: 2240, camp: 6, tut: true });
      set('savrul-workshop-v1', {
        login: { last, n: 3 },
        coins: 425,
        clay: 18,
        owned: ['accessory:crown', 'accessory:scarf', 'mouth:grin', 'mouth:smile'],
        weapons: [{}, {}],
        abilities: { speed: 2, jump: 2, armor: 1, guard: 1 },
        characters: [{ body: 'red', accessory: 'crown', mouth: 'grin' }, null],
        credited: {},
      });
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          if (cb.name !== 'loop' || !window.storeStill) cb(t);
        });
    },
    { lang, origin },
  );
  await p.goto(origin + '/');
  await p.waitForFunction(() => window.storeTake && document.querySelector('#quick:enabled'), null, {
    timeout: 45000,
  });
  await p.evaluate(async () => {
    await window.SavrulWorkshopArt.ready;
    await document.fonts.ready;
  });
  if ((await p.evaluate(() => localStorage.savrul_lang === SavrulI18n.lang && SavrulI18n.lang)) !== lang)
    throw Error('Dil');
  return p;
}
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio', '--disable-dev-shm-usage', '--disable-background-networking'],
  });
  try {
    const errors = [];
    let p;
    for (const n of shots) {
      if (!p || n > 5) {
        await p?.close();
        p = await pageFor(b, errors, n);
      }
      console.log(n, await p.evaluate((n) => window.storeTake(...n), [n, device]));
      if (n === 7) await p.waitForSelector('#lgList .me');
      if (n === 6) await p.waitForSelector('#atelier .at-tree .tn');
      await p.waitForTimeout(n === 8 ? 3400 : n >= 6 ? 1100 : 300);
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].filter((i) => i.src && i.getBoundingClientRect().width).map((i) => i.decode()),
        );
      });
      if (n === 7)
        console.log(
          'Facts',
          await p.locator('#lgFacts').evaluate((el) => [el.scrollHeight, el.clientHeight, el.innerText]),
        );
      if (n >= 6)
        console.log(
          await p
            .locator('body')
            .innerText()
            .then((t) => t.replaceAll('\n', ' / ').slice(0, 850)),
        );
      if (
        n === 6 &&
        /ücretsiz|free|gratuit|gratis|مجانا|مجاني/iu.test(await p.locator('#atelier').innerText())
      )
        throw Error('Atölye seçimi');
      if (errors.length) throw Error(errors.join('\n'));
      await p.screenshot({ path: path.join(out, n + '.png') });
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

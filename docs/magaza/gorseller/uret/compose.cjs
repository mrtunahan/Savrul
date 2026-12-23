// Çerçeveyi kur, başlıkları doğrudan istek dosyasından al ve sRGB JPG kaydet.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { chromium } = require('playwright');
const www = path.resolve(__dirname, '../../../../www');
const request = fs.readFileSync(path.resolve(__dirname, '../../gorsel-istegi.md'), 'utf8');
const section = request.split('### Türkçe (`tr`)')[1].split('\n###')[0];
const captions = section
  .split(/\r?\n/)
  .filter((line) => /^\| [1-8]-/.test(line))
  .map((line) =>
    line
      .split('|')
      .slice(1, 4)
      .map((field) => field.trim()),
  );
if (captions.length !== 8) throw Error('Başlık tablosu bulunamadı');
const raw = path.resolve(process.argv[2] || 'raw');
const dest = path.resolve(process.argv[3] || path.join(__dirname, '../tr/iphone'));
const ids = (process.argv[4] || '1,2,3,4,5,6,7,8').split(',').map(Number);
const origin = 'http://127.0.0.1:4173';
async function save(png, name) {
  let buf;
  for (let quality = 93; quality >= 75; quality--) {
    buf = await sharp(png)
      .removeAlpha()
      .withIccProfile('srgb')
      .jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toBuffer();
    if (buf.length < 1000000) break;
  }
  const m = await sharp(buf).metadata();
  if (
    buf.length >= 1000000 ||
    m.width !== 2868 ||
    m.height !== 1320 ||
    m.format !== 'jpeg' ||
    m.space !== 'srgb' ||
    !m.hasProfile ||
    m.hasAlpha
  )
    throw Error('JPG ' + name);
  fs.writeFileSync(path.join(dest, name + '.jpg'), buf);
  console.log(name, buf.length);
}
(async () => {
  fs.mkdirSync(dest, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const page = await b.newPage();
    await page.route('**/*', (r) => {
      const url = new URL(r.request().url());
      if (url.origin !== origin) return r.abort();
      const src = url.pathname;
      if (src === '/')
        return r.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/fonts/fonts.css">',
        });
      if (/^\/[1-8]\.png$/.test(src)) return r.fulfill({ path: path.join(raw, src) });
      if (!/^\/(assets|fonts)\//.test(src)) return r.abort();
      return r.fulfill({ path: path.join(www, src) });
    });
    await page.goto(origin);
    await page.addScriptTag({ path: path.join(__dirname, 'poster.js') });
    for (const n of ids) {
      const [name, title, subtitle] = captions[n - 1];
      if (!name.startsWith(n + '-')) throw Error('Sahne sırası ' + name);
      const data = await page.evaluate((args) => window.poster(...args), [n, title, subtitle]);
      await save(Buffer.from(data.split(',')[1], 'base64'), name);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

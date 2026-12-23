const path = require('node:path');
const locales = { tr: 'tr-TR', en: 'en-US', ar: 'ar-SA', fr: 'fr-FR', es: 'es-ES' };
const layouts = {
  iphone: { width: 956, height: 440, dpr: 3 },
  ipad: { width: 1376, height: 1032, dpr: 2 },
};
const [lang, device, work = 'raw', list = '1,2,3,4,5,6,7,8', target] = process.argv.slice(2);
if (!Object.hasOwn(locales, lang) || !Object.hasOwn(layouts, device)) throw Error('Dil ve cihaz gerekli');
const ids = list.split(',').map(Number);
if (!ids.length || !ids.every((i) => Number.isInteger(i) && i >= 1 && i <= 8)) throw Error('Sahne numarası');
const { width, height, dpr } = layouts[device];
const raw = path.resolve(work, lang, device);
const dest = path.resolve(target || path.join(__dirname, '..'), lang, device);
module.exports = {
  lang,
  device,
  locale: locales[lang],
  ids,
  raw,
  dest,
  viewport: { width, height },
  dpr,
  W: width * dpr,
  H: height * dpr,
};

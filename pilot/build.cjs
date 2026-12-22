'use strict';
// Kullanım: node pilot/build.cjs <çıkış klasörü>
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || path.join(root, 'build', 'pilot'));
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'www'), out, { recursive: true, filter: f => !f.endsWith(path.join('vendor', 'peerjs.min.js')) });
for (const f of ['pilot.js', 'pilot.css']) fs.copyFileSync(path.join(__dirname, f), path.join(out, f));
const file = path.join(out, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw new Error('Beklenen parça tek değil: ' + a); html = html.replace(a, () => b); };
// Bulut yedeği, açılış videosu ve ilk açılış soruları pilotta gerekmez.
swap('<script src="cloud.js"></script>', `<script>window.SAVRUL_PILOT=1;try{sessionStorage.setItem('savrul_intro','1');localStorage.setItem('savrul_lang','tr');localStorage.setItem('savrul_rank','{"off":true}')}catch(e){}</script>
<script src="cloud.js"></script>`);
swap('<title>Savrul!</title>', '<title>Savrul! Görsel Pilot</title>');
swap('<link rel="stylesheet" href="workshop.css">', '<link rel="stylesheet" href="workshop.css">\n<link rel="stylesheet" href="pilot.css">');
swap('<script src="game.js"></script>', '<script src="game.js"></script>\n<script src="pilot.js"></script>');
// Kod ve stiller tek sayfada toplanır; demoda görünmeyen harita ve menü görselleri pakete girmez.
const read = f => fs.readFileSync(path.join(out, f), 'utf8');
html = html.replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, f) => '<script>/* ' + f + ' */\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>')
  .replace(/<link rel="stylesheet" href="([\w/-]+\.css)">/g, (_, f) => '<style>/* ' + f + ' */\n' + (f.includes('/') ? read(f).replace(/url\((['"]?)(?!data:|https?:|\/)/g, 'url($1' + path.dirname(f) + '/') : read(f)) + '\n</style>');
fs.writeFileSync(file, html);
const drop = /^(bg_(?!meadow)|terrain_(?!meadow)|deco_|fg_|p_cloud|face_[23]|intro\.mp4|menu-|mascot|w_(?!rose|glove|pistol))/;
const walk = d => fs.readdirSync(path.join(out, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk('.')) {
  const a = f.replace(/^assets\//, ''), img = f.startsWith('assets/');
  if (img ? drop.test(a) || /^ev\/(?!trophy|coin|clay)/.test(a) : !/^(index\.html|yatay\.html|fonts\/[\w-]+\.woff2)$/.test(f)) fs.rmSync(path.join(out, f));
}
console.log('Hazır:', out);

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
fs.writeFileSync(file, html);
console.log('Hazır:', out);

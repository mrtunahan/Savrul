'use strict';
// Çevrimiçi sunucu: tek bir bozuk bağlantı bütün sunucuyu kapatmasın, disk hatasında skor kaybolmasın.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const { spawn } = require('child_process');
let express;
try { express = require('../server/signal/node_modules/express'); } catch (e) {}

const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

test('bozuk paket ve bozuk istek sunucuyu düşürmez', { skip: !express }, async c => {
  const port = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-sunucu-'));
  const server = spawn(process.execPath, [path.join(__dirname, '../server/signal/server.js')], { env: { ...process.env, PORT: String(port), RANK_FILE: path.join(dir, 'rank.json'), ADMIN_TOKEN: 'x' }, stdio: ['ignore', 'pipe', 'ignore'] });
  let exit = null; server.on('exit', code => { exit = code ?? 'signal'; });
  c.after(() => server.kill());
  await new Promise(r => server.stdout.once('data', r));
  const base = 'http://127.0.0.1:' + port, health = async () => (await fetch(base + '/peerjs/health')).json();
  // Her paket önce doğru bir bağlantı kurar, sonra kurala uymayan bir çerçeve gönderir.
  const send = frame => new Promise(done => {
    const s = net.connect(port, '127.0.0.1', () => s.write('GET /peerjs/peerjs?key=peerjs&id=t' + frame[0] + frame.length + '&token=a HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n'));
    let open = false;
    s.on('data', d => { if (!open) { open = true; assert.match(d.toString('latin1'), /^HTTP\/1\.1 101/); s.write(Buffer.from(frame)); setTimeout(() => s.destroy(), 80); } });
    s.on('error', () => {}); s.on('close', done);
  });
  await send([0x81, 0x02, 0x41, 0x41]);             // maskesiz
  await send([0x8f, 0x80, 1, 2, 3, 4]);             // tanımsız tür
  await send([0x81, 0x81, 0, 0, 0, 0, 0x7b]);       // yarım JSON
  await send([0x81, 0xff, 0x7f, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 0]); // dev uzunluk
  assert.equal((await health()).ok, true); assert.equal(exit, null);
  const bad = await fetch(base + '/api/rank/hello', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bozuk' });
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { error: 'bad' }, 'dosya yolu ve hata ayrıntısı dışarı çıkmaz');
  assert.equal(exit, null);
});

test('kayıt yazılamazsa sonraki denemede yine yazılır', { skip: !express }, async () => {
  const { createRank } = require('../server/signal/rank.js'), { createStats } = require('../server/signal/stats.js');
  const http = require('http');
  for (const [name, create, hit] of [['rank', createRank, ['/hello', {}]], ['stats', createStats, ['/beat', { day: new Date().toISOString().slice(0, 10), s: 0, open: 1, ev: {} }]]]) {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'savrul-kayit-')), name + '.json'), part = create({ file }), app = express();
    app.use('/', part.api);
    const s = http.createServer(app); await new Promise(r => s.listen(0, '127.0.0.1', r));
    const r = await fetch('http://127.0.0.1:' + s.address().port + hit[0], { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hit[1]) });
    assert.equal(r.status, 200, name); s.closeAllConnections(); s.close();
    fs.mkdirSync(file + '.tmp'); // geçici dosyanın yerini tutar: yazma hata verir
    const log = console.error; console.error = () => {};
    try { part.flush(); } catch (e) {} finally { console.error = log; }
    assert.equal(fs.existsSync(file), false, name);
    fs.rmdirSync(file + '.tmp'); part.flush();
    assert.ok(fs.statSync(file).size > 2, name + ' ikinci denemede yazılır');
  }
});

test('aynı operatör IP’sinden gelen kalabalık sıralamaya kaydolabilir, sınırsız istek yine durur', { skip: !express }, async c => {
  const { createRank } = require('../server/signal/rank.js'), http = require('http');
  const rank = createRank({}), app = express(); app.use('/', rank.api);
  const s = http.createServer(app); await new Promise(r => s.listen(0, '127.0.0.1', r));
  c.after(() => { s.closeAllConnections(); s.close(); });
  const hello = async () => (await fetch('http://127.0.0.1:' + s.address().port + '/hello', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status;
  const codes = []; for (let i = 0; i < rank.LIMITS.helloPerHour + 1; i++) codes.push(await hello());
  assert.ok(codes.slice(0, 100).every(x => x === 200)); assert.equal(codes.at(-1), 429);
});

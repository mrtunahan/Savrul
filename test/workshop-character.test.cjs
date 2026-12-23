const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');

function art(reduce = false, createElement = () => ({}), shop) {
  const window = shop ? { SavrulWorkshop: shop } : {};
  runInNewContext(readFileSync(join(__dirname, '../www/workshop-art.js'), 'utf8'), {
    window, matchMedia: () => ({ matches: reduce }),
    document: { createElement },
    Image: class { complete = true; naturalWidth = 64; naturalHeight = 64; }
  });
  return window.SavrulWorkshopArt;
}

test('beş dans aynı pozda başlar ve biter, zıplama ve inişte hacim korunur', () => {
  const { cheerPose, CHEER_LEN, CHEER_WORDS } = art();
  assert.equal(CHEER_LEN, 2.4);
  const signatures = new Set();
  for (const id of Object.keys(CHEER_WORDS)) {
    const frames = Array.from({length:145}, (_, k) => cheerPose(id, k/60));
    assert.deepEqual(frames.at(-1), frames[0]);
    const end = cheerPose(id,CHEER_LEN-1e-6);
    assert.ok(Math.abs(Math.cos(end.yaw)-1)<.001);
    for (const key of ['dx','tilt','lift','step','sy']) assert.ok(Math.abs(end[key]-frames[0][key])<.001);
    for (const p of frames) {
      assert.ok(p.lift>=0 && p.lift<=31 && Math.abs(p.dx)<=19);
      assert.ok(Math.abs(p.sx*p.sy - 1)<1e-6);
      assert.ok(p.sy>.80 && p.sy<1.15);
    }
    signatures.add(JSON.stringify(frames[28]));
  }
  assert.equal(signatures.size,5);
  assert.ok(cheerPose('yay',.1).sy < 1);
  assert.ok(cheerPose('yay',.45).lift > 22);
  assert.ok(cheerPose('yay',1.38).lift > 30);
  assert.equal(cheerPose('wow',1.7).yaw,2*Math.PI);
  assert.equal(cheerPose('flip',1.7).yaw,4*Math.PI);
});

test('azaltılmış harekette ve tanımsız dansta temel poz sabit kalır', () => {
  const { cheerPose, CHEER_WORDS } = art(true);
  const still = cheerPose('none',0);
  for (const id of Object.keys(CHEER_WORDS)) {
    for (const t of [.1,.4,.9,1.6,2.2]) assert.deepEqual(cheerPose(id,t),still);
  }
  const normal = art();
  assert.deepEqual(normal.cheerPose('unknown',1),normal.cheerPose('none',0));
});

test('yürüyüşler ayırt edilebilir, yay adımı ve sekme yere döner', () => {
  const { stride } = art();
  const ids = ['normal','bounce','spring','wobble','slide'];
  assert.equal(new Set(ids.map(id=>JSON.stringify(stride(id,.23)))).size,5);
  for (const [id,speed,peak] of [['spring',8,13],['bounce',10,10]]) {
    assert.equal(stride(id,0).lift,0);
    assert.equal(stride(id,Math.PI/(2*speed)).lift,peak);
    assert.ok(stride(id,Math.PI/speed).lift<.001);
  }
  assert.ok(stride('wobble',.14).tilt > .2);
  assert.ok(stride('slide',.14).step < .11);
  assert.deepEqual(stride('unknown',1),stride('normal',1));
});

test('yüksek başlık ve kulaklar önizleme için yeterli pay bırakır', () => {
  const { headHeight } = art();
  const plain = {body:'red',ears:'none',hair:'none',accessory:'none'};
  const rabbit = {...plain,ears:'bunny'};
  const flame = {...plain,hair:'flame'};
  assert.ok(headHeight(flame)>headHeight(plain));
  assert.ok(headHeight(rabbit)>headHeight(plain));
  assert.ok(headHeight({...rabbit,accessory:'halo'})>headHeight(rabbit));
  assert.ok(headHeight({...flame,accessory:'wizard'})>headHeight(flame));
});

test('tasarruf modunda sade yürüyüş dik kalır, satın alınan yürüyüşler değişmez', () => {
  const { stride } = art();
  assert.ok(Math.abs(stride('normal',.15).tilt)>0);
  assert.equal(stride('normal',.15,true).tilt,0);
  assert.equal(stride('normal',.15,true).lift,stride('normal',.15).lift);
  for (const id of ['bounce','spring','wobble','slide']) assert.deepEqual(stride(id,.15,true),stride(id,.15));
});

test('maç içi çizim her karede degrade kurmaz ve tezgâhtakinden hafiftir', () => {
  let calls = 0, gradients = 0;
  const context = () => new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return () => {
        calls++;
        if (/Gradient$/.test(key)) gradients++;
        return { addColorStop() {}, setTransform() {}, data: new Uint8ClampedArray(4*64*64), width: 8 };
      };
    },
    set(target, key, value) { target[key] = value; return true; }
  });
  const shop = { pickColor: () => '#e63946' };
  const { paint } = art(false, () => { const g = context(); return { width: 64, height: 64, getContext: () => g }; }, shop);
  const g = context();
  const setup = { body:'red', eyes:'sleepy', ears:'round', mouth:'grin', motion:'normal', accessory:'halo', cheer:'none', hair:'flame', orbit:'none' };
  const count = opts => { calls = gradients = 0; paint(g, setup, 0, 0, 57, { frame:1, vx:200, time:.31, fx:true, ...opts }); return { calls, gradients }; };
  count({ lite:true }); count({});
  const match = count({ lite:true }), bench = count({});
  assert.equal(match.gradients, 0);
  assert.ok(match.calls < bench.calls, `${match.calls} < ${bench.calls}`);
});

test('maç içi oyuncu çizimi hafif kipi kullanır', () => {
  const game = readFileSync(join(__dirname, '../www/game.js'), 'utf8');
  assert.match(game, /const motion=\{[^}]*lite:true\}/);
});

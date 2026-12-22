const {test} = require('node:test');
const assert = require('node:assert/strict');
const toys = require('../www/party-toys.js');

function travel(b, dt) {
  const {dx,dy} = toys.step(b,dt);
  b.x += dx;
  b.y += dy;
  b.l -= dt;
}
function make(t, level=0) {
  return toys.launch({ t, x:0, y:0, vx:720, vy:0, l:1 },level);
}

test('a candy wheel turns once and comes back even if a frame straddles the turn', () => {
  for (const count of [30,61,117]) {
    for (const dir of [1,-1]) {
      const b = make('swirl',2);
      b.vx *= dir;
      b.vy = -80;
      for (let i=0;i<count;i++) travel(b,1/count);
      assert.ok(Math.hypot(b.x,b.y)<1e-8);
      assert.equal(Math.sign(b.vx),-dir);
    }
  }
  const normal=make('swirl'), raised=make('swirl',3);
  travel(normal,.5); travel(raised,.5);
  assert.ok(Math.abs(raised.x/normal.x-1.36)<1e-8);
});

test('each gum level adds one bounce, with lifetime and height limits', () => {
  for(let level=0;level<=3;level++){
    const b=make('gum',level);
    travel(b,.3);
    assert.ok(b.vy>0);
    for(let i=0;i<=level;i++){
      assert.equal(toys.bounce(b,310),true);
      assert.ok(b.y < 310 && b.vy < 0);
    }
    assert.equal(toys.bounce(b,310),false);
  }
  assert.equal(toys.bounce({...make('gum'),l:0},44),false);
  assert.equal(toys.bounce(make('band'),44),false);
});

test('a musical note follows a wave around the original aim line without accumulating drift', () => {
  const b=make('band',3);
  b.drift=65;
  const period=2*Math.PI/17;
  travel(b,period/4);
  assert.ok(b.y>65*period/4+18);
  travel(b,period*3/4);
  assert.ok(Math.abs(b.y-65*period)<1e-9);
  assert.ok(Math.abs(b.x-720*1.3*period)<1e-9);
});

test('the five original toy slots keep their ordinary movement', () => {
  for(const t of ['pistol','smg','shot','rocket','glove']){
    const b=make(t);
    assert.deepEqual(toys.step(b,.1),{dx:72,dy:0});
    assert.equal(toys.bounce(b,115),false);
  }
});

test('rose arrows follow a shallow arc, mirror both ways and gain range per flower', () => {
  for (const steps of [30,60,120]) for(const dir of [-1,1]) for(let level=0;level<=3;level++){
    const b=make('rose',level);
    b.vx *= dir;
    for(let i=0;i<steps;i++) {
      travel(b,1/steps);
      if (i+1 === steps/2) assert.ok(b.y < 0);
    }
    assert.ok(Math.abs(b.x - dir * 720 * (1+.1*level)) < 1e-7);
    assert.ok(Math.abs(b.y-33) < 1e-7);
    assert.equal(toys.bounce(b,210),false);
  }
});

test('the octopus arm flies straight and reaches 12% farther per level', () => {
  for(let level=0;level<=3;level++){
    const b=toys.launch({t:'octo',vx:-1000,vy:50,l:.42},level);
    assert.ok(Math.abs(b.vx+1000*(1+.12*level))<1e-9);
    const move=toys.step(b,.02);
    assert.ok(!move||Math.abs(move.dx-b.vx*.02)<1e-9&&Math.abs(move.dy-b.vy*.02)<1e-9);
  }
});

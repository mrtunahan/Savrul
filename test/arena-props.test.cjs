const {test} = require('node:test');
const assert = require('node:assert/strict');
const props = require('../www/arena-props.js');
const terrain = require('../www/arena-terrain.js');

function floor(x,y,w) { return {x, y, w, points:[[0,0],[w,0]]}; }

test('the fan moves an idle player in its visible direction at 30, 60 and 120 Hz', () => {
  const a={x:0,y:0};
  for (const dir of [-1,1]) {
    const distances=[30,60,120].map(rate=>{
      const p={x:dir*10, y:0, ground:true};
      for(let i=0;i<rate;i++)p.x+=props.wind(p,a,dir)/rate;
      return p.x*dir;
    });
    assert.ok(distances.every(x=>x>110 && x<130));
    assert.ok(Math.max(...distances)-Math.min(...distances)<1);
    for(const p of [{x:dir*300,y:0},{x:-dir,y:0},{x:dir,y:120},{x:dir,y:0,hang:true}])
      assert.equal(props.wind(p,a,dir),0);
  }
});

test('floor hazards check the real platform, contact bounds and cooldown', () => {
  const pl=floor(0,100,200),a={x:100,pl},p={ground:pl,x:129};
  for(const k of ['spikes','lava']){
    const t={k,w:60};
    assert.ok(props.contact(t,a,p));
    for(const patch of [{x:130},{ground:null},{ground:{...pl}},{inv:.1},{trapT:.01},{dead:true},{out:true}])
      assert.equal(props.contact(t,a,{...p,...patch}),false);
  }
});

test('moving wheels use match time on horizontal and vertical tracks', () => {
  for(const [mx,my] of [[310,0],[0,62]]){
    const t={k:'saw',x:640,y:330,sp:1.2,mx,my};
    const pos=props.sawPosition(t,Math.PI/2/t.sp);
    assert.deepEqual(pos,{x:640+mx,y:330+my});
    assert.ok(props.contact(t,pos,{x:pos.x,y:pos.y+24}));
    assert.ok(!props.contact(t,pos,{x:pos.x+38,y:pos.y+24}));
  }
});

test('support only benefits trailing players in eligible modes and caps at two', () => {
  const p={lives:3},leader={lives:4},all=[p,leader,{out:true,lives:6},{dummy:true,lives:99}];
  for(const mode of ['quick','custom','online']){
    assert.equal(props.helpLevel(p,all,mode),1);
    assert.equal(props.helpLevel(leader,all,mode),0);
    assert.equal(props.helpLevel(all[2],all,mode),0);
  }
  leader.lives=8;
  assert.equal(props.helpLevel(p,all,'quick'),2);
  for(const mode of ['train','camp','tut','demo'])assert.equal(props.helpLevel(p,all,mode),0);
});

test('support crates avoid landing over hazards or near a ledge, including higher platforms', () => {
  const p={x:150,y:450},lower=floor(0,450,310),higher=floor(90,300,120);
  const platforms=[lower,higher];
  const traps=[{k:'lava',pl:1,w:110,o:60},{k:'spikes',pl:0,w:46,o:60}];
  const x=props.supportX(p,platforms,traps,terrain,-80);
  assert.ok(x>210 && x<285);
  assert.equal(props.supportX(p,[floor(0,450,310)],[{k:'lava',pl:0,w:300,o:150}],terrain,0),null);
});

test('the hot spring warns before it erupts, repeats and stays quiet at the start', () => {
  const t={ph:0},J=props.JET;
  const calm=x=>!x.warn&&!x.on;
  assert.ok(calm(props.geyser(t,J.first-.1)));
  assert.ok(props.geyser(t,J.first+.1).warn);
  assert.ok(!props.geyser(t,J.first+.1).on);
  for(const n of [0,1,5])assert.ok(props.geyser(t,J.first+n*J.every+J.warn+.1).on);
  assert.ok(calm(props.geyser(t,J.first+J.warn+J.on+.1)));
  assert.ok(calm(props.geyser({ph:2.7},J.first+J.warn+.1)));
});

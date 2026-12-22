// Run from the repository root. All traffic stays inside the disposable browser context.
const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve('www');
const url = 'http://localhost:4105/';
async function check() {
  const safari = process.env.ENGINE === 'webkit';
  const browser = await (safari ? webkit : chromium).launch({
    executablePath: safari ? process.env.WK : process.env.CHROMIUM,
  });
  try {
    const page = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,locale:'tr',reducedMotion:'no-preference'});
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    await page.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.origin !== new URL(url).origin) return r.abort();
      const file = path.resolve(root, '.' + (u.pathname === '/' ? '/index.html' : u.pathname));
      if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.abort();
      return r.fulfill({path:file});
    });
    await page.addInitScript(() => {
      sessionStorage.setItem('savrul_intro','1');
      localStorage.setItem('savrul_lang','tr');
      localStorage.setItem('savrul_rank','{"off":true}');
      const d=new Date();
      const last=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
      localStorage.setItem('savrul-workshop-v1', JSON.stringify({coins:40,clay:0,owned:[],characters:[null,null],weapons:[{},{}],credited:{},login:{n:1,last}}));
    });
    const menus = async query => {
      await page.goto(url+query);
      await page.waitForSelector('#quick:enabled');
      await page.evaluate(() => document.fonts.ready);
      return page.locator('#menu button:visible').evaluateAll(btns=>btns.map(b=>b.id));
    };
    const baseline = await menus('?clay=0');
    assert.equal(await page.evaluate(()=>!!window.SavrulClay),false);
    assert.deepEqual(await menus(''),baseline);
    assert(baseline.includes('toAtelier'));
    const balance = await page.evaluate(async()=>{await SavrulClay.ready; return SavrulWorkshop.coins()});
    const tap = async selector => page.locator(selector).first().tap();
    await tap('#toAtelier');
    await tap('[data-atelier-tab="weapons"]');
    await tap('[data-choice="preview-parts"]');
    const capture = async name => {
      if (process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,name+'.jpg'),quality:92});
    };
    await capture('workshop');
    await tap('.at-train');
    await page.waitForFunction(()=>__savrul.state==='play');
    await page.keyboard.down('Space');
    await page.waitForTimeout(280);
    await page.keyboard.up('Space');
    await capture('match');
    const report = await page.evaluate(()=>{
      const game=__savrul, fx=SavrulClay, art=SavrulWorkshopArt, shop=SavrulWorkshop;
      const check=(ok,msg)=>{ if(!ok) throw Error(msg); };
      check(game.game.kind==='train','training');
      check(!fx.model({name:'octo',damage:3}) && game.WP.octo.pull===.5,'octo fallback');
      check(Object.values(fx.images).every(im=>im.naturalHeight>0),'decode');
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=384;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      const painted=()=>g.getImageData(0,0,384,384).data.some((v,i)=>i%4===3 && v>0);
      const wins=new Set(), models=new Set(), impacts=new Set();
      for(const body of fx.ids){
        const setup={...shop.standard,body};
        g.clearRect(0,0,384,384);
        for(let frame=0;frame<7;frame++) art.paint(g,setup,150,244,151,{frame,time:1.3,vx:220,vy:-375,damage:135});
        art.paint(g,setup,150,244,135,{win:true,time:.32,front:true});
        check(painted(),body);
        wins.add(JSON.stringify(fx.victory(body,1.08)));
      }
      const hit=fx.impact;
      fx.impact=(p,q,n,t)=>{ if(p?.i===0 && q.i===2) impacts.add(n); return hit(p,q,n,t); };
      for(const name of fx.arms) for(let level=0;level<=3;level++){
        const u={name,damage:level,perk:level,duration:name==='pistol'?0:level,time:1.3,fire:.4};
        const im=fx.model(u);
        check(im===fx.images[name+level],name+level);
        models.add(im.src);
        g.clearRect(0,0,384,384);
        art.drawWeapon(g,im,24,24,174,100,'original',u);
        art.drawWeapon3D(g,im,150,150,150,96,'original',u,.35,0);
        check(painted(),name);
        fx.trail(g,{x:105,y:100,t:name,vx:390,vy:0,lv:level},.3);
        SavrulGame.train({wp:name,weapon:u});
        const me=game.P[0], target=game.P[2];
        check(me.wp===name && fx.grade(me.loadout[name])===level,'loadout '+name);
        check(me.ammo===game.WP[name].ammo+shop.extraUses(name,me.loadout[name]),'capacity '+name);
        for(let j=0;j<220 && game.state==='count';j++) game.step(1/60);
        for(const [p,x] of [[me,435],[target,502],[game.P[1],714]]){
          Object.assign(p,{x,y:458,ground:null,dmg:0,dead:false,inv:0,out:false,vx:0,vy:0,stun:0,cd:0,sw:null,guard:0,dash:0,fh:0,chg:0});
        }
        for(let j=0;j<18;j++) game.step(1/60);
        me.face=1;
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));
        game.step(1/60); game.step(1/60);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}));
        for(let j=0;j<30;j++) game.step(1/60);
        check(target.dmg>0 && Number.isFinite(target.vx),'hit '+name+level);
      }
      fx.impact=hit;
      const a={x:100,y:120,i:0,face:1}, b={x:142,y:120,i:1};
      fx.clear();
      check(!hit(a,{...b,inv:1},'glove',1),'immune');
      check(!hit(a,{...b,x:410},'glove',1),'distance');
      check(hit(a,b,'glove',1),'close');
      check(!hit(b,a,'glove',1.2),'cooldown');
      const draw=g.drawImage;
      let pins=0;
      g.drawImage=function(im,...rest){if(im===fx.images.roller)pins++;draw.call(this,im,...rest)};
      fx.portals(g,1.3); fx.effects(g,1.3);
      check(pins===1,'rolling pin');
      fx.clear();
      SavrulGame.train({wp:'octo'});
      check(game.P[0].wp==='octo','octo equip');
      for(let i=0;i<210;i++) game.step(1/60);
      check(Object.values(shop.snapshot(0,true).loadout).every(u=>!fx.grade(u)),'saved levels');
      return {images:Object.keys(fx.images).length,wins:wins.size,models:models.size,hits:impacts.size,balance:shop.coins()};
    });
    await page.waitForTimeout(230);
    assert.deepEqual(report,{images:57,wins:20,models:36,hits:9,balance});
    assert.deepEqual(errors,[]);
    console.log(safari?'WebKit':'Chromium',report);
  } finally { await browser.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
(()=>{
const $=id=>document.getElementById(id),cv=$('c'),ctx=cv.getContext('2d');
const W=1280,H=720,G0=2300;
try{document.fonts&&document.fonts.load('800 20px "Baloo 2"').catch(()=>{});document.fonts&&document.fonts.load('ş 600 14px "Baloo 2"').catch(()=>{})}catch(e){}
const workshop=window.SavrulWorkshop,workshopArt=window.SavrulWorkshopArt,terrain=SavrulTerrain,kit=window.SavrulKit;kit.syncAnchors(workshopArt);
const HERO_IDS=kit.HERO_IDS,HERO_ROW=['cap','goggle','soldier','viking','astro'],FREE_HEROES=['cap','goggle','viking'],LVC=['','#f08a24','#e23b36','#f3c13a'];
const COL=['#e63946','#2563eb','#2a9d5c','#8b46d8','#f08a24'],NAMES=['Kırmızı','Mavi','Yeşil','Mor','Turuncu'],INK='#2a2118',CREAM='#fff6e2';
const WP={
 pistol:{n:'Hamur Blaster',rate:.32,spd:1000,kn:240,dm:6,ammo:Infinity,life:.9,rc:30},
 smg:{n:'Hamur Gatling',rate:.085,spd:1100,kn:115,dm:2.5,ammo:40,life:.8,spread:.07,rc:12},
 shot:{n:'Kalp Saçar',rate:.75,spd:1050,kn:170,dm:4,ammo:7,life:.24,pellets:5,spread:.11,rc:240},
 rocket:{n:'Roketatar',rate:1.1,spd:620,kn:0,dm:0,ammo:4,life:2.2,rocket:true,rc:200},
 glove:{n:'Yaylı Eldiven',rate:.55,melee:true,kn:820,dm:14,ammo:8,rc:0},
 cannon:{n:'Balon Topu',rate:.95,spd:720,kn:430,dm:9,ammo:5,life:2.4,grav:1100,bounce:2,rc:170},
 frost:{n:'Buz Atar',rate:.2,spd:950,kn:70,dm:2.5,ammo:20,life:.55,spread:.06,freeze:1.4,rc:8},
 mine:{n:'Yapışkan Bomba',rate:.7,spd:560,kn:0,dm:0,ammo:4,life:7,grav:1500,mine:true,rc:40}};
const DROPS=['smg','shot','rocket','glove','cannon','frost','mine'];
const DIFF=[{fire:1.4,aim:80,spd:.65,jump:.6},{fire:3,aim:55,spd:.85,jump:1},{fire:6,aim:38,spd:1,jump:1.6}];
const MAPS=[
 {n:'Kule',bg:'bg_sunset',pl:'wood',p:[[340,500,600],[190,370,220],[870,370,220],[500,260,280],[565,140,150]]},
 {n:'Göl',bg:'bg_lake',pl:'stone',p:[[110,470,330],[840,470,330],[490,400,300],[250,290,200],[830,290,200],[540,170,200]]},
 {n:'Bulutlar',bg:'bg_night',pl:'cloud',p:[[290,500,700],[130,360,190,110,0,.7],[960,360,190,-110,0,.7],[520,270,240,0,50,.9],[565,140,150]]},
 {n:'Çayır',bg:'bg_meadow',bx:[17,1263],pl:'clay',p:[[113,505,1050],[195,317,242],[839,317,244],[483,235,312]]},
 {n:'İstanbul · Boğaz',bg:'bg_istanbul',pl:'stone',p:[[205,525,870],[115,391,245],[920,391,245],[480,322,320],[548,207,184]]},
 {n:'Kapadokya',bg:'bg_cappadocia',pl:'wood',p:[[205,530,870],[240,386,205],[510,443,260],[830,386,205],[476,253,328],[555,151,170]]},
 {n:'Kyoto',bg:'bg_kyoto',pl:'wood',p:[[175,516,930],[175,348,205],[900,348,205],[465,401,350],[500,260,280]]},
 {n:'Paris · Seine',bg:'bg_paris',pl:'stone',p:[[222,511,836],[121,435,206],[953,435,206],[335,326,250],[698,326,250],[530,213,220]]},
 {n:'Venedik',bg:'bg_venice',pl:'wood',p:[[200,515,880],[155,380,238,55,7,.8],[885,380,238,-55,-7,.8],[527,304,226],[550,190,180]]},
 {n:'Rio de Janeiro',bg:'bg_rio',pl:'stone',p:[[175,530,930],[132,399,228],[470,451,340],[915,350,228],[431,278,205],[660,214,185]]},
 {n:'Kahire · Gize',bg:'bg_cairo',pl:'stone',p:[[220,544,840],[246,422,200],[835,422,200],[390,344,215],[675,344,215],[519,230,242]]},
 {n:'New York',bg:'bg_newyork',pl:'stone',p:[[203,520,874],[100,394,245],[930,394,245],[362,305,234,0,36,1],[684,283,234,0,-36,1],[550,164,180]]},
 {n:'İzlanda',bg:'bg_iceland',pl:'cloud',p:[[210,528,860],[143,383,224],[913,383,224],[483,440,314],[440,275,165,60,0,.7],[680,275,165,-60,0,.7],[560,153,160]]},
 {n:'Singapur · Marina Bay',bg:'bg_singapore',pl:'stone',p:[[184,520,912],[110,401,225],[943,401,225],[422,366,436],[420,231,205],[655,231,205]]},
 {n:'Hamur Vadisi',kit:1,bg:'kit_meadow',pl:'clay',p:[[150,520,430],[700,520,430],[480,385,320],[150,295,210],[920,295,210],[555,185,170]],
  tr:[{k:'spring',pl:0,o:40},{k:'spring',pl:1,o:390},{k:'spikes',pl:2,o:160,w:64},{k:'fan',pl:3,o:20,dir:1},{k:'fan',pl:4,o:190,dir:-1}],
  dc:[{pl:0,o:170,k:'bush'},{pl:0,o:300,k:'sign',s:.8},{pl:1,o:110,k:'barrel'},{pl:1,o:250,k:'flag'},{pl:5,o:85,k:'flag',c:'#3aa0f0'},{pl:3,o:150,k:'fence',s:.8}]},
 {n:'Gün Batımı Kalesi',kit:1,bg:'kit_castle',pl:'wood',p:[[180,530,920],[110,390,230],[940,390,230],[470,325,340],[545,185,190,0,40,.8]],
  tr:[{k:'saw',x:640,y:452,mx:250,my:0,sp:.9},{k:'spikes',pl:3,o:170,w:70},{k:'spring',pl:0,o:46},{k:'spring',pl:0,o:874},{k:'portal',a:[1,36],b:[2,194],c:'#ff7a3d'}],
  dc:[{pl:0,o:250,k:'crate'},{pl:0,o:690,k:'barrel'},{pl:1,o:150,k:'flag'},{pl:2,o:80,k:'flag'},{pl:3,o:60,k:'cone',s:.8},{pl:3,o:280,k:'cone',s:.8}]},
 {n:'Gece Kasabası',kit:1,bg:'kit_night',pl:'stone',p:[[110,520,390],[780,520,390],[520,430,240],[250,325,230],[800,325,230],[530,195,220]],
  tr:[{k:'portal',a:[0,30],b:[1,360],c:'#5ec8f2'},{k:'portal',a:[3,30],b:[4,200],c:'#a24ef0'},{k:'spikes',pl:2,o:120,w:56},{k:'spring',pl:0,o:360},{k:'spring',pl:1,o:30},{k:'fan',pl:5,o:30,dir:1}],
  dc:[{pl:0,o:150,k:'lamp'},{pl:1,o:240,k:'lamp'},{pl:3,o:120,k:'crate',s:.8},{pl:4,o:110,k:'barrel',s:.8},{pl:5,o:110,k:'sign',s:.7}]},
 {n:'Şeker Diyarı',kit:1,bg:'kit_candy',pl:'clay',p:[[180,525,920],[120,380,220],[940,380,220],[480,300,320,0,30,.7],[555,165,170]],
  tr:[{k:'lava',pl:0,o:460,w:150},{k:'spring',pl:0,o:110},{k:'spring',pl:0,o:810},{k:'saw',x:640,y:235,mx:0,my:45,sp:1.3},{k:'spikes',pl:1,o:150,w:50},{k:'spikes',pl:2,o:70,w:50}],
  dc:[{pl:0,o:250,k:'bush'},{pl:0,o:660,k:'stall',s:.8},{pl:1,o:60,k:'cone',s:.8},{pl:2,o:170,k:'cone',s:.8},{pl:4,o:85,k:'flag',c:'#ff5d8f'}]}];
const HATS=[{n:'party',t:'Parti şapkası',w:32,sink:7},{n:'chef',t:'Aşçı şapkası',w:38,sink:9},{n:'viking',t:'Viking miğferi',w:52,sink:17},{n:'bucket',t:'Balıkçı şapkası',w:50,sink:14},
 {n:'crown',t:'Taç',w:36,sink:7},{n:'propeller',t:'Pervaneli kep',w:48,sink:14},{n:'headphones',t:'Kulaklık',w:60,sink:29},{n:'band',t:'Ter bandı',w:52,sink:17}];
const FREE_HATS=[0,1,2];
const HEAD=[[42,-5],[38,-5],[38,-4],[21,-2],[17,0],[77,0],[19,0]],CCW=150,CCH=140,CS=.6;
const CAMP=[
 {n:'İlk adım',d:'Kolay bir bota karşı ısın.',bots:1,diff:0,map:3},
 {n:'Sadece roket',d:'Herkesin elinde sınırsız roket var.',bots:1,diff:1,map:0,wp:'rocket',reward:'kedi'},
 {n:'Çok hızlı',d:'Oyun yüzde 40 daha hızlı akıyor.',bots:1,diff:1,map:1,speed:1.4},
 {n:'Ay yürüyüşü',d:'Yerçekimi yarıya indi, iki bot var.',bots:2,diff:0,map:2,grav:.55,reward:'soldier'},
 {n:'Eldiven düellosu',d:'Sadece yaylı eldiven.',bots:1,diff:1,map:1,wp:'glove'},
 {n:'Hamur Vadisi',d:'Yaylarla zıpla, dikenlerden ve rüzgârdan kaç.',bots:2,diff:0,map:14},
 {n:'Tek can',d:'Herkesin tek canı var.',bots:2,diff:1,map:0,lives:1,reward:'ninja'},
 {n:'Kalabalık',d:'Üç bota karşı tek başına.',bots:3,diff:0,map:3},
 {n:'Balon savaşı',d:'Herkeste Balon Topu. Seken toplara dikkat!',bots:2,diff:1,map:17,wp:'cannon'},
 {n:'Ağır vuruş',d:'Her vuruş 1,6 kat uzağa savurur.',bots:2,diff:1,map:2,knock:1.6,reward:'robot'},
 {n:'Gatling fırtınası',d:'Herkeste sınırsız Hamur Gatling.',bots:2,diff:2,map:1,wp:'smg'},
 {n:'Buz gecesi',d:'Gece kasabasında herkes Buz Atar taşıyor; portalları kullan.',bots:2,diff:1,map:16,wp:'frost'},
 {n:'Tuzak kalesi',d:'Testere, diken ve portallar. Üç bota karşı.',bots:3,diff:1,map:15},
 {n:'Final',d:'Üç zor bot. Son kalan sen ol.',bots:3,diff:2,map:2,reward:'astro'}];
const SPOTS=[[.0828,.8734],[.2098,.7445],[.3345,.8734],[.4394,.7096],[.3042,.5415],[.4685,.4476],[.6037,.5218],[.6818,.3144],[.7821,.4934],[.8788,.2205]];
const DAILY=[{k:'ko_rocket',t:'Roketle 3 rakip düşür',n:3,c:15},{k:'ko_glove',t:'Yaylı eldivenle 2 rakip düşür',n:2,c:15},{k:'ko_smg',t:'Hamur Gatling ile 3 rakip düşür',n:3,c:12},
 {k:'win',t:'Bilgisayara karşı 2 maç kazan',n:2,c:15},{k:'flawless',t:'Bir maçı hiç düşmeden kazan',n:1,c:20},{k:'ko',t:'Toplam 8 rakip düşür',n:8,c:10},{k:'crate',t:'5 sandık topla',n:5,c:10},
 {k:'ko_shot',t:'Kalp Saçar ile 3 rakip düşür',n:3,c:12},{k:'ko_pistol',t:'Hamur Blaster ile 4 rakip düşür',n:4,c:10},{k:'ko_air',t:'Havadayken 2 rakip düşür',n:2,c:15},
 {k:'dj',t:'15 kez çift zıpla',n:15,c:8},{k:'dmg150',t:'Bir rakibi %150 hasara ulaştır',n:1,c:12},{k:'play',t:'3 maç oyna',n:3,c:8},
 {k:'win_hard',t:'Zor botlara karşı bir maç kazan',n:1,c:25},{k:'camp',t:'Hikâye modunda bir bölüm kazan',n:1,c:15},{k:'multi',t:'Tek maçta 3 rakip düşür',n:1,c:15},
 {k:'win_timed',t:'Süreli bir maç kazan',n:1,c:12},{k:'online',t:'Çevrimiçi bir maç oyna',n:1,c:20},
 {k:'ko_cannon',t:'Balon Topu ile 2 rakip düşür',n:2,c:15},{k:'ko_mine',t:'Yapışkan Bomba ile 1 rakip düşür',n:1,c:15},{k:'spring',t:'Yaylarla 6 kez fırla',n:6,c:8},{k:'portal',t:'Portaldan 4 kez geç',n:4,c:8},{k:'balloon',t:'Kurtarma balonuyla 2 kez kurtul',n:2,c:12}];
const DAILY_N=3,DAILY_BONUS=15;
const TUT=['Kolu sürükleyerek yürü','Sarı tuşla zıpla','Havadayken tekrar bas: çift zıplama','Kırmızı tuşla 3 kez ateş et','Kukla Mavi\'yi platformdan düşür'];

/* ---------- storage ---------- */
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const cfg=Object.assign({mode:'ai',bots:1,diff:1,map:-1,hat0:0,hat1:1,hero0:'cap',hero1:'goggle',lives:5,time:0,aim:1,btn:1,hand:0,vib:1,zoom:1,saver:0,music:1,sfx:1,lay:null},store.get('savrul-cfg',{}));
const prog=Object.assign({camp:0,tut:false,daily:null,streak:{last:'',n:0}},store.get('savrul-prog',{}));
const saveCfg=()=>store.set('savrul-cfg',cfg),saveProg=()=>store.set('savrul-prog',prog);
const dkey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),today=()=>dkey(new Date()),yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return dkey(d)};
const unlocked=()=>{const s=new Set(FREE_HEROES);s.add('atelier');CAMP.forEach((l,i)=>{if(l.reward!=null&&prog.camp>i)s.add(l.reward)});return s};
const heroOk=(h,un)=>h==='atelier'||(HERO_IDS.includes(h)&&(un||unlocked()).has(h));
function ensureDaily(){const t=today();if(!prog.daily||prog.daily.date!==t||!Array.isArray(prog.daily.list)){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;
  const list=[],used=new Set();while(list.length<DAILY_N){h=(h*1103515245+12345)>>>0;const id=(h>>>8)%DAILY.length;if(used.has(id))continue;used.add(id);list.push({id,p:0,done:false})}
  prog.daily={date:t,list};saveProg()}}
let dailyJustDone=[];
function matchCoins(me,won,campFirst){if(!me||!me.human||tut||two())return null;const items=[];
 if(won)items.push(['Galibiyet',game.kind!=='online'&&game.diff===2?15:10]);const ko=Math.min(5,me.ko|0);if(ko)items.push([ko+' KO',ko*2]);
 if(game.kind==='camp'&&won)items.push([campFirst?'Yeni bölüm':'Bölüm tekrarı',campFirst?25:5]);
 const sum=items.reduce((a,b)=>a+b[1],0);if(!sum)return null;const got=coinCredit('match:'+Date.now().toString(36)+':'+Math.random().toString(36).slice(2,8),sum);return got?{sum:got,items}:null}
function showCoins(r){const e=$('eC');e.textContent='';e.hidden=!r;if(!r)return;const i=document.createElement('i');i.className='hc';const b=document.createElement('b');b.textContent='+'+r.sum+' Hamur Coin';
 const sm=document.createElement('small');sm.textContent=r.items.map(x=>x[0]+' +'+x[1]).join(' · ');e.append(i,b,sm)}
function coinCredit(id,amount){try{const r=workshop.credit([{id,amount}]);return r&&r.amount||0}catch(e){return 0}}
function daily(k,n){ensureDaily();const d=prog.daily;let ch=false;
 for(const it of d.list){const m=DAILY[it.id];if(it.done||m.k!==k)continue;it.p=Math.min(m.n,it.p+n);ch=true;
  if(it.p>=m.n){it.done=true;const got=coinCredit('daily:'+d.date+':'+m.k,m.c);dailyJustDone.push(m.t+(got?' (+'+got+' Hamur Coin)':''));const s=prog.streak;s.n=s.last===yesterday()?s.n+1:s.last===today()?s.n:1;s.last=today();
   if(d.list.every(x=>x.done)){const b=coinCredit('daily:'+d.date+':all',DAILY_BONUS);if(b)dailyJustDone.push('Tüm günlük görevler (+'+b+' Hamur Coin bonus)')}}}
 if(ch)saveProg()}
if(!unlocked().has(cfg.hat0))cfg.hat0=0;if(!unlocked().has(cfg.hat1))cfg.hat1=1;

/* ---------- assets ---------- */
const IMG={};let loaded=0;
const FILES=[...MAPS.filter(level=>!level.kit).map(level=>level.bg),...['sandstone','ice','soil','wood','limestone','roof'].map(n=>'terrain_'+n),'chars','crate','heart','heart_e','btn_jump','btn_fire','b_ball','b_bubble','b_confetti','b_rocket','b_boom','lock',
 ...Object.keys(WP).map(w=>'w_'+w),...HATS.map(h=>'hat_'+h.n),...['l','m','r'].map(k=>`p_cloud_${k}`),
 ...[0,1,2,3].flatMap(i=>[0,1,2].map(k=>`face_${i}_${k}`)),'podium',...['ko','safe','light','dizzy'].map(m=>'med_'+m),
 ...['wood','stone','cloud'].flatMap(t=>[`fg_${t}_l`,`fg_${t}_r`,...[0,1,2,3,4,5].map(k=>`deco_${t}_${k}`)])];
const ok=n=>{const i=IMG[n];return!!(i&&i.complete&&i.naturalWidth>0)};
const BGT={wood:'#3a143a2a',stone:'#08203c26',cloud:'#0c063016',clay:'#00000000'};
FILES.forEach(f=>{const i=new Image();i.onload=i.onerror=()=>{loaded++;paintQuick()};i.src=kit.url(f);IMG[f]=i});

/* ---------- screen ---------- */
let cw,ch,dpr,as0,as,ax,ay;const SA={t:0,r:0,b:0,l:0},cam={x:W/2,y:H/2,z:1};
const saEl=document.createElement('div');saEl.style.cssText='position:fixed;inset:0;pointer-events:none;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.append(saEl);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
function resize(){dpr=cfg.saver?1:Math.min(2,devicePixelRatio||1);cw=innerWidth;ch=innerHeight;cv.width=cw*dpr;cv.height=ch*dpr;as0=Math.min(cw/W,ch/H);
 const s=getComputedStyle(saEl);SA.t=parseFloat(s.paddingTop)||0;SA.r=parseFloat(s.paddingRight)||0;SA.b=parseFloat(s.paddingBottom)||0;SA.l=parseFloat(s.paddingLeft)||0;applyCam()}
function applyCam(){let mp=null;try{mp=map}catch(e){}if(mp&&mp.bx){const map=mp;const bw=map.bx[1]-map.bx[0],zm=cw/(as0*bw);if(cam.z<zm)cam.z=zm;const hv=cw/(as0*cam.z)/2;cam.x=clamp(cam.x,map.bx[0]+hv,map.bx[1]-hv)}as=as0*cam.z;ax=cw/2-cam.x*as;ay=ch/2-cam.y*as}
addEventListener('resize',resize);resize();
const BR=()=>clamp(Math.min(cw,ch)*.1,30,46)*[.82,1,1.2][cfg.btn];

/* ---------- sound ---------- */
let ac=null,mus=null;
function audio(){if(!ac&&window.AudioContext)ac=new AudioContext();try{ac&&ac.state!=='running'&&ac.resume()}catch(e){}if(cfg.music)musicStart()}
function snd(f1,f2,d,type,vol,preview=false){if(!ac||(!preview&&(!cfg.sfx||demo)))return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}}
function cheer(id,preview=false){
 const words={yay:'Yaşa!',wow:'Vay!',ta:'Ta da!',slide:'Kaydım!'};
 if(!words[id]||(!preview&&!cfg.sfx))return;
 if(preview)audio();
 const tones={yay:[420,800],wow:[380,650],ta:[620,900],slide:[500,260]};
 const fallback=()=>snd(...tones[id],.34,'triangle',.13,preview);
 const speech=window.speechSynthesis;
 if(!speech||!window.SpeechSynthesisUtterance){fallback();return}
 const voice=speech.getVoices().find(candidate=>candidate.lang.toLowerCase().startsWith('tr'));
 if(!voice){fallback();return}
 const utterance=new SpeechSynthesisUtterance(words[id]);utterance.lang='tr-TR';utterance.voice=voice;
 utterance.rate=1.05;utterance.onerror=fallback;speech.speak(utterance);
}
const sfx={shoot:()=>snd(700,240,.07,'square',.04),hit:()=>snd(260,90,.15,'sawtooth',.08),boom:()=>snd(140,35,.5,'sawtooth',.16),jump:()=>snd(300,620,.1,'sine',.05),
 ko:()=>snd(900,60,.7,'triangle',.15),pick:()=>snd(600,1400,.18,'sine',.1),beep:()=>snd(520,520,.12,'sine',.08),go:()=>snd(880,880,.25,'sine',.1),punch:()=>snd(180,60,.12,'square',.1),step:()=>snd(660,1320,.22,'triangle',.1)};
const mtof=m=>440*Math.pow(2,(m-69)/12),CHORDS=[[48,[0,4,7,12]],[45,[0,3,7,12]],[41,[0,4,7,12]],[43,[0,4,7,11]]];
function musicStart(){if(!ac||mus||!cfg.music)return;const g=ac.createGain();g.gain.value=.05;g.connect(ac.destination);mus={g,next:ac.currentTime+.1,step:0}}
function musicStop(){if(mus){try{mus.g.disconnect()}catch(e){}mus=null}}
function note(m,t,d,type,v){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=mtof(m);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(mus.g);o.start(t);o.stop(t+d)}
function musicTick(){if(!mus||!ac)return;const e=60/132/2;
 while(mus.next<ac.currentTime+.3){const s=mus.step%32,[root,tones]=CHORDS[s/8|0],b=s%8;
  try{if([0,3,4,6].includes(b))note(root-12+(b===4?12:0),mus.next,e*.9,'triangle',.9);
   if(b%2===0)note(root+12+tones[(b/2)%4],mus.next,e*.8,'square',.18);if(b===7&&s===31)note(root+24,mus.next,e,'sine',.25)}catch(x){}
  mus.next+=e;mus.step++}}
const CAP=window.Capacitor&&window.Capacitor.Plugins||null;
function buzz(ms){if(!cfg.vib||demo)return;
 if(CAP&&CAP.Haptics){try{CAP.Haptics.impact({style:cfg.vib===2?'HEAVY':'LIGHT'}).catch(()=>{})}catch(e){}return}
 const k=cfg.vib===1?.5:1,v=Array.isArray(ms)?ms.map(x=>Math.round(x*k)):Math.round(ms*k);try{navigator.vibrate&&navigator.vibrate(v)}catch(e){}}
if(CAP){try{CAP.ScreenOrientation&&CAP.ScreenOrientation.lock({orientation:'landscape'}).catch(()=>{});CAP.StatusBar&&CAP.StatusBar.hide().catch(()=>{})}catch(e){}$('fs').hidden=true}

/* ---------- game state ---------- */
let bulletId=0,state='intro',saved=null,stT=0,T=0,map=MAPS[0],plats=[],P=[],bullets=[],parts=[],texts=[],crates=[],feed=[],booms=[],crateT=6,shake=0;
let traps=[],balloons=[],balloonT=8,rings=[],stars=[],amb=[],flashA=0,hitstop=0,demo=false,introT=0,irisT=0;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FX=()=>!cfg.saver&&!RM;
let PC=COL.slice(),ON=null;const pname=p=>p.nm||(p.hero&&kit.HEROES[p.hero]?kit.HEROES[p.hero].n:'')||NAMES[p.i]||'Oyuncu',meI=()=>ON&&game.kind==='online'?ON.me:0;
let game={kind:'quick',lvl:0},G=G0,rec=[],rp=null,lastKO=null,tut=null;
const two=()=>game.kind!=='camp'&&game.kind!=='tut'&&game.kind!=='demo'&&game.kind!=='online'&&cfg.mode==='2p';
function buildMap(i){map=MAPS[i];plats=map.p.map(([x,y,w,mx=0,my=0,sp=0],index)=>
 terrain.prepare({x0:x,y0:y,x,y,w,mx,my,sp,dx:0,dy:0,deco:[]},map.bg,index));
 let sd=i*977+13;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const props={bg_sunset:'wood',bg_lake:'stone',bg_night:'cloud',bg_meadow:'wood',bg_rio:'wood'};
 const theme=props[map.bg];
 traps=(map.tr||[]).map(t=>Object.assign({},t,{sq:0,cd:0}));balloons=[];balloonT=6;
 for(const d of map.dc||[])if(plats[d.pl])plats[d.pl].deco.push({kit:d.k,o:d.o,s:d.s||1,c:d.c,f:1,ph:d.o*.1});
 if(theme)plats.forEach(pl=>{
  const n=pl.w>420?2:1;
  for(let k=0;k<n;k++){
   if(r()<.36)continue;
   const seg=(pl.w-60)/n;
   pl.deco.push({theme,o:30+seg*k+r()*seg*.75,k:r()*6|0,f:r()<.5?-1:1,ph:r()*6});
  }
 });
 initAmb()}
function initAmb(){
 amb=[];
 const mood=terrain.effect(plats[0]), count=cfg.saver?5:12;
 const bank=['drop','leaf','crumb','shard'].includes(mood.shape);
 for(let j=0;j<count;j++){
  amb.push({x:rnd(-160,W+160),y:rnd(bank?H*.45:0,H*.95),vx:rnd(9,24),vy:bank?rnd(-9,0):rnd(-3,7),
   r:rnd(1.6,3.1),ph:rnd(0,6.3),sp:rnd(.8,2.5),c:mood.color,shape:mood.shape});
 }
}
function updAmb(dt){for(const a of amb){if(a.vx===undefined)continue;a.x+=(a.vx+Math.sin(T*a.sp+a.ph)*14)*dt;a.y+=a.vy*dt;
  if(a.x>W+220)a.x=-200;if(a.x<-220)a.x=W+200;if(a.y<-80)a.y=H+40;if(a.y>H+60)a.y=-60}
 if(map.bg==='bg_night'&&FX()&&Math.random()<dt*.25)stars.push({shoot:true,x:rnd(0,W),y:rnd(-120,140),vx:rnd(-700,-500),vy:rnd(220,320),l:.8})}
function mkP(i,x,o){return Object.assign({i,human:false,dummy:false,x,y:300,vx:0,vy:0,face:x<W/2?1:-1,ground:null,lastSurface:null,stepFx:0,tilt:0,jumps:1,drop:0,stun:0,inv:0,jb:0,coy:0,
  dmg:0,lives:3,wp:'pistol',ammo:Infinity,weaponTime:Infinity,appearance:null,loadout:null,cd:0,walk:0,dead:false,out:false,rT:0,lastBy:-1,lastT:0,lastWp:'',ko:0,falls:0,punch:0,dj:0,ai:{jt:0},hat:-1,sq:0,hT:0,sp:0,kT:0},o)}
function resetFx(){balloons=[];balloonT=6;bullets=[];parts=[];texts=[];crates=[];feed=[];booms=[];rec=[];rings=[];stars=[];rp=null;lastKO=null;crateT=6;T=0;shake=0;flashA=0;hitstop=0}
function startDemo(){demo=true;PC=COL.slice();tut=null;game={kind:'demo',lvl:0,speed:1,knock:1,wp:'pistol',inf:false,noCrate:false,diff:1,time:0,clock:0,timeout:false};G=G0;
 buildMap(3);const sx=[W/2-240,W/2+240,W/2-80,W/2+80];
 const dh=HERO_IDS.slice().sort(()=>Math.random()-.5);P=sx.map((x,i)=>mkP(i,x,{lives:99,dmg:rnd(0,60),hero:dh[i]}));resetFx();crateT=1.5;
 cam.x=W/2;cam.y=H/2;cam.z=1;applyCam()}
function startGame(kind,lvl){audio();demo=false;PC=COL.slice();$('intro').hidden=true;$('cf').textContent='';
 const L=kind==='camp'?CAMP[lvl]:{},isTut=kind==='tut',tp=kind!=='camp'&&!isTut&&cfg.mode==='2p';
 game={kind,lvl:lvl||0,speed:L.speed||1,knock:L.knock||1,wp:L.wp||'pistol',inf:!!L.wp,noCrate:!!L.wp||isTut,diff:kind==='camp'?L.diff:cfg.diff,
  time:kind==='quick'||kind==='custom'?cfg.time:0,clock:0,timeout:false,
  upgrades:!tp&&(kind==='quick'||kind==='custom')};
 G=G0*(L.grav||1);
 const mi=kind==='camp'?L.map:isTut?0:cfg.map;
 buildMap(MAPS[mi]?mi:Math.floor(Math.random()*MAPS.length));
 const lives=kind==='camp'?(L.lives||3):isTut?99:cfg.lives,n=isTut?2:tp?2:1+(kind==='camp'?L.bots:cfg.bots);
 const sx=n===2?[W/2-220,W/2+220]:[W/2-240,W/2+240,W/2-80,W/2+80],un=unlocked();
 const h0=heroOk(cfg.hero0,un)?cfg.hero0:'cap',h1=heroOk(cfg.hero1,un)?cfg.hero1:'goggle',pool=HERO_IDS.filter(h=>h!==h0&&h!==h1).sort(()=>Math.random()-.5);
 P=Array.from({length:n},(_,i)=>{const me=i===0||(tp&&i===1),hero=i===0?h0:tp&&i===1?h1:isTut?'goggle':pool[i%pool.length],snap=me?workshop.snapshot(i,game.upgrades):{};
  if(hero!=='atelier'&&snap.appearance)snap.appearance=null;
  return mkP(i,sx[i],{human:me,...snap,hero,dummy:isTut&&i===1,dmg:isTut&&i===1?70:0,lives,wp:game.wp,hat:-1})});
 resetFx();dailyJustDone=[];irisT=RM?0:.7;
 tut=isTut?{step:0,moved:0,shots:0,done:0}:null;
 cam.x=W/2;cam.y=H/2;cam.z=1;applyCam();
 state='count';stT=3;sfx.beep();clearInput();
 hideAll();$('pz').hidden=false;document.body.classList.add('playing')}

/* ---------- input ---------- */
const inp=[0,1].map(()=>({mx:0,down:false,fire:false,jump:false,jp:false})),touches=new Map(),keys={};
function clearInput(){touches.clear();for(const code of Object.keys(keys))delete keys[code];for(const k of inp){k.mx=0;k.down=k.fire=k.jump=k.jp=false}}
function layout(){const r=BR(),b=ch-SA.b,L0=SA.l,R0=cw-SA.r;
 if(state!=='layout'&&two())return[
  {zone:[0,cw*.22],jump:{x:cw*.29,y:b-r-14},fire:{x:cw*.4,y:b-r*1.5-14},r},
  {zone:[cw*.78,cw],jump:{x:cw*.71,y:b-r-14},fire:{x:cw*.6,y:b-r*1.5-14},r}];
 if(cfg.lay){const j={x:cfg.lay.jump[0]*cw,y:cfg.lay.jump[1]*ch},f={x:cfg.lay.fire[0]*cw,y:cfg.lay.fire[1]*ch};
  return[{zone:(j.x+f.x)/2>cw/2?[0,cw*.5]:[cw*.5,cw],jump:j,fire:f,r}]}
 const jx=R0-r*3.6-16,fx=R0-r-18;
 if(cfg.hand)return[{zone:[cw*.5,cw],jump:{x:cw-jx,y:b-r-14},fire:{x:cw-fx,y:b-r*1.9-14},r}];
 return[{zone:[0,cw*.5],jump:{x:jx,y:b-r-14},fire:{x:fx,y:b-r*1.9-14},r}]}
let drag=null;
cv.addEventListener('pointerdown',e=>{e.preventDefault();const x=e.clientX,y=e.clientY;
 if(state==='replay'){matchEnd();return}
 if(state==='layout'){const c=layout()[0];for(const k of['jump','fire'])if(Math.hypot(x-c[k].x,y-c[k].y)<c.r*1.6){drag={id:e.pointerId,k};break}return}
 if(!['play','count','ending'].includes(state))return;audio();
 const L=layout();
 for(let i=0;i<L.length;i++)for(const k of['jump','fire']){const b=L[i][k],r=k==='fire'?L[i].r*1.15:L[i].r;
  if(Math.hypot(x-b.x,y-b.y)<r*1.3){touches.set(e.pointerId,{p:i,kind:k,oy:y,up:false});if(k==='jump')inp[i].jp=true;sync();return}}
 for(let i=0;i<L.length;i++)if(x>=L[i].zone[0]&&x<=L[i].zone[1]&&y>ch*.3){
  for(const t of touches.values())if(t.p===i&&t.kind==='stick')return;
  touches.set(e.pointerId,{p:i,kind:'stick',ox:x,oy:y,x,y,up:false});sync();return}});
addEventListener('pointermove',e=>{
 if(drag&&drag.id===e.pointerId){const c=layout()[0],o={jump:[c.jump.x/cw,c.jump.y/ch],fire:[c.fire.x/cw,c.fire.y/ch]};o[drag.k]=[clamp(e.clientX/cw,.05,.95),clamp(e.clientY/ch,.2,.95)];cfg.lay=o;return}
 const t=touches.get(e.pointerId);if(!t)return;const R=layout()[0].r*1.3;
 if(t.kind==='fire'){if(t.oy-e.clientY>R*.7&&!t.up){t.up=true;inp[t.p].jp=true}return}
 if(t.kind!=='stick')return;t.x=e.clientX;t.y=e.clientY;
 let dx=t.x-t.ox,dy=t.y-t.oy,m=Math.hypot(dx,dy);if(m>R){t.ox=t.x-dx/m*R;t.oy=t.y-dy/m*R}
 if((t.y-t.oy)/R<-.65&&!t.up){t.up=true;inp[t.p].jp=true}else if((t.y-t.oy)/R>-.3)t.up=false;sync()});
const up=e=>{if(drag&&drag.id===e.pointerId){drag=null;saveCfg()}if(touches.delete(e.pointerId))sync()};addEventListener('pointerup',up);addEventListener('pointercancel',up);
function sync(){const R=BR()*1.3;for(const k of inp){k.mx=0;k.down=k.fire=k.jump=false}
 for(const t of touches.values()){const k=inp[t.p];if(t.kind==='fire')k.fire=true;else if(t.kind==='jump')k.jump=true;
  else{const dx=(t.x-t.ox)/R,dy=(t.y-t.oy)/R;k.mx=Math.abs(dx)<.2?0:clamp(dx,-1,1);k.down=dy>.6}}}
addEventListener('keydown',e=>{if(!keys[e.code]){const j=e.code==='KeyW'?0:e.code==='ArrowUp'?(two()?1:0):-1;if(j>=0)inp[j].jp=true}keys[e.code]=true;
 if(state==='intro'&&/Space|Enter/.test(e.code)){enterMenu();e.preventDefault()}
 if(state!=='menu'&&/Arrow|Space|Enter/.test(e.code)&&document.activeElement===document.body)e.preventDefault();if(e.code==='Escape')pause()});
addEventListener('keyup',e=>{keys[e.code]=false});
function humanInput(i){const k=inp[i],tp=two(),s0=i===0;
 const a=s0?(keys.KeyA||(!tp&&keys.ArrowLeft)):keys.ArrowLeft,d=s0?(keys.KeyD||(!tp&&keys.ArrowRight)):keys.ArrowRight;
 const dn=s0?(keys.KeyS||(!tp&&keys.ArrowDown)):keys.ArrowDown,f=s0?(keys.Space||keys.KeyF||(!tp&&keys.Enter)):keys.Enter;
 const o={mx:clamp(k.mx+(d?1:0)-(a?1:0),-1,1),down:k.down||!!dn,fire:k.fire||!!f,jump:k.jp};k.jp=false;return o}

/* ---------- physics helpers ---------- */
const support=(x,y)=>plats.some(pl=>terrain.contains(pl,x,-4)&&terrain.height(pl,x)>=y-6);
function surfaceBurst(platform,x,y,strength){
 const mood=terrain.effect(platform||plats[0]);
 const count=cfg.saver?1:Math.min(8,Math.ceil(strength/85)+1);
 for(let i=0;i<count;i++)parts.push({
  x:x+rnd(-7,7),y:y-3,vx:rnd(-120,120),vy:rnd(-55,-18)-strength*.09,
  l:rnd(.24,.42),r:rnd(2.1,4.6),c:mood.color,shape:mood.shape
 });
}
function burst(x,y,c,n,sp,sz){if(cfg.saver)n=Math.ceil(n/3);for(let k=0;k<n;k++){const a=Math.random()*6.283,s=sp*(.3+Math.random());parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.4+Math.random()*.5,c,r:(sz||4)*(.6+Math.random())})}}
const pop=(x,y,txt,c)=>texts.push({x,y,txt,c,l:.9});
const ring=(x,y,max,c,l,w)=>{if(FX())rings.push({x,y,max,c,l:l||.35,L:l||.35,w:w||6})};
function sparks(x,y,dx,n,c,sp){if(!FX())n=Math.ceil(n/3);for(let k=0;k<n;k++){const a=Math.atan2(-.2,dx)+rnd(-.9,.9),s=(sp||600)*rnd(.4,1);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:rnd(.15,.3),c,r:3,ln:true})}}
const flash=v=>{if(FX())flashA=Math.max(flashA,demo?v*.3:v)},stop=v=>{if(!RM)hitstop=Math.max(hitstop,v)};
const shk=v=>{if(!cfg.saver)shake=Math.max(shake,v)};
function hit(q,dx,dy,kn,dm,by,wp){if(q.inv>0||q.dead)return;kn*=game.knock;if(wp==='frost'){q.frz=WP.frost.freeze;if(FX())burst(q.x,q.y-26,'#bff2ff',6,180,4)}
 q.dmg+=dm;if(q.dmg>=150&&q.dmg-dm<150&&P[by]&&P[by].human&&!P[by].remote&&!tut&&!demo)daily('dmg150',1);const m=1+q.dmg/90;q.vx=dx*kn*m;q.vy=Math.min(q.vy,dy*kn*m-140);q.ground=null;q.stun=Math.min(.7,.1+kn*m/2400);
 q.lastBy=by;q.lastT=4;q.lastWp=wp;q.hT=.35;q.sq=-.18;fxHit(q.x,q.y,q.i,dx,kn*m,dm,q.human&&!q.remote);EV('h',q.i,q.x|0,q.y|0,dx>0?1:-1,kn*m|0,Math.round(dm*10)/10)}
function fxHit(x,y,qi,dx,km,dm,mine){shk(Math.min(16,2+km/180));burst(x,y-24,'#fff6e2',8,220,4);sparks(x,y-26,dx,8,'#fff3c4',520);
 if(km>520){stop(Math.min(.09,km/9000));ring(x,y-26,40+km/14,'#fff',.3,7)}{const ex=texts.find(t=>t.pi===qi&&t.l>.35);if(ex){ex.v+=dm;ex.txt='+'+Math.round(ex.v)+'%';ex.l=.9;ex.x=x;ex.y=y-60}else texts.push({x,y:y-60,txt:'+'+Math.round(dm)+'%',c:PC[qi],l:.9,pi:qi,v:dm})}sfx.hit();if(mine)buzz(25)}
function fxBoom(x,y){booms.push({x,y,l:.45});ring(x,y,170,'#ffd166',.45,10);ring(x,y,110,'#fff',.25,6);flash(.25);stop(.05);burst(x,y,'#f3c13a',26,420,7);burst(x,y,'#e63946',14,300,6);shk(18);sfx.boom();buzz(50)}
function explode(x,y,o,damageScale,wp){fxBoom(x,y);EV('x',x|0,y|0);
 for(const q of P){if(q.dead)continue;const ex=q.x-x,ey=q.y-24-y,d=Math.hypot(ex,ey);if(d<140){const f=1-d/140*.5,l=d||1;hit(q,ex/l,ey/l-.4,680*f,18*f*damageScale,o,wp||'rocket')}}}
function autoAim(p){let best=null,bd=900;for(const q of P){if(q===p||q.dead)continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(Math.abs(dy)<260&&d<bd){bd=d;best=q}}
 if(!best)return 0;p.face=Math.sign(best.x-p.x)||p.face;return clamp(Math.atan2(best.y-p.y,Math.abs(best.x-p.x)),-.45,.45)}
function shoot(p){const w=WP[p.wp];p.cd=w.rate;const ang=p.human&&(p.remote?p.aimOn:cfg.aim)?autoAim(p):0;if(tut&&p.human)tut.shots++;
 const damageScale=workshop.multiplier(p.loadout?.[p.wp]),lvl=p.loadout?.[p.wp]?.damage||0;
 if(w.melee){p.punch=.16;fxPunch(p.x,p.y,p.face);EV('m',p.x|0,p.y|0,p.face);
  for(const q of P)if(q!==p&&!q.dead&&Math.abs(q.y-p.y)<54&&(q.x-p.x)*p.face>-6&&Math.abs(q.x-p.x)<84)hit(q,p.face,-.45,w.kn,w.dm*damageScale,p.i,p.wp)}
 else{const n=w.pellets||1;for(let k=0;k<n;k++){const a=ang+(n>1?(k-(n-1)/2)*w.spread:0)+(Math.random()-.5)*(w.spread||.02);
  bullets.push({id:++bulletId,x:p.x+p.face*30,y:p.y-24,vx:Math.cos(a)*w.spd*p.face,vy:Math.sin(a)*w.spd-(w.grav?260:0),o:p.i,kn:w.kn,dm:w.dm*damageScale,damageScale,l:w.life,rocket:!!w.rocket,t:p.wp,rot:Math.random()*6,lv:lvl,grav:w.grav||0,bn:w.bounce||0,mine:!!w.mine})}
  parts.push({x:p.x+p.face*40,y:p.y-26,vx:0,vy:0,l:.09,c:lvl?LVC[lvl]:'#fff3c4',r:(w.rocket||w.grav?18:11)*(1+lvl*.15),star:true});if(lvl>=2&&FX())sparks(p.x+p.face*44,p.y-26,p.face,4+lvl*2,LVC[lvl],620);if(n>1)sparks(p.x+p.face*40,p.y-24,p.face,6,'#ffe08a',700);sfx.shoot()}
 p.vx-=p.face*w.rc;
 if(!game.inf&&p.ammo!==Infinity&&--p.ammo<=0)equip(p,'pistol')}
function fxPunch(x,y,f){sfx.punch();burst(x+f*56,y-24,'#fff',6,160,4);ring(x+f*60,y-24,40,'#fff',.18,5)}
function fxPick(px,py,cx,cy,w,mine){pop(px,py-70,WP[w].n,INK);sfx.pick();if(mine)buzz(20);burst(cx,cy-18,'#c07a3b',14,240,5);ring(cx,cy-18,70,'#ffd166',.35,6)}
function equip(p,name){
 p.wp=name;p.ammo=game.inf?Infinity:WP[name].ammo;
 p.weaponTime=game.upgrades&&p.human&&name!=='pistol'?45+workshop.extraSeconds(p.loadout?.[name]):Infinity;
}

/* ---------- AI ---------- */
function aiInput(p,dt){const D=DIFF[game.diff],o={mx:0,down:false,fire:false,jump:false};p.ai.jt-=dt;
 if(p.dummy)return o;
 if(!support(p.x,p.y)){let best=null,bd=1e9;for(const pl of plats){const cx=clamp(p.x,pl.x+30,pl.x+pl.w-30),y=terrain.height(pl,cx),d=Math.abs(cx-p.x)+Math.max(0,p.y-y)*.5;if(d<bd){bd=d;best={x:cx,y}}}
  o.mx=Math.sign(best.x-p.x);p.face=o.mx||p.face;if(p.vy>0&&p.y>best.y-30&&p.jumps>0&&p.ai.jt<=0){o.jump=true;p.ai.jt=.25}return o}
 let tgt=null,td=1e9;for(const q of P)if(q!==p&&!q.dead){const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<td){td=d;tgt=q}}
 const cr=p.wp==='pistol'?crates.find(c=>c.ground&&Math.abs(c.x-p.x)<380&&Math.abs(c.y-p.y)<160):null;
 let tx=p.x,ty=p.y;
 if(cr){tx=cr.x;ty=cr.y}else if(tgt){const w=WP[p.wp],rg=w.melee?40:w.pellets?140:300;tx=tgt.x-Math.sign(tgt.x-p.x||1)*rg;ty=tgt.y;
  if(!support(tx,p.y)&&!support(tx,ty))tx=clamp(tx,W*.25,W*.75)}
 if(Math.abs(tx-p.x)>24)o.mx=Math.sign(tx-p.x)*D.spd;
 const ahead=p.x+Math.sign(o.mx)*50;
 if(o.mx&&!(p.ground&&terrain.contains(p.ground,ahead,-6))&&!support(ahead,p.y)){if(ty<p.y-60&&p.ground&&p.ai.jt<=0){o.jump=true;p.ai.jt=.7}else o.mx=0}
 if(ty<p.y-70&&p.ground&&p.ai.jt<=0&&Math.random()<D.jump*dt*4){o.jump=true;p.ai.jt=.7}
 else if(ty>p.y+70&&p.ground&&plats.some(pl=>terrain.contains(pl,p.x,-10)&&terrain.height(pl,p.x)>p.y+10))o.down=true;
 if(tgt){p.face=Math.sign(tgt.x-p.x)||p.face;const w=WP[p.wp];
  if(Math.abs(tgt.y-p.y)<D.aim&&(!w.melee||Math.abs(tgt.x-p.x)<80)&&Math.random()<D.fire*dt*2)o.fire=true}
 return o}

// Return the first time the projectile path intersects the target box.
function segmentEntry(x,y,dx,dy,left,top,right,bottom){
 let first=0,last=1;
 for(const [pos,step,min,max] of [[x,dx,left,right],[y,dy,top,bottom]]){
  if(step===0){if(pos<min||pos>max)return Infinity;continue}
  const a=(min-pos)/step,b=(max-pos)/step;
  first=Math.max(first,Math.min(a,b));last=Math.min(last,Math.max(a,b));
  if(first>last)return Infinity;
 }
 return first;
}

/* ---------- update ---------- */
function fxKo(i,ex,ey,byI){burst(ex,ey,PC[i],40,600,8);burst(ex,ey,'#fff',20,400,5);shk(22);flash(.45);stop(.1);ring(ex,ey,260,PC[i],.6,14);ring(ex,ey,160,'#fff',.4,8);
 if(FX())stars.push({x:ex,y:ey,l:1,c:PC[i],a:Math.atan2(H/2-ey,W/2-ex)});if(!demo)cam.z*=1.05;sfx.ko();buzz([60,40,120]);
 const p=P[i],by=byI>=0?P[byI]:null;if(by&&by.human&&by.appearance&&workshopArt.CHEER_WORDS[by.appearance.cheer])by.say={id:by.appearance.cheer,t0:T};if(p){feed.unshift({t:pname(p)+' düştü'+(by?' · '+pname(by)+' vurdu':''),l:3.5});feed.length=Math.min(feed.length,3)}}
function ko(p){if(!p.dummy)p.lives--;p.falls++;p.dead=true;p.rT=1.1;
 const ex=clamp(p.x,30,W-30),ey=clamp(p.y,30,H-30);
 const by=p.lastT>0&&p.lastBy>=0&&p.lastBy!==p.i?P[p.lastBy]:null;fxKo(p.i,ex,ey,by?by.i:-1);EV('k',p.i,ex|0,ey|0,by?by.i:-1,p.lastWp||'',by&&!by.ground?1:0);
 if(by){by.ko++;by.kT=1.4;if(by.human&&!tut&&!by.remote){daily('ko',1);daily('ko_'+p.lastWp,1);if(!by.ground)daily('ko_air',1)}}
 if(tut&&p.dummy&&tut.step===4)tutNext();
 
 if(demo)p.lives=99;if(p.lives<=0)p.out=true;p.dmg=p.dummy?70:0;equip(p,p.wp0||game.wp);p.vx=p.vy=0;lastKO={i:p.i,t:T}}
function tutNext(){tut.step++;sfx.step();buzz(20);const p=P[0];burst(p.x,p.y-30,'#f3c13a',20,300,6);if(tut.step>=TUT.length){tut.done=1.4;prog.tut=true;saveProg()}}
function snapshot(){return{P:P.map(p=>({i:p.i,x:p.x,y:p.y,face:p.face,stun:p.stun,ground:!!p.ground,vx:p.vx,vy:p.vy,dj:p.dj,walk:p.walk,hat:p.hat,wp:p.wp,punch:p.punch,appearance:p.appearance,loadout:p.loadout,tilt:p.tilt,dead:p.dead,inv:0,human:p.human,sq:p.sq,hT:0,sp:0})),
 B:bullets.map(b=>({x:b.x,y:b.y,vx:b.vx,vy:b.vy,t:b.t,rot:b.rot,o:b.o,rocket:b.rocket,lv:b.lv||0})),O:booms.map(q=>({x:q.x,y:q.y,l:q.l})),C:crates.map(c=>({x:c.x,y:c.y,ground:c.ground,t:c.t})),L:plats.map(pl=>[pl.x,pl.y])}}
function fxTick(dt){shake=Math.max(0,shake-dt*40);
 for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.9;q.vy=q.vy*.9+300*dt;q.l-=dt}parts=parts.filter(q=>q.l>0);
 for(const q of booms)q.l-=dt;booms=booms.filter(q=>q.l>0);
 for(const q of rings)q.l-=dt;rings=rings.filter(q=>q.l>0);
 for(const q of stars){q.l-=dt;if(q.shoot){q.x+=q.vx*dt;q.y+=q.vy*dt}}stars=stars.filter(q=>q.l>0);updAmb(dt);
 for(const q of texts){q.y-=50*dt;q.l-=dt}texts=texts.filter(q=>q.l>0);
 for(const f of feed)f.l-=dt;feed=feed.filter(f=>f.l>0)}
/* ---------- tuzaklar ve kaçış noktaları ---------- */
function trapPos(t,which){const r=which||t;const pl=plats[r.pl??r[0]],o=r.o??r[1];if(!pl)return{x:-999,y:-999,pl:null};const x=pl.x+o;return{x,y:terrain.height(pl,x),pl}}
function sawPos(t){return{x:t.x+Math.sin(T*t.sp)*t.mx,y:t.y+Math.sin(T*t.sp)*t.my}}
function trapHit(q,dx,dy,kn,dm,c){if(q.inv>0||q.dead||q.trapT>0)return;q.trapT=.55;const by=q.lastT>0?q.lastBy:-1;hit(q,dx,dy,kn,dm,by,q.lastWp||'trap');
 burst(q.x,q.y-20,c||'#ffb347',14,320,5);ring(q.x,q.y-20,70,c||'#ff7a2a',.3,6)}
function trapTick(dt,live){
 for(const t of traps){t.sq=Math.max(0,t.sq-dt*4);t.cd-=dt;
  if(t.k==='fan'){const a=trapPos(t);if(!a.pl)continue;for(const p of P){if(p.dead||p.out)continue;const dx=(p.x-a.x)*t.dir;if(dx>-10&&dx<300&&Math.abs(p.y-20-(a.y-30))<110){p.vx+=t.dir*(1500*(1-dx/320))*dt;if(FX()&&Math.random()<dt*6)parts.push({x:p.x,y:p.y-rnd(10,50),vx:t.dir*rnd(200,320),vy:0,l:.3,c:'#ffffffaa',r:2,ln:true})}}continue}
  if(!live)continue;
  for(const p of P){if(p.dead||p.out)continue;
   if(t.k==='spikes'||t.k==='lava'){const a=trapPos(t);if(a.pl&&p.ground===a.pl&&Math.abs(p.x-a.x)<t.w/2){
     if(t.k==='spikes')trapHit(p,Math.sign(p.x-a.x)||p.face,-1.15,520,8,'#c9c2d6');else{trapHit(p,Math.sign(p.x-a.x)*.4,-1.35,700,12,'#ff7a2a');sfx.boom()}}}
   else if(t.k==='saw'){const c=sawPos(t);if(Math.hypot(p.x-c.x,p.y-24-c.y)<38)trapHit(p,Math.sign(p.x-c.x)||1,-.7,620,10,'#d9dde6')}
   else if(t.k==='spring'){const a=trapPos(t);if(a.pl&&p.ground===a.pl&&Math.abs(p.x-a.x)<22&&p.vy>=0){p.vy=-1300;p.ground=null;p.jumps=1;p.sq=.3;p.drop=.15;t.sq=1;sfx.jump();ring(a.x,a.y,60,'#ff4f8b',.3,5);burst(a.x,a.y-10,'#ff8cb4',10,260,4);
     if(p.human&&!p.remote&&!tut&&!demo)daily('spring',1);EV('j',p.x|0,p.y|0)}}
   else if(t.k==='portal'&&(p.portT||0)<=0){const A=trapPos(t,t.a),B=trapPos(t,t.b);for(const [s0,s1] of [[A,B],[B,A]]){if(!s0.pl||!s1.pl)continue;
     if(Math.hypot(p.x-s0.x,p.y-30-(s0.y-40))<30){p.x=s1.x;p.y=s1.y-2;p.ground=null;p.vy=Math.min(p.vy,-420);p.portT=1;ring(s0.x,s0.y-40,70,t.c||'#a24ef0',.35,7);ring(s1.x,s1.y-40,90,t.c||'#a24ef0',.4,8);burst(s1.x,s1.y-40,t.c||'#a24ef0',16,300,5);sfx.pick();
      if(p.human&&!p.remote&&!tut&&!demo)daily('portal',1);break}}}}}
 // kurtarma balonları: kenarlardan yükselir, düşen oyuncu tutunca yukarı fırlar
 if(live&&!tut&&!demo&&game.kind!=='online'){balloonT-=dt;if(balloonT<=0&&balloons.length<2){balloonT=rnd(7,11);const side=Math.random()<.5;balloons.push({x:side?rnd(60,260):rnd(W-260,W-60),y:H+60,c:['#ff4f8b','#5ec8f2','#7ee04a','#fbc531'][Math.random()*4|0],ph:rnd(0,6)})}}
 for(const b of balloons){b.y-=70*dt;b.x+=Math.sin(T*1.5+b.ph)*20*dt;
  for(const p of P){if(p.dead||p.out||b.pop)continue;if(Math.hypot(p.x-b.x,p.y-30-(b.y-42))<34&&!p.ground){b.pop=1;p.vy=-1150;p.vx*=.3;p.jumps=1;p.stun=0;p.sq=.3;ring(b.x,b.y-42,80,b.c,.35,8);burst(b.x,b.y-42,b.c,18,320,5);sfx.jump();pop(p.x,p.y-70,'Kurtuldu!',INK);
   if(p.human&&!p.remote)daily('balloon',1)}}}
 balloons=balloons.filter(b=>!b.pop&&b.y>-80)}
function update(dt){
 dt*=game.speed;T+=dt;fxTick(dt);
 for(const pl of plats){const nx=pl.x0+Math.sin(T*pl.sp)*pl.mx,ny=pl.y0+Math.sin(T*pl.sp)*pl.my;pl.dx=nx-pl.x;pl.dy=ny-pl.y;pl.x=nx;pl.y=ny}
 if(state==='count'){const b=Math.ceil(stT);stT-=dt/game.speed;if(stT<=0){state='play';sfx.go()}else if(Math.ceil(stT)!==b)sfx.beep()}
 const live=state==='play'||demo;if(live)game.clock+=dt/game.speed;
 trapTick(dt,live&&!demo);
 for(const p of P){
  if(p.out)continue;
  if(p.dead){p.rT-=dt;if(p.rT<=0&&live){p.dead=false;p.x=W/2+rnd(-140,140);p.y=-20;p.vx=0;p.vy=0;p.inv=1.8;p.stun=0;p.ground=null;p.lastSurface=null;p.stepFx=0;p.tilt=0;p.jumps=1;p.lastT=0;p.sp=.7}continue}
  const o=!live?{mx:0}:p.remote?remoteInput(p):p.human?humanInput(p.i):aiInput(p,dt);
  if(p.ground){p.x+=p.ground.dx;p.y+=p.ground.dy}
  p.sq*=Math.pow(.0004,dt);p.hT-=dt;p.kT-=dt;p.sp-=dt;p.cd-=dt;p.dj-=dt;p.inv-=dt;p.stun-=dt;p.drop-=dt;p.lastT-=dt;p.punch-=dt;p.jb-=dt;p.trapT=(p.trapT||0)-dt;p.portT=(p.portT||0)-dt;p.frz=Math.max(0,(p.frz||0)-dt);p.coy=p.ground?.1:p.coy-dt;
  if(p.stun>0){p.vx*=Math.pow(.5,dt)}
  else{const tg=(o.mx||0)*340*(p.frz>0?.45:1),a=p.ground?3200:1700;p.vx+=clamp(tg-p.vx,-a*dt,a*dt);if(p.human&&o.mx)p.face=Math.sign(o.mx)}
  if(tut&&p.human&&tut.step===0&&p.ground){tut.moved+=Math.abs(p.vx)*dt;if(tut.moved>260)tutNext()}
  if(o.jump&&p.stun<.2){p.jb=.13;if(!p.ground&&p.coy<=0&&p.jumps>0){p.jumps--;p.jb=0;p.vy=-700;p.dj=.3;p.sq=.22;EV('j',p.x|0,p.y|0);if(p.human&&!p.remote&&!tut&&!demo)daily('dj',1);ring(p.x,p.y,46,'#ffffffaa',.25,4);sfx.jump();surfaceBurst(p.lastSurface,p.x,p.y,440);if(tut&&p.human&&tut.step===2)tutNext()}}
  if(p.jb>0&&(p.ground||p.coy>0)&&p.stun<.2){p.jb=0;p.coy=0;p.vy=-800;p.ground=null;p.sq=.25;sfx.jump();EV('J');surfaceBurst(p.lastSurface,p.x,p.y,360);if(tut&&p.human&&tut.step===1)tutNext()}
  if(o.down&&p.ground){p.drop=.25;p.ground=null}
  if(live&&Number.isFinite(p.weaponTime)&&(p.weaponTime-=dt/game.speed)<=0)equip(p,'pistol');
  if(o.fire&&p.cd<=0)shoot(p);
  if(tut&&p.human&&tut.step===3&&tut.shots>=3)tutNext();
  p.vy=Math.min(p.vy+G*dt,1500);
  const px=p.x,py=p.y,wasG=p.ground,lv=p.vy;
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.ground=null;
  if(p.vy>=0&&p.drop<=0){
   const floor=wasG&&terrain.contains(wasG,p.x,8)?wasG:terrain.landing(plats,px,py,p.x,p.y,8);
   if(floor){
    p.y=terrain.height(floor,p.x);p.vy=0;p.ground=floor;p.lastSurface=floor;p.jumps=1;
    if(!wasG&&lv>300){
     p.sq=-Math.min(.32,lv/2800);
     surfaceBurst(floor,p.x,p.y,lv);
     if(lv>1000)ring(p.x,p.y,65,terrain.effect(floor).color,.25,4);
    }
   }
  }
  const slope=p.ground?Math.atan2(terrain.height(p.ground,p.x+12)-terrain.height(p.ground,p.x-12),24):0;
  p.tilt+=(slope*.58-p.tilt)*Math.min(1,dt*17);
  p.stepFx-=dt;
  if(p.ground&&Math.abs(p.vx)>30){
   p.walk+=dt*Math.abs(p.vx)/30;
   if(FX()&&p.stepFx<=0){
    surfaceBurst(p.ground,p.x-Math.sign(p.vx)*11,p.y,0);
    p.stepFx=.21;
   }
  }
  if(p.stun>0&&Math.hypot(p.vx,p.vy)>700&&Math.random()<(cfg.saver?.2:.6))parts.push({x:p.x,y:p.y-24,vx:0,vy:0,l:.3,c:PC[p.i]+'88',r:10});
  if(p.y>H+120||p.x<-260||p.x>W+260||p.y<-900)ko(p);
 }
 for(const b of bullets){
  if(b.stuck){b.l-=dt;b.x+=b.stuck.dx;b.y=terrain.height(b.stuck,b.x)-6;b.arm-=dt;
   const near=b.arm<=0&&P.find(q=>!q.dead&&q.i!==b.o&&Math.hypot(q.x-b.x,q.y-20-b.y)<46);if(near||b.l<=0){b.dead=true;explode(b.x,b.y,b.o,b.damageScale,'mine')}continue}
  if(b.grav)b.vy+=b.grav*dt;
  const travel=Math.min(dt,Math.max(0,b.l)),dx=b.vx*travel,dy=b.vy*travel;
  let stop=Infinity,target=null,platformHit=false;
  b.l-=dt;
  if(b.grav&&b.vy>0){const fl=terrain.landing(plats,b.x,b.y,b.x+dx,b.y+dy,4);if(fl){
   if(b.mine){b.stuck=fl;b.x+=dx;b.vx=b.vy=0;b.arm=.45;b.y=terrain.height(fl,b.x)-6;ring(b.x,b.y,30,'#ff6fae',.25,4);continue}
   if(b.bn>0){b.bn--;b.vy=-Math.abs(b.vy)*.72;b.y=terrain.height(fl,b.x+dx)-12;b.x+=dx;ring(b.x,b.y+8,40,'#7cc63a',.25,4);surfaceBurst(fl,b.x,b.y+10,300);continue}}}
  if(b.rocket)for(const pl of plats){
   const t=terrain.projectileEntry(pl,b.x,b.y,dx,dy);
   if(t<stop){stop=t;platformHit=true}
  }
  for(const q of P){
   if(q.dead||q.i===b.o)continue;
   const t=segmentEntry(b.x,b.y,dx,dy,q.x-20,q.y-48,q.x+20,q.y+2);
   if(t<stop){stop=t;target=q;platformHit=false}
  }
  b.x+=dx*Math.min(1,stop);b.y+=dy*Math.min(1,stop);
  if(target||platformHit||b.l<=0){
   b.dead=true;
   if(b.rocket||b.mine)explode(b.x,b.y,b.o,b.damageScale,b.mine?'mine':'rocket');
   else if(target&&b.lv>=2){ring(b.x,b.y,50+b.lv*10,LVC[b.lv],.3,6);if(b.lv>=3)sparks(b.x,b.y,Math.sign(b.vx),10,'#ffe07a',700)}
   else if(target?.inv>0)burst(b.x,b.y,'#fff',4,120,3);
   else if(target)hit(target,Math.sign(b.vx),-.3,b.kn,b.dm,b.o,b.t);
  }else if(b.rocket&&(!cfg.saver||Math.random()<.3)){
   parts.push({x:b.x-Math.sign(b.vx)*14,y:b.y,vx:-b.vx*.1,vy:rnd(-30,30),l:.3,c:Math.random()<.5?'#f3c13a':'#ff8a5b',r:5});
  }
 }
 bullets=bullets.filter(b=>!b.dead&&b.x>-200&&b.x<W+200&&b.y<H+200);
 if(live&&!game.noCrate){crateT-=dt;if(crateT<=0&&crates.length<2){crateT=rnd(6,9);const pl=plats[Math.random()*plats.length|0];crates.push({x:pl.x+rnd(30,pl.w-30),y:-40,vy:0,ground:null,w:DROPS[Math.random()*DROPS.length|0],t:0})}}
 for(const c of crates){
  c.t+=dt;
  if(c.ground){
   c.x+=c.ground.dx;c.y=terrain.height(c.ground,c.x);
  }else{
   const py=c.y;c.vy=Math.min(c.vy+G*.5*dt,260);c.y+=c.vy*dt;
   const floor=terrain.landing(plats,c.x,py,c.x,c.y);
   if(floor){
    c.y=terrain.height(floor,c.x);c.vy=0;c.ground=floor;
    surfaceBurst(floor,c.x,c.y,340);ring(c.x,c.y,42,terrain.effect(floor).color,.28,3);
   }
  }
  for(const p of P)if(!c.dead&&!p.dead&&Math.abs(p.x-c.x)<34&&Math.abs(p.y-24-(c.y-18))<46){c.dead=true;equip(p,c.w);fxPick(p.x,p.y,c.x,c.y,c.w,p.human&&!p.remote);if(p.human&&!p.remote)daily('crate',1);EV('p',p.i,p.x|0,p.y|0,c.x|0,c.y|0,c.w)}}
 crates=crates.filter(c=>!c.dead&&c.y<H+100&&c.t<16);
 if(live&&!demo&&game.kind!=='online'){rec.push(snapshot());if(rec.length>96)rec.shift()}
 if(tut){if(tut.done>0){tut.done-=dt;if(tut.done<=0)matchEnd()}return}
 if(live&&!demo){const alive=P.filter(p=>!p.out),lost=game.kind!=='online'&&!two()&&P[0].out;
  if(alive.length<=1||lost){if(game.kind!=='online'&&lastKO&&T-lastKO.t<.2&&rec.length>20){rp={f:rec.slice(),i:0,vi:lastKO.i,fx:W/2,fy:H/2};state='replay';$('pz').hidden=true}else{state='ending';stT=1.4}}
  else if(game.time&&game.clock>=game.time){game.timeout=true;state='ending';stT=1}}
 if(state==='ending'){stT-=dt/game.speed;if(stT<=0)matchEnd()}
}
function updateCam(dt){let tx=W/2,ty=H/2,tz=1;
 if(state==='replay'){tx=rp.fx;ty=rp.fy-30;tz=1.9}
 else if(cfg.zoom&&state!=='layout'){const L=P.filter(p=>!p.dead);if(L.length){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const p of L){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y-60);y1=Math.max(y1,p.y)}
  const bw=Math.max(x1-x0+380,600),bh=Math.max(y1-y0+320,340);tz=clamp(Math.min(W/bw,H/bh),1,1.65);tx=(x0+x1)/2;ty=(y0+y1)/2-20}}
 const vw=cw/(as0*tz),vh=ch/(as0*tz);
 tx=vw>=W+120?W/2:clamp(tx,-60+vw/2,W+60-vw/2);ty=vh>=H+80?H/2:clamp(ty,-40+vh/2,H+40-vh/2);
 const k=Math.min(1,dt*(state==='replay'?6:2.5));cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;cam.z+=(tz-cam.z)*k;applyCam()}

/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function star(x,y,R1,R2,n,c,rot){ctx.fillStyle=c;ctx.beginPath();for(let k=0;k<n*2;k++){const a=rot+k*Math.PI/n,r=k%2?R2:R1;ctx[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.closePath();ctx.fill()}
function rays(x,y,R,n,rot,c){ctx.fillStyle=c;ctx.beginPath();for(let k=0;k<n;k++){const a=rot+k*6.2832/n,b=a+3.1416/n;ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R);ctx.lineTo(x+Math.cos(b)*R,y+Math.sin(b)*R);ctx.closePath()}ctx.fill()}
const NS={stars:null},IS={balls:[],fx:[],cool:.9,rec:0,lt:0,blue:{st:'sit',x:0,y:0,vx:0,vy:0,rot:0,sq:0}};
function daySky(t){if(ok('bg_meadow')){const im=IMG.bg_meadow,k=Math.max(cw/im.naturalWidth,ch/im.naturalHeight)*(1.04+(RM?0:.02*Math.sin(t*.4))),iw=im.naturalWidth*k,ih=im.naturalHeight*k;ctx.drawImage(im,(cw-iw)/2,(ch-ih)/2,iw,ih)}
 else{const g=ctx.createLinearGradient(0,0,0,ch);g.addColorStop(0,'#26a6ce');g.addColorStop(1,'#8cd6e4');ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch)}}
function cloudPlat(x,y,w){drawPlatformTiles('cloud',x-w/2,y,w,Math.max(16,w*.13))}
function sprite(i,fr,x,y,S,f,wp,rot,sq,rec){ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);sq=sq||0;ctx.scale(f*S*(1-sq*.6),S*(1+sq));
 ctx.drawImage(IMG.chars,fr*CCW,i*CCH,CCW,CCH,-CCW/2,-CCH,CCW,CCH);
 if(wp&&ok('w_'+wp)){const im=IMG['w_'+wp],wh=36/CS,ww=wh*im.naturalWidth/im.naturalHeight;ctx.drawImage(im,4/CS-(rec||0)*14,-CCH*.42-wh/2,ww,wh)}ctx.restore()}
function drawIntro(){const t=introT,dt=clamp(t-IS.lt,0,.05);IS.lt=t;daySky(t);if(!ok('chars'))return;
 const S=clamp(ch*.2,64,170)/(CCH-40),gy=ch*.73,rx=cw*.27,bx=cw*.73,B=IS.blue;
 cloudPlat(rx,gy+S*4,S*150);cloudPlat(bx,gy+S*4,S*125);
 IS.cool-=dt;IS.rec=Math.max(0,IS.rec-dt*5);
 if(IS.cool<=0&&B.st==='sit'&&!RM){IS.cool=1.25;IS.rec=1;IS.balls.push({x:rx+S*95,y:gy-S*58});IS.fx.push({x:rx+S*100,y:gy-S*58,l:.12,k:'m'})}
 for(const b of IS.balls){b.x+=cw*.95*dt;if(B.st==='sit'&&b.x>=bx-S*50){b.dead=true;B.st='fly';B.vx=cw*.55;B.vy=-ch*1.05;for(let k=0;k<6;k++)IS.fx.push({x:b.x,y:b.y,vx:rnd(-200,250),vy:rnd(-320,-60),l:.7,k:'s',r:rnd(0,6)})}}
 IS.balls=IS.balls.filter(b=>!b.dead&&b.x<cw+40);
 if(B.st==='sit'){B.x=bx;B.y=gy;B.rot=0;B.sq*=Math.pow(.002,dt)}
 else if(B.st==='fly'){B.vy+=ch*2*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.rot+=dt*9;if(B.y>ch+150||B.x>cw+150){B.st='drop';B.x=bx;B.y=-S*140;B.vy=0;B.rot=0}}
 else{B.vy+=ch*2.6*dt;B.y+=B.vy*dt;if(B.y>=gy){B.y=gy;B.st='sit';B.sq=-.25}}
 const rq=RM?0:.025*Math.sin(t*4.5);sprite(0,0,rx-IS.rec*S*8,gy,S,1,'pistol',0,rq,IS.rec);
 sprite(1,B.st==='fly'?6:B.st==='drop'?3:0,B.x,B.y,S,-1,B.st==='sit'?'pistol':null,B.rot,B.st==='sit'?B.sq+(RM?0:.025*Math.sin(t*4.5+1)):0);
 if(B.st==='fly'){ctx.strokeStyle='#fff6e2cc';ctx.lineWidth=4;ctx.lineCap='round';for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(B.x-30-k*4,B.y-S*50+k*14);ctx.lineTo(B.x-90-k*10,B.y-S*50+k*14+50);ctx.stroke()}}
 for(const b of IS.balls){ctx.strokeStyle='#e6394677';ctx.lineWidth=S*9;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-S*60,b.y);ctx.stroke();if(ok('b_ball'))ctx.drawImage(IMG.b_ball,b.x-S*12,b.y-S*12,S*24,S*24)}
 for(const f of IS.fx){f.l-=dt;if(f.k==='m'){ctx.globalAlpha=clamp(f.l*8,0,1);star(f.x,f.y,S*26,S*10,8,'#fff3c4',t*20);ctx.globalAlpha=1}
  else{f.vy+=600*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=dt*6;ctx.globalAlpha=clamp(f.l*2,0,1);star(f.x,f.y,S*10,S*4.5,5,'#ffd84a',f.r);ctx.globalAlpha=1}}
 IS.fx=IS.fx.filter(f=>f.l>0)}
function drawBg(){
 if(map.kit){const im=kit.bg(map.bg),k=Math.max(cw/1280,ch/720)*(1.04+(cam.z-1)*.15),iw=1280*k,ih=720*k,px=(cam.x-W/2)*as*.08,py=(cam.y-H/2)*as*.08;ctx.drawImage(im,(cw-iw)/2-px,(ch-ih)/2-py,iw,ih);return}
 if(ok(map.bg)){const im=IMG[map.bg],k=Math.max(cw/im.naturalWidth,ch/im.naturalHeight)*(1+(cam.z-1)*.15),iw=im.naturalWidth*k,ih=im.naturalHeight*k,
   px=(cam.x-W/2)*as*.08,py=(cam.y-H/2)*as*.08;ctx.drawImage(im,(cw-iw)/2-px,(ch-ih)/2-py,iw,ih)}
 else{ctx.fillStyle='#5db8f5';ctx.fillRect(0,0,cw,ch)}
 if(state!=='intro'){ctx.fillStyle=BGT[map.pl];ctx.fillRect(0,0,cw,ch)}
 const v=ctx.createLinearGradient(0,ch*.72,0,ch);const vc=map.pl==='clay'?'#1d3a2a':'#1a1028';v.addColorStop(0,vc+'00');v.addColorStop(1,vc+(map.pl==='clay'?'55':'b3'));ctx.fillStyle=v;ctx.fillRect(0,0,cw,ch)}
let CLAYP=null;
function clayTex(){
 if(CLAYP)return CLAYP;
 const c=document.createElement('canvas');c.width=c.height=96;
 const g=c.getContext('2d');g.fillStyle='#fff3dc';g.fillRect(0,0,96,96);
 let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<300;i++){
  g.fillStyle=rand()<.5?'#8f663316':'#ffffff80';g.fillRect(rand()*96,rand()*96,1,1);
 }
 return CLAYP=ctx.createPattern(c,'repeat');
}
function drawPlatformTiles(theme,x,y,w,h){
 const names=['l','m','r'].map(end=>`p_${theme}_${end}`);
 if(!names.every(ok)){ctx.fillStyle='#bc824c';rr(x,y,w,h,Math.min(h/2,w/2));ctx.fill();return}
 const [left,middle,right]=names.map(name=>IMG[name]);
 const scale=h/middle.naturalHeight,capScale=Math.min(scale,w/(left.naturalWidth+right.naturalWidth));
 const lw=left.naturalWidth*capScale,rw=right.naturalWidth*capScale;
 const inner=Math.max(0,w-lw-rw),repeats=Math.max(1,Math.round(inner/(middle.naturalWidth*scale)));
 const tileWidth=inner/repeats;
 ctx.drawImage(left,x,y,lw,h);
 if(tileWidth>0)for(let i=0;i<repeats;i++)ctx.drawImage(middle,x+lw+i*tileWidth,y,tileWidth,h);
 ctx.drawImage(right,x+w-rw,y,rw,h);
}
function drawPlat(pl){terrain.draw(ctx,pl,IMG['terrain_'+terrain.textureName(pl)],drawPlatformTiles)}
function materialParticle(shape,x,y,r,c,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=c;ctx.beginPath();
 if(shape==='shard'){ctx.moveTo(0,-r);ctx.lineTo(r*.6,0);ctx.lineTo(0,r);ctx.lineTo(-r*.6,0);ctx.closePath()}
 else if(shape==='leaf')ctx.ellipse(0,0,r*.6,r,0,0,Math.PI*2);
 else if(shape==='drop')ctx.ellipse(0,0,r*.52,r,0,0,Math.PI*2);
 else if(shape==='puff'){
  ctx.arc(-r*.45,0,r*.7,0,Math.PI*2);ctx.moveTo(r*1.15,0);ctx.arc(r*.4,0,r*.75,0,Math.PI*2);
 }else ctx.arc(0,0,r*.72,0,Math.PI*2);
 ctx.fill();ctx.restore();
}
function heroOf(p){return p.hero&&p.hero!=='atelier'?p.hero:HERO_ROW[(p.row??p.i)%HERO_ROW.length]}
const faceUrl=(p,k)=>p.appearance?'assets/face_0_'+k+'.webp':kit.url('hface_'+heroOf(p)+'_'+['normal','scared','laugh'][k]);
function drawPlayer(p){if(p.dead)return;p.rc=Math.max(0,(p.cd||0)-(WP[p.wp].rate-.08))/.08;if(p.inv>0&&Math.floor(p.inv*14)%2)return;
 const f=p.face;let fr=0;
 if(p.stun>0)fr=5;else if(!p.ground)fr=p.vy>450&&!support(p.x,p.y)?6:p.dj>0?4:3;else if(Math.abs(p.vx)>30)fr=[1,0,2,0][Math.floor(p.walk*.6)%4];
 const dw=CCW*CS,dh=CCH*CS,sp=Math.hypot(p.vx,p.vy);
 if(p.sp>0){const a=clamp(p.sp/.7,0,1),g=ctx.createLinearGradient(0,p.y-700,0,p.y);g.addColorStop(0,PC[p.i]+'00');g.addColorStop(1,PC[p.i]+'88');
  ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(p.x-26*a-6,p.y-700,52*a+12,700);ctx.globalAlpha=1}
 if(p.stun>0&&sp>650&&FX()){ctx.save();ctx.strokeStyle='#ffffffb0';ctx.lineCap='round';const ux=p.vx/sp,uy=p.vy/sp;
  for(let k=-1;k<=1;k++){const ox=-uy*k*14,oy=ux*k*14,L=40+sp*.05;ctx.lineWidth=4-Math.abs(k);ctx.beginPath();ctx.moveTo(p.x+ox-ux*30,p.y-26+oy-uy*30);ctx.lineTo(p.x+ox-ux*(30+L),p.y-26+oy-uy*(30+L));ctx.stroke()}ctx.restore()}
 ctx.save();ctx.translate(p.x,p.y+2);
 if(p.ground){ctx.fillStyle='#2a211833';ctx.beginPath();ctx.ellipse(0,-1,20*(1-(p.sq||0)*.8),5,p.tilt||0,0,7);ctx.fill();
  ctx.strokeStyle=PC[p.i];ctx.lineWidth=2.5;ctx.globalAlpha=.85;ctx.beginPath();ctx.ellipse(0,-1,23,6.5,p.tilt||0,0,7);ctx.stroke();ctx.globalAlpha=1}
 {const lv=p.loadout?.[p.wp]?.damage||0;if(lv&&FX()){const pu=.5+.5*Math.sin(T*5+p.i);ctx.save();const g=ctx.createRadialGradient(0,-28,4,0,-28,44+lv*6);g.addColorStop(0,LVC[lv]+'00');g.addColorStop(.7,LVC[lv]+(lv>=3?'55':'33'));g.addColorStop(1,LVC[lv]+'00');ctx.fillStyle=g;ctx.globalAlpha=.6+.4*pu;ctx.beginPath();ctx.arc(0,-28,44+lv*6,0,7);ctx.fill();
  if(lv>=2)for(let k=0;k<lv+1;k++){const a=T*2.2+k*6.283/(lv+1);ctx.globalAlpha=.7;star(Math.cos(a)*30,-30+Math.sin(a)*12,4+lv,1.8+lv*.4,5,LVC[lv],a)}ctx.restore()}}
 let sq=p.sq||0;if(p.ground&&Math.abs(p.vx)<30&&!RM)sq+=.025*Math.sin(T*4.5+p.i*1.7);if(p.stun>0&&!RM)ctx.rotate(Math.sin(T*30)*.08*Math.min(1,p.stun*3));
 ctx.scale(f*(1-sq*.6),1+sq);
 ctx.save();ctx.rotate(f*(p.tilt||0));
 if(p.appearance)workshopArt.paint(ctx,p.appearance,0,0,57,{frame:fr,time:T});
 else{const lo=p.loadout?.[p.wp],im=IMG['w_'+p.wp],ext=p.wp==='glove'&&p.punch>0?18:0,up=lo&&(lo.damage||lo.duration)?{name:p.wp,damage:lo.damage,duration:lo.duration,time:T}:null;
  const pose=fr===5?'dizzy':fr===6?'fall':fr===3||fr===4?(fr===4?'jump':'air'):fr===1||fr===2?'walk':(p.kT>.6&&p.say?'cheer':'idle');
  const expr=p.hT>0?'angry':p.kT>0?'laugh':p.frz>0?'scared':p.cd>WP[p.wp].rate-.12&&p.wp!=='pistol'?'grin':undefined;
  kit.hero(ctx,heroOf(p),0,0,72,{time:T+p.i*.7,pose,phase:p.walk*.6*Math.PI/2,expr,weapon:fr===6||!ok('w_'+p.wp)?null:(g,hx,hy)=>{const B=kit.BOX,ww=(p.wp==='glove'||p.wp==='cannon'||p.wp==='rocket'?64:56)*B.w/100,wh=ww*B.h/B.w,an=kit.anchorOf(p.wp);
    g.save();g.translate(-p.rc*6,0);workshopArt.drawWeapon(g,im,hx-an.grip[0]*ww+ext,hy-an.grip[1]*wh,ww,wh,lo?.skin,up);g.restore()}});
  if(p.frz>0){ctx.globalAlpha=Math.min(1,p.frz)*.55;ctx.fillStyle='#bff2ff';ctx.beginPath();ctx.ellipse(0,-30,26,36,0,0,7);ctx.fill();ctx.globalAlpha=1}}
 ctx.restore();
 if(p.appearance&&fr!==6&&ok('w_'+p.wp)){const im=IMG['w_'+p.wp],wh=p.wp==='glove'||p.wp==='rocket'?38:34,ww=wh*im.naturalWidth/im.naturalHeight,ext=p.wp==='glove'&&p.punch>0?18:0;{const lo=p.loadout?.[p.wp];workshopArt.drawWeapon(ctx,im,2+ext,-dh*.42-wh/2,ww,wh,lo?.skin,lo&&(lo.damage||lo.duration)?{name:p.wp,damage:lo.damage,duration:lo.duration,time:T}:null)}}
 ctx.restore();
 if(p.say){const age=T-p.say.t0;if(age>1.7||p.out)p.say=null;else workshopArt.bubble(ctx,p.x+f*12,p.y-62,workshopArt.CHEER_WORDS[p.say.id],.62,age)}
 if(game.kind==='online'){const me=p.i===meI();ctx.font='700 15px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle=INK;const nt=me?'Sen':pname(p);ctx.strokeText(nt,p.x,p.y-90);ctx.fillStyle=me?'#fff':PC[p.i];ctx.fillText(nt,p.x,p.y-90);
  if(me){ctx.fillStyle=INK;ctx.beginPath();ctx.moveTo(p.x-6,p.y-84);ctx.lineTo(p.x+6,p.y-84);ctx.lineTo(p.x,p.y-77);ctx.fill()}}
 else if(p.human&&!two()){ctx.fillStyle=INK;ctx.beginPath();ctx.moveTo(p.x-7,p.y-92);ctx.lineTo(p.x+7,p.y-92);ctx.lineTo(p.x,p.y-84);ctx.fill()}}
function drawWorld(PP,BB,OO,CC){
 ctx.save();ctx.translate(ax+(Math.random()-.5)*shake,ay+(Math.random()-.5)*shake);ctx.scale(as,as);
 for(const a of amb){const tw=.5+.5*Math.sin(T*a.sp+a.ph);ctx.globalAlpha=a.vx===undefined?.25+.75*tw:.35+.4*tw;materialParticle(a.shape,a.x,a.y,a.r,a.c,T*.4+a.ph)}ctx.globalAlpha=1;
 for(const q of stars)if(q.shoot){ctx.globalAlpha=clamp(q.l*2,0,1);const g=ctx.createLinearGradient(q.x,q.y,q.x-q.vx*.18,q.y-q.vy*.18);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');ctx.strokeStyle=g;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*.18,q.y-q.vy*.18);ctx.stroke();ctx.globalAlpha=1}
 for(const pl of plats)drawPlat(pl);
 for(const pl of plats)for(const d of pl.deco){if(d.kit){kit.prop(ctx,d.kit,pl.x+d.o,terrain.height(pl,pl.x+d.o),.8*d.s,T,{color:d.c,label:'SAVRUL'});continue}const nm=`deco_${d.theme}_${d.k}`;if(!ok(nm))continue;const im=IMG[nm],h=d.theme==='cloud'&&d.k!==5?26:34,w=h*im.naturalWidth/im.naturalHeight,bob=(d.k===5||(map.pl==='cloud'&&d.k===3))&&!RM?Math.sin(T*3+d.ph)*2:0;
  ctx.save();ctx.translate(pl.x+d.o,terrain.height(pl,pl.x+d.o)+bob);ctx.scale(d.f,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore()}
 for(const t of traps){if(t.k==='saw'){const c=sawPos(t);if(t.mx||t.my){ctx.strokeStyle='#3b355088';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(t.x-t.mx,t.y-t.my);ctx.lineTo(t.x+t.mx,t.y+t.my);ctx.stroke()}kit.prop(ctx,'saw',c.x,c.y,1,T);continue}
  if(t.k==='portal'){for(const e of [t.a,t.b]){const a=trapPos(t,e);if(a.pl)kit.prop(ctx,'portal',a.x,a.y-8,1.1,T,{color:t.c})}continue}
  const a=trapPos(t);if(!a.pl)continue;kit.prop(ctx,t.k,a.x,a.y+(t.k==='lava'?2:0),1,T,{w:t.w,dir:t.dir,squash:t.sq})}
 for(const b of balloons)kit.prop(ctx,'balloon',b.x,b.y,1.1,T,{color:b.c});
 for(const c of CC){const tt=c.t||0;ctx.save();ctx.translate(c.x,c.y);
  if(c.ground){const pu=.5+.5*Math.sin(tt*6);ctx.globalAlpha=.35+.35*pu;ctx.fillStyle='#ffd166';ctx.beginPath();ctx.ellipse(0,-2,30+pu*6,7,0,0,7);ctx.fill();ctx.globalAlpha=1;
   ctx.translate(0,-Math.abs(Math.sin(tt*3))*3)}
  else{ctx.rotate(Math.sin(tt*3)*.14);ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-16,-34);ctx.lineTo(-30,-74);ctx.moveTo(16,-34);ctx.lineTo(30,-74);ctx.stroke();
   for(let k=0;k<4;k++){ctx.fillStyle=k%2?CREAM:'#e63946';ctx.beginPath();ctx.moveTo(0,-74);ctx.arc(0,-74,34,Math.PI+k*Math.PI/4,Math.PI+(k+1)*Math.PI/4);ctx.closePath();ctx.fill()}
   ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-74,34,Math.PI,0);ctx.closePath();ctx.stroke()}
  if(ok('crate'))ctx.drawImage(IMG.crate,-20,-37,40,37);ctx.restore()}
 for(const q of OO)if(ok('b_boom')){const k=1-q.l/.45,sz=120+k*90;ctx.globalAlpha=Math.min(1,q.l*4);ctx.drawImage(IMG.b_boom,q.x-sz*.64,q.y-sz/2,sz*1.29,sz);ctx.globalAlpha=1}
 for(const b of BB){const lv=b.lv||0;
  if(!b.rocket&&!b.stuck&&(b.vx||b.vy)){ctx.strokeStyle=lv?LVC[lv]+'b0':PC[b.o]+'80';ctx.lineWidth=(b.t==='smg'?6:b.t==='cannon'?10:5)+lv*2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*(.04+lv*.012),b.y-(b.vy||0)*(.04+lv*.012));ctx.stroke()}
  if(b.stuck){ctx.globalAlpha=.4+.4*Math.sin(T*(b.arm>0?6:16));ctx.fillStyle='#ff6fae';ctx.beginPath();ctx.ellipse(b.x,b.y+6,16,4,0,0,7);ctx.fill();ctx.globalAlpha=1}
  kit.bullet(ctx,b.t,b.x,b.y,b.vx,b.vy,T+(b.rot||0),lv)}
 for(const p of PP)drawPlayer(p);
 for(const q of parts){ctx.globalAlpha=clamp(q.l*2,0,1);
  if(q.ln){ctx.strokeStyle=q.c;ctx.lineWidth=q.r;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*.05,q.y-q.vy*.05);ctx.stroke()}
  else if(q.star){star(q.x,q.y,q.r*1.6,q.r*.6,8,q.c,Math.random())}
  else if(q.shape)materialParticle(q.shape,q.x,q.y,q.r,q.c,T*3+q.vx*.02);
  else{ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,7);ctx.fill()}}ctx.globalAlpha=1;
 for(const q of rings){const k=1-q.l/q.L,e=1-Math.pow(1-k,3);ctx.globalAlpha=q.l/q.L;ctx.strokeStyle=q.c;ctx.lineWidth=q.w*(1-k)+1;ctx.beginPath();ctx.arc(q.x,q.y,q.max*e,0,7);ctx.stroke()}ctx.globalAlpha=1;
 for(const q of stars)if(!q.shoot){const k=1-q.l,R=60+k*240;ctx.save();ctx.translate(q.x,q.y);ctx.globalAlpha=clamp(q.l*1.4,0,1);
  ctx.fillStyle=q.c;for(let j=0;j<12;j++){const a=q.a+(j-5.5)*.2;ctx.beginPath();ctx.moveTo(Math.cos(a-.04)*R*.3,Math.sin(a-.04)*R*.3);ctx.lineTo(Math.cos(a)*R*(j%2?.8:1.1),Math.sin(a)*R*(j%2?.8:1.1));ctx.lineTo(Math.cos(a+.04)*R*.3,Math.sin(a+.04)*R*.3);ctx.fill()}
  star(0,0,34*(1-k*.5)+10,14,5,'#fff6e2',k*4);ctx.restore()}ctx.globalAlpha=1;
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 22px "Baloo 2",system-ui,sans-serif';ctx.lineWidth=5;ctx.strokeStyle=INK;
 for(const t of texts){ctx.globalAlpha=clamp(t.l*2,0,1);const sc=1+Math.max(0,t.l-.72)*4;ctx.save();ctx.translate(t.x,t.y);ctx.scale(sc,sc);ctx.rotate(Math.sin(t.l*9)*.06);ctx.strokeText(t.txt,0,0);ctx.fillStyle=t.c===INK?'#fff':t.c;ctx.fillText(t.txt,0,0);ctx.restore()}ctx.globalAlpha=1;
 ctx.restore()}
function drawFg(){
 const theme={bg_sunset:'wood',bg_lake:'stone',bg_night:'cloud',bg_venice:'stone'}[map.bg];
 if(!theme)return;
 const L=IMG[`fg_${theme}_l`],Rt=IMG[`fg_${theme}_r`];
 if(!ok(`fg_${theme}_l`)||!ok(`fg_${theme}_r`))return;
 const h=clamp(ch*.16,50,150),px=(cam.x-W/2)*as*.45,sz=1+(cam.z-1)*.3;ctx.globalAlpha=.9;
 const lw=h*sz*L.naturalWidth/L.naturalHeight,rw=h*sz*Rt.naturalWidth/Rt.naturalHeight;
 ctx.drawImage(L,-lw*.18-px,ch-h*sz+2,lw,h*sz);ctx.drawImage(Rt,cw-rw*.82-px,ch-h*sz+2,rw,h*sz);ctx.globalAlpha=1}
function drawOffscreen(){const m=22;
 for(const p of P){if(p.dead)continue;const sx=ax+p.x*as,sy=ay+(p.y-30)*as;if(sx>-4&&sx<cw+4&&sy>-4&&sy<ch+4)continue;
  const ex=clamp(sx,SA.l+m+6,cw-SA.r-m-6),ey=clamp(sy,SA.t+m+72,ch-SA.b-m-6),a=Math.atan2(sy-ey,sx-ex);
  ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=PC[p.i];ctx.beginPath();ctx.moveTo(m+12,0);ctx.lineTo(m-2,-9);ctx.lineTo(m-2,9);ctx.fill();ctx.restore();
  ctx.fillStyle=PC[p.i];ctx.beginPath();ctx.arc(ex,ey,m,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='800 15px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.round(p.dmg)+'%',ex,ey+1)}}
const DC=[[0,[42,33,24]],[50,[214,128,16]],[100,[230,57,70]],[170,[130,0,24]]];
function dmgCol(d){for(let k=1;k<DC.length;k++)if(d<=DC[k][0]){const [a,A]=DC[k-1],[b,B]=DC[k],t=(d-a)/(b-a);return`rgb(${A.map((v,j)=>Math.round(v+(B[j]-v)*t)).join(',')})`}return'rgb(130,0,24)'}
function heart(x,y,s,full){
 const name=full?'heart':'heart_e';
 if(ok(name)){const im=IMG[name];ctx.drawImage(im,x-s/2,y-s/2,s,s);return}
 ctx.fillStyle=full?'#e63946':'#cdb48c';ctx.fillRect(x-s*.33,y-s*.33,s*.66,s*.66);
}
const BRN='#5a3a20';
function drawCard(p,x,y,w,h){const shk=p.hT>0&&!RM?Math.sin(T*90)*p.hT*10:0;x+=shk;ctx.globalAlpha=p.out?.5:1;const R=h*.34,c=PC[p.i];
 ctx.fillStyle='#2a3a3a30';rr(x+1,y+6,w,h,R);ctx.fill();ctx.fillStyle='#cdb48c';rr(x,y+3,w,h,R);ctx.fill();
 ctx.fillStyle=clayTex();rr(x,y,w,h,R);ctx.fill();const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#ffffff70');g.addColorStop(.4,'#ffffff00');g.addColorStop(1,'#8a6a3a22');ctx.fillStyle=g;rr(x,y,w,h,R);ctx.fill();
 const pr=h*.36,pcx=x+h*.5,pcy=y+h/2;ctx.fillStyle=shade(c,-.3);ctx.beginPath();ctx.arc(pcx,pcy+2,pr,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(pcx,pcy,pr,0,7);ctx.fill();
 const fk=p.out||p.hT>0||p.dead?1:p.kT>0?2:0,fn=`face_${p.row??p.i}_${fk}`;
 if(p.appearance){
  ctx.save();ctx.beginPath();ctx.arc(pcx,pcy,pr,0,7);ctx.clip();
  workshopArt.paint(ctx,p.appearance,pcx,pcy+pr*1.4,pr*2.85,{front:true,frame:fk===1?5:0});ctx.restore();
 }else if(true){const b=fk===2&&!RM?1+Math.sin(T*18)*.07*Math.min(1,p.kT*2):1;ctx.save();ctx.beginPath();ctx.arc(pcx,pcy,pr-1,0,7);ctx.clip();ctx.translate(pcx,pcy+pr*.2);ctx.scale(b,b);kit.heroHead(ctx,heroOf(p),0,0,pr*1.9,['normal','scared','laugh'][fk],T);ctx.restore()}
 else if(ok(fn)){const im=IMG[fn],fh=pr*1.75,fw=fh*im.naturalWidth/im.naturalHeight,b=fk===2&&!RM?1+Math.sin(T*18)*.07*Math.min(1,p.kT*2):1;ctx.save();ctx.beginPath();ctx.arc(pcx,pcy,pr-1,0,7);ctx.clip();ctx.translate(pcx,pcy+pr*.12);ctx.scale(b,b);ctx.drawImage(im,-fw/2,-fh/2,fw,fh);ctx.restore()}
 const compact=w<h*2.65,tx=x+h*.92,nm=game.kind==='online'?(p.i===meI()?'Sen':pname(p)):p.human&&!two()?'Sen':pname(p);ctx.fillStyle=BRN;ctx.font=`700 ${Math.round(h*.27)}px "Baloo 2",system-ui,sans-serif`;ctx.textAlign='left';ctx.textBaseline='middle';
 if(!compact)ctx.fillText(nm,tx,y+h*.31,Math.max(12,w-h*1.95));
 const ml=p.dummy||p.lives>9?0:Math.max(p.lives,game.kind==='camp'?(CAMP[game.lvl].lives||3):game.lives||cfg.lives),hs=h*.27;
 if(ml&&ml<=3&&!compact){for(let l=0;l<ml;l++)heart(tx+hs*.55+l*hs*1.12,y+h*.7,hs,l<p.lives)}
 else if(ml){heart(tx+hs*.55,y+h*.7,hs,true);ctx.fillStyle=BRN;ctx.font=`700 ${Math.round(h*.25)}px "Baloo 2",system-ui,sans-serif`;ctx.fillText('×'+p.lives,tx+hs*1.2,y+h*.72)}
 const d=Math.round(p.dmg),bump=p.hT>0&&!RM?1+p.hT*.25:1;ctx.save();ctx.translate(x+w-h*.14,y+h*(compact?.29:.5));ctx.scale(bump,bump);ctx.textAlign='right';ctx.textBaseline='middle';
 ctx.font=`800 ${Math.round(h*(compact?.34:.44))}px "Baloo 2",system-ui,sans-serif`;const txt=p.out?'×':d+'%';ctx.fillStyle=d<20?BRN:dmgCol(d);ctx.fillText(txt,0,0,Math.max(23,w-h*.95));ctx.restore();
 if(p.wp!=='pistol'&&ok('w_'+p.wp)&&!p.out){const im=IMG['w_'+p.wp],wh=h*.4,ww=wh*im.naturalWidth/im.naturalHeight,timed=Number.isFinite(p.weaponTime),cwid=ww+(timed?65:p.ammo!==Infinity?30:12),cx0=x+h*.7,cy=y+h+7;
  ctx.fillStyle='#cdb48c';rr(cx0,cy+2,cwid,wh+6,8);ctx.fill();ctx.fillStyle=clayTex();rr(cx0,cy,cwid,wh+6,8);ctx.fill();workshopArt.drawWeapon(ctx,im,cx0+5,cy+3,ww,wh,p.loadout?.[p.wp]?.skin);
  if(p.ammo!==Infinity){ctx.fillStyle=BRN;ctx.font='700 12px "Baloo 2",system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(timed?p.ammo+' · '+Math.ceil(p.weaponTime)+' sn':p.ammo,cx0+ww+9,cy+3+wh/2)}}
 ctx.globalAlpha=1}
function shade(hex,k){const n=parseInt(hex.slice(1),16),f=v=>clamp(Math.round(k<0?v*(1+k):v+(255-v)*k),0,255);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
function drawHud(){
 const n=P.length,y=SA.t+8,h=clamp(ch*.1,36,48),gap=8;
 const left=SA.l+8,right=cw-SA.r-8,middle=cw/2,reserve=28;
 const half=Math.min(middle-reserve-left,right-middle-reserve);
 const slots=Math.ceil(n/2),pw=Math.min(h*3.55,(half-gap*(slots-1))/slots);
 P.forEach((p,k)=>drawCard(p,k<slots?left+k*(pw+gap):right-(n-k)*pw-(n-k-1)*gap,y,pw,h));
 let fy=y+h+18;
 if(game.time){
  const left=Math.max(0,Math.ceil(game.time-game.clock));
  ctx.fillStyle=left<=10?'#e63946':CREAM;rr(middle-34,fy-14,68,28,12);ctx.fill();
  ctx.fillStyle=left<=10?'#fff':BRN;ctx.font='800 18px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),middle,fy);
  fy+=28;
 }
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='700 12px "Baloo 2",system-ui,sans-serif';
 feed.forEach((f,k)=>{ctx.globalAlpha=clamp(f.l,0,1);const sl=RM?0:(1-Math.min(1,(3.5-f.l)*5))*-20,tw=ctx.measureText(f.t).width+22,ty=fy+k*25+sl;
  ctx.fillStyle='#cdb48c';rr(cw/2-tw/2,ty+2,tw,22,11);ctx.fill();ctx.fillStyle=clayTex();rr(cw/2-tw/2,ty,tw,22,11);ctx.fill();ctx.fillStyle=BRN;ctx.fillText(f.t,cw/2,ty+15)});ctx.globalAlpha=1}
function btn(b,r,kind,on,col,hl){
 const y=b.y+(on?4:0),name=kind==='jump'?'btn_jump':'btn_fire',size=r*(on?1.92:2);
 if(hl||col){
  ctx.strokeStyle=hl?CREAM:col;ctx.lineWidth=4;ctx.beginPath();ctx.arc(b.x,y,r+5,0,7);ctx.stroke();
 }
 if(ok(name)){ctx.drawImage(IMG[name],b.x-size/2,y-size/2,size,size);return}
 ctx.fillStyle=kind==='jump'?'#f3c13a':'#e63946';ctx.beginPath();ctx.arc(b.x,y,r,0,7);ctx.fill();
 ctx.fillStyle=INK;ctx.font=`700 ${r}px "Baloo 2",system-ui,sans-serif`;
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(kind==='jump'?'↑':'✦',b.x,y);
}
function drawControls(){const L=layout(),tp=two()&&state!=='layout',ts=tut&&tut.step<TUT.length?tut.step:-1;
 L.forEach((c,i)=>{btn(c.jump,c.r,'jump',inp[i].jump,tp&&PC[i],ts===1||ts===2);btn(c.fire,c.r*1.15,'fire',inp[i].fire,tp&&PC[i],ts===3);
  if(state==='layout')return;
  let st=null;for(const t of touches.values())if(t.p===i&&t.kind==='stick')st=t;const R=c.r*1.3;
  const ox=st?st.ox:(c.zone[0]+c.zone[1])/2,oy=st?st.oy:ch-SA.b-R-24;
  if(ts===0){const s=1+.1*Math.sin(performance.now()/160);ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(ox,oy,R*1.2*s,0,7);ctx.stroke()}
  const kx=st?ox+clamp(st.x-ox,-R,R):ox,ky=st?oy+clamp(st.y-oy,-R,R):oy,kc=tp?PC[i]:PC[0];ctx.globalAlpha=st?.95:.6;
  ctx.fillStyle='#ffffff2e';ctx.beginPath();ctx.arc(ox,oy,R,0,7);ctx.fill();ctx.strokeStyle='#ffffffc8';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#b89c70';ctx.beginPath();ctx.arc(kx,ky+4,R*.46,0,7);ctx.fill();ctx.fillStyle=clayTex();ctx.beginPath();ctx.arc(kx,ky,R*.46,0,7);ctx.fill();
  if(tp){ctx.fillStyle=kc;ctx.beginPath();ctx.arc(kx,ky,R*.15,0,7);ctx.fill()}ctx.fillStyle='#ffffffc0';ctx.beginPath();ctx.ellipse(kx-R*.16,ky-R*.2,R*.13,R*.07,-.6,0,7);ctx.fill();ctx.globalAlpha=1})}
function banner(txt,sub,y){ctx.font='700 17px "Baloo 2",system-ui,sans-serif';const w=Math.min(cw-24,Math.max(ctx.measureText(txt).width,sub?ctx.measureText(sub).width*.8:0)+40),x=cw/2-w/2,h=sub?56:40;
 ctx.fillStyle=INK;rr(x,y+3,w,h,14);ctx.fill();ctx.fillStyle=CREAM;rr(x,y,w,h,14);ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
 ctx.fillStyle=INK;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,cw/2,y+(sub?20:20));if(sub){ctx.font='600 13px "Baloo 2",system-ui,sans-serif';ctx.fillText(sub,cw/2,y+40)}}
function big(txt,col,sc,al,rot){ctx.save();ctx.translate(cw/2,ch*.45);ctx.scale(sc||1,sc||1);ctx.rotate(rot||0);ctx.globalAlpha=al==null?1:clamp(al,0,1);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`800 ${txt.length>3?Math.min(64,cw/10):110}px "Baloo 2",system-ui,sans-serif`;
 ctx.lineWidth=10;ctx.lineJoin='round';ctx.strokeStyle=INK;ctx.strokeText(txt,0,6);ctx.strokeText(txt,0,0);ctx.fillStyle=col;ctx.fillText(txt,0,0);ctx.restore()}
const backOut=k=>{const c=1.70158;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)};
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);
 if(state==='intro'){drawIntro();return}
 drawBg();
 if(state==='menu'){if(demo&&!menuOpen){drawWorld(P,bullets,booms,crates);drawFg()}return}
 if(state==='layout'){drawWorld([],[],[],[]);drawControls();return}
 if(state==='replay'){const f=rp.f[Math.min(rp.f.length-1,rp.i|0)];f.L.forEach((l,k)=>{plats[k].x=l[0];plats[k].y=l[1]});
  const v=f.P.find(p=>p.i===rp.vi);if(v&&!v.dead){rp.fx=clamp(v.x,0,W);rp.fy=clamp(v.y,0,H)}
  drawWorld(f.P,f.B,f.O,f.C);drawFg();const bh=ch*.09*Math.min(1,rp.i/12);ctx.fillStyle='#000';ctx.fillRect(0,0,cw,bh);ctx.fillRect(0,ch-bh,cw,bh);
  const vg=ctx.createRadialGradient(cw/2,ch/2,ch*.3,cw/2,ch/2,Math.hypot(cw,ch)*.6);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#000a');ctx.fillStyle=vg;ctx.fillRect(0,0,cw,ch);
  if(Math.floor(performance.now()/500)%2)ctx.fillStyle='#e63946';else ctx.fillStyle='#e6394655';ctx.beginPath();ctx.arc(SA.l+70,SA.t+30,8,0,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='800 22px "Baloo 2",system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('Son düşüş',SA.l+86,SA.t+31);
  ctx.font='600 13px "Baloo 2",system-ui,sans-serif';ctx.fillText('Geçmek için dokun',SA.l+86,SA.t+52);return}
 drawWorld(P,bullets,booms,crates);drawFg();drawOffscreen();drawControls();drawHud();
 if(tut&&tut.step<TUT.length)banner(TUT[tut.step],'Adım '+(tut.step+1)+' / '+TUT.length,SA.t+72);
 if(tut&&tut.step>=TUT.length)big('Harika!','#f3c13a');
 if(state==='count'){const fr=stT-Math.floor(stT),k=1-fr;if(FX())rays(cw/2,ch*.45,Math.max(cw,ch),16,T*.6,'#fff6e214');
  big(String(Math.ceil(stT)),['#f3c13a','#ff8a5b','#e63946'][Math.ceil(stT)-1]||'#f3c13a',RM?1:.4+.6*backOut(Math.min(1,k*4))+k*.15,fr*3,RM?0:(1-Math.min(1,k*4))*-.3)}
 if(state==='play'&&game.clock<.9&&!tut){const k=game.clock;if(FX()){ctx.globalAlpha=clamp(1-k/.9,0,1);rays(cw/2,ch*.45,Math.max(cw,ch),20,k*2,'#fff6e230');ctx.globalAlpha=1}
  big('Savrul!','#f3c13a',RM?1:.3+.7*backOut(Math.min(1,k/.3))+k*.2,(.9-k)*4,-.06)}
 if(state==='ending'&&game.timeout)big('Süre doldu','#f3c13a')
 if(irisT>0&&P[meI()]){const k=1-irisT/.7,e=k*k*(3-2*k),r=Math.hypot(cw,ch)*e;ctx.fillStyle=INK;ctx.beginPath();ctx.rect(0,0,cw,ch);ctx.arc(ax+P[meI()].x*as,ay+(P[meI()].y-30)*as,r,0,7,true);ctx.fill('evenodd')}
 if(flashA>0){ctx.fillStyle='#fff';ctx.globalAlpha=flashA;ctx.fillRect(0,0,cw,ch);ctx.globalAlpha=1}}

/* ---------- flow ---------- */
function matchEnd(){if(state==='over')return;if(game.kind==='online'){onlineMatchEnd();return}state='over';$('menuB').textContent='Menü';$('again').disabled=false;$('again').hidden=false;$('pz').hidden=true;document.body.classList.remove('playing');
 const eR=$('eR'),eD=$('eD');eR.hidden=eD.hidden=true;eR.textContent=eD.textContent='';
 const again=$('again');let w;
 if(tut){$('eT').textContent='Eğitim tamam!';$('eT').style.color=INK;$('eS').textContent='Artık hazırsın. Hızlı bir maçla dene.';$('eB').textContent='';$('podrow').hidden=true;$('badges').hidden=true;$('eC').hidden=true;
  again.textContent='Hızlı maç';again.onclick=()=>startGame('quick');$('end').hidden=false;confetti();return}
 $('podrow').hidden=false;$('badges').hidden=false;
 const byLives=L=>L.slice().sort((a,b)=>b.lives-a.lives||a.dmg-b.dmg)[0];
 if(game.timeout)w=byLives(P);else if(!two()&&P[0].out)w=byLives(P.slice(1));else w=P.find(p=>!p.out)||byLives(P);
 const youWon=w===P[0]&&!two();
 if(w.human)cheer(w.appearance?.cheer);
 $('eT').textContent=two()?pname(w)+' kazandı!':youWon?'Kazandın!':pname(w)+' kazandı';$('eT').style.color=PC[w.i];
 $('eS').textContent=(game.kind==='camp'?'Bölüm '+(game.lvl+1)+': '+CAMP[game.lvl].n:'')+(game.timeout?(game.kind==='camp'?' · ':'')+'Süre doldu':'');
 daily('play',1);if(!two()&&P[0].ko>=3)daily('multi',1);if(youWon){daily('win',1);if(P[0].falls===0)daily('flawless',1);if(game.diff===2&&game.kind!=='camp')daily('win_hard',1);if(game.kind==='camp')daily('camp',1);if(game.time)daily('win_timed',1)}
 const campFirst=game.kind==='camp'&&game.lvl>=prog.camp;showCoins(matchCoins(P[0],youWon,campFirst));
 if(!two()){prog.xp=(prog.xp||0)+20+(youWon?30:0)+Math.min(10,P[0].ko)*5;if(youWon)prog.wins=(prog.wins||0)+1;saveProg()}
 if(game.kind==='camp'){const L=CAMP[game.lvl];
  if(youWon){const before=unlocked();prog.camp=Math.max(prog.camp,game.lvl+1);saveProg();
   if(L.reward!=null&&!before.has(L.reward)){const im=document.createElement('img');im.src=kit.url('hface_'+L.reward+'_laugh');im.alt='';eR.append(im,'Yeni karakter açıldı: '+kit.HEROES[L.reward].n);eR.hidden=false}
   const nx=game.lvl+1<CAMP.length;again.textContent=nx?'Sonraki bölüm':'Tekrar oyna';again.onclick=()=>startGame('camp',nx?game.lvl+1:game.lvl)}
  else{again.textContent='Tekrar dene';again.onclick=()=>startGame('camp',game.lvl)}}
 else{again.textContent='Rövanş';again.onclick=()=>startGame(game.kind)}
 if(dailyJustDone.length){eD.append('Günlük görev tamam: '+dailyJustDone.join(' · ')+' · Seri: '+prog.streak.n+' gün');eD.hidden=false}
 const tb=$('eB');tb.textContent='';const order=P.slice().sort((a,b)=>(b===w)-(a===w)||b.ko-a.ko||a.falls-b.falls);podium(order);
 const bg=$('badges');bg.textContent='';const chip=(txt,cls,c,med)=>{const e=document.createElement('span');if(cls)e.className=cls;if(med){const im=document.createElement('img');im.src='assets/med_'+med+'.webp';im.alt='';e.append(im)}if(c){const d=document.createElement('i');d.className='dot';d.style.background=c;d.style.margin='0';e.append(d)}e.append(txt);bg.append(e)};
 const nm=p=>p.human&&!two()?'Sen':pname(p);
 {const pl=$('plist');pl.textContent='';order.forEach((p,k)=>{const r=document.createElement('div');if(k===0)r.className='win';r.style.setProperty('--i',k);const im=document.createElement('img');im.src=faceUrl(p,k===0?2:p.out?1:0);im.alt='';const sm=document.createElement('small');sm.textContent=p.ko+' KO · '+p.falls+' düşüş';r.append(im,(k+1)+'. '+nm(p),sm);pl.append(r)})}
 const top=P.slice().sort((a,b)=>b.ko-a.ko)[0];if(top.ko>0)chip('En çok düşüren: '+nm(top),'gold',null,'ko');
 const clean=P.filter(p=>p.falls===0);if(clean.length&&clean.length<P.length)chip('Hiç düşmeyen: '+clean.map(nm).join(', '),'gold',null,'safe');
 const most=P.slice().sort((a,b)=>b.falls-a.falls)[0];if(P.length>2&&most.falls>1)chip('En çok düşen: '+nm(most),null,null,'dizzy');
 order.forEach(p=>{const tr=document.createElement('tr');
  const td=(v,c)=>{const e=document.createElement('td');if(c)e.className=c;e.textContent=v;tr.append(e);return e};
  const n=td('');const d=document.createElement('span');d.className='dot';d.style.background=PC[p.i];n.append(d,pname(p)+(p.human&&!two()?' (sen)':''));
  td(p.ko,'n');td(p.falls,'n');tb.append(tr)});
 $('end').hidden=false;again.focus({preventScroll:true});if(youWon||two())confetti()}
let podO=null;
function podium(order){podO=order;const t0=performance.now();const f=()=>{if($('end').hidden||!podO)return;drawPod((performance.now()-t0)/1000);requestAnimationFrame(f)};requestAnimationFrame(f)}
function drawPod(t){const c=$('pod'),r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width)return;
 if(c.width!==Math.round(r.width*d)){c.width=Math.round(r.width*d);c.height=Math.round(r.height*d)}const g=c.getContext('2d'),W2=r.width,H2=r.height;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W2,H2);
 const n=podO.length,im=IMG.podium,base=H2-4;if(!ok('podium'))return;const ar=im.naturalWidth/im.naturalHeight;
 const ph=Math.min((H2-8)/1.62,W2*(n>3?.74:.94)/ar),pw=ph*ar,sc=ph*.6/(CCH-38),charH=(CCH-38)*sc,px=(W2-pw)/2-(n>3?W2*.1:0),py=base-ph;
 g.drawImage(im,px,py,pw,ph);
 const POS=[[.496,.12],[.158,.33],[.837,.46]];g.textAlign='center';g.textBaseline='middle';
 podO.forEach((p,rank)=>{let cx,cy,lx;if(rank<3){cx=px+POS[rank][0]*pw;cy=py+POS[rank][1]*ph;lx=cx}else{cx=px+pw+Math.min(charH*.9,(W2-px-pw)/2);cy=base;lx=cx}
  const hop=rank===0&&!RM?Math.abs(Math.sin(t*4))*8:0,fr=rank===0?(hop>5?3:0):rank===n-1&&n>1?5:0;cy-=hop;
  g.fillStyle='#2a211833';g.beginPath();g.ellipse(cx,cy+hop,22*sc*2*(1-hop/40),5,0,0,7);g.fill();
  if(p.appearance){const dance=rank===0&&workshopArt.CHEER_WORDS[p.appearance.cheer];workshopArt.paint(g,p.appearance,cx,cy+2+(dance?hop:0),charH,dance?{frame:0,time:t,yaw:0,cheer:p.appearance.cheer,cheerTime:t,bubble:true}:{frame:fr,time:t,front:true})}
  else{kit.hero(g,heroOf(p),cx,cy+2+hop,charH*1.15,{time:t,pose:rank===0?'cheer':rank===n-1&&n>1?'dizzy':'idle',expr:rank===0?'laugh':rank===n-1&&n>1?'dizzy':'normal'});
   if(rank===0){const age=t%2.4;if(age<1.6)workshopArt.bubble(g,cx+charH*.2,cy-charH*1.05,'Kazandım!',.7,age,W2-6)}}
  if(rank===0&&!RM){for(let k=0;k<5;k++){const a=t*1.5+k*1.2566,rr2=charH*.9;g.globalAlpha=.6+.4*Math.sin(t*5+k);star2(g,cx+Math.cos(a)*rr2,cy-charH*.6+Math.sin(a)*rr2*.35,6,2.5,'#f3c13a')}g.globalAlpha=1}
})}
function star2(g,x,y,R1,R2,c){g.fillStyle=c;g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?R2:R1;g[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill();g.strokeStyle=INK;g.lineWidth=1.2;g.stroke()}
function pause(){if(!['play','count','ending'].includes(state))return;clearInput();if(game.kind==='online'){$('restart').hidden=true;$('quit').textContent='Odadan çık';$('pause').hidden=false;return}$('restart').hidden=false;$('quit').textContent='Menü';saved=state;state='paused';$('pause').hidden=false}
const SCREENS=['menu','custom','camp','set','atelier','events','online','pause','end','heroes'];
let menuOpen=false;
function hideAll(){menuOpen=false;SCREENS.forEach(s=>$(s).hidden=true)}
function show(id){hideAll();$(id).hidden=false;menuOpen=id==='menu'||id==='atelier';refresh();if(menuOpen||id==='camp'||id==='custom'||id==='set'||id==='online'||id==='heroes'){state='menu';document.body.classList.remove('playing');$('pz').hidden=true;$('lay').hidden=true;if(!demo&&!menuOpen)startDemo()}}
function enterMenu(){const it=$('intro');if(state!=='intro'||loaded<FILES.length||it.classList.contains('out'))return;audio();sfx.go();it.classList.add('out');
 show('menu');$('quick').focus({preventScroll:true});setTimeout(()=>{it.hidden=true},RM?0:460)}
$('intro').addEventListener('click',enterMenu);
function confetti(){if(!FX())return;const box=$('cf');box.textContent='';for(let k=0;k<70;k++){const i=document.createElement('i');
  i.style.cssText=`left:${Math.random()*100}%;background:${COL[k%4]};--d:${rnd(1.8,3.4)}s;--w:${rnd(0,.8)}s;--dx:${rnd(-120,120)}px;--r:${rnd(360,1080)}deg;width:${rnd(7,12)}px`;box.append(i)}
 setTimeout(()=>{box.textContent=''},4600)}
$('pz').addEventListener('click',pause);
$('res').addEventListener('click',()=>{$('pause').hidden=true;if(game.kind==='online')return;if(saved==='ending'){state='ending'}else{state='count';stT=3;sfx.beep()}});
$('restart').addEventListener('click',()=>startGame(game.kind,game.lvl));
$('quit').addEventListener('click',()=>{if(game.kind==='online'){$('pause').hidden=true;onlineLeave();return}show('menu')});$('menuB').addEventListener('click',()=>show('menu'));
$('quick').addEventListener('click',()=>startGame('quick'));$('go').addEventListener('click',()=>startGame('custom'));
$('toCamp').addEventListener('click',()=>{audio();openBook()});$('toCustom').addEventListener('click',()=>{audio();show('custom')});
$('toSet').addEventListener('click',()=>{audio();show('set')});$('toEvents').addEventListener('click',()=>{audio();show('events')});
$('toAtelier').addEventListener('click',()=>{
 show('atelier');window.SavrulAtelier.open(cheer);
 $('atelier').querySelector('[data-atelier-tab]').focus({preventScroll:true});
});$('toTut').addEventListener('click',()=>startGame('tut'));
const openHeroes=()=>{audio();HS.sel=null;HS.expr='normal';show('heroes');heroesUI()};$('toHeroes').addEventListener('click',openHeroes);$('toHeroes2').addEventListener('click',openHeroes);
const atelierTab=tb=>{audio();show('atelier');window.SavrulAtelier.open(cheer);const b=$('atelier').querySelector('[data-atelier-tab="'+tb+'"]');if(b){b.click();b.focus({preventScroll:true})}};
$('toWeapons').addEventListener('click',()=>atelierTab('weapons'));$('mCoinPlus').addEventListener('click',()=>atelierTab('coins'));
$('hPick').addEventListener('click',()=>{const h=HS.sel;if(!heroOk(h))return;if(h==='atelier'&&cfg.hero0==='atelier'){atelierTab('character');return}cfg.hero0=h;saveCfg();sfx.pick();heroesUI();refresh()});
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>show('menu')));
$('fs').addEventListener('click',async()=>{try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape').catch(()=>{})}else await document.exitFullscreen()}catch(e){$('fs').disabled=true;$('fs').title='Tam ekran desteklenmiyor'}});
$('sndB').addEventListener('click',()=>{cfg.music=cfg.music?0:1;cfg.sfx=cfg.music;saveCfg();if(cfg.music)audio();else musicStop();refresh()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(game.kind!=='online')pause()}});
addEventListener('blur',clearInput);
$('force').addEventListener('click',()=>document.body.classList.add('force'));
$('editLay').addEventListener('click',()=>{hideAll();demo=false;buildMap(0);P=[];tut=null;game.kind='quick';cfg.mode=cfg.mode;state='layout';cam.x=W/2;cam.y=H/2;cam.z=1;applyCam();$('lay').hidden=false});
$('layReset').addEventListener('click',()=>{cfg.lay=null;saveCfg()});
$('layDone').addEventListener('click',()=>{saveCfg();$('lay').hidden=true;show('set')});

/* ---------- menus ---------- */
for(const [index,level] of [{n:'Rastgele'},...MAPS].entries()){
 const button=document.createElement('button');button.type='button';button.dataset.v=index-1;
 if(level.bg){
  const preview=document.createElement('img');preview.src=kit.url(level.bg);preview.alt='';
  preview.loading='lazy';preview.decoding='async';button.append(preview);
 }
 button.append(level.n);$('map-options').append(button);
}
document.querySelectorAll('.seg[data-key]').forEach(el=>{const key=el.dataset.key,num='num' in el.dataset;
 el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{cfg[key]=num?+b.dataset.v:b.dataset.v;saveCfg();
  if(key==='saver')resize();if(key==='music'){if(cfg.music){audio()}else musicStop()}refresh()}))});
function hatUI(id,key){const el=$(id),un=unlocked();el.textContent='';key=key==='hat0'?'hero0':'hero1';
 const lockAt=h=>{const i=CAMP.findIndex(L=>L.reward===h);return i<0?'':' · '+(i+1)+'. bölümde açılır'};
 ['atelier',...HERO_IDS].forEach(h=>{const b=document.createElement('button');b.type='button';const open=heroOk(h,un),nm=h==='atelier'?'Atölyem':kit.HEROES[h].n;
  b.setAttribute('aria-label',nm+(open?'':' (kilitli'+lockAt(h)+')'));b.title=nm+(open?'':lockAt(h));
  const im=document.createElement('img');im.src=h==='atelier'?'assets/face_0_2.webp':kit.url('hface_'+h+'_normal');im.alt='';b.append(im);
  if(!open){b.disabled=true;const l=document.createElement('img');l.src='assets/lock.webp';l.alt='';l.className='lk';b.append(l)}
  b.classList.toggle('on',(cfg[key]||'cap')===h);b.addEventListener('click',()=>{cfg[key]=h;saveCfg();refresh()});el.append(b)})}
let selLv=null,flipping=false;
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function levelsUI(){const el=$('levels');el.textContent='';if(selLv==null)selLv=Math.min(prog.camp,CAMP.length-1);
 CAMP.forEach((L,i)=>{const b=mk('button','ltab'+(i<prog.camp?' done':'')+(i>prog.camp?' lock':'')+(i===selLv?' sel':''));b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',i===selLv);
  b.setAttribute('aria-label','Bölüm '+(i+1)+': '+L.n+(i>prog.camp?' (kilitli)':'')+(i<prog.camp?' (geçildi)':''));b.append(mk('span','',i+1));
  b.addEventListener('click',()=>turn(i));el.append(b)});
 const cp=$('cvProg');if(cp)cp.textContent=Math.min(prog.camp,CAMP.length)+' / '+CAMP.length+' bölüm';lvInfo()}
function lvInfo(){const i=selLv,L=CAMP[i],done=i<prog.camp,lock=i>prog.camp,A=$('lvArt'),T=$('lvInfo');A.textContent='';T.textContent='';
 const ch=mk('div','chap');ch.append(mk('span','','Bölüm'),mk('b','',i+1),mk('small','',MAPS[L.map].n));
 const ph=mk('div','photo'+(lock?' lk':''));const im=mk('img');im.src=kit.url(MAPS[L.map].bg);im.alt=MAPS[L.map].n;ph.append(im);
 if(done)ph.append(mk('span','stamp','Geçildi'));
 if(lock){const k=mk('div','lkb'),li=mk('img');li.src='assets/lock.webp';li.alt='';k.append(li,'Kilitli');ph.append(k)}
 const pv=mk('button','pgbtn prev','‹');pv.type='button';pv.setAttribute('aria-label','Önceki sayfa');pv.disabled=i===0;pv.addEventListener('click',()=>turn(i-1));
 A.append(ch,ph,mk('h3','ttl',L.n),pv);
 const ul=mk('ul','rules'+(done?' ok':''));
 const R=[L.bots+(L.bots>1?' rakibi':' rakibi')+' düşür',(L.lives||3)+' can','Zorluk: '+['Kolay','Orta','Zor'][L.diff],MAPS[L.map].n];
 const X=[];if(L.wp)X.push('Silah: '+WP[L.wp].n);if(L.speed)X.push('Hız ×'+L.speed);if(L.grav)X.push('Düşük yerçekimi');if(L.knock)X.push('Vuruş ×'+L.knock);
 R.forEach(t=>ul.append(mk('li','',t)));X.forEach(t=>ul.append(mk('li','x',t)));
 T.append(mk('h3','gh','Görev'),mk('p','gd',L.d),ul);
 if(L.reward!=null){const r=mk('div','rwd'),ri=mk('img');ri.src=kit.url('hface_'+L.reward+'_laugh');ri.alt='';const tx=mk('span');tx.append((unlocked().has(L.reward)?'Kazanıldı: ':'Ödül: '),mk('b','',kit.HEROES[L.reward].n+' karakteri'));r.append(ri,tx);T.append(r)}
 const go=mk('button','big',lock?'Önce '+i+'. bölümü geç':done?'Tekrar oyna':'Oyna');go.type='button';go.disabled=lock;if(L.reward==null)go.style.marginTop='auto';
 go.addEventListener('click',()=>{if(!lock&&!flipping)startGame('camp',i)});
 const nx=mk('button','pgbtn next','›');nx.type='button';nx.setAttribute('aria-label','Sonraki sayfa');nx.disabled=i===CAMP.length-1;nx.addEventListener('click',()=>turn(i+1));
 T.append(go,nx)}
const flat=()=>RM;let vert=false;
function fitBook(){const c=$('camp'),w=innerWidth,h=innerHeight;vert=w/h<1.05;c.classList.toggle('vert',vert);
 const t=Math.max(SA.t,0),bw=vert?380:760,bh=vert?640:340,aw=w-SA.l-SA.r-(vert?60:96),ah=h-t-SA.b-(vert?96:56);
 const k=Math.max(.3,Math.min(aw/bw,ah/bh,1.5)),st=$('bscale').style;st.setProperty('--bs',k);st.setProperty('--bx',(vert?-10:-12)*k+'px');st.setProperty('--by',(vert?26:14)*k+'px')}
addEventListener('resize',()=>{if(!$('camp').hidden)fitBook()});
function ghost(pg,cls){const c=pg.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.setAttribute('aria-hidden','true');if(cls)c.classList.add(cls);return c}
function place(el,pg){Object.assign(el.style,{left:pg.offsetLeft+'px',top:pg.offsetTop+'px',width:pg.offsetWidth+'px',height:pg.offsetHeight+'px'})}
function turn(to){if(flipping||to===selLv||to<0||to>=CAMP.length)return;audio();
 const book=$('book'),fw=to>selLv;if(flat()||!book.offsetWidth||!book.animate){selLv=to;levelsUI();return}
 const A=$('lvArt'),T=$('lvInfo'),mv=fw?T:A,st=fw?A:T,oldMv=ghost(mv),oldSt=ghost(st);
 selLv=to;levelsUI();const nb=ghost(st,'bk');
 const leaf=mk('div','leaf'),g=mk('div','ghost'),sh=mk('i','shade');place(leaf,mv);place(g,st);g.append(oldSt);
 const gap=vert?(T.offsetTop-A.offsetTop-A.offsetHeight)/2:(T.offsetLeft-A.offsetLeft-A.offsetWidth)/2;
 leaf.style.transformOrigin=vert?(fw?'50% '+(-gap)+'px':'50% calc(100% + '+gap+'px)'):(fw?(-gap)+'px 50%':'calc(100% + '+gap+'px) 50%');leaf.append(oldMv,nb,sh);book.append(g,leaf);flipping=true;
 const R=vert?'rotateX':'rotateY',d=(fw?-1:1)*(vert?-1:1);
 const an=leaf.animate([{transform:'perspective(1800px) '+R+'(0deg)'},{transform:'perspective(1800px) '+R+'('+90*d+'deg) translateZ(1px)',offset:.5},{transform:'perspective(1800px) '+R+'('+180*d+'deg)'}],{duration:620,easing:'cubic-bezier(.45,.05,.4,1)'});
 sh.animate([{opacity:0},{opacity:1},{opacity:0}],{duration:620});
 an.onfinish=an.oncancel=()=>{leaf.remove();g.remove();flipping=false}}
let bookBusy=false;
function bookAnim(open){const w=$('bwrap'),c=$('cover'),b=$('book');
 if(flat()||!w.animate){c.style.display='none';w.classList.remove('shut');return Promise.resolve()}
 bookBusy=true;c.style.display='';w.classList.add('shut');const N=12,ck=[],bk=[];
 for(let k=0;k<=N;k++){const t=k/N,ang=180*t,ext=Math.max(0,-Math.cos(ang*Math.PI/180)),cut='calc('+(50-50*ext)+'% - '+(ext>0?2:0)+'px)';
  ck.push({transform:'perspective(2200px) '+(vert?'rotateX('+ang+'deg)':'rotateY('+(-ang)+'deg)'),offset:t});
  bk.push({clipPath:vert?'inset('+cut+' -60px -60px -60px)':'inset(-60px -60px -60px '+cut+')',offset:t})}
 if(!open){ck.reverse().forEach((f,k)=>f.offset=k/N);bk.reverse().forEach((f,k)=>f.offset=k/N)}
 const o={duration:760,easing:'cubic-bezier(.5,.05,.35,1)',fill:'both'},sh=vert?'translateY(-25%)':'translateX(-25%)';
 const sl=w.animate(open?[{transform:sh+' translateY(30px) scale(.86)',opacity:0,offset:0},{transform:sh+' scale(.96)',opacity:1,offset:.3},{transform:'none',opacity:1}]
  :[{transform:'none',opacity:1},{transform:sh+' scale(.96)',opacity:1,offset:.75},{transform:sh+' translateY(30px) scale(.86)',opacity:0}],{duration:open?1150:1050,easing:'ease-in-out',fill:'both'});
 const del=open?380:0,ca=c.animate(ck,{...o,delay:del}),ba=b.animate(bk,{...o,delay:del});
 return sl.finished.then(()=>{if(open){c.style.display='none';w.classList.remove('shut');ca.cancel();ba.cancel();sl.cancel()}bookBusy=false}).catch(()=>{bookBusy=false})}
function openBook(){if(bookBusy)return;selLv=null;show('camp');fitBook();bookAnim(true)}
function closeBook(){if(bookBusy)return;if(flat()){show('menu');return}bookAnim(false).then(()=>{show('menu');const w=$('bwrap');w.getAnimations().forEach(a=>a.cancel());$('cover').getAnimations().forEach(a=>a.cancel());$('book').getAnimations().forEach(a=>a.cancel())})}
{let sx=null,sy=0;const bk=$('book');bk.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});
 bk.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)turn(selLv+(dx<0?1:-1))});
 addEventListener('keydown',e=>{if($('camp').hidden||bookBusy)return;if(e.code==='ArrowRight')turn(selLv+1);else if(e.code==='ArrowLeft')turn(selLv-1);else if(e.code==='Escape')closeBook()});
 $('campBack').addEventListener('click',()=>{audio();closeBook()})}
function dailyUI(){ensureDaily();const d=prog.daily,el=$('daily');el.textContent='';let nd=0;
 const st=$('evStreak');if(st)st.textContent=prog.streak.n&&prog.streak.last>=yesterday()?'Seri: '+prog.streak.n+' gün':'';
 d.list.forEach(it=>{const m=DAILY[it.id];if(it.done)nd++;const row=mk('div','daily'+(it.done?' ok':'')),im=mk('img');im.src='assets/ico_daily.webp';im.alt='';
  const box=mk('div');box.style.flex='1';const mt=mk('div','meter'),bar=mk('i');bar.style.width=(it.p/m.n*100)+'%';mt.append(bar);box.append(mk('div','dt',m.t),mt);
  const r=mk('div','num',it.done?'✓':it.p+'/'+m.n),cn=mk('span','coin','+'+m.c);row.append(im,box,cn,r);el.append(row)});
 const all=mk('div','dbonus'+(nd===d.list.length?' ok':''),(nd===d.list.length?'Bonus alındı: ':'Hepsini bitir: ')+'+'+DAILY_BONUS+' Hamur Coin');el.append(all);
 const ep=$('evProg');if(ep){ep.textContent=nd===d.list.length?'✓':nd+'/'+d.list.length;ep.classList.toggle('done',nd===d.list.length)}}
function paintQuick(){const q=$('quick'),pc=Math.round(loaded/FILES.length*100);$('inBar').style.width=pc+'%';$('scBar').style.width=pc+'%';$('scLoad').hidden=loaded>=FILES.length;
 if(loaded>=FILES.length&&$('inGo').hidden){$('inGo').hidden=false;$('inBarW').hidden=true;$('inHint').textContent='veya ekranın herhangi bir yerine dokun'}
 if(loaded<FILES.length){q.disabled=true;$('quickT').textContent='Yükleniyor… '+Math.round(loaded/FILES.length*100)+'%';return}
 q.disabled=false;$('quickT').textContent='Hızlı Başlat';
 $('quickSub').textContent=(cfg.mode==='2p'?'2 oyuncu':cfg.bots+' rakip · '+['Kolay','Orta','Zor'][cfg.diff])+' · '+(cfg.map<0?'Rastgele harita':(MAPS[cfg.map]?.n||'Rastgele harita'))+' · '+cfg.lives+' can'+(cfg.time?' · '+cfg.time/60+' dk':'')}
const xpNeed=l=>100+l*50;
function levelOf(x){let l=1;while(x>=xpNeed(l)){x-=xpNeed(l);l++}return{l,x,need:xpNeed(l)}}
function profileUI(){const L=levelOf(prog.xp||0);$('mLv').style.backgroundImage='url('+kit.url('kico_star')+')';$('mLv').textContent=L.l;$('mXpBar').style.width='calc('+(L.x/L.need*100)+'% - 6px)';$('mXpT').textContent=L.x+' / '+L.need;
 let nm='Savrulcu';try{nm=(store.get('savrul-online',{}).nm||'').trim()||nm}catch(e){}$('mName').textContent=nm;
 let co=0;try{co=workshop.coins()}catch(e){}$('mCoins').textContent=co.toLocaleString('tr-TR');$('mWins').textContent=(prog.wins||0).toLocaleString('tr-TR');
 const av=$('mAv'),g=av.getContext('2d');g.clearRect(0,0,112,112);const h=cfg.hero0==='atelier'||!HERO_IDS.includes(cfg.hero0)?'cap':cfg.hero0;
 if(cfg.hero0==='atelier'){let a=null;try{a=workshop.character(0)}catch(e){}if(a){workshopArt.paint(g,a,56,150,150,{front:true,frame:0,time:0});return}}kit.heroHead(g,h,56,64,92,'grin')}
function refresh(){document.querySelectorAll('.seg[data-key]').forEach(el=>el.querySelectorAll('button').forEach(b=>{const on=String(cfg[el.dataset.key])===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}));
 document.querySelectorAll('[data-ai]').forEach(e=>e.style.display=cfg.mode==='ai'?'':'none');document.querySelectorAll('[data-2p]').forEach(e=>e.style.display=cfg.mode==='2p'?'':'none');
 $('hl0').textContent=cfg.mode==='2p'?'Kırmızının karakteri':'Karakterin';hatUI('h0','hat0');hatUI('h1','hat1');levelsUI();dailyUI();paintQuick();
 profileUI();
 const cp=Math.min(prog.camp,CAMP.length);$('campProg').textContent=cp+'/'+CAMP.length;$('tutTag').hidden=!!prog.tut;$('sndB').classList.toggle('off',!cfg.music);$('sndB').setAttribute('aria-pressed',String(Boolean(cfg.music)))}
document.querySelectorAll('.ico[data-ico]').forEach(e=>{e.style.backgroundImage=`url(assets/ico_${e.dataset.ico}.webp)`});
refresh();

/* ---------- online multiplayer ---------- */
const NET=window.SavrulNet,WPK=Object.keys(WP);
const onCfg=Object.assign({nm:'Oyuncu'+(10+Math.random()*89|0),ch:'cap',wp:'pistol',map:-1,n:4,lives:3,time:0,tab:'host'},store.get('savrul-online',{}));
const saveOn=()=>store.set('savrul-online',onCfg);
let evSeq=0,evLog=[];
function EV(...a){if(!ON||ON.role!=='host'||game.kind!=='online')return;evLog.push([++evSeq,...a]);if(evLog.length>40)evLog.shift()}
const onMsg=t=>{$('onMsg').textContent=t||''};
function chOptions(){const un=unlocked(),o=HERO_IDS.filter(h=>un.has(h)).map(h=>({id:h,t:kit.HEROES[h].n,k:h}));
 {let a=null;try{a=workshop.character(0)}catch(e){}if(a)o.push({id:'w0',t:'Atölyem',a})}return o}
function myProfile(){const o=chOptions(),c=o.find(x=>x.id===onCfg.ch)||o[0],un=unlocked();
 const slot=c.a?+c.id[1]:0,sk={};for(const w of WPK){try{sk[w]=workshop.weapon(slot,w).skin}catch(e){sk[w]='original'}}
 return{nm:onCfg.nm,wp:onCfg.wp,sk,aim:cfg.aim?1:0,ch:c.a?{a:c.a}:{k:c.k}}}
function sanProf(o){o=o&&typeof o==='object'?o:{};
 const nm=String(o.nm||'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]/g,'').trim().slice(0,12)||'Oyuncu';
 const wp=WPK.includes(o.wp)?o.wp:'pistol',sk={},sko=o.sk&&typeof o.sk==='object'?o.sk:{};
 for(const w of WPK)sk[w]=workshop.skins.some(x=>x.id===sko[w])?sko[w]:'original';
 const c=o.ch&&typeof o.ch==='object'?o.ch:{};let ch;
 if(c.a&&typeof c.a==='object'){const a={};for(const [part,g] of Object.entries(workshop.parts))a[part]=g.items.some(it=>it.id===c.a[part])?c.a[part]:g.items[0].id;ch={a}}
 else ch={k:HERO_IDS.includes(c.k)?c.k:HERO_ROW[clamp(Math.floor(+c.r)||0,0,3)]};
 return{nm,wp,sk,aim:o.aim?1:0,ch}}
function paintChar(cv,ch){const g=cv.getContext('2d'),w=cv.width,h=cv.height;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
 if(ch.a){try{workshopArt.paint(g,ch.a,w/2,h*.86,h*.78,{front:true,frame:0,time:0})}catch(e){}return}
 kit.hero(g,ch.k||HERO_ROW[ch.r||0],w/2,h*.95,h*.86,{time:0})}
function onSetupUI(){$('onName').value=onCfg.nm;
 const chs=chOptions();if(!chs.some(c=>c.id===onCfg.ch))onCfg.ch=chs[0].id;
 const ce=$('onChar');ce.textContent='';chs.forEach(c=>{const b=mk('button');b.type='button';b.classList.toggle('on',c.id===onCfg.ch);b.setAttribute('aria-pressed',String(c.id===onCfg.ch));
  const cv=mk('canvas');cv.width=cv.height=68;paintChar(cv,c.a?{a:c.a}:{k:c.k});b.append(cv,c.t);b.addEventListener('click',()=>{onCfg.ch=c.id;saveOn();onSetupUI()});ce.append(b)});
 const we=$('onWp');we.textContent='';WPK.forEach(w=>{const b=mk('button');b.type='button';b.classList.toggle('on',w===onCfg.wp);b.setAttribute('aria-pressed',String(w===onCfg.wp));b.title=WP[w].n;
  const im=mk('img');im.src='assets/w_'+w+'.webp';im.alt='';b.append(im,WP[w].n);b.addEventListener('click',()=>{onCfg.wp=w;saveOn();onSetupUI()});we.append(b)});
 paintChar($('onPrev'),myProfile().ch);
 const seg=(id,vals,key,lab)=>{const e=$(id);e.textContent='';vals.forEach(v=>{const b=mk('button',v===onCfg[key]?'on':'',lab(v));b.type='button';b.setAttribute('aria-pressed',String(v===onCfg[key]));b.addEventListener('click',()=>{onCfg[key]=v;saveOn();onSetupUI()});e.append(b)})};
 seg('onN',[2,3,4,5],'n',v=>String(v));seg('onLives',[1,3,5],'lives',v=>String(v));seg('onTime',[0,120,180,300],'time',v=>v?v/60+' dk':'Sınırsız');
 const ms=$('onMap');if(!ms.options.length){[{n:'Rastgele'},...MAPS].forEach((m,i)=>{const o=mk('option','',m.n);o.value=i-1;ms.append(o)})}ms.value=String(onCfg.map);
 $('onTabs').querySelectorAll('button').forEach(b=>{const on=b.dataset.t===onCfg.tab;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 $('onHostSet').hidden=onCfg.tab!=='host';$('onJoinSet').hidden=onCfg.tab!=='join';
 $('onSetup').hidden=!!ON;$('onLobby').hidden=!ON}
function lobbyUI(){if(!ON)return;const c=ON.cfg||{},pl=ON.pl||[];$('onCodeShow').textContent=ON.code;
 $('onInfo').textContent=!c.lives?'':(c.map>=0&&MAPS[c.map]?MAPS[c.map].n:'Rastgele harita')+' · '+c.lives+' can · '+(c.time?c.time/60+' dk':'süresiz')+' · '+(NET.mode()==='room'?'Claude odası':'internet üzerinden');
 const box=$('onSlots');box.textContent='';
 for(let k=0;k<(c.n||2);k++){const q=pl[k],row=mk('div','onslot'+(q?'':' empty'));
  if(q){const cv=mk('canvas');cv.width=cv.height=68;paintChar(cv,q.ch);const im=mk('img');im.src='assets/w_'+q.wp+'.webp';im.alt=WP[q.wp].n;
   row.append(cv,mk('span','nm',q.nm));if(k===0)row.append(mk('span','tag','Kurucu'));if(ON.net&&q.id===ON.net.id)row.append(mk('span','tag','Sen'));row.append(im)}
  else row.append(mk('span','nm','Oyuncu bekleniyor…'));box.append(row)}
 const n=pl.length,need=(c.n||2)-n;
 $('onWait').textContent=ON.st==='game'&&ON.me<0?'Bu odada oyun sürüyor. Bitince yeni maça katılabilirsin.':ON.st==='go'?'Oyun başlıyor: '+Math.max(1,Math.ceil(ON.go)):ON.st==='game'?'Oyun sürüyor…':need>0?need+' oyuncu daha bekleniyor':'Herkes hazır';
 $('onStartNow').hidden=!(ON.role==='host'&&ON.st==='wait'&&n>=2&&need>0)}
function showOnline(){show('online');onSetupUI();lobbyUI()}
/* session */
function startSession(S){
 ON={role:S.role,net:S,code:S.code,me:0,pl:[],cs:new Map(),st:'wait',go:0,mid:0,buf:[],lastEv:0,jc:0,sendT:0,uiT:0,lastIn:'',inT:0,seenB:new Set(),rot:new Map(),endShown:-1,cfg:null};
 S.onState((from,st)=>{try{onRecv(from,st)}catch(e){}});S.onLeave(id=>onPeerLeave(id));S.onDrop(r=>onDrop(r));
 if(S.role==='host'){ON.cfg={map:onCfg.map,n:onCfg.n,lives:onCfg.lives,time:onCfg.time};ON.pl=[{id:S.id,...sanProf(myProfile())}]}
 else ON.net.send({p:myProfile()});
 onMsg('');onSetupUI();lobbyUI()}
async function onCreate(){if(ON)return;onCfg.nm=sanProf({nm:$('onName').value}).nm;saveOn();onMsg('Oda kuruluyor…');$('onCreate').disabled=true;
 try{startSession(await NET.host())}catch(e){onMsg(e&&e.message||'Oda kurulamadı.')}finally{$('onCreate').disabled=false}}
async function onJoin(){if(ON)return;const code=NET.cleanCode($('onCode').value);if(code.length!==5){onMsg('Kod 5 karakter olmalı.');return}
 onCfg.nm=sanProf({nm:$('onName').value}).nm;saveOn();onMsg('Odaya bağlanılıyor…');$('onJoin').disabled=true;
 try{const S=await NET.join(code);startSession(S);onMsg('Bağlandı. Kurucu oyunu başlatınca oyun açılır.')}catch(e){onMsg(e&&e.message||'Bağlanılamadı.')}finally{$('onJoin').disabled=false}}
function onlineLeave(msg){if(ON){try{ON.net.close()}catch(e){}ON=null}evLog=[];$('end').hidden=true;
 if(['play','count','ending','paused','over'].includes(state)||game.kind==='online'){document.body.classList.remove('playing');$('pz').hidden=true}
 showOnline();onMsg(msg||'')}
function onDrop(r){if(!ON)return;onlineLeave(r||'Bağlantı koptu.')}
function onPeerLeave(id){if(!ON||ON.role!=='host')return;ON.cs.delete(id);
 const k=ON.pl.findIndex(q=>q.id===id);if(k<0)return;
 if(ON.st==='game'&&!ON.endRes&&game.kind==='online'){const p=P.find(p=>p.id===id);if(p&&!p.left){p.left=true;p.out=true;p.dead=true;p.lives=0;feed.unshift({t:pname(p)+' oyundan ayrıldı',l:3.5});feed.length=Math.min(feed.length,3)}}
 else{ON.pl.splice(k,1);if(ON.st==='go')ON.st='wait';lobbyUI()}}
function onRecv(from,st){if(!ON||!st||typeof st!=='object')return;
 if(ON.role==='host'){if(from===ON.net.id)return;ON.cs.set(from,st);
  const k=ON.pl.findIndex(q=>q.id===from);
  if(ON.st==='wait'||ON.st==='go'){if(st.p){if(k>=0){ON.pl[k]={id:from,...sanProf(st.p)}}else if(ON.pl.length<ON.cfg.n){ON.pl.push({id:from,...sanProf(st.p)})}}}
  return}
 // client: messages from host
 if(st.v!==1)return;
 if(st.k==='lobby'){ON.cfg=sanCfg(st.cfg);ON.pl=sanPl(st.pl);ON.st=st.st==='go'?'go':'wait';ON.go=+st.go||0;ON.me=ON.pl.findIndex(q=>q.id===ON.net.id);
  if(ON.me<0&&ON.pl.length>=ON.cfg.n){onlineLeave('Oda dolu.');return}
  if(game.kind==='online'&&state!=='menu'){$('end').hidden=true;document.body.classList.remove('playing');$('pz').hidden=true;showOnline()}
  else if($('online').hidden&&!$('end').hidden){$('end').hidden=true;showOnline()}
  lobbyUI();return}
 if(st.k==='game'){if(st.pl)ON.pl=sanPl(st.pl);ON.me=ON.pl.findIndex(q=>q.id===ON.net.id);if(ON.me<0){ON.st='game';return}
  const g=st.g||{};if(st.mid!==ON.mid||game.kind!=='online'||state==='menu'||state==='over'){if(state==='over'&&st.mid===ON.mid)return;ON.mid=st.mid;ON.buf=[];ON.seenB.clear();ON.cfg=ON.cfg||{};
   beginOnline(ON.pl,MAPS[g.mi]?g.mi:0,clamp(g.lives|0,1,9),[0,120,180,300].includes(g.time)?g.time:0)}
  if(st.s&&Array.isArray(st.s.P)){ON.buf.push({at:performance.now(),s:st.s});if(ON.buf.length>4)ON.buf.shift()}return}
 if(st.k==='end'){if(st.mid!==ON.mid||ON.endShown===st.mid||game.kind!=='online')return;ON.endShown=st.mid;const r=st.r||{};
  (Array.isArray(r.P)?r.P:[]).forEach((a,k)=>{const p=P[k];if(!p||!Array.isArray(a))return;p.ko=a[0]|0;p.falls=a[1]|0;p.lives=a[2]|0;p.out=!!a[3];p.dmg=+a[4]||0});
  state='over';showOnlineEnd(clamp(r.w|0,0,P.length-1))}}
function sanCfg(c){c=c&&typeof c==='object'?c:{};return{map:Number.isInteger(c.map)&&c.map>=-1&&c.map<MAPS.length?c.map:-1,n:clamp(c.n|0,2,5),lives:clamp(c.lives|0,1,9),time:[0,120,180,300].includes(c.time)?c.time:0}}
function sanPl(pl){return(Array.isArray(pl)?pl:[]).slice(0,5).map(q=>({id:String(q&&q.id||'').slice(0,64),...sanProf(q)}))}
function beginOnline(pl,mi,lives,time){audio();demo=false;$('intro').hidden=true;$('cf').textContent='';$('end').hidden=true;$('pause').hidden=true;
 game={kind:'online',lvl:0,speed:1,knock:1,wp:'pistol',inf:false,noCrate:false,diff:1,time,clock:0,timeout:false,upgrades:false,lives};
 G=G0;buildMap(mi);const n=pl.length,base=plats.reduce((a,b)=>b.w>a.w?b:a,plats[0]),sx=pl.map((q,i)=>base.x+base.w*(i+1)/(n+1));
 PC=pl.map((q,i)=>q.ch.a?workshop.pickColor(q.ch.a.body):COL[i%COL.length]);
 P=pl.map((q,i)=>{const p=mkP(i,sx[i],{human:true,remote:ON.role==='host'&&q.id!==ON.net.id,id:q.id,nm:q.nm,lives,aimOn:!!q.aim,wp0:q.wp,hero:q.ch.a?'atelier':q.ch.k,
   appearance:q.ch.a||null,hat:-1,loadout:Object.fromEntries(WPK.map(w=>[w,{skin:q.sk[w]||'original',damage:0,duration:0}]))});equip(p,q.wp);return p});
 resetFx();dailyJustDone=[];irisT=RM?0:.7;tut=null;cam.x=W/2;cam.y=H/2;cam.z=1;applyCam();
 state='count';stT=3;sfx.beep();clearInput();hideAll();$('pz').hidden=false;document.body.classList.add('playing')}
function hostStart(){const c=ON.cfg;ON.mid++;ON.st='game';ON.endRes=null;evLog=[];ON.cs.forEach(()=>{});
 ON.mi=c.map>=0&&MAPS[c.map]?c.map:Math.floor(Math.random()*MAPS.length);ON.me=0;beginOnline(ON.pl,ON.mi,c.lives,c.time)}
function remoteInput(p){const st=ON&&ON.cs.get(p.id),i=st&&st.i;if(!i||p.left)return{mx:0};
 const jc=i.jc|0;let jump=false;if(p.jcs==null)p.jcs=jc;else if(jc!==p.jcs){jump=true;p.jcs=jc}
 return{mx:clamp(+i.mx||0,-1,1),down:!!i.dn,fire:!!i.f,jump}}
const r0=v=>Math.round(v),r2=v=>Math.round(v*100)/100;
function hostState(){const c=ON.cfg;
 if(ON.st!=='game')return{v:1,k:'lobby',st:ON.st,go:r2(ON.go),cfg:c,pl:ON.pl};
 if(ON.endRes)return{v:1,k:'end',mid:ON.mid,r:ON.endRes};
 const st={v:1,k:'game',mid:ON.mid,g:{mi:ON.mi,lives:game.lives,time:game.time},s:{st:state,stT:r2(stT),ck:r2(game.clock),to:game.timeout?1:0,
  P:P.map(p=>[r0(p.x),r0(p.y),r0(p.vx),r0(p.vy),p.face,(p.dead?1:0)|(p.out?2:0)|(p.ground?4:0)|(p.left?8:0),r2(p.dmg),p.lives,WPK.indexOf(p.wp),p.ammo===Infinity?-1:p.ammo,p.ko,p.falls,r2(p.walk),r2(p.sq),r2(p.tilt),r2(Math.max(0,p.stun)),r2(Math.max(0,p.inv)),r2(Math.max(0,p.punch)),r2(Math.max(0,p.dj)),r2(Math.max(0,p.sp)),r2(Math.max(0,p.hT)),r2(Math.max(0,p.kT))]),
  B:bullets.slice(-48).map(b=>[b.id,r0(b.x),r0(b.y),r0(b.vx),r0(b.vy),WPK.indexOf(b.t),b.o]),
  C:crates.map(q=>[r0(q.x),r0(q.y),q.ground?1:0,WPK.indexOf(q.w),r2(q.t)]),L:plats.map(pl=>[r0(pl.x),r0(pl.y)]),E:evLog.slice(-30)}};
 if(state==='count'||game.clock<2)st.pl=ON.pl;
 const mb=NET.maxBytes();let js=JSON.stringify(st);
 while(js.length*1.1>mb){if(st.s.B.length>8)st.s.B=st.s.B.slice(-Math.floor(st.s.B.length/2));else if(st.pl)delete st.pl;else if(st.s.E.length>6)st.s.E=st.s.E.slice(-6);else if(st.s.B.length)st.s.B=[];else break;js=JSON.stringify(st)}
 return st}
function onlineTick(dt){if(!ON||!ON.net)return;ON.uiT-=dt;
 if(ON.role==='host'){
  if(ON.st==='wait'&&ON.pl.length>=ON.cfg.n){ON.st='go';ON.go=3}
  if(ON.st==='go'){if(ON.pl.length<2){ON.st='wait'}else{ON.go-=dt;if(ON.go<=0)hostStart()}}
  ON.sendT-=dt;if(ON.sendT<=0){ON.sendT=ON.st==='game'&&!ON.endRes?1/25:.2;ON.net.send(hostState())}
 }else{
  if(game.kind==='online'&&['count','play','ending'].includes(state)){const o=humanInput(0);if(o.jump)ON.jc++;
   const i={mx:r2(o.mx),dn:o.down?1:0,f:o.fire?1:0,jc:ON.jc},k=JSON.stringify(i);ON.inT-=dt;
   if(k!==ON.lastIn||ON.inT<=0){if(k!==ON.lastIn||ON.inT<=0){ON.lastIn=k;ON.inT=.5;ON.net.send({p:myProfile(),i})}}}
  else{ON.inT-=dt;if(ON.inT<=0){ON.inT=1;ON.net.send({p:myProfile()})}}}
 if(ON&&ON.uiT<=0&&!$('online').hidden){ON.uiT=.25;lobbyUI()}}
function netStep(dt){T+=dt;fxTick(dt);const B=ON.buf;if(!B.length)return;const now=performance.now(),L=B[B.length-1],s=L.s;
 if(s.st!==state){if(s.st==='play'&&state==='count')sfx.go();if(['count','play','ending'].includes(s.st))state=s.st}
 const pb=Math.ceil(stT);stT=+s.stT||0;if(state==='count'&&Math.ceil(stT)!==pb&&stT>0)sfx.beep();game.clock=+s.ck||0;game.timeout=!!s.to;
 const rt=now-110;let a=B[0],b=L;for(let k=B.length-1;k>0;k--){if(B[k-1].at<=rt){a=B[k-1];b=B[k];break}}
 const al=b.at>a.at?clamp((rt-a.at)/(b.at-a.at),0,1):1;
 P.forEach((p,k)=>{const A=a.s.P[k],Q=b.s.P[k];if(!Array.isArray(Q))return;const li=j=>Array.isArray(A)&&Math.abs(Q[j]-A[j])<180?A[j]+(Q[j]-A[j])*al:Q[j];
  const wasDead=p.dead;p.x=li(0);p.y=li(1);p.vx=Q[2];p.vy=Q[3];p.face=Q[4]<0?-1:1;const f=Q[5]|0;p.dead=!!(f&1);p.out=!!(f&2);p.ground=f&4?(plats[0]||null):null;p.left=!!(f&8);
  p.dmg=+Q[6]||0;p.lives=Q[7]|0;p.wp=WPK[Q[8]]||'pistol';p.ammo=Q[9]<0?Infinity:Q[9];p.ko=Q[10]|0;p.falls=Q[11]|0;p.walk=+Q[12]||0;p.sq=+Q[13]||0;p.tilt=+Q[14]||0;
  p.stun=+Q[15]||0;p.inv=+Q[16]||0;p.punch=+Q[17]||0;p.dj=+Q[18]||0;p.sp=+Q[19]||0;p.hT=+Q[20]||0;p.kT=+Q[21]||0});
 (s.L||[]).forEach((l,k)=>{const pl=plats[k],A=a.s.L&&a.s.L[k];if(!pl||!Array.isArray(l))return;pl.x=A?A[0]+(l[0]-A[0])*al:l[0];pl.y=A?A[1]+(l[1]-A[1])*al:l[1]});
 const age=Math.min(.12,(now-L.at)/1000);let shot=false;
 bullets=(s.B||[]).map(q=>{const t=WPK[q[5]]||'pistol',id=q[0];if(!ON.seenB.has(id)){ON.seenB.add(id);const sh=P[q[6]];if(sh&&!sh.dead){parts.push({x:sh.x+sh.face*36,y:sh.y-24,vx:0,vy:0,l:.09,c:'#fff3c4',r:t==='rocket'?18:11,star:true});shot=true}}
  let rot=ON.rot.get(id)||Math.random()*6;ON.rot.set(id,rot);return{id,x:q[1]+q[3]*age,y:q[2]+q[4]*age,vx:q[3],vy:q[4],t,o:q[6],rocket:t==='rocket',rot,l:1}});
 if(shot)sfx.shoot();if(ON.seenB.size>600){ON.seenB=new Set(bullets.map(b=>b.id));ON.rot=new Map()}
 for(const b of bullets)if(b.rocket&&(!cfg.saver||Math.random()<.3))parts.push({x:b.x-Math.sign(b.vx)*14,y:b.y,vx:-b.vx*.1,vy:rnd(-30,30),l:.3,c:Math.random()<.5?'#f3c13a':'#ff8a5b',r:5});
 crates=(s.C||[]).map(q=>({x:q[0],y:q[1],ground:q[2]?(plats[0]||null):null,w:WPK[q[3]]||'smg',t:+q[4]||0}));
 const me=ON.me;
 for(const e of (s.E||[])){if(!Array.isArray(e)||e[0]<=ON.lastEv)continue;ON.lastEv=e[0];const t=e[1];
  if(t==='h')fxHit(+e[3],+e[4],e[2]|0,+e[5],+e[6],+e[7],(e[2]|0)===me);
  else if(t==='x')fxBoom(+e[2],+e[3]);
  else if(t==='k'){fxKo(e[2]|0,+e[3],+e[4],e[5]|0);if((e[5]|0)===me&&(e[2]|0)!==me){daily('ko',1);if(WPK.includes(e[6]))daily('ko_'+e[6],1);if(e[7])daily('ko_air',1)}}
  else if(t==='m')fxPunch(+e[2],+e[3],e[4]<0?-1:1);
  else if(t==='p'){const w=WPK.includes(e[7])?e[7]:'smg';fxPick(+e[3],+e[4],+e[5],+e[6],w,(e[2]|0)===me);if((e[2]|0)===me)daily('crate',1)}
  else if(t==='j'){ring(+e[2],+e[3],46,'#ffffffaa',.25,4);sfx.jump()}else if(t==='J')sfx.jump()}}
function onlineMatchEnd(){if(state==='over')return;state='over';if(!ON){show('menu');return}
 const byLives=L=>L.slice().sort((a,b)=>b.lives-a.lives||a.dmg-b.dmg)[0],alive=P.filter(p=>!p.out);
 const w=game.timeout?byLives(P):alive.length===1?alive[0]:byLives(P);
 ON.endRes={w:w.i,P:P.map(p=>[p.ko,p.falls,p.lives,p.out?1:0,r0(p.dmg)])};ON.sendT=0;ON.endShown=ON.mid;showOnlineEnd(w.i)}
function showOnlineEnd(wi){$('pz').hidden=true;$('pause').hidden=true;document.body.classList.remove('playing');daily('online',1);
 const w=P[wi],me=meI(),youWon=wi===me;if(w&&youWon)cheer(w.appearance?.cheer);prog.xp=(prog.xp||0)+25+(youWon?35:0);if(youWon)prog.wins=(prog.wins||0)+1;saveProg();showCoins(matchCoins(P[me],youWon,false));
 const eR=$('eR'),eD=$('eD');eR.hidden=eD.hidden=true;eR.textContent=eD.textContent='';$('podrow').hidden=false;$('badges').hidden=false;
 $('eT').textContent=youWon?'Kazandın!':pname(w)+' kazandı';$('eT').style.color=PC[wi]||INK;$('eS').textContent='Çevrimiçi maç · Oda '+(ON?ON.code:'')+(game.timeout?' · Süre doldu':'');
 if(dailyJustDone.length){eD.append('Günlük görev tamam: '+dailyJustDone.join(' · '));eD.hidden=false}
 const order=P.slice().sort((a,b)=>(b===w)-(a===w)||b.ko-a.ko||a.falls-b.falls);podium(order);
 const nm=p=>p.i===me?pname(p)+' (sen)':pname(p);
 {const pl=$('plist');pl.textContent='';order.forEach((p,k)=>{const r=mk('div',k===0?'win':'');r.style.setProperty('--i',k);const cv=mk('canvas');cv.width=cv.height=64;cv.style.cssText='width:32px;height:32px';
  paintChar(cv,p.appearance?{a:p.appearance}:{k:heroOf(p)});r.append(cv,(k+1)+'. '+nm(p),mk('small','',p.ko+' KO · '+p.falls+' düşüş'+(p.left?' · ayrıldı':'')));pl.append(r)})}
 const bg=$('badges');bg.textContent='';const top=P.slice().sort((a,b)=>b.ko-a.ko)[0];if(top&&top.ko>0){const e=mk('span','gold','En çok düşüren: '+nm(top));bg.append(e)}
 const tb=$('eB');tb.textContent='';order.forEach(p=>{const tr=mk('tr'),n=mk('td'),d=mk('span','dot');d.style.background=PC[p.i];n.append(d,nm(p));tr.append(n,mk('td','n',p.ko),mk('td','n',p.falls));tb.append(tr)});
 const again=$('again');
 if(ON&&ON.role==='host'){again.hidden=false;again.disabled=false;again.textContent='Rövanş';again.onclick=()=>{if(!ON)return;ON.endRes=null;ON.st='wait';ON.pl=ON.pl.filter(q=>q.id===ON.net.id||ON.cs.has(q.id));$('end').hidden=true;showOnline()}}
 else{again.hidden=false;again.disabled=true;again.textContent='Kurucu bekleniyor…';again.onclick=null}
 $('menuB').textContent='Odadan çık';$('end').hidden=false;if(youWon)confetti()}
$('menuB').addEventListener('click',()=>{if(ON){onlineLeave();return}},true);
$('toOnline').addEventListener('click',()=>{audio();showOnline()});$('toOnline2').addEventListener('click',()=>{audio();showOnline()});
$('onBack').addEventListener('click',()=>{if(ON){onlineLeave();show('menu')}else show('menu')});
$('onLeave').addEventListener('click',()=>onlineLeave());
$('onCreate').addEventListener('click',onCreate);$('onJoin').addEventListener('click',onJoin);
$('onCode').addEventListener('keydown',e=>{if(e.key==='Enter')onJoin()});
$('onName').addEventListener('change',()=>{onCfg.nm=sanProf({nm:$('onName').value}).nm;$('onName').value=onCfg.nm;saveOn();paintChar($('onPrev'),myProfile().ch)});
$('onMap').addEventListener('change',()=>{onCfg.map=+$('onMap').value;saveOn()});
$('onTabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{onCfg.tab=b.dataset.t;saveOn();onMsg('');onSetupUI()}));
$('onStartNow').addEventListener('click',()=>{if(ON&&ON.role==='host'&&ON.st==='wait'&&ON.pl.length>=2){ON.cfg.n=ON.pl.length;ON.st='go';ON.go=3;lobbyUI()}});
const copyTxt=async(t,btn)=>{const old=btn.textContent;try{await navigator.clipboard.writeText(t);btn.textContent='Kopyalandı'}catch(e){btn.textContent='Kopyalanamadı'}setTimeout(()=>{btn.textContent=old},1600)};
$('onCopy').addEventListener('click',()=>{if(ON)copyTxt(NET.linkFor(ON.code),$('onCopy'))});
$('onCopyCode').addEventListener('click',()=>{if(ON)copyTxt(ON.code,$('onCopyCode'))});
{const hc=NET.codeFromHash();if(hc){onCfg.tab='join';$('onCode').value=hc;setTimeout(()=>{if(state==='menu'&&!ON){showOnline();$('onCode').value=hc;onMsg('Davet kodu: '+hc+'. Adını seçip Katıl\'a bas.')}},400)}}
/* ---------- loop ---------- */
const coarse=matchMedia('(pointer:coarse)');let last=performance.now();
function loop(t){requestAnimationFrame(loop);const minDt=cfg.saver?1000/31:1000/61;if(t-last<minDt-1)return;
 const dt=Math.min(.033,(t-last)/1000);last=t;musicTick();
 const portrait=ch>cw&&state!=='menu'&&coarse.matches&&!document.body.classList.contains('force');
 if(state==='intro')introT+=dt;irisT=Math.max(0,irisT-dt);flashA=Math.max(0,flashA-dt*2.8);
 if(ON&&ON.role==='client'&&game.kind==='online'&&['play','count','ending'].includes(state)){if(hitstop>0)hitstop=Math.max(0,hitstop-dt);netStep(dt)}
 else if((['play','count','ending'].includes(state)&&(!portrait||game.kind==='online'))||(demo&&state==='menu'&&!menuOpen)){if(hitstop>0)hitstop-=dt;else update(dt)}
 if(ON)onlineTick(dt);
 if(state==='replay'){rp.i+=dt*60*.4;if(rp.i>=rp.f.length-1)matchEnd()}
 if(state!=='intro'&&state!=='over'&&(state!=='menu'||demo))updateCam(dt);
 if(state!=='over')draw();sceneFx(dt)}
/* ---------- kodla çizilmiş menü sahnesi ---------- */
const SC={t:0,shots:[],next:[1.2,2.1,2.9]};
function sceneHeroes(){const h0=cfg.hero0==='atelier'||!HERO_IDS.includes(cfg.hero0)?'cap':cfg.hero0,o=HERO_IDS.filter(h=>h!==h0);const k=Math.floor(SC.t/9)%o.length;return[o[k],h0,o[(k+3)%o.length]]}
function sceneFx(dt){
 const hv=!$('heroes').hidden;if(hv)heroStage(dt);
 if(!menuOpen||$('menu').hidden)return;const c=$('scfx'),bw=c.clientWidth,bh=c.clientHeight;if(!bw)return;const d=Math.min(2,devicePixelRatio||1)*(cfg.saver?.6:1);
 if(c.width!==Math.round(bw*d)||c.height!==Math.round(bh*d)){c.width=Math.round(bw*d);c.height=Math.round(bh*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);SC.t+=RM?0:dt;const t=SC.t;
 const im=kit.bg('kit_meadow'),k=Math.max(bw/1280,bh/720)*1.03,iw=1280*k,ih=720*k,px=RM?0:Math.sin(t*.15)*6;g.drawImage(im,(bw-iw)/2+px,(bh-ih)/2,iw,ih);
 const cx=bw*.47,base=bh*.83,H0=bh*.44;
 g.save();g.beginPath();g.ellipse(cx,base+bh*.2,bw*.36,bh*.26,0,0,7);kit.gloss(g,'#6cc644',base-bh*.06,base+bh*.3,{lw:0});
 g.beginPath();g.ellipse(cx,base+bh*.27,bw*.38,bh*.24,0,0,Math.PI);kit.gloss(g,'#a3714a',base,base+bh*.4,{lw:0});g.restore();
 kit.prop(g,'barrel',cx-bw*.2,base-bh*.03,bh/420,t);kit.prop(g,'bush',cx+bw*.21,base-bh*.02,bh/380,t);
 const hs=sceneHeroes(),pos=[[cx-bw*.17,base-bh*.04,H0*.78],[cx,base,H0],[cx+bw*.17,base-bh*.04,H0*.78]],wps=['shot','pistol','cannon'];
 [0,2,1].forEach(i=>{const [x,y,sz]=pos[i];const at=i===1&&cfg.hero0==='atelier';let ap=null;if(at){try{ap=workshop.character(0)}catch(e){}}
  g.fillStyle='#2a211833';g.beginPath();g.ellipse(x,y,sz*.22,sz*.05,0,0,7);g.fill();
  if(ap){workshopArt.paint(g,ap,x,y,sz*.82,{frame:0,time:t,yaw:.25})}
  else kit.hero(g,hs[i],x,y,sz,{time:t+i,expr:i===1?(SC.next[1]<.25?'angry':'normal'):i===0?'grin':'normal',weapon:(q,hx,hy)=>kit.weapon(q,wps[i],hx,hy,i===1?60:58)})});
 kit.logo(g,cx,bh*.2,Math.min(bh*.15,bw*.09),'SAVRUL',t);
 if(!RM&&!cfg.saver)for(let i=0;i<3;i++){SC.next[i]-=dt;if(SC.next[i]>0)continue;SC.next[i]=1.6+Math.random()*2.6;const [x,y,sz]=pos[i],u=sz/100;
  SC.shots.push({x:x+(kit.HAND.x+48)*u,y:y+(kit.HAND.y-2)*u,x0:x,vx:bw*.55,t:wps[i]==='shot'?'shot':wps[i]==='cannon'?'cannon':'pistol',l:1.6,s:u*1.6})}
 for(const b of SC.shots){b.l-=dt;b.x+=b.vx*dt;g.save();g.globalAlpha=Math.min(1,b.l*3);g.translate(b.x,b.y);g.scale(b.s,b.s);kit.bullet(g,b.t,0,0,1,0,t,0);g.restore()}
 SC.shots=SC.shots.filter(b=>b.l>0&&b.x<bw+40)}
/* ---------- karakter seçimi ---------- */
const HS={sel:null,expr:'normal',t:0};
function heroesUI(){const un=unlocked();if(!HS.sel)HS.sel=heroOk(cfg.hero0,un)&&cfg.hero0!=='atelier'?cfg.hero0:'cap';const g=$('hGrid');g.textContent='';
 const lockAt=h=>{const i=CAMP.findIndex(L=>L.reward===h);return i<0?'':(i+1)+'. bölümü geçince açılır'};
 ['atelier',...HERO_IDS].forEach(h=>{const b=mk('button');b.type='button';const open=heroOk(h,un),im=mk('img');im.alt='';im.src=h==='atelier'?'assets/face_0_2.webp':kit.url('hface_'+h+'_normal');
  b.append(im,h==='atelier'?'Atölyem':kit.HEROES[h].n);if(!open){b.classList.add('locked');const l=mk('img','lk');l.src='assets/lock.webp';l.alt='';b.append(l)}
  b.classList.toggle('on',(cfg.hero0||'cap')===h);b.classList.toggle('sel',HS.sel===h);b.setAttribute('aria-pressed',String(HS.sel===h));b.setAttribute('aria-label',(h==='atelier'?'Atölyem':kit.HEROES[h].n)+(open?'':', kilitli'));
  b.addEventListener('click',()=>{HS.sel=h;heroesUI()});g.append(b)});
 const h=HS.sel,open=heroOk(h,un),H=kit.HEROES[h];$('hName').textContent=h==='atelier'?'Atölyem':H.n;
 $('hDesc').textContent=h==='atelier'?'Hamur Atölyesinde kendin yaptığın karakter.':H.t+(open?'':' · '+lockAt(h));
 $('hSub').textContent=[...un].filter(x=>x!=='atelier').length+' / '+HERO_IDS.length+' karakter açık';
 const ex=$('hExpr');ex.textContent='';if(h!=='atelier')kit.EXPRESSIONS.forEach(e=>{const b=mk('button',HS.expr===e?'on':'');b.type='button';b.title=kit.EXPR_NAMES[e];b.setAttribute('aria-label',kit.EXPR_NAMES[e]);const im=mk('img');im.src=kit.url('hface_'+h+'_'+e);im.alt='';b.append(im);b.addEventListener('click',()=>{HS.expr=e;heroesUI()});ex.append(b)});
 const pk=$('hPick');pk.textContent='';const sel=(cfg.hero0||'cap')===h;pk.append(mk('b','',!open?'Kilitli':sel?'Seçili':'Seç'));pk.disabled=!open||sel;
 if(h==='atelier'&&open){pk.disabled=false;pk.firstChild.textContent=sel?'Atölyeye git':'Seç'}}
function heroStage(dt){const c=$('hStage'),g=c.getContext('2d'),w=c.width,h=c.height;HS.t+=RM?0:dt;const t=HS.t;g.clearRect(0,0,w,h);
 g.fillStyle='#00000030';g.beginPath();g.ellipse(w/2,h*.86,w*.22,h*.04,0,0,7);g.fill();
 const ph=Math.floor(t/2.6)%4,pose=['idle','walk','idle','cheer'][ph];
 if(HS.sel==='atelier'){let a=null;try{a=workshop.character(0)}catch(e){}if(a)workshopArt.paint(g,a,w/2,h*.86,h*.6,{frame:pose==='walk'?[1,0,2,0][Math.floor(t*6)%4]:0,time:t,yaw:Math.sin(t*.8)*.6});return}
 const un=unlocked();if(!heroOk(HS.sel,un)){g.globalAlpha=.35}
 kit.hero(g,HS.sel,w/2,h*.86,h*.66,{time:t,pose,phase:t*8,expr:pose==='cheer'?'laugh':HS.expr,weapon:pose==='cheer'?null:(q,x,y)=>kit.weapon(q,ph===2?'cannon':'pistol',x,y,58)});g.globalAlpha=1}
function rays2(g,x,y,R,n,c){g.fillStyle=c;g.beginPath();for(let k=0;k<n*2;k++){const a=k*Math.PI/n,r=k%2?R*.4:R;g[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill()}
$('intro').hidden=true;state='menu';show('menu');setTimeout(()=>$('menu').classList.add('seen'),2200);
requestAnimationFrame(loop);
window.__savrul={get state(){return state},get P(){return P},startGame,cfg,prog,get tut(){return tut},get demo(){return demo},enterMenu,matchEnd,get T(){return T},get parts(){return parts.length}};
})();

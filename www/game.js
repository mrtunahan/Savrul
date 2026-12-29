'use strict';
(()=>{
const $=id=>document.getElementById(id),cv=$('c');let ctx=cv.getContext('2d');
const W=1280,H=720,G0=2300;
try{document.fonts&&document.fonts.load('800 20px "Baloo 2"').catch(()=>{});document.fonts&&document.fonts.load('600 14px "Baloo 2"','ÇğıİöşÜ').catch(()=>{})}catch(e){}
const actions=SavrulActions,scenes=SavrulScenes;
const clayFX=window.SavrulClay;
const workshop=window.SavrulWorkshop,workshopArt=window.SavrulWorkshopArt,terrain=SavrulTerrain;
const COL=['#e63946','#2563eb','#2a9d5c','#8b46d8','#f08a24'],NAMES=['Kırmızı','Mavi','Yeşil','Mor','Turuncu'],INK='#2a2118',CREAM='#fff6e2';
const WP={
 pistol:{n:'Tabanca',rate:.32,spd:1000,kn:240,dm:6,ammo:Infinity,life:.9,rc:30},
 smg:{n:'Makineli',rate:.085,spd:1100,kn:165,dm:3,ammo:40,life:.8,spread:.07,rc:12},
 shot:{n:'Pompalı',rate:.75,spd:1050,kn:170,dm:4,ammo:7,life:.24,pellets:5,spread:.11,rc:240},
 rocket:{n:'Roket',rate:1.1,spd:620,kn:0,dm:0,blast:600,ammo:4,life:2.2,rocket:true,rc:200},
 glove:{n:'Yaylı eldiven',rate:.65,melee:true,kn:520,dm:12,ammo:8,rc:0},
 gum:{n:workshop.arms.gum,rate:.49,spd:570,kn:320,dm:9,ammo:12,life:2.4,rc:50,color:'#ff71b0'},
 swirl:{n:workshop.arms.swirl,rate:.67,spd:720,kn:410,dm:12,ammo:9,life:1,rc:65,color:'#ffc12a'},
 band:{n:workshop.arms.band,rate:.24,spd:670,kn:225,dm:5,ammo:20,life:.98,rc:24,color:'#b76bff'},
 rose:{n:workshop.arms.rose,rate:.59,spd:775,kn:370,dm:11,ammo:10,life:1.08,rc:45,color:'#ff4779'},
 // Ahtapot Kolu: rakibi itmez, atana doğru çeker (kenarda duran, rakibi başının üstünden boşluğa savurur).
 octo:{n:workshop.arms.octo,rate:.78,spd:1000,kn:440,dm:8,ammo:9,life:.42,rc:0,pull:.5,color:'#9450d8'}};
const DROPS=Object.keys(WP).filter(id=>id!=='pistol');
// Odada 1.2 ya da daha eski bir oyun varsa yeni silah sandıktan çıkmaz, yeni harita açılmaz (eski sürüm onları tanımaz).
const OLD_MAPS=14,drops=()=>game.legacy?DROPS.filter(w=>w!=='octo'):DROPS,aDrop=()=>{const d=drops();return d[Math.random()*d.length|0]};
// Sandıktan silah yerine çıkabilen eşyalar. Kalkan: bir süre savrulma ve hasar azalır.
// Hamur bombası: belli olur (kara paraşüt, kırmızı ışık); yere inince ya da biri dokununca patlar.
const ITEMS=['bubble','bomb','bounce','cannon','buddy'],ITEM={bubble:{n:'Kalkan',secs:6,cut:.5},bomb:{n:'Hamur bombası',fuse:3,touch:.35,r:150},
 // Paket 3: elde taşınan atış eşyaları ve kısa süreli yardımcı
 bounce:{n:'Zıplayan bomba',uses:2,spd:600,vy:-380,g:1300,rest:.62,hops:3,life:4,r:125},
 cannon:{n:'Hamur gülle',uses:2,spd:780,vy:-240,g:1500,kn:700,dm:14,rest:.4,hops:2,life:3},
 buddy:{n:'Hamur yardımcısı',life:6,spd:430,kn:380,dm:7,hits:3,cd:.7}};
// Haritaya özel sandıklar (map-items.js): listenin sonuna eklenir, eski sıralar değişmez.
const LOOT=SavrulLoot;for(const k of LOOT.KEYS){ITEMS.push(k);ITEM[k]=LOOT.ITEM[k]}
// Maç öncesi duruş: atölye geliştirmelerinin üstüne küçük bir denge kaydırması.
const STANCE={denge:null,guc:{k:1.1,def:1,spd:.95,jmp:1},hiz:{k:.93,def:1,spd:1.08,jmp:1.05},savunma:{k:.93,def:.88,spd:1,jmp:1}};
const stK=p=>p?.st?.k||1,stDef=p=>p?.st?.def||1,stSpd=p=>p?.st?.spd||1,stJmp=p=>p?.st?.jmp||1;
const itemCode=w=>ITEMS.includes(w)?100+ITEMS.indexOf(w):WPK.indexOf(w),itemOf=k=>k>=100?ITEMS[k-100]||'smg':WPK[k]||'smg';
function crateKind(help){const own=hazOn()&&LOOT.BY_MAP[map.bg];
 // İlk özel sandık 15. saniyeye kadar kesin gelir, sonra her sandıkta şans vardır.
 if(own&&(Math.random()<LOOT.RATE||!game.own&&game.clock>15)){game.own=(game.own|0)+1;return own}
 const r=Math.random();if(help)return r<.3?'bubble':r<.45?'buddy':aDrop();return r<.15?'bubble':r<.25?'bomb':r<.32?'bounce':r<.39?'cannon':r<.45?'buddy':aDrop()}
// Savrulurken çubukla yön verme (px/s²): sersemlik sürerken gidişi biraz değiştirir.
const STEER=620;
// Fırlatma: kalkan açmış rakibe dibinden ateş tuşu, onu yakalayıp fırlatır (kalkana karşı cevap).
const THROW={r:80,dy:60,kn:560,dm:9,cd:.5};
// Paket 1: hızlı düşüş, yere çakma, boş silahı fırlatma, kusursuz kalkan.
const FF={v:1150,min:-120},SLAM={wind:.09,vy:1350,r:46,dm:9,kn:520,wave:130,wdm:4,wkn:380,cd:.65,max:1.1},TOSS={spd:900,vy:-140,g:960,kn:430,dm:6,stun:.5,life:1.4,idle:4},PERFECT={win:.2,stun:.45,push:340,near:190};
// Paket 2: şarjlı yumruk, çarpışma, kovalama, seri koruması
const CHG={min:.3,full:1,max:1.6,kn0:380,kn1:420,dm0:7,dm1:9,slow:.45},CLASH={win:.08,push:460},CHASE={win:.6,range:380,spd:900,t:.15},COMBO={gap:.9,cut:.2,min:.3};
// Uzatma: süre biterken en çok canı olanlar berabereyse, onlar tek canla ve yüksek hasarla devam eder.
const SD={dmg:100,max:30,kinds:['quick','custom','online']};
// Oyun türleri (hızlı ve özel maç): herkes tek, 2'ye 2 takım, Tepenin Kralı, Coin avı.
const RULES=['ffa','team','hill','coin'],RULE_N={ffa:'',team:'Takım maçı',hill:'Tepenin Kralı',coin:'Coin avı'};
const HILL={goal:30,move:18,warn:2.5,w:160},COINS={goal:20,every:1.5,max:6,drop:.5,cap:8};
const TEAM_N=['Kırmızı takım','Mavi takım'],TEAM_C=['#e63946','#2563eb'];
const rule=()=>game&&game.rule||'ffa',scoreMode=()=>rule()==='hill'||rule()==='coin';
const teamOf=p=>rule()==='team'?p.i%2:-1,mates=(a,b)=>!!a&&!!b&&a!==b&&rule()==='team'&&teamOf(a)===teamOf(b);
let hill=null,coins=[],coinT=0;
/* Atölye yükseltmeleri: yalnızca bilgisayara karşı hızlı/özel maçta insan oyuncuya gelir (snapshot sıfırlar) */
const AB=(p,k)=>p.abilities?.[k]||0,PK=(p,w)=>p.loadout?.[w||p.wp]?.perk||0;
const maxJumps=p=>(AB(p,'jump')>=3?2:1)+LOOT.extraJumps(p);
// Bot kişilikleri: zorluk refleksi belirler, kişilik oyun tarzını.
// rg: tercih edilen mesafe, fire: ateş sıklığı, guard: kalkan, dash: atılma, inside: rakibin iç tarafına geçme,
// edge: kenardaki/yüksek hasarlı rakibi seçer, safe: hasarı yüksekken ortada kalır, loot: sandıkları uzaktan da toplar.
const PERS={atak:{n:'Atak',c:'#e63946',rg:.45,fire:1.35,guard:.5,dash:1.8,inside:.5},
 temkinli:{n:'Temkinli',c:'#2a9d5c',rg:1.6,fire:.9,guard:1.8,dash:.5,inside:.25,safe:1},
 kenarci:{n:'Kenarcı',c:'#8b46d8',rg:.85,fire:1.1,guard:1,dash:1.3,inside:1.7,edge:1},
 toplayici:{n:'Toplayıcı',c:'#f08a24',rg:1,fire:1,guard:1,dash:1,inside:1,loot:1}},PERS_K=Object.keys(PERS),PERS0={rg:1,fire:1,guard:1,dash:1,inside:1};
function givePersonalities(){const bag=PERS_K.slice().sort(()=>Math.random()-.5),force=game.kind==='camp'&&CAMP[game.lvl].pers;let k=0;for(const p of P)if(!p.human&&!p.dummy)p.ai.pers=force&&!mates(p,P[0])?force:bag[k++%bag.length]}
const persOf=p=>PERS[p.ai&&p.ai.pers]||PERS0;
const DIFF=[{fire:1.4,aim:80,spd:.65,jump:.6},{fire:3,aim:55,spd:.85,jump:1},{fire:6,aim:38,spd:1,jump:1.6}];
// po: kaçış portalı çiftleri (portals.js), her uç [x, ayak hizası]: tahtaların dışında, haritanın kenarında.
const MAPS=[
 {n:'Kule',bg:'bg_sunset',pl:'wood',p:[[340,500,600],[190,370,220],[870,370,220],[500,260,280],[565,140,150]],tr:[{k:'spikes',pl:3,o:140,w:60},{k:'fan',pl:1,o:26,dir:1}]},
 {n:'Göl',bg:'bg_lake',pl:'stone',p:[[110,470,330],[840,470,330],[490,400,300],[250,290,200],[830,290,200],[540,170,200]],tr:[{k:'fan',pl:0,o:34,dir:1},{k:'fan',pl:1,o:296,dir:-1}]},
 {n:'Bulutlar',bg:'bg_night',pl:'cloud',p:[[290,500,700],[130,360,190,110,0,.7],[960,360,190,-110,0,.7],[520,270,240,0,50,.9],[565,140,150]],po:[[[165,545],[1115,545]]]},
 {n:'Çayır',bg:'bg_meadow',bx:[17,1263],pl:'clay',p:[[113,505,1050],[195,317,242],[839,317,244],[483,235,312]]},
 {n:'İstanbul · Boğaz',bg:'bg_istanbul',pl:'stone',p:[[172,515,936],[149,379,246],[885,379,246],[494,342,292],[534,204,212]],po:[[[48,535],[1232,535]]]},
 {n:'Kapadokya',bg:'bg_cappadocia',pl:'wood',p:[[205,530,870],[240,386,205],[510,443,260],[830,386,205],[476,253,328],[555,151,170]],po:[[[92,548],[1188,548]]],tr:[{k:'lava',pl:2,o:130,w:120},{k:'spikes',pl:1,o:102,w:56}]},
 {n:'Kyoto',bg:'bg_kyoto',pl:'wood',p:[[175,516,930],[175,348,205],[900,348,205],[465,401,350],[500,260,280]],tr:[{k:'saw',x:640,y:338,mx:0,my:62,sp:1.2}]},
 {n:'Paris · Seine',bg:'bg_paris',pl:'stone',p:[[222,511,836],[121,435,206],[953,435,206],[335,326,250],[698,326,250],[530,213,220]],po:[[[58,535],[1222,535]]]},
 {n:'Venedik',bg:'bg_venice',pl:'wood',p:[[200,515,880],[155,380,238,55,7,.8],[885,380,238,-55,-7,.8],[527,304,226],[550,190,180]]},
 {n:'Rio de Janeiro',bg:'bg_rio',pl:'stone',p:[[175,530,930],[132,399,228],[470,451,340],[915,350,228],[431,278,205],[660,214,185]],tr:[{k:'spikes',pl:2,o:170,w:60}]},
 {n:'Kahire · Gize',bg:'bg_cairo',pl:'stone',p:[[220,544,840],[246,422,200],[835,422,200],[390,344,215],[675,344,215],[519,230,242]],tr:[{k:'lava',pl:0,o:420,w:150},{k:'spikes',pl:5,o:121,w:56}]},
 {n:'New York',bg:'bg_newyork',pl:'stone',p:[[203,520,874],[100,394,245],[930,394,245],[362,305,234,0,36,1],[684,283,234,0,-36,1],[550,164,180]],po:[[[62,540],[1218,540]]],tr:[{k:'saw',x:640,y:474,mx:310,my:0,sp:.8}]},
 {n:'İzlanda',bg:'bg_iceland',pl:'cloud',p:[[210,528,860],[143,383,224],[913,383,224],[483,440,314],[440,275,165,60,0,.7],[680,275,165,-60,0,.7],[560,153,160]],tr:[{k:'fan',pl:1,o:30,dir:1},{k:'fan',pl:2,o:194,dir:-1}]},
 {n:'Singapur · Marina Bay',bg:'bg_singapore',pl:'stone',p:[[184,520,912],[110,401,225],[943,401,225],[422,366,436],[420,231,205],[655,231,205]],po:[[[58,535],[1222,535]]]},
 {n:'Pamukkale · Travertenler',bg:'bg_pamukkale',pl:'stone',p:[[180,524,920],[116,404,226],[938,404,226],[470,398,340],[372,272,196],[712,272,196],[560,160,160]],tr:[{k:'geyser',pl:0,o:228,w:76,ph:0},{k:'geyser',pl:0,o:692,w:76,ph:2.7}]}];
for(const level of MAPS){
 level.place=level.n;
 level.scene=scenes.theme(level.bg);
 level.n=level.scene.name;
}
const HATS=[{n:'party',t:'Parti şapkası',w:32,sink:7},{n:'chef',t:'Aşçı şapkası',w:38,sink:9},{n:'viking',t:'Viking miğferi',w:52,sink:13},{n:'bucket',t:'Balıkçı şapkası',w:50,sink:14},
 {n:'crown',t:'Taç',w:36,sink:7},{n:'propeller',t:'Pervaneli kep',w:48,sink:14},{n:'headphones',t:'Kulaklık',w:65,sink:39},{n:'band',t:'Ter bandı',w:52,sink:17}];
const FREE_HATS=[0,1,2];
const HEAD=[[38,-5],[35,-5],[34,-5],[15,-5],[18,-2],[71,-1],[20,-4]],CCW=150,CCH=140,CS=.6;
// sk scales how often the level's bots use their smarter habits (tuned so a steady player wins ~95% of level 1 and ~45% of the final).
// g: bölümün 2. ve 3. yıldız hedefleri (1. yıldız kazanmak). Hedefler yalnız kazanılan maçta sayılır.
const CAMP=[
 {n:'İlk adım',d:'Kolay bir bota karşı ısın.',bots:1,diff:0,map:3,g:[['nofall'],['time',60]]},
 {n:'Sadece roket',d:'Herkesin elinde sınırsız roket var.',bots:1,diff:1,map:0,wp:'rocket',reward:3,sk:.1,g:[['air',1],['nofall']]},
 {n:'Çok hızlı',d:'Oyun yüzde 40 daha hızlı akıyor.',bots:1,diff:1,map:1,speed:1.4,sk:.3,g:[['time',75],['noguard']]},
 {n:'Ay yürüyüşü',d:'Yerçekimi yarıya indi, iki bot var.',bots:2,diff:0,map:2,grav:.55,reward:4,sk:.2,g:[['nofall'],['ko',4]]},
 {n:'Eldiven düellosu',d:'Sadece yaylı eldiven.',bots:1,diff:1,map:1,wp:'glove',sk:.4,g:[['noguard'],['dmg',60]]},
 {n:'Tek can',d:'Herkesin tek canı var.',bots:2,diff:1,map:0,lives:1,reward:5,sk:.15,g:[['ko',2],['time',60]]},
 {n:'Kalabalık',d:'Üç bota karşı tek başına.',bots:3,diff:0,map:3,g:[['nofall'],['crate',2]]},
 {n:'Ağır vuruş',d:'Her vuruş 1,6 kat uzağa savurur.',bots:2,diff:1,map:2,knock:1.6,reward:6,sk:.3,g:[['air',1],['lives',2]]},
 {n:'Baloncuk fırtınası',d:'Herkeste sınırsız makineli.',bots:2,diff:2,map:1,wp:'smg',sk:.62,g:[['noguard'],['ko',4]]},
 {n:'Final',d:'Üç zor bot. Son kalan sen ol.',bots:3,diff:2,map:2,reward:7,sk:.38,g:[['nofall'],['time',150]]},
 {n:'Kalkan duvarı',d:'Rakipler sık kalkan açıyor. Dibine gir ve fırlat.',bots:2,diff:1,map:6,pers:'temkinli',sk:.7,g:[['throw',2],['nofall']]},
 {n:'Tepenin Kralı',d:'Bayraklı bölgede 30 puana ilk sen ulaş.',bots:2,diff:1,map:5,rule:'hill',sk:.5,g:[['time',100],['nofall']]},
 {n:'Coin yağmuru',d:'20 coin’e ilk sen ulaş. Düşersen yarısı gider.',bots:2,diff:1,map:8,rule:'coin',sk:.5,g:[['nofall'],['time',110]]},
 {n:'Takım işi',d:'Bir bot arkadaşla iki zor bota karşı.',bots:3,diff:2,map:4,rule:'team',sk:.45,g:[['mate'],['ko',3]]},
 {n:'Büyük final',d:'Üç saldırgan zor bot, ağır vuruşlar.',bots:3,diff:2,map:10,pers:'atak',knock:1.2,sk:.5,g:[['lives',2],['ko',4]]}];
// Yıldız hedefleri: [kısa ad, maç sonunda P0 için kontrol].
const GOALS={nofall:[()=>'Hiç düşme',p=>p.falls===0],time:[n=>n+' sn içinde',(p,n)=>game.clock<=n],noguard:[()=>'Kalkansız',p=>!p.guards],
 ko:[n=>n+' KO',(p,n)=>p.ko>=n],air:[n=>'Havada '+n+' KO',(p,n)=>(p.airKo|0)>=n],dmg:[n=>'%'+n+' altı hasar',(p,n)=>p.dmg<n],
 throw:[n=>n+' fırlatma',(p,n)=>(p.throws|0)>=n],crate:[n=>n+' sandık',(p,n)=>(p.crates|0)>=n],lives:[n=>'En az '+n+' can',(p,n)=>p.lives>=n],
 mate:[()=>'Arkadaşın elenmesin',p=>P.some(q=>q!==p&&mates(q,p)&&!q.out)]};
const STAR_COIN=5,goalText=g=>GOALS[g[0]][0](g[1]);
const starsOf=i=>(prog.stars&&prog.stars[i])|0,starCount=m=>(m&1)+(m>>1&1)+(m>>2&1);
const DAILY=[{k:'ko_rocket',t:'Roketle 3 rakip düşür',n:3,c:15},{k:'ko_glove',t:'Yaylı eldivenle 2 rakip düşür',n:2,c:15},{k:'ko_smg',t:'Makineliyle 3 rakip düşür',n:3,c:12},
 {k:'win',t:'Bilgisayara karşı 2 maç kazan',n:2,c:15},{k:'flawless',t:'Bir maçı hiç düşmeden kazan',n:1,c:20},{k:'ko',t:'Toplam 8 rakip düşür',n:8,c:10},{k:'crate',t:'5 sandık topla',n:5,c:10},
 {k:'ko_shot',t:'Pompalıyla 3 rakip düşür',n:3,c:12},{k:'ko_pistol',t:'Tabancayla 4 rakip düşür',n:4,c:10},{k:'ko_air',t:'Havadayken 2 rakip düşür',n:2,c:15},
 {k:'dj',t:'15 kez çift zıpla',n:15,c:8},{k:'dmg150',t:'Bir rakibi %150 hasara ulaştır',n:1,c:12},{k:'play',t:'3 maç oyna',n:3,c:8},
 {k:'win_hard',t:'Zor botlara karşı bir maç kazan',n:1,c:25},{k:'camp',t:'Kamp alanında bir bölüm kazan',n:1,c:15},{k:'multi',t:'Tek maçta 3 rakip düşür',n:1,c:15},
 {k:'win_timed',t:'Süreli bir maç kazan',n:1,c:12},{k:'online',t:'Çevrimiçi bir maç oyna',n:1,c:20},{k:'throw',t:'Kalkanlı 2 rakibi fırlat',n:2,c:15}];
const DAILY_N=3,DAILY_BONUS=15;
const tutorial=SavrulTutorial,TUT=tutorial.steps;

/* ---------- storage ---------- */
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const cfg=Object.assign({stance:'denge',rule:'ffa',mode:'ai',bots:1,diff:1,map:MAPS.findIndex(m=>m.bg==='bg_cappadocia'),hat0:0,hat1:1,lives:5,time:0,ev:1,aim:1,btn:1,hand:0,vib:1,zoom:1,saver:0,music:1,sfx:1,stats:1,lay:null},store.get('savrul-cfg',{}));
const prog=Object.assign({camp:0,stars:[],tut:false,daily:null,streak:{last:'',n:0}},store.get('savrul-prog',{}));
// Başka sürümden ya da iCloud'dan gelen kayıtta sınır dışı değer olabilir; oyun yine açılmalı.
for(const [k,a,b,d] of [['bots',1,4,1],['diff',0,2,1],['lives',1,9,5]])if(!(Number.isInteger(cfg[k])&&cfg[k]>=a&&cfg[k]<=b))cfg[k]=d;
prog.camp=Math.max(0,prog.camp|0);
const saveCfg=()=>store.set('savrul-cfg',cfg),saveProg=()=>store.set('savrul-prog',prog);
const dkey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),today=()=>dkey(new Date()),yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return dkey(d)};
const unlocked=()=>{const s=new Set(FREE_HATS);CAMP.forEach((l,i)=>{if(l.reward!=null&&prog.camp>i)s.add(l.reward)});return s};
function ensureDaily(){const t=today();if(!prog.daily||prog.daily.date!==t||!Array.isArray(prog.daily.list)||prog.daily.list.some(x=>!DAILY[x?.id])){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))>>>0;
  const list=[],used=new Set();while(list.length<DAILY_N){h=(h*1103515245+12345)>>>0;const id=(h>>>8)%DAILY.length;if(used.has(id))continue;used.add(id);list.push({id,p:0,done:false})}
  prog.daily={date:t,list};saveProg()}}
let dailyJustDone=[],achJust=[],achFrom='profile';
/* ---------- başarımlar (achievements.js) ---------- */
const achState=()=>({camp:prog.camp|0,stars:CAMP.reduce((n,_,i)=>n+starCount(starsOf(i)),0),level:levelOf(prog.xp||0).l,streak:Math.max(prog.streak?.n|0,0)});
const achLife=()=>prog.life=prog.life&&typeof prog.life==='object'?prog.life:{};
function achBump(k,n){if(SavrulAch.bump(achLife(),k,n))achCheck()}
function achCheck(){
 const got=prog.ach=prog.ach&&typeof prog.ach==='object'?prog.ach:{},fresh=SavrulAch.collect(achLife(),achState(),got);
 for(const a of fresh){a.got=coinCredit('ach:'+a.id+':'+a.tier,a.coin);achJust.push(a);stat('achievement',{id:a.id,tier:a.tier})}
 saveProg();return fresh}
function achNote(){achCheck();if(!achJust.length)return;const sum=achJust.reduce((n,a)=>n+a.got,0);
 endNote('',(achJust.length===1?'Yeni başarım: '+achJust[0].n:achJust.length+' yeni başarım')+(sum?' (+'+sum+' Hamur Coin)':''))}
function openAch(from){
 achFrom=from;achCheck();const items=SavrulAch.view(achLife(),achState()),list=$('achList'),fresh=new Set(achJust.map(a=>a.id));achJust=[];
 show('ach');$('achCount').replaceChildren(EVI('trophy_s'),SavrulAch.done(items)+'/'+SavrulAch.total);
 // Önce bitmeye en yakın olanlar; tamamlananlar sonda.
 const part=a=>Math.min(1,a.value/a.goal);
 list.replaceChildren(...items.sort((a,b)=>a.full-b.full||fresh.has(b.id)-fresh.has(a.id)||part(b)-part(a)).map(a=>{
  const li=mk('li','ach t'+a.tier),medal=mk('span','ach-medal'),img=mk('img'),text=mk('div','ach-text'),head=mk('b','',a.n),stars=mk('span','ach-stars','★'.repeat(a.tier)+'☆'.repeat(3-a.tier));
  img.src=a.i;img.alt='';medal.append(img);stars.setAttribute('aria-label',a.tier+'/3');
  const bar=mk('div','pf-bar'),fill=mk('i');fill.style.width=(a.full?100:part(a)*100)+'%';bar.append(fill,mk('span','',a.full?'Tamamlandı':Math.min(a.value,a.goal)+' / '+a.goal));
  const foot=mk('div','ach-foot');foot.append(bar);if(!a.full){const c=mk('span','ach-coin','+'+a.coin);c.prepend(EVI('coin'));foot.append(c)}
  text.append(head,mk('small','',a.d(a.goal)),foot);li.append(medal,text,stars);if(fresh.has(a.id))li.append(mk('em','ach-new','Yeni'));return li}));
 list.scrollTop=0}
$('pfAch').addEventListener('click',()=>{audio();openAch('profile')});
$('achBack').addEventListener('click',()=>{if(achFrom==='profile')openProfile();else{show('events');eventPage('season')}});
const {campBonus,levelOf,coinItems}=SavrulMatchRewards;
function matchCoins(me,won,campFirst){if(!me||!me.human||tut||two())return null;
 const items=coinItems(game,me.ko,won,campFirst);
 const sum=items.reduce((a,b)=>a+b[1],0);if(!sum)return null;const id=Date.now().toString(36)+':'+Math.random().toString(36).slice(2,8),got=coinCredit('match:'+id,sum);return got?{sum:got,items,id}:null}
function showCoins(r){const e=$('eC');e.textContent='';e.className='reward ecoin';e.hidden=!r;if(!r)return;const i=document.createElement('i');i.className='hc';const b=document.createElement('b');b.textContent='+'+r.sum+' Hamur Coin';
 const sm=document.createElement('small');sm.textContent=r.items.map(x=>x[0]+' +'+x[1]).join(' · ');const dv=document.createElement('div');dv.append(b,sm);e.append(i,dv);
 // Rewarded ad: repeat this match's coins once. Hidden where ads are unavailable or used up today.
 const store=window.SavrulCoinStore;if(!store?.canAdvertise||!store.adsLeft())return;
 const x2=mk('button','edouble');x2.type='button';x2.append(mk('i','play'),mk('b','','2 kat'));
 x2.setAttribute('aria-label','Reklam izle, '+r.sum+' Hamur Coin daha kazan');
 x2.addEventListener('click',async ev=>{ev.stopPropagation();if(x2.disabled)return;x2.disabled=true;x2.querySelector('b').textContent='Reklam…';
  try{const n=await store.doubleMatch(r);
   if(n>0){stat('match_double',{amount:n});x2.remove();b.textContent='+'+(r.sum+n)+' Hamur Coin';sm.textContent+=' · Reklam ×2';e.classList.remove('has-x2');e.classList.add('doubled');sfx.pick();buzz(30);confetti($('endConfetti'))}
   else{x2.disabled=false;x2.querySelector('b').textContent='2 kat';toast('Reklam tamamlanmadı, ödül eklenmedi.')}}
  catch(err){x2.remove();toast(err?.message||'Reklam şu anda açılamadı.')}});
 e.classList.add('has-x2');dv.append(x2)}
/* Hamur Kartı puanı: maç XP'si + günlük görevler. Kademe atlayınca maç sonunda duyurulur. */
const CARD_DAILY=40,CARD_BONUS=60;let cardJust=null;
function cardPoints(n){try{const r=workshop.cardXp(n);if(!r.ok||!r.gained)return;
 if(r.after>r.before)stat('card_tier',{tier:r.after,gold:workshop.card().gold});if(!cardJust)cardJust={g:0,before:r.before,after:r.after};cardJust.g+=r.gained;cardJust.after=r.after;eventCounter()}catch(e){}}
function cardNote(){const c=cardJust;cardJust=null;if(!c)return;
 endNote('',c.after>c.before?'Hamur Kartı '+c.after+'. kademe açıldı! Ödülünü Etkinlikler’den al':'Hamur Kartı +'+c.g+' puan')}
function coinCredit(id,amount){try{const r=workshop.credit([{id,amount}]);return r&&r.amount||0}catch(e){return 0}}
function daily(k,n){achBump(k,n);ensureDaily();const d=prog.daily;let ch=false;
 for(const it of d.list){const m=DAILY[it.id];if(it.done||m.k!==k)continue;it.p=Math.min(m.n,it.p+n);ch=true;
  if(it.p>=m.n){it.done=true;stat('daily_task',{task:m.k});const got=coinCredit('daily:'+d.date+':'+m.k,m.c);dailyJustDone.push(m.t+(got?' (+'+got+' Hamur Coin)':''));if(got)cardPoints(CARD_DAILY);const s=prog.streak;s.n=s.last===yesterday()?s.n+1:s.last===today()?s.n:1;s.last=today();
   if(d.list.every(x=>x.done)){const b=coinCredit('daily:'+d.date+':all',DAILY_BONUS);if(b){dailyJustDone.push('Tüm günlük görevler (+'+b+' Hamur Coin bonus)');cardPoints(CARD_BONUS)}}}}
 if(ch)saveProg()}
if(!unlocked().has(cfg.hat0))cfg.hat0=0;if(!unlocked().has(cfg.hat1))cfg.hat1=1;

/* ---------- assets ---------- */
const IMG={};let loaded=0;
const FILES=[...MAPS.map(level=>level.bg),...terrain.textures.map(n=>'terrain_'+n),...scenes.pieces,'chars','crate','heart','heart_e','btn_jump','btn_fire','b_ball','b_bubble','b_confetti','b_rocket','b_boom','lock',
 ...Object.keys(WP).map(w=>'w_'+w),...HATS.map(h=>'hat_'+h.n),
 ...[0,1,2,3].flatMap(i=>[0,1,2].map(k=>`face_${i}_${k}`)),'sc/podium2','sc/imprint','sc/parts','sc/studio',...['ko','safe','light','dizzy'].map(m=>'med_'+m),
 ...['wood','stone','cloud'].flatMap(t=>[`fg_${t}_l`,`fg_${t}_r`,...[0,1,2,3,4,5].map(k=>`deco_${t}_${k}`)])];
// İlk maç için gerekli resimler hazır olduğunda lobi açılır. Diğer
// arenalar, portreler ve sonuç görselleri boşta kaldıkça yüklenir.
const firstBg=(MAPS[cfg.map]||MAPS[0]).bg;
const critical=new Set(FILES.filter(f=>f===firstBg||!/^(bg_|face_|med_|sc\/podium|deco_|fg_)/.test(f)));
let ready=0;
const ok=n=>{const i=IMG[n];return!!(i&&i.complete&&i.naturalWidth>0)};
const BGT={wood:'#3a143a2a',stone:'#08203c26',cloud:'#0c063016',clay:'#00000000'};
function requestAsset(f,low=false){
 if(IMG[f]){if(!low)IMG[f].fetchPriority='high';return IMG[f]}
 const i=IMG[f]=new Image();i.decoding='async';if(low)i.fetchPriority='low';
 // Resmi yüklenirken çöz: ilk maç karesinde çözme takılması ve geç görünme olmasın.
 i.onload=()=>{(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(done)};i.onerror=()=>done();
 let counted=false;function done(){if(counted)return;counted=true;
 loaded++;
 if(critical.has(f)){
  ready++;paintQuick();
  if(ready===critical.size)(window.requestIdleCallback||(fn=>setTimeout(fn,50)))(loadRest,{timeout:500});
 }
 if((f==='sc/imprint'||f==='sc/parts'||f==='sc/studio')&&!$('menu').hidden)lobbyPlayer();
 if(loaded===FILES.length){
  clayFX?.rest();
  if(!$('online').hidden&&!ON&&$('onMapOptions').hidden)onSetupUI();
  if(!$('profile').hidden){
   for(const b of $('pfGrid').querySelectorAll('button'))drawAvatar(b.querySelector('canvas'),b.dataset.avatar);
   drawAvatar($('pfAv'),onCfg.av);
  }
 }
}i.src='assets/'+f+'.webp';return i}
function loadRest(){for(const f of FILES)if(!IMG[f])requestAsset(f,true)}
for(const f of critical)requestAsset(f);

/* ---------- screen ---------- */
let cw,ch,dpr,as0,as,ax,ay;const SA={t:0,r:0,b:0,l:0},cam={x:W/2,y:H/2,z:1};
const coarse=matchMedia('(pointer:coarse)');
const saEl=document.createElement('div');saEl.style.cssText='position:fixed;inset:0;pointer-events:none;visibility:hidden;padding:var(--sat) var(--sar) var(--sab) var(--sal)';document.body.append(saEl);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
/* Uyarlanır kalite: zayıf cihazda maç sırasında kare hızı düşerse çözünürlük kademeli iner, en sonda efektler azalır.
   0 tam, 1 = 1,5x, 2 = 1x, 3 = 1x + az efekt. Kademe inmek işe yaramazsa (düşük güç modu gibi 30 kareye sabit cihaz)
   ilk kaliteye dönülür ve oturum boyunca denenmez. İşe yarayan seviye saklanır; haftada bir kademe geri açılır. */
const QKEY='savrul_q2',qSave=()=>{try{localStorage.setItem(QKEY,QL+':'+Date.now())}catch(e){}};
let QL=(()=>{try{const [l,t]=(localStorage.getItem(QKEY)||'0:0').split(':').map(Number),q=Math.min(3,Math.max(0,l|0));return q&&Date.now()-t>7*864e5?q-1:q}catch(e){return 0}})(),
 qT=0,qGood=0,qEma=16.7,qBase=null,qLock=false;
const qCap=()=>[2,1.5,1,1][QL];
function qualitySet(l){QL=l;qT=qGood=0;resize()}
function qualityTick(raw){if(qLock||cfg.saver||state!=='play'||demo||document.hidden||raw>250)return;qEma+=(raw-qEma)*.05;
 if(qEma<=26){qT=Math.max(0,qT-raw/2000);if(qBase&&(qGood+=raw/1000)>3){qBase=null;qSave();stat('quality_drop',{level:QL})}return}
 qGood=0;qT+=raw/1000;if(qT<3)return;
 if(QL<3){if(!qBase)qBase={l:QL,ms:qEma};qualitySet(QL+1);return}
 qLock=true;if(qBase&&qEma>qBase.ms*.85)qualitySet(qBase.l);else if(qBase){qSave();stat('quality_drop',{level:QL})}qBase=null}
function resize(){dpr=cfg.saver?1:Math.min(qCap(),devicePixelRatio||1);cw=innerWidth;ch=innerHeight;cv.width=cw*dpr;cv.height=ch*dpr;as0=Math.min(cw/W,ch/H);
 const s=getComputedStyle(saEl);SA.t=parseFloat(s.paddingTop)||0;SA.r=parseFloat(s.paddingRight)||0;SA.b=parseFloat(s.paddingBottom)||0;SA.l=parseFloat(s.paddingLeft)||0;
 $('tutorialHud').style.setProperty('--hud-inset',hudLayout(cw,ch,SA,2,true,coarse.matches).left+'px');
 applyCam()}
function applyCam(){let mp=null;try{mp=map}catch(e){}if(mp&&mp.bx){const map=mp;const bw=map.bx[1]-map.bx[0],zm=cw/(as0*bw);if(cam.z<zm)cam.z=zm;const hv=cw/(as0*cam.z)/2;cam.x=clamp(cam.x,map.bx[0]+hv,map.bx[1]-hv)}as=as0*cam.z;ax=cw/2-cam.x*as;ay=ch/2-cam.y*as}
addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
resize();
const BR=()=>clamp(Math.min(cw,ch)*.1,30,46)*[.82,1,1.2][cfg.btn];

/* ---------- sound ---------- */
let ac=null,mus=null;
function audio(){try{if(!ac&&window.AudioContext)ac=new AudioContext();ac&&ac.state!=='running'&&ac.resume()}catch(e){}if(cfg.music)musicStart()}
function snd(f1,f2,d,type,vol,preview=false){if(!ac||(!preview&&(!cfg.sfx||demo)))return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}}
function cheer(id,preview=false){
 const words=workshopArt.CHEER_WORDS;
 if(!words[id]||(!preview&&!cfg.sfx))return;
 if(preview)audio();
 const tones={yay:[420,800],wow:[380,650],ta:[620,900],slide:[500,260],flip:[390,1190]};
 const fallback=()=>snd(...tones[id],.34,'triangle',.13,preview);
 const speech=window.speechSynthesis;
 if(!speech||!window.SpeechSynthesisUtterance){fallback();return}
 // Söz balonuyla aynı dilde okunur; o dilin sesi yoksa kısa melodi çalar.
 const lang=window.SavrulI18n?.lang||'tr',voice=speech.getVoices().find(candidate=>candidate.lang.toLowerCase().startsWith(lang));
 if(!voice){fallback();return}
 const utterance=new SpeechSynthesisUtterance(window.SavrulI18n?.plain(words[id])??words[id]);utterance.lang=voice.lang;utterance.voice=voice;
 utterance.rate=1.05;utterance.onerror=fallback;speech.speak(utterance);
}
const sfx={shoot:()=>snd(700,240,.07,'square',.04),hit:()=>snd(260,90,.15,'sawtooth',.08),boom:()=>snd(140,35,.5,'sawtooth',.16),jump:()=>snd(300,620,.1,'sine',.05),
 ko:()=>snd(900,60,.7,'triangle',.15),pick:()=>snd(600,1400,.18,'sine',.1),beep:()=>snd(520,520,.12,'sine',.08),go:()=>snd(880,880,.25,'sine',.1),punch:()=>snd(180,60,.12,'square',.1),step:()=>snd(660,1320,.22,'triangle',.1)};
const mtof=m=>440*Math.pow(2,(m-69)/12),CHORDS=[[48,[0,4,7,12]],[45,[0,3,7,12]],[41,[0,4,7,12]],[43,[0,4,7,11]]];
function musicStart(){if(!ac||mus||!cfg.music)return;const g=ac.createGain();g.gain.value=.05;g.connect(ac.destination);mus={g,next:ac.currentTime+.1,step:0}}
function musicStop(){if(mus){try{mus.g.disconnect()}catch(e){}mus=null}}
function note(m,t,d,type,v){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=mtof(m);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(mus.g);o.start(t);o.stop(t+d)}
function musicTick(){if(!mus||!ac)return;const e=60/132/2;
 if(mus.next<ac.currentTime-1)mus.next=ac.currentTime+.1; // sekme arka plandayken kaçan notalar bir anda kurulmaz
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
let falls=[],traps=[],mxp={ko:0,dmg:0},rings=[],stars=[],amb=[],flashA=0,hitstop=0,demo=false,introT=0,irisT=0;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,FX=()=>!cfg.saver&&!RM&&QL<3;
let PC=COL.slice(),ON=null;const pname=p=>p.nm||NAMES[p.i]||'Oyuncu',meI=()=>ON&&game.kind==='online'?ON.me:0;
const CLIPUI={cp:null,raf:0,last:0,wait:0,url:null,blob:null,busy:false,job:0};
let game={kind:'quick',lvl:0},G=G0,rec=[],rp=null,lastKO=null,tut=null,boostNote=null,hitLog=[],best=null,bestPend=null,recAcc=0,clipP=null;
/* maç başında etkin Atölye yükseltmelerini kısa bir satırla göster */
function boostSummary(p){if(!p)return null;const a=workshop.abilities,out=[];
 for(const k of Object.keys(a)){const l=AB(p,k);if(l)out.push(a[k].name+' '+l)}
 let w=0;for(const n of Object.keys(WP)){const lo=p.loadout?.[n];if(lo&&(lo.damage||lo.duration||lo.perk))w++}
 if(w)out.push(w+' silah güçlü');return out.length?out.join(' · '):null}
const two=()=>game.kind!=='camp'&&game.kind!=='tut'&&game.kind!=='demo'&&game.kind!=='online'&&game.kind!=='train'&&game.kind!=='league'&&cfg.mode==='2p';
// Her haritanın kendi süsleri (art/haz/sus.py)
const PROPS={bg_sunset:['wood_0','wood_1','wood_2','wood_3','wood_4','wood_5'],bg_lake:['stone_0','stone_1','stone_2','stone_3','stone_4','stone_5'],
 bg_night:['cloud_0','cloud_1','cloud_2','cloud_3','cloud_4','cloud_5'],bg_meadow:['wood_0','wood_1','wood_5','stone_2','stone_0'],bg_istanbul:['wood_3','wood_4','cloud_5'],
 bg_cappadocia:['stone_1','wood_2','wood_4','wood_0'],bg_kyoto:['stone_3','stone_1','stone_2'],bg_paris:['wood_3','stone_2','cloud_5'],bg_venice:['wood_3','cloud_5','stone_2'],
 bg_rio:['wood_0','wood_3','stone_5','cloud_5'],bg_cairo:['stone_1','wood_2','wood_4','cloud_3'],bg_newyork:['wood_2','wood_4','cloud_5','wood_3'],
 bg_iceland:['cloud_4','stone_1','wood_4'],bg_singapore:['stone_0','stone_2','cloud_5','cloud_3'],bg_pamukkale:['stone_2','stone_0','cloud_5']};
// Esneyen bitkiler, zıplayan hayvanlar
const SOFT=new Set(['wood_0','wood_5','stone_0','stone_2','stone_4','wood_4'].map(n=>'deco_'+n)),HOP=new Set(['deco_stone_5','deco_cloud_5']);
function buildMap(i){map=MAPS[i];requestAsset(map.bg);plats=map.p.map(([x,y,w,mx=0,my=0,sp=0],index)=>
 terrain.prepare({x0:x,y0:y,x,y,w,mx,my,sp,dx:0,dy:0,deco:[]},map.bg,index));
 let sd=i*977+13;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const kinds=PROPS[map.bg];
 plats.forEach((pl,at)=>{
  // Süs tuzağın üstüne gelmez.
  const busy=(map.tr||[]).filter(t=>t.pl===at).map(t=>t.o);
  const n=pl.w>420?3:1,seg=(pl.w-60)/n;
  for(let k=0;k<n;k++){
   const skip=r()<.24,o=30+seg*k+r()*seg*.75,name='deco_'+kinds[r()*kinds.length|0],f=r()<.5?-1:1,ph=r()*6;
   if(!skip&&!busy.some(b=>Math.abs(b-o)<62)&&pl.material!=='pool')pl.deco.push({name,o,f,ph});
  }
 });
 traps=game.kind==='tut'?[]:map.tr||[];SavrulHazards.prepare(map.bg);SavrulHazards.pic(LOOT.BY_MAP[map.bg]);SavrulHazards.pic('ozel_sandik');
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
function mkP(i,x,o){const player={};actions.reset(player);return Object.assign(player,{i,human:false,dummy:false,x,y:300,vx:0,vy:0,face:x<W/2?1:-1,ground:null,lastSurface:null,stepFx:0,tilt:0,jumps:1,drop:0,stun:0,inv:0,jb:0,coy:0,
  dmg:0,lives:3,wp:'pistol',ammo:Infinity,weaponTime:Infinity,appearance:null,loadout:null,cd:0,walk:0,dead:false,out:false,rT:0,lastBy:-1,lastT:0,lastWp:'',ko:0,falls:0,punch:0,dj:0,ai:{jt:0},hat:-1,sq:0,hT:0,sp:0,kT:0,ex:'normal',exT:0,streak:0},o)}
function resetFx(){clayFX?.clear();bolts=[];lootTip=lootSeen=null;for(const h of SavrulHazards.LIST[map.bg]||[]){h.st=null;h.hitAt=-9}portalFx.at=-9;portalFx.clk=-9;hill=null;coins=[];coinT=1;for(const p of P||[])p.score=0;if(CLIPUI.for)resetClip();falls=[];mxp={ko:0,dmg:0};bullets=[];parts=[];texts=[];crates=[];feed=[];booms=[];rec=[];rings=[];stars=[];rp=null;lastKO=null;evS={n:-1,c:0,q:-1,plat:null};hitLog=[];best=null;bestPend=null;recAcc=0;crateT=6;T=0;shake=0;flashA=0;hitstop=0;stopT=-9}
function startDemo(){demo=true;PC=COL.slice();tut=null;game={kind:'demo',lvl:0,speed:1,knock:1,wp:'pistol',inf:false,noCrate:false,diff:1,time:0,clock:0,timeout:false};G=G0;
 buildMap(3);const sx=[W/2-240,W/2+240,W/2-80,W/2+80];
 P=sx.map((x,i)=>mkP(i,x,{lives:99,dmg:rnd(0,60),hat:Math.random()*HATS.length|0}));resetFx();crateT=1.5;
 cam.x=W/2;cam.y=H/2;cam.z=1;applyCam()}
const stat=(n,p)=>{try{window.SavrulStats?.track(n,p)}catch(e){}};
function startGame(kind,lvl,opts){audio();demo=false;stat('match_start',{kind,rule:(kind==='quick'||kind==='custom')&&cfg.rule||'ffa',bots:kind==='quick'||kind==='custom'?cfg.bots:0,two:kind!=='camp'&&kind!=='train'&&kind!=='tut'&&cfg.mode==='2p'});PC=COL.slice();$('intro').hidden=true;$('cf').textContent='';
 const L=kind==='camp'?CAMP[lvl]:{},isTut=kind==='tut',isTrain=kind==='train',LG=kind==='league'?opts:null,tp=kind!=='camp'&&!LG&&!isTut&&!isTrain&&cfg.mode==='2p';
 game={kind,lvl:lvl||0,speed:L.speed||1,knock:L.knock||1,wp:L.wp||'pistol',inf:!!L.wp,noCrate:!!L.wp||isTut||isTrain,diff:kind==='camp'?L.diff:LG?LG.fmt.bot.diff:cfg.diff,
  time:LG?LG.fmt.time:kind==='quick'||kind==='custom'?cfg.time:0,noEv:(kind==='quick'||kind==='custom')&&cfg.ev===0,clock:0,timeout:false,
  upgrades:!tp&&(kind==='quick'||kind==='custom'||isTrain),rule:kind==='camp'?(L.rule||'ffa'):(kind==='quick'||kind==='custom')&&RULES.includes(cfg.rule)?cfg.rule:'ffa'};
 G=G0*(L.grav||1);
 const mi=kind==='camp'?L.map:LG?LG.map:isTut||isTrain?0:cfg.map;
 buildMap(MAPS[mi]?mi:Math.floor(Math.random()*MAPS.length));
 const lives=isTut||isTrain||scoreMode()?99:LG?LG.fmt.lives:kind==='camp'?(L.lives||3):cfg.lives,n=LG?2:rule()==='team'?4:isTut?2:isTrain?3:tp?2:1+(kind==='camp'?L.bots:cfg.bots);
 const sx=n===2?[W/2-220,W/2+220]:[W/2-240,W/2+240,W/2-80,W/2+80],un=unlocked();
 P=Array.from({length:n},(_,i)=>mkP(i,sx[i],{human:i===0||(tp&&i===1),...((i===0||tp&&i===1)?workshop.snapshot(i,game.upgrades):{}),dummy:(isTut||isTrain)&&i>0,dmg:isTut&&i===1?70:0,lives,wp:game.wp,
  ...(isTrain&&i>0?{nm:'Kukla '+i}:{}),
  hat:i===0?(un.has(cfg.hat0)?cfg.hat0:-1):tp&&i===1?(un.has(cfg.hat1)?cfg.hat1:-1):isTut||isTrain?-1:Math.random()*HATS.length|0}));
 // Sıralama: yalnız botlara karşı Hızlı Oyna ve Özel Maç (aynı cihazda iki kişi hariç) bilet alır.
 if(window.SavrulRank){if((kind==='quick'||kind==='custom')&&!tp)SavrulRank.start({diff:game.diff,foes:rule()==='team'?2:n-1,lives});else SavrulRank.cancel()}
 if(!isTut&&!isTrain)for(const p of P)if(p.human)p.st=STANCE[cfg.stance]||null;
 if(isTrain){trainOpts=opts||trainOpts||{};trainSetup(P[0],trainOpts)}else if(!isTut)givePersonalities();
 // Hamur Ligi: eşit hamur (atölye yükseltmesi yok), duruşlar seçimden, bot gücü rütbeden.
 game.lg=LG;if(LG){P[0].st=STANCE[LG.st0]||null;P[1].st=STANCE[LG.st1]||null;P[1].ai.sk=LG.fmt.bot.sk}
 for(const p of P){p.guardPlus=.1*AB(p,'guard');p.guardCut=.3*AB(p,'guard');p.jumps=maxJumps(p)}
 resetFx();dailyJustDone=[];cardJust=null;irisT=RM?0:.7;boostNote=isTrain?(boostSummary(P[0])||'kuklaları düşür, silahları dene'):game.upgrades?boostSummary(P[0]):null;
 tut=isTut?{step:0,moved:0,shots:0,done:0}:null;
 cam.x=W/2;cam.y=H/2;cam.z=1;applyCam();
 state='count';stT=3;sfx.beep();clearInput();warmMatch();
 hideAll();if(isTut)tutorial.toggleHud(true);$('pz').hidden=false;$('trainBar').hidden=!isTrain;document.body.classList.add('playing')}
/* antrenman alanı: kuklalar, sınırsız can, ödül yok; atölyeden gelen deneme seviyeleri yalnız burada geçerli */
let trainOpts=null;
function trainSetup(p,o){
 const lv=n=>clamp(n|0,0,3);
 if(o.ability&&Object.hasOwn(workshop.abilities,o.ability.key))p.abilities={...p.abilities,[o.ability.key]:lv(o.ability.level)};
 if(o.weapon&&WP[o.weapon.name]){const cur=p.loadout?.[o.weapon.name]||{};p.loadout={...p.loadout,[o.weapon.name]:{...cur,damage:lv(o.weapon.damage??cur.damage),duration:o.weapon.name==='pistol'?0:lv(o.weapon.duration??cur.duration),perk:lv(o.weapon.perk??cur.perk)}}}
 const w=WP[o.wp]?o.wp:'pistol';p.wp0=w;equip(p,w)}
// Use the same model and proportions in hand, in the HUD and in the lobby.
// Omit the loadout in online selection, where upgrades are disabled.
function weaponImage(name,loadout){
 return clayFX?.model({...loadout?.[name],name}) || IMG['w_'+name];
}
function trainMark(){
 const player=P[0];
 for(const b of document.querySelectorAll('#trainBar [data-w]')){
  const id=b.dataset.w,skin=player?.loadout?.[id]?.skin||'original';
  b.setAttribute('aria-pressed',String(id===player?.wp));
  const im=weaponImage(id,player?.loadout),key=skin+'|'+im?.src;
  if(b.dataset.skin!==key){
   b.replaceChildren(workshopArt.toyIcon(im,skin));
   b.dataset.skin=key;
  }
 }
}

/* ---------- input ---------- */
const inp=[0,1].map(()=>({mx:0,pull:false,deep:false,hold:{from:null,at:0},fire:false,jump:false,jp:false,move:null})),touches=new Map(),keys={};
function clearInput(){touches.clear();for(const code of Object.keys(keys))delete keys[code];for(const k of inp){k.mx=0;k.move=null;k.pull=k.deep=k.fire=k.jump=k.jp=false;k.hold.from=null}}
const actionKeys=['jump','fire','move'],layKeys=[...actionKeys,'stick'];
function layout(){
 const bottom=ch-SA.b, left=SA.l, right=cw-SA.r, width=right-left;
 const pair=state!=='layout'&&two();
 const r=pair?Math.min(BR(),width*.04):BR();
 const mr=Math.max(23,r*.78);
 function controls(mirror){
  const at=(x,y)=>({x:mirror?left+x:right-x,y:bottom-y});
  const zone=pair?(mirror?[left,left+width*.22]:[right-width*.22,right]):mirror?[cw*.5,right]:[left,cw*.5];
  /* iki kişide üç tuş alt kenarda yan yana: oyun alanının ortasına taşmaz */
  const jump=at(pair?width*.25:r*3.6+16,r+14);
  const fire=at(pair?width*.41:r+18,pair?r+14:r*1.9+14);
  const move=at(pair?width*.325:r*3.6+16,pair?r+14:r*2.4+mr+14);
  const c={zone,jump,fire,move,r,mr};
  if(pair||!cfg.lay)return c;
  for(const key of actionKeys){
   const point=cfg.lay[key], radius=buttonRadius(c,key)+4;
   if(point)c[key]={x:clamp(point[0]*cw,left+radius,right-radius),y:clamp(point[1]*ch,SA.t+radius,bottom-radius)};
  }
  c.zone=(c.jump.x+c.fire.x)/2>cw/2?[0,cw*.5]:[cw*.5,cw];
  if(!cfg.lay.move){
   // Older layouts stored only jump and fire. Find space on their side.
   for(const side of [1,-1]){
    const target=at(r*3.6+16,r*2.4+mr+14);
    target.x=c.zone[0]===0?right-r*3.6-16:left+r*3.6+16;
    if(side<0)target.x=c.zone[0]===0?right-mr-14:left+mr+14;
    for(let y=target.y;y>SA.t+mr;y-=12){
     if(['jump','fire'].every(k=>Math.hypot(c[k].x-target.x,c[k].y-y)>mr+buttonRadius(c,k)+6)){
      c.move={x:target.x,y};return c;
     }
    }
   }
  }
  return c;
 }
 const all=pair?[controls(true),controls(false)]:[controls(!!cfg.hand)];
 for(const c of all)c.stick=SavrulControls.stick(pair?null:cfg.lay?.stick,c.zone,{cw,ch,sa:SA},r*1.3);
 return all;
}
function buttonRadius(c,key){return key==='move'?c.mr:key==='stick'?c.stick.R:key==='fire'?c.r*1.15:c.r}
function closestButton(x,y,names=actionKeys){
 let best=null,dist=1.22;
 layout().forEach((c,i)=>{
  for(const key of names){
   const d=Math.hypot(x-c[key].x,y-c[key].y)/buttonRadius(c,key);
   if(d<dist){best={i,key};dist=d}
  }
 });
 return best;
}
function requestMove(i){
 const mx=axis(i);
 inp[i].move=Math.abs(mx)>.28?Math.sign(mx):0;
}
let drag=null;
cv.addEventListener('pointerdown',e=>{e.preventDefault();const x=e.clientX,y=e.clientY;
 if(state==='replay'){clipFinish();return}
 if(!['play','count','ending','layout'].includes(state))return;
 const button=closestButton(x,y,state==='layout'?layKeys:actionKeys);
 if(state==='layout'){
  // Parmak tuşun neresinden tuttuysa orada kalır; ikinci parmak süren taşımayı bozmaz.
  if(button&&!drag){const at=layout()[0][button.key];drag={id:e.pointerId,k:button.key,dx:at.x-x,dy:at.y-y}}
  return;
 }
 audio();
 if(button){
  const {i,key}=button;
  touches.set(e.pointerId,{p:i,kind:key,oy:y,up:false});
  if(key==='jump')inp[i].jp=true;
  if(key==='move'&&state==='play')requestMove(i);
  sync();return;
 }
 const L=layout();
 for(let i=0;i<L.length;i++)if(x>=L[i].stick.zone[0]&&x<=L[i].stick.zone[1]&&y>L[i].stick.top){
  for(const t of touches.values())if(t.p===i&&t.kind==='stick')return;
  touches.set(e.pointerId,{p:i,kind:'stick',ox:x,oy:y,x,y,up:false});sync();return}});
addEventListener('pointermove',e=>{
 if(drag&&drag.id===e.pointerId){
  const c=layout()[0],r=buttonRadius(c,drag.k)+4;
  const x=clamp(e.clientX+drag.dx,SA.l+r,cw-SA.r-r),y=clamp(e.clientY+drag.dy,SA.t+r+46,ch-SA.b-r);
  if(layKeys.some(k=>k!==drag.k&&Math.hypot(c[k].x-x,c[k].y-y)<r+buttonRadius(c,k)))return;
  const next=Object.fromEntries(layKeys.map(k=>[k,[c[k].x/cw,c[k].y/ch]]));
  next[drag.k]=[x/cw,y/ch];cfg.lay=next;return;
 }
 const t=touches.get(e.pointerId);if(!t)return;const R=layout()[0].r*1.3;
 if(t.kind==='fire'){if(t.oy-e.clientY>R*.7&&!t.up){t.up=true;inp[t.p].jp=true}return}
 if(t.kind!=='stick')return;t.x=e.clientX;t.y=e.clientY;
 let dx=t.x-t.ox,dy=t.y-t.oy,m=Math.hypot(dx,dy);if(m>R){t.ox=t.x-dx/m*R;t.oy=t.y-dy/m*R}
 if((t.y-t.oy)/R<-.65&&!t.up){t.up=true;inp[t.p].jp=true}else if((t.y-t.oy)/R>-.3)t.up=false;sync()});
const up=e=>{if(drag&&drag.id===e.pointerId){drag=null;saveCfg()}if(touches.delete(e.pointerId))sync()};addEventListener('pointerup',up);addEventListener('pointercancel',up);
function sync(){const R=layout()[0].r*1.3;for(const k of inp){k.mx=0;k.pull=k.deep=k.fire=k.jump=false}
 for(const t of touches.values()){const k=inp[t.p];if(t.kind==='fire')k.fire=true;else if(t.kind==='jump')k.jump=true;
  else if(t.kind==='stick')Object.assign(k,SavrulControls.read((t.x-t.ox)/R,(t.y-t.oy)/R))}}
addEventListener('keydown',e=>{if(!keys[e.code]){const j=e.code==='KeyW'?0:e.code==='ArrowUp'?(two()?1:0):-1;if(j>=0)inp[j].jp=true;if(state==='play'&&e.code==='KeyE')requestMove(0);if(state==='play'&&e.code==='ShiftRight')requestMove(two()?1:0)}keys[e.code]=true;
 if(state==='intro'&&/Space|Enter/.test(e.code)){enterMenu();e.preventDefault()}
 if(state!=='menu'&&/Arrow|Space|Enter/.test(e.code)&&document.activeElement===document.body)e.preventDefault();if(e.code==='Escape')pause()});
addEventListener('keyup',e=>{keys[e.code]=false});
function axis(i){const k=inp[i],tp=two(),s0=i===0;
 const a=s0?(keys.KeyA||(!tp&&keys.ArrowLeft)):keys.ArrowLeft,d=s0?(keys.KeyD||(!tp&&keys.ArrowRight)):keys.ArrowRight;
 return clamp(k.mx+(d?1:0)-(a?1:0),-1,1)
}
// Aşağı komutu platforma ve suya göre süzülür; kurallar touch-controls.js içinde.
function humanDown(k,key,fire,p){
 if(!p)return key||k.pull;
 const still=!!(p.ground||p.hang),y=p.y+(still?10:-6);
 return SavrulControls.down(k.hold,{pull:k.pull,deep:k.deep,key,fire,still,hang:!!p.hang,t:T,below:plats.some(pl=>terrain.contains(pl,p.x,-4)&&terrain.height(pl,p.x)>y)});
}
function humanInput(i,p){const k=inp[i],tp=two(),s0=i===0;
 const dn=s0?(keys.KeyS||(!tp&&keys.ArrowDown)):keys.ArrowDown,f=s0?(keys.Space||keys.KeyF||(!tp&&keys.Enter)):keys.Enter;
 const fire=k.fire||!!f,o={mx:axis(i),move:k.move,down:humanDown(k,!!dn,fire,p),fire,jump:k.jp};k.jp=false;k.move=null;return o}

/* ---------- physics helpers ---------- */
// Platformdan inen, yalnız ayrıldığı platformun içinden geçer; alttaki platform onu tutar.
const floorsFor=p=>p.drop>0?plats.filter(pl=>pl!==p.dropPl):plats;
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
const flash=v=>{if(FX())flashA=Math.max(flashA,demo?v*.3:v)},
 // Vuruş vurgusu: yalnız bu cihazdaki oyuncu vurduğunda ya da vurulduğunda, kısa bir ağırlaşma. Oyun hiç tam donmaz;
 // art arda vuruşlarda tekrarlanmaz, çevrimiçinde hiç yapılmaz (kurucunun simülasyonu herkesin saatidir).
 HITSLOW=.3,isMine=p=>!!p&&p.human&&!p.remote,
 stop=(v,mine)=>{if(RM||!mine||game.kind==='online'||T-stopT<.4&&T>=stopT)return;stopT=T;hitstop=Math.min(.06,v)};let stopT=-9;
const shk=v=>{if(!cfg.saver)shake=Math.max(shake,v)};
// Comeback help: whoever has fewer lives than the leader (1 or 2 levels) is pushed less,
// comes back with a longer shield and sees crates fall near them. Lives are synced, so guests agree.
const props=SavrulProps,HELP=props.help;
function helpLv(p){return demo||tut?0:props.helpLevel(p,P,game.kind)}
function perfectGuard(q,by){if(!q||q.guard<=0||q.perfOf===q.guardT0||T-(q.guardT0??-9)>PERFECT.win)return;const a=P[by];if(!a||a===q||mates(q,a))return;
 q.perfOf=q.guardT0;q.recovery=0;q.perfects=(q.perfects|0)+1;
 if(Math.hypot(a.x-q.x,a.y-q.y)<PERFECT.near&&!a.dead){a.stun=Math.max(a.stun,PERFECT.stun);a.vx=Math.sign(a.x-q.x||-q.face)*PERFECT.push;a.slam=0}
 fxPerfect(q.x,q.y,q.human&&!q.remote);EV('P',q.x|0,q.y|0,q.i)}
function fxPerfect(x,y,mine){ring(x,y-27,70,'#fff',.3,7);ring(x,y-27,48,'#92edff',.24,5);sparks(x,y-27,1,6,'#aafaff',520);sparks(x,y-27,-1,6,'#aafaff',520);texts.push({x,y:y-80,txt:'Kusursuz!',c:'#1f8fd6',l:1});snd(880,1760,.14,'triangle',.08);if(mine)buzz(25)}
function hit(q,dx,dy,kn,dm,by,wp){if(actions.protectedNow(q)&&!q.dead)perfectGuard(q,by);if(q.inv>0||q.dead||actions.protectedNow(q)||mates(q,P[by]))return;q.slam=0;if(q.hang){q.hang=null;q.ledgeLock=.4}kn*=game.knock*stK(P[by])*stDef(q)*LOOT.power(P[by])*LOOT.guard(q)*(1-.07*AB(q,'armor'))*(1-Math.min(HELP.cap,HELP.kn*helpLv(q)));if(q.shieldT>0){kn*=1-ITEM.bubble.cut;dm*=1-ITEM.bubble.cut}
 q.frzT=0;q.dmg+=dm;if(q.dmg>=150&&q.dmg-dm<150&&P[by]&&P[by].human&&!P[by].remote&&!tut&&!demo&&game.kind!=='train')daily('dmg150',1);const m=1+q.dmg/90;q.vx=dx*kn*m;q.vy=Math.min(q.vy,dy*kn*m-140);q.ground=null;q.stun=Math.min(.7,.1*Math.min(1,kn/240)+kn*m/2400);q.sw=null;q.chg=0;
 {if(q.comboBy===by&&T-q.comboT<COMBO.gap)q.combo++;else q.combo=1;q.comboBy=by;q.comboT=T;if(q.combo>1)q.stun*=Math.max(COMBO.min,1-COMBO.cut*(q.combo-1));
  const a=P[by];if(a&&a!==q&&!a.dead){a.chaseT=CHASE.win;a.chaseQ=q.i;if(q.combo>=3&&FX()){if(q.cTx&&q.cTx.l>0){q.cTx.txt=q.combo+'x';q.cTx.l=.7;q.cTx.x=q.x;q.cTx.y=q.y-96}else{q.cTx={x:q.x,y:q.y-96,txt:q.combo+'x',c:'#f3c13a',l:.7};texts.push(q.cTx)}}}}
 {const a=P[by];if(a&&a!==q&&a.human&&!a.remote&&!tut&&!demo&&!two())mxp.dmg+=dm}
 setEx(q,'kizgin',1.1);if(P[by]&&P[by]!==q)setEx(P[by],'gul',.7);
 if(clayFX&&FX()&&state==='play'&&!demo&&dm>0)clayFX.impact(P[by],q,wp,T);
 q.lastBy=by;q.lastT=4;q.lastWp=wp;q.lastKm=kn*m;q.lastHitT=T;if(recOn())hitLog.push({x:q.x|0,y:q.y-24|0,c:q.appearance?workshop.pickColor(q.appearance.body):PC[q.i],dx,k:kn*m|0});q.hT=.35;q.sq=-.18;fxHit(q.x,q.y,q.i,dx,kn*m,dm,isMine(q),isMine(P[by]));EV('h',q.i,q.x|0,q.y|0,dx>0?1:-1,kn*m|0,Math.round(dm*10)/10,by,wp)}
function fxHit(x,y,qi,dx,km,dm,mine,byMe){shk(Math.min(16,2+km/180));burst(x,y-24,P[qi]?.appearance?workshop.pickColor(P[qi].appearance.body):PC[qi],6,190,5);sparks(x,y-26,dx,8,'#fff3c4',520);
 if(km>520){stop(km/9000,mine||byMe);ring(x,y-26,40+km/14,'#fff',.3,7)}
 // Keep the hit number beside the orbit, opposite the knockback when possible.
 const side=x<150?1:x>W-150?-1:dx>0?-1:1;
 const tx=workshopArt.hasOrbit(P[qi]?.appearance)?x+side*96:x;
 const ex=texts.find(t=>t.pi===qi&&t.l>.35);
 if(ex){ex.v+=dm;ex.txt='+'+Math.round(ex.v)+'%';ex.l=.9;ex.x=tx;ex.y=y-60}
 else texts.push({x:tx,y:y-60,txt:'+'+Math.round(dm)+'%',c:PC[qi],l:.9,pi:qi,v:dm});
 sfx.hit();if(mine)buzz(25)}
function fxBoom(x,y,k){k=k||1;booms.push({x,y,l:.45,k});ring(x,y,170*k,'#ffd166',.45,10);ring(x,y,110,'#fff',.25,6);flash(.25);burst(x,y,'#f3c13a',26,420,7);burst(x,y,'#e63946',14,300,6);shk(18);sfx.boom();buzz(50)}
function explode(x,y,o,damageScale,rad){const R=rad||140;fxBoom(x,y,R/140);EV('x',x|0,y|0);
 for(const q of P){if(q.dead)continue;const ex=q.x-x,ey=q.y-24-y,d=Math.hypot(ex,ey);if(d<R){const f=1-d/R*.5,l=d||1,own=q.i===o?.5:1;hit(q,ex/l,ey/l-.4,WP.rocket.blast*f*own*(1+(R-140)/420),q.i===o?0:18*f*damageScale,o,'rocket')}}}
function autoAim(p,spd){let best=null,bd=900;for(const q of P){if(q===p||q.dead||mates(q,p))continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(Math.abs(dy)<260&&d<bd){bd=d;best=q}}
 if(!best)return 0;let tx=best.x,ty=best.y;
 // Botlar için öngörü: merminin varış süresine göre rakibin gideceği yere nişan al.
 if(spd){const t=Math.min(.6,bd/spd);tx+=(best.vx||0)*t*.9;if(!best.ground)ty+=(best.vy||0)*t*.7}
 p.face=Math.sign(tx-p.x)||p.face;return clamp(Math.atan2(ty-p.y,Math.abs(tx-p.x)||1),-.45,.45)}
/* ---------- oyun türleri: tepe ve coin ---------- */
function hillPlats(){return plats.filter(pl=>!pl.ev&&pl.w>=HILL.w+20)}
function moveHill(){const L=hillPlats(),old=hill&&hill.pl,pick=L.filter(pl=>pl!==old);const pl=(pick.length?pick:L)[Math.random()*(pick.length||L.length)|0];
 if(!pl){hill=null;return}hill={pl,off:rnd(HILL.w/2,pl.w-HILL.w/2),t:HILL.move,own:-1,cont:false};if(old){ring(hillX(),hillY()-20,90,'#ffd166',.4,6);snd(500,900,.15,'triangle',.06)}}
const hillX=()=>hill.pl.x+hill.off,hillY=()=>terrain.height(hill.pl,hillX());
const onHill=p=>!!hill&&!p.dead&&!p.out&&p.ground===hill.pl&&Math.abs(p.x-hillX())<HILL.w/2;
function dropCoin(x,y,vx,vy){coins.push({x,y,vx:vx||0,vy:vy||0,ground:null,t:0})}
function spawnCoin(){const L=plats.filter(pl=>!pl.ev);const pl=L[Math.random()*L.length|0];if(!pl)return;dropCoin(pl.x+rnd(30,pl.w-30),-30,0,0)}
function modeTick(dt){const r=rule();
 if(r==='hill'){if(!hill||!plats.includes(hill.pl))moveHill();if(!hill)return;
  if((hill.t-=dt)<=0)moveHill();
  const inside=P.filter(onHill);hill.cont=inside.length>1;hill.own=inside.length===1?inside[0].i:-1;
  if(hill.own>=0){const p=P[hill.own],was=Math.floor(p.score);p.score+=dt;if(Math.floor(p.score)>was&&p.human&&!p.remote)snd(700,760,.04,'sine',.03)}}
 if(r==='coin'){coinT-=dt;if(coinT<=0){coinT=COINS.every;if(coins.length<COINS.max)spawnCoin()}
  for(const c of coins){c.t+=dt;
   if(c.ground){if(!plats.includes(c.ground)){c.ground=null;continue}c.x+=c.ground.dx;c.y=terrain.height(c.ground,c.x)}
   else{const py=c.y;c.vy=Math.min(c.vy+G*.6*dt,700);c.x+=c.vx*dt;c.vx*=Math.pow(.6,dt);c.y+=c.vy*dt;
    const floor=c.vy>0&&terrain.landing(plats,c.x,py,c.x,c.y);if(floor){c.y=terrain.height(floor,c.x);c.vy=0;c.vx=0;c.ground=floor}}
   if(c.t<.35)continue;
   for(const p of P)if(!c.dead&&!p.dead&&!p.out&&Math.abs(p.x-c.x)<30&&Math.abs(p.y-24-(c.y-12))<40){c.dead=true;p.score++;
    texts.push({x:c.x,y:c.y-40,txt:'+1',c:'#c98a00',l:.7});burst(c.x,c.y-12,'#f3c13a',8,200,4);if(p.human&&!p.remote){snd(900,1300,.07,'sine',.05);buzz(8)}}}
  coins=coins.filter(c=>!c.dead&&c.y<scenes.edge&&c.x>-60&&c.x<W+60)}}
function modeGoal(p){const r=rule();
 if(r==='hill'&&hill&&!p.dead){const x=hillX();if(onHill(p))return{x:x+Math.sin(T*1.3+p.i)*HILL.w*.3,y:hillY()};return{x,y:hillY()}}
 if(r==='coin'){let best=null,bd=520;for(const c of coins){if(!c.ground)continue;const d=Math.abs(c.x-p.x)+Math.abs(c.y-p.y)*1.5;if(d<bd){bd=d;best=c}}return best&&{x:best.x,y:best.y}}
 return null}
function modeLeader(){return P.slice().sort((a,b)=>b.score-a.score||a.falls-b.falls)[0]}
function teamWinner(){const alive=new Set(P.filter(p=>!p.out).map(teamOf));if(alive.size===1)return [...alive][0];
 const sum=t=>P.filter(p=>teamOf(p)===t).reduce((a,p)=>a+Math.max(0,p.lives),0),dm=t=>P.filter(p=>teamOf(p)===t&&!p.out).reduce((a,p)=>a+p.dmg,0);
 return sum(0)!==sum(1)?(sum(0)>sum(1)?0:1):dm(0)<=dm(1)?0:1}
function drawHill(){if(!hill)return;const x=hillX(),y=hillY(),w=HILL.w,warn=hill.t<HILL.warn&&Math.floor(T*6)%2,c=hill.cont?'#ffffff':hill.own>=0?PC[hill.own]:'#ffd166';
 ctx.save();ctx.globalAlpha=warn?.35:.75;const g=ctx.createLinearGradient(0,y-150,0,y);g.addColorStop(0,c+'00');g.addColorStop(1,c+'88');ctx.fillStyle=g;ctx.fillRect(x-w/2,y-150,w,150);
 ctx.globalAlpha=warn?.5:1;ctx.lineWidth=5;ctx.strokeStyle=c;ctx.beginPath();ctx.ellipse(x,y,w/2,12,0,0,7);ctx.stroke();
 ctx.fillStyle=BRN;ctx.fillRect(x-2,y-118,5,118);ctx.fillStyle=hill.own>=0?PC[hill.own]:'#f3c13a';const wv=RM?0:Math.sin(T*6)*4;
 ctx.beginPath();ctx.moveTo(x+3,y-118);ctx.quadraticCurveTo(x+24,y-112+wv,x+44,y-104);ctx.lineTo(x+3,y-90);ctx.closePath();ctx.fill();ctx.restore()}
function drawCoins(){for(const c of coins){const bob=c.ground&&!RM?Math.sin(T*4+c.x)*3:0,sx=RM?1:Math.abs(Math.cos(T*3+c.x*.01))*.7+.3,y=c.y-14+bob;
 ctx.save();ctx.translate(c.x,y);ctx.scale(sx,1);ctx.fillStyle='#b9821c';ctx.beginPath();ctx.arc(0,2,11,0,7);ctx.fill();ctx.fillStyle='#f3c13a';ctx.beginPath();ctx.arc(0,0,11,0,7);ctx.fill();
 ctx.strokeStyle='#ffe9a3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.stroke();ctx.fillStyle='#fff8';ctx.beginPath();ctx.arc(-4,-4,3,0,7);ctx.fill();ctx.restore()}}
function drawTeamMarks(){if(rule()!=='team')return;for(const p of P){if(p.dead||p.out)continue;ctx.save();ctx.globalAlpha=.6;ctx.fillStyle=TEAM_C[teamOf(p)];ctx.beginPath();ctx.ellipse(p.x,p.y+2,26,7,0,0,7);ctx.fill();ctx.restore()}}
function throwTarget(p){if(p.stun>0||p.hang||p.dead)return null;
 for(const q of P)if(q!==p&&!q.dead&&!q.out&&!mates(q,p)&&q.guard>0&&Math.abs(q.x-p.x)<THROW.r&&Math.abs(q.y-p.y)<THROW.dy)return q;return null}
function fxThrow(px,py,qx,qy,mine){ring(qx,qy-24,64,'#fff',.3,6);burst(qx,qy-24,'#f3c13a',10,260,5);snd(240,520,.12,'square',.06);
 if(mine){buzz(30);pop(px,py-80,'Fırlat!',INK);if(!tut&&!demo&&game.kind!=='train')daily('throw',1)}}
function throwFoe(p,q){p.throws=(p.throws|0)+1;const dir=Math.sign(q.x-p.x)||p.face;p.face=dir;p.cd=THROW.cd;p.punch=.25;q.guard=0;
 fxThrow(p.x,p.y,q.x,q.y,p.human&&!p.remote);EV('t',p.i,p.x|0,p.y|0,q.x|0,q.y|0);
 hit(q,dir,-.65,THROW.kn,THROW.dm,p.i,'throw')}
function startSudden(){if(!SD.kinds.includes(game.kind)||rule()!=='ffa')return false;
 const live=P.filter(p=>!p.out);if(live.length<2)return false;const top=Math.max(...live.map(p=>p.lives)),lead=live.filter(p=>p.lives===top);
 if(lead.length<2||game.kind!=='online'&&!two()&&!lead.includes(P[0]))return false;
 game.sd=true;for(const p of live){if(!lead.includes(p)){burst(p.x,p.y-24,PC[p.i],14,260,6);p.out=p.dead=true;p.lives=0;continue}
  p.lives=1;p.dmg=SD.dmg;p.inv=Math.max(p.inv,1)}
 flash(.2);shk(10);snd(520,260,.5,'triangle',.08);buzz([40,30,40]);feed.unshift({t:'Uzatma! İlk savrulan kaybeder',l:3.5});feed.length=Math.min(feed.length,3);return true}
function shoot(p){if(clayFX&&FX())clayFX.markShot(p,T);const w=WP[p.wp],pk=PK(p);p.cd=w.rate*(p.wp==='pistol'?1-.12*pk:1);const ang=p.human&&(p.remote?p.aimOn:cfg.aim)||!p.human&&p.ai?.aimNow?autoAim(p,game.diff>0?w.spd||0:0):0;if(tut&&p.human&&tut.step===5)tut.shots++;
 const damageScale=workshop.multiplier(p.loadout?.[p.wp]),lvl=p.loadout?.[p.wp]?.damage||0;
 if(w.melee){p.punch=.16;fxPunch(p.x,p.y,p.face);EV('m',p.x|0,p.y|0,p.face);
  p.sw={t:CLASH.win,reach:84+14*pk,dy:-.45,kn:w.kn*(1+.1*pk),dm:w.dm*damageScale,wp:p.wp,lvl};
  if(lvl)ring(p.x+p.face*60,p.y-24,44+lvl*10,LVC[lvl],.25,6);if(pk)ring(p.x+p.face*(60+pk*10),p.y-24,30+pk*8,'#b98cf0',.2,4)}
 else{const n=(w.pellets||1)+(p.wp==='shot'?pk:0),fan=n>1?w.spread*((w.pellets||n)-1)/(n-1)*(1+.08*pk):0,
   jit=(w.spread||.02)*(p.wp==='smg'?1-.25*pk:1),spd=w.spd*(p.wp==='smg'?1+.08*pk:1),rad=w.rocket?140*(1+.15*pk):0;
  for(let k=0;k<n;k++){const a=ang+(n>1?(k-(n-1)/2)*fan:0)+(Math.random()-.5)*jit;
  bullets.push(SavrulToys.launch({id:++bulletId,x:p.x+p.face*30,y:p.y-24,vx:Math.cos(a)*spd*p.face,vy:Math.sin(a)*spd,o:p.i,kn:w.kn,dm:w.dm*damageScale,damageScale,rad,l:w.life,rocket:!!w.rocket,t:p.wp,rot:Math.random()*6,lv:lvl},pk))}
  parts.push({x:p.x+p.face*44,y:p.y-23,vx:0,vy:0,l:.09,c:lvl?LVC[lvl]:'#fff3c4',r:(w.rocket?18:11)*(1+lvl*.15),star:true});if(lvl>=2)sparks(p.x+p.face*40,p.y-24,p.face,3+lvl*2,LVC[lvl],620);if(n>1)sparks(p.x+p.face*40,p.y-24,p.face,6,'#ffe08a',700);
  if(p.wp==='band'){const hz=[523,659,784,1047][p.ammo%4]||523;snd(hz,hz,.19,'triangle',.09)}
  else if(p.wp==='gum')snd(220,740,.14,'sine',.1);
  else if(p.wp==='rose'){snd(659,988,.15,'sine',.08);snd(988,1318,.2,'triangle',.04)}
  else if(p.wp==='swirl')snd(990,330,.21,'sine',.08);
  else if(p.wp==='octo'){snd(180,520,.16,'sine',.12);snd(520,260,.12,'triangle',.05)}
  else sfx.shoot()}
 p.vx-=p.face*w.rc;
 if(!game.inf&&p.ammo!==Infinity&&--p.ammo<=0){if(p.wp==='pistol')equip(p,'pistol');else{p.ammo=0;p.emptyT=TOSS.idle;pop(p.x,p.y-80,'Fırlat!','#c0392b')}}}
function heavyPunch(p,c){p.punch=.3;p.cd=.5;p.vx+=p.face*(160+200*c);p.heavies=(p.heavies|0)+1;
 p.sw={t:CLASH.win,reach:100+20*c,dy:-.5,kn:CHG.kn0+CHG.kn1*c,dm:CHG.dm0+CHG.dm1*c,wp:'heavy',heavy:c,lvl:0};
 fxHeavy(p.x,p.y,p.face,c,p.human&&!p.remote);EV('H',p.x|0,p.y|0,p.face,Math.round(c*100)/100)}
function fxHeavy(x,y,f,c,mine){const hx=x+f*58,hy=y-24;ring(hx,hy,40+40*c,'#fff',.25,6+3*c);sparks(hx,hy,f,6+8*c,'#ffe08a',700);snd(150,70+60*c,.22,'square',.09+.04*c);shk(4+6*c);if(mine){buzz(20+20*c);if(c>=1)pop(x,y-118,'Tam güç!','#c0392b')}}
function releaseCharge(p){const c=p.chg;p.chg=0;p.fh=-99;if(c>=CHG.min)heavyPunch(p,clamp((c-CHG.min)/(CHG.full-CHG.min),0,1))}
function resolveSwing(p){const s=p.sw;p.sw=null;if(p.dead||p.stun>0)return;
 for(const q of P){if(q===p||q.dead||q.out||mates(q,p)||Math.abs(q.y-p.y)>=58||(q.x-p.x)*p.face<=-6||Math.abs(q.x-p.x)>=s.reach)continue;
  if(q.sw&&q.face===-p.face&&!q.dead&&q.stun<=0){clash(p,q);return}}
 for(const q of P)if(q!==p&&!q.dead&&!mates(q,p)&&Math.abs(q.y-p.y)<(s.heavy!=null?58:54)&&(q.x-p.x)*p.face>-6&&Math.abs(q.x-p.x)<s.reach){
  hit(q,p.face,s.dy,s.kn,s.dm,p.i,s.wp);if(s.lvl)lvHit(q.x,q.y-26,p.face,s.lvl);if(s.heavy!=null&&q.lastHitT===T){stop(.05+.05*s.heavy,isMine(p)||isMine(q));ring(q.x,q.y-26,60+50*s.heavy,'#f3c13a',.3,7)}}}
function clash(a,b){a.sw=b.sw=null;const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 for(const q of[a,b]){q.vx=-q.face*CLASH.push;q.vy=Math.min(q.vy,-220);q.ground=null;q.stun=Math.max(q.stun,.22);q.cd=Math.max(q.cd,.3);q.clashes=(q.clashes|0)+1;q.sq=.3}
 fxClash(x,y,a.human&&!a.remote||b.human&&!b.remote);EV('C',x|0,y|0)}
function fxClash(x,y,mine){ring(x,y-26,70,'#fff',.3,8);ring(x,y-26,40,'#f3c13a',.25,5);burst(x,y-26,'#fff3c4',12,300,5);snd(180,560,.24,'sine',.13);snd(560,240,.18,'triangle',.06);stop(.06,mine);shk(7);pop(x,y-80,'Boing!','#2a6fdb');if(mine)buzz(25)}
function chaseDash(p,q){const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1;p.cvx=dx/d*CHASE.spd;p.cvy=clamp(dy/d*CHASE.spd,-700,700);p.chase=CHASE.t;p.chaseT=0;p.face=Math.sign(dx)||p.face;p.chases=(p.chases|0)+1;p.slam=0;p.ff=false;p.chg=0;
 fxChase(p.x,p.y,p.human&&!p.remote);EV('D',p.x|0,p.y|0)}
function fxChase(x,y,mine){ring(x,y-24,44,'#ffe08a',.2,5);burst(x,y-24,'#ffe08a',6,200,4);if(mine){buzz(12);snd(420,820,.1,'sine',.06)}}
function tossStep(b,t){const g=b.g||TOSS.g,dy=b.vy*t+g*t*t/2;b.vy+=g*t;return{dx:b.vx*t,dy}}
function useItem(p){const k=p.item,I=ITEM[k];
 if(I.type==='use'){p.cd=.35;if(!lootUse(p,k,I))return;p.punch=.2;p.items=(p.items|0)+1;if(--p.itemN<=0)p.item=null;if(p.human&&!p.remote)buzz(20);return}
 p.cd=.45;p.punch=.2;p.items=(p.items|0)+1;
 bullets.push({id:++bulletId,x:p.x+p.face*28,y:p.y-32,vx:p.face*I.spd+p.vx*.25,vy:I.vy,g:I.g,o:p.i,kn:I.kn||0,dm:I.dm||0,l:I.life,t:'pistol',it:k,hops:0,vx0:p.face*I.spd,rot:Math.random()*6,lv:0});
 if(--p.itemN<=0)p.item=null;snd(k==='cannon'?160:300,k==='cannon'?90:180,.16,'triangle',.1);if(p.human&&!p.remote)buzz(15)}
function spawnBuddy(p){const I=ITEM.buddy;p.buddies=(p.buddies|0)+1;
 bullets.push({id:++bulletId,x:p.x,y:p.y-80,vx:0,vy:-160,o:p.i,kn:I.kn,dm:I.dm,l:I.life,t:'pistol',it:'buddy',hits:0,cd:.5,rot:0,lv:0});
 ring(p.x,p.y-80,50,'#ffffff',.3,5);snd(520,880,.18,'sine',.08)}
function croissantStep(b,t){const r=LOOT.boomerang(b,P[b.o],t);if(r.back!==b.back){b.back=r.back;b.skip=[]}b.skip??=[];b.dx=r.dx;b.home=!!r.near;if(t>0){b.vx=r.dx/t;b.vy=r.dy/t}return r}
function buddyStep(b,t){const I=ITEM.buddy,o=P[b.o];b.cd-=t;let best=null,bd=1e9;
 for(const q of P){if(q.dead||q.out||q.i===b.o||mates(q,o))continue;const d=Math.hypot(q.x-b.x,q.y-26-b.y);if(d<bd){bd=d;best=q}}
 const tx=best?best.x:(o?o.x:b.x),ty=best?best.y-30:(o?o.y-90:b.y),d=Math.hypot(tx-b.x,ty-b.y)||1,sp=b.cd>0?I.spd*.45:I.spd;
 b.vx+=((tx-b.x)/d*sp-b.vx)*Math.min(1,t*3.2);b.vy+=((ty-b.y)/d*sp-b.vy)*Math.min(1,t*3.2)+(RM?0:Math.sin(T*9+b.id)*40*t);
 return{dx:b.vx*t,dy:b.vy*t}}
/* ---------- haritaya özel sandıklar: dünyaya etkileri ---------- */
const foesOf=p=>P.filter(q=>q!==p&&!q.dead&&!q.out&&!mates(q,p));
let bolts=[],lootTip=null,lootSeen=null;
function lootUse(p,k,I){const L=foesOf(p),near=(a,list,r)=>{let b=null,d=r;for(const q of list){const e=Math.hypot(q.x-a.x,q.y-a.y);if(e<d){d=e;b=q}}return b};
 if(k==='yildiz'){if(!L.length)return false;
  for(let i=0;i<I.count;i++){const q=L[i%L.length];bullets.push({id:++bulletId,x:clamp(q.x+rnd(-70,70),70,W-70),y:-50-i*95,vx:rnd(-40,40),vy:430,g:420,o:p.i,kn:I.kn,dm:I.dm,l:I.life+1,t:'pistol',it:k,hops:0,rot:rnd(0,6),lv:0})}
  snd(700,1500,.35,'sine',.09);ring(p.x,p.y-40,90,I.c,.4,7);return true}
 if(k==='gong'){for(const q of L){const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d<I.r)hit(q,Math.sign(dx)||p.face,-.7,I.kn*(1-d/I.r*.4),I.dm,p.i,k)}fxGong(p.x,p.y);EV('G',p.x|0,p.y|0);return true}
 if(k==='maske'){const q=near(p,L.filter(q=>!q.hang&&!q.dummy),I.reach);if(!q)return false;const a=[p.x,p.y],b=[q.x,q.y];
  [p.x,p.y,q.x,q.y]=[...b,...a];for(const c of[p,q]){c.ground=null;c.hang=null;c.vy=Math.min(c.vy,-150);c.vx*=.3;c.ox=c.oy=0;c.dash=c.chase=c.slam=0;c.jumps=maxJumps(c);c.airUsed=false;c.portIn=true;c.portT=.6}p.hang=null;p.inv=Math.max(p.inv,.35);q.lastBy=p.i;q.lastT=4;q.lastWp=k;
  fxPortal(a[0],a[1],b[0],b[1],isMine(p)||isMine(q));EV('W',a[0]|0,a[1]|0,b[0]|0,b[1]|0,p.i);return true}
 if(k==='kum_saati'){if(!L.length)return false;for(const q of L)if(!actions.protectedNow(q))q.slowT=I.slow;fxSand(p.i);EV('Q',p.i);return true}
 if(k==='simsek'){let from=p,left=L.slice(),n=0;for(const r of[I.reach,I.chain]){const q=near(from,left,r);if(!q)break;left=left.filter(o=>o!==q);const x0=from.x,y0=from.y-30;
   fxBolt(x0,y0,q.x,q.y-26);EV('Z',x0|0,y0|0,q.x|0,q.y-26|0);hit(q,Math.sign(q.x-from.x)||1,-.4,I.kn,I.dm,p.i,k);if(q.lastHitT===T)q.stun=Math.max(q.stun,I.stun);from=q;n++}return n>0}
 return false}
function fxGong(x,y){const c=ITEM.gong.c,r=ITEM.gong.r;ring(x,y-26,r,c,.5,11);ring(x,y-26,r*.62,'#fff6e2',.4,7);ring(x,y-26,r*.3,c,.3,6);shk(7);snd(150,140,.9,'sine',.16);snd(302,280,.7,'triangle',.06)}
function fxSand(i){for(const q of P)if(q.i!==i&&!q.dead&&!q.out&&!mates(q,P[i])){ring(q.x,q.y-26,52,ITEM.kum_saati.c,.5,6);burst(q.x,q.y-50,'#ffd98a',8,120,4)}const p=P[i];if(p)ring(p.x,p.y-26,80,'#ffe9b0',.45,6);snd(520,150,.55,'sine',.09)}
function fxBolt(x0,y0,x1,y1){const n=7,pts=Array.from({length:n+1},(_,i)=>{const u=i/n,j=i&&i<n?1:0;return[x0+(x1-x0)*u+j*rnd(-15,15),y0+(y1-y0)*u+j*rnd(-19,19)]});bolts.push({pts,l:.24});sparks(x1,y1,Math.sign(x1-x0)||1,8,'#9ff2ff',420);snd(1500,180,.16,'sawtooth',.05);snd(90,60,.12,'square',.04)}
function fxSplash(x,y){const c=ITEM.su_balonu.c;ring(x,y,ITEM.su_balonu.r,c,.35,8);ring(x,y,60,'#e9fbff',.25,5);burst(x,y,c,16,330,6);burst(x,y,'#e9fbff',8,250,4);snd(500,120,.22,'sine',.12)}
function fxStick(x,y){burst(x,y,ITEM.lokum.c,10,170,5);snd(240,90,.16,'triangle',.1)}
function fxFreeze(x,y){ring(x,y,44,'#dff6ff',.3,6);burst(x,y,'#dff6ff',14,220,5);snd(1400,700,.2,'sine',.07)}
function fxRescue(x,y,mine){ring(x,y-20,90,'#ffffff',.5,8);burst(x,y-10,'#fff1d6',14,260,5);snd(300,900,.4,'sine',.1);if(mine)buzz(40)}
// Kurtarma balonu: düşen oyuncuyu bir kez yukarı taşır.
function rescue(p){if(p.buf!=='cep_balonu'||!(p.bufT>0)||p.y<-800)return false;const I=ITEM.cep_balonu;
 p.x=clamp(p.x,70,W-70);p.y=scenes.edge-14;p.vy=I.lift;p.vx*=.2;p.stun=0;p.inv=Math.max(p.inv,.9);p.buf=null;p.bufT=0;p.floatT=I.float;p.jumps=maxJumps(p);p.airUsed=false;p.grabbed=0;p.slam=0;p.ff=false;p.hang=null;p.ground=null;p.ox=p.oy=0;p.rescues=(p.rescues|0)+1;
 fxRescue(p.x,p.y,isMine(p));EV('L',p.x|0,p.y|0,p.i);return true}
function takeBuff(p,k){const I=ITEM[k];if(I.heal){p.dmg=Math.max(0,p.dmg-I.heal);texts.push({x:p.x,y:p.y-96,txt:'-'+I.heal+'%',c:'#1c9f6a',l:1.1});burst(p.x,p.y-30,'#8ff0d2',14,200,5);ring(p.x,p.y-26,60,'#8ff0d2',.4,6);return}
 p.buf=k;p.bufT=I.secs;p.jumps=Math.max(p.jumps,maxJumps(p))}
function orbTick(p,dt){if(p.buf!=='ates_bocegi'||!(p.bufT>0)||p.dead)return;const I=ITEM.ates_bocegi,cd=p.orbCd||(p.orbCd={});
 for(const q of foesOf(p)){cd[q.i]=(cd[q.i]||0)-dt;if(cd[q.i]>0||q.inv>0)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<I.r+22){cd[q.i]=I.cd;hit(q,Math.sign(q.x-p.x)||p.face,-.6,I.kn,I.dm,p.i,'ates_bocegi');burst(q.x,q.y-26,I.c,8,200,4)}}}
function lootHit(b,target,platformHit,I){
 const safe=q=>{if(q.inv>0)return true;if(actions.protectedNow(q)){perfectGuard(q,b.o);return true}return false},dir=Math.sign(b.vx)||1;
 if(b.it==='kruvasan'){if(target&&!b.skip.includes(target.i)){b.skip.push(target.i);if(safe(target))burst(b.x,b.y,'#fff',6,140,4);else{hit(target,Math.sign(b.dx||dir),-.5,I.kn,I.dm,b.o,b.it);burst(b.x,b.y,I.c,8,200,4)}}if(b.l<=0||b.home){b.dead=true;if(!b.home)burst(b.x,b.y,I.c,8,180,4)}return true}
 if(!target&&!platformHit&&b.l>0)return true;
 b.dead=true;
 if(b.it==='su_balonu'){fxSplash(b.x,b.y);EV('s',b.x|0,b.y|0);for(const q of P){if(q.dead||q.out||q.i===b.o||mates(q,P[b.o]))continue;const dx=q.x-b.x,d=Math.hypot(dx,q.y-24-b.y);if(d<I.r)hit(q,q===target?dir:Math.sign(dx)||dir,-.75,I.kn*(1-d/I.r*.45),I.dm,b.o,b.it)}return true}
 if(b.it==='lokum'){fxStick(b.x,b.y);EV('l',b.x|0,b.y|0);if(target&&!safe(target)){hit(target,dir,-.2,I.kn,I.dm,b.o,b.it);if(target.lastHitT===T){target.stun=0;target.stickT=I.stick}}return true}
 if(b.it==='kar_topu'){if(target&&!safe(target)){hit(target,dir,-.2,I.kn,I.dm,b.o,b.it);if(target.lastHitT===T){target.stun=0;target.vx*=.2;target.frzT=I.freeze;fxFreeze(target.x,target.y-26);EV('f',target.x|0,target.y-26|0)}}else burst(b.x,b.y,'#eef9ff',8,170,4);return true}
 if(b.it==='yildiz'){ring(b.x,b.y,46,I.c,.28,6);burst(b.x,b.y,I.c,9,220,5);EV('g',b.x|0,b.y|0);for(const q of P){if(q.dead||q.out||q.i===b.o||mates(q,P[b.o])||q!==target&&Math.hypot(q.x-b.x,q.y-20-b.y)>46||safe(q))continue;hit(q,Math.sign(q.x-b.x)||1,-.9,I.kn,I.dm,b.o,b.it)}return true}
 return true}
function itemHit(b,target,platformHit){const I=ITEM[b.it];
 if(LOOT.ITEM[b.it])return lootHit(b,target,platformHit,I);
 if(b.it==='buddy'){
  if(target&&b.cd<=0){if(target.inv>0||actions.protectedNow(target)){if(actions.protectedNow(target))perfectGuard(target,b.o)}else{hit(target,Math.sign(target.x-b.x)||1,-.5,I.kn,I.dm,b.o,'buddy');b.hits++}
   b.cd=I.cd;b.vx=-b.vx*.7;b.vy=-280;burst(b.x,b.y,PC[b.o]||'#fff',8,200,4);snd(700,420,.1,'sine',.07)}
  if(b.hits>=I.hits||b.l<=0){b.dead=true;burst(b.x,b.y,PC[b.o]||'#fff',12,240,5);ring(b.x,b.y,40,'#fff',.25,5);snd(880,440,.14,'sine',.06)}
  return true}
 if(b.it==='bounce'){
  if(target||b.l<=0){b.dead=true;explode(b.x,b.y,b.o,1,I.r);return true}
  if(platformHit){b.hops++;if(b.hops>I.hops){b.dead=true;explode(b.x,b.y,b.o,1,I.r);return true}
   b.vy=-Math.max(300,Math.abs(b.vy)*I.rest);b.vx*=.85;b.y-=2;ring(b.x,b.y+8,26,'#fff',.2,4);snd(260+b.hops*90,520,.08,'sine',.07)}
  return true}
 if(b.it==='cannon'){
  if(target){b.dead=true;if(target.inv>0||actions.protectedNow(target)){burst(b.x,b.y,'#fff',6,140,4);if(actions.protectedNow(target))perfectGuard(target,b.o)}
   else{hit(target,Math.sign(b.vx)||1,-.5,I.kn,I.dm,b.o,'cannon');stop(.06);ring(b.x,b.y,70,'#fff',.3,8);burst(b.x,b.y,'#8b6f5a',14,280,6)}return true}
  if(platformHit){b.hops++;if(b.hops>I.hops){b.dead=true;burst(b.x,b.y,'#8b6f5a',10,200,5);return true}
   b.vy=-Math.max(180,Math.abs(b.vy)*I.rest);b.vx*=.8;b.y-=2;shk(4);burst(b.x,b.y+8,'#8b6f5a',5,140,4);snd(120,70,.12,'triangle',.1)}
  if(b.l<=0)b.dead=true;
  return true}
 return false}
function drawItemBall(k,x,y,r,o,rot){
 if(LOOT.ITEM[k]){const im=SavrulHazards.pic(k),z=r*(k==='kruvasan'||k==='yildiz'?3.3:2.8);ctx.save();ctx.translate(x,y);ctx.rotate(rot||0);if(im)ctx.drawImage(im,-z/2,-z/2*im.naturalHeight/im.naturalWidth,z,z*im.naturalHeight/im.naturalWidth);else workshopArt.clay(ctx,0,0,r,r,LOOT.ITEM[k].c);ctx.restore();return}
 if(k==='buddy'){const c=PC[o]||'#ccc';ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#ffffffcc';for(const sd of[-1,1]){ctx.beginPath();ctx.ellipse(sd*r*1.05,-r*.2,r*.55,r*.3,sd*(RM?.3:.3+Math.sin(T*24)*.4),0,7);ctx.fill()}
  workshopArt.clay(ctx,0,0,r,r*.95,c);ctx.fillStyle='#fff';for(const sd of[-1,1]){ctx.beginPath();ctx.arc(sd*r*.32,-r*.15,r*.27,0,7);ctx.fill()}
  ctx.fillStyle=INK;for(const sd of[-1,1]){ctx.beginPath();ctx.arc(sd*r*.32+r*.08,-r*.13,r*.13,0,7);ctx.fill()}ctx.restore();return}
 ctx.save();ctx.translate(x,y);ctx.rotate(rot||0);
 workshopArt.clay(ctx,0,0,r,r,k==='bounce'?'#3a3340':'#8b6f5a');
 ctx.fillStyle='#ffffff55';ctx.beginPath();ctx.arc(-r*.35,-r*.35,r*.3,0,7);ctx.fill();
 if(k==='bounce'){ctx.fillStyle=Math.sin(T*14)>0?'#ff4d4d':'#7a1f1f';ctx.beginPath();ctx.arc(0,-r*.95,r*.3,0,7);ctx.fill()}
 else{ctx.strokeStyle='#5c4637';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r*.55,.4,2.2);ctx.stroke()}
 ctx.restore()}
function tossWeapon(p){const w=p.wp;p.cd=.35;p.punch=.2;p.tosses=(p.tosses|0)+1;
 bullets.push({id:++bulletId,x:p.x+p.face*26,y:p.y-30,vx:p.face*TOSS.spd,vy:TOSS.vy,o:p.i,kn:TOSS.kn,dm:TOSS.dm,l:TOSS.life,t:w,toss:true,rot:Math.random()*6,lv:0});
 snd(420,180,.16,'triangle',.08);EV('m',p.x|0,p.y|0,p.face);equip(p,'pistol')}
function startSlam(p){p.slam=SLAM.max;p.slamW=SLAM.wind;p.slamHit=[];p.slams=(p.slams|0)+1;p.ff=false;p.vx*=.2;p.vy=0;p.sq=.3;snd(300,520,.1,'sine',.06);EV('j',p.x|0,p.y|0)}
function slamTick(p){if(!(p.slam>0)||(p.slamW>0))return;for(const q of P){if(q===p||q.dead||q.out||mates(q,p)||p.slamHit.includes(q.i))continue;const dy=q.y-p.y;
  if(Math.abs(q.x-p.x)<SLAM.r&&dy>-24&&dy<70){p.slamHit.push(q.i);const grounded=!!q.ground;hit(q,Math.sign(q.x-p.x)*.3||p.face*.3,grounded?-.95:.2,SLAM.kn,SLAM.dm,p.i,'slam');
   if(!grounded&&q.lastHitT===T)q.vy=Math.max(q.vy,SLAM.kn*(1+q.dmg/90)*.85);}}}
function slamLand(p,floor){p.slam=0;p.cd=Math.max(p.cd,SLAM.cd);p.sq=-.4;fxSlam(p.x,p.y,terrain.effect(floor).color,p.human&&!p.remote);EV('S',p.x|0,p.y|0);
 for(const q of P){if(q===p||q.dead||q.out||mates(q,p)||p.slamHit.includes(q.i))continue;const dx=q.x-p.x;if(q.ground&&Math.abs(dx)<SLAM.wave&&Math.abs(q.y-p.y)<40)hit(q,Math.sign(dx)||1,-.55,SLAM.wkn,SLAM.wdm,p.i,'slam')}}
function fxSlam(x,y,c,mine){ring(x,y,SLAM.wave,c||'#fff',.32,8);ring(x,y,70,'#fff',.22,5);burst(x,y,c||'#c07a3b',18,360,6);shk(10);sfx.boom();if(mine)buzz(35)}
const LVC=['','#f08a24','#e23b36','#f3c13a'];
function flowerBurst(x,y){
 if(!FX())return;
 ring(x,y,40,'#ff96b6',.24,4);
 if(LOOK&&LOOK.on)LOOK.bloom(x,y);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+T;
  parts.push({x,y,vx:Math.cos(a)*112,vy:Math.sin(a)*112-68,l:.42,r:7,shape:'daisy'});
 }
}
function lvHit(x,y,dx,lv){if(!lv)return;ring(x,y,40+lv*14,LVC[lv],.32,5+lv);ring(x,y,20+lv*8,'#fff6e2',.22,4);sparks(x,y,dx,4+lv*3,LVC[lv],560+lv*80);if(lv>=3)burst(x,y,'#ffe07a',8,260,4)}
/* ---------- tuzaklar ---------- */
const trapPos=t=>{
 const pl=plats[t.pl],x=pl.x+t.o;
 return {x,y:terrain.height(pl,x),pl};
};
const sawPos=t=>props.sawPosition(t,game.clock);
function fanDrift(p,dt){
 if(p.hang||actions.protectedNow(p))return;
 for(const t of traps){
  if(t.k!=='fan')continue;
  const velocity=props.wind(p,trapPos(t),t.dir);
  if(!velocity)continue;
  p.x+=velocity*dt;
  if(FX()&&Math.random()<dt*6)parts.push({x:p.x,y:p.y-rnd(10,50),vx:t.dir*rnd(200,320),vy:0,l:.3,c:'#ffffffaa',r:2,ln:true});
 }
}
function trapHit(q,dx,dy,kn,dm,c){
 q.trapT=.55;
 // A trap may finish a recent KO, but must not renew the player's hit window.
 const lastWp=q.lastWp,keep=q.lastT,by=keep>0&&q.lastBy!==q.i?q.lastBy:-1;
 hit(q,dx,dy,kn,dm,-1,'trap');
 q.lastBy=by;q.lastT=by>=0?keep:0;if(by>=0)q.lastWp=lastWp;
 burst(q.x,q.y-20,c,14,320,5);ring(q.x,q.y-20,70,c,.3,6);
}
// Sıcak su kaynağı: hasar vermez; fışkırdığı an üstündekini havaya atar. Önce kabarcıklarla haber verir.
function geyserLift(t){
 if(!props.geyser(t,game.clock).on)return;
 const a=trapPos(t);
 for(const p of P){
  if(p.dead||p.out||p.hang||p.trapT>0||Math.abs(p.x-a.x)>t.w/2+6||p.y>a.y+8||p.y<a.y-props.JET.h)continue;
  p.vy=-props.JET.v;p.ground=null;p.trapT=1.1;p.slam=0;p.ff=false;p.sq=.3;p.lifts=(p.lifts|0)+1;
  if(p.human&&!p.remote)buzz(20);
 }
}
// Ses ve damlalar her cihazda ortak maç saatinden üretilir.
function geyserFx(dt){
 if(!['play','ending'].includes(state))return;
 for(const t of traps){
  if(t.k!=='geyser')continue;
  const g=props.geyser(t,game.clock),a=trapPos(t);
  if(g.on&&!t.was){ring(a.x,a.y,80,'#dffcff',.35,6);if(!demo){snd(130,420,.45,'sawtooth',.035);snd(700,300,.4,'sine',.05)}}
  t.was=g.on;
  if(!FX())continue;
  if(g.on&&Math.random()<dt*60)parts.push({x:a.x+rnd(-t.w*.35,t.w*.35),y:a.y-rnd(20,props.JET.h),vx:rnd(-170,170),vy:rnd(-520,-160),l:.5,c:Math.random()<.5?'#ffffff':'#8fe9f2',r:rnd(3,7)});
  else if(g.warn&&Math.random()<dt*22)parts.push({x:a.x+rnd(-t.w*.35,t.w*.35),y:a.y-4,vx:rnd(-20,20),vy:rnd(-190,-90),l:.4,c:'#c9f8fb',r:rnd(3,6)});
 }
}
function drawGeyser(t){
 const w=t.w,clay=workshopArt.clay,g=props.geyser(t,game.clock),shake=g.warn&&!RM?Math.sin(T*46)*1.4:0;
 if(g.on){
  const h=props.JET.h*Math.min(1,g.u*5)*(g.u>.82?(1-g.u)/.18:1),wob=RM?0:Math.sin(T*24)*3;
  const col=ctx.createLinearGradient(0,-h,0,0);col.addColorStop(0,'#ffffffd8');col.addColorStop(.35,'#a9f1f6d8');col.addColorStop(1,'#3fc3d2e6');
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-w*.2,2);ctx.quadraticCurveTo(-w*.17+wob,-h*.5,-w*.3,-h);
  ctx.quadraticCurveTo(0,-h-26,w*.3,-h);ctx.quadraticCurveTo(w*.17+wob,-h*.5,w*.2,2);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#ffffffc0';ctx.lineWidth=4;ctx.lineCap='round';
  for(const x of [-.09,.07]){ctx.beginPath();ctx.moveTo(w*x,-8);ctx.quadraticCurveTo(w*x+wob,-h*.5,w*x*1.5,-h*.86);ctx.stroke()}
  if(h>30)for(const [x,y,r] of [[-.34,.02,13],[.33,.0,14],[-.12,-.07,16],[.13,-.06,15],[0,-.02,17]])clay(ctx,w*x+wob*.6,-h+y*h,r,r*.86,'#ffffff');
 }
 clay(ctx,shake,3,w*.5,13,'#efe2d0');clay(ctx,shake,-1,w*.42,8.5,'#c4ab93');
 clay(ctx,shake,-2,w*.35,6.4,g.on||g.warn?'#62d8e2':'#2fb2c4');
 if(!RM&&!g.on)for(let k=0;k<3;k++){const f=(T*(g.warn?2.3:.55)+k*.34)%1,r=(g.warn?6.5:3.6)*(1-f*.5);ctx.globalAlpha=1-f*f;clay(ctx,(k-1)*w*.17,-4-f*(g.warn?30:12),r,r,'#e9ffff')}
 ctx.globalAlpha=1;
}
/* ---------- kaçış portalları (portals.js) ---------- */
// Kamp bölümleri ayarlı kalsın diye portalsızdır. Çevrimiçinde kurucu portalları bilen sürümdeyse açılır.
const portalFx={at:-9,clk:-9},noPortals=[];
function portalPairs(){
 if(!map.po||demo||tut||game.kind==='camp'||game.kind==='online'&&!ON?.po||state==='layout')return noPortals;
 return map.gates||(map.gates=map.po.map(ends=>ends.map(([x,y])=>({x,y}))));
}
// 0: yeni kapandı … 1: açık. Oyun saatinden okunur, çevrimiçinde iki tarafta aynıdır.
const portalFull=()=>clamp((game.clock-portalFx.clk)/SavrulPortals.RULE.shut,0,1);
function portalTick(dt){
 if(game.kind==='online'&&ON&&ON.role!=='host')return;
 const pairs=portalPairs();if(!pairs.length)return;
 for(const p of P){
  if(p.dead||p.out||p.dummy||p.hang)continue;
  const go=SavrulPortals.step(p,pairs,dt,portalFull()>=1);if(!go)continue;
  const x=p.x,y=p.y,R=SavrulPortals.RULE;
  p.x=go.x;p.y=go.y;p.vx=go.dir*R.vx;p.vy=R.hop;p.face=go.dir;p.stun=R.stun;p.inv=Math.max(p.inv,R.inv);portalFx.clk=game.clock;
  p.ox=p.oy=0;p.ground=null;p.drop=p.dash=p.chase=p.slam=0;p.ff=false;p.jumps=maxJumps(p);p.grabbed=0;p.airUsed=false;p.sq=.3;p.ports=(p.ports|0)+1;
  if(!p.human&&p.ai){p.ai.port=null;p.ai.portW=rnd(3,6);p.ai.climb=null;p.ai.gt=0}
  fxPortal(x,y,p.x,p.y,p.human&&!p.remote);EV('W',x|0,y|0,p.x|0,p.y|0,p.i,1);
 }
}
function fxPortal(x0,y0,x1,y1,mine){
 portalFx.at=T;ring(x0,y0-36,60,'#a77bff',.28,6);ring(x1,y1-36,78,'#6fe9e2',.34,7);burst(x1,y1-36,'#c9b3ff',9,230,4);
 snd(300,980,.2,'sine',mine?.07:.03);if(mine)buzz(15);
}
function drawPortals(){
 const pairs=portalPairs();if(!pairs.length)return;
 const full=state==='replay'?1:portalFull(),falling=state==='play'?P.filter(p=>p.human&&!p.remote&&!p.dead&&!p.ground&&!p.hang&&!support(p.x,p.y)):[];
 for(const pair of pairs)for(const at of pair)SavrulPortals.draw(ctx,workshopArt.clay,at,{t:RM?0:T,hot:RM?9:T-portalFx.at,full,sparks:FX()&&QL<2,call:!RM&&falling.some(p=>Math.abs(p.x-at.x)<330)});
}
function trapTick(){
 if(game.kind==='online'&&ON&&ON.role!=='host')return;
 for(const t of traps){
  if(t.k==='fan')continue;
  if(t.k==='geyser'){geyserLift(t);continue}
  const a=t.k==='saw'?sawPos(t):trapPos(t);
  for(const p of P){
   if(!props.contact(t,a,p)||actions.protectedNow(p))continue;
   const dir=Math.sign(p.x-a.x);
   if(t.k==='spikes')trapHit(p,dir||p.face,-1.15,520,8,'#c9c2d6');
   else if(t.k==='lava'){
    trapHit(p,(dir||1)*.4,-1.35,700,12,'#ff7a2a');sfx.boom();
   }else trapHit(p,dir||1,-.7,620,10,'#d9dde6');
  }
 }
}
/* ---------- haritaya özel tuzaklar (hazards.js) ---------- */
// Harita olaylarıyla aynı yerlerde açıktır: hızlı, özel ve çevrimiçi. Kamp, lig, eğitim ve antrenman eski hâliyle kalır.
const noHaz=[],HENV={get plats(){return plats},height:(pl,x)=>terrain.height(pl,x)};
const hazOn=()=>evOn()&&state!=='layout'&&(game.kind!=='online'||!!ON?.hz);
const hazList=()=>hazOn()?SavrulHazards.LIST[map.bg]||noHaz:noHaz;
// Yalnız konum değiştiren etkiler (mantar, davul, ışık asansörü): kurucu ve konuk tahmini aynı kuralı kullanır.
function hazMove(p,dt){let up=null;
 for(const h of hazList()){if(h.k!=='bounce'&&h.k!=='lift')continue;const r=SavrulHazards.touch(h,SavrulHazards.at(h,game.clock,HENV),p);if(!r)continue;
  if(r.up){p.vy=-r.up*(p.slam>0?1.14:1);p.ground=null;p.jumps=maxJumps(p);up=h}
  else if(!(p.stun>0)){p.vy+=(-r.lift-p.vy)*Math.min(1,dt*9);if(p.ground){p.ground=null;p.y-=2}}}
 return up}
function hazTick(dt){
 if(game.kind==='online'&&ON&&ON.role!=='host')return;
 const L=hazList();if(!L.length)return;
 for(const p of P){if(p.dead||p.out||p.hang||p.dummy)continue;const h=hazMove(p,dt);
  if(h){p.slam=0;p.ff=false;p.airUsed=false;p.grabbed=0;p.sq=.34;p.bounces=(p.bounces|0)+1;const i=SavrulHazards.LIST[map.bg].indexOf(h);fxBounce(i,p.human&&!p.remote);EV('B',i)}}
 for(const h of L){if(h.k==='bounce'||h.k==='lift')continue;const s=SavrulHazards.at(h,game.clock,HENV);if(!s||!s.on&&!s.land)continue;
  for(const p of P){if(p.dead||p.out||p.inv>0||p.trapT>0||actions.protectedNow(p))continue;const r=SavrulHazards.touch(h,s,p);if(!r)continue;
   p.hazHits=(p.hazHits|0)+1;trapHit(p,...r.hit,h.ice?'#cfeeff':'#ffd98a');if(h.k==='swing')p.trapT=1.7;if(r.ice)p.stun=Math.max(p.stun,.55)}}
}
function fxBounce(i,mine){const h=SavrulHazards.LIST[map.bg]?.[i],s=h&&SavrulHazards.at(h,game.clock,HENV);if(!s)return;h.hitAt=T;ring(s.x,s.y-h.h,48,'#fff6e2',.28,6);burst(s.x,s.y-h.h,h.art==='davul'?'#ffc22e':'#ff8f8f',8,200,4);if(h.art==='davul')snd(150,85,.22,'sine',.16);else snd(260,720,.18,'sine',.1);if(mine)buzz(14)}
// Ses ve parçacıklar her cihazda ortak saatten üretilir.
function hazFx(dt){if(!['play','ending'].includes(state))return;
 for(const h of hazList()){const s=SavrulHazards.at(h,game.clock,HENV),now=!s||s.idle?'':s.warn!=null?'w':s.land?'l':s.sink!=null?'s':s.on?'o':'',was=h.st;h.st=now;
  if(now===was||h.k==='swing'||h.k==='bounce')continue;const live=was!=null;if(!live)continue;
  if(h.k==='leap'){if(now==='o'||was==='o'){const x=now==='o'?s.x:h.x+h.dx;ring(x,SavrulHazards.SEA-4,52,'#dff7ff',.35,6);if(FX())for(let i=0;i<14;i++)parts.push({x:x+rnd(-18,18),y:SavrulHazards.SEA-8,vx:rnd(-190,190),vy:rnd(-560,-190),l:.55,c:i%2?'#ffffff':'#8fdcf5',r:rnd(3,7)});snd(now==='o'?260:420,now==='o'?760:160,.2,'sine',.05)}}
  else if(h.k==='fall'&&now==='l'){ring(s.tx,s.ty,SavrulHazards.FALL.r,h.ice?'#cfeeff':'#ffd166',.3,7);surfaceBurst(s.pl,s.tx,s.ty,420);burst(s.tx,s.ty-10,h.ice?'#e4f8ff':h.art==='mango'?'#ffb11f':'#ffe07a',12,260,5);shk(4);snd(h.ice?1300:200,h.ice?500:80,.18,h.ice?'sine':'triangle',.09)}
  else if(h.k==='roll'&&now==='o')snd(190,60,.3,'triangle',.09);
  else if(h.k==='beam'&&now==='o'){shk(3);snd(1100,240,.35,'sawtooth',.045)}
  else if(h.k==='lift'&&now==='o')snd(440,880,.5,'sine',.05)}
}
function drawHaz(){const L=hazList();if(!L.length)return;const o={t:T,still:RM,fx:FX()&&QL<2};
 for(const h of L)SavrulHazards.draw(ctx,workshopArt.clay,workshopArt.rope,h,SavrulHazards.at(h,game.clock,HENV),o)}
// Bot tuzağı her turda bir kez fark eder ya da kaçırır; zorluk arttıkça daha dikkatlidir.
function hazSense(p){const L=hazList();
 for(let i=0;i<L.length;i++){const h=L[i],s=SavrulHazards.at(h,game.clock,HENV),r=SavrulHazards.sense(h,s,p);if(!r)continue;
  const key=i+':'+(s.n??Math.floor(game.clock/1.7));if(p.ai.hzK!==key){p.ai.hzK=key;p.ai.hzOk=Math.random()<[.5,.78,.93][game.diff]}
  if(p.ai.hzOk)return r}
 return null}
// Havadayken hemen altta (inişe yakın) diken/lav var mı?
function trapBelow(p){return traps.some(t=>{if(t.k!=='spikes'&&t.k!=='lava')return false;const a=trapPos(t);return Math.abs(a.x-p.x)<t.w/2+18&&a.y>p.y&&a.y-p.y<90})}
function trapAhead(p,dir){
 if(!p.ground)return false;
 for(const t of traps){
  if(t.k!=='spikes'&&t.k!=='lava')continue;
  const a=trapPos(t);if(a.pl!==p.ground)continue;
  const d=(a.x-p.x)*dir;
  if(d>-t.w/2&&d<t.w/2+70)return a.x+dir*t.w/2;
 }
 return false;
}
function drawTraps(){
 const garden=workshopArt.garden,clay=workshopArt.clay;
 for(const t of traps){
  ctx.save();
  if(t.k==='saw'){
   const c=sawPos(t),x0=t.x-t.mx,y0=t.y-t.my,x1=t.x+t.mx,y1=t.y+t.my;
   ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);
   ctx.strokeStyle='#51263f';ctx.lineWidth=9;ctx.stroke();
   ctx.strokeStyle='#ffbc28';ctx.lineWidth=5;ctx.setLineDash([9,12]);ctx.stroke();ctx.setLineDash([]);
   for(const [x,y] of [[x0,y0],[x1,y1]])clay(ctx,x,y,9,9,'#ec3152');
   ctx.translate(c.x,c.y);
   if(!RM)ctx.rotate(T*5);
   if(!garden(ctx,'saw',0,0,59))clay(ctx,0,0,26,26,'#d62746');
  }else{
   const a=trapPos(t);
   ctx.translate(a.x,a.y);
   if(t.k==='fan'){
    ctx.scale(t.dir,1);
    clay(ctx,0,-20,6,20,'#f7d795');clay(ctx,0,-5,22,8,'#087b92');
    clay(ctx,0,-39,31,31,'#165775');clay(ctx,0,-39,28,28,'#fff2cb');
    ctx.save();ctx.translate(0,-39);
    if(!RM)ctx.rotate(T*6);
    garden(ctx,'fan',0,0,53);ctx.restore();
    ctx.lineCap='round';ctx.lineJoin='round';
    for(let k=0;k<3;k++){
     const phase=RM?.22+k*.18:(T*.84+k/3)%1,x=34+phase*(props.reach-93),y=-39+(k-1)*22;
     ctx.globalAlpha=.88*(1-phase*.77);
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+24,y-6,x+53,y);
     ctx.moveTo(x+44,y-8);ctx.lineTo(x+54,y);ctx.lineTo(x+44,y+7);
     ctx.strokeStyle='#096a89';ctx.lineWidth=7;ctx.stroke();
     ctx.strokeStyle='#ecffff';ctx.lineWidth=3.5;ctx.stroke();
    }
   }else{
    const w=t.w, left=terrain.height(a.pl,a.x-w/2), right=terrain.height(a.pl,a.x+w/2);
    ctx.transform(1,(right-left)/w,0,1,0,0);
    if(t.k==='geyser')drawGeyser(t);
    else if(t.k==='spikes'){
     if(!garden(ctx,'spikes',0,-11,w+3,59))clay(ctx,0,-8,w/2,12,'#ce2653');
    }else if(t.k==='lava'){
     if(!garden(ctx,'lava',0,-9,w+3,79))clay(ctx,0,-6,w/2,10,'#fe551b');
     if(FX())for(let k=0;k<4;k++){
      const f=(T*.87+k*.37)%1,r=4.6-f*3.8;
      ctx.globalAlpha=1-f*f;
      clay(ctx,(k-1.5)*w*.19+Math.sin(k+f*4)*5,-18-f*20,r,r*1.16,'#ffab1b');
     }
    }
   }
  }
  ctx.restore();
 }
}
function fxPunch(x,y,f){sfx.punch();burst(x+f*56,y-24,'#fff',6,160,4);ring(x+f*60,y-24,40,'#fff',.18,5)}
function fxPick(px,py,cx,cy,w,mine){pop(px,py-70,(WP[w]||ITEM[w]).n,INK);sfx.pick();if(mine)buzz(20);burst(cx,cy-18,'#c07a3b',14,240,5);ring(cx,cy-18,70,'#ffd166',.35,6)}
function equip(p,name){
 p.wp=name;p.emptyT=0;p.ammo=game.inf?Infinity:WP[name].ammo;
 if(game.upgrades&&p.human)p.ammo+=workshop.extraUses(name,p.loadout?.[name]);
 p.weaponTime=game.upgrades&&p.human&&name!=='pistol'?45+workshop.extraSeconds(p.loadout?.[name]):Infinity;
 if(game.kind==='train'&&p.human)trainMark();
}

/* ---------- AI ---------- */
// Preferred distance and firing reach per weapon, for bots.
const AIR={pistol:[300,650],smg:[260,620],shot:[140,250],rocket:[380,700],glove:[40,84],gum:[280,520],swirl:[300,560],band:[300,560],rose:[320,640],octo:[170,390]};
// Tırmanma: hedef yukarıdaysa, çift zıplamayla erişilebilen ve hedefe yaklaştıran bir basamak platform seç,
// kalkış noktasına yürü, zıpla; havada o platforma yönel ve tepe noktasında ikinci zıplamayı kullan.
const CLIMB={max:205,reach:230,keep:2.5};
function climbPlan(p,tx,ty,dt){if(!p.ground||ty>p.y-60||p.stun>0){p.ai.climb=null;return null}
 const c=p.ai.climb;if(c&&(c.t-=dt)>0&&plats.includes(c.pl)&&c.from===p.ground)return c;
 const g=p.ground,gl=g.x+18,gr=g.x+g.w-18;let best=null,bs=1e9;
 for(const pl of plats){if(pl===g||pl.ev)continue;
  const lo=pl.x+30,hi=pl.x+pl.w-30;if(hi<lo)continue;
  const nx=clamp(p.x,lo,hi);let lx=clamp(nx,gl,gr);
  // Kalkış noktası diken/lav üstüne denk gelirse tuzağın kenarına kaydır.
  for(const t of traps){if(t.k!=='spikes'&&t.k!=='lava')continue;const a=trapPos(t);if(a.pl!==g)continue;const l=a.x-t.w/2-22,r=a.x+t.w/2+22;if(lx>l&&lx<r)lx=clamp(Math.abs(lx-l)<Math.abs(r-lx)?l:r,gl,gr)}
  const x=clamp(lx,lo,hi),y=terrain.height(pl,x),rise=p.y-y,hd=Math.abs(x-lx);
  if(rise<35||rise>CLIMB.max||hd>CLIMB.reach)continue;
  const tgx=clamp(tx,lo,hi),score=Math.abs(lx-p.x)*.35+hd*.5+Math.abs(tgx-tx)*.6+Math.max(0,terrain.height(pl,tgx)-ty)*1.4;
  if(score<bs){bs=score;best={pl,x,lx,from:g,t:CLIMB.keep}}}
 p.ai.climb=best;return best}
// Bot kararı her karede yeniden verilir; yön ve bakış çok sık değişmesin diye kısa bir süre tutulur.
const BOT_TURN=.24;
function aiInput(p,dt){const f0=p.face,a=p.ai,o=aiThink(p,dt);if(p.dummy)return o;
 a.fT=(a.fT||0)+dt;a.mT=(a.mT||0)+dt;
 if(p.stun>0)p.face=f0;else if(p.face!==f0){if(a.fT<BOT_TURN&&!o.fire)p.face=f0;else a.fT=0}
 const s=Math.sign(o.mx);if(s&&s!==a.ms){if(a.ms&&a.mT<BOT_TURN&&p.ground&&!o.jump)o.mx=0;else{a.ms=s;a.mT=0}}
 return o}
function aiThink(p,dt){const D=DIFF[game.diff],o={mx:0,down:false,fire:false,jump:false},pe=persOf(p);p.ai.jt-=dt;
 if(p.dummy)return o;
 // sk: how often a bot uses the smarter habits (guard, dash, spacing); ai.smart=false gives the old bot for tests.
 const sk=p.ai.smart===false||demo?0:p.ai.sk??[.35,.7,1][game.diff]*(game.kind==='camp'?CAMP[game.lvl].sk??1:1);
 if(p.ground&&p.stun<=0&&!demo){const w=hazSense(p);if(w){if(w.jump){if(p.ai.jt<=0){o.jump=true;p.ai.jt=.5}return o}
  const ok=support(p.x+w.away*46,p.y);o.mx=ok?w.away:-w.away;p.face=o.mx;return o}}
 if(p.hang){p.ai.ht=(p.ai.ht||0)+dt;if(p.ai.ht>[.75,.4,.18][game.diff]+Math.random()*.2){p.ai.ht=0;if(Math.random()<.5)o.jump=true;else o.mx=-p.hang.side}return o}
 if(!demo&&game.diff>0&&p.recovery<=0&&p.ground&&
    bullets.some(b=>b.o!==p.i&&!mates(P[b.o],p)&&Math.abs(b.y-p.y+24)<28&&(p.x-b.x)*b.vx>0&&Math.abs(p.x-b.x)<165)&&
    Math.random()<dt*(game.diff===2?6:2)*pe.guard)o.move=0;
 if(sk&&p.recovery<=0&&o.move==null){
  const punch=P.some(q=>q!==p&&!q.dead&&q.wp==='glove'&&Math.abs(q.x-p.x)<115&&Math.abs(q.y-p.y)<60&&(p.x-q.x)*q.face>0&&q.cd<.15);
  const rk=bullets.some(b=>b.o!==p.i&&b.rocket&&Math.hypot(b.x-p.x,b.y-p.y+24)<190&&(p.x-b.x)*b.vx>0);
  if((punch||rk)&&Math.random()<sk*dt*12*pe.guard)o.move=0;
 }
 if(sk&&p.ground&&p.recovery>0&&p.ai.jt<=0&&bullets.some(b=>b.o!==p.i&&Math.abs(b.y-p.y+24)<30&&(p.x-b.x)*b.vx>0&&Math.abs(p.x-b.x)<140)&&Math.random()<sk*dt*5){o.jump=true;p.ai.jt=.5}
 p.ai.gt=(p.ai.gt||0)-dt;
 // Tuzak üstünden atlarken havada geri dönme (yoksa tuzağın önüne geri düşüp tekrar zıplıyor).
 p.ai.hold=(p.ai.hold||0)-dt;if(p.ground&&p.ai.hold<.6)p.ai.hold=0;
 if(!p.ground&&p.ai.hold>0&&p.stun<=0&&(p.x-p.ai.hx)*p.ai.hdir<0){o.mx=p.ai.hdir;if(p.jumps>0&&p.vy>0&&trapBelow(p))o.jump=true;return o}
 // Planlı tırmanma uçuşu: seçilen platforma yönel, tepe noktasına yaklaşınca ikinci zıplamayı kullan.
 // (support() altta herhangi bir zemin varsa doğru döndüğü için bu, aşağıdaki havada dalından ayrı ele alınır.)
 if(!p.ground&&p.ai.gt>0&&p.ai.gpl){const pl=p.ai.gpl;
  if(!plats.includes(pl)||p.stun>0||p.jumps===0&&p.vy>0&&p.y>terrain.height(pl,clamp(p.x,pl.x,pl.x+pl.w))+8){p.ai.gpl=null;p.ai.gt=0}
  else{const gx=clamp(p.ai.gx,pl.x+30,pl.x+pl.w-30),gy=terrain.height(pl,gx);
   o.mx=Math.abs(gx-p.x)>12?Math.sign(gx-p.x):0;p.face=o.mx||p.face;
   if(p.jumps>0&&p.vy>-90&&p.y>gy-70)o.jump=true;
   return o}}
 // Köşeye sıkışınca kaçış portalına atla.
 p.ai.portW=(p.ai.portW||0)-dt;
 if(p.ai.port){const q=p.ai.port,dir=Math.sign(q.x-p.x)||1;q.t-=dt;
  if(q.t<=0||p.stun>0||p.hang||portalFull()<1||p.ground&&trapAhead(p,dir)!==false)p.ai.port=null;
  else{o.mx=dir;p.face=dir;if(p.ai.jt<=0&&(p.ground?!support(p.x+dir*44,p.y):p.jumps>0&&p.vy>0&&p.y>q.y-20)){o.jump=true;p.ai.jt=.3}return o}}
 if(!support(p.x,p.y)){let best=null,bd=1e9;
  if(p.ai.gt>0){const pl=p.ai.gpl&&plats.includes(p.ai.gpl)?p.ai.gpl:plats.find(q=>terrain.contains(q,p.ai.gx,-20));if(pl){const gx=clamp(p.ai.gx,pl.x+30,pl.x+pl.w-30);best={x:gx,y:terrain.height(pl,gx)};bd=-1;
   // Artık yetişemiyorsa (zıplama hakkı bitti ve hedefin altına düştü) en yakın platforma dön.
   if(p.jumps===0&&p.vy>0&&p.y>best.y+8){p.ai.gt=0;p.ai.gpl=null;best=null;bd=1e9}}}
  if(bd>=0)for(const pl of plats){const cx=clamp(p.x,pl.x+30,pl.x+pl.w-30),y=terrain.height(pl,cx),d=Math.abs(cx-p.x)+Math.max(0,p.y-y)*.5;if(d<bd){bd=d;best={x:cx,y}}}
  if(bd>=0&&sk&&portalFull()>=1){const g=SavrulPortals.save(p,portalPairs());if(g&&g.d<bd){bd=g.d;best=g}}
  o.mx=Math.sign(best.x-p.x);p.face=o.mx||p.face;if(p.vy>0&&p.y>best.y-30&&p.jumps>0&&p.ai.jt<=0){o.jump=true;p.ai.jt=.25}
  else if(sk&&p.jumps===0&&p.recovery<=0&&!p.airUsed&&p.stun<=0&&Math.abs(best.x-p.x)>120&&p.y>best.y-60&&Math.random()<sk*dt*10)o.move=o.mx;
  return o}
 let tgt=null,td=1e9;for(const q of P)if(q!==p&&!q.dead&&!q.out&&!mates(q,p)){let d=Math.hypot(q.x-p.x,q.y-p.y);if(pe.edge)d-=q.dmg*3+(Math.abs(q.x-W/2)>W*.3?260:0);if(d<td){td=d;tgt=q}}
 const cr=p.wp==='pistol'||pe.loot||sk&&p.ammo!==Infinity&&p.ammo<=2?crates.find(c=>c.ground&&c.w!=='bomb'&&Math.abs(c.x-p.x)<(pe.loot?720:380)&&Math.abs(c.y-p.y)<(pe.loot?260:160)):null;
 let tx=p.x,ty=p.y;const goal=modeGoal(p);
 if(cr&&!goal){tx=cr.x;ty=cr.y}else if(goal){tx=goal.x;ty=goal.y}else if(tgt){const w=WP[p.wp],rg=(sk?(AIR[p.wp]||AIR.pistol)[0]:w.melee?40:w.pellets?140:300)*(w.melee?Math.abs(tgt.y-p.y)>45?0:1:pe.rg);tx=tgt.x-Math.sign(tgt.x-p.x||1)*rg;ty=tgt.y;
  // Stand on the stage-centre side of the target, so hits push it outward and us inward.
  p.ai.st=(p.ai.st||0)-dt;if(p.ai.st<=0){p.ai.st=.8;p.ai.in=Math.random()<sk*pe.inside}
  if(p.ai.in){const c=Math.sign(W/2-tgt.x)||1,ix=tgt.x+c*rg;if(support(ix,tgt.y)||support(ix,p.y))tx=ix}
  if(!support(tx,p.y)&&!support(tx,ty))tx=clamp(tx,W*.25,W*.75);
  if(pe.safe){const away=p.x-Math.sign(tgt.x-p.x||1)*140;if(Math.abs(tgt.x-p.x)<rg*.7&&Math.abs(tgt.y-p.y)<80&&support(away,p.y))tx=away;if(p.dmg>90)tx=clamp(tx,W*.32,W*.68)}}
 // Kenar savunması: rakip sahne dışındaysa platform kenarında bekleyip ateş et (orta ve zor bot).
 p.ai.eg=false;
 if(tgt&&!goal&&!cr&&sk&&game.diff>0&&p.ground&&!tgt.ground&&!tgt.hang&&!support(tgt.x,tgt.y)){const pl=p.ground,left=tgt.x<pl.x+pl.w/2,ex=left?pl.x+44:pl.x+pl.w-44;if(Math.abs(ex-p.x)<420&&(left?tgt.x<pl.x+60:tgt.x>pl.x+pl.w-60)&&!trapAhead(p,Math.sign(ex-p.x)||1)){tx=ex;ty=p.y;p.ai.eg=true}}
 if(p.ai.roam>0){p.ai.roam-=dt;tx=p.ai.rx;ty=p.y}
 if(sk&&p.ground&&p.ai.portW<=0&&!(p.ai.roam>0)&&portalFull()>=1){p.ai.portW=.4;const g=SavrulPortals.flee(p,tgt,portalPairs());if(g&&Math.random()<sk*.6){p.ai.port={x:g.x,y:g.y,t:1.8};p.ai.climb=null}}
 const cl=climbPlan(p,tx,ty,dt);let launch=false;
 if(cl){tx=cl.lx;ty=p.y;const dir=Math.sign(cl.x-p.x)||p.face,edge=!support(p.x+dir*40,p.y);
  if(p.ai.jt<=0&&(Math.abs(p.x-cl.lx)<26||edge&&Math.abs(p.x-cl.lx)<90)){o.jump=true;p.ai.jt=.6;p.ai.gx=cl.x;p.ai.gpl=cl.pl;p.ai.gt=1.6;p.ai.climb=null;o.mx=dir*D.spd;p.face=dir;launch=true}}
 if(!launch&&Math.abs(tx-p.x)>24)o.mx=Math.sign(tx-p.x)*D.spd;
 if(!launch&&o.mx&&p.ai.jt<=0){const dir=Math.sign(o.mx),far=trapAhead(p,dir);
  // Hedef tuzağın ötesindeyse üstünden atla; berisindeyse tuzağa girmeden dur.
  if(far!==false){if((tx-far)*dir>0||tgt&&!goal&&WP[p.wp].melee&&(tgt.x-far)*dir>0&&Math.abs(tgt.y-p.y)<60){o.jump=true;p.ai.jt=.5;p.ai.hold=.9;p.ai.hdir=dir;p.ai.hx=far+dir*24}else if((far-dir*60-p.x)*dir<40)o.mx=0}}
 const ahead=p.x+Math.sign(o.mx)*50;
 if(!launch&&o.mx&&!(p.ground&&terrain.contains(p.ground,ahead,-6))&&!support(ahead,p.y)){
  // Smart bots jump a gap when a platform within jumping reach lies toward the target.
  const dir=Math.sign(o.mx),reach=p.jumps>0?420:250;let gx=null,gq=null;
  if(sk&&p.ground&&p.ai.jt<=0)for(let d=90;d<=reach&&gx==null;d+=25){const x=p.x+dir*d;gq=plats.find(pl=>pl!==p.ground&&terrain.contains(pl,x,-20)&&terrain.height(pl,x)>p.y-140&&terrain.height(pl,x)<p.y+160);if(gq)gx=x}
  // Hedef kenarın hemen ötesinde ve aşağıdaysa da atla (yoksa bot kenarda takılıp kalıyor).
  if(gx!=null&&(Math.abs(tx-p.x)>Math.abs(gx-p.x)*.6||ty>p.y+40)){o.jump=true;p.ai.jt=.7;p.ai.gx=gx;p.ai.gpl=gq;p.ai.gt=1.2}
  else if(ty<p.y-60&&p.ground&&p.ai.jt<=0){o.jump=true;p.ai.jt=.7}else o.mx=0}
 if(!cl&&ty<p.y-70&&p.ground&&p.ai.jt<=0&&Math.random()<D.jump*dt*4){o.jump=true;p.ai.jt=.7}
 else if((ty>p.y+70||ty>p.y+40&&tgt&&tgt.ground!==p.ground)&&p.ground&&plats.some(pl=>terrain.contains(pl,p.x,-10)&&terrain.height(pl,p.x)>p.y+10))o.down=true;
 if(tgt){p.face=Math.sign(tgt.x-p.x)||p.face;const w=WP[p.wp];
  const dx=Math.abs(tgt.x-p.x),reach=sk?(AIR[p.wp]||AIR.pistol)[1]:1e9;
  // Smart bots sometimes use the same auto-aim players can switch on, so they can hit a target above or below.
  if(p.cd<=0)p.ai.aimNow=p.ai.eg&&!w.melee||!w.melee&&!(w.rocket&&dx<360&&tgt.y>p.y+30)&&Math.random()<sk*.75;const aim=p.ai.aimNow?Math.min(240,dx*.48):D.aim*(p.wp==='gum'?1.6:1);
  if(Math.abs(tgt.y-p.y)<aim&&(!w.melee||dx<80)&&dx<reach&&Math.random()<D.fire*dt*2*(1+sk*.6)*pe.fire*(p.ai.eg?2:1))o.fire=true;
  // Kalkan açan rakibe yaklaş ve yakalayıp fırlat (kolay bot bunu bilmez).
  if(sk&&game.diff>0&&tgt.guard>0&&Math.abs(tgt.y-p.y)<THROW.dy){if(dx<THROW.r-12)o.fire=true;else if(dx<240){o.mx=Math.sign(tgt.x-p.x);o.fire=false}}
  const close=w.melee?[130,280]:w.pellets?[230,420]:null;
  if(sk&&close&&o.move==null&&p.recovery<=0&&p.ground&&dx>close[0]&&dx<close[1]&&Math.abs(tgt.y-p.y)<50&&!tgt.dead&&support(p.x+Math.sign(tgt.x-p.x)*200,p.y)&&Math.random()<sk*dt*3*pe.dash)o.move=Math.sign(tgt.x-p.x);
  // Vurduktan sonra uzaklaşan rakibi kovala (sahne üstündeyse).
  if(sk&&game.diff>0&&p.chaseT>0&&o.move==null){const q=P[p.chaseQ],cd=q?Math.hypot(q.x-p.x,q.y-p.y):1e9;if(q&&!q.dead&&cd>110&&cd<CHASE.range&&support(q.x,q.y)&&Math.random()<sk*dt*2*pe.dash)o.move=Math.sign(q.x-p.x)||p.face}
  // Havada, hedef tam altındaysa ve altta zemin varsa yere çak (orta ve zor bot).
  const below=tgt.y-p.y;if(sk&&game.diff>0&&!p.ground&&!p.hang&&p.stun<=0&&p.cd<=0&&dx<40&&below>50&&below<340&&support(p.x,p.y)&&Math.random()<sk*dt*8*pe.fire){o.down=true;o.fire=true}
  // Hedef aşağıdaysa ve altta zemin varsa hızlı in.
  else if(sk&&!p.ground&&!p.hang&&p.vy>0&&below>110&&dx<160&&support(p.x,p.y)&&!trapBelow(p)&&Math.random()<sk*.8){o.down=true;o.fire=false}
  // Rakip kalkan açınca bir an bekle; kusursuz kalkan ödülünü boşa harcatır.
  if(sk&&game.diff===2&&tgt.guard>0&&T-(tgt.guardT0??-9)<PERFECT.win&&Math.hypot(tgt.x-p.x,tgt.y-p.y)<PERFECT.near)o.fire=false;
  // Çok hasar almış rakibi şarjlı yumrukla bitir.
  if(p.ai.ch>0){p.ai.ch-=dt;o.fire=p.ai.ch>0;o.down=false;o.mx=dx>70?Math.sign(tgt.x-p.x)*D.spd:0}
  else if(sk&&game.diff>0&&p.wp==='pistol'&&p.ground&&p.stun<=0&&tgt.dmg>=(game.diff===2?60:85)&&dx<170&&Math.abs(tgt.y-p.y)<50&&!tgt.guard&&Math.random()<sk*dt*2.5*pe.fire){p.ai.ch=.55+Math.random()*.55;o.fire=true}}
 // Yanan bombadan uzaklaş; savrulurken sahnenin ortasına doğru yön ver (kolay bot bunları yapmaz).
 if(game.diff>0){const bomb=crates.find(c=>c.fuse!=null&&Math.abs(c.x-p.x)<170&&Math.abs(c.y-p.y)<140);if(bomb&&p.stun<=0){o.mx=Math.sign(p.x-bomb.x)||1;o.fire=false}
  if(p.stun>0)o.mx=Math.sign(W/2-p.x)}
 // Takılma emniyeti: vurmadan aynı yerde 2 saniyeden uzun kaldıysa platformda başka bir noktaya geç, yolu oradan yeniden dene.
 if(tgt&&!goal&&!demo&&!p.ai.eg&&p.ground&&!o.fire&&!o.jump&&Math.abs(p.x-(p.ai.sx??1e9))<30){if((p.ai.sT=(p.ai.sT||0)+dt)>2.2){const g=p.ground;p.ai.sT=0;p.ai.roam=.9;p.ai.rx=rnd(g.x+40,Math.max(g.x+41,g.x+g.w-40))}}else{p.ai.sT=0;p.ai.sx=p.x}
 // Hızlı inişten sonra platformdan geçiş, aşağı tuşu bırakılana dek kilitlidir: bot da bir an bırakmalı.
 if(p.downLock&&p.ground)o.down=false;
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
function fxKo(i,ex,ey,byI){
 const kind=map.scene.kind;
 const delay=RM?0:Math.min(.21,Math.sqrt(Math.max(0,scenes.edge-ey)/7200));
 falls.push({i,x:ex,y:ey,age:0,delay});
 shk(8);
 if(kind==='water'){
  snd(510,90,.27,'sine',.15);
  snd(170,630,.34,'triangle',.065);
 }else if(kind==='ice'||kind==='cloud')snd(1010,330,.45,'sine',.10);
 else snd(280,60,.32,'triangle',.15);
 buzz([45,30,70]);
 const p=P[i],by=byI>=0?P[byI]:null;if(by&&by.human&&by.appearance&&workshopArt.CHEER_WORDS[by.appearance.cheer])by.say={id:by.appearance.cheer,t0:T};if(p){feed.unshift({t:pname(p)+' düştü'+(by?' · '+pname(by)+' vurdu':''),l:3.5});feed.length=Math.min(feed.length,3)}}
// Yarım kalan hamleler (yere çakma, şarj, kovalama, yumruk) düşüşle biter; yeniden doğunca sürmez.
function dropMoves(p){p.slam=p.slamW=p.chase=p.chaseT=p.chg=p.punch=p.jb=0;p.sw=null;p.ff=false;p.downLock=false}
function ko(p){LOOT.clear(p);if(!p.dummy)p.lives--;p.falls++;p.dead=true;actions.reset(p);p.rT=1.1;dropMoves(p);
 if(rule()==='coin'&&p.score>0){const n=Math.min(COINS.cap,Math.ceil(p.score*COINS.drop));p.score-=n;for(let k=0;k<n;k++)dropCoin(clamp(p.x,140,W-140)+rnd(-60,60),-40-k*24,rnd(-160,160),0)}
 const ex=clamp(p.x,40,W-40),ey=clamp(p.y,90,scenes.edge);
 const by=p.lastT>0&&p.lastBy>=0&&p.lastBy!==p.i?P[p.lastBy]:null;fxKo(p.i,ex,ey,by?by.i:-1);EV('k',p.i,ex|0,ey|0,by?by.i:-1,p.lastWp||'',by&&!by.ground?1:0);
 if(by&&by.human&&!by.remote&&!tut&&!demo&&!two()&&game.kind!=='train'){mxp.ko++;texts.push({x:by.x,y:by.y-96,txt:'+10 XP',c:'#f3a51c',l:1.1})}
 p.streak=0;p.exT=0;if(by){by.streak=(by.streak||0)+1;setEx(by,'kahkaha',1.8)}
 if(by){by.ko++;by.kT=1.4;if(!by.ground)by.airKo=(by.airKo|0)+1;if(by.human&&!tut&&!by.remote&&game.kind!=='train'){daily('ko',1);daily('ko_'+p.lastWp,1);if(!by.ground)daily('ko_air',1)}}
 if(tut&&p.dummy&&tut.step===6)tutNext();
 bestKO(p,by,ex,ey);
 
 if(demo||game.kind==='train')p.lives=99;if(p.lives<=0)p.out=true;p.dmg=p.dummy&&tut?70:0;equip(p,p.wp0||game.wp);p.vx=p.vy=0;lastKO={i:p.i,t:T}}
function tutNext(){tut.step++;sfx.step();buzz(20);const p=P[0];p.recovery=Math.min(p.recovery||0,.35);burst(p.x,p.y-30,'#f3c13a',20,300,6);if(tut.step>=TUT.length){tut.done=1.4;if(!prog.tut)stat('tutorial_complete');prog.tut=true;saveProg()}}
function snapshot(){return{falls:falls.map(f=>({...f})),P:P.map(p=>({i:p.i,x:p.x+(p.ox||0),y:p.y+(p.oy||0),face:p.face,stun:p.stun,ground:!!p.ground,vx:p.vx,vy:p.vy,dj:p.dj,walk:p.walk,abilities:p.abilities,hat:p.hat,wp:p.wp,punch:p.punch,appearance:p.appearance,loadout:p.loadout,guard:p.guard,dash:p.dash,tilt:p.tilt,dead:p.dead,inv:0,human:p.human,sq:p.sq,hT:0,sp:0,slam:p.slam>0&&!(p.slamW>0)?1:0,ff:!!p.ff,chg:p.chg||0,item:p.item||null,lt:LOOT.pack(p),dmg:p.dmg,fire:clayFX?clayFX.recoil(p,T):0})),
 B:bullets.map(b=>({x:b.x,y:b.y,vx:b.vx,vy:b.vy,t:b.t,rot:b.rot,o:b.o,rocket:b.rocket,toss:b.toss,it:b.it})),O:booms.map(q=>({x:q.x,y:q.y,l:q.l})),C:crates.map(c=>({x:c.x,y:c.y,support:c.support,ground:c.ground,t:c.t,w:c.w})),L:plats.filter(pl=>!pl.ev).map(pl=>[pl.x,pl.y]),t:T,ck:game.clock,E:evSnap()}}
/* ---------- en iyi an: son 10 sn kaydı, KO puanı, ağır çekim tekrar ---------- */
const REC={hz:30,keep:10};
function recOn(){return !demo&&!tut&&game.kind!=='online'&&game.kind!=='train'}
function evSnap(){const e=evNow();if(!e)return null;const o={kind:e.kind,name:e.name,n:e.n,dir:e.dir,warning:e.warning,left:e.left,t:e.t,length:e.length};
 if(e.kind==='balloon'&&evS.plat){o.bx=evS.plat.x+BAL.w/2;o.by=evS.plat.y}return o}
// Puan: vuruşun savrulmayı doğrudan getirmesi, savrulma gücü, hasar, havada bitirme, maçı bitiren son can
// ve oyuncunun işin içinde olması öne çıkar. Vuruştan çok sonra kendi kendine düşme ve botların kendi
// arasındaki sıradan düşüşleri tekrar olarak gösterilmez (BEST.min altı).
const BEST={fresh:1.6,lead:1.2,tail:.75,min:600};
function bestKO(p,by,ex,ey){if(!recOn()||p.dummy||!by||p.lastHitT==null)return;
 const e=evNow(),hitT=p.lastHitT,gap=T-hitT,me=x=>x&&x.human&&!x.remote,humans=P.some(me);
 const rest=P.filter(q=>q!==p&&!q.out&&!q.dummy),decides=p.lives<=0&&(rule()==='team'?new Set(rest.map(teamOf)).size<=1:rule()==='ffa'&&rest.length<=1);
 let score=200+Math.min(600,p.lastKm||0)*.4+Math.min(160,p.dmg)*1.2+(!by.ground?150:0)+(p.lives<=0?150:0)+(decides?200:0)+(e&&!e.warning?80:0)
  +(me(by)?300:0)+(me(p)?100:0)-(humans&&!me(by)&&!me(p)?300:0);
 if(gap>BEST.fresh)score*=.35;
 if(bestPend&&bestPend.score>=score)return;
 bestPend={score,t0:Math.max(T-4.5,hitT-BEST.lead),t1:T+BEST.tail,hitT,koT:T,vi:p.i,bi:by.i,dmg:Math.round(p.dmg),ex,ey,last:p.lives<=0}}
function cutBest(){const b=bestPend;bestPend=null;if(!b)return;const f=rec.filter(q=>q.t>=b.t0-1e-6&&q.t<=b.t1+1e-6);
 if(f.length<12||b.score<BEST.min||best&&best.score>=b.score)return;best={...b,f,map:map}}
function clipSpeed(c,ct){const d=ct-c.hitT,k=ct-c.koT;return d>-.28&&d<.8?.28:d>-.6&&d<1.25||k>-.35&&k<.3?.55:1}
function newClip(c){const f=c.f[0],v=f.P.find(q=>q.i===c.vi)||f.P[0];return{c,ct:f.t,parts:[],ko:-1,shake:0,done:false,slow:false,cam:{x:v.x,y:v.y-40,z:1.5}}}
function clipFrame(cp){const f=cp.c.f;return f[clamp(Math.round((cp.ct-f[0].t)*REC.hz),0,f.length-1)]}
function clayBlob(cp,x,y,c,n,sp,r0,r1,dir){if(!FX())n=Math.ceil(n/2);
 for(let k=0;k<n;k++){const a=dir?Math.atan2(-.45,dir)+rnd(-.8,.8):rnd(0,7);const v=sp*rnd(.35,1);
  cp.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-rnd(60,200),r:rnd(r0,r1),c:Math.random()<.78?c:'#fff6e2',l:rnd(1,1.5),age:0,st:0,rot:rnd(-.5,.5)})}}
function clipStep(cp,dt){const c=cp.c,sp=clipSpeed(c,cp.ct),prev=cp.ct;cp.slow=sp<.5;cp.ct+=dt*sp;const end=c.f[c.f.length-1].t;
 for(const f of c.f)if(f.t>prev&&f.t<=cp.ct)for(const h of f.H||[]){clayBlob(cp,h.x,h.y,h.c,8+Math.min(10,h.k/90|0),260+h.k*.25,3,8,h.dx);if(Math.abs(cp.ct-c.hitT)<.1)cp.shake=10}
 if(cp.ko<0&&cp.ct>=c.koT){cp.ko=0;const v=c.f[c.f.length-1].P.find(q=>q.i===c.vi),col=P[c.vi]?.appearance?workshop.pickColor(P[c.vi].appearance.body):PC[c.vi]||'#e63946';
  clayBlob(cp,clamp(c.ex,60,W-60),Math.min(c.ey,scenes.edge-20),col,22,620,6,14,0);cp.shake=14;if(v)cp.koCol=col}
 if(cp.ko>=0)cp.ko+=dt;
 const pdt=dt*sp;for(const q of cp.parts){q.age+=pdt;if(q.st){q.l-=pdt;continue}q.vy+=1100*pdt;q.x+=q.vx*pdt;q.y+=q.vy*pdt;q.vx*=Math.pow(.6,pdt);q.rot+=pdt*3;
  if(q.age>.32&&q.vy>0&&Math.random()<pdt*7){q.st=1;q.l=.9}}
 cp.parts=cp.parts.filter(q=>q.l>0&&q.y<H+200);if(cp.parts.length>90)cp.parts.splice(0,cp.parts.length-90);
 cp.shake=Math.max(0,cp.shake-dt*30);
 const f=clipFrame(cp),v=f.P.find(q=>q.i===c.vi),a=f.P.find(q=>q.i===c.bi);let tx,ty;
 if(v&&!v.dead){if(a&&!a.dead&&cp.ct<c.hitT+.35&&Math.abs(a.x-v.x)<420&&Math.abs(a.y-v.y)<260){tx=(v.x+a.x)/2;ty=(v.y+a.y)/2-40}else{tx=v.x+clamp(v.vx,-1500,1500)*.12;ty=v.y-40+clamp(v.vy,-1500,1500)*.12}}
 else{const fall=f.falls.find(e=>e.i===c.vi);tx=fall?fall.x:c.ex;ty=(fall?scenes.edge:c.ey)-60}
 const near=a&&v&&Math.abs(a.x-v.x)<420,tz=cp.slow&&near?1.9:cp.slow?1.7:1.45,k=Math.min(1,dt*(cp.slow?7:5));
 cp.cam.x+=(clamp(tx,-250,W+250)-cp.cam.x)*k;cp.cam.y+=(clamp(ty,-860,H+20)-cp.cam.y)*k;cp.cam.z+=(tz-cp.cam.z)*Math.min(1,dt*3);
 if(cp.ct>=end)cp.done=true}
function clipName(i){const p=P[i];return!p?'':p.human&&!two()?'Sen':pname(p)}
function drawClip(cp,live,caption){const c=cp.c,f=clipFrame(cp),sv={T,ck:game.clock,shake};
 T=f.t;game.clock=f.ck;shake=cp.shake;
 const L=plats.filter(pl=>!pl.ev);f.L.forEach((l,k)=>{if(L[k]){L[k].x=l[0];L[k].y=l[1]}});
 cam.x=cp.cam.x;cam.y=cp.cam.y;cam.z=cp.cam.z;applyCam();
 drawBg();drawWorld(f.P.filter(p=>p),f.B,f.O,f.C,f.falls,f.E);drawFg();
 ctx.save();ctx.translate(ax,ay);ctx.scale(as,as);
 for(const q of cp.parts){ctx.globalAlpha=q.st?clamp(q.l/.4,0,1):1;
  if(q.st)workshopArt.clay(ctx,q.x,q.y,q.r*1.45,q.r*.5,q.c,0,true);else workshopArt.clay(ctx,q.x,q.y,q.r,q.r*.9,q.c,q.rot,true)}
 ctx.globalAlpha=1;ctx.restore();
 T=sv.T;game.clock=sv.ck;shake=sv.shake;
 const u=live?Math.max(.8,Math.min(cw/W,ch/H)*1.25):Math.min(cw/W,ch/H)*2,bh=Math.max(ch*.085,27*u);ctx.fillStyle='#1a1028';ctx.fillRect(0,0,cw,bh);ctx.fillRect(0,ch-bh,cw,bh);
 const vg=ctx.createRadialGradient(cw/2,ch/2,ch*.35,cw/2,ch/2,Math.hypot(cw,ch)*.62);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#1a102870');ctx.fillStyle=vg;ctx.fillRect(0,0,cw,ch);
 const pad=(live?SA.l:0)+16*u,ty=bh/2;
 ctx.save();ctx.textBaseline='middle';ctx.textAlign='left';
 if(!live||Math.floor(performance.now()/500)%2){ctx.fillStyle='#e63946';ctx.beginPath();ctx.arc(pad+7*u,ty,6*u,0,7);ctx.fill()}
 ctx.fillStyle='#fff6e2';ctx.font=`800 ${20*u}px "Baloo 2",system-ui,sans-serif`;ctx.fillText('En İyi An',pad+20*u,ty);
 const tw=ctx.measureText('En İyi An').width;ctx.font=`700 ${13*u}px "Baloo 2",system-ui,sans-serif`;ctx.fillStyle='#f3c13a';
 ctx.fillText(clipName(c.bi)+' → '+clipName(c.vi)+' · %'+c.dmg,pad+30*u+tw,ty+1*u);
 const prog=clamp((cp.ct-c.f[0].t)/(c.f[c.f.length-1].t-c.f[0].t),0,1);ctx.fillStyle='#ffffff30';ctx.fillRect(0,bh-3*u,cw,3*u);ctx.fillStyle='#f3c13a';ctx.fillRect(0,bh-3*u,cw*prog,3*u);
 const by=ch-bh/2;
 // Keep the caption on the GIF when the receiving app discards the accompanying text.
 if(caption){
  ctx.font='800 '+18*u+'px "Baloo 2",system-ui,sans-serif';ctx.fillStyle=CREAM;
  ctx.fillText(caption,pad,by,cw-116*u);
 }else if(cp.slow){ctx.font=`800 ${14*u}px "Baloo 2",system-ui,sans-serif`;ctx.fillStyle='#fff6e2';ctx.fillText('◀◀  Ağır çekim',pad,by)}
 ctx.textAlign='right';ctx.font=`800 ${live?13*u:15*u}px "Baloo 2",system-ui,sans-serif`;ctx.fillStyle=live?'#fff6e2b0':'#f3c13a';
 ctx.fillText(live?'Geçmek için dokun':'Savrul!',cw-(live?SA.r:0)-16*u,by);ctx.restore();
 if(cp.ko>=0&&cp.ko<1.6){const k=cp.ko,s=RM?1:k<.18?k/.18*1.25:k<.3?1.25-(k-.18)/.12*.25:1;ctx.save();ctx.globalAlpha=clamp((1.6-k)/.3,0,1);
  ctx.translate(cw/2,ch*.42);ctx.rotate(-.06);ctx.scale(s*u,s*u);ctx.font='800 64px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.lineWidth=15;ctx.strokeStyle='#5b230f';ctx.strokeText('Savruldu!',0,5);ctx.fillStyle=cp.koCol||'#f3c13a';ctx.fillText('Savruldu!',0,0);ctx.lineWidth=5;ctx.strokeStyle='#fff6e2';ctx.strokeText('Savruldu!',0,0);ctx.fillText('Savruldu!',0,0);ctx.restore()}}
function playClip(c,done){clipP=newClip(c);clipP.onDone=done;shake=0;state='replay';$('pz').hidden=true;document.body.classList.remove('playing')}
function clipFinish(){const cp=clipP;if(!cp)return;clipP=null;state='clip';(cp.onDone||matchEnd)()}
// Çizimi geçici olarak başka bir tuvale yönlendirir (GIF ve önizleme için).
function withView(g,w,h,fn){const sv={ctx,cw,ch,dpr,as0,as,ax,ay,cx:cam.x,cy:cam.y,cz:cam.z,sa:{...SA}};
 ctx=g;cw=w;ch=h;dpr=1;as0=Math.min(w/W,h/H);SA.t=SA.r=SA.b=SA.l=0;ctx.setTransform(1,0,0,1,0,0);
 try{fn()}finally{({ctx,cw,ch,dpr,as0,as,ax,ay}=sv);cam.x=sv.cx;cam.y=sv.cy;cam.z=sv.cz;Object.assign(SA,sv.sa)}}
function fxTick(dt){
 glideTick(dt);geyserFx(dt);hazFx(dt);for(const b of bolts)b.l-=dt;if(bolts.length)bolts=bolts.filter(b=>b.l>0);if(LOOK)LOOK.tick(dt,bullets,FX());
 for(const fall of falls)fall.age+=dt;
 if(falls.length)falls=falls.filter(f=>f.age<1.08);
 shake=Math.max(0,shake-dt*40);
 for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.9;q.vy=q.vy*.9+300*dt;q.l-=dt}parts=parts.filter(q=>q.l>0);
 for(const q of booms)q.l-=dt;booms=booms.filter(q=>q.l>0);
 for(const q of rings)q.l-=dt;rings=rings.filter(q=>q.l>0);
 for(const q of stars){q.l-=dt;if(q.shoot){q.x+=q.vx*dt;q.y+=q.vy*dt}}stars=stars.filter(q=>q.l>0);updAmb(dt);
 for(const q of texts){q.y-=50*dt;q.l-=dt}texts=texts.filter(q=>q.l>0);
 for(const f of feed)f.l-=dt;feed=feed.filter(f=>f.l>0)}
function environment(){
 return !tut&&!demo&&state==='play'?actions.weather(map.bg,game.clock):null;
}
/* ---------- harita olayları ----------
   Saat ortak olduğu için her cihaz aynı olayı aynı anda görür. Sandık ve
   sarsıntı fiziği yalnızca yerel oyunda ya da kurucuda çalışır. */
const EVD={storm:'Rüzgâr seni itiyor',ice:'Zemin kaygan, dikkatli dur',balloon:'Sepete atla, seni taşısın',float:'Yerçekimi azaldı, yüksek zıpla',crates:'Gökten oyuncak sandıkları yağıyor',quake:'Yer sarsılıyor, ayakta kal'};
const BAL={w:150,y:300};let evS={n:-1,c:0,q:-1,plat:null};
function evOn(){return !tut&&!demo&&!game.noEv&&['quick','custom','online'].includes(game.kind)}
function evNow(){return evOn()&&(state==='play'||state==='ending')?actions.mapEvent(map.bg,game.clock):null}
function evRamp(e){return !e||e.warning?0:clamp(e.t/.8,0,1)*clamp((e.length-e.t)/.8,0,1)}
function evOf(e,k){return e&&!e.warning&&e.kind===k?evRamp(e):0}
function balloonAt(e){// Sepetin üst kenarı; uyarı süresinde yukarıdan iner, sonunda yükselip gider.
 const xs=e.dir>0?250:W-250,xe=W-xs,u=clamp(e.t/e.length,0,1),s=u*u*(3-2*u);
 let y=BAL.y+(RM?0:Math.sin(game.clock*1.3)*14);
 if(e.warning)y-=(e.left/actions.EVENT.warn)**2*620;
 const up=e.t-(e.length-2.2);if(up>0)y-=up*up*150;
 return{x:xs+(xe-xs)*s,y}}
function dropBalloon(){const b=evS.plat;if(!b)return;plats=plats.filter(pl=>pl!==b);
 for(const p of P)if(p.ground===b){p.ground=null;p.lastSurface=null}
 for(const c of crates)if(c.ground===b){c.ground=null;c.vy=0}
 evS.plat=null}
function evTick(dt,host){const e=evNow();
 if(!e){if(evS.plat)dropBalloon();evS.n=-1;return null}
 if(e.n!==evS.n){evS={n:e.n,c:0,q:-1,plat:evS.plat}}
 if(e.kind==='balloon'){const at=balloonAt(e);
  if(!evS.plat&&e.t<e.length-.05){const b=terrain.prepare({x0:0,y0:0,x:at.x-BAL.w/2,y:at.y,w:BAL.w,mx:0,my:0,sp:0,dx:0,dy:0,deco:[],ev:true},map.bg,0);
   b.points=[[0,0],[BAL.w,0]];b.material='balloon';evS.plat=b;plats.push(b)}
  const b=evS.plat;if(b){const nx=at.x-BAL.w/2;b.dx=nx-b.x;b.dy=at.y-b.y;b.x=nx;b.y=at.y;if(e.t>=e.length-.05)dropBalloon()}}
 else if(evS.plat)dropBalloon();
 if(e.warning)return e;
 if(e.kind==='quake'){const k=Math.floor(e.t/1.15);if(k!==evS.q&&e.t<e.length-.4){evS.q=k;shk(11);snd(90,32,.6,'triangle',.14);
  for(const pl of plats)if(!pl.ev&&FX())surfaceBurst(pl,pl.x+pl.w*(.2+.6*Math.random()),terrain.height(pl,pl.x+pl.w/2),500);
  if(host)for(const p of P)if(!p.dead&&p.ground&&!actions.protectedNow(p)){p.vy=-330;p.ground=null;p.sq=.2}
  if(host)for(const c of crates)if(c.ground){c.ground=null;c.vy=-200}}}
 if(e.kind==='crates'&&host){while(evS.c<4&&e.t>=evS.c*1.1){evS.c++;const pl=plats.filter(q=>!q.ev)[Math.random()*map.p.length|0]||plats[0];
  crates.push({x:pl.x+rnd(30,pl.w-30),y:-40-evS.c*30,vy:0,ground:null,w:aDrop(),t:0})}}
 return e}
function evPush(p,e,dt){const k=evOf(e,'storm');if(!k||actions.protectedNow(p)||p.hang)return;
 const gust=RM?1:.7+.3*Math.sin(game.clock*2.4);p.x+=e.dir*(p.ground?58:150)*k*gust*dt}
function evBanner(e){if(!e)return;const sub=e.kind==='storm'?'Rüzgâr seni '+(e.dir>0?'sağa':'sola')+' itiyor':EVD[e.kind];
 if(e.warning||e.t>1.8)return;const k=clamp(e.t<.25?e.t/.25:(1.8-e.t)/.4,0,1);
 ctx.save();ctx.globalAlpha=k;ctx.translate(cw/2,SA.t+ch*.3);ctx.scale(.9+.1*k,.9+.1*k);ctx.translate(-cw/2,0);banner(e.name+'!',sub,0);ctx.restore()}
// Özel eşya ilk alındığında ne işe yaradığını söyler.
function lootBanner(){const p=P[meI()];if(!p||p.dead||game.kind==='online'&&meI()<0)return;const k=LOOT.ITEM[p.item]?p.item:p.buf;
 if(k!==lootSeen){lootSeen=k;if(k)lootTip={k,t:T}}
 if(!lootTip||evNow()?.t<1.8)return;const t=T-lootTip.t;if(t>2.6){lootTip=null;return}const I=LOOT.ITEM[lootTip.k],a=clamp(t<.2?t/.2:(2.6-t)/.35,0,1);
 ctx.save();ctx.globalAlpha=a;ctx.translate(cw/2,SA.t+ch*.2);ctx.scale(.8+.08*a,.8+.08*a);ctx.translate(-cw/2,0);banner(I.n,I.d,0,SavrulHazards.pic(lootTip.k));ctx.restore()}
// Maç başında haritanın tuzağını ve özel sandığını tanıtan iki hamur rozet.
function drawMapCard(){if(!hazOn()||tut)return;const k=state==='count'?1:state==='play'?clamp((2.4-game.clock)/.4,0,1):0;if(k<=0)return;
 const h=(SavrulHazards.LIST[map.bg]||[])[0],own=LOOT.BY_MAP[map.bg],L=[['Tuzak',SavrulHazards.NAME[map.bg],h?h.art:'sifa'],['Özel sandık',LOOT.ITEM[own].n,own]],tall=ch>cw,s=clamp(tall?cw/430:ch/390,.8,1.5);
 ctx.save();ctx.globalAlpha=k;ctx.textBaseline='middle';const F='"Baloo 2",system-ui,sans-serif',fs=[11*s,14*s];
 const ws=L.map(([a,b])=>{ctx.font=`700 ${fs[0]}px ${F}`;const x=ctx.measureText(a).width;ctx.font=`800 ${fs[1]}px ${F}`;return Math.max(x,ctx.measureText(b).width)+58*s}),gap=10*s;
 const sum=ws[0]+ws[1]+gap,fit=Math.min(1,(cw-16)/sum);if(fit<1){ctx.translate(cw/2,0);ctx.scale(fit,1);ctx.translate(-cw/2,0)}
 let x=cw/2-sum/2;const y=tall?SA.t+ch*.25:ch*.79,H=42*s;
 L.forEach(([a,b,art],i)=>{const w=ws[i],col=i?'#7b3fc9':'#d9402f';ctx.fillStyle=i?'#4b2380':'#8f1f16';rr(x,y+4*s,w,H,15*s);ctx.fill();ctx.fillStyle=col;rr(x,y,w,H,15*s);ctx.fill();ctx.fillStyle='#ffffff2e';rr(x+7*s,y+3*s,w-14*s,5*s,2.5*s);ctx.fill();
  const im=SavrulHazards.pic(art);if(im){const z=38*s,k2=im.naturalHeight/im.naturalWidth;ctx.drawImage(im,x+6*s,y+H/2-z*Math.min(1,k2)/2,z,z*k2)}
  ctx.textAlign='left';ctx.fillStyle='#ffe9b8';ctx.font=`700 ${fs[0]}px ${F}`;ctx.fillText(a,x+48*s,y+13*s);ctx.fillStyle='#fff';ctx.font=`800 ${fs[1]}px ${F}`;ctx.fillText(b,x+48*s,y+28*s);x+=w+gap});ctx.restore()}
const LAN=['#ff8a3d','#ffc23d','#ff5d6c','#ffd98a'];
function drawEvent(e,front){if(!e)return;const k=e.warning?0:evRamp(e);
 if(e.kind==='balloon'){if(!front)return;const at=e.bx!=null?{x:e.bx,y:e.by}:balloonAt(e);drawBalloon(at.x,at.y);return}
 if(!front&&e.kind==='storm'&&k>0&&FX()){ctx.save();ctx.lineCap='round';
  for(let i=0;i<30;i++){const sp=900+(i%5)*160,x=((i*211+e.dir*game.clock*sp)%(W+400)+W+400)%(W+400)-200,y=(i*97+40)%H,len=70+(i%4)*34,w=3+(i%3)*1.5;
   const path=()=>{ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-e.dir*len*.5,y-7,x-e.dir*len,y+3);if(i%3===0){ctx.moveTo(x,y);ctx.arc(x-e.dir*9,y-9,9,Math.PI/2,e.dir>0?-Math.PI/2:Math.PI*1.5,e.dir<0)}};
   ctx.globalAlpha=.25*k;ctx.strokeStyle='#5a3a2a';ctx.lineWidth=w+2;ctx.save();ctx.translate(0,2);path();ctx.stroke();ctx.restore();
   ctx.globalAlpha=.85*k;ctx.strokeStyle='#fffaf0';ctx.lineWidth=w;path();ctx.stroke()}
  ctx.restore();const c=actions.events[map.bg]?{bg_cairo:'#f3c98a',bg_night:'#e9dcff'}[map.bg]||'#ffe9c4':'#fff';
  ctx.globalAlpha=.8*k;for(let i=0;i<26;i++){const x=((i*173+e.dir*game.clock*700)%W+W)%W,y=((i*67+game.clock*60*(i%3-1))%H+H)%H;materialParticle(i%2?'puff':'leaf',x,y,3+i%4,c,game.clock*3+i)}ctx.globalAlpha=1}
 if(!front&&e.kind==='float'&&k>0){for(let i=0;i<14;i++){const x=(i*97+43)%W,rise=(game.clock*(26+i%4*8)+i*130)%(H+160),y=H+60-rise,sw=RM?0:Math.sin(game.clock*1.4+i)*8;
  ctx.save();ctx.globalAlpha=k*.9;ctx.translate(x+sw,y);const g=ctx.createRadialGradient(0,0,2,0,0,34);g.addColorStop(0,'#ffd27a88');g.addColorStop(1,'#ffd27a00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,34,0,7);ctx.fill();
   workshopArt.clay(ctx,0,0,11,14,LAN[i%4],0,true);ctx.fillStyle='#7a3a1a';ctx.fillRect(-6,-16,12,3);ctx.fillRect(-5,13,10,3);ctx.restore()}}
 if(front&&e.kind==='ice'&&k>0){ctx.save();ctx.globalAlpha=k;ctx.lineCap='round';ctx.lineJoin='round';
  for(const pl of plats){if(pl.ev)continue;const pts=pl.points.map(([x,y])=>[pl.x+x,pl.y+y]);
   const line=(w,c,o)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();pts.forEach(([x,y],j)=>ctx[j?'lineTo':'moveTo'](x,y+o));ctx.stroke()};
   line(10,'#9fdcf2cc',2);line(6,'#e9fbffee',0);
   for(let x=pl.x+22;x<pl.x+pl.w-14;x+=58){const y=terrain.height(pl,x),tw=RM?.6:.5+.5*Math.sin(T*3+x);ctx.globalAlpha=k*tw;star(x,y-2,5,1.6,4,'#fff',0);ctx.globalAlpha=k}}
  ctx.restore()}
 if(!front&&e.kind==='ice'&&k>0&&FX()){ctx.globalAlpha=.8*k;for(let i=0;i<22;i++){const x=((i*151+game.clock*30*(i%2?1:-1))%W+W)%W,y=((i*83+game.clock*70)%H+H)%H;materialParticle('shard',x,y,3+i%3,'#eafcff',T+i)}ctx.globalAlpha=1}}
function drawBalloon(x,y){const t=RM?0:game.clock;ctx.save();ctx.translate(x,y);
 // halatlar, balon, sepet: hepsi hamur
 const R=60,by=-168+Math.sin(t*1.3)*2;
 ctx.strokeStyle='#6b3d1e';ctx.lineWidth=3;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(s*62,-4);ctx.quadraticCurveTo(s*60,by+R*.6,s*R*.55,by+R*.78);ctx.stroke()}
 const cols=['#e63946','#fff1d6','#f3c13a','#fff1d6','#2a9d8f','#fff1d6'];
 ctx.save();ctx.beginPath();ctx.ellipse(0,by,R,R*1.05,0,0,7);ctx.clip();
 for(let i=0;i<6;i++){ctx.fillStyle=cols[i];ctx.beginPath();ctx.ellipse(0,by,R*(1-i/6),R*1.06,0,0,7);ctx.fill()}
 const g=ctx.createRadialGradient(-R*.35,by-R*.4,4,0,by,R*1.1);g.addColorStop(0,'#ffffff70');g.addColorStop(.5,'#ffffff00');g.addColorStop(1,'#2a211855');ctx.fillStyle=g;ctx.fillRect(-R,by-R*1.1,R*2,R*2.2);ctx.restore();
 ctx.fillStyle='#c0392b';ctx.beginPath();ctx.moveTo(-R*.5,by+R*.86);ctx.quadraticCurveTo(0,by+R*1.12,R*.5,by+R*.86);ctx.lineTo(R*.3,by+R*1.02);ctx.lineTo(-R*.3,by+R*1.02);ctx.fill();
 if(t%1.6<.35&&!RM){ctx.fillStyle='#ffb347';ctx.beginPath();ctx.ellipse(0,by+R*1.1,7,12,0,0,7);ctx.fill()}
 workshopArt.clay(ctx,0,26,BAL.w*.47,30,'#b9773a',0,true);
 ctx.fillStyle='#8a5326';for(let r=0;r<3;r++)for(let c=-4;c<=4;c++){ctx.globalAlpha=.55;ctx.beginPath();ctx.ellipse(c*15+(r%2)*7,10+r*15,6,3.4,0,0,7);ctx.fill()}ctx.globalAlpha=1;
 workshopArt.clay(ctx,0,2,BAL.w*.52,8,'#d89a55',0,true);
 ctx.restore()}
/* Kenar tutunma: düşen oyuncu bir platform kenarına yakınsa yapışır.
   Zıpla: yukarı fırla · platforma doğru it: tırman · aşağı / dışarı it: bırak. */
const LEDGE={dx:9,dy:60,hold:[1.6,1,.6],grace:.45};
/* Konumu bir karede değiştiren hareketlerde (kenara tutunma, tırmanma, ağ düzeltmesi) fizik hemen yerine geçer,
   çizim ise eski yerinden akarak yetişir. ox/oy yalnız görüntüdür. */
const GLIDE={rate:12,max:110};
function glide(p,dx,dy){p.ox=clamp((p.ox||0)+dx,-GLIDE.max,GLIDE.max);p.oy=clamp((p.oy||0)+dy,-GLIDE.max,GLIDE.max)}
function glideTick(dt){const k=Math.exp(-dt*GLIDE.rate);for(const p of P||[]){if(!p.ox&&!p.oy)continue;if(p.dead)p.ox=p.oy=0;else{p.ox*=k;p.oy*=k;if(Math.abs(p.ox)+Math.abs(p.oy)<.3)p.ox=p.oy=0}}}
function ledgeEdge(h){const pl=h.pl,x=h.side<0?pl.x:pl.x+pl.w;return{x,y:terrain.height(pl,x)}}
function tryGrab(p,o){
 if(p.dummy||p.vy<=0||p.stun>.15||p.ledgeLock>0||p.grabbed>=LEDGE.hold.length||o.down||p.dash>0||p.guard>0)return;
 for(const pl of plats)for(const side of [-1,1]){
  const e=ledgeEdge({pl,side}),out=(p.x-e.x)*side,dy=p.y-e.y;
  if(out<-8||out>36||dy<10||dy>78||(o.mx||0)*side>.3)continue;
  if(plats.some(q=>q!==pl&&terrain.contains(q,p.x,-4)&&Math.abs(terrain.height(q,p.x)-e.y)<60))continue;
  p.hang={pl,side,t:0,max:LEDGE.hold[p.grabbed]};
  if(!p.grabbed)p.inv=Math.max(p.inv,LEDGE.grace);
  p.grabbed++;p.vx=p.vy=0;p.jumps=maxJumps(p);p.airUsed=false;p.face=-side;p.sq=.18;const gx=p.x,gy=p.y;p.x=e.x+side*LEDGE.dx;p.y=e.y+LEDGE.dy;glide(p,gx-p.x,gy-p.y);
  burst(e.x,e.y,terrain.effect(pl).color,6,120,4);snd(230,130,.08,'sine',.05);EV('g',e.x|0,e.y|0);
  if(p.human&&!p.remote)buzz(10);
  return;
 }
}
function ledgeTick(p,o,dt){
 const h=p.hang;if(!plats.includes(h.pl)||p.dead){p.hang=null;return false}
 const e=ledgeEdge(h),mx=o.mx||0,toward=-h.side;
 p.x=e.x+h.side*LEDGE.dx;p.y=e.y+LEDGE.dy;p.vx=p.vy=0;p.face=toward;p.tilt*=.8;h.t+=dt;
 if(o.jump){
  p.hang=null;p.ledgeLock=.35;glide(p,p.x-e.x-toward*14,0);p.x=e.x+toward*14;p.vy=-840*(1+.04*AB(p,'jump'));p.vx=toward*170;p.sq=.25;p.dj=.25;
  sfx.jump();EV('j',p.x|0,p.y|0);ring(p.x,p.y-20,46,'#ffffffaa',.25,4);return false}
 if(h.t>.12&&mx*toward>.5){
  p.hang=null;p.ledgeLock=.3;{const gx=p.x,gy=p.y;p.x=e.x+toward*24;p.y=terrain.height(h.pl,p.x);glide(p,gx-p.x,gy-p.y)}p.ground=p.lastSurface=h.pl;p.grabbed=0;p.jumps=maxJumps(p);p.sq=-.2;
  surfaceBurst(h.pl,p.x,p.y,300);sfx.jump();EV('J');return false}
 if(o.down||mx*h.side>.5||h.t>=h.max){p.hang=null;p.ledgeLock=.5;p.vy=80;return false}
 return true;
}
function update(dt,elapsed=dt){
 dt*=game.speed;T+=dt;fxTick(dt);
 for(const pl of plats){if(pl.ev)continue;const nx=pl.x0+Math.sin(T*pl.sp)*pl.mx,ny=pl.y0+Math.sin(T*pl.sp)*pl.my;pl.dx=nx-pl.x;pl.dy=ny-pl.y;pl.x=nx;pl.y=ny}
 let playTime=elapsed;
 if(state==='count'){
  const b=Math.ceil(stT);stT-=elapsed;
  if(stT<=1e-9){playTime=Math.max(0,-stT);stT=0;state='play';sfx.go()}
  else if(Math.ceil(stT)!==b)sfx.beep()
 }
 const live=state==='play'||demo;if(live)game.clock+=playTime;
 const weather=environment(),ev=evTick(dt,true);
 for(const p of P){
  if(p.out)continue;
  if(p.dead){
   if(p.human){
    if(p.remote)remoteInput(p);
    else if(inp[p.i])inp[p.i].move=null;
   }
   p.rT-=dt;if(p.rT<=0&&live){
    p.dead=false;
    // Keep the stationary tutorial dummy on the practice deck after an early fall.
    if(tut&&p.dummy){
     const deck=plats[0],side=P[0].x<W/2?1:-1;
     p.x=deck.x+deck.w/2+side*(deck.w/2-80);p.y=deck.y-90;p.face=-side;
    }else if(tut&&P[1]){ // düşen öğrenci üst tahtaya değil, kuklanın karşısına doğar
     const deck=plats[0],side=P[1].x<W/2?1:-1;
     p.x=deck.x+deck.w/2+side*(deck.w/2-200);p.y=deck.y-90;p.face=-side;
    }else{p.x=W/2+rnd(-140,140);p.y=-20}
    p.vx=0;p.vy=0;const hl=helpLv(p);p.inv=1.8+HELP.inv*hl;if(hl){texts.push({x:p.x,y:Math.max(170,p.y-70),txt:'Hamur desteği!',c:'#c98a00',l:1.4});ring(p.x,p.y-24,60,'#f3c13a',.4,6)}p.stun=0;p.ground=null;p.lastSurface=null;p.stepFx=0;p.tilt=0;p.jumps=maxJumps(p);p.trapT=0;p.lastT=0;p.sp=.7}continue}
  const o=!live?{mx:0}:p.remote?remoteInput(p):p.human?humanInput(p.i,p):aiInput(p,dt);
  if(p.ground){p.x+=p.ground.dx;p.y+=p.ground.dy}
  p.sq*=Math.pow(.0004,dt);p.hT-=dt;p.kT-=dt;p.exT-=dt;p.sp-=dt;p.cd-=dt;p.dj-=dt;p.inv-=dt;p.stun-=dt;p.drop-=dt;p.lastT-=dt;p.punch-=dt;p.jb-=dt;p.ledgeLock-=dt;LOOT.tick(p,dt/game.speed);p.cd-=dt*LOOT.fire(p);orbTick(p,dt);p.shieldT=(p.shieldT||0)-dt;p.trapT=(p.trapT||0)-dt;p.coy=p.ground?.1:p.coy-dt;
  actions.advance(p,dt/game.speed);
  if(p.frzT>0){o.mx=0;o.jump=o.down=o.fire=false;o.move=null;p.vx*=Math.pow(.02,dt);p.chg=0}else if(!LOOT.canJump(p))o.jump=false;
  if(p.hang&&ledgeTick(p,o,dt))continue;
  p.chaseT=(p.chaseT||0)-dt;
  if(o.move!=null&&p.chaseT>0&&live){const q=P[p.chaseQ];if(q&&!q.dead&&!q.out&&Math.hypot(q.x-p.x,q.y-p.y)<CHASE.range&&p.stun<=0&&!p.hang&&(o.move===(Math.sign(q.x-p.x)||p.face)||p.recovery>0)){chaseDash(p,q);o.move=null}}
  if(o.move!=null&&actions.activate(p,o.move)){if(p.guard>0)p.chg=0;if(p.guard>0){p.guards=(p.guards|0)+1;p.guardT0=T}p.slam=0;p.ff=false;
   ring(p.x,p.y-24,48,'#92edff',.23,5);
   if(p.human&&!p.remote){buzz(12);snd(360,690,.11,'sine',.06)}
   if(tut&&p.human&&((tut.step===3&&p.guard)||(tut.step===4&&p.dash)))tutNext();
  }
  if(actions.protectedNow(p)){o.jump=o.down=o.fire=false}
  if(p.slam>0)o.jump=false;
  if(p.dash>0){p.vx=actions.dashSpeed*p.dashDir/game.speed;p.face=p.dashDir}
  else if(p.guard>0){p.vx=0}
  else if(p.stun>0){p.vx*=Math.pow(.5,dt);p.vx+=(o.mx||0)*STEER*dt}
  else{const tg=(o.mx||0)*340*(1+.06*AB(p,'speed'))*stSpd(p)*LOOT.speed(p)*(p.chg>0?CHG.slow:1),a=p.ground?3200-2640*evOf(ev,'ice'):1700;p.vx+=clamp(tg-p.vx,-a*dt,a*dt);if(p.human&&o.mx)p.face=Math.sign(o.mx)}
  if(tut&&p.human&&tut.step===0&&p.ground){tut.moved+=Math.abs(p.vx)*dt;if(tut.moved>TUT[0].distance)tutNext()}
  if(o.jump&&p.stun<.2){p.jb=.13;if(!p.ground&&p.coy<=0&&p.jumps>0){p.jumps--;p.jb=0;p.vy=-700*(1+.04*AB(p,'jump'))*stJmp(p)*LOOT.jump(p);p.dj=.3;p.sq=.22;EV('j',p.x|0,p.y|0);if(p.human&&!p.remote&&!tut&&!demo&&game.kind!=='train')daily('dj',1);ring(p.x,p.y,46,'#ffffffaa',.25,4);sfx.jump();surfaceBurst(p.lastSurface,p.x,p.y,440);if(tut&&p.human&&tut.step===2)tutNext()}}
  if(p.jb>0&&(p.ground||p.coy>0)&&p.stun<.2){p.jb=0;p.coy=0;p.vy=-800*(1+.04*AB(p,'jump'))*stJmp(p)*LOOT.jump(p);p.ground=null;p.sq=.25;sfx.jump();EV('J');surfaceBurst(p.lastSurface,p.x,p.y,360);if(tut&&p.human&&tut.step===1)tutNext()}
  if(!o.down)p.downLock=false;
  if(o.down&&p.ground&&!p.downLock){p.drop=.25;p.dropPl=p.ground;p.ground=null}
  if(live&&Number.isFinite(p.weaponTime)&&(p.weaponTime-=dt/game.speed)<=0)equip(p,'pistol');
  if(p.emptyT>0&&(p.emptyT-=dt/game.speed)<=0&&p.ammo===0)equip(p,'pistol');
  p.fh=o.fire?(p.fh||0)+dt:0;
  if(p.chg>0&&(p.stun>0||p.dead||p.hang||actions.protectedNow(p)||p.wp!=='pistol'||!live||p.slam>0))p.chg=0;
  // Tabanca: kısa basış bırakınca ateş eder, basılı tutmak hamur yumruğunu şişirir.
  else if(o.fire&&(p.chg>0||p.wp==='pistol'&&!p.item&&live&&p.cd<=0&&!(p.slam>0)&&!p.hang&&!(o.down&&!p.ground)&&!throwTarget(p))){if(p.fh>=0){p.chg=(p.chg||0)+dt;if(p.chg>=CHG.max)releaseCharge(p)}o.fire=false}
  else if(p.chg>0&&!o.fire){if(p.chg<CHG.min){p.chg=0;o.fire=true}else releaseCharge(p)}
  if(o.fire&&p.cd<=0&&!(p.slam>0)){if(o.down&&!p.ground&&!p.hang&&p.coy<=0&&p.stun<=0&&live)startSlam(p);else{const q=throwTarget(p);if(q)throwFoe(p,q);else if(p.item&&(p.human||LOOT.wise(p.item,p,foesOf(p))))useItem(p);else if(p.ammo===0&&p.wp!=='pistol')tossWeapon(p);else shoot(p)}}
  if(tut&&p.human&&tut.step===5&&tut.shots>=TUT[5].shots)tutNext();
  if(p.chase>0){p.chase-=dt;p.vx=p.cvx;p.vy=p.cvy;if(p.chase<=0){p.vx*=.4;p.vy*=.35}}
  p.vy=Math.min(p.vy+G*(1-.45*evOf(ev,'float'))*(p.floatT>0&&p.vy>-200?.35:1)*dt,p.floatT>0?170:1500);
  if(p.slam>0){p.slam-=dt;if(p.stun>0||p.hang||p.dead)p.slam=0;else if(p.slamW>0){p.slamW-=dt;p.vx=0;p.vy=0}else{p.vx=clamp(p.vx+(o.mx||0)*900*dt,-170,170);p.vy=SLAM.vy}}
  else if(o.down&&!p.ground&&!p.hang&&p.stun<=0&&p.vy>FF.min&&live){if(!p.ff){p.ff=true;p.ffs=(p.ffs|0)+1;p.sq=.18;if(FX())ring(p.x,p.y-24,30,'#ffffff88',.18,3)}p.vy=Math.max(p.vy,FF.v)}
  const px=p.x,py=p.y,wasG=p.ground,lv=p.vy;
  actions.drift(p,weather,dt);evPush(p,ev,dt);
  if(live&&!demo&&!tut)fanDrift(p,dt);
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.ground=null;slamTick(p);if(p.sw&&(p.sw.t-=dt)<=0)resolveSwing(p);
  if(p.vy>=0){
   const floor=wasG&&terrain.contains(wasG,p.x,8)?wasG:terrain.landing(floorsFor(p),px,py,p.x,p.y,8);
   if(floor){
    p.y=terrain.height(floor,p.x);p.vy=0;p.ground=floor;p.lastSurface=floor;p.jumps=maxJumps(p);p.grabbed=0;if(!wasG&&o.down&&(p.ff||p.slam>0))p.downLock=true;p.ff=false;
    if(p.slam>0&&!(p.slamW>0))slamLand(p,floor);
    if(!wasG&&lv>300){
     p.sq=-Math.min(.32,lv/2800);
     surfaceBurst(floor,p.x,p.y,lv);platPress(floor,lv);
     if(lv>1000)ring(p.x,p.y,65,terrain.effect(floor).color,.25,4);
    }
   }
  }
  if(!p.ground&&live)tryGrab(p,o);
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
  if(live&&(p.y>=scenes.edge||p.x<-260||p.x>W+260||p.y<-900)&&!rescue(p))ko(p);
 }
 if(live&&!demo&&!tut){trapTick();hazTick(dt);portalTick(dt)}
 for(const b of bullets){
  const travel=Math.min(dt,Math.max(0,b.l)),{dx,dy}=b.it==='buddy'?buddyStep(b,travel):b.it==='kruvasan'?croissantStep(b,travel):b.toss||b.it?tossStep(b,travel):SavrulToys.step(b,travel);
  let stop=Infinity,target=null,platformHit=false;
  b.l-=dt;
  if(b.t==='gum'&&dy>0){
   const ground=terrain.landing(plats,b.x,b.y+7,b.x+dx,b.y+dy+7);
   if(ground){
    const start=terrain.height(ground,b.x)-ground.dy-b.y-7,end=terrain.height(ground,b.x+dx)-b.y-dy-7;
    stop=clamp(start/(start-end||1),0,1);
    platformHit=ground;
   }
  }
  if(b.rocket||b.toss||b.it&&b.it!=='buddy'&&b.it!=='kruvasan')for(const pl of plats){
   const t=terrain.projectileEntry(pl,b.x,b.y,dx,dy);
   if(t<stop){stop=t;platformHit=true}
  }
  for(const q of P){
   if(q.dead||q.dash>0||q.i===b.o||b.skip?.includes(q.i)||mates(q,P[b.o]))continue;
   const t=segmentEntry(b.x,b.y,dx,dy,q.x-20,q.y-48,q.x+20,q.y+2);
   if(t<stop){stop=t;target=q;platformHit=false}
  }
  b.x+=dx*Math.min(1,stop);b.y+=dy*Math.min(1,stop);
  if(platformHit&&b.t==='gum'&&!b.toss&&!b.it&&SavrulToys.bounce(b,terrain.height(platformHit,b.x))){
   ring(b.x,b.y+6,21,'#ff9acf',.2,4);continue;
  }
  if(b.it&&itemHit(b,target,platformHit))continue;
  if(target||platformHit||b.l<=0){
   const color=b.toss?null:WP[b.t].color;
   if(b.toss&&!target&&platformHit){burst(b.x,b.y,'#c07a3b',8,180,4);snd(260,120,.1,'triangle',.06)}
   if(b.t==='rose'){flowerBurst(b.x,b.y);EV('bloom',b.x|0,b.y|0)}
   else if(color&&FX())burst(b.x,b.y,color,6,125,5);
   b.dead=true;
   if(b.rocket)explode(b.x,b.y,b.o,b.damageScale,b.rad);
   else if(target&&(target.inv>0||actions.protectedNow(target))){burst(b.x,b.y,'#fff',4,120,3);if(actions.protectedNow(target))perfectGuard(target,b.o)}
   else if(target&&b.toss){hit(target,Math.sign(b.vx),-.35,b.kn,b.dm,b.o,b.t);target.stun=Math.max(target.stun,TOSS.stun);burst(b.x,b.y,'#c07a3b',10,220,5);ring(b.x,b.y,40,'#fff',.2,5)}
   else if(target&&WP[b.t].pull){hit(target,-Math.sign(b.vx),-WP[b.t].pull,b.kn,b.dm,b.o,b.t);lvHit(b.x,b.y,-Math.sign(b.vx),b.lv||0);ring(b.x,b.y,34,'#f58ab8',.22,5)}
   else if(target){hit(target,Math.sign(b.vx),-.3,b.kn,b.dm,b.o,b.t);lvHit(b.x,b.y,Math.sign(b.vx),b.lv||0)}
  }else if(b.rocket&&(!cfg.saver||Math.random()<.3)){
   parts.push({x:b.x-Math.sign(b.vx)*14,y:b.y,vx:-b.vx*.1,vy:rnd(-30,30),l:.3,c:Math.random()<.5?'#f3c13a':'#ff8a5b',r:5});
  }
 }
 bullets=bullets.filter(b=>!b.dead&&b.x>-200&&b.x<W+200);
 if(live&&!game.noCrate){crateT-=dt;if(crateT<=0&&crates.length<2){crateT=rnd(6,9);const pl=plats[Math.random()*plats.length|0];
  const lag=P.filter(p=>!p.dead&&helpLv(p)>0).sort((a,b)=>helpLv(b)-helpLv(a))[0];
  const cx=lag&&Math.random()<HELP.crate?props.supportX(lag,plats,traps,terrain,rnd(-100,100)):null;
  crates.push({x:cx??pl.x+rnd(30,pl.w-30),support:cx!=null,y:-40,vy:0,ground:null,w:crateKind(cx!=null),t:0})}}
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
    if(c.w==='bomb'&&c.fuse==null)c.fuse=ITEM.bomb.fuse;
   }
  }
  if(c.fuse!=null&&!c.dead&&(c.fuse-=dt)<=0){c.dead=true;explode(c.x,c.y-18,-1,1,ITEM.bomb.r);continue}
  for(const p of P)if(!c.dead&&!p.dead&&!p.out&&Math.abs(p.x-c.x)<34&&Math.abs(p.y-24-(c.y-18))<46){
   if(c.w==='bomb'){if(c.fuse==null||c.fuse>ITEM.bomb.touch){c.fuse=ITEM.bomb.touch;snd(900,1400,.08,'square',.05)}continue}
   c.dead=true;setEx(p,'sirit',1.3);p.crates=(p.crates|0)+1;if(c.w==='bubble')p.shieldT=ITEM.bubble.secs;else if(c.w==='buddy')spawnBuddy(p);else if(ITEM[c.w]?.type==='buff')takeBuff(p,c.w);else if(ITEM[c.w]?.uses){p.item=c.w;p.itemN=ITEM[c.w].uses}else equip(p,c.w);fxPick(p.x,p.y,c.x,c.y,c.w,p.human&&!p.remote);if(p.human&&!p.remote)daily('crate',1);EV('p',p.i,p.x|0,p.y|0,c.x|0,c.y|0,c.w)}}
 crates=crates.filter(c=>!c.dead&&c.y<scenes.edge&&c.t<16);
 if((live||state==='ending')&&recOn()){recAcc+=dt;if(recAcc>=1/REC.hz){recAcc%=1/REC.hz;const f=snapshot();f.H=hitLog;hitLog=[];rec.push(f);if(rec.length>REC.hz*REC.keep)rec.shift()}
  if(bestPend&&T>=bestPend.t1)cutBest()}
 if(tut){if(tut.done>0){tut.done-=dt;if(tut.done<=0)matchEnd()}return}
 if(live&&!demo){const alive=P.filter(p=>!p.out),lost=game.kind==='online'?alive.length>0&&alive.every(p=>p.bot):!two()&&P[0].out;modeTick(dt);
  const goal=rule()==='hill'?HILL.goal:rule()==='coin'?COINS.goal:0;
  if(goal&&P.some(p=>p.score>=goal)){state='ending';stT=1.4}
  else if(rule()==='team'?new Set(alive.map(teamOf)).size<=1:!goal&&(alive.length<=1||lost)){state='ending';stT=1.4}
  else if(game.time&&!game.sd&&game.clock>=game.time){if(!startSudden()){game.timeout=true;state='ending';stT=1}}
  else if(game.sd&&game.clock>=game.time+SD.max){game.timeout=true;state='ending';stT=1}}
 if(state==='ending'){
  stT-=elapsed;
  if(stT<=0){if(bestPend)cutBest();if(best&&best.bi>=0)playClip(best,matchEnd);else matchEnd()}
 }
}
function updateCam(dt){let tx=W/2,ty=H/2,tz=1,nearGate=T-portalFx.at<.8;
 if(state==='replay')return;
 if(falls.length&&cfg.zoom&&!RM){
  tx=falls[0].x;ty=H/2;tz=1;
 }
 else if(cfg.zoom&&state!=='layout'){const L=P.filter(p=>!p.dead);if(L.length){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const p of L){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y-60);y1=Math.max(y1,p.y)}
  // Boşluktaki oyuncunun yanındaki kaçış portalı kadraja girer.
  if(state==='play')for(const p of L)if(p.human&&!p.remote&&!p.ground&&!support(p.x,p.y))for(const [a,b] of portalPairs()){const g=p.x<W/2?a:b;if(Math.abs(g.x-p.x)<360){nearGate=true;x0=Math.min(x0,g.x);x1=Math.max(x1,g.x);y1=Math.max(y1,g.y)}}
  const bw=Math.max(x1-x0+380,600),bh=Math.max(y1-y0+320,340);tz=clamp(Math.min(W/bw,H/bh),1,1.65);tx=(x0+x1)/2;ty=(y0+y1)/2-20}}
 const vw=cw/(as0*tz),vh=ch/(as0*tz);
 tx=vw>=W+120?W/2:clamp(tx,-60+vw/2,W+60-vw/2);ty=vh>=H+80?H/2:clamp(ty,-40+vh/2,H+40-vh/2);
 const trackingFall=state==='play'&&P.some(p=>!p.dead&&p.y>H*.78&&p.vy>0);
 if(trackingFall||falls.length&&state!=='replay')ty=Math.max(ty,scenes.edge+52-ch/(as0*cam.z*2));
 const k=Math.min(1,dt*(state==='replay'?6:trackingFall||falls.length||nearGate?7:2.5));cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;cam.z+=(tz-cam.z)*k;applyCam()}

/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function star(x,y,R1,R2,n,c,rot){ctx.fillStyle=c;ctx.beginPath();for(let k=0;k<n*2;k++){const a=rot+k*Math.PI/n,r=k%2?R2:R1;ctx[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.closePath();ctx.fill()}
function rays(x,y,R,n,rot,c){ctx.fillStyle=c;ctx.beginPath();for(let k=0;k<n;k++){const a=rot+k*6.2832/n,b=a+3.1416/n;ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R);ctx.lineTo(x+Math.cos(b)*R,y+Math.sin(b)*R);ctx.closePath()}ctx.fill()}
const NS={stars:null},IS={balls:[],fx:[],cool:.9,rec:0,lt:0,blue:{st:'sit',x:0,y:0,vx:0,vy:0,rot:0,sq:0}};
function daySky(t){if(ok('bg_meadow')){const im=IMG.bg_meadow,k=Math.max(cw/im.naturalWidth,ch/im.naturalHeight)*(1.04+(RM?0:.02*Math.sin(t*.4))),iw=im.naturalWidth*k,ih=im.naturalHeight*k;ctx.drawImage(im,(cw-iw)/2,(ch-ih)/2,iw,ih)}
 else{const g=ctx.createLinearGradient(0,0,0,ch);g.addColorStop(0,'#26a6ce');g.addColorStop(1,'#8cd6e4');ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch)}}
function cloudPlat(x,y,w){if(ok('terrain_cloud'))ctx.drawImage(IMG.terrain_cloud,x-w/2,y-2,w,w*.15)}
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
 if(ok(map.bg)){const im=IMG[map.bg],k=Math.max(cw/im.naturalWidth,ch/im.naturalHeight)*(1+(cam.z-1)*.15),iw=im.naturalWidth*k,ih=im.naturalHeight*k,
   px=(cam.x-W/2)*as*.08,py=(cam.y-H/2)*as*.08;ctx.drawImage(lookOn()&&map.bg==='bg_meadow'&&FX()?LOOK.backdrop(im):im,(cw-iw)/2-px,(ch-ih)/2-py,iw,ih)}
 else{ctx.fillStyle='#5db8f5';ctx.fillRect(0,0,cw,ch)}
 if(lookOn()&&map.bg==='bg_meadow'&&FX()&&QL<2)LOOK.sky(ctx,cw,ch,T);
 if(state!=='intro'&&map.pl!=='clay'){ctx.fillStyle=BGT[map.pl];ctx.fillRect(0,0,cw,ch)}
 // Alt karartma ekranın %72'sinden başlar; üstü tamamen saydam olduğu için boyanmaz.
 const top=Math.floor(ch*.72),v=ctx.createLinearGradient(0,ch*.72,0,ch);const vc=map.pl==='clay'?'#1d3a2a':'#1a1028';v.addColorStop(0,vc+'00');v.addColorStop(1,vc+(map.pl==='clay'?'55':'b3'));ctx.fillStyle=v;ctx.fillRect(0,top,cw,ch-top)}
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
// Hamur şeritler ekran çözünürlüğünde bir kez pişirilir; güç tasarrufunda yarı boy yeter.
const clayRes=()=>dpr>1.4&&!cfg.saver&&QL<2?2:1,sceneImg=n=>ok(n)?IMG[n]:null;
function drawPlat(pl,g=ctx){terrain.draw(g,pl,IMG['terrain_'+terrain.textureName(pl)],clayRes())}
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
/* ---------- yüz ifadeleri ---------- */
const EXN=['normal','kahkaha','kizgin','sirit','gul','havali','korku'],EXP={normal:0,havali:1,gul:2,sirit:3,kahkaha:4,kizgin:5,korku:6};
function setEx(p,id,d){if(!p||demo&&Math.random()<.5)return;if(p.exT>0&&EXP[p.ex]>EXP[id])return;p.ex=id;p.exT=d}
function exprOf(p){
 if(p.exS!=null&&game.kind==='online'&&ON&&ON.role!=='host')return EXN[p.exS]||'normal';
 const sp=Math.hypot(p.vx||0,p.vy||0);
 if(p.falling||(p.stun>0&&sp>650)||(!p.ground&&p.vy>200&&p.y>H-150))return'korku';
 if(p.exT>0)return p.ex;if((p.streak||0)>=2)return'havali';return'normal'}
/* sprite karelerinde göz merkezleri (hücre pikseli); 5. kare baş dönmesi, ifadesiz */
const EYEP=[[90,78],[91,76],[90,74],[90,57],[88,56],null,[83,63]];let SKIN=null;
function skinOf(row){if(!SKIN){SKIN=[];try{const c=document.createElement('canvas');c.width=CCW;c.height=IMG.chars.naturalHeight;const g=c.getContext('2d');g.drawImage(IMG.chars,0,0,CCW,c.height,0,0,CCW,c.height);
  for(let r=0;r*CCH<c.height;r++){const d=g.getImageData(56,r*CCH+67,3,3).data;SKIN[r]='#'+[d[16],d[17],d[18]].map(n=>n.toString(16).padStart(2,'0')).join('')}}catch(e){}}
 return SKIN[row]||PC[row]||'#e63946'}
function spriteFace(ctx,ex,fr,row,over){const e=EYEP[fr];if(ex==='normal'||!e)return;
 /* over=0: ten rengi yamalar (silahın altında kalır), over=1: çizgiler, gözlük, ağız (silahın üstünde) */
 const [x,y]=e,L=x-11.5,Rx=x+11.5,skin=skinOf(row),ink='#2a2118',brow='#3a2418',mx=x-8,mouthY=y+23,noMouth=fr===6;
 ctx.save();ctx.translate(-CCW/2,-CCH);ctx.lineCap='round';ctx.lineJoin='round';
 const pl=pts=>{ctx.beginPath();pts.forEach(([a,b],k)=>ctx[k?'lineTo':'moveTo'](a,b))};
 const eyeClip=(cx,fn)=>{ctx.save();ctx.beginPath();ctx.ellipse(cx,y,11.5,13,0,0,7);ctx.clip();ctx.fillStyle=skin;fn();ctx.restore()};
 if(!over){
  if(ex==='kizgin'){eyeClip(L,()=>{pl([[L-12,y-17],[L+12,y-17],[L+12,y-2],[L-12,y-9]]);ctx.closePath();ctx.fill()});eyeClip(Rx,()=>{pl([[Rx-12,y-17],[Rx+12,y-17],[Rx+12,y-9],[Rx-12,y-2]]);ctx.closePath();ctx.fill()})}
  else if(ex==='sirit')for(const cx of [L,Rx])eyeClip(cx,()=>ctx.fillRect(cx-12,y-16,24,11));
  else if(ex==='kahkaha')for(const cx of [L,Rx])eyeClip(cx,()=>ctx.fillRect(cx-13,y-14,26,28));
  else if(ex==='gul'){ctx.globalAlpha=.45;ctx.fillStyle='#f2788c';ctx.beginPath();ctx.ellipse(L-8,y+15,7,3.6,0,0,7);ctx.fill();ctx.globalAlpha=1}
  ctx.restore();return}
 if(ex==='kizgin'){ctx.strokeStyle=brow;ctx.lineWidth=5;pl([[L-12,y-9],[L+11,y-2]]);ctx.stroke();pl([[Rx-11,y-2],[Rx+12,y-9]]);ctx.stroke();
  if(!noMouth){ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(mx-7,mouthY+3);ctx.quadraticCurveTo(mx,mouthY-4,mx+7,mouthY+3);ctx.stroke()}}
 else if(ex==='kahkaha'){ctx.strokeStyle=ink;ctx.lineWidth=4.5;for(const cx of [L,Rx]){pl([[cx-8,y+4],[cx,y-5],[cx+8,y+4]]);ctx.stroke()}
  ctx.fillStyle='#7fd0ff';ctx.beginPath();ctx.ellipse(L-13,y+9,3,4.5,0,0,7);ctx.fill();
  if(!noMouth){const o=RM?0:Math.abs(Math.sin(T*18))*2;ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(mx-9,mouthY-3);ctx.quadraticCurveTo(mx,mouthY-5,mx+9,mouthY-3);ctx.quadraticCurveTo(mx+8,mouthY+8+o,mx,mouthY+9+o);ctx.quadraticCurveTo(mx-8,mouthY+8+o,mx-9,mouthY-3);ctx.fill();
   ctx.fillStyle='#e8687a';ctx.beginPath();ctx.ellipse(mx,mouthY+5+o*.6,4.5,2.8,0,0,7);ctx.fill()}}
 else if(ex==='sirit'){ctx.strokeStyle=brow;ctx.lineWidth=3.5;pl([[L-11,y-5],[Rx+11,y-6]]);ctx.stroke();
  if(!noMouth){ctx.save();ctx.translate(mx,mouthY);ctx.rotate(-.15);ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(0,0,10,5.5,0,0,7);ctx.fill();ctx.fillStyle='#fff2d2';ctx.beginPath();ctx.ellipse(0,-1.8,8,2.4,0,0,7);ctx.fill();ctx.restore()}}
 else if(ex==='gul'){if(!noMouth){ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(mx-8,mouthY-3);ctx.quadraticCurveTo(mx,mouthY+7,mx+8,mouthY-3);ctx.stroke()}}
 else if(ex==='havali'){ctx.fillStyle='#231a2c';for(const cx of [L,Rx]){ctx.beginPath();ctx.ellipse(cx,y+1,13,10.5,0,0,7);ctx.fill()}
  ctx.strokeStyle='#231a2c';ctx.lineWidth=4;pl([[L-13,y-7],[Rx+13,y-7]]);ctx.stroke();pl([[L-13,y-6],[L-22,y-3]]);ctx.stroke();
  ctx.fillStyle='#ffffff70';for(const cx of [L,Rx]){ctx.beginPath();ctx.ellipse(cx-4,y-3,4,2,-.4,0,7);ctx.fill()}
  if(!noMouth){ctx.strokeStyle=ink;ctx.lineWidth=3.6;ctx.beginPath();ctx.moveTo(mx-7,mouthY);ctx.quadraticCurveTo(mx+2,mouthY+3,mx+8,mouthY-4);ctx.stroke()}}
 else if(ex==='korku'){ctx.strokeStyle=brow;ctx.lineWidth=3.5;pl([[L-11,y-13],[L+8,y-19]]);ctx.stroke();pl([[Rx-8,y-19],[Rx+11,y-13]]);ctx.stroke();
  ctx.fillStyle='#7fd0ff';ctx.beginPath();ctx.moveTo(x-34,y-26);ctx.quadraticCurveTo(x-28,y-16,x-34,y-12);ctx.quadraticCurveTo(x-40,y-16,x-34,y-26);ctx.fill();
  if(!noMouth){ctx.strokeStyle=ink;ctx.lineWidth=3;pl([0,1,2,3,4,5,6].map(q=>[mx+(q-3)*2.6,mouthY+(q%2?-2:2)]));ctx.stroke()}}
 ctx.restore()}
function paintClayStock(g,row,fr,hz,scale=1,ex='normal',opts={}){
 const setup=clayFX.stock(row);
 const im=hz&&ok('hat_'+hz.n)?IMG['hat_'+hz.n]:null;
 const width=im?hz.w/CS:0,height=im?width*im.naturalHeight/im.naturalWidth:0;
 const bob=RM?0:Math.sin((opts.time??T)*9)*1.5;
 const x=-width/2+2+bob,y=-(fr===5?75:fr===3||fr===6?112:fr===4?107:101)+(im?hz.sink/CS:0)-height+bob;
 const wrap=im&&hz.n==='headphones';
 // Şapka, yürürken yaylanan ve yatan gövdeyle birlikte hareket eder.
 const step=im&&!RM&&!opts.win&&(fr===1||fr===2||fr===0&&Math.abs(opts.vx||0)>30)?workshopArt.stride(setup.motion,opts.time??T,opts.fx===false):null;
 const hat=part=>{g.save();if(step){g.translate(0,-step.lift*1.11);g.rotate(step.tilt);g.scale(1/step.sy,step.sy)}
  g.drawImage(im,0,0,im.naturalWidth*part,im.naturalHeight,x,y,width*part,height);g.restore()};
 g.save();g.scale(scale,scale);

 if(wrap)hat(1);
 workshopArt.paint(g,setup,0,0,111,{frame:fr,expr:ex,time:T,...opts});
 if(im)hat(wrap ? .5 : 1);
 g.restore();
}
// Use sprite-cell coordinates everywhere so hats and expressions stay in
// register in the game, on the podium and in smaller lobby portraits.
function paintStock(g,row,fr,hz,scale=1,ex='normal',opts){
 if(clayFX?.images[clayFX.stock(row).body]?.naturalWidth)
  return paintClayStock(g,row,fr,hz,scale,ex,opts);
 const im=hz&&ok('hat_'+hz.n)?IMG['hat_'+hz.n]:null;
 const width=im?hz.w/CS:0,height=im?width*im.naturalHeight/im.naturalWidth:0;
 const x=HEAD[fr][1]-width/2,y=HEAD[fr][0]-CCH+(im?hz.sink/CS:0)-height;
 const wrap=im&&hz.n==='headphones';
 g.save();g.scale(scale,scale);
 // Only the near earcup should cover the head. The other is behind it.
 if(wrap)g.drawImage(im,x,y,width,height);
 g.drawImage(IMG.chars,fr*CCW,row*CCH,CCW,CCH,-CCW/2,-CCH,CCW,CCH);
 if(ex!=='normal'){spriteFace(g,ex,fr,row,0);spriteFace(g,ex,fr,row,1)}
 if(im){
  const visible=wrap ? .5 : 1;
  g.drawImage(im,0,0,im.naturalWidth*visible,im.naturalHeight,x,y,width*visible,height);
 }
 g.restore();
}
// Called inside drawPlayer's local space: +x faces the platform, y=0 is the feet.
function drawHands(p){const c=p.appearance?workshop.pickColor?.(p.appearance.body)||PC[p.i]:PC[p.i];
 for(const k of [0,1])workshopArt.clay(ctx,LEDGE.dx+21+k*11,-LEDGE.dy-2,7.5,6,c,.3);}
// Bomba sandığının üstündeki ışık: fitil kısaldıkça hızlanır.
function drawBombMark(c,tt){const f=c.fuse==null?ITEM.bomb.fuse:Math.max(0,c.fuse),on=c.fuse==null?Math.sin(tt*5)>0:Math.sin(tt*(10+30*(1-f/ITEM.bomb.fuse)))>0;
 ctx.fillStyle='#2f2a33';ctx.fillRect(-21,-38,42,8);
 ctx.fillStyle=on?'#ff3b30':'#8a1c16';ctx.beginPath();ctx.arc(0,-46,8,0,7);ctx.fill();ctx.strokeStyle='#2a2118';ctx.lineWidth=2.5;ctx.stroke();
 if(on){ctx.globalAlpha=.35;ctx.fillStyle='#ff3b30';ctx.beginPath();ctx.arc(0,-46,15,0,7);ctx.fill();ctx.globalAlpha=1}
 if(c.fuse!=null){ctx.fillStyle='#fff';ctx.strokeStyle='#2a2118';ctx.lineWidth=4;ctx.font='800 18px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const n=String(Math.ceil(f));ctx.strokeText(n,0,-66);ctx.fillText(n,0,-66)}}
function drawPersTag(p,a){const pe=PERS[p.ai.pers],y=p.y-104,t=pe.n;ctx.save();ctx.globalAlpha=a;ctx.font='800 14px "Baloo 2",system-ui,sans-serif';
 const w=ctx.measureText(t).width+20;ctx.fillStyle=shade(pe.c,-.3);rr(p.x-w/2,y-10,w,24,12);ctx.fill();ctx.fillStyle=pe.c;rr(p.x-w/2,y-12,w,24,12);ctx.fill();
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,p.x,y+1);ctx.restore()}
function drawThrowHint(q){const y=q.y-112+(RM?0:Math.sin(T*9)*3),t='Fırlat!';ctx.save();ctx.font='800 15px "Baloo 2",system-ui,sans-serif';
 const w=ctx.measureText(t).width+22;ctx.fillStyle='#f3c13a';rr(q.x-w/2,y-13,w,26,12);ctx.fill();ctx.strokeStyle=BRN;ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle=BRN;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,q.x,y+1);ctx.restore()}
// Özel sandık: mor kutunun yuvasında haritanın eşyası durur.
function drawOwnCrate(c,tt){const box=SavrulHazards.pic('ozel_sandik'),im=SavrulHazards.pic(c.w);
 if(box)ctx.drawImage(box,-29,-50,58,58*box.naturalHeight/box.naturalWidth);else workshopArt.clay(ctx,0,-20,24,22,'#7b3fc9');
 if(im){const z=c.ground?24+(RM?0:Math.sin(tt*5)*2):22,y=c.ground?-62-(RM?0:Math.sin(tt*2.6)*4):-18;if(c.ground){ctx.fillStyle='#fff6e2e0';ctx.beginPath();ctx.arc(0,y,17,0,7);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=LOOT.ITEM[c.w].c;ctx.stroke()}ctx.drawImage(im,-z/2,y-z/2*im.naturalHeight/im.naturalWidth,z,z*im.naturalHeight/im.naturalWidth)}}
function drawBolts(){for(const b of bolts){ctx.save();ctx.lineJoin=ctx.lineCap='round';ctx.globalAlpha=clamp(b.l*6,0,1);for(const [w,c] of [[13,'#ff4fa3'],[8,'#35d8f5'],[3.5,'#ffffff']]){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();b.pts.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));ctx.stroke()}ctx.restore()}}
// Özel sandıkların oyuncu üstündeki görünümü: buz, lokum, kum saati, böcekler, balon ve kalan süre rozeti.
function drawBuffs(p){if(p.dead||p.out||p.falling)return;if(p.lt!==undefined)LOOT.unpack(p,p.lt);const clay=workshopArt.clay,img=(k,x,y,z)=>{const im=SavrulHazards.pic(k);if(im)ctx.drawImage(im,x-z/2,y-z/2*im.naturalHeight/im.naturalWidth,z,z*im.naturalHeight/im.naturalWidth);else clay(ctx,x,y,z*.4,z*.4,LOOT.ITEM[k]?.c||'#fff')};
 if(p.frzT>0){ctx.save();ctx.translate(p.x,p.y-27);if(p.frzT<.35&&!RM)ctx.rotate(Math.sin(T*50)*.05);ctx.globalAlpha=.62;ctx.fillStyle='#a9e4fb';rr(-29,-33,58,62,13);ctx.fill();ctx.globalAlpha=1;ctx.lineWidth=4;ctx.strokeStyle='#e9fbff';ctx.stroke();ctx.lineWidth=5;ctx.lineCap='round';ctx.strokeStyle='#ffffffd0';ctx.beginPath();ctx.moveTo(-18,-18);ctx.lineTo(-18,2);ctx.moveTo(-8,-22);ctx.lineTo(-4,-22);ctx.stroke();ctx.restore()}
 if(p.stickT>0){for(const [x,r] of [[-15,9],[14,10],[0,12]])clay(ctx,p.x+x,p.y-2+(RM?0:Math.sin(T*7+x)*1),r,r*.62,LOOT.ITEM.lokum.c)}
 if(p.slowT>0){const y=p.y-(game.kind==='online'?122:82);img('kum_saati',p.x,y,24)}
 if(p.floatT>0){const y=p.y-108+(RM?0:Math.sin(T*4)*3);ctx.strokeStyle='#8a5a34';ctx.lineWidth=3;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(p.x+s*12,p.y-46);ctx.lineTo(p.x+s*7,y+24);ctx.stroke()}img('cep_balonu',p.x,y,74)}
 if(!(p.bufT>0)||!p.buf)return;const I=LOOT.ITEM[p.buf];
 if(p.bufT<2&&Math.floor(p.bufT*6)%2)return;
 if(p.buf==='ates_bocegi')for(let i=0;i<I.orbs;i++){const a=(RM?0:T*3.4)+i*Math.PI*2/I.orbs,x=p.x+Math.cos(a)*I.r,y=p.y-26+Math.sin(a)*I.r*.62;ctx.globalAlpha=.35;ctx.fillStyle='#fff4a0';ctx.beginPath();ctx.arc(x,y,17,0,7);ctx.fill();ctx.globalAlpha=1;ctx.save();ctx.translate(x,y);if(Math.sin(a)>0)ctx.scale(-1,1);img('ates_bocegi',0,0,26);ctx.restore()}
 if(p.buf==='cep_balonu'){const x=p.x-p.face*20,y=p.y-76+(RM?0:Math.sin(T*3+p.i)*3);ctx.strokeStyle='#8a5a34';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-p.face*10,p.y-34);ctx.quadraticCurveTo(x+4,y+30,x,y+14);ctx.stroke();img('cep_balonu',x,y,32)}
 else if(p.buf==='pabuc'&&FX()&&!p.ground&&Math.random()<.35)parts.push({x:p.x+rnd(-10,10),y:p.y,vx:rnd(-20,20),vy:30,l:.35,c:'#dfeaff',r:4});
 else if(p.buf==='samba'&&FX()&&Math.abs(p.vx)>200&&Math.random()<.3)parts.push({x:p.x-p.face*14,y:p.y-rnd(8,40),vx:-p.vx*.15,vy:-20,l:.35,c:Math.random()<.5?'#ff5a4d':'#ffc22e',r:4});
 if(I.secs>0&&I.secs<30){/* omuz hizasında: isim etiketine ve şapkaya binmez */const x=p.x-p.face*37,y=p.y-54*LOOT.scale(p);ctx.save();ctx.fillStyle='#fff6e2';ctx.beginPath();ctx.arc(x,y,12,0,7);ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#5b2333';ctx.stroke();ctx.strokeStyle=I.c;ctx.lineCap='round';ctx.beginPath();ctx.arc(x,y,12,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(p.bufT/I.secs,0,1));ctx.stroke();ctx.restore();img(p.buf,x,y,17)}
}
function drawShield(p){const s=p.shieldT||0;if(s<=0||p.dead||s<1.5&&Math.floor(s*8)%2)return;
 const k=1+.04*Math.sin(T*7);ctx.save();ctx.globalAlpha=.9;ctx.fillStyle='#7fd3ff40';ctx.beginPath();ctx.ellipse(p.x,p.y-26,40*k,44*k,0,0,7);ctx.fill();
 ctx.lineWidth=7;ctx.strokeStyle='#2f8fd0';ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle='#9fe0ff';ctx.stroke();
 ctx.strokeStyle='#ffffffb0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x-12,p.y-44,14,3.6,4.6);ctx.stroke();ctx.restore()}
/* ---------- yeni görünüm (look.js): yalnız çizim, kurallara dokunmaz ---------- */
const LOOK=typeof SavrulLook==='undefined'?null:SavrulLook;
let lookSplit=null,lookHalf='';
const lookOn=()=>!!(LOOK&&LOOK.on&&lookHalf!=='old');
const lookRow=p=>{const r=p.row??p.i;return lookOn()&&!p.appearance&&LOOK.has(r)?r:-1};
const lookEnv={T:0,ex:'normal',players:[],hat:null,win:false,rate:1,lvl:0,floor(x,y){let best=null;
 for(const pl of plats){if(x<pl.x||x>pl.x+pl.w)continue;const h=terrain.height(pl,x);if(h>=y-8&&(!best||h<best.y))best={y:h,pl}}
 if(best){const pl=best.pl;best.slope=Math.atan2(terrain.height(pl,Math.min(pl.x+pl.w,x+12))-terrain.height(pl,Math.max(pl.x,x-12)),24)}return best}};
function lookPlayer(p,row,fr){
 const e=lookEnv,h=HATS[p.hat],w=WP[p.wp];
 e.hat=h&&ok('hat_'+h.n)?{im:IMG['hat_'+h.n],n:h.n,w:h.w,sink:h.sink}:null;e.rate=w.rate;e.lvl=p.loadout?.[p.wp]?.perk||0;
 e.win=(state==='ending'||state==='over')&&!p.out&&!p.dead&&P.every(q=>q===p||q.out);
 const s=LOOK.player(ctx,p,row,e);if(e.win)return;
 ctx.save();ctx.scale(p.face*Math.max(.3,Math.min(1,Math.abs(s.turn))),1);ctx.rotate(p.face*(p.tilt||0));
 if(p.hang&&!p.falling)drawHands(p);
 else if(fr!==6||p.wp==='glove'||p.wp==='rose'){if(p.wp==='glove')LOOK.glove(ctx,p,row,s,e);else if(p.wp==='rose')LOOK.rose(ctx,p,row,s,e);else if(ok('w_'+p.wp))drawHeld(p,fr)}
 ctx.restore()}
const AURAS=[];
function auraGlow(lv){
 if(AURAS[lv])return AURAS[lv];
 const c=document.createElement('canvas'),R=42+lv*7;c.width=c.height=R*4;
 const g=c.getContext('2d');g.scale(2,2);
 const light=g.createRadialGradient(R,R,6,R,R,R);light.addColorStop(0,LVC[lv]+'00');light.addColorStop(.62,LVC[lv]+(lv>=3?'99':lv>=2?'77':'55'));light.addColorStop(1,LVC[lv]+'00');
 g.fillStyle=light;g.beginPath();g.arc(R,R,R,0,7);g.fill();
 return AURAS[lv]=c;
}
/* Geri sayımda hazırlık: bu maçta elde görülebilecek modeller çözülür, kendi kaplamalarımız sırayla boyanır.
   Yoksa ilk sandık alındığında çözme ve boyama maçın ortasına denk gelir. */
function warmMatch(){
 if(!clayFX)return;
 const players=P,me=P[Math.max(0,meI())];
 clayFX.warm(players).then(()=>{
  const list=Object.entries(me?.loadout||{}).filter(([w,o])=>o?.skin&&o.skin!=='original'&&WP[w]);
  (function next(){
   if(P!==players||!list.length)return;
   const [w]=list.shift();workshopArt.finish(weaponImage(w,me.loadout),me.loadout[w].skin);
   setTimeout(next,60);
  })();
 });
}
function drawPlayer(p){if(p.dead)return;const lk=lookRow(p);if(lk>=0){lookEnv.T=T;lookEnv.ex=exprOf(p);lookEnv.players=P;LOOK.shadow(ctx,p,lookEnv)}
 // Doğuş koruması: karakter yanıp sönmez, çevresinde solan bir ışık halkası görünür.
 if(p.inv>0&&!p.hang&&!(p.grabbed&&p.inv<=LEDGE.grace)){const a=Math.min(1,p.inv*3)*(RM?.7:.6+.3*Math.sin(T*9));ctx.save();ctx.globalAlpha=a*.35;ctx.fillStyle='#fffbe0';ctx.beginPath();ctx.ellipse(p.x,p.y-26,36,40,0,0,7);ctx.fill();ctx.globalAlpha=a;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();ctx.restore()}
 const f=p.face;let fr=0;
 if(p.hang&&!p.falling)fr=4;else if(p.falling)fr=6;else if(p.stun>0)fr=5;else if(!p.ground)fr=p.vy>450&&!support(p.x,p.y)?6:p.dj>0?4:3;else if(Math.abs(p.vx)>30)fr=[1,0,2,0][Math.floor(p.walk*.6)%4];
 const sp=Math.hypot(p.vx,p.vy);
 if(p.sp>0){const a=clamp(p.sp/.7,0,1),g=ctx.createLinearGradient(0,p.y-700,0,p.y);g.addColorStop(0,PC[p.i]+'00');g.addColorStop(1,PC[p.i]+'88');
  ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(p.x-26*a-6,p.y-700,52*a+12,700);ctx.globalAlpha=1}
 if(p.stun>0&&sp>650&&FX()){ctx.save();ctx.strokeStyle='#ffffffb0';ctx.lineCap='round';const ux=p.vx/sp,uy=p.vy/sp;
  for(let k=-1;k<=1;k++){const ox=-uy*k*14,oy=ux*k*14,L=40+sp*.05;ctx.lineWidth=4-Math.abs(k);ctx.beginPath();ctx.moveTo(p.x+ox-ux*30,p.y-26+oy-uy*30);ctx.lineTo(p.x+ox-ux*(30+L),p.y-26+oy-uy*(30+L));ctx.stroke()}ctx.restore()}
 if(p.guard>0){
  ctx.save();ctx.translate(p.x,p.y-27);
  ctx.fillStyle='#56c9ff55';ctx.strokeStyle='#aafaff';ctx.lineWidth=5;
  ctx.beginPath();ctx.arc(0,0,43,0,7);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,35,3.6,4.42);ctx.stroke();ctx.restore();
 }
 if(p.dash>0&&FX()){
  for(let k=1;k<=3;k++)materialParticle('puff',p.x-f*k*19,p.y-22,14-k*2,'#a3eeffbf',0);
 }
 if((p.slam>0||p.ff)&&!p.ground&&FX()){ctx.save();ctx.strokeStyle=p.slam>0?'#fff2c4d0':'#ffffff90';ctx.lineCap='round';for(let k=-1;k<=1;k++){const L=p.slam>0?70:44;ctx.lineWidth=p.slam>0?5-Math.abs(k):3;ctx.beginPath();ctx.moveTo(p.x+k*13,p.y-58);ctx.lineTo(p.x+k*13,p.y-58-L);ctx.stroke()}ctx.restore()}
 if((p.dmg||0)>=60&&!p.out){const h=clamp((p.dmg-60)/110,0,1),pu=RM?.5:.5+.5*Math.sin(T*(4+h*6)+p.i);if(lk>=0)LOOK.heat(ctx,p.x,p.y-26,dmgCol(Math.round(p.dmg/10)*10),.25+.45*h*pu);else{ctx.save();ctx.globalAlpha=.18+.32*h*pu;ctx.fillStyle=dmgCol(p.dmg);ctx.beginPath();ctx.ellipse(p.x,p.y-26,30+h*8,34+h*8,0,0,7);ctx.fill();ctx.restore()}
  if(h>.45&&FX()&&Math.random()<.06*h)parts.push({x:p.x+rnd(-14,14),y:p.y-52,vx:rnd(-12,12),vy:-60,l:.5,c:'#ffffff70',r:5})}
 ctx.save();ctx.translate(p.x,p.y+2);{const to=LOOT.scale(p);p.gs=(p.gs||1)+(to-(p.gs||1))*(RM?1:.18);if(Math.abs(p.gs-1)>.01)ctx.scale(p.gs,p.gs)}
 if(p.ground&&lk<0){ctx.fillStyle='#2a211833';ctx.beginPath();ctx.ellipse(0,-1,20*(1-(p.sq||0)*.8),5,p.tilt||0,0,7);ctx.fill()}
 {const lv=p.loadout?.[p.wp]?.damage||0;if(lv){const pu=RM?.5:.5+.5*Math.sin(T*5+p.i),R0=42+lv*7;ctx.save();
  ctx.globalAlpha=.55+.45*pu;ctx.drawImage(auraGlow(lv),-R0,-28-R0,R0*2,R0*2);ctx.globalAlpha=1;
  const n=lv+1;for(let k=0;k<n;k++){const a=(RM?0:T*2.2)+k*6.283/n,sx=Math.cos(a)*32,sy=-30+Math.sin(a)*12;if(Math.sin(a)<-.2)ctx.globalAlpha=.55;
   star(sx,sy+1.5,4.5+lv,2+lv*.4,5,'#00000030',a);star(sx,sy,4.5+lv,2+lv*.4,5,LVC[lv],a);ctx.fillStyle='#fff8';ctx.beginPath();ctx.arc(sx-1,sy-1.2,1.3,0,7);ctx.fill();ctx.globalAlpha=1}
  ctx.restore()}}
 let sq=p.sq||0,head=-48;if(lk>=0){sq=0;lookPlayer(p,lk,fr)}else{if(p.ground&&Math.abs(p.vx)<30&&!RM)sq+=.025*Math.sin(T*4.5+p.i*1.7);if(p.stun>0&&!RM)ctx.rotate(Math.sin(T*30)*.08*Math.min(1,p.stun*3));
 if(!RM){
  if(p.hT>0)sq-=.17*Math.sin((p.hT/.35)*Math.PI*3)*(p.hT/.35);
  if(p.dash>0)sq=-.26;
  if(p.slam>0)sq=p.ground?-.3:.28;
  if(p.guard>0)sq=-.12;
  if(p.sp>0)sq+=.16*Math.sin(p.sp*14)*p.sp;
 }
 if(clayFX&&!RM&&p.ground&&Math.abs(p.vx)>45)sq+=.056*Math.sin(p.walk*1.65);
 ctx.scale(f*(1-sq*.6),clayFX?Math.max(.49,1+sq):1+sq);
 ctx.save();ctx.rotate(f*(p.tilt||0));
 const ex=exprOf(p);
 const motion={frame:fr,time:T,expr:ex,lite:true};
 if(clayFX)Object.assign(motion,{damage:p.dmg,vy:p.vy,vx:p.vx*f,flash:FX()?clayFX.recoil(p,T):0,fx:FX()});
 if(p.appearance)head=workshopArt.paint(ctx,p.appearance,0,0,57,motion);
 else if(ok('chars'))paintStock(ctx,p.row??p.i,fr,HATS[p.hat],CS,ex,motion);
 else{ctx.fillStyle=PC[p.i];ctx.beginPath();ctx.ellipse(0,-26,19,22,0,0,7);ctx.fill()}
 ctx.restore();
 if(p.hang&&!p.falling)drawHands(p);else if(fr!==6&&ok('w_'+p.wp))drawHeld(p,fr)}
 ctx.restore();
 if(p.item&&!p.falling&&!(p.chg>0))drawItemBall(p.item,p.x+p.face*30,p.y-30,9,p.i,0);
 if(p.chg>0&&!p.falling){const c=clamp(p.chg/CHG.full,0,1),full=p.chg>=CHG.full,r=7+13*c+(full&&!RM?Math.sin(T*30)*1.5:0),hx=p.x+p.face*(28+8*c),hy=p.y-24;
  ctx.save();if(full){ctx.globalAlpha=.35+(RM?0:.25*Math.sin(T*20));ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(hx,hy,r+9,0,7);ctx.fill();ctx.globalAlpha=1}
  ctx.fillStyle=p.appearance?workshop.pickColor(p.appearance.body):PC[p.i];ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.beginPath();ctx.arc(hx,hy,r,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffffff70';ctx.beginPath();ctx.arc(hx-r*.3,hy-r*.35,r*.35,0,7);ctx.fill();ctx.restore()}
 const orbitTop=workshopArt.drawOrbit(ctx,p.appearance,p.x,p.y+2+head*(1+sq),57,T);
 if(p.falling)return;
 if(p.say){const age=T-p.say.t0;if(age>1.7||p.out)p.say=null;else workshopArt.bubble(ctx,p.x+f*12,Math.min(p.y-62,orbitTop),workshopArt.CHEER_WORDS[p.say.id],.62,age)}
 if(game.kind==='online'){const me=p.i===meI(),tag=Math.min(p.y-90,orbitTop-16);ctx.font='700 15px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='alphabetic';const nt=me?'Sen':p.away?'Bağlanıyor…':pname(p),nw=Math.min(150,ctx.measureText(nt).width)+18,ny=tag-16;
  // İsim, oyuncunun renginde küçük bir hamur etikettir.
  ctx.fillStyle=shade(PC[p.i],-.4);rr(p.x-nw/2,ny+2.5,nw,21,10.5);ctx.fill();ctx.fillStyle=me?'#fff3d9':PC[p.i];rr(p.x-nw/2,ny,nw,21,10.5);ctx.fill();ctx.fillStyle=me?'#50200e':'#fff';ctx.fillText(nt,p.x,tag,150);
  if(me)youMark(p.x,tag+17)}
 else if(p.human&&!two())youMark(p.x,Math.min(p.y-84,orbitTop-3))}
// Kendi oyuncunu gösteren hamur ok
const paleOf=new Map();
// Açık renk yazı krem kenarda kaybolur; o yazılar koyu kenarla çizilir.
function palePaint(c){let v=paleOf.get(c);if(v===undefined){const n=/^#[0-9a-f]{6}$/i.test(c)?parseInt(c.slice(1),16):0xffffff;v=(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))>168;paleOf.set(c,v)}return v}
function youMark(x,y){for(const [d,c] of [[2,'#8a4a12'],[0,'#ffc62e']]){ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=4;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x-6,y-10+d);ctx.lineTo(x+6,y-10+d);ctx.lineTo(x,y-3+d);ctx.closePath();ctx.stroke();ctx.fill()}}
/* silah elde: kabza karın hizasındaki hamur ele oturur, yüz açık kalır */
const GRIP={pistol:[.15,.82,0],smg:[.1,.83,.46],shot:[.11,.82,.48],rocket:[.1,.84,.5],
 glove:[.1,.82,0],gum:[.19,.86,0],swirl:[.21,.85,.48],band:[.1,.83,0],rose:[.17,.75,0],octo:[.27,.8,0]};
function drawHeld(p,fr){
 const w=WP[p.wp],lo=p.loadout?.[p.wp],extra={...lo,name:p.wp,time:T,fx:FX()};
 const model=clayFX?.model(extra),im=model||IMG['w_'+p.wp];
 const g=model?(p.wp==='rose'?[.51,.58,0]:[.185,.8,GRIP[p.wp]?.[2]||0]):GRIP[p.wp]||GRIP.pistol;
 const wh=model?(p.wp==='rose'?59:p.wp==='pistol'?32:36):p.wp==='rose'?52:p.wp==='octo'?42:p.wp==='pistol'?28:31;
 const ww=wh*im.naturalWidth/im.naturalHeight,fire=model&&FX()?clayFX.recoil(p,T):0;
 const ext=model?(p.wp==='rose'?16:3):p.wp==='glove'&&p.punch>0?18:0;
 const kick=w.melee?0:model?fire*(p.wp==='shot'?11:p.wp==='rocket'?8:4):clamp((p.cd-(w.rate-.1))/.1,0,1)*4;
 const bob=!RM&&p.ground&&Math.abs(p.vx)>30?Math.sin(p.walk*1.3)*1.3:0,air=fr===3||fr===4?-3:fr===5?3:0;
 const hx=24+ext-kick,hy=(model?-5:-8)+bob+air,x0=hx-ww*g[0],y0=hy-wh*g[1];
 const skin=p.appearance?workshop.pickColor(p.appearance.body):(skinOf(p.row??p.i)||PC[p.i]);
 const lk=lookRow(p),hand=(x,y,r)=>{if(lk>=0){LOOK.hand(ctx,lk,x,y,r+.4);return}ctx.fillStyle='#2a211840';ctx.beginPath();ctx.ellipse(x+.6,y+1.6,r,r*.9,0,0,7);ctx.fill();
  workshopArt.clay(ctx,x,y,r,r*.9,skin,0,true,p.appearance&&workshopArt.PATTERNS[p.appearance.body]?p.appearance.body:null);
  ctx.strokeStyle='#2a211838';ctx.lineWidth=.9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+r*.1,y-r*.7);ctx.lineTo(x+r*.22,y+r*.2);ctx.moveTo(x+r*.52,y-r*.5);ctx.lineTo(x+r*.58,y+r*.15);ctx.stroke()};
 extra.fire=w.melee&&fire?Math.sin(fire*Math.PI):fire;
 workshopArt.drawWeapon(ctx,im,x0,y0,ww,wh,lo?.skin,model||lo&&(lo.damage||lo.duration||lo.perk)?extra:null);
 if(g[2])hand(x0+ww*g[2],y0+wh*.68,4.3);
 hand(hx,hy,5.4)}
// Ahtapot kolu: silahın ucundan vantuza kadar uzanan, dalgalanan hamur şerit.
function drawTentacle(b,o){
 const s=Math.sign(b.vx)||1,x0=o?o.x+(o.face||s)*52:b.x-s*60,y0=o?o.y-26:b.y,dx=b.x-x0,dy=b.y-y0,n=9,pts=[];
 for(let k=0;k<=n;k++){const u=k/n,w=RM?0:Math.sin(u*7-T*26)*7*Math.sin(u*Math.PI);pts.push([x0+dx*u,y0+dy*u+w])}
 const path=()=>{ctx.beginPath();pts.forEach(([x,y],k)=>ctx[k?'lineTo':'moveTo'](x,y));ctx.stroke()};
 ctx.save();ctx.lineCap=ctx.lineJoin='round';
 ctx.strokeStyle='#4f2483';ctx.lineWidth=15;path();ctx.strokeStyle='#9450d8';ctx.lineWidth=11.5;path();
 ctx.translate(0,-2.6);ctx.strokeStyle='#c79bf3a8';ctx.lineWidth=2.6;path();ctx.translate(0,2.6);
 for(let k=1;k<n;k+=2){ctx.fillStyle='#f58ab8';ctx.beginPath();ctx.arc(pts[k][0],pts[k][1]+3,2.7,0,7);ctx.fill()}
 workshopArt.clay(ctx,b.x,b.y,12,12,'#9450d8');workshopArt.clay(ctx,b.x+s*5,b.y,7.5,9.5,'#f58ab8');
 ctx.fillStyle='#b8447c';ctx.beginPath();ctx.ellipse(b.x+s*7,b.y,3,4.4,0,0,7);ctx.fill();ctx.restore()}
function drawFalls(players,exits){
 const left=-ax/as,right=(cw-ax)/as;
 const scene=map.scene;
 for(const f of exits){
  const p=players[f.i];
  if(!p)continue;
  const age=f.age-f.delay;
  const x=clamp(f.x,left+44,right-44);
  if(age<.23&&!RM){
   const y=age<0?f.y+(scenes.edge-f.y)*(f.age/f.delay)**2:scenes.edge+age*390;
   ctx.save();
   ctx.translate(x,y-28);ctx.rotate(p.face*f.age*2.8);ctx.translate(-x,28-y);
   drawPlayer({...p,x,y,dead:false,falling:true,inv:0,stun:0,guard:0,dash:0,ground:null,sp:0,tilt:0,loadout:null,say:null});
   ctx.restore();
  }
 }
 // Kamera yukarıdayken alt kenar ekranın dışında kalır; görünmeyen çimen çizilmez.
 if(ay+(scenes.edge-60)*as<ch+shake)scenes.boundary(ctx,scene,RM?0:T,left-120,right+120,sceneImg,(ch-ay)/as);
 for(const f of exits){
  const age=f.age-f.delay;
  if(age>=0&&age<.86)scenes.impact(ctx,scene,clamp(f.x,left+44,right-44),RM?.24:age,FX(),sceneImg);
 }
}
// Kademeli merminin parıltısı: her mermi için her karede geçiş kurmak yerine hazır resim basılır.
const GLOWS=[];
function shotGlow(lv){
 if(GLOWS[lv])return GLOWS[lv];
 const c=document.createElement('canvas'),R=14+lv*5;c.width=c.height=R*6;
 const g=c.getContext('2d');g.scale(3,3);
 const gr=g.createRadialGradient(R,R,2,R,R,R);gr.addColorStop(0,LVC[lv]+'aa');gr.addColorStop(1,LVC[lv]+'00');
 g.fillStyle=gr;g.beginPath();g.arc(R,R,R,0,7);g.fill();
 return GLOWS[lv]=c;
}
// Hamur platform inişte hafifçe esner. Yalnız çizimdir; çarpışma yüzeyi yerinde kalır.
function platPress(pl,v){pl.hitT=T;pl.hitA=Math.min(8,v/130)*clamp(330/pl.w,.3,1)}
const platDip=pl=>{const t=T-(pl.hitT||-9);return t<0||t>.55||!FX()?0:pl.hitA*Math.exp(-t*7)*Math.sin(t*21)};
function drawProp(pl,d,PP){
 if(!ok(d.name))return;
 const im=IMG[d.name],h=d.name.startsWith('deco_cloud')?34:40,w=h*im.naturalWidth/im.naturalHeight,x=pl.x+d.o;
 let y=terrain.height(pl,x)+2+platDip(pl),lean=0,near=0;
 if(FX()){
  const soft=SOFT.has(d.name);if(soft)lean=Math.sin(T*1.7+d.ph)*.07;
  for(const p of PP){const dx=x-p.x,u=1-Math.abs(dx)/44;if(p.dead||u<=0||Math.abs(p.y-y)>36)continue;near=Math.max(near,u);lean+=(dx<0?-1:1)*u*(soft?.75:.16)}
  if(HOP.has(d.name))y-=near?Math.abs(Math.sin(T*9+d.ph))*13*near:Math.max(0,Math.sin(T*1.5+d.ph)-.86)*46;
  else if(d.name==='deco_cloud_0'||d.name==='deco_cloud_3')y+=Math.sin(T*2.4+d.ph)*2-2;
 }
 ctx.save();ctx.translate(x,y);ctx.transform(d.f,0,-clamp(lean,-.9,.9),1-near*(SOFT.has(d.name)?.16:0),0,0);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();
}
function drawWorld(PP,BB,OO,CC,exits=falls,E=evNow()){
 ctx.save();ctx.translate(ax+(Math.random()-.5)*shake,ay+(Math.random()-.5)*shake);ctx.scale(as,as);
 const weather=environment();
 if(weather&&!weather.warning&&FX()){
  ctx.globalAlpha=.8;
  for(let i=0;i<24;i++){
   const travel=game.clock*380;
   const x=((i*173+weather.dir*travel)%W+W)%W;
   const y=((i*97+(weather.dir?travel*.18:-travel))%H+H)%H;
   materialParticle(weather.shape,x,y,3+i%4,weather.color,T+i);
  }
  ctx.globalAlpha=1;
 }
 for(const a of amb){const tw=.5+.5*Math.sin(T*a.sp+a.ph);ctx.globalAlpha=a.vx===undefined?.25+.75*tw:.35+.4*tw;materialParticle(a.shape,a.x,a.y,a.r,a.c,T*.4+a.ph)}ctx.globalAlpha=1;
 for(const q of stars)if(q.shoot){ctx.globalAlpha=clamp(q.l*2,0,1);const g=ctx.createLinearGradient(q.x,q.y,q.x-q.vx*.18,q.y-q.vy*.18);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');ctx.strokeStyle=g;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*.18,q.y-q.vy*.18);ctx.stroke();ctx.globalAlpha=1}
 drawEvent(E,false);
 scenes.supports(ctx,map.bg,plats.filter(pl=>!pl.ev),sceneImg,workshopArt.rope,clayRes());
 for(const pl of plats)if(!pl.ev){const dip=platDip(pl);if(dip){ctx.translate(0,dip);drawPlat(pl);ctx.translate(0,-dip)}else drawPlat(pl)}
 for(const pl of plats)for(const d of pl.deco)drawProp(pl,d,PP);
 drawEvent(E,true);
 if(lookOn()&&FX()){LOOK.cast(ctx,plats,terrain.height);if(QL<2&&map.bg==='bg_meadow')LOOK.grass(ctx,plats,terrain.height,PP,T)}
 drawTraps();drawHaz();
 for(const c of CC){
  const tt=RM?0:c.t||0;
  ctx.save();ctx.translate(c.x,c.y);
  if(c.ground){
   ctx.globalAlpha=.54+.13*Math.sin(tt*6);ctx.fillStyle=c.support?'#58ffab':'#ffda5c';
   ctx.beginPath();ctx.ellipse(0,-2,28,7,0,0,7);ctx.fill();ctx.globalAlpha=1;
   ctx.translate(0,-Math.abs(Math.sin(tt*3))*3);
  }else{
   ctx.rotate(Math.sin(tt*3)*.11);
   for(const side of [-1,1])workshopArt.rope(ctx,'#784030',2.6,[[side*16,-34],[side*29,-72]]);
   const canopy=c.w==='bomb'?'#2f2a33':LOOT.ITEM[c.w]?LOOT.ITEM[c.w].c:c.support?'#14be82':'#f6455d';
   for(const i of [-2,2,-1,1,0])workshopArt.clay(ctx,i*13,-75+Math.abs(i)*3,12,23-Math.abs(i)*4,i%2?CREAM:canopy);
  }
  if(LOOT.ITEM[c.w])drawOwnCrate(c,tt);
  else if(!workshopArt.garden(ctx,'crate',0,-20,44)&&ok('crate'))ctx.drawImage(IMG.crate,-20,-37,40,37);
  if(c.support)workshopArt.garden(ctx,'help',0,-21,36);
  if(c.w==='bomb')drawBombMark(c,tt);
  ctx.restore();
 }
 for(const q of OO)if(ok('b_boom')){const k=1-q.l/.45,sz=120+k*90;ctx.globalAlpha=Math.min(1,q.l*4);ctx.drawImage(IMG.b_boom,q.x-sz*.64,q.y-sz/2,sz*1.29,sz);ctx.globalAlpha=1}
 for(const b of BB){if(b.it){drawItemBall(b.it,b.x,b.y,b.it==='buddy'?13:b.it==='cannon'?15:12,b.o,(b.rot||0)+(RM?0:T*8)*Math.sign(b.vx||1));continue}
  if(b.toss){const im=weaponImage(b.t,PP.find(p=>p.i===b.o)?.loadout);ctx.save();ctx.translate(b.x,b.y);ctx.rotate((b.rot||0)+(RM?0:T*16)*Math.sign(b.vx||1));
   if(ok('w_'+b.t)){const s=56/Math.max(im.width,im.height);ctx.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s)}else workshopArt.clay(ctx,0,0,12,12,'#c07a3b');ctx.restore();continue}
  const bi={pistol:'b_ball',smg:'b_bubble',shot:'b_confetti',rocket:'b_rocket'}[b.t];
  const lv=b.lv??(P[b.o]?.loadout?.[b.t]?.damage||0),tl=.04+lv*.014;
  if(b.t==='octo'){drawTentacle(b,PP.find(p=>p.i===b.o));continue}
  if(b.t==='rose'&&lookOn()){LOOK.arrow(ctx,b);continue}
  if(clayFX&&FX()){
   const level=Math.max(lv,clayFX.grade(PP.find(p=>p.i===b.o)?.loadout?.[b.t]));
   clayFX.trail(ctx,b,T,level);
  }
  if(!b.rocket){ctx.strokeStyle=lv?LVC[lv]+'b0':(WP[b.t].color||PC[b.o])+'92';ctx.lineWidth=(b.t==='smg'?7:5)+lv*2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*tl,b.y-(b.vy||0)*tl);ctx.stroke();
   if(lv>=2){ctx.strokeStyle='#fff6e2c0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*tl*.6,b.y-(b.vy||0)*tl*.6);ctx.stroke()}}
  if(lv){const R=14+lv*5;ctx.drawImage(shotGlow(lv),b.x-R,b.y-R,R*2,R*2)}
  ctx.save();ctx.translate(b.x,b.y);
  if(b.t==='rose'){
   ctx.rotate(Math.atan2(b.vy||0,b.vx));
   if(!workshopArt.garden(ctx,'arrow',-11,0,45))workshopArt.clay(ctx,0,0,9,9,'#f52746');
  }
  else if(b.t==='gum')workshopArt.clay(ctx,0,0,10,10,'#ff65aa');
  else if(b.t==='swirl'||b.t==='band'){
   if(FX())ctx.rotate(b.t==='swirl'?T*11:Math.sin(T*10)*.22);
   workshopArt.part(ctx,b.t,0,0,b.t==='swirl'?27:23);
  }
  else if(bi&&ok(bi)){const im=IMG[bi];if(bi==='b_rocket'){ctx.scale(Math.sign(b.vx),1);ctx.drawImage(im,-32,-11,50,22)}
   else{const z=bi==='b_bubble'?19:bi==='b_confetti'?15:17;if(bi==='b_confetti'){b.rot+=.3;ctx.rotate(b.rot)}ctx.drawImage(im,-z/2,-z/2,z,z)}}
  else{ctx.fillStyle=PC[b.o];ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fill()}ctx.restore()}
 if(state!=='replay'&&!demo){drawHill();drawCoins();drawTeamMarks()}
 drawPortals();
 drawSun();for(const p of PP){const x=p.x,y=p.y;p.x+=p.ox||0;p.y+=(p.oy||0)+(p.ground?.hitT?platDip(p.ground):0);drawPlayer(p);p.x=x;p.y=y}
 for(const p of PP){drawShield(p);drawBuffs(p)}
 drawBolts();
 if(state==='play'&&!demo)for(const h of P)if(h.human&&!h.remote){const q=throwTarget(h);if(q)drawThrowHint(q)}
 if(!demo&&!tut&&(state==='count'||state==='play'&&game.clock<2.5))for(const p of P)if(!p.dead&&PERS[p.ai&&p.ai.pers])drawPersTag(p,state==='count'?1:clamp((2.5-game.clock)/.5,0,1))
 drawFalls(PP,exits);
 for(const q of parts){ctx.globalAlpha=clamp(q.l*2,0,1);
  if(q.ln){ctx.strokeStyle=q.c;ctx.lineWidth=q.r;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*.05,q.y-q.vy*.05);ctx.stroke()}
  else if(q.star){star(q.x,q.y,q.r*1.6,q.r*.6,8,q.c,Math.random())}
  else if(q.shape==='daisy')workshopArt.garden(ctx,'daisy',q.x,q.y,q.r*2);
  else if(q.shape)materialParticle(q.shape,q.x,q.y,q.r,q.c,T*3+q.vx*.02);
  else if(lookOn()&&LOOK.particle(ctx,q,ctx.globalAlpha));
  else{ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,7);ctx.fill()}}ctx.globalAlpha=1;
 if(lookOn()){LOOK.drawVines(ctx);LOOK.drawFlying(ctx)}
 if(clayFX&&(state==='play'||state==='ending')&&!demo&&FX())clayFX.effects(ctx,T);
 for(const q of rings){const k=1-q.l/q.L,e=1-Math.pow(1-k,3);ctx.globalAlpha=q.l/q.L;ctx.strokeStyle=q.c;ctx.lineWidth=q.w*(1-k)+1;ctx.beginPath();ctx.arc(q.x,q.y,q.max*e,0,7);ctx.stroke()}ctx.globalAlpha=1;
 for(const q of stars)if(!q.shoot){const k=1-q.l,R=60+k*240;ctx.save();ctx.translate(q.x,q.y);ctx.globalAlpha=clamp(q.l*1.4,0,1);
  ctx.fillStyle=q.c;for(let j=0;j<12;j++){const a=q.a+(j-5.5)*.2;ctx.beginPath();ctx.moveTo(Math.cos(a-.04)*R*.3,Math.sin(a-.04)*R*.3);ctx.lineTo(Math.cos(a)*R*(j%2?.8:1.1),Math.sin(a)*R*(j%2?.8:1.1));ctx.lineTo(Math.cos(a+.04)*R*.3,Math.sin(a+.04)*R*.3);ctx.fill()}
  star(0,0,34*(1-k*.5)+10,14,5,'#fff6e2',k*4);ctx.restore()}ctx.globalAlpha=1;
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 22px "Baloo 2",system-ui,sans-serif';ctx.lineJoin='round';
 for(const t of texts){ctx.globalAlpha=clamp(t.l*2,0,1);const sc=1+Math.max(0,t.l-.72)*4;ctx.save();ctx.translate(t.x,t.y);ctx.scale(sc,sc);ctx.rotate(Math.sin(t.l*9)*.06);const c=t.c===INK?'#fff':t.c,pale=palePaint(c);ctx.lineWidth=pale?6:9;ctx.strokeStyle='#5b230f';ctx.strokeText(t.txt,0,pale?1:2);if(!pale){ctx.lineWidth=5;ctx.strokeStyle='#fff3d9';ctx.strokeText(t.txt,0,0)}ctx.fillStyle=c;ctx.fillText(t.txt,0,0);ctx.restore()}ctx.globalAlpha=1;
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
  if(p.dmg>=100){const k=(T*2.5)%1;ctx.globalAlpha=1-k;ctx.strokeStyle=dmgCol(p.dmg);ctx.lineWidth=4;ctx.beginPath();ctx.arc(ex,ey,m+4+k*14,0,7);ctx.stroke();ctx.globalAlpha=1}
  ctx.fillStyle='#fff';ctx.font='800 15px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.round(p.dmg)+'%',ex,ey+1)}}
const DC=[[0,[42,33,24]],[50,[214,128,16]],[100,[230,57,70]],[170,[130,0,24]]];
function dmgCol(d){for(let k=1;k<DC.length;k++)if(d<=DC[k][0]){const [a,A]=DC[k-1],[b,B]=DC[k],t=(d-a)/(b-a);return`rgb(${A.map((v,j)=>Math.round(v+(B[j]-v)*t)).join(',')})`}return'rgb(130,0,24)'}
function heart(x,y,s,full){
 const name=full?'heart':'heart_e';
 if(ok(name)){const im=IMG[name];ctx.drawImage(im,x-s/2,y-s/2,s,s);return}
 ctx.fillStyle=full?'#e63946':'#cdb48c';ctx.fillRect(x-s*.33,y-s*.33,s*.66,s*.66);
}
const BRN='#5a3a20';
function cardBase(x,y,w,h){const R=h*.34;
 ctx.fillStyle='#2a3a3a30';rr(x+1,y+6,w,h,R);ctx.fill();ctx.fillStyle='#cdb48c';rr(x,y+3,w,h,R);ctx.fill();
 ctx.fillStyle=clayTex();rr(x,y,w,h,R);ctx.fill();const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#ffffff70');g.addColorStop(.4,'#ffffff00');g.addColorStop(1,'#8a6a3a22');ctx.fillStyle=g;rr(x,y,w,h,R);ctx.fill()}
/* Kart zemini (gölge, doku, geçiş) maç boyunca değişmez: ekrandaki yerine göre bir kez boyanır, sonra basılır.
   Aynı piksele denk geldiği için görünüm değişmez; ekran ya da kalite değişince yeniden boyanır. */
const CARDS=new Map();
function cardPlate(x,y,w,h,shk){
 const key=[x,y,w,h,dpr].join();let c=CARDS.get(key);
 if(!c){
  if(CARDS.size>=8)CARDS.clear();
  const px=Math.floor(x*dpr)-4,py=Math.floor(y*dpr)-4,cv=document.createElement('canvas');
  cv.width=Math.ceil(w*dpr)+14;cv.height=Math.ceil((h+6)*dpr)+14;
  const main=ctx;ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,-px,-py);
  try{cardBase(x,y,w,h)}finally{ctx=main}
  CARDS.set(key,c={cv,px,py});
 }
 ctx.save();ctx.setTransform(1,0,0,1,shk*dpr,0);ctx.drawImage(c.cv,c.px,c.py);ctx.restore();
}
function drawCard(p,x,y,w,h){const shk=p.hT>0&&!RM?Math.sin(T*90)*p.hT*10:0;ctx.globalAlpha=p.out?.5:p.away?.65:1;const R=h*.34,c=PC[p.i];
 // Yarı saydam kartta katmanlar üst üste karışır; o durumda eskisi gibi çizilir.
 if(ctx.globalAlpha<1)cardBase(x+shk,y,w,h);else cardPlate(x,y,w,h,shk);x+=shk;
 if(rule()==='team'){ctx.fillStyle=TEAM_C[teamOf(p)];rr(x+R,y+h-6,w-R*2,5,2.5);ctx.fill()}
 const pr=h*.36,pcx=x+h*.5,pcy=y+h/2;ctx.fillStyle=shade(c,-.3);ctx.beginPath();ctx.arc(pcx,pcy+2,pr,0,7);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(pcx,pcy,pr,0,7);ctx.fill();
 const fk=p.out||p.hT>0||p.dead?1:p.kT>0?2:0,fn=`face_${p.row??p.i}_${fk}`;
 if(p.appearance){
  ctx.save();ctx.beginPath();ctx.arc(pcx,pcy,pr,0,7);ctx.clip();
  workshopArt.paint(ctx,p.appearance,pcx,pcy+pr*1.4,pr*2.85,{front:true,frame:fk===1?5:0});ctx.restore();
 }else if(ok(fn)){const im=IMG[fn],fh=pr*1.75,fw=fh*im.naturalWidth/im.naturalHeight,b=fk===2&&!RM?1+Math.sin(T*18)*.07*Math.min(1,p.kT*2):1;ctx.save();ctx.beginPath();ctx.arc(pcx,pcy,pr-1,0,7);ctx.clip();ctx.translate(pcx,pcy+pr*.12);ctx.scale(b,b);ctx.drawImage(im,-fw/2,-fh/2,fw,fh);ctx.restore()}
 const hl=helpLv(p);
 if(hl){
  const br=h*.25,bx=pcx-pr*.66,by=pcy-pr*.68;
  ctx.save();ctx.translate(bx,by);
  workshopArt.garden(ctx,'help',0,0,br*2.4);
  ctx.font='800 '+Math.round(br*1.18)+'px "Baloo 2",system-ui,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.lineWidth=2;ctx.strokeStyle='#09663d';
  ctx.strokeText(hl,0,1);ctx.fillText(hl,0,1);ctx.restore();
 }
 const training=game.kind==='train',compact=training||w<h*2.9,tx=x+h*.92,nm=game.kind==='online'?(p.i===meI()?'Sen':p.away?'Bağlanıyor…':pname(p)):p.human&&!two()?'Sen':pname(p);ctx.fillStyle=BRN;ctx.font=`700 ${Math.round(h*.27)}px "Baloo 2",system-ui,sans-serif`;ctx.textAlign='left';ctx.textBaseline='middle';
 if(!compact)ctx.fillText(nm,tx,y+h*(tut ? .5 : .31),Math.max(12,w-h*2.16));
 const ml=p.dummy||p.lives>9?0:Math.max(p.lives,game.kind==='camp'?(CAMP[game.lvl].lives||3):game.lives||cfg.lives),hs=h*.27;
 if(training){
  // Training has no lives to display. Keep counts in the card above the toolbar.
  const info=Number.isFinite(p.weaponTime)?p.ammo+' · '+Math.ceil(p.weaponTime)+' sn':nm;
  ctx.font='700 '+Math.round(h*.3)+'px "Baloo 2",system-ui,sans-serif';
  ctx.fillText(info,tx,y+h*.72,w-h*1.04);
 }else if(scoreMode()&&!p.dummy){const ix=tx+hs*.55,iy=y+h*.7;
  if(rule()==='coin'){ctx.fillStyle='#b9821c';ctx.beginPath();ctx.arc(ix,iy+1,hs*.5,0,7);ctx.fill();ctx.fillStyle='#f3c13a';ctx.beginPath();ctx.arc(ix,iy,hs*.5,0,7);ctx.fill()}
  else{ctx.fillStyle=BRN;ctx.fillRect(ix-hs*.32,iy-hs*.5,hs*.12,hs);ctx.fillStyle='#f3c13a';ctx.beginPath();ctx.moveTo(ix-hs*.2,iy-hs*.5);ctx.lineTo(ix+hs*.5,iy-hs*.25);ctx.lineTo(ix-hs*.2,iy);ctx.closePath();ctx.fill()}
  ctx.fillStyle=BRN;ctx.font=`800 ${Math.round(h*.27)}px "Baloo 2",system-ui,sans-serif`;ctx.fillText(Math.floor(p.score)+'/'+(rule()==='coin'?COINS.goal:HILL.goal),tx+hs*1.2,y+h*.72)}
 else if(ml&&ml<=3&&!compact){for(let l=0;l<ml;l++)heart(tx+hs*.55+l*hs*1.12,y+h*.7,hs,l<p.lives)}
 else if(ml){heart(tx+hs*.55,y+h*.7,hs,true);ctx.fillStyle=BRN;ctx.font=`700 ${Math.round(h*.25)}px "Baloo 2",system-ui,sans-serif`;ctx.fillText('×'+p.lives,tx+hs*1.2,y+h*.72)}
 const d=Math.round(p.dmg),bump=p.hT>0&&!RM?1+p.hT*.25:1;ctx.save();ctx.translate(x+w-h*.14,y+h*(compact&&!tut ? .29 : .5));ctx.scale(bump,bump);ctx.textAlign='right';ctx.textBaseline='middle';
 ctx.font=`800 ${Math.round(h*(compact&&!tut ? .34 : .44))}px "Baloo 2",system-ui,sans-serif`;const txt=p.out?'×':d+'%';ctx.fillStyle=d<20?BRN:dmgCol(d);ctx.fillText(txt,0,0,compact?Math.max(16,w-h*1.04):h*1.02/bump);ctx.restore();
 if(!training&&p.wp!=='pistol'&&ok('w_'+p.wp)&&!p.out){
  const im=weaponImage(p.wp,p.loadout),timed=Number.isFinite(p.weaponTime);
  ctx.font='700 12px "Baloo 2",system-ui,sans-serif';
  let info=p.ammo===Infinity?'':String(p.ammo);
  if(info&&timed){
   const seconds=Math.ceil(p.weaponTime),full=info+' · '+seconds+' sn';
   info=ctx.measureText(full).width+26<=w?full:info+'·'+seconds+'s';
  }
  const label=info?Math.min(w-14,ctx.measureText(info).width+14):10,ratio=im.naturalWidth/im.naturalHeight;
  const wh=Math.min(h*.45,Math.max(12,w-label)/ratio),ww=wh*ratio;
  const cwid=ww+label,cx0=x+(w-cwid)/2,cy=y+h+6;
  ctx.fillStyle='#cdb48c';rr(cx0,cy+2,cwid,wh+6,8);ctx.fill();ctx.fillStyle=clayTex();rr(cx0,cy,cwid,wh+6,8);ctx.fill();workshopArt.drawWeapon(ctx,im,cx0+5,cy+3,ww,wh,p.loadout?.[p.wp]?.skin,{...p.loadout?.[p.wp],name:p.wp,time:T,fx:FX()});
  if(p.ammo!==Infinity){ctx.fillStyle=BRN;ctx.font='700 12px "Baloo 2",system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(info,cx0+ww+9,cy+3+wh/2,label-13)}}
 ctx.globalAlpha=1}
function shade(hex,k){const n=parseInt(hex.slice(1),16),f=v=>clamp(Math.round(k<0?v*(1+k):v+(255-v)*k),0,255);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
// Bağlantı kalitesi: dolu çubuk sayısı (3 iyi, 2 orta, 1 zayıf). Ev sahibinde en zayıf konuğunki görünür.
function netBars(x,y){if(ON?.ping==null)return;const n=ON.re||ON.ping>260?1:ON.ping>130?2:3,c=['','#e63946','#f3a51c','#2a9d5c'][n];
 ctx.fillStyle=CREAM;rr(x-6,y-12,28,24,9);ctx.fill();for(let k=0;k<3;k++){const h=6+k*4;ctx.fillStyle=k<n?c:'#c9b48e';rr(x+k*6,y+7-h,4,h,1.5);ctx.fill()}}
function drawHud(){
 const layout=hudLayout(cw,ch,SA,P.length,tut,coarse.matches);
 const {left,right,top,w,h}=layout;
 if(tut){
  drawCard(P[0],left,top,w,h);
  drawCard(P[1],right-w,top,w,h);
  tutorial.updateHud(tut,P[0]);
  return;
 }
 const {team,columns,gap,stride,bottom}=layout,middle=cw/2;
 (rule()==='team'&&P.length===4?[P[0],P[2],P[3],P[1]]:P).forEach((p,k)=>{
  const slot=k<team?k:P.length-1-k,offset=(slot%columns)*(w+gap);
  drawCard(p,k<team?left+offset:right-w-offset,top+Math.floor(slot/columns)*stride,w,h);
 });
 let fy=bottom+18;
 if(game.time){
  const left=Math.max(0,Math.ceil(game.time+(game.sd?SD.max:0)-game.clock)),clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  const label=game.sd?'Uzatma · '+clock:clock;ctx.font='800 18px "Baloo 2",system-ui,sans-serif';const bw=Math.max(68,ctx.measureText(label).width+24);
  ctx.fillStyle=left<=10||game.sd?'#e63946':CREAM;rr(middle-bw/2,fy-14,bw,28,12);ctx.fill();
  ctx.fillStyle=left<=10||game.sd?'#fff':BRN;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label,middle,fy);if(game.kind==='online')netBars(middle-bw/2-24,fy);
  fy+=28;
 }else if(game.kind==='online'){netBars(middle-8,fy);fy+=24}
 if(game.kind==='camp'&&!demo&&(state==='count'||state==='play'&&game.clock<5)&&CAMP[game.lvl].g){const t=CAMP[game.lvl].g.map(g=>'★ '+goalText(g)).join(' · ');
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 14px "Baloo 2",sans-serif';const bw=ctx.measureText(t).width+22;
  ctx.fillStyle='#ffcf59';rr(middle-bw/2,fy-12,bw,24,12);ctx.fill();ctx.fillStyle=BRN;ctx.fillText(t,middle,fy);fy+=27;ctx.restore()}
 if(scoreMode()&&!demo){const t=rule()==='hill'?(hill&&hill.t<HILL.warn?'Tepe yer değiştiriyor!':'Tepenin Kralı · '+HILL.goal+' puan'):'Coin avı · '+COINS.goal+' coin';
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 14px "Baloo 2",sans-serif';const bw=ctx.measureText(t).width+22;
  ctx.fillStyle=hill&&hill.t<HILL.warn&&rule()==='hill'?'#ffcf59':CREAM;rr(middle-bw/2,fy-12,bw,24,12);ctx.fill();ctx.fillStyle=BRN;ctx.fillText(t,middle,fy);fy+=27;ctx.restore()}
 const event=environment();
 if(event){
  const dir=event.dir<0?'←':event.dir>0?'→':'↑';
  const message=event.name+' '+dir+(event.warning?' · '+Math.ceil(2-(game.clock-12)%22)+' sn':'');
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 14px "Baloo 2",sans-serif';
  const width=ctx.measureText(message).width+22;
  ctx.fillStyle=event.warning?'#ffcf59':CREAM;rr(middle-width/2,fy-12,width,24,12);ctx.fill();
  ctx.fillStyle=BRN;ctx.fillText(message,middle,fy);fy+=27;ctx.restore();
 }
 const mev=evNow();
 if(mev&&state==='play'){
  const blink=mev.warning&&!RM&&Math.floor(game.clock*4)%2;
  const message=(mev.warning?'⚠ ':'')+mev.name+(mev.kind==='storm'&&!mev.warning?' '+(mev.dir>0?'→':'←'):'')+(mev.warning?' · '+Math.ceil(mev.left)+' sn':'');
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 14px "Baloo 2",sans-serif';
  const width=ctx.measureText(message).width+26;
  ctx.fillStyle='#4b2380';rr(middle-width/2,fy-10,width,24,12);ctx.fill();
  ctx.fillStyle=blink?'#ffcf59':'#8b46d8';rr(middle-width/2,fy-12,width,24,12);ctx.fill();
  if(!mev.warning){ctx.fillStyle='#ffffff40';rr(middle-width/2+8,fy+6,(width-16)*clamp(1-mev.t/mev.length,0,1),3,1.5);ctx.fill()}
  ctx.fillStyle=blink?BRN:'#fff6e6';ctx.fillText(message,middle,fy-1);fy+=29;ctx.restore();
 }
 {const xp=matchXP(false);if(xp){const t='+'+xp+' XP',my=fy-4;ctx.font='800 13px "Baloo 2",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';const tw=ctx.measureText(t).width+20;
  ctx.fillStyle='#c9971c';rr(middle-tw/2,my-9,tw,22,11);ctx.fill();ctx.fillStyle='#ffe28a';rr(middle-tw/2,my-11,tw,22,11);ctx.fill();ctx.fillStyle='#6b4208';ctx.fillText(t,middle,my);fy+=26}}
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='700 12px "Baloo 2",system-ui,sans-serif';
 feed.forEach((f,k)=>{ctx.globalAlpha=clamp(f.l,0,1);const sl=RM?0:(1-Math.min(1,(3.5-f.l)*5))*-20,tw=ctx.measureText(f.t).width+22,ty=fy+k*25+sl;
  ctx.fillStyle='#cdb48c';rr(cw/2-tw/2,ty+2,tw,22,11);ctx.fill();ctx.fillStyle=clayTex();rr(cw/2-tw/2,ty,tw,22,11);ctx.fill();ctx.fillStyle=BRN;ctx.fillText(f.t,cw/2,ty+15)});ctx.globalAlpha=1;
 return fy+feed.length*25;
}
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
function moveButton(c,p,highlight,color){
 const r=c.mr, elapsed=1-(p?.recovery||0)/(actions.cooldown-(p?.guardCut||0));
 ctx.save();ctx.translate(c.move.x,c.move.y);
 if(highlight||color){
  ctx.strokeStyle=highlight?CREAM:color;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,r+5,0,7);ctx.stroke();
 }
 workshopArt.clay(ctx,0,2,r,r,elapsed<1?'#527399':'#2876db');
 ctx.lineWidth=2.5;ctx.strokeStyle='#fff';ctx.beginPath();
 ctx.arc(0,0,r-3,-Math.PI/2,Math.PI*(2*elapsed-.5));ctx.stroke();
 ctx.fillStyle='#fff8dd';
 if(elapsed<1){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 '+Math.round(r*.78)+'px "Baloo 2",sans-serif';
  ctx.fillText((p.recovery).toFixed(1),0,1);
 }else{
  ctx.scale(r,r);
  ctx.beginPath();ctx.moveTo(0,-.52);ctx.lineTo(.46,-.33);ctx.quadraticCurveTo(.46,.34,0,.59);
  ctx.quadraticCurveTo(-.46,.34,-.46,-.33);ctx.closePath();ctx.fill();
  ctx.fillStyle='#2676d9';ctx.beginPath();ctx.moveTo(-.08,-.29);ctx.lineTo(.2,0);ctx.lineTo(-.08,.31);ctx.lineTo(-.18,.2);ctx.lineTo(0,0);ctx.lineTo(-.18,-.18);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
function drawControls(){const L=layout(),tp=two()&&state!=='layout',ts=tut&&tut.step<TUT.length?tut.step:-1;
 // Kaçış portalı tuşun arkasında kalırsa ve oyuncu ona yakınsa tuş saydamlaşır.
 const gates=state==='play'?portalPairs().flat().filter(a=>P.some(p=>p.human&&!p.remote&&!p.dead&&Math.abs(p.x-a.x)<420)):[],
  veil=(b,r)=>gates.some(a=>Math.hypot(ax+as*a.x-b.x,ay+as*(a.y-SavrulPortals.MID)-b.y)<r+30*as);
 L.forEach((c,i)=>{ctx.globalAlpha=veil(c.jump,c.r)?.45:1;btn(c.jump,c.r,'jump',inp[i].jump,tp&&PC[i],ts===1||ts===2);ctx.globalAlpha=veil(c.fire,c.r*1.15)?.45:1;btn(c.fire,c.r*1.15,'fire',inp[i].fire,tp&&PC[i],ts===5||ts===6);ctx.globalAlpha=1;
  const behind=veil(c.move,c.mr)||P.some(p=>!p.dead&&Math.hypot(ax+as*p.x-c.move.x,ay+as*(p.y-30)-c.move.y)<c.mr+26*as);
  ctx.globalAlpha=behind?.45:1;
  moveButton(c,P[tp?i:meI()],ts===3||ts===4,tp&&PC[i]);
  ctx.globalAlpha=1;
  let st=null;for(const t of touches.values())if(t.p===i&&t.kind==='stick')st=t;const R=c.stick.R;
  const ox=st?st.ox:c.stick.x,oy=st?st.oy:c.stick.y;
  if(ts===0||ts===4){const s=FX()?1+.1*Math.sin(T*6):1;ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(ox,oy,R*1.2*s,0,7);ctx.stroke()}
  const kx=st?ox+clamp(st.x-ox,-R,R):ox,ky=st?oy+clamp(st.y-oy,-R,R):oy,kc=tp?PC[i]:PC[0];ctx.globalAlpha=falls.some(f=>Math.abs(ax+f.x*as-ox)<R+48)? .25 : st||state==='layout'?.95:.6;
  ctx.fillStyle='#ffffff2e';ctx.beginPath();ctx.arc(ox,oy,R,0,7);ctx.fill();ctx.strokeStyle='#ffffffc8';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#b89c70';ctx.beginPath();ctx.arc(kx,ky+4,R*.46,0,7);ctx.fill();ctx.fillStyle=clayTex();ctx.beginPath();ctx.arc(kx,ky,R*.46,0,7);ctx.fill();
  if(tp){ctx.fillStyle=kc;ctx.beginPath();ctx.arc(kx,ky,R*.15,0,7);ctx.fill()}ctx.fillStyle='#ffffffc0';ctx.beginPath();ctx.ellipse(kx-R*.16,ky-R*.2,R*.13,R*.07,-.6,0,7);ctx.fill();ctx.globalAlpha=1})}
function banner(txt,sub,y,im){
 ctx.font='700 17px "Baloo 2",system-ui,sans-serif';let tw=ctx.measureText(txt).width;
 if(sub){ctx.font='600 13px "Baloo 2",system-ui,sans-serif';tw=Math.max(tw,ctx.measureText(sub).width)}
 const pic=im?50:0,w=Math.min(cw-2*Math.max(SA.l,SA.r)-24,tw+36+pic),x=cw/2-w/2,h=sub?56:40,mid=cw/2+pic/2,room=w-18-pic;
 ctx.fillStyle='#c98a3f';rr(x,y+5,w,h,19);ctx.fill();ctx.fillStyle='#fff3d9';rr(x,y,w,h,19);ctx.fill();ctx.fillStyle='#ffffffb0';rr(x+12,y+3.5,w-24,4,2);ctx.fill();
 if(im){const k=44/Math.max(im.naturalWidth,im.naturalHeight),a=im.naturalWidth*k,b=im.naturalHeight*k;ctx.drawImage(im,x+32-a/2,y+h/2-b/2,a,b)}
 ctx.fillStyle='#50200e';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 17px "Baloo 2",system-ui,sans-serif';ctx.fillText(txt,mid,y+(sub?20:21),room);
 if(sub){ctx.fillStyle='#7a4520';ctx.font='600 13px "Baloo 2",system-ui,sans-serif';ctx.fillText(sub,mid,y+40,room)}}
function big(txt,col,sc,al,rot){ctx.save();ctx.translate(cw/2,ch*.45);ctx.scale(sc||1,sc||1);ctx.rotate(rot||0);ctx.globalAlpha=al==null?1:clamp(al,0,1);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`800 ${txt.length>3?Math.min(64,cw/10):110}px "Baloo 2",system-ui,sans-serif`;
 // Kalın hamur harf: koyu alt dudak, krem kenar, üstte ışık
 const z=txt.length>3?.7:1;ctx.lineJoin='round';ctx.lineWidth=17*z;ctx.strokeStyle='#5b230f';ctx.strokeText(txt,0,8*z);ctx.strokeStyle='#fff3d9';ctx.strokeText(txt,0,0);
 ctx.fillStyle=shade(col,-.32);ctx.fillText(txt,0,4*z);ctx.fillStyle='#fff';ctx.fillText(txt,0,-3*z);ctx.fillStyle=col;ctx.fillText(txt,0,0);ctx.restore()}
const backOut=k=>{const c=1.70158;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)};
// Keep whole upgrade names together and leave the timer, XP and countdown clear.
function drawBoost(hudBottom){
 const compact=ch<=490,training=game.kind==='train';
 const until=compact?3.1:2.2;
 if(state!=='count'&&state!=='play')return;
 if(compact&&(state==='count'||game.clock<.9))return;
 if(state==='play'&&game.clock>=until)return;
 ctx.save();
 ctx.globalAlpha=state==='count'?1:clamp((until-game.clock)/.4,0,1);
 ctx.font='700 13px "Baloo 2",system-ui,sans-serif';
 const limit=cw-2*Math.max(SA.l,SA.r)-56;
 const items=[training?'Antrenman':'Yükseltmeler etkin',...boostNote.split(' · ')];
 if(ctx.measureText(items.join(' · ')).width>limit)ctx.font='700 12px "Baloo 2",system-ui,sans-serif';
 const lines=[items.shift()];
 const total=ctx.measureText([lines[0],...items].join(' · ')).width;
 const wrap=total>limit?Math.min(limit,total/2+48):limit;
 for(const item of items){
  const next=lines[lines.length-1]+' · '+item;
  if(ctx.measureText(next).width>wrap)lines.push(item);
  else lines[lines.length-1]=next;
 }
 const w=Math.min(limit,Math.max(...lines.map(t=>ctx.measureText(t).width)))+26;
 const x=(cw-w)/2,y=Math.max(hudBottom,SA.t+(training?(ch<=430?100:114):86)),h=10+16*lines.length;
 ctx.fillStyle='#4b2380';rr(x,y+3,w,h,13);ctx.fill();
 ctx.fillStyle='#8b46d8';rr(x,y,w,h,13);ctx.fill();
 ctx.fillStyle='#fff6e6';ctx.textAlign='center';ctx.textBaseline='middle';
 lines.forEach((line,i)=>ctx.fillText(line,cw/2,y+13.5+16*i,w-20));
 ctx.restore();
}
// Huzmeler dünyanın üstüne, oyuncuların altına düşer; ekran koordinatında çizilir.
const drawSun=()=>{if(!lookOn()||map.bg!=='bg_meadow'||!FX()||QL>1)return;ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);LOOK.sun(ctx,cw,ch,T);ctx.restore()};
// Karşılaştırma: aynı kare, çizginin solunda eski, sağında yeni görünümle çizilir.
function drawSplit(){const x=Math.round(cw*lookSplit),sv=shake;shake=0;
 for(const half of ['old','new']){lookHalf=half;ctx.save();ctx.beginPath();if(half==='old')ctx.rect(0,0,x,ch);else ctx.rect(x,0,cw-x,ch);ctx.clip();drawBg();drawWorld(P,bullets,booms,crates);drawFg();ctx.restore()}
 lookHalf='';shake=sv;ctx.fillStyle='#fff6e2';ctx.fillRect(x-2,0,4,ch)}
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);if(clayFX)clayFX.level=QL;
 if(state==='intro'){drawIntro();return}
 if(state==='replay'&&clipP){drawClip(clipP,true);return}
 drawBg();
 if(state==='menu'){if(demo&&!menuOpen){drawWorld(P,bullets,booms,crates);drawFg()}return}
 if(state==='layout'){drawWorld([],[],[],[]);drawControls();return}
 if(lookSplit!=null&&LOOK&&LOOK.on)drawSplit();else{drawWorld(P,bullets,booms,crates);drawFg()}drawOffscreen();
 // Keep the reveal below controls and cards. Start a separate, full circular subpath.
 if(irisT>0&&P[meI()]){
  const player=P[meI()],x=ax+player.x*as,y=ay+(player.y-30)*as;
  const k=1-irisT/.7,r=Math.hypot(cw,ch)*k*k*(3-2*k);
  ctx.fillStyle='#4b2380';ctx.beginPath();ctx.rect(0,0,cw,ch);
  ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);ctx.fill('evenodd');
 }
 drawControls();const hudBottom=drawHud();
 if(state==='play'){evBanner(evNow());lootBanner()}
 drawMapCard();
 if(tut&&tut.step>=TUT.length)big('Harika!','#f3c13a');
 if(state==='count'&&!tut&&stT>1.05){
  ctx.save();ctx.translate(cw/2,ch*(hazOn()?.62:.69));ctx.scale(.88,.88);ctx.translate(-cw/2,0);
  banner(map.n,map.place,0);ctx.restore();
 }
 if(boostNote&&!tut)drawBoost(hudBottom);
 if(state==='count'){const fr=stT-Math.floor(stT),k=1-fr;if(FX())rays(cw/2,ch*.45,Math.max(cw,ch),16,T*.6,'#fff6e214');
  big(String(Math.ceil(stT)),['#f3c13a','#ff8a5b','#e63946'][Math.ceil(stT)-1]||'#f3c13a',RM?1:.4+.6*backOut(Math.min(1,k*4))+k*.15,fr*3,RM?0:(1-Math.min(1,k*4))*-.3)}
 if(state==='play'&&game.clock<.9&&!tut){const k=game.clock;if(FX()){ctx.globalAlpha=clamp(1-k/.9,0,1);rays(cw/2,ch*.45,Math.max(cw,ch),20,k*2,'#fff6e230');ctx.globalAlpha=1}
  big('Savrul!','#f3c13a',RM?1:.3+.7*backOut(Math.min(1,k/.3))+k*.2,(.9-k)*4,-.06)}
 if(state==='ending'&&game.timeout)big('Süre doldu','#f3c13a')
 if(state==='play'&&game.sd&&game.clock-game.time<1.6){const k=game.clock-game.time;big('Uzatma!','#e63946',RM?1:.4+.6*backOut(Math.min(1,k/.3)),(1.6-k)*3,-.05)}
 if(flashA>0){ctx.fillStyle='#fff';ctx.globalAlpha=flashA;ctx.fillRect(0,0,cw,ch);ctx.globalAlpha=1}}

/* ---------- flow ---------- */
function recordAlbum(me,won){
 if(!me||two()||tut||demo)return;
 const result=workshop.finishMatch({bg:map.bg,won,ko:me.ko,falls:me.falls});
 if(result.ok)endNote('+'+result.earned+' hamur',result.rewards.join(' · '));else endNote('',result.message);
}
function matchEnd(){if(state==='over')return;$('clipB').hidden=game.kind==='online'||!(best&&best.bi>=0);if($('clipBox').open)clipClose();if(game.kind==='online'){onlineMatchEnd();return}state='over';$('menuB').textContent='Menü';$('again').disabled=false;$('again').hidden=false;$('pz').hidden=true;document.body.classList.remove('playing');
 const eR=$('eR'),eD=$('eD');eR.hidden=eD.hidden=true;eR.textContent=eD.textContent='';eD.onclick=null;$('eE').hidden=true;
 const again=$('again');let w;
 if(tut){openLessons(true);confetti();return}
 const byLives=L=>L.slice().sort((a,b)=>b.lives-a.lives||a.dmg-b.dmg)[0];
 const r=rule(),wt=r==='team'?teamWinner():-1;
 if(r==='team')w=P.filter(p=>teamOf(p)===wt).sort((a,b)=>a.out-b.out||b.ko-a.ko)[0];
 else if(scoreMode())w=modeLeader();
 else if(game.timeout)w=byLives(P);else if(!two()&&P[0].out)w=byLives(P.slice(1));else w=P.find(p=>!p.out)||byLives(P);
 const youWon=!two()&&(r==='team'?teamOf(P[0])===wt:w===P[0]);
 if(w.human)cheer(w.appearance?.cheer);
 $('eT').textContent=youWon?'Kazandın!':(r==='team'?TEAM_N[wt]:pname(w))+' kazandı!';
 $('eS').textContent=[game.kind==='camp'?'Bölüm '+(game.lvl+1)+': '+CAMP[game.lvl].n:'',game.kind==='camp'?'':RULE_N[r],game.timeout?'Süre doldu':game.sd?'Uzatma':''].filter(Boolean).join(' · ');
 daily('play',1);if(!two()&&P[0].ko>=3)daily('multi',1);if(youWon){daily('win',1);if(P[0].falls===0)daily('flawless',1);if(game.diff===2&&game.kind!=='camp')daily('win_hard',1);if(game.kind==='camp')daily('camp',1);if(game.time)daily('win_timed',1)}
 const campFirst=game.kind==='camp'&&game.lvl>=prog.camp;showCoins(matchCoins(P[0],youWon,campFirst));
 stat('match_end',{kind:game.kind,won:youWon,ko:P[0].ko|0,falls:P[0].falls|0,secs:T|0,diff:game.diff,two:two(),timeout:!!game.timeout,sudden:!!game.sd,rule:rule()});
 if(!two()){const lost=needHeart(game.kind)&&!youWon?loseHeart():false;showXP(award(youWon),lost)}else $('eX').hidden=true;
 if(game.kind==='camp'){const L=CAMP[game.lvl];
  if(youWon)campStars(game.lvl,P[0]);
  if(youWon){const before=unlocked();if(game.lvl>=prog.camp)stat('camp_clear',{level:game.lvl+1});prog.camp=Math.max(prog.camp,game.lvl+1);saveProg();
   if(L.reward!=null&&!before.has(L.reward)){const im=document.createElement('img');im.src='assets/hat_'+HATS[L.reward].n+'.webp';im.alt='';eR.append(im,'Yeni şapka açıldı: '+HATS[L.reward].t);eR.hidden=false}
   const nx=game.lvl+1<CAMP.length;again.textContent=nx?'Sonraki bölüm':'Tekrar oyna';again.onclick=()=>startGame('camp',nx?game.lvl+1:game.lvl)}
  else{again.textContent='Tekrar dene';again.onclick=()=>startGame('camp',game.lvl)}}
 else{again.textContent='Rövanş';again.onclick=()=>startGame(game.kind)}
 recordAlbum(P[0],youWon);
 if(window.SavrulRank&&(game.kind==='quick'||game.kind==='custom')&&!two())SavrulRank.finish(P[0].ko|0,onCfg.nm).then(r=>{if(r&&r.week&&state==='over')rankNote('Haftalık sıralama #'+r.week.rank+' · '+SavrulRank.DIFF_N[r.diff]);rankTag()});
 if(dailyJustDone.length)endNote('','Günlük görev tamam: '+dailyJustDone.join(' · ')+' · Seri: '+prog.streak.n+' gün');
 achNote();
 cardNote();
 if(game.kind==='league'&&window.SavrulLeague)SavrulLeague.ended(youWon,{again,note:(b,s)=>{if(state!=='over')return;endNote(b,'');const e=$('eD').querySelector('small');e.textContent=s+(e.textContent?' · '+e.textContent:'')},onNote:fn=>{$('eD').onclick=fn},
  pill:(t,key,up)=>{if(state!=='over')return;const e=$('eR'),d=mk('i','lg-dot');d.style.backgroundImage=`url(assets/lig/${key||'taze'}.webp)`;e.replaceChildren(d,mk('b','',t));e.hidden=false;if(up)confetti($('endConfetti'));rankTag()}});
 if(game.kind==='league'&&window.SavrulLeague?.active())$('menuB').textContent='Maçtan çekil';
 const order=P.slice().sort((a,b)=>(b===w)-(a===w)||(r==='team'?(teamOf(b)===wt)-(teamOf(a)===wt):0)||(scoreMode()?b.score-a.score:0)||b.ko-a.ko||a.falls-b.falls);podium(order);
 const nm=p=>(p.human&&!two()?'Sen':pname(p))+(scoreMode()?' · '+Math.floor(p.score)+(r==='coin'?' coin':' puan'):r==='team'?' · '+TEAM_N[teamOf(p)]:PERS[p.ai&&p.ai.pers]?' · '+PERS[p.ai.pers].n:'');
 endRows(order,p=>p.human&&!two(),nm);
 endBadges(p=>p.human&&!two()?'Sen':pname(p));
 presentResult(youWon||two());if(youWon&&!two())askRating()}
/* App Store puan penceresi: yalnız iPhone uygulamasında, kazanılan maçın sonucu görüldükten sonra, seyrek istenir.
   Pencereyi Apple gösterir (yılda en çok 3 kez); açılıp açılmadığını ve verilen puanı oyun bilmez. */
const RATE={wins:6,days:3,gap:75*864e5};
function rateDue(now=Date.now()){const r=prog.rate||{};return (r.w|0)>=RATE.wins&&(window.SavrulStats?.summary().activeDays||0)>=RATE.days&&now-(r.t||0)>=RATE.gap}
function askRating(){
 const r=prog.rate=prog.rate&&typeof prog.rate==='object'?prog.rate:{};r.w=(r.w|0)+1;saveProg();
 const ask=window.Capacitor?.Plugins?.SavrulReview?.request;if(!ask||!rateDue())return;
 setTimeout(()=>{if(state!=='over'||$('end').hidden||document.querySelector('dialog[open]')||document.hidden)return;
  r.w=0;r.t=Date.now();saveProg();stat('rate_ask',{});window.Capacitor.Plugins.SavrulReview.request().catch(()=>{})},2600)}
function presentResult(celebrate){
 const title=$('eT'),meter=$('pod').getContext('2d');
 // The ribbon has fixed star positions. Scale long online names with its inner width.
 meter.font='800 100px "Baloo 2",system-ui,sans-serif';
 title.style.setProperty('--title-em',Math.max(1,meter.measureText(title.textContent).width/100));
 $('endRewards').hidden=!$('endRewards').querySelector('.reward:not([hidden])');
 $('end').hidden=false;
 (coarse.matches?$('eT'):$('again').disabled?$('menuB'):$('again')).focus({preventScroll:true});
 $('endConfetti').replaceChildren();
 if(celebrate)confetti($('endConfetti'));
}
// Read the already awarded amounts, never run the reward logic a second time.
$('endDetails').addEventListener('click',()=>{
 const list=$('receiptList');list.replaceChildren();
 const icons={eC:'coin',eX:'star',eD:'clay',eE:'assets/heart.webp'};
 for(const reward of $('endRewards').querySelectorAll('.reward:not([hidden])')){
  const title=reward.querySelector('b')?.textContent,detail=reward.querySelector('small')?.textContent;
  const row=mk('div','receipt-row'),term=mk('dt'),info=mk('dd');
  row.dataset.reward=reward.id;
  term.append(EVI(icons[reward.id]),title||'Maç notu');
  const progress=reward.querySelector('.xpb');
  if(progress)info.append(progress.cloneNode(true));
  info.append(detail||'');row.append(term,info);list.append(row);
 }
 $('endReceipt').showModal();$('receiptList').scrollTop=0;
});
let podO=null,podStart=0;
function podium(order){podO=order;podStart=performance.now()}
function drawPod(t){const c=$('pod'),r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(!r.width||!r.height)return;
 if(c.width!==Math.round(r.width*d)||c.height!==Math.round(r.height*d)){c.width=Math.round(r.width*d);c.height=Math.round(r.height*d)}const g=c.getContext('2d'),W2=r.width,H2=r.height;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W2,H2);
 const im=IMG['sc/podium2'];if(!ok('sc/podium2'))return;const ar=im.naturalWidth/im.naturalHeight;
 const winner=podO[0].appearance;
 const tall=winner&&(winner.ears==='bunny'||winner.accessory==='wizard');
 const pw=Math.min(W2*.93,(H2-6)/(tall&&!RM ? .81 : .74)),ph=pw/ar,px=(W2-pw)/2,py=H2-ph-4,charH=pw*.26,sc=charH/(CCH-38);
 g.fillStyle='#1d3a1a2e';g.beginPath();g.ellipse(W2/2,py+ph-5,pw*.53,ph*.09,0,0,7);g.fill();
 g.drawImage(im,px,py,pw,ph);
 const POS=[[.509,.085],[.18,.395],[.838,.48]],wx=px+POS[0][0]*pw,wy=py+POS[0][1]*ph;
 if(!RM)for(let k=0;k<16;k++){const s1=Math.sin(k*91.7)*.5+.5,s2=Math.sin(k*37.3)*.5+.5,a=s1*6.283+t*.25*(k%2?1:-1),R=charH*(.75+s2*.75),x=wx+Math.cos(a)*R*1.35,y=wy-charH*.75+Math.sin(a)*R*.55+Math.sin(t*2+k)*4;
  g.save();g.translate(x,y);g.rotate(t*(1.5+s2)+k);g.fillStyle=['#e23b36','#8a3fd1','#2fb35a','#f3c13a','#2f7be2'][k%5];const L=4+s1*4;g.beginPath();g.roundRect(-L,-2,L*2,4,2);g.fill();g.restore()}
 podO.slice(0,3).forEach((p,rank)=>{const cx=px+POS[rank][0]*pw;let cy=py+POS[rank][1]*ph;
  const hop=rank===0&&!RM?Math.abs(Math.sin(t*4))*charH*.12:0,fr=rank===0?(hop>charH*.07?3:0):rank===podO.length-1&&podO.length>1?5:0;cy-=hop;
  g.fillStyle='#2a211830';g.beginPath();g.ellipse(cx,cy+hop,charH*.42*(1-hop/(charH*.6)),charH*.07,0,0,7);g.fill();
  if(p.appearance){
   const dance=rank===0&&!RM&&workshopArt.CHEER_WORDS[p.appearance.cheer];
   const room=workshopArt.headHeight(p.appearance)+workshopArt.orbitHeight+(dance?.5:.12);
   const size=workshopArt.hasOrbit(p.appearance)?Math.min(charH,(cy-2)/room):charH;
   workshopArt.paint(g,p.appearance,cx,cy+2+(dance?hop:0),size,dance?{frame:0,time:t,yaw:0,cheer:p.appearance.cheer,cheerTime:t,bubble:true,orbit:true}:{frame:clayFX&&rank===0?0:fr,time:t,front:true,orbit:true,win:rank===0})}
  else if(ok('chars')){g.save();g.translate(cx,cy+2);g.scale(sc,sc*(rank===0&&hop<2&&!RM?.94:1));
   paintStock(g,p.row??p.i,fr,rank===0?HATS[4]:HATS[p.hat],1,'normal',{win:rank===0,time:t});
   g.restore()}
  if(rank===0&&!RM){for(let k=0;k<5;k++){const a=t*1.5+k*1.2566,rr2=charH*.95;g.globalAlpha=.65+.35*Math.sin(t*5+k);star2(g,cx+Math.cos(a)*rr2,cy-charH*.6+Math.sin(a)*rr2*.35,charH*.075,charH*.032,'#f3c13a')}g.globalAlpha=1}
})}
function endRows(order,isMe,nm){const pl=$('plist');pl.textContent='';const tb=$('eB');tb.textContent='';
 order.forEach((p,k)=>{const r=mk('div','er'+(k===0?' win':'')+(isMe(p)?' me':''));r.style.setProperty('--i',k);const cv=mk('canvas');cv.width=cv.height=128;
  paintChar(cv,p.appearance?{a:p.appearance}:{r:p.row??Math.min(3,p.i),h:k===0?4:p.hat});
  r.append(mk('span','rk',k+1),cv,mk('b','nm'+(nm(p).length>13?' long':''),nm(p)+(p.left?' · ayrıldı':'')),mk('span','n',p.ko),mk('span','n',p.falls));pl.append(r);
  const tr=mk('tr'),td=mk('td'),dt=mk('span','dot');dt.style.background=PC[p.i];td.append(dt,nm(p));tr.append(td,mk('td','n',p.ko),mk('td','n',p.falls));tb.append(tr)})}
function campStars(i,me){const L=CAMP[i],old=starsOf(i);let m=1;(L.g||[]).forEach((g,k)=>{if(GOALS[g[0]][1](me,g[1]))m|=2<<k});
 const fresh=m&~old;if(!Array.isArray(prog.stars))prog.stars=[];prog.stars[i]=old|m;saveProg();
 let coins=0;const names=[];for(let k=0;k<3;k++)if(fresh>>k&1){coins+=coinCredit('star:'+i+':'+k,STAR_COIN);if(k)names.push(goalText(L.g[k-1]))}
 if(fresh)stat('camp_star',{level:i+1,stars:starCount(old|m)});
 const row=[0,1,2].map(k=>(old|m)>>k&1?'★':'☆').join('');$('eS').textContent+=' · '+row;
 if(fresh)endNote('','Yeni yıldız'+(names.length?': '+names.join(' · '):'')+(coins?' (+'+coins+' Hamur Coin)':''))}
function endNote(big,small){const e=$('eD');let b=e.querySelector('b'),s=e.querySelector('small');
 if(!b){e.textContent='';b=mk('b');s=mk('small');const d=mk('div');d.append(b,s);e.append(mk('i','ehic'),d)}
 if(big)b.textContent=big;if(small)s.textContent=(s.textContent?s.textContent+' · ':'')+small;e.hidden=false}
// Sıralama sonucu notun en başına yazılır (uzun notlarda kesilip kaybolmasın) ve dokununca sıralama açılır.
function rankNote(t){endNote('','');const s=$('eD').querySelector('small');s.textContent=t+(s.textContent?' · '+s.textContent:'');$('eD').onclick=()=>SavrulRank.open(game.diff)}
function endBadges(nm){
 const badges=$('badges');
 badges.replaceChildren();
 // Leave the whole tray to the score rows in larger matches.
 const underPod=P.length>=4&&$('eR').hidden;
 $('end').querySelector(underPod?'.epod':'.erank').append(badges);
 function add(label,name,med){
  const badge=mk('span'),im=mk('img'),text=mk('b');
  im.src='assets/med_'+med+'.webp';im.alt='';
  text.append(label+' ',mk('strong','',name));
  badge.append(im,text);badges.append(badge);
 }
 const top=P.slice().sort((a,b)=>b.ko-a.ko)[0];
 if(top.ko>0)add('En çok düşüren',nm(top),'ko');
 const most=P.slice().sort((a,b)=>b.falls-a.falls)[0];
 if(P.length>2&&most.falls>1)add('En çok düşen',nm(most),'dizzy');
 const clean=P.filter(p=>p.falls===0);
 if(game.kind!=='online'&&badges.childElementCount<2&&clean.length&&clean.length<P.length)
  add('Hiç düşmeyen',clean.map(nm).join(', '),'safe');
}
function star2(g,x,y,R1,R2,c){g.fillStyle=c;g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?R2:R1;g[k?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill();g.strokeStyle=INK;g.lineWidth=1.2;g.stroke()}
// Duraklatma kartlarındaki adlar, hasar ve canlar doğrudan maçtan gelir.
function pauseCards(){
 const board=$('pausePlayers');
 board.replaceChildren();
 board.classList.toggle('duel',P.length===2);
 for(const p of P){
  const card=mk('div','pause-fighter'),stats=mk('div','pause-stats');
  card.style.setProperty('--fighter',PC[p.i]||COL[p.i]);
  if(p.appearance||ok('chars')){
   // Maçtaki görünüş: kendi şapkasıyla
   const avatar=mk('canvas','pause-avatar');avatar.width=avatar.height=320;
   if(p.appearance)paintChar(avatar,{a:p.appearance});
   else{const g=avatar.getContext('2d'),s=212/(CCH-38);g.translate(160,304);g.scale(s,s);paintStock(g,p.row??p.i,0,HATS[p.hat],1,'normal',{time:0})}
   card.append(avatar);
  }else{
   const avatar=mk('img','pause-avatar');
   avatar.alt='';avatar.src='assets/sc/rival-'+[0,1,3,2,4][p.row??p.i]+'.webp';
   card.append(avatar);
  }
  const name=mk('bdi','',p.i===meI()&&!two()?'Sen':pname(p));
  if(game.kind==='online'&&p.i!==meI())name.setAttribute('translate','no');
  stats.append(name,mk('span','pause-lives'),mk('span','pause-damage'));
  card.append(stats);
  board.append(card);
 }
 updatePauseCards();
}
let nextPauseUpdate=0;
function updatePauseCards(){
 const cards=$('pausePlayers').children;
 const maxLives=game.sd?1:game.lives??game.lg?.fmt.lives??(game.kind==='camp'?CAMP[game.lvl].lives||3:cfg.lives);
 for(const p of P){
  const card=cards[p.i],lives=Math.max(0,p.lives),damage=Math.round(p.dmg);
  if(!card)continue;
  const key=[damage,lives,p.out,p.left,maxLives].join('/');
  if(card.dataset.stats===key)continue;
  card.dataset.stats=key;
  card.classList.toggle('out',!!p.out);
  const hearts=card.querySelector('.pause-lives');
  hearts.replaceChildren();
  if(p.left)hearts.textContent='Ayrıldı';
  else if(scoreMode())hearts.textContent=Math.floor(p.score)+(rule()==='coin'?' coin':' puan');
  else if(p.dummy||lives>9)hearts.textContent='Sınırsız can';
  else if(maxLives>3||lives>3)hearts.append(mk('i'),'×'+lives);
  else for(let i=0;i<maxLives;i++)hearts.append(mk('i',i>=lives?'lost':''));
  card.querySelector('.pause-damage').textContent=p.out?'KO':'%'+damage+' hasar';
 }
}
function pause(){
 if(!['play','count','ending'].includes(state)||!$('pause').hidden)return;
 clearInput();
 const online=game.kind==='online';
 $('restart').hidden=online||game.kind==='league';
 $('quit').textContent=online?'Odadan çık':game.kind==='train'?'Atölyeye dön':game.kind==='league'?'Maçtan çekil':'Menü';
 if(!online){saved=state;state='paused'}
 pauseCards();
 $('pauseActions').hidden=false;
 $('pauseConfirm').hidden=true;
 $('pause').hidden=false;
 $('res').focus({preventScroll:true});
}
const SCREENS=['menu','tutorial','custom','camp','set','atelier','events','online','profile','ach','pause','end'];
let menuOpen=false;
function hideAll(){for(const d of ['endReceipt','walletInfo','loginCal','upCompare'])if($(d).open)$(d).close();menuOpen=false;tutorial.toggleHud(false);SCREENS.forEach(s=>$(s).hidden=true);$('trainBar').hidden=true}
function show(id){hideAll();$(id).hidden=false;menuOpen=id==='menu'||id==='atelier'||id==='tutorial';refresh();if(menuOpen||id==='camp'||id==='custom'||id==='set'||id==='online'||id==='profile'||id==='ach'){state='menu';document.body.classList.remove('playing');$('pz').hidden=true;$('lay').hidden=true;if(!demo&&!menuOpen)startDemo()}}
function enterMenu(){const it=$('intro');if(state!=='intro'||ready<critical.size||it.classList.contains('out'))return;audio();sfx.go();it.classList.add('out');
 show('menu');$('quick').focus({preventScroll:true});setTimeout(()=>{it.hidden=true},RM?0:460)}
/* ---------- Hamur Takvimi ---------- */
const giftText=g=>[g.coins&&g.coins+' HC',g.clay&&g.clay+' hamur',g.points&&g.points+' kart puanı'].filter(Boolean).join(' + ');
function giftIcon(g){return[g.coins&&g.clay?EVI('gift'):g.coins?evCoin():g.clay?EVI('clay'):EVI('star')]}
function loginUI(){const L=workshop.login(),ol=$('loginDays');ol.replaceChildren();
 // Hediye alındıysa sıradaki gün "Yarın"; yedinci günden sonra takvim birinci günden yeniden başlar.
 const next=L.can?L.day:(L.day+1)%7,g=L.gifts[next];
 L.gifts.forEach((g,i)=>{const done=L.can?i<L.day:i<=L.day,today=i===L.day,soon=!L.can&&i===next&&!done;
  const li=mk('li','lc-day'+(done?' got':'')+(L.can&&today||soon?' today':'')+(i===6?' last':'')),ic=mk('div','lc-ic');
  if(done)ic.append(mk('i','evck'));else ic.append(...giftIcon(g));
  li.append(mk('b','',today?'Bugün':soon?'Yarın':(i+1)+'. gün'),ic,mk('span','',giftText(g)));
  li.setAttribute('aria-label',(i+1)+'. gün: '+giftText(g)+(done?', alındı':L.can&&today?', bugün':''));ol.append(li)});
 $('loginIcon').replaceChildren(...giftIcon(g));
 $('loginSub').textContent=L.can?'Bugünkü hediyen hazır! Gün kaçırsan da sıran kaybolmaz.':'Bugünün hediyesini aldın.';
 $('loginBig').textContent=L.can?giftText(g):'Yarın '+giftText(g)+' seni bekliyor';
 $('loginGet').hidden=!L.can;$('loginClose').textContent=L.can?'Sonra':'Tamam';
 $('loginRemind').hidden=!(LN&&!L.can&&cfg.notif==null);$('loginPanel').classList.toggle('act',L.can||!$('loginRemind').hidden)}
/* ---------- Hediye hatırlatma bildirimi (yalnız mobil uygulamada) ----------
   Hediye hazır olduğunda saat 17:00'de bir hatırlatma; oyuncu gelmezse iki gün sonra bir tane daha.
   İzin, ilk hediye alındıktan sonra sorulur; Ayarlar'dan kapatılabilir. */
const LN=window.Capacitor?.Plugins?.LocalNotifications,REMIND_IDS=[4201,4202],REMIND_H=17;
// Bildirim metni sayfaya hiç girmez; çeviri katmanından seçili dile çevrilerek gönderilir.
const outText=s=>window.SavrulI18n?.plain(s)??s;
function remindPlan(now=new Date()){const L=workshop.login(now),at=new Date(now);at.setHours(REMIND_H,0,0,0);
 if(!L.can||at<=now)at.setDate(at.getDate()+1);
 const d=L.can?L.day:(L.day+1)%7,g=L.gifts[d],again=new Date(at);again.setDate(again.getDate()+2);
 const body='Hamur Takvimi: '+(d+1)+'. günün hediyesi seni bekliyor (+'+giftText(g)+').';
 return [{id:REMIND_IDS[0],title:outText(d===6?'Büyük hediye günü!':'Hediyen hazır!'),body:outText(body),schedule:{at},isExactNotification:false},
  {id:REMIND_IDS[1],title:outText('Takviminde hediye var!'),body:outText(body),schedule:{at:again},isExactNotification:false}]}
// isExactNotification:false: hatırlatma dakikası dakikasına gerekmez; aksi halde Android 12+ 'Alarmlar' ayar ekranını açar.
async function stopRemind(){if(!LN)return;try{await LN.cancel({notifications:REMIND_IDS.map(id=>({id}))})}catch(e){}}
async function planRemind(){if(!LN||cfg.notif!==1)return;try{await stopRemind();await LN.schedule({notifications:remindPlan()})}catch(e){}}
async function askRemind(){if(!LN)return false;let ok=false;
 try{let p=await LN.checkPermissions();if(p.display!=='granted')p=await LN.requestPermissions();ok=p.display==='granted'}catch(e){}
 cfg.notif=ok?1:0;saveCfg();refresh();stat('notif_optin',{ok});if(ok){planRemind();toast('Hediyen hazır olunca saat 17:00’de haber vereceğim.')}
 else toast('Bildirim izni verilmedi. İstersen Ayarlar’dan açabilirsin.');if($('loginCal').open||!$('calendarContent').hidden)loginUI();return ok}
$('remindYes').addEventListener('click',()=>{audio();askRemind()});
$('remindNo').addEventListener('click',()=>{audio();cfg.notif=0;saveCfg();refresh();loginUI()});
if(LN){$('optNotif').hidden=false;document.addEventListener('visibilitychange',()=>{if(document.hidden)planRemind()})}
// Dil değişimi sayfayı yeniden açar. Yalnız bu sekmedeki ilk takvim
// gösterimi ve ondan sonraki ilk eğitim açılışı sayılır.
const firstLoginKey='savrul-first-login';
let firstLanguageShown=false,firstGiftDay='';
try{firstLanguageShown=sessionStorage.getItem(firstLoginKey)==='1'}catch{}
function openLogin(){
 stat('login_prompt');
 if(firstLanguageShown){
  firstLanguageShown=false;
  try{sessionStorage.removeItem(firstLoginKey)}catch{}
  if(!workshop.login().n&&!prog.tut){firstGiftDay=today();stat('first_gift_prompt')}
 }
 const d=$('loginCal');d.append($('loginPanel'));loginUI();if(!d.open)d.showModal();(workshop.login().can?$('loginGet'):$('loginClose')).focus({preventScroll:true})}
$('loginGet').addEventListener('click',()=>{audio();const r=workshop.claimLogin();if(!r.ok){toast(r.message);loginUI();return}
 sfx.pick();buzz(30);if(r.day===6)confetti();loginUI();
 $('loginSub').textContent='Hediyen alındı! +'+giftText(r.gift);refresh();eventCounter();if(!$('events').hidden)evBadge('calendar');planRemind();
 const day=$('loginDays').children[r.day];if(day&&FX())day.animate([{transform:'scale(1.18)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.3,1.6,.5,1)'});($('loginCal').open?$('loginClose'):$('loginSub')).focus({preventScroll:true})});
$('intro').addEventListener('click',enterMenu);
function confetti(box=$('cf')){
 if(!FX())return;
 box.replaceChildren();
 const count=box.id==='endConfetti'?44:70;
 for(let k=0;k<count;k++){const i=document.createElement('i');
  i.style.cssText=`left:${Math.random()*100}%;background:${COL[k%4]};--d:${rnd(1.8,3.4)}s;--w:${rnd(0,.8)}s;--dx:${rnd(-120,120)}px;--r:${rnd(360,1080)}deg;width:${rnd(7,12)}px`;box.append(i)}
 const first=box.firstChild;
 setTimeout(()=>{if(box.firstChild===first)box.replaceChildren()},4600)}
$('pz').addEventListener('click',pause);
$('res').addEventListener('click',()=>{$('pause').hidden=true;if(game.kind==='online')return;last=performance.now();if(saved==='ending'){state='ending'}else{state='count';stT=3;sfx.beep()}});
function confirmPauseAction(button){
 $('pauseActions').hidden=true;
 $('pauseConfirm').hidden=false;
 $('pauseAccept').textContent=button.textContent;
 $('pauseAccept').dataset.action=button.id;
 $('pauseWarn').textContent=game.kind==='league'&&button.id==='quit'?'Lig maçından çekilirsen yenilmiş sayılırsın ve LP kaybedersin.':'Bu maçtaki ilerlemen kaybolacak.';
 $('pauseCancel').focus({preventScroll:true});
}
/* ---------- Android geri tuşu ve geri hareketi ----------
   SavrulBackPlugin.java çağırır. true: oyun karşıladı; false: ana menü, uygulama arka plana geçer.
   Geri hiçbir zaman maçı bitirmez: maçta duraklatır, duraklatma ekranında oyuna döndürür. */
window.SavrulBack=()=>{
 const open=[...document.querySelectorAll('dialog[open]')],d=open.find(x=>x.contains(document.activeElement))||open.pop();
 if(d){if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true}
 if(window.SavrulIntro?.active){$('logoIntro').click();return true}
 if(state==='replay'){clipFinish();return true}
 if(!$('lay').hidden){$('layDone').click();return true}
 if(!$('pause').hidden){$($('pauseConfirm').hidden?'res':'pauseCancel').click();return true}
 // Lig serisinden ya da odadan çıkmak kayıptır; sonuç ekranında bunun için düğmeye basılması gerekir.
 if(!$('end').hidden){if(!ON&&!window.SavrulLeague?.active())$('menuB').click();return true}
 if(!$('set').hidden&&!$('guidePanel').hidden){guide(false);return true}
 const screen=SCREENS.find(id=>!$(id).hidden);
 if(screen&&screen!=='menu'){[...$(screen).querySelectorAll('.clay-back')].find(b=>!b.hidden)?.click();return true}
 pause();
 return state!=='menu'&&state!=='intro';
};
// Maç sürerken Android'e haber ver: kenardan çekiş geri sayılmasın. Maç bitince biraz bekle; parmak hâlâ kolda olabilir.
{const edge=window.Capacitor?.Plugins?.SavrulBack;
 if(edge?.play){let on=null,timer=0;
  const watch=()=>{const now=!$('lay').hidden||document.body.classList.contains('playing')&&$('pause').hidden;
   if(now===on)return;clearTimeout(timer);const first=on===null;on=now;
   timer=setTimeout(()=>edge.play({on:now}).catch(()=>{}),now||first?0:1500)};
  const seen=new MutationObserver(watch);seen.observe(document.body,{attributeFilter:['class']});
  for(const id of ['lay','pause'])seen.observe($(id),{attributeFilter:['hidden']});
  watch()}}
$('restart').addEventListener('click',()=>confirmPauseAction($('restart')));
$('quit').addEventListener('click',()=>confirmPauseAction($('quit')));
$('pauseCancel').addEventListener('click',()=>{
 $('pauseActions').hidden=false;
 $('pauseConfirm').hidden=true;
 $('res').focus({preventScroll:true});
});
$('pauseAccept').addEventListener('click',()=>{
 if($('pauseAccept').dataset.action==='restart'){
  if(!$('restart').hidden)startGame(game.kind,game.lvl);
  return;
 }
 if(game.kind==='online'){$('pause').hidden=true;onlineLeave();return}
 if(game.kind==='league')window.SavrulLeague?.leave();
 if(game.kind==='train'){backToAtelier();return}
 show('menu');
});
function backToAtelier(){audio();show('atelier');window.SavrulAtelier.open(cheer)}
for(const [id,toy] of Object.entries(WP)){
 const button=document.createElement('button');button.type='button';button.dataset.w=id;button.setAttribute('aria-label',toy.n);
 $('trainEnd').before(button);
}
$('trainBar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||game.kind!=='train')return;b.blur();
 if(b.dataset.w){const p=P[0];if(!p)return;p.wp0=b.dataset.w;equip(p,b.dataset.w);sfx.step();buzz(15);return}
 if(b.id==='trainEnd')backToAtelier()});
window.SavrulGame={train:o=>startGame('train',0,o),
 league:o=>startGame('league',0,o),level:x=>levelOf(x??(prog.xp||0)).l,inMenu:()=>state==='menu',toast:t=>toast(t),credit:(id,n)=>coinCredit(id,n),walletChanged:()=>refresh(),name:()=>onCfg.nm,tag:()=>rankTag(),
 maps:()=>MAPS.map((m,i)=>({i,n:m.n,bg:m.bg})),thumb:(el,bg)=>arenaThumb(el,bg)};
$('menuB').addEventListener('click',()=>{if(game&&game.kind==='league')window.SavrulLeague?.leave();show('menu')});
$('quick').addEventListener('click',()=>startGame('quick'));$('go').addEventListener('click',()=>startGame('custom'));
$('toCamp').addEventListener('click',()=>{audio();openBook()});$('toCustom').addEventListener('click',()=>{audio();show('custom')});
$('toSet').addEventListener('click',()=>{audio();guide(false);show('set')});
// Menüdeki sıralama kartı iki sayfa arasında geçer: Hamur Ligi ve KO Sıralaması. Seçim kayıtlı kalır.
const RANKS=window.SavrulLeague?[['Hamur Ligi','',()=>SavrulLeague.open()],['KO Sıralaması','ko',()=>SavrulRank.open(cfg.diff)]]:[['KO Sıralaması','ko',()=>SavrulRank.open(cfg.diff)]];
const rankAt=()=>RANKS[cfg.rk]?cfg.rk:0;
function lobbyRank(){const [n,k]=RANKS[rankAt()];if($('rankName').dataset.n!==n){$('rankName').dataset.n=n;$('rankName').textContent=n;$('rankScene').className='rank-scene '+k}rankTag();evenCards()}
// Uzun ad iki satıra düşünce iki kart da aynı boyda kalır (çeviri ve yazı tipi yerleştikten sonra ölçülür).
let evenT=0;function evenCards(){cancelAnimationFrame(evenT);evenT=requestAnimationFrame(()=>{evenT=requestAnimationFrame(()=>{const a=$('arenaName'),b=$('rankName');if($('menu').hidden)return;a.style.minHeight=b.style.minHeight='';const h=Math.max(a.offsetHeight,b.offsetHeight);a.style.minHeight=b.style.minHeight=h+'px'})})}
addEventListener('resize',evenCards);document.fonts?.ready.then(evenCards);new Image().src='assets/sc/kart-ko.webp';
function turnRank(dir){cfg.rk=(rankAt()+dir+RANKS.length)%RANKS.length;saveCfg();lobbyRank()}
$('rankPrev').onclick=()=>turnRank(-1);$('rankNext').onclick=()=>turnRank(1);
$('rankPrev').hidden=$('rankNext').hidden=RANKS.length<2;
$('toRank').addEventListener('click',()=>{audio();RANKS[rankAt()][2]()});
$('toRank').parentElement.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();turnRank(e.key==='ArrowLeft'?-1:1)});
// Menüdeki plakette bu haftaki son sıran (Türkiye saatiyle pazartesi yenilenir).
function rankTag(){const l=window.SavrulRank?.last,t=$('rankTag');if(!t)return;const d=new Date(Date.now()+108e5),ws=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-(d.getUTCDay()+6)%7)-108e5;
 if(RANKS[rankAt()][1]!=='ko'){const lg=window.SavrulLeague?.tag()||'Botlara karşı dereceli';t.textContent=lg;t.hidden=false;return}
 const ok=l&&l.week&&l.at>=ws&&!SavrulRank.off;t.textContent=ok?'#'+l.week.rank+' · '+SavrulRank.DIFF_N[l.diff]:'';t.hidden=!ok}
lobbyRank();$('toEvents').addEventListener('click',()=>{audio();show('events');eventPage('daily')});
$('toAtelier').addEventListener('click',()=>{
 show('atelier');window.SavrulAtelier.open(cheer);
 $('atelier').querySelector('[data-atelier-tab][aria-pressed=true]').focus({preventScroll:true});
});
function openLessons(finished){
 if(!finished&&firstGiftDay===today()){stat('first_tutorial_open');firstGiftDay=''}
 if(finished){hideAll();$('tutorial').hidden=false}
 else show('tutorial');
 arenaThumb($('lessonSky'),MAPS[0].bg);
 const appearance=workshop.character(0);
 const hat=!appearance&&unlocked().has(cfg.hat0)?HATS[cfg.hat0]:null;
 tutorial.open(finished,(g,size,frame,time,cheer)=>{
  if(appearance||!ok('chars')){
   workshopArt.paint(g,appearance||LOOK0,0,0,size,{frame,time,cheer,cheerTime:time});
   return;
  }
  const scale=size/(hat?78:57);
  g.scale(scale,scale);
  paintStock(g,0,frame,hat,CS);
 });
 $('lessonStart').onclick=()=>startGame(finished?'quick':'tut');
 $('lessonStart').focus({preventScroll:true});
}
$('toTut').addEventListener('click',()=>{audio();openLessons(false)});
$('lessonRetry').addEventListener('click',()=>startGame('tut'));
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('tutorial').hidden)show('menu');
});
$('mCoin').addEventListener('click',()=>openAtelierTab('coins'));
$('mProf').addEventListener('click',()=>{audio();openProfile()});
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>show('menu')));
$('walletHelp').addEventListener('click',()=>{audio();const d=$('walletInfo');d.showModal();d.scrollTop=0});
$('fs').addEventListener('click',async()=>{try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape').catch(()=>{})}else await document.exitFullscreen()}catch(e){$('fs').disabled=true;$('fs').title='Tam ekran desteklenmiyor'}});
$('sndB').addEventListener('click',()=>{cfg.music=cfg.music?0:1;cfg.sfx=cfg.music;saveCfg();if(cfg.music)audio();else musicStop();refresh()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(game.kind!=='online')pause()}else if(game.kind!=='online')last=performance.now()});
addEventListener('blur',clearInput);
$('force').addEventListener('click',()=>document.body.classList.add('force'));
$('editLay').addEventListener('click',()=>{hideAll();demo=false;buildMap(0);traps=[];P=[];tut=null;game.kind='quick';state='layout';cam.x=W/2;cam.y=H/2;cam.z=1;applyCam();$('lay').hidden=false});
$('layReset').addEventListener('click',()=>{cfg.lay=null;saveCfg()});
$('layDone').addEventListener('click',()=>{saveCfg();$('lay').hidden=true;show('set')});

/* ---------- menus ---------- */
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// arenas.webp: 5 × 3. The last tile (null) is the random arena preview.
const arenaTiles=['bg_sunset','bg_lake','bg_night','bg_meadow','bg_istanbul',
  'bg_cappadocia','bg_kyoto','bg_paris','bg_venice','bg_rio',
  'bg_cairo','bg_newyork','bg_iceland','bg_singapore',null];
function arenaThumb(el,bg){
 // The meadow has its own full-size clay scene outside the original atlas.
 const tile=bg==='bg_meadow'?-1:arenaTiles.indexOf(bg);
 // Yalnız resim değişsin: kazanılmamış kartın gri tonu (background-color) kalır.
 el.style.backgroundImage=tile<0?'url(assets/'+bg+'.webp)':'';el.style.backgroundSize=tile<0?'cover':'';
 el.style.backgroundPosition=tile<0?'center':(tile%5)*25+'% '+Math.floor(tile/5)*50+'%';
}
const randomMap={n:'Rastgele',bg:null};
function fillMapChoices(container){
 for(const [index,level] of [randomMap,...MAPS].entries()){
  const button=mk('button'),preview=mk('i','evscene');
  button.type='button';button.dataset.v=index-1;
  arenaThumb(preview,level.bg);
  button.append(preview,mk('span','',level===randomMap?'Rastgele harita':level.n));
  if(level.place)button.setAttribute('aria-label',level.n+' · '+level.place);
  container.append(button);
 }
}
fillMapChoices($('map-options'));
fillMapChoices($('onMapOptions'));
function mapPreview(){
 const level=MAPS[cfg.map]||randomMap;
 arenaThumb($('mapScene'),level.bg);
 $('mapName').textContent=level.n;
 if(level.place)$('mapName').append(mk('small','',level.place));
 const ev=MAPS[cfg.map]?actions.events[level.bg]:null;
 const info=mk('em','map-ev',cfg.ev===0?'Harita olayı kapalı':ev?'Olay: '+ev[1]:'Her haritanın kendi olayı var');
 if(level.po)info.append(' · ',mk('span','','Kaçış portalı var'));
 $('mapName').append(info);
 const own=LOOT.BY_MAP[level.bg],box=$('mapPlus');box.hidden=!own||!MAPS[cfg.map];
 if(!box.hidden){const h=(SavrulHazards.LIST[level.bg]||[])[0];box.classList.toggle('off',cfg.ev===0);box.replaceChildren(...[['Tuzak',SavrulHazards.NAME[level.bg],h?h.art:'sifa'],['Sandık',LOOT.ITEM[own].n,own]].map(([a,b,art])=>{const s=mk('span','map-plus-i'),im=mk('img');im.src='assets/haz/'+art+'.webp';im.alt='';const t=mk('span');t.append(mk('small','',a),mk('b','',b));s.append(im,t);return s}))}
}
// The lobby and custom match share the same saved selection, including Random.
function lobbyArena(){
 const level=MAPS[cfg.map]||randomMap;
 const src=(level===randomMap||level.bg==='bg_cappadocia')?'assets/sc/valley.webp':requestAsset(level.bg).src;
 if($('lobbySky').getAttribute('src')!==src)$('lobbySky').src=src;
 // Compare with the source name: the language layer may have translated the visible text.
 if($('arenaName').dataset.n!==level.n){
  $('arenaName').dataset.n=level.n;$('arenaName').textContent=level.n;
  arenaThumb($('arenaScene'),level.bg);evenCards();
 }
}
function turnArena(dir){
 const count=MAPS.length+1;
 cfg.map=(cfg.map+1+dir+count)%count-1;
 saveCfg();lobbyArena();paintQuick();
}
$('arenaPrev').onclick=()=>turnArena(-1);
$('arenaNext').onclick=()=>turnArena(1);
$('arenaCard').onclick=()=>{audio();show('custom');mapPicker(true,'lobby')};
$('arenaCard').parentElement.addEventListener('keydown',e=>{
 if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
 e.preventDefault();turnArena(e.key==='ArrowLeft'?-1:1);
});
$('lobbyEdit').onclick=()=>openAtelierTab('character');
const logo=$('lobbyLogo');
logo.addEventListener('click',()=>{
 if(logo.classList.contains('punch'))return;
 audio();
 logo.classList.add('punch');
});
logo.addEventListener('animationstart',e=>{
 if(e.animationName!=='logo-flash'||$('menu').hidden)return;
 if(cfg.sfx){snd(420,105,.16,'triangle',.12,true);snd(175,630,.32,'sine',.06,true)}
 buzz(12);
});
function finishLogoHit(e){
 if(e.animationName==='logo-glove'||(RM&&e.animationName==='logo-flash'))logo.classList.remove('punch');
}
logo.addEventListener('animationend',finishLogoHit);
logo.addEventListener('animationcancel',finishLogoHit);
$('lobbyHero').onclick=()=>{
 const hero=$('lobbyHero');
 if(!RM&&!cfg.saver)hero.classList.add('hop');
 buzz(10);
};
$('lobbyHero').addEventListener('animationend',e=>{
 if(e.animationName==='lobby-hop')$('lobbyHero').classList.remove('hop');
});
// Keep the textured portrait cached. Only the transparent accessory layer moves.
let lobbyOrbit=null;
function drawLobbyOrbit(time){
 const {g,character,head,size}=lobbyOrbit;
 const s=g.canvas.width;
 g.clearRect(0,0,s,s);
 workshopArt.drawOrbit(g,character,s*.5,s*head,s*size,time);
}
function lobbyPlayer(){
 const character=workshop.character(0),cv=$('lobbyAvatar'),orbit=$('lobbyOrbit');
 $('menu').classList.toggle('quiet',!!cfg.saver);
 $('lobbyHero').classList.remove('hop');
 lobbyOrbit=null;
 orbit.hidden=!workshopArt.hasOrbit(character);
 cv.hidden=!character;
 $('lobbyMascot').hidden=!!character;
 if(!character)return;
 const g=cv.getContext('2d'),s=cv.width;
 const tall=character.ears==='bunny'||['crown','halo','beanie','sunhat'].includes(character.accessory)||character.hair!=='none';
 const size=orbit.hidden ? (character.accessory==='wizard' ? .55 : tall ? .63 : .78) :
   .93/(workshopArt.headHeight(character)+workshopArt.orbitHeight);
 g.clearRect(0,0,s,s);
 const head=workshopArt.paint(g,character,s*.5,s*.96,s*size,{yaw:.34})/s;
 if(!orbit.hidden){
  lobbyOrbit={g:orbit.getContext('2d'),character,head,size};
  drawLobbyOrbit(FX()?performance.now()/1000:0);
 }
}
let pickerSource=null;
function mapPicker(open,source){
 if(open)pickerSource=source;
 $('matchOptions').hidden=open;
 $('custom').querySelector('[data-back]').hidden=open;
 $('map-options').hidden=$('mapClose').hidden=!open;
 $('matchTitle').textContent=open?'Harita Seç':'Özel Maç';
 $('mapPick').setAttribute('aria-expanded',String(open));
 if(!open&&pickerSource==='lobby'){
  pickerSource=null;show('menu');$('arenaCard').focus({preventScroll:true});return;
 }
 const focus=open?($('map-options').querySelector('.on')||$('mapClose')):$('mapPick');
 focus.focus({preventScroll:true});
}
$('mapPick').onclick=()=>mapPicker(true);
$('mapClose').onclick=()=>mapPicker(false);
function guide(open){
 $('guidePanel').hidden=!open;
 $('settingsGrid').hidden=open;
 $('setGuide').setAttribute('aria-expanded',String(open));
 $('setGuide').textContent=open?'Ayarlara dön':'Nasıl Oynanır?';$('setTitle').textContent=open?'Nasıl Oynanır?':'Ayarlar';
 if(open)guideTab('move');
}
// Rehber sekmeleri; harita sayfası tuzak ve sandık listesinden kurulur.
function guideTab(id){
 for(const b of document.querySelectorAll('[data-guide]')){const on=b.dataset.guide===id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
 for(const q of document.querySelectorAll('[data-page]')){q.hidden=q.dataset.page!==id;if(!q.hidden)q.scrollTop=0}
 const box=document.querySelector('[data-page=maps]');if(id!=='maps'||box.childElementCount)return;
 const pic=n=>{const im=mk('img');im.src='assets/haz/'+n+'.webp';im.alt='';im.loading='lazy';return im};
 box.append(mk('p','guide-lead','Her haritanın kendi tuzağı ve özel sandığı var. Hızlı, özel ve çevrimiçi maçlarda açılır.'),...MAPS.map(m=>{
  const c=mk('article'),h=(SavrulHazards.LIST[m.bg]||[])[0],own=LOOT.BY_MAP[m.bg],I=LOOT.ITEM[own],th=mk('i','evscene');arenaThumb(th,m.bg);
  const row=(im,a,b,x)=>{const r=mk('p'),t=mk('span');t.append(mk('small','',a),mk('b','',b));if(x)t.append(mk('em','',x));r.append(pic(im),t);return r};
  const top=mk('div','guide-map');top.append(th,mk('h3','',m.n));c.append(top,row(h?h.art:'sifa','Tuzak',SavrulHazards.NAME[m.bg]),row(own,'Özel sandık',I.n,I.d));return c}))}
for(const b of document.querySelectorAll('[data-guide]'))b.onclick=()=>guideTab(b.dataset.guide);
$('setGuide').onclick=()=>guide($('guidePanel').hidden);
addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(!$('custom').hidden&&!$('map-options').hidden)mapPicker(false);
 if(!$('online').hidden&&!$('onMapOptions').hidden)onlineMaps(false);
 if(!$('set').hidden&&!$('guidePanel').hidden)guide(false);
});
document.querySelectorAll('.seg[data-key]').forEach(el=>{const key=el.dataset.key,num='num' in el.dataset;
 el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{cfg[key]=num?+b.dataset.v:b.dataset.v;saveCfg();
  if(key==='saver')resize();
  if(key==='stats')window.SavrulStats?.setShare(cfg.stats);
  if(key==='notif'){if(cfg.notif)askRemind();else stopRemind()}
  if(key==='music'){if(cfg.music)audio();else musicStop()}
  refresh();
  if(key==='map')mapPicker(false);
 }))});
function hatUI(id,key){const el=$(id),un=unlocked();el.textContent='';[-1,...HATS.keys()].forEach(k=>{const b=document.createElement('button');b.type='button';
  b.setAttribute('aria-label',k<0?'Şapka yok':HATS[k].t+(un.has(k)?'':' (kilitli)'));
  if(k<0)b.append(mk('i','none'));else{const im=document.createElement('img');im.src='assets/hat_'+HATS[k].n+'.webp';im.alt='';b.append(im);
   if(!un.has(k)){b.disabled=true;const l=document.createElement('img');l.src='assets/lock.webp';l.alt='';l.className='lk';b.append(l)}}
  b.classList.toggle('on',cfg[key]===k);b.setAttribute('aria-pressed',String(cfg[key]===k));b.addEventListener('click',()=>{cfg[key]=k;saveCfg();refresh()});el.append(b)})}
let selLv=null,flipping=false;
function levelsUI(){
 if($('camp').hidden)return;
 const el=$('levels'),completed=Math.min(prog.camp,CAMP.length);
 if(selLv==null)selLv=Math.min(completed,CAMP.length-1);
 const refocus=el.contains(document.activeElement);
 el.replaceChildren();
 CAMP.forEach((L,i)=>{
  const done=i<completed,lock=i>completed,selected=i===selLv;
  const b=mk('button','ltab'+(done?' done':lock?' lock':' current'));
  b.type='button';b.id='chapter-'+i;b.tabIndex=selected?0:-1;
  b.setAttribute('role','tab');b.setAttribute('aria-selected',String(selected));b.setAttribute('aria-controls','book');
  const sm=starsOf(i);
  b.setAttribute('aria-label','Bölüm '+(i+1)+' · '+L.n+(lock?' · kilitli':done?' · geçildi · '+starCount(sm)+'/3 yıldız':''));
  b.append(mk('span','',i+1));
  if(done){const st=mk('span','tst');st.setAttribute('aria-hidden','true');for(let k=0;k<3;k++)st.append(mk('i',sm>>k&1?'on':''));b.append(st)}
  if(lock)b.append(EVI('lock'));
  b.addEventListener('click',()=>turn(i));
  el.append(b);
 });
 $('book').setAttribute('aria-labelledby','chapter-'+selLv);
 if(refocus)el.children[selLv].focus({preventScroll:true});
 $('bookCount').textContent=completed+'/'+CAMP.length;
 $('bookCount').setAttribute('aria-label',completed+' / '+CAMP.length+' bölüm tamamlandı');
 $('cvProg').textContent=completed+' / '+CAMP.length+' bölüm';
 lvInfo();
}
const LOOK0={body:'red',eyes:'round',ears:'none',mouth:'smile',motion:'normal',accessory:'none',cheer:'none',hair:'none'};
const BOT_LOOKS=[{body:'blue',eyes:'wide',mouth:'grin',accessory:'beanie'},{body:'green',ears:'round',accessory:'glasses',hair:'tuft'},{body:'purple',eyes:'sleepy',mouth:'surprise',accessory:'crown'},
 {body:'mango',ears:'bunny',accessory:'scarf'},{body:'pumpkin',eyes:'wide',accessory:'wizard'},{body:'lagoon',mouth:'grin',accessory:'sunhat'}].map(o=>({...LOOK0,...o}));
const botLook=(i,k)=>BOT_LOOKS[(i+k)%BOT_LOOKS.length];
function clayChar(g,a,x,y,s,flip){g.save();if(flip){g.translate(x,0);g.scale(-1,1);g.translate(-x,0)}
 s=Math.min(s,(y-3)/(workshopArt.headHeight(a)+(workshopArt.hasOrbit(a)?workshopArt.orbitHeight:0)));
 g.fillStyle='#2a211833';g.beginPath();g.ellipse(x,y,s*.42,s*.07,0,0,7);g.fill();
 try{workshopArt.paint(g,a,x,y,s,{frame:0,time:0,yaw:.35,orbit:true})}catch(e){}g.restore()}
/* A photo uses the same scene, ground profile and player look as the game. */
function drawPhoto(cv,i){
 const w=cv.clientWidth,h=cv.clientHeight;
 if(!w||!h||!cv.isConnected||i!==selLv||$('camp').hidden)return;
 const scale=Math.min(2,devicePixelRatio||1),L=CAMP[i],map=MAPS[L.map];
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
 const g=cv.getContext('2d');
 g.scale(scale,scale);
 const k=w/620,ground=terrain.prepare({x:-22,y:h*.85/k,w:664},map.bg,0);
 g.save();g.scale(k,k);
 drawPlat(ground,g);
 g.restore();
 const bots=L.bots,ch=Math.min(h*.5,w*.235);
 const stand=(actor,x,size,flip)=>clayChar(g,actor,x*w,terrain.height(ground,x*w/k)*k+ch*.035,size,flip);
 const left=bots===3 ? .18 : map.bg==='bg_meadow' ? .44 : .19;
 stand(workshop.character(0)||LOOK0,left,ch,false);
 for(let b=0;b<bots;b++){
  const x=bots===1 ? .79 : bots===2 ? .59+b*.245 : .46+b*.205;
  stand(botLook(i,b),x,ch*(bots===3 ? .82 : .94),true);
 }
}
function lvInfo(){
 const i=selLv,L=CAMP[i],done=i<prog.camp,lock=i>prog.camp,map=MAPS[L.map];
 const A=$('lvArt'),T=$('lvInfo');
 const ch=mk('div','chap');
 ch.append(mk('span','bn','Bölüm '+(i+1)),mk('h3','ttl',L.n));
 const ph=mk('div','photo'),scene=mk('div','camp-scene'),bg=mk('i','evscene'),cv=mk('canvas');
 scene.dataset.bg=map.bg;
 arenaThumb(bg,map.bg);
 scene.setAttribute('aria-hidden','true');
 scene.append(bg,cv);
 if(done)scene.append(mk('span','stamp','✓ Geçildi'));
 const loc=mk('div','loc');
 loc.append(EVI('assets/sc/pin.webp'),map.n);
 const nav=dir=>{
  const b=mk('button','pgbtn',dir<0?'‹':'›');
  b.type='button';b.disabled=dir<0?i===0:i===CAMP.length-1;
  b.setAttribute('aria-label',dir<0?'Önceki bölüm':'Sonraki bölüm');
  b.onclick=()=>turn(i+dir);
  return b;
 };
 ph.append(scene,nav(-1),loc,nav(1));
 A.replaceChildren(ch,ph);
 const heading=mk('h3','gh');
 heading.append(EVI('target'),'Görev');
 const desc=mk('p','gd',L.d),rules=mk('ul','rules');
 function stat(icon,text){
  const item=mk('li');
  item.append(icon,text);
  rules.append(item);
 }
 stat(mk('i','clay-icon bot'),L.rule==='team'?'2’ye 2':L.bots+' rakip');
 stat(mk('i','clay-icon heart'),L.rule==='hill'||L.rule==='coin'?'Sınırsız can':(L.lives||3)+' can');
 const bars=mk('i','bars difficulty-'+L.diff);
 bars.setAttribute('aria-hidden','true');
 for(let n=0;n<3;n++)bars.append(mk('i',n<=L.diff?'on':''));
 stat(bars,['Kolay','Orta','Zor'][L.diff]);
 const prize=mk('div','camp-prize'),coins=mk('span');
 prize.setAttribute('role','group');
 prize.setAttribute('aria-label',done?'Tekrar kazanma bonusu':'Bölüm ödülü');
 coins.append(EVI('coin'),'+'+campBonus(!done)+' Hamur Coin');
 prize.append(coins);
 if(L.reward!=null){
  const hat=HATS[L.reward],badge=mk('span');
  badge.append(EVI('assets/hat_'+hat.n+'.webp'),(done?'✓ ':'')+hat.t);
  prize.append(badge);
 }
 const go=mk('button','clay-play',lock?'Önce '+i+'. bölümü geç':done?'Tekrar oyna':'Oyna');
 go.type='button';go.disabled=lock;
 if(lock)go.prepend(EVI('lock'));
 go.onclick=()=>{if(i<=prog.camp&&!flipping&&!bookBusy)startGame('camp',i)};
 const goals=mk('ul','goals'),sm=starsOf(i);goals.setAttribute('aria-label','Yıldız hedefleri');
 ['Kazan',...(L.g||[]).map(goalText)].forEach((t,k)=>{const on=!!(sm>>k&1),li=mk('li',on?'on':'');li.append(mk('i','star'),mk('span','',t));
  li.setAttribute('aria-label',t+(on?', alındı':''));goals.append(li)});
 T.replaceChildren(heading,desc,rules,goals,prize,go);
 drawPhoto(cv,i);
}
const flat=()=>RM;let vert=false;
function fitBook(){
 vert=matchMedia('(max-aspect-ratio: 4/5)').matches;
 $('camp').classList.toggle('vert',vert);
 const cv=$('lvArt').querySelector('canvas');
 if(cv)drawPhoto(cv,selLv);
}
addEventListener('resize',()=>{if(!$('camp').hidden)fitBook()});
function ghost(pg,cls){const c=pg.cloneNode(true);{const a=pg.querySelectorAll('canvas'),b=c.querySelectorAll('canvas');a.forEach((x,k)=>{const y=b[k];if(!y||!x.width)return;y.width=x.width;y.height=x.height;try{y.getContext('2d').drawImage(x,0,0)}catch(e){}})}c.removeAttribute('id');c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.setAttribute('aria-hidden','true');c.inert=true;if(cls)c.classList.add(cls);return c}
function place(el,pg){Object.assign(el.style,{left:pg.offsetLeft+'px',top:pg.offsetTop+'px',width:pg.offsetWidth+'px',height:pg.offsetHeight+'px'})}
function turn(to){if(bookBusy||flipping||to===selLv||to<0||to>=CAMP.length)return;audio();
 const book=$('book'),fw=to>selLv;if(flat()||!book.offsetWidth||!book.animate){selLv=to;levelsUI();return}
 const A=$('lvArt'),T=$('lvInfo'),mv=fw?T:A,st=fw?A:T,oldMv=ghost(mv),oldSt=ghost(st);
 selLv=to;levelsUI();const nb=ghost(st,'bk');
 const leaf=mk('div','leaf'),g=mk('div','ghost'),sh=mk('i','shade');place(leaf,mv);place(g,st);g.append(oldSt);
 const gap=vert?(T.offsetTop-A.offsetTop-A.offsetHeight)/2:(T.offsetLeft-A.offsetLeft-A.offsetWidth)/2;
 leaf.style.transformOrigin=vert?(fw?'50% '+(-gap)+'px':'50% calc(100% + '+gap+'px)'):(fw?(-gap)+'px 50%':'calc(100% + '+gap+'px) 50%');leaf.append(oldMv,nb,sh);book.append(g,leaf);flipping=true;
 const R=vert?'rotateX':'rotateY',d=(fw?-1:1)*(vert?-1:1);
 const an=leaf.animate([{transform:'perspective(1800px) '+R+'(0deg)'},{transform:'perspective(1800px) '+R+'('+90*d+'deg) translateZ(1px)',offset:.5},{transform:'perspective(1800px) '+R+'('+180*d+'deg)'}],{duration:420,easing:'cubic-bezier(.45,.05,.4,1)'});
 sh.animate([{opacity:0},{opacity:1},{opacity:0}],{duration:420});
 an.onfinish=an.oncancel=()=>{leaf.remove();g.remove();flipping=false}}
let bookBusy=false;
function bookAnim(open){const w=$('bwrap'),c=$('cover'),b=$('book');
 if(flat()||!w.animate){c.style.display='none';w.classList.remove('shut');return Promise.resolve()}
 bookBusy=true;c.style.display='';w.classList.add('shut');
 const inner=c.querySelector('.cvb'),leaf=ghost(b);place(leaf,b);inner.replaceChildren(leaf);
 const N=12,ck=[],bk=[];
 for(let k=0;k<=N;k++){const t=k/N,ang=180*t,ext=Math.max(0,-Math.cos(ang*Math.PI/180)),cut='calc('+(50-50*ext)+'% - '+(ext>0?2:0)+'px)';
  ck.push({transform:'perspective(2200px) '+(vert?'rotateX('+ang+'deg)':'rotateY('+(-ang)+'deg)'),offset:t});
  bk.push({clipPath:vert?'inset('+cut+' -60px -60px -60px)':'inset(-60px -60px -60px '+cut+')',offset:t})}
 if(!open){ck.reverse().forEach((f,k)=>f.offset=k/N);bk.reverse().forEach((f,k)=>f.offset=k/N)}
 const o={duration:open?440:320,easing:'cubic-bezier(.5,.05,.35,1)',fill:'both'},sh=vert?'translateY(-25%)':'translateX(-25%)';
 const sl=w.animate(open?[{transform:sh+' translateY(30px) scale(.86)',opacity:0,offset:0},{transform:sh+' scale(.96)',opacity:1,offset:.3},{transform:'none',opacity:1}]
  :[{transform:'none',opacity:1},{transform:sh+' scale(.96)',opacity:1,offset:.75},{transform:sh+' translateY(30px) scale(.86)',opacity:0}],{duration:open?570:400,easing:'ease-in-out',fill:'both'});
 const del=open?120:0,ca=c.animate(ck,{...o,delay:del}),ba=b.animate(bk,{...o,delay:del});
 return sl.finished.then(()=>{if(open){c.style.display='none';inner.replaceChildren();w.classList.remove('shut');ca.cancel();ba.cancel();sl.cancel()}bookBusy=false}).catch(()=>{bookBusy=false})}
function openBook(){if(bookBusy)return;selLv=null;fitBook();show('camp');bookAnim(true)}
function closeBook(){if(bookBusy)return;if(flat()){show('menu');return}bookAnim(false).then(()=>{show('menu');const w=$('bwrap');w.getAnimations().forEach(a=>a.cancel());$('cover').getAnimations().forEach(a=>a.cancel());$('book').getAnimations().forEach(a=>a.cancel())})}
{let sx=null,sy=0;const bk=$('book');bk.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});
 bk.addEventListener('pointercancel',()=>{sx=null});
 bk.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)turn(selLv+(dx<0?1:-1))});
 addEventListener('keydown',e=>{if($('camp').hidden||bookBusy)return;if(e.code==='Escape'){closeBook();return}
  const nav={ArrowRight:selLv+1,ArrowLeft:selLv-1,Home:0,End:CAMP.length-1};
  if(Object.hasOwn(nav,e.code)){e.preventDefault();turn(nav[e.code])}});
 $('campBack').addEventListener('click',()=>{audio();closeBook()})}
const EVI=n=>{const e=mk('img');e.src=n.includes('/')?n:'assets/ev/'+n+'.webp';e.alt='';return e};
const DICON={win:'trophy_s',win_hard:'bot',win_timed:'trophy_s',flawless:'boot',online:'globe',play:'bot',camp:'trophy_s',ko_rocket:'rocket',ko_glove:'assets/w_glove.webp',ko_smg:'assets/w_smg.webp',
 ko_shot:'assets/w_shot.webp',ko_pistol:'assets/w_pistol.webp',ko:'target',multi:'star',ko_air:'star',dmg150:'target',crate:'assets/crate.webp',dj:'boot'};
const BICON={win:'trophy',triple:'star',perfect:'boot',world:'globe'};
function evBar(v,n,name,label){const b=mk('div','evbar'),f=mk('i');f.style.width=Math.min(100,v/n*100)+'%';b.append(f);
 b.setAttribute('aria-label',name);if(label)b.append(mk('span','',label));
 b.setAttribute('role','progressbar');b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax',String(n));b.setAttribute('aria-valuenow',String(Math.min(v,n)));return b}
const evCoin=()=>mk('i','prize-art prize-coin');
// Ödül: simge ve miktar. kind: 'coin' ya da 'clay'.
function evRw(n,kind='coin'){const s=mk('span','evrw '+kind);s.append(kind==='clay'?EVI('clay'):evCoin(),'+'+n);return s}
function evHead(title,sub,...right){const h=mk('div','evh'),t=mk('div','evt');t.append(mk('h3','',title));if(sub)t.append(mk('span','evsub',sub));h.append(t,...right);return h}
/* Sayfa okları. Sayfa yeniden çizilince odak aynı okta kalır. */
function evPager(page,max,turn){const p=mk('div','evpg');
 const arrow=(d,label)=>{const b=mk('button','evar'+(d<0?' prev':''));b.type='button';b.setAttribute('aria-label',label);
  b.onclick=()=>{audio();const box=p.closest('.evpane');turn(d);box.querySelector('.evar'+(d<0?'.prev':':not(.prev)'))?.focus({preventScroll:true})};return b};
 p.append(arrow(-1,'Önceki sayfa'),mk('b','',page+1+' / '+max),arrow(1,'Sonraki sayfa'));return p}
const evTurn=(page,d,max)=>(page+d+max)%max;
// Bakiye: Atölye ve Profil'deki hamur etiketleriyle aynı görünür.
function evBadge(tab){const b=$('evBadge'),n=workshop.album().clay,c=workshop.coins().toLocaleString('tr-TR');
 const pill=(cls,label,...kids)=>{const o=mk('output',cls);o.setAttribute('aria-label',label);o.append(...kids);return o};
 const list=[pill('hc-pill',c+' Hamur Coin',evCoin(),c)];if(tab==='season')list.unshift(pill('clay-pill',n+' hamur',String(n)));
 b.replaceChildren(...list)}
// Tablette iki sıra kart sığar.
const ARENA_TALL=matchMedia('(min-aspect-ratio: 11/10) and (max-aspect-ratio: 77/50)'),arenaPer=()=>ARENA_TALL.matches?10:5;let albumPage=0;
function albumUI(){const book=workshop.album(),box=$('albumContent'),per=arenaPer(),max=Math.ceil(MAPS.length/per);albumPage=Math.min(albumPage,max-1);
 const cards=mk('div','evlands');
 MAPS.slice(albumPage*per,(albumPage+1)*per).forEach((level,k)=>{const index=albumPage*per+k,won=book.cards.includes(level.bg),it=mk('button','evland'+(won?' won':''));it.type='button';
  const im=mk('i','evscene'),ph=mk('span','evph');arenaThumb(im,level.bg);ph.append(im);it.append(ph,mk('b','',level.n));if(won)it.append(mk('i','evck'));
  it.setAttribute('aria-label',level.n+(won?' · toplandı':' · toplanmadı')+' · Özel maçta seç');
  it.onclick=()=>{audio();cfg.map=index;cfg.mode='ai';saveCfg();show('custom')};cards.append(it)});
 box.replaceChildren(evHead('Arena kartları',book.cards.length+' / '+MAPS.length+' kart',evPager(albumPage,max,albumTurn)),
  cards,mk('p','evtip',book.cards.length>=MAPS.length?'Tüm kartları topladın! Haritayı seçmek için karta dokun.':'Kartı kazanmak için arenada bir maç tamamla.'))}
function albumTurn(d){albumPage=evTurn(albumPage,d,Math.ceil(MAPS.length/arenaPer()));albumUI()}
ARENA_TALL.addEventListener?.('change',()=>{if(!$('events').hidden&&!$('albumContent').hidden)albumUI()});
function seasonUI(){const book=workshop.album(),box=$('seasonContent'),goals=workshop.milestones,last=goals[goals.length-1],n=book.matches,goal=goals.find(g=>n<g);
 const month=new Date().toLocaleDateString('tr-TR',{month:'long'}).replace(/^./,c=>c.toLocaleUpperCase('tr-TR'));
 const rule=mk('div','evrule');rule.append(EVI('clay'),mk('span','','Her maç +1 hamur'));
 const trail=mk('div','evtrail'),say=mk('div','evgoal'),line=mk('div','evline'),fill=mk('i','evfill');
 say.append(mk('h4','',goal?goal-n+' maç daha oyna':'Tüm hedefler tamam!'),mk('span','',goal?goal+'. maçta +3 hamur kazan.':'Yeni hedefler gelecek ay başlar.'));
 fill.style.width=Math.min(100,n/last*100)+'%';line.append(fill);
 line.setAttribute('role','progressbar');line.setAttribute('aria-label','Sezon hedefi');line.setAttribute('aria-valuemin','0');line.setAttribute('aria-valuemax',String(last));line.setAttribute('aria-valuenow',String(Math.min(n,last)));
 for(const g of goals){const done=n>=g,s=mk('div','evstop'+(done?' ok':''));s.style.left=g/last*100+'%';s.append(done?mk('i','evck'):EVI('clay'),mk('b','',g+' maç'));line.append(s)}
 trail.append(say,line);
 const all=mk('button','evach','Başarımlar');all.type='button';all.onclick=()=>{audio();openAch('season')};
 const medals=mk('div','evmedals');
 for(const badge of workshop.badges){const done=book.badges.includes(badge.id),c=mk('div','evmedal'+(done?' ok':'')),pic=mk('div','evmp');
  pic.append(EVI(BICON[badge.id]||'star'));if(done)pic.append(mk('i','evck'));else if(badge.id==='world')pic.append(mk('small','',Math.min(15,book.cards.length)+' / 15'));
  c.append(pic,mk('b','',badge.name));c.setAttribute('role','img');c.setAttribute('aria-label',badge.name+(done?', kazanıldı':''));medals.append(c)}
 const h2=evHead('Rozetler','Her yeni rozet +2 hamur',all);h2.classList.add('sub');
 box.replaceChildren(evHead(month+' sezonu',n+' maç oynadın',rule),trail,h2,medals)}
function calendarUI(){const n=[today(),yesterday()].includes(prog.streak.last)?prog.streak.n:0;
 $('calendarContent').replaceChildren(evHead('Günlük hediyeler','',...(n?[mk('span','evsub','Görev serisi: '+n+' gün')]:[])),$('loginPanel'));loginUI()}
/* ---------- Hamur Kartı ---------- */
function cardItem(r){if(!r.part)return null;return r.part==='skin'?workshop.skins.find(i=>i.id===r.id):workshop.parts.body.items.find(i=>i.id===r.id)}
function cardIcon(r){const it=cardItem(r);
 if(r.part==='body'){const cv=mk('canvas');cv.width=cv.height=96;workshopArt.clay(cv.getContext('2d'),48,50,44,41,it.color,0,true,workshopArt.PATTERNS[r.id]?r.id:null);return cv}
 if(r.part==='skin'){const im=EVI('assets/w_rocket.webp');im.className='skin';im.style.filter=workshop.filters[r.id]||'none';return im}
 return r.coins?evCoin():EVI('clay')}
function cardLabel(r){const it=cardItem(r);return it?it.name:'+'+(r.coins||r.clay)}
function cardSay(r){const it=cardItem(r);return it?(r.part==='skin'?it.name+' kaplama':it.name+' hamuru'):r.coins?r.coins+' Hamur Coin':r.clay+' hamur'}
const CARD_PAGE=5;let cardBuyArm=0,cardPage=0,cardShop=null,cardShopBusy=false;
/* Altın Kartın mağaza ürünü (yalnız mobil uygulamada, RevenueCat ayarlıysa) */
function cardShopLoad(){const st=window.SavrulCoinStore;if(cardShop||!st?.canPurchase)return;cardShop='loading';
 st.products().then(list=>{cardShop=list.find(p=>p.identifier===st.cardProduct&&p.priceString?.trim())||'none'}).catch(()=>{cardShop=null})
  .finally(()=>{if(!$('cardContent').hidden)cardUI(true)})}
function cardCash(){const st=window.SavrulCoinStore;if(!st?.canPurchase)return null;cardShopLoad();
 const b=mk('button','evgold cash');b.type='button';const ok=cardShop&&typeof cardShop==='object';
 b.append(mk('span','',cardShopBusy?'Bekleniyor…':ok?'Hemen al · '+cardShop.priceString:cardShop==='loading'?'Fiyat yükleniyor…':'Mağazada yok'));
 b.disabled=!ok||cardShopBusy;b.setAttribute('aria-label',ok?'Altın Kartı '+cardShop.priceString+' karşılığında satın al':'Altın Kart mağazada şu an yok');
 b.onclick=async()=>{audio();if(cardShopBusy)return;cardShopBusy=true;cardUI(true);
  try{const r=await st.buyCard(cardShop);
   if(r){const n=workshop.card().ready;toast('Altın Kart açıldı!'+(n?' '+n+' ödül seni bekliyor.':''));sfx.pick();buzz(40);confetti()}
   else if(r===false)toast('Satın alma tamamlanmadı.')}
  catch(err){toast(err?.message||'Satın alma şu anda yapılamadı.')}
  finally{cardShopBusy=false;cardUI(true);evBadge('card');eventCounter()}};
 return b}
function cardGot(list){const it=list.map(g=>g.dupe?cardSay(g.dupe)+' sende vardı: +'+g.coins+' Hamur Coin':cardSay(g));
 toast(it.length>2?it.length+' ödül alındı: '+it.slice(0,2).join(', ')+'…':'Alındı: '+it.join(', '));sfx.pick();buzz(25);
 if(list.some(g=>g.part||g.dupe)||list.length>2)confetti()}
function cardUI(keep){const c=workshop.card(),box=$('cardContent'),max=Math.ceil(c.tiers/CARD_PAGE),full=c.tier>=c.tiers;
 // Açılışta alınabilir ilk ödülün, yoksa sıradaki kademenin sayfası gelir.
 if(!keep){let first=0;for(let t=1;t<=c.tier&&!first;t++)if(!c.free.includes(t)||c.gold&&!c.goldClaimed.includes(t))first=t;
  cardPage=Math.floor(((first||Math.min(c.tiers,c.tier+1))-1)/CARD_PAGE)}
 const month=new Date().toLocaleDateString('tr-TR',{month:'long'}).replace(/^./,ch=>ch.toLocaleUpperCase('tr-TR')),armed=!c.gold&&Date.now()-cardBuyArm<4000,right=[];
 if(c.gold){const g=mk('div','evgold on');g.append(mk('span','','Altın Kart açık'),mk('i','evck'));right.push(g)}
 else{const cash=cardCash();if(cash)right.push(cash);
  const g=mk('button','evgold');g.type='button';g.append(mk('span','',armed?'Onayla':'Altın Kart'),evCoin(),mk('b','',String(c.price)));
  g.setAttribute('aria-label',armed?'Altın Kartı '+c.price+' Hamur Coin ile almayı onayla':'Altın Kartı aç, '+c.price+' Hamur Coin');
  if(armed)g.classList.add('armed');
  g.onclick=()=>{audio();if(workshop.coins()<c.price){toast('Altın Kart için '+(c.price-workshop.coins())+' Hamur Coin daha gerekiyor.');openAtelierTab('coins');return}
   if(Date.now()-cardBuyArm>=4000){cardBuyArm=Date.now();cardUI(true);$('cardContent').querySelector('.armed')?.focus({preventScroll:true});setTimeout(()=>{if(!$('cardContent').hidden&&Date.now()-cardBuyArm>=4000)cardUI(true)},4100);return}
   cardBuyArm=0;const r=workshop.buyCard();if(!r.ok){toast(r.message);cardUI(true);return}
   const n=workshop.card().ready;toast('Altın Kart açıldı!'+(n?' '+n+' ödül seni bekliyor.':''));sfx.pick();buzz(40);confetti();cardUI(true);evBadge('card');eventCounter()};
  right.push(g)}
 const acts=mk('div','evacts');acts.append(...right);
 const pr=mk('div','evprog'),row=mk('div','evsplit');
 row.append(mk('b','',full?'Kart tamam!':c.tier?c.tier+1+'. kademeye '+(c.step-c.into)+' puan kaldı':'İlk kademeye '+(c.step-c.into)+' puan kaldı'),mk('span','',full?c.tiers+' / '+c.tiers+' kademe':c.into+' / '+c.step+' puan'));
 pr.append(row,evBar(full?1:c.into,full?1:c.step,'Sonraki kademe'));
 const cell=(track,t)=>{const r=c.reward(track,t),got=(track==='gold'?c.goldClaimed:c.free).includes(t),reach=t<=c.tier,locked=track==='gold'&&!c.gold,owned=r.part&&workshop.owns(r.part+':'+r.id,1);
  const ready=reach&&!got&&!locked,el=mk(ready?'button':'div','evcell '+track+(got?' got':ready?' ready':'')+(r.part&&!owned?' rare':''));
  if(ready)el.type='button';else el.setAttribute('role','img');
  const what=mk('span','evrw'+(r.clay?' clay':''));what.append(owned&&!got?evCoin():cardIcon(r),mk('span','',owned&&!got?'+'+c.dupe:cardLabel(r)));el.append(what);
  if(got)el.append(mk('i','evck'));else if(ready)el.append(mk('em','','Al'));
  el.setAttribute('aria-label',t+'. kademe, '+(track==='gold'?'Altın':'ücretsiz')+' ödül: '+cardSay(r)+(got?', alındı':ready?', almak için dokun':locked?', Altın Kart gerekli':', '+t+'. kademede açılır'));
  if(ready)el.onclick=()=>{audio();const res=workshop.claimTier(track,t);if(!res.ok){toast(res.message);return}cardGot(res.rewards);cardUI(true);evBadge('card');eventCounter();
   (box.querySelector('.evcell.ready')||box.querySelector('.evar:not(.prev)')).focus({preventScroll:true})};
  return el};
 const table=mk('div','evtable'),legend=mk('div','evlegend'),gl=mk('b');if(!c.gold)gl.append(EVI('lock'));gl.append(mk('span','','Altın'));
 legend.setAttribute('aria-hidden','true');legend.append(mk('span','','Kademe'),mk('b','','Ücretsiz'),gl);table.append(legend);
 for(let t=cardPage*CARD_PAGE+1;t<=Math.min(c.tiers,(cardPage+1)*CARD_PAGE);t++){const col=mk('div','evtier'+(t<=c.tier?' on':t===c.tier+1?' next':''));
  col.append(mk('span','',String(t)),cell('free',t),cell('gold',t));table.append(col)}
 const foot=mk('div','evfoot'),tip=mk('p');
 if(armed||!full&&!c.ready)tip.append(mk('span','',armed?'Geçtiğin kademelerin ödülleri hemen açılır.':'Maçlardan ve günlük görevlerden puan kazan.'));
 tip.append(mk('span','',c.gold?'Bu ayın özel ödülleri: '+cardSay({part:'body',id:c.set.body})+' (10. kademe) ve '+cardSay({part:'skin',id:c.set.skin})+' (25. kademe).'
   :'Altın Kart: '+cardSay({part:'body',id:c.set.body})+', '+cardSay({part:'skin',id:c.set.skin})+', 300+ Hamur Coin ve 27 hamur.'));foot.append(tip);
 if(c.ready){const all=mk('button','evgo small');all.type='button';all.append(mk('span','','Hepsini al ('+c.ready+')'));
  all.onclick=()=>{audio();const res=workshop.claimAll();if(!res.ok){toast(res.message);return}cardGot(res.rewards);cardUI(true);evBadge('card');eventCounter();box.querySelector('.evar:not(.prev)').focus({preventScroll:true})};foot.append(all)}
 foot.append(evPager(cardPage,max,cardTurn));
 box.replaceChildren(evHead(month+' Hamur Kartı',c.daysLeft+' gün kaldı',acts),pr,table,foot)}
function cardTurn(d){cardPage=evTurn(cardPage,d,Math.ceil(workshop.card().tiers/CARD_PAGE));cardUI(true)}
/* Kademeler ve arenalar parmakla da kaydırılır; kaydırma, altındaki karta dokunma sayılmaz. */
for(const [id,turn] of [['cardContent',cardTurn],['albumContent',albumTurn]]){const box=$(id);let x=null,y=0,at=-999;
 box.addEventListener('pointerdown',e=>{x=e.isPrimary?e.clientX:null;y=e.clientY});
 box.addEventListener('pointercancel',()=>{x=null});
 box.addEventListener('pointerup',e=>{if(x==null)return;const dx=e.clientX-x,dy=e.clientY-y;x=null;if(Math.abs(dx)<44||Math.abs(dx)<Math.abs(dy)*1.6)return;at=performance.now();turn(dx<0?1:-1)});
 box.addEventListener('click',e=>{if(performance.now()-at<350){e.stopPropagation();e.preventDefault()}},true)}
const eventTabs=['daily','card','season','album','calendar'];
let evDay='';
function eventPage(tab){
 $('events').dataset.tab=tab;
 for(const key of eventTabs){
  const active=key===tab,button=$(key+'Tab');
  $(key+'Content').hidden=!active;
  button.setAttribute('aria-selected',String(active));
  button.tabIndex=active?0:-1;
 }
 evDay=today();if(tab==='calendar')calendarUI();
 else if(tab==='album')albumUI();else if(tab==='season')seasonUI();else if(tab==='card')cardUI();else dailyUI();
 evBadge(tab);
}
eventTabs.forEach((key,i)=>{
 const button=$(key+'Tab');
 button.onclick=()=>{audio();eventPage(key)};
 button.onkeydown=e=>{
  const count=eventTabs.length;
  const index={ArrowLeft:(i+count-1)%count,ArrowRight:(i+1)%count,Home:0,End:count-1}[e.key];
  if(index==null)return;
  e.preventDefault();e.stopPropagation();
  const next=$(eventTabs[index]+'Tab');next.click();next.focus({preventScroll:true});
 };
});
/* Görevi ilerleten maç. Ayarlar yetiyorsa ana menüdeki Hızlı Oyna; yetmiyorsa gereken ayar seçilip Özel Maç açılır. */
function taskPlay(k){
 if(k==='camp')return{t:'Kamp Alanı',go:openBook};
 if(k==='online')return{t:'Çevrimiçi',go:showOnline};
 const need={};
 if(k==='win_hard'&&cfg.diff!==2)need.diff=2;
 if(k==='win_timed'&&!cfg.time)need.time=120;
 if(cfg.mode==='2p'&&/^(win|flawless|multi)/.test(k))need.mode='ai';
 return Object.keys(need).length?{t:'Özel Maç',go:()=>{Object.assign(cfg,need);saveCfg();show('custom')}}:{t:'Hızlı Oyna',go:()=>$('quick').click()}}
// Görevin yanındaki büyük resim; küçük simgelerin büyük halleri.
const DART={win:'trophy',win_hard:'trophy',win_timed:'trophy',camp:'trophy',play:'star'};
let dailySel=null;
function dailyUI(){ensureDaily();const list=prog.daily.list,open=list.filter(it=>!it.done),done=list.length-open.length,box=$('dailyContent');
 const it=open.find(x=>x.id===dailySel)||open[0],m=it&&DAILY[it.id],focus=mk('div','evfocus'),feat=mk('div','evfeat'+(it?'':' all')),art=mk('div','evart'),brief=mk('div','evbrief');
 const hero=EVI('assets/sc/rival-'+[1,0,2][it?list.indexOf(it)%3:1]+'.webp'),pic=it?DART[m.k]||DICON[m.k]||'target':'trophy',prop=EVI(pic);hero.className='hero';prop.className=pic.includes('w_')?'gun':'toy';
 art.setAttribute('aria-hidden','true');art.append(mk('i','floor'),hero,prop,mk('em'),mk('em'));
 const act=it?taskPlay(m.k):{t:'Hızlı Oyna',go:()=>$('quick').click()},go=mk('button','evgo');go.type='button';go.disabled=ready<critical.size;go.append(mk('i'),mk('span','',act.t));go.onclick=()=>{audio();act.go()};
 if(it){const row=mk('div','evsplit');row.append(mk('span','',it.p+' / '+m.n),evRw(m.c));go.setAttribute('aria-label',m.t+' · '+act.t);
  brief.append(mk('small','',open.length>1?'Günlük görev':'Kalan görev'),mk('h3',outText(m.t).length>32?'long':'',m.t),row,evBar(it.p,m.n,m.t),go)}
 else brief.append(mk('small','','Bugünlük bu kadar'),mk('h3','','Bütün görevler tamam!'),mk('p','','Yeni görevler yarın gelecek.'),go);
 feat.append(art,brief);
 const side=mk('div','evside'),rest=open.filter(x=>x!==it);side.append(mk('h3','',(rest.length?'Diğer görevler':'Tamamlananlar')+' · '+done+'/'+list.length));
 for(const x of [...rest,...list.filter(x=>x.done)]){const q=DAILY[x.id],row=mk(x.done?'div':'button','evtask'+(x.done?' ok':'')),t=mk('b','',q.t);
  if(x.done)row.append(mk('i','evck'),t,evRw(q.c));
  else{row.type='button';row.append(EVI(DICON[q.k]||'target'),t,mk('span','evn',x.p+' / '+q.n),evRw(q.c));
   row.onclick=()=>{audio();dailySel=x.id;dailyUI();box.querySelector('.evgo').focus({preventScroll:true})}}
  if(x.done)row.setAttribute('role','group');
  row.setAttribute('aria-label',q.t+', '+(x.done?'tamamlandı':x.p+'/'+q.n)+', ödül '+q.c+' Hamur Coin');side.append(row)}
 const bonus=mk('div','evbonus'+(it?'':' ok')),bt=mk('div');bt.append(mk('b','','Günlük bonus'),mk('small','',!it?'Bonus alındı':open.length===1?'Son görevi de bitir':open.length+' görev daha bitir'));
 bonus.append(EVI('gift'),bt,evRw(DAILY_BONUS));if(!it)bonus.append(mk('i','evck'));side.append(bonus);
 focus.append(feat,side);box.replaceChildren(focus)}
function eventCounter(){
 ensureDaily();
 const list=prog.daily.list,done=list.filter(it=>it.done).length,ep=$('evProg');
 ep.textContent=done===list.length?'✓':done+'/'+list.length;
 ep.classList.toggle('done',done===list.length);
 const ready=workshop.card().ready;$('toEvents').classList.toggle('card-ready',ready>0);
 const cal=$('calendarTab'),gift=workshop.login().can;
 cal.classList.toggle('ready',gift);
 cal.setAttribute('aria-label',gift?'Takvim, hediye hazır':'Takvim');
 const ct=$('cardTab');if(ct)ct.dataset.ready=ready>9?'9+':ready||'';
}
/* Ekranların CSS arka plan resimleri ancak ekran ilk açılınca indirilir ve çözülür; bu da
   atölye, etkinlikler ve maç sonunda resimlerin geç gelmesine yol açıyordu. Oyun resimleri
   yüklendikten sonra kalanları boş zamanlarda, üçer üçer indirip çözüyoruz. */
let warmed=false;const warmKeep=[];
function warmUi(){if(warmed)return;warmed=true;const seen=new Set(),urls=[];
 const add=u=>{if(!u||seen.has(u)||!/\.(webp|png|jpe?g)(\?|$)/i.test(u))return;seen.add(u);urls.push(u)};
 for(const sheet of document.styleSheets){let rules;try{rules=sheet.cssRules}catch(e){continue}
  const walk=list=>{for(const r of list){if(r.cssRules)walk(r.cssRules);const t=r.style?.cssText;if(!t||!t.includes('url('))continue;
   for(const m of t.matchAll(/url\(["']?([^"')]+)["']?\)/g))if(!m[1].startsWith('data:'))add(new URL(m[1],sheet.href||location.href).href)}};
  walk(rules)}
 document.querySelectorAll('img[src]').forEach(im=>{if(!im.complete)add(im.src)});
 // JS ile sonradan eklenen simgeler (EVI)
 ['gift','lock','cal','coin','clay','star','trophy','trophy_s','bot','boot','globe','rocket','target','cards'].forEach(n=>add(new URL('assets/ev/'+n+'.webp',location.href).href));
 ['pin','rival-0','rival-1','rival-2'].forEach(n=>add(new URL('assets/sc/'+n+'.webp',location.href).href));
 let i=0;const next=()=>{if(i>=urls.length)return;const im=new Image();im.decoding='async';im.src=urls[i++];warmKeep.push(im);
  (im.decode?im.decode():Promise.resolve()).catch(()=>{}).finally(()=>setTimeout(next,16))};
 for(let k=0;k<3;k++)next()}
function paintQuick(){const q=$('quick'),pc=Math.round(ready/critical.size*100);$('inBar').style.width=pc+'%';$('scBar').style.width=pc+'%';$('scLoad').hidden=ready>=critical.size;
 const ev=document.querySelector('#dailyContent .evgo');if(ev)ev.disabled=ready<critical.size;
 if(ready>=critical.size&&!warmed)(window.requestIdleCallback||(f=>setTimeout(f,400)))(warmUi,{timeout:1500});
 if(ready>=critical.size&&$('inGo').hidden){$('inGo').hidden=false;$('inBarW').hidden=true;$('inHint').textContent='veya ekranın herhangi bir yerine dokun'}
 if(ready<critical.size){q.disabled=true;$('quickT').textContent='Yükleniyor… '+Math.round(ready/critical.size*100)+'%';return}
 q.disabled=false;$('quickT').textContent='Hızlı Oyna';
 const sm=cfg.rule==='hill'||cfg.rule==='coin';$('quickSub').textContent=(cfg.rule==='team'?(cfg.mode==='2p'?'2 oyuncu · ':'')+'2’ye 2 · '+['Kolay','Orta','Zor'][cfg.diff]:cfg.mode==='2p'?'2 oyuncu':cfg.bots+' rakip · '+['Kolay','Orta','Zor'][cfg.diff])+' · '+(cfg.map<0?'Rastgele harita':(MAPS[cfg.map]?.n||'Rastgele harita'))+(sm?'':' · '+cfg.lives+' can')+(cfg.time?' · '+cfg.time/60+' dk':'')+(cfg.ev===0?' · Olaysız':'')+(RULE_N[cfg.rule]?' · '+RULE_N[cfg.rule]:'')}
/* ---------- XP ve canlar ---------- */
const HMAX=5,HREG=10*60*1000;
function matchXP(end,won){return SavrulMatchRewards.xp(mxp,end,won)}
function award(won){const before=levelOf(prog.xp||0).l,g=matchXP(true,won);prog.xp=(prog.xp||0)+g;saveProg();cardPoints(g);const after=levelOf(prog.xp).l;
 if(after>before){stat('level_up',{level:after});window.SavrulStats?.setProperty('level',after)}return{g,before,after}}
function hearts(){let h=prog.hearts;if(!h||typeof h.n!=='number')h=prog.hearts={n:HMAX,t:Date.now()};
 if(!(h.t<=Date.now()))h.t=Date.now(); // cihaz saati geri alındıysa dolum yeniden sayar
 if(h.n>=HMAX){h.n=HMAX;h.t=Date.now();return h}const k=Math.floor((Date.now()-h.t)/HREG);if(k>0){h.n=Math.min(HMAX,h.n+k);h.t=h.n>=HMAX?Date.now():h.t+k*HREG;saveProg()}return h}
const needHeart=kind=>(kind==='quick'||kind==='custom'||kind==='camp')&&!(kind!=='camp'&&cfg.mode==='2p');
function loseHeart(){const h=hearts();if(!h.n)return false;if(h.n>=HMAX)h.t=Date.now();h.n=Math.max(0,h.n-1);saveProg();return h.n}
function heartWait(){const h=hearts();if(h.n>=HMAX)return'';const ms=HREG-(Date.now()-h.t),s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let toastT=0;function toast(t){const e=$('mToast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,2600)}
function showXP(r,lost){const e=$('eX');e.textContent='';e.hidden=false;const en=$('eE');en.textContent='';en.hidden=lost===false;const L=levelOf(prog.xp||0);
 const b=document.createElement('b');b.textContent='+'+r.g+' XP';const bar=document.createElement('span');bar.className='xpb';const f=document.createElement('i');f.style.width=(L.x/L.need*100)+'%';bar.append(f);
 const s=document.createElement('small');s.textContent=r.after>r.before?'Seviye atladın! Seviye '+r.after:'Seviye '+L.l+' · '+L.x+'/'+L.need;e.append(b,bar,s);
 if(lost!==false){const dv=mk('div');dv.append(mk('b','','−1 enerji'),mk('small','',lost+'/'+HMAX+' kaldı'));en.append(mk('i','enic'),dv)}}
function profileUI(){const L=levelOf(prog.xp||0);$('mLv').textContent=L.l;$('mXpBar').style.width=(L.x/L.need*100)+'%';$('mXpT').textContent=L.x+'/'+L.need+' XP';
 $('mName').textContent=(store.get('savrul-online',{}).nm)||'Oyuncu';$('mCoins').textContent=workshop.coins().toLocaleString('tr-TR');
 const h=hearts();
 const lives=$('mHearts');
 if(lives.childElementCount!==HMAX||lives.dataset.count!==String(h.n)){
  lives.dataset.count=h.n;
  lives.replaceChildren(...Array.from({length:HMAX},(_,i)=>mk('i',i<h.n?'full':'empty')));
 }
 $('mHeartT').textContent=h.n>=HMAX?'':'+1 '+heartWait();$('mProf').setAttribute('aria-label','Profili düzenle, seviye '+L.l+', '+h.n+' enerji');
 drawAvatar($('mAv'),store.get('savrul-online',{}).av);
}
/* Menüde, profil önizlemesinde ve seçim ızgarasında aynı portreyi kullan. */
const AVATARS=['char',...[0,2,1].flatMap(e=>[0,1,2,3].map(r=>`face_${r}_${e}`))];
function drawAvatar(cv,av){
 const g=cv.getContext('2d'),S=cv.width;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);
 const face=AVATARS.includes(av)&&av!=='char'?av:null;
 const character=face?null:workshop.character(0);
 cv.classList.toggle('mascot',!face&&!character);
 if(!face&&!character)return;
 g.save();g.beginPath();g.arc(S/2,S/2,S/2-1,0,7);g.clip();
 try{
  if(face){if(ok(face)){const pd=S*.07;g.drawImage(IMG[face],pd,pd,S-2*pd,S-2*pd)}}
  else workshopArt.paint(g,character,S/2,S*.93,S*.64,{front:true,frame:0,time:0});
 }catch(e){if(ok('face_0_2'))g.drawImage(IMG.face_0_2,S*.07,S*.07,S*.86,S*.86)}
 g.restore();
}
function profileEnergy(){
 const h=hearts(), row=$('pfHearts');
 if(row.dataset.count!==String(h.n)){
  row.dataset.count=h.n;
  row.replaceChildren(...Array.from({length:HMAX},(_,i)=>mk('i',i<h.n?'full':'empty')));
 }
 $('pfEnergy').textContent=h.n+'/'+HMAX+(h.n<HMAX?' · +1 '+heartWait():'');
}
function openProfile(){
 show('profile');
 const L=levelOf(prog.xp||0), balance=workshop.coins().toLocaleString('tr-TR');
 $('pfName').value=onCfg.nm;
 $('pfBalance').replaceChildren(mk('i','prize-art prize-coin'),balance);
 $('pfBalance').setAttribute('aria-label',balance+' Hamur Coin');
 $('pfLevel').textContent='Seviye '+L.l;
 $('pfAchN').textContent=SavrulAch.done(SavrulAch.view(achLife(),achState()))+'/'+SavrulAch.total;
 $('pfXP').textContent=L.x+' / '+L.need+' XP';
 $('pfXP').previousElementSibling.style.width=(L.x/L.need*100)+'%';
 profileEnergy();
 const cur=AVATARS.includes(onCfg.av)?onCfg.av:'char',grid=$('pfGrid');
 grid.replaceChildren(mk('h3','','Profil resmi'));
 drawAvatar($('pfAv'),cur);
 for(const av of AVATARS){
  const b=mk('button','pf-choice');b.type='button';b.dataset.avatar=av;
  b.setAttribute('aria-pressed',String(av===cur));
  b.setAttribute('aria-label',av==='char'?'Karakterim':NAMES[+av[5]]+' · '+['normal','şaşkın','galip'][+av[7]]);
  const c=mk('canvas');c.width=c.height=160;drawAvatar(c,av);b.append(c);
  if(av==='char')b.append(mk('span','','Karakterim'));
  b.addEventListener('click',()=>{
   onCfg.av=av;saveOn();
   for(const el of grid.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b));
   drawAvatar($('pfAv'),av);profileUI();buzz(10);
  });
  grid.append(b);
 }
}
function saveName(){const v=$('pfName').value;if(!v.trim()||v===onCfg.nm){$('pfName').value=onCfg.nm;return}
 if(window.SavrulNames?.bad(v)){$('pfName').value=onCfg.nm;toast('Bu isim kullanılamaz, başka bir isim seç.');return}
 onCfg.nm=sanProf({nm:v}).nm;$('pfName').value=onCfg.nm;saveOn();window.SavrulRank?.syncName();profileUI();toast('Adın kaydedildi: '+onCfg.nm)}
setInterval(()=>{if(menuOpen&&!$('menu').hidden)profileUI();else if(!$('profile').hidden)profileEnergy();
 else if(evDay&&!$('events').hidden&&evDay!==today()){eventPage($('events').dataset.tab);eventCounter()}},1000); // gece yarısı ekran açıkken yeni görevler ve hediye

function openAtelierTab(tab){audio();show('atelier');window.SavrulAtelier.open(cheer);const b=$('atelier').querySelector('[data-atelier-tab="'+tab+'"]');if(b){b.click();b.focus({preventScroll:true})}}
function refresh(){document.querySelectorAll('.seg[data-key]').forEach(el=>el.querySelectorAll('button').forEach(b=>{const on=String(cfg[el.dataset.key])===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}));
 document.querySelectorAll('[data-ai]').forEach(e=>e.style.display=cfg.mode==='ai'?'':'none');{const mo=$('matchOptions');mo.dataset.rule=cfg.rule||'ffa'}document.querySelectorAll('[data-2p]').forEach(e=>e.style.display=cfg.mode==='2p'?'':'none');
 if(!$('menu').hidden){lobbyArena();lobbyRank();lobbyPlayer()}
 mapPreview();$('hl0').textContent=cfg.mode==='2p'?'Kırmızı':'Şapkan';hatUI('h0','hat0');hatUI('h1','hat1');levelsUI();eventCounter();paintQuick();
 const cp=Math.min(prog.camp,CAMP.length);$('campProg').textContent=cp+'/'+CAMP.length;$('tutTag').hidden=!!prog.tut;$('sndB').classList.toggle('off',!cfg.music);$('sndB').setAttribute('aria-pressed',String(Boolean(cfg.music)));profileUI()}
document.querySelectorAll('.ico[data-ico]').forEach(e=>{e.style.backgroundImage=`url(assets/ico_${e.dataset.ico}.webp)`});
refresh();

/* ---------- online multiplayer ---------- */
const NET=window.SavrulNet,WPK=Object.keys(WP);
const onCfg=Object.assign({nm:(window.SavrulI18n?.plain('Oyuncu')??'Oyuncu')+(10+Math.random()*89|0),ch:'c0',wp:'pistol',map:-1,n:4,lives:3,time:0,tab:'quick'},store.get('savrul-online',{}));
let guestName=null;
const saveOn=()=>store.set('savrul-online',guestName===null?onCfg:{...onCfg,nm:guestName});
// İsim seçmeyen oyuncunun otomatik adı da saklanır (her açılışta değişmesin); numarası sabit kalır, dil değişince sözcüğü çevrilir.
{const base=window.SavrulI18n?.plain('Oyuncu')??'Oyuncu';if(!store.get('savrul-online',{}).nm)onCfg.autoNm=onCfg.nm;
 else if(onCfg.autoNm&&onCfg.nm===onCfg.autoNm)onCfg.nm=onCfg.autoNm=base+(onCfg.nm.match(/\d+$/)||[''])[0];saveOn()}
function accountChanged(){
 const account=window.SavrulRank.profile();
 if(account){guestName??=onCfg.nm;onCfg.nm=account.name||guestName}
 else if(guestName!==null){onCfg.nm=guestName;guestName=null}
 $('pfName').value=onCfg.nm;$('onName').value=onCfg.nm;
 profileUI();rankTag();
}
addEventListener('savrul-player',accountChanged);
if(window.SavrulRank.profile())queueMicrotask(accountChanged);
let evSeq=0,evLog=[];
function EV(...a){if(!ON||ON.role!=='host'||game.kind!=='online')return;evLog.push([++evSeq,...a]);if(evLog.length>40)evLog.shift()}
function onMsg(text){
 const status=$('onMsg'),tab=!ON&&onCfg.tab,box={join:'onJoinSet',quick:'onQuickSet'}[tab];
 const container=box?$(box).querySelector('.on-invite'):$('onPages');
 if(status.parentElement!==container)container.append(status);
 status.textContent=text||'';
}
function chOptions(){const o=[0,1,2,3].map(r=>({id:'c'+r,t:NAMES[r],r}));
 for(const f of workshop.friends)o.push({id:f.id,t:f.name,a:{...workshop.standard,body:f.id}});
 {let a=null;try{a=workshop.character(0)}catch(e){}if(a)o.push({id:'w0',t:'Atölyem',a})}return o}
function myProfile(){const o=chOptions(),c=o.find(x=>x.id===onCfg.ch)||o[0],un=unlocked();
 const sk={};for(const w of WPK){try{sk[w]=workshop.weapon(0,w).skin}catch(e){sk[w]='original'}}
 return{nm:onCfg.nm,wp:onCfg.wp,sk,aim:cfg.aim?1:0,ch:c.a?{a:c.a}:{r:c.r,h:un.has(cfg.hat0)?cfg.hat0:-1}}}
const {sanProf,sanCfg,sanPl,fitState}=SavrulRoomProtocol({WPK,workshop,hatCount:HATS.length,
 mapCount:MAPS.length,cleanName:raw=>window.SavrulNames?SavrulNames.clean(raw):raw});
function paintChar(cv,ch,wp,skin){
 const g=cv.getContext('2d'),w=cv.width,h=cv.height,x=wp?w*.35:w/2;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
 if(ch.a){
  const tall=ch.a.ears==='bunny'||ch.a.hair!=='none'||['crown','halo','beanie','sunhat'].includes(ch.a.accessory);
  const size=workshopArt.hasOrbit(ch.a) ? .93/(workshopArt.headHeight(ch.a)+workshopArt.orbitHeight) : ch.a.accessory==='wizard' ? .56 : tall ? .7 : .85;
  workshopArt.paint(g,ch.a,x,h*.95,h*Math.min(size,.93/workshopArt.headHeight(ch.a)),{yaw:wp ? .42 : .16,orbit:true});
 }else if(ok('chars')){
  const hz=HATS[ch.h],hi=hz&&IMG['hat_'+hz.n];
  const hatHeight=hi?.naturalWidth?hz.w/CS*hi.naturalHeight/hi.naturalWidth:0;
  const s=h*.92/Math.max(118,CCH-HEAD[0][0]+hatHeight-(hz?.sink||0));
  g.save();g.translate(x,h*.97);g.scale(s,s);
  paintStock(g,ch.r,0,hz);
  g.restore();
 }
 if(wp&&ok('w_'+wp)){
  const im=weaponImage(wp),ww=Math.min(w*.49,h*.72*im.naturalWidth/im.naturalHeight),wh=ww*im.naturalHeight/im.naturalWidth;
  workshopArt.drawWeapon(g,im,w*.45,h*.77-wh*.7,ww,wh,skin);
 }
}
// Online room settings remain independent of the local match and lobby.
function onlineMaps(open){
 const grid=$('onMapOptions');
 $('onPages').hidden=open;
 grid.hidden=!open;
 $('onTitle').textContent=open?'Harita Seç':'Çevrimiçi';
 $('onMap').setAttribute('aria-expanded',String(open));
 if(open){
  onMsg('');
  for(const button of grid.children)onSelect(button,+button.dataset.v===onCfg.map);
  grid.querySelector('.on')?.focus({preventScroll:true});
 }else $('onMap').focus({preventScroll:true});
}
$('onMap').onclick=()=>onlineMaps(true);
$('onMapOptions').onclick=e=>{
 const button=e.target.closest('button[data-v]');
 if(!button)return;
 onCfg.map=+button.dataset.v;saveOn();onMapPreview();onlineMaps(false);buzz(10);
};
function onMapPreview(){
 if(!Number.isInteger(onCfg.map)||!MAPS[onCfg.map])onCfg.map=-1;
 const m=MAPS[onCfg.map]||randomMap;
 arenaThumb($('onScene'),m.bg);
 $('onPrev').style.backgroundImage='url(assets/'+(m.bg||'bg_meadow')+'.webp)';
 $('onMapLabel').textContent=m===randomMap?'Rastgele harita':m.n;
 $('onMap').setAttribute('aria-label','Harita seç, '+$('onMapLabel').textContent);
}
function onPortrait(){
 const profile=myProfile(),c=chOptions().find(c=>c.id===onCfg.ch);
 paintChar($('onPrev'),profile.ch,profile.wp,profile.sk[profile.wp]);
 $('onChosen').textContent=(c?.t||NAMES[0])+' · '+WP[profile.wp].n;
}
function onSelect(button,active){
 button.classList.toggle('on',active);
 button.setAttribute('aria-pressed',String(active));
}
function onChoice(group,key,value,label){
 const b=mk('button');b.type='button';b.dataset.value=value;b.setAttribute('aria-label',label);
 onSelect(b,value===onCfg[key]);
 b.addEventListener('click',()=>{
  onCfg[key]=value;saveOn();
  for(const other of group.children)onSelect(other,other===b);
  if(key==='ch'||key==='wp')onPortrait();
 });
 group.append(b);
 return b;
}
for(const b of $('onPick').children)b.addEventListener('click',()=>{
 for(const other of $('onPick').children){
  onSelect(other,other===b);
  $(other.getAttribute('aria-controls')).hidden=other!==b;
 }
});
function onSetupUI(){
 $('onSetup').hidden=!!ON;$('onLobby').hidden=!ON;
 if(ON)return;
 $('onTitle').textContent='Çevrimiçi';
 $('onName').value=onCfg.nm;
 const chs=chOptions();
 if(!chs.some(c=>c.id===onCfg.ch))onCfg.ch='c0';
 if(!WPK.includes(onCfg.wp))onCfg.wp='pistol';
 const ce=$('onChar');ce.replaceChildren();ce.classList.toggle('has-mine',chs.length>8);
 for(const c of chs){
  const b=onChoice(ce,'ch',c.id,c.t),cv=mk('canvas');
  cv.width=cv.height=140;paintChar(cv,c.a?{a:c.a}:{r:c.r,h:-1});b.append(cv,mk('span','',c.t));
 }
 const we=$('onWp');we.replaceChildren();
 for(const w of WPK){
  const b=onChoice(we,'wp',w,WP[w].n),im=workshopArt.toyIcon(weaponImage(w),workshop.weapon(0,w).skin);
  b.append(im,mk('span','',WP[w].n));
 }
 onPortrait();
 const seg=(id,vals,key,lab)=>{
  const e=$(id);e.replaceChildren();
  for(const v of vals){const label=lab(v);onChoice(e,key,v,label).textContent=label}
 };
 seg('onN',[2,3,4,5],'n',String);seg('onLives',[1,3,5],'lives',String);
 seg('onTime',[0,120,180,300],'time',v=>v?v/60+' dk':'Sınırsız');
 onMapPreview();
 for(const b of $('onTabs').children)onSelect(b,b.dataset.t===onCfg.tab);
 $('onHostSet').hidden=onCfg.tab!=='host';$('onJoinSet').hidden=onCfg.tab!=='join';$('onQuickSet').hidden=onCfg.tab!=='quick';
}
function lobbyUI(){
 if(!ON)return;
 const c=ON.cfg||{},pl=ON.pl||[],box=$('onSlots');
 const key=JSON.stringify([c,pl]);
 if(key!==ON.board){
  $('onTitle').textContent='Oda Lobisi';
  $('onCount').textContent=pl.length+'/'+(c.n||2)+' oyuncu';
  $('onCodeShow').textContent=ON.code;
  arenaThumb($('onRoomScene'),MAPS[c.map]?.bg||null);
  $('onInfo').textContent=!c.lives?'Oda bekleniyor…':(ON.quick?'Hızlı eşleşme · ':'')+(MAPS[c.map]?.n||'Rastgele harita')+' · '+c.lives+' can · '+(c.time?c.time/60+' dk':'süresiz');
  box.replaceChildren();
  for(let k=0;k<(c.n||2);k++){
   const q=pl[k],row=mk('div','onslot'+(q?'':' empty'));
   if(q){
    const cv=mk('canvas');cv.width=cv.height=124;paintChar(cv,q.ch);
    const im=workshopArt.toyIcon(weaponImage(q.wp),q.sk[q.wp],WP[q.wp].n);
    row.append(cv,mk('span','nm',q.nm));
    if(k===0)row.append(mk('span','tag','Kurucu'));
    if(q.id===ON.net.id)row.append(mk('span','tag','Sen'));
    row.append(im);
   }else row.append(mk('span','nm','Oyuncu bekleniyor…'));
   box.append(row);
  }
  ON.board=key;
 }
 const n=pl.length,need=(c.n||2)-n;
 const wait=ON.st==='game'&&ON.me<0?'Sıradaki maçı bekliyorsun':ON.quick&&ON.st==='wait'?(n>=2?'Maç '+Math.max(1,Math.ceil(ON.qT))+' sn içinde başlıyor':ON.waitT>=BOT_OFFER?'Şu an başka oyuncu yok. Biri gelirse maça katılır.':'Rakip bekleniyor…'):ON.st==='go'?'Oyun başlıyor · '+Math.max(1,Math.ceil(ON.go)):ON.st==='game'?'Oyun sürüyor…':need>0?need+' oyuncu daha bekleniyor':'Herkes hazır';
 if($('onWait').dataset.v!==wait){$('onWait').dataset.v=wait;$('onWait').textContent=wait}
 const bots=ON.role==='host'&&ON.quick&&ON.st==='wait'&&n<2&&ON.waitT>=BOT_OFFER;
 $('onStartNow').hidden=!(bots||ON.role==='host'&&ON.st==='wait'&&n>=2&&need>0);$('onStartNow').textContent=bots?'Botlarla başla':'Şimdi başlat';
}
function showOnline(){show('online');onSetupUI();lobbyUI()}
/* session */
// Kopan oyuncunun yeri hold sn tutulur; konuk quiet sn veri alamazsa yeniden bağlanmayı dener.
const RE={quiet:4,away:3,hold:20,max:26e3,gone:12e3,tries:3,join:8000};
const BOTS=[['Bot Mırmır','cat'],['Bot Çıtır','dino'],['Bot Vızvız','bee']],BOT_OFFER=8;
const isBot=q=>/^bot-\d$/.test(q.id),onlineLive=()=>game.kind==='online'&&['count','play','ending'].includes(state);
const newKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
function bindNet(S){
 S.onState((from,st)=>{if(ON&&ON.net===S)try{onRecv(from,st)}catch(e){}});
 S.onLeave(id=>{if(ON&&ON.net===S)onPeerLeave(id)});S.onDrop(r=>{if(ON&&ON.net===S)onDrop(r)})}
// Konuğun lobi mesajı: profil, geri dönüş anahtarı ve (hızlı eşleşmede) botun yerini alma isteği.
// hv: harita tuzaklarını ve özel sandıkları bilen sürüm
const HAZ_V=3,helloMsg=()=>({p:myProfile(),rk:ON.rk,hv:HAZ_V,in:ON.quick?1:0});
function startSession(S,quick){
 ON={role:S.role,quick:!!quick,rk:newKey(),keys:new Map(),hvs:new Set(),heardAt:performance.now(),re:null,ping:null,waitT:0,plT:0,net:S,code:S.code,me:0,pl:[],cs:new Map(),st:'wait',go:0,mid:0,tl:SavrulSmooth.timeline(),lastEv:0,jc:0,sendT:0,uiT:0,lastIn:'',inT:0,seenB:new Set(),rot:new Map(),endShown:-1,cfg:null};
 bindNet(S);
 if(S.role==='host'){ON.cfg={map:onCfg.map,n:onCfg.n,lives:onCfg.lives,time:onCfg.time};ON.pl=[{id:S.id,...sanProf(myProfile())}]}
 else ON.net.send(helloMsg());
 onMsg('');onSetupUI();lobbyUI()}
// Ignore a late connection if the player has already left this screen.
let pendingRoom=null;
function roomBusy(request){
 pendingRoom=request;
 $('onSetup').inert=!!request;
 $('onCreate').disabled=$('onJoin').disabled=$('onQuick').disabled=!!request;
}
async function connectRoom(host){
 if(ON||pendingRoom)return;
 const code=NET.cleanCode($('onCode').value);
 if(!host&&code.length!==5){onMsg('Kod 5 karakter olmalı.');return}
 onCfg.nm=sanProf({nm:$('onName').value}).nm;saveOn();
 const request={};
 roomBusy(request);onMsg(host?'Oda kuruluyor…':'Odaya bağlanılıyor…');
 try{
  const net=await(host?NET.host():NET.join(code));
  if(pendingRoom!==request||$('online').hidden){net.close();return}
  startSession(net);
 }catch(e){
  if(pendingRoom===request)onMsg(e?.message||(host?'Oda kurulamadı.':'Bağlanılamadı.'));
 }finally{if(pendingRoom===request)roomBusy(null)}
}
const onCreate=()=>connectRoom(true),onJoin=()=>connectRoom(false);
/* Quick match: walk the public rooms in order; host the first free one, or join the first
   quick room still waiting for players. A quick room starts by itself QUICK_WAIT seconds after
   a second player arrives, or at once when four are in. */
const QUICK_WAIT=12,QUICK_CFG={map:-1,n:4,lives:3,time:180};
async function quickMatch(){
 if(ON||pendingRoom)return;
 onCfg.nm=sanProf({nm:$('onName').value}).nm;saveOn();
 const request={},live=()=>pendingRoom===request&&!$('online').hidden;
 roomBusy(request);
 try{
  for(let i=0;i<NET.QUICK;i++){
   if(!live())return;
   onMsg('Rakip aranıyor… '+(i+1)+'/'+NET.QUICK);
   let S;try{S=await NET.quick(i)}catch(e){if(e&&e.notFound)continue;onMsg(e?.message||'Bağlanılamadı.');return}
   if(!live()){S.close();return}
   if(S.role==='host'){startSession(S,true);ON.qT=QUICK_WAIT;ON.cfg={...QUICK_CFG};lobbyUI();return}
   const first=await new Promise(res=>{const t=setTimeout(()=>res(null),5000);
    S.onState((from,st)=>{if(st&&st.v===1&&st.k){clearTimeout(t);res(st)}});S.send({p:myProfile()})});
   // Botlarla oynanan hızlı odaya maç sürerken de girilir: gelen oyuncu bir botun yerini alır (ob: boş bot yeri).
   const open=first&&(first.k==='game'&&first.ob>0||first.k==='lobby'&&first.q!=null&&first.st!=='game'&&Array.isArray(first.pl)&&(first.pl.length<(first.cfg?.n||2)||sanPl(first.pl).some(isBot)));
   if(open&&live()){startSession(S,true);onRecv('host',first);return}
   S.close();
  }
  onMsg('Şu an uygun oda yok. Biraz sonra yeniden dene.');
 }finally{if(pendingRoom===request)roomBusy(null)}
}
// bye: karşı taraf bunun kopma değil ayrılma olduğunu bilsin; bağlantı mesaj gidince kapanır.
function onlineLeave(msg){if(ON){const n=ON.net;try{n.send(ON.role==='host'?{v:1,k:'bye'}:{bye:1})}catch(e){}setTimeout(()=>{try{n.close()}catch(e){}},250);ON=null}reUI();evLog=[];$('end').hidden=true;
 if(['play','count','ending','paused','over'].includes(state)||game.kind==='online'){document.body.classList.remove('playing');$('pz').hidden=true}
 showOnline();onMsg(msg||'')}
function onDrop(r){if(!ON)return;if(ON.role==='client'&&(ON.re||onlineLive()&&ON.me>=0)){reconnect(true);return}onlineLeave(r||'Bağlantı koptu.')}
function reUI(){const e=$('netWait');if(e)e.hidden=!ON?.re}
const nap=ms=>new Promise(r=>setTimeout(r,ms));
/* Konuk: maç sırasında bağlantı koparsa aynı odaya yeni bağlantıyla döner. Eski bağlantı hâlâ açıksa kapatılmaz;
   önce o düzelirse deneme bırakılır. dead: eski bağlantı kesin kapandı. */
async function reconnect(dead){
 const room=ON;if(room.re){if(dead)room.re.dead=true;return}
 const re=room.re={dead,t0:performance.now(),sent:false,tries:0},on=()=>ON===room&&room.re===re,age=()=>performance.now()-re.t0;
 clearInput();reUI();stat('net_drop',{});
 while(on()&&age()<RE.max&&re.tries<RE.tries){
  if(NET.inArtifact()&&!re.dead){room.net.dropped=true;try{room.net.close()}catch(e){}re.dead=true}
  let S=null,gone=false;
  try{S=await NET.join(room.code,RE.join)}catch(e){gone=!!e?.gone}
  if(!on()){S?.close();return}
  if(S){
   const old=room.net;room.net=S;bindNet(S);try{old.close()}catch(e){}
   re.sent=true;re.dead=false;re.tries++;room.heardAt=performance.now();
   S.send({p:myProfile(),rk:room.rk,hv:HAZ_V,back:room.mid,in:room.quick?1:0});
   for(let k=0;k<25&&on()&&!re.dead;k++)await nap(200);
   if(!on())return;
   if(!re.dead){room.re=null;reUI();room.st='game';if(onlineLive()){document.body.classList.remove('playing');showOnline();onMsg('Maç sensiz devam etti. Sıradaki maçta oynarsın.')}return}
   re.sent=false;continue}
  if(gone&&age()>RE.gone)break;
  await nap(700)}
 if(on())onlineLeave('Bağlantı koptu.')}
function backOnline(){if(!ON?.re)return;ON.re=null;ON.pr=null;ON.heardAt=performance.now();reUI();stat('net_back',{});feed.unshift({t:'Yeniden bağlandın',l:3});feed.length=Math.min(feed.length,3)}
/* Ev sahibi: k numaralı yeri yeni bağlantıya ver (geri dönen oyuncu ya da botun yerini alan yeni oyuncu). */
function takeSeat(k,from,q){
 const p=P[k],old=p.id;ON.pl[k]={...(q||ON.pl[k]),id:from};
 if(old!==from){ON.keys.delete(old);ON.cs.delete(old);try{ON.net.kick?.(old)}catch(e){}}
 dressSeat(p,ON.pl[k]);p.jcs=null;p.moveSeq=-1;p.qt=0;p.away=false;p.inv=Math.max(p.inv,1.5);ON.plT=3;
 if(q){p.ai={jt:0};p.dmg=0;p.ko=p.falls=0;p.lives=Math.max(p.lives,game.lives-1);equip(p,q.wp)}
 feed.unshift({t:pname(p)+(q?' oyuna katıldı':' geri döndü'),l:3.5});feed.length=Math.min(feed.length,3)}
function dressSeat(p,q){
 const bot=isBot(q);PC[p.i]=q.ch.a?workshop.pickColor(q.ch.a.body):COL[q.ch.r];
 return Object.assign(p,{human:!bot,bot,heardAt:performance.now(),remote:ON.role==='host'&&!bot&&q.id!==ON.net.id,id:q.id,nm:q.nm,aimOn:!!q.aim,wp0:q.wp,row:q.ch.a?undefined:q.ch.r,
  appearance:q.ch.a||null,hat:q.ch.a?-1:q.ch.h,loadout:Object.fromEntries(WPK.map(w=>[w,{skin:q.sk[w]||'original',damage:0,duration:0}]))})}
const botProfile=k=>({id:'bot-'+k,...sanProf({nm:BOTS[k][0],wp:'pistol',ch:{a:{...workshop.standard,body:BOTS[k][1]}}})});
// Hızlı eşleşmede kimse gelmezse: iki botla başla, oda açık kalır; gelen oyuncu bir botun yerini alır.
function startBots(){
 if(!ON||ON.role!=='host'||!ON.quick||ON.st!=='wait'||ON.pl.length>1)return;
 ON.pl.push(botProfile(0),botProfile(1));ON.cfg.n=ON.pl.length;ON.st='go';ON.go=3;stat('online_bots',{});lobbyUI()}
function onPeerLeave(id,bye){if(!ON||ON.role!=='host')return;ON.cs.delete(id);
 const k=ON.pl.findIndex(q=>q.id===id);if(k<0)return;
 if(ON.st==='game'&&!ON.endRes&&game.kind==='online'){const p=P.find(p=>p.id===id);if(!p||p.left)return;
  // Geri dönüş anahtarı varsa yeri bir süre tutulur; onlineTick süre dolunca bye ile yeniden çağırır.
  if(!bye&&!p.out&&ON.keys.has(id)){p.heardAt=Math.min(p.heardAt,performance.now()-1000*RE.away);p.qt=Math.max(p.qt||0,RE.away);return}
  {p.away=false;p.left=true;p.out=true;p.dead=true;p.lives=0;feed.unshift({t:pname(p)+' oyundan ayrıldı',l:3.5});feed.length=Math.min(feed.length,3)}}
 else{ON.pl.splice(k,1);if(ON.st==='go')ON.st='wait';if(ON.pl.every(q=>isBot(q)||q.id===ON.net.id))ON.pl=ON.pl.filter(q=>!isBot(q));lobbyUI()}}
function onRecv(from,st){if(!ON||!st||typeof st!=='object')return;
 if(ON.role==='host'){if(from===ON.net.id)return;if(st.bye){onPeerLeave(from,true);ON.keys.delete(from);return}
  st.rt=performance.now();ON.cs.set(from,st);
  if(st.hv>=HAZ_V)ON.hvs.add(from);
  let k=ON.pl.findIndex(q=>q.id===from);
  if(typeof st.rk==='string'&&st.rk.length===24){
   if(ON.st==='game'&&!ON.endRes&&k<0){
    const old=[...ON.keys].find(([id,key])=>key===st.rk&&id!==from)?.[0],p=old&&P.find(p=>p.id===old&&!p.left);
    if(p)takeSeat(p.i,from);
    else if(st.in&&st.p&&ON.quick&&(!ON.hz||st.hv>=HAZ_V)){const b=P.find(p=>p.bot&&!p.out);if(b)takeSeat(b.i,from,sanProf(st.p))}
    k=ON.pl.findIndex(q=>q.id===from)}
   if(ON.keys.size<64||ON.keys.has(from))ON.keys.set(from,st.rk)}
  if(ON.st==='game'){const p=k>=0&&P[k];if(p&&p.id===from){p.heardAt=performance.now();p.qt=0;p.away=false;if(Number.isFinite(st.pg))p.ping=clamp(st.pg,0,999)}}
  else if(st.p){const seat={id:from,...sanProf(st.p)},b=ON.pl.findIndex(isBot);if(k>=0)ON.pl[k]=seat;else if(ON.pl.length<ON.cfg.n)ON.pl.push(seat);else if(b>=0&&st.rk)ON.pl[b]=seat}
  return}
 // client: messages from host
 if(st.v!==1)return;ON.heardAt=performance.now();
 if(st.k==='bye'){onlineLeave('Oda kapandı.');return}
 if(ON.re&&(st.k!=='game'||!ON.re.sent)){if(st.k==='game')backOnline();else{ON.re=null;reUI()}}
 if(st.k==='lobby'){ON.qT=+st.q||0;ON.cfg=sanCfg(st.cfg);ON.pl=sanPl(st.pl);ON.st=st.st==='go'?'go':'wait';ON.go=+st.go||0;ON.me=ON.pl.findIndex(q=>q.id===ON.net.id);
  if(ON.me<0&&ON.pl.length>=ON.cfg.n){onlineLeave('Oda dolu.');return}
  if(game.kind==='online'&&state!=='menu'){$('end').hidden=true;document.body.classList.remove('playing');$('pz').hidden=true;showOnline()}
  else if($('online').hidden&&!$('end').hidden){$('end').hidden=true;showOnline()}
  lobbyUI();return}
 if(st.k==='game'){if(st.pl)ON.pl=sanPl(st.pl);const me=ON.pl.findIndex(q=>q.id===ON.net.id);if(me<0){if(!ON.re){ON.me=-1;ON.st='game'}return}
  ON.me=me;if(ON.re)backOnline();
  if(st.pl&&st.mid===ON.mid&&game.kind==='online')ON.pl.forEach((q,k)=>{if(P[k]&&(P[k].id!==q.id||P[k].nm!==q.nm))dressSeat(P[k],q)});
  {const ack=+(st.s?.P?.[me]||[])[26],r=performance.now()-ack;if(ack>0&&r>=0&&r<3000)ON.ping=ON.ping==null?r:ON.ping+(r-ON.ping)*.08}
  const g=st.g||{};if(st.mid!==ON.mid||game.kind!=='online'||state==='menu'||state==='over'){if(state==='over'&&st.mid===ON.mid)return;ON.mid=st.mid;ON.tl=SavrulSmooth.timeline();ON.pr=null;ON.seenB.clear();ON.cfg=ON.cfg||{};ON.po=g.po===HAZ_V;ON.hz=!!g.hz;
   // Sürmekte olan maça girince geçmiş olaylar (düşüş, patlama, KO sayımı) yeniden oynatılmaz.
   {const past=+(Array.isArray(st.s?.E)?st.s.E:[]).at(-1)?.[0];if(past>ON.lastEv&&+st.s.ck>1)ON.lastEv=past}
   beginOnline(ON.pl,MAPS[g.mi]?g.mi:0,clamp(g.lives|0,1,9),[0,120,180,300].includes(g.time)?g.time:0)}
  if(st.s&&Array.isArray(st.s.P))ON.tl.push(st.s,st.tm,performance.now());return}
 if(st.k==='end'){if(st.mid!==ON.mid||ON.endShown===st.mid||game.kind!=='online')return;ON.endShown=st.mid;const r=st.r||{};
  (Array.isArray(r.P)?r.P:[]).forEach((a,k)=>{const p=P[k];if(!p||!Array.isArray(a))return;p.ko=a[0]|0;p.falls=a[1]|0;p.lives=a[2]|0;p.out=!!a[3];p.dmg=+a[4]||0});
  state='over';showOnlineEnd(clamp(r.w|0,0,P.length-1))}}
function beginOnline(pl,mi,lives,time){audio();demo=false;stat('match_start',{kind:'online',players:pl.length});$('intro').hidden=true;$('cf').textContent='';$('end').hidden=true;$('pause').hidden=true;
 game={kind:'online',legacy:!!ON.legacy,lvl:0,speed:1,knock:1,wp:'pistol',inf:false,noCrate:false,diff:1,time,clock:0,timeout:false,upgrades:false,lives};
 ON.mc=0;ON.move=null;G=G0;buildMap(mi);const n=pl.length,base=plats.reduce((a,b)=>b.w>a.w?b:a,plats[0]),sx=pl.map((q,i)=>base.x+base.w*(i+1)/(n+1));
 PC=[];P=pl.map((q,i)=>{const p=dressSeat(mkP(i,sx[i],{lives}),q);equip(p,q.wp);return p});
 warmMatch();resetFx();dailyJustDone=[];cardJust=null;irisT=RM?0:.7;tut=null;cam.x=W/2;cam.y=H/2;cam.z=1;applyCam();
 state='count';stT=3;sfx.beep();clearInput();hideAll();$('pz').hidden=false;document.body.classList.add('playing')}
function hostStart(){const c=ON.cfg;ON.mid++;ON.st='game';ON.endRes=null;evLog=[];ON.cs.forEach(()=>{});
 ON.legacy=ON.pl.some(q=>q.id!==ON.net.id&&!isBot(q)&&!ON.keys.has(q.id));
 // Eski sürümdeki oyuncu portalı, yeni tuzakları ve özel sandıkları göremez: o odada hiçbiri açılmaz.
 ON.hz=ON.po=ON.pl.every(q=>q.id===ON.net.id||isBot(q)||ON.hvs.has(q.id));
 const maps=ON.legacy?OLD_MAPS:MAPS.length;ON.mi=c.map>=0&&c.map<maps?c.map:Math.floor(Math.random()*maps);ON.me=0;beginOnline(ON.pl,ON.mi,c.lives,c.time);
 if(P.some(p=>p.bot))game.diff=levelOf(prog.xp||0).l<3?0:1}
function remoteInput(p){const st=ON&&ON.cs.get(p.id),i=st&&st.i;if(!i||p.left||p.away||p.qt>1.2||(i.mid!=null&&i.mid!==ON.mid))return{mx:0};
 const jc=i.jc|0;let jump=false;if(p.jcs==null)p.jcs=jc;else if(jc!==p.jcs){jump=true;p.jcs=jc}
 let move=null;if(p.moveSeq===-1)p.moveSeq=Number.isSafeInteger(i.mc)?i.mc:0;
 if(i.mid===ON.mid&&Number.isSafeInteger(i.mc)&&i.mc>(p.moveSeq||0)){
  p.moveSeq=i.mc;
  if([-1,0,1].includes(i.move))move=i.move;
 }
 return{move,mx:clamp(+i.mx||0,-1,1),down:!!i.dn,fire:!!i.f,jump}}
const r0=v=>Math.round(v),r2=v=>Math.round(v*100)/100;
// Client clock time whose locally predicted state this host state matches: input send time + how long the host has applied it.
function ackOf(p){const st=p.remote&&ON.cs.get(p.id),i=st&&st.i;return i&&Number.isFinite(+i.t)&&st.rt?Math.round(+i.t+performance.now()-st.rt):-1}
function hostState(){const c=ON.cfg;
 if(ON.st!=='game')return{v:1,k:'lobby',st:ON.st,go:r2(ON.go),cfg:c,pl:ON.pl,q:ON.quick?r2(Math.max(0,ON.qT)):undefined};
 if(ON.endRes)return{v:1,k:'end',mid:ON.mid,r:ON.endRes};
 const st={v:1,k:'game',tm:Math.round(performance.now()),mid:ON.mid,g:{mi:ON.mi,lives:game.lives,time:game.time,po:ON.po?HAZ_V:0,hz:ON.hz?1:0},s:{st:state,stT:r2(stT),ck:r2(game.clock),to:game.timeout?1:0,sd:game.sd?1:0,
  P:P.map(p=>[r0(p.x),r0(p.y),r0(p.vx),r0(p.vy),p.face,(p.dead?1:0)|(p.out?2:0)|(p.ground?4:0)|(p.left?8:0)|(p.hang?16:0)|(p.hang?.side>0?32:0)|(p.away?64:0),r2(p.dmg),p.lives,WPK.indexOf(p.wp),p.ammo===Infinity?-1:p.ammo,p.ko,p.falls,r2(p.walk),r2(p.sq),r2(p.tilt),r2(Math.max(0,p.stun)),r2(Math.max(0,p.inv)),r2(Math.max(0,p.punch)),r2(Math.max(0,p.dj)),r2(Math.max(0,p.sp)),r2(Math.max(0,p.hT)),r2(Math.max(0,p.kT)),r2(p.guard),r2(p.dash),r2(p.recovery),EXN.indexOf(exprOf(p)),ackOf(p),r2(Math.max(0,p.shieldT||0)),p.slam>0?1:0,p.ff?1:0,p.ammo===0?1:0,r2(Math.max(0,p.chg||0)),p.chase>0?1:0,p.item?ITEMS.indexOf(p.item):-1,LOOT.pack(p)]),
  B:bullets.slice(-48).map(b=>[b.id,r0(b.x),r0(b.y),r0(b.vx),r0(b.vy),WPK.indexOf(b.t),b.o,b.toss?1:0,b.it?ITEMS.indexOf(b.it):-1]),
  C:crates.map(q=>[r0(q.x),r0(q.y),q.ground?1:0,itemCode(q.w),r2(q.t),q.support?1:0,q.fuse==null?-1:r2(q.fuse)]),L:plats.map(pl=>[r0(pl.x),r0(pl.y)]),E:evLog.slice(-30)}};
 if(state==='count'||game.clock<2||ON.plT>0)st.pl=ON.pl;
 if(ON.quick)st.ob=P.filter(p=>p.bot&&!p.out).length||undefined;
 return fitState(st,NET.maxBytes())}
function onlineTick(dt){if(!ON||!ON.net)return;const now=performance.now();ON.uiT-=dt;
 if(ON.role==='host'){
  if(ON.plT>0)ON.plT-=dt;
  if(ON.st==='game'&&!ON.endRes&&onlineLive()){let ping=null;
   for(const p of P)if(p.remote&&!p.left&&!p.out){p.qt=(now-p.heardAt)/1000;p.away=p.qt>=RE.away;if(p.away)p.inv=Math.max(p.inv,.3);
    if(p.qt>RE.hold)onPeerLeave(p.id,true);else if(p.ping!=null)ping=Math.max(ping??0,p.away?999:p.ping)}
   ON.ping=ping}
  if(ON.quick&&ON.st==='wait'){ON.waitT=ON.pl.length<2?ON.waitT+dt:0;if(ON.pl.length>=2){ON.qT-=dt;if(ON.qT<=0){ON.cfg.n=ON.pl.length;ON.st='go';ON.go=3}}else ON.qT=QUICK_WAIT}
  if(ON.st==='wait'&&ON.pl.length>=ON.cfg.n){ON.st='go';ON.go=3}
  if(ON.st==='go'){if(ON.pl.length<2){ON.st='wait'}else{ON.go-=dt;if(ON.go<=0)hostStart()}}
  ON.sendT-=dt;if(ON.sendT<=0){ON.sendT=Math.max(0,ON.sendT+(ON.st==='game'&&!ON.endRes?1/25:.2));ON.net.send(hostState())}
 }else{
  if(onlineLive()&&ON.me>=0){if(now-ON.heardAt>RE.quiet*1000&&!ON.re)reconnect(false)}
  if(ON.re){}
  else if(onlineLive()){const o=humanInput(0,P[ON.me]);if(o.jump)ON.jc++;
   if(o.move!=null&&state==='play'){ON.mc++;ON.move=o.move}
   const i={mid:ON.mid,mc:ON.mc,move:ON.move,mx:r2(o.mx),dn:o.down?1:0,f:o.fire?1:0,jc:ON.jc},k=JSON.stringify(i);ON.inT-=dt;
   ON.lastO=o;if(k!==ON.lastIn||ON.inT<=0){ON.lastIn=k;ON.inT=.5;i.t=Math.round(performance.now());ON.net.send({p:myProfile(),i,pg:ON.ping==null?undefined:Math.round(ON.ping)})}}
  else{ON.inT-=dt;if(ON.inT<=0){ON.inT=1;ON.net.send(helloMsg())}}}
 if(ON&&ON.uiT<=0&&!$('online').hidden){ON.uiT=.25;lobbyUI()}}
// Client-side prediction: the local player moves at once with the same walk/jump/land rules as update(),
// then is nudged toward the host. ack (Q[26]) says which local moment a host state matches, so the
// host's old position is compared with where we were then, not with where we are now.
const PRED={snap:150,dy:36,pull:.12,hist:90};
function predictMe(L,dt,now){const p=P[ON.me],Q=L.s.P[ON.me];if(!p||!Array.isArray(Q))return;
 const f=Q[5]|0,ack=+Q[26],o=ON.lastO||{mx:0};
 let r=ON.pr;if(!r)r=ON.pr={x:Q[0],y:Q[1],vx:Q[2],vy:Q[3],face:p.face,ground:null,jumps:maxJumps(p),coy:0,jb:0,drop:0,walk:p.walk,h:[],seen:0};
 const auth=state!=='play'||!(ack>0)||f&(1|2|16)||+Q[15]>.02||+Q[22]>0||+Q[23]>0||+Q[28]>0||+Q[31]>0||+Q[32]>0||p.frzT>0||p.floatT>0||(o.fire&&o.down&&!(f&4))||p.hang||p.dead;
 if(auth){// Host-driven moment (respawn, knockback, guard, dash, ledge): follow the newest host state, extrapolated.
  const age=clamp((ON.tl.hostNow(now)-L.tm)/1000,0,.12),tx=Q[0]+Q[2]*age,ty=Q[1]+(f&4?0:Q[3]*age),k=Math.hypot(tx-r.x,ty-r.y)>PRED.snap?1:Math.min(1,dt*18);
  r.x+=(tx-r.x)*k;r.y+=(ty-r.y)*k;r.vx=Q[2];r.vy=Q[3];r.face=Q[4]<0?-1:1;r.ground=null;r.coy=0;r.jb=0;r.drop=0;r.jumps=f&4?maxJumps(p):Math.min(r.jumps,maxJumps(p));r.h.length=0;r.seen=L.at;r.walk=p.walk;
 }else{
  if(r.seen!==L.at){r.seen=L.at;const h=r.h;let i=h.length-1;while(i>0&&h[i].t>ack)i--;
   if(h.length&&h[0].t<=ack){const e=h[i],ex=Q[0]-e.x,ey=Q[1]-e.y,big=Math.hypot(ex,ey)>PRED.snap||Math.abs(ey)>PRED.dy,k=big?1:PRED.pull;
    for(const q of h){q.x+=ex*k;q.y+=ey*k}r.x+=ex*k;r.y+=ey*k;if(Math.hypot(ex,ey)<PRED.snap*1.5)glide(p,-ex*k,-ey*k);if(big){r.vx=Q[2];r.vy=Q[3];r.ground=null}}}
  if(r.ground&&!plats.includes(r.ground))r.ground=null;
  if(r.ground){r.x+=r.ground.dx||0;r.y+=r.ground.dy||0}
  r.coy=r.ground?.1:r.coy-dt;r.jb-=dt;r.drop-=dt;
  const ev=evNow(),tg=(o.mx||0)*340*(1+.06*AB(p,'speed'))*LOOT.speed(p),a=r.ground?3200-2640*evOf(ev,'ice'):1700;r.vx+=clamp(tg-r.vx,-a*dt,a*dt);if(o.mx)r.face=Math.sign(o.mx);
  if(o.jump&&LOOT.canJump(p)){r.jb=.13;if(!r.ground&&r.coy<=0&&r.jumps>0){r.jumps--;r.jb=0;r.vy=-700*(1+.04*AB(p,'jump'))*LOOT.jump(p)}}
  if(r.jb>0&&(r.ground||r.coy>0)){r.jb=0;r.coy=0;r.vy=-800*(1+.04*AB(p,'jump'))*LOOT.jump(p);r.ground=null}
  if(!o.down)r.downLock=false;
  if(o.down&&r.ground&&!r.downLock){r.drop=.25;r.dropPl=r.ground;r.ground=null}
  r.vy=Math.min(r.vy+G*(1-.45*evOf(ev,'float'))*dt,1500);if(o.down&&!r.ground&&r.vy>FF.min)r.vy=Math.max(r.vy,FF.v);{const sk=evOf(ev,'storm');if(sk)r.x+=ev.dir*(r.ground?58:150)*sk*(RM?1:.7+.3*Math.sin(game.clock*2.4))*dt}
  const px=r.x,py=r.y,wasG=r.ground;r.x+=r.vx*dt;r.y+=r.vy*dt;r.ground=null;
  hazMove(r,dt);const lvR=r.vy;
  if(r.vy>=0){const fl=wasG&&terrain.contains(wasG,r.x,8)?wasG:terrain.landing(floorsFor(r),px,py,r.x,r.y,8);if(fl){if(!wasG&&o.down&&lvR>FF.v*.9)r.downLock=true;r.y=terrain.height(fl,r.x);if(!wasG&&lvR>300)platPress(fl,lvR);r.vy=0;r.ground=fl;r.jumps=maxJumps(p)}}
  if(r.ground&&Math.abs(r.vx)>30)r.walk+=dt*Math.abs(r.vx)/30;
  r.h.push({t:now,x:r.x,y:r.y});while(r.h.length>PRED.hist)r.h.shift();
 }
 p.x=r.x;p.y=r.y;p.vx=r.vx;p.vy=r.vy;p.face=r.face;p.walk=r.walk;if(!auth)p.ground=r.ground;
 if(!auth){const sl=r.ground?Math.atan2(terrain.height(r.ground,r.x+12)-terrain.height(r.ground,r.x-12),24):0;p.tilt=sl*.58}}
function netStep(dt){T+=dt;fxTick(dt);if(ON.re)return;const now=performance.now(),V=ON.tl.sample(now);if(!V)return;const L=V.newest,s=L.s;
 if(s.st!==state){if(s.st==='play'&&state==='count')sfx.go();if(['count','play','ending'].includes(s.st))state=s.st}
 const pb=Math.ceil(stT);stT=+s.stT||0;if(state==='count'&&Math.ceil(stT)!==pb&&stT>0)sfx.beep();game.clock=+s.ck||0;game.timeout=!!s.to;game.sd=!!s.sd;evTick(dt,false);
 const a=V.a,b=V.b,al=V.k;
 P.forEach((p,k)=>{const A=a.s.P[k],Q=b.s.P[k];if(!Array.isArray(Q))return;const li=j=>Array.isArray(A)&&Math.abs(Q[j]-A[j])<180?A[j]+(Q[j]-A[j])*al:Q[j];
  const wasDead=p.dead;p.x=li(0)+(Q[5]&17?0:Q[2]*V.ahead);p.y=li(1)+(Q[5]&21?0:Q[3]*V.ahead);p.vx=Q[2];p.vy=Q[3];p.face=Q[4]<0?-1:1;const f=Q[5]|0;p.dead=!!(f&1);p.out=!!(f&2);p.ground=f&4?(plats[0]||null):null;p.left=!!(f&8);p.away=!!(f&64);p.hang=f&16?{side:f&32?1:-1}:null;
  p.dmg=+Q[6]||0;p.lives=Q[7]|0;p.wp=WPK[Q[8]]||'pistol';p.ammo=Q[9]<0?Infinity:Q[9];p.ko=Q[10]|0;p.falls=Q[11]|0;p.walk=+Q[12]||0;p.sq=+Q[13]||0;p.tilt=+Q[14]||0;
  p.stun=+Q[15]||0;p.inv=+Q[16]||0;{const v=+Q[17]||0;if(clayFX&&p.wp==='glove'&&v>p.punch+.04&&v<.17)clayFX.markShot(p,T);p.punch=v}p.dj=+Q[18]||0;p.sp=+Q[19]||0;p.hT=+Q[20]||0;p.kT=+Q[21]||0;p.guard=+Q[22]||0;p.dash=+Q[23]||0;p.recovery=+Q[24]||0;p.exS=Q[25]==null?null:+Q[25];p.shieldT=+Q[27]||0;p.slam=+Q[28]||0;p.ff=!!Q[29];if(Q[30])p.ammo=0;p.chg=+Q[31]||0;p.chase=Q[32]?.05:0;p.item=Q[33]>=0?ITEMS[Q[33]]||null:null;LOOT.unpack(p,Q[34])});
 (s.L||[]).forEach((l,k)=>{const pl=plats[k],A=a.s.L&&a.s.L[k];if(!pl||!Array.isArray(l))return;const ox=pl.x,oy=pl.y;pl.x=A?A[0]+(l[0]-A[0])*al:l[0];pl.y=A?A[1]+(l[1]-A[1])*al:l[1];pl.dx=pl.x-ox;pl.dy=pl.y-oy});
 predictMe(L,dt,now);
 const age=clamp((ON.tl.hostNow(now)-L.tm)/1000,0,.2);let shot=false;
 bullets=(s.B||[]).map(q=>{const t=WPK[q[5]]||'pistol',id=q[0];if(!ON.seenB.has(id)){ON.seenB.add(id);const sh=P[q[6]];if(sh&&!sh.dead){parts.push({x:sh.x+sh.face*36,y:sh.y-24,vx:0,vy:0,l:.09,c:'#fff3c4',r:t==='rocket'?18:11,star:true});shot=true;if(clayFX&&!q[7])clayFX.markShot(sh,T)}}
  let rot=ON.rot.get(id)||Math.random()*6;ON.rot.set(id,rot);return{id,x:q[1]+q[3]*age,y:q[2]+q[4]*age,vx:q[3],vy:q[4],t,o:q[6],rocket:t==='rocket'&&!q[7],toss:!!q[7],it:q[8]>=0?ITEMS[q[8]]:undefined,rot,l:1}});
 if(shot)sfx.shoot();if(ON.seenB.size>600){ON.seenB=new Set(bullets.map(b=>b.id));ON.rot=new Map()}
 for(const b of bullets)if(b.rocket&&(!cfg.saver||Math.random()<.3))parts.push({x:b.x-Math.sign(b.vx)*14,y:b.y,vx:-b.vx*.1,vy:rnd(-30,30),l:.3,c:Math.random()<.5?'#f3c13a':'#ff8a5b',r:5});
 crates=(s.C||[]).map(q=>({x:q[0],y:q[1],ground:q[2]?(plats[0]||null):null,w:itemOf(q[3]),t:+q[4]||0,support:!!q[5],fuse:q[6]==null||q[6]<0?null:+q[6]}));
 const me=ON.me;
 for(const e of (s.E||[])){if(!Array.isArray(e)||e[0]<=ON.lastEv)continue;ON.lastEv=e[0];const t=e[1];
  if(t==='bloom')flowerBurst(+e[2],+e[3]);
  else if(t==='h'){fxHit(+e[3],+e[4],e[2]|0,+e[5],+e[6],+e[7],(e[2]|0)===me);if(clayFX&&FX()&&state==='play'&&e[7]>0&&typeof e[9]==='string')clayFX.impact(P[Number.isInteger(e[8])?e[8]:-1],P[e[2]|0],e[9],T)}
  else if(t==='x')fxBoom(+e[2],+e[3]);
  else if(t==='B')fxBounce(e[2]|0,false);
  else if(t==='G')fxGong(+e[2],+e[3]);
  else if(t==='Q')fxSand(e[2]|0);
  else if(t==='Z')fxBolt(+e[2],+e[3],+e[4],+e[5]);
  else if(t==='s')fxSplash(+e[2],+e[3]);
  else if(t==='l')fxStick(+e[2],+e[3]);
  else if(t==='f')fxFreeze(+e[2],+e[3]);
  else if(t==='L')fxRescue(+e[2],+e[3],(e[4]|0)===me);
  else if(t==='W'){if(e[7])portalFx.clk=game.clock;fxPortal(+e[2],+e[3],+e[4],+e[5],(e[6]|0)===me)}
  else if(t==='t')fxThrow(+e[3],+e[4],+e[5],+e[6],(e[2]|0)===me);
  else if(t==='k'){fxKo(e[2]|0,+e[3],+e[4],e[5]|0);if((e[5]|0)===me&&(e[2]|0)!==me){daily('ko',1);if(WPK.includes(e[6]))daily('ko_'+e[6],1);if(e[7])daily('ko_air',1)}}
  else if(t==='m')fxPunch(+e[2],+e[3],e[4]<0?-1:1);
  else if(t==='S')fxSlam(+e[2],+e[3],null,false);
  else if(t==='H')fxHeavy(+e[2],+e[3],e[4]<0?-1:1,+e[5]||0,false);
  else if(t==='C')fxClash(+e[2],+e[3],false);
  else if(t==='D')fxChase(+e[2],+e[3],false);
  else if(t==='P')fxPerfect(+e[2],+e[3],(e[4]|0)===me);
  else if(t==='p'){const w=WPK.includes(e[7])||ITEMS.includes(e[7])?e[7]:'smg';fxPick(+e[3],+e[4],+e[5],+e[6],w,(e[2]|0)===me);if((e[2]|0)===me)daily('crate',1)}
  else if(t==='j'){ring(+e[2],+e[3],46,'#ffffffaa',.25,4);sfx.jump()}else if(t==='J')sfx.jump();else if(t==='g')burst(+e[2],+e[3],'#fff6e2',6,120,4)}}
function onlineMatchEnd(){if(state==='over')return;state='over';if(!ON){show('menu');return}
 const byLives=L=>L.slice().sort((a,b)=>b.lives-a.lives||a.dmg-b.dmg)[0],alive=P.filter(p=>!p.out);
 const w=game.timeout?byLives(P):alive.length===1?alive[0]:byLives(P);
 ON.endRes={w:w.i,P:P.map(p=>[p.ko,p.falls,p.lives,p.out?1:0,r0(p.dmg)])};ON.sendT=0;ON.endShown=ON.mid;showOnlineEnd(w.i)}
function showOnlineEnd(wi){$('pz').hidden=true;$('pause').hidden=true;document.body.classList.remove('playing');daily('online',1);
 stat('match_end',{kind:'online',won:wi===meI(),ko:P[meI()]?.ko|0,players:P.length,secs:T|0});
 const w=P[wi],me=meI(),youWon=wi===me;if(w&&youWon)cheer(w.appearance?.cheer);showCoins(matchCoins(P[me],youWon,false));showXP(award(youWon),false);
 const eR=$('eR'),eD=$('eD');eR.hidden=eD.hidden=true;eR.textContent=eD.textContent='';
 $('eT').textContent=youWon?'Kazandın!':pname(w)+' kazandı!';$('eS').textContent='Çevrimiçi maç · Oda '+(ON?ON.code:'')+(game.timeout?' · Süre doldu':game.sd?' · Uzatma':'');
 recordAlbum(P[me],youWon);
 if(dailyJustDone.length)endNote('','Günlük görev tamam: '+dailyJustDone.join(' · '));
 achNote();
 cardNote();
 const order=P.slice().sort((a,b)=>(b===w)-(a===w)||b.ko-a.ko||a.falls-b.falls);podium(order);
 const nm=p=>p.i===me?pname(p)+' (sen)':pname(p);
 endRows(order,p=>p.i===me,nm);
 endBadges(p=>p.i===me?'Sen':pname(p));
 const again=$('again');
 if(ON&&ON.role==='host'){again.hidden=false;again.disabled=false;again.textContent='Rövanş';again.onclick=()=>{if(!ON)return;ON.endRes=null;ON.st='wait';if(ON.quick){ON.cfg.n=QUICK_CFG.n;ON.qT=QUICK_WAIT;ON.waitT=BOT_OFFER-2}ON.pl=ON.pl.filter(q=>q.id===ON.net.id||ON.cs.has(q.id));$('end').hidden=true;showOnline()}}
 else{again.hidden=false;again.disabled=true;again.textContent='Kurucu bekleniyor…';again.onclick=null}
 $('menuB').textContent='Odadan çık';$('clipB').hidden=true;presentResult(youWon);if(youWon)askRating()}
$('menuB').addEventListener('click',()=>{if(ON){onlineLeave();return}},true);
$('lobbyOnline').addEventListener('click',()=>{audio();showOnline()});
$('onBack').addEventListener('click',()=>{
 if(!$('onMapOptions').hidden){onlineMaps(false);return}
 roomBusy(null);onMsg('');if(ON)onlineLeave();show('menu');
});
$('onLeave').addEventListener('click',()=>onlineLeave());$('netQuit').addEventListener('click',()=>onlineLeave());
$('onCreate').addEventListener('click',onCreate);$('onQuick').addEventListener('click',quickMatch);$('onJoin').addEventListener('click',onJoin);
$('onCode').addEventListener('input',()=>{onMsg('');$('onCode').value=NET.cleanCode($('onCode').value)});
$('onCode').addEventListener('keydown',e=>{if(e.key==='Enter')onJoin()});
$('pfSave').addEventListener('click',saveName);
$('pfName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveName();$('pfName').blur()}});
$('pfName').addEventListener('change',()=>{if(sanProf({nm:$('pfName').value}).nm!==onCfg.nm)saveName()});
$('onName').addEventListener('change',()=>{onCfg.nm=sanProf({nm:$('onName').value}).nm;$('onName').value=onCfg.nm;saveOn();window.SavrulRank?.syncName();onPortrait()});
$('onTabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{onCfg.tab=b.dataset.t;saveOn();onMsg('');onSetupUI()}));
$('onStartNow').addEventListener('click',()=>{if(ON&&ON.quick&&ON.pl.length<2)startBots();else if(ON&&ON.role==='host'&&ON.st==='wait'&&ON.pl.length>=2){ON.cfg.n=ON.pl.length;ON.st='go';ON.go=3;lobbyUI()}});
const copyTxt=async(t,btn)=>{const old=btn.textContent;try{await navigator.clipboard.writeText(t);btn.textContent='Kopyalandı'}catch(e){btn.textContent='Kopyalanamadı'}setTimeout(()=>{btn.textContent=old},1600)};
// Telefonda "Davet et": paylaşım menüsü (WhatsApp, Mesajlar…); paylaşım yoksa link panoya kopyalanır.
const nativeShare=()=>{const cap=window.Capacitor;return cap?.isNativePlatform?.()&&cap.Plugins?.Share?cap.Plugins.Share:null};
const canInvite=()=>!!nativeShare()||!!navigator.share&&matchMedia('(pointer:coarse)').matches;
if(canInvite())$('onCopy').textContent='Davet et';
$('onCopy').addEventListener('click',async()=>{if(!ON)return;const url=NET.linkFor(ON.code),text=outText('Savrul! odama gel! Oda kodu: '+ON.code);
 if(canInvite()){try{const sh=nativeShare();if(sh)await sh.share({title:'Savrul!',text,url,dialogTitle:outText('Davet et')});else await navigator.share({title:'Savrul!',text,url});return}
  catch(e){if(e&&(e.name==='AbortError'||/cancel/i.test(e.message||'')))return}}
 copyTxt(url,$('onCopy'))});
$('onCopyCode').addEventListener('click',()=>{if(ON)copyTxt(ON.code,$('onCopyCode'))});
{const hc=NET.codeFromHash();if(hc){onCfg.tab='join';$('onCode').value=hc;setTimeout(()=>{if(state==='menu'&&!ON){showOnline();$('onCode').value=hc;onMsg('')}},400)}}
/* ---------- en iyi an penceresi: döngüde önizleme, GIF yap, paylaş ---------- */
const clipCaption=()=>$('clipCaptions').querySelector('input:checked').value;
function clipReadyMessage(){
 if(!$('clipShare').hidden)return 'Paylaş menüsünden WhatsApp’ı seçebilirsin.';
 return $('clipSave').hidden?'Bu cihazda GIF paylaşımı kullanılamıyor.':'GIF hazır. İndirip WhatsApp’ta paylaşabilirsin.';
}
function clipMsg(t){$('clipMsg').textContent=t}
function clipPreview(){cancelAnimationFrame(CLIPUI.raf);const cv=$('clipCv'),g=cv.getContext('2d');
 const fit=()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);const w=Math.max(160,Math.round(r.width*d)),h=Math.round(w*9/16);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}};
 CLIPUI.cp=newClip(best);CLIPUI.last=performance.now();CLIPUI.wait=0;
 const tick=now=>{if(!$('clipBox').open||!best)return;CLIPUI.raf=requestAnimationFrame(tick);const dt=Math.min(.05,(now-CLIPUI.last)/1000);CLIPUI.last=now;if(CLIPUI.busy)return;
  fit();const cp=CLIPUI.cp;if(cp.done){CLIPUI.wait+=dt;if(CLIPUI.wait>1){CLIPUI.cp=newClip(best);CLIPUI.wait=0}}else clipStep(cp,dt);
  withView(g,cv.width,cv.height,()=>drawClip(CLIPUI.cp,false,clipCaption()))};
 CLIPUI.raf=requestAnimationFrame(tick)}
function clipControls(){
 CLIPUI.for=best;
 const ready=!!CLIPUI.url;
 $('clipCv').hidden=ready;$('clipImg').hidden=!ready;$('clipGif').hidden=ready;
 $('clipShare').hidden=!ready||!canShareGif();
 $('clipSave').hidden=!ready||!!window.Capacitor?.isNativePlatform?.()||!!(window.claude?.use&&!CLIPUI.dl);
 if(ready){
  $('clipImg').src=CLIPUI.url;$('clipSave').href=CLIPUI.url;clipDl();
  clipMsg(clipReadyMessage());
 }else{
  clipMsg(clipName(best.bi)+' → '+clipName(best.vi)+' · %'+best.dmg+' hasar');
  clipPreview();
 }
}
function resetClip(){
 if(CLIPUI.url)URL.revokeObjectURL(CLIPUI.url);
 CLIPUI.url=CLIPUI.blob=CLIPUI.cp=CLIPUI.for=null;
 $('clipImg').removeAttribute('src');$('clipSave').removeAttribute('href');
}
function clipOpen(){
 if(!best)return;
 audio();
 if(CLIPUI.for!==best){
  resetClip();
  $('clipCaptions').querySelector('input').checked=true;
 }
 $('clipBox').showModal();clipControls();
}
function clipBusy(busy){
 CLIPUI.busy=busy;$('clipGif').disabled=busy;$('clipCaptions').disabled=busy;
 $('clipGif').textContent=busy?'Hazırlanıyor…':'GIF Hazırla';
}
function clipClose(){
 ++CLIPUI.job;clipBusy(false);cancelAnimationFrame(CLIPUI.raf);
 $('clipBox').close();$('clipB').focus({preventScroll:true});
}
$('clipCaptions').addEventListener('change',()=>{resetClip();clipControls()});
function canShareGif(){if(window.Capacitor?.isNativePlatform?.()&&window.Capacitor.Plugins?.Share&&window.Capacitor.Plugins?.Filesystem)return true;
 try{return!!(CLIPUI.blob&&navigator.share&&navigator.canShare?.({files:[new File([CLIPUI.blob],'savrul-en-iyi-an.gif',{type:'image/gif'})]}))}catch(e){return false}}
const idle=()=>new Promise(r=>setTimeout(r,0));
async function clipGif(){
 if(!best||CLIPUI.busy)return;
 const job=++CLIPUI.job,caption=clipCaption(),cp=newClip(best);
 clipBusy(true);
 // Do not publish a stale frame or update a later match if the player closes mid-encode.
 const yieldFrame=async()=>{await idle();if(job!==CLIPUI.job)throw new Error('cancelled')};
 try{
  const w=384,h=216,c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true}),frames=[],fps=12;
  while(!cp.done&&frames.length<96){
   withView(g,w,h,()=>drawClip(cp,false,caption));
   frames.push(g.getImageData(0,0,w,h).data);clipStep(cp,1/fps);
   if(frames.length%3===0){clipMsg('Kareler hazırlanıyor… '+frames.length);await yieldFrame()}
  }
  const delays=frames.map((_,i)=>i===frames.length-1?150:Math.round(100/fps));
  const bytes=await SavrulGif.encode(frames,w,h,{delays,onProgress:k=>clipMsg('GIF hazırlanıyor… %'+Math.round(k*100)),yield:yieldFrame});
  if(job!==CLIPUI.job)return;
  CLIPUI.blob=new Blob([bytes],{type:'image/gif'});CLIPUI.url=URL.createObjectURL(CLIPUI.blob);
  cancelAnimationFrame(CLIPUI.raf);clipControls();
  ($('clipShare').hidden?$('clipSave'):$('clipShare')).focus({preventScroll:true});
 }catch(e){if(job===CLIPUI.job)clipMsg('GIF hazırlanamadı. Tekrar dene.')}
 finally{if(job===CLIPUI.job)clipBusy(false)}
}
const blobB64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)});
async function clipShare(){if(!CLIPUI.blob)return;const text=outText(clipCaption()),name='savrul-en-iyi-an.gif';
 try{const cap=window.Capacitor,pl=cap?.Plugins;
  if(cap?.isNativePlatform?.()&&pl?.Filesystem&&pl?.Share){const r=await pl.Filesystem.writeFile({path:name,data:await blobB64(CLIPUI.blob),directory:'CACHE'});await pl.Share.share({title:'Savrul!',text,files:[r.uri],dialogTitle:outText('En iyi anı paylaş')});return}
  await navigator.share({files:[new File([CLIPUI.blob],name,{type:'image/gif'})],title:'Savrul!',text})}
 catch(e){if(e?.name!=='AbortError'&&!/cancel/i.test(e?.message||''))clipMsg($('clipSave').hidden?'Paylaşım açılamadı. Tekrar dene.':'Paylaşılamadı. İndir düğmesiyle kaydedebilirsin.')}}
// Claude görüntüleyicisinde dosya yalnızca downloads izniyle verilebilir.
function clipDl(){if(!window.claude?.use||CLIPUI.dlAsked)return;CLIPUI.dlAsked=true;
 window.claude.use('downloads').then(d=>{CLIPUI.dl=d;if(d&&CLIPUI.blob){$('clipSave').hidden=false;clipMsg(clipReadyMessage())}}).catch(()=>{CLIPUI.dl=null})}
$('clipSave').addEventListener('click',e=>{const d=CLIPUI.dl;if(!window.claude?.use)return;e.preventDefault();if(!d||!CLIPUI.blob)return;
 d.save({filename:'savrul-en-iyi-an.gif',data:CLIPUI.blob}).then(()=>clipMsg('GIF kaydedildi.')).catch(err=>{const c=err?.code;
  if(c==='declined')clipMsg('Kaydetme iptal edildi.');else if(c==='rate_limited')clipMsg('Biraz bekleyip tekrar dene.');
  else if(c==='host_unavailable')clipMsg('Bu uygulama dosya kaydedemiyor; oyunu tarayıcıda aç.');else{clipMsg('Burada kaydedilemiyor.');$('clipSave').hidden=true}})});
$('clipB').addEventListener('click',clipOpen);$('clipClose').addEventListener('click',clipClose);$('clipGif').addEventListener('click',clipGif);$('clipShare').addEventListener('click',clipShare);
$('clipBox').addEventListener('cancel',e=>{e.preventDefault();clipClose()});
$('clipBox').addEventListener('click',e=>{if(e.target!==$('clipBox'))return;
 const r=e.target.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)clipClose()});
addEventListener('keydown',e=>{if(state==='replay'&&['Escape','Enter',' ','Space'].includes(e.key)){e.preventDefault();clipFinish()}});
/* ---------- loop ---------- */
let last=performance.now();
function simulateStep(dt,elapsed){
 if(hitstop>0){hitstop-=dt;dt*=HITSLOW}
 update(dt,elapsed);
 return state==='count'||state==='play'||state==='ending'||(demo&&state==='menu'&&!menuOpen);
}
function loop(t){requestAnimationFrame(loop);/* açılış videosu oynarken çizme */if(window.SavrulIntro?.active){last=t;return}/* 60 ve 90 Hz tam hızda, 120 Hz yarısında (60) çizilir */const minDt=cfg.saver?31:10;if(t-last<minDt)return;
 qualityTick(t-last);const elapsed=(t-last)/1000,dt=Math.min(.033,elapsed);last=t;musicTick();
 if(lobbyOrbit&&FX()&&!$('menu').hidden)drawLobbyOrbit(t/1000);
 if(!$('tutorial').hidden){tutorial.draw(t,IMG,cfg.saver);return}
 const portrait=ch>cw&&state!=='menu'&&coarse.matches&&!document.body.classList.contains('force');
 if(state==='intro')introT+=dt;irisT=Math.max(0,irisT-dt);flashA=Math.max(0,flashA-dt*2.8);
 if(ON&&ON.role==='client'&&game.kind==='online'&&['play','count','ending'].includes(state)){netStep(dt)}
 else if((['play','count','ending'].includes(state)&&(!portrait||game.kind==='online'))||(demo&&state==='menu'&&!menuOpen)){SavrulAdvanceMatch(elapsed,simulateStep)}
 if(ON)onlineTick(elapsed);
 // Çevrimiçi odada simülasyon açık kalır.
 if(game.kind==='online'&&!$('pause').hidden&&t>=nextPauseUpdate){updatePauseCards();nextPauseUpdate=t+200}
 if(state==='replay'&&clipP){clipStep(clipP,dt);if(clipP.done)clipFinish()}
 if(state!=='intro'&&state!=='over'&&(state!=='menu'||demo))updateCam(dt);
 if(state!=='over')draw();
 else if(podO&&!$('end').hidden&&!$('clipBox').open&&!$('endReceipt').open)drawPod(RM?0:Math.max(0,t-podStart)/1000)}
$('intro').hidden=true;state='menu';show('menu');
// Klavyeyle gezinme: odak çerçevesi yalnız Tab ya da ok tuşlarından sonra görünür (index.html: html.kb).
addEventListener('keydown',e=>{if(e.key==='Tab'||e.key.startsWith('Arrow'))document.documentElement.classList.add('kb')},true);
addEventListener('pointerdown',()=>document.documentElement.classList.remove('kb'),true);
requestAnimationFrame(loop);
// Günün ilk açılışında takvimi göster (menü hâlâ açıksa ve başka pencere yoksa)
// İlk açılışta önce dil sorulur; pencere kapanınca günün hediyesi gösterilir.
function firstLanguage(){const d=$('langPick');if(!window.SavrulI18n?.firstRun||!d||$('menu').hidden||document.querySelector('dialog[open]'))return false;
 firstLanguageShown=true;
 try{sessionStorage.setItem(firstLoginKey,'1')}catch{}
 stat('language_prompt');$('langBtn').click();d.style.pointerEvents='none';setTimeout(()=>d.style.pointerEvents='',500); // videoyu geçen parmak dil seçmesin
 d.addEventListener('close',()=>scheduleLogin(RM?0:250),{once:true});return true}
// Açılış videosu bitmeden pencere açma (pencereler videonun üstüne çıkar).
// Dil penceresi menüye dokunmaya fırsat kalmadan, hemen açılır; takvim biraz bekler.
function scheduleLogin(delay){
 setTimeout(()=>{
  if(!NET.codeFromHash()&&!$('menu').hidden&&!document.querySelector('dialog[open]')&&workshop.login().can)openLogin();
 },delay);
}
// i18n.js dil düğmesini DOMContentLoaded sırasında bağlar. Video atlandığında da bu sırayı koru.
const domReady=document.readyState==='loading'
 ?new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true})):Promise.resolve();
Promise.all([domReady,window.SavrulIntro?.done]).then(()=>{
 if(window.savrulTurning||NET.codeFromHash()||firstLanguage())return;
 scheduleLogin(RM?300:1100);
});
planRemind();
window.SavrulStats?.setProperty('language',window.SavrulI18n?.lang||'tr');
stat('app_open',{day:window.SavrulStats?.summary().daysSinceFirst||0,level:levelOf(prog.xp||0).l,camp:prog.camp|0});
/* Görsel pilot: pilot.js karşılaştırma çubuğunu bu uçlarla sürer. */
if(LOOK&&window.SAVRUL_PILOT){LOOK.load('assets/look.webp');LOOK.on=true;LOOK.still=RM;
 let wp='rose';const arm=()=>{const o=wp==='rose'?'glove':'rose';game.inf=true;game.noCrate=true;P.forEach((p,i)=>{p.wp0=i?o:wp;equip(p,p.wp0)});game.wp=wp};
 window.SavrulPilotGame={get state(){return state},get ready(){return ready>=critical.size&&LOOK.ready},get fps(){return 1000/Math.max(1,qEma)},
  start(){$('intro').hidden=true;hideAll();LOOK.reset();Object.assign(cfg,{map:MAPS.findIndex(m=>m.bg==='bg_meadow'),bots:1,lives:5,mode:'ai'});startGame('quick');arm()},
  weapon(w){wp=w;arm()},mode(m,x){LOOK.on=m!=='old';lookSplit=m==='split'?x??.5:null},damage(d){P[0].dmg=d}}}
window.__savrul={get state(){return state},get P(){return P},get crates(){return crates},get plats(){return plats},startGame,cfg,prog,get tut(){return tut},get demo(){return demo},enterMenu,matchEnd,get T(){return T},get parts(){return parts.length},view:()=>({ax,ay,as}),get bullets(){return bullets.length},get game(){return game},step:dt=>update(dt),WP,HELP,CAMP,get best(){return best},get clipP(){return clipP}};
})();

'use strict';
/* Render-only companion to the arena. No health, impulses, input or rewards live here. */
// Keep both sides of the existing A/B pilot unchanged. ?clay=0 is a read-only fallback.
if (!window.SAVRUL_PILOT && new URLSearchParams(location.search).get('clay') !== '0') window.SavrulClay=(()=>{
 const shop=window.SavrulWorkshop;
 // This manifest is independent of the gameplay/network order. Missing or new items keep the game artwork.
 const ids='red blue green purple gold galaxy rainbow lagoon snow blossom mango pumpkin cat bee dino puffin aurora sprinkle cherry orange'.split(' ');
 const arms='pistol smg shot rocket glove gum swirl band rose'.split(' ');
 const images={}, tau=2*Math.PI, {sin,cos,abs,min,max}=Math;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const grade=u=>min(3,max(0,u?.damage||0,u?.perk||0,u?.duration||0));
 /* Loading order matters on phones: 57 images used to queue in front of the game's own files.
    first  = what the menu and an ordinary match show; the rest follows once the game has loaded. */
 const all=[...ids,'roller',...arms.flatMap(w=>[0,1,2,3].map(l=>w+l))], loads=new Map();
 for(const id of all){images[id]=new Image();images[id].decoding='async'}
 function load(id){
  let job=loads.get(id);
  if(!job){const i=images[id];loads.set(id,job=new Promise(done=>{i.onload=i.onerror=()=>done()}));i.src='assets/clay/'+id+'.webp'}
  return job
 }
 // Decode off the main thread, so that the first frame that needs a layer does not wait for it.
 const prepare=id=>load(id).then(()=>images[id].naturalWidth&&images[id].decode?.()).catch(()=>{});
 function needed(players){
  const need=new Set(['roller']);
  for(const p of players){
   need.add(p.body);
   for(const w of arms)need.add(w+grade(p.loadout?.[w]))
  }
  return [...need].filter(id=>images[id])
 }
 const own=[0,1].map(i=>({body:shop.character?.(i)?.body,loadout:Object.fromEntries(arms.map(w=>[w,shop.weapon?.(i,w)]))}));
 const first=Promise.all(needed([...['red','blue','green','purple','orange'].map(body=>({body})),...own]).map(prepare));
 let settle,following=false;
 const ready=new Promise(done=>{settle=done});
 function rest(){
  if(following)return ready;following=true;
  first.then(()=>{
   const queue=all.filter(id=>!loads.has(id));
   const next=()=>queue.length?load(queue.shift()).then(next):null;
   return Promise.all([next(),next(),next()])
  }).then(()=>Promise.all(loads.values())).then(settle);
  return ready
 }
 setTimeout(rest,8000); // The game normally asks earlier, when its own files are in.
 // During the countdown, decode exactly what this match's players can hold.
 const warm=players=>Promise.all(needed(players.map(p=>({body:(p.appearance||stock(p.row??p.i)).body,loadout:p.loadout}))).map(prepare));
 function model(u){
  const n=u?.name,l=grade(u);
  if(!images[n+l])return null;
  if(images[n+l].naturalWidth)return images[n+l];
  load(n+l);
  // Until a higher look arrives, stay in the same family instead of flashing the old artwork.
  for(let k=l-1;k>=0;k--)if(images[n+k].naturalWidth)return images[n+k];
  return null
 }
 const select=(im,u)=>model(u)||im;
 // Recoil is local rendering state. Do not include it in saves or packets.
 // Replay frames are copies of the players, so they carry the recorded value in `fire`.
 const fired=new WeakMap();
 function markShot(p,t){const shot=fired.get(p);if(shot){shot.wp=p.wp;shot.t=t}else fired.set(p,{wp:p.wp,t})}
 function recoil(p,t){
  if(p.fire!==undefined)return p.fire;
  const shot=fired.get(p);return shot&&shot.wp===p.wp&&t>=shot.t?max(0,1-(t-shot.t)/.17):0
 }
 const defaults=['red','blue','green','purple','orange'].map(body=>({...shop.standard,body,mouth:'smile'}));
 const stock=n=>defaults[n%defaults.length]||defaults[0];
 function oval(g,x,y,r,h,c,a=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,a,0,tau);g.fill()}
 function arc(g,x,y,r,c,w,a=0,b=tau){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
 /* Glows, stars and dents are painted once and then stamped. Building gradients and star paths
    for every player and bullet in every frame was the most expensive part of this layer. */
 const stamps=new Map();
 function stamp(key,size,paint,frames=1){
  let c=stamps.get(key);
  if(!c){
   c=document.createElement('canvas');c.width=size*frames;c.height=size;const g=c.getContext('2d');
   for(let k=0;k<frames;k++){g.setTransform(1,0,0,1,size*(k+.5),size/2);paint(g,size/2,k)}
   stamps.set(key,c)
  }
  return c
 }
 function shine(g,x,y,r,c){
  const im=stamps.get(c)||stamp(c,128,(s,h)=>{
   const light=s.createRadialGradient(0,0,0,0,0,h);light.addColorStop(0,c);light.addColorStop(1,c.slice(0,7)+'00');
   s.fillStyle=light;s.fillRect(-h,-h,h*2,h*2)
  });
  g.drawImage(im,x-r,y-r,r*2,r*2)
 }
 // A star repeats itself every 1/n turn: eight steps of that turn are enough for a smooth spin without canvas state changes.
 const starKeys={4:'4',5:'5',8:'8'};
 function star(g,x,y,r,c,a=0,n=5){
  if(!(r>0))return;
  const part=tau/n,im=stamp(starKeys[n]+c,64,(s,_,f)=>{
   s.fillStyle=c;s.beginPath();
   for(let k=0;k<n*2;k++){const b=(k+f/4)*Math.PI/n,d=k%2?14.7:30;s.lineTo(d*cos(b),d*sin(b))}s.closePath();s.fill()
  },8),h=r*32/30,f=Math.floor((a%part+part)%part/part*8)%8;
  g.drawImage(im,f*64,0,64,64,x-h,y-h,h*2,h*2)
 }
 const dents=()=>stamps.get('dents')||stamp('dents',196,s=>{
  s.scale(2,2);
  for(const [x,b,r,a] of [[-30,10,7,-.5],[27,19,6,.75],[10,-30,4,-.3],[-6,32,4,.3]]){
   oval(s,x,b+1,r,r*.58,'#fff2c15f',a);
   const shade=s.createLinearGradient(x,b-r*.5,x,b+r*.5);
   shade.addColorStop(0,'#39152d99');shade.addColorStop(1,'#5d251b12');
   oval(s,x,b,r,r*.58,shade,a);
  }
 });
 function body(g,id,y,R,o){
  const im=images[id];if(!im?.naturalWidth){if(im)load(id);return false}
  const dmg=min(1,(o.damage||0)/155),t=reduce.matches?0:o.time||0;
  g.save();g.translate(0,y);
  g.drawImage(im,-49,-49,98,98);
  if(dmg>.1){g.globalAlpha*=dmg;g.drawImage(dents(),-49,-49,98,98)}
  g.restore();
  if(o.fx!==false){
   shine(g,-17+sin(t*2)*5,y-20,17,'#fff2bf37');
   if(o.flash>0){g.save();g.globalAlpha*=o.flash;shine(g,25,y+9,23,'#ffe390c9');g.restore()}
  }
  return true
 }
 // Individual choreography. Timing is stable across frame rates.
 function victory(id,t){
  if(reduce.matches)return null;
  const n=ids.indexOf(id), a=t*(3.7+.16*n), s=sin(a), b=sin(a*2), hop=abs(s);
  let dx=0,lift=0,yaw=0,tilt=0,step=s,sy=1;
  switch(id){
   case 'red': lift=hop*15;tilt=.23*s;break;
   case 'blue': dx=10*s;tilt=-s*.28;lift=3*abs(b);break;
   case 'green': sy=1+b*.09;lift=16*hop**3;break;
   case 'purple':yaw=2.5*s;lift=8*hop;break;
   case 'gold':lift=7+5*s;tilt=.19*b;break;
   case 'galaxy':yaw=a;lift=11+7*b;break;
   case 'rainbow':dx=11*s;lift=10*(1-cos(a));tilt=.33*s;break;
   case 'lagoon':tilt=.35*s;sy=1+.08*b;dx=7*b;break;
   case 'snow':lift=10*hop**4;yaw=.47*b;break;
   case 'blossom':dx=9*b;lift=8+6*s;tilt=-.23*cos(a);break;
   case 'mango':lift=13*max(0,s);step=b;tilt=.21*b;break;
   case 'pumpkin':sy=1+.1*b;tilt=.15*s;break;
   case 'cat':step=sin(a*3);tilt=-.19*s;lift=16*hop**5;break;
   case 'bee':dx=12*s;lift=15+6*b;tilt=.23*cos(a);break;
   case 'dino':lift=8*hop;step=b;sy=1+.08*cos(a*2);yaw=.5*s;break;
   case 'puffin':tilt=s*.25;dx=s*6;lift=5*abs(b);break;
   case 'aurora':yaw=.9*cos(a);lift=8+7*s;tilt=-.13*b;break;
   case 'sprinkle':lift=7*abs(b);tilt=.26*s;step=b;break;
   case 'cherry':yaw=sin(a*.5)*3;lift=hop*10;sy=1+.05*b;break;
   default:tilt=.4*s;lift=7*hop;dx=9*cos(a);
  }
  return {tilt,lift,dx,step,sx:1/sy,sy,yaw,glide:id==='lagoon'}
 }
 const palette=['#ff4470','#ff9523','#ffe631','#6df76d','#29ddff','#ad6bff'];
 // No prototype: the weapon name can come from an online event.
 const colors={__proto__:null,pistol:'#43eeec',smg:'#ffb029',shot:'#ff5364',rocket:'#ff8937',glove:'#f83556',gum:'#ff68b8',swirl:'#76ebff',band:'#39fff3',rose:'#f9316c'};
 function drawModel(g,im,x,y,w,h,u){
  const a=u?.fire||0, name=u?.name;
  if(!a||reduce.matches||!['glove','pistol'].includes(name)){g.drawImage(im,x,y,w,h);return}
  const glove=name==='glove', ext=glove?(w>90?w*.15:Math.max(10,84+14*(u.perk||0)-w*.73-27))*a:w*.15*sin(a*tau)*a;
  const A=glove?.424:.72, B=glove?.55:.85, sw=im.naturalWidth||im.width,sh=im.naturalHeight||im.height;
  g.drawImage(im,0,0,A*sw,sh,x,y,w*A,h);
  g.drawImage(im,sw*A,0,(B-A)*sw,sh,x+w*A-.4,y,(B-A)*w+ext+.8,h);
  g.drawImage(im,B*sw,0,(1-B)*sw,sh,x+w*B+ext,y,(1-B)*w,h)
 }
 function motion(g,x,y,w,h,u){
  if(!u||reduce.matches||u.fx===false)return;
  const L=grade(u),t=u.time||0,n=u.name,f=u.fire||0;
  g.save();g.translate(x,y);
  if(L>=2){
   const hubs=n==='rose'?[[.46,.235],[.46,.79]]:[[.32,.54]];
   for(const [a,b] of hubs){
    const r=w*(n==='rose'?.046:.048);
    oval(g,w*a,h*b,r,r,'#751b63');star(g,w*a,h*b,r,'#ff78b6',t*3.2+f*3);
    oval(g,w*a,h*b,r*.29,r*.29,'#fff7ab')
   }
  }
  if(L&&w>=90){
   // Three small sockets show the actual independent tracks, including mixed loadouts.
   const pins=[['perk','#24dfcf'],['damage','#ff544a'],['duration','#fff25b']];
   for(let j=0;j<(n==='pistol'?2:3);j++){
    const [slot,color]=pins[j],l=u[slot]||0;if(!l)continue;
    const px=w*(n==='rose'?.52:.188),py=h*(n==='rose'?.462:.266);
    const xx=px+(j-1)*.042*w,yy=py;
    oval(g,xx,yy,w*.018,w*.018,'#31154c');
    oval(g,xx,yy,w*(.008+.0024*l),w*(.008+.0024*l),color);
    oval(g,xx-w*.003,yy-w*.005,w*.004,w*.004,'#fffeed')
   }
  }
  if(n==='smg'&&(L>=2||f>.01)){
   for(let k=0;k<3;k++){
    const a=(t*(L>=2?10:3)+k*tau/3);
    if(cos(a)>-.3)oval(g,.82*w,(.445+.071*sin(a))*h,.059*w,.019*h,f>.25?'#ffeab4':'#9bf7ff')
   }
  }
  if(n==='swirl'&&(L>=2||f>.01)){
   g.save();g.translate(.718*w,.48*h);g.rotate(t*(L>=2?5:1.3));g.lineCap='round';
   for(let j=0;j<3;j++)arc(g,0,0,w*.137,'#fffbcfcd',w*.017,j*tau/3,j*tau/3+.41);
   g.restore()
  }
  if(f>.01||L===3){
   const px=(n==='rose'?.74:n==='glove'?.74:.89)*w,py=h*(n==='rose'?.50:.43);
   if(f>.01){g.save();g.globalAlpha*=f;shine(g,px,py,w*.34,n==='smg'?'#ff5725f0':'#fffba5e0');g.restore()}
   if(L===3){const r=.024*w*(1+.5*sin(t*7));star(g,px,py-.13*h,r,'#fffce2',t,4);star(g,w*.19,h*.34,r*.74,'#ffffe0',-t,4)}
  }
  g.restore()
 }
 const bursts=[],gates=new Map(),cooldown=new Map();
 const pair=(p,q)=>min(p.i,q.i)*10+max(p.i,q.i);
 const near=(p,q)=>abs(p.x-q.x)<104&&abs(p.y-q.y)<58;
 const clear=()=>{bursts.length=0;gates.clear();cooldown.clear()};
 function nearby(P,t,mates){
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){
   const p=P[i],q=P[j],key=pair(p,q);
   if(p.dead||q.dead||p.out||q.out||p.inv>0||q.inv>0||mates(p,q)||!near(p,q))continue;
   // In a five-player pile-up ten pairs qualify at once; more portals would only overlap.
   if(!gates.has(key)&&gates.size>=5-api.level)continue;
   const gate=gates.get(key)||{start:t};
   gate.x=(p.x+q.x)/2;gate.y=max(p.y,q.y);gate.seen=t;gates.set(key,gate)
  }
  for(const [k,f] of gates)if(t-f.seen>.34)gates.delete(k);
  for(let i=bursts.length-1;i>=0;i--)if(t-bursts[i].t>.73)bursts.splice(i,1)
 }
 function impact(p,q,wp,t){
  if(!p||!q||p===q||p.dead||p.out||q.dead||q.out||q.inv>0||(!colors[wp]&&!['heavy','throw','slam'].includes(wp)))return;
  const k=pair(p,q),roll=near(p,q)&&!(p.inv>0)&&(cooldown.get(k)??-5)<t;
  if(roll){
   cooldown.set(k,t+1.35);
   gates.set(k,{start:t-.2,x:(p.x+q.x)*.5,y:max(p.y,q.y),seen:t+.13});
  }
  const prev=bursts[bursts.length-1];
  if(prev?.q===q.i&&prev?.wp===wp&&t-prev.t<.055&&!roll)return;
  if(bursts.length>17)bursts.shift();
  bursts.push({t,wp,L:grade(p.loadout?.[wp]),x:q.x,y:q.y-26,q:q.i,px:p.x,py:p.y-29,dir:Math.sign(q.x-p.x)||p.face,roll});return roll
 }
 function portals(g,t){
  for(const f of gates.values()){
   const b=min(1,(t-f.start)*6,(.34+f.seen-t)*4);if(b<=0)continue;
   g.save();g.translate(f.x,f.y+2);g.scale(b,.32*b);
   shine(g,0,0,85,'#84fffee6');oval(g,0,0,59,59,'#251046ed');
   g.lineCap='round';
   for(let j=0;j<6;j+=api.level>1?2:1){
    const r=62-j*9,a=t*(3+j*.6)+j*2;
    arc(g,0,0,r,j%2?'#8b56ff':'#40ffee',j?4:7,a,a+4.7);
    if(!api.level)arc(g,0,0,r+1,'#fffdeb',2,a+.8,a+1.65)
   }
   g.restore();if(api.level>1)continue;
   g.save();g.globalAlpha*=b;
   for(let j=0;j<9;j+=api.level?2:1){const a=j*2.4+t*4;star(g,f.x+cos(a)*55*b,f.y-((j*.31+t*1.7)%1)*49,3+1.4*sin(a),j%2?'#aaffff':'#ebb2ff',a,4)}
   g.restore()
  }
 }
 function note(g,x,y,r,c){
  g.save();g.translate(x,y);g.rotate(-.27);oval(g,0,0,r*.46,r*.31,c);
  g.fillStyle=c;g.fillRect(.25*r,-r*1.33,.19*r,1.33*r);oval(g,.55*r,-1.26*r,.36*r,.18*r,c,.47);g.restore()
 }
 function rose(g,x,y,r,t){
  for(let k=0;k<7;k++){const a=k*tau/7+t;oval(g,x+r*.58*cos(a),y+r*.58*sin(a),r*.5,r*.41,k%2?'#ff4060':'#ff7383',a)}
  oval(g,x,y,r*.55,r*.55,'#cd1245');arc(g,x,y,r*.27,'#ffac9c',r*.15,t,t+4.7)
 }
 const always=new Set(['gum','rocket','rose','swirl','band']);
 function trail(g,b,t,L=b.lv||0){
  const n=b.t,c=colors[n],low=api.level;if(!c)return;
  if((L<2||low>1)&&!always.has(n))return;
  g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.vy||0,b.vx||1));g.lineCap='round';
  if(n==='rocket'){
   for(let i=7;i>0;i-=low?2:1){g.globalAlpha=.79-i*.09;const y=8*sin(i*.77-t*17);
    oval(g,-20-i*13,y,6+i*1.4,6+i*1.3,i<3?'#ffad30':'#fff2de')}
  }else if(n==='swirl'||n==='gum'||n==='rose'){
   const rainbow=n==='swirl', gum=n==='gum';
   const bends=low?7:14;
   for(let j=0;j<(rainbow?6:2);j+=rainbow&&low>1?2:1){
    g.strokeStyle=rainbow?palette[j]:gum?j?'#ffbbe4':c:j?'#c7fb7c':'#38a458';g.lineWidth=rainbow?3:gum?j?2:6:j?1:4;
    g.beginPath();for(let k=0;k<=bends;k++){
     const u=k/bends;g.lineTo(-u*(L>=2?110:61),sin(u*5-t*13)*u*11+(rainbow?(j-2.5)*2.7:gum?j*sin(u*6)*4:j))
    }g.stroke()
   }
   if(n==='rose')for(let i=1;i<4;i++)oval(g,-18*i,cos(i+t*8)*7,5,2.5,i===2?'#56ba28':'#ff708d',i+t*5)
  }else if(n==='band'){
   for(let i=1;i<4;i++){
    arc(g,-i*23,0,8+i*4,i%2?'#8af7ff':'#ffe487',2,-.9,.9);
    note(g,-i*24,sin(t*14+i)*12,7,i%2?'#6430cd':'#ff5792')
   }
  }else for(let j=1;j<6;j+=low?2:1){g.globalAlpha=1-j*.13;
   star(g,-j*12,sin(j+t*28)*(n==='shot'?7:3),n==='smg'?2.6:4,n==='shot'?palette[j]:c,t*13+j,4)}
  if(L===3&&low<2){g.globalAlpha=1;star(g,-36,-9,5,'#fff899',t*9,4)}
  g.restore()
 }
 function effects(g,t){
  for(const f of bursts){
   const age=t-f.t,u=age/(f.roll?.68:f.L===3?.56:.38);
   if(u<0||u>=1)continue;
   const n=f.wp,c=colors[n]||'#aa61ec',count=(f.L===3?11:7)-2*api.level,rad=(1-(1-u)**3)*(f.L===3?73:48);
   g.save();g.translate(f.x,f.y);g.globalAlpha*=min(1,2*(1-u));g.lineCap='round';
   if(n==='rocket'||n==='glove'&&!f.roll||f.L===3&&!f.roll){
    arc(g,0,0,rad*(n==='rocket'?1.86:1),f.L===3?'#ffdf52':c,4*(1-u)+.8);
    arc(g,0,0,rad*.65,'#fff6bf',2)
   }
   for(let j=0;j<count;j++){
    const a=j*tau/count+u*.79, r=rad*(.72+.26*sin(j*7.1+2)),x=r*cos(a),y=r*sin(a)+u*u*21-10*u;
    const tint=palette[j%6];
    if(n==='gum'||n==='rose'){
     g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(x*.85+sin(j)*17,y*.35,x,y);
     g.strokeStyle=n==='gum'?'#ff6ec2':'#369a32';g.lineWidth=n==='gum'?3.6*(1-u):2;g.stroke();
     oval(g,x,y,6,3,n==='gum'?'#ff9ad7':j%2?'#f83163':'#9eef3b',a+u*5)
    }else if(n==='band'){note(g,x,y,11,tint);if(j<3)arc(g,0,0,rad*(j+1)/3,'#55f6ff',1.7)}
    else if(n==='shot'){g.save();g.translate(x,y);g.rotate(j+u*9);g.fillStyle=tint;g.fillRect(-2,-5,5,10);g.restore()}
    else if(n==='smg')oval(g,x,y,8,1.8,j%2?c:'#fff9a6',a);
    else if(n==='pistol'){oval(g,x,y,4.5,4,j%2?tint:c);oval(g,x-1,y-1,1.6,1,'#fff')}
    else if(n==='swirl'){oval(g,x,y,7,6,tint);arc(g,x,y,4,'#fffabc',2,a+u*6,a+u*6+4)}
    else star(g,x,y,4+4*(1-u),j%2?c:'#fffbb7',a+u*8)
   }
   if(n==='rose')rose(g,0,0,22*sin(Math.PI*u)**.6,u*3);
   if(n==='glove')star(g,0,0,20*(1-u),'#ffd538',u,8);
   if(n==='rocket')shine(g,0,0,45*(1-u)+1,'#ffd248df');
   if(f.L===3)for(let j=0;j<3;j++){const a=tau*j/3+u*4;star(g,rad*cos(a),rad*sin(a),8,'#ffed82',a,4)}
   g.restore();
   if(f.roll&&u<.85){
    const v=u/.85,a=-1.08+1.44*sin(Math.PI*v)**.72,w=92+16*sin(Math.PI*v);
    g.save();g.globalAlpha*=min(1,(1-v)*5);g.translate(f.px+f.dir*16,f.py+8);g.scale(f.dir,1);
    arc(g,0,0,w*.84,'#ffffc2bc',6,a-.73,a);
    arc(g,0,0,w*.91,'#53fafccc',3,a-.56,a);
    g.rotate(a);
    oval(g,w*.49,0,w*.46,w*.123,'#43142792');
    if(images.roller.naturalWidth)g.drawImage(images.roller,-6,-w*.109,w,w*.218);
    g.restore()
   }
  }
 }
 // level follows the game's quality ladder: 0 full, 1 and 2 thin the extras out, 3 switches them off in game.js.
 const api={level:0,ready,first,rest,warm,ids,arms,images,stock,grade,model,select,markShot,recoil,body,victory,drawModel,motion,nearby,impact,clear,portals,trail,effects};
 return api
})();

'use strict';

/* Hamur karakter ve silah çizimi.
   Karakter kafası bir küre gibi modellenir: yüz parçaları ve aksesuarlar kürenin
   üstündeki noktalara bağlıdır, yaw açısıyla döndürülüp derinliğe göre sıralanır.
   Silahlar kalınlık katmanlarıyla (ekstrüzyon) 3B gibi çizilir. */
window.SavrulWorkshopArt = (() => {
  const shop = window.SavrulWorkshop;
  const cream = '#fff2d2', ink = '#2a2118';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const usedColors = new Map();
  const TAU = Math.PI * 2;

  function colors(hex) {
    if (usedColors.has(hex)) return usedColors.get(hex);
    const number = parseInt(hex.slice(1), 16);
    const rgb = [number >> 16, number >> 8 & 255, number & 255];
    const mix = (target, amount) => 'rgb(' + rgb.map((n, i) => Math.round(n + (target[i]-n)*amount)).join(',') + ')';
    const shades = { body: hex, light: mix([255,246,226], .32), dark: mix([35,21,35], .45), deep: mix([35,21,35], .62) };
    usedColors.set(hex, shades);
    return shades;
  }
  /* Yumuşak hamur topu: içten ışık, kenarda koyulaşma ve küçük parlak nokta. */
  function clay(ctx, x, y, rx, ry, hex, angle = 0, shine = true) {
    if (rx <= .05 || ry <= .05) return;
    const color = colors(hex);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(rx,ry);
    const paint = ctx.createRadialGradient(-.36,-.42,.02,.04,.12,1.1);
    paint.addColorStop(0,color.light);
    paint.addColorStop(.55,color.body);
    paint.addColorStop(.93,color.dark);
    paint.addColorStop(1,color.deep);
    ctx.fillStyle=paint;
    ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();
    if(shine&&rx>4&&ry>4){
      ctx.fillStyle='rgba(255,255,255,.32)';
      ctx.beginPath();ctx.ellipse(-.38,-.46,.2,.12,-.6,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  function dot(ctx, x, y, rx, ry, color) {
    if (rx <= .05 || ry <= .05) return;
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();
  }
  function line(ctx, color, width, points) {
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.stroke();
  }
  function star(ctx, x, y, r, color, sx = 1) {
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5-Math.PI/2, radius=i%2?r*.46:r;
      ctx[i?'lineTo':'moveTo'](x+Math.cos(angle)*radius*sx,y+Math.sin(angle)*radius);
    }
    ctx.closePath();ctx.fill();
  }
  const ease = t => t<.5?2*t*t:1-(-2*t+2)**2/2;

  /* ---------- sevinç: dans + söz ---------- */
  const CHEER_WORDS = { yay: 'Yaşa!', wow: 'Vay!', ta: 'Ta da!', slide: 'Kaydım!', flip: 'Hop!' };
  const CHEER_LEN = 2.4;
  function cheerPose(id, t) {
    const p = { dx: 0, lift: 0, tilt: 0, yaw: 0, sx: 1, sy: 1, step: 0, glide: false };
    if (!CHEER_WORDS[id] || reducedMotion.matches) return p;
    const u = t % CHEER_LEN;
    if (id === 'flip') {
      const phase = Math.min(1, u / 1.05);
      const arc = 4 * phase * (1 - phase);
      p.lift = 30 * arc;
      p.tilt = Math.sin(phase * TAU) * .42;
      p.yaw = ease(phase) * TAU * 2;
      p.sy = 1 + .12 * arc - .22 * Math.sin(Math.min(1, Math.max(0, u - 1.05) / .32) * Math.PI);
      p.sx = 1 / p.sy;
    } else if (id === 'yay') {            // iki zıplama, inişte basılma
      const h = Math.abs(Math.sin(u*Math.PI*2.4));
      p.lift = u<1.7?h*20:0; const land = u<1.7?Math.max(0,1-h*4):0;
      p.sy = 1+(h-.25)*.12-land*.12; p.sx = 1/p.sy;
      p.tilt = Math.sin(u*9)*.08; p.step = Math.sin(u*15);
    } else if (id === 'wow') {     // tam tur dönüş
      const s = Math.min(1,u/1.1);
      p.yaw = ease(s)*TAU; p.lift = Math.sin(s*Math.PI)*12;
      p.sy = 1+Math.sin(s*Math.PI)*.08; p.sx = 1/p.sy;
    } else if (id === 'ta') {      // sağa sola sallanıp poz verme
      const s = Math.min(1,u/1.4);
      p.tilt = Math.sin(u*7)*.2*(1-s*.6); p.dx = Math.sin(u*7)*7*(1-s*.5);
      p.step = Math.sin(u*14); p.yaw = Math.sin(u*3.5)*.35;
      if (u>1.4){ const k=Math.min(1,(u-1.4)/.2); p.sy=1-.1*Math.sin(k*Math.PI); p.sx=1/p.sy; p.lift=k*4 }
    } else if (id === 'slide') {   // geri geri kayma (ay yürüyüşü)
      const s = (u%1.2)/1.2;
      p.dx = 18-ease(Math.min(1,u/2))*36; p.yaw = .95; p.tilt = -.12;
      p.step = Math.sin(s*TAU); p.glide = true;
      p.sy = 1+Math.sin(u*10)*.03; p.sx = 1/p.sy;
    }
    return p;
  }
  /* Ağızdan çıkan söz balonu. (x,y) ağzın ekran konumu. */
  function bubble(ctx, x, y, text, scale = 1, age = 1, maxX = Infinity) {
    if (!text) return;
    const pop = reducedMotion.matches ? 1 : Math.min(1, age/.18);
    const s = scale*(pop<1 ? .4+pop*.75 : 1);
    ctx.save();
    ctx.translate(x,y);ctx.scale(s,s);
    ctx.font='800 24px "Baloo 2",system-ui,sans-serif';
    const w=Math.max(54,ctx.measureText(text).width+26),h=38,flip=x+(14+w)*s>maxX,bx=flip?-14-w:14,by=-h-26;
    ctx.fillStyle='#2a211833';
    roundRect(ctx,bx+2,by+4,w,h,16);ctx.fill();
    ctx.fillStyle='#fffaf0';ctx.strokeStyle=ink;ctx.lineWidth=3;
    const tx=flip?bx+w-30:bx+14;ctx.beginPath();ctx.moveTo(flip?-4:4,-4);ctx.lineTo(tx,by+h-2);ctx.lineTo(tx+16,by+h-2);ctx.closePath();ctx.fill();ctx.stroke();
    roundRect(ctx,bx,by,w,h,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fffaf0';ctx.fillRect(tx+1,by+h-5,14,6);
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,bx+w/2,by+h/2+1);
    ctx.restore();
  }
  function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}

  /* ---------- karakter ---------- */
  /* Yüz ifadeleri: normal, kahkaha, kizgin, sirit, gul, havali, korku.
     Göz ve ağız yerine çizilir; 'normal' karakterin kendi göz/ağız seçimini kullanır. */
  const EXPRESSIONS=['normal','kahkaha','kizgin','sirit','gul','havali','korku'];
  function expressEye(ctx,expr,e,k,side,large,lid,brow){
    if(expr==='kahkaha'){
      line(ctx,ink,3.6,[[e.x-9*k,e.y+3],[e.x,e.y-6],[e.x+9*k,e.y+3]]);
      if(side>0)dot(ctx,e.x+12*k,e.y+9,2.6*k,3.6,'#7fd0ff');
      return true;
    }
    if(expr==='havali'){
      ctx.save();ctx.fillStyle='#231a2c';ctx.beginPath();ctx.ellipse(e.x,e.y+1,14.5*k,11,0,0,TAU);ctx.fill();
      ctx.fillStyle='#ffffff66';ctx.beginPath();ctx.ellipse(e.x-5*k,e.y-3,4*k,2.2,-.4,0,TAU);ctx.fill();ctx.restore();
      line(ctx,'#231a2c',3.5,[[e.x-side*13*k,e.y-4],[e.x-side*18*k,e.y-5]]);
      line(ctx,'#231a2c',3.5,[[e.x-14*k,e.y-7],[e.x+14*k,e.y-7]]);
      return true;
    }
    if(expr==='korku'){
      clay(ctx,e.x,e.y,(large?15:12.5)*k,large?18:16,cream,0,false);
      dot(ctx,e.x,e.y+1,2.6*k,3.2,ink);
      line(ctx,brow,3,[[e.x+side*11*k,e.y-14],[e.x-side*8*k,e.y-21]]);
      return true;
    }
    return false;
  }
  function expressLid(ctx,expr,e,k,side,large,lid,brow){
    const w=(large?14:11)*k+2,h=large?17:14;
    if(expr==='kizgin'){
      ctx.save();ctx.beginPath();ctx.ellipse(e.x,e.y,w-1.5,h,0,0,TAU);ctx.clip();ctx.fillStyle=lid;ctx.beginPath();
      ctx.moveTo(e.x+side*w,e.y-h-3);ctx.lineTo(e.x-side*w,e.y-h-3);ctx.lineTo(e.x-side*w,e.y-1);ctx.lineTo(e.x+side*w,e.y-h*.55);ctx.closePath();ctx.fill();ctx.restore();
      line(ctx,brow,4,[[e.x+side*(w+1),e.y-h*.6],[e.x-side*(w+1),e.y-1]]);
    }else if(expr==='sirit'){
      ctx.save();ctx.beginPath();ctx.ellipse(e.x,e.y,w-1.5,h,0,0,TAU);ctx.clip();ctx.fillStyle=lid;ctx.beginPath();ctx.rect(e.x-w,e.y-h-3,w*2,h*.8);ctx.fill();ctx.restore();
      line(ctx,brow,3,[[e.x-w,e.y-h*.2-3],[e.x+w,e.y-h*.2-4]]);
    }else if(expr==='gul'){
      ctx.save();ctx.globalAlpha=.45;dot(ctx,e.x+side*3*k,e.y+15,7*k,3.6,'#f2788c');ctx.restore();
    }
  }
  function expressMouth(ctx,expr,m,mf,tick){
    if(expr==='normal')return false;
    ctx.strokeStyle=ink;ctx.lineCap='round';ctx.lineJoin='round';
    if(expr==='kahkaha'){
      const o=reducedMotion.matches?0:Math.abs(Math.sin(tick*18))*2;
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(m.x-10*mf,m.y-4);ctx.quadraticCurveTo(m.x,m.y-6,m.x+10*mf,m.y-4);ctx.quadraticCurveTo(m.x+9*mf,m.y+9+o,m.x,m.y+10+o);ctx.quadraticCurveTo(m.x-9*mf,m.y+9+o,m.x-10*mf,m.y-4);ctx.fill();
      dot(ctx,m.x,m.y+6+o*.6,5*mf,3,'#e8687a');
    }else if(expr==='kizgin'){
      ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(m.x-8*mf,m.y+3);ctx.quadraticCurveTo(m.x,m.y-5,m.x+8*mf,m.y+3);ctx.stroke();
    }else if(expr==='sirit'){
      ctx.save();ctx.translate(m.x,m.y);ctx.rotate(-.12);dot(ctx,0,-1,10*mf,5.6,ink);dot(ctx,0,-2.6,8*mf,2.4,cream);ctx.restore();
    }else if(expr==='gul'){
      ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(m.x-9*mf,m.y-4);ctx.quadraticCurveTo(m.x,m.y+7,m.x+9*mf,m.y-4);ctx.stroke();
    }else if(expr==='havali'){
      ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(m.x-7*mf,m.y);ctx.quadraticCurveTo(m.x+2*mf,m.y+3,m.x+9*mf,m.y-4);ctx.stroke();
    }else if(expr==='korku'){
      ctx.lineWidth=2.6;ctx.beginPath();for(let q=0;q<=6;q++)ctx[q?'lineTo':'moveTo'](m.x+(q-3)*3*mf,m.y+(q%2?-2:2));ctx.stroke();
    }else return false;
    return true;
  }
  function paint(ctx, setup, x, y, size, opts = {}) {
    const color=shop.pickColor(setup.body);
    const frame=opts.frame || 0, tick=opts.time || 0;
    const pose=opts.cheer ? cheerPose(opts.cheer, opts.cheerTime ?? tick) : null;
    const walking=frame===1||frame===2, air=frame===3||frame===4||frame===6;
    const wave=reducedMotion.matches?0:Math.sin(tick*9);
    const slide=setup.motion==='slide';
    let movement=slide?0:(frame===1?-1:frame===2?1:0);
    if(pose&&pose.step&&!pose.glide)movement=pose.step;
    const ry=frame===5?.72:frame===6?1.14:frame===3?1.06:1;
    const rx=frame===5?1.1:frame===6?.86:frame===3?.95:1;
    let lift=air?(frame===4?7:3):setup.motion==='bounce'?Math.abs(wave)*(walking?5:2):0;
    const yaw=(opts.yaw ?? (opts.front?0:.45))+(pose?pose.yaw:0);
    const cy=Math.cos(yaw), sy=Math.sin(yaw);
    const hairColor='#593644';
    if(pose)lift+=pose.lift;
    ctx.save();
    ctx.translate(x+(pose?pose.dx*size/100:0),y-lift*size/100);
    ctx.scale(size/100,size/100);
    if(pose)ctx.scale(pose.sx,pose.sy);
    if(setup.motion==='wobble'&&frame!==5)ctx.rotate(wave*.085);
    if(setup.motion==='spring'&&!air&&frame!==5&&!reducedMotion.matches){
      const hop=Math.abs(Math.sin(tick*8));
      const squash=1+(hop-.55)*(walking?.32:.10);
      ctx.translate(0,-hop*(walking?12:3));
      ctx.scale(1/squash,squash);
    }
    if(frame===4)ctx.rotate(.28);
    if(pose)ctx.rotate(pose.tilt);
    /* Kayar gibi: yürürken öne eğilip ayaklar birlikte süzülür, arkada toz izi kalır. */
    const gliding=(slide&&walking)||(pose&&pose.glide);
    if(gliding&&!reducedMotion.matches){
      const dir=pose&&pose.glide?1:-1;
      for(let k=0;k<3;k++){
        const ph=(tick*2.4+k/3)%1;
        ctx.globalAlpha=(1-ph)*.55;
        dot(ctx,dir*(26+ph*30)+(k-1)*4,-5-ph*6,5+ph*5,3.5+ph*3,'#fff6e2');
      }
      ctx.globalAlpha=1;
      if(!pose)ctx.rotate(.13);
    }
    const glideBob=gliding&&!reducedMotion.matches?Math.sin(tick*6)*1.5:0;

    /* ayaklar: derinliğe göre önce arkadaki */
    const feet=[-1,1].map(side=>{
      const fx=side*20+(side<0?-movement*5:movement*5);
      const lift=(side<0?(movement<0?-4:0):(movement>0?-4:0));
      return { x: fx*cy, z: -fx*sy, y: -7+lift+glideBob, a: side*movement*.28*cy, rx: 15*Math.max(.62,Math.abs(cy)) };
    }).sort((a,b)=>a.z-b.z);
    for(const f of feet)clay(ctx,f.x,f.y,f.rx,8,color,f.a);

    ctx.translate(0,-14+glideBob);
    ctx.scale(rx,ry);
    const headY=-35, R=42;
    /* küre üstünde nokta → ekran */
    const P=(X,Y,Z)=>({ x: X*cy+Z*sy, y: headY+Y, z: Z*cy-X*sy });
    const S=(th,ph,r=R)=>P(r*Math.sin(th)*Math.cos(ph),-r*Math.sin(ph),r*Math.cos(th)*Math.cos(ph));
    const layers=[];
    const add=(z,fn)=>layers.push({z,fn});

    /* kulaklar */
    if(setup.ears==='round'){
      for(const side of [-1,1]){
        const p=S(side*1.25,.62,R+3),face=Math.abs(Math.cos(side*1.25+yaw));
        add(p.z,()=>{clay(ctx,p.x,p.y,12*Math.max(.45,face),13,color);clay(ctx,p.x,p.y,6*Math.max(.4,face),7,'#e49aa5',0,false)});
      }
    }else if(setup.ears==='bunny'){
      for(const side of [-1,1]){
        const p=S(side*.48,1.05,R-4),face=Math.max(.5,Math.abs(Math.cos(side*.48+yaw)));
        const tip={x:p.x+side*cy*6,y:p.y-24};
        add(p.z,()=>{clay(ctx,tip.x,tip.y,11*face,24,color,side*.18*cy);clay(ctx,tip.x,tip.y+2,5*face,15,'#e49aa5',side*.18*cy,false)});
      }
    }
    /* saç */
    if(setup.hair==='tuft'){
      [[-.35,1.2,-.7,15],[0,1.32,.12,17],[.35,1.18,.55,14]].forEach(([th,ph,a,h])=>{
        const p=S(th,ph,R+8);add(p.z+30,()=>clay(ctx,p.x,p.y,8,h,hairColor,a*cy));
      });
    }else if(setup.hair==='curl'){
      const spots=[[-.7,1],[-.25,1.15],[.2,1.15],[.65,1],[1.4,.9],[-1.4,.9],[2.2,.95],[-2.2,.95],[Math.PI,1]];
      for(const [th,ph] of spots){const p=S(th,ph,R+3);add(p.z,()=>clay(ctx,p.x,p.y,12,12,hairColor))}
    }else if(setup.hair==='spike'){
      [-.4,0,.4].forEach((th,i)=>{
        const a=S(th,1.15,R-4),b=S(th*1.5,1.35,R+20);
        add(a.z+30+i,()=>{line(ctx,colors(hairColor).dark,11,[[a.x,a.y],[b.x,b.y]]);line(ctx,hairColor,8,[[a.x,a.y],[b.x,b.y]]);dot(ctx,b.x-1.5,b.y+3,1.6,3,'#ffffff44')});
      });
    }
    /* aksesuarlar */
    const acc=setup.accessory;
    if(acc==='band'){
      const ring=[];for(let k=0;k<=40;k++)ring.push(S(k/40*TAU,.62,R+1.5));
      const seg=(front)=>{
        for(let k=0;k<40;k++){const a=ring[k],b=ring[k+1];if((a.z+b.z>=0)!==front)continue;
          line(ctx,front?'#b8293e':'#8e1f30',12,[[a.x,a.y],[b.x,b.y]]);}
        if(front)for(let k=0;k<40;k++){const a=ring[k],b=ring[k+1];if(a.z+b.z<0)continue;
          line(ctx,'#ec5a6c',4,[[a.x,a.y-3],[b.x,b.y-3]]);if(k%5===0)dot(ctx,a.x,a.y+1,2.2*Math.max(.3,a.z/R),3.4,cream);}
      };
      add(-R,()=>seg(false));add(R*.62,()=>seg(true));
      const knot=S(Math.PI,.62,R+5);
      add(knot.z,()=>{clay(ctx,knot.x,knot.y,7,6,'#b8293e');clay(ctx,knot.x-5*cy,knot.y+12,4.5,12,'#b8293e',.3);clay(ctx,knot.x+5*cy,knot.y+13,4.5,12,'#b8293e',-.3)});
    }else if(acc==='crown'){
      const base=.98,gold='#f3c13a';
      const ringPts=[];for(let k=0;k<=30;k++)ringPts.push(S(k/30*TAU,base,R+1));
      const band=(front)=>{for(let k=0;k<30;k++){const a=ringPts[k],b=ringPts[k+1];if((a.z+b.z>=0)!==front)continue;
        line(ctx,front?'#c98d14':'#a87210',10,[[a.x,a.y],[b.x,b.y]]);if(front)line(ctx,'#ffe07a',3,[[a.x,a.y-3],[b.x,b.y-3]])}};
      add(-R*.5,()=>band(false));
      for(let k=0;k<5;k++){
        const th=k/5*TAU,b=S(th,base,R+1),t={x:b.x*1.15,y:b.y-21};
        const w=7*Math.max(.35,Math.abs(Math.cos(th+yaw)));
        add(b.z+(b.z>0?R:0),()=>{
          ctx.fillStyle=b.z>0?gold:'#c98d14';ctx.beginPath();ctx.moveTo(b.x-w,b.y);ctx.quadraticCurveTo(t.x-2,t.y+8,t.x,t.y+3);ctx.quadraticCurveTo(t.x+2,t.y+8,b.x+w,b.y);ctx.closePath();ctx.fill();
          clay(ctx,t.x,t.y,4.5,4.5,b.z>0?'#ffd84d':'#d9a21c');
        });
      }
      add(R*.7,()=>{band(true);for(let k=0;k<5;k++){const g=S(k/5*TAU+TAU/10,base,R+3);if(g.z>2)clay(ctx,g.x,g.y,3.6*Math.max(.4,g.z/R),3.8,k%2?'#2a9d5c':'#e23b36')}});
    }else if(acc==='bow'){
      const p=S(0,-.78,R+4),f=Math.max(.2,Math.cos(yaw));
      add(p.z+5,()=>{clay(ctx,p.x-12*f,p.y,12*f,8,'#6d4cbc',.3);clay(ctx,p.x+12*f,p.y,12*f,8,'#6d4cbc',-.3);
        line(ctx,'#4b2f8c',2,[[p.x-17*f,p.y-3],[p.x-8*f,p.y+1]]);line(ctx,'#4b2f8c',2,[[p.x+17*f,p.y-3],[p.x+8*f,p.y+1]]);
        clay(ctx,p.x,p.y,5*f+1,6.5,'#f3c13a')});
    }else if(acc==='flower'){
      const p=S(-.95,.72,R+3),f=Math.max(.35,Math.abs(Math.cos(-.95+yaw)));
      add(p.z+4,()=>{for(let k=0;k<5;k++){const a=k/5*TAU;clay(ctx,p.x+Math.cos(a)*8*f,p.y+Math.sin(a)*8,6*f+.5,6,'#f07aa8')}clay(ctx,p.x,p.y,5*f+.5,5,'#f3c13a')});
    }else if(acc==='scarf'){
      const ring=[];for(let k=0;k<=36;k++)ring.push(S(k/36*TAU,-.72,R-1));
      const seg=(front)=>{for(let k=0;k<36;k++){const a=ring[k],b=ring[k+1];if((a.z+b.z>=0)!==front)continue;
        line(ctx,front?'#2a9d5c':'#1d6e40',13,[[a.x,a.y],[b.x,b.y]]);if(front&&k%3===0)line(ctx,'#f3c13a',3,[[a.x,a.y-4],[a.x,a.y+4]])}};
      add(-R,()=>seg(false));add(R*.75,()=>seg(true));
      const t=S(-.55,-.8,R+2);
      add(t.z+6,()=>{clay(ctx,t.x,t.y+12,6*Math.max(.4,Math.cos(-.55+yaw)),13,'#2a9d5c',.15)});
    }
    /* gözler */
    const pupilShift=4*sy, expr=opts.expr||'normal', lidColor=colors(color).body, browInk='#3a2418';
    if(setup.eyes!=='none'){
      for(const side of [-1,1]){
        const e=S(side*.37,.14),f=Math.cos(side*.37+yaw);
        if(f<.18)continue;
        const k=f;
        add(e.z,()=>{
          const large=setup.eyes==='wide', sleepy=setup.eyes==='sleepy';
          if(frame!==5&&expressEye(ctx,expr,e,k,side,large,lidColor,browInk))return;
          clay(ctx,e.x,e.y,(large?14:11)*k,large?17:sleepy?8:14,cream,0,false);
          const px=e.x+pupilShift*k;
          if(frame===5){
            ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();
            for(let q=0;q<=28;q++){const t=q/28,a=t*Math.PI*4,r=6*(1-t);ctx[q?'lineTo':'moveTo'](px+Math.cos(a)*r*k,e.y+Math.sin(a)*r)}
            ctx.stroke();
          }else if(setup.eyes==='star'){
            star(ctx,px,e.y,8,ink,k);
          }else{
            dot(ctx,px,e.y+(frame===6?2:0),(large?6.2:4.8)*k,sleepy?4:6.4,ink);
            dot(ctx,px-1.4*k,e.y-2,1.25*k,1.25,'#fff');
          }
          if(sleepy)line(ctx,colors(color).dark,2.5,[[e.x-10*k,e.y-6],[e.x+10*k,e.y-6]]);
          if(frame!==5)expressLid(ctx,expr,e,k,side,large,lidColor,browInk);
        });
      }
    }
    if(acc==='glasses'){
      const L=S(-.37,.14,R+3),Rr=S(.37,.14,R+3);
      if(L.z>0||Rr.z>0)add(R+5,()=>{
        const fl=Math.max(.12,Math.cos(-.37+yaw)),fr=Math.max(.12,Math.cos(.37+yaw));
        ctx.lineWidth=4;ctx.strokeStyle='#3b2a4a';
        if(L.z>0){ctx.beginPath();ctx.ellipse(L.x,L.y,15*fl,15,0,0,TAU);ctx.stroke()}
        if(Rr.z>0){ctx.beginPath();ctx.ellipse(Rr.x,Rr.y,15*fr,15,0,0,TAU);ctx.stroke()}
        if(L.z>0&&Rr.z>0)line(ctx,'#3b2a4a',4,[[L.x+15*fl,L.y-2],[Rr.x-15*fr,Rr.y-2]]);
        ctx.fillStyle='rgba(180,225,255,.22)';
        if(L.z>0){ctx.beginPath();ctx.ellipse(L.x,L.y,13*fl,13,0,0,TAU);ctx.fill()}
        if(Rr.z>0){ctx.beginPath();ctx.ellipse(Rr.x,Rr.y,13*fr,13,0,0,TAU);ctx.fill()}
      });
    }
    /* ağız */
    const m=S(0,-.39),mf=Math.max(.15,Math.cos(yaw));
    if(m.z>2){
      const talking=pose&&opts.bubble&&!reducedMotion.matches&&((opts.cheerTime??tick)%CHEER_LEN)<1.6;
      add(m.z,()=>{
        if(talking)dot(ctx,m.x,m.y+1,7*mf,6+Math.abs(Math.sin((opts.cheerTime??tick)*16))*3,ink);
        else if(frame!==5&&frame!==6&&expressMouth(ctx,expr,m,mf,tick));
        else if(frame===6||setup.mouth==='surprise')dot(ctx,m.x,m.y,5.8*mf,7.2,ink);
        else if(setup.mouth==='smile'){
          ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
          ctx.moveTo(m.x-8*mf,m.y-4);ctx.quadraticCurveTo(m.x,m.y+6,m.x+8*mf,m.y-4);ctx.stroke();
        }else if(setup.mouth==='grin'){
          dot(ctx,m.x,m.y-1,9*mf,5.8,ink);dot(ctx,m.x,m.y-2.5,7*mf,2.5,cream);
        }
      });
    }
    /* çiz: arkadakiler → kafa → öndekiler */
    layers.sort((a,b)=>a.z-b.z);
    for(const l of layers)if(l.z<0)l.fn();
    clay(ctx,0,headY,R,R,color);
    for(const l of layers)if(l.z>=0)l.fn();
    const mouth={x:m.x,y:m.y};
    ctx.restore();
    if(opts.bubble&&pose&&CHEER_WORDS[opts.cheer]){
      const age=(opts.cheerTime??tick)%CHEER_LEN;
      if(age<1.9){
        const sc=size/100;
        bubble(ctx,x+(pose.dx+mouth.x*pose.sx)*sc,y-(lift+14)*sc+mouth.y*sc,CHEER_WORDS[opts.cheer],sc*.9,age,opts.maxX);
      }
    }
  }

  /* ---------- silahlar ---------- */
  /* Yükseltme parçalarının resim üzerindeki yerleri (0–1). ring: namlu halkası [x,y,yükseklik] */
  const ANCHOR = {
    pistol: { ring:[.58,.3,.42], tip:[.92,.3], bat:null },
    smg:    { ring:[.7,.44,.33], tip:[.95,.44], bat:[.6,.74] },
    shot:   { ring:[.5,.42,.46], tip:[.93,.4], bat:[.27,.16] },
    rocket: { ring:[.42,.33,.52], tip:[.98,.33], bat:[.62,.72] },
    glove:  { ring:[.45,.4,.26], tip:[.86,.44], bat:[.14,.2] }
  };
  const LEVEL_COLOR = ['', '#f08a24', '#e23b36', '#f3c13a'];
  function decorate(ctx, name, x, y, w, h, up, t) {
    const a = ANCHOR[name]; if (!a || !up) return;
    const dmg = up.damage||0, dur = up.duration||0;
    if (dmg) {
      const c = LEVEL_COLOR[dmg], rw = Math.max(2.5,w*.045), rh = a.ring[2]*h*1.12;
      for (let i=0;i<dmg;i++) {
        const cx = x+a.ring[0]*w+(i-(dmg-1)/2)*rw*1.9, cy = y+a.ring[1]*h;
        const g = ctx.createLinearGradient(cx-rw,0,cx+rw,0);
        g.addColorStop(0,colors(c).dark);g.addColorStop(.45,colors(c).light);g.addColorStop(1,colors(c).dark);
        ctx.fillStyle=g;roundRect(ctx,cx-rw/2,cy-rh/2,rw,rh,rw/2);ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(cx-rw*.15,cy-rh*.38,rw*.22,rh*.3);
      }
      if (dmg>=2) { // namlu üstünde hamur dikenleri
        const cx=x+a.ring[0]*w, top=y+a.ring[1]*h-a.ring[2]*h*.56;
        for(let i=-1;i<=1;i++){
          ctx.fillStyle=i?colors(c).dark:c;ctx.beginPath();
          const bx=cx+i*w*.07;ctx.moveTo(bx-w*.03,top+2);ctx.lineTo(bx,top-h*.13);ctx.lineTo(bx+w*.03,top+2);ctx.closePath();ctx.fill();
        }
      }
      if (dmg>=3) { // altın namlu ucu ve kıvılcımlar
        const tx=x+a.tip[0]*w, ty=y+a.tip[1]*h, r=Math.max(3,h*.1);
        clay(ctx,tx,ty,r*.7,r*1.4,'#f3c13a',0,false);
        if(!reducedMotion.matches)for(let k=0;k<4;k++){
          const an=t*3+k*TAU/4, rr=h*.28;
          ctx.globalAlpha=.55+.45*Math.sin(t*7+k);
          star(ctx,tx+Math.cos(an)*rr*.6,ty+Math.sin(an)*rr,Math.max(2,h*.07),'#ffe07a');
        }
        ctx.globalAlpha=1;
      }
    }
    if (dur && a.bat) { // yeşil hamur pil, dolu hücre sayısı = seviye
      const bw=w*.2, bh=Math.max(5,h*.12), bx=x+a.bat[0]*w-bw/2, by=y+a.bat[1]*h-bh/2;
      ctx.fillStyle='#1d6e40';roundRect(ctx,bx-1,by+1,bw+2,bh+1,bh/2);ctx.fill();
      ctx.fillStyle='#2a9d5c';roundRect(ctx,bx,by,bw,bh,bh/2);ctx.fill();
      ctx.fillStyle='#1d6e40';ctx.fillRect(bx+bw,by+bh*.3,Math.max(1.5,bw*.07),bh*.4);
      for(let i=0;i<3;i++){
        ctx.fillStyle=i<dur?'#ffe07a':'#145233';
        roundRect(ctx,bx+bw*.1+i*bw*.28,by+bh*.22,bw*.22,bh*.56,1.5);ctx.fill();
      }
    }
  }
  function drawWeapon(ctx, image, x, y, w, h, skin, extra) {
    ctx.save();
    if(extra&&extra.damage>=3&&!reducedMotion.matches){
      const t=extra.time||0,g=ctx.createRadialGradient(x+w/2,y+h/2,1,x+w/2,y+h/2,w*.7);
      g.addColorStop(0,'rgba(255,224,122,'+(.35+.15*Math.sin(t*5))+')');g.addColorStop(1,'rgba(255,224,122,0)');
      ctx.fillStyle=g;ctx.fillRect(x-w*.2,y-h*.3,w*1.4,h*1.6);
    }
    if(shop.filters[skin])ctx.filter=shop.filters[skin];
    ctx.drawImage(image,x,y,w,h);
    ctx.filter='none';
    if(extra)decorate(ctx,extra.name,x,y,w,h,extra,extra.time||0);
    ctx.restore();
  }
  /* Kalınlığı olan, istenen açıda döndürülebilen silah. */
  const flat=document.createElement('canvas'), dark=document.createElement('canvas');
  function drawWeapon3D(ctx, image, cx, cy, w, h, skin, extra, yaw = 0, pitch = 0) {
    const pad=Math.round(w*.25), W=Math.ceil(w+pad*2), H=Math.ceil(h+pad*2);
    for(const c of [flat,dark]){if(c.width!==W||c.height!==H){c.width=W;c.height=H}}
    const f=flat.getContext('2d'), d=dark.getContext('2d');
    f.clearRect(0,0,W,H);
    if(shop.filters[skin])f.filter=shop.filters[skin];
    f.drawImage(image,pad,pad,w,h);f.filter='none';
    if(extra)decorate(f,extra.name,pad,pad,w,h,extra,extra.time||0);
    d.clearRect(0,0,W,H);d.filter='brightness(.5) saturate(1.2)';d.drawImage(flat,0,0);d.filter='none';
    const c=Math.cos(yaw), s=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    const sx=Math.sign(c||1)*Math.max(.07,Math.abs(c)), depth=w*.13, layers=Math.max(6,Math.round(depth/1.6));
    if(extra&&extra.damage>=3&&!reducedMotion.matches){
      const t=extra.time||0,g=ctx.createRadialGradient(cx,cy,1,cx,cy,w*.75);
      g.addColorStop(0,'rgba(255,224,122,'+(.4+.15*Math.sin(t*5))+')');g.addColorStop(1,'rgba(255,224,122,0)');
      ctx.fillStyle=g;ctx.fillRect(cx-w,cy-h,w*2,h*2);
    }
    for(let k=layers;k>=0;k--){
      const q=k/layers, ox=-s*depth*q, oy=sp*depth*q;
      ctx.save();ctx.translate(cx+ox,cy+oy);ctx.scale(sx,Math.max(.2,cp));
      ctx.drawImage(k?dark:flat,-W/2,-H/2);
      ctx.restore();
    }
  }
  /* Dönen hamur coin */
  const coinCanvas=document.createElement('canvas');
  function coinFace(r){
    const S=Math.ceil(r*2+4);if(coinCanvas.width!==S){coinCanvas.width=coinCanvas.height=S}
    const g=coinCanvas.getContext('2d');g.clearRect(0,0,S,S);
    clay(g,S/2,S/2,r,r,'#f3c13a');
    g.lineWidth=Math.max(2,r*.08);g.strokeStyle='#c98d14';g.beginPath();g.arc(S/2,S/2,r*.74,0,TAU);g.stroke();
    g.font='800 '+Math.round(r*1.05)+'px "Baloo 2",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#ffe9a3';g.fillText('H',S/2-r*.04,S/2+r*.04);g.fillStyle='#a8670f';g.fillText('H',S/2,S/2+r*.1);
    return coinCanvas;
  }
  function drawCoin3D(ctx, cx, cy, r, yaw) {
    const face=coinFace(r), c=Math.cos(yaw), s=Math.sin(yaw), sx=Math.max(.06,Math.abs(c)), depth=r*.28;
    for(let k=8;k>=0;k--){
      const ox=-s*depth*k/8*Math.sign(c||1);
      ctx.save();ctx.translate(cx+ox,cy);ctx.scale(sx,1);
      if(k){ctx.fillStyle=k%2?'#b97a12':'#d39a1e';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill()}
      else ctx.drawImage(face,-face.width/2,-face.height/2);
      ctx.restore();
    }
  }
  return { paint, drawWeapon, drawWeapon3D, drawCoin3D, bubble, clay, cheerPose, CHEER_WORDS, CHEER_LEN, ANCHOR, EXPRESSIONS };
})();

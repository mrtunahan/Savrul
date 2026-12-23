'use strict';

const SavrulScenes = (() => {
  // The wave crest and the elimination check share a world coordinate.
  const edge = 664;
  const scenes = {
    bg_sunset: ['Kıtır Kule', 'leaves', '#874440', '#431f37', '#ffba51'],
    bg_lake: ['Şıpır Göl', 'water', '#3cb5be', '#155176', '#cefff0'],
    bg_night: ['Ay Pofuduğu', 'cloud', '#8972bc', '#382359', '#ffe88b'],
    bg_meadow: ['Hoplak Tepe', 'grass', '#6aa03b', '#285736', '#ffdf48'],
    bg_istanbul: ['Lokum Köprüsü', 'water', '#1a9daa', '#0a4864', '#aafff7'],
    bg_cappadocia: ['Balon Vadisi', 'dust', '#b66e47', '#643342', '#ffd196'],
    bg_kyoto: ['Kiraz Pagodası', 'petal', '#b96387', '#613457', '#ffd0e1'],
    bg_paris: ['Kruvasan Kemeri', 'water', '#588d98', '#243f54', '#ffd49c'],
    bg_venice: ['Gondol Geçidi', 'water', '#1c939b', '#193d60', '#93f8e3'],
    bg_rio: ['Mango Koyu', 'water', '#1fbdb5', '#106489', '#fff7bc'],
    bg_cairo: ['Karamel Piramit', 'sand', '#d89241', '#7b4326', '#ffe3a2'],
    bg_newyork: ['Neon Rıhtım', 'water', '#30549f', '#171f47', '#ffb86d'],
    bg_iceland: ['Buz Çatlağı', 'ice', '#467aaa', '#182440', '#b2faff'],
    bg_singapore: ['Işık Bahçesi', 'water', '#535094', '#21234c', '#ffacf6'],
    bg_pamukkale: ['Pamuk Teras', 'water', '#46bccb', '#17637f', '#f2ffff']
  };
  function theme(bg) {
    const [name, kind, top, deep, accent] = scenes[bg];
    return { bg, name, kind, top, deep, accent };
  }

  function line(g, color, width, ...points) {
    g.beginPath();
    g.strokeStyle=color;
    g.lineWidth=width;
    for(let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    g.stroke();
  }
  function oval(g,x,y,w,h,color,angle=0) {
    g.fillStyle=color;
    g.beginPath();
    g.ellipse(x,y,w,h,angle,0,Math.PI*2);
    g.fill();
  }
  /* Destekler ve alt sınır hamur parçalardan (art/haz/zemin.py) bir kez çizilir, sonra tek resim olarak basılır. */
  const pieces = ['d_kiris','d_ayak_p','d_ayak_v','d_kule','d_kaya','d_cephe_k','d_cephe_n','d_cephe_s','d_basamak','d_sicrat','d_toz','d_kirik','s_su','s_ot','s_puf','s_kum','s_buz'];
  const needs = { bg_istanbul:'d_kule', bg_sunset:'d_kiris', bg_paris:'d_ayak_p', bg_venice:'d_ayak_v', bg_kyoto:'d_cephe_k', bg_newyork:'d_cephe_n',
    bg_singapore:'d_cephe_s', bg_pamukkale:'d_basamak', bg_lake:'d_kaya', bg_rio:'d_kaya', bg_cappadocia:'d_kaya', bg_cairo:'d_kaya', bg_iceland:'d_kaya' };
  const rockColor = { bg_lake:'#8fa79a', bg_rio:'#d99a5c', bg_cappadocia:'#e08a5c', bg_cairo:'#eeb05c', bg_iceland:'#8ecdf4' };

  function cable(g, rope, color, dark, width, at) {
    const points=[];
    for(let i=0;i<=22;i++)points.push(at(i/22));
    line(g,dark,width+3,...points.flat());
    if(rope)rope(g,color,width,points);else line(g,color,width,...points.flat());
  }
  function suspension(g, p, decks, tower, rope) {
    const a=p.x+100, b=p.x+p.w-100, y=p.y, top=y-259;
    const [lower,upper]=decks.slice(3);
    for(const [left,right,start,end,sag] of [[p.x,a,y,top,18],[a,b,top,top,173],[b,p.x+p.w,top,y,18]]){
      const at = u => [left+(right-left)*u, start+(end-start)*u+4*sag*u*(1-u)];
      const n=Math.ceil((right-left)/42);
      for(let i=1;i<n;i++){
        const [x,h]=at(i/n);
        line(g,'#8a4a4a',4,x,h,x,y);line(g,'#ffc38c',2,x-.6,h,x-.6,y);
      }
      cable(g,rope,'#ffab5e','#7c3d44',7,at);
    }
    // İki üst yol, kulelerin arasında asılı durur.
    for(const side of [-1,1]){
      const x=side<0?a:b, joint=upper.x+(side<0?8:upper.w-8);
      cable(g,rope,'#ffab5e','#7c3d44',5,u=>[x+(joint-x)*u,top+(upper.y-top)*u]);
      cable(g,rope,'#ffab5e','#7c3d44',4,u=>[joint,upper.y+(lower.y-upper.y)*u]);
    }
    const h=edge+22-top+10, w=h*tower.naturalWidth/tower.naturalHeight;
    for(const x of [a,b])g.drawImage(tower,x-w/2,top-10,w,h);
  }
  function tinted(image, paint) {
    const c=document.createElement('canvas');
    c.width=image.naturalWidth;c.height=image.naturalHeight;
    const g=c.getContext('2d');
    g.drawImage(image,0,0);
    g.globalCompositeOperation='multiply';g.fillStyle=paint(g,c.height);g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation='destination-in';g.drawImage(image,0,0);
    return c;
  }
  // Bir desen parçasını, köşeleri elle yuvarlanmış bir duvar biçiminde döşer.
  function wall(g, image, x, y, w, h, size, lumps) {
    g.save();g.beginPath();
    const n=Math.max(4,Math.round(h/42)), bend=i=>lumps*(i%2?1:-.4);
    g.moveTo(x+8,y);g.lineTo(x+w-8,y);
    for(let i=0;i<n;i++){const y0=y+h*i/n,y1=y+h*(i+1)/n;g.quadraticCurveTo(x+w+bend(i),(y0+y1)/2,x+w-(lumps?3:0),y1);}
    g.lineTo(x,y+h);
    for(let i=n;i>0;i--){const y0=y+h*i/n,y1=y+h*(i-1)/n;g.quadraticCurveTo(x-bend(i),(y0+y1)/2,x+(lumps?3:0),y1);}
    g.closePath();g.clip();
    const tall=size*(image.naturalHeight||image.height)/(image.naturalWidth||image.width);
    for(let ty=y-(lumps?24:0);ty<y+h;ty+=tall)for(let tx=x-(lumps?30:0);tx<x+w;tx+=size)g.drawImage(image,tx,ty,size+.5,tall+.5);
    // kenarlarda ve platformun hemen altında gölge
    for(const [x0,x1] of [[x,x+26],[x+w,x+w-26]]){
      const s=g.createLinearGradient(x0,0,x1,0);s.addColorStop(0,'#2a122a66');s.addColorStop(1,'#2a122a00');g.fillStyle=s;g.fillRect(Math.min(x0,x1),y,26,h);
    }
    const s=g.createLinearGradient(0,y,0,y+h);s.addColorStop(0,'#2a122a73');s.addColorStop(.42,'#2a122a14');s.addColorStop(1,'#2a122a59');g.fillStyle=s;g.fillRect(x-20,y,w+40,h);
    g.restore();
  }
  function paintSupports(g, bg, platforms, img, rope) {
    const p=platforms[0], im=img(needs[bg]);
    g.lineCap='round';g.lineJoin='round';
    if(bg==='bg_istanbul') suspension(g,p,platforms,im,rope);
    if(bg==='bg_sunset'){
      const beam=(x0,y0,x1,y1,w)=>{const l=Math.hypot(x1-x0,y1-y0);g.save();g.translate(x0,y0);g.rotate(Math.atan2(y1-y0,x1-x0));g.drawImage(im,-w*.4,-w/2,l+w*.8,w);g.restore();};
      for(const platform of platforms.slice(0,3)){
        const x=platform.x+25, w=platform.w-50;
        const y0=platform.y+34, rows=Math.max(1,Math.round((edge-y0)/120)), step=(edge-4-y0)/rows;
        for(let i=0;i<rows;i++){
          const span=w>300?w/2:w;
          for(let k=0;k*span<w-1;k++){
            beam(x+k*span,y0+i*step,x+(k+1)*span,y0+(i+1)*step,17);
            beam(x+(k+1)*span,y0+i*step,x+k*span,y0+(i+1)*step,17);
          }
        }
        for(const col of w>300?[x,x+w/2,x+w]:[x,x+w])beam(col,platform.y+26,col,edge+16,25);
      }
    }
    if(bg==='bg_paris'||bg==='bg_venice')for(let i=1;i<4;i++){
      const x=p.x+p.w*(.5+(i-2)*.2404), y=p.y+84;
      g.drawImage(im,x-34,y,68,edge+20-y);
    }
    if(rockColor[bg]){
      const rock=tinted(im,()=>rockColor[bg]);
      for(const base of platforms.slice(0,bg==='bg_lake'?2:1))wall(g,rock,base.x+16,base.y+48,base.w-32,edge+20-base.y-48,190,13);
    }
    if(bg==='bg_pamukkale')g.drawImage(im,p.x-34,p.y+54,p.w+68,edge+26-p.y-54);
    if(bg==='bg_kyoto'||bg==='bg_newyork'||bg==='bg_singapore')
      for(const base of bg==='bg_kyoto'?[platforms[1],platforms[2]]:[p])wall(g,im,base.x+22,base.y+34,base.w-44,edge+18-base.y-34,bg==='bg_kyoto'?80.5:100,0);
  }
  let baked=null;
  /* Tuvalin dolu parçaları. Küçük bir kopyada boş satır ve sütunlardan bölünür,
     böylece direklerin arasındaki boşluk her karede yeniden boyanmaz. */
  function solidParts(c, cell=8) {
    const w=Math.ceil(c.width/cell),h=Math.ceil(c.height/cell),s=document.createElement('canvas');s.width=w;s.height=h;
    const g=s.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,w*cell,h*cell,0,0,w,h);
    const data=g.getImageData(0,0,w,h).data,full=(x,y)=>data[(y*w+x)*4+3]>0,out=[];
    // Bir hücrelik pay: küçük kopyada kaybolan ince kenarlar da kalsın.
    const push=(x0,y0,x1,y1)=>{const l=Math.max(0,x0-1)*cell,t=Math.max(0,y0-1)*cell;out.push([l,t,Math.min(c.width,(x1+1)*cell)-l,Math.min(c.height,(y1+1)*cell)-t]);};
    const cut=(x0,y0,x1,y1,depth)=>{
      const col=x=>{for(let y=y0;y<y1;y++)if(full(x,y))return true;return false},row=y=>{for(let x=x0;x<x1;x++)if(full(x,y))return true;return false};
      while(x0<x1&&!col(x0))x0++;while(x1>x0&&!col(x1-1))x1--;
      while(y0<y1&&!row(y0))y0++;while(y1>y0&&!row(y1-1))y1--;
      if(x0>=x1||y0>=y1)return;
      if(depth&&out.length<24){
        let best=null;
        const gap=(a,b,test,vertical)=>{for(let i=a,start=-1;i<b;i++){if(!test(i)){if(start<0)start=i}else{if(start>=0){const area=(i-start)*(vertical?y1-y0:x1-x0);if(i-start>=3&&area>(best?.area||60))best={area,start,end:i,vertical}}start=-1}}};
        gap(x0,x1,col,true);gap(y0,y1,row,false);
        if(best){
          if(best.vertical){cut(x0,y0,best.start,y1,depth-1);cut(best.end,y0,x1,y1,depth-1);}
          else{cut(x0,y0,x1,best.start,depth-1);cut(x0,best.end,x1,y1,depth-1);}
          return;
        }
      }
      // Çapraz direkler: boş sütun yoksa yatay bantlara ayır, her bantta yalnız dolu aralığı al.
      if((x1-x0)*(y1-y0)>1500){
        let best={cost:(x1-x0)*(y1-y0),list:null};
        for(const band of [14,20,28,40]){
          const list=[];let cost=0;
          for(let y=y0;y<y1;y+=band){
            const end=Math.min(y1,y+band),any=x=>{for(let k=y;k<end;k++)if(full(x,k))return true;return false;};
            for(let x=x0,from=-1,last=-1;x<=x1;x++){
              const on=x<x1&&any(x);
              if(on){if(from<0)from=x;last=x;}
              else if(from>=0&&(x===x1||x-last>12)){list.push([from,y,last+1,end]);cost+=(last-from+3)*(end-y+2)+180;from=-1;}
            }
          }
          if(cost<best.cost*.9)best={cost,list};
        }
        if(best.list){for(const q of best.list)push(...q);return;}
      }
      push(x0,y0,x1,y1);
    };
    cut(0,0,w,h,6);
    return out;
  }
  // img(name): yüklenmiş resim ya da null. Platform dizisi değişince yeniden çizilir.
  function supports(g, bg, platforms, img, rope, res=1) {
    if(!needs[bg]||!img(needs[bg]))return;
    const p=platforms[0];
    if(baked?.p!==p||baked.bg!==bg){
      const left=Math.min(...platforms.slice(0,3).map(q=>q.x))-60, right=Math.max(...platforms.slice(0,3).map(q=>q.x+q.w))+60;
      const top=bg==='bg_istanbul'?Math.min(p.y-290,platforms[4].y-16):Math.min(...platforms.slice(0,3).map(q=>q.y))-4;
      const c=document.createElement('canvas');
      c.width=Math.ceil((right-left)*res);c.height=Math.ceil((edge+30-top)*res);
      const b=c.getContext('2d');
      b.setTransform(res,0,0,res,-left*res,-top*res);
      paintSupports(b,bg,platforms,img,rope);
      baked={p,bg,c,parts:solidParts(c).map(([x,y,w,h])=>[x,y,w,h,left+x/res,top+y/res,w/res,h/res])};
    }
    for(const q of baked.parts)g.drawImage(baked.c,...q);
  }

  const strips = { water:'s_su', leaves:'s_ot', grass:'s_ot', petal:'s_puf', cloud:'s_puf', dust:'s_kum', sand:'s_kum', ice:'s_buz' };
  // Ön sıranın, altını tümüyle örtmeye başladığı yükseklik (şerit boyunun oranı)
  const cover = { s_su:.09, s_ot:.54, s_puf:.23, s_kum:.24, s_buz:.49 };
  const waves = new Map();
  function clayEdge(scene, image) {
    let c=waves.get(scene.bg);
    if(!c||c.of!==image){
      const {top,deep}=scene, accent=scene.kind==='cloud'?'#e2d5ff':scene.accent;
      c=tinted(image,(g,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,accent);s.addColorStop(.3,scene.kind==='water'?top:accent);s.addColorStop(.62,top);s.addColorStop(1,deep);return s;});
      c.of=image;waves.set(scene.bg,c);
    }
    return c;
  }
  function boundary(g, scene, t, left, right, img=()=>null, bottom=edge) {
    const image=img(strips[scene.kind]);
    if(!image){ plainBoundary(g,scene,t,left,right);return; }
    const c=clayEdge(scene,image), w=300, h=w*c.height/c.width, {kind,deep}=scene;
    const flow=kind==='water'?26:kind==='ice'?0:kind==='cloud'?9:kind==='dust'||kind==='sand'?6:0;
    const sway=strips[kind]==='s_ot'?5:0, hidden=Math.min(1,cover[strips[kind]]+(16+8)/h);
    g.fillStyle=deep;g.fillRect(left,edge+h*.62,right-left,1200);
    // arka sıra koyu ve yavaş, ön sıra açık ve ters yönde akar
    const rows=[[-19,-.6,.37],[-3,1,0]];
    // tablet gibi uzun ekranlarda şeridin altı düz renk kalmasın: ekran dibine kadar sıra ekle
    for(let dy=-3+h*.5,k=1;edge+dy+h*.3<bottom&&k<9;dy+=h*.5,k++)rows.push([dy,k%2?-.6:1,k*.37%1]);
    for(const [dy,dir,phase] of rows){
      const x0=((dir*flow*t+sway*Math.sin(t*1.3+phase*9)+phase*w)%w+w)%w, y=edge-h*.2+dy+(flow?Math.sin(t*1.7+phase*8)*2.5:0);
      const part=dy===-19?hidden:1; // arka sıranın ön sırada kalan altı çizilmez
      for(let x=left-((left-x0)%w+w)%w;x<right;x+=w)g.drawImage(c,0,0,c.width,c.height*part,x,y,w+.6,h*part);
    }
    if(rows.length>2){ // aşağı indikçe koyulaşır; geçiş sahne başına bir kez kurulur
      if(!scene.dip){const d=scene.dip=g.createLinearGradient(0,edge+h*.55,0,edge+h*4);d.addColorStop(0,deep+'00');d.addColorStop(.45,deep+'8c');d.addColorStop(1,deep+'f2')}
      g.fillStyle=scene.dip;g.fillRect(left,edge+h*.55,right-left,Math.max(0,bottom-edge)+40);
    }
  }

  // Hamur şerit yüklenene kadar kullanılan sade çizim.
  function plainBoundary(g, scene, t, left, right) {
    const { kind, top, deep, accent }=scene;
    const water=kind==='water';
    const step=water?34:52;
    const first=Math.floor(left/step)*step-step;
    g.save();g.translate(0,edge);
    g.lineCap='round';
    const gradient=g.createLinearGradient(0,0,0,88);
    gradient.addColorStop(0,water?top+'ab':top);gradient.addColorStop(1,deep);
    g.beginPath();g.moveTo(first,0);
    for(let x=first;x<right+step;x+=step){
      const rise=water?5+Math.sin(t*3+x*.08)*4:7+5*Math.cos(x);
      if(kind==='ice')g.lineTo(x+19,-rise*1.6);
      else g.quadraticCurveTo(x+step/2,-rise*2,x+step,0);
    }
    g.strokeStyle=water?'#bcfaff':accent;g.lineWidth=4;g.stroke();
    g.lineTo(right+step,1200);g.lineTo(first,1200);g.closePath();g.fillStyle=gradient;g.fill();
    for(let x=first;x<right+step;x+=step){
      if(water){
        const offset=10*Math.sin(x*5+t*2);
        for(let j=0;j<3;j++){
          const y=10+j*18+Math.sin(x*.37+j)*8;
          g.globalAlpha=.25+.2*Math.sin(x+3*j+t*3);
          line(g,j===1?accent:'#fff',2.7,x+offset,y,x+offset+12+9*Math.sin(x+j),y);
        }
        g.globalAlpha=1;
      }else if(kind==='cloud'||kind==='dust'||kind==='sand'){
        oval(g,x,12,34,21+4*Math.sin(x+t),top);
        oval(g,x-9,2,12,3,accent+'80');
      }else if(kind==='ice'){
        line(g,'#bbeaff99',3,x,-4,x+12,13,x+3,25,x+16,40);
      }
    }
    // Grass: about 150 blades. One path per colour instead of one fill per blade.
    if(!water&&!['cloud','dust','sand','ice'].includes(kind))for(const odd of [0,1]){
      g.fillStyle=odd?top:accent;g.beginPath();
      for(let x=first;x<right+step;x+=step)for(let j=odd;j<5;j+=2){
        const ry=14+j*2,a=.7*Math.sin(t+x+j);
        g.moveTo(x+j*10+5*Math.cos(a),3+5*Math.sin(a));g.ellipse(x+j*10,3,5,ry,a,0,Math.PI*2);
      }
      g.fill();
    }
    g.restore();
  }

  function waterDetails(g,bg,u,accent){
    for(let i=0;i<5;i++){
      const dir=i%2?1:-1;
      const x=dir*(18+i*35)*u;
      const y=-(190+37*i)*u+155*u*u;
      if(bg==='bg_istanbul'){
        if(i<2)continue;
        const wing=6+6*Math.cos(u*18+i);
        line(g,'#fff',4,x-12,y-wing,x-5,y-4,x,y,x+5,y-4,x+12,y-wing);
      }else if(bg==='bg_lake'||bg==='bg_rio'){
        oval(g,x,y,6,12,bg==='bg_lake'?'#c2e769':'#69d364',i+u*8);
      }else if(bg==='bg_venice'){
        g.beginPath();g.arc(x,y,5+3*i,0,Math.PI*2);
        g.strokeStyle='#aafaff';g.lineWidth=2;g.stroke();
        oval(g,x-3,y-3,2,3,'white');
      }else{
        const length=5+Math.sin(u*18+i)*4;
        const color=bg==='bg_newyork'&&i%2?'#70deff':accent;
        line(g,color,3,x-length,y,x+length,y);
        line(g,color,3,x,y-length*1.5,x,y+length*1.5);
      }
    }
  }

  // Düşenin arkasından sıçrayan hamur: yükselir, yayılır, geri çöker.
  const bursts = new Map();
  const burstOf = kind => kind==='water'?'d_sicrat':kind==='ice'?'d_kirik':'d_toz';
  function burstImage(scene, image) {
    let c=bursts.get(scene.bg);
    if(!c||c.of!==image){
      const light=scene.kind==='water'?'#ffffff':scene.kind==='cloud'?'#efe6ff':scene.accent;
      c=tinted(image,(g,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,light);s.addColorStop(.35,scene.kind==='water'?'#c9fbff':light);s.addColorStop(1,scene.top);return s;});
      c.of=image;bursts.set(scene.bg,c);
    }
    return c;
  }
  function impact(g,scene,x,age,detail,img=()=>null) {
    const {kind,accent,top}=scene;
    const water=kind==='water', ice=kind==='ice';
    const u=Math.min(1,age/.86);
    g.save();g.translate(x,edge);g.globalAlpha=1-u*u;
    if(water){
      g.strokeStyle='#d8ffff';g.lineWidth=4*(1-u)+1;
      for(const size of [1,.65]){
        g.beginPath();g.ellipse(0,8,(24+105*u)*size,(6+18*u)*size,0,0,7);g.stroke();
      }
      if(detail)waterDetails(g,scene.bg,u,accent);
    }
    const image=img(burstOf(kind));
    if(image){
      const c=burstImage(scene,image), rise=Math.sin(Math.min(1,u*1.12+.1)*Math.PI);
      const w=150+90*u, h=w*c.height/c.width*(.25+1.05*rise);
      g.drawImage(c,-w/2,14-h,w,h);
    }else for(let j=-3;j<=3;j++){
      oval(g,j*34*u,-Math.sin(u*Math.PI)*(43-j*j*3),26*u+7,12+u*20,j%2?accent:top);
    }
    for(let j=0;j<(detail?20:6);j++){
      const dx=(j%2?1:-1)*(25+((j*41)%131))*u;
      const y=-(240+j*71%330)*u+650*u*u;
      if(y>14)continue;
      const color=j%3===0?'#fff':accent;
      if(ice){
        g.save();g.translate(dx,y);g.rotate(j+u*4);g.fillStyle=color;
        g.beginPath();g.moveTo(0,-9);g.lineTo(5,0);g.lineTo(0,9);g.lineTo(-5,0);g.fill();
        g.restore();
      }else if(kind==='cloud'){
        oval(g,dx,y,7+j%4,6+j%3,j%2?'#ffffff':'#d9c9ff');
      }else if(kind==='petal'){
        oval(g,dx,y,5,10,j%2?'#ff94be':'#ffe8ed',j+u*7);
        oval(g,dx+4,y-2,4,9,'#ffc9df',j+u*7+.7);
      }else if(kind==='sand'){
        oval(g,dx,y,3+j%4,3+j%4,j%2?top:accent);
      }else if(kind==='leaves'||kind==='grass'){
        oval(g,dx,y,5,12,j%2?accent:top,j+u*8);
      }else oval(g,dx,y,3+j%4,water?8:5+j%6,color,j+u*5);
    }
    g.restore();
  }
  return { edge, theme, supports, boundary, impact, pieces };
})();
if(typeof module!=='undefined')module.exports=SavrulScenes;

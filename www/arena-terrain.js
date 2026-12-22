'use strict';

const SavrulTerrain = (() => {
  const levelPieces = {
    bg_sunset: ['tower', 'dock', 'dock', 'tower', 'dock'],
    bg_lake: ['bank', 'bank', 'bridge', 'bank', 'bank', 'bridge'],
    bg_night: ['cloud'],
    bg_meadow: ['meadow', 'meadow', 'meadow', 'meadow'],
    bg_istanbul: ['suspension', 'suspension', 'suspension', 'suspension', 'suspension'],
    bg_cappadocia: ['mesa', 'sandstone', 'sandstone', 'sandstone', 'mesa', 'sandstone'],
    bg_kyoto: ['garden', 'temple', 'garden', 'temple', 'temple'],
    bg_paris: ['sandstoneBridge', 'pier', 'pier', 'balcony', 'balcony', 'balcony'],
    bg_venice: ['venetianBridge', 'pontoon', 'pontoon', 'pier', 'venetianBridge'],
    bg_rio: ['tropical', 'tropical', 'boardwalk', 'tropical', 'tropical', 'boardwalk'],
    bg_cairo: ['dune', 'sandstone', 'sandstone', 'sandstone', 'sandstone', 'mesa'],
    bg_newyork: ['roof', 'roof', 'roof', 'scaffold', 'scaffold', 'roof'],
    bg_iceland: ['glacier', 'ice', 'ice', 'glacier', 'ice', 'ice', 'ice'],
    bg_singapore: ['cityDeck', 'cityDeck', 'cityDeck', 'cityDeck', 'garden', 'garden'],
    bg_pamukkale: ['travertine', 'pool', 'pool', 'pool', 'travertine', 'travertine', 'pool']
  };

  const shapes = {
    flat: [[0, 0], [1, 0]],
    shore: [[0, 13], [.19, 2], [.37, 0], [.63, -8], [.84, 0], [1, 11]],
    ridge: [[0, 16], [.12, 7], [.23, -19], [.38, -19], [.51, -44], [.69, -44], [.83, -20], [1, 9]],
    ledge: [[0, 8], [.18, -2], [.38, -6], [.7, -7], [.9, 1], [1, 9]],
    hill: [[0, 23], [.14, 13], [.31, -14], [.47, -29], [.64, -24], [.81, -3], [1, 19]],
    arch: [[0, 12], [.15, 5], [.31, -11], [.45, -19], [.55, -19], [.69, -11], [.85, 5], [1, 12]],
    basin: [[0, 6], [.05, -7], [.1, -9], [.16, 0], [.84, 0], [.9, -9], [.95, -7], [1, 6]],
    snow: [[0, 11], [.13, -2], [.26, -21], [.37, -21], [.52, -5], [.67, -15], [.76, -16], [.91, 4], [1, 13]]
  };

  const stones = {
    sand: ['#d08d66', '#965641', '#522d35', '#e7b491'],
    dune: ['#d5a268', '#ad6f47', '#694557', '#f2cf93'],
    soil: ['#967c60', '#695141', '#443847', '#7db467'],
    bank: ['#839385', '#5f6c68', '#394653', '#a4c176'],
    tropical: ['#727c59', '#4d5e4b', '#303744', '#9fca62'],
    ice: ['#8ebcdb', '#527ea5', '#293d65', '#e5f4fb'],
    lime: ['#f3e6d5', '#cbb29d', '#85718a', '#fffaf0']
  };
  const decks = {
    pier: ['#bd8763', '#80523f', '#49323d', '#e6b786'],
    temple: ['#a64f51', '#713b4d', '#482d46', '#dc826c'],
    boardwalk: ['#b68d52', '#8c6345', '#50404a', '#e7bb78'],
    stone: ['#a59d9b', '#73747c', '#4a4958', '#dbcdbe'],
    warmStone: ['#bc9c7f', '#8a6e68', '#564553', '#e9ccaa'],
    venice: ['#b88a81', '#805b63', '#4a3c54', '#eed3b9'],
    roof: ['#7f91ac', '#4c5f7d', '#2c3a58', '#afc6df'],
    scaffold: ['#8894ac', '#596581', '#343f5c', '#c0cee2'],
    city: ['#8bacc2', '#576986', '#343e62', '#d1f2ea']
  };
  // [renderer, palette, surface profile, depth, texture, contact effect]
  const materials = {
    suspension: ['deck', ['#dd8766','#aa4a43','#542b3e','#ffe1a6'], 'flat', 35, 'roof', 'water'],
    tower: ['deck', decks.boardwalk, 'flat', 45, 'wood', 'grit'],
    dock: ['deck', decks.boardwalk, 'flat', 35, 'wood', 'grit'],
    bank: ['cliff', stones.bank, 'shore', 73, 'soil', 'sprig'],
    bridge: ['bridge', decks.stone, 'arch', 62, 'limestone', 'water'],
    meadow: ['cliff', stones.soil, 'hill', 68, 'meadow', 'sprig'],
    pier: ['deck', decks.pier, 'flat', 49, 'wood', 'water'],
    sandstoneBridge: ['bridge', decks.warmStone, 'arch', 64, 'limestone', 'water'],
    mesa: ['cliff', stones.sand, 'ridge', 108, 'sandstone', 'dust'],
    sandstone: ['cliff', stones.sand, 'ledge', 86, 'sandstone', 'dust'],
    garden: ['cliff', stones.soil, 'shore', 69, 'soil', 'petal'],
    temple: ['roof', decks.temple, 'arch', 47, 'wood', 'petal'],
    balcony: ['roof', decks.warmStone, 'flat', 43, 'limestone', 'grit'],
    venetianBridge: ['bridge', decks.venice, 'arch', 76, 'limestone', 'water'],
    pontoon: ['deck', decks.pier, 'flat', 39, 'wood', 'water'],
    tropical: ['cliff', stones.tropical, 'hill', 91, 'soil', 'sprig'],
    boardwalk: ['deck', decks.boardwalk, 'flat', 40, 'wood', 'water'],
    dune: ['cliff', stones.dune, 'hill', 104, 'sandstone', 'dust'],
    roof: ['roof', decks.roof, 'flat', 71, 'roof', 'grit'],
    scaffold: ['deck', decks.scaffold, 'flat', 49, 'roof', 'grit'],
    glacier: ['cliff', stones.ice, 'snow', 103, 'ice', 'frost'],
    ice: ['cliff', stones.ice, 'ledge', 77, 'ice', 'frost'],
    travertine: ['cliff', stones.lime, 'ledge', 88, 'limestone', 'water'],
    pool: ['cliff', stones.lime, 'basin', 72, 'limestone', 'water'],
    cityDeck: ['roof', decks.city, 'flat', 52, 'roof', 'light']
  };

  const effects = {
    water: { color: '#9ee7ef', shape: 'drop' },
    dust: { color: '#f4b57e', shape: 'puff' },
    frost: { color: '#dff7ff', shape: 'shard' },
    sprig: { color: '#b9d989', shape: 'leaf' },
    petal: { color: '#f4adcb', shape: 'leaf' },
    cloud: { color: '#f7e5ff', shape: 'puff' },
    light: { color: '#b0f5db', shape: 'shard' },
    grit: { color: '#efcfaf', shape: 'crumb' }
  };
  const rebound = new WeakMap();
  const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function prepare(platform, background, index) {
    const pieces = levelPieces[background];
    const key = pieces ? pieces[index % pieces.length] : 'dock';
    platform.material = key;
    const profile = shapes[materials[key]?.[2] || 'flat'];
    const amplitude = Math.min(1, platform.w / 345);
    platform.points = profile.map(([x, y]) => [x * platform.w, y * amplitude]);
    if (index % 2) {
      platform.points = platform.points.map(([x,y]) => [platform.w-x,y]).reverse();
    }
    return platform;
  }
  function contains(platform, x, padding = 0) {
    return x >= platform.x - padding && x <= platform.x + platform.w + padding;
  }
  function height(platform, x) {
    const local = limit(x-platform.x, 0, platform.w);
    const points = platform.points;
    for (let i=1;i<points.length;i++) {
      const [right,y1]=points[i];
      if(local<=right) {
        const [left,y0]=points[i-1];
        return platform.y + y0 + (y1-y0)*(local-left)/(right-left);
      }
    }
    return platform.y+points.at(-1)[1];
  }
  function eachSegment(platform, padding, visit) {
    const points = platform.points;
    if(padding)visit(-padding,points[0][1],0,points[0][1]);
    for(let i=1;i<points.length;i++)visit(...points[i-1],...points[i]);
    if(padding)visit(platform.w,points.at(-1)[1],platform.w+padding,points.at(-1)[1]);
  }
  function clipAxis(pos, step, min, max, interval) {
    if(step===0)return pos>=min&&pos<=max;
    const a=(min-pos)/step,b=(max-pos)/step;
    interval[0]=Math.max(interval[0],Math.min(a,b));
    interval[1]=Math.min(interval[1],Math.max(a,b));
    return interval[0]<=interval[1];
  }
  // Sweep through the same segments that are drawn. Motion is relative to
  // the platform, so an elevator rising into a falling fighter still lands.
  function landing(platforms, x0, y0, x1, y1, padding=0) {
    let first=Infinity,result=null;
    for(const p of platforms){
      if(!contains(p,x1,padding))continue;
      const x=x0-p.x+p.dx,y=y0-p.y+p.dy,dx=x1-p.x-x,dy=y1-p.y-y;
      eachSegment(p,padding,(l,a,r,b)=>{
        const slope=(b-a)/(r-l), distance=y-a-slope*(x-l), speed=dy-slope*dx;
        if(speed<=0)return;
        const interval=[0,1];
        if(!clipAxis(x,dx,l,r,interval)||distance+speed*interval[0]>1||distance+speed*interval[1]<-1e-7)return;
        const t=Math.max(interval[0],-distance/speed);
        if(t<first&&t<=interval[1]+1e-7){first=t;result=p;}
      });
    }
    return result;
  }
  function projectileEntry(p, x, y, dx, dy) {
    let first=Infinity;
    const px=x-p.x,py=y-p.y;
    eachSegment(p,0,(l,a,r,b)=>{
      const slope=(b-a)/(r-l),interval=[0,1];
      if(clipAxis(px,dx,l,r,interval)&&clipAxis(py-a-slope*(px-l),dy-slope*dx,-2,20,interval)){
        first=Math.min(first,interval[0]);
      }
    });
    return first;
  }
  function effect(platform) {
    return effects[platform.material==='cloud'?'cloud':materials[platform.material]?.[5]] || effects.grit;
  }
  function surfacePath(ctx, points, shift=0) {
    points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y+shift));
  }
  function clayFill(ctx, top, depth, palette) {
    const g=ctx.createLinearGradient(0,top,0,top+depth);
    g.addColorStop(0,palette[0]);g.addColorStop(.47,palette[1]);g.addColorStop(1,palette[2]);
    ctx.fillStyle=g;ctx.fill();
  }
  function underside(ctx, points, depth, width, rough) {
    ctx.beginPath();
    surfacePath(ctx,points);
    ctx.lineTo(width-2,points.at(-1)[1]+depth*.52);
    if(rough){
      ctx.lineTo(width*.88,depth*.78);ctx.lineTo(width*.67,depth*.9);
      ctx.lineTo(width*.48,depth);ctx.lineTo(width*.29,depth*.86);ctx.lineTo(width*.09,depth*.73);
    }else{
      ctx.quadraticCurveTo(width-4,depth,width-15,depth);
      ctx.lineTo(15,depth);ctx.quadraticCurveTo(4,depth,2,depth*.65);
    }
    ctx.lineTo(0,points[0][1]+depth*.47);
    ctx.closePath();
  }
  function tintTexture(ctx, image, width, top, depth) {
    if(!image?.naturalWidth)return;
    ctx.save();ctx.clip();ctx.globalAlpha=.24;ctx.globalCompositeOperation='soft-light';
    for(let x=0;x<width;x+=200)ctx.drawImage(image,x,top,200,depth);
    ctx.restore();
  }

  function carveCliff(ctx, points, w, depth, palette, key) {
    ctx.save();ctx.clip();
    ctx.fillStyle=palette[2];ctx.globalAlpha=.25;
    for(let i=1;i<7;i++){
      const u=i/7, x=w*u, rockY=height({x:0,y:0,w,points},x);
      ctx.beginPath();ctx.moveTo(x,rockY);ctx.lineTo(x-w*.065,depth*.64);ctx.lineTo(x+w*.025,depth*.91);ctx.lineTo(x+w*.08,rockY);
      ctx.closePath();ctx.fill();
    }
    if(key==='mesa'||key==='sandstone'||key==='dune'){
      ctx.strokeStyle='#f7c69b';ctx.lineWidth=3;
      for(const d of [17,34,52]){ctx.beginPath();surfacePath(ctx,points,d);ctx.stroke();}
    } else if(key==='travertine'||key==='pool'){
      // Damlataş olukları
      ctx.globalAlpha=.8;ctx.lineCap='round';
      const n=Math.max(5,Math.round(w/26));
      for(let i=0;i<n;i++){
        const x=(i+.5)*w/n,y=height({x:0,y:0,w,points},x);
        ctx.strokeStyle='#fff8ec';ctx.lineWidth=w/n*.5;
        ctx.beginPath();ctx.moveTo(x,y+4);ctx.lineTo(x,y+18+(i*37%5)*6);ctx.stroke();
      }
    } else if(key==='ice'||key==='glacier'){
      ctx.strokeStyle='#dcf6ff';ctx.lineWidth=2.5;
      for(const u of [.13,.47,.76]){
        const x=w*u,y=height({x:0,y:0,w,points},x);
        ctx.beginPath();ctx.moveTo(x,y+5);ctx.lineTo(x-8,y+19);ctx.lineTo(x+4,y+30);ctx.lineTo(x-13,y+44);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawDeckDetails(ctx,w,depth,palette,key) {
    if(key==='suspension'){
      for(let x=4;x<w-26;x+=26){
        ctx.beginPath();ctx.moveTo(x,11);ctx.lineTo(x+13,depth-5);ctx.lineTo(x+26,11);
        ctx.strokeStyle='#ffb77f';ctx.lineWidth=3;ctx.stroke();
      }
      return;
    }
    ctx.fillStyle=palette[2];
    const count=Math.max(2,Math.round(w/145));
    for(let i=0;i<count;i++){
      const x=10+(w-20)*i/(count-1);
      if(key==='pontoon'){
        ctx.beginPath();ctx.ellipse(x,depth*.75,12,depth*.24,0,0,Math.PI*2);ctx.fill();
      }else{
        ctx.fillRect(x-6,depth*.35,12,depth*.65);
      }
    }
    ctx.strokeStyle=palette[3];ctx.lineWidth=1.3;
    ctx.beginPath();ctx.moveTo(8,14);ctx.lineTo(w-8,14);ctx.stroke();
  }
  function drawWindows(ctx,points,w,depth,palette,key) {
    ctx.save();ctx.clip();
    const n=Math.max(2,Math.floor(w/48));
    const lit=key==='cityDeck'?'#94e4d5':key==='roof'?'#f6cf86':palette[3];
    for(let i=0;i<n;i++){
      const x=(i+.5)*w/n,y=height({x:0,y:0,w,points},x);
      ctx.fillStyle=palette[2];ctx.fillRect(x-10,y+15,20,Math.min(depth*.43,27));
      ctx.fillStyle=lit;ctx.fillRect(x-7,y+18,4,7);ctx.fillRect(x+2,y+18,4,7);
    }
    ctx.restore();
  }
  function drawArches(ctx,points,w,depth,palette) {
    const n=Math.max(1,Math.round(w/200));
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    for(let i=0;i<n;i++){
      const x=(i+.5)*w/n,r=w/n*.34, cap=Math.max(depth*.36,height({x:0,y:0,w,points},x)+23);
      ctx.beginPath();ctx.moveTo(x-r,depth+4);ctx.lineTo(x-r,cap+13);
      ctx.quadraticCurveTo(x,cap-23,x+r,cap+13);ctx.lineTo(x+r,depth+4);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    ctx.save();ctx.strokeStyle=palette[3];ctx.lineWidth=2;ctx.globalAlpha=.45;
    for(let i=0;i<n;i++){
      const x=(i+.5)*w/n,r=w/n*.35,cap=Math.max(depth*.36,height({x:0,y:0,w,points},x)+23);
      ctx.beginPath();ctx.moveTo(x-r,depth-2);ctx.lineTo(x-r,cap+12);ctx.quadraticCurveTo(x,cap-25,x+r,cap+12);ctx.lineTo(x+r,depth-2);ctx.stroke();
    }
    ctx.restore();
  }

  // Bake the turf once, following exactly the same height samples used for landings.
  function meadowPicture(p,texture) {
    const canvas=document.createElement('canvas');
    const depth=Math.min(145,Math.max(54,Math.round(p.w*.19)));
    const offsets=p.points.map(point=>point[1]);
    const top=Math.floor(Math.min(...offsets))-2;
    canvas.width=Math.ceil(p.w);
    canvas.height=Math.ceil(Math.max(...offsets))+depth-top;
    const g=canvas.getContext('2d');
    const scale=texture.naturalWidth/canvas.width;
    for(let x=0;x<canvas.width;x++){
      const y=height(p,p.x+x)-p.y-top;
      g.drawImage(texture,x*scale,0,scale,texture.naturalHeight,x,y-1,1,depth);
    }
    return {canvas,top,pad:0};
  }

  function picture(p,texture) {
    const [kind,palette,,baseDepth]=materials[p.material];
    const depth=Math.min(baseDepth,Math.max(31,p.w*.34));
    const pad=4, top=Math.floor(Math.min(...p.points.map(k=>k[1])))-pad;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(p.w+pad*2);
    canvas.height=Math.ceil(depth-top+pad);
    const g=canvas.getContext('2d');
    g.translate(pad,-top);
    underside(g,p.points,depth,p.w,kind==='cliff');
    clayFill(g,top,depth-top,palette);
    tintTexture(g,texture,p.w,top,depth-top);
    if(kind==='cliff')carveCliff(g,p.points,p.w,depth,palette,p.material);
    if(kind==='roof')drawWindows(g,p.points,p.w,depth,palette,p.material);
    if(kind==='bridge')drawArches(g,p.points,p.w,depth,palette);
    if(kind==='deck')drawDeckDetails(g,p.w,depth,palette,p.material);
    g.lineCap='round';g.lineJoin='round';
    g.beginPath();surfacePath(g,p.points,5);g.lineWidth=10;g.strokeStyle=palette[1];g.stroke();
    g.beginPath();surfacePath(g,p.points,2);g.lineWidth=4;g.strokeStyle=palette[3];g.stroke();
    if(p.material==='pool'){
      // Havuzun suyu iki kenar arasında, ayak hizasında durur.
      const l=p.w*.14,r=p.w*.86,s=g.createLinearGradient(0,-5,0,12);
      s.addColorStop(0,'#8beef0');s.addColorStop(1,'#2aaabf');
      g.fillStyle=s;g.beginPath();g.roundRect(l,-5,r-l,16,8);g.fill();
      g.strokeStyle='#eaffff';g.lineWidth=2.4;
      for(const u of [.24,.5,.72]){g.beginPath();g.moveTo(p.w*u,-1);g.lineTo(p.w*u+p.w*.07,-1);g.stroke();}
    }
    return { canvas, top, pad };
  }
  function draw(ctx,p,texture,tile) {
    if(p.material==='cloud'){tile('cloud',p.x,p.y,p.w,31);return;}
    let art=rebound.get(p);
    const turf = p.material === 'meadow' && !!texture?.naturalWidth;
    if (!art || (turf && !art.turf)) {
      art = turf ? meadowPicture(p,texture) : picture(p,texture);
      art.turf = turf;
      rebound.set(p,art);
    }
    ctx.drawImage(art.canvas,p.x-art.pad,p.y+art.top);
  }
  function textureName(p) { return materials[p.material]?.[4]; }

  return { prepare, contains, height, landing, projectileEntry, effect, draw, textureName };
})();

if(typeof module!=='undefined')module.exports=SavrulTerrain;

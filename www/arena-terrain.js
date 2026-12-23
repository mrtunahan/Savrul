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
    bg_cairo: ['dune', 'caramel', 'caramel', 'caramel', 'caramel', 'pyramid'],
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
  // [resim, yedek renkler, yüzey profili, yedek derinlik, temas etkisi]
  const materials = {
    suspension: ['truss', ['#dd8766','#aa4a43','#542b3e','#ffe1a6'], 'flat', 35, 'water'],
    tower: ['dock', decks.boardwalk, 'flat', 45, 'grit'],
    dock: ['dock', decks.boardwalk, 'flat', 35, 'grit'],
    bank: ['bank', stones.bank, 'shore', 73, 'sprig'],
    bridge: ['bridge_l', decks.stone, 'arch', 62, 'water'],
    meadow: ['meadow', stones.soil, 'hill', 68, 'sprig'],
    pier: ['pier', decks.pier, 'flat', 49, 'water'],
    sandstoneBridge: ['bridge_p', decks.warmStone, 'arch', 64, 'water'],
    mesa: ['mesa', stones.sand, 'ridge', 108, 'dust'],
    sandstone: ['mesa', stones.sand, 'ledge', 86, 'dust'],
    caramel: ['dune', stones.dune, 'ledge', 86, 'dust'],
    pyramid: ['dune', stones.dune, 'ridge', 108, 'dust'],
    garden: ['garden', stones.soil, 'shore', 69, 'petal'],
    temple: ['temple', decks.temple, 'arch', 47, 'petal'],
    balcony: ['balcony', decks.warmStone, 'flat', 43, 'grit'],
    venetianBridge: ['bridge_v', decks.venice, 'arch', 76, 'water'],
    pontoon: ['pier', decks.pier, 'flat', 39, 'water'],
    tropical: ['tropical', stones.tropical, 'hill', 91, 'sprig'],
    boardwalk: ['dock', decks.boardwalk, 'flat', 40, 'water'],
    dune: ['dune', stones.dune, 'hill', 104, 'dust'],
    roof: ['roof', decks.roof, 'flat', 71, 'grit'],
    scaffold: ['scaffold', decks.scaffold, 'flat', 49, 'grit'],
    glacier: ['ice', stones.ice, 'snow', 103, 'frost'],
    ice: ['ice', stones.ice, 'ledge', 77, 'frost'],
    travertine: ['lime', stones.lime, 'ledge', 88, 'water'],
    pool: ['lime', stones.lime, 'basin', 72, 'water'],
    cityDeck: ['city', decks.city, 'flat', 52, 'light'],
    cloud: ['cloud', ['#fff1e6','#d9b9f2','#9c7fd6','#ffffff'], 'flat', 40, 'cloud']
  };
  /* Hamur şeritler (art/haz/zemin.py). [en az, en çok derinlik, dar platformda soldan ve sağdan alınabilecek paylar].
     Paylar kalas, kemer ya da pencere aralarına denk gelir; ek yeri görünmez, desen basık durmaz. */
  const skins = {
    meadow: [54, 145], bank: [54, 120], garden: [54, 120], tropical: [54, 125], mesa: [54, 125], dune: [54, 125], ice: [56, 130], lime: [52, 116], cloud: [40, 84],
    dock: [32, 66, [1/6, 1/6], [1/3, 1/6], [1/3, 1/3], [1/2, 1/3]],
    pier: [38, 74, [1/5, 1/5], [2/5, 1/5], [2/5, 2/5]],
    truss: [38, 86, [.203, .203], [.322, .322], [.441, .441]],
    bridge_l: [50, 90, [.34, .34]], bridge_p: [60, 120, [.26, .26]], bridge_v: [50, 124, [.26, .26]],
    temple: [38, 84, [.176, .176], [.349, .349]],
    balcony: [38, 80, [.272, .272]],
    roof: [44, 112, [.185, .185], [.342, .342]],
    scaffold: [36, 80, [5/21, 4/21], [7/21, 6/21]],
    city: [42, 100, [.204, .204], [.288, .288]]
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
    return effects[materials[platform.material]?.[4]] || effects.grit;
  }
  function surfacePath(ctx, points, shift=0) {
    points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y+shift));
  }
  function clayFill(ctx, top, depth, palette) {
    const g=ctx.createLinearGradient(0,top,0,top+depth);
    g.addColorStop(0,palette[0]);g.addColorStop(.47,palette[1]);g.addColorStop(1,palette[2]);
    ctx.fillStyle=g;ctx.fill();
  }
  function underside(ctx, points, depth, width) {
    ctx.beginPath();
    surfacePath(ctx,points);
    ctx.lineTo(width-2,points.at(-1)[1]+depth*.52);
    ctx.quadraticCurveTo(width-4,depth,width-15,depth);
    ctx.lineTo(15,depth);ctx.quadraticCurveTo(4,depth,2,depth*.65);
    ctx.lineTo(0,points[0][1]+depth*.47);
    ctx.closePath();
  }
  // Which part of the strip suits this platform: the whole, or its two ends without the middle.
  function cut(skin, width, depth, tw, th) {
    let best = [.5, .5], cost = Infinity;
    for (const pair of [[.5, .5], ...skins[skin].slice(2)]) {
      const off = Math.abs(Math.log(width / depth * th / tw / (pair[0] + pair[1])));
      if (off < cost - .01) { cost = off; best = pair; }
    }
    return best;
  }
  // Bake the clay strip once, following exactly the same height samples used for landings.
  function clayPicture(p, texture, skin, res) {
    const canvas=document.createElement('canvas');
    const [least,most]=skins[skin], tw=texture.naturalWidth, th=texture.naturalHeight;
    const depth=Math.min(most,Math.max(least,Math.round(p.w*th/tw)));
    const offsets=p.points.map(point=>point[1]);
    const top=Math.floor(Math.min(...offsets))-2, wide=Math.ceil(p.w);
    canvas.width=wide*res;
    canvas.height=(Math.ceil(Math.max(...offsets))+depth-top)*res;
    const g=canvas.getContext('2d');
    const [l,r]=cut(skin,p.w,depth,tw,th), step=(l+r)*tw/wide, split=wide*l/(l+r);
    for(let x=0;x<wide;x++){
      const y=height(p,p.x+x)-p.y-top, sx=x<split?x*step:tw-(wide-x)*step;
      g.drawImage(texture,Math.min(sx,tw-step),0,step,th,x*res,(y-1)*res,res,depth*res);
    }
    if(p.material==='pool'){
      // Havuzun suyu iki kenar arasında, ayak hizasında durur.
      const l=p.w*.13,w=p.w*.74;
      g.setTransform(res,0,0,res,0,-top*res);
      for(const [dy,h,c] of [[0,15,'#1f93ab'],[-3,14,'#3cc4d6'],[-4,6,'#93eef2']]){
        g.fillStyle=c;g.beginPath();g.roundRect(l+(h<9?7:0),dy-2,w-(h<9?14:0),h,h/2);g.fill();
      }
    }
    return {canvas,top,pad:0,w:wide};
  }

  // Plain shape for the first moments, before the strip has loaded.
  function picture(p) {
    const [,palette,,baseDepth]=materials[p.material];
    const depth=Math.min(baseDepth,Math.max(31,p.w*.34));
    const pad=4, top=Math.floor(Math.min(...p.points.map(k=>k[1])))-pad;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(p.w+pad*2);
    canvas.height=Math.ceil(depth-top+pad);
    const g=canvas.getContext('2d');
    g.translate(pad,-top);
    underside(g,p.points,depth,p.w);
    clayFill(g,top,depth-top,palette);
    g.lineCap='round';g.lineJoin='round';
    g.beginPath();surfacePath(g,p.points,5);g.lineWidth=10;g.strokeStyle=palette[1];g.stroke();
    g.beginPath();surfacePath(g,p.points,2);g.lineWidth=4;g.strokeStyle=palette[3];g.stroke();
    return { canvas, top, pad, w:canvas.width };
  }
  function draw(ctx,p,texture,res=1) {
    let art=rebound.get(p);
    const clay = !!texture?.naturalWidth;
    if (!art || (clay && !art.clay)) {
      art = clay ? clayPicture(p,texture,textureName(p),res) : picture(p);
      art.clay = clay;
      rebound.set(p,art);
    }
    const {canvas,w}=art, x=p.x-art.pad, y=p.y+art.top;
    if(canvas.width===w)ctx.drawImage(canvas,x,y);
    else ctx.drawImage(canvas,x,y,w,canvas.height*w/canvas.width);
  }
  const textureName = p => materials[p.material]?.[0];

  return { prepare, contains, height, landing, projectileEntry, effect, draw, textureName, textures: Object.keys(skins) };
})();

if(typeof module!=='undefined')module.exports=SavrulTerrain;

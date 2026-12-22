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
  function suspension(g, p, decks) {
    const a=p.x+100, b=p.x+p.w-100, y=p.y, top=y-259;
    for(const x of [a,b]){
      for(const dx of [-22,22]){
        line(g,'#59394a',19,x+dx,edge+15,x+dx,top);
        line(g,'#bc6455',14,x+dx-2,edge+15,x+dx-2,top);
        line(g,'#f4ab80',3,x+dx-6,edge,x+dx-6,top);
      }
      for(const h of [top+7,top+65,y-8,y+59]){
        line(g,'#843d3c',14,x-24,h,x+24,h);
        line(g,'#e58963',6,x-24,h-4,x+24,h-4);
      }
      line(g,'#503c48',26,x-34,edge-16,x+34,edge-16);
    }
    // Two upper walkways hang between the towers.
    const [lower,upper]=decks.slice(3);
    for(const side of [-1,1]){
      const x=side<0?a:b;
      const joint=upper.x+(side<0?8:upper.w-8);
      line(g,'#683c42',6,x,top,joint,upper.y);
      line(g,'#e79c71',3,x,top-1,joint,upper.y-1);
      line(g,'#723c3c',6,joint,upper.y,joint,lower.y);
      line(g,'#e79c71',2,joint,upper.y,joint,lower.y);
    }
    for(const [left,right,start,end,sag] of [[p.x,a,y,top,18],[a,b,top,top,173],[b,p.x+p.w,top,y,18]]){
      const cable = u => start+(end-start)*u+4*sag*u*(1-u);
      const n=Math.ceil((right-left)/34);
      for(let i=1;i<n;i++){
        const u=i/n,x=left+u*(right-left);
        line(g,'#58364999',3,x,cable(u),x,y);
      }
      for(const [color,width] of [['#583649',8],['#ed9270',4]]){
        g.beginPath();g.moveTo(left,start);
        g.quadraticCurveTo((left+right)/2,(start+end)/2+sag*2,right,end);
        g.lineWidth=width;g.strokeStyle=color;g.stroke();
      }
    }
  }
  function supports(g, bg, platforms) {
    const p=platforms[0];
    g.save();
    g.lineCap='round';
    if(bg==='bg_istanbul') suspension(g,p,platforms);
    if(bg==='bg_sunset'){
      for(const platform of platforms.slice(0,3)){
        const x=platform.x+25, w=platform.w-50;
        for(let y=platform.y;y<edge;y+=88){
          line(g,'#774130',10,x,y,x+w,y+88);
          line(g,'#ab6b49',9,x+w,y,x,y+88);
        }
        for(const col of [x,x+w])line(g,'#633738',20,col,platform.y,col,edge+15);
      }
    }
    if(bg==='bg_paris'||bg==='bg_venice'){
      const n=Math.round(p.w/200);
      for(let i=1;i<n;i++){
        const x=p.x+p.w*i/n;
        line(g,'#614452',40,x,p.y+35,x,edge);
        line(g,bg==='bg_paris'?'#a27b68':'#9d605b',28,x-5,p.y+36,x-5,edge);
        line(g,'#d59e77',5,x-13,p.y+44,x-13,edge);
        line(g,'#674653',18,x-21,edge-8,x+21,edge-8);
      }
    }
    if(bg==='bg_lake'||bg==='bg_rio'||bg==='bg_cappadocia'||bg==='bg_cairo'||bg==='bg_iceland'){
      const rockColor={bg_lake:'#4d6157',bg_rio:'#465041',bg_cappadocia:'#85493d',bg_cairo:'#af663b',bg_iceland:'#365781'};
      for(const base of platforms.slice(0,bg==='bg_lake'?2:1)){
        const n=Math.ceil(base.w/88);
        for(let i=0;i<n;i++){
          const x=base.x+(i+.5)*base.w/n;
          line(g,rockColor[bg],base.w/n+3,x,base.y+62,x,edge+18);
          line(g,'#1e18342b',10,x-25,base.y+63,x-20,edge+12);
        }
      }
    }
    if(bg==='bg_pamukkale'){
      // Aşağı doğru genişleyen kireç basamakları ve aralarındaki küçük havuzlar.
      for(let row=0;row<3;row++){
        const y=p.y+58+row*27, grow=row*20-34, n=11+row;
        for(let i=0;i<n;i++){
          const w=(p.w+grow*2)/n, x=p.x-grow+(i+.5)*w;
          line(g,'#a08d92',w+2,x,y+12,x,edge+20);
          line(g,'#e3d5c4',w-5,x,y+9,x,edge+20);
          oval(g,x,y,w*.5,8,'#fff7ea');
          oval(g,x,y,w*.36,4.6,'#46c3d2');
        }
      }
    }
    if(bg==='bg_kyoto'||bg==='bg_newyork'||bg==='bg_singapore'){
      const temple=bg==='bg_kyoto';
      const facade=temple?'#783d47':bg==='bg_newyork'?'#243658':'#31325d';
      const light=temple?'#ffbe77':bg==='bg_newyork'?'#fdc478':'#74f9e1';
      const blocks=temple?[platforms[1],platforms[2]]:[p];
      for(const base of blocks){
        const width=base.w-44;
        g.fillStyle=facade;g.fillRect(base.x+22,base.y+21,width,edge-base.y);
        for(let x=base.x+36;x<base.x+width;x+=32){
          if(temple)line(g,'#bb5c45',8,x,base.y+24,x,edge);
          for(let y=base.y+49;y<edge;y+=32){
            g.fillStyle=(Math.floor(x/32)+Math.floor(y/32))%3?light:'#241f3b';
            g.fillRect(x,y,temple?13:9,temple?18:11);
          }
        }
      }
    }
    g.restore();
  }

  function boundary(g, scene, t, left, right) {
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

  function impact(g,scene,x,age,detail) {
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
      const peak=105*Math.sin(Math.min(1,u*2.1)*Math.PI);
      for(const side of [-1,1]){
        g.save();g.scale(side,1);
        g.fillStyle='#c7ffff';
        g.beginPath();g.moveTo(0,3);
        g.quadraticCurveTo(26,-7,29,-peak*.9);
        g.quadraticCurveTo(33,-peak*1.13,38,-peak*.87);
        g.quadraticCurveTo(36,-peak*.25,68,-peak*.61);
        g.quadraticCurveTo(39,-peak*.12,78,4);
        g.closePath();g.fill();
        g.fillStyle=top;g.beginPath();g.moveTo(20,4);g.lineTo(33,-peak*.53);
        g.lineTo(41,-peak*.14);g.lineTo(54,-peak*.25);g.lineTo(65,5);g.fill();
        g.restore();
      }
    }else if(ice){
      for(let j=-2;j<=2;j++)line(g,accent,4,0,0,j*32*u,12,j*50*u,3);
    }else{
      for(let j=-3;j<=3;j++){
        oval(g,j*34*u,-Math.sin(u*Math.PI)*(43-j*j*3),26*u+7,12+u*20,j%2?accent:top);
      }
    }
    for(let j=0;j<(detail?20:6);j++){
      const dx=(j%2?1:-1)*(25+((j*41)%131))*u;
      const y=-(240+j*71%330)*u+650*u*u;
      if(y>14)continue;
      const color=j%3===0?'#fff':accent;
      if(ice||kind==='cloud'){
        g.save();g.translate(dx,y);g.rotate(j+u*4);g.fillStyle=color;
        g.fillRect(-4,-8,8,16);
        if(kind==='cloud')g.fillRect(-8,-4,16,8);
        g.restore();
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
  return { edge, theme, supports, boundary, impact };
})();
if(typeof module!=='undefined')module.exports=SavrulScenes;

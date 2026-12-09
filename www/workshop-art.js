'use strict';

window.SavrulWorkshopArt = (() => {
  const shop = window.SavrulWorkshop;
  const cream = '#fff2d2', ink = '#2a2118';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const usedColors = new Map();

  function colors(hex) {
    if (usedColors.has(hex)) return usedColors.get(hex);
    const number = parseInt(hex.slice(1), 16);
    const rgb = [number >> 16, number >> 8 & 255, number & 255];
    const mix = (target, amount) => 'rgb(' + rgb.map((n, i) => Math.round(n + (target[i]-n)*amount)).join(',') + ')';
    const shades = { body: hex, light: mix([255,246,226], .29), dark: mix([35,21,35], .43) };
    usedColors.set(hex, shades);
    return shades;
  }
  function clay(ctx, x, y, rx, ry, hex, angle = 0) {
    const color = colors(hex);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(rx,ry);
    const paint = ctx.createRadialGradient(-.37,-.43,.02,.05,.13,1.11);
    paint.addColorStop(0,color.light);
    paint.addColorStop(.57,color.body);
    paint.addColorStop(1,color.dark);
    ctx.fillStyle=paint;
    ctx.beginPath();
    ctx.arc(0,0,1,0,2*Math.PI);
    ctx.fill();
    ctx.restore();
  }

  function dot(ctx, x, y, rx, ry, color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fill();
  }
  function line(ctx, color, width, points) {
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.stroke();
  }
  function star(ctx, x, y, r, color) {
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5-Math.PI/2, radius=i%2?r*.46:r;
      ctx[i?'lineTo':'moveTo'](x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
    }
    ctx.closePath();ctx.fill();
  }
  function paint(ctx, setup, x, y, size, opts = {}) {
    const color=shop.pickColor(setup.body);
    const frame=opts.frame || 0, tick=opts.time || 0;
    const walking=frame===1||frame===2, air=frame===3||frame===4||frame===6;
    const wave=reducedMotion.matches?0:Math.sin(tick*9);
    const movement=setup.motion==='slide'?0:(frame===1?-1:frame===2?1:0);
    const ry=frame===5?.72:frame===6?1.14:frame===3?1.06:1;
    const rx=frame===5?1.1:frame===6?.86:frame===3?.95:1;
    const lift=air?(frame===4?7:3):setup.motion==='bounce'?Math.abs(wave)*(walking?5:2):0;
    const hairColor='#593644';
    ctx.save();
    ctx.translate(x,y-lift*size/100);
    ctx.scale(size/100,size/100);
    if(setup.motion==='wobble'&&frame!==5)ctx.rotate(wave*.085);
    if(frame===4)ctx.rotate(.28);
    clay(ctx,-20-movement*5,-7+(movement<0?-4:0),15,8,color,-movement*.28);
    clay(ctx,20+movement*5,-7+(movement>0?-4:0),15,8,color,movement*.28);
    ctx.translate(0,-14);
    ctx.scale(rx,ry);
    const headY=-35;
    if(setup.ears!=='none'){
      const tall=setup.ears==='bunny';
      for(const side of [-1,1]){
        const ex=side*(tall?24:35),ey=headY-(tall?41:23),eyr=tall?23:13;
        clay(ctx,ex,ey,12,eyr,color,side*.27);
        clay(ctx,ex,ey-1,6,eyr*.6,'#e49aa5',side*.27);
      }
    }
    clay(ctx,0,headY,42,42,color);
    if(setup.hair==='tuft'){
      clay(ctx,-11,-73,8,17,hairColor,-.7);clay(ctx,0,-77,8,17,hairColor,.12);clay(ctx,11,-72,8,14,hairColor,.52);
    }else if(setup.hair==='curl'){
      for(const [hx,hy] of [[-22,-68],[-10,-77],[4,-79],[17,-73]])clay(ctx,hx,hy,12,12,hairColor);
    }else if(setup.hair==='spike'){
      for(const dx of [-15,0,15])line(ctx,hairColor,10,[[dx,-71],[dx+4,-91]]);
    }
    if(setup.accessory==='band'){
      line(ctx,'#b33148',11,[[-36,-53],[-20,-61],[17,-61],[36,-53]]);
      line(ctx,cream,2,[[-34,-54],[-20,-60],[17,-60],[34,-54]]);
    }else if(setup.accessory==='crown'){
      ctx.fillStyle='#f3c13a';
      ctx.beginPath();ctx.moveTo(-22,-66);ctx.lineTo(-25,-88);ctx.lineTo(-10,-80);
      ctx.lineTo(0,-96);ctx.lineTo(10,-80);ctx.lineTo(25,-88);ctx.lineTo(22,-66);ctx.closePath();ctx.fill();
      dot(ctx,0,-77,4,5,'#e63946');
    }else if(setup.accessory==='bow'){
      clay(ctx,-12,-2,11,7,'#6d4cbc',.35);clay(ctx,11,-2,11,7,'#6d4cbc',-.35);clay(ctx,0,-2,5,6,'#f3c13a');
    }
    for(const eye of setup.eyes==='none'?[]:[0,1]){
      const ex=opts.front?(eye?15:-15):(eye?30:7), ey=-41;
      const large=setup.eyes==='wide', sleepy=setup.eyes==='sleepy';
      clay(ctx,ex,ey,large?14:11,large?17:sleepy?8:14,cream);
      const pupilX=ex+(opts.front?0:3);
      if(frame===5){
        ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();
        for(let k=0;k<=28;k++){
          const t=k/28,a=t*Math.PI*4,r=6*(1-t);
          ctx[k?'lineTo':'moveTo'](pupilX+Math.cos(a)*r,ey+Math.sin(a)*r);
        }
        ctx.stroke();
      }else if(setup.eyes==='star'){
        star(ctx,pupilX,ey,8,ink);
      }else{
        dot(ctx,pupilX,ey+(frame===6?2:0),large?6.2:4.8,sleepy?4:6.4,ink);
        dot(ctx,pupilX-1.4,ey-2,1.25,1.25,'#fff');
      }
    }
    const mx=opts.front?0:16;
    if(frame===6||setup.mouth==='surprise')dot(ctx,mx,-19,5.8,7.2,ink);
    else if(setup.mouth==='smile'){
      ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(mx-8,-23);ctx.quadraticCurveTo(mx,-13,mx+8,-23);ctx.stroke();
    }else if(setup.mouth==='grin'){
      dot(ctx,mx,-20,9,5.8,ink);dot(ctx,mx,-21.5,7,2.5,cream);
    }
    ctx.restore();
  }
  function drawWeapon(ctx, image, x, y, w, h, skin) {
    ctx.save();
    if(shop.filters[skin])ctx.filter=shop.filters[skin];
    ctx.drawImage(image,x,y,w,h);
    ctx.restore();
  }
  return { paint, drawWeapon };
})();

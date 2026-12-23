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
  /* ---------- hamur malzemesi ----------
     Gerçek oyun hamuru mattır: geniş yumuşak ışık, kenara doğru koyulaşan gövde, ince toz
     dokusu, parmak izi kıvrımları ve hafif yamuk bir kenar. Her renk bir kez ön çizilir
     (üç çözünürlük, iki varyant) ve sonra ölçeklenerek kullanılır: oyun içinde de hızlı. */
  const SPRITES = new Map();
  const PATTERNS = {
    galaxy: { base: '#3b2a78', dots: ['#ffffff', '#ffe07a', '#9fd8ff'], swirl: ['#7b4fd8', '#22185a'] },
    rainbow: { base: '#f3c13a', marble: ['#e23b36', '#f08a24', '#2a9d5c', '#2563eb', '#8b46d8'] },
    snow: { base: '#eaf6ff', dots: ['#ffffff', '#bfe6ff'], swirl: ['#ffffff', '#cfe6f7'] },
    pumpkin: { base: '#e8731c', ribs: '#b8501a' },
    /* Hamur Kartı gövdeleri */
    aurora: { base: '#1d3b5c', marble: ['#3ee6b0', '#7b4fd8', '#4cc3ff'], dots: ['#ffffff', '#c9fff0'] },
    sprinkle: { base: '#fff1e0', dots: ['#e23b36', '#2563eb', '#2a9d5c', '#f3c13a', '#8b46d8', '#ff7fb6'] },
    cherry: { base: '#c3284a', swirl: ['#ff8fae', '#6d0f27'], dots: ['#ffd6e0'] }
  };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hashOf = text => { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  function blobPath(g, r, rand) {
    const a = rand() * TAU, b = rand() * TAU, c = rand() * TAU;
    g.beginPath();
    for (let k = 0; k <= 72; k++) {
      const t = k / 72 * TAU, q = r * (1 + .011 * Math.sin(3 * t + a) + .008 * Math.sin(5 * t + b) + .004 * Math.sin(9 * t + c));
      g[k ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q);
    }
    g.closePath();
  }
  function fingerprint(g, cx, cy, size, angle, alpha) {
    g.save(); g.translate(cx, cy); g.rotate(angle); g.scale(1, .72); g.lineCap = 'round';
    for (let k = 1; k <= 6; k++) {
      const rr = size * k / 6, a0 = -.9 - k * .05, a1 = Math.PI + .9 + k * .05;
      g.lineWidth = Math.max(.6, size * .045);
      g.strokeStyle = 'rgba(40,20,10,' + alpha + ')'; g.beginPath(); g.arc(0, 0, rr, a0, a1); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,' + alpha * 1.1 + ')'; g.beginPath(); g.arc(-size * .03, -size * .05, rr, a0, a1); g.stroke();
    }
    g.restore();
  }
  function claySprite(hex, shine, size, variant, pattern, imprint) {
    const key = hex + '|' + (shine ? 1 : 0) + '|' + size + '|' + variant + '|' + (pattern || '') + (imprint ? '|print' : '');
    let cv = SPRITES.get(key); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = cv.height = size;
    const seed = hashOf(hex + (pattern || '')) + variant * 977, g = cv.getContext('2d'), r = size * .46, rand = rng(seed);
    const pat = PATTERNS[pattern], color = colors(pat ? pat.base : hex);
    g.translate(size / 2, size / 2);
    blobPath(g, r, rand);
    g.fillStyle = color.body; g.fill();
    g.save(); g.clip();
    /* desenli hamurlar: karışık renk damarları, yıldız tozu, kabak dilimleri */
    if (pat && pat.marble) {
      for (let k = 0; k < 9; k++) {
        g.strokeStyle = pat.marble[k % pat.marble.length]; g.globalAlpha = .85; g.lineWidth = r * (.16 + rand() * .14); g.lineCap = 'round';
        g.beginPath(); let x = (rand() - .5) * r * 2.2, y = -r * 1.1; g.moveTo(x, y);
        for (let q = 0; q < 4; q++) { const nx = x + (rand() - .5) * r * 1.2, ny = y + r * .6; g.quadraticCurveTo(x + (rand() - .5) * r * 1.4, y + r * .3, nx, ny); x = nx; y = ny; }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (pat && pat.swirl) {
      for (let k = 0; k < 5; k++) { g.strokeStyle = pat.swirl[k % 2]; g.globalAlpha = .45; g.lineWidth = r * .12; g.beginPath(); g.arc((rand() - .5) * r, (rand() - .5) * r, r * (.3 + rand() * .5), rand() * TAU, rand() * TAU + 2.4); g.stroke(); }
      g.globalAlpha = 1;
    }
    if (pat && pat.ribs) {
      for (let k = -2; k <= 2; k++) { g.strokeStyle = pat.ribs; g.globalAlpha = .45; g.lineWidth = r * .07; g.beginPath(); g.ellipse(0, 0, Math.abs(k) * r * .34 + r * .05, r * 1.02, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
      g.globalAlpha = 1;
    }
    /* geniş, yumuşak ışık (mat) */
    let gr = g.createRadialGradient(-r * .4, -r * .46, 0, -r * .4, -r * .46, r * 1.15);
    gr.addColorStop(0, 'rgba(255,247,232,.38)'); gr.addColorStop(.45, 'rgba(255,248,232,.12)'); gr.addColorStop(1, 'rgba(255,248,232,0)');
    g.fillStyle = gr; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    /* gövde gölgesi: sağ alta doğru koyulaşır */
    gr = g.createRadialGradient(-r * .22, -r * .28, r * .45, -r * .12, -r * .16, r * 1.22);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.62, color.dark.replace('rgb', 'rgba').replace(')', ',.38)')); gr.addColorStop(1, color.deep.replace('rgb', 'rgba').replace(')', ',.85)'));
    g.fillStyle = gr; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    /* alttan yansıyan sıcak ışık */
    gr = g.createRadialGradient(r * .15, r * .95, 0, r * .15, r * .95, r * .62);
    gr.addColorStop(0, 'rgba(255,214,170,.22)'); gr.addColorStop(1, 'rgba(255,214,170,0)');
    g.fillStyle = gr; g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    /* yıldız tozu / kar parıltısı */
    if (pat && pat.dots) for (let k = 0; k < 26; k++) { const a = rand() * TAU, d = Math.sqrt(rand()) * r * .92; g.fillStyle = pat.dots[k % pat.dots.length]; g.globalAlpha = .5 + rand() * .5; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * (.015 + rand() * .025), 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    /* ince toz dokusu */
    const specks = Math.round(size * size / 70);
    for (let k = 0; k < specks; k++) {
      const a = rand() * TAU, d = Math.sqrt(rand()) * r, light = rand() < .5;
      g.fillStyle = light ? 'rgba(255,255,255,.09)' : 'rgba(30,15,10,.08)';
      const s = Math.max(.6, size / 140 * (.5 + rand()));
      g.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s);
    }
    /* parmak izi ve basma izleri */
    if (size >= 64) {
      fingerprint(g, (rand() - .2) * r * .7, (rand() - .1) * r * .6, r * (.32 + rand() * .12), rand() * TAU, .055);
      g.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        const a = rand() * TAU, d = r * (.55 + rand() * .3), len = .35 + rand() * .3;
        g.lineWidth = Math.max(1, r * .03);
        g.strokeStyle = 'rgba(40,20,10,.08)'; g.beginPath(); g.arc(Math.cos(a) * d * .2, Math.sin(a) * d * .2, d, a, a + len); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.arc(Math.cos(a) * d * .2 - 1, Math.sin(a) * d * .2 - 1, d, a, a + len); g.stroke();
      }
    }
    /* kenarda yumuşak koyulaşma (hamurun kalınlığı) */
    blobPath(g, r, rng(seed));
    g.lineWidth = r * .07; g.strokeStyle = color.deep.replace('rgb', 'rgba').replace(')', ',.32)'); g.stroke();
    // Use the relief of the neutral clay model while keeping all chosen colours and patterns.
    if (imprint) {
      g.globalCompositeOperation = 'overlay';
      g.globalAlpha = .66;
      g.drawImage(imprint, -r*1.045, -r*1.045, 2.09*r, 2.09*r);
    } else if (shine) {
      gr = g.createRadialGradient(-r * .36, -r * .44, 0, -r * .36, -r * .44, r * .34);
      gr.addColorStop(0, 'rgba(255,255,255,.42)'); gr.addColorStop(.5, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(-r * .36, -r * .44, r * .34, r * .22, -.6, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-r * .42, -r * .5, r * .06, r * .035, -.6, 0, TAU); g.fill();
    }
    g.restore();
    SPRITES.set(key, cv);
    return cv;
  }
  /* Hamur topu (elips). pattern: galaxy/rainbow/snow/pumpkin gibi desenli hamurlar. */
  function clay(ctx, x, y, rx, ry, hex, angle = 0, shine = true, pattern = null, imprint = null) {
    if (rx <= .05 || ry <= .05) return;
    const m = ctx.getTransform(), scale = Math.max(rx, ry) * Math.hypot(m.a, m.b);
    const size = scale <= 26 ? 64 : scale <= 56 ? 128 : 256;
    if (!imprint?.naturalWidth) imprint = null;
    const sprite = claySprite(hex, shine, size, (Math.round(rx * 3 + ry * 5) & 1), pattern, imprint);
    const unit = size * .46;
    // Most parts are upright: placing them directly gives the same pixels without touching the canvas state.
    if (!angle) { const w = size * rx / unit, h = size * ry / unit; ctx.drawImage(sprite, x - w / 2, y - h / 2, w, h); return; }
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle); ctx.scale(rx / unit, ry / unit);
    ctx.drawImage(sprite, -size / 2, -size / 2);
    ctx.restore();
  }
  /* Hamur ipi: alt gölge + gövde + üstte ince ışık; kenarları yuvarlak. */
  function rope(ctx, hex, width, points, alpha = 1) {
    const c = colors(hex);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.globalAlpha *= alpha;
    const path = (dx, dy) => { ctx.beginPath(); ctx.moveTo(points[0][0] + dx, points[0][1] + dy); for (const p of points.slice(1)) ctx.lineTo(p[0] + dx, p[1] + dy); };
    path(0, width * .16); ctx.strokeStyle = c.deep; ctx.lineWidth = width; ctx.stroke();
    path(0, 0); ctx.strokeStyle = c.body; ctx.lineWidth = width * .84; ctx.stroke();
    path(-width * .06, -width * .2); ctx.strokeStyle = c.light; ctx.globalAlpha *= .55; ctx.lineWidth = width * .3; ctx.stroke();
    ctx.restore();
  }
  /* Küre çevresindeki halkanın öndeki/arkadaki kesintisiz parçaları (tek ip olarak çizilir). */
  function ringRuns(ring, front) {
    const runs = []; let cur = null;
    for (let k = 0; k < ring.length - 1; k++) {
      const a = ring[k], b = ring[k + 1], on = (a.z + b.z >= 0) === front;
      if (on) { if (!cur) { cur = [[a.x, a.y]]; runs.push(cur); } cur.push([b.x, b.y]); } else cur = null;
    }
    return runs;
  }
  /* Hamura bastırılmış çizgi (ağız gibi): koyu oyuk + altında ışık. */
  function groove(ctx, width, draw) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.translate(0, width * .35); ctx.strokeStyle = 'rgba(255,240,220,.35)'; ctx.lineWidth = width * .8; draw(); ctx.stroke();
    ctx.translate(0, -width * .35); ctx.strokeStyle = ink; ctx.lineWidth = width; draw(); ctx.stroke();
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
  // Use seconds throughout. The start and end poses match even when the podium loops forever.
  const unit = x => Math.min(1, Math.max(0, x));
  function cheerPose(id, t) {
    const p = { dx: 0, lift: 0, tilt: 0, yaw: 0, sx: 1, sy: 1, step: 0, glide: false };
    if (!CHEER_WORDS[id] || reducedMotion.matches) return p;
    const u = Math.max(0, t) % CHEER_LEN;
    const pulse = (at, duration) => Math.sin(Math.PI * unit((u - at) / duration));
    const active = ease(unit(u/.19)) * ease(unit((CHEER_LEN-u)/.35));
    // A planted squash, a ballistic arc, then a shorter squash on contact.
    function jump(at, span, height) {
      const h = unit((u - at) / span), arc = 4*h*(1-h);
      p.lift += height * arc;
      p.sy += .105*arc - .15*pulse(at-.16,.16) - .14*pulse(at+span,.18);
      return h;
    }
    if (id === 'yay') {
      jump(.18,.55,23); jump(1.05,.69,31);
      p.tilt = .14*(pulse(.14,.65)-pulse(.98,.85));
      p.step = active * Math.sin(u*13);
    } else if (id === 'flip' || id === 'wow') {
      const flip = id === 'flip', span = flip ? 1.27 : .95;
      const h = jump(.2, span, flip ? 31 : 13);
      p.yaw = ease(h) * TAU * (flip ? 2 : 1);
      p.tilt = Math.sin(h*TAU) * (flip ? .35 : .17);
      p.step = active*Math.sin(2*TAU*h);
      p.dx = Math.sin(TAU*h)*5;
    } else if (id === 'ta') {
      const rock = Math.sin(u*7.2)*active*(1-ease(unit((u-1.05)/.38)));
      const pose = ease(unit((u-1.2)/.21))*active;
      p.dx = 8*rock+5*pose; p.tilt = -.21*rock+.18*pose;
      p.step = rock-pose; p.yaw = rock*.34-.28*pose;
      p.sy += .06*rock-.12*pulse(1.14,.26)+.05*pulse(1.4,.25);
    } else if (id === 'slide') {
      p.dx = active*19*Math.sin(u*TAU/CHEER_LEN);
      p.yaw = active*(.52+.31*Math.sin(3*u)); p.tilt = -.16*active;
      p.step = active*Math.sin(u*11); p.glide = true;
      p.sy += active*Math.sin(u*11)*.04;
    }
    p.sx = 1 / p.sy;
    return p;
  }

  // Small raised four-point flecks, shared by metals, irises and celebration effects.
  function glint(g,x,y,r,paint='#fff9d8'){
    if(r<.18)return;
    g.save();g.translate(x,y);g.scale(r,r);
    g.beginPath();g.moveTo(0,-1.3);
    for(let i=0;i<4;i++){
      g.quadraticCurveTo(.06,-.1,1.3,0);g.rotate(TAU/4);
    }
    g.fillStyle=paint;g.fill();g.restore();
  }

  // Draw in character units, before applying the pose so the confetti stays in the air.
  function danceFX(g,id,age) {
    const u = Math.max(0,age)%CHEER_LEN;
    if (!CHEER_WORDS[id] || u<=.1 || u>2.28) return;
    const palette=['#ffbb12','#ff5675','#25cdc4','#a87aff','#fff3b7'];
    g.save();
    g.globalAlpha *= Math.min(unit((u-.1)*5),unit((2.28-u)*3));
    if(id==='yay') {
      for(const at of [.18,1.05]){
        const t=(u-at)/1.16;
        if(t<0||t>=1)continue;
        for(let i=0;i<12;i++){
          const d=i%2?1:-1, h=95+(i*37%50), a=t*TAU+i*1.83;
          const x=d*(28+(20+(i*21%36))*t),y=-6-h*4*t*(1-t);
          g.save();g.translate(x,y);g.rotate(a);g.globalAlpha*=unit((1-t)*4);
          line(g,palette[i%5],3.3,[[0,-2.8],[Math.cos(a),2.8]]);
          g.restore();
        }
      }
    }else if(id==='wow'||id==='flip'){
      for(const d of [-1,1]){
        const a=u*(id==='flip'?7:4.8)+(d===1?Math.PI:0);
        for(let i=0;i<8;i++){
          const q=a-i*.17,x=Math.cos(q)*63,y=-71+Math.sin(q)*24+Math.cos(q)*30*d;
          if(i===0){star(g,x,y,8,'#eb8316');star(g,x,y-1.3,6.8,'#ffdd26');glint(g,x-1.1,y-3,2)}
          else dot(g,x,y,(8-i)*.44,(8-i)*.44,palette[(i+(d+1))%5]);
        }
      }
    }else if(id==='ta'){
      for(let j=0;j<8;j++){
        const a=j*TAU/8+.16, size=(.5+.5*Math.sin(9*u+3*j))*(u>1.25?9:5);
        glint(g,Math.cos(a)*64,-59+Math.sin(a)*56,size,'#ffc21a');
        glint(g,Math.cos(a)*64,-59+Math.sin(a)*56,size*.52);
      }
    }else if(id==='slide'){
      for(let i=0;i<4;i++){
        const ph=(u*.84+i/4)%1;
        g.save();g.translate((i%2?1:-1)*(55+Math.sin(ph*TAU)*7),-15-ph*96);
        g.rotate(.26*Math.sin(7*ph+i));g.globalAlpha*=Math.sin(ph*Math.PI);
        const c=palette[i];dot(g,-3,2,5.5,4.2,c);line(g,c,3.5,[[.5,2],[.5,-10],[7,-8]]);
        g.restore();
      }
    }
    g.restore();
  }

  // One continuous stride even across the two neutral frames of the walk cycle.
  // calm: battery saver. The plain walk stays upright, so the body is drawn without a rotation.
  function stride(id,time,calm=false) {
    const wave = Math.sin(time*(id==='spring'?8:10)), hop=Math.abs(wave);
    const s={step:wave,lift:2.4*hop,tilt:calm?0:wave*.035,sy:1+.03*(hop-.5)};
    if(id==='bounce'){
      s.lift=hop*10; s.sy=.89+hop*.2; s.tilt=.12*wave;
    }else if(id==='spring'){
      s.lift=hop*13; s.sy=.83+hop*.29; s.tilt=-wave*.085;
    }else if(id==='wobble'){
      s.tilt=.215*wave; s.sy=1+.045*Math.cos(time*20);
    }else if(id==='slide'){
      s.tilt=.14; s.lift=1.5+1.5*Math.cos(time*7); s.step=.1*wave; s.sy=.97;
    }
    return s;
  }

  function footFX(g,id,t) {
    if(id==='normal')return;
    g.save();
    if(id==='slide'){
      for(let j=0;j<3;j++){
        const q=(t*1.9+j/3)%1;
        g.save();g.globalAlpha*=1-q;
        line(g,j===1?'#80e2ef':'#fff4d3',2.9,[[-18-q*27,-4-5*j],[-48-q*22,-4-5*j]]);
        g.restore();
      }
    }else if(id==='bounce'||id==='spring'){
      const phase=(t*(id==='spring'?8:10)%Math.PI)/Math.PI;
      g.globalAlpha*=.84*(1-phase);
      for(const dir of [-1,1])for(let k=0;k<3;k++){
        const r=(1-phase)*(5-k);
        dot(g,dir*(20+phase*(20+10*k)),-3-phase*(18-5*k),r*1.4,r,k===2?'#ffd25b':'#fff6dd');
      }
    }else if(id==='wobble'){
      for(const dir of [-1,1]){
        const a=t*6+dir*1.9;
        glint(g,dir*(44+3*Math.cos(a)),-18+10*Math.sin(a),3+2*Math.sin(a),'#ffda42');
      }
    }
    g.restore();
  }
  /* Ağızdan çıkan söz balonu. (x,y) ağzın ekran konumu. */
  function bubble(ctx, x, y, text, scale = 1, age = 1, maxX = Infinity, clearance = 0, reach = x) {
    if (!text) return;
    const pop = reducedMotion.matches ? 1 : Math.min(1, age/.18);
    const s = scale*(pop<1 ? .4+pop*.6 : 1);
    ctx.save();
    ctx.translate(x,y);ctx.scale(s,s);
    ctx.font='800 24px "Baloo 2",system-ui,sans-serif';
    const w=Math.max(54,ctx.measureText(text).width+26),h=38;
    const gap=clearance && scale>0 ? Math.max(14,clearance/scale) : 14;
    // `reach` is the furthest the mouth moves right, so a dance keeps its bubble on one side.
    const flip=reach+(gap+w)*scale>maxX, bx=flip?-gap-w:gap, by=-h-26;
    ctx.fillStyle='#2a211833';
    roundRect(ctx,bx+2,by+4,w,h,16);ctx.fill();
    ctx.fillStyle='#fffaf0';ctx.strokeStyle=ink;ctx.lineWidth=3;
    const tx=flip?bx+w-30:bx+14;ctx.beginPath();ctx.moveTo((flip?-1:1)*gap*.56,-9);ctx.lineTo(tx,by+h-2);ctx.lineTo(tx+16,by+h-2);ctx.closePath();ctx.fill();ctx.stroke();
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
  const relief = new Image(), pieces = new Image(), studio = new Image();
  studio.src = 'assets/sc/studio.webp';
  // Equal cells, optically centred. Fold a small contact shadow into the mask
  // once to avoid running canvas filters for every character in every frame.
  const stamps = {
    bow:0, flower:1, tuft:2, curl:3, sunhat:4, leaf:5, spike:6, crown:7,
    pistol:8, smg:9, shot:10, rocket:11, glove:12, gum:13, swirl:14, band:15,
    ear:16, tail:17, wing:18, spikes:19, wizard:20, beanie:21, scarf:22, flipper:23
  };
  let shadeSheet;
  function stamp(g,id,x,y,w,h=w,angle=0) {
    if (!studio.naturalWidth || !w || !h) return;
    const n=stamps[id], cell=studio.naturalWidth/4;
    if (!shadeSheet) {
      shadeSheet=document.createElement('canvas');
      shadeSheet.width=studio.width/2; shadeSheet.height=studio.height/2;
      const s=shadeSheet.getContext('2d');
      s.drawImage(studio,0,0,shadeSheet.width,shadeSheet.height);
      s.globalCompositeOperation='source-in';
      s.fillStyle='rgba(64,21,7,.30)'; s.fillRect(0,0,shadeSheet.width,shadeSheet.height);
    }
    const sx=n%4*cell,sy=Math.floor(n/4)*cell;
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(w,h);
    g.drawImage(shadeSheet,sx/2,sy/2,cell/2,cell/2,-.49,-.46,1,1);
    g.drawImage(studio,sx,sy,cell,cell,-.5,-.5,1,1);
    g.restore();
  }
  const motifs = {
    pistol:'Şimşek', smg:'Köpük', shot:'Konfeti', rocket:'Gezegen',
    glove:'Kuyruklu yıldız', gum:'Yüzgeç', swirl:'Nane şekeri', band:'Nota', rose:'Papatya', octo:'Vantuz'
  };
  relief.src = 'assets/sc/imprint.webp';
  pieces.src = 'assets/sc/parts.webp';
  const gardenSheet = new Image();
  gardenSheet.src='assets/sc/garden.webp';
  // Centered cells of the 4 × 2 clay sheet. Padding keeps neighbouring sprites out.
  const gardenIds = { arrow:0, daisy:1, spikes:2, saw:3, fan:4, lava:5, crate:6, help:7 };
  function garden(g, id, x, y, w, h=w) {
    const i=gardenIds[id], s=gardenSheet.naturalWidth/4;
    if (!s || i==null) return false;
    g.drawImage(gardenSheet,i%4*s,Math.floor(i/4)*s,s,s,x-w/2,y-h/2,w,h);
    return true;
  }
  const ready=Promise.all([studio,pieces,relief,gardenSheet].map(image=>new Promise(resolve=>{
    if(image.complete)return resolve();
    image.addEventListener('load',resolve,{once:true});
    image.addEventListener('error',resolve,{once:true});
  })));
  // Pixel bounds on the original 1254 square. The packaged atlas is smaller.
  const bounds = {
    damage:[37,38,363,365], duration:[448,62,359,311], perk:[826,103,420,227],
    jump:[128,443,421,375], armor:[693,441,325,368], guard:[18,827,394,402],
    swirl:[433,834,384,386], band:[841,852,361,356]
  };
  function part(g, key, x, y, width, level = 0, toy = null) {
    if (key==='perk' && toy==='rose') {
      if (!garden(g,'daisy',x,y,width)) clay(g,x,y,width*.45,width*.45,'#ff659b');
      if (level) studs(g,x,y+width*.34,width,level);
      return;
    }
    if (key==='perk' && toy==='octo') {
      clay(g,x,y,width*.46,width*.44,'#f58ab8');clay(g,x,y-width*.02,width*.24,width*.22,'#b8447c');
      if (level) studs(g,x,y+width*.34,width,level);
      return;
    }
    if (key==='perk' && motifs[toy] && studio.naturalWidth) {
      stamp(g,toy,x,y,width);
      if (level) studs(g,x,y+width*.34,width,level);
      return;
    }
    const [left, top, w, h] = bounds[key === 'speed' ? 'perk' : key];
    const scale = pieces.naturalWidth / 1254, height = width * h / w;
    if (!scale) { clay(g,x,y,width*.42,height*.42,'#f3bd25'); return; }
    if (level) dot(g,x,y+height*.24,width*.46,height*.34,'rgba(75,27,8,.35)');
    g.drawImage(pieces,left*scale,top*scale,w*scale,h*scale,x-width/2,y-height/2,width,height);
    if (level) studs(g,x,y+height*.39,width,level);
  }

  function studs(g,x,y,width,level) {
    const r=width*.085;
    for(let i=0;i<level;i++) {
      const cx=x+(i-(level-1)/2)*r*2.24;
      dot(g,cx,y,r*1.2,r*1.2,'#783613');
      dot(g,cx,y-r*.16,r*.92,r*.92,'#ffba17');
      dot(g,cx-r*.13,y-r*.39,r*.69,r*.61,'#ffe662');
      dot(g,cx-r*.28,y-r*.58,r*.33,r*.33,'#fffbe1');
    }
  }

  // Headroom in multiples of the character's drawing size, measured from the feet.
  const hatTop = { crown:1.21, wizard:1.47, sunhat:1.41, beanie:1.32, halo:1.2, flower:1.04, leaf:1.04 };
  const raisedHalo = s => (s.hair && s.hair!=='none') || s.ears==='bunny';
  function headHeight(setup) {
    if(setup.accessory==='halo' && raisedHalo(setup))return 1.44;
    return Math.max(.93, hatTop[setup.accessory] || 0,
      setup.ears==='bunny' ? 1.31 : setup.ears==='round'?1.02:0,
      setup.hair==='flame'?1.26:setup.hair && setup.hair!=='none' ? 1.21 : 0,
      setup.body==='bee' || setup.body==='cat' ? 1.12 : setup.body==='dino' ? 1.08 : 0);
  }

  // Sculpt each accessory once and reuse its transparent sprite on every screen.
  const orbitSprites = new Map();
  const orbitPieces = ['bird','star','daisy','feather','bolt','snow'];
  function orbitSprite(id, flap) {
    const key = id==='bird' ? id+flap : id;
    if (orbitSprites.has(key)) return orbitSprites.get(key);
    const cv = document.createElement('canvas');
    cv.width=cv.height=128;
    const g=cv.getContext('2d');
    g.translate(64,64);
    if (id==='bird') {
      clay(g,-36,7,21,9,'#1262bc',.55);
      clay(g,-33,14,19,8,'#20bfff',.08);
      clay(g,6,5,39,33,'#159ce9',-.35);
      clay(g,18,19,25,17,'#ffefc0',-.48);
      clay(g,21,-13,27,26,'#24b9fa');
      clay(g,15,-37,8,13,'#16a7e5',-.8);
      clay(g,46,-7,13,8,'#ff9420');
      clay(g,27,-15,8,10,ink);
      dot(g,29,-18,3,3,'#fff');
      clay(g,15,-4,8,5,'#ff8585');
      clay(g,-13,2-flap*7,26,15,'#1959d3',.15+flap*.55);
      clay(g,-13,-3-flap*7,18,8,'#53d7ff',.15+flap*.55);
    } else if (id==='daisy') {
      for (let i=0;i<8;i++) {
        const a=i*TAU/8;
        clay(g,Math.cos(a)*31,Math.sin(a)*31,26,15,'#fff6e5',a);
      }
      clay(g,0,0,24,24,'#ffab09',0,true,null,relief);
    } else if (id==='feather') {
      g.rotate(.68);
      for (const side of [-1,1]) {
        for (let i=0;i<5;i++) {
          clay(g,side*(i===0?8:14),-35+i*14,i===0?10:12,22,
            ['#f691ee','#e267f7','#c044e7','#a030d0','#8622bd'][i],side*(i===0?.25:.65));
        }
      }
      rope(g,'#ffe2fe',8,[[0,-39],[0,28],[-4,54]]);
    } else if (id==='snow') {
      for (let i=0;i<6;i++) {
        rope(g,'#149ddd',15,[[0,0],[0,-51]]);
        rope(g,'#51dafa',11,[[-14,-40],[0,-26],[14,-40]]);
        rope(g,'#e6fdff',5,[[0,0],[0,-49]]);
        g.rotate(TAU/6);
      }
      clay(g,0,0,15,15,'#acfbff');
    } else {
      const bolt = id==='bolt';
      const points = bolt ? [[-5,-48],[33,-48],[5,-8],[38,-8],[-28,49],[-10,8],[-38,8]] :
        Array.from({length:10},(_,i)=>{
          const a=i*TAU/10-Math.PI/2, r=i%2?26:50;
          return [r*Math.cos(a),r*Math.sin(a)];
        });
      g.lineJoin='round';g.lineWidth=16;
      for (const raised of [false,true]) {
        g.beginPath();
        for (const [x,y] of points) g.lineTo(x,y+(raised?-2:4));
        g.closePath();
        const gold=g.createLinearGradient(0,-52,8,44);
        gold.addColorStop(0,'#fff380');gold.addColorStop(.38,'#ffdc23');gold.addColorStop(1,'#ff9b07');
        g.fillStyle=g.strokeStyle=raised?gold:'#cd5611';g.stroke();g.fill();
      }
      rope(g,'#fff7b4',6,bolt ? [[-17,-20],[-4,-43],[14,-43]] : [[-34,-13],[-15,-16],[-6,-34]]);
      if (!bolt) {
        for(const x of [-12,12]) clay(g,x,-3,4,7,ink);
        groove(g,4,()=>{g.beginPath();g.moveTo(-6,9);g.quadraticCurveTo(0,17,6,9)});
      }
    }
    orbitSprites.set(key,cv);
    return cv;
  }

  function orbitIcon(g,id,x,y,size,flap=0) {
    if (id==='none') {
      g.save();g.translate(x,y);g.scale(size/100,size/100);
      const ring=Array.from({length:33},(_,i)=>[Math.cos(i*TAU/32)*36,Math.sin(i*TAU/32)*36]);
      rope(g,'#ee5354',13,ring);rope(g,'#ee5354',13,[[-25,25],[25,-25]]);
      g.restore();
    } else if (id==='all') {
      orbitPieces.forEach((k,i)=>orbitIcon(g,k,x+(i%3-1)*size*.47,y+(i<3?-.24:.24)*size,size*.49));
    } else {
      g.drawImage(orbitSprite(id,flap),x-size/2,y-size/2,size,size);
    }
  }

  // A circle seen from the side. The front half is slightly larger and drawn last.
  const orbitHeight=.85;
  function hasOrbit(setup) {
    return setup?.orbit==='all' || orbitPieces.includes(setup?.orbit);
  }
  function orbitLayout(id,time) {
    const t=reducedMotion.matches ? 0 : time;
    const count=id==='all' ? orbitPieces.length : id==='bird' ? 1 : 3;
    const items=[];
    for(let i=0;i<count;i++){
      const key=id==='all'?orbitPieces[i]:id;
      const angle=t*TAU/4+i*TAU/count, depth=Math.sin(angle);
      const width=(id==='all'?.25:key==='bird'?.39:.32)*(1+.1*depth);
      items.push({key, angle, x:.61*Math.cos(angle), y:-.45+.22*depth, width});
    }
    return items.sort((a,b)=>a.y-b.y);
  }
  function drawOrbit(g,setup,x,head,size,time=0) {
    if (!hasOrbit(setup)) return Infinity;
    const t=reducedMotion.matches ? 0 : time;
    for (const item of orbitLayout(setup.orbit,t)) {
      const {key,angle,width}=item;
      if (!reducedMotion.matches && setup.orbit!=='all') {
        for(let i=0;i<3;i++) {
          const a=angle-.39-i*.16, r=size*(.03-i*.008);
          dot(g,x+size*.61*Math.cos(a),head+size*(-.45+.22*Math.sin(a)),r,r,'#fff2a5');
        }
      }
      g.save();g.translate(x+item.x*size,head+item.y*size);
      if (key==='bird' && Math.sin(angle)>.001) g.scale(-1,1);
      g.rotate(key==='snow'||key==='daisy' ? t*TAU/4 : .14*Math.sin(angle*2));
      orbitIcon(g,key,0,0,size*width,Math.round(Math.sin(t*TAU*3)));
      g.restore();
    }
    return head-size*orbitHeight;
  }

  // Faces and clothing remain editable. Turn the distinctive features with the head.
  function friend(g, setup, add, S, P, cy, wave) {
    const id = setup.body;
    // The tails sit behind the body and swing to the far side on rotation.
    if (id==='cat'||id==='dino') {
      const cat=id==='cat', turn=Math.max(.3,Math.abs(cy));
      const tail=P(-39,19,-16);
      add(tail.z-24,()=>stamp(g,cat?'tail':'spikes',tail.x,tail.y+wave*1.4,
        (cy<0?-1:1)*turn*(cat?40:47),cat?42:39,cy*(.1+wave*.09)));
    }
    if (id === 'cat') {
      for (const side of [-1,1]) {
        if (setup.ears==='none') {
          const p=P(side*25,-34,0);
          add(-5,()=>stamp(g,'ear',p.x,p.y-5+(window.SavrulClay?wave*side:0),side<0?34:-34,41,side*.41*cy+(window.SavrulClay?wave*.08:0)));
        }
        const muzzle=S(side*.17,-.23);
        if(muzzle.z>0) add(10,()=>clay(g,muzzle.x,muzzle.y+1,10*Math.max(.24,muzzle.z/42),7,'#ffdb9d',0,false));
        for (let k=0;k<2;k++) {
          const t=S(side*(1.24+k*.06),.14-k*.22);
          if(t.z>0)add(2,()=>clay(g,t.x,t.y,6.8*Math.min(1,t.z/18),2.6,'#d35e1a',side*.23,false));
          const w=S(side*.55,-.24-k*.085);
          if(w.z>0)add(12,()=>rope(g,'#69321b',1.65,[[w.x,w.y],[w.x+side*15*cy,w.y+(k?3:-3)]]));
        }
      }
      const nose=S(0,-.15);
      if(nose.z>0)add(34,()=>clay(g,nose.x,nose.y,4.4*cy,3.1,'#783837'));
      for(let i=-1;i<=1;i++){
        const p=S(i*.43,.85);
        if(!window.SavrulClay?.images.cat.naturalWidth&&p.z>0)add(1,()=>clay(g,p.x,p.y,3.5,7.3,'#d35e1a',i*.28,false));
      }
    } else if (id === 'bee') {
      for(const side of [-1,1]){
        const tip=P(side*23,-53+wave*2,3), root=P(side*12,-33,2);
        add(-1,()=>{
          rope(g,'#583321',4,[[root.x,root.y],[tip.x-side*2,tip.y+3],[tip.x,tip.y]]);
          clay(g,tip.x,tip.y,6.8,6.8,'#54252c');
        });
        const wing=P(side*40,-5,-16);
        add(wing.z-12,()=>stamp(g,'wing',wing.x,wing.y,-side*cy*33,39,side*cy*(.18+wave*.21)));
      }
      if(!window.SavrulClay?.images.bee.naturalWidth)for(const ph of [.72,-.53]){
        const belt=[];
        for(let i=0;i<=32;i++){
          const point=S(i/32*TAU,ph,ph>0?40:38);
          point.y+=point.z*.15;belt.push(point);
        }
        add(3,()=>{
          // Start the strip at the back of the body to keep its seam hidden.
          const start=belt.findIndex(p=>p.z<0);
          const loop=belt.slice(start,-1).concat(belt.slice(0,start+1));
          for(const run of ringRuns(loop,true))rope(g,'#673022',8.5,run);
        });
      }
      for(const side of [-1,1]){
        const cheek=S(side*.69,-.18);
        if(cheek.z>0)add(4,()=>clay(g,cheek.x,cheek.y,5*cheek.z/42,3,'#ff8455',side*-.2,false));
      }
    } else if(id === 'dino') {
      for(let k=-2;k<=2;k++){
        const a=k*.45,p=P(Math.sin(a)*44,-43*Math.cos(a),-8);
        add(-48,()=>clay(g,p.x,p.y,9.4,15-Math.abs(k)*2,'#ff742a',a*cy,false));
      }
      for(const side of [-1,1])for(let k=0;k<3;k++){
        const p=S(side*(1.04+k*.19),k===1?.09:-.08);
        if(p.z>0)add(5,()=>clay(g,p.x,p.y,k===1?3.3:2.3,k===1?3.6:2.4,'#d3ed58',0,false));
      }
      const muzzle=S(0,-.34);
      if(muzzle.z>0)add(4,()=>{
        clay(g,muzzle.x,muzzle.y+1,22*Math.max(.4,cy),12,'#c6f276',0,false);
        for(const s of [-1,1])clay(g,muzzle.x+s*5*cy,muzzle.y-5,1.9*cy,2.2,'#33754c',0,false);
      });
    } else if(id === 'puffin') {
      const chest=S(0,-.48);
      if(chest.z>0)add(1,()=>clay(g,chest.x,chest.y,24*cy,18,'#fff4df',0,false));
      for(const side of [-1,1]){
        const cheek=S(side*.35,-.02);
        if(cheek.z>0)add(2,()=>clay(g,cheek.x,cheek.y,21*cheek.z/42,27,'#fff4df',side*.17,false));
        const wing=P(side*38,12,-7);
        add(wing.z,()=>stamp(g,'flipper',wing.x,wing.y,-side*36,38,-side*cy*(.31+wave*.12)));
      }
      const bill=S(0,-.21,46);
      if(bill.z>0)add(48,()=>{
        clay(g,bill.x,bill.y+2,8*cy,4,'#ea5918',0,false);
        clay(g,bill.x,bill.y-1,10*cy,5,'#ffaf22');
      });
    }
  }

  // One flame lock, rooted at the origin. The tip trails the root by `flick`.
  function flameLock(g,len,flick) {
    for(const [k,c] of ['#bc2b23','#ff6616','#ffcb25'].entries()){
      const h=len*(1-k*.23), w=12-k*3;
      clay(g,0,-h*.44,w,h*.61,c,.09,false);
      clay(g,(-.8+flick)*2,-h*.85,w*.62,h*.41,c,-.24+.16*flick,true);
    }
    glint(g,-1,-8,2.3);
  }
  // In a match the lock is about ten pixels wide, so one stored picture replaces its six rolls.
  const flameSprites=new Map(), FLAME={w:32,h:46,k:4};
  function flameSprite(len) {
    let cv=flameSprites.get(len);
    if(!cv){
      cv=document.createElement('canvas');cv.width=FLAME.w*FLAME.k;cv.height=FLAME.h*FLAME.k;
      const g=cv.getContext('2d');g.scale(FLAME.k,FLAME.k);g.translate(FLAME.w/2,FLAME.h-8);
      flameLock(g,len,0);flameSprites.set(len,cv);
    }
    return cv;
  }
  let haloGlow;
  function glowSprite() {
    if(!haloGlow){
      haloGlow=document.createElement('canvas');haloGlow.width=haloGlow.height=128;
      const g=haloGlow.getContext('2d'), light=g.createRadialGradient(64,64,2,64,64,64);
      light.addColorStop(0,'rgba(255,224,122,.45)');light.addColorStop(1,'rgba(255,224,122,0)');
      g.fillStyle=light;g.fillRect(0,0,128,128);
    }
    return haloGlow;
  }

  // opts.lite: the character is drawn at match size. Skip the details that are smaller than a pixel there.
  function paint(ctx, setup, x, y, size, opts = {}) {
    const color=setup.body==='orange'?'#f08a24':shop.pickColor(setup.body), pattern=PATTERNS[setup.body]?setup.body:null;
    const frame=opts.frame || 0, tick=opts.time || 0;
    const pose=opts.pose ?? (opts.cheer ? cheerPose(opts.cheer, opts.cheerTime ?? tick) : opts.win ? window.SavrulClay?.victory(setup.body,tick) : null);
    const walking=!!opts.walk||frame===1||frame===2||(frame===0&&Math.abs(opts.vx||0)>30), air=frame===3||frame===4||frame===6;
    const animate=!reducedMotion.matches, fx=animate&&opts.fx!==false, lite=!!opts.lite;
    const wave=animate?Math.sin(tick*9):0, sway=wave*.85;
    const swing=animate?wave*(walking?2.35:.85)-Math.max(-3,Math.min(3,(opts.vx||0)*.009)):0;
    const wear=Math.min(1,(opts.damage||0)/150);

    const slide=setup.motion==='slide';
    const gait=walking&&!pose&&animate?stride(setup.motion,tick,lite&&!fx):null;
    const movement=pose?.step??gait?.step??(slide?0:frame===1?-1:frame===2?1:0);
    const ry=frame===5?.72:frame===6?1.14:frame===3?1.06:1;
    const rx=frame===5?1.1:frame===6?.86:frame===3?.95:1;
    let lift=air?(frame===4?7:3):gait?.lift||0;
    const yaw=(opts.yaw ?? (opts.front?0:.45))+(pose?pose.yaw:0);
    const cy=Math.cos(yaw), sy=Math.sin(yaw);
    const footColor=({cat:'#ffcc8b',bee:'#65312c',dino:'#16ad87',puffin:'#ffa72b'})[setup.body]||color;
    if(pose)lift+=pose.lift;
    ctx.save();
    if(fx&&(opts.cheer||gait)){
      ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);
      if(opts.cheer)danceFX(ctx,opts.cheer,opts.cheerTime??tick);
      if(gait)footFX(ctx,setup.motion,tick);
      ctx.restore();
    }
    ctx.translate(x+(pose?pose.dx*size/100:0),y-lift*size/100);
    ctx.scale(size/100,size/100);
    if(pose)ctx.scale(pose.sx,pose.sy);
    if(gait){ctx.rotate(gait.tilt);ctx.scale(1/gait.sy,gait.sy)}
    if(frame===4)ctx.rotate(.28);
    if(pose)ctx.rotate(pose.tilt);
    const glideBob=pose?.glide ? pose.step*1.5 : slide&&gait ? Math.sin(tick*6)*1.5 : 0;
    /* ayaklar: derinliğe göre önce arkadaki */
    const feet=[-1,1].map(side=>{
      const step=movement*side;
      const footX=side*(20+movement*9);
      return { x: footX*cy, z:-footX*sy, y:-8+glideBob-Math.max(0,step)*7,
        a:side*movement*.42*cy, rx:16*Math.max(.62,Math.abs(cy)) };
    }).sort((a,b)=>a.z-b.z);
    for(const f of feet){
      if(frame===4)continue;
      dot(ctx,f.x+1,f.y+5,f.rx*.9,3.5,'rgba(42,33,24,.18)');
      clay(ctx,f.x,f.y,f.rx,8.5,footColor,f.a,true,pattern);
    }

    ctx.translate(0,-14+glideBob);
    ctx.scale(rx*(1+.082*wear),ry*(1-.105*wear));
    const headY=-35, R=42;
    /* küre üstünde nokta → ekran */
    const P=(X,Y,Z)=>({ x: X*cy+Z*sy, y: headY+Y, z: Z*cy-X*sy });
    const S=(th,ph,r=R)=>P(r*Math.sin(th)*Math.cos(ph),-r*Math.sin(ph),r*Math.cos(th)*Math.cos(ph));
    const layers=[];
    const add=(z,fn)=>layers.push({z,fn});

    friend(ctx,setup,add,S,P,cy,wave);
    /* Root the ears at the skull. The two ears react a little out of phase. */
    if(setup.ears==='round'||setup.ears==='bunny'){
      const long=setup.ears==='bunny', wideHat=['wizard','sunhat','beanie'].includes(setup.accessory);
      const earColor=pattern ? color : footColor;
      for(const side of [-1,1]){
        const root=P(side*(long?(wideHat?29:19):32),long?-31:-23,-2);
        const turn=Math.max(.48,Math.abs(cy));
        const flap=animate?Math.sin(tick*6+side*.68)*(walking?.16:.07):0;
        add(root.z-6,()=>{
          ctx.save();ctx.translate(root.x,root.y);
          ctx.rotate(side*cy*(long?.22:.49)+flap+swing*.03);
          const length=long?24:14, mid=long?-17:-6, radius=turn*(long?11.6:15);
          clay(ctx,0,mid+1,radius+1,length+1,earColor,0,true,pattern);
          if(cy>0){
            clay(ctx,0,mid,radius*.76,length*.78,'#ffdbad',0,false);
            clay(ctx,.5,mid+1,radius*.57,length*.64,'#f56d87',0,false);
            if(!lite)clay(ctx,0,mid+length*.39,radius*.37,length*.17,'#ffaeac',-.15,false);
          }
          ctx.restore();
        });
      }
    }
    /* Sculpted locks with a separate root, fringe and follow-through. */
    const acc=setup.accessory;
    const capped=['wizard','sunhat','beanie'].includes(acc);
    const hair=setup.hair, hairWidth={tuft:64,curl:87,spike:72}[hair];
    const drift=animate?Math.sin(tick*5.7-.7):0;
    if(hairWidth){
      const p=S(0,1.22,R), curl=hair==='curl', spike=hair==='spike';
      const width=hairWidth*(.68+.32*Math.abs(cy)), height=capped?40:curl?53:spike?57:48;
      // The back of a haircut must still have volume when the face turns away.
      const brown=curl?'#713a21':spike?'#693322':'#74391e';
      // From the front only the two outer locks show past the fringe, and none under a hat.
      if(!(lite&&capped))for(let j=-2;j<=2;j+=lite?4:1){
        const lock=S(Math.PI+j*.66,.99,R+4);
        add(lock.z,()=>clay(ctx,lock.x,lock.y-(capped?0:3),12,10,brown,j*.22));
      }
      add(p.z+12,()=>{
        const x=p.x*.68+swing, y=p.y+(capped?4:spike?-5:curl?0:2)+sway;
        stamp(ctx,hair,x,y,width,height,.045*wave);
      });
      if(curl||hair==='tuft'){
        for(const side of [-1,1]){
          if(!curl&&side===1)continue;
          const tip=S(side*.97,.79,R+5);
          add(tip.z+8,()=>{
            const x=tip.x+swing*.66,y=tip.y+2*drift*side;
            if(curl){
              clay(ctx,x,y,8,8,brown);
              rope(ctx,'#a4572c',2.4,[[x+3,y+3],[x+4,y-2],[x,y-4],[x-3,y-1],[x-1,y+1]]);
            }else clay(ctx,x,y,5.8,10,brown,.48+.14*drift);
          });
        }
      }
    }else if(hair==='flame'){
      // Layered red, tangerine and honey locks. The tips trail the roots.
      for(const side of [-2,2,-1,1,0]){
        const p=S(side*.56,1.03,R+2);
        const flick=animate?Math.sin(tick*7+side*1.4):0;
        add(p.z+9,()=>{
          const rest=capped?15:28-Math.abs(side)*4, len=rest*(1+.06*flick);
          ctx.save();ctx.translate(p.x,p.y+4);
          ctx.rotate(side*cy*.41+.09*flick+swing*.025);
          if(lite){
            ctx.save();ctx.transform(1,0,-2.35*flick/rest,1+.06*flick,0,0);
            ctx.drawImage(flameSprite(rest),-FLAME.w/2,8-FLAME.h,FLAME.w,FLAME.h);ctx.restore();
          }else flameLock(ctx,len,flick);
          if(fx&&!capped&&side!==0){
            const a=(tick*1.3+(side+2)*.24)%1;
            dot(ctx,Math.sin(5*a)*3,-len*1.28-a*11,2.3*(1-a),2.8*(1-a),'#ffad1e');
          }
          ctx.restore();
        });
      }
    }
    /* aksesuarlar */
    if(acc==='band'){
      const ring=[];for(let k=0;k<=40;k++)ring.push(S(k/40*TAU,.69,R+2));
      const seg=(front)=>{
        const start=ring.findIndex(p=>p.z<0);
        for(const run of ringRuns(ring.slice(start,-1).concat(ring.slice(0,start+1)),front)){
          const band=run.map(([x,y])=>[x*1.04,y+4.5-x*x*.0035]);
          rope(ctx,front?'#ea3839':'#8e1f30',13,band);
          if(front)rope(ctx,cream,2.4,band);
        }
      };
      add(-R,()=>seg(false));add(R*.62,()=>seg(true));
      const knot=S(Math.PI,.62,R+5);
      add(knot.z,()=>{clay(ctx,knot.x,knot.y,7,6,'#b8293e');clay(ctx,knot.x-5*cy,knot.y+12,4.5,12,'#b8293e',.3);clay(ctx,knot.x+5*cy,knot.y+13,4.5,12,'#b8293e',-.3)});
    }else if(['crown','wizard','sunhat','beanie'].includes(acc)){
      const [width,height,dy]={
        crown:[54,48,-48],wizard:[82,78,-59],sunhat:[107,89,-47],beanie:[84,67,-49]
      }[acc];
      add(R+.4,()=>{
        const x=sy*2+swing*.68, y=headY+dy+sway*.8;
        stamp(ctx,acc,x,y,width,height,sy*.045+swing*.014);
        if(fx && (acc==='crown'||acc==='wizard')){
          const gleam=unit(Math.cos(tick*3.1));
          glint(ctx,x+width*.18,y-height*.16,gleam*5.6);
          glint(ctx,x-width*.24,y-height*.08,unit(-wave)*3.7);
        }
      });
    }else if(acc==='bow'){
      const p=S(0,-.86,R+3);
      add(p.z+4,()=>stamp(ctx,acc,p.x,p.y+1,45*Math.max(.32,Math.abs(cy)),34,-sy*.08+drift*.07));
    }else if(acc==='flower'||acc==='leaf'){
      const p=S(-1.01,.78,R+5), f=Math.max(.45,Math.abs(Math.cos(yaw-1.01)));
      add(p.z+11,()=>stamp(ctx,acc,p.x,p.y-2,40*f,38,-.33+wave*.11));
    }else if(acc==='scarf'){
      add(R*.86,()=>{
        const side=cy<0?-1:1;
        stamp(ctx,acc,-9*cy+swing*.5,headY+36+drift,side*93,52,-.055*cy+.04*wave);
      });
    }else if(acc==='halo'){
      const hy=headY-R-(raisedHalo(setup)?38:16)+(animate?Math.sin(tick*2.6)*2.5:0),hw=R*.72,pts=[];for(let q=0;q<=40;q++){const a=q/40*TAU;pts.push({x:Math.cos(a+yaw)*hw,y:hy+Math.sin(a+yaw)*8,z:Math.sin(a+yaw)})}
      const halo=front=>{for(const run of ringRuns(pts.map(p=>({...p,z:p.z})),front))rope(ctx,front?'#ffd84d':'#d9a21c',6,run)};
      add(-R*1.2,()=>{if(fx){const r=hw*1.5;ctx.drawImage(glowSprite(),-r,hy-r,r*2,r*2)}halo(false)});
      add(R*1.2,()=>{halo(true);if(fx)for(let q=0;q<3;q++){const a=tick*1.8+q*2.1;ctx.globalAlpha=.5+.5*Math.sin(tick*5+q);star(ctx,Math.cos(a)*hw*1.15,hy-6+Math.sin(a)*6,3,'#fff6c4');ctx.globalAlpha=1}});
    }else if(acc==='wreath'){
      const ring=[];for(let k=0;k<12;k++)ring.push({th:k/12*TAU,p:S(k/12*TAU,.95,R+3)});
      for(const {th,p} of ring){const f=Math.max(.4,Math.abs(Math.cos(th+yaw)));
        add(p.z,()=>{clay(ctx,p.x,p.y+2,7*f,4,'#3f9a4c',.4);const c=['#f07aa8','#fff2e6','#f3c13a'][Math.round(th*2)%3];for(let q=0;q<5;q++){const a=q/5*TAU;clay(ctx,p.x+Math.cos(a)*4*f,p.y-2+Math.sin(a)*4,3.4*f+.4,3.4,c,0,false)}clay(ctx,p.x,p.y-2,2.4*f+.3,2.4,'#f08a24',0,false)});}
    }
    /* Eyes, with the catchlight independently lit from the upper left. */
    const pupilShift=4*sy+Math.max(-2,Math.min(2,(opts.vx||0)/180));
    const expr=opts.expr||'normal', lidColor=colors(color).body, browInk='#431e21';
    if(setup.eyes!=='none'){
      // Never blink in an inventory thumbnail or on the very first frame.
      const phase=(tick+(color.charCodeAt(2)%9)*.14)%3.85;
      const blink=animate&&expr==='normal'&&!air&&!pose&&frame!==5?unit(1-Math.abs(phase-3.53)/.085):0;
      for(const side of [-1,1]){
        const e=S(side*.37,.14), facing=Math.cos(side*.37+yaw);
        if(facing<.18)continue;
        const k=Math.sqrt(facing);
        add(e.z,()=>{
          const large=setup.eyes==='wide', sleepy=setup.eyes==='sleepy';
          if(frame!==5&&expressEye(ctx,expr,e,k,side,large,lidColor,browInk))return;
          const ew=(large?15.2:12.9)*k,eh=large?17:sleepy?9.3:14.9;
          const px=e.x+pupilShift*k;
          ctx.save();
          if(blink){ctx.translate(0,e.y);ctx.scale(1,1-.96*blink);ctx.translate(0,-e.y)}
          dot(ctx,e.x+.8,e.y+1.7,ew*1.09,eh*1.1,'#4913284d');
          clay(ctx,e.x,e.y,ew,eh,'#fff9ef',0,false);
          if(frame===5){
            ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.beginPath();
            for(let q=0;q<=36;q++){
              const t=q/36,a=t*Math.PI*4+(animate?tick*8:0),r=7*(1-t);
              ctx[q?'lineTo':'moveTo'](px+Math.cos(a)*r*k,e.y+Math.sin(a)*r);
            }
            ctx.stroke();
          }else if(setup.eyes==='star'){
            clay(ctx,px,e.y,9.1*k,10,'#452269',0,false);
            star(ctx,px,e.y+1,8.4,'#f38c1d',k);
            star(ctx,px,e.y,8.3,'#ffe040',k);
            glint(ctx,px-4*k,e.y-4,2.4+wave*.65,'#ffffff');
          }else if(setup.eyes==='heart'){
            const hp=animate?1+.09*Math.sin(7*tick):1;
            ctx.save();ctx.translate(px,e.y+1);ctx.scale(k*hp,hp);
            for(const [dy,c] of [[1.4,'#8a0e40'],[0,'#fa255d']]){
              ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,7+dy);
              ctx.bezierCurveTo(-14,-2+dy,-7.5,-12+dy,0,-6+dy);
              ctx.bezierCurveTo(7.5,-12+dy,14,-2+dy,0,7+dy);
              ctx.fill();
            }
            dot(ctx,-3.8,-4.4,2,1.65,'#ffdae0');dot(ctx,3.8,-4.6,1,.9,'#ff93ad');ctx.restore();
          }else{
            const py=e.y+(frame===6?2:Math.max(-2,Math.min(2,(opts.vy||0)/198)));
            const pr=sleepy?4.9:large?9.1:7.3;
            const iris=large?'#138995':'#82422e';
            clay(ctx,px,py,pr*k,pr*1.16,iris,0,false);
            dot(ctx,px,py-.6,pr*.84*k,pr*.98,'#301828');
            dot(ctx,px-pr*.3*k,py-pr*.43,pr*.34*k,pr*.33,'#fff');
            dot(ctx,px+pr*.39*k,py+pr*.23,pr*.155*k,pr*.16,'#ffeecf');
          }
          ctx.restore();
          if(expr==='normal'&&frame!==5&&!sleepy){
            const tension=Math.min(1,(opts.flash||0)+Math.abs(opts.vx||0)/510+wear*.28);
            const by=e.y-eh-3+(air?-1:wave*.55);
            const brow=[[e.x-side*5.7*k,by+3*tension],[e.x,by-1.5],[e.x+side*6*k,by-.5-tension]];
            if(lite)line(ctx,browInk,3.1,brow);else rope(ctx,browInk,3.1,brow);
          }
          if(sleepy&&frame!==5){
            const y=e.y-5+wave*.55;
            const lid=[[e.x-10*k,y-1],[e.x,y+.8],[e.x+10*k,y-1]];
            if(lite)line(ctx,'#652d41',3.1,lid);else rope(ctx,'#652d41',3.1,lid);
          }
          if(frame!==5)expressLid(ctx,expr,e,k,side,large,lidColor,browInk);
        });
      }
    }
    if(acc==='glasses'&&expr!=='havali'){
      const L=S(-.37,.14,R+3),Rr=S(.37,.14,R+3);
      if(L.z>0||Rr.z>0)add(R+5,()=>{
        const fl=Math.max(.12,Math.cos(-.37+yaw)),fr=Math.max(.12,Math.cos(.37+yaw));
        function lens(eye,f,side){
          if(eye.z<=0)return;
          const pts=[];
          for(let q=0;q<=28;q++){
            const a=q/28*TAU;pts.push([eye.x+Math.cos(a)*15*f,eye.y+Math.sin(a)*15.6]);
          }
          dot(ctx,eye.x,eye.y,14*f,14,'#71d9ff29');
          rope(ctx,'#422c60',5,pts);
          if(!lite)line(ctx,'#ffffffab',1.9,[[eye.x-9*f,eye.y-4],[eye.x-5*f,eye.y-9]]);
          if(lite)dot(ctx,eye.x+side*15*f,eye.y-1,2.5*f,2.5,'#ffbf27');
          else clay(ctx,eye.x+side*15*f,eye.y-1,2.5*f,2.5,'#ffbf27');
        }
        if(L.z>0&&Rr.z>0)rope(ctx,'#5e397e',4.5,[[L.x+15*fl,L.y-2],[(L.x+Rr.x)/2,L.y-5],[Rr.x-15*fr,Rr.y-2]]);
        lens(L,fl,-1);lens(Rr,fr,1);
      });
    }
    /* ağız */
    const m=S(0,setup.body==='puffin'||setup.body==='dino'?-.48:-.39),mf=Math.max(.15,Math.cos(yaw));
    if(m.z>2){
      const talking=pose&&opts.bubble&&animate&&((opts.cheerTime??tick)%CHEER_LEN)<1.6;
      add(m.z+2,()=>{
        if(!talking&&frame!==5&&frame!==6&&expressMouth(ctx,expr,m,mf,tick))return;
        const open=talking||frame===6||setup.mouth==='surprise',grin=setup.mouth==='grin';
        if(open||grin){
          const r=(open?6.4:11.4)*mf, h=talking?5+Math.abs(Math.sin((opts.cheerTime??tick)*16))*3:open?7.1:6;
          const y=m.y+.4;
          dot(ctx,m.x,y+.9,r+.6,h+.6,'#ffdaa171');
          dot(ctx,m.x,y,r,h,'#4a1326');
          dot(ctx,m.x,y+h*.48,r*.53,h*.31,'#ff7381');
          if(grin&&!open){
            ctx.fillStyle=cream;
            roundRect(ctx,m.x-8.7*mf,y-4.6,17.4*mf,4.6,Math.min(2.1,6*mf));ctx.fill();
            line(ctx,'#dcbf9e',.8,[[m.x,y-2],[m.x,y]]);
          }
        }else if(setup.mouth==='smile'){
          groove(ctx,3.2,()=>{ctx.beginPath();ctx.moveTo(m.x-8.3*mf,m.y-3.6);ctx.quadraticCurveTo(m.x,m.y+7+wave*.6,m.x+8.3*mf,m.y-3.6)});
          for(const side of [-1,1])dot(ctx,m.x+9*mf*side,m.y-3.6,1.8*mf,1.8,'#442030');
        }
        if((grin||setup.mouth==='smile')&&!open&&cy>.62&&setup.body!=='cat'&&setup.body!=='bee'){
          for(const side of [-1,1]){
            const cheek=S(side*.62,-.27);
            dot(ctx,cheek.x,cheek.y+1,5.5*mf,2.8,'#ff9289c4');
            if(!lite)dot(ctx,cheek.x-1,cheek.y+.4,1.5*mf,.8,'#fff4d3b5');
          }
        }
      });
    }
    /* çiz: arkadakiler → kafa → öndekiler */
    layers.sort((a,b)=>a.z-b.z);
    for(const l of layers)if(l.z<0)l.fn();
    if(!window.SavrulClay?.body(ctx,setup.body,headY,R,opts))clay(ctx,0,headY,R,R+1.6,color,0,true,pattern,relief);
    for(const l of layers)if(l.z>=0)l.fn();
    if(frame===4){
      // In the second jump the feet curl up in front of the body.
      for(const side of [-1,1]){
        const foot=P(side*17,29,16);
        clay(ctx,foot.x,foot.y,11,13,footColor,side*.39,true,pattern);
      }
    }
    ctx.restore();
    if(opts.bubble&&pose&&CHEER_WORDS[opts.cheer]&&cy>.16){
      const age=(opts.cheerTime??tick)%CHEER_LEN;
      if(age<1.9){
        const sc=size/100;
        const c=Math.cos(pose.tilt), s=Math.sin(pose.tilt);
        const bx=x+(pose.dx+(c*m.x-s*(m.y-14))*pose.sx)*sc;
        const by=y+((s*m.x+c*(m.y-14))*pose.sy-lift)*sc;
        bubble(ctx,bx,by,CHEER_WORDS[opts.cheer],sc*(opts.bubbleScale??.8),age,opts.maxX,sc*43,x+sc*24);
      }
    }
    const height = .14 + (headHeight(setup)-.14)*ry;
    const top = y - size*(lift/100 + (pose?.sy ?? gait?.sy ?? 1)*height);
    if (opts.orbit) drawOrbit(ctx,setup,x+(pose?.dx || 0)*size/100,top,size,tick);
    return top;
  }

  /* ---------- silahlar ---------- */
  // Coordinates are relative to each toy's silhouette. Apply the skin first,
  // so the additions retain their colour even with animated rainbow skins.
  const ANCHOR = {
    pistol: { perk:[.27,.14], damage:[.47,.42] },
    smg:    { perk:[.63,.25], damage:[.33,.58], duration:[.58,.77] },
    shot:   { perk:[.24,.19], damage:[.65,.47], duration:[.39,.68] },
    rocket: { perk:[.22,.14], damage:[.61,.41], duration:[.37,.74] },
    glove:  { perk:[.17,.16], damage:[.75,.53], duration:[.36,.73] },
    gum:    { perk:[.43,.1], damage:[.29,.54], duration:[.56,.8] },
    swirl:  { perk:[.785,.28], damage:[.36,.62], duration:[.64,.77] },
    band:   { perk:[.31,.07], damage:[.12,.50], duration:[.36,.79] },
    rose:   { perk:[.53,.25], damage:[.14,.51], duration:[.46,.8] },
    octo:   { perk:[.2,.1], damage:[.7,.42], duration:[.28,.8] }
  };
  function decorate(ctx,name,x,y,w,h,up) {
    const a=ANCHOR[name];
    if(!a)return;
    for(const key of ['perk','damage','duration']){
      const level=up[key];
      if(!level||!a[key])continue;
      const [u,v]=a[key], px=x+u*w, py=y+v*h;
      // Soft rolled mounts sit under the charm. A second and third layer
      // grow with the level, leaving the face and hand positions clear.
      const width=(key==='perk' ? .278 : .195)*(name==='rose'?h*1.26:w)*(.91+.067*level);
      const dir=key==='duration'?-1:1;
      if(key!=='damage'){
        const rail=key==='perk'?'#70307e':'#127c78';
        for(let i=0;i<level;i++)
          clay(ctx,px,py+dir*width*(.22+i*.063),width*(.42-i*.03),width*.115,i===1?'#ffc333':rail,0,false);
      }else if(level>1){
        clay(ctx,px,py,width*.54,width*.54,level===3?'#ffbd24':'#fff0c8',0,false);
      }
      part(ctx,key,px,py,width,level,name);
    }
  }

  // Preserve sculpted shading, highlights and neutral details (e.g. the
  // fish's eye). Primary, warm and cool pieces use different clays.
  const claySkins={
    mint:  [[34,145,145],[255,216,110],[45,224,175]],
    berry: [[240,73,137],[255,181,194],[112,51,170]],
    gold:  [[255,172,19],[255,227,103],[150,66,27]],
    ice:   [[89,194,251],[198,251,255],[73,105,224]],
    lava:  [[232,51,32],[255,161,16],[79,41,88]]
  };
  const finishes=new Map();
  // Cached recolouring. Width is limited because the source models are far larger than any weapon on screen.
  function recolour(image,key,width,edit) {
    key=image.src+'|'+key;
    const done=finishes.get(key);
    if(done){finishes.delete(key);finishes.set(key,done);return done}
    const c=document.createElement('canvas');
    c.width=Math.min(image.naturalWidth,width);
    c.height=Math.round(c.width*image.naturalHeight/image.naturalWidth);
    const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(image,0,0,c.width,c.height);
    // Browsers can forbid sampling locally bundled images on file://.
    let pixels;
    try { pixels=g.getImageData(0,0,c.width,c.height); }
    catch { finishes.set(key,image);return image; }
    edit(pixels.data);
    g.putImageData(pixels,0,0);
    if(finishes.size>=40)finishes.delete(finishes.keys().next().value);
    finishes.set(key,c);
    return c;
  }
  // Safari has no canvas filters, so the CSS filter steps of a skin are worked out here, pixel by pixel.
  function filterSteps(css) {
    return [...css.matchAll(/([a-z-]+)\((-?[\d.]+)(?:deg)?\)/g)].map(([,name,value])=>{
      const n=+value, c=Math.cos(n*Math.PI/180), s=Math.sin(n*Math.PI/180), k=1-n;
      if(name==='brightness')return [n,0,0,0,n,0,0,0,n,0];
      if(name==='contrast')return [n,0,0,0,n,0,0,0,n,127.5*k];
      if(name==='sepia')return [.393,.769,.189,.349,.686,.168,.272,.534,.131,0];
      if(name==='grayscale')return [.2126,.7152,.0722,.2126,.7152,.0722,.2126,.7152,.0722,0];
      if(name==='saturate')return [.213+.787*n,.715*k,.072*k,.213*k,.715+.285*n,.072*k,.213*k,.715*k,.072+.928*n,0];
      return [.213+c*.787-s*.213,.715-c*.715-s*.715,.072-c*.072+s*.928,
        .213-c*.213+s*.143,.715+c*.285+s*.14,.072-c*.072-s*.283,
        .213-c*.213-s*.787,.715-c*.715+s*.715,.072+c*.928+s*.072,0];
    });
  }
  function filtered(image,css,width=400) {
    if(!image.naturalWidth)return image;
    return recolour(image,css+width,width,d=>{
      const steps=filterSteps(css), top=v=>v<0?0:v>255?255:v;
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        let r=d[i],v=d[i+1],b=d[i+2];
        for(const m of steps){
          const x=top(m[0]*r+m[1]*v+m[2]*b+m[9]), y=top(m[3]*r+m[4]*v+m[5]*b+m[9]);
          b=top(m[6]*r+m[7]*v+m[8]*b+m[9]);r=x;v=y;
        }
        d[i]=r;d[i+1]=v;d[i+2]=b;
      }
    });
  }
  // Rainbow clay: twelve stored hues, blended into each other so the colour still flows.
  const HUES=12, blends=new Map();
  function rainbow(image,time,width) {
    const at=(time*90/360%1+1)%1*HUES, step=Math.floor(at), hue=k=>filtered(image,'hue-rotate('+k%HUES*360/HUES+'deg) saturate(1.3)',width);
    const a=hue(step), b=hue(step+1);
    if(a===image||b===image)return a;
    let c=blends.get(width);
    if(!c)blends.set(width,c=document.createElement('canvas'));
    if(c.width!==a.width||c.height!==a.height){c.width=a.width;c.height=a.height}
    const g=c.getContext('2d');
    g.globalCompositeOperation='copy';g.globalAlpha=1;g.drawImage(a,0,0);
    g.globalCompositeOperation='source-atop';g.globalAlpha=at-step;g.drawImage(b,0,0);
    return c;
  }
  function finish(image,skin) {
    const palette=claySkins[skin];
    if(skin==='rainbow'||!image.naturalWidth)return image;
    if(!Array.isArray(palette)){
      const css=shop.filters[skin];
      return css?filtered(image,css):image;
    }
    const weight=diff=>Math.min(1,Math.max(0,diff/76));
    return recolour(image,skin,400,d=>{
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const r=d[i],v=d[i+1],b=d[i+2],max=Math.max(r,v,b),min=Math.min(r,v,b);
        const mix=Math.min(1,Math.max(0,(max-min-28)/60));
        if(!mix)continue;
        // Blend around colour boundaries so even a tiny indentation in
        // turquoise clay cannot switch the entire pixel to the warm palette.
        const warm=weight(Math.min(r,v)-b-7);
        const cool=weight(b-r+28)*(1-warm);
        const shade=.07+max/255,glint=Math.max(0,min-62)*.57;
        for(let j=0;j<3;j++){
          const value=palette[0][j]*(1-warm-cool)+palette[1][j]*warm+palette[2][j]*cool;
          d[i+j]+=(value*shade+glint-d[i+j])*mix;
        }
      }
    });
  }
  function mold(g,im,x,y,w,h,skin,extra){
    im=window.SavrulClay?.select(im,extra)||im;
    let art=finish(im,skin);
    if(skin==='rainbow'){
      const m=g.getTransform(), width=w*Math.hypot(m.a,m.b)<=200?200:400;
      art=reducedMotion.matches?filtered(im,'hue-rotate(40deg) saturate(1.3)',width):rainbow(im,extra?.time??performance.now()/1000,width);
    }
    if(window.SavrulClay)window.SavrulClay.drawModel(g,art,x,y,w,h,extra);else g.drawImage(art,x,y,w,h);
  }
  function toyIcon(im,skin,label=''){
    const cv=document.createElement('canvas');
    if(label){cv.setAttribute('role','img');cv.setAttribute('aria-label',label)}
    else cv.setAttribute('aria-hidden','true');
    const paint=()=>{
      cv.width=208;cv.height=Math.round(cv.width*im.naturalHeight/im.naturalWidth);
      mold(cv.getContext('2d'),im,0,0,cv.width,cv.height,skin,{time:.45});
    };
    if(im.naturalWidth)paint();else im.addEventListener('load',paint,{once:true});
    return cv;
  }
  // Painted once at full strength; the pulse only changes its opacity.
  let halo=null;
  function goldHalo(){
    if(halo)return halo;
    halo=document.createElement('canvas');halo.width=halo.height=128;
    const g=halo.getContext('2d'),light=g.createRadialGradient(64,64,1,64,64,64);
    light.addColorStop(0,'rgba(255,224,122,1)');light.addColorStop(1,'rgba(255,224,122,0)');
    g.fillStyle=light;g.fillRect(0,0,128,128);
    return halo;
  }
  function drawWeapon(ctx, image, x, y, w, h, skin, extra) {
    ctx.save();
    if(extra&&extra.damage>=3&&!extra.still&&!reducedMotion.matches){
      const t=extra.time||0,r=w*.7,half=Math.min(r,h*.8),cut=64*half/r,old=ctx.globalAlpha;
      ctx.globalAlpha=old*(.35+.15*Math.sin(t*5));
      ctx.drawImage(goldHalo(),0,64-cut,128,cut*2,x+w/2-r,y+h/2-half,r*2,half*2);
      ctx.globalAlpha=old;
    }
    mold(ctx,image,x,y,w,h,skin,extra);
    if(window.SavrulClay?.model(extra))window.SavrulClay.motion(ctx,x,y,w,h,extra);else if(extra)decorate(ctx,extra.name,x,y,w,h,extra);
    ctx.restore();
  }
  /* Kalınlığı olan, istenen açıda döndürülebilen silah. */
  const flat=document.createElement('canvas'), dark=document.createElement('canvas');
  let lastModel;
  function drawWeapon3D(ctx, image, cx, cy, w, h, skin, extra, yaw = 0, pitch = 0) {
    // Keep a single hi-DPI model. Rotation and idle bobbing reuse both faces.
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const pad=Math.round(w*.23), W=Math.ceil(w+pad*2), H=Math.ceil(h+pad*2);
    image=window.SavrulClay?.select(image,extra)||image;
    const key=[image.src,w,h,skin,extra?.name,extra?.perk,extra?.damage,extra?.duration,
      studio.naturalWidth,pieces.naturalWidth,gardenSheet.naturalWidth,dpr].join('|');
    if(key!==lastModel||(skin==='rainbow'&&!reducedMotion.matches)){
      for(const c of [flat,dark]){
        if(c.width!==Math.ceil(W*dpr)||c.height!==Math.ceil(H*dpr)){
          c.width=Math.ceil(W*dpr);c.height=Math.ceil(H*dpr);
        }
      }
      const f=flat.getContext('2d'), d=dark.getContext('2d');
      f.setTransform(dpr,0,0,dpr,0,0);f.clearRect(0,0,W+1,H+1);
      mold(f,image,pad,pad,w,h,skin,extra);
      if(extra&&!window.SavrulClay?.model(extra))decorate(f,extra.name,pad,pad,w,h,extra);
      d.globalCompositeOperation='copy';d.drawImage(flat,0,0);
      d.globalCompositeOperation='source-atop';d.fillStyle='rgba(28,4,16,.38)';d.fillRect(0,0,dark.width,dark.height);
      lastModel=key;
    }
    const c=Math.cos(yaw), s=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    const sx=Math.sign(c||1)*Math.max(.07,Math.abs(c)), depth=w*.12, layers=Math.max(1,Math.ceil(Math.hypot(s,sp)*depth/1.5));
    if(extra&&extra.damage>=3&&!reducedMotion.matches){
      const t=extra.time||0,g=ctx.createRadialGradient(cx,cy,1,cx,cy,w*.75);
      g.addColorStop(0,'rgba(255,224,122,'+(.4+.15*Math.sin(t*5))+')');g.addColorStop(1,'rgba(255,224,122,0)');
      ctx.fillStyle=g;ctx.fillRect(cx-w,cy-h,w*2,h*2);
    }
    for(let k=layers;k>=0;k--){
      const q=k/layers, ox=-s*depth*q, oy=sp*depth*q;
      ctx.save();ctx.translate(cx+ox,cy+oy);ctx.scale(sx,Math.max(.2,cp));
      ctx.drawImage(k?dark:flat,-W/2,-H/2,W,H);
      ctx.restore();
    }
    if(window.SavrulClay?.model(extra)){
      ctx.save();ctx.translate(cx,cy);ctx.scale(sx,Math.max(.2,cp));
      window.SavrulClay.motion(ctx,-w/2,-h/2,w,h,extra);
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
    g.font='800 '+Math.round(r*.74)+'px "Baloo 2",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#ffe9a3';g.fillText('HC',S/2-r*.04,S/2+r*.04,r*1.3);g.fillStyle='#a8670f';g.fillText('HC',S/2,S/2+r*.1,r*1.3);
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
  return { paint, finish, part, drawOrbit, orbitLayout, orbitIcon, hasOrbit, orbitHeight, headHeight, garden, motifs, toyIcon, ready, drawWeapon, drawWeapon3D, drawCoin3D, bubble, clay, rope, groove, claySprite, PATTERNS, stride, cheerPose, CHEER_WORDS, CHEER_LEN, ANCHOR, EXPRESSIONS };
})();

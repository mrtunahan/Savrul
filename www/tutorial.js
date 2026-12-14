'use strict';

/* The preview, touch hints and keyboard hints describe the same seven game steps.
   A preview never changes a player's tutorial progress. */
const SavrulTutorial = (() => {
  const steps = [
    {name:'Yürü', icon:'stick', distance:260, touch:'Kolu sürükleyerek yürü.', keys:'A veya D ile yürü.'},
    {name:'Zıpla', icon:'jump', touch:'Sarı oka dokun ve zıpla.', keys:'W ile zıpla.'},
    {name:'Çift zıpla', icon:'double', touch:'Zıpla ve havada sarı oka tekrar dokun.', keys:'Zıpla ve havada W’ye tekrar bas.'},
    {name:'Kalkan aç', icon:'shield', touch:'Kolu bırakıp mavi tuşla kalkan aç.', keys:'Yönü bırakıp E ile kalkan aç.'},
    {name:'Atıl', icon:'dash', touch:'Yön verirken mavi tuşla atıl.', keys:'A veya D basılıyken E ile atıl.'},
    {name:'Ateş et', icon:'fire', shots:3, touch:'Kırmızı tuşla 3 kez ateş et.', keys:'Boşluk tuşuyla 3 kez ateş et.'},
    {name:'Kuklayı düşür', icon:'target', touch:'Mavi’yi platformdan düşür.', keys:'Mavi’yi platformdan düşür.'}
  ];
  const $ = id => document.getElementById(id);
  const board = $('tutorial'), list = $('lessonList'), hud = $('tutorialHud');
  const canvas = $('lessonDemo'), ctx = canvas.getContext('2d');
  const art = window.SavrulWorkshopArt;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const images = {jump:'btn_jump', double:'btn_jump', fire:'btn_fire', dash:'ev/boot', target:'ev/target'};
  let keyboard = matchMedia('(pointer:fine)').matches;
  let selected = 0, completed = false, paintPlayer, started = 0, lastDraw = -1;
  let lastStep = -1, lastHint = '', lastPercent = -1;

  function icon(name) {
    const el = document.createElement('i');
    el.className = 'lesson-icon lesson-' + name;
    el.setAttribute('aria-hidden', 'true');
    if (name === 'stick') el.classList.add('clay-icon','stick');
    if (images[name]) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = 'assets/' + images[name] + '.webp';
      el.append(img);
      if (name === 'double') el.append(img.cloneNode());
    }
    return el;
  }
  const hint = step => keyboard ? step.keys : step.touch;
  function caption() {
    const step = steps[selected];
    $('lessonName').textContent = step ? step.name : 'Eğitim tamamlandı!';
    $('lessonHint').textContent = step ? hint(step) : 'Yedi adımı da geçtin. Maça hazırsın!';
  }
  function select(i) {
    selected = i;
    started = performance.now();
    lastDraw = -1;
    [...list.children].forEach((b, index) => b.setAttribute('aria-pressed', String(i === index)));
    caption();
  }
  steps.forEach((step, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(icon(step.icon), step.name);
    b.setAttribute('aria-controls', 'lessonDemo lessonName lessonHint');
    b.onclick = () => select(i);
    list.append(b);
    $('tutTrack').append(document.createElement('i'));
  });
  function inputMode(useKeys) {
    if (keyboard === useKeys) return;
    keyboard = useKeys;
    if (!board.hidden) caption();
  }
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') inputMode(false); });
  addEventListener('keydown', e => { if (e.code.startsWith('Key') || e.code === 'Space') inputMode(true); });

  function open(finish, paint) {
    paintPlayer = paint;
    completed = finish;
    board.classList.toggle('lesson-won', finish);
    $('lessonTitle').textContent = finish ? 'Başardın!' : 'Eğitim alanı';
    $('lessonCount').textContent = finish ? steps.length + '/' + steps.length : steps.length + ' adım';
    $('lessonBack').textContent = finish ? 'Menü' : 'Geri';
    $('lessonRetry').hidden = !finish;
    $('lessonStart').textContent = finish ? 'Hızlı maç' : 'Eğitime başla';
    select(finish ? -1 : 0);
  }

  // Only update the small DOM overlay when the displayed step or meter changes.
  function toggleHud(visible) {
    hud.hidden = !visible;
    $('pz').classList.toggle('tut-pause', visible);
    lastStep = -1;
  }
  function updateHud(tut, actor) {
    const i = tut.step, step = steps[i];
    if (lastStep !== i) {
      lastStep = i;
      lastPercent = -1;
      $('tutAction').replaceChildren(icon(step ? step.icon : 'target'));
      $('tutCount').textContent = Math.min(i + 1, steps.length) + '/' + steps.length;
      [...$('tutTrack').children].forEach((dot, n) => {
        dot.className = n < i ? 'done' : n === i ? 'current' : '';
      });
    }
    let text = step ? hint(step) : 'Harika!';
    if ((i === 3 || i === 4) && actor.recovery > 0) {
      text = 'Hamle doluyor · ' + Math.ceil(actor.recovery) + ' sn';
    }
    if (i === 5) text += ' (' + tut.shots + '/' + step.shots + ')';
    if (lastHint !== text) {
      $('tutHint').textContent = text;
      lastHint = text;
    }
    const percent = i === 0 ? Math.floor(tut.moved / steps[0].distance * 100) : i === 5 ? Math.round(tut.shots / step.shots * 100) : 0;
    if (percent !== lastPercent) {
      $('tutTrack').style.setProperty('--filled', percent + '%');
      lastPercent = percent;
    }
  }

  // Small, independent diorama. Its canvas is never part of the live physics world.
  const floor = SavrulTerrain.prepare({x:-10, y:0, w:620}, 'bg_sunset', 0);
  const dummy = {body:'blue', eyes:'round', mouth:'surprise', accessory:'none'};
  const arc = t => t < 0 || t > 1 ? 0 : 4*t*(1-t);
  function draw(t, assets, saver) {
    if (board.hidden || (lastDraw >= 0 && (reduced.matches || t-lastDraw < (saver ? 64 : 32)))) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    lastDraw = t;
    const scale = Math.min(2, devicePixelRatio || 1);
    const pw = Math.round(w*scale), ph = Math.round(h*scale);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const H = 600*h/w, y = H*.83;
    ctx.setTransform(pw/600,0,0,ph/H,0,0);
    ctx.clearRect(0,0,600,H);
    const mode = steps[selected]?.icon;
    const time = reduced.matches ? 0 : (t-started)/1000;
    const u = reduced.matches ? .46 : (time/2.4)%1;
    const size = Math.min(184, H*(mode==='jump' || mode==='double' ? .41 : .55));
    const walk = mode === 'stick', push = mode === 'target', fire = mode === 'fire' || push;
    let x = fire ? 135 : 300, lift = 0, face = 1, frame = 0;
    if (walk) {
      x = 300 + Math.sin(u*Math.PI*2)*158;
      face = Math.cos(u*Math.PI*2) < 0 && !reduced.matches ? -1 : 1;
      frame = Math.sin(time*17) > 0 ? 1 : 2;
    } else if (mode === 'jump') {
      lift = H*.29*arc((u-.13)/.68);
    } else if (mode === 'double') {
      const v = (u-.08)/.82;
      lift = H*(v < .4 ? .2*arc(v/.8) : Math.max(0,.2 + .56*(v-.4) - 1.49*(v-.4)**2));
      if (v > .4 && v < .8) {
        ctx.globalAlpha = 1-(v-.4)/.4;
        for (let n=-1;n<=1;n++) art.clay(ctx,x+n*size*.27,y-H*.17+Math.abs(n)*5,23,13,'#fff9ee');
        ctx.globalAlpha = 1;
      }
    } else if (mode === 'dash') {
      const sprint = Math.max(0,Math.min(1,(u-.3)/.19));
      x = 165 + sprint*260;
      if (sprint > 0 && u < .68) {
        ctx.globalAlpha = Math.min(1,(.68-u)*5);
        for (let n=0;n<3;n++) art.clay(ctx,x-size*.75,y-size*(.26+.2*n),n===1?82:57,6,'#ffe856');
        ctx.globalAlpha=1;
      }
    }
    if (lift) frame = mode === 'double' && u>.4 ? 4 : 3;
    const celebrate = completed && !mode && !reduced.matches;
    if (celebrate) lift = H*.11*arc((u*2%1)/.62);
    ctx.save();
    ctx.translate(0,y);
    if (push) { ctx.beginPath();ctx.rect(0,0,488,H);ctx.clip(); }
    SavrulTerrain.draw(ctx,floor,assets.terrain_wood);
    ctx.restore();
    if (walk) {
      for (const dir of [-1,1]) {
        ctx.save();
        ctx.translate(300+dir*248,y-size*.49);
        ctx.scale(dir,1);
        for (const sign of [-1,1]) art.clay(ctx,0,sign*11,23,8,'#ffdb35',-sign*.76);
        ctx.restore();
      }
    }
    function blob(bx,by,s,orientation,pose,isDummy = false) {
      ctx.save();
      ctx.fillStyle='#4d240c4a';
      ctx.beginPath();ctx.ellipse(bx,y,s*.4,s*.06,0,0,7);ctx.fill();
      ctx.translate(bx,by);
      ctx.scale(orientation,1);
      if (isDummy) art.paint(ctx,dummy,0,0,s,{time,frame:pose,yaw:.5});
      else paintPlayer(ctx,s,pose,time,celebrate ? 'yay' : null);
      ctx.restore();
    }
    blob(x,y-lift,size,face,frame);
    if (mode === 'shield') {
      const r = size*.635;
      ctx.save();ctx.translate(x,y-size*.49);
      const gradient = ctx.createRadialGradient(0,0,.38*r,0,0,r);
      gradient.addColorStop(0,'#78ddff14');gradient.addColorStop(1,'#1fc5ffc2');
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
      ctx.fillStyle=gradient;ctx.fill();ctx.lineWidth=6;ctx.strokeStyle='#edffff';ctx.stroke();
      ctx.lineCap='round';ctx.lineWidth=11;
      ctx.beginPath();ctx.arc(0,0,r-17,3.68,4.2);ctx.stroke();
      ctx.restore();
    }
    if (fire) {
      const shot = push ? u*2 : (u*3)%1;
      if (assets.w_pistol.naturalWidth) {
        const toy = assets.w_pistol;
        const width = size*.66, height = width*toy.naturalHeight/toy.naturalWidth;
        ctx.drawImage(toy,x+size*.27,y-size*.48-height/2,width,height);
      }
      if (shot < 1) {
        const from = x+size*.92;
        art.clay(ctx,from+shot*((push?405:625)-from),y-size*.55,12,12,'#ffdf38');
      }
      if (push) {
        const fly = Math.max(0,shot-1);
        blob(418+fly*240,y-H*(.5*fly-1.35*fly*fly),size*.91,-1,fly?6:0,true);
      }
    }
  }
  addEventListener('resize',()=>{lastDraw=-1});
  return {steps, open, draw, toggleHud, updateHud};
})();

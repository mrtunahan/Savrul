// Ekrandaki nesnelerin ve efektlerin tamamını oyunun kendi işlevleri üretir.
window.storeTake = async (n) => {
  if (n === 8) return 'menu';
  if (n === 7) {
    SavrulLeague.open();
    return 'league';
  }
  if (n === 6) {
    openAtelierTab('weapons');
    for (const item of ['rocket', 'grade:3', 'compare']) {
      const b = document.querySelector('#atelier [data-choice="' + item + '"]');
      if (!b) throw Error('Silah seçilemedi ' + item);
      b.click();
      await new Promise((done) => setTimeout(done, 200));
    }
    return $('upCompare').innerText;
  }
  window.storeStill = true;
  let seed = n * 7117;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const online = n === 4,
    mi = [null, 4, 5, 14, 6, 1][n];
  const players = {
    1: [
      ['red', 'crown', 'rocket', 415, 0, 24, 1, 15],
      ['blue', 'scarf', 'gum', 746, 0, 81, -1, 3],
      ['green', 'glasses', 'rose', 362, 1, 32, 1, 6],
      ['purple', 'wizard', 'swirl', 948, 2, 47, -1, 13],
    ],
    2: [
      ['red', 'crown', 'rocket', 92, 0, 74, 1],
      ['blue', 'glasses', 'rose', 787, 2, 26, -1, 47],
      ['green', 'scarf', 'gum', 401, 1, 34, 1, 26],
    ],
    3: [
      ['red', 'wizard', 'band', 548, 2, 35, 1],
      ['blue', 'scarf', 'rocket', 408, 0, 64, 1],
      ['green', 'crown', 'gum', 748, 3, 27, -1, 0],
    ],
    4: [
      ['red', 'crown', 'rocket', 518, 0, 25, 1, 26],
      ['blue', 'scarf', 'swirl', 772, 0, 38, -1, 27],
      ['dino', 'none', 'gum', 343, 1, 12, 1, 4],
      ['purple', 'wizard', 'rose', 948, 2, 62, -1, 7],
    ],
    5: [
      ['red', 'crown', 'rose', 586, 2, 24, 1],
      ['blue', 'scarf', 'swirl', 921, 1, 37, -1, 65],
      ['green', 'glasses', 'rocket', 405, 3, 22, 1],
      ['purple', 'wizard', 'gum', 859, 4, 42, -1, 8],
    ],
  }[n];
  const look = ([body, accessory]) => ({ ...workshop.standard, body, accessory, mouth: 'smile' });
  Object.assign(cfg, {
    mode: 'ai',
    bots: players.length - 1,
    diff: 1,
    map: mi,
    rule: n === 5 ? 'hill' : 'ffa',
    ev: n === 1 ? 0 : 1,
    lives: 3,
    btn: 0,
    lay: { stick: [0.094, 0.835], move: [0.877, 0.69], jump: [0.868, 0.879], fire: [0.939, 0.81] },
  });
  ON = null;
  if (online) {
    const pl = sanPl(
      players.map((row, i) => ({
        id: 'player' + i,
        nm: ['Lara', 'Mateo', 'Yuki', 'Amira'][i],
        wp: row[2],
        ch: { a: look(row) },
      })),
    );
    ON = {
      role: 'host',
      st: 'game',
      pl,
      me: 0,
      net: { id: pl[0].id },
      cs: new Map(),
      po: true,
      hz: true,
      ping: 36,
    };
    beginOnline(pl, mi, 3, 0);
  } else startGame('custom');
  state = 'play';
  irisT = 0;
  boostNote = null;
  game.clock = [0, 0.38, 20.9, 10.53, 10.25, 28.2][n];
  T = game.clock + 3;
  players.forEach((row, i) => {
    const [body, acc, weapon, x, k, dmg, face, rise = 0] = row,
      pl = plats[k],
      p = P[i];
    if (!online) {
      p.appearance = look(row);
      p.hat = -1;
      PC[i] = workshop.pickColor(body);
    }
    equip(p, weapon);
    Object.assign(p, {
      x,
      y: terrain.height(pl, x) - rise,
      face,
      dmg,
      vy: rise ? -220 : 0,
      ground: rise ? null : pl,
      lastSurface: pl,
      score: [16, 10, 6, 12][i],
      ex: 'kizgin',
      exT: 1.2,
    });
  });
  await clayFX.warm(P);
  const fire = (i, advance = 0) => {
    const p = P[i];
    shoot(p);
    const b = bullets.at(-1);
    if (b && advance) {
      const d = SavrulToys.step(b, advance);
      b.x += d.dx;
      b.y += d.dy;
    }
  };
  const advance = (p, frames) => {
    for (let k = 0; k < frames; k++) {
      T += 1 / 60;
      game.clock += 1 / 60;
      p.vy += G / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      p.stun = Math.max(0, p.stun - 1 / 60);
      p.sq *= 0.86;
      fxTick(1 / 60);
    }
  };
  if (n === 1) {
    const q = P[1];
    explode(q.x - 28, q.y - 32, 0, 1, 140);
    advance(q, 8);
    if (!q.stun || q.vx < 600) throw Error('Savrulma yok');
    fire(2, 0.12);
    fire(3, 0.067);
  }
  if (n === 2) {
    cfg.lay.stick = [0.17, 0.864];
    cfg.lay.move = [0.804, 0.796];
    cfg.lay.jump = [0.879, 0.888];
    cfg.lay.fire = [0.955, 0.897];
    const p = P[0],
      from = portalPairs()[0][1];
    Object.assign(p, { x: from.x, y: from.y - 17, ground: null, vy: 370 });
    portalTick(1 / 60);
    advance(p, 9);
    if (!p.ports) throw Error('Portal geçişi yok');
    fire(1, 0.125);
    fire(2, 0.121);
  }
  if (n === 3) {
    const p = P[1];
    trapTick();
    advance(p, 11);
    if (!p.lifts) throw Error('Kaynak etkin değil');
    crates.push({
      w: LOOT.BY_MAP[map.bg],
      x: 790,
      y: terrain.height(plats[5], 790),
      ground: plats[5],
      t: 1.2,
    });
    fire(0, 0.101);
    fire(2, 0.078);
  }
  if (n === 4) {
    fire(0, 0.095);
    fire(2, 0.155);
    fire(3, 0.146);
    P[1].guard = 0.25;
  }
  if (n === 5) {
    hill = { pl: plats[2], off: 146, t: 8.3, own: 0, cont: false };
    fire(2, 0.068);
    fire(3, 0.107);
    fire(0, 0.098);
    fire(1, 0.105);
  }
  shake = flashA = 0;
  // Retina çözünürlükte, dokunmatik kontroller ve oyun kamerasıyla çiz.
  const [x, y, z] = [
    null,
    [640, 373, 1.65],
    [640, 399, 1.205],
    [618, 379, 1.65],
    [640, 333, 1.52],
    [640, 321, 1.65],
  ][n];
  Object.assign(cam, { x, y, z });
  applyCam();
  dpr = devicePixelRatio;
  cv.width = cw * dpr;
  cv.height = ch * dpr;
  draw();
  return [map.n, P.map((p) => [Math.round(p.x), Math.round(p.y)])];
};

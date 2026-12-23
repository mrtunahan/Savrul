// Sadece oyun alanının DIŞINDAKİ mağaza düzeni. Oyun PNG'si en son, tek parça yerleştirilir.
window.poster = async (n, title, sub, lang, W, H) => {
  const cx = W / 2,
    pad = W === 2752,
    ar = lang === 'ar';
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { alpha: false });
  c.imageSmoothingQuality = 'high';
  c.textAlign = 'center';
  c.lineJoin = 'round';
  const style = [
    null,
    ['#8ff4fa', '#1ac5ed', '#0677cb', 0, 1],
    ['#ffdda2', '#ff9065', '#b33f8a', 2, 0],
    ['#baffdf', '#33cfc6', '#0688ae', 3, 1],
    ['#ffd2ed', '#e588ca', '#7844ba', 4, 2],
    ['#dcf599', '#72d6ab', '#0784aa', 1, 0],
    ['#cbdaff', '#9381fc', '#603ab7', 0, 2],
    ['#fff6ab', '#ffbb36', '#e36820', 3, 0],
    ['#ffdfa3', '#73d8fa', '#107bcc', 0, 4],
  ][n];
  const [center, mid, edge, left, right] = style;
  if (ar && ![...document.fonts].some((f) => f.family.includes('Baloo Bhaijaan 2'))) {
    const face = new FontFace('Baloo Bhaijaan 2', 'url(/fonts/baloobhaijaan2-arabic.woff2)', {
      weight: '400 800',
    });
    document.fonts.add(await face.load());
  }
  canvas.lang = lang;
  canvas.dir = c.direction = ar ? 'rtl' : 'ltr';
  const font = (size) => '800 ' + size + 'px ' + (ar ? '"Baloo Bhaijaan 2", ' : '') + '"Baloo 2"';
  const get = async (file) => {
    const i = new Image();
    i.src = file.startsWith('/') ? file : '/assets/' + file + '.webp';
    await i.decode();
    return i;
  };
  const [game, a, b, texture, stars, fonts] = await Promise.all([
    get('/' + n + '.png'),
    get('sc/rival-' + left),
    get('sc/rival-' + right),
    get('sc/clayl'),
    get('ev/star'),
    document.fonts.load(font(148), title + sub),
  ]);
  if (!fonts.length || game.width !== W || game.height !== H) throw Error('Yazı tipi veya kare ölçüsü');
  if (ar && !fonts.some((f) => f.family.includes('Baloo Bhaijaan 2') && f.status === 'loaded'))
    throw Error('Arapça yazı tipi ' + fonts.map((f) => f.family + f.status));
  const grad = (g, colors) => {
    colors.forEach((t, i) => g.addColorStop(i / (colors.length - 1), t));
    return g;
  };
  const vertical = (y, h, ...colors) => grad(c.createLinearGradient(0, y, 0, y + h), colors);
  function shape(fill) {
    c.fillStyle = fill;
    c.fill();
  }
  function rect(x, y, w, h, r, fill) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    shape(fill);
  }
  function shadow(color, blur, dy, fn) {
    c.save();
    c.shadowColor = color;
    c.shadowBlur = blur;
    c.shadowOffsetY = dy;
    fn();
    c.restore();
  }
  function sticker(pic, x, y, w, tilt, flip = false, opacity = 1) {
    const h = (w * pic.height) / pic.width;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    if (flip) c.scale(-1, 1);
    c.globalAlpha = opacity;
    c.drawImage(pic, -w / 2, -h / 2, w, h);
    c.restore();
  }
  function grain(opacity) {
    c.save();
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = opacity;
    c.fillStyle = c.createPattern(texture, 'repeat');
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  // Fondaki ışıklar ve kahramanlar.
  c.fillStyle = grad(c.createRadialGradient(cx, H * 0.71, 40, cx, H * 0.63, pad ? 1840 : 1660), [
    center,
    mid,
    edge,
  ]);
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(cx, H * 0.65);
  for (let k = 0; k < 32; k++) {
    c.rotate(Math.PI / 16);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(2000, -75);
    c.lineTo(2000, 80);
    c.closePath();
    shape('rgba(255,255,227,.075)');
  }
  c.restore();
  grain(0.38);

  // Tam çıktı çözünürlüğünde hamur bulutlar. Dış sınır opak, tek ve temiz bir eğri.
  function cloud(x, y, w, angle, flip) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(((flip ? -1 : 1) * w) / 460, w / 460);
    const edge = new Path2D(
      'M -171 62 C -240 47 -228 -49 -161 -48 C -145 -98 -99 -103 -69 -83 C -18 -160 99 -123 99 -54 C 140 -77 177 -45 176 -18 C 247 -10 230 72 162 65 Q 116 83 80 68 Q 27 95 -23 72 Q -69 94 -110 66 Q -145 75 -171 62 Z',
    );
    shadow('#361e4854', 16, 14, () => {
      c.fillStyle = vertical(-121, 203, '#fffefd', '#fff6df', '#ebc3aa');
      c.fill(edge);
    });
    c.clip(edge);
    for (const [px, py, r] of [
      [-110, -39, 61],
      [126, -13, 55],
      [176, 25, 45],
      [-168, 12, 55],
      [15, -28, 100],
      [-65, 12, 77],
      [77, 22, 61],
      [-4, 37, 57],
    ]) {
      const g = c.createRadialGradient(px + (flip ? 1 : -1) * r * 0.23, py - r * 0.53, r * 0.06, px, py, r);
      c.fillStyle = grad(g, ['#fffef8', '#fff8e9', '#fbe9d6', '#edd0ba00']);
      c.fillRect(px - r, py - r, r * 2, r * 2);
    }
    c.globalAlpha = 0.44;
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = c.createPattern(texture, 'repeat');
    c.fillRect(-250, -150, 500, 250);
    c.globalAlpha = 0.67;
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = vertical(-122, 205, '#ffffff', '#fff7ec', '#e1af94');
    c.lineWidth = 7;
    c.stroke(edge);
    c.restore();
  }
  cloud(55, 159, 409, -0.12, false);
  cloud(W - 60, 159, 401, 0.12, true);
  cloud(14, H - 42, 483, 0.06, true);
  cloud(W - 28, H - 41, 466, -0.1, false);
  function sprinkle(x, y, len, angle, colors) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const h = len * 0.38;
    shadow('#38114e4a', 8, 7, () => rect(-len / 2, -h / 2, len, h, h / 2, vertical(-h / 2, h, ...colors)));
    c.restore();
  }
  const yellow = ['#fff789', '#ffce00', '#ec8505'],
    rose = ['#ffb498', '#ff5365', '#cb243c'];
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(W, H);
      c.rotate(Math.PI);
    }
    sprinkle(97, 344, 82, -0.7, yellow);
    sprinkle(174, 285, 53, 0.52, rose);
    sprinkle(pad ? 207 : 279, H - 191, 66, 0.56, yellow);
    sprinkle(81, H - 306, 71, 0.59, rose);
    sprinkle(169, H - 260, 49, -0.81, yellow);
    sprinkle(pad ? 210 : 295, 349, 54, 0.33, yellow);
    c.restore();
  }
  shadow('#26113465', 25, 20, () => {
    sticker(
      a,
      pad ? 85 : 109,
      pad ? 965 : 670,
      (left === 1 ? 550 : 497) * (pad ? 0.77 : 1),
      0.19,
      left === 2,
    );
    sticker(
      b,
      W - (pad ? 78 : 101),
      pad ? 1100 : 705,
      (right === 1 ? 552 : 492) * (pad ? 0.77 : 1),
      -0.19,
      right !== 2,
    );
    sticker(stars, 340, 127, 146, -0.22);
    sticker(stars, W - 340, 127, 146, 0.22, true);
  });
  // Krem çerçevenin dış kenarı, kabartması ve iç dudağı.
  const w = pad ? 2196 : 2138,
    h = (w * H) / W,
    x = cx - w / 2,
    y = pad ? 334 : 278,
    r = 44;
  const surround = (pad, dy, color) => rect(x - pad, y - pad + dy, w + 2 * pad, h + 2 * pad, r + pad, color);
  shadow('#39153089', 34, 19, () => surround(24, 9, '#a45024'));
  surround(24, 6, vertical(y, h, '#ffcb72', '#ffa946', '#d78838'));
  surround(25, -2, vertical(y, h, '#fffce7', '#ffd99a', '#f2aa50'));
  surround(23, 0, vertical(y - 25, h + 45, '#ffffff', '#fff3d4', '#ffdea2'));
  surround(19, 0, vertical(y, h, '#fff1d2', '#ffedc4', '#fff3d8'));
  surround(6, -1, '#d9a969');
  surround(4, 1, '#a86a3d');
  grain(0.15);
  // Yazı uzunluğuna göre katlanan kırmızı kurdele.
  function fit(text, size, maxWidth, maxHeight) {
    for (; size > 32; size--) {
      c.font = font(size);
      const m = c.measureText(text),
        a = m.actualBoundingBoxAscent,
        d = m.actualBoundingBoxDescent;
      if (
        Math.max(m.width, m.actualBoundingBoxLeft * 2, m.actualBoundingBoxRight * 2) <= maxWidth &&
        a + d <= maxHeight
      )
        return { w: m.width, dy: (a - d) / 2 };
    }
    throw Error(text);
  }
  const caption = fit(sub, pad ? 87 : 73, 1730, 71),
    half = caption.w / 2 + 87,
    cy = pad ? 266 : 211;
  for (const dir of [-1, 1]) {
    c.save();
    c.translate(cx + dir * half, cy + 17);
    c.scale(dir, 1);
    shadow('#691a1a77', 10, 10, () => {
      c.beginPath();
      c.moveTo(-55, -37);
      c.quadraticCurveTo(28, -53, 112, -28);
      c.quadraticCurveTo(121, -25, 113, -16);
      c.lineTo(84, 12);
      c.lineTo(103, 48);
      c.quadraticCurveTo(107, 58, 91, 54);
      c.quadraticCurveTo(40, 36, -50, 45);
      c.closePath();
      shape(vertical(-40, 94, '#fd5344', '#de191d', '#9d0e1c'));
    });
    rect(-78, 13, 74, 32, 15, '#89121a');
    c.restore();
  }
  const band = (dy, fill) => rect(cx - half, cy - 50 + dy, half * 2, 100, 32, fill);
  shadow('#611126a8', 14, 10, () => band(7, '#921320'));
  band(0, vertical(cy - 50, 100, '#ff8a69', '#ff4435', '#ed2023', '#c7151c'));
  band(-2, vertical(cy - 52, 100, '#ffa57c', '#ff4a3a', '#ef2825', '#d71821', '#c3171c'));
  c.save();
  c.clip();
  grain(0.85);
  c.restore();
  for (const dir of [-1, 1]) {
    const xx = cx + dir * (half - 42);
    shadow('#78101790', 5, 5, () => rect(xx - 10, cy - 10, 20, 20, 10, vertical(cy - 10, 20, ...yellow)));
  }
  const capY = cy + caption.dy;
  c.fillStyle = '#97151b';
  c.fillText(sub, cx, capY + 4);
  c.fillStyle = '#fff9e6';
  c.fillText(sub, cx, capY);
  // Tek satır, kabartma Baloo 2.
  const head = fit(title, pad ? 178 : 159, pad ? 1850 : 1960, pad ? 133 : 106),
    top = (pad ? 111 : 83) + head.dy;
  const outline = (color, width, dy) => {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.strokeText(title, cx, top + dy);
  };
  shadow('#2b142b78', 15, 10, () => outline('#622317', 20, 11));
  outline('#722515', 19, 4);
  outline('#ad4b20', 13, 6);
  outline('#f3a63c', 8, 5);
  outline('#ffda78', 6, 1);
  c.fillStyle = vertical(22, pad ? 166 : 120, '#ffffff', '#fffbe8', '#ffedbc');
  c.fillText(title, cx, top - 2);
  // Hiçbir metin, süs ya da renk filtresi oyun ekranının üzerine gelmez.
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.clip();
  c.drawImage(game, x, y, w, h);
  c.restore();
  return canvas.toDataURL();
};

'use strict';
// Small animated GIF encoder for "en iyi an" clips. One shared palette is
// built by median cut from sampled pixels, then each frame is mapped with a
// light ordered dither (smooth clay gradients band less) and LZW-compressed.
const SavrulGif = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - .47) * 9);

  function palette(frames, size = 255) {
    const samples = [];
    const every = Math.max(1, Math.floor(frames.length / 12));
    for (let f = 0; f < frames.length; f += every) {
      const d = frames[f];
      for (let i = (f * 4) % 44; i < d.length; i += 44) samples.push((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    }
    if (!samples.length) samples.push(0);
    let boxes = [samples];
    const range = box => {
      let r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0;
      for (const c of box) {
        const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
        if (r < r0) r0 = r; if (r > r1) r1 = r; if (g < g0) g0 = g; if (g > g1) g1 = g; if (b < b0) b0 = b; if (b > b1) b1 = b;
      }
      return [r1 - r0, g1 - g0, b1 - b0];
    };
    while (boxes.length < size) {
      // Split the box with the widest colour range, weighted by how many pixels it holds.
      let best = -1, bi = -1, axis = 0;
      boxes.forEach((box, i) => {
        if (box.length < 2) return;
        const r = range(box), m = Math.max(r[0] * 1.1, r[1] * 1.25, r[2]);
        const score = m * Math.sqrt(box.length);
        if (score > best) { best = score; bi = i; axis = m === r[0] * 1.1 ? 16 : m === r[1] * 1.25 ? 8 : 0; }
      });
      if (bi < 0 || best <= 0) break;
      const box = boxes[bi].sort((a, b) => ((a >> axis) & 255) - ((b >> axis) & 255));
      const mid = box.length >> 1;
      boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid));
    }
    const out = new Uint8Array(256 * 3);
    boxes.forEach((box, i) => {
      let r = 0, g = 0, b = 0;
      for (const c of box) { r += c >> 16; g += (c >> 8) & 255; b += c & 255; }
      out[i * 3] = Math.round(r / box.length); out[i * 3 + 1] = Math.round(g / box.length); out[i * 3 + 2] = Math.round(b / box.length);
    });
    return { colors: out, count: boxes.length };
  }

  function mapper(pal) {
    const cache = new Int16Array(32768).fill(-1), { colors, count } = pal;
    return (r, g, b) => {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let i = cache[key];
      if (i >= 0) return i;
      let best = 1e9;
      const R = (r & 248) + 4, G = (g & 248) + 4, B = (b & 248) + 4;
      for (let k = 0; k < count; k++) {
        const dr = colors[k * 3] - R, dg = colors[k * 3 + 1] - G, db = colors[k * 3 + 2] - B;
        const d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (d < best) { best = d; i = k; }
      }
      return cache[key] = i;
    };
  }

  function indexFrame(d, w, h, near) {
    const out = new Uint8Array(w * h);
    for (let y = 0, p = 0; y < h; y++) {
      for (let x = 0; x < w; x++, p++) {
        const o = BAYER[(y & 3) * 4 + (x & 3)], j = p * 4;
        const c = v => v + o < 0 ? 0 : v + o > 255 ? 255 : v + o | 0;
        out[p] = near(c(d[j]), c(d[j + 1]), c(d[j + 2]));
      }
    }
    return out;
  }

  function lzw(pixels, out) {
    const min = 8, clear = 256, end = 257;
    let size = min + 1, next = 258, dict = new Map(), cur = 0, bits = 0, block = [];
    const put = code => {
      cur |= code << bits; bits += size;
      while (bits >= 8) { block.push(cur & 255); cur >>>= 8; bits -= 8; if (block.length === 255) { out.push(255, ...block); block = []; } }
    };
    out.push(min);
    put(clear);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i], key = prefix * 256 + k, hit = dict.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      put(prefix);
      if (next < 4096) {
        dict.set(key, next++);
        if (next > (1 << size) && size < 12) size++;
      } else {
        put(clear); dict = new Map(); next = 258; size = min + 1;
      }
      prefix = k;
    }
    put(prefix); put(end);
    if (bits > 0) block.push(cur & 255);
    if (block.length) out.push(block.length, ...block);
    out.push(0);
  }

  // frames: array of RGBA Uint8ClampedArray. delays in 1/100 s (number or array).
  async function encode(frames, w, h, opts = {}) {
    const pal = palette(frames), near = mapper(pal), out = [];
    const word = v => out.push(v & 255, (v >> 8) & 255);
    out.push(...[...'GIF89a'].map(c => c.charCodeAt(0)));
    word(w); word(h); out.push(0xf7, 0, 0);
    for (let i = 0; i < 768; i++) out.push(pal.colors[i]);
    out.push(0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);
    for (let f = 0; f < frames.length; f++) {
      const delay = Array.isArray(opts.delays) ? opts.delays[f] : opts.delay ?? 8;
      out.push(0x21, 0xf9, 4, 4, delay & 255, (delay >> 8) & 255, 0, 0);
      out.push(0x2c); word(0); word(0); word(w); word(h); out.push(0);
      lzw(indexFrame(frames[f], w, h, near), out);
      if (opts.onProgress) opts.onProgress((f + 1) / frames.length);
      if (opts.yield) await opts.yield();
    }
    out.push(0x3b);
    return Uint8Array.from(out);
  }

  return { encode, palette };
})();
if (typeof module !== 'undefined') module.exports = SavrulGif;

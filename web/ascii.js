/* Lapsed — ASCII rendering of real screenshots, written for this page (no library).
   A picture is sampled into a grid of character cells. Pages printed dark-on-light ("ink") draw their ink as
   characters; pages lit on dark ("light") draw their light, in the picture's own colours. The decay moves from one
   picture to the other cell by cell, spreading out from a point (the link that lapsed). */
(() => {
  const RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
  const GLYPHS = '01<>/\\|_-=+*#%@$&?!;:[]{}()abcdefghijklmnopqrstuvwxyz';

  function load(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }

  // Sample an image into cols×rows cells: character, colour.
  function sample(img, cols, rows, mode, ink, focus = 0.5) {
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const x = c.getContext('2d', { willReadFrequently: true });
    // cover-crop the picture to the grid's aspect (cells are taller than wide, so compensate)
    const want = cols / (rows * 1.85), have = img.width / img.height;
    let sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (have > want) { sw = img.height * want; sx = (img.width - sw) / 2; } else { sh = img.width / want; sy = (img.height - sh) * focus; }
    x.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    const d = x.getImageData(0, 0, cols, rows).data, n = cols * rows;
    // stretch the contrast between the 4th and 96th percentile, so every picture uses the whole ramp
    const lums = new Float32Array(n);
    for (let i = 0; i < n; i++) lums[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
    const sorted = Float32Array.from(lums).sort(), lo = sorted[Math.floor(n * 0.04)], hi = sorted[Math.floor(n * 0.96)] || 1;
    const cells = new Array(n);
    for (let i = 0; i < n; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      const lum = Math.min(1, Math.max(0, (lums[i] - lo) / Math.max(0.05, hi - lo)));
      const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
      let v, col, bg = null;
      if (mode === 'ink') {
        v = Math.pow(1 - lum, 0.85);                    // the ink is what we draw
        col = sat > 0.3 && max > 90 ? `rgb(${r},${g},${b})` : ink;
        if (sat > 0.3 && max > 90) v = Math.max(v, 0.6);
      } else {
        v = Math.pow(lum, 0.8);                          // the light is what we draw, in its own colours
        const lift = (c) => Math.min(255, Math.round(c + (255 - c) * 0.35));
        col = `rgb(${lift(r)},${lift(g)},${lift(b)})`;
        bg = `rgba(${r},${g},${b},0.28)`;
      }
      const ch = RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.round(v * (RAMP.length - 1))))];
      cells[i] = { ch, col, v, bg };
    }
    return cells;
  }

  // A canvas that shows picture A or B as characters, and decays from one to the other.
  class AsciiStage {
    constructor(canvas, opts) {
      this.cv = canvas; this.o = Object.assign({ cell: 7, ink: '#f9a3c0', bg: null, origin: [0.5, 0.5] }, opts);
      this.ctx = canvas.getContext('2d');
      this.state = 0; this.t = 1; this.anim = null; this.pics = [];
      this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(canvas);
    }
    // each picture: { src } (an image file) or { canvas } (drawn in the page), with mode 'ink' or 'light' and an
    // optional vertical focus for the crop
    async set(a, b) {
      const get = (p) => (p.canvas ? Promise.resolve(p.canvas) : load(p.src));
      const [ia, ib] = await Promise.all([get(a), get(b)]);
      this.src = [{ img: ia, mode: a.mode, focus: a.focus ?? 0.5 }, { img: ib, mode: b.mode, focus: b.focus ?? 0.5 }];
      this.layout();
    }
    layout() {
      if (!this.src) return;
      const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width) return;
      this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
      this.cw = this.o.cell * dpr * 0.62; this.chh = this.o.cell * dpr * 1.15;
      this.cols = Math.max(20, Math.floor(this.cv.width / this.cw)); this.rows = Math.max(10, Math.floor(this.cv.height / this.chh));
      this.pics = this.src.map((p) => sample(p.img, this.cols, this.rows, p.mode, this.o.ink, p.focus));
      // each cell decays at its own moment: distance from the origin plus a little noise
      const [ox, oy] = this.o.origin; this.order = new Float32Array(this.cols * this.rows); let max = 0;
      for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
        const dx = x / this.cols - ox, dy = (y / this.rows - oy) * 0.6, n = Math.random() * 0.18;
        const v = Math.sqrt(dx * dx + dy * dy) + n; this.order[y * this.cols + x] = v; if (v > max) max = v;
      }
      for (let i = 0; i < this.order.length; i++) this.order[i] /= max;
      this.draw();
    }
    // t in [0,1]: 0 shows picture A, 1 shows picture B; cells near the front show random glyphs
    frame(t) { this.t = t; this.draw(); }
    draw() {
      if (!this.pics.length) return;
      const { ctx, cols, rows, cw, chh } = this, [A, B] = this.pics, t = this.t, band = 0.12;
      ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      if (this.o.bg) { ctx.fillStyle = this.o.bg; ctx.fillRect(0, 0, this.cv.width, this.cv.height); }
      ctx.font = `${Math.round(chh * 0.92)}px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace`;
      ctx.textBaseline = 'top';
      const front = t * (1 + band * 2) - band;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x, o = this.order[i];
        let cell;
        if (o < front - band) cell = B[i];
        else if (o > front + band) cell = A[i];
        else cell = { ch: GLYPHS[(Math.random() * GLYPHS.length) | 0], col: this.o.ink, v: 0.6 };
        if (cell.bg) { ctx.globalAlpha = 1; ctx.fillStyle = cell.bg; ctx.fillRect(x * cw, y * chh, cw + 0.5, chh + 0.5); }
        if (cell.ch === ' ') continue;
        ctx.fillStyle = cell.col; ctx.globalAlpha = 0.45 + 0.55 * Math.min(1, cell.v);
        ctx.fillText(cell.ch, x * cw, y * chh);
      }
      ctx.globalAlpha = 1;
    }
    // animate to picture `to` (0 or 1) over `ms`, independent of frame rate; always ends on the exact picture
    go(to, ms = 1400) {
      cancelAnimationFrame(this.anim);
      const from = this.t, t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        this.frame(from + (to - from) * e);
        if (k < 1) this.anim = requestAnimationFrame(step); else this.frame(to);
      };
      this.anim = requestAnimationFrame(step);
      setTimeout(() => { if (this.t !== to) this.frame(to); }, ms + 120); // hidden tabs: still end on the real picture
    }
  }

  // Large text built from small words: the footer wordmark drawn with the domains that lapsed.
  function wordmark(canvas, word, fill, color) {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    const m = document.createElement('canvas'); m.width = canvas.width; m.height = canvas.height;
    const mx = m.getContext('2d');
    mx.fillStyle = '#fff'; mx.textBaseline = 'middle'; mx.textAlign = 'center';
    let size = canvas.height * 0.95; mx.font = `300 ${size}px Zodiak, Georgia, serif`;
    while (mx.measureText(word).width > canvas.width * 0.98 && size > 10) { size *= 0.95; mx.font = `300 ${size}px Zodiak, Georgia, serif`; }
    mx.fillText(word, canvas.width / 2, canvas.height * 0.54);
    const mask = mx.getImageData(0, 0, m.width, m.height).data;
    const x = canvas.getContext('2d'), fs = Math.max(7, Math.round(7 * dpr)), lh = fs * 1.05;
    x.clearRect(0, 0, canvas.width, canvas.height);
    x.font = `${fs}px ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace`; x.textBaseline = 'top'; x.fillStyle = color;
    const cw = x.measureText('M').width; let k = 0;
    for (let y = 0; y < canvas.height; y += lh) for (let px = 0; px < canvas.width; px += cw) {
      const ch = fill[k++ % fill.length];
      const a = mask[((Math.min(m.height - 1, Math.round(y + lh / 2)) * m.width) + Math.min(m.width - 1, Math.round(px + cw / 2))) * 4];
      if (a > 128) x.fillText(ch, px, y);
    }
  }

  window.LapsedAscii = { AsciiStage, wordmark };
})();

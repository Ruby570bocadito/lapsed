/* Lapsed — text animations in the terminal style, written for this page (no library). Pictures are never turned
   into characters: only text moves. Every animation ends on the exact final text, also in a hidden tab, and does
   nothing when the visitor asks for reduced motion. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS = '01<>/\\|_-=+*#%@$&?!;:abcdefghijklmnopqrstuvwxyz';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Replace an element's text by scrambling through random characters, left to right.
  function scramble(el, text, ms = 520) {
    if (reduce || !el) { if (el) el.textContent = text; return Promise.resolve(); }
    const from = el.textContent, len = Math.max(from.length, text.length), t0 = performance.now();
    return new Promise((done) => {
      const end = () => { el.textContent = text; done(); };
      const timer = setTimeout(end, ms + 200); // a hidden tab still ends on the real text
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms), fixed = Math.floor(k * len);
        let s = '';
        for (let i = 0; i < len; i++) {
          if (i < fixed) s += text[i] ?? '';
          else if ((text[i] ?? ' ') === ' ' && (from[i] ?? ' ') === ' ') s += ' ';
          else s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        el.textContent = s;
        if (k < 1) requestAnimationFrame(step); else { clearTimeout(timer); end(); }
      };
      requestAnimationFrame(step);
    });
  }

  // Type text into an element, one character at a time.
  async function type(el, text, cps = 38) {
    if (reduce || !el) { if (el) el.textContent = text; return; }
    const t0 = performance.now(), dur = (text.length / cps) * 1000;
    return new Promise((done) => {
      const timer = setTimeout(() => { el.textContent = text; done(); }, dur + 250);
      const step = (now) => {
        const n = Math.min(text.length, Math.ceil(((now - t0) / dur) * text.length));
        el.textContent = text.slice(0, n);
        if (n < text.length) requestAnimationFrame(step); else { clearTimeout(timer); done(); }
      };
      requestAnimationFrame(step);
    });
  }

  // A braille spinner in front of a message, until stop() is called.
  function spinner(el, message) {
    const frames = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
    if (!el) return { stop() {} };
    if (reduce) { el.textContent = message; return { stop() {} }; }
    let i = 0;
    el.textContent = `${frames[0]} ${message}`;
    const id = setInterval(() => { i = (i + 1) % frames.length; el.textContent = `${frames[i]} ${message}`; }, 80);
    return { stop() { clearInterval(id); } };
  }

  // Count a number up through rolling digits, then settle on the exact value.
  function roll(el, ms = 700) {
    if (reduce || !el) return;
    const final = el.textContent, t0 = performance.now();
    const timer = setTimeout(() => { el.textContent = final; }, ms + 200);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms), keep = Math.floor(k * final.length);
      el.textContent = [...final].map((ch, i) => (i < keep || !/\d/.test(ch) ? ch : String((Math.random() * 10) | 0))).join('');
      if (k < 1) requestAnimationFrame(step); else { clearTimeout(timer); el.textContent = final; }
    };
    requestAnimationFrame(step);
  }

  // Reveal a block of text line by line (the footer banner, the pipeline).
  async function reveal(lines, gap = 70) {
    for (const ln of lines) { ln.classList.add('on'); if (!reduce) await sleep(gap); }
  }

  window.LapsedText = { scramble, type, spinner, roll, reveal, sleep, reduce };
})();

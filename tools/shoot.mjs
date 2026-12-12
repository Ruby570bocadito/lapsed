// Evidence screenshots with headless Chrome over the DevTools protocol (no dependencies, Node 22+).
// Usage: node tools/shoot.mjs <url> <out.png> [--find "link text"] [--width 1440] [--height 900] [--wait 6000]
// With --find, the page is scrolled to the first element whose text contains the string, the element gets a
// visible highlight (an annotation, said so in every caption) and the shot is centred on it.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [url, out] = args;
const find = opt('--find', null);
const width = +opt('--width', 1440), height = +opt('--height', 900), wait = +opt('--wait', 6000);
const chrome = opt('--chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'lapsed-shoot-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--hide-scrollbars', '--mute-audio', '--no-first-run', `--window-size=${width},${height}`, 'about:blank'],
  { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws, id = 0; const pending = new Map(); const events = [];
async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch { /* not up yet */ }
    await sleep(250);
  }
  if (ws.readyState !== 1) await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } else events.push(d);
  };
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

try {
  await connect();
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  for (let i = 0; i < 120 && !events.some((e) => e.method === 'Page.loadEventFired'); i++) await sleep(250);
  await sleep(wait);
  let clip = { x: 0, y: 0, width, height, scale: 1 };
  const atY = opt('--y', null);
  if (atY !== null) {
    // scroll for real (so sticky and scroll-driven states settle), then shoot the viewport
    await send('Runtime.evaluate', { expression: `scrollTo(0, ${+atY})` });
    await sleep(1500);
    const sy = await send('Runtime.evaluate', { expression: 'scrollY', returnByValue: true });
    clip = { x: 0, y: sy.result.result.value, width, height, scale: 1 };
  }
  const findText = opt('--find-text', null);
  if (findText) {
    // plain text match anywhere (e.g. inside a <pre>), centred, without highlighting
    const res = await send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
      if (!window.find(${JSON.stringify(findText)})) return null;
      const r = getSelection().getRangeAt(0).getBoundingClientRect(); getSelection().removeAllRanges();
      return { top: r.top + scrollY, h: r.height };
    })()` });
    const v = res.result?.result?.value;
    if (!v) throw new Error('text not found: ' + findText);
    clip = { x: 0, y: Math.max(0, v.top - height / 2), width, height, scale: 1 };
  }
  if (find) {
    const expr = `(() => {
      const needle = ${JSON.stringify(find)};
      const els = [...document.querySelectorAll('a, h1, h2, h3, p, li, span, td')];
      const el = els.find((e) => e.textContent && e.textContent.includes(needle) && e.children.length < 4);
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      el.style.outline = '4px solid #f9a3c0'; el.style.outlineOffset = '4px'; el.style.background = 'rgba(249,163,192,.25)';
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, left: r.left, h: r.height };
    })()`;
    const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    const v = res.result?.result?.value;
    if (!v) throw new Error('text not found: ' + find);
    await sleep(800);
    clip = { x: 0, y: Math.max(0, v.top - height / 2 + v.h / 2), width, height, scale: 1 };
  }
  const shot = await send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
  writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  console.log('saved', out);
} catch (e) {
  console.error('shoot failed:', e.message);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  proc.kill();
}

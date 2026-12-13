// Record "takes" of the real web page for the video: deterministic frame sequences driven over the DevTools protocol.
// Each frame is a real screenshot of the live page after an exact scroll / keystroke, so the motion is smooth and
// nothing is faked. Usage: node tools/takes.mjs <url> <outdir> [take ...]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, outdir, ...wanted] = process.argv.slice(2);
const W = 1280, H = 720, DPR = 2, FPS = 30;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9800 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(join(tmpdir(), 'lapsed-takes-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--hide-scrollbars', '--mute-audio', '--no-first-run', '--lang=en-US', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
for (let i = 0; i < 40 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = list.find((t) => t.type === 'page'); if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
  await sleep(250);
}
if (ws.readyState !== 1) await new Promise((r) => (ws.onopen = r));
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
await send('Page.navigate', { url });
await sleep(4000);
await js('document.fonts.ready.then(() => true)');

let frame = 0, dir = '';
async function shot() {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
  writeFileSync(join(dir, String(frame++).padStart(5, '0') + '.jpg'), Buffer.from(r.result.data, 'base64'));
}
async function hold(seconds) { for (let i = 0; i < seconds * FPS; i++) { await shot(); } }
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
async function scrollTo(y, seconds) {
  const y0 = await js('scrollY'); const n = Math.round(seconds * FPS);
  for (let i = 1; i <= n; i++) { await js(`scrollTo(0, ${y0 + (y - y0) * ease(i / n)})`); await sleep(12); await shot(); }
}
const top = (sel) => js(`Math.round(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top + scrollY)`);

const takes = {
  // the hero reel: archived link -> today's lottery -> other cases
  async hero() {
    await js('scrollTo(0,0)'); await sleep(600);
    const h = await js('document.querySelector(".hero").offsetHeight - innerHeight');
    await hold(1.5);
    for (let s = 1; s <= 3; s++) { await scrollTo(Math.round(h * (s / 3.2)), 1.2); await hold(1.6); }
  },
  async stats() {
    const y = await top('#findings'); await js(`scrollTo(0, ${y - 140})`); await sleep(500);
    await hold(0.5); await scrollTo(y + 40, 2.2); await hold(2);
  },
  // the pinned zoom on the HIV-tool case
  async zoom() {
    const y = await top('.showcase'); const h = await js('document.querySelector(".showcase").offsetHeight - innerHeight');
    await js(`scrollTo(0, ${y})`); await sleep(800); await hold(1.2);
    await scrollTo(y + Math.round(h * 0.45), 1.0); await hold(1.6);
    await scrollTo(y + Math.round(h * 0.8), 1.0); await hold(2.4);
  },
  async method() {
    const y = await top('#method'); await js(`scrollTo(0, ${y})`); await sleep(500);
    const panels = await js('[...document.querySelectorAll(".panel")].map(p => Math.round(p.getBoundingClientRect().top + scrollY))');
    for (const p of panels) { await scrollTo(p, 0.9); await hold(1.1); }
  },
  // the live check, typed for real; the answer comes from the registry over the network
  async check() {
    const y = await top('#check'); await js(`scrollTo(0, ${y - 220})`); await sleep(600);
    await hold(0.8);
    // no blinking text cursor in the recording: it flickers from frame to frame
    await js('document.querySelector("#check-input").style.caretColor = "transparent"'); // allowed by the page's CSP
    await js('document.querySelector("#check-input").focus()');
    for (const ch of (process.env.CHECK_DOMAIN || 'jordankmportal.com')) {
      await send('Input.insertText', { text: ch }); await shot(); await shot();
    }
    await hold(0.4);
    await js('document.querySelector("#check button").click()');
    for (let i = 0; i < 4 * FPS; i++) { await shot(); }
    await hold(2.5);
  },
  async cases() {
    const y = await top('#cases'); await js(`scrollTo(0, ${y - 60})`); await sleep(500);
    await hold(0.6); await scrollTo(y + 520, 3.0); await hold(1.2);
  },
};

for (const name of (wanted.length ? wanted : Object.keys(takes))) {
  dir = join(outdir, name); mkdirSync(dir, { recursive: true }); frame = 0;
  const t0 = Date.now(); await takes[name]();
  console.log(`${name}: ${frame} frames (${(frame / FPS).toFixed(1)} s of video) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
ws.close(); proc.kill();

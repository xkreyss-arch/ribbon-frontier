// Horse-heading + canoe verification: real key events in headless Chromium.
// Samples window.__ribbonState while riding straight, turning, and stopped;
// asserts hero rotationY == travel heading, hooves never above ground,
// rider pitch net zero. Then loads ?demo=canoe, paddles, asserts movement.
// SwiftShader software rendering: frame rate here is NOT a real GPU number.
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const port = 9800 + Math.floor(Math.random() * 150);
const chrome = process.env.CHROME ||
  '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
const proc = spawn(chrome, ['--headless=new', '--no-sandbox',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  '--disable-dev-shm-usage', `--remote-debugging-port=${port}`,
  '--remote-debugging-address=127.0.0.1', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const page = (await r.json()).find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('no cdp');
}
const ws = new WebSocket(await getWs());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0;
const pending = new Map();
const errors = [];
const netReqs = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown')
    errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300));
  else if (m.method === 'Network.requestWillBeSent') netReqs.push(m.params.request.url);
};
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id; pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride',
  { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate',
    { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails)
    throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
async function loadAndWait(query) {
  await send('Page.navigate', { url: `file://${repo}/game/index.html${query}` });
  for (let i = 0; i < 240; i++) {
    if (await evalJs('!!(window.__ribbonState && window.__ribbonState.ready)')) return;
    await sleep(500);
  }
  throw new Error('not ready: ' + query);
}
const key = (code, type = 'keydown') =>
  evalJs(`dispatchEvent(new KeyboardEvent('${type}', {code: '${code}'}))`);
const sample = () => evalJs('window.__ribbonState');
function checkHorse(label, st, samples) {
  const h = st.horse;
  const ok = Math.abs(h.rotationY - h.heading) < 0.002 &&
    h.hoofClearance <= 0.001 && Math.abs(h.riderPitch) < 0.002;
  samples.push({ label, ok, mode: st.mode, player: st.player, speed: st.speed,
    heading: h.heading, rotationY: h.rotationY,
    hoofClearance: h.hoofClearance, riderPitch: h.riderPitch });
  return ok;
}

const samples = [];
await loadAndWait('?quality=low');
checkHorse('stopped-at-start', await sample(), samples);
await key('KeyW'); await sleep(14000);
checkHorse('riding-straight', await sample(), samples);
await key('KeyA'); await sleep(10000);
checkHorse('turning-left', await sample(), samples);
await key('KeyA', 'keyup'); await key('KeyW', 'keyup'); await sleep(20000);
checkHorse('stopped-after-turn', await sample(), samples);
// Dismount / remount.
await key('KeyE'); await sleep(8000);
const walked = (await sample()).mode;
await key('KeyE'); await sleep(8000);
const remounted = (await sample()).mode;
// Canoe: declared demo seeds mid-river; paddle forward, must move.
await loadAndWait('?demo=canoe&quality=low');
const canoeBefore = await sample();
await key('KeyW'); await sleep(30000); // demo frames throttle to ~1.6fps, dt capped: game time << real time await key('KeyW', 'keyup');
const canoeAfter = await sample();
const canoeMoved = Math.hypot(canoeAfter.player.x - canoeBefore.player.x,
  canoeAfter.player.z - canoeBefore.player.z);

console.log(JSON.stringify({
  samples, walked, remounted,
  canoe: { mode: canoeAfter.mode, before: canoeBefore.player,
    after: canoeAfter.player, movedUnits: Math.round(canoeMoved * 10) / 10 },
  netReqs, errors,
  pass: samples.every((s) => s.ok) && walked === 'walk' &&
    remounted === 'horse' && canoeAfter.mode === 'canoe' && canoeMoved > 0.2 &&
    errors.length === 0
}, null, 2));
ws.close();
proc.kill('SIGKILL');

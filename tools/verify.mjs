// Interactive verification: real key events in headless Chromium.
// Checks horse movement lays track, E toggles walk/horse, R boards the
// train on converted track, M opens the world map, and measures headless
// (SwiftShader software rendering, NOT a real GPU) frame rate honestly.
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const port = 9700 + Math.floor(Math.random() * 200);
const chrome = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
const proc = spawn(chrome, ['--headless=new', '--no-sandbox',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  '--disable-dev-shm-usage',
  `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1',
  'about:blank'], { stdio: 'ignore' });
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
await send('Page.navigate', { url: 'file://' + repo + '/game/index.html?quality=low' });
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate',
    { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails)
    throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
for (let i = 0; i < 240; i++) {
  if (await evalJs('!!(window.__ribbonState && window.__ribbonState.ready)')) break;
  await sleep(500);
}
const key = async (code, type = 'keydown') => {
  await evalJs(`dispatchEvent(new KeyboardEvent('${type}', {code: '${code}'}))`);
};
const before = await evalJs('window.__ribbonState');
// Hold W: horse should move and lay trail/track.
await key('KeyW');
await sleep(15000);
await key('KeyW', 'keyup');
const rode = await evalJs('window.__ribbonState');
await key('KeyE'); await sleep(9000);
const walked = await evalJs('window.__ribbonState');
await key('KeyE'); await sleep(9000);
const remounted = await evalJs('window.__ribbonState');
await key('KeyR'); await sleep(9000);
const trained = await evalJs('window.__ribbonState');
await key('KeyW'); await sleep(12000); await key('KeyW', 'keyup');
const trainMoved = await evalJs('window.__ribbonState');
await key('KeyR'); await sleep(6000);
await key('KeyM'); await sleep(3000);
const mapOpen = await evalJs("document.getElementById('world-map').style.display");
await key('KeyM');
// Frame rate over 3s (SwiftShader software rendering, not a real GPU).
const fps = await evalJs(`new Promise((resolve) => {
  let frames = 0; const start = performance.now();
  function tick() { frames++;
    if (performance.now() - start < 3000) requestAnimationFrame(tick);
    else resolve(Math.round(frames / ((performance.now() - start) / 1000) * 10) / 10);
  }
  requestAnimationFrame(tick);
})`);
console.log(JSON.stringify({
  before: { mode: before.mode, player: before.player, trackPoints: before.trackPoints,
    counters: before.counters },
  rode: { mode: rode.mode, player: rode.player, trackPoints: rode.trackPoints,
    trackConverted: rode.trackConverted, trackKm: rode.counters.trackKm },
  afterE: walked.mode, afterEAgain: remounted.mode,
  afterR: trained.mode, trainPlayer: trainMoved.player,
  mapOpen, headlessSwiftShaderFps: fps,
  drawCalls: rode.drawCalls, triangles: rode.triangles,
  netReqs, errors
}, null, 2));
ws.close();
proc.kill('SIGKILL');

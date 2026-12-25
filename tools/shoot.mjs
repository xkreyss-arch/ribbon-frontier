// Headless screenshot via CDP. Usage: node tools/shoot.mjs <file-url-or-path> <out.jpg|png> [w] [h] [quality] [dsf] [waitExpr]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const target = process.argv[2];
const out = resolve(process.argv[3] || 'shot.jpg');
const width = Number(process.argv[4] || 1280);
const height = Number(process.argv[5] || 720);
const quality = Number(process.argv[6] || 82);
const dsf = Number(process.argv[7] || 1);
const waitExpr = process.argv[8] || 'window.done===true || (window.__ribbonState && window.__ribbonState.ready)';
const url = target.startsWith('file://') ? target : 'file://' + resolve(target);
const port = 9600 + Math.floor(Math.random() * 300);
const chrome = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
const proc = spawn(chrome, ['--headless=new', '--no-sandbox',
  ...(process.env.GLFLAGS ? process.env.GLFLAGS.split(' ') : ['--use-gl=swiftshader']),
  '--enable-unsafe-swiftshader', '--hide-scrollbars', '--disable-dev-shm-usage',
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
const msgs = [];
const netReqs = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') msgs.push('EXCEPTION: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
  else if (m.method === 'Runtime.consoleAPICalled') msgs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  else if (m.method === 'Network.requestWillBeSent') netReqs.push(m.params.request.url);
};
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id; pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dsf, mobile: false });
const t0 = Date.now();
await send('Page.navigate', { url });
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
let ready = false;
for (let i = 0; i < 960; i++) { // 2x supersampled frames are slow under SwiftShader
  try { if (await evalJs(waitExpr)) { ready = true; break; } } catch (e) { /* page loading */ }
  await sleep(250);
}
await sleep(1200);
const state = await evalJs('window.__ribbonState || null').catch(() => null);
const isPng = out.endsWith('.png');
const shot = await send('Page.captureScreenshot', { format: isPng ? 'png' : 'jpeg', quality, captureBeyondViewport: false });
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log(JSON.stringify({ ready, ms: Date.now() - t0, state, msgs: msgs.slice(0, 8), netReqs, out }, null, 1));
ws.close();
proc.kill('SIGKILL');

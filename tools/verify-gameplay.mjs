// Gameplay verification in headless Chromium (SwiftShader): real key
// events, live __ribbonState, measured HUD geometry. Checks the five
// gameplay fixes: HUD scale/footprint at 640x360, 1280x720, 1920x1080;
// chase camera (horse+rider ~25% of frame height, centred, clear of
// HUD); instanced outside-town props ahead; headline banner gone after
// the first seconds; canoe board/paddle/beach. Also asserts every
// network request is file:// (double-click, zero network).
// Usage: node tools/verify-gameplay.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const url = 'file://' + resolve(root, 'game/index.html') + '?quality=low';
const chrome = process.env.CHROME ||
  '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'ok' : 'FAIL'} - ${name} :: ${detail}`);
};

async function launch(width, height) {
  const port = 9700 + Math.floor(Math.random() * 250);
  const proc = spawn(chrome, ['--headless=new', '--no-sandbox',
    '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
    '--disable-dev-shm-usage', `--remote-debugging-port=${port}`,
    '--remote-debugging-address=127.0.0.1', 'about:blank'], { stdio: 'ignore' });
  let wsUrl = null;
  for (let i = 0; i < 100 && !wsUrl; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const page = (await r.json()).find((t) => t.type === 'page');
      if (page) wsUrl = page.webSocketDebuggerUrl;
    } catch (e) { /* not up yet */ }
    if (!wsUrl) await sleep(200);
  }
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map(), netReqs = [], errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method === 'Network.requestWillBeSent') netReqs.push(m.params.request.url);
    else if (m.method === 'Runtime.exceptionThrown')
      errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300));
  };
  const send = (method, params = {}) => new Promise((res) => {
    const i = ++id; pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate',
      { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails)
      throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  // Same key route as tools/verify.mjs: real KeyboardEvents on window.
  const key = (code, type = 'keydown') =>
    evalJs(`dispatchEvent(new KeyboardEvent('${type}', {code: '${code}'}))`);
  const shot = async (out) => {
    const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(s.result.data, 'base64'));
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  for (let i = 0; i < 240; i++) {
    if (await evalJs('!!(window.__ribbonState && window.__ribbonState.ready)')
      .catch(() => false)) break;
    await sleep(250);
  }
  return { proc, ws, evalJs, key, shot, netReqs, errors,
    state: () => evalJs('window.__ribbonState') };
}

const HUD_MEASURE = `(() => {
  const ids = ['quest-card','counters-panel','map-panel','travel-panel','controls-bar'];
  let area = 0; const rects = {};
  for (const id of ids) {
    const el = document.getElementById(id), r = el.getBoundingClientRect();
    const vis = getComputedStyle(el).display !== 'none' && r.width > 0;
    rects[id] = vis ? {x:r.x,y:r.y,w:r.width,h:r.height} : null;
    if (vis) area += r.width * r.height;
  }
  const mm = document.getElementById('minimap').getBoundingClientRect();
  const q = document.getElementById('quest-card').getBoundingClientRect();
  return { frac: area / (innerWidth * innerHeight), rects,
    minimap: {w: mm.width, h: mm.height}, questW: q.width,
    bannerOpacity: getComputedStyle(document.getElementById('headline-banner')).opacity };
})()`;

// 1) HUD footprint + banner at three resolutions.
for (const [w, h] of [[640, 360], [1280, 720], [1920, 1080]]) {
  const s = await launch(w, h);
  const m = await s.evalJs(HUD_MEASURE);
  check(`HUD footprint ${w}x${h} < 20%`, m.frac < 0.20,
    `${(m.frac * 100).toFixed(1)}% minimap ${Math.round(m.minimap.w)}x${Math.round(m.minimap.h)} questW ${Math.round(m.questW)}`);
  let gone = false;
  for (let i = 0; i < 40 && !gone; i++) {
    await sleep(500);
    gone = (await s.state()).bannerGone;
  }
  const m2 = await s.evalJs(HUD_MEASURE);
  check(`headline banner fades ${w}x${h}`, gone && Number(m2.bannerOpacity) < 0.05,
    `bannerGone=${gone} opacity=${m2.bannerOpacity}`);
  const bad = s.netReqs.filter((u) => !u.startsWith('file://') && !u.startsWith('data:'));
  check(`zero network ${w}x${h}`, bad.length === 0 && s.errors.length === 0,
    `reqs=${s.netReqs.length} external=${bad.length} errors=${s.errors.length}`);
  s.ws.close(); s.proc.kill('SIGKILL');
}

// 2) Chase camera + ride out of town (props ahead) + canoe, at 640x360
//    for speed, with a 1280x720 chase screenshot for the eye.
{
  const s = await launch(640, 360);
  await s.key('ShiftLeft'); await s.key('KeyW');
  let st = await s.state();
  for (let i = 0; i < 120 && st.player.z < 20; i++) {
    await sleep(1000); st = await s.state();
  }
  const hs = st.heroScreen;
  check('chase horse+rider ~25% frame height, centred',
    hs.h > 0.19 && hs.h < 0.36 && hs.cx > 0.36 && hs.cx < 0.64 &&
    hs.cy > 0.34 && hs.cy < 0.66,
    `h=${hs.h} w=${hs.w} cx=${hs.cx} cy=${hs.cy} player=${JSON.stringify(st.player)}`);
  const overlap = await s.evalJs(`(() => {
    const st = window.__ribbonState, hs = st.heroScreen;
    const hx = (hs.cx - hs.w / 2) * innerWidth, hy = (hs.cy - hs.h / 2) * innerHeight;
    const hw = hs.w * innerWidth, hh = hs.h * innerHeight;
    const hit = [];
    for (const id of ['quest-card','counters-panel','map-panel','travel-panel']) {
      const r = document.getElementById(id).getBoundingClientRect();
      if (hx < r.right && hx + hw > r.left && hy < r.bottom && hy + hh > r.top) hit.push(id);
    }
    return hit;
  })()`);
  check('horse+rider never behind HUD', overlap.length === 0,
    `overlaps=${JSON.stringify(overlap)}`);
  // Keep galloping south out of town toward the river.
  for (let i = 0; i < 180; i++) {
    st = await s.state();
    if (st.canoe.riverDist < 12) break;
    await sleep(500);
  }
  check('props ahead outside town', st.propsAhead >= 8,
    `propsAhead=${st.propsAhead} player=${JSON.stringify(st.player)} riverDist=${st.canoe.riverDist}`);
  await s.shot(resolve(root, 'preview/gameplay-chase-640.jpg'));
  await s.key('KeyW', 'keyup'); await s.key('ShiftLeft', 'keyup');
  await sleep(800);
  // 3) Canoe: board, paddle, beach.
  await s.key('KeyB'); await s.key('KeyB', 'keyup');
  await sleep(3000);
  st = await s.state();
  check('canoe boards at the river', st.mode === 'canoe',
    `mode=${st.mode} riverDist=${st.canoe.riverDist}`);
  const s0 = st.canoe.s;
  await s.key('KeyW');
  for (let i = 0; i < 90; i++) {
    await sleep(1000); st = await s.state();
    if (Math.abs(st.canoe.s - s0) > 3 && st.canoe.speed > 1) break;
  }
  check('canoe paddles along the river',
    st.mode === 'canoe' && Math.abs(st.canoe.s - s0) > 3 && st.canoe.speed > 1,
    `s ${s0} -> ${st.canoe.s} speed=${st.canoe.speed} lat=${st.canoe.lat}`);
  await s.key('KeyW', 'keyup');
  await s.key('KeyB'); await s.key('KeyB', 'keyup');
  await sleep(3000);
  st = await s.state();
  const horseDist = Math.hypot(st.player.x - st.horse.x, st.player.z - st.horse.z);
  check('canoe beaches on dry bank near horse',
    st.mode === 'walk' && st.canoe.riverDist > 6,
    `mode=${st.mode} riverDist=${st.canoe.riverDist} horseDist=${horseDist.toFixed(1)}`);
  const bad = s.netReqs.filter((u) => !u.startsWith('file://') && !u.startsWith('data:'));
  check('zero network gameplay run', bad.length === 0 && s.errors.length === 0,
    `reqs=${s.netReqs.length} external=${bad.length} errors=${s.errors.length} drawCalls=${st.drawCalls}`);
  s.ws.close(); s.proc.kill('SIGKILL');
}
{
  const s = await launch(1280, 720);
  await s.key('ShiftLeft'); await s.key('KeyW');
  let st = await s.state();
  for (let i = 0; i < 180 && !(st.bannerGone && st.player.z > 22); i++) {
    await sleep(1000); st = await s.state();
  }
  await s.shot(resolve(root, 'preview/gameplay-chase-1280.jpg'));
  console.log(`chase-1280 state ${JSON.stringify({ player: st.player, heroScreen: st.heroScreen, propsAhead: st.propsAhead, bannerGone: st.bannerGone })}`);
  s.ws.close(); s.proc.kill('SIGKILL');
}
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILURES` : '\nall gameplay checks passed');
process.exit(failed.length ? 1 : 0);

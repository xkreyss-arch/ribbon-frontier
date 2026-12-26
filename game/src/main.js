const mainEntrySharedBuildersWorldMergeAndFrameLoop = 'main';
// main.js — entry point: imports, shared mesh builders, static-world merge, travel-mode switching, per-frame update, screenshot autopilot and the frame loop. Build order of all chunks is listed in tools/build.mjs; gameplay order is unchanged from the single-file build.
// ribbon-chunk 01 main
// Ribbon Frontier — playable open-world western built directly on the
// concept scene (concept-original/concept-scene.js): same main street,
// elevated trestle railway, canyon mesas, golden-hour lighting and
// cover camera, extended into a game. Quests, counters, track logic,
// travel modes and save come from systems.js + world-data.js (ported
// from the previous build); every HUD number is live game state.
// All art is original and generated in code. No network requests.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import './world-data.js'; // UMD: registers window.RibbonWorld
import './systems.js'; // UMD: registers window.RibbonSystems

const W = window.RibbonWorld, S = window.RibbonSystems;
const params = new URLSearchParams(location.search);
const DEMO = params.get('demo'); // declared screenshot autopilot: cover|town|train|canoe|map
if (DEMO) document.body.classList.add('demo');
// The approved cover frame keeps its original HUD sizes and held
// headline; every gameplay frame uses the scaled HUD, and the headline
// banner is a title card for the first few seconds only. Mid-game demo
// moments (town/train/canoe/map) start after it has already faded.
if (DEMO === 'cover') document.body.classList.add('cover');
else if (DEMO === 'cover2' || DEMO === 'cover3') document.body.classList.add('cover', 'cover2'); // cover2/3 keep the previous cover's HUD sizes
else if (DEMO) document.body.classList.add('banner-gone');
const bootT = performance.now();

const V = THREE.Vector3;
let sd = 11; // same seed as the concept scene: same street dressing
const R = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 16807) % 2147483647) / 2147483647);

// ribbon-chunk 04 main
// ---------- shared helpers (concept) ----------
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h;
  f(c.getContext('2d')); const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16; return t; };
const plank = (hue, s, l) => cv(512, 512, g => { for (let i = 0; i < 10; i++) { const x = i * 51.2;
  g.fillStyle = `hsl(${hue},${s}%,${l + R(-9, 9)}%)`; g.fillRect(x, 0, 52, 512);
  for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(${R() < .5 ? '25,12,5' : '255,225,180'},${R(.05, .25)})`;
    g.lineWidth = R(.5, 2); const q = x + R(2, 49), y = R(-50, 500);
    g.beginPath(); g.moveTo(q, y); g.lineTo(q + R(-3, 3), y + R(20, 160)); g.stroke(); }
  g.fillStyle = 'rgba(20,8,2,.85)'; g.fillRect(x, 0, 2.5, 512); g.fillRect(x, R(0, 500), 52, 2.5); } });
const matCache = new Map();
const M = (c, o = {}) => { // cached so static merging groups by material
  const key = [c, o.roughness ?? 0.82, o.metalness ?? 0, o.emissive ?? 0,
    o.emissiveIntensity ?? 1, o.side ?? 0, o.flatShading ? 1 : 0,
    o.vertexColors ? 1 : 0, o.map ? o.map.uuid : '', o.bumpMap ? o.bumpMap.uuid : '',
    o.emissiveMap ? o.emissiveMap.uuid : '', o.transparent ? 1 : 0].join('|');
  if (!matCache.has(key))
    matCache.set(key, new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...o }));
  return matCache.get(key);
};
// Static world collects in WORLD and is merged by material after build,
// so the whole town + trestle costs tens of draw calls, not thousands.
const WORLD = new THREE.Group(); sc.add(WORLD);
const colliders = []; // {x,z,r} simple circle push-out for buildings/landmarks
const add = (g, m, x = 0, y = 0, z = 0, p = WORLD) => { const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (w, h, d, m, x, y, z, p, rd = 0.03) =>
  add(Math.min(w, h, d) < 0.35 ? new THREE.BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, 1, Math.min(rd, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, p);
const cyl = (a, b, h, m, x, y, z, p, n = 12) => add(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
const beam = (a, b, t, m, p = WORLD) => { const d = b.clone().sub(a);
  const o = cyl(t, t, d.length(), m, 0, 0, 0, p, 8);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); return o; };
// Smooth loft through stations [x,y,z,rx,ry] — horse, people, cacti (concept).
function loft(st, m, p = WORLD, n = 20) {
  const c = new THREE.CatmullRomCurve3(st.map(a => new V(a[0], a[1], a[2]))),
    N = st.length * 8, pos = [], uv = [], ix = [];
  for (let i = 0; i <= N; i++) { const t = i / N, u = t * (st.length - 1),
      k = Math.min(Math.floor(u), st.length - 2), f = u - k,
      rx = st[k][3] + (st[k + 1][3] - st[k][3]) * f,
      ry = st[k][4] + (st[k + 1][4] - st[k][4]) * f,
      q = c.getPoint(t), T = c.getTangent(t), S2 = new V(1, 0, 0);
    S2.addScaledVector(T, -S2.dot(T)).normalize();
    const U = new V().crossVectors(T, S2), e = (i == 0 || i == N) ? 0.05 : 1;
    for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2,
        w = q.clone().addScaledVector(S2, Math.cos(a) * rx * e)
          .addScaledVector(U, Math.sin(a) * ry * e);
      pos.push(w.x, w.y, w.z); uv.push(j / n, t); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) {
    const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  m.side = THREE.DoubleSide;
  return add(g, m, 0, 0, 0, p);
}
// Merge every mesh under a group into one mesh per material.
function mergeGroup(group) {
  group.updateWorldMatrix(true, true);
  // Bake geometry relative to the group itself, so merging a nested
  // group (tower wheel, horse body, a strolling resident) does not
  // apply the parent transform twice.
  const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map(), keep = [];
  group.traverse(o => {
    if (!o.isMesh) return;
    if (o.userData.noMerge) { keep.push(o); return; }
    // RoundedBoxGeometry is non-indexed, most others are indexed:
    // normalise so mergeGeometries accepts every material group.
    let g = o.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(invGroup, o.matrixWorld));
    // Split merged meshes into 60-unit cells so frustum culling can skip
    // the far towns instead of drawing the whole valley every frame.
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new V());
    const key = o.material.uuid + '|' + Math.floor(c.x / 60) + '|' + Math.floor(c.z / 60);
    if (!byMat.has(key)) byMat.set(key, { mat: o.material, geoms: [] });
    byMat.get(key).geoms.push(g);
  });
  const out = new THREE.Group();
  for (const { mat, geoms } of byMat.values()) {
    const merged = mergeGeometries(geoms, false);
    if (!merged) { geoms.forEach(g => out.add(new THREE.Mesh(g, mat))); continue; }
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = !mat.transparent; // contact discs must not cast squares
    mesh.receiveShadow = true;
    if (mat.transparent) mesh.renderOrder = 1;
    out.add(mesh);
  }
  return { merged: out, keep };
}
function mergeInto(group) {
  const { merged, keep } = mergeGroup(group);
  group.clear();
  merged.children.slice().forEach(c => group.add(c));
  keep.forEach(o => group.add(o));
  return group;
}
// Soft contact-shadow disc (baked AO under buildings, people, horse).
const discTex = cv(128, 128, g => { const l = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  l.addColorStop(0, 'rgba(20,8,2,.55)'); l.addColorStop(1, 'rgba(20,8,2,0)');
  g.fillStyle = l; g.fillRect(0, 0, 128, 128); });
const discMat = new THREE.MeshBasicMaterial({ map: discTex, transparent: true,
  depthWrite: false });
function contactDisc(x, y, z, sx, sz, p = WORLD) {
  const o = add(new THREE.PlaneGeometry(sx, sz), discMat, x, y, z, p);
  o.rotation.x = -Math.PI / 2; o.castShadow = o.receiveShadow = false;
  o.renderOrder = 1; return o;
}

// ribbon-chunk 14 main
// Merge the whole static world by material (instancing/merging = smooth).
mergeInto(WORLD);

// ribbon-chunk 27 main
let snapCam = false; // next chase frame places the camera, no swoop
function setMode(mode) {
  state.mode = mode;
  rider.visible = mode === 'horse';
  walker.visible = mode === 'walk';
  train.visible = mode === 'train';
  paddler.visible = mode === 'canoe';
  canoe.visible = true;
  hudCache = ''; updateHUD();
}
// ribbon-chunk 33 main
// ---------- per-frame update ----------
let farT = 0.62, farDir = -1, frameCount = 0, fpsEMA = 0, lastT = performance.now();
let hudTimer = 0, saveTimer = 0, trackDirty = false;
const camTarget = new V(START_X, 2.35, START_Z - 7);
function collide(nx, nz) {
  for (const c of colliders) {
    const d = Math.hypot(nx - c.x, nz - c.z);
    if (d < c.r && d > 0.001) { nx = c.x + (nx - c.x) / d * c.r; nz = c.z + (nz - c.z) / d * c.r; }
  }
  const r = Math.hypot(nx, nz);
  if (r > 208) { nx *= 208 / r; nz *= 208 / r; }
  return [nx, nz];
}
function update(dt) {
  state.time += dt;
  let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const turn = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  let gallop = keys.ShiftLeft || keys.ShiftRight;
  if (DEMO === 'cover' || DEMO === 'cover2' || DEMO === 'cover3') { fwd = 1; gallop = true; } // declared autopilot gallop, camera in front
  if (state.mode === 'horse' || state.mode === 'walk') {
    const maxSpeed = state.mode === 'horse'
      ? S.SPEEDS.horse * (gallop ? 1.65 : 1) : S.SPEEDS.walk;
    const target = fwd * maxSpeed * (fwd < 0 ? 0.35 : 1);
    state.speed += (target - state.speed) * Math.min(1, dt * 2.2);
    if (Math.abs(state.speed) > 0.05 || state.mode === 'walk')
      state.heading += turn * dt * (state.mode === 'horse' ? 1.5 : 2.4) *
        Math.sign(state.speed || 1);
    let nx = state.x + Math.sin(state.heading) * state.speed * dt;
    let nz = state.z + Math.cos(state.heading) * state.speed * dt;
    // Deep river blocks horse and boots, except on Ribbon Bridge.
    const rv = W.riverPointAt(nx, nz);
    if (rv.d < 4.2 && Math.hypot(nx - 44, nz - 54) > 15) { nx = state.x; nz = state.z; state.speed *= 0.4; }
    [nx, nz] = collide(nx, nz);
    state.x = nx; state.z = nz;
    if (state.mode === 'horse') {
      state.horseX = state.x; state.horseZ = state.z; state.horseHeading = state.heading;
      if (Math.abs(state.speed) > 2) {
        if (S.recordTrailPoint(state.track, state.x, state.z)) trackDirty = true;
        const before = state.track.converted;
        S.convertTrail(state.track, state.x, state.z, 0.6); // finished rails reach under the hooves; dirt ahead stays plain
        if (state.track.converted !== before) { trackDirty = true; hudCache = ''; }
      }
    }
  } else if (state.mode === 'train') {
    const target = fwd * S.SPEEDS.train;
    const lineLength = state.trainLine === 'trestle' ? trestleLength : state.track.railLength;
    state.trainSpeed += (target - state.trainSpeed) * Math.min(1, dt * 0.8);
    state.trainS = Math.max(0, Math.min(lineLength,
      state.trainS + state.trainSpeed * dt));
    if (state.trainS <= 0 || state.trainS >= lineLength) state.trainSpeed = 0;
    const p = state.trainLine === 'trestle'
      ? trestlePointAt(state.trainS) : S.trackPointAt(state.track, state.trainS);
    if (p) { state.x = p.x; state.z = p.z; state.heading = p.heading; }
    state.speed = Math.abs(state.trainSpeed);
  } else if (state.mode === 'canoe') {
    const target = fwd * S.SPEEDS.canoe;
    state.canoeSpeed += (target - state.canoeSpeed) * Math.min(1, dt * 1.6);
    state.canoeS = Math.max(0, Math.min(riverLength, state.canoeS + state.canoeSpeed * dt));
    state.canoeLat = Math.max(-3, Math.min(3, state.canoeLat + turn * dt * 3));
    const p = riverAt(state.canoeS, state.canoeLat);
    state.x = p.x; state.z = p.z; state.heading = p.heading; // bow stays downstream; reverse is just slower water
    state.speed = Math.abs(state.canoeSpeed);
  }
  if (trackDirty) { rebuildTrack(state.track, state.x, state.z); trackDirty = false; }
  // Quest completion + counters from real positions.
  if (state.quests.activeId) {
    const q = S.questById(state.quests.activeId);
    const opts = { radius: 6.5 };
    if (q.type === 'connect')
      opts.trackOk = S.trackConnects(state.track, q.from, q.to, 26);
    const res = S.tryCompleteQuest(state.quests, state.x, state.z, state.time, opts);
    if (res && !res.failed) {
      toast(`Quest complete: ${q.title} — +${q.rewardSilver} silver, +${q.rewardSpikes} spikes`);
      hudCache = ''; saveGame();
    } else if (res && res.failed) {
      toast(res.failed === 'par' ? 'Too slow — the race is lost. Talk to retry.'
        : 'No railway connects them yet. Ride the whole way.');
      S.abandonQuest(state.quests); hudCache = '';
    }
  }
  hudTimer += dt;
  if (hudTimer > 0.4) {
    hudTimer = 0;
    if (state.mode !== 'canoe' && W.riverPointAt(state.x, state.z).d < 45)
      state.canoeS = nearestRiverS(state.x, state.z); // docked at your bank
    const changed = S.markNear(state.counters, state.x, state.z);
    if (changed.length) { hudCache = ''; toast(changed.map(s => s.split(':')[1]).join(' · ')); }
    updateHUD();
    drawMap(minimapCtx, 284, 228, false);
    if (mapOpen) drawMap($("world-map-canvas").getContext("2d"), 720, 520, true);
    // Context prompt (never in demo screenshots).
    const prompt = $('prompt');
    let text = '';
    if (!DEMO) {
      const q = nextQuest();
      if (!state.quests.activeId && q &&
          Math.hypot(state.x - q.from.x, state.z - q.from.z) < 7)
        text = `F — Talk to ${q.giver}`;
      else if (state.mode === 'walk' &&
          Math.hypot(state.x - state.horseX, state.z - state.horseZ) < 4)
        text = 'E — Mount your horse';
      else if (state.mode !== 'canoe' && state.mode !== 'train' && W.riverPointAt(state.x, state.z).d < 13)
        text = 'B — Take the canoe';
      else if (state.mode !== 'train' && state.track.converted >= 4) {
        const near = state.track.points.slice(0, state.track.converted + 1)
          .some(p => Math.hypot(p.x - state.x, p.z - state.z) < 10);
        if (near) text = 'R — Board your train';
      }
    }
    prompt.textContent = text;
    prompt.style.display = text ? 'block' : 'none';
  }
  saveTimer += dt;
  if (saveTimer > 6) { saveTimer = 0; saveGame(); }
  // ----- place models -----
  const bobAmp = state.mode === 'horse' ? Math.min(1, Math.abs(state.speed) / 12) : 0;
  // Bob never lifts hooves off the ground; rider counter-pitches upright.
  const bob = (Math.sin(state.time * 9) * 0.5 - 0.5) * 0.05 * bobAmp;
  hero.position.set(state.horseX, W.terrainHeightAt(state.horseX, state.horseZ) + bob, state.horseZ);
  hero.rotation.y = state.horseHeading; // every frame: heading = travel direction
  hero.rotation.x = Math.sin(state.time * 9 + 1) * 0.03 * bobAmp;
  rider.rotation.x = -hero.rotation.x - 0.07; // rider leans into the gallop
  if (state.mode === 'walk') {
    const wb = Math.abs(state.speed) > 0.3 ? Math.abs(Math.sin(state.time * 8)) * 0.06 : 0;
    walker.position.set(state.x, W.terrainHeightAt(state.x, state.z) + wb, state.z);
    walker.rotation.y = state.heading;
  }
  if (state.mode === 'train') {
    if (state.trainLine === 'trestle') {
      placeTrainUnits(train, s => { const p = trestlePointAt(s);
        return { x: p.x, y: p.y + 0.28, z: p.z, heading: p.heading }; },
        state.trainS, 1, 1);
    } else {
      placeTrainUnits(train, s => { const p = S.trackPointAt(state.track, s);
        return p && { x: p.x, y: W.terrainHeightAt(p.x, p.z) + 0.28,
          z: p.z, heading: p.heading }; }, state.trainS, 1, 1);
    }
  }
  { const p = riverAt(state.canoeS, state.canoeLat);
    const cy = W.WATER_Y + 1.27 + Math.sin(state.time * 1.7) * 0.05;
    canoe.position.set(p.x, cy, p.z); canoe.rotation.y = p.heading;
    canoe.rotation.z = Math.sin(state.time * 1.3) * 0.04;
    paddler.position.set(p.x, cy + 0.3, p.z); paddler.rotation.y = p.heading; }
  // ----- ambient life -----
  towerWheel.userData.spin.rotation.z += dt * 0.25;
  waterWheel.userData.spin.rotation.z -= dt * 0.5;
  farT += farDir * dt * 0.008;
  if (farT > 0.92 || farT < 0.08) farDir *= -1;
  { const p = farPath.getPointAt(farT), tg = farPath.getTangentAt(farT);
    farTrain.position.set(p.x, p.y + 0.7, p.z);
    farTrain.rotation.y = Math.atan2(tg.x * farDir, tg.z * farDir) + Math.PI / 2;
    smokePts.position.set(p.x, p.y + 3.4, p.z); }
  // Ambient trestle train with steam, ping-ponging the valley line.
  {
    const cycle = (state.time * 7 + 30) % (2 * trestleLength);
    const dir = cycle < trestleLength ? 1 : -1;
    const sArc = dir > 0 ? cycle : 2 * trestleLength - cycle;
    const p = trestlePointAt(sArc);
    const tg = railPath.getTangentAt(Math.max(0, Math.min(1, sArc / trestleLength)));
    ambientTrain.visible = !(state.mode === 'train' && state.trainLine === 'trestle');
    placeTrainUnits(ambientTrain, s => { const q = trestlePointAt(s);
      return { x: q.x, y: q.y + 0.28, z: q.z, heading: q.heading }; },
      sArc, dir, 1.22);
    trainSteam.visible = ambientTrain.visible;
    trainSteam.position.set(p.x + tg.x * dir * 1.9, p.y + 3.1, p.z + tg.z * dir * 1.9);
    trainSteam.rotation.y = Math.atan2(tg.x * dir, tg.z * dir);
    trainSteam.material.opacity = 0.34 + Math.sin(state.time * 6) * 0.08;
  }
  // Ambient river canoe paddling the Siltwater loop.
  {
    const sArc = (state.time * 2 + 220) % riverLength;
    const p = riverAt(sArc, 0.8);
    ambientCanoe.position.set(p.x,
      W.WATER_Y + 1.27 + Math.sin(state.time * 1.7) * 0.05, p.z);
    ambientCanoe.rotation.y = p.heading;
    ambientCanoe.rotation.z = Math.sin(state.time * 1.3) * 0.04;
  }
  // Gallop dust trailing the hooves.
  hoofDust.position.set(state.horseX,
    W.terrainHeightAt(state.horseX, state.horseZ) + 0.05, state.horseZ);
  hoofDust.rotation.y = state.horseHeading;
  hoofDust.material.opacity =
    state.mode === 'horse' ? Math.min(0.55, Math.abs(state.speed) / 40) : 0;
  birds.position.x = Math.sin(state.time * 0.05) * 6;
  birds.position.y = Math.sin(state.time * 0.4) * 0.6;
  dust.rotation.y = state.time * 0.01;
  sparkles.rotation.y = state.horseHeading; // oriented across the track at the join, never wandering
  sparkles.material.opacity = 0.85 + Math.sin(state.time * 5) * 0.15;
  sparkles.scale.setScalar(1.0);
  updateJoinFX(state.time, Math.abs(state.speed) > 2);
  marker.position.y += Math.sin(state.time * 3) * dt * 0.35;
  for (const wk of walkers) {
    const a = state.time * wk.speed + wk.phase;
    wk.g.position.set(wk.cx + Math.sin(a) * 5,
      W.terrainHeightAt(wk.cx, wk.cz) + Math.abs(Math.sin(state.time * 7 + wk.phase)) * 0.05,
      wk.cz + Math.cos(a) * 3);
    wk.g.rotation.y = Math.atan2(Math.cos(a) * 5, -Math.sin(a) * 3);
  }
  // Trail riders patrol their segments, turning at each end.
  for (const r of npcRiders) {
    r.t += r.dir * r.speed * dt;
    if (r.t > 1) { r.t = 1; r.dir = -1; }
    if (r.t < 0) { r.t = 0; r.dir = 1; }
    const x = r.a[0] + (r.b[0] - r.a[0]) * r.t;
    const z = r.a[1] + (r.b[1] - r.a[1]) * r.t;
    const bob = Math.abs(Math.sin(state.time * 6 + r.phase)) * 0.07;
    r.g.position.set(x, W.terrainHeightAt(x, z) + bob, z);
    const want = Math.atan2((r.b[0] - r.a[0]) * r.dir, (r.b[1] - r.a[1]) * r.dir);
    let d = want - r.g.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    r.g.rotation.y += d * Math.min(1, dt * 2.2);
  }
  // Headline banner: first few seconds of real play, then gone.
  if (DEMO !== 'cover' && DEMO !== 'cover2' && DEMO !== 'cover3' && performance.now() - bootT > 4500)
    document.body.classList.add('banner-gone');
  // ----- camera -----
  if (DEMO === 'cover3') {
    cover3Camera(state.horseX, state.horseZ, state.horseHeading);
  } else if (DEMO === 'cover2') {
    cover2Camera(state.horseX, state.horseZ, state.horseHeading);
  } else if (DEMO === 'cover' || (!chaseCam && !DEMO)) {
    // In front of the horse, 35deg to its side, low, looking back
    // along the travelled path. The rig tracks the gallop.
    coverCamera(state.horseX, state.horseZ, state.horseHeading);
  } else if (DEMO && demoCam) {
    cam.position.copy(demoCam.pos); cam.lookAt(demoCam.look);
  } else {
    // Chase camera: close, slight three-quarter (horse side visible,
    // horse never rotated for the camera), aimed at the rider so horse
    // + rider sit centred at ~25% of frame height, clear of the corner
    // HUD panels. Wheel zooms around the per-mode base distance.
    const dist = Math.max(5, (CHASE_DIST[state.mode] || 10.6) + camZoom);
    const back = state.heading + Math.PI + 0.17 + camYaw;
    const groundY = W.terrainHeightAt(state.x, state.z);
    const desired = new V(
      state.x + Math.sin(back) * dist,
      groundY + dist * 0.33,
      state.z + Math.cos(back) * dist);
    const aim = new V(state.x + Math.sin(state.heading) * 1.3,
      groundY + 1.85, state.z + Math.cos(state.heading) * 1.3);
    if (snapCam) { cam.position.copy(desired); camTarget.copy(aim); snapCam = false; }
    else {
      cam.position.lerp(desired, Math.min(1, dt * 5));
      camTarget.lerp(aim, Math.min(1, dt * 6));
    }
    cam.lookAt(camTarget);
  }
}
// ---------- declared screenshot autopilot setups ----------
let demoCam = null;
if (DEMO === 'cover') {
  // One of 15 real gallop moments down main street (moment 0..14):
  // the autopilot gallops south from a different point on the street,
  // laying track, camera in front. No state is faked for the shot.
  const moment = Math.max(0, Math.min(14, Number(params.get('moment') || 7)));
  const mz = -6 + moment * 1.05;
  state.x = 0.1; state.z = mz; state.heading = START_HEADING;
  state.horseX = state.x; state.horseZ = state.z; state.horseHeading = START_HEADING;
  state.speed = S.SPEEDS.horse * 1.65; // full gallop
  seedTrackTo(state.x, state.z);
  S.markNear(state.counters, state.x, state.z);
  setMode('horse');
} else if (DEMO === 'cover2') {
  // Declared cover-rebuild moment: the courier gallops east-south-east
  // out of Ribbon Flats on the track that curves back through town and
  // up the trestle (seeded from the trestle foot, converted behind the
  // hooves by the real track system). Camera low in front, 33 degrees
  // to the side, 42-degree lens. Ambient trestle train, river canoe
  // and reacting residents are live world systems, not props.
  const heading = Number(params.get('c2heading') || -10) * Math.PI / 180; // south, straight along the trestle line
  state.x = Number(params.get('c2x') || -4.4);
  state.z = Number(params.get('c2z') || 13.7);
  state.heading = heading;
  state.horseX = state.x; state.horseZ = state.z; state.horseHeading = heading;
  state.speed = S.SPEEDS.horse * 1.65; // full gallop
  seedTrackTo(state.x, state.z, heading, [[-1.3, -3], [-2.2, 2], [-3.1, 7]]); // one straight line: hooves -> trestle foot
  S.markNear(state.counters, state.x, state.z);
  cam.fov = Number(params.get('c2fov') || 45);
  cam.updateProjectionMatrix();
  setMode('horse');
} else if (DEMO === 'cover3') {
  // Declared bold-cover moment: the courier gallops south-east out of
  // Ribbon Flats on the one straight line from the wind tower through
  // town, track converting under the hooves behind it toward the
  // tower at frame centre. Camera in front and beside the gallop;
  // midday sun lights the hero's camera side, nothing in front of it.
  const heading = Number(params.get('c3heading') || 75) * Math.PI / 180;
  state.x = Number(params.get('c3x') || 4);
  state.z = Number(params.get('c3z') || 24);
  state.heading = heading;
  state.horseX = state.x; state.horseZ = state.z; state.horseHeading = heading;
  state.speed = S.SPEEDS.horse * 1.65; // full gallop
  seedTrackTo(state.x, state.z, heading,
    [[-2, -2], [-2, 7], [-2.5, 15]]); // one track curving from town to the hooves, tower beyond
  S.markNear(state.counters, state.x, state.z);
  cam.fov = Number(params.get('c3fov') || 52);
  cam.updateProjectionMatrix();
  setMode('horse');
} else if (DEMO === 'town') {
  // Walking up to quest giver Ana Beltran and talking to her: the
  // autopilot uses the real talk() flow, dialogue panel open. The
  // moment is picked so the ambient trestle train has already crossed
  // behind town (whole train on the far curve, no car looming over
  // the street); every system still runs live from this clock.
  state.time = 4.6;
  state.horseX = START_X; state.horseZ = START_Z; state.horseHeading = START_HEADING;
  state.x = 3.6; state.z = -0.6; state.heading = Math.atan2(5.4 - 3.6, -2.6 + 0.6);
  setMode('walk');
  talk(); // opens Ana's dialogue (gold ! marker over her)
  demoCam = { pos: new V(0.4, 2.7, 4.6), look: new V(4.6, 1.5, -2.4) };
} else if (DEMO === 'train') {
  // Whole train from the side, crossing the elevated trestle with the
  // wind tower behind. Autopilot boards the trestle line mid-crossing.
  state.trainLine = 'trestle';
  state.trainS = trestleLength * 0.30;
  const p = trestlePointAt(state.trainS);
  state.x = p.x; state.z = p.z; state.heading = p.heading;
  state.trainSpeed = S.SPEEDS.train * 0.55;
  setMode('train');
  demoCam = { pos: new V(p.x + 25, p.y + 3.2, p.z + 3), look: new V(p.x - 6, p.y + 1.2, p.z - 7) };
} else if (DEMO === 'canoe') {
  state.canoeS = nearestRiverS(64, 60); state.canoeLat = 0.6;
  const p = riverAt(state.canoeS, state.canoeLat);
  state.x = p.x; state.z = p.z; state.heading = p.heading;
  setMode('canoe');
  demoCam = { pos: new V(p.x - 14, 5.4, p.z - 17), look: new V(p.x + 13, -0.2, p.z + 5) };
} else if (DEMO === 'map') {
  toggleMap(true);
} else {
  setMode(state.mode);
}
$('world-map-title').textContent =
  `RIBBON FRONTIER — ${W.TOWNS.length} TOWNS · ${W.LANDMARKS.length} LANDMARKS · ${S.QUESTS.length} QUESTS · ${W.RESIDENTS.length} RESIDENTS`;
updateHUD();
drawMap(minimapCtx, 284, 228, false);
let lastRender = 0, adaptTimer = 0;
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now();
  // Demo frames hold a camera: render periodically, not full-speed, so
  // software rendering can present a finished frame for screenshots.
  if (DEMO && state.ready && now - lastRender < 600) return;
  lastRender = now;
  const rawDt = (now - lastT) / 1000;
  const dt = Math.min(0.05, rawDt);
  lastT = now;
  if (rawDt > 0) fpsEMA = fpsEMA ? fpsEMA * 0.95 + (1 / rawDt) * 0.05 : 1 / rawDt;
  update(dt);
  // Adaptive quality: step supersampling down if frames stay slow.
  adaptTimer += dt;
  if (!DEMO && adaptTimer > 3 && fpsEMA > 0 && fpsEMA < 24 && SUPER > 1) {
    adaptTimer = 0;
    SUPER = SUPER > 1.5 ? 1.5 : SUPER > 1.25 ? 1.25 : 1;
    renderer.setPixelRatio(SUPER);
    composer.setSize(innerWidth * SUPER, innerHeight * SUPER);
  }
  renderer.info.autoReset = false;
  renderer.info.reset();
  composer.render();
  renderer.info.autoReset = true;
  frameCount++;
  if (frameCount >= (DEMO ? 1 : 2)) state.ready = true;
  // Evidence for tools/verify-gameplay.mjs, all from live state:
  // horse+rider screen rect (fraction of frame), props in the ahead
  // cone outside town, banner state, canoe state.
  let heroScreen = null;
  {
    // Project real points on the horse+rider (hat top, hooves, nose,
    // tail, centre) — not the 3D bounding box, whose corners overstate
    // the on-screen size.
    const pt = (x, y, z) => hero.localToWorld(new V(x, y, z)).project(cam);
    const top = pt(0, 3.08, 0.1), hoof = pt(0, 0, 0), centre = pt(0, 1.55, 0);
    const nose = pt(0, 1.9, 2.1), tail = pt(0, 1.7, -1.6);
    const r3 = n => Math.round(n * 1000) / 1000;
    heroScreen = { cx: r3(centre.x / 2 + 0.5), cy: r3(0.5 - centre.y / 2),
      w: r3(Math.abs(nose.x - tail.x) / 2), h: r3(Math.abs(top.y - hoof.y) / 2) };
  }
  let propsAhead = 0;
  {
    const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
    const count = (x, z) => {
      const dx = x - state.x, dz = z - state.z, d = Math.hypot(dx, dz);
      if (d > 6 && d < 75 && (dx * fx + dz * fz) / d > 0.5) propsAhead++;
    };
    for (const p of propPositions) if (p.kind !== 'grass') count(p.x, p.z);
    for (const r of npcRiders) count(r.g.position.x, r.g.position.z);
  }
  const proj = (x, y, z) => { const q = new V(x, y, z).project(cam);
    return { x: Math.round((q.x / 2 + 0.5) * 1000) / 1000,
      y: Math.round((0.5 - q.y / 2) * 1000) / 1000 }; };
  const cover2Measure = {
    towerBase: proj(-14, 0, -44), towerTip: proj(-14, 36.8, -44),
    towerWheel: proj(-11.71, 18.3, -37.75),
    ambientTrain: proj(ambientTrain.userData.units[0].position.x,
      ambientTrain.userData.units[0].position.y + 1.5,
      ambientTrain.userData.units[0].position.z),
    ambientCanoe: proj(ambientCanoe.position.x, ambientCanoe.position.y + 0.8,
      ambientCanoe.position.z),
    copperHollow: proj(-72, 4, -58), copperHeadframe: proj(-86, 28, -72),
    riverWest: proj(-42, 0, -12), trestleFoot: proj(-1.3, 0.4, -3),
    camPos: { x: Math.round(cam.position.x * 10) / 10,
      y: Math.round(cam.position.y * 10) / 10,
      z: Math.round(cam.position.z * 10) / 10 }, fov: cam.fov
  };
  window.__ribbonState = {
    heroScreen, propsAhead, cover2Measure,
    bannerGone: document.body.classList.contains('banner-gone'),
    canoe: { s: Math.round(state.canoeS * 10) / 10,
      lat: Math.round(state.canoeLat * 100) / 100,
      speed: Math.round(state.canoeSpeed * 10) / 10,
      riverDist: Math.round(W.riverPointAt(state.x, state.z).d * 10) / 10 },
    ready: state.ready, demo: DEMO, mode: state.mode,
    player: { x: Math.round(state.x * 10) / 10, z: Math.round(state.z * 10) / 10 },
    heading: Math.round(state.heading * 100) / 100,
    speed: Math.round(state.speed * 10) / 10,
    counters: S.counterSummary(state.counters, state.quests, state.track),
    activeQuest: state.quests.activeId,
    horse: { x: Math.round(state.horseX * 100) / 100, z: Math.round(state.horseZ * 100) / 100,
      heading: Math.round(state.horseHeading * 1000) / 1000,
      rotationY: Math.round(hero.rotation.y * 1000) / 1000,
      hoofClearance: Math.round((hero.position.y - W.terrainHeightAt(state.horseX, state.horseZ)) * 1000) / 1000,
      riderPitch: Math.round((hero.rotation.x + rider.rotation.x) * 1000) / 1000 },
    trackPoints: state.track.points.length, trackConverted: state.track.converted,
    drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    supersampling: SUPER, renderWidth: renderer.domElement.width, renderHeight: renderer.domElement.height,
    fps: Math.round(fpsEMA * 10) / 10
  };
}
frame();

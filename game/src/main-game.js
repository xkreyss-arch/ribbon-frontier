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
else if (DEMO) document.body.classList.add('banner-gone');
const bootT = performance.now();

const V = THREE.Vector3;
let sd = 11; // same seed as the concept scene: same street dressing
const R = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 16807) % 2147483647) / 2147483647);

// ---------- renderer / scene / camera (concept values) ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
let SUPER = params.get('quality') === 'low' ? 1 : 2; // 2x supersampling: 2560x1440 buffer at 1280x720, downscaled by the compositor
renderer.setPixelRatio(SUPER);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);

const sc = new THREE.Scene();
sc.fog = new THREE.FogExp2(0xd9a074, 0.0045);
const sunDir = new V(-0.75, 0.36, -0.12).normalize();
const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1500);
// Horse travel heading: galloping SOUTH out of Ribbon Flats along its
// own laid track. The horse is NEVER rotated for the camera; the cover
// camera sits IN FRONT of the horse, ~35 degrees to its side, low at
// rider-chest height, looking back along the path it has travelled:
// plain dirt trail in the foreground, the glowing dirt->rail join under
// the hooves, finished railway behind rising onto the trestle, town
// residents reacting on both sides, wind tower beyond.
const START_X = 0.3, START_Z = 7;
const START_HEADING = Math.atan2(0.3 - 0, 7 - 2); // last track segment, due south
const COVER_D = Number(params.get('coverD') || 9.76); // 12.2/1.25: hero 25% bigger than the earlier cover
const COVER_A = Number(params.get('coverA') || -35) * Math.PI / 180; // 35deg to the west side, in front: hero right, tower left clear of headline
const COVER_LOOK_BACK = Number(params.get('coverLook') || 6); // look back along travelled path
const COVER_LOOK_SIDE = Number(params.get('coverSide') || -3.2);
const COVER_CAM_Y = Number(params.get('coverCamY') || 2.5);
const COVER_LOOK_Y = Number(params.get('coverLookY') || 2.9); // tilted up: empty foreground ground < 1/4 of frame, tower complete
function coverCamera(hx, hz, heading) {
  const a = heading + COVER_A;
  cam.position.set(hx + Math.sin(a) * COVER_D, COVER_CAM_Y, hz + Math.cos(a) * COVER_D);
  cam.lookAt(hx - Math.sin(heading) * COVER_LOOK_BACK + Math.cos(heading) * COVER_LOOK_SIDE,
    COVER_LOOK_Y, hz - Math.cos(heading) * COVER_LOOK_BACK - Math.sin(heading) * COVER_LOOK_SIDE);
}
coverCamera(START_X, START_Z, START_HEADING);

// ---------- sky dome + image-based light (concept shader) ----------
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false,
  uniforms: { s: { value: new V(-0.55, 0.12, -0.8).normalize() } },
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 s;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);
vec3 c=mix(vec3(1.0,.55,.28),vec3(.72,.42,.38),smoothstep(0.,.1,y));c=mix(c,vec3(.09,.17,.34),smoothstep(.08,.42,y));
float m=max(dot(v,s),0.);c+=vec3(1.,.55,.2)*pow(m,8.)*.5+vec3(1.,.8,.5)*pow(m,200.)*1.5;
vec2 uv=v.xz/(v.y+.12);float k=smoothstep(.48,.8,fb(uv*vec2(.7,1.9)+3.));
vec3 cl=mix(vec3(.35,.2,.27),vec3(1.25,.62,.3),smoothstep(.45,.75,fb(uv*vec2(.9,2.4)+9.))+pow(m,4.));
c=mix(c,cl,k*smoothstep(0.02,.12,y)*.85);gl_FragColor=vec4(c,1.);}` });
sc.add(new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), skyMat));
{ const e = new THREE.Scene();
  e.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
  sc.environment = new THREE.PMREMGenerator(renderer).fromScene(e).texture;
  sc.environmentIntensity = 0.55; }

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

// ---------- ground: concept colours, terrain from world-data ----------
const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) +
         (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
const fb = (x, y) => ns(x, y) * 0.55 + ns(x * 2.3, y * 2.3) * 0.3 + ns(x * 6, y * 6) * 0.15;
{
  const g = new THREE.PlaneGeometry(520, 520, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [],
    a = new THREE.Color(0x9a5a34), b = new THREE.Color(0xc98d55),
    d = new THREE.Color(0x6e3f28), green = new THREE.Color(0x5d7a45), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = fb(x * 0.12, z * 0.12);
    c.copy(a).lerp(b, n).lerp(d, Math.max(0, fb(x * 0.5 + 9, z * 0.5) - 0.55) * 2);
    if (Math.abs(x) < 7 && z < 16 && z > -48) // packed main street + wheel ruts
      c.lerp(d, Math.exp(-((Math.abs(x) - 1.7) ** 2) * 5) * 0.5 + 0.18);
    const rv = W.riverPointAt(x, z);
    if (rv.d < 16) c.lerp(green, Math.max(0, 1 - rv.d / 16) * 0.45); // riverbank grass
    col.push(c.r, c.g, c.b);
    p.setY(i, W.terrainHeightAt(x, z));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const bump = cv(512, 512, q => { q.fillStyle = '#ddd'; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) { const v = R(120, 255) | 0;
      q.fillStyle = `rgb(${v},${v},${v})`; q.beginPath();
      q.arc(R(0, 512), R(0, 512), R(0.5, 2.6), 0, 7); q.fill(); } });
  bump.repeat.set(90, 90);
  const ground = add(g, M(0xffffff, { vertexColors: true, map: bump, bumpMap: bump,
    bumpScale: 2, roughness: 1 }));
  ground.castShadow = false; ground.userData.noMerge = true;
}
// River water ribbon following the world-data river.
let waterMat;
{
  const pts = W.RIVER.map(([x, z]) => new V(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const N = 160, pos = [], uv = [], ix = [];
  for (let i = 0; i <= N; i++) { const t = i / N, q = curve.getPoint(t), tg = curve.getTangent(t);
    const side = new V(-tg.z, 0, tg.x).normalize().multiplyScalar(5.2);
    pos.push(q.x - side.x, W.WATER_Y + 0.75, q.z - side.z, q.x + side.x, W.WATER_Y + 0.75, q.z + side.z);
    uv.push(t * 40, 0, t * 40, 1);
    if (i < N) { const a2 = i * 2; ix.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  waterMat = M(0x2e6b73, { roughness: 0.38, metalness: 0.05,
    emissive: 0x0d2e33, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  waterMat.envMapIntensity = 0.35;
  const water = add(g, waterMat); water.castShadow = false; water.userData.noMerge = true;
}
// Rocks + dry grass, instanced (concept).
{
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0),
    M(0x8a5438, { flatShading: true }), 600), o = new THREE.Object3D();
  for (let i = 0; i < 600; i++) { const x = R(-60, 60), z = R(-90, 40);
    o.position.set(x, W.terrainHeightAt(x, z), z);
    const s = R(0.02, 0.12) * (Math.abs(x) > 7 ? 2 : 1);
    o.scale.set(s, s * 0.6, s); o.rotation.set(R(0, 6), R(0, 6), 0);
    o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = im.receiveShadow = true; im.userData.noMerge = true; WORLD.add(im);
}
{
  const bl = new THREE.ConeGeometry(0.02, 0.42, 3); bl.translate(0, 0.2, 0);
  const im = new THREE.InstancedMesh(bl, M(0xc7a05a), 4500), o = new THREE.Object3D();
  let k = 0;
  while (k < 4500) { const x = R(-70, 70), z = R(-90, 60);
    if (Math.abs(x) < 3.6 && z < 16) continue;
    if (W.riverPointAt(x, z).d < 7) continue;
    for (let j = 0; j < 12 && k < 4500; j++) {
      const gx = x + R(-0.25, 0.25), gz = z + R(-0.25, 0.25);
      o.position.set(gx, W.terrainHeightAt(gx, gz), gz);
      o.rotation.set(R(-0.5, 0.5), 0, R(-0.5, 0.5));
      o.scale.setScalar(R(0.5, 1.3)); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } }
  im.receiveShadow = true; im.userData.noMerge = true; WORLD.add(im);
}
// Canyon mesas (concept positions + two more framing the valley).
function mesa(x, z, rad, h) {
  const g = new THREE.CylinderGeometry(rad * 0.72, rad * 1.25, h, 48, 26, false),
    p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { let px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const a = Math.atan2(pz, px), u = (py / h + 0.5),
      f = 1 + (fb(a * 5 + x, u * 2) - 0.5) * 0.45 + (ns(a * 22, x) - 0.5) * 0.14 + (ns(u * 14, z) - 0.5) * 0.13;
    p.setXYZ(i, px * f, py, pz * f);
    const s = ns(u * 17, 3); c.setHSL(0.035 + s * 0.035, 0.52, 0.24 + s * 0.2);
    col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = add(g, M(0xe2bd96, { vertexColors: true, flatShading: true }), x, h / 2 - 1, z);
  m.castShadow = false; return m;
}
[[-120, -170, 22, 42], [-70, -200, 16, 38], [95, -160, 26, 48], [48, -190, 14, 40],
 [140, -90, 30, 36], [-150, -60, 28, 34], [12, -240, 30, 38], [-20, -260, 18, 44],
 [70, -110, 9, 26], [-160, 40, 30, 32], [165, 30, 28, 30], [0, 210, 36, 30],
 // Canyon ridge filling the sky gaps behind the street (sky band <=30%).
 [-38, -185, 24, 44], [28, -205, 26, 42], [-95, -140, 20, 38], [62, -150, 18, 40]
].forEach(a => mesa(...a));

// ---------- wood, signs, false-front houses (concept) ----------
const wd = M(0xffffff, { map: plank(22, 42, 27) }),
  wdD = M(0xffffff, { map: plank(18, 40, 17) }),
  trim = M(0xd8c09a),
  iron = M(0x2b2a2c, { metalness: 0.85, roughness: 0.38 }),
  glass = M(0x241810, { emissive: 0xffa443, emissiveIntensity: 1.6, roughness: 0.2 });
const walls = [[14, 48, 34], [28, 35, 40], [200, 18, 30], [40, 30, 48], [8, 35, 28]]
  .map(a => M(0xffffff, { map: plank(...a) }));
const sign = (t, w, h, p, x, y, z) => {
  const tx = cv(512, 128, g => { g.fillStyle = '#3a2314'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#d9b376'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 108);
    g.fillStyle = '#f3dcae'; g.font = 'bold 66px "DejaVu Serif"';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, 68, 450); });
  add(new THREE.PlaneGeometry(w, h), M(0xffffff, { map: tx }), x, y, z, p);
};
function house(x, z, face, name, i, parent = WORLD) {
  const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
  g.rotation.y = face; parent.add(g);
  const w = R(5.2, 6.8), h = R(5, 6.6), m = walls[i % 5];
  box(w, h, 4, m, 0, h / 2, -2, g); box(w + 0.3, 1.1, 0.35, m, 0, h + 0.5, 0.05, g);
  box(w * 0.55, 0.7, 0.3, m, 0, h + 1.35, 0.05, g);
  box(w + 0.55, 0.18, 0.6, trim, 0, h + 1.08, 0.05, g);
  box(w * 0.6, 0.16, 0.5, trim, 0, h + 1.75, 0.05, g);
  box(w + 0.4, 0.22, 2.3, wd, 0, 0.25, 1.1, g);
  box(w + 0.6, 0.16, 2.4, wdD, 0, 3, 1.15, g).rotation.x = 0.1;
  for (let k = 0; k < 4; k++) { const px = -w / 2 + k * w / 3;
    cyl(0.09, 0.1, 2.8, wdD, px, 1.6, 2.15, g);
    beam(new V(px, 2.5, 2.15), new V(px + 0.35, 2.9, 2.15), 0.04, wdD, g); }
  const win = (wx, wy, ww, hh) => { box(ww + 0.2, hh + 0.2, 0.1, trim, wx, wy, 0.04, g);
    box(ww, hh, 0.08, glass, wx, wy, 0.08, g);
    box(0.06, hh, 0.05, wdD, wx, wy, 0.14, g); box(ww, 0.06, 0.05, wdD, wx, wy, 0.14, g);
    box(ww + 0.35, 0.1, 0.2, trim, wx, wy - hh / 2 - 0.12, 0.12, g);
    for (const s of [-1, 1]) box(0.28, hh, 0.08, walls[(i + 2) % 5], wx + s * (ww / 2 + 0.26), wy, 0.08, g); };
  for (let k = -1; k <= 1; k++) win(k * w * 0.3, 4.35, 0.75, 1.15);
  win(-w * 0.3, 1.65, 1, 1.3); win(w * 0.3, 1.65, 1, 1.3);
  box(1.2, 2.3, 0.12, wdD, 0, 1.5, 0.05, g); box(1.4, 0.14, 0.16, trim, 0, 2.72, 0.08, g);
  sign(name, w * 0.72, w * 0.18, g, 0, h + 0.45, 0.24);
  for (let k = 0; k < 4; k++) { const bx = R(-w / 2, w / 2);
    if (Math.abs(bx) > 0.8) { cyl(0.3, 0.3, 0.8, wd, bx, 0.78, R(1, 1.8), g, 14);
      for (const y of [0.55, 1]) add(new THREE.TorusGeometry(0.31, 0.025, 6, 20), iron, bx, y, 0, g).rotation.x = Math.PI / 2; } }
  for (const s of [-1, 1]) { const lx = s * 1;
    box(0.2, 0.3, 0.2, glass, lx, 2.45, 0.3, g); box(0.28, 0.06, 0.28, iron, lx, 2.64, 0.3, g); }
  contactDisc(0, 0.04, 0.6, w + 3.4, 7.5, g);
  colliders.push({ x, z, r: 3.6 });
  return g;
}
// Ribbon Flats: the concept street, house for house.
['SALOON', 'GENERAL STORE', 'POST OFFICE', 'BLACKSMITH', 'HOTEL'].forEach((n, i) => {
  house(-11.5 - R(0, 0.6), -3 - i * 7.6, Math.PI / 2 - 0.04, n, i);
  house(12 + R(0, 0.8), -5 - i * 7.8, -Math.PI / 2 + 0.04,
    ['SHERIFF', 'BAKERY', 'STABLES', 'TAILOR', 'ASSAY'][i], i + 2);
});
// The other four towns reuse the same false-front builder on their own
// streets, so every town on the map is a real place you can ride into.
const TOWN_SIGNS = [
  [], ['ASSAY', 'MINE OFFICE', 'BUNKHOUSE', 'POWDER', 'CANTINA', 'SMITHY'],
  ['FERRY', 'MILL', 'FISH SMOKE', 'CANOE SHOP', 'INN', 'NET LOFT'],
  ['CHAPEL', 'WELLS', 'HERB SHOP', 'SCHOOL', 'BAKERY', 'STABLES'],
  ['CORRAL', 'RIBBON DYE', 'COOKHOUSE', 'WAGON SHOP', 'STORIES', 'WATCH']];
for (let t = 1; t < 5; t++) {
  const town = W.TOWNS[t], signs = TOWN_SIGNS[t];
  for (let i = 0; i < 3; i++) {
    house(town.x - 11, town.z + 8 - i * 8, Math.PI / 2, signs[i], i + t);
    house(town.x + 11, town.z + 4 - i * 8, -Math.PI / 2, signs[i + 3], i + t + 2);
  }
  // Town well / notice board at the street centre.
  cyl(0.9, 1.0, 0.9, M(0x8a7a68), town.x, W.terrainHeightAt(town.x, town.z) + 0.45, town.z);
  cyl(0.07, 0.07, 2.6, wdD, town.x - 1, W.terrainHeightAt(town.x, town.z) + 1.3, town.z);
  cyl(0.07, 0.07, 2.6, wdD, town.x + 1, W.terrainHeightAt(town.x, town.z) + 1.3, town.z);
  box(2.4, 0.14, 1.6, wdD, town.x, W.terrainHeightAt(town.x, town.z) + 2.7, town.z);
}

// ---------- people: faces, clothes, distinct actions ----------
const SKIN = [0xc98a62, 0x8d5a3b, 0xe0ab84, 0x6f432c];
const SHIRTS = [0x8f2f22, 0x2f5560, 0xc8a15a, 0xe1d3bd, 0x4d5e32, 0x5a3455, 0x243f55, 0xa63a24];
const PANTS = [0x3b2f28, 0x2e3a4a, 0x6b4a2e, 0x4a3b2e];
const HATS = [0x2b1a10, 0xb98c4e, 0x6e2b20, 0x3a3a3a];
const HAIR = [0x1c1108, 0x3a2412, 0x6b4a2e, 0x9a9a92, 0x8a3b1c];
function person(x, y, z, ry, opt = {}, parent = WORLD) {
  const i = opt.i ?? 0, pose = opt.pose ?? (i % 6), dress = opt.dress ?? (i % 3 === 1);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  g.scale.setScalar(opt.scale ?? (i % 9 === 4 ? 0.78 : 1)); parent.add(g);
  const sm = M(SKIN[i % 4], { roughness: 0.6 }), sh = M(SHIRTS[i % 8], { roughness: 0.9 }),
    pa = M(PANTS[i % 4]), ht = M(HATS[i % 4], { roughness: 0.75 }),
    hair = M(HAIR[i % 5], { roughness: 0.85 }), bt = M(0x2a1b12, { roughness: 0.55 });
  for (const k of [-1, 1]) { const st = pose === 1 ? k * 0.22 : 0;
    loft([[k * 0.12, 0.95, 0, 0.11, 0.11], [k * 0.13, 0.52, st * 0.5, 0.085, 0.085],
      [k * 0.13, 0.1, st, 0.07, 0.07]], dress ? sm : pa, g, 8);
    box(0.15, 0.13, 0.28, bt, k * 0.13, 0.07, st + 0.05, g, 0.05); }
  if (dress) { const skirt = cyl(0.17, 0.42, 0.85, sh, 0, 0.62, 0, g, 18); skirt.scale.z = 0.8; }
  loft([[0, 0.9, 0, 0.19, 0.13], [0, 1.12, 0, 0.17, 0.12], [0, 1.42, 0, 0.24, 0.14],
    [0, 1.56, 0, 0.12, 0.09]], sh, g, 12);
  if (i % 2 === 0) box(0.34, 0.42, 0.3, M(0x3b2012, { roughness: 0.6 }), 0, 1.28, 0, g, 0.09); // vest
  add(new THREE.TorusGeometry(0.17, 0.03, 8, 24), bt, 0, 0.96, 0, g).rotation.x = Math.PI / 2;
  if (i % 4 === 2) add(new THREE.TorusGeometry(0.12, 0.045, 8, 20),
    M(0xc3261b, { roughness: 0.7 }), 0, 1.58, 0, g).rotation.x = Math.PI / 2; // neckerchief
  // Arms by pose: 0 stand, 1 walk swing, 2 wave, 3 carry crate, 4 sweep, 5 point.
  for (const k of [-1, 1]) {
    let e, ha;
    if (pose === 2 && k > 0) { e = [k * 0.44, 1.55, 0.05]; ha = [k * 0.42, 1.88, 0.08]; }
    else if (pose === 3) { e = [k * 0.38, 1.12, 0.22]; ha = [k * 0.2, 1.02, 0.42]; }
    else if (pose === 4) { e = [k * 0.34, 1.14, 0.18]; ha = [k * 0.16, 0.86, 0.4]; }
    else if (pose === 5 && k > 0) { e = [k * 0.42, 1.42, 0.2]; ha = [k * 0.5, 1.44, 0.52]; }
    else { e = [k * 0.35, 1.14, pose === 1 ? -k * 0.12 : 0.02];
      ha = [k * 0.36, 0.86, pose === 1 ? -k * 0.22 : 0.1]; }
    loft([[k * 0.23, 1.45, 0, 0.08, 0.08], [...e, 0.055, 0.055], [...ha, 0.042, 0.042]], sh, g, 8);
    add(new THREE.SphereGeometry(0.055, 10, 8), sm, ...ha, g);
  }
  if (pose === 3) box(0.44, 0.36, 0.4, wd, 0, 1.05, 0.42, g, 0.02); // carried crate
  if (pose === 4) { beam(new V(0.1, 1.0, 0.38), new V(0.28, 0.08, 0.72), 0.022, wdD, g);
    box(0.3, 0.16, 0.1, M(0xc7a05a), 0.3, 0.1, 0.76, g, 0.03); } // broom
  // Head with face: eyes, nose, hair, hat variants.
  const head = add(new THREE.SphereGeometry(0.135, 14, 10), sm, 0, 1.73, 0, g);
  head.scale.y = 1.15;
  for (const k of [-1, 1])
    add(new THREE.SphereGeometry(0.016, 8, 6), M(0x140b07), k * 0.05, 1.76, 0.125, g);
  add(new THREE.ConeGeometry(0.028, 0.07, 8), sm, 0, 1.7, 0.14, g).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.14, 16, 12, 0, 7, 0, 1.7), hair, 0, 1.76, -0.02, g);
  if (dress) add(new THREE.SphereGeometry(0.075, 10, 8), hair, 0, 1.82, -0.13, g); // bun
  const hatType = i % 3;
  if (hatType === 0) { cyl(0.29, 0.29, 0.03, ht, 0, 1.85, 0, g, 24);
    cyl(0.12, 0.15, 0.17, ht, 0, 1.95, 0, g, 18); }
  else if (hatType === 1) { cyl(0.2, 0.2, 0.025, ht, 0, 1.84, 0, g, 24);
    add(new THREE.SphereGeometry(0.13, 16, 10, 0, 7, 0, 1.5), ht, 0, 1.85, 0, g); } // bowler
  else { cyl(0.24, 0.26, 0.04, ht, 0, 1.86, 0, g, 24);
    cyl(0.13, 0.16, 0.12, ht, 0, 1.93, 0, g, 18);
    box(0.3, 0.05, 0.05, M(0xc3261b), 0, 1.89, 0, g, 0.02); } // ribbon band
  contactDisc(0, 0.03, 0, 0.85, 0.85, g);
  return g;
}
// All 40 named residents at their world-data spots (merged per town).
const walkers = [];
for (let t = 0; t < 5; t++) {
  const townGroup = new THREE.Group(); WORLD.add(townGroup);
  W.RESIDENTS.filter(r => r.town === t).forEach(r => {
    const i = W.RESIDENTS.indexOf(r);
    const onBoardwalk = t === 0 && Math.abs(r.x) > 7;
    const y = W.terrainHeightAt(r.x, r.z) + (onBoardwalk ? 0.36 : 0);
    // Ribbon Flats residents face the street and the southbound courier,
    // reacting to the railway snapping into place: waving and pointing.
    const ry = t === 0 ? (r.x < 0 ? 1.05 : -1.05) + (i % 3 - 1) * 0.22 : R(0, 6.28);
    if (i % 5 === 3 && t > 0) { // a few residents stroll their street
      const p = person(r.x, y, r.z, ry, { i, pose: 1 }, sc);
      mergeInto(p);
      walkers.push({ g: p, cx: r.x, cz: r.z, phase: R(0, 6.28), speed: R(0.25, 0.45) });
    } else person(r.x, y, r.z, ry, { i, pose: t === 0 ? (i % 2 ? 2 : 5) : undefined }, townGroup);
  });
  mergeInto(townGroup);
}
// Extra street townsfolk so the cover street is alive (concept had 12),
// all reacting to the courier: waving (2) and pointing (5) at the join.
{
  const extras = new THREE.Group(); WORLD.add(extras);
  [[-4.8, 0, 1.5, 1.0], [4.9, 0, 3.5, -1.0], [-5.0, 0, -5, 1.1], [5.2, 0, -8, -1.1],
   [-5.2, 0, -1.2, 0.9], [6.8, 0.36, -14, -1.1], [-7.8, 0.36, -20, 1.1],
   [7.6, 0, -24, -0.9], [-4.6, 0, -24, 1.2], [4.8, 0, -28, -1.0],
   [-5.4, 0, 8.5, 0.9], [5.6, 0, -16, -1.2], [-4.7, 0, -11, 1.15], [4.7, 0, -20, -1.05]
  ].forEach((p, i) => person(p[0], p[1], p[2], p[3],
    { i: i + 40, pose: i % 2 ? 2 : 5 }, extras));
  mergeInto(extras);
}
// Market stalls, carts and barrels crowding both sides of the trail so
// no large empty dirt survives in the cover frame.
{
  const stripe = (a, b) => cv(256, 128, g => { for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 128); } });
  const canopies = [M(0xffffff, { map: stripe('#c3261b', '#e8d3a8'), side: THREE.DoubleSide }),
    M(0xffffff, { map: stripe('#1f5a58', '#e8d3a8'), side: THREE.DoubleSide }),
    M(0xffffff, { map: stripe('#d6a45c', '#8f2f22'), side: THREE.DoubleSide })];
  const stall = (x, z, ry, ci) => {
    const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
    g.rotation.y = ry; WORLD.add(g);
    for (const [px, pz] of [[-1.4, -0.8], [1.4, -0.8], [-1.4, 0.8], [1.4, 0.8]])
      cyl(0.06, 0.07, 2.5, wdD, px, 1.25, pz, g);
    box(3.1, 0.16, 1.9, wd, 0, 1.02, 0, g, 0.03); // counter
    box(3.1, 0.85, 0.14, wdD, 0, 0.55, 0.85, g);
    const can = box(3.6, 0.08, 2.5, canopies[ci % 3], 0, 2.62, 0, g, 0.02);
    can.rotation.x = 0.16;
    for (let i = 0; i < 5; i++) // goods: crates, sacks, jars on the counter
      box(0.42, 0.34, 0.42, i % 2 ? wd : M(0xc8a15a), -1.2 + i * 0.6, 1.28, R(-0.4, 0.4), g, 0.04);
    for (const bx of [-1.9, 1.9]) { cyl(0.32, 0.36, 0.85, wd, bx, 0.43, 0.5, g, 14);
      add(new THREE.TorusGeometry(0.34, 0.025, 6, 20), iron, bx, 0.62, 0.5, g).rotation.x = Math.PI / 2; }
    contactDisc(0, 0.04, 0, 4.6, 3.6, g);
    colliders.push({ x, z, r: 2.1 });
  };
  stall(-7.0, -5.5, Math.PI / 2, 0); stall(7.2, -10.5, -Math.PI / 2, 1);
  stall(-7.2, -17, Math.PI / 2, 2); stall(7.0, 2.5, -Math.PI / 2, 0);
  stall(-7.4, 6.5, Math.PI / 2, 1); stall(7.4, -22, -Math.PI / 2, 2);
  // Hand carts + barrel clusters along both edges of the dirt.
  const cart = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
    g.rotation.y = ry; WORLD.add(g);
    box(1.5, 0.5, 2.4, wd, 0, 0.85, 0, g, 0.05);
    box(1.3, 0.45, 2.1, M(0xc8a15a), 0, 1.25, 0, g, 0.12); // hay / sacks load
    for (const s of [-1, 1]) { const w = new THREE.Group();
      w.position.set(s * 0.85, 0.55, 0.2); w.rotation.y = Math.PI / 2; g.add(w);
      add(new THREE.TorusGeometry(0.55, 0.05, 8, 32), wdD, 0, 0, 0, w);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
        beam(new V(), new V(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0), 0.025, wd, w); } }
    beam(new V(-0.5, 0.8, 1.2), new V(-0.5, 0.25, 2.3), 0.04, wdD, g);
    beam(new V(0.5, 0.8, 1.2), new V(0.5, 0.25, 2.3), 0.04, wdD, g);
    contactDisc(0, 0.04, 0, 3.2, 4.4, g);
    colliders.push({ x, z, r: 1.7 });
  };
  cart(-6.4, -11.5, 0.4); cart(6.6, -16.5, -0.5); cart(-6.6, 11, 0.2);
  for (const [x, z] of [[-5.8, 0.5], [5.7, -6], [-5.9, -21], [5.8, 9], [-6, -27], [6.1, -27.5]])
    for (let i = 0; i < 3; i++)
      cyl(0.3, 0.34, 0.82, wd, x + (i % 2) * 0.68, 0.41, z + Math.floor(i / 2) * 0.68, WORLD, 14);
}

// ---------- hero horse + courier (concept model, rider separable) ----------
const hero = new THREE.Group();
hero.position.set(START_X, 0.02, START_Z);
hero.rotation.y = START_HEADING;
hero.scale.setScalar(1.12);
sc.add(hero);
const coat = M(0x5a2b14, { roughness: 0.55 }), maneM = M(0x140b07, { roughness: 0.6 }),
  leather = M(0x3b2012, { roughness: 0.45, metalness: 0.1 });
const horseBody = new THREE.Group(); hero.add(horseBody);
loft([[0, 1.36, -0.95, 0.16, 0.2], [0, 1.38, -0.7, 0.37, 0.4], [0, 1.27, -0.25, 0.34, 0.39],
  [0, 1.27, 0.25, 0.34, 0.4], [0, 1.38, 0.62, 0.35, 0.44], [0, 1.36, 0.92, 0.2, 0.28]], coat, horseBody, 28);
loft([[0, 1.45, 0.6, 0.24, 0.36], [0, 1.82, 0.98, 0.16, 0.26], [0, 2.13, 1.18, 0.11, 0.19],
  [0, 2.27, 1.3, 0.1, 0.14]], coat, horseBody);
loft([[0, 2.33, 1.2, 0.12, 0.12], [0, 2.24, 1.36, 0.14, 0.17], [0, 2.03, 1.55, 0.085, 0.11],
  [0, 1.86, 1.67, 0.075, 0.085], [0, 1.8, 1.7, 0.04, 0.04]], coat, horseBody);
add(new THREE.SphereGeometry(0.085, 14, 10), M(0x8a5a3a, { roughness: 0.6 }), 0, 1.84, 1.66, horseBody)
  .scale.set(0.9, 0.85, 1.1); // lighter muzzle
for (const k of [-1, 1]) {
  const ear = add(new THREE.ConeGeometry(0.05, 0.2, 10), coat, k * 0.08, 2.47, 1.22, horseBody);
  ear.rotation.z = -k * 0.2;
  add(new THREE.ConeGeometry(0.028, 0.12, 8), M(0xc98a7a), k * 0.08, 2.45, 1.25, horseBody)
    .rotation.z = -k * 0.2; // inner ear
  add(new THREE.SphereGeometry(0.03, 10, 8), maneM, k * 0.135, 2.24, 1.4, horseBody); // eye
  add(new THREE.SphereGeometry(0.011, 8, 6), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 }),
    k * 0.155, 2.26, 1.42, horseBody); // eye shine
  add(new THREE.SphereGeometry(0.026, 8, 6), maneM, k * 0.045, 1.83, 1.72, horseBody); // nostril
  add(new THREE.TorusGeometry(0.098, 0.014, 6, 20), leather, 0, 1.97, 1.585, horseBody).rotation.x = -0.65;
}
const leg = (k, pts) => { const RR = [[0.16, 0.2], [0.09, 0.11], [0.062, 0.07], [0.05, 0.055], [0.065, 0.065]];
  loft(pts.map((p, i) => [k * 0.21, p[0], p[1], RR[i][0], RR[i][1]]), coat, horseBody, 14);
  const e = pts[4];
  cyl(0.055, 0.07, 0.16, M(0xe8dcc8, { roughness: 0.7 }), k * 0.21, e[0] + 0.04, e[1], horseBody); // sock
  cyl(0.07, 0.095, 0.13, maneM, k * 0.21, e[0] - 0.05, e[1], horseBody); }; // hoof
// Gallop stride, all four legs clear and hooves on the ground
// (endpoint y=0.12 -> hoof sole at y~0): forelegs reaching forward,
// hind legs driving back, nothing tucked or hidden.
leg(1, [[1.3, 0.68], [0.82, 0.92], [0.52, 1.12], [0.28, 1.08], [0.12, 1.1]]);
leg(-1, [[1.3, 0.68], [0.84, 0.78], [0.54, 0.86], [0.28, 0.8], [0.12, 0.82]]);
leg(1, [[1.35, -0.68], [0.9, -0.78], [0.58, -1.08], [0.3, -1.16], [0.12, -1.18]]);
leg(-1, [[1.35, -0.68], [0.92, -0.66], [0.6, -0.92], [0.32, -0.98], [0.12, -1.0]]);
// Tail: core loft + individual strands.
loft([[0, 1.55, -0.93, 0.07, 0.07], [0, 1.5, -1.22, 0.11, 0.11], [0, 1.08, -1.45, 0.13, 0.1],
  [0, 0.68, -1.5, 0.03, 0.03]], maneM, horseBody, 10);
for (let i = 0; i < 22; i++) { const a = R(-0.09, 0.09);
  loft([[a, 1.52, -1.05, 0.02, 0.014], [a * 2.2, 1.12, -1.42, 0.016, 0.01],
    [a * 3, R(0.55, 0.85), -1.52, 0.003, 0.003]], maneM, horseBody, 5); }
// Mane strands along the crest (concept).
for (let i = 0; i < 46; i++) { const t = i / 45, p = new V(R(-0.03, 0.03), 2.42 - t * 0.78, 1.19 - t * 0.74);
  loft([[p.x, p.y, p.z, 0.035, 0.02], [p.x + R(0.08, 0.2), p.y - R(0.05, 0.2), p.z - R(0.1, 0.28), 0.022, 0.012],
    [p.x + R(0.1, 0.28), p.y - R(0.1, 0.34), p.z - R(0.2, 0.45), 0.004, 0.004]], maneM, horseBody, 5); }
const blanketTex = cv(256, 256, g => { const cols = ['#1f5a58', '#c3261b', '#e8d3a8', '#243f55'];
  cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 64, 256, 64); });
  g.fillStyle = '#ffc65c'; for (let x = 16; x < 256; x += 32) g.fillRect(x, 120, 16, 16); });
box(0.8, 0.07, 0.86, M(0xffffff, { map: blanketTex, roughness: 0.95 }), 0, 1.66, 0.02, horseBody, 0.03);
box(0.5, 0.16, 0.66, leather, 0, 1.73, 0.02, horseBody, 0.08);
box(0.14, 0.2, 0.12, leather, 0, 1.86, 0.34, horseBody, 0.05);
box(0.46, 0.22, 0.12, leather, 0, 1.84, -0.3, horseBody, 0.06);
for (const k of [-1, 1]) { box(0.2, 0.38, 0.44, leather, k * 0.45, 1.35, -0.5, horseBody, 0.09);
  box(0.22, 0.14, 0.46, M(0x6b3d1f), k * 0.45, 1.53, -0.5, horseBody, 0.06); }
const bedroll = cyl(0.14, 0.14, 0.8, M(0x8a7350), 0, 1.92, -0.5, horseBody, 16);
bedroll.rotation.z = Math.PI / 2;
contactDisc(0, 0.03, 0, 2.1, 3.1, horseBody);
mergeInto(horseBody);
// Rider in its own group so walk mode can dismount.
const rider = new THREE.Group(); hero.add(rider);
{
  const jk = M(0x243f55, { roughness: 0.85 }), jeans = M(0x35302e), sk = M(0xc28660, { roughness: 0.6 });
  for (const k of [-1, 1]) {
    loft([[k * 0.14, 1.88, -0.02, 0.13, 0.13], [k * 0.4, 1.66, 0.34, 0.11, 0.11],
      [k * 0.47, 1.14, 0.24, 0.075, 0.075]], jeans, rider, 12);
    box(0.15, 0.14, 0.32, leather, k * 0.48, 1.07, 0.3, rider, 0.05);
    add(new THREE.TorusGeometry(0.09, 0.015, 6, 14), iron, k * 0.48, 1.04, 0.34, rider).rotation.y = Math.PI / 2;
    beam(new V(k * 0.45, 1.65, 0.12), new V(k * 0.48, 1.1, 0.34), 0.012, leather, rider);
    loft([[k * 0.25, 2.42, 0.04, 0.1, 0.1], [k * 0.34, 2.12, 0.16, 0.075, 0.075],
      [k * 0.13, 2.03, 0.5, 0.05, 0.05]], jk, rider, 12);
    add(new THREE.SphereGeometry(0.065, 12, 10), leather, k * 0.11, 2.02, 0.55, rider);
    beam(new V(k * 0.11, 2.02, 0.55), new V(k * 0.1, 1.93, 1.62), 0.011, leather, rider);
  }
  loft([[0, 1.82, -0.03, 0.2, 0.16], [0, 2.06, 0, 0.19, 0.14], [0, 2.38, 0.05, 0.27, 0.17],
    [0, 2.55, 0.07, 0.12, 0.1]], jk, rider, 20);
  box(0.4, 0.5, 0.34, M(0x6e2b20, { roughness: 0.8 }), 0, 2.2, 0.02, rider, 0.12); // vest
  const rHead = add(new THREE.SphereGeometry(0.15, 24, 18), sk, 0, 2.74, 0.1, rider);
  rHead.scale.y = 1.12;
  for (const k of [-1, 1])
    add(new THREE.SphereGeometry(0.017, 8, 6), M(0x140b07), k * 0.055, 2.77, 0.235, rider);
  add(new THREE.SphereGeometry(0.158, 20, 14, 0, 7, 0, 1.9), maneM, 0, 2.76, 0.07, rider);
  const hatM = M(0x6a4326, { roughness: 0.7 });
  const brim = new THREE.CylinderGeometry(0.37, 0.37, 0.028, 40, 1), bp = brim.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setY(i, bp.getY(i) + x * x * 0.75); }
  brim.computeVertexNormals();
  add(brim, hatM, 0, 2.86, 0.1, rider);
  cyl(0.14, 0.175, 0.22, hatM, 0, 2.97, 0.1, rider, 24);
  cyl(0.178, 0.181, 0.055, leather, 0, 2.89, 0.1, rider, 24);
  const red = M(0xe02318, { emissive: 0xa01008, emissiveIntensity: 0.62, roughness: 0.55, side: THREE.DoubleSide });
  add(new THREE.TorusGeometry(0.13, 0.06, 10, 24), red, 0, 2.56, 0.09, rider).rotation.x = Math.PI / 2;
  // Long bright-red scarf: over 3 horse lengths (horse ~2.9 units,
  // scarf reaches z=-9.8 local, x1.12 hero scale = ~11 world units),
  // one smooth wave streaming back over the finished rails.
  const ribbonPts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10;
    ribbonPts.push(new V(Math.sin(t * Math.PI) * 1.05, 2.57 + Math.sin(t * Math.PI * 1.3) * 0.62 - t * 0.55,
      0.02 - t * 9.8)); }
  const rc = new THREE.CatmullRomCurve3(ribbonPts), rpos = [], ruv = [], rix = [], RN = 140;
  for (let i = 0; i <= RN; i++) { const t = i / RN, q = rc.getPoint(t),
      s = Math.sin(t * 6.5) * t * 0.16, ww = 0.3 * (1 - t * 0.4);
    rpos.push(q.x + s, q.y + ww / 2 + s * 0.5, q.z, q.x + s * 1.3, q.y - ww / 2 + s * 0.5, q.z);
    ruv.push(t, 0, t, 1);
    if (i < RN) { const a2 = i * 2; rix.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3); } }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rpos, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  rg.setIndex(rix); rg.computeVertexNormals();
  add(rg, red, 0, 0, 0, rider);
  mergeInto(rider);
}
// Walking courier (same outfit), hidden while mounted.
const walker = person(0, 0, 0, 0, { i: 6, pose: 1 }, sc);
walker.visible = false; mergeInto(walker);

// ---------- elevated trestle railway (concept path) ----------
const railPath = new THREE.CatmullRomCurve3(
  [[-1.3, 0.1, -3], [-0.4, 0.9, -8], [2.2, 2.8, -14], [4.6, 4.8, -22], [4.4, 6.4, -33],
   [0, 7.2, -46], [-12, 7.6, -60], [-28, 8, -74], [-60, 8, -90], [-105, 9, -120]]
    .map(a => new V(...a)));
function railway(curve, n, glow, sup = true) {
  const S2 = t => { const d = curve.getTangentAt(t); return new V(-d.z, 0, d.x).normalize(); };
  const steel = M(0x3a3532, { metalness: 0.9, roughness: 0.3 });
  for (const k of [-1, 1]) { const pts = [];
    for (let i = 0; i <= 200; i++) { const t = i / 200;
      pts.push(curve.getPointAt(t).addScaledVector(S2(t), k * 0.72).add(new V(0, 0.14, 0))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.06, 8), steel);
    if (glow) { const gp = pts.map(p => p.clone().add(new V(0, -0.1, 0))).filter((p, i) => i > 6 && i < 80);
      const gl = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gp), 200, 0.035, 6),
        M(0xffc04a, { emissive: 0xffa21a, emissiveIntensity: 3.2 }));
      gl.castShadow = false; } }
  // Sleepers instanced; trestle bents merged with the static world.
  const sleeper = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.11, 0.3), wd, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const t = i / n, q = curve.getPointAt(t), s = S2(t), d = curve.getTangentAt(t);
    o.position.set(q.x, q.y + 0.03, q.z);
    o.lookAt(q.clone().add(d).add(new V(0, 0.03, 0)));
    o.updateMatrix(); sleeper.setMatrixAt(i, o.matrix);
    if (sup && i % 5 == 0 && q.y > 0.7) { const top = [];
      for (const k of [-1, 1]) { const a = q.clone().addScaledVector(s, k * 0.8),
          b = q.clone().addScaledVector(s, k * (0.9 + q.y * 0.13));
        b.y = W.terrainHeightAt(b.x, b.z); beam(a, b, 0.1, wdD); top.push([a, b]); }
      for (let y = 0.15; y < 0.9; y += 0.33) {
        const L = top[0][0].clone().lerp(top[0][1], y), Rr = top[1][0].clone().lerp(top[1][1], y),
          L2 = top[0][0].clone().lerp(top[0][1], Math.min(1, y + 0.33)),
          R2 = top[1][0].clone().lerp(top[1][1], Math.min(1, y + 0.33));
        beam(L, Rr, 0.05, wdD); beam(L, R2, 0.035, wdD); beam(Rr, L2, 0.035, wdD); } } }
  sleeper.castShadow = sleeper.receiveShadow = true;
  sleeper.userData.noMerge = true; WORLD.add(sleeper);
}
railway(railPath, 300, false); // no glow here: glow lives only at the player's dirt->rail join
const farPath = new THREE.CatmullRomCurve3(
  [[90, 6, -95], [50, 9, -90], [15, 12, -100], [-30, 11, -120], [-90, 14, -135]]
    .map(a => new V(...a)));
railway(farPath, 200, false);
// Distant train running the far line (animated).
const farTrain = new THREE.Group(); sc.add(farTrain);
for (let i = 0; i < 4; i++) { const g = new THREE.Group();
  g.position.set(-i * 5.4, 0, 0); farTrain.add(g);
  box(4.6, 2, 2, i == 0 ? iron : walls[i], 0, 0.3, 0, g, 0.2);
  box(4.8, 0.3, 2.2, iron, 0, 1.45, 0, g);
  if (i == 3) cyl(0.45, 0.3, 1.4, iron, -1.5, 2.2, 0, g);
  for (let k = -1; k <= 1; k++) box(0.6, 0.6, 0.1, glass, k * 1.2, 0.6, 1.05, g); }
mergeInto(farTrain);
const smokePts = (() => { const pos = [];
  for (let i = 0; i < 60; i++) pos.push(R(-1, 1), R(0, 6), R(-1, 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const dot = cv(64, 64, q => { const l = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    l.addColorStop(0, 'rgba(255,255,255,.7)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = l; q.fillRect(0, 0, 64, 64); });
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf1cfae, size: 1.6,
    map: dot, transparent: true, opacity: 0.32, depthWrite: false }));
  sc.add(p); return p; })();

// ---------- landmark: colossal wind clock tower (concept) ----------
let towerWheel;
{
  const g = new THREE.Group(); g.position.set(-14, 0, -44); g.rotation.y = 0.35;
  g.scale.setScalar(0.8); WORLD.add(g); // at the street's end: full base-to-tip silhouette, ~45% of frame height
  const lv = [[6, 0], [5, 6], [4, 12], [3.2, 17], [2.8, 20]];
  for (let i = 0; i < 4; i++) { const [a, y0] = lv[i], [b, y1] = lv[i + 1];
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]])
      beam(new V(sx * a, y0, sz * a), new V(sx * b, y1, sz * b), 0.36, wdD, g);
    const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const [x1, z1] = C[k], [x2, z2] = C[(k + 1) % 4];
      beam(new V(x1 * a, y0, z1 * a), new V(x2 * b, y1, z2 * b), 0.11, wdD, g);
      beam(new V(x2 * a, y0, z2 * a), new V(x1 * b, y1, z1 * b), 0.11, wdD, g); }
    box(b * 2 + 1.6, 0.35, b * 2 + 1.6, wd, 0, y1, 0, g);
    for (let k = -b; k <= b; k += b / 2) box(0.3, 0.4, 0.3, glass, k, y1 + 0.55, b + 0.7, g); }
  box(12.5, 0.7, 12.5, M(0x8a6a4e, { roughness: 0.95 }), 0, 0.35, 0, g, 0.08); // stone plinth
  box(10.5, 0.5, 10.5, M(0x9a7a58, { roughness: 0.95 }), 0, 0.85, 0, g, 0.08);
  for (const [lx, lz] of [[5.6, 5.6], [-5.6, 5.6], [5.6, -5.6], [-5.6, -5.6]]) {
    cyl(0.09, 0.11, 2.6, wdD, lx, 1.9, lz, g);
    box(0.42, 0.55, 0.42, glass, lx, 3.4, lz, g); }
  box(5, 4, 5, walls[0], 0, 22.2, 0, g, 0.1);
  const clock = cv(256, 256, q => { q.fillStyle = '#f6e2b0'; q.beginPath();
    q.arc(128, 128, 122, 0, 7); q.fill(); q.strokeStyle = '#3a2011'; q.lineWidth = 12; q.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; q.beginPath();
      q.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      q.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); q.stroke(); }
    q.lineWidth = 9; q.beginPath(); q.moveTo(128, 128); q.lineTo(128, 48);
    q.moveTo(128, 128); q.lineTo(184, 150); q.stroke(); });
  add(new THREE.CircleGeometry(1.7, 40), M(0xffffff, { map: clock, emissive: 0xffffff,
    emissiveMap: clock, emissiveIntensity: 0.55 }), 0, 22.2, 2.56, g);
  const rf = add(new THREE.ConeGeometry(4.3, 3.6, 4), M(0x6e2a1c), 0, 26, 0, g);
  rf.rotation.y = Math.PI / 4;
  cyl(0.08, 0.08, 3, iron, 0, 28.8, 0, g);
  box(1.8, 0.9, 0.06, M(0xc3261b, { emissive: 0x4a0804, side: THREE.DoubleSide }), 0.95, 29.7, 0, g);
  contactDisc(0, 0.05, 0, 17, 17, g);
  colliders.push({ x: -14, z: -44, r: 6 });
  // Rotor wheel stays dynamic so it can turn in the wind.
  towerWheel = new THREE.Group(); towerWheel.position.set(-12.5, 12, -39.9);
  towerWheel.rotation.y = 0.35; towerWheel.scale.setScalar(0.8); sc.add(towerWheel);
  const wh = new THREE.Group(); towerWheel.add(wh);
  add(new THREE.TorusGeometry(5.4, 0.16, 8, 64), wdD, 0, 0, 0, wh);
  add(new THREE.TorusGeometry(2.2, 0.12, 8, 40), wdD, 0, 0, 0, wh);
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, d = new V(Math.cos(a), Math.sin(a), 0);
    beam(new V(), d.clone().multiplyScalar(5.4), 0.08, wdD, wh);
    const s = box(2.7, 1.15, 0.06, i % 2 ? M(0xe7d2a6, { side: THREE.DoubleSide })
      : M(0xa63a24, { side: THREE.DoubleSide }), d.x * 3.8, d.y * 3.8, 0.1, wh);
    s.rotation.z = a; s.rotation.x = 0.35; }
  cyl(0.6, 0.6, 0.8, iron, 0, 0, 0, wh).rotation.x = Math.PI / 2;
  mergeInto(wh);
  towerWheel.userData.spin = wh;
}

// ---------- other seven landmarks ----------
let waterWheel;
{
  const rock = M(0x9a5a38, { flatShading: true });
  // Ribbon Arch: natural stone arch west of town.
  { const [x, z] = [-52, -34], y = W.terrainHeightAt(x, z);
    const arch = add(new THREE.TorusGeometry(9, 2.6, 10, 28, Math.PI), rock, x, y, z);
    arch.rotation.y = 0.5; arch.scale.y = 1.35;
    cyl(2.8, 3.6, 7, rock, x - 8, y + 3, z + 4, WORLD, 10);
    cyl(2.8, 3.6, 7, rock, x + 8, y + 3, z - 4, WORLD, 10);
    colliders.push({ x, z, r: 5 }); }
  // Copper Crown headframe over the mine shaft.
  { const [x, z] = [-104, -96], y = W.terrainHeightAt(x, z);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]])
      beam(new V(x + sx * 5, y, z + sz * 5), new V(x + sx * 1.6, y + 24, z + sz * 1.6), 0.32, wdD);
    box(5.4, 0.4, 5.4, wd, x, y + 12, z); box(4, 0.4, 4, wd, x, y + 24, z);
    const wheel = add(new THREE.TorusGeometry(2.4, 0.22, 8, 32), iron, x, y + 21, z);
    wheel.rotation.y = Math.PI / 2;
    box(7, 3.4, 6, walls[3], x + 8, y + 1.7, z + 3);
    sign('COPPER CROWN', 5.5, 1.3, WORLD, x + 8, y + 4.2, z + 6.1);
    colliders.push({ x, z, r: 6 }); }
  // Siltwater waterwheel at the mill (turns).
  { const [x, z] = [112, 74], y = W.WATER_Y + 0.75;
    box(7, 5.5, 6, walls[1], x + 6, W.terrainHeightAt(x + 6, z) + 2.7, z);
    sign('SILTWATER MILL', 5.5, 1.3, WORLD, x + 6, W.terrainHeightAt(x + 6, z) + 6, z + 3.1);
    waterWheel = new THREE.Group(); waterWheel.position.set(x, y + 3.4, z); sc.add(waterWheel);
    const wh = new THREE.Group(); waterWheel.add(wh);
    add(new THREE.TorusGeometry(4.2, 0.24, 8, 40), wdD, 0, 0, 0, wh);
    add(new THREE.TorusGeometry(4.2, 0.24, 8, 40), wdD, 0, 0, 1.1, wh);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
      beam(new V(), new V(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0), 0.1, wdD, wh);
      const p = box(1.5, 0.9, 1.1, wd, Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0.55, wh);
      p.rotation.z = a; }
    cyl(0.4, 0.4, 1.8, iron, 0, 0, 0.55, wh).rotation.x = Math.PI / 2;
    mergeInto(wh); waterWheel.userData.spin = wh;
    colliders.push({ x, z, r: 5 }); }
  // Juniper Bell Chapel.
  { const [x, z] = [104, -104], y = W.terrainHeightAt(x, z);
    box(7, 6, 10, M(0xe8dcc0, { roughness: 0.9 }), x, y + 3, z, WORLD, 0.08);
    const roof = add(new THREE.ConeGeometry(5.6, 3.4, 4), M(0x5d7a45), x, y + 7.7, z);
    roof.rotation.y = Math.PI / 4; roof.scale.z = 1.5;
    box(2.6, 11, 2.6, M(0xe8dcc0), x, y + 5.5, z + 6.4, WORLD, 0.08);
    const spire = add(new THREE.ConeGeometry(2.1, 3.6, 4), M(0x5d7a45), x, y + 12.8, z + 6.4);
    spire.rotation.y = Math.PI / 4;
    add(new THREE.SphereGeometry(0.75, 14, 10), M(0xd6a45c, { metalness: 0.8, roughness: 0.3 }),
      x, y + 10.2, z + 6.4); // bell
    box(1.4, 2.6, 0.15, wdD, x, y + 1.3, z + 5.05);
    sign('JUNIPER CHAPEL', 5, 1.2, WORLD, x, y + 4.6, z + 5.06);
    colliders.push({ x, z, r: 6 }); }
  // Twin Mesas Gate: two pillars with a ribbon banner.
  { const [x, z] = [-70, 28];
    mesa(x - 13, z, 7, 30); mesa(x + 13, z, 7, 34);
    beam(new V(x - 9, 21, z), new V(x + 9, 22.5, z), 0.16, wdD);
    for (let i = 0; i < 9; i++)
      box(1.1, 1.7, 0.06, M(i % 2 ? 0xc3261b : 0xe8d3a8, { side: THREE.DoubleSide }),
        x - 8 + i * 2, 20.2 + i * 0.16, z); }
  // Sunspike Obelisk with glowing tip.
  { const [x, z] = [58, -40], y = W.terrainHeightAt(x, z);
    cyl(0.4, 2.2, 24, M(0xc98d55, { flatShading: true }), x, y + 12, z, WORLD, 6);
    add(new THREE.OctahedronGeometry(1.5), M(0xffc04a, { emissive: 0xffa21a, emissiveIntensity: 2.4 }),
      x, y + 25.6, z);
    contactDisc(x, y + 0.06, z, 10, 10);
    colliders.push({ x, z, r: 3.4 }); }
  // Ribbon Bridge over the river.
  { const [x, z] = [40, 74];
    box(4.6, 0.4, 30, wd, x, 1.7, z, WORLD, 0.06);
    for (const s of [-1, 1]) { box(0.18, 0.18, 30, wdD, x + s * 2.1, 2.9, z);
      for (let i = -3; i <= 3; i++) cyl(0.09, 0.09, 1.2, wdD, x + s * 2.1, 2.3, z + i * 4.4); }
    for (const dz of [-11, -4, 4, 11]) for (const s of [-1, 1])
      beam(new V(x + s * 1.8, 1.6, z + dz), new V(x + s * 2.6, W.WATER_Y, z + dz), 0.14, wdD);
    sign('RIBBON BRIDGE', 4.6, 1.1, WORLD, x, 3.8, z - 13);
    colliders.push({ x: x - 3.4, z, r: 1.6 }, { x: x + 3.4, z, r: 1.6 }); }
}
// Wagon, cacti, telegraph poles (concept).
{
  const g = new THREE.Group(); g.position.set(6.6, 0, -3.8); g.rotation.y = -0.35; WORLD.add(g);
  box(1.7, 0.55, 3, wd, 0, 1, 0, g, 0.05);
  const cov = add(new THREE.CylinderGeometry(0.95, 0.95, 2.5, 24, 8, true, -Math.PI / 2, Math.PI),
    M(0xe6d5b0, { side: THREE.DoubleSide }), 0, 1.3, 0, g);
  cov.rotation.x = -Math.PI / 2;
  for (let z = -1.2; z <= 1.2; z += 0.6)
    add(new THREE.TorusGeometry(0.96, 0.03, 6, 32, Math.PI), wdD, 0, 1.3, z, g);
  for (const x of [-1, 1]) for (const z of [-1.05, 1.05]) {
    const w = new THREE.Group(); w.position.set(x, 0.62, z); w.rotation.y = Math.PI / 2; g.add(w);
    add(new THREE.TorusGeometry(0.6, 0.055, 8, 40), wdD, 0, 0, 0, w);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
      beam(new V(), new V(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0), 0.025, wd, w); }
    cyl(0.1, 0.1, 0.2, iron, 0, 0, 0, w).rotation.x = Math.PI / 2; }
  contactDisc(0, 0.04, 0, 3.6, 4.6, g);
  colliders.push({ x: 6.6, z: -3.8, r: 1.9 });
}
const cac = M(0x4d6b3a);
for (const [x, z, s] of [[-6.6, 5, 1], [7.6, 3.5, 1.25], [10, -1, 0.9], [-8.8, 7, 1.4],
  [-19, -30, 1.6], [20, -22, 1.8], [24, -50, 2], [-16, -40, 1.4], [9.5, 8, 0.8],
  [-40, 10, 1.7], [36, -18, 1.5], [-58, -52, 1.9], [64, 24, 1.6]]) {
  const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
  g.scale.setScalar(s); WORLD.add(g);
  loft([[0, 0, 0, 0.24, 0.24], [0, 1.2, 0, 0.23, 0.23], [0, 2.3, 0, 0.2, 0.2]], cac, g, 14);
  for (const k of [-1, 1])
    loft([[0, 0.9 + k * 0.2, 0, 0.13, 0.13], [k * 0.55, 1 + k * 0.2, 0, 0.13, 0.13],
      [k * 0.6, 1.75 + k * 0.2, 0, 0.11, 0.11]], cac, g, 12);
  add(new THREE.SphereGeometry(0.09, 8, 6), M(0xd65a7a), 0, 2.42, 0, g); // cactus flower
}
for (let i = 0; i < 8; i++) { const z = 4 - i * 7;
  cyl(0.08, 0.11, 6, wdD, -6.9, 3, z); box(1.1, 0.09, 0.09, wdD, -6.9, 5.6, z);
  if (i < 7) { const pts = [];
    for (let k = 0; k <= 12; k++) { const u = k / 12;
      pts.push(new V(-6.9, 5.65 - Math.sin(u * Math.PI) * 0.45, z - u * 7)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 4), iron); } }
// Quest marker (gold !), birds, fine dust (small soft points, never blobs).
const marker = new THREE.Group(); sc.add(marker);
{
  const gm = M(0xffc93c, { emissive: 0xffaa10, emissiveIntensity: 2 });
  cyl(0.13, 0.07, 0.55, gm, 0, 0.28, 0, marker);
  add(new THREE.SphereGeometry(0.1, 12, 10), gm, 0, -0.18, 0, marker);
  mergeInto(marker);
}
const birds = new THREE.Group(); sc.add(birds);
for (let i = 0; i < 14; i++) { const x = R(-10, 40), y = R(16, 27), z = R(-110, -80);
  beam(new V(x - 0.8, y + 0.3, z), new V(x, y, z), 0.06, maneM, birds);
  beam(new V(x, y, z), new V(x + 0.8, y + 0.3, z), 0.06, maneM, birds); }
mergeInto(birds);
const dotTex = cv(64, 64, g => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  l.addColorStop(0, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
const dust = (() => { const pos = [];
  for (let i = 0; i < 900; i++) { const x = R(-16, 16), z = R(-42, 14);
    pos.push(x, R(0.1, 2.6), z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8b57e, size: 0.09,
    map: dotTex, transparent: true, opacity: 0.55, depthWrite: false }));
  sc.add(p); return p; })();
// Golden sparkles where dirt becomes rail (concept), repositioned live.
const sparkles = (() => { const pos = [];
  for (let i = 0; i < 90; i++) pos.push(R(-0.9, 0.9), R(0.05, 0.95) * R(), R(-0.45, 0.45));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(3, 1.8, 0.4),
    size: 0.07, map: dotTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending }));
  sc.add(p); return p; })();

// ---------- lights (concept: low warm sun, long soft shadows) ----------
sc.add(new THREE.HemisphereLight(0x9bb4e8, 0x8a4a2a, 0.95));
const sun = new THREE.DirectionalLight(0xffb066, 3.9);
sun.position.copy(sunDir).multiplyScalar(80).add(new V(0, 0, -12));
sun.target.position.set(0, 0, -12); sc.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(params.get('quality') === 'low' ? 1024 : 2048, params.get('quality') === 'low' ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 44, bottom: -44, far: 220 });
if (DEMO) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
const fill = new THREE.DirectionalLight(0xffd2a8, 0.9);
fill.position.set(10, 8, 20); sc.add(fill);
const rim = new THREE.PointLight(0xffa030, 6, 8, 1.6);
rim.position.set(-1, 1, -1); sc.add(rim);

// Merge the whole static world by material (instancing/merging = smooth).
mergeInto(WORLD);

// ---------- outside-town dressing: instanced, always something ahead ----------
// Rocks, cacti, dry grass, fence runs, signposts, camps and ruins are
// scattered over the whole playable valley (own seed, so the concept
// street dressing above is untouched), outside every town, off the main
// street and out of the river. One InstancedMesh per prop kind, so the
// desert costs a handful of draw calls however far you ride, and every
// heading outside town has props in view ahead (counted live in
// __ribbonState.propsAhead by tools/verify-gameplay.mjs).
const propPositions = []; // {x,z,kind} for the ahead-count evidence
const npcRiders = [];
{
  let ps = 987654321;
  const PR = (a = 0, b = 1) => { ps = (ps * 16807) % 2147483647; return a + (b - a) * (ps / 2147483647); };
  const clearOfTown = (x, z) =>
    Math.hypot(x, z) < 202 &&
    W.TOWNS.every(t => Math.hypot(x - t.x, z - t.z) > 27) &&
    W.LANDMARKS.every(l => Math.hypot(x - l.x, z - l.z) > 13) &&
    !(Math.abs(x) < 18 && z < 18 && z > -52) && // main street corridor
    W.riverPointAt(x, z).d > 9;
  const spot = () => {
    for (let i = 0; i < 60; i++) {
      const a = PR(0, Math.PI * 2), r = 30 + Math.sqrt(PR()) * 172;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (clearOfTown(x, z)) return [x, z];
    }
    return null;
  };
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, mats, kind, shadow = true) => {
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = shadow; im.receiveShadow = true;
    im.frustumCulled = false; im.userData.noMerge = true; sc.add(im);
    return im;
  };
  const mat4 = (x, z, ry, s, sy = s) => {
    dummy.position.set(x, W.terrainHeightAt(x, z), z);
    dummy.rotation.set(0, ry, 0); dummy.scale.set(s, sy, s);
    dummy.updateMatrix(); return dummy.matrix.clone();
  };
  const scatter = (n, kind, sMin, sMax, syFn) => {
    const mats = [];
    for (let i = 0; i < n; i++) {
      const p = spot(); if (!p) continue;
      const s = PR(sMin, sMax);
      mats.push(mat4(p[0], p[1], PR(0, 6.28), s, syFn ? syFn(s) : s));
      propPositions.push({ x: p[0], z: p[1], kind });
    }
    return mats;
  };
  // Rocks: pebbles to boulders.
  inst(new THREE.DodecahedronGeometry(1, 0), M(0x8a5438, { flatShading: true }),
    scatter(850, 'rock', 0.4, 2.2, s => s * PR(0.45, 0.8)));
  // Saguaro cacti: trunk + two arms merged into one instanced geometry.
  {
    const parts = [new THREE.CylinderGeometry(0.2, 0.27, 2.3, 10).translate(0, 1.15, 0)];
    for (const k of [-1, 1]) {
      parts.push(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 8)
        .rotateZ(Math.PI / 2).translate(k * 0.38, 1.1 + k * 0.18, 0));
      parts.push(new THREE.CylinderGeometry(0.11, 0.13, 0.9, 8)
        .translate(k * 0.64, 1.5 + k * 0.18, 0));
    }
    inst(mergeGeometries(parts), M(0x4d6b3a), scatter(380, 'cactus', 0.8, 1.9));
  }
  // Dry grass tufts across the whole valley (was centre-only).
  {
    const tuft = new THREE.ConeGeometry(0.2, 0.5, 4).translate(0, 0.22, 0);
    inst(tuft, M(0xb98d4e), scatter(3800, 'grass', 0.45, 0.95), 'grass', false);
  }
  // Fence runs: posts + two rails, following the terrain.
  {
    const posts = [], rails = [];
    for (let i = 0; i < 80; i++) {
      const p = spot(); if (!p) continue;
      const heading = PR(0, Math.PI * 2), n = 5 + Math.floor(PR(0, 4));
      const pts = [];
      for (let k = 0; k < n; k++) {
        const x = p[0] + Math.sin(heading) * k * 2.6;
        const z = p[1] + Math.cos(heading) * k * 2.6;
        if (!clearOfTown(x, z)) { pts.length = 0; break; }
        pts.push([x, z]);
      }
      if (pts.length < 3) continue;
      propPositions.push({ x: pts[0][0], z: pts[0][1], kind: 'fence' });
      for (const [x, z] of pts) posts.push(mat4(x, z, heading, 1));
      for (let k = 0; k < pts.length - 1; k++) for (const h of [0.55, 0.95]) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
        const a = new V(ax, W.terrainHeightAt(ax, az) + h, az);
        const b = new V(bx, W.terrainHeightAt(bx, bz) + h, bz);
        dummy.position.copy(a).add(b).multiplyScalar(0.5);
        dummy.quaternion.setFromUnitVectors(new V(0, 0, 1),
          b.clone().sub(a).normalize());
        dummy.scale.set(1, 1, a.distanceTo(b));
        dummy.updateMatrix(); rails.push(dummy.matrix.clone());
        dummy.quaternion.identity();
      }
    }
    inst(new THREE.BoxGeometry(0.14, 1.15, 0.14).translate(0, 0.57, 0), wdD, posts);
    inst(new THREE.BoxGeometry(0.07, 0.13, 1), wd, rails);
  }
  // Signposts at trail crossings: post + two pointing boards.
  {
    const mats = scatter(64, 'signpost', 0.95, 1.25);
    inst(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8).translate(0, 1.15, 0), wdD, mats);
    const board = mergeGeometries([
      new THREE.BoxGeometry(1.25, 0.26, 0.06).translate(0.5, 2.05, 0),
      new THREE.BoxGeometry(1.05, 0.24, 0.06).rotateY(0.7).translate(-0.38, 1.68, 0.18)]);
    inst(board, wd, mats);
  }
  // Camps: canvas tent, crate, banked fire.
  {
    const mats = scatter(24, 'camp', 0.9, 1.3);
    const tent = new THREE.ConeGeometry(1.9, 1.8, 4)
      .rotateY(Math.PI / 4).scale(1, 1, 1.45).translate(0, 0.9, 0);
    inst(tent, M(0xe6d5b0, { roughness: 0.95 }), mats);
    const crate = new THREE.BoxGeometry(0.7, 0.7, 0.7).translate(1.7, 0.35, 0.9);
    inst(crate, wd, mats);
    const fire = new THREE.ConeGeometry(0.34, 0.7, 7).translate(-1.6, 0.35, 1.1);
    inst(fire, M(0xff8a30, { emissive: 0xff6a10, emissiveIntensity: 1.6 }), mats);
  }
  // Ruins: broken pillars and a fallen lintel.
  {
    const pillars = [], lintels = [];
    for (let i = 0; i < 20; i++) {
      const p = spot(); if (!p) continue;
      const base = PR(0, 6.28);
      propPositions.push({ x: p[0], z: p[1], kind: 'ruin' });
      for (let k = 0; k < 4; k++) {
        const x = p[0] + Math.sin(base + k * 1.57) * 2.6;
        const z = p[1] + Math.cos(base + k * 1.57) * 2.6;
        pillars.push(mat4(x, z, PR(0, 6.28), PR(0.8, 1.2), PR(0.8, 4.2)));
      }
      lintels.push(mat4(p[0] + PR(-1, 1), p[1] + PR(-1, 1), base, 1, 1));
    }
    inst(new THREE.CylinderGeometry(0.42, 0.55, 1, 9).translate(0, 0.5, 0),
      M(0xc9a06a, { flatShading: true }), pillars);
    inst(new THREE.BoxGeometry(3.6, 0.5, 0.75).translate(0, 0.25, 0),
      M(0xb98d58, { flatShading: true }), lintels);
  }
  // Other riders on the trails: simple merged horse + rider, patrolling
  // open-desert segments between the towns so the valley feels ridden.
  const routes = [
    [[-6, 34], [26, 58]], [[30, 30], [64, 44]], [[-34, 18], [-66, 42]],
    [[-30, -6], [-58, -26]], [[34, -14], [66, -34]], [[16, -58], [48, -72]],
    [[-24, -62], [-56, -58]], [[58, 8], [78, 34]], [[-58, 6], [-80, 30]],
    [[8, 44], [-24, 58]], [[44, -52], [70, -66]], [[-44, -38], [-70, -52]],
    [[70, 62], [44, 58]], [[-70, 66], [-44, 60]]];
  const coats = [0x6e2b20, 0x243f55, 0x5d7a45, 0x8a5a2a, 0x4a2e4f, 0xa8461f];
  routes.forEach(([a, b], i) => {
    const g = new THREE.Group(); sc.add(g);
    const hide = M(i % 2 ? 0x5a3a22 : 0x7a4a26, { roughness: 0.75 });
    loft([[0, 1.32, -1.25, 0.34, 0.4], [0, 1.42, -0.2, 0.42, 0.46],
      [0, 1.5, 0.75, 0.36, 0.42], [0, 1.95, 1.35, 0.2, 0.26],
      [0, 2.05, 1.85, 0.13, 0.16]], hide, g, 12);
    for (const [lx, lz] of [[-0.26, 0.72], [0.26, 0.72], [-0.26, -0.95], [0.26, -0.95]])
      cyl(0.07, 0.055, 1.25, hide, lx, 0.62, lz, g, 8);
    box(0.55, 0.16, 0.7, leather, 0, 1.86, -0.1, g); // saddle
    const coat = M(coats[i % coats.length]);
    loft([[0, 1.95, -0.1, 0.21, 0.17], [0, 2.45, -0.02, 0.24, 0.17],
      [0, 2.72, 0.04, 0.12, 0.1]], coat, g, 12);
    add(new THREE.SphereGeometry(0.15, 14, 10), M(0xc28660, { roughness: 0.6 }), 0, 2.92, 0.06, g);
    cyl(0.3, 0.3, 0.03, M(0x6a4326), 0, 3.04, 0.06, g, 16);
    cyl(0.13, 0.16, 0.18, M(0x6a4326), 0, 3.13, 0.06, g, 12);
    for (const k of [-1, 1])
      loft([[k * 0.14, 2.0, -0.05, 0.09, 0.09], [k * 0.42, 1.55, 0.12, 0.07, 0.07],
        [k * 0.44, 1.15, 0.2, 0.06, 0.06]], M(0x2e3a4a), g, 8);
    mergeInto(g);
    npcRiders.push({ g, a, b, t: PR(0.05, 0.95), dir: i % 2 ? 1 : -1,
      speed: PR(0.012, 0.02), phase: PR(0, 6.28) });
  });
}

// ---------- post: bloom + ACES output, MSAA target (concept) ----------
const composer = new EffectComposer(renderer,
  new THREE.WebGLRenderTarget(innerWidth * SUPER, innerHeight * SUPER,
    { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1);
composer.setSize(innerWidth * SUPER, innerHeight * SUPER);
composer.addPass(new RenderPass(sc, cam));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.5, 0.95);
if (params.get('quality') === 'low') bloomPass.enabled = false;
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
addEventListener('resize', () => {
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth * SUPER, innerHeight * SUPER);
});

// ---------- player's own trail -> railway rendering ----------
const trackGroup = new THREE.Group(); sc.add(trackGroup);
const sleeperMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(2.2, 0.11, 0.3), wd, 6000);
sleeperMesh.castShadow = sleeperMesh.receiveShadow = true;
sleeperMesh.count = 0; trackGroup.add(sleeperMesh);
let railMeshes = [], dirtMesh = null;
const steelMat = M(0x4a423c, { metalness: 0.92, roughness: 0.28 });
const glowMat = M(0xffd76a, { emissive: 0xffa21a, emissiveIntensity: 3.4 }); // brightest thing in frame: the join
const dirtTex = cv(128, 128, g => { const im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const u = x / 127, v = y / 127;
    const a = Math.sin(Math.PI * u) ** 1.6 * Math.sin(Math.PI * v) ** 0.8;
    const i = (y * 128 + x) * 4;
    im.data[i] = 74; im.data[i + 1] = 42; im.data[i + 2] = 22;
    im.data[i + 3] = Math.round(215 * a); }
  g.putImageData(im, 0, 0); });
const dirtMat = new THREE.MeshStandardMaterial({ map: dirtTex, transparent: true,
  roughness: 1, side: THREE.DoubleSide, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -1 });
function rebuildTrack(track, riderX, riderZ) {
  const pts = track.points, o = new THREE.Object3D();
  let si = 0;
  // Sleepers every ~0.9 units along converted segments: finished
  // railway, never sparse loose planks.
  for (let i = 0; i < track.converted && i < pts.length - 1 && si < 6000; i++) {
    const a = pts[i], b = pts[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.round(segLen / 0.9));
    for (let j = 0; j < n && si < 6000; j++) {
      const t = (j + 0.5) / n, mx = a.x + (b.x - a.x) * t, mz = a.z + (b.z - a.z) * t;
      o.position.set(mx, W.terrainHeightAt(mx, mz) + 0.09, mz);
      o.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
      o.updateMatrix(); sleeperMesh.setMatrixAt(si++, o.matrix);
    }
  }
  sleeperMesh.count = si; sleeperMesh.instanceMatrix.needsUpdate = true;
  railMeshes.forEach(m => { trackGroup.remove(m); m.geometry.dispose(); });
  railMeshes = [];
  if (track.converted >= 2) {
    const conv = pts.slice(0, track.converted + 1);
    for (const k of [-1, 1]) {
      const rp = conv.map((p, i) => {
        const q = conv[Math.min(i + 1, conv.length - 1)], pr = conv[Math.max(i - 1, 0)];
        let dx = q.x - pr.x, dz = q.z - pr.z; const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        return new V(p.x - dz * k * 0.72, W.terrainHeightAt(p.x, p.z) + 0.2, p.z + dx * k * 0.72);
      });
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), Math.max(24, rp.length * 6), 0.06, 8),
        steelMat);
      tube.castShadow = tube.receiveShadow = true;
      trackGroup.add(tube); railMeshes.push(tube);
      // Glowing join at the conversion front, under the hooves.
      const gp = rp.slice(-3); // short glowing seam at the join, behind the hooves only
      if (gp.length > 2) {
        const glow = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gp), 60, 0.05, 8), glowMat);
        trackGroup.add(glow); railMeshes.push(glow);
      }
    }
    const front = pts[track.converted];
    sparkles.position.set(front.x, W.terrainHeightAt(front.x, front.z) + 0.25, front.z);
  }
  // Dirt trail strip on the unconverted tail behind the horse.
  if (dirtMesh) { trackGroup.remove(dirtMesh); dirtMesh.geometry.dispose(); dirtMesh = null; }
  const tail = pts.slice(Math.max(0, track.converted - 1));
  if (riderX !== undefined) tail.push({ x: riderX, z: riderZ });
  if (tail.length >= 2) {
    // Feathered, tapered dirt scuff between the conversion front and the
    // hooves — alpha fades at both edges and both ends, so it can never
    // read as a solid rectangular slab under the horse.
    const pos = [], uv = [], ix = [];
    tail.forEach((p, i) => {
      const q = tail[Math.min(i + 1, tail.length - 1)], pr = tail[Math.max(i - 1, 0)];
      let dx = q.x - pr.x, dz = q.z - pr.z; const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const y = W.terrainHeightAt(p.x, p.z) + 0.03;
      const taper = Math.sin(Math.PI * (i + 0.5) / tail.length) ** 0.7;
      const hw = 1.15 * taper;
      pos.push(p.x + dz * hw, y, p.z - dx * hw, p.x - dz * hw, y, p.z + dx * hw);
      uv.push(0, i / (tail.length - 1), 1, i / (tail.length - 1));
      if (i < tail.length - 1) { const a2 = i * 2; ix.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix); g.computeVertexNormals();
    dirtMesh = new THREE.Mesh(g, dirtMat);
    dirtMesh.receiveShadow = true; dirtMesh.renderOrder = 1;
    trackGroup.add(dirtMesh);
  }
}
// The plain dirt trail south out of town: stage one of the cover line.
// It is a real world feature (ride it and it converts like any trail);
// ahead of the horse it stays plain dirt, under the hooves it snaps
// into glowing sleepers and rails, behind it is finished railway.
{
  const pts = [[0.3, 3], [0.5, 10], [1.2, 18], [2.6, 27], [4.5, 38], [7, 52]];
  const pos = [], uv = [], ix = [];
  pts.forEach((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)], pr = pts[Math.max(i - 1, 0)];
    let dx = q[0] - pr[0], dz = q[1] - pr[1]; const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    const y = W.terrainHeightAt(p[0], p[1]) + 0.025, hw = 1.45;
    pos.push(p[0] + dz * hw, y, p[1] - dx * hw, p[0] - dz * hw, y, p[1] + dx * hw);
    uv.push(0, i / (pts.length - 1), 1, i / (pts.length - 1));
    if (i < pts.length - 1) { const a2 = i * 2; ix.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  const trail = new THREE.Mesh(g, dirtMat);
  trail.receiveShadow = true; trail.renderOrder = 1; sc.add(trail);
}
// Conversion join: finished rails behind the horse, plain dirt ahead.
// No loose beams, floating planks or glowing stubs in front of the
// hooves -- only the join's own rim light at the conversion front.
const joinFX = new THREE.Group(); sc.add(joinFX);
function updateJoinFX(time, moving) {
  const pts = state.track.points;
  const front = pts[Math.min(state.track.converted, pts.length - 1)];
  if (!front) { joinFX.visible = false; return; }
  joinFX.visible = true;
  const heading = state.horseHeading;
  joinFX.position.set(front.x, W.terrainHeightAt(front.x, front.z), front.z);
  joinFX.rotation.y = heading;
  rim.position.set(front.x, W.terrainHeightAt(front.x, front.z) + 1.1, front.z);
  rim.intensity = moving ? 16 : 8;
}
// ---------- player's train (runs on converted track + the trestle line) ----------
const train = new THREE.Group(); train.visible = false; sc.add(train);
{
  const loco = new THREE.Group(); train.add(loco);
  cyl(0.72, 0.72, 3.4, iron, 0, 1.25, 0.6, loco, 20).rotation.x = Math.PI / 2; // boiler
  box(1.9, 1.9, 1.7, M(0x6e2b20, { roughness: 0.5, metalness: 0.3 }), 0, 1.55, -1.9, loco, 0.08); // cab
  box(2.2, 0.18, 2.0, iron, 0, 2.6, -1.9, loco);
  box(2.0, 0.35, 5.6, iron, 0, 0.55, -0.4, loco);
  cyl(0.22, 0.34, 0.9, iron, 0, 2.25, 1.9, loco, 14); // stack
  cyl(0.3, 0.3, 0.5, M(0xd6a45c, { metalness: 0.85, roughness: 0.3 }), 0, 2.05, 0.9, loco, 14); // dome
  box(0.5, 0.5, 0.3, glass, 0, 1.5, 2.45, loco); // headlamp
  const cow = add(new THREE.ConeGeometry(1.05, 1.5, 4), M(0x8f2f22), 0, 0.55, 2.9, loco);
  cow.rotation.x = Math.PI / 2; cow.rotation.y = Math.PI / 4; cow.scale.y = 1; cow.scale.z = 0.6;
  for (const k of [-1, 1]) for (const z of [1.7, 0.2, -1.6, -2.4]) {
    const w = cyl(0.52, 0.52, 0.16, M(0x8f2f22, { metalness: 0.5, roughness: 0.4 }),
      k * 0.78, 0.52, z, loco, 20);
    w.rotation.z = Math.PI / 2; }
  sign('RIBBON', 1.7, 0.45, loco, 0, 1.9, -1.02);
  for (let c = 0; c < 2; c++) { const car = new THREE.Group();
    car.position.z = -6.4 - c * 5.6; train.add(car);
    box(2.0, 1.7, 4.6, walls[c + 1], 0, 1.35, 0, car, 0.1);
    box(2.3, 0.22, 4.9, iron, 0, 2.32, 0, car);
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1])
      box(0.08, 0.6, 0.7, glass, s * 1.02, 1.6, k * 1.4, car);
    for (const s of [-1, 1]) for (const z of [1.6, -1.6]) {
      const w = cyl(0.44, 0.44, 0.16, iron, s * 0.78, 0.44, z, car, 18);
      w.rotation.z = Math.PI / 2; } }
  contactDisc(0, 0.05, -5, 3.4, 17, train);
  mergeInto(train);
}
// ---------- canoe (river-constrained) ----------
const canoe = new THREE.Group(); sc.add(canoe);
{
  const hull = M(0x7a4a26, { roughness: 0.6 });
  loft([[0, 0.42, -2.2, 0.03, 0.03], [0, 0.18, -1.6, 0.34, 0.22], [0, 0.1, 0, 0.42, 0.26],
    [0, 0.18, 1.6, 0.34, 0.22], [0, 0.42, 2.2, 0.03, 0.03]], hull, canoe, 16);
  box(0.7, 0.08, 0.4, wd, 0, 0.34, -0.7, canoe);
  box(0.7, 0.08, 0.4, wd, 0, 0.34, 0.7, canoe);
  box(0.5, 0.3, 0.7, leather, 0, 0.36, -1.4, canoe, 0.08); // pack
  mergeInto(canoe);
}
const paddler = new THREE.Group(); paddler.visible = false; sc.add(paddler);
{
  const jk = M(0x243f55), sk = M(0xc28660, { roughness: 0.6 });
  loft([[0, 0.35, 0, 0.2, 0.16], [0, 0.75, 0.05, 0.24, 0.16], [0, 1.0, 0.08, 0.12, 0.1]], jk, paddler, 16);
  for (const k of [-1, 1])
    loft([[k * 0.24, 0.9, 0.05, 0.08, 0.08], [k * 0.42, 0.62, 0.3, 0.06, 0.06],
      [k * 0.3, 0.42, 0.62, 0.045, 0.045]], jk, paddler, 10);
  add(new THREE.SphereGeometry(0.15, 20, 14), sk, 0, 1.2, 0.1, paddler).scale.y = 1.12;
  cyl(0.3, 0.3, 0.03, M(0x6a4326), 0, 1.33, 0.1, paddler, 24);
  cyl(0.13, 0.16, 0.18, M(0x6a4326), 0, 1.42, 0.1, paddler, 18);
  beam(new V(0.3, 0.5, 0.7), new V(0.62, -0.15, 0.2), 0.03, wdD, paddler); // paddle
  box(0.16, 0.5, 0.05, wd, 0.66, -0.3, 0.14, paddler, 0.02);
  mergeInto(paddler);
}

// ---------- game state, save, starting seed ----------
const SAVE_KEY = 'ribbon-frontier-v2';
const state = {
  mode: 'horse', // horse | walk | train | canoe
  x: START_X, z: START_Z, heading: START_HEADING, speed: 0,
  horseX: START_X, horseZ: START_Z, horseHeading: START_HEADING,
  trainS: 0, trainSpeed: 0, trainLine: 'player', canoeS: 0, canoeLat: 0, canoeSpeed: 0,
  quests: S.createQuestState(), counters: S.createCounters(),
  track: S.createTrack(), time: 0, ready: false
};
// The courier galloped down main street under the trestle this morning:
// one continuous line — finished railway behind (rising onto the
// trestle), glowing join under the hooves, plain dirt trail ahead.
const SEED_ROUTE = [[0, -46], [4.4, -33], [4.6, -22], [2.2, -14], [-0.4, -8],
  [-1.3, -3], [0, 2], [START_X, START_Z]];
function seedTrackTo(endX, endZ) {
  state.track = S.createTrack();
  // Final approach straight along the horse's heading, so the horse
  // stands ON its track heading along it (never beside a bent end):
  // drop seed waypoints past the approach point, then run in straight.
  const approach = [endX - Math.sin(START_HEADING) * 7,
    endZ - Math.cos(START_HEADING) * 7];
  const route = SEED_ROUTE.slice(0, -1)
    .filter(([, z]) => z < approach[1]).concat([approach, [endX, endZ]]);
  for (let i = 0; i < route.length - 1; i++) {
    const [ax, az] = route[i], [bx, bz] = route[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6);
    for (let k = i === 0 ? 0 : 1; k <= steps; k++)
      S.recordTrailPoint(state.track, ax + (bx - ax) * k / steps, az + (bz - az) * k / steps);
  }
  S.convertTrail(state.track, endX, endZ, 0.6); // finished rails reach under the hooves; dirt ahead stays plain
  rebuildTrack(state.track, endX, endZ);
}
function seedArrival() {
  // Mid-game opening, honestly: you are the courier returning to a
  // valley you have already stitched. Six quests are completed through
  // the real accept/complete flow (silver and spikes really earned),
  // three towns reached, and Medicine for the Clock is under way.
  // Every HUD counter reads this live state; nothing is typed in.
  seedTrackTo(state.x, state.z);
  for (const [x, z] of [[0, -14], [-88, -78], [92, 52], [-52, -34], [40, 74]])
    S.markNear(state.counters, x, z);
  state.counters.landmarksFound['wind-tower'] = true; // tower in plain sight
  for (const id of ['q20', 'q09', 'q10', 'q02', 'q15', 'q16']) {
    const q = S.questById(id);
    if (S.acceptQuest(state.quests, id, 0))
      S.tryCompleteQuest(state.quests, q.to.x, q.to.z, 5,
        { radius: 11, trackOk: true, ignorePar: true });
  }
  S.acceptQuest(state.quests, 'q01', 0); // Medicine for the Clock, under way
}
function saveGame() {
  if (DEMO) return;
  try {
    localStorage.setItem(SAVE_KEY, S.serializeSave({
      player: { x: state.x, z: state.z, heading: state.heading },
      mode: state.mode === 'train' || state.mode === 'canoe' ? 'horse' : state.mode,
      quests: state.quests, counters: state.counters, track: state.track }));
  } catch (e) { /* storage unavailable: play on without saving */ }
}
function loadGame() {
  if (DEMO) return false;
  try {
    const s = S.parseSave(localStorage.getItem(SAVE_KEY) || '');
    if (!s) return false;
    state.x = s.player.x; state.z = s.player.z; state.heading = s.player.heading || 0;
    state.horseX = state.x; state.horseZ = state.z; state.horseHeading = state.heading;
    state.mode = s.mode === 'walk' ? 'walk' : 'horse';
    state.quests = Object.assign(S.createQuestState(), s.quests);
    state.counters = Object.assign(S.createCounters(), s.counters);
    state.track = Object.assign(S.createTrack(), s.track);
    rebuildTrack(state.track, state.x, state.z);
    return true;
  } catch (e) { return false; }
}
if (!loadGame()) seedArrival();

// ---------- HUD (all numbers live from systems) ----------
const $ = id => document.getElementById(id);
let toastTimer = 0;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.opacity = 0, 3200);
}
function nextQuest() {
  return S.QUESTS.find(q => state.quests.status[q.id] !== 'done' &&
    state.quests.activeId !== q.id) || null;
}
function questFocus() { // where the gold marker sits
  const active = state.quests.activeId ? S.questById(state.quests.activeId) : null;
  if (active) return { x: active.to.x, z: active.to.z, quest: active, kind: 'target' };
  const next = nextQuest();
  if (next) return { x: next.from.x, z: next.from.z, quest: next, kind: 'giver' };
  return null;
}
let hudCache = '';
function updateHUD() {
  const c = S.counterSummary(state.counters, state.quests, state.track);
  const focus = questFocus();
  const key = [c.towns, c.quests, c.landmarks, c.trackKm.toFixed(2), c.silver,
    focus ? focus.quest.id + focus.kind : '', state.mode].join('|');
  if (key === hudCache) return;
  hudCache = key;
  $('counters').innerHTML =
    `Towns <b>${c.towns}/${c.townsTotal}</b><br>Quests <b>${c.quests}/${c.questsTotal}</b><br>` +
    `Landmarks <b>${c.landmarks}/${c.landmarksTotal}</b><br>Track laid <b>${c.trackKm.toFixed(1)} km</b>`;
  if (focus) {
    const q = focus.quest;
    $('quest-title').textContent = q.title;
    $('quest-objective').textContent = focus.kind === 'giver'
      ? `Talk to ${q.giver}` : q.blurb;
    $('quest-reward').textContent =
      `Reward: ${q.rewardSilver} silver · ${q.rewardSpikes} rail spike${q.rewardSpikes > 1 ? 's' : ''}`;
  } else {
    $('quest-title').textContent = 'The Valley Is Stitched';
    $('quest-objective').textContent = `All ${S.QUESTS.length} quests complete. Ride free.`;
    $('quest-reward').textContent = `${c.silver} silver · ${c.spikes} rail spikes`;
  }
  for (const m of ['horse', 'walk', 'train', 'canoe'])
    $('travel-' + m).classList.toggle('active', state.mode === m);
  $('mode-label').textContent = state.mode.toUpperCase() +
    (state.mode === 'horse' && state.speed > 1 ? ` · ${Math.round(state.speed * 3.6)} km/h` : '');
  const f = questFocus();
  if (f) marker.position.set(f.x, W.terrainHeightAt(f.x, f.z) + 2.75, f.z);
  marker.visible = !!f;
}
function drawMap(ctx, w, h, big) {
  const X = x => (x + 150) / 300 * w, Y = z => (z + 135) / 250 * h;
  ctx.fillStyle = '#3a2412'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(214,164,92,.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(w * i / 6, 0);
    ctx.lineTo(w * i / 6, h); ctx.stroke(); ctx.beginPath();
    ctx.moveTo(0, h * i / 6); ctx.lineTo(w, h * i / 6); ctx.stroke(); }
  ctx.strokeStyle = '#4f8a93'; ctx.lineWidth = big ? 8 : 6; ctx.beginPath();
  W.RIVER.forEach(([x, z], i) => i ? ctx.lineTo(X(x), Y(z)) : ctx.moveTo(X(x), Y(z)));
  ctx.stroke();
  // The elevated trestle line, pale dashed.
  ctx.strokeStyle = 'rgba(232,211,168,.5)'; ctx.lineWidth = big ? 3 : 2;
  ctx.setLineDash([6, 5]); ctx.beginPath();
  [[-1,-3],[-0.4,-8],[2.2,-14],[4.6,-22],[4.4,-33],[0,-46],[-12,-60],[-28,-74],[-60,-90]]
    .forEach(([x, z], i) => i ? ctx.lineTo(X(x), Y(z)) : ctx.moveTo(X(x), Y(z)));
  ctx.stroke(); ctx.setLineDash([]);
  // Your laid railway: thick and glowing, with a bright core.
  if (state.track.points.length > 1) {
    const conv = state.track.points.slice(0, state.track.converted + 1);
    ctx.save();
    ctx.strokeStyle = '#ffb63a'; ctx.lineWidth = big ? 7 : 6;
    ctx.shadowColor = '#ffa21a'; ctx.shadowBlur = big ? 12 : 9;
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath();
    conv.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.z)) : ctx.moveTo(X(p.x), Y(p.z)));
    ctx.stroke(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2;
    ctx.beginPath();
    conv.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.z)) : ctx.moveTo(X(p.x), Y(p.z)));
    ctx.stroke(); ctx.restore();
  }
  const f = questFocus();
  if (f) { // dashed quest route from the player to the objective
    ctx.save();
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = big ? 4 : 3.5;
    ctx.setLineDash([8, 6]); ctx.beginPath();
    ctx.moveTo(X(state.x), Y(state.z)); ctx.lineTo(X(f.x), Y(f.z)); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }
  ctx.fillStyle = '#ffc93c';
  W.LANDMARKS.forEach(l => { ctx.beginPath(); const x = X(l.x), y = Y(l.z);
    ctx.moveTo(x, y - 7); ctx.lineTo(x + 6, y + 6); ctx.lineTo(x - 6, y + 6);
    ctx.closePath(); ctx.fill();
    if (big) { ctx.fillStyle = '#ffd9a0'; ctx.font = '11px Georgia';
      ctx.fillText(l.name, Math.min(x + 9, w - 150), y + 4); ctx.fillStyle = '#ffc93c'; } });
  W.TOWNS.forEach(t => { const x = X(t.x), y = Y(t.z);
    ctx.fillStyle = '#e8d3a8'; ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.strokeStyle = '#3a2314'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 6, y - 6, 12, 12);
    ctx.fillStyle = '#fff3d6'; ctx.font = `bold ${big ? 14 : 11.5}px Georgia`;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
    const label = big ? t.name : t.name.replace(' Camp', '');
    if (x > w - (big ? 170 : 118)) { ctx.textAlign = 'right'; ctx.fillText(label, x - 10, y + 4); ctx.textAlign = 'left'; }
    else ctx.fillText(label, x + 10, y + 4);
    ctx.shadowBlur = 0; });
  if (f) { ctx.fillStyle = '#ffc93c'; ctx.font = `bold ${big ? 28 : 22}px Georgia`;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    ctx.fillText('!', X(f.x) - 3, Y(f.z) - 12); ctx.shadowBlur = 0; }
  // Player arrow, pointing along the real heading.
  const px = X(state.x), py = Y(state.z), a = Math.atan2(Math.sin(state.heading), -Math.cos(state.heading));
  ctx.save(); ctx.translate(px, py); ctx.rotate(a);
  ctx.fillStyle = '#e0372a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, big ? -13 : -11); ctx.lineTo(big ? 8 : 7, big ? 9 : 8);
  ctx.lineTo(0, big ? 4 : 3); ctx.lineTo(big ? -8 : -7, big ? 9 : 8);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
const minimapCtx = $('minimap').getContext('2d');
let mapOpen = false;
function toggleMap(force) {
  mapOpen = force !== undefined ? force : !mapOpen;
  $('world-map').style.display = mapOpen ? 'block' : 'none';
  document.body.classList.toggle('map-open', mapOpen);
  if (!mapOpen) return;
  drawMap($("world-map-canvas").getContext("2d"), 720, 520, true);
  $('quest-log').innerHTML = '<h3>Quest Log — ' + state.quests.completed + '/' + S.QUESTS.length + '</h3>' +
    S.QUESTS.map(q => {
      const st = state.quests.status[q.id];
      const cls = st === 'done' ? 'done' : state.quests.activeId === q.id ? 'active' : 'open';
      const mark = st === 'done' ? '✓' : state.quests.activeId === q.id ? '►' : '·';
      return `<div class="${cls}">${mark} ${q.title} — ${q.rewardSilver} silver</div>`;
    }).join('');
}

// ---------- travel modes ----------
function trackArcLengths() {
  const pts = state.track.points, cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return cum;
}
const riverCum = [0];
for (let i = 1; i < W.RIVER.length; i++)
  riverCum.push(riverCum[i - 1] + Math.hypot(
    W.RIVER[i][0] - W.RIVER[i - 1][0], W.RIVER[i][1] - W.RIVER[i - 1][1]));
const riverLength = riverCum[riverCum.length - 1];
function riverAt(s, lat) {
  s = Math.max(0, Math.min(riverLength, s));
  let i = 1; while (i < riverCum.length - 1 && riverCum[i] < s) i++;
  const t = (s - riverCum[i - 1]) / (riverCum[i] - riverCum[i - 1] || 1);
  const [ax, az] = W.RIVER[i - 1], [bx, bz] = W.RIVER[i];
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
  return { x: ax + dx * t - dz / len * lat, z: az + dz * t + dx / len * lat,
    heading: Math.atan2(dx, dz) };
}
function nearestRiverS(x, z) {
  let best = 0, bd = 1e9;
  for (let s = 0; s <= riverLength; s += 2) {
    const p = riverAt(s, 0), d = Math.hypot(p.x - x, p.z - z);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}
state.canoeS = nearestRiverS(40, 74);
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
function tryToggleHorse() {
  if (state.mode === 'horse') {
    state.horseX = state.x; state.horseZ = state.z; state.horseHeading = state.heading;
    state.x += Math.cos(state.heading) * 1.6; state.z -= Math.sin(state.heading) * 1.6;
    state.speed = 0; chaseCam = true; snapCam = true;
    setMode('walk'); toast('Dismounted');
  } else if (state.mode === 'walk' &&
      Math.hypot(state.x - state.horseX, state.z - state.horseZ) < 4) {
    state.x = state.horseX; state.z = state.horseZ; state.heading = state.horseHeading;
    chaseCam = true; snapCam = true; setMode('horse'); toast('Mounted');
  }
}
const trestleLength = railPath.getLength();
function trestlePointAt(s) {
  const u = Math.max(0, Math.min(1, s / trestleLength));
  const p = railPath.getPointAt(u), tg = railPath.getTangentAt(u);
  return { x: p.x, y: p.y, z: p.z, heading: Math.atan2(tg.x, tg.z) };
}
function tryToggleTrain() {
  if (state.mode === 'train') {
    const p = state.trainLine === 'trestle'
      ? trestlePointAt(state.trainS) : S.trackPointAt(state.track, state.trainS);
    if (p) { state.x = p.x + 2.4; state.z = p.z; state.heading = p.heading; }
    state.trainSpeed = 0; chaseCam = true; snapCam = true;
    setMode('walk'); toast('Left the train');
    return;
  }
  // Board whichever railway is nearest: your own laid track, or the
  // elevated trestle line where it meets the street.
  let bestPlayer = 0, bdPlayer = 1e9;
  const cum = trackArcLengths();
  state.track.points.slice(0, state.track.converted + 1).forEach((p, i) => {
    const d = Math.hypot(p.x - state.x, p.z - state.z);
    if (d < bdPlayer) { bdPlayer = d; bestPlayer = i; }
  });
  let bestTrestle = 0, bdTrestle = 1e9;
  for (let sArc = 0; sArc <= trestleLength; sArc += 3) {
    const p = trestlePointAt(sArc);
    const d = Math.hypot(p.x - state.x, p.z - state.z);
    if (d < bdTrestle) { bdTrestle = d; bestTrestle = sArc; }
  }
  if (bdTrestle <= bdPlayer && bdTrestle < 16) {
    state.trainLine = 'trestle'; state.trainS = bestTrestle;
    state.trainSpeed = 0; chaseCam = true; snapCam = true; setMode('train');
    toast('All aboard the trestle line — 3x horse speed');
  } else if (state.track.converted >= 4 && bdPlayer < 16) {
    state.trainLine = 'player';
    state.trainS = Math.min(cum[bestPlayer], state.track.railLength);
    state.trainSpeed = 0; chaseCam = true; snapCam = true; setMode('train');
    toast('All aboard — your railway, 3x horse speed');
  } else {
    toast('Walk or ride to your track or the trestle to board the train');
  }
}
function tryToggleCanoe() {
  if (state.mode === 'canoe') {
    // Beach on the bank your horse is waiting on (or the north bank):
    // step out sideways from the channel, facing the bank, on dry
    // ground outside the deep-water block — never back into the river.
    const p = riverAt(state.canoeS, 0);
    const sideX = Math.cos(p.heading), sideZ = -Math.sin(p.heading);
    const toHorse = (state.horseX - p.x) * sideX + (state.horseZ - p.z) * sideZ;
    const sgn = Math.abs(toHorse) > 4 ? Math.sign(toHorse)
      : (sideZ < 0 ? 1 : -1); // default: north bank, toward town
    state.x = p.x + sideX * sgn * 8.5;
    state.z = p.z + sideZ * sgn * 8.5;
    state.heading = Math.atan2(sideX * sgn, sideZ * sgn);
    state.canoeSpeed = 0; state.speed = 0;
    chaseCam = true; snapCam = true;
    setMode('walk'); toast('Beached the canoe');
    return;
  }
  if (state.mode === 'train') { toast('Leave the train first'); return; }
  const rv = W.riverPointAt(state.x, state.z);
  if (rv.d > 13) { toast('The canoe waits at the river, south of town'); return; }
  if (state.mode === 'horse') { // horse waits on this bank for you
    state.horseX = state.x; state.horseZ = state.z;
    state.horseHeading = state.heading;
  }
  state.canoeS = nearestRiverS(state.x, state.z); state.canoeLat = 0;
  state.canoeSpeed = 0; state.speed = 0;
  const p = riverAt(state.canoeS, 0);
  state.x = p.x; state.z = p.z; state.heading = p.heading;
  chaseCam = true; snapCam = true;
  setMode('canoe'); toast('Paddling the Siltwater — W paddle, A/D steer, B beach');
}
let dialogueQuest = null;
function showDialogue(q, accepted) {
  dialogueQuest = q;
  const giver = W.residentByName(q.giver);
  $('dialogue-name').textContent = `${q.giver} — ${giver ? giver.role : ''}`;
  $('dialogue-line').textContent = accepted
    ? `“${q.blurb}”  ✓ Quest accepted: ${q.title}`
    : `“${q.blurb}”`;
  $('dialogue-meta').textContent =
    `${q.title} · Reward: ${q.rewardSilver} silver · ${q.rewardSpikes} rail spike${q.rewardSpikes > 1 ? 's' : ''}` +
    (accepted ? ' · F close' : ' · F accept quest · Esc walk away');
  $('dialogue').style.display = 'block';
}
function hideDialogue() { dialogueQuest = null; $('dialogue').style.display = 'none'; }
function talk() {
  if (dialogueQuest) { // second F: accept (or close if already accepted)
    const q = dialogueQuest;
    if (state.quests.activeId === q.id) { hideDialogue(); return; }
    if (S.acceptQuest(state.quests, q.id, state.time)) {
      showDialogue(q, true);
      hudCache = ''; updateHUD(); saveGame();
    }
    return;
  }
  if (state.quests.activeId) {
    // Talking to the active quest's giver reopens its dialogue.
    const q = S.questById(state.quests.activeId);
    if (Math.hypot(state.x - q.from.x, state.z - q.from.z) < 7) showDialogue(q, true);
    return;
  }
  const q = nextQuest(); if (!q) return;
  if (Math.hypot(state.x - q.from.x, state.z - q.from.z) < 7) showDialogue(q, false);
}
const keys = {};
let camYaw = 0, camZoom = 0, dragging = false, chaseCam = false;
// Chase distance per mode: close enough that horse + rider fill about a
// quarter of the frame height, centred, clear of the corner HUD.
const CHASE_DIST = { horse: 10.6, walk: 7, canoe: 10.6, train: 19 };
addEventListener('keydown', ev => {
  keys[ev.code] = true;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(ev.code)) chaseCam = true;
  if (ev.code === 'KeyE') tryToggleHorse();
  if (ev.code === 'KeyR') tryToggleTrain();
  if (ev.code === 'KeyB') tryToggleCanoe();
  if (ev.code === 'KeyF') talk();
  if (ev.code === 'Escape') hideDialogue();
  if (ev.code === 'KeyM') toggleMap();
  if (ev.code === 'KeyN' && !DEMO) {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    location.reload();
  }
});
addEventListener('keyup', ev => { keys[ev.code] = false; });
renderer.domElement.addEventListener('pointerdown', () => { dragging = true; chaseCam = true; });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', ev => { if (dragging) camYaw -= ev.movementX * 0.005; });
addEventListener('wheel', ev => { camZoom = Math.max(-3, Math.min(9, camZoom + ev.deltaY * 0.02)); });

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
  if (DEMO === 'cover') { fwd = 1; gallop = true; } // declared autopilot: gallop south, camera in front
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
    // Deep river blocks horse and boots, except on the bridge.
    const rv = W.riverPointAt(nx, nz);
    if (rv.d < 4.2 && Math.abs(nx - 40) > 3.2) { nx = state.x; nz = state.z; state.speed *= 0.4; }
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
  rider.rotation.x = -hero.rotation.x; // rider stays upright
  if (state.mode === 'walk') {
    const wb = Math.abs(state.speed) > 0.3 ? Math.abs(Math.sin(state.time * 8)) * 0.06 : 0;
    walker.position.set(state.x, W.terrainHeightAt(state.x, state.z) + wb, state.z);
    walker.rotation.y = state.heading;
  }
  if (state.mode === 'train') {
    if (state.trainLine === 'trestle') {
      const p = trestlePointAt(state.trainS);
      train.position.set(p.x, p.y + 0.28, p.z);
      train.rotation.y = p.heading;
    } else {
      const p = S.trackPointAt(state.track, state.trainS);
      if (p) { train.position.set(p.x, W.terrainHeightAt(p.x, p.z) + 0.28, p.z);
        train.rotation.y = p.heading; }
    }
  }
  { const p = riverAt(state.canoeS, state.canoeLat);
    const cy = W.WATER_Y + 0.82 + Math.sin(state.time * 1.7) * 0.05;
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
  birds.position.x = Math.sin(state.time * 0.05) * 6;
  birds.position.y = Math.sin(state.time * 0.4) * 0.6;
  dust.rotation.y = state.time * 0.01;
  sparkles.rotation.y = state.horseHeading; // oriented across the track at the join, never wandering
  sparkles.material.opacity = 0.85 + Math.sin(state.time * 5) * 0.15;
  sparkles.scale.setScalar(1.35);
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
  if (DEMO !== 'cover' && performance.now() - bootT > 4500)
    document.body.classList.add('banner-gone');
  // ----- camera -----
  if (DEMO === 'cover' || (!chaseCam && !DEMO)) {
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
} else if (DEMO === 'town') {
  // Walking up to quest giver Ana Beltran and talking to her: the
  // autopilot uses the real talk() flow, dialogue panel open.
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
  state.canoeS = nearestRiverS(30, 76); state.canoeLat = 0.6;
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
  window.__ribbonState = {
    heroScreen, propsAhead,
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

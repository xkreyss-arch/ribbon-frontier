const canoeRiverPaddlingPaddlerAndBeaching = 'canoe';
// canoe.js — the river-constrained canoe: hull, paddler, river arc-length steering, boarding at the bank and beaching.
// ribbon-chunk 19 canoe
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

// Ambient river canoe: Tessa's ferry run paddles the whole Siltwater
// loop whether or not you take the player's canoe out, so the river
// always carries a boat with a visible paddler.
const ambientCanoe = new THREE.Group(); ambientCanoe.scale.setScalar(1.35); sc.add(ambientCanoe);
{
  const hull = M(0xa02318, { roughness: 0.55 });
  loft([[0, 0.42, -2.2, 0.03, 0.03], [0, 0.18, -1.6, 0.34, 0.22], [0, 0.1, 0, 0.42, 0.26],
    [0, 0.18, 1.6, 0.34, 0.22], [0, 0.42, 2.2, 0.03, 0.03]], hull, ambientCanoe, 16);
  box(0.78, 0.07, 3.4, M(0xe8dcc0, { roughness: 0.8 }), 0, 0.36, 0, ambientCanoe, 0.03);
  box(0.7, 0.08, 0.4, wd, 0, 0.42, -0.7, ambientCanoe);
  const jk = M(0xe8dcc0, { roughness: 0.85 }), sk = M(0x8d5a3b, { roughness: 0.6 });
  loft([[0, 0.45, -0.2, 0.2, 0.16], [0, 0.85, -0.15, 0.24, 0.16], [0, 1.1, -0.12, 0.12, 0.1]],
    jk, ambientCanoe, 16);
  box(0.36, 0.4, 0.3, M(0xc3261b, { roughness: 0.8 }), 0, 0.82, -0.16, ambientCanoe, 0.1);
  for (const k of [-1, 1])
    loft([[k * 0.24, 1.0, -0.12, 0.08, 0.08], [k * 0.42, 0.72, 0.12, 0.06, 0.06],
      [k * 0.3, 0.52, 0.44, 0.045, 0.045]], jk, ambientCanoe, 10);
  add(new THREE.SphereGeometry(0.16, 20, 14), sk, 0, 1.3, -0.1, ambientCanoe).scale.y = 1.12;
  for (const k of [-1, 1])
    add(new THREE.SphereGeometry(0.02, 8, 6), M(0x140b07), k * 0.06, 1.33, 0.04, ambientCanoe);
  cyl(0.32, 0.32, 0.03, M(0xe8dcc0), 0, 1.44, -0.1, ambientCanoe, 24);
  cyl(0.14, 0.17, 0.18, M(0xc3261b), 0, 1.53, -0.1, ambientCanoe, 18);
  beam(new V(0.3, 0.6, 0.52), new V(0.62, -0.05, 0.02), 0.03, wdD, ambientCanoe);
  box(0.16, 0.5, 0.05, wd, 0.66, -0.2, -0.04, ambientCanoe, 0.02);
  // White wake trailing the hull.
  const wake = add(new THREE.PlaneGeometry(1.5, 5.5),
    new THREE.MeshBasicMaterial({ color: 0xf4ead2, transparent: true,
      opacity: 0.4, depthWrite: false }), 0, -0.32, -4.6, ambientCanoe);
  wake.rotation.x = -Math.PI / 2; wake.castShadow = wake.receiveShadow = false;
  wake.userData.noMerge = true;
  mergeInto(ambientCanoe);
}
// ribbon-chunk 26 canoe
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
state.canoeS = nearestRiverS(44, 54); // docked by Ribbon Bridge
// ribbon-chunk 30 canoe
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
  if (rv.d > 13) { toast('The canoe waits at the Siltwater bend, west and south of town'); return; }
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

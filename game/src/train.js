const trainPlayerLocomotiveCarsAndTrestleBoarding = 'train';
// train.js — the player's train: locomotive and cars running on the converted track and the trestle line at 3x horse speed.
// ribbon-chunk 18 train
// ---------- player's train (runs on converted track + the trestle line) ----------
const train = new THREE.Group(); train.visible = false; sc.add(train);
{
  // Loco and each car are separate units, merged one by one, so every
  // unit can sit on the rails at its own point of the curve (a rigid
  // train floats off the track on the trestle bend).
  const units = [];
  const loco = new THREE.Group(); train.add(loco); units.push(loco);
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
    train.add(car); units.push(car);
    box(2.0, 1.7, 4.6, walls[c + 1], 0, 1.35, 0, car, 0.1);
    box(2.3, 0.22, 4.9, iron, 0, 2.32, 0, car);
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1])
      box(0.08, 0.6, 0.7, glass, s * 1.02, 1.6, k * 1.4, car);
    for (const s of [-1, 1]) for (const z of [1.6, -1.6]) {
      const w = cyl(0.44, 0.44, 0.16, iron, s * 0.78, 0.44, z, car, 18);
      w.rotation.z = Math.PI / 2; } }
  units.forEach(u => mergeInto(u));
  train.userData.units = units;
}
// Ambient trestle train: the valley line runs whether or not you are
// aboard — a real locomotive with steam crossing the trestle, so the
// world reads alive from the street. Hidden while you drive the
// trestle line yourself, so there is never a double train.
const ambientTrain = new THREE.Group(); sc.add(ambientTrain);
{
  const units = [];
  const loco = new THREE.Group(); ambientTrain.add(loco); units.push(loco);
  cyl(0.72, 0.72, 3.4, iron, 0, 1.25, 0.6, loco, 20).rotation.x = Math.PI / 2;
  box(1.9, 1.9, 1.7, M(0x8f2f22, { roughness: 0.5, metalness: 0.3 }), 0, 1.55, -1.9, loco, 0.08);
  box(2.2, 0.18, 2.0, iron, 0, 2.6, -1.9, loco);
  box(2.0, 0.35, 5.6, iron, 0, 0.55, -0.4, loco);
  cyl(0.22, 0.34, 0.9, iron, 0, 2.25, 1.9, loco, 14);
  cyl(0.3, 0.3, 0.5, M(0xd6a45c, { metalness: 0.85, roughness: 0.3 }), 0, 2.05, 0.9, loco, 14);
  box(0.5, 0.5, 0.3, glass, 0, 1.5, 2.45, loco);
  const cow = add(new THREE.ConeGeometry(1.05, 1.5, 4), M(0xc3261b), 0, 0.55, 2.9, loco);
  cow.rotation.x = Math.PI / 2; cow.rotation.y = Math.PI / 4; cow.scale.z = 0.6;
  for (const k of [-1, 1]) for (const z of [1.7, 0.2, -1.6, -2.4]) {
    const w = cyl(0.52, 0.52, 0.16, M(0xc3261b, { metalness: 0.5, roughness: 0.4 }),
      k * 0.78, 0.52, z, loco, 20);
    w.rotation.z = Math.PI / 2; }
  sign('RIBBON', 1.7, 0.45, loco, 0, 1.9, -1.02);
  for (let c = 0; c < 2; c++) { const car = new THREE.Group();
    ambientTrain.add(car); units.push(car);
    box(2.0, 1.7, 4.6, walls[c + 2], 0, 1.35, 0, car, 0.1);
    box(2.3, 0.22, 4.9, iron, 0, 2.32, 0, car);
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1])
      box(0.08, 0.6, 0.7, glass, s * 1.02, 1.6, k * 1.4, car);
    for (const s of [-1, 1]) for (const z of [1.6, -1.6]) {
      const w = cyl(0.44, 0.44, 0.16, iron, s * 0.78, 0.44, z, car, 18);
      w.rotation.z = Math.PI / 2; } }
  units.forEach(u => { mergeInto(u); u.scale.setScalar(1.22); });
  ambientTrain.userData.units = units;
}
const trainSteam = (() => { const pos = [];
  for (let i = 0; i < 110; i++)
    pos.push(R(-0.7, 0.7), R(0, 3.6), R(-3.4, 0.4));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf4ede2,
    size: 1.55, map: dotTex, transparent: true, opacity: 0.55,
    depthWrite: false }));
  sc.add(p); return p; })();
// ribbon-chunk 29 train
const trestleLength = railPath.getLength();
function trestlePointAt(s) {
  const u = Math.max(0, Math.min(1, s / trestleLength));
  const p = railPath.getPointAt(u), tg = railPath.getTangentAt(u);
  return { x: p.x, y: p.y, z: p.z, heading: Math.atan2(tg.x, tg.z) };
}
// Articulated placement: loco at arc s, each car at its own arc point
// behind it (dir = travel sign), pitched to the grade between its
// wheelsets, so no unit floats off the rails on a bend or a climb.
// pointAt(s) returns {x, y, z, heading} with y at rail height + 0.28.
const TRAIN_UNIT_OFFSETS = [0, 6.4, 12.0];
function placeTrainUnits(group, pointAt, s, dir, scale) {
  group.userData.units.forEach((unit, i) => {
    const us = s - dir * TRAIN_UNIT_OFFSETS[i] * scale;
    const p = pointAt(us);
    if (!p) return;
    const ahead = pointAt(us + dir * 2.2 * scale);
    const behind = pointAt(us - dir * 2.2 * scale);
    unit.position.set(p.x, p.y, p.z);
    unit.rotation.order = 'YXZ';
    unit.rotation.y = p.heading + (dir < 0 ? Math.PI : 0);
    unit.rotation.x = (ahead && behind)
      ? -Math.atan2(ahead.y - behind.y, 4.4 * scale) : 0;
  });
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

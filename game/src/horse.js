const horseHeroGallopLegsManeTailSaddleAndMountToggle = 'horse';
// horse.js — the hero horse: gallop stride, mane, tail, saddle blanket and bedroll, plus mount/dismount for walk mode.
// ribbon-chunk 09 horse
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
// ribbon-chunk 28 horse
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

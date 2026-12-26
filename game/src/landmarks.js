const landmarksWindClockTowerAndSevenMoreValleyLandmarks = 'landmarks';
// landmarks.js — all 8 landmarks: the colossal wind clock tower plus waterwheel, bridge, mine, arch, shrine, lookout and ruins, with wagon, cacti and telegraph poles.
// ribbon-chunk 12 landmarks
// ---------- landmark: colossal wind clock tower (concept) ----------
let towerWheel;
{
  const g = new THREE.Group(); g.position.set(-14, 0, -44); g.rotation.y = 0.35;
  g.scale.setScalar(1.22); WORLD.add(g); // giant wind clock tower looming over the street's end, half the cover frame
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
  // Timber-deck plinth: plank grain at deck scale, never a flat slab.
  box(12.5, 0.7, 12.5, M(0xa8835e, { map: wd.map, roughness: 0.95 }), 0, 0.35, 0, g, 0.08);
  box(10.5, 0.5, 10.5, M(0xbd9868, { map: wd.map, roughness: 0.95 }), 0, 0.85, 0, g, 0.08);
  box(13.1, 0.22, 13.1, wdD, 0, 0.72, 0, g, 0.04); // dark deck rim breaks the edge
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
  colliders.push({ x: -14, z: -44, r: 9 });
  // Rotor wheel stays dynamic so it can turn in the wind.
  towerWheel = new THREE.Group(); towerWheel.position.set(-11.71, 18.3, -37.75);
  towerWheel.rotation.y = 0.35; towerWheel.scale.setScalar(1.22); sc.add(towerWheel);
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
  { const [x, z] = [-64, -18], y = W.terrainHeightAt(x, z);
    const arch = add(new THREE.TorusGeometry(9, 2.6, 10, 28, Math.PI), rock, x, y, z);
    arch.rotation.y = 0.5; arch.scale.y = 1.35;
    cyl(2.8, 3.6, 7, rock, x - 8, y + 3, z + 4, WORLD, 10);
    cyl(2.8, 3.6, 7, rock, x + 8, y + 3, z - 4, WORLD, 10);
    colliders.push({ x, z, r: 5 }); }
  // Copper Crown headframe over the mine shaft.
  { const [x, z] = [-86, -72], y = W.terrainHeightAt(x, z);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]])
      beam(new V(x + sx * 5, y, z + sz * 5), new V(x + sx * 1.6, y + 28, z + sz * 1.6), 0.32, wdD);
    box(5.4, 0.4, 5.4, wd, x, y + 14, z); box(4, 0.4, 4, wd, x, y + 28, z);
    const wheel = add(new THREE.TorusGeometry(2.4, 0.22, 8, 32), iron, x, y + 25, z);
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
  // Ribbon Bridge over the Siltwater bend, deck across the current.
  { const g = new THREE.Group(); g.position.set(44, 0, 54);
    g.rotation.y = -0.3; WORLD.add(g);
    box(4.6, 0.4, 30, wd, 0, 1.7, 0, g, 0.06);
    for (const s of [-1, 1]) { box(0.18, 0.18, 30, wdD, s * 2.1, 2.9, 0, g);
      for (let i = -3; i <= 3; i++) cyl(0.09, 0.09, 1.2, wdD, s * 2.1, 2.3, i * 4.4, g); }
    for (const dz of [-11, -4, 4, 11]) for (const s of [-1, 1])
      beam(new V(s * 1.8, 1.6, dz), new V(s * 2.6, W.WATER_Y, dz), 0.14, wdD, g);
    sign('RIBBON BRIDGE', 4.6, 1.1, g, 0, 3.8, -13);
    colliders.push({ x: 40.6, z: 54, r: 1.6 }, { x: 47.4, z: 54, r: 1.6 }); }
}
// Wagon, cacti, telegraph poles (concept).
{
  const g = new THREE.Group(); g.position.set(8.5, 0, -26); g.rotation.y = -0.35; WORLD.add(g);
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
  colliders.push({ x: 8.5, z: -26, r: 1.9 });
}
const cac = M(0x4d6b3a);
for (const [x, z, s] of [[13, -30, 0.9],
  [-19, -30, 1.6], [20, -22, 1.8], [24, -50, 2], [-16, -40, 1.4], [9.5, 8, 0.8],
  [-40, 10, 1.7], [36, -18, 1.5], [-58, -52, 1.9], [64, 24, 1.6], [-24, 22, 1.2]]) {
  const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
  g.scale.setScalar(s); WORLD.add(g);
  loft([[0, 0, 0, 0.24, 0.24], [0, 1.2, 0, 0.23, 0.23], [0, 2.3, 0, 0.2, 0.2]], cac, g, 14);
  for (const k of [-1, 1])
    loft([[0, 0.9 + k * 0.2, 0, 0.13, 0.13], [k * 0.55, 1 + k * 0.2, 0, 0.13, 0.13],
      [k * 0.6, 1.75 + k * 0.2, 0, 0.11, 0.11]], cac, g, 12);
  add(new THREE.SphereGeometry(0.09, 8, 6), M(0xd65a7a), 0, 2.42, 0, g); // cactus flower
}
// (Telegraph poles removed: their wires crossed the wind tower in
// every south-east view of town. The street reads cleaner without.)
// Quest marker (gold !), birds, fine dust (small soft points, never blobs).
const marker = new THREE.Group(); sc.add(marker);
{
  const gm = M(0xffc93c, { emissive: 0xffaa10, emissiveIntensity: 2 });
  cyl(0.13, 0.07, 0.55, gm, 0, 0.28, 0, marker);
  add(new THREE.SphereGeometry(0.1, 12, 10), gm, 0, -0.18, 0, marker);
  mergeInto(marker);
}
const birds = new THREE.Group(); sc.add(birds);
for (let i = 0; i < 14; i++) { const x = R(28, 78), y = R(18, 29), z = R(-120, -85); // east sky, never crossing the tower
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
  for (let i = 0; i < 150; i++) pos.push(R(-1.1, 1.1), R(0.05, 1.25) * R(), R(-0.6, 0.6));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(3, 1.8, 0.4),
    size: 0.09, map: dotTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending }));
  sc.add(p); return p; })();

// Dust kicked up by the gallop, trailing the hooves (positioned live
// in the frame loop; opacity follows speed).
const hoofDust = (() => { const pos = [];
  for (let i = 0; i < 130; i++)
    pos.push(R(-0.8, 0.8), R(0.05, 0.9) * R(), R(-2.6, 0.2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8b57e,
    size: 0.17, map: dotTex, transparent: true, opacity: 0,
    depthWrite: false }));
  sc.add(p); return p; })();


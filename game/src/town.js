const townFalseFrontHousesStreetsSignsAndMarketStalls = 'town';
// town.js — the five towns: false-front houses, street signs, market stalls, carts and barrels, Ribbon Flats house for house.
// ribbon-chunk 06 town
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
  return add(new THREE.PlaneGeometry(w, h), M(0xffffff, { map: tx }), x, y, z, p);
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
  // Side walls are real building faces, not flat slabs: pitched roof
  // over the body, shuttered windows, a side door, trim boards and
  // the house sign repeated on each side. Deterministic (no seeded
  // R calls), so the street dressing sequence is untouched.
  for (const s of [-1, 1]) {
    const roof = box(w / 2 + 0.55, 0.14, 4.5, wdD, s * w / 4, h + 0.42, -2, g);
    roof.rotation.z = s * 0.34;
    const sx = s * (w / 2);
    box(0.08, 0.18, 4.0, trim, sx + s * 0.02, h - 0.55, -2, g); // eave trim
    for (const cz of [-0.12, -3.88]) box(0.09, h, 0.22, trim, sx + s * 0.02, h / 2, cz, g);
    const sideWin = (wz, wy) => { box(0.1, 1.25, 0.85, trim, sx + s * 0.03, wy, wz, g);
      box(0.08, 1.05, 0.65, glass, sx + s * 0.06, wy, wz, g);
      box(0.05, 1.05, 0.06, wdD, sx + s * 0.11, wy, wz, g);
      box(0.05, 0.06, 0.65, wdD, sx + s * 0.11, wy, wz, g);
      box(0.2, 0.1, 1.0, trim, sx + s * 0.06, wy - 0.68, wz, g);
      for (const q of [-1, 1])
        box(0.07, 1.05, 0.28, walls[(i + 2) % 5], sx + s * 0.04, wy, wz + q * 0.58, g); };
    sideWin(-1.1, h - 1.25); sideWin(-2.9, h - 1.25); sideWin(-2.9, 1.7);
    box(0.12, 2.3, 0.95, wdD, sx + s * 0.04, 1.15, -1.1, g); // side door
    box(0.16, 0.14, 1.15, trim, sx + s * 0.05, 2.42, -1.1, g);
    box(0.5, 0.18, 1.2, wd, sx + s * 0.3, 0.09, -1.1, g); // door step
    box(0.2, 0.3, 0.2, glass, sx + s * 0.18, 2.45, -0.35, g); // lantern
    const ss = sign(name, 2.6, 0.52, g, sx + s * 0.1, 2.85, -2);
    if (ss) ss.rotation.y = s * Math.PI / 2;
  }
  box(w * 0.7, 0.9, 0.12, m, 0, h + 0.35, -3.95, g); // rear gable under the roof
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
    // Outlying towns built a touch larger so their roofs still read
    // as a town from across the valley.
    house(town.x - 11, town.z + 8 - i * 8, Math.PI / 2, signs[i], i + t)
      .scale.setScalar(1.25);
    house(town.x + 11, town.z + 4 - i * 8, -Math.PI / 2, signs[i + 3], i + t + 2)
      .scale.setScalar(1.25);
  }
  // Town well / notice board at the street centre.
  cyl(0.9, 1.0, 0.9, M(0x8a7a68), town.x, W.terrainHeightAt(town.x, town.z) + 0.45, town.z);
  cyl(0.07, 0.07, 2.6, wdD, town.x - 1, W.terrainHeightAt(town.x, town.z) + 1.3, town.z);
  cyl(0.07, 0.07, 2.6, wdD, town.x + 1, W.terrainHeightAt(town.x, town.z) + 1.3, town.z);
  box(2.4, 0.14, 1.6, wdD, town.x, W.terrainHeightAt(town.x, town.z) + 2.7, town.z);
}

// ribbon-chunk 08 town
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
  // South end of the street stays open: the gallop line out of town
  // and the cover frame carry no foreground clutter.
  stall(-7.0, -5.5, Math.PI / 2, 0); stall(7.2, -10.5, -Math.PI / 2, 1);
  stall(-7.2, -17, Math.PI / 2, 2); stall(7.4, -22, -Math.PI / 2, 2);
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
  cart(-6.4, -11.5, 0.4); cart(6.6, -16.5, -0.5);
  for (const [x, z] of [[-5.8, 0.5], [5.7, -6], [-5.9, -21], [-6, -27], [6.1, -27.5]])
    for (let i = 0; i < 3; i++)
      cyl(0.3, 0.34, 0.82, wd, x + (i % 2) * 0.68, 0.41, z + Math.floor(i / 2) * 0.68, WORLD, 14);
  // East market row: the trading ground south-east of Ribbon Flats,
  // beside (never on) the gallop line out of town. Red and teal
  // awning stalls, a covered wagon, barrels, cacti and a split-rail
  // fence fill the foreground the courier rides past, and the market
  // crowd turns, waves and points at the railway forming behind the
  // hooves. Everything here is a real world asset with colliders;
  // placement is deterministic so the seeded street dressing above
  // is untouched.
  const marketStall = (x, z, ry, ci, s) => {
    const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
    g.rotation.y = ry; g.scale.setScalar(s); WORLD.add(g);
    for (const [px, pz] of [[-1.4, -0.8], [1.4, -0.8], [-1.4, 0.8], [1.4, 0.8]])
      cyl(0.06, 0.07, 2.5, wdD, px, 1.25, pz, g);
    box(3.1, 0.16, 1.9, wd, 0, 1.02, 0, g, 0.03); // counter
    box(3.1, 0.85, 0.14, wdD, 0, 0.55, 0.85, g);
    const can = box(3.6, 0.08, 2.5, canopies[ci % 3], 0, 2.62, 0, g, 0.02);
    can.rotation.x = 0.16;
    const goods = [0xc3261b, 0xd6a45c, 0x4d7a52, 0xe8d3a8, 0x8f2f22];
    for (let i = 0; i < 5; i++) // coloured goods: jars, sacks, crates
      box(0.42, 0.36, 0.42, i % 2 ? wd : M(goods[i], { roughness: 0.8 }),
        -1.2 + i * 0.6, 1.29, [0.3, -0.25, 0.15, -0.35, 0.25][i], g, 0.04);
    for (const bx of [-1.9, 1.9]) { cyl(0.32, 0.36, 0.85, wd, bx, 0.43, 0.5, g, 14);
      add(new THREE.TorusGeometry(0.34, 0.025, 6, 20), iron, bx, 0.62, 0.5, g).rotation.x = Math.PI / 2; }
    contactDisc(0, 0.04, 0, 4.6, 3.6, g);
    colliders.push({ x, z, r: 2.1 * s });
  };
  marketStall(14.8, 15.5, -0.25, 0, 1.12); // red awning, foreground
  marketStall(18.5, 8.5, -0.35, 1, 1.05); // teal awning, behind it
  // Covered wagon parked at the market's south edge.
  {
    const x = 16.8, z = 19;
    const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
    g.rotation.y = 1.35; g.scale.setScalar(0.92); WORLD.add(g);
    box(1.7, 0.55, 3, wd, 0, 1, 0, g, 0.05);
    const cov = add(new THREE.CylinderGeometry(0.95, 0.95, 2.5, 24, 8, true,
      -Math.PI / 2, Math.PI), M(0xd6bd8f, { side: THREE.DoubleSide }), 0, 1.3, 0, g);
    cov.rotation.x = -Math.PI / 2;
    for (let wz = -1.2; wz <= 1.2; wz += 0.6)
      add(new THREE.TorusGeometry(0.96, 0.03, 6, 32, Math.PI), wdD, 0, 1.3, wz, g);
    for (const wx of [-1, 1]) for (const wz of [-1.05, 1.05]) {
      const w = new THREE.Group(); w.position.set(wx, 0.62, wz);
      w.rotation.y = Math.PI / 2; g.add(w);
      add(new THREE.TorusGeometry(0.6, 0.055, 8, 40), wdD, 0, 0, 0, w);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
        beam(new V(), new V(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0), 0.025, wd, w); }
      cyl(0.1, 0.1, 0.2, iron, 0, 0, 0, w).rotation.x = Math.PI / 2; }
    contactDisc(0, 0.04, 0, 3.6, 4.6, g);
    colliders.push({ x, z, r: 2 });
  }
  // Barrel clusters by the stalls and the fence corner.
  for (const [x, z] of [[13.2, 21.2], [18.2, 14.6]])
    for (let i = 0; i < 3; i++) {
      const bx = x + (i % 2) * 0.68, bz = z + Math.floor(i / 2) * 0.68;
      cyl(0.3, 0.34, 0.82, wd, bx, W.terrainHeightAt(bx, bz) + 0.41, bz, WORLD, 14);
      add(new THREE.TorusGeometry(0.32, 0.025, 6, 20), iron, bx,
        W.terrainHeightAt(bx, bz) + 0.6, bz).rotation.x = Math.PI / 2;
    }
  // Saguaros marking the market ground's east edge.
  for (const [x, z, s] of [[20.5, 11, 1.25], [13.5, 7, 1.1]]) {
    const g = new THREE.Group(); g.position.set(x, W.terrainHeightAt(x, z), z);
    g.scale.setScalar(s); WORLD.add(g);
    const cacM = M(0x4d6b3a);
    loft([[0, 0, 0, 0.24, 0.24], [0, 1.2, 0, 0.23, 0.23], [0, 2.3, 0, 0.2, 0.2]], cacM, g, 14);
    for (const k of [-1, 1])
      loft([[0, 0.9 + k * 0.2, 0, 0.13, 0.13], [k * 0.55, 1 + k * 0.2, 0, 0.13, 0.13],
        [k * 0.6, 1.75 + k * 0.2, 0, 0.11, 0.11]], cacM, g, 12);
    add(new THREE.SphereGeometry(0.09, 8, 6), M(0xd65a7a), 0, 2.42, 0, g);
    colliders.push({ x, z, r: 0.7 });
  }
  // Split-rail fence along the market's south side, clear of the
  // gallop line: posts and two rails following the terrain.
  {
    const a = [11.8, 22.6], b = [15.4, 21.3], n = 4, pts = [];
    for (let i = 0; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n;
      pts.push([x, z]);
      cyl(0.07, 0.08, 1.15, wdD, x, W.terrainHeightAt(x, z) + 0.57, z, WORLD, 8);
      colliders.push({ x, z, r: 0.45 });
    }
    for (let i = 0; i < n; i++) for (const h of [0.55, 0.95])
      beam(new V(pts[i][0], W.terrainHeightAt(pts[i][0], pts[i][1]) + h, pts[i][1]),
        new V(pts[i + 1][0],
          W.terrainHeightAt(pts[i + 1][0], pts[i + 1][1]) + h, pts[i + 1][1]),
        0.045, wd);
  }
  // The market crowd: eight townsfolk in bright clothes, every one
  // turned toward the courier's line past the market, waving,
  // pointing at the forming rails, or hurrying over with a crate.
  {
    const crowd = [[13, 21.6, 54, 2, 1.24], [15, 21.8, 57, 5, 1.2],
      [17.2, 21.2, 59, 2, 1.22], [13.6, 17.2, 61, 5, 1.14],
      [16, 17.8, 56, 2, 1.16], [14.2, 12.8, 63, 3, 1.12],
      [17, 12, 55, 2, 1.15], [19.2, 18.5, 60, 1, 1.18]];
    for (const [x, z, i, pose, s] of crowd)
      person(x, W.terrainHeightAt(x, z), z, Math.atan2(7 - x, 25 - z),
        { i, pose, scale: s }, WORLD);
  }
}


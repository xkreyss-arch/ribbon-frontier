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
}


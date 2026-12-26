const residentsFortyNamedTownsfolkFacesClothesActions = 'residents';
// residents.js — all 40 named residents at their world-data spots: faces, clothes, waving, pointing and walking actions.
// ribbon-chunk 07 residents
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
  loft([[0, 0.9, 0, 0.21, 0.15], [0, 1.12, 0, 0.19, 0.14], [0, 1.42, 0, 0.27, 0.16],
    [0, 1.56, 0, 0.13, 0.1]], sh, g, 14); // rounded torso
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
  const head = add(new THREE.SphereGeometry(0.155, 18, 14), sm, 0, 1.73, 0, g);
  head.scale.y = 1.12;
  for (const k of [-1, 1]) {
    add(new THREE.SphereGeometry(0.024, 8, 6), M(0x140b07), k * 0.057, 1.76, 0.142, g); // eyes
    add(new THREE.SphereGeometry(0.03, 8, 6), M(0xd98a6a, { roughness: 0.7 }),
      k * 0.095, 1.68, 0.125, g); // cheeks
  }
  add(new THREE.ConeGeometry(0.03, 0.08, 8), sm, 0, 1.7, 0.16, g).rotation.x = Math.PI / 2; // nose
  add(new THREE.SphereGeometry(0.14, 16, 12, 0, 7, 0, 1.7), hair, 0, 1.76, -0.02, g);
  if (dress) add(new THREE.SphereGeometry(0.075, 10, 8), hair, 0, 1.82, -0.13, g); // bun
  const hatType = i % 3;
  if (hatType === 0) { cyl(0.26, 0.26, 0.03, ht, 0, 1.87, 0, g, 24);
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
  [[-7.6, 0, 15, 0.55], [-0.8, 0, 12, -0.5], [-10, 0, 9, 0.95], [5.2, 0, -8, -1.1],
   [-5.2, 0, -1.2, 0.9], [6.8, 0.36, -14, -1.1], [-7.8, 0.36, -20, 1.1],
   [7.6, 0, -24, -0.9], [-4.6, 0, -24, 1.2], [4.8, 0, -28, -1.0],
   [-1.6, 0, 8.5, -0.55], [5.6, 0, -16, -1.2], [-4.7, 0, -11, 1.15], [4.7, 0, -20, -1.05]
  ].forEach((p, i) => person(p[0], p[1], p[2], p[3],
    { i: i + 40, pose: i % 2 ? 2 : 5 }, extras));
  mergeInto(extras);
}

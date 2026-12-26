const riderCourierOnHorsebackAndWalkingCourier = 'rider';
// rider.js — the courier rider in its own group so walk mode can dismount, and the walking courier in the same outfit.
// ribbon-chunk 10 rider
// Rider in its own group so walk mode can dismount.
const rider = new THREE.Group(); hero.add(rider);
{
  const jk = M(0xb02318, { roughness: 0.8 }), jeans = M(0x24404a), sk = M(0xc28660, { roughness: 0.6 }); // hero in red and white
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
  box(0.4, 0.5, 0.34, M(0xf0e2c4, { roughness: 0.85 }), 0, 2.2, 0.02, rider, 0.12); // white vest
  const rHead = add(new THREE.SphereGeometry(0.165, 24, 18), sk, 0, 2.74, 0.1, rider);
  rHead.scale.y = 1.12;
  for (const k of [-1, 1]) {
    add(new THREE.SphereGeometry(0.024, 8, 6), M(0x140b07), k * 0.06, 2.77, 0.25, rider); // eyes
    add(new THREE.SphereGeometry(0.032, 8, 6), M(0xd98a6a, { roughness: 0.7 }),
      k * 0.1, 2.68, 0.22, rider); // cheeks
  }
  add(new THREE.ConeGeometry(0.03, 0.08, 8), sk, 0, 2.71, 0.27, rider).rotation.x = Math.PI / 2; // nose
  add(new THREE.SphereGeometry(0.158, 20, 14, 0, 7, 0, 1.9), maneM, 0, 2.76, 0.07, rider);
  const hatM = M(0xe8dcc0, { roughness: 0.75 }); // white hat
  const brim = new THREE.CylinderGeometry(0.37, 0.37, 0.028, 40, 1), bp = brim.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setY(i, bp.getY(i) + x * x * 0.75); }
  brim.computeVertexNormals();
  add(brim, hatM, 0, 2.86, 0.1, rider);
  cyl(0.14, 0.175, 0.22, hatM, 0, 2.97, 0.1, rider, 24);
  cyl(0.178, 0.181, 0.055, M(0xc3261b), 0, 2.89, 0.1, rider, 24); // red hat band
  const red = M(0xe02318, { emissive: 0xa01008, emissiveIntensity: 0.62, roughness: 0.55, side: THREE.DoubleSide });
  add(new THREE.TorusGeometry(0.13, 0.06, 10, 24), red, 0, 2.56, 0.09, rider).rotation.x = Math.PI / 2;
  // Bright-red scarf streaming back over the finished rails, about
  // two horse lengths: a signature, not a curtain across the frame.
  const ribbonPts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10;
    ribbonPts.push(new V(Math.sin(t * Math.PI) * 0.55, 2.57 + Math.sin(t * Math.PI * 1.3) * 0.4 - t * 0.4,
      0.02 - t * 4.2)); }
  const rc = new THREE.CatmullRomCurve3(ribbonPts), rpos = [], ruv = [], rix = [], RN = 140;
  for (let i = 0; i <= RN; i++) { const t = i / RN, q = rc.getPoint(t),
      s = Math.sin(t * 6.5) * t * 0.1, ww = 0.18 * (1 - t * 0.4);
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


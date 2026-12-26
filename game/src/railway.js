const railwayTrestleLineAndTrailBecomesRailwayTrack = 'railway';
// railway.js — the elevated trestle railway, and the player's own dirt trail converting into sleepers, steel rails and the glowing join.
// ribbon-chunk 11 railway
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

// ribbon-chunk 17 railway
// ---------- player's own trail -> railway rendering ----------
const trackGroup = new THREE.Group(); sc.add(trackGroup);
const sleeperMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(2.2, 0.11, 0.3), wd, 6000);
sleeperMesh.castShadow = sleeperMesh.receiveShadow = true;
sleeperMesh.count = 0; trackGroup.add(sleeperMesh);
let railMeshes = [], dirtMesh = null;
const steelMat = M(0x4a423c, { metalness: 0.92, roughness: 0.28 });
const glowMat = M(0xffb03a, { emissive: 0xff8a00, emissiveIntensity: 3.2 }); // brightest thing in frame: the newly formed section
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
      const gp = rp.slice(-6); // newly formed section glows wide and bright behind the hooves
      if (gp.length > 2) {
        const glow = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gp), 60, 0.085, 8), glowMat);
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
// Sleepers fly into place at the conversion front: each one arcs in
// from beside the trail, glowing, and settles into its slot behind
// the hooves while the horse is moving. Real gallop FX, not a prop.
const flyingSleepers = [];
{
  const glowWood = M(0x4a2c14, { emissive: 0xff8a1a, emissiveIntensity: 0.35,
    roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const s = add(new THREE.BoxGeometry(2.2, 0.11, 0.3), glowWood, 0, 0, 0, joinFX);
    s.castShadow = false;
    flyingSleepers.push(s);
  }
}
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
  flyingSleepers.forEach((s, i) => {
    s.visible = moving;
    if (!moving) return;
    const phase = (time * 0.85 + i / flyingSleepers.length) % 1;
    const ease = 1 - (1 - phase) * (1 - phase);
    const side = i % 2 ? 1 : -1;
    const slotZ = -1.1 - (i % 3) * 0.9;
    s.position.set(side * 1.6 * (1 - ease),
      0.1 + Math.sin(ease * Math.PI) * 0.5,
      slotZ + 0.9 * (1 - ease));
    s.rotation.set((1 - ease) * 0.7 * side, (1 - ease) * 0.5, (1 - ease) * 0.4);
  });
}
// ribbon-chunk 25 railway
// ---------- travel modes ----------
function trackArcLengths() {
  const pts = state.track.points, cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return cum;
}

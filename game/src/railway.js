const railwayTrestleLineAndTrailBecomesRailwayTrack = 'railway';
// railway.js — ONE railway curve: under the hooves, along the ground,
// up the ramp and onto the trestle toward the wind tower. The same
// generator lays two thin bright steel rails at constant gauge and
// wooden sleepers at constant spacing on every part of that curve.
// No glow beams, no flying planks, no dirt strips: only the last few
// sleepers at the forming end glow softly.
// ribbon-chunk 11 railway
// ---------- one curve: trestle, ramp, ground, hooves ----------
// railway-curve-math-start
// Pure curve maths (no THREE, no DOM) so tests/run-tests.mjs can
// extract this block verbatim and assert continuity on the shipped
// code: no gap, no sudden height or direction change at the join.
const RAIL_GAUGE_HALF = 0.72; // rails at +/- this: constant 1.44 gauge
const RAIL_SLEEPER_SPACING = 0.9;
const RAIL_SAMPLE_SPACING = 0.45;
const RAIL_GLOW_SLEEPERS = 4; // only these, at the forming end, glow
// Trestle controls, foot first. The ramp eases into the foot heading
// south-south-west so the ground track joins it without a kink; the
// line then climbs and curves away toward the wind tower.
const TRESTLE_CONTROLS = [
  [-1.3, 0.1, -3], [-0.7, 0.6, -5.5], [0.6, 1.5, -9], [2.2, 2.8, -14],
  [4.6, 4.8, -22], [4.4, 6.4, -33], [0, 7.2, -46], [-12, 7.6, -60],
  [-28, 8, -74], [-60, 8, -90], [-105, 9, -120]];
const railSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const railAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const railMul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const railDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const railLen = a => Math.hypot(a[0], a[1], a[2]);
const railNorm = a => railMul(a, 1 / (railLen(a) || 1));
const railLerp = (a, b, t) => railAdd(a, railMul(railSub(b, a), t));
const railDist = (a, b) => railLen(railSub(a, b));
// Centripetal Catmull-Rom point (Barry-Goldman), matching the curve
// family the trestle train already runs on.
function railCrPoint(p0, p1, p2, p3, t) {
  const knot = (a, b) => Math.max(1e-4, Math.pow(railDist(a, b), 0.5));
  const t0 = 0, t1 = t0 + knot(p0, p1), t2 = t1 + knot(p1, p2),
    t3 = t2 + knot(p2, p3), tt = t1 + (t2 - t1) * t;
  const A1 = railLerp(p0, p1, (tt - t0) / (t1 - t0)),
    A2 = railLerp(p1, p2, (tt - t1) / (t2 - t1)),
    A3 = railLerp(p2, p3, (tt - t2) / (t3 - t2));
  const B1 = railLerp(A1, A2, (tt - t0) / (t2 - t0)),
    B2 = railLerp(A2, A3, (tt - t1) / (t3 - t1));
  return railLerp(B1, B2, (tt - t1) / (t2 - t1));
}
// Arc-length resample a point sequence at constant spacing; the exact
// final point is always kept (the forming end under the hooves).
function railResample(pts, spacing) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + railDist(pts[i], pts[i - 1]));
  const total = cum[cum.length - 1], out = [];
  // Divide the remainder evenly so every interval is the same length,
  // including the last one into the forming end: no short final gap.
  const steps = Math.max(1, Math.round(total / spacing));
  const step = total / steps;
  let idx = 1;
  for (let k = 0; k < steps; k++) {
    const s = k * step;
    while (idx < cum.length - 1 && cum[idx] < s) idx++;
    const seg = cum[idx] - cum[idx - 1] || 1;
    out.push(railLerp(pts[idx - 1], pts[idx], (s - cum[idx - 1]) / seg));
  }
  out.push(pts[pts.length - 1]);
  return { samples: out, length: total };
}
function railSampleControls(controls, spacing) {
  const pts = [controls[0]];
  const ext = [railAdd(controls[0], railSub(controls[0], controls[1])),
    ...controls,
    railAdd(controls[controls.length - 1],
      railSub(controls[controls.length - 1], controls[controls.length - 2]))];
  for (let i = 0; i < controls.length - 1; i++) {
    const n = Math.max(4, Math.ceil(railDist(controls[i], controls[i + 1]) / 0.1));
    for (let j = 1; j <= n; j++)
      pts.push(railCrPoint(ext[i], ext[i + 1], ext[i + 2], ext[i + 3], j / n));
  }
  return railResample(pts, spacing);
}
function railHermite(p0, m0, p1, m1, t) {
  const t2 = t * t, t3 = t2 * t;
  return railAdd(
    railAdd(railMul(p0, 2 * t3 - 3 * t2 + 1), railMul(m0, t3 - 2 * t2 + t)),
    railAdd(railMul(p1, -2 * t3 + 3 * t2), railMul(m1, t3 - t2)));
}
// Build the railway curve(s). When the player's converted track starts
// near the trestle foot (every seeded opening does), trestle + ramp +
// ground + hooves are ONE curve: the trestle samples and the ridden
// ground samples are concatenated, Gaussian-smoothed across the join
// (the elevated trestle itself is faded out of the smoothing so the
// train stays on its rails), and finished with a Hermite blend so the
// tangent at the forming end is exactly the horse's heading. A track
// that starts far from the foot (an old save) keeps the trestle as its
// own curve from the same generator instead of sprouting a fake join.
// playerPoints: converted [{x,z}...]; rider: {x,z} forming end or
// null; heading: horse heading at the forming end; terrain: (x,z)=>y.
function buildRailwayCurves(playerPoints, rider, heading, terrain) {
  const spacing = RAIL_SAMPLE_SPACING;
  const trestle = railSampleControls([...TRESTLE_CONTROLS].reverse(), spacing);
  const foot = TRESTLE_CONTROLS[0];
  const hasGround = playerPoints && playerPoints.length >= 2;
  if (!hasGround)
    return [{ samples: trestle.samples, length: trestle.length,
      glow: 0, joined: false, joinArc: trestle.length }];
  const front = playerPoints[playerPoints.length - 1];
  const end = rider ? [rider.x, terrain(rider.x, rider.z) + 0.02, rider.z]
    : [front.x, terrain(front.x, front.z) + 0.02, front.z];
  const endDir = [Math.sin(heading), 0, Math.cos(heading)];
  const poly = playerPoints.map(p => [p.x, terrain(p.x, p.z) + 0.02, p.z]);
  if (railDist(poly[poly.length - 1], end) > 0.05) poly.push(end);
  const ground = railResample(poly, spacing);
  const joined = Math.hypot(playerPoints[0].x - foot[0],
    playerPoints[0].z - foot[2]) <= 7;
  const joinIdx = joined ? trestle.samples.length - 1 : -1;
  const seq = joined
    ? [...trestle.samples,
       ...ground.samples.filter(p => railDist(p, foot) > 0.3)]
    : [...ground.samples];
  const endIdx = seq.length - 1;
  // Pinned straight extension past the hooves: the smoothing kernel
  // sees the heading line ahead, so the curve arrives along it. The
  // extension itself is trimmed off; rails end under the hooves.
  const extN = Math.round(12 / spacing);
  for (let i = 1; i <= extN; i++)
    seq.push(railAdd(end, railMul(endDir, i * spacing)));
  const weights = seq.map((p, i) => {
    if (i > endIdx || i === 0) return 0;
    if (joined && i < joinIdx) {
      const d = (joinIdx - i) * spacing;
      if (d > 12) return 0;
      if (d < 3) return 1;
      const t = (12 - d) / 9;
      return t * t * (3 - 2 * t);
    }
    return 1;
  });
  const sigma = 3.4, radius = Math.ceil(3 * sigma / spacing);
  const kernel = [];
  let ksum = 0;
  for (let k = -radius; k <= radius; k++) {
    const w = Math.exp(-0.5 * Math.pow(k * spacing / sigma, 2));
    kernel.push(w); ksum += w;
  }
  const smoothed = seq.map(p => [...p]);
  for (let i = 0; i < seq.length; i++) {
    if (!weights[i]) continue;
    let acc = [0, 0, 0], ws = 0;
    for (let k = -radius; k <= radius; k++) {
      const j = i + k;
      if (j < 0 || j >= seq.length) continue;
      const w = kernel[k + radius];
      acc = railAdd(acc, railMul(seq[j], w)); ws += w;
    }
    smoothed[i] = railLerp(seq[i], railMul(acc, 1 / ws), weights[i]);
  }
  const trimmed = smoothed.slice(0, endIdx + 1);
  trimmed[0] = seq[0];
  trimmed[trimmed.length - 1] = end;
  // Ground bed never buries its sleepers or floats over a dip; the
  // elevated trestle and ramp keep their designed heights.
  const groundStart = joined ? joinIdx : 0;
  for (let i = groundStart; i < trimmed.length; i++) {
    const ty = terrain(trimmed[i][0], trimmed[i][2]);
    trimmed[i][1] = Math.min(Math.max(trimmed[i][1], ty - 0.03), ty + 0.4);
  }
  trimmed[trimmed.length - 1] = end;
  // Final Hermite blend: tangent at the hooves is the horse's heading,
  // so the horse stands on the curve heading along it, hooves between
  // the rails. The blend spreads the last turn over ~11 units.
  const base = railResample(trimmed, spacing);
  const samples = base.samples;
  const back = Math.min(samples.length - 4, Math.round(11 / spacing));
  const i0 = samples.length - 1 - back;
  const p0 = samples[i0];
  const t0 = railNorm(railSub(samples[i0 + 2], samples[i0 - 2]));
  const chord = railDist(p0, end);
  const out = samples.slice(0, i0);
  const n = Math.max(4, Math.round(chord / spacing));
  for (let j = 0; j <= n; j++) {
    const p = railHermite(p0, railMul(t0, chord), end,
      railMul(endDir, chord), j / n);
    const ty = terrain(p[0], p[2]);
    if (p[1] < ty - 0.03) p[1] = ty - 0.03;
    out.push(p);
  }
  out[out.length - 1] = end;
  const curve = railResample(out, spacing);
  const curves = [{ samples: curve.samples, length: curve.length,
    glow: RAIL_GLOW_SLEEPERS, joined, joinArc: joined ? trestle.length : 0 }];
  if (!joined)
    curves.unshift({ samples: trestle.samples, length: trestle.length,
      glow: 0, joined: false, joinArc: trestle.length });
  return curves;
}
// Sleeper sample indices, counted back from the forming end so one
// sleeper sits exactly under the hooves and spacing is constant.
function railSleeperIndices(sampleCount) {
  const step = Math.round(RAIL_SLEEPER_SPACING / RAIL_SAMPLE_SPACING);
  const idx = [];
  for (let i = sampleCount - 1; i >= 0; i -= step) idx.push(i);
  return idx.reverse();
}
function railTangentAt(samples, i) {
  const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
  return railNorm(railSub(b, a));
}
// One rail's centreline: constant horizontal gauge offset from the
// curve, sitting on the sleepers.
function railOffsetPoints(samples, side) {
  return samples.map((p, i) => {
    const t = railTangentAt(samples, i);
    const sx = -t[2], sz = t[0], sl = Math.hypot(sx, sz) || 1;
    return [p[0] + sx / sl * side * RAIL_GAUGE_HALF, p[1] + 0.17,
      p[2] + sz / sl * side * RAIL_GAUGE_HALF];
  });
}
// Continuity evidence: sample gap, height step and tangent change
// over one sleeper spacing, the same at the ramp join, and the end
// tangent against the horse's heading.
function railContinuity(samples, heading, joinArc) {
  const spacing = RAIL_SAMPLE_SPACING;
  let maxGapDev = 0, maxHeightStep = 0, maxTangentDeg = 0, joinTangentDeg = 0;
  for (let i = 1; i < samples.length; i++) {
    if (i < samples.length - 1)
      maxGapDev = Math.max(maxGapDev,
        Math.abs(railDist(samples[i], samples[i - 1]) - spacing));
    if (i >= 2)
      maxHeightStep = Math.max(maxHeightStep,
        Math.abs(samples[i][1] - samples[i - 2][1]));
    if (i >= 4) {
      const t1 = railNorm(railSub(samples[i - 2], samples[i - 4]));
      const t2 = railNorm(railSub(samples[i], samples[i - 2]));
      const deg = Math.acos(Math.min(1, Math.max(-1, railDot(t1, t2))))
        * 180 / Math.PI;
      maxTangentDeg = Math.max(maxTangentDeg, deg);
      if (Math.abs(i * spacing - joinArc) <= 6)
        joinTangentDeg = Math.max(joinTangentDeg, deg);
    }
  }
  const endT = railNorm(railSub(samples[samples.length - 1],
    samples[samples.length - 3]));
  const endDir = [Math.sin(heading), 0, Math.cos(heading)];
  const endTangentDeg = Math.acos(Math.min(1, Math.max(-1,
    railDot(endT, endDir)))) * 180 / Math.PI;
  return { maxGapDev, maxHeightStep, maxTangentDeg, joinTangentDeg,
    endTangentDeg };
}
// railway-curve-math-end

// The trestle train (ambient + boardable) runs the same controls the
// visual curve is sampled from, so wheels and rails agree.
const railPath = new THREE.CatmullRomCurve3(
  TRESTLE_CONTROLS.map(a => new V(...a)));

// ---------- the one generator: rails + sleepers + trestle bents ----------
const railSteelMat = M(0x8a8378, { metalness: 0.8, roughness: 0.3 });
const railGlowWoodMat = M(0xffe2b8, { map: wd.map, emissive: 0xff8a1a,
  emissiveIntensity: 0.38, roughness: 0.8 });
function buildRailwayMeshes(samples, glowCount) {
  const group = new THREE.Group();
  // Two thin bright steel rails at constant gauge, from the one curve.
  for (const side of [-1, 1]) {
    const pts = railOffsetPoints(samples, side).map(p => new V(...p));
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),
        Math.min(1400, samples.length * 2), 0.055, 8), railSteelMat);
    rail.castShadow = rail.receiveShadow = true;
    group.add(rail);
  }
  // Wooden sleepers at constant spacing; only the last few at the
  // forming end glow softly. No light beams anywhere.
  const sleeperIdx = railSleeperIndices(samples.length);
  const glowIdx = glowCount ? sleeperIdx.slice(-glowCount) : [];
  const plainIdx = glowCount ? sleeperIdx.slice(0, -glowCount) : sleeperIdx;
  const sleeperGeo = new THREE.BoxGeometry(2.2, 0.11, 0.3);
  const placeSleepers = (indices, mat) => {
    if (!indices.length) return;
    const mesh = new THREE.InstancedMesh(sleeperGeo, mat, indices.length);
    const m4 = new THREE.Matrix4(), pos = new V(), xA = new V(),
      yA = new V(), zA = new V(), up = new V(0, 1, 0);
    indices.forEach((si, k) => {
      const p = samples[si], t = railTangentAt(samples, si);
      zA.set(t[0], t[1], t[2]);
      xA.crossVectors(up, zA).normalize();
      yA.crossVectors(zA, xA);
      pos.set(p[0], p[1], p[2]).addScaledVector(yA, 0.055);
      m4.makeBasis(xA, yA, zA).setPosition(pos);
      mesh.setMatrixAt(k, m4);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  placeSleepers(plainIdx, wd);
  placeSleepers(glowIdx, railGlowWoodMat);
  // Trestle bents wherever the curve runs elevated, at constant
  // spacing along the same curve: legs, rungs and cross braces as one
  // instanced mesh of beams.
  const beams = [];
  for (let i = 0; i < samples.length; i += 8) {
    const p = samples[i];
    const groundY = W.terrainHeightAt(p[0], p[2]);
    const height = p[1] - groundY;
    if (height <= 0.85) continue;
    const t = railTangentAt(samples, i);
    const sx = -t[2], sz = t[0], sl = Math.hypot(sx, sz) || 1;
    const side = [sx / sl, 0, sz / sl];
    const tops = [];
    for (const k of [-1, 1]) {
      const a = [p[0] + side[0] * k * 0.8, p[1] - 0.05, p[2] + side[2] * k * 0.8];
      const b = [p[0] + side[0] * k * (0.9 + height * 0.13), 0,
        p[2] + side[2] * k * (0.9 + height * 0.13)];
      b[1] = W.terrainHeightAt(b[0], b[2]);
      beams.push([a, b, 0.1]);
      tops.push([a, b]);
    }
    for (let f = 0.15; f < 0.9; f += 0.33) {
      const L = railLerp(tops[0][0], tops[0][1], f),
        Rr = railLerp(tops[1][0], tops[1][1], f),
        L2 = railLerp(tops[0][0], tops[0][1], Math.min(1, f + 0.33)),
        R2 = railLerp(tops[1][0], tops[1][1], Math.min(1, f + 0.33));
      beams.push([L, Rr, 0.05], [L, R2, 0.035], [Rr, L2, 0.035]);
    }
  }
  if (beams.length) {
    const bent = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1, 1, 1, 8), wdD, beams.length);
    const m4 = new THREE.Matrix4(), pos = new V(), quat = new THREE.Quaternion(),
      scale = new V(), dir = new V(), up = new V(0, 1, 0);
    beams.forEach(([a, b, r], k) => {
      dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const length = dir.length();
      pos.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      quat.setFromUnitVectors(up, dir.normalize());
      scale.set(r, length, r);
      m4.compose(pos, quat, scale);
      bent.setMatrixAt(k, m4);
    });
    bent.castShadow = bent.receiveShadow = true;
    group.add(bent);
  }
  return group;
}
// The distant valley line uses the same generator on its own curve.
const farPath = new THREE.CatmullRomCurve3(
  [[90, 6, -95], [50, 9, -90], [15, 12, -100], [-30, 11, -120], [-90, 14, -135]]
    .map(a => new V(...a)));
{
  const far = railSampleControls(farPath.points.map(p => [p.x, p.y, p.z]),
    RAIL_SAMPLE_SPACING);
  sc.add(buildRailwayMeshes(far.samples, 0));
}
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
// ---------- the player's track, rebuilt as the one curve ----------
const trackGroup = new THREE.Group(); sc.add(trackGroup);
function rebuildTrack(track, riderX, riderZ) {
  const converted = track.points.slice(0, track.converted + 1);
  const front = converted[converted.length - 1];
  // The forming end reaches under the hooves when the rider is right
  // there; a rider far from the front (teleport, walk mode) never
  // stretches the curve across the valley.
  const riderNear = front && riderX !== undefined &&
    Math.hypot(riderX - front.x, riderZ - front.z) <= 3.5;
  const rider = riderNear ? { x: riderX, z: riderZ } : null;
  const heading = rider ? state.horseHeading
    : front && converted.length > 1
      ? Math.atan2(front.x - converted[converted.length - 2].x,
          front.z - converted[converted.length - 2].z)
      : state.horseHeading;
  const curves = buildRailwayCurves(
    converted.length >= 2 ? converted : null, rider, heading,
    (x, z) => W.terrainHeightAt(x, z));
  trackGroup.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  trackGroup.clear();
  for (const curve of curves)
    trackGroup.add(buildRailwayMeshes(curve.samples, curve.glow));
  // Live continuity evidence for proof captures and verify tools.
  const main = curves[curves.length - 1];
  const cont = railContinuity(main.samples, heading, main.joinArc);
  window.__railwayProof = {
    curves: curves.length, joined: main.joined,
    length: Math.round(main.length * 10) / 10,
    sleepers: railSleeperIndices(main.samples.length).length,
    glowSleepers: main.glow,
    maxGapDev: Math.round(cont.maxGapDev * 1000) / 1000,
    maxHeightStep: Math.round(cont.maxHeightStep * 1000) / 1000,
    maxTangentDeg: Math.round(cont.maxTangentDeg * 100) / 100,
    joinTangentDeg: Math.round(cont.joinTangentDeg * 100) / 100,
    endTangentDeg: Math.round(cont.endTangentDeg * 100) / 100
  };
}
// No join FX any more: no sparkles, no rim light, no flying sleepers,
// no glow beams. The forming end is just the last sleepers glowing
// softly on the one curve. Kept as a hook because the frame loop
// calls it; it only silences the legacy effects other chunks own.
function updateJoinFX() {
  sparkles.visible = false;
  rim.intensity = 0;
}
// Declared proof cameras (?railproof=top|ramp): real renders of the
// current code with live HUD, only the viewpoint is held. Used for
// the STEP 1 top-down whole-curve and ramp-join close-up evidence.
if (params.get('railproof')) {
  const proofView = params.get('railproof');
  const renderFrame = composer.render.bind(composer);
  composer.render = () => {
    if (proofView === 'top') {
      // Up along the curve itself (hooves to trestle far end), so the
      // whole curve runs down the centre of the frame, clear of HUD.
      cam.up.set(-0.61, 0, -0.79);
      cam.position.set(-51, 214, -50);
      cam.lookAt(-51, 0, -50);
    } else if (proofView === 'ramp') {
      cam.up.set(0, 1, 0);
      cam.position.set(7.5, 3.2, 4.5);
      cam.lookAt(-0.8, 0.9, -6.5);
    }
    renderFrame();
    if (proofView === 'video') {
      // Real rendered gameplay frames for the STEP 1 proof video:
      // one frame each time the galloping horse has advanced, so the
      // rails visibly form under its hooves. Canvas only, no HUD.
      window.__railFrames = window.__railFrames || [];
      const last = window.__railFrameAt || { x: -999, z: -999 };
      if (window.__railFrames.length < 60 &&
          Math.hypot(state.horseX - last.x, state.horseZ - last.z) > 0.55) {
        window.__railFrames.push(
          renderer.domElement.toDataURL('image/jpeg', 0.72));
        window.__railFrameAt = { x: state.horseX, z: state.horseZ };
      }
    }
  };
}
// ribbon-chunk 25 railway
// ---------- travel modes ----------
function trackArcLengths() {
  const pts = state.track.points, cum = [0];
  for (let i = 1; i < pts.length; i++)
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return cum;
}

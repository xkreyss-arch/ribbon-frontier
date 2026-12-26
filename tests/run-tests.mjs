// Ribbon Frontier — Node tests for the pure world data, the 24-quest
// system, dirt-trail-becomes-railway track logic, counters and save.
// Every number on the HUD is asserted here against the real data.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// UMD modules: under "type":"module" they register on globalThis instead
// of module.exports, so fall back to the globals they set.
const worldMod = require('../game/src/world-data.js');
const world = worldMod.TOWNS ? worldMod : globalThis.RibbonWorld;
const sysMod = require('../game/src/systems.js');
const sys = sysMod.QUESTS ? sysMod : globalThis.RibbonSystems;

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

check('world really has 5 towns, 8 landmarks, 40 residents, 24 quests', () => {
  assert.equal(world.TOWNS.length, 5);
  assert.equal(world.LANDMARKS.length, 8);
  assert.equal(world.RESIDENTS.length, 40);
  assert.equal(sys.QUESTS.length, 24);
  assert.deepEqual(sys.WORLD_TARGETS,
    { towns: 5, landmarks: 8, quests: 24, residents: 40, travelModes: 4 });
  const names = new Set(world.RESIDENTS.map((r) => r.name));
  assert.equal(names.size, 40);
  world.TOWNS.forEach((t, i) => {
    assert.equal(world.RESIDENTS.filter((r) => r.town === i).length, 8, t.name);
  });
});

check('24 quests split deliver 8 / race 6 / connect 5 / find 5, givers real', () => {
  const byType = {};
  sys.QUESTS.forEach((q) => {
    byType[q.type] = (byType[q.type] || 0) + 1;
    assert.ok(world.residentByName(q.giver), q.id);
    assert.ok(q.rewardSilver > 0 && q.rewardSpikes > 0, q.id);
    assert.ok(Number.isFinite(q.from.x) && Number.isFinite(q.to.x), q.id);
    if (q.type === 'race') assert.ok(q.parSeconds > 0, q.id);
  });
  assert.deepEqual(byType, { deliver: 8, race: 6, connect: 5, find: 5 });
  assert.equal(sys.QUESTS[0].title, 'Medicine for the Clock');
  assert.equal(sys.QUESTS[0].rewardSilver, 40);
});

check('every quest is completable through the real accept/complete flow', () => {
  sys.QUESTS.forEach((q) => {
    const st = sys.createQuestState();
    assert.equal(sys.acceptQuest(st, q.id, 100), true, q.id);
    const res = sys.tryCompleteQuest(st, q.to.x, q.to.z, 105,
      { radius: 11, trackOk: true });
    assert.ok(res && !res.failed, q.id);
    assert.equal(st.completed, 1);
    assert.equal(st.silver, q.rewardSilver);
  });
  // Race par failure and connect-without-track failure are real failures.
  const race = sys.QUESTS.find((q) => q.type === 'race');
  const st2 = sys.createQuestState();
  sys.acceptQuest(st2, race.id, 0);
  assert.equal(sys.tryCompleteQuest(st2, race.to.x, race.to.z,
    race.parSeconds + 5, {}).failed, 'par');
  const conn = sys.QUESTS.find((q) => q.type === 'connect');
  const st3 = sys.createQuestState();
  sys.acceptQuest(st3, conn.id, 0);
  assert.equal(sys.tryCompleteQuest(st3, conn.to.x, conn.to.z, 10,
    { trackOk: false }).failed, 'track');
});

check('train is exactly 3x horse speed; all four modes have real speeds', () => {
  assert.equal(sys.SPEEDS.train, sys.SPEEDS.horse * 3);
  assert.ok(sys.SPEEDS.horse > sys.SPEEDS.canoe);
  assert.ok(sys.SPEEDS.canoe > sys.SPEEDS.walk);
});

check('dirt trail converts to railway only behind the rider', () => {
  const track = sys.createTrack();
  for (let x = 0; x <= 80; x += 4) sys.recordTrailPoint(track, x, 0);
  assert.ok(track.points.length >= 18);
  assert.equal(track.converted, 0);
  const n = sys.convertTrail(track, 80, 0, 15);
  assert.ok(n > 10 && track.converted < track.points.length - 1);
  assert.ok(track.railLength > 50);
  assert.ok(Math.abs(sys.trackKm(track) - track.railLength / 100) < 1e-9);
  const mid = sys.trackPointAt(track, track.railLength / 2);
  assert.ok(mid && mid.x > 10 && mid.x < 60);
  assert.equal(sys.trackConnects(track, { x: 0, z: 0 }, { x: 62, z: 0 }, 26), true);
  assert.equal(sys.trackConnects(track, { x: 0, z: 0 }, { x: 200, z: 200 }, 26), false);
});

check('conversion follows trail arc length around a loop', () => {
  // Ride east, loop south and back west so the trail end passes close
  // to its own start: conversion must still advance in ridden order
  // and leave only the clearance tail as dirt behind the rider.
  const track = sys.createTrack();
  const path = [[0, 0], [40, 0], [80, 0], [80, 30], [40, 34], [4, 30], [2, 12]];
  path.forEach(([x, z]) => {
    let last = track.points[track.points.length - 1];
    if (!last) { sys.recordTrailPoint(track, x, z); return; }
    const steps = Math.ceil(Math.hypot(x - last.x, z - last.z) / 3.4);
    for (let i = 1; i <= steps; i++) {
      sys.recordTrailPoint(track,
        last.x + (x - last.x) * i / steps, last.z + (z - last.z) * i / steps);
    }
  });
  sys.convertTrail(track, 2, 12, 12);
  assert.ok(track.converted > track.points.length - 8, 'loop converted');
  assert.ok(track.converted < track.points.length - 1, 'dirt tail remains');
  assert.ok(track.railLength > 150);
});

check('counters count real visits; HUD summary matches data', () => {
  const counters = sys.createCounters();
  const qs = sys.createQuestState();
  const track = sys.createTrack();
  sys.markNear(counters, world.TOWNS[0].x, world.TOWNS[0].z);
  sys.markNear(counters, world.LANDMARKS[0].x, world.LANDMARKS[0].z);
  const c = sys.counterSummary(counters, qs, track);
  assert.equal(c.towns, 1); assert.equal(c.townsTotal, 5);
  assert.equal(c.landmarks, 1); assert.equal(c.landmarksTotal, 8);
  assert.equal(c.questsTotal, 24); assert.equal(c.trackKm, 0);
});

check('save serialises and parses back; corrupt save rejected', () => {
  const counters = sys.createCounters();
  sys.markNear(counters, 0, 8);
  const json = sys.serializeSave({
    player: { x: 12, z: -4, heading: 1.2 }, mode: 'horse',
    quests: { status: { q01: 'done' }, completed: 1, silver: 40, spikes: 1 },
    counters,
    track: { points: [{ x: 0, z: 0 }, { x: 8, z: 0 }], converted: 1,
      dirtLength: 8, railLength: 8 }
  });
  const back = sys.parseSave(json);
  assert.equal(back.player.x, 12);
  assert.equal(back.quests.silver, 40);
  assert.equal(back.track.converted, 1);
  assert.equal(sys.parseSave('{broken'), null);
  assert.equal(sys.parseSave('{"v":2}'), null);
});

check('terrain: towns on dry land, river channel below water, rim rises', () => {
  world.TOWNS.forEach((t) => {
    assert.ok(world.terrainHeightAt(t.x, t.z) > world.WATER_Y + 1, t.name);
  });
  const riverMid = world.RIVER[5];
  assert.ok(world.terrainHeightAt(riverMid[0], riverMid[1]) < world.WATER_Y);
  assert.ok(world.terrainHeightAt(300, 0) > 18);
  assert.equal(world.LANDMARKS[0].height, 37); // giant wind clock tower
});

check('geography matches the concept street and cover cast', () => {
  // Wind tower at the street's end, full base-to-tip in the cover frame.
  assert.deepEqual([world.LANDMARKS[0].x, world.LANDMARKS[0].z], [-14, -44]);
  // Ana Beltran (first quest giver) stands on the street by the wagon.
  const ana = world.residentByName('Ana Beltran');
  assert.ok(Math.abs(ana.x) < 8 && ana.z > -6 && ana.z < 0);
  assert.equal(sys.QUESTS[0].giver, 'Ana Beltran');
  assert.equal(sys.QUESTS[0].to.label, 'Old Marta');
  // At least eight named residents stand on/near the cover street.
  const onStreet = world.RESIDENTS.filter((r) =>
    Math.abs(r.x) < 10 && r.z > -30 && r.z < 4);
  assert.ok(onStreet.length >= 8, `only ${onStreet.length} residents on street`);
  // Main street itself is packed flat for riding.
  assert.ok(Math.abs(world.terrainHeightAt(0, -14)) < 0.2);
  assert.ok(Math.abs(world.terrainHeightAt(0.15, 3.1)) < 0.2);
});

check('mid-game opening: six quests done, seventh under way, via real flow', () => {
  const qs = sys.createQuestState();
  for (const id of ['q20', 'q09', 'q10', 'q02', 'q15', 'q16']) {
    const q = sys.questById(id);
    assert.equal(sys.acceptQuest(qs, id, 0), true, id);
    const res = sys.tryCompleteQuest(qs, q.to.x, q.to.z, 5,
      { radius: 11, trackOk: true, ignorePar: true });
    assert.ok(res && !res.failed, id);
  }
  assert.equal(qs.completed, 6);
  assert.ok(qs.silver > 300 && qs.spikes >= 10);
  assert.equal(sys.acceptQuest(qs, 'q01', 0), true);
  assert.equal(qs.activeId, 'q01');
});

check('one railway curve: no gap, no sudden height/direction change at any join', () => {
  // Extract the pure curve maths verbatim from the shipped railway.js
  // so this test measures the code the game actually runs.
  const { readFileSync } = require('node:fs');
  const src = readFileSync(new URL('../game/src/railway.js', import.meta.url), 'utf8');
  const block = src.split('// railway-curve-math-start')[1]
    .split('// railway-curve-math-end')[0];
  const rail = new Function(block + `; return { buildRailwayCurves,
    railContinuity, railSleeperIndices, railOffsetPoints,
    RAIL_GAUGE_HALF, RAIL_SLEEPER_SPACING, RAIL_GLOW_SLEEPERS,
    TRESTLE_CONTROLS };`)();
  const terrain = (x, z) => world.terrainHeightAt(x, z);
  // Seeded openings exactly as save.js/main.js lay them: route points
  // sampled every 0.6, approach straight along the horse's heading.
  const seed = (route, end, headingDeg) => {
    const hd = headingDeg * Math.PI / 180;
    const approach = [end[0] - Math.sin(hd) * 7, end[1] - Math.cos(hd) * 7];
    const full = [...route, approach, end], pts = [];
    for (let i = 0; i < full.length - 1; i++) {
      const [a, b] = [full[i], full[i + 1]];
      const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6);
      for (let k = i ? 1 : 0; k <= steps; k++)
        pts.push({ x: a[0] + (b[0] - a[0]) * k / steps,
          z: a[1] + (b[1] - a[1]) * k / steps });
    }
    return pts;
  };
  const cases = [
    ['cover3', seed([[-2, -2], [-2, 7], [-2.5, 15]], [4, 24], 75), [4, 24], 75],
    ['arrival', seed([[-1.3, -3], [0, 2]], [0.3, 7],
      Math.atan2(0.3, 5) * 180 / Math.PI), [0.3, 7],
      Math.atan2(0.3, 5) * 180 / Math.PI],
    ['cover2', seed([[-1.3, -3], [-2.2, 2], [-3.1, 7]], [-4.4, 13.7], -10),
      [-4.4, 13.7], -10],
  ];
  for (const [name, pts, end, headingDeg] of cases) {
    const heading = headingDeg * Math.PI / 180;
    const curves = rail.buildRailwayCurves(pts,
      { x: end[0], z: end[1] }, heading, terrain);
    assert.equal(curves.length, 1, name + ': one single curve');
    const curve = curves[0];
    assert.equal(curve.joined, true, name + ': ground joins trestle');
    assert.equal(curve.glow, 4, name + ': only last 4 sleepers glow');
    assert.ok(curve.length > 180, name + ': curve reaches the trestle');
    const cont = rail.railContinuity(curve.samples, heading, curve.joinArc);
    assert.ok(cont.maxGapDev < 0.02,
      `${name}: no gap (dev ${cont.maxGapDev})`);
    assert.ok(cont.maxHeightStep < 0.3,
      `${name}: no sudden height change (${cont.maxHeightStep}/0.9u)`);
    assert.ok(cont.joinTangentDeg < 6,
      `${name}: ramp join direction change ${cont.joinTangentDeg}deg/0.9u`);
    assert.ok(cont.maxTangentDeg < 12,
      `${name}: whole-curve direction change ${cont.maxTangentDeg}deg/0.9u`);
    assert.ok(cont.endTangentDeg < 5,
      `${name}: horse heading along tangent (${cont.endTangentDeg}deg)`);
    // Forming end exactly under the hooves; far end on the trestle.
    const last = curve.samples[curve.samples.length - 1];
    assert.ok(Math.hypot(last[0] - end[0], last[2] - end[1]) < 0.01,
      name + ': curve ends under hooves');
    const first = curve.samples[0];
    assert.deepEqual(first.map(v => Math.round(v)), [-105, 9, -120],
      name + ': curve starts at trestle far end');
    // Constant gauge everywhere, ground and trestle alike.
    const left = rail.railOffsetPoints(curve.samples, -1);
    const right = rail.railOffsetPoints(curve.samples, 1);
    for (let i = 0; i < left.length; i += 17) {
      const gauge = Math.hypot(left[i][0] - right[i][0],
        left[i][2] - right[i][2]);
      assert.ok(Math.abs(gauge - rail.RAIL_GAUGE_HALF * 2) < 0.01,
        `${name}: gauge ${gauge} at sample ${i}`);
    }
    // Sleepers at constant spacing, last one under the hooves.
    const idx = rail.railSleeperIndices(curve.samples.length);
    assert.equal(idx[idx.length - 1], curve.samples.length - 1);
    for (let k = 1; k < idx.length; k++) {
      const a = curve.samples[idx[k - 1]], b = curve.samples[idx[k]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      assert.ok(Math.abs(d - rail.RAIL_SLEEPER_SPACING) < 0.06,
        `${name}: sleeper spacing ${d}`);
    }
  }
  // A track starting far from the foot never sprouts a fake join:
  // trestle and ground stay two curves from the same generator.
  const far = rail.buildRailwayCurves(
    [{ x: 60, z: 60 }, { x: 66, z: 64 }, { x: 72, z: 64 }],
    { x: 72, z: 64 }, Math.PI / 2, terrain);
  assert.equal(far.length, 2);
  assert.equal(far[0].glow, 0);
  assert.equal(far[1].glow, rail.RAIL_GLOW_SLEEPERS);
});

console.log(`\n${passed} tests passed`);

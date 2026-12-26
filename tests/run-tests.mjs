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

console.log(`\n${passed} tests passed`);

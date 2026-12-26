const saveGameStateSeedRouteSaveAndLoad = 'save';
// save.js — game state, the seeded arrival route down main street, and save/load so the valley remembers your railway.
// ribbon-chunk 20 save
// ---------- game state, save, starting seed ----------
const SAVE_KEY = 'ribbon-frontier-v2';
const state = {
  mode: 'horse', // horse | walk | train | canoe
  x: START_X, z: START_Z, heading: START_HEADING, speed: 0,
  horseX: START_X, horseZ: START_Z, horseHeading: START_HEADING,
  trainS: 0, trainSpeed: 0, trainLine: 'player', canoeS: 0, canoeLat: 0, canoeSpeed: 0,
  quests: S.createQuestState(), counters: S.createCounters(),
  track: S.createTrack(), time: 0, ready: false
};
// The courier galloped down main street under the trestle this morning:
// one continuous line — finished railway behind (rising onto the
// trestle), glowing join under the hooves, plain dirt trail ahead.
const SEED_ROUTE = [[0, -46], [4.4, -33], [4.6, -22], [2.2, -14], [-0.4, -8],
  [-1.3, -3], [0, 2], [START_X, START_Z]];
function seedTrackTo(endX, endZ) {
  state.track = S.createTrack();
  // Final approach straight along the horse's heading, so the horse
  // stands ON its track heading along it (never beside a bent end):
  // drop seed waypoints past the approach point, then run in straight.
  const approach = [endX - Math.sin(START_HEADING) * 7,
    endZ - Math.cos(START_HEADING) * 7];
  const route = SEED_ROUTE.slice(0, -1)
    .filter(([, z]) => z < approach[1]).concat([approach, [endX, endZ]]);
  for (let i = 0; i < route.length - 1; i++) {
    const [ax, az] = route[i], [bx, bz] = route[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6);
    for (let k = i === 0 ? 0 : 1; k <= steps; k++)
      S.recordTrailPoint(state.track, ax + (bx - ax) * k / steps, az + (bz - az) * k / steps);
  }
  S.convertTrail(state.track, endX, endZ, 0.6); // finished rails reach under the hooves; dirt ahead stays plain
  rebuildTrack(state.track, endX, endZ);
}
function seedArrival() {
  // Mid-game opening, honestly: you are the courier returning to a
  // valley you have already stitched. Six quests are completed through
  // the real accept/complete flow (silver and spikes really earned),
  // three towns reached, and Medicine for the Clock is under way.
  // Every HUD counter reads this live state; nothing is typed in.
  seedTrackTo(state.x, state.z);
  for (const [x, z] of [[0, -14], [-88, -78], [92, 52], [-52, -34], [40, 74]])
    S.markNear(state.counters, x, z);
  state.counters.landmarksFound['wind-tower'] = true; // tower in plain sight
  for (const id of ['q20', 'q09', 'q10', 'q02', 'q15', 'q16']) {
    const q = S.questById(id);
    if (S.acceptQuest(state.quests, id, 0))
      S.tryCompleteQuest(state.quests, q.to.x, q.to.z, 5,
        { radius: 11, trackOk: true, ignorePar: true });
  }
  S.acceptQuest(state.quests, 'q01', 0); // Medicine for the Clock, under way
}
function saveGame() {
  if (DEMO) return;
  try {
    localStorage.setItem(SAVE_KEY, S.serializeSave({
      player: { x: state.x, z: state.z, heading: state.heading },
      mode: state.mode === 'train' || state.mode === 'canoe' ? 'horse' : state.mode,
      quests: state.quests, counters: state.counters, track: state.track }));
  } catch (e) { /* storage unavailable: play on without saving */ }
}
function loadGame() {
  if (DEMO) return false;
  try {
    const s = S.parseSave(localStorage.getItem(SAVE_KEY) || '');
    if (!s) return false;
    state.x = s.player.x; state.z = s.player.z; state.heading = s.player.heading || 0;
    state.horseX = state.x; state.horseZ = state.z; state.horseHeading = state.heading;
    state.mode = s.mode === 'walk' ? 'walk' : 'horse';
    state.quests = Object.assign(S.createQuestState(), s.quests);
    state.counters = Object.assign(S.createCounters(), s.counters);
    state.track = Object.assign(S.createTrack(), s.track);
    rebuildTrack(state.track, state.x, state.z);
    return true;
  } catch (e) { return false; }
}
if (!loadGame()) seedArrival();


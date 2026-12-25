// Ribbon Frontier — pure systems ported from Selendang Post and rethemed:
// 24 quests (deliver / race / connect / find), dirt-trail-becomes-railway
// track logic, travel-mode speeds, counters and save serialisation.
// No rendering here; Node tests require this file directly.
(function (root) {
  'use strict';
  var W = root.RibbonWorld || (typeof require !== 'undefined' ? require('./world-data.js') : null);

  var SPEEDS = { walk: 5.4, horse: 14, train: 42, canoe: 9.5 }; // train = 3x horse
  var WORLD_TARGETS = { towns: 5, landmarks: 8, quests: 24, residents: 40, travelModes: 4 };

  function pt(name) { var r = W.residentByName(name); return { x: r.x, z: r.z, label: name }; }
  function townPt(i) { return { x: W.TOWNS[i].x, z: W.TOWNS[i].z, label: W.TOWNS[i].name }; }
  function lmPt(i) { return { x: W.LANDMARKS[i].x, z: W.LANDMARKS[i].z, label: W.LANDMARKS[i].name }; }

  // 24 quests: deliver 8, race 6, connect 5, find 5. Every giver and target
  // is a real resident / town / landmark from world-data.
  var QUESTS = [
    { id: 'q01', type: 'deliver', title: 'Medicine for the Clock', giver: 'Ana Beltran',
      from: pt('Ana Beltran'), to: pt('Old Marta'), rewardSilver: 40, rewardSpikes: 1,
      blurb: 'Ride the clock medicine to Old Marta at the wind tower.' },
    { id: 'q02', type: 'deliver', title: 'Ribbons for the Ferry', giver: 'June Calloway',
      from: pt('June Calloway'), to: pt('Bess Hartley'), rewardSilver: 55, rewardSpikes: 2,
      blurb: 'Carry dyed trail ribbons east to Bess at Siltwater Ford.' },
    { id: 'q03', type: 'deliver', title: 'Copper Samples, Sealed', giver: 'Rosa Delgado',
      from: pt('Rosa Delgado'), to: pt('May Lin'), rewardSilver: 60, rewardSpikes: 2,
      blurb: 'Bring the sealed copper samples to the telegraph office.' },
    { id: 'q04', type: 'deliver', title: 'A Bell Rope for Agnes', giver: 'Peter Lindqvist',
      from: pt('Peter Lindqvist'), to: pt('Sister Agnes'), rewardSilver: 35, rewardSpikes: 1,
      blurb: 'The chapel bell rope snapped. Deliver the new one.' },
    { id: 'q05', type: 'deliver', title: 'Smoked Fish for the Camp', giver: 'Owen Grey',
      from: pt('Owen Grey'), to: pt('Vera Kade'), rewardSilver: 50, rewardSpikes: 2,
      blurb: 'Take smoked river fish west to Vera at Two Ribbons Camp.' },
    { id: 'q06', type: 'deliver', title: 'Horseshoes for Caleb', giver: 'Ezra Cole',
      from: pt('Ezra Cole'), to: pt('Caleb Rook'), rewardSilver: 45, rewardSpikes: 3,
      blurb: 'A fresh set of shoes for the corral horses.' },
    { id: 'q07', type: 'deliver', title: 'Seeds for Juniper Wells', giver: 'Hana Yoshida',
      from: pt('Hana Yoshida'), to: pt('Mabel Ortiz'), rewardSilver: 30, rewardSpikes: 1,
      blurb: 'Walk the seed tins over to Mabel by the wells.' },
    { id: 'q08', type: 'deliver', title: 'The Surveyor’s Chain', giver: 'Sam Okafor',
      from: pt('Sam Okafor'), to: pt('Ines Duarte'), rewardSilver: 65, rewardSpikes: 3,
      blurb: 'Ines stitches maps from Sam’s survey chain. Deliver it whole.' },
    { id: 'q09', type: 'race', title: 'Tower Sprint', giver: 'Silas Pruitt',
      from: townPt(0), to: lmPt(0), parSeconds: 26, rewardSilver: 40, rewardSpikes: 2,
      blurb: 'Ribbon Flats to the wind tower before the sand runs out.' },
    { id: 'q10', type: 'race', title: 'Arch Run', giver: 'Tom Redfeather',
      from: townPt(0), to: lmPt(1), parSeconds: 24, rewardSilver: 40, rewardSpikes: 2,
      blurb: 'Beat the scout’s time to Ribbon Arch.' },
    { id: 'q11', type: 'race', title: 'Mine Road Dash', giver: 'Hank Mercer',
      from: townPt(0), to: townPt(1), parSeconds: 52, rewardSilver: 80, rewardSpikes: 4,
      blurb: 'Main street to Copper Hollow, no stopping for water.' },
    { id: 'q12', type: 'race', title: 'Ford Gallop', giver: 'Ruth Adler',
      from: townPt(0), to: townPt(2), parSeconds: 48, rewardSilver: 80, rewardSpikes: 4,
      blurb: 'Post-rider pace to Siltwater Ford.' },
    { id: 'q13', type: 'race', title: 'Juniper Climb', giver: 'Juniper Jack',
      from: lmPt(6), to: townPt(3), parSeconds: 30, rewardSilver: 60, rewardSpikes: 3,
      blurb: 'Sunspike Obelisk up to Juniper Wells, flat out.' },
    { id: 'q14', type: 'race', title: 'Camp to Bridge', giver: 'Jonas Feld',
      from: townPt(4), to: lmPt(7), parSeconds: 58, rewardSilver: 90, rewardSpikes: 5,
      blurb: 'Two Ribbons Camp to Ribbon Bridge along the river.' },
    { id: 'q15', type: 'connect', title: 'Stitch Flats to Ford', giver: 'Ines Duarte',
      from: townPt(0), to: townPt(2), rewardSilver: 100, rewardSpikes: 6,
      blurb: 'Ride the whole way: your trail becomes the railway.' },
    { id: 'q16', type: 'connect', title: 'Stitch Flats to Copper', giver: 'Sam Okafor',
      from: townPt(0), to: townPt(1), rewardSilver: 100, rewardSpikes: 6,
      blurb: 'Lay a rail ribbon to the mine camp by riding it.' },
    { id: 'q17', type: 'connect', title: 'Stitch Wells to Tower', giver: 'Old Marta',
      from: townPt(3), to: lmPt(0), rewardSilver: 85, rewardSpikes: 5,
      blurb: 'Connect Juniper Wells to the wind tower with track.' },
    { id: 'q18', type: 'connect', title: 'Stitch Camp to Flats', giver: 'Mira Solace',
      from: townPt(4), to: townPt(0), rewardSilver: 95, rewardSpikes: 6,
      blurb: 'A dyed-ribbon line from the camp to main street.' },
    { id: 'q19', type: 'connect', title: 'Stitch Bridge to Wheel', giver: 'Ben Kowalski',
      from: lmPt(7), to: lmPt(3), rewardSilver: 75, rewardSpikes: 4,
      blurb: 'Bridge to waterwheel: short line, heavy sleepers.' },
    { id: 'q20', type: 'find', title: 'Where Is Pearl?', giver: 'Ezra Cole',
      from: pt('Ezra Cole'), to: pt('Pearl Dawson'), rewardSilver: 30, rewardSpikes: 1,
      blurb: 'Pearl missed the hotel bell. Find her in Ribbon Flats.' },
    { id: 'q21', type: 'find', title: 'The Lamp Keeper’s Round', giver: 'Nora Finch',
      from: pt('Nora Finch'), to: pt('Clara Voss'), rewardSilver: 35, rewardSpikes: 1,
      blurb: 'Clara is somewhere in Copper Hollow with the lamps.' },
    { id: 'q22', type: 'find', title: 'Lila by the River', giver: 'Tessa Marlowe',
      from: pt('Tessa Marlowe'), to: pt('Lila Fontaine'), rewardSilver: 35, rewardSpikes: 1,
      blurb: 'Follow the singing to Lila at Siltwater Ford.' },
    { id: 'q23', type: 'find', title: 'Grace and the School Bell', giver: 'Alfie Turner',
      from: pt('Alfie Turner'), to: pt('Grace Mbeki'), rewardSilver: 30, rewardSpikes: 1,
      blurb: 'Grace has the bell. Juniper Wells is small; search it.' },
    { id: 'q24', type: 'find', title: 'Opal’s Lost Story', giver: 'Ned Callahan',
      from: pt('Ned Callahan'), to: pt('Opal Reyes'), rewardSilver: 40, rewardSpikes: 2,
      blurb: 'Opal keeps the camp stories. Find her before dark.' }
  ];

  function createQuestState() {
    return { status: {}, activeId: null, completed: 0, silver: 0, spikes: 0, startedAt: 0 };
  }
  function questById(id) {
    for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i];
    return null;
  }
  function acceptQuest(state, id, nowSeconds) {
    var q = questById(id);
    if (!q || state.status[id] === 'done' || state.activeId) return false;
    state.status[id] = 'active'; state.activeId = id;
    state.startedAt = nowSeconds || 0;
    return true;
  }
  // Complete when the player reaches the target point (radius in units).
  // Race quests also check par time; connect quests require track laid
  // between the points (checked by the caller via trackConnects).
  function tryCompleteQuest(state, x, z, nowSeconds, opts) {
    opts = opts || {};
    if (!state.activeId) return null;
    var q = questById(state.activeId);
    var d = Math.hypot(x - q.to.x, z - q.to.z);
    if (d > (opts.radius || 9)) return null;
    if (q.type === 'race' && (nowSeconds - state.startedAt) > q.parSeconds && !opts.ignorePar) {
      return { quest: q, failed: 'par', elapsed: nowSeconds - state.startedAt };
    }
    if (q.type === 'connect' && opts.trackOk === false) {
      return { quest: q, failed: 'track' };
    }
    state.status[q.id] = 'done'; state.activeId = null; state.completed += 1;
    state.silver += q.rewardSilver; state.spikes += q.rewardSpikes;
    return { quest: q, failed: null, elapsed: nowSeconds - state.startedAt };
  }
  function abandonQuest(state) {
    if (!state.activeId) return false;
    delete state.status[state.activeId]; state.activeId = null; return true;
  }

  // --- Dirt trail becomes railway -------------------------------------
  // The horse records trail points; each segment starts as dirt and, once
  // the rider is clear of it, converts to laid track (sleepers + rails).
  // The train may only run on converted track, at 3x horse speed.
  var SEGMENT_UNITS = 1.2; // dense enough that finished rails reach under the hooves
  function createTrack() { return { points: [], converted: 0, dirtLength: 0, railLength: 0 }; }
  function recordTrailPoint(track, x, z) {
    var pts = track.points;
    if (!pts.length) { pts.push({ x: x, z: z }); return false; }
    var last = pts[pts.length - 1];
    var d = Math.hypot(x - last.x, z - last.z);
    if (d < SEGMENT_UNITS) return false;
    pts.push({ x: x, z: z });
    track.dirtLength += d;
    return true;
  }
  // Convert every segment at least `clearance` units behind the rider
  // measured ALONG the trail (arc length), not as the crow flies: a
  // trail that loops back near the rider still converts in the order
  // it was ridden, and the glowing join always sits on the dirt just
  // behind the horse. Returns how many segments converted this call.
  function convertTrail(track, riderX, riderZ, clearance) {
    var pts = track.points, n = 0;
    if (pts.length < 2) return 0;
    var segLen = [], total = 0, i;
    for (i = 0; i < pts.length - 1; i++) {
      var len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
      segLen.push(len); total += len;
    }
    // Arc distance from the conversion front to the rider (trail end,
    // plus any partial segment the rider has ridden past the last
    // recorded point).
    var tail = Math.hypot(riderX - pts[pts.length - 1].x,
      riderZ - pts[pts.length - 1].z);
    var frontArc = 0;
    for (i = 0; i < track.converted && i < segLen.length; i++) frontArc += segLen[i];
    while (track.converted < pts.length - 1) {
      var behind = total + tail - (frontArc + segLen[track.converted]);
      if (behind < (clearance || 14)) break;
      track.railLength += segLen[track.converted];
      frontArc += segLen[track.converted];
      track.converted += 1; n += 1;
    }
    return n;
  }
  function trackKm(track) { return track.railLength * W.METRES_PER_UNIT / 1000; }
  // Point + heading at arc distance s along the converted track.
  function trackPointAt(track, s) {
    var pts = track.points;
    if (pts.length < 2 || track.converted < 1) return null;
    var remain = Math.max(0, Math.min(s, track.railLength));
    for (var i = 0; i < track.converted; i++) {
      var a = pts[i], b = pts[i + 1];
      var len = Math.hypot(b.x - a.x, b.z - a.z);
      if (remain <= len || i === track.converted - 1) {
        var t = len === 0 ? 0 : Math.min(1, remain / len);
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t,
          heading: Math.atan2(b.x - a.x, b.z - a.z) };
      }
      remain -= len;
    }
    return null;
  }
  // Does laid track pass near both points (connect-quest proof)?
  function trackConnects(track, a, b, radius) {
    radius = radius || 26;
    var nearA = false, nearB = false;
    for (var i = 0; i <= track.converted && i < track.points.length; i++) {
      var p = track.points[i];
      if (Math.hypot(p.x - a.x, p.z - a.z) < radius) nearA = true;
      if (Math.hypot(p.x - b.x, p.z - b.z) < radius) nearB = true;
    }
    return nearA && nearB;
  }

  // --- Counters + save -------------------------------------------------
  function createCounters() {
    return { townsVisited: {}, landmarksFound: {}, residentsMet: {} };
  }
  function markNear(counters, x, z) {
    var changed = [];
    W.TOWNS.forEach(function (t) {
      if (Math.hypot(x - t.x, z - t.z) < 34 && !counters.townsVisited[t.id]) {
        counters.townsVisited[t.id] = true; changed.push('town:' + t.name);
      }
    });
    W.LANDMARKS.forEach(function (l) {
      if (Math.hypot(x - l.x, z - l.z) < 30 && !counters.landmarksFound[l.id]) {
        counters.landmarksFound[l.id] = true; changed.push('landmark:' + l.name);
      }
    });
    W.RESIDENTS.forEach(function (r) {
      if (Math.hypot(x - r.x, z - r.z) < 7) counters.residentsMet[r.name] = true;
    });
    return changed;
  }
  function counterSummary(counters, questState, track) {
    return {
      towns: Object.keys(counters.townsVisited).length, townsTotal: W.TOWNS.length,
      landmarks: Object.keys(counters.landmarksFound).length, landmarksTotal: W.LANDMARKS.length,
      quests: questState.completed, questsTotal: QUESTS.length,
      residentsMet: Object.keys(counters.residentsMet).length, residentsTotal: W.RESIDENTS.length,
      trackKm: trackKm(track), silver: questState.silver, spikes: questState.spikes
    };
  }
  function serializeSave(state) {
    return JSON.stringify({ v: 1, player: state.player, mode: state.mode,
      quests: { status: state.quests.status, completed: state.quests.completed,
        silver: state.quests.silver, spikes: state.quests.spikes },
      counters: state.counters,
      track: { points: state.track.points, converted: state.track.converted,
        dirtLength: state.track.dirtLength, railLength: state.track.railLength } });
  }
  function parseSave(json) {
    try {
      var s = JSON.parse(json);
      if (!s || s.v !== 1 || !s.player || !s.quests || !s.track) return null;
      return s;
    } catch (e) { return null; }
  }

  var api = { SPEEDS: SPEEDS, WORLD_TARGETS: WORLD_TARGETS, QUESTS: QUESTS,
    createQuestState: createQuestState, questById: questById, acceptQuest: acceptQuest,
    tryCompleteQuest: tryCompleteQuest, abandonQuest: abandonQuest,
    SEGMENT_UNITS: SEGMENT_UNITS, createTrack: createTrack,
    recordTrailPoint: recordTrailPoint, convertTrail: convertTrail, trackKm: trackKm,
    trackPointAt: trackPointAt, trackConnects: trackConnects,
    createCounters: createCounters, markNear: markNear, counterSummary: counterSummary,
    serializeSave: serializeSave, parseSave: parseSave };
  root.RibbonSystems = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

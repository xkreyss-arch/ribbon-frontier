// Ribbon Frontier — pure world data, geography aligned to the concept
// scene: Ribbon Flats is the false-front street running north (houses at
// x = +/-11.5, z = -3..-38), the wind clock tower stands at the street's end
// (-14,-44), full base-to-tip in the cover frame, the elevated trestle railway climbs out of the street, and
// the Siltwater river bends down the west side of the valley and
// across the south, so one ride out of town can see tower, trestle,
// river and the next town in a single open-world frame. Five towns, eight
// landmarks, forty residents. No rendering here, so Node tests can
// require this file and count everything the HUD claims.
// 1 world unit = 10 metres for the track-laid counter.
(function (root) {
  'use strict';
  var METRES_PER_UNIT = 10;

  var TOWNS = [
    { id: 'ribbon-flats', name: 'Ribbon Flats', x: 0, z: -14, theme: 'clockmaker main street', hue: 0xc96f3b },
    { id: 'copper-hollow', name: 'Copper Hollow', x: -72, z: -58, theme: 'copper mine camp', hue: 0x9a5a34 },
    { id: 'siltwater-ford', name: 'Siltwater Ford', x: 92, z: 52, theme: 'river ferry and mill', hue: 0x4f8a93 },
    { id: 'juniper-wells', name: 'Juniper Wells', x: 88, z: -88, theme: 'juniper chapel wells', hue: 0x5d7a45 },
    { id: 'two-ribbons', name: 'Two Ribbons Camp', x: -92, z: 56, theme: 'trail camp and corral', hue: 0xb03a2e }
  ];

  var LANDMARKS = [
    { id: 'wind-tower', name: "Old Marta's Wind Tower", town: 0, x: -14, z: -44, height: 37 },
    { id: 'ribbon-arch', name: 'Ribbon Arch', town: 0, x: -64, z: -18, height: 26 },
    { id: 'copper-crown', name: 'Copper Crown Headframe', town: 1, x: -86, z: -72, height: 30 },
    { id: 'siltwater-wheel', name: 'Siltwater Waterwheel', town: 2, x: 112, z: 74, height: 18 },
    { id: 'juniper-bell', name: 'Juniper Bell Chapel', town: 3, x: 104, z: -104, height: 24 },
    { id: 'twin-mesas', name: 'Twin Mesas Gate', town: 4, x: -70, z: 28, height: 34 },
    { id: 'sunspike', name: 'Sunspike Obelisk', town: 3, x: 58, z: -40, height: 28 },
    { id: 'ribbon-bridge', name: 'Ribbon Bridge', town: 2, x: 44, z: 54, height: 12 }
  ];

  // 40 residents, 8 per town.
  var NAMES = [
    ['Old Marta', 'wind-tower clockmaker'], ['June Calloway', 'ribbon tailor'],
    ['Silas Pruitt', 'stable keeper'], ['Ana Beltran', 'general store keeper'],
    ['Tom Redfeather', 'trail scout'], ['Pearl Dawson', 'hotel keeper'],
    ['Ezra Cole', 'blacksmith'], ['May Lin', 'young telegraph runner'],
    ['Rosa Delgado', 'mine assayer'], ['Hank Mercer', 'mine foreman'],
    ['Ivy Chen', 'powder keeper'], ['Walter Boone', 'ore carter'],
    ['Clara Voss', 'lamp keeper'], ['Diego Ramos', 'mule wrangler'],
    ['Nora Finch', 'schoolteacher'], ['Sam Okafor', 'surveyor'],
    ['Bess Hartley', 'ferry keeper'], ['Luke Sandoval', 'millwright'],
    ['Tessa Marlowe', 'canoe builder'], ['Owen Grey', 'fish smoker'],
    ['Lila Fontaine', 'river singer'], ['Ben Kowalski', 'bridge carpenter'],
    ['Ruth Adler', 'post rider'], ['Cole Bennett', 'net mender'],
    ['Sister Agnes', 'chapel bell ringer'], ['Juniper Jack', 'well digger'],
    ['Mabel Ortiz', 'herb gatherer'], ['Frank Delaney', 'fence builder'],
    ['Hana Yoshida', 'seed keeper'], ['Peter Lindqvist', 'stone mason'],
    ['Grace Mbeki', 'school bell keeper'], ['Alfie Turner', 'goat herder'],
    ['Vera Kade', 'trail cook'], ['Jonas Feld', 'corral hand'],
    ['Mira Solace', 'ribbon dyer'], ['Caleb Rook', 'horse breaker'],
    ['Ines Duarte', 'map stitcher'], ['Hugo Brandt', 'wagon mender'],
    ['Opal Reyes', 'story keeper'], ['Ned Callahan', 'night watch']
  ];
  // Ribbon Flats residents stand on the concept street itself (boardwalks
  // and dirt), so the cover frame shows the real cast. Other towns use
  // street offsets around their centres.
  var FLATS_SPOTS = [
    [-4, -38], // Old Marta at the street end, under her wind tower
    [-7.6, -1.5], // June on the west boardwalk
    [8.3, -3.5],  // Silas by the wagon
    [5.4, -2.6],  // Ana, quest giver, gold marker
    [-5.8, -9],   // Tom in the street
    [-7.9, -3],   // Pearl on the boardwalk
    [7, -9.5],    // Ezra
    [6, -10.4]    // May, young runner
  ];
  var OFFSETS = [[-6, 4], [6, -5], [-5, -9], [5, 6],
    [-7, -2], [7, 2], [0, -13], [3, 11]];
  var RESIDENTS = NAMES.map(function (n, i) {
    var town = Math.floor(i / 8);
    if (town === 0) {
      return { name: n[0], role: n[1], town: town,
        x: FLATS_SPOTS[i][0], z: FLATS_SPOTS[i][1] };
    }
    var o = OFFSETS[i % 8];
    return { name: n[0], role: n[1], town: town,
      x: TOWNS[town].x + o[0], z: TOWNS[town].z + o[1] };
  });

  // Two residents are visiting the Ribbon Flats market when the game
  // opens, so the cover street shows nine named residents, not seven.
  RESIDENTS[8].x = -6.5; RESIDENTS[8].z = -17;  // Rosa Delgado, assayer
  RESIDENTS[15].x = 8; RESIDENTS[15].z = -18;   // Sam Okafor, surveyor

  // The Siltwater: down from the north-west mesas, bending west of
  // Ribbon Flats, then east across the south past Ribbon Bridge to
  // Siltwater Ford and its waterwheel. One ribbon, fully canoeable.
  var RIVER = [
    [-190, -160], [-152, -130], [-118, -104], [-96, -62], [-84, -38],
    [-60, -30], [-42, -12], [-36, 12], [-26, 32], [-14, 42], [14, 48],
    [44, 54], [84, 66], [118, 76], [155, 82], [190, 78]
  ];
  function distToSegment(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az;
    var t = dx * dx + dz * dz === 0 ? 0 :
      Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
    var cx = ax + dx * t, cz = az + dz * t;
    return { d: Math.hypot(px - cx, pz - cz), x: cx, z: cz, t: t };
  }
  function riverPointAt(x, z) {
    var best = null;
    for (var i = 0; i < RIVER.length - 1; i++) {
      var r = distToSegment(x, z, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]);
      if (!best || r.d < best.d) best = r;
    }
    return best;
  }

  // Ground height matching the concept scene: flat packed dirt on the
  // street and in town centres, gentle noise bumps out in the desert,
  // a carved river channel along the Siltwater, mesa rim at the edge.
  function noise(x, z) {
    return Math.sin(x * 0.31 + z * 0.17) * 0.5 +
           Math.sin(x * 0.07 - z * 0.11) * 0.8 +
           Math.cos(z * 0.23 + x * 0.05) * 0.4;
  }
  function terrainHeightAt(x, z) {
    var r = Math.hypot(x, z);
    var rim = Math.max(0, (r - 215) / 90);
    var mesa = rim * rim * 24 * (0.75 + 0.25 * Math.sin(Math.atan2(z, x) * 5 + 1.3));
    var flat = 1;
    for (var i = 0; i < TOWNS.length; i++) {
      var d = Math.hypot(x - TOWNS[i].x, z - TOWNS[i].z);
      flat = Math.min(flat, Math.max(0.05, Math.min(1, (d - 24) / 40)));
    }
    // The main street corridor stays packed flat.
    if (Math.abs(x) < 17 && z < 16 && z > -48) flat = Math.min(flat, 0.05);
    var river = riverPointAt(x, z);
    var channel = -1.7 * Math.max(0, 1 - river.d / 13); // shallow fordable-looking bend, water readable from town
    return mesa + noise(x, z) * flat + channel - 0.02;
  }
  var WATER_Y = -1.55;

  function residentByName(name) {
    for (var i = 0; i < RESIDENTS.length; i++) if (RESIDENTS[i].name === name) return RESIDENTS[i];
    return null;
  }
  function nearestTown(x, z) {
    var best = 0, bd = 1e9;
    TOWNS.forEach(function (t, i) {
      var d = Math.hypot(x - t.x, z - t.z);
      if (d < bd) { bd = d; best = i; }
    });
    return { index: best, distance: bd };
  }

  var api = { METRES_PER_UNIT: METRES_PER_UNIT, TOWNS: TOWNS, LANDMARKS: LANDMARKS,
    RESIDENTS: RESIDENTS, RIVER: RIVER, WATER_Y: WATER_Y,
    terrainHeightAt: terrainHeightAt, riverPointAt: riverPointAt,
    residentByName: residentByName, nearestTown: nearestTown };
  root.RibbonWorld = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

# Ribbon Frontier — Every Trail You Ride Becomes a Railway

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/xkreyss-arch/ribbon-frontier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/xkreyss-arch/ribbon-frontier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world western, built directly on the concept scene in
`concept-original/` (run unchanged first; see `preview/` for the concept
render and the side-by-side comparison). The game keeps the concept's
false-front main street, elevated trestle railway, canyon mesas,
golden-hour lighting and cover framing, and extends them into a playable
world. All names, characters, towns and art are original and generated
in code. No commercial game's names, characters, art, music or levels
are used.

You are the ribbon rider of a sunset valley, returning mid-game to a
valley you have already stitched: three of five towns are linked by
3.1 km of rail, six of twenty-four quests are done, and Medicine for
the Clock is under way. Gallop your horse out of Ribbon Flats and the
dirt trail under its hooves converts, segment by segment, into
sleepers and steel rails — hoofprints in the foreground, the glowing
join exactly under the horse, finished railway rising onto the trestle
behind, where a locomotive works the elevated line with steam up. An
east branch forks past the signpost to Juniper Wells; dirt roads fork
west to Copper Hollow and south-east to the river ford. Board your own
train and run that track back at three times horse speed, or ride the
trestle line out of town — the train only goes where rails already
run. Walk the boardwalks, talk to forty residents, paddle a canoe
down the river to the waterwheel, and stitch all five towns together
with track of your own making.

## The world (all numbers are real data, asserted by the tests)

- **5 towns** — Ribbon Flats (the concept street), Copper Hollow,
  Siltwater Ford, Juniper Wells and Two Ribbons Camp, each with signed
  false-front buildings, boardwalks, barrels and lanterns; forty named
  residents in total (eight registered per town; two are visiting the
  Ribbon Flats market when the game opens).
- **24 quests** — 8 deliveries, 6 timed races, 5 connect-two-places
  track-stitching runs and 5 find-the-resident searches, with a quest
  log (M), talk/accept/complete flow and silver + rail-spike rewards.
  First quest: *Medicine for the Clock* — talk to Ana Beltran, ride to
  Old Marta at the wind tower, 40 silver and 1 rail spike.
- **8 landmarks** — Old Marta's Wind Clock Tower (turning rotor,
  glowing clock), Ribbon Arch, Copper Crown Headframe, Siltwater
  Waterwheel (turning), Juniper Bell Chapel, Twin Mesas Gate, Sunspike
  Obelisk and Ribbon Bridge.
- **4 ways to travel, all playable** — horse (gallop lays the trail),
  walk, train (your converted track or the trestle line, 3x horse speed) and canoe
  (river-constrained paddling). Every mode on the HUD works.
- **40 residents** with faces, varied skin/hair/hats/coats/dresses and
  distinct actions (wave, carry, sweep, point, stroll); quest givers
  and targets carry a gold marker.
- **Save** — position, mode, quests, counters and your whole track
  autosave to localStorage and reload on return. N starts a new game.
- **HUD numbers are live and small** — one quest line, one counters
  line (towns linked by real rail geometry, rail-network kilometres,
  quests done), a small minimap with thick routes, and travel pills;
  together under 20% of the frame. Every number comes from the same
  systems the Node tests assert; nothing is a placeholder, and the
  opening state is a real save-shaped mid-game state (six quests
  completed through the accept/complete flow, silver really earned).

## Play

Open `game/index.html` in desktop Chrome — no build step, no network.
Three.js 0.170 is bundled locally into `game/bundle.min.js`
(source in `game/src/`, rebuild with `node tools/build.mjs`).

- **W/S** ride, walk, paddle or drive · **A/D** turn · **Shift** gallop
- **E** mount or dismount the horse
- **R** board or leave the train (where your track or the trestle runs)
- **B** take or beach the canoe (at the river)
- **F** talk to a quest giver · **M** world map + quest log
- **Drag** look · **wheel** zoom · **N** new game

## Screenshots and the declared autopilot

`screenshots/` are real gameplay frames from the running game. A
declared screenshot autopilot (`?demo=cover|town|train|map` (plus `canoe` for testing))
seeds live state through the real systems — the courier galloping south
out of Ribbon Flats laying track, talking to quest giver Ana Beltran on
foot with her dialogue open, the train crossing the elevated trestle,
the full world map — and holds the camera. The four shipped screenshots
are cover, town quest dialogue, train on the trestle with the wind
tower behind, and the full world map with quest log. It does not fake
HUD numbers, paste art, or draw anything the game cannot draw. The
cover camera sits in front of the horse, ~35 degrees to its side, low
at rider-chest height, looking back along the travelled path: plain
dirt trail in the foreground, sleepers and rails glowing and snapping
into place under the hooves, finished railway behind rising onto the
trestle — one continuous line, the horse standing on it, hero ~40% of
frame height, long red scarf streaming back over the rails, residents
waving and pointing on both sides, wind tower ~45% on one side clear
of the headline. Fifteen gallop moments were tried for the cover; the
best three are in `preview/cover-a/b/c-768.jpg`.

## Rendering

Perspective depth (foreground street, middle town, hazed canyon), low
warm sun with long soft shadows, baked contact-shadow AO, UnrealBloom,
ACES tone mapping, MSAA render target, 2x supersampling
(a 2560x1440 drawing buffer at a 1280x720 viewport, downscaled by the
compositor; the shipped screenshots are captured that way. In
interactive play only, sustained slow frames step the factor down
2x -> 1.5x -> 1.25x -> 1x so weak GPUs stay playable; screenshot/demo
frames always hold 2x), PBR wood/metal/leather/cloth,
bevelled models, instanced grass/rocks/sleepers and static geometry
merged by material for smooth play. Dust is many small soft points,
never large blobs.

## Tests

`node tests/run-tests.mjs` — world counts, quest split and completion
flow, train = 3x horse, trail-to-rail conversion (including around a
loop), counters, save round-trip, terrain and concept-street geography.

`node tools/verify.mjs` — real key events in headless Chromium
(SwiftShader software rendering; its FPS is not a real GPU number).

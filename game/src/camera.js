const cameraRendererSceneCoverChaseAndBloomPost = 'camera';
// camera.js — renderer, scene, cover camera in front of the galloping horse, chase framing values and bloom/ACES post-processing.
// ribbon-chunk 02 camera
// ---------- renderer / scene / camera (concept values) ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
let SUPER = params.get('quality') === 'low' ? 1 : 2; // 2x supersampling: 2560x1440 buffer at 1280x720, downscaled by the compositor
renderer.setPixelRatio(SUPER);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0; // bright midday
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);

const sc = new THREE.Scene();
sc.fog = new THREE.FogExp2(0x8fc0dc, 0.0011); // pale midday haze, mesas stay readable
const sunDir = new V(0.42, 1.05, 0.5).normalize(); // high midday sun, south-east
const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1500);
// Horse travel heading: galloping SOUTH out of Ribbon Flats along its
// own laid track. The horse is NEVER rotated for the camera; the cover
// camera sits IN FRONT of the horse, ~35 degrees to its side, low at
// rider-chest height, looking back along the path it has travelled:
// plain dirt trail in the foreground, the glowing dirt->rail join under
// the hooves, finished railway behind rising onto the trestle, town
// residents reacting on both sides, wind tower beyond.
const START_X = 0.3, START_Z = 7;
const START_HEADING = Math.atan2(0.3 - 0, 7 - 2); // last track segment, due south
const COVER_D = Number(params.get('coverD') || 9.76); // 12.2/1.25: hero 25% bigger than the earlier cover
const COVER_A = Number(params.get('coverA') || -35) * Math.PI / 180; // 35deg to the west side, in front: hero right, tower left clear of headline
const COVER_LOOK_BACK = Number(params.get('coverLook') || 6); // look back along travelled path
const COVER_LOOK_SIDE = Number(params.get('coverSide') || -3.2);
const COVER_CAM_Y = Number(params.get('coverCamY') || 2.5);
const COVER_LOOK_Y = Number(params.get('coverLookY') || 2.9); // tilted up: empty foreground ground < 1/4 of frame, tower complete
function coverCamera(hx, hz, heading) {
  const a = heading + COVER_A;
  cam.position.set(hx + Math.sin(a) * COVER_D, COVER_CAM_Y, hz + Math.cos(a) * COVER_D);
  cam.lookAt(hx - Math.sin(heading) * COVER_LOOK_BACK + Math.cos(heading) * COVER_LOOK_SIDE,
    COVER_LOOK_Y, hz - Math.cos(heading) * COVER_LOOK_BACK - Math.sin(heading) * COVER_LOOK_SIDE);
}
coverCamera(START_X, START_Z, START_HEADING);
// Cover-rebuild rig (?demo=cover2, declared screenshot autopilot):
// low, in front of the gallop and 33 degrees to its side, so the
// horse reads three-quarter front at ~45% of frame height while the
// track curves back past town and up the trestle, the giant wind
// tower stands clear left of centre, and the Siltwater bend with its
// canoe and Copper Hollow close the frame on the left horizon.
const C2_D = Number(params.get('c2d') || 9.6);
const C2_A = Number(params.get('c2a') || 48) * Math.PI / 180; // camera south-east, looking north-west: river left, town right
const C2_Y = Number(params.get('c2y') || 1.15); // low
const C2_LOOK = Number(params.get('c2look') || 6);
const C2_LOOK_Y = Number(params.get('c2lookY') || 3.6); // tilted up: empty foreground ground < 15%
const C2_SIDE = Number(params.get('c2side') || -1.2);
// Bold midday cover rig (?demo=cover3, declared screenshot autopilot):
// camera in front of and beside the gallop, looking back along the
// one straight track the horse has laid toward the wind tower, so the
// tower stands ahead at frame centre as the destination, town and
// river behind the hero, mesas on the horizon. Params tune the shot.
const C3_D = Number(params.get('c3d') || 5);
const C3_SIDE = Number(params.get('c3side') || -7.5);
const C3_Y = Number(params.get('c3y') || 3.6);
const C3_LX = Number(params.get('c3lx') || -6.5);
const C3_LZ = Number(params.get('c3lz') || -18);
const C3_LY = Number(params.get('c3ly') || 3.3); // pitched down so the gallop's lowest hoof keeps >=4% of frame height clear beneath it; headline sits left of the tower (style.css) so roof + flag stay clear of text
function cover3Camera(hx, hz, heading) {
  const fx = Math.sin(heading), fz = Math.cos(heading);
  cam.position.set(hx + fx * C3_D + fz * C3_SIDE,
    W.terrainHeightAt(hx, hz) + C3_Y, hz + fz * C3_D - fx * C3_SIDE);
  cam.lookAt(C3_LX, C3_LY, C3_LZ);
}
function cover2Camera(hx, hz, heading) {
  const a = heading + C2_A;
  cam.position.set(hx + Math.sin(a) * C2_D,
    W.terrainHeightAt(hx, hz) + C2_Y, hz + Math.cos(a) * C2_D);
  cam.lookAt(hx - Math.sin(heading) * C2_LOOK + Math.cos(heading) * C2_SIDE,
    C2_LOOK_Y, hz - Math.cos(heading) * C2_LOOK - Math.sin(heading) * C2_SIDE);
}

// ribbon-chunk 16 camera
// ---------- post: bloom + ACES output, MSAA target (concept) ----------
const composer = new EffectComposer(renderer,
  new THREE.WebGLRenderTarget(innerWidth * SUPER, innerHeight * SUPER,
    { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1);
composer.setSize(innerWidth * SUPER, innerHeight * SUPER);
composer.addPass(new RenderPass(sc, cam));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.5, 0.95);
if (params.get('quality') === 'low') bloomPass.enabled = false;
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
addEventListener('resize', () => {
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth * SUPER, innerHeight * SUPER);
});


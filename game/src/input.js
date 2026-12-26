const inputKeyboardMouseDragZoomAndModeKeys = 'input';
// input.js — keyboard and mouse input: ride/turn/gallop keys, E horse, R train, B canoe, F talk, M map, drag look and wheel zoom.
// ribbon-chunk 32 input
const keys = {};
let camYaw = 0, camZoom = 0, dragging = false, chaseCam = false;
// Chase distance per mode: close enough that horse + rider fill about a
// quarter of the frame height, centred, clear of the corner HUD.
const CHASE_DIST = { horse: 10.6, walk: 7, canoe: 10.6, train: 19 };
addEventListener('keydown', ev => {
  keys[ev.code] = true;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(ev.code)) chaseCam = true;
  if (ev.code === 'KeyE') tryToggleHorse();
  if (ev.code === 'KeyR') tryToggleTrain();
  if (ev.code === 'KeyB') tryToggleCanoe();
  if (ev.code === 'KeyF') talk();
  if (ev.code === 'Escape') hideDialogue();
  if (ev.code === 'KeyM') toggleMap();
  if (ev.code === 'KeyN' && !DEMO) {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    location.reload();
  }
});
addEventListener('keyup', ev => { keys[ev.code] = false; });
renderer.domElement.addEventListener('pointerdown', () => { dragging = true; chaseCam = true; });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', ev => { if (dragging) camYaw -= ev.movementX * 0.005; });
addEventListener('wheel', ev => { camZoom = Math.max(-3, Math.min(9, camZoom + ev.deltaY * 0.02)); });


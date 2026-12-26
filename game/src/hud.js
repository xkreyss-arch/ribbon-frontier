const hudLiveCountersQuestCardTravelModesAndToasts = 'hud';
// hud.js — the heads-up display: live towns/quests/landmarks/track counters, current quest card, travel-mode icons and toasts.
// ribbon-chunk 21 hud
// ---------- HUD (all numbers live from systems) ----------
const $ = id => document.getElementById(id);
let toastTimer = 0;
function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.opacity = 0, 3200);
}
// ribbon-chunk 23 hud
let hudCache = '';
function updateHUD() {
  const c = S.counterSummary(state.counters, state.quests, state.track);
  const focus = questFocus();
  const key = [c.towns, c.quests, c.landmarks, c.trackKm.toFixed(2), c.silver,
    focus ? focus.quest.id + focus.kind : '', state.mode].join('|');
  if (key === hudCache) return;
  hudCache = key;
  $('counters').innerHTML =
    `Towns <b>${c.towns}/${c.townsTotal}</b><br>Quests <b>${c.quests}/${c.questsTotal}</b><br>` +
    `Landmarks <b>${c.landmarks}/${c.landmarksTotal}</b><br>Track laid <b>${c.trackKm.toFixed(1)} km</b>`;
  if (focus) {
    const q = focus.quest;
    $('quest-title').textContent = q.title;
    $('quest-objective').textContent = focus.kind === 'giver'
      ? `Talk to ${q.giver}` : q.blurb;
    $('quest-reward').textContent =
      `Reward: ${q.rewardSilver} silver · ${q.rewardSpikes} rail spike${q.rewardSpikes > 1 ? 's' : ''}`;
  } else {
    $('quest-title').textContent = 'The Valley Is Stitched';
    $('quest-objective').textContent = `All ${S.QUESTS.length} quests complete. Ride free.`;
    $('quest-reward').textContent = `${c.silver} silver · ${c.spikes} rail spikes`;
  }
  for (const m of ['horse', 'walk', 'train', 'canoe'])
    $('travel-' + m).classList.toggle('active', state.mode === m);
  $('mode-label').textContent = state.mode.toUpperCase() +
    (state.mode === 'horse' && state.speed > 1 ? ` · ${Math.round(state.speed * 3.6)} km/h` : '');
  const f = questFocus();
  if (f) marker.position.set(f.x, W.terrainHeightAt(f.x, f.z) + 2.75, f.z);
  marker.visible = !!f;
}

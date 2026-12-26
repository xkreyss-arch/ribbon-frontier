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
const HUD_ICONS = {
  town: '<svg class="hud-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20v-9l8-6 8 6v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  horseshoe: '<svg class="hud-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 20v-8.5a5.5 5.5 0 0 1 11 0V20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="6.5" cy="15" r="1.1" fill="currentColor"/><circle cx="17.5" cy="15" r="1.1" fill="currentColor"/><circle cx="12" cy="6.2" r="1.1" fill="currentColor"/></svg>',
  landmark: '<svg class="hud-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6 4.5h11l-2.8 3.5L17 11.5H6" fill="currentColor"/></svg>',
  spike: '<svg class="hud-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3h7l-1.4 4.2v11.3L12 21l-2.1-2.5V7.2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.5 7.2h7" stroke="currentColor" stroke-width="1.9"/></svg>',
  coin: '<svg class="hud-icon coin-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#d9dee2" stroke="#8a5a24" stroke-width="1.6"/><circle cx="12" cy="12" r="5.2" fill="none" stroke="#8a5a24" stroke-width="1.2"/><path d="M12 8.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#8a5a24"/></svg>',
};
function counterRow(icon, label, value, total) {
  const pct = total ? Math.max(0, Math.min(100, Math.round(value / total * 100))) : 0;
  const bar = total ? `<span class="counter-bar"><i style="width:${pct}%"></i></span>` : '';
  return `<div class="counter-row"><span class="counter-label">${icon}${label}</span><b>${value}${total ? '/' + total : ''}</b>${bar}</div>`;
}
let hudCache = '';
function updateHUD() {
  const c = S.counterSummary(state.counters, state.quests, state.track);
  const focus = questFocus();
  const key = [c.towns, c.quests, c.landmarks, c.trackKm.toFixed(2), c.silver,
    focus ? focus.quest.id + focus.kind : '', state.mode].join('|');
  if (key === hudCache) return;
  hudCache = key;
  $('counters').innerHTML =
    counterRow(HUD_ICONS.town, 'Towns', c.towns, c.townsTotal) +
    counterRow(HUD_ICONS.horseshoe, 'Quests', c.quests, c.questsTotal) +
    counterRow(HUD_ICONS.landmark, 'Landmarks', c.landmarks, c.landmarksTotal) +
    counterRow(HUD_ICONS.spike, 'Track laid', c.trackKm.toFixed(1) + ' km', 0);
  if (focus) {
    const q = focus.quest;
    $('quest-title').textContent = q.title;
    $('quest-objective').textContent = focus.kind === 'giver'
      ? `Talk to ${q.giver}` : q.blurb;
    $('quest-reward').innerHTML =
      `Reward: ${HUD_ICONS.coin}${q.rewardSilver} silver<br>${HUD_ICONS.spike}${q.rewardSpikes} rail spike${q.rewardSpikes > 1 ? 's' : ''}`;
  } else {
    $('quest-title').textContent = 'The Valley Is Stitched';
    $('quest-objective').textContent = `All ${S.QUESTS.length} quests complete. Ride free.`;
    $('quest-reward').innerHTML =
      `${HUD_ICONS.coin}${c.silver} silver · ${HUD_ICONS.spike}${c.spikes} rail spikes`;
  }
  for (const m of ['horse', 'walk', 'train', 'canoe'])
    $('travel-' + m).classList.toggle('active', state.mode === m);
  $('mode-label').textContent = state.mode.toUpperCase() +
    (state.mode === 'horse' && state.speed > 1 ? ` · ${Math.round(state.speed * 3.6)} km/h` : '');
  const f = questFocus();
  if (f) marker.position.set(f.x, W.terrainHeightAt(f.x, f.z) + 2.75, f.z);
  marker.visible = !!f;
}

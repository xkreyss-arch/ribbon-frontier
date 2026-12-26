const questsTwentyFourQuestGiversDialogueAndGoldMarker = 'quests';
// quests.js — the 24 quests in play: next quest, gold marker focus, giver dialogue, accept and complete by talking.
// ribbon-chunk 22 quests
function nextQuest() {
  return S.QUESTS.find(q => state.quests.status[q.id] !== 'done' &&
    state.quests.activeId !== q.id) || null;
}
function questFocus() { // where the gold marker sits
  const active = state.quests.activeId ? S.questById(state.quests.activeId) : null;
  if (active) return { x: active.to.x, z: active.to.z, quest: active, kind: 'target' };
  const next = nextQuest();
  if (next) return { x: next.from.x, z: next.from.z, quest: next, kind: 'giver' };
  return null;
}
// ribbon-chunk 31 quests
let dialogueQuest = null;
function showDialogue(q, accepted) {
  dialogueQuest = q;
  const giver = W.residentByName(q.giver);
  $('dialogue-name').textContent = `${q.giver} — ${giver ? giver.role : ''}`;
  $('dialogue-line').textContent = accepted
    ? `“${q.blurb}”  ✓ Quest accepted: ${q.title}`
    : `“${q.blurb}”`;
  $('dialogue-meta').textContent =
    `${q.title} · Reward: ${q.rewardSilver} silver · ${q.rewardSpikes} rail spike${q.rewardSpikes > 1 ? 's' : ''}` +
    (accepted ? ' · F close' : ' · F accept quest · Esc walk away');
  $('dialogue').style.display = 'block';
}
function hideDialogue() { dialogueQuest = null; $('dialogue').style.display = 'none'; }
function talk() {
  if (dialogueQuest) { // second F: accept (or close if already accepted)
    const q = dialogueQuest;
    if (state.quests.activeId === q.id) { hideDialogue(); return; }
    if (S.acceptQuest(state.quests, q.id, state.time)) {
      showDialogue(q, true);
      hudCache = ''; updateHUD(); saveGame();
    }
    return;
  }
  if (state.quests.activeId) {
    // Talking to the active quest's giver reopens its dialogue.
    const q = S.questById(state.quests.activeId);
    if (Math.hypot(state.x - q.from.x, state.z - q.from.z) < 7) showDialogue(q, true);
    return;
  }
  const q = nextQuest(); if (!q) return;
  if (Math.hypot(state.x - q.from.x, state.z - q.from.z) < 7) showDialogue(q, false);
}

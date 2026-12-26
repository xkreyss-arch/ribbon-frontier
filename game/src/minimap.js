const minimapValleyMapTownsLandmarksQuestsAndYourRailway = 'minimap';
// minimap.js — the valley minimap and full world map: 5 towns, 8 landmarks, quest targets, river, trestle and your own railway line.
// ribbon-chunk 24 minimap
function drawMap(ctx, w, h, big) {
  const X = x => (x + 150) / 300 * w, Y = z => (z + 135) / 250 * h;
  ctx.fillStyle = '#3a2412'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(214,164,92,.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(w * i / 6, 0);
    ctx.lineTo(w * i / 6, h); ctx.stroke(); ctx.beginPath();
    ctx.moveTo(0, h * i / 6); ctx.lineTo(w, h * i / 6); ctx.stroke(); }
  ctx.strokeStyle = '#4f8a93'; ctx.lineWidth = big ? 8 : 6; ctx.beginPath();
  W.RIVER.forEach(([x, z], i) => i ? ctx.lineTo(X(x), Y(z)) : ctx.moveTo(X(x), Y(z)));
  ctx.stroke();
  // The elevated trestle line, pale dashed.
  ctx.strokeStyle = 'rgba(232,211,168,.5)'; ctx.lineWidth = big ? 3 : 2;
  ctx.setLineDash([6, 5]); ctx.beginPath();
  [[-1,-3],[-0.4,-8],[2.2,-14],[4.6,-22],[4.4,-33],[0,-46],[-12,-60],[-28,-74],[-60,-90]]
    .forEach(([x, z], i) => i ? ctx.lineTo(X(x), Y(z)) : ctx.moveTo(X(x), Y(z)));
  ctx.stroke(); ctx.setLineDash([]);
  // Your laid railway: thick and glowing, with a bright core.
  if (state.track.points.length > 1) {
    const conv = state.track.points.slice(0, state.track.converted + 1);
    ctx.save();
    ctx.strokeStyle = '#ffb63a'; ctx.lineWidth = big ? 7 : 6;
    ctx.shadowColor = '#ffa21a'; ctx.shadowBlur = big ? 12 : 9;
    ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath();
    conv.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.z)) : ctx.moveTo(X(p.x), Y(p.z)));
    ctx.stroke(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2;
    ctx.beginPath();
    conv.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.z)) : ctx.moveTo(X(p.x), Y(p.z)));
    ctx.stroke(); ctx.restore();
  }
  const f = questFocus();
  if (f) { // dashed quest route from the player to the objective
    ctx.save();
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = big ? 4 : 3.5;
    ctx.setLineDash([8, 6]); ctx.beginPath();
    ctx.moveTo(X(state.x), Y(state.z)); ctx.lineTo(X(f.x), Y(f.z)); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }
  ctx.fillStyle = '#ffc93c';
  W.LANDMARKS.forEach(l => { ctx.beginPath(); const x = X(l.x), y = Y(l.z);
    ctx.moveTo(x, y - 7); ctx.lineTo(x + 6, y + 6); ctx.lineTo(x - 6, y + 6);
    ctx.closePath(); ctx.fill();
    if (big) { ctx.fillStyle = '#ffd9a0'; ctx.font = '11px Georgia';
      ctx.fillText(l.name, Math.min(x + 9, w - 150), y + 4); ctx.fillStyle = '#ffc93c'; } });
  W.TOWNS.forEach(t => { const x = X(t.x), y = Y(t.z);
    ctx.fillStyle = '#e8d3a8'; ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.strokeStyle = '#3a2314'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 6, y - 6, 12, 12);
    ctx.fillStyle = '#fff3d6'; ctx.font = `bold ${big ? 14 : 11.5}px Georgia`;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
    const label = big ? t.name : t.name.replace(' Camp', '');
    if (x > w - (big ? 170 : 118)) { ctx.textAlign = 'right'; ctx.fillText(label, x - 10, y + 4); ctx.textAlign = 'left'; }
    else ctx.fillText(label, x + 10, y + 4);
    ctx.shadowBlur = 0; });
  if (f) { ctx.fillStyle = '#ffc93c'; ctx.font = `bold ${big ? 28 : 22}px Georgia`;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    ctx.fillText('!', X(f.x) - 3, Y(f.z) - 12); ctx.shadowBlur = 0; }
  // Player arrow, pointing along the real heading.
  const px = X(state.x), py = Y(state.z), a = Math.atan2(Math.sin(state.heading), -Math.cos(state.heading));
  ctx.save(); ctx.translate(px, py); ctx.rotate(a);
  ctx.fillStyle = '#e0372a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, big ? -13 : -11); ctx.lineTo(big ? 8 : 7, big ? 9 : 8);
  ctx.lineTo(0, big ? 4 : 3); ctx.lineTo(big ? -8 : -7, big ? 9 : 8);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
const minimapCtx = $('minimap').getContext('2d');
let mapOpen = false;
function toggleMap(force) {
  mapOpen = force !== undefined ? force : !mapOpen;
  $('world-map').style.display = mapOpen ? 'block' : 'none';
  document.body.classList.toggle('map-open', mapOpen);
  if (!mapOpen) return;
  drawMap($("world-map-canvas").getContext("2d"), 720, 520, true);
  $('quest-log').innerHTML = '<h3>Quest Log — ' + state.quests.completed + '/' + S.QUESTS.length + '</h3>' +
    S.QUESTS.map(q => {
      const st = state.quests.status[q.id];
      const cls = st === 'done' ? 'done' : state.quests.activeId === q.id ? 'active' : 'open';
      const mark = st === 'done' ? '✓' : state.quests.activeId === q.id ? '►' : '·';
      return `<div class="${cls}">${mark} ${q.title} — ${q.rewardSilver} silver</div>`;
    }).join('');
}


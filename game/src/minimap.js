const minimapValleyMapTownsLandmarksQuestsAndYourRailway = 'minimap';
// minimap.js — the valley minimap and full world map: a parchment survey
// sheet of the same valley — mesa terrain, the Siltwater, wagon roads
// between the 5 towns, the trestle and your own thick railway, house
// and star icons for towns and landmarks, quest target and a compass.
// ribbon-chunk 24 minimap
function drawMap(ctx, w, h, big) {
  const X = x => (x + 150) / 300 * w, Y = z => (z + 135) / 250 * h;
  const u = big ? 1.7 : 1; // furniture scale on the full world map
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  // --- parchment sheet: warm paper, aged blotches, deterministic grain
  ctx.fillStyle = '#e7d09f'; ctx.fillRect(0, 0, w, h);
  let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 26; i++) { // sun-bleached / tea-stained patches
    ctx.fillStyle = i % 2 ? 'rgba(196,148,82,.16)' : 'rgba(248,232,190,.35)';
    ctx.beginPath();
    ctx.ellipse(rnd() * w, rnd() * h, (18 + rnd() * 46) * u, (10 + rnd() * 26) * u,
      rnd() * 3.2, 0, 6.3);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(122,84,40,.35)';
  for (let i = 0; i < 260; i++) ctx.fillRect(rnd() * w, rnd() * h, 1.3, 1.3);
  // --- terrain: mesa rim shading hugging the sheet edges, contour
  // wiggles in the high country, scrub dots along the river banks
  ctx.strokeStyle = 'rgba(154,102,52,.55)'; ctx.lineWidth = 1.4 * u;
  for (let ring = 0; ring < 3; ring++) {
    const m = (5 + ring * 7) * u;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { // top + bottom rim contours
      const x = m + (w - 2 * m) * i / 40;
      const wig = Math.sin(i * 1.7 + ring * 2.1) * 2.4 * u;
      i ? ctx.lineTo(x, m + wig) : ctx.moveTo(x, m + wig);
    }
    ctx.stroke(); ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const x = m + (w - 2 * m) * i / 40;
      const wig = Math.sin(i * 1.5 + ring * 1.3) * 2.4 * u;
      i ? ctx.lineTo(x, h - m + wig) : ctx.moveTo(x, h - m + wig);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(140,88,44,.5)'; // mesa blocks on the rim
  const mesas = [[.06,.1],[.2,.05],[.45,.04],[.72,.05],[.93,.12],[.96,.45],
    [.94,.82],[.7,.95],[.42,.96],[.15,.94],[.04,.7],[.03,.38]];
  mesas.forEach(([fx, fy], i) => {
    const x = fx * w, y = fy * h, s = (9 + (i % 3) * 3) * u;
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * .55); ctx.lineTo(x - s * .55, y - s * .5);
    ctx.lineTo(x + s * .55, y - s * .5); ctx.lineTo(x + s, y + s * .55);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(96,58,26,.65)'; ctx.lineWidth = 1.1 * u; ctx.stroke();
  });
  // --- wagon roads between towns: pale casing, dashed umber centre
  const roads = [
    [[0,-14],[-38,-32],[-72,-58]],           // Flats -> Copper Hollow
    [[0,-14],[44,-58],[88,-88]],             // Flats -> Juniper Wells
    [[0,-14],[22,26],[44,54],[92,52]],       // Flats -> bridge -> Siltwater Ford
    [[0,-14],[-48,24],[-92,56]],             // Flats -> Two Ribbons
    [[-72,-58],[-90,-2],[-92,56]],           // Copper Hollow -> Two Ribbons
  ];
  const trace = pts => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => {
      if (!i) ctx.moveTo(X(x), Y(z));
      else if (i < pts.length - 1) {
        const [nx, nz] = pts[i + 1];
        ctx.quadraticCurveTo(X(x), Y(z), X((x + nx) / 2), Y((z + nz) / 2));
      } else ctx.lineTo(X(x), Y(z));
    });
  };
  roads.forEach(r => {
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(250,238,205,.85)'; ctx.lineWidth = 4.6 * u;
    trace(r); ctx.stroke();
    ctx.setLineDash([6 * u, 4.5 * u]);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.4 * u;
    trace(r); ctx.stroke();
  });
  ctx.setLineDash([]);
  // --- the Siltwater: wide teal ribbon, pale current core, scrub banks
  ctx.strokeStyle = 'rgba(84,122,66,.55)'; ctx.lineWidth = 10 * u;
  trace(W.RIVER); ctx.stroke();
  ctx.strokeStyle = '#3f7f8c'; ctx.lineWidth = 6.4 * u;
  trace(W.RIVER); ctx.stroke();
  ctx.strokeStyle = '#8fc3c9'; ctx.lineWidth = 2.2 * u;
  trace(W.RIVER); ctx.stroke();
  // Ribbon Bridge: two ink ticks carrying the road over the water
  ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 2 * u;
  [[40, 48, 48, 60], [48, 48, 40, 60]].forEach(([ax, az, bx, bz]) => {
    ctx.beginPath(); ctx.moveTo(X(ax), Y(az)); ctx.lineTo(X(bx), Y(bz)); ctx.stroke();
  });
  // --- trestle railway: classic map symbol, dark line, cream ties
  const trestle = [[-1,-3],[-0.4,-8],[2.2,-14],[4.6,-22],[4.4,-33],[0,-46],
    [-12,-60],[-28,-74],[-60,-90]];
  ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 4.6 * u;
  trace(trestle); ctx.stroke();
  ctx.setLineDash([4.5 * u, 5.5 * u]);
  ctx.strokeStyle = '#f3e2b8'; ctx.lineWidth = 2.2 * u;
  trace(trestle); ctx.stroke();
  ctx.setLineDash([]);
  // --- your laid railway: the thickest line on the sheet — dark
  // casing, amber bed, sleeper ties across it, cream centre thread
  if (state.track.points.length > 1) {
    const conv = state.track.points.slice(0, state.track.converted + 1);
    const path = () => {
      ctx.beginPath();
      conv.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.z)) : ctx.moveTo(X(p.x), Y(p.z)));
    };
    ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 8.6 * u; path(); ctx.stroke();
    ctx.strokeStyle = '#f59a1d'; ctx.lineWidth = 6 * u; path(); ctx.stroke();
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 2.1 * u;
    let carry = 0;
    for (let i = 1; i < conv.length; i++) {
      const ax = X(conv[i - 1].x), ay = Y(conv[i - 1].z);
      const bx = X(conv[i].x), by = Y(conv[i].z);
      const len = Math.hypot(bx - ax, by - ay);
      if (!len) continue;
      const dx = (bx - ax) / len, dy = (by - ay) / len;
      for (let d = 7 * u - carry; d < len; d += 8 * u) {
        const cx = ax + dx * d, cy = ay + dy * d, t = 4.6 * u;
        ctx.beginPath();
        ctx.moveTo(cx - dy * t, cy + dx * t);
        ctx.lineTo(cx + dy * t, cy - dx * t);
        ctx.stroke();
      }
      carry = (carry + len) % (8 * u);
    }
    ctx.strokeStyle = 'rgba(255,243,214,.9)'; ctx.lineWidth = 1.5 * u;
    path(); ctx.stroke();
  }
  const f = questFocus();
  if (f) { // dashed quest route from the player to the objective
    ctx.strokeStyle = '#c22e1f'; ctx.lineWidth = 3 * u;
    ctx.setLineDash([7 * u, 5 * u]);
    ctx.beginPath();
    ctx.moveTo(X(state.x), Y(state.z)); ctx.lineTo(X(f.x), Y(f.z)); ctx.stroke();
    ctx.setLineDash([]);
  }
  // --- landmark stars, gold with an ink outline
  W.LANDMARKS.forEach(l => {
    const x = X(l.x), y = Y(l.z), r = 7.5 * u;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * .42 : r;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#e8a91c'; ctx.fill();
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 1.3 * u; ctx.stroke();
    if (big) {
      ctx.font = '12px Georgia'; ctx.fillStyle = '#3a2410';
      ctx.strokeStyle = 'rgba(247,231,196,.9)'; ctx.lineWidth = 3;
      const tx = Math.min(x + 10, w - 168);
      ctx.strokeText(l.name, tx, y + 4); ctx.fillText(l.name, tx, y + 4);
    }
  });
  // --- town houses with ink labels on a cream halo (readable small)
  W.TOWNS.forEach(t => {
    const x = X(t.x), y = Y(t.z), s = 7 * u;
    ctx.fillStyle = '#fdf3d8';
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 1.4 * u;
    ctx.beginPath(); // walls
    ctx.rect(x - s * .78, y - s * .25, s * 1.56, s * 1.15);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a83c22';
    ctx.beginPath(); // roof
    ctx.moveTo(x - s * 1.05, y - s * .2); ctx.lineTo(x, y - s * 1.25);
    ctx.lineTo(x + s * 1.05, y - s * .2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a2c14'; // door
    ctx.fillRect(x - s * .22, y + s * .28, s * .44, s * .62);
    ctx.font = `bold ${big ? 15 : 13.5}px Georgia`;
    ctx.fillStyle = '#33200e';
    ctx.strokeStyle = 'rgba(247,231,196,.95)'; ctx.lineWidth = 3.4;
    const label = big ? t.name : t.name.replace(' Camp', '');
    const off = { 'copper-hollow': [11, 17], 'siltwater-ford': [-11, -11],
      'juniper-wells': [-11, 4] }[t.id];
    if (off && off[0] < 0) {
      ctx.textAlign = 'right';
      ctx.strokeText(label, x + off[0] * u, y + off[1] * u);
      ctx.fillText(label, x + off[0] * u, y + off[1] * u);
      ctx.textAlign = 'left';
    } else if (off) {
      ctx.strokeText(label, x + off[0] * u, y + off[1] * u);
      ctx.fillText(label, x + off[0] * u, y + off[1] * u);
    } else if (x > w - (big ? 190 : 128)) {
      ctx.textAlign = 'right';
      ctx.strokeText(label, x - 11 * u, y + 4); ctx.fillText(label, x - 11 * u, y + 4);
      ctx.textAlign = 'left';
    } else {
      ctx.strokeText(label, x + 11 * u, y + 4); ctx.fillText(label, x + 11 * u, y + 4);
    }
  });
  if (f) { // quest target
    ctx.font = `bold ${big ? 30 : 23}px Georgia`;
    ctx.strokeStyle = 'rgba(247,231,196,.95)'; ctx.lineWidth = 4;
    ctx.fillStyle = '#c22e1f';
    ctx.strokeText('!', X(f.x) - 3, Y(f.z) - 12);
    ctx.fillText('!', X(f.x) - 3, Y(f.z) - 12);
  }
  // --- compass rose, north-west corner where the sheet is emptiest
  {
    const cx = 30 * u, cy = 34 * u, r = 15 * u;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3);
    ctx.fillStyle = 'rgba(243,226,184,.92)'; ctx.fill();
    ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 1.6 * u; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * .8, 0, 6.3);
    ctx.strokeStyle = 'rgba(74,44,20,.55)'; ctx.lineWidth = 1 * u; ctx.stroke();
    for (let i = 0; i < 4; i++) { // cardinal spikes, north in red
      const a = i * Math.PI / 2 - Math.PI / 2;
      const tx = cx + Math.cos(a) * r * .92, ty = cy + Math.sin(a) * r * .92;
      const px = Math.cos(a + Math.PI / 2) * r * .2, py = Math.sin(a + Math.PI / 2) * r * .2;
      ctx.beginPath();
      ctx.moveTo(tx, ty); ctx.lineTo(cx + px, cy + py); ctx.lineTo(cx - px, cy - py);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? '#c22e1f' : '#4a2c14'; ctx.fill();
    }
    ctx.font = `bold ${11 * u}px Georgia`;
    ctx.fillStyle = '#33200e'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(247,231,196,.95)'; ctx.lineWidth = 3;
    ctx.strokeText('N', cx, cy - r - 2 * u); ctx.fillText('N', cx, cy - r - 2 * u);
    ctx.textAlign = 'left';
  }
  // --- double-rule survey border
  ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 2.4;
  ctx.strokeRect(1.2, 1.2, w - 2.4, h - 2.4);
  ctx.strokeStyle = 'rgba(74,44,20,.6)'; ctx.lineWidth = 1;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  // Player arrow, pointing along the real heading.
  const px = X(state.x), py = Y(state.z), a = Math.atan2(Math.sin(state.heading), -Math.cos(state.heading));
  ctx.translate(px, py); ctx.rotate(a);
  ctx.fillStyle = '#d92b1c'; ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(0, big ? -14 : -12); ctx.lineTo(big ? 9 : 8, big ? 10 : 9);
  ctx.lineTo(0, big ? 4 : 3); ctx.lineTo(big ? -9 : -8, big ? 10 : 9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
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

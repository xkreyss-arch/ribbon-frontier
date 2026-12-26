const terrainSkyGroundRiverMesasAndDesertDressing = 'terrain';
// terrain.js — sky dome, golden-hour light, ground, river water, canyon mesas, rocks, grass and outside-town desert dressing for the whole valley.
// ribbon-chunk 03 terrain
// ---------- sky dome + image-based light (concept shader) ----------
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false,
  uniforms: { s: { value: new V(-0.85, 0.18, -0.35).normalize() } }, // sun glow west, teal sky over town
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 s;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);
vec3 c=mix(vec3(1.05,.5,.2),vec3(.16,.42,.46),smoothstep(0.,.12,y));c=mix(c,vec3(.015,.09,.27),smoothstep(.1,.45,y));
float m=max(dot(v,s),0.);c+=vec3(1.,.55,.2)*pow(m,8.)*.5+vec3(1.,.8,.5)*pow(m,200.)*1.5;
vec2 uv=v.xz/(v.y+.12);float k=smoothstep(.48,.8,fb(uv*vec2(.7,1.9)+3.));
vec3 cl=mix(vec3(.05,.16,.24),vec3(1.3,.6,.28),smoothstep(.45,.75,fb(uv*vec2(.9,2.4)+9.))+pow(m,4.));
c=mix(c,cl,k*smoothstep(0.02,.12,y)*.55);gl_FragColor=vec4(c,1.);}` });
sc.add(new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), skyMat));
{ const e = new THREE.Scene();
  e.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat));
  sc.environment = new THREE.PMREMGenerator(renderer).fromScene(e).texture;
  sc.environmentIntensity = 0.55; }

// ribbon-chunk 05 terrain
// ---------- ground: concept colours, terrain from world-data ----------
const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) +
         (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; };
const fb = (x, y) => ns(x, y) * 0.55 + ns(x * 2.3, y * 2.3) * 0.3 + ns(x * 6, y * 6) * 0.15;
{
  const g = new THREE.PlaneGeometry(520, 520, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [],
    a = new THREE.Color(0x8a4f2e), b = new THREE.Color(0xbf834e),
    d = new THREE.Color(0x54301e), green = new THREE.Color(0x4d7a52), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = fb(x * 0.12, z * 0.12);
    c.copy(a).lerp(b, n).lerp(d, Math.max(0, fb(x * 0.5 + 9, z * 0.5) - 0.55) * 2);
    if (Math.abs(x) < 7 && z < 16 && z > -48) // packed main street + wheel ruts
      c.lerp(d, Math.exp(-((Math.abs(x) - 1.7) ** 2) * 5) * 0.5 + 0.18);
    const rv = W.riverPointAt(x, z);
    if (rv.d < 16) c.lerp(green, Math.max(0, 1 - rv.d / 16) * 0.45); // riverbank grass
    col.push(c.r, c.g, c.b);
    p.setY(i, W.terrainHeightAt(x, z));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const bump = cv(512, 512, q => { q.fillStyle = '#ddd'; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) { const v = R(120, 255) | 0;
      q.fillStyle = `rgb(${v},${v},${v})`; q.beginPath();
      q.arc(R(0, 512), R(0, 512), R(0.5, 2.6), 0, 7); q.fill(); } });
  bump.repeat.set(90, 90);
  const ground = add(g, M(0xffffff, { vertexColors: true, map: bump, bumpMap: bump,
    bumpScale: 2, roughness: 1 }));
  ground.castShadow = false; ground.userData.noMerge = true;
}
// River water ribbon following the world-data river.
let waterMat;
{
  const pts = W.RIVER.map(([x, z]) => new V(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const N = 160, pos = [], uv = [], ix = [];
  for (let i = 0; i <= N; i++) { const t = i / N, q = curve.getPoint(t), tg = curve.getTangent(t);
    const side = new V(-tg.z, 0, tg.x).normalize().multiplyScalar(6);
    pos.push(q.x - side.x, W.WATER_Y + 1.2, q.z - side.z, q.x + side.x, W.WATER_Y + 1.2, q.z + side.z);
    uv.push(t * 40, 0, t * 40, 1);
    if (i < N) { const a2 = i * 2; ix.push(a2, a2 + 2, a2 + 1, a2 + 1, a2 + 2, a2 + 3); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  waterMat = M(0x1f7a86, { roughness: 0.25, metalness: 0.05,
    emissive: 0x0a3d47, emissiveIntensity: 0.55, side: THREE.DoubleSide });
  waterMat.envMapIntensity = 0.35;
  const water = add(g, waterMat); water.castShadow = false; water.userData.noMerge = true;
}
// Rocks + dry grass, instanced (concept).
{
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0),
    M(0x8a5438, { flatShading: true }), 600), o = new THREE.Object3D();
  for (let i = 0; i < 600; i++) { const x = R(-60, 60), z = R(-90, 40);
    o.position.set(x, W.terrainHeightAt(x, z), z);
    const s = R(0.02, 0.12) * (Math.abs(x) > 7 ? 2 : 1);
    o.scale.set(s, s * 0.6, s); o.rotation.set(R(0, 6), R(0, 6), 0);
    o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = im.receiveShadow = true; im.userData.noMerge = true; WORLD.add(im);
}
{
  const bl = new THREE.ConeGeometry(0.02, 0.42, 3); bl.translate(0, 0.2, 0);
  const im = new THREE.InstancedMesh(bl, M(0xc7a05a), 4500), o = new THREE.Object3D();
  let k = 0;
  while (k < 4500) { const x = R(-70, 70), z = R(-90, 60);
    if (Math.abs(x) < 3.6 && z < 16) continue;
    if (Math.hypot(x, z - 24) < 15) continue; // gallop corridor: no foreground clutter
    if (W.riverPointAt(x, z).d < 7) continue;
    for (let j = 0; j < 12 && k < 4500; j++) {
      const gx = x + R(-0.25, 0.25), gz = z + R(-0.25, 0.25);
      o.position.set(gx, W.terrainHeightAt(gx, gz), gz);
      o.rotation.set(R(-0.5, 0.5), 0, R(-0.5, 0.5));
      o.scale.setScalar(R(0.5, 1.3)); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } }
  im.receiveShadow = true; im.userData.noMerge = true; WORLD.add(im);
}
// Canyon mesas (concept positions + two more framing the valley).
function mesa(x, z, rad, h) {
  const g = new THREE.CylinderGeometry(rad * 0.72, rad * 1.25, h, 48, 26, false),
    p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { let px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const a = Math.atan2(pz, px), u = (py / h + 0.5),
      f = 1 + (fb(a * 5 + x, u * 2) - 0.5) * 0.45 + (ns(a * 22, x) - 0.5) * 0.14 + (ns(u * 14, z) - 0.5) * 0.13;
    p.setXYZ(i, px * f, py, pz * f);
    const s = ns(u * 17, 3); c.setHSL(0.045 + s * 0.03, 0.42, 0.19 + s * 0.17);
    col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = add(g, M(0xe2bd96, { vertexColors: true, flatShading: true }), x, h / 2 - 1, z);
  m.castShadow = false; return m;
}
[[-120, -170, 22, 42], [-70, -200, 16, 38], [95, -160, 26, 48], [48, -190, 14, 40],
 [140, -90, 30, 36], [-150, -60, 28, 34], [12, -240, 30, 38], [-20, -260, 18, 44],
 [70, -110, 9, 26], [-160, 40, 30, 32], [165, 30, 28, 30], [0, 210, 36, 30],
 // Canyon ridge filling the sky gaps behind the street (sky band <=30%).
 [-38, -185, 24, 44], [28, -205, 26, 42], [-95, -140, 20, 38], [62, -150, 18, 40]
].forEach(a => mesa(...a));

// ribbon-chunk 13 terrain
// ---------- lights (concept: low warm sun, long soft shadows) ----------
sc.add(new THREE.HemisphereLight(0x7fb4c8, 0x5a3a26, 1.05)); // teal sky bounce, warm ground
const sun = new THREE.DirectionalLight(0xff9a44, 4.2); // warm orange key light
sun.position.copy(sunDir).multiplyScalar(80).add(new V(0, 0, -12));
sun.target.position.set(0, 0, -12); sc.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(params.get('quality') === 'low' ? 1024 : 2048, params.get('quality') === 'low' ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 44, bottom: -44, far: 220 });
if (DEMO) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
const fill = new THREE.DirectionalLight(0x9fd4d8, 1.15); // blue-teal shadow fill, lifts the hero's camera side
fill.position.set(30, 14, 26); sc.add(fill);
const rim = new THREE.PointLight(0xffa030, 6, 8, 1.6);
rim.position.set(-1, 1, -1); sc.add(rim);

// ribbon-chunk 15 terrain
// ---------- outside-town dressing: instanced, always something ahead ----------
// Rocks, cacti, dry grass, fence runs, signposts, camps and ruins are
// scattered over the whole playable valley (own seed, so the concept
// street dressing above is untouched), outside every town, off the main
// street and out of the river. One InstancedMesh per prop kind, so the
// desert costs a handful of draw calls however far you ride, and every
// heading outside town has props in view ahead (counted live in
// __ribbonState.propsAhead by tools/verify-gameplay.mjs).
const propPositions = []; // {x,z,kind} for the ahead-count evidence
const npcRiders = [];
{
  let ps = 987654321;
  const PR = (a = 0, b = 1) => { ps = (ps * 16807) % 2147483647; return a + (b - a) * (ps / 2147483647); };
  const clearOfTown = (x, z) =>
    Math.hypot(x, z) < 202 &&
    W.TOWNS.every(t => Math.hypot(x - t.x, z - t.z) > 27) &&
    W.LANDMARKS.every(l => Math.hypot(x - l.x, z - l.z) > 13) &&
    !(Math.abs(x) < 18 && z < 18 && z > -52) && // main street corridor
    W.riverPointAt(x, z).d > 9;
  const spot = () => {
    for (let i = 0; i < 60; i++) {
      const a = PR(0, Math.PI * 2), r = 30 + Math.sqrt(PR()) * 172;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (clearOfTown(x, z)) return [x, z];
    }
    return null;
  };
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, mats, kind, shadow = true) => {
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = shadow; im.receiveShadow = true;
    im.frustumCulled = false; im.userData.noMerge = true; sc.add(im);
    return im;
  };
  const mat4 = (x, z, ry, s, sy = s) => {
    dummy.position.set(x, W.terrainHeightAt(x, z), z);
    dummy.rotation.set(0, ry, 0); dummy.scale.set(s, sy, s);
    dummy.updateMatrix(); return dummy.matrix.clone();
  };
  const scatter = (n, kind, sMin, sMax, syFn) => {
    const mats = [];
    for (let i = 0; i < n; i++) {
      const p = spot(); if (!p) continue;
      const s = PR(sMin, sMax);
      mats.push(mat4(p[0], p[1], PR(0, 6.28), s, syFn ? syFn(s) : s));
      propPositions.push({ x: p[0], z: p[1], kind });
    }
    return mats;
  };
  // Rocks: pebbles to boulders.
  inst(new THREE.DodecahedronGeometry(1, 0), M(0x8a5438, { flatShading: true }),
    scatter(850, 'rock', 0.4, 2.2, s => s * PR(0.45, 0.8)));
  // Saguaro cacti: trunk + two arms merged into one instanced geometry.
  {
    const parts = [new THREE.CylinderGeometry(0.2, 0.27, 2.3, 10).translate(0, 1.15, 0)];
    for (const k of [-1, 1]) {
      parts.push(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 8)
        .rotateZ(Math.PI / 2).translate(k * 0.38, 1.1 + k * 0.18, 0));
      parts.push(new THREE.CylinderGeometry(0.11, 0.13, 0.9, 8)
        .translate(k * 0.64, 1.5 + k * 0.18, 0));
    }
    inst(mergeGeometries(parts), M(0x4d6b3a), scatter(380, 'cactus', 0.8, 1.9));
  }
  // Dry grass tufts across the whole valley (was centre-only).
  {
    const tuft = new THREE.ConeGeometry(0.2, 0.5, 4).translate(0, 0.22, 0);
    inst(tuft, M(0xb98d4e), scatter(3800, 'grass', 0.45, 0.95), 'grass', false);
  }
  // Fence runs: posts + two rails, following the terrain.
  {
    const posts = [], rails = [];
    for (let i = 0; i < 80; i++) {
      const p = spot(); if (!p) continue;
      const heading = PR(0, Math.PI * 2), n = 5 + Math.floor(PR(0, 4));
      const pts = [];
      for (let k = 0; k < n; k++) {
        const x = p[0] + Math.sin(heading) * k * 2.6;
        const z = p[1] + Math.cos(heading) * k * 2.6;
        if (!clearOfTown(x, z)) { pts.length = 0; break; }
        pts.push([x, z]);
      }
      if (pts.length < 3) continue;
      propPositions.push({ x: pts[0][0], z: pts[0][1], kind: 'fence' });
      for (const [x, z] of pts) posts.push(mat4(x, z, heading, 1));
      for (let k = 0; k < pts.length - 1; k++) for (const h of [0.55, 0.95]) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
        const a = new V(ax, W.terrainHeightAt(ax, az) + h, az);
        const b = new V(bx, W.terrainHeightAt(bx, bz) + h, bz);
        dummy.position.copy(a).add(b).multiplyScalar(0.5);
        dummy.quaternion.setFromUnitVectors(new V(0, 0, 1),
          b.clone().sub(a).normalize());
        dummy.scale.set(1, 1, a.distanceTo(b));
        dummy.updateMatrix(); rails.push(dummy.matrix.clone());
        dummy.quaternion.identity();
      }
    }
    inst(new THREE.BoxGeometry(0.14, 1.15, 0.14).translate(0, 0.57, 0), wdD, posts);
    inst(new THREE.BoxGeometry(0.07, 0.13, 1), wd, rails);
  }
  // Signposts at trail crossings: post + two pointing boards.
  {
    const mats = scatter(64, 'signpost', 0.95, 1.25);
    inst(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8).translate(0, 1.15, 0), wdD, mats);
    const board = mergeGeometries([
      new THREE.BoxGeometry(1.25, 0.26, 0.06).translate(0.5, 2.05, 0),
      new THREE.BoxGeometry(1.05, 0.24, 0.06).rotateY(0.7).translate(-0.38, 1.68, 0.18)]);
    inst(board, wd, mats);
  }
  // Camps: canvas tent, crate, banked fire.
  {
    const mats = scatter(24, 'camp', 0.9, 1.3);
    const tent = new THREE.ConeGeometry(1.9, 1.8, 4)
      .rotateY(Math.PI / 4).scale(1, 1, 1.45).translate(0, 0.9, 0);
    inst(tent, M(0xe6d5b0, { roughness: 0.95 }), mats);
    const crate = new THREE.BoxGeometry(0.7, 0.7, 0.7).translate(1.7, 0.35, 0.9);
    inst(crate, wd, mats);
    const fire = new THREE.ConeGeometry(0.34, 0.7, 7).translate(-1.6, 0.35, 1.1);
    inst(fire, M(0xff8a30, { emissive: 0xff6a10, emissiveIntensity: 1.6 }), mats);
  }
  // Ruins: broken pillars and a fallen lintel.
  {
    const pillars = [], lintels = [];
    for (let i = 0; i < 20; i++) {
      const p = spot(); if (!p) continue;
      const base = PR(0, 6.28);
      propPositions.push({ x: p[0], z: p[1], kind: 'ruin' });
      for (let k = 0; k < 4; k++) {
        const x = p[0] + Math.sin(base + k * 1.57) * 2.6;
        const z = p[1] + Math.cos(base + k * 1.57) * 2.6;
        pillars.push(mat4(x, z, PR(0, 6.28), PR(0.8, 1.2), PR(0.8, 4.2)));
      }
      lintels.push(mat4(p[0] + PR(-1, 1), p[1] + PR(-1, 1), base, 1, 1));
    }
    inst(new THREE.CylinderGeometry(0.42, 0.55, 1, 9).translate(0, 0.5, 0),
      M(0xc9a06a, { flatShading: true }), pillars);
    inst(new THREE.BoxGeometry(3.6, 0.5, 0.75).translate(0, 0.25, 0),
      M(0xb98d58, { flatShading: true }), lintels);
  }
  // Other riders on the trails: simple merged horse + rider, patrolling
  // open-desert segments between the towns so the valley feels ridden.
  const routes = [
    [[-6, 34], [26, 58]], [[30, 30], [64, 44]], [[-34, 18], [-66, 42]],
    [[-30, -6], [-58, -26]], [[34, -14], [66, -34]], [[16, -58], [48, -72]],
    [[-24, -62], [-56, -58]], [[58, 8], [78, 34]], [[-58, 6], [-80, 30]],
    [[8, 44], [-24, 58]], [[44, -52], [70, -66]], [[-44, -38], [-70, -52]],
    [[70, 62], [44, 58]], [[-70, 66], [-44, 60]]];
  const coats = [0x6e2b20, 0x243f55, 0x5d7a45, 0x8a5a2a, 0x4a2e4f, 0xa8461f];
  routes.forEach(([a, b], i) => {
    const g = new THREE.Group(); sc.add(g);
    const hide = M(i % 2 ? 0x5a3a22 : 0x7a4a26, { roughness: 0.75 });
    loft([[0, 1.32, -1.25, 0.34, 0.4], [0, 1.42, -0.2, 0.42, 0.46],
      [0, 1.5, 0.75, 0.36, 0.42], [0, 1.95, 1.35, 0.2, 0.26],
      [0, 2.05, 1.85, 0.13, 0.16]], hide, g, 12);
    for (const [lx, lz] of [[-0.26, 0.72], [0.26, 0.72], [-0.26, -0.95], [0.26, -0.95]])
      cyl(0.07, 0.055, 1.25, hide, lx, 0.62, lz, g, 8);
    box(0.55, 0.16, 0.7, leather, 0, 1.86, -0.1, g); // saddle
    const coat = M(coats[i % coats.length]);
    loft([[0, 1.95, -0.1, 0.21, 0.17], [0, 2.45, -0.02, 0.24, 0.17],
      [0, 2.72, 0.04, 0.12, 0.1]], coat, g, 12);
    add(new THREE.SphereGeometry(0.15, 14, 10), M(0xc28660, { roughness: 0.6 }), 0, 2.92, 0.06, g);
    cyl(0.3, 0.3, 0.03, M(0x6a4326), 0, 3.04, 0.06, g, 16);
    cyl(0.13, 0.16, 0.18, M(0x6a4326), 0, 3.13, 0.06, g, 12);
    for (const k of [-1, 1])
      loft([[k * 0.14, 2.0, -0.05, 0.09, 0.09], [k * 0.42, 1.55, 0.12, 0.07, 0.07],
        [k * 0.44, 1.15, 0.2, 0.06, 0.06]], M(0x2e3a4a), g, 8);
    mergeInto(g);
    npcRiders.push({ g, a, b, t: PR(0.05, 0.95), dir: i % 2 ? 1 : -1,
      speed: PR(0.012, 0.02), phase: PR(0, 6.28) });
  });
}


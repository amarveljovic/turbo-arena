// ---------- v18 kit: shared castle parts for the nine reference places
// Shared parts for the reference places (stadium gate, workshop entrance, outer wall, bell arch): round towers with
// slate cones, wedge-stone arches, wall lanterns whose light shows on the stone, pennants, ivy and flowers. Static
// parts use the shared stone, roof and gold materials, so bakeStatic folds them into the existing draw calls; plants
// and light patches are collected per place (tag) and become one mesh each, pennants are one instanced mesh for the
// whole track.
const KIT = { seed: 9241, veg: {}, lit: {}, pens: [], bans: [] };
// own random numbers: the shared rnd() stays untouched
const kr = () => (KIT.seed = (KIT.seed * 16807) % 2147483647) / 2147483647;
const kitMerge = gs =>
  mergeGeometries(
    gs.map(q => {
      const n = q.index ? q.toNonIndexed() : q;
      for (const k of Object.keys(n.attributes))
        if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
      if (!n.attributes.normal) n.computeVertexNormals();
      if (!n.attributes.uv)
        n.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
      n.clearGroups();
      return n;
    })
  );
// second, warmer sandstone: every other wedge stone and corner block
const stoneW = boxMap(mat('#d6a878', { map: stoneT, roughness: 0.88, envMapIntensity: 0.3 }), 1 / 3.6, false, 'w');
KIT.jointM = mat('#4f4034', { roughness: 0.95 });
KIT.dwoodM = mat('#3d2a1c', { roughness: 0.85 });
KIT.brassM = mat('#d9a441', { metalness: 0.85, roughness: 0.3 });
KIT.clapM = mat('#23252b', { metalness: 0.5, roughness: 0.5 });
// stone that glows warm by itself: walls whose road side the low sun cannot reach still stand in evening light
const sunStone = (c, k, tag) => {
  const m = boxMap(mat(c, { map: stoneT, roughness: 0.88, envMapIntensity: 0.3 }), 1 / 4.2, true, tag);
  const f = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    f(sh);
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(' + k.join(',') + ');'
    );
  };
  return m;
};
KIT.sunM = sunStone('#fff6ea', [0.34, 0.25, 0.17], 'su');
KIT.sunHiM = sunStone('#fff6ea', [0.62, 0.47, 0.3], 'sh');
KIT.sunHi2M = sunStone('#f1d3ac', [0.6, 0.45, 0.29], 'sh');
KIT.stoneLike = [KIT.sunM, KIT.sunHiM, KIT.sunHi2M];
KIT.clothM = mat('#8a1830', { roughness: 0.8, side: T.DoubleSide, emissive: '#5a0f1f', emissiveIntensity: 0.2 });
KIT.trimM = mat('#d2a444', { metalness: 0.85, roughness: 0.28, side: T.DoubleSide });
KIT.glassM = glow('#ffd9a0', 2.6);
KIT.vegM = selfLit(
  mat('#fff', { vertexColors: true, roughness: 0.85, side: T.DoubleSide, envMapIntensity: 0.25 }),
  0.16
);
// lit arched window: stone frame, warm panes (cut out by alpha so it sits on any wall)
{
  const draw = em => (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const arch = (x0, y0, x1, y1) => {
      const r = (x1 - x0) / 2;
      g.beginPath();
      g.moveTo(x0, y1);
      g.lineTo(x0, y0 + r);
      g.arc(x0 + r, y0 + r, r, Math.PI, 0);
      g.lineTo(x1, y1);
      g.closePath();
    };
    arch(2, 2, w - 2, h - 2);
    g.fillStyle = em ? '#000' : '#b8a688';
    g.fill();
    arch(10, 12, w - 10, h - 10);
    g.fillStyle = em ? '#000' : '#4a3524';
    g.fill();
    arch(15, 18, w - 15, h - 14);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#fff0b8');
    gr.addColorStop(0.6, '#ffc45e');
    gr.addColorStop(1, '#e98a2e');
    g.fillStyle = gr;
    g.fill();
    g.fillStyle = em ? '#000' : '#4a3524';
    g.fillRect(w / 2 - 2, 14, 4, h - 26);
    g.fillRect(13, h * 0.52, w - 26, 4);
  };
  const a = canvasTex(64, 128, draw(false));
  const e = canvasTex(64, 128, draw(true));
  KIT.winM = mat('#fff', {
    map: a,
    alphaTest: 0.5,
    emissive: '#ffffff',
    emissiveMap: e,
    emissiveIntensity: 1.5,
    roughness: 0.7
  });
  KIT.winG = new T.PlaneGeometry(1.25, 2.5);
}
// a stone with eight free corners (0..3 one face, 4..7 the opposite face, 4 lies behind 0 and so on); faces always
// point outwards
function kitHexa(p) {
  const f = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7]
  ];
  const pos = [];
  const c = v3(0, 0, 0);
  const a = v3();
  const b = v3();
  for (const q of p) c.addScaledVector(q, 1 / 8);
  for (const q of f)
    for (const t of [
      [0, 1, 2],
      [0, 2, 3]
    ]) {
      const A = p[q[t[0]]];
      let B = p[q[t[1]]];
      let C = p[q[t[2]]];
      a.subVectors(B, A).cross(b.subVectors(C, A));
      if (a.dot(b.subVectors(A, c)) < 0) {
        const x = B;
        B = C;
        C = x;
      }
      pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// a ring of wedge stones along a curve: c(u), u in 0..1, gives the point on the inner edge (p), the outward direction
// in the plane of the arch (n) and the direction out of the wall (w). Stones alternate between two materials. th =
// radial size, r0 = start of the stone relative to the curve, d0/d1 = how far it stands out of / reaches into the wall;
// key = other sizes for the middle stone
function kitRing(c, n, o = {}) {
  const { th = 1.5, r0 = 0, d0 = 0.35, d1 = 0.9, gap = 0.03, mats = [stoneM, stoneW], key = null, sh = false } = o;
  const G = [[], []];
  const mid = (n - 1) / 2;
  for (let k = 0; k < n; k++) {
    const K = key && k === mid ? key : null;
    const A = c((k + gap) / n);
    const B = c((k + 1 - gap) / n);
    const t = (K && K.th) || th;
    const a = (K && K.d0) || d0;
    const b = (K && K.d1) || d1;
    const pt = (q, r, d) => q.p.clone().addScaledVector(q.n, r).addScaledVector(q.w, d);
    G[K ? 0 : k % 2].push(
      kitHexa([
        pt(A, r0, a),
        pt(B, r0, a),
        pt(B, r0 + t, a),
        pt(A, r0 + t, a),
        pt(A, r0, -b),
        pt(B, r0, -b),
        pt(B, r0 + t, -b),
        pt(A, r0 + t, -b)
      ])
    );
  }
  G.forEach((L, m) => {
    if (L.length) add(kitMerge(L), mats[m], S, 0, 0, 0, sh);
  });
}
// an upright block (corner stones, pilasters, corbels): centre of its foot, size, yaw
function kitBlock(x, y, z, sx, sy, sz, yaw, m = stoneM, sh = false) {
  const o = add(new T.BoxGeometry(sx, sy, sz), m, S, x, y + sy / 2, z, sh);
  o.rotation.y = yaw;
  return o;
}
// light patch on a surface (wall behind a lantern, underside of an arch): additive, collected per place
function kitLit(tag, x, y, z, nx, ny, nz, size, c = '#ffb866', a = 0.5) {
  (KIT.lit[tag] || (KIT.lit[tag] = [])).push([x, y, z, nx, ny, nz, size, c, a]);
}
// wall lantern: iron bracket, gold cage with hood, glowing glass. (nx,nz) = direction away from the wall
KIT.cageG = kitMerge([
  new T.ConeGeometry(0.31, 0.26, 6).translate(0, 0.2, 0),
  new T.CylinderGeometry(0.05, 0.05, 0.14, 5).translate(0, 0.4, 0),
  new T.CylinderGeometry(0.24, 0.2, 0.07, 6).translate(0, -0.36, 0),
  ...[0, 1, 2, 3, 4, 5].map(k =>
    new T.CylinderGeometry(0.018, 0.018, 0.44, 3, 1, true).translate(
      Math.cos(k * 1.047) * 0.225,
      -0.12,
      Math.sin(k * 1.047) * 0.225
    )
  )
]);
KIT.glassG = new T.CylinderGeometry(0.2, 0.17, 0.4, 6, 1, true).translate(0, -0.13, 0);
function kitLamp(tag, x, y, z, nx, nz, o = {}) {
  const { s = 1, pool = null, wall = 3.4, reach = 0.85 } = o;
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = Math.atan2(nx, nz);
  g.scale.setScalar(s);
  S.add(g);
  add(new T.BoxGeometry(0.09, 0.09, reach + 0.1).translate(0, 0.5, reach / 2), ironM, g, 0, 0, 0, false);
  add(new T.BoxGeometry(0.07, 0.55, 0.07).translate(0, 0.24, 0.06), ironM, g, 0, 0, 0, false);
  add(KIT.cageG, aGoldM, g, 0, 0, reach, false);
  add(KIT.glassG, KIT.glassM, g, 0, 0, reach, false);
  const lx = x + nx * reach * s;
  const lz = z + nz * reach * s;
  GLOWP.push(lx, y - 0.1 * s, lz);
  if (wall) kitLit(tag, x + nx * 0.07, y, z + nz * 0.07, nx, 0, nz, wall * s, '#ffb866', 0.5);
  if (pool) lightPools.push([lx + nx * pool[1] * 0.25, pool[0], lz + nz * pool[1] * 0.25, pool[1], '#ffb45a']);
}
// plants: solid, vertex-coloured shapes. kitLeaves scatters n leaves, f(k) gives [point, normal, size] of each
const KCOL = new T.Color();
const KC2 = new T.Color();
function kitTint(g, c, jit = 0.06, top = null, y0 = 0, y1 = 1) {
  const q = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
  if (!q.attributes.normal) q.computeVertexNormals();
  const n = q.attributes.position.count;
  const ca = new Float32Array(n * 3);
  const j = 1 + (kr() - 0.5) * 2 * jit;
  KCOL.set(c);
  if (top) KC2.set(top);
  for (let i = 0; i < n; i++) {
    const u = top ? Math.max(0, Math.min(1, (q.attributes.position.getY(i) - y0) / (y1 - y0 || 1))) : 0;
    ca[i * 3] = (KCOL.r + (top ? (KC2.r - KCOL.r) * u : 0)) * j;
    ca[i * 3 + 1] = (KCOL.g + (top ? (KC2.g - KCOL.g) * u : 0)) * j;
    ca[i * 3 + 2] = (KCOL.b + (top ? (KC2.b - KCOL.b) * u : 0)) * j;
  }
  q.setAttribute('color', new T.BufferAttribute(ca, 3));
  return q;
}
function kitVeg(tag, g) {
  (KIT.veg[tag] || (KIT.veg[tag] = [])).push(g);
}
const LEAFC = ['#2f6a2a', '#3b7d2e', '#24541f', '#4b8f33', '#2a6030', '#5c9a3a'];
function kitLeaves(tag, n, f, cols = LEAFC) {
  const pos = [];
  const nor = [];
  const colr = [];
  const t = v3();
  const b = v3();
  const up = v3(0, 1, 0);
  const q = v3();
  for (let k = 0; k < n; k++) {
    const [p, nm, s] = f(k);
    nm.x += (kr() - 0.5) * 0.7;
    nm.y += (kr() - 0.5) * 0.7;
    nm.z += (kr() - 0.5) * 0.7;
    nm.normalize();
    t.crossVectors(up, nm);
    if (t.lengthSq() < 1e-4) t.set(1, 0, 0);
    t.normalize();
    b.crossVectors(nm, t);
    const an = kr() * 6.283;
    const c = Math.cos(an);
    const sn = Math.sin(an);
    const ax = t.clone().multiplyScalar(c).addScaledVector(b, sn);
    const ay = t.clone().multiplyScalar(-sn).addScaledVector(b, c);
    KCOL.set(cols[(kr() * cols.length) | 0]);
    const j = 0.85 + kr() * 0.3;
    // a leaf: stalk end, two sides, tip (two triangles, slightly folded along the middle)
    const P4 = [
      [0, -0.5, 0],
      [0.42, 0, 0.1],
      [0, 0.6, 0],
      [-0.42, 0, 0.1]
    ].map(([x, y, z]) =>
      q
        .clone()
        .copy(p)
        .addScaledVector(ax, x * s)
        .addScaledVector(ay, y * s)
        .addScaledVector(nm, z * s)
    );
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(P4[i].x, P4[i].y, P4[i].z);
      nor.push(nm.x, nm.y + 0.35, nm.z);
      const l = (i === 2 ? 1.25 : i === 0 ? 0.8 : 1) * j;
      colr.push(KCOL.r * l, KCOL.g * l, KCOL.b * l);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colr, 3));
  kitVeg(tag, g);
}
// a small bed or box of flowers: a green mound with blossoms on it
const BLOOM = ['#f6c531', '#8f1c3a', '#f6c531', '#b3244a', '#ffe08a', '#e8508f'];
function kitFlowers(tag, x, y, z, r, n, cols = BLOOM, h = 0.55) {
  kitVeg(
    tag,
    kitTint(
      new T.SphereGeometry(r, 7, 4, 0, 6.283, 0, 1.6).scale(1, h / r, 1).translate(x, y, z),
      '#2f6e2c',
      0.08,
      '#4f9636',
      y,
      y + h
    )
  );
  for (let k = 0; k < n; k++) {
    const a = kr() * 6.283;
    const d = Math.sqrt(kr()) * r * 0.9;
    const u = 1 - (d / r) ** 2;
    const s = 0.1 + kr() * 0.08;
    kitVeg(
      tag,
      kitTint(
        new T.OctahedronGeometry(s, 0)
          .scale(1, 0.8, 1)
          .translate(x + Math.cos(a) * d, y + h * (0.55 + 0.45 * u) + 0.03, z + Math.sin(a) * d),
        cols[(kr() * cols.length) | 0],
        0.1
      )
    );
  }
}
// ivy climbing a round tower between two angles, densest at the foot
function kitIvyTower(tag, cx, cz, r, a0, a1, y0, h, n) {
  kitLeaves(tag, n, () => {
    const v = kr() ** 1.7;
    const a = a0 + (a1 - a0) * (0.5 + (kr() - 0.5) * (1 - 0.55 * v));
    const y = y0 + v * h;
    const rr = r + 0.06 + kr() * 0.16;
    return [v3(cx + Math.sin(a) * rr, y, cz + Math.cos(a) * rr), v3(Math.sin(a), 0.2, Math.cos(a)), 0.34 + kr() * 0.3];
  });
}
// ivy on a flat wall: around the foot point (x,z), w wide and h high, the wall faces (nx,nz)
function kitIvyWall(tag, x, z, nx, nz, y0, w, h, n) {
  kitLeaves(tag, n, () => {
    const v = kr() ** 1.6;
    const u = (kr() - 0.5) * w * (1 - 0.6 * v);
    const d = 0.05 + kr() * 0.15;
    return [v3(x - nz * u + nx * d, y0 + v * h, z + nx * u + nz * d), v3(nx, 0.2, nz), 0.34 + kr() * 0.3];
  });
}
// round tower: sandstone shaft on a plinth, a band, a corbelled ring with merlons, slate cone, gold tip with a pennant.
// win = angles (radians, 0 = +z) of lit windows; y0 = ground, h = height of the shaft
function kitTower(cx, cz, y0, o = {}) {
  const { r = 4.4, h = 19, roof = 8.6, win = [], winY = [0.42, 0.74], merl = 11, pen = true, sh = true, seg = 22 } = o;
  const g = new T.Group();
  g.position.set(cx, y0, cz);
  S.add(g);
  add(new T.CylinderGeometry(r, r * 1.05, h, seg, 1, true).translate(0, h / 2, 0), stoneM, g, 0, 0, 0, sh);
  add(new T.CylinderGeometry(r * 1.09, r * 1.16, 1.5, seg).translate(0, 0.75, 0), stoneD, g, 0, 0, 0, false);
  add(
    new T.CylinderGeometry(r * 1.045, r * 1.045, 0.42, seg, 1, true).translate(0, h * 0.58, 0),
    stoneW,
    g,
    0,
    0,
    0,
    false
  );
  const R = r * 1.2;
  const y1 = h + 1.25;
  const y2 = y1 + 1.3;
  add(new T.CylinderGeometry(R, r, 1.25, seg, 1, true).translate(0, h + 0.62, 0), stoneD, g, 0, 0, 0, false);
  add(
    kitMerge([
      new T.CylinderGeometry(R, R, 1.3, seg, 1, true).translate(0, y1 + 0.65, 0),
      new T.RingGeometry(r * 0.8, R, seg).rotateX(-Math.PI / 2).translate(0, y2, 0),
      ...Array.from({ length: merl }, (_, k) =>
        new T.BoxGeometry(((R * 6.283) / merl) * 0.56, 0.95, 0.62)
          .translate(0, y2 + 0.47, R - 0.31)
          .rotateY((k / merl) * 6.283)
      )
    ]),
    stoneM,
    g,
    0,
    0,
    0,
    sh
  );
  add(
    new T.CylinderGeometry(r * 0.86, r * 0.86, 1.9, seg, 1, true).translate(0, y2 + 0.9, 0),
    stoneD,
    g,
    0,
    0,
    0,
    false
  );
  add(new T.ConeGeometry(R * 1.04, roof, seg, 1).translate(0, y2 + 1.7 + roof / 2, 0), patM, g, 0, 0, 0, sh);
  const yt = y2 + 1.7 + roof;
  add(
    kitMerge([
      new T.SphereGeometry(0.42, 10, 7).translate(0, yt + 0.1, 0),
      new T.ConeGeometry(0.2, 1.5, 6).translate(0, yt + 1.1, 0),
      new T.CylinderGeometry(0.045, 0.045, 2.6, 5).translate(0, yt + 2.4, 0),
      new T.SphereGeometry(0.13, 6, 4).translate(0, yt + 3.75, 0)
    ]),
    aGoldM,
    g,
    0,
    0,
    0,
    false
  );
  if (pen) KIT.pens.push([cx, y0 + yt + 3.1, cz, 1]);
  for (const a of win)
    for (const v of winY) {
      const w = add(KIT.winG, KIT.winM, g, Math.sin(a) * (r + 0.07), h * v, Math.cos(a) * (r + 0.07), false);
      w.rotation.y = a;
    }
  return { r, h, top: y0 + yt };
}
// a gear wheel (rim, hub, spokes, teeth) as one mesh in a group; it lies in the group's xy plane and turns around z
function kitGear(r, teeth, m) {
  const gs = [
    new T.TorusGeometry(r, r * 0.12, 8, 30),
    new T.CylinderGeometry(r * 0.2, r * 0.2, 0.5, 12).rotateX(Math.PI / 2)
  ];
  for (let k = 0; k < 3; k++) gs.push(new T.BoxGeometry(r * 1.9, r * 0.12, 0.16).rotateZ((k / 3) * Math.PI));
  for (let k = 0; k < teeth; k++) {
    const an = (k / teeth) * 6.283;
    gs.push(new T.BoxGeometry(r * 0.24, r * 0.22, 0.3).translate(r * 1.13, 0, 0).rotateZ(an));
  }
  const g = new T.Group();
  add(kitMerge(gs), m, g, 0, 0, 0, false);
  return g;
}
// an iron chain between two points: links alternately turned by a quarter, one mesh
function kitChain(a, b, L = 0.3) {
  const d = b.clone().sub(a);
  const n = Math.max(1, Math.round(d.length() / L));
  const gs = [];
  const q = new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const m4 = new T.Matrix4();
  for (let k = 0; k < n; k++) {
    const g = new T.BoxGeometry(k % 2 ? 0.07 : 0.2, L * 1.12, k % 2 ? 0.2 : 0.07);
    m4.compose(a.clone().addScaledVector(d, (k + 0.5) / n), q, v3(1, 1, 1));
    g.applyMatrix4(m4);
    gs.push(g);
  }
  return add(kitMerge(gs), ironM, S, 0, 0, 0, false);
}
// everything collected so far becomes meshes (called once, after the last place has been built)
function kitFlush() {
  for (const tag in KIT.veg) {
    const m = new T.Mesh(mergeGeometries(KIT.veg[tag]), KIT.vegM);
    m.castShadow = false;
    m.receiveShadow = true;
    m.userData.keep = true;
    S.add(m);
  }
  KIT.veg = {};
  const lm = new T.MeshBasicMaterial({
    map: softT,
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: T.DoubleSide
  });
  const t = v3();
  const b = v3();
  const n = v3();
  const up = v3(0, 1, 0);
  for (const tag in KIT.lit) {
    const pos = [];
    const uv = [];
    const colr = [];
    const ix = [];
    KIT.lit[tag].forEach(([x, y, z, nx, ny, nz, s, c, a], k) => {
      n.set(nx, ny, nz).normalize();
      t.crossVectors(up, n);
      if (t.lengthSq() < 1e-4) t.set(1, 0, 0);
      t.normalize();
      b.crossVectors(n, t);
      KCOL.set(c);
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ].forEach(([u, v]) => {
        pos.push(
          x + ((t.x * u + b.x * v) * s) / 2,
          y + ((t.y * u + b.y * v) * s) / 2,
          z + ((t.z * u + b.z * v) * s) / 2
        );
        uv.push((u + 1) / 2, (v + 1) / 2);
        colr.push(KCOL.r * a, KCOL.g * a, KCOL.b * a);
      });
      ix.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(colr, 3));
    g.setIndex(ix);
    const m = new T.Mesh(g, lm);
    m.renderOrder = 3;
    m.userData.keep = true;
    S.add(m);
  }
  KIT.lit = {};
  if (KIT.pens.length) {
    const pg = new T.PlaneGeometry(2.6, 1.05, 10, 1).translate(1.3, 0, 0);
    const pa = pg.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) * (1 - (pa.getX(i) / 2.6) * 0.9));
    const pm = mat('#8a1830', { side: T.DoubleSide, roughness: 0.8, emissive: '#5a0f1f', emissiveIntensity: 0.3 });
    pm.onBeforeCompile = sh => {
      sh.uniforms.uT = WAVE;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.21;transformed.z+=sin(uT*4.2+ph-position.x*2.4)*.22*uv.x;transformed.y+=sin(uT*3.1+ph-position.x*1.7)*.07*uv.x;'
        );
    };
    pm.customProgramCacheKey = () => 'pen18';
    const im = new T.InstancedMesh(pg, pm, KIT.pens.length);
    KIT.pens.forEach(([x, y, z, s], k) => {
      dm.position.set(x, y, z);
      dm.rotation.set(0, -0.55 + (((k * 7) % 5) - 2) * 0.06, 0);
      dm.scale.setScalar(s);
      dm.updateMatrix();
      im.setMatrixAt(k, dm.matrix);
    });
    dm.scale.set(1, 1, 1);
    dm.rotation.set(0, 0, 0);
    im.castShadow = false;
    im.frustumCulled = false;
    S.add(im);
    KIT.pens = [];
  }
  // hanging crown banners (burgundy, gold bar on top): one instanced mesh, they sway like the other flags
  if (KIT.bans.length) {
    const bm = wavy(
      mat('#fff', {
        map: banBurgT,
        side: T.DoubleSide,
        roughness: 0.8,
        emissive: '#ffffff',
        emissiveMap: banBurgT,
        emissiveIntensity: 0.16
      }),
      0.12
    );
    const im = new T.InstancedMesh(new T.PlaneGeometry(1.9, 3.9, 1, 6), bm, KIT.bans.length);
    const rod = new T.InstancedMesh(
      new T.CylinderGeometry(0.07, 0.07, 2.3, 6).rotateZ(Math.PI / 2).translate(0, 2, 0),
      aGoldM,
      KIT.bans.length
    );
    KIT.bans.forEach(([x, y, z, yaw, s], k) => {
      dm.position.set(x, y, z);
      dm.rotation.set(0, yaw, 0);
      dm.scale.setScalar(s);
      dm.updateMatrix();
      im.setMatrixAt(k, dm.matrix);
      rod.setMatrixAt(k, dm.matrix);
    });
    dm.scale.set(1, 1, 1);
    dm.rotation.set(0, 0, 0);
    im.castShadow = rod.castShadow = false;
    im.frustumCulled = rod.frustumCulled = false;
    S.add(im, rod);
    KIT.bans = [];
  }
}

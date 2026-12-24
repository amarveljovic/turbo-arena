// ---------- Kronenring: lantern glow, soft light patches, the castle around the track and the hills behind it ----------
// every lantern gets a soft warm halo (points with the soft disc texture: one draw call for all of them)
kitFlush();
{
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(GLOWP, 3));
  const pm = new T.PointsMaterial({
    map: softT,
    color: '#ffc27a',
    size: 3.4,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.5,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const pts = new T.Points(g, pm);
  pts.frustumCulled = false;
  pts.renderOrder = 3;
  S.add(pts);
}
// soft light islands (floodlights, workshop lamps): additive discs on the asphalt
function lightPool([x, y, z, size, , point]) {
  const n = point === undefined ? 1 : 10;
  const g = new T.PlaneGeometry(size, size, n, n);
  const p = g.attributes.position;
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  // a net that lies on the road like a cloth
  if (n > 1) for (let k = 0; k < p.count; k++) p.setY(k, EL[nearestXZ(p.getX(k), p.getZ(k), point)] + 0.07);
  return g;
}
{
  const geos = lightPools.map(lightPool);
  const cool = [];
  const warm = [];
  lightPools.forEach((l, k) => (l[4] === '#ffb45a' ? warm : cool).push(geos[k]));
  for (const [list, c, o] of [
    [cool, '#9fb8ff', 0.32],
    [warm, '#ffb45a', 0.55]
  ])
    if (list.length) {
      const m = new T.Mesh(
        mergeGeometries(list),
        new T.MeshBasicMaterial({
          map: softT,
          color: c,
          transparent: true,
          opacity: o,
          blending: T.AdditiveBlending,
          depthWrite: false
        })
      );
      m.renderOrder = 2;
      S.add(m);
    }
}

// the castle: perimeter wall with towers, a big keep in the infield, far hills in the dusk
const CX = -40;
const CZ = 30;
{
  const RW = 360;
  const segN = 36;
  const wallG = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), stoneD, segN);
  const merl = new T.InstancedMesh(new T.BoxGeometry(1.4, 1.3, 1.2), stoneM, segN * 14);
  let m = 0;
  for (let k = 0; k < segN; k++) {
    const a0 = (k / segN) * Math.PI * 2;
    const a1 = ((k + 1) / segN) * Math.PI * 2;
    const x0 = CX + Math.cos(a0) * RW;
    const z0 = CZ + Math.sin(a0) * RW * 0.85;
    const x1 = CX + Math.cos(a1) * RW;
    const z1 = CZ + Math.sin(a1) * RW * 0.85;
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yw = Math.atan2(x1 - x0, z1 - z0);
    dm.position.set((x0 + x1) / 2, 9, (z0 + z1) / 2);
    dm.rotation.set(0, yw, 0);
    dm.scale.set(4, 18.5, len + 0.5);
    dm.updateMatrix();
    wallG.setMatrixAt(k, dm.matrix);
    for (let q = 0; q < 14; q++) {
      const f = (q + 0.5) / 14;
      dm.position.set(x0 + (x1 - x0) * f, 18.6, z0 + (z1 - z0) * f);
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      merl.setMatrixAt(m++, dm.matrix);
    }
  }
  dm.scale.set(1, 1, 1);
  S.add(wallG, merl);
  // keep: a tall square tower with lit windows, seen from most of the lap
  const KX = -118;
  const KZ = 40;
  const g = new T.Group();
  g.position.set(KX, 0, KZ);
  S.add(g);
  CASTLE.keep = g;
  FREE.push([KX, KZ, 20]);
  add(new T.BoxGeometry(18, 40, 18), stoneM, g, 0, 20, 0);
  add(new T.ConeGeometry(15, 14, 4), patM, g, 0, 47, 0).rotation.y = Math.PI / 4;
  const winM = glow('#ffc070', 1.8);
  for (let y = 8; y < 38; y += 7)
    for (const [x, z, ry] of [
      [0, 9.05, 0],
      [9.05, 0, Math.PI / 2],
      [0, -9.05, 0],
      [-9.05, 0, Math.PI / 2]
    ])
      for (const o of [-4, 4]) {
        const w = add(new T.PlaneGeometry(1.6, 2.6), winM, g, x + (z ? o : 0), y, z + (x ? o : 0), false);
        w.rotation.y = ry;
      }
  for (const [x, z] of [
    [9, 9],
    [-9, 9],
    [9, -9],
    [-9, -9]
  ]) {
    add(new T.CylinderGeometry(2.2, 2.2, 44, 10), stoneM, g, x, 22, z);
    add(new T.ConeGeometry(2.8, 5, 10), patM, g, x, 46.5, z, false);
  }
  const fl = add(
    new T.PlaneGeometry(6, 3.6),
    mat('#c9473d', { side: T.DoubleSide, emissive: '#5a1010', emissiveIntensity: 0.4 }),
    g,
    3,
    60,
    0,
    false
  );
  add(new T.CylinderGeometry(0.15, 0.15, 8, 6), ironM, g, 0, 57, 0);
  KEEPFLAG.push(fl);
}
{
  const hl = add(new T.SphereGeometry(400, 32, 6, 0, 6.283, 0, 0.24), grassM, S, -46, -390, 400, false);
  hl.scale.set(1.35, 1, 0.95);
  FREE.push([-46, 400, 125]);
}
// far hills: dark, layered silhouettes
{
  const hm = [mat('#3f4f6e', { roughness: 1 }), mat('#4d5c78', { roughness: 1 }), mat('#36435e', { roughness: 1 })];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 760 + rnd() * 120;
    const h = add(
      new T.SphereGeometry(110 + rnd() * 70, 20, 12),
      hm[i % 3],
      S,
      CX + Math.cos(a) * r,
      -30,
      CZ + Math.sin(a) * r,
      false
    );
    h.scale.y = 0.45 + rnd() * 0.35;
  }
}

// v17: a paler second ring of hills far behind (no fog: it is the haze), so the landscape has three depths
{
  const gs = [];
  const cc = [new T.Color('#b99bc6'), new T.Color('#c9a6c4')];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + 0.13;
    const r = 1080 + rnd4() * 90;
    const q = new T.SphereGeometry(150 + rnd4() * 110, 14, 8, 0, 6.283, 0, 1.7);
    q.scale(1.5, 0.4 + rnd4() * 0.45, 1);
    q.translate(CX + Math.cos(a) * r, -40, CZ + Math.sin(a) * r);
    const n = q.attributes.position.count;
    const ca = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      ca[k * 3] = cc[i % 2].r;
      ca[k * 3 + 1] = cc[i % 2].g;
      ca[k * 3 + 2] = cc[i % 2].b;
    }
    q.setAttribute('color', new T.BufferAttribute(ca, 3));
    gs.push(q);
  }
  const hm = new T.Mesh(mergeGeometries(gs), new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  hm.frustumCulled = false;
  S.add(hm);
  MAPM.hills = hm;
}
// castle skyline (v17): groups of Meshy towers, curtain walls and a gatehouse around the course, so every view has the
// castle behind it. Each group is its own instanced draw per model (culled when out of view); reduced models, no
// shadows.
{
  const GR = [];
  const castle = (cx, cz, rot, sc, keep = true) => {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const W2 = (x, z) => [cx + (x * c + z * s) * sc, cz + (-x * s + z * c) * sc];
    const g = { tw: [], wl: [], gt: [] };
    GR.push(g);
    const tower = (x, z, hh) => {
      const [X, Z] = W2(x, z);
      g.tw.push([X, -0.4, Z, rot + x * 0.7 + z, (hh * sc) / 20]);
    };
    const wall = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0) * sc;
      const n = Math.max(1, Math.round(len / 28));
      const yw = rot + Math.atan2(-(z1 - z0), x1 - x0);
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n;
        const [X, Z] = W2(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f);
        g.wl.push([X, -0.4, Z, yw, len / n / 9.7, 3.1 * sc, 2.6 * sc]);
      }
    };
    // the gatehouse stands in the side that faces the course
    const vx = CX - cx;
    const vz = CZ - cz;
    const lx = vx * c - vz * s;
    const lz = vx * s + vz * c;
    const alongX = Math.abs(lz) > Math.abs(lx);
    const sg = Math.sign(alongX ? lz : lx) || 1;
    {
      const [X, Z] = W2(alongX ? 0 : sg * 22, alongX ? sg * 15 : 0);
      g.gt.push([X, -0.4, Z, rot + (alongX ? (sg > 0 ? 0 : Math.PI) : (sg * Math.PI) / 2), 2.05 * sc]);
    }
    for (const [x0, z0, x1, z1, ax, sd] of [
      [-22, -15, 22, -15, 1, -1],
      [22, -15, 22, 15, 0, 1],
      [22, 15, -22, 15, 1, 1],
      [-22, 15, -22, -15, 0, -1]
    ]) {
      if (!!ax === alongX && sd === sg) {
        if (ax) {
          wall(x0, z0, x0 + (x1 - x0) * 0.19, z0);
          wall(x1 - (x1 - x0) * 0.19, z1, x1, z1);
        }
      } else {
        wall(x0, z0, x1, z1);
      }
    }
    if (keep) {
      tower(0, 0, 52);
      tower(7, -6, 36);
    }
    tower(-22, -15, 33);
    tower(22, -15, 30);
    tower(-22, 15, 27);
    tower(22, 15, 37);
    FREE.push([cx, cz, 34 * sc]);
  };
  castle(-205, 262, -0.5, 1.3);
  castle(-268, 14, 1.2, 1.35);
  castle(212, 42, -0.9, 1.3);
  castle(-16, -252, 0.4, 1.45);
  castle(158, 214, 0.9, 1.1);
  castle(150, -175, 2.2, 1.15);
  FREE.push([-118, 40, 34]);
  mapAdd(
    'castle_tower_m',
    GR.map(g => g.tw)
  );
  mapAdd(
    'castle_wall_m',
    GR.map(g => g.wl)
  );
  mapAdd(
    'castle_gatehouse_m',
    GR.map(g => g.gt)
  );
  mapAdd('castle_tower', NEART);
  // far towers on the outer wall and a few lone ones in the park
  const far = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2;
    far.push([CX + Math.cos(a) * 360, -0.4, CZ + Math.sin(a) * 360 * 0.85, a, 2.7]);
  }
  for (const [x, z, r, hh] of [
    [-150, -80, 6, 26],
    [-160, 120, 7, 30],
    [230, -120, 6, 24],
    [240, 150, 7, 28],
    [60, -200, 6, 22],
    [90, 260, 7, 26]
  ])
    if (freeOk(x, z, 10)) {
      far.push([x, -0.4, z, x, (hh / 20) * 1.55]);
      FREE.push([x, z, r + 3]);
    }
  mapAdd('castle_tower_f', far);
}

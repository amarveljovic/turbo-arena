// ---------- thousands of placed things (trees, lanterns, houses ...) for a few dozen draw calls ----------
// PROPS.put() only notes where something stands. The models come from GLB files made with tools/forge: "name" is the
// detailed version, "name~" the simple one for the distance. While driving, PROPS.tick() collects what the camera can
// see, square by square, into one instanced mesh per model. kinds[name] = {near: metres up to which the detailed
// version is used, far: no longer drawn beyond, lamps: [[x,y,z,colour,reach,power], ...]} (positions in the model,
// before scaling).
const PROPS = { cell: 60, kinds: {}, all: [], cells: [], geo: {}, scale: 1, ready: false };
PROPS.put = (kind, x, y, z, yaw = 0, s = 1, tint = null) => {
  const k = PROPS.kinds[kind];
  if (!k) throw Error('unknown prop ' + kind);
  const c = Math.cos(yaw) * s;
  const n = Math.sin(yaw) * s;
  PROPS.all.push({ kind, x, y, z, yaw, s, tint });
  if (k.lamps)
    for (const [a, b, e, col, reach = 12, pow = 1] of k.lamps)
      addLamp(x + a * c + e * n, y + b * s, z - a * n + e * c, col, reach * Math.sqrt(s), pow);
};
PROPS.models = scene => {
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (o.isMesh) {
      const g = o.geometry;
      const m = o.matrixWorld.clone();
      g.computeBoundingSphere();
      PROPS.geo[o.name] = {
        g,
        m,
        r: g.boundingSphere.radius * m.getMaxScaleOnAxis(),
        c: g.boundingSphere.center.clone().applyMatrix4(m)
      };
    }
  });
};
// after the files are there: one instanced mesh per model and detail, squares with their content
PROPS.build = (parent = S) => {
  const M = forgeMat({ far: true });
  const lit = [0, 0, 0];
  const cells = new Map();
  const q0 = PROPS.cell;
  let missing = new Set();
  for (const [name, k] of Object.entries(PROPS.kinds)) {
    const n = PROPS.all.filter(p => p.kind === name).length;
    k.lod = [];
    if (!n) continue;
    for (const lod of [name, name + '~']) {
      const e = PROPS.geo[lod];
      if (!e) {
        if (lod === name) missing.add(name);
        k.lod.push(null);
        continue;
      }
      const g = e.g.clone();
      const cap = Math.min(n, k.max || n);
      const im = new T.InstancedMesh(g, k.mat || M, cap);
      im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      g.setAttribute('aLit', new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
      im.frustumCulled = false;
      im.count = 0;
      im.castShadow = lod === name && k.shadow !== false;
      im.receiveShadow = true;
      im.userData.keep = true;
      im.name = lod;
      parent.add(im);
      k.lod.push({ im, n: 0, cap, lit: g.attributes.aLit, col: im.instanceColor });
    }
    if (!k.lod[1]) k.lod[1] = k.lod[0];
  }
  for (const p of PROPS.all) {
    const k = PROPS.kinds[p.kind];
    const e = PROPS.geo[p.kind];
    if (!e) continue;
    const w = new T.Matrix4()
      .makeRotationY(p.yaw)
      .scale(v3(p.s, p.s, p.s))
      .setPosition(p.x, p.y, p.z);
    const c = e.c.clone().applyMatrix4(w);
    p.r = e.r * p.s;
    p.cx = c.x;
    p.cy = c.y;
    p.cz = c.z;
    p.M = [e, PROPS.geo[p.kind + '~'] || e].map(g => w.clone().multiply(g.m).elements.slice());
    if (k.dark) lit.fill(0);
    else litAt(c.x, p.y + Math.min(p.r, 3), c.z, lit);
    p.lit = lit.map(v => Math.min(1.3, Math.sqrt(v / 9) * 1));
    p.col = p.tint ? new T.Color(p.tint).toArray() : [1, 1, 1];
    p.k = k;
    const key = Math.floor(c.x / q0) + ',' + Math.floor(c.z / q0);
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = { L: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, far: 0 }));
    cell.L.push(p);
    cell.x0 = Math.min(cell.x0, c.x - p.r);
    cell.x1 = Math.max(cell.x1, c.x + p.r);
    cell.y0 = Math.min(cell.y0, c.y - p.r);
    cell.y1 = Math.max(cell.y1, c.y + p.r);
    cell.z0 = Math.min(cell.z0, c.z - p.r);
    cell.z1 = Math.max(cell.z1, c.z + p.r);
    cell.far = Math.max(cell.far, (k.far || 400) + p.r);
  }
  PROPS.cells = [...cells.values()].map(c => ({
    ...c,
    s: new T.Sphere(
      v3((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2),
      Math.hypot(c.x1 - c.x0, c.y1 - c.y0, c.z1 - c.z0) / 2
    )
  }));
  PROPS.ready = true;
  if (missing.size) console.warn('props without a model: ' + [...missing].join(' '));
};
// one single movable mesh of a model (sails, arms, balloons ...)
PROPS.mesh = (name, mat) => {
  const e = PROPS.geo[name];
  const m = new T.Mesh(e.g, mat || PROPS.mat || (PROPS.mat = forgeMat({ far: true })));
  m.matrixAutoUpdate = false;
  m.matrix.copy(e.m);
  m.castShadow = false;
  m.receiveShadow = true;
  m.userData.keep = true;
  const g = new T.Group();
  g.add(m);
  return g;
};
// a shape made in code instead of a file
PROPS.own = (name, g) => {
  g.computeBoundingSphere();
  PROPS.geo[name] = { g, m: new T.Matrix4(), r: g.boundingSphere.radius, c: g.boundingSphere.center.clone() };
};
// collects what is visible; force = also when the camera has hardly moved
PROPS.tick = force => {
  if (!PROPS.ready) return;
  const now = camMoved(force ? null : PROPS.last, 1.2, 0.02);
  if (!now) return;
  PROPS.last = now;
  const seen = camSees(6);
  PROPS.fill(cam.position, q => seen.intersectsSphere(q));
};
// puts everything that seen(sphere) lets through into the instanced meshes, as looked at from c
PROPS.fill = (c, seen) => {
  for (const n in PROPS.kinds) for (const b of PROPS.kinds[n].lod || []) if (b) b.n = 0;
  for (const q of PROPS.cells) {
    const d = q.s.center.distanceTo(c) - q.s.radius;
    if (d > q.far * PROPS.scale || !seen(q.s)) continue;
    for (const p of q.L) {
      const k = p.k;
      const dx = p.cx - c.x;
      const dy = p.cy - c.y;
      const dz = p.cz - c.z;
      const dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const far = (k.far || 400) * (k.big ? 1 : PROPS.scale);
      if (dd - p.r > far) continue;
      if (p.r > 9 || dd < 90) {
        SEEN.ball.center.set(p.cx, p.cy, p.cz);
        SEEN.ball.radius = p.r;
        if (!seen(SEEN.ball)) continue;
      }
      const lo = dd - p.r * 0.6 < (k.near || 55) * PROPS.scale ? 0 : 1;
      const b = k.lod[lo];
      if (!b || b.n >= b.cap) continue;
      const i = b.n++;
      b.im.instanceMatrix.array.set(p.M[lo], i * 16);
      b.lit.array.set(p.lit, i * 3);
      b.col.array.set(p.col, i * 3);
    }
  }
  for (const n in PROPS.kinds) {
    const L = PROPS.kinds[n].lod;
    if (L)
      for (const b of L[0] === L[1] ? [L[0]] : L)
        if (b) {
          b.im.count = b.n;
          b.im.visible = b.n > 0;
          if (b.n) {
            b.im.instanceMatrix.updateRange.count = b.n * 16;
            b.lit.updateRange.count = b.col.updateRange.count = b.n * 3;
            b.im.instanceMatrix.needsUpdate = b.lit.needsUpdate = b.col.needsUpdate = true;
          }
        }
  }
};

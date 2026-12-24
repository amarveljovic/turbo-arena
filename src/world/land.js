// ---------- land around a track: a height field that carries the road and grows into hills and mountains ----------
// landBuild() asks the track for every point: anchor(i) = {h: ground height at the road, far: ground height some way
// off}. Near the road the land lies just below it, further out it blends to `far` and to the shape(x,z,h,d) the track
// gives it (mountains, lake ...).
const LAND = { g: 10 };
const smoothNoise = (() => {
  const h = (x, z) => {
    const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return (x, z) => {
    const a = Math.floor(x);
    const b = Math.floor(z);
    const u = x - a;
    const v = z - b;
    const p = u * u * (3 - 2 * u);
    const q = v * v * (3 - 2 * v);
    return (h(a, b) * (1 - p) + h(a + 1, b) * p) * (1 - q) + (h(a, b + 1) * (1 - p) + h(a + 1, b + 1) * p) * q;
  };
})();
const fbm = (x, z, n = 4) => {
  let s = 0;
  let a = 0.5;
  let t = 0;
  for (let k = 0; k < n; k++) {
    s += a * smoothNoise(x, z);
    t += a;
    a *= 0.5;
    x = x * 2.03 + 17.1;
    z = z * 2.03 + 9.7;
  }
  return s / t;
};
const ridged = (x, z, n = 4) => {
  let s = 0;
  let a = 0.5;
  let t = 0;
  for (let k = 0; k < n; k++) {
    const v = 1 - Math.abs(smoothNoise(x, z) * 2 - 1);
    s += a * v * v;
    t += a;
    a *= 0.5;
    x = x * 2.07 + 31.7;
    z = z * 2.07 + 5.3;
  }
  return s / t;
};
function landBuild({ margin = 260, anchor, shape, reach = 170 }) {
  const g = LAND.g;
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (const p of P) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  x0 = Math.floor((x0 - margin) / g) * g;
  z0 = Math.floor((z0 - margin) / g) * g;
  const nx = Math.ceil((x1 + margin - x0) / g) + 1;
  const nz = Math.ceil((z1 + margin - z0) / g) + 1;
  const H = new Float32Array(nx * nz);
  const D = new Float32Array(nx * nz).fill(1e9);
  const SW = new Float32Array(nx * nz);
  const SA = new Float32Array(nx * nz);
  const SB = new Float32Array(nx * nz);
  Object.assign(LAND, { x0, z0, nx, nz, H, D });
  for (let i = 0; i < N; i += 5) {
    const p = P[i];
    const { h, far } = anchor(i);
    const a0 = Math.max(0, Math.ceil((p.x - reach - x0) / g));
    const a1 = Math.min(nx - 1, Math.floor((p.x + reach - x0) / g));
    const b0 = Math.max(0, Math.ceil((p.z - reach - z0) / g));
    const b1 = Math.min(nz - 1, Math.floor((p.z + reach - z0) / g));
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const dx = x0 + a * g - p.x;
        const dz = z0 + b * g - p.z;
        const d2 = dx * dx + dz * dz;
        const k = b * nx + a;
        if (d2 > reach * reach) continue;
        if (d2 < D[k]) D[k] = d2;
        const w = 1 / (d2 * d2 * d2 + 4e5);
        SW[k] += w;
        SA[k] += w * h;
        SB[k] += w * far;
      }
  }
  for (let b = 0; b < nz; b++)
    for (let a = 0; a < nx; a++) {
      const k = b * nx + a;
      const d = (D[k] = Math.sqrt(D[k]));
      const x = x0 + a * g;
      const z = z0 + b * g;
      const near = SW[k] ? SA[k] / SW[k] : 0;
      const far = SW[k] ? SB[k] / SW[k] : 0;
      const t = sm((d - 19) / 55);
      const edge = Math.min(a, b, nx - 1 - a, nz - 1 - b) * g;
      H[k] = shape(x, z, near + (far - near) * t, Math.min(d, reach * 1.4), edge);
    }
}
const landRead = (F, x, z) => {
  const u = Math.max(0, Math.min(LAND.nx - 1.001, (x - LAND.x0) / LAND.g));
  const v = Math.max(0, Math.min(LAND.nz - 1.001, (z - LAND.z0) / LAND.g));
  const a = Math.floor(u);
  const b = Math.floor(v);
  const p = u - a;
  const q = v - b;
  const k = b * LAND.nx + a;
  return (F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + LAND.nx] * (1 - p) + F[k + LAND.nx + 1] * p) * q;
};
LAND.d = (x, z) => Math.min(400, landRead(LAND.D, x, z)); // metres to the middle of the nearest road
LAND.h = (x, z) => {
  const d = LAND.d(x, z);
  const r = sm((d - 24) / 40);
  return landRead(LAND.H, x, z) + (r > 0 ? (fbm(x * 0.045, z * 0.045, 3) - 0.5) * 7 * r : 0);
}; // with small bumps away from the road
LAND.slope = (x, z) => {
  const e = 4;
  const a = (LAND.h(x + e, z) - LAND.h(x - e, z)) / (2 * e);
  const b = (LAND.h(x, z + e) - LAND.h(x, z - e)) / (2 * e);
  return [a, b];
};
// the mesh: squares of 160 m, 5 m fine near the road and 10 m further out, with a skirt that hides the joints; four
// neighbours are drawn as one
function landMesh(material, colour) {
  const blocks = new Map();
  const SQ = 160;
  const cols = Math.ceil(((LAND.nx - 1) * LAND.g) / SQ);
  const rows = Math.ceil(((LAND.nz - 1) * LAND.g) / SQ);
  const q = [0, 0, 0, 0, 0];
  const lit = [0, 0, 0];
  for (let cz = 0; cz < rows; cz++) {
    for (let cx = 0; cx < cols; cx++) {
      const X = LAND.x0 + cx * SQ;
      const Z = LAND.z0 + cz * SQ;
      let near = 1e9;
      let top = -1e9;
      for (let a = 0; a <= SQ; a += 20)
        for (let b = 0; b <= SQ; b += 20) {
          near = Math.min(near, LAND.d(X + a, Z + b));
          top = Math.max(top, LAND.h(X + a, Z + b));
        }
      if (top < -14) continue;
      const st = near < 75 ? 5 : 10;
      const n = SQ / st;
      const w = n + 3;
      const pos = new Float32Array(w * w * 3);
      const nor = new Int8Array(w * w * 4);
      const col = new Uint8Array(w * w * 4);
      const mt = new Uint8Array(w * w * 4);
      const li = new Uint8Array(w * w * 4);
      const ix = [];
      for (let b = 0; b < w; b++) {
        for (let a = 0; a < w; a++) {
          const k = b * w + a;
          const ea = Math.max(0, Math.min(n, a - 1));
          const eb = Math.max(0, Math.min(n, b - 1));
          const skirt = a !== ea + 1 || b !== eb + 1;
          const x = X + ea * st;
          const z = Z + eb * st;
          const y = LAND.h(x, z);
          const [sx, sz] = LAND.slope(x, z);
          const l = Math.hypot(sx, 1, sz);
          pos.set([x, skirt ? y - 9 : y, z], k * 3);
          nor.set([(-sx / l) * 127, 127 / l, (-sz / l) * 127], k * 4);
          colour(x, y, z, 1 / l, LAND.d(x, z), q);
          col.set([q[0], q[1], q[2], 255], k * 4);
          mt.set([q[3], 0, q[4] || 0, 0], k * 4);
          litAt(x, y + 0.4, z, lit, 0, -sx / l, 1 / l, -sz / l);
          li.set([litByte(lit[0]), litByte(lit[1]), litByte(lit[2]), 0], k * 4);
          if (a < w - 1 && b < w - 1) ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor, 4, true));
      g.setAttribute('color', new T.BufferAttribute(col, 4, true));
      g.setAttribute('_mat', new T.BufferAttribute(mt, 4, true));
      g.setAttribute('aLit', new T.BufferAttribute(li, 4, true));
      g.setIndex(ix);
      const key = (cx >> 1) + ',' + (cz >> 1);
      blocks.set(key, [...(blocks.get(key) || []), g]);
    }
  }
  for (const squares of blocks.values()) {
    const m = new T.Mesh(mergeGeometries(squares), material);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.userData.keep = true;
    S.add(m);
  }
}

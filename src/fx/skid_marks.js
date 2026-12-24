// ---------- tyre marks: one mesh (one draw call, built at load), a ring of OPT.spuren quads; the drifting rear wheels
// lay them down, the oldest get overwritten ----------
const SKID = (() => {
  const n = OPT.spuren;
  const pos = new Float32Array(n * 12);
  const ix = new Uint16Array(n * 6);
  for (let k = 0; k < n; k++) ix.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3], k * 6);
  const g = new T.BufferGeometry();
  const pa = new T.BufferAttribute(pos, 3);
  pa.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', pa);
  g.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: '#15110d',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  S.add(m);
  let i = 0;
  let lo = 1e9;
  let hi = -1;
  return {
    m,
    add(a, b, nx, nz, w) {
      const o = (i++ % n) * 12;
      pos[o] = a.x + nx * w;
      pos[o + 1] = a.y;
      pos[o + 2] = a.z + nz * w;
      pos[o + 3] = a.x - nx * w;
      pos[o + 4] = a.y;
      pos[o + 5] = a.z - nz * w;
      pos[o + 6] = b.x + nx * w;
      pos[o + 7] = b.y;
      pos[o + 8] = b.z + nz * w;
      pos[o + 9] = b.x - nx * w;
      pos[o + 10] = b.y;
      pos[o + 11] = b.z - nz * w;
      lo = Math.min(lo, o);
      hi = Math.max(hi, o + 12);
    },
    flush() {
      if (hi < 0) return;
      pa.updateRange.offset = lo;
      pa.updateRange.count = hi - lo;
      pa.needsUpdate = true;
      lo = 1e9;
      hi = -1;
    },
    clear() {
      pos.fill(0);
      pa.updateRange.offset = 0;
      pa.updateRange.count = -1;
      pa.needsUpdate = true;
      i = 0;
      lo = 1e9;
      hi = -1;
    }
  };
})();

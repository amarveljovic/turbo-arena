// ---------- star crystals to collect: cut cyan stones in a gold ring, short rows along the road ----------
const gems = [];
let gemI = null;
const GEM_SIZE = 1;
const GEMM = new T.Matrix4();
SEC.gemRows.forEach(([i, o]) => {
  for (let k = 0; k < 4; k++) {
    const j = i + k * 6;
    const m = new T.Object3D();
    m.position.copy(at(j, o, 1.1 + rampH(j, o)));
    m.scale.setScalar(GEM_SIZE);
    gems.push({ m, i: j, o, t: 0, y: m.position.y });
  }
});
function gemsBuild() {
  gemI = manyOf(ITEM_PARTS.juwel.geometry, itemMany, gems.length);
}
function gemsDraw(t) {
  if (!gemI) return;
  let n = 0;
  for (const g of gems) {
    const m = g.m;
    if (!m.visible || !inSight(m.position, 170)) continue;
    m.rotation.y = t * 2 + g.i;
    m.position.y = g.y + Math.sin(t * 3 + g.i) * 0.15;
    m.updateMatrix();
    gemI.setMatrixAt(n++, GEMM.multiplyMatrices(m.matrix, ITEM_PARTS.juwel.matrix));
  }
  gemI.count = n;
  gemI.instanceMatrix.needsUpdate = true;
}

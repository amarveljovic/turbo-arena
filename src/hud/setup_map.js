// ---------- shape of the track for the little maps (minimap in the race, track tab in the garage) ----------
function setupMap() {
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
  const s = 96 / Math.max(x1 - x0, z1 - z0);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  MAPF = (x, z) => [(-(x - cx) * s).toFixed(1), (-(z - cz) * s).toFixed(1)];
  let d = '';
  for (let i = 0; i <= N; i += 4) {
    const [a, b] = MAPF(P[i % N].x, P[i % N].z);
    d += (i ? 'L' : 'M') + a + ' ' + b;
  }
  d += 'Z';
  ['mT0', 'mT1', 'mT2'].forEach(id => $(id).setAttribute('d', d));
  {
    const [a, b] = MAPF(P[0].x, P[0].z);
    $('mStart').setAttribute('transform', 'translate(' + a + ' ' + b + ') rotate(' + (yawAt(0) * 180) / Math.PI + ')');
  }
  TRACK.map((id, i0, i1, o = 0) => {
    let d = '';
    for (let i = i0; i <= i1; i += 4) {
      const p = at(i, o);
      const [a, b] = MAPF(p.x, p.z);
      d += (i === i0 ? 'M' : 'L') + a + ' ' + b;
    }
    $(id).setAttribute('d', d);
  });
  mmBuild();
}
let MAPF = null;

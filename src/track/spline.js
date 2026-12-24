// ---------- track path: control points [x, z, height] -> evenly spaced points, 0.6 m apart ----------
// Every track package hands its control points to trackPath() (src/tracks/<id>/points.js). `start` says where index 0
// (the start line) lies: the point nearest to (start.x, start.z) that runs in the direction +z.
function trackPath(pts, start) {
  // closed centripetal Catmull-Rom through x,z and elevation
  const n = pts.length;
  const raw = [];
  const cr = (p0, p1, p2, p3, t) => {
    const a = (q, r) => Math.pow(Math.hypot(q[0] - r[0], q[1] - r[1]), 0.5) || 1e-3;
    const t0 = 0;
    const t1 = t0 + a(p0, p1);
    const t2 = t1 + a(p1, p2);
    const t3 = t2 + a(p2, p3);
    const u = t1 + (t2 - t1) * t;
    const L = (A, B, ta, tb) => A.map((v, k) => ((tb - u) / (tb - ta)) * v + ((u - ta) / (tb - ta)) * B[k]);
    const A1 = L(p0, p1, t0, t1);
    const A2 = L(p1, p2, t1, t2);
    const A3 = L(p2, p3, t2, t3);
    const B1 = L(A1, A2, t0, t2);
    const B2 = L(A2, A3, t1, t3);
    return L(B1, B2, t1, t2);
  };
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 60; k++) raw.push(cr(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], k / 60));
  const resample = (arr, step) => {
    const out = [];
    let acc = 0;
    out.push(arr[0]);
    for (let i = 1; i <= arr.length; i++) {
      const a = arr[i - 1];
      const b = arr[i % arr.length];
      let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let f = 0;
      while (acc + d * (1 - f) >= step) {
        const need = step - acc;
        f += (need / d) * 1;
        acc = 0;
        out.push(a.map((v, k) => v + (b[k] - v) * f));
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      }
      acc += d * (1 - f);
    }
    if (Math.hypot(out[out.length - 1][0] - out[0][0], out[out.length - 1][1] - out[0][1]) < step * 0.5) out.pop();
    return out;
  };
  let P = resample(raw, 0.6);
  // Laplacian smoothing (keeps the layout, removes kinks); elevation smoothed harder
  for (let it = 0; it < 60; it++) {
    const Q = P.map((p, i) => {
      let sx = 0;
      let sz = 0;
      let sy = 0;
      for (let d = -6; d <= 6; d++) {
        const q = P[(i + d + P.length) % P.length];
        sx += q[0];
        sz += q[1];
        sy += q[2];
      }
      return [p[0] * 0.5 + (sx / 13) * 0.5, p[1] * 0.5 + (sz / 13) * 0.5, p[2] * 0.3 + (sy / 13) * 0.7];
    });
    P = Q;
  }
  for (let it = 0; it < 80; it++) {
    P = P.map((p, i) => {
      let sy = 0;
      for (let d = -10; d <= 10; d++) sy += P[(i + d + P.length) % P.length][2];
      return [p[0], p[1], sy / 21];
    });
  }
  P = resample(P, 0.6);
  // index 0 = start line
  let bi = 0;
  let bd = 1e9;
  P.forEach((p, i) => {
    const d = Math.abs(p[0] - start.x) + Math.abs(p[1] - start.z) + (i && P[(i + 1) % P.length][1] > p[1] ? 0 : 100);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  return P.slice(bi).concat(P.slice(0, bi));
}

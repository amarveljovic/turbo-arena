// ---------- road surface: one ribbon in pieces, each place with its own look; banked bends, lamp light baked in ----------
// looks = {name: material}; lookAt(i) names the look at a track point; skip(i) leaves holes (canyon); tint(i,o) =
// brightness 0..1
const ROAD_O = [-W, -10.4, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10.4, W];
const ROAD_TILE = 8;
function roadMat(map, normal, o = {}) {
  const m = new T.MeshStandardMaterial({
    map,
    normalMap: normal,
    roughness: 0.5,
    metalness: 0,
    envMapIntensity: 0.8,
    vertexColors: true,
    ...o
  });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLit;varying vec3 vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit*aLit*9.;');
    // bright parts of the picture (polished stone, ice) shine more than dark joints
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLit;')
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=roughness*(1.25-.5*dot(sampledDiffuseColor.rgb,vec3(.5)));'
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=(diffuseColor.rgb*.85+.055)*vLit;');
  };
  m.customProgramCacheKey = () => 'road26';
  return m;
}
function roadBuild({ looks, lookAt, skip = () => false, tint = () => 1, step = 3, piece = 330 }) {
  const wrapV = Math.round(LEN / ROAD_TILE) / LEN;
  const n = ROAD_O.length;
  const lit = [0, 0, 0];
  const row = (i, A) => {
    const k = idw(i);
    const t = TG[k];
    const s = i >= N ? LEN + L[k] : L[k];
    const slope = (EL[idw(k + 3)] - EL[idw(k - 3)]) / 3.6;
    for (const o of ROAD_O) {
      const h = TRACK.floor(k, o);
      const p = at(k, o, h);
      const side = TRACK.floor(k, o + 0.5) - TRACK.floor(k, o - 0.5);
      const nl = NL[k];
      let x = -t.x * slope - nl.x * side;
      let y = 1;
      let z = -t.z * slope - nl.z * side;
      const l = Math.hypot(x, y, z);
      x /= l;
      y /= l;
      z /= l;
      const e = Math.abs(o) / W;
      const g = tint(k, o) * (1 - 0.22 * e * e * e) * 255;
      A.p.push(p.x, p.y, p.z);
      A.n.push(x * 127, y * 127, z * 127, 0);
      A.u.push(o / ROAD_TILE, s * wrapV);
      A.c.push(g, g, g, 255);
      litAt(p.x, p.y + 0.2, p.z, lit, 0, 0, 1, 0);
      A.l.push(litByte(lit[0]), litByte(lit[1]), litByte(lit[2]), 0);
    }
  };
  for (let i = 0; i < N;) {
    const look = lookAt(i);
    let j = i;
    while (j < N && j - i < piece && lookAt(j) === look && !skip(j)) j += step;
    if (j === i) {
      i += step;
      continue;
    }
    j = Math.min(j, N);
    const A = { p: [], n: [], u: [], c: [], l: [] };
    const ix = [];
    let r = 0;
    for (let k = i; ; k = Math.min(j, k + step)) {
      row(k, A);
      if (r)
        for (let q = 0; q < n - 1; q++) {
          const a = (r - 1) * n + q;
          const b = a + n;
          ix.push(a, b, a + 1, a + 1, b, b + 1);
        }
      r++;
      if (k >= j) break;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(A.n), 4, true));
    g.setAttribute('uv', new T.Float32BufferAttribute(A.u, 2));
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(A.c), 4, true));
    g.setAttribute('aLit', new T.BufferAttribute(new Uint8Array(A.l), 4, true));
    g.setIndex(ix);
    const m = new T.Mesh(g, looks[look]);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.userData.keep = true;
    S.add(m);
    i = j;
  }
}
// ramps: a solid wedge with glowing arrows and a lit lip; colours come from the track
const rampArrowT = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#1c2260';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 4; k++) {
    const y = h - k * 64 - 8;
    g.fillStyle = k % 2 ? '#ffc45c' : '#ffe9b0';
    g.beginPath();
    g.moveTo(w * 0.12, y);
    g.lineTo(w * 0.5, y - 34);
    g.lineTo(w * 0.88, y);
    g.lineTo(w * 0.88, y - 22);
    g.lineTo(w * 0.5, y - 56);
    g.lineTo(w * 0.12, y - 22);
    g.closePath();
    g.fill();
  }
});
const RAMP_M = mat('#ffffff', {
  map: rampArrowT,
  emissive: '#ffffff',
  emissiveMap: rampArrowT,
  emissiveIntensity: 0.55,
  roughness: 0.45,
  envMapIntensity: 0.5
});
function rampsBuild(b) {
  for (const r of SEC.ramps) {
    const pos = [];
    const uv = [];
    const ix = [];
    const reps = Math.max(1, Math.round((r.o1 - r.o0) / 3.2));
    const cols = reps * 2;
    const H = (d, o) => (r.h * d) / r.len + 0.03 + TRACK.floor(r.i0 + Math.min(d, r.len - 1), o);
    for (let d = 0; d <= r.len; d += 2)
      for (let c = 0; c <= cols; c++) {
        const o = r.o0 + ((r.o1 - r.o0) * c) / cols;
        const p = at(r.i0 + d, o, H(d, o));
        pos.push(p.x, p.y, p.z);
        uv.push(c / 2, (d / r.len) * ((r.len * 0.6) / 6.4));
      }
    const rows = Math.floor(r.len / 2) + 1;
    for (let d = 0; d < rows - 1; d++)
      for (let c = 0; c < cols; c++) {
        const a = d * (cols + 1) + c;
        const q = a + cols + 1;
        ix.push(a, q, a + 1, a + 1, q, q + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new T.Mesh(g, RAMP_M);
    m.receiveShadow = true;
    m.castShadow = true;
    m.userData.keep = true;
    S.add(m);
    const V = (d, o, y) => {
      const p = at(r.i0 + d, o, y + TRACK.floor(r.i0 + Math.min(d, r.len - 1), o));
      return [p.x, p.y, p.z];
    };
    const e = r.len;
    const mid = (r.o0 + r.o1) / 2;
    for (const [o, s] of [
      [r.o1, 1],
      [r.o0, -1]
    ]) {
      const a = V(0, o, 0);
      const q = V(e, o, 0);
      const c = V(e, o, r.h + 0.03);
      if (s > 0) b.quad(a, a, c, q, 'violett', [0.8, 0.8, 1, 0.6], [NL[idw(r.i0)].x, 0, NL[idw(r.i0)].z]);
      else b.quad(q, c, a, a, 'violett', [0.6, 1, 0.8, 0.8], [-NL[idw(r.i0)].x, 0, -NL[idw(r.i0)].z]);
    }
    b.quad(V(e, r.o1, 0), V(e, r.o1, r.h), V(e, r.o0, r.h), V(e, r.o0, 0), 'nacht', [0.6, 1, 1, 0.6]);
    const lip = at(r.i0 + e, mid, r.h - 0.05 + TRACK.floor(r.i0 + e - 1, mid));
    b.box(lip.x, lip.y, lip.z, [r.o1 - r.o0 + 0.2, 0.2, 0.34], yawAt(r.i0 + e), 'laterne');
    for (const o of [r.o0 - 0.35, r.o1 + 0.35]) {
      const q = at(r.i0 + e - 1, o, TRACK.floor(r.i0 + e - 1, o));
      b.box(q.x, q.y, q.z, [0.4, r.h + 1, 0.4], yawAt(r.i0 + e), 'messing');
      b.box(q.x, q.y + r.h + 1, q.z, [0.62, 0.62, 0.62], yawAt(r.i0 + e) + 0.785, 'laterne');
      if (!r.moon) addLamp(q.x, q.y + r.h + 1.2, q.z, '#ffb45a', 7, 0.7);
    }
  }
}

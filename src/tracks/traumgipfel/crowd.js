// ---------- Traumgipfel: stands full of fans, giant fans between them ----------
// A stand is the model "tribuene" (four ranks, 19.2 m) plus one block of the shared fan figures (world/crowd_fans.js).
const GIANTS = [];
function standAt(i, s, o, y = null) {
  const p = at(i, s * o);
  const n = NL[idw(i)];
  const out = v3(n.x * s, 0, n.z * s);
  const along = v3(out.z, 0, -out.x);
  const h = y === null ? EL[idw(i)] + 0.1 : y;
  PROPS.put('tribuene', p.x, h, p.z, Math.atan2(out.x, out.z));
  const M = new T.Matrix4().makeBasis(along, v3(0, 1, 0), out);
  M.setPosition(p.x - out.x * 0.18, h, p.z - out.z * 0.18);
  CROWD.pieces.push({ M, a: CROWD.pieces.length % 3, x: p.x + out.x * 4.8, z: p.z + out.z * 4.8 });
  take(p.x + out.x * 5, p.z + out.z * 5, 11);
}
// giant fan: body and two arms, waves when riders come (figures.js moves them)
function giantAt(kind, i, s, o, size = 1, y = null) {
  const p = at(i, s * o);
  GIANTS.push({
    kind,
    x: p.x,
    y: y === null ? EL[idw(i)] - 0.4 : LAND.h(p.x, p.z) + y,
    z: p.z,
    yaw: faceRoad(i, s),
    size,
    ph: GIANTS.length * 1.7,
    ex: 0
  });
  take(p.x, p.z, 6 * size);
}
// festival straight: rows on both sides, a giant after every third stand; the lake stays visible on the left behind the
// finish
{
  const kinds = ['baer', 'eule', 'katze', 'frosch'];
  const step = 33;
  let k = 0;
  for (const s of [-1, 1]) {
    for (let j = 0, i = 5222 - N; i < 206; j++) {
      if (Math.abs(i) < 14) {
        i = 20;
        continue;
      } // room for the arch
      if (j % 4 === 3) {
        giantAt(kinds[k++ % 4], i - 3, s, WALL + 10.5, 1);
        i += 22;
        continue;
      }
      if (s > 0 && i > 96) {
        i += step;
        continue;
      }
      standAt(i, s, WALL + 3.4);
      i += step;
    }
  }
  // castle, village, last bend, ice field
  for (const [i, s] of [
    [2418, -1],
    [2452, -1],
    [2716, -1],
    [2748, -1],
    [4488, 1],
    [4522, 1],
    [4996, -1],
    [5196, 1],
    [2098, -1],
    [2132, -1]
  ])
    if (!TUN[i]) standAt(i, s, WL[i] + 3.2, EL[i] - 0.3);
  giantAt('katze', 2500, 1, WL[2500] + 17, 1.35, -1);
  giantAt('baer', 2590, -1, WL[2590] + 13, 1.3, -1);
  giantAt('frosch', 620, -1, WL[620] + 13, 1.15, -1);
  giantAt('eule', 1400, 1, WL[1400] + 14, 1.25, -1);
  giantAt('baer', 1720, -1, WL[1720] + 13, 1.25, -1);
  giantAt('frosch', 4600, 1, WL[4600] + 12, 1.15, -1);
  giantAt('eule', 4980, 1, WL[4980] + 16, 1.3, -1);
  giantAt('katze', 350, -1, WL[350] + 14, 1.2, -1);
}

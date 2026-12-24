// ---------- track geometry shared by every track: the arrays every other package reads ----------
// PTS comes from src/tracks/<id>/points.js. W = half road width, KB = kerb, GRS = shoulder, WALL = usual wall distance.
// Per point: P position, TG direction, NL side vector (+ = driver's left), L distance from the start line, EL height,
// CURV curvature.
// WL (half width of the usable ground), WF (visible wall face), TUN (tunnel), ELV (raised part) are filled in by
// tracks/<id>/layout.js.
const N = PTS.length;
const W = 12;
const KB = 2.2;
const GRS = 5;
const WALL = W + KB + GRS;
const P = [];
const TG = [];
const NL = [];
const L = [0];
const EL = [];
const WL = [];
const TUN = [];
const CURV = [];
const ELV = [];
for (let i = 0; i < N; i++) {
  P.push(v3(PTS[i][0], 0, PTS[i][1]));
  EL.push(Math.max(0, PTS[i][2]));
}
for (let i = 0; i < N; i++) {
  const a = P[(i - 1 + N) % N];
  const b = P[(i + 1) % N];
  const t = b.clone().sub(a).normalize();
  TG.push(t);
  NL.push(v3(t.z, 0, -t.x));
  if (i) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
}
const LEN = L[N - 1] + P[N - 1].distanceTo(P[0]);
const idw = i => ((i % N) + N) % N;
for (let i = 0; i < N; i++) {
  const a = TG[idw(i - 6)];
  const b = TG[idw(i + 6)];
  CURV.push((a.x * b.z - a.z * b.x) / 7.2);
}
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
// 0 to 1 with a soft start and end
const sm = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const at = (i, o, y = 0) => {
  i = idw(Math.round(i));
  const p = P[i];
  const n = NL[i];
  return v3(p.x + n.x * o, y + EL[i], p.z + n.z * o);
}; // o>0 = driver's left
const yawAt = i => {
  const t = TG[idw(Math.round(i))];
  return Math.atan2(t.x, t.z);
};

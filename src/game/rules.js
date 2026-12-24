// ---------- game: shared rules for all twelve riders ----------
const LAPS = TRACK.laps;
const big = $('big');
let resT = 0;
let PAUSED = false;
const fmt = t => {
  const m = (t / 60) | 0;
  const s = t % 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};
function shout(t) {
  big.textContent = t;
  big.classList.remove('on');
  void big.offsetWidth;
  big.classList.add('on');
}
// The race speaks through sparks, sounds and animations, not through texts. Only two things are written out:
// the small tag "Letzte Runde" at the top edge and note() (30-FPS hint).
const lapB = $('lapB');
function lapBanner(n) {
  if (n < LAPS) return;
  lapB.className = '';
  void lapB.offsetWidth;
  lapB.className = 'on';
}
function note(text, colour, seconds) {
  const m = $('msg');
  m.textContent = text;
  m.style.color = colour;
  m.classList.add('on');
  clearTimeout(note.t);
  note.t = setTimeout(() => m.classList.remove('on'), seconds * 1000);
}
function nearestXZ(x, z, h) {
  let bi = h;
  let bd = 1e9;
  for (let d = -40; d <= 40; d++) {
    const i = (h + d + N) % N;
    const dx = P[i].x - x;
    const dz = P[i].z - z;
    const q = dx * dx + dz * dz;
    if (q < bd) {
      bd = q;
      bi = i;
    }
  }
  return bi;
}
const nearest = r => nearestXZ(r.x, r.z, r.idx);
const wrap = a => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
const latOf = r => {
  const p = P[r.idx];
  const n = NL[r.idx];
  return (r.x - p.x) * n.x + (r.z - p.z) * n.z;
};
// height of the road surface (ramps and banked bends included) at a place in the world; hint = a track point nearby
const roadY = (x, z, hint) => {
  const idx = nearestXZ(x, z, hint);
  return EL[idx] + rampH(idx, latOf({ x, z, idx }));
};
const progOf = r => (r.lap - 1) * LEN + L[r.idx] - (r.idx > N / 2 && !r.cp ? LEN : 0);
const prot = r => r.cap > 0;
// best total time, one entry per track (the Kronenring keeps its old key)
const BEST_KEY = TRACK.id === 'kronenring' ? 'turboArenaBest2' : 'ta_best_' + TRACK.id;
let bestTot = null;
try {
  bestTot = +localStorage.getItem(BEST_KEY) || null;
} catch (e) {}

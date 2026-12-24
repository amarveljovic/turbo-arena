// ---------- road surface: ramps (every track) plus what the track package adds ----------
// ramps: {i0, len, o0..o1, h}; a ramp is a wedge with a clean, lit edge. Heights are metres above EL[i].
function rampH(i, lat) {
  i = idw(i);
  for (const r of SEC.ramps) {
    const d = idw(i - r.i0);
    if (d < r.len && lat > r.o0 && lat < r.o1) return (r.h * (d + 1)) / r.len;
  }
  return TRACK.floor(i, lat);
}
// just before an edge where a rider takes off: no drift hop, tricks count already
function nearLip(r) {
  for (const rm of SEC.ramps) {
    const d = idw(rm.i0 + rm.len - r.idx);
    if (d < 12) return true;
  }
  for (const l of SEC.lips) {
    if (idw(l.i - r.idx) < 12 && latOf(r) > l.o0) return true;
  }
  return false;
}

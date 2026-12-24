// ---------- small helpers of the driving model and the ground under the wheels ----------
// exact share of a smooth approach at rate k in dt: the same at every frame rate
const ek = (k, dt) => 1 - Math.exp(-k * dt);
const massOf = r => statsOf(r).gewicht;
// what the track has here (road, snow, ice), rain on the road (not for the one who called it) or a test ground; grass
// is blended in over the edge of the road. The grip off the road of a set (traktion) softens everything that is worse
// than the normal road.
// The values glide when the ground changes. One scratch object per racer, no garbage per step.
function surfOf(r, grass, able, dt) {
  const own = r.testSurf || TRACK.surface(r.idx);
  const here = UNTERGRUND[own === 'asphalt' && RACE.rain > 0 && RACE.rainBy !== r ? 'nass' : own];
  const now = r.su || (r.su = { ...UNTERGRUND.asphalt });
  const best = UNTERGRUND.asphalt;
  const earth = UNTERGRUND.erde;
  const soft = Math.max(0, 2 - able.traktion);
  const share = ek(UNTERGRUND_WECHSEL, dt);
  for (const k in best) {
    const v = here[k] + (earth[k] - here[k]) * grass;
    now[k] += (best[k] + (v - best[k]) * soft - now[k]) * share;
  }
  return now;
}

// slope of the road along the lap (+ = uphill, .07 = 7 m up on 100 m), taken over about 7 m so single points do not
// jerk
const SLOPE = Float32Array.from(P, (_, i) => {
  const a = idw(i - 6);
  const b = idw(i + 6);
  return (EL[b] - EL[a]) / ((L[b] - L[a] + LEN) % LEN);
});
// the slope a racer feels on his own way: along the road all of it, across it nothing, against the lap the other way
// round; nothing in the air
const climbOf = r =>
  r.ground ? SLOPE[r.idx] * Math.cos(r.vh - CAR.road) * (CAR.able.gewicht / GEWICHT.ref) ** GEWICHT.hang : 0;
// how much the banked road helps a turn to this side (+ = towards the lower side)
const bankHelp = (r, side) => (r.ground ? -Math.sign(side) * TRACK.bank(r.idx) : 0);

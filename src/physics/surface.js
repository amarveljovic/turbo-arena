// ---------- small helpers of the driving model and the ground under the wheels ----------
const ek=(k,dt)=>1-Math.exp(-k*dt);         // exact share of a smooth approach at rate k in dt: the same at every frame rate
const massOf=r=>statsOf(r).gewicht;
// road, rain (not for the one who called it) or a test ground; grass is blended in over the edge of the road. The grip off the road of a set
// (traktion) softens everything that is worse than the normal road. One scratch object per racer, no garbage per step.
function surfOf(r,grass,able){
  const now=r.su||(r.su={}),best=UNTERGRUND.asphalt,here=UNTERGRUND[r.testSurf||(RACE.rain>0&&RACE.rainBy!==r?'nass':'asphalt')],earth=UNTERGRUND.erde,soft=Math.max(0,2-able.traktion);
  for(const k in best){const v=here[k]+(earth[k]-here[k])*grass;now[k]=best[k]+(v-best[k])*soft}
  return now}

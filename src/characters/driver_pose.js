// ---------- what a rider does with his body: hands on the wheel or handlebar, leaning, looking, cheering, ducking, holding an item ----------
// Works on the skeleton of characters/rig.js; the numbers come from the racer (game state) and the springs of vehicles/motion.js.
const HAND={L:new T.Vector3(),R:new T.Vector3(),foot:new T.Vector3(),pole:new T.Vector3(),q:new T.Quaternion(),spot:new T.Vector3()};
const GRIP=84*Math.PI/180;                                   // hands at "quarter to three" on a steering wheel

// where a hand (side +1 = left, -1 = right) holds the wheel or handlebar, in the space of the vehicle body
function gripSpot(mount,side,steer,out){
  const L=mount.lenk,[cx,cy,cz]=L.c;
  if(L.art==='stange'){const a=steer*.42;return out.set(cx+side*L.R*Math.cos(a),cy,cz-side*L.R*Math.sin(a))}
  const a=GRIP*side+steer*1.5,t=L.neig*Math.PI/180,up=Math.cos(a)*L.R;
  return out.set(cx+Math.sin(a)*L.R,cy+up*Math.cos(t),cz+up*Math.sin(t))}
// the steering wheel or handlebar itself
function steerTurn(pivot,mount,steer){if(mount.lenk.art==='stange')pivot.rotation.y=steer*.42;else pivot.children[0].rotation.z=steer*1.5}

// m = model of the racer (racers/assemble.js), d = springs, f = face state
function driverPose(r,m,d,f,dt,t){
  const B=m.rider.bones,seat=m.seat,q=r.react,kart=m.kart;
  const steer=Math.max(-1,Math.min(1,d.st/d.mx)),fast=Math.min(1,Math.abs(r.spd)/MAX);
  const cheer=q&&q.k==='cheer'&&q.t>0?Math.sin(Math.min(1,1-q.t/.9)*Math.PI):0,duck=q&&q.k!=='cheer'&&q.t>0?Math.min(1,q.t/.5):0;
  const win=r.fin&&f.ex==='cheer'&&f.hold>0?Math.min(1,f.hold*2):0,sad=r.fin&&f.ex==='frown'&&f.hold>0?Math.min(1,f.hold*2):0;
  const stunt=r.trickT>0?Math.sin(Math.min(1,r.trickT/.42)*Math.PI):0,strike=r.ham>=0?Math.min(1,r.ham/.18):-1;
  d.boost+=((r.boost>0?1:0)-d.boost)*Math.min(1,dt*8);
  // item: raised beside the head while he has it, one swing of the arm when it is gone
  if(d.item&&!r.item&&RACE.go)d.swing=.45;d.item=r.item;if(d.swing>0)d.swing-=dt;
  const holding=m.holding&&!duck?1:0,swing=d.swing>0?1-d.swing/.45:0;
  d.raise+=(holding-d.raise)*Math.min(1,dt*9);

  // seat: nods with the throttle, turns a little with the wheel, bounces with joy; the lean itself comes from the spine
  seat.position.y=m.mount.sitz[1]+Math.abs(Math.sin(t*9))*.05*win;seat.rotation.set(d.nod,-d.st*.18,d.sway+Math.sin(t*9)*.05*win);
  const lean=d.ln*(kart?1.3:.9)+Math.sin(t*2.3+r.id)*.01*fast,nod=.1-.2*d.boost-.12*win+.1*duck+.16*sad+(kart?0:.1+.12*fast);
  for(const [n,k] of driverPose.spine)RIG.turn(B[n],nod*k,-steer*.12*k,-lean*k);
  // head: looks along the bend and stays upright while the body leans; shakes sadly after a bad finish, breathes while standing
  const hx=.04*d.boost-.18*win+Math.sin(t*2.6+r.id*1.7)*.02*(1-fast),hy=d.hd*.5+d.st*.18+Math.sin(t*8)*.35*sad,hz=d.ln*.8;
  RIG.turn(B.neck,hx*.35-nod*.25,hy*.4,hz*.4);RIG.turn(B.Head,hx*.65-nod*.45,hy*.6,hz*.6);

  // hands: on the grips, or up (cheer), pulled in (hit), one swing (item gone), item held up beside the head
  HAND.q.copy(seat.quaternion).invert();
  const up=Math.max(cheer*.85,win,stunt*.95),A=m.rider.arm;
  for(const side of [1,-1]){
    const p=gripSpot(m.mount,side,steer,side>0?HAND.L:HAND.R).sub(seat.position).applyQuaternion(HAND.q);
    if(up>0)p.lerp(HAND.spot.set(side*(A.x+A.len*(m.rider.toy?.55:.3)),A.y+A.len*(m.rider.toy?.7:.86)+Math.sin(t*17+side)*.04*up,A.z+(m.rider.toy?.16:.06)),Math.min(1,up));
    if(side<0&&d.raise>.01)p.lerp(HAND.spot.set(-A.x-A.len*.34,A.y+A.len*.52,A.z+A.len*.32),d.raise);
    if(side<0&&swing>0)p.lerp(HAND.spot.set(-.08,A.y+.02,A.z+A.len*.95),Math.sin(swing*Math.PI)*.95);
    if(side<0&&strike>=0)p.set(-A.x*(1-.6*strike),A.y+A.len*(.7-.95*strike),A.z+A.len*(-.1+.95*strike));   // hammer: from behind the head down to the front
    if(duck>0)p.lerp(HAND.spot.set(side*.16,A.y-.05,A.z+.24),duck*.8);
    RIG.turn(side>0?B.LeftShoulder:B.RightShoulder,0,0,side*(up*.35+(side<0?d.raise*.22:0)));
    HAND.pole.set(side*.7,-.55,-.25);
    if(side>0)RIG.limb(B.LeftArm,B.LeftForeArm,B.LeftHand,p,HAND.pole);else RIG.limb(B.RightArm,B.RightForeArm,B.RightHand,p,HAND.pole)}
  m.hold.position.copy(HAND.R);

  // feet: on the pedals (right = gas) or foot rests, knees up and a bit out
  const [fx,fy,fz]=m.mount.fuss,P=seat.position;
  for(const side of [1,-1]){
    HAND.foot.set(side*fx,fy-P.y-(side<0&&r.gas&&kart?.03:0),fz-P.z);HAND.pole.set(side*.25,1,.3);
    const F=side>0?B.LeftFoot:B.RightFoot;
    if(side>0)RIG.limb(B.LeftUpLeg,B.LeftLeg,F,HAND.foot,HAND.pole);else RIG.limb(B.RightUpLeg,B.RightLeg,F,HAND.foot,HAND.pole);
    RIG.level(F,m.rider.toe)}
  steerTurn(m.steer,m.mount,steer)}
driverPose.spine=[['Spine02',.3],['Spine01',.35],['Spine',.35]];

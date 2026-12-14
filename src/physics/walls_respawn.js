// v20.6: how far the vehicle's middle may go to each side here: the drawn wall face minus half its width, and a step up beside
// it (upper rampart line, side of a ramp) counts as a wall for the vehicle's SIDE, not only for its middle
const WLIM=[0,0],stepUp=(i,j,l,y)=>rampH(i,l)>y||rampH(j,l)>y;
function wallLim(r,i,lat){const hw=r.hw||.95,lim=WF[i]-hw;let hi=lim,lo=-lim;
  if(openEdge(i)){WLIM[0]=-EDGE.face-3;WLIM[1]=EDGE.face+3;return WLIM}   // v24.9 open edge: no wall line, the posts are solid (edgePush) and the middle past the post line falls
  const j=idw(i+1),y=r.y+.6; // this and the next point: the nose reaches past the point's border
  if(rampH(i,lat)<=y)for(const s of[1,-1]){const e=lat+s*hw;if(stepUp(i,j,e,y)){let a=lat,b=e;for(let k=0;k<7;k++){const m=(a+b)/2;if(stepUp(i,j,m,y))b=m;else a=m}
    if(s>0)hi=Math.min(hi,a-hw);else lo=Math.max(lo,a+hw)}}
  WLIM[0]=lo;WLIM[1]=hi;return WLIM}
// after a shove from another rider: back inside the walls at once (the bridge's open edge stays open)
function wallKeep(r){if(r.fall||r.fin)return;const i=r.idx=nearest(r);if(openEdge(i)){edgePush(r);return}const p=P[i],n=NL[i],lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z,lo=wallLim(r,i,lat)[0],hi=WLIM[1],t=lat>hi?hi:lat<lo?lo:lat;
  if(t!==lat){r.x+=n.x*(t-lat);r.z+=n.z*(t-lat)}}
function startFall(r){if(r.fall||r.fin)return;
  r.fall=true;r.fallT=0;r.fvx=Math.sin(r.vh)*r.spd;r.fvz=Math.cos(r.vh)*r.spd;r.fside=0;
  // v24.9 over the open edge: it leaves the deck sideways (4-6 m/s outwards, less along the bridge: it tips over the edge, it does not fly into the towers), so it never slides along the posts
  if(openEdge(r.idx)){const n=NL[r.idx],t=TG[r.idx],sd=Math.sign(latOf(r))||1,a=(r.fvx*t.x+r.fvz*t.z)*.6,l=sd*Math.max(4,Math.min(6,sd*(r.fvx*n.x+r.fvz*n.z)));r.fvx=t.x*a+n.x*l;r.fvz=t.z*a+n.z*l;r.fside=sd}r.ground=false;r.air=false;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;r.cap=0;r.falls=(r.falls||0)+1;r.resc=null;guardCall(r);
  if(r.me){flash('Absturz!','#ff9a7a');if(window.__fallLog)window.__fallLog.push(['fall',RACE.t,r.idx])}}
function respawn(r){if(!r.fall)return;const tg=r.resc||rsTarget(r),i=tg.i,lat=tg.lat,p=tg.p;r.resc=null;
  Object.assign(r,{fall:false,fallT:0,x:p.x,z:p.z,idx:i,ey:EL[i],y:rampH(i,lat),vy:0,ground:true,air:false,slip:0,yr:0,steer:0,spd:6,dDir:0,dT:0,pick:false,stun:0,spinA:0,recover:1.6,pLat:undefined,rampV:0,trick:false,prevDrift:true,land:.22,landK:.11});
  r.fside=0;r.vh=r.h=yawAt(i);r.respawns=(r.respawns||0)+1;if(r.me||dist2(r,st)<900)sfx('land');if(r.me){flash('Kronenwächter: zurück auf der Strecke!','#9ff3ff');if(window.__fallLog)window.__fallLog.push(['respawn',RACE.t,i,+lat.toFixed(2)])}}
// v24.9: solid things at the open edge of the bell bridge (EDGE.obs: posts, parapet ends, bell towers). The vehicle is two circles
// (nose and tail, CONT) against boxes (and round towers) in track coordinates. It is pushed out along the nearest face in small steps (no snap); the part
// of the motion into the face is taken away: while driving the travel direction turns along it (like the wall), while falling the
// fall velocity loses that part. Returns true when it touched something.
function edgePush(r){const i=r.idx;if(idw(i-SEC.bridge0+20)>SEC.bridge1-SEC.bridge0+40)return false;
  const p=P[i],n=NL[i],t=TG[i],dx=r.x-p.x,dz=r.z-p.z,sK=dx*t.x+dz*t.z,lat=dx*n.x+dz*n.z,hx=Math.sin(r.h),hz=Math.cos(r.h),fa=hx*t.x+hz*t.z,fl=hx*n.x+hz*n.z;
  let ps=0,pl=0,hit=false,fw=0,bw=0,lq=0,sg=0;
  for(const o of EDGE.obs){const sd=L[o.i]+(o.ds||0)-L[i];if(Math.abs(sd)>(o.cr?o.cr+3:14)||r.y+1.3<o.y0||r.y>o.y1)continue;
    for(const c of[-1,1]){const cs=sK+ps+c*CONT.o*fa-sd,cl=lat+pl+c*CONT.o*fl;let es,el,d;
      if(o.cr){const b=cl-o.o,dd=Math.hypot(cs,b)||1e-4;es=cs/dd;el=b/dd;d=dd-o.cr}   // round tower: distance to its wall
      else{const qs=Math.max(-o.hs,Math.min(o.hs,cs)),ql=Math.max(o.o-o.hl,Math.min(o.o+o.hl,cl));es=cs-qs;el=cl-ql;d=Math.hypot(es,el);
        if(d<1e-4){es=0;el=Math.abs(o.o)>Math.abs(cl)?-Math.sign(o.o):Math.sign(o.o)}else{es/=d;el/=d}}   // middle inside a box: out to the nearer side
      if(d>=CONT.r)continue;
      const k=CONT.r-d;ps+=es*k;pl+=el*k;hit=true;if(es>.3)fw=1;if(es<-.3)bw=1;
      if(!o.cr){const g=Math.sign(o.o),ao=Math.max(0,Math.abs(cs)-o.hs);lq=Math.max(lq,g*cl-(Math.abs(o.o)-o.hl-Math.sqrt(Math.max(0,CONT.r*CONT.r-ao*ao))));sg=g}}}
  if(!hit)return false;
  if(fw&&bw&&sg){ps=0;pl=-sg*lq}   // wedged between two posts (the gap is shorter than the vehicle): out sideways onto the deck
  const L2=Math.hypot(ps,pl),ns=ps/L2,nl=pl/L2,wx=t.x*ns+n.x*nl,wz=t.z*ns+n.z*nl;const px=t.x*ps+n.x*pl,pz=t.z*ps+n.z*pl;r.x+=px;r.z+=pz;r.postHit=1;
  if(!r.fall){r.vox=(r.vox||0)-px;r.voz=(r.voz||0)-pz}   // the drawn vehicle glides out (like a contact push), no snap
  if(r.fall){const vn=r.fvx*wx+r.fvz*wz;if(vn<0){r.fvx-=vn*wx;r.fvz-=vn*wz}return true}
  const vx=Math.sin(r.vh),vz=Math.cos(r.vh),vn=vx*wx+vz*wz;
  if(vn<0){// along the face (the side nearer to the way it was going; head-on: the way of the track), turned off it a little like the wall
    let tx=vx-vn*wx,tz=vz-vn*wz;const tl=Math.hypot(tx,tz);if(tl<.2){const sg=Math.sign(t.x*-wz+t.z*wx)||1;tx=-wz*sg;tz=wx*sg}else{tx/=tl;tz/=tl}
    const dfl=Math.min(WAND.abprall,Math.asin(Math.min(1,-vn))*.2),nx=tx*Math.cos(dfl)+wx*Math.sin(dfl),nz=tz*Math.cos(dfl)+wz*Math.sin(dfl),dv=wrap(Math.atan2(nx,nz)-r.vh);r.vh+=dv;r.h+=dv;r.voh=(r.voh||0)-dv*.85;
    if(r.hit<=0){const loss=Math.min(.45,WAND.verlust+WAND.verlustWinkel*-vn);r.spd*=1-loss;r.hit=.3;r.wallHit=(r.wallHit||0)+1;if(loss>.1&&r.me)sfx('bump')}}
  return true}

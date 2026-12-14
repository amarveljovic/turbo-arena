// v20.6: how far the vehicle's middle may go to each side here: the drawn wall face minus half its width, and a step up beside
// it (upper rampart line, side of a ramp) counts as a wall for the vehicle's SIDE, not only for its middle
const WLIM=[0,0],stepUp=(i,j,l,y)=>rampH(i,l)>y||rampH(j,l)>y;
function wallLim(r,i,lat){const hw=r.hw||.95,lim=WF[i]-hw;let hi=lim,lo=-lim;
  const j=idw(i+1),y=r.y+.6; // this and the next point: the nose reaches past the point's border
  if(rampH(i,lat)<=y)for(const s of[1,-1]){const e=lat+s*hw;if(stepUp(i,j,e,y)){let a=lat,b=e;for(let k=0;k<7;k++){const m=(a+b)/2;if(stepUp(i,j,m,y))b=m;else a=m}
    if(s>0)hi=Math.min(hi,a-hw);else lo=Math.max(lo,a+hw)}}
  WLIM[0]=lo;WLIM[1]=hi;return WLIM}
// after a shove from another rider: back inside the walls at once (the bridge's open edge stays open)
function wallKeep(r){if(r.fall||r.fin)return;const i=r.idx=nearest(r);if(openEdge(i))return;const p=P[i],n=NL[i],lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z,lo=wallLim(r,i,lat)[0],hi=WLIM[1],t=lat>hi?hi:lat<lo?lo:lat;
  if(t!==lat){r.x+=n.x*(t-lat);r.z+=n.z*(t-lat)}}
function startFall(r){if(r.fall||r.fin)return;
  r.fall=true;r.fallT=0;r.fvx=Math.sin(r.vh)*r.spd;r.fvz=Math.cos(r.vh)*r.spd;r.ground=false;r.air=false;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;r.cap=0;r.falls=(r.falls||0)+1;r.resc=null;guardCall(r);
  if(r.me){flash('Absturz!','#ff9a7a');if(window.__fallLog)window.__fallLog.push(['fall',RACE.t,r.idx])}}
function respawn(r){if(!r.fall)return;const tg=r.resc||rsTarget(r),i=tg.i,lat=tg.lat,p=tg.p;r.resc=null;
  Object.assign(r,{fall:false,fallT:0,x:p.x,z:p.z,idx:i,ey:EL[i],y:rampH(i,lat),vy:0,ground:true,air:false,slip:0,yr:0,steer:0,spd:6,dDir:0,dT:0,pick:false,stun:0,spinA:0,recover:1.6,pLat:undefined,rampV:0,trick:false,prevDrift:true,land:.22,landK:.11});
  r.vh=r.h=yawAt(i);r.respawns=(r.respawns||0)+1;if(r.me||dist2(r,st)<900)sfx('land');if(r.me){flash('Kronenwächter: zurück auf der Strecke!','#9ff3ff');if(window.__fallLog)window.__fallLog.push(['respawn',RACE.t,i,+lat.toFixed(2)])}}

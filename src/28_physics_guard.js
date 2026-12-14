// ---------- one rider's physics (identical values for everyone); called in fixed small steps ----------
// ---------- v16 Kronenwächter: own propeller robot (not one of the twelve). Countdown 3-2-1 above the grid from the race clock,
// then flies off upwards to the side; on a real fall it catches the rider, lifts him and sets him down on the right level,
// facing the way to drive (about 2 s), with a spring-in on landing. A small pool, so several falls at once work. ----------
const GUARD={list:[],cdG:null,catchT:.5};
function mkGuard(){const g=new T.Group(),b=new T.Group();g.add(b);
  const body=add(new T.SphereGeometry(.8,24,16),phys('#f4efe4',{roughness:.35}),b,0,0,0);body.scale.set(1,.86,.95);
  add(new T.TorusGeometry(.8,.09,8,28),fxM.gold,b,0,-.05,0).rotation.x=Math.PI/2;
  const vis=add(new T.SphereGeometry(.62,20,12,-1.1,2.2,.7,1.2),mat('#1b2a4a',{roughness:.15,metalness:.3}),b,0,.05,.22,false);
  [-.2,.2].forEach(x=>add(new T.SphereGeometry(.09,10,8),glow('#7ff6ff',2),b,x,.12,.8,false));
  const cr=mkCrownM(1.15);cr.position.set(0,.8,0);b.add(cr);if(MSH.guard){b.children.forEach(o=>o.visible=false);b.add(mshFit('guard',2.1,false))}
  const rot=[];[-1,1].forEach(s=>{add(new T.CylinderGeometry(.06,.06,1,8),fxM.iron,b,s*1.15,.25,0).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.14,.18,.3,12),fxM.iron,b,s*1.7,.35,0);
    const rr=new T.Group();rr.position.set(s*1.7,.55,0);b.add(rr);for(let k=0;k<3;k++){const bl=add(new T.BoxGeometry(1.3,.04,.22),fxM.rotor,rr,0,0,0,false);bl.rotation.y=k*2.094;bl.position.set(Math.cos(k*2.094)*.55,0,-Math.sin(k*2.094)*.55)}rot.push(rr)});
  const claws=[-1,1].map(s=>{const c=add(new T.TorusGeometry(.35,.06,6,14,Math.PI),fxM.gold,b,s*.32,-.85,0);c.rotation.set(0,Math.PI/2,Math.PI);return c});
  const lamps=[];const pan=add(new T.BoxGeometry(1.9,.62,.14),mat('#1b2a4a',{roughness:.5}),b,0,-1.35,0);[-.6,0,.6].forEach(x=>lamps.push(add(new T.SphereGeometry(.2,12,8),new T.MeshStandardMaterial({color:'#3a2020',emissive:'#ff2020',emissiveIntensity:0}),b,x,-1.35,.12,false)));
  [pan,...lamps].forEach(o=>o.visible=false);g.visible=false;S.add(g);return {g,b,rot,claws,lamps,pan,r:null,rel:-1,from:new T.Vector3(),to:new T.Vector3()}}
function guardInit(){if(!GUARD.list.length)for(let k=0;k<3;k++)GUARD.list.push(mkGuard());GUARD.cdG=GUARD.list[0]}
// where the rider is set down: the last safe track point (right level: bridge or road below), a little back, towards the middle
function rsTarget(r){let i=r.safeI??r.idx;if(i>=8)i-=6;const lat=Math.max(-7,Math.min(7,(r.safeLat??0)*.6));return {i,lat,p:at(i,lat),y:rampH(i,lat)}}
function guardTick(dt,t){if(!GUARD.list.length)return;
  // countdown: hovers over the grid in front of the last rows, numbers on its lamps come from RACE.cd
  const G=GUARD.cdG,gi=GRID[PLAYER_SLOT][0]+14;if(!RACE.wait&&(!RACE.go||RACE.t<2.2)){const g=G.g,base=at(gi,0,4.4),yw=yawAt(gi)+Math.PI;G.r=G.r||'cd';g.scale.setScalar(1.35);
    if(!RACE.go){g.position.set(base.x,base.y+Math.sin(t*2.2)*.15,base.z);g.rotation.y=yw;const c=Math.ceil(RACE.cd),n=c>3?0:4-c;G.lamps.forEach((l,k)=>{l.material.emissiveIntensity=k<n?2.4:0;l.material.emissive.set('#ff2020')})}
    else{const k=Math.min(1,RACE.t/2),e=k*k;g.position.set(base.x+Math.sin(yw-1.2)*e*40,base.y+e*26,base.z+Math.cos(yw-1.2)*e*40);g.rotation.y=yw+e*1.2;G.lamps.forEach(l=>{l.material.emissive.set('#20ff50');l.material.emissiveIntensity=2.4})}
    g.visible=true;G.pan.visible=true;G.lamps.forEach(l=>l.visible=true);G.b.rotation.z=Math.sin(t*1.7)*.06}
  else if(G.r==='cd'){G.r=null;G.g.visible=false;G.g.scale.setScalar(1);G.pan.visible=false;G.lamps.forEach(l=>l.visible=false)}
  for(const q of GUARD.list){q.rot.forEach((rr,k)=>rr.rotation.y+=dt*(k?-38:38));if(!q.r||q.r==='cd')continue;const r=q.r;
    if(r.fall){const ft=r.fallT,hp=v3(r.x+(r.vox||0),r.ey+r.y+2.25,r.z+(r.voz||0));
      if(ft<GUARD.catchT){const k=ft/GUARD.catchT,e=1-(1-k)*(1-k);q.g.position.copy(q.from).lerp(hp,e)}else q.g.position.copy(hp);
      q.g.rotation.y=r.h;q.b.rotation.x=ft<GUARD.catchT?.35:Math.sin(t*6)*.05;q.claws.forEach((c,k)=>c.rotation.z=Math.PI+(ft<GUARD.catchT?.5:0)*(k?1:-1));q.g.visible=true}
    else{if(q.rel<0){q.rel=0;q.to.copy(q.g.position)}q.rel+=dt;const e=q.rel*q.rel;q.g.position.set(q.to.x,q.to.y+e*14,q.to.z);q.b.rotation.x=-.3;if(q.rel>1.3){q.g.visible=false;q.r=null}}}}
function guardCall(r){const q=GUARD.list.find(x=>!x.r)||GUARD.list.find(x=>x.r&&x.r!=='cd'&&!x.r.fall);if(!q)return;q.r=r;q.rel=-1;q.from.set(r.x+Math.sin(r.vh)*12,r.ey+r.y+10,r.z+Math.cos(r.vh)*12);q.g.position.copy(q.from);q.g.visible=true}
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
function drive(r,dt,c){let sIn=c.steer,drift=c.drift,gas=c.gas;const rs=statsOf(r);let mulTop=rs.tempo;const hadBoost=r.boost>0;
  if(r.fall){r.fallT+=dt;
    if(r.fallT<GUARD.catchT){r.vy-=FAHR.schwerkraft*dt;r.y+=r.vy*dt;r.x+=r.fvx*dt;r.z+=r.fvz*dt;r.fvx*=1-dt*5;r.fvz*=1-dt*5;r.spinA+=dt*4}
    else{if(!r.resc){const tg=rsTarget(r);r.resc=Object.assign(tg,{x0:r.x,z0:r.z,y0:r.ey+r.y,h0:r.h+r.spinA,h1:yawAt(tg.i)});r.spinA=0}
      const q=r.resc,k=Math.min(1,(r.fallT-GUARD.catchT)/(RESPAWN_T-GUARD.catchT)),e0=Math.max(0,Math.min(1,(k-.3)/.7)),e=e0*e0*(3-2*e0),gy=EL[q.i]+q.y,lift=Math.sin(Math.min(1,k*3.3)*Math.PI*.5)*(Math.max(q.y0,gy)+3.2-q.y0);   // v24.7: first up (clear of parapets and towers), then across to the rescue point
      r.x=q.x0+(q.p.x-q.x0)*e;r.z=q.z0+(q.p.z-q.z0)*e;r.y=(k<.8?q.y0+lift:(q.y0+lift)+((gy+.05)-(q.y0+lift))*((k-.8)/.2))-r.ey;r.h=r.vh=q.h0+wrap(q.h1-q.h0)*e;r.vy=0}if(!r.fin){r.lapT+=dt;r.tot+=dt}if(r.fallT>=RESPAWN_T)respawn(r);return}
  if(r.stun>0){r.stun-=dt;sIn=0;drift=false;gas=false;const ty=r.stunType;
    if(ty==='slip'){r.spinA+=dt*13;r.spd=Math.max(9,r.spd-26*dt);const n=NL[r.idx];r.x+=n.x*r.slideDir*3.2*dt;r.z+=n.z*r.slideDir*3.2*dt}
    else if(ty==='mine'||ty==='drone'){r.spd=Math.max(.8,r.spd-95*dt);r.spinA+=dt*9}
    else if(ty==='zap')r.spd=Math.max(MAX*.35,r.spd-55*dt);
    else if(ty==='tumble'){r.spd=Math.max(MAX*.5,r.spd-45*dt);r.spinA+=dt*9}
    else if(ty==='ball'){r.spd=Math.max(MAX*.3,r.spd-70*dt);r.spinA+=dt*11}
    if(r.stun<=0){r.recover=1.2;r.spinA=0}}
  else if(r.recover>0)r.recover-=dt;
  if(r.hitProt>0)r.hitProt-=dt;
  // v16 item states: protection timers, curse (heavier, -8 %), hourglass (-25 %), mirror beetle (steering swapped; three hard
  // steering changes shake it off), horn push (glides sideways), rain (everyone but the caster has less grip)
  if(r.decoy>0)r.decoy-=dt;
  if(r.curse>0){r.curse-=dt;mulTop*=.92}
  if(r.invert>0){r.invert-=dt;const s=Math.abs(sIn)>.6?Math.sign(sIn):0;if(s&&s!==r.invS){r.invS=s;if(++r.invN>=4){r.invert=0;if(r.me)flash('Käfer abgeschüttelt!','#9ff3e0')}}sIn=-sIn}
  if(r.cap>0){r.cap-=dt;mulTop*=1.65;drift=false;gas=true;const tp=at(r.idx+30,0);sIn=Math.max(-1,Math.min(1,wrap(Math.atan2(tp.x-r.x,tp.z-r.z)-r.vh)*3));r.boost=Math.max(r.boost,.05);r.bMul=1;
    if(r.cap<=0){r.capBlend=.6;r.boost=.6;r.bMul=1.15;r.vh=yawAt(r.idx);r.slip=0;r.yr=0;r.model.B.visible=true;if(r.comet)r.comet.visible=false;r.hitBy.clear()}}
  else if(r.capBlend>0){r.capBlend-=dt;const tp=at(r.idx+30,latOf(r)),auto=Math.max(-1,Math.min(1,wrap(Math.atan2(tp.x-r.x,tp.z-r.z)-r.vh)*3)),k=Math.max(0,r.capBlend/.6);sIn=auto*k+sIn*(1-k)}
  if(r.fin){const j=(r.idx+16)%N,e=wrap(Math.atan2(P[j].x-r.x,P[j].z-r.z)-r.vh);sIn=Math.max(-1,Math.min(1,e*3));drift=false;gas=true}
  else{r.lapT+=dt;r.tot+=dt}
  r.gas=gas;
  // input to the wheels: turning in ~40 ms, back to the middle a little softer (v23); a reversal counts as turning in
  r.steer+=(sIn-r.steer)*ek(Math.abs(sIn)<Math.abs(r.steer)&&sIn*r.steer>=0?FAHR.lenkZurueck:FAHR.lenkGlaett,dt);
  r.idx=nearest(r);let p=P[r.idx],n=NL[r.idx];r.ey=EL[r.idx];
  let lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z;
  if(drift&&!r.prevDrift&&r.ground&&r.spd>8&&!nearLip(r)){r.vy=FAHR.hop;r.ground=false;r.air=false;r.dDir=0;r.dT=0;r.pick=true;r.pickT=0;r.pickA=0}
  // trick: a fresh drift tap or a small phone flick in the take-off window; one per jump
  if(c.trick||(drift&&!r.prevDrift))r.trickBuf=.22;else if(r.trickBuf>0)r.trickBuf-=dt;
  if(r.trickBuf>0&&r.air&&!r.trick&&r.airT<.6){r.trick=true;r.trickT=0;r.trickBuf=0;if(r.me)sfx('swing')}
  if(r.pick){if(!drift)r.pick=false;else{r.pickA=(r.pickA||0)+dt;if(r.ground)r.pickT+=dt;if(Math.abs(r.steer)>.25&&r.spd>8&&r.pickA>.07){r.dDir=Math.sign(r.steer);r.dk=null;r.pick=false;r.lvlPrev=0;r.pickA=0}else if(r.pickT>.28){r.pick=false;r.pickA=0}}}
  const lvl=r.dT>=LV[2]?3:r.dT>=LV[1]?2:r.dT>=LV[0]?1:0;r.lvl=r.dDir?lvl:0;
  if(r.dDir&&lvl>r.lvlPrev){if(r.me)beep([0,660,880,1175][lvl],.12,.05);r.lvlPrev=lvl}
  if(r.dDir&&(!drift||r.spd<6)){if(lvl&&!drift){const b=BOOST[lvl-1];r.boost=Math.max(r.boost,b[0]*rs.mini);r.bMul=b[1];r.bPush=b[2];r.bSoft=false;r.bCol=LVC[lvl-1];r.kick=Math.max(r.kick||0,.2+lvl*.06);if(r.me||dist2(r,st)<900){const hx=Math.sin(r.h),hz=Math.cos(r.h);for(let k=0;k<6+lvl*3;k++)emit(v3(r.x-hx*1.2,r.ey+r.y+.4,r.z-hz*1.2),k%3?LVC[lvl-1]:'#ffffff',v3(-hx*(4+Math.random()*5)+(Math.random()-.5)*4,1+Math.random()*3,-hz*(4+Math.random()*5)+(Math.random()-.5)*4),.35,.7,4,true)}if(r.me){flash(LVN[lvl-1]+' Drift-Turbo!',LVC[lvl-1]);sfx('turbo','d'+lvl)}}r.dDir=0;r.dT=0;r.ndT=FAHR.nachDriftZeit}
  if(!r.dDir)r.dT=0;if(r.ndT>0)r.ndT-=dt;
  r.prevDrift=drift;
  // boost pads
  if(r.padT>0)r.padT-=dt;else if(r.ground)for(const pd of SEC.pads){const d=idw(r.idx-pd.i+5);if(d<10&&Math.abs(lat-pd.o)<(pd.w||3.2)/2+.3&&Math.abs(r.y-rampH(pd.i,pd.o))<.5){if(r.boost<=.42){r.boost=.42;r.bMul=1.2;r.bSoft=true}r.bCol='#ff9a2f';r.padT=.6;r.kick=.15;if(r.me)sfx('pad');break}}
  // v15.1 grass: only where grass really lies (beside the road on the ground, not on the rampart, the bridges or in the tunnel);
  // the outer wheels touch it first, so the slowdown blends in over 1.6 m instead of starting at a hard line
  const gk=GRASS[r.idx]&&r.ground&&r.y<.05?Math.max(0,Math.min(1,(Math.abs(lat)-(W+KB-1))/FAHR.grasRand)):0,onGrass=gk>.5;r.grass=onGrass;r.gk=gk;
  const su=surfOf(r,gk,rs),m=rs.gewicht;
  const top=r.fin?20:Math.max(MAX*(r.boost>0?r.bMul:1),r.gems>=GEM.max?MAX*GEM.bonus:0)*mulTop*(r.boost<=0&&r.cap<=0?(1-FAHR.gras*gk*(2-rs.traktion))*su.tempo:1)*(r.dDir&&r.cap<=0?1-FAHR.driftTempo*(.3+.7*(r.kn||0)):1);
  if(r.boost>0){r.boost-=dt;if(r.spd<top*.97)r.spd+=(top*.97-r.spd)*ek(r.bSoft?6:r.bPush||16,dt);if(r.boost<=0){r.bSoft=false;r.bPush=0}}
  // v19 arcade speed: a strong push from standstill that fades softly into the top speed (no hard edge), gentle coasting, a real brake
  if(c.brake&&!r.dDir&&!r.fin)r.spd=Math.max(0,r.spd-FAHR.bremse*su.laengs*dt);
  else if(gas||r.dDir){if(r.spd<top){const x=1-r.spd/top;r.spd=Math.min(top,r.spd+(FAHR.antritt*rs.antritt*x+FAHR.antrittRest*Math.sqrt(x))*su.laengs*(r.air?FAHR.luftSchub:1)*dt)}else r.spd=Math.max(top,r.spd-(gk>0?FAHR.grasBremse:FAHR.ueberTempo)*dt)}
  else r.spd=Math.max(0,r.spd-FAHR.ausrollen*dt);
  if(!r.dDir&&r.ground&&r.cap<=0)r.spd=Math.max(0,r.spd-FAHR.kurvenBremse*r.steer*r.steer*Math.min(1,r.spd/MAX)*dt); // v19.1 grip turns cost a little
  // v23 steering and grip. Two angles: the path (r.vh, where the vehicle really goes) and the body (r.h = r.vh + r.slip).
  // The stick sets a yaw rate (r.yr, with inertia: lenkFolgt, a little slower for heavy riders). Normal driving: the BODY turns,
  // the path follows it with the side grip of the surface (gsl = grip lag, asphalt 30/s ≈ 3° at full lock, ice 4/s = real slide).
  // Drift: the path follows the drift radius, the body is set at the drift angle (dsl). After a drift the leftover angle
  // straightens out (driftErholung) and a share of it goes into the path (driftAusgang).
  if(r.slip===0){r.dsl=0;r.gsl=0}   // a reset from outside (respawn, capsule, moat)
  const sf=Math.min(1,r.spd/8),wk=(GEWICHT.ref/m)**GEWICHT.lenk;let tr,slipT=0;
  if(r.dDir){const same=r.steer*r.dDir;
    // the stick sets the radius continuously: into the bend = tighter, neutral = medium arc, against = long wide arc; the base direction stays
    // v13: the radius follows the stick linearly in curvature (1/R), so a small thumb movement always does a little: tight 36 m, neutral 80 m, wide 220 m
    const kc=same>=0?1/DR.mid+(1/DR.tight-1/DR.mid)*same:1/DR.mid+(1/DR.mid-1/DR.wide)*same;
    tr=r.dDir*Math.min(2.6,Math.max(r.spd,7)*kc)*sf*(.5+.5*su.drift);slipT=r.dDir*(FAHR.driftWinkel+FAHR.driftWinkelLenk*same);
    // counter-steer is felt at once: while the stick moves, the travel direction shifts a little with it (out when opening, in when closing); the radius then does the rest
    {const dkP=r.dk??same;r.dk=dkP+(same-dkP)*ek(13,dt);r.vh+=r.dDir*(r.dk-dkP)*DR.kick*sf}
    // v23 charge (units, see LADUNG): follows the curve actually driven (yaw rate per speed = 1/radius) and the speed; from the
    // hop on (not in a ramp jump), never while scraping a wall, and nothing extra past the last level
    if(!r.air){const k=Math.abs(r.yr)/Math.max(r.spd,1),kn=Math.max(0,Math.min(1,(k-1/250)/(1/DR.tight-1/250))),vf=Math.max(0,Math.min(1,(r.spd-LADUNG.tempoMin)/(LADUNG.tempoVoll-LADUNG.tempoMin)));r.kn=kn;
      r.dT=Math.min(LV[2]+1,r.dT+dt*60*vf*(LADUNG.proBild[0]+(LADUNG.proBild[1]-LADUNG.proBild[0])*kn)*(1+(rs.mini-1)*LADUNG.miniAnteil)*(r.hit>0?0:1))}}
  else tr=r.steer*FAHR.lenkKraft*rs.lenk*sf*(1-FAHR.lenkTempo*Math.min(r.cap>0?1:FAHR.lenkTempoMax,r.spd/MAX))*(r.cap>0?1.9:1)*su.lenk*(r.air?FAHR.luftLenk:1); // Turbo-Kapsel: its autopilot may turn harder (at 60 m/s it could not follow the rampart S and touched the wall)
  r.yr+=(tr-r.yr)*ek((r.dDir?FAHR.driftFolgt:FAHR.lenkFolgt)*wk,dt);
  if(r.dDir){if(r.gsl){r.dsl=(r.dsl||0)+r.gsl;r.gsl=0}
    r.vh+=r.yr*dt;r.dsl=(r.dsl||0)+(slipT-(r.dsl||0))*ek(FAHR.driftRutschFolgt*su.drift,dt)}
  else{if(r.dsl){const d=r.dsl*ek(FAHR.driftErholung,dt);r.dsl-=d;r.vh+=d*FAHR.driftAusgang;if(Math.abs(r.dsl)<1e-4)r.dsl=0}
    const g=(r.gsl||0)+r.yr*dt,tk=g*ek(su.seite*(r.ndT>0?FAHR.nachDriftGrip:1),dt);r.vh+=tk;r.gsl=Math.max(-FAHR.maxRutsch,Math.min(FAHR.maxRutsch,g-tk))}
  r.slip=(r.dsl||0)+(r.gsl||0);
  r.h=r.vh+r.slip;
  // v15.1: the player is never steered by the track. The heading pull near the edge and the drift glide limit below were an
  // invisible wall at the asphalt edge; they now only help the AI and the autopilots (Turbo-Kapsel, after the finish line).
  // The wall itself starts where it is drawn: lim = visible face minus half the vehicle's width.
  let th=Math.atan2(TG[r.idx].x,TG[r.idx].z),lim=WF[r.idx]-(r.hw||.95);const dirE=wrap(th-r.vh);
  if((!r.me||r.cap>0||r.capBlend>0||r.fin)&&Math.abs(dirE)<Math.PI/2){const side=Math.sign(lat)||1,latV=Math.sin(r.vh)*n.x+Math.cos(r.vh)*n.z,dist=lim-Math.abs(lat);
    if(side*latV>0&&dist<6){const k=Math.pow(1-Math.max(0,dist)/6,2)*(r.dDir?5:3.5);r.vh+=dirE*ek(k,dt);}

      // drifting at a shallow angle towards a wall: the closer, the less sideways speed is left, so a long wide drift runs along the edge instead of into it
      if(side*latV>0&&r.dDir&&Math.abs(dirE)<.5&&Math.abs(lat)<W+KB*.5){const out=side*Math.sin(wrap(r.vh-th))*r.spd,mx=Math.max(0,Math.min(dist-1.1,W+KB*.5-.5-Math.abs(lat)))*2.2;if(out>mx){const a=Math.asin(Math.min(1,mx/Math.max(r.spd,1)));r.vh=th+side*a}}}
  const fx=Math.sin(r.vh),fz=Math.cos(r.vh);
  r.x+=fx*r.spd*dt;r.z+=fz*r.spd*dt;
  // v20.6: the wall is checked at the point we moved to (in bends and where the road narrows the old point let the side through)
  {const ni=nearest(r);if(ni!==r.idx){r.idx=ni;p=P[ni];n=NL[ni];r.ey=EL[ni];th=Math.atan2(TG[ni].x,TG[ni].z);lim=WF[ni]-(r.hw||.95)}}
  lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z;
  const lo=wallLim(r,r.idx,lat)[0],hi=WLIM[1];
  if(Math.abs(lat)>lim&&openEdge(r.idx)&&r.y<.5){startFall(r);return}
  if(Math.abs(lat)>lim+3||!isFinite(r.x+r.z)){r.safeI=r.safeI??r.idx;const v=r.spd;startFall(r);respawn(r);r.spd=Math.max(r.spd,Math.min(v*.5,20));return} // v20.6 safety net: anything outside the world is put back on the track at once (no fall)
  if(lat>hi||lat<lo){const sd=lat>hi?1:-1,cc=(sd>0?hi:lo)-lat;r.x+=n.x*cc;r.z+=n.z*cc;
    // v15.1 wall contact: the travel direction turns along the wall with a small bounce away (the shown body follows within
    // ~0.1 s, so nothing snaps); speed loss grows with the angle of the hit; the player can steer away at once
    const lv=Math.sin(r.vh-th); // sideways part of the travel direction (+ = left); into the wall when it points to the wall's side
    if(lv*sd>0){const a=Math.asin(Math.min(1,Math.abs(lv))),dfl=Math.min(WAND.abprall,a*.2)*(GEWICHT.ref/m)**GEWICHT.wand,nv=Math.cos(r.vh-th)>=0?th-sd*dfl:th+Math.PI+sd*dfl,dv=wrap(nv-r.vh);r.vh+=dv;r.h+=dv;r.voh=(r.voh||0)-dv*.85;if(r.yr*Math.cos(r.vh-th)*sd>0)r.yr*=.5;
      if(r.hit<=0){const sa=Math.sin(Math.min(a,1.2)),loss=r.dDir?Math.min(.3,WAND.driftVerlust+WAND.driftWinkel*sa):Math.min(.45,WAND.verlust+WAND.verlustWinkel*sa);r.spd*=1-loss;r.hit=.3;r.wallHit=(r.wallHit||0)+1;if(loss>.06)bandeHit(r.x,r.z,Math.min(1,loss*4));
        if(loss>.1&&r.sparkCd<=RACE.t&&(r.me||dist2(r,st)<900)){r.sparkCd=RACE.t+.45;if(r.me)sfx('bump');for(let k=0;k<6;k++)emit(v3(r.x+n.x*sd*(r.hw||.95),r.ey+.7,r.z+n.z*sd*(r.hw||.95)),'#ffe9a0',v3((Math.random()-.5)*8,3+Math.random()*3,(Math.random()-.5)*8),.4,1)}}
      else r.spd=Math.max(0,r.spd-WAND.schleifen*dt)}}  // scraping along it costs a little more
  // a step up you can't drive onto is a wall (side of the upper line, far face of the gap)
  let fl=rampH(r.idx,lat);if(r.pLat===undefined){r.pLat=lat;r.px=r.x;r.pz=r.z;r.pIdx=r.idx}
  if(fl-r.y>.6){const flL=rampH(r.idx,r.pLat);
    if(flL-r.y<=.6){const cc=r.pLat-lat;r.x+=n.x*cc;r.z+=n.z*cc;lat=r.pLat;r.vh+=wrap(th-r.vh)*.2;fl=flL;if(r.hit<=0){r.spd*=.94;r.hit=.25}}
    else{r.x=r.px-fx*.45;r.z=r.pz-fz*.45;lat=r.pLat;fl=Math.min(rampH(r.pIdx,lat),rampH(idw(r.pIdx-2),lat));if(fl-r.y>.6)fl=-9;r.spd*=.25;r.boost=0}}
  r.hit-=dt;
  // fell into the moat: back onto the wall, facing the right way
  if(r.ground&&r.y<-1){r.pitT=(r.pitT||0)+dt;if(r.pitT>.3){const i=idw(DK.i0+DK.d+8),o=(DK.o0+DK.o1)/2,pp=at(i,o);r.x=pp.x;r.z=pp.z;r.idx=i;r.y=DK.h;r.vh=r.h=yawAt(i);r.slip=0;r.yr=0;r.spd=Math.max(16,r.spd*.4);r.dDir=0;r.dT=0;r.pick=false;r.pitT=0;r.recover=.8;lat=o;fl=DK.h;r.vy=0;if(r.me){flash('Zurück auf die Mauer','#9ff3ff');sfx('splat')}}}else r.pitT=0
  r.px=r.x;r.pz=r.z;r.pIdx=r.idx;r.pLat=lat;
  if(r.ground&&r.stun<=0&&Math.abs(lat)<W+KB-.5&&!inGap(r.idx,lat)&&r.y>-.5){r.safeI=r.idx;r.safeLat=lat}
  // vertical: ramps launch, hops and tricks land; heights are above the local road surface
  if(!r.ground){r.vy-=FAHR.schwerkraft*dt;r.y+=r.vy*dt;r.airT+=dt;
    if(r.y<=fl&&r.vy<=0){const hard=Math.min(1,-r.vy/9);r.y=fl;r.vy=0;r.ground=true;r.land=.16+.12*hard;r.landK=(.05+.09*hard)*(m/GEWICHT.ref)**GEWICHT.lande;if(r.air){if(r.me&&r.airT>.2)sfx('land');if(r.airT>.3&&(r.me||dist2(r,st)<900))landDust(r,hard);if(r.trick){if(r.boost<=.6){r.boost=.6;r.bMul=1.24;r.bSoft=true}r.bCol='#7ff6ff';r.kick=.25;if(r.me)sfx('turbo','land');if(r.me)flash('Landeboost!','#7ff6ff')}}r.air=false;r.trick=false}}
  else{// climb rate over the last rise of the floor: the floor rises in small steps per track point, so the rate of a single
    // physics step is either double or zero depending on where the step falls; measured this way every jump launches the same
    if(fl>=r.y-.02){const dy=fl-r.y;r.rampA=(r.rampA||0)+dt;if(dy>.002){r.rampV=dy/Math.max(r.rampA,1e-4);r.rampA=0}else if(r.rampA>.09)r.rampV=0;r.y=fl}else if(r.y-fl>.12&&(r.rampV>1||r.y-fl>FAHR.kleben||nearLip(r))){r.ground=false;r.air=true;r.airT=0;r.trick=false;r.vy=r.rampV>1?Math.min(9,r.rampV*.95+1.4):0;r.rampV=0}else r.y=fl}
  const pr=r.idx/N;if(pr>.4&&pr<.6)r.cp=true;
  if(!r.fin&&r.prevPr>.85&&pr<.15&&r.cp){r.laps.push(r.lapT);r.cp=false;r.lapT=0;if(r.lap>=LAPS)finish(r);else{r.lap++;if(r.me){lapBanner(r.lap);beep(r.lap>=LAPS?1320:990,.2)}}}
  if(r.prevPr<.15&&pr>.85)r.cp=false;
  if(r.me&&!RACE.fw&&r.lap===LAPS&&r.cp&&!r.fin&&r.idx>=FW.at[0]&&r.idx<FW.at[1]){RACE.fw=true;FW.fire()}   // v18: castle fireworks, once per race
  r.prevPr=pr;
  const near=r.me||dist2(r,st)<1600;
  // v16 drift charge: sparks come off the rear wheel contact (both rear wheels on cars, one on bikes), more and bigger as the
  // charge rises inside each level; Zapp's are electric (cyan-white). The release burst sits on the same frame as the push.
  if(r.dDir&&r.ground&&near&&(r.me||Math.random()<.35)){const hv=r.hv??r.h,hx=Math.sin(hv),hz=Math.cos(hv),sk=SKINS[r.name]||{},car=!!sk.car,el=r.name==='Zapp',rr=car?1.25:1.05,ch=Math.min(1,r.dT/LV[2]),nx=hz,nz=-hx,ws=car?[-.78,.78]:[0];
    for(const o of ws){const wx=r.x-hx*rr+nx*o*(r.hw||.95),wz=r.z-hz*rr+nz*o*(r.hw||.95);for(let k=0;k<(r.me?1+Math.round(ch*2):1);k++){const fm=r.spd*OPT.funkenMit-3;tmpV.set(fx*fm+(Math.random()-.5)*5,2+Math.random()*3*(.6+ch),fz*fm+(Math.random()-.5)*5);emit(v3(wx+(Math.random()-.5)*.3,r.ey+r.y+.12,wz),el&&Math.random()<.5?'#e8fbff':lvl?LVC[lvl-1]:'#fff7d0',tmpV,.28+ch*.12,(lvl?1+lvl*.22:.55)*(.8+ch*.4))}
      if(r.me&&lvl&&Math.random()<.35)emit(v3(wx,r.ey+r.y+.2,wz),el?'#bff6ff':LVC[lvl-1],v3(0,.4,0),.12,1.4+ch*1.2,0,true)}
    if(r.me&&!lvl&&Math.random()<.5)emit(v3(r.x-Math.sin(r.h)*1.1,r.ey+.3,r.z-Math.cos(r.h)*1.1),'#eef2f6',v3(fx*(r.spd*OPT.funkenMit-2)+(Math.random()-.5)*2,1+Math.random(),fz*(r.spd*OPT.funkenMit-2)+(Math.random()-.5)*2),.45,OPT.rauch*(1+Math.random()*.6),-1,false)}
  if(gk>.3&&r.ground&&r.spd>8&&(r.me?Math.random()<.2:near&&Math.random()<.03))emit(v3(r.x-fx*1.4+(Math.random()-.5),r.ey+.3,r.z-fz*1.4+(Math.random()-.5)),'#c8b48a',v3(-fx*2+(Math.random()-.5)*2,1+Math.random(),-fz*2+(Math.random()-.5)*2),.8,1.2+Math.random()*.6,-1,false); // v19 dust off the road
  if(onGrass&&r.me&&r.spd>12&&Math.random()<.5)emit(v3(r.x-fx*1.2,r.ey+.2,r.z-fz*1.2),Math.random()<.5?'#8fd14a':'#5f9e2e',v3((Math.random()-.5)*3,2+Math.random()*2,(Math.random()-.5)*3),.5,.5,9,false);
  if(!hadBoost&&r.boost>0)r.boostEdge=true}

const massOf=r=>statsOf(r).gewicht;   // v23: rider × vehicle × tyres (00_fahrwerte)
// v23 the ground under a rider: asphalt, wet (rain item, not for its caster), dirt (grass, blended in over the edge) or a test override;
// the rider's traction softens everything that is worse than asphalt. One scratch object per rider, no garbage per step.
function surfOf(r,gk,rs){const o=r.su||(r.su={}),A=UNTERGRUND.asphalt,B=UNTERGRUND[r.testSurf||(RACE.rain>0&&RACE.rainBy!==r?'nass':'asphalt')],E=UNTERGRUND.erde,t=2-rs.traktion;
  for(const k in A){const b=B[k]+(E[k]-B[k])*gk;o[k]=A[k]+(b-A[k])*Math.max(0,t)}return o}
function nearLip(r){for(const rm of SEC.ramps){const d=idw(rm.i0+rm.len-r.idx);if(d<12)return true}const d=idw(DK.i0+DK.c-r.idx);return d<12&&latOf(r)>DK.o0}
function playerCtl(){const sIn=inp.steer||((keys.ArrowLeft||keys.KeyA)?1:0)-((keys.ArrowRight||keys.KeyD)?1:0), drift=!!(inp.drift||keys.Space||keys.ShiftLeft||keys.KeyX), brake=!!(keys.ArrowDown||keys.KeyS||inp.brake),gas=!brake&&!!(inp.gas||drift||keys.ArrowUp||keys.KeyW||(AUTOGAS&&RACE.go));const trick=inp.trick;inp.trick=false;return{steer:sIn,drift,gas,brake,trick}}
const order=racers.map((_,i)=>i);
// incoming homing projectiles per rider: the one that arrives first, with exact time to impact
function incoming(){for(const r of racers)r.inc=null;
  for(const d of drones)if(d.phase==='final'){const r=d.target;if(!r.inc||d.t<r.inc.t)r.inc={type:'drone',t:d.t,p:d}}
  for(const b of balls)if(b.type==='rball'&&b.phase==='final'){const r=b.target;if(!r.inc||b.t<r.inc.t)r.inc={type:'rball',t:b.t,p:b}}
  for(const o of X16){if(o.phase!=='final')continue;const tt=o.k==='beetle'?o.ft:o.left??PRJ[o.k].fin;const r=o.target;if(tt>0&&(!r.inc||tt<r.inc.t))r.inc={type:o.k,t:tt,p:o}}}
const ek=(k,dt)=>1-Math.exp(-k*dt);   // exact share of a smooth approach at rate k in dt (frame-rate independent)
const PHYS={h:1/120,acc:0,a:1,max:12};
// drawing between the last two physics steps (only position and heading; everything else is drawn as it is)
function physLerp(on){const a=PHYS.a;if(a>=1)return;for(const r of racers){if(r.ix===undefined||r.fall)continue;
  if(on){if((r.x-r.ix)**2+(r.z-r.iz)**2>25){r.lerp=false;continue}r.lerp=true;r.sx=r.x;r.sz=r.z;r.sy=r.y;r.sh=r.h;r.svh=r.vh;
    r.x=r.ix+(r.x-r.ix)*a;r.z=r.iz+(r.z-r.iz)*a;r.y=r.iy+(r.y-r.iy)*a;r.h=r.ih+wrap(r.h-r.ih)*a;r.vh=r.ivh+wrap(r.vh-r.ivh)*a}
  else if(r.lerp){r.x=r.sx;r.z=r.sz;r.y=r.sy;r.h=r.sh;r.vh=r.svh;r.lerp=false}}}
function step(dt){const pc=playerCtl();
  if(RACE.wait)return;
  for(const r of racers)r.boostEdge=false;
  // the countdown only starts once all 12 riders have arrived (a slow connection shows a placeholder only on the start screen), at most 90 s
  if(!RACE.go&&RACE.cd>3.5&&!skinsReady()&&(RACE.hold=(RACE.hold||0)+dt)<90){if(Math.floor(RACE.hold*2)!==RACE.holdN){RACE.holdN=Math.floor(RACE.hold*2);if(RACE.holdN%2===0)flash('Fahrer laden …','#ffffff')}return}
  if(!RACE.go){RACE.cd-=dt;st.cd=RACE.cd;const c=Math.ceil(RACE.cd);if(c!==RACE.lastC&&c<=3&&c>0){shout(c);RACE.lastC=c;setLamps(4-c,false);if(!elPlay('cd'+c,.9))beep(440,.15)}
    st.gas=pc.gas;if(pc.gas&&RACE.gasAt===null)RACE.gasAt=RACE.cd;if(!pc.gas)RACE.gasAt=null;
    // rocket start: press gas when the "2" appears and hold it; a near miss is just a normal start
    RACE.charge=pc.gas&&RACE.gasAt!==null&&RACE.gasAt<=2.02&&RACE.gasAt>=1.35;
    if(RACE.charge){const hx=Math.sin(st.h),hz=Math.cos(st.h),k=Math.min(1,(RACE.gasAt-RACE.cd)/1.4);if(Math.random()<.5+k)emit(v3(st.x-hx*1.5+(Math.random()-.5)*.3,st.ey+.55,st.z-hz*1.5),Math.random()<.5?'#ffb020':'#ff5a1f',v3(-hx*(2+k*4)+(Math.random()-.5),1+Math.random()*1.5,-hz*(2+k*4)+(Math.random()-.5)),.3,.35+k*.5)}
    if(RACE.cd<=0){RACE.go=true;racers.forEach(r=>r.go=true);setLamps(3,true);shout('LOS!');if(!elPlay('cdgo',.9))beep(880,.3);setTimeout(()=>{if(RACE.go&&!st.fin)big.classList.remove('on')},700);
      if(RACE.charge){st.spd=FAHR.startTempo;st.boost=FAHR.startDauer;st.bMul=FAHR.startMul;st.bSoft=true;st.bCol='#ffb020';st.kick=.35;st.boostEdge=true;sfx('turbo','start');flash('Raketenstart!')}
      racers.forEach(r=>{if(!r.me&&Math.random()<.4){r.spd=FAHR.startTempo;r.boost=FAHR.startDauer;r.bMul=FAHR.startMul;r.bSoft=true;r.bCol='#ffb020'}})}
    return}
  RACE.t+=dt;
  for(const r of racers){if(r.roll>0){r.roll-=dt;if(r.roll<=0){const k=r.rollItem;r.rollItem=null;grant(r,k,k==='turbo3'?3:0);const k2=r.rollItem2;r.rollItem2=null;if(k2)grant(r,k2,k2==='turbo3'?3:0);if(IG[k]==='S')RACE.srBusy=999;if(r.me){sfx('lock');hudItem()}}}if(promote(r)&&r.me)hudItem()}
  const ctl=racers.map(r=>r.me&&!(AUTO||window.__auto)?pc:aiCtl(r,dt));
  // v23 fixed time step: every rider moves in steps of exactly PHYS.h (1/120 s) whatever the frame rate, so the car drives the
  // same at 30, 60, 90, 120 or 144 FPS. The physics may run up to one step ahead; render() draws in between (physLerp).
  PHYS.acc+=dt;let ns=0;while(PHYS.acc>1e-7&&ns<PHYS.max){ns++;PHYS.acc-=PHYS.h}if(ns>=PHYS.max)PHYS.acc=0;PHYS.a=Math.max(0,Math.min(1,1+PHYS.acc/PHYS.h));
  for(let s=0;s<ns;s++)for(let i=0;i<racers.length;i++){const r=racers[i];if(s===ns-1){r.ix=r.x;r.iz=r.z;r.iy=r.y;r.ih=r.h;r.ivh=r.vh}drive(r,PHYS.h,ctl[i])} // same inputs for each step
  // rider contact: every vehicle is two circles (nose + tail, same size for cars and bikes); solid push apart, a light shove
  // on the travel direction and a little speed handed from the rear rider to the front one. Shield/comet still knock over.
  for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++){const a=racers[i],b=racers[j],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
    if(d2<16&&!a.fall&&!b.fall&&Math.abs(a.y-b.y)<1.2){let best=0,ux=0,uz=0;const ah=[Math.sin(a.h)*CONT.o,Math.cos(a.h)*CONT.o],bh=[Math.sin(b.h)*CONT.o,Math.cos(b.h)*CONT.o];
      for(const sa of [-1,1])for(const sb of [-1,1]){const ex=dx+bh[0]*sb-ah[0]*sa,ez=dz+bh[1]*sb-ah[1]*sa,e=Math.hypot(ex,ez),pen=CONT.r*2-e;if(pen>best&&e>1e-4){best=pen;ux=ex/e;uz=ez/e}}
      if(best>0){const ma=massOf(a),mb=massOf(b),pa=best*mb/(ma+mb),pb=best*ma/(ma+mb);a.x-=ux*pa;a.z-=uz*pa;b.x+=ux*pb;b.z+=uz*pb;a.vox=(a.vox||0)+ux*pa;a.voz=(a.voz||0)+uz*pa;b.vox=(b.vox||0)-ux*pb;b.voz=(b.voz||0)-uz*pb;wallKeep(a);wallKeep(b); // v19: the heavier one is pushed less; v20.6: never through a wall
        if(a.stun<=0&&b.stun<=0){const fa=Math.sin(a.vh)*ux+Math.cos(a.vh)*uz,fb=-(Math.sin(b.vh)*ux+Math.cos(b.vh)*uz); // >0: driving into the other
          const k=Math.min(1,best*3);
          for(const [s,f,sg,wf] of [[a,fa,-1,2*mb/(ma+mb)],[b,fb,1,2*ma/(ma+mb)]]){const cr=(Math.cos(s.vh)*ux-Math.sin(s.vh)*uz)*sg; // side of the push; wf>1: the other one is heavier
            {const dv=cr*CONT.turn*k*wf*(s.dDir?.4:1);s.vh+=dv;s.h+=dv;s.voh=(s.voh||0)-dv}if(f>.5)s.spd*=1-Math.min(.2,CONT.loss*k*(f-.5)*2*wf);else if(f<-.5)s.spd=Math.min(Math.max(s.spd,MAX*.5),s.spd*(1+CONT.loss*.6*k))}
          if(!(a.ct>0)&&!(b.ct>0)&&best>.04){a.bump=b.bump=.3;if(a.me||b.me)sfx('bump')}a.ct=b.ct=.35}
        for(const [s,o] of [[a,b],[b,a]]){if(prot(s)&&!prot(o)&&!s.hitBy.has(o.id)){s.hitBy.add(o.id);hitRacer(o,'tumble','item',s,s)}passCurse(s,o)}}}
    else if(d2>25){a.hitBy.delete(b.id);b.hitBy.delete(a.id)}}
  for(const r of racers)if(r.ct>0)r.ct-=dt;
  // v19 slipstream: staying close behind a rival (straight ahead, at speed) charges a small push; everyone gets it, AI too
  for(const r of racers){if(r.wsCd>0){r.wsCd-=dt;continue}const ok=r.ground&&r.stun<=0&&!r.fall&&!r.fin&&r.boost<=0&&r.cap<=0&&!r.dDir&&r.spd>MAX*FAHR.windMinTempo;let hit=false;
    if(ok){const fx=Math.sin(r.vh),fz=Math.cos(r.vh);for(const o of racers){if(o===r||o.fall||o.spd<MAX*.5)continue;const dx=o.x-r.x,dz=o.z-r.z,al=dx*fx+dz*fz;if(al<2.5||al>FAHR.windAbstand||Math.abs(dx*fz-dz*fx)>FAHR.windBreite||Math.abs(o.y-r.y)>1)continue;hit=true;break}}
    r.ws=hit?(r.ws||0)+dt:Math.max(0,(r.ws||0)-dt*2);
    if(r.ws>=FAHR.windZeit){r.ws=0;r.wsCd=1.5;r.boost=FAHR.windDauer;r.bMul=FAHR.windMul;r.bSoft=true;r.bCol='#dff6ff';r.kick=.15;r.boostEdge=true;if(r.me){sfx('pad');flash('Windschatten!','#dff6ff')}}
    if(r.me&&r.ws>.25&&Math.random()<.6){const hx=Math.sin(r.h),hz=Math.cos(r.h),sd=Math.random()<.5?-1:1;emit(v3(r.x+hz*sd*1.3+hx*2,r.ey+r.y+.6+Math.random()*.8,r.z-hx*sd*1.3+hz*2),'#e8f6ff',v3(-hx*30,0,-hz*30),.16,.22,0,true)}}
  gemTick(dt);gemHud();
  standings();
  // the bell swings across part of the bridge; a soft chime when it passes the middle
  {const B=bellTick(RACE.t);if(Math.sign(B.ang)!==Math.sign(B.prev)&&B.prev!==0){const d=Math.sqrt(dist2(at(B.i,B.lat),st)),v=Math.max(0,1-d/180);if(v>0)sfx('bell',v)}
   // v18: the mechanism clicks shortly before each turning point, i.e. before the bell swings back (same clock as bell and gears)
   {const q=RACE.t*2/B.per+.5,fq=q-Math.floor(q);if(fq>=.86&&B.pfq<.86){const d=Math.sqrt(dist2(at(B.i,B.lat),st)),v=Math.max(0,1-d/110);if(v>0)sfx('ratchet',v)}B.pfq=fq}
   for(const r of racers){const d=idw(r.idx-B.i),dd=(d>N/2?d-N:d)*.6;if(Math.abs(dd)>5){r.bellHit=false;continue}const dl=latOf(r)-B.lat;if(dd*dd+dl*dl<(B.r+.55)**2&&B.h-B.r<r.y+1.7){if(!r.bellHit){r.bellHit=true;if(hitRacer(r,'tumble','bell')&&r.me)flash('Gong!','#ffd27a')}}else if(Math.abs(dd)>4)r.bellHit=false}}
  // track residents: walk slowly across; one contact slows a rider once
  for(const c of critters){c.lat+=c.dir*c.spd*dt;if(c.lat>c.hi){c.dir=-1;c.lat=c.hi}if(c.lat<c.lo){c.dir=1;c.lat=c.lo}const p=at(c.i,c.lat);c.x=p.x;c.z=p.z;c.y=p.y;if(c.hop>0)c.hop-=dt;
    for(const r of racers){const d2=(r.x-c.x)**2+(r.z-c.z)**2;if(d2<c.r2&&r.y<.9){if(!c.hit.has(r.id)){c.hit.add(r.id);c.hop=.3;if(!prot(r)&&r.stun<=0){gemLoss(r);r.spd*=.6;r.bump=.4;r.dDir=0;r.dT=0;if(r.me){sfx('bump');flash('Rums!','#ffd27a')}}}}else if(d2>16)c.hit.delete(r.id)}}
  // boxes: whoever touches first gets it; riders with an item (or rolling) pass through
  for(let k=order.length-1;k>0;k--){const j=Math.random()*(k+1)|0;[order[k],order[j]]=[order[j],order[k]]}
  for(const b of boxes){if(b.t>0){b.t-=dt;continue}if(RACE.t<BOX_APPEAR||b.tw)continue;
    for(const k of order){const r=racers[k];if(r.item2||r.roll>0||r.fin)continue;const dx=r.x-b.p.x,dz=r.z-b.p.z,d2=dx*dx+dz*dz;if(r===b.who&&d2<BOX_R2*1.6)continue;if(d2<BOX_R2&&r.y<2.8){b.t=BOX_BACK;b.who=r;if(r.place===1&&NOUSE1.includes(r.item)){r.item=null;r.icount=0;if(r.me){hudItem();flash('Item weggeworfen: neue Chance','#ffe9a8')}}giveItem(r,b.dbl);if(b.dbl)boxes.find(q=>q.tw===b).t=BOX_BACK;
      const near=r.me||dist2(r,st)<1200;if(near){emit(b.p.clone(),'#ffffff',v3(0,0,0),.18,3.2,0,true);for(let q=0;q<8;q++)emit(b.p.clone(),q%2?'#bff6ff':'#ffe9a8',v3((Math.random()-.5)*8,2+Math.random()*4,(Math.random()-.5)*8),.4,.32,10,true)}if(!r.me&&near&&dist2(r,st)<300)sfx('tick');break}}}
  // hanging bomb: whoever bumps into it from behind sets it off
  for(const r of racers){if(r.item!=='mine'||r.fall||r.fin)continue;const sx=Math.sin(r.vh),cz=Math.cos(r.vh),hp=v3(r.x-sx*1.9,r.ey+r.y+.7,r.z-cz*1.9);
    for(const q of racers)if(q!==r&&!q.fall&&!q.fin&&dist2(q,hp)<3.2&&(q.x-r.x)*sx+(q.z-r.z)*cz<-.4&&Math.abs(q.ey+q.y-hp.y)<1.6){bombBlow(hp,r,r);r.item=null;r.icount=0;if(r.me){promote(r);hudItem()}break}}
  // traps
  for(let i=traps.length-1;i>=0;i--){const t=traps[i];t.age+=dt;
    if(t.state==='fly'){t.f=Math.min(1,t.f+dt/.45);const f=t.f;t.mesh.position.set(t.from.x+(t.to.x-t.from.x)*f,t.from.y*(1-f)+t.to.y*f+(t.arc??3)*f*(1-f),t.from.z+(t.to.z-t.from.z)*f);if(f>=1){t.state='set';t.mesh.position.y=t.to.y;if(t.type==='oil'&&dist2(t.mesh.position,st)<900)sfx('splat')}continue}
    t.safe-=dt;if(t.type==='mine'){const q=1+Math.max(0,t.age-1.2)*.12*Math.sin(t.age*22);t.mesh.scale.setScalar(q);if(t.age>=2.5){bombBlow(t.mesh.position.clone(),t.owner,null);S.remove(t.mesh);traps.splice(i,1);continue}}   // thrown bomb: goes off by itself after 2.5 s
    if(t.age>28){S.remove(t.mesh);traps.splice(i,1);continue}
    if(t.type==='fakebox')t.mesh.rotation.y+=dt*1.2;
    const R2=t.type==='oil'?1.7:2.1;let gone=false;
    for(const r of racers){if(r===t.owner&&t.safe>0)continue;if(dist2(r,t.mesh.position)<R2&&r.y<1){gone=true;
      if(t.type==='fakebox'){hitRacer(r,'tumble','item',t.owner,null,5);if(dist2(t.mesh.position,st)<2500){for(let k=0;k<16;k++)emit(t.mesh.position.clone().add(v3(0,1,0)),['#ff5fa2','#ffd23a','#3ce6a0','#3a9bff'][k%4],v3((Math.random()-.5)*10,3+Math.random()*5,(Math.random()-.5)*10),.9,.3,8,false);sfx('pop')}break}
      if(t.type==='oil'){hitRacer(r,'slip','item',t.owner)}else{bombBlow(t.mesh.position.clone(),t.owner,null)}break}}
    if(gone){S.remove(t.mesh);traps.splice(i,1)}}
  // hunter drones: fly along the track to the leader, then a clear final approach with warning
  for(let i=drones.length-1;i>=0;i--){const d=drones[i],tg=d.target;
    if(tg.fin){S.remove(d.mesh);drones.splice(i,1);continue}
    if(d.phase==='fly'){d.prog+=62*dt;const gap=tg.prog-d.prog;d.lat+=(latOf(tg)-d.lat)*Math.min(1,dt*2);
      const fi=((d.prog%LEN)+LEN)%LEN/LEN*N,p=at(Math.floor(fi),d.lat,2.4);d.mesh.position.copy(p);d.mesh.rotation.y=yawAt(Math.floor(fi));
      if(gap<26){d.phase='final';d.t=PRJ.drone.fin;d.from.copy(d.mesh.position)}}
    else{d.t-=dt;const k=1-Math.max(0,d.t)/PRJ.drone.fin,ap=Math.min(1,k/.3),e=ap*ap*(3-2*ap),dv=Math.max(0,(k-.86)/.14),ca=k*16,cr=2.6*e*(1-dv);   // v23.5: flies up to the leader, circles 3 s above, then dives
      const ty=tg.ey+tg.y+3.4+Math.sin(k*20)*.25;d.mesh.position.set(d.from.x+(tg.x-d.from.x)*e+Math.cos(ca)*cr,(d.from.y+(ty-d.from.y)*e)*(1-dv)+(tg.ey+tg.y+1.6)*dv,d.from.z+(tg.z-d.from.z)*e+Math.sin(ca)*cr);
      d.mesh.rotation.y=-ca+Math.PI/2;d.mesh.rotation.z=.25*(1-dv);
      if(d.t<=0){const bp=d.mesh.position.clone();hitRacer(tg,'drone','item',d.owner);   // the hunter drone ignores the double (only the hammer stops it)
        
        for(const q of racers)if(q!==tg&&q!==d.owner&&!q.fin&&Math.hypot(q.x-tg.x,q.z-tg.z)<PRJ.drone.rad&&Math.abs(q.ey+q.y-tg.ey-tg.y)<4)hitRacer(q,'drone','item',d.owner);   // blast: everyone close to the target is hit too
        boom(bp,'#3a8bff');boom(bp,'#ff9a30');if(tg.me||dist2(tg,st)<2500)sfx('boom');S.remove(d.mesh);drones.splice(i,1)}}}
  // balls: Ringkugel flies straight (nose direction), Spürkugel follows the track to the rider ahead
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.age+=dt;let dead=null;
    if(b.type==='gball'){const n0=Math.max(1,Math.ceil(dt*b.v/1.2));let lat=0;
      for(let s=0;s<n0&&!dead;s++){b.x+=b.dx*b.v*dt/n0;b.z+=b.dz*b.v*dt/n0;b.idx=nearestXZ(b.x,b.z,b.idx);const p=P[b.idx],n=NL[b.idx];lat=(b.x-p.x)*n.x+(b.z-p.z)*n.z;
        if(b.age>8){dead='wall';break}
        if(Math.abs(lat)>WL[b.idx]-.5){if(++b.bn>3){dead='wall';break}   // v21.2: Ringkugel bounces off the walls three times
          const over=lat-Math.sign(lat)*(WL[b.idx]-.7),dp=b.dx*n.x+b.dz*n.z;b.x-=n.x*over;b.z-=n.z*over;b.dx-=2*dp*n.x;b.dz-=2*dp*n.z;const hl=Math.hypot(b.dx,b.dz)||1;b.dx/=hl;b.dz/=hl;
          if(dist2(b,st)<2500){sfx('bounce');burst(v3(b.x,EL[b.idx]+.6,b.z),'#5cf07a')}}
        for(const q of racers){if((q===b.owner&&b.age<.6)||q.fin)continue;if((q.x-b.x)**2+(q.z-b.z)**2<2.6&&q.y<1.6){hitRacer(q,'ball','item',b.owner,b);dead='hit';break}}}
      const ty=EL[b.idx]+rampH(b.idx,lat)+.5+Math.sin(b.age*6)*.05;b.gy=b.gy===undefined?ty:b.gy+(ty-b.gy)*Math.min(1,dt*14);   // v21.6: glides (smoothed height, light hover), no rolling
      b.m.position.set(b.x,b.gy,b.z);b.m.rotation.y=Math.atan2(b.dx,b.dz);b.m.userData.ball.rotation.y+=dt*10}
    else{const tg=b.target;if(!tg||tg.fin)dead='lost';
      else if(b.phase==='fly'){b.prog+=b.dir*b.v*dt;const gap=b.dir*(tg.prog-b.prog);b.lat+=(latOf(tg)-b.lat)*Math.min(1,dt*3);const fi=((b.prog%LEN)+LEN)%LEN/LEN*N;b.idx=Math.floor(fi);const pp=at(b.idx,b.lat+Math.sin(b.age*7)*1.1*Math.min(1,b.age),.55);b.m.position.copy(pp);if(b.age<.2)b.m.position.lerpVectors(b.s0,pp,b.age/.2);b.m.rotation.y=yawAt(b.idx);b.m.userData.ball.rotation.y+=dt*9;
        if(gap<30){b.phase='final';b.t=PRJ.rball.fin;b.from.copy(b.m.position)}}
      else{homeTo(b.m.position,v3(tg.x,tg.ey+tg.y+.6,tg.z),b.v,dt,b);b.m.rotation.y=Math.atan2(tg.x-b.m.position.x,tg.z-b.m.position.z);b.m.userData.ball.rotation.y+=dt*9;
        if(b.t<=0){if(!decoyHit(tg))hitRacer(tg,'ball','item',b.owner,b.m.position);dead='hit'}}}
    if(dead){burst(b.m.position,b.type==='gball'?'#5cf07a':'#ff6a5a');if(dist2(b.m.position,st)<2500)sfx('pop');S.remove(b.m);balls.splice(i,1)}}
  step16(dt);incoming();
  // hammer swings: the shock wave is live for .3 s; it only breaks a homing projectile in its final approach inside the window
  for(const r of racers){if(r.ham<0)continue;r.ham+=dt;
    if(r.ham>.08&&r.ham<.38){for(let i=drones.length-1;i>=0;i--){const d=drones[i];if(d.target===r&&d.phase==='final'&&d.t<=PRJ.drone.hw){shatter(d.mesh.position,'#3a8bff');if(r.me||dist2(r,st)<2500)sfx('clang');if(r.me)flash('Abgewehrt!','#9ff3ff');S.remove(d.mesh);drones.splice(i,1)}}
      for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(b.type==='rball'&&b.target===r&&b.phase==='final'&&b.t<=PRJ.rball.hw){shatter(b.m.position,'#ff4a3a');if(r.me||dist2(r,st)<2500)sfx('clang');if(r.me)flash('Abgewehrt!','#9ff3ff');S.remove(b.m);balls.splice(i,1)}}
      incoming()}
    if(r.ham>.08&&!r.hamWave){r.hamWave=true;const w=new T.Mesh(fxG.wave,fxM.wave.clone());w.rotation.x=Math.PI/2;w.position.set(r.x,r.ey+r.y+1,r.z);S.add(w);waves.push({m:w,t:0,r})}
    if(r.ham>.18&&!r.hamHit){r.hamHit=true;const gp=v3(r.x,r.ey+r.y+.3,r.z);   // v24.4: the hammer hits the ground: everyone within HAM_R is hit (4 coins + normal item damage)
      for(const q of racers)if(q!==r&&!q.fin&&!q.fall&&dist2(q,gp)<HAM_R*HAM_R&&Math.abs(q.ey+q.y-gp.y)<3)hitRacer(q,'ball','item',r,gp,4);
      if(r.me||dist2(r,st)<2500){for(let k=0;k<18;k++)emit(gp,k%2?'#7fd0ff':'#ffffff',v3((Math.random()-.5)*14,2+Math.random()*6,(Math.random()-.5)*14),.5,.3,9,true);sfx('boom')}}
    if(r.ham>.5){r.ham=-1;r.hamWave=false;r.hamHit=false}}
  for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;w.m.position.set(w.r.x,w.r.ey+w.r.y+1,w.r.z);w.m.scale.setScalar(1+w.t*(w.big?20:16));w.m.material.opacity=Math.max(0,.6*(1-w.t/.4));if(w.t>.4){S.remove(w.m);waves.splice(i,1)}}
  /*TESTHOOK*/}
function boom(p,c){for(let k=0;k<14;k++)emit(v3(p.x,p.y+.5,p.z),k%2?c:'#ffffff',v3((Math.random()-.5)*12,3+Math.random()*7,(Math.random()-.5)*12),.6,.9,9,true)}
function burst(p,c){for(let k=0;k<10;k++)emit(v3(p.x,p.y,p.z),k%2?c:'#ffffff',v3((Math.random()-.5)*9,2+Math.random()*5,(Math.random()-.5)*9),.45,.55,9,true)}
function shatter(p,c='#3a8bff'){for(let k=0;k<14;k++)emit(v3(p.x,p.y,p.z),k%3?c:'#e6f2ff',v3((Math.random()-.5)*10,2+Math.random()*6,(Math.random()-.5)*10),.7,.55,14,false)}
let warnNext=0;
// (T, E, X: a test can pass its own clock, engine and effects, e.g. from an OfflineAudioContext, to render the sound of a recorded drive)
function sound(dt,T,E=ENG,X=SFX){if(T===undefined&&(!AC||!ENG))return;const t=T===undefined?AC.currentTime:T;const inc=st.inc;
  if(T===undefined){const off=muted||PAUSED,v=VOL.mus,fin=RACE.fin||RACE.wait;
    if(MUS.g){MUS.g.gain.setTargetAtTime(off||fin?0:v*(RACE.go?(inc?.16:.4):.1),t,fin?.8:.3);MUS.s.playbackRate.setTargetAtTime(st.lap>=LAPS&&RACE.go?1.07:1,t,1.5)}   // last lap: a bit faster
    if(MUS.mg)MUS.mg.gain.setTargetAtTime(!muted&&!PAUSED&&fin?v*.2:0,t,.8)}

  const thr=st.gas&&st.stun<=0&&!PAUSED&&!RACE.wait,spdF=RACE.go?st.spd/MAX:(RACE.charge?.5+Math.min(.4,(RACE.gasAt-RACE.cd)*.4):0);
  E.update(t,dt,thr,spdF,st.boost>0,!muted&&!PAUSED&&!RACE.wait,inc?.5:1,TUN[st.idx]?1:0);
  // one shared voice for the nearest rival: close riders are heard briefly and in their direction, far ones fade
  {let nr=null,nd=1e9;for(const r of racers){if(r.me||r.fin)continue;const d=dist2(r,st);if(d<nd&&Math.abs((r.ey+r.y)-(st.ey+st.y))<5){nd=d;nr=r}}
   if(nr){const d=Math.sqrt(nd),rx=nr.x-st.x,rz=nr.z-st.z,side=(rx*Math.cos(camYaw)-rz*Math.sin(camYaw))/Math.max(d,1);E.rival(t,!muted&&!PAUSED&&RACE.go,Math.max(0,1-d/26),Math.max(-1,Math.min(1,-side)),nr.spd/MAX,nr.boost>0,(SKINS[nr.name]||{}).car?.94:1.2)}else E.rival(t,false,0,0,0,false)}
  if(X&&X.coast)X.coast(t,!muted&&!PAUSED&&RACE.go&&!st.gas&&st.ground&&st.stun<=0?Math.min(1,st.spd/MAX):0,Math.min(1,st.spd/MAX));
  X.skid(t,!PAUSED&&st.dDir&&st.ground&&st.stun<=0?1:st.grass&&st.spd>10?.35:0,st.lvl||0,muted,st.kn||0);
  {const k=st.idx,inStad=k>N-320||k<700;X.crowd(t,muted||PAUSED?0:inStad?(RACE.go?.5:.35):0)}
  // warning tone: beeps get denser exactly as the projectile closes in (time to impact)
  if(inc&&!PAUSED){if(t>=warnNext){if(T!==undefined)X.wbeep(t,inc.type,inc.t,PRJ[inc.type].hw);else sfx('wbeep',inc.type,inc.t,PRJ[inc.type].hw);warnNext=t+Math.max(.065,Math.min(.42,inc.t*.26))}}else warnNext=0}

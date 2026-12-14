const massOf=r=>statsOf(r).gewicht;   // v23: rider × vehicle × tyres (config/fahrwerte.js)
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
    for(const k of order){const r=racers[k];if(r.fin)continue;const dx=r.x-b.p.x,dz=r.z-b.p.z,d2=dx*dx+dz*dz;if(r===b.who&&d2<BOX_R2*1.6)continue;if(d2<BOX_R2&&r.y<2.8){b.t=BOX_BACK;b.who=r;const full=r.item2||r.roll>0;if(full){if(r.me){flash('Box weggeschnappt!','#ffe9a8');sfx('pop')}}else{if(r.place===1&&NOUSE1.includes(r.item)){r.item=null;r.icount=0;if(r.me){hudItem();flash('Item weggeworfen: neue Chance','#ffe9a8')}}giveItem(r,b.dbl)}if(b.dbl)boxes.find(q=>q.tw===b).t=BOX_BACK;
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
    if(t.type==='mine')for(const b of balls)if(b.type==='rball'&&!b.str&&b.m.position.distanceToSquared(t.mesh.position)<7){gone=true;bombBlow(t.mesh.position.clone(),t.owner,null);break}   // v25: a homing Spürkugel flying into a laid bomb sets it off (and is destroyed by it)
    if(!gone)for(const r of racers){if(r===t.owner&&t.safe>0)continue;if(dist2(r,t.mesh.position)<R2&&r.y<1){gone=true;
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
    if(b.str){const n0=Math.max(1,Math.ceil(dt*b.v/1.2));let lat=0;
      for(let s=0;s<n0&&!dead;s++){b.x+=b.dx*b.v*dt/n0;b.z+=b.dz*b.v*dt/n0;b.idx=nearestXZ(b.x,b.z,b.idx);const p=P[b.idx],n=NL[b.idx];lat=(b.x-p.x)*n.x+(b.z-p.z)*n.z;
        if(b.age>8){dead='wall';break}
        if(Math.abs(lat)>WL[b.idx]-.5){if(++b.bn>3){dead='wall';break}   // v21.2: Ringkugel bounces off the walls three times
          const over=lat-Math.sign(lat)*(WL[b.idx]-.7),dp=b.dx*n.x+b.dz*n.z;b.x-=n.x*over;b.z-=n.z*over;b.dx-=2*dp*n.x;b.dz-=2*dp*n.z;const hl=Math.hypot(b.dx,b.dz)||1;b.dx/=hl;b.dz/=hl;
          if(dist2(b,st)<2500){sfx('bounce');burst(v3(b.x,EL[b.idx]+.6,b.z),'#5cf07a')}}
        for(const q of racers){if((q===b.owner&&b.age<.6)||q.fin)continue;if((q.x-b.x)**2+(q.z-b.z)**2<PRJ.ballR2&&q.y<1.6){hitRacer(q,'ball','item',b.owner,b);dead='hit';break}}}
      const ty=EL[b.idx]+rampH(b.idx,lat)+1+Math.sin(b.age*6)*.04;b.gy=b.gy===undefined?ty:b.gy+(ty-b.gy)*Math.min(1,dt*14);   // v21.6: glides (smoothed height, light hover), no rolling
      b.m.position.set(b.x,b.gy,b.z);b.m.rotation.y=Math.atan2(b.dx,b.dz);b.m.userData.ball.rotation.y+=dt*10}
    else{const tg=b.target;if(!tg||tg.fin)dead='lost';
      else if(b.phase==='fly'){b.prog+=b.dir*b.v*dt;const gap=b.dir*(tg.prog-b.prog);b.lat+=(latOf(tg)-b.lat)*Math.min(1,dt*3);const fi=((b.prog%LEN)+LEN)%LEN/LEN*N;b.idx=Math.floor(fi);const pp=at(b.idx,b.lat+Math.sin(b.age*7)*1.1*Math.min(1,b.age),1);b.m.position.copy(pp);if(b.age<.2)b.m.position.lerpVectors(b.s0,pp,b.age/.2);b.m.rotation.y=yawAt(b.idx);b.m.userData.ball.rotation.y+=dt*9;
        if(gap<30){b.phase='final';b.t=PRJ.rball.fin;b.from.copy(b.m.position)}}
      else{homeTo(b.m.position,v3(tg.x,tg.ey+tg.y+1,tg.z),b.v,dt,b);b.m.rotation.y=Math.atan2(tg.x-b.m.position.x,tg.z-b.m.position.z);b.m.userData.ball.rotation.y+=dt*9;
        if(b.t<=0){if(!decoyHit(tg))hitRacer(tg,'ball','item',b.owner,b.m.position);dead='hit'}}}
    if(dead){burst(b.m.position,b.type==='gball'?'#5cf07a':'#ff6a5a');if(dist2(b.m.position,st)<2500)sfx('pop');S.remove(b.m);balls.splice(i,1)}}
  step16(dt);incoming();
  // hammer swings: the shock wave is live for .3 s; it only breaks a homing projectile in its final approach inside the window
  for(const r of racers){if(r.ham<0)continue;r.ham+=dt;
    if(r.ham>.08&&r.ham<.38){for(let i=drones.length-1;i>=0;i--){const d=drones[i];if(d.target===r&&d.phase==='final'&&d.t<=PRJ.drone.hw){shatter(d.mesh.position,'#3a8bff');if(r.me||dist2(r,st)<2500)sfx('clang');if(r.me)flash('Abgewehrt!','#9ff3ff');S.remove(d.mesh);drones.splice(i,1)}}
      for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(b.type==='rball'&&!b.str&&b.target===r&&b.phase==='final'){shatter(b.m.position,'#ff4a3a');if(r.me||dist2(r,st)<2500)sfx('clang');if(r.me)flash('Abgewehrt!','#9ff3ff');S.remove(b.m);balls.splice(i,1)}}
      incoming()}
    if(r.ham>.08&&!r.hamWave){r.hamWave=true;const w=new T.Mesh(fxG.wave,fxM.wave.clone());w.rotation.x=Math.PI/2;w.position.set(r.x,r.ey+r.y+1,r.z);S.add(w);waves.push({m:w,t:0,r})}
    if(r.ham>.18&&!r.hamHit){r.hamHit=true;const gp=v3(r.x,r.ey+r.y+.3,r.z);   // v24.4: the hammer hits the ground: everyone within HAM_R is hit (4 coins + normal item damage)
      for(const q of racers)if(q!==r&&!q.fin&&!q.fall&&dist2(q,gp)<HAM_R*HAM_R&&Math.abs(q.ey+q.y-gp.y)<3)hitRacer(q,'ball','item',r,gp,4);
      if(r.me||dist2(r,st)<2500){for(let k=0;k<18;k++)emit(gp,k%2?'#7fd0ff':'#ffffff',v3((Math.random()-.5)*14,2+Math.random()*6,(Math.random()-.5)*14),.5,.3,9,true);sfx('boom')}}
    if(r.ham>.5){r.ham=-1;r.hamWave=false;r.hamHit=false}}
  for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;w.m.position.set(w.r.x,w.r.ey+w.r.y+1,w.r.z);w.m.scale.setScalar(1+w.t*(w.big?20:16));w.m.material.opacity=Math.max(0,.6*(1-w.t/.4));if(w.t>.4){S.remove(w.m);waves.splice(i,1)}}
  /*TESTHOOK*/}

// ---------- Kronenring: what happens on this track while the race runs (hooks of track/track_api.js) ----------
// The bell on the bridge and the clockwork behind it share one clock (RACE.t), so every rider sees the same swing.

function bellStep(){
  // the bell swings across part of the bridge; a soft chime when it passes the middle
  {const B=bellTick(RACE.t);if(Math.sign(B.ang)!==Math.sign(B.prev)&&B.prev!==0){const d=Math.sqrt(dist2(at(B.i,B.lat),st)),v=Math.max(0,1-d/180);if(v>0)sfx('bell',v)}
   // v18: the mechanism clicks shortly before each turning point, i.e. before the bell swings back (same clock as bell and gears)
   {const q=RACE.t*2/B.per+.5,fq=q-Math.floor(q);if(fq>=.86&&B.pfq<.86){const d=Math.sqrt(dist2(at(B.i,B.lat),st)),v=Math.max(0,1-d/110);if(v>0)sfx('ratchet',v)}B.pfq=fq}
   for(const r of racers){const d=idw(r.idx-B.i),dd=(d>N/2?d-N:d)*.6;if(Math.abs(dd)>5){r.bellHit=false;continue}const dl=latOf(r)-B.lat;if(dd*dd+dl*dl<(B.r+.55)**2&&B.h-B.r<r.y+1.7){if(!r.bellHit){r.bellHit=true;if(hitRacer(r,'tumble','bell')&&r.me)flash('Gong!','#ffd27a')}}else if(Math.abs(dd)>4)r.bellHit=false}}
}
// the clockwork, the danger zone under the bell and the bell itself (drawing only)
function bellFrame(t){
  if(MECH.fly){// v16: the clockwork follows the bell: the escapement lets every gear advance one notch per half swing (on the same race clock)
    const q=(RACE.go?RACE.t:0)*2/BELL.per+.5,fq=q-Math.floor(q),u=Math.min(1,Math.max(0,(fq-.72)/.28)),e=Math.floor(q)+u*u*(3-2*u);
    for(const w of MECH.more)w[0].rotation.z=e*w[1]*.9;
    if(BELL.zone){const k=1-Math.min(1,Math.abs(BELL.ang)/BELL.amp);BELL.zone.material.opacity=.04+.2*k*k;BELL.zone.position.copy(at(BELL.i,BELL.lat,.06));if(BELL.shad){BELL.shad.position.copy(at(BELL.i,BELL.lat,.05));BELL.shad.material.opacity=.62-.3*Math.min(1,Math.max(0,(BELL.h-2.8)/2.3))}}MECH.swing(Math.sin(BELL.ang/BELL.amp*1.5708))}
  {const pv=BELLG.userData.piv;pv.position.x=BELL.c;pv.rotation.z=BELL.ang;if(BELL.clap)BELL.clap.rotation.z=Math.max(-.4,Math.min(.4,BELL.amp*Math.sin(((RACE.go?RACE.t:0)-.3)*2*Math.PI/BELL.per)-BELL.ang))}KEEPFLAG.forEach(f=>f.rotation.y=Math.sin(t*2)*.3);
}

// AI: upper or lower line on the rampart, a free lane past the bell
function castleLane(r,a,lat,to){
  // rampart: choose the upper line (needs speed) or the lower one; never steer into the side face
  {const dd=idw(r.idx-DK.i0);if(dd>N-150&&dd<N-40&&a.deckLap!==r.lap){a.deckLap=r.lap;a.deckGo=Math.random()<.3+a.rampSkill*.7}
   if(dd>N-110||dd<DK.tot){const onDeck=lat>DK.o0&&r.y>1.2,low=lat<DK.o0&&r.y<1&&dd<DK.tot&&dd>DK.a*.4;
    if(onDeck){to=Math.max(DK.o0+2.2,Math.min(DK.o1-1.6,(DK.o0+DK.o1)/2));if(r.spd<24&&dd<DK.b)to=DK.o0-3}
    else if(low)to=Math.min(to,DK.o0-2.2);
    else if(dd>N-110||dd<DK.a*.4)to=a.deckGo?(DK.o0+DK.o1)/2:Math.min(to,-5)}}
  // bell: read its swing and keep to a free lane (sometimes misjudged)
  {const dd=idw(BELL.i-r.idx);if(dd>10&&dd<120){if(a.bellFor!==r.lap){a.bellFor=r.lap;a.bellLane=Math.random()<.45+.55*a.sight?(Math.random()<.75?-7.5:W-.9):null}if(a.bellLane!==null)to=a.bellLane}}
  return to}

const secName=i=>i>=SEC.tun0&&i<SEC.tun1?'Tunnel':i>=SEC.tun1&&i<SEC.bridge0?'Wall':i>=SEC.bridge0&&i<SEC.bridge1?'Glockenbrücke':i>=SEC.bridge1&&i<N-320?'Rückweg':i>=SEC.gate-60&&i<SEC.tun0?'Tor':'Stadion';

Object.assign(TRACK,{
  sharedMats:[stoneM,stoneD,copperM,ironM,woodM],
  step(dt){bellStep();walkersStep(dt)},
  gapBack:()=>({i:idw(DK.i0+DK.d+8),o:(DK.o0+DK.o1)/2,h:DK.h,say:'Zurück auf die Mauer'}),   // out of the moat, back onto the wall
  rescueIdx(r,i){if(!r.fside)return i;const b=SEC.bellI,f=r.idx;return (f-b)*(i-b)<=0||Math.abs(i-b)<7?(f>b?b+7:b-7):i},   // v24.9: the carry never crosses a bell tower
  aiDodge:(r,lat,to)=>walkersDodge(r,to),
  aiLane:castleLane,
  aiDrift:i=>idw(i-DK.i0+60)>DK.tot+60,
  frame(dt,t,f){
    sunF.position.set(f.x+SUND.x*900,SUND.y*900,f.z+SUND.z*900);sunH.position.set(f.x+SUND.x*1000,SUND.y*1000-90,f.z+SUND.z*1000);
    GARD.tick();VEG.uT.value=t;walkersFrame(t);bellFrame(t);
    waterT.offset.y+=dt*1.6;if(millSails)millSails.rotation.z+=dt*.6;clouds[0].rotation.y+=dt*.0022},
  tier(k){GARD.near=[125,100,75][k];GARD.fade.value.set([88,70,52][k],[116,94,72][k])},
  crowd:i=>i>N-320||i<700?1:0,
  section:secName,
  map(line){
    for(const id of['mBrO','mBrW','mBr'])line(id,SEC.bridge0-60,SEC.bridge1+60);
    line('mDeck',DK.i0+6,DK.i0+DK.tot-6,(DK.o0+DK.o1)/2+3);line('mTun',SEC.tun0,SEC.tun1)},
  ready:bellZone,
  load(job){
    // v18: the castle garden (plants, their atlas and the bark picture) is there before the start, so its program is compiled in the warm-up
    job.glb('map/garden',g=>gardenBuild(g.scene));
    job.tex('garden_atlas.webp',t=>gardenTex(t,0));job.tex('garden_bark.jpg',t=>gardenTex(t,1));
    MSH.queue.unshift('worker');   // the tunnel workers stream in first
    job.item('bell');   // v18: the big bell has its own patina shader: it has to exist before the warm-up, so nothing compiles on the bridge
    for(const f of VEG.files)job.glb('veg/'+f,g=>{
      const geo=firstGeometry(g);if(geo.attributes.color_1){geo.setAttribute('color',geo.attributes.color_1);geo.deleteAttribute('color_1')}
      VEG.geo[f]=geo;vegBuild()})},
  model(key){
    if(key==='worker')critterSwap();
    else if(key==='keep'&&CASTLE.keep){const g=CASTLE.keep;g.children.forEach(o=>{if(!KEEPFLAG.includes(o)&&!(o.geometry&&o.geometry.type==='CylinderGeometry'&&o.position.y>50))o.visible=false});const m=mshFit('keep',50);m.rotation.y=Math.PI*.25;g.add(m)}
    else if(key==='bell'){const b=BELLG.userData.body;if(b){b.visible=false;const m=mshFit('bell',3.9*BELL.vs);bell18(m);m.position.copy(b.position);b.parent.add(m)}}
    else return false;
    return true},
});

// ---------- models that stream in after the start screen ----------
// the palace: far behind the north wall on its hill (the backdrop of the start straight) and once in the infield of the stadium
mapAdd('castle_keep',[[-46,5,400,Math.PI-.12,3.1]]);mapAdd('castle_keep_m',[[-118,-.4,40,Math.PI/2,1.2]],()=>{if(CASTLE.keep)CASTLE.keep.visible=false});
// belfries with pointed roofs on the bell tower: one on each pier, a big one over the arch
{const i=SEC.bellI,y0=EL[i],ox=W+KB+3.2,a=at(i,ox),b=at(i,-ox),c=at(i,0),ry=yawAt(i);
 mapAdd('bell_tower_top',[[a.x,y0+BELL.piv+4.3,a.z,ry,3.0],[b.x,y0+BELL.piv+4.3,b.z,ry,3.0],[c.x,y0+BELL.piv+5.1,c.z,ry,4.6,4.2]],()=>{BELLG.userData.g.traverse(o=>{if(o.isMesh&&o.material===patM)o.visible=false})})}

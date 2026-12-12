// ---------- AI: medium. own lines, pads/ramps by choice, dodges what it sees, sometimes errs ----------
function aiCtl(r,dt){const a=r.ai;a.t+=dt;const lat=latOf(r);let to=a.line*.8+Math.sin(RACE.t*a.wf+a.ph)*1.8;
  const cA=CURV[idw(r.idx+40)];to-=Math.sign(cA)*Math.min(1,Math.abs(cA)*70)*a.inside;
  if(a.wide>0){a.wide-=dt;to=a.wideO}else if(Math.random()<dt*a.err){a.wide=.8+Math.random()*1.2;const sd=Math.sign(cA)||1;a.wideO=Math.max(-W+.5,Math.min(W-.5,lat+sd*(4+Math.random()*3)))}
  let fixed=false;
  if(!r.item&&r.roll<=0)for(const row of ROWS){const d=idw(row-r.idx);if(d>6&&d<80){if(a.boxRow!==row){a.boxRow=row;a.boxGo=Math.random()<a.boxSkill;let best=1e9;for(const b of boxes)if(b.i===row&&b.t<=0){const e=Math.abs(b.o-lat)+Math.random()*2.5;if(e<best){best=e;a.boxO=b.o}}}if(a.boxGo){to=a.boxO;fixed=true}}}
  if(!fixed)for(const pd of SEC.pads){const d=idw(pd.i-r.idx);if(d>8&&d<90){if(a.padI!==pd.i){a.padI=pd.i;a.padGo=Math.random()<a.padSkill}if(a.padGo){to=pd.o;fixed=true}}}
  if(!fixed)for(const rm of SEC.ramps){const d=idw(rm.i0-r.idx);if(d>4&&d<110){if(a.rampI!==rm.i0){a.rampI=rm.i0;a.rampGo=Math.random()<a.rampSkill}if(a.rampGo){to=(rm.o0+rm.o1)/2;fixed=true}}}
  // overtaking: pick the free side of a rider just ahead
  if(a.pass>0){a.pass-=dt;if(!fixed)to=a.passO}else for(const q of racers){if(q===r)continue;const dd=q.prog-r.prog;if(dd>0&&dd<9){const ql=latOf(q);if(Math.abs(ql-lat)<1.9){const side=ql>lat?-1:1,o=ql+side*2.8;a.passO=Math.abs(o)<W-1?o:ql-side*2.8;a.pass=1.2;if(!fixed)to=a.passO;break}}}
  // dodge visible obstacles: residents and traps on the line
  if(Math.random()<a.sight){for(const c of critters){const d=idw(c.i-r.idx);if(d>4&&d<80&&Math.abs(c.lat+c.dir*1.2-to)<2.8){to=c.lat+(to>c.lat?3.4:-3.4);break}}
    for(const t of traps){if(t.state!=='set'||t.owner===r)continue;const ti=nearestXZ(t.mesh.position.x,t.mesh.position.z,r.idx),d=idw(ti-r.idx);if(d>3&&d<55){const n=NL[ti],tl=(t.mesh.position.x-P[ti].x)*n.x+(t.mesh.position.z-P[ti].z)*n.z;if(Math.abs(tl-to)<2.2){to=tl+(to>tl?2.7:-2.7);break}}}}
  // rampart: choose the upper line (needs speed) or the lower one; never steer into the side face
  {const dd=idw(r.idx-DK.i0);if(dd>N-150&&dd<N-40&&a.deckLap!==r.lap){a.deckLap=r.lap;a.deckGo=Math.random()<.3+a.rampSkill*.7}
   if(dd>N-110||dd<DK.tot){const onDeck=lat>DK.o0&&r.y>1.2,low=lat<DK.o0&&r.y<1&&dd<DK.tot&&dd>DK.a*.4;
    if(onDeck){to=Math.max(DK.o0+2.2,Math.min(DK.o1-1.6,(DK.o0+DK.o1)/2));if(r.spd<24&&dd<DK.b)to=DK.o0-3}
    else if(low)to=Math.min(to,DK.o0-2.2);
    else if(dd>N-110||dd<DK.a*.4)to=a.deckGo?(DK.o0+DK.o1)/2:Math.min(to,-5);fixed=true}}
  // bell: read its swing and keep to a free lane (sometimes misjudged)
  {const dd=idw(BELL.i-r.idx);if(dd>10&&dd<120){if(a.bellFor!==r.lap){a.bellFor=r.lap;a.bellLane=Math.random()<.45+.55*a.sight?(Math.random()<.75?-7.5:W-.9):null}if(a.bellLane!==null)to=a.bellLane}}
  // traps: drop them on the follower's line
  if((r.item==='oil'||r.item==='mine'||r.item==='duck'||r.item==='fakebox')&&r.roll<=0){for(const q of racers){const dd=r.prog-q.prog;if(q!==r&&dd>3&&dd<26){to=latOf(q);break}}}
  to=Math.max(-W+.8,Math.min(W-.8,to));
  const j=r.idx+16+Math.round(r.spd*.3),tp=at(j,to),e=wrap(Math.atan2(tp.x-r.x,tp.z-r.z)-r.vh);
  let steer=Math.max(-1,Math.min(1,e*2.6+(Math.random()-.5)*.08)),drift=false;
  // Ringkugel: line the bike up on a rider ahead before throwing
  // (only on straighter parts, and never further towards an edge that is already close: aiming used to pin riders to the tunnel wall)
  if(r.item==='gball'&&r.roll<=0&&a.useT<=0&&Math.abs(CURV[idw(r.idx+20)])<1/160){let best=null,bd=1e9;for(const q of racers){if(q===r||q.fin)continue;const dx=q.x-r.x,dz=q.z-r.z,d=Math.hypot(dx,dz);if(d>7&&d<38){const ang=wrap(Math.atan2(dx,dz)-r.h);if(Math.abs(ang)<.45&&d<bd){bd=d;best=ang}}}
    if(best!==null){const s2=Math.max(-1,Math.min(1,steer*.35-best*3.2));if(!(Math.abs(lat)>W-3.5&&s2*lat>0))steer=s2}}
  // close to a wall: steer away from it (steer > 0 is left, lat > 0 is the left side)
  if(Math.abs(lat)>WL[r.idx]-2.6)steer=Math.max(-1,Math.min(1,steer-Math.sign(lat)*.7));
  // drift-turbos in real bends only, in the bend's direction
  const cD=CURV[idw(r.idx+25)];
  a.driftCool-=dt;if(a.drift>0){a.drift-=dt;drift=true;if(a.drift>a.driftLen-.3)steer=-Math.sign(a.dSign)*.7;if(Math.abs(cD)<1/200&&a.drift<a.driftLen-1)a.drift=0}
  else if(a.driftCool<=0&&!a.boxGo&&r.spd>26&&r.stun<=0&&Math.abs(cD)>1/110&&r.ground&&idw(r.idx-DK.i0+60)>DK.tot+60){a.dSign=Math.sign(cD);a.driftLen=a.drift=2.4+Math.random()*2.6;a.driftCool=2+Math.random()*3.5;drift=true;steer=-a.dSign*.7}
  // tricks off ramps (landing boost) — not always
  if(r.air&&!r.trick&&r.airT>.06){if(a.trickWait===0)a.trickWait=Math.random()<a.trickSkill?.05+Math.random()*.15:-1;if(a.trickWait>0&&r.airT>a.trickWait){return {steer:0,drift:false,gas:true,trick:true}}}
  if(r.ground)a.trickWait=0;
  // items
  if(r.item&&r.roll<=0&&r.stun<=0){const k=r.item;a.useT-=dt;let use=a.useT<=0;
    if(k==='oil'||k==='mine'||k==='duck'||k==='fakebox'){for(const q of racers){const dd=r.prog-q.prog;if(q!==r&&dd>3&&dd<18&&Math.random()<dt*1.2){use=true;break}}}
    const inc=r.inc;
    if((k==='shield'||k==='bubble'||k==='double')&&inc)use=true;if(k==='curse'&&r.place===1)use=false;
    if(k==='hook'){const q=aheadOf(r);use=use&&!!q&&q.prog-r.prog<30&&(!!q.item||a.useT<-5)}if(k==='horn'){let n=0;for(const q of racers)if(q!==r&&dist2(q,r)<50)n++;use=use&&(n>0||a.useT<-6)}
    // Turbo-Kapsel: on a straight, with a free line ahead; in the tunnel wait if the line is blocked
    if((k==='turbo'||k==='turbo3')&&use){const curvy=Math.abs(CURV[idw(r.idx+30)])>1/70;let blocked=false;for(const q of racers){if(q===r)continue;const dd=q.prog-r.prog;if(dd>0&&dd<14&&Math.abs(latOf(q)-lat)<2.2)blocked=true}if((curvy||blocked)&&a.useT>-4)use=false}
    if(k==='hammer'){use=false;if(inc&&PRJ[inc.type].hw>0){if(a.hamFor!==inc.p){a.hamFor=inc.p;const hw=PRJ[inc.type].hw,x=Math.random();a.hamAt=x<.8?.14+Math.random()*(hw+.12)+a.react*.2:x<.9?hw+.45+Math.random()*.3:Math.random()*.05}if(inc.t<=a.hamAt)use=true}}
    if(k==='gball'){const ready=a.useT<=0;use=false;if(ready)for(const q of racers){if(q===r||q.fin)continue;const dx=q.x-r.x,dz=q.z-r.z,d=Math.hypot(dx,dz);if(d>7&&d<34){const ang=Math.abs(wrap(Math.atan2(dx,dz)-r.h));if(ang<.07+Math.random()*.06){use=true;break}}}if(a.useT<-6)use=true}
    if(k==='rball'||k==='beetle')use=use&&!!aheadOf(r);
    if(use)useItem(r)}
  return {steer,drift,gas:true}}

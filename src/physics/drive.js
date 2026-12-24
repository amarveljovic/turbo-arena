function drive(r,dt,c){let sIn=c.steer,drift=c.drift,gas=c.gas;const rs=statsOf(r);let mulTop=rs.tempo;const hadBoost=r.boost>0;
  if(r.fall){r.fallT+=dt;
    if(r.fallT<GUARD.catchT){r.x+=r.fvx*dt;r.z+=r.fvz*dt;
      if(r.fside){// v24.9 off the open edge: along the bridge it slows fast, sideways only a little; it stays on the deck (tipping over
        // its side) until its middle is clear of the deck's outer face, then drops; posts and towers stay solid
        r.idx=nearest(r);const n=NL[r.idx],l=r.fvx*n.x+r.fvz*n.z,ax=r.fvx-n.x*l,az=r.fvz-n.z*l,kl=1-dt*2,ka=1-dt*5;r.fvx=ax*ka+n.x*l*kl;r.fvz=az*ka+n.z*l*kl;
        edgePush(r);const fl=Math.abs(Math.sin(r.h)*n.x+Math.cos(r.h)*n.z),inR=(CONT.o+CONT.r)*fl+(r.hw||.95)*Math.sqrt(1-fl*fl);   // how far the body reaches back towards the deck
        r.vy-=FAHR.schwerkraft*dt;r.y+=r.vy*dt;if(Math.abs(latOf(r))-inR<EDGE.face&&r.y>-.3&&r.y<0){r.vy=0;r.y=0}else if(r.y<0)r.spinA+=dt*4}
      else{r.vy-=FAHR.schwerkraft*dt;r.y+=r.vy*dt;r.fvx*=1-dt*5;r.fvz*=1-dt*5;r.spinA+=dt*4}}
    else{if(!r.resc){const tg=rsTarget(r);r.resc=Object.assign(tg,{x0:r.x,z0:r.z,y0:r.ey+r.y,h0:r.h+r.spinA,h1:yawAt(tg.i)});r.spinA=0}
      const q=r.resc,k=Math.min(1,(r.fallT-GUARD.catchT)/(RESPAWN_T-GUARD.catchT)),e0=Math.max(0,Math.min(1,(k-.3)/.7)),e=e0*e0*(3-2*e0),gy=EL[q.i]+q.y,lift=Math.sin(Math.min(1,k*3.3)*Math.PI*.5)*(Math.max(q.y0,gy)+(r.fside?5.2:3.2)-q.y0);   // v24.7: first up (clear of parapets and towers), then across to the rescue point; v24.9 off the open edge higher, over the lanterns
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
  const gk=GRASS[r.idx]&&r.ground&&r.y<TRACK.floor(r.idx,lat)+.05?Math.max(0,Math.min(1,(Math.abs(lat)-(W+KB-1))/FAHR.grasRand)):0,onGrass=gk>.5;r.grass=onGrass;r.gk=gk;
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
  if(edgePush(r))lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z;   // v24.9 posts, parapet ends and bell towers at the open edge are solid
  const lo=wallLim(r,r.idx,lat)[0],hi=WLIM[1];
  if(openEdge(r.idx)&&Math.abs(lat)>EDGE.post&&(r.y<.5||Math.abs(lat)>EDGE.face)){startFall(r);return}   // v24.9: falls when its middle passes the post line (between two posts; in the air: once past the deck), not when its side touches the kerb
  if(Math.abs(lat)>(openEdge(r.idx)?EDGE.face+3:lim+3)||!isFinite(r.x+r.z)){r.safeI=r.safeI??r.idx;const v=r.spd;startFall(r);respawn(r);r.spd=Math.max(r.spd,Math.min(v*.5,20));return} // v20.6 safety net: anything outside the world is put back on the track at once (no fall)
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
  if(r.y<-1.6&&TRACK.deepGap(r.idx)){startFall(r);return}   // over a gap without a bottom: the guard comes
  // dropped into a gap: back onto the road behind it, facing the right way
  if(r.ground&&r.y<-1){r.pitT=(r.pitT||0)+dt;if(r.pitT>.3){const back=TRACK.gapBack(r);if(!back){startFall(r);return}const {i,o,h,say}=back,pp=at(i,o);r.x=pp.x;r.z=pp.z;r.idx=i;r.y=h;r.vh=r.h=yawAt(i);r.slip=0;r.yr=0;r.spd=Math.max(16,r.spd*.4);r.dDir=0;r.dT=0;r.pick=false;r.pitT=0;r.recover=.8;lat=o;fl=h;r.vy=0;if(r.me){flash(say,'#9ff3ff');sfx('splat')}}}else r.pitT=0
  r.px=r.x;r.pz=r.z;r.pIdx=r.idx;r.pLat=lat;
  if(r.ground&&r.stun<=0&&Math.abs(lat)<W+KB-.5&&!inGap(r.idx,lat)&&r.y>-.5){r.safeI=r.idx;r.safeLat=lat}
  // vertical: ramps launch, hops and tricks land; heights are above the local road surface
  if(!r.ground){r.vy-=FAHR.schwerkraft*TRACK.gravity(r)*dt;r.y+=r.vy*dt;r.airT+=dt;
    if(r.y<=fl&&r.vy<=0){const hard=Math.min(1,-r.vy/9);r.y=fl;r.vy=0;r.ground=true;r.land=.16+.12*hard;r.landK=(.05+.09*hard)*(m/GEWICHT.ref)**GEWICHT.lande;if(r.air){if(r.me&&r.airT>.2)sfx('land');if(r.airT>.3&&(r.me||dist2(r,st)<900))landDust(r,hard);if(r.trick){if(r.boost<=.6){r.boost=.6;r.bMul=1.24;r.bSoft=true}r.bCol='#7ff6ff';r.kick=.25;if(r.me)sfx('turbo','land');if(r.me)flash('Landeboost!','#7ff6ff')}}r.air=false;r.trick=false}}
  else{// climb rate over the last rise of the floor: the floor rises in small steps per track point, so the rate of a single
    // physics step is either double or zero depending on where the step falls; measured this way every jump launches the same
    if(fl>=r.y-.02){const dy=fl-r.y;r.rampA=(r.rampA||0)+dt;if(dy>.002){r.rampV=dy/Math.max(r.rampA,1e-4);r.rampA=0}else if(r.rampA>.09)r.rampV=0;r.y=fl}else if(r.y-fl>.12&&(r.rampV>1||r.y-fl>FAHR.kleben||nearLip(r))){r.ground=false;r.air=true;r.airT=0;r.trick=false;r.vy=r.rampV>1?Math.min(9,r.rampV*.95+1.4):0;r.rampV=0}else r.y=fl}
  const pr=r.idx/N;if(pr>.4&&pr<.6)r.cp=true;
  if(!r.fin&&r.prevPr>.85&&pr<.15&&r.cp){r.laps.push(r.lapT);r.cp=false;r.lapT=0;if(r.lap>=LAPS)finish(r);else{r.lap++;if(r.me){lapBanner(r.lap);beep(r.lap>=LAPS?1320:990,.2)}}}
  if(r.prevPr<.15&&pr>.85)r.cp=false;
  if(r.me&&!RACE.fw&&r.lap===LAPS&&r.cp&&!r.fin&&r.idx>=FW.at[0]&&r.idx<FW.at[1]){RACE.fw=true;FW.fire()}   // v18: the fireworks of the track, once per race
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


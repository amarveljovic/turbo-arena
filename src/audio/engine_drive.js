let warnNext=0;
const TYRE_SOUND={asphalt:[1,0],schnee:[.45,.5],eis:[2.1,.12]};   // ground: pitch of the tyre noise, how much of it one hears while just rolling
// (T, E, X: a test can pass its own clock, engine and effects, e.g. from an OfflineAudioContext, to render the sound of a recorded drive)
function sound(dt,T,E=ENG,X=SFX){if(T===undefined&&(!AC||!ENG))return;const t=T===undefined?AC.currentTime:T;const inc=st.inc;
  if(T===undefined){const off=muted||PAUSED,v=VOL.mus,fin=RACE.fin||RACE.wait;
    if(MUS.g){MUS.g.gain.setTargetAtTime(off||fin?0:v*(RACE.go?(inc?.16:.4):.1),t,fin?.8:.3);MUS.s.playbackRate.setTargetAtTime(st.lap>=LAPS&&RACE.go?1.07:1,t,1.5)}   // last lap: a bit faster
    if(MUS.mg)MUS.mg.gain.setTargetAtTime(!muted&&!PAUSED&&fin?v*.2:0,t,.8)}

  const thr=st.gas&&st.stun<=0&&!PAUSED&&!RACE.wait,spdF=RACE.go?st.spd/MAX:(RACE.charge?.5+Math.min(.4,(RACE.gasAt-RACE.cd)*.4):0);
  E.update(t,dt,thr,spdF,st.boost>0,!muted&&!PAUSED&&!RACE.wait,inc?.5:1,TUN[st.idx]?1:0);
  // one shared voice for the nearest rival: close riders are heard briefly and in their direction, far ones fade
  {let nr=null,nd=1e9;for(const r of racers){if(r.me||r.fin)continue;const d=dist2(r,st);if(d<nd&&Math.abs((r.ey+r.y)-(st.ey+st.y))<5){nd=d;nr=r}}
   if(nr){const d=Math.sqrt(nd),rx=nr.x-st.x,rz=nr.z-st.z,side=(rx*Math.cos(camYaw)-rz*Math.sin(camYaw))/Math.max(d,1);E.rival(t,!muted&&!PAUSED&&RACE.go,Math.max(0,1-d/26),Math.max(-1,Math.min(1,-side)),nr.spd/MAX,nr.boost>0,nr.model.kart?.94:1.2)}else E.rival(t,false,0,0,0,false)}
  if(X&&X.coast)X.coast(t,!muted&&!PAUSED&&RACE.go&&!st.gas&&st.ground&&st.stun<=0?Math.min(1,st.spd/MAX):0,Math.min(1,st.spd/MAX));
  const [tone,roll]=TYRE_SOUND[TRACK.surface(st.idx)]||TYRE_SOUND.asphalt;
  X.skid(t,PAUSED||!st.ground||st.stun>0?0:st.dDir?1:st.grass&&st.spd>10?.35:roll*Math.min(1,st.spd/MAX),st.lvl||0,muted,st.kn||0,tone);
  X.crowd(t,muted||PAUSED?0:TRACK.crowd(st.idx)*(RACE.go?.5:.35));
  if(T===undefined)ambience(t);
  // warning tone: beeps get denser exactly as the projectile closes in (time to impact)
  if(inc&&!PAUSED){if(t>=warnNext){if(T!==undefined)X.wbeep(t,inc.type,inc.t,PRJ[inc.type].hw);else sfx('wbeep',inc.type,inc.t,PRJ[inc.type].hw);warnNext=t+Math.max(.065,Math.min(.42,inc.t*.26))}}else warnNext=0}

// ---------- Traumgipfel: what happens on this track while the race runs (hooks of track/track_api.js) ----------
Object.assign(TRACK,{
  hemi:[1.35,1.15],
  grade:{sat:1.1,vig:.24,wb:[1,1,1.03],con:1.05,bloom:[.3,.55,.86]},
  step(dt){hazardsStep();walkersStep(dt)},
  rescueIdx:(r,i)=>i>=CANYON.from-26&&i<=CANYON.to+8?CANYON.land:i,   // over the canyon the guard carries on to the far side
  aiDodge:(r,lat,to)=>hazardsDodge(r,walkersDodge(r,to)),
  aiDrift:i=>i<CANYON.from-120||i>CANYON.land+40,
  frame(dt,t,f){SKY.tick(t,f);FORGE.time.value=t%1000;PROPS.tick();hazardsFrame(dt,t);walkersFrame(t)},
  tier(k){PROPS.scale=[1,.8,.62][k];PROPS.last=null},
  crowd:i=>within(i,PLACE.fest)||within(i,PLACE.fest2)||within(i,PLACE.ziel)?1:within(i,PLACE.dorf)||within(i,PLACE.schloss)?.5:0,
  section:i=>placeAt(i).name,
  map(line){for(const id of['mBrO','mBrW','mBr'])line(id,PLACE.bruecke.from,PLACE.bruecke.to);line('mTun',PLACE.hoehle.from,PLACE.hoehle.to)},
});

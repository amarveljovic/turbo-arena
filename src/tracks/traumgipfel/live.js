// ---------- Traumgipfel: what happens on this track while the race runs (hooks of track/track_api.js) ----------
// what one hears of the place itself: wind on the heights, little bells where something glows
const WINDY={see:.25,serpentinen:.6,grat:1,schloss:.5,bruecke:1,baum:.8,eis:.6},CHIMING={wald:.35,hoehle:1,warte:.7,baum:.45,eis:.3};
Object.assign(TRACK,{
  hemi:[1.35,1.15],
  grade:{sat:1.08,vig:.26,wb:[1.01,1,1.02],con:1.1,bloom:[.24,.5,.9]},
  step(dt){hazardsStep();walkersStep(dt)},
  rescueIdx:(r,i)=>i>=CANYON.from-26&&i<=CANYON.to+8?CANYON.land:i,   // over the canyon the guard carries on to the far side
  aiDodge:(r,lat,to)=>hazardsDodge(r,walkersDodge(r,to)),
  aiDrift:i=>i<CANYON.from-120||i>CANYON.land+40,
  frame(dt,t,f){SKY.tick(t,f);FORGE.time.value=t%1000;LAKEW.mat.uniforms.uT.value=t%5000;PROPS.tick();hazardsFrame(dt,t);walkersFrame(t);figuresFrame(dt,t,f)},
  load(job){for(const f of['natur','bauten','wunder'])job.glb('traum/'+f,g=>PROPS.models(g.scene))},
  ready(){PROPS.build();figuresBuild();lampHalos();lakeMirror()},
  tier(k){PROPS.scale=[1,.8,.62][k];PROPS.last=null},
  crowd:i=>within(i,PLACE.fest)||within(i,PLACE.fest2)||within(i,PLACE.ziel)?1:within(i,PLACE.dorf)||within(i,PLACE.schloss)?.5:0,
  wind:i=>WINDY[placeAt(i).id]||0,
  chimes:i=>CHIMING[placeAt(i).id]||0,
  music:{file:'music_traum',loop:[.25,26.696]},
  section:i=>placeAt(i).name,
  map(line){for(const id of['mBrO','mBrW','mBr'])line(id,PLACE.bruecke.from,PLACE.bruecke.to);line('mTun',PLACE.hoehle.from,PLACE.hoehle.to)},
});

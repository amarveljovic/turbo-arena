// node tests/tour.js outDir '[{"name":"05_tor","i":760,"lat":0},...]' [w h] [page]
// Race-camera pictures: the player drives (lane held) from 70 points before each index up to it, every frame rendered,
// so camera lag, drift and lights look like in a real race. Rivals stay far away unless "rivals":true.
// Extra per shot: "js" (code run before the picture, gets G and st), "steps" (frames after reaching the index), "hud":false hides the HUD.
// "pre" (code run before the drive starts, e.g. "st.lap=3;st.cp=true" for the fireworks of the last lap), "back" (points driven before the index, default 70).
const {chromium}=require('playwright');const fs=require('fs');
const out=process.argv[2]||'/tmp/res/tour',shots=JSON.parse(process.argv[3]||'[]'),W=+(process.argv[4]||956),H=+(process.argv[5]||440);
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+(process.argv[6]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});await p.waitForTimeout(800);
// the Meshy scenery streams in after the start screen: wait for it, a real race never starts earlier either
await p.waitForFunction(()=>!window.__map||!window.__map.busy,null,{timeout:180000}).catch(()=>console.log('map models not complete'));await p.waitForTimeout(400);
for(const s of shots){const info=await p.evaluate(async s=>{const G=window.__G,dt=1/60,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  G.reset();document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.RACE.t=20;G.racers.forEach(r=>r.go=true);
  const st=G.st,i0=G.idw(s.i-(s.back||70)),q=G.at(i0,s.lat||0);Object.assign(st,{x:q.x,z:q.z,idx:i0,spd:s.v||G.MAX,y:0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0});st.vh=st.h=G.yawAt(i0);
  if(s.deck){st.y=s.deck}
  if(s.pre)await (new Function('G','st',s.pre))(G,st);
  G.racers.forEach((r,k)=>{if(!r.me){if(s.rivals){const j=G.idw(s.i+8+k*7),qq=G.at(j,((k*5.3)%14)-7);Object.assign(r,{x:qq.x,z:qq.z,idx:j,pLat:undefined,spd:G.MAX*.9});r.vh=r.h=G.yawAt(j)}else{const j=G.idw(s.i+600+k*20),qq=G.at(j,0);Object.assign(r,{x:qq.x,z:qq.z,idx:j,pLat:undefined})}}});
  window.__norender=false;let t=0,n=0;
  while(n<400){const lat=G.latOf(st),he=wrap(st.vh-G.yawAt(st.idx+6));G.inp.steer=Math.max(-1,Math.min(1,(Math.max(-.3,Math.min(.3,((s.lat||0)-lat)*.06))-he)*5));G.inp.gas=true;G.inp.drift=false;
    for(const r of G.racers)if(!r.me){r.item=null;r.roll=0}
    G.step(dt);t+=dt;G.render(dt,t);n++;if(G.idw(st.idx-s.i)<5)break}
  if(s.js)await (new Function('G','st',s.js))(G,st);
  for(let k=0;k<(s.steps||0);k++){G.step(dt);t+=dt;G.render(dt,t)}
  G.render(dt,t);if(s.hud===false)document.querySelectorAll('#hud,.o,#bl2,#map,#tl,#tr').forEach(e=>e.style.visibility='hidden');
  return {idx:st.idx,lat:+G.latOf(st).toFixed(1),y:+st.y.toFixed(2),calls:G.R.info.render.calls,tris:G.R.info.render.triangles,out:window.__out}},s);
  await p.screenshot({path:out+'/'+s.name+'.png',timeout:90000,animations:'disabled'});console.log(s.name,JSON.stringify(info))}
await b.close()})();

// node tests/view.js out.png '[i,lat,height]' '[i,lat,height]' [w h] [page] [time] [race]   free camera picture for scenery work
// (race = 1: the race clock runs up to the given time first, so bell, clockwork and the cheer are in motion; the player stands at the camera):
// the camera stands at track index i, lat metres to the driver's left, at the given height, and looks at the second point
const {chromium}=require('playwright');const a=process.argv,out=a[2],from=JSON.parse(a[3]),to=JSON.parse(a[4]),W=+(a[5]||956),H=+(a[6]||440),tm=+(a[8]||5),race=+(a[9]||0);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+(a[7]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});await p.waitForTimeout(800);
await p.waitForFunction(()=>!window.__map||!window.__map.busy,null,{timeout:180000}).catch(()=>console.log('map models not complete'));
const info=await p.evaluate(([from,to,tm,race])=>{const G=window.__G;G.reset();document.querySelectorAll('#start,#hud,.o,#bl2,#map,#tl,#tr').forEach(e=>e.style.visibility='hidden');
  const st=G.st,q=G.at(G.idw(Math.round(from[0])),from[1]),t=G.at(G.idw(Math.round(to[0])),to[1]);{const dx=q.x-t.x,dz=q.z-t.z,l=Math.hypot(dx,dz)||1;Object.assign(st,{x:q.x+dx/l*7,z:q.z+dz/l*7,idx:G.idw(Math.round(from[0]))})} // the player stands 7 m behind the camera, out of the picture
  window.__norender=false;if(race){G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;for(let k=30;k>=0;k--){const tt=tm-k/60,B=G.BELL;G.RACE.t=tt;if(B){B.prev=B.ang;B.ang=B.amp*Math.sin(tt*2*Math.PI/B.per);B.lat=B.c+B.len*Math.sin(B.ang);B.h=B.piv-B.len*Math.cos(B.ang)}G.render(1/60,tt)}}else G.render(1/60,tm);const c=G.cam.clone();c.position.set(q.x,from[2],q.z);c.lookAt(t.x,to[2],t.z);c.updateMatrixWorld(true);
  // the game picks levels of detail from its own camera: set them for this one
  if(G.GARD)for(const s of G.GARD.pieces){const n=Math.hypot(q.x-s.x,q.z-s.z)-s.r<G.GARD.near;s.near.visible=n;s.far.visible=!n;if(s.bed)s.bed.visible=n}
  G.R.render(G.S,c);return {calls:G.R.info.render.calls,tris:G.R.info.render.triangles}},[from,to,tm,race]);
await p.screenshot({path:out,timeout:90000});console.log(JSON.stringify(info));await b.close()})();

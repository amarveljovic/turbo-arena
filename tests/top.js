// node tests/top.js out.png cx cz height [w h] [page] [tilt]   bird's-eye picture of a part of the map (scenery work): camera at (cx, height, cz) looking down
const {chromium}=require('playwright');const a=process.argv,out=a[2],cx=+a[3],cz=+a[4],hh=+a[5],W=+(a[6]||900),H=+(a[7]||900),tilt=+(a[9]||0);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+(a[8]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});await p.waitForTimeout(800);
await p.waitForFunction(()=>!window.__map||!window.__map.busy,null,{timeout:180000}).catch(()=>console.log('map models not complete'));
const info=await p.evaluate(([cx,cz,hh,tilt])=>{const G=window.__G;G.reset();document.querySelectorAll('#start,#hud,.o,#bl2,#map,#tl,#tr').forEach(e=>e.style.visibility='hidden');
  window.__norender=false;G.render(1/60,5);const c=G.cam.clone();c.fov=50;c.aspect=innerWidth/innerHeight;c.near=1;c.far=3000;c.updateProjectionMatrix();c.position.set(cx,hh,cz+tilt);c.up.set(0,0,-1);c.lookAt(cx,0,cz);c.updateMatrixWorld(true);
  G.S.traverse(o=>{o.frustumCulled=false});if(G.GARD)for(const q of G.GARD.pieces){q.near.visible=true;q.far.visible=false;if(q.bed)q.bed.visible=true}G.R.render(G.S,c);return {calls:G.R.info.render.calls}},[cx,cz,hh,tilt]);
await p.screenshot({path:out,timeout:90000});console.log(JSON.stringify(info));await b.close()})();

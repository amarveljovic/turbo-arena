// node tests/lineup.js out.png [view]   all 12 racers in two rows from ONE camera (size comparison). view = back|side|front|top (default back). needs the harness on :8765
const {chromium}=require('playwright');const view=process.argv[3]||'back';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1400,height:700}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:170000});await p.waitForTimeout(5000);
await p.evaluate(v=>{const G=window.__G,st=G.st;document.getElementById('start').classList.remove('on');document.querySelectorAll('#hud,.o,#bl2,#map,#tl,#tr').forEach(e=>e.style.visibility='hidden');
 G.step(1/60);const R=G.racers,a=R[0].h!==undefined?R[0].h:st.vh,x0=st.x,z0=st.z,ey=st.ey;const fx=Math.sin(st.vh),fz=Math.cos(st.vh),rx=Math.cos(st.vh),rz=-Math.sin(st.vh);
 R.forEach((r,i)=>{const col=i%6,row=Math.floor(i/6),l=(col-2.5)*3.5,f=row*-6.5;r.x=x0+rx*l+fx*f;r.z=z0+rz*l+fz*f;r.vh=st.vh;r.h=st.vh;r.spd=0;r.ey=ey;r.y=0});
 window.__norender=false;const c=G.cam.clone();const cx=x0+fx*-3.5,cz=z0+fz*-3.5;
 const P={back:[cx-fx*15,ey+5.5,cz-fz*15],front:[cx+fx*15,ey+5,cz+fz*15],side:[cx+rx*22,ey+4,cz+rz*22],top:[cx,ey+30,cz]}[v];
 G.render(1/60,0);c.position.set(P[0],P[1],P[2]);c.lookAt(cx,ey+1,cz);c.updateMatrixWorld();G.R.render(G.S,c);window.__norender=true},view);
await p.screenshot({path:process.argv[2]||'/tmp/lineup.png',timeout:120000});await b.close()})();

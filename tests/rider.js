// node tests/rider.js out.png '{"steer":1,"sim":2,"az":2.4,"el":1.3,"d":3.2}'   close-up of the player's rider (needs the harness on :8765)
// rider = name of the rider to play (default AyVe); steer = held steering (-1..1), sim = seconds driven first, az = camera angle around the car (0 = behind, 1.57 = left side), el = height, d = distance
const {chromium}=require('playwright');const o=JSON.parse(process.argv[3]||'{}');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:o.w||800,height:o.h||500}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('C',m.text().slice(0,160))});
await p.addInitScript(R=>{window.__rider=R;window.__noloop=true;window.__norender=true;window.__noqa=true;localStorage.setItem('ta_save_v1',JSON.stringify({v:1,gems:0,races:0,wins:0,podiums:0,best:{},unlocked:[],credited:[],gfx:null,first:1,rider:R||'AyVe'}))},o.rider);
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});
const info=await p.evaluate(async o=>{const G=window.__G,st=G.st;document.getElementById('start').classList.remove('on');document.querySelectorAll('#hud,.o,#bl2,#map,#tl,#tr').forEach(e=>e.style.visibility='hidden');G.RACE.wait=false;G.RACE.cd=.05;
 let t=0;for(let k=0;k<(o.sim||2)*60;k++){G.inp.gas=true;G.inp.steer=k>30?(o.steer||0):0;G.step(1/60);t+=1/60;if(k%2==0){window.__norender=false;G.render(1/60,t);window.__norender=true}}
window.__norender=false;G.render(1/60,t);const c=G.cam.clone(),a=st.vh+Math.PI+(o.az||0),d=o.d||3.2;c.position.set(st.x+Math.sin(a)*d,st.ey+st.y+(o.el||1.4),st.z+Math.cos(a)*d);c.lookAt(st.x,st.ey+st.y+(o.ly||1.1),st.z);c.updateMatrixWorld();G.R.render(G.S,c);
 return {rig:!!(G.racers[0].model.rd&&G.racers[0].model.rd.dv&&G.racers[0].model.rd.dv.rg)}},o);console.log(JSON.stringify(info));await p.screenshot({path:process.argv[2],timeout:120000});await b.close()})();

// node mini.js <out.png> [secs] : autopilot race for <secs>, then one screenshot (dpr 3) + crop of the minimap
const {chromium}=require('playwright');const out=process.argv[2],secs=+(process.argv[3]||20);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:956,height:440},deviceScaleFactor:2,hasTouch:true,isMobile:true})).newPage();p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(2)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
const r=await p.evaluate(secs=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);window.__auto=true;
 for(let i=0;i<secs*60-40;i++)G.step(1/60);window.__norender=false;for(let i=0;i<40;i++){G.step(1/60);G.render(1/60,G.RACE.t)}
 const m=document.getElementById('map');const q=m?m.getBoundingClientRect():null;return{idx:G.st.idx,place:G.st.place,box:q&&[q.x,q.y,q.width,q.height],id:m&&m.id}},secs);
console.log(JSON.stringify(r));await p.screenshot({path:out,timeout:120000});
if(r.box){await p.screenshot({path:out.replace('.png','_map.png'),clip:{x:r.box[0]-6,y:r.box[1]-6,width:r.box[2]+12,height:r.box[3]+12},timeout:120000})}
await b.close()})();

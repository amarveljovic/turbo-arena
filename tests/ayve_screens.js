// node tests/ayve_screens.js outPrefix   AyVe in the rider picker and on the podium (needs the harness on :8765)
const {chromium}=require('playwright');const pre=process.argv[2]||'/tmp/as';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:956,height:440}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/GL Driver|stall/.test(m.text()))errs.push(m.text().slice(0,200))});
await p.addInitScript(()=>{window.__noloop=true});
await p.goto('http://localhost:8765/index.html',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&window.__G.BOOT&&window.__G.BOOT.ready,null,{timeout:170000});
await p.evaluate(async()=>{const G=window.__G;G.garageOpen('fahrer');let t=0;for(let k=0;k<60;k++)G.step(1/60);G.render(1/60,t)});await p.screenshot({path:pre+'_pick.png',timeout:120000});
await p.evaluate(async()=>{const G=window.__G;document.getElementById('pickGo')&&0;G.reset();G.RACE.wait=false;G.RACE.cd=.05;let t=0;for(let k=0;k<120;k++){G.step(1/60);t+=1/60}G.ceStart();for(let k=0;k<60*4;k++){G.step(1/60);t+=1/60}G.render(1/60,t)});await p.screenshot({path:pre+'_podium.png',timeout:120000});
console.log(JSON.stringify({errs:errs.slice(0,5)}));await b.close()})();

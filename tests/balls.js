// node tests/balls.js out_prefix [item1,item2] : player hangs/throws the given items; screenshots hang + flight (harness on :8765)
const {chromium}=require('playwright');const items=(process.argv[3]||'gball,rball').split(',');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
await p.waitForFunction(()=>Object.keys(window.__G.MSH).length>=14&&!window.__G.MSH.queue.length,null,{timeout:150000}).catch(()=>console.log('models not all loaded'));
for(const k of items){
 await p.evaluate(async k=>{const G=window.__G,st=G.st;document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;for(let i=0;i<200;i++){G.inp.gas=true;G.step(1/60)}st.item=null;st.item2=null;G.grant(st,k);G.hudItem();window.__norender=false;for(let i=0;i<45;i++){G.step(1/60);G.render(1/60,i/60)}window.__norender=true},k);
 await p.screenshot({path:process.argv[2]+'_'+k+'_halten.png',timeout:20000});
 await p.evaluate(()=>{const G=window.__G;window.__norender=false;G.useItem(G.st);for(let i=0;i<14;i++){G.step(1/60);G.render(1/60,3+i/60)}window.__norender=true});
 await p.screenshot({path:process.argv[2]+'_'+k+'_flug.png',timeout:20000});}
await b.close()})();

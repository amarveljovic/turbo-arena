// node tests/itemshow.js outprefix key1,key2,...  : holds each item (slot 1) and the next (slot 2), shots of the HUD corner + the kart from behind (harness on :8765)
const {chromium}=require('playwright');const out=process.argv[2],keys=(process.argv[3]||'turbo,comet,hammer,double').split(',');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:800,height:450}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});
await p.waitForFunction(()=>window.__G.MSH&&!window.__G.MSH.queue.length,null,{timeout:200000}).catch(()=>console.log('models not loaded'));await p.waitForTimeout(2500);
await p.evaluate(()=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05;for(let k=0;k<150;k++){G.inp.gas=true;G.step(1/60)}window.__t=2.5});
for(let i=0;i<keys.length;i++){const k=keys[i],k2=keys[(i+1)%keys.length];
 await p.evaluate(([k,k2])=>{const G=window.__G,st=G.st;st.item=null;st.item2=null;G.grant(st,k,3);G.grant(st,k2,3);G.hudItem();window.__norender=false;for(let j=0;j<6;j++)G.render(1/60,window.__t+=1/60)},[k,k2]);
 await p.waitForTimeout(300);await p.evaluate(()=>{for(let j=0;j<3;j++)window.__G.render(1/60,window.__t+=1/60)});
 console.log(k,await p.evaluate(()=>document.getElementById('itemIcon').innerHTML.slice(0,40)));await p.screenshot({path:out+'_'+k+'.png',timeout:90000});}
await b.close()})();

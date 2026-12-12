// node tests/caps.js out.png  : player holds the 3-pack, shows the orbiting capsules and the HUD pictures (harness on :8765)
const {chromium}=require('playwright');const n=+(process.argv[3]||3);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:800,height:450}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('icon'))console.log('C',m.text().slice(0,160))});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});
await p.waitForFunction(()=>window.__G.MSH&&window.__G.MSH.turbo&&!window.__G.MSH.queue.length,null,{timeout:150000}).catch(()=>console.log('model not loaded'));await p.waitForTimeout(1500);
const info=await p.evaluate(async n=>{const G=window.__G,st=G.st;document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05;let t=0;
 for(let k=0;k<150;k++){G.inp.gas=true;G.step(1/60);t+=1/60}
 st.item=null;st.item2=null;G.grant(st,'turbo3',n);G.hudItem();window.__norender=false;for(let k=0;k<4;k++){G.render(1/60,t+k/60)}
 let mm=null;try{G.MSH.turbo.traverse(o=>{if(o.isMesh)mm={c:o.material.color.getHexString(),map:!!o.material.map,uv:o.geometry.attributes.uv&&o.geometry.attributes.uv.array.slice(0,6),n:o.geometry.attributes.position.count}})}catch(e){mm=String(e)}
 return {mm,slot:document.getElementById('itemIcon').innerHTML.replace(/src="[^"]*"/g,'src=…'),orb:st.orb?st.orb.children.filter(c=>c.visible).length:null}},n);console.log(JSON.stringify(info));await p.screenshot({path:process.argv[2],timeout:120000});await b.close()})();

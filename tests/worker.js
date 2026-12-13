// v21.4: tunnel worker model: loads, swaps in, screenshot beside it. node tests/worker.js out.png (test copy on :8765)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:844,height:390}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__noloop=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
await p.waitForFunction(()=>typeof window.__G.MSH!=='undefined'?!!window.__G.MSH.worker:true,null,{timeout:60000}).catch(()=>{});
const r=await p.evaluate(async()=>{const G=window.__G;const c=G.critters[0];G.RACE.wait=false;const st=G.st;const q=G.at(c.i-5,c.lat+(c.lat>0?-3.5:3.5));Object.assign(st,{x:q.x,z:q.z,idx:c.i-5,spd:0,y:0,vy:0,ground:true,air:false});st.vh=st.h=G.yawAt(c.i-5);
 for(let i=0;i<4;i++){G.step(.016);G.render(.016)}await new Promise(r=>setTimeout(r,300));G.render(.016);return {n:c.m.children.length,meshes:c.m.children.filter(o=>o.isMesh).length}});
console.log(JSON.stringify(r),errs);await p.evaluate(()=>{document.getElementById('start').style.display='none'});await p.screenshot({path:process.argv[2]||'/tmp/worker.png'});await b.close()})()

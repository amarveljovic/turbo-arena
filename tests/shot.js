// node shot.js out.png '{"w":956,"h":440,"touch":true,"sim":6,"start":false,"js":"..."}'
const {chromium}=require('playwright');const o=JSON.parse(process.argv[3]||'{}');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:o.w||956,height:o.h||440},hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:o.dpr||1});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+(o.page||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
const info=await p.evaluate(async o=>{const G=window.__G;if(!o.start){document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05}
 let t=0;for(let k=0;k<(o.sim||0)*60;k++){if(o.gas!==false)G.inp.gas=true;G.step(1/60);t+=1/60}
 if(o.js)await (new Function('G',o.js))(G);
 window.__norender=false;G.render(1/60,t);G.render(1/60,t+.02);
 const c=document.getElementById('c');return {cw:c.width,ch:c.height,cssw:c.clientWidth,cssh:c.clientHeight,iw:innerWidth,ih:innerHeight,idx:G.st.idx}},o);
console.log(JSON.stringify(info));await p.screenshot({path:process.argv[2]});await b.close()})();

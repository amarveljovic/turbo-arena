// node tests/q.js '<js body, gets G, returns a value>' [page]   prints the value as JSON (track numbers for scenery work)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:478,height:220}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/'+(process.argv[3]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
console.log(JSON.stringify(await p.evaluate(src=>(new Function('G',src))(window.__G),process.argv[2])));await b.close()})();

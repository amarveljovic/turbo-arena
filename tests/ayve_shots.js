// node tests/ayve_shots.js outdir   -> renders the AyVe character viewer from several sides/poses (needs a server on :8765 serving the repo root)
const {chromium}=require('playwright');const fs=require('fs');const out=process.argv[2]||'/tmp/ayve';fs.mkdirSync(out,{recursive:true});
const SHOTS=(process.argv[3]?JSON.parse(process.argv[3]):[['front','sitz'],['side','sitz'],['back','sitz'],['face','sitz'],['kart','sitz'],['kart','drift'],['kart','turbo'],['three','jubel']]);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [cam,pose,extra] of SHOTS){const p=await (await b.newContext({viewport:{width:640,height:480}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{const t=m.text();if(/ERR|ready/.test(t))console.log(cam,pose,t.slice(0,200))});
 await p.goto(`http://localhost:8766/tests/ayve_viewer.html?cam=${cam}&pose=${pose}&w=640&h=480${extra||''}`);await p.waitForFunction(()=>window.__ready,null,{timeout:60000});await p.screenshot({path:`${out}/${cam}_${pose}.png`});await p.close()}
await b.close()})();

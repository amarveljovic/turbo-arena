const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})).newPage();
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('C',m.text().slice(0,200))});
await p.goto('http://localhost:8765/',{waitUntil:'load'});
for(let i=0;i<14;i++){await p.waitForTimeout(5000);console.log(i*5+5,'s',await p.evaluate(()=>document.getElementById('startBtn').textContent+' | disabled='+document.getElementById('startBtn').disabled))}
await b.close()})();

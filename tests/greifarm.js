// node tests/greifarm.js out_prefix : Greifarm (hook) hangs on the rear, extends to the rider ahead, steals his item (harness on :8765)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/warn|error/i.test(m.type()))console.log(m.text())});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true;window.__noqa=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});
await p.waitForFunction(()=>Object.keys(window.__G.MSH).length>=14&&!window.__G.MSH.queue.length,null,{timeout:150000}).catch(()=>console.log('models not all loaded'));
const o=process.argv[2]||'/tmp/ga/t';
console.log(await p.evaluate(async()=>{const G=window.__G,st=G.st;document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.cd=.05;for(let i=0;i<200;i++){G.inp.gas=true;G.step(1/60)}
 st.item=null;st.item2=null;G.grant(st,'hook');G.hudItem();const q=G.aheadOf(st);if(!q)return 'no one ahead (place '+st.place+')';q.item='oil';q.roll=0;q.icount=0;
 // put the rider ahead 12 m in front of the player
 window.__q=q;q.ai.useT=999;window.__norender=false;for(let i=0;i<30;i++){G.step(1/60);G.render(1/60,i/60)}window.__norender=true;return 'gap '+(q.prog-st.prog).toFixed(1)+' item '+q.item+' mine '+st.item}));
await p.screenshot({path:o+'_halten.png'});
for(const n of [6,6,6,6,6,6,6,6,6,10,30]){await p.evaluate(n=>{const G=window.__G;window.__norender=false;if(!window.__used){window.__used=1;window.__q.item='oil';window.__q.roll=0;G.useItem(G.st);console.log('used: X16',G.X16.length,'item',G.st.item,'stun',G.st.stun,'go',G.RACE.go)}window.__q.ai.useT=999;for(let i=0;i<n;i++){G.step(1/60);G.render(1/60,2+i/60)}window.__norender=true},n);await p.screenshot({path:o+'_f'+n+'_'+Math.random().toString(36).slice(2,4)+'.png'})}
console.log(await p.evaluate(()=>{const G=window.__G,q=window.__q;return JSON.stringify({qi:q.item,qroll:q.roll,fin:q.fin,fall:q.fall,sh:q.shield,prot:q.prot,inv:q.inv,gem:q.gems})+' after: mine '+G.st.item+' / theirs '+window.__q.item+' / X16 '+G.X16.length}));
await b.close()})();

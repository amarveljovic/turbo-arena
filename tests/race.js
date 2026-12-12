const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:956,height:440}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});
const r=await p.evaluate(()=>{const G=window.__G;G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);window.__auto=true;window.__hitLog=[];let t=0;const prev={},cnt={pick:0,two:0,hang:0};
 while(t<190){G.step(1/60);t+=1/60;for(const q of G.racers){if(q.roll>0&&!prev[q.id])cnt.pick++;prev[q.id]=q.roll>0;if(q.item2)cnt.two++;if(G.HANG.includes(q.item))cnt.hang++}if(G.racers.every(r=>r.fin))break}
 return {cnt,hits:window.__hitLog.length,t:+t.toFixed(1),racers:G.racers.map(r=>({n:r.name,me:!!r.me,fin:!!r.fin,lap:r.lap,laps:r.laps.map(x=>+x.toFixed(1)),idx:r.idx}))}});
console.log('t',r.t,'Boxen',r.cnt.pick,'Treffer',r.hits,'Bilder mit 2. Item',r.cnt.two,'mit Hänger',r.cnt.hang);r.racers.forEach(x=>console.log(JSON.stringify(x)));await b.close()})();

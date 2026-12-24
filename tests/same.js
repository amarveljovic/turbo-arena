// node tests/same.js [seite] [port=8765]   Gleichheits-Prüfung für Umbauten OHNE Spieländerung (Testseite mit tests/mk.py bauen und per http.server bereitstellen).
// Gibt eine Zeile aus: Szene (Objekt-/Dreieckszahl + Hash über Typ, Name, Lage, Geometrie, Material) und Rennsimulation mit festem Zufall
// (2 Seeds, je 2-2,5 Minuten Rennzeit, KI fährt alle, Items an; Zustand aller 12 Fahrer alle 5 s gehasht). Zwei Stände sind gleich, wenn die Zeile gleich ist.
const {chromium}=require('playwright');
(async()=>{const [page='',port=8765]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:956,height:440}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:'+port+'/'+page,{waitUntil:'load'});
await p.waitForFunction(()=>window.__G&&window.__G.BOOT&&window.__G.BOOT.ready,null,{timeout:150000});await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{const G=window.__G;const hs=s=>{let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return x>>>0};const f=v=>Math.round(v*1000)/1000;
G.reset();const S=G.S;S.updateMatrixWorld(true);let n=0,tris=0,h=0;
S.traverse(o=>{n++;let s=o.type+'|'+o.name+'|'+o.visible+'|'+o.matrixWorld.elements.map(f).join(',');
 if(o.geometry){const g=o.geometry,pos=g.attributes.position;s+='|'+(pos?pos.count:0)+'|'+(g.index?g.index.count:0);if(pos&&pos.count){let a=0;const arr=pos.array;for(let i=0;i<arr.length;i+=Math.max(1,Math.floor(arr.length/97)))a+=arr[i];s+='|'+f(a);tris+=(g.index?g.index.count:pos.count)/3}}
 if(o.material){const m=Array.isArray(o.material)?o.material[0]:o.material;s+='|'+m.type+'|'+(m.color?m.color.getHexString():'')+'|'+m.opacity+'|'+(m.emissive?m.emissive.getHexString():'')}
 if(o.isInstancedMesh)s+='|I'+o.count;h=(h+hs(s))>>>0});
const sims=[[5,7200],[11,9000]].map(([seed,steps])=>{let a=seed>>>0;Math.random=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);window.__auto=true;let d='';const q=x=>Math.round(x*100)/100;
 for(let i=0;i<steps;i++){G.step(1/60);if(i%300===299)d+=G.racers.map(r=>[q(r.x),q(r.z),q(r.y),q(r.h),q(r.spd),r.lap,r.item||'-',r.gems,r.falls||0].join(',')).join(';')+'|';if(G.racers.every(r=>r.fin))break}
 return hs(d)});
return {scene:{n,tris:Math.round(tris),hash:h},sims}});
console.log(JSON.stringify({errs,...r}));await b.close()})();

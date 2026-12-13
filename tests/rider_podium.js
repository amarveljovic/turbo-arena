const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:956,height:440}});const p=await ctx.newPage();
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.addInitScript(()=>{window.__noloop=true;localStorage.setItem('ta_save_v1',JSON.stringify({v:1,gems:0,races:0,wins:0,podiums:0,best:{},unlocked:[],credited:[],gfx:null,first:1,rider:'Nori'}))});
await p.goto('http://localhost:8765/index.html',{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&window.__G.BOOT&&window.__G.BOOT.ready,null,{timeout:170000});
const r=await p.evaluate(async()=>{const G=window.__G,o={};o.me=G.racers[0].name;o.names=G.racers.map(r=>r.name).join();o.skin=G.racers[0].model.skin&&G.racers[0].model.skin.file;o.ayve=G.racers.find(r=>r.name==='AyVe').model.skin&&1;
 G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);window.__auto=true;
 let t=0,fin=false;for(let k=0;k<60*400&&!G.RACE.fin;k++){G.step(1/60);t+=1/60;if(k%30===0)G.render(1/60,t)}
 o.fin=G.RACE.fin;o.place=G.racers[0].place;o.t=Math.round(t);
 // ceremony runs from finish() timer: wait via manual start
 G.ceStart();let mx=0;for(let k=0;k<60*9;k++){const a=performance.now();G.step(1/60);G.render(1/60,t+=1/60);mx=Math.max(mx,performance.now()-a)}
 o.card=document.getElementById('res').classList.contains('on');o.cer=G.CER.on;o.mx=Math.round(mx);
 document.getElementById('again').click();o.cer2=G.CER.on;o.vis=G.racers.every(r=>r.model.K.visible);o.gems=G.gems.every(g=>g.m.visible);o.res=document.getElementById('res').classList.contains('on');
 return o});console.log(JSON.stringify(r));await b.close()})();

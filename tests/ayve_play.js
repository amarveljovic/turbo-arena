// node tests/ayve_play.js outPrefix [seconds] [rider]   AyVe in a short autopilot race: errors, rig present, frames at the first drift / boost / item throw (needs the harness on :8765)
const {chromium}=require('playwright');const pre=process.argv[2]||'/tmp/ap',secs=+(process.argv[3]||40);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:900,height:560}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/GL Driver|stall/.test(m.text()))errs.push(m.text().slice(0,200))});
await p.addInitScript(R=>{window.__noloop=true;window.__norender=true;window.__noqa=true;window.__auto=true;if(R)localStorage.setItem('ta_save_v1',JSON.stringify({v:1,gems:0,races:0,wins:0,podiums:0,best:{},unlocked:[],credited:[],gfx:null,first:1,rider:R}))},process.argv[4]);
await p.goto('http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:120000});
await p.evaluate(()=>{const G=window.__G;document.getElementById('start').classList.remove('on');G.RACE.wait=false;G.RACE.cd=.05;window.__t=0;G.st.ai=Object.assign({},G.racers.find(r=>!r.me).ai);
  window.__adv=(n,show)=>{const r=G.racers[0];for(let k=0;k<n;k++){G.step(1/60);window.__t+=1/60;if(show&&k%3==0){window.__norender=false;G.render(1/60,window.__t);window.__norender=true}}window.__norender=false;G.render(1/60,window.__t);window.__norender=true;
    return {t:+window.__t.toFixed(1),spd:+r.spd.toFixed(1),dDir:r.dDir,boost:r.boost,steer:+r.steer.toFixed(2),item:!!r.item,place:r.place,ex:r.model.rd.dv.fc&&r.model.rd.dv.fc.ex}}});
const got={};let n=0,last=null;const log=[];
for(let s=0;s<secs*2;s++){last=await p.evaluate(()=>window.__adv(30,false));
  const ev=last.dDir&&!got.drift&&last.t>3?'drift':last.boost>0&&!got.boost&&last.t>3?'boost':null;
  if(ev){got[ev]=1;await p.evaluate(()=>window.__adv(24,true));await p.screenshot({path:`${pre}_${ev}.png`});log.push(ev+'@'+last.t)}
  if(s==3){await p.evaluate(()=>window.__adv(10,true));await p.screenshot({path:`${pre}_start.png`})}}
const info=await p.evaluate(()=>{const G=window.__G,r=G.racers[0],i=G.R.info.render;return {rig:!!(r.model.rd&&r.model.rd.dv&&r.model.rd.dv.rg),tris:i.triangles,calls:i.calls,t:window.__t}});
console.log(JSON.stringify({info,log,last}),errs.slice(0,5));await b.close()})();

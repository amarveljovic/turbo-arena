// AI check: full races in logic-only mode; per rider: finish time, laps, items used by kind, drift turbos, jumps with trick, hits taken
//   node ai.js [races] [page]
const {chromium}=require('playwright');const n=+(process.argv[2]||2);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:640,height:295}});const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.message)});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+(process.argv[3]||''),{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:110000});await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:110000});
for(let k=0;k<n;k++){const r=await p.evaluate(()=>{const G=window.__G,R=G.racers;G.restart?G.restart():G.reset();G.RACE.wait=false;G.RACE.cd=.05;G.st.ai=Object.assign({},R.find(r=>!r.me).ai);window.__auto=true;
  const S=R.map(()=>({items:{},drift:[0,0,0],tricks:0,jumps:0,hits:{},boxes:0,wallT:0}));const prev=R.map(r=>({item:null,roll:0,stun:0,air:false,dDir:0,dT:0,trick:false}));let t=0;const lead=[];
  while(t<200){G.step(1/60);t+=1/60;R.forEach((r,i)=>{const q=prev[i],s=S[i];
     if(q.item&&!r.item&&r.roll<=0)s.items[q.item]=(s.items[q.item]||0)+1;if(r.roll>0&&q.roll<=0)s.boxes++;
     if(r.stun>0&&q.stun<=0)s.hits[r.stunType]=(s.hits[r.stunType]||0)+1;
     if(q.dDir&&!r.dDir&&r.stun<=0){const lv=q.dT>=G.LV[2]?3:q.dT>=G.LV[1]?2:q.dT>=G.LV[0]?1:0;if(lv)s.drift[lv-1]++}
     if(r.air&&!q.air)s.jumps++;if(r.trick&&!q.trick)s.tricks++;
     if(Math.abs(G.latOf(r))>G.WL[r.idx]-1.3)s.wallT+=1/60;
     q.item=r.item;q.roll=r.roll;q.stun=r.stun;q.air=r.air;q.dDir=r.dDir;q.dT=r.dT;q.trick=r.trick});
   if(Math.round(t*60)%600===0)lead.push(G.standings()[0].name);if(R.every(r=>r.fin))break}
  return{t:+t.toFixed(1),lead,rows:G.standings().map(r=>{const i=R.indexOf(r),s=S[i];return{n:r.name,me:!!r.me,fin:!!r.fin,tot:+(r.tot||0).toFixed(1),best:r.laps.length?+Math.min(...r.laps).toFixed(1):null,items:s.items,boxes:s.boxes,drift:s.drift,jumps:s.jumps,tricks:s.tricks,hits:s.hits,wall:+s.wallT.toFixed(1),falls:r.falls||0,gems:r.gems}})}});
 console.log('race',k+1,'t',r.t,'leaders every 10 s:',r.lead.join(' > '));r.rows.forEach((x,i)=>console.log(String(i+1).padStart(2),JSON.stringify(x)))}
console.log('errors',errs.length);await b.close();process.exit(errs.length?2:0)})();

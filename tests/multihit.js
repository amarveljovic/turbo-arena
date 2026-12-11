// node tests/multihit.js [page] -> frame costs when several riders are hit at once (v15.1 acceptance)
// Three rivals drop mines in front of the player; then four riders (player + 3) are hit by items in the same frame; frames are drawn (SwiftShader: relative values only).
// Reports: how many riders were hit in the same frame, the frame times around those hits vs the median, new shader programs.
const {chromium}=require('playwright');const page=process.argv[2]||'';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:478,height:220}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+page,{waitUntil:'load'});await p.waitForFunction(()=>window.__G&&(!window.__G.BOOT||window.__G.BOOT.ready),null,{timeout:150000});await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{const G=window.__G,R=G.R,gl=R.getContext(),dt=1/60;window.__noqa=true;if(G.QA)G.QA.done=true;if(G.setTier)G.setTier(0);
  document.getElementById('start').classList.remove('on');G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);window.__norender=false;R.info.autoReset=false;
  const st=G.st,rv=G.racers.filter(r=>!r.me);const put=(r,i,lat,v)=>{const q=G.at(i,lat);Object.assign(r,{x:q.x,z:q.z,idx:i,spd:v,y:0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,pLat:undefined,dDir:0,dT:0,boost:0,stun:0,recover:0,hitProt:0,shield:0});r.vh=r.h=G.yawAt(i)};
  rv.forEach((r,k)=>put(r,1500+k*30,0,0));put(st,20,0,30);
  [[-6,0],[0,1],[6,2]].forEach(([lat],k)=>{const r=rv[k];put(r,66,lat,1);r.item='mine';r.roll=0});put(rv[3],30,-2.1,30);put(rv[4],30,2.1,30);put(st,30,0,30);
  let t=0;const fr=[],hits=[],p0=R.info.programs.length;
  for(let k=0;k<180;k++){if(k===2)for(let j=0;j<3;j++)G.useItem(rv[j]);    const s0=G.racers.map(r=>r.stun>0);if(k===90){put(rv[5],G.st.idx+3,-4,30);for(const q of [st,rv[3],rv[4],rv[5]]){q.hitProt=0;q.recover=0;q.stun=0;q.gems=10;G.hitRacer(q,['mine','ball','drone','slip'][[st,rv[3],rv[4],rv[5]].indexOf(q)])}}
G.inp.gas=true;G.inp.steer=0;for(const r of rv.slice(0,3))r.spd=Math.min(r.spd,2);
    const a=performance.now();G.step(dt);R.info.reset();G.render(dt,t);gl.finish();const e=performance.now()-a;t+=dt;fr.push(e);
    const n=G.racers.filter((r,i)=>r.stun>0&&!s0[i]).length;if(n)hits.push([k,n]);if(k%30===0)await new Promise(r=>setTimeout(r,0))}
  const srt=fr.slice(10).sort((a,b)=>a-b),med=srt[srt.length>>1];const hf=hits.map(([k,n])=>({frame:k,riders:n,ms:+fr[k].toFixed(1),next:+(fr[k+1]||0).toFixed(1)}));
  return {median:+med.toFixed(1),max:+Math.max(...fr.slice(10)).toFixed(1),hits:hf,newPrograms:R.info.programs.length-p0,gems:G.racers.slice(0,6).map(r=>r.gems)}});
console.log(JSON.stringify(r));await b.close()})();

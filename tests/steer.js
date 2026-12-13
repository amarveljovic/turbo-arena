// node tests/steer.js [page]  -> steering response numbers (Phase 0)
// 1) Straight: quick left-right-left with full input (0.2 s / 0.4 s / 0.2 s) at top speed on the start straight.
//    Reports: time until the yaw rate reaches 50 % / 90 % of its steady value after a step, time from a reversal of the
//    input until the travel direction turns the other way, the largest change of the shown body yaw between two frames.
// 2) Right drift in the stadium bend, Gas + Drift held: input alternates tight / wide / tight / wide (0.6 s each).
//    Reports: time until the driven curvature has moved 50 % / 90 % of the way to the new value after each change.
const {chromium}=require('playwright');const page=process.argv[2]||'',OV=JSON.parse(process.argv[3]||'{}');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:280}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+page,{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
const res=await p.evaluate(OV=>{const G=window.__G,dt=1/60;for(const k in OV)for(const q in OV[k])G[k][q]=OV[k][q];
  function setup(i0,lat0,v){G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);
    G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(1500+k*30,0);r.x=q.x;r.z=q.z;r.idx=1500+k*30;r.item=null}});
    const st=G.st,q=G.at(i0,lat0);Object.assign(st,{x:q.x,z:q.z,idx:i0,spd:v,y:0,ground:true,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null});st.vh=st.h=G.yawAt(i0);return st}
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // 1) straight
  let st=setup(20,0,G.MAX||35.5);const rec=[];let t=0;const prog=[[0,0],[.3,1],[.5,-1],[.9,1],[1.1,0]];
  for(let k=0;k<150;k++){let s=0;for(const e of prog)if(t>=e[0])s=e[1];G.inp.steer=s;G.inp.gas=true;G.inp.drift=false;const vh0=st.vh,h0=st.h;G.step(dt);t+=dt;
    rec.push({t,s,yr:wrap(st.vh-vh0)/dt,dh:Math.abs(wrap(st.h-h0)),lat:G.latOf(st),spd:st.spd})}
  const steady=1.29*(G.MAX||35.5)/36.6*0+Math.max(...rec.filter(r=>r.t>.3&&r.t<.5).map(r=>r.yr));
  const tReach=(t0,sign,f)=>{const r=rec.find(r=>r.t>t0&&r.yr*sign>=steady*f);return r?Math.round((r.t-t0)*1000):null};
  const tFlip=(t0,sign)=>{const r=rec.find(r=>r.t>t0&&r.yr*sign>0);return r?Math.round((r.t-t0)*1000):null};
  const straight={speed:+rec[5].spd.toFixed(2),steadyYaw:+steady.toFixed(3),
    links50:tReach(.3,1,.5),links90:tReach(.3,1,.9),wende_LR:tFlip(.5,-1),rechts50:tReach(.5,-1,.5),wende_RL:tFlip(.9,1),links50b:tReach(.9,1,.5),
    latMin:+Math.min(...rec.map(r=>r.lat)).toFixed(2),latMax:+Math.max(...rec.map(r=>r.lat)).toFixed(2),maxBodyYawPerFrameDeg:+(Math.max(...rec.map(r=>r.dh))*57.3).toFixed(2)};
  // 2) drift: right bend (stadium), right drift, alternate tight/wide
  st=setup(200,4,34);t=0;const d=[];const seq=[[0,0,0],[.5,-.6,1],[1.2,-1,1],[1.8,1,1],[2.4,-1,1],[3.0,1,1],[3.6,-1,1],[4.2,1,1]];
  for(let k=0;k<4.8*60;k++){let c=seq[0];for(const e of seq)if(t>=e[0])c=e;G.inp.steer=c[1];G.inp.drift=!!c[2];G.inp.gas=true;const vh0=st.vh;G.step(dt);t+=dt;
    d.push({t,s:c[1],k:wrap(st.vh-vh0)/dt/Math.max(st.spd,1),dDir:st.dDir,hit:st.hit>.28,lat:G.latOf(st)})}
  const ch=[];for(let i=2;i<seq.length;i++){const t0=seq[i][0],t1=seq[i+1]?seq[i+1][0]:4.8;const k0=d.find(r=>r.t>=t0-.02).k,seg=d.filter(r=>r.t>t0&&r.t<t1),k1=seg[seg.length-1].k,dk=k1-k0;
    const f=q=>{const r=seg.find(r=>(r.k-k0)/dk>=q);return r?Math.round((r.t-t0)*1000):null};ch.push({to:seq[i][1]>0?'weit':'eng',R0:Math.round(1/Math.abs(k0)),R1:Math.round(1/Math.abs(k1)),ms50:f(.5),ms90:f(.9)})}
  const jumps=[];for(let i=1;i<d.length;i++){const dk=Math.abs(d[i].k-d[i-1].k);jumps.push(dk)}
  return {straight,drift:{stillDrifting:d[d.length-1].dDir!==0,wallHits:d.filter((r,i)=>r.hit&&!(d[i-1]||{}).hit).length,changes:ch,maxCurvStepPerFrame:+Math.max(...jumps).toFixed(5)}}},OV);
console.log(JSON.stringify(res,null,1));await b.close()})();

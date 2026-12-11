// Drei-Linien-Drifttest: identical start before the stadium bend, scripted inputs, records path + charge
const {chromium}=require('playwright');const fs=require('fs');
const scen=JSON.parse(process.argv[2]||'{}');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:932,height:430}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CERR',m.text())});
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto('http://localhost:8765/'+(scen.page||''),{waitUntil:'load'});
await p.waitForFunction(()=>window.__G,null,{timeout:120000});
const res=await p.evaluate((S)=>{const G=window.__G;const out={};
 for(const [name,prog] of Object.entries(S.progs)){
  G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);
  G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(1500+k*30,0);r.x=q.x;r.z=q.z;r.idx=1500+k*30;r.stun=0}});
  const st=G.st, i0=S.i0||150, q=G.at(i0,S.lat0??4);st.x=q.x;st.z=q.z;st.idx=i0;st.vh=st.h=G.yawAt(i0);st.spd=S.v0||34;st.y=0;st.ground=true;st.slip=0;st.yr=0;st.steer=0;st.prevDrift=false;st.pLat=undefined;
  const dt=1/60, rec=[];let t=0,hits=0,lastHit=0,levels={},minWall=99;
  for(let k=0;k<(S.T||9)*60;k++){
    // program: list of [t, steer(+ = left), drift]
    let cur=prog[0];for(const e of prog)if(t>=e[0])cur=e;
    let sv=cur[1];if(typeof sv==='string'){const L=cur[3];const tgt=typeof L==='number'?L:(()=>{let v=L[0][1];for(const e of L)if(st.idx>=e[0])v=e[1];return v})();const lat=G.latOf(st),th=G.yawAt(st.idx);let he=st.vh-th;he=Math.atan2(Math.sin(he),Math.cos(he));const pd=Math.max(-.3,Math.min(.3,(tgt-lat)*.06));let ff=0;if(st.dDir){const ia=G.idw(st.idx+4),a=G.TG[G.idw(ia-6)],b=G.TG[G.idw(ia+6)];const kt=Math.abs((a.x*b.z-a.z*b.x)/7.2)*Math.sign(-st.dDir*(a.x*b.z-a.z*b.x)<0?1:1);const D=G.DR;const k=kt*(1-(-st.dDir)*lat*kt*0);const same=k>=1/D.mid?(k-1/D.mid)/(1/D.tight-1/D.mid):(k-1/D.mid)/(1/D.mid-1/D.wide);ff=Math.max(-1,Math.min(1,same))*st.dDir}
    sv=Math.max(-1,Math.min(1,ff+(pd-he)*(S.kp||5)));sv=Math.round(sv*20)/20}
    G.inp.steer=sv;G.inp.drift=!!cur[2];G.inp.gas=true;
    for(const r of G.racers)if(!r.me){r.item=null;r.roll=0}   // rivals stay far away and may not throw items: the test must be repeatable
    G.step(dt);t+=dt;
    const lat=G.latOf(st);if(st.hit>.28&&lastHit!==k-1){hits++}if(st.hit>.28)lastHit=k;
    minWall=Math.min(minWall,G.WL[st.idx]-1.1-Math.abs(lat));
    if(st.lvl&&!levels[st.lvl])levels[st.lvl]=+t.toFixed(2);
    rec.push([+t.toFixed(3),st.idx,+lat.toFixed(2),+st.x.toFixed(2),+st.z.toFixed(2),G.inp.steer,+st.steer.toFixed(3),st.dDir,+st.vh.toFixed(3),+st.h.toFixed(3),+st.dT.toFixed(3),+st.spd.toFixed(1),st.ground?1:0]);
    if(st.idx>(S.iEnd||720))break}
  out[name]={hits,levels,minWall:+minWall.toFixed(2),rec}}
 out.__track={i0:S.i0,pts:[]};for(let i=(S.i0||150)-20;i<=(S.iEnd||720)+20;i+=4){const k=G.idw(i);out.__track.pts.push([G.P[k].x,G.P[k].z,G.NL[k].x,G.NL[k].z,G.WL[k]-1.1])}out.__track.W=G.W;out.__track.boxes=S.boxes||[];
 return out},scen);
fs.writeFileSync(scen.out||'/tmp/harness/drift_out.json',JSON.stringify(res));
for(const [n,v] of Object.entries(res)){if(n==='__track')continue;const r=v.rec;const lats=r.map(x=>x[2]);console.log(n,'hits',v.hits,'levels',JSON.stringify(v.levels),'minWallGap',v.minWall,'lat range',Math.min(...lats).toFixed(1),Math.max(...lats).toFixed(1),'end idx',r[r.length-1][1],'t',r[r.length-1][0])}
await b.close()})();

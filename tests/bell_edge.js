// node tests/bell_edge.js [from] [to]   rams the bell-bridge edge at every track index in [from,to] (default: the two ends of the open edge), both sides, steep and drift.
// Soll: Jeder Lauf endet entweder an der Wand (nie weiter als .12 m hinein) oder im Absturz in der offenen Mitte; kein Durchkommen daneben. (harness on :8765)
const {chromium}=require('playwright');const A=+(process.argv[2]||1618),B=+(process.argv[3]||1800);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:400,height:240}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto(process.env.TA_URL||'http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:180000});await p.waitForTimeout(3000);
const res=await p.evaluate(([A,B])=>{const G=window.__G,dt=1/60,N=G.N,idw=G.idw,st=G.st,hw=st.hw||.95;
  const latAt=(i,x,z)=>(x-G.P[i].x)*G.NL[i].x+(z-G.P[i].z)*G.NL[i].z;
  G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(idw(k*200),0);r.x=q.x;r.z=q.z;r.idx=idw(k*200);r.item=null;r.go=false;r.spd=0}});
  const bad=[];let runs=0,falls=0,walls=0;
  for(let i0=A;i0<=B;i0++)for(const side of[1,-1])for(const mode of[{a:.75,dr:0,v:1},{a:.25,dr:1,v:1},{a:.12,dr:0,v:1},{a:.5,dr:1,v:.5},{a:.3,dr:0,v:.4},{a:.9,dr:1,v:.7}])for(const hw2 of[.95,.75]){
    const q=G.at(i0,side*1);Object.assign(st,{x:q.x,z:q.z,idx:i0,spd:G.MAX*mode.v,hw:hw2,y:0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0,hit:0,prevPr:i0/N,cp:true,fall:0,fin:false});st.vh=st.h=G.yawAt(i0)+side*mode.a;st.ey=G.EL[i0];runs++;
    let fell=false,worst=-9,safe=false,tele=false,px=st.x,pz=st.z;
    for(let k=0;k<90;k++){G.inp.steer=side*(k%40<30?1:.4);G.inp.gas=true;G.inp.drift=!!mode.dr&&k>3;G.step(dt);
      if(st.fall){fell=true;break}
      if(Math.hypot(st.x-px,st.z-pz)>2){tele=true}px=st.x;pz=st.z;
      let ti=i0,bd=1e9;for(let j=-60;j<=60;j++){const i=idw(st.idx+j),pp=G.P[i],d=(pp.x-st.x)**2+(pp.z-st.z)**2;if(d<bd){bd=d;ti=i}}
      const over=Math.abs(latAt(ti,st.x,st.z))+hw-G.WF[ti];worst=Math.max(worst,over);if((ti>=G.SEC.bridge0+12&&ti<=G.SEC.bridge1-12)&&over>0)safe=true}
    if(fell)falls++;else walls++;
    if(tele)bad.push({i0,side,tele:1,mode:mode.dr?'drift':'steil',v:mode.v,hw:hw2});else if(!fell&&worst>.12&&!safe)bad.push({i0,side,mode:mode.dr?'drift':mode.a>.5?'steil':'flach',over:+worst.toFixed(2)})}
  return {runs,falls,walls,bad:bad.slice(0,6),nbad:bad.length,cl:(()=>{const c=[];for(const x of bad){const l=c[c.length-1];if(l&&x.i0-l.i1<=3&&l.side===x.side)l.i1=x.i0,l.n++;else c.push({i0:x.i0,i1:x.i0,side:x.side,n:1,mode:x.mode,tele:x.tele})}return c})()}},[A,B]);
console.log(JSON.stringify(res));await b.close()})();

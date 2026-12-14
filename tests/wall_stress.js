// v24.7 stress ram: like bell_edge but with boost speeds (up to 1.9x top speed), steep/flat angles, in the air and while stunned.
// Fails on: ending outside the wall, sinking below the road (not the moat), a fall outside the bridge/gap, teleports (not the moat respawn). Soll: nbad:0
// Soll: Jeder Lauf endet entweder an der Wand (nie weiter als .12 m hinein) oder im Absturz in der offenen Mitte; kein Durchkommen daneben. (harness on :8765)
const {chromium}=require('playwright');const A=+(process.argv[2]||0),B=+(process.argv[3]||0),STP=+(process.argv[4]||1);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:400,height:240}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto(process.env.TA_URL||'http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:180000});await p.waitForTimeout(3000);
const res=await p.evaluate(([A,B,STP])=>{const G=window.__G,dt=1/60,N=G.N,idw=G.idw,st=G.st,DK=G.DK;
  const latAt=(i,x,z)=>(x-G.P[i].x)*G.NL[i].x+(z-G.P[i].z)*G.NL[i].z;
  G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>{if(!r.me){r.go=false;r.spd=0;r.x=1e4;r.z=1e4}});
  const bad=[];let runs=0,falls=0;const b0=G.SEC.bridge0-60,b1=G.SEC.bridge1+8,inMoat=i=>DK&&i>=DK.i0-20&&i<=DK.i0+DK.d+40;
  const lo=A,hi=B||N-1;
  for(let i0=lo;i0<=hi;i0+=STP)for(const side of[1,-1])for(const m of[{a:.3,dr:0,v:1.4,air:0},{a:.9,dr:0,v:1.9,air:0},{a:1.3,dr:1,v:1.4,air:0},{a:.5,dr:0,v:1.6,air:1},{a:.8,dr:1,v:1,air:0,stun:1}]){
    const q=G.at(i0,side*1);Object.assign(st,{x:q.x,z:q.z,idx:i0,spd:G.MAX*m.v,hw:.95,y:m.air?1.5:0,vy:m.air?4:0,ground:!m.air,air:!!m.air,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:m.v>1.2?2:0,bMul:1.5,item:null,stun:m.stun?.6:0,recover:0,hit:0,prevPr:i0/N,cp:true,fall:0,fin:false});st.vh=st.h=G.yawAt(i0)+side*m.a;st.ey=G.EL[i0];runs++;
    let fi=0,fell=false,tele=false,sunk=false,worst=-9,px=st.x,pz=st.z;
    for(let k=0;k<100;k++){G.inp.steer=side*(k%50<40?1:.3);G.inp.gas=true;G.inp.drift=!!m.dr&&k>3;G.step(dt);
      if(st.fall){fell=true;fi=st.idx;break}
      if(Math.hypot(st.x-px,st.z-pz)>4)tele=true;px=st.x;pz=st.z;
      let ti=st.idx,bd=1e9;for(let j=-40;j<=40;j++){const i=idw(st.idx+j),pp=G.P[i],d=(pp.x-st.x)**2+(pp.z-st.z)**2;if(d<bd){bd=d;ti=i}}
      const oe=ti>=G.SEC.bridge0+12&&ti<=G.SEC.bridge1-12;worst=Math.max(worst,oe?Math.abs(latAt(ti,st.x,st.z))-(G.W+G.KB+.9):Math.abs(latAt(ti,st.x,st.z))+.95-G.WF[ti]); /* v24.9 open edge: up to the post line */if(st.y<-.6&&st.ground&&!inMoat(ti))sunk=true}
    if(fell)falls++;const near=i0>=b0&&i0<=b1;
    const why=tele&&!inMoat(i0)?'teleport':sunk?'sunk':fell&&!(fi>=b0&&fi<=b1)&&!inMoat(fi)?'fall @'+fi:!fell&&worst>.3&&!near&&!inMoat(i0)?'over '+worst.toFixed(2):'';
    if(why)bad.push({i0,side,mode:m.a+'/'+m.v+(m.air?'/air':'')+(m.stun?'/stun':''),why})}
  const cl=[];for(const x of bad){const l=cl[cl.length-1];if(l&&x.i0-l.i1<=STP*3&&l.side===x.side&&l.why===x.why)l.i1=x.i0,l.n++;else cl.push({i0:x.i0,i1:x.i0,side:x.side,n:1,why:x.why,mode:x.mode})}
  return {runs,falls,nbad:bad.length,cl:cl.slice(0,40)}},[A,B,STP]);
console.log(JSON.stringify(res));await b.close()})();
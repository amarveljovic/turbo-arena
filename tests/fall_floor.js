// node tests/fall_floor.js [from] [to] [step]: v24.7 drives off the open bell-bridge edge (both sides) and checks the falling/rescued vehicle never sits inside drawn ground or walls (ray down from 1.5 m above its base hits a surface within 1.3 m). Soll: nbad:0
// Soll: Jeder Lauf endet entweder an der Wand (nie weiter als .12 m hinein) oder im Absturz in der offenen Mitte; kein Durchkommen daneben. (harness on :8765)
const {chromium}=require('playwright');const A=+(process.argv[2]||1595),B=+(process.argv[3]||1775),STP=+(process.argv[4]||8);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:400,height:240}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto(process.env.TA_URL||'http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:180000});await p.waitForTimeout(3000);
const res=await p.evaluate(([A,B,STP])=>{const G=window.__G,dt=1/60,N=G.N,st=G.st,T=G.THREE,S=G.S,bad=[],skip=new Set();
  G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>{if(!r.me){r.go=false;r.spd=0;r.x=1e4;r.z=1e4}});
  for(const r of G.racers){if(r.mesh)r.mesh.traverse(o=>skip.add(o));if(r.model)for(const v of Object.values(r.model))if(v&&v.traverse)v.traverse(o=>skip.add(o))}
  for(const q of G.GUARD.list)q.g.traverse(o=>skip.add(o));const targets=[];S.traverse(o=>{if((o.isMesh)&&o.visible&&!skip.has(o))targets.push(o)});const rc=new T.Raycaster(),dn=new T.Vector3(0,-1,0);let runs=0,minDist=99;
  const drop=(x,y,z)=>{rc.set(new T.Vector3(x,y,z),dn);rc.far=40;const h=rc.intersectObjects(targets,false).filter(q=>!q.object.material||!q.object.material.transparent);return h.length?h[0].distance:99};
  for(let i0=A;i0<=B;i0+=STP)for(const side of[1,-1])for(const v of[.5,1,1.5]){
    const q=G.at(i0,side*1);Object.assign(st,{x:q.x,z:q.z,idx:i0,spd:G.MAX*v,hw:.95,y:0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0,hit:0,prevPr:i0/N,cp:true,fall:0,fin:false});st.vh=st.h=G.yawAt(i0)+side*.5;st.ey=G.EL[i0];runs++;
    let fell=false,worst=99,at=null;
    for(let k=0;k<150;k++){G.inp.steer=side;G.inp.gas=true;G.inp.drift=false;G.step(dt);
      if(st.fall){fell=true;if(k%2==0){const ay=st.ey+st.y,d=drop(st.x,ay+1.5,st.z);if(d<worst){worst=d;at=[+st.fallT.toFixed(2),+ay.toFixed(1)]}}}else if(fell)break}
    minDist=Math.min(minDist,worst);if(fell&&worst<1.3)bad.push({i0,side,v,d:+worst.toFixed(2),at})}
  return {runs,targets:targets.length,minDist:+minDist.toFixed(2),nbad:bad.length,bad:bad.slice(0,25)}},[A,B,STP]);
console.log(JSON.stringify(res));await b.close()})();
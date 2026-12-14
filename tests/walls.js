// node tests/walls.js [step]   (harness on :8765, or URL in env TA_URL)
// v20.6 "Wände dicht": 1) every few track points, left and right, the player rams the wall at full speed (steep and flat
// angle, with and without drift). Measured with the TRUE nearest track point (not r.idx): how far the vehicle's side
// reaches past the drawn wall face, and whether its side ever reaches into the step of the upper rampart line.
// 2) the drawn world: from a vehicle standing at the collision limit, horizontal rays go sideways against every static
// mesh (floors filtered out). Hit nearer than the vehicle's half width = a wall you can visibly drive into.
const {chromium}=require('playwright');const STEP=+(process.argv[2]||3);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:600,height:280}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__noloop=true;window.__norender=true});
await p.goto(process.env.TA_URL||'http://localhost:8765/',{waitUntil:'load'});await p.waitForFunction(()=>window.__G,null,{timeout:120000});
await p.waitForFunction(()=>!window.__G.BOOT||window.__G.BOOT.ready,null,{timeout:180000});await p.waitForTimeout(4000);
const res=await p.evaluate(STEP=>{const G=window.__G,dt=1/60,N=G.N,D=G.SEC.deck,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const idw=G.idw;
  function trueNear(x,z,i0){let bi=i0,bd=1e9;for(let k=-60;k<=60;k++){const i=idw(i0+k),q=G.P[i],d=(q.x-x)**2+(q.z-z)**2;if(d<bd){bd=d;bi=i}}return bi}
  const latAt=(i,x,z)=>(x-G.P[i].x)*G.NL[i].x+(z-G.P[i].z)*G.NL[i].z;
  function fresh(){G.reset();G.RACE.wait=false;G.RACE.go=true;G.RACE.cd=0;G.racers.forEach(r=>r.go=true);
    G.racers.forEach((r,k)=>{if(!r.me){const q=G.at(idw(k*200),0);r.x=q.x;r.z=q.z;r.idx=idw(k*200);r.item=null;r.pLat=undefined;r.go=false;r.spd=0}})}
  function place(r,i0,lat0,v,yaw,y){const q=G.at(i0,lat0);Object.assign(r,{x:q.x,z:q.z,idx:i0,spd:v,y:y||0,vy:0,ground:true,air:false,slip:0,yr:0,steer:0,prevDrift:false,pLat:undefined,dDir:0,dT:0,boost:0,item:null,stun:0,recover:0,hit:0,prevPr:i0/N,cp:true,fall:0,fin:false});r.vh=r.h=yaw;r.ey=G.EL[i0]}
  // ---- 1) ramming
  const worst=[],esc=[],deckIn=[];let runs=0,falls=0;const fallAt=[];
  fresh();const st=G.st,hw=st.hw||.95;
  for(let i0=0;i0<N;i0+=STEP)for(const side of[1,-1])for(const mode of[{a:.75,dr:0},{a:.25,dr:1}]){
    if(G.SEC.ramps.some(r=>idw(i0-r.i0+20)<r.len+40))continue; // ramp approach: jumps, tested separately
    const onDeck=idw(i0-D.i0)<D.tot&&side>0&&mode.dr&&false;
    place(st,i0,side*1,G.MAX,G.yawAt(i0)+side*mode.a);runs++;const f0=st.falls||0;
    for(let k=0;k<70;k++){G.inp.steer=side*(k%40<30?1:.4);G.inp.gas=true;G.inp.drift=!!mode.dr&&k>3;
      G.step(dt);if(st.fall)break;
      const ti=trueNear(st.x,st.z,st.idx),lt=latAt(ti,st.x,st.z),oe=ti>=G.SEC.bridge0+12&&ti<=G.SEC.bridge1-12,over=oe?Math.abs(lt)-(G.W+G.KB+.9):Math.abs(lt)+hw-G.WF[ti]; // v24.9 open edge: up to the post line (then it falls)
      if(over>.12)worst.push({i0,side,mode:mode.dr?'drift':'steil',ti,over:+over.toFixed(2),y:+st.y.toFixed(1)});
      if(Math.abs(lt)>G.WF[ti]+1)esc.push({i0,side,ti,lat:+lt.toFixed(1)});
      // lower line beside the upper rampart line: the vehicle's left side must stay out of the step
      const dd=idw(ti-D.i0);if(dd<D.tot&&st.y<.3&&lt+hw>D.o0+.12&&lt<D.o0&&G.rampH(ti,D.o0+.05)-st.y>.6)deckIn.push({i0,ti,k,idx:st.idx,lt:+lt.toFixed(2),y:+st.y.toFixed(2),fall:st.fall,mode:mode.dr?"drift":"steil",into:+(lt+hw-D.o0).toFixed(2)})}
    if((st.falls||0)>f0){falls++;fallAt.push(i0)}}
  G.inp.steer=0;G.inp.gas=false;G.inp.drift=false;
  const top=a=>{const m={};for(const w of a){const k=w.ti;if(!m[k]||(w.over||w.into||0)>(m[k].over||m[k].into||0))m[k]=w}return Object.values(m).sort((x,y)=>(y.over||y.into||0)-(x.over||x.into||0)).slice(0,25)};
  // ---- 2) drawn world vs. collision limit
  const T=G.THREE,cs=4,grid=new Map(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),nn=new T.Vector3(),M=new T.Matrix4(),IM=new T.Matrix4();
  const skip=new Set();for(const r of G.racers){if(r.mesh)r.mesh.traverse(o=>skip.add(o));if(r.model)for(const v of Object.values(r.model))if(v&&v.traverse)v.traverse(o=>skip.add(o))}
  let tris=0,CUR=null;const nm=o=>{const a=[];for(let q=o;q&&a.length<4;q=q.parent)a.push((q.name||q.type)+(q.userData&&Object.keys(q.userData).length?JSON.stringify(Object.keys(q.userData)):''));return a.join('<')+' '+(o.geometry.type)+' '+(o.material&&o.material.color?'#'+o.material.color.getHexString():'')};const keyOf=(x,z)=>Math.floor(x/cs)+','+Math.floor(z/cs);
  function addTri(){e1.subVectors(B,A);e2.subVectors(C,A);nn.crossVectors(e1,e2).normalize();if(Math.abs(nn.y)>.7)return; // floors and roofs
    const x0=Math.min(A.x,B.x,C.x),x1=Math.max(A.x,B.x,C.x),z0=Math.min(A.z,B.z,C.z),z1=Math.max(A.z,B.z,C.z);if(x1-x0>60||z1-z0>60)return;
    const t=[A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z,CUR];tris++;
    for(let gx=Math.floor(x0/cs);gx<=Math.floor(x1/cs);gx++)for(let gz=Math.floor(z0/cs);gz<=Math.floor(z1/cs);gz++){const k=gx+','+gz;let c=grid.get(k);if(!c)grid.set(k,c=[]);c.push(t)}}
  G.S.updateMatrixWorld(true);
  G.S.traverse(o=>{if(!o.isMesh||skip.has(o)||!o.visible||o.isSkinnedMesh||o.userData.water)return;const m=o.material;if(Array.isArray(m)?false:(m&&(m.transparent&&m.opacity<.5||m.depthWrite===false&&m.transparent)))return;
    const g=o.geometry,pos=g.attributes.position;if(!pos)return;const idx=g.index;const n=idx?idx.count:pos.count;if(n>600000)return;
    CUR=o;const inst=o.isInstancedMesh?o.count:1;for(let q=0;q<inst;q++){if(o.isInstancedMesh){o.getMatrixAt(q,IM);M.multiplyMatrices(o.matrixWorld,IM)}else M.copy(o.matrixWorld);
      for(let k=0;k+2<n;k+=3){const a=idx?idx.getX(k):k,b2=idx?idx.getX(k+1):k+1,c=idx?idx.getX(k+2):k+2;A.fromBufferAttribute(pos,a).applyMatrix4(M);B.fromBufferAttribute(pos,b2).applyMatrix4(M);C.fromBufferAttribute(pos,c).applyMatrix4(M);
        if(Math.min(A.y,B.y,C.y)>40)continue;addTri()}}});
  const ray=new T.Ray(),hitP=new T.Vector3(),V=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  function cast(ox,oy,oz,dx,dz,max){ray.origin.set(ox,oy,oz);ray.direction.set(dx,0,dz);let best=max;HIT=null;const seen=new Set();
    for(let s=0;s<=max;s+=cs*.5){const k=keyOf(ox+dx*s,oz+dz*s);if(seen.has(k))continue;seen.add(k);const c=grid.get(k);if(!c)continue;
      for(const t of c){V[0].set(t[0],t[1],t[2]);V[1].set(t[3],t[4],t[5]);V[2].set(t[6],t[7],t[8]);if(ray.intersectTriangle(V[0],V[1],V[2],false,hitP)){const d=hitP.distanceTo(ray.origin);if(d<best){best=d;HIT=t[9];HT=t}}}}
    return best}
  const inside=[],open=[];let HIT=null,HT=null;
  for(let i=0;i<N;i+=Math.max(1,STEP-1))for(const side of[1,-1]){const n=G.NL[i],lim=G.WF[i]-hw;const lats=[side*lim];
      if(idw(i-D.i0)<D.tot&&side>0&&G.rampH(i,D.o0+.05)>.6)lats.push(D.o0-hw); // standing below the step of the upper line
    for(const lat of lats){const q=G.at(i,lat),fl=G.rampH(i,lat);let dmin=9,who=null;for(const h of[.35,.8,1.3]){const d=cast(q.x,q.y+fl+h,q.z,n.x*side,n.z*side,9);if(d<dmin){dmin=d;who=HIT&&nm(HIT)+' h'+h+' tri '+[0,3,6].map(j=>{const ti=i;return latAt(ti,HT[j],HT[j+2]).toFixed(2)+'/'+(HT[j+1]-q.y).toFixed(2)}).join(' ')}}
      if(dmin<hw-.15)inside.push({i,side,lat:+lat.toFixed(2),wallAt:+(dmin).toFixed(2),into:+(hw-dmin).toFixed(2),who});
      else if(dmin>hw+1.2&&lat===side*lim)open.push({i,side,gap:+(dmin-hw).toFixed(1)})}}
  const grp=a=>{const out=[];for(const w of a){const l=out[out.length-1];if(l&&l.side===w.side&&w.i-l.i1<=4){l.i1=w.i;l.into=Math.max(l.into||0,w.into||0);l.gap=Math.max(l.gap||0,w.gap||0)}else out.push({i0:w.i,i1:w.i,side:w.side,into:w.into,gap:w.gap,who:w.who})}return out};
  return {runs,falls,fallAt:[...new Set(fallAt)].filter((v,k,a)=>k===0||v-a[k-1]>12||k===a.length-1),tris,over:top(worst),overN:worst.length,esc:esc.slice(0,15),escN:esc.length,deckIn:top(deckIn),deckN:deckIn.length,inside:grp(inside),open:grp(open).filter(g=>g.i1-g.i0>=6)}},STEP);
console.log(JSON.stringify(res,null,0).replace(/\],"/g,'],\n"'));
const bad=res.overN+res.escN+res.deckN+res.inside.length;console.log(bad?'FEHLER: '+bad:'ALLE WÄNDE DICHT');await b.close();process.exit(bad?1:0)})();

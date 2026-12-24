// v16 tyre barrier (Blender, one 4 m module): on the outside of the real bends on ground sections, bent along the curve
// (one instance per 4 m, turned to the track), its front exactly on the wall face WF, so what you see is what you hit.
// A wall contact pushes the nearby modules back a little and they spring back (drawing only).
const BANDE={segs:[],hits:[]};
function bandeBuild(geo){const segs=[];for(let i=0;i<N;){const c=CURV[i];if(Math.abs(c)>1/170&&okR(i)&&okR(i+4)&&okR(i-4)&&!openEdge(i)){const s=Math.sign(c),o=s*(WF[i]+.36),p=at(i,o);segs.push({i,s,x:p.x,y:p.y,z:p.z,h:yawAt(i),d:0,n:NL[i]})}
    let j=i,len=0;while(len<4&&j<N-1){len+=L[j+1]-L[j];j++}i=j+(len<4?1:0)}
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,envMapIntensity:.4}),segs.length);m.receiveShadow=true;m.castShadow=true;
  BANDE.m=m;BANDE.segs=segs;segs.forEach((g,k)=>bandeSet(k));S.add(m)}
function bandeSet(k){const g=BANDE.segs[k];dm.position.set(g.x+g.n.x*g.s*g.d,g.y,g.z+g.n.z*g.s*g.d);dm.rotation.set(0,g.h,g.d*g.s*.15);dm.scale.set(1,1,1);dm.updateMatrix();BANDE.m.setMatrixAt(k,dm.matrix)}
function bandeHit(x,z,f){if(!BANDE.m)return;for(let k=0;k<BANDE.segs.length;k++){const g=BANDE.segs[k],d2=(g.x-x)**2+(g.z-z)**2;if(d2<36)g.d=Math.max(g.d,.28*f*(1-Math.sqrt(d2)/6))}}
function bandeTick(dt){if(!BANDE.m)return;let ch=false;for(let k=0;k<BANDE.segs.length;k++){const g=BANDE.segs[k];if(g.d>0){g.d=Math.max(0,g.d-dt*.9);bandeSet(k);ch=true}}if(ch)BANDE.m.instanceMatrix.needsUpdate=true}

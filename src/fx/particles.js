// ---------- particles ----------
const PG=new T.IcosahedronGeometry(.15,1), parts=[];
for(let i=0;i<380;i++){const m=new T.Mesh(PG,new T.MeshBasicMaterial({color:'#fff',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.visible=false;S.add(m);parts.push({m,life:0,v:new T.Vector3(),g:9})}
let pi=0;const tmpV=new T.Vector3();
let FX=1,fxAcc=0; // share of particles drawn (graphics step); deterministic, no random numbers used
function emit(p,c,v,life,sz,grav=9,additive=true){if(FX<1){fxAcc+=FX;if(fxAcc<1)return;fxAcc-=1}const q=parts[pi++%parts.length];q.m.position.copy(p);q.v.copy(v);q.life=q.max=life;q.g=grav;q.m.material.color.set(c);q.m.material.blending=additive?T.AdditiveBlending:T.NormalBlending;q.sz=sz;q.m.scale.setScalar(sz);q.m.visible=true}
// ---------- v19 driving effects: landing dust, tyre marks ----------
function landDust(r,hard){const n=r.me?6+Math.round(hard*6):4;for(let k=0;k<n;k++){const a=k/n*6.283+Math.random()*.5,s=3+hard*3;emit(v3(r.x+Math.sin(a)*.9,r.ey+r.y+.15,r.z+Math.cos(a)*.9),'#d8ccb4',v3(Math.sin(a)*s,.6+Math.random(),Math.cos(a)*s),.55+hard*.2,1+hard*.5,-1,false)}}
// tyre marks: one mesh (one draw call, built at load), a ring of OPT.spuren quads; the drifting rear wheels lay them down, the oldest get overwritten
const SKID=(()=>{const n=OPT.spuren,pos=new Float32Array(n*12),ix=new Uint16Array(n*6);for(let k=0;k<n;k++)ix.set([k*4,k*4+1,k*4+2,k*4+2,k*4+1,k*4+3],k*6);
  const g=new T.BufferGeometry(),pa=new T.BufferAttribute(pos,3);pa.setUsage(T.DynamicDrawUsage);g.setAttribute('position',pa);g.setIndex(new T.BufferAttribute(ix,1));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#15110d',transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.frustumCulled=false;m.renderOrder=1;S.add(m);
  let i=0,lo=1e9,hi=-1;
  return {m,
    add(a,b,nx,nz,w){const o=(i++%n)*12;pos[o]=a.x+nx*w;pos[o+1]=a.y;pos[o+2]=a.z+nz*w;pos[o+3]=a.x-nx*w;pos[o+4]=a.y;pos[o+5]=a.z-nz*w;pos[o+6]=b.x+nx*w;pos[o+7]=b.y;pos[o+8]=b.z+nz*w;pos[o+9]=b.x-nx*w;pos[o+10]=b.y;pos[o+11]=b.z-nz*w;lo=Math.min(lo,o);hi=Math.max(hi,o+12)},
    flush(){if(hi<0)return;pa.updateRange.offset=lo;pa.updateRange.count=hi-lo;pa.needsUpdate=true;lo=1e9;hi=-1},
    clear(){pos.fill(0);pa.updateRange.offset=0;pa.updateRange.count=-1;pa.needsUpdate=true;i=0;lo=1e9;hi=-1}}})();
const RAINBOW=['#e8452e','#ff9a2f','#ffc21f','#3ccf4e','#2f9bf0','#8a5cff','#ff6fb0'];
function firework(x,y,z,n=36){const c=RAINBOW[(Math.random()*7)|0],c2=RAINBOW[(Math.random()*7)|0];for(let k=0;k<n;k++){const a=Math.random()*6.28,b=Math.acos(2*Math.random()-1),s=12+Math.random()*4;emit(v3(x,y,z),k%3?c:c2,v3(Math.sin(b)*Math.cos(a)*s,Math.cos(b)*s,Math.sin(b)*Math.sin(a)*s),1.3,2.2,4)}}

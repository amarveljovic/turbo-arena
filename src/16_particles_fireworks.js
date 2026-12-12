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
function firework(x,y,z,n=36){const c=RAINBOW[(Math.random()*7)|0],c2=RAINBOW[(Math.random()*7)|0];for(let k=0;k<n;k++){const a=Math.random()*6.28,b=Math.acos(2*Math.random()-1),s=12+Math.random()*4;emit(v3(x,y,z),k%3?c:c2,v3(Math.sin(b)*Math.cos(a)*s,Math.cos(b)*s,Math.sin(b)*Math.sin(a)*s),1.3,2.2,4)}}
// ---------- v18 feuerwerk: fireworks behind the two castles, last lap only (reference 08)
// One mesh of spark streaks, built once at load and moved in its vertex shader: one draw call, nothing is made at race time.
// FW.fire() starts the show. Its only caller is the lap code of the human player (last lap, own progress), once per race;
// reset() stops it and frees it for the next race. The clock is the render time step, so a pause holds it.
const FW={t:-1,end:0,cue:0,cues:[],at:[1925,2060]};
{const Q=[],V=[],K=[],C=[],A=[],F=[],I=[];let sd=18,nq=0;const r=()=>(sd=(sd*1664525+1013904223)>>>0)/4294967296;
 const GOLD=[1.75,.92,.1,.9],PALE=[2.,1.45,.5,.8],RUBY=[1.9,.1,.3,.92],PINK=[2.1,.55,.75,.85];
 // one spark = one streak (a quad between where the spark is and where it was `trail` seconds ago); kind 1 = round glow
 const spark=(c,v,t0,life,drag,grav,width,col,trail,tw,kind=0)=>{for(const [al,sdn] of [[0,-1],[0,1],[1,-1],[1,1]]){Q.push(c[0],c[1],c[2]);V.push(v[0],v[1],v[2],t0);K.push(life,drag,grav,width);C.push(col[0],col[1],col[2],col[3]);A.push(al,sdn,trail);F.push(tw,kind)}
  I.push(nq,nq+1,nq+2,nq+2,nq+1,nq+3);nq+=4;FW.end=Math.max(FW.end,t0+life+.05)};
 // a shell: n sparks spread evenly over a sphere (golden-angle spiral) and a short glow at the burst
 const shell=(c,t0,n,speed,life,drag,grav,width,col,trail,tw,col2,snd)=>{for(let k=0;k<n;k++){const y=1-2*(k+.5)/n,rad=Math.sqrt(1-y*y),a=k*2.39996+r()*.3,s=speed*(.84+.16*r());
   spark(c,[Math.cos(a)*rad*s,y*s,Math.sin(a)*rad*s],t0,life*(.8+.2*r()),drag,grav,width,col2&&k%4===0?col2:col,trail,tw?.05+r()*6:0)}
  spark(c,[0,0,0],t0,.36,1,0,speed/drag*.8,[col[0]*.3,col[1]*.3,col[2]*.3,.12],0,0,1);if(snd)FW.cues.push([t0,snd])};
 // the rocket climbs from behind the castle (walls and roofs hide its lower way) and ends where its shell opens
 const rocket=(c,h,t0,dur)=>{const k=2.6,e=(1-Math.exp(-k*dur))/k;spark([c[0],c[1]-h,c[2]],[(r()-.5)*3,h/e,(r()-.5)*3],t0-dur,dur,k,0,.9,[1.6,1.2,.7,.6],.16,0)};
 // a point behind a castle as the driver sees it from track index i: back metres behind the castle centre, lat metres to the driver's left
 const behind=(cx,cz,i,back,lat,y)=>{const p=P[i],dx=cx-p.x,dz=cz-p.z,l=Math.hypot(dx,dz);return [cx+dx/l*back+dz/l*lat,y,cz+dz/l*back-dx/l*lat]};
 // left castle: golden spark rain (a wide shell, a bigger slow one whose sparks hang and glitter, a small third one)
 {const a=behind(-16,-252,2000,55,-8,93),b=behind(-16,-252,2000,66,10,101),c=behind(-16,-252,2000,50,-26,82);
  rocket(a,76,.6,.6);shell(a,.6,110,91,2.4,1.9,4.4,1.0,GOLD,.26,0,PALE,.8);
  rocket(b,84,1.0,.66);shell(b,1.0,180,76,3.3,1.36,5.4,1.0,GOLD,.44,1,PALE,1);
  rocket(c,64,1.7,.55);shell(c,1.7,60,46,2.0,2.,4.4,.9,GOLD,.26,1,0,.5)}
 // right castle: a smaller ruby bloom with a light core, then a few golden after-sparks
 {const a=behind(150,-175,2030,42,22,57);rocket(a,44,1.5,.5);shell(a,1.5,84,42,1.8,2.1,2.2,.8,RUBY,.16,0,PINK,.6);shell(a,1.5,28,17,1.4,2.1,1.6,.7,PINK,.12,0);
  [[1.95,-17,60],[2.15,-25,50],[2.35,-11,68]].forEach(([t0,lat,y])=>shell(behind(150,-175,2030,36,lat,y),t0,12,17,.9,2.6,5,.75,GOLD,.12,1))}
 FW.cues.sort((a,b)=>a[0]-b[0]);
 const g=new T.BufferGeometry(),at=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));at('position',Q,3);at('aV',V,4);at('aK',K,4);at('aC',C,4);at('aQ',A,3);at('aF',F,2);g.setIndex(I);
 FW.u={uT:{value:-1}};
 const m=new T.ShaderMaterial({uniforms:FW.u,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`uniform float uT;attribute vec4 aV,aK,aC;attribute vec3 aQ;attribute vec2 aF;varying vec4 vC;varying vec3 vQ;
vec3 path(float t){return position+aV.xyz*((1.-exp(-aK.y*t))/aK.y)-vec3(0.,aK.z*t*t,0.);}
void main(){float tau=uT-aV.w,u=tau/aK.x;vQ=vec3(aQ.x,aQ.y,aF.y);vC=vec4(0.);
 if(uT<0.||tau<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 h=viewMatrix*vec4(path(tau),1.),tl=viewMatrix*vec4(path(max(0.,tau-aQ.z)),1.);
 vec2 dv=h.xy-tl.xy;float dl=length(dv);vec2 dir=dl>1e-4?dv/dl:vec2(0.,1.),nr=vec2(-dir.y,dir.x);
 float w=aF.y>.5?aK.w*(.35+.65*u):max(aK.w,-h.z*.0062);          // streaks stay at least about half a percent of the picture height wide
 vec4 p=mix(h,tl,aQ.x);p.xy+=nr*aQ.y*w*.5+dir*(.5-aQ.x)*w;gl_Position=projectionMatrix*p;
 float fade=aF.y>.5?(1.-u)*(1.-u):min(1.,(1.-u)*2.6);
 if(aF.x>0.)fade*=mix(1.,.2+.8*step(.45,fract(tau*6.+aF.x)),smoothstep(.4,.7,u));   // hanging sparks glitter
 vC=vec4(aC.rgb,aC.a)*fade;}`,
  fragmentShader:`varying vec4 vC;varying vec3 vQ;
void main(){float a;if(vQ.z>.5){float d=length(vec2(vQ.x*2.-1.,vQ.y));a=1.-smoothstep(0.,1.,d);a*=a;}
 else{a=(1.-smoothstep(.25,1.,abs(vQ.y)))*(1.-vQ.x)*(1.-vQ.x)*(1.+.8*(1.-smoothstep(0.,.25,vQ.x)));}
 gl_FragColor=vec4(vC.rgb*a,min(1.,vC.a*a));}`});
 FW.mesh=new T.Mesh(g,m);FW.mesh.frustumCulled=false;FW.mesh.visible=false;FW.mesh.renderOrder=4;FW.mesh.userData.keep=true;S.add(FW.mesh);FW.n=nq/4}
FW.fire=()=>{FW.t=0;FW.cue=0;FW.u.uT.value=0;FW.mesh.visible=true;FW.count=(FW.count||0)+1};
FW.stop=()=>{FW.t=-1;FW.u.uT.value=-1;FW.mesh.visible=false};
FW.tick=dt=>{if(FW.t<0)return;FW.t+=dt;if(FW.t>=FW.end){FW.stop();return}FW.u.uT.value=FW.t;
 while(FW.cue<FW.cues.length&&FW.t>=FW.cues[FW.cue][0])sfx('fw',FW.cues[FW.cue++][1])};
window.__fw=FW;
// ---------- end v18 feuerwerk

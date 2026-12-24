// ---------- turbo flame: one small flame per exhaust pipe (the pipes are part of the vehicle: mount.auspuff) ----------
// One shared shader: a tapered tube whose radius bulges just behind the nozzle and wobbles along its length; the colour runs white-hot core ->
// boost colour -> soft transparent edge, flickering all the time. Kept small (FLAMME) so drift sparks stay the eye-catcher. Every pow() gets a
// clamped base: on iPhone (Metal) pow() of a tiny negative number is NaN, and one NaN pixel turns the whole bloomed picture black.
const FLM={geo:new T.CylinderGeometry(.05,1,1,12,8,true).translate(0,.5,0).rotateX(-Math.PI/2),
  vs:`uniform float uT,uLen,uSeed;varying float vT;varying vec3 vN,vV;
void main(){vT=uv.y;vec3 p=position;float t=clamp(vT,0.,1.);float prof=sin(min(1.,t*2.4+.12)*1.5708)*pow(max(1.-t*.92,0.),.8);
  float w=sin(t*9.-uT*31.+uSeed)*.5+sin(t*15.-uT*47.+uSeed*1.7)*.5;p.xy*=prof*(1.+w*.18);p.x+=w*.06*t;p.y+=sin(t*7.-uT*23.+uSeed)*.05*t;p.z*=uLen*(1.+sin(uT*37.+uSeed)*.08);
  vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fs:`uniform vec3 uCol;uniform float uA,uT,uSeed;varying float vT;varying vec3 vN,vV;
void main(){float t=clamp(vT,0.,1.);float f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.);float edge=mix(.45,1.,pow(f,1.3));float tail=pow(max(1.-t,0.),1.4);
  float fl=.82+.18*sin(uT*53.+uSeed*3.+t*11.);float core=smoothstep(.55,1.,f)*(1.-smoothstep(.05,.5,t));
  vec3 c=mix(uCol,vec3(1.,.97,.9),core*.9);float a=clamp(uA*edge*tail*fl,0.,1.);gl_FragColor=vec4(clamp(c*a,0.,1.),a);}`,
  pool:new T.PlaneGeometry(1.6,2.2).rotateX(-Math.PI/2),p:new T.Vector3()};
FLM.mat=col=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(col)},uA:{value:1},uT:{value:0},uLen:{value:1},uSeed:{value:Math.random()*6}},vertexShader:FLM.vs,fragmentShader:FLM.fs,
  transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});
{const d=new T.Mesh(FLM.geo,FLM.mat('#ffb020'));d.visible=false;d.frustumCulled=false;S.add(d)}   // compiled in the boot warm-up, nothing stalls mid-race

// a flame set belongs to the pipes of one vehicle: another vehicle, another set
function flameMake(r){const g=new T.Group(),pipes=r.model.mount.auspuff,m=FLM.mat('#ffb020'),glow=new T.MeshBasicMaterial({map:softT,color:'#ffb020',transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false});
  const jets=pipes.map(([x,y,z])=>{const f=new T.Mesh(FLM.geo,m);f.position.set(x,y,z);f.rotation.x=FLAMME.hoch;f.frustumCulled=false;g.add(f);
    return {f,halo:flare('#ffb020',.5,g,x,y,z-.12,.8),core:flare('#fff4dc',.22,g,x,y,z-.08,.95)}});
  const mid=pipes.reduce((a,p)=>a.map((v,i)=>v+p[i]/pipes.length),[0,0,0]),pool=new T.Mesh(FLM.pool,glow);pool.position.set(0,.06,mid[2]-.6);g.add(pool);
  g.userData={jets,m,glow,mid,of:r.model.mount,big:flare('#ffd27a',.8,g,0,mid[1],mid[2]-.15,.45),w:FLAMME.breite*(pipes.length>1?1:1.2)};r.model.body.add(g);return g}
function flameTick(r,t){
  const near=r.me||dist2(r,st)<900,on=(r.boost>0||(r.me&&RACE.charge))&&r.cap<=0&&!r.fall&&r.model.K.visible&&(r.me||dist2(r,st)<3600);let g=r.flm;
  if(g&&g.userData.of!==r.model.mount){g.removeFromParent();g=r.flm=null}
  if(!on){if(!g)return;
    if(g.visible&&r.boost<=0&&near){const p=r.model.body.localToWorld(FLM.p.fromArray(g.userData.mid));for(let k=0;k<(r.me?4:2);k++)emit(v3(p.x+(Math.random()-.5)*.5,p.y+.1,p.z+(Math.random()-.5)*.5),'#c9ccd2',v3((Math.random()-.5)*1.5,1+Math.random(),(Math.random()-.5)*1.5),.6,.5+Math.random()*.4,-1,false)}
    g.visible=false;return}
  if(!g)g=r.flm=flameMake(r);
  const u=g.userData,U=u.m.uniforms,wait=r.me&&!RACE.go,kick=r.kick>0?1:0,col=wait?'#ffb020':r.bCol||'#ffb020';g.visible=true;
  U.uT.value=t%600;U.uLen.value=FLAMME.laenge*(1+kick*FLAMME.kick)*(wait?.55:1);U.uA.value=FLAMME.hell*(1+kick*.5);U.uCol.value.set(col);
  for(const j of u.jets){const k=FLAMME.glut*(.85+Math.random()*.3)*(1+kick*.6),w=u.w*(1+kick*.35);j.f.scale.set(w,w,1);j.halo.scale.setScalar(.55*k);j.core.scale.setScalar(.26*k);j.halo.material.color.set(col)}
  u.glow.color.set(col);u.glow.opacity=.16+kick*.14;u.big.scale.setScalar(.7+kick*.6+Math.random()*.15);u.big.material.color.set(col);
  if((r.me||dist2(r,st)<400)&&Math.random()<FLAMME.funken){const h=r.hv??r.h,hx=Math.sin(h),hz=Math.cos(h),p=r.model.body.localToWorld(FLM.p.copy(u.jets[(Math.random()*u.jets.length)|0].f.position));
    emit(v3(p.x-hx*.3,p.y,p.z-hz*.3),Math.random()<.5?col:'#fff1c0',v3(hx*(r.spd*.8-5)+(Math.random()-.5)*2,.6+Math.random()*1.4,hz*(r.spd*.8-5)+(Math.random()-.5)*2),.18,.22,4,true)}}

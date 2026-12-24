const camPos=new T.Vector3(),look=new T.Vector3(),want=new T.Vector3();const camV={acc:0,pv:0,bk:0,dip:0,dv:0,pl:0};let camBk=0,camYaw=0,fovB=0,fovKick=0,shake=0,camEl=0,camAir=0,camDK=0;
// hanging item (Ringkugel, Spürkugel, Ölflasche, Mine, Falsche Box): a bigger copy of the hand model sits directly on the kart rear (no rope)
// hangBlock() (items/hits.js) breaks it off when a hit comes from behind
function hangTick(r,dt,t){const k=HANGV.includes(r.item)&&!r.fall&&!r.fin?r.item:null,h=r.hangM;
  if(!k){if(h){h.visible=false;h.userData.rope.visible=false}return}
  if(!h||h.userData.k!==k){if(h){S.remove(h);S.remove(h.userData.rope)}const g=new T.Group(),m=HANDMK[k]();m.scale.setScalar(k==='hook'?2.8:1.8);g.add(m);const rp=new T.Mesh(fxG.rope,fxM.rope);rp.frustumCulled=false;g.userData={k,rope:rp,item:g.children[0]};S.add(g);S.add(rp);r.hangM=g;g.userData.fresh=true;return}
  const u=h.userData;
  u.rope.visible=false;h.position.copy(hangPos(r,t));h.visible=true;h.rotation.y=r.vh;if(k==='hook'){if(!u.mesh)u.item.traverse(x=>{if(x.isMesh&&x.morphTargetInfluences)u.mesh=x});if(u.mesh)u.mesh.morphTargetInfluences[1]=.5+Math.sin(t*3+r.id)*.5}}
// v20.4 Dreifach-Turbo: the capsules circle the car (one per charge left, evenly spaced); each use makes one disappear
function orbTick(r,dt,t){const n=(r.item==='turbo3'||r.item==='turbo')&&!r.fall&&!r.fin&&(r.me||dist2(r,st)<3600)?r.item==='turbo'?1:r.icount||3:0;let o=r.orb;
  if(!n){if(o)o.visible=false;return}
  if(!o){o=r.orb=new T.Group();for(let k=0;k<3;k++){const w=new T.Group(),c=MSH.turbo?mshFit('turbo',1.05,false):mkCaps(.72);c.rotation.z=Math.PI/2;w.add(c);o.add(w)}S.add(o)}
  o.visible=true;o.position.set(r.x,r.ey+r.y+.8,r.z);const R=r.model.skin&&r.model.skin.car?2.05:1.75;
  o.children.forEach((w,k)=>{w.visible=k<n;const a=t*3.4+k*6.2832/n;w.position.set(Math.cos(a)*R,Math.sin(t*5+k*2)*.12,Math.sin(a)*R);w.rotation.y=-a-Math.PI/2})}
function poseRider(r,dt,t){const m=r.model;
  // a push from a rider contact moves the physics at once; the shown vehicle glides that way over ~0.1 s (no sideways pop)
  if(r.vox||r.voh){const k=Math.exp(-Math.min(dt,.05)*16);r.vox*=k;r.voz*=k;r.voh*=k;const om=Math.hypot(r.vox,r.voz);if(om>.25){r.vox*=.25/om;r.voz*=.25/om}if(om+Math.abs(r.voh)<1e-3)r.vox=r.voz=r.voh=0}
  m.K.position.set(r.x+(r.vox||0),r.ey,r.z+(r.voz||0));const ds=Math.min(dt,.05);
  // v19.1 drift look: the model turns further into the bend than the real travel direction; an under-damped spring = a quick snap out, then calm gliding
  {const tg=r.dDir&&!r.fall?r.dDir*(OPT.driftExtra+OPT.driftExtraLenk*Math.max(-1,Math.min(1,r.steer*r.dDir))):0;r.vyv=(r.vyv||0)+((tg-(r.vyw||0))*OPT.driftFeder-(r.vyv||0)*OPT.driftDaempf)*ds;r.vyw=(r.vyw||0)+r.vyv*ds;r.hv=r.h+r.vyw}
  m.K.rotation.y=r.hv+r.spinA+(r.voh||0);
  const wantLean=-Math.max(-OPT.bikeMax,Math.min(OPT.bikeMax,r.yr*OPT.bikeKurve+r.dDir*OPT.bikeDrift));
  // v19: the whole vehicle tilts with uphill/downhill (ground height of the track 2 points ahead and behind, along the nose); level in the air
  {let tg=0;if(r.ground&&!r.fall){const lat=latOf(r),i0=idw(r.idx-2),i1=idw(r.idx+2),ds=((L[i1]-L[i0])%LEN+LEN)%LEN||1;tg=-Math.atan((EL[i1]+rampH(i1,lat)-EL[i0]-rampH(i0,lat))/ds)*Math.cos(r.h-yawAt(r.idx))}
   r.gp=(r.gp||0)+(Math.max(-FAHR.neigungMax,Math.min(FAHR.neigungMax,tg))-(r.gp||0))*Math.min(1,dt*FAHR.neigungFolgt);if(m.K.rotation.order!=='YXZ')m.K.rotation.order='YXZ';m.K.rotation.x=r.gp;
   // banked bend: the vehicle lies on the slope (in the air it keeps the lean it had)
   if(r.ground)r.gz=(r.gz||0)+(Math.atan(TRACK.bank(r.idx))*Math.cos(r.h-yawAt(r.idx))-(r.gz||0))*Math.min(1,dt*7)}
  // v19 tyre marks while drifting: rear wheel(s), near the camera only
  if(r.dDir&&r.ground&&!r.fall&&(r.me||dist2(r,st)<900)){const car=!!(m.skin&&m.skin.car),hx=Math.sin(r.hv),hz=Math.cos(r.hv),rr=car?1.25:1.05,y=r.ey+r.y+.03,ws=car?[-.74,.74]:[0];r.skP=r.skP||[];
    ws.forEach((o,k)=>{const p={x:r.x-hx*rr+hz*o,y,z:r.z-hz*rr-hx*o},q=r.skP[k],d2=q?(p.x-q.x)**2+(p.z-q.z)**2:99;if(d2<9){if(d2>.25){SKID.add(q,p,hz,-hx,car?.13:.11);r.skP[k]=p}}else r.skP[k]=p})}else r.skP=null;r.lv=(r.lv||0)+((wantLean-r.lean)*OPT.fahrerFeder*.7-(r.lv||0)*OPT.fahrerDaempf)*ds;r.lean+=r.lv*ds;   // v19.1: a spring, leans in a touch late and swings back once
 r.ub+=(wantLean*.35-r.ub)*Math.min(1,dt*6);
  if(r.land>0)r.land-=dt;const sq=r.land>0?Math.sin(Math.max(0,r.land)/(.16+.12*((r.landK||.05)-.05)/.09)*Math.PI)*(r.landK||.06):0;if(r.bump>0)r.bump-=dt;
  // item-hit protection: a calm, soft light along the outline of vehicle and rider; fades out in the last half second
  if(m.rd){m.rd.u.uProt.value.w=r.hitProt>0?Math.min(1,r.hitProt/.5)*(.85+.12*Math.sin(t*3.1)):0;m.B.position.y=r.y;m.B.rotation.z=(r.gz||0)+(m.skin.car?0:r.lean)+(r.bump>0?Math.sin(r.bump*40)*.08:0);m.B.rotation.x=r.air?Math.max(-.2,Math.min(.16,-r.vy*.022)):0;riderAnim(r,m,dt,t)}
  else{m.B.position.y=r.y+(r.go?Math.sin(t*38+r.id)*.008*Math.min(1,r.spd/10):0);m.B.rotation.z=(r.gz||0)+(m.skin&&m.skin.car?-r.lean*.22:r.lean)+(r.bump>0?Math.sin(r.bump*40)*.12:0);m.B.rotation.x=(r.boost>0?-.03:0)+(r.air?Math.max(-.25,Math.min(.2,-r.vy*.03)):0);m.B.scale.set(1+sq,1-sq,1+sq)}
  if(r.trick&&r.air)r.trickT=(r.trickT||0)+dt;const tk=r.trick&&r.air?Math.min(1,r.trickT/.42):0;m.B.rotation.y=tk*Math.PI*2*(r.id%2?1:-1);
  m.UB.rotation.z=r.ub+(r.trick&&r.air?Math.sin(tk*Math.PI)*.35*(r.id%2?1:-1):0);m.UB.rotation.x=(r.boost>0?.12:0)-(r.trick&&r.air?Math.sin(tk*Math.PI)*.4:0);
  // item in hand: visible once the roulette has locked, gone the moment it is used
  // item in hand: visible once the roulette has locked, gone the moment it is used. Hanging items sit behind the kart instead.
  const hand=r.item&&!HANGV.includes(r.item)?r.item:null,holding=!!hand||r.ham>=0;r.arm.hold.g.visible=holding;if(r.arm.bar)r.arm.bar.visible=!holding;
  const hk=hand&&hand!=='hammer'?hand:null;if(hk&&!r.hands[hk]){r.hands[hk]=HANDMK[hk]();r.arm.hold.anchor.add(r.hands[hk])}
  for(const k in r.hands)r.hands[k].visible=k===hk;if(r.arm.hold.gl)r.arm.hold.gl.visible=!!hand;if(hk){const hm=r.hands[hk];hm.rotation.y=Math.sin(t*2+r.id)*.4;hm.position.y=Math.sin(t*4+r.id)*.02}
  if(r.hamMesh){const on=r.ham>=0;r.hamMesh.visible=on||r.item==='hammer';const k=on?Math.min(1,r.ham/.18):0;r.hamMesh.rotation.x=on?(-1.2+k*2.6):-.25;r.hamMesh.scale.setScalar(on?1:.62)}
  hangTick(r,dt,t);orbTick(r,dt,t);
  if(r.decoy>0){if(!r.holo){r.holo=m.skinRoot?m.skinRoot.clone():new T.Group();r.holo.traverse(o=>{if(o.isMesh){o.material=fxM.holo;if(o.isSkinnedMesh)o.visible=false}});S.add(r.holo)}const n=NL[r.idx],f=1-Math.exp(-Math.min(dt,.05)*10),H=r.holo;r.hs=(r.hs||0)+((latOf(r)>0?-1:1)-(r.hs||0))*(1-Math.exp(-Math.min(dt,.05)*3));const tx=r.x+n.x*r.hs*2.6,tz=r.z+n.z*r.hs*2.6,ty=r.ey+r.y;if(!H.userData.in||H.userData.in<t-.5){H.position.set(tx,ty,tz);H.rotation.y=r.h}H.userData.in=t;H.visible=true;fxM.holo.opacity=.3+Math.sin(t*3)*.06;H.position.x+=(tx-H.position.x)*f;H.position.y+=(ty-H.position.y)*f;H.position.z+=(tz-H.position.z)*f;H.rotation.y+=wrap(r.h-H.rotation.y)*f;H.scale.setScalar(m.skin&&m.skin.s||1)}else if(r.holo)r.holo.visible=false;
  if(r.cap>0&&r.comet){r.comet.position.set(r.x,r.ey+r.y,r.z);r.comet.rotation.y=r.vh;r.comet.userData.fl.scale.set(1,.8+Math.random()*.5,1)}}
// v19.3 turbo flame: small exhaust flames (two pipes on cars, one on bikes) instead of one hard cone. One shared shader:
// a tapered tube whose radius bulges just behind the nozzle and wobbles along its length; the colour runs white-hot core ->
// boost colour -> soft transparent edge (facing ratio), flickers all the time. Kept small (FLAMME) so drift sparks stay the
// eye-catcher. v19.4: every pow() gets a clamped base and the output is clamped: on iPhone (Metal) pow() of a tiny
// negative number gives NaN, and one NaN pixel turned the whole bloomed picture black. Burst on the kick at the start of each boost, a few sparks, a small smoke puff when the boost ends.
const FLM={geo:new T.CylinderGeometry(.05,1,1,12,8,true).translate(0,.5,0).rotateX(-Math.PI/2),
  vs:`uniform float uT,uLen,uSeed;varying float vT;varying vec3 vN,vV;
void main(){vT=uv.y;vec3 p=position;float t=clamp(vT,0.,1.);float prof=sin(min(1.,t*2.4+.12)*1.5708)*pow(max(1.-t*.92,0.),.8);
  float w=sin(t*9.-uT*31.+uSeed)*.5+sin(t*15.-uT*47.+uSeed*1.7)*.5;p.xy*=prof*(1.+w*.18);p.x+=w*.06*t;p.y+=sin(t*7.-uT*23.+uSeed)*.05*t;p.z*=uLen*(1.+sin(uT*37.+uSeed)*.08);
  vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fs:`uniform vec3 uCol;uniform float uA,uT,uSeed;varying float vT;varying vec3 vN,vV;
void main(){float t=clamp(vT,0.,1.);float f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.);float edge=mix(.45,1.,pow(f,1.3));float tail=pow(max(1.-t,0.),1.4);
  float fl=.82+.18*sin(uT*53.+uSeed*3.+t*11.);float core=smoothstep(.55,1.,f)*(1.-smoothstep(.05,.5,t));
  vec3 c=mix(uCol,vec3(1.,.97,.9),core*.9);float a=clamp(uA*edge*tail*fl,0.,1.);gl_FragColor=vec4(clamp(c*a,0.,1.),a);}`,
  pool:new T.PlaneGeometry(1.6,2.2).rotateX(-Math.PI/2)};
FLM.mat=(col)=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(col)},uA:{value:1},uT:{value:0},uLen:{value:1},uSeed:{value:Math.random()*6}},vertexShader:FLM.vs,fragmentShader:FLM.fs,
  transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});
{const d=new T.Mesh(FLM.geo,FLM.mat('#ffb020'));d.visible=false;d.frustumCulled=false;S.add(d)}   // compiled in the boot warm-up, nothing stalls mid-race
function flameTick(r,t){const show=(r.boost>0||(r.me&&RACE.charge))&&r.cap<=0&&!r.fall&&r.model.K.visible&&(r.me||dist2(r,st)<3600);
  if(!show){if(r.flm){if(r.flm.visible&&r.boost<=0&&(r.me||dist2(r,st)<900)){const p=r.flm.position;for(let k=0;k<(r.me?4:2);k++)emit(v3(p.x+(Math.random()-.5)*.5,p.y+.1,p.z+(Math.random()-.5)*.5),'#c9ccd2',v3((Math.random()-.5)*1.5,1+Math.random(),(Math.random()-.5)*1.5),.6,.5+Math.random()*.4,-1,false)}r.flm.visible=false}return}
  if(!r.flm){const g=new T.Group(),sk=SKINS[r.name]||{},car=!!sk.car,s=sk.s||1,m=FLM.mat('#ffb020'),mp=new T.MeshBasicMaterial({map:softT,color:'#ffb020',transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false});
    const ps=car?[-.3*s,.3*s]:[0],fs=ps.map(x=>{const f=new T.Mesh(FLM.geo,m);f.position.x=x;f.rotation.x=FLAMME.hoch;f.frustumCulled=false;g.add(f);return f}),gl=ps.map(x=>[flare('#ffb020',.5,g,x,0,-.12,.8),flare('#fff4dc',.22,g,x,0,-.08,.95)]);
    const pl=new T.Mesh(FLM.pool,mp);pl.position.set(0,-.5,-.6);g.add(pl);const fl=flare('#ffd27a',.8,g,0,0,-.15,.45);
    g.userData={fs,gl,m,mp,pl,fl,w:FLAMME.breite*s*(car?1:1.15),rear:(car?1.65:1.3)*s/1.2,hy:(car?.55:.7)*s/1.2};S.add(g);r.flm=g}
  const g=r.flm,u=g.userData,kick=r.kick>0?1:0,on=r.me&&!RACE.go?.55:1,col=r.me&&!RACE.go?'#ffb020':r.bCol||'#ffb020';
  const hv=r.hv??r.h;g.position.set(r.x-Math.sin(hv)*u.rear,r.ey+r.y+u.hy,r.z-Math.cos(hv)*u.rear);g.rotation.y=hv;
  const U=u.m.uniforms;U.uT.value=t%600;U.uLen.value=FLAMME.laenge*(1+kick*FLAMME.kick)*on;U.uA.value=FLAMME.hell*(1+kick*.5);U.uCol.value.set(col);
  for(const f of u.fs)f.scale.set(u.w*(1+kick*.35),u.w*(1+kick*.35),1);for(const [a,b] of u.gl){const k=FLAMME.glut*(.85+Math.random()*.3)*(1+kick*.6);a.scale.setScalar(.55*k);b.scale.setScalar(.26*k);a.material.color.set(col)}
  u.mp.color.set(col);u.mp.opacity=.16+kick*.14;u.pl.position.y=-u.hy+.06;u.fl.scale.setScalar(.7+kick*.6+Math.random()*.15);u.fl.material.color.set(col);
  if((r.me||dist2(r,st)<400)&&Math.random()<FLAMME.funken){const hx=Math.sin(hv),hz=Math.cos(hv),f=u.fs[(Math.random()*u.fs.length)|0],sx=Math.cos(hv)*f.position.x,sz=-Math.sin(hv)*f.position.x;
    emit(v3(g.position.x+sx-hx*.3,g.position.y,g.position.z+sz-hz*.3),Math.random()<.5?col:'#fff1c0',v3(hx*(r.spd*.8-5)+(Math.random()-.5)*2,.6+Math.random()*1.4,hz*(r.spd*.8-5)+(Math.random()-.5)*2),.18,.22,4,true)}
  g.visible=true}

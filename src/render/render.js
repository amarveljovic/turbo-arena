let FRAME=0;const HUDC={lap:'',time:'',sl:-1,lapE:$('lapN'),timeE:$('time')};
function render(dt,t){FRAME++;if(CER.on)ceTick(dt,t);else if(PICK.on)pkPre();if(ICQ.length&&(!RACE.go||PAUSED))bakeIcon(ICQ[0]);R.info.reset();
  const fx=Math.sin(st.vh),fz=Math.cos(st.vh),hx=Math.sin(st.h),hz=Math.cos(st.h);
  poseRider(st,dt,t);
  headG.rotation.z=-st.lean*.55-st.ub;headG.rotation.y=st.steer*.3;headG.position.y=.9+Math.sin(t*3)*.012;
  wheels.forEach(w=>w.sp.rotation.x+=st.spd*dt/w.r);frontPiv.rotation.y=fork.rotation.y=bar.rotation.y=(st.dDir?st.dDir*.18+st.steer*.08:st.steer*.22);
  contact.forEach(c=>{c.position.x=-st.lean*.45});blob.position.x=-st.lean*.9;blob.material.opacity=.5*Math.max(.25,1-st.y*.35);
  scarf.forEach((g,i)=>{g.rotation.y=Math.sin(t*12-i*1.2)*.08*(1+st.spd/MAX);g.rotation.x=-.12-.3*(1-Math.min(1,st.spd/MAX))+Math.sin(t*9-i)*.08*Math.min(1,st.spd/MAX)});
  hairBits.forEach((h,i)=>h.rotation.y=Math.sin(t*10+i)*.05*st.spd/MAX);
  if(st.kick>0)st.kick-=dt;flameTick(st,t);
  
  for(const r of racers){if(r.me)continue;const m=r.model;const vis=dist2(r,st)<40000;m.K.visible=vis;if(!vis){if(r.flm)r.flm.visible=false;if(r.kick>0)r.kick-=dt;continue}poseRider(r,dt,t);if(r.kick>0)r.kick-=dt;flameTick(r,t);
    // a rival between the camera and your own vehicle turns see-through (dithered), so it never blocks the view of the road
    if(m.rd){const cx=r.x-cam.position.x,cz=r.z-cam.position.z,cd=Math.sqrt(cx*cx+cz*cz);m.rd.u.uFade.value=cd>6?1:Math.max(.2,(cd-2.6)/3.4);if(cd<4.4)r.arm.hold.g.visible=false}   // (and what it holds in its hand is not drawn that close: a hammer would fill the corner of the screen)
    m.wheels.forEach(w=>w.sp.rotation.x+=r.spd*dt/w.r);m.anim.forEach(f=>f(r,t));m.head.rotation.z=-r.lean*.5}
  SKID.flush();
  for(const q of parts){if(q.life<=0)continue;q.life-=dt;q.v.y-=q.g*dt;q.m.position.addScaledVector(q.v,dt);const k=Math.max(0,q.life/q.max);q.m.scale.setScalar(q.sz*(q.g<0?1.6-k*.6:k));q.m.material.opacity=k;if(q.life<=0)q.m.visible=false}
  WAVE.value=t;CROWD.tick();GARD.tick();FW.tick(dt);farTick();if(MECH.fly){// v16: the clockwork follows the bell: the escapement lets every gear advance one notch per half swing (on the same race clock)
    const q=(RACE.go?RACE.t:0)*2/BELL.per+.5,fq=q-Math.floor(q),u=Math.min(1,Math.max(0,(fq-.72)/.28)),e=Math.floor(q)+u*u*(3-2*u);
    for(const w of MECH.more)w[0].rotation.z=e*w[1]*.9;
    if(BELL.zone){const k=1-Math.min(1,Math.abs(BELL.ang)/BELL.amp);BELL.zone.material.opacity=.04+.2*k*k;BELL.zone.position.copy(at(BELL.i,BELL.lat,.06));if(BELL.shad){BELL.shad.position.copy(at(BELL.i,BELL.lat,.05));BELL.shad.material.opacity=.62-.3*Math.min(1,Math.max(0,(BELL.h-2.8)/2.3))}}MECH.swing(Math.sin(BELL.ang/BELL.amp*1.5708))}waterT.offset.y+=dt*1.6;padT.offset.y-=dt*1.4;if(millSails)millSails.rotation.z+=dt*.6;{const pv=BELLG.userData.piv;pv.position.x=BELL.c;pv.rotation.z=BELL.ang;if(BELL.clap)BELL.clap.rotation.z=Math.max(-.4,Math.min(.4,BELL.amp*Math.sin(((RACE.go?RACE.t:0)-.3)*2*Math.PI/BELL.per)-BELL.ang))}KEEPFLAG.forEach(f=>f.rotation.y=Math.sin(t*2)*.3);
  for(const c of critters){c.m.position.set(c.x,c.y+(c.hop>0?Math.sin(c.hop/.3*Math.PI)*.25:Math.abs(Math.sin(t*5+c.ph))*.04),c.z);c.m.rotation.y=yawAt(c.i)+(c.dir>0?-Math.PI/2:Math.PI/2)}
  for(const b of boxes){const on=(RACE.go&&RACE.t>=BOX_APPEAR||RACE.wait||!RACE.go)&&b.t<=0,s=b.m.scale.x,tg=on?1:.01;b.m.scale.setScalar(s+(tg-s)*Math.min(1,dt*(on?9:24)));b.m.rotation.set(Math.sin(t*.7+b.ph)*.12,t*.55+b.ph,Math.cos(t*.6+b.ph)*.1);b.m.position.y=b.p.y+Math.sin(t*1.6+b.ph)*.14;{const cy=Math.atan2(cam.position.x-b.p.x,cam.position.z-b.p.z)-b.m.rotation.y;b.m.userData.core.rotation.y=cy;b.m.userData.coreO.rotation.y=cy;}
    if(on&&Math.random()<dt*.9&&dist2(b.p,st)<3600)emit(v3(b.p.x+(Math.random()-.5)*1.2,b.p.y+(Math.random()-.5)*1.2,b.p.z+(Math.random()-.5)*1.2),'#ffffff',v3(0,.6,0),.5,.25,0,true)}
  boxSync();
  for(const d of drones)d.mesh.children.forEach(c=>{if(c.geometry===fxG.rotor)c.rotation.y+=dt*40});
  for(const b of balls)if(b.m.userData.spin)b.m.userData.spin.rotation.z+=dt*12;
  hudRoll(dt);
  {const tc=RACE.rain>0?'rain on':st.slow>0?'blue on':'';if(HUDC.tint!==tc){HUDC.tint=tc;$('tint').className=tc}}
  const place=st.place;if(place!==st.lastPlace){const pe=$('place');pe.innerHTML=place+'<sup>.</sup>';pe.classList.toggle('p1',place===1);pe.classList.add('pop');setTimeout(()=>pe.classList.remove('pop'),200);st.lastPlace=place}
  gems.forEach((g,gk)=>{g.m.rotation.y=t*2+g.i;g.m.position.y=g.y+Math.sin(t*3+g.i)*.15;if(g.m.visible){g.m.updateMatrix();gemI.setMatrixAt(gk,g.m.matrix)}else gemI.setMatrixAt(gk,ZEROM)});gemI.instanceMatrix.needsUpdate=true;
  mmTick(dt,t);guardTick(dt,t);VEG.uT.value=t;bandeTick(dt);
  // race camera: slightly raised chaser; looks into the bend ahead, follows the travel direction (so a drifting tail shows), soft over jumps
  const dist=CAM.d+camV.bk, hgt=CAM.h+camV.dip, sx=st.x+(st.vox||0), sz=st.z+(st.voz||0); // follows the shown car (a contact push glides, the camera too)
  const ahead=yawAt(st.idx+Math.round(14+st.spd*.45));
  camDK+=((st.dDir?1:0)-camDK)*Math.min(1,dt*5);   // drift on/off blends in: no kink in the camera's turn rate when a drift starts or ends
  const target=st.vh+wrap(ahead-st.vh)*(CAM.vorausschau-.04*camDK)+st.slip*(.1+(CAM.driftDreh-.1)*camDK);   // v19: turns a little more with the drift
  camYaw+=wrap(target-camYaw)*Math.min(1,dt*(4.2-1.6*camDK));if(!camInit){camYaw=target;camEl=st.ey;camAir=st.y;camDK=st.dDir?1:0;Object.assign(camV,{acc:0,pv:st.spd,bk:0,dip:0,dv:0,pl:0})}
  // v19 camera springs (drawing only): stays back a little while accelerating, comes closer when braking or hit, further back in a turbo; dips on landing
  {const ds=Math.min(dt,.05),acc=ds>0?Math.max(-60,Math.min(60,(st.spd-camV.pv)/ds)):0;camV.pv=st.spd;camV.acc+=(acc-camV.acc)*Math.min(1,dt*6);
   const tb=Math.max(-CAM.zugMax*.6,Math.min(CAM.zugMax,camV.acc*CAM.zug))+(st.boost>0?CAM.turboZurueck:0);camV.bk+=(tb-camV.bk)*Math.min(1,dt*CAM.federn);
   if(st.land>camV.pl+.01)camV.dv-=CAM.landeDip*13.5*Math.min(1,(st.landK||.05)/.14);camV.pl=st.land>0?st.land:0;camV.dv+=(-camV.dip*90-camV.dv*12)*ds;camV.dip+=camV.dv*ds}
  camEl+=(st.ey-camEl)*Math.min(1,dt*5);{const sy=st.fall?Math.max(st.y,-3):st.y;camAir+=(sy-camAir)*Math.min(1,dt*(sy>camAir?3.2:6.5))}
  // look back (button held): the camera jumps (no swing) round to the front of the kart and looks back at it; throws then go backwards
  {const b=lookBack()&&RACE.go&&!st.fin?1:0;if(st.fin)camBk+=(1-camBk)*Math.min(1,dt*2.5);else{if(b!==camBk)camInit=false;camBk=b}} /* v20.6: after the finish the camera swings round to AyVe's face (cheer or frown) */const cy=camYaw+camBk*Math.PI;
  want.set(sx-Math.sin(cy)*dist,camEl+hgt+camAir*.55,sz-Math.cos(cy)*dist);
  if(!camInit){camPos.copy(want);camInit=true}
  camPos.lerp(want,1-Math.exp(-dt*25));{const dx=camPos.x-sx,dz=camPos.z-sz,dd=Math.hypot(dx,dz),mx=dist*1.22;if(dd>mx){camPos.x=sx+dx/dd*mx;camPos.z=sz+dz/dd*mx}}
  {const ci=nearestXZ(camPos.x,camPos.z,st.idx),n=NL[ci],cl=(camPos.x-P[ci].x)*n.x+(camPos.z-P[ci].z)*n.z,lm=WF[ci]-.2;if(TUN[ci]&&Math.abs(cl)>lm){const cc=Math.sign(cl)*lm-cl;camPos.x+=n.x*cc;camPos.z+=n.z*cc}}
  cam.position.copy(camPos);
  if(st.boostEdge)shake=Math.max(shake,CAM.turboRuck);if(st.stun>0&&(st.stunType==='mine'||st.stunType==='drone'||st.stunType==='ball'))shake=.25;shake=Math.max(0,shake-dt);if(shake>0)cam.position.y+=(Math.random()-.5)*shake;
  look.set(sx+Math.sin(cy)*CAM.la,camEl+CAM.ly+camAir*.3+camV.dip*.5,sz+Math.cos(cy)*CAM.la);cam.lookAt(look);if(window.__camHook)window.__camHook(cam,st);
  if(st.boostEdge)fovKick=1;fovKick*=Math.exp(-dt*2.4);fovB+=((st.boost>0?CAM.fovTurbo:0)+(st.cap>0?CAM.fovKapsel:0)+CAM.fovKick*fovKick-fovB)*Math.min(1,dt*7);
  const asp=cam.aspect,baseF=asp>=16/9?CAM.fov:2*Math.atan(Math.tan(CAM.fov*Math.PI/360)*(16/9)/asp)*180/Math.PI;const tf=baseF+(st.spd/MAX)*CAM.fovTempo+fovB;if(!RACE.go&&!fovB)cam.fov=tf;cam.fov+=(tf-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix();if(SHOW.cam)SHOW.cam(dt,t);
  // the light follows the rider in whole shadow-map pixels; a freely gliding light makes every shadow edge crawl while driving
  const sf=CER.on?CER.foc:st;
  {const tx=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x,a=sf.x*SHX.x+sf.ey*SHX.y+sf.z*SHX.z,b=sf.x*SHY.x+sf.ey*SHY.y+sf.z*SHY.z,da=Math.round(a/tx)*tx-a,db=Math.round(b/tx)*tx-b,
    px=sf.x+SHX.x*da+SHY.x*db,py=sf.ey+SHX.y*da+SHY.y*db,pz=sf.z+SHX.z*da+SHY.z*db;sun.position.set(px+SUND.x*100,py+SUND.y*100,pz+SUND.z*100);sun.target.position.set(px,py,pz)}
  sunF.position.set(sf.x+SUND.x*900,SUND.y*900,sf.z+SUND.z*900);sunH.position.set(sf.x+SUND.x*1000,SUND.y*1000-90,sf.z+SUND.z*1000);
  // tunnel: warm fill light that travels with the rider, so riders and items stay readable
  {const it=TUN[st.idx]||TUN[idw(st.idx+12)];tunL.intensity+=((it?60:0)-tunL.intensity)*Math.min(1,dt*4);tunL.position.set(st.x+fx*4,st.ey+5.5,st.z+fz*4);hemi.intensity+=((it?.6:1.15)-hemi.intensity)*Math.min(1,dt*3)}
  clouds[0].rotation.y+=dt*.0022;
  {const a=Math.min(st.lap,LAPS)+'/'+LAPS;if(a!==HUDC.lap){HUDC.lap=a;HUDC.lapE.textContent=a}if((FRAME&1)===0){const b=fmt(st.tot);if(b!==HUDC.time){HUDC.time=b;HUDC.timeE.textContent=b}}}
  if(RACE.fin&&$('res').classList.contains('on')){resT+=dt;if(resT>.5){resT=0;fillResults()}}
  {const u=grade.uniforms,o=st.boost>0?Math.min(.8,st.boost*2):0;u.ln.value+=(o-u.ln.value)*Math.min(1,dt*18);if(u.ln.value<.004)u.ln.value=0;if(o>0)u.lr.value=Math.random()*.14;u.asp.value=cam.aspect}
  hudIncoming();
  if(SHN>1){R.shadowMap.needsUpdate=(FRAME%SHN)===0}
  if(!window.__norender)comp.render();
  if(CER.on||PICK.on)ceRestore();
}
const tunL=new T.PointLight('#ffc27a',0,34,1.6);S.add(tunL);
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});const comp=new EffectComposer(R,rt);comp.renderTarget1.samples=0;comp.addPass(new RenderPass(S,cam));
const bloom=new UnrealBloomPass(new T.Vector2(256,256),.16,.4,.97);comp.addPass(bloom);comp.addPass(new OutputPass());
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},sat:{value:1.02},vig:{value:.16},wb:{value:new T.Vector3(1.03,1.0,.91)},con:{value:1.04},ln:{value:0},lr:{value:0},asp:{value:2}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,vig,con,ln,lr,asp;uniform vec3 wb;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=wb;c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);float d=distance(vUv,vec2(.5));c.rgb*=1.-vig*smoothstep(.45,.9,d);'
    // speed lines while boosting: thin white wedges from the screen edges towards the vanishing point, new on every frame
    +'if(ln>0.){vec2 q=vec2((vUv.x-.5)*asp,vUv.y-.38);float a=(atan(q.y,q.x)+lr)*5.2087,s=fract(a),hh=fract(sin(floor(a)*12.9898+lr*91.)*43758.5453),hw=.02+.04*hh,w=smoothstep(.5-hw-.015,.5-hw,s)*(1.-smoothstep(.5+hw,.5+hw+.015,s)),R=sqrt(.36*asp*asp+.5184),r0=mix(.2,.5,fract(hh*7.31))*R;c.rgb=mix(c.rgb,vec3(1.),w*smoothstep(r0,r0+.35*R,length(q))*.9*ln);}gl_FragColor=c;}'});comp.addPass(grade);

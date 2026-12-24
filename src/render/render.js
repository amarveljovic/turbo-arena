let FRAME=0;const HUDC={lap:'',time:'',sl:-1,lapE:$('lapN'),timeE:$('time')};
function render(dt,t){FRAME++;if(CER.on)ceTick(dt,t);else if(PICK.on)pkPre();if(ICQ.length&&(!RACE.go||PAUSED))bakeIcon(ICQ[0]);R.info.reset();
  const fx=Math.sin(st.vh),fz=Math.cos(st.vh);
  for(const r of racers)racerFrameTick(r,dt,t);
  SKID.flush();
  for(const q of parts){if(q.life<=0)continue;q.life-=dt;q.v.y-=q.g*dt;q.m.position.addScaledVector(q.v,dt);const k=Math.max(0,q.life/q.max);q.m.scale.setScalar(q.sz*(q.g<0?1.6-k*.6:k));q.m.material.opacity=k;if(q.life<=0)q.m.visible=false}
  WAVE.value=t;CROWD.tick();FW.tick(dt);farTick();padT.offset.y-=dt*1.4;TRACK.frame(dt,t,CER.on?CER.foc:st);
  for(const b of boxes){const on=(RACE.go&&RACE.t>=BOX_APPEAR||RACE.wait||!RACE.go)&&b.t<=0,s=b.m.scale.x,tg=on?1:.01;b.m.scale.setScalar(s+(tg-s)*Math.min(1,dt*(on?9:24)));b.m.rotation.set(Math.sin(t*.7+b.ph)*.12,t*.55+b.ph,Math.cos(t*.6+b.ph)*.1);b.m.position.y=b.p.y+Math.sin(t*1.6+b.ph)*.14;{const cy=Math.atan2(cam.position.x-b.p.x,cam.position.z-b.p.z)-b.m.rotation.y;b.m.userData.core.rotation.y=cy;b.m.userData.coreO.rotation.y=cy;}
    if(on&&Math.random()<dt*.9&&dist2(b.p,st)<3600)emit(v3(b.p.x+(Math.random()-.5)*1.2,b.p.y+(Math.random()-.5)*1.2,b.p.z+(Math.random()-.5)*1.2),'#ffffff',v3(0,.6,0),.5,.25,0,true)}
  boxSync();
  for(const d of drones)d.mesh.children.forEach(c=>{if(c.geometry===fxG.rotor)c.rotation.y+=dt*40});
  for(const b of balls)if(b.m.userData.spin)b.m.userData.spin.rotation.z+=dt*12;
  hudRoll(dt);
  {const tc=RACE.rain>0?'rain on':st.slow>0?'blue on':'';if(HUDC.tint!==tc){HUDC.tint=tc;$('tint').className=tc}}
  const place=st.place;if(place!==st.lastPlace){const pe=$('place');pe.innerHTML=place+'<sup>.</sup>';pe.classList.toggle('p1',place===1);pe.classList.add('pop');setTimeout(()=>pe.classList.remove('pop'),200);st.lastPlace=place}
  gems.forEach((g,gk)=>{g.m.rotation.y=t*2+g.i;g.m.position.y=g.y+Math.sin(t*3+g.i)*.15;if(g.m.visible){g.m.updateMatrix();gemI.setMatrixAt(gk,g.m.matrix)}else gemI.setMatrixAt(gk,ZEROM)});gemI.instanceMatrix.needsUpdate=true;
  mmTick(dt,t);guardTick(dt,t);bandeTick(dt);
  raceCamera(dt,t);if(SHOW.cam)SHOW.cam(dt,t);racersCull();
  // the light follows the rider in whole shadow-map pixels; a freely gliding light makes every shadow edge crawl while driving
  const sf=CER.on?CER.foc:st;
  {const tx=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x,a=sf.x*SHX.x+sf.ey*SHX.y+sf.z*SHX.z,b=sf.x*SHY.x+sf.ey*SHY.y+sf.z*SHY.z,da=Math.round(a/tx)*tx-a,db=Math.round(b/tx)*tx-b,
    px=sf.x+SHX.x*da+SHY.x*db,py=sf.ey+SHX.y*da+SHY.y*db,pz=sf.z+SHX.z*da+SHY.z*db;sun.position.set(px+SUND.x*100,py+SUND.y*100,pz+SUND.z*100);sun.target.position.set(px,py,pz)}
  // tunnel: warm fill light that travels with the rider, so riders and items stay readable
  {const it=TUN[st.idx]||TUN[idw(st.idx+12)];tunL.intensity+=((it?60:0)-tunL.intensity)*Math.min(1,dt*4);tunL.position.set(st.x+fx*4,st.ey+5.5,st.z+fz*4);hemi.intensity+=(TRACK.hemi[it?1:0]-hemi.intensity)*Math.min(1,dt*3)}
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
const GRADE={sat:1.02,vig:.16,wb:[1.03,1.0,.91],con:1.04,bloom:[.16,.4,.97],...TRACK.grade};   // final picture; a track may set its own mood
const bloom=new UnrealBloomPass(new T.Vector2(256,256),...GRADE.bloom);comp.addPass(bloom);comp.addPass(new OutputPass());
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},sat:{value:GRADE.sat},vig:{value:GRADE.vig},wb:{value:new T.Vector3(...GRADE.wb)},con:{value:GRADE.con},ln:{value:0},lr:{value:0},asp:{value:2}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,vig,con,ln,lr,asp;uniform vec3 wb;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=wb;c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);float d=distance(vUv,vec2(.5));c.rgb*=1.-vig*smoothstep(.45,.9,d);'
    // speed lines while boosting: thin white wedges from the screen edges towards the vanishing point, new on every frame
    +'if(ln>0.){vec2 q=vec2((vUv.x-.5)*asp,vUv.y-.38);float a=(atan(q.y,q.x)+lr)*5.2087,s=fract(a),hh=fract(sin(floor(a)*12.9898+lr*91.)*43758.5453),hw=.02+.04*hh,w=smoothstep(.5-hw-.015,.5-hw,s)*(1.-smoothstep(.5+hw,.5+hw+.015,s)),R=sqrt(.36*asp*asp+.5184),r0=mix(.2,.5,fract(hh*7.31))*R;c.rgb=mix(c.rgb,vec3(1.),w*smoothstep(r0,r0+.35*R,length(q))*.9*ln);}gl_FragColor=c;}'});comp.addPass(grade);

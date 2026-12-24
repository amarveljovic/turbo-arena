// ---------- draws one picture: moving things, camera, light, then bloom and colour grading ----------
let FRAME = 0;
const HUDC = { lap: '', time: '', sl: -1, lapE: $('lapN'), timeE: $('time') };
function render(dt, t) {
  FRAME++;
  if (CER.on) ceTick(dt, t);
  else if (PICK.on) pkPre();
  R.info.reset();
  const fx = Math.sin(st.vh);
  const fz = Math.cos(st.vh);
  partTick(dt);
  JETS.mesh.count = 0;
  for (const r of racers) racerFrameTick(r, dt, t);
  SKID.flush();
  jetsFlush(t);
  WAVE.value = t;
  CROWD.tick();
  FW.tick(dt);
  farTick();
  padT.offset.y -= dt * 1.4;
  TRACK.frame(dt, t, CER.on ? CER.foc : st);
  cam.getWorldDirection(EYE);
  boxTick(dt, t);
  gemsDraw(t);
  flyingTick(t);
  hudRoll(dt);
  hudDrift();
  {
    const tc = RACE.rain > 0 ? 'rain on' : st.slow > 0 ? 'blue on' : '';
    if (HUDC.tint !== tc) {
      HUDC.tint = tc;
      $('tint').className = tc;
    }
  }
  const place = st.place;
  if (place !== st.lastPlace) {
    const pe = $('place');
    pe.innerHTML = place + '<sup>.</sup>';
    pe.className = 'o pop p' + place;
    setTimeout(() => pe.classList.remove('pop'), 200);
    st.lastPlace = place;
  }
  mmTick(dt, t);
  guardTick(dt, t);
  bandeTick(dt);
  raceCamera(dt, t);
  if (SHOW.cam) SHOW.cam(dt, t);
  racersCull();
  setsTick();
  // the light follows the rider in whole shadow-map pixels; a freely gliding light makes every shadow edge crawl while
  // driving
  const sf = CER.on ? CER.foc : st;
  {
    const tx = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x;
    const a = sf.x * SHX.x + sf.ey * SHX.y + sf.z * SHX.z;
    const b = sf.x * SHY.x + sf.ey * SHY.y + sf.z * SHY.z;
    const da = Math.round(a / tx) * tx - a;
    const db = Math.round(b / tx) * tx - b;
    const px = sf.x + SHX.x * da + SHY.x * db;
    const py = sf.ey + SHX.y * da + SHY.y * db;
    const pz = sf.z + SHX.z * da + SHY.z * db;
    sun.position.set(px + SUND.x * 100, py + SUND.y * 100, pz + SUND.z * 100);
    sun.target.position.set(px, py, pz);
  }
  // tunnel: warm fill light that travels with the rider, so riders and items stay readable
  {
    const it = TUN[st.idx] || TUN[idw(st.idx + 12)];
    tunL.intensity += ((it ? 60 : 0) - tunL.intensity) * Math.min(1, dt * 4);
    tunL.position.set(st.x + fx * 4, st.ey + 5.5, st.z + fz * 4);
    hemi.intensity += (TRACK.hemi[it ? 1 : 0] - hemi.intensity) * Math.min(1, dt * 3);
  }
  {
    const a = Math.min(st.lap, LAPS) + '/' + LAPS;
    if (a !== HUDC.lap) {
      HUDC.lap = a;
      HUDC.lapE.textContent = a;
    }
    if ((FRAME & 1) === 0) {
      const b = fmt(st.tot);
      if (b !== HUDC.time) {
        HUDC.time = b;
        HUDC.timeE.textContent = b;
      }
    }
  }
  if (RACE.fin && $('res').classList.contains('on')) {
    resT += dt;
    if (resT > 0.5) {
      resT = 0;
      fillResults();
    }
  }
  {
    const u = grade.uniforms;
    const o = st.boost > 0 ? Math.min(0.8, st.boost * 2) : 0;
    u.ln.value += (o - u.ln.value) * Math.min(1, dt * 18);
    if (u.ln.value < 0.004) u.ln.value = 0;
    if (o > 0) u.lr.value = Math.random() * 0.14;
    u.asp.value = cam.aspect;
  }
  hudIncoming();
  if (SHN > 1) {
    R.shadowMap.needsUpdate = FRAME % SHN === 0;
  }
  rainTick(dt, t);
  partFlush();
  if (!window.__norender) comp.render();
  if (CER.on || PICK.on) ceRestore();
}
const tunL = new T.PointLight('#ffc27a', 0, 34, 1.6);
S.add(tunL);
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
const comp = new EffectComposer(R, rt);
comp.renderTarget1.samples = 0;
comp.addPass(new RenderPass(S, cam));
// final picture; a track may set its own mood
const GRADE = { sat: 1.02, vig: 0.16, wb: [1.03, 1.0, 0.91], con: 1.04, bloom: [0.16, 0.4, 0.97], ...TRACK.grade };
const bloom = new UnrealBloomPass(new T.Vector2(256, 256), ...GRADE.bloom);
comp.addPass(bloom);
comp.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    sat: { value: GRADE.sat },
    vig: { value: GRADE.vig },
    wb: { value: new T.Vector3(...GRADE.wb) },
    con: { value: GRADE.con },
    ln: { value: 0 },
    lr: { value: 0 },
    asp: { value: 2 }
  },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'uniform sampler2D tDiffuse;uniform float sat,vig,con,ln,lr,asp;uniform vec3 wb;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=wb;c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);float d=distance(vUv,vec2(.5));c.rgb*=1.-vig*smoothstep(.45,.9,d);' +
    // speed lines while boosting: thin white wedges from the screen edges towards the vanishing point, new on every
    // frame
    'if(ln>0.){vec2 q=vec2((vUv.x-.5)*asp,vUv.y-.38);float a=(atan(q.y,q.x)+lr)*5.2087,s=fract(a),hh=fract(sin(floor(a)*12.9898+lr*91.)*43758.5453),hw=.02+.04*hh,w=smoothstep(.5-hw-.015,.5-hw,s)*(1.-smoothstep(.5+hw,.5+hw+.015,s)),R=sqrt(.36*asp*asp+.5184),r0=mix(.2,.5,fract(hh*7.31))*R;c.rgb=mix(c.rgb,vec3(1.),w*smoothstep(r0,r0+.35*R,length(q))*.9*ln);}gl_FragColor=c;}'
});
comp.addPass(grade);

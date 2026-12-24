// ---------- v18 fireworks: the show of the last lap (each track lays out its own, see fireworkShow below)
// One mesh of spark streaks, built once at load and moved in its vertex shader: one draw call, nothing is made at race
// time.
// FW.fire() starts the show. Its only caller is the lap code of the human player (last lap, own progress), once per
// race; reset() stops it and frees it for the next race. The clock is the render time step, so a pause holds it.
const FW = { t: -1, end: 0, cue: 0, cues: [], at: [0, 0] };
// build(tools) places rockets and shells; at = [from, to] track points where the player's last lap starts the show
function fireworkShow(at0, build) {
  FW.at = at0;
  const Q = [];
  const V = [];
  const K = [];
  const C = [];
  const A = [];
  const F = [];
  const I = [];
  let sd = 18;
  let nq = 0;
  const r = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
  const GOLD = [1.75, 0.92, 0.1, 0.9];
  const PALE = [2, 1.45, 0.5, 0.8];
  const RUBY = [1.9, 0.1, 0.3, 0.92];
  const PINK = [2.1, 0.55, 0.75, 0.85];
  // one spark = one streak (a quad between where the spark is and where it was `trail` seconds ago); kind 1 = round
  // glow
  const spark = (c, v, t0, life, drag, grav, width, col, trail, tw, kind = 0) => {
    for (const [al, sdn] of [
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1]
    ]) {
      Q.push(c[0], c[1], c[2]);
      V.push(v[0], v[1], v[2], t0);
      K.push(life, drag, grav, width);
      C.push(col[0], col[1], col[2], col[3]);
      A.push(al, sdn, trail);
      F.push(tw, kind);
    }
    I.push(nq, nq + 1, nq + 2, nq + 2, nq + 1, nq + 3);
    nq += 4;
    FW.end = Math.max(FW.end, t0 + life + 0.05);
  };
  // a shell: n sparks spread evenly over a sphere (golden-angle spiral) and a short glow at the burst
  const shell = (c, t0, n, speed, life, drag, grav, width, col, trail, tw, col2, snd) => {
    for (let k = 0; k < n; k++) {
      const y = 1 - (2 * (k + 0.5)) / n;
      const rad = Math.sqrt(1 - y * y);
      const a = k * 2.39996 + r() * 0.3;
      const s = speed * (0.84 + 0.16 * r());
      spark(
        c,
        [Math.cos(a) * rad * s, y * s, Math.sin(a) * rad * s],
        t0,
        life * (0.8 + 0.2 * r()),
        drag,
        grav,
        width,
        col2 && k % 4 === 0 ? col2 : col,
        trail,
        tw ? 0.05 + r() * 6 : 0
      );
    }
    spark(
      c,
      [0, 0, 0],
      t0,
      0.36,
      1,
      0,
      (speed / drag) * 0.8,
      [col[0] * 0.3, col[1] * 0.3, col[2] * 0.3, 0.12],
      0,
      0,
      1
    );
    if (snd) FW.cues.push([t0, snd]);
  };
  // the rocket climbs from behind the castle (walls and roofs hide its lower way) and ends where its shell opens
  const rocket = (c, h, t0, dur) => {
    const k = 2.6;
    const e = (1 - Math.exp(-k * dur)) / k;
    spark(
      [c[0], c[1] - h, c[2]],
      [(r() - 0.5) * 3, h / e, (r() - 0.5) * 3],
      t0 - dur,
      dur,
      k,
      0,
      0.9,
      [1.6, 1.2, 0.7, 0.6],
      0.16,
      0
    );
  };
  // a point behind a castle as the driver sees it from track index i: back metres behind the castle centre, lat metres
  // to the driver's left
  const behind = (cx, cz, i, back, lat, y) => {
    const p = P[i];
    const dx = cx - p.x;
    const dz = cz - p.z;
    const l = Math.hypot(dx, dz);
    return [cx + (dx / l) * back + (dz / l) * lat, y, cz + (dz / l) * back - (dx / l) * lat];
  };
  build({ shell, rocket, behind, GOLD, PALE, RUBY, PINK });
  FW.cues.sort((a, b) => a[0] - b[0]);
  const g = new T.BufferGeometry();
  const at = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
  at('position', Q, 3);
  at('aV', V, 4);
  at('aK', K, 4);
  at('aC', C, 4);
  at('aQ', A, 3);
  at('aF', F, 2);
  g.setIndex(I);
  FW.u = { uT: { value: -1 } };
  const m = new T.ShaderMaterial({
    uniforms: FW.u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `uniform float uT;attribute vec4 aV,aK,aC;attribute vec3 aQ;attribute vec2 aF;varying vec4 vC;varying vec3 vQ;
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
    fragmentShader: `varying vec4 vC;varying vec3 vQ;
void main(){float a;if(vQ.z>.5){float d=length(vec2(vQ.x*2.-1.,vQ.y));a=1.-smoothstep(0.,1.,d);a*=a;}
 else{a=(1.-smoothstep(.25,1.,abs(vQ.y)))*(1.-vQ.x)*(1.-vQ.x)*(1.+.8*(1.-smoothstep(0.,.25,vQ.x)));}
 gl_FragColor=vec4(vC.rgb*a,min(1.,vC.a*a));}`
  });
  FW.mesh = new T.Mesh(g, m);
  FW.mesh.frustumCulled = false;
  FW.mesh.visible = false;
  FW.mesh.renderOrder = 4;
  FW.mesh.userData.keep = true;
  S.add(FW.mesh);
  FW.n = nq / 4;
}
FW.fire = () => {
  FW.t = 0;
  FW.cue = 0;
  FW.u.uT.value = 0;
  FW.mesh.visible = true;
  FW.count = (FW.count || 0) + 1;
};
FW.stop = () => {
  FW.t = -1;
  FW.u.uT.value = -1;
  FW.mesh.visible = false;
};
FW.tick = dt => {
  if (FW.t < 0) return;
  FW.t += dt;
  if (FW.t >= FW.end) {
    FW.stop();
    return;
  }
  FW.u.uT.value = FW.t;
  while (FW.cue < FW.cues.length && FW.t >= FW.cues[FW.cue][0]) sfx('fw', FW.cues[FW.cue++][1]);
};
window.__fw = FW;

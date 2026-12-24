// ---------- turbo flame: one small flame per exhaust pipe (the pipes are part of the vehicle: mount.auspuff); all
// flames of all riders are ONE draw call ----------
// A tapered tube whose radius bulges just behind the nozzle and wobbles along its length; the colour runs white-hot
// core -> boost colour -> soft transparent edge, flickering all the time. Kept small (FLAMME) so drift sparks stay the
// eye-catcher. Every pow() gets a clamped base: on iPhone (Metal) pow() of a tiny negative number is NaN, and one NaN
// pixel turns the whole bloomed picture black.
const JETS = (() => {
  const max = 40;
  const geo = new T.CylinderGeometry(0.05, 1, 1, 12, 8, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
  const look = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const fire = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); // colour + strength; length + phase
  geo.setAttribute('iLook', look);
  geo.setAttribute('iFire', fire);
  const mat = new T.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    vertexShader: `
attribute vec4 iLook;attribute vec2 iFire;uniform float uT;varying float vT;varying vec2 vFlick;varying vec3 vN,vV;varying vec4 vLook;
void main(){vT=uv.y;vLook=iLook;vFlick=vec2(uT,iFire.y);
  vec3 p=position;float t=clamp(vT,0.,1.),prof=sin(min(1.,t*2.4+.12)*1.5708)*pow(max(1.-t*.92,0.),.8),w=sin(t*9.-uT*31.+iFire.y)*.5+sin(t*15.-uT*47.+iFire.y*1.7)*.5;
  p.xy*=prof*(1.+w*.18);p.x+=w*.06*t;p.y+=sin(t*7.-uT*23.+iFire.y)*.05*t;p.z*=iFire.x*(1.+sin(uT*37.+iFire.y)*.08);
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `
varying float vT;varying vec2 vFlick;varying vec3 vN,vV;varying vec4 vLook;
void main(){float t=clamp(vT,0.,1.),f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.),edge=mix(.45,1.,pow(f,1.3)),tail=pow(max(1.-t,0.),1.4),
    flick=.82+.18*sin(vFlick.x*53.+vFlick.y*3.+t*11.),core=smoothstep(.55,1.,f)*(1.-smoothstep(.05,.5,t));
  float a=clamp(vLook.a*edge*tail*flick,0.,1.);gl_FragColor=vec4(clamp(mix(vLook.rgb,vec3(1.,.97,.9),core*.9)*a,0.,1.),a);}`
  });
  const mesh = new T.InstancedMesh(geo, mat, max);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  S.add(mesh);
  return { mesh, look, fire, max, own: new T.Matrix4(), p: new T.Vector3() };
})();
// one flame for this picture: where on the vehicle (its world matrix and a point on it), radius and length in metres,
// colour, strength, phase of the flicker
function flame(world, at, w, len, colour, strength, phase) {
  const i = JETS.mesh.count;
  const c = tintOf(colour);
  if (i >= JETS.max) return;
  JETS.mesh.count++;
  dm.position.fromArray(at);
  dm.rotation.set(FLAMME.hoch, 0, 0);
  dm.scale.set(w, w, 1);
  dm.updateMatrix();
  dm.rotation.set(0, 0, 0);
  dm.scale.set(1, 1, 1);
  JETS.mesh.setMatrixAt(i, JETS.own.multiplyMatrices(world, dm.matrix));
  JETS.look.setXYZW(i, c.r, c.g, c.b, strength);
  JETS.fire.setXY(i, len, phase);
}
function flameTick(r, t) {
  const on =
    (r.boost > 0 || (r.me && RACE.charge)) && r.cap <= 0 && !r.fall && r.model.K.visible && (r.me || inView(r, 60));
  const pipes = r.model.mount.auspuff;
  const body = r.model.body;
  if (!on && !r.flaming) return;
  body.updateWorldMatrix(true, false);
  if (!on) {
    r.flaming = false;
    if (r.boost <= 0 && (r.me || inView(r, 30)))
      for (const q of pipes) smokeFx(JETS.p.fromArray(q).applyMatrix4(body.matrixWorld));
    return;
  }
  r.flaming = true;
  const wait = r.me && !RACE.go;
  const kick = r.kick > 0 ? 1 : 0;
  const colour = wait ? '#ffb020' : r.bCol || '#ffb020';
  const len = FLAMME.laenge * (1 + kick * FLAMME.kick) * (wait ? 0.55 : 1);
  const w = FLAMME.breite * (pipes.length > 1 ? 1 : 1.2) * (1 + kick * 0.35);
  const k = FLAMME.glut * (0.85 + dice() * 0.3) * (1 + kick * 0.6);
  pipes.forEach((q, n) => {
    flame(body.matrixWorld, q, w, len, colour, FLAMME.hell * (1 + kick * 0.5), r.id * 1.7 + n * 2.3);
    const p = JETS.p.fromArray(q);
    p.z -= 0.12;
    p.applyMatrix4(body.matrixWorld);
    glint(GLOW, p.x, p.y, p.z, colour, 0.52 * k, 0.7);
    glint(GLOW, p.x, p.y, p.z, '#fff4dc', 0.2 * k, 0.8);
    if ((r.me || inView(r, 20)) && dice() < FLAMME.funken)
      jet(SPARK, 1, r, p, [colour, '#fff1c0'], 5 - r.spd * 0.8, 2, 0.18, 0.05);
  });
}
function jetsFlush(t) {
  JETS.mesh.material.uniforms.uT.value = t % 600;
  if (JETS.mesh.count) for (const a of [JETS.mesh.instanceMatrix, JETS.look, JETS.fire]) a.needsUpdate = true;
}

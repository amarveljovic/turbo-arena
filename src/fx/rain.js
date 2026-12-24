// ---------- rain of the weather item: streaks in a box around the camera (one draw call, moved in the shader), rings
// where drops hit the road ----------
const RAIN = (() => {
  const n = 640;
  const geo = new T.InstancedBufferGeometry();
  const drop = new Float32Array(n * 4).map(() => dice());
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('iDrop', new T.InstancedBufferAttribute(drop, 4));
  const mat = new T.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uEye: { value: new T.Vector3() }, uShow: { value: 0 } },
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.AdditiveBlending,
    vertexShader: `
attribute vec4 iDrop;uniform float uT;uniform vec3 uEye;varying vec2 vQ;varying float vKind;
void main(){vec3 box=vec3(34.,18.,34.),fall=vec3(.17,-.98,.06);vQ=position.xy;vKind=iDrop.w;
  vec3 p=mod(iDrop.xyz*box+fall*uT*(26.+9.*iDrop.w)-uEye+box*.5,box)+uEye-box*.5;                     // the same drops come round again
  vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p-fall*(1.1+.8*iDrop.w),1.);vec2 d=b.xy-a.xy;
  vec4 c=mix(a,b,position.y);c.xy+=normalize(vec2(d.y,-d.x)+1e-5)*position.x*.024*max(1.,-a.z*.12);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `
uniform float uShow;varying vec2 vQ;varying float vKind;
void main(){float a=(1.-abs(vQ.x))*(1.-vQ.y)*uShow;gl_FragColor=vec4(mix(vec3(.62,.82,1.),vec3(1.,.72,.95),step(.8,vKind))*a,a);}`
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 7;
  S.add(mesh);
  return { mesh, u: mat.uniforms };
})();
function rainTick(dt, t) {
  const u = RAIN.u;
  const on = RACE.rain > 0;
  u.uShow.value += ((on ? 0.95 : 0) - u.uShow.value) * Math.min(1, dt * 4);
  RAIN.mesh.visible = u.uShow.value > 0.01;
  if (!RAIN.mesh.visible) return;
  u.uT.value = t % 900;
  u.uEye.value.copy(cam.position);
  if (on)
    for (let k = 0; k < 3; k++) {
      const i = idw(st.idx + 4 + Math.floor(dice() * 70));
      const lat = spread(2 * W);
      emit(RING, at(i, lat, rampH(i, lat) + 0.05), '#bfe2ff', STILL, 0.34, 0.07);
    }
}

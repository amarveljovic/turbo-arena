// ---------- particles: every puff, star, spark, ring and splinter of the game is one quad of ONE mesh (a single draw
// call) ----------
// A kind says how a particle looks and ages; the recipes (fx/recipes.js) put kinds together. Movement is worked out
// here, the look in the shader.
//   look  what the shader paints                     add   1 = adds light, 0 = covers what is behind it
//   drag  how quickly it slows down (1/s)            grow  size at the end compared with the start
// g     pulled down by itself (m/s², - = rises)    spin  turns (rad/s, either way)     fade  last share of its life in
// which it disappears
const PUFF = { look: 0, add: 0, drag: 2.8, grow: 1.9, g: -1.2, spin: 0.7, fade: 1 };
const STAR = { look: 1, add: 1, drag: 1.8, grow: 0.3, g: 5, spin: 3, fade: 0.5 };
const SPARK = { look: 2, add: 1, drag: 1.2, grow: 0.5, g: 9, spin: 0, fade: 0.7 };
const RING = { look: 3, add: 1, drag: 0, grow: 7, g: 0, spin: 0, fade: 1 };
const GLOW = { look: 4, add: 1, drag: 0, grow: 1.3, g: 0, spin: 0, fade: 1 };
const SHARD = { look: 5, add: 0, drag: 0.6, grow: 0.7, g: 13, spin: 9, fade: 0.3 };
const PART_MAX = 520;
// particles at the same time; how much brighter than white the shining ones are (feeds the bloom)
const PART_GAIN = 1.7;
const PART = (() => {
  const geo = new T.InstancedBufferGeometry();
  const at = {};
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, n] of [
    ['iPlace', 4],
    ['iWay', 4],
    ['iTint', 4],
    ['iTurn', 2]
  ]) {
    at[name] = new T.InstancedBufferAttribute(new Float32Array(PART_MAX * n), n);
    at[name].setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, at[name]);
  }
  const mat = new T.ShaderMaterial({
    uniforms: { uRide: { value: new T.Vector3() } },
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
uniform vec3 uRide;                                        // speed of the player: streaks are drawn as he sees them
attribute vec4 iPlace,iWay,iTint;attribute vec2 iTurn;   // place + size, way + look, colour + strength, turn + light share
varying vec2 vQ,vLook,vSun;varying vec4 vTint;
void main(){
  vec2 q=position.xy;float size=iPlace.w,look=iWay.w,s=sin(iTurn.x),k=cos(iTurn.x);mat2 turn=mat2(k,s,-s,k);
  vec4 c=viewMatrix*vec4(iPlace.xyz,1.);
  if(look>2.5&&look<3.5)c=viewMatrix*vec4(iPlace.xyz+vec3(q.x,0.,-q.y)*size,1.);          // a ring lies flat on the road
  else if(look>1.5&&look<2.5){vec2 d=(viewMatrix*vec4(iWay.xyz-uRide,0.)).xy*.05;float l=length(d);  // a spark is drawn out along its way
    vec2 a=l>1e-3?d/l:vec2(0.,1.);l=min(l,size*14.);c.xy+=a*q.y*(size+l)+vec2(a.y,-a.x)*q.x*size;}
  else c.xy+=turn*q*size;
  vQ=q;vSun=vec2(.35,.75)*turn;vTint=iTint;vLook=vec2(look,iTurn.y);gl_Position=projectionMatrix*c;
  if(look<1.5||look>3.5){vec4 near=projectionMatrix*vec4(c.xy,min(-.6,c.z+size*(look<.5?1.4:4.)),1.);gl_Position.z=near.z/near.w*gl_Position.w;}}   // depth of a point closer to the eye: the road never cuts through a round one`,
    fragmentShader: `
varying vec2 vQ,vLook,vSun;varying vec4 vTint;
void main(){
  vec2 q=vQ,b=max(abs(q),vec2(1e-3));float d=length(q),k=vTint.a,a;vec3 c=vTint.rgb;
  if(vLook.x<.5){                                                    // puff: a little cloud of four balls, lit from above, that melts away
    float best=-1.,melt=mix(.3,1.,sqrt(k));vec3 n=vec3(0.,0.,1.);
    for(int i=0;i<4;i++){float w=float(i)*2.094,r=(i==3?.62:.5-.05*float(i))*melt;vec2 o=q-(i==3?vec2(0.):vec2(cos(w),sin(w))*.42);float z=r*r-dot(o,o);if(z>best){best=z;n=vec3(o,sqrt(max(z,0.)))/r;}}
    a=smoothstep(0.,.05,best)*min(1.,k*4.);float l=dot(n,vec3(vSun,.55));c=c*mix(vec3(.42,.36,.68),vec3(1.05),smoothstep(-.25,.75,l))+.16*smoothstep(.75,1.,l);}
  else if(vLook.x<1.5){float s=pow(b.x,.6)+pow(b.y,.6);a=smoothstep(1.,.4,s)*k;c=mix(c,vec3(max(c.r,max(c.g,c.b))),smoothstep(.75,.2,s));}   // star with four points
  else if(vLook.x<2.5){a=(1.-smoothstep(.1,1.,b.x))*smoothstep(-1.,.8,q.y)*smoothstep(1.,.85,q.y)*k;c=mix(c,vec3(1.6),smoothstep(.5,0.,b.x)*smoothstep(0.,1.,q.y)*.7);}
  else if(vLook.x<3.5){float w=mix(.03,.17,k);a=(smoothstep(1.,1.-w*.4,d)*smoothstep(1.-w*2.,1.-w*.4,d)+.14*d*d*step(d,1.))*k;}
  else if(vLook.x<4.5){a=max(0.,1.-d);a*=a*k;}
  else{float s=b.x*1.8+b.y;a=smoothstep(1.,.9,s)*k;c*=q.x>0.?1.3:.72;}                      // splinter with two facets
  if(a<.004)discard;
  gl_FragColor=vec4(c*a,a*(1.-vLook.y));}`
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  S.add(mesh);
  const pool = Array.from({ length: PART_MAX }, () => ({
    kind: PUFF,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    max: 1,
    size: 1,
    g: 0,
    turn: 0,
    spin: 0,
    c: null
  }));
  return { mesh, geo, at, pool, next: 0, n: 0, ride: mat.uniforms.uRide.value };
})();

// effects throw their own dice: how many sparks are drawn must never change what the riders do
let fxSeed = 77;
const dice = () => (fxSeed = (fxSeed * 16807) % 2147483647) / 2147483647;
const spread = w => (dice() - 0.5) * w;
const TINTS = new Map();
const tintOf = c => {
  let t = TINTS.get(c);
  if (!t) TINTS.set(c, (t = new T.Color(c)));
  return t;
};

let FX = 1;
let fxAcc = 0; // share of the particles that is drawn (graphics step)
function emit(kind, p, c, v, life, size, g = kind.g) {
  if (FX < 1) {
    fxAcc += FX;
    if (fxAcc < 1) return;
    fxAcc -= 1;
  }
  const q = PART.pool[PART.next++ % PART_MAX];
  q.kind = kind;
  q.x = p.x;
  q.y = p.y;
  q.z = p.z;
  q.vx = v.x;
  q.vy = v.y;
  q.vz = v.z;
  q.life = q.max = life;
  q.size = size;
  q.g = g;
  q.c = tintOf(c);
  q.turn = kind.spin ? dice() * 6.283 : 0;
  q.spin = kind.spin * spread(2);
}
function partWrite(kind, x, y, z, vx, vy, vz, size, c, k, turn) {
  const i = PART.n;
  const A = PART.at;
  const gain = kind.add ? PART_GAIN : 1;
  if (i >= PART_MAX) return;
  PART.n++;
  A.iPlace.setXYZW(i, x, y, z, size);
  A.iWay.setXYZW(i, vx, vy, vz, kind.look);
  A.iTint.setXYZW(i, c.r * gain, c.g * gain, c.b * gain, k);
  A.iTurn.setXY(i, turn, kind.add);
}
// for this one picture only: lights that belong to something that moves (nozzle glow, charge glow at the wheels)
const glint = (kind, x, y, z, c, size, k = 1, turn = 0) => partWrite(kind, x, y, z, 0, 0, 0, size, tintOf(c), k, turn);
// once per picture, before anything calls glint()
function partTick(dt) {
  PART.n = 0;
  PART.ride.set(Math.sin(st.vh) * st.spd, 0, Math.cos(st.vh) * st.spd);
  for (const q of PART.pool) {
    if (q.life <= 0 || (q.life -= dt) <= 0) continue;
    const K = q.kind;
    const slow = Math.exp(-K.drag * dt);
    const k = q.life / q.max;
    const age = 1 - k;
    q.vx *= slow;
    q.vz *= slow;
    q.vy = q.vy * slow - q.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    q.turn += q.spin * dt;
    partWrite(
      K,
      q.x,
      q.y,
      q.z,
      q.vx,
      q.vy,
      q.vz,
      q.size * (1 + (K.grow - 1) * age * (2 - age)),
      q.c,
      Math.min(1, k / K.fade),
      q.turn
    );
  }
}
// once per picture, after the last glint()
function partFlush() {
  PART.geo.instanceCount = PART.n;
  PART.mesh.visible = PART.n > 0;
  for (const k in PART.at) {
    const a = PART.at[k];
    a.updateRange.count = PART.n * a.itemSize;
    a.needsUpdate = true;
  }
}
const partClear = () =>
  PART.pool.forEach(q => {
    q.life = 0;
  });

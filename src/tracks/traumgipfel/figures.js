// ---------- Traumgipfel: everything that moves by itself: obstacles, forest folk, giant fans, mills, balloons, boats,
// the sky whale ----------
const MOVING = { sails: [], float: [], giants: [], lanterns: null, whale: null, uT: { value: 0 } };
// called when the models are there (live.js)
function figuresBuild() {
  const add2 = (g, x, y, z, yaw = 0, s = 1) => {
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    S.add(g);
    return g;
  };
  // obstacles (track/hazards.js moves h.m and h.ring)
  const ringG = new T.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2);
  const ringM = new T.MeshBasicMaterial({
    color: '#ffe08a',
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide
  });
  for (const h of SEC.hazards) {
    if (h.kind === 'pendulum') {
      const c = at(h.i, h.c, h.piv);
      const g = add2(new T.Group(), c.x, c.y, c.z, yawAt(h.i));
      h.m = PROPS.mesh('pendel');
      h.m.children[0].castShadow = true;
      g.add(h.m);
    } else if (h.kind === 'roller') {
      h.m = new T.Group();
      const b = PROPS.mesh('schneekugel');
      b.children[0].castShadow = true;
      b.scale.setScalar(h.r);
      h.m.add(b);
      S.add(h.m);
    } else if (h.kind === 'falling') {
      h.m = new T.Group();
      const b = PROPS.mesh('sternschnuppe');
      b.scale.setScalar(1.7);
      h.m.add(b);
      S.add(h.m);
      h.ring = new T.Mesh(ringG, ringM.clone());
      h.ring.renderOrder = 2;
      S.add(h.ring);
    } else if (h.kind === 'spring') {
      const p = at(h.i, h.o, rampFloor(h.i, h.o));
      h.m = add2(new T.Group(), p.x, p.y, p.z, yawAt(h.i));
      const b = PROPS.mesh('pilzfeder');
      b.scale.setScalar(h.r / 2.1);
      h.m.add(b);
    }
  }
  // forest folk with lanterns
  SEC.critters.forEach((c, k) => {
    for (let q = 0; q < 2; q++) {
      const m = new T.Group();
      const b = PROPS.mesh('wicht');
      b.children[0].castShadow = true;
      b.scale.setScalar(1.05 + q * 0.12);
      m.add(b);
      S.add(m);
      const lat = q ? c.lo + 1 : c.hi - 1;
      const p = at(c.i + q * 16, lat);
      critters.push({
        m,
        i: c.i + q * 16,
        lat,
        lo: c.lo,
        hi: c.hi,
        dir: q ? 1 : -1,
        spd: 1 + 0.2 * q,
        ph: k * 2 + q,
        hit: new Set(),
        x: p.x,
        y: p.y,
        z: p.z,
        hop: 0,
        r2: 3.2
      });
    }
  });
  // giant fans
  for (const f of GIANTS) {
    const g = add2(new T.Group(), f.x, f.y, f.z, f.yaw, f.size);
    const b = PROPS.mesh('riese_' + f.kind);
    g.add(b);
    const arms = [1, -1].map(s => {
      const a = PROPS.mesh('arm_' + f.kind);
      a.position.set(s * 3.3, 6.9, 0.5);
      a.scale.x = s;
      g.add(a);
      return a;
    });
    MOVING.giants.push({ f, g, arms });
  }
  for (const [x, y, z, a] of PROPS.mills || []) {
    const s = PROPS.mesh('fluegel');
    MOVING.sails.push(s);
    add2(s, x + Math.sin(a) * 3.35 * 1.5, y, z + Math.cos(a) * 3.35 * 1.5, a, 1.5);
  }
  // balloons over the valley, boats with lanterns on the lake
  [
    ['ballon', 60, 74, 250, 1.5],
    ['ballon2', -20, 58, 330, 1.3],
    ['ballon', -160, 66, 150, 1.4],
    ['ballon2', -330, 74, 330, 1.7],
    ['ballon2', 90, 40, -60, 1.2],
    ['ballon', -120, 92, 520, 1.6],
    ['ballon2', -420, 60, 120, 1.6]
  ].forEach(([m, x, y, z, s], k) => {
    const g = add2(PROPS.mesh(m), x, y, z, k, s);
    MOVING.float.push({ g, y, a: 2.4, w: 0.22 + k * 0.03, p: k * 2, r: 0.03 });
  });
  [
    [92, -10, 0.4],
    [118, 60, 2.1],
    [168, 10, 1.1],
    [80, 104, 2.8],
    [150, -70, 0.2],
    [206, 70, 3.6]
  ].forEach(([x, z, a], k) => {
    const g = add2(PROPS.mesh('boot'), x, LAKE.y + 0.1, z, a, 1.25);
    MOVING.float.push({ g, y: LAKE.y + 0.1, a: 0.12, w: 0.9, p: k * 1.3, r: 0.05 });
    addLamp(x, LAKE.y + 4, z, WARM, 16, 1);
  });
  // sky lanterns that keep rising over the lake, the village and the castle
  {
    const n = 90;
    const e = PROPS.geo.himmelslaterne;
    const g = e.g.clone();
    const im = new T.InstancedMesh(g, PROPS.mat, n);
    im.frustumCulled = false;
    im.userData.keep = true;
    MOVING.lanterns = {
      im,
      e,
      L: Array.from({ length: n }, (_, k) => {
        const c = [
          [120, 20, 110],
          [-160, -170, 90],
          [-40, 590, 120],
          [-150, 300, 190],
          [-262, 46, 90]
        ][k % 5];
        return {
          x: c[0] + deco.in(-1, 1) * c[2],
          z: c[1] + deco.in(-1, 1) * c[2],
          y0: deco() * 110,
          v: 1.1 + deco() * 1.1,
          s: 0.9 + deco() * 1.1,
          p: deco() * 6
        };
      })
    };
    S.add(im);
  }
  // the whale swims a wide loop around the sky bridge
  {
    const g = new T.Group();
    const b = PROPS.mesh('wal');
    const f = PROPS.mesh('walflosse');
    f.position.set(0, 1.6, -15.2);
    g.add(b, f);
    g.scale.setScalar(1.9);
    S.add(g);
    MOVING.whale = { g, f, b };
  }
  fireflies();
  snowfall();
}
// glow worms over the forest floor and around the dream tree, all in one draw call; they wander in the shader
function fireflies() {
  const pos = [];
  const a = [];
  const spots = [];
  for (let i = 470; i < 1015; i += 4) for (const s of [1, -1]) spots.push([i, s]);
  for (let i = 3700; i < 4460; i += 9) spots.push([i, 1], [i, -1]);
  for (const [i, s] of spots) {
    const p = at(i, s * deco.in(W - 2, WL[i] + 16), deco.in(0.8, 6.5));
    pos.push(p.x, p.y, p.z);
    a.push(deco() * 6.28, 0.5 + deco(), deco() < 0.3 ? 1 : 0);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(a, 3));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: T.AdditiveBlending,
      uniforms: { uT: MOVING.uT, uH: { value: innerHeight * PR } },
      vertexShader:
        'attribute vec3 aK;uniform float uT,uH;varying vec4 vC;void main(){vec3 q=position+vec3(sin(uT*.6*aK.y+aK.x),sin(uT*.8*aK.y+aK.x*2.)*.6,cos(uT*.5*aK.y+aK.x*3.))*1.6;vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp(.34*projectionMatrix[1][1]*uH*.5/max(d,.1),1.5,26.);vC=vec4(mix(vec3(1.,.86,.35),vec3(.45,1.,.95),aK.z),(.35+.65*pow(.5+.5*sin(uT*1.7*aK.y+aK.x*5.),2.))*(1.-smoothstep(60.,130.,d)));}',
      fragmentShader:
        'varying vec4 vC;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vC.rgb*(pow(max(0.,1.-r),3.)*2.2+exp(-r*r*26.)*1.6)*vC.a,1.);}'
    })
  );
  m.frustumCulled = false;
  m.userData.keep = true;
  S.add(m);
  MOVING.fly = m;
}
// snow around the camera, only high up and on the ice (MOVING.snow fades it)
function snowfall() {
  const n = 520;
  const B = 46;
  const pos = new Float32Array(n * 3);
  const a = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    pos.set([deco() * B, deco() * B, deco() * B], k * 3);
    a[k] = deco();
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('aK', new T.BufferAttribute(a, 1));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uT: MOVING.uT, uC: { value: new T.Vector3() }, uA: { value: 0 }, uH: { value: innerHeight * PR } },
      vertexShader: `attribute float aK;uniform float uT,uH,uA;uniform vec3 uC;varying float vA;void main(){vec3 o=uC-${(B / 2).toFixed(1)},q=position+vec3(sin(uT*.7+aK*30.)*1.4,-uT*(2.2+aK*1.8),cos(uT*.6+aK*20.)*1.4);q=o+mod(q-o,${B.toFixed(1)});vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp((.09+.08*aK)*projectionMatrix[1][1]*uH*.5/max(d,.1),1.,9.);vA=uA*smoothstep(1.5,5.,d)*(1.-smoothstep(16.,23.,d));}`,
      fragmentShader:
        'varying float vA;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(.92,.95,1.,smoothstep(1.,.2,r)*vA*.85);}'
    })
  );
  m.frustumCulled = false;
  m.userData.keep = true;
  S.add(m);
  MOVING.snow = m;
}
const showM = new T.Matrix4();
const showQ = new T.Matrix4();
function figuresFrame(dt, t, f) {
  MOVING.uT.value = t % 5000;
  for (const s of MOVING.sails) s.rotation.z += dt * 0.55;
  for (const o of MOVING.float) {
    o.g.position.y = o.y + Math.sin(t * o.w + o.p) * o.a;
    o.g.rotation.z = Math.sin(t * o.w * 1.3 + o.p) * o.r;
    o.g.rotation.x = Math.cos(t * o.w * 1.1 + o.p) * o.r;
  }
  // giants: calm sway, big waves while riders pass
  for (const { f: F, g, arms } of MOVING.giants) {
    let near = 0;
    for (const r of racers) {
      const d2 = (r.x - F.x) ** 2 + (r.z - F.z) ** 2;
      if (d2 < 8100) near += r.me ? 0.8 : 0.3;
    }
    F.ex += (Math.min(1, near) - F.ex) * Math.min(1, dt * 2.2);
    const e = F.ex;
    const w = t * (2 + 2.6 * 0) + F.ph;
    const hop = Math.max(0, Math.sin(t * 5.2 + F.ph)) * e;
    g.position.y = F.y + hop * 0.9 * F.size;
    g.rotation.z = Math.sin(w * 0.9) * (0.02 + 0.05 * e);
    g.scale.set(
      F.size * (1 + 0.025 * e * Math.cos(t * 10.4 + F.ph)),
      F.size * (1 - 0.03 * e * Math.cos(t * 10.4 + F.ph)),
      F.size
    );
    arms[0].rotation.z = -0.15 + Math.sin(w) * 0.1 + e * (0.1 + Math.sin(t * 6.4 + F.ph) * 0.38);
    arms[1].rotation.z = 0.15 + Math.sin(w + 1) * 0.1 - e * (0.1 + Math.sin(t * 6.4 + F.ph + 0.9) * 0.38);
    arms[0].rotation.x = arms[1].rotation.x = -0.12 * e;
  }
  if (MOVING.lanterns) {
    const { im, e, L } = MOVING.lanterns;
    for (let k = 0; k < L.length; k++) {
      const l = L[k];
      const h = (l.y0 + t * l.v) % 130;
      const fade = Math.min(1, h / 8, (130 - h) / 14) * l.s;
      showM
        .makeScale(fade, fade, fade)
        .setPosition(l.x + Math.sin(t * 0.2 + l.p) * 4, h + 4, l.z + Math.cos(t * 0.17 + l.p) * 4);
      im.setMatrixAt(k, showQ.multiplyMatrices(showM, e.m));
    }
    im.instanceMatrix.needsUpdate = true;
  }
  if (MOVING.whale) {
    const a = t * 0.045 + 2.2;
    const w = MOVING.whale;
    const R = 118;
    const x = -150 + Math.sin(a) * R * 1.25;
    const z = 262 + Math.cos(a) * R;
    w.g.position.set(x, 62 + Math.sin(t * 0.35) * 5, z);
    w.g.rotation.set(
      -Math.cos(t * 0.35) * 0.06,
      Math.atan2(Math.cos(a) * 1.25, -Math.sin(a)),
      Math.sin(t * 0.35) * 0.05
    );
    w.f.rotation.x = Math.sin(t * 0.9) * 0.35;
  }
  if (MOVING.snow) {
    const c = cam.position;
    const u = MOVING.snow.material.uniforms;
    const i = st.idx;
    const on = TUN[idw(i)] ? 0 : snowAt(c.x, c.z, LAND.h(c.x, c.z) + 2);
    u.uC.value.copy(c);
    u.uA.value += (on - u.uA.value) * Math.min(1, dt * 1.5);
    MOVING.snow.visible = u.uA.value > 0.02;
  }
  if (MOVING.fly) {
    const i = idw(st.idx);
    MOVING.fly.visible = (i > 380 && i < 1100) || (i > 3560 && i < 4560);
  }
}

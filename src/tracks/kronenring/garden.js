// ---------- v18 garten: castle garden in the infield of the first right-hand bend (reference 02)
// Behind the low stone border of the inner side: blossoms, ferns and grasses in front, loose bushes with lawn between
// them, one big deciduous tree with a forked trunk, smaller deciduous trees and darker firs behind. The plants are the
// CC0 "Ultimate Stylized Nature" models by Quaternius (tools/garden.py -> garden.glb, garden_atlas.webp,
// garden_bark.jpg). A few kinds, varied in size, turn and tint.
// Four pieces along the bend; each piece is ONE mesh (bark, leaf cards and ground plants share material and atlas) plus
// a lighter far mesh with the trees only. The wind is a sway in the vertex shader: outer twigs, fern tips and grasses,
// every plant with its own start.
const GARD = {
  i0: 268,
  i1: 702,
  poly: [],
  list: [],
  pieces: [],
  near: 125,
  fade: { value: new T.Vector2(88, 116) },
  bark: { value: null },
  sun: { value: v3(0, 1, 0) },
  src: null,
  tick() {
    const p = cam.position;
    for (const c of this.pieces) {
      const d = Math.hypot(p.x - c.x, p.z - c.z) - c.r;
      const n = d < this.near;
      if (c.near.visible !== n) {
        c.near.visible = n;
        c.far.visible = !n;
        if (c.bed) c.bed.visible = n;
        if (c.sh) c.sh.visible = n;
      }
    }
  }
};
for (let i = GARD.i0; i <= GARD.i1; i += 6) {
  const p = at(i, -(WALL + 1.2));
  GARD.poly.push(p.x, p.z);
}
const inGarden = (x, z) => {
  const q = GARD.poly;
  const n = q.length / 2;
  let c = false;
  for (let a = 0, b = n - 1; a < n; b = a++) {
    const xa = q[a * 2];
    const za = q[a * 2 + 1];
    const xb = q[b * 2];
    const zb = q[b * 2 + 1];
    if (za > z !== zb > z && x < ((xb - xa) * (z - za)) / (zb - za) + xa) c = !c;
  }
  return c;
};
// the bed behind the border is raised (the stone border holds it), so blossoms and ferns stand at the height of its top
const gBed = (i, d) => 0.68 * sm(Math.min(i - GARD.i0, GARD.i1 - i) / 16) * (1 - sm((d - 1.9) / 2.6));
{
  const gr = (() => {
    let s = 20260;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  })();
  // place: index along the bend, depth behind the border, size; colours are multiplied onto the atlas (see gardenBuild)
  const put = (k, i, d, s, o = {}) => {
    const j = idw(Math.round(i));
    const p = at(j, -(WALL + 1.5 + d));
    const t = TG[j];
    const al = o.al || 0;
    GARD.list.push({
      k,
      i: j,
      x: p.x + t.x * al,
      z: p.z + t.z * al,
      y: gBed(j, d),
      s,
      sy: o.sy || 1,
      yaw: o.yaw === undefined ? gr() * 6.283 : o.yaw,
      c: o.c || null,
      f: o.f || null,
      ph: gr() * 6.283,
      v: 0.92 + gr() * 0.16
    });
  };
  // trees: [index, depth, kind, size, leaf colour]
  const C0 = '#5a9a2c';
  const C1 = '#64a332';
  const C2 = '#4c8c30';
  const C3 = '#7aa636';
  const C4 = '#6fae36';
  for (const [i, d, k, s, c] of [
    [286, 10, 'oaks', 2.7, C1],
    [300, 20, 'fir', 1.9],
    [318, 11, 'maple', 2.5, C3],
    [334, 24, 'firb', 2.4],
    [352, 10, 'oakb', 1.6, C2],
    [368, 19, 'oaks', 2.9, C4],
    [384, 29, 'fir', 2.1],
    [402, 10, 'maple', 2.6, C3],
    [420, 21, 'firb', 2.5],
    [438, 9, 'oaks', 2.6, C1],
    [456, 27, 'fir', 2.2],
    [486, 10.5, 'hero', 3.3, C0],
    [520, 26, 'firb', 2.4],
    [534, 9, 'oaks', 2.5, C4],
    [552, 19, 'fir', 2.0],
    [570, 10, 'maple', 2.6, C3],
    [588, 24, 'oakb', 1.7, C2],
    [604, 9, 'oaks', 2.8, C1],
    [622, 20, 'firb', 2.3],
    [640, 28, 'fir', 2.1],
    [664, 9, 'maple', 2.4, C3],
    [678, 17, 'oaks', 2.6, C4],
    [692, 9, 'oaks', 2.2, C1]
  ]) {
    put(k, i, d, s, { c, yaw: k === 'hero' ? yawAt(486) + 2.2 : undefined });
  }
  // border strip on the bed: groups of yellow and burgundy blossoms, between them ferns and grasses
  const YEL = '#f7c531';
  const BUR = '#a01c3c';
  let g = 0;
  for (let i = 280; i < 694; i += 16, g++) {
    const m = g % 4;
    if (m === 0 || m === 2) {
      const f = m === 0 ? YEL : BUR;
      put('plantf', i, 0.7 + gr() * 0.6, 1 + gr() * 0.25, { f });
      for (let q = 0; q < 3; q++)
        put('flowb', i + (q - 1) * 3.2 + gr() * 1.4, 0.3 + gr() * 1.5, 2.3 + gr() * 0.8, { f });
      put('flow', i + 5.5, 0.9 + gr() * 0.8, 1.5 + gr() * 0.4, { f: m === 0 ? BUR : YEL });
      put('grass', i - 5.5, 0.5 + gr() * 1.2, 2.5 + gr() * 0.8);
    } else {
      put('fern', i, 0.9 + gr() * 0.8, 1.9 + gr() * 0.7);
      put('leafy', i - 4.5, 0.5 + gr() * 0.8, 1.5 + gr() * 0.5);
      put('grass', i + 4, 0.4 + gr() * 0.8, 2.6 + gr() * 0.8);
      put('grass', i - 2, 1.9 + gr(), 2.3 + gr() * 0.7);
      if (m === 1) put('fern', i + 7, 1.7 + gr(), 1.4 + gr() * 0.4);
    }
  }
  // loose round bushes further back with lawn between them; a fern or grass at the foot of some
  for (let i = 284, b = 0; i < 698; i += 19 + ((gr() * 8) | 0), b++) {
    const d = 4.8 + gr() * 4.4;
    const k = ['bush', 'bushf', 'bush', 'bushl', 'bushf'][b % 5];
    if (Math.abs(i - 650) < 10 && d > 7) continue; // the floodlight mast stands there
    put(k, i, d, k === 'bushl' ? 1.5 + gr() * 0.4 : 2.3 + gr() * 1.1, {
      sy: k === 'bushl' ? 0.9 : 1 + gr() * 0.25,
      f: b % 2 ? YEL : BUR,
      yaw: k === 'bushl' ? yawAt(i) + gr() * 0.5 : undefined
    });
    if (gr() < 0.5) put('bush', i + 5 + gr() * 3, d + 1.6 + gr() * 2, 1.6 + gr() * 0.7);
    if (gr() < 0.5) put('fern', i - 4, d - 1.2, 1.7 + gr() * 0.5);
    if (gr() < 0.4) put('grass', i + 3, d - 1.6, 2.6);
  }
  // a few plants under the big trees
  for (const t of GARD.list.filter(e => /oak|hero|maple/.test(e.k))) {
    const j = t.i;
    put('fern', j + 5, gr() * 3 + 5.2, 1.8 + gr() * 0.5);
    if (gr() < 0.6) put('grass', j - 5, 5 + gr() * 3, 2.6);
  }
}
// the raised bed itself: lawn up to the top of the border, falling to the garden lawn behind the blossoms
{
  const y = d => k => gBed(k, d) - 0.02;
  ribbon(
    [
      [-(WALL + 6.1), y(4.6)],
      [-(WALL + 4.8), y(3.3)],
      [-(WALL + 3.6), y(2.1)],
      [-(WALL + 1.02), y(0)]
    ],
    9,
    grassM,
    3,
    GARD.i0,
    GARD.i1
  );
}
const GARDM = new T.MeshStandardMaterial({
  color: '#ffffff',
  vertexColors: true,
  alphaTest: 0.5,
  side: T.DoubleSide,
  roughness: 0.86,
  metalness: 0,
  envMapIntensity: 0.3
});
GARDM.onBeforeCompile = sh => {
  sh.uniforms.uT = WAVE;
  sh.uniforms.uFade = GARD.fade;
  sh.uniforms.uBark = GARD.bark;
  sh.uniforms.uSun = GARD.sun;
  // aW: sway in metres, start of the sway, kind (0 leaf card, 1 bark, 2 ground plant). Ground plants sink into the lawn
  // towards uFade.y metres.
  sh.vertexShader = sh.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nattribute vec4 aW;attribute vec2 aUB;uniform float uT;uniform vec2 uFade;varying vec2 vUB;varying vec2 vGK;'
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
{float ph=uT*1.7+aW.y;transformed+=vec3(sin(ph)+.35*sin(ph*2.3+1.),.3*sin(ph*1.31+2.),cos(ph*.83+.7))*aW.x;
 float dd=distance(transformed.xz,cameraPosition.xz),k=1.-smoothstep(uFade.x,uFade.y,dd);if(aW.z>1.5)transformed.y=aW.w+(transformed.y-aW.w)*k-(1.-k)*.6;
 vGK=vec2(step(.5,aW.z)*step(aW.z,1.5),smoothstep(40.,170.,dd));vUB=aUB;}`
    );
  // far away the cut-out keeps more of each leaf (small mip levels thin the leaves out otherwise); bark gets its relief
  // from the tiling bark picture; both sides of a leaf are lit alike; leaves let the low sun through when one looks
  // towards it
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nuniform sampler2D uBark;uniform vec3 uSun;varying vec2 vUB;varying vec2 vGK;'
    )
    .replace(
      '#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.a*=1.+vGK.y*1.4;if(vGK.x>.5)diffuseColor.rgb*=texture2D(uBark,vUB).rgb*1.7;'
    )
    .replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif'
    )
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{vec3 Lv=normalize((viewMatrix*vec4(uSun,0.)).xyz);float bl=pow(max(dot(-normalize(vViewPosition),Lv),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*(1.-vGK.x)*(.03+bl*vec3(.5,.42,.16));}'
    );
};
GARDM.customProgramCacheKey = () => 'gard18';
function gardenTex(t, bark) {
  t.flipY = false;
  if (bark) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.NoColorSpace;
    GARD.bark.value = t;
  } else {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    GARDM.map = t;
    GARDM.needsUpdate = true;
  }
  t.needsUpdate = true;
}
function gardenBuild(scene) {
  scene.updateMatrixWorld(true);
  GARD.sun.value = SUND;
  const SRC = {};
  const v = new T.Vector3();
  const nm = new T.Matrix3();
  scene.traverse(o => {
    if (!o.isMesh) return;
    const m = /^g_([a-z]+)_(bark0|bark1|leaf)/.exec(o.name);
    if (!m) return;
    const g = o.geometry;
    const P = g.attributes.position;
    const Nn = g.attributes.normal;
    const U = g.attributes.uv;
    const n = P.count;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    nm.getNormalMatrix(o.matrixWorld);
    let H = 0;
    let Rr = 0;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      pos[i * 3] = v.x;
      pos[i * 3 + 1] = v.y;
      pos[i * 3 + 2] = v.z;
      H = Math.max(H, v.y);
      Rr = Math.max(Rr, Math.hypot(v.x, v.z));
      v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
      nor[i * 3] = v.x;
      nor[i * 3 + 1] = v.y;
      nor[i * 3 + 2] = v.z;
      uv[i * 2] = U.getX(i);
      uv[i * 2 + 1] = U.getY(i);
    }
    const src = { pos, nor, uv, idx: g.index.array, n, H, R: Rr };
    (SRC[m[1]] = SRC[m[1]] || {})[m[2]] = src;
    if (m[2] === 'leaf') {
      // leaf groups: every connected patch of leaves gets its own number, lowest and highest point (for its own shade)
      const par = new Int32Array(n);
      const f = a => {
        while (par[a] !== a) {
          par[a] = par[par[a]];
          a = par[a];
        }
        return a;
      };
      const ix = src.idx;
      for (let i = 0; i < n; i++) par[i] = i;
      for (let i = 0; i < ix.length; i += 3) {
        const a = f(ix[i]);
        const b = f(ix[i + 1]);
        if (a !== b) par[b] = a;
        const c = f(ix[i + 2]);
        const d = f(ix[i]);
        if (c !== d) par[c] = d;
      }
      const lo = new Float32Array(n).fill(1e9);
      const hi = new Float32Array(n).fill(-1e9);
      const gp = new Int32Array(n);
      let ng = 0;
      for (let i = 0; i < n; i++) {
        const r = (gp[i] = f(i));
        const y = pos[i * 3 + 1];
        if (r === i) ng++;
        if (y < lo[r]) lo[r] = y;
        if (y > hi[r]) hi[r] = y;
      }
      src.gp = gp;
      src.lo = lo;
      src.hi = hi;
      src.ng = ng;
    }
  });
  GARD.src = SRC;
  const lin = c => {
    const q = new T.Color(c);
    return [q.r, q.g, q.b];
  };
  const mul = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
  const hash = k => {
    const x = Math.sin(k * 127.1 + 3.7) * 43758.5453;
    return x - Math.floor(x);
  };
  // colours of the painted parts of the atlas (linear), so a blossom can be tinted to yellow or burgundy: wanted colour
  // / painted colour
  const PAINT = {
    pink: lin('#bd8da0'),
    teal: lin('#2b9aa4'),
    violet: lin('#a074b8'),
    olive: lin('#b8b46c'),
    leaf: lin('#5b8a50'),
    pine: lin('#b9b94c')
  };
  const to = (want, have) => [0, 1, 2].map(k => Math.min(60, want[k] / Math.max(0.01, have[k])));
  const FERN = to(lin('#4f9a34'), PAINT.leaf);
  const STEM = to(lin('#4a8a30'), PAINT.leaf);
  const FIR = to(lin('#2c6c4c'), PAINT.pine);
  const BUSH = lin('#3c7c30');
  const BARK = {
    hero: lin('#8f6848'),
    oakb: lin('#86644a'),
    oaks: lin('#8a6646'),
    maple: lin('#7c6252'),
    fir: lin('#5e4636'),
    firb: lin('#5a4334')
  };
  const KIND = {
    hero: 1,
    oakb: 1,
    oaks: 1,
    maple: 1,
    fir: 2,
    firb: 2,
    bush: 3,
    bushl: 3,
    bushf: 3,
    fern: 4,
    leafy: 4,
    plantf: 5,
    flow: 5,
    flowb: 5,
    grass: 6
  };
  const TWICE = { hero: 1, oaks: 1, maple: 1 };
  const SWAY = { 1: 0.075, 2: 0.05, 3: 0.03, 4: 0.06, 5: 0.045, 6: 0.085 };
  // one mesh: all its plants written into one set of arrays. what: 0 trees and bushes, 1 plants of the bed, 2 trees
  // only, simpler trunks (far)
  const make = (list, what) => {
    let nv = 0;
    let ni = 0;
    const parts = [];
    for (const e of list) {
      const s = SRC[e.k];
      if (!s) continue;
      const kd = KIND[e.k];
      const tree = kd < 3;
      if (what === 2 ? !tree : what === 1 ? kd < 4 : kd > 3) continue;
      for (const [pk, src] of [
        ['bark', what === 2 ? s.bark1 : s.bark0],
        ['leaf', s.leaf],
        ['leaf2', tree && TWICE[e.k] ? s.leaf : null]
      ])
        if (src) {
          parts.push([e, pk, src]);
          nv += src.n;
          ni += src.idx.length;
        }
    }
    if (!nv) return null;
    const pos = new Float32Array(nv * 3);
    const nor = new Float32Array(nv * 3);
    const uv = new Float32Array(nv * 2);
    const col = new Float32Array(nv * 3);
    const aw = new Float32Array(nv * 4);
    const ub = new Float32Array(nv * 2);
    const idx = new Uint32Array(ni);
    let o = 0;
    let io = 0;
    for (const [e, pk, src] of parts) {
      const kd = KIND[e.k];
      const two = pk === 'leaf2';
      const yaw = e.yaw + (two ? 2.1 : 0);
      const cs = Math.cos(yaw);
      const sn = Math.sin(yaw);
      const s = e.s * (two ? 0.9 : 1);
      const sy = e.s * e.sy * (two ? 0.93 : 1);
      const H = src.H;
      const leafC = e.c ? lin(e.c) : lin('#5a9a2c');
      const flo = e.f ? lin(e.f) : null;
      const dim = two ? 0.74 : 1;
      for (let i = 0; i < src.n; i++) {
        const x = src.pos[i * 3];
        const y = src.pos[i * 3 + 1];
        const z = src.pos[i * 3 + 2];
        const q = o + i;
        const nx = src.nor[i * 3];
        const ny = src.nor[i * 3 + 1];
        const nz = src.nor[i * 3 + 2];
        pos[q * 3] = e.x + (x * cs + z * sn) * s;
        pos[q * 3 + 1] = e.y + y * sy - 0.04;
        pos[q * 3 + 2] = e.z + (-x * sn + z * cs) * s;
        nor[q * 3] = nx * cs + nz * sn;
        nor[q * 3 + 1] = ny;
        nor[q * 3 + 2] = -nx * sn + nz * cs;
        let c;
        let amp = 0;
        let kind = 0;
        let u = src.uv[i * 2];
        let w = src.uv[i * 2 + 1];
        const hy = Math.max(0, y / Math.max(0.01, H));
        if (pk === 'bark') {
          kind = 1;
          c = mul(BARK[e.k] || BARK.oaks, [e.v, e.v, e.v]);
          ub[q * 2] = u * 1.4;
          ub[q * 2 + 1] = w * 1.4;
          u = 0.844;
          w = 0.594;
        } else if (kd < 3) {
          // crown: every leaf group has its own shade and is lighter at its top; the crown is lighter and warmer
          // towards the top and the outside
          const r = src.gp[i];
          const gh = hash(r + e.i * 0.37 + (two ? 7 : 0));
          const t = (y - src.lo[r]) / Math.max(0.05, src.hi[r] - src.lo[r]);
          const out = Math.min(1, Math.hypot(x, z) / Math.max(0.1, src.R));
          const lit = Math.min(1, 0.55 * hy + 0.3 * out + 0.35 * t);
          const sh = (0.5 + 0.42 * gh) * (0.6 + 0.75 * lit) * e.v * dim;
          c =
            kd === 2
              ? mul(FIR, [sh * 1.15, sh * 1.15, sh * 1.15])
              : mul(leafC, [sh * (1 + 0.55 * lit * gh), sh * (1 + 0.1 * lit), sh * (1 - 0.3 * lit)]);
          amp = SWAY[kd] * (0.25 + 0.75 * out) * (0.4 + 0.6 * hy) * Math.min(1.5, e.s / 2);
        } else {
          kind = 2;
          const tu = u * 2;
          const tv = w * 2 - 1;
          const inF = u < 0.5 && w >= 0.5;
          const lt = (0.72 + 0.5 * hy) * e.v; // which painted part of the blossom picture this corner uses
          if (kd === 6) {
            const t = Math.min(1, hy * 1.15);
            c = [0.05 + 0.2 * t, 0.19 + 0.36 * t, 0.035 + 0.08 * t];
            c = mul(c, [e.v, e.v, e.v]);
          } else if (!inF) {
            c = mul(BUSH, [lt * (1 + 0.3 * hy), lt, lt * (1 - 0.2 * hy)]);
          } // bush leaves (white cut-outs)
          else if (tv > 0.77) {
            c = mul(kd === 4 ? FERN : STEM, [lt, lt, lt]);
          } else {
            const have = tu < 0.42 ? (tv < 0.4 ? PAINT.pink : PAINT.violet) : tv < 0.4 ? PAINT.teal : PAINT.olive;
            c = flo ? to(flo, have) : [1, 1, 1];
          }
          amp = SWAY[kd] * Math.pow(hy, 1.4) * Math.min(1.6, e.s);
        }
        uv[q * 2] = u;
        uv[q * 2 + 1] = w;
        col[q * 3] = c[0];
        col[q * 3 + 1] = c[1];
        col[q * 3 + 2] = c[2];
        aw[q * 4] = amp;
        aw[q * 4 + 1] = e.ph + (pos[q * 3] * 0.33 + pos[q * 3 + 2] * 0.27);
        aw[q * 4 + 2] = kind;
        aw[q * 4 + 3] = e.y;
      }
      for (let i = 0; i < src.idx.length; i++) idx[io + i] = src.idx[i] + o;
      o += src.n;
      io += src.idx.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('aW', new T.BufferAttribute(aw, 4));
    g.setAttribute('aUB', new T.BufferAttribute(ub, 2));
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    g.boundingSphere.radius += 0.5;
    const m = new T.Mesh(g, GARDM);
    m.castShadow = false;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.userData.keep = true;
    S.add(m);
    return m;
  };
  // Shadows (v18.3): the cut-out leaves were the most expensive thing in the shadow pass (ten and more layers of leaf
  // cards over each other in the shadow map, each texel looked up in the atlas). The plants themselves cast no shadow
  // now; a plain shape per crown (ball, cone for a fir) and per trunk does it for them. It writes neither colour nor
  // depth into the picture, so only its shadow shows.
  // It is smaller than the crown and its sunny face goes into the shadow map: the leaves that stand out towards the sun
  // stay lit, the inside of the crown, its far side and the lawn behind lie in its shade.
  const BOX = {};
  const box = k => {
    if (BOX[k]) return BOX[k];
    const L = SRC[k].leaf.pos;
    const n = SRC[k].leaf.n;
    const B = SRC[k].bark0;
    let lo = 1e9;
    let hi = -1e9;
    let cx = 0;
    let cz = 0;
    let r = 0;
    let tr = 0;
    let c = 0;
    for (let i = 0; i < n; i++) {
      const y = L[i * 3 + 1];
      if (y < lo) lo = y;
      if (y > hi) hi = y;
      cx += L[i * 3];
      cz += L[i * 3 + 2];
    }
    cx /= n;
    cz /= n;
    for (let i = 0; i < n; i++) r += Math.hypot(L[i * 3] - cx, L[i * 3 + 2] - cz);
    if (B)
      for (let i = 0; i < B.n; i++) {
        const y = B.pos[i * 3 + 1];
        if (y > lo * 0.2 && y < lo * 0.8) {
          tr += Math.hypot(B.pos[i * 3], B.pos[i * 3 + 2]);
          c++;
        }
      }
    return (BOX[k] = { lo, hi, cx, cz, r: (r / n) * 1.5, tr: c ? tr / c : 0 });
  };
  const SHM = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: T.FrontSide });
  const shade = list => {
    const gs = [];
    const add = g => gs.push(g.index ? g.toNonIndexed() : g);
    for (const e of list) {
      const kd = KIND[e.k];
      if (kd > 3 || !SRC[e.k] || !SRC[e.k].leaf) continue;
      const b = box(e.k);
      const cs = Math.cos(e.yaw);
      const sn = Math.sin(e.yaw);
      const sy = e.s * e.sy;
      const h = (b.hi - b.lo) * sy;
      const R = b.r * e.s;
      const y0 = e.y + b.lo * sy;
      const x = e.x + (b.cx * cs + b.cz * sn) * e.s;
      const z = e.z + (-b.cx * sn + b.cz * cs) * e.s;
      add(
        kd === 2
          ? new T.ConeGeometry(R * 0.85, h * 0.96, 9, 1).translate(x, y0 + h * 0.48, z)
          : new T.IcosahedronGeometry(1, 1).scale(R, h * 0.48, R).translate(x, y0 + h * 0.52, z)
      );
      if (kd < 3 && b.tr > 0) {
        const th = b.lo * sy + h * 0.3;
        add(new T.CylinderGeometry(b.tr * e.s * 0.9, b.tr * e.s * 1.2, th, 6, 1).translate(e.x, e.y + th / 2, e.z));
      }
    }
    if (!gs.length) return null;
    const m = new T.Mesh(mergeGeometries(gs), SHM);
    m.castShadow = true;
    m.receiveShadow = false;
    m.matrixAutoUpdate = false;
    m.userData.keep = true;
    S.add(m);
    return m;
  };
  const NP = 4;
  const span = (GARD.i1 - GARD.i0) / NP;
  GARD.tris = [0, 0, 0];
  for (let k = 0; k < NP; k++) {
    const list = GARD.list.filter(e => Math.min(NP - 1, Math.max(0, Math.floor((e.i - GARD.i0) / span))) === k);
    const near = make(list, 0);
    const bed = make(list, 1);
    const far = make(list, 2);
    if (!near || !far) continue;
    const b = near.geometry.boundingSphere;
    far.visible = false;
    GARD.pieces.push({ near, bed, far, sh: shade(list), x: b.center.x, z: b.center.z, r: b.radius });
    [near, bed, far].forEach((m, q) => {
      if (m) GARD.tris[q] += m.geometry.index.count / 3;
    });
  }
}
// warm evening light on the lawn where the crowns leave gaps (soft additive patches, stretched away from the sun)
{
  const geos = [];
  for (const [i, d, w] of [
    [312, 13, 9],
    [372, 18, 11],
    [416, 15, 9],
    [462, 19, 10],
    [516, 20, 13],
    [534, 9, 8],
    [578, 16, 9],
    [602, 27, 11],
    [646, 17, 9],
    [686, 12, 7]
  ]) {
    const p = at(i, -(WALL + 1.5 + d));
    const g = new T.PlaneGeometry(w * 1.7, w);
    g.rotateX(-Math.PI / 2);
    g.rotateY(-Math.atan2(0.32, 0.8));
    g.translate(p.x, 0.07, p.z);
    geos.push(g);
  }
  const m = new T.Mesh(
    mergeGeometries(geos),
    new T.MeshBasicMaterial({
      map: softT,
      color: '#ffc978',
      transparent: true,
      opacity: 0.2,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  );
  m.renderOrder = 2;
  m.userData.keep = true;
  S.add(m);
}

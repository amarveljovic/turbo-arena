// ---------- Kronenring: small building helpers only this track uses ----------
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const UP = new T.Vector3(0, 1, 0);
const col = new T.Color();
const FONT = '"Lilita One",sans-serif';
const glow = (c, i = 1.6) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.3 });
// rim light: soft bright edges, like toys in sunlight
function rim(m, c = '#ffffff', s = 0.45, p = 2.8) {
  m.onBeforeCompile = sh => {
    sh.uniforms.rimC = { value: new T.Color(c) };
    sh.uniforms.rimS = { value: s };
    sh.uniforms.rimP = { value: p };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimC;uniform float rimS;uniform float rimP;')
      .replace(
        '#include <opaque_fragment>',
        'float rf=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),rimP);outgoingLight+=rimC*rf*rimS;\n#include <opaque_fragment>'
      );
  };
  m.customProgramCacheKey = () => 'rim';
  return m;
}
// lets the surface colour glow a little by itself (crowd, flowers): they stay colourful at dusk
function selfLit(m, k = 0.3) {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*' + k.toFixed(2) + ';'
    );
  };
  m.customProgramCacheKey = () => 'lit' + k;
  return m;
}
const noUV = q => {
  const n = q.index ? q.toNonIndexed() : q;
  n.deleteAttribute('uv');
  return n;
}; // merge helper: non-indexed copy without UVs (so differently textured parts can be merged)
// generic ribbon along the track: profile [[offset,height,abs?],...]; heights follow the track's elevation unless abs
function ribbon(prof, vs, m, step = 1, from = 0, to = N, flt = null, sh = false) {
  const pos = [];
  const uv = [];
  const idx = [];
  const Rn = prof.length;
  let rows = 0;
  for (let i = from; i <= to; i += step) {
    const k = idw(i);
    const p = P[k];
    const n = NL[k];
    const u = (i >= N ? LEN + L[k] : L[k]) / vs;
    const ev = prof.map(([o, y, abs]) => [typeof o === 'function' ? o(k) : o, typeof y === 'function' ? y(k) : y, abs]);
    let tot = 0;
    for (let j = 1; j < Rn; j++) tot += Math.hypot(ev[j][0] - ev[j - 1][0], ev[j][1] - ev[j - 1][1]);
    let acc = 0;
    ev.forEach(([oo, yy, abs], j) => {
      pos.push(p.x + n.x * oo, abs ? yy : yy + EL[k], p.z + n.z * oo);
      if (j) acc += Math.hypot(oo - ev[j - 1][0], yy - ev[j - 1][1]);
      uv.push(u, acc / (tot || 1));
    });
    rows++;
  }
  for (let r = 0; r < rows - 1; r++) {
    if (flt && !flt(idw(from + r * step))) continue;
    for (let j = 0; j < Rn - 1; j++) {
      const a = r * Rn + j;
      const b = a + Rn;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  const me = new T.Mesh(g, m);
  me.receiveShadow = true;
  me.castShadow = sh;
  S.add(me);
  return me;
}
// a moving group whose parts are plain materials becomes ONE mesh (colour, roughness, metal and glow per corner), so a
// machine part costs one draw call
function plainBake(root) {
  if (!root) return;
  root.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(root.matrixWorld).invert();
  const gs = [];
  const rm = [];
  let env = 1;
  let cs = false;
  root.traverse(o => {
    if (o === root || !o.isMesh || o.userData.merged || !isPlain(o.material)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const n = g.attributes.position.count;
    const m = o.material;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const cl = new Float32Array(n * 3);
    const mr = new Float32Array(n * 2);
    const em = new Float32Array(n * 3);
    const e = m.emissive;
    const ei = plainE(m) ? m.emissiveIntensity : 0;
    for (let i = 0; i < n; i++) {
      cl[i * 3] = m.color.r;
      cl[i * 3 + 1] = m.color.g;
      cl[i * 3 + 2] = m.color.b;
      mr[i * 2] = m.roughness;
      mr[i * 2 + 1] = m.metalness;
      em[i * 3] = e.r * ei;
      em[i * 3 + 1] = e.g * ei;
      em[i * 3 + 2] = e.b * ei;
    }
    g.setAttribute('color', new T.BufferAttribute(cl, 3));
    g.setAttribute('aMR', new T.BufferAttribute(mr, 2));
    g.setAttribute('aE', new T.BufferAttribute(em, 3));
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    gs.push(g);
    rm.push(o);
    env = m.envMapIntensity;
    cs = cs || o.castShadow;
  });
  if (!gs.length) return;
  rm.forEach(o => o.parent.remove(o));
  const me = new T.Mesh(mergeGeometries(gs, false), plainM(env));
  me.castShadow = cs;
  me.receiveShadow = true;
  me.userData.merged = true;
  root.add(me);
}
// bake(): merges the static meshes of a model into one mesh per material, so a figure made of many small parts stays
// cheap to draw
function bake(root) {
  const keeps = [];
  root.traverse(o => {
    if (o !== root && o.userData.keep) keeps.push(o);
  });
  keeps.reverse().forEach(mergeInto);
  mergeInto(root);
}
function mergeInto(g) {
  g.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(g.matrixWorld).invert();
  const buckets = new Map();
  const rm = [];
  (function walk(o) {
    for (const c of o.children) {
      if (c.userData.keep || c.userData.merged) continue;
      if (c.isMesh && !c.userData.nomerge) {
        const m = new T.Matrix4().multiplyMatrices(inv, c.matrixWorld);
        let geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        geo.applyMatrix4(m);
        for (const k of Object.keys(geo.attributes))
          if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
        if (!geo.attributes.uv)
          geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        const key = c.material.uuid + (c.castShadow ? 's' : '');
        if (!buckets.has(key)) buckets.set(key, { m: c.material, cs: c.castShadow, g: [] });
        buckets.get(key).g.push(geo);
        rm.push(c);
      }
      walk(c);
    }
  })(g);
  rm.forEach(c => c.parent && c.parent.remove(c));
  for (const b of buckets.values()) {
    const me = new T.Mesh(mergeGeometries(b.g), b.m);
    me.castShadow = b.cs;
    me.receiveShadow = true;
    me.userData.merged = true;
    g.add(me);
  }
}

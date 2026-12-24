// ---------- the paint of one racer: what rider, vehicle and wheels of the same racer have in common ----------
// uFade: he turns see-through (dithered) when he drives between the camera and your own vehicle; uProt: soft light
// along the outline while he is protected against items. Modelled parts use the forge material (core/forge.js), AyVe,
// Queen Sirin and their vehicles their own textures.
// Every kind of mesh (plain, skinned, morphing, instanced) gets its own copy: three.js looks for another shader each
// time ONE material changes between the kinds, and that costs more than the copies.
const PAINT_FRAG = [
  ['#include <common>', '#include <common>\nuniform float uFade;uniform vec4 uProt;'],
  [
    '#include <map_fragment>',
    'if(uFade<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uFade)discard;\n#include <map_fragment>'
  ],
  [
    '#include <dithering_fragment>',
    'gl_FragColor.rgb+=uProt.rgb*uProt.a*pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.);\n#include <dithering_fragment>'
  ]
];
// the textured ones get the same light along the edge that the forge material has, so all twelve stand in the same
// world
const PAINT_RIM = [
  '#include <opaque_fragment>',
  '{float e=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight+=uRimC*(e*e*e*.3);}\n#include <opaque_fragment>'
];
function racerMat(m, u, rim) {
  const base = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    base.call(m, s);
    Object.assign(s.uniforms, u, { uRimC: FORGE.rim });
    for (const [a, b] of rim ? [...PAINT_FRAG, PAINT_RIM] : PAINT_FRAG)
      s.fragmentShader = s.fragmentShader.replace(a, b);
    if (rim) s.fragmentShader = 'uniform vec3 uRimC;\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => key + '|racer';
  return m;
}
// clone() leaves the shader changes of a material behind
function copyMat(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}
function racerPaint() {
  const u = { uFade: { value: 1 }, uProt: { value: new T.Vector4(0.62, 0.95, 1, 0) } };
  const made = new Map();
  // own = the material the model file came with; it is kept on the mesh, because riders and vehicles change hands in
  // the garage
  const paint = o => {
    const own = o.userData.own || (o.userData.own = o.material);
    const forged = !!o.geometry.attributes._mat;
    const kind = (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '') + (o.morphTargetInfluences ? 'm' : '');
    const key = kind + (forged ? '' : own.uuid);
    if (!made.has(key)) made.set(key, racerMat(forged ? forgeMat() : copyMat(own), u, !forged));
    o.material = made.get(key);
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false;
    depthKind(o);
  };
  return { u, paint };
}

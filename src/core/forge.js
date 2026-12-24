// ---------- the one material of everything that is modelled with tools/forge ----------
// These models carry no textures. Every vertex brings its colour (sRGB) and _mat = (roughness, metalness, glow, sway in
// the wind), so they stay sharp at any distance and world, riders, vehicles, wheels and items share the same shader and
// the same colour world (tools/forge/palette.py). aLit is the light of nearby lanterns, worked out while the scenery is
// built (world/lamplight.js); things without that attribute get none. Two versions: forgeMat() with reflections
// (riders, vehicles, items), forgeMat({far:true}) for scenery.
const FORGE = { time: { value: 0 }, rim: { value: new T.Color('#9db8ff') }, glow: { value: 2.4 }, gain: { value: 1 } };
const FORGE_VERTEX = `#include <common>
attribute vec4 _mat;attribute vec3 aLit;varying vec4 vForge;varying vec3 vLit;uniform float uForgeTime;`;
const FORGE_COLOR = `vec3 fcol=color.rgb;fcol=fcol*(fcol*(fcol*.305306+.682171)+.012523);
#if defined( USE_COLOR_ALPHA )
 vColor=vec4(fcol,1.);
#else
 vColor=fcol;
#endif
#ifdef USE_INSTANCING_COLOR
 vColor.rgb*=instanceColor.rgb;
#endif
vForge=_mat;vLit=aLit*aLit*9.;`;
const FORGE_SWAY = `#include <begin_vertex>
if(_mat.w>0.){vec3 fpos=vec3(0.);
#ifdef USE_INSTANCING
 fpos=instanceMatrix[3].xyz;
#endif
 float fph=uForgeTime*1.7+fpos.x*.21+fpos.z*.17;transformed.x+=sin(fph)*_mat.w*uSway;transformed.z+=cos(fph*.83+position.y)*_mat.w*uSway*.6;}`;
function forgeMat({ far = false, rim = 0.35, env = 0.7, sway = 0.6, ...o } = {}) {
  const m = far
    ? new T.MeshLambertMaterial({ vertexColors: true, ...o })
    : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: env, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {
      uForgeTime: FORGE.time,
      uRimC: FORGE.rim,
      uGlow: FORGE.glow,
      uGain: FORGE.gain,
      uRimS: { value: rim },
      uSway: { value: sway }
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', FORGE_VERTEX + 'uniform float uSway;')
      .replace('#include <color_vertex>', FORGE_COLOR)
      .replace('#include <begin_vertex>', FORGE_SWAY);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vForge;varying vec3 vLit;uniform vec3 uRimC;uniform float uRimS,uGlow,uGain;'
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(.05,vForge.x);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vForge.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*(vForge.z*uGlow+vLit);')
      .replace(
        '#include <opaque_fragment>',
        `{float fr=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight=outgoingLight*uGain+uRimC*(fr*fr*fr*uRimS*(1.-vForge.z));}
#include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'forge' + (far ? 'F' : 'N');
  return m;
}
// a part of a loaded file: its geometry and the place it had there (forge files store small whole numbers, the node
// scales them back)
const partMesh = (root, name) => {
  const o = root.getObjectByName(name);
  o.updateMatrix();
  return { geometry: o.geometry, material: o.material, matrix: o.matrix.clone() };
};
const partOf = (p, parent) => {
  const o = new T.Mesh(p.geometry, p.material);
  p.matrix.decompose(o.position, o.quaternion, o.scale);
  parent.add(o);
  return o;
};

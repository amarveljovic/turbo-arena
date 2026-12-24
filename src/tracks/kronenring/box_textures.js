// ---------- Kronenring: photo textures that keep their size in metres on every wall, step and beam ----------
// world-space box projection (stone, grass, wood): the texture has the same size on every wall, tower and step,
// whatever the mesh's own UVs or its instance scale are. One sample, the axis is chosen per pixel from the surface
// normal.
const MACRO =
  '\ndiffuseColor.rgb*=.93+.07*(sin(vBp.x*.031+sin(vBp.z*.017)*2.)*sin(vBp.z*.027)+sin(vBp.x*.0071+vBp.z*.0093));';
function boxMap(m, sc, macro = false, tag = '') {
  m.onBeforeCompile = sh => {
    sh.vertexShader =
      'varying vec3 vBp;varying vec3 vBn;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvec4 bw=vec4(transformed,1.);vec3 bn=objectNormal;\n#ifdef USE_INSTANCING\nbw=instanceMatrix*bw;bn=mat3(instanceMatrix)*bn;\n#endif\nvBp=(modelMatrix*bw).xyz;vBn=mat3(modelMatrix)*bn;'
      );
    const F = c => T.ShaderChunk[c].replace(/vMapUv|vNormalMapUv|vRoughnessMapUv/g, 'bUv');
    sh.fragmentShader =
      'varying vec3 vBp;varying vec3 vBn;\n' +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          'vec3 ban=abs(normalize(vBn));vec2 bUv=(ban.y>.7?vBp.xz:(ban.x>ban.z?vBp.zy:vBp.xy))*' +
            sc.toFixed(4) +
            ';\n' +
            F('map_fragment') +
            (macro ? MACRO : '')
        )
        .replace('#include <normal_fragment_begin>', F('normal_fragment_begin'))
        .replace('#include <normal_fragment_maps>', F('normal_fragment_maps'))
        .replace('#include <roughnessmap_fragment>', F('roughnessmap_fragment'));
  };
  m.customProgramCacheKey = () => 'box' + sc + macro + tag;
  return m;
}
// timber: instanced unit boxes get their texture along the longest side of each instance (grain follows the beam), in
// metres
function grainMat(m, su, sv) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
#ifdef USE_INSTANCING
{vec3 gs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),gp=position*gs,ga=abs(normal);vec2 gw;
 if(gs.x>=gs.y&&gs.x>=gs.z)gw=vec2(gp.x,ga.y>.5?gp.z:gp.y);else if(gs.y>=gs.z)gw=vec2(gp.y,ga.x>.5?gp.z:gp.x);else gw=vec2(gp.z,ga.x>.5?gp.y:gp.x);
 gw=gw*vec2(${su.toFixed(4)},${sv.toFixed(4)})+vec2(instanceMatrix[3].x*.37,instanceMatrix[3].z*.23+instanceMatrix[3].y*.11);
 #ifdef USE_MAP
 vMapUv=gw;
 #endif
 #ifdef USE_EMISSIVEMAP
 vEmissiveMapUv=gw;
 #endif
 #ifdef USE_NORMALMAP
 vNormalMapUv=gw;
 #endif
}
#endif`
    );
  };
  m.customProgramCacheKey = () => 'grain' + su + sv;
  return m;
}

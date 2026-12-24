// ---------- soft light on the ground and around lanterns: positions are collected while the scenery is built, drawn in
// one go later ----------
// light islands on the ground: [x, y, z, size, colour, track point if it is big and has to follow the slope of the
// road]
const lightPools = [];
const GLOWP = []; // lantern positions: one soft glow sprite each, all in a single draw call
// flags and banners wave a little (WAVE, core/base.js, bent in the vertex shader)
function wavy(m, amp = 0.18) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = WAVE;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.21;\n#else\nfloat ph=0.;\n#endif\ntransformed.z+=sin(uT*2.6+ph+position.y*1.7)*' +
          amp.toFixed(2) +
          '*(1.-uv.y);'
      );
  };
  m.customProgramCacheKey = () => 'wavy' + amp;
  return m;
}

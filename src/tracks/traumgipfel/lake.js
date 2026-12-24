// ---------- Traumgipfel: the lake ----------
// The water mirrors a picture of its real surroundings (a cube map taken once from the middle of the lake, before the
// race), broken up by moving waves; clear and turquoise at the shore, deep blue further out, with a glitter path below
// the moon and a foam line at the edge.
const LAKEW = { mat: null, cube: null };
{
  const q = 8;
  const pos = [];
  const dep = [];
  const ix = [];
  const id = new Map();
  const R = Math.max(LAKE.rx, LAKE.rz) * 1.35;
  const V = (a, b) => {
    const k = a + ',' + b;
    let i = id.get(k);
    if (i === undefined) {
      i = pos.length / 3;
      id.set(k, i);
      const x = LAKE.x + a * q;
      const z = LAKE.z + b * q;
      pos.push(x, LAKE.y, z);
      dep.push(LAKE.y - LAND.h(x, z));
    }
    return i;
  };
  const n = Math.ceil(R / q);
  for (let a = -n; a < n; a++)
    for (let b = -n; b < n; b++) {
      const c = [V(a, b), V(a + 1, b), V(a + 1, b + 1), V(a, b + 1)];
      if (Math.max(...c.map(i => dep[i])) < -0.4 || pos[c[0] * 3] < 20) continue;
      ix.push(c[0], c[2], c[1], c[0], c[3], c[2]);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aD', new T.Float32BufferAttribute(dep, 1));
  g.setIndex(ix);
  LAKEW.cube = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    type: T.HalfFloatType
  });
  LAKEW.mat = new T.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uE: { value: LAKEW.cube.texture },
      uM: { value: MOON },
      uF: { value: new T.Color(NIGHT.fog) },
      uC: { value: v3(LAKE.x, LAKE.y + 9, LAKE.z) }
    },
    vertexShader:
      'attribute float aD;varying vec3 vW;varying float vD;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vD=aD;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;varying float vD;uniform float uT;uniform samplerCube uE;uniform vec3 uM,uF,uC;
vec2 wave(vec2 p,vec2 d,float f,float s,float a){return d*cos(dot(p,d)*f+uT*s)*a;}
void main(){vec3 e=vW-cameraPosition;float dist=length(e);e/=dist;float k=1./(1.+dist*.012);
 vec2 p=vW.xz,n2=wave(p+sin(p.yx*.13+uT*.3)*2.,vec2(.8,.6),.9,1.5,.05)+wave(p+sin(p.yx*.21-uT*.2)*1.5,vec2(-.5,.86),1.7,2.1,.045)+wave(p,vec2(.2,-.98),3.4,2.9,.03)+wave(p+sin(p*.7)*.6,vec2(-.96,-.3),6.1,3.8,.022);
 vec3 n=normalize(vec3(n2.x*k,1.,n2.y*k)),r=reflect(e,n);r.y=max(r.y,.015);
 float fr=.06+.94*pow(1.-max(0.,dot(-e,n)),4.);
 vec3 q=normalize(r*180.+(vW-uC)*.5);vec3 mir=textureCube(uE,q,.6+dist*.004).rgb;
 float d=max(0.,vD);vec3 deep=vec3(.012,.03,.13),shal=vec3(.03,.32,.36),c=mix(shal,deep,1.-exp(-d*.42));
 c=mix(c,mir,clamp(fr+.12,0.,1.));
 float m=max(0.,dot(r,normalize(vec3(uM.x,uM.y*.9,uM.z))));c+=vec3(1.,.88,.66)*(pow(m,900.)*9.+pow(m,90.)*.55);
 float foam=smoothstep(.75,.0,vD+.18*sin(uT*1.1+p.x*.35+p.y*.27)+.12*sin(p.x*1.9-p.y*2.3+uT));c=mix(c,vec3(.55,.82,.95),foam*.55);
 float a=smoothstep(-.35,.15,vD);
 c=mix(c,uF,smoothstep(160.,1250.,dist)*.8);gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    transparent: true
  });
  const m = new T.Mesh(g, LAKEW.mat);
  m.userData.keep = true;
  m.name = 'lake';
  m.renderOrder = 1;
  S.add(m);
  LAKEW.mesh = m;
}
// the mirror picture: everything around the lake, once, with the water itself hidden
function lakeMirror() {
  const c = v3(LAKE.x - 40, LAKE.y + 7, LAKE.z);
  const cc = new T.CubeCamera(1, 1600, LAKEW.cube);
  cc.position.copy(c);
  S.add(cc);
  LAKEW.mesh.visible = false;
  LAKEW.mat.uniforms.uC.value.copy(c);
  SKY.g.position.copy(c);
  PROPS.fill(c, () => true);
  const sh = R.shadowMap.autoUpdate;
  R.shadowMap.autoUpdate = false;
  cc.update(R, S);
  R.shadowMap.autoUpdate = sh;
  LAKEW.mesh.visible = true;
  S.remove(cc);
  PROPS.last = null;
}

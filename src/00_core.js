import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
{
const T=THREE, $=id=>document.getElementById(id);const ZEROM=new T.Matrix4().makeScale(0,0,0);
const R=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
let PR=Math.min(devicePixelRatio,1.6);R.setPixelRatio(PR);
R.info.autoReset=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.9;
const S=new T.Scene(), cam=new T.PerspectiveCamera(62,1,.5,1600);
S.fog=new T.Fog('#cfe9fb',220,900);

// ---------- helpers ----------
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.5,metalness:0,...o});
const phys=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.35,metalness:0,clearcoat:1,clearcoatRoughness:.12,...o});
const glow=(c,i=1.6)=>mat(c,{emissive:c,emissiveIntensity:i,roughness:.3});
function add(geo,m,parent,x=0,y=0,z=0,sh=true){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;parent.add(o);return o}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const UP=new T.Vector3(0,1,0), v3=(x,y,z)=>new T.Vector3(x,y,z);
const RB=(w,h,d,r,s=2)=>new RoundedBoxGeometry(w,h,d,s,r);
function limb(a,b,r,m,parent,r2){const d=b.clone().sub(a),l=d.length();const o=add(new T.CapsuleGeometry(r,Math.max(.01,l-r*2+.1),8,18),m,parent);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(UP,d.normalize());if(r2)o.scale.set(r2,1,r2);return o}
const FONT='"Lilita One",sans-serif';
const dm=new T.Object3D(), col=new T.Color();
// rim light: soft bright edges, like toys in sunlight
function rim(m,c='#ffffff',s=.45,p=2.8){m.onBeforeCompile=sh=>{sh.uniforms.rimC={value:new T.Color(c)};sh.uniforms.rimS={value:s};sh.uniforms.rimP={value:p};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 rimC;uniform float rimS;uniform float rimP;').replace('#include <opaque_fragment>','float rf=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),rimP);outgoingLight+=rimC*rf*rimS;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'rim';return m}
// lets the surface colour glow a little by itself (crowd, flowers): they stay colourful at dusk
function selfLit(m,k=.3){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*'+k.toFixed(2)+';')};m.customProgramCacheKey=()=>'lit'+k;return m}
const softT=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const flare=(c,s,parent,x,y,z,o=.9)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:softT,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false}));sp.scale.set(s,s,1);sp.position.set(x,y,z);parent.add(sp);return sp};

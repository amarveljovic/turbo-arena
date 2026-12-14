// ---------- v17 real surfaces: photo textures (Poly Haven, CC0, see assets/tex/QUELLEN.md) loaded at boot ----------
// TX holds the loaded textures; TXA lists what to do once one has arrived. Until then (or if a file is missing) the drawn
// canvas textures below stay in place, so the game never waits on them.
const TX={},TXA=[];
// world-space box projection (stone, grass, wood): the texture has the same size on every wall, tower and step, whatever the
// mesh's own UVs or its instance scale are. One sample, the axis is chosen per pixel from the surface normal.
const MACRO='\ndiffuseColor.rgb*=.93+.07*(sin(vBp.x*.031+sin(vBp.z*.017)*2.)*sin(vBp.z*.027)+sin(vBp.x*.0071+vBp.z*.0093));';
function boxMap(m,sc,macro=false,tag=''){m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 vBp;varying vec3 vBn;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 bw=vec4(transformed,1.);vec3 bn=objectNormal;\n#ifdef USE_INSTANCING\nbw=instanceMatrix*bw;bn=mat3(instanceMatrix)*bn;\n#endif\nvBp=(modelMatrix*bw).xyz;vBn=mat3(modelMatrix)*bn;');
   const F=c=>T.ShaderChunk[c].replace(/vMapUv|vNormalMapUv|vRoughnessMapUv/g,'bUv');
   sh.fragmentShader='varying vec3 vBp;varying vec3 vBn;\n'+sh.fragmentShader.replace('#include <map_fragment>','vec3 ban=abs(normalize(vBn));vec2 bUv=(ban.y>.7?vBp.xz:(ban.x>ban.z?vBp.zy:vBp.xy))*'+sc.toFixed(4)+';\n'+F('map_fragment')+(macro?MACRO:''))
     .replace('#include <normal_fragment_begin>',F('normal_fragment_begin')).replace('#include <normal_fragment_maps>',F('normal_fragment_maps')).replace('#include <roughnessmap_fragment>',F('roughnessmap_fragment'))};
  m.customProgramCacheKey=()=>'box'+sc+macro+tag;return m}
// timber: instanced unit boxes get their texture along the longest side of each instance (grain follows the beam), in metres
function grainMat(m,su,sv){m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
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
#endif`)};m.customProgramCacheKey=()=>'grain'+su+sv;return m}
// asphalt: the photo texture gives the grain (3 m tile); this drawn layer lies over it once per 24 m of road with soft colour
// patches, darker wheel lines and a few repaired cracks (canvas x = along, y = across), neutral grey so it only modulates
const asphalt=canvasTex(512,1024,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,r=50+rnd()*170,gr=g.createRadialGradient(x,y,0,x,y,r);const d=rnd()<.5;gr.addColorStop(0,d?'rgba(96,92,90,.3)':'rgba(176,170,164,.2)');gr.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  for(const c of[.33,.5,.67]){const gr=g.createLinearGradient(0,h*(c-.07),0,h*(c+.07));gr.addColorStop(0,'rgba(70,66,64,0)');gr.addColorStop(.5,'rgba(70,66,64,.22)');gr.addColorStop(1,'rgba(70,66,64,0)');g.fillStyle=gr;g.fillRect(0,h*(c-.07),w,h*.14)}
  for(let i=0;i<60000;i++){const v=100+rnd()*56|0;g.fillStyle=`rgba(${v+3},${v},${v-3},${.07+rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,1.2,1.2)}
  for(const s of[0,1]){const gr=g.createLinearGradient(0,s?h:0,0,s?h-70:70);gr.addColorStop(0,'rgba(170,160,150,.35)');gr.addColorStop(1,'rgba(170,160,150,0)');g.fillStyle=gr;g.fillRect(0,s?h-70:0,w,70)} // dusty, lighter edges
  for(const c of[.29,.36,.45,.55,.64,.71]){g.strokeStyle='rgba(52,48,46,.14)';g.lineWidth=6+rnd()*5;g.beginPath();for(let x=0;x<=w;x+=16){const y=h*c+Math.sin(x/w*6.283*2+c*9)*5;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  for(let k=0;k<4;k++){let x=rnd()*w,y=h*(.18+rnd()*.64);g.strokeStyle='rgba(40,38,37,.5)';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);for(let s=0;s<9;s++){x+=8+rnd()*14;y+=(rnd()-.5)*18;g.lineTo(x,y)}g.stroke();g.strokeStyle='rgba(170,165,160,.14)';g.lineWidth=3;g.stroke()}},false);
asphalt.anisotropy=8;
const roadT=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#676360';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=84+rnd()*40|0;g.fillStyle=`rgb(${v+3},${v},${v-2})`;g.fillRect(rnd()*w,rnd()*h,1,1)}});roadT.repeat.set(8,8);
const roadM=mat('#fff',{map:roadT,roughness:.86,envMapIntensity:.32});
// the wear layer and a large, slow brightness variation in world space, so no repeat ever reads as tiles
roadM.onBeforeCompile=s=>{s.uniforms.uWear={value:asphalt};s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vWp;uniform sampler2D uWear;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=texture2D(uWear,vMapUv*.125).rgb*vec3(3.5,3.36,3.3)*(.95+.05*(sin(vWp.x*.031+sin(vWp.z*.017)*2.)*sin(vWp.z*.027)+sin(vWp.x*.0071+vWp.z*.0093)));')};
roadM.customProgramCacheKey=()=>'road17';
ribbon([[-W,.03],[W,.03]],24,roadM);
TXA.push(['asphalt_col',1,t=>{t.repeat.set(8,8);t.anisotropy=16;roadM.map=t;roadM.color.set('#ffffff');roadM.needsUpdate=true}],['asphalt_nor',0,t=>{t.repeat.set(8,8);roadM.normalMap=t;roadM.normalScale.set(.9,.9);roadM.needsUpdate=true}]);
// painted lines: a cream edge line on both sides and a broken centre line (one mesh, laid on the asphalt as a decal)
{const pos=[],ix=[],quad=(i0,i1,o0,o1)=>{for(let i=i0;i<i1;i++){const a=at(i,o0,.034),b=at(i,o1,.034),c=at(i+1,o0,.034),d=at(i+1,o1,.034),n=pos.length/3;pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);ix.push(n,n+2,n+1,n+1,n+2,n+3)}};
 quad(0,N,-W+.38,-W+.62);quad(0,N,W-.62,W-.38);for(let i=10;i<N-6;i+=15)quad(i,i+5,-.11,.11);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
 const lm=mat('#efe7d6',{roughness:.7,envMapIntensity:.3,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide});const me=new T.Mesh(g,lm);me.receiveShadow=true;me.frustumCulled=false;S.add(me)}
// kerbs: burgundy and cream blocks with a worn, slightly dished top and dark joints
const kerb=canvasTex(256,64,(g,w,h)=>{for(const [x,c] of[[0,'#8a1c33'],[128,'#f1e7d3']]){g.fillStyle=c;g.fillRect(x,0,128,h);const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,.2)');gr.addColorStop(.18,'rgba(255,255,255,.1)');gr.addColorStop(.82,'rgba(255,255,255,.04)');gr.addColorStop(1,'rgba(0,0,0,.24)');g.fillStyle=gr;g.fillRect(x,0,128,h);
   g.fillStyle='rgba(30,20,20,.4)';g.fillRect(x,0,2,h);g.fillRect(x+126,0,2,h)}
  for(let i=0;i<1400;i++){g.fillStyle=rnd()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.07)';g.fillRect(rnd()*w,rnd()*h,2,2)}
  for(let i=0;i<10;i++){g.strokeStyle='rgba(40,36,34,.13)';g.lineWidth=3+rnd()*5;const y=8+rnd()*48,x=rnd()*w;g.beginPath();g.moveTo(x,y);g.lineTo(x+40+rnd()*50,y+(rnd()-.5)*6);g.stroke()}});
const kerbM=mat('#fff',{map:kerb,roughness:.62,envMapIntensity:.3});

// ---------- static batching: scenery that never moves is merged per material and map square, so the phone issues a few
// dozen draw calls for the world instead of several hundred. Moving parts (bell, flywheel, flags, clouds, crystals) stay apart.
const matSig=m=>{if(m.userData.sig)return m.userData.sig;const u=t=>t?t.uuid+(t.repeat?t.repeat.x+','+t.repeat.y+','+t.offset.x+','+t.offset.y:''):'';const h=c=>c?c.getHexString():'';
  return m.userData.sig=[m.type,h(m.color),m.roughness,m.metalness,h(m.emissive),m.emissiveIntensity,u(m.map),u(m.emissiveMap),u(m.normalMap),u(m.alphaMap),m.side,m.flatShading,m.envMapIntensity,m.opacity,m.clearcoat,m.clearcoatRoughness,m.alphaTest,m.depthWrite,m.fog,m.toneMapped,m.polygonOffset?m.polygonOffsetFactor:'',m.customProgramCacheKey?m.customProgramCacheKey():'',m.onBeforeCompile?String(m.onBeforeCompile).length:''].join('/')};
// v18: untextured standard materials (iron, gold, brass, copper, joints, dark wood, burgundy cloth ...) differ only in colour, roughness and
// metalness. bakeStatic writes those three into vertex attributes, so all such parts of a cell are one draw call instead of one per material.
const PLAIN=new Map(),isPlain=m=>m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.map&&!m.normalMap&&!m.emissiveMap&&!m.alphaMap&&!m.roughnessMap&&!m.metalnessMap&&!m.aoMap&&!m.envMap&&m.side===T.FrontSide&&!m.flatShading&&!m.wireframe&&m.opacity===1&&!m.alphaTest&&m.depthWrite&&m.depthTest&&m.fog&&m.toneMapped&&!m.polygonOffset&&!Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')&&!Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')&&!m.userData.noPlain;
const plainE=m=>m.emissiveIntensity>0&&m.emissive.getHex()!==0;
function plainM(env){let m=PLAIN.get(env);if(!m){m=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,metalness:1,envMapIntensity:env});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aMR;attribute vec3 aE;varying vec2 vMR;varying vec3 vE;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMR=aMR;vE=aE;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vMR;varying vec3 vE;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vMR.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vE;')};
  m.customProgramCacheKey=()=>'plain18';PLAIN.set(env,m)}return m}
// a moving group whose parts are plain materials becomes ONE mesh (colour, roughness, metal and glow per corner), so a machine part costs one draw call
function plainBake(root){if(!root)return;root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),gs=[],rm=[];let env=1,cs=false;
  root.traverse(o=>{if(o===root||!o.isMesh||o.userData.merged||!isPlain(o.material))return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),n=g.attributes.position.count,m=o.material;
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);if(!g.attributes.normal)g.computeVertexNormals();
    const cl=new Float32Array(n*3),mr=new Float32Array(n*2),em=new Float32Array(n*3),e=m.emissive,ei=plainE(m)?m.emissiveIntensity:0;
    for(let i=0;i<n;i++){cl[i*3]=m.color.r;cl[i*3+1]=m.color.g;cl[i*3+2]=m.color.b;mr[i*2]=m.roughness;mr[i*2+1]=m.metalness;em[i*3]=e.r*ei;em[i*3+1]=e.g*ei;em[i*3+2]=e.b*ei}
    g.setAttribute('color',new T.BufferAttribute(cl,3));g.setAttribute('aMR',new T.BufferAttribute(mr,2));g.setAttribute('aE',new T.BufferAttribute(em,3));
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));gs.push(g);rm.push(o);env=m.envMapIntensity;cs=cs||o.castShadow});
  if(!gs.length)return;rm.forEach(o=>o.parent.remove(o));const me=new T.Mesh(mergeGeometries(gs,false),plainM(env));me.castShadow=cs;me.receiveShadow=true;me.userData.merged=true;root.add(me)}
const FARCULL=[];function farTick(){const p=cam.position;for(const e of FARCULL){const dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z;e.o.visible=dx*dx+dy*dy+dz*dz<e.d2}}
function bakeStatic(skipRoots){const skip=new Set(skipRoots.filter(Boolean)),CELL=150,groups=new Map();let before=0,after=0;S.updateMatrixWorld(true);const c=new T.Vector3(),bx=new T.Box3();
  (function walk(o){if(skip.has(o)||!o.visible)return;
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&!o.material.transparent&&!o.material.vertexColors&&o.frustumCulled&&o.geometry.attributes.position&&!o.userData.keep){
      const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      const big=g.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)>CELL*.8; // long ribbons keep their own draw call
      if(!big){// v18: plain parts of a cell are one pile whatever their shadow flags; elsewhere a raised part that only receives shadows joins the casting pile
        const pl=isPlain(o.material);let lift=pl;if(!pl&&o.receiveShadow&&!o.castShadow&&!o.material.alphaTest){bx.setFromObject(o);lift=bx.max.y-bx.min.y>.3||bx.min.y>.3} // flat ground decals stay as they are
        if(pl||lift)o.castShadow=o.receiveShadow=true;
        const cs=pl?CELL*3:CELL,k=(pl?'PLAIN'+o.material.envMapIntensity:matSig(o.material))+'|'+o.renderOrder+'|'+Math.floor(c.x/cs)+','+Math.floor(c.z/cs)+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0);let L=groups.get(k);if(!L)groups.set(k,L=[]);L.push(o)}
      else if(isPlain(o.material)&&g.attributes.position.count<3000){o.castShadow=o.receiveShadow=true;const k='PLAIN'+o.material.envMapIntensity+'|'+o.renderOrder+'|far';let L=groups.get(k);if(!L)groups.set(k,L=[]);L.push(o)}}
    for(const ch of o.children)walk(ch)})(S);
  for(const L of groups.values()){before+=L.length;if(L.length<2){after++;continue}
    const plain=isPlain(L[0].material);
    const geos=L.map(o=>{const g=o.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k);g.morphAttributes={};g.clearGroups();
      if(!g.attributes.normal)g.computeVertexNormals();const n=g.attributes.position.count;if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));
      for(const k of ['position','normal','uv']){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||!(a.array instanceof Float32Array)||a.normalized){const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++){f[i*a.itemSize]=a.getX(i);f[i*a.itemSize+1]=a.getY(i);if(a.itemSize>2)f[i*a.itemSize+2]=a.getZ(i)}g.setAttribute(k,new T.Float32BufferAttribute(f,a.itemSize))}}
      if(!g.index){const ix=new Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(ix)}
      if(plain){g.deleteAttribute('uv');const c=o.material.color,cl=new Float32Array(n*3),mr=new Float32Array(n*2);for(let i=0;i<n;i++){cl[i*3]=c.r;cl[i*3+1]=c.g;cl[i*3+2]=c.b;mr[i*2]=o.material.roughness;mr[i*2+1]=o.material.metalness}
        g.setAttribute('color',new T.Float32BufferAttribute(cl,3));g.setAttribute('aMR',new T.Float32BufferAttribute(mr,2));
        const em=new Float32Array(n*3),e=o.material.emissive,ei=o.material.emissiveIntensity;if(plainE(o.material))for(let i=0;i<n;i++){em[i*3]=e.r*ei;em[i*3+1]=e.g*ei;em[i*3+2]=e.b*ei}g.setAttribute('aE',new T.Float32BufferAttribute(em,3))}
      g.applyMatrix4(o.matrixWorld);if(o.matrixWorld.determinant()<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+2];ix[i+2]=t}}return g});
    const mg=mergeGeometries(geos,false);if(!mg){after+=L.length;continue}
    const m=new T.Mesh(mg,plain?plainM(L[0].material.envMapIntensity):L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=L[0].receiveShadow;m.renderOrder=L[0].renderOrder;m.matrixAutoUpdate=false;S.add(m);after++;
    // v18: a merged pile of small parts (lantern cages, iron fittings, joints, gold knobs) is not drawn once its parts are below about a pixel
    {let rs=0;for(const o of L)rs+=o.geometry.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z);rs/=L.length;const mt=L[0].material;
      if(rs<1.2&&!L.some(o=>o.material.emissiveIntensity>1&&o.material.emissive.getHex()!==0)&&!mt.isMeshBasicMaterial){mg.computeBoundingSphere();const b=mg.boundingSphere,far=Math.max(170,rs*600)+b.radius;FARCULL.push({o:m,x:b.center.x,y:b.center.y,z:b.center.z,d2:far*far})}}
    for(const o of L){if(o.children.length)o.geometry=new T.BufferGeometry();else o.parent.remove(o)}}
  bakeStatic.stat={before,after};bakeStatic.dbg=[...groups].map(([k,L])=>[k.split('|').slice(1).join('|'),L[0].material.color.getHexString()+(L[0].material.map?'m':''),L.length])}
// v17: every copy of the two stone materials becomes the one shared material again (they only differed by being a copy), then the
// photo textures are queued for them
S.traverse(o=>{const m=o.material;if(m&&!Array.isArray(m)&&m!==stoneM&&m!==stoneD&&m.map&&m.map.source===stoneT.source&&!m.emissiveMap)o.material=m.userData.dark?stoneD:stoneM});
TXA.push(['stone_col',1,t=>{stoneM.map=t;stoneM.color.set('#fff6ea');stoneM.needsUpdate=true;stoneW.map=t;stoneW.color.set('#dcae80');stoneW.needsUpdate=true;for(const m of KIT.stoneLike){m.map=t;m.needsUpdate=true}}],['stone_nor',0,t=>{stoneM.normalMap=t;stoneM.normalScale.set(1.1,1.1);stoneM.needsUpdate=true}],
 ['stoned_col',1,t=>{stoneD.map=t;stoneD.color.set('#f3e9da');stoneD.needsUpdate=true;MECH.wallTex&&MECH.wallTex(t)}],['stoned_nor',0,t=>{stoneD.normalMap=t;stoneD.normalScale.set(.8,.8);stoneD.needsUpdate=true;MECH.wallNor&&MECH.wallNor(t)}]);
bakeStatic([BELLG.userData.g,MECH.fly,MECH.g1,MECH.g2,MECH.g3,MECH.cw,...MECH.more.map(w=>w[0]),...KEEPFLAG,...clouds,sunF,sunH,MAPM.hills,CASTLE.keep]);

if(MECH.bake)MECH.bake();if(BELLG.userData.piv){BELLG.userData.piv.userData.keep=true;bake(BELLG.userData.g)}
// raised arm that holds the current item beside the upper body (the other hand stays on the bar)
function holdArm(UB,armM,handM,s=-1,w=1){const g=new T.Group();g.userData.keep=true;UB.add(g);const sh=v3(s*.36*w,.6,.46),el=v3(s*.74*w,.44,.58),hd=v3(s*.84*w,.98,.74);limb(sh,el,.12,armM,g);limb(el,hd,.105,armM,g);add(new T.SphereGeometry(.15,14,10),handM,g,hd.x,hd.y,hd.z);
  const anchor=new T.Group();anchor.position.set(hd.x+s*.03,hd.y+.2,hd.z+.04);g.add(anchor);g.visible=false;return {g,anchor}}
// ---------- v24.5 fewer shader switches per frame, same picture ----------
// three.js looks up a new shader each time one material is drawn on another mesh kind (instanced / plain, skinned, morphs),
// and draws see-through two-sided parts twice with a material rebuild in between. That cost about 40 look-ups per frame.
const DEPTHK={};
function depthKind(o){if(!o.isMesh||!o.castShadow||o.customDepthMaterial)return;const n=(o.geometry.morphAttributes.position||[]).length;
  const k=(o.isInstancedMesh?'i'+(o.instanceColor?'c':''):'')+(o.isSkinnedMesh?'s':'')+(n?'m'+n:'');if(k)o.customDepthMaterial=DEPTHK[k]||(DEPTHK[k]=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))}
// riders: culled like everything else, with room for the rig's moving parts (rivals behind the camera are not drawn)
function cullPad(g){if(g.userData.pad)return;g.computeBoundingSphere();g.boundingSphere.radius*=1.5;g.userData.pad=1}
function drawTidy(root){const twin=new Map([stoneM,stoneD,copperM,ironM,woodM].map(m=>[m,null]));   // static materials (textures set before the start, never changed later)
  root.traverse(o=>{if(!o.isMesh)return;depthKind(o);const m=o.material;if(Array.isArray(m))return;
    if(o.isInstancedMesh&&twin.has(m)){let t=twin.get(m);if(!t){t=m.clone();t.onBeforeCompile=m.onBeforeCompile;t.customProgramCacheKey=m.customProgramCacheKey;twin.set(m,t)}o.material=t}
    // two-sided see-through parts whose drawing order cannot change the picture (adding light, or one flat colour) are drawn in one pass
    if(m.transparent&&m.side===T.DoubleSide&&!m.depthWrite&&!m.forceSinglePass&&(m.blending===T.AdditiveBlending||(m.isMeshBasicMaterial&&m.blending===T.NormalBlending&&!m.map&&!m.alphaMap&&!m.vertexColors)))m.forceSinglePass=true})}

// ---------- v17 Meshy scenery (castle palace, towers, gatehouse, belfries, clockwork): each model is one mesh with one texture,
// drawn as instances at fixed places. They stream in after the start screen is ready (until then the simple code shapes stand
// there) and neither cast nor receive shadows. One shared shader, compiled at boot by a hidden dummy, so nothing stalls mid-race.
const MAPM={q:[],on:{},busy:true};window.__map=MAPM;
function mapMat(tex,em=.16){return new T.MeshStandardMaterial({map:tex,roughness:.82,metalness:0,envMapIntensity:.4,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:em})}
function mapAdd(file,spots,after,em){MAPM.q.push([file,spots,after,em])}
function mapNext(){const e=MAPM.q.shift();if(!e){MAPM.busy=false;return}MAPM.busy=true;const [file,spots0,after,em]=e,groups=spots0.some(s=>s.length&&Array.isArray(s[0]))?spots0:[spots0],L=MAPM.L||(MAPM.L=new GLTFLoader()),nx=()=>setTimeout(mapNext,60);
  L.load('assets/models/map/'+file+'.glb?v='+BUILD,g=>{try{let src=null;g.scene.traverse(o=>{if(o.isMesh&&!src)src=o});const tex=src.material.map;tex.anisotropy=4;R.initTexture(tex);
    const mt=mapMat(tex,em);let im=null;for(const spots of groups){if(!spots.length)continue;im=new T.InstancedMesh(src.geometry,mt,spots.length);spots.forEach(([x,y,z,ry,s,sy,sz],k)=>{dm.position.set(x,y,z);dm.rotation.set(0,ry,0);dm.scale.set(s,sy||s,sz||s);dm.updateMatrix();im.setMatrixAt(k,dm.matrix)});
      im.castShadow=false;im.receiveShadow=false;im.computeBoundingSphere();S.add(im)}dm.scale.set(1,1,1);dm.rotation.set(0,0,0);MAPM.on[file]=im;if(after)after(im)}catch(e){console.warn('map',file,e)}nx()},undefined,nx)}
{const d=new T.InstancedMesh(new T.PlaneGeometry(.01,.01),mapMat(roadT),1);d.position.set(0,-30,0);d.frustumCulled=false;S.add(d)}
ribbon([[W,.035],[W+.15,.07],[W+KB-.15,.07],[W+KB,.035]],3.2,kerbM);
ribbon([[-W-KB,.035],[-W-KB+.15,.07],[-W-.15,.07],[-W,.035]],3.2,kerbM.clone());
{const chk=canvasTex(208,16,g=>{for(let y=0;y<2;y++)for(let x=0;x<26;x++){g.fillStyle=(x+y)%2?'#2a2a2a':'#f4f4f4';g.fillRect(x*8,y*8,8,8)}});
 const sl=add(new T.PlaneGeometry(2*W,1.6),mat('#fff',{map:chk,roughness:.7}),S,P[0].x,.045+EL[0],P[0].z,false);sl.rotation.set(-Math.PI/2,yawAt(0),0,'YXZ')}
// courtyard lawn with mowing stripes; shoulders at track height out to the rail, then down to the field (not on raised parts)
const grassT=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#4f8f2c';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle=i%2?'rgba(140,180,60,.28)':'rgba(40,96,30,.2)';g.fillRect(0,i*h/8,w,h/8)}
  for(let i=0;i<9000;i++){g.fillStyle=rnd()<.5?'rgba(160,210,90,.33)':'rgba(34,96,28,.25)';g.fillRect(rnd()*w,rnd()*h,1.5,3.5)}});grassT.repeat.set(160,160);
const grassM=boxMap(mat('#fff',{map:grassT,roughness:.95,envMapIntensity:.25}),1/9,true,'g');grassT.repeat.set(1,1);
const ground=add(new T.PlaneGeometry(3200,3200),grassM,S,0,-.25,0,false);ground.rotation.x=-Math.PI/2;
TXA.push(['grass_col',1,t=>{grassM.map=t;grassM.needsUpdate=true}]);
TXA.push(['roof_col',1,t=>{patM.map=t;patM.color.set('#e9f6f3');patM.metalness=.12;patM.roughness=.62;patM.needsUpdate=true}],['roof_nor',0,t=>{patM.normalMap=t;patM.normalScale.set(.9,.9);patM.needsUpdate=true}]);
{const gm=grassM;
 const outW=i=>WL[i]+2.5,ok=k=>!TUN[k]&&!ELV[k]&&!ELV[idw(k+3)];
 ribbon([[W+KB,.02],[i=>outW(i),.02],[i=>outW(i)+12,-.25,1]],10,gm,1,0,N,ok);
 ribbon([[i=>-outW(i)-12,-.25,1],[i=>-outW(i),.02],[-W-KB,.02]],10,gm,1,0,N,ok)}

// castle stone: pale sandstone blocks with mortar; copper and wood for the trim
const stoneT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d9cdb5';g.fillRect(0,0,w,h);const bh=32;for(let y=0;y<h;y+=bh){const off=(y/bh)%2?32:0;for(let x=-64;x<w;x+=64){const v=200+rnd()*35|0;g.fillStyle=`rgb(${v},${v-10},${v-28})`;g.fillRect(x+off+2,y+2,60,bh-4)}}
  for(let i=0;i<3000;i++){g.fillStyle=rnd()<.5?'rgba(120,100,80,.18)':'rgba(255,245,225,.18)';g.fillRect(rnd()*w,rnd()*h,2,2)}});
const stoneM=boxMap(mat('#fff',{map:stoneT,roughness:.86,envMapIntensity:.35}),1/4.2,false,'s'),stoneD=boxMap(mat('#fff',{map:stoneT.clone(),roughness:.9,color:'#b9ad98'}),1/3.6,false,'d');stoneD.userData.dark=true;
const copperM=mat('#c9773d',{metalness:.65,roughness:.38}),patM=boxMap(mat('#2c6470',{metalness:.25,roughness:.5}),1/4,false,'rf'),woodM=grainMat(mat('#7a5433',{roughness:.8}),1/1.1,1/1.1),ironM=mat('#3a3d44',{metalness:.6,roughness:.45});

const lightPools=[];
// v13 art pass: stone balustrades with pillars, gold lanterns and crown banners along the ground sections; crenellated parapets on raised parts
const aGoldM=mat('#d2a444',{metalness:.85,roughness:.28}),aBurgM=mat('#7d1730',{roughness:.75}),aNavyM=mat('#232b5e',{roughness:.7});
function crownPath(g,cx,cy,s){g.beginPath();g.moveTo(cx-s,cy+s*.55);g.lineTo(cx-s*1.05,cy-s*.35);g.lineTo(cx-s*.5,cy+.05*s);g.lineTo(cx,cy-s*.75);g.lineTo(cx+s*.5,cy+.05*s);g.lineTo(cx+s*1.05,cy-s*.35);g.lineTo(cx+s,cy+s*.55);g.closePath();g.fill();g.fillRect(cx-s,cy+s*.68,2*s,s*.22);for(const [dx,dy] of[[-1.05,-.35],[0,-.75],[1.05,-.35]]){g.beginPath();g.arc(cx+dx*s,cy+dy*s-s*.12,s*.14,0,7);g.fill()}}
// the Kronenring crown as a solid: body with three points, a band and three pearls (item boxes, start gantry)
function crownGeo(){const sh=new T.Shape();[[-.4,-.2],[-.47,.26],[-.22,.02],[0,.4],[.22,.02],[.47,.26],[.4,-.2]].forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const gs=[new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false}).translate(0,0,-.1),new T.BoxGeometry(.92,.16,.27).translate(0,-.29,0)];for(const [x,y] of[[-.47,.3],[0,.45],[.47,.3]])gs.push(new T.OctahedronGeometry(.09).translate(x,y,0));
  return mergeGeometries(gs.map(q=>{const n=q.index?q.toNonIndexed():q;for(const k of Object.keys(n.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')n.deleteAttribute(k);n.clearGroups();return n}))}
const GLOWP=[];   // lantern positions: one soft glow sprite each, all in a single draw call
const bannerT=(bg,edge='#d9b25a')=>canvasTex(128,256,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(0,0,0,.28)');gr.addColorStop(.35,'rgba(255,255,255,.08)');gr.addColorStop(.7,'rgba(0,0,0,.12)');gr.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle=edge;g.lineWidth=7;g.strokeRect(7,7,w-14,h-14);g.fillStyle=edge;crownPath(g,w/2,h*.42,30)});
const banNavyT=bannerT('#232b5e'),banBurgT=bannerT('#7d1730');
// flags and banners wave a little (one shared time uniform, bent in the vertex shader)
const WAVE={value:0};function wavy(m,amp=.18){m.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.21;\n#else\nfloat ph=0.;\n#endif\ntransformed.z+=sin(uT*2.6+ph+position.y*1.7)*'+amp.toFixed(2)+'*(1.-uv.y);')};m.customProgramCacheKey=()=>'wavy'+amp;return m}
const okR=j=>!TUN[idw(j)]&&!TUN[idw(j-6)]&&!TUN[idw(j+6)]&&!ELV[idw(j)]&&!ELV[idw(j+4)]&&!ELV[idw(j-4)];
const BOf=k=>WL[idw(k)]+.45,PWr=W+KB+.7,elvR=j=>ELV[idw(j)]&&!TUN[idw(j)],UBR=i=>i>=146&&i<=226; // UBR: the straight under the bell bridge
// where the edge wall stands at index i on side s: [offset of its centre line, extra height]
const edgeAt=(i,s)=>elvR(i)?[s*(PWr+.35),.25]:okR(i)?[s*(BOf(i)+.27),0]:null;

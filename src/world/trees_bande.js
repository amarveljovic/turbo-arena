// trees: round leafy crowns in the courtyard gardens and along the outer edges (they sell the speed)
const leafT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#3a7a26';g.fillRect(0,0,w,h);for(let i=0;i<1100;i++){const x=rnd()*w,y=rnd()*h,r=5+rnd()*10;const gr=g.createRadialGradient(x-r*.3,y-r*.4,1,x,y,r);gr.addColorStop(0,'#9cd24e');gr.addColorStop(.55,'#4f9028');gr.addColorStop(1,'rgba(30,78,20,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
const leafM=rim(mat('#fff',{map:leafT,roughness:.85,envMapIntensity:.4}),'#ffd9a8',.22);
const barkM=mat('#6e4c30',{roughness:.85});
const treeSpots=[];
// v16: own Blender trees (3 kinds) and bushes (2 kinds), vertex-coloured, solid crowns (nothing flickers in the distance),
// one instanced draw per kind, wind sways from the height up with a phase from each plant's position (never in step)
const VEG={old:[],bush:null,files:['tree_a','tree_b','tree_c','bush_a','bush_b'],geo:{},uT:{value:0}};
function vegMat(amp){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,envMapIntensity:.35});m.onBeforeCompile=s=>{s.uniforms.uT=VEG.uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 ip=instanceMatrix[3];float ph=uT*1.6+ip.x*.13+ip.z*.11;float wv=max(0.,position.y-1.5)*'+amp+';transformed.x+=sin(ph)*wv;transformed.z+=cos(ph*.83)*wv*.6;\n#endif')};m.customProgramCacheKey=()=>'veg'+amp;return m}
// v16 tyre barrier (Blender, one 4 m module): on the outside of the real bends on ground sections, bent along the curve
// (one instance per 4 m, turned to the track), its front exactly on the wall face WF, so what you see is what you hit.
// A wall contact pushes the nearby modules back a little and they spring back (drawing only).
const BANDE={segs:[],hits:[]};
function bandeBuild(geo){const segs=[];for(let i=0;i<N;){const c=CURV[i];if(Math.abs(c)>1/170&&okR(i)&&okR(i+4)&&okR(i-4)&&!openEdge(i)){const s=Math.sign(c),o=s*(WF[i]+.36),p=at(i,o);segs.push({i,s,x:p.x,y:p.y,z:p.z,h:yawAt(i),d:0,n:NL[i]})}
    let j=i,len=0;while(len<4&&j<N-1){len+=L[j+1]-L[j];j++}i=j+(len<4?1:0)}
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,envMapIntensity:.4}),segs.length);m.receiveShadow=true;m.castShadow=true;
  BANDE.m=m;BANDE.segs=segs;segs.forEach((g,k)=>bandeSet(k));S.add(m)}
function bandeSet(k){const g=BANDE.segs[k];dm.position.set(g.x+g.n.x*g.s*g.d,g.y,g.z+g.n.z*g.s*g.d);dm.rotation.set(0,g.h,g.d*g.s*.15);dm.scale.set(1,1,1);dm.updateMatrix();BANDE.m.setMatrixAt(k,dm.matrix)}
function bandeHit(x,z,f){if(!BANDE.m)return;for(let k=0;k<BANDE.segs.length;k++){const g=BANDE.segs[k],d2=(g.x-x)**2+(g.z-z)**2;if(d2<36)g.d=Math.max(g.d,.28*f*(1-Math.sqrt(d2)/6))}}
function bandeTick(dt){if(!BANDE.m)return;let ch=false;for(let k=0;k<BANDE.segs.length;k++){const g=BANDE.segs[k];if(g.d>0){g.d=Math.max(0,g.d-dt*.9);bandeSet(k);ch=true}}if(ch)BANDE.m.instanceMatrix.needsUpdate=true}
function vegBuild(){if(VEG.done||VEG.files.some(f=>!VEG.geo[f]))return;VEG.done=true;const tm=vegMat('.022'),bm=vegMat('.05');
  const trees=[0,1,2].map(v=>new T.InstancedMesh(VEG.geo[VEG.files[v]],tm,treeSpots.length)),cnt=[0,0,0];
  treeSpots.forEach(([x,z,s],k)=>{const v=k%3;dm.rotation.set(0,(k*2.399)%6.283,0);dm.position.set(x,-.1,z);dm.scale.setScalar(s*1.3);dm.updateMatrix();trees[v].setMatrixAt(cnt[v]++,dm.matrix)});
  trees.forEach((m,v)=>{m.count=cnt[v];m.receiveShadow=true;S.add(m)});
  const bu=[3,4].map(v=>new T.InstancedMesh(VEG.geo[VEG.files[v]],bm,VEG.bush.length)),bc=[0,0];
  VEG.bush.forEach((mx,k)=>{const v=k%2;dm.matrix.copy(mx).decompose(dm.position,dm.quaternion,dm.scale);dm.position.y-=dm.scale.y*.75;dm.rotation.set(0,k*1.7,0);dm.scale.multiplyScalar(.85);dm.updateMatrix();bu[v].setMatrixAt(bc[v]++,dm.matrix)});
  bu.forEach((m,v)=>{m.count=bc[v];m.castShadow=true;S.add(m)});dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
  VEG.old.forEach(o=>{S.remove(o);o.dispose&&o.dispose()});VEG.meshes=[...trees,...bu]}


// final ramp: striped wedge with a lit lip (own design: yellow/blue chevrons)
{const rT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8e1f36';g.fillRect(0,0,w,h);g.fillStyle='#f6ecd6';for(let y=-h;y<h*2;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w/2,y-50);g.lineTo(w,y);g.lineTo(w,y+26);g.lineTo(w/2,y-24);g.lineTo(0,y+26);g.closePath();g.fill()}});
 const rm=mat('#fff',{map:rT,roughness:.55,envMapIntensity:.4}),sideM=mat('#5a1424',{roughness:.6}),edgeM=glow('#fff3b0',1.6);
 for(const r of SEC.ramps){const pos=[],uv=[];const ix=[];let row=0;
  for(let d=0;d<=r.len;d++){const i=idw(r.i0+d),h=r.h*d/r.len;for(const o of[r.o0,r.o1]){const p=at(i,o,h+.05);pos.push(p.x,p.y,p.z);uv.push(o===r.o0?0:Math.max(1,(r.o1-r.o0)/4),d/r.len*1.5)}row++}
  for(let q=0;q<row-1;q++){const a=q*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const me=new T.Mesh(g,rm);me.material.side=T.DoubleSide;me.receiveShadow=true;me.castShadow=true;S.add(me);
  const e=idw(r.i0+r.len),pa=at(e,r.o0,0),pb=at(e,r.o1,0),ta=at(e,r.o0,r.h+.05),tb=at(e,r.o1,r.h+.05);
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([pa.x,pa.y,pa.z,pb.x,pb.y,pb.z,ta.x,ta.y,ta.z,tb.x,tb.y,tb.z],3));fg.setIndex([0,1,2,2,1,3]);fg.computeVertexNormals();const fm=new T.Mesh(fg,sideM);fm.material.side=T.DoubleSide;S.add(fm);
  for(const o of[r.o0,r.o1]){const sp=[];for(let d=0;d<=r.len;d++){const i=idw(r.i0+d),h=r.h*d/r.len,p0=at(i,o,0),p1=at(i,o,h+.05);sp.push(p0.x,p0.y,p0.z,p1.x,p1.y,p1.z)}const si=[];for(let q=0;q<r.len;q++){const a=q*2;si.push(a,a+2,a+1,a+1,a+2,a+3)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setIndex(si);sg.computeVertexNormals();const smm=new T.Mesh(sg,sideM);smm.material.side=T.DoubleSide;S.add(smm)}
  const lip=add(new T.BoxGeometry(r.o1-r.o0+.1,.22,.42),edgeM,S,0,0,0,false);lip.position.copy(at(e,(r.o0+r.o1)/2,r.h+.06));lip.rotation.y=yawAt(e);
  // Phase 0 (grid 11): clean joint to the asphalt (dark rubber sill with a yellow edge) and a striped take-off edge under the glowing lip
  {const sT=canvasTex(128,16,(q,w,hh)=>{for(let x=0;x<w;x+=16){q.fillStyle=(x/16)%2?'#1b2a4a':'#ffd23a';q.fillRect(x,0,16,hh)}});sT.wrapS=T.RepeatWrapping;sT.repeat.set(Math.round((r.o1-r.o0)/1.2),1);
   const sill=add(new T.BoxGeometry(r.o1-r.o0+.2,.06,.9),mat('#2a2a30',{roughness:.9}),S,0,0,0,false);sill.position.copy(at(r.i0,(r.o0+r.o1)/2,.04));sill.rotation.y=yawAt(r.i0);
   const se=add(new T.PlaneGeometry(r.o1-r.o0+.2,.22),mat('#fff',{map:sT,roughness:.6}),S,0,0,0,false);se.position.copy(at(r.i0-1,(r.o0+r.o1)/2,.075));se.rotation.set(-Math.PI/2,0,0);se.rotation.y=0;se.quaternion.setFromEuler(new T.Euler(-Math.PI/2,0,-yawAt(r.i0)+Math.PI,'YXZ'));
   const fT=sT.clone();fT.needsUpdate=true;const face=add(new T.PlaneGeometry(r.o1-r.o0,r.h*.9),mat('#fff',{map:fT,roughness:.6,side:T.DoubleSide}),S,0,0,0,false);face.position.copy(at(e+.4,(r.o0+r.o1)/2,r.h*.47));face.rotation.y=yawAt(e)}
  for(const o of[r.o0-.6,r.o1+.6]){const fp=at(e,o,0);add(new T.CylinderGeometry(.06,.06,3.2,6),mat('#eeeeee'),S,fp.x,fp.y+1.6,fp.z);const fl=add(new T.PlaneGeometry(1.1,.7),mat('#ffd23a',{side:T.DoubleSide,emissive:'#ffb000',emissiveIntensity:.35}),S,fp.x,fp.y+2.85,fp.z,false);fl.rotation.y=yawAt(e)+Math.PI/2}}}

// boost pads: glowing orange/gold chevron plates (own design), clearly brighter than the asphalt
const padT=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#ff6408';g.fillRect(0,0,w,h);g.fillStyle='#fff1a8';for(let y=8;y<h;y+=64){g.beginPath();g.moveTo(10,y+40);g.lineTo(w/2,y);g.lineTo(w-10,y+40);g.lineTo(w-10,y+58);g.lineTo(w/2,y+18);g.lineTo(10,y+58);g.closePath();g.fill()}
  g.strokeStyle='#fff1a8';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8)});padT.wrapT=T.RepeatWrapping;
const padM=mat('#fff',{map:padT,emissive:'#ff5a00',emissiveMap:padT,emissiveIntensity:.75,roughness:.4,envMapIntensity:.2});
for(const pd of SEC.pads){const m=add(new T.PlaneGeometry(pd.w||3.2,6.2),padM,S,0,0,0,false);const p=at(pd.i,pd.o,.06+rampH(pd.i,pd.o));m.position.copy(p);m.rotation.set(-Math.PI/2,yawAt(pd.i),0,'YXZ');pd.m=m;pd.p=p}

// every lantern gets a soft warm halo (points with the soft disc texture: one draw call for all of them)
kitFlush();
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(GLOWP,3));const pm=new T.PointsMaterial({map:softT,color:'#ffc27a',size:3.4,sizeAttenuation:true,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});
 const pts=new T.Points(g,pm);pts.frustumCulled=false;pts.renderOrder=3;S.add(pts)}
// soft light islands (floodlights, workshop lamps): additive discs on the asphalt
{const geos=[];for(const [x,y,z,s] of lightPools){const g=new T.PlaneGeometry(s,s);g.rotateX(-Math.PI/2);g.translate(x,y,z);geos.push(g)}
 const cool=[],warm=[];lightPools.forEach((l,k)=>(l[4]==='#ffb45a'?warm:cool).push(geos[k]));
 for(const [list,c,o] of[[cool,'#9fb8ff',.32],[warm,'#ffb45a',.55]])if(list.length){const m=new T.Mesh(mergeGeometries(list),new T.MeshBasicMaterial({map:softT,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.renderOrder=2;S.add(m)}}

// the castle: perimeter wall with towers, a big keep in the infield, far hills in the dusk
const CX=-40,CZ=30;
{const RW=360,segN=36,wallG=new T.InstancedMesh(new T.BoxGeometry(1,1,1),stoneD,segN),merl=new T.InstancedMesh(new T.BoxGeometry(1.4,1.3,1.2),stoneM,segN*14);let m=0;
 for(let k=0;k<segN;k++){const a0=k/segN*Math.PI*2,a1=(k+1)/segN*Math.PI*2,x0=CX+Math.cos(a0)*RW,z0=CZ+Math.sin(a0)*RW*.85,x1=CX+Math.cos(a1)*RW,z1=CZ+Math.sin(a1)*RW*.85,len=Math.hypot(x1-x0,z1-z0),yw=Math.atan2(x1-x0,z1-z0);
  dm.position.set((x0+x1)/2,9,(z0+z1)/2);dm.rotation.set(0,yw,0);dm.scale.set(4,18.5,len+.5);dm.updateMatrix();wallG.setMatrixAt(k,dm.matrix);
  for(let q=0;q<14;q++){const f=(q+.5)/14;dm.position.set(x0+(x1-x0)*f,18.6,z0+(z1-z0)*f);dm.scale.set(1,1,1);dm.updateMatrix();merl.setMatrixAt(m++,dm.matrix)}}
 dm.scale.set(1,1,1);S.add(wallG,merl);
 // keep: a tall square tower with lit windows, seen from most of the lap
 const KX=-118,KZ=40,g=new T.Group();g.position.set(KX,0,KZ);S.add(g);CASTLE.keep=g;FREE.push([KX,KZ,20]);
 add(new T.BoxGeometry(18,40,18),stoneM,g,0,20,0);add(new T.ConeGeometry(15,14,4),patM,g,0,47,0).rotation.y=Math.PI/4;
 const winM=glow('#ffc070',1.8);for(let y=8;y<38;y+=7)for(const [x,z,ry] of[[0,9.05,0],[9.05,0,Math.PI/2],[0,-9.05,0],[-9.05,0,Math.PI/2]])for(const o of[-4,4]){const w=add(new T.PlaneGeometry(1.6,2.6),winM,g,x+(z?o:0),y,z+(x?o:0),false);w.rotation.y=ry}
 for(const [x,z] of[[9,9],[-9,9],[9,-9],[-9,-9]]){add(new T.CylinderGeometry(2.2,2.2,44,10),stoneM,g,x,22,z);add(new T.ConeGeometry(2.8,5,10),patM,g,x,46.5,z,false)}
 const fl=add(new T.PlaneGeometry(6,3.6),mat('#c9473d',{side:T.DoubleSide,emissive:'#5a1010',emissiveIntensity:.4}),g,3,60,0,false);add(new T.CylinderGeometry(.15,.15,8,6),ironM,g,0,57,0);KEEPFLAG.push(fl)}
{const hl=add(new T.SphereGeometry(400,32,6,0,6.283,0,.24),grassM,S,-46,-390,400,false);hl.scale.set(1.35,1,.95);FREE.push([-46,400,125])}
// far hills: dark, layered silhouettes
{const hm=[mat('#3f4f6e',{roughness:1}),mat('#4d5c78',{roughness:1}),mat('#36435e',{roughness:1})];for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=760+rnd()*120,h=add(new T.SphereGeometry(110+rnd()*70,20,12),hm[i%3],S,CX+Math.cos(a)*r,-30,CZ+Math.sin(a)*r,false);h.scale.y=.45+rnd()*.35}}

// v17: a paler second ring of hills far behind (no fog: it is the haze), so the landscape has three depths
{const gs=[],cc=[new T.Color('#b99bc6'),new T.Color('#c9a6c4')];for(let i=0;i<20;i++){const a=i/20*Math.PI*2+.13,r=1080+rnd4()*90,q=new T.SphereGeometry(150+rnd4()*110,14,8,0,6.283,0,1.7);q.scale(1.5,.4+rnd4()*.45,1);q.translate(CX+Math.cos(a)*r,-40,CZ+Math.sin(a)*r);
  const n=q.attributes.position.count,ca=new Float32Array(n*3);for(let k=0;k<n;k++){ca[k*3]=cc[i%2].r;ca[k*3+1]=cc[i%2].g;ca[k*3+2]=cc[i%2].b}q.setAttribute('color',new T.BufferAttribute(ca,3));gs.push(q)}
 const hm=new T.Mesh(mergeGeometries(gs),new T.MeshBasicMaterial({vertexColors:true,fog:false}));hm.frustumCulled=false;S.add(hm);MAPM.hills=hm}
// castle skyline (v17): groups of Meshy towers, curtain walls and a gatehouse around the course, so every view has the castle
// behind it. Each group is its own instanced draw per model (culled when out of view); reduced models, no shadows.
{const GR=[];
 const castle=(cx,cz,rot,sc,keep=true)=>{const c=Math.cos(rot),s=Math.sin(rot),W2=(x,z)=>[cx+(x*c+z*s)*sc,cz+(-x*s+z*c)*sc],g={tw:[],wl:[],gt:[]};GR.push(g);
   const tower=(x,z,hh)=>{const [X,Z]=W2(x,z);g.tw.push([X,-.4,Z,rot+x*.7+z,hh*sc/20])};
   const wall=(x0,z0,x1,z1)=>{const len=Math.hypot(x1-x0,z1-z0)*sc,n=Math.max(1,Math.round(len/28)),yw=rot+Math.atan2(-(z1-z0),x1-x0);
     for(let k=0;k<n;k++){const f=(k+.5)/n,[X,Z]=W2(x0+(x1-x0)*f,z0+(z1-z0)*f);g.wl.push([X,-.4,Z,yw,len/n/9.7,3.1*sc,2.6*sc])}};
   // the gatehouse stands in the side that faces the course
   const vx=CX-cx,vz=CZ-cz,lx=vx*c-vz*s,lz=vx*s+vz*c,alongX=Math.abs(lz)>Math.abs(lx),sg=Math.sign(alongX?lz:lx)||1;
   {const [X,Z]=W2(alongX?0:sg*22,alongX?sg*15:0);g.gt.push([X,-.4,Z,rot+(alongX?(sg>0?0:Math.PI):sg*Math.PI/2),2.05*sc])}
   for(const [x0,z0,x1,z1,ax,sd] of[[-22,-15,22,-15,1,-1],[22,-15,22,15,0,1],[22,15,-22,15,1,1],[-22,15,-22,-15,0,-1]]){
     if(!!ax===alongX&&sd===sg){if(ax){wall(x0,z0,x0+(x1-x0)*.19,z0);wall(x1-(x1-x0)*.19,z1,x1,z1)}}else wall(x0,z0,x1,z1)}
   if(keep){tower(0,0,52);tower(7,-6,36)}
   tower(-22,-15,33);tower(22,-15,30);tower(-22,15,27);tower(22,15,37);FREE.push([cx,cz,34*sc])};
 castle(-205,262,-.5,1.3);castle(-268,14,1.2,1.35);castle(212,42,-.9,1.3);castle(-16,-252,.4,1.45);castle(158,214,.9,1.1);castle(150,-175,2.2,1.15);
 FREE.push([-118,40,34]);
 mapAdd('castle_tower_m',GR.map(g=>g.tw));mapAdd('castle_wall_m',GR.map(g=>g.wl));mapAdd('castle_gatehouse_m',GR.map(g=>g.gt));
 mapAdd('castle_tower',NEART);
 // far towers on the outer wall and a few lone ones in the park
 const far=[];for(let k=0;k<8;k++){const a=k/8*Math.PI*2+.2;far.push([CX+Math.cos(a)*360,-.4,CZ+Math.sin(a)*360*.85,a,2.7])}
 for(const [x,z,r,hh] of[[-150,-80,6,26],[-160,120,7,30],[230,-120,6,24],[240,150,7,28],[60,-200,6,22],[90,260,7,26]])if(freeOk(x,z,10)){far.push([x,-.4,z,x,hh/20*1.55]);FREE.push([x,z,r+3])}
 mapAdd('castle_tower_f',far)}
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

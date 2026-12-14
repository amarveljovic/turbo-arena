// ---------- item boxes: three rows of seven across the road, own crystal-star symbol ----------
const boxT=canvasTex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff9dba');gr.addColorStop(.45,'#ffe2a6');gr.addColorStop(1,'#b79cff');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const rg=g.createRadialGradient(w*.5,h*.5,10,w*.5,h*.5,w*.6);rg.addColorStop(0,'rgba(255,246,214,.55)');rg.addColorStop(1,'rgba(255,246,214,0)');g.fillStyle=rg;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.beginPath();g.moveTo(26,70);g.lineTo(70,26);g.moveTo(26,118);g.lineTo(118,26);g.moveTo(w-30,h-84);g.lineTo(w-84,h-30);g.stroke();
  g.fillStyle='rgba(255,255,255,.85)';for(const [x,y,r] of[[200,52,5],[58,196,4],[214,180,3]]){g.beginPath();g.moveTo(x,y-r*2.4);g.lineTo(x+r*.6,y-r*.6);g.lineTo(x+r*2.4,y);g.lineTo(x+r*.6,y+r*.6);g.lineTo(x,y+r*2.4);g.lineTo(x-r*.6,y+r*.6);g.lineTo(x-r*2.4,y);g.lineTo(x-r*.6,y-r*.6);g.closePath();g.fill()}});
const boxM=new T.MeshPhysicalMaterial({map:boxT,emissive:'#ffffff',emissiveMap:boxT,emissiveIntensity:.24,roughness:.08,metalness:0,transmission:0,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
const boxG=RB(1.36,1.36,1.36,.2,1);boxM.flatShading=true;boxM.color.set('#ffe9dc');boxM.opacity=.36;boxM.emissiveIntensity=.17;
// gold frame along the twelve edges with a pearl on every corner (one merged mesh, instanced)
const boxFG=(()=>{const a=.7,gs=[];for(const s of[-1,1])for(const u of[-1,1]){gs.push(new T.BoxGeometry(2*a,.06,.06).translate(0,s*a,u*a),new T.BoxGeometry(.06,2*a,.06).translate(s*a,0,u*a),new T.BoxGeometry(.06,.06,2*a).translate(s*a,u*a,0));for(const w of[-1,1])gs.push(new T.OctahedronGeometry(.11,1).translate(s*a,u*a,w*a))}return mergeGeometries(gs.map(q=>{const n=q.index?q.toNonIndexed():q;n.deleteAttribute('uv');return n}))})();
const boxFM=mat('#e2b64e',{metalness:.9,roughness:.24,emissive:'#7a4a08',emissiveIntensity:.5});
// inner core: our crystal star, solid and bright so it reads against sky and dark walls alike
// the sign inside the crystal cube is the Kronenring crown: a gold crown with three pearls on a band
const coreG=crownGeo().scale(1.05,1.05,1.25);
const coreM=mat('#ffc400',{emissive:'#e08400',emissiveIntensity:1.15,roughness:.3,metalness:.3});
const coreO=mat('#7d1730',{roughness:.5,emissive:'#3a0a14',emissiveIntensity:.4});
const ROWS=[420,1092,1880], BOX_O=[-9,-6,-3,0,3,6,9], BOXO={420:[2.5,5.5,8.5,11.2]}, BOX_APPEAR=1.2, BOX_BACK=.3, BOX_R2=5.2;   // v24.7: box is back after .3 s (was 1.0), pick-up radius 2.3 m (was 1.6)
const BOX_DBL={420:[5.5]},BOX_DBL_O=[-6,6]; // stacked pairs: lane offsets whose box has a twin 1.55 m above (one pickup = two items)
const boxes=[];ROWS.forEach(i=>(BOXO[i]||BOX_O).forEach(o=>{const m=new T.Object3D();const c=new T.Object3D();m.add(c);const co=new T.Object3D();co.scale.setScalar(1.14);co.position.z=-.03;m.add(co);m.userData.core=c;m.userData.coreO=co;const p=at(i,o,1.3+rampH(i,o));m.position.copy(p);m.scale.setScalar(.01);const pb={m,i,o,p,t:0,ph:Math.random()*6,glint:0};boxes.push(pb);
 if((BOX_DBL[i]||BOX_DBL_O).includes(o)){pb.dbl=true;const m2=m.clone(false);m2.userData={};const c2=new T.Object3D();m2.add(c2);const co2=new T.Object3D();co2.scale.setScalar(1.14);co2.position.z=-.03;m2.add(co2);m2.userData.core=c2;m2.userData.coreO=co2;const p2=p.clone();p2.y+=1.55;m2.position.copy(p2);m2.scale.setScalar(.01);boxes.push({m:m2,i,o,p:p2,t:0,ph:Math.random()*6,glint:0,tw:pb})}}));
const boxI={sh:new T.InstancedMesh(boxG,boxM,boxes.length),fr:new T.InstancedMesh(boxFG,boxFM,boxes.length),c:new T.InstancedMesh(coreG,coreM,boxes.length),co:new T.InstancedMesh(coreG,coreO,boxes.length)};boxI.sh.renderOrder=3;for(const k in boxI){boxI[k].frustumCulled=false;S.add(boxI[k])}
function boxSync(){for(let k=0;k<boxes.length;k++){const m=boxes[k].m;m.updateMatrixWorld(true);boxI.sh.setMatrixAt(k,m.matrixWorld);boxI.fr.setMatrixAt(k,m.matrixWorld);boxI.c.setMatrixAt(k,m.userData.core.matrixWorld);boxI.co.setMatrixAt(k,m.userData.coreO.matrixWorld)}for(const k in boxI)boxI[k].instanceMatrix.needsUpdate=true}


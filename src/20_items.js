// ---------- items: own names, shapes and icons (the 14 items) ----------
const ITEMS={
 turbo:{n:'Turbo-Kapsel',svg:'<g transform="rotate(-38 12 12)"><path d="M8.4 19.4l1.3 3.6 2.3-2.4 2.3 2.4 1.3-3.6z" fill="#ffb020" stroke="#1b2a4a" stroke-width="1.2" stroke-linejoin="round"/><rect x="6.5" y="2" width="11" height="18" rx="5.5" fill="#1fc6b4" stroke="#1b2a4a" stroke-width="1.6"/><path d="M6.6 10.6l2.7-2 2.7 2 2.7-2 2.7 2v3l-2.7-2-2.7 2-2.7-2-2.7 2z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1" stroke-linejoin="round"/><path d="M9.2 5.4c.6-1 1.6-1.5 2.8-1.5" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/></g>'},
 oil:{n:'Ölklecks',svg:'<path d="M3 16c0-3 4-4 6-3 1-3 6-4 8-1 3 0 5 2 4 4-1 3-5 3-8 3-4 1-10 1-10-3z" fill="#4a2a6e" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="9" cy="15" rx="2.6" ry="1" fill="#c89cff" opacity=".8"/><path d="M15 3c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#6a3d9a" stroke="#1b2a4a" stroke-width="1.4"/>'},
 mine:{n:'Bombe',svg:'<circle cx="11" cy="14" r="7.5" fill="#23252e" stroke="#1b2a4a" stroke-width="1.6"/><rect x="8" y="5.5" width="6" height="3" rx="1" fill="#ffc21a" stroke="#1b2a4a" stroke-width="1.2"/><path d="M14 6c2-3 4-2 5-4" stroke="#ff5a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="19.5" cy="2.5" r="1.8" fill="#ffd23a"/>'},
 drone:{n:'Jäger-Drohne',svg:'<path d="M5 7l14 10M19 7L5 17" stroke="#1b2a4a" stroke-width="2.2"/><g fill="#7fd0ff" stroke="#1b2a4a" stroke-width="1.3"><ellipse cx="5" cy="7" rx="3.3" ry="1.4"/><ellipse cx="19" cy="7" rx="3.3" ry="1.4"/><ellipse cx="5" cy="17" rx="3.3" ry="1.4"/><ellipse cx="19" cy="17" rx="3.3" ry="1.4"/></g><circle cx="12" cy="12" r="4.6" fill="#1f6fff" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="12" cy="12" r="1.9" fill="#fff"/><circle cx="12" cy="12" r=".9" fill="#ff3b30"/>'},
 hammer:{n:'Gewitterhammer',svg:'<path d="M11 10l3 3-7.5 8-3-3z" fill="#8a5a34" stroke="#1b2a4a" stroke-width="1.5"/><path d="M8 4l7-2 7 7-2 7-4-1 1-4-3-3-4 1z" fill="#9aa3b3" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 4l-1 3 2 0-1 3M18 8l-2 2 1 1-2 2" stroke="#ffe14a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'},
 comet:{n:'Rakete',svg:'<path d="M2 20l6-10 3 3z" fill="#ffb020"/><path d="M4 21l3-6 2 2z" fill="#ff3b30"/><path d="M9 15c0-6 5-11 12-12-1 7-6 12-12 12z" fill="#f4f6ff" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="15.5" cy="8.5" r="2" fill="#3ab0ff" stroke="#1b2a4a" stroke-width="1.2"/><path d="M9 15l-2-3 3-1M9 15l3 2 1-3" fill="#ff5fa2" stroke="#1b2a4a" stroke-width="1"/>'},
 gball:{n:'Ringkugel',svg:'<circle cx="12" cy="12" r="8.5" fill="#35c75a" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="10.5" ry="3.4" fill="none" stroke="#f4fff0" stroke-width="2.2"/><ellipse cx="12" cy="12" rx="10.5" ry="3.4" fill="none" stroke="#1b2a4a" stroke-width=".8" opacity=".5"/><circle cx="9" cy="8" r="2" fill="#fff" opacity=".7"/>'},
 rball:{n:'Spürkugel',svg:'<circle cx="12" cy="12" r="8.5" fill="#ee3b3b" stroke="#1b2a4a" stroke-width="1.6"/><path d="M6 9l4 3-4 3M11 9l4 3-4 3" fill="none" stroke="#fff3e0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="17.5" cy="12" r="1.6" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1"/>'},
 turbo3:{n:'Dreifach-Turbo-Kapsel',svg:'<g stroke="#1b2a4a" stroke-width="1.2"><rect x="2" y="8" width="6" height="12" rx="3" fill="#1fc6b4"/><rect x="9" y="3" width="6" height="12" rx="3" fill="#1fc6b4"/><rect x="16" y="8" width="6" height="12" rx="3" fill="#1fc6b4"/></g><path d="M3 13h4M10 8h4M17 13h4" stroke="#ffd23a" stroke-width="1.6"/><text x="12" y="23" font-size="7" text-anchor="middle" fill="#fff" stroke="#1b2a4a" stroke-width=".6" font-family="sans-serif" font-weight="900">3</text>'},
 double:{n:'Doppel-Ich',svg:'<circle cx="9" cy="8" r="4" fill="#7b3cff" stroke="#1b2a4a" stroke-width="1.4"/><path d="M3 21c0-5 3-8 6-8s6 3 6 8z" fill="#7b3cff" stroke="#1b2a4a" stroke-width="1.4"/><g opacity=".75"><circle cx="16" cy="8" r="4" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1.5 1"/><path d="M10 21c0-5 3-8 6-8s6 3 6 8z" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1.5 1"/></g>'},
 fakebox:{n:'Falsche Krone-Box',svg:'<rect x="3" y="5" width="18" height="16" rx="3" fill="#a9dcff" stroke="#1b2a4a" stroke-width="1.6"/><g transform="rotate(-18 12 12)"><path d="M7 15l-.6-6 3 2.4L12 7l2.6 4.4 3-2.4-.6 6z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1.1" stroke-linejoin="round"/></g><text x="19" y="8" font-size="7" fill="#ff3b30" font-weight="900" font-family="sans-serif">?</text>'},
 beetle:{n:'Spiegelkäfer',svg:'<ellipse cx="12" cy="14" rx="6" ry="7" fill="#2a8f86" stroke="#1b2a4a" stroke-width="1.5"/><path d="M12 7v14" stroke="#1b2a4a" stroke-width="1.2"/><path d="M6 11L1.5 7.5 5 14zM18 11l4.5-3.5L19 14z" fill="#e8f6ff" stroke="#1b2a4a" stroke-width="1"/><circle cx="12" cy="6" r="2.6" fill="#1b2a4a"/><circle cx="11" cy="5.4" r=".7" fill="#fff"/><path d="M9 4L7 1.5M15 4l2-2.5" stroke="#1b2a4a" stroke-width="1"/>'},
 hook:{n:'Greifarm',svg:'<path d="M3 21C8 16 9 11 13 9" stroke="#7fffd0" stroke-width="2" fill="none" stroke-dasharray="2 1.4"/><path d="M13 9l2-5 4 2-1.6 3.4M15 4c3-1 6 1 5.6 4.4" stroke="#1b2a4a" stroke-width="1.4" fill="#9aa3b3"/><path d="M12.4 9.4a3.8 3.8 0 0 0 6.6 1.4" stroke="#ee3b3b" stroke-width="2.6" fill="none" stroke-linecap="round"/>'},
 curse:{n:'Königsfluch',svg:'<path d="M3 18l-1-11 5.5 4.5L12 4l4.5 7.5L22 7l-1 11z" fill="#ffc21a" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="17" width="18" height="4" rx="1" fill="#e09a00" stroke="#1b2a4a" stroke-width="1.3"/><circle cx="12" cy="13" r="2" fill="#b34dff" stroke="#1b2a4a" stroke-width=".9"/><path d="M5 2.5l1 2M19 2.5l-1 2M12 .5v2" stroke="#b34dff" stroke-width="1.5" stroke-linecap="round"/>'},
 weather:{n:'Wetterumschwung',svg:'<rect x="4" y="3" width="16" height="19" rx="4" fill="#dff3ff" fill-opacity=".7" stroke="#1b2a4a" stroke-width="1.5"/><path d="M7 11a3 3 0 0 1 3-3 4 4 0 0 1 7.4 1.2A2.4 2.4 0 0 1 17 14H8a2.6 2.6 0 0 1-1-3z" fill="#5b6273" stroke="#1b2a4a" stroke-width="1"/><path d="M9 16l-1 3M12.5 16l-1 3M16 16l-1 3" stroke="#3a9bff" stroke-width="1.5" stroke-linecap="round"/><path d="M13 12.5l-1.4 2h1.6l-1 2" stroke="#ffe14a" stroke-width="1.1" fill="none"/>'}};
const IKEYS=Object.keys(ITEMS);
const icon=k=>k?`<svg viewBox="0 0 24 24">${ITEMS[k].svg}</svg>`:'';
// v20: 14 fixed items (ITEMS.md; Turbo-Kapsel has a single and a 3-charge form). Group: T tempo, V defence, N trap, A attack, S super-rare.
// Weights per place band 1-2 / 3-5 / 6-7 / 8-12 (percent, ITEMS.md table, every band sums to 100).
const IG={turbo:'T',turbo3:'T',comet:'T',hammer:'V',double:'V',oil:'N',mine:'N',fakebox:'N',beetle:'A',gball:'A',rball:'A',drone:'A',hook:'A',curse:'S',weather:'S'};
const WT={turbo:[22,19,18,14],turbo3:[0,3,7,12],comet:[0,0,4,14],hammer:[20,10,4,0],double:[0,10,6,3],oil:[14,9,5,0],mine:[12,8,5,2],fakebox:[12,7,3,0],
 beetle:[8,8,8,6],gball:[12,12,8,4],rball:[0,9,11,10],drone:[0,0,7,9],hook:[0,5,6,10],curse:[0,0,4,9],weather:[0,0,4,7]};
// these five hang behind the kart right after pickup (while in the front slot) and absorb one hit from behind until used
const HAM_R=7, NOUSE1=['hook','rball','beetle'];   // hammer slam radius; items 1st place cannot use (nobody ahead) are discarded at the next item box
const HANG=['gball','rball','oil','mine','fakebox'],HANGV=[...HANG,'hook'];   // HANGV = what is drawn on the kart rear; only HANG blocks hits (the Greifarm sits there but does not block)
const band=p=>p<=2?0:p<=5?1:p<=7?2:3;
// box draw: weights of the place band. No duplicate of a held item (single and 3er Turbo-Kapsel count as one), no super-rare while
// one is held or in play (one at a time, 20 s pause after it ends)
const fam=k=>k==='turbo3'?'turbo':k;
function drawItem(place,held=[],rnd=Math.random,real=place,gap=0,lap=2){if(place>=6&&!(RACE.droneN|0)&&lap>=2&&!held.some(k=>k&&fam(k)===fam('drone')))return 'drone';const b=band(place),hf=held.filter(Boolean).map(fam),srOk=!(RACE.srBusy>0)&&!held.some(k=>k&&IG[k]==='S');
  let tot=0;const w=[];for(const k of IKEYS){let x=WT[k][b];if(k==='comet')x=real>=7&&lap>=2?(real-6)*.9*(.25+Math.min(gap/200,1.5)*1.1):0;   // v24.3 Rakete: only real places 7-12, rarest at 7, more likely the further back and the bigger the gap to the leader
    if(x>0&&!(k==='beetle'&&place===1)&&!(k==='drone'&&(place<6||(RACE.droneN|0)>=(RACE.droneMax||2)||(lap<2&&gap<250)))&&!hf.includes(fam(k))&&!(IG[k]==='S'&&!srOk)){w.push([k,x]);tot+=x}}
  if(!tot)return 'turbo';let x=rnd()*tot;for(const [k,v] of w){x-=v;if(x<=0)return k}return w[w.length-1][0]}
// homing projectiles: a fixed, learnable final approach. HW = hammer window before impact
const PRJ={drone:{fin:3,hw:.9,rad:7,coins:5,name:'Jäger-Drohne',col:'#3a8bff'},rball:{fin:.5,hw:.25,name:'Spürkugel',col:'#ff4a3a'},beetle:{fin:1,hw:0,name:'Spiegelkäfer'},hook:{fin:.6,hw:0,name:'Greifarm'},curse:{fin:.3,hw:0,name:'Königsfluch'}};
const HWIN=PRJ.drone.hw, DUR={slip:.8,mine:2,drone:1.2,tumble:1.2,ball:1.2};   // v21.2 hit levels: light .8 s, medium 1.2 s, heavy 2 s (ITEMS.md)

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

// ---------- shared meshes for item effects ----------
const fxM={oil:mat('#3d1f5e',{roughness:.08,metalness:.3,envMapIntensity:1.2}),oilHi:mat('#b98cff',{roughness:.1,transparent:true,opacity:.55}),
  mine:mat('#4a5060',{roughness:.35,metalness:.6}),mineTop:mat('#5b6273',{roughness:.3,metalness:.5}),mineLed:glow('#ff3b30',2),
  drone:phys('#1f6fff',{roughness:.2}),rotor:mat('#bfe6ff',{transparent:true,opacity:.6}),droneEye:glow('#ffffff',1.5),
  shard:phys('#3a8bff',{roughness:.2}),
  ham:mat('#9aa3b3',{roughness:.25,metalness:.85,flatShading:true}),hamGlow:glow('#ffe14a',2.2),wood:mat('#8a5a34',{roughness:.7}),
  wave:new T.MeshBasicMaterial({color:'#9ff3ff',transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),
  cometW:phys('#f4f6ff',{roughness:.2}),cometR:phys('#ff5fa2',{roughness:.25}),cometB:glow('#3ab0ff',1.2),flame:new T.MeshBasicMaterial({color:'#ffb020',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})};
const fxG={oil:new T.CircleGeometry(1.25,28),drop:new T.SphereGeometry(.3,12,8),mine:new T.CylinderGeometry(.55,.62,.28,6),mineTop:new T.CylinderGeometry(.35,.4,.14,6),led:new T.TorusGeometry(.4,.05,6,18),
  droneB:new T.SphereGeometry(.45,18,12),rotor:new T.CylinderGeometry(.32,.32,.03,16),arm:new T.BoxGeometry(1.5,.08,.08),shard:new T.TetrahedronGeometry(.22),wave:new T.TorusGeometry(1,.12,6,32)};
function mkMine(){const g=new T.Group();if(MSH.mine){g.add(mshFit('mine',1.5));S.add(g);return g}add(fxG.mine,fxM.mine,g,0,.14,0);add(fxG.mineTop,fxM.mineTop,g,0,.3,0);const led=add(fxG.led,fxM.mineLed.clone(),g,0,.3,0,false);led.rotation.x=Math.PI/2;g.userData.led=led;S.add(g);return g}
function mkOil(){const g=new T.Group();const a=add(fxG.oil,fxM.oil,g,0,.05,0,false);a.rotation.x=-Math.PI/2;a.scale.set(1,.8,1);const b=add(fxG.oil,fxM.oilHi,g,.3,.06,-.2,false);b.rotation.x=-Math.PI/2;b.scale.set(.35,.18,1);S.add(g);return g}
// Meshy/Blender models (assets/models/items): the code shapes stay as fallback until a file is loaded
const MSH={};
// v21 "knallig": every item model gets more saturated colours and a little self-light (looks bright even in shade)
function knall(m,sat=1.55){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float lq=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=clamp(mix(vec3(lq),diffuseColor.rgb,'+sat.toFixed(2)+')*1.1,0.,1.);}')};m.customProgramCacheKey=()=>'knall'+sat;if(m.map){m.emissive.set('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.2}m.needsUpdate=true}
function mshFit(k,size,base=true,ry=0,rx=0){const o=MSH[k].clone();o.rotation.set(rx,ry,0);o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),s=size/Math.max(sz.x,sz.y,sz.z);o.scale.setScalar(s);o.position.set(-c.x*s,(base?-bb.min.y:-c.y)*s,-c.z*s);const g=new T.Group();g.add(o);return g}
const MSH_HAND={hook:.8,comet:.91,beetle:.7,rball:.77,double:.6,curse:.7,weather:.7};
function mshLoaded(k){if(k==='worker'){critterSwap();return}if(ITEMS[k])ICQ.push(k);if(MSH_HAND[k]&&HANDMK[k])HANDMK[k]=()=>mshFit(k,MSH_HAND[k],false);if(k==='hammer')racers.forEach(r=>{const h=r.hamMesh;if(!h)return;h.children.forEach(o=>o.visible=false);h.add(mshFit('hammer',1.75))});
  else if(k==='keep'&&CASTLE.keep){const g=CASTLE.keep;g.children.forEach(o=>{if(!KEEPFLAG.includes(o)&&!(o.geometry&&o.geometry.type==='CylinderGeometry'&&o.position.y>50))o.visible=false});const m=mshFit('keep',50);m.rotation.y=Math.PI*.25;g.add(m)}
  else if(k==='bell'){const b=BELLG.userData.body;if(b){b.visible=false;const m=mshFit('bell',3.9*BELL.vs);bell18(m);m.position.copy(b.position);b.parent.add(m)}}}
// v18: the big bell on the bridge. The streamed model becomes as wide as its hit circle (lip = 2 x BELL.r), gets a light patina (own
// material, the item bell keeps its look) and a subtle crown relief on both faces that follows the curved surface.
function bell18(m){m.updateMatrixWorld(true);const inv=m.matrixWorld.clone().invert(),bb=new T.Box3().setFromObject(m).applyMatrix4(inv),sz=bb.getSize(new T.Vector3()),H=sz.y,sx=2*BELL.r*1.04/Math.max(sz.x,sz.z),sy=1.12;
  let r1=0,r2=0;const v=new T.Vector3();
  m.traverse(o=>{if(!o.isMesh)return;const M=inv.clone().multiply(o.matrixWorld),ps=o.geometry.attributes.position;
    for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i).applyMatrix4(M);const h=v.y/H,r=Math.hypot(v.x,v.z);if(h>.2&&h<.3)r1=Math.max(r1,r);else if(h>.5&&h<.6)r2=Math.max(r2,r)}
    const mm=o.material.clone();mm.onBeforeCompile=sh=>{sh.uniforms.uBM={value:M};sh.uniforms.uBH={value:H};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uBM;varying vec3 vBP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBP=(uBM*vec4(position,1.)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBH;varying vec3 vBP;\nfloat bellPat(){float h=vBP.y/uBH,a=atan(vBP.z,vBP.x),n=sin(a*7.+h*9.)*.5+sin(a*13.-h*5.3)*.3+sin(a*29.+h*17.)*.2;float lip=smoothstep(.17,.02,h),top=smoothstep(.56,.84,h),st=smoothstep(.25,.9,n*.5+.5)*smoothstep(.06,.5,h)*smoothstep(.95,.6,h);return clamp(lip*.5+top*.4+st*.3,0.,1.)*(.6+.4*(n*.5+.5));}')
        .replace('#include <map_fragment>','#include <map_fragment>\nfloat bpt=bellPat();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.72,.62),bpt*.44);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.10,.22,.19),bpt*.6);')};
    mm.customProgramCacheKey=()=>'bell18';o.material=mm});
  m.scale.set(sx,sy,sx);
  // crown relief: bent onto the cone between the two measured radii
  const yc=.4*H,rAt=y=>(r1+(r2-r1)*((y/H-.25)/.3))*sx,S=1.55,sh=new T.Shape();[[-.4,-.2],[-.47,.26],[-.22,.02],[0,.4],[.22,.02],[.47,.26],[.4,-.2]].forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const gs=[new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false}),new T.BoxGeometry(.92,.13,.06,10,1,1).translate(0,-.3,.03)];for(const [x,y] of[[-.47,.31],[0,.46],[.47,.31]])gs.push(new T.SphereGeometry(.07,8,6).scale(1,1,.6).translate(x,y,.03));
  const cg=kitMerge(gs),ps=cg.attributes.position;
  for(let i=0;i<ps.count;i++){const x=ps.getX(i)*S,y=ps.getY(i)*S,z=ps.getZ(i)*S,R=rAt(yc+y/sy)-.02+z,a=x/R;ps.setXYZ(i,R*Math.sin(a),yc*sy+y,R*Math.cos(a))}
  cg.computeVertexNormals();const cm=mat('#cf8f58',{metalness:.6,roughness:.36,emissive:'#6a3512',emissiveIntensity:.3});
  for(const ry of[0,Math.PI]){const c=new T.Mesh(cg,cm);c.rotation.y=ry;c.castShadow=false;c.userData.keep=true;m.add(c);c.scale.set(1/sx,1/sy,1/sx)}}

function mkDrone(){if(MSH.drone){const g=mshFit('drone',1.8,false);S.add(g);return g}const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(1,.6,1.2);const e=add(new T.SphereGeometry(.16,10,8),fxM.droneEye,g,0,0,.5,false);
  [[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].forEach(([x,z])=>{add(fxG.rotor,fxM.rotor,g,x,.18,z,false)});const a1=add(fxG.arm,fxM.drone,g,0,.1,0);a1.rotation.y=Math.PI/4;const a2=add(fxG.arm,fxM.drone,g,0,.1,0);a2.rotation.y=-Math.PI/4;S.add(g);return g}
function mkHammer(){const g=new T.Group();add(new T.CylinderGeometry(.06,.07,1.3,8),fxM.wood,g,0,.65,0);const h=add(new T.BoxGeometry(.75,.42,.42),fxM.ham,g,0,1.35,0);
  [[0,.22,.6,.03],[.2,.05,.03,.35],[-.2,-.05,.03,.35]].forEach(([x,y,w,hh])=>add(new T.BoxGeometry(w,hh,.44),fxM.hamGlow,g,x,1.35+y,0,false));g.visible=false;return g}
function mkComet(){const g=new T.Group();const b=add(new T.CapsuleGeometry(.95,2.4,12,24),fxM.cometW,g,0,1.25,0);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.95,1.3,24),fxM.cometR,g,0,1.25,2.35).rotation.x=Math.PI/2;
  add(new T.TorusGeometry(.97,.12,8,28),fxM.cometR,g,0,1.25,-.4);add(new T.SphereGeometry(.4,16,10),fxM.cometB,g,0,1.7,1.2).scale.set(1,.7,1.2);
  [0,1,2,3].forEach(k=>{const f=add(RB(.12,1,.9,.05,2),fxM.cometR,g,0,1.25,-1.4);f.rotation.z=k*Math.PI/2;f.position.x=Math.sin(k*Math.PI/2)*.9;f.position.y=1.25+Math.cos(k*Math.PI/2)*.9});
  const fl=add(new T.ConeGeometry(.42,2.4,16),fxM.flame,g,0,1.25,-3.1,false);fl.rotation.x=-Math.PI/2;g.userData.fl=fl;if(MSH.comet){g.children.forEach(o=>{if(o!==fl)o.visible=false});const m=mshFit('comet',4.2,false,Math.PI/2);m.position.y=1.25;g.add(m)}g.visible=false;S.add(g);return g}


// ---------- new item meshes: Turbo-Kapsel, balls; small hand models of every item ----------
const capT=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#1fc6b4';g.fillRect(0,0,w,h);g.strokeStyle='#ffd23a';g.lineWidth=12;g.lineJoin='round';g.beginPath();for(let x=-20;x<=w+20;x+=32)g.lineTo(x,h*.55+((x/32|0)%2?-16:16));g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(w*.3,h*.2,40,12,0,0,7);g.fill()});
const gT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#35c75a';g.fillRect(0,0,w,h);g.fillStyle='#2aa24a';for(let i=0;i<10;i++){g.beginPath();g.arc(rnd()*w,rnd()*h,4+rnd()*5,0,7);g.fill()}});
const rT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#ee3b3b';g.fillRect(0,0,w,h);g.strokeStyle='#fff3e0';g.lineWidth=7;g.lineJoin='round';for(let x=8;x<w;x+=32){g.beginPath();g.moveTo(x,10);g.lineTo(x+16,h/2);g.lineTo(x,h-10);g.stroke()}});
Object.assign(fxM,{cap:rim(phys('#fff',{map:capT,roughness:.3}),'#d8fff8',.3),stem:mat('#fff4dc',{roughness:.6}),eye:mat('#1b2a4a',{roughness:.4}),
  gball:phys('#fff',{map:gT,roughness:.18}),ring:glow('#f4fff0',1.3),rball:phys('#fff',{map:rT,roughness:.18}),rfin:mat('#fff3e0',{roughness:.4}),
  prism:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transmission:0,iridescence:1,iridescenceIOR:1.6,clearcoat:1,emissive:'#7fd8ff',emissiveIntensity:.35}),
  jar:mat('#e9e2ff',{roughness:.3,transparent:true,opacity:.85}),bolt:glow('#ffe14a',1.6),glove:mat('#ffffff',{roughness:.5})});
Object.assign(fxG,{ball:new T.SphereGeometry(.5,24,16),ring:new T.TorusGeometry(.62,.06,8,32),fin:new T.ConeGeometry(.16,.4,4)});
// Turbo-Kapsel: teal booster capsule with the gold zigzag band, a small nozzle and a flame
function mkCaps(s=1){const g=new T.Group(),q=new T.Group();g.add(q);if(MSH.turbo){q.add(mshFit('turbo',1.3*s));q.rotation.z=-.45;return g}add(new T.CapsuleGeometry(.2*s,.34*s,6,16),fxM.cap,q,0,.44*s,0);
  add(new T.CylinderGeometry(.11*s,.16*s,.1*s,12),fxM.stem,q,0,.1*s,0);const f=add(new T.ConeGeometry(.09*s,.24*s,10),fxM.bolt,q,0,-.06*s,0,false);f.rotation.x=Math.PI;q.rotation.z=-.45;q.position.y=.02*s;return g}
function mkBall(type,s=1){const g=new T.Group();if(type==='rball'&&MSH.rball){const m=mshFit('rball',1.6*s,false);g.add(m);g.userData.ball=m;return g}if(type==='gball'&&MSH.gball){const m=mshFit('gball',1.75*s,false);g.add(m);g.userData.ball=m;return g}const b=add(fxG.ball,type==='gball'?fxM.gball:fxM.rball,g);b.scale.setScalar(s);
  if(type==='gball'){const r=add(fxG.ring,fxM.ring,g,0,0,0,false);r.rotation.x=Math.PI/2;r.scale.setScalar(s);g.userData.spin=r}
  else{[-1,1].forEach(k=>{const f=add(fxG.fin,fxM.rfin,g,k*.42*s,0,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)});const f=add(fxG.fin,fxM.rfin,g,0,.42*s,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)}
  g.userData.ball=b;return g}
// small 3D models in the rider's hand (about hand size); world-sized meshes are made separately
const HANDMK={
 turbo:()=>mkCaps(.7),
 oil:()=>{if(MSH.oil)return mshFit('oil',.5,false);const g=new T.Group();add(new T.CylinderGeometry(.13,.16,.34,14),fxM.jar,g,0,.05,0);add(new T.SphereGeometry(.11,12,8),fxM.oil,g,0,.02,0).scale.y=1.4;add(new T.CylinderGeometry(.06,.06,.08,10),fxM.wood,g,0,.26,0);return g},
 mine:()=>{if(MSH.mine)return mshFit('mine',.55,false);const g=new T.Group();add(fxG.mine,fxM.mine,g,0,0,0).scale.setScalar(.48);add(fxG.mineTop,fxM.mineTop,g,0,.08,0).scale.setScalar(.48);const l=add(fxG.led,fxM.mineLed,g,0,.08,0,false);l.rotation.x=Math.PI/2;l.scale.setScalar(.48);return g},
 drone:()=>{if(MSH.drone)return mshFit('drone',.85,false);const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(.38,.24,.46);[[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24]].forEach(([x,z])=>add(fxG.rotor,fxM.rotor,g,x,.08,z,false).scale.setScalar(.4));const a=add(fxG.arm,fxM.drone,g,0,.04,0);a.scale.set(.4,1,1);a.rotation.y=Math.PI/4;const b=add(fxG.arm,fxM.drone,g,0,.04,0);b.scale.set(.4,1,1);b.rotation.y=-Math.PI/4;return g},
 comet:()=>{const g=new T.Group();const b=add(new T.CapsuleGeometry(.13,.36,8,14),fxM.cometW,g);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.13,.2,14),fxM.cometR,g,0,0,.34).rotation.x=Math.PI/2;[0,1,2].forEach(k=>{const f=add(RB(.03,.16,.14,.01,1),fxM.cometR,g,Math.sin(k*2.1)*.13,Math.cos(k*2.1)*.13,-.2)});return g},
 gball:()=>mkBall('gball',.7),
 rball:()=>mkBall('rball',.7)};
const balls=[];

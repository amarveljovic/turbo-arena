// ---------- race camera: slightly raised chaser ----------
// Looks into the bend ahead, follows the travel direction (so a drifting tail shows) and glides over jumps. All numbers: CAM in config/fahrwerte.js.
const camPos=new T.Vector3(),look=new T.Vector3(),want=new T.Vector3();
let camInit=false,camYaw=0,camEl=0,camAir=0,camDK=0,camBk=0,shake=0,fovB=0,fovKick=0;   // yaw, road height, height in the air, share of drift, looking back, shaking, wider view
const camV={acc:0,pv:0,bk:0,dip:0,dv:0,pl:0};

// springs: stays back a little while accelerating, comes closer when braking or hit, further back in a turbo; dips on a landing
function cameraSprings(dt){const h=Math.min(dt,.05),acc=h>0?Math.max(-60,Math.min(60,(st.spd-camV.pv)/h)):0;
  camV.pv=st.spd;camV.acc+=(acc-camV.acc)*Math.min(1,dt*6);
  const back=Math.max(-CAM.zugMax*.6,Math.min(CAM.zugMax,camV.acc*CAM.zug))+(st.boost>0?CAM.turboZurueck:0);camV.bk+=(back-camV.bk)*Math.min(1,dt*CAM.federn);
  if(st.land>camV.pl+.01)camV.dv-=CAM.landeDip*13.5*Math.min(1,(st.landK||.05)/.14);camV.pl=st.land>0?st.land:0;
  camV.dv+=(-camV.dip*90-camV.dv*12)*h;camV.dip+=camV.dv*h}

// in a tunnel the camera stays inside the walls
function cameraWalls(){const i=nearestXZ(camPos.x,camPos.z,st.idx);if(!TUN[i])return;
  const n=NL[i],side=(camPos.x-P[i].x)*n.x+(camPos.z-P[i].z)*n.z,lim=WF[i]-.2;
  if(Math.abs(side)>lim){const push=Math.sign(side)*lim-side;camPos.x+=n.x*push;camPos.z+=n.z*push}}

// a knock: quick smooth swings to the side, up and around the view axis that die away (no random jumps from picture to picture)
function cameraShake(t){if(shake<=0)return;const a=Math.min(1,shake*3.2),k=a*a*CAM.wackeln;
  cam.translateX(k*Math.sin(t*53));cam.translateY(k*Math.sin(t*67+1));cam.rotateZ(k*.09*Math.sin(t*41+2))}

function raceCamera(dt,t){
  const x=st.x+(st.vox||0),z=st.z+(st.voz||0);                                             // the shown vehicle: a push from a rival glides, the camera too
  camDK+=((st.dDir?1:0)-camDK)*Math.min(1,dt*5);                                            // drift on/off blends in: no kink in the turn rate
  const ahead=yawAt(st.idx+Math.round(14+st.spd*.45)),target=st.vh+wrap(ahead-st.vh)*(CAM.vorausschau-.04*camDK)+st.slip*(.1+(CAM.driftDreh-.1)*camDK);
  camYaw+=wrap(target-camYaw)*Math.min(1,dt*(4.2-1.6*camDK));
  if(!camInit){camYaw=target;camEl=st.ey;camAir=st.y;camDK=st.dDir?1:0;Object.assign(camV,{acc:0,pv:st.spd,bk:0,dip:0,dv:0,pl:0})}
  cameraSprings(dt);
  camEl+=(st.ey-camEl)*Math.min(1,dt*5);const y=st.fall?Math.max(st.y,-3):st.y;camAir+=(y-camAir)*Math.min(1,dt*(y>camAir?3.2:6.5));
  // look back (button held): the camera jumps round to the front; after the finish it swings round to the rider's face
  const back=lookBack()&&RACE.go&&!st.fin?1:0;if(st.fin)camBk+=(1-camBk)*Math.min(1,dt*2.5);else if(back!==camBk){camInit=false;camBk=back}
  const yaw=camYaw+camBk*Math.PI,dist=CAM.d+camV.bk,sin=Math.sin(yaw),cos=Math.cos(yaw);
  want.set(x-sin*dist,camEl+CAM.h+camV.dip+camAir*.55,z-cos*dist);if(!camInit){camPos.copy(want);camInit=true}
  camPos.lerp(want,1-Math.exp(-dt*25));
  const dx=camPos.x-x,dz=camPos.z-z,far=Math.hypot(dx,dz),most=dist*1.22;if(far>most){camPos.x=x+dx/far*most;camPos.z=z+dz/far*most}
  cameraWalls();cam.position.copy(camPos);
  if(st.boostEdge){shake=Math.max(shake,CAM.turboRuck);fovKick=1}
  if(st.stun>0&&['mine','drone','ball'].includes(st.stunType))shake=.25;shake=Math.max(0,shake-dt);
  look.set(x+sin*CAM.la,camEl+CAM.ly+camAir*.3+camV.dip*.5,z+cos*CAM.la);cam.lookAt(look);if(st.gz)cam.rotateZ(-st.gz*CAM.kurvenNeigung*Math.cos(camBk*Math.PI));
  cameraShake(t);
  if(window.__camHook)window.__camHook(cam,st);                                              // tests look from somewhere else
  // field of view: wider with speed and in a turbo; on narrow screens the width of a 16:9 picture is kept
  fovKick*=Math.exp(-dt*2.4);fovB+=((st.boost>0?CAM.fovTurbo:0)+(st.cap>0?CAM.fovKapsel:0)+CAM.fovKick*fovKick-fovB)*Math.min(1,dt*7);
  const base=cam.aspect>=16/9?CAM.fov:2*Math.atan(Math.tan(CAM.fov*Math.PI/360)*(16/9)/cam.aspect)*180/Math.PI,fov=base+(st.spd/MAX)*CAM.fovTempo+fovB;
  if(!RACE.go&&!fovB)cam.fov=fov;cam.fov+=(fov-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix()}

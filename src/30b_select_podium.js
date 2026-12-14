// ---------- v21.8 rider choice (start screen) and podium ceremony (after the finish) ----------
// Choice: the picked rider takes the player's place (riderSet, 21_racers); the camera circles him on the grid, drag to turn. Saved in SAVE.d.rider.
// Ceremony: three podium blocks stand on the track; for the whole render() the three best riders are shown on them (state saved and restored, the race physics goes on unchanged).
const RIDERS=['AyVe','Fenn','Orbi','Basalt','Queen Sirin','Nori','Vela','Kobalt','Knospa','Riff','Miso','Zapp'];
const BARS=[['Tempo','tempo',.95,.1],['Beschleunigung','antritt',.88,.24],['Gewicht','gewicht',.7,.85],['Handling','lenk',.92,.16],['Traktion','traktion',.85,.3],['Mini-Turbo','mini',.94,.14]];   // Erholung (erholung) stays hidden
// ----- choice -----
const PK={heads:{}};
function pkHeads(){if(Object.keys(PK.heads).length||!MM.url.length)return;racers.forEach((r,k)=>{if(MM.url[k])PK.heads[r.name]=MM.url[k]})}
function pkSel(name){if(name!==racers[0].name)riderSet(name);SAVE.d.rider=name;SAVE.save();const s=statsOf(name);
  $('pkName').textContent=name;$('pkTxt').textContent=s.txt;
  $('pkBars').innerHTML=BARS.map(([l,k,lo,sp])=>'<div><span>'+l+'</span><i><b style="width:'+Math.round(Math.max(.08,Math.min(1,(s[k]-lo)/sp))*100)+'%"></b></i></div>').join('');
  [...$('pkGrid').children].forEach(b=>b.classList.toggle('on',b.dataset.n===name))}
function pkOpen(){if(!BOOT.ready)return;pkHeads();PICK.on=true;PICK.a=Math.PI;
  if(!$('pkGrid').children.length)$('pkGrid').innerHTML=RIDERS.map(n=>'<button data-n="'+n+'" aria-label="'+n+'">'+(PK.heads[n]?'<img alt="" src="'+PK.heads[n]+'">':'')+'<span>'+n.replace('Queen ','')+'</span></button>').join('');
  $('pick').classList.add('on');pkSel(racers[0].name)}
function pkClose(){PICK.on=false;$('pick').classList.remove('on');MM.url=[];try{mkHeads()}catch(e){}$('sPick').textContent='Fahrer: '+racers[0].name}
$('sPick').addEventListener('click',e=>{e.stopPropagation();pkOpen()});$('pkOk').addEventListener('click',pkClose);
$('pkGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(b)pkSel(b.dataset.n)});
{const p=$('pick');let x=null;p.addEventListener('pointerdown',e=>{if(!e.target.closest('.pkp')){x=e.clientX;PICK.dn=true}});addEventListener('pointerup',()=>{x=null;PICK.dn=false});
 p.addEventListener('pointermove',e=>{if(x!==null){PICK.a-=(e.clientX-x)*.012;x=e.clientX}})}
$('sPick').textContent='Fahrer: '+racers[0].name;
// ----- podium -----
const PODH=[0,1.5,1.05,.75];
{const g=new T.Group(),cols=['','#f2c230','#c9d3e0','#cf8a4a'];CER.g=g;g.visible=false;S.add(g);
 for(let p=1;p<=3;p++){const h=PODH[p],m=mat(cols[p],{metalness:.55,roughness:.32}),b=add(new T.BoxGeometry(3,h,3),m,g,[0,3.4,-3.4][p-1]*(p===1?0:1),h/2,0);
  const num=canvasTex(128,128,(c,w,hh)=>{c.fillStyle='rgba(0,0,0,0)';c.clearRect(0,0,w,hh);c.font='bold 100px Lilita One,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=10;c.strokeStyle='#3a2300';c.fillStyle='#fff6d0';c.strokeText(p,64,70);c.fillText(p,64,70)});
  const pl=new T.Mesh(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({map:num,transparent:true,depthTest:false}));pl.position.set(b.position.x,h/2,1.52);pl.renderOrder=10;g.add(pl)}}
const CEK=['x','z','ey','y','h','hv','vyw','vox','voz','voh','spinA','ground','air','spd','boost','stun','dDir','steer','yr','vy','fall','cap','hitProt','trick','lean'];
function ceFan(){if(!AC||muted)return;const t0=AC.currentTime+.05,v=.16*(typeof VOL!=='undefined'&&VOL.mus!==undefined?VOL.mus:1);
  const note=(f,t,d,w)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=w;o.frequency.value=f;g.gain.setValueAtTime(0,t0+t);g.gain.linearRampToValueAtTime(v,t0+t+.02);g.gain.exponentialRampToValueAtTime(.001,t0+t+d);o.connect(g);g.connect(AC.destination);o.start(t0+t);o.stop(t0+t+d+.05)};
  [[523.25,0],[659.25,.16],[783.99,.32],[1046.5,.48]].forEach(([f,t])=>{note(f,t,.3,'square');note(f/2,t,.3,'triangle')});
  [523.25,659.25,783.99,1046.5].forEach(f=>{note(f,.8,1.4,'sawtooth');note(f/2,.8,1.4,'triangle')})}
function ceStart(){if(CER.on)return;const S3=standings().slice(0,3);CER.top=S3;CER.t=0;CER.on=true;CER.card=false;CER.fw=0;
  const i0=CER.i0??40,c=at(i0,0),y=yawAt(i0);CER.c=c;CER.y=y;CER.ey=EL[i0];
  CER.g.position.set(c.x,CER.ey,c.z);CER.g.rotation.y=y;CER.g.visible=true;gems.forEach(g=>g.m.visible=false);critters.forEach(c=>c.m.visible=false);document.body.classList.add('cer');$('cerBtn').classList.add('on');
  CER.foc={x:c.x,z:c.z,ey:CER.ey};CER.slot=S3.map((q,k)=>{const xl=[0,3.4,-3.4][k];return {x:c.x+Math.cos(y)*xl,z:c.z-Math.sin(y)*xl}});
  racers.forEach(r=>{r.item=r.item2=null;r.icount=0;r.cap=0;r.curse=0;r.invert=0});for(const L of [X16,balls,traps,drones])for(const o of L)for(const m of [o.m,o.mesh,o.h])if(m)m.visible=false;   // v24.7 podium: only riders and vehicles
  ceFan();confetti()}
function ceStop(){if(!CER.on)return;CER.on=false;if(CER.g)CER.g.visible=false;document.body.classList.remove('cer');$('cerBtn').classList.remove('on');racers.forEach(r=>{r.model.K.visible=true});critters.forEach(c=>c.m.visible=true)}
function ceCard(){if(CER.card)return;CER.card=true;fillResults();$('res').classList.add('on');confetti();$('cerBtn').classList.remove('on')}
$('cerBtn').addEventListener('click',ceCard);
function ceSave(){CER.sv=[];racers.forEach(r=>{const o={};for(const k of CEK)o[k]=r[k];CER.sv.push(o)})}
function pkPre(){ceSave();for(let k=1;k<racers.length;k++){racers[k].ey=-400;racers[k].y=0}}   // the other riders are drawn far below the world while you choose
function ceTick(dt,t){CER.t+=Math.min(dt,.05);const T0=CER.t,top=CER.top;ceSave();
  racers.forEach(r=>{r.spd=0;r.boost=0;r.stun=0;r.dDir=0;r.steer=0;r.yr=0;r.vy=0;r.fall=false;r.cap=0;r.trick=false;r.ground=false;r.air=false;r.vox=r.voz=r.voh=0;r.vyw=0;r.spinA=0;r.hitProt=0;r.hamMesh.visible=false;
    const k=top.indexOf(r),K=r.model.K;
    if(k<0){K.visible=false;r.x=CER.c.x;r.z=CER.c.z-400;r.ey=-400;r.y=0;return}   // everybody else (and what hangs on them) is drawn far away, not on the podium
    const del=[1.4,.8,.3][k===0?0:k===1?1:2]*(k===0?1:1),d=T0-[1.4,.8,.3][k],u=Math.max(0,Math.min(1,d/.6)),e=1-Math.pow(1-u,3)*(1+(1-u)*1.2),
      H=PODH[k+1],sw=[.5,.28,.16][k],hop=d>.6?Math.abs(Math.sin((d-.6)*[4.2,3.2,2.6][k]))*[.5,.22,.12][k]:0;
    K.visible=u>0;r.model.B.visible=true;r.x=CER.slot[k].x;r.z=CER.slot[k].z;r.ey=CER.ey;r.y=-(1-e)*(H+1.2)+H+hop;
    r.h=r.hv=CER.y+Math.sin(T0*[2.4,1.9,1.6][k]+k)*sw;
    if(d>.7&&(!r.cT||T0-r.cT>1.4)){r.cT=T0;r.react={k:'cheer',t:.9}}});
  if(T0<7&&T0>CER.fw){CER.fw=T0+.5;const c=CER.c;firework(c.x+(Math.random()-.5)*34,CER.ey+16+Math.random()*14,c.z+(Math.random()-.5)*34,36)}
  if(T0>2.2&&!CER.cf){CER.cf=true;setTimeout(()=>{CER.cf=false},2600);if(!CER.card)confetti()}
  if(T0>7.5)ceCard()}
function ceRestore(){racers.forEach((r,i)=>{const o=CER.sv&&CER.sv[i];if(o)for(const k of CEK)r[k]=o[k]})}
// ----- camera for both -----
SHOW.cam=(dt,t)=>{
  if(PICK.on){if(!PICK.dn)PICK.a+=dt*.45;const a=PICK.a,x=st.x,y=st.ey+st.y+1.05,z=st.z,Rd=7.2,sh=1.9;
    cam.position.set(x+Math.sin(a)*Rd+Math.cos(a)*sh,y+.9,z+Math.cos(a)*Rd-Math.sin(a)*sh);cam.fov=36;cam.updateProjectionMatrix();cam.lookAt(x+Math.cos(a)*sh,y,z-Math.sin(a)*sh);return}
  if(CER.on){const T0=CER.t,u=Math.min(1,T0/5),e=u*u*(3-2*u),a=(1-e)*-1.25+Math.sin(T0*.35)*.14*e,rad=17-e*7.5,h=1.1+e*2.1,y=CER.y,c=CER.c,cy=CER.ey,f=[Math.sin(y),Math.cos(y)],rt=[Math.cos(y),-Math.sin(y)];
    cam.position.set(c.x+f[0]*rad*Math.cos(a)+rt[0]*rad*Math.sin(a),cy+h,c.z+f[1]*rad*Math.cos(a)+rt[1]*rad*Math.sin(a));
    cam.fov=46-e*6;cam.updateProjectionMatrix();cam.lookAt(c.x,cy+1.9+e*.4,c.z)}}

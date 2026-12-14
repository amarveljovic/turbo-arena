// ---------- HUD: item window roulette, item button, incoming warning ----------
const rollUI={t:0,last:-1};
// ---------- item slots: front (used) and back (moves up); every item shows its rendered 3D model ----------
// v20: every model is rendered once into a small transparent picture (ICON3, cached) so the slots and the item button show the real
// 3D item. Before a model has streamed in, the flat SVG symbol stands in. Group colour on the frame: T orange, V blue, N green, A red, S purple.
const ICON3={},IC=160,icRT=new T.WebGLRenderTarget(IC,IC,{samples:4}),icSc=new T.Scene(),icCam=new T.PerspectiveCamera(28,1,.1,40),icCv=document.createElement('canvas'),icPix=new Uint8Array(IC*IC*4);
icRT.texture.colorSpace=T.SRGBColorSpace;icCv.width=icCv.height=IC;icCam.position.set(0,0,4.4);
icSc.add(new T.HemisphereLight('#ffffff','#7f8aa6',2.1));{const d=new T.DirectionalLight('#fff4e0',2.6);d.position.set(2,3,4);icSc.add(d)}
// a model that streams in later is baked in a quiet moment (menu, countdown, pause: the read-back would cost a frame), or at once when the player holds it
const ICQ=[];
function bakeIcon(k){if(!ITEMS[k])return;const q=ICQ.indexOf(k);if(q>=0)ICQ.splice(q,1);try{
  const src=k==='hammer'?(MSH.hammer?mshFit('hammer',1,false):mkHammer()):k==='turbo'?(MSH.turbo?mshFit('turbo',1,false):mkCaps(.7)):HANDMK[k]();src.visible=true;
  const P=new T.Group(),g=new T.Group();g.add(src);g.rotation.set(.35,k==='curse'?0:-.7,k==='hammer'?.5:k==='turbo'?.7:0);P.add(g);icSc.add(P);P.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(P),c=bb.getCenter(new T.Vector3()),sz=bb.getSize(new T.Vector3());g.position.sub(c);P.scale.setScalar(2.55/Math.max(sz.x,sz.y,sz.z));
  const oc=new T.Color(),oa=R.getClearAlpha(),ort=R.getRenderTarget(),oac=R.autoClear;R.getClearColor(oc);
  R.setRenderTarget(icRT);R.setClearColor('#000000',0);R.autoClear=true;R.render(icSc,icCam);R.readRenderTargetPixels(icRT,0,0,IC,IC,icPix);
  R.setRenderTarget(ort);R.setClearColor(oc,oa);R.autoClear=oac;icSc.remove(P);
  const x=icCv.getContext('2d'),im=x.createImageData(IC,IC);for(let y=0;y<IC;y++)im.data.set(icPix.subarray((IC-1-y)*IC*4,(IC-y)*IC*4),y*IC*4);x.putImageData(im,0,0);
  ICON3[k]=icCv.toDataURL();if(st&&(fam(st.item)===k||fam(st.item2)===k))hudItem()}catch(e){console.warn('icon',k,e)}}
const slotImg=(k,n)=>{const i=ICON3[k==='turbo3'?'turbo':k],m=i?'<img src="'+i+'" alt="">':icon(k);return k?k==='turbo3'?'<span class="c3">'+m.repeat(n||3)+'</span>':m:''};   // 3 capsules = 3 pictures, one less after each use
function hudItem(){const a=st.item,b=st.item2;for(const k of [fam(a),fam(b)])if(k&&ICQ.includes(k)){bakeIcon(k);return}const fa=slotImg(a,st.icount);$('itemIcon').innerHTML=fa;$('ibIcon').innerHTML=fa;$('item2Icon').innerHTML=slotImg(b,st.icount2);
  for(const [e,k] of [['item',a],['item2',b],['ib',a]]){const el=$(e);el.classList.toggle('has',!!k);el.dataset.g=k?IG[k]:''}
  $('item').setAttribute('aria-label',a?'Item: '+ITEMS[a].n:'Item-Slot leer');if(a&&a!==hudItem.f)flashName(ITEMS[a].n);hudItem.f=a}
function flashName(n){const e=$('itemName');e.textContent=n;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function hudRoll(dt){const two=!!st.rollItem2,back=!!st.item;$('item').classList.toggle('roll',st.roll>0&&(two||!back));$('item2').classList.toggle('roll',st.roll>0&&(two||back));if(st.roll<=0)return;rollUI.t+=dt;const el=1.15-st.roll;
  const step=el<.65?.055:el<.9?.11:.2,ix=Math.floor(el/step);if(ix!==rollUI.last){rollUI.last=ix;   // v24.2: with a double box both slots spin at the same time
    if(two||!back)$('itemIcon').innerHTML=slotImg(IKEYS[(ix*5+st.id)%IKEYS.length],0);if(two||back)$('item2Icon').innerHTML=slotImg(IKEYS[(ix*5+st.id+(two?3:0))%IKEYS.length],0);sfx('tick')}}
const incEl=$('inc');let incType=null;
// v21.2: edge arrow showing which side the incoming item comes from (camera frame), vibration once per warning
const incArr=document.createElement('div');incArr.id='incArr';incArr.innerHTML='<svg viewBox="0 0 40 40"><path d="M20 3L36 34 20 27 4 34z"/></svg><i></i>';document.body.appendChild(incArr);
function hudIncoming(){const inc=st.inc;if(!inc||PAUSED){incEl.classList.remove('on');incArr.classList.remove('on');incType=null;return}
  if(incType!==inc.type){incType=inc.type;$('incIcon').innerHTML=icon(inc.type);incArr.lastChild.innerHTML=icon(inc.type);if(!muted&&navigator.vibrate)try{navigator.vibrate([40,50,40])}catch(e){}}
  {const pm=inc.p.mesh||inc.p.m;if(pm){const rx=pm.position.x-st.x,rz=pm.position.z-st.z,fw=rx*Math.sin(camYaw)+rz*Math.cos(camYaw),sd=rx*Math.cos(camYaw)-rz*Math.sin(camYaw),th=Math.atan2(sd,fw),W=innerWidth,H=innerHeight,
    ax=W/2+Math.sin(th)*W*.4,ay=H*.46-Math.cos(th)*H*.36;incArr.style.transform=`translate(${ax.toFixed(0)}px,${ay.toFixed(0)}px) rotate(${th.toFixed(3)}rad)`;incArr.firstChild.style.transform='';incArr.lastChild.style.transform=`rotate(${(-th).toFixed(3)}rad)`;
    incArr.classList.add('on');incArr.classList.toggle('now',inc.t<=PRJ[inc.type].hw)}}
  tmpV.set(st.x,st.ey+st.y+3.3,st.z).project(cam);const x=(tmpV.x*.5+.5)*innerWidth,y=(-tmpV.y*.5+.5)*innerHeight;
  incEl.style.transform=`translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;incEl.classList.add('on');
  const hw=PRJ[inc.type].hw;incEl.classList.toggle('now',inc.t<=hw);incEl.style.setProperty('--pd',Math.max(.09,Math.min(.5,inc.t*.3)).toFixed(2)+'s');
  $('incBar').style.transform='scaleX('+Math.max(0,Math.min(1,inc.t/PRJ[inc.type].fin)).toFixed(3)+')'}

const camPos=new T.Vector3(),look=new T.Vector3(),want=new T.Vector3();const camV={acc:0,pv:0,bk:0,dip:0,dv:0,pl:0};let camBk=0,camYaw=0,fovB=0,fovKick=0,shake=0,camEl=0,camAir=0,camDK=0;
const sl2=$('lines');
// hanging item (Ringkugel, Spürkugel, Ölflasche, Mine, Falsche Box): a bigger copy of the hand model sits directly on the kart rear (no rope)
// hangBlock() (25) breaks it off when a hit comes from behind
function hangTick(r,dt,t){const k=HANGV.includes(r.item)&&!r.fall&&!r.fin?r.item:null,h=r.hangM;
  if(!k){if(h){h.visible=false;h.userData.rope.visible=false}return}
  if(!h||h.userData.k!==k){if(h){S.remove(h);S.remove(h.userData.rope)}const g=new T.Group(),m=HANDMK[k]();m.scale.setScalar(k==='hook'?2.8:1.8);g.add(m);const rp=new T.Mesh(fxG.rope,fxM.rope);rp.frustumCulled=false;g.userData={k,rope:rp,item:g.children[0]};S.add(g);S.add(rp);r.hangM=g;g.userData.fresh=true;return}
  const u=h.userData,sx=Math.sin(r.vh),cz=Math.cos(r.vh),car=!!(r.model.skin&&r.model.skin.car),d=car?1.9:1.65,y=r.ey+r.y+.7+Math.sin(t*9+r.id)*.03;
  u.rope.visible=false;h.position.set(r.x-sx*d,y,r.z-cz*d);h.visible=true;h.rotation.y=r.vh;u.item.rotation.y+=dt*(k==='gball'||k==='rball'?3:0);if(k==='hook'){if(!u.mesh)u.item.traverse(x=>{if(x.isMesh)u.mesh=x});if(u.mesh)u.mesh.morphTargetInfluences[1]=.5+Math.sin(t*3+r.id)*.5}}
// v20.4 Dreifach-Turbo: the capsules circle the car (one per charge left, evenly spaced); each use makes one disappear
function orbTick(r,dt,t){const n=(r.item==='turbo3'||r.item==='turbo')&&!r.fall&&!r.fin&&(r.me||dist2(r,st)<3600)?r.item==='turbo'?1:r.icount||3:0;let o=r.orb;
  if(!n){if(o)o.visible=false;return}
  if(!o){o=r.orb=new T.Group();for(let k=0;k<3;k++){const w=new T.Group(),c=MSH.turbo?mshFit('turbo',1.05,false):mkCaps(.72);c.rotation.z=Math.PI/2;w.add(c);o.add(w)}S.add(o)}
  o.visible=true;o.position.set(r.x,r.ey+r.y+.8,r.z);const R=r.model.skin&&r.model.skin.car?2.05:1.75;
  o.children.forEach((w,k)=>{w.visible=k<n;const a=t*3.4+k*6.2832/n;w.position.set(Math.cos(a)*R,Math.sin(t*5+k*2)*.12,Math.sin(a)*R);w.rotation.y=-a-Math.PI/2})}
function poseRider(r,dt,t){const m=r.model;
  // a push from a rider contact moves the physics at once; the shown vehicle glides that way over ~0.1 s (no sideways pop)
  if(r.vox||r.voh){const k=Math.exp(-Math.min(dt,.05)*16);r.vox*=k;r.voz*=k;r.voh*=k;const om=Math.hypot(r.vox,r.voz);if(om>.25){r.vox*=.25/om;r.voz*=.25/om}if(om+Math.abs(r.voh)<1e-3)r.vox=r.voz=r.voh=0}
  m.K.position.set(r.x+(r.vox||0),r.ey,r.z+(r.voz||0));const ds=Math.min(dt,.05);
  // v19.1 drift look: the model turns further into the bend than the real travel direction; an under-damped spring = a quick snap out, then calm gliding
  {const tg=r.dDir&&!r.fall?r.dDir*(OPT.driftExtra+OPT.driftExtraLenk*Math.max(-1,Math.min(1,r.steer*r.dDir))):0;r.vyv=(r.vyv||0)+((tg-(r.vyw||0))*OPT.driftFeder-(r.vyv||0)*OPT.driftDaempf)*ds;r.vyw=(r.vyw||0)+r.vyv*ds;r.hv=r.h+r.vyw}
  m.K.rotation.y=r.hv+r.spinA+(r.voh||0);
  const wantLean=-Math.max(-OPT.bikeMax,Math.min(OPT.bikeMax,r.yr*OPT.bikeKurve+r.dDir*OPT.bikeDrift));
  // v19: the whole vehicle tilts with uphill/downhill (ground height of the track 2 points ahead and behind, along the nose); level in the air
  {let tg=0;if(r.ground&&!r.fall){const lat=latOf(r),i0=idw(r.idx-2),i1=idw(r.idx+2),ds=((L[i1]-L[i0])%LEN+LEN)%LEN||1;tg=-Math.atan((EL[i1]+rampH(i1,lat)-EL[i0]-rampH(i0,lat))/ds)*Math.cos(r.h-yawAt(r.idx))}
   r.gp=(r.gp||0)+(Math.max(-FAHR.neigungMax,Math.min(FAHR.neigungMax,tg))-(r.gp||0))*Math.min(1,dt*FAHR.neigungFolgt);if(m.K.rotation.order!=='YXZ')m.K.rotation.order='YXZ';m.K.rotation.x=r.gp}
  // v19 tyre marks while drifting: rear wheel(s), near the camera only
  if(r.dDir&&r.ground&&!r.fall&&(r.me||dist2(r,st)<900)){const car=!!(m.skin&&m.skin.car),hx=Math.sin(r.hv),hz=Math.cos(r.hv),rr=car?1.25:1.05,y=r.ey+r.y+.03,ws=car?[-.74,.74]:[0];r.skP=r.skP||[];
    ws.forEach((o,k)=>{const p={x:r.x-hx*rr+hz*o,y,z:r.z-hz*rr-hx*o},q=r.skP[k],d2=q?(p.x-q.x)**2+(p.z-q.z)**2:99;if(d2<9){if(d2>.25){SKID.add(q,p,hz,-hx,car?.13:.11);r.skP[k]=p}}else r.skP[k]=p})}else r.skP=null;r.lv=(r.lv||0)+((wantLean-r.lean)*OPT.fahrerFeder*.7-(r.lv||0)*OPT.fahrerDaempf)*ds;r.lean+=r.lv*ds;   // v19.1: a spring, leans in a touch late and swings back once
 r.ub+=(wantLean*.35-r.ub)*Math.min(1,dt*6);
  if(r.land>0)r.land-=dt;const sq=r.land>0?Math.sin(Math.max(0,r.land)/(.16+.12*((r.landK||.05)-.05)/.09)*Math.PI)*(r.landK||.06):0;if(r.bump>0)r.bump-=dt;
  // item-hit protection: a calm, soft light along the outline of vehicle and rider; fades out in the last half second
  if(m.rd){m.rd.u.uProt.value.w=r.hitProt>0?Math.min(1,r.hitProt/.5)*(.85+.12*Math.sin(t*3.1)):0;m.B.position.y=r.y;m.B.rotation.z=(m.skin.car?0:r.lean)+(r.bump>0?Math.sin(r.bump*40)*.08:0);m.B.rotation.x=r.air?Math.max(-.2,Math.min(.16,-r.vy*.022)):0;riderAnim(r,m,dt,t)}
  else{m.B.position.y=r.y+(r.go?Math.sin(t*38+r.id)*.008*Math.min(1,r.spd/10):0);m.B.rotation.z=(m.skin&&m.skin.car?-r.lean*.22:r.lean)+(r.bump>0?Math.sin(r.bump*40)*.12:0);m.B.rotation.x=(r.boost>0?-.03:0)+(r.air?Math.max(-.25,Math.min(.2,-r.vy*.03)):0);m.B.scale.set(1+sq,1-sq,1+sq)}
  if(r.trick&&r.air)r.trickT=(r.trickT||0)+dt;const tk=r.trick&&r.air?Math.min(1,r.trickT/.42):0;m.B.rotation.y=tk*Math.PI*2*(r.id%2?1:-1);
  m.UB.rotation.z=r.ub+(r.trick&&r.air?Math.sin(tk*Math.PI)*.35*(r.id%2?1:-1):0);m.UB.rotation.x=(r.boost>0?.12:0)-(r.trick&&r.air?Math.sin(tk*Math.PI)*.4:0);
  // item in hand: visible once the roulette has locked, gone the moment it is used
  // item in hand: visible once the roulette has locked, gone the moment it is used. Hanging items sit behind the kart instead.
  const hand=r.item&&!HANGV.includes(r.item)?r.item:null,holding=!!hand||r.ham>=0;r.arm.hold.g.visible=holding;if(r.arm.bar)r.arm.bar.visible=!holding;
  const hk=hand&&hand!=='hammer'?hand:null;if(hk&&!r.hands[hk]){r.hands[hk]=HANDMK[hk]();r.arm.hold.anchor.add(r.hands[hk])}
  for(const k in r.hands)r.hands[k].visible=k===hk;if(r.arm.hold.gl)r.arm.hold.gl.visible=!!hand;if(hk){const hm=r.hands[hk];hm.rotation.y=Math.sin(t*2+r.id)*.4;hm.position.y=Math.sin(t*4+r.id)*.02}
  if(r.hamMesh){const on=r.ham>=0;r.hamMesh.visible=on||r.item==='hammer';const k=on?Math.min(1,r.ham/.18):0;r.hamMesh.rotation.x=on?(-1.2+k*2.6):-.25;r.hamMesh.scale.setScalar(on?1:.62)}
  hangTick(r,dt,t);orbTick(r,dt,t);
  if(r.decoy>0){if(!r.holo){r.holo=m.skinRoot?m.skinRoot.clone():new T.Group();r.holo.traverse(o=>{if(o.isMesh){o.material=fxM.holo;if(o.isSkinnedMesh)o.visible=false}});S.add(r.holo)}const n=NL[r.idx],f=1-Math.exp(-Math.min(dt,.05)*10),H=r.holo;r.hs=(r.hs||0)+((latOf(r)>0?-1:1)-(r.hs||0))*(1-Math.exp(-Math.min(dt,.05)*3));const tx=r.x+n.x*r.hs*2.6,tz=r.z+n.z*r.hs*2.6,ty=r.ey+r.y;if(!H.userData.in||H.userData.in<t-.5){H.position.set(tx,ty,tz);H.rotation.y=r.h}H.userData.in=t;H.visible=true;fxM.holo.opacity=.3+Math.sin(t*3)*.06;H.position.x+=(tx-H.position.x)*f;H.position.y+=(ty-H.position.y)*f;H.position.z+=(tz-H.position.z)*f;H.rotation.y+=wrap(r.h-H.rotation.y)*f;H.scale.setScalar(m.skin&&m.skin.s||1)}else if(r.holo)r.holo.visible=false;
  if(r.cap>0&&r.comet){r.comet.position.set(r.x,r.ey+r.y,r.z);r.comet.rotation.y=r.vh;r.comet.userData.fl.scale.set(1,.8+Math.random()*.5,1)}}
// v19.3 turbo flame: small exhaust flames (two pipes on cars, one on bikes) instead of one hard cone. One shared shader:
// a tapered tube whose radius bulges just behind the nozzle and wobbles along its length; the colour runs white-hot core ->
// boost colour -> soft transparent edge (facing ratio), flickers all the time. Kept small (FLAMME) so drift sparks stay the
// eye-catcher. v19.4: every pow() gets a clamped base and the output is clamped: on iPhone (Metal) pow() of a tiny
// negative number gives NaN, and one NaN pixel turned the whole bloomed picture black. Burst on the kick at the start of each boost, a few sparks, a small smoke puff when the boost ends.
const FLM={geo:new T.CylinderGeometry(.05,1,1,12,8,true).translate(0,.5,0).rotateX(-Math.PI/2),
  vs:`uniform float uT,uLen,uSeed;varying float vT;varying vec3 vN,vV;
void main(){vT=uv.y;vec3 p=position;float t=clamp(vT,0.,1.);float prof=sin(min(1.,t*2.4+.12)*1.5708)*pow(max(1.-t*.92,0.),.8);
  float w=sin(t*9.-uT*31.+uSeed)*.5+sin(t*15.-uT*47.+uSeed*1.7)*.5;p.xy*=prof*(1.+w*.18);p.x+=w*.06*t;p.y+=sin(t*7.-uT*23.+uSeed)*.05*t;p.z*=uLen*(1.+sin(uT*37.+uSeed)*.08);
  vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fs:`uniform vec3 uCol;uniform float uA,uT,uSeed;varying float vT;varying vec3 vN,vV;
void main(){float t=clamp(vT,0.,1.);float f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.);float edge=mix(.45,1.,pow(f,1.3));float tail=pow(max(1.-t,0.),1.4);
  float fl=.82+.18*sin(uT*53.+uSeed*3.+t*11.);float core=smoothstep(.55,1.,f)*(1.-smoothstep(.05,.5,t));
  vec3 c=mix(uCol,vec3(1.,.97,.9),core*.9);float a=clamp(uA*edge*tail*fl,0.,1.);gl_FragColor=vec4(clamp(c*a,0.,1.),a);}`,
  pool:new T.PlaneGeometry(1.6,2.2).rotateX(-Math.PI/2)};
FLM.mat=(col)=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(col)},uA:{value:1},uT:{value:0},uLen:{value:1},uSeed:{value:Math.random()*6}},vertexShader:FLM.vs,fragmentShader:FLM.fs,
  transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});
{const d=new T.Mesh(FLM.geo,FLM.mat('#ffb020'));d.visible=false;d.frustumCulled=false;S.add(d)}   // compiled in the boot warm-up, nothing stalls mid-race
function flameTick(r,t){const show=(r.boost>0||(r.me&&RACE.charge))&&r.cap<=0&&!r.fall&&r.model.K.visible&&(r.me||dist2(r,st)<3600);
  if(!show){if(r.flm){if(r.flm.visible&&r.boost<=0&&(r.me||dist2(r,st)<900)){const p=r.flm.position;for(let k=0;k<(r.me?4:2);k++)emit(v3(p.x+(Math.random()-.5)*.5,p.y+.1,p.z+(Math.random()-.5)*.5),'#c9ccd2',v3((Math.random()-.5)*1.5,1+Math.random(),(Math.random()-.5)*1.5),.6,.5+Math.random()*.4,-1,false)}r.flm.visible=false}return}
  if(!r.flm){const g=new T.Group(),sk=SKINS[r.name]||{},car=!!sk.car,s=sk.s||1,m=FLM.mat('#ffb020'),mp=new T.MeshBasicMaterial({map:softT,color:'#ffb020',transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false});
    const ps=car?[-.3*s,.3*s]:[0],fs=ps.map(x=>{const f=new T.Mesh(FLM.geo,m);f.position.x=x;f.rotation.x=FLAMME.hoch;f.frustumCulled=false;g.add(f);return f}),gl=ps.map(x=>[flare('#ffb020',.5,g,x,0,-.12,.8),flare('#fff4dc',.22,g,x,0,-.08,.95)]);
    const pl=new T.Mesh(FLM.pool,mp);pl.position.set(0,-.5,-.6);g.add(pl);const fl=flare('#ffd27a',.8,g,0,0,-.15,.45);
    g.userData={fs,gl,m,mp,pl,fl,w:FLAMME.breite*s*(car?1:1.15),rear:(car?1.65:1.3)*s/1.2,hy:(car?.55:.7)*s/1.2};S.add(g);r.flm=g}
  const g=r.flm,u=g.userData,kick=r.kick>0?1:0,on=r.me&&!RACE.go?.55:1,col=r.me&&!RACE.go?'#ffb020':r.bCol||'#ffb020';
  const hv=r.hv??r.h;g.position.set(r.x-Math.sin(hv)*u.rear,r.ey+r.y+u.hy,r.z-Math.cos(hv)*u.rear);g.rotation.y=hv;
  const U=u.m.uniforms;U.uT.value=t%600;U.uLen.value=FLAMME.laenge*(1+kick*FLAMME.kick)*on;U.uA.value=FLAMME.hell*(1+kick*.5);U.uCol.value.set(col);
  for(const f of u.fs)f.scale.set(u.w*(1+kick*.35),u.w*(1+kick*.35),1);for(const [a,b] of u.gl){const k=FLAMME.glut*(.85+Math.random()*.3)*(1+kick*.6);a.scale.setScalar(.55*k);b.scale.setScalar(.26*k);a.material.color.set(col)}
  u.mp.color.set(col);u.mp.opacity=.16+kick*.14;u.pl.position.y=-u.hy+.06;u.fl.scale.setScalar(.7+kick*.6+Math.random()*.15);u.fl.material.color.set(col);
  if((r.me||dist2(r,st)<400)&&Math.random()<FLAMME.funken){const hx=Math.sin(hv),hz=Math.cos(hv),f=u.fs[(Math.random()*u.fs.length)|0],sx=Math.cos(hv)*f.position.x,sz=-Math.sin(hv)*f.position.x;
    emit(v3(g.position.x+sx-hx*.3,g.position.y,g.position.z+sz-hz*.3),Math.random()<.5?col:'#fff1c0',v3(hx*(r.spd*.8-5)+(Math.random()-.5)*2,.6+Math.random()*1.4,hz*(r.spd*.8-5)+(Math.random()-.5)*2),.18,.22,4,true)}
  g.visible=true}
let FRAME=0;const HUDC={lap:'',time:'',sl:-1,lapE:$('lapN'),timeE:$('time')};
function render(dt,t){FRAME++;if(CER.on)ceTick(dt,t);else if(PICK.on)pkPre();if(ICQ.length&&(!RACE.go||PAUSED))bakeIcon(ICQ[0]);R.info.reset();
  const fx=Math.sin(st.vh),fz=Math.cos(st.vh),hx=Math.sin(st.h),hz=Math.cos(st.h);
  poseRider(st,dt,t);
  headG.rotation.z=-st.lean*.55-st.ub;headG.rotation.y=st.steer*.3;headG.position.y=.9+Math.sin(t*3)*.012;
  wheels.forEach(w=>w.sp.rotation.x+=st.spd*dt/w.r);frontPiv.rotation.y=fork.rotation.y=bar.rotation.y=(st.dDir?st.dDir*.18+st.steer*.08:st.steer*.22);
  contact.forEach(c=>{c.position.x=-st.lean*.45});blob.position.x=-st.lean*.9;blob.material.opacity=.5*Math.max(.25,1-st.y*.35);
  scarf.forEach((g,i)=>{g.rotation.y=Math.sin(t*12-i*1.2)*.08*(1+st.spd/MAX);g.rotation.x=-.12-.3*(1-Math.min(1,st.spd/MAX))+Math.sin(t*9-i)*.08*Math.min(1,st.spd/MAX)});
  hairBits.forEach((h,i)=>h.rotation.y=Math.sin(t*10+i)*.05*st.spd/MAX);
  if(st.kick>0)st.kick-=dt;flameTick(st,t);
  
  for(const r of racers){if(r.me)continue;const m=r.model;const vis=dist2(r,st)<40000;m.K.visible=vis;if(!vis){if(r.flm)r.flm.visible=false;if(r.kick>0)r.kick-=dt;continue}poseRider(r,dt,t);if(r.kick>0)r.kick-=dt;flameTick(r,t);
    // a rival between the camera and your own vehicle turns see-through (dithered), so it never blocks the view of the road
    if(m.rd){const cx=r.x-cam.position.x,cz=r.z-cam.position.z,cd=Math.sqrt(cx*cx+cz*cz);m.rd.u.uFade.value=cd>6?1:Math.max(.2,(cd-2.6)/3.4);if(cd<4.4)r.arm.hold.g.visible=false}   // (and what it holds in its hand is not drawn that close: a hammer would fill the corner of the screen)
    m.wheels.forEach(w=>w.sp.rotation.x+=r.spd*dt/w.r);m.anim.forEach(f=>f(r,t));m.head.rotation.z=-r.lean*.5}
  SKID.flush();
  for(const q of parts){if(q.life<=0)continue;q.life-=dt;q.v.y-=q.g*dt;q.m.position.addScaledVector(q.v,dt);const k=Math.max(0,q.life/q.max);q.m.scale.setScalar(q.sz*(q.g<0?1.6-k*.6:k));q.m.material.opacity=k;if(q.life<=0)q.m.visible=false}
  WAVE.value=t;CROWD.tick();GARD.tick();FW.tick(dt);farTick();if(MECH.fly){// v16: the clockwork follows the bell: the escapement lets every gear advance one notch per half swing (on the same race clock)
    const q=(RACE.go?RACE.t:0)*2/BELL.per+.5,fq=q-Math.floor(q),u=Math.min(1,Math.max(0,(fq-.72)/.28)),e=Math.floor(q)+u*u*(3-2*u);
    for(const w of MECH.more)w[0].rotation.z=e*w[1]*.9;
    if(BELL.zone){const k=1-Math.min(1,Math.abs(BELL.ang)/BELL.amp);BELL.zone.material.opacity=.04+.2*k*k;BELL.zone.position.copy(at(BELL.i,BELL.lat,.06));if(BELL.shad){BELL.shad.position.copy(at(BELL.i,BELL.lat,.05));BELL.shad.material.opacity=.62-.3*Math.min(1,Math.max(0,(BELL.h-2.8)/2.3))}}MECH.swing(Math.sin(BELL.ang/BELL.amp*1.5708))}waterT.offset.y+=dt*1.6;padT.offset.y-=dt*1.4;if(millSails)millSails.rotation.z+=dt*.6;{const pv=BELLG.userData.piv;pv.position.x=BELL.c;pv.rotation.z=BELL.ang;if(BELL.clap)BELL.clap.rotation.z=Math.max(-.4,Math.min(.4,BELL.amp*Math.sin(((RACE.go?RACE.t:0)-.3)*2*Math.PI/BELL.per)-BELL.ang))}KEEPFLAG.forEach(f=>f.rotation.y=Math.sin(t*2)*.3);
  for(const c of critters){c.m.position.set(c.x,c.y+(c.hop>0?Math.sin(c.hop/.3*Math.PI)*.25:Math.abs(Math.sin(t*5+c.ph))*.04),c.z);c.m.rotation.y=yawAt(c.i)+(c.dir>0?-Math.PI/2:Math.PI/2)}
  for(const b of boxes){const on=(RACE.go&&RACE.t>=BOX_APPEAR||RACE.wait||!RACE.go)&&b.t<=.3,s=b.m.scale.x,tg=on?1:.01;b.m.scale.setScalar(s+(tg-s)*Math.min(1,dt*(on?9:24)));b.m.rotation.set(Math.sin(t*.7+b.ph)*.12,t*.55+b.ph,Math.cos(t*.6+b.ph)*.1);b.m.position.y=b.p.y+Math.sin(t*1.6+b.ph)*.14;{const cy=Math.atan2(cam.position.x-b.p.x,cam.position.z-b.p.z)-b.m.rotation.y;b.m.userData.core.rotation.y=cy;b.m.userData.coreO.rotation.y=cy;}
    if(on&&Math.random()<dt*.9&&dist2(b.p,st)<3600)emit(v3(b.p.x+(Math.random()-.5)*1.2,b.p.y+(Math.random()-.5)*1.2,b.p.z+(Math.random()-.5)*1.2),'#ffffff',v3(0,.6,0),.5,.25,0,true)}
  boxSync();
  for(const d of drones)d.mesh.children.forEach(c=>{if(c.geometry===fxG.rotor)c.rotation.y+=dt*40});
  for(const b of balls)if(b.m.userData.spin)b.m.userData.spin.rotation.z+=dt*12;
  hudRoll(dt);
  {const tc=RACE.rain>0?'rain on':st.slow>0?'blue on':'';if(HUDC.tint!==tc){HUDC.tint=tc;$('tint').className=tc}}
  const place=st.place;if(place!==st.lastPlace){const pe=$('place');pe.innerHTML=place+'<sup>.</sup>';pe.classList.toggle('p1',place===1);pe.classList.add('pop');setTimeout(()=>pe.classList.remove('pop'),200);st.lastPlace=place}
  gems.forEach((g,gk)=>{g.m.rotation.y=t*2+g.i;g.m.position.y=g.y+Math.sin(t*3+g.i)*.15;if(g.m.visible){g.m.updateMatrix();gemI.setMatrixAt(gk,g.m.matrix)}else gemI.setMatrixAt(gk,ZEROM)});gemI.instanceMatrix.needsUpdate=true;
  mmTick(dt,t);guardTick(dt,t);VEG.uT.value=t;bandeTick(dt);
  // race camera: slightly raised chaser; looks into the bend ahead, follows the travel direction (so a drifting tail shows), soft over jumps
  const dist=CAM.d+camV.bk, hgt=CAM.h+camV.dip, sx=st.x+(st.vox||0), sz=st.z+(st.voz||0); // follows the shown car (a contact push glides, the camera too)
  const ahead=yawAt(st.idx+Math.round(14+st.spd*.45));
  camDK+=((st.dDir?1:0)-camDK)*Math.min(1,dt*5);   // drift on/off blends in: no kink in the camera's turn rate when a drift starts or ends
  const target=st.vh+wrap(ahead-st.vh)*(CAM.vorausschau-.04*camDK)+st.slip*(.1+(CAM.driftDreh-.1)*camDK);   // v19: turns a little more with the drift
  camYaw+=wrap(target-camYaw)*Math.min(1,dt*(4.2-1.6*camDK));if(!camInit){camYaw=target;camEl=st.ey;camAir=st.y;camDK=st.dDir?1:0;Object.assign(camV,{acc:0,pv:st.spd,bk:0,dip:0,dv:0,pl:0})}
  // v19 camera springs (drawing only): stays back a little while accelerating, comes closer when braking or hit, further back in a turbo; dips on landing
  {const ds=Math.min(dt,.05),acc=ds>0?Math.max(-60,Math.min(60,(st.spd-camV.pv)/ds)):0;camV.pv=st.spd;camV.acc+=(acc-camV.acc)*Math.min(1,dt*6);
   const tb=Math.max(-CAM.zugMax*.6,Math.min(CAM.zugMax,camV.acc*CAM.zug))+(st.boost>0?CAM.turboZurueck:0);camV.bk+=(tb-camV.bk)*Math.min(1,dt*CAM.federn);
   if(st.land>camV.pl+.01)camV.dv-=CAM.landeDip*13.5*Math.min(1,(st.landK||.05)/.14);camV.pl=st.land>0?st.land:0;camV.dv+=(-camV.dip*90-camV.dv*12)*ds;camV.dip+=camV.dv*ds}
  camEl+=(st.ey-camEl)*Math.min(1,dt*5);{const sy=st.fall?Math.max(st.y,-3):st.y;camAir+=(sy-camAir)*Math.min(1,dt*(sy>camAir?3.2:6.5))}
  // look back (button held): the camera jumps (no swing) round to the front of the kart and looks back at it; throws then go backwards
  {const b=lookBack()&&RACE.go&&!st.fin?1:0;if(st.fin)camBk+=(1-camBk)*Math.min(1,dt*2.5);else{if(b!==camBk)camInit=false;camBk=b}} /* v20.6: after the finish the camera swings round to AyVe's face (cheer or frown) */const cy=camYaw+camBk*Math.PI;
  want.set(sx-Math.sin(cy)*dist,camEl+hgt+camAir*.55,sz-Math.cos(cy)*dist);
  if(!camInit){camPos.copy(want);camInit=true}
  camPos.lerp(want,1-Math.exp(-dt*25));{const dx=camPos.x-sx,dz=camPos.z-sz,dd=Math.hypot(dx,dz),mx=dist*1.22;if(dd>mx){camPos.x=sx+dx/dd*mx;camPos.z=sz+dz/dd*mx}}
  {const ci=nearestXZ(camPos.x,camPos.z,st.idx),n=NL[ci],cl=(camPos.x-P[ci].x)*n.x+(camPos.z-P[ci].z)*n.z,lm=WF[ci]-.2;if(TUN[ci]&&Math.abs(cl)>lm){const cc=Math.sign(cl)*lm-cl;camPos.x+=n.x*cc;camPos.z+=n.z*cc}}
  cam.position.copy(camPos);
  if(st.boostEdge)shake=Math.max(shake,CAM.turboRuck);if(st.stun>0&&(st.stunType==='mine'||st.stunType==='drone'||st.stunType==='ball'))shake=.25;shake=Math.max(0,shake-dt);if(shake>0)cam.position.y+=(Math.random()-.5)*shake;
  look.set(sx+Math.sin(cy)*CAM.la,camEl+CAM.ly+camAir*.3+camV.dip*.5,sz+Math.cos(cy)*CAM.la);cam.lookAt(look);if(window.__camHook)window.__camHook(cam,st);
  if(st.boostEdge)fovKick=1;fovKick*=Math.exp(-dt*2.4);fovB+=((st.boost>0?CAM.fovTurbo:0)+(st.cap>0?CAM.fovKapsel:0)+CAM.fovKick*fovKick-fovB)*Math.min(1,dt*7);
  const asp=cam.aspect,baseF=asp>=16/9?CAM.fov:2*Math.atan(Math.tan(CAM.fov*Math.PI/360)*(16/9)/asp)*180/Math.PI;const tf=baseF+(st.spd/MAX)*CAM.fovTempo+fovB;if(!RACE.go&&!fovB)cam.fov=tf;cam.fov+=(tf-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix();if(SHOW.cam)SHOW.cam(dt,t);
  // the light follows the rider in whole shadow-map pixels; a freely gliding light makes every shadow edge crawl while driving
  const sf=CER.on?CER.foc:st;
  {const tx=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x,a=sf.x*SHX.x+sf.ey*SHX.y+sf.z*SHX.z,b=sf.x*SHY.x+sf.ey*SHY.y+sf.z*SHY.z,da=Math.round(a/tx)*tx-a,db=Math.round(b/tx)*tx-b,
    px=sf.x+SHX.x*da+SHY.x*db,py=sf.ey+SHX.y*da+SHY.y*db,pz=sf.z+SHX.z*da+SHY.z*db;sun.position.set(px+SUND.x*100,py+SUND.y*100,pz+SUND.z*100);sun.target.position.set(px,py,pz)}
  sunF.position.set(sf.x+SUND.x*900,SUND.y*900,sf.z+SUND.z*900);sunH.position.set(sf.x+SUND.x*1000,SUND.y*1000-90,sf.z+SUND.z*1000);
  // tunnel: warm fill light that travels with the rider, so riders and items stay readable
  {const it=TUN[st.idx]||TUN[idw(st.idx+12)];tunL.intensity+=((it?60:0)-tunL.intensity)*Math.min(1,dt*4);tunL.position.set(st.x+fx*4,st.ey+5.5,st.z+fz*4);hemi.intensity+=((it?.6:1.15)-hemi.intensity)*Math.min(1,dt*3)}
  clouds[0].rotation.y+=dt*.0022;
  {const a=Math.min(st.lap,LAPS)+'/'+LAPS;if(a!==HUDC.lap){HUDC.lap=a;HUDC.lapE.textContent=a}if((FRAME&1)===0){const b=fmt(st.tot);if(b!==HUDC.time){HUDC.time=b;HUDC.timeE.textContent=b}}}
  if(RACE.fin&&$('res').classList.contains('on')){resT+=dt;if(resT>.5){resT=0;fillResults()}}
  {const u=grade.uniforms,o=st.boost>0?Math.min(.8,st.boost*2):0;u.ln.value+=(o-u.ln.value)*Math.min(1,dt*18);if(u.ln.value<.004)u.ln.value=0;if(o>0)u.lr.value=Math.random()*.14;u.asp.value=cam.aspect}
  hudIncoming();
  if(SHN>1){R.shadowMap.needsUpdate=(FRAME%SHN)===0}
  if(!window.__norender)comp.render();
  if(CER.on||PICK.on)ceRestore();
}
const tunL=new T.PointLight('#ffc27a',0,34,1.6);S.add(tunL);
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});const comp=new EffectComposer(R,rt);comp.renderTarget1.samples=0;comp.addPass(new RenderPass(S,cam));
const bloom=new UnrealBloomPass(new T.Vector2(256,256),.16,.4,.97);comp.addPass(bloom);comp.addPass(new OutputPass());
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},sat:{value:1.02},vig:{value:.16},wb:{value:new T.Vector3(1.03,1.0,.91)},con:{value:1.04},ln:{value:0},lr:{value:0},asp:{value:2}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,vig,con,ln,lr,asp;uniform vec3 wb;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=wb;c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);float d=distance(vUv,vec2(.5));c.rgb*=1.-vig*smoothstep(.45,.9,d);'
    // speed lines while boosting: thin white wedges from the screen edges towards the vanishing point, new on every frame
    +'if(ln>0.){vec2 q=vec2((vUv.x-.5)*asp,vUv.y-.38);float a=(atan(q.y,q.x)+lr)*5.2087,s=fract(a),hh=fract(sin(floor(a)*12.9898+lr*91.)*43758.5453),hw=.02+.04*hh,w=smoothstep(.5-hw-.015,.5-hw,s)*(1.-smoothstep(.5+hw,.5+hw+.015,s)),R=sqrt(.36*asp*asp+.5184),r0=mix(.2,.5,fract(hh*7.31))*R;c.rgb=mix(c.rgb,vec3(1.),w*smoothstep(r0,r0+.35*R,length(q))*.9*ln);}gl_FragColor=c;}'});comp.addPass(grade);
function resize(){const cv=$('c'),w=Math.max(1,Math.round(cv.clientWidth||innerWidth)),h=Math.max(1,Math.round(cv.clientHeight||innerHeight));if(w===resize.w&&h===resize.h&&PR===resize.p)return;resize.w=w;resize.h=h;resize.p=PR;R.setSize(w,h,false);comp.setPixelRatio(PR);comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe($('c'));addEventListener('pageshow',()=>{resize.w=0;resize()});addEventListener('orientationchange',()=>{resize();setTimeout(resize,250);setTimeout(resize,700)});if(window.visualViewport)visualViewport.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',resize);document.addEventListener('webkitfullscreenchange',resize);document.addEventListener('visibilitychange',()=>{if(!document.hidden){resize();setTimeout(resize,300)}});
const FS={el:document.documentElement};FS.can=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function goFull(){try{const el=FS.el,f=el.requestFullscreen||el.webkitRequestFullscreen;if(f&&!(document.fullscreenElement||document.webkitFullscreenElement)){const p=f.call(el,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}
if(FS.can)$('fsBtn').style.display='';$('fsBtn').addEventListener('click',()=>{if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else goFull()});resize();setupMap();reset();RACE.wait=true;
// start screen (exactly one button) and pause menu
$('startBtn').addEventListener('click',()=>{if(!BOOT.ready)return;audio();askMotion();goFull();$('start').classList.remove('on');RACE.wait=false;hideTip();setTimeout(resize,300)});
const setPause=on=>{PAUSED=on;$('pause').classList.toggle('on',on);if(on){clearTouch();if(PERF.on)$('perfRep').textContent=perfReport()}};
$('pauseBtn').addEventListener('click',()=>{if(!RACE.wait)setPause(true)});$('pResume').addEventListener('click',()=>setPause(false));$('pRestart').addEventListener('click',()=>{restart();audio()});
$('pSound').addEventListener('click',()=>{muted=!muted;$('pSound').textContent=muted?'Ton: aus':'Ton: an';$('mute').textContent=muted?'AUS':'TON';audio()});
for(const[id,k]of[['vMus','mus'],['vEng','eng']]){const el=$(id);el.value=VOL[k];el.addEventListener('input',()=>{VOL[k]=+el.value;try{localStorage.setItem('turboArenaVol',JSON.stringify(VOL))}catch(e){}})}
addEventListener('keydown',e=>{if((e.code==='Escape'||e.code==='KeyP')&&!RACE.wait)setPause(!PAUSED)});
document.addEventListener('visibilitychange',()=>{clearTouch();if(document.hidden&&!RACE.wait&&!RACE.fin)setPause(true);last=performance.now()});addEventListener('pagehide',clearTouch);
let last=performance.now();

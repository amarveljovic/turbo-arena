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


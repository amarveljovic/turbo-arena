// ---------- loading gate: models are fetched, uploaded to the GPU and all shaders compiled BEFORE the race can start ----------
const BUILD='24.7',BOOT={ready:false,left:0,tot:0};
// the palace: far behind the north wall on its hill (the backdrop of the start straight) and once in the infield of the stadium
mapAdd('castle_keep',[[-46,5,400,Math.PI-.12,3.1]]);mapAdd('castle_keep_m',[[-118,-.4,40,Math.PI/2,1.2]],()=>{if(CASTLE.keep)CASTLE.keep.visible=false});
// belfries with pointed roofs on the bell tower: one on each pier, a big one over the arch
{const i=SEC.bellI,y0=EL[i],ox=W+KB+3.2,a=at(i,ox),b=at(i,-ox),c=at(i,0),ry=yawAt(i);
 mapAdd('bell_tower_top',[[a.x,y0+BELL.piv+4.3,a.z,ry,3.0],[b.x,y0+BELL.piv+4.3,b.z,ry,3.0],[c.x,y0+BELL.piv+5.1,c.z,ry,4.6,4.2]],()=>{BELLG.userData.g.traverse(o=>{if(o.isMesh&&o.material===patM)o.visible=false})})}
// v21.2: a download that hangs (mobile network, cold CDN) is asked again after 20 s under a new URL, a failed one after 0.8 s (once)
function hardy(L){const ld=L.load.bind(L);L.load=(u,ok,pr,er)=>{let done=false,tries=0;const go=url=>{const tm=setTimeout(()=>{if(!done&&tries<1){tries++;go(u+(u.includes('?')?'&':'?')+'r=1')}},20000);
  ld(url,g=>{if(done)return;done=true;clearTimeout(tm);ok(g)},pr,e=>{if(done)return;clearTimeout(tm);if(tries<1){tries++;setTimeout(()=>go(u+(u.includes('?')?'&':'?')+'r=1'),800)}else{done=true;er&&er(e)}})};go(u)};return L}
function loadSkins(){const L=hardy(new GLTFLoader());const one=()=>{BOOT.last=performance.now();BOOT.left--;const b=$('startBtn');if(!BOOT.ready&&b)b.textContent='Lädt … '+(BOOT.tot-BOOT.left)+'/'+BOOT.tot;if(BOOT.left<=0)requestAnimationFrame(()=>requestAnimationFrame(bootDone))};
  // v17 surface textures: small JPGs, loaded with the riders; each one is applied (and uploaded to the GPU) as soon as it is there
  {const TL=hardy(new T.TextureLoader());for(const [n,srgb,cb] of TXA){BOOT.left++;BOOT.tot++;TL.load('assets/tex/'+n+'.jpg?v='+BUILD,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;TX[n]=t;try{cb(t);R.initTexture(t)}catch(e){console.warn('tex',n,e)}one()},undefined,()=>one())}}
  for(const r of racers){const cfg=SKINS[r.name];if(!cfg||r.model.skin)continue;BOOT.left++;BOOT.tot++;cfg.file='assets/models/'+cfg.f+(r.me?'_lod0':'_lod1')+'.glb?v='+BUILD;
    // a rider model that arrives after the start screen still replaces its placeholder (and the minimap heads are taken again);
    // a failed download is tried once more (every one of the 12 riders up to five times, a request that hangs is asked again after 30 s under a new URL (the loader merges identical requests); the countdown waits for all 12 riders, see step()), so nobody races as a placeholder
    const ok=g=>{try{applySkin(r,g.scene,cfg);if(BOOT.ready){clearTimeout(MM.re);MM.re=setTimeout(()=>{MM.url=[];try{mkHeads()}catch(e){}},300)}}catch(e){console.warn('skin',r.name,e)}one()};
    let fin=false;const done1=g=>{if(fin)return;fin=true;g?ok(g):one()},tryLoad=n=>{if(fin)return;L.load(cfg.file+(n?'&r='+n:''),g=>done1(g),undefined,()=>{if(n<5)setTimeout(()=>tryLoad(n+1),1500);else done1(null)});setTimeout(()=>{if(!fin&&n<5)tryLoad(n+1)},n?20000:30000)};tryLoad(0)}
  // v22: rigged drivers (skeleton + 25 face morphs; AyVe, Queen Sirin): the car stays its own model. Attached as soon as both files are there.
  for(const [key,file] of[['ayve','assets/models/ayve2/ayve_game.glb'],['sirin','assets/models/sirin2/sirin_game.glb']]){BOOT.left++;BOOT.tot++;L.load(file+'?v='+BUILD,g=>{try{AYG[key]=g;for(const r of racers){const rd=r.model.rd;if(rd&&rd.dv&&(r.model.skin||{}).rig===key)ayveAttach(rd,rd.dv.root,key)}if(BOOT.ready){clearTimeout(MM.re);MM.re=setTimeout(()=>{MM.url=[];try{mkHeads()}catch(e){}},300)}}catch(e){console.warn('rig',key,e)}one()},undefined,()=>one())}
  BOOT.left++;BOOT.tot++;L.load('assets/models/veg/bande_seg.glb?v='+BUILD,g=>{try{let geo=null;g.scene.traverse(o=>{if(o.isMesh&&!geo)geo=o.geometry});bandeBuild(geo)}catch(e){console.warn('bande',e)}one()},undefined,()=>one());
  // only the Kronenwächter is needed for the countdown; every other Meshy model streams in after the start screen is ready (one after
  // the other, texture uploaded at once), so the riders get all the bandwidth and a model that is not there yet just uses its code shape
  const mshOne=(k,done)=>L.load('assets/models/items/'+k+'.glb?v='+BUILD,g=>{try{g.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.material.envMapIntensity=.8;if(k!=='bell'&&k!=='keep'&&k!=='guard')knall(o.material);if(k==='curse'){o.material.vertexColors=true;o.material.emissive.set('#1c0c30');o.material.emissiveIntensity=.5;o.material.metalness=.7;o.material.roughness=.3}if(k==='bell'){o.material.metalness=.3;o.material.roughness=.35;o.material.envMapIntensity=1.3;o.material.emissive.set('#b0602a');o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=.45}}});if(k==='curse')curseEyes(g.scene);MSH[k]=g.scene;mshLoaded(k);g.scene.traverse(o=>{if(o.isMesh&&o.material.map)R.initTexture(o.material.map)})}catch(e){console.warn('msh',k,e)}done()},undefined,done);
  BOOT.left++;BOOT.tot++;mshOne('guard',one);
  // v18: the fan characters of the stands (two detail levels of eight figures in one file) and their shared atlas
  BOOT.left++;BOOT.tot++;L.load('assets/models/map/fans.glb?v='+BUILD,g=>{try{fanBuild(g.scene)}catch(e){console.warn('fans',e)}one()},undefined,()=>one());
  BOOT.left++;BOOT.tot++;hardy(new T.TextureLoader()).load('assets/tex/fans_atlas.webp?v='+BUILD,t=>{try{fanTex(t);R.initTexture(t)}catch(e){console.warn('fans',e)}one()},undefined,()=>one());
  // v18: the castle garden (plants, their atlas and the bark picture) is there before the start, so its program is compiled in the warm-up
  BOOT.left++;BOOT.tot++;L.load('assets/models/map/garden.glb?v='+BUILD,g=>{try{gardenBuild(g.scene)}catch(e){console.warn('garden',e)}one()},undefined,()=>one());
  for(const [f,b] of[['garden_atlas.webp',0],['garden_bark.jpg',1]]){BOOT.left++;BOOT.tot++;hardy(new T.TextureLoader()).load('assets/tex/'+f+'?v='+BUILD,t=>{try{gardenTex(t,b);R.initTexture(t)}catch(e){console.warn('garden',e)}one()},undefined,()=>one())}
  BOOT.left++;BOOT.tot++;mshOne('bell',one);   // v18: the big bell has its own patina shader: it has to exist before the warm-up, so nothing compiles on the bridge
  MSH.queue=['worker','hammer','turbo','drone','gball','rball','mine','oil','comet','beetle','hook','double','curse','weather'];
  MSH.next=()=>{const k=MSH.queue.shift();if(k)mshOne(k,()=>setTimeout(MSH.next,30))};
  for(const f of VEG.files){BOOT.left++;BOOT.tot++;L.load('assets/models/veg/'+f+'.glb?v='+BUILD,g=>{try{let geo=null;g.scene.traverse(o=>{if(o.isMesh&&!geo)geo=o.geometry});if(geo.attributes.color_1){geo.setAttribute('color',geo.attributes.color_1);geo.deleteAttribute('color_1')}VEG.geo[f]=geo;vegBuild()}catch(e){console.warn('veg',e)}one()},undefined,()=>one())}
  if(!BOOT.tot)requestAnimationFrame(bootDone);setTimeout(bootDone,45000);BOOT.last=performance.now();const wd=setInterval(()=>{if(BOOT.ready)clearInterval(wd);else if(performance.now()-BOOT.last>20000)bootDone()},2000)}
// one hidden frame with everything visible and nothing culled: every shader variant (colour + shadow pass), mesh and texture is
// created now, so nothing has to be built when it first shows up mid-race (that was the freeze at the tunnel and at first sight of things)
const skinsReady=()=>racers.every(r=>r.model.skin||!SKINS[r.name]);
function warmUp(){const G=new T.Group(),mk=f=>{try{const o=f();if(o)G.add(o)}catch(e){}};
  for(const k in HANDMK)mk(HANDMK[k]);[mkDrone,()=>mkBall('gball'),()=>mkBall('rball'),mkMine,mkOil,mkHammer,mkBug,mkFake,()=>mkCrownM(1),()=>typeof mkComet==='function'?mkComet():null,()=>typeof mkCaps==='function'?mkCaps(1):null].forEach(mk);
  for(const k in fxM)for(const sh of [false,true]){const m=new T.Mesh(PG,fxM[k]);m.castShadow=m.receiveShadow=sh;G.add(m)}
  G.position.copy(cam.position);S.add(G);drawTidy(S);
  const hid=[],unc=[];(function walk(o){if(o.userData&&o.userData.dead)return;if(!o.visible){hid.push(o);o.visible=true}if(o.frustumCulled){unc.push(o);o.frustumCulled=false}for(const c of o.children)walk(c)})(S);
  try{comp.render()}catch(e){}
  hid.forEach(o=>o.visible=false);unc.forEach(o=>o.frustumCulled=true);S.remove(G);
  try{comp.render()}catch(e){}}   // the normal picture again at once: the warm-up picture (everything visible) must never reach the screen
function bootDone(){if(BOOT.ready)return;BOOT.ready=true;try{bellZone()}catch(e){}try{guardInit()}catch(e){console.warn('guard',e)}try{warmUp()}catch(e){}IKEYS.forEach(bakeIcon);try{mkHeads()}catch(e){console.warn('heads',e)}if(MSH.next)setTimeout(MSH.next,200);setTimeout(mapNext,60);const b=$('startBtn');b.disabled=false;b.textContent='Jetzt spielen';PERF.skip=40}
try{const n=JSON.parse(localStorage.getItem('ta_save_v1')||'{}').rider;if(n)riderSet(n)}catch(e){}   // v21.8: the saved rider takes the player's place BEFORE the models load (he gets the detailed lod0 file)
loadSkins();
// make sure the newest build is running: a home-screen app can hold on to the previous page for a few minutes after an update
if(location.protocol==='https:')fetch('sw.js?t='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=/turbo-arena-v([\d-]+)/.exec(t);if(!m)return;const v=m[1].replace(/-/g,'.');
  let seen=null;try{seen=sessionStorage.getItem('ta_upd')}catch(e){}if(v!==BUILD&&seen!==v&&RACE.wait){try{sessionStorage.setItem('ta_upd',v)}catch(e){}location.replace(location.pathname+'?v='+v)}}).catch(()=>{});
let st=racers[0];
const traps=[],drones=[],waves=[];
const RACE={t:0,go:false,cd:3.6,lastC:4,gasAt:null,fin:false,wait:true,charge:false};

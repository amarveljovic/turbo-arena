// ---------- loading gate: models are fetched, uploaded to the GPU and all shaders compiled BEFORE the race can start ----------
const BOOT={ready:false,left:0,tot:0};
// runs fn; a broken file must never stop the start
function safely(what,fn){try{fn()}catch(e){console.warn(what,e)}}

// v21.2: a download that hangs (mobile network, cold CDN) is asked again after 20 s under a new URL, a failed one after 0.8 s (once)
function hardy(loader){
  const load=loader.load.bind(loader),again=u=>u+(u.includes('?')?'&':'?')+'r=1';
  loader.load=(u,ok,progress,fail)=>{
    let done=false,tries=0;
    const go=url=>{
      const timer=setTimeout(()=>{if(!done&&tries<1){tries++;go(again(u))}},20000);
      load(url,
        res=>{if(done)return;done=true;clearTimeout(timer);ok(res)},
        progress,
        e=>{if(done)return;clearTimeout(timer);if(tries<1){tries++;setTimeout(()=>go(again(u)),800)}else{done=true;if(fail)fail(e)}});
    };
    go(u);
  };
  return loader;
}
const LOADER={glb:hardy(new GLTFLoader()),tex:hardy(new T.TextureLoader())};
const firstGeometry=gltf=>{let geo=null;gltf.scene.traverse(o=>{if(o.isMesh&&!geo)geo=o.geometry});return geo};

// ---------- boot jobs: every one of them has to finish (or fail) before the start button is released ----------
function bootStep(){
  BOOT.last=performance.now();BOOT.left--;
  const b=$('startBtn');if(!BOOT.ready&&b)b.textContent='Lädt … '+(BOOT.tot-BOOT.left)+'/'+BOOT.tot;
  $('travelBar').style.width=Math.round((BOOT.tot-BOOT.left)/BOOT.tot*100)+'%';
  if(BOOT.left<=0)requestAnimationFrame(()=>requestAnimationFrame(bootDone));
}
function bootJob(run){BOOT.left++;BOOT.tot++;run(bootStep)}
// what a track package gets in TRACK.load(): files it needs before the start
const JOB={
  glb(file,use){bootJob(done=>LOADER.glb.load(fileUrl('models/'+file+'.glb'),g=>{safely(file,()=>use(g));done()},undefined,done))},
  tex(file,use){bootJob(done=>LOADER.tex.load(fileUrl('tex/'+file),t=>{safely(file,()=>{use(t);R.initTexture(t)});done()},undefined,done))},
  item(key){bootJob(done=>loadItemModel(key,done))},
};
// v17 surface textures: each one is applied as soon as it is there (TXA: list of [name, colour texture?, use(texture)])
function loadSurfaces(){
  for(const [name,srgb,use] of TXA)JOB.tex(name+'.jpg',t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;TX[name]=t;use(t)});
}

// ---------- riders ----------
// minimap heads are pictures of the models: taken again when a model arrives late
function retakeHeads(){if(!BOOT.ready)return;clearTimeout(MM.re);MM.re=setTimeout(()=>{MM.url=[];safely('heads',mkHeads)},300)}
// a rider model that arrives after the start screen still replaces its placeholder; a failed or hanging download is asked again up to
// five times (new URL each time: the loader merges identical requests). The countdown waits for all twelve (see step()).
function loadRider(r){
  const cfg=SKINS[r.name];if(!cfg||r.model.skin)return;
  cfg.file=fileUrl('models/'+cfg.f+(r.me?'_lod0':'_lod1')+'.glb');
  bootJob(done=>{
    let fin=false;
    const end=g=>{if(fin)return;fin=true;if(g){safely('skin '+r.name,()=>{applySkin(r,g.scene,cfg);retakeHeads()})}done()};
    const attempt=n=>{
      if(fin)return;
      LOADER.glb.load(cfg.file+(n?'&r='+n:''),end,undefined,()=>{if(n<5)setTimeout(()=>attempt(n+1),1500);else end(null)});
      setTimeout(()=>{if(!fin&&n<5)attempt(n+1)},n?20000:30000);
    };
    attempt(0);
  });
}
// v22: rigged drivers (skeleton + 25 face morphs; AyVe, Queen Sirin): the car stays its own model. Attached as soon as both files are there.
const RIGS=[['ayve','ayve2/ayve_game'],['sirin','sirin2/sirin_game']];
function loadRig(key,file){
  JOB.glb(file,g=>{
    AYG[key]=g;
    for(const r of racers){const rd=r.model.rd;if(rd&&rd.dv&&(r.model.skin||{}).rig===key)ayveAttach(rd,rd.dv.root,key)}
    retakeHeads();
  });
}

// ---------- item models ----------
// Only the guard is needed for the countdown; the others stream in after the start screen is ready (one after the other, texture
// uploaded at once), so the riders get all the bandwidth. A model that is not there yet just uses its code shape.
const PLAIN_LOOK=['bell','keep','guard'];   // no extra colour boost for these
function loadItemModel(key,done){
  LOADER.glb.load(fileUrl('models/items/'+key+'.glb'),g=>{
    safely('item '+key,()=>{
      g.scene.traverse(o=>{
        if(!o.isMesh)return;
        const m=o.material;o.castShadow=false;m.envMapIntensity=.8;
        if(!PLAIN_LOOK.includes(key))knall(m);
        if(key==='curse'){m.vertexColors=true;m.emissive.set('#1c0c30');m.emissiveIntensity=.5;m.metalness=.7;m.roughness=.3}
        if(key==='bell'){m.metalness=.3;m.roughness=.35;m.envMapIntensity=1.3;m.emissive.set('#b0602a');m.emissiveMap=m.map;m.emissiveIntensity=.45}
      });
      if(key==='curse')curseEyes(g.scene);
      MSH[key]=g.scene;mshLoaded(key);
      g.scene.traverse(o=>{if(o.isMesh&&o.material.map)R.initTexture(o.material.map)});
    });
    done();
  },undefined,done);
}
MSH.queue=['hammer','turbo','drone','gball','rball','mine','oil','comet','beetle','hook','double','curse','weather'];
MSH.next=()=>{const key=MSH.queue.shift();if(key)loadItemModel(key,()=>setTimeout(MSH.next,30))};

function loadAll(){
  loadSurfaces();
  racers.forEach(loadRider);
  for(const [key,file] of RIGS)loadRig(key,file);
  JOB.glb('veg/bande_seg',g=>bandeBuild(firstGeometry(g)));
  JOB.item('guard');
  // v18: the fan characters of the stands (two detail levels of eight figures in one file) and their shared atlas
  JOB.glb('map/fans',g=>fanBuild(g.scene));
  JOB.tex('fans_atlas.webp',fanTex);
  TRACK.load(JOB);
  if(!BOOT.tot)requestAnimationFrame(bootDone);
  // no gate for ever: 45 s at most, or 20 s without any progress
  setTimeout(bootDone,45000);BOOT.last=performance.now();
  const watch=setInterval(()=>{if(BOOT.ready)clearInterval(watch);else if(performance.now()-BOOT.last>20000)bootDone()},2000);
}

// ---------- warm-up ----------
// one hidden frame with everything visible and nothing culled: every shader variant (colour + shadow pass), mesh and texture is
// created now, so nothing has to be built when it first shows up mid-race (that was the freeze at the tunnel and at first sight of things)
const skinsReady=()=>racers.every(r=>r.model.skin||!SKINS[r.name]);
function warmUp(){
  const G=new T.Group(),show=make=>{try{const o=make();if(o)G.add(o)}catch(e){}};
  for(const k in HANDMK)show(HANDMK[k]);
  [mkDrone,()=>mkBall('gball'),()=>mkBall('rball'),mkMine,mkOil,mkHammer,mkBug,mkFake,()=>mkCrownM(1),mkComet,()=>mkCaps(1)].forEach(show);
  for(const k in fxM)for(const sh of [false,true]){const m=new T.Mesh(PG,fxM[k]);m.castShadow=m.receiveShadow=sh;G.add(m)}
  G.position.copy(cam.position);S.add(G);drawTidy(S);
  const hidden=[],culled=[];
  (function walk(o){
    if(o.userData&&o.userData.dead)return;
    if(!o.visible){hidden.push(o);o.visible=true}
    if(o.frustumCulled){culled.push(o);o.frustumCulled=false}
    for(const c of o.children)walk(c);
  })(S);
  try{comp.render()}catch(e){}
  hidden.forEach(o=>o.visible=false);culled.forEach(o=>o.frustumCulled=true);S.remove(G);
  try{comp.render()}catch(e){}   // the normal picture again at once: the warm-up picture (everything visible) must never reach the screen
}
function bootDone(){
  if(BOOT.ready)return;BOOT.ready=true;
  safely('track',TRACK.ready);safely('guard',guardInit);safely('warm-up',warmUp);
  IKEYS.forEach(bakeIcon);safely('heads',mkHeads);
  if(MSH.next)setTimeout(MSH.next,200);
  setTimeout(mapNext,60);
  const b=$('startBtn');b.disabled=false;b.textContent='Jetzt spielen';PERF.skip=40;safely('menu',menuReady);
}

// v21.8: the saved rider takes the player's place BEFORE the models load (he gets the detailed lod0 file)
try{const n=JSON.parse(localStorage.getItem('ta_save_v1')||'{}').rider;if(n)riderSet(n)}catch(e){}
loadAll();

// make sure the newest build is running: a home-screen app can hold on to the previous page for a few minutes after an update
if(location.protocol==='https:')fetch('sw.js?t='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(t=>{
  const m=/turbo-arena-v([\d-]+)/.exec(t);if(!m)return;
  const v=m[1].replace(/-/g,'.');let seen=null;try{seen=sessionStorage.getItem('ta_upd')}catch(e){}
  if(v!==BUILD&&seen!==v&&RACE.wait){try{sessionStorage.setItem('ta_upd',v)}catch(e){}location.replace(location.pathname+'?v='+v)}
}).catch(()=>{});

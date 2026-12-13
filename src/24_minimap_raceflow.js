// ---------- v16 minimap: head portraits taken once from each rider's own model; position from race progress (so bridge and
// underpass never mix up), smoothed; a confirmed hit wobbles the head once (separate from the position) ----------
const MM={url:[],g:[],w:[],d:[]};
function mkHeads(){const sz=72,rt=new T.WebGLRenderTarget(sz,sz);rt.texture.colorSpace=T.SRGBColorSpace;const sc=new T.Scene();sc.add(new T.HemisphereLight('#ffffff','#6a6f80',2.4));const dl=new T.DirectionalLight('#fff4e0',2.6);dl.position.set(.6,1.4,2);sc.add(dl);
  const hc=new T.PerspectiveCamera(28,1,.05,60),px=new Uint8Array(sz*sz*4),cv=document.createElement('canvas');cv.width=cv.height=sz;const c2=cv.getContext('2d'),id=c2.createImageData(sz,sz),cc=new T.Color();R.getClearColor(cc);const ca=R.getClearAlpha(),v=new T.Vector3();
  for(const r of racers){const m=r.model,K=m.K,par=K.parent,pos=K.position.clone(),ry=K.rotation.y,src=m.skinRoot||m.B;K.position.set(0,0,0);K.rotation.y=0;sc.add(K);K.updateMatrixWorld(true);
    let y1=-1e9,y0=1e9;src.traverse(o=>{if(o.isMesh&&o.visible){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>y1)y1=v.y;if(v.y<y0)y0=v.y}}});
    const hh=y1-y0,cut=y1-hh*.2;let sx=0,sz2=0,sy=0,n=0;src.traverse(o=>{if(o.isMesh&&o.visible){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=2){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>cut){sx+=v.x;sy+=v.y;sz2+=v.z;n++}}}});
    let hx=sx/n,hy=sy/n,hz=sz2/n,d=hh*.62;const rgh=m.rd&&m.rd.dv&&m.rd.dv.rg;if(rgh){const hp=rgh.bones.Head.getWorldPosition(new T.Vector3());hx=hp.x;hy=hp.y+.1;hz=hp.z+.03;d=.95}   // v22: AyVe's icon looks at his real head (bone), not at the top of the car
    hc.position.set(hx+d*.18,hy+d*.12,hz+d);hc.lookAt(hx,hy-hh*.02,hz);
    R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(sc,hc);R.readRenderTargetPixels(rt,0,0,sz,sz,px);R.setRenderTarget(null);
    for(let y=0;y<sz;y++)id.data.set(px.subarray((sz-1-y)*sz*4,(sz-y)*sz*4),y*sz*4);c2.clearRect(0,0,sz,sz);c2.putImageData(id,0,0);MM.url.push(cv.toDataURL());
    sc.remove(K);par.add(K);K.position.copy(pos);K.rotation.y=ry}
  R.setClearColor(cc,ca);rt.dispose();mmBuild()}
function mmBuild(){const NS='http://www.w3.org/2000/svg',el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
  const g=$('mDots');g.innerHTML='';$('mMe').style.display='none';const defs=el('defs',{},g);el('circle',{r:1},el('clipPath',{id:'mmc',clipPathContentUnits:'objectBoundingBox'},defs));
  const order=racers.filter(r=>!r.me).concat(racers.filter(r=>r.me));MM.g=[];MM.w=[];
  for(const r of order){const k=racers.indexOf(r),R0=r.me?9:7,o=el('g',{},g),w=el('g',{},o);
    if(r.me)el('circle',{class:'me-ring',r:R0+1.5,fill:'none',stroke:'#fff','stroke-width':2.5},w);
    el('circle',{r:R0+1,fill:r.col,stroke:r.me?'#fff':'#1b2a4a','stroke-width':r.me?2.4:1.2},w);el('circle',{r:R0-.4,fill:'#2b3550'},w);
    if(MM.url[k]){const im=el('image',{href:MM.url[k],x:-R0,y:-R0,width:2*R0,height:2*R0,'clip-path':'circle('+(R0-.4)+'px)'},w);im.style.clipPath='circle(50%)'}
    MM.g[k]=o;MM.w[k]=w;MM.d[k]=undefined}}
function mmTick(dt,t){if(!MAPF||!MM.g.length)return;for(let k=0;k<racers.length;k++){const r=racers[k],o=MM.g[k];if(!o)continue;
    const pr=r.fin?LEN*LAPS:r.prog;if(MM.d[k]===undefined||Math.abs(pr-MM.d[k])>60)MM.d[k]=pr;else MM.d[k]+=(pr-MM.d[k])*Math.min(1,dt*9);
    let s=((MM.d[k]%LEN)+LEN)%LEN,lo=0,hi=N-1;while(lo<hi){const mi=(lo+hi+1)>>1;if(L[mi]<=s)lo=mi;else hi=mi-1}const i=lo,j=(i+1)%N,seg=(j?L[j]:LEN)-L[i],f=seg>0?Math.min(1,(s-L[i])/seg):0;
    const [a,b]=MAPF(P[i].x+(P[j].x-P[i].x)*f,P[i].z+(P[j].z-P[i].z)*f);o.setAttribute('transform','translate('+a+' '+b+')');
    if(r.mmWob>0){r.mmWob-=dt;const kk=Math.max(0,r.mmWob/.6);MM.w[k].setAttribute('transform','rotate('+(Math.sin((.6-r.mmWob)*30)*24*kk).toFixed(1)+') scale('+(1+.18*kk).toFixed(2)+')');if(r.mmWob<=0)MM.w[k].removeAttribute('transform')}}}

// start grid: the player keeps the back row; the eleven rivals are drawn into a new order for every race
function reset(){ceStop();const ord=[...Array(11).keys()];for(let i=10;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]]}
  racers.forEach((r,k)=>{const q=k===0?0:ord[k-1],slot=k===0?PLAYER_SLOT:(q<PLAYER_SLOT?q:q+1);const s=mkState(r.id,...GRID[slot]);Object.assign(r,s);
    r.hamMesh.visible=false;if(r.comet)r.comet.visible=false;r.model.B.visible=true;
    if(!r.me){const q=r.id;r.ai={t:0,line:-7+((q*5.3)%14),wf:.12+((q*.37)%.25),ph:q*1.7,err:.018+((q*.013)%.03),boxSkill:.6+((q*.11)%.32),inside:2.5+((q*1.7)%4),padSkill:.5+((q*.23)%.45),rampSkill:.4+((q*.31)%.5),trickSkill:.5+((q*.19)%.45),sight:.6+((q*.07)%.35),react:.12+((q*.05)%.2),
      wide:0,wideO:0,boxRow:-1,boxGo:false,boxO:0,padI:-1,padGo:false,rampI:-1,rampGo:false,drift:0,driftCool:2+Math.random()*4,useT:0,hamAt:null,hamFor:null,pass:0,passO:0,trickWait:0}}});
  traps.splice(0).forEach(t=>S.remove(t.mesh));X16.splice(0).forEach(o=>S.remove(o.m));GUARD.list.forEach(q=>{q.r=null;q.g.visible=false});drones.splice(0).forEach(d=>S.remove(d.mesh));waves.splice(0).forEach(w=>S.remove(w.m));balls.splice(0).forEach(b=>S.remove(b.m));
  boxes.forEach(b=>{b.t=0;b.m.scale.setScalar(.01)});critters.forEach(c=>c.hit.clear());
  $('tint').className=HUDC.tint='';
  FW.stop();SKID.clear();Object.assign(RACE,{t:0,go:false,droneN:0,droneMax:2+(Math.random()<.5?1:0),cd:3.6,lastC:4,gasAt:null,fin:false,fw:false,charge:false,srBusy:0,rain:0,rainBy:null,hold:0,id:Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),credit:null});st=racers[0];
  setLamps(0,false);$('res').classList.remove('on');gemHud(true);gems.forEach(g=>{g.m.visible=true;g.t=0});camInit=false;big.classList.remove('on');
  hudItem();$('inc').classList.remove('on');resT=0;standings()}
function standings(){for(const r of racers)r.prog=r.fin?1e7-r.finT*100:progOf(r);const s=[...racers].sort((a,b)=>b.prog-a.prog);s.forEach((r,i)=>r.place=i+1);return s}
function finish(r){r.fin=true;r.finT=RACE.t;r.dDir=0;r.pick=false;
  if(!r.me)return;const tot=r.laps.reduce((a,b)=>a+b,0);let rec=false;if(bestTot===null||tot<bestTot){bestTot=tot;rec=true;try{localStorage.setItem('turboArenaBest2',tot)}catch(e){}}
  if(SAVE.credit(RACE.id,r.gems,r.place,tot))RACE.credit=r.gems;saveHud();
  RACE.fin=true;RACE.rec=rec;shout(r.place+'. Platz!');elPlay('finish',.6);for(let k=0;k<5;k++)setTimeout(()=>firework(r.x+(Math.random()-.5)*60,30+Math.random()*25,r.z+(Math.random()-.5)*60,40),k*260);
  setTimeout(()=>{if(!RACE.fin)return;big.classList.remove('on');ceStart()},2400)}   // v21.8: podium ceremony first, the result card comes up at its end  // v20.6: 2.4 s to see AyVe's face first (a restart inside these 2.4 s must not bring the old result card up)
function fillResults(){const r=st,tot=r.laps.reduce((a,b)=>a+b,0),S=standings(),top=S.slice(0,3),pod=$('podium'),ol=$('rLaps'),head=q=>MM.url[racers.indexOf(q)],k=RACE.id+top.map(q=>q.id).join();
  if(pod.dataset.k!==k){pod.dataset.k=k;pod.innerHTML=[1,0,2].map(i=>{const q=top[i];if(!q)return '';const u=head(q);return '<div class="p'+(i+1)+(q.me?' me':'')+'">'+(u?'<img src="'+u+'" alt="">':'')+'<span>'+q.name+'</span><i style="height:'+[58,42,30][i]+'px">'+(i+1)+'</i></div>'}).join('')}
  $('rTot').textContent=r.place+'. Platz · '+fmt(tot);
  const eta=q=>q.fin?q.finT:RACE.t+Math.max(0,LEN*LAPS-progOf(q))/Math.max(18,q.spd||0),t1=eta(S[0]);   // gap to the leader; not finished = estimate from distance left and speed
  if(ol.dataset.k!==RACE.id){ol.dataset.k=RACE.id;ol.innerHTML='';S.forEach((q,i)=>{const li=document.createElement('li');li.dataset.id=q.id;li.style.setProperty('--i',i);if(q.me)li.className='me';li.innerHTML='<b></b><img alt=""><span>'+q.name+'</span><em></em>';ol.append(li)})}
  S.forEach(q=>{const li=ol.querySelector('[data-id="'+q.id+'"]'),im=li.children[1],u=head(q);li.style.order=q.place;li.children[0].textContent=q.place;if(u&&im.getAttribute('src')!==u)im.src=u;
    li.children[3].textContent=q.place===1?(q.fin?fmt(q.finT):'vorn'):(q.fin?'':'~')+'+'+Math.max(0,eta(q)-t1).toFixed(1).replace('.',',')+' s'});
  $('rBest').innerHTML='<span>⏱</span> Beste Runde <b>'+fmt(Math.min(...r.laps))+'</b>'+(RACE.rec?'':bestTot?' · Rekord <b>'+fmt(bestTot)+'</b>':'')+'<small>'+r.laps.map(fmt).join(' · ')+'</small>';
  $('rRec').classList.toggle('on',!!RACE.rec);
  if(RACE.cu!==RACE.id){RACE.cu=RACE.id;const c=RACE.credit,g=SAVE.d.gems;$('rGems').innerHTML=(c!==null&&c!==undefined?'💎 +<b id="rGa">0</b> · ':'')+'Guthaben <b id="rGb">'+(c?g-c:g)+'</b>';
    setTimeout(()=>{countUp($('rGa'),0,c);countUp($('rGb'),g-(c||0),g)},900)}}
function countUp(el,a,b){if(!el||a===b){if(el)el.textContent=b;return}let t=0;const iv=setInterval(()=>{t+=.04;const k=Math.min(1,t/1.2);el.textContent=Math.round(a+(b-a)*(1-(1-k)*(1-k)));if(k>=1)clearInterval(iv)},40)}
function confetti(){const c=$('rConf'),col=['#ffd23a','#2b4fd8','#ff2fa0','#fff3b0','#5ff2ff'];c.innerHTML='';for(let i=0;i<44;i++){const e=document.createElement('i');e.style.cssText='left:'+Math.random()*100+'%;background:'+col[i%5]+';animation-delay:'+(Math.random()*.9).toFixed(2)+'s;animation-duration:'+(2.4+Math.random()*1.4).toFixed(2)+'s;--dx:'+((Math.random()-.5)*18).toFixed(1)+'vw';c.append(e)}setTimeout(()=>{c.innerHTML=''},5000)}
function restart(){clearTouch();reset();PERF.n=0;PERF.hit.length=0;RACE.wait=false;PAUSED=false;$('pause').classList.remove('on');$('start').classList.remove('on')}
$('again').addEventListener('click',restart);$('rMenu').addEventListener('click',()=>{clearTouch();reset();PERF.n=0;PERF.hit.length=0;RACE.wait=true;$('start').classList.add('on')});

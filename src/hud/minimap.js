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


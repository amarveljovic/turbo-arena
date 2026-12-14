function setupMap(){
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
  const s=96/Math.max(x1-x0,z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;MAPF=(x,z)=>[(-(x-cx)*s).toFixed(1),(-(z-cz)*s).toFixed(1)];
  let d='';for(let i=0;i<=N;i+=4){const [a,b]=MAPF(P[i%N].x,P[i%N].z);d+=(i?'L':'M')+a+' '+b}d+='Z';['mT0','mT1','mT2'].forEach(id=>$(id).setAttribute('d',d));
  {const [a,b]=MAPF(P[0].x,P[0].z);$('mStart').setAttribute('transform','translate('+a+' '+b+') rotate('+(yawAt(0)*180/Math.PI)+')')}
  {const seg=(i0,i1,o=0)=>{let d='';for(let i=i0;i<=i1;i+=4){const p=at(i,o);const [a,b]=MAPF(p.x,p.z);d+=(i===i0?'M':'L')+a+' '+b}return d};const br=seg(SEC.bridge0-60,SEC.bridge1+60);$('mBrO').setAttribute('d',br);$('mBrW').setAttribute('d',br);$('mBr').setAttribute('d',br);$('mDeck').setAttribute('d',seg(DK.i0+6,DK.i0+DK.tot-6,(DK.o0+DK.o1)/2+3))}
  {let td='';for(let i=SEC.tun0;i<=SEC.tun1;i+=4){const [a,b]=MAPF(P[i].x,P[i].z);td+=(i===SEC.tun0?'M':'L')+a+' '+b}$('mTun').setAttribute('d',td)}
  mmBuild()}
let MAPF=null;

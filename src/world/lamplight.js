// ---------- lamp light without real lamps ----------
// A night track has hundreds of lanterns; real lights would be far too slow. Every lamp is only a point in a list: while the
// scenery is built, each vertex (road, land, edges) and each placed prop asks litAt() how much light arrives there and stores it
// (attribute aLit, added in core/forge.js). At race time that costs nothing. Riders ask once per picture (riderLight).
const LAMPS={list:[],cell:16,grid:new Map(),key:(a,b)=>(a+4096)*8192+b+4096};
function addLamp(x,y,z,color='#ffb45a',reach=12,power=1){const c=new T.Color(color),l={x,y,z,r:c.r*power,g:c.g*power,b:c.b*power,reach,w:1/(reach*reach)},q=LAMPS.cell;LAMPS.list.push(l);
  for(let a=Math.floor((x-reach)/q);a<=Math.floor((x+reach)/q);a++)for(let b=Math.floor((z-reach)/q);b<=Math.floor((z+reach)/q);b++){const k=LAMPS.key(a,b),L=LAMPS.grid.get(k);if(L)L.push(l);else LAMPS.grid.set(k,[l])}return l}
// light at a point, optionally for a surface that faces (nx,ny,nz); result in out[o..o+2]
function litAt(x,y,z,out,o=0,nx=0,ny=0,nz=0){let r=0,g=0,b=0;const L=LAMPS.grid.get(LAMPS.key(Math.floor(x/LAMPS.cell),Math.floor(z/LAMPS.cell)));
  if(L)for(const l of L){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz,f=1-d2*l.w;if(f<=0)continue;let k=f*f;if(nx||ny||nz){const c=(dx*nx+dy*ny+dz*nz)/Math.sqrt(d2+.01);k*=Math.max(0,.35+.65*c)}r+=l.r*k;g+=l.g*k;b+=l.b*k}
  out[o]=r;out[o+1]=g;out[o+2]=b;return out}
const litByte=v=>Math.min(255,Math.sqrt(v)*85);   // how aLit is stored in a byte (the shader squares it again)

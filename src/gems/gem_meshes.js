// collectibles: floating cyan crystals in short rows
// v18 (reference 09): size, outline, place, hover height, spacing and collecting are untouched; only the surface is finer. Every
// facet has its own turquoise tone (upper ones a little lighter, lower ones a little darker) and two upper facets carry a narrow
// soft reflex (a strip that is bright in the middle and fades into the facet colour, part of the same mesh)
const gems=[];let gemI=null;{const gm=mat('#5ff2ff',{roughness:.15,metalness:.1,emissive:'#19b6e0',emissiveIntensity:.7,vertexColors:true});
 gm.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;')};gm.customProgramCacheKey=()=>'gem18';
 const gg=(()=>{const g=new T.OctahedronGeometry(.55,0),p=g.attributes.position,pos=[],nor=[],colr=[],up=[[1.1,1.03,1],[.98,1.05,1.02],[1.18,1.02,.99],[.93,1,1.04]],lo=[[.7,.74,.8],[.58,.68,.78],[.78,.76,.83],[.64,.67,.75]],x1=v3(),x2=v3();let u=0,l=0;
   const tri=(n,a,ca,b,cb,c,cc)=>{if(x1.subVectors(b,a).cross(x2.subVectors(c,a)).dot(n)<0){const q=b,qc=cb;b=c;cb=cc;c=q;cc=qc}for(const [q,k] of[[a,ca],[b,cb],[c,cc]]){pos.push(q.x,q.y,q.z);nor.push(n.x,n.y,n.z);colr.push(k[0],k[1],k[2])}};
   for(let f=0;f<p.count/3;f++){const A=v3().fromBufferAttribute(p,f*3),B=v3().fromBufferAttribute(p,f*3+1),C=v3().fromBufferAttribute(p,f*3+2),n=B.clone().sub(A).cross(C.clone().sub(A)).normalize(),top=A.y+B.y+C.y>0,c=top?up[u++%4]:lo[l++%4];
     tri(n,A,c,B,c,C,c);
     if(top&&u%2===1){const ap=[A,B,C].find(q=>q.y>.1),bs=[A,B,C].filter(q=>q.y<=.1),E=bs[0],F=bs[1],d=F.clone().sub(E).normalize(),Q=t=>E.clone().lerp(ap,t).lerp(F,.2).addScaledVector(n,.006),w=.05,hi=[1.9,1.36,1.26];
       const a0=Q(.2),a1=Q(.78),L0=a0.clone().addScaledVector(d,-w),R0=a0.clone().addScaledVector(d,w),L1=a1.clone().addScaledVector(d,-w*.5),R1=a1.clone().addScaledVector(d,w*.5);
       tri(n,L0,c,a0,hi,a1,hi);tri(n,L0,c,a1,hi,L1,c);tri(n,a0,hi,R0,c,R1,c);tri(n,a0,hi,R1,c,a1,hi)}}
   const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('color',new T.Float32BufferAttribute(colr,3));return o})();
 [[60,-5],[520,6],[880,-6],[1180,4],[1560,-4],[1950,5],[2280,-3]].forEach(([i,o])=>{for(let k=0;k<4;k++){const j=i+k*6;const m=new T.Object3D();m.position.copy(at(j,o,1.1+rampH(j,o)));m.scale.y=1.4;gems.push({m,i:j,o,t:0,y:m.position.y})}})
 gemI=new T.InstancedMesh(gg,gm,gems.length);gemI.frustumCulled=false;gemI.castShadow=false;gemI.receiveShadow=false;S.add(gemI)}

// ---------- the two Blender models of this track (bell, tunnel workers) ----------
// workers: more saturated and a little self-light, so they look bright in the shade; bell: warm bronze
function tuneModel(root,bright){root.traverse(o=>{if(!o.isMesh)return;const m=o.material;o.castShadow=false;m.envMapIntensity=.8;
  if(!bright){Object.assign(m,{metalness:.3,roughness:.35,envMapIntensity:1.3,emissiveMap:m.map,emissiveIntensity:.45});m.emissive.set('#b0602a');return}
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float lq=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=clamp(mix(vec3(lq),diffuseColor.rgb,1.55)*1.1,0.,1.);}')};
  m.customProgramCacheKey=()=>'bright';if(m.map){m.emissive.set('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.2}});return root}
// a copy as large as wanted (longest side), standing on its lowest point in the middle
function fitModel(root,size){const o=root.clone();o.updateMatrixWorld(true);const box=new T.Box3().setFromObject(o),d=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),s=size/Math.max(d.x,d.y,d.z);
  o.scale.setScalar(s);o.position.set(-c.x*s,-box.min.y*s,-c.z*s);const g=new T.Group();g.add(o);return g}

// v18: the big bell on the bridge. The streamed model becomes as wide as its hit circle (lip = 2 x BELL.r), gets a light patina (own
// material, the item bell keeps its look) and a subtle crown relief on both faces that follows the curved surface.
function bell18(m){m.updateMatrixWorld(true);const inv=m.matrixWorld.clone().invert(),bb=new T.Box3().setFromObject(m).applyMatrix4(inv),sz=bb.getSize(new T.Vector3()),H=sz.y,sx=2*BELL.r*1.04/Math.max(sz.x,sz.z),sy=1.12;
  let r1=0,r2=0;const v=new T.Vector3();
  m.traverse(o=>{if(!o.isMesh)return;const M=inv.clone().multiply(o.matrixWorld),ps=o.geometry.attributes.position;
    for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i).applyMatrix4(M);const h=v.y/H,r=Math.hypot(v.x,v.z);if(h>.2&&h<.3)r1=Math.max(r1,r);else if(h>.5&&h<.6)r2=Math.max(r2,r)}
    const mm=o.material.clone();mm.onBeforeCompile=sh=>{sh.uniforms.uBM={value:M};sh.uniforms.uBH={value:H};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uBM;varying vec3 vBP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBP=(uBM*vec4(position,1.)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBH;varying vec3 vBP;\nfloat bellPat(){float h=vBP.y/uBH,a=atan(vBP.z,vBP.x),n=sin(a*7.+h*9.)*.5+sin(a*13.-h*5.3)*.3+sin(a*29.+h*17.)*.2;float lip=smoothstep(.17,.02,h),top=smoothstep(.56,.84,h),st=smoothstep(.25,.9,n*.5+.5)*smoothstep(.06,.5,h)*smoothstep(.95,.6,h);return clamp(lip*.5+top*.4+st*.3,0.,1.)*(.6+.4*(n*.5+.5));}')
        .replace('#include <map_fragment>','#include <map_fragment>\nfloat bpt=bellPat();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.72,.62),bpt*.44);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.10,.22,.19),bpt*.6);')};
    mm.customProgramCacheKey=()=>'bell18';o.material=mm});
  m.scale.set(sx,sy,sx);
  // crown relief: bent onto the cone between the two measured radii
  const yc=.4*H,rAt=y=>(r1+(r2-r1)*((y/H-.25)/.3))*sx,S=1.55,sh=new T.Shape();[[-.4,-.2],[-.47,.26],[-.22,.02],[0,.4],[.22,.02],[.47,.26],[.4,-.2]].forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const gs=[new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false}),new T.BoxGeometry(.92,.13,.06,10,1,1).translate(0,-.3,.03)];for(const [x,y] of[[-.47,.31],[0,.46],[.47,.31]])gs.push(new T.SphereGeometry(.07,8,6).scale(1,1,.6).translate(x,y,.03));
  const cg=kitMerge(gs),ps=cg.attributes.position;
  for(let i=0;i<ps.count;i++){const x=ps.getX(i)*S,y=ps.getY(i)*S,z=ps.getZ(i)*S,R=rAt(yc+y/sy)-.02+z,a=x/R;ps.setXYZ(i,R*Math.sin(a),yc*sy+y,R*Math.cos(a))}
  cg.computeVertexNormals();const cm=mat('#cf8f58',{metalness:.6,roughness:.36,emissive:'#6a3512',emissiveIntensity:.3});
  for(const ry of[0,Math.PI]){const c=new T.Mesh(cg,cm);c.rotation.y=ry;c.castShadow=false;c.userData.keep=true;m.add(c);c.scale.set(1/sx,1/sy,1/sx)}}


// ---------- night over the dream world: moon light, sky dome, stars, sleeping moon, aurora, shooting stars, sea of clouds ----------
// The whole sky travels with the viewer (SKY.g), so it is always endlessly far away. Moon and jump on the ridge line up: whoever
// takes the big ramp flies towards the moon.
const MOON=v3(.66,.2,.75).normalize(),SUND=v3(.58,.78,.42).normalize(),NIGHT={fog:'#4b4fb4',rim:'#a9b8ff'};
const hemi=new T.HemisphereLight('#9fb0ff','#6a4a9a',1.35);S.add(hemi);
const sun=new T.DirectionalLight('#cfdcff',2.1);sun.castShadow=true;{const n=Math.min(innerWidth,innerHeight)>700?2048:1536;sun.shadow.mapSize.set(n,n)}
const sc=sun.shadow.camera;sc.left=sc.bottom=-46;sc.right=sc.top=46;sc.near=1;sc.far=300;sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;sun.shadow.radius=2.5;S.add(sun,sun.target);
const SHX=v3(0,1,0).cross(SUND).normalize(),SHY=SUND.clone().cross(SHX);   // the axes of the shadow map (render.js moves it in whole pixels)
S.fog=new T.Fog(NIGHT.fog,120,1250);S.background=new T.Color('#141a4e');R.toneMappingExposure=1.12;FORGE.rim.value.set(NIGHT.rim);

const SKY={g:new T.Group(),uT:{value:0},R:1380};SKY.g.renderOrder=-2;S.add(SKY.g);
const skyRnd=(()=>{let s=4711;return()=>(s=(s*16807)%2147483647)/2147483647})();
const skyDir=(az,el)=>v3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
const skyMat=(o,vs,fs)=>new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,uniforms:{uT:SKY.uT,...o},vertexShader:vs,fragmentShader:fs});
// colour of the sky in a direction: deep blue above, violet, then a rosy glow at the horizon, warmer below the moon
const skyColor=(()=>{const stops=[[-1,'#3a3f9e'],[-.06,'#5a57ba'],[0,'#8a68cc'],[.05,'#a673cf'],[.12,'#7a5cc8'],[.24,'#4a48b4'],[.42,'#2a318e'],[.7,'#171d63'],[1,'#0e1246']].map(([y,c])=>[y,new T.Color(c)]);
  const warm=new T.Color('#ffa9a0'),milk=new T.Color('#7f7be0'),flat=v3(MOON.x,0,MOON.z).normalize(),band=v3(-.55,.62,.56).normalize();
  return (d,out)=>{let k=0;while(k<stops.length-2&&d.y>stops[k+1][0])k++;const [y0,c0]=stops[k],[y1,c1]=stops[k+1];out.copy(c0).lerp(c1,Math.max(0,Math.min(1,(d.y-y0)/(y1-y0))));
    const h=Math.hypot(d.x,d.z)||1,m=Math.max(0,(d.x*flat.x+d.z*flat.z)/h),low=Math.pow(1-Math.min(1,Math.abs(d.y)),6);out.lerp(warm,Math.pow(m,5)*low*.75);
    const b=Math.abs(d.dot(band)),n=.5+.5*Math.sin(d.x*9+Math.sin(d.z*7)*2)*Math.sin(d.y*11+d.x*5);if(d.y>.05)out.lerp(milk,Math.exp(-b*b*26)*(.25+.35*n)*Math.min(1,d.y*3));return out}})();
{const g=new T.SphereGeometry(SKY.R,72,44),p=g.attributes.position,c=new Float32Array(p.count*3),d=v3(),q=new T.Color();for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();skyColor(d,q);c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(c,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-5;SKY.g.add(m)}
// stars: small round ones that twinkle, some as four-pointed sparkles (the emblem of this world)
{const n=1500,pos=[],a=[],c=[],q=new T.Color(),tones=['#ffffff','#cfe0ff','#ffe9b8','#ffd0f0','#b8f4ff'];for(let k=0;k<n;k++){const big=k<70,el=Math.asin(.04+.94*skyRnd()),d=skyDir(skyRnd()*6.283,el).multiplyScalar(SKY.R*.97);pos.push(d.x,d.y,d.z);a.push(big?14+skyRnd()*16:1.6+Math.pow(skyRnd(),3)*3.4,skyRnd()*6.283,big?1:0);q.set(tones[(skyRnd()*5)|0]);c.push(q.r,q.g,q.b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aS',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const m=new T.Points(g,skyMat({uP:{value:PR}},'attribute vec3 aS;attribute vec3 color;uniform float uT,uP;varying vec4 vC;varying float vB;void main(){float tw=.6+.4*sin(uT*(.8+aS.y*.5)+aS.y*9.);vC=vec4(color,tw*smoothstep(.0,.12,normalize(position).y));vB=aS.z;gl_PointSize=aS.x*uP*(.75+.25*tw);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    'varying vec4 vC;varying float vB;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=vB>.5?exp(-r*r*18.)+.55*max(0.,1.-r)*(exp(-abs(p.x)*22.)+exp(-abs(p.y)*22.)):smoothstep(1.,.2,r);gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}'));m.renderOrder=-4;m.frustumCulled=false;SKY.g.add(m);SKY.stars=m}
// the sleeping moon with its halo
{const t=canvasTex(512,512,(g,w,h)=>{const c=w/2,r=w*.47,gr=g.createRadialGradient(c*.8,c*.72,r*.1,c,c,r);gr.addColorStop(0,'#fffdf2');gr.addColorStop(.55,'#ffeecb');gr.addColorStop(1,'#f3c796');g.fillStyle=gr;g.beginPath();g.arc(c,c,r,0,7);g.fill();g.save();g.clip();
    for(const [x,y,q] of[[.26,.3,.07],[.7,.2,.05],[.8,.46,.075],[.22,.66,.05],[.62,.84,.08],[.44,.14,.035],[.36,.84,.04],[.86,.7,.04],[.14,.46,.035]]){const s=g.createRadialGradient(x*w-q*w*.25,y*h-q*w*.25,q*w*.1,x*w,y*h,q*w);s.addColorStop(0,'rgba(214,160,116,.5)');s.addColorStop(.8,'rgba(226,178,134,.35)');s.addColorStop(.92,'rgba(255,250,232,.5)');s.addColorStop(1,'rgba(255,250,232,0)');g.fillStyle=s;g.beginPath();g.arc(x*w,y*h,q*w,0,7);g.fill()}
    g.strokeStyle='rgba(120,74,82,.85)';g.lineCap='round';g.lineWidth=w*.018;for(const x of[.36,.62]){g.beginPath();g.arc(x*w,h*.46,w*.062,.25,Math.PI-.25);g.stroke();for(const a of[.55,1.57,2.6]){g.beginPath();g.moveTo(x*w+Math.cos(a)*w*.066,h*.46+Math.sin(a)*w*.066);g.lineTo(x*w+Math.cos(a)*w*.092,h*.46+Math.sin(a)*w*.092);g.stroke()}}
    g.beginPath();g.arc(w*.49,h*.585,w*.075,.45,Math.PI-.45);g.stroke();for(const x of[.27,.71]){const s=g.createRadialGradient(x*w,h*.57,0,x*w,h*.57,w*.07);s.addColorStop(0,'rgba(255,140,140,.55)');s.addColorStop(1,'rgba(255,140,140,0)');g.fillStyle=s;g.fillRect((x-.08)*w,h*.49,w*.16,h*.16)}
    const e=g.createRadialGradient(c*.8,c*.75,r*.75,c,c,r*1.02);e.addColorStop(0,'rgba(120,70,150,0)');e.addColorStop(1,'rgba(120,70,150,.38)');g.fillStyle=e;g.fillRect(0,0,w,h);g.restore()});t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  const D=SKY.R*.9,halo=(c,s,o,k)=>{const q=flare(c,s,SKY.g,MOON.x*D,MOON.y*D,MOON.z*D,o);q.renderOrder=k;return q};halo('#ffb9a0',1250,.16,-4);halo('#ffe6c0',560,.34,-4);
  const m=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,color:new T.Color(1.5,1.45,1.4)}));m.scale.set(300,300,1);m.position.copy(MOON).multiplyScalar(D);m.renderOrder=-3;SKY.g.add(m);SKY.moon=m}
// aurora: two slow curtains high in the north and east
{const pos=[],uv=[],ix=[];for(const [a0,a1,el,h,wob,v] of[[-1.5,.45,.34,.3,.07,0],[1.35,3.2,.42,.26,.09,1]]){const n=60,o=pos.length/3;for(let k=0;k<=n;k++){const u=k/n,az=a0+(a1-a0)*u,e=el+Math.sin(u*7+v*2)*wob;for(const s of[0,1]){const d=skyDir(az+s*.04,e+s*h).multiplyScalar(SKY.R*.93);pos.push(d.x,d.y,d.z);uv.push(u*4+v*7,s)}if(k<n)ix.push(o+k*2,o+k*2+1,o+k*2+2,o+k*2+2,o+k*2+1,o+k*2+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const m=new T.Mesh(g,skyMat({},'varying vec2 vU;uniform float uT;void main(){vU=uv;vec3 p=position;p.y+=sin(uv.x*3.+uT*.25)*18.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    'varying vec2 vU;uniform float uT;void main(){float r=.5+.5*sin(vU.x*21.+sin(vU.x*5.+uT*.3)*3.+uT*.5),f=.5+.5*sin(vU.x*2.3-uT*.16),e=smoothstep(0.,.07,vU.y)*pow(1.-vU.y,1.7);vec3 c=mix(vec3(.12,1.,.72),vec3(.72,.3,1.),smoothstep(.1,.75,vU.y));float s=smoothstep(0.,.5,fract(vU.x/4.))*smoothstep(1.,.5,fract(vU.x/4.));gl_FragColor=vec4(c*e*(.35+.65*r)*(.25+.75*f)*s*.42,1.);}'));m.material.side=T.DoubleSide;m.renderOrder=-4;m.frustumCulled=false;SKY.g.add(m)}
// shooting stars: eight streaks, each on its own slow clock
{const pos=[],a=[],b=[],ix=[];for(let k=0;k<8;k++){const az=skyRnd()*6.283,d0=skyDir(az,.5+skyRnd()*.5),d1=skyDir(az+(skyRnd()<.5?-1:1)*(.5+skyRnd()*.4),.12+skyRnd()*.2),o=k*4;for(const [e,s] of[[0,-1],[0,1],[1,-1],[1,1]]){pos.push(d0.x,d0.y,d0.z);a.push(d1.x,d1.y,d1.z);b.push(e,s,5+k*1.7,skyRnd()*0+k*1.31)}ix.push(o,o+1,o+2,o+2,o+1,o+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aTo',new T.Float32BufferAttribute(a,3));g.setAttribute('aK',new T.Float32BufferAttribute(b,4));g.setIndex(ix);
  const m=new T.Mesh(g,skyMat({uR:{value:SKY.R*.95}},'attribute vec3 aTo;attribute vec4 aK;uniform float uT,uR;varying vec3 vK;void main(){float u=mod(uT+aK.w*3.,aK.z)/1.15,h=clamp(u,0.,1.),e=clamp(u-.22,0.,1.);vec3 p0=normalize(mix(position,aTo,e)),p1=normalize(mix(position,aTo,h)),d=normalize(p1-p0+vec3(1e-4)),s=normalize(cross(d,p1));vec3 p=mix(p0,p1,aK.x)*uR+s*aK.y*(1.2+aK.x*4.);vK=vec3(aK.x,aK.y,step(u,1.2)*smoothstep(0.,.1,u)*(1.-smoothstep(.75,1.15,u)));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    'varying vec3 vK;void main(){float a=pow(vK.x,2.2)*(1.-vK.y*vK.y)*vK.z;gl_FragColor=vec4(mix(vec3(.45,.7,1.),vec3(1.6,1.5,1.2),vK.x)*a*1.6,1.);}'));m.material.side=T.DoubleSide;m.renderOrder=-3;m.frustumCulled=false;SKY.g.add(m)}
// what shiny things mirror: the same sky, the moon and a few warm lantern lights near the ground
{const es=new T.Scene(),g=new T.SphereGeometry(50,32,20),p=g.attributes.position,c=new Float32Array(p.count*3),d=v3(),q=new T.Color();for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();skyColor(d,q);if(d.y<-.04)q.lerp(new T.Color('#2a2560'),Math.min(1,-d.y*3));q.multiplyScalar(1.25);c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new T.BufferAttribute(c,3));es.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  const spot=(dir,r,col,k)=>{const m=new T.Mesh(new T.SphereGeometry(r,16,10),new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(k)}));m.position.copy(dir).multiplyScalar(44);es.add(m)};
  spot(MOON.clone().setY(.45).normalize(),6,'#fff2d8',5);spot(skyDir(3.6,.9),8,'#b9c6ff',1.7);for(let k=0;k<9;k++)spot(skyDir(k*.7+.3,.07+.05*(k%3)),1.7,k%3?'#ffb45a':'#ff7ac0',4.5);spot(skyDir(1.9,.25),3,'#6ff0ff',2);
  const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(es,.02).texture;pm.dispose()}
// sea of clouds around the mountains: hides where the land ends
{const m=new T.Mesh(new T.RingGeometry(0,1,96,24).rotateX(-Math.PI/2).scale(SKY.R*.985,1,SKY.R*.985),new T.ShaderMaterial({fog:false,transparent:true,depthWrite:false,uniforms:{uT:SKY.uT,uO:{value:new T.Vector2()},uF:{value:new T.Color(NIGHT.fog)},uM:{value:v3(MOON.x,0,MOON.z).normalize()}},
    vertexShader:'varying vec3 vP;varying vec3 vL;uniform vec2 uO;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vP;varying vec3 vL;uniform float uT;uniform vec3 uF,uM;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vP.xz*.006+vec2(uT*.008,uT*.003);float a=n(p)*.55+n(p*2.7+3.)*.3+n(p*6.1)*.15,b=n(p+.12*uM.xz)*.55+n((p+.12*uM.xz)*2.7+3.)*.3+n((p+.12*uM.xz)*6.1)*.15,l=clamp(.5+(a-b)*4.,0.,1.);
 float r=length(vL.xz)/1360.,m=pow(max(0.,dot(normalize(vL.xz),uM.xz)),6.);vec3 c=mix(vec3(.1,.1,.36),vec3(.42,.4,.86),l*.75+a*.25);c=mix(c,vec3(1.,.66,.66),m*.45*l);c=mix(c,vec3(.36,.27,.68),smoothstep(.45,1.,r)*.85);gl_FragColor=vec4(c,smoothstep(.08,.3,r));
 #include <colorspace_fragment>
}`}));m.position.y=-16;m.renderOrder=-3;m.frustumCulled=false;SKY.sea=m;SKY.g.add(m)}
SKY.tick=(t,f)=>{SKY.uT.value=t%3600;SKY.g.position.set(f.x,0,f.z)};

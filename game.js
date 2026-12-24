import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
{
// ---------- version of the game and the address of its files ----------
// Raise BUILD for every version that goes live (phones keep old files otherwise); tools/build.py writes it into index.html and sw.js.
const BUILD='26.0';
const fileUrl=path=>'assets/'+path+'?v='+BUILD;
const T=THREE, $=id=>document.getElementById(id);const ZEROM=new T.Matrix4().makeScale(0,0,0);
const R=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
let PR=Math.min(devicePixelRatio,1.6);R.setPixelRatio(PR);
R.info.autoReset=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.9;
const S=new T.Scene(), cam=new T.PerspectiveCamera(62,1,.5,1600);
S.fog=new T.Fog('#cfe9fb',220,900);

// ---------- helpers ----------
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.5,metalness:0,...o});
const phys=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.35,metalness:0,clearcoat:1,clearcoatRoughness:.12,...o});
const glow=(c,i=1.6)=>mat(c,{emissive:c,emissiveIntensity:i,roughness:.3});
function add(geo,m,parent,x=0,y=0,z=0,sh=true){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;parent.add(o);return o}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const UP=new T.Vector3(0,1,0), v3=(x,y,z)=>new T.Vector3(x,y,z);
const RB=(w,h,d,r,s=2)=>new RoundedBoxGeometry(w,h,d,s,r);
function limb(a,b,r,m,parent,r2){const d=b.clone().sub(a),l=d.length();const o=add(new T.CapsuleGeometry(r,Math.max(.01,l-r*2+.1),8,18),m,parent);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(UP,d.normalize());if(r2)o.scale.set(r2,1,r2);return o}
const FONT='"Lilita One",sans-serif';
const dm=new T.Object3D(), col=new T.Color();
// rim light: soft bright edges, like toys in sunlight
function rim(m,c='#ffffff',s=.45,p=2.8){m.onBeforeCompile=sh=>{sh.uniforms.rimC={value:new T.Color(c)};sh.uniforms.rimS={value:s};sh.uniforms.rimP={value:p};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 rimC;uniform float rimS;uniform float rimP;').replace('#include <opaque_fragment>','float rf=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),rimP);outgoingLight+=rimC*rf*rimS;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'rim';return m}
// lets the surface colour glow a little by itself (crowd, flowers): they stay colourful at dusk
function selfLit(m,k=.3){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*'+k.toFixed(2)+';')};m.customProgramCacheKey=()=>'lit'+k;return m}
const softT=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const flare=(c,s,parent,x,y,z,o=.9)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:softT,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false}));sp.scale.set(s,s,1);sp.position.set(x,y,z);parent.add(sp);return sp};
const noUV=q=>{const n=q.index?q.toNonIndexed():q;n.deleteAttribute('uv');return n};   // merge helper: non-indexed copy without UVs (so differently textured parts can be merged)
// ---------- colour world of the game: name -> [colour, roughness, metal, glow] ----------
// Written by tools/forge/palette.py (python3 tools/forge/palette.py). Change colours there, not here.
const PALETTE={
  nacht:['#232a63',0.55,0,0],
  tiefblau:['#1a1f4a',0.6,0,0],
  violett:['#6a4bd0',0.5,0,0],
  flieder:['#a78be8',0.55,0,0],
  creme:['#fff1d6',0.5,0,0],
  weiss:['#f6f8ff',0.45,0,0],
  schwarz:['#15172b',0.5,0,0],
  gold:['#f2b84b',0.28,0.85,0],
  messing:['#c98f3a',0.35,0.8,0],
  silber:['#cfd8ea',0.25,0.85,0],
  eisen:['#4a5170',0.45,0.6,0],
  kupfer:['#d07a4a',0.35,0.75,0],
  kristall:['#6ff2ff',0.15,0,0.85],
  kristallviolett:['#b98cff',0.15,0,0.75],
  kristallpink:['#ff8fd0',0.15,0,0.75],
  sternlicht:['#fff3b8',0.3,0,1],
  laterne:['#ffc45c',0.3,0,0.95],
  fenster:['#ffb347',0.4,0,0.9],
  glut:['#ff7a2e',0.4,0,0.9],
  neongruen:['#7dff9a',0.3,0,0.8],
  neonrot:['#ff4d5e',0.3,0,0.85],
  fels:['#6d74a3',0.9,0,0],
  felsdunkel:['#474d7c',0.92,0,0],
  felshell:['#9aa2cf',0.88,0,0],
  schnee:['#e6f0ff',0.7,0,0],
  eis:['#a9dcff',0.15,0,0.12],
  moos:['#3f9a7e',0.9,0,0],
  laub:['#2f8a83',0.85,0,0],
  laubhell:['#57c2a0',0.85,0,0],
  laubviolett:['#7f62d8',0.85,0,0],
  laubpink:['#e07ac0',0.85,0,0],
  tanne:['#23636f',0.88,0,0],
  rinde:['#6b4a63',0.9,0,0],
  holz:['#a06a4e',0.75,0,0],
  holzdunkel:['#5e3f52',0.8,0,0],
  holzhell:['#d79a68',0.7,0,0],
  pilzrot:['#e8506a',0.5,0,0.1],
  pilzblau:['#4d8df0',0.5,0,0.16],
  pilzstiel:['#f3e3d8',0.7,0,0.05],
  putz:['#e9dcd9',0.85,0,0],
  putzwarm:['#f2cfae',0.85,0,0],
  putzblau:['#a9b9ea',0.85,0,0],
  stein:['#9298bd',0.88,0,0],
  steinhell:['#c4c9e6',0.85,0,0],
  dachblau:['#3557b8',0.6,0,0],
  dachrot:['#c04468',0.6,0,0],
  dachviolett:['#6a43b5',0.6,0,0],
  dachtuerkis:['#2a94a6',0.6,0,0],
  gummi:['#20222e',0.85,0,0],
  gummihell:['#3a3e52',0.8,0,0],
  glas:['#8fd3ff',0.08,0.1,0.1],
  glasdunkel:['#1b2b52',0.08,0.3,0.02],
  rot:['#e23b4e',0.32,0,0],
  orange:['#ff8a2b',0.32,0,0],
  gelb:['#ffcf3a',0.32,0,0],
  gruen:['#48c063',0.35,0,0],
  tuerkis:['#1fb8b0',0.32,0,0],
  blau:['#2f6df0',0.32,0,0],
  pink:['#ff5fa8',0.32,0,0],
  lila:['#8a4df0',0.32,0,0]};
// ---------- the one material of everything that is modelled with tools/forge ----------
// These models carry no textures. Every vertex brings its colour (sRGB) and _mat = (roughness, metalness, glow, sway in the wind), so
// they stay sharp at any distance and world, riders, vehicles, wheels and items share the same shader and the same colour world
// (tools/forge/palette.py). aLit is the light of nearby lanterns, worked out while the scenery is built (world/lamplight.js); things without
// that attribute get none. Two versions: forgeMat() with reflections (riders, vehicles, items), forgeMat({far:true}) for scenery.
const FORGE={time:{value:0},rim:{value:new T.Color('#9db8ff')},glow:{value:2.4},gain:{value:1}};
const FORGE_VERTEX=`#include <common>
attribute vec4 _mat;attribute vec3 aLit;varying vec4 vForge;varying vec3 vLit;uniform float uForgeTime;`;
const FORGE_COLOR=`vec3 fcol=color.rgb;fcol=fcol*(fcol*(fcol*.305306+.682171)+.012523);
#if defined( USE_COLOR_ALPHA )
 vColor=vec4(fcol,1.);
#else
 vColor=fcol;
#endif
#ifdef USE_INSTANCING_COLOR
 vColor.rgb*=instanceColor.rgb;
#endif
vForge=_mat;vLit=aLit*aLit*9.;`;
const FORGE_SWAY=`#include <begin_vertex>
if(_mat.w>0.){vec3 fpos=vec3(0.);
#ifdef USE_INSTANCING
 fpos=instanceMatrix[3].xyz;
#endif
 float fph=uForgeTime*1.7+fpos.x*.21+fpos.z*.17;transformed.x+=sin(fph)*_mat.w*uSway;transformed.z+=cos(fph*.83+position.y)*_mat.w*uSway*.6;}`;
function forgeMat({far=false,rim=.35,env=.7,sway=.6,...o}={}){
  const m=far?new T.MeshLambertMaterial({vertexColors:true,...o}):new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:env,...o});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uForgeTime:FORGE.time,uRimC:FORGE.rim,uGlow:FORGE.glow,uGain:FORGE.gain,uRimS:{value:rim},uSway:{value:sway}});
    s.vertexShader=s.vertexShader.replace('#include <common>',FORGE_VERTEX+'uniform float uSway;').replace('#include <color_vertex>',FORGE_COLOR).replace('#include <begin_vertex>',FORGE_SWAY);
    s.fragmentShader=s.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec4 vForge;varying vec3 vLit;uniform vec3 uRimC;uniform float uRimS,uGlow,uGain;')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.05,vForge.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vForge.y;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*(vForge.z*uGlow+vLit);')
      .replace('#include <opaque_fragment>',`{float fr=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight=outgoingLight*uGain+uRimC*(fr*fr*fr*uRimS*(1.-vForge.z));}
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'forge'+(far?'F':'N');return m}
// ================= FAHRWERTE (v19, Fahrphysik neu in v23) – alles, was man beim Fahren spürt, an einer Stelle =================
// Zum Feintunen nur hier Zahlen ändern, dann `python3 tools/build.py`. Gilt für alle zwölf Fahrer gleich (du und die KI).
// Einheiten: Meter, Sekunden, m/s (37,7 m/s ≈ 136 km/h), Winkel in Radiant (0,1 rad ≈ 6°).

// --- Tempo und Antritt ---
const MAX=37.7;              // Höchsttempo
const FAHR={
  antritt:36,                // Schub aus dem Stand (m/s²): höher = spritzigerer Antritt
  antrittRest:15,            // Schub kurz vor dem Höchsttempo: kleiner = weicheres Einlaufen (heute: 90 % nach 1,1 s, voll nach 2 s)
  ausrollen:6,               // ohne Gas: so stark rollt es aus (m/s²); klein = rollt lange weiter
  bremse:34,                 // Bremse (Pfeil runter oder S) in m/s²
  ueberTempo:26,             // nach einem Turbo: so schnell fällt das Tempo wieder aufs Höchsttempo (m/s²)
  gras:.4,                   // Gras: Höchsttempo minus 40 %
  grasRand:1.6,              // über so viele Meter blendet das Gras weich ein (kein harter Ruck an der Kante)
  grasBremse:10,             // so schnell bremst Gras auf sein Tempo herunter (m/s²)
// --- Lenkung ---
  lenkGlaett:26,             // Eingabe-Glättung beim Einlenken: höher = direkter (26 ≈ 40 ms, bis die Räder folgen; zappelt trotzdem nicht)
  lenkZurueck:18,            // v23: Rückkehr zur Mitte beim Loslassen, etwas sanfter als das Einlenken (18 ≈ 55 ms)
  lenkKraft:1.65,            // Drehrate bei voll eingeschlagen (rad/s): höher = engere Kurven
  lenkTempo:.2,              // bei Höchsttempo lenkt es um diesen Anteil ruhiger (0,2 = 20 % weniger) …
  lenkTempoMax:1.25,         // … und im Turbo noch etwas ruhiger (bis 125 % des Höchsttempos), damit Boosts kontrollierbar bleiben
  lenkFolgt:15,              // wie schnell die Drehung des Fahrzeugs der Lenkung folgt (Trägheit um die Hochachse)
  kurvenBremse:5,            // Grip-Kurven (ohne Drift) kosten etwas Tempo: so lohnt sich Driften mit Mini-Turbo mehr (m/s² bei voll eingeschlagen)
// --- Haftung (v23): die Lenkung dreht das FAHRZEUG, die Fahrtrichtung folgt ihm mit der Seitenhaftung des Untergrunds (Tabelle UNTERGRUND).
//     Viel Haftung = fährt wie auf Schienen-nah, wenig = die Nase dreht vor, das Heck schiebt. Nie mehr Schräglage als maxRutsch. ---
  maxRutsch:.45,             // größter Winkel zwischen Nase und Fahrtrichtung ohne Drift (rad, ≈ 26°): so geht die Kontrolle nie ganz verloren
  luftLenk:.7,               // in der Luft (Rampen) lenkt es so stark wie am Boden mal diesen Faktor
  luftSchub:.5,              // in der Luft schiebt der Motor nur so stark (kein Tempoverlust, nur weniger Zuwachs)
// --- Bodenhaftung und Sprünge ---
  schwerkraft:27,            // m/s² (echte Erde 9,8): hoch = kurze, satte Sprünge. Rampen über Lücken sind darauf abgestimmt
  kleben:.45,                // Kuppen und Kanten bis zu dieser Höhe (m): bleibt am Boden statt abzuheben (Rampen ausgenommen)
  neigungFolgt:10,           // wie schnell sich das Fahrzeug sichtbar an Steigung und Gefälle ausrichtet
  neigungMax:.3,             // größte sichtbare Neigung nach vorn/hinten (rad)
// --- Drift (Werte seit v13.1, von dir als „top“ bewertet) ---
  hop:2.6,                   // Hüpfer beim Driftstart (m/s nach oben, ≈ 19 cm, 0,24 s wie MK8)
  driftFolgt:10,             // wie schnell der Drift dem Stick folgt
  driftWinkel:.56,           // Schräglage des Fahrzeugs im Drift (rad, ≈ 32°)
  driftWinkelLenk:.05,       // so viel mehr/weniger Schräglage, wenn du enger/weiter lenkst
  driftRutschFolgt:3.5,       // wie schnell sich die Drift-Schräglage aufbaut (Drift-Einstieg)
  driftTempo:.03,            // v23: Drift kostet Tempo: Höchsttempo im Drift minus bis zu 3 % (eng mehr, weit weniger) – der Mini-Turbo zahlt es zurück
  driftAusgang:.2,           // beim Loslassen übernimmt die Fahrtrichtung diesen Anteil der Drift-Schräglage (das Fahrzeug schießt leicht nach innen raus)
  driftErholung:6,           // so schnell richtet sich die Nase danach gerade (1/s)
  nachDriftGrip:.6, nachDriftZeit:.3, // kurz nach dem Drift etwas weniger Seitenhaftung: weicher Übergang statt Einrasten
// --- Windschatten: dicht hinter einem Gegner herfahren lädt einen kleinen Schub ---
  windAbstand:16,            // höchstens so weit hinter dem Gegner (m)
  windBreite:1.7,            // seitlich höchstens so weit daneben (m)
  windZeit:1.1,              // so lange dranbleiben, bis der Schub kommt (s)
  windDauer:.8,              // Länge des Schubs (s)
  windMul:1.15,              // Schub-Tempo (1,15 = 15 % über Höchsttempo)
  windMinTempo:.6,           // erst ab 60 % des Höchsttempos
// --- Raketenstart: Gas drücken, wenn die „2“ erscheint ---
  startTempo:12,             // Tempo beim Losfahren (m/s)
  startDauer:.9,             // Länge des Start-Turbos (s)
  startMul:1.12              // Start-Turbo-Tempo (1,12 = 12 % über Höchsttempo)
};
// Drift-Kurven: der Stick stellt den Radius ein (eng = in die Kurve gedrückt, mittel = Stick neutral, weit = dagegen), in Metern;
// kick = wie stark eine Stickbewegung die Richtung sofort mitnimmt
// kick = Gegenlenken: wie stark eine Stickbewegung im Drift die Richtung sofort mitnimmt
const DR={tight:36,mid:80,wide:220,kick:.06};
// v23 Drift-Ladung in Einheiten (Schwellen wie in der MK8DX-Tabelle bei Mini-Turbo-Stufe 18: 216 / 462 / 708).
// MK8 zählt pro Bild 2 (locker) oder 5 (fest) Einheiten; wir zählen stufenlos nach der tatsächlich gefahrenen Kurve:
// Einheiten pro 1/60 s = weit .. eng (proBild), mal Tempo-Anteil (unter tempoMin nichts, ab tempoVoll alles), mal Mini-Turbo-Wert.
// Ergebnis bei Stick neutral (R 80 m): blau ≈ 1,0 s, orange ≈ 2,1 s, lila ≈ 3,2 s ab dem Hüpfer (MK8-Video: 0,9–1,0 / 2,1–2,3 s);
// eng ≈ 25 % schneller, weit ≈ 20 % langsamer. Wand oder Stillstand: keine Ladung. Halten über die Stufe hinaus bringt nichts extra.
const LADUNG={proBild:[3.2,4.9],tempoMin:10,tempoVoll:24,miniAnteil:.5};
const LV=[216,462,708];                                   // Einheiten bis Stufe 1/2/3 (blau, orange, lila)
const LVC=['#3fa9ff','#ff8a1f','#c04dff'], LVN=['Blauer','Oranger','Lila'];   // Funkenfarben und Namen der Stufen
// Mini-Turbo je Stufe: [Dauer s, Tempo-Faktor, Schub 1/s]. Dauer = MK8 (38/106/174 Bilder bei 60 FPS = 0,633/1,767/2,9 s).
// MK8 gibt allen Stufen dasselbe Tempo (×1,14 bei MT-Stufe 18); unser Faktor 1,25 ist eigene Skala (unsere Grundgeschwindigkeit
// und Kamera wirken ruhiger, 1,14 fühlte sich im Test zu schwach an). Die Stufen unterscheiden sich in Länge, Funken, Klang und Schub.
const BOOST=[[.633,1.25,14],[1.767,1.25,16],[2.9,1.25,18]];
// --- Wände ---
const WAND={abprall:.05,      // wie stark die Wand dich weg schubst (rad)
  verlust:.04, verlustWinkel:.8,                      // Tempoverlust: Grundwert + je steiler du reinfährst
  driftVerlust:.03, driftWinkel:.5,                   // dasselbe im Drift (weniger, damit lange Drifts an der Kante überleben)
  schleifen:6};                                       // Tempoverlust pro Sekunde beim Entlangschleifen
// --- Fahrer gegeneinander: jedes Fahrzeug = zwei Kreise (Radius r, Abstand o von der Mitte) ---
const CONT={r:.95,o:.8,turn:.05,loss:.05};            // turn = wie stark ein Rempler die Richtung dreht, loss = Tempoverlust
// v23 Gewicht = Fahrer × Fahrzeug × Reifen (statsOf). ref = Mittelwert. Schwer: schiebt andere weg, prallt weniger von Wänden ab,
// reagiert minimal träger beim Einlenken (lenk), federt bei Landungen tiefer ein. Leicht: agiler, wird leichter geschoben.
// Höchsttempo und Lenkradius hängen NICHT am Gewicht (das tun tempo/lenk), damit beide Klassen Spaß machen.
const GEWICHT={ref:1.15,lenk:.25,wand:.5,lande:.5};
// --- Untergründe (v23): seite = Seitenhaftung (1/s, wie schnell die Fahrtrichtung der Nase folgt), laengs = Antritt/Bremse,
//     lenk = Drehfreude, drift = wie fest der Drift greift, tempo = Höchsttempo. Traktion der Fahrer mildert alles außer Asphalt.
//     Asphalt: Strecke. nass: Regen-Item (Wetterumschwung). erde: Gras/Seitenstreifen (dazu FAHR.gras fürs Tempo). eis: noch keine Strecke. ---
const UNTERGRUND={
  asphalt:{seite:36,laengs:1,lenk:1,drift:1,tempo:1},
  nass:{seite:11,laengs:.85,lenk:.85,drift:.8,tempo:.97},
  erde:{seite:14,laengs:.8,lenk:.9,drift:.85,tempo:1},
  eis:{seite:4,laengs:.55,lenk:.75,drift:.65,tempo:.95}};
// --- Fahrer-Werte (v21.8): EINE Tabelle, die Fahrphysik liest sie. 1 = Standard, Unterschiede bewusst klein (fair) ---
// tempo = Höchsttempo, antritt = Beschleunigung, lenk = Handling, gewicht = schiebt/wird geschoben, traktion = Halt auf Gras (weniger Tempoverlust), mini = Länge des Drift-Turbos, erholung = Dauer der Benommenheit nach Treffer (kleiner = robuster)
// Später: Fahrzeug- und Reifen-Tabellen werden in statsOf() einfach dazu multipliziert.
const STATS={
  AyVe:{tempo:1,antritt:1,lenk:1,gewicht:1.3,mini:1,traktion:1,erholung:1,txt:'Flinker Drifter: starker Antritt und Mini-Turbo'},
  Fenn:{tempo:.99,antritt:1.05,lenk:1.02,gewicht:1.15,mini:1,traktion:1.05,erholung:1,txt:'Flink aus jeder Kurve'},
  Orbi:{tempo:1,antritt:1.02,lenk:1.03,gewicht:1.2,mini:1,traktion:1.08,erholung:.95,txt:'Sicher und stabil'},
  Basalt:{tempo:1.02,antritt:.9,lenk:.94,gewicht:1.45,mini:.97,traktion:1.1,erholung:.92,txt:'Schwerer Brocken: träge beim Anfahren, schiebt alle weg'},
  'Queen Sirin':{tempo:1.03,antritt:.95,lenk:.98,gewicht:1.25,mini:1.03,traktion:0.95,erholung:1,txt:'Hohes Tempo, gemächlicher Antritt'},
  Nori:{tempo:.98,antritt:1.04,lenk:1.04,gewicht:1.1,mini:1,traktion:1,erholung:1.05,txt:'Wendig und spritzig'},
  Vela:{tempo:1.015,antritt:1,lenk:1,gewicht:.9,mini:1,traktion:0.92,erholung:1,txt:'Ausgewogen mit Tempo-Plus'},
  Kobalt:{tempo:1.03,antritt:.94,lenk:.96,gewicht:1.1,mini:1,traktion:0.95,erholung:1.05,txt:'Topspeed, aber träge in Kurven'},
  Knospa:{tempo:.97,antritt:1.05,lenk:1.05,gewicht:.85,mini:1.05,traktion:1.1,erholung:1.08,txt:'Leicht und wendig, fällt schneller um'},
  Riff:{tempo:.995,antritt:1.06,lenk:1,gewicht:.9,mini:1,traktion:0.95,erholung:1,txt:'Starker Antritt'},
  Miso:{tempo:.98,antritt:1,lenk:1.06,gewicht:.9,mini:1.04,traktion:1,erholung:1,txt:'Kurvenkünstler mit starkem Drift-Turbo'},
  Zapp:{tempo:.975,antritt:1.08,lenk:1.04,gewicht:.8,mini:1.06,traktion:0.9,erholung:1.1,txt:'Blitzstart, aber leicht und empfindlich'}};
// v23 Fahrzeuge und Reifen (modular: jeder Fahrer kann jedes Fahrzeug und jeden Reifen fahren). Alle Werte multiplizieren sich.
// AyVes Flitzer + Kleinräder bilden das MK8-Referenz-Set nach (Yoshi + Teddy Buggy + Roller + Papiergleiter, Werte geprüft im
// mariowiki-Datensatz: Tempo 2,75 / Antritt 4,75 / Handling 4,25 / Mini-Turbo 5,25 / Gewicht 2,25 / Traktion 3,5 / Luft 4,25).
// Umrechnung (eigene Skala, damit alle fair bleiben): Faktor = 1 + (MK8-Balken − 3,25) × k, k = Tempo .04, Antritt .05,
// Handling .04, Mini-Turbo .04 → Tempo .98, Antritt 1,075, Handling 1,04, Mini-Turbo 1,08. Gewicht: Fahrer mittel × leichtes Auto.
const FAHRZEUGE={kart:{},bike:{},
  flitzer:{tempo:.98,antritt:1.05,lenk:1.03,mini:1.05,gewicht:.85}};
const REIFEN={standard:{},
  klein:{antritt:1.025,lenk:1.01,mini:1.03,gewicht:.95}};
const SET={AyVe:['flitzer','klein']};                     // Fahrer -> [Fahrzeug, Reifen]; sonst Standard-Kart/Bike + Standardreifen
const STATKEYS=['tempo','antritt','lenk','gewicht','mini','traktion','erholung'],STATC={};
function statsOf(r){const n=typeof r==='string'?r:r.name;if(STATC[n])return STATC[n];
  const base=STATS[n]||STATS.AyVe,car=typeof SKINS!=='undefined'&&SKINS[n]?!!SKINS[n].car:true,set=SET[n]||[car?'kart':'bike','standard'],
    v=FAHRZEUGE[set[0]]||{},w=REIFEN[set[1]]||{},o={...base,set};
  for(const k of STATKEYS)o[k]=(base[k]??1)*(v[k]??1)*(w[k]??1);
  return typeof SKINS!=='undefined'?(STATC[n]=o):o}
// --- Kamera ---
const CAM={d:6.6,h:3.7,la:8,ly:.4,fov:60,          // Abstand, Höhe, Blickpunkt voraus, Blickhöhe, Blickfeld (Grad)
  fovTempo:3, fovTurbo:1.5, fovKick:6, fovKapsel:6,   // Blickfeld weiter: mit Tempo, im Turbo, kurzer Stoß am Turbo-Start, Turbo-Kapsel
  zug:.022, zugMax:.8, turboZurueck:.45, federn:3.5,  // Kamera bleibt beim Beschleunigen etwas zurück, kommt beim Bremsen näher, im Turbo weiter weg
  landeDip:.32,                                       // Kamera federt bei der Landung nach unten (m bei harter Landung)
  driftDreh:.5,                                       // Kamera dreht im Drift so stark mit (Anteil der Schräglage)
  vorausschau:.36,                                    // Kamera schwenkt schon vor der Kurve mit (Anteil; 0,3 = vorher)
  kurvenNeigung:.5,                                   // in Steilkurven neigt sich das Bild mit (Anteil der Straßenneigung)
  turboRuck:.12};                                     // kleines Wackeln beim Turbo-Start (s)
// --- Gewicht durch Optik (nur Zeichnung, die Steuerung wird nie verzögert) ---
const OPT={rollKurve:.0017, rollDrift:.03, rollMax:.11,           // Auto-Karosserie neigt sich mit der Fliehkraft, im Drift etwas mehr
  fahrerKurve:.09, fahrerLenk:.05, fahrerDrift:.1, fahrerMax:.26, // Fahrer im Auto lehnt sich in die Kurve
  bikeKurve:.32, bikeDrift:.14, bikeMax:.6,                       // Bikes legen sich in die Kurve
  spuren:900,                                                     // Anzahl Reifenspur-Stücke auf der Strecke
// v19.1 mehr Leben (alles nur Zeichnung):
  radLenk:.42, radLenkBike:.2,              // so weit schlagen die Vorderräder sichtbar ein (rad)
  fahrerFeder:70, fahrerDaempf:14,           // Fahrer lehnt sich leicht verzögert rein und schwingt kurz nach (Feder / Dämpfung)
  rollDaempf:12,                            // Karosserie-Roll federt nach (kleiner = schwingt mehr)
  driftExtra:.06, driftExtraLenk:.02,       // im Drift zeigt das Modell stärker in die Kurve als die echte Fahrtrichtung (rad)
  driftFeder:90, driftDaempf:16,             // Heck schwingt beim Driftstart erst mit Ruck raus, dann ruhiges Gleiten
  wippen:0, wippenLenk:0, wippenHz:7,  // Wippen im Drift, mehr je stärker gelenkt
  nickAcc:.0035,                            // Nase hebt beim Antritt, taucht beim Bremsen
  turboNicken:.9, turboSitz:.12,            // Mini-Turbo: Nase hebt sich, Fahrer wird in den Sitz gedrückt
  vibAsphalt:.002, vibStein:.01, vibGras:.016, // Fahrbahn-Vibration bei Tempo je Untergrund
  funkenMit:.85,                           // Driftfunken fliegen so stark mit dem Fahrzeug mit (1 = kleben am Rad, wie MK8; 0 = lange Spur)
  rauch:.55,                               // Größe der Driftrauch-Puffs (nur bis die ersten Funken kommen, wie MK8)
  kopfKurve:.9, kopfGegner:.5, kopfMax:.05}; // Kopf schaut in die nächste Kurve und zu Gegnern direkt neben dir

// Turbo-Flamme hinten (dezent, damit die Driftfunken das Auffälligste bleiben)
const FLAMME={laenge:1.3, breite:.15, kick:.7, hell:1.3, hoch:0, glut:1, funken:.35};   // Länge m, Radius m, Extra-Länge beim Turbo-Start, Helligkeit, Neigung nach oben (rad), Glut-Größe an der Düse, Funken-Anteil pro Bild
// ---------- Strecken für die Auswahl im Menü. Neue Strecke: Paket in src/tracks/<id>/, Eintrag in tools/build.py (TRACKS), im Startskript
// der index.html und hier. Bild: assets/tex/strecken/<id>.webp (640 × 300) ----------
const STRECKEN=[
  {id:'kronenring',name:'Kronenring',txt:'Burgring am Tag: volles Stadion, Werkstatt-Tunnel und die schwingende Glocke auf der Brücke.',km:'2,2 km',runden:3,stufe:1,marken:['Burg','Tunnel','Glockenbrücke']},
  {id:'traumgipfel',name:'Traumgipfel',txt:'Märchennacht im Gebirge: Leuchtwald, Kristallhöhle, Mondsprung über die Schlucht und die Spirale um den Traumbaum.',km:'3,2 km',runden:2,stufe:2,marken:['Nacht','Mondsprung','Steilkurven']}];
// ---------- the contract between the shared game and one race track ----------
// The shared packages (physics, ai, hud, render, game ...) never name a building of one particular track. They read
//   - the geometry arrays from track/core.js (P, TG, NL, L, EL, CURV, at(), yawAt() ...),
//   - the section data the track package defines in its layout.js (SEC, WL, WF, TUN, ELV, GRASS, okR, inGap, openEdge, EDGE),
//   - and TRACK below: a few facts and hooks. A track package sets what it needs with Object.assign(TRACK, {...}).
// tools/build.py checks that every track package defines the names it owes. See src/track/README.md.
const TRACK={
  id:'',                       // folder name in src/tracks/, also the key of the best times
  name:'',                     // shown in the menu and on the pause card
  laps:3,
  podium:40,                   // point index where the winners' podium stands
  hemi:[1.15,.6],              // strength of the sky light: outside, in a tunnel
  grade:{},                    // overrides for the final picture (render/render.js): sat, vig, wb, con, bloom
  sharedMats:[],               // building materials used by many meshes (render/static_batching.js keeps instanced copies apart)
  // --- race logic (called in the fixed world step, same for all riders)
  step(dt){},                  // moving obstacles and what they hit
  reset(){},                   // before every race
  floor(i,lat){return 0},      // extra road height besides the ramps (upper level, banked bend), metres above EL; set it in layout.js, building uses it
  bank(i){return 0},           // side slope of the road at point i (+ = driver's left side higher): vehicles and camera lean with it
  gapBack(r){return null},     // where a rider who dropped into a shallow gap goes on: {i, o, h, say: message}; null = the guard carries him
  deepGap(i){return false},    // a gap without a bottom: whoever drops into it falls and is carried back by the guard
  rescueIdx(r,i){return i},    // last safe point -> point where the guard sets the rider down (behind a gap, never across a tower)
  gravity(r){return 1},        // share of the usual gravity here
  aiDodge(r,lat,to){return to},     // AI sees this obstacle: lane beside it
  aiLane(r,a,lat,to){return to},    // AI at special places: which lane to take
  aiDrift(i){return true},          // may the AI drift here
  // --- drawing, sound, menu
  frame(dt,t,f){},             // moving scenery, once per picture; f = what the camera follows (x, ey, z)
  tier(k){},                   // graphics step 0..2 changed
  ready(){},                   // all files are there, just before the shader warm-up
  load(job){},                 // files the track needs before the start: job.glb, job.tex, job.item (game/loading.js)
  model(key){return false},    // a streamed item model that belongs to the scenery; true = taken
  crowd(i){return 0},          // how loud the audience is at point i (0..1)
  section(i){return ''},       // name of the place, for the performance read-out
  map(line){},                 // extra lines on the mini map: line(svgId, i0, i1, side offset)
};
// ---------- track path: control points [x, z, height] -> evenly spaced points, 0.6 m apart ----------
// Every track package hands its control points to trackPath() (src/tracks/<id>/points.js). `start` says where index 0 (the start
// line) lies: the point nearest to (start.x, start.z) that runs in the direction +z.
function trackPath(pts,start){
  // closed centripetal Catmull-Rom through x,z and elevation
  const n=pts.length,raw=[];
  const cr=(p0,p1,p2,p3,t)=>{const a=(q,r)=>Math.pow(Math.hypot(q[0]-r[0],q[1]-r[1]),.5)||1e-3;const t0=0,t1=t0+a(p0,p1),t2=t1+a(p1,p2),t3=t2+a(p2,p3);const u=t1+(t2-t1)*t;
    const L=(A,B,ta,tb)=>A.map((v,k)=>(tb-u)/(tb-ta)*v+(u-ta)/(tb-ta)*B[k]);const A1=L(p0,p1,t0,t1),A2=L(p1,p2,t1,t2),A3=L(p2,p3,t2,t3),B1=L(A1,A2,t0,t2),B2=L(A2,A3,t1,t3);return L(B1,B2,t1,t2)};
  for(let i=0;i<n;i++)for(let k=0;k<60;k++)raw.push(cr(pts[(i-1+n)%n],pts[i],pts[(i+1)%n],pts[(i+2)%n],k/60));
  const resample=(arr,step)=>{const out=[];let acc=0;out.push(arr[0]);for(let i=1;i<=arr.length;i++){const a=arr[i-1],b=arr[i%arr.length];let d=Math.hypot(b[0]-a[0],b[1]-a[1]);let f=0;while(acc+d*(1-f)>=step){const need=step-acc;f+=need/d*(1);acc=0;out.push(a.map((v,k)=>v+(b[k]-v)*f));d=Math.hypot(b[0]-a[0],b[1]-a[1])}acc+=d*(1-f)}
    if(Math.hypot(out[out.length-1][0]-out[0][0],out[out.length-1][1]-out[0][1])<step*.5)out.pop();return out};
  let P=resample(raw,.6);
  // Laplacian smoothing (keeps the layout, removes kinks); elevation smoothed harder
  for(let it=0;it<60;it++){const Q=P.map((p,i)=>{let sx=0,sz=0,sy=0;for(let d=-6;d<=6;d++){const q=P[(i+d+P.length)%P.length];sx+=q[0];sz+=q[1];sy+=q[2]}return[p[0]*.5+sx/13*.5,p[1]*.5+sz/13*.5,p[2]*.3+sy/13*.7]});P=Q}
  for(let it=0;it<80;it++){P=P.map((p,i)=>{let sy=0;for(let d=-10;d<=10;d++)sy+=P[(i+d+P.length)%P.length][2];return[p[0],p[1],sy/21]})}
  P=resample(P,.6);
  // index 0 = start line
  let bi=0,bd=1e9;P.forEach((p,i)=>{const d=Math.abs(p[0]-start.x)+Math.abs(p[1]-start.z)+(i&&P[(i+1)%P.length][1]>p[1]?0:100);if(d<bd){bd=d;bi=i}});
  return P.slice(bi).concat(P.slice(0,bi))}
// ---------- sky + light: dusk over the castle; low warm sun from the west, cool floodlights, warm workshop lamps ----------
{const g=new T.SphereGeometry(1400,48,32),c=[],p=g.attributes.position,A=new T.Color(),B=new T.Color();
  const stops=[[-1,'#54447a'],[0,'#f6b892'],[.04,'#f9c7a0'],[.1,'#f3a3b0'],[.2,'#cf8fc6'],[.34,'#9879cc'],[.52,'#6462b8'],[.75,'#3f4899'],[1,'#27337a']],GL=new T.Color('#ffe2a6'),CO=new T.Color('#8c7ccc'),sa=Math.atan2(-.32,-.8);
  for(let i=0;i<p.count;i++){const y=p.getY(i)/1400;let k=0;while(k<stops.length-2&&y>stops[k+1][0])k++;const [y0,c0]=stops[k],[y1,c1]=stops[k+1],f=Math.max(0,Math.min(1,(y-y0)/(y1-y0)));A.set(c0).lerp(B.set(c1),f);const sd=Math.cos(Math.atan2(p.getZ(i),p.getX(i))-sa),yy=Math.max(0,Math.min(1,y));A.lerp(GL,Math.pow(Math.max(0,sd),3)*Math.pow(1-yy,5)*.8).lerp(CO,Math.pow(Math.max(0,-sd),2)*Math.pow(1-yy,3)*.3);c.push(A.r,A.g,A.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-1;S.add(m)}
S.background=new T.Color('#27397a');
const hemi=new T.HemisphereLight('#c6b6f2','#a3876c',1.15);S.add(hemi);
const sun=new T.DirectionalLight('#ffd7a8',3.0);sun.castShadow=true;
const big2=Math.min(innerWidth,innerHeight)>700;sun.shadow.mapSize.set(big2?2048:1536,big2?2048:1536);
const sc=sun.shadow.camera;sc.left=sc.bottom=-46;sc.right=sc.top=46;sc.near=1;sc.far=300;sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;sun.shadow.radius=2.5;
S.add(sun,sun.target);
{const es=new T.Scene();const sk=canvasTex(4,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#24357a');gr.addColorStop(.38,'#9a86b8');gr.addColorStop(.48,'#f2c08e');gr.addColorStop(.54,'#7a6a5a');gr.addColorStop(1,'#3e3a36');g.fillStyle=gr;g.fillRect(0,0,w,h)});
 es.add(new T.Mesh(new T.SphereGeometry(50,32,16),new T.MeshBasicMaterial({map:sk,side:T.BackSide})));
 [[-34,12,10,'#ffd2a0',22],[20,30,-20,'#dfe9ff',12],[-10,34,24,'#dfe9ff',10]].forEach(([x,y,z,c,s])=>{const m=new T.Mesh(new T.PlaneGeometry(s,s*.6),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);m.material.color.multiplyScalar(2.4);es.add(m)});
 const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(es,.03).texture;pm.dispose()}
S.fog=new T.Fog('#dba6b4',170,1300);
R.toneMappingExposure=1.08;
// ---------- Kronenring: a floodlit stadium in the courtyard of a wide castle ----------
// figure eight: start straight north -> stadium (long right bend) -> castle gate + workshop tunnel -> rising rampart with two levels
// -> bell bridge 14 m above the start straight -> descent along the outer wall -> final ramp -> last left bend
// Kronenring: figure-eight through a castle courtyard; the bell bridge crosses over the start straight
const PTS=(()=>{
  const S=1.2;
  const C=[
   [0,-20,0],[0,20,0],[0,60,0],[0,100,0],                  // start straight (heading north)
   [2.6,119.4,0],[10.0,137.5,0],[22.0,153.0,0],[37.5,165.0,0],[55.6,172.4,0],[75.0,175.0,0],[94.4,172.4,0],[112.5,165.0,0],[128.0,153.0,0],[140.0,137.5,0],[147.4,119.4,0],[150.0,100.0,0], // stadium: long right bend on a true circle (R 90 m), three lines; reference bend for the drift test
   [153,60,0],[159,20,0],[155,-20,0],[145,-58,0],          // castle gate + workshop tunnel
   [126,-94,1.2],[94,-113,3],[62,-104,5],[48,-74,7],[56,-38,9],[63,-4,10.8],[62,30,12.4], // rampart: rising S, two levels
   [46,57,13.6],[14,72,14.2],[-24,74,14.2],[-56,64,13.8],  // bell bridge over the start straight
   [-82,40,12.2],[-96,4,10],[-98,-34,7.2],[-90,-70,4.2],    // descent along the outer wall to the final ramp
   [-70,-104,1.4],[-40,-122,0],[-12,-112,0],[-1,-62,0]];    // last left bend onto the straight
  const pts=C.map(([x,z,y])=>[-x*S,z*S,y]); // mirrored: three.js is right-handed, +x is the driver's left when heading +z
  return trackPath(pts,{x:0,z:-24})})();   // the start line lies on the straight, heading north at z = -24
// ---------- track geometry shared by every track: the arrays every other package reads ----------
// PTS comes from src/tracks/<id>/points.js. W = half road width, KB = kerb, GRS = shoulder, WALL = usual wall distance.
// Per point: P position, TG direction, NL side vector (+ = driver's left), L distance from the start line, EL height, CURV curvature.
// WL (half width of the usable ground), WF (visible wall face), TUN (tunnel), ELV (raised part) are filled in by tracks/<id>/layout.js.
const N=PTS.length, W=12, KB=2.2, GRS=5, WALL=W+KB+GRS, P=[], TG=[], NL=[], L=[0], EL=[], WL=[], TUN=[], CURV=[], ELV=[];
for(let i=0;i<N;i++){P.push(v3(PTS[i][0],0,PTS[i][1]));EL.push(Math.max(0,PTS[i][2]))}
for(let i=0;i<N;i++){const a=P[(i-1+N)%N],b=P[(i+1)%N];const t=b.clone().sub(a).normalize();TG.push(t);NL.push(v3(t.z,0,-t.x));if(i)L.push(L[i-1]+P[i].distanceTo(P[i-1]))}
const LEN=L[N-1]+P[N-1].distanceTo(P[0]);
const idw=i=>((i%N)+N)%N;
for(let i=0;i<N;i++){const a=TG[idw(i-6)],b=TG[idw(i+6)];CURV.push((a.x*b.z-a.z*b.x)/7.2)}
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const at=(i,o,y=0)=>{i=idw(Math.round(i));const p=P[i],n=NL[i];return v3(p.x+n.x*o,y+EL[i],p.z+n.z*o)}; // o>0 = driver's left
const yawAt=i=>{const t=TG[idw(Math.round(i))];return Math.atan2(t.x,t.z)};
// generic ribbon along the track: profile [[offset,height,abs?],...]; heights follow the track's elevation unless abs
function ribbon(prof,vs,m,step=1,from=0,to=N,flt=null,sh=false){const pos=[],uv=[],idx=[],Rn=prof.length;let rows=0;
  for(let i=from;i<=to;i+=step){const k=idw(i),p=P[k],n=NL[k],u=(i>=N?LEN+L[k]:L[k])/vs;
    const ev=prof.map(([o,y,abs])=>[typeof o==='function'?o(k):o,typeof y==='function'?y(k):y,abs]);let tot=0;for(let j=1;j<Rn;j++)tot+=Math.hypot(ev[j][0]-ev[j-1][0],ev[j][1]-ev[j-1][1]);let acc=0;
    ev.forEach(([oo,yy,abs],j)=>{pos.push(p.x+n.x*oo,abs?yy:yy+EL[k],p.z+n.z*oo);if(j)acc+=Math.hypot(oo-ev[j-1][0],yy-ev[j-1][1]);uv.push(u,acc/(tot||1))});rows++}
  for(let r=0;r<rows-1;r++){if(flt&&!flt(idw(from+r*step)))continue;for(let j=0;j<Rn-1;j++){const a=r*Rn+j,b=a+Rn;idx.push(a,b,a+1,a+1,b,b+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  m.side=T.DoubleSide;const me=new T.Mesh(g,m);me.receiveShadow=true;me.castShadow=sh;S.add(me);return me}
// ---------- Kronenring: sections, walls, open edge, upper level, bell (indices at 0.6 m) ----------
const SEC={tun0:790,tun1:995,gate:770,bridge0:1630,bridge1:1785,bellI:1702,ramps:[],pads:[],critters:[],
  deck:{i0:1322,a:42,b:66,c:73,d:89,e:131,tot:177,h:2.8,kh:.7,pit:3.4,o0:1.4,o1:W+KB+.2}};
const inTun=i=>{i=idw(i);return i>=SEC.tun0&&i<=SEC.tun1};
for(let i=0;i<N;i++){TUN.push(inTun(i));ELV.push(EL[i]>.55);WL.push(TUN[i]?W+KB+.9:ELV[i]?W+KB+.7:WALL)}
// the shoulders narrow towards the castle gate and stay narrow from the tunnel up to the rampart, so nobody drives through the gate piers
{const TW=W+KB+.9,FUN=46;for(let d=1;d<=FUN+20;d++){const i=SEC.tun0-d;WL[i]=d<=20?TW:TW+(WALL-TW)*sm((d-20)/FUN)}for(let i=SEC.tun1+1;i<N&&!ELV[i];i++)WL[i]=TW}
// v15.1: WF = inner face of the wall as it is drawn (ground: the stone balustrade stands just outside WL; rampart, bridges and
// tunnel: the wall is at WL). GRASS = there is grass beside the road (ground only, wide shoulders)
const WF=[],GRASS=[];const okR=j=>!TUN[idw(j)]&&!TUN[idw(j-6)]&&!TUN[idw(j+6)]&&!ELV[idw(j)]&&!ELV[idw(j+4)]&&!ELV[idw(j-4)];   // "open ground": no tunnel / elevated part nearby
for(let i=0;i<N;i++){WF.push(okR(i)?WL[i]+.38:TUN[i]?WL[i]-1.2*sm(Math.min(i-SEC.tun0,SEC.tun1-i)/12):WL[i]);GRASS.push(!TUN[i]&&!ELV[i]&&WL[i]>W+KB+1.5)}
// v20.6 (tests/walls.js): where something drawn stands inside the usual wall line, the wall is where it is: castle gate piers,
// the iron threshold and the first (thicker) tunnel beams, the exit piers, a pier where the rampart starts, the bell bridge parapet
for(const [i0,i1,f] of[[SEC.tun0-43,SEC.tun0-39,W+KB+2.83],[SEC.tun0-28,SEC.tun0-17,W+KB+.77],[SEC.tun0-16,SEC.tun0+12,W+KB-.1],[SEC.tun1+1,SEC.tun1+14,W+KB+.77],[SEC.tun1+54,SEC.tun1+58,W+KB+.6],[SEC.deck.i0-9,SEC.deck.i0-3,W+KB-.25],[SEC.bellI-22,SEC.bellI-16,W+KB+.48]])for(let i=i0;i<=i1;i++)WF[idw(i)]=Math.min(WF[idw(i)],f); // tunnel: the kerb of the raised walkway
// the bridge passes over the straight here: no retaining wall, an open girder instead
const overStraight=i=>i>=SEC.bridge0&&i<=SEC.bridge1&&Math.abs(P[i].x)<30;
// Phase 0: the middle of the bell bridge has an open edge (low kerb + lantern posts, no parapet): whoever leaves the deck there falls
const openEdge=i=>{i=idw(i);return i>=SEC.bridge0+12&&i<=SEC.bridge1-12};const RESPAWN_T=2.0;
// v24.9: what stands at the open edge is solid (physics/walls_respawn.js edgePush): the gold posts (drawn by world/rampart.js from
// this list), the stone pillars, the ends of the parapet where the open part begins and ends, and the two bell towers (bell_tower.js, 4.2 m square).
// Boxes in track coordinates: point i, side offset o, half length hs / half width hl, height above the deck y0..y1.
// pw = deck edge (parapet inner face), post = post line (a vehicle whose middle passes it between two posts falls),
// face = outer side of the deck (a falling vehicle stays on it until it is clear of it)
const EDGE={pw:W+KB+.7,obs:[],near:i=>idw(i-SEC.bridge0+20)<=SEC.bridge1-SEC.bridge0+40};EDGE.post=EDGE.pw+.2;EDGE.face=EDGE.pw+.7;EDGE.tow=W+KB+3.2;
for(let i=SEC.bridge0+12;i<=SEC.bridge1-12;i+=16)for(const s of[1,-1])EDGE.obs.push({i,o:s*EDGE.post,hs:.3,hl:.3,y0:-1.5,y1:1.8,post:1});
for(let i=0;i<N;i+=12)if(openEdge(i))for(const s of[1,-1])EDGE.obs.push({i,o:s*(EDGE.pw+.35),hs:.42,hl:.42,y0:-1.5,y1:4.9});   // stone pillars with lanterns (rampart.js, every 12th point)
for(const [i,d] of[[SEC.bridge0+11,-1],[SEC.bridge1-11,1]])for(const s of[1,-1])EDGE.obs.push({i,ds:d*5,o:s*(EDGE.pw+.35),hs:5,hl:.35,y0:-9,y1:1.05});
// upper level on the rampart: incline, plateau, kicker, a jumpable gap (moat), plateau, slope back down
const DK=SEC.deck;
function deckH(i,lat){const d=idw(i-DK.i0);if(d>=DK.tot||lat<=DK.o0||lat>=DK.o1)return 0;
  if(d<DK.a)return DK.h*sm(d/DK.a);if(d<DK.b)return DK.h;if(d<DK.c)return DK.h+DK.kh*(d-DK.b)/(DK.c-DK.b);if(d<DK.d)return -DK.pit;if(d<DK.e)return DK.h;return DK.h*(1-sm((d-DK.e)/(DK.tot-DK.e)))}
const inGap=(i,lat)=>{const d=idw(i-DK.i0);return d>=DK.c&&d<DK.d&&lat>DK.o0&&lat<DK.o1};
SEC.ramps.push({i0:2128,len:16,o0:-W+.6,o1:-3.2,h:1.45,name:'Schlussrampe'});
SEC.pads.push({i:110,o:6,w:3.2},{i:1395,o:-6.5,w:3.2},{i:DK.i0+DK.d+20,o:(DK.o0+DK.o1)/2,w:3.2},{i:2104,o:-7.4,w:2.4});
SEC.lips=[{i:DK.i0+DK.c,o0:DK.o0}];
SEC.boxRows=[{i:420,o:[2.5,5.5,8.5,11.2],dbl:[5.5]},{i:1092},{i:1880}];
SEC.gemRows=[[60,-5],[520,6],[880,-6],[1180,4],[1560,-4],[1950,5],[2280,-3]];
SEC.critters.push({i:850,n:1,type:'guard',lo:-W+1.2,hi:-1.2},{i:948,n:1,type:'guard',lo:1.2,hi:W-1.2});
// bell: pendulum across the bridge; time-driven so every rider sees the same bell
// v18: c is the lateral rest position of the bell (driver's left = +). Up to v17.2 the visible bell hung mirrored to its hit area; now pivot,
// swing, shadow, zone, sound and hit circle all come from the same BELL.lat
const BELL={i:SEC.bellI,c:2.2,len:12.4,piv:15.2,amp:.62,per:5.6,r:2.45,vs:1.22,ang:0,lat:0,h:0,prev:0,pfq:0};
// v24.9 the bell towers with their brackets, the block and bay before the left one, the round gate towers at both ends of the arch
// (measured from the drawn scene: tests/edge_fall.js); cr = round tower radius
for(const s of[1,-1])EDGE.obs.push({i:SEC.bellI,o:s*(EDGE.tow-.3),hs:4.4,hl:2.1,y0:-9,y1:BELL.piv+6});
EDGE.obs.push({i:SEC.bellI-20,ds:.3,o:15.55,hs:1.3,hl:.85,y0:-9,y1:9},{i:SEC.bellI-20,ds:.3,o:17.7,hs:5.4,hl:1.2,y0:-9,y1:9},
  {i:SEC.bridge0+14,o:-19.2,cr:4.3,y0:-30,y1:30},{i:SEC.bridge0+101,o:-18.9,cr:4,y0:-30,y1:30},{i:SEC.bridge0+107,o:20.9,cr:6.1,y0:-30,y1:30});
// a gap shorter than a vehicle between two things at the edge is closed (no wedging between them, nobody fits through anyway)
for(const sg of[1,-1]){const e=EDGE.obs.filter(o=>!o.cr&&Math.sign(o.o)===sg&&Math.abs(o.o)-o.hl<EDGE.post).map(o=>({o,a:L[o.i]+(o.ds||0)-o.hs,b:L[o.i]+(o.ds||0)+o.hs})).sort((x,y)=>x.a-y.a);
  for(let k=1;k<e.length;k++){const g0=e[k-1].b,g1=e[k].a;if(g1>g0&&g1-g0<3.8){const c=(g0+g1)/2,i=e[k-1].o.i;EDGE.obs.push({i,ds:c-L[i],o:sg*EDGE.post,hs:(g1-g0)/2+.05,hl:.3,y0:-1.5,y1:1.8})}}}
// v16 danger zone of the bell: a soft red patch on the road that follows the bell and glows strongest at the bottom of its swing
function bellZone(){const m=new T.Mesh(new T.CircleGeometry(BELL.r*1.25,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:softT,color:'#ff3b30',transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false}));m.renderOrder=3;S.add(m);BELL.zone=m
  // v18: a dark, soft shadow straight under the bell. Its dark core is exactly the hit circle of step() (BELL.r + .55 m), so what the
  // eye reads as "under the bell" is what counts; it gets lighter while the bell rises towards the turning points
  const R=(BELL.r+.55)/.8,st=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.62,'rgba(0,0,0,.95)');gr.addColorStop(.8,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  const sh=new T.Mesh(new T.CircleGeometry(R,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:st,color:'#1a1420',transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));sh.renderOrder=2;S.add(sh);BELL.shad=sh}
function bellTick(t){BELL.prev=BELL.ang;BELL.ang=BELL.amp*Math.sin(t*2*Math.PI/BELL.per);BELL.lat=BELL.c+BELL.len*Math.sin(BELL.ang);BELL.h=BELL.piv-BELL.len*Math.cos(BELL.ang);return BELL}

// floor is needed at once: ramps, pads, boxes and gems are placed with rampH() while the scenery is built
Object.assign(TRACK,{id:'kronenring',name:'Kronenring',floor:deckH});
// ---------- road surface: ramps (every track) plus what the track package adds ----------
// ramps: {i0, len, o0..o1, h}; a ramp is a wedge with a clean, lit edge. Heights are metres above EL[i].
function rampH(i,lat){i=idw(i);for(const r of SEC.ramps){const d=idw(i-r.i0);if(d<r.len&&lat>r.o0&&lat<r.o1)return r.h*(d+1)/r.len}return TRACK.floor(i,lat)}
// just before an edge where a rider takes off: no drift hop, tricks count already
function nearLip(r){for(const rm of SEC.ramps){const d=idw(rm.i0+rm.len-r.idx);if(d<12)return true}for(const l of SEC.lips){if(idw(l.i-r.idx)<12&&latOf(r)>l.o0)return true}return false}
// ---------- walkers: figures that cross the road slowly (tunnel workers, forest folk ...) ----------
// The track package builds the figures and fills `critters`; movement, contact and drawing are the same everywhere.
// One entry: {m: mesh, i: track point, lat, lo..hi: way across, dir, spd, ph: phase, hit: Set, x, y, z, hop, r2: contact radius²}
const critters=[];
function walkersStep(dt){
  for(const c of critters){c.lat+=c.dir*c.spd*dt;if(c.lat>c.hi){c.dir=-1;c.lat=c.hi}if(c.lat<c.lo){c.dir=1;c.lat=c.lo}const p=at(c.i,c.lat);c.x=p.x;c.z=p.z;c.y=p.y;if(c.hop>0)c.hop-=dt;
    // one contact slows a rider once
    for(const r of racers){const d2=(r.x-c.x)**2+(r.z-c.z)**2;if(d2<c.r2&&r.y<.9){if(!c.hit.has(r.id)){c.hit.add(r.id);c.hop=.3;if(!prot(r)&&r.stun<=0){gemLoss(r);r.spd*=.6;r.bump=.4;r.dDir=0;r.dT=0;if(r.me){sfx('bump');flash('Rums!','#ffd27a')}}}}else if(d2>16)c.hit.delete(r.id)}}}
function walkersFrame(t){for(const c of critters){c.m.position.set(c.x,c.y+(c.hop>0?Math.sin(c.hop/.3*Math.PI)*.25:Math.abs(Math.sin(t*5+c.ph))*.04),c.z);c.m.rotation.y=yawAt(c.i)+(c.dir>0?-Math.PI/2:Math.PI/2)}}
// AI: a lane beside a walker it sees
function walkersDodge(r,to){for(const c of critters){const d=idw(c.i-r.idx);if(d>4&&d<80&&Math.abs(c.lat+c.dir*1.2-to)<2.8)return c.lat+(to>c.lat?3.4:-3.4)}return to}
// ---------- v17 real surfaces: photo textures (Poly Haven, CC0, see assets/tex/QUELLEN.md) loaded at boot ----------
// TX holds the loaded textures; TXA lists what to do once one has arrived. Until then (or if a file is missing) the drawn
// canvas textures below stay in place, so the game never waits on them.
const TX={},TXA=[];
// world-space box projection (stone, grass, wood): the texture has the same size on every wall, tower and step, whatever the
// mesh's own UVs or its instance scale are. One sample, the axis is chosen per pixel from the surface normal.
const MACRO='\ndiffuseColor.rgb*=.93+.07*(sin(vBp.x*.031+sin(vBp.z*.017)*2.)*sin(vBp.z*.027)+sin(vBp.x*.0071+vBp.z*.0093));';
function boxMap(m,sc,macro=false,tag=''){m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 vBp;varying vec3 vBn;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 bw=vec4(transformed,1.);vec3 bn=objectNormal;\n#ifdef USE_INSTANCING\nbw=instanceMatrix*bw;bn=mat3(instanceMatrix)*bn;\n#endif\nvBp=(modelMatrix*bw).xyz;vBn=mat3(modelMatrix)*bn;');
   const F=c=>T.ShaderChunk[c].replace(/vMapUv|vNormalMapUv|vRoughnessMapUv/g,'bUv');
   sh.fragmentShader='varying vec3 vBp;varying vec3 vBn;\n'+sh.fragmentShader.replace('#include <map_fragment>','vec3 ban=abs(normalize(vBn));vec2 bUv=(ban.y>.7?vBp.xz:(ban.x>ban.z?vBp.zy:vBp.xy))*'+sc.toFixed(4)+';\n'+F('map_fragment')+(macro?MACRO:''))
     .replace('#include <normal_fragment_begin>',F('normal_fragment_begin')).replace('#include <normal_fragment_maps>',F('normal_fragment_maps')).replace('#include <roughnessmap_fragment>',F('roughnessmap_fragment'))};
  m.customProgramCacheKey=()=>'box'+sc+macro+tag;return m}
// timber: instanced unit boxes get their texture along the longest side of each instance (grain follows the beam), in metres
function grainMat(m,su,sv){m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
{vec3 gs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),gp=position*gs,ga=abs(normal);vec2 gw;
 if(gs.x>=gs.y&&gs.x>=gs.z)gw=vec2(gp.x,ga.y>.5?gp.z:gp.y);else if(gs.y>=gs.z)gw=vec2(gp.y,ga.x>.5?gp.z:gp.x);else gw=vec2(gp.z,ga.x>.5?gp.y:gp.x);
 gw=gw*vec2(${su.toFixed(4)},${sv.toFixed(4)})+vec2(instanceMatrix[3].x*.37,instanceMatrix[3].z*.23+instanceMatrix[3].y*.11);
 #ifdef USE_MAP
 vMapUv=gw;
 #endif
 #ifdef USE_EMISSIVEMAP
 vEmissiveMapUv=gw;
 #endif
 #ifdef USE_NORMALMAP
 vNormalMapUv=gw;
 #endif
}
#endif`)};m.customProgramCacheKey=()=>'grain'+su+sv;return m}
// ---------- v17 Meshy scenery (castle palace, towers, gatehouse, belfries, clockwork): each model is one mesh with one texture,
// drawn as instances at fixed places. They stream in after the start screen is ready (until then the simple code shapes stand
// there) and neither cast nor receive shadows. One shared shader, compiled at boot by a hidden dummy, so nothing stalls mid-race.
const MAPM={q:[],on:{},busy:true};window.__map=MAPM;
function mapMat(tex,em=.16){return new T.MeshStandardMaterial({map:tex,roughness:.82,metalness:0,envMapIntensity:.4,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:em})}
function mapAdd(file,spots,after,em){MAPM.q.push([file,spots,after,em])}
function mapNext(){const e=MAPM.q.shift();if(!e){MAPM.busy=false;return}MAPM.busy=true;const [file,spots0,after,em]=e,groups=spots0.some(s=>s.length&&Array.isArray(s[0]))?spots0:[spots0],L=MAPM.L||(MAPM.L=new GLTFLoader()),nx=()=>setTimeout(mapNext,60);
  L.load('assets/models/map/'+file+'.glb?v='+BUILD,g=>{try{let src=null;g.scene.traverse(o=>{if(o.isMesh&&!src)src=o});const tex=src.material.map;tex.anisotropy=4;R.initTexture(tex);
    const mt=mapMat(tex,em);let im=null;for(const spots of groups){if(!spots.length)continue;im=new T.InstancedMesh(src.geometry,mt,spots.length);spots.forEach(([x,y,z,ry,s,sy,sz],k)=>{dm.position.set(x,y,z);dm.rotation.set(0,ry,0);dm.scale.set(s,sy||s,sz||s);dm.updateMatrix();im.setMatrixAt(k,dm.matrix)});
      im.castShadow=false;im.receiveShadow=false;im.computeBoundingSphere();S.add(im)}dm.scale.set(1,1,1);dm.rotation.set(0,0,0);MAPM.on[file]=im;if(after)after(im)}catch(e){console.warn('map',file,e)}nx()},undefined,nx)}
// ---------- the crown sign: painted (banners) and as a solid (item boxes, start gantry) ----------
function crownPath(g,cx,cy,s){g.beginPath();g.moveTo(cx-s,cy+s*.55);g.lineTo(cx-s*1.05,cy-s*.35);g.lineTo(cx-s*.5,cy+.05*s);g.lineTo(cx,cy-s*.75);g.lineTo(cx+s*.5,cy+.05*s);g.lineTo(cx+s*1.05,cy-s*.35);g.lineTo(cx+s,cy+s*.55);g.closePath();g.fill();g.fillRect(cx-s,cy+s*.68,2*s,s*.22);for(const [dx,dy] of[[-1.05,-.35],[0,-.75],[1.05,-.35]]){g.beginPath();g.arc(cx+dx*s,cy+dy*s-s*.12,s*.14,0,7);g.fill()}}
// the Kronenring crown as a solid: body with three points, a band and three pearls (item boxes, start gantry)
function crownGeo(){const sh=new T.Shape();[[-.4,-.2],[-.47,.26],[-.22,.02],[0,.4],[.22,.02],[.47,.26],[.4,-.2]].forEach(([x,y],k)=>k?sh.lineTo(x,y):sh.moveTo(x,y));
  const gs=[new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false}).translate(0,0,-.1),new T.BoxGeometry(.92,.16,.27).translate(0,-.29,0)];for(const [x,y] of[[-.47,.3],[0,.45],[.47,.3]])gs.push(new T.OctahedronGeometry(.09).translate(x,y,0));
  return mergeGeometries(gs.map(q=>{const n=q.index?q.toNonIndexed():q;for(const k of Object.keys(n.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')n.deleteAttribute(k);n.clearGroups();return n}))}
// ---------- soft light helpers shared by the tracks: positions are collected while the scenery is built, drawn in one go later ----------
const lightPools=[];   // light islands on the ground: [x, y, z, size, colour]
const GLOWP=[];   // lantern positions: one soft glow sprite each, all in a single draw call
// flags and banners wave a little (one shared time uniform, bent in the vertex shader)
const WAVE={value:0};function wavy(m,amp=.18){m.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.21;\n#else\nfloat ph=0.;\n#endif\ntransformed.z+=sin(uT*2.6+ph+position.y*1.7)*'+amp.toFixed(2)+'*(1.-uv.y);')};m.customProgramCacheKey=()=>'wavy'+amp;return m}
// ---------- v18 tribuene: stands with four ranks, wooden benches, stairs, castle wall with doorways; the eight fan characters and their cheer
// Spectators: eight fan characters (fox, frog, robot, moth, human, plant figure, raccoon, alien) from assets/models/map/fans.glb, all on
// ONE atlas (assets/tex/fans_atlas.webp). They are pre-arranged as double blocks of seats (three arrangements) that repeat along every
// stand. Near the camera the front rank uses the detailed meshes and the ranks behind the simple ones; further away only the two front
// ranks are meshes and the rest are picture cards; far away everything is a card (CROWD.tick switches per piece by distance).
// All movement is in the vertex shader: arms swing about the shoulder, hop, lean, ears/antennae/flag sway. The cheer is no timer:
// CROWD.tick passes the positions of the twelve riders, a figure gets excited while riders are close (a group counts more than one
// rider) and calms down after them. Every figure has its own small delay and its own way to cheer, so twins in one block differ.
const CROWD={pieces:[],chunks:[],back:null,far:null,ZERO:new T.Matrix4().makeScale(0,0,0),near:46,mid:100,grp:Array.from({length:12},()=>new T.Vector3()),tick(){}};
const FAN={H:2.3,names:['fox','frog','robot','moth','human','plant','raccoon','alien'],
  // shoulder (x,y) and hand (x,y) of the unit-high master figures; the moth has wings instead of arms
  arm:{fox:[.105,.5,.335,.335],frog:[.135,.46,.32,.26],robot:[.16,.39,.275,.19],human:[.105,.655,.245,.36],plant:[.21,.285,.418,.185],raccoon:[.15,.445,.36,.325],alien:[.115,.42,.28,.195]}};
function fanAnim(m,card){m.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.uniforms.uG={value:CROWD.grp};
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
uniform float uT;uniform vec3 uG[12];attribute vec4 aF;attribute vec4 aB;attribute vec3 aP;varying float vRole;
vec3 fRot(vec3 v,vec3 ax,float a){float c=cos(a),s=sin(a);return v*c+cross(ax,v)*s+ax*dot(ax,v)*(1.-c);}`).replace('#include <begin_vertex>',`#include <begin_vertex>
{vRole=aF.w;float fx=max(1e-4,length(instanceMatrix[0].xyz)),ih=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453),fh=fract(aF.x*13.7+ih*5.3),f2=fract(fh*7.31),f3=fract(fh*3.17+.4);
 vec3 wb=(instanceMatrix*vec4(aB.xyz,1.)).xyz;float ex=0.;
 for(int k=0;k<12;k++){ex+=uG[k].z*(1.-smoothstep(30.,66.,distance(wb.xz,uG[k].xy)+(fh-.5)*18.));}
 ex=min(1.,ex)*(.72+.28*f3);
 int ty=int(aF.w+.5);float sw=sin(uT*(6.5+f2*3.)+fh*40.),idle=sin(uT*(1.1+f2)+fh*31.),hop=.12;
`+(card?` if(ty==0)hop=.8;else if(ty==3||f2>=.5)hop=.3;
 vec3 cd=cameraPosition-instanceMatrix[3].xyz;vec2 cl=normalize(vec2(dot(instanceMatrix[0].xyz,cd)/fx-aB.x*fx,dot(instanceMatrix[2].xyz,cd)-aB.z));
 transformed=aB.xyz+vec3(cl.y/fx,0.,-cl.x)*aP.x+vec3(0.,aP.y+ex*hop*max(0.,sw)+.02*idle,0.);
`:` float side=sign(aF.y),wgt=abs(aF.y),up=0.,osc=0.,lean=0.,rest=.06,work=0.,look=0.;
 if(ty==0){up=2.05;osc=.16;hop=.8;}                                             // fox: jumps up, both arms high
 else if(ty==1){up=2.25;osc=.08;hop=.1;}                                        // frog: lifts the fan scarf over its head
 else if(ty==6){if(side>0.){up=2.1;osc=.4;rest=.8;}else{up=.5;osc=.1;}hop=.14;} // raccoon: waves the chequered flag
 else if(ty==3){lean=.2;hop=.32;}                                               // moth: flutters and leans forward
 else if(ty==8){if(side>0.){up=2.3;osc=.3;}else{up=.3;osc=.03;}hop=0.;lean=.05;}  // fox on the workshop gallery: lifts one hand and waves while riders pass
 else if(ty==9){up=.15;hop=0.;rest=.15;float wk=sin(uT*.9);if(side>0.)work=1.85+.2*sin(uT*7.3)*step(0.,wk);look=.14*(1.-smoothstep(-.7,-.15,wk));} // robot at the workbench: turns a screw, then bends over the gear
 else if(f2<.5){up=1.2;osc=.5;lean=.2;hop=.1;}else{up=1.95;osc=.2;lean=.05;hop=.3;} // robot, human, plant, alien: clap and lean, or arms up
 if(f3<.25&&ty!=1&&ty!=6&&side<0.)up*=.3;                                       // some cheer with one arm only
 float ang=(rest+.05*idle)*(1.-ex)+ex*(up+osc*sw);
 vec3 fw=vec3(sin(aB.w),0.,cos(aB.w)),rt=vec3(fw.z,0.,-fw.x);
 if(aF.z>1.5){float r=clamp(ang/2.25,0.,1.);transformed.y-=(1.-r)*aP.y;transformed+=fw*(1.-r)*aP.z;}   // the scarf travels with the hands
 else{if(wgt>0.)transformed=aP+fRot(transformed-aP,fw,side*ang*min(1.,wgt*1.5));
  if(work>0.&&wgt>0.)transformed=aP+fRot(transformed-aP,rt,-work*min(1.,wgt*1.5));
  if(aF.z>0.){transformed+=rt*sin(uT*(2.3+f2*2.)+fh*17.+position.y*2.)*(.03+.07*ex)*aF.z;if(ty==3)transformed+=fw*aF.z*sin(uT*10.+fh*10.)*.16*(.25+ex)*sign(dot(transformed-aB.xyz,rt));}}
 transformed=aB.xyz+fRot(transformed-aB.xyz,rt,ex*lean*(.7+.3*sw)+.025*idle+look);
 transformed.y+=ex*hop*max(0.,sw)+.02*idle;transformed.x=aB.x+(transformed.x-aB.x)/fx;
`)+` if(fh<.07&&ty<8)transformed=aB.xyz;}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vRole;');
  // the workshop robot is copper: its pale shell takes the colour, eyes and dark parts stay
  if(!card)sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(vRole>8.5){float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.4,.16)*(.22+mx*.9),(1.-smoothstep(.18,.4,mx-mn))*smoothstep(.12,.3,mx));}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.2;')};
  m.customProgramCacheKey=()=>'fan18'+(card?'c':'m');return m}
const FANM=fanAnim(new T.MeshStandardMaterial({color:'#ffffff',roughness:.82,metalness:0,envMapIntensity:.3}),false),FANC=fanAnim(new T.MeshBasicMaterial({color:'#efe4d8',alphaTest:.5,side:T.DoubleSide}),true);
function fanTex(t){t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;FANM.map=FANC.map=t;FANM.needsUpdate=FANC.needsUpdate=true}
// called once when fans.glb has arrived (before the start button is released): builds the double blocks and puts one on every piece
function fanBuild(scene){const src={};scene.traverse(o=>{if(o.isMesh){o.updateWorldMatrix(true,false);const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);src[o.name]=g}});
  const H=FAN.H,R4=(()=>{let s=977;return()=>(s=(s*16807)%2147483647)/2147483647})(),UW=2048,UH=1536;
  const raw=(pos,uv,aw,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('_aw',new T.Float32BufferAttribute(aw,3));g.setIndex(idx);g.computeVertexNormals();return g};
  // props (unit space of the master figures): the raccoon's flag on its raised arm, the frog's scarf (modelled in the raised pose)
  const flag=(()=>{const A=FAN.arm.raccoon,l=Math.hypot(A[2]-A[0],A[3]-A[1]),dx=(A[2]-A[0])/l,dy=(A[3]-A[1])/l,px=-dy,py=dx,z=.07,pos=[],uv=[],aw=[],idx=[];
    const quad=(a,b,c,d,ua,ub,uc,ud,w)=>{const n=pos.length/3;for(const [p,u,k] of[[a,ua,0],[b,ub,1],[c,uc,2],[d,ud,3]]){pos.push(p[0],p[1],p[2]);uv.push(u[0],u[1]);aw.push(1,w[k],0)}idx.push(n,n+1,n+2,n,n+2,n+3,n,n+2,n+1,n,n+3,n+2)};
    const at=t=>[A[2]+dx*t,A[3]+dy*t],p0=at(-.04),p1=at(.62),wu=[(768+32)/UW,(1280+32)/UH];
    quad([p0[0]-px*.013,p0[1]-py*.013,z],[p1[0]-px*.013,p1[1]-py*.013,z],[p1[0]+px*.013,p1[1]+py*.013,z],[p0[0]+px*.013,p0[1]+py*.013,z],wu,wu,wu,wu,[0,0,0,0]);
    quad([p0[0],p0[1],z-.013],[p1[0],p1[1],z-.013],[p1[0],p1[1],z+.013],[p0[0],p0[1],z+.013],wu,wu,wu,wu,[0,0,0,0]);
    const a=at(.28),b=at(.6);quad([a[0],a[1],z],[b[0],b[1],z],[b[0]+px*.34,b[1]+py*.34,z],[a[0]+px*.34,a[1]+py*.34,z],[2/UW,1470/UH],[254/UW,1470/UH],[254/UW,1282/UH],[2/UW,1282/UH],[0,0,.8,.8]);
    return raw(pos,uv,aw,idx)})();
  const scarf=(()=>{const pts=[[-.175,.73],[-.3,.9]];for(let k=1;k<8;k++){const u=k/8;pts.push([-.3+.6*u,.9+.19*Math.sin(Math.PI*u)])}pts.push([.3,.9],[.175,.73]);const pos=[],uv=[],aw=[],idx=[],n=pts.length;
    for(let k=0;k<n;k++){const a=pts[Math.max(0,k-1)],b=pts[Math.min(n-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,u=(258+k/(n-1)*508)/UW;
      pos.push(pts[k][0]+nx*.055,pts[k][1]+ny*.055,.06,pts[k][0]-nx*.055,pts[k][1]-ny*.055,.06);uv.push(u,1282/UH,u,1406/UH);aw.push(1,2,0,1,2,0);
      if(k){const q=k*2;idx.push(q-2,q-1,q,q,q-1,q+1,q-2,q,q-1,q,q+1,q-1)}}
    return raw(pos,uv,aw,idx)})();
  // one figure (or prop) in block space: scaled, turned, moved; per vertex aF (id, arm weight, second weight, type), aB (foot point, yaw), aP (shoulder of its arm)
  const put=(g0,ty,x,y,z,yaw,sc,id,role)=>{const A=FAN.arm[FAN.names[ty]],k=H*sc,c=Math.cos(yaw),s=Math.sin(yaw),P=g0.attributes.position,Nn=g0.attributes.normal,U=g0.attributes.uv,AW=g0.attributes._aw,n=P.count,
      pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),aF=new Float32Array(n*4),aB=new Float32Array(n*4),aP=new Float32Array(n*3);
    for(let i=0;i<n;i++){const px=P.getX(i)*k,py=P.getY(i)*k,pz=P.getZ(i)*k,aw=A&&AW?AW.getX(i):0,sec=AW?AW.getY(i):0,nx=Nn.getX(i),nz=Nn.getZ(i);
      pos[i*3]=x+px*c+pz*s;pos[i*3+1]=y+py;pos[i*3+2]=z-px*s+pz*c;nor[i*3]=nx*c+nz*s;nor[i*3+1]=Nn.getY(i);nor[i*3+2]=-nx*s+nz*c;uv[i*2]=U.getX(i);uv[i*2+1]=U.getY(i);
      aF[i*4]=id;aF[i*4+1]=aw;aF[i*4+2]=sec;aF[i*4+3]=role===undefined?ty:role;aB[i*4]=x;aB[i*4+1]=y;aB[i*4+2]=z;aB[i*4+3]=yaw;
      if(sec>1.5){aP[i*3]=0;aP[i*3+1]=.55*k;aP[i*3+2]=.24*k}else if(aw){const sx=Math.sign(aw)*A[0]*k;aP[i*3]=x+sx*c;aP[i*3+1]=y+A[1]*k;aP[i*3+2]=z-sx*s}else{aP[i*3]=x;aP[i*3+1]=y;aP[i*3+2]=z}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setAttribute('aF',new T.BufferAttribute(aF,4));g.setAttribute('aB',new T.BufferAttribute(aB,4));g.setAttribute('aP',new T.BufferAttribute(aP,3));g.setIndex(Array.from(g0.index.array));return g};
  const card=(ty,x,y,z,yaw,sc,id)=>{const k=H*sc,w=1.04*k/2,y0=-.02*k,y1=1.02*k,u0=(ty*256+1.5)/UW,u1=(ty*256+254.5)/UW,v0=1025.5/UH,v1=1278.5/UH,g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([x,y,z,x,y,z,x,y,z,x,y,z],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,.6,-.8,0,.6,-.8,0,.6,-.8,0,.6,-.8],3));g.setAttribute('uv',new T.Float32BufferAttribute([u0,v1,u1,v1,u1,v0,u0,v0],2));
    g.setAttribute('aF',new T.Float32BufferAttribute([id,0,0,ty,id,0,0,ty,id,0,0,ty,id,0,0,ty],4));g.setAttribute('aB',new T.Float32BufferAttribute([x,y,z,yaw,x,y,z,yaw,x,y,z,yaw,x,y,z,yaw],4));g.setAttribute('aP',new T.Float32BufferAttribute([-w,y0,0,w,y0,0,w,y1,0,-w,y1,0],3));g.setIndex([0,1,2,0,2,3]);return g};
  const FRONT=[[1,0,4,6,2,7,3,0,5,1],[6,2,0,5,3,1,4,7,0,6],[0,7,1,3,6,2,0,5,4,1]],G={near:[],mid:[],back:[],all:[]},big=g=>{g.computeBoundingSphere();g.boundingSphere.radius+=3.2;return g};
  for(let a=0;a<3;a++){const near=[],mid=[],back=[],all=[];let prev=[];
    for(let r=0;r<4;r++){const row=[];for(let q=0;q<10;q++){let ty=FRONT[a][q],n=0;if(r)do{ty=(R4()*8)|0;n++}while(n<24&&(ty===row[q-1]||ty===row[q-2]||ty===prev[q]));row.push(ty);
        const x=(q<5?-4.8:4.8)+((q%5)-2)*1.42+(r%2?.33:-.33)+(R4()-.5)*.24,y=CROWD.Y0+r*CROWD.RH,z=r*CROWD.RD+.95+(R4()-.5)*.3,yaw=Math.PI+(R4()-.5)*.6,sc=.9+R4()*.2,id=R4();
        const mesh=lod=>{const g0=src['fan_'+FAN.names[ty]+'_'+lod];if(!g0)return [];const o=[put(g0,ty,x,y,z,yaw,sc,id)];if(ty===6)o.push(put(flag,ty,x,y,z,yaw,sc,id));if(ty===1)o.push(put(scarf,ty,x,y,z,yaw,sc,id));return o};
        near.push(...mesh(r?1:0));if(r<2)mid.push(...mesh(1));else back.push(card(ty,x,y,z,yaw,sc,id));all.push(card(ty,x,y,z,yaw,sc,id))}prev=row}
    G.near.push(big(mergeGeometries(near)));G.mid.push(big(mergeGeometries(mid)));G.back.push(big(mergeGeometries(back)));G.all.push(big(mergeGeometries(all)))}
  // meshes: one object per piece and detail level (only what is near gets drawn). Cards: ONE object per arrangement for all stands; a piece
  // that is not at that distance gets an empty matrix there, so the far crowd of the whole track costs six draw calls
  const cnt=[0,1,2].map(a=>CROWD.pieces.filter(p=>p.a===a).length),cards=g=>g.map((q,a)=>{const o=new T.InstancedMesh(q,FANC,Math.max(1,cnt[a]));for(let k=0;k<o.count;k++)o.setMatrixAt(k,CROWD.ZERO);o.castShadow=o.receiveShadow=false;o.frustumCulled=false;S.add(o);return o});
  CROWD.back=cards(G.back);CROWD.far=cards(G.all);const slot=[0,0,0];
  for(const p of CROWD.pieces){const mk=g=>{const o=new T.InstancedMesh(g,FANM,1);o.setMatrixAt(0,p.M);o.instanceMatrix.needsUpdate=true;o.castShadow=o.receiveShadow=false;o.computeBoundingSphere();o.visible=false;S.add(o);return o};
    CROWD.chunks.push({x:p.x,z:p.z,l:-1,a:p.a,k:slot[p.a]++,M:p.M,near:mk(G.near[p.a]),mid:mk(G.mid[p.a])})}
  if(CROWD.shop)CROWD.shop({src,put,raw,UW,UH})} // v18: the robot and the fox of the workshop tunnel are two more figures of the same kind
CROWD.Y0=.6;CROWD.RH=1.15;CROWD.RD=2.4;
// which detail each block of seats shows, and where the riders are (the figures cheer for them)
CROWD.tick=()=>{const n2=CROWD.near*CROWD.near,m2=CROWD.mid*CROWD.mid;
  for(const c of CROWD.chunks){const d=(cam.position.x-c.x)**2+(cam.position.z-c.z)**2,l=d<n2?0:d<m2?1:2;if(l!==c.l){c.l=l;c.near.visible=l===0;c.mid.visible=l===1;
      const b=CROWD.back[c.a],f=CROWD.far[c.a];b.setMatrixAt(c.k,l===1?c.M:CROWD.ZERO);f.setMatrixAt(c.k,l===2?c.M:CROWD.ZERO);b.instanceMatrix.needsUpdate=f.instanceMatrix.needsUpdate=true}}
  for(let k=0;k<12;k++){const r=racers[k],g=CROWD.grp[k];if(r)g.set(r.x,r.z,r.me?.8:.42);else g.z=0}};
// v16 tyre barrier (Blender, one 4 m module): on the outside of the real bends on ground sections, bent along the curve
// (one instance per 4 m, turned to the track), its front exactly on the wall face WF, so what you see is what you hit.
// A wall contact pushes the nearby modules back a little and they spring back (drawing only).
const BANDE={segs:[],hits:[]};
function bandeBuild(geo){const segs=[];for(let i=0;i<N;){const c=CURV[i];if(Math.abs(c)>1/170&&okR(i)&&okR(i+4)&&okR(i-4)&&!openEdge(i)){const s=Math.sign(c),o=s*(WF[i]+.36),p=at(i,o);segs.push({i,s,x:p.x,y:p.y,z:p.z,h:yawAt(i),d:0,n:NL[i]})}
    let j=i,len=0;while(len<4&&j<N-1){len+=L[j+1]-L[j];j++}i=j+(len<4?1:0)}
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,envMapIntensity:.4}),segs.length);m.receiveShadow=true;m.castShadow=true;
  BANDE.m=m;BANDE.segs=segs;segs.forEach((g,k)=>bandeSet(k));S.add(m)}
function bandeSet(k){const g=BANDE.segs[k];dm.position.set(g.x+g.n.x*g.s*g.d,g.y,g.z+g.n.z*g.s*g.d);dm.rotation.set(0,g.h,g.d*g.s*.15);dm.scale.set(1,1,1);dm.updateMatrix();BANDE.m.setMatrixAt(k,dm.matrix)}
function bandeHit(x,z,f){if(!BANDE.m)return;for(let k=0;k<BANDE.segs.length;k++){const g=BANDE.segs[k],d2=(g.x-x)**2+(g.z-z)**2;if(d2<36)g.d=Math.max(g.d,.28*f*(1-Math.sqrt(d2)/6))}}
function bandeTick(dt){if(!BANDE.m)return;let ch=false;for(let k=0;k<BANDE.segs.length;k++){const g=BANDE.segs[k];if(g.d>0){g.d=Math.max(0,g.d-dt*.9);bandeSet(k);ch=true}}if(ch)BANDE.m.instanceMatrix.needsUpdate=true}
// boost pads: glowing orange/gold chevron plates (own design), clearly brighter than the asphalt
const padT=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#ff6408';g.fillRect(0,0,w,h);g.fillStyle='#fff1a8';for(let y=8;y<h;y+=64){g.beginPath();g.moveTo(10,y+40);g.lineTo(w/2,y);g.lineTo(w-10,y+40);g.lineTo(w-10,y+58);g.lineTo(w/2,y+18);g.lineTo(10,y+58);g.closePath();g.fill()}
  g.strokeStyle='#fff1a8';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8)});padT.wrapT=T.RepeatWrapping;
const padM=mat('#fff',{map:padT,emissive:'#ff5a00',emissiveMap:padT,emissiveIntensity:.75,roughness:.4,envMapIntensity:.2});
for(const pd of SEC.pads){const m=add(new T.PlaneGeometry(pd.w||3.2,6.2),padM,S,0,0,0,false);const p=at(pd.i,pd.o,.06+rampH(pd.i,pd.o));m.position.copy(p);m.rotation.set(-Math.PI/2,yawAt(pd.i),0,'YXZ');pd.m=m;pd.p=p}

// ---------- Kronenring: ramps with burgundy chevrons, side flags and a lit lip ----------

// final ramp: striped wedge with a lit lip (own design: yellow/blue chevrons)
{const rT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8e1f36';g.fillRect(0,0,w,h);g.fillStyle='#f6ecd6';for(let y=-h;y<h*2;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w/2,y-50);g.lineTo(w,y);g.lineTo(w,y+26);g.lineTo(w/2,y-24);g.lineTo(0,y+26);g.closePath();g.fill()}});
 const rm=mat('#fff',{map:rT,roughness:.55,envMapIntensity:.4}),sideM=mat('#5a1424',{roughness:.6}),edgeM=glow('#fff3b0',1.6);
 for(const r of SEC.ramps){const pos=[],uv=[];const ix=[];let row=0;
  for(let d=0;d<=r.len;d++){const i=idw(r.i0+d),h=r.h*d/r.len;for(const o of[r.o0,r.o1]){const p=at(i,o,h+.05);pos.push(p.x,p.y,p.z);uv.push(o===r.o0?0:Math.max(1,(r.o1-r.o0)/4),d/r.len*1.5)}row++}
  for(let q=0;q<row-1;q++){const a=q*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const me=new T.Mesh(g,rm);me.material.side=T.DoubleSide;me.receiveShadow=true;me.castShadow=true;S.add(me);
  const e=idw(r.i0+r.len),pa=at(e,r.o0,0),pb=at(e,r.o1,0),ta=at(e,r.o0,r.h+.05),tb=at(e,r.o1,r.h+.05);
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([pa.x,pa.y,pa.z,pb.x,pb.y,pb.z,ta.x,ta.y,ta.z,tb.x,tb.y,tb.z],3));fg.setIndex([0,1,2,2,1,3]);fg.computeVertexNormals();const fm=new T.Mesh(fg,sideM);fm.material.side=T.DoubleSide;S.add(fm);
  for(const o of[r.o0,r.o1]){const sp=[];for(let d=0;d<=r.len;d++){const i=idw(r.i0+d),h=r.h*d/r.len,p0=at(i,o,0),p1=at(i,o,h+.05);sp.push(p0.x,p0.y,p0.z,p1.x,p1.y,p1.z)}const si=[];for(let q=0;q<r.len;q++){const a=q*2;si.push(a,a+2,a+1,a+1,a+2,a+3)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setIndex(si);sg.computeVertexNormals();const smm=new T.Mesh(sg,sideM);smm.material.side=T.DoubleSide;S.add(smm)}
  const lip=add(new T.BoxGeometry(r.o1-r.o0+.1,.22,.42),edgeM,S,0,0,0,false);lip.position.copy(at(e,(r.o0+r.o1)/2,r.h+.06));lip.rotation.y=yawAt(e);
  // Phase 0 (grid 11): clean joint to the asphalt (dark rubber sill with a yellow edge) and a striped take-off edge under the glowing lip
  {const sT=canvasTex(128,16,(q,w,hh)=>{for(let x=0;x<w;x+=16){q.fillStyle=(x/16)%2?'#1b2a4a':'#ffd23a';q.fillRect(x,0,16,hh)}});sT.wrapS=T.RepeatWrapping;sT.repeat.set(Math.round((r.o1-r.o0)/1.2),1);
   const sill=add(new T.BoxGeometry(r.o1-r.o0+.2,.06,.9),mat('#2a2a30',{roughness:.9}),S,0,0,0,false);sill.position.copy(at(r.i0,(r.o0+r.o1)/2,.04));sill.rotation.y=yawAt(r.i0);
   const se=add(new T.PlaneGeometry(r.o1-r.o0+.2,.22),mat('#fff',{map:sT,roughness:.6}),S,0,0,0,false);se.position.copy(at(r.i0-1,(r.o0+r.o1)/2,.075));se.rotation.set(-Math.PI/2,0,0);se.rotation.y=0;se.quaternion.setFromEuler(new T.Euler(-Math.PI/2,0,-yawAt(r.i0)+Math.PI,'YXZ'));
   const fT=sT.clone();fT.needsUpdate=true;const face=add(new T.PlaneGeometry(r.o1-r.o0,r.h*.9),mat('#fff',{map:fT,roughness:.6,side:T.DoubleSide}),S,0,0,0,false);face.position.copy(at(e+.4,(r.o0+r.o1)/2,r.h*.47));face.rotation.y=yawAt(e)}
  for(const o of[r.o0-.6,r.o1+.6]){const fp=at(e,o,0);add(new T.CylinderGeometry(.06,.06,3.2,6),mat('#eeeeee'),S,fp.x,fp.y+1.6,fp.z);const fl=add(new T.PlaneGeometry(1.1,.7),mat('#ffd23a',{side:T.DoubleSide,emissive:'#ffb000',emissiveIntensity:.35}),S,fp.x,fp.y+2.85,fp.z,false);fl.rotation.y=yawAt(e)+Math.PI/2}}}
// ---------- Kronenring: road, painted lines, kerbs ----------
// asphalt: the photo texture gives the grain (3 m tile); this drawn layer lies over it once per 24 m of road with soft colour
// patches, darker wheel lines and a few repaired cracks (canvas x = along, y = across), neutral grey so it only modulates
const asphalt=canvasTex(512,1024,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,r=50+rnd()*170,gr=g.createRadialGradient(x,y,0,x,y,r);const d=rnd()<.5;gr.addColorStop(0,d?'rgba(96,92,90,.3)':'rgba(176,170,164,.2)');gr.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  for(const c of[.33,.5,.67]){const gr=g.createLinearGradient(0,h*(c-.07),0,h*(c+.07));gr.addColorStop(0,'rgba(70,66,64,0)');gr.addColorStop(.5,'rgba(70,66,64,.22)');gr.addColorStop(1,'rgba(70,66,64,0)');g.fillStyle=gr;g.fillRect(0,h*(c-.07),w,h*.14)}
  for(let i=0;i<60000;i++){const v=100+rnd()*56|0;g.fillStyle=`rgba(${v+3},${v},${v-3},${.07+rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,1.2,1.2)}
  for(const s of[0,1]){const gr=g.createLinearGradient(0,s?h:0,0,s?h-70:70);gr.addColorStop(0,'rgba(170,160,150,.35)');gr.addColorStop(1,'rgba(170,160,150,0)');g.fillStyle=gr;g.fillRect(0,s?h-70:0,w,70)} // dusty, lighter edges
  for(const c of[.29,.36,.45,.55,.64,.71]){g.strokeStyle='rgba(52,48,46,.14)';g.lineWidth=6+rnd()*5;g.beginPath();for(let x=0;x<=w;x+=16){const y=h*c+Math.sin(x/w*6.283*2+c*9)*5;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  for(let k=0;k<4;k++){let x=rnd()*w,y=h*(.18+rnd()*.64);g.strokeStyle='rgba(40,38,37,.5)';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);for(let s=0;s<9;s++){x+=8+rnd()*14;y+=(rnd()-.5)*18;g.lineTo(x,y)}g.stroke();g.strokeStyle='rgba(170,165,160,.14)';g.lineWidth=3;g.stroke()}},false);
asphalt.anisotropy=8;
const roadT=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#676360';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=84+rnd()*40|0;g.fillStyle=`rgb(${v+3},${v},${v-2})`;g.fillRect(rnd()*w,rnd()*h,1,1)}});roadT.repeat.set(8,8);
const roadM=mat('#fff',{map:roadT,roughness:.86,envMapIntensity:.32});
// the wear layer and a large, slow brightness variation in world space, so no repeat ever reads as tiles
roadM.onBeforeCompile=s=>{s.uniforms.uWear={value:asphalt};s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vWp;uniform sampler2D uWear;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=texture2D(uWear,vMapUv*.125).rgb*vec3(3.5,3.36,3.3)*(.95+.05*(sin(vWp.x*.031+sin(vWp.z*.017)*2.)*sin(vWp.z*.027)+sin(vWp.x*.0071+vWp.z*.0093)));')};
roadM.customProgramCacheKey=()=>'road17';
ribbon([[-W,.03],[W,.03]],24,roadM);
TXA.push(['asphalt_col',1,t=>{t.repeat.set(8,8);t.anisotropy=16;roadM.map=t;roadM.color.set('#ffffff');roadM.needsUpdate=true}],['asphalt_nor',0,t=>{t.repeat.set(8,8);roadM.normalMap=t;roadM.normalScale.set(.9,.9);roadM.needsUpdate=true}]);
// painted lines: a cream edge line on both sides and a broken centre line (one mesh, laid on the asphalt as a decal)
{const pos=[],ix=[],quad=(i0,i1,o0,o1)=>{for(let i=i0;i<i1;i++){const a=at(i,o0,.034),b=at(i,o1,.034),c=at(i+1,o0,.034),d=at(i+1,o1,.034),n=pos.length/3;pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);ix.push(n,n+2,n+1,n+1,n+2,n+3)}};
 quad(0,N,-W+.38,-W+.62);quad(0,N,W-.62,W-.38);for(let i=10;i<N-6;i+=15)quad(i,i+5,-.11,.11);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
 const lm=mat('#efe7d6',{roughness:.7,envMapIntensity:.3,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide});const me=new T.Mesh(g,lm);me.receiveShadow=true;me.frustumCulled=false;S.add(me)}
// kerbs: burgundy and cream blocks with a worn, slightly dished top and dark joints
const kerb=canvasTex(256,64,(g,w,h)=>{for(const [x,c] of[[0,'#8a1c33'],[128,'#f1e7d3']]){g.fillStyle=c;g.fillRect(x,0,128,h);const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,.2)');gr.addColorStop(.18,'rgba(255,255,255,.1)');gr.addColorStop(.82,'rgba(255,255,255,.04)');gr.addColorStop(1,'rgba(0,0,0,.24)');g.fillStyle=gr;g.fillRect(x,0,128,h);
   g.fillStyle='rgba(30,20,20,.4)';g.fillRect(x,0,2,h);g.fillRect(x+126,0,2,h)}
  for(let i=0;i<1400;i++){g.fillStyle=rnd()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.07)';g.fillRect(rnd()*w,rnd()*h,2,2)}
  for(let i=0;i<10;i++){g.strokeStyle='rgba(40,36,34,.13)';g.lineWidth=3+rnd()*5;const y=8+rnd()*48,x=rnd()*w;g.beginPath();g.moveTo(x,y);g.lineTo(x+40+rnd()*50,y+(rnd()-.5)*6);g.stroke()}});
const kerbM=mat('#fff',{map:kerb,roughness:.62,envMapIntensity:.3});
{const d=new T.InstancedMesh(new T.PlaneGeometry(.01,.01),mapMat(roadT),1);d.position.set(0,-30,0);d.frustumCulled=false;S.add(d)}
ribbon([[W,.035],[W+.15,.07],[W+KB-.15,.07],[W+KB,.035]],3.2,kerbM);
ribbon([[-W-KB,.035],[-W-KB+.15,.07],[-W-.15,.07],[-W,.035]],3.2,kerbM.clone());
{const chk=canvasTex(208,16,g=>{for(let y=0;y<2;y++)for(let x=0;x<26;x++){g.fillStyle=(x+y)%2?'#2a2a2a':'#f4f4f4';g.fillRect(x*8,y*8,8,8)}});
 const sl=add(new T.PlaneGeometry(2*W,1.6),mat('#fff',{map:chk,roughness:.7}),S,P[0].x,.045+EL[0],P[0].z,false);sl.rotation.set(-Math.PI/2,yawAt(0),0,'YXZ')}
// courtyard lawn with mowing stripes; shoulders at track height out to the rail, then down to the field (not on raised parts)
const grassT=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#4f8f2c';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle=i%2?'rgba(140,180,60,.28)':'rgba(40,96,30,.2)';g.fillRect(0,i*h/8,w,h/8)}
  for(let i=0;i<9000;i++){g.fillStyle=rnd()<.5?'rgba(160,210,90,.33)':'rgba(34,96,28,.25)';g.fillRect(rnd()*w,rnd()*h,1.5,3.5)}});grassT.repeat.set(160,160);
const grassM=boxMap(mat('#fff',{map:grassT,roughness:.95,envMapIntensity:.25}),1/9,true,'g');grassT.repeat.set(1,1);
const ground=add(new T.PlaneGeometry(3200,3200),grassM,S,0,-.25,0,false);ground.rotation.x=-Math.PI/2;
TXA.push(['grass_col',1,t=>{grassM.map=t;grassM.needsUpdate=true}]);
TXA.push(['roof_col',1,t=>{patM.map=t;patM.color.set('#e9f6f3');patM.metalness=.12;patM.roughness=.62;patM.needsUpdate=true}],['roof_nor',0,t=>{patM.normalMap=t;patM.normalScale.set(.9,.9);patM.needsUpdate=true}]);
{const gm=grassM;
 const outW=i=>WL[i]+2.5,ok=k=>!TUN[k]&&!ELV[k]&&!ELV[idw(k+3)];
 ribbon([[W+KB,.02],[i=>outW(i),.02],[i=>outW(i)+12,-.25,1]],10,gm,1,0,N,ok);
 ribbon([[i=>-outW(i)-12,-.25,1],[i=>-outW(i),.02],[-W-KB,.02]],10,gm,1,0,N,ok)}

// castle stone: pale sandstone blocks with mortar; copper and wood for the trim
const stoneT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d9cdb5';g.fillRect(0,0,w,h);const bh=32;for(let y=0;y<h;y+=bh){const off=(y/bh)%2?32:0;for(let x=-64;x<w;x+=64){const v=200+rnd()*35|0;g.fillStyle=`rgb(${v},${v-10},${v-28})`;g.fillRect(x+off+2,y+2,60,bh-4)}}
  for(let i=0;i<3000;i++){g.fillStyle=rnd()<.5?'rgba(120,100,80,.18)':'rgba(255,245,225,.18)';g.fillRect(rnd()*w,rnd()*h,2,2)}});
const stoneM=boxMap(mat('#fff',{map:stoneT,roughness:.86,envMapIntensity:.35}),1/4.2,false,'s'),stoneD=boxMap(mat('#fff',{map:stoneT.clone(),roughness:.9,color:'#b9ad98'}),1/3.6,false,'d');stoneD.userData.dark=true;
const copperM=mat('#c9773d',{metalness:.65,roughness:.38}),patM=boxMap(mat('#2c6470',{metalness:.25,roughness:.5}),1/4,false,'rf'),woodM=grainMat(mat('#7a5433',{roughness:.8}),1/1.1,1/1.1),ironM=mat('#3a3d44',{metalness:.6,roughness:.45});

// v13 art pass: stone balustrades with pillars, gold lanterns and crown banners along the ground sections; crenellated parapets on raised parts
const aGoldM=mat('#d2a444',{metalness:.85,roughness:.28}),aBurgM=mat('#7d1730',{roughness:.75}),aNavyM=mat('#232b5e',{roughness:.7});
const bannerT=(bg,edge='#d9b25a')=>canvasTex(128,256,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(0,0,0,.28)');gr.addColorStop(.35,'rgba(255,255,255,.08)');gr.addColorStop(.7,'rgba(0,0,0,.12)');gr.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle=edge;g.lineWidth=7;g.strokeRect(7,7,w-14,h-14);g.fillStyle=edge;crownPath(g,w/2,h*.42,30)});
const banNavyT=bannerT('#232b5e'),banBurgT=bannerT('#7d1730');
const BOf=k=>WL[idw(k)]+.45,PWr=W+KB+.7,elvR=j=>ELV[idw(j)]&&!TUN[idw(j)],UBR=i=>i>=146&&i<=226; // UBR: the straight under the bell bridge
// where the edge wall stands at index i on side s: [offset of its centre line, extra height]
const edgeAt=(i,s)=>elvR(i)?[s*(PWr+.35),.25]:okR(i)?[s*(BOf(i)+.27),0]:null;
// ---------- v18 kit: shared castle parts for the nine reference places
// Shared parts for the reference places (stadium gate, workshop entrance, outer wall, bell arch): round towers with slate cones,
// wedge-stone arches, wall lanterns whose light shows on the stone, pennants, ivy and flowers. Static parts use the shared
// stone, roof and gold materials, so bakeStatic folds them into the existing draw calls; plants and light patches are collected
// per place (tag) and become one mesh each, pennants are one instanced mesh for the whole track.
const KIT={seed:9241,veg:{},lit:{},pens:[],bans:[]};
const kr=()=>(KIT.seed=(KIT.seed*16807)%2147483647)/2147483647;   // own random numbers: the shared rnd() stays untouched
const kitMerge=gs=>mergeGeometries(gs.map(q=>{const n=q.index?q.toNonIndexed():q;for(const k of Object.keys(n.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')n.deleteAttribute(k);
  if(!n.attributes.normal)n.computeVertexNormals();if(!n.attributes.uv)n.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n.attributes.position.count*2),2));n.clearGroups();return n}));
// second, warmer sandstone: every other wedge stone and corner block
const stoneW=boxMap(mat('#d6a878',{map:stoneT,roughness:.88,envMapIntensity:.3}),1/3.6,false,'w');KIT.jointM=mat('#4f4034',{roughness:.95});KIT.dwoodM=mat('#3d2a1c',{roughness:.85});KIT.brassM=mat('#d9a441',{metalness:.85,roughness:.3});KIT.clapM=mat('#23252b',{metalness:.5,roughness:.5});
// stone that glows warm by itself: walls whose road side the low sun cannot reach still stand in evening light
const sunStone=(c,k,tag)=>{const m=boxMap(mat(c,{map:stoneT,roughness:.88,envMapIntensity:.3}),1/4.2,true,tag),f=m.onBeforeCompile;m.onBeforeCompile=sh=>{f(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3('+k.join(',')+');')};return m};
KIT.sunM=sunStone('#fff6ea',[.34,.25,.17],'su');KIT.sunHiM=sunStone('#fff6ea',[.62,.47,.3],'sh');KIT.sunHi2M=sunStone('#f1d3ac',[.6,.45,.29],'sh');KIT.stoneLike=[KIT.sunM,KIT.sunHiM,KIT.sunHi2M];
KIT.clothM=mat('#8a1830',{roughness:.8,side:T.DoubleSide,emissive:'#5a0f1f',emissiveIntensity:.2});KIT.trimM=mat('#d2a444',{metalness:.85,roughness:.28,side:T.DoubleSide});
KIT.glassM=glow('#ffd9a0',2.6);KIT.vegM=selfLit(mat('#fff',{vertexColors:true,roughness:.85,side:T.DoubleSide,envMapIntensity:.25}),.16);
// lit arched window: stone frame, warm panes (cut out by alpha so it sits on any wall)
{const draw=em=>(g,w,h)=>{g.clearRect(0,0,w,h);const arch=(x0,y0,x1,y1)=>{const r=(x1-x0)/2;g.beginPath();g.moveTo(x0,y1);g.lineTo(x0,y0+r);g.arc(x0+r,y0+r,r,Math.PI,0);g.lineTo(x1,y1);g.closePath()};
   arch(2,2,w-2,h-2);g.fillStyle=em?'#000':'#b8a688';g.fill();arch(10,12,w-10,h-10);g.fillStyle=em?'#000':'#4a3524';g.fill();arch(15,18,w-15,h-14);
   const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#fff0b8');gr.addColorStop(.6,'#ffc45e');gr.addColorStop(1,'#e98a2e');g.fillStyle=gr;g.fill();
   g.fillStyle=em?'#000':'#4a3524';g.fillRect(w/2-2,14,4,h-26);g.fillRect(13,h*.52,w-26,4)};
 const a=canvasTex(64,128,draw(false)),e=canvasTex(64,128,draw(true));KIT.winM=mat('#fff',{map:a,alphaTest:.5,emissive:'#ffffff',emissiveMap:e,emissiveIntensity:1.5,roughness:.7});KIT.winG=new T.PlaneGeometry(1.25,2.5)}
// a stone with eight free corners (0..3 one face, 4..7 the opposite face, 4 lies behind 0 and so on); faces always point outwards
function kitHexa(p){const f=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],pos=[],c=v3(0,0,0),a=v3(),b=v3();for(const q of p)c.addScaledVector(q,1/8);
  for(const q of f)for(const t of[[0,1,2],[0,2,3]]){const A=p[q[t[0]]];let B=p[q[t[1]]],C=p[q[t[2]]];a.subVectors(B,A).cross(b.subVectors(C,A));if(a.dot(b.subVectors(A,c))<0){const x=B;B=C;C=x}pos.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
// a ring of wedge stones along a curve: c(u), u in 0..1, gives the point on the inner edge (p), the outward direction in the plane of
// the arch (n) and the direction out of the wall (w). Stones alternate between two materials. th = radial size, r0 = start of the
// stone relative to the curve, d0/d1 = how far it stands out of / reaches into the wall; key = other sizes for the middle stone
function kitRing(c,n,o={}){const {th=1.5,r0=0,d0=.35,d1=.9,gap=.03,mats=[stoneM,stoneW],key=null,sh=false}=o,G=[[],[]],mid=(n-1)/2;
  for(let k=0;k<n;k++){const K=key&&k===mid?key:null,A=c((k+gap)/n),B=c((k+1-gap)/n),t=K&&K.th||th,a=K&&K.d0||d0,b=K&&K.d1||d1,
     pt=(q,r,d)=>q.p.clone().addScaledVector(q.n,r).addScaledVector(q.w,d);
    G[K?0:k%2].push(kitHexa([pt(A,r0,a),pt(B,r0,a),pt(B,r0+t,a),pt(A,r0+t,a),pt(A,r0,-b),pt(B,r0,-b),pt(B,r0+t,-b),pt(A,r0+t,-b)]))}
  G.forEach((L,m)=>{if(L.length)add(kitMerge(L),mats[m],S,0,0,0,sh)})}
// an upright block (corner stones, pilasters, corbels): centre of its foot, size, yaw
function kitBlock(x,y,z,sx,sy,sz,yaw,m=stoneM,sh=false){const o=add(new T.BoxGeometry(sx,sy,sz),m,S,x,y+sy/2,z,sh);o.rotation.y=yaw;return o}
// light patch on a surface (wall behind a lantern, underside of an arch): additive, collected per place
function kitLit(tag,x,y,z,nx,ny,nz,size,c='#ffb866',a=.5){(KIT.lit[tag]||(KIT.lit[tag]=[])).push([x,y,z,nx,ny,nz,size,c,a])}
// wall lantern: iron bracket, gold cage with hood, glowing glass. (nx,nz) = direction away from the wall
KIT.cageG=kitMerge([new T.ConeGeometry(.31,.26,6).translate(0,.2,0),new T.CylinderGeometry(.05,.05,.14,5).translate(0,.4,0),new T.CylinderGeometry(.24,.2,.07,6).translate(0,-.36,0),
  ...[0,1,2,3,4,5].map(k=>new T.CylinderGeometry(.018,.018,.44,3,1,true).translate(Math.cos(k*1.047)*.225,-.12,Math.sin(k*1.047)*.225))]);
KIT.glassG=new T.CylinderGeometry(.2,.17,.4,6,1,true).translate(0,-.13,0);
function kitLamp(tag,x,y,z,nx,nz,o={}){const {s=1,pool=null,wall=3.4,reach=.85}=o,g=new T.Group();g.position.set(x,y,z);g.rotation.y=Math.atan2(nx,nz);g.scale.setScalar(s);S.add(g);
  add(new T.BoxGeometry(.09,.09,reach+.1).translate(0,.5,reach/2),ironM,g,0,0,0,false);add(new T.BoxGeometry(.07,.55,.07).translate(0,.24,.06),ironM,g,0,0,0,false);
  add(KIT.cageG,aGoldM,g,0,0,reach,false);add(KIT.glassG,KIT.glassM,g,0,0,reach,false);
  const lx=x+nx*reach*s,lz=z+nz*reach*s;GLOWP.push(lx,y-.1*s,lz);if(wall)kitLit(tag,x+nx*.07,y,z+nz*.07,nx,0,nz,wall*s,'#ffb866',.5);
  if(pool)lightPools.push([lx+nx*pool[1]*.25,pool[0],lz+nz*pool[1]*.25,pool[1],'#ffb45a'])}
// plants: solid, vertex-coloured shapes. kitLeaves scatters n leaves, f(k) gives [point, normal, size] of each
const KCOL=new T.Color(),KC2=new T.Color();
function kitTint(g,c,jit=.06,top=null,y0=0,y1=1){const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);if(!q.attributes.normal)q.computeVertexNormals();
  const n=q.attributes.position.count,ca=new Float32Array(n*3),j=1+(kr()-.5)*2*jit;KCOL.set(c);if(top)KC2.set(top);
  for(let i=0;i<n;i++){const u=top?Math.max(0,Math.min(1,(q.attributes.position.getY(i)-y0)/(y1-y0||1))):0;ca[i*3]=(KCOL.r+(top?(KC2.r-KCOL.r)*u:0))*j;ca[i*3+1]=(KCOL.g+(top?(KC2.g-KCOL.g)*u:0))*j;ca[i*3+2]=(KCOL.b+(top?(KC2.b-KCOL.b)*u:0))*j}
  q.setAttribute('color',new T.BufferAttribute(ca,3));return q}
function kitVeg(tag,g){(KIT.veg[tag]||(KIT.veg[tag]=[])).push(g)}
const LEAFC=['#2f6a2a','#3b7d2e','#24541f','#4b8f33','#2a6030','#5c9a3a'];
function kitLeaves(tag,n,f,cols=LEAFC){const pos=[],nor=[],colr=[],t=v3(),b=v3(),up=v3(0,1,0),q=v3();
  for(let k=0;k<n;k++){const [p,nm,s]=f(k);nm.x+=(kr()-.5)*.7;nm.y+=(kr()-.5)*.7;nm.z+=(kr()-.5)*.7;nm.normalize();t.crossVectors(up,nm);if(t.lengthSq()<1e-4)t.set(1,0,0);t.normalize();b.crossVectors(nm,t);
    const an=kr()*6.283,c=Math.cos(an),sn=Math.sin(an),ax=t.clone().multiplyScalar(c).addScaledVector(b,sn),ay=t.clone().multiplyScalar(-sn).addScaledVector(b,c);KCOL.set(cols[(kr()*cols.length)|0]);const j=.85+kr()*.3;
    // a leaf: stalk end, two sides, tip (two triangles, slightly folded along the middle)
    const P4=[[0,-.5,0],[.42,0,.1],[0,.6,0],[-.42,0,.1]].map(([x,y,z])=>q.clone().copy(p).addScaledVector(ax,x*s).addScaledVector(ay,y*s).addScaledVector(nm,z*s));
    for(const i of[0,1,2,0,2,3]){pos.push(P4[i].x,P4[i].y,P4[i].z);nor.push(nm.x,nm.y+.35,nm.z);const l=(i===2?1.25:i===0?.8:1)*j;colr.push(KCOL.r*l,KCOL.g*l,KCOL.b*l)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(colr,3));kitVeg(tag,g)}
// a small bed or box of flowers: a green mound with blossoms on it
const BLOOM=['#f6c531','#8f1c3a','#f6c531','#b3244a','#ffe08a','#e8508f'];
function kitFlowers(tag,x,y,z,r,n,cols=BLOOM,h=.55){kitVeg(tag,kitTint(new T.SphereGeometry(r,7,4,0,6.283,0,1.6).scale(1,h/r,1).translate(x,y,z),'#2f6e2c',.08,'#4f9636',y,y+h));
  for(let k=0;k<n;k++){const a=kr()*6.283,d=Math.sqrt(kr())*r*.9,u=1-(d/r)**2,s=.1+kr()*.08;kitVeg(tag,kitTint(new T.OctahedronGeometry(s,0).scale(1,.8,1).translate(x+Math.cos(a)*d,y+h*(.55+.45*u)+.03,z+Math.sin(a)*d),cols[(kr()*cols.length)|0],.1))}}
// ivy climbing a round tower between two angles, densest at the foot
function kitIvyTower(tag,cx,cz,r,a0,a1,y0,h,n){kitLeaves(tag,n,()=>{const v=kr()**1.7,a=a0+(a1-a0)*(.5+(kr()-.5)*(1-.55*v)),y=y0+v*h,rr=r+.06+kr()*.16;return [v3(cx+Math.sin(a)*rr,y,cz+Math.cos(a)*rr),v3(Math.sin(a),.2,Math.cos(a)),.34+kr()*.3]})}
// ivy on a flat wall: around the foot point (x,z), w wide and h high, the wall faces (nx,nz)
function kitIvyWall(tag,x,z,nx,nz,y0,w,h,n){kitLeaves(tag,n,()=>{const v=kr()**1.6,u=(kr()-.5)*w*(1-.6*v),d=.05+kr()*.15;return [v3(x-nz*u+nx*d,y0+v*h,z+nx*u+nz*d),v3(nx,.2,nz),.34+kr()*.3]})}
// round tower: sandstone shaft on a plinth, a band, a corbelled ring with merlons, slate cone, gold tip with a pennant.
// win = angles (radians, 0 = +z) of lit windows; y0 = ground, h = height of the shaft
function kitTower(cx,cz,y0,o={}){const {r=4.4,h=19,roof=8.6,win=[],winY=[.42,.74],merl=11,pen=true,sh=true,seg=22}=o,g=new T.Group();g.position.set(cx,y0,cz);S.add(g);
  add(new T.CylinderGeometry(r,r*1.05,h,seg,1,true).translate(0,h/2,0),stoneM,g,0,0,0,sh);
  add(new T.CylinderGeometry(r*1.09,r*1.16,1.5,seg).translate(0,.75,0),stoneD,g,0,0,0,false);
  add(new T.CylinderGeometry(r*1.045,r*1.045,.42,seg,1,true).translate(0,h*.58,0),stoneW,g,0,0,0,false);
  const R=r*1.2,y1=h+1.25,y2=y1+1.3;
  add(new T.CylinderGeometry(R,r,1.25,seg,1,true).translate(0,h+.62,0),stoneD,g,0,0,0,false);
  add(kitMerge([new T.CylinderGeometry(R,R,1.3,seg,1,true).translate(0,y1+.65,0),new T.RingGeometry(r*.8,R,seg).rotateX(-Math.PI/2).translate(0,y2,0),
    ...Array.from({length:merl},(_,k)=>new T.BoxGeometry(R*6.283/merl*.56,.95,.62).translate(0,y2+.47,R-.31).rotateY(k/merl*6.283))]),stoneM,g,0,0,0,sh);
  add(new T.CylinderGeometry(r*.86,r*.86,1.9,seg,1,true).translate(0,y2+.9,0),stoneD,g,0,0,0,false);
  add(new T.ConeGeometry(R*1.04,roof,seg,1).translate(0,y2+1.7+roof/2,0),patM,g,0,0,0,sh);
  const yt=y2+1.7+roof;add(kitMerge([new T.SphereGeometry(.42,10,7).translate(0,yt+.1,0),new T.ConeGeometry(.2,1.5,6).translate(0,yt+1.1,0),new T.CylinderGeometry(.045,.045,2.6,5).translate(0,yt+2.4,0),new T.SphereGeometry(.13,6,4).translate(0,yt+3.75,0)]),aGoldM,g,0,0,0,false);
  if(pen)KIT.pens.push([cx,y0+yt+3.1,cz,1]);
  for(const a of win)for(const v of winY){const w=add(KIT.winG,KIT.winM,g,Math.sin(a)*(r+.07),h*v,Math.cos(a)*(r+.07),false);w.rotation.y=a}
  return {r,h,top:y0+yt}}
// a gear wheel (rim, hub, spokes, teeth) as one mesh in a group; it lies in the group's xy plane and turns around z
function kitGear(r,teeth,m){const gs=[new T.TorusGeometry(r,r*.12,8,30),new T.CylinderGeometry(r*.2,r*.2,.5,12).rotateX(Math.PI/2)];for(let k=0;k<3;k++)gs.push(new T.BoxGeometry(r*1.9,r*.12,.16).rotateZ(k/3*Math.PI));
  for(let k=0;k<teeth;k++){const an=k/teeth*6.283;gs.push(new T.BoxGeometry(r*.24,r*.22,.3).translate(r*1.13,0,0).rotateZ(an))}const g=new T.Group();add(kitMerge(gs),m,g,0,0,0,false);return g}
// an iron chain between two points: links alternately turned by a quarter, one mesh
function kitChain(a,b,L=.3){const d=b.clone().sub(a),n=Math.max(1,Math.round(d.length()/L)),gs=[],q=new T.Quaternion().setFromUnitVectors(UP,d.clone().normalize()),m4=new T.Matrix4();
  for(let k=0;k<n;k++){const g=new T.BoxGeometry(k%2?.07:.2,L*1.12,k%2?.2:.07);m4.compose(a.clone().addScaledVector(d,(k+.5)/n),q,v3(1,1,1));g.applyMatrix4(m4);gs.push(g)}return add(kitMerge(gs),ironM,S,0,0,0,false)}
// everything collected so far becomes meshes (called once, after the last place has been built)
function kitFlush(){for(const tag in KIT.veg){const m=new T.Mesh(mergeGeometries(KIT.veg[tag]),KIT.vegM);m.castShadow=false;m.receiveShadow=true;m.userData.keep=true;S.add(m)}KIT.veg={};
  const lm=new T.MeshBasicMaterial({map:softT,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide}),t=v3(),b=v3(),n=v3(),up=v3(0,1,0);
  for(const tag in KIT.lit){const pos=[],uv=[],colr=[],ix=[];KIT.lit[tag].forEach(([x,y,z,nx,ny,nz,s,c,a],k)=>{n.set(nx,ny,nz).normalize();t.crossVectors(up,n);if(t.lengthSq()<1e-4)t.set(1,0,0);t.normalize();b.crossVectors(n,t);KCOL.set(c);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([u,v])=>{pos.push(x+(t.x*u+b.x*v)*s/2,y+(t.y*u+b.y*v)*s/2,z+(t.z*u+b.z*v)*s/2);uv.push((u+1)/2,(v+1)/2);colr.push(KCOL.r*a,KCOL.g*a,KCOL.b*a)});ix.push(k*4,k*4+1,k*4+2,k*4+2,k*4+1,k*4+3)});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colr,3));g.setIndex(ix);
    const m=new T.Mesh(g,lm);m.renderOrder=3;m.userData.keep=true;S.add(m)}KIT.lit={};
  if(KIT.pens.length){const pg=new T.PlaneGeometry(2.6,1.05,10,1).translate(1.3,0,0),pa=pg.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,pa.getY(i)*(1-pa.getX(i)/2.6*.9));
    const pm=mat('#8a1830',{side:T.DoubleSide,roughness:.8,emissive:'#5a0f1f',emissiveIntensity:.3});pm.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.21;transformed.z+=sin(uT*4.2+ph-position.x*2.4)*.22*uv.x;transformed.y+=sin(uT*3.1+ph-position.x*1.7)*.07*uv.x;')};pm.customProgramCacheKey=()=>'pen18';
    const im=new T.InstancedMesh(pg,pm,KIT.pens.length);KIT.pens.forEach(([x,y,z,s],k)=>{dm.position.set(x,y,z);dm.rotation.set(0,-.55+((k*7)%5-2)*.06,0);dm.scale.setScalar(s);dm.updateMatrix();im.setMatrixAt(k,dm.matrix)});dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
    im.castShadow=false;im.frustumCulled=false;S.add(im);KIT.pens=[]}
  // hanging crown banners (burgundy, gold bar on top): one instanced mesh, they sway like the other flags
  if(KIT.bans.length){const bm=wavy(mat('#fff',{map:banBurgT,side:T.DoubleSide,roughness:.8,emissive:'#ffffff',emissiveMap:banBurgT,emissiveIntensity:.16}),.12),im=new T.InstancedMesh(new T.PlaneGeometry(1.9,3.9,1,6),bm,KIT.bans.length),
     rod=new T.InstancedMesh(new T.CylinderGeometry(.07,.07,2.3,6).rotateZ(Math.PI/2).translate(0,2,0),aGoldM,KIT.bans.length);
    KIT.bans.forEach(([x,y,z,yaw,s],k)=>{dm.position.set(x,y,z);dm.rotation.set(0,yaw,0);dm.scale.setScalar(s);dm.updateMatrix();im.setMatrixAt(k,dm.matrix);rod.setMatrixAt(k,dm.matrix)});dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
    im.castShadow=rod.castShadow=false;im.frustumCulled=rod.frustumCulled=false;S.add(im,rod);KIT.bans=[]}}
// ---------- end v18 kit
{for(const s of[1,-1]){const A=k=>s*BOf(k),B=k=>s*(BOf(k)+.55),sh=(f,d)=>k=>f(k)+s*d;
  const pr=[[A,0],[A,.72],[sh(A,-.06),.8],[sh(A,-.06),.98],[sh(B,.06),.98],[sh(B,.06),.8],[B,.72],[B,0]];
  ribbon(s>0?pr:pr.slice().reverse(),5,stoneM.clone(),2,0,N,okR,true)}
 const nP=Math.ceil(N/12)*2,pil=new T.InstancedMesh(new T.BoxGeometry(.82,1.42,.82),stoneM,nP),cap=new T.InstancedMesh(new T.CylinderGeometry(.2,.52,.3,4),stoneD,nP);
 // lantern: a gold post with foot, cage and hood (one mesh); the glass glows
 const lanG=(()=>{const gs=[new T.CylinderGeometry(.07,.1,1.3,6,1,true).translate(0,.65,0),new T.CylinderGeometry(.2,.27,.16,6).translate(0,.08,0),new T.CylinderGeometry(.34,.12,.2,6,1,true).translate(0,1.36,0),new T.ConeGeometry(.56,.46,8).translate(0,2.47,0),new T.OctahedronGeometry(.11).translate(0,2.76,0)];
   for(let k=0;k<4;k++){const an=k/4*6.283+.785;gs.push(new T.CylinderGeometry(.03,.03,.82,3,1,true).translate(Math.cos(an)*.33,1.85,Math.sin(an)*.33))}return mergeGeometries(gs.map(q=>{const n=q.index?q.toNonIndexed():q;n.computeVertexNormals();return n}))})();
 const lan=new T.InstancedMesh(lanG,aGoldM,nP),glass=new T.InstancedMesh(new T.CylinderGeometry(.33,.26,.78,6,1,true).translate(0,1.85,0),glow('#ffd9a0',2.6),nP);
 const nB=Math.ceil(N/36)*2,bp=new T.InstancedMesh(new T.CylinderGeometry(.09,.11,7.4,8),aGoldM,nB),arm=new T.InstancedMesh(new T.CylinderGeometry(.05,.05,1.9,6),aGoldM,nB);
 const banM=t=>wavy(mat('#fff',{map:t,side:T.DoubleSide,roughness:.8,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.14})),banG=new T.PlaneGeometry(1.9,4.1,1,6),ban=[new T.InstancedMesh(banG,banM(banNavyT),nB),new T.InstancedMesh(banG,banM(banBurgT),nB)],bq=[0,0];
 pil.castShadow=lan.castShadow=bp.castShadow=true;let k=0,l=0,q=0;
 for(const s of[1,-1])for(let i=0;i<N;i+=12){const e=edgeAt(i,s);if(!e)continue;const [o,dy]=e,yw=yawAt(i),p=at(i,o,.7+dy),j=i/12|0,E=dy>0;
   dm.position.copy(p);dm.rotation.set(0,yw,0);dm.updateMatrix();pil.setMatrixAt(k,dm.matrix);
   dm.position.y=p.y+.86;dm.rotation.set(0,yw+Math.PI/4,0);dm.updateMatrix();cap.setMatrixAt(k++,dm.matrix);
   if(j%2===0){dm.rotation.set(0,yw,0);dm.position.y=p.y+1;dm.updateMatrix();lan.setMatrixAt(l,dm.matrix);glass.setMatrixAt(l++,dm.matrix);GLOWP.push(p.x,p.y+2.85,p.z);
     if(j%4===0){const lp=at(i,s*(W+KB+(E?-.8:1.5)));lightPools.push([lp.x,EL[idw(i)]+.06,lp.z,9,'#ffb45a'])}}
   else if(j%6===(E?3:1)&&q<nB&&!(UBR(i)&&!E)){const yb=E?1.6:0,po=E?o:o+s*1.93,c=(j/6|0)%2;
     dm.position.copy(at(i,po,3.7+yb));dm.rotation.set(0,yw,0);dm.updateMatrix();bp.setMatrixAt(q,dm.matrix);
     dm.position.copy(at(i,po+(E?s:-s)*.85,7.05+yb));dm.rotation.set(0,yw,Math.PI/2);dm.updateMatrix();arm.setMatrixAt(q++,dm.matrix);
     dm.position.copy(at(i,po+(E?s:-s)*.95,4.95+yb));dm.rotation.set(0,yw,0);dm.updateMatrix();ban[c].setMatrixAt(bq[c]++,dm.matrix)}}
 pil.count=cap.count=k;lan.count=glass.count=l;bp.count=arm.count=q;ban[0].count=bq[0];ban[1].count=bq[1];S.add(pil,cap,lan,glass,bp,arm,ban[0],ban[1]);
 // flower boxes between the pillars: stone troughs with pink and white blossoms (v24.9: none floating over the open edge of the bell bridge)
 const PLANT=[[],[],[],[],[],[]],nF=Math.ceil(N/24)*2,fbox=new T.InstancedMesh(new T.BoxGeometry(2.1,.36,.62),stoneD,nF),flo=new T.InstancedMesh(new T.SphereGeometry(.26,5,2),selfLit(mat('#fff',{roughness:.8}),.22),nF*7),FC=['#e8508f','#f48ab4','#fff0e4','#d63a78','#ff9ec4','#f6c85a'];let f=0,g=0;
 for(const s of[1,-1])for(let i=6;i<N;i+=24){const e=edgeAt(i,s);if(!e||!edgeAt(i-6,s)||!edgeAt(i+6,s)||openEdge(i-6)||openEdge(i+6))continue;const yw=yawAt(i),t=TG[idw(i)],p=at(i,e[0],(e[1]>0?1.05:.98)+.17);
   dm.position.copy(p);dm.rotation.set(0,yw+Math.PI/2,0);dm.scale.set(1,1,1);dm.updateMatrix();fbox.setMatrixAt(f++,dm.matrix);PLANT[i/N*6|0].push([p.x,p.y-.2,p.z,yw+Math.PI/2+(f%2?Math.PI:0),4.5,2.7,3.6]);
   for(let b=0;b<7;b++){const u=(b-3)*.29,gr=b%2===1,sc=gr?1:.85+rnd()*.5;dm.position.set(p.x+t.x*u,p.y+(gr?.2:.3+rnd()*.08),p.z+t.z*u);dm.rotation.set(rnd()*3,rnd()*3,0);dm.scale.set(gr?1.5*sc:sc,gr?.8:sc,gr?1.3:sc);dm.updateMatrix();flo.setMatrixAt(g,dm.matrix);flo.setColorAt(g++,col.set(gr?'#3f8f30':FC[(g*5+f)%6]))}}
 fbox.count=f;flo.count=g;fbox.castShadow=true;S.add(fbox,flo);dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
 // v17: Meshy planter (320 triangles) takes their place when it has streamed in
 mapAdd('flower_planter_f',PLANT,()=>{fbox.visible=flo.visible=false},.2)
 // v17: tall stone-footed lanterns (Meshy, 600 triangles) at the special places: start line, castle gate, final ramp
 {const gl=[];for(const i of[SEC.gate-18,SEC.gate-46,2096,2164,N-34,N-150,34,118])for(const s of[1,-1]){if(ELV[idw(i)]||TUN[idw(i)])continue;const p=at(i,s*(WALL+1.5));gl.push([p.x,-.05,p.z,yawAt(i)+(s>0?Math.PI:0),2.7]);GLOWP.push(p.x,3.72,p.z);lightPools.push([p.x,.07,p.z,10,'#ffb45a']);(MAPM.free||(MAPM.free=[])).push([p.x,p.z,2.5])}
  mapAdd('grand_lantern_m',gl,null,.5)}}
{const PW=W+KB+.7,el=k=>ELV[k]&&!TUN[k]&&!openEdge(k),oe=k=>openEdge(k)||openEdge(k+1);
 ribbon([[PW,0],[PW,1.05],[PW+.7,1.05],[PW+.7,0]],6,stoneM,1,0,N,el,true);ribbon([[-PW-.7,0],[-PW-.7,1.05],[-PW,1.05],[-PW,0]],6,stoneM.clone(),1,0,N,el,true);
 // Phase 0: open edge in the middle of the bell bridge: only a low kerb with gold-capped posts, so a fall is possible (and visible)
 ribbon([[PW-.2,0],[PW-.2,.28],[PW+.6,.28],[PW+.6,-.6]],6,stoneD,1,0,N,oe,true);ribbon([[-PW-.6,-.6],[-PW-.6,.28],[-PW+.2,.28],[-PW+.2,0]],6,stoneD,1,0,N,oe,true);
 {const pg=mergeGeometries([new T.BoxGeometry(.55,1.3,.55).translate(0,.65,0),new T.SphereGeometry(.34,10,6).translate(0,1.45,0)]),pm=new T.InstancedMesh(pg,mat('#d9b25a',{roughness:.35,metalness:.6}),80),dq=new T.Object3D();let c=0;
  for(const q of EDGE.obs){if(!q.post||c>=78)continue;const i=q.i;dq.position.copy(at(i,q.o));dq.rotation.set(0,yawAt(i),0);dq.updateMatrix();pm.setMatrixAt(c++,dq.matrix)}pm.count=c;pm.castShadow=true;S.add(pm)}
 // retaining walls down to the courtyard; the girder over the straight stays open
 const wallOk=k=>ELV[k]&&!TUN[k]&&!overStraight(k),dn=-.3;
 ribbon([[PW+.7,0],[PW+.7,dn,1]],6,stoneD,1,0,N,wallOk);ribbon([[-PW-.7,dn,1],[-PW-.7,0]],6,stoneD.clone(),1,0,N,wallOk);
 // the viaduct over the start straight: two stone faces with one wide round arch and the vault between them (the gate in the view axis of the start)
 {const A=22,hS=6,hT=12.1,aY=x=>Math.abs(x)<A?hS+(hT-hS)*Math.sqrt(1-(x/A)**2):-.3,o=PW+.7;
  const strip=(f,m,sh)=>{const pos=[],uv=[],ix=[];let n=0;for(let i=SEC.bridge0;i<=SEC.bridge1;i++){if(!overStraight(i)&&!overStraight(i-1)&&!overStraight(i+1))continue;const v=f(idw(i));pos.push(...v[0],...v[1]);uv.push(v[2],v[3],v[2],v[4]);if(n){const a=n*2-2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}n++}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const me=new T.Mesh(g,m);me.castShadow=sh;me.receiveShadow=true;S.add(me)};
  for(const s of[1,-1])strip(k=>{const x=P[k].x+NL[k].x*s*o,z=P[k].z+NL[k].z*s*o,y=aY(x);return [[x,EL[k],z],[x,y,z],L[k]/6,EL[k]/6,y/6]},stoneM,true);
  strip(k=>{const x1=P[k].x+NL[k].x*o,x2=P[k].x-NL[k].x*o;return [[x1,aY(x1),P[k].z+NL[k].z*o],[x2,aY(x2),P[k].z-NL[k].z*o],L[k]/6,0,5.2]},stoneD,false);
  // ---------- v18 gate: stadium gate (reference 01 and 09)
  // The viaduct becomes a castle gate between the stands: a ring of wedge stones around the arch on both faces, a keystone with the
  // crown crest, ribs that carry the stone courses through the vault, a round tower on each side (outside the parapet, the deck
  // stays as wide as it was), lanterns that light piers and vault, garlands, flower boxes and ivy where tower, wall and stand meet.
  {const TAG='gate',b=hT-hS,face=oo=>{const pts=[];for(let i=SEC.bridge0-10;i<=SEC.bridge1+10;i++){const k=idw(i);pts.push([P[k].x+NL[k].x*oo,P[k].z+NL[k].z*oo,NL[k].x,NL[k].z])}pts.sort((p,q)=>p[0]-q[0]);
     return x=>{let j=1;while(j<pts.length-1&&pts[j][0]<x)j++;const p=pts[j-1],q=pts[j],u=Math.max(0,Math.min(1,(x-p[0])/(q[0]-p[0]||1)));return {z:p[1]+(q[1]-p[1])*u,nx:p[2]+(q[2]-p[2])*u,nz:p[3]+(q[3]-p[3])*u}}},
    fS=face(o),fN=face(-o),arc=(f,sg)=>u=>{const th=Math.PI*u,x=-A*Math.cos(th),q=f(x),l=Math.hypot(b*Math.cos(th),A*Math.sin(th))||1;return {p:v3(x,hS+b*Math.sin(th),q.z),n:v3(-b*Math.cos(th)/l,A*Math.sin(th)/l,0),w:v3(q.nx*sg,0,q.nz*sg)}};
   // wedge stones on both faces; the keystone of the south face is bigger and carries the crest
   kitRing(arc(fS,1),27,{th:1.6,gap:.05,key:{th:2.6,d0:.8},sh:true});kitRing(arc(fN,-1),27,{th:1.6,gap:.05});
   for(const [f,sg] of[[fS,1],[fN,-1]])kitRing(arc(f,sg),27,{th:1.56,r0:.02,d0:.2,d1:.3,gap:0,mats:[KIT.jointM,KIT.jointM]});   // dark joints between the stones
   // corner blocks down the legs of the arch, alternately long and short
   for(const [f,sg] of[[fS,1],[fN,-1]])for(const sx of[-1,1])for(let q=0;q<5;q++){const wd=q%2?1.25:1.9,x=sx*(A+wd/2-.04),p=f(x);kitBlock(x+p.nx*sg*.02,-.3+q*1.26,p.z+p.nz*sg*.02,wd,1.2,.74,Math.atan2(p.nx,p.nz),q%2?stoneM:stoneW)}
   // ribs through the vault, each on two flat pilasters: the stone courses and the depth of the gate stay readable while driving through
   for(const oo of[10.4,5.2,0,-5.2,-10.4]){const f=face(oo);kitRing(arc(f,1),17,{r0:-.52,th:.62,d0:.42,d1:.42,gap:.02});
    for(const sx of[-1,1]){const p=f(sx*(A-.26));kitBlock(sx*(A-.26),-.3,p.z,.52,hS+.34,.84,Math.atan2(p.nx,p.nz),stoneM);kitBlock(sx*(A-.3),-.3,p.z,.62,.7,1.0,Math.atan2(p.nx,p.nz),stoneD)}}
   // the crest on the keystone: burgundy shield with a gold rim and the crown as a solid
   {const q=fS(0),sh=new T.Shape();sh.moveTo(-1.15,1.2);sh.lineTo(1.15,1.2);sh.lineTo(1.15,-.1);sh.quadraticCurveTo(1.1,-.95,0,-1.45);sh.quadraticCurveTo(-1.1,-.95,-1.15,-.1);sh.closePath();
    const g=new T.Group();g.position.set(q.nx*.9,hT+2.0,q.z+q.nz*.9);g.rotation.y=Math.atan2(q.nx,q.nz);g.scale.setScalar(1.6);S.add(g);
    add(new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false}).scale(1.16,1.14,1),aGoldM,g,0,0,0,false);add(new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false}),KIT.clothM,g,0,0,.06,false);
    add(crownGeo().scale(1.75,1.75,1.4),aGoldM,g,0,.05,.42,false);kitLit(TAG,q.nx*1.5,hT+2.0,q.z+q.nz*1.5,q.nx,0,q.nz,9,'#ffcf8a',.3)}
   // towers; the two facing the start grid carry lit windows, lanterns and ivy
   for(const [f,sg] of[[fS,1],[fN,-1]])for(const sx of[-1,1]){const r=4.4,xf=sx*28.7,q=f(xf),nx=q.nx*sg,nz=q.nz*sg,cx=xf+nx*(r-.25),cz=q.z+nz*(r-.25),ya=Math.atan2(nx,nz);
     kitTower(cx,cz,-.3,{r,h:18.9,win:sg>0?[ya-sx*.5,ya+sx*.75]:[ya]});(MAPM.free||(MAPM.free=[])).push([cx,cz,r+1]);
     if(sg>0){const la=ya-sx*.95,lx=Math.sin(la),lz=Math.cos(la);kitLamp(TAG,cx+lx*r,5.6,cz+lz*r,lx,lz,{s:1.5,pool:[.07,9],wall:5});
       kitIvyTower(TAG,cx,cz,r*1.02,ya+sx*.5,ya+sx*2.1,-.2,11,230);kitIvyWall(TAG,xf+sx*5.4+nx*.1,q.z+nz*.1,nx,nz,-.2,6.5,7.5,150);
       for(const [dx,dz,rr,n] of[[sx*5.6,-1.2,1.5,16],[sx*7.6,-2.6,1.1,10],[sx*2.2,-5.6,1.2,12],[-sx*2.6,-4.6,.95,9]])kitFlowers(TAG,cx+dx,-.1,cz+dz*sg,rr,n)}}
   // lanterns: beside the arch on both faces and in pairs along the vault (their light lies on the legs and on the underside of the arch)
   for(const [f,sg] of[[fS,1],[fN,-1]])for(const sx of[-1,1]){const p=f(sx*(A+3.2));kitLamp(TAG,sx*(A+3.2)+p.nx*sg*.4,5.4,p.z+p.nz*sg*.4,p.nx*sg,p.nz*sg,{s:1.4,pool:[.07,8],wall:4.6})}
   for(const oo of[7.8,2.6,-2.6,-7.8])for(const sx of[-1,1]){const p=face(oo)(sx*A);kitLamp(TAG,sx*(A-.02),4.7,p.z,-sx,0,{s:1.35,pool:[.07,10],wall:5.2});
     kitLit(TAG,sx*(A-3.4),aY(sx*(A-3.4))-.56,p.z,sx*.75,-1,0,9.5,'#ffb866',.5)}
   // garlands under the parapet (v24.9: hung from under the deck edge, so a fall over the open edge does not pass through them), flower boxes on corbels
   {const drape=(x0,x1,sag)=>{const pos=[],pg=[],ix=[],n=14;for(let k=0;k<=n;k++){const u=k/n,x=x0+(x1-x0)*u,q=fS(x),y=EL[SEC.bellI]-.12-sag*4*u*(1-u),h=.5+.5*Math.sin(Math.PI*u),X=x+q.nx*.3,Z=q.z+q.nz*.3;
        pos.push(X,y,Z,X,y-h,Z);pg.push(X+q.nx*.02,y-h+.1,Z+q.nz*.02,X+q.nx*.02,y-h-.07,Z+q.nz*.02);if(k<n){const a=k*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}}
      for(const [pp,m] of[[pos,KIT.clothM],[pg,KIT.trimM]]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setIndex(ix);g.computeVertexNormals();add(g,m,S,0,0,0,false)}
      for(const x of[x0,x1]){const q=fS(x);add(new T.SphereGeometry(.3,8,6),aGoldM,S,x+q.nx*.34,EL[SEC.bellI]-.12,q.z+q.nz*.34,false)}};
    for(const sx of[-1,1]){drape(sx*2.3,sx*12.6,1.5);drape(sx*12.6,sx*23.4,1.5)}
    for(const x of[-17.6,-7.4,7.4,17.6]){const q=fS(x),X=x+q.nx*.55,Z=q.z+q.nz*.55,yb=EL[SEC.bellI]-1.55;kitBlock(X,yb,Z,2.7,.5,.9,Math.atan2(q.nx,q.nz),stoneD);kitBlock(x+q.nx*.3,yb-.5,q.z+q.nz*.3,.5,.5,.6,Math.atan2(q.nx,q.nz),stoneW);
      for(const d of[-.8,0,.8])kitFlowers(TAG,X-q.nz*d,yb+.42,Z+q.nx*d,.5,6,['#e8508f','#f48ab4','#fff0e4','#f6c531'],.42)}}}
  // ---------- end v18 gate
 }
 const mer=new T.InstancedMesh(new T.BoxGeometry(.8,.75,1.3),stoneM,1400);mer.castShadow=true;let k=0;
 for(let i=0;i<N&&k<1398;i+=4)if(el(i)&&i%24>=16)for(const s of[1,-1]){const p=at(i,s*(PW+.35),1.42);dm.position.copy(p);dm.rotation.set(0,yawAt(i),0);dm.updateMatrix();mer.setMatrixAt(k++,dm.matrix)}
 mer.count=k;S.add(mer);
 // bridge piers beside the straight
 for(const i of[SEC.bridge0-2,SEC.bridge1+2])for(const s of[1,-1]){const p=at(i,s*(PW-2));const pr=add(RB(5,EL[idw(i)]+.4,5,.4,2),stoneD,S,p.x,(EL[idw(i)]-.2)/2,p.z);pr.rotation.y=yawAt(i);
  // v16 bridge bearings: an iron cap wider than the pier with two brass rollers under the deck
  const bg=new T.Group();bg.position.set(p.x,EL[idw(i)]-.55,p.z);bg.rotation.y=yawAt(i);S.add(bg);add(new T.BoxGeometry(5.8,.36,5.8),ironM,bg,0,0,0);for(const x of[-1.4,1.4])add(new T.CylinderGeometry(.32,.32,5.4,12),mat('#d9a441',{metalness:.85,roughness:.3}),bg,x,.36,0).rotation.x=Math.PI/2}}

// the raised second line on the rampart: deck, side face, kicker with chevrons, moat in the gap
{const segs=[[0,DK.c],[DK.d,DK.tot]],top=[],side=[],suv=[],ix=[],ixs=[];
 for(const [d0,d1] of segs){const b=top.length/3,bs=side.length/3;let rows=0;
  for(let d=d0;d<=d1;d++){const i=idw(DK.i0+d),h=deckH(i,(DK.o0+DK.o1)/2);for(const o of[DK.o0,DK.o1]){const p=at(i,o,h+.05);top.push(p.x,p.y,p.z)}const a=at(i,DK.o0,0),c=at(i,DK.o0,h+.05);side.push(a.x,a.y,a.z,c.x,c.y,c.z);suv.push(d*.1,0,d*.1,(h+.05)/6);rows++}
  for(let q=0;q<rows-1;q++){const a=b+q*2;ix.push(a,a+2,a+1,a+1,a+2,a+3);const s2=bs+q*2;ixs.push(s2,s2+2,s2+1,s2+1,s2+2,s2+3)}}
 const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(top,3));tg.setIndex(ix);tg.computeVertexNormals();
 const dm2=mat('#5e5a56',{roughness:.85});const tm=new T.Mesh(tg,dm2);tm.material.side=T.DoubleSide;tm.receiveShadow=true;tm.castShadow=true;S.add(tm);
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(side,3));sg.setAttribute('uv',new T.Float32BufferAttribute(suv,2));sg.setIndex(ixs);sg.computeVertexNormals();const smh=new T.Mesh(sg,stoneD.clone());smh.material.side=T.DoubleSide;smh.castShadow=true;smh.receiveShadow=true;S.add(smh);
 // gap faces + lit edges + moat
 for(const d of[DK.c,DK.d]){const i=idw(DK.i0+d),h=d===DK.c?DK.h+DK.kh:DK.h,a=at(i,DK.o0,-DK.pit),b2=at(i,DK.o1,-DK.pit),c=at(i,DK.o0,h),e=at(i,DK.o1,h);
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([a.x,a.y,a.z,b2.x,b2.y,b2.z,c.x,c.y,c.z,e.x,e.y,e.z],3));fg.setIndex([0,1,2,2,1,3]);fg.computeVertexNormals();const fm=new T.Mesh(fg,stoneD);fm.material.side=T.DoubleSide;S.add(fm);
  const lip=add(new T.BoxGeometry(DK.o1-DK.o0,.14,.3),glow('#ffe7a0',1.5),S,0,0,0,false);lip.position.copy(at(i,(DK.o0+DK.o1)/2,h+.08));lip.rotation.y=yawAt(i)}
 {const w0=at(DK.i0+DK.c,0),w1=at(DK.i0+DK.d,0),mid=at(DK.i0+(DK.c+DK.d)/2,(DK.o0+DK.o1)/2,-DK.pit+.6),len=w0.distanceTo(w1);const wm=add(new T.PlaneGeometry(DK.o1-DK.o0,len+.4),null,S,mid.x,mid.y,mid.z,false);wm.rotation.set(-Math.PI/2,yawAt(DK.i0+(DK.c+DK.d)/2),0,'YXZ');wm.userData.water=true;SEC.moat=wm}
 // kicker chevrons
 const kT=canvasTex(128,128,g=>{g.fillStyle='#8e1f36';g.fillRect(0,0,128,128);g.fillStyle='#f6ecd6';for(let y=-40;y<170;y+=46){g.beginPath();g.moveTo(0,y);g.lineTo(64,y-30);g.lineTo(128,y);g.lineTo(128,y+16);g.lineTo(64,y-14);g.lineTo(0,y+16);g.fill()}});
 const kp=[],ki=[];for(let d=DK.b;d<=DK.c;d++){const i=idw(DK.i0+d),h=deckH(i,(DK.o0+DK.o1)/2)+.07;for(const o of[DK.o0+.2,DK.o1-.2]){const p=at(i,o,h);kp.push(p.x,p.y,p.z)}}
 const kuv=[];for(let q=0;q<=DK.c-DK.b;q++)kuv.push(0,q/(DK.c-DK.b),3,q/(DK.c-DK.b));for(let q=0;q<DK.c-DK.b;q++){const a=q*2;ki.push(a,a+2,a+1,a+1,a+2,a+3)}
 const kg=new T.BufferGeometry();kg.setAttribute('position',new T.Float32BufferAttribute(kp,3));kg.setAttribute('uv',new T.Float32BufferAttribute(kuv,2));kg.setIndex(ki);kg.computeVertexNormals();S.add(new T.Mesh(kg,mat('#fff',{map:kT,roughness:.5,side:T.DoubleSide})));
 // a banner over the upper line so its entrance reads from the approach
 const bT=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#1b2a4a';g.fillRect(0,0,w,h);g.fillStyle='#ffd23a';g.font='bold 76px '+FONT;g.textAlign='center';g.fillText('OBERE LINIE',w/2,92)});
 const bp=at(DK.i0-6,(DK.o0+DK.o1)/2,6.2),bn=add(new T.PlaneGeometry(9,2.2),mat('#fff',{map:bT,emissive:'#ffffff',emissiveMap:bT,emissiveIntensity:.35,side:T.DoubleSide}),S,bp.x,bp.y,bp.z,false);bn.rotation.y=yawAt(DK.i0-6)+Math.PI;
 for(const o of[DK.o0+.3,DK.o1-.3]){const p=at(DK.i0-6,o);add(new T.CylinderGeometry(.14,.14,7.3,8),ironM,S,p.x,p.y+3.6,p.z)}}

// coarse lookup: distance from a point to the track centre line (ignores height)
const TGRID=new Map(),TG_S=20;for(let i=0;i<N;i+=2){const k=Math.floor(P[i].x/TG_S)+','+Math.floor(P[i].z/TG_S);if(!TGRID.has(k))TGRID.set(k,[]);TGRID.get(k).push(i)}
const marg=i=>WL[i]+(EL[i]>1.5||ELV[i]||idw(i-SEC.deck.i0+25)<SEC.deck.tot+45?(EL[i]>4?20:10):0);
const FREE=[...(MAPM.free||[])];const freeOk=(x,z,r)=>{const cx=Math.floor(x/TG_S),cz=Math.floor(z/TG_S),rc=Math.ceil((r+30)/TG_S);for(let a=-rc;a<=rc;a++)for(let b=-rc;b<=rc;b++){const l=TGRID.get((cx+a)+','+(cz+b));if(!l)continue;for(const i of l){const m=marg(i)+r;if((P[i].x-x)**2+(P[i].z-z)**2<m*m)return false}}for(const f of FREE)if(Math.hypot(x-f[0],z-f[1])<f[2]+r)return false;return true};

// stadium: stepped stands with a copper roof, crowd, ad boards, pit wall and garages, floodlight masts
const STANDS=[],KEEPFLAG=[];
const rnd4=(()=>{let s=4711;return()=>(s=(s*16807)%2147483647)/2147483647})();
{const STEP=8,SEG=LEN/N*STEP,RD=CROWD.RD,RH=CROWD.RH,Y0=CROWD.Y0,Y3=Y0+3*RH,HW=9.8;
 const steps=[],stairs=[],roofs=[],posts=[],benches=[],pass={p:[],c:[],i:[]};
 // awning: burgundy and cream stripes, a scalloped valance with a gold hem at the front (one texture, cut out by alpha)
 const awT=canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);const top=h*.72;for(let x=0;x<w;x+=64){g.fillStyle='#8a1c36';g.fillRect(x,0,32,top);g.fillStyle='#f3e6cf';g.fillRect(x+32,0,32,top)}
   for(let x=0;x<w;x+=32){const gr=g.createLinearGradient(x,0,x+32,0);gr.addColorStop(0,'rgba(0,0,0,.16)');gr.addColorStop(.5,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=gr;g.fillRect(x,0,32,top)}
   for(let x=0;x<w;x+=64){for(const [dx,c] of[[0,'#8a1c36'],[32,'#f3e6cf']]){g.fillStyle=c;g.beginPath();g.moveTo(x+dx,top);g.lineTo(x+dx+32,top);g.lineTo(x+dx+32,h*.86);g.quadraticCurveTo(x+dx+16,h*1.02,x+dx,h*.86);g.closePath();g.fill();
     g.strokeStyle='#e2b64e';g.lineWidth=5;g.beginPath();g.moveTo(x+dx+32,h*.86);g.quadraticCurveTo(x+dx+16,h*1.02,x+dx,h*.86);g.stroke()}}
   g.fillStyle='#e2b64e';g.fillRect(0,top-3,w,6)});awT.wrapT=T.ClampToEdgeWrapping;
 const awM=mat('#fff',{map:awT,alphaTest:.5,side:T.DoubleSide,roughness:.85,emissive:'#ffffff',emissiveMap:awT,emissiveIntensity:.1});
 // local frame of a block: x along, z outwards (0 = first row), y up
 const awG=(()=>{const L=SEG+.04,y0=8.1,y1=10.3,z0=-1.5,z1=9.6,rep=L/2.4,pos=[-L/2,y1,z1, L/2,y1,z1, -L/2,y0,z0, L/2,y0,z0, -L/2,y0,z0, L/2,y0,z0, -L/2,y0-1.0,z0, L/2,y0-1.0,z0],uv=[0,1,rep,1,0,.28,rep,.28, 0,.28,rep,.28,0,0,rep,0];
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,2,1,1,2,3,4,6,5,5,6,7]);g.computeVertexNormals();return g})();
 const postG=mergeGeometries([new T.CylinderGeometry(.11,.14,8.2,6,1,true).translate(0,4.1,-1.3),new T.CylinderGeometry(.24,.3,.3,6).translate(0,.15,-1.3),new T.SphereGeometry(.2,6,4).translate(0,8.3,-1.3),new T.BoxGeometry(.1,.1,1.1).translate(0,7.2,-.8)].map(noUV));
 const lampG=new T.CylinderGeometry(.2,.15,.5,6).translate(0,6.75,-.3);
 // wooden bench of one block (7.8 m): light seat with a bright front edge, darker apron and supports, and a dark strip on the stone below it (its shadow)
 const benchT=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let k=0;k<70;k++){const y=(k*37)%h,v=200+((k*53)%55);g.fillStyle=`rgba(${v-60},${v-80},${v-100},.22)`;g.fillRect((k*71)%w,y,40+((k*29)%120),1+(k%2))}g.fillStyle='rgba(40,24,12,.55)';g.fillRect(0,0,2,h);g.fillRect(w/2,0,2,h)});benchT.wrapS=benchT.wrapT=T.RepeatWrapping;
 const benchG=(()=>{const L=7.8,gs=[],cc=new T.Color(),bx=(sx,sy,sz,x,y,z,c,rep=1)=>{const g=new T.BoxGeometry(sx,sy,sz).translate(x,y,z).toNonIndexed(),n=g.attributes.position.count,ca=new Float32Array(n*3);cc.set(c);for(let i=0;i<n;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b;g.attributes.uv.setX(i,g.attributes.uv.getX(i)*rep)}g.setAttribute('color',new T.BufferAttribute(ca,3));gs.push(g)};
   bx(L,.09,.52,0,.5,0,'#c2925c',5);bx(L,.035,.07,0,.552,-.225,'#ecc892',5);bx(L,.2,.05,0,.37,-.235,'#855a34',5);for(let k=0;k<5;k++)bx(.13,.46,.44,-L/2+.5+k*(L-1)/4,.23,.01,'#63402a');bx(L+.1,.02,.8,0,.012,-.02,'#1e1712');return mergeGeometries(gs)})();
 const benchM=new T.MeshStandardMaterial({vertexColors:true,map:benchT,roughness:.82,envMapIntensity:.25});
 const stand=(i0,i1,s,off,burg)=>{const cnt=Math.floor((i1-i0)/STEP),zf=off-.8,TAG='st'+STANDS.length,nb=cnt>>1;
   // frame at a track index: a metres along the stand (x of the block), l metres back from the front edge of the first rank
   const frame=j=>{const O=at(j,0),n=NL[idw(j)],ox=n.x*s,oz=n.z*s,xd=v3(oz,0,-ox),o=v3(ox,0,oz);return {yw:yawAt(j),o,xd,W:(a,y,l)=>v3(O.x+xd.x*a+ox*(zf+l),y,O.z+xd.z*a+oz*(zf+l))}};
   const box=(L,F,a,l,y0,y1,dep,len)=>{const p=F.W(a,0,l);L.push([p.x,(y0+y1)/2,p.z,F.yw,dep,y1-y0,len])};
   // on the outside of a bend everything behind the track is longer than on the centre line: real length between two indices, l metres back
   const chord=(j0,j1,l)=>frame(j0).W(0,0,l).distanceTo(frame(j1).W(0,0,l));
   for(let k=0;k<cnt;k++){const i=i0+k*STEP+STEP/2,F=frame(i),j0=i-STEP/2,j1=i+STEP/2;
     for(let r=0;r<4;r++)box(steps,F,0,r*RD+RD/2,-.3,Y0+r*RH,RD,chord(j0,j1,r*RD+RD/2)+.25);
     if(!burg){box(steps,F,0,10.2,-.3,HW-.3,.7,chord(j0,j1,10.2)+.25);const o=at(i,s*off,0);roofs.push([o.x,o.z,F.yw,s]);if(k%2===0){const e=at(i-STEP/2,s*off,0);posts.push([e.x,e.z,yawAt(i-STEP/2),s]);const lp=at(i-STEP/2,s*(off-.3),6.9);GLOWP.push(lp.x,lp.y,lp.z)}}}
   for(let b=0;b<=nb;b++){const F=frame(i0+b*2*STEP),ya=Math.atan2(F.o.x,F.o.z);
     // short stone stairs between the blocks: two extra treads in front of every rank
     for(let r=0;r<3;r++){const y=Y0+r*RH;box(stairs,F,0,(r+1)*RD-.8,y-.05,y+RH/3,1.6,1.5);box(stairs,F,0,(r+1)*RD-.4,y-.05,y+RH*2/3,.8,1.5)}
     if(burg){// the stairs end at a round-topped doorway in the castle wall; behind it a short lit passage
       box(steps,F,0,10.25,-.3,Y3,1.1,2.4);box(steps,F,0,9.95,HW,HW+.9,.6,1.25);
       const p=F.W(0,Y3,10.25);add(archGeo(2.4,HW-Y3,1.7,2.25,3.1,1.1,0),stoneM,S,p.x,p.y,p.z).rotation.y=ya;const q=F.W(0,Y3,9.66);add(archGeo(2.3,3.62,1.7,2.25,3.1,.2,0),stoneW,S,q.x,q.y,q.z,false).rotation.y=ya;
       const n0=pass.p.length/3,V=(a,y,l,c)=>{const w=F.W(a,y,l);pass.p.push(w.x,w.y,w.z);pass.c.push(c[0],c[1],c[2])},D=[.16,.1,.06],M=[.7,.4,.18],B=[1.1,.66,.3],C=[1.5,1.05,.55],y1=Y3+3.1,l0=9.75,l1=13.2;
       for(const a of[-.85,.85]){V(a,Y3,l0,D);V(a,y1,l0,D);V(a,Y3,l1,M);V(a,y1,l1,M)}                     // 0-3 one side, 4-7 the other
       V(-.85,Y3,l1,B);V(.85,Y3,l1,B);V(.85,y1,l1,B);V(-.85,y1,l1,B);V(0,Y3+1.75,l1,C);                   // 8-11 end wall, 12 its bright centre
       for(const t of[[0,2,1],[1,2,3],[4,5,6],[5,7,6],[0,4,2],[4,6,2],[1,3,5],[5,3,7],[8,9,12],[9,10,12],[10,11,12],[11,8,12]])pass.i.push(n0+t[0],n0+t[1],n0+t[2]);
       const gl=F.W(0,Y3+2.1,12.6);GLOWP.push(gl.x,gl.y,gl.z)}
     if(b===nb)break;
     const C=frame(i0+(2*b+1)*STEP),yc=Math.atan2(C.o.x,C.o.z),LB=l=>chord(i0+b*2*STEP,i0+(b+1)*2*STEP,l);
     for(let r=0;r<4;r++){const l=r*RD+RD-.52,p=C.W(0,Y0+r*RH,l);dm.matrix.makeBasis(C.xd.clone().multiplyScalar((LB(l)-1.9)/7.8),v3(0,1,0),C.o);dm.matrix.setPosition(p.x,p.y,p.z);benches.push(dm.matrix.clone())}
     if(burg){// wall panel between two doorways, a pier in front of it, battlements; lanterns and single crown banners on the piers
       const Lp=LB(10.25)-2.3;box(steps,C,0,10.25,-.3,HW,1.1,Lp);box(steps,C,0,10.2,HW-.16,HW+.14,1.5,Lp+.05);box(steps,C,0,9.42,-.3,HW+.4,.58,1.5);box(steps,C,0,9.38,HW+.4,HW+.72,.86,1.84);
       for(const u of[-.39,-.13,.13,.39])box(steps,C,u*Lp,9.95,HW,HW+.9,.6,1.25);
       if(b%2){const p=C.W(0,6.9,9.12);kitLamp(TAG,p.x,p.y,p.z,-C.o.x,-C.o.z,{s:1.3,wall:3.2})}else{const p=C.W(0,6.2,9.06);KIT.bans.push([p.x,p.y,p.z,yc+Math.PI,1])}}
     if(b%2===0&&b+1<nb){// one double block of fans, centred on the stairs between its two blocks (slightly towards the track: the stand is curved)
       const D=frame(i0+(2*b+2)*STEP),p=D.W(0,0,-.18),M=new T.Matrix4().makeBasis(D.xd.clone().multiplyScalar(chord(i0+b*2*STEP,i0+(b+2)*2*STEP,4.8)/19.2),v3(0,1,0),D.o);M.setPosition(p.x,0,p.z);const c=D.W(0,0,4.8);CROWD.pieces.push({M,a:(STANDS.length*2+(b>>1))%3,x:c.x,z:c.z})}}
   STANDS.push({i0,i1})};
 // straight (both sides, under awnings) and the open castle stand on the outside of the long right bend
 stand(N-300,N-12,1,WALL+3.5);stand(0,128,1,WALL+3.5);stand(262,678,1,WALL+3.5,true);stand(N-300,N-12,-1,WALL+3.5);stand(0,128,-1,WALL+3.5);
 const inst=(list,m)=>{const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),m,list.length);list.forEach(([x,y,z,yw,sx,sy,sz],k)=>{dm.position.set(x,y,z);dm.rotation.set(0,yw,0);dm.scale.set(sx,sy,sz);dm.updateMatrix();o.setMatrixAt(k,dm.matrix)});o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;S.add(o);return o};
 inst(steps,stoneM);inst(stairs,stoneW);
 {const o=new T.InstancedMesh(benchG,benchM,benches.length);benches.forEach((m,k)=>o.setMatrixAt(k,m));o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false;S.add(o)}
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pass.p,3));g.setAttribute('color',new T.Float32BufferAttribute(pass.c,3));g.setIndex(pass.i);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.userData.keep=true;S.add(m)}
 const frame=(list,geo,m,sh)=>{const o=new T.InstancedMesh(geo,m,list.length);list.forEach(([x,z,yw,s],k)=>{const c=Math.cos(yw),sn=Math.sin(yw);
     // x along the track (tangent), z outwards
     dm.matrix.makeBasis(v3(sn,0,c),v3(0,1,0),v3(c*s,0,-sn*s));dm.matrix.setPosition(x,0,z);o.setMatrixAt(k,dm.matrix)});o.castShadow=sh;o.receiveShadow=false;o.frustumCulled=false;S.add(o);return o};
 frame(roofs,awG,awM,false);frame(posts,postG,aGoldM,true);frame(posts,lampG,glow('#ffd9a0',2.6),false);
 dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
// ---------- end v18 tribuene
 // ad boards along the stands
 const adT=canvasTex(1024,128,(q,w,h)=>{q.fillStyle='#7d1730';q.fillRect(0,0,w,h);for(let x=0;x<w;x+=64){const gr=q.createLinearGradient(x,0,x+64,0);gr.addColorStop(0,'rgba(0,0,0,.3)');gr.addColorStop(.5,'rgba(255,200,180,.12)');gr.addColorStop(1,'rgba(0,0,0,.3)');q.fillStyle=gr;q.fillRect(x,0,64,h)}
   q.fillStyle='#d9b25a';q.fillRect(0,0,w,10);q.fillRect(0,h-12,w,12);for(let k=0;k<4;k++){crownPath(q,k*w/4+w/8,h*.5,26)}});
 ribbon([[WALL+2.2,0],[WALL+2.2,1.4]],26,mat('#fff',{map:adT,emissive:'#ffffff',emissiveMap:adT,emissiveIntensity:.25,roughness:.6}),1,N-300,N+144);
 ribbon([[-WALL-2.2,1.4],[-WALL-2.2,0]],26,mat('#fff',{map:adT,emissive:'#ffffff',emissiveMap:adT,emissiveIntensity:.25,roughness:.6}),1,N-300,N+144);
 ribbon([[WALL+2.2,0],[WALL+2.2,1.4]],26,mat('#fff',{map:adT,emissive:'#ffffff',emissiveMap:adT,emissiveIntensity:.25,roughness:.6}),1,262,678);
 // floodlight masts: cool white lamp heads, a soft light island on the asphalt below each
 const mastM=mat('#d9dde6',{metalness:.5,roughness:.4}),lampM=glow('#eef6ff',3.2);
 for(const [i,s] of[[N-250,1],[N-120,-1],[20,1],[150,-1],[300,1],[420,1],[560,1],[650,-1]]){const p=at(i,s*(WALL+12));const yw=yawAt(i);
  add(new T.CylinderGeometry(.35,.6,26,10),mastM,S,p.x,13,p.z);const hd=new T.Group();hd.position.set(p.x,26.5,p.z);hd.rotation.y=yw+(s>0?-Math.PI/2:Math.PI/2);S.add(hd);
  add(new T.BoxGeometry(5,3,.6),mastM,hd,0,0,0);for(let a=0;a<3;a++)for(let b=0;b<2;b++)add(new T.BoxGeometry(1.4,1.1,.2),lampM,hd,-1.6+a*1.6,.6-b*1.3,.4,false);
  flare('#dfeaff',22,S,p.x,26.6,p.z,.55);lightPools.push([at(i,s*4.5).x,EL[idw(i)]+.06,at(i,s*4.5).z,26,'#cfe0ff'])}
 // start/finish gantry with a banner, visible from the high point
 {const g=new T.Group();g.position.copy(at(0,0));g.rotation.y=yawAt(0);S.add(g);
  [-1,1].forEach(s=>{add(RB(2.2,10.4,2.2,.14,1),stoneM,g,s*(W+KB+1.3),5.0,0);add(RB(2.7,.5,2.7,.1,1),stoneD,g,s*(W+KB+1.3),10.3,0);add(new T.ConeGeometry(1.5,2.4,4).rotateY(Math.PI/4),patM,g,s*(W+KB+1.3),11.7,0);add(new T.SphereGeometry(.3,8,6),aGoldM,g,s*(W+KB+1.3),13.1,0)});add(RB(2*(W+KB)+1.2,2.0,.9,.12,1),aBurgM,g,0,9.3,0);for(const y of[8.24,10.36])add(new T.BoxGeometry(2*(W+KB)+1.2,.14,1.04),aGoldM,g,0,y,0);
  const zT=canvasTex(1024,128,(q,w,h)=>{q.fillStyle='#232b5e';q.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){q.fillStyle=(x/32)%2?'#f3ead8':'#1c1c22';q.fillRect(x,h-22,32,11);q.fillStyle=(x/32)%2?'#1c1c22':'#f3ead8';q.fillRect(x,h-11,32,11)}q.fillStyle='#e2b64e';q.fillRect(0,0,w,7);q.fillRect(0,h-26,w,4);q.font='bold 70px '+FONT;q.textAlign='center';q.fillText('KRONENRING',w/2-250,84);q.fillText('ZIEL',w/2+290,84);crownPath(q,w/2+20,50,34)});
  for(const z of[-.58,.58]){const b=add(new T.PlaneGeometry(2*(W+KB)+.8,1.9),mat('#fff',{map:zT,emissive:'#ffffff',emissiveMap:zT,emissiveIntensity:.3}),g,0,9.3,z*.82,false);if(z<0)b.rotation.y=Math.PI}
  add(crownGeo().scale(5.2,5.2,3.4),aGoldM,g,0,12.1,0);
  const pbM=mat('#fff',{map:banBurgT,side:T.DoubleSide,emissive:'#ffffff',emissiveMap:banBurgT,emissiveIntensity:.14,roughness:.8});for(const s of[-1,1])for(const z of[-.56,.56])add(new T.PlaneGeometry(1.5,3.3),pbM,g,s*(W+KB+.8),5.6,z,false)}}

// stone arch: a wall with a round-topped opening (gate, bell tower, window bays)
function archGeo(wOut,hOut,wIn,hSide,hTop,depth,y0=-.3){const sh=new T.Shape();sh.moveTo(-wOut/2,y0);sh.lineTo(-wOut/2,hOut);sh.lineTo(wOut/2,hOut);sh.lineTo(wOut/2,y0);sh.lineTo(wIn/2,y0);sh.lineTo(wIn/2,hSide);sh.absellipse(0,hSide,wIn/2,hTop-hSide,0,Math.PI,false);sh.lineTo(-wIn/2,y0);sh.lineTo(-wOut/2,y0);
  const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:20});g.translate(0,0,-depth/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.14,uv.getY(i)*.14);return g}
// castle gate and the warm workshop tunnel
const TH=8.4,TWo=W+KB+.9,MECH={},CASTLE={},NEART=[];
{const a=SEC.tun0,b=SEC.tun1;
 const wallT=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#b9a888';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=24){const off=(y/24)%2?24:0;for(let x=-48;x<w;x+=48){const v=150+rnd()*40|0;g.fillStyle=`rgb(${v+20},${v+8},${v-14})`;g.fillRect(x+off+2,y+2,44,20)}}
   g.fillStyle='#3a332c';g.fillRect(0,h*.86,w,h*.14);g.fillStyle='#e8a23e';g.fillRect(0,h*.82,w,h*.04)});
 const wm=boxMap(mat('#fff',{map:wallT,roughness:.85,envMapIntensity:.15,emissive:'#ffb878',emissiveMap:wallT,emissiveIntensity:.3}),1/3.6,false,'tw'),cm=boxMap(mat('#6b5440',{roughness:.9,envMapIntensity:.1,emissive:'#5a3418',emissiveIntensity:.55}),1/4.5,false,'tc'),g0=SEC.gate+2;
 const cobM=boxMap(mat('#a79a88',{roughness:.92,envMapIntensity:.15,emissive:'#3a2a1c',emissiveIntensity:.35}),1/2.4,false,'cb');
 MECH.wallTex=t=>{wm.map=wm.emissiveMap=t;wm.emissive.set('#ffc890');wm.emissiveIntensity=.42;wm.needsUpdate=true};MECH.wallNor=t=>{wm.normalMap=t;wm.normalScale.set(.8,.8);wm.needsUpdate=true};
 TXA.push(['cobble_col',1,t=>{cobM.map=cobM.emissiveMap=t;cobM.color.set('#ffffff');cobM.emissive.set('#ffd2a0');cobM.emissiveIntensity=.3;cobM.needsUpdate=true}],['cobble_nor',0,t=>{cobM.normalMap=t;cobM.needsUpdate=true}],
  ['wood_col',1,t=>{for(const m of[beamM,cm,woodM]){m.map=m.emissiveMap=t;m.color.set(m===woodM?'#fff2e2':'#ffe6cc');m.emissive.set('#fff0e0');m.emissiveIntensity=m===cm?.4:m===woodM?.25:.62;m.needsUpdate=true}}]);
 const WIN0=a+64,WIN1=a+148,inWin=k=>k>=WIN0&&k<WIN1;
 // v18: bays in the left wall (machine, robot niche, two workbench niches), see "v18 tunnel"
 const BAYS=[[a+32,a+53],[a+57,a+65],[a+97,a+105],[a+157,a+165]],bayL=k=>BAYS.some(([p,q])=>k>=p&&k<q);
 ribbon([[TWo,TH],[TWo,0]],8,wm,1,g0,b,k=>!bayL(k));ribbon([[-TWo,0],[-TWo,TH]],8,wm,1,g0,b,k=>!inWin(k));
 // v15.1: a raised stone walkway along both walls; its kerb is where a car touches (WF), the workshop props stand on it
 {const wk=k=>WF[k];ribbon([[wk,0],[wk,.2],[TWo,.2]],4,cobM,1,a,b,null,true);ribbon([[-TWo,.2],[k=>-wk(k),.2],[k=>-wk(k),0]],4,cobM,1,a,b,null,true)}
 // open bay: low parapet, stone piers and round arches; the stadium shows through
 ribbon([[-TWo-.9,0],[-TWo-.9,1.1],[-TWo,1.1],[-TWo,0]],6,stoneM.clone(),1,WIN0,WIN1,null,true);
 for(let i=WIN0;i<WIN1;i+=21){const g=new T.Group();g.position.copy(at(i+10.5,-TWo-.45));g.rotation.y=yawAt(i+10.5)+Math.PI/2;S.add(g);add(archGeo(12.8,TH+.4,10.4,4.6,TH-.9,1.2,1.0),stoneM,g,0,0,0)}
 ribbon([[-TWo,TH],[-TWo*.55,TH+1.4],[0,TH+1.8],[TWo*.55,TH+1.4],[TWo,TH]],10,cm,1,g0,b);
 // the hall above: stone walls and a copper roof, so the tunnel reads as a long workshop building
 {const hallM=patM;ribbon([[TWo+3.4,TH+3.7],[0,TH+9],[-TWo-3.4,TH+3.7]],14,hallM,2,g0,b+6,null,true);ribbon([[-TWo-3,TH+4],[-TWo-3,-.3]],14,stoneD.clone(),2,g0,b+6,k=>!(k>=WIN0-2&&k<WIN1));ribbon([[TWo+3,-.3],[TWo+3,TH+4]],14,stoneD.clone(),2,g0,b+6,null,true)}
 // the bell's machinery beside the road: a big copper flywheel with brass gears on the left wall, the counterweight on its rope on the right
 {const brassM=KIT.brassM,g=new T.Group(),fi=a+40;g.position.copy(at(fi,TWo-.62,0));g.rotation.y=yawAt(fi)+Math.PI/2;S.add(g);
  const wheel=(r,x,y,m,teeth)=>{const w=new T.Group();w.position.set(x,y,0);g.add(w);add(new T.TorusGeometry(r,r*.11,10,36),m,w);add(new T.CylinderGeometry(r*.17,r*.17,.7,14),m,w).rotation.x=Math.PI/2;for(let k=0;k<(teeth?4:6);k++){const s=add(new T.BoxGeometry(r*1.9,r*.1,.16),m,w);s.rotation.z=k/(teeth?4:6)*Math.PI}
    if(teeth)for(let k=0;k<teeth;k++){const an=k/teeth*Math.PI*2,t=add(new T.BoxGeometry(r*.2,r*.2,.3),m,w,Math.cos(an)*r*1.1,Math.sin(an)*r*1.1,0);t.rotation.z=an}return w};
  // further in: a brass gear train on the right wall behind the window bay and a second copper wheel on the left
  MECH.more=[];{for(const [fi2,side,list] of[[a+178,-1,[[2.7,0,3.4,brassM,18,1.1],[1.3,3.9,2.0,copperM,12,-2.3],[1.0,-3.6,5.2,brassM,10,2.97]]],[a+116,1,[[2.9,0,3.5,copperM,0,-.8],[1.2,4.2,5.4,brassM,12,2.1]]]]){
    const g2=new T.Group();g2.position.copy(at(fi2,side*(TWo-.7),0));g2.rotation.y=yawAt(fi2)+side*Math.PI/2;S.add(g2);add(RB(1.4,1.5,1.0,.1,1),ironM,g2,0,.55,0);
    for(const [r,x,y,m,teeth,sp] of list){const w=wheel(r,x,y,m,teeth);g.remove(w);g2.add(w);MECH.more.push([w,sp])}}}
  // v18: the big wheel, its gears, the rope winch and the counterweight are built further down ("v18 tunnel"); they are baked into one mesh each
  MECH.bake=()=>{[MECH.fly,MECH.g1,MECH.g2,MECH.g3,MECH.cw].forEach(plainBake);MECH.more.map(w=>w[0]).forEach(bake)}}
 // timber frames every few metres, hanging lamps with warm light islands, workshop niches
 const beamM=grainMat(mat('#8a5c36',{roughness:.8,emissive:'#6a3c1c',emissiveIntensity:.5}),1/3.2,1/5.5);
 const n=Math.floor((b-g0)/10)+2,beam=new T.InstancedMesh(new T.BoxGeometry(1,1,1),beamM,n*8),lamp=new T.InstancedMesh(new T.SphereGeometry(.5,12,8),glow('#ffc070',3),n),shade=new T.InstancedMesh(mergeGeometries([new T.ConeGeometry(.95,.55,10,1,true).translate(0,.42,0),new T.CylinderGeometry(.04,.04,1.8,5).translate(0,1.55,0)]),mat('#d9a441',{metalness:.85,roughness:.3,side:T.DoubleSide}),n);let k=0,l=0;
 // v18: the first frame right behind the stone arch is half again as strong; every frame carries dark iron fittings (shoes at the
 // feet, straps at the joints), and the lamps hang in a row over the middle of the road, so the direction of the tunnel shows from outside
 const IRON=[];
 for(let i=g0+4;i<b;i+=10){const yw=yawAt(i),f=i===g0+4?1.5:1;for(const s of[1,-1]){const p=at(i,s*(TWo-.3),TH/2);dm.position.copy(p);dm.rotation.set(0,yw,0);dm.scale.set(.6*f,TH,.6*f);dm.updateMatrix();beam.setMatrixAt(k++,dm.matrix);
    for(const [o,y,sx,sy,sz] of[[TWo-.3,.45,.78*f,.5,.78*f],[TWo-.3,TH-2.75,.74*f,.2,.74*f],[TWo-.3,TH-.25,.74*f,.2,.74*f],[TWo-3.55,TH+.42,.34,.95*f,.72*f]]){const q=at(i,s*o,y);IRON.push([q.x,q.y,q.z,yw,sx,sy,sz])}
    // knee brace from the post up to the tie beam
    dm.position.copy(at(i,s*(TWo-1.9),TH-1.1));dm.rotation.set(0,yw,-s*.785,'YXZ');dm.scale.set(4.3,.42*f,.42*f);dm.updateMatrix();beam.setMatrixAt(k++,dm.matrix);
    // purlins along the hall
    dm.position.copy(at(i+5,s*TWo*.52,TH+1.15));dm.rotation.set(0,yawAt(i+5),0);dm.scale.set(.4,.4,6.3);dm.updateMatrix();beam.setMatrixAt(k++,dm.matrix)}
  const pc=at(i,0,TH+.6);dm.position.copy(pc);dm.rotation.set(0,yw,0);dm.scale.set(2*TWo,.55*f,.6*f);dm.updateMatrix();beam.setMatrixAt(k++,dm.matrix);{const q=at(i,0,TH+1.0);IRON.push([q.x,q.y,q.z,yw,.64,.2,.64])}
  dm.position.copy(at(i,0,TH+1.25));dm.scale.set(.5,.8,.5);dm.updateMatrix();beam.setMatrixAt(k++,dm.matrix);
  if(((i-g0)/10|0)%2===0||i<g0+50){const pl=at(i,0,TH-2.1);dm.position.copy(pl);dm.scale.set(1,1,1);dm.updateMatrix();lamp.setMatrixAt(l,dm.matrix);shade.setMatrixAt(l++,dm.matrix);GLOWP.push(pl.x,pl.y,pl.z);lightPools.push([pl.x,EL[idw(i)]+.07,pl.z,12,'#ffb45a'])}}
 // Phase 0 (grid 05-06): staggered stone pilasters with brass wall lamps, alternating sides, each throwing a warm light island
 {const pil=new T.InstancedMesh(RB(.9,TH-.4,1.5,.12,1),stoneM,40),sc=new T.InstancedMesh(new T.CylinderGeometry(.3,.22,.75,8),glow('#ffd28a',3.2),40),cap=new T.InstancedMesh(new T.ConeGeometry(.45,.4,8),aGoldM,40);let pk=0,sk=0;
  for(let i=g0+9,n2=0;i<b-4;i+=10,n2++){if(i>=WIN0-4&&i<WIN1+4)continue;const s=n2%2?1:-1,yw=yawAt(i),pp=at(i,s*(TWo-.42),(TH-.4)/2);if(s>0&&(bayL(i)||bayL(i-1)))continue;dm.position.copy(pp);dm.rotation.set(0,yw,0);dm.scale.set(1,1,1);dm.updateMatrix();pil.setMatrixAt(pk++,dm.matrix);
   if(n2%2===0||true){const lp=at(i,s*(TWo-1.15),3.6);dm.position.copy(lp);dm.updateMatrix();sc.setMatrixAt(sk,dm.matrix);dm.position.y+=.55;dm.updateMatrix();cap.setMatrixAt(sk++,dm.matrix);GLOWP.push(lp.x,lp.y,lp.z);const fp=at(i,s*(TWo-3.6));lightPools.push([fp.x,EL[idw(i)]+.065,fp.z,8,'#ffb45a'])}}
  pil.count=pk;sc.count=cap.count=sk;pil.castShadow=true;S.add(pil,sc,cap)}
 beam.count=k;lamp.count=shade.count=l;beam.castShadow=true;dm.scale.set(1,1,1);dm.rotation.set(0,0,0,'XYZ');S.add(beam,lamp,shade);
 {const im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),ironM,IRON.length);IRON.forEach(([x,y,z,yw,sx,sy,sz],q)=>{dm.position.set(x,y,z);dm.rotation.set(0,yw,0);dm.scale.set(sx,sy,sz);dm.updateMatrix();im.setMatrixAt(q,dm.matrix)});dm.scale.set(1,1,1);dm.rotation.set(0,0,0);im.castShadow=false;S.add(im)}
 const crate=new T.InstancedMesh(RB(1,1,1,.06,1),woodM,60),barrel=new T.InstancedMesh(new T.CylinderGeometry(.45,.45,1.1,12),copperM,40);let c=0,q=0;
 for(let i=a+8;i<b-6;i+=9){const s=rnd()<.5?1:-1,p=at(i,s*(TWo-.6)),hid=s>0&&(bayL(i)||bayL(i-1)||bayL(i+1));if(rnd()<.55&&c<60){dm.position.set(p.x,p.y+.2+.33,p.z);dm.rotation.set(0,rnd()*3,0);dm.scale.setScalar((.6+rnd()*.12)*(hid?0:1));dm.updateMatrix();crate.setMatrixAt(c++,dm.matrix)}else if(q<40){dm.position.set(p.x,p.y+.2+.47,p.z);dm.rotation.set(0,0,0);dm.scale.setScalar(hid?0:.85);dm.updateMatrix();barrel.setMatrixAt(q++,dm.matrix)}}
 crate.count=c;barrel.count=q;S.add(crate,barrel);dm.scale.set(1,1,1);
 // ---------- v18 tunnel: life in the workshop tunnel (reference 05)
 // The big copper wheel is a working part of the bell's machinery: it sits on an axle carried by a timber trestle in front and a wall
 // bearing behind, its brass gear drives a second gear and that one the pinion of the rope winch; the rope runs over a sheave under
 // the beam and carries the counterweight in its guide rails. Everything follows the ONE swing of the bell (MECH.swing, called where
 // the counterweight was moved before): weight up, drum and gears one way; weight down, the other way. The machine stands in a bay
 // of the left wall, behind the kerb and a brass railing. Further in: a niche with the copper robot at its workbench and the fox on
 // a small gallery above (two of the fan characters, drawn by the fan material, their movement is in its shader), and two more
 // niches with workbenches under brass lamps. One beam of light falls in through the second arch of the open bay, with dust in it.
 {const TAG='tun',brassM=KIT.brassM,ropeM=mat('#c8b48a',{roughness:.9}),L=new T.Object3D(),TIM=[],
   frame=i=>{const g=new T.Group();g.position.copy(at(i,TWo,0));g.rotation.y=yawAt(i)+Math.PI/2;S.add(g);g.updateMatrixWorld(true);return g}, // x: back along the road, y: up, z: into the wall (0 = wall face)
   tim=(g,x,y,z,sx,sy,sz,rz=0,rx=0)=>{L.position.set(x,y,z);L.rotation.set(rx,0,rz);L.scale.set(sx,sy,sz);L.updateMatrix();TIM.push(new T.Matrix4().multiplyMatrices(g.matrixWorld,L.matrix))},
   W3=(g,x,y,z)=>v3(x,y,z).applyMatrix4(g.matrixWorld),
   // a bay in the left wall: back wall, floor, ceiling, the wall above the opening and the two cheeks
   bay=(i0,i1,h,D)=>{ribbon([[TWo+D,h],[TWo+D,.2]],8,wm,1,i0,i1);ribbon([[TWo,.2],[TWo+D,.2]],4,cobM,1,i0,i1);ribbon([[TWo+D,h],[TWo,h]],8,cm,1,i0,i1);if(h<TH-.05)ribbon([[TWo,TH],[TWo,h]],8,wm,1,i0,i1);
    for(const [i,s] of[[i0,-1],[i1,1]]){const t=TG[idw(i)],p=(o,y,k)=>at(i,o,y).addScaledVector(t,k*s*.4);add(kitHexa([p(TWo,.2,0),p(TWo+D,.2,0),p(TWo+D,h,0),p(TWo,h,0),p(TWo,.2,1),p(TWo+D,.2,1),p(TWo+D,h,1),p(TWo,h,1)]),stoneM,S,0,0,0,false)}},
   // a gear in the plane of the wall: rim, spokes, hub and teeth; r = pitch radius
   gear=(r,n,th,m,sp=5)=>{const md=2*r/n,ro=r-md*.55,sh=new T.Shape();sh.absarc(0,0,ro,0,Math.PI*2,false);const ho=new T.Path();ho.absarc(0,0,ro-Math.max(.12,r*.16),0,Math.PI*2,true);sh.holes.push(ho);
     const gs=[new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false,curveSegments:Math.max(10,n)}).translate(0,0,-th/2),new T.CylinderGeometry(r*.2,r*.2,th*1.5,12).rotateX(Math.PI/2)];
     for(let k=0;k<sp;k++)gs.push(new T.BoxGeometry(ro*2-.1,Math.max(.07,r*.1),th*.6).rotateZ(k/sp*Math.PI));
     for(let k=0;k<n;k++){const an=k/n*Math.PI*2;gs.push(new T.BoxGeometry(md*1.15,md*.72,th).rotateZ(an).translate(Math.cos(an)*(r+md*.02),Math.sin(an)*(r+md*.02),0))}
     return new T.Mesh(kitMerge(gs),m)},
   keepG=(g,x,y,z)=>{const k=new T.Group();k.position.set(x,y,z);g.add(k);return k};
  // ---- the machine bay
  const fi=a+40,B0=fi-8,B1=fi+13,BD=3.0,g=frame(fi);bay(B0,B1,TH,BD);
  const GZ=.34,WZ=1.3,AY=4.1,G={x:0,y:AY,r:1.5,n:24},M={x:-2.9,y:2.93,r:1.625,n:26},P={x:-4.98,y:3.37,r:.5,n:8},RD=.5,SH={x:-5.88,y:7.0,r:.4},CWX=SH.x-SH.r,CWZ=1.6,CWY=2.55,CWA=1.15;
  // wheel, its gear and the hub turn together on the axle
  const fly=keepG(g,0,AY,0);{const r=3.7,gs=[new T.TorusGeometry(r,r*.11,10,40),new T.TorusGeometry(r*.8,r*.035,6,36),new T.CylinderGeometry(r*.17,r*.17,.9,16).rotateX(Math.PI/2)];
    for(let k=0;k<6;k++)gs.push(new T.BoxGeometry(r*1.9,r*.1,.2).rotateZ(k/6*Math.PI));for(let k=0;k<12;k++){const an=(k+.5)/12*Math.PI*2;gs.push(new T.CylinderGeometry(.11,.11,.34,8).rotateX(Math.PI/2).translate(Math.cos(an)*r,Math.sin(an)*r,.38))}
    add(kitMerge(gs),copperM,fly,0,0,WZ);const q=gear(G.r,G.n,.26,brassM,6);q.position.z=GZ;q.castShadow=true;fly.add(q);add(new T.CylinderGeometry(.3,.3,.3,12).rotateX(Math.PI/2),brassM,fly,0,0,-.62,false)}
  const g1=keepG(g,M.x,M.y,GZ);g1.add(gear(M.r,M.n,.26,brassM,5));
  const g2=keepG(g,P.x,P.y,0);{const q=gear(P.r,P.n,.3,brassM,2);q.position.z=GZ;g2.add(q);for(const z of[.72,2.5]){const c=add(kitMerge([new T.BoxGeometry(1.5,.16,.08),new T.BoxGeometry(.16,1.5,.08)]),brassM,g2,0,0,z,false);c.rotation.z=.4}}
  const g3=keepG(g,SH.x,SH.y,CWZ);g3.add(gear(SH.r,6,.14,brassM,3));
  // static parts: axle and bearings, the winch drum with its rope, trestles, the sheave bracket, guide rails, railing
  add(new T.CylinderGeometry(.2,.2,BD+.95,12).rotateX(Math.PI/2),ironM,g,0,AY,(BD-.95)/2,false);add(RB(.9,.7,.5,.08,1),ironM,g,0,AY-.12,-.62,false);add(RB(1.1,1.1,.5,.08,1),ironM,g,0,AY,BD-.25,false);add(RB(.7,.22,.56,.05,1),brassM,g,0,AY+.32,-.62,false);
  tim(g,-1.05,AY/2-.1,-.62,.36,AY+.5,.36,.27);tim(g,1.05,AY/2-.1,-.62,.36,AY+.5,.36,-.27);tim(g,0,1.5,-.62,1.9,.28,.3);tim(g,0,.34,-.62,3.4,.28,.5);
  add(new T.CylinderGeometry(.12,.12,2.7,10).rotateX(Math.PI/2),ironM,g,P.x,P.y,1.45,false);add(new T.CylinderGeometry(RD,RD,1.6,18).rotateX(Math.PI/2),KIT.dwoodM,g,P.x,P.y,1.62,false);
  for(let k=0;k<9;k++)add(new T.TorusGeometry(RD+.035,.055,6,18).rotateY(.06),ropeM,g,P.x,P.y,1.0+k*.13,false);for(const z of[.78,2.46])add(new T.CylinderGeometry(RD+.22,RD+.22,.08,18).rotateX(Math.PI/2),KIT.dwoodM,g,P.x,P.y,z,false);
  for(const z of[.58,2.68]){tim(g,P.x-.55,P.y/2,z,.24,P.y+.3,.2,-.16);tim(g,P.x+.55,P.y/2,z,.24,P.y+.3,.2,.16);add(RB(.5,.36,.26,.05,1),ironM,g,P.x,P.y,z,false)}
  add(new T.CylinderGeometry(.045,.045,SH.y-P.y,6),ropeM,g,P.x-RD-.04,(SH.y+P.y)/2,CWZ,false);
  tim(g,SH.x,TH-.35,BD/2,.4,.5,BD);add(RB(.16,1.1,.5,.03,1),ironM,g,SH.x,SH.y+.42,CWZ-.2,false);add(RB(.16,1.1,.5,.03,1),ironM,g,SH.x,SH.y+.42,CWZ+.2,false);
  for(const z of[CWZ-.72,CWZ+.72])add(new T.BoxGeometry(.1,TH-.6,.1),ironM,g,CWX,(TH-.6)/2+.2,z,false);
  // the counterweight on its rope (the rope is long enough for the lowest point and ends hidden in the sheave bracket and the beam)
  const cw=keepG(g,CWX,CWY,CWZ);add(RB(1.0,1.4,1.0,.12,2),mat('#8d6a3a',{metalness:.8,roughness:.35}),cw,0,0,0);add(new T.CylinderGeometry(.045,.045,5.4,6),ropeM,cw,0,3.4,0,false);add(new T.TorusGeometry(.2,.06,8,14),ironM,cw,0,.86,0,false);
  for(const y of[-.42,.42])add(new T.BoxGeometry(1.06,.12,1.06),brassM,cw,0,y,0,false);for(const z of[-.62,.62])add(new T.BoxGeometry(.3,.5,.16),ironM,cw,0,0,z,false);
  // brass railing behind the kerb
  {const gs=[],x0=(B0-fi)*-.6-.3,x1=(B1-fi)*-.6+.3,n=Math.round((x0-x1)/2.1);for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n;gs.push(new T.CylinderGeometry(.06,.07,1.0,8).translate(x,.7,-.98),new T.SphereGeometry(.11,8,6).translate(x,1.26,-.98))}
   for(const y of[.72,1.12])gs.push(new T.CylinderGeometry(.04,.04,x0-x1,6).rotateZ(Math.PI/2).translate((x0+x1)/2,y,-.98));add(kitMerge(gs),brassM,g,0,0,0,false)}
  // two brass lamps on the back wall and their light on stone and wheel
  for(const x of[3.4,-3.6]){const p=W3(g,x,5.9,BD-.02),n=NL[idw(fi)];kitLamp(TAG,p.x,p.y,p.z,-n.x,-n.z,{s:1.25,wall:5.5})}
  {const p=W3(g,-1,.24,1.4);lightPools.push([p.x,p.y,p.z,9,'#ffb45a'])}
  // one swing: s = -1..1 (the same value that moved the counterweight before)
  const mesh=(A,B,th)=>{const ph=Math.atan2(B.y-A.y,B.x-A.x);return ph+Math.PI+Math.PI/B.n-(th-ph)*A.n/B.n};
  MECH.fly=fly;MECH.g1=g1;MECH.g2=g2;MECH.g3=g3;MECH.cw=cw;MECH.cwY=CWY;
  MECH.swing=s=>{const dy=CWA*s,tp=dy/RD;cw.position.y=CWY+dy;g2.rotation.z=tp;g3.rotation.z=-dy/SH.r;const tm=mesh(P,M,tp);g1.rotation.z=tm;fly.rotation.z=mesh(M,G,tm)};MECH.swing(0);
  // ---- the niche of the robot and the fox: workbench below, a small timber gallery above
  const ri=a+61,R0=ri-4,R1=ri+4,RDp=3.0,rg=frame(ri),GY=3.55;bay(R0,R1,TH-.9,RDp);
  tim(rg,0,TH-.65,-.02,5.5,.5,.5);tim(rg,0,GY-.09,1.3,4.84,.18,RDp+.6);tim(rg,0,GY-.36,-.26,5.0,.36,.3);for(const x of[-2.15,0,2.15])tim(rg,x,GY-.3,1.45,.2,.24,RDp-.2);
  for(const x of[-2.3,2.3]){tim(rg,x,(GY-.5)/2+.2,-.26,.3,GY-.74,.3);tim(rg,x-Math.sign(x)*.55,GY-1.0,-.26,1.5,.2,.2,Math.sign(x)*.785)}
  tim(rg,0,GY+1.02,-.3,4.84,.12,.14);tim(rg,0,GY+.3,-.3,4.84,.08,.1);for(let k=0;k<9;k++)tim(rg,-2.34+k*.585,GY+.52,-.3,.09,1.0,.09);
  // workbench with a gear on its stand (it ticks on with the clockwork), tools, a drawing board on the back wall, a lamp under the gallery
  tim(rg,.25,.8,.75,2.6,.12,.95);for(const [x,z] of[[-.9,.38],[1.4,.38],[-.9,1.12],[1.4,1.12]])tim(rg,x,.47,z,.14,.56,.14);tim(rg,.25,.42,.75,2.3,.1,.1);
  {const st=keepG(rg,-.78,1.31,.78),w=gear(.42,12,.1,brassM,4);st.rotation.y=Math.PI/2;st.add(w);MECH.more.push([st,-1.57/.9]);add(new T.BoxGeometry(.12,.5,.5),ironM,rg,-.62,1.1,.78,false);add(RB(.34,.07,.6,.02,1),ironM,rg,-.62,.89,.78,false);
   add(new T.CylinderGeometry(.045,.045,.34,6).rotateZ(Math.PI/2),ironM,rg,-.72,1.31,.78,false);add(RB(.5,.12,.2,.03,1),ironM,rg,.6,.92,.5,false);add(new T.TorusGeometry(.16,.05,6,12).rotateX(Math.PI/2),brassM,rg,1.1,.89,.95,false);add(RB(.4,.3,.34,.04,1),copperM,rg,.35,1.01,1.0,false)}
  add(new T.BoxGeometry(2.4,1.4,.08),aNavyM,rg,.2,2.25,RDp-.06,false);for(const [x,y,w,h] of[[.2,2.9,2.2,.04],[.2,1.6,2.2,.04],[-.5,2.25,.9,.03],[.9,2.4,.6,.03],[.9,2.1,.6,.03]])add(new T.BoxGeometry(w,h,.03),brassM,rg,x,y,RDp-.11,false);
  add(new T.TorusGeometry(.32,.03,5,18),brassM,rg,-.5,2.25,RDp-.11,false);
  {const p=W3(rg,.2,GY-.95,1.2);add(new T.CylinderGeometry(.03,.03,.6,5),ironM,rg,.2,GY-.5,1.2,false);add(KIT.cageG,aGoldM,rg,.2,GY-.95,1.2,false);add(KIT.glassG,KIT.glassM,rg,.2,GY-.95,1.2,false);GLOWP.push(p.x,p.y,p.z);
   const n=NL[idw(ri)],q=W3(rg,.2,2.3,RDp-.04);kitLit(TAG,q.x,q.y,q.z,-n.x,0,-n.z,4.6,'#ffb866',.55);const f=W3(rg,0,.24,1.3);lightPools.push([f.x,f.y,f.z,5,'#ffb45a']);const u=W3(rg,0,GY+2.6,RDp-.04);kitLit(TAG,u.x,u.y,u.z,-n.x,0,-n.z,4.2,'#ffb866',.4)}
  // the two fan characters: where they stand and which way they look (built when the fan models have arrived)
  {const n=NL[idw(ri)],t=TG[idw(ri)],face=Math.atan2(-n.x-t.x*.45,-n.z-t.z*.45),rface=Math.atan2(-t.x-n.x*.3,-t.z-n.z*.3),rp=W3(rg,-1.62,.2,1.28),fp=W3(rg,1.1,GY,.42);
   CROWD.shop=({src,put,raw,UW,UH})=>{const A=FAN.arm.robot,l=Math.hypot(A[2]-A[0],A[3]-A[1]),dx=(A[2]-A[0])/l,dy=(A[3]-A[1])/l,px=-dy,py=dx,z=.03,pos=[],uv=[],aw=[],idx=[],wu=[(768+32)/UW,(1280+32)/UH];
     const quad=(p,q,r,s)=>{const k=pos.length/3;for(const c of[p,q,r,s]){pos.push(c[0],c[1],c[2]);uv.push(wu[0],wu[1]);aw.push(1,0,0)}idx.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2)},pt=(tt,w,zz)=>[A[2]+dx*tt+px*w,A[3]+dy*tt+py*w,z+zz];
     quad(pt(-.03,-.02,0),pt(.15,-.02,0),pt(.15,.02,0),pt(-.03,.02,0));quad(pt(-.03,0,-.02),pt(.15,0,-.02),pt(.15,0,.02),pt(-.03,0,.02));for(const zz of[-.02,.02]){quad(pt(.14,-.05,zz),pt(.21,-.05,zz),pt(.21,-.018,zz),pt(.14,-.018,zz));quad(pt(.14,.018,zz),pt(.21,.018,zz),pt(.21,.05,zz),pt(.14,.05,zz))}
     const gs=[];if(src.fan_robot_0)gs.push(put(src.fan_robot_0,2,rp.x,rp.y,rp.z,rface,.95,.31,9),put(raw(pos,uv,aw,idx),2,rp.x,rp.y,rp.z,rface,.95,.31,9));if(src.fan_fox_0)gs.push(put(src.fan_fox_0,0,fp.x,fp.y,fp.z,face,.9,.57,8));if(!gs.length)return;
     const q=mergeGeometries(gs);q.computeBoundingSphere();q.boundingSphere.radius+=2;const o=new T.InstancedMesh(q,FANM,1);o.setMatrixAt(0,new T.Matrix4());o.castShadow=false;o.receiveShadow=true;S.add(o);CROWD.shopMesh=o}}
  // ---- two more niches with workbenches under brass lamps
  for(const [ni,v] of[[a+101,0],[a+161,1]]){const ng=frame(ni),D=2.3,h=3.9,n=NL[idw(ni)];bay(ni-4,ni+4,h,D);tim(ng,0,h+.22,-.04,5.6,.5,.46);for(const x of[-2.62,2.62])tim(ng,x,h/2+.1,-.04,.36,h-.2,.42);
   tim(ng,v?.3:-.3,1.0,1.25,3.0,.12,.9);for(const [x,z] of[[-1.5,.9],[1.1,.9],[-1.5,1.6],[1.1,1.6]])tim(ng,x+(v?.6:0),.57,z,.14,.76,.14);tim(ng,v?-1.75:1.7,.62,1.5,.8,.84,.8);
   add(new T.BoxGeometry(3.2,1.3,.08),KIT.dwoodM,ng,0,2.35,D-.06,false);for(const [x,w,hh,m] of[[-1.1,.1,.8,ironM],[-.6,.34,.12,brassM],[-.1,.08,.9,ironM],[.5,.4,.4,brassM],[1.1,.12,.7,ironM]])add(new T.BoxGeometry(w,hh,.05),m,ng,x,2.35,D-.12,false);
   add(new T.CylinderGeometry(.42,.42,1.0,12),copperM,ng,v?1.9:-1.9,.7,.8,false);add(RB(.5,.26,.3,.04,1),ironM,ng,v?-.3:.4,1.19,1.2,false);add(new T.TorusGeometry(.22,.06,6,14).rotateX(Math.PI/2),brassM,ng,v?.8:-.8,1.1,1.3,false);
   const p=W3(ng,0,3.25,D-.02);kitLamp(TAG,p.x,p.y,p.z,-n.x,-n.z,{s:1.1,wall:3.6,reach:.7});const f=W3(ng,0,.24,.9);lightPools.push([f.x,f.y,f.z,4.5,'#ffb45a'])}
  // all the new timbers are one instanced mesh of boxes (grain along the longest side)
  {const tm=new T.InstancedMesh(new T.BoxGeometry(1,1,1),beamM,TIM.length);TIM.forEach((m,k)=>tm.setMatrixAt(k,m));tm.castShadow=true;tm.receiveShadow=true;S.add(tm)}
  // ---- one beam of light falls in through the second arch of the open bay, slanting down across the road towards the oncoming riders, with dust in it
  {const bi=WIN0+31,C=at(bi,-TWo,0),t=TG[idw(bi)],nb=NL[idw(bi)],d=v3(nb.x*.8-t.x*.32,-.5,nb.z*.8-t.z*.32).normalize(),pos=[],uv=[],idx=[],Y0=1.4,Y1=7.0,run=y=>(y-.06)/-d.y;
   for(let k=0;k<5;k++){const o=(k-2)*2.1,A=v3(C.x+t.x*o,Y1,C.z+t.z*o),B=v3(C.x+t.x*o,Y0,C.z+t.z*o),q=pos.length/3;for(const [p,u,w] of[[A,1,0],[B,0,0],[B.clone().addScaledVector(d,run(Y0)),0,1],[A.clone().addScaledVector(d,run(Y1)),1,1]]){pos.push(p.x,p.y,p.z);uv.push(.2+u*.6,.16+w*.68)}idx.push(q,q+1,q+2,q,q+2,q+3)}
   const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(pos,3));bg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));bg.setIndex(idx);
   const bm=new T.Mesh(bg,new T.MeshBasicMaterial({map:softT,color:'#ffd49a',transparent:true,opacity:.17,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));bm.renderOrder=3;bm.userData.keep=true;S.add(bm);
   {const f=at(bi-4,-TWo+6.6,.07);lightPools.push([f.x,f.y,f.z,10,'#ffb45a'])}
   const dr=(()=>{let s=4177;return()=>(s=(s*16807)%2147483647)/2147483647})(),dp=[];for(let k=0;k<90;k++){const y=Y0+dr()*(Y1-Y0),p=v3(C.x+t.x*(dr()-.5)*9,y,C.z+t.z*(dr()-.5)*9).addScaledVector(d,dr()*run(y)*.92);dp.push(p.x,p.y,p.z)}
   const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(dp,3));const dmat=new T.PointsMaterial({map:softT,color:'#ffe6bc',size:.2,sizeAttenuation:true,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,fog:false});
   dmat.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=vec3(sin(uT*.31+position.z*3.1),.6*sin(uT*.23+position.x*2.3),cos(uT*.27+position.y*2.9))*.4;')};dmat.customProgramCacheKey=()=>'dust18';
   const dust=new T.Points(dg,dmat);dust.renderOrder=4;dust.userData.keep=true;S.add(dust);MECH.dust=dust}}
 // ---------- end v18 tunnel
 // v17: steam machines (Meshy, 2500 triangles) against the walls (v20.6: pushed back onto the walkway, they stuck out over the kerb) and little brass mechanics with their tool carts beside them
 {const mc=[],bm=[];for(const [di,s,kind] of[[20,-1,0],[69,1,1],[74,1,0],[104,1,1],[134,1,0],[158,-1,0],[170,1,1],[192,-1,1]]){const i=a+di,yw=yawAt(i);
   if(kind===0){const p=at(i,s*(TWo-.5),.2);mc.push([p.x,p.y,p.z,yw+Math.PI/2*s,1.4]);const q=at(i+7,s*(TWo-.45),.2);bm.push([q.x,q.y,q.z,yw+(s>0?-Math.PI/2:Math.PI/2)+.5*s,1.3])}
   else{const q=at(i,s*(TWo-.45),.2);bm.push([q.x,q.y,q.z,yw+(s>0?-Math.PI/2:Math.PI/2)-.4*s,1.45])}}
  mapAdd('clockwork_machine_m',mc,null,.5);mapAdd('brass_mechanic_m',bm,null,.55)}
 // gate: two round towers with copper roofs, a stone arch with a raised portcullis and banners
for(const [i,dir] of[[SEC.gate,1],[b+2,-1]]){const g=new T.Group();g.position.copy(at(i,0));g.rotation.y=yawAt(i);S.add(g);
  add(archGeo(2*TWo+9,TH+9.5,2*TWo-.2,6.2,TH+4.4,7.2),stoneM,g,0,0,0);for(const z of dir>0?[3.75]:[-3.75,3.75])add(archGeo(2*TWo+.9,TH+5.2,2*TWo-.2,6.2,TH+4.4,.7),stoneD,g,0,0,z);// v16: deeper gate with a darker voussoir ring at the facefor(const s of[1,-1]){add(RB(3.4,TH+9.5,5.2,.3,2),stoneM,g,s*(TWo+3.2),(TH+9.5)/2-.3,0);add(new T.ConeGeometry(2.9,3.4,4),patM,g,s*(TWo+3.2),TH+10.8,0).rotation.y=Math.PI/4}
  const port=new T.InstancedMesh(new T.BoxGeometry(.22,1.6,.22),ironM,Math.floor(2*TWo/1.2));let k2=0;for(let x=-TWo+.6;x<TWo;x+=1.2){dm.position.set(x,TH+.9,1.4*dir);dm.rotation.set(0,0,0);dm.updateMatrix();port.setMatrixAt(k2++,dm.matrix)}port.count=k2;g.add(port);
  const bulbs=glow('#ffcf6b',3);if(dir<0)for(let x=-TWo+1;x<=TWo;x+=3.4)add(new T.SphereGeometry(.28,10,8),bulbs,g,x,TH+1.9,dir*2.1,false);
  if(dir>0){
   // ---------- v18 werk: entrance of the castle workshop (reference 04)
   // The entrance takes over the architecture of the stadium gate: wedge stones with a crowned keystone, two round towers with
   // slate cones, burgundy crown banners and lanterns. Its own mark is the dark wooden sign with the copper gear (it turns with the
   // clockwork inside). The strong first timber frame stands right behind the stone arch, see the frames below.
   {const TAG='werk',O=at(i,0),tg=TG[idw(i)],nl=NL[idw(i)],Wp=(x,y,z)=>v3(O.x+nl.x*x+tg.x*z,O.y+y,O.z+nl.z*x+tg.z*z),yw=yawAt(i),fx=-tg.x,fz=-tg.z,ya=Math.atan2(fx,fz),A2=TWo-.1,b2=TH+4.4-6.2,ZF=-3.6;
    const arc=u=>{const th=Math.PI*u,x=-A2*Math.cos(th),l=Math.hypot(b2*Math.cos(th),A2*Math.sin(th))||1,nx=-b2*Math.cos(th)/l;return {p:Wp(x,6.2+b2*Math.sin(th),ZF),n:v3(nl.x*nx,A2*Math.sin(th)/l,nl.z*nx),w:v3(fx,0,fz)}};
    kitRing(arc,25,{th:1.5,gap:.05,d0:.6,d1:.5,key:{th:2.5,d0:.95},sh:true});kitRing(arc,25,{th:1.46,r0:.02,d0:.45,d1:.3,gap:0,mats:[KIT.jointM,KIT.jointM]});
    for(const sx of[-1,1])for(let q=0;q<5;q++){const wd=q%2?1.2:1.8,p=Wp(sx*(A2+wd/2-.04),-.3+q*1.3,ZF-.28);kitBlock(p.x,p.y,p.z,wd,1.24,.7,yw,q%2?stoneM:stoneW)}
    for(let q=-6;q<=6;q++){const p=Wp(q*2.45,TH+9.5,ZF+.55);kitBlock(p.x,p.y,p.z,1.3,.95,.9,yw,stoneM)}                 // merlons on the gate wall
    {const p=Wp(0,13.45,ZF-1.25),c=add(crownGeo().scale(2.1,2.1,1.6),aGoldM,S,p.x,p.y,p.z,false);c.rotation.y=ya;kitLit(TAG,p.x+fx*.4,p.y,p.z+fz*.4,fx,0,fz,6,'#ffcf8a',.3)}
    for(const sx of[-1,1]){const r=4.3,c=Wp(sx*(TWo+6.4),0,-1.7),dir=a=>[Math.sin(a),Math.cos(a)];kitTower(c.x,c.z,-.3,{r,h:17.4,win:[ya+sx*.32,ya-sx*.85]});FREE.push([c.x,c.z,r+1.5]);
      const [bx,bz]=dir(ya-sx*.2);KIT.bans.push([c.x+bx*(r+.32),10.6,c.z+bz*(r+.32),ya-sx*.2,1]);
      const [lx,lz]=dir(ya+sx*.98);kitLamp(TAG,c.x+lx*r,5.7,c.z+lz*r,lx,lz,{s:1.5,pool:[.07,10],wall:5});
      kitIvyTower(TAG,c.x,c.z,r*1.02,ya-sx*.75,ya-sx*2.2,-.2,10,190);
      for(const [dx,dz,rr,n] of[[sx*(TWo+12.4),-3.6,1.4,14],[sx*(TWo+3.4),-7.2,1.1,10],[sx*(TWo+10.2),-6.4,1.0,9]]){const p=Wp(dx,0,dz);kitFlowers(TAG,p.x,-.1,p.z,rr,n)}
      const lp=at(i-8,sx*(W+KB-1));lightPools.push([lp.x,EL[idw(i)]+.06,lp.z,11,'#ffb45a'])}
    // the sign: dark boards in iron straps, gold letters; above it the copper gear
    {const sT=canvasTex(1024,176,(q,w,h)=>{q.fillStyle='#3b291c';q.fillRect(0,0,w,h);for(let y=0;y<h;y+=44){q.fillStyle='rgba(20,12,6,.55)';q.fillRect(0,y,w,3);for(let k=0;k<26;k++){q.strokeStyle=`rgba(${k%2?92:24},${k%2?62:14},${k%2?38:8},.22)`;q.lineWidth=1.5;q.beginPath();const yy=y+6+((k*37)%34);q.moveTo(0,yy);q.bezierCurveTo(w*.3,yy+4,w*.6,yy-4,w,yy+2);q.stroke()}}
       q.strokeStyle='#a8742e';q.lineWidth=7;q.strokeRect(9,9,w-18,h-18);let fs=128;q.textAlign='center';q.textBaseline='middle';do{q.font='bold '+fs+'px '+FONT;fs-=4}while(q.measureText('BURGWERKSTATT').width>w-110&&fs>40);
       q.fillStyle='rgba(12,7,3,.85)';q.fillText('BURGWERKSTATT',w/2+4,h/2+10);const gr=q.createLinearGradient(0,h*.2,0,h*.85);gr.addColorStop(0,'#fff2bd');gr.addColorStop(.5,'#f4c24f');gr.addColorStop(1,'#c98a24');q.fillStyle=gr;q.fillText('BURGWERKSTATT',w/2,h/2+5);
       q.strokeStyle='rgba(90,52,10,.9)';q.lineWidth=2.5;q.strokeText('BURGWERKSTATT',w/2,h/2+5)});sT.wrapS=sT.wrapT=T.ClampToEdgeWrapping;
     const p=Wp(0,16.3,ZF-.55),g2=new T.Group();g2.position.copy(p);g2.rotation.y=ya;S.add(g2);
     add(new T.BoxGeometry(22.2,3.9,.5),KIT.dwoodM,g2,0,0,0);add(new T.PlaneGeometry(21.5,3.7),mat('#fff',{map:sT,emissive:'#ffffff',emissiveMap:sT,emissiveIntensity:.45,roughness:.7}),g2,0,0,.265,false);
     for(const x of[-11.25,-3.75,3.75,11.25])add(new T.BoxGeometry(.34,4.2,.64),ironM,g2,x,0,0,false);
     const gw=kitGear(2.2,12,copperM);gw.position.copy(Wp(0,19.3,ZF-.25));gw.rotation.y=ya;S.add(gw);MECH.more.push([gw,.35]);
     kitLit(TAG,p.x+fx*.5,16.3,p.z+fz*.5,fx,0,fz,16,'#ffcf8a',.2)}}
   // ---------- end v18 werk
  }}}
// rider-sized track residents get their models in the game section (mechanical castle guards with a tool cart)

// bell tower over the bridge: two stone towers, an oak yoke, a big copper bell in an open pendulum frame
const BELLG=new T.Group();
{const i=SEC.bellI,g=new T.Group();g.position.copy(at(i,0));g.rotation.y=yawAt(i);S.add(g);const ox=EDGE.tow;
 for(const s of[1,-1]){add(RB(4.2,BELL.piv+6,4.2,.3,2),stoneM,g,s*ox,(BELL.piv+6)/2-1.6,0);add(new T.ConeGeometry(3.9,6.5,4),patM,g,s*ox,BELL.piv+7.6,0).rotation.y=Math.PI/4}
 {const fM=mat('#fff',{map:canvasTex(128,64,(q,w,h)=>{q.fillStyle='#1b2a4a';q.fillRect(0,0,w,h);q.fillStyle='#ffd23a';q.fillRect(0,h*.4,w,h*.2);q.beginPath();q.moveTo(w*.3,h*.72);q.lineTo(w*.34,h*.28);q.lineTo(w*.42,h*.5);q.lineTo(w*.5,h*.22);q.lineTo(w*.58,h*.5);q.lineTo(w*.66,h*.28);q.lineTo(w*.7,h*.72);q.closePath();q.fill()}),side:T.DoubleSide,roughness:.7});
  fM.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=sin(uT*5.5-uv.x*7.)*.38*uv.x;transformed.y+=sin(uT*3.1-uv.x*5.)*.12*uv.x;')};fM.customProgramCacheKey=()=>'flag16';
  for(const s of[1,-1]){const top=BELL.piv+10.6;add(new T.CylinderGeometry(.09,.09,3.6,6),ironM,g,s*ox,top+1.6,0);add(new T.SphereGeometry(.2,10,8),glow('#ffd23a',1.2),g,s*ox,top+3.45,0,false);const f=add(new T.PlaneGeometry(4.2,2.4,10,2).translate(2.1,0,0),fM,g,s*ox+.08,top+2.4,0,false);f.rotation.y=s>0?0:Math.PI}}
 add(archGeo(2*ox-4,BELL.piv+5.2,2*ox-5.2,BELL.piv-6,BELL.piv+1.6,3.4,BELL.piv-7),stoneM,g,0,0,0);add(new T.ConeGeometry(4.2,4.4,4),patM,g,0,BELL.piv+7.2,0).rotation.y=Math.PI/4;
 add(new T.BoxGeometry(2*ox,1.1,1.3),woodM,g,0,BELL.piv+.6,0);
 const piv=new T.Group();piv.position.set(BELL.c,BELL.piv,0);g.add(piv);BELLG.userData.piv=piv;
 const bellM=mat('#c98745',{metalness:.85,roughness:.3});
 const prof=[[0,0],[2.15,0],[2.25,.25],[2.05,.6],[1.6,1.4],[1.35,2.4],[1.2,3.2],[.9,3.6],[.0,3.7]].map(([x,y])=>new T.Vector2(x,y));
 const bellBody=add(new T.LatheGeometry(prof,28),bellM,piv,0,-BELL.len-.2,0);bellBody.scale.setScalar(BELL.vs);bellBody.material.side=T.DoubleSide;bellBody.userData.nomerge=true;
 // v18: the dark clapper hangs in the bell on its own joint and follows the swing a little late (render)
 {const cl=new T.Group();cl.position.set(0,-BELL.len+3.3,0);cl.userData.keep=true;piv.add(cl);add(new T.CylinderGeometry(.1,.13,2.9,6),KIT.clapM,cl,0,-1.45,0,false);add(new T.SphereGeometry(.56,12,10),KIT.clapM,cl,0,-3.1,0,false);BELL.clap=cl}
 add(new T.CylinderGeometry(.15,.15,BELL.len-3.4,8),ironM,piv,0,-(BELL.len-3.4)/2,0);add(new T.BoxGeometry(1.5,.8,1.1),ironM,piv,0,-.55,0,false);add(new T.BoxGeometry(1.9,.5,1.3),ironM,piv,0,-(BELL.len-3.6),0,false);
 BELLG.userData.g=g;BELLG.userData.body=bellBody;
 bellBody.castShadow=false;
 // ---------- v18 glocke: bell arch (reference 07)
 // The bell arch after the reference: wedge stones with a crowned keystone on both faces of the arch, lit windows, crown banners and
 // lanterns on the two slender towers, the oak beam in iron bearings, a gear with a chain that is led down the side of the left
 // tower into a small lit workshop bay under it. Position, swing and hit area of the bell are untouched (BELL, bellTick, step).
 {const TAG='bell',O=at(i,0),tg=TG[idw(i)],nl=NL[idw(i)],y0=EL[idw(i)],Wp=(x,y,z)=>v3(O.x+nl.x*x+tg.x*z,y0+y,O.z+nl.z*x+tg.z*z),yw=yawAt(i),ya=Math.atan2(-tg.x,-tg.z),A3=ox-2.6,hS=BELL.piv-6,b3=7.6;
  const arc=(z,sg)=>u=>{const th=Math.PI*u,x=-A3*Math.cos(th),l=Math.hypot(b3*Math.cos(th),A3*Math.sin(th))||1,nx=-b3*Math.cos(th)/l;return {p:Wp(x,hS+b3*Math.sin(th),z),n:v3(nl.x*nx,A3*Math.sin(th)/l,nl.z*nx),w:v3(tg.x*sg,0,tg.z*sg)}};
  for(const sg of[-1,1]){kitRing(arc(sg*1.7,sg),23,{th:1.25,gap:.05,d0:.42,d1:.3,key:sg<0?{th:2.1,d0:.7}:null,sh:sg<0});kitRing(arc(sg*1.7,sg),23,{th:1.2,r0:.02,d0:.3,d1:.2,gap:0,mats:[KIT.jointM,KIT.jointM]})}
  {const p=Wp(0,hS+b3+1.05,-2.65),c=add(crownGeo().scale(1.9,1.9,1.4),aGoldM,S,p.x,p.y,p.z,false);c.rotation.y=ya}
  for(const s of[1,-1]){for(const y of[6.2,13.2]){const w=add(KIT.winG,KIT.winM,g,s*ox,y,-2.13,false);w.rotation.y=Math.PI}
    const bp=Wp(s*ox,9.6,-2.3);KIT.bans.push([bp.x,bp.y,bp.z,ya,.95]);
    const lp=Wp(s*(ox-2.15),3.4,-1.2);kitLamp(TAG,lp.x,lp.y,lp.z,-nl.x*s,-nl.z*s,{s:1.3,pool:[y0+.06,9],wall:4});
    // stone brackets carry the towers on the outside of the bridge; under the left one they frame the workshop bay
    {const p=Wp(s*(ox+.2),-2.5,0);kitBlock(p.x,p.y,p.z,3.5,.95,3.7,yw,stoneD)}
    {const p=Wp(s*(ox-.5),-5.1,0);kitBlock(p.x,p.y,p.z,2.2,.9,2.9,yw,stoneW)}}
  // the bay under the left tower: the chain disappears into its roof, a lamp burns inside
  {const p=Wp(ox+.15,-4.25,0);kitBlock(p.x,p.y,p.z,3.3,1.8,3.3,yw,stoneM);for(const dz of[-1.67,1.67]){const q=Wp(ox+.15,-3.35,dz),w=add(new T.PlaneGeometry(1.0,1.25),KIT.winM,S,q.x,q.y,q.z,false);w.rotation.y=dz<0?ya:ya+Math.PI}
   {const q=Wp(ox+1.82,-3.35,0),w=add(new T.PlaneGeometry(1.0,1.25),KIT.winM,S,q.x,q.y,q.z,false);w.rotation.y=Math.atan2(nl.x,nl.z);kitLit(TAG,q.x+nl.x*.3,q.y,q.z+nl.z*.3,nl.x,0,nl.z,5,'#ffb866',.4)}}
  // oak beam: iron shoes where it enters the towers, the bearing of the bell with its brass axle
  for(const s of[1,-1]){add(new T.BoxGeometry(1.1,1.75,1.95),ironM,g,s*(ox-2.55),BELL.piv+.6,0,false);add(new T.BoxGeometry(.3,1.35,1.5),ironM,g,s*(ox-5.4),BELL.piv+.6,0,false)}
  for(const dx of[-.95,.95])add(new T.BoxGeometry(.42,2.1,1.7),ironM,g,BELL.c+dx,BELL.piv+.2,0,false);
  add(new T.CylinderGeometry(.3,.3,2.7,12).rotateX(Math.PI/2),KIT.brassM,g,BELL.c,BELL.piv,0,false);add(new T.BoxGeometry(2.4,.3,1.7),ironM,g,BELL.c,BELL.piv+1.28,0,false);
  // gear on the left tower (it advances with the clockwork, one notch before every swing) and the chain: up to the beam, down the tower
  {const gw=kitGear(1.5,12,copperM);gw.position.copy(Wp(ox-.1,11.6,-2.36));gw.rotation.y=ya;S.add(gw);MECH.more.push([gw,.8]);
   const g2=kitGear(.72,8,KIT.brassM);g2.position.copy(Wp(ox-2.15,12.6,-2.36));g2.rotation.y=ya;S.add(g2);MECH.more.push([g2,-1.67]);
   add(new T.CylinderGeometry(.16,.16,.6,8).rotateX(Math.PI/2),ironM,g,ox-.1,11.6,-2.2,false);
   kitChain(Wp(ox-1.3,12.5,-2.42),Wp(ox-3.1,BELL.piv+.1,-.7));kitChain(Wp(ox+1.45,11.4,-2.42),Wp(ox+1.45,-1.2,-2.42));kitChain(Wp(ox+1.45,-1.2,-2.42),Wp(ox+1.2,-2.5,-1.6));
   for(const y of[7.4,2.6]){const p=Wp(ox+1.45,y,-2.3),e=add(new T.TorusGeometry(.2,.05,5,10),ironM,S,p.x,p.y,p.z,false);e.rotation.set(Math.PI/2,0,0)}}}
 // ---------- end v18 glocke
 // copper bands on the towers
 for(const s of[1,-1])for(const y of[4,10])add(new T.BoxGeometry(4.4,.35,4.4),copperM,g,s*ox,y,0,false)}
// ---------- v18 mauer: left outer wall before the right-hand bend (reference 06)
// A long castle wall on the left behind the trees: strong buttresses that get slimmer towards the top, a wall walk with merlons,
// a recessed oak side gate with two lanterns and a crown banner, ivy at some pier feet, a round tower at each end. The real sun
// stands behind this wall, so its evening light is painted: the road side glows warm by itself (sunM), the buttress fronts a
// little more (sunHiM), and each buttress lays a dark slanted shadow on the wall behind it (flat patches, one mesh).
{const TAG='mauer',I0=1003,I1=1165,OFF=31,H=10.2,TH2=2.6,pt=(i,o,y)=>{const k=idw(Math.round(i)),p=P[k],n=NL[k];return v3(p.x+n.x*o,y,p.z+n.z*o)},pos=[[],[],[]],ix=[[],[],[]];let rows=0;
 // wall: road side, walk on top, back (heights are absolute: the road climbs here, the wall stands on the lawn)
 for(let i=I0;i<=I1;i+=3){const a=pt(i,OFF,-.3),b=pt(i,OFF,H),c=pt(i,OFF+TH2,H),d=pt(i,OFF+TH2,-.3);pos[0].push(a.x,a.y,a.z,b.x,b.y,b.z);pos[1].push(b.x,b.y,b.z,c.x,c.y,c.z);pos[2].push(c.x,c.y,c.z,d.x,d.y,d.z);
   if(rows){const q=rows*2-2;for(const L of ix)L.push(q,q+1,q+2,q+2,q+1,q+3)}rows++;FREE.push([a.x+(d.x-a.x)*.5,a.z+(d.z-a.z)*.5,3.4])}
 [KIT.sunM,stoneD,stoneD].forEach((m,k)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos[k],3));g.setIndex(ix[k]);g.computeVertexNormals();const me=new T.Mesh(g,m);me.castShadow=false;me.receiveShadow=true;me.userData.keep=true;S.add(me)});
 // merlons along the road side of the walk, a low back parapet
 for(let i=I0+1;i<I1;i+=4){const p=pt(i,OFF+.42,H),yw=yawAt(i);kitBlock(p.x,p.y,p.z,.84,1.15,1.5,yw,KIT.sunM)}
 // buttresses and their painted shadows; the side gate sits between two of them
 const GATE=1088,shade=[],quad=(a,b,c,d)=>shade.push(a,b,c,a,c,d);
 for(let ib=I0+8,n=0;ib<I1-4;ib+=14,n++){const w=1.5,f=(di,o,y)=>pt(ib+di,o,y),top=H-1.9;
   add(kitHexa([f(-w,OFF+.1,-.3),f(w,OFF+.1,-.3),f(w,OFF-2.5,-.3),f(-w,OFF-2.5,-.3),f(-w,OFF+.1,top),f(w,OFF+.1,top),f(w,OFF-.85,top),f(-w,OFF-.85,top)]),n%2?KIT.sunHiM:KIT.sunHi2M,S,0,0,0,false);
   add(kitHexa([f(-w-.12,OFF+.1,top),f(w+.12,OFF+.1,top),f(w+.12,OFF-1.0,top),f(-w-.12,OFF-1.0,top),f(-w-.12,OFF+.1,top+.75),f(w+.12,OFF+.1,top+.75),f(w+.12,OFF-.2,top+.75),f(-w-.12,OFF-.2,top+.75)]),stoneW,S,0,0,0,false);
   {const p=f(0,OFF-1.3,-.3);kitBlock(p.x,p.y,p.z,2.3,.9,2.9,yawAt(ib),stoneD)}
   // shadow: on the far side of the pier (driving direction), long at the foot where the pier is deep, short at the top
   quad(f(w,OFF-.04,-.2),f(w+6.2,OFF-.04,-.2),f(w+2.4,OFF-.04,top+.4),f(w,OFF-.04,top+.4));quad(f(w+.02,OFF,-.2),f(w+.02,OFF-2.5,-.2),f(w+.02,OFF-.85,top),f(w+.02,OFF,top));
   if(n%3===1&&Math.abs(ib-GATE)>10){const p=f(-w-.3,OFF-1.2,0),nn=NL[idw(ib)];kitIvyWall(TAG,p.x,p.z,-nn.x,-nn.z,-.2,3.4,5.2,120);kitIvyWall(TAG,f(-w-1.6,OFF-.1,0).x,f(-w-1.6,OFF-.1,0).z,-nn.x,-nn.z,-.2,3,3.6,70)}}
 // the side gate: a porch with a round-topped niche, the oak door deep inside it
 {const k=idw(GATE),nn=NL[k],tg=TG[k],c=pt(GATE,OFF-.75,0),yw=Math.atan2(-nn.x,-nn.z),g=new T.Group();g.position.set(c.x,-.3,c.z);g.rotation.y=yw;S.add(g);
  add(archGeo(8.2,8.4,4.6,3.3,5.7,1.9,0),KIT.sunHiM,g,0,0,0,false);add(new T.BoxGeometry(9,.7,2.5),stoneW,g,0,8.6,-.05,false);for(const x of[-3.6,-1.8,0,1.8,3.6])add(new T.BoxGeometry(.95,.8,.9),KIT.sunHiM,g,x,9.35,.7,false);
  const dT=canvasTex(256,320,(q,w,h)=>{q.fillStyle='#2c1c11';q.fillRect(0,0,w,h);for(let x=0;x<w;x+=32){const gr=q.createLinearGradient(x,0,x+32,0);gr.addColorStop(0,'#1e120a');gr.addColorStop(.12,'#4a2f1b');gr.addColorStop(.5,'#573822');gr.addColorStop(.9,'#40281a');gr.addColorStop(1,'#1e120a');q.fillStyle=gr;q.fillRect(x,0,32,h)}
     q.fillStyle='#17181c';for(const y of[h*.2,h*.55,h*.86]){q.fillRect(0,y-9,w,18);for(let x=14;x<w;x+=32){q.beginPath();q.arc(x,y,4.5,0,7);q.fillStyle='#5a5d66';q.fill();q.fillStyle='#17181c'}}
     q.fillRect(w/2-3,0,6,h);q.strokeStyle='#8a8d96';q.lineWidth=5;for(const x of[w/2-26,w/2+26]){q.beginPath();q.arc(x,h*.6,13,0,7);q.stroke()}});dT.wrapS=dT.wrapT=T.ClampToEdgeWrapping;
  add(new T.PlaneGeometry(4.8,6),mat('#fff',{map:dT,roughness:.8,emissive:'#ffffff',emissiveMap:dT,emissiveIntensity:.22}),g,0,3,-.62,false);
  const out=v3(-nn.x,0,-nn.z);for(const sx of[-1,1]){const p=c.clone().addScaledVector(tg,sx*3.25).addScaledVector(out,.98);kitLamp(TAG,p.x,3.9,p.z,out.x,out.z,{s:1.35,pool:[-.18,8],wall:4.4})}
  {const p=c.clone().addScaledVector(out,1.15);KIT.bans.push([p.x,6.9,p.z,yw,.72]);kitLit(TAG,p.x,3,p.z,out.x,0,out.z,7,'#ffb866',.35)}
  for(const sx of[-1,1]){const p=c.clone().addScaledVector(tg,sx*5.6).addScaledVector(out,1.4);kitFlowers(TAG,p.x,-.2,p.z,1.1,10)}}
 // trees in front of the wall (the Meshy oaks and firs of the park): two frame the side gate, so it shows between the trunks in passing
 KIT.treesL=[[1018,25,.7,0],[1040,24.5,.78,0],[1058,25.5,.72,1],[1101,24,.74,0],[1117,24.5,.74,0],[1138,25,.78,0],[1154,24,.72,1]];
 for(let i=I0-6;i<=I1+6;i+=8){const p=at(i,24);FREE.push([p.x,p.z,8])}   // the strip between road and wall belongs to these trees alone
 // round towers close the wall at both ends
 for(const i of[I0-2,I1+2]){const p=pt(i,OFF+1.3,0);kitTower(p.x,p.z,-.3,{r:3.7,h:13.2,roof:7.4,win:[Math.atan2(-NL[idw(i)].x,-NL[idw(i)].z)],winY:[.62],merl:9,sh:false});FREE.push([p.x,p.z,5.5])}
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(shade.flatMap(p=>[p.x,p.y,p.z]),3));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#1c1528',transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.renderOrder=2;m.userData.keep=true;S.add(m)}}
// ---------- end v18 mauer
// every lantern gets a soft warm halo (points with the soft disc texture: one draw call for all of them)
kitFlush();
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(GLOWP,3));const pm=new T.PointsMaterial({map:softT,color:'#ffc27a',size:3.4,sizeAttenuation:true,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});
 const pts=new T.Points(g,pm);pts.frustumCulled=false;pts.renderOrder=3;S.add(pts)}
// soft light islands (floodlights, workshop lamps): additive discs on the asphalt
{const geos=[];for(const [x,y,z,s] of lightPools){const g=new T.PlaneGeometry(s,s);g.rotateX(-Math.PI/2);g.translate(x,y,z);geos.push(g)}
 const cool=[],warm=[];lightPools.forEach((l,k)=>(l[4]==='#ffb45a'?warm:cool).push(geos[k]));
 for(const [list,c,o] of[[cool,'#9fb8ff',.32],[warm,'#ffb45a',.55]])if(list.length){const m=new T.Mesh(mergeGeometries(list),new T.MeshBasicMaterial({map:softT,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.renderOrder=2;S.add(m)}}

// the castle: perimeter wall with towers, a big keep in the infield, far hills in the dusk
const CX=-40,CZ=30;
{const RW=360,segN=36,wallG=new T.InstancedMesh(new T.BoxGeometry(1,1,1),stoneD,segN),merl=new T.InstancedMesh(new T.BoxGeometry(1.4,1.3,1.2),stoneM,segN*14);let m=0;
 for(let k=0;k<segN;k++){const a0=k/segN*Math.PI*2,a1=(k+1)/segN*Math.PI*2,x0=CX+Math.cos(a0)*RW,z0=CZ+Math.sin(a0)*RW*.85,x1=CX+Math.cos(a1)*RW,z1=CZ+Math.sin(a1)*RW*.85,len=Math.hypot(x1-x0,z1-z0),yw=Math.atan2(x1-x0,z1-z0);
  dm.position.set((x0+x1)/2,9,(z0+z1)/2);dm.rotation.set(0,yw,0);dm.scale.set(4,18.5,len+.5);dm.updateMatrix();wallG.setMatrixAt(k,dm.matrix);
  for(let q=0;q<14;q++){const f=(q+.5)/14;dm.position.set(x0+(x1-x0)*f,18.6,z0+(z1-z0)*f);dm.scale.set(1,1,1);dm.updateMatrix();merl.setMatrixAt(m++,dm.matrix)}}
 dm.scale.set(1,1,1);S.add(wallG,merl);
 // keep: a tall square tower with lit windows, seen from most of the lap
 const KX=-118,KZ=40,g=new T.Group();g.position.set(KX,0,KZ);S.add(g);CASTLE.keep=g;FREE.push([KX,KZ,20]);
 add(new T.BoxGeometry(18,40,18),stoneM,g,0,20,0);add(new T.ConeGeometry(15,14,4),patM,g,0,47,0).rotation.y=Math.PI/4;
 const winM=glow('#ffc070',1.8);for(let y=8;y<38;y+=7)for(const [x,z,ry] of[[0,9.05,0],[9.05,0,Math.PI/2],[0,-9.05,0],[-9.05,0,Math.PI/2]])for(const o of[-4,4]){const w=add(new T.PlaneGeometry(1.6,2.6),winM,g,x+(z?o:0),y,z+(x?o:0),false);w.rotation.y=ry}
 for(const [x,z] of[[9,9],[-9,9],[9,-9],[-9,-9]]){add(new T.CylinderGeometry(2.2,2.2,44,10),stoneM,g,x,22,z);add(new T.ConeGeometry(2.8,5,10),patM,g,x,46.5,z,false)}
 const fl=add(new T.PlaneGeometry(6,3.6),mat('#c9473d',{side:T.DoubleSide,emissive:'#5a1010',emissiveIntensity:.4}),g,3,60,0,false);add(new T.CylinderGeometry(.15,.15,8,6),ironM,g,0,57,0);KEEPFLAG.push(fl)}
{const hl=add(new T.SphereGeometry(400,32,6,0,6.283,0,.24),grassM,S,-46,-390,400,false);hl.scale.set(1.35,1,.95);FREE.push([-46,400,125])}
// far hills: dark, layered silhouettes
{const hm=[mat('#3f4f6e',{roughness:1}),mat('#4d5c78',{roughness:1}),mat('#36435e',{roughness:1})];for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=760+rnd()*120,h=add(new T.SphereGeometry(110+rnd()*70,20,12),hm[i%3],S,CX+Math.cos(a)*r,-30,CZ+Math.sin(a)*r,false);h.scale.y=.45+rnd()*.35}}

// v17: a paler second ring of hills far behind (no fog: it is the haze), so the landscape has three depths
{const gs=[],cc=[new T.Color('#b99bc6'),new T.Color('#c9a6c4')];for(let i=0;i<20;i++){const a=i/20*Math.PI*2+.13,r=1080+rnd4()*90,q=new T.SphereGeometry(150+rnd4()*110,14,8,0,6.283,0,1.7);q.scale(1.5,.4+rnd4()*.45,1);q.translate(CX+Math.cos(a)*r,-40,CZ+Math.sin(a)*r);
  const n=q.attributes.position.count,ca=new Float32Array(n*3);for(let k=0;k<n;k++){ca[k*3]=cc[i%2].r;ca[k*3+1]=cc[i%2].g;ca[k*3+2]=cc[i%2].b}q.setAttribute('color',new T.BufferAttribute(ca,3));gs.push(q)}
 const hm=new T.Mesh(mergeGeometries(gs),new T.MeshBasicMaterial({vertexColors:true,fog:false}));hm.frustumCulled=false;S.add(hm);MAPM.hills=hm}
// castle skyline (v17): groups of Meshy towers, curtain walls and a gatehouse around the course, so every view has the castle
// behind it. Each group is its own instanced draw per model (culled when out of view); reduced models, no shadows.
{const GR=[];
 const castle=(cx,cz,rot,sc,keep=true)=>{const c=Math.cos(rot),s=Math.sin(rot),W2=(x,z)=>[cx+(x*c+z*s)*sc,cz+(-x*s+z*c)*sc],g={tw:[],wl:[],gt:[]};GR.push(g);
   const tower=(x,z,hh)=>{const [X,Z]=W2(x,z);g.tw.push([X,-.4,Z,rot+x*.7+z,hh*sc/20])};
   const wall=(x0,z0,x1,z1)=>{const len=Math.hypot(x1-x0,z1-z0)*sc,n=Math.max(1,Math.round(len/28)),yw=rot+Math.atan2(-(z1-z0),x1-x0);
     for(let k=0;k<n;k++){const f=(k+.5)/n,[X,Z]=W2(x0+(x1-x0)*f,z0+(z1-z0)*f);g.wl.push([X,-.4,Z,yw,len/n/9.7,3.1*sc,2.6*sc])}};
   // the gatehouse stands in the side that faces the course
   const vx=CX-cx,vz=CZ-cz,lx=vx*c-vz*s,lz=vx*s+vz*c,alongX=Math.abs(lz)>Math.abs(lx),sg=Math.sign(alongX?lz:lx)||1;
   {const [X,Z]=W2(alongX?0:sg*22,alongX?sg*15:0);g.gt.push([X,-.4,Z,rot+(alongX?(sg>0?0:Math.PI):sg*Math.PI/2),2.05*sc])}
   for(const [x0,z0,x1,z1,ax,sd] of[[-22,-15,22,-15,1,-1],[22,-15,22,15,0,1],[22,15,-22,15,1,1],[-22,15,-22,-15,0,-1]]){
     if(!!ax===alongX&&sd===sg){if(ax){wall(x0,z0,x0+(x1-x0)*.19,z0);wall(x1-(x1-x0)*.19,z1,x1,z1)}}else wall(x0,z0,x1,z1)}
   if(keep){tower(0,0,52);tower(7,-6,36)}
   tower(-22,-15,33);tower(22,-15,30);tower(-22,15,27);tower(22,15,37);FREE.push([cx,cz,34*sc])};
 castle(-205,262,-.5,1.3);castle(-268,14,1.2,1.35);castle(212,42,-.9,1.3);castle(-16,-252,.4,1.45);castle(158,214,.9,1.1);castle(150,-175,2.2,1.15);
 FREE.push([-118,40,34]);
 mapAdd('castle_tower_m',GR.map(g=>g.tw));mapAdd('castle_wall_m',GR.map(g=>g.wl));mapAdd('castle_gatehouse_m',GR.map(g=>g.gt));
 mapAdd('castle_tower',NEART);
 // far towers on the outer wall and a few lone ones in the park
 const far=[];for(let k=0;k<8;k++){const a=k/8*Math.PI*2+.2;far.push([CX+Math.cos(a)*360,-.4,CZ+Math.sin(a)*360*.85,a,2.7])}
 for(const [x,z,r,hh] of[[-150,-80,6,26],[-160,120,7,30],[230,-120,6,24],[240,150,7,28],[60,-200,6,22],[90,260,7,26]])if(freeOk(x,z,10)){far.push([x,-.4,z,x,hh/20*1.55]);FREE.push([x,z,r+3])}
 mapAdd('castle_tower_f',far)}
// trees: round leafy crowns in the courtyard gardens and along the outer edges (they sell the speed)
const leafT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#3a7a26';g.fillRect(0,0,w,h);for(let i=0;i<1100;i++){const x=rnd()*w,y=rnd()*h,r=5+rnd()*10;const gr=g.createRadialGradient(x-r*.3,y-r*.4,1,x,y,r);gr.addColorStop(0,'#9cd24e');gr.addColorStop(.55,'#4f9028');gr.addColorStop(1,'rgba(30,78,20,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
const leafM=rim(mat('#fff',{map:leafT,roughness:.85,envMapIntensity:.4}),'#ffd9a8',.22);
const barkM=mat('#6e4c30',{roughness:.85});
const treeSpots=[];
// v16: own Blender trees (3 kinds) and bushes (2 kinds), vertex-coloured, solid crowns (nothing flickers in the distance),
// one instanced draw per kind, wind sways from the height up with a phase from each plant's position (never in step)
const VEG={old:[],bush:null,files:['tree_a','tree_b','tree_c','bush_a','bush_b'],geo:{},uT:{value:0}};
function vegMat(amp){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,envMapIntensity:.35});m.onBeforeCompile=s=>{s.uniforms.uT=VEG.uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 ip=instanceMatrix[3];float ph=uT*1.6+ip.x*.13+ip.z*.11;float wv=max(0.,position.y-1.5)*'+amp+';transformed.x+=sin(ph)*wv;transformed.z+=cos(ph*.83)*wv*.6;\n#endif')};m.customProgramCacheKey=()=>'veg'+amp;return m}
function vegBuild(){if(VEG.done||VEG.files.some(f=>!VEG.geo[f]))return;VEG.done=true;const tm=vegMat('.022'),bm=vegMat('.05');
  const trees=[0,1,2].map(v=>new T.InstancedMesh(VEG.geo[VEG.files[v]],tm,treeSpots.length)),cnt=[0,0,0];
  treeSpots.forEach(([x,z,s],k)=>{const v=k%3;dm.rotation.set(0,(k*2.399)%6.283,0);dm.position.set(x,-.1,z);dm.scale.setScalar(s*1.3);dm.updateMatrix();trees[v].setMatrixAt(cnt[v]++,dm.matrix)});
  trees.forEach((m,v)=>{m.count=cnt[v];m.receiveShadow=true;S.add(m)});
  const bu=[3,4].map(v=>new T.InstancedMesh(VEG.geo[VEG.files[v]],bm,VEG.bush.length)),bc=[0,0];
  VEG.bush.forEach((mx,k)=>{const v=k%2;dm.matrix.copy(mx).decompose(dm.position,dm.quaternion,dm.scale);dm.position.y-=dm.scale.y*.75;dm.rotation.set(0,k*1.7,0);dm.scale.multiplyScalar(.85);dm.updateMatrix();bu[v].setMatrixAt(bc[v]++,dm.matrix)});
  bu.forEach((m,v)=>{m.count=bc[v];m.castShadow=true;S.add(m)});dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
  VEG.old.forEach(o=>{S.remove(o);o.dispose&&o.dispose()});VEG.meshes=[...trees,...bu]}
// ---------- v18 garten: castle garden in the infield of the first right-hand bend (reference 02)
// Behind the low stone border of the inner side: blossoms, ferns and grasses in front, loose bushes with lawn between them, one big
// deciduous tree with a forked trunk, smaller deciduous trees and darker firs behind. The plants are the CC0 "Ultimate Stylized Nature"
// models by Quaternius (tools/garden.py -> garden.glb, garden_atlas.webp, garden_bark.jpg). A few kinds, varied in size, turn and tint.
// Four pieces along the bend; each piece is ONE mesh (bark, leaf cards and ground plants share material and atlas) plus a lighter far
// mesh with the trees only. The wind is a sway in the vertex shader: outer twigs, fern tips and grasses, every plant with its own start.
const GARD={i0:268,i1:702,poly:[],list:[],pieces:[],near:125,fade:{value:new T.Vector2(88,116)},bark:{value:null},sun:{value:v3(0,1,0)},src:null,
  tick(){const p=cam.position;for(const c of this.pieces){const d=Math.hypot(p.x-c.x,p.z-c.z)-c.r,n=d<this.near;if(c.near.visible!==n){c.near.visible=n;c.far.visible=!n;if(c.bed)c.bed.visible=n;if(c.sh)c.sh.visible=n}}}};
for(let i=GARD.i0;i<=GARD.i1;i+=6){const p=at(i,-(WALL+1.2));GARD.poly.push(p.x,p.z)}
const inGarden=(x,z)=>{const q=GARD.poly,n=q.length/2;let c=false;for(let a=0,b=n-1;a<n;b=a++){const xa=q[a*2],za=q[a*2+1],xb=q[b*2],zb=q[b*2+1];if((za>z)!==(zb>z)&&x<(xb-xa)*(z-za)/(zb-za)+xa)c=!c}return c};
// the bed behind the border is raised (the stone border holds it), so blossoms and ferns stand at the height of its top
const gBed=(i,d)=>.68*sm(Math.min(i-GARD.i0,GARD.i1-i)/16)*(1-sm((d-1.9)/2.6));
{const gr=(()=>{let s=20260;return()=>(s=(s*16807)%2147483647)/2147483647})();
 // place: index along the bend, depth behind the border, size; colours are multiplied onto the atlas (see gardenBuild)
 const put=(k,i,d,s,o={})=>{const j=idw(Math.round(i)),p=at(j,-(WALL+1.5+d)),t=TG[j],al=o.al||0;GARD.list.push({k,i:j,x:p.x+t.x*al,z:p.z+t.z*al,y:gBed(j,d),s,sy:o.sy||1,yaw:o.yaw===undefined?gr()*6.283:o.yaw,c:o.c||null,f:o.f||null,ph:gr()*6.283,v:.92+gr()*.16})};
 // trees: [index, depth, kind, size, leaf colour]
 const C0='#5a9a2c',C1='#64a332',C2='#4c8c30',C3='#7aa636',C4='#6fae36';
 for(const [i,d,k,s,c] of[[286,10,'oaks',2.7,C1],[300,20,'fir',1.9],[318,11,'maple',2.5,C3],[334,24,'firb',2.4],[352,10,'oakb',1.6,C2],[368,19,'oaks',2.9,C4],[384,29,'fir',2.1],[402,10,'maple',2.6,C3],[420,21,'firb',2.5],[438,9,'oaks',2.6,C1],[456,27,'fir',2.2],
   [486,10.5,'hero',3.3,C0],[520,26,'firb',2.4],[534,9,'oaks',2.5,C4],[552,19,'fir',2.0],[570,10,'maple',2.6,C3],[588,24,'oakb',1.7,C2],[604,9,'oaks',2.8,C1],[622,20,'firb',2.3],[640,28,'fir',2.1],[664,9,'maple',2.4,C3],[678,17,'oaks',2.6,C4],[692,9,'oaks',2.2,C1]])
  put(k,i,d,s,{c,yaw:k==='hero'?yawAt(486)+2.2:undefined});
 // border strip on the bed: groups of yellow and burgundy blossoms, between them ferns and grasses
 const YEL='#f7c531',BUR='#a01c3c';let g=0;
 for(let i=280;i<694;i+=16,g++){const m=g%4;
  if(m===0||m===2){const f=m===0?YEL:BUR;put('plantf',i,.7+gr()*.6,1+gr()*.25,{f});for(let q=0;q<3;q++)put('flowb',i+(q-1)*3.2+gr()*1.4,.3+gr()*1.5,2.3+gr()*.8,{f});put('flow',i+5.5,.9+gr()*.8,1.5+gr()*.4,{f:m===0?BUR:YEL});put('grass',i-5.5,.5+gr()*1.2,2.5+gr()*.8)}
  else{put('fern',i,.9+gr()*.8,1.9+gr()*.7);put('leafy',i-4.5,.5+gr()*.8,1.5+gr()*.5);put('grass',i+4,.4+gr()*.8,2.6+gr()*.8);put('grass',i-2,1.9+gr(),2.3+gr()*.7);if(m===1)put('fern',i+7,1.7+gr(),1.4+gr()*.4)}}
 // loose round bushes further back with lawn between them; a fern or grass at the foot of some
 for(let i=284,b=0;i<698;i+=19+(gr()*8|0),b++){const d=4.8+gr()*4.4,k=['bush','bushf','bush','bushl','bushf'][b%5];if(Math.abs(i-650)<10&&d>7)continue; // the floodlight mast stands there
  put(k,i,d,k==='bushl'?1.5+gr()*.4:2.3+gr()*1.1,{sy:k==='bushl'?.9:1+gr()*.25,f:b%2?YEL:BUR,yaw:k==='bushl'?yawAt(i)+gr()*.5:undefined});if(gr()<.5)put('bush',i+5+gr()*3,d+1.6+gr()*2,1.6+gr()*.7);if(gr()<.5)put('fern',i-4,d-1.2,1.7+gr()*.5);if(gr()<.4)put('grass',i+3,d-1.6,2.6)}
 // a few plants under the big trees
 for(const t of GARD.list.filter(e=>/oak|hero|maple/.test(e.k))){const j=t.i;put('fern',j+5,(gr()*3)+5.2,1.8+gr()*.5);if(gr()<.6)put('grass',j-5,5+gr()*3,2.6)}}
// the raised bed itself: lawn up to the top of the border, falling to the garden lawn behind the blossoms
{const y=d=>k=>gBed(k,d)-.02;ribbon([[-(WALL+6.1),y(4.6)],[-(WALL+4.8),y(3.3)],[-(WALL+3.6),y(2.1)],[-(WALL+1.02),y(0)]],9,grassM,3,GARD.i0,GARD.i1)}
const GARDM=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,alphaTest:.5,side:T.DoubleSide,roughness:.86,metalness:0,envMapIntensity:.3});
GARDM.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.uniforms.uFade=GARD.fade;sh.uniforms.uBark=GARD.bark;sh.uniforms.uSun=GARD.sun;
 // aW: sway in metres, start of the sway, kind (0 leaf card, 1 bark, 2 ground plant). Ground plants sink into the lawn towards uFade.y metres.
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aW;attribute vec2 aUB;uniform float uT;uniform vec2 uFade;varying vec2 vUB;varying vec2 vGK;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
{float ph=uT*1.7+aW.y;transformed+=vec3(sin(ph)+.35*sin(ph*2.3+1.),.3*sin(ph*1.31+2.),cos(ph*.83+.7))*aW.x;
 float dd=distance(transformed.xz,cameraPosition.xz),k=1.-smoothstep(uFade.x,uFade.y,dd);if(aW.z>1.5)transformed.y=aW.w+(transformed.y-aW.w)*k-(1.-k)*.6;
 vGK=vec2(step(.5,aW.z)*step(aW.z,1.5),smoothstep(40.,170.,dd));vUB=aUB;}`);
 // far away the cut-out keeps more of each leaf (small mip levels thin the leaves out otherwise); bark gets its relief from the tiling bark
 // picture; both sides of a leaf are lit alike; leaves let the low sun through when one looks towards it
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uBark;uniform vec3 uSun;varying vec2 vUB;varying vec2 vGK;')
  .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=1.+vGK.y*1.4;if(vGK.x>.5)diffuseColor.rgb*=texture2D(uBark,vUB).rgb*1.7;')
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{vec3 Lv=normalize((viewMatrix*vec4(uSun,0.)).xyz);float bl=pow(max(dot(-normalize(vViewPosition),Lv),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*(1.-vGK.x)*(.03+bl*vec3(.5,.42,.16));}')};
GARDM.customProgramCacheKey=()=>'gard18';
function gardenTex(t,bark){t.flipY=false;if(bark){t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;GARD.bark.value=t}else{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;GARDM.map=t;GARDM.needsUpdate=true}t.needsUpdate=true}
function gardenBuild(scene){scene.updateMatrixWorld(true);GARD.sun.value=SUND;const SRC={},v=new T.Vector3(),nm=new T.Matrix3();
 scene.traverse(o=>{if(!o.isMesh)return;const m=/^g_([a-z]+)_(bark0|bark1|leaf)/.exec(o.name);if(!m)return;const g=o.geometry,P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,n=P.count,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);nm.getNormalMatrix(o.matrixWorld);let H=0,Rr=0;
  for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);pos[i*3]=v.x;pos[i*3+1]=v.y;pos[i*3+2]=v.z;H=Math.max(H,v.y);Rr=Math.max(Rr,Math.hypot(v.x,v.z));v.fromBufferAttribute(Nn,i).applyMatrix3(nm).normalize();nor[i*3]=v.x;nor[i*3+1]=v.y;nor[i*3+2]=v.z;uv[i*2]=U.getX(i);uv[i*2+1]=U.getY(i)}
  const src={pos,nor,uv,idx:g.index.array,n,H,R:Rr};(SRC[m[1]]=SRC[m[1]]||{})[m[2]]=src;
  if(m[2]==='leaf'){ // leaf groups: every connected patch of leaves gets its own number, lowest and highest point (for its own shade)
   const par=new Int32Array(n),f=a=>{while(par[a]!==a){par[a]=par[par[a]];a=par[a]}return a},ix=src.idx;for(let i=0;i<n;i++)par[i]=i;
   for(let i=0;i<ix.length;i+=3){const a=f(ix[i]),b=f(ix[i+1]);if(a!==b)par[b]=a;const c=f(ix[i+2]),d=f(ix[i]);if(c!==d)par[c]=d}
   const lo=new Float32Array(n).fill(1e9),hi=new Float32Array(n).fill(-1e9),gp=new Int32Array(n);let ng=0;for(let i=0;i<n;i++){const r=gp[i]=f(i),y=pos[i*3+1];if(r===i)ng++;if(y<lo[r])lo[r]=y;if(y>hi[r])hi[r]=y}src.gp=gp;src.lo=lo;src.hi=hi;src.ng=ng}});
 GARD.src=SRC;const lin=c=>{const q=new T.Color(c);return [q.r,q.g,q.b]},mul=(a,b)=>[a[0]*b[0],a[1]*b[1],a[2]*b[2]],hash=k=>{const x=Math.sin(k*127.1+3.7)*43758.5453;return x-Math.floor(x)};
 // colours of the painted parts of the atlas (linear), so a blossom can be tinted to yellow or burgundy: wanted colour / painted colour
 const PAINT={pink:lin('#bd8da0'),teal:lin('#2b9aa4'),violet:lin('#a074b8'),olive:lin('#b8b46c'),leaf:lin('#5b8a50'),pine:lin('#b9b94c')},to=(want,have)=>[0,1,2].map(k=>Math.min(60,want[k]/Math.max(.01,have[k])));
 const FERN=to(lin('#4f9a34'),PAINT.leaf),STEM=to(lin('#4a8a30'),PAINT.leaf),FIR=to(lin('#2c6c4c'),PAINT.pine),BUSH=lin('#3c7c30'),BARK={hero:lin('#8f6848'),oakb:lin('#86644a'),oaks:lin('#8a6646'),maple:lin('#7c6252'),fir:lin('#5e4636'),firb:lin('#5a4334')};
 const KIND={hero:1,oakb:1,oaks:1,maple:1,fir:2,firb:2,bush:3,bushl:3,bushf:3,fern:4,leafy:4,plantf:5,flow:5,flowb:5,grass:6},TWICE={hero:1,oaks:1,maple:1};
 const SWAY={1:.075,2:.05,3:.03,4:.06,5:.045,6:.085};
 // one mesh: all its plants written into one set of arrays. what: 0 trees and bushes, 1 plants of the bed, 2 trees only, simpler trunks (far)
 const make=(list,what)=>{let nv=0,ni=0;const parts=[];for(const e of list){const s=SRC[e.k];if(!s)continue;const kd=KIND[e.k],tree=kd<3;if(what===2?!tree:what===1?kd<4:kd>3)continue;
   for(const [pk,src] of[['bark',what===2?s.bark1:s.bark0],['leaf',s.leaf],['leaf2',tree&&TWICE[e.k]?s.leaf:null]])if(src){parts.push([e,pk,src]);nv+=src.n;ni+=src.idx.length}}
  if(!nv)return null;const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),col=new Float32Array(nv*3),aw=new Float32Array(nv*4),ub=new Float32Array(nv*2),idx=new Uint32Array(ni);let o=0,io=0;
  for(const [e,pk,src] of parts){const kd=KIND[e.k],two=pk==='leaf2',yaw=e.yaw+(two?2.1:0),cs=Math.cos(yaw),sn=Math.sin(yaw),s=e.s*(two?.9:1),sy=e.s*e.sy*(two?.93:1),H=src.H,leafC=e.c?lin(e.c):lin('#5a9a2c'),flo=e.f?lin(e.f):null,dim=two?.74:1;
   for(let i=0;i<src.n;i++){const x=src.pos[i*3],y=src.pos[i*3+1],z=src.pos[i*3+2],q=o+i,nx=src.nor[i*3],ny=src.nor[i*3+1],nz=src.nor[i*3+2];
    pos[q*3]=e.x+(x*cs+z*sn)*s;pos[q*3+1]=e.y+y*sy-.04;pos[q*3+2]=e.z+(-x*sn+z*cs)*s;nor[q*3]=nx*cs+nz*sn;nor[q*3+1]=ny;nor[q*3+2]=-nx*sn+nz*cs;
    let c,amp=0,kind=0,u=src.uv[i*2],w=src.uv[i*2+1];const hy=Math.max(0,y/Math.max(.01,H));
    if(pk==='bark'){kind=1;c=mul(BARK[e.k]||BARK.oaks,[e.v,e.v,e.v]);ub[q*2]=u*1.4;ub[q*2+1]=w*1.4;u=.844;w=.594}
    else if(kd<3){ // crown: every leaf group has its own shade and is lighter at its top; the crown is lighter and warmer towards the top and the outside
      const r=src.gp[i],gh=hash(r+e.i*.37+(two?7:0)),t=(y-src.lo[r])/Math.max(.05,src.hi[r]-src.lo[r]),out=Math.min(1,Math.hypot(x,z)/Math.max(.1,src.R)),lit=Math.min(1,.55*hy+.3*out+.35*t);
      const sh=(.5+.42*gh)*(.6+.75*lit)*e.v*dim;c=kd===2?mul(FIR,[sh*1.15,sh*1.15,sh*1.15]):mul(leafC,[sh*(1+.55*lit*gh),sh*(1+.1*lit),sh*(1-.3*lit)]);amp=SWAY[kd]*(.25+.75*out)*(.4+.6*hy)*Math.min(1.5,e.s/2)}
    else{kind=2;const tu=u*2,tv=w*2-1,inF=u<.5&&w>=.5,lt=(.72+.5*hy)*e.v; // which painted part of the blossom picture this corner uses
      if(kd===6){const t=Math.min(1,hy*1.15);c=[.05+.2*t,.19+.36*t,.035+.08*t];c=mul(c,[e.v,e.v,e.v])}
      else if(!inF)c=mul(BUSH,[lt*(1+.3*hy),lt,lt*(1-.2*hy)]) // bush leaves (white cut-outs)
      else if(tv>.77)c=mul(kd===4?FERN:STEM,[lt,lt,lt])
      else{const have=tu<.42?(tv<.4?PAINT.pink:PAINT.violet):(tv<.4?PAINT.teal:PAINT.olive);c=flo?to(flo,have):[1,1,1]}
      amp=SWAY[kd]*Math.pow(hy,1.4)*Math.min(1.6,e.s)}
    uv[q*2]=u;uv[q*2+1]=w;col[q*3]=c[0];col[q*3+1]=c[1];col[q*3+2]=c[2];aw[q*4]=amp;aw[q*4+1]=e.ph+(pos[q*3]*.33+pos[q*3+2]*.27);aw[q*4+2]=kind;aw[q*4+3]=e.y}
   for(let i=0;i<src.idx.length;i++)idx[io+i]=src.idx[i]+o;o+=src.n;io+=src.idx.length}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('aW',new T.BufferAttribute(aw,4));g.setAttribute('aUB',new T.BufferAttribute(ub,2));g.setIndex(new T.BufferAttribute(idx,1));
  g.computeBoundingSphere();g.boundingSphere.radius+=.5;const m=new T.Mesh(g,GARDM);m.castShadow=false;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.keep=true;S.add(m);return m};
 // Shadows (v18.3): the cut-out leaves were the most expensive thing in the shadow pass (ten and more layers of leaf cards over each
 // other in the shadow map, each texel looked up in the atlas). The plants themselves cast no shadow now; a plain shape per crown
 // (ball, cone for a fir) and per trunk does it for them. It writes neither colour nor depth into the picture, so only its shadow shows.
 // It is smaller than the crown and its sunny face goes into the shadow map: the leaves that stand out towards the sun stay lit,
 // the inside of the crown, its far side and the lawn behind lie in its shade.
 const BOX={},box=k=>{if(BOX[k])return BOX[k];const L=SRC[k].leaf.pos,n=SRC[k].leaf.n,B=SRC[k].bark0;let lo=1e9,hi=-1e9,cx=0,cz=0,r=0,tr=0,c=0;
   for(let i=0;i<n;i++){const y=L[i*3+1];if(y<lo)lo=y;if(y>hi)hi=y;cx+=L[i*3];cz+=L[i*3+2]}cx/=n;cz/=n;for(let i=0;i<n;i++)r+=Math.hypot(L[i*3]-cx,L[i*3+2]-cz);
   if(B)for(let i=0;i<B.n;i++){const y=B.pos[i*3+1];if(y>lo*.2&&y<lo*.8){tr+=Math.hypot(B.pos[i*3],B.pos[i*3+2]);c++}}
   return BOX[k]={lo,hi,cx,cz,r:r/n*1.5,tr:c?tr/c:0}},SHM=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,shadowSide:T.FrontSide});
 const shade=list=>{const gs=[],add=g=>gs.push(g.index?g.toNonIndexed():g);
   for(const e of list){const kd=KIND[e.k];if(kd>3||!SRC[e.k]||!SRC[e.k].leaf)continue;const b=box(e.k),cs=Math.cos(e.yaw),sn=Math.sin(e.yaw),sy=e.s*e.sy,h=(b.hi-b.lo)*sy,R=b.r*e.s,y0=e.y+b.lo*sy,
     x=e.x+(b.cx*cs+b.cz*sn)*e.s,z=e.z+(-b.cx*sn+b.cz*cs)*e.s;
    add(kd===2?new T.ConeGeometry(R*.85,h*.96,9,1).translate(x,y0+h*.48,z):new T.IcosahedronGeometry(1,1).scale(R,h*.48,R).translate(x,y0+h*.52,z));
    if(kd<3&&b.tr>0){const th=b.lo*sy+h*.3;add(new T.CylinderGeometry(b.tr*e.s*.9,b.tr*e.s*1.2,th,6,1).translate(e.x,e.y+th/2,e.z))}}
   if(!gs.length)return null;const m=new T.Mesh(mergeGeometries(gs),SHM);m.castShadow=true;m.receiveShadow=false;m.matrixAutoUpdate=false;m.userData.keep=true;S.add(m);return m};
 const NP=4,span=(GARD.i1-GARD.i0)/NP;GARD.tris=[0,0,0];
 for(let k=0;k<NP;k++){const list=GARD.list.filter(e=>Math.min(NP-1,Math.max(0,Math.floor((e.i-GARD.i0)/span)))===k),near=make(list,0),bed=make(list,1),far=make(list,2);if(!near||!far)continue;
  const b=near.geometry.boundingSphere;far.visible=false;GARD.pieces.push({near,bed,far,sh:shade(list),x:b.center.x,z:b.center.z,r:b.radius});[near,bed,far].forEach((m,q)=>{if(m)GARD.tris[q]+=m.geometry.index.count/3})}}
// warm evening light on the lawn where the crowns leave gaps (soft additive patches, stretched away from the sun)
{const geos=[];for(const [i,d,w] of[[312,13,9],[372,18,11],[416,15,9],[462,19,10],[516,20,13],[534,9,8],[578,16,9],[602,27,11],[646,17,9],[686,12,7]]){const p=at(i,-(WALL+1.5+d)),g=new T.PlaneGeometry(w*1.7,w);g.rotateX(-Math.PI/2);g.rotateY(-Math.atan2(.32,.8));g.translate(p.x,.07,p.z);geos.push(g)}
 const m=new T.Mesh(mergeGeometries(geos),new T.MeshBasicMaterial({map:softT,color:'#ffc978',transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}));m.renderOrder=2;m.userData.keep=true;S.add(m)}
// ---------- end v18 garten
// v18: a spot inside the castle garden keeps its place in the list (the random sequence and the split into kinds stay as they were) but gets size 0
function tree(x,z,s,m=4,i){if(!freeOk(x,z,m+s*2.4))return;if(Math.hypot(x-CX,(z-CZ)/.85)>340)return;treeSpots.push([x,z,inGarden(x,z)?0:s,i])}
for(let i=0;i<N;i+=7){if(TUN[i])continue;for(const sd of[1,-1]){if(rnd()<.45)continue;const p=at(i,sd*(WL[i]+(ELV[i]?8:6)+rnd()*22));if(sd>0&&(i>N-310||i<240||(i>255&&i<680)))continue;if(sd<0&&(i>N-312||i<156)){rnd();continue}tree(p.x,p.z,1+rnd()*.8,ELV[i]?6:3,i)}}
for(let k=0;k<340;k++){const a=rnd()*Math.PI*2,r=120+rnd()*215;tree(CX+Math.cos(a)*r,CZ+Math.sin(a)*r*.85,1.1+rnd()*1.1,8)}
// v17: Meshy oak and fir stand next to the road (streamed after the start, 900 / 750 triangles each, six groups along the lap so
// whole groups drop out of view), each with a soft ground shadow; the small Blender kinds remain for the rest of the park
{const HERO={oak:[[],[],[],[],[],[]],pine:[[],[],[],[],[],[]]},rest=[],sh=[];let k=0;
 for(const sp of treeSpots){const [x,z,s,i]=sp;if(i===undefined){rest.push(sp);continue}const m=k++%5;if(m>2){rest.push(sp);continue}if(!s)continue;
  const g=Math.min(5,i/N*6|0),ry=(k*2.399)%6.283;if(m===1){HERO.pine[g].push([x,-.25,z,ry,s*1.12,s*1.2]);sh.push([x,z,s*2.7])}else{HERO.oak[g].push([x,-.2,z,ry,s*1.32,s*1.28]);sh.push([x,z,s*3.9])}}
 treeSpots.length=0;treeSpots.push(...rest);
 // v18: the trees in front of the left outer wall (reference 06) come from a fixed list, see the wall
 for(const [i,o,s,kind] of KIT.treesL||[]){const p=at(i,o),g=Math.min(5,i/N*6|0);(kind?HERO.pine:HERO.oak)[g].push([p.x,kind?-.25:-.2,p.z,(i*2.399)%6.283,s*(kind?1.12:1.32),s*(kind?1.2:1.28)]);sh.push([p.x,p.z,s*(kind?2.7:3.9)])}
 const bT=canvasTex(64,64,(q,w,h)=>{const gr=q.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(.55,'rgba(255,255,255,.3)');gr.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=gr;q.fillRect(0,0,w,h)});
 const BS=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:bT,color:'#241a3c',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),sh.length);
 sh.forEach(([x,z,r],q)=>{dm.position.set(x+r*.3,.06,z+r*.12);dm.rotation.set(0,0,0);dm.scale.set(r*2.3,1,r*1.9);dm.updateMatrix();BS.setMatrixAt(q,dm.matrix)});BS.renderOrder=1;BS.frustumCulled=false;S.add(BS);dm.scale.set(1,1,1);
 mapAdd('tree_oak_m',HERO.oak,null,.1);mapAdd('tree_pine_m',HERO.pine,null,.1)}
{const n=treeSpots.length,trunk=new T.InstancedMesh(new T.CylinderGeometry(.55,.85,5,8),barkM,n),crown=new T.InstancedMesh(new T.SphereGeometry(3.4,8,5),leafM,n*4);trunk.castShadow=crown.castShadow=false;crown.receiveShadow=true;
 const tints=['#ffffff','#eaffd6','#d8f2c0','#f4ffe2','#cfe8b6'];let c=0;
 treeSpots.forEach(([x,z,s],k)=>{dm.rotation.set(0,rnd()*6,0);dm.position.set(x,2.5*s,z);dm.scale.set(s,s,s);dm.updateMatrix();trunk.setMatrixAt(k,dm.matrix);
  [[0,7.4,0,1.15],[2.6,6,1.2,.85],[-2.4,6.2,-1.3,.88],[-1.2,8.8,.9,.78]].forEach(([ox,oy,oz,cs])=>{dm.position.set(x+ox*s,oy*s,z+oz*s);dm.scale.set(s*cs,s*cs*.92,s*cs);dm.updateMatrix();crown.setMatrixAt(c,dm.matrix);crown.setColorAt(c,col.set(tints[(c*7)%5]));c++})});
 dm.scale.set(1,1,1);S.add(trunk,crown);VEG.old.push(trunk,crown)}
// low hedges on the shoulders of ground sections
{const BU=new T.InstancedMesh(new T.IcosahedronGeometry(1.3,1),leafM,240);BU.castShadow=true;let k=0;
 for(let i=0;i<N&&k<240;i+=6){if(rnd()<.5||TUN[i]||ELV[i]||TUN[idw(i+20)]||TUN[idw(i-20)])continue;const s=.8+rnd()*.7,p=at(i,(rnd()<.5?1:-1)*(WALL+3.2+rnd()*2));if(!freeOk(p.x,p.z,.5))continue;const gs=inGarden(p.x,p.z)?1e-4:s;dm.position.set(p.x,p.y+gs*.6,p.z);dm.scale.set(gs,gs*.8,gs);dm.updateMatrix();BU.setMatrixAt(k,dm.matrix);BU.setColorAt(k,col.set(['#ffffff','#e2f7c8','#d0ecb4'][k%3]));k++}
 BU.count=k;S.add(BU);dm.scale.set(1,1,1);VEG.old.push(BU);VEG.bush=[];for(let q=0;q<k;q++){BU.getMatrixAt(q,dm.matrix);VEG.bush.push(dm.matrix.clone())}
 // v17: every third hedge is a flowering ball (Meshy, 400 triangles), sunk a little into the ground
 const fl=[];VEG.bush=VEG.bush.filter((mx,q)=>{if(q%3!==2)return true;mx.decompose(dm.position,dm.quaternion,dm.scale);const s=dm.scale.x;fl.push([dm.position.x,dm.position.y-s*1.15,dm.position.z,q*1.7,s*8.6,s*7.6]);return false});dm.scale.set(1,1,1);dm.rotation.set(0,0,0);
 if(fl.length)mapAdd('bush_flower_m',fl,null,.14)}
// arrow boards on the outside of real bends (ground sections), facing the oncoming rider
{const arT=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#f7f5f0';g.fillRect(0,0,w,h);g.fillStyle='#e0622a';for(let x=-40;x<w+40;x+=86){g.beginPath();g.moveTo(x,6);g.lineTo(x+34,6);g.lineTo(x+70,h/2);g.lineTo(x+34,h-6);g.lineTo(x,h-6);g.lineTo(x+36,h/2);g.closePath();g.fill()}g.strokeStyle='#e0622a';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8)});
 const arT2=arT.clone();arT2.repeat.set(-1,1);arT2.needsUpdate=true;const bm=mat('#fff',{map:arT,roughness:.55,emissive:'#ffffff',emissiveMap:arT,emissiveIntensity:.15}),bm2=mat('#fff',{map:arT2,roughness:.55,emissive:'#ffffff',emissiveMap:arT2,emissiveIntensity:.15}),lm=mat('#cfd5dc',{metalness:.5,roughness:.35});
 for(let i=20;i<N;i+=45){const c=CURV[idw(i+30)];if(Math.abs(c)<1/110||TUN[idw(i+30)]||ELV[idw(i+30)]||(c<0&&(i>N-320||i<250||(i>250&&i<690))))continue;const s=c>0?1:-1;const g=new T.Group();g.position.copy(at(i+30,s*(WALL+2.6)));g.rotation.y=yawAt(i+30)+Math.PI-.55*s;S.add(g);
  add(RB(5.6,1.4,.22,.08,2),s>0?bm:bm2,g,0,2.25,0);[-2.2,2.2].forEach(x=>add(new T.CylinderGeometry(.09,.09,2.2,8),lm,g,x,1.05,-.1))}}

// moat water (in the rampart gap) and a slow shimmer
const waterT=canvasTex(64,256,(g,w,h)=>{g.fillStyle='#3c6f9a';g.fillRect(0,0,w,h);for(let i=0;i<160;i++){g.fillStyle=rnd()<.6?'rgba(200,230,255,.45)':'rgba(30,70,120,.5)';g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,8+rnd()*20)}});waterT.repeat.set(2,3);
SEC.moat.material=mat('#fff',{map:waterT,roughness:.15,metalness:.2,emissive:'#1f4f7f',emissiveIntensity:.3});
// a few dusk clouds
const clouds=[];{const cm=rim(mat('#f0cfe0',{roughness:1,emissive:'#f2a8b4',emissiveIntensity:.42}),'#ffe0c0',.5,1.8),all=[];
 for(let i=0;i<38;i++){const gs=[],big=1+rnd()*1.3,nn=5+(rnd()*5|0);for(let j=0;j<nn;j++){const r=(7+rnd()*8)*big,q=new T.SphereGeometry(r,8,5);q.translate((j-nn/2)*7*big+(rnd()-.5)*4,r*.3+rnd()*3,(rnd()-.5)*10*big);gs.push(q)}
  const g=new T.Mesh(mergeGeometries(gs));const a=rnd()*6.283,r=430+rnd()*520;g.position.set(Math.cos(a)*r,(i%3===0?70:120)+rnd()*150,Math.sin(a)*r);g.scale.y=.55;g.lookAt(0,g.position.y,0);g.updateMatrix();const q=g.geometry;q.applyMatrix4(g.matrix);all.push(q)}
 const cl=new T.Mesh(mergeGeometries(all),cm);cl.position.set(CX,0,CZ);cl.frustumCulled=false;S.add(cl);clouds.push(cl)}
// v17: long thin cloud streaks low in the sky, lit warm from below; most of them on the sun side
{const gs=[],sa=Math.atan2(-.32,-.8);for(let i=0;i<16;i++){const a=sa+(i<11?(rnd4()-.5)*2.2:rnd4()*6.283),r=980+rnd4()*220,q=new T.SphereGeometry(1,12,6);q.scale(90+rnd4()*150,4+rnd4()*5,26+rnd4()*20);q.rotateY(-a+Math.PI/2);q.translate(Math.cos(a)*r,70+rnd4()*230,Math.sin(a)*r);gs.push(q)}
 const st=new T.Mesh(mergeGeometries(gs),new T.MeshBasicMaterial({color:'#ffc9a4',transparent:true,opacity:.5,fog:false,depthWrite:false}));st.position.set(CX,0,CZ);st.frustumCulled=false;st.renderOrder=-1;S.add(st);clouds.push(st)}
// v17: three small flocks of birds circling over the palace side, the stadium and the bell tower (one draw each, all motion in the shader)
{const g0=new T.BufferGeometry();g0.setAttribute('position',new T.Float32BufferAttribute([0,0,.3,-1.25,0,-.3,0,0,-.1, 0,0,.3,0,0,-.1,1.25,0,-.3],3));
 const bm=new T.MeshBasicMaterial({color:'#4b3b68',side:T.DoubleSide});bm.onBeforeCompile=sh=>{sh.uniforms.uT=WAVE;sh.vertexShader='uniform float uT;attribute vec4 aB;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float ban=uT*aB.y+aB.z,bc=cos(ban),bs=sin(ban),bsg=sign(aB.y);transformed.y+=abs(transformed.x)*sin(uT*7.5+aB.z*5.)*.6;
 transformed=vec3(aB.x*bc+bc*transformed.x-bs*transformed.z*bsg,transformed.y+aB.w+sin(uT*.5+aB.z*3.)*2.5,aB.x*bs+bs*transformed.x+bc*transformed.z*bsg);`)};bm.customProgramCacheKey=()=>'birds17';
 for(const [x,z,n,r0,h0] of[[-60,250,9,46,58],[-150,110,7,34,44],[20,88,6,26,52]]){const ab=new Float32Array(n*4);for(let k=0;k<n;k++){ab[k*4]=r0*(.55+rnd4()*.6);ab[k*4+1]=(.22+rnd4()*.16)*(k%4===3?-1:1);ab[k*4+2]=rnd4()*6.283;ab[k*4+3]=h0+rnd4()*16}
  const g=g0.clone();g.setAttribute('aB',new T.InstancedBufferAttribute(ab,4));const im=new T.InstancedMesh(g,bm,n);im.position.set(x,0,z);im.scale.setScalar(1.5);im.frustumCulled=false;im.castShadow=im.receiveShadow=false;S.add(im)}}
const SUND=v3(-.8,.5,-.32).normalize();
const SHX=v3(0,1,0).cross(SUND).normalize(),SHY=SUND.clone().cross(SHX).normalize();   // the shadow camera's right and up axes
const sunF=flare('#ffc890',160,S,0,0,0,.6),sunH=flare('#ffa878',620,S,0,0,0,.3);
let millSails=null;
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
 SEC.gemRows.forEach(([i,o])=>{for(let k=0;k<4;k++){const j=i+k*6;const m=new T.Object3D();m.position.copy(at(j,o,1.1+rampH(j,o)));m.scale.y=1.4;gems.push({m,i:j,o,t:0,y:m.position.y})}})
 gemI=new T.InstancedMesh(gg,gm,gems.length);gemI.frustumCulled=false;gemI.castShadow=false;gemI.receiveShadow=false;S.add(gemI)}
// ---------- static batching: scenery that never moves is merged per material and map square, so the phone issues a few
// dozen draw calls for the world instead of several hundred. Moving parts (bell, flywheel, flags, clouds, crystals) stay apart.
const matSig=m=>{if(m.userData.sig)return m.userData.sig;const u=t=>t?t.uuid+(t.repeat?t.repeat.x+','+t.repeat.y+','+t.offset.x+','+t.offset.y:''):'';const h=c=>c?c.getHexString():'';
  return m.userData.sig=[m.type,h(m.color),m.roughness,m.metalness,h(m.emissive),m.emissiveIntensity,u(m.map),u(m.emissiveMap),u(m.normalMap),u(m.alphaMap),m.side,m.flatShading,m.envMapIntensity,m.opacity,m.clearcoat,m.clearcoatRoughness,m.alphaTest,m.depthWrite,m.fog,m.toneMapped,m.polygonOffset?m.polygonOffsetFactor:'',m.customProgramCacheKey?m.customProgramCacheKey():'',m.onBeforeCompile?String(m.onBeforeCompile).length:''].join('/')};
// v18: untextured standard materials (iron, gold, brass, copper, joints, dark wood, burgundy cloth ...) differ only in colour, roughness and
// metalness. bakeStatic writes those three into vertex attributes, so all such parts of a cell are one draw call instead of one per material.
const PLAIN=new Map(),isPlain=m=>m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.map&&!m.normalMap&&!m.emissiveMap&&!m.alphaMap&&!m.roughnessMap&&!m.metalnessMap&&!m.aoMap&&!m.envMap&&m.side===T.FrontSide&&!m.flatShading&&!m.wireframe&&m.opacity===1&&!m.alphaTest&&m.depthWrite&&m.depthTest&&m.fog&&m.toneMapped&&!m.polygonOffset&&!Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')&&!Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')&&!m.userData.noPlain;
const plainE=m=>m.emissiveIntensity>0&&m.emissive.getHex()!==0;
function plainM(env){let m=PLAIN.get(env);if(!m){m=new T.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,metalness:1,envMapIntensity:env});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aMR;attribute vec3 aE;varying vec2 vMR;varying vec3 vE;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMR=aMR;vE=aE;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vMR;varying vec3 vE;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vMR.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vE;')};
  m.customProgramCacheKey=()=>'plain18';PLAIN.set(env,m)}return m}
// a moving group whose parts are plain materials becomes ONE mesh (colour, roughness, metal and glow per corner), so a machine part costs one draw call
function plainBake(root){if(!root)return;root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),gs=[],rm=[];let env=1,cs=false;
  root.traverse(o=>{if(o===root||!o.isMesh||o.userData.merged||!isPlain(o.material))return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),n=g.attributes.position.count,m=o.material;
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);if(!g.attributes.normal)g.computeVertexNormals();
    const cl=new Float32Array(n*3),mr=new Float32Array(n*2),em=new Float32Array(n*3),e=m.emissive,ei=plainE(m)?m.emissiveIntensity:0;
    for(let i=0;i<n;i++){cl[i*3]=m.color.r;cl[i*3+1]=m.color.g;cl[i*3+2]=m.color.b;mr[i*2]=m.roughness;mr[i*2+1]=m.metalness;em[i*3]=e.r*ei;em[i*3+1]=e.g*ei;em[i*3+2]=e.b*ei}
    g.setAttribute('color',new T.BufferAttribute(cl,3));g.setAttribute('aMR',new T.BufferAttribute(mr,2));g.setAttribute('aE',new T.BufferAttribute(em,3));
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));gs.push(g);rm.push(o);env=m.envMapIntensity;cs=cs||o.castShadow});
  if(!gs.length)return;rm.forEach(o=>o.parent.remove(o));const me=new T.Mesh(mergeGeometries(gs,false),plainM(env));me.castShadow=cs;me.receiveShadow=true;me.userData.merged=true;root.add(me)}
const FARCULL=[];function farTick(){const p=cam.position;for(const e of FARCULL){const dx=p.x-e.x,dy=p.y-e.y,dz=p.z-e.z;e.o.visible=dx*dx+dy*dy+dz*dz<e.d2}}
function bakeStatic(skipRoots){const skip=new Set(skipRoots.filter(Boolean)),CELL=150,groups=new Map();let before=0,after=0;S.updateMatrixWorld(true);const c=new T.Vector3(),bx=new T.Box3();
  (function walk(o){if(skip.has(o)||!o.visible)return;
    if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&!o.material.transparent&&!o.material.vertexColors&&o.frustumCulled&&o.geometry.attributes.position&&!o.userData.keep){
      const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      const big=g.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)>CELL*.8; // long ribbons keep their own draw call
      if(!big){// v18: plain parts of a cell are one pile whatever their shadow flags; elsewhere a raised part that only receives shadows joins the casting pile
        const pl=isPlain(o.material);let lift=pl;if(!pl&&o.receiveShadow&&!o.castShadow&&!o.material.alphaTest){bx.setFromObject(o);lift=bx.max.y-bx.min.y>.3||bx.min.y>.3} // flat ground decals stay as they are
        if(pl||lift)o.castShadow=o.receiveShadow=true;
        const cs=pl?CELL*3:CELL,k=(pl?'PLAIN'+o.material.envMapIntensity:matSig(o.material))+'|'+o.renderOrder+'|'+Math.floor(c.x/cs)+','+Math.floor(c.z/cs)+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0);let L=groups.get(k);if(!L)groups.set(k,L=[]);L.push(o)}
      else if(isPlain(o.material)&&g.attributes.position.count<3000){o.castShadow=o.receiveShadow=true;const k='PLAIN'+o.material.envMapIntensity+'|'+o.renderOrder+'|far';let L=groups.get(k);if(!L)groups.set(k,L=[]);L.push(o)}}
    for(const ch of o.children)walk(ch)})(S);
  for(const L of groups.values()){before+=L.length;if(L.length<2){after++;continue}
    const plain=isPlain(L[0].material);
    const geos=L.map(o=>{const g=o.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k);g.morphAttributes={};g.clearGroups();
      if(!g.attributes.normal)g.computeVertexNormals();const n=g.attributes.position.count;if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));
      for(const k of ['position','normal','uv']){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||!(a.array instanceof Float32Array)||a.normalized){const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++){f[i*a.itemSize]=a.getX(i);f[i*a.itemSize+1]=a.getY(i);if(a.itemSize>2)f[i*a.itemSize+2]=a.getZ(i)}g.setAttribute(k,new T.Float32BufferAttribute(f,a.itemSize))}}
      if(!g.index){const ix=new Array(n);for(let i=0;i<n;i++)ix[i]=i;g.setIndex(ix)}
      if(plain){g.deleteAttribute('uv');const c=o.material.color,cl=new Float32Array(n*3),mr=new Float32Array(n*2);for(let i=0;i<n;i++){cl[i*3]=c.r;cl[i*3+1]=c.g;cl[i*3+2]=c.b;mr[i*2]=o.material.roughness;mr[i*2+1]=o.material.metalness}
        g.setAttribute('color',new T.Float32BufferAttribute(cl,3));g.setAttribute('aMR',new T.Float32BufferAttribute(mr,2));
        const em=new Float32Array(n*3),e=o.material.emissive,ei=o.material.emissiveIntensity;if(plainE(o.material))for(let i=0;i<n;i++){em[i*3]=e.r*ei;em[i*3+1]=e.g*ei;em[i*3+2]=e.b*ei}g.setAttribute('aE',new T.Float32BufferAttribute(em,3))}
      g.applyMatrix4(o.matrixWorld);if(o.matrixWorld.determinant()<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+2];ix[i+2]=t}}return g});
    const mg=mergeGeometries(geos,false);if(!mg){after+=L.length;continue}
    const m=new T.Mesh(mg,plain?plainM(L[0].material.envMapIntensity):L[0].material);m.castShadow=L[0].castShadow;m.receiveShadow=L[0].receiveShadow;m.renderOrder=L[0].renderOrder;m.matrixAutoUpdate=false;S.add(m);after++;
    // v18: a merged pile of small parts (lantern cages, iron fittings, joints, gold knobs) is not drawn once its parts are below about a pixel
    {let rs=0;for(const o of L)rs+=o.geometry.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z);rs/=L.length;const mt=L[0].material;
      if(rs<1.2&&!L.some(o=>o.material.emissiveIntensity>1&&o.material.emissive.getHex()!==0)&&!mt.isMeshBasicMaterial){mg.computeBoundingSphere();const b=mg.boundingSphere,far=Math.max(170,rs*600)+b.radius;FARCULL.push({o:m,x:b.center.x,y:b.center.y,z:b.center.z,d2:far*far})}}
    for(const o of L){if(o.children.length)o.geometry=new T.BufferGeometry();else o.parent.remove(o)}}
  bakeStatic.stat={before,after};bakeStatic.dbg=[...groups].map(([k,L])=>[k.split('|').slice(1).join('|'),L[0].material.color.getHexString()+(L[0].material.map?'m':''),L.length])}
// raised arm that holds the current item beside the upper body (the other hand stays on the bar)
function holdArm(UB,armM,handM,s=-1,w=1){const g=new T.Group();g.userData.keep=true;UB.add(g);const sh=v3(s*.36*w,.6,.46),el=v3(s*.74*w,.44,.58),hd=v3(s*.84*w,.98,.74);limb(sh,el,.12,armM,g);limb(el,hd,.105,armM,g);add(new T.SphereGeometry(.15,14,10),handM,g,hd.x,hd.y,hd.z);
  const anchor=new T.Group();anchor.position.set(hd.x+s*.03,hd.y+.2,hd.z+.04);g.add(anchor);g.visible=false;return {g,anchor}}
// ---------- v24.5 fewer shader switches per frame, same picture ----------
// three.js looks up a new shader each time one material is drawn on another mesh kind (instanced / plain, skinned, morphs),
// and draws see-through two-sided parts twice with a material rebuild in between. That cost about 40 look-ups per frame.
const DEPTHK={};
function depthKind(o){if(!o.isMesh||!o.castShadow||o.customDepthMaterial)return;const n=(o.geometry.morphAttributes.position||[]).length;
  const k=(o.isInstancedMesh?'i'+(o.instanceColor?'c':''):'')+(o.isSkinnedMesh?'s':'')+(n?'m'+n:'');if(k)o.customDepthMaterial=DEPTHK[k]||(DEPTHK[k]=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))}
// riders: culled like everything else, with room for the rig's moving parts (rivals behind the camera are not drawn)
function cullPad(g){if(g.userData.pad)return;g.computeBoundingSphere();g.boundingSphere.radius*=1.5;g.userData.pad=1}
function drawTidy(root){const twin=new Map(TRACK.sharedMats.map(m=>[m,null]));   // static materials (textures set before the start, never changed later)
  root.traverse(o=>{if(!o.isMesh)return;depthKind(o);const m=o.material;if(Array.isArray(m))return;
    if(o.isInstancedMesh&&twin.has(m)){let t=twin.get(m);if(!t){t=m.clone();t.onBeforeCompile=m.onBeforeCompile;t.customProgramCacheKey=m.customProgramCacheKey;twin.set(m,t)}o.material=t}
    // two-sided see-through parts whose drawing order cannot change the picture (adding light, or one flat colour) are drawn in one pass
    if(m.transparent&&m.side===T.DoubleSide&&!m.depthWrite&&!m.forceSinglePass&&(m.blending===T.AdditiveBlending||(m.isMeshBasicMaterial&&m.blending===T.NormalBlending&&!m.map&&!m.alphaMap&&!m.vertexColors)))m.forceSinglePass=true})}
// ---------- Kronenring: last step of building the scenery: shared stone, photo textures, merging what never moves ----------
// v17: every copy of the two stone materials becomes the one shared material again (they only differed by being a copy), then the
// photo textures are queued for them
S.traverse(o=>{const m=o.material;if(m&&!Array.isArray(m)&&m!==stoneM&&m!==stoneD&&m.map&&m.map.source===stoneT.source&&!m.emissiveMap)o.material=m.userData.dark?stoneD:stoneM});
TXA.push(['stone_col',1,t=>{stoneM.map=t;stoneM.color.set('#fff6ea');stoneM.needsUpdate=true;stoneW.map=t;stoneW.color.set('#dcae80');stoneW.needsUpdate=true;for(const m of KIT.stoneLike){m.map=t;m.needsUpdate=true}}],['stone_nor',0,t=>{stoneM.normalMap=t;stoneM.normalScale.set(1.1,1.1);stoneM.needsUpdate=true}],
 ['stoned_col',1,t=>{stoneD.map=t;stoneD.color.set('#f3e9da');stoneD.needsUpdate=true;MECH.wallTex&&MECH.wallTex(t)}],['stoned_nor',0,t=>{stoneD.normalMap=t;stoneD.normalScale.set(.8,.8);stoneD.needsUpdate=true;MECH.wallNor&&MECH.wallNor(t)}]);
bakeStatic([BELLG.userData.g,MECH.fly,MECH.g1,MECH.g2,MECH.g3,MECH.cw,...MECH.more.map(w=>w[0]),...KEEPFLAG,...clouds,sunF,sunH,MAPM.hills,CASTLE.keep]);

if(MECH.bake)MECH.bake();if(BELLG.userData.piv){BELLG.userData.piv.userData.keep=true;bake(BELLG.userData.g)}
// ---------- Kaito's sport bike ----------
const K=new T.Group(), B=new T.Group();K.add(B);S.add(K);
const paint=rim(phys('#7b3cff',{roughness:.22,metalness:.05,clearcoat:1,clearcoatRoughness:.04}),'#e2d4ff',.35);
const yel=rim(phys('#ffc21f',{roughness:.25}),'#fff3b0',.3), wht=rim(phys('#f7f7fb',{roughness:.3}),'#ffffff',.25);
const dark=mat('#2a2f42',{roughness:.5}), chrome=mat('#ffffff',{roughness:.08,metalness:1}), satin=mat('#c9d0da',{roughness:.3,metalness:.9});
const treadT=canvasTex(16,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#8e929c';for(let y=0;y<h;y+=16){g.fillRect(0,y,w*.45,5);g.fillRect(w*.55,y+8,w*.45,5)}});treadT.repeat.set(1,3);
const tyreM=mat('#2b2d33',{map:treadT,roughness:.9,envMapIntensity:.15});
function tyreGeo(R,w){const ri=R*.62,pts=[[ri,-w/2],[R-.15,-w/2],[R-.05,-w/2+.06],[R,-w/2+.17],[R,w/2-.17],[R-.05,w/2-.06],[R-.15,w/2],[ri,w/2]].map(([x,y])=>new T.Vector2(x,y));return new T.LatheGeometry(pts,40)}
const wheels=[];let frontPiv;
[[1.2,.5,.34,1],[-1.05,.53,.42,0]].forEach(([z,r,w,f])=>{const piv=new T.Group();piv.position.set(0,r,z);B.add(piv);const sp=new T.Group();piv.add(sp);
  add(tyreGeo(r,w),tyreM,sp).rotation.z=Math.PI/2;
  add(new T.CylinderGeometry(r*.64,r*.64,w*.55,32),yel,sp).rotation.z=Math.PI/2;
  for(let k=0;k<5;k++){const sp2=add(RB(.07,r*1.1,.12,.03,2),yel,sp,0,0,0);sp2.rotation.x=k/5*Math.PI*2}
  add(new T.CylinderGeometry(r*.2,r*.2,w*.75,16),satin,sp).rotation.z=Math.PI/2;
  if(f){add(new T.CylinderGeometry(r*.5,r*.5,.03,32),chrome,sp,.2,0,0).rotation.z=Math.PI/2}
  wheels.push({sp,r});if(f)frontPiv=piv});
// fork
const fork=new T.Group();fork.position.set(0,.5,1.2);B.add(fork);
[-1,1].forEach(s=>{const t=add(new T.CylinderGeometry(.055,.06,1.05,12),chrome,fork,s*.24,.5,-.2);t.rotation.x=-.4;add(new T.CylinderGeometry(.075,.075,.45,12),yel,fork,s*.24,.15,-.03).rotation.x=-.4});
// body: front cowl, screen, headlight, tank, side panels, belly, seat, tail
add(new T.CapsuleGeometry(.34,.55,10,24),paint,B,0,1.12,.95).rotation.x=Math.PI/2-.55;
add(new T.SphereGeometry(.3,24,16),paint,B,0,1.0,1.18).scale.set(1.25,.95,1.1);
add(new T.SphereGeometry(.15,20,14),glow('#fff7d6',1.2),B,0,1.0,1.46,false).scale.set(1.2,1,.6);
add(new T.SphereGeometry(.34,24,12,0,Math.PI*2,0,Math.PI*.5),phys('#7fd6ff',{roughness:.05,transparent:true,opacity:.55,clearcoat:1}),B,0,1.32,.92,false).scale.set(.95,1.1,.55);
add(new T.SphereGeometry(.4,28,20),paint,B,0,1.25,.38).scale.set(.95,.72,1.3);
add(RB(.12,.06,.7,.03,2),yel,B,0,1.52,.38,false);
[-1,1].forEach(s=>{const pnl=add(RB(.18,.62,1.15,.08),paint,B,s*.33,.92,.45);pnl.rotation.z=s*.06});
const numT=canvasTex(128,128,(g)=>{g.fillStyle='#fff';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.fillStyle='#ffc21f';g.beginPath();g.arc(64,64,50,0,7);g.fill();g.font='84px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1b2a4a';g.fillText('7',64,70)});
[-1,1].forEach(s=>add(new T.CircleGeometry(.2,28),mat('#fff',{map:numT,roughness:.35}),B,s*.43,.95,.5,false).rotation.y=s*Math.PI/2);
add(RB(.5,.4,.75,.12),dark,B,0,.66,.15);
add(RB(.42,.14,.75,.07),dark,B,0,1.27,-.42);
add(new T.CapsuleGeometry(.3,.6,10,24),paint,B,0,1.3,-.95).rotation.x=Math.PI/2+.32;
[-1,1].forEach(s=>{const fin=add(RB(.12,.34,.75,.05,2),yel,B,s*.27,1.32,-1.0);fin.rotation.x=.3});
add(RB(.5,.12,.16,.05,2),glow('#ff3a3a',1.6),B,0,1.48,-1.36,false);
const plate=add(new T.PlaneGeometry(.42,.32),mat('#fff',{map:numT,roughness:.35}),B,0,1.08,-1.5,false);plate.rotation.y=Math.PI;plate.rotation.x=-.2;
add(new T.SphereGeometry(.58,28,14,0,Math.PI*2,0,Math.PI*.42),paint,B,0,.62,-1.05).scale.set(.48,1,1);
// swingarm, rear hugger, exhaust
[-1,1].forEach(s=>{const sa=add(RB(.08,.14,1.05,.04,2),satin,B,s*.2,.6,-.55);sa.rotation.x=.08});
add(new T.TorusGeometry(.6,.09,8,24,Math.PI*.6),dark,B,0,.53,-1.05,false).rotation.set(0,Math.PI/2,Math.PI*.35);
const ex=new T.Group();ex.position.set(.28,.82,-.95);ex.rotation.x=-.25;B.add(ex);add(new T.CylinderGeometry(.11,.13,.75,20),chrome,ex).rotation.x=Math.PI/2;add(new T.TorusGeometry(.11,.025,8,20),dark,ex,0,0,-.38,false);

// handlebar, pegs
const bar=new T.Group();bar.position.set(0,1.38,.78);B.add(bar);[-1,1].forEach(s=>{add(new T.CylinderGeometry(.035,.035,.32,10),satin,bar,s*.24,0,0).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.05,.05,.16,12),dark,bar,s*.44,0,0).rotation.z=Math.PI/2});
[-1,1].forEach(s=>add(new T.CylinderGeometry(.04,.04,.22,10),satin,B,s*.33,.62,-.32).rotation.z=Math.PI/2);
// contact: one soft blob for the bike and tight dark patches right under each tyre
const blob=new T.Mesh(new T.PlaneGeometry(2.2,4.2),new T.MeshBasicMaterial({map:softT,color:'#000',transparent:true,opacity:.5,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.set(0,.065,0);K.add(blob);
const contact=[1.2,-1.05].map(z=>{const m=new T.Mesh(new T.PlaneGeometry(.7,1.0),new T.MeshBasicMaterial({map:softT,color:'#000',transparent:true,opacity:.75,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,.07,z);K.add(m);return m});

// ---------- Kaito: recognisable from behind (spiky navy hair with cyan tips, goggle strap, pink scarf, navy jacket with cyan stripes and a big K) ----------
const skin=rim(mat('#ffd6bd',{roughness:.45}),'#ffe8d8',.3), jacketM=rim(phys('#f4f6ff',{roughness:.42,clearcoat:.35}),'#bfeaff',.35), navyM=rim(phys('#2a3a8c',{roughness:.45,clearcoat:.35}),'#8fdcff',.5), hair=rim(phys('#3550e6',{roughness:.3,clearcoat:.8,clearcoatRoughness:.15}),'#86b8ff',.55), glove=rim(phys('#2a3a8c',{roughness:.4,clearcoat:.3}),'#8fdcff',.4), cyan=glow('#29e0ff',1.1), pants=rim(mat('#2b2f45',{roughness:.6}),'#9fb0ff',.25);
const RD=new T.Group();RD.position.set(0,1.32,-.4);B.add(RD); // pivot at the hips: the upper body leans from here
const UB=new T.Group();RD.add(UB);
// legs (stay with the bike): hip -> knee -> foot on the peg
[-1,1].forEach(s=>{const hip=v3(s*.2,0,0),kn=v3(s*.36,-.05,.42),ft=v3(s*.34,-.66,.1);limb(hip,kn,.15,pants,RD);limb(kn,ft,.13,pants,RD);add(RB(.2,.22,.42,.08),wht,RD,ft.x,ft.y-.04,ft.z+.08)});
add(new T.SphereGeometry(.27,20,14),pants,RD,0,.02,-.05).scale.set(1.35,.8,1.1);
// torso leaning forward
const torso=add(new T.CapsuleGeometry(.33,.42,10,22),jacketM,UB,0,.38,.22);torso.rotation.x=.85;torso.scale.set(1.22,1,.92);
const backT=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#f4f6ff';g.fillRect(0,0,w,h);g.fillStyle='#2a3a8c';g.fillRect(0,0,w,h*.16);g.fillStyle='#29e0ff';g.fillRect(w*.18,0,w*.08,h);g.fillRect(w*.74,0,w*.08,h);g.fillStyle='#ff4f9a';g.beginPath();g.arc(w/2,h*.5,62,0,7);g.fill();g.fillStyle='#ffffff';g.beginPath();g.arc(w/2,h*.5,52,0,7);g.fill();g.font='96px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ff4f9a';g.fillText('K',w/2,h*.53)});
const back=add(new T.SphereGeometry(.4,32,20,0,Math.PI*2,0,Math.PI*.5),rim(phys('#ffffff',{map:backT,roughness:.45,clearcoat:.3}),'#8fdcff',.4),UB,0,.42,.12,false);back.rotation.x=.85-Math.PI/2-.1;back.scale.set(1.12,.35,1.12);
[-1,1].forEach(s=>add(new T.SphereGeometry(.21,20,14),navyM,UB,s*.36,.62,.46));
add(new T.TorusGeometry(.2,.08,12,28),wht,UB,0,.72,.58).rotation.x=Math.PI/2-.4;
// arms to the grips
const grips=[];let kArmBar=null;[-1,1].forEach(s=>{let PA=UB;if(s<0){kArmBar=new T.Group();UB.add(kArmBar);PA=kArmBar}const sh=v3(s*.38,.6,.46),el=v3(s*.5,.28,.78),gr=v3(s*.44,.06,1.18);limb(sh,el,.13,jacketM,PA);limb(el,gr,.115,jacketM,PA);add(new T.TorusGeometry(.12,.04,10,20),cyan,PA,el.x,el.y,el.z,false).rotation.x=.5;grips.push(add(new T.SphereGeometry(.16,20,14),glove,PA,gr.x,gr.y,gr.z))});
const kHold=holdArm(UB,jacketM,glove,-1,1.05);
// head
const headG=new T.Group();headG.position.set(0,.9,.9);headG.scale.setScalar(1.25);UB.add(headG);
add(new T.SphereGeometry(.4,44,32),skin,headG).scale.set(.97,1,1);
add(new T.SphereGeometry(.2,24,16),skin,headG,0,-.2,.16).scale.set(1,.8,1);
[-1,1].forEach(s=>{add(new T.SphereGeometry(.125,28,20),mat('#fff',{roughness:.1}),headG,s*.15,0,.33,false).scale.set(.85,1.3,.45);
  add(new T.SphereGeometry(.09,24,16),mat('#18a8ff',{roughness:.08,emissive:'#0a5bd0',emissiveIntensity:.5}),headG,s*.145,-.015,.378,false).scale.set(.85,1.22,.4);
  add(new T.SphereGeometry(.048,16,10),mat('#0b1030',{roughness:.1}),headG,s*.145,-.02,.398,false).scale.set(.85,1.2,.4);
  add(new T.SphereGeometry(.028,10,8),glow('#ffffff',1),headG,s*.125,.035,.41,false);
  add(new T.BoxGeometry(.16,.032,.04),hair,headG,s*.15,.155,.365,false).rotation.z=s*.25;
  add(new T.SphereGeometry(.06,12,8),mat('#ff9aa8',{roughness:.6,transparent:true,opacity:.55}),headG,s*.25,-.13,.33,false).scale.set(1,.55,.3);
  add(new T.SphereGeometry(.09,14,10),skin,headG,s*.38,-.02,0).scale.set(.5,1,.8)});
add(new T.TorusGeometry(.065,.018,8,16,Math.PI),mat('#8a2a3a'),headG,0,-.16,.355,false).rotation.z=Math.PI;
add(new T.SphereGeometry(.44,40,24,0,Math.PI*2,0,Math.PI*.6),hair,headG,0,.05,-.04).rotation.x=-.35;
// big swept-back spikes, cyan tips: the silhouette from behind
const spikes=[[0,.36,-.2,-1.35,0,.62],[.2,.3,-.22,-1.45,.45,.55],[-.2,.3,-.22,-1.45,-.45,.55],[.32,.1,-.24,-1.6,1.0,.46],[-.32,.1,-.24,-1.6,-1.0,.46],[0,.44,.08,-.75,0,.5],[.22,.4,.08,-.7,.6,.42],[-.22,.4,.08,-.7,-.6,.42],[.12,.08,-.38,-1.9,.35,.36],[-.12,.08,-.38,-1.9,-.35,.36],
  [.12,.24,.3,.55,.3,.3],[-.12,.24,.3,.55,-.3,.3],[0,.3,.28,.45,0,.32],[.34,0,.15,.2,1.4,.3],[-.34,0,.15,.2,-1.4,.3]];
const hairBits=spikes.map(([x,y,z,rx,rz,l])=>{const c=add(new T.ConeGeometry(.15,l,18),hair,headG,x,y,z);c.rotation.set(rx,0,rz);c.scale.z=.55;add(new T.ConeGeometry(.055,l*.32,12),cyan,c,0,l*.34,0,false);return c});
// goggles on the forehead, strap around the back
const gg=new T.Group();gg.position.set(0,.27,.22);gg.rotation.x=-.55;headG.add(gg);
add(new T.TorusGeometry(.415,.035,10,48),dark,headG,0,.2,0).rotation.x=Math.PI/2-.35;
[-1,1].forEach(s=>{add(new T.CylinderGeometry(.11,.11,.08,28),wht,gg,s*.13,0,0).rotation.x=Math.PI/2;add(new T.CircleGeometry(.085,28),phys('#ff9a2f',{roughness:.05,metalness:.2,emissive:'#7a3000',emissiveIntensity:.4}),gg,s*.13,0,.045,false)});
// scarf: chain of segments that trails in the wind
const scarf=[];let sp0=UB;const scM=rim(mat('#ff4f9a',{roughness:.5}),'#ffc0dc',.45);for(let i=0;i<4;i++){const g=new T.Group();g.position.set(i?0:.1,i?0:.75,i?-.36:.46);sp0.add(g);add(RB(.3-i*.03,.07,.4,.03,2),scM,g,0,0,-.18);scarf.push(g);sp0=g}
// ---------- the eleven rivals: own characters on own bikes (identical physics, looks only) ----------
// bake(): merges the static meshes of a model into one mesh per material, so twelve riders stay cheap to draw
function bake(root){const keeps=[];root.traverse(o=>{if(o!==root&&o.userData.keep)keeps.push(o)});keeps.reverse().forEach(mergeInto);mergeInto(root)}
function mergeInto(g){g.updateMatrixWorld(true);const inv=new T.Matrix4().copy(g.matrixWorld).invert(),buckets=new Map(),rm=[];
  (function walk(o){for(const c of o.children){if(c.userData.keep||c.userData.merged)continue;
    if(c.isMesh&&!c.userData.nomerge){const m=new T.Matrix4().multiplyMatrices(inv,c.matrixWorld);let geo=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();geo.applyMatrix4(m);
      for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')geo.deleteAttribute(k);
      if(!geo.attributes.uv)geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
      const key=c.material.uuid+(c.castShadow?'s':'');if(!buckets.has(key))buckets.set(key,{m:c.material,cs:c.castShadow,g:[]});buckets.get(key).g.push(geo);rm.push(c)}
    walk(c)}})(g);
  rm.forEach(c=>c.parent&&c.parent.remove(c));
  for(const b of buckets.values()){const me=new T.Mesh(mergeGeometries(b.g),b.m);me.castShadow=b.cs;me.receiveShadow=true;me.userData.merged=true;g.add(me)}}
const MC=new Map();const M=(c,o={},kind='s')=>{const k=c+kind+JSON.stringify(o);if(!MC.has(k))MC.set(k,kind==='p'?rim(phys(c,{roughness:.25,clearcoat:1,clearcoatRoughness:.06,...o}),'#ffffff',.3):kind==='g'?glow(c,o.i||1.4):mat(c,o));return MC.get(k)};
const keepG=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);g.userData.keep=true;parent.add(g);return g};
const TYRE=[tyreGeo(.5,.34),tyreGeo(.53,.42)];
// generic sport-bike chassis; tail() adds the bike's own rear silhouette
function mkBike(o){const K=new T.Group(),B=new T.Group();K.add(B);S.add(K);
  const paint=M(o.paint,{},'p'),acc=M(o.acc,{},'p'),dk=M('#2a2f42',{roughness:.5}),metal=M('#d5dae2',{roughness:.25,metalness:.9});
  const wheels=[];[[1.2,.5,0],[-1.05,.53,1]].forEach(([z,r,k])=>{const piv=new T.Group();piv.position.set(0,r,z);B.add(piv);const sp=keepG(piv);
    add(TYRE[k],tyreM,sp).rotation.z=Math.PI/2;add(new T.CylinderGeometry(r*.64,r*.64,k?.24:.2,24),M(o.rim||o.acc,{},'p'),sp).rotation.z=Math.PI/2;
    for(let q=0;q<4;q++)add(RB(.07,r*1.1,.1,.03,2),M(o.rim||o.acc,{},'p'),sp).rotation.x=q/4*Math.PI;wheels.push({sp,r})});
  [-1,1].forEach(s=>{const t=add(new T.CylinderGeometry(.055,.06,1.05,10),metal,B,s*.24,1,1.0);t.rotation.x=-.4});
  if(!o.noBody){add(new T.CapsuleGeometry(.32,.5,8,18),paint,B,0,1.12,.95).rotation.x=Math.PI/2-.55;add(new T.SphereGeometry(.4,22,16),paint,B,0,1.22,.38).scale.set(.92,.7,1.25)}
  add(RB(.42,.14,.75,.07),dk,B,0,1.27,-.42);add(RB(.46,.38,.7,.12),dk,B,0,.66,.15);
  [-1,1].forEach(s=>{add(RB(.08,.14,1.05,.04,2),metal,B,s*.2,.6,-.55);add(new T.CylinderGeometry(.04,.04,.22,8),metal,B,s*.33,.62,-.32).rotation.z=Math.PI/2});
  const bar=new T.Group();bar.position.set(0,1.38,.78);B.add(bar);[-1,1].forEach(s=>add(new T.CylinderGeometry(.035,.035,.62,8),metal,bar,s*.14,0,0).rotation.z=Math.PI/2);
  const blob=new T.Mesh(new T.PlaneGeometry(2,4),new T.MeshBasicMaterial({map:softT,color:'#000',transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.y=.065;K.add(blob);
  o.tail&&o.tail(B,paint,acc,dk,metal);
  // rider skeleton: hips on the seat, legs to the pegs, upper body leans from the hips
  const RD=new T.Group();RD.position.set(0,1.32,-.4);B.add(RD);const UB=keepG(RD);
  const leg=M(o.leg||'#333a4f',{roughness:.6});[-1,1].forEach(s=>{const hip=v3(s*.2,0,0),kn=v3(s*.36,-.05,.42),ft=v3(s*.34,-.66,.1);limb(hip,kn,.14,leg,RD);limb(kn,ft,.12,leg,RD);add(RB(.2,.2,.4,.08),M(o.boot||'#f4f4f4'),RD,ft.x,ft.y-.04,ft.z+.08)});
  const body=M(o.body,{},'p'),hand=M(o.hand||o.body,{},'p');
  if(!o.noTorso){const tor=add(new T.CapsuleGeometry(.31,.4,8,16),body,UB,0,.38,.22);tor.rotation.x=.85;tor.scale.set(1.2*(o.tw||1),1,.92)}
  let armBar=null;if(!o.noArms)[-1,1].forEach(s=>{const PA=s<0?(armBar=keepG(UB)):UB;const sh=v3(s*.36,.6,.46),el=v3(s*.5,.28,.78),gr=v3(s*.44,.06,1.18);limb(sh,el,.12,o.arm?M(o.arm,{},'p'):body,PA);limb(el,gr,.105,o.arm?M(o.arm,{},'p'):body,PA);add(new T.SphereGeometry(.15,14,10),hand,PA,gr.x,gr.y,gr.z)});
  const hold=holdArm(UB,o.arm?M(o.arm,{},'p'):body,hand,-1,o.tw||1);
  const head=keepG(UB,0,.92,.86);
  const anim=[];o.rider&&o.rider({UB,head,RD,B,K,anim,body,M});
  bake(K);
  return {K,B,UB,head,wheels,anim,col:o.paint,armBar,hold}}

const RIVALS=[
 {name:'Riff',paint:'#1db8b2',acc:'#f4f0e2',rim:'#0f6f78',body:'#22c4bd',leg:'#178f8b',boot:'#e9fbf8',noArms:false,
  tail:(B,p,a)=>{add(RB(2.1,.09,.7,.04,2),p,B,0,1.3,-1.15);[-1,1].forEach(s=>{const t=add(RB(.5,.08,.55,.04,2),a,B,s*1.15,1.42,-1.15);t.rotation.z=s*.45});add(RB(.5,.1,.12,.04,2),M('#ff6a3a',{i:1.6},'g'),B,0,1.36,-1.52,false)},
  rider:({UB,head,anim,body,M})=>{const top=add(new T.SphereGeometry(.5,24,14),body,UB,0,.55,.35);top.scale.set(1.3,.42,1.1);
   add(new T.SphereGeometry(.48,20,12),M('#f6fbfb'),UB,0,.45,.37).scale.set(1.15,.3,1);
   [-1,1].forEach(s=>{const f=keepG(UB,s*.55,.55,.35);const w=add(new T.SphereGeometry(.6,18,10),body,f,s*.5,0,-.05);w.scale.set(1,.12,.7);anim.push((r,t)=>f.rotation.z=s*(Math.sin(t*5+s)*.35+.1))});
   [-1,1].forEach(s=>{const h=add(new T.CapsuleGeometry(.06,.3,6,8),body,head,s*.2,.05,.05);h.rotation.x=-.9;h.rotation.z=s*.3});
   add(new T.SphereGeometry(.3,18,12),body,head,0,-.05,-.05).scale.set(1.3,.55,1);
   const tl=add(new T.CylinderGeometry(.02,.05,1.2,8),body,UB,0,.55,-.65);tl.rotation.x=1.2}},
 {name:'Knospa',paint:'#f3ecd8',acc:'#3fae4f',rim:'#3fae4f',body:'#4fbf55',leg:'#3a8f40',boot:'#3a8f40',noTorso:true,arm:'#4fbf55',hand:'#7ed36a',
  tail:(B,p,a)=>{[-1,1].forEach(s=>{const t=add(new T.TorusGeometry(.75,.06,8,28,Math.PI*1.2),a,B,s*.3,.95,-.25);t.rotation.y=Math.PI/2;t.rotation.z=-.3});add(new T.SphereGeometry(.34,20,14),p,B,0,1.2,-1.05).scale.set(1,.7,1.3);add(new T.SphereGeometry(.12,12,8),M('#ff4a4a',{i:1.6},'g'),B,0,1.3,-1.45,false)},
  rider:({UB,head,anim,M})=>{const pot=M('#e46f4c',{roughness:.35},'p');add(new T.CylinderGeometry(.42,.32,.55,24),pot,UB,0,.12,-.05);add(new T.TorusGeometry(.42,.06,8,24),M('#fff6ea',{},'p'),UB,0,.38,-.05).rotation.x=Math.PI/2;
   add(new T.CylinderGeometry(.12,.12,.12,16),M('#6b4a2e'),UB,0,.4,-.05);const st=add(new T.CapsuleGeometry(.08,.6,6,10),M('#4fbf55',{},'p'),UB,0,.78,.2);st.rotation.x=.7;
   const g=M('#4fbf55',{},'p'),inner=M('#ff5a6e',{roughness:.4});[-1,1].forEach(s=>{const j=keepG(head,0,0,0);const shell=add(new T.SphereGeometry(.36,20,12,0,Math.PI*2,0,Math.PI/2),g,j,0,0,0);shell.rotation.x=s>0?0:Math.PI;add(new T.SphereGeometry(.33,18,10,0,Math.PI*2,0,Math.PI/2),inner,j,0,s*-.01,0).rotation.x=s>0?0:Math.PI;
     for(let k=0;k<5;k++){const a=k/5*Math.PI*2;add(new T.ConeGeometry(.04,.12,6),M('#ffffff'),j,Math.cos(a)*.3,s*-.02,Math.sin(a)*.3).rotation.x=s>0?Math.PI:0}
     anim.push((r,t)=>j.rotation.x=s*(.2+Math.max(0,Math.sin(t*3+s))*.25))});
   [-1,1].forEach(s=>{const lf=add(new T.SphereGeometry(.35,14,8),g,UB,s*.32,.35,.75);lf.scale.set(.35,.08,1)})}},
 {name:'Kobalt',paint:'#2c3448',acc:'#ff8a1f',rim:'#9aa3b3',body:'#1d3a8f',leg:'#1a2b5e',boot:'#9aa3b3',hand:'#9aa3b3',noBody:true,
  tail:(B,p,a,d,m)=>{[[0,1.05,.7,.6,.12,1.1],[0,.85,-.2,.5,.1,1.2]].forEach(([x,y,z,w,h,l])=>{const f=add(new T.BoxGeometry(w,h,l),p,B,x,y,z);f.rotation.x=-.25});[-1,1].forEach(s=>{const b=add(new T.BoxGeometry(.08,.08,1.4),p,B,s*.28,1.05,-.6);b.rotation.x=.35});
   add(new T.CylinderGeometry(.07,.07,.75,10),m,B,0,1.0,-.7).rotation.x=.9;for(let k=0;k<7;k++)add(new T.TorusGeometry(.13,.03,6,14),a,B,0,.86+k*.045,-.6-k*.06).rotation.x=Math.PI/2+.9;
   add(new T.BoxGeometry(.55,.18,.5),p,B,0,1.3,-1.1);add(new T.BoxGeometry(.4,.08,.05),M('#ff3030',{i:1.8},'g'),B,0,1.33,-1.36,false)},
  rider:({UB,head,M})=>{add(RB(.7,.55,.6,.1),M('#1d3a8f',{},'p'),UB,0,.45,.3).rotation.x=.6;const cu=M('#c8743a',{metalness:.8,roughness:.25});
   add(new T.SphereGeometry(.34,18,12),cu,UB,.5,.72,.42);add(new T.TorusGeometry(.32,.07,8,20),cu,UB,.5,.72,.42).rotation.y=Math.PI/2;add(new T.SphereGeometry(.2,14,10),M('#1d3a8f',{},'p'),UB,-.38,.66,.44);
   add(RB(.55,.5,.55,.12),M('#2a4bb0',{},'p'),head,0,0,0);add(RB(.5,.08,.05,.03),M('#39e6ff',{i:1.8},'g'),head,0,.02,.28,false);add(new T.CylinderGeometry(.02,.02,.3,6),M('#c8743a',{metalness:.8}),head,.18,.38,-.05)}},
 {name:'Fenn',paint:'#f2e6cf',acc:'#d8432a',rim:'#d8432a',body:'#c8532a',leg:'#5a3a2a',boot:'#2a2a2a',hand:'#2a2a2a',
  tail:(B,p,a,d,m)=>{add(new T.CapsuleGeometry(.22,.6,8,14),a,B,0,1.3,-.95).rotation.x=Math.PI/2+.25;const ex=add(new T.CylinderGeometry(.09,.1,1.1,12),m,B,.32,1.25,-.75);ex.rotation.x=-.8;add(RB(.42,.32,.05,.04),M('#ffffff'),B,0,1.12,-1.35);add(new T.CircleGeometry(.1,14),M('#ff3030',{i:1.6},'g'),B,0,1.38,-1.25,false).rotation.y=Math.PI},
  rider:({UB,head,anim,body,M})=>{add(new T.SphereGeometry(.34,20,14),body,head,0,0,0);add(new T.SphereGeometry(.2,14,10),M('#f6eee0'),head,0,-.12,.2);
   [-1,1].forEach(s=>{const e=add(new T.ConeGeometry(.13,.42,4),body,head,s*.2,.36,-.02);e.rotation.z=-s*.25;add(new T.ConeGeometry(.06,.14,4),M('#1b1b1b'),head,s*.26,.55,-.02).rotation.z=-s*.25});
   const sc=keepG(UB,0,.72,.5);add(RB(.5,.12,.3,.05),M('#2fb7a8',{},'p'),sc,0,0,0);const tail=keepG(sc,0,0,-.15);add(RB(.18,.05,.5,.03,2),M('#2fb7a8',{},'p'),tail,0,0,-.25);anim.push((r,t)=>{tail.rotation.y=Math.sin(t*11)*.3;tail.rotation.x=.25*(1-r.spd/MAX)});
   const tl=keepG(UB,0,.2,-.25);const tt=add(new T.CapsuleGeometry(.17,.6,6,10),body,tl,0,0,-.35);tt.rotation.x=Math.PI/2-.3;add(new T.SphereGeometry(.16,12,8),M('#f6eee0'),tl,0,-.18,-.75);anim.push((r,t)=>tl.rotation.y=Math.sin(t*6)*.25)}},
 {name:'Miso',paint:'#cfd5dc',acc:'#e9edf2',rim:'#8c939e',body:'#8a8f99',leg:'#5d616b',boot:'#2a2a2a',hand:'#2a2a2a',noBody:true,
  tail:(B,p,a,d,m)=>{const st=M('#d6dce3',{metalness:.85,roughness:.2});add(new T.SphereGeometry(.5,24,16),st,B,0,1.15,.6).scale.set(.9,.75,1.2);add(new T.SphereGeometry(.45,24,16),st,B,0,1.2,-.95).scale.set(.95,.8,1.1);
   [-1,1].forEach(s=>{add(new T.CylinderGeometry(.07,.07,.4,12),st,B,s*.22,.95,-1.35).rotation.x=Math.PI/2+.2});add(new T.SphereGeometry(.09,10,8),M('#ff4040',{i:1.6},'g'),B,0,1.32,-1.4,false)},
  rider:({UB,head,anim,B,body,M})=>{add(new T.SphereGeometry(.45,22,14),body,UB,0,.45,.3).scale.set(1.05,1,.9);add(new T.SphereGeometry(.33,20,14),body,head,0,0,0);
   [-1,1].forEach(s=>add(new T.SphereGeometry(.11,12,8),M('#3b3d44'),head,s*.24,.25,-.05).scale.set(1,1,.5));
   const hat=add(new T.CylinderGeometry(.2,.17,.32,18),M('#ffffff'),head,.06,.42,0);hat.rotation.z=-.35;add(new T.SphereGeometry(.24,16,10),M('#ffffff'),head,.13,.6,0).scale.set(1,.6,1);
   const tl=keepG(UB,0,.15,-.2);for(let k=0;k<5;k++)add(new T.SphereGeometry(.15-k*.012,12,8),M(k%2?'#3b3d44':'#b9bdc6'),tl,0,k*.08,-.15-k*.13);anim.push((r,t)=>tl.rotation.y=Math.sin(t*5)*.3);
   const steam=[-1,1].map(s=>{const p=add(new T.SphereGeometry(.12,10,8),mat('#ffffff',{transparent:true,opacity:.6}),B,s*.22,1.0,-1.6,false);p.userData.nomerge=true;return p});anim.push((r,t)=>steam.forEach((p,i)=>{const k=(t*1.6+i*.5)%1;p.position.set(p.position.x,1+k*.6,-1.6-k*.4);p.scale.setScalar(.6+k*1.4);p.material.opacity=.6*(1-k)}))}},
 {name:'Vela',paint:'#2c2142',acc:'#7a4fd8',rim:'#c9a23a',body:'#4a2f78',leg:'#2c2142',boot:'#e9dcc0',hand:'#e9dcc0',
  tail:(B,p,a)=>{add(new T.CapsuleGeometry(.18,.7,8,14),p,B,0,1.28,-.95).rotation.x=Math.PI/2+.25;[-1,1].forEach(s=>{const c=add(new T.TorusGeometry(.17,.035,8,20,Math.PI),M('#ffcf5a',{i:1.8},'g'),B,s*.14,1.32,-1.36,false);c.rotation.z=s*Math.PI/2})},
  rider:({UB,head,anim,body,M})=>{add(new T.TorusGeometry(.3,.13,10,20),M('#f2e6cc',{roughness:.9}),UB,0,.72,.55).rotation.x=Math.PI/2-.4;add(new T.SphereGeometry(.3,18,12),M('#5a3a8a',{},'p'),head,0,0,0);
   [-1,1].forEach(s=>{const an=add(new T.CylinderGeometry(.015,.02,.5,6),M('#f2e6cc'),head,s*.12,.38,.05);an.rotation.z=-s*.5;an.rotation.x=-.3;add(new T.SphereGeometry(.05,8,6),M('#f2e6cc'),head,s*.27,.6,-.02)});
   const wingT=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#8a5cd8';g.fillRect(0,0,w,h);g.fillStyle='#5a35a8';g.fillRect(0,h*.7,w,h*.3);g.fillStyle='#ffcf5a';g.beginPath();g.arc(w*.5,h*.45,26,0,7);g.fill();g.fillStyle='#2c2142';g.beginPath();g.arc(w*.5,h*.45,12,0,7);g.fill()});
   const wm=new T.MeshStandardMaterial({map:wingT,roughness:.6,side:T.DoubleSide});[-1,1].forEach(s=>{const wg=keepG(UB,s*.1,.62,.2);const w=add(new T.CircleGeometry(.62,24),wm,wg,s*.55,.15,0);w.rotation.x=-Math.PI/2+.55;w.scale.set(1,1.25,1);anim.push((r,t)=>wg.rotation.z=s*(.15+Math.sin(t*7+s)*.12))})}},
 {name:'Basalt',paint:'#3b3f46',acc:'#585e68',rim:'#ff8a2a',body:'#7d7a74',leg:'#5f5c57',boot:'#5f5c57',noBody:true,tw:1.25,
  tail:(B,p,a)=>{const fM=M('#3b3f46',{flatShading:true,roughness:.5,metalness:.3});[[0,1.15,.75,.5,.4,.7],[0,1.25,-.15,.45,.3,.6],[0,1.25,-.95,.5,.36,.6]].forEach(([x,y,z,sx,sy,sz])=>{const f=add(new T.DodecahedronGeometry(1,0),fM,B,x,y,z);f.scale.set(sx,sy,sz)});add(new T.BoxGeometry(.4,.1,.06),M('#ff8a2a',{i:2},'g'),B,0,1.42,-1.45,false)},
  rider:({UB,head,M})=>{const rk=M('#8a857c',{flatShading:true,roughness:.9});[[-.5,.62,.4,.38],[.5,.62,.4,.38],[0,.4,.2,.42],[0,.2,.0,.32]].forEach(([x,y,z,s])=>{const r=add(new T.DodecahedronGeometry(s,0),rk,UB,x,y,z);r.rotation.set(x,y,z)});
   const cr=M('#ff9a3a',{i:2.2},'g');[[-.15,.45,-.05,.5,.04],[.15,.3,-.05,.35,.04],[0,.55,-.1,.04,.3]].forEach(([x,y,z,w,h])=>add(new T.BoxGeometry(w,h,.04),cr,UB,x,y,z-.12,false).rotation.x=.6);
   add(new T.DodecahedronGeometry(.26,0),rk,head,0,-.15,-.1);[-1,1].forEach(s=>add(new T.BoxGeometry(.06,.04,.02),cr,head,s*.08,-.12,.14,false))}},
 {name:'Nori',paint:'#0f6f78',acc:'#e9b44c',rim:'#e9b44c',body:'#ff6a55',leg:'#ff6a55',boot:'#ff6a55',noBody:true,noTorso:true,arm:'#ff6a55',
  tail:(B,p,a)=>{add(new T.CapsuleGeometry(.42,1.2,10,20),p,B,0,1.12,0).rotation.x=Math.PI/2;add(new T.TorusGeometry(.26,.06,10,24),a,B,0,1.15,-1.03);add(new T.CircleGeometry(.22,24),M('#7fe6ff',{i:.9},'g'),B,0,1.15,-1.05,false).rotation.y=Math.PI;
   [-1,1].forEach(s=>add(new T.ConeGeometry(.12,.3,10),a,B,s*.36,1.05,-.85).rotation.x=-Math.PI/2)},
  rider:({UB,head,anim,body,M})=>{const hd=keepG(UB,0,.8,.2);add(new T.SphereGeometry(.48,24,16),body,hd,0,.1,-.1).scale.set(1,1.2,1);for(let k=0;k<6;k++)add(new T.SphereGeometry(.06,8,6),M('#ff9c8a'),hd,Math.cos(k)*.4,-.05+k*.06,-.32+Math.sin(k)*.05);
   add(new T.TorusGeometry(.49,.04,8,28),M('#7a4a2a'),hd,0,.05,-.1).rotation.x=Math.PI/2-.1;[-1,1].forEach(s=>add(new T.CylinderGeometry(.11,.11,.08,16),M('#e9b44c',{metalness:.7,roughness:.2}),hd,s*.18,.05,.35).rotation.x=Math.PI/2);
   anim.push((r,t)=>hd.scale.set(1,1+Math.sin(t*4)*.04,1));
   for(let k=0;k<4;k++){const a=(k/4-.375)*1.6,tg=keepG(UB,Math.sin(a)*.4,.3,-.1);const c=add(new T.TorusGeometry(.25,.07,8,14,Math.PI*1.2),body,tg,0,-.2,0);c.rotation.y=a;anim.push((r,t)=>tg.rotation.x=Math.sin(t*4+k)*.25)}}},
 {name:'Orbi',paint:'#7d1f3d',acc:'#ffd0e0',rim:'#ffd0e0',body:'#ff5fa2',leg:'#2a2340',boot:'#ffffff',hand:'#f2c7a8',
  tail:(B,p,a,d)=>{add(new T.CapsuleGeometry(.24,.5,8,14),p,B,0,1.28,-.9).rotation.x=Math.PI/2+.25;add(RB(.72,.42,.2,.05),M('#2b2433'),B,0,1.2,-1.28);
   const reel=M('#f4f4f4');[-1,1].forEach(s=>{add(new T.CylinderGeometry(.11,.11,.04,18),reel,B,s*.17,1.22,-1.39).rotation.x=Math.PI/2;add(new T.CylinderGeometry(.04,.04,.05,8),d,B,s*.17,1.22,-1.41).rotation.x=Math.PI/2});add(new T.BoxGeometry(.6,.06,.02),M('#ff5fa2',{i:1.5},'g'),B,0,1.37,-1.39,false)},
  rider:({UB,head,M})=>{const sk=M('#f2c7a8');add(new T.SphereGeometry(.32,20,14),sk,head,0,0,.02);const hr=M('#3a2338',{},'p');add(new T.SphereGeometry(.35,20,14,0,Math.PI*2,0,Math.PI*.62),hr,head,0,.04,-.02).rotation.x=-.3;
   [-1,1].forEach(s=>{add(new T.SphereGeometry(.13,12,8),hr,head,s*.33,.08,-.18);add(new T.CylinderGeometry(.13,.13,.12,18),M('#d8dde4',{metalness:.9,roughness:.2}),head,s*.34,-.02,0).rotation.z=Math.PI/2});
   add(new T.TorusGeometry(.36,.04,8,24,Math.PI),M('#d8dde4',{metalness:.9,roughness:.2}),head,0,0,0)}},
 {name:'Zapp',paint:'#f1f1ee',acc:'#3a7bff',rim:'#3a3f4c',body:'#ffcc22',leg:'#8a8f99',boot:'#3a3f4c',hand:'#3a3f4c',noTorso:true,
  tail:(B,p,a)=>{add(RB(.5,.32,.8,.06),p,B,0,1.22,-.95);[['#ff3b30',.16],['#3a7bff',-.16],['#ffcc22',0]].forEach(([c,x],k)=>{const cv=new T.CatmullRomCurve3([v3(x,1.0,.4),v3(x*1.6,.8,-.2),v3(x*1.2,1.0,-.7),v3(x,1.2,-1.3)]);add(new T.TubeGeometry(cv,16,.035,6),M(c,{},'p'),B,0,0,0)});add(new T.BoxGeometry(.26,.2,.05),M('#ff3030',{i:2},'g'),B,0,1.3,-1.37,false)},
  rider:({UB,head,anim,M})=>{const y=M('#ffcc22',{},'p');add(RB(.62,.55,.5,.1),y,UB,0,.38,.25).rotation.x=.5;add(RB(.3,.25,.05,.03),M('#3a3f4c'),UB,0,.5,.0).rotation.x=.5;
   add(RB(.52,.42,.46,.1),y,head,0,0,0);add(RB(.42,.24,.04,.04),M('#1d2433'),head,0,.02,.24);const an=keepG(head,.12,.2,0);add(new T.CylinderGeometry(.015,.015,.45,6),M('#3a3f4c'),an,0,.22,0);add(new T.SphereGeometry(.07,10,8),M('#ff3b30',{i:1.2},'g'),an,0,.46,0);
   anim.push((r,t)=>{an.rotation.z=Math.sin(t*9)*.35*(.3+r.spd/MAX);an.rotation.x=Math.sin(t*7)*.15})}},
 {name:'Queen Sirin',paint:'#0f8a5c',acc:'#e9c24a',rim:'#e9c24a',body:'#1e6fd0',leg:'#0f4a8a',boot:'#e9c24a',hand:'#e9c24a',
  tail:(B,p,a)=>{add(new T.CapsuleGeometry(.22,.5,8,14),p,B,0,1.25,-.85).rotation.x=Math.PI/2+.25;for(let k=0;k<3;k++){add(RB(.75-k*.12,.06,.42,.03,2),p,B,0,1.2+k*.14,-1.18-k*.05);add(RB(.75-k*.12,.02,.04,.01,2),a,B,0,1.2+k*.14,-1.4-k*.05)}add(new T.BoxGeometry(.3,.05,.03),M('#ff3030',{i:1.8},'g'),B,0,1.12,-1.32,false)},
  rider:({UB,head,anim,body,M})=>{const nk=add(new T.CapsuleGeometry(.12,.35,6,10),body,UB,0,.8,.55);nk.rotation.x=.3;add(new T.SphereGeometry(.24,18,12),body,head,0,0,0);
   for(let k=-1;k<=1;k++){add(new T.CylinderGeometry(.012,.012,.22,5),M('#0f4a8a'),head,k*.06,.28,-.02);add(new T.SphereGeometry(.04,8,6),M('#38d6c8'),head,k*.06,.4,-.02)}
   const eyeT=canvasTex(64,128,(g,w,h)=>{g.fillStyle='#0f8a5c';g.fillRect(0,0,w,h);g.fillStyle='#e9c24a';g.beginPath();g.ellipse(w/2,h*.28,22,26,0,0,7);g.fill();g.fillStyle='#1e6fd0';g.beginPath();g.ellipse(w/2,h*.28,12,15,0,0,7);g.fill()});
   const fm=new T.MeshStandardMaterial({map:eyeT,roughness:.5,side:T.DoubleSide});const fan=keepG(UB,0,.35,-.2);for(let k=0;k<7;k++){const a=(k-3)*.32,f=add(new T.PlaneGeometry(.3,.9),fm,fan,Math.sin(a)*.4,Math.cos(a)*.45,0);f.rotation.z=-a;f.rotation.x=.25}
   anim.push((r,t)=>fan.rotation.z=Math.sin(t*3)*.06)}}
];
// ---------- particles ----------
const PG=new T.IcosahedronGeometry(.15,1), parts=[];
for(let i=0;i<380;i++){const m=new T.Mesh(PG,new T.MeshBasicMaterial({color:'#fff',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.visible=false;S.add(m);parts.push({m,life:0,v:new T.Vector3(),g:9})}
let pi=0;const tmpV=new T.Vector3();
let FX=1,fxAcc=0; // share of particles drawn (graphics step); deterministic, no random numbers used
function emit(p,c,v,life,sz,grav=9,additive=true){if(FX<1){fxAcc+=FX;if(fxAcc<1)return;fxAcc-=1}const q=parts[pi++%parts.length];q.m.position.copy(p);q.v.copy(v);q.life=q.max=life;q.g=grav;q.m.material.color.set(c);q.m.material.blending=additive?T.AdditiveBlending:T.NormalBlending;q.sz=sz;q.m.scale.setScalar(sz);q.m.visible=true}
// ---------- v19 driving effects: landing dust, tyre marks ----------
function landDust(r,hard){const n=r.me?6+Math.round(hard*6):4;for(let k=0;k<n;k++){const a=k/n*6.283+Math.random()*.5,s=3+hard*3;emit(v3(r.x+Math.sin(a)*.9,r.ey+r.y+.15,r.z+Math.cos(a)*.9),'#d8ccb4',v3(Math.sin(a)*s,.6+Math.random(),Math.cos(a)*s),.55+hard*.2,1+hard*.5,-1,false)}}
// tyre marks: one mesh (one draw call, built at load), a ring of OPT.spuren quads; the drifting rear wheels lay them down, the oldest get overwritten
const SKID=(()=>{const n=OPT.spuren,pos=new Float32Array(n*12),ix=new Uint16Array(n*6);for(let k=0;k<n;k++)ix.set([k*4,k*4+1,k*4+2,k*4+2,k*4+1,k*4+3],k*6);
  const g=new T.BufferGeometry(),pa=new T.BufferAttribute(pos,3);pa.setUsage(T.DynamicDrawUsage);g.setAttribute('position',pa);g.setIndex(new T.BufferAttribute(ix,1));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#15110d',transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.frustumCulled=false;m.renderOrder=1;S.add(m);
  let i=0,lo=1e9,hi=-1;
  return {m,
    add(a,b,nx,nz,w){const o=(i++%n)*12;pos[o]=a.x+nx*w;pos[o+1]=a.y;pos[o+2]=a.z+nz*w;pos[o+3]=a.x-nx*w;pos[o+4]=a.y;pos[o+5]=a.z-nz*w;pos[o+6]=b.x+nx*w;pos[o+7]=b.y;pos[o+8]=b.z+nz*w;pos[o+9]=b.x-nx*w;pos[o+10]=b.y;pos[o+11]=b.z-nz*w;lo=Math.min(lo,o);hi=Math.max(hi,o+12)},
    flush(){if(hi<0)return;pa.updateRange.offset=lo;pa.updateRange.count=hi-lo;pa.needsUpdate=true;lo=1e9;hi=-1},
    clear(){pos.fill(0);pa.updateRange.offset=0;pa.updateRange.count=-1;pa.needsUpdate=true;i=0;lo=1e9;hi=-1}}})();
const RAINBOW=['#e8452e','#ff9a2f','#ffc21f','#3ccf4e','#2f9bf0','#8a5cff','#ff6fb0'];
function firework(x,y,z,n=36){const c=RAINBOW[(Math.random()*7)|0],c2=RAINBOW[(Math.random()*7)|0];for(let k=0;k<n;k++){const a=Math.random()*6.28,b=Math.acos(2*Math.random()-1),s=12+Math.random()*4;emit(v3(x,y,z),k%3?c:c2,v3(Math.sin(b)*Math.cos(a)*s,Math.cos(b)*s,Math.sin(b)*Math.sin(a)*s),1.3,2.2,4)}}
// ---------- v18 fireworks: the show of the last lap (each track lays out its own, see fireworkShow below)
// One mesh of spark streaks, built once at load and moved in its vertex shader: one draw call, nothing is made at race time.
// FW.fire() starts the show. Its only caller is the lap code of the human player (last lap, own progress), once per race;
// reset() stops it and frees it for the next race. The clock is the render time step, so a pause holds it.
const FW={t:-1,end:0,cue:0,cues:[],at:[0,0]};
// build(tools) places rockets and shells; at = [from, to] track points where the player's last lap starts the show
function fireworkShow(at0,build){FW.at=at0;const Q=[],V=[],K=[],C=[],A=[],F=[],I=[];let sd=18,nq=0;const r=()=>(sd=(sd*1664525+1013904223)>>>0)/4294967296;
 const GOLD=[1.75,.92,.1,.9],PALE=[2.,1.45,.5,.8],RUBY=[1.9,.1,.3,.92],PINK=[2.1,.55,.75,.85];
 // one spark = one streak (a quad between where the spark is and where it was `trail` seconds ago); kind 1 = round glow
 const spark=(c,v,t0,life,drag,grav,width,col,trail,tw,kind=0)=>{for(const [al,sdn] of [[0,-1],[0,1],[1,-1],[1,1]]){Q.push(c[0],c[1],c[2]);V.push(v[0],v[1],v[2],t0);K.push(life,drag,grav,width);C.push(col[0],col[1],col[2],col[3]);A.push(al,sdn,trail);F.push(tw,kind)}
  I.push(nq,nq+1,nq+2,nq+2,nq+1,nq+3);nq+=4;FW.end=Math.max(FW.end,t0+life+.05)};
 // a shell: n sparks spread evenly over a sphere (golden-angle spiral) and a short glow at the burst
 const shell=(c,t0,n,speed,life,drag,grav,width,col,trail,tw,col2,snd)=>{for(let k=0;k<n;k++){const y=1-2*(k+.5)/n,rad=Math.sqrt(1-y*y),a=k*2.39996+r()*.3,s=speed*(.84+.16*r());
   spark(c,[Math.cos(a)*rad*s,y*s,Math.sin(a)*rad*s],t0,life*(.8+.2*r()),drag,grav,width,col2&&k%4===0?col2:col,trail,tw?.05+r()*6:0)}
  spark(c,[0,0,0],t0,.36,1,0,speed/drag*.8,[col[0]*.3,col[1]*.3,col[2]*.3,.12],0,0,1);if(snd)FW.cues.push([t0,snd])};
 // the rocket climbs from behind the castle (walls and roofs hide its lower way) and ends where its shell opens
 const rocket=(c,h,t0,dur)=>{const k=2.6,e=(1-Math.exp(-k*dur))/k;spark([c[0],c[1]-h,c[2]],[(r()-.5)*3,h/e,(r()-.5)*3],t0-dur,dur,k,0,.9,[1.6,1.2,.7,.6],.16,0)};
 // a point behind a castle as the driver sees it from track index i: back metres behind the castle centre, lat metres to the driver's left
 const behind=(cx,cz,i,back,lat,y)=>{const p=P[i],dx=cx-p.x,dz=cz-p.z,l=Math.hypot(dx,dz);return [cx+dx/l*back+dz/l*lat,y,cz+dz/l*back-dx/l*lat]};
 build({shell,rocket,behind,GOLD,PALE,RUBY,PINK});
 FW.cues.sort((a,b)=>a[0]-b[0]);
 const g=new T.BufferGeometry(),at=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));at('position',Q,3);at('aV',V,4);at('aK',K,4);at('aC',C,4);at('aQ',A,3);at('aF',F,2);g.setIndex(I);
 FW.u={uT:{value:-1}};
 const m=new T.ShaderMaterial({uniforms:FW.u,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`uniform float uT;attribute vec4 aV,aK,aC;attribute vec3 aQ;attribute vec2 aF;varying vec4 vC;varying vec3 vQ;
vec3 path(float t){return position+aV.xyz*((1.-exp(-aK.y*t))/aK.y)-vec3(0.,aK.z*t*t,0.);}
void main(){float tau=uT-aV.w,u=tau/aK.x;vQ=vec3(aQ.x,aQ.y,aF.y);vC=vec4(0.);
 if(uT<0.||tau<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 h=viewMatrix*vec4(path(tau),1.),tl=viewMatrix*vec4(path(max(0.,tau-aQ.z)),1.);
 vec2 dv=h.xy-tl.xy;float dl=length(dv);vec2 dir=dl>1e-4?dv/dl:vec2(0.,1.),nr=vec2(-dir.y,dir.x);
 float w=aF.y>.5?aK.w*(.35+.65*u):max(aK.w,-h.z*.0062);          // streaks stay at least about half a percent of the picture height wide
 vec4 p=mix(h,tl,aQ.x);p.xy+=nr*aQ.y*w*.5+dir*(.5-aQ.x)*w;gl_Position=projectionMatrix*p;
 float fade=aF.y>.5?(1.-u)*(1.-u):min(1.,(1.-u)*2.6);
 if(aF.x>0.)fade*=mix(1.,.2+.8*step(.45,fract(tau*6.+aF.x)),smoothstep(.4,.7,u));   // hanging sparks glitter
 vC=vec4(aC.rgb,aC.a)*fade;}`,
  fragmentShader:`varying vec4 vC;varying vec3 vQ;
void main(){float a;if(vQ.z>.5){float d=length(vec2(vQ.x*2.-1.,vQ.y));a=1.-smoothstep(0.,1.,d);a*=a;}
 else{a=(1.-smoothstep(.25,1.,abs(vQ.y)))*(1.-vQ.x)*(1.-vQ.x)*(1.+.8*(1.-smoothstep(0.,.25,vQ.x)));}
 gl_FragColor=vec4(vC.rgb*a,min(1.,vC.a*a));}`});
 FW.mesh=new T.Mesh(g,m);FW.mesh.frustumCulled=false;FW.mesh.visible=false;FW.mesh.renderOrder=4;FW.mesh.userData.keep=true;S.add(FW.mesh);FW.n=nq/4}
FW.fire=()=>{FW.t=0;FW.cue=0;FW.u.uT.value=0;FW.mesh.visible=true;FW.count=(FW.count||0)+1};
FW.stop=()=>{FW.t=-1;FW.u.uT.value=-1;FW.mesh.visible=false};
FW.tick=dt=>{if(FW.t<0)return;FW.t+=dt;if(FW.t>=FW.end){FW.stop();return}FW.u.uT.value=FW.t;
 while(FW.cue<FW.cues.length&&FW.t>=FW.cues[FW.cue][0])sfx('fw',FW.cues[FW.cue++][1])};
window.__fw=FW;
// ---------- end v18 feuerwerk
// ---------- input ----------
const inp={steer:0,gas:false,drift:false,back:false,aimY:0};
const lookBack=()=>inp.back||!!keys.KeyQ;
// v24.7 aim with the thumb stick: pulled down = backwards (-> 1), pushed up = forwards (-> -1); read when an item is used (keyboard: Q = back)
const aimY=()=>inp.aimY;
const pad=$('pad');let padId=null;
// v15.1 steering: an analog thumb stick. Only the sideways travel of the thumb counts (up/down does nothing), the value is stepless:
// a small push = a small correction, half way = a medium bend, full travel (about 84 % of the stick radius) = full lock.
// A thumb that lands on the stick steers at once from the stick centre; one that lands elsewhere in the big left touch area
// brings the stick to itself and starts straight. Past full lock the stick follows the thumb, so going from full right to
// full left is always the same short way, in the same touch, without lifting or staying on a narrow strip.
// The finger stays captured until it lifts; lift, cancel, pause, blur, app switch and page hide all give a clean zero.
const lz=$('lz'),PADK={raw:0,full:50,ox:0,oy:0,bx:0,by:0,dz:.06};
function padCurve(v){const a=Math.abs(v);return a<PADK.dz?0:Math.sign(v)*Math.min(1,Math.pow((a-PADK.dz)/(1-PADK.dz),1.15))}
// drawing only: knob offset (px from the stick centre) and stick offset from its home place
function stickShow(dx,dy,bx=PADK.bx,by=PADK.by){const F=PADK.full,k=Math.max(-F,Math.min(F,dx));pad.style.transform=bx||by?'translate('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px)':'';
  $('padDot').style.transform=k||dy?'translate('+k.toFixed(1)+'px,'+Math.max(-12,Math.min(12,dy*.3)).toFixed(1)+'px)':'';$('padFill').style.transform='translateX('+Math.min(0,k).toFixed(1)+'px) scaleX('+Math.abs(k).toFixed(1)+')'}
function padStart(e){const R=pad.offsetWidth/2,hx=pad.offsetLeft+R,hy=pad.offsetTop+R; // home place (layout, without the stick's own offset or snap-back)
  PADK.full=R*.84;PADK.hx=hx;PADK.hy=hy;
  if(Math.hypot(e.clientX-hx,e.clientY-hy)<=R*1.15){PADK.ox=hx;PADK.oy=hy}else{PADK.ox=e.clientX;PADK.oy=e.clientY}padSet(e)}
function padSet(e){const F=PADK.full,R=F/.84;let dx=e.clientX-PADK.ox,dy=e.clientY-PADK.oy;
  if(dx>F)PADK.ox+=dx-F;else if(dx<-F)PADK.ox+=dx+F;if(dy>R*.75)PADK.oy+=dy-R*.75;else if(dy<-R*.75)PADK.oy+=dy+R*.75;
  // the stick stays on screen and inside the left half; a thumb further out simply holds full lock
  PADK.ox=Math.max(R+4,Math.min(innerWidth*.46-R,PADK.ox));PADK.oy=Math.max(innerHeight*.34+R,Math.min(innerHeight-R-4,PADK.oy));
  dx=e.clientX-PADK.ox;dy=e.clientY-PADK.oy;inp.aimY=dy>R*.68?1:dy<-R*.3?-1:0;const raw=Math.max(-1,Math.min(1,-dx/F));PADK.raw=raw;const s=padCurve(raw);inp.steer=s;
  PADK.bx=PADK.ox-PADK.hx;PADK.by=PADK.oy-PADK.hy;stickShow(dx,dy);if(window.__tlog)window.__tlog.push(['steer',performance.now(),e.pointerId,e.clientX,s])}
function padReset(){padId=null;inp.steer=0;inp.aimY=0;PADK.raw=0;PADK.bx=PADK.by=0;pad.classList.remove('act');stickShow(0,0,0,0)}
// v20.1 look-back button sits on the left (above the stick): a finger that lands on it holds it and never steers
let bbId=null;const bbEl=$('bb'),onBb=e=>{const r=bbEl.getBoundingClientRect();return Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))<r.width*.8};
function bbSet(on){inp.back=on;bbEl.classList.toggle('on',on)}
lz.addEventListener('pointerdown',e=>{e.preventDefault();if(bbId===null&&onBb(e)){bbId=e.pointerId;try{lz.setPointerCapture(e.pointerId)}catch(_){}bbSet(true);audio();return}if(padId!==null)return;padId=e.pointerId;try{lz.setPointerCapture(e.pointerId)}catch(_){}pad.classList.add('act');padStart(e);hideTip();audio()});
lz.addEventListener('pointermove',e=>{if(e.pointerId===padId){const ce=e.getCoalescedEvents?e.getCoalescedEvents():null;padSet(ce&&ce.length?ce[ce.length-1]:e)}});
const padUp=e=>{if(e.pointerId===bbId){bbId=null;bbSet(false);return}if(e.pointerId!==padId)return;padReset()};
['pointerup','pointercancel','lostpointercapture'].forEach(t=>lz.addEventListener(t,padUp));
// right hand: every finger keeps the button it landed on until it lifts; rolling the thumb onto the neighbouring button adds that one too.
const rzEl=$('rz'),rz=new Map(),BTN=[['gas',$('gas')],['drift',$('drift')],['item',$('ib')]];
function hitBtn(x,y){let best=null,bd=1e9;for(const [k,el] of BTN){const r=el.getBoundingClientRect(),d=Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2))/(r.width/2);if(d<bd){bd=d;best=k}}return bd<1.75?best:null}
function rUpd(){let g=false,d=false;for(const v of rz.values()){if(v.base==='gas'||v.over==='gas')g=true;if(v.base==='drift'||v.over==='drift')d=true}inp.gas=g;inp.drift=d;$('gas').classList.toggle('on',g);$('drift').classList.toggle('on',d);if(window.__tlog)window.__tlog.push(['btn',performance.now(),g,d])}
// v16 AUTO: a tap switches automatic gas on/off (default off). It only gives gas once the race runs (the start trick at "2"
// stays manual); off means the real button state again at once. Stun, fall/rescue and the finish override it in drive().
let AUTOGAS=false;function setAuto(on){AUTOGAS=!!on;$('auto').classList.toggle('on',AUTOGAS);$('auto').setAttribute('aria-pressed',AUTOGAS);if(AC)beep(AUTOGAS?990:660,.06,.04);if(window.__tlog)window.__tlog.push(['auto',performance.now(),AUTOGAS])}
function onAuto(x,y){const r=$('auto').getBoundingClientRect();return x>=r.left-8&&x<=r.right+8&&y>=r.top-8&&y<=r.bottom+6}
addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat)setAuto(!AUTOGAS)});
rzEl.addEventListener('pointerdown',e=>{e.preventDefault();if(onAuto(e.clientX,e.clientY)){setAuto(!AUTOGAS);audio();return}const k=hitBtn(e.clientX,e.clientY);if(!k)return;try{rzEl.setPointerCapture(e.pointerId)}catch(_){}rz.set(e.pointerId,{base:k,over:k});
  if(k==='item'){$('ib').classList.add('on');audio();useItem(st);if(window.__tlog)window.__tlog.push(['item',performance.now()])}rUpd();hideTip();audio()});
rzEl.addEventListener('pointermove',e=>{const v=rz.get(e.pointerId);if(!v||v.base==='item')return;const k=hitBtn(e.clientX,e.clientY);const o=k&&k!=='item'?k:v.base;if(o!==v.over){v.over=o;rUpd()}});
['pointerup','pointercancel','lostpointercapture'].forEach(t=>rzEl.addEventListener(t,e=>{const v=rz.get(e.pointerId);if(!v)return;if(v.base==='item')$('ib').classList.remove('on');rz.delete(e.pointerId);rUpd()}));
function clearTouch(){rz.clear();rUpd();padReset();bbId=null;bbSet(false);inp.trick=false;$('ib').classList.remove('on')}
addEventListener('blur',clearTouch);
// motion trick: a short, sharp flick (rotation-rate spike) counts; slow tilts and normal hand movement are ignored
const MOT={ok:false,last:0,base:0};
function onMotion(e){const r=e.rotationRate;if(!r)return;MOT.ok=true;const m=Math.hypot(r.alpha||0,r.beta||0,r.gamma||0),now=performance.now();MOT.base+=(m-MOT.base)*.05;if(m>260&&m>MOT.base*3.2&&now-MOT.last>450){MOT.last=now;if(st&&(st.air||nearLip(st)))inp.trick=true}}
function askMotion(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)DeviceMotionEvent.requestPermission().then(p=>{if(p==='granted')addEventListener('devicemotion',onMotion)}).catch(()=>{});else addEventListener('devicemotion',onMotion)}catch(e){}}
const keys={};addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='Space')e.preventDefault();audio();hideTip()});addEventListener('keyup',e=>keys[e.code]=0);
document.addEventListener('contextmenu',e=>e.preventDefault());
let tipT=null;function hideTip(){if(!tipT)tipT=setTimeout(()=>$('tip').style.opacity=0,3000)}
setTimeout(hideTip,2500);
// ---------- sound: arcade kart engine (synth, see voice() below), whoosh and beeps ----------
function makeEngine(ctx,out){
  const master=ctx.createGain();master.gain.value=0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=2.5;comp.attack.value=.01;comp.release.value=.2;
  // low cut removes the boom on phone speakers and in headphones; a gentle dip at the harsh 2.5 kHz region
  const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=105;hp.Q.value=.6;const dip=ctx.createBiquadFilter();dip.type='peaking';dip.frequency.value=2600;dip.Q.value=1.2;dip.gain.value=-5;
  master.connect(hp);hp.connect(dip);dip.connect(comp);comp.connect(out);
  // tunnel: a short slap-back from the workshop walls
  const dl=ctx.createDelay(.3);dl.delayTime.value=.075;const fb=ctx.createGain();fb.gain.value=.28;const wet=ctx.createGain();wet.gain.value=0;dip.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(comp);
  // v21.7: bright arcade kart engine: two slightly detuned saw waves + a triangle one octave down, through a lowpass that opens with load.
  // pitch follows rpm (110 .. 420 Hz), the detune gives the typical buzz; no bass, so it never drones.
  function voice(dest){const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.Q.value=2.2;lp.frequency.value=1500;const vg=ctx.createGain();vg.gain.value=0;lp.connect(vg);vg.connect(dest);
    const mk=(type,g)=>{const o=ctx.createOscillator(),n=ctx.createGain();o.type=type;n.gain.value=g;o.connect(n);n.connect(lp);o.start();return o};
    const o1=mk('sawtooth',.5),o2=mk('sawtooth',.4),o3=mk('triangle',.35);
    return{stop(t){vg.gain.setTargetAtTime(0,t,.05);[o1,o2,o3].forEach(o=>o.stop(t+.4))},set(t,f,load,gain,tc=.06){const b=110+(f-15)*7.7;
      o1.frequency.setTargetAtTime(b,t,tc);o2.frequency.setTargetAtTime(b*1.011,t,tc);o3.frequency.setTargetAtTime(b/2,t,tc);
      lp.frequency.setTargetAtTime(900+2400*load+f*30,t,.05);vg.gain.setTargetAtTime(gain*.5*VOL.eng,t,.07)}}}
  let me=voice(master);
  const rp=ctx.createStereoPanner?ctx.createStereoPanner():null,rg=ctx.createGain();rg.gain.value=1;if(rp){rg.connect(rp);rp.connect(master)}else rg.connect(master);let riv=voice(rg);
  // one-shot whoosh source buffer (made once)
  const nb=ctx.createBuffer(1,ctx.sampleRate*1.2,ctx.sampleRate),nd=nb.getChannelData(0);let b0=0;for(let i=0;i<nd.length;i++){b0=.97*b0+.03*(Math.random()*2-1);nd[i]=(Math.random()*2-1)*.5+b0*3}
  let rpm=.12,load=0,wob=0,cru=0;
  return{rpm:()=>rpm,
    // throttle: gas held; spdF: speed / top speed; rpm follows the bike (it never jumps), load answers the throttle at once
    update(t,dt,throttle,spdF,boosting,on,duck=1,echo=0){
      const target=throttle?Math.min(1.06,.2+.8*spdF+(boosting?.06:0)):Math.max(.12,spdF*.86);
      rpm+=(target-rpm)*Math.min(1,dt*(target>rpm?(throttle?4.2:2.2):1.6));
      load+=((throttle?(boosting?1.15:1):.12)-load)*Math.min(1,dt*(throttle?11:9));
      // steady cruising: after ~1.5 s at constant speed the engine settles back (quieter, softer), so it never drones; any change of throttle or a boost brings it straight back
      cru=throttle&&!boosting&&Math.abs(target-rpm)<.035?Math.min(1,cru+dt/1.6):Math.max(0,cru-dt*5);
      wob+=dt;const f=(15+rpm*40)*(1+Math.sin(wob*1.7)*.011+Math.sin(wob*.43)*.013+Math.sin(wob*.19)*.008);
      const g=on?(.36+.5*load)*(.6+.4*Math.min(1,rpm*1.4))*duck*(1-.34*cru):0;me.set(t,f,load*(1-.3*cru),g);
      master.gain.setTargetAtTime(on?.34:0,t,.1);wet.gain.setTargetAtTime(echo*.32,t,.25)},
    // the nearest rival: heard only when close, panned to its side, quieter than your own engine
    rival(t,on,v,pan,spdF,boosting,pitch=1.03){const f=15+(.2+.8*Math.min(1.1,spdF))*40;riv.set(t,f*pitch,.7,on?v*v*.32:0,.1);if(rp)rp.pan.setTargetAtTime(pan*.8,t,.1)},
    whoosh(t){const s=ctx.createBufferSource();s.buffer=nb;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.1;bp.frequency.setValueAtTime(320,t);bp.frequency.exponentialRampToValueAtTime(1800,t+.25);bp.frequency.exponentialRampToValueAtTime(600,t+.8);
      const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.28,t+.06);g.gain.setTargetAtTime(0,t+.25,.16);s.connect(bp);bp.connect(g);g.connect(out);s.start(t);s.stop(t+1.2)},
    beep(t,f,d=.12,v=.05){const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.setTargetAtTime(0,t+d*.5,d*.3);o.connect(g);g.connect(out);o.start(t);o.stop(t+d*3)}}}

let AC=null,ENG=null,muted=false;
// v21.6: separate volume for music and engine (pause menu sliders), saved
const VOL={mus:1,eng:1};try{Object.assign(VOL,JSON.parse(localStorage.getItem('turboArenaVol')||'{}'))}catch(e){}
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});ENG=makeEngine(AC,AC.destination);SFX=makeSfx(AC,AC.destination);loadEL()}catch(e){AC=null}}
// ---------- recorded sounds made with ElevenLabs (files in assets/sfx, see AUDIO_QUELLEN.md); the synth above stays as fallback ----------
const ELS={},MUS={g:null,s:null,mg:null,ms:null};
const elGet=(n,ext='mp3')=>fetch('assets/sfx/'+n+'.'+ext+'?v='+BUILD).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no)));
function loadEL(){
  ['turbo','pickup','lock','tick','pad','boom','hit','throw','splat','zap','clang','land','shield','launch','pop','bump','finish','cd3','cd2','cd1','cdgo'].forEach(n=>elGet(n).then(b=>{ELS[n]=b;if(SFX)SFX.SB[n]=b}).catch(()=>{}));
  const loop=(n,k)=>elGet(n).then(b=>{const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=0;s.buffer=b;s.loop=true;s.connect(g);g.connect(AC.destination);s.start();MUS[k+'g']=g;MUS[k+'s']=s}).catch(()=>{});
  loop('music_race','');loop('music_menu','m')}
// plays a recorded one-shot; false if it is not loaded (yet)
function elPlay(n,v=.7){if(!AC||muted||!ELS[n])return false;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=ELS[n];g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();return true}
const beep=(f,d,v)=>{if(AC&&!muted)ENG.beep(AC.currentTime,f,d,v)};
$('mute').addEventListener('click',()=>{muted=!muted;$('mute').textContent=muted?'AUS':'TON';audio()});
// ---------- sound effects for items (own synthesis) ----------
function makeSfx(ctx,out){const g0=ctx.createGain();g0.gain.value=.9;g0.connect(out);
  const nb=ctx.createBuffer(1,ctx.sampleRate*.8,ctx.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const tone=(t,f,d,v,type='triangle',f2)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(g0);o.start(t);o.stop(t+d+.05)};
  const noise=(t,d,v,ftype,f,f2,q=1)=>{const s=ctx.createBufferSource();s.buffer=nb;const bf=ctx.createBiquadFilter();bf.type=ftype;bf.Q.value=q;bf.frequency.setValueAtTime(f,t);if(f2)bf.frequency.exponentialRampToValueAtTime(f2,t+d);const g=ctx.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(bf);bf.connect(g);g.connect(g0);s.start(t);s.stop(t+d+.05)};
  let warnG=null;const SB={};
  for(const k in SFXDATA){try{const bin=atob(SFXDATA[k]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);ctx.decodeAudioData(u.buffer).then(b=>{if(!ELS[k])SB[k]=b}).catch(()=>{})}catch(e){}}
  const play=(k,t,v=.6,rate=1)=>{if(!SB[k])return false;const s=ctx.createBufferSource();s.buffer=SB[k];s.playbackRate.value=rate;const g=ctx.createGain();g.gain.value=v;s.connect(g);g.connect(g0);s.start(t);return true};
  // tyre scrub while drifting: filtered noise, brighter with each drift-turbo stage
  const cr=ctx.createBufferSource();cr.buffer=nb;cr.loop=true;cr.playbackRate.value=.5;const crF=ctx.createBiquadFilter();crF.type='bandpass';crF.Q.value=.7;crF.frequency.value=900;const crG=ctx.createGain();crG.gain.value=0;cr.connect(crF);crF.connect(crG);crG.connect(g0);cr.start();
  const sk=ctx.createBufferSource();sk.buffer=nb;sk.loop=true;const skF=ctx.createBiquadFilter();skF.type='bandpass';skF.Q.value=2.2;skF.frequency.value=900;const skG=ctx.createGain();skG.gain.value=0;sk.connect(skF);skF.connect(skG);skG.connect(g0);sk.start();
  return{SB,
    skid(t,on,lvl,mute,kn=0){if(on&&!this.skOn){this.skAcc=.35}this.skOn=!!on;if(this.skAcc>0)this.skAcc-=.016;const lvlUp=lvl!==this.skL;this.skL=lvl;if(on&&lvlUp&&lvl)this.skAcc=.25;
      skG.gain.setTargetAtTime(mute?0:on*(.008+.004*kn+(this.skAcc>0?.03*this.skAcc/.35:0)),t,.05);skF.frequency.setTargetAtTime(700+lvl*260+kn*200,t,.06)},
    crowd(t,v){crG.gain.setTargetAtTime(v*.028,t,.6);crF.frequency.setTargetAtTime(900+Math.sin(t*.7)*120,t,.3)},
    bell(t,v){[[1,1],[2.0,.5],[2.38,.42],[3.0,.25],[4.16,.18],[5.43,.1]].forEach(([m,a])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=196*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07*a*v,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+2.6/m+.4);o.connect(g);g.connect(g0);o.start(t);o.stop(t+3.2)})},
    wbeep(t,type,tti,hw){// own warning tone per incoming item: pitch, waveform and the interval of the second note
      const close=tti<=hw,[f0,wv,iv]={drone:[980,'sawtooth',1.33],rball:[1250,'square',1.5],beetle:[560,'sawtooth',1.26],hook:[700,'triangle',.75],curse:[330,'sine',1.19]}[type]||[820,'square',1.5],f=f0*(close?1.35:1);tone(t,f,.07,close?.11:.08,wv);tone(t+.035,f*iv,.05,close?.07:.05,wv)},
    pad(t){if(!play('pad',t,.4))tone(t,400,.3,.1,'sawtooth',1400)},
    land(t){if(!play('land',t,.6))tone(t,120,.15,.15,'sine',60)},
    pop(t){if(!play('pop',t,.55))noise(t,.12,.2,'bandpass',1800)},
    bump(t){if(!play('bump',t,.6))tone(t,300,.12,.1,'sine',180)},
    pickup(t){if(!play('pickup',t,.55)){[988,1319,1760,2349].forEach((f,i)=>tone(t+i*.045,f,.16,.09));noise(t,.18,.05,'highpass',5000)}},
    tick(t){if(!play('tick',t,.35))tone(t,2400,.03,.05,'square')},
    // v18: the bell mechanism clicks before every swing (two dry ratchet clicks, the second with a low knock)
    ratchet(t,v=1){tone(t,1700,.016,.05*v,'square');noise(t,.03,.05*v,'highpass',3500);tone(t+.13,1250,.02,.06*v,'square');tone(t+.13,170,.08,.1*v,'triangle');noise(t+.13,.04,.06*v,'bandpass',2200)},
    lock(t){play('lock',t,.6);tone(t,1200,.05,.06,'square');tone(t+.03,1568,.25,.08);tone(t+.03,2093,.3,.05)},
    // every boost has its own signature between 600 Hz and 3 kHz (where phone speakers play; the recorded whoosh below is mostly bass):
    // drift turbo = one, two or three rising notes by stage with a longer air rush each, landing boost = short bright double chirp,
    // rocket start = low rising sweep with a thump, item capsule = long jet with two detuned voices
    turbo(t,kind='d1'){const [rate,v]={d1:[1,.3],d2:[1.14,.34],d3:[1.3,.38],land:[1.55,.2],start:[.84,.4],item:[.92,.4]}[kind]||[1,.34];
      if(!play('turbo',t,v,rate)){tone(t,180*rate,.45,.12,'sawtooth',520*rate);noise(t,.5,.2,'bandpass',600,3000,1.5)}
      if(kind==='d1'){tone(t,659,.32,.12);noise(t,.3,.07,'bandpass',900,2200,1.2)}
      else if(kind==='d2'){tone(t,659,.18,.12);tone(t+.1,880,.4,.13);noise(t,.45,.09,'bandpass',900,2800,1.2)}
      else if(kind==='d3'){tone(t,659,.16,.12);tone(t+.09,880,.16,.13);tone(t+.18,1319,.55,.14);noise(t+.03,.95,.13,'bandpass',700,3200,1.1)}
      else if(kind==='land'){tone(t,1568,.09,.1);tone(t+.07,2093,.22,.1);noise(t,.16,.08,'highpass',3500)}
      else if(kind==='start'){tone(t,150,.6,.14,'sawtooth',900);noise(t,.4,.18,'lowpass',1400,300,.8);noise(t+.05,.5,.08,'bandpass',800,2400,1.3)}
      else if(kind==='item'){tone(t,440,1.1,.07,'sawtooth',1320);tone(t,443,1.1,.07,'sawtooth',1333);noise(t+.04,1.25,.14,'bandpass',500,3000,1.1)}},
    // coasting: air and tyre roll when the throttle is lifted at speed (this game has no brake pedal: lifting is the braking)
    coast(t,v,sp){if(!this.coN){const s=ctx.createBufferSource();s.buffer=nb;s.loop=true;s.playbackRate.value=.7;const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=.6;f.frequency.value=500;const g=ctx.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(g0);s.start();this.coN={f,g}}
      this.coN.g.gain.setTargetAtTime(v*.03,t,.12);this.coN.f.frequency.setTargetAtTime(300+700*sp,t,.1)},
    shield(t){if(play('shield',t,.5))return;[523,659,784,1047].forEach((f,i)=>tone(t+i*.03,f,.9,.05,'sine'))},
    throwIt(t){if(!play('throw',t,.55))tone(t,700,.18,.06,'triangle',300)},
    splat(t){if(!play('splat',t,.6))noise(t,.25,.25,'lowpass',900,200)},
    boom(t){if(!play('boom',t,.75)){noise(t,.7,.6,'lowpass',1400,90);tone(t,90,.5,.25,'sine',40)}},
    fw(t,v=1){noise(t,.5,.16*v,'lowpass',380,70);tone(t,64,.4,.09*v,'sine',36);for(let k=0;k<6;k++)noise(t+.14+k*.075+(k%3)*.02,.07,.022*v,'bandpass',3200+k*260,5200,2)},   // far firework: soft thud, then a little crackle
    clang(t){if(!play('clang',t,.7)){[523,1347,2213,3191,4410].forEach((f,i)=>tone(t,f,.9-i*.12,.09/(1+i*.3),'sine'));noise(t,.12,.25,'highpass',3000)}},
    zap(t){if(play('zap',t,.6))return;noise(t,.35,.35,'highpass',2500);[0,.06,.13].forEach(d=>tone(t+d,1800,.08,.07,'sawtooth',400))},
    launch(t){if(play('launch',t,.55))return;tone(t,300,.6,.07,'sawtooth',1200);noise(t,.6,.12,'bandpass',800,2400)},
    hit(t){if(!play('hit',t,.7)){tone(t,160,.25,.2,'square',60);noise(t,.2,.2,'lowpass',700)}},
    swing(t){noise(t,.25,.18,'bandpass',500,2500,2)},
    // v21.2: own sound per item use and per hit type (synth)
    use_gball(t){tone(t,500,.14,.1,'triangle',900);noise(t,.1,.12,'bandpass',1200,2500,2)},
    use_rball(t){tone(t,900,.3,.09,'sawtooth',300);tone(t+.05,1300,.2,.05,'square',600)},
    use_oil(t){noise(t,.3,.2,'lowpass',700,200);tone(t,200,.25,.12,'sine',90)},
    use_mine(t){tone(t,300,.08,.12,'square');tone(t+.12,300,.08,.12,'square');tone(t+.12,150,.1,.1,'triangle')},
    use_fakebox(t){[784,988,1175].forEach((f,i)=>tone(t+i*.06,f,.18,.07,'triangle'))},
    use_drone(t){tone(t,180,.7,.07,'sawtooth',520);tone(t,184,.7,.07,'sawtooth',530);noise(t,.5,.1,'bandpass',900,2200,3)},
    use_beetle(t){for(let k=0;k<6;k++)tone(t+k*.035,1500+k*80,.03,.05,'square')},
    use_hook(t){noise(t,.18,.2,'highpass',2500);tone(t,1200,.15,.08,'triangle',400)},
    use_curse(t){tone(t,110,1,.12,'sawtooth',55);tone(t,116,1,.1,'square',58);noise(t,.8,.1,'lowpass',500,100)},
    use_weather(t){noise(t,.9,.18,'bandpass',600,3000,.7);tone(t,80,.8,.1,'sine',50)},
    use_comet(t){tone(t,150,.8,.14,'sawtooth',1100);noise(t,.8,.2,'lowpass',2000,300)},
    bounce(t){tone(t,700,.07,.1,'triangle',1100)},
    hit_ball(t){tone(t,500,.1,.2,'square',150);noise(t,.15,.2,'bandpass',900,300)},
    hit_slip(t){tone(t,900,.5,.1,'sine',200);noise(t,.3,.15,'lowpass',800,200)},
    hit_tumble(t){noise(t,.1,.2,'highpass',3000);[1047,1319,1568,2093].forEach((f,i)=>tone(t+i*.05,f,.2,.08))},
    hit_mine(t){noise(t,.7,.5,'lowpass',1400,90);tone(t,90,.5,.25,'sine',40);noise(t,.15,.2,'highpass',3000)},
    hit_drone(t){noise(t,.35,.35,'highpass',2500);tone(t,260,.4,.18,'sawtooth',60)},
    warnStart(t,d){this.warnStop(t);const o=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain(),g=ctx.createGain();o.type='square';o.frequency.setValueAtTime(500,t);o.frequency.exponentialRampToValueAtTime(1500,t+d);
      l.frequency.setValueAtTime(6,t);l.frequency.linearRampToValueAtTime(18,t+d);lg.gain.value=.035;l.connect(lg);lg.connect(g.gain);g.gain.setValueAtTime(.0,t);g.gain.linearRampToValueAtTime(.045,t+d);
      o.connect(g);g.connect(g0);o.start(t);l.start(t);o.stop(t+d+.1);l.stop(t+d+.1);warnG={o,l,g}},
    warnStop(t){if(warnG){try{warnG.g.gain.cancelScheduledValues(t);warnG.g.gain.setTargetAtTime(0,t,.02);warnG.o.stop(t+.1);warnG.l.stop(t+.1)}catch(e){}warnG=null}}}}
let SFX=null;
// CC0 sound effects (SFX Kit by Wyzowl via @fastmotion/sfx 0.6.0), trimmed + normalised; see AUDIO_QUELLEN.md
const SFXDATA={"boom": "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", "bump": "SUQzBAAAAAABDlRJVDIAAAATAAADcG9wLW1lZGl1bS1idWJibGUAVFhYWAAAAEQAAANjb21tZW50AE9yaWdpbmFsIHByb2dyYW1tYXRpYyBzeW50aGVzaXM6IG5vIHJlY29yZGluZ3Mgb3Igc2FtcGxlcy4AVFNTRQAAAA8AAANMYXZmNjAuMTYuMTAwAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYwLjMxAAAAAAAAAAAAAAAAJAMqAAAAAAAABP/Y3ZcfAAAAAAAAAAAAAAAAAP/zYMQAHpkKRAlb2AAK6Iij2XLUvgplgyAmLj5nyEaMhGcEhgQOZyxnE0Z2dmc2ymCmBx82cOrmKgxlRkBkgxE/NfbTZUEQkxusCb2wmejJfYxAaMeGjFApCBAWYcHGGAiXDI0V1N37qRiNy+3UpKSk5XjEYpMN09Pb1G5fbeGNQIOKOL//8uoQCANDLYVgSHxiCEzInGNE0LNUTv/zYsQUJPlyVAmd8ABhAIKdNtTM36tk5Vh4ZJk1qrYiDAGhMehqXZklCFmLKJcbThvBlOgxmEABQZL7VRvOnZmK2DGYa4mBhPgwiQmi8VqpHR91+mC4DOQAWGAqASXyYE987Kf//g5mb3KasisXcf3///tygecmJ+TP7///6/////7lvus+2dM/0ihoJf26aJ4FAEwBAMwDAMwDAMv/82LEECMA/lAB3eABjq8Z+CQHMDQRMGQZMIQZMJQHBwvBApGCYLGP4ZGWYIGX4GGnq1Hl/WHu6qnHzCGcbUn/t4eOsB0aLG2CEZNOocgwaNzKI/MRhsxcGkzHhAoJMGg8weDzBoJBQHV3AKX5d8vGkWxORxB3GvuW/8v7UpKSw/44eeHh4/APD/joWCCiqlR5AgzQ85bOfj/4/6Oa//NixBQkQSZAAMa6hZLIERNE3OFPOxpOXWOrANOWBqkxsIEyIM81Oac2AN0wyKc1Dew3DPgzLW4xYz01+gQ4lZA3eO021I412KYyaToyaEYyXG0zFG8yXFkxnEcwnB8SCwwwAsLg8HAUHANPrRLulyS8KYrvT8MuS5L+xnH//9ZfvGZyCugoKdiKxmpLDuW9f/////5YxmGnZYEIgv/zYMQTItD98ADfuunMSAjXVY1SXNPhDCzCiMUIVcxzzfjGRRxOFSd85IHdTdklPOF4cI4Cz6jOSJRN1tj44GWADQ9H2MG8NwyEzmDUlYcNbk1AyAk/zMFG9M8gCczQQOTsBeDWmCzTMRjRhOjRI1jKYdjIcbTGETzC8AwYBA0Ai749O9qV//z2wGXMqGCI63qNYQCgGD8BDoNGkf/zYsQWHNEZ2AAPdNGXBHmUZ+GTl3nofMHgc4HRtyHLZSGdxNmKYhGJQhmIIuGFAsmHAxmJJLGHx+mNyNGxZAGr0Em2RnmFJdGeqOGXxJmBw3GaZ7GX4RHq7gB8ZsiCjBfNnbsTda9bwqWVHWn1y/WZho8zA2iJw4kEkFssiUPJgHwEVyrSUVUURnBgQmdnCbnH0G3/AzqAMxma5rL/82LEMhzROXwIZrDoAbdKbQIDnYiHBVMATZMwN5BENShe7a4NZXkvNXChYYEwkCjxhiARJqMtZbE772uM6MlilHZpqoZCYjAQSRaaWzqVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", "clang": "SUQzBAAAAAABEFRJVDIAAAAVAAADY2luZW1hdGljLW1ldGFsLWJpZwBUWFhYAAAARAAAA2NvbW1lbnQAT3JpZ2luYWwgcHJvZ3JhbW1hdGljIHN5bnRoZXNpczogbm8gcmVjb3JkaW5ncyBvciBzYW1wbGVzLgBUU1NFAAAADwAAA0xhdmY2MC4xNi4xMDAAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAACUAABddAA4OFRUVGxsbIiIpKSkwMDA2Nj09PUREREpKSlFRWFhYXl5eZWVsbGxzc3N5eYCAgIeHh42NjZSUm5uboqKiqKivr6+2tra8vMPDw8rKytHR0dfX3t7e5eXl6+vy8vL5+fn//wAAAABMYXZjNjAuMzEAAAAAAAAAAAAAAAAkA3sAAAAAAAAXXbm56+oAAAAAAAAAAAAAAAAA//NgxAAb2rqYAUgYABQUMosOwbnkArBufCJW6Jzf/P/+oW58LRE9393+InufoiJoTu+haIiFXfd34iE4AI3c0TT/RCcAACcDc/0QAEJ8d3c/9EREL/d39C0RC3c4BgbnxANBBwPh8Rh9QIOBBYPn+XD8EDn4IQfD4jB/ggoAJWat55lotoqbtBSqWQJhuDBIHZqMlZPp0m+TVhlL//NixB8oIp7rH5h4ADRxWOPAeUaGhskW5jHNNxg/x3kPO2bqWV6wIfLCZmb/dYOcNa0hHrBgyfOPasfLe3RXmfB+o3///8uPJNBkzmDXL3GYtc/Pzn/NpKvcXkrTW74130k8k3/fPv7fHx/X//xIsbOIMlLZrW2JJoSwmoSnXlWfyofWpz4xkBprEQ8tGLoBOmBBuYIfZrYxGNo4YP/zYsQOIvnqiAfcQACRUJCqeBQeUJEQxIAcuJpW+cnKGSgUCZTVvte/YRJ5MEIy3fl0caLi9zff/LiAJROEgLN6gRJf95EdAbiRbjBop82k/fIwyJr9J///eES7SR6g2psIsED1HOpyEUSiSYqgAoFEJtoMOsQAYFBUJiRBYho5ESqKh6UQ5QDWOAkIQBcR6Nubzvzc6NNNEDWtSQr/82LEEiMx8ojG2kzUDhWERCoGtJazWdkmcrxlAYAzm40tBaqStU4inNXNpQTZAwiQZvrc3lkRGVLCkJkx+GoqSalxY0FlBdoLabZie7/LgcxdN3vFZv+7PgyD0Dt35hZwTCF4CGsaWCihDUF4F52HT1TVEVG9kSuAxdYl1y2N2O1g898Pd8q9BQAnE9zm7Y4yWO8ZyJDUFIBAiHWh//NgxBUjYg6ExtpM1IWBgzpXRB1jdeipX+Vq/Luk3vSnp1k792OU5Dz0IIJf/Yb5r4G1AiHxpR2JItij4LcbTCQ5VlkdKDjHx9pAiE+t+ngxc7tecN+fNs1sqMv9fQtLxhJJjH2se+4o0RjmvBZbKRdyUtHOD8i2UD6nUPi3taspPceoeRUAggATIBAAj7Dumc1fQDBhZRUKEhkg//NixBYkEfqFhtpM2IkQDKgtmbgx7mFu1xzabUCFZEzWxng3Rud7IppOVj1WWs8c1nlUJEURLkRrmJ3smVWnkJxMwfCpIhKFMwpA+t7w1g6dVl1J759LbdayYKDGWjG91UEw8FRqlMEZiEqDRUVcpQvDBeWtZt+HlFBM/WUpPyDKq7y35A8HFQDyQLlojJDiREF4RgL6gBk6U0YWcP/zYsQVIbJyjYbbEGzpQY6Bw0KBRGtVLrjf5UuPRy0n4usm9QhVsfkJf/x9Gh0IoC4giAjzLrdViR3EomZBNxt9RX36iLcfOw9/+4mcqCD7JjzXmGZJpV/6qLX4uV9n4JFojGExGVcbLmQQeuxeB3uATSlTGISpktt1TU36ibkAORGnKCRc4tLMxPDKkAoBnrHQVeMPCMCEp+GxKkz/82LEHh7KAo2G2sp4NmmhSAgdew/yy7/SNiZRrPCSSrnLr/87nY4QMD6tZFIqsEwVldGqeMFfyFRrqqsmatFbcSFxdCkEiYgI3Q4GiodPVuUHTL5p1aEKSxZzd0miI5Bzs1Hre6+Sp+bJqgABTZTloohhjyC6Ax0FCADgVCnF4KhI87R2dy2y5VUH89iFeFY9Kc8OOvPScKIUcJvb//NgxDIfozqOJtpGnP///hTxkM7nlzB+7IPhMO75kwY25L/Nin/mZ/e5XgK2lgoj9q0rcz1mjsfSQibhPB8vhT+gsudVPP/On+fzg6WkngixU/qL7HfXd9aKAAAoqkyZoBTsjI+oVMuHQgDWgDh2jh0gHy/0NvplEI69Ebqtg15RBPnF0mkouSRN2b0VYm2jP/kZ6PB0JHIkjXYC//NixEIe+mqOxtmE2If89OS91jKStLVo+tzupT8sMv29xdlyOXkEb/dnYJVRp1I7CiqYsoWQeahDeLVm1scYra6UqhHTt9UEHBFKHbZx4TCF3ow8KHA4RgizWIhZFA1Q6rayb7eqeABW6iqtFWNHPKkp2y7PzuFpXt5/6/hEvIUDAVMxl5SiWjUzopyB0LhYoWP2TZqFlCzAyHzVR//zYsRWHunOeKTaSrz1R4UWHHmkyJdJB9qDGiD73Mse9BwSnyFlJDpgiWSGX1nzB3fRWgDYQBcBgVBGnTQcIEBjs4rPMAhpG9d0ZL2jzUdONXollKKRcCnpPYcziFuX75yqGVabkU2UHvJbHJZIUsDp+Utr1G5+ca58V1XNwnUWYVr2zQ2L0Shjt+7bIaMydJuDCj1zFtmYuSBE1Qj/82LEah+R4n1u4k68fOJBaxAbkE3yiT4dedpJuesXN4FqBwE6AMFH14h+gAaACBBkVRwEAiwTrEgUGRMOUVz5qrdyabh29edfSOUyjMSzeiwGuPmf9n/erTpUON2KyXRtNIgyrSabd81l41jkIV8mQ/+eRoLodMEfYXsY33L8+Gr/FfMnJJIW94RVxZBS1Kk+VvhQdEDLBc+ehqKG//NgxHse0q58xtmG2KoABS1C5QKKo2nkQaZvMRADCiQsBUTZsOHEBL/SmpSUNqtUXdX3R+PJuurhZxeo3HLQO1bX/+/7vZEBj2GcN2nc3KQ2CNG1VGZjO/ztPih1fcMW/cisj0CstBQSsvn/Ki7t4NFYpT/tavuzf/j/7/8rsKmjxeb+ilr/n/2RFQDCoKtBgjeYF6lYAYK6oijQ//NixI4fGYaCJt6MFUlplxNXFQwOS+mJ2iiZ2EDv/tn0XTukTJnpVN7aCRmuzf/v87uQ0OcCBS9aCDLuKRO64JpH7FT2rf/2RSte2lH264jWuZwdaq03/p4C7UnOJJN+7f55QSdPp1oCztUkawDkXf/l+n/n9W0AIHDCRlOmcs4+ITSyEBQ3MOhAtA7L7p5GSwA+cS+X00o+4sbW0//zYsShHrGGgYbbDGlNKNQQtQc5JmMHyqqJT0mjV/173wIUIULBcZKiI0ls6fSOS5KVFOVbdTqqlnusy0ntxuyydUdqY1Qiae86lqgq5ahnisVBel+ZhIYy9TfWtaBQPX+656qAAYwFSENqARODwbMdREIg4MIgcHgUQmK5KgElUAntjMfwltPqESRZBaN+V20re6etobQfOmZhxn7/82LEth8KCnFE4krcqyZmZ2bFNBMDBSMb5+qKo//kiOyUy2qCl/tnZ00yBRU1OY/v1MQjupTsprqxROrWJkoVvfoQUnttytZCjVJhw+wPVvEY0Sh4yaU1mpePDWYogAxgqmhhfQxkyFBhon5g+BwQGpMFQVBFWFJUOGhbquexq6cmkVxUv40BTwpPK9fzMTC980kss5on6XaaeZ7///NgxMkigrJsRusKvN6+/YXyNBkVisCUbkaZAmic55IKhQdcmkjRExP+m8mf0SbkKFATCnuTISbuf/+hc5MVJIkTqvMQV7zFhUakDg44lHPLNaul7knhZJeJaJiKGB46N8v76giChAHe9QmfhHGAiUGIwtGHgEojn9SeggIfmtEtSmvnbsQ+gLzwfscOS9Zdz1maPUX+nbLyIij+//NixM4lUgpkQuvSfEFZTMmb/aSqOI8j8Rh/FbdrOxLy57l2i2PVbOJBOLIl0rbX+6s0ue1LjXzllFvpP5tP6m4utBYwL0WSGgrEZbUn4/Widl57/Q0TUT3t/3P9dgKX3/u/2/1VIYG4TpgoIAmDMDGYWYipgmAqGCaCIYB4BRgBAAxYcAGCAQygAdoOdX8J49QNSeC9nbZsOGt2bv/zYsTIJAniYKLuGDGk9svYWcrMpPl1BbIm/jO4P8IyDdcYDMcTa4PaPGNwnhMESTJJXuGV/qCum3umc+9nKsEONijzDAHM/7+Y3ws6ItnKbd79G318/irl0f/rf4pZAJpU1MqOSfCluUfqMgggMDSFMRM6MlgaNEAkMTxCDguMCAZMBQEW+0MMGJh8im5+UZ8mU27VlqF3ZXLWN1D/82DExyV6ZlwC88y8j1ZRI7fHmICdZ2Gv1zu/eLZSJJpZQlhaseOLuZJXIVidmDS69TOe1j5/Z7tvAvjfURQjc+1HCxIrDKzu7CggqqUp1RUc5G7F5iLpf/ObQYLK5S/QmbowsCZTOjV9MfwA8yOS3jAmC0MAoFk0eIaBF/CRuc8cMAFOPgSBU6XJS3JGzewFOSx5M/MDo1FIg0z/82LEwCGivmCk6wrc2E09NJ6jPx6ABGCKeoxGI6T9/JPK/MREB2BARPRsBwIpMyGOaaKlNE0DaRwfAGI0ERzSTSIfmLMivK+/73hAUeijCfTJgwDHleTzzve9kmemyS5ETPkb5ZnqOmnkePp///P/5pDUkwSiM6Zeufc5rGuLOqdwybpCYbOgehjAArmDoU6BQsRwCIy3QsE+JkLn//NixMkr4jpEAPaeMBIF10z3AkcOvfIowFqXPkVXN1tucW6tl3Rxu5L/pUhNKK+ljh3vW67tlXGSX0jh2q0ebk0rWEA0XdG5Q+Fe0OZeV5tVlstFsd233dLyx2zJwLurfduc1w0Oqe9W/uqaduNHNWX3rNnF17OTl1nBgjWmIeFWun1PRC40tb+pNX////XVCMLkEPmVYNYgDMjnyP/zYsSpJsoOTAD2XjAIAgQBw4GZgODLGioBAsTLmKHSVoT1xSTP+YBgs8/tjtWzYcocJ+uz0MuPWCrrRNNR2k4Ynz6Ji+9Y13hP0OJMcBVnErFrt52MV5I6nisLovUByUqDkm1tbojT+cezBgwDHHbzCY3H7/VJ8aXbhxf9Xo7dhNFftn7THMx6jQbSAp2WWQyDe791P////WoVjBP/82DEnSaCOlCg68zaNw7gz01sFgzrHcwCEYcAhCohAiXigVKlX62PVfUvzmQUAtSqhNaiZodwvQHwmQQtX3GxW2VT2JexMzD/SdCsCRkexriWuvU5iO7PMs2MhrFi1sqwJjLB0PFHWmJAjC/0qZ8EQFGgsisKtBQQtRqWx2ckbt+5yhccWfSs6TDBJGtGzl6hnva6K//k/ZGqlAz/82LEkiPaalgE6wbYKRKP14yMzSjPoiQQYlQLVSVVU+KkwYrpfMusfJMb9gIArVZq0SrBUj8JEh9a9w2kH4MJzEpqeb5xyLg+JpgiLEmFYWVaSlJE8uCACL3Jiapab6gvDJ5DdDMEvslNR5dVspyxtMhUWpHcoV4WrTejElgiIwVrMQ00Bh+HkWl10LD35Y1UhNUQFG0+qIcyGNwy//NixJIhyg5YBO7SFNU+FgmFBKHDRMZvkqIr6xJCXWWp+xyAILyVdLtqu12bWpvV7c1J2sGFid4/JWjZmWfzTfyzecgSpUxHvGjnzI8fSKjyeZ+pZZ/K0qR49nfSI1//LNN3zx69/6ua33/n/kl7yVnnmkw0APLAaaSoSrbFHJEREFXE7CVrNn9FwutuI2QEZmn8a/GqZSmDCagABv/zYsSaIsHiUALuniQxECgVAJMeVFnwMYbvQueqVq2M+GAFRW2qZjcbRxNJSIp17tojJyphuEf47spxICbzbEAOEGJKxzYozBI9OjKMixw5qjMmNoFSPvW08KMq/rw/irkwqEe+Hz2tVhsNWBQHA/E7BUqOBhzSwlINHsv7PUpUDBGC1NMoOQwBw+DQ14M0CCFGAAMueJjIvMigS1H/82DEnyAaClgE6kzUTlafjuGRaG9hgjTTVqZu4rIXoDOzUQE5Z6pW7z3exvzgMAOFi8F9ksRZcJyGxMNwqOyize5exyt1Grdz2cI0zX97e1KsLr3PKqE18Siw9bEl1g9ppW5t9tB6V/LVqg4MBy6OZXrMpihP7YTQEURigOIBoKX6MHZkAEziD5m5Zj2FAX6nrShq2YKzIapuSs7/82LErR7yBlQi9xIUHkWiSldXQo1c2cZ3CokczIoMgoKZr6eqEFIrCoVEusmpLmTctjCGVWxKsRYlUJ3cb25ShspNLQpI1Xq57vsxSkwOJyDkGlgki5XMVQmKE2ZkYhwlZHVKqb9GBigSmBQCLBZTEGDsHTgSALPPmIfq+3cmBM9hhutqTs2mRxnviBWfMJpV9nylUq61rXxn4u5H//NixMEfOg5UIu7SFKl+Ju5nhRiZKzKyFmLhheJ98/wpSxzakxG5K/1tWZKi3Yd1j6vv1mTWpCV7aRlTg6JgbCTlNNEm7EjWbLJ1L7f/Z/7f696lAgvxoiCRmCmB2Zj/xjshGExKBAkECxK4CAg0QA1Qs/pcKlfOhTjnuZq5r1kn+xVv9LNvey2dMM/29tprM3JgzXLmUUbPd779XP/zYsTUIqHaSALj0tqyxbzMDCKsTWdkHq/3dyfZqz05TFz8z15rOXdZ787n8CwGJEEAgoyASHrS/cumj7Pj1TDlFcOJcvEwNBUjEJKVMEgAUwPgITXKgUICFQiwHgF0Ytz4vLEXeSQGJMiH6uY5pU7hPuVnTpudt1m67GfsrOzs6v80vklm8rAxD1IWjFcS1kZpGB6mpuwzO5mJ/Mn/82DE2R6R7kwA9xgUhin7G9/mZ55P/3zOyMb+TTXfDdv/X9sVotOGaRfX73escGUhZoRBEKI6UT0hrnP+q9QwqsMyv6QzYPc2EHgyrBssCIbNEBhSA8C5jogWdI+/dppJfjw8CnKFpC1BaqPpsa67WGd1cmDyAL4KZuuf8oM4D0Jh8NSKJtUf1l1FTUfjZYex9NTZU2Iw/KHWjyz/82LE7SP6AkAA9p4kbXbFVETjajVUW1/1TTWUNSKsobTzOe4iD2WtIPu6PVYeFdhb+RpMQU1FqqoHzDMIdNdg6EwWAgju9iAxEMYgoHApaSRgXHBl0IJDv9TVN/x6WSurVitGts+0ywv6P3GXZ1aVUVqO/9Zta0yvUmBmBE5XVZ6E9hsutGlWuFqiURW2rNfu1p0z3YdFM5Pa/Aux//NixO0gogpAAO6WMHV/dmez65ZdZioBCoinXYsDsfFjSXUad3T/0//7v/oqB8yrag5Tkg0VUE4yek0EDswJB4ICswiBWbMFQ2MNwcIgCa7AUWa1DcJiLDW9puMtsSSmTTGjZ6lBqi6ZZgRnJ7A7kzM67PjiHodAeLUJ7zSqrT1WnjmOh8XR1gMozl7vnNxd/7i4cgPJ1PygEKfKWf/zYMT0INHaNAT3GBRLytQz6CoZqAT/KJbyWDQlO6g7UEjwi//K8q4qdw1LaOGst5ZDAnQuCYvzRrGKm3kka/H5owMHdKmyUGVdjLsLMDAmQEUFhaQCo1QrWWGXyzBrbuQ/GI3LKKXTNy7WmZqPzc5PWaNJCQICJoLypONLMvNypOKvNxn/7tuURBhIkQehcbNU8bmySEiTD0NypP/zYsT/JQIuCATrBNzji4vOzxmuzs+b5p///m/+pOLLjc3KlmvNzZo0tg9//1M///4p10xBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/82LE+yQ6kYQM5ow8VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", "hit": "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", "land": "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", "lock": "SUQzBAAAAAABE1RJVDIAAAAYAAADbWVjaGFuaWNhbC1sYXRjaC1saWdodABUWFhYAAAARAAAA2NvbW1lbnQAT3JpZ2luYWwgcHJvZ3JhbW1hdGljIHN5bnRoZXNpczogbm8gcmVjb3JkaW5ncyBvciBzYW1wbGVzLgBUU1NFAAAADwAAA0xhdmY2MC4xNi4xMDAAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAAAcAAAT/AENDQ0NDQ0NDQ0NDQ0NDY2NjY2NjY2NjY2NjY2OCgoKCgoKCgoKCgoKCgqGhoaGhoaGhoaGhoaGhocHBwcHBwcHBwcHBwcHB4ODg4ODg4ODg4ODg4OD//////////////////wAAAABMYXZjNjAuMzEAAAAAAAAAAAAAAAAkBAYAAAAAAAAE/09fPlwAAAAAAAAAAAAAAAAA//NgxAAdwuJoIUEwAof//xjHzHERERGeIiI/c8ghl3f7xEREZ7IEIiDCCEXe///97JkwGTJkyBCM/aP+55MBgMLT/iIiP/dkyZO/7uzyZNO7iIiIiIu98Z/4iP7u7iIiIiMuyZMnrRG3aYfEDuXBD/BAMaFg+D7ygIAgcTBAEAQB8HwfCqqYpj9bxKOiiqoEn/EKSDoxWA7IqRvK//NixBgkKl7S9YlIAAYTxGRk6JNpFIjYuYFgmADuM5PoxuWh7CGK2zvcUQCi+aOShc6zz1hz0D00bolPcDl58/zwmjc5PoUabk00u56NJBP/7P//74Jzns9+R2O9/6aSJAj73v4Yxi359LTNw8iG0PRFIHyjilAHHvSIXgCkg+yEEARK7kq6liPQAytCeYiSmPh4wWGwRRtjUaobD//zYsQXJLEexsPbeAEUJyM4emN2oxOS+fldqWSmn1SXbct4FH+2zTnpXtSsb1GnDIJGAAAJRQnXhWNd7ObZbPxnuW8uOa1pPi0mq7Ft8vwpYQUS67k7oqGaF5RGGPxN93XHWS4wuOt3wbJ/jfONNv5pr+Df/R2WNOLjf653DvlO4//N/hXH/+FqEK3watEwRMyRMOCiEEZMkZMEj6//82LEFCMaBpAM0FmIgzqhZy+T7Ub60cZoI1BrkwZB8GwfBsHOVB7kwc5XuVBrkwYtZaK1QCaM2ILEEakGJENXVK1RU3ql9q3/GaKNUcZ+M/R/RUDCIKFNCNhvsJ/hF/hNZoRo1nsxFYSgJRPaMHjOVpbiss2K/RFCT/oCnVxn/xhoRKBpFa03FU5ltl9DFFP7sQ6GEoNXiwrJodl1//NgxBcjM94AAM+pIC5f/////////6lb6Rt3C25mFG+6YHgGxg3gymGoFoY8YT5o3HImgEu+aUBXJgNhnAnTAomBMiCQIMhiAg4B3lp//////////SSRLxdIsK6CEMAK1A/X0DNjwFIIX2FwkWJ02R/////////////////+ktEyNkV0lbUABXQXdHFCsJqeEr/X56r6vxRx1cID//NixBkZ8gHmXg8VCMMDAQSwhem5XsZ/ux0kdGbhqYRAwKAqKTEX6s5Uvff/7qdNo82u82m////+meYNgJRCFiEMnfkkFl/9rErvY3X5Eqp7jpEqpTzpFpVQ/6kMFYAgoYGCDo6RyNWstlIyayWUjrZk5OjkrEETiGQBNFIqGkaB7JBmYH77toZUdCMjWWWzIylks//5f//////ssv/zYsRBGxIo8CwbBwlZY6GRGrKGBggYMFQNVEVplV+mmn/+mm3/TTV7+0VX/6qr//Kqr/9VVfqklUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "pad": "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", "pickup": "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zc4dFCrekS6O3vc60adLruXfxPx3UXHM1t/dPHVTUfFTW1oYljWspz31TWzPUptdXT6IG5apocrJduz2lSrHIzM0sLq4+yDrOWns1kA52RGhrW2MakFx1rmIqPUMaISn6kyweMlCIrG0eohjg+KEJy5JOcQj7Q4biAjGCCaaco+qvhFe26iEM9mMEOY7tVUXLQr/82DEjR7kFowYAtFQ236vRC+3bt6FjwyO22tFzDS05/6iPURTbMRL5NVsInUzs91em+U4yI053t+8acQmBQ4BR5i6iZrKsRq9vZONlA+vDbCEztyjFHLkw2LQqMO2QzWk8GJezruScokpahqlB+9WK6G6KlDuyof22Zi05esRLFBMRZWLNdjocrqaVjKVTsEDh0V0zfbeyCT6Wfj/82LEoBuUBogYAI1N0Pl32phIOCrCxEyh5990AnEtC3gjAksFDHYYUt3Bo8xZUzOMg6g75WxgIHwT1X7GRMaU35P/Mrp3bpm8rySeWd7N5S4yQ3r97M+8nlevnx/ML2TtbpWsLLNK9m6unZppH71qZp/O1Tol5JOiTZdMSudq50xmyhZ9j4DAF6PtLpouA/Va/7U/YXkjCjWF7Mze//NixMEXjBaEGgFFeEa2JXK5+rXr17z+QtCeYR9sqtVrEW52yq5Eq1XMTIrnfVrCfrpmfP5nr2ad8+lan75ifzPp1f//Ly1PP87/XzXRNje+Habss6JJJyLo/9iW9wVElcEt9Fo1stYBPAKiSTts6aokeAalqU24zeps5a+0XXLA5e0vincZ0BxmQs1ZVEHer0uFqrLcMa1rH6tnVP/zYMTyJdQWTAAAX6Day/WXcu/lVpaXC7Ldd3ytaypq8ZuXLVW9TWt449paXn5d3Z3haq2cVQZ5Zf//7ZZZY5//8ZWssdCP/4qhgoYGCDhBY6tZUdJ//+6lFZNJOE3IURUsdOF0COef/+5IlVlUk1F0EN//9RQoipY6cLlC6aSqyaS7BoEgCgMCoHA+CgXDA4TEJY6oucKgKAwKgv/zYsTpIJQGKAABsa3AeDgLggBYNAiIhkPDYgIyBBOrq6upRlGrhNyEiKljpQugRtuyykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/82LE9iLb9PAEANNQqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq", "pop": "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", "splat": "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d22avPjvjdv37WjTxs4z5SToyckxJLvLScnJooPBgEzvEw4mRO36d60pPTtYC1QkVjisiCvaT9QsaCLPa//9dQJKmBAIixfiJApB5F0cAJhSjnVxOTgnkk8jx2cJwzPZ02iOhR+F5QxWujedymwMQdDan06Zx0m8rO7J11AhCfbz6q5ragV8dyX/82DESTE0ElzRingAc4OaGOk+zqRQQHG+csDU/YzpQpKODftz3n3amqV7vGK3eLflXpVXK0vJ5v5VZdYc7ue3BX404XbN2bttCdX2u/bLeeZ//5v/J5v/5fP/5//3nnfS+ZETTzSyvHn76T//////////uv///+r+7////7p07///a2tXu//+6QAE5AgAAAhbIABe12MopQgHPDz/82LEEySBmnm1hdAAHmcoB2ARZ8Wc75il2DAheiOxhc3PrAAAMCTVmQdZX0r4AFzEsP+reNSxNGDFQKZ7ODm6j4iwW7LiNrCgYJAB81TUrYLeYhuQV8+oiUsa/K901AszI8SDxvPH/z33Dtmr+HL9JYv1LFODRIVBVR4sDTQVBp46Uf/y2+z//9YK6/2v0K5opyONy8BjTgZjfbm9//NixBEfubZYAcbAAbspvVqa1lq1TVuUtnLLPLdnmWfLX6tVaWW1HCROQWhgtUYxAYSPzElMgCY24OVQyoXQbRFQoZEEkQnoGIQoVI4p9K0K7YA/rE3rceaciHJztfuGde3bsaxtdd2GrjT23OVVX/0pXLyVVVv+oeqqnLiSUgbIIggdfEE1K0ZVNQmA8QgAhkEoHXBKXLlrAhFpkv/zYMQiH3HiMABiH0jMAhGw9ASEYpiSWce1daoqbTM0M1yqqtqKr9bfK9CwShMUSDx2mwSsaoOYO8OoWUCCbQcQC0AtAZgHYFKBlDlUgtw/ielhJUqDyOk5lyulLOsPIMMEAOH57kv+SnnK5xYSdmmwS1yJWU6JSREq9/30aiDY4EOAJg4FGgo05JqNIlI41PjaiJQAVgqIoKN05P/zYsQzHbJ56AAzxamNIsDJgEsJBt4li2ztSuBzLR+qliZvCjeVWrpaTs7Li0NYMoboixKA5iYhymcIcWJfG6TpDlcrma261tLNb///oYGMNhoURUsdOLoDZpCWKnC5QucLFSxU4XKIzBKREJY6ULlC5UsVLHShdAbEwpEQyHhsYEZAcOlipw6o2eDIWEI0HxgRiAjXUTSTqbiYEgr/82LETB5Z4MAISwOlgsKRMGsOBDEQ0PlrUMDaElJI5DyPQnkAexIH8dhJHIeROIY8EskHkapppBiVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", "throw": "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", "tick": "SUQzBAAAAAABDFRJVDIAAAARAAADY2xpY2stY2xpcC1zb2Z0AFRYWFgAAABEAAADY29tbWVudABPcmlnaW5hbCBwcm9ncmFtbWF0aWMgc3ludGhlc2lzOiBubyByZWNvcmRpbmdzIG9yIHNhbXBsZXMuAFRTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABAAAAykAampqampqampqampqampqampqampqampqnJycnJycnJycnJycnJycnJycnJycnJycnM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7/////////////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDTgAAAAAAAAMppjMwQwAAAAAAAAAAAAAAAAD/82DEABeA5qgXSWAACwIye5z8EGLhQMEjlwuCZOoAcNt1CH9Nr16+85Sl5YOCQJBMcOwICJEdmZ/7CxevuUBAaCAIS63rD8H+sHz//wQcXPiMH1Ag4EDmUcJ//h//8uf+CDv4gOFP8Rh+IGAAAQAAohAAFQRC/hgHxYGdh5ybJnA4UBei1wARwbKJ4JkuH+LlEdCC9JnqDohAwAj/82LEMSxbIq1/kqABHA2xvC8QAiWRUtAYMAI/EJh3Dki3Huav5ASGMsyMEmebIJIqMFJskQccwqmyZ0QgFrNe7SkH2SRd1uoZ8cozl06TIrggoQpMzp4mTmtRNJPdn2//N6peMSYLhPlw8bs6KS00NSSjdBKiy6LVLpJLZakknRLyJAuS43ETEgqcTv+KgAgA3+tVVXaqSqqo5EFC//NixA8h2b5JZcbIAE3P/WNLS0tLS0tLS5fvHkSZUkMhKBgpkCpqxWal1NvHLKmlUajUajUapaXHHHmqams/+8atnHmX//cd0sptazwzwq8lOUa3NqAhYc4KzaBQSq6hqfCIqVSZMkVKLA0IiRIkqFAoDQNHa+saNf5Ik1tZX/+3fQ1f/TVwpgKEAFwy2siOfkR6aI16pRV9ymBg0P/zYsQXE7HeBkYIjPT9UVf0Vf1RF//cqTjSzLi8qclrypa1ERR6C0aNKKsEyPrFRb+LM/rbrFG/qF2fxTireLkXRZn8VUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "turbo": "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ZBX1SjdJtvrNVX/UoBOJJj22NVLlVSNYBRv/82LE+CXCDjASwwzY1hqVWcNS/pfqSqX7NW/hqSqR9WN/GZQFE6W8WD8JK7//K+TwVE7/hJnjQVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NixPEjEzX0BHmG7VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zYMRwAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "zap": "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"};
const sfx=(n,...a)=>{if(AC&&SFX&&!muted)SFX[n](AC.currentTime,...a)};
// ---------- items: own names, shapes and icons (the 14 items) ----------
const ITEMS={
 turbo:{n:'Turbo-Kapsel',svg:'<g transform="rotate(-38 12 12)"><path d="M8.4 19.4l1.3 3.6 2.3-2.4 2.3 2.4 1.3-3.6z" fill="#ffb020" stroke="#1b2a4a" stroke-width="1.2" stroke-linejoin="round"/><rect x="6.5" y="2" width="11" height="18" rx="5.5" fill="#1fc6b4" stroke="#1b2a4a" stroke-width="1.6"/><path d="M6.6 10.6l2.7-2 2.7 2 2.7-2 2.7 2v3l-2.7-2-2.7 2-2.7-2-2.7 2z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1" stroke-linejoin="round"/><path d="M9.2 5.4c.6-1 1.6-1.5 2.8-1.5" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/></g>'},
 oil:{n:'Ölklecks',svg:'<path d="M3 16c0-3 4-4 6-3 1-3 6-4 8-1 3 0 5 2 4 4-1 3-5 3-8 3-4 1-10 1-10-3z" fill="#4a2a6e" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="9" cy="15" rx="2.6" ry="1" fill="#c89cff" opacity=".8"/><path d="M15 3c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#6a3d9a" stroke="#1b2a4a" stroke-width="1.4"/>'},
 mine:{n:'Bombe',svg:'<circle cx="11" cy="14" r="7.5" fill="#23252e" stroke="#1b2a4a" stroke-width="1.6"/><rect x="8" y="5.5" width="6" height="3" rx="1" fill="#ffc21a" stroke="#1b2a4a" stroke-width="1.2"/><path d="M14 6c2-3 4-2 5-4" stroke="#ff5a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="19.5" cy="2.5" r="1.8" fill="#ffd23a"/>'},
 drone:{n:'Jäger-Drohne',svg:'<path d="M5 7l14 10M19 7L5 17" stroke="#1b2a4a" stroke-width="2.2"/><g fill="#7fd0ff" stroke="#1b2a4a" stroke-width="1.3"><ellipse cx="5" cy="7" rx="3.3" ry="1.4"/><ellipse cx="19" cy="7" rx="3.3" ry="1.4"/><ellipse cx="5" cy="17" rx="3.3" ry="1.4"/><ellipse cx="19" cy="17" rx="3.3" ry="1.4"/></g><circle cx="12" cy="12" r="4.6" fill="#1f6fff" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="12" cy="12" r="1.9" fill="#fff"/><circle cx="12" cy="12" r=".9" fill="#ff3b30"/>'},
 hammer:{n:'Gewitterhammer',svg:'<path d="M11 10l3 3-7.5 8-3-3z" fill="#8a5a34" stroke="#1b2a4a" stroke-width="1.5"/><path d="M8 4l7-2 7 7-2 7-4-1 1-4-3-3-4 1z" fill="#9aa3b3" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 4l-1 3 2 0-1 3M18 8l-2 2 1 1-2 2" stroke="#ffe14a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'},
 comet:{n:'Rakete',svg:'<path d="M2 20l6-10 3 3z" fill="#ffb020"/><path d="M4 21l3-6 2 2z" fill="#ff3b30"/><path d="M9 15c0-6 5-11 12-12-1 7-6 12-12 12z" fill="#f4f6ff" stroke="#1b2a4a" stroke-width="1.6"/><circle cx="15.5" cy="8.5" r="2" fill="#3ab0ff" stroke="#1b2a4a" stroke-width="1.2"/><path d="M9 15l-2-3 3-1M9 15l3 2 1-3" fill="#ff5fa2" stroke="#1b2a4a" stroke-width="1"/>'},
 gball:{n:'Ringkugel',svg:'<circle cx="12" cy="12" r="8.5" fill="#35c75a" stroke="#1b2a4a" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="10.5" ry="3.4" fill="none" stroke="#f4fff0" stroke-width="2.2"/><ellipse cx="12" cy="12" rx="10.5" ry="3.4" fill="none" stroke="#1b2a4a" stroke-width=".8" opacity=".5"/><circle cx="9" cy="8" r="2" fill="#fff" opacity=".7"/>'},
 rball:{n:'Spürkugel',svg:'<circle cx="12" cy="12" r="8.5" fill="#ee3b3b" stroke="#1b2a4a" stroke-width="1.6"/><path d="M6 9l4 3-4 3M11 9l4 3-4 3" fill="none" stroke="#fff3e0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="17.5" cy="12" r="1.6" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1"/>'},
 turbo3:{n:'Dreifach-Turbo-Kapsel',svg:'<g stroke="#1b2a4a" stroke-width="1.2"><rect x="2" y="8" width="6" height="12" rx="3" fill="#1fc6b4"/><rect x="9" y="3" width="6" height="12" rx="3" fill="#1fc6b4"/><rect x="16" y="8" width="6" height="12" rx="3" fill="#1fc6b4"/></g><path d="M3 13h4M10 8h4M17 13h4" stroke="#ffd23a" stroke-width="1.6"/><text x="12" y="23" font-size="7" text-anchor="middle" fill="#fff" stroke="#1b2a4a" stroke-width=".6" font-family="sans-serif" font-weight="900">3</text>'},
 double:{n:'Doppel-Ich',svg:'<circle cx="9" cy="8" r="4" fill="#7b3cff" stroke="#1b2a4a" stroke-width="1.4"/><path d="M3 21c0-5 3-8 6-8s6 3 6 8z" fill="#7b3cff" stroke="#1b2a4a" stroke-width="1.4"/><g opacity=".75"><circle cx="16" cy="8" r="4" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1.5 1"/><path d="M10 21c0-5 3-8 6-8s6 3 6 8z" fill="#5ff2ff" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1.5 1"/></g>'},
 fakebox:{n:'Falsche Krone-Box',svg:'<rect x="3" y="5" width="18" height="16" rx="3" fill="#a9dcff" stroke="#1b2a4a" stroke-width="1.6"/><g transform="rotate(-18 12 12)"><path d="M7 15l-.6-6 3 2.4L12 7l2.6 4.4 3-2.4-.6 6z" fill="#ffd23a" stroke="#1b2a4a" stroke-width="1.1" stroke-linejoin="round"/></g><text x="19" y="8" font-size="7" fill="#ff3b30" font-weight="900" font-family="sans-serif">?</text>'},
 beetle:{n:'Spiegelkäfer',svg:'<ellipse cx="12" cy="14" rx="6" ry="7" fill="#2a8f86" stroke="#1b2a4a" stroke-width="1.5"/><path d="M12 7v14" stroke="#1b2a4a" stroke-width="1.2"/><path d="M6 11L1.5 7.5 5 14zM18 11l4.5-3.5L19 14z" fill="#e8f6ff" stroke="#1b2a4a" stroke-width="1"/><circle cx="12" cy="6" r="2.6" fill="#1b2a4a"/><circle cx="11" cy="5.4" r=".7" fill="#fff"/><path d="M9 4L7 1.5M15 4l2-2.5" stroke="#1b2a4a" stroke-width="1"/>'},
 hook:{n:'Greifarm',svg:'<path d="M3 21C8 16 9 11 13 9" stroke="#7fffd0" stroke-width="2" fill="none" stroke-dasharray="2 1.4"/><path d="M13 9l2-5 4 2-1.6 3.4M15 4c3-1 6 1 5.6 4.4" stroke="#1b2a4a" stroke-width="1.4" fill="#9aa3b3"/><path d="M12.4 9.4a3.8 3.8 0 0 0 6.6 1.4" stroke="#ee3b3b" stroke-width="2.6" fill="none" stroke-linecap="round"/>'},
 curse:{n:'Königsfluch',svg:'<path d="M3 18l-1-11 5.5 4.5L12 4l4.5 7.5L22 7l-1 11z" fill="#ffc21a" stroke="#1b2a4a" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="17" width="18" height="4" rx="1" fill="#e09a00" stroke="#1b2a4a" stroke-width="1.3"/><circle cx="12" cy="13" r="2" fill="#b34dff" stroke="#1b2a4a" stroke-width=".9"/><path d="M5 2.5l1 2M19 2.5l-1 2M12 .5v2" stroke="#b34dff" stroke-width="1.5" stroke-linecap="round"/>'},
 weather:{n:'Wetterumschwung',svg:'<rect x="4" y="3" width="16" height="19" rx="4" fill="#dff3ff" fill-opacity=".7" stroke="#1b2a4a" stroke-width="1.5"/><path d="M7 11a3 3 0 0 1 3-3 4 4 0 0 1 7.4 1.2A2.4 2.4 0 0 1 17 14H8a2.6 2.6 0 0 1-1-3z" fill="#5b6273" stroke="#1b2a4a" stroke-width="1"/><path d="M9 16l-1 3M12.5 16l-1 3M16 16l-1 3" stroke="#3a9bff" stroke-width="1.5" stroke-linecap="round"/><path d="M13 12.5l-1.4 2h1.6l-1 2" stroke="#ffe14a" stroke-width="1.1" fill="none"/>'}};
const IKEYS=Object.keys(ITEMS);
const icon=k=>k?`<svg viewBox="0 0 24 24">${ITEMS[k].svg}</svg>`:'';
// v20: 14 fixed items (ITEMS.md; Turbo-Kapsel has a single and a 3-charge form). Group: T tempo, V defence, N trap, A attack, S super-rare.
// Weights per place band 1-2 / 3-5 / 6-7 / 8-12 (percent, ITEMS.md table, every band sums to 100).
const IG={turbo:'T',turbo3:'T',comet:'T',hammer:'V',double:'V',oil:'N',mine:'N',fakebox:'N',beetle:'A',gball:'A',rball:'A',drone:'A',hook:'A',curse:'S',weather:'S'};
const WT={turbo:[22,19,18,14],turbo3:[0,3,7,12],comet:[0,0,4,14],hammer:[20,10,4,0],double:[0,10,6,3],oil:[14,9,5,0],mine:[12,8,5,2],fakebox:[12,7,3,0],
 beetle:[8,8,8,6],gball:[12,12,8,4],rball:[0,9,11,10],drone:[0,0,7,9],hook:[0,5,6,10],curse:[0,0,4,9],weather:[0,0,4,7]};
// these five hang behind the kart right after pickup (while in the front slot) and absorb one hit from behind until used
const HAM_R=7, NOUSE1=['hook','rball','beetle'];   // hammer slam radius; items 1st place cannot use (nobody ahead) are discarded at the next item box
const HANG=['oil','mine','fakebox'],HANGV=[...HANG,'hook'];   // HANGV = what is drawn on the kart rear; only HANG blocks hits (the Greifarm sits there but does not block)
const band=p=>p<=2?0:p<=5?1:p<=7?2:3;
// box draw: weights of the place band. No duplicate of a held item (single and 3er Turbo-Kapsel count as one), no super-rare while
// one is held or in play (one at a time, 20 s pause after it ends)
const fam=k=>k==='turbo3'?'turbo':k;
function drawItem(place,held=[],rnd=Math.random,real=place,gap=0,lap=2){if(place>=6&&!(RACE.droneN|0)&&lap>=2&&!held.some(k=>k&&fam(k)===fam('drone')))return 'drone';const b=band(place),hf=held.filter(Boolean).map(fam),srOk=!(RACE.srBusy>0)&&!held.some(k=>k&&IG[k]==='S');
  let tot=0;const w=[];for(const k of IKEYS){let x=WT[k][b];if(k==='comet')x=real>=7&&lap>=2?(real-6)*.9*(.25+Math.min(gap/200,1.5)*1.1):0;   // v24.3 Rakete: only real places 7-12, rarest at 7, more likely the further back and the bigger the gap to the leader
    if(x>0&&!(k==='beetle'&&place===1)&&!(k==='drone'&&(place<6||(RACE.droneN|0)>=(RACE.droneMax||2)||(lap<2&&gap<250)))&&!hf.includes(fam(k))&&!(IG[k]==='S'&&!srOk)){w.push([k,x]);tot+=x}}
  if(!tot)return 'turbo';let x=rnd()*tot;for(const [k,v] of w){x-=v;if(x<=0)return k}return w[w.length-1][0]}
// homing projectiles: a fixed, learnable final approach. HW = hammer window before impact
const PRJ={ballR2:5.2,drone:{fin:3,hw:.9,rad:7,coins:5,name:'Jäger-Drohne',col:'#3a8bff'},rball:{fin:.5,hw:.25,name:'Spürkugel',col:'#ff4a3a'},beetle:{fin:1,hw:0,name:'Spiegelkäfer'},hook:{fin:.6,hw:0,name:'Greifarm'},curse:{fin:.3,hw:0,name:'Königsfluch'}};
const DUR={slip:.8,mine:2,drone:1.2,tumble:1.2,ball:1.2};   // v21.2 hit levels: light .8 s, medium 1.2 s, heavy 2 s (ITEMS.md)

// ---------- item boxes: three rows of seven across the road, own crystal-star symbol ----------
const boxT=canvasTex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff9dba');gr.addColorStop(.45,'#ffe2a6');gr.addColorStop(1,'#b79cff');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const rg=g.createRadialGradient(w*.5,h*.5,10,w*.5,h*.5,w*.6);rg.addColorStop(0,'rgba(255,246,214,.55)');rg.addColorStop(1,'rgba(255,246,214,0)');g.fillStyle=rg;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.beginPath();g.moveTo(26,70);g.lineTo(70,26);g.moveTo(26,118);g.lineTo(118,26);g.moveTo(w-30,h-84);g.lineTo(w-84,h-30);g.stroke();
  g.fillStyle='rgba(255,255,255,.85)';for(const [x,y,r] of[[200,52,5],[58,196,4],[214,180,3]]){g.beginPath();g.moveTo(x,y-r*2.4);g.lineTo(x+r*.6,y-r*.6);g.lineTo(x+r*2.4,y);g.lineTo(x+r*.6,y+r*.6);g.lineTo(x,y+r*2.4);g.lineTo(x-r*.6,y+r*.6);g.lineTo(x-r*2.4,y);g.lineTo(x-r*.6,y-r*.6);g.closePath();g.fill()}});
const boxM=new T.MeshPhysicalMaterial({map:boxT,emissive:'#ffffff',emissiveMap:boxT,emissiveIntensity:.24,roughness:.08,metalness:0,transmission:0,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
const boxG=RB(1.36,1.36,1.36,.2,1);boxM.flatShading=true;boxM.color.set('#ffe9dc');boxM.opacity=.36;boxM.emissiveIntensity=.17;
// gold frame along the twelve edges with a pearl on every corner (one merged mesh, instanced)
const boxFG=(()=>{const a=.7,gs=[];for(const s of[-1,1])for(const u of[-1,1]){gs.push(new T.BoxGeometry(2*a,.06,.06).translate(0,s*a,u*a),new T.BoxGeometry(.06,2*a,.06).translate(s*a,0,u*a),new T.BoxGeometry(.06,.06,2*a).translate(s*a,u*a,0));for(const w of[-1,1])gs.push(new T.OctahedronGeometry(.11,1).translate(s*a,u*a,w*a))}return mergeGeometries(gs.map(noUV))})();
const boxFM=mat('#e2b64e',{metalness:.9,roughness:.24,emissive:'#7a4a08',emissiveIntensity:.5});
// inner core: our crystal star, solid and bright so it reads against sky and dark walls alike
// the sign inside the crystal cube is the Kronenring crown: a gold crown with three pearls on a band
const coreG=crownGeo().scale(1.05,1.05,1.25);
const coreM=mat('#ffc400',{emissive:'#e08400',emissiveIntensity:1.15,roughness:.3,metalness:.3});
const coreO=mat('#7d1730',{roughness:.5,emissive:'#3a0a14',emissiveIntensity:.4});
const BOX_O=[-9,-6,-3,0,3,6,9],BOX_DBL_O=[-6,6],BOX_APPEAR=1.2,BOX_BACK=.3,BOX_R2=5.2;   // lanes of a row; of these the stacked pairs (a twin 1.55 m above, one pick-up = two items); v24.7: box is back after .3 s (was 1.0), pick-up radius 2.3 m (was 1.6)
const ROWS=SEC.boxRows.map(r=>r.i);   // a track row may name its own lanes: {i, o:[...], dbl:[...]}
const boxes=[];SEC.boxRows.forEach(({i,o:lanes=BOX_O,dbl=BOX_DBL_O})=>lanes.forEach(o=>{const m=new T.Object3D();const c=new T.Object3D();m.add(c);const co=new T.Object3D();co.scale.setScalar(1.14);co.position.z=-.03;m.add(co);m.userData.core=c;m.userData.coreO=co;const p=at(i,o,1.3+rampH(i,o));m.position.copy(p);m.scale.setScalar(.01);const pb={m,i,o,p,t:0,ph:Math.random()*6,glint:0};boxes.push(pb);
 if(dbl.includes(o)){pb.dbl=true;const m2=m.clone(false);m2.userData={};const c2=new T.Object3D();m2.add(c2);const co2=new T.Object3D();co2.scale.setScalar(1.14);co2.position.z=-.03;m2.add(co2);m2.userData.core=c2;m2.userData.coreO=co2;const p2=p.clone();p2.y+=1.55;m2.position.copy(p2);m2.scale.setScalar(.01);boxes.push({m:m2,i,o,p:p2,t:0,ph:Math.random()*6,glint:0,tw:pb})}}));
const boxI={sh:new T.InstancedMesh(boxG,boxM,boxes.length),fr:new T.InstancedMesh(boxFG,boxFM,boxes.length),c:new T.InstancedMesh(coreG,coreM,boxes.length),co:new T.InstancedMesh(coreG,coreO,boxes.length)};boxI.sh.renderOrder=3;for(const k in boxI){boxI[k].frustumCulled=false;S.add(boxI[k])}
function boxSync(){for(let k=0;k<boxes.length;k++){const m=boxes[k].m;m.updateMatrixWorld(true);boxI.sh.setMatrixAt(k,m.matrixWorld);boxI.fr.setMatrixAt(k,m.matrixWorld);boxI.c.setMatrixAt(k,m.userData.core.matrixWorld);boxI.co.setMatrixAt(k,m.userData.coreO.matrixWorld)}for(const k in boxI)boxI[k].instanceMatrix.needsUpdate=true}

// ---------- shared meshes for item effects ----------
const fxM={oil:mat('#3d1f5e',{roughness:.08,metalness:.3,envMapIntensity:1.2}),oilHi:mat('#b98cff',{roughness:.1,transparent:true,opacity:.55}),
  mine:mat('#4a5060',{roughness:.35,metalness:.6}),mineTop:mat('#5b6273',{roughness:.3,metalness:.5}),mineLed:glow('#ff3b30',2),
  drone:phys('#1f6fff',{roughness:.2}),rotor:mat('#bfe6ff',{transparent:true,opacity:.6}),droneEye:glow('#ffffff',1.5),
  shard:phys('#3a8bff',{roughness:.2}),
  ham:mat('#9aa3b3',{roughness:.25,metalness:.85,flatShading:true}),hamGlow:glow('#ffe14a',2.2),wood:mat('#8a5a34',{roughness:.7}),
  wave:new T.MeshBasicMaterial({color:'#9ff3ff',transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),
  cometW:phys('#f4f6ff',{roughness:.2}),cometR:phys('#ff5fa2',{roughness:.25}),cometB:glow('#3ab0ff',1.2),flame:new T.MeshBasicMaterial({color:'#ffb020',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})};
const fxG={oil:new T.CircleGeometry(1.25,28),drop:new T.SphereGeometry(.3,12,8),mine:new T.CylinderGeometry(.55,.62,.28,6),mineTop:new T.CylinderGeometry(.35,.4,.14,6),led:new T.TorusGeometry(.4,.05,6,18),
  droneB:new T.SphereGeometry(.45,18,12),rotor:new T.CylinderGeometry(.32,.32,.03,16),arm:new T.BoxGeometry(1.5,.08,.08),shard:new T.TetrahedronGeometry(.22),wave:new T.TorusGeometry(1,.12,6,32)};
function mkMine(){const g=new T.Group();if(MSH.mine){g.add(mshFit('mine',1.5));S.add(g);return g}add(fxG.mine,fxM.mine,g,0,.14,0);add(fxG.mineTop,fxM.mineTop,g,0,.3,0);const led=add(fxG.led,fxM.mineLed.clone(),g,0,.3,0,false);led.rotation.x=Math.PI/2;g.userData.led=led;S.add(g);return g}
function mkOil(){const g=new T.Group();const a=add(fxG.oil,fxM.oil,g,0,.05,0,false);a.rotation.x=-Math.PI/2;a.scale.set(1,.8,1);const b=add(fxG.oil,fxM.oilHi,g,.3,.06,-.2,false);b.rotation.x=-Math.PI/2;b.scale.set(.35,.18,1);S.add(g);return g}
// Meshy/Blender models (assets/models/items): the code shapes stay as fallback until a file is loaded
const MSH={};
// v21 "knallig": every item model gets more saturated colours and a little self-light (looks bright even in shade)
function knall(m,sat=1.55){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float lq=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=clamp(mix(vec3(lq),diffuseColor.rgb,'+sat.toFixed(2)+')*1.1,0.,1.);}')};m.customProgramCacheKey=()=>'knall'+sat;if(m.map){m.emissive.set('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.2}m.needsUpdate=true}
function mshFit(k,size,base=true,ry=0,rx=0){const o=MSH[k].clone();o.rotation.set(rx,ry,0);o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),s=size/Math.max(sz.x,sz.y,sz.z);o.scale.setScalar(s);o.position.set(-c.x*s,(base?-bb.min.y:-c.y)*s,-c.z*s);const g=new T.Group();g.add(o);return g}
const MSH_HAND={hook:.8,comet:.91,beetle:.7,rball:.85,double:.6,curse:.7,weather:.7};
function mshLoaded(k){if(TRACK.model(k))return;if(ITEMS[k])ICQ.push(k);if(MSH_HAND[k]&&HANDMK[k])HANDMK[k]=()=>mshFit(k,MSH_HAND[k],false);if(k==='hammer')racers.forEach(r=>{const h=r.hamMesh;if(!h)return;h.children.forEach(o=>o.visible=false);h.add(mshFit('hammer',1.75))});
}
function mkDrone(){if(MSH.drone){const g=mshFit('drone',1.8,false);S.add(g);return g}const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(1,.6,1.2);add(new T.SphereGeometry(.16,10,8),fxM.droneEye,g,0,0,.5,false);
  [[.6,.6],[-.6,.6],[.6,-.6],[-.6,-.6]].forEach(([x,z])=>{add(fxG.rotor,fxM.rotor,g,x,.18,z,false)});const a1=add(fxG.arm,fxM.drone,g,0,.1,0);a1.rotation.y=Math.PI/4;const a2=add(fxG.arm,fxM.drone,g,0,.1,0);a2.rotation.y=-Math.PI/4;S.add(g);return g}
function mkHammer(){const g=new T.Group();add(new T.CylinderGeometry(.06,.07,1.3,8),fxM.wood,g,0,.65,0);add(new T.BoxGeometry(.75,.42,.42),fxM.ham,g,0,1.35,0);
  [[0,.22,.6,.03],[.2,.05,.03,.35],[-.2,-.05,.03,.35]].forEach(([x,y,w,hh])=>add(new T.BoxGeometry(w,hh,.44),fxM.hamGlow,g,x,1.35+y,0,false));g.visible=false;return g}
function mkComet(){const g=new T.Group();const b=add(new T.CapsuleGeometry(.95,2.4,12,24),fxM.cometW,g,0,1.25,0);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.95,1.3,24),fxM.cometR,g,0,1.25,2.35).rotation.x=Math.PI/2;
  add(new T.TorusGeometry(.97,.12,8,28),fxM.cometR,g,0,1.25,-.4);add(new T.SphereGeometry(.4,16,10),fxM.cometB,g,0,1.7,1.2).scale.set(1,.7,1.2);
  [0,1,2,3].forEach(k=>{const f=add(RB(.12,1,.9,.05,2),fxM.cometR,g,0,1.25,-1.4);f.rotation.z=k*Math.PI/2;f.position.x=Math.sin(k*Math.PI/2)*.9;f.position.y=1.25+Math.cos(k*Math.PI/2)*.9});
  const fl=add(new T.ConeGeometry(.42,2.4,16),fxM.flame,g,0,1.25,-3.1,false);fl.rotation.x=-Math.PI/2;g.userData.fl=fl;if(MSH.comet){g.children.forEach(o=>{if(o!==fl)o.visible=false});const m=mshFit('comet',4.2,false,Math.PI/2);m.position.y=1.25;g.add(m)}g.visible=false;S.add(g);return g}


// ---------- new item meshes: Turbo-Kapsel, balls; small hand models of every item ----------
const capT=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#1fc6b4';g.fillRect(0,0,w,h);g.strokeStyle='#ffd23a';g.lineWidth=12;g.lineJoin='round';g.beginPath();for(let x=-20;x<=w+20;x+=32)g.lineTo(x,h*.55+((x/32|0)%2?-16:16));g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(w*.3,h*.2,40,12,0,0,7);g.fill()});
const gT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#35c75a';g.fillRect(0,0,w,h);g.fillStyle='#2aa24a';for(let i=0;i<10;i++){g.beginPath();g.arc(rnd()*w,rnd()*h,4+rnd()*5,0,7);g.fill()}});
const rT=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#ee3b3b';g.fillRect(0,0,w,h);g.strokeStyle='#fff3e0';g.lineWidth=7;g.lineJoin='round';for(let x=8;x<w;x+=32){g.beginPath();g.moveTo(x,10);g.lineTo(x+16,h/2);g.lineTo(x,h-10);g.stroke()}});
Object.assign(fxM,{cap:rim(phys('#fff',{map:capT,roughness:.3}),'#d8fff8',.3),stem:mat('#fff4dc',{roughness:.6}),eye:mat('#1b2a4a',{roughness:.4}),
  gball:phys('#fff',{map:gT,roughness:.18}),ring:glow('#f4fff0',1.3),rball:phys('#fff',{map:rT,roughness:.18}),rfin:mat('#fff3e0',{roughness:.4}),
  prism:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transmission:0,iridescence:1,iridescenceIOR:1.6,clearcoat:1,emissive:'#7fd8ff',emissiveIntensity:.35}),
  jar:mat('#e9e2ff',{roughness:.3,transparent:true,opacity:.85}),bolt:glow('#ffe14a',1.6),glove:mat('#ffffff',{roughness:.5})});
Object.assign(fxG,{ball:new T.SphereGeometry(.5,24,16),ring:new T.TorusGeometry(.62,.06,8,32),fin:new T.ConeGeometry(.16,.4,4)});
// Turbo-Kapsel: teal booster capsule with the gold zigzag band, a small nozzle and a flame
function mkCaps(s=1){const g=new T.Group(),q=new T.Group();g.add(q);if(MSH.turbo){q.add(mshFit('turbo',1.3*s));q.rotation.z=-.45;return g}add(new T.CapsuleGeometry(.2*s,.34*s,6,16),fxM.cap,q,0,.44*s,0);
  add(new T.CylinderGeometry(.11*s,.16*s,.1*s,12),fxM.stem,q,0,.1*s,0);const f=add(new T.ConeGeometry(.09*s,.24*s,10),fxM.bolt,q,0,-.06*s,0,false);f.rotation.x=Math.PI;q.rotation.z=-.45;q.position.y=.02*s;return g}
function mkBall(type,s=1){const g=new T.Group();if(type==='rball'&&MSH.rball){const m=mshFit('rball',1.8*s,false);g.add(m);g.userData.ball=m;return g}if(type==='gball'&&MSH.gball){const m=mshFit('gball',1.8*s,false);g.add(m);g.userData.ball=m;return g}const b=add(fxG.ball,type==='gball'?fxM.gball:fxM.rball,g);b.scale.setScalar(s);
  if(type==='gball'){const r=add(fxG.ring,fxM.ring,g,0,0,0,false);r.rotation.x=Math.PI/2;r.scale.setScalar(s);g.userData.spin=r}
  else{[-1,1].forEach(k=>{const f=add(fxG.fin,fxM.rfin,g,k*.42*s,0,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)});const f=add(fxG.fin,fxM.rfin,g,0,.42*s,-.25*s);f.rotation.x=-Math.PI/2;f.scale.setScalar(s)}
  g.userData.ball=b;return g}
// small 3D models in the rider's hand (about hand size); world-sized meshes are made separately
const HANDMK={
 turbo:()=>mkCaps(.7),
 oil:()=>{if(MSH.oil)return mshFit('oil',.5,false);const g=new T.Group();add(new T.CylinderGeometry(.13,.16,.34,14),fxM.jar,g,0,.05,0);add(new T.SphereGeometry(.11,12,8),fxM.oil,g,0,.02,0).scale.y=1.4;add(new T.CylinderGeometry(.06,.06,.08,10),fxM.wood,g,0,.26,0);return g},
 mine:()=>{if(MSH.mine)return mshFit('mine',.55,false);const g=new T.Group();add(fxG.mine,fxM.mine,g,0,0,0).scale.setScalar(.48);add(fxG.mineTop,fxM.mineTop,g,0,.08,0).scale.setScalar(.48);const l=add(fxG.led,fxM.mineLed,g,0,.08,0,false);l.rotation.x=Math.PI/2;l.scale.setScalar(.48);return g},
 drone:()=>{if(MSH.drone)return mshFit('drone',.85,false);const g=new T.Group();add(fxG.droneB,fxM.drone,g).scale.set(.38,.24,.46);[[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24]].forEach(([x,z])=>add(fxG.rotor,fxM.rotor,g,x,.08,z,false).scale.setScalar(.4));const a=add(fxG.arm,fxM.drone,g,0,.04,0);a.scale.set(.4,1,1);a.rotation.y=Math.PI/4;const b=add(fxG.arm,fxM.drone,g,0,.04,0);b.scale.set(.4,1,1);b.rotation.y=-Math.PI/4;return g},
 comet:()=>{const g=new T.Group();const b=add(new T.CapsuleGeometry(.13,.36,8,14),fxM.cometW,g);b.rotation.x=Math.PI/2;add(new T.ConeGeometry(.13,.2,14),fxM.cometR,g,0,0,.34).rotation.x=Math.PI/2;[0,1,2].forEach(k=>{add(RB(.03,.16,.14,.01,1),fxM.cometR,g,Math.sin(k*2.1)*.13,Math.cos(k*2.1)*.13,-.2)});return g},
 gball:()=>mkBall('gball',.47),
 rball:()=>mkBall('rball',.47)};
const balls=[];
// ---------- v22 AyVe: the rigged driver (assets/models/ayve2/ayve_game.glb, made by tools/ayve_game.py from the validated master) ----------
// The car keeps its old vertex-shader animation (wheels, springs, roll); only the driver is new: a skinned mesh with the master's 24 bones and 25 face morphs.
// It sits in the old 'driver' node (hip = origin of that node), so every spring/lean/cheer of drvAnim carries it along.
// No baked clips: the pose is built per frame in code from the rest skeleton (cheap, 24 bones): the spine leans/twists, two-bone IK puts the hands on a
// steering wheel (built here, NOT part of the character) and the feet on the pedals. Face = morph targets chosen by the game state (faceAnim in characters/face.js).
const AYR=(()=>{
  const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),QT=()=>new T.Quaternion(),AX=V3(1,0,0);
  const D2R=Math.PI/180;
  // everything in the units of the DRIVER NODE (hip = origin, +z forward, +x = the driver's left), before the rig scale
  const CFG={scale:1.4,seatZ:-.02,wheel:{c:V3(0,.35,.34),R:.19,tilt:28*D2R,grip:84*D2R},foot:{x:.12,y:-.34,z:.40},pole:{arm:.75,leg:V3(0,1,.25)}};
  // morph presets: expression -> {morph:weight}; 'drive' is what he wears while driving (a little focus)
  const E={
    neutral:{Brow_L_Inner_Down:.2,Brow_R_Inner_Down:.2},
    blink:{Blink_L:1,Blink_R:1},
    lookA:{Eye_L_In:.9,Eye_R_Out:.9,Brow_L_Inner_Down:.2,Brow_R_Inner_Down:.2},
    lookB:{Eye_L_Out:.9,Eye_R_In:.9,Brow_L_Inner_Down:.2,Brow_R_Inner_Down:.2},
    joy:{Mouth_L_Smile:.8,Mouth_R_Smile:.8,Cheek_L_Raise:.6,Cheek_R_Raise:.6,Brow_L_Inner_Up:.3,Brow_R_Inner_Up:.3,Jaw_Open:.12},
    grin:{Mouth_L_Smile:1,Mouth_R_Smile:1,Cheek_L_Raise:.9,Cheek_R_Raise:.9,Jaw_Open:.3,Blink_L:.15,Blink_R:.15},
    squint:{Blink_L:.5,Blink_R:.5,Brow_L_Inner_Down:.8,Brow_R_Inner_Down:.8,Brow_L_Outer_Down:.3,Brow_R_Outer_Down:.3,Mouth_L_Smile:.25,Mouth_R_Smile:.25},
    angry:{Brow_L_Inner_Down:1,Brow_R_Inner_Down:1,Brow_L_Outer_Down:.5,Brow_R_Outer_Down:.5,Mouth_L_Frown:1,Mouth_R_Frown:1,Blink_L:.3,Blink_R:.3,Jaw_Open:.25},
    cheer:{Jaw_Open:.75,Mouth_L_Smile:1,Mouth_R_Smile:1,Cheek_L_Raise:1,Cheek_R_Raise:1,Blink_L:.55,Blink_R:.55,Brow_L_Outer_Up:.5,Brow_R_Outer_Up:.5},
    frown:{Brow_L_Inner_Up:1,Brow_R_Inner_Up:1,Mouth_L_Frown:1,Mouth_R_Frown:1,Blink_L:.25,Blink_R:.25}
  };
  const MORPHS=['Jaw_Open','Blink_L','Blink_R','Eye_L_In','Eye_L_Out','Eye_L_Up','Eye_L_Down','Eye_R_In','Eye_R_Out','Eye_R_Up','Eye_R_Down','Brow_L_Inner_Up','Brow_L_Inner_Down','Brow_R_Inner_Up','Brow_R_Inner_Down','Brow_L_Outer_Up','Brow_L_Outer_Down','Brow_R_Outer_Up','Brow_R_Outer_Down','Cheek_L_Raise','Cheek_R_Raise','Mouth_L_Smile','Mouth_L_Frown','Mouth_R_Smile','Mouth_R_Frown'];
  const tmpA=V3(),tmpB=V3(),tmpC=V3(),tmpD=V3(),tmpE=V3(),tq1=QT(),tq2=QT(),tq3=QT();
  // rotate a bone by a rotation given in WORLD axes, on top of what it inherits from its parent
  function rotW(b,qd){const p=b.parent;p.updateWorldMatrix(true,false);p.getWorldQuaternion(tq1);tq2.copy(tq1).invert().multiply(qd).multiply(tq1);b.quaternion.premultiply(tq2);b.updateWorldMatrix(false,false)}
  const eul=(x,y,z)=>QT().setFromEuler(new T.Euler(x,y,z,'YXZ'));
  // two-bone IK in world space: up -> lo -> end reach target T (world), the middle joint bends towards the pole direction
  function ik(up,lo,end,Tg,pole){up.getWorldPosition(tmpA);lo.getWorldPosition(tmpB);end.getWorldPosition(tmpC);
    const l1=tmpA.distanceTo(tmpB),l2=tmpB.distanceTo(tmpC);tmpD.copy(Tg).sub(tmpA);let d=tmpD.length();const dm=l1+l2-1e-4;if(d>dm)d=dm;if(d<Math.abs(l1-l2)+1e-4)d=Math.abs(l1-l2)+1e-4;tmpD.normalize();
    const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
    tmpE.copy(pole).addScaledVector(tmpD,-pole.dot(tmpD)).normalize();                       // perpendicular part of the pole
    const E_=V3().copy(tmpA).addScaledVector(tmpD,a).addScaledVector(tmpE,h),Tn=V3().copy(tmpA).addScaledVector(tmpD,d);
    rotW(up,tq3.setFromUnitVectors(V3().copy(tmpB).sub(tmpA).normalize(),V3().copy(E_).sub(tmpA).normalize()));
    lo.getWorldPosition(tmpB);end.getWorldPosition(tmpC);
    rotW(lo,tq3.setFromUnitVectors(V3().copy(tmpC).sub(tmpB).normalize(),V3().copy(Tn).sub(E_).normalize()))}
  // attach the loaded GLB to the old 'driver' node: returns the rig object the per-frame pose works on
  function attach(dr,gltf,car,over){   // over: per-character {scale,seatZ} (Sirin is another body than AyVe)
    const root=gltf.scene,g=new T.Group();g.add(root);const S=(over&&over.scale)||CFG.scale,SZ=over&&over.seatZ!==undefined?over.seatZ:CFG.seatZ,SY=(over&&over.seatY)||0;g.scale.setScalar(S);
    const bones={},morph=[],skinned=[];root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh){skinned.push(o);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;o.userData.noHolo=1;
      const M=o.material;if(M&&M.map)M.map.anisotropy=4;if(M){M.envMapIntensity=.7;if(M.isMeshStandardMaterial&&!o.name.endsWith('_2')){M.roughness=1;M.metalness=1}if(o.morphTargetDictionary)o.material=M.clone()}depthKind(o)   // skin: ORM texture decides; the morph face gets its own copy (no shader switch per frame)
      if(o.morphTargetDictionary)morph.push(o)}});
    dr.add(g);root.updateWorldMatrix(true,true);
    const hp=V3();bones.Hips.getWorldPosition(hp);
    // hips of the rest skeleton (in the rig's own units) go to the origin of the driver node
    const hipL=root.worldToLocal(hp.clone());g.position.set(-hipL.x*S,-hipL.y*S+SY,-hipL.z*S+SZ);
    // rest data
    const rest={};for(const n in bones)rest[n]=bones[n].quaternion.clone();
    dr.updateWorldMatrix(true,true);const dq=dr.getWorldQuaternion(QT()).invert(),restW={};for(const n of['LeftFoot','RightFoot']){restW[n]=dq.clone().multiply(bones[n].getWorldQuaternion(QT()))}   // rest rotation of the standing foot, seen from the driver node
    // steering wheel: built here (a car part, not part of the character), sits in the driver node and turns about its own axis
    // the car's own steering wheel (node 'steer', cut out by tools/kart_split.py) turns with the hands; without one a simple wheel is built
    const sm=car&&car.getObjectByName('steer'),wh=new T.Group();let W={...CFG.wheel};   // the wheel of THIS car (each character sits in its own kart)
    if(sm){const e=sm.userData;W={...W,c:V3(...e.c),R:e.R,tilt:e.tilt};sm.removeFromParent();sm.position.set(0,0,0);sm.rotation.set(0,0,0);wh.add(sm)}
    else{const bm=new T.MeshStandardMaterial({color:'#17171c',roughness:.55,metalness:.1});
    const ring=new T.Mesh(new T.TorusGeometry(W.R,.03,10,28),bm);wh.add(ring);
    for(let k=0;k<3;k++){const sp=new T.Mesh(new T.BoxGeometry(W.R*.95,.028,.02),bm);sp.rotation.z=k*2.0944+1.5708;sp.position.set(Math.cos(k*2.0944+1.5708)*W.R*.47,Math.sin(k*2.0944+1.5708)*W.R*.47,0);wh.add(sp)}
    const hub=new T.Mesh(new T.CylinderGeometry(.06,.06,.04,14),new T.MeshStandardMaterial({color:'#7b1d3a',roughness:.4}));hub.rotation.x=1.5708;wh.add(hub)}
    const wpiv=new T.Group();wpiv.position.copy(W.c);wpiv.add(wh);dr.add(wpiv);
    // wheel face: the torus lies in its local XY plane, local z = face normal (towards the driver, back and up), local y = up in the face, local x = the driver's right
    const nrm=V3(0,Math.sin(W.tilt),-Math.cos(W.tilt)),vUp=V3(0,Math.cos(W.tilt),Math.sin(W.tilt));          // face normal (towards the driver) and "up in the face"
    wpiv.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V3(-1,0,0),vUp,nrm));                       // local x = driver's right = -x, y = up in the face, z = normal
    const rg={g,root,bones,rest,restW,skinned,morph,wh,wpiv,nrm,vUp,S,dr,W,foot:{...CFG.foot,...(over&&over.foot)},
      w:{},wv:0,steer:0,sw:0,lean:0,mv:{},mt:{},sp:10,exp:'neutral'};
    MORPHS.forEach(n=>rg.mv[n]=0);return rg}
  // morph weights: each frame the current weights move towards the target ones
  function setMorph(rg,name,v){for(const m of rg.morph){const i=m.morphTargetDictionary[name];if(i!==undefined)m.morphTargetInfluences[i]=v}}
  function face(rg,exp,dt,sp,extra){const tgt=E[exp]||E.neutral,k=Math.min(1,dt*sp);
    for(const n of MORPHS){let t=tgt[n]||0;if(extra&&extra[n]!==undefined)t=Math.max(t,extra[n]);const c=rg.mv[n]+(t-rg.mv[n])*k;if(Math.abs(c-rg.mv[n])>1e-4||c!==rg.mv[n]){rg.mv[n]=c;setMorph(rg,n,c)}}}
  // the pose. P: steer (-1..1, + = left), lean (rad, + = into a left bend), pitch (forward), twist, hx/hy/hz head yaw/pitch/roll (rad), arms: 0 = on the wheel,
  // up = 0..1 raise both arms (cheer), throw = 0..1 right arm swing, tuck = 0..1 arms pulled in (hit)
  function pose(rg,P){const B=rg.bones,W=rg.W;
    for(const n in B)B[n].quaternion.copy(rg.rest[n]);
    rg.g.updateWorldMatrix(true,true);
    const lean=P.lean||0,pit=P.pitch||0,tw=P.twist||0;
    // spine: three bones share the lean (roll about z, - = towards +x), the forward pitch (about x) and the twist (about y)
    for(const [n,w] of[['Spine02',.3],['Spine01',.35],['Spine',.35]])rotW(B[n],eul(pit*w,tw*w,-lean*w));
    rotW(B.neck,eul((P.hy||0)*.35,(P.hx||0)*.4,-(P.hz||0)*.4-lean*.0));rotW(B.Head,eul((P.hy||0)*.65,(P.hx||0)*.6,-(P.hz||0)*.6));
    rg.g.updateWorldMatrix(true,true);
    // wheel angle: the hands turn with the wheel
    const a=(P.steer||0)*1.5,gr=W.grip,up=P.up||0,th=P.throw||0,tuck=P.tuck||0,dr=rg.dr;
    dr.updateWorldMatrix(true,false);rg.wh.rotation.z=a;   // + = left: the top of the rim moves towards the driver's left
    const rim=(sd)=>{const al=gr*sd+a;return V3().addScaledVector(AX,Math.sin(al)*W.R).addScaledVector(rg.vUp,Math.cos(al)*W.R).add(W.c)};   // hand spot on the rim: sd +1 left hand, -1 right hand
    const tgt=(sd)=>{const p=rim(sd);if(up>0||th>0||tuck>0){p.lerp(V3(sd*.3,.62,.22),Math.min(1,up));if(sd<0&&th>0)p.lerp(V3(-.1,.5,.85),Math.sin(th*Math.PI)*.9);p.lerp(V3(sd*.2,.2,.18),tuck*.8)}return dr.localToWorld(p)};
    const arm=(sd,U,Lo,H)=>ik(B[U],B[Lo],B[H],tgt(sd),V3(sd*.7,-.55,-.25).transformDirection(dr.matrixWorld));
    arm(1,'LeftArm','LeftForeArm','LeftHand');arm(-1,'RightArm','RightForeArm','RightHand');
    // legs: feet on the pedals, knees up and a bit out
    const F=rg.foot;for(const [sd,U,Lo,Fo] of[[1,'LeftUpLeg','LeftLeg','LeftFoot'],[-1,'RightUpLeg','RightLeg','RightFoot']]){
      const p=V3(sd*F.x,F.y+(sd<0?(P.gas||0)*-.03:(P.brake||0)*-.03),F.z);const pole=V3(sd*.25,1,.3).transformDirection(dr.matrixWorld);ik(B[U],B[Lo],B[Fo],dr.localToWorld(p),pole);
      // keep the foot flat on the pedal: its world rotation = rest rotation of the standing foot, tilted toes-down a little (in the driver node's frame)
      const want=dr.getWorldQuaternion(QT()).multiply(QT().setFromAxisAngle(AX,.35)).multiply(rg.restW[Fo]);
      const cur=B[Fo].getWorldQuaternion(QT());rotW(B[Fo],want.multiply(cur.invert()))}
    rg.g.updateWorldMatrix(true,true)}
  const OVER={ayve:{scale:1.9,seatY:-.1},sirin:{scale:2.25,foot:{x:.1,y:-.25,z:.42}}};   // rig scale = (rider size in the world, 1.4 x old kart scale) / kart scale s: the cars were brought into the common size class (v23.2), the riders stay as big as before   // per-character fit in the kart (scale, seatZ)
  return {CFG,OVER,E,MORPHS,attach,pose,face,setMorph,rotW}
})();
// ---------- glue to the racer system ----------
const AYG={};   // loaded rig GLBs by key (SKINS[x].rig): game/loading.js fills them, each is used once (a GLB scene can only hang under one racer)
const AYV={cull:null};   // the old Meshy car has torn flaps where its first driver was cut out: triangles in this box (|x|<, y>, z from..to) are dropped
function ayveAttach(rd,skinRoot,key){const v=rd.dv;if(!v||v.rg||!AYG[key])return;
  const none=()=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3));v.dr.geometry=none();v.hd.geometry=none();   // the old chibi driver and head stay as (invisible) pivots
  v.rg=AYR.attach(v.dr,AYG[key],skinRoot,AYR.OVER[key]);AYG[key]=null;
  v.fc={ex:'neutral',prv:'neutral',cur:'neutral',k:1,sp:10,hold:0,pri:0,bl:2+Math.random()*3,rc:null,gz:0,pl:0,it:null,fin:false,mm:1};
  const bm=AYV.cull&&skinRoot&&skinRoot.getObjectByName('body');if(bm&&bm.geometry&&bm.geometry.index){const g=bm.geometry,P=g.attributes.position,ix=g.index.array,out=[],[xa,ya,za,zb]=AYV.cull;
    for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],cx=(P.getX(a)+P.getX(b)+P.getX(c))/3,cy=(P.getY(a)+P.getY(b)+P.getY(c))/3,cz=(P.getZ(a)+P.getZ(b)+P.getZ(c))/3;
      if(Math.abs(cx)<xa&&cy>ya&&cz>za&&cz<zb)continue;out.push(a,b,c)}g.setIndex(out)}}
// every frame (after drvAnim and faceAnim): game state -> pose numbers. d = rider rig, r = racer
function ayvePose(d,r,dt,t){const v=d.dv,rg=v.rg,f=v.fc,mx=d.mx||.6,s=Math.max(-1,Math.min(1,d.st/mx));
  const q=r.react,cheer=q&&q.k==='cheer'&&q.t>0?Math.sin(Math.min(1,1-q.t/.9)*Math.PI):0,flinch=q&&q.k!=='cheer'&&q.t>0?Math.min(1,q.t/.5):0;
  const fin=r.fin&&f.ex==='cheer'&&f.hold>0?Math.min(1,f.hold*2):0;
  // item use: the right arm swings once when the item is gone (thrown or used)
  if(f.itp&&!r.item&&RACE.go)f.thr=.5;f.itp=r.item;if(f.thr>0)f.thr-=dt;const th=f.thr>0?1-f.thr/.5:0;
  v.dr.rotation.z+=d.ln||0;   // the lean now comes from the spine (the old rig tilted the whole body about the hip)
  const boost=r.boost>0?1:0,sp=Math.min(1,r.spd/MAX);f.bt=(f.bt||0)+(boost-(f.bt||0))*Math.min(1,dt*8);
  const P={steer:s,lean:(d.ln||0)*1.3+Math.sin(t*2.3+r.id)*.01*sp,pitch:.1-.2*f.bt-.2*cheer*0-.12*fin+.1*flinch,twist:-s*.12,hx:v.hd.rotation.y,hy:v.hd.rotation.x+.04*f.bt,hz:v.hd.rotation.z,
    up:Math.max(cheer*.8,fin),throw:th,tuck:flinch,gas:r.gas?1:0};
  AYR.pose(rg,P);AYR.face(rg,f.ex,dt,f.sp)}
// ---------- v20.6 living face: ONE decal patch on the front of a split rider's head (SKINS[name].face = config, see AyVe) ----------
// The patch is a small grid projected onto the head surface once at load; its texture is ONE atlas (all expressions, drawn once with canvasTex,
// opaque skin + eyes/brows/mouth, so the painted Meshy face below it is covered, not doubled). Per frame only 5 uniform numbers change:
// cell A, cell B and the fade k between them (cheap cross-fade). Events are read from existing racer fields (no hooks in other files):
// r.react (flinch = hit, cheer = hit someone), r.boost, r.place (overtake), r.item (pick-up), r.fin; priority finish > hit > turbo > joy/grin > blink.
// lookA/lookB = pupils to the left/right of the patch; the head turns to +hd = right of the patch
const FX_NAMES=['neutral','blink','lookA','lookB','joy','grin','squint','angry','cheer','frown'];
// per expression: o eye open, h happy arch eyes, g gaze, bt brow tilt (inner end down), bh brow raise, m smile (-frown), mo mouth open, mw mouth width
const FX_P={neutral:{o:1,m:.5,mw:.8},blink:{o:0,m:.5,mw:.8},lookA:{o:1,g:-1,m:.5,mw:.8},lookB:{o:1,g:1,m:.5,mw:.8},joy:{o:1,h:.5,bh:.25,m:1.2,mo:.5,mw:1.05},grin:{o:.8,bh:.1,m:1.6,mw:1.25},
  squint:{o:.3,bt:.35,m:-.1,mw:.7,mo:.1},angry:{o:.65,bt:1.2,bh:-.1,m:-.9,mw:.85},cheer:{o:0,h:1,bh:.4,m:1.4,mo:1,mw:1.2},frown:{o:.75,bt:.5,bh:.2,m:-1.1,mw:.8}};
function faceDraw(c,W,H,F,p,col,row){c.save();c.translate(col*W,row*H);c.beginPath();c.rect(0,0,W,H);c.clip();c.fillStyle=F.skin;c.fillRect(0,0,W,H);
  const S=W,X=x=>x*S,Y=y=>y*S,blob=(x,y,rx,ry,col)=>{const g=c.createRadialGradient(X(x),Y(y),0,X(x),Y(y),X(rx));g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.translate(0,Y(y));c.scale(1,ry/rx);c.translate(0,-Y(y));c.fillStyle=g;c.fillRect(0,0,W,H*3);c.restore()},line=(w,s)=>{c.lineWidth=w*S;c.strokeStyle=s;c.lineCap=c.lineJoin='round'};
  blob(.5,F.ny,.07,.05,'rgba(150,70,35,.3)');for(const sd of[-1,1])blob(.5+sd*F.ex*1.05,F.ny+.02,.1,.07,'rgba(235,100,85,.22)');   // nose tip shade, cheeks
  for(const sd of[-1,1]){const ex=.5+sd*F.ex,ey=F.ey,ew=F.ew,eh=F.eh*Math.max(.04,p.o||0);
    // brow: from the inner end (near the nose) to the outer end; tilt lowers the inner end, bh lifts the whole brow
    const by=F.by-(p.bh||0)*.09,bt=(p.bt||0)*.06,x0=ex-sd*(ew*.9),x1=ex+sd*(ew*1.05);line(F.bw,F.hair);c.beginPath();c.moveTo(X(x0),Y(by+bt));c.quadraticCurveTo(X((x0+x1)/2),Y(by-.03),X(x1),Y(by-bt*.5+.012));c.stroke();
    if(p.h){line(.022,F.line);c.beginPath();c.arc(X(ex),Y(ey+.02),ew*.8*S,Math.PI*1.12,Math.PI*1.88);c.stroke();continue}   // happy arch eye ^
    if((p.o||0)<.08){line(.02,F.line);c.beginPath();c.moveTo(X(ex-ew),Y(ey));c.quadraticCurveTo(X(ex),Y(ey+.03),X(ex+ew),Y(ey));c.stroke();continue}   // closed lid
    c.save();c.beginPath();c.ellipse(X(ex),Y(ey),X(ew),Y(eh),0,0,7);c.clip();c.fillStyle='#f4f1ea';c.fillRect(0,0,W,H);
    const ix=ex+(p.g||0)*ew*.38,ir=Math.min(F.ir,eh*1.05),g=c.createRadialGradient(X(ix),Y(ey+ir*.2),0,X(ix),Y(ey),Y(ir));g.addColorStop(0,F.iris2);g.addColorStop(1,F.iris);c.fillStyle=g;c.beginPath();c.arc(X(ix),Y(ey),Y(ir),0,7);c.fill();
    c.fillStyle='#10161a';c.beginPath();c.arc(X(ix),Y(ey),Y(ir*.5),0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(X(ix-ir*.3),Y(ey-ir*.35),Y(ir*.22),0,7);c.fill();c.restore();
    line(.016,F.line);c.beginPath();c.ellipse(X(ex),Y(ey),X(ew),Y(eh),0,Math.PI*1.02,Math.PI*1.98);c.stroke();line(.011,F.line);c.beginPath();c.ellipse(X(ex),Y(ey),X(ew),Y(eh),0,.1,Math.PI-.1);c.globalAlpha=.4;c.stroke();c.globalAlpha=1}
  // mouth: curve m (+smile / -frown), mo = how far it opens (dark inside, teeth, tongue)
  const mx=.5,my=F.my,mw=F.mw*(p.mw||1),cv=(p.m||0)*.06,mo=(p.mo||0)*.07;line(.014,F.line);c.fillStyle='#6a1f2a';c.beginPath();c.moveTo(X(mx-mw),Y(my-cv*.4));c.quadraticCurveTo(X(mx),Y(my+cv*1.2),X(mx+mw),Y(my-cv*.4));
  if(mo>0){c.quadraticCurveTo(X(mx),Y(my+cv*1.2+mo*2.2),X(mx-mw),Y(my-cv*.4));c.fill();c.save();c.clip();c.fillStyle='#fff';c.fillRect(X(mx-mw),Y(my-cv*.4),X(mw*2),Y(mo*.55));c.fillStyle='#d2526a';c.beginPath();c.ellipse(X(mx),Y(my+cv*1.2+mo*2),X(mw*.45),Y(mo*.9),0,0,7);c.fill();c.restore();c.beginPath();c.moveTo(X(mx-mw),Y(my-cv*.4));c.quadraticCurveTo(X(mx),Y(my+cv*1.2),X(mx+mw),Y(my-cv*.4));c.quadraticCurveTo(X(mx),Y(my+cv*1.2+mo*2.2),X(mx-mw),Y(my-cv*.4))}
  c.stroke();c.restore()}
// F = SKINS[..].face: w = half width and y = [bottom,top] of the patch in the head's local space (it looks along +z); the rest are eyes, brows, mouth
// in units of the patch WIDTH (x from the middle, y from the top) and colours
function faceRig(d,F){const v=d.dv,hd=v.hd,[y0,y1]=F.y,w=F.w,nx=16,ny=12,CW=384,CH=Math.round(CW*(y1-y0)/(2*w)),COLS=5,ROWS=2;
  const tx=canvasTex(CW*COLS,CH*ROWS,c=>FX_NAMES.forEach((n,i)=>faceDraw(c,CW,CH,F,FX_P[n],i%COLS,Math.floor(i/COLS))));tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;
  // grid on a smooth envelope of the (shard-like) Meshy head: highest z of the head vertices around each grid point, blurred once, plus a small margin
  const P=hd.geometry.attributes.position,E=[],B=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=w*(2*i/nx-1),y=y1-(y1-y0)*j/ny;let m=-9;
    for(let k=0;k<P.count;k++){const dx=P.getX(k)-x,dy=P.getY(k)-y;if(dx*dx+dy*dy<F.rad*F.rad&&P.getZ(k)>m)m=P.getZ(k)}E.push(m)}
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){let s=0,c=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>nx||b>ny||E[b*(nx+1)+a]<-8)continue;s+=E[b*(nx+1)+a];c++}B.push(c?s/c:-.1)}
  const pos=[],uv=[],idx=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){pos.push(w*(2*i/nx-1),y1-(y1-y0)*j/ny,B[j*(nx+1)+i]+F.pad);uv.push(i/nx,1-j/ny);if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,a+1,b,b+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const u={uFc:{value:new T.Vector4()},uFk:{value:1}},M=new T.MeshStandardMaterial({map:tx,roughness:.62,metalness:0,envMapIntensity:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  M.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u,{uFade:d.u.uFade});sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uFc;uniform float uFk,uFade;\n')
    .replace('#include <map_fragment>',`if(uFade<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uFade)discard;
    diffuseColor*=mix(texture2D(map,(vMapUv+uFc.xy)*vec2(${1/COLS},${1/ROWS})),texture2D(map,(vMapUv+uFc.zw)*vec2(${1/COLS},${1/ROWS})),uFk);
    diffuseColor.a*=1.-smoothstep(.7,.95,length((vMapUv-.5)*2.));`)};
  u.uFc.value.set(0,ROWS-1,0,ROWS-1);M.customProgramCacheKey=()=>'face1';const mesh=new T.Mesh(g,M);mesh.frustumCulled=false;mesh.renderOrder=2;hd.add(mesh);
  v.fc={F,u,cell:n=>{const i=FX_NAMES.indexOf(n);return[i%COLS,ROWS-1-Math.floor(i/COLS)]},ex:'neutral',prv:'neutral',cur:'neutral',k:1,sp:10,hold:0,pri:0,bl:2+Math.random()*3,rc:null,gz:0,pl:0,it:null,fin:false}}
function faceSet(f,e,hold,pri,sp=10){if(f.hold>0&&pri<f.pri)return;f.pri=pri;f.hold=hold;if(e!==f.ex){f.ex=e;f.sp=sp}}
// per frame (after drvAnim): events -> expression, cross-fade, head shake / cheer bounce at the finish
function faceAnim(d,r,dt,t){const v=d.dv,f=v.fc,go=RACE.go;f.hold-=dt;
  if(r.react&&r.react!==f.rc){f.rc=r.react;faceSet(f,r.react.k==='flinch'?'angry':'joy',r.react.k==='flinch'?1.3:1,r.react.k==='flinch'?4:2)}
  if(r.boost>0)faceSet(f,'squint',.15,3,14);
  if(r.item&&!f.it&&go)faceSet(f,'joy',.7,2);f.it=r.item;
  if(go&&!r.fin&&f.pl&&r.place<f.pl)faceSet(f,'grin',1.1,2);f.pl=go?r.place:0;
  if(r.fin&&!f.fin)faceSet(f,r.place===1?'cheer':r.place<4?'grin':'frown',4.5,5,7);f.fin=r.fin;
  if(f.hold<=0){f.pri=0;f.bl-=dt;if(f.bl<0){f.bl=2.2+Math.random()*3.8;faceSet(f,'blink',.1,1,16)}else{const a=Math.abs(d.hd);f.gz=a>.5?Math.sign(d.hd):a<.25?0:f.gz;const g=f.gz>0?'lookB':f.gz<0?'lookA':'neutral';if(g!==f.ex)faceSet(f,g,0,0,6)}}
  if(f.mm){}else{
  if(f.ex!==f.cur){f.prv=f.k<.5?f.prv:f.cur;f.cur=f.ex;f.k=0}
  if(f.k<1){f.k=Math.min(1,f.k+dt*f.sp);const a=f.cell(f.prv),b=f.cell(f.cur);f.u.uFc.value.set(a[0],a[1],b[0],b[1]);f.u.uFk.value=f.k}}
  // finish: winner bounces and tilts back, the frustrated rider shakes his head
  if(r.fin&&f.hold>0){const q=Math.min(1,f.hold*3);if(f.ex==='cheer'){v.dr.position.y+=Math.abs(Math.sin(t*9))*.05*q;v.hd.rotation.x=-.18*q;v.dr.rotation.z+=Math.sin(t*9)*.05*q}else if(f.ex==='frown')v.hd.rotation.y+=Math.sin(t*8)*.35*q}}
// ---------- racers: Kaito (player) + eleven rivals, all with the same driving values ----------
const racers=[];const START_O=2.8;const GEM={max:10,bonus:1.07,loss:3,prot:3.5};
function mkState(i,idx,o){const h0=yawAt(idx),p=at(idx,o);return{id:i,x:p.x,z:p.z,y:0,vy:0,vh:h0,h:h0,slip:0,yr:0,spd:0,idx,steer:0,dDir:0,dT:0,pick:false,pickT:0,lvlPrev:0,boost:0,bMul:1,bCol:'#ffb020',lap:1,cp:false,lapT:0,tot:0,laps:[],go:false,fin:false,finT:0,gems:0,gemLost:0,vox:0,voz:0,voh:0,hitProt:0,
  ground:true,prevDrift:false,prevPr:idx/N,lean:0,ub:0,hit:0,land:0,gas:false,boostEdge:false,
  item:null,roll:0,rollItem:null,stun:0,stunType:'',recover:0,ws:0,wsCd:0,gp:0,vyw:0,vyv:0,lv:0,cap:0,capBlend:0,spinA:0,slideDir:0,hitBy:new Set(),ham:-1,hamWave:false,kick:0,lastPlace:0,hamUsed:false,warn:null,place:12,prog:0,cd:3.6,ey:EL[idx],air:false,airT:0,trick:false,rampV:0,padT:0,bump:0,grass:false,inc:null,
  icount:0,item2:null,icount2:0,decoy:0,invert:0,invN:0,invS:0,curse:0,cCd:0,react:null,mmWob:0,sparkCd:0,resc:null}}
const GRID=[];for(let k=0;k<12;k++){const row=Math.floor(k/2),idx=N-12-row*9;GRID.push([idx,k%2?-3.2:START_O])}
// grid order: Kaito starts last on the left, rivals fill the rows ahead
const PLAYER_SLOT=10;
const st0={me:true,name:'AyVe',col:'#7b3cff',model:{K,B,UB,head:headG}};
racers.push(Object.assign(mkState(0,...GRID[PLAYER_SLOT]),st0));
let gi=0;RIVALS.forEach((spec,k)=>{if(gi===PLAYER_SLOT)gi++;const m=mkBike(spec);racers.push(Object.assign(mkState(k+1,...GRID[gi]),{me:false,name:spec.name,col:spec.paint==='#f1f1ee'?'#ffcc22':spec.paint,model:m,spec}));gi++});
const GRIPS={Kobalt:1.15,Basalt:1.25,Knospa:.85,Nori:.9,Zapp:.92,Miso:.95,Vela:.9};
racers.forEach(r=>{r.hamMesh=mkHammer();r.arm=r.me?{bar:kArmBar,hold:kHold}:{bar:r.model.armBar,hold:r.model.hold};r.arm.hold.anchor.add(r.hamMesh);r.hamMesh.position.set(0,-.42,0);r.hands={};r.arm.hold.anchor.scale.setScalar((GRIPS[r.name]||1)*2.1)});
// v13: rider + vehicle models made with Meshy and finished in Blender (assets/models/<file>_lod0.glb for the player, _lod1.glb for rivals).
// A model replaces the built-in figure of that rider as soon as it has loaded; without the file the built-in figure stays.
const SKINS={AyVe:{f:'ayvek',car:1,s:1,hw:1.05,grip:[-1.15,1.9,-.1],split:1,rig:'ayve',face:{w:.27,y:[.08,.56],rad:.06,pad:.03,skin:'#f4b27c',hair:'#16110f',line:'#2a1812',iris:'#1f7a58',iris2:'#5fc79a',ex:.22,ey:.45,ew:.14,eh:.11,ir:.1,by:.19,bw:.055,ny:.6,my:.7,mw:.24}},Fenn:{f:'fenn',car:1,s:1.16,grip:[-1.15,1.9,-.1],sway:[.84,1]},Orbi:{f:'orbi',car:1,s:1.085,grip:[-1.45,2,-.1],sway:[.9,.7]},Basalt:{f:'basalt',car:1,s:1.2,grip:[-1.25,1.9,-.1]},
  'Queen Sirin':{f:'sirin',car:1,s:.9,hw:.78,grip:[-1.25,1.9,-.1],sway:[.72,.5],split:1,rig:'sirin'},Nori:{f:'nori',car:1,s:1.11,grip:[-1.15,1.9,-.1],sway:[.76,.8]},Vela:{f:'vela',s:1.26,grip:[-.9,2.1,-.2],sway:[.86,1.5],flap:[.36,.16,9]},Kobalt:{f:'kobalt',s:1.36,grip:[-.9,2.1,-.2]},
  Knospa:{f:'knospa',s:1.29,grip:[-.9,2.1,-.2],sway:[.84,.6]},Riff:{f:'riff',s:1.33,grip:[-1.1,2.1,-.2],flap:[.3,.12,7]},Miso:{f:'miso',s:1.35,grip:[-.9,2.1,-.2],sway:[.88,.6]},Zapp:{f:'zapp',s:1.28,grip:[-.9,2.1,-.2],sway:[.88,2.2]}};
// v23.3 common size class: every kart + rider is brought to the size of AyVe's and Sirin's by ONE factor each (model, rider and hit width together)
const SIZE={AyVe:.8,'Queen Sirin':.86},SIZE_DEF=.78;
for(const k in SKINS){const c=SKINS[k],f=SIZE[k]||SIZE_DEF;c.hw=(c.hw||(c.car?.95:.75))*f;c.s*=f}
const SKIN_LOG=[];
// ---------- rider models: wheels, suspension and small body motions are done in the vertex shader ----------
// tools/wheels.py marks every vertex (attribute _wheel: 0 body, k rim of wheel k, k+.5 rebuilt tyre) and stores the wheel centres.
// So a rider stays ONE mesh and one draw call, yet all wheels roll by distance / radius, the front wheels steer and the body springs.
const RDV0='attribute float _wheel;uniform vec4 uWc[4];uniform vec2 uWr[4];uniform vec4 uBody;uniform vec4 uRid;uniform vec4 uFx;uniform vec4 uHd;uniform float uArm;varying float vTy;varying vec3 vWq;\n',
 RDV1=`float wI=floor(_wheel+.01);vTy=wI>.5?step(.25,fract(_wheel+.01)):0.;vWq=vec3(0.,0.,1.);mat3 wR=mat3(1.);vec4 wC=vec4(0.,0.,0.,1.);
 if(wI>.5){int wk=int(wI)-1;wC=uWc[wk];vec2 wa=uWr[wk];float c1=cos(wa.x),s1=sin(wa.x),c2=cos(wa.y),s2=sin(wa.y);
  wR=mat3(c2,0.,-s2,0.,1.,0.,s2,0.,c2)*mat3(1.,0.,0.,0.,c1,s1,0.,-s1,c1);objectNormal=wR*objectNormal;vWq=vec3(position.z-wC.z,position.y-wC.y,wC.w);}
`,RDV2=`if(wI>.5){transformed=wR*(transformed-wC.xyz)+wC.xyz;}
 else if(wI<-.5){float ag=uArm*min(-1.-_wheel,1.),ca=cos(ag);vec3 wq=transformed-vec3(0.,.11,.88),wn=vec3(0.,.93,-.37);transformed=vec3(0.,.11,.88)+wq*ca+cross(wn,wq)*sin(ag)+wn*dot(wn,wq)*(1.-ca);}
 else if(wI>-.5){float hh=transformed.y,wr=smoothstep(uRid.x,uRid.y,hh);transformed.x+=(hh-uRid.x)*uRid.z*wr;transformed.z+=(hh-uRid.x)*uRid.w*wr;
  float hdk=smoothstep(uHd.x,uHd.y,hh);transformed.x+=uHd.z*hdk;transformed.z+=uHd.w*hdk;
  float ws=max(0.,hh-uFx.x);transformed.x+=uFx.y*ws*ws;float wf=max(0.,abs(transformed.x)-uFx.z);transformed.y+=uFx.w*wf;
  transformed.y+=transformed.x*uBody.y+transformed.z*uBody.z-uBody.x;transformed.x-=(hh-uBody.w)*uBody.y;}
`,RDF0='uniform vec4 uTyre;uniform float uFade;uniform vec4 uProt;varying float vTy;varying vec3 vWq;\n',RDF2='gl_FragColor.rgb+=uProt.rgb*uProt.a*pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.);\n',
 RDF1='if(uFade<.99){float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(ign>uFade)discard;}\nif(vTy>.5){float rr=length(vWq.xy)/vWq.z;float lug=step(0.,sin(atan(vWq.y,vWq.x)*16.))*smoothstep(.9,.96,rr);diffuseColor.rgb=mix(diffuseColor.rgb,uTyre.rgb*(1.+uTyre.w*lug),smoothstep(.5,.56,rr));}\n';
function riderRig(mesh,cfg){const ws=mesh.userData.wheels||[],M=mesh.material,bb=mesh.geometry.boundingBox||(mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox),H=bb.max.y;
  const tc=new T.Color().setRGB(...(ws[0]?ws[0].tyre:[.09,.09,.09]),T.SRGBColorSpace).multiplyScalar(1.5);
  const u={uWc:{value:[0,1,2,3].map(k=>ws[k]?new T.Vector4(ws[k].c[0],ws[k].c[1],ws[k].c[2],ws[k].r):new T.Vector4(0,0,0,1))},uWr:{value:[0,1,2,3].map(()=>new T.Vector2())},
    uBody:{value:new T.Vector4(0,0,0,ws[0]?ws[0].c[1]:.35)},uRid:{value:new T.Vector4((cfg.rid?cfg.rid[0]:.5)*H,(cfg.rid?cfg.rid[1]:.78)*H,0,0)},uFx:{value:new T.Vector4((cfg.sway?cfg.sway[0]:9)*H,0,cfg.flap?cfg.flap[0]:9,0)},uHd:{value:new T.Vector4((cfg.rid?cfg.rid[1]:.78)*H,Math.min(H,((cfg.rid?cfg.rid[1]:.78)+.14)*H),0,0)},uTyre:{value:new T.Vector4(tc.r,tc.g,tc.b,.8)},uFade:{value:1},uArm:{value:0},uProt:{value:new T.Vector4(.62,.95,1,0)}};
  M.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+RDV0).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+RDV1).replace('#include <begin_vertex>','#include <begin_vertex>\n'+RDV2);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+RDF0).replace('#include <map_fragment>','#include <map_fragment>\n'+RDF1).replace('#include <dithering_fragment>',RDF2+'#include <dithering_fragment>')};
  M.customProgramCacheKey=()=>'rider6';M.needsUpdate=true;
  const fr=ws.find(w=>w.front)||ws[0],re=ws.find(w=>!w.front)||ws[0];
  return {u,ws,H,rf:fr?fr.r:.33,rr:re?re.r:.33,sf:0,sr:0,st:0,sus:0,sv:0,pl:0,pv:0,pit:0,rol:0,pv2:0,rv:0,mx:cfg.car?.6:.2}}
// per frame: wheel angles, steering lock (in a drift the front wheels point where the car is going = visible counter-steer), suspension, rider
function riderAnim(r,m,dt,t){const d=m.rd,u=d.u,cfg=m.skin,sc=cfg.s||1,TAU=6.283185307;
  const roll=r.stun>0?r.spd*.4:r.spd;d.sf=(d.sf+roll*dt/(d.rf*sc))%TAU;d.sr=(d.sr+roll*dt/(d.rr*sc))%TAU;
  const slip=wrap(r.vh-r.h)-(r.vyw||0),tg=Math.max(-d.mx,Math.min(d.mx,slip*.95+r.steer*(cfg.car?OPT.radLenk:OPT.radLenkBike)));d.st+=(tg-d.st)*Math.min(1,dt*9);
  for(let k=0;k<d.ws.length;k++){const f=d.ws[k].front;u.uWr.value[k].set(f?d.sf:d.sr,f?d.st:0)}
  // suspension: a spring; landing pushes the body down onto the wheels, in the air the wheels hang a little
  if(dt>0){if(r.land>d.pl+.01)d.sv+=1.1+Math.min(1.6,((r.landK||.05)-.05)*16);d.pl=r.land>0?r.land:0;
    const rest=r.air?-.035:0;d.sv+=(-(d.sus-rest)*230-d.sv*13)*dt;d.sus=Math.max(-.05,Math.min(.11,d.sus+d.sv*dt));
    // v15.1 weight: pitch and roll are springs (slightly under-damped), so the body settles onto the wheels like a real car:
    // it squats on the throttle, dips its nose when the speed drops, rolls outwards with the sideways force (speed x turn rate)
    // and swings back through the middle once in a quick slalom. Drawing only: the input reaches the wheels without delay.
    const ds=Math.min(dt,.05),acc=(r.spd-d.pv)/dt;d.pv=r.spd;const chg=r.me&&!RACE.go&&RACE.charge?Math.min(1,(RACE.gasAt-RACE.cd)/1.2):0;if(r.boostEdge&&!d.be)d.pv2+=OPT.turboNicken;d.be=r.boostEdge;   // v19.1 mini-turbo: the nose lifts
    const pt=Math.max(-.07,Math.min(.07,acc*OPT.nickAcc+(r.boost>0?.02:0)))+chg*(.05+Math.sin(t*60)*.008)+(r.air?Math.max(-.12,Math.min(.1,-r.vy*.012)):0);
    d.pv2+=((pt-d.pit)*110-d.pv2*15)*ds;d.pit+=d.pv2*ds;
    const rt=cfg.car&&r.ground?Math.max(-OPT.rollMax,Math.min(OPT.rollMax,r.spd*r.yr*OPT.rollKurve+r.dDir*OPT.rollDrift)):0;d.rv+=((rt-d.rol)*150-d.rv*OPT.rollDaempf)*ds;d.rol+=d.rv*ds}
  // v19.1 life: road vibration by surface (grass > stone > asphalt) and a rhythmic rocking in a drift, more the harder you steer
  const vib=r.ground&&!r.air?(r.gk>.3?OPT.vibGras:(r.y>.4||TUN[r.idx])?OPT.vibStein:OPT.vibAsphalt)*Math.min(1,r.spd/MAX)*(Math.sin(t*41+r.id)*.6+Math.sin(t*67.3+r.id*3)*.4):0,
    wob=r.dDir&&r.ground?Math.sin(t*OPT.wippenHz*6.283+r.id)*(OPT.wippen+OPT.wippenLenk*Math.abs(r.steer)):0;
  u.uBody.value.set((d.sus+vib+Math.abs(wob)*.5)/sc,d.rol+(cfg.car?wob:0),d.pit,u.uBody.value.w);
  // rider: leans into the bend, tucks in on a boost, dips on landing; ears / hair / wings follow (each model has its own settings)
  const sp=Math.min(1,r.spd/MAX),leanT=cfg.car?Math.max(-OPT.fahrerMax,Math.min(OPT.fahrerMax,r.yr*OPT.fahrerKurve+r.steer*OPT.fahrerLenk+r.dDir*OPT.fahrerDrift)):-r.lean*.12;
  // v19.1: the rider's lean is a spring (a touch late, swings back once); the head looks into the next bend and at a rival right beside you
  {const ds=Math.min(dt,.05);d.lv=(d.lv||0)+((leanT-(d.ln||0))*OPT.fahrerFeder-(d.lv||0)*OPT.fahrerDaempf)*ds;d.ln=(d.ln||0)+d.lv*ds;
   let lk=wrap(yawAt(r.idx+18)-r.vh)*OPT.kopfKurve;const fx=Math.sin(r.vh),fz=Math.cos(r.vh);for(const o of racers){if(o===r||o.fall)continue;const dx=o.x-r.x,dz=o.z-r.z;if(dx*dx+dz*dz>20||Math.abs(dx*fx+dz*fz)>3)continue;lk+=Math.sign(dx*fz-dz*fx)*OPT.kopfGegner;break}
   d.hd=(d.hd||0)+(Math.max(-1,Math.min(1,lk))-(d.hd||0))*Math.min(1,dt*5);u.uHd.value.z=d.hd*OPT.kopfMax*d.H;d.kb=(d.kb||0)+((r.kick>0?1:0)-(d.kb||0))*Math.min(1,dt*14)}
  const lean=d.ln;
  const chg2=r.me&&!RACE.go&&RACE.charge?Math.min(1,(RACE.gasAt-RACE.cd)/1.2):0;// start trick: rider crouches into the seat and trembles with the revving engine
  u.uRid.value.z=lean+(r.trick&&r.air?Math.sin(t*14)*.1:0)+chg2*Math.sin(t*31)*.025;u.uRid.value.w=(r.boost>0?.07:0)-OPT.turboSitz*d.kb+chg2*.1+d.sus*.5+Math.sin(t*2.1+r.id)*.006+(r.stun>0?Math.sin(t*20)*.05:0);
  if(cfg.sway)u.uFx.value.y=(-lean*.9+Math.sin(t*(5+sp*6)+r.id)*.05*(.3+sp))*cfg.sway[1]-d.sv*.02*cfg.sway[1];
  if(cfg.flap)u.uFx.value.w=(Math.sin(t*cfg.flap[2]+r.id)*.5+.5)*cfg.flap[1]*(.25+sp*.75)+d.sus*.6;
  u.uTyre.value.w=.9*(1-Math.min(1,Math.abs(r.spd)/14));
  // v16 reactions (drawing only, input is never delayed): cheer = leans back, sways, held hand goes up; flinch = ducks and shakes.
  // A flinch always wins over a cheer; both end with the hand back at the grip.
  const q=r.react,hg=r.arm&&r.arm.hold&&r.arm.hold.g;let up=0;
  if(q&&q.t>0){q.t-=dt;if(q.k==='cheer'){const k=Math.sin(Math.min(1,1-q.t/.9)*Math.PI);u.uRid.value.w-=.16*k;u.uRid.value.z+=Math.sin(t*16)*.09*k;up=.45*k}else{const k=Math.min(1,q.t/.5);u.uRid.value.w+=.18*k;u.uRid.value.z+=Math.sin(t*42)*.06*k}if(q.t<=0)r.react=null}
  if(d.dv){drvAnim(d,u);if(d.dv.fc)faceAnim(d,r,dt,t);if(d.dv.rg)ayvePose(d,r,dt,t)}
  if(hg&&cfg.grip)hg.position.y=cfg.grip[1]+up}
// v20.4 split rider (AyVe): body, driver (hip pivot) and head (neck pivot) are separate nodes of the GLB (tools/wheels.py split_driver); arms and steering wheel are built here.
// Everything below is in the driver's local space (origin = hip). Two-bone arms reach from the shoulders to the wheel rim, the wheel turns with the front wheels.
function drvRig(d,root){const dr=root.getObjectByName('driver'),hd=root.getObjectByName('head');if(dr&&hd)d.dv={dr,hd,hip:dr.position.y}}
function drvAnim(d,u){const v=d.dv,Z=u.uRid.value,B=u.uBody.value;
  // the driver follows the body (roll, pitch, spring) and adds his own lean and nod (the numbers that shear a bike rider); the head tilts further into the bend and looks along it;
  // arms and wheel turn about the wheel axis in the vertex shader (uArm, weighted per vertex by tools/wheels.py), the shoulders turn a little with it
  v.dr.position.y=v.hip-B.x-.46*B.z;v.dr.rotation.set(-B.z+Z.w,-d.st*.18,B.y-Z.z);v.hd.rotation.set(0,d.hd*.5+d.st*.18,-(d.ln||0)*.8);Z.z=Z.w=0;u.uHd.value.z=0;u.uArm.value=-d.st*2.2}
function applySkin(r,root,cfg){const m=r.model;m.K.traverse(o=>{if(o.isMesh&&!(o.material&&o.material.isMeshBasicMaterial&&o.material.map===softT)){o.visible=false;o.userData.dead=true}});const g=new T.Group();g.add(root);if(cfg.s)g.scale.setScalar(cfg.s);if(cfg.y)g.position.y=cfg.y;m.B.add(g);
  let tris=0;root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;cullPad(o.geometry);if(o.material){const M=o.material;M.normalMap=M.roughnessMap=M.metalnessMap=null;M.roughness=.62;M.metalness=0;M.envMapIntensity=.7;if(o.material.map)o.material.map.anisotropy=4}tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3}});
  // held item: floats beside the rider's right shoulder on a small glove (the model itself is one piece)
  const hg=new T.Group(),an=new T.Group();hg.position.set(...cfg.grip);hg.add(an);const gl=add(new T.SphereGeometry(.13,12,10),mat('#f4ead8',{roughness:.6}),hg,0,-.2,0);gl.visible=false;m.B.add(hg);
  const old=r.arm.hold.anchor;an.scale.copy(old.scale).multiplyScalar(.62);[...old.children].forEach(c=>{an.add(c);c.traverse(o=>{if(o.isMesh){o.visible=true;o.userData.dead=false}})});r.arm={bar:null,hold:{g:hg,anchor:an,gl}};
  m.UB=new T.Group();m.head=new T.Group();m.wheels=[];m.anim=[];m.skin=cfg;m.skinRoot=g;r.hw=cfg.hw||(cfg.car?.95:.75);root.traverse(o=>{if(o.isMesh&&o.geometry.attributes._wheel&&o.userData.wheels&&!m.rd)m.rd=riderRig(o,cfg)});if(cfg.split&&m.rd){drvRig(m.rd,root);if(cfg.face&&m.rd.dv&&!cfg.rig)faceRig(m.rd,cfg.face);if(cfg.rig&&m.rd.dv){m.rd.dv.root=root;ayveAttach(m.rd,root,cfg.rig)}}SKIN_LOG.push({name:r.name,file:cfg.file,tris:Math.round(tris)})}

// ---------- v21.8 rider choice: the chosen rider and the player swap looks (name, model, hands ...); everything else (grid slot, AI, physics state) stays ----------
const CER={on:false},PICK={on:false,a:0},SHOW={cam:null};
function riderSet(name){const j=racers.findIndex(r=>r.name===name);if(j<=0)return false;const a=racers[0],b=racers[j];
  for(const k of ['name','col','model','spec','arm','hamMesh','hands','flm','hw','mass']){const t=a[k];a[k]=b[k];b[k]=t}return true}
// track residents: mechanical castle guards (own design) who push a tool cart slowly across one half of the road
{const body=rim(mat('#c9773d',{metalness:.6,roughness:.35}),'#ffe2b8',.3),dark=mat('#2b2f38',{metalness:.5,roughness:.5}),eye=glow('#7ff6ff',2.4),lampM=glow('#ffd27a',3),cartM=mat('#7a5433',{roughness:.8}),wheelM=mat('#22252b',{roughness:.6}),toolM=mat('#cfd5dc',{metalness:.7,roughness:.3});
 for(const spot of SEC.critters)for(let k=0;k<spot.n;k++){const g=new T.Group();S.add(g);
  add(RB(.9,1.1,.7,.18,2),body,g,0,1.15,0);add(new T.CylinderGeometry(.12,.12,.5,8),dark,g,-.22,.35,0);add(new T.CylinderGeometry(.12,.12,.5,8),dark,g,.22,.35,0);
  add(RB(.62,.48,.55,.14,2),body,g,0,1.98,0);add(new T.BoxGeometry(.42,.1,.05),eye,g,0,2.0,.29,false);
  add(new T.SphereGeometry(.13,10,8),lampM,g,0,2.36,0,false);add(new T.CylinderGeometry(.03,.03,.2,6),dark,g,0,2.26,0);
  flare('#ffd27a',2.6,g,0,2.4,0,.8);
  [-1,1].forEach(s=>{const a=add(new T.CapsuleGeometry(.09,.5,4,8),dark,g,s*.5,1.25,.38);a.rotation.x=1.25});
  const cart=new T.Group();cart.position.set(0,0,1.25);g.add(cart);add(RB(1.4,.55,1.0,.08,2),cartM,cart,0,.62,0);[[-.55,-.35],[.55,-.35],[-.55,.35],[.55,.35]].forEach(([x,z])=>add(new T.CylinderGeometry(.18,.18,.12,12),wheelM,cart,x,.18,z).rotation.z=Math.PI/2);
  add(new T.BoxGeometry(.9,.12,.18),toolM,cart,-.1,1.0,.1);add(new T.CylinderGeometry(.08,.08,.7,8),toolM,cart,.35,1.1,-.1).rotation.z=1.2;add(RB(.36,.3,.3,.05,1),mat('#c9473d'),cart,-.35,1.05,-.2);
  const lo=spot.lo??-W,hi=spot.hi??W;
  bake(g);critters.push({m:g,feet:[],i:spot.i+k*14,lat:k?lo+1:hi-1,lo,hi,dir:k?1:-1,spd:.85+k*.15,ph:k*2,hit:new Set(),x:0,y:0,z:0,hop:0,r2:3.4})}}

// v21.4: the tunnel workers get their Blender model (assets/models/items/worker.glb, front +z like the code shape, cart in front); the code shape is the fallback
function critterSwap(){if(!MSH.worker)return;for(const c of critters){while(c.m.children.length)c.m.remove(c.m.children[0]);c.m.add(MSH.worker.clone());const p=c.m.position.clone(),q=c.m.rotation.y;c.m.position.set(0,0,0);c.m.rotation.set(0,0,0);bake(c.m);c.m.position.copy(p);c.m.rotation.y=q}}   // baked at the origin: before the start the critter position is still unset (NaN) and a NaN matrix made the merged mesh invisible forever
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

// ---------- fireworks behind the two castles, last lap only (reference 08) ----------
fireworkShow([1925,2060],({shell,rocket,behind,GOLD,PALE,RUBY,PINK})=>{
 // left castle: golden spark rain (a wide shell, a bigger slow one whose sparks hang and glitter, a small third one)
 {const a=behind(-16,-252,2000,55,-8,93),b=behind(-16,-252,2000,66,10,101),c=behind(-16,-252,2000,50,-26,82);
  rocket(a,76,.6,.6);shell(a,.6,110,91,2.4,1.9,4.4,1.0,GOLD,.26,0,PALE,.8);
  rocket(b,84,1.0,.66);shell(b,1.0,180,76,3.3,1.36,5.4,1.0,GOLD,.44,1,PALE,1);
  rocket(c,64,1.7,.55);shell(c,1.7,60,46,2.0,2.,4.4,.9,GOLD,.26,1,0,.5)}
 // right castle: a smaller ruby bloom with a light core, then a few golden after-sparks
 {const a=behind(150,-175,2030,42,22,57);rocket(a,44,1.5,.5);shell(a,1.5,84,42,1.8,2.1,2.2,.8,RUBY,.16,0,PINK,.6);shell(a,1.5,28,17,1.4,2.1,1.6,.7,PINK,.12,0);
  [[1.95,-17,60],[2.15,-25,50],[2.35,-11,68]].forEach(([t0,lat,y])=>shell(behind(150,-175,2030,36,lat,y),t0,12,17,.9,2.6,5,.75,GOLD,.12,1))}
});
// ---------- Kronenring: what happens on this track while the race runs (hooks of track/track_api.js) ----------
// The bell on the bridge and the clockwork behind it share one clock (RACE.t), so every rider sees the same swing.

function bellStep(){
  // the bell swings across part of the bridge; a soft chime when it passes the middle
  {const B=bellTick(RACE.t);if(Math.sign(B.ang)!==Math.sign(B.prev)&&B.prev!==0){const d=Math.sqrt(dist2(at(B.i,B.lat),st)),v=Math.max(0,1-d/180);if(v>0)sfx('bell',v)}
   // v18: the mechanism clicks shortly before each turning point, i.e. before the bell swings back (same clock as bell and gears)
   {const q=RACE.t*2/B.per+.5,fq=q-Math.floor(q);if(fq>=.86&&B.pfq<.86){const d=Math.sqrt(dist2(at(B.i,B.lat),st)),v=Math.max(0,1-d/110);if(v>0)sfx('ratchet',v)}B.pfq=fq}
   for(const r of racers){const d=idw(r.idx-B.i),dd=(d>N/2?d-N:d)*.6;if(Math.abs(dd)>5){r.bellHit=false;continue}const dl=latOf(r)-B.lat;if(dd*dd+dl*dl<(B.r+.55)**2&&B.h-B.r<r.y+1.7){if(!r.bellHit){r.bellHit=true;if(hitRacer(r,'tumble','bell')&&r.me)flash('Gong!','#ffd27a')}}else if(Math.abs(dd)>4)r.bellHit=false}}
}
// the clockwork, the danger zone under the bell and the bell itself (drawing only)
function bellFrame(t){
  if(MECH.fly){// v16: the clockwork follows the bell: the escapement lets every gear advance one notch per half swing (on the same race clock)
    const q=(RACE.go?RACE.t:0)*2/BELL.per+.5,fq=q-Math.floor(q),u=Math.min(1,Math.max(0,(fq-.72)/.28)),e=Math.floor(q)+u*u*(3-2*u);
    for(const w of MECH.more)w[0].rotation.z=e*w[1]*.9;
    if(BELL.zone){const k=1-Math.min(1,Math.abs(BELL.ang)/BELL.amp);BELL.zone.material.opacity=.04+.2*k*k;BELL.zone.position.copy(at(BELL.i,BELL.lat,.06));if(BELL.shad){BELL.shad.position.copy(at(BELL.i,BELL.lat,.05));BELL.shad.material.opacity=.62-.3*Math.min(1,Math.max(0,(BELL.h-2.8)/2.3))}}MECH.swing(Math.sin(BELL.ang/BELL.amp*1.5708))}
  {const pv=BELLG.userData.piv;pv.position.x=BELL.c;pv.rotation.z=BELL.ang;if(BELL.clap)BELL.clap.rotation.z=Math.max(-.4,Math.min(.4,BELL.amp*Math.sin(((RACE.go?RACE.t:0)-.3)*2*Math.PI/BELL.per)-BELL.ang))}KEEPFLAG.forEach(f=>f.rotation.y=Math.sin(t*2)*.3);
}

// AI: upper or lower line on the rampart, a free lane past the bell
function castleLane(r,a,lat,to){
  // rampart: choose the upper line (needs speed) or the lower one; never steer into the side face
  {const dd=idw(r.idx-DK.i0);if(dd>N-150&&dd<N-40&&a.deckLap!==r.lap){a.deckLap=r.lap;a.deckGo=Math.random()<.3+a.rampSkill*.7}
   if(dd>N-110||dd<DK.tot){const onDeck=lat>DK.o0&&r.y>1.2,low=lat<DK.o0&&r.y<1&&dd<DK.tot&&dd>DK.a*.4;
    if(onDeck){to=Math.max(DK.o0+2.2,Math.min(DK.o1-1.6,(DK.o0+DK.o1)/2));if(r.spd<24&&dd<DK.b)to=DK.o0-3}
    else if(low)to=Math.min(to,DK.o0-2.2);
    else if(dd>N-110||dd<DK.a*.4)to=a.deckGo?(DK.o0+DK.o1)/2:Math.min(to,-5)}}
  // bell: read its swing and keep to a free lane (sometimes misjudged)
  {const dd=idw(BELL.i-r.idx);if(dd>10&&dd<120){if(a.bellFor!==r.lap){a.bellFor=r.lap;a.bellLane=Math.random()<.45+.55*a.sight?(Math.random()<.75?-7.5:W-.9):null}if(a.bellLane!==null)to=a.bellLane}}
  return to}

const secName=i=>i>=SEC.tun0&&i<SEC.tun1?'Tunnel':i>=SEC.tun1&&i<SEC.bridge0?'Wall':i>=SEC.bridge0&&i<SEC.bridge1?'Glockenbrücke':i>=SEC.bridge1&&i<N-320?'Rückweg':i>=SEC.gate-60&&i<SEC.tun0?'Tor':'Stadion';

Object.assign(TRACK,{
  sharedMats:[stoneM,stoneD,copperM,ironM,woodM],
  step(dt){bellStep();walkersStep(dt)},
  gapBack:()=>({i:idw(DK.i0+DK.d+8),o:(DK.o0+DK.o1)/2,h:DK.h,say:'Zurück auf die Mauer'}),   // out of the moat, back onto the wall
  rescueIdx(r,i){if(!r.fside)return i;const b=SEC.bellI,f=r.idx;return (f-b)*(i-b)<=0||Math.abs(i-b)<7?(f>b?b+7:b-7):i},   // v24.9: the carry never crosses a bell tower
  aiDodge:(r,lat,to)=>walkersDodge(r,to),
  aiLane:castleLane,
  aiDrift:i=>idw(i-DK.i0+60)>DK.tot+60,
  frame(dt,t,f){
    sunF.position.set(f.x+SUND.x*900,SUND.y*900,f.z+SUND.z*900);sunH.position.set(f.x+SUND.x*1000,SUND.y*1000-90,f.z+SUND.z*1000);
    GARD.tick();VEG.uT.value=t;walkersFrame(t);bellFrame(t);
    waterT.offset.y+=dt*1.6;if(millSails)millSails.rotation.z+=dt*.6;clouds[0].rotation.y+=dt*.0022},
  tier(k){GARD.near=[125,100,75][k];GARD.fade.value.set([88,70,52][k],[116,94,72][k])},
  crowd:i=>i>N-320||i<700?1:0,
  section:secName,
  map(line){
    for(const id of['mBrO','mBrW','mBr'])line(id,SEC.bridge0-60,SEC.bridge1+60);
    line('mDeck',DK.i0+6,DK.i0+DK.tot-6,(DK.o0+DK.o1)/2+3);line('mTun',SEC.tun0,SEC.tun1)},
  ready:bellZone,
  load(job){
    // v18: the castle garden (plants, their atlas and the bark picture) is there before the start, so its program is compiled in the warm-up
    job.glb('map/garden',g=>gardenBuild(g.scene));
    job.tex('garden_atlas.webp',t=>gardenTex(t,0));job.tex('garden_bark.jpg',t=>gardenTex(t,1));
    MSH.queue.unshift('worker');   // the tunnel workers stream in first
    job.item('bell');   // v18: the big bell has its own patina shader: it has to exist before the warm-up, so nothing compiles on the bridge
    for(const f of VEG.files)job.glb('veg/'+f,g=>{
      const geo=firstGeometry(g);if(geo.attributes.color_1){geo.setAttribute('color',geo.attributes.color_1);geo.deleteAttribute('color_1')}
      VEG.geo[f]=geo;vegBuild()})},
  model(key){
    if(key==='worker')critterSwap();
    else if(key==='keep'&&CASTLE.keep){const g=CASTLE.keep;g.children.forEach(o=>{if(!KEEPFLAG.includes(o)&&!(o.geometry&&o.geometry.type==='CylinderGeometry'&&o.position.y>50))o.visible=false});const m=mshFit('keep',50);m.rotation.y=Math.PI*.25;g.add(m)}
    else if(key==='bell'){const b=BELLG.userData.body;if(b){b.visible=false;const m=mshFit('bell',3.9*BELL.vs);bell18(m);m.position.copy(b.position);b.parent.add(m)}}
    else return false;
    return true},
});

// ---------- models that stream in after the start screen ----------
// the palace: far behind the north wall on its hill (the backdrop of the start straight) and once in the infield of the stadium
mapAdd('castle_keep',[[-46,5,400,Math.PI-.12,3.1]]);mapAdd('castle_keep_m',[[-118,-.4,40,Math.PI/2,1.2]],()=>{if(CASTLE.keep)CASTLE.keep.visible=false});
// belfries with pointed roofs on the bell tower: one on each pier, a big one over the arch
{const i=SEC.bellI,y0=EL[i],ox=W+KB+3.2,a=at(i,ox),b=at(i,-ox),c=at(i,0),ry=yawAt(i);
 mapAdd('bell_tower_top',[[a.x,y0+BELL.piv+4.3,a.z,ry,3.0],[b.x,y0+BELL.piv+4.3,b.z,ry,3.0],[c.x,y0+BELL.piv+5.1,c.z,ry,4.6,4.2]],()=>{BELLG.userData.g.traverse(o=>{if(o.isMesh&&o.material===patM)o.visible=false})})}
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
let st=racers[0];
const traps=[],drones=[],waves=[];
const RACE={t:0,go:false,cd:3.6,lastC:4,gasAt:null,fin:false,wait:true,charge:false};
// ---------- input: item button + key ----------
const TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);document.body.classList.toggle('touch',TOUCH);
$('tip').innerHTML=TOUCH?'Links: Daumen-Stick (nur seitlich) · Rechts: Gas und Drift · darüber: Item · AUTO über GAS: Gas von allein<br>Drift loslassen = Drift-Turbo · in der Luft Drift tippen = Landeboost':'Pfeiltasten oder A/D: Lenken · W: Gas · S: Bremse · Leertaste: Drift (in der Luft: Trick) · E: Item · G: Auto-Gas · P: Pause';
$('pHelp').innerHTML=$('tip').innerHTML;
addEventListener('keydown',e=>{if((e.code==='KeyE'||e.code==='Enter')&&!e.repeat)useItem(st)});

// ---------- game: shared rules for all twelve riders ----------
const LAPS=TRACK.laps;   // Fahrwerte (MAX, DR, LV, BOOST, CAM, CONT ...) stehen in config/fahrwerte.js
const big=$('big');let camInit=false,resT=0,PAUSED=false;
const fmt=t=>{const m=t/60|0,s=t%60;return m+':'+(s<10?'0':'')+s.toFixed(2)};
function shout(t){big.textContent=t;big.classList.remove('on');void big.offsetWidth;big.classList.add('on')}
// v19.5: no feedback texts during the race ("Getroffen!", "Blauer Drift-Turbo!" ...): like MK8 the game speaks through sparks,
// sounds and animations. Only note() still shows text (lap number, 30-FPS hint). Calls to flash() stay as markers, show nothing.
function flash(){}
// v24.7: only the small "Letzte Runde" tag at the top edge (the lap counter is the one at the left); CSS #lapB at the end of style.css
const lapB=document.createElement('div');lapB.id='lapB';document.body.appendChild(lapB);
function lapBanner(n){if(n<LAPS)return;lapB.className='';lapB.textContent='Letzte Runde';void lapB.offsetWidth;lapB.className='on'}
function note(t,c){const m=$('msg');m.textContent=t;m.style.color=c||'#fff';m.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>m.classList.remove('on'),1500)}
function nearestXZ(x,z,h){let bi=h,bd=1e9;for(let d=-40;d<=40;d++){const i=(h+d+N)%N,dx=P[i].x-x,dz=P[i].z-z,q=dx*dx+dz*dz;if(q<bd){bd=q;bi=i}}return bi}
const nearest=r=>nearestXZ(r.x,r.z,r.idx);
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const latOf=r=>{const p=P[r.idx],n=NL[r.idx];return (r.x-p.x)*n.x+(r.z-p.z)*n.z};
// height of the road surface (ramps and banked bends included) at a place in the world; hint = a track point nearby
const roadY=(x,z,hint)=>{const idx=nearestXZ(x,z,hint);return EL[idx]+rampH(idx,latOf({x,z,idx}))};
const progOf=r=>(r.lap-1)*LEN+L[r.idx]-(r.idx>N/2&&!r.cp?LEN:0);
const prot=r=>r.cap>0;
// best total time, one entry per track (the Kronenring keeps its old key)
const BEST_KEY=TRACK.id==='kronenring'?'turboArenaBest2':'ta_best_'+TRACK.id;
let bestTot=null;try{bestTot=+localStorage.getItem(BEST_KEY)||null}catch(e){}
// ---------- local save (Phase 0): progress, permanent gems (separate from the 0-10 race counter), unlocks, graphics choice ----------
// One JSON entry 'ta_save_v1'. Gems of a race are credited exactly once, at the regular finish, keyed by the race id:
// a restart, a second look at the result card or a reload can never credit the same race again.
const SAVE=(()=>{const K='ta_save_v1',D={v:1,gems:0,races:0,wins:0,podiums:0,best:{},unlocked:[],credited:[],gfx:null,first:Date.now()};let d=D;
  try{const o=JSON.parse(localStorage.getItem(K)||'null');if(o&&typeof o==='object')d=Object.assign({},D,o)}catch(e){}
  if(!d.best[TRACK.id]&&bestTot)d.best[TRACK.id]=bestTot;
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(d));return true}catch(e){return false}};
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  return {get d(){return d},save,
    credit(raceId,gems,place,tot){if(d.credited.includes(raceId))return false;d.credited.push(raceId);if(d.credited.length>20)d.credited.splice(0,d.credited.length-20);
      d.gems+=Math.max(0,gems|0);d.races++;if(place===1)d.wins++;if(place<=3)d.podiums++;if(!d.best[TRACK.id]||tot<d.best[TRACK.id])d.best[TRACK.id]=tot;save();return true},
    has:id=>d.unlocked.includes(id),
    unlock(id,cost=0){if(d.unlocked.includes(id))return true;if(cost>d.gems)return false;d.gems-=cost;d.unlocked.push(id);save();return true},   // for later unlocks (no shop in Phase 0)
    setGfx(v){d.gfx=v;save()},reset(){d=Object.assign({},D,{first:Date.now()});save()}}})();
function saveHud(){const e=$('bank');if(e)e.textContent=SAVE.d.gems}

function setupMap(){
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
  const s=96/Math.max(x1-x0,z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2;MAPF=(x,z)=>[(-(x-cx)*s).toFixed(1),(-(z-cz)*s).toFixed(1)];
  let d='';for(let i=0;i<=N;i+=4){const [a,b]=MAPF(P[i%N].x,P[i%N].z);d+=(i?'L':'M')+a+' '+b}d+='Z';['mT0','mT1','mT2'].forEach(id=>$(id).setAttribute('d',d));
  {const [a,b]=MAPF(P[0].x,P[0].z);$('mStart').setAttribute('transform','translate('+a+' '+b+') rotate('+(yawAt(0)*180/Math.PI)+')')}
  TRACK.map((id,i0,i1,o=0)=>{let d='';for(let i=i0;i<=i1;i+=4){const p=at(i,o),[a,b]=MAPF(p.x,p.z);d+=(i===i0?'M':'L')+a+' '+b}$(id).setAttribute('d',d)});
  mmBuild()}
let MAPF=null;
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

// start lights in the picture: n red lamps, or all green
function setLamps(n,green){document.querySelectorAll('#lamps i').forEach((el,i)=>{el.className=green?'g':(i<n?'r':'')});$('lamps').classList.toggle('on',!green||n<3)}
// start grid: the player keeps the back row; the eleven rivals are drawn into a new order for every race
function reset(){ceStop();const ord=[...Array(11).keys()];for(let i=10;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]]}
  racers.forEach((r,k)=>{const q=k===0?0:ord[k-1],slot=k===0?PLAYER_SLOT:(q<PLAYER_SLOT?q:q+1);const s=mkState(r.id,...GRID[slot]);Object.assign(r,s);
    r.hamMesh.visible=false;if(r.comet)r.comet.visible=false;r.model.B.visible=true;
    if(!r.me){const q=r.id;r.ai={t:0,line:-7+((q*5.3)%14),wf:.12+((q*.37)%.25),ph:q*1.7,err:.018+((q*.013)%.03),boxSkill:.6+((q*.11)%.32),inside:2.5+((q*1.7)%4),padSkill:.5+((q*.23)%.45),rampSkill:.4+((q*.31)%.5),trickSkill:.5+((q*.19)%.45),sight:.6+((q*.07)%.35),react:.12+((q*.05)%.2),
      wide:0,wideO:0,boxRow:-1,boxGo:false,boxO:0,padI:-1,padGo:false,rampI:-1,rampGo:false,drift:0,driftCool:2+Math.random()*4,useT:0,hamAt:null,hamFor:null,pass:0,passO:0,trickWait:0}}});
  traps.splice(0).forEach(t=>S.remove(t.mesh));X16.splice(0).forEach(o=>S.remove(o.m));GUARD.list.forEach(q=>{q.r=null;q.g.visible=false});drones.splice(0).forEach(d=>S.remove(d.mesh));waves.splice(0).forEach(w=>S.remove(w.m));balls.splice(0).forEach(b=>S.remove(b.m));
  boxes.forEach(b=>{b.t=0;b.m.scale.setScalar(.01)});critters.forEach(c=>c.hit.clear());TRACK.reset();
  $('tint').className=HUDC.tint='';
  FW.stop();SKID.clear();Object.assign(RACE,{t:0,go:false,droneN:0,droneMax:2,cd:3.6,lastC:4,gasAt:null,fin:false,fw:false,charge:false,srBusy:0,rain:0,rainBy:null,hold:0,id:Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),credit:null});st=racers[0];
  setLamps(0,false);$('res').classList.remove('on');gemHud(true);gems.forEach(g=>{g.m.visible=true;g.t=0});camInit=false;big.classList.remove('on');
  hudItem();$('inc').classList.remove('on');resT=0;standings()}
function standings(){for(const r of racers)r.prog=r.fin?1e7-r.finT*100:progOf(r);const s=[...racers].sort((a,b)=>b.prog-a.prog);s.forEach((r,i)=>r.place=i+1);return s}
function finish(r){r.fin=true;r.finT=RACE.t;r.dDir=0;r.pick=false;
  if(!r.me)return;const tot=r.laps.reduce((a,b)=>a+b,0);let rec=false;if(bestTot===null||tot<bestTot){bestTot=tot;rec=true;try{localStorage.setItem(BEST_KEY,tot)}catch(e){}}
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
// ---------- hits, recovery, items ----------
// v15.1: an effective item hit costs 3 gems (never below 0) and gives 3.5 s of protection against further ITEM hits (no new
// stun, speed loss or gem loss; items landing in the same moment count once). Obstacles (the bell) keep their own rule.
// hanging item: ball, mine and ram hits that come from behind (the source point lies behind the nose) only break the hanging item
function hangBlock(r,type,from){if(!from||!HANG.includes(r.item)||!['ball','mine','tumble'].includes(type))return false;
  if((from.x-r.x)*Math.sin(r.vh)+(from.z-r.z)*Math.cos(r.vh)>-.3)return false;
  if(r.item==='mine'){bombBlow(v3(r.x-Math.sin(r.vh)*1.9,r.ey+r.y+.7,r.z-Math.cos(r.vh)*1.9),r,r);r.item=null;r.icount=0;r.hitProt=Math.max(r.hitProt,.6);if(r.me){promote(r);hudItem()}return true}
  r.item=null;r.icount=0;r.hitProt=Math.max(r.hitProt,.6);if(r.me||dist2(r,st)<900){burst(v3(r.x-Math.sin(r.vh)*2,r.ey+r.y+.8,r.z-Math.cos(r.vh)*2),'#ffd23a');sfx('clang')}
  if(r.me){promote(r);hudItem();flash('Anhänger hat den Treffer abgefangen','#ffe9a8')}return true}
// hanging item position behind the kart (oil, bomb, fake box, Greifarm)
function hangPos(r,t=0){const car=!!(r.model.skin&&r.model.skin.car),hk=r.item==='hook',d=(car?1.9:1.65)-(hk?.3:0);return v3(r.x-Math.sin(r.vh)*d,r.ey+r.y+(hk?.42:.7)+Math.sin(t*9+r.id)*.03*!hk,r.z-Math.cos(r.vh)*d)}   // the Greifarm sits low and tight on the rear (no hover)
function hitRacer(r,type,src='item',by=null,from=null,coins=null){if(prot(r)||r.stun>0||r.recover>0||r.fin||r.fall)return false;if(src==='item'){if(r.hitProt>0)return false;if(hangBlock(r,type,from))return false;r.hitProt=GEM.prot}gemLoss(r,coins??(type==='drone'?PRJ.drone.coins:GEM.loss));hitEv(r,by);r.stun=DUR[type]*statsOf(r).erholung;r.stunType=type;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;
  if(type==='mine'||type==='drone'){r.vy=5.5;r.ground=false;r.air=false}if(type==='ball'){r.vy=3.2;r.ground=false;r.air=false}if(type==='slip')r.slideDir=Math.random()<.5?-1:1;
  hitFx(r,type);if(r.me){flash({slip:'Ausgerutscht!',mine:'Bumm!',drone:'Getroffen!',tumble:'Gerammt!',ball:'Getroffen!'}[type],'#ffd23a')}return true}
// v21.2 hit feel by level (0 light, 1 medium, 2 heavy): camera shake, spark shower, short freeze (player only), own sound, annoyed face longer
let HSTOP=0;const HCOL={slip:'#b98cff',mine:'#ffb020',drone:'#3a8bff',tumble:'#ff5fa2',ball:'#5cf07a'};
function hitFx(r,type){const lv=DUR[type]<1?0:DUR[type]<1.6?1:2,near=r.me||dist2(r,st)<900;
  r.react={k:'flinch',t:.5+.35*lv};
  if(near){sfx('hit_'+type);const n=[8,14,24][lv],c=HCOL[type]||'#ffd23a';for(let k=0;k<n;k++)emit(v3(r.x,r.ey+r.y+1,r.z),k%3?c:'#ffffff',v3((Math.random()-.5)*(7+4*lv),2+Math.random()*(4+2*lv),(Math.random()-.5)*(7+4*lv)),.5+.12*lv,.3,9,true)}
  if(r.me){shake=Math.max(shake,[.1,.2,.34][lv]);if(lv>0)HSTOP=.04+.03*lv}}
// v24.7: stick pushed up = thrown ahead (bomb 17 m, oil 12 m); otherwise behind: the bomb is only laid down (3.2 m, flat), oil as before
function throwTrap(r,type,fw){const fx=Math.sin(r.vh),fz=Math.cos(r.vh),s=fw?1:-1,d=fw?(type==='mine'?17:12):type==='oil'?6.5:type==='mine'?5.5:8,from=v3(r.x+s*fx*1.6,r.ey+1.4,r.z+s*fz*1.6),to=v3(r.x+s*fx*d,0,r.z+s*fz*d);to.y=roadY(to.x,to.z,r.idx);
  const mesh=type==='oil'?mkOil():type==='fakebox'?mkFake():mkMine();if(type==='fakebox')S.add(mesh);mesh.position.copy(from);const t={type,mesh,from,to,f:0,state:'fly',age:0,owner:r,safe:1.0,arc:!fw&&type==='mine'?.5:3};traps.push(t);if(traps.length>18){const o=traps.shift();S.remove(o.mesh)}
  if(r.me||dist2(r,st)<900)sfx('use_'+type)}
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
// ---------- gems: counter per rider for the running race (0..10) ----------
function gemHud(force){const n=st.gems;if(!force&&gemHud.n===n)return;const up=gemHud.n!==undefined&&n>gemHud.n;gemHud.n=n;$('gemN').textContent=String(n).padStart(2,'0');const b=$('gemBox');b.classList.toggle('max',n>=GEM.max);if(force){b.classList.remove('pop');return}if(up&&n>=GEM.max)flash('10 Edelsteine: Tempo-Bonus!','#7ff6ff')}
function gemLoss(r,n=GEM.loss){if(r.fin||r.gems<=0)return;const had=r.gems;r.gems=Math.max(0,r.gems-n);r.gemLost=had-r.gems;if(r.me){gemHud();const b=$('gemBox');b.classList.remove('lose');void b.offsetWidth;b.classList.add('lose');if(window.__gemLog)window.__gemLog.push(['loss',RACE.t,had,r.gems])}
  if(r.me||dist2(r,st)<900)for(let k=0;k<Math.min(4,had-r.gems);k++)emit(v3(r.x,r.ey+r.y+1.2,r.z),'#7ff6ff',v3((Math.random()-.5)*6,3+Math.random()*3,(Math.random()-.5)*6),.6,.35,9,true)}
function gemTick(dt){for(let gk=0;gk<gems.length;gk++){const g=gems[gk];if(g.t>0){g.t-=dt;if(g.t<=0)g.m.visible=true;continue}if(!g.m.visible||!RACE.go)continue;const gp=g.m.position;
  for(const r of racers){if(r.fin||r.fall)continue;const dx=gp.x-r.x,dz=gp.z-r.z;if(dx*dx+dz*dz<3.2&&r.y<2){g.m.visible=false;g.t=7;if(r.gems<GEM.max)r.gems++;
    if(r.me){gemHud();beep(1660,.08,.04);if(window.__gemLog)window.__gemLog.push(['pick',RACE.t,r.gems])}if(r.me||dist2(r,st)<900)for(let k=0;k<5;k++)emit(gp.clone(),'#7ff6ff',v3((Math.random()-.5)*4,2+Math.random()*2,(Math.random()-.5)*4),.4,.35,6,true);break}}}}
// the rider directly ahead by race progress (Spürkugel target); null when leading
function aheadOf(r){const s=standings();const q=s[r.place-2];return q&&!q.fin?q:null}
function behindOf(r){const q=standings()[r.place];return q&&!q.fin?q:null}
// the front slot; with the look-back button held (player only) a Ringkugel flies backwards and a Spürkugel hunts the rider behind
function useItem(r){if(!r.item||r.stun>0||!RACE.go||r.fin)return;const back=r.me&&(lookBack()||aimY()>0),fwd=r.me&&aimY()<0;
  if((r.item==='rball'&&!back)||r.item==='beetle'||r.item==='hook'){if(!aheadOf(r)){if(r.me)flash('Niemand vor dir: Item bleibt in der Hand','#ffd0c8');return}}
  if(r.item==='hook'&&aheadOf(r).prog-r.prog>35){if(r.me)flash('Greifarm: zu weit weg (bis 35 m)','#ffd0c8');return}
  const it=r.item;r.item=null;
  if(it==='turbo'){r.boost=Math.max(r.boost,1.05);r.bMul=1.38;r.bCol='#2fe0c8';r.kick=.35;if(r.me)sfx('turbo','item')}
  else if(it==='oil'||it==='mine')throwTrap(r,it,fwd);
  else if(it==='drone'){const lead=standings().find(q=>q!==r&&!q.fin);if(lead){const m=mkDrone();m.position.set(r.x,r.ey+2.2,r.z);drones.push({type:'drone',owner:r,target:lead,prog:r.prog+2,mesh:m,phase:'fly',t:0,from:new T.Vector3(),lat:latOf(r)});if(r.me||lead.me||dist2(r,st)<900)sfx('use_drone');if(r.me)flash('Jäger-Drohne auf '+lead.name+'!','#7fd0ff')}}
  else if(it==='hammer'){r.ham=0;if(r.me||dist2(r,st)<900)sfx('swing')}
  else if(it==='comet'){r.cap=3.2;r.dDir=0;r.pick=false;r.stun=0;if(!r.comet)r.comet=mkComet();r.comet.visible=true;r.model.B.visible=false;if(r.me||dist2(r,st)<900)sfx('use_comet')}
  else if(it==='gball'||(it==='rball'&&back)){const d=back?-1:1,hx=Math.sin(r.h)*d,hz=Math.cos(r.h)*d,m=mkBall(it);S.add(m);balls.push({type:it,str:true,owner:r,m,x:r.x+hx*1.9,z:r.z+hz*1.9,dx:hx,dz:hz,v:Math.max(48,r.spd+18),idx:r.idx,age:0,bn:0});if(r.me||dist2(r,st)<900)sfx('use_'+it)}   // v25: Ringkugel and backwards Spürkugel fly straight (no aiming), bounce off the walls, break on the 4th contact
  else if(it==='rball'){const d=back?-1:1,tg=aheadOf(r),m=mkBall('rball');S.add(m);m.position.set(r.x,r.ey+.6,r.z);balls.push({type:'rball',owner:r,target:tg,m,dir:d,prog:r.prog+5*d,lat:latOf(r),phase:'fly',t:0,from:new T.Vector3(),idx:r.idx,age:0,s0:m.position.clone(),v:Math.max(66,r.spd+22)});if(r.me||tg.me||dist2(r,st)<900)sfx('use_rball');if(r.me)flash('Spürkugel auf '+tg.name+'!','#ff9a8a')}
  else use16(r,it);
  promote(r);if(r.me)hudItem()}

// v24 Bombe: explosion with a small smoke cloud and sparks; hits everyone within ~3 m (the carrier is spared when it was carrying it)
function bombBlow(p,owner,skip){for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(b.type==='rball'&&!b.str&&dist2(b.m.position,p)<31&&Math.abs(b.m.position.y-p.y)<3){shatter(b.m.position,'#ff4a3a');if(b.target&&b.target.me)flash('Abgewehrt!','#9ff3ff');S.remove(b.m);balls.splice(i,1)}}
  for(const q of racers)if(q!==skip&&dist2(q,p)<31&&Math.abs(q.ey+q.y-p.y)<3)hitRacer(q,'mine','item',owner,p);
  if(dist2(p,st)<2500){boom(p,'#ffb020');for(let k=0;k<30;k++)emit(v3(p.x,p.y+.4,p.z),k%2?'#6b6f7a':'#3a3d46',v3((Math.random()-.5)*8,1.5+Math.random()*3.5,(Math.random()-.5)*8),1.8,1.8+Math.random()*1.2,-1.2,false);sfx('boom')}}
// ---------- v16: the 16 new items (meshes, use, flight, effect, clean-up) ----------
Object.assign(fxM,{gold:phys('#ffc21a',{roughness:.22,metalness:.7}),goldD:phys('#e09a00',{roughness:.3,metalness:.6}),gemR:glow('#ff3b6b',1.2),gemB:glow('#3aa8ff',1.2),gemG:glow('#3ce6a0',1.2),
  curse:phys('#ffc21a',{roughness:.2,metalness:.75,emissive:'#8a2be2',emissiveIntensity:.55}),iron:mat('#5b6273',{roughness:.4,metalness:.7}),
  beetle:phys('#2a8f86',{roughness:.15,metalness:.4}),wing:new T.MeshBasicMaterial({color:'#e8f6ff',transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false}),
  holo:new T.MeshBasicMaterial({color:'#5ff2ff',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}),
  rope:new T.MeshBasicMaterial({color:'#ff3b30',transparent:true,opacity:.85,depthWrite:false}),glass:mat('#e6f6ff',{roughness:.1,transparent:true,opacity:.6}),cloud:mat('#5b6273',{roughness:.8}),
  confetti:new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})});
Object.assign(fxG,{crown:crownGeo(),rope:new T.CylinderGeometry(.04,.04,1,6,1,true),bug:new T.SphereGeometry(.32,14,10),wing:new T.PlaneGeometry(.55,.3)});
fxG.rope.translate(0,.5,0).rotateX(Math.PI/2);
function mkCrownM(s=1,m=fxM.gold){const g=new T.Group();const c=add(fxG.crown,m,g,0,0,0);c.scale.set(s,s,s*.9);[[fxM.gemR,-.25],[fxM.gemB,0],[fxM.gemG,.25]].forEach(([gm,x])=>add(fxG.drop,gm,g,x*s,-.05*s,.12*s,false).scale.setScalar(.25*s));return g}
function mkBug(s=1){const g=new T.Group();if(MSH.beetle){g.add(mshFit('beetle',1.8*s,false));g.userData.w=[];return g}add(fxG.bug,fxM.beetle,g).scale.set(s,s*.7,s*1.25);const w=[-1,1].map(k=>{const m=add(fxG.wing,fxM.wing,g,k*.3*s,.18*s,0,false);m.scale.setScalar(s);return m});g.userData.w=w;return g}
// v24.2: the fake box is built from the very parts of the real item boxes (cube, gold frame, crown) so it fools at first glance;
// with experience it is easy to tell apart: duller frame, slightly pinkish glass, crown tilted
const fakeShM=boxM.clone(),fakeFrM=mat('#cdbb8a',{metalness:.9,roughness:.35,emissive:'#5a3a08',emissiveIntensity:.3}),fakeCoreM=coreM.clone();fakeShM.color.set('#ffd9e6');fakeCoreM.emissiveIntensity=.8;
function mkFake(s=1){const g=new T.Group(),o=new T.Group();o.position.y=1.3*s;o.scale.setScalar(.94*s);g.add(o);add(boxG,fakeShM,o,0,0,0,false);add(boxFG,fakeFrM,o,0,0,0,false);
  const c=add(coreG,fakeCoreM,o,0,0,0,false),co=add(coreG,coreO,o,0,0,-.03,false);co.scale.setScalar(1.14);c.rotation.z=co.rotation.z=.4;return g}
function mkJar(s=1){const g=new T.Group();add(new T.CylinderGeometry(.2*s,.2*s,.46*s,14),fxM.glass,g);add(fxG.drop,fxM.cloud,g,0,.06*s,0,false).scale.set(.6*s,.4*s,.6*s);add(new T.CylinderGeometry(.21*s,.21*s,.06*s,14),fxM.wood,g,0,.26*s,0);return g}
Object.assign(HANDMK,{turbo:()=>new T.Group(),turbo3:()=>new T.Group(),   // the three capsules circle the car instead (orbTick)
 
 double:()=>{const g=new T.Group();add(new T.OctahedronGeometry(.2,0),fxM.holo,g).scale.y=1.4;add(new T.OctahedronGeometry(.12,0),fxM.prism,g);return g},fakebox:()=>mkFake(.3),
 beetle:()=>mkBug(.7),hook:()=>{const g=new T.Group();add(new T.TorusGeometry(.14,.045,6,14,Math.PI*1.3),fxM.iron,g);add(new T.CylinderGeometry(.03,.03,.3,6),fxM.iron,g,0,.2,0);return g},
 curse:()=>mkCrownM(.55,fxM.curse),weather:()=>mkJar(.8)});
// v23.5: the beetle sits with its underside on the rear of the target's kart/bike
const BR=new T.Vector3(),BUG_BACK=1.25,BUG_UP=.85;function bugRear(v,t){return v.set(t.x-Math.sin(t.h)*BUG_BACK,t.ey+t.y+BUG_UP,t.z-Math.cos(t.h)*BUG_BACK)}
// v23.5: the cursed crown is black with a glowing eye on front and back (the raw model has no eye of its own)
function curseEyes(root){const eye=new T.Group(),ge=new T.SphereGeometry(1,16,10),a=new T.MeshBasicMaterial({color:'#e05bff',toneMapped:false}),c=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),k=new T.MeshBasicMaterial({color:'#08040c',toneMapped:false});
  const e1=new T.Mesh(ge,a);e1.scale.set(.3,.15,.06);const e2=new T.Mesh(ge,c);e2.scale.set(.22,.1,.07);const e3=new T.Mesh(ge,k);e3.scale.set(.045,.1,.08);eye.add(e1,e2,e3);
  for(const z of[1,-1]){const q=eye.clone();q.position.set(0,CURSE_EYE_Y,z*CURSE_EYE_Z);if(z<0)q.rotation.y=Math.PI;root.add(q)}}
const CURSE_EYE_Y=-.2,CURSE_EYE_Z=1.0;
// v24.7 final approach of the homing items: straight at the target at constant speed (always faster than the kart, never trailing behind it); o.t / o.ft = time to impact
function homeTo(p,to,v,dt,o,key='t'){const dx=to.x-p.x,dy=to.y-p.y,dz=to.z-p.z,L=Math.hypot(dx,dy,dz),s=v*dt;if(L<=s+.9){p.copy(to);o[key]=0}else{p.x+=dx/L*s;p.y+=dy/L*s;p.z+=dz/L*s;o[key]=(L-.9)/v}}
const X16=[];  // flying v16 items: boomerang, barrel, beetle, hook, curse
const IDUR={double:7,beetle:5,curse:8,weather:5};
// one hit event for pose, minimap, sound and gems (gems are inside hitRacer); blocked hits give no reaction at all
function hitEv(v,by){v.mmWob=.6;v.react={k:'flinch',t:.5};if(by&&by!==v&&!by.fin&&!(by.react&&by.react.k==='flinch'&&by.react.t>0))by.react={k:'cheer',t:.9};
  if(by&&by.me&&!v.me&&!(hitEv.cd>RACE.t)){hitEv.cd=RACE.t+.5;beep(1320,.09,.05);setTimeout(()=>beep(1760,.12,.05),90)}if(window.__hitLog)window.__hitLog.push([RACE.t,v.id,by?by.id:-1])}
// effect without a spin (mirror beetle, horn push): same blocking rules as an item hit, same event, no gem loss
function affect(v,by){if(prot(v)||v.fin||v.fall)return false;hitEv(v,by);return true}
function decoyHit(r){if(!(r.decoy>0)||Math.random()>=.3)return false;r.decoy=0;if(r.me||dist2(r,st)<2500){shatter(v3(r.x+1.6,r.ey+r.y+1,r.z),'#5ff2ff');sfx('pop')}if(r.me)flash('Doppel-Ich hat es abgefangen!','#9ff3ff');return true}
function srDone(d){RACE.srBusy=d+20}
function use16(r,it){const me=r.me,near=me||dist2(r,st)<900;
  switch(it){
  case 'turbo3':r.boost=Math.max(r.boost,1.05);r.bMul=1.38;r.bCol='#2fe0c8';r.kick=.35;if(me)sfx('turbo','item');r.icount=(r.icount||3)-1;if(r.icount>0){r.item='turbo3';if(me)hudItem();else r.ai.useT=1+Math.random()*1.5}break;
  case 'double':r.decoy=IDUR.double;if(near)sfx('shield');break;
  case 'fakebox':throwTrap(r,it);break;
  case 'beetle':{const tg=aheadOf(r);if(!tg)break;const m=mkBug();S.add(m);m.position.set(r.x,r.ey+r.y+1.6,r.z);X16.push({k:'beetle',owner:r,target:tg,m,prog:r.prog+5,lat:latOf(r),phase:'fly',t:0,from:new T.Vector3(),s0:m.position.clone(),v:Math.max(72,r.spd+24)});if(near||tg.me)sfx('use_beetle');if(me)flash('Spiegelkäfer auf '+tg.name+'!','#9ff3e0');break}
  case 'hook':{const tg=aheadOf(r);if(!tg)break;const m=new T.Mesh(fxG.rope,fxM.rope.clone());m.frustumCulled=false;S.add(m);X16.push({k:'hook',owner:r,target:tg,m,phase:'final',t:0});if(near||tg.me)sfx('use_hook');break}
  case 'curse':{const tg=standings().find(q=>q!==r&&!q.fin);if(!tg)break;const m=MSH.curse?mshFit('curse',2.4,false):mkCrownM(2.2,fxM.curse);m.userData.s0=m.scale.x;S.add(m);m.position.set(tg.x,tg.ey+tg.y+CURSE_HEAD,tg.z);m.scale.setScalar(.01);RACE.cChain=new Set([r.id,tg.id]);X16.push({k:'curse',owner:r,target:tg,m,phase:'final',t:PRJ.curse.fin});RACE.srBusy=999;sfx('use_curse');flash('Königsfluch auf '+tg.name+'!','#e0b3ff');break}
  case 'weather':RACE.rain=IDUR.weather;RACE.rainBy=r;srDone(IDUR.weather);sfx('use_weather');flash(me?'Wetterumschwung: nur du hast Grip!':'Regen! Weniger Grip','#9fb8ff');break
  }}
// flights of the new items; called once per step after the other projectiles
function step16(dt){for(let i=X16.length-1;i>=0;i--){const o=X16[i];o.t+=dt;let dead=false;
  if(o.k==='beetle'){const tg=o.target;o.m.userData.w.forEach((w,j)=>w.rotation.x=Math.sin(o.t*60+j)*.6);
    if(o.phase==='ride'){if(!(tg.invert>0)||tg.fall||tg.fin){dead=true;if(dist2(tg,st)<2500)burst(o.m.position,'#2a8f86')}else{bugRear(o.m.position,tg);o.m.rotation.y=tg.h;o.m.position.y+=Math.sin(o.t*9)*.04}}
    else if(!tg||tg.fin)dead=true;
    else if(o.phase==='fly'){o.prog+=o.v*dt;const gap=tg.prog-o.prog;o.lat+=(latOf(tg)-o.lat)*Math.min(1,dt*3);const fi=((o.prog%LEN)+LEN)%LEN/LEN*N,j=Math.floor(fi);o.m.position.copy(at(j,o.lat,1.8));if(o.t<.2)o.m.position.lerpVectors(o.s0,o.m.position,o.t/.2);   // v24.7 leaves the kart straight ahead, never behind it
o.m.rotation.y=yawAt(j);if(gap<26){o.phase='final';o.t=0;o.ft=PRJ.beetle.fin;o.from.copy(o.m.position)}}
    else{bugRear(BR,tg);homeTo(o.m.position,BR,o.v,dt,o,'ft');o.m.rotation.y+=(tg.h-o.m.rotation.y)*Math.min(1,dt*6);
      if(o.ft<=0){if(!decoyHit(tg)&&affect(tg,o.owner)){tg.invert=IDUR.beetle;tg.invN=0;tg.invS=0;o.phase='ride';o.t=0;if(tg.me){sfx('hit');flash('Spiegelkäfer! Lenkung vertauscht: schnell hin und her schütteln','#9ff3e0')}}else{dead=true;if(dist2(tg,st)<2500)burst(o.m.position,'#2a8f86')}}}}
  else if(o.k==='hook'){const w=o.owner,tg=o.target;if(tg.fin||w.fin||w.fall||tg.fall){dead=true}else{const tl=PRJ.hook.fin-o.t,sx=Math.sin(w.vh),cz=Math.cos(w.vh);
    // v24.6 Greifarm (v24.7: from the kart front): the arm leaves the kart, the hose grows towards the rider ahead (claw head at its tip), the claw closes, hose and claw are pulled back
    const a=v3(w.x+sx*1.7,w.ey+w.y+1,w.z+cz*1.7),b=v3(tg.x,tg.ey+tg.y+1.2,tg.z);if(tl>0)o.b=b;else b.copy(o.b||b);
    const d=a.distanceTo(b),u=-tl,ez=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},ext=tl>0?ez(o.t/.45):1-ez((u-.15)/.3),len=Math.max(.1,d*ext);
    if(!o.h){if(MSH.hook){o.h=mshFit('hook',2.2,false);o.h.traverse(x=>{if(x.isMesh)o.mesh=x});o.h.children[0].position.z-=.35}else o.h=new T.Group();S.add(o.h)}   // v24.7: empty group while the model is still streaming in
    o.m.position.copy(a);o.m.lookAt(b);o.m.scale.set(2.4,2.4,Math.max(.1,len-.5));
    o.h.position.copy(a).lerp(b,len/d);o.h.lookAt(b);if(o.mesh){o.mesh.morphTargetInfluences[0]=1;o.mesh.morphTargetInfluences[1]=u>0?Math.min(1,u/.12):0}
    o.m.material.color.set('#5e5232');
    o.left=tl;if(tl<=0&&!o.done){o.done=true;if(!decoyHit(tg)&&affect(tg,w)){const k=tg.item&&tg.roll<=0?tg.item:null;if(k){const n=tg.icount;tg.item=null;tg.icount=0;if(tg.me){hudItem();flash(w.name+' hat dein Item geklaut!','#ff9a8a')}if(w.roll<=0&&grant(w,k,k==='turbo3'?Math.max(1,n):0)&&w.me){hudItem();sfx('lock')}}w.spd=Math.min(w.spd+6,MAX*1.15);
      if(dist2(w,st)<2500){sfx('clang');for(let q=0;q<6;q++)emit(a.clone().lerp(b,q/6),'#7fffd0',v3(0,1,0),.4,.35,0,true)}}}if(u>.45)dead=true}}
  else if(o.k==='curse'){const tg=o.target;if(o.phase==='ride'){if(!(tg.curse>0)||tg.fin){dead=true;srDone(0)}else{if(o.on!==tg){o.on=tg}o.m.scale.setScalar(o.m.userData.s0*.55);o.m.position.set(tg.x,tg.ey+tg.y+CURSE_HEAD+Math.sin(o.t*3)*.18,tg.z);o.m.rotation.y+=dt*2}}
    else if(tg.fin){dead=true;srDone(0)}
    else{o.ft=(o.ft??PRJ.curse.fin)-dt;o.left=o.ft;const k=1-Math.max(0,o.ft)/PRJ.curse.fin,e=k*k*(3-2*k);o.m.position.set(tg.x,tg.ey+tg.y+CURSE_HEAD,tg.z);o.m.scale.setScalar(o.m.userData.s0*(.2+.35*e));o.m.rotation.y+=dt*6;   // v24.7 teleport: pops up above the target at once
      if(o.ft<=0){if(affect(tg,o.owner)){tg.curse=IDUR.curse;o.phase='ride';o.target=tg;sfx('boom');if(tg.me)flash('Königsfluch: schwer und langsamer. Ramm jemanden, um ihn loszuwerden!','#e0b3ff')}else{dead=true;srDone(0);if(dist2(tg,st)<2500)shatter(o.m.position,'#b34dff')}}}}
  if(dead){S.remove(o.m);if(o.h)S.remove(o.h);X16.splice(i,1)}}
  // v21.2 trails: comet rainbow, Spürkugel red sparks, drone blue glints
  for(const r of racers)if(r.cap>0&&Math.random()<.8)emit(v3(r.x-Math.sin(r.h)*2,r.ey+r.y+1.2,r.z-Math.cos(r.h)*2),['#ff5fa2','#ffd23a','#3ce6a0','#3a9bff','#b98cff'][Math.random()*5|0],v3((Math.random()-.5)*2,Math.random()*2,(Math.random()-.5)*2),.5,.4,0,true);
  for(const b of balls)if(dist2(b.m.position,st)<3600){const g=b.type==='gball';emit(b.m.position.clone(),g?'#5cf07a':'#ff6a5a',v3(0,.5,0),.3,.3,0,true);if(g||b.str||b.phase==='fly')emit(v3(b.m.position.x,b.m.position.y-.35,b.m.position.z),g?'#c8ffd4':'#ffc0b0',v3(0,.2,0),.45,.22,0,true)}   // v21.6 ground trail
  for(const d of drones)if(dist2(d.mesh.position,st)<3600&&Math.random()<.6)emit(d.mesh.position.clone(),'#7fd0ff',v3(0,-.5,0),.35,.25,0,true);
  // the curse jumps to whoever the cursed rider bumps (crown follows: the ride object reads the new target)
  if(RACE.rain>0){RACE.rain-=dt;if(RACE.rain<=0)RACE.rainBy=null}if(RACE.srBusy>0&&RACE.srBusy<900)RACE.srBusy-=dt}
const CURSE_HEAD=3.3;  // v24.7 crown floats above rider and vehicle (height above the ground point)
function passCurse(a,b){if(!(a.curse>0)||b.curse>0||a.cCd>RACE.t||b.fin||RACE.cChain?.has(b.id))return;RACE.cChain?.add(b.id);b.curse=a.curse;a.curse=0;b.cCd=RACE.t+1;const o=X16.find(x=>x.k==='curse'&&x.target===a);if(o)o.target=b;if(a.me||b.me){sfx('clang');flash(a.me?'Fluch weitergegeben!':'Du hast den Königsfluch!','#e0b3ff')}}
// ---------- two item slots: front = used by the button, back = moves up as soon as the front is free ----------
// a bot gets its own wait before it uses the item (its "plan"); the hammer is used by the hammer logic itself (a.hamAt)
function aiArm(r,k){const a=r.ai;a.hamAt=null;a.useT=k==='turbo'?.3+Math.random()*1.7:k==='oil'||k==='mine'?8+Math.random()*7:k==='hammer'?1e9:k==='gball'?.8+Math.random()*2:k==='double'?2+Math.random()*6:k==='fakebox'?6+Math.random()*8:.5+Math.random()*1.8}
// puts an item into the first free slot; false when both are full
function grant(r,k,n=0){if(!r.item){r.item=k;r.icount=n}else if(!r.item2){r.item2=k;r.icount2=n}else return false;if(!r.me&&r.item===k)aiArm(r,k);return true}
function promote(r){if(r.item||!r.item2)return false;r.item=r.item2;r.icount=r.icount2;r.item2=null;r.icount2=0;if(!r.me)aiArm(r,r.item);return true}
// v21.2 fairness: far behind the leader counts as a worse place (stronger items), the box draw itself stays the weight table
function fairPlace(r){const lead=standings()[0];if(!lead||lead===r||r.fin)return r.place;const g=lead.prog-r.prog;return Math.min(12,r.place+(g>220?3:g>110?1:0))}
function giveItem(r,two){r.roll=1.15;const gp=Math.max(0,(standings()[0]?.prog||0)-r.prog);r.rollItem=drawItem(fairPlace(r),[r.item,r.item2],Math.random,r.place,gp,r.lap);r.rollItem2=two&&!r.item?drawItem(fairPlace(r),[r.rollItem],Math.random,r.place,gp,r.lap):null;if(r.rollItem==='drone'||r.rollItem2==='drone')RACE.droneN=(RACE.droneN|0)+1;r.rollPlace=r.place;if(r.me){sfx('pickup');rollUI.t=0;rollUI.last=-1}}
// ---------- AI: medium. own lines, pads/ramps by choice, dodges what it sees, sometimes errs ----------
function aiCtl(r,dt){const a=r.ai;a.t+=dt;const lat=latOf(r);let to=a.line*.8+Math.sin(RACE.t*a.wf+a.ph)*1.8;
  const cA=CURV[idw(r.idx+40)];to-=Math.sign(cA)*Math.min(1,Math.abs(cA)*70)*a.inside;
  if(a.wide>0){a.wide-=dt;to=a.wideO}else if(Math.random()<dt*a.err){a.wide=.8+Math.random()*1.2;const sd=Math.sign(cA)||1;a.wideO=Math.max(-W+.5,Math.min(W-.5,lat+sd*(4+Math.random()*3)))}
  let fixed=false;
  if(!r.item2&&r.roll<=0)for(const row of ROWS){const d=idw(row-r.idx);if(d>6&&d<80){if(a.boxRow!==row){a.boxRow=row;a.boxGo=Math.random()<a.boxSkill;let best=1e9;for(const b of boxes)if(b.i===row&&b.t<=0){const e=Math.abs(b.o-lat)+Math.random()*2.5;if(e<best){best=e;a.boxO=b.o}}}if(a.boxGo){to=a.boxO;fixed=true}}}
  if(!fixed)for(const pd of SEC.pads){const d=idw(pd.i-r.idx);if(d>8&&d<90){if(a.padI!==pd.i){a.padI=pd.i;a.padGo=Math.random()<a.padSkill}if(a.padGo){to=pd.o;fixed=true}}}
  if(!fixed)for(const rm of SEC.ramps){const d=idw(rm.i0-r.idx);if(d>4&&d<110){if(a.rampI!==rm.i0){a.rampI=rm.i0;a.rampGo=Math.random()<a.rampSkill}if(a.rampGo){to=(rm.o0+rm.o1)/2;fixed=true}}}
  // overtaking: pick the free side of a rider just ahead
  if(a.pass>0){a.pass-=dt;if(!fixed)to=a.passO}else for(const q of racers){if(q===r)continue;const dd=q.prog-r.prog;if(dd>0&&dd<9){const ql=latOf(q);if(Math.abs(ql-lat)<1.9){const side=ql>lat?-1:1,o=ql+side*2.8;a.passO=Math.abs(o)<W-1?o:ql-side*2.8;a.pass=1.2;if(!fixed)to=a.passO;break}}}
  // dodge visible obstacles: residents and traps on the line
  if(Math.random()<a.sight){to=TRACK.aiDodge(r,lat,to);
    for(const t of traps){if(t.state!=='set'||t.owner===r)continue;const ti=nearestXZ(t.mesh.position.x,t.mesh.position.z,r.idx),d=idw(ti-r.idx);if(d>3&&d<55){const n=NL[ti],tl=(t.mesh.position.x-P[ti].x)*n.x+(t.mesh.position.z-P[ti].z)*n.z;if(Math.abs(tl-to)<2.2){to=tl+(to>tl?2.7:-2.7);break}}}}
  to=TRACK.aiLane(r,a,lat,to);
  // traps: drop them on the follower's line
  if((r.item==='oil'||r.item==='mine'||r.item==='fakebox')&&r.roll<=0){for(const q of racers){const dd=r.prog-q.prog;if(q!==r&&dd>3&&dd<26){to=latOf(q);break}}}
  to=Math.max(-W+.8,Math.min(W-.8,to));
  const j=r.idx+16+Math.round(r.spd*.3),tp=at(j,to),e=wrap(Math.atan2(tp.x-r.x,tp.z-r.z)-r.vh);
  let steer=Math.max(-1,Math.min(1,e*2.6+(Math.random()-.5)*.08)),drift=false;
  // Ringkugel: line the bike up on a rider ahead before throwing
  // (only on straighter parts, and never further towards an edge that is already close: aiming used to pin riders to the tunnel wall)
  if(r.item==='gball'&&r.roll<=0&&a.useT<=0&&Math.abs(CURV[idw(r.idx+20)])<1/160){let best=null,bd=1e9;for(const q of racers){if(q===r||q.fin)continue;const dx=q.x-r.x,dz=q.z-r.z,d=Math.hypot(dx,dz);if(d>7&&d<38){const ang=wrap(Math.atan2(dx,dz)-r.h);if(Math.abs(ang)<.45&&d<bd){bd=d;best=ang}}}
    if(best!==null){const s2=Math.max(-1,Math.min(1,steer*.35-best*3.2));if(!(Math.abs(lat)>W-3.5&&s2*lat>0))steer=s2}}
  // close to a wall: steer away from it (steer > 0 is left, lat > 0 is the left side)
  if(Math.abs(lat)>WL[r.idx]-2.6)steer=Math.max(-1,Math.min(1,steer-Math.sign(lat)*.7));
  // drift-turbos in real bends only, in the bend's direction
  const cD=CURV[idw(r.idx+25)];
  a.driftCool-=dt;if(a.drift>0){a.drift-=dt;drift=true;if(a.drift>a.driftLen-.3)steer=-Math.sign(a.dSign)*.7;if(Math.abs(cD)<1/200&&a.drift<a.driftLen-1)a.drift=0}
  else if(a.driftCool<=0&&!a.boxGo&&r.spd>26&&r.stun<=0&&Math.abs(cD)>1/110&&r.ground&&TRACK.aiDrift(r.idx)){a.dSign=Math.sign(cD);a.driftLen=a.drift=2.4+Math.random()*2.6;a.driftCool=2+Math.random()*3.5;drift=true;steer=-a.dSign*.7}
  // mirror beetle on board: after a moment of surprise it is shaken off (hard left, hard right ...), beside an open edge at once
  if(r.invert>0){a.bug=(a.bug||0)+dt;if(a.bug>(EDGE.near(r.idx)?.2:1.3)+a.react){steer=Math.floor(a.bug/.2)%2?1:-1;drift=false}}else a.bug=0;
  // tricks off ramps (landing boost) — not always
  if(r.air&&!r.trick&&r.airT>.06){if(a.trickWait===0)a.trickWait=Math.random()<a.trickSkill?.05+Math.random()*.15:-1;if(a.trickWait>0&&r.airT>a.trickWait){return {steer:0,drift:false,gas:true,trick:true}}}
  if(r.ground)a.trickWait=0;
  // items
  if(r.item&&r.stun<=0){const k=r.item;a.useT-=dt;let use=a.useT<=0;
    if(k==='oil'||k==='mine'||k==='fakebox'){for(const q of racers){const dd=r.prog-q.prog;if(q!==r&&dd>3&&dd<18&&Math.random()<dt*1.2){use=true;break}}}
    const inc=r.inc;
    if(k==='double'&&inc)use=true;if(k==='curse'&&r.place===1)use=false;
    if(k==='hook'){const q=aheadOf(r);use=use&&!!q&&q.prog-r.prog<30&&(!!q.item||a.useT<-5)}
    // Turbo-Kapsel: on a straight, with a free line ahead; in the tunnel wait if the line is blocked
    if((k==='turbo'||k==='turbo3')&&use){const curvy=Math.abs(CURV[idw(r.idx+30)])>1/70;let blocked=false;for(const q of racers){if(q===r)continue;const dd=q.prog-r.prog;if(dd>0&&dd<14&&Math.abs(latOf(q)-lat)<2.2)blocked=true}if((curvy||blocked)&&a.useT>-4)use=false}
    if(k==='hammer'){use=false;if(inc&&PRJ[inc.type].hw>0){if(a.hamFor!==inc.p){a.hamFor=inc.p;const hw=PRJ[inc.type].hw,x=Math.random();a.hamAt=x<.8?.14+Math.random()*(hw+.12)+a.react*.2:x<.9?hw+.45+Math.random()*.3:Math.random()*.05}if(inc.t<=a.hamAt)use=true}}
    if(k==='gball'){const ready=a.useT<=0;use=false;if(ready)for(const q of racers){if(q===r||q.fin)continue;const dx=q.x-r.x,dz=q.z-r.z,d=Math.hypot(dx,dz);if(d>7&&d<34){const ang=Math.abs(wrap(Math.atan2(dx,dz)-r.h));if(ang<.07+Math.random()*.06){use=true;break}}}if(a.useT<-6)use=true}
    if(k==='rball'||k==='beetle')use=use&&!!aheadOf(r);
    if(use)useItem(r)}
  return {steer,drift,gas:true}}
// ---------- one rider's physics (identical values for everyone); called in fixed small steps ----------
// ---------- v16 Kronenwächter: own propeller robot (not one of the twelve). Countdown 3-2-1 above the grid from the race clock,
// then flies off upwards to the side; on a real fall it catches the rider, lifts him and sets him down on the right level,
// facing the way to drive (about 2 s), with a spring-in on landing. A small pool, so several falls at once work. ----------
const GUARD={list:[],cdG:null,catchT:.5};
function mkGuard(){const g=new T.Group(),b=new T.Group();g.add(b);
  const body=add(new T.SphereGeometry(.8,24,16),phys('#f4efe4',{roughness:.35}),b,0,0,0);body.scale.set(1,.86,.95);
  add(new T.TorusGeometry(.8,.09,8,28),fxM.gold,b,0,-.05,0).rotation.x=Math.PI/2;
  add(new T.SphereGeometry(.62,20,12,-1.1,2.2,.7,1.2),mat('#1b2a4a',{roughness:.15,metalness:.3}),b,0,.05,.22,false);
  [-.2,.2].forEach(x=>add(new T.SphereGeometry(.09,10,8),glow('#7ff6ff',2),b,x,.12,.8,false));
  const cr=mkCrownM(1.15);cr.position.set(0,.8,0);b.add(cr);if(MSH.guard){b.children.forEach(o=>o.visible=false);b.add(mshFit('guard',2.1,false))}
  const rot=[];[-1,1].forEach(s=>{add(new T.CylinderGeometry(.06,.06,1,8),fxM.iron,b,s*1.15,.25,0).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.14,.18,.3,12),fxM.iron,b,s*1.7,.35,0);
    const rr=new T.Group();rr.position.set(s*1.7,.55,0);b.add(rr);for(let k=0;k<3;k++){const bl=add(new T.BoxGeometry(1.3,.04,.22),fxM.rotor,rr,0,0,0,false);bl.rotation.y=k*2.094;bl.position.set(Math.cos(k*2.094)*.55,0,-Math.sin(k*2.094)*.55)}rot.push(rr)});
  const claws=[-1,1].map(s=>{const c=add(new T.TorusGeometry(.35,.06,6,14,Math.PI),fxM.gold,b,s*.32,-.85,0);c.rotation.set(0,Math.PI/2,Math.PI);return c});
  const lamps=[];const pan=add(new T.BoxGeometry(1.9,.62,.14),mat('#1b2a4a',{roughness:.5}),b,0,-1.35,0);[-.6,0,.6].forEach(x=>lamps.push(add(new T.SphereGeometry(.2,12,8),new T.MeshStandardMaterial({color:'#3a2020',emissive:'#ff2020',emissiveIntensity:0}),b,x,-1.35,.12,false)));
  [pan,...lamps].forEach(o=>o.visible=false);g.visible=false;S.add(g);return {g,b,rot,claws,lamps,pan,r:null,rel:-1,from:new T.Vector3(),to:new T.Vector3()}}
function guardInit(){if(!GUARD.list.length)for(let k=0;k<3;k++)GUARD.list.push(mkGuard());GUARD.cdG=GUARD.list[0]}
// where the rider is set down: the last safe track point (right level: bridge or road below), a little back, towards the middle
function rsTarget(r){let i=r.safeI??r.idx;if(i>=8)i-=6;
  i=TRACK.rescueIdx(r,i);
  const lat=Math.max(-7,Math.min(7,(r.safeLat??0)*.6));return {i,lat,p:at(i,lat),y:rampH(i,lat)}}
function guardTick(dt,t){if(!GUARD.list.length)return;
  // countdown: hovers over the grid in front of the last rows, numbers on its lamps come from RACE.cd
  const G=GUARD.cdG,gi=GRID[PLAYER_SLOT][0]+14;if(!RACE.wait&&(!RACE.go||RACE.t<2.2)){const g=G.g,base=at(gi,0,4.4),yw=yawAt(gi)+Math.PI;G.r=G.r||'cd';g.scale.setScalar(1.35);
    if(!RACE.go){g.position.set(base.x,base.y+Math.sin(t*2.2)*.15,base.z);g.rotation.y=yw;const c=Math.ceil(RACE.cd),n=c>3?0:4-c;G.lamps.forEach((l,k)=>{l.material.emissiveIntensity=k<n?2.4:0;l.material.emissive.set('#ff2020')})}
    else{const k=Math.min(1,RACE.t/2),e=k*k;g.position.set(base.x+Math.sin(yw-1.2)*e*40,base.y+e*26,base.z+Math.cos(yw-1.2)*e*40);g.rotation.y=yw+e*1.2;G.lamps.forEach(l=>{l.material.emissive.set('#20ff50');l.material.emissiveIntensity=2.4})}
    g.visible=true;G.pan.visible=true;G.lamps.forEach(l=>l.visible=true);G.b.rotation.z=Math.sin(t*1.7)*.06}
  else if(G.r==='cd'){G.r=null;G.g.visible=false;G.g.scale.setScalar(1);G.pan.visible=false;G.lamps.forEach(l=>l.visible=false)}
  for(const q of GUARD.list){q.rot.forEach((rr,k)=>rr.rotation.y+=dt*(k?-38:38));if(!q.r||q.r==='cd')continue;const r=q.r;
    if(r.fall){const ft=r.fallT,hp=v3(r.x+(r.vox||0),r.ey+r.y+2.25,r.z+(r.voz||0));
      if(ft<GUARD.catchT){const k=ft/GUARD.catchT,e=1-(1-k)*(1-k);q.g.position.copy(q.from).lerp(hp,e)}else q.g.position.copy(hp);
      q.g.rotation.y=r.h;q.b.rotation.x=ft<GUARD.catchT?.35:Math.sin(t*6)*.05;q.claws.forEach((c,k)=>c.rotation.z=Math.PI+(ft<GUARD.catchT?.5:0)*(k?1:-1));q.g.visible=true}
    else{if(q.rel<0){q.rel=0;q.to.copy(q.g.position)}q.rel+=dt;const e=q.rel*q.rel;q.g.position.set(q.to.x,q.to.y+e*14,q.to.z);q.b.rotation.x=-.3;if(q.rel>1.3){q.g.visible=false;q.r=null}}}}
function guardCall(r){const q=GUARD.list.find(x=>!x.r)||GUARD.list.find(x=>x.r&&x.r!=='cd'&&!x.r.fall);if(!q)return;q.r=r;q.rel=-1;q.from.set(r.x+Math.sin(r.vh)*12,r.ey+r.y+10,r.z+Math.cos(r.vh)*12);q.g.position.copy(q.from);q.g.visible=true}
// v20.6: how far the vehicle's middle may go to each side here: the drawn wall face minus half its width, and a step up beside
// it (upper rampart line, side of a ramp) counts as a wall for the vehicle's SIDE, not only for its middle
const WLIM=[0,0],stepUp=(i,j,l,y)=>rampH(i,l)>y||rampH(j,l)>y;
function wallLim(r,i,lat){const hw=r.hw||.95,lim=WF[i]-hw;let hi=lim,lo=-lim;
  if(openEdge(i)){WLIM[0]=-EDGE.face-3;WLIM[1]=EDGE.face+3;return WLIM}   // v24.9 open edge: no wall line, the posts are solid (edgePush) and the middle past the post line falls
  const j=idw(i+1),y=r.y+.6; // this and the next point: the nose reaches past the point's border
  if(rampH(i,lat)<=y)for(const s of[1,-1]){const e=lat+s*hw;if(stepUp(i,j,e,y)){let a=lat,b=e;for(let k=0;k<7;k++){const m=(a+b)/2;if(stepUp(i,j,m,y))b=m;else a=m}
    if(s>0)hi=Math.min(hi,a-hw);else lo=Math.max(lo,a+hw)}}
  WLIM[0]=lo;WLIM[1]=hi;return WLIM}
// after a shove from another rider: back inside the walls at once (the bridge's open edge stays open)
function wallKeep(r){if(r.fall||r.fin)return;const i=r.idx=nearest(r);if(openEdge(i)){edgePush(r);return}const p=P[i],n=NL[i],lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z,lo=wallLim(r,i,lat)[0],hi=WLIM[1],t=lat>hi?hi:lat<lo?lo:lat;
  if(t!==lat){r.x+=n.x*(t-lat);r.z+=n.z*(t-lat)}}
function startFall(r){if(r.fall||r.fin)return;
  r.fall=true;r.fallT=0;r.fvx=Math.sin(r.vh)*r.spd;r.fvz=Math.cos(r.vh)*r.spd;r.fside=0;
  // v24.9 over the open edge: it leaves the deck sideways (4-6 m/s outwards, less along the bridge: it tips over the edge, it does not fly into the towers), so it never slides along the posts
  if(openEdge(r.idx)){const n=NL[r.idx],t=TG[r.idx],sd=Math.sign(latOf(r))||1,a=(r.fvx*t.x+r.fvz*t.z)*.6,l=sd*Math.max(4,Math.min(6,sd*(r.fvx*n.x+r.fvz*n.z)));r.fvx=t.x*a+n.x*l;r.fvz=t.z*a+n.z*l;r.fside=sd}r.ground=false;r.air=false;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;r.cap=0;r.invert=0;r.falls=(r.falls||0)+1;r.resc=null;guardCall(r);
  if(r.me){flash('Absturz!','#ff9a7a');if(window.__fallLog)window.__fallLog.push(['fall',RACE.t,r.idx])}}
function respawn(r){if(!r.fall)return;const tg=r.resc||rsTarget(r),i=tg.i,lat=tg.lat,p=tg.p;r.resc=null;
  Object.assign(r,{fall:false,fallT:0,x:p.x,z:p.z,idx:i,ey:EL[i],y:rampH(i,lat),vy:0,ground:true,air:false,slip:0,yr:0,steer:0,spd:6,dDir:0,dT:0,pick:false,stun:0,spinA:0,recover:1.6,pLat:undefined,rampV:0,trick:false,prevDrift:true,land:.22,landK:.11});
  r.fside=0;r.vh=r.h=yawAt(i);r.respawns=(r.respawns||0)+1;if(r.me||dist2(r,st)<900)sfx('land');if(r.me){flash('Zurück auf der Strecke!','#9ff3ff');if(window.__fallLog)window.__fallLog.push(['respawn',RACE.t,i,+lat.toFixed(2)])}}
// v24.9: solid things at an open edge (EDGE.obs of the track: posts, parapet ends, towers). The vehicle is two circles
// (nose and tail, CONT) against boxes (and round towers) in track coordinates. It is pushed out along the nearest face in small steps (no snap); the part
// of the motion into the face is taken away: while driving the travel direction turns along it (like the wall), while falling the
// fall velocity loses that part. Returns true when it touched something.
function edgePush(r){const i=r.idx;if(!EDGE.near(i))return false;
  const p=P[i],n=NL[i],t=TG[i],dx=r.x-p.x,dz=r.z-p.z,sK=dx*t.x+dz*t.z,lat=dx*n.x+dz*n.z,hx=Math.sin(r.h),hz=Math.cos(r.h),fa=hx*t.x+hz*t.z,fl=hx*n.x+hz*n.z;
  let ps=0,pl=0,hit=false,fw=0,bw=0,lq=0,sg=0;
  for(const o of EDGE.obs){const sd=L[o.i]+(o.ds||0)-L[i];if(Math.abs(sd)>(o.cr?o.cr+3:14)||r.y+1.3<o.y0||r.y>o.y1)continue;
    for(const c of[-1,1]){const cs=sK+ps+c*CONT.o*fa-sd,cl=lat+pl+c*CONT.o*fl;let es,el,d;
      if(o.cr){const b=cl-o.o,dd=Math.hypot(cs,b)||1e-4;es=cs/dd;el=b/dd;d=dd-o.cr}   // round tower: distance to its wall
      else{const qs=Math.max(-o.hs,Math.min(o.hs,cs)),ql=Math.max(o.o-o.hl,Math.min(o.o+o.hl,cl));es=cs-qs;el=cl-ql;d=Math.hypot(es,el);
        if(d<1e-4){es=0;el=Math.abs(o.o)>Math.abs(cl)?-Math.sign(o.o):Math.sign(o.o)}else{es/=d;el/=d}}   // middle inside a box: out to the nearer side
      if(d>=CONT.r)continue;
      const k=CONT.r-d;ps+=es*k;pl+=el*k;hit=true;if(es>.3)fw=1;if(es<-.3)bw=1;
      if(!o.cr){const g=Math.sign(o.o),ao=Math.max(0,Math.abs(cs)-o.hs);lq=Math.max(lq,g*cl-(Math.abs(o.o)-o.hl-Math.sqrt(Math.max(0,CONT.r*CONT.r-ao*ao))));sg=g}}}
  if(!hit)return false;
  if(fw&&bw&&sg){ps=0;pl=-sg*lq}   // wedged between two posts (the gap is shorter than the vehicle): out sideways onto the deck
  const L2=Math.hypot(ps,pl),ns=ps/L2,nl=pl/L2,wx=t.x*ns+n.x*nl,wz=t.z*ns+n.z*nl;const px=t.x*ps+n.x*pl,pz=t.z*ps+n.z*pl;r.x+=px;r.z+=pz;r.postHit=1;
  if(!r.fall){r.vox=(r.vox||0)-px;r.voz=(r.voz||0)-pz}   // the drawn vehicle glides out (like a contact push), no snap
  if(r.fall){const vn=r.fvx*wx+r.fvz*wz;if(vn<0){r.fvx-=vn*wx;r.fvz-=vn*wz}return true}
  const vx=Math.sin(r.vh),vz=Math.cos(r.vh),vn=vx*wx+vz*wz;
  if(vn<0){// along the face (the side nearer to the way it was going; head-on: the way of the track), turned off it a little like the wall
    let tx=vx-vn*wx,tz=vz-vn*wz;const tl=Math.hypot(tx,tz);if(tl<.2){const sg=Math.sign(t.x*-wz+t.z*wx)||1;tx=-wz*sg;tz=wx*sg}else{tx/=tl;tz/=tl}
    const dfl=Math.min(WAND.abprall,Math.asin(Math.min(1,-vn))*.2),nx=tx*Math.cos(dfl)+wx*Math.sin(dfl),nz=tz*Math.cos(dfl)+wz*Math.sin(dfl),dv=wrap(Math.atan2(nx,nz)-r.vh);r.vh+=dv;r.h+=dv;r.voh=(r.voh||0)-dv*.85;
    if(r.hit<=0){const loss=Math.min(.45,WAND.verlust+WAND.verlustWinkel*-vn);r.spd*=1-loss;r.hit=.3;r.wallHit=(r.wallHit||0)+1;if(loss>.1&&r.me)sfx('bump')}}
  return true}
function drive(r,dt,c){let sIn=c.steer,drift=c.drift,gas=c.gas;const rs=statsOf(r);let mulTop=rs.tempo;const hadBoost=r.boost>0;
  if(r.fall){r.fallT+=dt;
    if(r.fallT<GUARD.catchT){r.x+=r.fvx*dt;r.z+=r.fvz*dt;
      if(r.fside){// v24.9 off the open edge: along the bridge it slows fast, sideways only a little; it stays on the deck (tipping over
        // its side) until its middle is clear of the deck's outer face, then drops; posts and towers stay solid
        r.idx=nearest(r);const n=NL[r.idx],l=r.fvx*n.x+r.fvz*n.z,ax=r.fvx-n.x*l,az=r.fvz-n.z*l,kl=1-dt*2,ka=1-dt*5;r.fvx=ax*ka+n.x*l*kl;r.fvz=az*ka+n.z*l*kl;
        edgePush(r);const fl=Math.abs(Math.sin(r.h)*n.x+Math.cos(r.h)*n.z),inR=(CONT.o+CONT.r)*fl+(r.hw||.95)*Math.sqrt(1-fl*fl);   // how far the body reaches back towards the deck
        r.vy-=FAHR.schwerkraft*dt;r.y+=r.vy*dt;if(Math.abs(latOf(r))-inR<EDGE.face&&r.y>-.3&&r.y<0){r.vy=0;r.y=0}else if(r.y<0)r.spinA+=dt*4}
      else{r.vy-=FAHR.schwerkraft*dt;r.y+=r.vy*dt;r.fvx*=1-dt*5;r.fvz*=1-dt*5;r.spinA+=dt*4}}
    else{if(!r.resc){const tg=rsTarget(r);r.resc=Object.assign(tg,{x0:r.x,z0:r.z,y0:r.ey+r.y,h0:r.h+r.spinA,h1:yawAt(tg.i)});r.spinA=0}
      const q=r.resc,k=Math.min(1,(r.fallT-GUARD.catchT)/(RESPAWN_T-GUARD.catchT)),e0=Math.max(0,Math.min(1,(k-.3)/.7)),e=e0*e0*(3-2*e0),gy=EL[q.i]+q.y,lift=Math.sin(Math.min(1,k*3.3)*Math.PI*.5)*(Math.max(q.y0,gy)+(r.fside?5.2:3.2)-q.y0);   // v24.7: first up (clear of parapets and towers), then across to the rescue point; v24.9 off the open edge higher, over the lanterns
      r.x=q.x0+(q.p.x-q.x0)*e;r.z=q.z0+(q.p.z-q.z0)*e;r.y=(k<.8?q.y0+lift:(q.y0+lift)+((gy+.05)-(q.y0+lift))*((k-.8)/.2))-r.ey;r.h=r.vh=q.h0+wrap(q.h1-q.h0)*e;r.vy=0}if(!r.fin){r.lapT+=dt;r.tot+=dt}if(r.fallT>=RESPAWN_T)respawn(r);return}
  if(r.stun>0){r.stun-=dt;sIn=0;drift=false;gas=false;const ty=r.stunType;
    if(ty==='slip'){r.spinA+=dt*13;r.spd=Math.max(9,r.spd-26*dt);const n=NL[r.idx];r.x+=n.x*r.slideDir*3.2*dt;r.z+=n.z*r.slideDir*3.2*dt}
    else if(ty==='mine'||ty==='drone'){r.spd=Math.max(.8,r.spd-95*dt);r.spinA+=dt*9}
    else if(ty==='zap')r.spd=Math.max(MAX*.35,r.spd-55*dt);
    else if(ty==='tumble'){r.spd=Math.max(MAX*.5,r.spd-45*dt);r.spinA+=dt*9}
    else if(ty==='ball'){r.spd=Math.max(MAX*.3,r.spd-70*dt);r.spinA+=dt*11}
    if(r.stun<=0){r.recover=1.2;r.spinA=0}}
  else if(r.recover>0)r.recover-=dt;
  if(r.hitProt>0)r.hitProt-=dt;
  // v16 item states: protection timers, curse (heavier, -8 %), hourglass (-25 %), mirror beetle (steering swapped; three hard
  // steering changes shake it off), horn push (glides sideways), rain (everyone but the caster has less grip)
  if(r.decoy>0)r.decoy-=dt;
  if(r.curse>0){r.curse-=dt;mulTop*=.92}
  if(r.invert>0){r.invert-=dt;const s=Math.abs(sIn)>.6?Math.sign(sIn):0;if(s&&s!==r.invS){r.invS=s;if(++r.invN>=4){r.invert=0;if(r.me)flash('Käfer abgeschüttelt!','#9ff3e0')}}sIn=-sIn}
  if(r.cap>0){r.cap-=dt;mulTop*=1.65;drift=false;gas=true;const tp=at(r.idx+30,0);sIn=Math.max(-1,Math.min(1,wrap(Math.atan2(tp.x-r.x,tp.z-r.z)-r.vh)*3));r.boost=Math.max(r.boost,.05);r.bMul=1;
    if(r.cap<=0){r.capBlend=.6;r.boost=.6;r.bMul=1.15;r.vh=yawAt(r.idx);r.slip=0;r.yr=0;r.model.B.visible=true;if(r.comet)r.comet.visible=false;r.hitBy.clear()}}
  else if(r.capBlend>0){r.capBlend-=dt;const tp=at(r.idx+30,latOf(r)),auto=Math.max(-1,Math.min(1,wrap(Math.atan2(tp.x-r.x,tp.z-r.z)-r.vh)*3)),k=Math.max(0,r.capBlend/.6);sIn=auto*k+sIn*(1-k)}
  if(r.fin){const j=(r.idx+16)%N,e=wrap(Math.atan2(P[j].x-r.x,P[j].z-r.z)-r.vh);sIn=Math.max(-1,Math.min(1,e*3));drift=false;gas=true}
  else{r.lapT+=dt;r.tot+=dt}
  r.gas=gas;
  // input to the wheels: turning in ~40 ms, back to the middle a little softer (v23); a reversal counts as turning in
  r.steer+=(sIn-r.steer)*ek(Math.abs(sIn)<Math.abs(r.steer)&&sIn*r.steer>=0?FAHR.lenkZurueck:FAHR.lenkGlaett,dt);
  r.idx=nearest(r);let p=P[r.idx],n=NL[r.idx];r.ey=EL[r.idx];
  let lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z;
  if(drift&&!r.prevDrift&&r.ground&&r.spd>8&&!nearLip(r)){r.vy=FAHR.hop;r.ground=false;r.air=false;r.dDir=0;r.dT=0;r.pick=true;r.pickT=0;r.pickA=0}
  // trick: a fresh drift tap or a small phone flick in the take-off window; one per jump
  if(c.trick||(drift&&!r.prevDrift))r.trickBuf=.22;else if(r.trickBuf>0)r.trickBuf-=dt;
  if(r.trickBuf>0&&r.air&&!r.trick&&r.airT<.6){r.trick=true;r.trickT=0;r.trickBuf=0;if(r.me)sfx('swing')}
  if(r.pick){if(!drift)r.pick=false;else{r.pickA=(r.pickA||0)+dt;if(r.ground)r.pickT+=dt;if(Math.abs(r.steer)>.25&&r.spd>8&&r.pickA>.07){r.dDir=Math.sign(r.steer);r.dk=null;r.pick=false;r.lvlPrev=0;r.pickA=0}else if(r.pickT>.28){r.pick=false;r.pickA=0}}}
  const lvl=r.dT>=LV[2]?3:r.dT>=LV[1]?2:r.dT>=LV[0]?1:0;r.lvl=r.dDir?lvl:0;
  if(r.dDir&&lvl>r.lvlPrev){if(r.me)beep([0,660,880,1175][lvl],.12,.05);r.lvlPrev=lvl}
  if(r.dDir&&(!drift||r.spd<6)){if(lvl&&!drift){const b=BOOST[lvl-1];r.boost=Math.max(r.boost,b[0]*rs.mini);r.bMul=b[1];r.bPush=b[2];r.bSoft=false;r.bCol=LVC[lvl-1];r.kick=Math.max(r.kick||0,.2+lvl*.06);if(r.me||dist2(r,st)<900){const hx=Math.sin(r.h),hz=Math.cos(r.h);for(let k=0;k<6+lvl*3;k++)emit(v3(r.x-hx*1.2,r.ey+r.y+.4,r.z-hz*1.2),k%3?LVC[lvl-1]:'#ffffff',v3(-hx*(4+Math.random()*5)+(Math.random()-.5)*4,1+Math.random()*3,-hz*(4+Math.random()*5)+(Math.random()-.5)*4),.35,.7,4,true)}if(r.me){flash(LVN[lvl-1]+' Drift-Turbo!',LVC[lvl-1]);sfx('turbo','d'+lvl)}}r.dDir=0;r.dT=0;r.ndT=FAHR.nachDriftZeit}
  if(!r.dDir)r.dT=0;if(r.ndT>0)r.ndT-=dt;
  r.prevDrift=drift;
  // boost pads
  if(r.padT>0)r.padT-=dt;else if(r.ground)for(const pd of SEC.pads){const d=idw(r.idx-pd.i+5);if(d<10&&Math.abs(lat-pd.o)<(pd.w||3.2)/2+.3&&Math.abs(r.y-rampH(pd.i,pd.o))<.5){if(r.boost<=.42){r.boost=.42;r.bMul=1.2;r.bSoft=true}r.bCol='#ff9a2f';r.padT=.6;r.kick=.15;if(r.me)sfx('pad');break}}
  // v15.1 grass: only where grass really lies (beside the road on the ground, not on the rampart, the bridges or in the tunnel);
  // the outer wheels touch it first, so the slowdown blends in over 1.6 m instead of starting at a hard line
  const gk=GRASS[r.idx]&&r.ground&&r.y<TRACK.floor(r.idx,lat)+.05?Math.max(0,Math.min(1,(Math.abs(lat)-(W+KB-1))/FAHR.grasRand)):0,onGrass=gk>.5;r.grass=onGrass;r.gk=gk;
  const su=surfOf(r,gk,rs),m=rs.gewicht;
  const top=r.fin?20:Math.max(MAX*(r.boost>0?r.bMul:1),r.gems>=GEM.max?MAX*GEM.bonus:0)*mulTop*(r.boost<=0&&r.cap<=0?(1-FAHR.gras*gk*(2-rs.traktion))*su.tempo:1)*(r.dDir&&r.cap<=0?1-FAHR.driftTempo*(.3+.7*(r.kn||0)):1);
  if(r.boost>0){r.boost-=dt;if(r.spd<top*.97)r.spd+=(top*.97-r.spd)*ek(r.bSoft?6:r.bPush||16,dt);if(r.boost<=0){r.bSoft=false;r.bPush=0}}
  // v19 arcade speed: a strong push from standstill that fades softly into the top speed (no hard edge), gentle coasting, a real brake
  if(c.brake&&!r.dDir&&!r.fin)r.spd=Math.max(0,r.spd-FAHR.bremse*su.laengs*dt);
  else if(gas||r.dDir){if(r.spd<top){const x=1-r.spd/top;r.spd=Math.min(top,r.spd+(FAHR.antritt*rs.antritt*x+FAHR.antrittRest*Math.sqrt(x))*su.laengs*(r.air?FAHR.luftSchub:1)*dt)}else r.spd=Math.max(top,r.spd-(gk>0?FAHR.grasBremse:FAHR.ueberTempo)*dt)}
  else r.spd=Math.max(0,r.spd-FAHR.ausrollen*dt);
  if(!r.dDir&&r.ground&&r.cap<=0)r.spd=Math.max(0,r.spd-FAHR.kurvenBremse*r.steer*r.steer*Math.min(1,r.spd/MAX)*dt); // v19.1 grip turns cost a little
  // v23 steering and grip. Two angles: the path (r.vh, where the vehicle really goes) and the body (r.h = r.vh + r.slip).
  // The stick sets a yaw rate (r.yr, with inertia: lenkFolgt, a little slower for heavy riders). Normal driving: the BODY turns,
  // the path follows it with the side grip of the surface (gsl = grip lag, asphalt 30/s ≈ 3° at full lock, ice 4/s = real slide).
  // Drift: the path follows the drift radius, the body is set at the drift angle (dsl). After a drift the leftover angle
  // straightens out (driftErholung) and a share of it goes into the path (driftAusgang).
  if(r.slip===0){r.dsl=0;r.gsl=0}   // a reset from outside (respawn, capsule, moat)
  const sf=Math.min(1,r.spd/8),wk=(GEWICHT.ref/m)**GEWICHT.lenk;let tr,slipT=0;
  if(r.dDir){const same=r.steer*r.dDir;
    // the stick sets the radius continuously: into the bend = tighter, neutral = medium arc, against = long wide arc; the base direction stays
    // v13: the radius follows the stick linearly in curvature (1/R), so a small thumb movement always does a little: tight 36 m, neutral 80 m, wide 220 m
    const kc=same>=0?1/DR.mid+(1/DR.tight-1/DR.mid)*same:1/DR.mid+(1/DR.mid-1/DR.wide)*same;
    tr=r.dDir*Math.min(2.6,Math.max(r.spd,7)*kc)*sf*(.5+.5*su.drift);slipT=r.dDir*(FAHR.driftWinkel+FAHR.driftWinkelLenk*same);
    // counter-steer is felt at once: while the stick moves, the travel direction shifts a little with it (out when opening, in when closing); the radius then does the rest
    {const dkP=r.dk??same;r.dk=dkP+(same-dkP)*ek(13,dt);r.vh+=r.dDir*(r.dk-dkP)*DR.kick*sf}
    // v23 charge (units, see LADUNG): follows the curve actually driven (yaw rate per speed = 1/radius) and the speed; from the
    // hop on (not in a ramp jump), never while scraping a wall, and nothing extra past the last level
    if(!r.air){const k=Math.abs(r.yr)/Math.max(r.spd,1),kn=Math.max(0,Math.min(1,(k-1/250)/(1/DR.tight-1/250))),vf=Math.max(0,Math.min(1,(r.spd-LADUNG.tempoMin)/(LADUNG.tempoVoll-LADUNG.tempoMin)));r.kn=kn;
      r.dT=Math.min(LV[2]+1,r.dT+dt*60*vf*(LADUNG.proBild[0]+(LADUNG.proBild[1]-LADUNG.proBild[0])*kn)*(1+(rs.mini-1)*LADUNG.miniAnteil)*(r.hit>0?0:1))}}
  else tr=r.steer*FAHR.lenkKraft*rs.lenk*sf*(1-FAHR.lenkTempo*Math.min(r.cap>0?1:FAHR.lenkTempoMax,r.spd/MAX))*(r.cap>0?1.9:1)*su.lenk*(r.air?FAHR.luftLenk:1); // Turbo-Kapsel: its autopilot may turn harder (at 60 m/s it could not follow the rampart S and touched the wall)
  r.yr+=(tr-r.yr)*ek((r.dDir?FAHR.driftFolgt:FAHR.lenkFolgt)*wk,dt);
  if(r.dDir){if(r.gsl){r.dsl=(r.dsl||0)+r.gsl;r.gsl=0}
    r.vh+=r.yr*dt;r.dsl=(r.dsl||0)+(slipT-(r.dsl||0))*ek(FAHR.driftRutschFolgt*su.drift,dt)}
  else{if(r.dsl){const d=r.dsl*ek(FAHR.driftErholung,dt);r.dsl-=d;r.vh+=d*FAHR.driftAusgang;if(Math.abs(r.dsl)<1e-4)r.dsl=0}
    const g=(r.gsl||0)+r.yr*dt,tk=g*ek(su.seite*(r.ndT>0?FAHR.nachDriftGrip:1),dt);r.vh+=tk;r.gsl=Math.max(-FAHR.maxRutsch,Math.min(FAHR.maxRutsch,g-tk))}
  r.slip=(r.dsl||0)+(r.gsl||0);
  r.h=r.vh+r.slip;
  // v15.1: the player is never steered by the track. The heading pull near the edge and the drift glide limit below were an
  // invisible wall at the asphalt edge; they now only help the AI and the autopilots (Turbo-Kapsel, after the finish line).
  // The wall itself starts where it is drawn: lim = visible face minus half the vehicle's width.
  let th=Math.atan2(TG[r.idx].x,TG[r.idx].z),lim=WF[r.idx]-(r.hw||.95);const dirE=wrap(th-r.vh);
  if((!r.me||r.cap>0||r.capBlend>0||r.fin)&&Math.abs(dirE)<Math.PI/2){const side=Math.sign(lat)||1,latV=Math.sin(r.vh)*n.x+Math.cos(r.vh)*n.z,dist=lim-Math.abs(lat);
    if(side*latV>0&&dist<6){const k=Math.pow(1-Math.max(0,dist)/6,2)*(r.dDir?5:3.5);r.vh+=dirE*ek(k,dt);}

      // drifting at a shallow angle towards a wall: the closer, the less sideways speed is left, so a long wide drift runs along the edge instead of into it
      if(side*latV>0&&r.dDir&&Math.abs(dirE)<.5&&Math.abs(lat)<W+KB*.5){const out=side*Math.sin(wrap(r.vh-th))*r.spd,mx=Math.max(0,Math.min(dist-1.1,W+KB*.5-.5-Math.abs(lat)))*2.2;if(out>mx){const a=Math.asin(Math.min(1,mx/Math.max(r.spd,1)));r.vh=th+side*a}}}
  const fx=Math.sin(r.vh),fz=Math.cos(r.vh);
  r.x+=fx*r.spd*dt;r.z+=fz*r.spd*dt;
  // v20.6: the wall is checked at the point we moved to (in bends and where the road narrows the old point let the side through)
  {const ni=nearest(r);if(ni!==r.idx){r.idx=ni;p=P[ni];n=NL[ni];r.ey=EL[ni];th=Math.atan2(TG[ni].x,TG[ni].z);lim=WF[ni]-(r.hw||.95)}}
  lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z;
  if(edgePush(r))lat=(r.x-p.x)*n.x+(r.z-p.z)*n.z;   // v24.9 posts, parapet ends and bell towers at the open edge are solid
  const lo=wallLim(r,r.idx,lat)[0],hi=WLIM[1];
  if(openEdge(r.idx)&&Math.abs(lat)>EDGE.post&&(r.y<.5||Math.abs(lat)>EDGE.face)){startFall(r);return}   // v24.9: falls when its middle passes the post line (between two posts; in the air: once past the deck), not when its side touches the kerb
  if(Math.abs(lat)>(openEdge(r.idx)?EDGE.face+3:lim+3)||!isFinite(r.x+r.z)){r.safeI=r.safeI??r.idx;const v=r.spd;startFall(r);respawn(r);r.spd=Math.max(r.spd,Math.min(v*.5,20));return} // v20.6 safety net: anything outside the world is put back on the track at once (no fall)
  if(lat>hi||lat<lo){const sd=lat>hi?1:-1,cc=(sd>0?hi:lo)-lat;r.x+=n.x*cc;r.z+=n.z*cc;
    // v15.1 wall contact: the travel direction turns along the wall with a small bounce away (the shown body follows within
    // ~0.1 s, so nothing snaps); speed loss grows with the angle of the hit; the player can steer away at once
    const lv=Math.sin(r.vh-th); // sideways part of the travel direction (+ = left); into the wall when it points to the wall's side
    if(lv*sd>0){const a=Math.asin(Math.min(1,Math.abs(lv))),dfl=Math.min(WAND.abprall,a*.2)*(GEWICHT.ref/m)**GEWICHT.wand,nv=Math.cos(r.vh-th)>=0?th-sd*dfl:th+Math.PI+sd*dfl,dv=wrap(nv-r.vh);r.vh+=dv;r.h+=dv;r.voh=(r.voh||0)-dv*.85;if(r.yr*Math.cos(r.vh-th)*sd>0)r.yr*=.5;
      if(r.hit<=0){const sa=Math.sin(Math.min(a,1.2)),loss=r.dDir?Math.min(.3,WAND.driftVerlust+WAND.driftWinkel*sa):Math.min(.45,WAND.verlust+WAND.verlustWinkel*sa);r.spd*=1-loss;r.hit=.3;r.wallHit=(r.wallHit||0)+1;if(loss>.06)bandeHit(r.x,r.z,Math.min(1,loss*4));
        if(loss>.1&&r.sparkCd<=RACE.t&&(r.me||dist2(r,st)<900)){r.sparkCd=RACE.t+.45;if(r.me)sfx('bump');for(let k=0;k<6;k++)emit(v3(r.x+n.x*sd*(r.hw||.95),r.ey+.7,r.z+n.z*sd*(r.hw||.95)),'#ffe9a0',v3((Math.random()-.5)*8,3+Math.random()*3,(Math.random()-.5)*8),.4,1)}}
      else r.spd=Math.max(0,r.spd-WAND.schleifen*dt)}}  // scraping along it costs a little more
  // a step up you can't drive onto is a wall (side of the upper line, far face of the gap)
  let fl=rampH(r.idx,lat);if(r.pLat===undefined){r.pLat=lat;r.px=r.x;r.pz=r.z;r.pIdx=r.idx}
  if(fl-r.y>.6){const flL=rampH(r.idx,r.pLat);
    if(flL-r.y<=.6){const cc=r.pLat-lat;r.x+=n.x*cc;r.z+=n.z*cc;lat=r.pLat;r.vh+=wrap(th-r.vh)*.2;fl=flL;if(r.hit<=0){r.spd*=.94;r.hit=.25}}
    else{r.x=r.px-fx*.45;r.z=r.pz-fz*.45;lat=r.pLat;fl=Math.min(rampH(r.pIdx,lat),rampH(idw(r.pIdx-2),lat));if(fl-r.y>.6)fl=-9;r.spd*=.25;r.boost=0}}
  r.hit-=dt;
  if(r.y<-1.6&&TRACK.deepGap(r.idx)){startFall(r);return}   // over a gap without a bottom: the guard comes
  // dropped into a gap: back onto the road behind it, facing the right way
  if(r.ground&&r.y<-1){r.pitT=(r.pitT||0)+dt;if(r.pitT>.3){const back=TRACK.gapBack(r);if(!back){startFall(r);return}const {i,o,h,say}=back,pp=at(i,o);r.x=pp.x;r.z=pp.z;r.idx=i;r.y=h;r.vh=r.h=yawAt(i);r.slip=0;r.yr=0;r.spd=Math.max(16,r.spd*.4);r.dDir=0;r.dT=0;r.pick=false;r.pitT=0;r.recover=.8;lat=o;fl=h;r.vy=0;if(r.me){flash(say,'#9ff3ff');sfx('splat')}}}else r.pitT=0
  r.px=r.x;r.pz=r.z;r.pIdx=r.idx;r.pLat=lat;
  if(r.ground&&r.stun<=0&&Math.abs(lat)<W+KB-.5&&!inGap(r.idx,lat)&&r.y>-.5){r.safeI=r.idx;r.safeLat=lat}
  // vertical: ramps launch, hops and tricks land; heights are above the local road surface
  if(!r.ground){r.vy-=FAHR.schwerkraft*TRACK.gravity(r)*dt;r.y+=r.vy*dt;r.airT+=dt;
    if(r.y<=fl&&r.vy<=0){const hard=Math.min(1,-r.vy/9);r.y=fl;r.vy=0;r.ground=true;r.land=.16+.12*hard;r.landK=(.05+.09*hard)*(m/GEWICHT.ref)**GEWICHT.lande;if(r.air){if(r.me&&r.airT>.2)sfx('land');if(r.airT>.3&&(r.me||dist2(r,st)<900))landDust(r,hard);if(r.trick){if(r.boost<=.6){r.boost=.6;r.bMul=1.24;r.bSoft=true}r.bCol='#7ff6ff';r.kick=.25;if(r.me)sfx('turbo','land');if(r.me)flash('Landeboost!','#7ff6ff')}}r.air=false;r.trick=false}}
  else{// climb rate over the last rise of the floor: the floor rises in small steps per track point, so the rate of a single
    // physics step is either double or zero depending on where the step falls; measured this way every jump launches the same
    if(fl>=r.y-.02){const dy=fl-r.y;r.rampA=(r.rampA||0)+dt;if(dy>.002){r.rampV=dy/Math.max(r.rampA,1e-4);r.rampA=0}else if(r.rampA>.09)r.rampV=0;r.y=fl}else if(r.y-fl>.12&&(r.rampV>1||r.y-fl>FAHR.kleben||nearLip(r))){r.ground=false;r.air=true;r.airT=0;r.trick=false;r.vy=r.rampV>1?Math.min(9,r.rampV*.95+1.4):0;r.rampV=0}else r.y=fl}
  const pr=r.idx/N;if(pr>.4&&pr<.6)r.cp=true;
  if(!r.fin&&r.prevPr>.85&&pr<.15&&r.cp){r.laps.push(r.lapT);r.cp=false;r.lapT=0;if(r.lap>=LAPS)finish(r);else{r.lap++;if(r.me){lapBanner(r.lap);beep(r.lap>=LAPS?1320:990,.2)}}}
  if(r.prevPr<.15&&pr>.85)r.cp=false;
  if(r.me&&!RACE.fw&&r.lap===LAPS&&r.cp&&!r.fin&&r.idx>=FW.at[0]&&r.idx<FW.at[1]){RACE.fw=true;FW.fire()}   // v18: the fireworks of the track, once per race
  r.prevPr=pr;
  const near=r.me||dist2(r,st)<1600;
  // v16 drift charge: sparks come off the rear wheel contact (both rear wheels on cars, one on bikes), more and bigger as the
  // charge rises inside each level; Zapp's are electric (cyan-white). The release burst sits on the same frame as the push.
  if(r.dDir&&r.ground&&near&&(r.me||Math.random()<.35)){const hv=r.hv??r.h,hx=Math.sin(hv),hz=Math.cos(hv),sk=SKINS[r.name]||{},car=!!sk.car,el=r.name==='Zapp',rr=car?1.25:1.05,ch=Math.min(1,r.dT/LV[2]),nx=hz,nz=-hx,ws=car?[-.78,.78]:[0];
    for(const o of ws){const wx=r.x-hx*rr+nx*o*(r.hw||.95),wz=r.z-hz*rr+nz*o*(r.hw||.95);for(let k=0;k<(r.me?1+Math.round(ch*2):1);k++){const fm=r.spd*OPT.funkenMit-3;tmpV.set(fx*fm+(Math.random()-.5)*5,2+Math.random()*3*(.6+ch),fz*fm+(Math.random()-.5)*5);emit(v3(wx+(Math.random()-.5)*.3,r.ey+r.y+.12,wz),el&&Math.random()<.5?'#e8fbff':lvl?LVC[lvl-1]:'#fff7d0',tmpV,.28+ch*.12,(lvl?1+lvl*.22:.55)*(.8+ch*.4))}
      if(r.me&&lvl&&Math.random()<.35)emit(v3(wx,r.ey+r.y+.2,wz),el?'#bff6ff':LVC[lvl-1],v3(0,.4,0),.12,1.4+ch*1.2,0,true)}
    if(r.me&&!lvl&&Math.random()<.5)emit(v3(r.x-Math.sin(r.h)*1.1,r.ey+.3,r.z-Math.cos(r.h)*1.1),'#eef2f6',v3(fx*(r.spd*OPT.funkenMit-2)+(Math.random()-.5)*2,1+Math.random(),fz*(r.spd*OPT.funkenMit-2)+(Math.random()-.5)*2),.45,OPT.rauch*(1+Math.random()*.6),-1,false)}
  if(gk>.3&&r.ground&&r.spd>8&&(r.me?Math.random()<.2:near&&Math.random()<.03))emit(v3(r.x-fx*1.4+(Math.random()-.5),r.ey+.3,r.z-fz*1.4+(Math.random()-.5)),'#c8b48a',v3(-fx*2+(Math.random()-.5)*2,1+Math.random(),-fz*2+(Math.random()-.5)*2),.8,1.2+Math.random()*.6,-1,false); // v19 dust off the road
  if(onGrass&&r.me&&r.spd>12&&Math.random()<.5)emit(v3(r.x-fx*1.2,r.ey+.2,r.z-fz*1.2),Math.random()<.5?'#8fd14a':'#5f9e2e',v3((Math.random()-.5)*3,2+Math.random()*2,(Math.random()-.5)*3),.5,.5,9,false);
  if(!hadBoost&&r.boost>0)r.boostEdge=true}

const massOf=r=>statsOf(r).gewicht;   // v23: rider × vehicle × tyres (config/fahrwerte.js)
// v23 the ground under a rider: asphalt, wet (rain item, not for its caster), dirt (grass, blended in over the edge) or a test override;
// the rider's traction softens everything that is worse than asphalt. One scratch object per rider, no garbage per step.
function surfOf(r,gk,rs){const o=r.su||(r.su={}),A=UNTERGRUND.asphalt,B=UNTERGRUND[r.testSurf||(RACE.rain>0&&RACE.rainBy!==r?'nass':'asphalt')],E=UNTERGRUND.erde,t=2-rs.traktion;
  for(const k in A){const b=B[k]+(E[k]-B[k])*gk;o[k]=A[k]+(b-A[k])*Math.max(0,t)}return o}
function playerCtl(){const sIn=inp.steer||((keys.ArrowLeft||keys.KeyA)?1:0)-((keys.ArrowRight||keys.KeyD)?1:0), drift=!!(inp.drift||keys.Space||keys.ShiftLeft||keys.KeyX), brake=!!(keys.ArrowDown||keys.KeyS||inp.brake),gas=!brake&&!!(inp.gas||drift||keys.ArrowUp||keys.KeyW||(AUTOGAS&&RACE.go));const trick=inp.trick;inp.trick=false;return{steer:sIn,drift,gas,brake,trick}}
const order=racers.map((_,i)=>i);
// incoming homing projectiles per rider: the one that arrives first, with exact time to impact
function incoming(){for(const r of racers)r.inc=null;
  for(const d of drones)if(d.phase==='final'){const r=d.target;if(!r.inc||d.t<r.inc.t)r.inc={type:'drone',t:d.t,p:d}}
  for(const b of balls)if(b.type==='rball'&&b.phase==='final'){const r=b.target;if(!r.inc||b.t<r.inc.t)r.inc={type:'rball',t:b.t,p:b}}
  for(const o of X16){if(o.phase!=='final')continue;const tt=o.k==='beetle'?o.ft:o.left??PRJ[o.k].fin;const r=o.target;if(tt>0&&(!r.inc||tt<r.inc.t))r.inc={type:o.k,t:tt,p:o}}}
const ek=(k,dt)=>1-Math.exp(-k*dt);   // exact share of a smooth approach at rate k in dt (frame-rate independent)
const PHYS={h:1/120,acc:0,a:1,max:12};
// drawing between the last two physics steps (only position and heading; everything else is drawn as it is)
function physLerp(on){const a=PHYS.a;if(a>=1)return;for(const r of racers){if(r.ix===undefined||r.fall)continue;
  if(on){if((r.x-r.ix)**2+(r.z-r.iz)**2>25){r.lerp=false;continue}r.lerp=true;r.sx=r.x;r.sz=r.z;r.sy=r.y;r.sh=r.h;r.svh=r.vh;
    r.x=r.ix+(r.x-r.ix)*a;r.z=r.iz+(r.z-r.iz)*a;r.y=r.iy+(r.y-r.iy)*a;r.h=r.ih+wrap(r.h-r.ih)*a;r.vh=r.ivh+wrap(r.vh-r.ivh)*a}
  else if(r.lerp){r.x=r.sx;r.z=r.sz;r.y=r.sy;r.h=r.sh;r.vh=r.svh;r.lerp=false}}}
function step(dt){const pc=playerCtl();
  if(RACE.wait)return;
  for(const r of racers)r.boostEdge=false;
  // the countdown only starts once all 12 riders have arrived (a slow connection shows a placeholder only on the start screen), at most 90 s
  if(!RACE.go&&RACE.cd>3.5&&!skinsReady()&&(RACE.hold=(RACE.hold||0)+dt)<90){if(Math.floor(RACE.hold*2)!==RACE.holdN){RACE.holdN=Math.floor(RACE.hold*2);if(RACE.holdN%2===0)flash('Fahrer laden …','#ffffff')}return}
  if(!RACE.go){RACE.cd-=dt;st.cd=RACE.cd;const c=Math.ceil(RACE.cd);if(c!==RACE.lastC&&c<=3&&c>0){shout(c);RACE.lastC=c;setLamps(4-c,false);if(!elPlay('cd'+c,.9))beep(440,.15)}
    st.gas=pc.gas;if(pc.gas&&RACE.gasAt===null)RACE.gasAt=RACE.cd;if(!pc.gas)RACE.gasAt=null;
    // rocket start: press gas when the "2" appears and hold it; a near miss is just a normal start
    RACE.charge=pc.gas&&RACE.gasAt!==null&&RACE.gasAt<=2.02&&RACE.gasAt>=1.35;
    if(RACE.charge){const hx=Math.sin(st.h),hz=Math.cos(st.h),k=Math.min(1,(RACE.gasAt-RACE.cd)/1.4);if(Math.random()<.5+k)emit(v3(st.x-hx*1.5+(Math.random()-.5)*.3,st.ey+.55,st.z-hz*1.5),Math.random()<.5?'#ffb020':'#ff5a1f',v3(-hx*(2+k*4)+(Math.random()-.5),1+Math.random()*1.5,-hz*(2+k*4)+(Math.random()-.5)),.3,.35+k*.5)}
    if(RACE.cd<=0){RACE.go=true;racers.forEach(r=>r.go=true);setLamps(3,true);shout('LOS!');if(!elPlay('cdgo',.9))beep(880,.3);setTimeout(()=>{if(RACE.go&&!st.fin)big.classList.remove('on')},700);
      if(RACE.charge){st.spd=FAHR.startTempo;st.boost=FAHR.startDauer;st.bMul=FAHR.startMul;st.bSoft=true;st.bCol='#ffb020';st.kick=.35;st.boostEdge=true;sfx('turbo','start');flash('Raketenstart!')}
      racers.forEach(r=>{if(!r.me&&Math.random()<.4){r.spd=FAHR.startTempo;r.boost=FAHR.startDauer;r.bMul=FAHR.startMul;r.bSoft=true;r.bCol='#ffb020'}})}
    return}
  RACE.t+=dt;
  for(const r of racers){if(r.roll>0){r.roll-=dt;if(r.roll<=0){const k=r.rollItem;r.rollItem=null;grant(r,k,k==='turbo3'?3:0);const k2=r.rollItem2;r.rollItem2=null;if(k2)grant(r,k2,k2==='turbo3'?3:0);if(IG[k]==='S')RACE.srBusy=999;if(r.me){sfx('lock');hudItem()}}}if(promote(r)&&r.me)hudItem()}
  const ctl=racers.map(r=>r.me&&!(AUTO||window.__auto)?pc:aiCtl(r,dt));
  // v23 fixed time step: every rider moves in steps of exactly PHYS.h (1/120 s) whatever the frame rate, so the car drives the
  // same at 30, 60, 90, 120 or 144 FPS. The physics may run up to one step ahead; render() draws in between (physLerp).
  PHYS.acc+=dt;let ns=0;while(PHYS.acc>1e-7&&ns<PHYS.max){ns++;PHYS.acc-=PHYS.h}if(ns>=PHYS.max)PHYS.acc=0;PHYS.a=Math.max(0,Math.min(1,1+PHYS.acc/PHYS.h));
  for(let s=0;s<ns;s++)for(let i=0;i<racers.length;i++){const r=racers[i];if(s===ns-1){r.ix=r.x;r.iz=r.z;r.iy=r.y;r.ih=r.h;r.ivh=r.vh}drive(r,PHYS.h,ctl[i])} // same inputs for each step
  // rider contact: every vehicle is two circles (nose + tail, same size for cars and bikes); solid push apart, a light shove
  // on the travel direction and a little speed handed from the rear rider to the front one. Shield/comet still knock over.
  for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++){const a=racers[i],b=racers[j],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
    if(d2<16&&!a.fall&&!b.fall&&Math.abs(a.y-b.y)<1.2){let best=0,ux=0,uz=0;const ah=[Math.sin(a.h)*CONT.o,Math.cos(a.h)*CONT.o],bh=[Math.sin(b.h)*CONT.o,Math.cos(b.h)*CONT.o];
      for(const sa of [-1,1])for(const sb of [-1,1]){const ex=dx+bh[0]*sb-ah[0]*sa,ez=dz+bh[1]*sb-ah[1]*sa,e=Math.hypot(ex,ez),pen=CONT.r*2-e;if(pen>best&&e>1e-4){best=pen;ux=ex/e;uz=ez/e}}
      if(best>0){const ma=massOf(a),mb=massOf(b),pa=best*mb/(ma+mb),pb=best*ma/(ma+mb);a.x-=ux*pa;a.z-=uz*pa;b.x+=ux*pb;b.z+=uz*pb;a.vox=(a.vox||0)+ux*pa;a.voz=(a.voz||0)+uz*pa;b.vox=(b.vox||0)-ux*pb;b.voz=(b.voz||0)-uz*pb;wallKeep(a);wallKeep(b); // v19: the heavier one is pushed less; v20.6: never through a wall
        if(a.stun<=0&&b.stun<=0){const fa=Math.sin(a.vh)*ux+Math.cos(a.vh)*uz,fb=-(Math.sin(b.vh)*ux+Math.cos(b.vh)*uz); // >0: driving into the other
          const k=Math.min(1,best*3);
          for(const [s,f,sg,wf] of [[a,fa,-1,2*mb/(ma+mb)],[b,fb,1,2*ma/(ma+mb)]]){const cr=(Math.cos(s.vh)*ux-Math.sin(s.vh)*uz)*sg; // side of the push; wf>1: the other one is heavier
            {const dv=cr*CONT.turn*k*wf*(s.dDir?.4:1);s.vh+=dv;s.h+=dv;s.voh=(s.voh||0)-dv}if(f>.5)s.spd*=1-Math.min(.2,CONT.loss*k*(f-.5)*2*wf);else if(f<-.5)s.spd=Math.min(Math.max(s.spd,MAX*.5),s.spd*(1+CONT.loss*.6*k))}
          if(!(a.ct>0)&&!(b.ct>0)&&best>.04){a.bump=b.bump=.3;if(a.me||b.me)sfx('bump')}a.ct=b.ct=.35}
        for(const [s,o] of [[a,b],[b,a]]){if(prot(s)&&!prot(o)&&!s.hitBy.has(o.id)){s.hitBy.add(o.id);hitRacer(o,'tumble','item',s,s)}passCurse(s,o)}}}
    else if(d2>25){a.hitBy.delete(b.id);b.hitBy.delete(a.id)}}
  for(const r of racers)if(r.ct>0)r.ct-=dt;
  // v19 slipstream: staying close behind a rival (straight ahead, at speed) charges a small push; everyone gets it, AI too
  for(const r of racers){if(r.wsCd>0){r.wsCd-=dt;continue}const ok=r.ground&&r.stun<=0&&!r.fall&&!r.fin&&r.boost<=0&&r.cap<=0&&!r.dDir&&r.spd>MAX*FAHR.windMinTempo;let hit=false;
    if(ok){const fx=Math.sin(r.vh),fz=Math.cos(r.vh);for(const o of racers){if(o===r||o.fall||o.spd<MAX*.5)continue;const dx=o.x-r.x,dz=o.z-r.z,al=dx*fx+dz*fz;if(al<2.5||al>FAHR.windAbstand||Math.abs(dx*fz-dz*fx)>FAHR.windBreite||Math.abs(o.y-r.y)>1)continue;hit=true;break}}
    r.ws=hit?(r.ws||0)+dt:Math.max(0,(r.ws||0)-dt*2);
    if(r.ws>=FAHR.windZeit){r.ws=0;r.wsCd=1.5;r.boost=FAHR.windDauer;r.bMul=FAHR.windMul;r.bSoft=true;r.bCol='#dff6ff';r.kick=.15;r.boostEdge=true;if(r.me){sfx('pad');flash('Windschatten!','#dff6ff')}}
    if(r.me&&r.ws>.25&&Math.random()<.6){const hx=Math.sin(r.h),hz=Math.cos(r.h),sd=Math.random()<.5?-1:1;emit(v3(r.x+hz*sd*1.3+hx*2,r.ey+r.y+.6+Math.random()*.8,r.z-hx*sd*1.3+hz*2),'#e8f6ff',v3(-hx*30,0,-hz*30),.16,.22,0,true)}}
  gemTick(dt);gemHud();
  standings();
  TRACK.step(dt);   // moving obstacles of the track
  // boxes: whoever touches first gets it; riders with an item (or rolling) pass through
  for(let k=order.length-1;k>0;k--){const j=Math.random()*(k+1)|0;[order[k],order[j]]=[order[j],order[k]]}
  for(const b of boxes){if(b.t>0){b.t-=dt;continue}if(RACE.t<BOX_APPEAR||b.tw)continue;
    for(const k of order){const r=racers[k];if(r.fin)continue;const dx=r.x-b.p.x,dz=r.z-b.p.z,d2=dx*dx+dz*dz;if(r===b.who&&d2<BOX_R2*1.6)continue;if(d2<BOX_R2&&r.y<2.8){b.t=BOX_BACK;b.who=r;const full=r.item2||r.roll>0;if(full){if(r.me){flash('Box weggeschnappt!','#ffe9a8');sfx('pop')}}else{if(r.place===1&&NOUSE1.includes(r.item)){r.item=null;r.icount=0;if(r.me){hudItem();flash('Item weggeworfen: neue Chance','#ffe9a8')}}giveItem(r,b.dbl)}if(b.dbl)boxes.find(q=>q.tw===b).t=BOX_BACK;
      const near=r.me||dist2(r,st)<1200;if(near){emit(b.p.clone(),'#ffffff',v3(0,0,0),.18,3.2,0,true);for(let q=0;q<8;q++)emit(b.p.clone(),q%2?'#bff6ff':'#ffe9a8',v3((Math.random()-.5)*8,2+Math.random()*4,(Math.random()-.5)*8),.4,.32,10,true)}if(!r.me&&near&&dist2(r,st)<300)sfx('tick');break}}}
  // hanging bomb: whoever bumps into it from behind sets it off
  for(const r of racers){if(r.item!=='mine'||r.fall||r.fin)continue;const sx=Math.sin(r.vh),cz=Math.cos(r.vh),hp=v3(r.x-sx*1.9,r.ey+r.y+.7,r.z-cz*1.9);
    for(const q of racers)if(q!==r&&!q.fall&&!q.fin&&dist2(q,hp)<3.2&&(q.x-r.x)*sx+(q.z-r.z)*cz<-.4&&Math.abs(q.ey+q.y-hp.y)<1.6){bombBlow(hp,r,r);r.item=null;r.icount=0;if(r.me){promote(r);hudItem()}break}}
  // traps
  for(let i=traps.length-1;i>=0;i--){const t=traps[i];t.age+=dt;
    if(t.state==='fly'){t.f=Math.min(1,t.f+dt/.45);const f=t.f;t.mesh.position.set(t.from.x+(t.to.x-t.from.x)*f,t.from.y*(1-f)+t.to.y*f+(t.arc??3)*f*(1-f),t.from.z+(t.to.z-t.from.z)*f);if(f>=1){t.state='set';t.mesh.position.y=t.to.y;if(t.type==='oil'&&dist2(t.mesh.position,st)<900)sfx('splat')}continue}
    t.safe-=dt;if(t.type==='mine'){const q=1+Math.max(0,t.age-1.2)*.12*Math.sin(t.age*22);t.mesh.scale.setScalar(q);if(t.age>=2.5){bombBlow(t.mesh.position.clone(),t.owner,null);S.remove(t.mesh);traps.splice(i,1);continue}}   // thrown bomb: goes off by itself after 2.5 s
    if(t.age>28){S.remove(t.mesh);traps.splice(i,1);continue}
    if(t.type==='fakebox')t.mesh.rotation.y+=dt*1.2;
    const R2=t.type==='oil'?1.7:2.1;let gone=false;
    if(t.type==='mine')for(const b of balls)if(b.type==='rball'&&!b.str&&b.m.position.distanceToSquared(t.mesh.position)<7){gone=true;bombBlow(t.mesh.position.clone(),t.owner,null);break}   // v25: a homing Spürkugel flying into a laid bomb sets it off (and is destroyed by it)
    if(!gone)for(const r of racers){if(r===t.owner&&t.safe>0)continue;if(dist2(r,t.mesh.position)<R2&&r.y<1){gone=true;
      if(t.type==='fakebox'){hitRacer(r,'tumble','item',t.owner,null,5);if(dist2(t.mesh.position,st)<2500){for(let k=0;k<16;k++)emit(t.mesh.position.clone().add(v3(0,1,0)),['#ff5fa2','#ffd23a','#3ce6a0','#3a9bff'][k%4],v3((Math.random()-.5)*10,3+Math.random()*5,(Math.random()-.5)*10),.9,.3,8,false);sfx('pop')}break}
      if(t.type==='oil'){hitRacer(r,'slip','item',t.owner)}else{bombBlow(t.mesh.position.clone(),t.owner,null)}break}}
    if(gone){S.remove(t.mesh);traps.splice(i,1)}}
  // hunter drones: fly along the track to the leader, then a clear final approach with warning
  for(let i=drones.length-1;i>=0;i--){const d=drones[i],tg=d.target;
    if(tg.fin){S.remove(d.mesh);drones.splice(i,1);continue}
    if(d.phase==='fly'){d.prog+=62*dt;const gap=tg.prog-d.prog;d.lat+=(latOf(tg)-d.lat)*Math.min(1,dt*2);
      const fi=((d.prog%LEN)+LEN)%LEN/LEN*N,p=at(Math.floor(fi),d.lat,2.4);d.mesh.position.copy(p);d.mesh.rotation.y=yawAt(Math.floor(fi));
      if(gap<26){d.phase='final';d.t=PRJ.drone.fin;d.from.copy(d.mesh.position)}}
    else{d.t-=dt;const k=1-Math.max(0,d.t)/PRJ.drone.fin,ap=Math.min(1,k/.3),e=ap*ap*(3-2*ap),dv=Math.max(0,(k-.86)/.14),ca=k*16,cr=2.6*e*(1-dv);   // v23.5: flies up to the leader, circles 3 s above, then dives
      const ty=tg.ey+tg.y+3.4+Math.sin(k*20)*.25;d.mesh.position.set(d.from.x+(tg.x-d.from.x)*e+Math.cos(ca)*cr,(d.from.y+(ty-d.from.y)*e)*(1-dv)+(tg.ey+tg.y+1.6)*dv,d.from.z+(tg.z-d.from.z)*e+Math.sin(ca)*cr);
      d.mesh.rotation.y=-ca+Math.PI/2;d.mesh.rotation.z=.25*(1-dv);
      if(d.t<=0){const bp=d.mesh.position.clone();hitRacer(tg,'drone','item',d.owner);   // the hunter drone ignores the double (only the hammer stops it)
        
        for(const q of racers)if(q!==tg&&q!==d.owner&&!q.fin&&Math.hypot(q.x-tg.x,q.z-tg.z)<PRJ.drone.rad&&Math.abs(q.ey+q.y-tg.ey-tg.y)<4)hitRacer(q,'drone','item',d.owner);   // blast: everyone close to the target is hit too
        boom(bp,'#3a8bff');boom(bp,'#ff9a30');if(tg.me||dist2(tg,st)<2500)sfx('boom');S.remove(d.mesh);drones.splice(i,1)}}}
  // balls: Ringkugel flies straight (nose direction), Spürkugel follows the track to the rider ahead
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.age+=dt;let dead=null;
    if(b.str){const n0=Math.max(1,Math.ceil(dt*b.v/1.2));let lat=0;
      for(let s=0;s<n0&&!dead;s++){b.x+=b.dx*b.v*dt/n0;b.z+=b.dz*b.v*dt/n0;b.idx=nearestXZ(b.x,b.z,b.idx);const p=P[b.idx],n=NL[b.idx];lat=(b.x-p.x)*n.x+(b.z-p.z)*n.z;
        if(b.age>8){dead='wall';break}
        if(Math.abs(lat)>WL[b.idx]-.5){if(++b.bn>3){dead='wall';break}   // v21.2: Ringkugel bounces off the walls three times
          const over=lat-Math.sign(lat)*(WL[b.idx]-.7),dp=b.dx*n.x+b.dz*n.z;b.x-=n.x*over;b.z-=n.z*over;b.dx-=2*dp*n.x;b.dz-=2*dp*n.z;const hl=Math.hypot(b.dx,b.dz)||1;b.dx/=hl;b.dz/=hl;
          if(dist2(b,st)<2500){sfx('bounce');burst(v3(b.x,EL[b.idx]+.6,b.z),'#5cf07a')}}
        for(const q of racers){if((q===b.owner&&b.age<.6)||q.fin)continue;if((q.x-b.x)**2+(q.z-b.z)**2<PRJ.ballR2&&q.y<1.6){hitRacer(q,'ball','item',b.owner,b);dead='hit';break}}}
      const ty=EL[b.idx]+rampH(b.idx,lat)+1+Math.sin(b.age*6)*.04;b.gy=b.gy===undefined?ty:b.gy+(ty-b.gy)*Math.min(1,dt*14);   // v21.6: glides (smoothed height, light hover), no rolling
      b.m.position.set(b.x,b.gy,b.z);b.m.rotation.y=Math.atan2(b.dx,b.dz);b.m.userData.ball.rotation.y+=dt*10}
    else{const tg=b.target;if(!tg||tg.fin)dead='lost';
      else if(b.phase==='fly'){b.prog+=b.dir*b.v*dt;const gap=b.dir*(tg.prog-b.prog);b.lat+=(latOf(tg)-b.lat)*Math.min(1,dt*3);const fi=((b.prog%LEN)+LEN)%LEN/LEN*N;b.idx=Math.floor(fi);const pp=at(b.idx,b.lat+Math.sin(b.age*7)*1.1*Math.min(1,b.age),1);b.m.position.copy(pp);if(b.age<.2)b.m.position.lerpVectors(b.s0,pp,b.age/.2);b.m.rotation.y=yawAt(b.idx);b.m.userData.ball.rotation.y+=dt*9;
        if(gap<30){b.phase='final';b.t=PRJ.rball.fin;b.from.copy(b.m.position)}}
      else{homeTo(b.m.position,v3(tg.x,tg.ey+tg.y+1,tg.z),b.v,dt,b);b.m.rotation.y=Math.atan2(tg.x-b.m.position.x,tg.z-b.m.position.z);b.m.userData.ball.rotation.y+=dt*9;
        if(b.t<=0){if(!decoyHit(tg))hitRacer(tg,'ball','item',b.owner,b.m.position);dead='hit'}}}
    if(dead){burst(b.m.position,b.type==='gball'?'#5cf07a':'#ff6a5a');if(dist2(b.m.position,st)<2500)sfx('pop');S.remove(b.m);balls.splice(i,1)}}
  step16(dt);incoming();
  // hammer swings: the shock wave is live for .3 s; it only breaks a homing projectile in its final approach inside the window
  for(const r of racers){if(r.ham<0)continue;r.ham+=dt;
    if(r.ham>.08&&r.ham<.38){for(let i=drones.length-1;i>=0;i--){const d=drones[i];if(d.target===r&&d.phase==='final'&&d.t<=PRJ.drone.hw){shatter(d.mesh.position,'#3a8bff');if(r.me||dist2(r,st)<2500)sfx('clang');if(r.me)flash('Abgewehrt!','#9ff3ff');S.remove(d.mesh);drones.splice(i,1)}}
      for(let i=balls.length-1;i>=0;i--){const b=balls[i];if(b.type==='rball'&&!b.str&&b.target===r&&b.phase==='final'){shatter(b.m.position,'#ff4a3a');if(r.me||dist2(r,st)<2500)sfx('clang');if(r.me)flash('Abgewehrt!','#9ff3ff');S.remove(b.m);balls.splice(i,1)}}
      incoming()}
    if(r.ham>.08&&!r.hamWave){r.hamWave=true;const w=new T.Mesh(fxG.wave,fxM.wave.clone());w.rotation.x=Math.PI/2;w.position.set(r.x,r.ey+r.y+1,r.z);S.add(w);waves.push({m:w,t:0,r})}
    if(r.ham>.18&&!r.hamHit){r.hamHit=true;const gp=v3(r.x,r.ey+r.y+.3,r.z);   // v24.4: the hammer hits the ground: everyone within HAM_R is hit (4 coins + normal item damage)
      for(const q of racers)if(q!==r&&!q.fin&&!q.fall&&dist2(q,gp)<HAM_R*HAM_R&&Math.abs(q.ey+q.y-gp.y)<3)hitRacer(q,'ball','item',r,gp,4);
      if(r.me||dist2(r,st)<2500){for(let k=0;k<18;k++)emit(gp,k%2?'#7fd0ff':'#ffffff',v3((Math.random()-.5)*14,2+Math.random()*6,(Math.random()-.5)*14),.5,.3,9,true);sfx('boom')}}
    if(r.ham>.5){r.ham=-1;r.hamWave=false;r.hamHit=false}}
  for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t+=dt;w.m.position.set(w.r.x,w.r.ey+w.r.y+1,w.r.z);w.m.scale.setScalar(1+w.t*(w.big?20:16));w.m.material.opacity=Math.max(0,.6*(1-w.t/.4));if(w.t>.4){S.remove(w.m);waves.splice(i,1)}}
  /*TESTHOOK*/}
function boom(p,c){for(let k=0;k<14;k++)emit(v3(p.x,p.y+.5,p.z),k%2?c:'#ffffff',v3((Math.random()-.5)*12,3+Math.random()*7,(Math.random()-.5)*12),.6,.9,9,true)}
function burst(p,c){for(let k=0;k<10;k++)emit(v3(p.x,p.y,p.z),k%2?c:'#ffffff',v3((Math.random()-.5)*9,2+Math.random()*5,(Math.random()-.5)*9),.45,.55,9,true)}
function shatter(p,c='#3a8bff'){for(let k=0;k<14;k++)emit(v3(p.x,p.y,p.z),k%3?c:'#e6f2ff',v3((Math.random()-.5)*10,2+Math.random()*6,(Math.random()-.5)*10),.7,.55,14,false)}
let warnNext=0;
// (T, E, X: a test can pass its own clock, engine and effects, e.g. from an OfflineAudioContext, to render the sound of a recorded drive)
function sound(dt,T,E=ENG,X=SFX){if(T===undefined&&(!AC||!ENG))return;const t=T===undefined?AC.currentTime:T;const inc=st.inc;
  if(T===undefined){const off=muted||PAUSED,v=VOL.mus,fin=RACE.fin||RACE.wait;
    if(MUS.g){MUS.g.gain.setTargetAtTime(off||fin?0:v*(RACE.go?(inc?.16:.4):.1),t,fin?.8:.3);MUS.s.playbackRate.setTargetAtTime(st.lap>=LAPS&&RACE.go?1.07:1,t,1.5)}   // last lap: a bit faster
    if(MUS.mg)MUS.mg.gain.setTargetAtTime(!muted&&!PAUSED&&fin?v*.2:0,t,.8)}

  const thr=st.gas&&st.stun<=0&&!PAUSED&&!RACE.wait,spdF=RACE.go?st.spd/MAX:(RACE.charge?.5+Math.min(.4,(RACE.gasAt-RACE.cd)*.4):0);
  E.update(t,dt,thr,spdF,st.boost>0,!muted&&!PAUSED&&!RACE.wait,inc?.5:1,TUN[st.idx]?1:0);
  // one shared voice for the nearest rival: close riders are heard briefly and in their direction, far ones fade
  {let nr=null,nd=1e9;for(const r of racers){if(r.me||r.fin)continue;const d=dist2(r,st);if(d<nd&&Math.abs((r.ey+r.y)-(st.ey+st.y))<5){nd=d;nr=r}}
   if(nr){const d=Math.sqrt(nd),rx=nr.x-st.x,rz=nr.z-st.z,side=(rx*Math.cos(camYaw)-rz*Math.sin(camYaw))/Math.max(d,1);E.rival(t,!muted&&!PAUSED&&RACE.go,Math.max(0,1-d/26),Math.max(-1,Math.min(1,-side)),nr.spd/MAX,nr.boost>0,(SKINS[nr.name]||{}).car?.94:1.2)}else E.rival(t,false,0,0,0,false)}
  if(X&&X.coast)X.coast(t,!muted&&!PAUSED&&RACE.go&&!st.gas&&st.ground&&st.stun<=0?Math.min(1,st.spd/MAX):0,Math.min(1,st.spd/MAX));
  X.skid(t,!PAUSED&&st.dDir&&st.ground&&st.stun<=0?1:st.grass&&st.spd>10?.35:0,st.lvl||0,muted,st.kn||0);
  X.crowd(t,muted||PAUSED?0:TRACK.crowd(st.idx)*(RACE.go?.5:.35));
  // warning tone: beeps get denser exactly as the projectile closes in (time to impact)
  if(inc&&!PAUSED){if(t>=warnNext){if(T!==undefined)X.wbeep(t,inc.type,inc.t,PRJ[inc.type].hw);else sfx('wbeep',inc.type,inc.t,PRJ[inc.type].hw);warnNext=t+Math.max(.065,Math.min(.42,inc.t*.26))}}else warnNext=0}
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

const camPos=new T.Vector3(),look=new T.Vector3(),want=new T.Vector3();const camV={acc:0,pv:0,bk:0,dip:0,dv:0,pl:0};let camBk=0,camYaw=0,fovB=0,fovKick=0,shake=0,camEl=0,camAir=0,camDK=0;
// hanging item (Ringkugel, Spürkugel, Ölflasche, Mine, Falsche Box): a bigger copy of the hand model sits directly on the kart rear (no rope)
// hangBlock() (items/hits.js) breaks it off when a hit comes from behind
function hangTick(r,dt,t){const k=HANGV.includes(r.item)&&!r.fall&&!r.fin?r.item:null,h=r.hangM;
  if(!k){if(h){h.visible=false;h.userData.rope.visible=false}return}
  if(!h||h.userData.k!==k){if(h){S.remove(h);S.remove(h.userData.rope)}const g=new T.Group(),m=HANDMK[k]();m.scale.setScalar(k==='hook'?2.8:1.8);g.add(m);const rp=new T.Mesh(fxG.rope,fxM.rope);rp.frustumCulled=false;g.userData={k,rope:rp,item:g.children[0]};S.add(g);S.add(rp);r.hangM=g;g.userData.fresh=true;return}
  const u=h.userData;
  u.rope.visible=false;h.position.copy(hangPos(r,t));h.visible=true;h.rotation.y=r.vh;if(k==='hook'){if(!u.mesh)u.item.traverse(x=>{if(x.isMesh&&x.morphTargetInfluences)u.mesh=x});if(u.mesh)u.mesh.morphTargetInfluences[1]=.5+Math.sin(t*3+r.id)*.5}}
// v20.4 Dreifach-Turbo: the capsules circle the car (one per charge left, evenly spaced); each use makes one disappear
function orbTick(r,dt,t){const n=(r.item==='turbo3'||r.item==='turbo')&&!r.fall&&!r.fin&&(r.me||dist2(r,st)<3600)?r.item==='turbo'?1:r.icount||3:0;let o=r.orb;
  if(!n){if(o)o.visible=false;return}
  if(!o){o=r.orb=new T.Group();for(let k=0;k<3;k++){const w=new T.Group(),c=MSH.turbo?mshFit('turbo',1.05,false):mkCaps(.72);c.rotation.z=Math.PI/2;w.add(c);o.add(w)}S.add(o)}
  o.visible=true;o.position.set(r.x,r.ey+r.y+.8,r.z);const R=r.model.skin&&r.model.skin.car?2.05:1.75;
  o.children.forEach((w,k)=>{w.visible=k<n;const a=t*3.4+k*6.2832/n;w.position.set(Math.cos(a)*R,Math.sin(t*5+k*2)*.12,Math.sin(a)*R);w.rotation.y=-a-Math.PI/2})}
function poseRider(r,dt,t){const m=r.model;
  // a push from a rider contact moves the physics at once; the shown vehicle glides that way over ~0.1 s (no sideways pop)
  if(r.vox||r.voh){const k=Math.exp(-Math.min(dt,.05)*16);r.vox*=k;r.voz*=k;r.voh*=k;const om=Math.hypot(r.vox,r.voz);if(om>.25){r.vox*=.25/om;r.voz*=.25/om}if(om+Math.abs(r.voh)<1e-3)r.vox=r.voz=r.voh=0}
  m.K.position.set(r.x+(r.vox||0),r.ey,r.z+(r.voz||0));const ds=Math.min(dt,.05);
  // v19.1 drift look: the model turns further into the bend than the real travel direction; an under-damped spring = a quick snap out, then calm gliding
  {const tg=r.dDir&&!r.fall?r.dDir*(OPT.driftExtra+OPT.driftExtraLenk*Math.max(-1,Math.min(1,r.steer*r.dDir))):0;r.vyv=(r.vyv||0)+((tg-(r.vyw||0))*OPT.driftFeder-(r.vyv||0)*OPT.driftDaempf)*ds;r.vyw=(r.vyw||0)+r.vyv*ds;r.hv=r.h+r.vyw}
  m.K.rotation.y=r.hv+r.spinA+(r.voh||0);
  const wantLean=-Math.max(-OPT.bikeMax,Math.min(OPT.bikeMax,r.yr*OPT.bikeKurve+r.dDir*OPT.bikeDrift));
  // v19: the whole vehicle tilts with uphill/downhill (ground height of the track 2 points ahead and behind, along the nose); level in the air
  {let tg=0;if(r.ground&&!r.fall){const lat=latOf(r),i0=idw(r.idx-2),i1=idw(r.idx+2),ds=((L[i1]-L[i0])%LEN+LEN)%LEN||1;tg=-Math.atan((EL[i1]+rampH(i1,lat)-EL[i0]-rampH(i0,lat))/ds)*Math.cos(r.h-yawAt(r.idx))}
   r.gp=(r.gp||0)+(Math.max(-FAHR.neigungMax,Math.min(FAHR.neigungMax,tg))-(r.gp||0))*Math.min(1,dt*FAHR.neigungFolgt);if(m.K.rotation.order!=='YXZ')m.K.rotation.order='YXZ';m.K.rotation.x=r.gp;
   // banked bend: the vehicle lies on the slope (in the air it keeps the lean it had)
   if(r.ground)r.gz=(r.gz||0)+(Math.atan(TRACK.bank(r.idx))*Math.cos(r.h-yawAt(r.idx))-(r.gz||0))*Math.min(1,dt*7)}
  // v19 tyre marks while drifting: rear wheel(s), near the camera only
  if(r.dDir&&r.ground&&!r.fall&&(r.me||dist2(r,st)<900)){const car=!!(m.skin&&m.skin.car),hx=Math.sin(r.hv),hz=Math.cos(r.hv),rr=car?1.25:1.05,y=r.ey+r.y+.03,ws=car?[-.74,.74]:[0];r.skP=r.skP||[];
    ws.forEach((o,k)=>{const p={x:r.x-hx*rr+hz*o,y,z:r.z-hz*rr-hx*o},q=r.skP[k],d2=q?(p.x-q.x)**2+(p.z-q.z)**2:99;if(d2<9){if(d2>.25){SKID.add(q,p,hz,-hx,car?.13:.11);r.skP[k]=p}}else r.skP[k]=p})}else r.skP=null;r.lv=(r.lv||0)+((wantLean-r.lean)*OPT.fahrerFeder*.7-(r.lv||0)*OPT.fahrerDaempf)*ds;r.lean+=r.lv*ds;   // v19.1: a spring, leans in a touch late and swings back once
 r.ub+=(wantLean*.35-r.ub)*Math.min(1,dt*6);
  if(r.land>0)r.land-=dt;const sq=r.land>0?Math.sin(Math.max(0,r.land)/(.16+.12*((r.landK||.05)-.05)/.09)*Math.PI)*(r.landK||.06):0;if(r.bump>0)r.bump-=dt;
  // item-hit protection: a calm, soft light along the outline of vehicle and rider; fades out in the last half second
  if(m.rd){m.rd.u.uProt.value.w=r.hitProt>0?Math.min(1,r.hitProt/.5)*(.85+.12*Math.sin(t*3.1)):0;m.B.position.y=r.y;m.B.rotation.z=(r.gz||0)+(m.skin.car?0:r.lean)+(r.bump>0?Math.sin(r.bump*40)*.08:0);m.B.rotation.x=r.air?Math.max(-.2,Math.min(.16,-r.vy*.022)):0;riderAnim(r,m,dt,t)}
  else{m.B.position.y=r.y+(r.go?Math.sin(t*38+r.id)*.008*Math.min(1,r.spd/10):0);m.B.rotation.z=(r.gz||0)+(m.skin&&m.skin.car?-r.lean*.22:r.lean)+(r.bump>0?Math.sin(r.bump*40)*.12:0);m.B.rotation.x=(r.boost>0?-.03:0)+(r.air?Math.max(-.25,Math.min(.2,-r.vy*.03)):0);m.B.scale.set(1+sq,1-sq,1+sq)}
  if(r.trick&&r.air)r.trickT=(r.trickT||0)+dt;const tk=r.trick&&r.air?Math.min(1,r.trickT/.42):0;m.B.rotation.y=tk*Math.PI*2*(r.id%2?1:-1);
  m.UB.rotation.z=r.ub+(r.trick&&r.air?Math.sin(tk*Math.PI)*.35*(r.id%2?1:-1):0);m.UB.rotation.x=(r.boost>0?.12:0)-(r.trick&&r.air?Math.sin(tk*Math.PI)*.4:0);
  // item in hand: visible once the roulette has locked, gone the moment it is used
  // item in hand: visible once the roulette has locked, gone the moment it is used. Hanging items sit behind the kart instead.
  const hand=r.item&&!HANGV.includes(r.item)?r.item:null,holding=!!hand||r.ham>=0;r.arm.hold.g.visible=holding;if(r.arm.bar)r.arm.bar.visible=!holding;
  const hk=hand&&hand!=='hammer'?hand:null;if(hk&&!r.hands[hk]){r.hands[hk]=HANDMK[hk]();r.arm.hold.anchor.add(r.hands[hk])}
  for(const k in r.hands)r.hands[k].visible=k===hk;if(r.arm.hold.gl)r.arm.hold.gl.visible=!!hand;if(hk){const hm=r.hands[hk];hm.rotation.y=Math.sin(t*2+r.id)*.4;hm.position.y=Math.sin(t*4+r.id)*.02}
  if(r.hamMesh){const on=r.ham>=0;r.hamMesh.visible=on||r.item==='hammer';const k=on?Math.min(1,r.ham/.18):0;r.hamMesh.rotation.x=on?(-1.2+k*2.6):-.25;r.hamMesh.scale.setScalar(on?1:.62)}
  hangTick(r,dt,t);orbTick(r,dt,t);
  if(r.decoy>0){if(!r.holo){r.holo=m.skinRoot?m.skinRoot.clone():new T.Group();r.holo.traverse(o=>{if(o.isMesh){o.material=fxM.holo;if(o.isSkinnedMesh)o.visible=false}});S.add(r.holo)}const n=NL[r.idx],f=1-Math.exp(-Math.min(dt,.05)*10),H=r.holo;r.hs=(r.hs||0)+((latOf(r)>0?-1:1)-(r.hs||0))*(1-Math.exp(-Math.min(dt,.05)*3));const tx=r.x+n.x*r.hs*2.6,tz=r.z+n.z*r.hs*2.6,ty=r.ey+r.y;if(!H.userData.in||H.userData.in<t-.5){H.position.set(tx,ty,tz);H.rotation.y=r.h}H.userData.in=t;H.visible=true;fxM.holo.opacity=.3+Math.sin(t*3)*.06;H.position.x+=(tx-H.position.x)*f;H.position.y+=(ty-H.position.y)*f;H.position.z+=(tz-H.position.z)*f;H.rotation.y+=wrap(r.h-H.rotation.y)*f;H.scale.setScalar(m.skin&&m.skin.s||1)}else if(r.holo)r.holo.visible=false;
  if(r.cap>0&&r.comet){r.comet.position.set(r.x,r.ey+r.y,r.z);r.comet.rotation.y=r.vh;r.comet.userData.fl.scale.set(1,.8+Math.random()*.5,1)}}
// v19.3 turbo flame: small exhaust flames (two pipes on cars, one on bikes) instead of one hard cone. One shared shader:
// a tapered tube whose radius bulges just behind the nozzle and wobbles along its length; the colour runs white-hot core ->
// boost colour -> soft transparent edge (facing ratio), flickers all the time. Kept small (FLAMME) so drift sparks stay the
// eye-catcher. v19.4: every pow() gets a clamped base and the output is clamped: on iPhone (Metal) pow() of a tiny
// negative number gives NaN, and one NaN pixel turned the whole bloomed picture black. Burst on the kick at the start of each boost, a few sparks, a small smoke puff when the boost ends.
const FLM={geo:new T.CylinderGeometry(.05,1,1,12,8,true).translate(0,.5,0).rotateX(-Math.PI/2),
  vs:`uniform float uT,uLen,uSeed;varying float vT;varying vec3 vN,vV;
void main(){vT=uv.y;vec3 p=position;float t=clamp(vT,0.,1.);float prof=sin(min(1.,t*2.4+.12)*1.5708)*pow(max(1.-t*.92,0.),.8);
  float w=sin(t*9.-uT*31.+uSeed)*.5+sin(t*15.-uT*47.+uSeed*1.7)*.5;p.xy*=prof*(1.+w*.18);p.x+=w*.06*t;p.y+=sin(t*7.-uT*23.+uSeed)*.05*t;p.z*=uLen*(1.+sin(uT*37.+uSeed)*.08);
  vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fs:`uniform vec3 uCol;uniform float uA,uT,uSeed;varying float vT;varying vec3 vN,vV;
void main(){float t=clamp(vT,0.,1.);float f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.);float edge=mix(.45,1.,pow(f,1.3));float tail=pow(max(1.-t,0.),1.4);
  float fl=.82+.18*sin(uT*53.+uSeed*3.+t*11.);float core=smoothstep(.55,1.,f)*(1.-smoothstep(.05,.5,t));
  vec3 c=mix(uCol,vec3(1.,.97,.9),core*.9);float a=clamp(uA*edge*tail*fl,0.,1.);gl_FragColor=vec4(clamp(c*a,0.,1.),a);}`,
  pool:new T.PlaneGeometry(1.6,2.2).rotateX(-Math.PI/2)};
FLM.mat=(col)=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(col)},uA:{value:1},uT:{value:0},uLen:{value:1},uSeed:{value:Math.random()*6}},vertexShader:FLM.vs,fragmentShader:FLM.fs,
  transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor});
{const d=new T.Mesh(FLM.geo,FLM.mat('#ffb020'));d.visible=false;d.frustumCulled=false;S.add(d)}   // compiled in the boot warm-up, nothing stalls mid-race
function flameTick(r,t){const show=(r.boost>0||(r.me&&RACE.charge))&&r.cap<=0&&!r.fall&&r.model.K.visible&&(r.me||dist2(r,st)<3600);
  if(!show){if(r.flm){if(r.flm.visible&&r.boost<=0&&(r.me||dist2(r,st)<900)){const p=r.flm.position;for(let k=0;k<(r.me?4:2);k++)emit(v3(p.x+(Math.random()-.5)*.5,p.y+.1,p.z+(Math.random()-.5)*.5),'#c9ccd2',v3((Math.random()-.5)*1.5,1+Math.random(),(Math.random()-.5)*1.5),.6,.5+Math.random()*.4,-1,false)}r.flm.visible=false}return}
  if(!r.flm){const g=new T.Group(),sk=SKINS[r.name]||{},car=!!sk.car,s=sk.s||1,m=FLM.mat('#ffb020'),mp=new T.MeshBasicMaterial({map:softT,color:'#ffb020',transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false});
    const ps=car?[-.3*s,.3*s]:[0],fs=ps.map(x=>{const f=new T.Mesh(FLM.geo,m);f.position.x=x;f.rotation.x=FLAMME.hoch;f.frustumCulled=false;g.add(f);return f}),gl=ps.map(x=>[flare('#ffb020',.5,g,x,0,-.12,.8),flare('#fff4dc',.22,g,x,0,-.08,.95)]);
    const pl=new T.Mesh(FLM.pool,mp);pl.position.set(0,-.5,-.6);g.add(pl);const fl=flare('#ffd27a',.8,g,0,0,-.15,.45);
    g.userData={fs,gl,m,mp,pl,fl,w:FLAMME.breite*s*(car?1:1.15),rear:(car?1.65:1.3)*s/1.2,hy:(car?.55:.7)*s/1.2};S.add(g);r.flm=g}
  const g=r.flm,u=g.userData,kick=r.kick>0?1:0,on=r.me&&!RACE.go?.55:1,col=r.me&&!RACE.go?'#ffb020':r.bCol||'#ffb020';
  const hv=r.hv??r.h;g.position.set(r.x-Math.sin(hv)*u.rear,r.ey+r.y+u.hy,r.z-Math.cos(hv)*u.rear);g.rotation.y=hv;
  const U=u.m.uniforms;U.uT.value=t%600;U.uLen.value=FLAMME.laenge*(1+kick*FLAMME.kick)*on;U.uA.value=FLAMME.hell*(1+kick*.5);U.uCol.value.set(col);
  for(const f of u.fs)f.scale.set(u.w*(1+kick*.35),u.w*(1+kick*.35),1);for(const [a,b] of u.gl){const k=FLAMME.glut*(.85+Math.random()*.3)*(1+kick*.6);a.scale.setScalar(.55*k);b.scale.setScalar(.26*k);a.material.color.set(col)}
  u.mp.color.set(col);u.mp.opacity=.16+kick*.14;u.pl.position.y=-u.hy+.06;u.fl.scale.setScalar(.7+kick*.6+Math.random()*.15);u.fl.material.color.set(col);
  if((r.me||dist2(r,st)<400)&&Math.random()<FLAMME.funken){const hx=Math.sin(hv),hz=Math.cos(hv),f=u.fs[(Math.random()*u.fs.length)|0],sx=Math.cos(hv)*f.position.x,sz=-Math.sin(hv)*f.position.x;
    emit(v3(g.position.x+sx-hx*.3,g.position.y,g.position.z+sz-hz*.3),Math.random()<.5?col:'#fff1c0',v3(hx*(r.spd*.8-5)+(Math.random()-.5)*2,.6+Math.random()*1.4,hz*(r.spd*.8-5)+(Math.random()-.5)*2),.18,.22,4,true)}
  g.visible=true}
let FRAME=0;const HUDC={lap:'',time:'',sl:-1,lapE:$('lapN'),timeE:$('time')};
function render(dt,t){FRAME++;if(CER.on)ceTick(dt,t);else if(PICK.on)pkPre();if(ICQ.length&&(!RACE.go||PAUSED))bakeIcon(ICQ[0]);R.info.reset();
  const fx=Math.sin(st.vh),fz=Math.cos(st.vh);
  poseRider(st,dt,t);
  headG.rotation.z=-st.lean*.55-st.ub;headG.rotation.y=st.steer*.3;headG.position.y=.9+Math.sin(t*3)*.012;
  wheels.forEach(w=>w.sp.rotation.x+=st.spd*dt/w.r);frontPiv.rotation.y=fork.rotation.y=bar.rotation.y=(st.dDir?st.dDir*.18+st.steer*.08:st.steer*.22);
  contact.forEach(c=>{c.position.x=-st.lean*.45});blob.position.x=-st.lean*.9;blob.material.opacity=.5*Math.max(.25,1-st.y*.35);
  scarf.forEach((g,i)=>{g.rotation.y=Math.sin(t*12-i*1.2)*.08*(1+st.spd/MAX);g.rotation.x=-.12-.3*(1-Math.min(1,st.spd/MAX))+Math.sin(t*9-i)*.08*Math.min(1,st.spd/MAX)});
  hairBits.forEach((h,i)=>h.rotation.y=Math.sin(t*10+i)*.05*st.spd/MAX);
  if(st.kick>0)st.kick-=dt;flameTick(st,t);
  
  for(const r of racers){if(r.me)continue;const m=r.model;const vis=dist2(r,st)<40000;m.K.visible=vis;if(!vis){if(r.flm)r.flm.visible=false;if(r.kick>0)r.kick-=dt;continue}poseRider(r,dt,t);if(r.kick>0)r.kick-=dt;flameTick(r,t);
    // a rival between the camera and your own vehicle turns see-through (dithered), so it never blocks the view of the road
    if(m.rd){const cx=r.x-cam.position.x,cz=r.z-cam.position.z,cd=Math.sqrt(cx*cx+cz*cz);m.rd.u.uFade.value=cd>6?1:Math.max(.2,(cd-2.6)/3.4);if(cd<4.4)r.arm.hold.g.visible=false}   // (and what it holds in its hand is not drawn that close: a hammer would fill the corner of the screen)
    m.wheels.forEach(w=>w.sp.rotation.x+=r.spd*dt/w.r);m.anim.forEach(f=>f(r,t));m.head.rotation.z=-r.lean*.5}
  SKID.flush();
  for(const q of parts){if(q.life<=0)continue;q.life-=dt;q.v.y-=q.g*dt;q.m.position.addScaledVector(q.v,dt);const k=Math.max(0,q.life/q.max);q.m.scale.setScalar(q.sz*(q.g<0?1.6-k*.6:k));q.m.material.opacity=k;if(q.life<=0)q.m.visible=false}
  WAVE.value=t;CROWD.tick();FW.tick(dt);farTick();padT.offset.y-=dt*1.4;TRACK.frame(dt,t,CER.on?CER.foc:st);
  for(const b of boxes){const on=(RACE.go&&RACE.t>=BOX_APPEAR||RACE.wait||!RACE.go)&&b.t<=0,s=b.m.scale.x,tg=on?1:.01;b.m.scale.setScalar(s+(tg-s)*Math.min(1,dt*(on?9:24)));b.m.rotation.set(Math.sin(t*.7+b.ph)*.12,t*.55+b.ph,Math.cos(t*.6+b.ph)*.1);b.m.position.y=b.p.y+Math.sin(t*1.6+b.ph)*.14;{const cy=Math.atan2(cam.position.x-b.p.x,cam.position.z-b.p.z)-b.m.rotation.y;b.m.userData.core.rotation.y=cy;b.m.userData.coreO.rotation.y=cy;}
    if(on&&Math.random()<dt*.9&&dist2(b.p,st)<3600)emit(v3(b.p.x+(Math.random()-.5)*1.2,b.p.y+(Math.random()-.5)*1.2,b.p.z+(Math.random()-.5)*1.2),'#ffffff',v3(0,.6,0),.5,.25,0,true)}
  boxSync();
  for(const d of drones)d.mesh.children.forEach(c=>{if(c.geometry===fxG.rotor)c.rotation.y+=dt*40});
  for(const b of balls)if(b.m.userData.spin)b.m.userData.spin.rotation.z+=dt*12;
  hudRoll(dt);
  {const tc=RACE.rain>0?'rain on':st.slow>0?'blue on':'';if(HUDC.tint!==tc){HUDC.tint=tc;$('tint').className=tc}}
  const place=st.place;if(place!==st.lastPlace){const pe=$('place');pe.innerHTML=place+'<sup>.</sup>';pe.classList.toggle('p1',place===1);pe.classList.add('pop');setTimeout(()=>pe.classList.remove('pop'),200);st.lastPlace=place}
  gems.forEach((g,gk)=>{g.m.rotation.y=t*2+g.i;g.m.position.y=g.y+Math.sin(t*3+g.i)*.15;if(g.m.visible){g.m.updateMatrix();gemI.setMatrixAt(gk,g.m.matrix)}else gemI.setMatrixAt(gk,ZEROM)});gemI.instanceMatrix.needsUpdate=true;
  mmTick(dt,t);guardTick(dt,t);bandeTick(dt);
  // race camera: slightly raised chaser; looks into the bend ahead, follows the travel direction (so a drifting tail shows), soft over jumps
  const dist=CAM.d+camV.bk, hgt=CAM.h+camV.dip, sx=st.x+(st.vox||0), sz=st.z+(st.voz||0); // follows the shown car (a contact push glides, the camera too)
  const ahead=yawAt(st.idx+Math.round(14+st.spd*.45));
  camDK+=((st.dDir?1:0)-camDK)*Math.min(1,dt*5);   // drift on/off blends in: no kink in the camera's turn rate when a drift starts or ends
  const target=st.vh+wrap(ahead-st.vh)*(CAM.vorausschau-.04*camDK)+st.slip*(.1+(CAM.driftDreh-.1)*camDK);   // v19: turns a little more with the drift
  camYaw+=wrap(target-camYaw)*Math.min(1,dt*(4.2-1.6*camDK));if(!camInit){camYaw=target;camEl=st.ey;camAir=st.y;camDK=st.dDir?1:0;Object.assign(camV,{acc:0,pv:st.spd,bk:0,dip:0,dv:0,pl:0})}
  // v19 camera springs (drawing only): stays back a little while accelerating, comes closer when braking or hit, further back in a turbo; dips on landing
  {const ds=Math.min(dt,.05),acc=ds>0?Math.max(-60,Math.min(60,(st.spd-camV.pv)/ds)):0;camV.pv=st.spd;camV.acc+=(acc-camV.acc)*Math.min(1,dt*6);
   const tb=Math.max(-CAM.zugMax*.6,Math.min(CAM.zugMax,camV.acc*CAM.zug))+(st.boost>0?CAM.turboZurueck:0);camV.bk+=(tb-camV.bk)*Math.min(1,dt*CAM.federn);
   if(st.land>camV.pl+.01)camV.dv-=CAM.landeDip*13.5*Math.min(1,(st.landK||.05)/.14);camV.pl=st.land>0?st.land:0;camV.dv+=(-camV.dip*90-camV.dv*12)*ds;camV.dip+=camV.dv*ds}
  camEl+=(st.ey-camEl)*Math.min(1,dt*5);{const sy=st.fall?Math.max(st.y,-3):st.y;camAir+=(sy-camAir)*Math.min(1,dt*(sy>camAir?3.2:6.5))}
  // look back (button held): the camera jumps (no swing) round to the front of the kart and looks back at it; throws then go backwards
  {const b=lookBack()&&RACE.go&&!st.fin?1:0;if(st.fin)camBk+=(1-camBk)*Math.min(1,dt*2.5);else{if(b!==camBk)camInit=false;camBk=b}} /* v20.6: after the finish the camera swings round to AyVe's face (cheer or frown) */const cy=camYaw+camBk*Math.PI;
  want.set(sx-Math.sin(cy)*dist,camEl+hgt+camAir*.55,sz-Math.cos(cy)*dist);
  if(!camInit){camPos.copy(want);camInit=true}
  camPos.lerp(want,1-Math.exp(-dt*25));{const dx=camPos.x-sx,dz=camPos.z-sz,dd=Math.hypot(dx,dz),mx=dist*1.22;if(dd>mx){camPos.x=sx+dx/dd*mx;camPos.z=sz+dz/dd*mx}}
  {const ci=nearestXZ(camPos.x,camPos.z,st.idx),n=NL[ci],cl=(camPos.x-P[ci].x)*n.x+(camPos.z-P[ci].z)*n.z,lm=WF[ci]-.2;if(TUN[ci]&&Math.abs(cl)>lm){const cc=Math.sign(cl)*lm-cl;camPos.x+=n.x*cc;camPos.z+=n.z*cc}}
  cam.position.copy(camPos);
  if(st.boostEdge)shake=Math.max(shake,CAM.turboRuck);if(st.stun>0&&(st.stunType==='mine'||st.stunType==='drone'||st.stunType==='ball'))shake=.25;shake=Math.max(0,shake-dt);if(shake>0)cam.position.y+=(Math.random()-.5)*shake;
  look.set(sx+Math.sin(cy)*CAM.la,camEl+CAM.ly+camAir*.3+camV.dip*.5,sz+Math.cos(cy)*CAM.la);cam.lookAt(look);if(st.gz)cam.rotateZ(-st.gz*CAM.kurvenNeigung*Math.cos(camBk*Math.PI));if(window.__camHook)window.__camHook(cam,st);
  if(st.boostEdge)fovKick=1;fovKick*=Math.exp(-dt*2.4);fovB+=((st.boost>0?CAM.fovTurbo:0)+(st.cap>0?CAM.fovKapsel:0)+CAM.fovKick*fovKick-fovB)*Math.min(1,dt*7);
  const asp=cam.aspect,baseF=asp>=16/9?CAM.fov:2*Math.atan(Math.tan(CAM.fov*Math.PI/360)*(16/9)/asp)*180/Math.PI;const tf=baseF+(st.spd/MAX)*CAM.fovTempo+fovB;if(!RACE.go&&!fovB)cam.fov=tf;cam.fov+=(tf-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix();if(SHOW.cam)SHOW.cam(dt,t);
  // the light follows the rider in whole shadow-map pixels; a freely gliding light makes every shadow edge crawl while driving
  const sf=CER.on?CER.foc:st;
  {const tx=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x,a=sf.x*SHX.x+sf.ey*SHX.y+sf.z*SHX.z,b=sf.x*SHY.x+sf.ey*SHY.y+sf.z*SHY.z,da=Math.round(a/tx)*tx-a,db=Math.round(b/tx)*tx-b,
    px=sf.x+SHX.x*da+SHY.x*db,py=sf.ey+SHX.y*da+SHY.y*db,pz=sf.z+SHX.z*da+SHY.z*db;sun.position.set(px+SUND.x*100,py+SUND.y*100,pz+SUND.z*100);sun.target.position.set(px,py,pz)}
  // tunnel: warm fill light that travels with the rider, so riders and items stay readable
  {const it=TUN[st.idx]||TUN[idw(st.idx+12)];tunL.intensity+=((it?60:0)-tunL.intensity)*Math.min(1,dt*4);tunL.position.set(st.x+fx*4,st.ey+5.5,st.z+fz*4);hemi.intensity+=(TRACK.hemi[it?1:0]-hemi.intensity)*Math.min(1,dt*3)}
  {const a=Math.min(st.lap,LAPS)+'/'+LAPS;if(a!==HUDC.lap){HUDC.lap=a;HUDC.lapE.textContent=a}if((FRAME&1)===0){const b=fmt(st.tot);if(b!==HUDC.time){HUDC.time=b;HUDC.timeE.textContent=b}}}
  if(RACE.fin&&$('res').classList.contains('on')){resT+=dt;if(resT>.5){resT=0;fillResults()}}
  {const u=grade.uniforms,o=st.boost>0?Math.min(.8,st.boost*2):0;u.ln.value+=(o-u.ln.value)*Math.min(1,dt*18);if(u.ln.value<.004)u.ln.value=0;if(o>0)u.lr.value=Math.random()*.14;u.asp.value=cam.aspect}
  hudIncoming();
  if(SHN>1){R.shadowMap.needsUpdate=(FRAME%SHN)===0}
  if(!window.__norender)comp.render();
  if(CER.on||PICK.on)ceRestore();
}
const tunL=new T.PointLight('#ffc27a',0,34,1.6);S.add(tunL);
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});const comp=new EffectComposer(R,rt);comp.renderTarget1.samples=0;comp.addPass(new RenderPass(S,cam));
const GRADE={sat:1.02,vig:.16,wb:[1.03,1.0,.91],con:1.04,bloom:[.16,.4,.97],...TRACK.grade};   // final picture; a track may set its own mood
const bloom=new UnrealBloomPass(new T.Vector2(256,256),...GRADE.bloom);comp.addPass(bloom);comp.addPass(new OutputPass());
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},sat:{value:GRADE.sat},vig:{value:GRADE.vig},wb:{value:new T.Vector3(...GRADE.wb)},con:{value:GRADE.con},ln:{value:0},lr:{value:0},asp:{value:2}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float sat,vig,con,ln,lr,asp;uniform vec3 wb;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=wb;c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);float d=distance(vUv,vec2(.5));c.rgb*=1.-vig*smoothstep(.45,.9,d);'
    // speed lines while boosting: thin white wedges from the screen edges towards the vanishing point, new on every frame
    +'if(ln>0.){vec2 q=vec2((vUv.x-.5)*asp,vUv.y-.38);float a=(atan(q.y,q.x)+lr)*5.2087,s=fract(a),hh=fract(sin(floor(a)*12.9898+lr*91.)*43758.5453),hw=.02+.04*hh,w=smoothstep(.5-hw-.015,.5-hw,s)*(1.-smoothstep(.5+hw,.5+hw+.015,s)),R=sqrt(.36*asp*asp+.5184),r0=mix(.2,.5,fract(hh*7.31))*R;c.rgb=mix(c.rgb,vec3(1.),w*smoothstep(r0,r0+.35*R,length(q))*.9*ln);}gl_FragColor=c;}'});comp.addPass(grade);
function resize(){const cv=$('c'),w=Math.max(1,Math.round(cv.clientWidth||innerWidth)),h=Math.max(1,Math.round(cv.clientHeight||innerHeight));if(w===resize.w&&h===resize.h&&PR===resize.p)return;resize.w=w;resize.h=h;resize.p=PR;R.setSize(w,h,false);comp.setPixelRatio(PR);comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe($('c'));addEventListener('pageshow',()=>{resize.w=0;resize()});addEventListener('orientationchange',()=>{resize();setTimeout(resize,250);setTimeout(resize,700)});if(window.visualViewport)visualViewport.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',resize);document.addEventListener('webkitfullscreenchange',resize);document.addEventListener('visibilitychange',()=>{if(!document.hidden){resize();setTimeout(resize,300)}});
const FS={el:document.documentElement};FS.can=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function goFull(){try{const el=FS.el,f=el.requestFullscreen||el.webkitRequestFullscreen;if(f&&!(document.fullscreenElement||document.webkitFullscreenElement)){const p=f.call(el,{navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}
if(FS.can)$('fsBtn').style.display='';$('fsBtn').addEventListener('click',()=>{if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else goFull()});resize();setupMap();reset();RACE.wait=true;
// start screen (exactly one button) and pause menu
$('startBtn').addEventListener('click',()=>{if(!BOOT.ready)return;audio();askMotion();goFull();$('start').classList.remove('on');RACE.wait=false;hideTip();setTimeout(resize,300)});
const setPause=on=>{PAUSED=on;$('pause').classList.toggle('on',on);if(on){clearTouch();if(PERF.on)$('perfRep').textContent=perfReport()}};
$('pauseBtn').addEventListener('click',()=>{if(!RACE.wait)setPause(true)});$('pResume').addEventListener('click',()=>setPause(false));$('pRestart').addEventListener('click',()=>{restart();audio()});
$('pSound').addEventListener('click',()=>{muted=!muted;$('pSound').textContent=muted?'Ton: aus':'Ton: an';$('mute').textContent=muted?'AUS':'TON';audio()});
for(const[id,k]of[['vMus','mus'],['vEng','eng']]){const el=$(id);el.value=VOL[k];el.addEventListener('input',()=>{VOL[k]=+el.value;try{localStorage.setItem('turboArenaVol',JSON.stringify(VOL))}catch(e){}})}
addEventListener('keydown',e=>{if((e.code==='Escape'||e.code==='KeyP')&&!RACE.wait)setPause(!PAUSED)});
document.addEventListener('visibilitychange',()=>{clearTouch();if(document.hidden&&!RACE.wait&&!RACE.fin)setPause(true);last=performance.now()});addEventListener('pagehide',clearTouch);
// ---------- performance: measured quality steps, frame log, optional read-out (pause menu: "FPS-Anzeige") ----------
// Steps only change resolution / anti-aliasing / glow / shadow rate, never the shader set, so a change costs no rebuild.
// Phase 0: three steps the player can pick (Hoch / Mittel / Niedrig). Only picture work changes (resolution, edge smoothing, glow,
// shadow refresh, number of particles); physics, input, AI and every obstacle are the same on all steps.
const TIERS=[{pr:1.6,ms:4,bloom:1,sh:1,fx:1},{pr:1.3,ms:2,bloom:1,sh:1,fx:.75},{pr:1.05,ms:0,bloom:0,sh:2,fx:.5}];
let SHN=1;const QA={n:0,sum:0,slow:0,lvl:0,wait:0,before:0,base:0,done:false,cap:false};
function setTier(k){k=Math.max(0,Math.min(TIERS.length-1,k));QA.lvl=k;const q=TIERS[k];CROWD.near=[46,30,0][k];CROWD.mid=[100,80,55][k];TRACK.tier(k);PR=Math.min(devicePixelRatio,q.pr);R.setPixelRatio(PR);bloom.enabled=!!q.bloom;
  const t2=comp.renderTarget2;if(t2.samples!==q.ms){t2.samples=q.ms;t2.dispose()}SHN=q.sh;FX=q.fx;R.shadowMap.autoUpdate=q.sh===1;R.shadowMap.needsUpdate=true;resize();try{localStorage.setItem('ta_tier',String(k))}catch(e){}}
function quality(raw){if(QA.done||window.__noqa||!BOOT.ready||document.hidden||PAUSED||PERF.skip>0)return;QA.sum+=Math.min(raw,.05);QA.n++;if(raw>.0205)QA.slow++;if(QA.n<50)return;
  const avg=QA.sum/QA.n,slow=QA.slow;QA.n=0;QA.sum=0;QA.slow=0; // single long frames do not count: at least 6 of 10 frames must be slow
  if(QA.wait){QA.wait=0; // did the last step down help at all? if not, the limit is elsewhere (e.g. the phone's 30-fps battery saver): go back up and stop
    // v24.5: at 30 Hz a lighter step only shows once the whole frame fits into 16.7 ms, so one step without gain proves nothing: try the next one
    if(avg>QA.before*.93&&avg>.028&&avg<.04){if(QA.lvl<TIERS.length-1){QA.wait=1;setTier(QA.lvl+1);PERF.skip=30;return}
      QA.cap=true;QA.done=true;setTier(QA.base);PERF.skip=30;return}}   // not even the lightest step helps: a 30-fps limit (battery saver), keep the sharp picture
  if(slow>=30&&QA.lvl<TIERS.length-1){QA.before=avg;QA.base=QA.lvl;QA.wait=1;setTier(QA.lvl+1);PERF.skip=30}}
const PERF={on:false,skip:0,ema:.017,ms:new Float32Array(24000),n:0,hit:[],acc:0,cnt:0,worst:0,fps:0,js:0,jsAcc:0,el:$('fps')};
try{PERF.on=localStorage.getItem('ta_fps')==='1';const k=Math.min(TIERS.length-1,+localStorage.getItem('ta_tier')||0);if(k>1)setTier(k-1)}catch(e){}
function perfFrame(raw,js){if(PERF.skip>0){PERF.skip--;return}if(raw>.5)return;
  if(RACE.go&&!PAUSED&&!st.fin){if(PERF.n<PERF.ms.length)PERF.ms[PERF.n++]=raw*1000;if(raw>.1&&raw>PERF.ema*2.5&&PERF.hit.length<40)PERF.hit.push([RACE.t,st.idx,Math.round(raw*1000)]);PERF.ema+=(Math.min(raw,.2)-PERF.ema)*.05}
  PERF.acc+=raw;PERF.cnt++;PERF.jsAcc+=js;if(raw>PERF.worst)PERF.worst=raw;
  if(PERF.acc>=.5){PERF.fps=PERF.cnt/PERF.acc;PERF.js=PERF.jsAcc/PERF.cnt;if(PERF.on)PERF.el.textContent='v'+BUILD+' · '+PERF.fps.toFixed(0)+' FPS · längstes Bild '+Math.round(PERF.worst*1000)+' ms · Rechnen '+PERF.js.toFixed(1)+' ms · Stufe '+QA.lvl+(QA.cap?' · 30er-Grenze':'');PERF.acc=0;PERF.cnt=0;PERF.jsAcc=0;PERF.worst=0}}
function perfReport(){const n=PERF.n;let gpu='?';try{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');gpu=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}catch(e){}
  let L=['Turbo Arena v'+BUILD+' · Stufe '+QA.lvl+' · Auflösung x'+PR.toFixed(2)+(QA.cap?' · 30er-Grenze erkannt (Stromsparmodus?)':''),'Bild '+resize.w+'x'+resize.h+' · Gerät x'+devicePixelRatio+' · '+gpu];
  if(n>30){const a=Array.from(PERF.ms.subarray(0,n)).sort((x,y)=>x-y),avg=a.reduce((x,y)=>x+y,0)/n,p=q=>a[Math.min(n-1,Math.floor(n*q))];
    L.push('Rennen: '+(1000/avg).toFixed(0)+' FPS im Schnitt · typisch '+(1000/p(.5)).toFixed(0)+' · schwächste 1 %: '+(1000/p(.99)).toFixed(0)+' FPS','Bilder: '+n+' · über 50 ms: '+a.filter(x=>x>50).length+' · über 100 ms: '+a.filter(x=>x>100).length);
    if(PERF.hit.length)L.push('Hänger: '+PERF.hit.slice(0,12).map(h=>TRACK.section(h[1])+' '+fmt(h[0])+' '+h[2]+'ms').join(', '))}
  else L.push('Noch zu wenig Messwerte: erst ein Stück fahren, dann Pause.');
  L.push('Zeichnen: '+R.info.render.calls+' Aufrufe · '+Math.round(R.info.render.triangles/1000)+'k Dreiecke · Rechnen '+PERF.js.toFixed(1)+' ms');return L.join('\n')}
function perfUI(){$('pFps').textContent='FPS-Anzeige: '+(PERF.on?'an':'aus');PERF.el.classList.toggle('on',PERF.on);$('pause').classList.toggle('fps',PERF.on);const r=$('perfRep');r.classList.toggle('on',PERF.on);if(PERF.on)r.textContent=perfReport()}
// graphics choice in the pause menu: automatic (adapts to the device, default) or one fixed step (sharp / balanced / smooth)
const GFX={names:['Automatisch','Hoch','Mittel','Niedrig'],v:0};try{GFX.v=Math.max(0,Math.min(3,SAVE.d.gfx!==null&&SAVE.d.gfx!==undefined?+SAVE.d.gfx:(+localStorage.getItem('ta_gfx')||0)))}catch(e){}
function gfxApply(user){$('pGfx').textContent='Grafik: '+GFX.names[GFX.v];$('sGfx').textContent='Grafik: '+GFX.names[GFX.v];if(GFX.v===0){if(user){QA.done=false;QA.cap=false;QA.n=QA.sum=QA.slow=QA.wait=0;setTier(0)}}else{QA.done=true;setTier(GFX.v-1)}PERF.skip=30;if(user){try{localStorage.setItem('ta_gfx',String(GFX.v))}catch(e){}SAVE.setGfx(GFX.v);if(PERF.on)$('perfRep').textContent=perfReport()}}
$('pGfx').addEventListener('click',()=>{GFX.v=(GFX.v+1)%4;gfxApply(true)});$('sGfx').addEventListener('click',e=>{e.stopPropagation();GFX.v=(GFX.v+1)%4;gfxApply(true)});gfxApply(false);saveHud();
// item mode (start screen): Rotation = 12 per lap (4 fixed + 8 drawn), Klassisch = all 25 with the place weights, Chaos = all 25, every item at its strongest weight
$('pFps').addEventListener('click',()=>{PERF.on=!PERF.on;try{localStorage.setItem('ta_fps',PERF.on?'1':'0')}catch(e){}perfUI()});perfUI();$('ver').textContent='Version '+BUILD;
// ---------- garage: rider, vehicle, wheels and track are chosen on tabs before the race ----------
// Every tab is one entry of TABS: what there is to choose, what is chosen now, what a tap does. The middle of the screen shows the real
// rider on the grid (camera: ui/podium.js, PICK), the bars show the values of the whole set (statsOf, config/fahrwerte.js).
const RIDERS=['AyVe','Fenn','Orbi','Basalt','Queen Sirin','Nori','Vela','Kobalt','Knospa','Riff','Miso','Zapp'];
const BARS=[['Tempo','tempo',.95,.1],['Beschleunigung','antritt',.88,.24],['Gewicht','gewicht',.7,.85],['Handling','lenk',.92,.16],['Traktion','traktion',.85,.3],['Mini-Turbo','mini',.94,.14]];   // name, value, empty at, range (Erholung stays hidden)
const GARAGE={tab:'fahrer',heads:{},bars:{}};
const TABS={
  fahrer:{label:'Fahrer',cols:4,
    list:()=>RIDERS.map(n=>({id:n,name:n.replace('Queen ',''),img:GARAGE.heads[n]})),
    now:()=>racers[0].name,
    pick(name){if(name!==racers[0].name)riderSet(name);SAVE.d.rider=name;SAVE.save()},
    head:()=>[racers[0].name,statsOf(racers[0].name).txt]},
  strecke:{label:'Strecke',cols:2,wide:true,
    list:()=>STRECKEN.map(s=>({id:s.id,html:trackCard(s)})),
    now:()=>TRACK.id,
    pick:travelTo,
    head:()=>['','']}};
const trackCard=s=>{const b=SAVE.d.best[s.id];return '<span class="gPic" style="background-image:url('+fileUrl('tex/strecken/'+s.id+'.webp')+')"></span><strong>'+s.name+'</strong><em>'+s.txt+'</em><span class="gFacts"><b>'+s.km+'</b><b>'+s.runden+' Runden</b><b class="gStars">'+'✦'.repeat(s.stufe)+'<i>'+'✦'.repeat(3-s.stufe)+'</i></b>'+(b?'<b>Rekord '+fmt(b)+'</b>':'')+'</span>'};

function garageShow(tab){const T0=TABS[tab];GARAGE.tab=tab;const now=T0.now(),[title,text]=T0.head(),p=$('pick');p.classList.toggle('wide',!!T0.wide);
  $('gTabs').innerHTML=Object.entries(TABS).map(([id,t])=>'<button data-tab="'+id+'" class="'+(id===tab?'on':'')+'"><i class="gi gi-'+id+'"></i>'+t.label+'</button>').join('');
  const g=$('pkGrid');g.style.setProperty('--cols',T0.cols);
  g.innerHTML=T0.list().map(e=>'<button data-id="'+e.id+'" class="'+(e.id===now?'on':'')+'" aria-label="'+(e.name||e.id)+'">'+(e.html||(e.img?'<img alt="" src="'+e.img+'">':'')+'<span>'+e.name+'</span>')+'</button>').join('');
  $('pkName').textContent=title;$('pkTxt').textContent=text;garageBars()}
// the six values of rider x vehicle x wheels; a short green or red tail shows what the last tap changed
function garageBars(){const s=statsOf(racers[0]);
  $('pkBars').innerHTML=BARS.map(([label,key,lo,range])=>{const v=Math.max(.06,Math.min(1,(s[key]-lo)/range))*100,old=GARAGE.bars[key]??v,d=v-old;GARAGE.bars[key]=v;
    return '<div><span>'+label+'</span><i><b style="width:'+Math.min(v,old).toFixed(1)+'%"></b>'+(Math.abs(d)>1?'<u class="'+(d>0?'up':'down')+'" style="width:'+Math.abs(d).toFixed(1)+'%"></u>':'')+'</i></div>'}).join('')}
function garagePick(tab,id){TABS[tab].pick(id);if(tab!=='strecke'){sfx('tick');garageShow(tab)}}
function garageOpen(tab=GARAGE.tab){if(!BOOT.ready)return;
  if(!Object.keys(GARAGE.heads).length&&MM.url.length)racers.forEach((r,k)=>{if(MM.url[k])GARAGE.heads[r.name]=MM.url[k]});
  PICK.on=true;PICK.a=Math.PI;$('pick').classList.add('on');garageShow(tab)}
function garageClose(){PICK.on=false;$('pick').classList.remove('on');MM.url=[];safely('heads',mkHeads);menuLabels()}
function menuLabels(){$('sPick').textContent='Fahrer: '+racers[0].name;$('sTrack').textContent='Strecke: '+TRACK.name;const l=$('trackLine');if(l)l.textContent=TRACK.name+' · '+LAPS+' Runden'}

// ---------- another track is another game file: remember the choice, show the travel picture, load the page again ----------
function travelTo(id){const s=STRECKEN.find(q=>q.id===id);if(!s||id===TRACK.id)return;
  try{localStorage.setItem('ta_track',id);sessionStorage.setItem('ta_travel',id)}catch(e){}
  travelShow(s);setTimeout(()=>location.reload(),420)}
function travelShow(s){const e=$('travel');e.style.backgroundImage='url('+fileUrl('tex/strecken/'+s.id+'.webp')+')';$('travelName').textContent=s.name;e.classList.add('on')}
// called once when everything is loaded: after a journey the menu opens where it was left
function menuReady(){menuLabels();let t=null;try{t=sessionStorage.getItem('ta_travel');sessionStorage.removeItem('ta_travel')}catch(e){}
  $('travel').classList.remove('on');if(t)garageOpen('strecke')}

$('sPick').addEventListener('click',e=>{e.stopPropagation();garageOpen('fahrer')});$('sTrack').addEventListener('click',e=>{e.stopPropagation();garageOpen('strecke')});$('pkOk').addEventListener('click',garageClose);
$('gTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)garageShow(b.dataset.tab)});
$('pkGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(b)garagePick(GARAGE.tab,b.dataset.id)});
// drag beside the panels to turn the vehicle
{const p=$('pick');let x=null;p.addEventListener('pointerdown',e=>{if(!e.target.closest('.gBox')){x=e.clientX;PICK.dn=true}});addEventListener('pointerup',()=>{x=null;PICK.dn=false});
 p.addEventListener('pointermove',e=>{if(x!==null){PICK.a-=(e.clientX-x)*.012;x=e.clientX}})}
menuLabels();
// ----- podium -----
const PODH=[0,1.5,1.05,.75];
{const g=new T.Group(),cols=['','#f2c230','#c9d3e0','#cf8a4a'];CER.g=g;g.visible=false;S.add(g);
 for(let p=1;p<=3;p++){const h=PODH[p],m=mat(cols[p],{metalness:.55,roughness:.32}),b=add(new T.BoxGeometry(3,h,3),m,g,[0,3.4,-3.4][p-1]*(p===1?0:1),h/2,0);
  const num=canvasTex(128,128,(c,w,hh)=>{c.fillStyle='rgba(0,0,0,0)';c.clearRect(0,0,w,hh);c.font='bold 100px Lilita One,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=10;c.strokeStyle='#3a2300';c.fillStyle='#fff6d0';c.strokeText(p,64,70);c.fillText(p,64,70)});
  const pl=new T.Mesh(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({map:num,transparent:true,depthTest:false}));pl.position.set(b.position.x,h/2,1.52);pl.renderOrder=10;g.add(pl)}}
const CEK=['x','z','ey','y','h','hv','vyw','vox','voz','voh','spinA','ground','air','spd','boost','stun','dDir','steer','yr','vy','fall','cap','hitProt','trick','lean'];
function ceFan(){if(!AC||muted)return;const t0=AC.currentTime+.05,v=.16*(typeof VOL!=='undefined'&&VOL.mus!==undefined?VOL.mus:1);
  const note=(f,t,d,w)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=w;o.frequency.value=f;g.gain.setValueAtTime(0,t0+t);g.gain.linearRampToValueAtTime(v,t0+t+.02);g.gain.exponentialRampToValueAtTime(.001,t0+t+d);o.connect(g);g.connect(AC.destination);o.start(t0+t);o.stop(t0+t+d+.05)};
  [[523.25,0],[659.25,.16],[783.99,.32],[1046.5,.48]].forEach(([f,t])=>{note(f,t,.3,'square');note(f/2,t,.3,'triangle')});
  [523.25,659.25,783.99,1046.5].forEach(f=>{note(f,.8,1.4,'sawtooth');note(f/2,.8,1.4,'triangle')})}
function ceStart(){if(CER.on)return;const S3=standings().slice(0,3);CER.top=S3;CER.t=0;CER.on=true;CER.card=false;CER.fw=0;
  const i0=CER.i0??TRACK.podium,c=at(i0,0),y=yawAt(i0);CER.c=c;CER.y=y;CER.ey=EL[i0];
  CER.g.position.set(c.x,CER.ey,c.z);CER.g.rotation.y=y;CER.g.visible=true;gems.forEach(g=>g.m.visible=false);critters.forEach(c=>c.m.visible=false);document.body.classList.add('cer');$('cerBtn').classList.add('on');
  CER.foc={x:c.x,z:c.z,ey:CER.ey};CER.slot=S3.map((q,k)=>{const xl=[0,3.4,-3.4][k];return {x:c.x+Math.cos(y)*xl,z:c.z-Math.sin(y)*xl}});
  racers.forEach(r=>{r.item=r.item2=null;r.icount=0;r.cap=0;r.curse=0;r.invert=0});for(const L of [X16,balls,traps,drones])for(const o of L)for(const m of [o.m,o.mesh,o.h])if(m)m.visible=false;   // v24.7 podium: only riders and vehicles
  ceFan();confetti()}
function ceStop(){if(!CER.on)return;CER.on=false;if(CER.g)CER.g.visible=false;document.body.classList.remove('cer');$('cerBtn').classList.remove('on');racers.forEach(r=>{r.model.K.visible=true});critters.forEach(c=>c.m.visible=true)}
function ceCard(){if(CER.card)return;CER.card=true;fillResults();$('res').classList.add('on');confetti();$('cerBtn').classList.remove('on')}
$('cerBtn').addEventListener('click',ceCard);
function ceSave(){CER.sv=[];racers.forEach(r=>{const o={};for(const k of CEK)o[k]=r[k];CER.sv.push(o)})}
function pkPre(){ceSave();for(let k=1;k<racers.length;k++){racers[k].ey=-400;racers[k].y=0}}   // the other riders are drawn far below the world while you choose
function ceTick(dt,t){CER.t+=Math.min(dt,.05);const T0=CER.t,top=CER.top;ceSave();
  racers.forEach(r=>{r.spd=0;r.boost=0;r.stun=0;r.dDir=0;r.steer=0;r.yr=0;r.vy=0;r.fall=false;r.cap=0;r.trick=false;r.ground=false;r.air=false;r.vox=r.voz=r.voh=0;r.vyw=0;r.spinA=0;r.hitProt=0;r.hamMesh.visible=false;
    const k=top.indexOf(r),K=r.model.K;
    if(k<0){K.visible=false;r.x=CER.c.x;r.z=CER.c.z-400;r.ey=-400;r.y=0;return}   // everybody else (and what hangs on them) is drawn far away, not on the podium
    const d=T0-[1.4,.8,.3][k],u=Math.max(0,Math.min(1,d/.6)),e=1-Math.pow(1-u,3)*(1+(1-u)*1.2),
      H=PODH[k+1],sw=[.5,.28,.16][k],hop=d>.6?Math.abs(Math.sin((d-.6)*[4.2,3.2,2.6][k]))*[.5,.22,.12][k]:0;
    K.visible=u>0;r.model.B.visible=true;r.x=CER.slot[k].x;r.z=CER.slot[k].z;r.ey=CER.ey;r.y=-(1-e)*(H+1.2)+H+hop;
    r.h=r.hv=CER.y+Math.sin(T0*[2.4,1.9,1.6][k]+k)*sw;
    if(d>.7&&(!r.cT||T0-r.cT>1.4)){r.cT=T0;r.react={k:'cheer',t:.9}}});
  if(T0<7&&T0>CER.fw){CER.fw=T0+.5;const c=CER.c;firework(c.x+(Math.random()-.5)*34,CER.ey+16+Math.random()*14,c.z+(Math.random()-.5)*34,36)}
  if(T0>2.2&&!CER.cf){CER.cf=true;setTimeout(()=>{CER.cf=false},2600);if(!CER.card)confetti()}
  if(T0>7.5)ceCard()}
function ceRestore(){racers.forEach((r,i)=>{const o=CER.sv&&CER.sv[i];if(o)for(const k of CEK)r[k]=o[k]})}
// ----- camera for both -----
SHOW.cam=(dt,t)=>{
  if(PICK.on){if(!PICK.dn)PICK.a+=dt*.45;const a=PICK.a,x=st.x,y=st.ey+st.y+1.05,z=st.z,Rd=7.2,sh=1.9;
    cam.position.set(x+Math.sin(a)*Rd+Math.cos(a)*sh,y+.9,z+Math.cos(a)*Rd-Math.sin(a)*sh);cam.fov=36;cam.updateProjectionMatrix();cam.lookAt(x+Math.cos(a)*sh,y,z-Math.sin(a)*sh);return}
  if(CER.on){const T0=CER.t,u=Math.min(1,T0/5),e=u*u*(3-2*u),a=(1-e)*-1.25+Math.sin(T0*.35)*.14*e,rad=17-e*7.5,h=1.1+e*2.1,y=CER.y,c=CER.c,cy=CER.ey,f=[Math.sin(y),Math.cos(y)],rt=[Math.cos(y),-Math.sin(y)];
    cam.position.set(c.x+f[0]*rad*Math.cos(a)+rt[0]*rad*Math.sin(a),cy+h,c.z+f[1]*rad*Math.cos(a)+rt[1]*rad*Math.sin(a));
    cam.fov=46-e*6;cam.updateProjectionMatrix();cam.lookAt(c.x,cy+1.9+e*.4,c.z)}}
// ---------- self-test (?bench=1): the AI drives a seeded lap, frame times are logged per section (see bench.js) ----------
let last=performance.now();let AUTO=false;
if(/[?&]bench=/.test(location.search)){window.__G={get st(){return st},CER,PICK,ceStart,riderSet,racers,RACE,R,BOOT,PERF,QA,setTier,SEC,N,TIERS,BUILD,restart,set auto(v){AUTO=!!v},setPR(v){PR=v;R.setPixelRatio(PR);resize()}};import('./bench.js').catch(()=>{})}
let sndAcc=0,sndN=0;
// even motion: browsers report frame times with noise (Safari rounds them to whole milliseconds: 16, 17, 17, 16 ...).
// The game advances by the display's real frame interval instead, so every frame moves exactly the same distance.
const PACE={p:1/60,buf:[],n:0};
function pace(raw){const b=PACE.buf;b.push(raw);if(b.length>45)b.shift();
  if(++PACE.n%15===0&&b.length>=15){const s=b.slice().sort((x,y)=>x-y),med=s[s.length>>1];let best=60,bd=1;for(const hz of [144,120,90,75,60,50,48,40,30,24,20]){const d=Math.abs(med*hz-1);if(d<bd){bd=d;best=hz}}PACE.p=bd<.08?1/best:med}
  const k=Math.max(1,Math.round(raw/PACE.p));return Math.abs(raw-k*PACE.p)<PACE.p*.3?k*PACE.p:raw}
const CAP30={t:0,shown:false};
function cap30(dt){if(CAP30.shown||!RACE.go||PAUSED||st.fin||!QA.done)return;   // v24.5: only once the automatic picture steps are settled (while it still tries lighter steps, 30 fps is not the battery saver)
if(PACE.p>1/40&&PACE.p<1/25){CAP30.t+=dt;if(CAP30.t>3){CAP30.shown=true;note('Nur 30 FPS: Stromsparmodus an? Für 60 FPS ausschalten','#ffd27a');const m=$('msg');clearTimeout(flash.t);flash.t=setTimeout(()=>m.classList.remove('on'),4500)}}else CAP30.t=0}
function loop(now){const raw=(now-last)/1000,dt=raw<.25?Math.min(.05,pace(raw)):.05;last=now;if(raw<.25)quality(raw);if(resize.h>resize.w){requestAnimationFrame(loop);return}const j0=performance.now();if(!PAUSED){if(HSTOP>0)HSTOP-=dt;else step(dt)}
  if(AC&&ENG){sndAcc+=dt;if(++sndN%3===0){sound(sndAcc);sndAcc=0}}
  physLerp(true);render(PAUSED?0:dt,now/1000);physLerp(false);perfFrame(raw,performance.now()-j0);cap30(dt);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
}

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
const BUILD='25.1';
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
  gapBack(r){return null},     // where a rider who dropped into a shallow gap goes on: {i, o, h, say: message}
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
// ---------- Traumgipfel: a fairy-tale mountain world at night, 3.2 km per lap, climbs from the lake (0 m) to the moon ridge (52 m) ----------
// festival straight by the lake -> lake bend -> glowing forest -> crystal cave -> snowy serpentines -> moon ridge with the big jump
// -> moon castle -> star observatory (tunnel) -> sky bridge high above the forest -> spiral around the dream tree -> ice field
// -> lantern village -> last bend. Control points [x east, z north, height] as seen on a map.
const PTS=(()=>{
  const S=1;
  const C=[
   [0,-150,0],[0,-90,0],[0,-30,0],[0,30,0],[0,90,0],                                                             // festival straight (heading north)
   [7,132,0],[26,160,0],[56,176,.4],[92,178,1],                                                                  // lake bend
   [134,166,2],[174,150,3.6],[214,156,5.4],[246,184,7],[260,224,8],[272,264,9],[302,292,10],[346,300,11.4],      // glowing forest: S-bends
   [390,290,13.6],[434,284,16],[474,298,18.4],[500,332,21],[506,374,23.6],                                       // crystal cave, out into the snow
   [502,416,26.4],[480,446,29],[446,452,31.4],[418,430,33.8],[406,394,36.4],                                     // serpentines: first hairpin
   [386,362,39],[350,350,41.4],[318,370,43.8],[306,408,46],                                                      // second hairpin
   [302,446,48],[280,476,49.6],[246,492,51],                                                                     // up to the ridge
   [214,512,52],[188,542,52.6],[162,573,52],[136,604,50.4],                                                      // moon ridge: ramp, canyon, landing
   [102,630,48.4],[58,634,47],[20,608,46],[8,564,45],                                                            // around the moon castle
   [22,522,43.6],[44,484,42],[46,442,40.4],[24,404,39],                                                          // observatory tunnel
   [2,368,37.6],[4,328,36],[30,294,34.4],[64,264,32.8],[90,228,31.4],[106,184,30],[128,142,28.4],[164,114,26.6], // sky bridge, crosses 28 m above the forest road
   [212,100,24.6],[262,95,22.4],[298,81,20.6],[312,46,18.6],[298,11,16.6],[262,-4,14.6],[227,11,12.8],[212,46,11.2],[227,81,9.8],[262,96,8.4],[299,82,7],[314,46,5.8],[304,6,4.8], // spiral around the dream tree
   [276,-30,4.2],[234,-46,4.4],[196,-66,4.6],                                                                    // ice field
   [172,-100,4],[172,-142,2.8],[162,-184,1.8],                                                                   // lantern village
   [130,-212,1],[88,-220,.4],[46,-212,0],[13,-187,0]];                                                           // last bend onto the straight
  const pts=C.map(([x,z,y])=>[-x*S,z*S,y]); // mirrored: three.js is right-handed, +x is the driver's left when heading +z
  return trackPath(pts,{x:0,z:-20})})();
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
// ---------- Traumgipfel: places, road width, banked bends, jumps, obstacles (all positions are track points, 0.6 m apart) ----------
const SEC={hazards:[],critters:[]};
// places of one lap; `look` picks the road surface (road.js), `edge` what stands beside it (edges.js)
const PLACES=[
  {id:'fest',name:'Festplatz',from:0,look:'stern',edge:'bande'},
  {id:'see',name:'Seebogen',from:222,look:'stern',edge:'mauer'},
  {id:'wald',name:'Leuchtwald',from:452,look:'weg',edge:'zaun'},
  {id:'hoehle',name:'Kristallhöhle',from:1030,to:1236,look:'kristall',edge:'tunnel'},
  {id:'serpentinen',name:'Serpentinen',from:1237,look:'weg',edge:'schnee'},
  {id:'grat',name:'Mondgrat',from:2076,look:'stern',edge:'mauer'},
  {id:'schloss',name:'Mondschloss',from:2392,look:'stern',edge:'mauer'},
  {id:'warte',name:'Sternwarte',from:2758,to:2932,look:'stern',edge:'tunnel'},
  {id:'bruecke',name:'Himmelsbrücke',from:2933,look:'holz',edge:'gelaender'},
  {id:'baum',name:'Traumbaum',from:3636,look:'holz',edge:'gelaender'},
  {id:'eis',name:'Eisfeld',from:4470,look:'eis',edge:'schnee'},
  {id:'dorf',name:'Laternendorf',from:4738,look:'pflaster',edge:'mauer'},
  {id:'ziel',name:'Zielbogen',from:4986,look:'stern',edge:'mauer'},
  {id:'fest2',name:'Festplatz',from:5202,look:'stern',edge:'bande'}];
const PLACE={};PLACES.forEach((p,k)=>{p.to=(PLACES[k+1]?PLACES[k+1].from:N)-1;PLACE[p.id]=p});
const placeAt=i=>{i=idw(i);let p=PLACES[0];for(const q of PLACES)if(q.from<=i)p=q;return p};
const within=(i,p)=>{i=idw(i);return i>=p.from&&i<=p.to};

// ---------- banked bends: s = side slope, + lifts the driver's left side (right-hand bends) ----------
const BANKS=[{from:236,to:436,s:.14},{from:1376,to:1636,s:-.15},{from:1676,to:1902,s:.15},{from:2394,to:2706,s:-.14},{from:3730,to:4430,s:.06},{from:5004,to:5190,s:.14}];
const BANK=new Float32Array(N);{const EASE=50;for(const b of BANKS)for(let i=b.from-EASE;i<=b.to+EASE;i++){const k=sm(Math.min(i-b.from+EASE,b.to+EASE-i)/EASE);BANK[idw(i)]+=b.s*k}}
const bankH=(i,lat)=>{const s=BANK[i];return s===0?0:s>0?Math.max(0,s*(lat+15)):Math.max(0,-s*(15-lat))};   // the inner edge stays on the ground

// ---------- the canyon on the moon ridge ----------
const CANYON={from:2212,to:2256,depth:34,land:2268};
const inGap=i=>{i=idw(i);return i>=CANYON.from&&i<CANYON.to};
const roadFloor=(i,lat)=>inGap(i)?-CANYON.depth:bankH(i,lat);

// ---------- width: usable half width WL (= drawn wall), tunnels, raised parts, soft shoulders ----------
const NARROW=W+KB+.9,DECK=W+KB+.7;   // beside banked bends, tunnels, walls / on bridge decks
const isDeck=i=>within(i,PLACE.bruecke)||within(i,PLACE.baum);
{const wide=i=>['fest','fest2','wald','eis'].includes(placeAt(i).id)||(i>1290&&i<1322)||(i>1960&&i<2060);
 const raw=[];for(let i=0;i<N;i++)raw.push(isDeck(i)?DECK:wide(i)&&Math.abs(BANK[i])<.005?WALL:NARROW);
 const R=26;for(let i=0;i<N;i++){let s=0;for(let d=-R;d<=R;d++)s+=raw[idw(i+d)];const p=placeAt(i);
   TUN.push(p.edge==='tunnel');ELV.push(isDeck(i));WL.push(isDeck(i)?DECK:p.edge==='tunnel'?NARROW:s/(2*R+1))}}
const WF=WL.slice(),GRASS=WL.map((w,i)=>w>W+KB+1.5&&!TUN[i]&&!ELV[i]);
const okR=()=>false;   // no tyre barriers here, the track builds its own edges (edges.js)

// ---------- sky bridge: open edge between star posts; whoever leaves the deck there falls and is carried back ----------
const RESPAWN_T=2.0,OPEN={from:3010,to:3572},openEdge=i=>{i=idw(i);return i>=OPEN.from&&i<=OPEN.to};
const EDGE={pw:DECK,post:DECK+.2,face:DECK+.7,obs:[],gap:16,near:i=>idw(i-OPEN.from+20)<=OPEN.to-OPEN.from+40};
for(let i=OPEN.from;i<=OPEN.to;i+=EDGE.gap)for(const s of[1,-1])EDGE.obs.push({i,o:s*EDGE.post,hs:.34,hl:.34,y0:-1.5,y1:2.2,post:1});
for(const [i,d]of[[OPEN.from-1,-1],[OPEN.to+1,1]])for(const s of[1,-1])EDGE.obs.push({i,ds:d*5,o:s*(EDGE.pw+.35),hs:5,hl:.35,y0:-9,y1:1.2});   // where the closed railing begins and ends

// ---------- ramps, boost pads, item boxes, crystals ----------
const FULL=DECK+.3;
SEC.ramps=[
  {i0:752,len:16,o0:-W+.8,o1:-3.4,h:1.5},
  {i0:1330,len:16,o0:-4.6,o1:4.6,h:1.5},
  {i0:1648,len:12,o0:2.6,o1:W-.6,h:1.2},
  {i0:2084,len:16,o0:-W+.8,o1:-3.6,h:1.5},
  {i0:CANYON.from-22,len:22,o0:-FULL,o1:FULL,h:2.6,moon:true},
  {i0:3170,len:16,o0:2.4,o1:9.6,h:1.5},{i0:3318,len:16,o0:-9.6,o1:-2.4,h:1.5},
  {i0:3604,len:16,o0:-4.6,o1:4.6,h:1.5},
  {i0:4506,len:12,o0:-W,o1:W,h:.95},{i0:4556,len:12,o0:-W,o1:W,h:.95},{i0:4606,len:12,o0:-W,o1:W,h:.95},
  {i0:4752,len:16,o0:-4.4,o1:4.4,h:1.6}];
SEC.lips=[];
SEC.pads=[[96,6],[470,-6.6],[716,-7.4],[1012,0],[1300,0],[1640,6.6],[1930,6],[2150,-7],[2150,0],[2150,7],[2720,6.6],[2960,0],[3140,6],[3290,-6],[3570,0],
  [3790,-7.6],[3950,-7.6],[4110,-7.6],[4270,-7.6],[4486,0],[4726,0],[4890,-7],[5120,-7],[5196,0]].map(([i,o])=>({i,o,w:3.2}));
SEC.boxRows=[{i:150},{i:662},{i:1262},{i:1962},{i:2392},{i:2944},{i:3460,o:[-7.5,-4.5,-1.5,1.5,4.5,7.5],dbl:[-4.5,4.5]},{i:4030},{i:4690},{i:5000}];
SEC.gemRows=[[60,-5],[330,-8],[560,6],[770,-7.4],[900,7],[1110,-5],[1345,0],[1500,8],[1760,-8],[2010,5],[2218,-6],[2218,6],[2560,8],[2840,-7],[3050,0],[3186,6],[3334,-6],[3700,-9],[3880,0],[4190,7],[4380,-8],[4566,5],[4768,0],[4940,-7],[5090,-9],[5250,6]];

// ---------- obstacles (track/hazards.js) and forest folk crossing the road (track/walkers.js) ----------
SEC.hazards=[
  {kind:'pendulum',i:2486,c:0,len:12.6,piv:15.4,amp:.6,per:5.4,r:2.2,shift:0,look:'laterne'},
  {kind:'pendulum',i:2622,c:0,len:12.6,piv:15.4,amp:.6,per:5.4,r:2.2,shift:1.9,look:'laterne'},
  {kind:'roller',i:1500,from:17,to:-17,r:2.2,roll:3.6,every:6.4,shift:0,look:'schneekugel'},
  {kind:'roller',i:1560,from:17,to:-17,r:2.2,roll:3.6,every:6.4,shift:3.1,look:'schneekugel'},
  {kind:'roller',i:1788,from:17,to:-17,r:2.2,roll:3.8,every:6.8,shift:1.4,look:'schneekugel'},
  {kind:'falling',i0:3040,i1:3160,wide:9,every:3.4,warn:1.7,r:2.7,seed:3,look:'sternschnuppe'},
  {kind:'falling',i0:3340,i1:3450,wide:9,every:3.8,warn:1.7,r:2.7,seed:8,look:'sternschnuppe'},
  {kind:'spring',i:842,o:-8.5,r:2.3,vy:9.2,look:'pilz'},{kind:'spring',i:960,o:8.2,r:2.3,vy:9.2,look:'pilz'},{kind:'spring',i:588,o:-8,r:2.3,vy:9.2,look:'pilz'}];
SEC.critters=[{i:520,lo:-W+1.5,hi:-1},{i:690,lo:1,hi:W-1.5},{i:905,lo:-6,hi:6}];

// the moon ridge pulls less: after the big ramp everybody glides towards the moon
const moonPull=r=>r.idx>=CANYON.from-24&&r.idx<2420?.42:1;
Object.assign(TRACK,{id:'traumgipfel',name:'Traumgipfel',laps:2,podium:60,floor:roadFloor,bank:i=>BANK[i],gravity:moonPull,deepGap:inGap});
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

// boost pads: glowing orange/gold chevron plates (own design), clearly brighter than the asphalt
const padT=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#ff6408';g.fillRect(0,0,w,h);g.fillStyle='#fff1a8';for(let y=8;y<h;y+=64){g.beginPath();g.moveTo(10,y+40);g.lineTo(w/2,y);g.lineTo(w-10,y+40);g.lineTo(w-10,y+58);g.lineTo(w/2,y+18);g.lineTo(10,y+58);g.closePath();g.fill()}
  g.strokeStyle='#fff1a8';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8)});padT.wrapT=T.RepeatWrapping;
const padM=mat('#fff',{map:padT,emissive:'#ff5a00',emissiveMap:padT,emissiveIntensity:.75,roughness:.4,envMapIntensity:.2});
for(const pd of SEC.pads){const m=add(new T.PlaneGeometry(pd.w||3.2,6.2),padM,S,0,0,0,false);const p=at(pd.i,pd.o,.06+rampH(pd.i,pd.o));m.position.copy(p);m.rotation.set(-Math.PI/2,yawAt(pd.i),0,'YXZ');pd.m=m;pd.p=p}

// ---------- moving obstacles on a fixed clock (RACE.t): every rider sees the same thing, nothing is random ----------
// A track lists them in SEC.hazards (sides in metres from the middle, + = driver's left; heights above the road) and hangs a figure
// on each entry (h.m, an Object3D). Kinds:
//   pendulum {i, c, len, piv, amp, per, r}        swings across the road
//   roller   {i, from, to, r, roll, every}        rolls across the road in `roll` seconds, then waits outside
//   falling  {i0, i1, wide, every, warn, r, seed} drops from the sky; a ring (h.ring) shows the spot `warn` seconds before
//   spring   {i, o, r, vy}                        throws riders up like a ramp, does no harm
// `shift` moves an entry on the clock. The state of an entry lies in h.s = {i, lat, y, live, k}.
const HAZARD_AT={
  pendulum(h,t,s){s.k=h.amp*Math.sin(t*2*Math.PI/h.per);s.i=h.i;s.lat=h.c+h.len*Math.sin(s.k);s.y=h.piv-h.len*Math.cos(s.k)-h.r;s.live=true},
  roller(h,t,s){s.k=(t%h.every)/h.roll;s.i=h.i;s.lat=h.from+(h.to-h.from)*Math.min(1,s.k);s.y=0;s.live=s.k<1},
  falling(h,t,s){const n=Math.floor(t/h.every),u=t-n*h.every,f=q=>{const x=Math.sin((n+1)*q+h.seed*17.3)*43758.5453;return x-Math.floor(x)};
    s.n=n;s.k=u/h.warn;s.i=Math.round(h.i0+f(12.99)*(h.i1-h.i0));s.lat=(f(78.23)*2-1)*h.wide;s.y=Math.max(0,(h.warn-u)*70);s.live=u>=h.warn&&u<h.warn+.22},
  spring(h,t,s){s.i=h.i;s.lat=h.o;s.y=0;s.live=true;s.k=0}};
const HAZARD_KIND={pendulum:'tumble',roller:'tumble',falling:'mine'};   // what a hit does to the rider (items/hits.js)
const hazardClock=h=>(RACE.go?RACE.t:0)+(h.shift||0)+60;
const hazardAt=(h,t)=>{HAZARD_AT[h.kind](h,t,h.s||(h.s={}));return h.s};
function hazardsStep(){
  for(const h of SEC.hazards){const s=hazardAt(h,hazardClock(h));
    if(h.kind==='falling'&&s.live&&h.boom!==s.n){h.boom=s.n;const p=at(s.i,s.lat,.4),d=Math.sqrt(dist2(p,st));if(d<120){sfx('fw',1-d/120);burst(p,'#ffe38a');burst(p,'#9fe8ff')}}
    for(const r of racers){const di=idw(r.idx-s.i),ds=(di>N/2?di-N:di)*.6;if(Math.abs(ds)>6)continue;
      const dl=latOf(r)-s.lat,h0=r.y-rampH(r.idx,latOf(r)),inside=ds*ds+dl*dl<(h.r+.55)**2;
      if(h.kind==='spring'){if(inside&&r.ground&&r.stun<=0&&!r.fall){r.vy=h.vy;r.ground=false;r.air=true;r.airT=0;r.trick=false;r.rampV=0;h.hop=.5;if(r.me||dist2(r,st)<900)sfx('swing')}}
      else if(inside&&s.live&&h0<s.y+h.r*2&&h0+1.7>s.y){if(!(h.hit||(h.hit=new Set())).has(r.id)){h.hit.add(r.id);hitRacer(r,HAZARD_KIND[h.kind],'track')}}
      else if(h.hit&&ds*ds+dl*dl>(h.r+2.5)**2)h.hit.delete(r.id)}}}
// AI: where will it be when I get there? Then a lane beside it, on the side with more room
const hazardGuess={};
function hazardsDodge(r,to){for(const h of SEC.hazards){if(h.kind==='spring')continue;const ahead=idw((h.i??h.i0)-r.idx),span=h.i===undefined?h.i1-h.i0:0;if(ahead>95&&ahead<N-span)continue;
    HAZARD_AT[h.kind](h,hazardClock(h)+(h.i===undefined?.5:ahead*.6/Math.max(12,r.spd)),hazardGuess);const g=hazardGuess,d=idw(g.i-r.idx);if(d<3||d>95||(h.kind!=='falling'&&!g.live)||(h.kind==='falling'&&g.k>1.2))continue;
    const room=h.r+2.1;if(Math.abs(g.lat-to)<room){const side=to>=g.lat?1:-1,a=g.lat+side*room;to=Math.abs(a)<W-1?a:g.lat-side*room}}
  return to}
// drawing: place the figures (TRACK.frame)
function hazardsFrame(dt,t){for(const h of SEC.hazards){const s=hazardAt(h,hazardClock(h)),m=h.m;if(!m)continue;
    if(h.kind==='pendulum'){m.rotation.z=s.k;continue}
    const p=at(s.i,s.lat,rampH(s.i,s.lat));
    if(h.kind==='roller'){m.visible=s.live;m.position.set(p.x,p.y+h.r*.96,p.z);m.rotation.y=yawAt(h.i);m.children[0].rotation.z=-s.lat/h.r}
    else if(h.kind==='falling'){m.visible=s.k<1.02;m.position.set(p.x,p.y+s.y+.6,p.z);m.rotation.y=t*5;h.ring.visible=s.k<1.14;h.ring.position.set(p.x,p.y+.09,p.z);h.ring.scale.setScalar(h.r*(1.9-.9*Math.min(1,s.k)));h.ring.material.opacity=Math.min(1,s.k*2)*(.55+.45*Math.sin(t*18))}
    else if(h.kind==='spring'){h.hop=Math.max(0,(h.hop||0)-dt);const q=Math.sin(h.hop*26)*h.hop*.7;m.scale.set(1+q*.5,1-q,1+q*.5)}}}
// ---------- lamp light without real lamps ----------
// A night track has hundreds of lanterns; real lights would be far too slow. Every lamp is only a point in a list: while the
// scenery is built, each vertex (road, land, edges) and each placed prop asks litAt() how much light arrives there and stores it
// (attribute aLit, added in core/forge.js). At race time that costs nothing. Riders ask once per picture (riderLight).
const LAMPS={list:[],cell:16,grid:new Map(),key:(a,b)=>(a+4096)*8192+b+4096};
function addLamp(x,y,z,color='#ffb45a',reach=12,power=1,halo=.34){const c=new T.Color(color),l={x,y,z,r:c.r*power,g:c.g*power,b:c.b*power,reach,w:1/(reach*reach),halo},q=LAMPS.cell;LAMPS.list.push(l);
  for(let a=Math.floor((x-reach)/q);a<=Math.floor((x+reach)/q);a++)for(let b=Math.floor((z-reach)/q);b<=Math.floor((z+reach)/q);b++){const k=LAMPS.key(a,b),L=LAMPS.grid.get(k);if(L)L.push(l);else LAMPS.grid.set(k,[l])}return l}
// light at a point, optionally for a surface that faces (nx,ny,nz); result in out[o..o+2]
function litAt(x,y,z,out,o=0,nx=0,ny=0,nz=0){let r=0,g=0,b=0;const L=LAMPS.grid.get(LAMPS.key(Math.floor(x/LAMPS.cell),Math.floor(z/LAMPS.cell)));
  if(L)for(const l of L){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz,f=1-d2*l.w;if(f<=0)continue;let k=f*f;if(nx||ny||nz){const c=(dx*nx+dy*ny+dz*nz)/Math.sqrt(d2+.01);k*=Math.max(0,.35+.65*c)}r+=l.r*k;g+=l.g*k;b+=l.b*k}
  out[o]=r;out[o+1]=g;out[o+2]=b;return out}
const litByte=v=>Math.min(255,Math.sqrt(v)*85);   // how aLit is stored in a byte (the shader squares it again)
// a soft halo around every lamp (halo = size as a share of its reach, 0 = none): all of them in one draw call
function lampHalos(strength=.5){const L=LAMPS.list.filter(l=>l.halo>0),pos=[],col=[],size=[],q=new T.Color();for(const l of L){pos.push(l.x,l.y,l.z);q.setRGB(l.r,l.g,l.b);const k=1/Math.max(q.r,q.g,q.b,.01);col.push(q.r*k,q.g*k,q.b*k);size.push(l.reach*l.halo)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('aS',new T.Float32BufferAttribute(size,1));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,uniforms:{uH:{value:innerHeight*PR},uA:{value:strength}},
    vertexShader:'attribute vec3 color;attribute float aS;uniform float uH;varying vec4 vC;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;gl_Position=projectionMatrix*p;gl_Position.z-=aS*.35*gl_Position.w/max(d,1.)*.02;gl_PointSize=clamp(aS*projectionMatrix[1][1]*uH*.5/max(d,.1),0.,190.);vC=vec4(color,(1.-smoothstep(170.,420.,d))*smoothstep(1.5,7.,d));}',
    fragmentShader:'varying vec4 vC;uniform float uA;void main(){float r=length(gl_PointCoord*2.-1.),a=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(vC.rgb*a*vC.a*uA,1.);}'}));m.frustumCulled=false;m.renderOrder=3;m.userData.keep=true;S.add(m);LAMPS.halos=m;return m}
// ---------- geometry built in the browser, in the vertex format of core/forge.js (colour, material, lamp light per corner) ----------
// forgeBuilder() collects flat pieces into squares of `cell` metres, so only what the camera sees is drawn. Colours are names from
// PALETTE (core/palette.js, the colour world shared with tools/forge).
const PAL=new Map();
function pal(name){let e=PAL.get(name);if(!e){const [hex,rough,metal,glow]=PALETTE[name]||[name,.7,0,0],c=parseInt(hex.slice(1),16);e=[c>>16,c>>8&255,c&255,Math.round(rough*255),Math.round(metal*255),Math.round(glow*255)];PAL.set(name,e)}return e}
function forgeBuilder(cell=150){const cells=new Map(),lit=[0,0,0];
  const pile=(x,z)=>{const k=Math.floor(x/cell)+','+Math.floor(z/cell);let c=cells.get(k);if(!c)cells.set(k,c={p:[],n:[],c:[],m:[],l:[],i:[]});return c};
  const B={
    // one corner; shade darkens the colour (0..1)
    corner(c,p,n,m,shade=1){const e=typeof m==='string'?pal(m):m;c.p.push(p[0],p[1],p[2]);c.n.push(Math.round(n[0]*127),Math.round(n[1]*127),Math.round(n[2]*127),0);c.c.push(e[0]*shade,e[1]*shade,e[2]*shade,255);c.m.push(e[3],e[4],e[5],0);
      litAt(p[0]+n[0]*.3,p[1]+n[1]*.3,p[2]+n[2]*.3,lit,0,n[0],n[1],n[2]);c.l.push(litByte(lit[0]),litByte(lit[1]),litByte(lit[2]),0);return c.p.length/3-1},
    // four corners in order (seen from outside against the clock); shade = one value or one per corner
    quad(a,b,c,d,m,shade=1,normal=null){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let n=normal;if(!n){n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=[n[0]/l,n[1]/l,n[2]/l]}
      const t=pile(a[0],a[2]),s=k=>Array.isArray(shade)?shade[k]:shade,i=B.corner(t,a,n,m,s(0));B.corner(t,b,n,m,s(1));B.corner(t,c,n,m,s(2));B.corner(t,d,n,m,s(3));t.i.push(i,i+1,i+2,i,i+2,i+3)},
    // box standing on (x,y,z), size [w,h,d], turned by yaw; base = false leaves out the underside
    box(x,y,z,[w,h,d],yaw,m,top=m){const c=Math.cos(yaw),s=Math.sin(yaw),q=(a,b,e)=>[x+a*c+e*s,y+b,z-a*s+e*c],X=w/2,Z=d/2;
      B.quad(q(-X,0,Z),q(X,0,Z),q(X,h,Z),q(-X,h,Z),m,[.75,.75,1,1]);B.quad(q(X,0,-Z),q(-X,0,-Z),q(-X,h,-Z),q(X,h,-Z),m,[.75,.75,1,1]);B.quad(q(X,0,Z),q(X,0,-Z),q(X,h,-Z),q(X,h,Z),m,[.75,.75,1,1]);B.quad(q(-X,0,-Z),q(-X,0,Z),q(-X,h,Z),q(-X,h,-Z),m,[.75,.75,1,1]);B.quad(q(-X,h,Z),q(X,h,Z),q(X,h,-Z),q(-X,h,-Z),top)},
    // a cross-section pulled along the track: parts = [[o0,y0,o1,y1,material,shade0,shade1], ...] from the road outwards (up the inner
    // face, over the top, down the outer face); o = metres outwards from line(i) on side s (+1 = driver's left), y = height above the
    // road there. Material may be a function of the track point (null = nothing there)
    along({from,to,step=4,s,line,parts,skip,floor=true}){for(let i=from;i<to;i+=step){const j=Math.min(to,i+step);if(skip&&(skip(i)||skip(j)))continue;const la=line(i),lb=line(j),A=(k,l,o,y)=>{const e=s*(l+o),v=at(k,e,y+(floor?rampFloor(k,e):0));return [v.x,v.y,v.z]};
        for(const [o0,y0,o1,y1,m,s0=1,s1=1] of parts){const mm=typeof m==='function'?m(i):m;if(!mm)continue;const a=A(i,la,o0,y0),b=A(j,lb,o0,y0),c=A(j,lb,o1,y1),d=A(i,la,o1,y1);if(s>0)B.quad(a,b,c,d,mm,[s0,s0,s1,s1]);else B.quad(b,a,d,c,mm,[s0,s0,s1,s1])}}},
    // meshes, one per square
    done(mat,{shadow=true,parent=S}={}){const out=[];for(const c of cells.values()){const g=new T.BufferGeometry(),n=c.p.length/3;g.setAttribute('position',new T.Float32BufferAttribute(c.p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(c.n),4,true));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(c.c),4,true));g.setAttribute('_mat',new T.BufferAttribute(new Uint8Array(c.m),4,true));g.setAttribute('aLit',new T.BufferAttribute(new Uint8Array(c.l),4,true));g.setIndex(n>65535?new T.Uint32BufferAttribute(c.i,1):new T.Uint16BufferAttribute(c.i,1));
        const m=new T.Mesh(g,mat);m.castShadow=shadow;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.keep=true;parent.add(m);out.push(m)}cells.clear();return out}};
  return B}
const rampFloor=(i,o)=>TRACK.floor(idw(i),o);   // height of the banked road at side offset o
// ---------- land around a track: a height field that carries the road and grows into hills and mountains ----------
// landBuild() asks the track for every point: anchor(i) = {h: ground height at the road, far: ground height some way off}. Near the
// road the land lies just below it, further out it blends to `far` and to the shape(x,z,h,d) the track gives it (mountains, lake ...).
const LAND={g:10};
const smoothNoise=(()=>{const h=(x,z)=>{const v=Math.sin(x*127.1+z*311.7)*43758.5453;return v-Math.floor(v)};return (x,z)=>{const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return (h(a,b)*(1-p)+h(a+1,b)*p)*(1-q)+(h(a,b+1)*(1-p)+h(a+1,b+1)*p)*q}})();
const fbm=(x,z,n=4)=>{let s=0,a=.5,t=0;for(let k=0;k<n;k++){s+=a*smoothNoise(x,z);t+=a;a*=.5;x=x*2.03+17.1;z=z*2.03+9.7}return s/t};
const ridged=(x,z,n=4)=>{let s=0,a=.5,t=0;for(let k=0;k<n;k++){const v=1-Math.abs(smoothNoise(x,z)*2-1);s+=a*v*v;t+=a;a*=.5;x=x*2.07+31.7;z=z*2.07+5.3}return s/t};
function landBuild({margin=260,anchor,shape,reach=170}){const g=LAND.g;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
  x0=Math.floor((x0-margin)/g)*g;z0=Math.floor((z0-margin)/g)*g;const nx=Math.ceil((x1+margin-x0)/g)+1,nz=Math.ceil((z1+margin-z0)/g)+1,H=new Float32Array(nx*nz),D=new Float32Array(nx*nz).fill(1e9),SW=new Float32Array(nx*nz),SA=new Float32Array(nx*nz),SB=new Float32Array(nx*nz);
  Object.assign(LAND,{x0,z0,nx,nz,H,D});
  for(let i=0;i<N;i+=5){const p=P[i],{h,far}=anchor(i),a0=Math.max(0,Math.ceil((p.x-reach-x0)/g)),a1=Math.min(nx-1,Math.floor((p.x+reach-x0)/g)),b0=Math.max(0,Math.ceil((p.z-reach-z0)/g)),b1=Math.min(nz-1,Math.floor((p.z+reach-z0)/g));
    for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const dx=x0+a*g-p.x,dz=z0+b*g-p.z,d2=dx*dx+dz*dz,k=b*nx+a;if(d2>reach*reach)continue;if(d2<D[k])D[k]=d2;const w=1/(d2*d2*d2+4e5);SW[k]+=w;SA[k]+=w*h;SB[k]+=w*far}}
  for(let b=0;b<nz;b++)for(let a=0;a<nx;a++){const k=b*nx+a,d=D[k]=Math.sqrt(D[k]),x=x0+a*g,z=z0+b*g;const near=SW[k]?SA[k]/SW[k]:0,far=SW[k]?SB[k]/SW[k]:0,t=sm((d-19)/55),edge=Math.min(a,b,nx-1-a,nz-1-b)*g;H[k]=shape(x,z,near+(far-near)*t,Math.min(d,reach*1.4),edge)}}
const landRead=(F,x,z)=>{const u=Math.max(0,Math.min(LAND.nx-1.001,(x-LAND.x0)/LAND.g)),v=Math.max(0,Math.min(LAND.nz-1.001,(z-LAND.z0)/LAND.g)),a=Math.floor(u),b=Math.floor(v),p=u-a,q=v-b,k=b*LAND.nx+a;return (F[k]*(1-p)+F[k+1]*p)*(1-q)+(F[k+LAND.nx]*(1-p)+F[k+LAND.nx+1]*p)*q};
LAND.d=(x,z)=>Math.min(400,landRead(LAND.D,x,z));   // metres to the middle of the nearest road
LAND.h=(x,z)=>{const d=LAND.d(x,z),r=sm((d-24)/40);return landRead(LAND.H,x,z)+(r>0?(fbm(x*.045,z*.045,3)-.5)*7*r:0)};   // with small bumps away from the road
LAND.slope=(x,z)=>{const e=4,a=(LAND.h(x+e,z)-LAND.h(x-e,z))/(2*e),b=(LAND.h(x,z+e)-LAND.h(x,z-e))/(2*e);return [a,b]};
// the mesh: squares of 160 m, 5 m fine near the road and 10 m further out, with a skirt that hides the joints
function landMesh(material,colour){const SQ=160,cols=Math.ceil((LAND.nx-1)*LAND.g/SQ),rows=Math.ceil((LAND.nz-1)*LAND.g/SQ),q=[0,0,0,0,0],lit=[0,0,0];
  for(let cz=0;cz<rows;cz++)for(let cx=0;cx<cols;cx++){const X=LAND.x0+cx*SQ,Z=LAND.z0+cz*SQ;let near=1e9,top=-1e9;for(let a=0;a<=SQ;a+=20)for(let b=0;b<=SQ;b+=20){near=Math.min(near,LAND.d(X+a,Z+b));top=Math.max(top,LAND.h(X+a,Z+b))}
    if(top<-14)continue;const st=near<75?5:10,n=SQ/st,w=n+3,pos=new Float32Array(w*w*3),nor=new Int8Array(w*w*4),col=new Uint8Array(w*w*4),mt=new Uint8Array(w*w*4),li=new Uint8Array(w*w*4),ix=[];
    for(let b=0;b<w;b++)for(let a=0;a<w;a++){const k=b*w+a,ea=Math.max(0,Math.min(n,a-1)),eb=Math.max(0,Math.min(n,b-1)),skirt=a!==ea+1||b!==eb+1,x=X+ea*st,z=Z+eb*st,y=LAND.h(x,z),[sx,sz]=LAND.slope(x,z),l=Math.hypot(sx,1,sz);
      pos.set([x,skirt?y-9:y,z],k*3);nor.set([-sx/l*127,127/l,-sz/l*127],k*4);colour(x,y,z,1/l,LAND.d(x,z),q);col.set([q[0],q[1],q[2],255],k*4);mt.set([q[3],0,q[4]||0,0],k*4);
      litAt(x,y+.4,z,lit,0,-sx/l,1/l,-sz/l);li.set([litByte(lit[0]),litByte(lit[1]),litByte(lit[2]),0],k*4);if(a<w-1&&b<w-1)ix.push(k,k+w,k+1,k+1,k+w,k+w+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('color',new T.BufferAttribute(col,4,true));g.setAttribute('_mat',new T.BufferAttribute(mt,4,true));g.setAttribute('aLit',new T.BufferAttribute(li,4,true));g.setIndex(ix);
    const m=new T.Mesh(g,material);m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.keep=true;S.add(m)}}
// ---------- road surface: one ribbon in pieces, each place with its own look; banked bends, lamp light baked in ----------
// looks = {name: material}; lookAt(i) names the look at a track point; skip(i) leaves holes (canyon); tint(i,o) = brightness 0..1
const ROAD_O=[-W,-10.4,-8,-6,-4,-2,0,2,4,6,8,10.4,W],ROAD_TILE=8;
function roadMat(map,normal,o={}){const m=new T.MeshStandardMaterial({map,normalMap:normal,roughness:.5,metalness:0,envMapIntensity:.8,vertexColors:true,...o});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aLit;varying vec3 vLit;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLit=aLit*aLit*9.;');
    // bright parts of the picture (polished stone, ice) shine more than dark joints
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLit;').replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*(1.25-.5*dot(sampledDiffuseColor.rgb,vec3(.5)));').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vLit;')};
  m.customProgramCacheKey=()=>'road26';return m}
function roadBuild({looks,lookAt,skip=()=>false,tint=()=>1,step=3,piece=330}){const wrapV=Math.round(LEN/ROAD_TILE)/LEN,n=ROAD_O.length,lit=[0,0,0];
  const row=(i,A)=>{const k=idw(i),t=TG[k],s=i>=N?LEN+L[k]:L[k],slope=(EL[idw(k+3)]-EL[idw(k-3)])/3.6;for(const o of ROAD_O){const h=TRACK.floor(k,o),p=at(k,o,h),side=(TRACK.floor(k,o+.5)-TRACK.floor(k,o-.5)),nl=NL[k];
      let x=-t.x*slope-nl.x*side,y=1,z=-t.z*slope-nl.z*side;const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;const e=Math.abs(o)/W,g=tint(k,o)*(1-.22*e*e*e)*255;
      A.p.push(p.x,p.y,p.z);A.n.push(x*127,y*127,z*127,0);A.u.push(o/ROAD_TILE,s*wrapV);A.c.push(g,g,g,255);litAt(p.x,p.y+.2,p.z,lit,0,0,1,0);A.l.push(litByte(lit[0]),litByte(lit[1]),litByte(lit[2]),0)}};
  for(let i=0;i<N;){const look=lookAt(i);let j=i;while(j<N&&j-i<piece&&lookAt(j)===look&&!skip(j))j+=step;if(j===i){i+=step;continue}j=Math.min(j,N);const A={p:[],n:[],u:[],c:[],l:[]},ix=[];let r=0;
    for(let k=i;;k=Math.min(j,k+step)){row(k,A);if(r)for(let q=0;q<n-1;q++){const a=(r-1)*n+q,b=a+n;ix.push(a,b,a+1,a+1,b,b+1)}r++;if(k>=j)break}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(A.n),4,true));g.setAttribute('uv',new T.Float32BufferAttribute(A.u,2));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(A.c),4,true));g.setAttribute('aLit',new T.BufferAttribute(new Uint8Array(A.l),4,true));g.setIndex(ix);
    const m=new T.Mesh(g,looks[look]);m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.keep=true;S.add(m);i=j}}
// ramps: a solid wedge with glowing arrows and a lit lip; colours come from the track
const rampArrowT=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#1c2260';g.fillRect(0,0,w,h);for(let k=0;k<4;k++){const y=h-k*64-8;g.fillStyle=k%2?'#ffc45c':'#ffe9b0';g.beginPath();g.moveTo(w*.12,y);g.lineTo(w*.5,y-34);g.lineTo(w*.88,y);g.lineTo(w*.88,y-22);g.lineTo(w*.5,y-56);g.lineTo(w*.12,y-22);g.closePath();g.fill()}});
const RAMP_M=mat('#ffffff',{map:rampArrowT,emissive:'#ffffff',emissiveMap:rampArrowT,emissiveIntensity:.55,roughness:.45,envMapIntensity:.5});
function rampsBuild(b){for(const r of SEC.ramps){const pos=[],uv=[],ix=[],reps=Math.max(1,Math.round((r.o1-r.o0)/3.2)),cols=reps*2,H=(d,o)=>r.h*d/r.len+.03+TRACK.floor(r.i0+Math.min(d,r.len-1),o);
    for(let d=0;d<=r.len;d+=2)for(let c=0;c<=cols;c++){const o=r.o0+(r.o1-r.o0)*c/cols,p=at(r.i0+d,o,H(d,o));pos.push(p.x,p.y,p.z);uv.push(c/2,d/r.len*(r.len*.6/6.4))}
    const rows=Math.floor(r.len/2)+1;for(let d=0;d<rows-1;d++)for(let c=0;c<cols;c++){const a=d*(cols+1)+c,q=a+cols+1;ix.push(a,q,a+1,a+1,q,q+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,RAMP_M);m.receiveShadow=true;m.castShadow=true;m.userData.keep=true;S.add(m);
    const V=(d,o,y)=>{const p=at(r.i0+d,o,y+TRACK.floor(r.i0+Math.min(d,r.len-1),o));return [p.x,p.y,p.z]},e=r.len,mid=(r.o0+r.o1)/2;
    for(const [o,s] of[[r.o1,1],[r.o0,-1]]){const a=V(0,o,0),q=V(e,o,0),c=V(e,o,r.h+.03);if(s>0)b.quad(a,a,c,q,'violett',[.8,.8,1,.6],[NL[idw(r.i0)].x,0,NL[idw(r.i0)].z]);else b.quad(q,c,a,a,'violett',[.6,1,.8,.8],[-NL[idw(r.i0)].x,0,-NL[idw(r.i0)].z])}
    b.quad(V(e,r.o1,0),V(e,r.o1,r.h),V(e,r.o0,r.h),V(e,r.o0,0),'nacht',[.6,1,1,.6]);
    const lip=at(r.i0+e,mid,r.h-.05+TRACK.floor(r.i0+e-1,mid));b.box(lip.x,lip.y,lip.z,[r.o1-r.o0+.2,.2,.34],yawAt(r.i0+e),'laterne');
    for(const o of[r.o0-.35,r.o1+.35]){const q=at(r.i0+e-1,o,TRACK.floor(r.i0+e-1,o));b.box(q.x,q.y,q.z,[.4,r.h+1,.4],yawAt(r.i0+e),'messing');b.box(q.x,q.y+r.h+1,q.z,[.62,.62,.62],yawAt(r.i0+e)+.785,'laterne');if(!r.moon)addLamp(q.x,q.y+r.h+1.2,q.z,'#ffb45a',7,.7)}}}
// ---------- thousands of placed things (trees, lanterns, houses ...) for a few dozen draw calls ----------
// PROPS.put() only notes where something stands. The models come from GLB files made with tools/forge: "name" is the detailed version,
// "name~" the simple one for the distance. While driving, PROPS.tick() collects what the camera can see, square by square, into one
// instanced mesh per model. kinds[name] = {near: metres up to which the detailed version is used, far: no longer drawn beyond,
// lamps: [[x,y,z,colour,reach,power], ...]} (positions in the model, before scaling).
const PROPS={cell:60,kinds:{},all:[],cells:[],geo:{},scale:1,ready:false};
PROPS.put=(kind,x,y,z,yaw=0,s=1,tint=null)=>{const k=PROPS.kinds[kind];if(!k)throw Error('unknown prop '+kind);const c=Math.cos(yaw)*s,n=Math.sin(yaw)*s;PROPS.all.push({kind,x,y,z,yaw,s,tint});
  if(k.lamps)for(const [a,b,e,col,reach=12,pow=1] of k.lamps)addLamp(x+a*c+e*n,y+b*s,z-a*n+e*c,col,reach*Math.sqrt(s),pow)};
PROPS.models=scene=>{scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isMesh){const g=o.geometry,m=o.matrixWorld.clone();g.computeBoundingSphere();PROPS.geo[o.name]={g,m,r:g.boundingSphere.radius*m.getMaxScaleOnAxis(),c:g.boundingSphere.center.clone().applyMatrix4(m)}}})};
// after the files are there: one instanced mesh per model and detail, squares with their content
PROPS.build=(parent=S)=>{const M=forgeMat({far:true}),lit=[0,0,0],q=new T.Matrix4(),cells=new Map(),q0=PROPS.cell;let missing=new Set();
  for(const [name,k] of Object.entries(PROPS.kinds)){const n=PROPS.all.filter(p=>p.kind===name).length;k.lod=[];if(!n)continue;
    for(const lod of[name,name+'~']){const e=PROPS.geo[lod];if(!e){if(lod===name)missing.add(name);k.lod.push(null);continue}
      const g=e.g.clone();const cap=Math.min(n,k.max||n),im=new T.InstancedMesh(g,k.mat||M,cap);im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);g.setAttribute('aLit',new T.InstancedBufferAttribute(new Float32Array(cap*3),3));
      im.frustumCulled=false;im.count=0;im.castShadow=lod===name&&k.shadow!==false;im.receiveShadow=true;im.userData.keep=true;im.name=lod;parent.add(im);k.lod.push({im,n:0,cap,lit:g.attributes.aLit,col:im.instanceColor})}
    if(!k.lod[1])k.lod[1]=k.lod[0]}
  for(const p of PROPS.all){const k=PROPS.kinds[p.kind],e=PROPS.geo[p.kind];if(!e)continue;
    const w=new T.Matrix4().makeRotationY(p.yaw).scale(v3(p.s,p.s,p.s)).setPosition(p.x,p.y,p.z);const c=e.c.clone().applyMatrix4(w);p.r=e.r*p.s;p.cx=c.x;p.cy=c.y;p.cz=c.z;p.M=[e,PROPS.geo[p.kind+'~']||e].map(g=>w.clone().multiply(g.m).elements.slice());
    if(k.dark)lit.fill(0);else litAt(c.x,p.y+Math.min(p.r,3),c.z,lit);p.lit=lit.map(v=>Math.min(1.3,Math.sqrt(v/9)*1));p.col=p.tint?new T.Color(p.tint).toArray():[1,1,1];p.k=k;
    const key=Math.floor(c.x/q0)+','+Math.floor(c.z/q0);let cell=cells.get(key);if(!cell)cells.set(key,cell={L:[],x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,z0:1e9,z1:-1e9,far:0});cell.L.push(p);
    cell.x0=Math.min(cell.x0,c.x-p.r);cell.x1=Math.max(cell.x1,c.x+p.r);cell.y0=Math.min(cell.y0,c.y-p.r);cell.y1=Math.max(cell.y1,c.y+p.r);cell.z0=Math.min(cell.z0,c.z-p.r);cell.z1=Math.max(cell.z1,c.z+p.r);cell.far=Math.max(cell.far,(k.far||400)+p.r)}
  PROPS.cells=[...cells.values()].map(c=>({...c,s:new T.Sphere(v3((c.x0+c.x1)/2,(c.y0+c.y1)/2,(c.z0+c.z1)/2),Math.hypot(c.x1-c.x0,c.y1-c.y0,c.z1-c.z0)/2)}));PROPS.ready=true;if(missing.size)console.warn('props without a model: '+[...missing].join(' '))};
// one single movable mesh of a model (sails, arms, balloons ...)
PROPS.mesh=(name,mat)=>{const e=PROPS.geo[name],m=new T.Mesh(e.g,mat||PROPS.mat||(PROPS.mat=forgeMat({far:true})));m.matrixAutoUpdate=false;m.matrix.copy(e.m);m.castShadow=false;m.receiveShadow=true;m.userData.keep=true;const g=new T.Group();g.add(m);return g};
// a shape made in code instead of a file
PROPS.own=(name,g)=>{g.computeBoundingSphere();PROPS.geo[name]={g,m:new T.Matrix4(),r:g.boundingSphere.radius,c:g.boundingSphere.center.clone()}};
const propsF=new T.Frustum(),propsPV=new T.Matrix4(),propsS=new T.Sphere();
// collects what is visible; force = also when the camera has hardly moved
PROPS.tick=force=>{if(!PROPS.ready)return;const e=cam.matrixWorldInverse.elements,l=PROPS.last;cam.updateMatrixWorld();
  const c=cam.position;if(!force&&l&&Math.abs(l[0]-c.x)+Math.abs(l[1]-c.y)+Math.abs(l[2]-c.z)<1.2&&Math.abs(l[3]-e[2])+Math.abs(l[4]-e[6])+Math.abs(l[5]-e[10])<.02)return;PROPS.last=[c.x,c.y,c.z,e[2],e[6],e[10]];
  propsF.setFromProjectionMatrix(propsPV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const pl of propsF.planes)pl.constant+=6;   // a margin, so nothing pops up at the edge between two updates
  PROPS.fill(c,q=>propsF.intersectsSphere(q))};
// puts everything that seen(sphere) lets through into the instanced meshes, as looked at from c
PROPS.fill=(c,seen)=>{for(const n in PROPS.kinds)for(const b of PROPS.kinds[n].lod||[])if(b)b.n=0;
  for(const q of PROPS.cells){const d=q.s.center.distanceTo(c)-q.s.radius;if(d>q.far*PROPS.scale||!seen(q.s))continue;
    for(const p of q.L){const k=p.k,dx=p.cx-c.x,dy=p.cy-c.y,dz=p.cz-c.z,dd=Math.sqrt(dx*dx+dy*dy+dz*dz),far=(k.far||400)*(k.big?1:PROPS.scale);if(dd-p.r>far)continue;if(p.r>9||dd<90){propsS.center.set(p.cx,p.cy,p.cz);propsS.radius=p.r;if(!seen(propsS))continue}
      const lo=dd-p.r*.6<(k.near||55)*PROPS.scale?0:1,b=k.lod[lo];if(!b||b.n>=b.cap)continue;const i=b.n++;b.im.instanceMatrix.array.set(p.M[lo],i*16);b.lit.array.set(p.lit,i*3);b.col.array.set(p.col,i*3)}}
  for(const n in PROPS.kinds){const L=PROPS.kinds[n].lod;if(L)for(const b of L[0]===L[1]?[L[0]]:L)if(b){b.im.count=b.n;b.im.visible=b.n>0;if(b.n){b.im.instanceMatrix.updateRange.count=b.n*16;b.lit.updateRange.count=b.col.updateRange.count=b.n*3;b.im.instanceMatrix.needsUpdate=b.lit.needsUpdate=b.col.needsUpdate=true}}}};
// ---------- Traumgipfel: six road surfaces (pictures made by tools/forge/surfaces.py) ----------
const roadTex=(name,colour)=>{const t=new T.TextureLoader().load(fileUrl('tex/traum/'+name+'.webp'));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(colour)t.colorSpace=T.SRGBColorSpace;return t};
const roadLook=(name,o)=>roadMat(roadTex(name,true),roadTex(name+'_n'),o);
const LOOKS={
  stern:roadLook('stern',{roughness:.34,envMapIntensity:1.1}),weg:roadLook('weg',{roughness:.62,envMapIntensity:.55}),kristall:roadLook('kristall',{roughness:.26,envMapIntensity:1.15}),
  holz:roadLook('holz',{roughness:.5,envMapIntensity:.7}),eis:roadLook('eis',{roughness:.14,envMapIntensity:1}),pflaster:roadLook('pflaster',{roughness:.42,envMapIntensity:.95})};
// ---------- Traumgipfel: shape and colours of the land (world/land.js builds it) ----------
// Lake in the west (driver's left on the festival straight), gorge below the sky bridge, canyon across the moon ridge, mountains
// all around that sink into the sea of clouds.
const LAKE={x:196,z:30,rx:150,rz:205,y:-1.5};
const mapNoise=(x,z)=>fbm(x*.011+3,z*.011+8,4);
// how far the land falls away beside the road (metres, 70 m out)
const landFall=i=>{const p=placeAt(i).id;return p==='grat'?-26:p==='schloss'?-15:p==='serpentinen'?-3:p==='wald'?3:p==='hoehle'?16:p==='warte'?9:p==='eis'?2:p==='dorf'?1.5:0};
const LANDFALL=(()=>{const raw=[];for(let i=0;i<N;i++)raw.push(landFall(i));const out=[];let s=0;const R=45;for(let d=-R;d<=R;d++)s+=raw[idw(d)];for(let i=0;i<N;i++){out.push(s/(2*R+1));s+=raw[idw(i+R+1)]-raw[idw(i-R)]}return out})();
// ground below the decks: a gorge under the sky bridge, a hollow around the dream tree; where another road passes below, its level counts
const LOWROADS=[];for(let i=0;i<N;i+=6)if(!isDeck(i))LOWROADS.push(i);
const underDeck=i=>{const a=PLACE.bruecke.from,b=PLACE.baum.to,h=EL[i]-1.2-(EL[i]-1.2-Math.min(EL[i]-2.4,i<3560?7:3.2))*Math.min(sm((i-a)/90),sm((b-i)/60));
  let near=1e9,j=0;for(const k of LOWROADS){const d=(P[k].x-P[i].x)**2+(P[k].z-P[i].z)**2;if(d<near){near=d;j=k}}
  return EL[j]<EL[i]-5?h+(EL[j]-1.25-h)*sm((75-Math.sqrt(near))/30):h};
function landAnchor(i){const h=isDeck(i)?underDeck(i):EL[i]-1.25;return {h,far:h+(isDeck(i)?1:LANDFALL[i])}}
// the canyon runs across the ridge, along the side vector of its middle point
const GORGE=(()=>{const i=Math.round((CANYON.from+CANYON.to)/2);return {p:P[i],t:TG[i],n:NL[i],y:EL[i]}})();
function gorgeCut(x,z){const dx=x-GORGE.p.x,dz=z-GORGE.p.z,o=dx*GORGE.n.x+dz*GORGE.n.z,s=dx*GORGE.t.x+dz*GORGE.t.z+Math.sin(o*.05)*5;return sm(1-(Math.abs(s)-9)/11)*sm((150-Math.abs(o))/40)}
function landShape(x,z,h,d,edge){
  const out=sm((d-45)/150),north=sm((z-60)/260),lakeSide=sm((x-60)/120)*(1-sm((z-300)/160));
  let y=h+out*((ridged(x*.0062+2,z*.0062+7,4)*150-24)*(.35+.65*north)*(1-.85*lakeSide)+(mapNoise(x,z)-.5)*30);
  y+=(mapNoise(x*2.1,z*2.1)-.5)*10*sm((d-24)/40);
  // the lake lies in a flat bowl
  const e=Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz),bowl=sm((1.25-e)/.42);y+=(LAKE.y-5.5-y)*bowl*sm((d-20)/14);
  const cut=gorgeCut(x,z);if(cut>0)y+=(GORGE.y-CANYON.depth-y)*cut;
  return y+(-34-y)*sm((90-edge)/90)}

// ---------- colours: moss and flowers below, rock on steep parts, snow higher up; a darker band close to the road ----------
const LANDC=['#2f7f78','#3f9a86','#5b56a6','#474a86','#6f74b4','#dfeaff','#b7c8f4','#4f6fae','#7a5ec0'].map(c=>{const n=parseInt(c.slice(1),16);return [n>>16,n>>8&255,n&255]});
const [cMoss,cMossL,cHeath,cRock,cRockL,cSnow,cSnowD,cShore,cBloom]=LANDC;
const lerp3=(a,b,t,o)=>{o[0]=a[0]+(b[0]-a[0])*t;o[1]=a[1]+(b[1]-a[1])*t;o[2]=a[2]+(b[2]-a[2])*t;return o};
function snowAt(x,z,y){const ice=Math.exp(-(((x+250)/70)**2+((z+52)/46)**2));return Math.max(sm((y-15+(fbm(x*.03,z*.03,3)-.5)*14)/9),sm(ice*2.4-.5))}
function landColour(x,y,z,up,d,o){const n=fbm(x*.035,z*.035,3),f=fbm(x*.16+5,z*.16,2),snow=snowAt(x,z,y)*sm((up-.62)/.2);
  lerp3(cMoss,cMossL,sm((n-.3)/.4),o);lerp3(o,cHeath,sm((n-.52)/.14)*.7,o);if(f>.58)lerp3(o,cBloom,(f-.58)*1.6,o);
  if(y<LAKE.y+2.2&&x>30)lerp3(o,cShore,sm((LAKE.y+2.2-y)/2.5),o);
  const steep=sm((.8-up)/.2);if(steep>0){const band=.5+.5*Math.sin(y*.9+n*9);lerp3(o,lerp3(cRock,cRockL,band*.6+f*.3,[0,0,0]),steep,o)}
  if(snow>0)lerp3(o,lerp3(cSnowD,cSnow,f*1.2,[0,0,0]),snow,o);
  const k=.82+.36*f;o[0]=Math.min(255,o[0]*k);o[1]=Math.min(255,o[1]*k);o[2]=Math.min(255,o[2]*k);o[3]=snow>.5?170:235;o[4]=0}
landBuild({anchor:landAnchor,shape:landShape});
// ---------- Traumgipfel: everything that runs along the road: glowing edge lines, kerbs, shoulders, walls, railings, decks, tunnels ----------
// Each piece is a cross-section pulled along the track (world/forge_build.js). The inner face of every wall stands exactly at WL,
// where the physics stops the vehicle.
const FM=forgeMat({far:true,rim:.16});
function edgesBuild(){const b=forgeBuilder(150),wall=i=>WL[idw(i)],alt=(a,c,n=8)=>i=>Math.floor(i/n)%2?a:c,at1=(s,o)=>i=>WL[idw(i)]*0+o;
  const snowy=i=>snowAt(P[idw(i)].x,P[idw(i)].z,EL[idw(i)])>.5,line=i=>{const p=placeAt(i).id;return p==='hoehle'||p==='eis'||p==='grat'||p==='schloss'||p==='warte'?'kristall':'laterne'},soil=i=>snowy(i)?'schnee':placeAt(i).look==='pflaster'?'steinhell':'moos';
  const runs=(from,to,f)=>{for(const s of[1,-1])f(s,from,to)};
  for(const pl of PLACES)runs(pl.from,pl.to+1,(s,from,to)=>{const skip=inGap,put=(parts,l=wall,o={})=>b.along({from,to,s,line:l,parts,skip,...o}),deck=isDeck(from),tun=pl.edge==='tunnel';
    // edge line and kerb stones
    put([[-.62,.035,-.24,.035,line]],()=>W);
    put([[0,.02,.1,.12,alt('violett','creme'),.8],[.1,.12,KB-.25,.12,alt('violett','creme')],[KB-.25,.12,KB,.02,alt('violett','creme'),1,.7]],()=>W);
    // ground between kerb and wall
    if(!deck)put([[0,.02,1,.06,soil,.75,1]],()=>W+KB),b.along({from,to,s,line:()=>0,skip,parts:[]});
    if(!deck)for(const q of[.5,1])b.along({from,to,s,skip,line:i=>{const a=W+KB+1,c=WL[idw(i)];return a+(c-a)*(q-.5)},parts:[[0,.06,0,.06,null]]});
    if(!deck)strip(b,from,to,s,i=>W+KB+1,i=>Math.max(W+KB+1.01,WL[idw(i)]),.06,soil,skip);
    if(pl.edge==='mauer'||pl.edge==='schnee')put([[0,0,.06,1.0,snowy(from)?'fels':'stein',.55,1],[.06,1.0,.06,1.16,line],[-.08,1.16,.02,1.34,'steinhell',.9],[.02,1.34,.78,1.34,i=>snowy(i)?'schnee':'steinhell'],[.78,1.34,.86,1.1,'steinhell',.9,.7],[.86,1.1,1.0,-.4,'stein',.8,.5]]);
    else if(pl.edge==='zaun')put([[0,0,.12,.5,'fels',.5,1],[.12,.5,.7,.62,'moos'],[.7,.62,1.1,-.4,'fels',.9,.5],[.3,.78,.3,1.02,'holzdunkel'],[.3,1.02,.5,1.02,'holz'],[.5,1.02,.5,.78,'holzdunkel'],[.3,1.3,.3,1.5,'holzdunkel'],[.3,1.5,.5,1.5,'holzhell'],[.5,1.5,.5,1.3,'holzdunkel']]);
    else if(pl.edge==='bande')put([[0,0,-.1,.35,alt('pink','violett',12),.6,.9],[-.1,.35,.1,.9,alt('pink','violett',12),.9,1],[.1,.9,.5,1.12,alt('pink','violett',12)],[.5,1.12,.95,.9,alt('pink','violett',12)],[.95,.9,1.1,0,alt('pink','violett',12),.9,.5],[-.06,.5,-.02,.62,'sternlicht']]);
    else if(deck){// deck with a thick edge; the railing leaves the open part of the sky bridge free
      const open=i=>openEdge(i),rail=(parts,o)=>b.along({from,to,s,line:wall,parts,skip:i=>open(i),...o});
      strip(b,from,to,s,()=>W+KB,wall,.02,'holzhell',skip);put([[0,.02,0,.3,'holz',.8],[0,.3,.5,.3,'holzhell'],[.5,.3,.62,-.9,'holzdunkel',1,.7],[.62,-.9,-1.2,-1.5,'holzdunkel',.6,.4],[.1,.3,.34,.36,line]]);
      strip(b,from,to,s,()=>0,()=>DECK-1.2,-1.5,'holzdunkel',skip,true);
      rail([[.05,.62,.05,.78,'messing'],[.05,.78,.4,.78,'messing'],[.4,.78,.4,.62,'messing'],[-.02,1.12,-.02,1.32,'gold'],[-.02,1.32,.46,1.32,'gold'],[.46,1.32,.46,1.12,'gold']]);
      for(let i=Math.ceil(from/8)*8;i<to;i+=8)if(!open(i)){const p=at(i,s*(wall(i)+.22),rampFloor(i,s*wall(i)));b.box(p.x,p.y+.3,p.z,[.24,1.1,.24],yawAt(i),'messing')}}
    // apron: ties the wall to the land outside
    if(!deck&&!tun)b.along({from,to,s,line:wall,skip,parts:[[.9,-.1,3.4,-1.1,i=>snowy(i)?'schnee':'fels',.7,.8],[3.4,-1.1,9.5,-4.6,i=>snowy(i)?'schnee':'moos',.8,.6]]})});
  // banked bends: the raised side stands on a stone foundation
  for(const k of BANKS)if(!isDeck(k.from))b.along({from:k.from-40,to:k.to+40,s:Math.sign(k.s),line:wall,parts:[[1,1,1.5,-6.5,i=>snowy(i)?'fels':'stein',.8,.45]]});
  tunnelBuild(b,PLACE.hoehle,{rib:'kristallviolett',wall:['felsdunkel','fels','felsdunkel','nacht'],crystal:true});
  tunnelBuild(b,PLACE.warte,{rib:'messing',wall:['nacht','tiefblau','nacht','tiefblau'],crystal:false});
  canyonWalls(b);rampsBuild(b);
  for(const pd of SEC.pads){const h=TRACK.floor(pd.i,pd.o);for(const sd of[-1,1]){const p=at(pd.i,pd.o+sd*(pd.w/2+.12),h);b.box(p.x,p.y,p.z,[.18,.1,6.3],yawAt(pd.i),'glut')}addLamp(...at(pd.i,pd.o,h+1).toArray(),'#ff9a3a',6,.5)}
  b.done(FM)}
// flat strip between two side offsets, level with the road's bank (down = seen from below)
function strip(b,from,to,s,o0,o1,y,m,skip,down=false){const step=down?8:4;for(let i=from;i<to;i+=step){const j=Math.min(to,i+step);if(skip&&(skip(i)||skip(j)))continue;const A=(k,o)=>{const e=s*o,v=at(k,e,y+rampFloor(k,e));return [v.x,v.y,v.z]},a=A(i,o0(i)),c=A(j,o0(j)),d=A(j,o1(j)),e=A(i,o1(i)),mm=typeof m==='function'?m(i):m;if((s>0)!==down)b.quad(a,c,d,e,mm);else b.quad(c,a,e,d,mm)}}
// a vault over the road: faceted inner skin, ribs with a glowing edge every 12 points, a portal at both ends
const VAULT=[[0,0],[.9,3.2],[.2,6.4],[-3.2,9.6],[-8.4,11.6],[-15.1,12.2]];
function tunnelBuild(b,pl,{rib,wall,crystal}){const from=pl.from,to=pl.to+1,H=crystal?1:.94;
  for(const s of[1,-1]){const L=i=>WL[idw(i)],bump=(i,k)=>crystal?(smoothNoise(i*.23+k*9,k*3.7+s)-.5)*1.5*(k>0&&k<5?1:.3):0;
    for(let i=from;i<to;i+=4){const j=Math.min(to,i+4);for(let k=0;k<5;k++){const A=(q,n)=>{const v=at(q,s*(L(q)+VAULT[n][0]+Math.max(0,bump(q,n))*(n<3?1:0)),VAULT[n][1]*H+(n>=3?Math.abs(bump(q,n)):0));return [v.x,v.y,v.z]};
        const m=wall[(k+Math.floor(i/4)*(crystal?1:0))%4],a=A(i,k),c=A(j,k),d=A(j,k+1),e=A(i,k+1),sh=.75+.25*smoothNoise(i*.7,k*2.3);if(s>0)b.quad(a,c,d,e,m,sh);else b.quad(c,a,e,d,m,sh)}}
    for(let i=from;i<=to;i+=12)for(let k=0;k<5;k++){const y=yawAt(i),e=q=>{const v=at(i,s*(L(i)+VAULT[q][0]-.25),VAULT[q][1]*H);return v},p=e(k),q=e(k+1),d=q.clone().sub(p),t=TG[idw(i)],w=i===from||i===to-(to-from)%12?1.1:.42,n=d.clone().cross(v3(t.x,0,t.z)).normalize().multiplyScalar(s*.5),V=(a,f,g)=>[a.x+t.x*f+n.x*g,a.y+n.y*g,a.z+t.z*f+n.z*g];
        const f1=[V(p,-w,1),V(p,w,1),V(q,w,1),V(q,-w,1)];if(s>0)b.quad(...f1,rib);else b.quad(f1[1],f1[0],f1[3],f1[2],rib);
        for(const z of[-1,1]){const g=[V(p,z*w,0),V(p,z*w,1),V(q,z*w,1),V(q,z*w,0)];if((s>0)===(z>0))b.quad(...g,'eisen');else b.quad(g[1],g[0],g[3],g[2],'eisen')}}
    // outer skin above the ground, so the vault is no paper wall from outside
    b.along({from,to,step:8,s,line:L,parts:[[2.2,-3,2.6,7,'felsdunkel',.6,1],[2.6,7,-3,12.4,'fels'],[-3,12.4,-L(from),14,'felshell']]})}
  if(crystal)for(let i=from+6;i<to;i+=18)for(const s of[1,-1])addLamp(...at(i,s*(WL[i]-1.2),4).toArray(),i/18&1?'#7feaff':'#c08cff',14,1.15,0);
  else starVault(b,from,to,H);
  for(const i of[from,to]){const d=i===from?-1:1;for(const s of[1,-1]){const A=(o,y)=>{const v=at(i,s*o,y);return [v.x+TG[idw(i)].x*d*.3,v.y,v.z+TG[idw(i)].z*d*.3]},w=WL[idw(i)];
      for(let k=0;k<5;k++){const f=[A(w+VAULT[k][0],VAULT[k][1]*H),A(w+6-k*.6,VAULT[k][1]*H*1.2),A(w+6-(k+1)*.6+VAULT[k+1][0]*.86,VAULT[k+1][1]*H*1.28),A(w+VAULT[k+1][0],VAULT[k+1][1]*H)];if((s>0)===(d<0))b.quad(f[1],f[0],f[3],f[2],crystal?'fels':'stein',.9);else b.quad(...f,crystal?'fels':'stein',.9)}}}}
// the observatory tunnel is a planetarium: stars on the vault, joined to constellations by thin lines
function starVault(b,from,to,H){for(const s of[1,-1]){let last=null;for(let i=from+3;i<to-2;i+=2){const r=smoothNoise(i*1.7,s*5.3),k=1+Math.floor(smoothNoise(i*.9+4,s*2.1)*3.99),f=.15+.7*smoothNoise(i*2.3,s*9.1);if(r<.4)continue;
      const A=q=>at(i,s*(WL[i]+VAULT[q][0]-.22),VAULT[q][1]*H-.1),p=A(k).lerp(A(k+1),f),u=A(k+1).sub(A(k)).normalize(),t=TG[idw(i)],z=.16+.75*r*r,P2=(a,e)=>[p.x+t.x*a+u.x*e,p.y+u.y*e,p.z+t.z*a+u.z*e],both=(w,x,y,q,m)=>{b.quad(w,x,y,q,m);b.quad(q,y,x,w,m)},m=i%5?'sternlicht':'kristall';
      both(P2(-z,0),P2(0,-z*.2),P2(z,0),P2(0,z*.2),m);both(P2(0,-z),P2(z*.2,0),P2(0,z),P2(-z*.2,0),m);
      if(last&&last.p.distanceTo(p)<9&&r>.5){const d=p.clone().sub(last.p).normalize(),w=.035;both([last.p.x-u.x*w,last.p.y-u.y*w,last.p.z-u.z*w],[p.x-u.x*w,p.y-u.y*w,p.z-u.z*w],[p.x+u.x*w,p.y+u.y*w,p.z+u.z*w],[last.p.x+u.x*w,last.p.y+u.y*w,last.p.z+u.z*w],'flieder')}last={p}}}}
// where the road breaks off at the canyon: rock face with crystal veins on both sides
function canyonWalls(b){for(const [i,d] of[[CANYON.from,1],[CANYON.to,-1]]){const t=TG[i],n=24,A=(k,y,r)=>{const o=(k/n*2-1)*24,v=at(i,o,y),q=d*(r+(smoothNoise(k*.9,y*.3+i)-.3)*2.4*(y<-.5?1:0));return [v.x+t.x*q,v.y,v.z+t.z*q]};
    const Y=[0,-1.2,-5,-11,-19,-30],R=[0,.5,-.4,-1.8,-3.6,-7];for(let k=0;k<n;k++)for(let q=0;q<5;q++){const a=A(k,Y[q],R[q]),c=A(k+1,Y[q],R[q]),e=A(k+1,Y[q+1],R[q+1]),f=A(k,Y[q+1],R[q+1]),m=q===0?'steinhell':(k*7+q*5)%11===0?'kristall':(k+q)%3?'fels':'felsdunkel',sh=[1,1,.8-q*.08,.8-q*.08];if(d>0)b.quad(a,f,e,c,m,[sh[0],sh[2],sh[2],sh[0]]);else b.quad(c,e,f,a,m,[sh[0],sh[2],sh[2],sh[0]])}
    for(const s of[1,-1])addLamp(...at(i,s*9,-6).toArray(),'#7feaff',16,1)}}
// ---------- Traumgipfel: what stands where (models: tools/forge/traum_natur.py, traum_bauten.py, traum_wunder.py) ----------
// near = metres with full detail, far = visible up to, lamps = [x,y,z,colour,reach,power,halo] in the model, big = keeps its range on weak phones
const WARM='#ffb45a',COOL='#7fdcff',ROSE='#ff8ad0';
const plant=(near,far)=>({near,far,shadow:false}),windows=(...w)=>w.map(([x,y,z])=>[x,y,z,WARM,9,.7]);
Object.assign(PROPS.kinds,{
  tanne:{near:48,far:430},tanneschnee:{near:48,far:430},kugelbaum:{near:48,far:380},kugelviolett:{near:48,far:380},wirbelbaum:{near:48,far:330},
  pilzblau:{near:60,far:420,lamps:[[0,8,0,COOL,17,.9]]},pilzpink:{near:60,far:420,lamps:[[0,6.6,0,ROSE,15,.9]]},pilze:{near:36,far:150,shadow:false,lamps:[[0,1.6,0,ROSE,6,.5]]},pilzeblau:{near:36,far:150,shadow:false,lamps:[[0,1.6,0,COOL,6,.5]]},
  busch:plant(34,190),buschviolett:plant(34,190),gras:plant(22,72),grasblau:plant(22,72),blumen:plant(24,90),blumenblau:plant(24,90),farn:plant(24,90),
  fels1:plant(44,260),fels2:plant(44,260),felsschnee:plant(44,260),kristalle:{near:46,far:260,shadow:false,lamps:[[0,1.6,0,COOL,11,1]]},kristallviolett:{near:46,far:260,shadow:false,lamps:[[0,1.6,0,'#b98cff',11,1]]},
  zapfen:{near:40,far:160,shadow:false,lamps:[[0,-1.4,0,COOL,7,.6]]},schneewicht:{near:50,far:200},berg1:{far:1500,big:1,shadow:false},berg2:{far:1500,big:1,shadow:false},wolke1:{near:120,far:1300,big:1,shadow:false},wolke2:{near:120,far:1300,big:1,shadow:false},
  laterne:{near:40,far:260,lamps:[[0,4.1,1.42,WARM,19,1.5,.25]]},laterneblau:{near:40,far:260,lamps:[[0,4.1,1.42,COOL,19,1.3,.25]]},sternpfosten:{near:36,far:320,shadow:false,lamps:[[0,2.3,0,'#ffe9b0',9,.8]]},
  flutlicht:{dark:1,near:80,far:700,big:1,lamps:[[0,20,1.6,'#e6efff',26,.25,.62]]},lichtkegel:{far:420,big:1,shadow:false},
  lichterbogen:{near:80,far:420,lamps:[-14,-7,0,7,14].map((x,k)=>[x,9.4,0,k%2?ROSE:WARM,15,.8])},startbogen:{dark:1,near:160,far:700,big:1,lamps:[[0,13.3,0,'#ffe9b0',26,.8],[-15,8,0,ROSE,15,.7],[15,8,0,ROSE,15,.7]]},
  tribuene:{near:70,far:560,big:1,lamps:[[-5,8.4,1,WARM,14,.9],[5,8.4,1,WARM,14,.9]]},wimpel:{near:60,far:240,shadow:false},pfeil:{near:60,far:260,shadow:false,lamps:[[0,2.2,.8,WARM,9,.7]]},pfeilrechts:{near:60,far:260,shadow:false,lamps:[[0,2.2,.8,WARM,9,.7]]},
  haus1:{near:62,far:480,lamps:windows([1.5,2.8,4.6],[-1.6,2.2,4])},haus2:{near:62,far:480,lamps:windows([-1.3,2.8,4.4],[1.4,2.2,3.8])},haus3:{near:62,far:480,lamps:windows([1.8,2.8,4.6],[-1.8,2.2,4])},haus4:{near:62,far:480,lamps:windows([-1.2,2.8,4.4],[1.2,2.2,3.8])},
  markt:{near:44,far:240,lamps:[[0,2.8,1.4,WARM,9,.9]]},markt2:{near:44,far:240,lamps:[[0,2.8,1.4,WARM,9,.9]]},brunnen:{near:44,far:240,lamps:[[0,4,0,COOL,12,1]]},muehle:{near:60,far:520},wandlaterne:{near:40,far:220,shadow:false,lamps:[[0,-.5,.9,WARM,15,1.2,.25]]},schloss:{dark:1,near:190,far:1100,big:1,lamps:[[0,24,26,WARM,60,.8,.2],[-24,12,10,WARM,40,.7,.2],[24,12,10,WARM,40,.7,.2]]},
  sternwarte:{dark:1,near:110,far:700,big:1,lamps:[[0,6,11,WARM,22,.9]]},pfeiler:{near:90,far:520},
  traumbaum:{dark:1,near:150,far:900,big:1,lamps:[[0,8,14,WARM,30,1.1],[13,14,-6,WARM,30,1.1],[-13,22,-6,ROSE,34,1],[0,40,0,ROSE,60,.7,.1]]},galgen:{near:80,far:380},
});
// a beam of light below every floodlight: an open cone, bright at the lamp, fading out (additive)
{const g=new T.CylinderGeometry(2.4,9.5,24,20,1,true).translate(0,-12,0).rotateX(-.42).translate(0,20.2,1.4),n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.fill(i<n/2?.085:0,i*3,i*3+3);g.setAttribute('color',new T.BufferAttribute(c,3));PROPS.own('lichtkegel',g);
 PROPS.kinds.lichtkegel.mat=new T.MeshBasicMaterial({color:'#cfe0ff',vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false})}

// ---------- helpers: positions beside the road, room that is already taken ----------
const deco=(()=>{let s=90210;const f=()=>(s=(s*16807)%2147483647)/2147483647;f.in=(a,b)=>a+(b-a)*f();f.of=L=>L[Math.floor(f()*L.length)];return f})();   // own random row: the world is the same in every race
const TAKEN=[],taken=(x,z,r)=>{for(const t of TAKEN){const d=t[2]+r;if((t[0]-x)**2+(t[1]-z)**2<d*d)return true}return false},take=(x,z,r)=>TAKEN.push([x,z,r]);
const faceRoad=(i,s)=>{const n=NL[idw(i)];return Math.atan2(-n.x*s,-n.z*s)};                          // the model's front (+z) looks at the road
const onWall=(i,s)=>at(i,s*(WL[idw(i)]+.42),rampFloor(i,s*WL[idw(i)])+1.3);                          // on top of the wall
// something standing on the land beside the road: o metres outside the wall, sunk a little
function beside(kind,i,s,o,{size=1,yaw=faceRoad(i,s),sink=.3,room=0,y=null,tint=null}={}){i=idw(i);const p=at(i,s*(WL[idw(i)]+o));if(LAND.d(p.x,p.z)<WL[idw(i)]+Math.min(o,2)-1.5)return null;p.y=y===null?LAND.h(p.x,p.z)-sink:EL[idw(i)]+y;PROPS.put(kind,p.x,p.y,p.z,yaw,size,tint);if(room)take(p.x,p.z,room);return p}
// light on the road without a lamp in sight
const pool=(i,o,color='#dfe8ff',reach=22,power=.75)=>{const p=at(i,o,6);addLamp(p.x,p.y,p.z,color,reach,power,0)};
const everyBoth=(from,to,step,f)=>{let k=0;for(let i=from;i<=to;i+=step,k++)f(i,k%2?1:-1,k)};
// ---------- Traumgipfel: stands full of fans, giant fans between them ----------
// A stand is the model "tribuene" (four ranks, 19.2 m) plus one block of the shared fan figures (world/crowd_fans.js).
const STAND_W=19.2,GIANTS=[];
function standAt(i,s,o,y=null){const p=at(i,s*o),n=NL[idw(i)],out=v3(n.x*s,0,n.z*s),along=v3(out.z,0,-out.x),h=y===null?EL[idw(i)]+.1:y;PROPS.put('tribuene',p.x,h,p.z,Math.atan2(out.x,out.z));
  const M=new T.Matrix4().makeBasis(along,v3(0,1,0),out);M.setPosition(p.x-out.x*.18,h,p.z-out.z*.18);CROWD.pieces.push({M,a:CROWD.pieces.length%3,x:p.x+out.x*4.8,z:p.z+out.z*4.8});take(p.x+out.x*5,p.z+out.z*5,11)}
// giant fan: body and two arms, waves when riders come (figures.js moves them)
function giantAt(kind,i,s,o,size=1,y=null){const p=at(i,s*o);GIANTS.push({kind,x:p.x,y:y===null?EL[idw(i)]-.4:LAND.h(p.x,p.z)+y,z:p.z,yaw:faceRoad(i,s),size,ph:GIANTS.length*1.7,ex:0});take(p.x,p.z,6*size)}
// festival straight: rows on both sides, a giant after every third stand; the lake stays visible on the left behind the finish
{const kinds=['baer','eule','katze','frosch'],step=33;let k=0;
 for(const s of[-1,1])for(let j=0,i=5222-N;i<206;j++){if(Math.abs(i)<14){i=20;continue}   // room for the arch
     if(j%4===3){giantAt(kinds[k++%4],i-3,s,WALL+10.5,1);i+=22;continue}
     if(s>0&&i>96){i+=step;continue}standAt(i,s,WALL+3.4);i+=step}
 // castle, village, last bend, ice field
 for(const [i,s] of[[2418,-1],[2452,-1],[2716,-1],[2748,-1],[4488,1],[4522,1],[4996,-1],[5196,1],[2098,-1],[2132,-1]])if(!TUN[i])standAt(i,s,WL[i]+3.2,EL[i]-.3);
 giantAt('katze',2500,1,WL[2500]+17,1.35,-1);giantAt('baer',2590,-1,WL[2590]+13,1.3,-1);giantAt('frosch',620,-1,WL[620]+13,1.15,-1);giantAt('eule',1400,1,WL[1400]+14,1.25,-1);giantAt('baer',1720,-1,WL[1720]+13,1.25,-1);giantAt('frosch',4600,1,WL[4600]+12,1.15,-1);giantAt('eule',4980,1,WL[4980]+16,1.3,-1);giantAt('katze',350,-1,WL[350]+14,1.2,-1)}
// ---------- Traumgipfel: buildings, lanterns, woods: everything that stands still (kinds and helpers: props.js) ----------
// ---------- landmarks ----------
{const c=at(0,0);PROPS.put('startbogen',c.x,c.y-.1,c.z,yawAt(0),1.1);
 // floodlights: festival, castle, ice field, village, last bend
 for(const [i,s] of[[5226,1],[5226,-1],[5320,1],[5320,-1],[24,1],[24,-1],[118,1],[118,-1],[212,1],[212,-1],[2420,-1],[2560,-1],[2690,-1],[4486,-1],[4560,1],[4640,-1],[4990,-1],[5090,-1],[5170,-1]]){const p=beside('flutlicht',i,s,within(i,PLACE.fest)||within(i,PLACE.fest2)?17:9,{room:4});if(p){PROPS.put('lichtkegel',p.x,p.y,p.z,faceRoad(i,s));pool(i,s*7);pool(i+12,s*2);pool(i-12,s*2)}}
 // arches of lights where a new place begins
 for(const i of[452,1246,2078,2392,4738,4990,5204]){const p=at(i,0,-.9);PROPS.put('lichterbogen',p.x,p.y,p.z,yawAt(i),(WL[i]+2.4)/18.4)}
 // castle on its rock inside the long bend, observatory on the hill over the tunnel
 {const x=-68,z=572,y=LAND.h(x,z);PROPS.put('schloss',x,y+7,z,Math.atan2(-60,60),1.18);take(x,z,40)}
 {const p=at(2846,3);PROPS.put('sternwarte',p.x,EL[2846]+15.4,p.z,yawAt(2846)+2.2,1.05);take(p.x,p.z,13)}
 // dream tree in the middle of the spiral
 {const x=-262,z=46;PROPS.put('traumbaum',x,LAND.h(x,z)+4,z,.6,1);take(x,z,25)}
 for(const h of SEC.hazards)if(h.kind==='pendulum'){const p=at(h.i,0,-.2);PROPS.put('galgen',p.x,p.y,p.z,yawAt(h.i),1)}
 // windmills by the lake and behind the village
 for(const [x,z,a] of[[52,214,-.9],[96,-186,.8],[-118,-262,2.6]]){PROPS.put('muehle',x,LAND.h(x,z)-.5,z,a,1.5);take(x,z,8);(PROPS.mills||(PROPS.mills=[])).push([x,LAND.h(x,z)-.5+9.4*1.5,z,a])}}

// ---------- light along the road: lanterns on the walls and railings, star posts on the open bridge, arrows in sharp bends ----------
for(let i=OPEN.from;i<=OPEN.to;i+=EDGE.gap)for(const s of[1,-1]){const p=at(i,s*EDGE.post,.25);PROPS.put('sternpfosten',p.x,p.y,p.z,yawAt(i))}
for(const pl of PLACES){if(pl.edge==='tunnel')continue;const kind=['grat','eis','warte'].includes(pl.id)?'laterneblau':'laterne';
  everyBoth(pl.from+8,pl.to-6,pl.id==='dorf'?16:24,(i,s)=>{if(TUN[idw(i)]||inGap(i+20)||inGap(i-20)||inGap(i)||openEdge(i))return;
    if(pl.edge==='bande')beside(kind,i,s,1.9,{y:-.5,size:1.15});
    else if(pl.edge==='zaun'){const p=at(i,s*(WL[idw(i)]+.4),.5);PROPS.put(i/48&1?'laterneblau':kind,p.x,p.y,p.z,faceRoad(i,s))}
    else if(isDeck(i)){const p=at(i,s*(WL[idw(i)]+.25),rampFloor(i,s*WL[idw(i)])+.3);PROPS.put(kind,p.x,p.y,p.z,faceRoad(i,s),.95)}
    else{const p=onWall(i,s);PROPS.put(kind,p.x,p.y,p.z,faceRoad(i,s),.95)}})}
for(const [i0,i1,s] of[[262,412,1],[1402,1612,-1],[1690,1880,1],[2430,2680,-1],[4620,4720,-1],[4830,4960,1],[5020,5170,1]])for(let i=i0;i<=i1;i+=30){const o=s*(WL[i]+2.2),p=at(i,o,rampFloor(i,s*WL[i])+.9);PROPS.put(s<0?'pfeil':'pfeilrechts',p.x,p.y,p.z,yawAt(i)+Math.PI+s*.5,1)}

// ---------- sky bridge: pillars ----------
for(let i=PLACE.bruecke.from+34;i<PLACE.baum.to-20;i+=i<3560?62:78){if(Math.abs(i-3408)<14)continue;const p=at(i,0,-1.4);let clear=true;for(let q=0;q<N;q+=4)if(Math.abs(idw(q-i+N/2)-N/2)>60&&(P[q].x-p.x)**2+(P[q].z-p.z)**2<17*17)clear=false;if(clear)PROPS.put('pfeiler',p.x,p.y,p.z,yawAt(i))}

// ---------- village: two rows of crooked houses, market, fountain, bunting ----------
{const H=['haus1','haus2','haus3','haus4'];let k=0;
 for(let i=4748;i<4982;i+=17)for(const s of[1,-1]){const m=H[k++%4];if((s>0&&i>4836&&i<4866)||(s<0&&i>4780&&i<4800))continue;beside(m,i+Math.round(deco.in(-2,2)),s,6.4+deco()*1.4,{size:1.12+deco()*.16,room:6,yaw:faceRoad(i,s)+deco.in(-.13,.13),sink:.9})}
 for(let i=4756;i<4990;i+=21)for(const s of[1,-1])beside(H[k++%4],i,s,19+deco()*4,{size:1.2+deco()*.3,room:6.5,yaw:faceRoad(i,s)+deco.in(-.4,.4),sink:1});
 for(let i=4770;i<4970;i+=26)for(const s of[1,-1])beside(H[k++%4],i,s,34+deco()*8,{size:1.3+deco()*.3,room:7,yaw:faceRoad(i,s)+deco.in(-.7,.7),sink:1.2});
 beside('brunnen',4851,1,8.5,{size:1.5,room:7,sink:.4});beside('markt',4838,1,5.2,{size:1.15,room:3});beside('markt2',4864,1,5.2,{size:1.15,room:3});beside('markt2',4790,-1,5,{size:1.15,room:3});beside('markt',4782,-1,5,{size:1.15,room:3});
 for(let i=4758;i<4980;i+=22){const p=at(i,0,9.6);PROPS.put('wimpel',p.x,p.y,p.z,yawAt(i)+deco.in(-.12,.12),1.12)}
 // single huts on the mountain road and around the castle
 for(const [i,s,o] of[[1286,1,9],[1350,-1,11],[1442,1,8],[1640,1,9],[1668,-1,9],[1930,1,10],[1990,-1,10],[2110,1,9],[2404,1,10],[2470,1,22],[2560,1,26],[2660,1,20],[2730,-1,9],[262,-1,12],[330,-1,16],[404,-1,12],[5030,-1,14],[5110,-1,14],[4500,1,13],[4660,1,14]])beside(H[k++%4],i,s,o,{size:1.25+deco()*.3,room:7,sink:1.1});
 for(let i=5230;i<5400;i+=34)for(const at0 of[i,i-5204]){const p=at(at0,0,11.4);PROPS.put('wimpel',p.x,p.y,p.z,yawAt(at0),1.34)}}

// ---------- observatory tunnel: lanterns on the walls ----------
for(let i=PLACE.warte.from+8;i<PLACE.warte.to-4;i+=24)for(const s of[1,-1]){const p=at(i,s*(WL[i]+.3),4.4);PROPS.put('wandlaterne',p.x,p.y,p.z,faceRoad(i,s),1.5)}

// ---------- crystal cave: crystals along the walls, more hanging from the vault ----------
for(let i=PLACE.hoehle.from+5;i<PLACE.hoehle.to-3;i+=5)for(const s of[1,-1]){if(deco()<.62){const o=s*(WL[i]+.35+deco()*.9),p=at(i,o,-.1);PROPS.put(deco()<.5?'kristalle':'kristallviolett',p.x,p.y,p.z,deco()*6,.75+deco()*.85)}
  if(deco()<.4){const o=s*deco.in(3,12),p=at(i,o,11.7-Math.abs(o)*.02);PROPS.put('zapfen',p.x,p.y,p.z,deco()*6,1.2+deco()*1.3)}}

// ---------- along the road: a dense, tidy border behind the walls and on the soft shoulders ----------
const BORDER={   // [model, share, size from, size to]
  fest:[['blumen',3,1,1.5],['blumenblau',2,1,1.5],['gras',3,1,1.6]],fest2:[['blumen',3,1,1.5],['blumenblau',2,1,1.5],['gras',3,1,1.6]],
  see:[['busch',3,.9,1.5],['blumen',3,1,1.7],['kugelbaum',1,.8,1.2],['pilze',1,.8,1.4],['grasblau',3,1,1.7]],
  wald:[['farn',3,1,1.7],['gras',3,1.1,1.8],['pilzeblau',2,.9,1.7],['pilze',2,.9,1.7],['busch',2,.8,1.4],['blumenblau',2,1,1.6],['fels1',1,.8,1.5]],
  serpentinen:[['fels1',2,.9,1.8],['felsschnee',3,.9,1.9],['tanneschnee',3,.8,1.3],['busch',1,.8,1.2],['schneewicht',.35,1,1.3]],grat:[['felsschnee',4,.9,1.9],['kristalle',1.4,.7,1.4],['kristallviolett',1.4,.7,1.4],['tanneschnee',1,.8,1.2]],
  schloss:[['buschviolett',4,.9,1.5],['blumen',2,1,1.6],['wirbelbaum',1.4,.9,1.4],['kugelviolett',1,.8,1.2],['kristallviolett',.8,.6,1]],
  eis:[['felsschnee',3,.8,1.5],['kristalle',2,.7,1.5],['tanneschnee',3,.8,1.3],['schneewicht',.6,1,1.4]],dorf:[['busch',3,.8,1.2],['blumen',3,1,1.5],['blumenblau',2,1,1.5]],ziel:[['busch',3,.9,1.4],['blumen',3,1,1.6],['kugelviolett',1,.8,1.2],['pilze',1,.8,1.3]]};
const pick=L=>{let t=0;for(const e of L)t+=e[1];let r=deco()*t;for(const e of L)if((r-=e[1])<=0)return e;return L[0]};
for(let i=0;i<N;i+=2)for(const s of[1,-1]){const id=placeAt(i).id,L=BORDER[id];if(!L||inGap(i)||inGap(i+8)||inGap(i-8))continue;
  const w=WL[i];
  if(GRASS[i]&&w>17.5&&deco()<.55){const o=deco.in(W+KB+1.2,w-.8),p=at(i,s*o,.02);PROPS.put(deco.of(id==='eis'?['felsschnee']:id==='wald'?['gras','farn','blumenblau','grasblau']:['gras','blumen','blumenblau']),p.x,p.y,p.z,deco()*6,id==='eis'?.4:.8+deco()*.5)}   // on the shoulder: only soft things
  if(deco()<.5){const [m,,a,b]=pick(L),o=1.9+deco()*deco()*7,p=at(i,s*(w+o)),big=/baum|tanne/.test(m)?1.6:.6;if(taken(p.x,p.z,big)||LAND.d(p.x,p.z)<w+1)continue;beside(m,i,s,o+(big>1?2:0),{size:deco.in(a,b),yaw:deco()*6.28,sink:.25})}}

// ---------- the land between and around: woods, meadows of mushrooms, rocks; everything by height, slope and distance to the road ----------
{const q=10.5,isle=[];for(let x=LAND.x0+70;x<LAND.x0+(LAND.nx-1)*LAND.g-70;x+=q)for(let z=LAND.z0+70;z<LAND.z0+(LAND.nz-1)*LAND.g-70;z+=q){
   const X=x+deco.in(-.42,.42)*q,Z=z+deco.in(-.42,.42)*q,d=LAND.d(X,Z);if(d<23||d>235)continue;const y=LAND.h(X,Z);if(y<-8)continue;const [sx,sz]=LAND.slope(X,Z),steep=Math.hypot(sx,sz);
   const wet=X>40&&y<LAKE.y+.5;if(wet)continue;const wood=fbm(X*.017+4,Z*.017+2,3),snow=snowAt(X,Z,y)>.5,near=sm((120-d)/90),want=sm((wood-.36)/.2)*(.4+.5*near);
   if(steep>.95||taken(X,Z,2.6))continue;
   if(steep>.62){if(deco()<.3)PROPS.put(snow?'felsschnee':deco()<.5?'fels1':'fels2',X,y-.6,Z,deco()*6,1.6+deco()*2.4);continue}
   if(deco()>want){if(deco()<.12*near+.03)PROPS.put(snow?'felsschnee':deco.of(['busch','buschviolett','fels2','pilzeblau','pilze']),X,y-.3,Z,deco()*6,1.2+deco()*1.4);continue}
   const r=deco(),big=1.05+deco()*.95;
   if(snow)PROPS.put(r<.9?'tanneschnee':'kristalle',X,y-.5,Z,deco()*6,r<.9?big*1.25:1.2+deco());
   else if(r<.5)PROPS.put('tanne',X,y-.4,Z,deco()*6,big*1.3,deco()<.3?'#c9d8ff':null);
   else if(r<.68)PROPS.put('kugelbaum',X,y-.3,Z,deco()*6,big);
   else if(r<.82)PROPS.put('kugelviolett',X,y-.3,Z,deco()*6,big);
   else if(r<.9)PROPS.put('wirbelbaum',X,y-.3,Z,deco()*6,big);
   else if(d<130)PROPS.put(r<.95?'pilzblau':'pilzpink',X,y-.6,Z,deco()*6,.8+deco()*.75);
   else PROPS.put('tanne',X,y-.4,Z,deco()*6,big*1.4)}
 // giants among the mushrooms: the light of the glowing forest
 for(let i=470;i<1015;i+=13)for(const s of[1,-1])if(deco()<.72){const o=5+deco()*16,p=at(i,s*(WL[i]+o));if(LAND.d(p.x,p.z)<WL[i]+3.5||taken(p.x,p.z,3))continue;beside(deco()<.55?'pilzblau':'pilzpink',i,s,o,{size:.9+deco()*1.15,yaw:deco()*6,sink:.8,room:3})}
 for(let i=2080;i<2392;i+=11)for(const s of[1,-1])if(deco()<.5)beside(deco()<.5?'kristalle':'kristallviolett',i,s,3+deco()*9,{size:1.5+deco()*2.2,yaw:deco()*6,sink:.6});
 // far mountains in a ring, banks of cloud between them
 for(let k=0;k<19;k++){const a=k/19*6.283+deco.in(-.1,.1),R=690+deco()*260,x=-120+Math.sin(a)*R,z=200+Math.cos(a)*R,moon=Math.abs(Math.atan2(Math.sin(a-Math.atan2(MOON.x,MOON.z)),Math.cos(a-Math.atan2(MOON.x,MOON.z))));PROPS.put(k%2?'berg1':'berg2',x,-46,z,deco()*6,(moon<.35?.75:1.15+deco()*.75))}
 for(let k=0;k<54;k++){const a=deco()*6.283,R=330+deco()*560,x=-150+Math.sin(a)*R,z=200+Math.cos(a)*R;if(LAND.d(x,z)<150)continue;PROPS.put(deco()<.5?'wolke1':'wolke2',x,-24+deco()*deco()*120,z,deco()*6,5+deco()*9)}}
// ---------- Traumgipfel: everything that moves by itself: obstacles, forest folk, giant fans, mills, balloons, boats, the sky whale ----------
const MOVING={sails:[],float:[],giants:[],lanterns:null,whale:null,uT:{value:0}};
// called when the models are there (live.js)
function figuresBuild(){const add2=(g,x,y,z,yaw=0,s=1)=>{g.position.set(x,y,z);g.rotation.y=yaw;g.scale.setScalar(s);S.add(g);return g};
  // obstacles (track/hazards.js moves h.m and h.ring)
  const ringG=new T.RingGeometry(.72,1,40).rotateX(-Math.PI/2),ringM=new T.MeshBasicMaterial({color:'#ffe08a',transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  for(const h of SEC.hazards){if(h.kind==='pendulum'){const c=at(h.i,h.c,h.piv),g=add2(new T.Group(),c.x,c.y,c.z,yawAt(h.i));h.m=PROPS.mesh('pendel');h.m.children[0].castShadow=true;g.add(h.m)}
    else if(h.kind==='roller'){h.m=new T.Group();const b=PROPS.mesh('schneekugel');b.children[0].castShadow=true;b.scale.setScalar(h.r);h.m.add(b);S.add(h.m)}
    else if(h.kind==='falling'){h.m=new T.Group();const b=PROPS.mesh('sternschnuppe');b.scale.setScalar(1.7);h.m.add(b);S.add(h.m);h.ring=new T.Mesh(ringG,ringM.clone());h.ring.renderOrder=2;S.add(h.ring)}
    else if(h.kind==='spring'){const p=at(h.i,h.o,rampFloor(h.i,h.o));h.m=add2(new T.Group(),p.x,p.y,p.z,yawAt(h.i));const b=PROPS.mesh('pilzfeder');b.scale.setScalar(h.r/2.1);h.m.add(b)}}
  // forest folk with lanterns
  SEC.critters.forEach((c,k)=>{for(let q=0;q<2;q++){const m=new T.Group(),b=PROPS.mesh('wicht');b.children[0].castShadow=true;b.scale.setScalar(1.05+q*.12);m.add(b);S.add(m);critters.push({m,i:c.i+q*16,lat:q?c.lo+1:c.hi-1,lo:c.lo,hi:c.hi,dir:q?1:-1,spd:1+.2*q,ph:k*2+q,hit:new Set(),x:0,y:0,z:0,hop:0,r2:3.2})}});
  // giant fans
  for(const f of GIANTS){const g=add2(new T.Group(),f.x,f.y,f.z,f.yaw,f.size),b=PROPS.mesh('riese_'+f.kind);g.add(b);const arms=[1,-1].map(s=>{const a=PROPS.mesh('arm_'+f.kind);a.position.set(s*3.3,6.9,.5);a.scale.x=s;g.add(a);return a});MOVING.giants.push({f,g,arms})}
  for(const [x,y,z,a] of PROPS.mills||[]){const s=PROPS.mesh('fluegel');MOVING.sails.push(s);add2(s,x+Math.sin(a)*3.35*1.5,y,z+Math.cos(a)*3.35*1.5,a,1.5)}
  // balloons over the valley, boats with lanterns on the lake
  [['ballon',60,74,250,1.5],['ballon2',-20,58,330,1.3],['ballon',-160,66,150,1.4],['ballon2',-330,74,330,1.7],['ballon2',90,40,-60,1.2],['ballon',-120,92,520,1.6],['ballon2',-420,60,120,1.6]].forEach(([m,x,y,z,s],k)=>{const g=add2(PROPS.mesh(m),x,y,z,k,s);MOVING.float.push({g,y,a:2.4,w:.22+k*.03,p:k*2,r:.03})});
  [[92,-10,.4],[118,60,2.1],[168,10,1.1],[80,104,2.8],[150,-70,.2],[206,70,3.6]].forEach(([x,z,a],k)=>{const g=add2(PROPS.mesh('boot'),x,LAKE.y+.1,z,a,1.25);MOVING.float.push({g,y:LAKE.y+.1,a:.12,w:.9,p:k*1.3,r:.05});addLamp(x,LAKE.y+4,z,WARM,16,1)});
  // sky lanterns that keep rising over the lake, the village and the castle
  {const n=90,e=PROPS.geo.himmelslaterne,g=e.g.clone(),im=new T.InstancedMesh(g,PROPS.mat,n);im.frustumCulled=false;im.userData.keep=true;MOVING.lanterns={im,e,L:Array.from({length:n},(_,k)=>{const c=[[120,20,110],[-160,-170,90],[-40,590,120],[-150,300,190],[-262,46,90]][k%5];return {x:c[0]+deco.in(-1,1)*c[2],z:c[1]+deco.in(-1,1)*c[2],y0:deco()*110,v:1.1+deco()*1.1,s:.9+deco()*1.1,p:deco()*6}})};S.add(im)}
  // the whale swims a wide loop around the sky bridge
  {const g=new T.Group(),b=PROPS.mesh('wal'),f=PROPS.mesh('walflosse');f.position.set(0,1.6,-15.2);g.add(b,f);g.scale.setScalar(1.9);S.add(g);MOVING.whale={g,f,b}}
  fireflies();snowfall()}
// glow worms over the forest floor and around the dream tree, all in one draw call; they wander in the shader
function fireflies(){const pos=[],a=[],spots=[];for(let i=470;i<1015;i+=4)for(const s of[1,-1])spots.push([i,s]);for(let i=3700;i<4460;i+=9)spots.push([i,1],[i,-1]);
  for(const [i,s] of spots){const p=at(i,s*deco.in(W-2,WL[i]+16),deco.in(.8,6.5));pos.push(p.x,p.y,p.z);a.push(deco()*6.28,.5+deco(),deco()<.3?1:0)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aK',new T.Float32BufferAttribute(a,3));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,uniforms:{uT:MOVING.uT,uH:{value:innerHeight*PR}},
    vertexShader:'attribute vec3 aK;uniform float uT,uH;varying vec4 vC;void main(){vec3 q=position+vec3(sin(uT*.6*aK.y+aK.x),sin(uT*.8*aK.y+aK.x*2.)*.6,cos(uT*.5*aK.y+aK.x*3.))*1.6;vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp(.34*projectionMatrix[1][1]*uH*.5/max(d,.1),1.5,26.);vC=vec4(mix(vec3(1.,.86,.35),vec3(.45,1.,.95),aK.z),(.35+.65*pow(.5+.5*sin(uT*1.7*aK.y+aK.x*5.),2.))*(1.-smoothstep(60.,130.,d)));}',
    fragmentShader:'varying vec4 vC;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vC.rgb*(pow(max(0.,1.-r),3.)*2.2+exp(-r*r*26.)*1.6)*vC.a,1.);}'}));m.frustumCulled=false;m.userData.keep=true;S.add(m);MOVING.fly=m}
// snow around the camera, only high up and on the ice (MOVING.snow fades it)
function snowfall(){const n=520,B=46,pos=new Float32Array(n*3),a=new Float32Array(n);for(let k=0;k<n;k++){pos.set([deco()*B,deco()*B,deco()*B],k*3);a[k]=deco()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('aK',new T.BufferAttribute(a,1));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uT:MOVING.uT,uC:{value:new T.Vector3()},uA:{value:0},uH:{value:innerHeight*PR}},
    vertexShader:`attribute float aK;uniform float uT,uH,uA;uniform vec3 uC;varying float vA;void main(){vec3 o=uC-${(B/2).toFixed(1)},q=position+vec3(sin(uT*.7+aK*30.)*1.4,-uT*(2.2+aK*1.8),cos(uT*.6+aK*20.)*1.4);q=o+mod(q-o,${B.toFixed(1)});vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp((.09+.08*aK)*projectionMatrix[1][1]*uH*.5/max(d,.1),1.,9.);vA=uA*smoothstep(1.5,5.,d)*(1.-smoothstep(16.,23.,d));}`,
    fragmentShader:'varying float vA;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(.92,.95,1.,smoothstep(1.,.2,r)*vA*.85);}'}));m.frustumCulled=false;m.userData.keep=true;S.add(m);MOVING.snow=m}
const showM=new T.Matrix4(),showQ=new T.Matrix4();
function figuresFrame(dt,t,f){MOVING.uT.value=t%5000;
  for(const s of MOVING.sails)s.rotation.z+=dt*.55;
  for(const o of MOVING.float){o.g.position.y=o.y+Math.sin(t*o.w+o.p)*o.a;o.g.rotation.z=Math.sin(t*o.w*1.3+o.p)*o.r;o.g.rotation.x=Math.cos(t*o.w*1.1+o.p)*o.r}
  // giants: calm sway, big waves while riders pass
  for(const {f:F,g,arms} of MOVING.giants){let near=0;for(const r of racers){const d2=(r.x-F.x)**2+(r.z-F.z)**2;if(d2<8100)near+=r.me?.8:.3}F.ex+=(Math.min(1,near)-F.ex)*Math.min(1,dt*2.2);const e=F.ex,w=t*(2+2.6*0)+F.ph,hop=Math.max(0,Math.sin(t*5.2+F.ph))*e;
    g.position.y=F.y+hop*.9*F.size;g.rotation.z=Math.sin(w*.9)*(.02+.05*e);g.scale.set(F.size*(1+.025*e*Math.cos(t*10.4+F.ph)),F.size*(1-.03*e*Math.cos(t*10.4+F.ph)),F.size);
    arms[0].rotation.z=-.15+Math.sin(w)*.1+e*(.1+Math.sin(t*6.4+F.ph)*.38);arms[1].rotation.z=.15+Math.sin(w+1)*.1-e*(.1+Math.sin(t*6.4+F.ph+.9)*.38);arms[0].rotation.x=arms[1].rotation.x=-.12*e}
  if(MOVING.lanterns){const {im,e,L}=MOVING.lanterns;for(let k=0;k<L.length;k++){const l=L[k],h=(l.y0+t*l.v)%130,fade=Math.min(1,h/8,(130-h)/14)*l.s;showM.makeScale(fade,fade,fade).setPosition(l.x+Math.sin(t*.2+l.p)*4,h+4,l.z+Math.cos(t*.17+l.p)*4);im.setMatrixAt(k,showQ.multiplyMatrices(showM,e.m))}im.instanceMatrix.needsUpdate=true}
  if(MOVING.whale){const a=t*.045+2.2,w=MOVING.whale,R=118,x=-150+Math.sin(a)*R*1.25,z=262+Math.cos(a)*R;w.g.position.set(x,62+Math.sin(t*.35)*5,z);w.g.rotation.set(-Math.cos(t*.35)*.06,Math.atan2(Math.cos(a)*1.25,-Math.sin(a)),Math.sin(t*.35)*.05);w.f.rotation.x=Math.sin(t*.9)*.35}
  if(MOVING.snow){const c=cam.position,u=MOVING.snow.material.uniforms,i=st.idx,on=TUN[idw(i)]?0:snowAt(c.x,c.z,LAND.h(c.x,c.z)+2);u.uC.value.copy(c);u.uA.value+=(on-u.uA.value)*Math.min(1,dt*1.5);MOVING.snow.visible=u.uA.value>.02}
  if(MOVING.fly){const i=idw(st.idx);MOVING.fly.visible=(i>380&&i<1100)||(i>3560&&i<4560)}}
// ---------- Traumgipfel: the lake ----------
// The water mirrors a picture of its real surroundings (a cube map taken once from the middle of the lake, before the race), broken up by
// moving waves; clear and turquoise at the shore, deep blue further out, with a glitter path below the moon and a foam line at the edge.
const LAKEW={mat:null,cube:null};
{const q=8,pos=[],dep=[],ix=[],id=new Map(),R=Math.max(LAKE.rx,LAKE.rz)*1.35;
 const V=(a,b)=>{const k=a+','+b;let i=id.get(k);if(i===undefined){i=pos.length/3;id.set(k,i);const x=LAKE.x+a*q,z=LAKE.z+b*q;pos.push(x,LAKE.y,z);dep.push(LAKE.y-LAND.h(x,z))}return i},n=Math.ceil(R/q);
 for(let a=-n;a<n;a++)for(let b=-n;b<n;b++){const c=[V(a,b),V(a+1,b),V(a+1,b+1),V(a,b+1)];if(Math.max(...c.map(i=>dep[i]))<-.4||pos[c[0]*3]<20)continue;ix.push(c[0],c[2],c[1],c[0],c[3],c[2])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aD',new T.Float32BufferAttribute(dep,1));g.setIndex(ix);
 LAKEW.cube=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,type:T.HalfFloatType});
 LAKEW.mat=new T.ShaderMaterial({uniforms:{uT:{value:0},uE:{value:LAKEW.cube.texture},uM:{value:MOON},uF:{value:new T.Color(NIGHT.fog)},uC:{value:v3(LAKE.x,LAKE.y+9,LAKE.z)}},
  vertexShader:'attribute float aD;varying vec3 vW;varying float vD;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vD=aD;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
  fragmentShader:`varying vec3 vW;varying float vD;uniform float uT;uniform samplerCube uE;uniform vec3 uM,uF,uC;
vec2 wave(vec2 p,vec2 d,float f,float s,float a){return d*cos(dot(p,d)*f+uT*s)*a;}
void main(){vec3 e=vW-cameraPosition;float dist=length(e);e/=dist;float k=1./(1.+dist*.012);
 vec2 p=vW.xz,n2=wave(p+sin(p.yx*.13+uT*.3)*2.,vec2(.8,.6),.9,1.5,.05)+wave(p+sin(p.yx*.21-uT*.2)*1.5,vec2(-.5,.86),1.7,2.1,.045)+wave(p,vec2(.2,-.98),3.4,2.9,.03)+wave(p+sin(p*.7)*.6,vec2(-.96,-.3),6.1,3.8,.022);
 vec3 n=normalize(vec3(n2.x*k,1.,n2.y*k)),r=reflect(e,n);r.y=max(r.y,.015);
 float fr=.06+.94*pow(1.-max(0.,dot(-e,n)),4.);
 vec3 q=normalize(r*180.+(vW-uC)*.5);vec3 mir=textureCube(uE,q,.6+dist*.004).rgb;
 float d=max(0.,vD);vec3 deep=vec3(.012,.03,.13),shal=vec3(.03,.32,.36),c=mix(shal,deep,1.-exp(-d*.42));
 c=mix(c,mir,clamp(fr+.12,0.,1.));
 float m=max(0.,dot(r,normalize(vec3(uM.x,uM.y*.9,uM.z))));c+=vec3(1.,.88,.66)*(pow(m,900.)*9.+pow(m,90.)*.55);
 float foam=smoothstep(.75,.0,vD+.18*sin(uT*1.1+p.x*.35+p.y*.27)+.12*sin(p.x*1.9-p.y*2.3+uT));c=mix(c,vec3(.55,.82,.95),foam*.55);
 float a=smoothstep(-.35,.15,vD);
 c=mix(c,uF,smoothstep(160.,1250.,dist)*.8);gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,transparent:true});
 const m=new T.Mesh(g,LAKEW.mat);m.userData.keep=true;m.name='lake';m.renderOrder=1;S.add(m);LAKEW.mesh=m}
// the mirror picture: everything around the lake, once, with the water itself hidden
function lakeMirror(){const c=v3(LAKE.x-40,LAKE.y+7,LAKE.z),cc=new T.CubeCamera(1,1600,LAKEW.cube),l=cam.position.clone();cc.position.copy(c);S.add(cc);LAKEW.mesh.visible=false;LAKEW.mat.uniforms.uC.value.copy(c);
  SKY.g.position.copy(c);PROPS.fill(c,()=>true);const sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;cc.update(R,S);R.shadowMap.autoUpdate=sh;LAKEW.mesh.visible=true;S.remove(cc);PROPS.last=null}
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
// ---------- Traumgipfel: last step of building the world: with every lamp known, road, edges and land get their light ----------
roadBuild({looks:LOOKS,lookAt:i=>placeAt(i).look,skip:inGap,tint:(i,o)=>(placeAt(i).look==='eis'?.7:1)*(1-.13*Math.exp(-(((Math.abs(o)-4.6)/2.1)**2)))});
edgesBuild();
landMesh(forgeMat({far:true,rim:.1}),landColour);
bakeStatic([SKY.g]);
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
const SFXDATA={"boom": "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", "bump": "SUQzBAAAAAABDlRJVDIAAAATAAADcG9wLW1lZGl1bS1idWJibGUAVFhYWAAAAEQAAANjb21tZW50AE9yaWdpbmFsIHByb2dyYW1tYXRpYyBzeW50aGVzaXM6IG5vIHJlY29yZGluZ3Mgb3Igc2FtcGxlcy4AVFNTRQAAAA8AAANMYXZmNjAuMTYuMTAwAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYwLjMxAAAAAAAAAAAAAAAAJAMqAAAAAAAABP/Y3ZcfAAAAAAAAAAAAAAAAAP/zYMQAHpkKRAlb2AAK6Iij2XLUvgplgyAmLj5nyEaMhGcEhgQOZyxnE0Z2dmc2ymCmBx82cOrmKgxlRkBkgxE/NfbTZUEQkxusCb2wmejJfYxAaMeGjFApCBAWYcHGGAiXDI0V1N37qRiNy+3UpKSk5XjEYpMN09Pb1G5fbeGNQIOKOL//8uoQCANDLYVgSHxiCEzInGNE0LNUTv/zYsQUJPlyVAmd8ABhAIKdNtTM36tk5Vh4ZJk1qrYiDAGhMehqXZklCFmLKJcbThvBlOgxmEABQZL7VRvOnZmK2DGYa4mBhPgwiQmi8VqpHR91+mC4DOQAWGAqASXyYE987Kf//g5mb3KasisXcf3///tygecmJ+TP7///6/////7lvus+2dM/0ihoJf26aJ4FAEwBAMwDAMwDAMv/82LEECMA/lAB3eABjq8Z+CQHMDQRMGQZMIQZMJQHBwvBApGCYLGP4ZGWYIGX4GGnq1Hl/WHu6qnHzCGcbUn/t4eOsB0aLG2CEZNOocgwaNzKI/MRhsxcGkzHhAoJMGg8weDzBoJBQHV3AKX5d8vGkWxORxB3GvuW/8v7UpKSw/44eeHh4/APD/joWCCiqlR5AgzQ85bOfj/4/6Oa//NixBQkQSZAAMa6hZLIERNE3OFPOxpOXWOrANOWBqkxsIEyIM81Oac2AN0wyKc1Dew3DPgzLW4xYz01+gQ4lZA3eO021I412KYyaToyaEYyXG0zFG8yXFkxnEcwnB8SCwwwAsLg8HAUHANPrRLulyS8KYrvT8MuS5L+xnH//9ZfvGZyCugoKdiKxmpLDuW9f/////5YxmGnZYEIgv/zYMQTItD98ADfuunMSAjXVY1SXNPhDCzCiMUIVcxzzfjGRRxOFSd85IHdTdklPOF4cI4Cz6jOSJRN1tj44GWADQ9H2MG8NwyEzmDUlYcNbk1AyAk/zMFG9M8gCczQQOTsBeDWmCzTMRjRhOjRI1jKYdjIcbTGETzC8AwYBA0Ai749O9qV//z2wGXMqGCI63qNYQCgGD8BDoNGkf/zYsQWHNEZ2AAPdNGXBHmUZ+GTl3nofMHgc4HRtyHLZSGdxNmKYhGJQhmIIuGFAsmHAxmJJLGHx+mNyNGxZAGr0Em2RnmFJdGeqOGXxJmBw3GaZ7GX4RHq7gB8ZsiCjBfNnbsTda9bwqWVHWn1y/WZho8zA2iJw4kEkFssiUPJgHwEVyrSUVUURnBgQmdnCbnH0G3/AzqAMxma5rL/82LEMhzROXwIZrDoAbdKbQIDnYiHBVMATZMwN5BENShe7a4NZXkvNXChYYEwkCjxhiARJqMtZbE772uM6MlilHZpqoZCYjAQSRaaWzqVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", "clang": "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", "hit": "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", "land": "SUQzBAAAAAABDlRJVDIAAAATAAADaW1wYWN0LWhlYXZ5LXNvZnQAVFhYWAAAAEQAAANjb21tZW50AE9yaWdpbmFsIHByb2dyYW1tYXRpYyBzeW50aGVzaXM6IG5vIHJlY29yZGluZ3Mgb3Igc2FtcGxlcy4AVFNTRQAAAA8AAANMYXZmNjAuMTYuMTAwAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAPAAAJ5QAiIiIiIiIyMjIyMjIyQUFBQUFBUVFRUVFRUWFhYWFhYWFxcXFxcXGBgYGBgYGBkZGRkZGRkaCgoKCgoLCwsLCwsLDAwMDAwMDA0NDQ0NDQ4ODg4ODg4PDw8PDw8PD///////8AAAAATGF2YzYwLjMxAAAAAAAAAAAAAAAAJAPwAAAAAAAACeVasf5TAAAAAAAAAAAAAAAAAP/zYMQAGylObAdPQAAkqhqAjgSAliZBtgEYJ9HCFiZoXu6vQ9RyGmdajj0ePNMYAQFg4XF7IMDsAACxQbg3PhCwFAaGbu//CJ+gu/7u8C58Im7wLi58EAQ4IBjE58u8MLeD74P//9YPn+IP//ggc//LoBAEAxg+D/DCAG0lV5rtk1BgkACoAlwNVHuEyKOcjWAYkzpp0bWEUScZ3f/zYsQiKLpevVeawACIOsxCqSif6CHSf6AX8gR35HHrDqzcddu3D8UdR/LlNedyLUE5nMSzDOGIzDMmnMpqN0Evp9X86TKgwtfVxu2cu2L/8w3jf/DDC5V+lwsfvPDmfM+Yc52zU7X73/w3+sc6uGt5fh+WsfrV+8+9ruGse4W0Gy/lViiRE3irui1//EMBk3LKiVQ7MT+BSspLsRr/82LEDyNhqqwX2UgD0agqUvdLqdyXepZNHbzdYOlFa83JUQkhPMkBImLrIWxCyhQoUIpErCSBEvizOoJQZpW1l/sJP+Xlfftb4+cMqMZfPeepRupXSwcr0kaDJg1VBl2Q62/4lhLS3tFlfjrkxF0upjvy7+tv/2XO8Xz//T+4mkbaFe1/1zcqOa4ZpQqbC8M0RlzecQCiMAV4u5lK//NixBEjKTqIDtvYWQBQZbGkPsfMWCX+Mdo1UOG6bBzClnIZBblg+StL/FLAHMS6AN5BJJflwI2LRUf5kfcWCN5da/YXV0NnsZvAztb1p2OgyzxVGPC9u8CX1d+0vf5iv1kQ7gD0UlA/hRKIvtJiSH6wYNIYhaE333tTRF0lyxVx/Xfy1L/9FKJcFQGV44b+l5vQXmDhGGAlBVlSZf/zYMQUJDnyaATiR0krxGRWJQlrA0AFbn0TSSwXolk2Sys5LZpaF6AZcCtrHC+S1UjlD3cTLUNfWJO66EVYVdl6mrwBGgMgqAlBZhxkYk0vFbxC0CUBjTaJZiGRWRdlfGAVjQmFKdzJRm1fzfJbsx/SYVs6YKNLzc7Fkl1k/9gve/6AJ5S6J8L6OzB4KzMVGzk6GTTwMzDQJSgIk//zYsQSJClmTADuHj1BN4cMCSD4kOKjgAOzZUQgCAkqyyQRBCqG4jgDOQv20kKkTLAThIaaQtkyFFwl5VjNyjCpRehelYLobKcL0uSyJmQhO8elX8yji2vXcjeWVltPVocly5rhwanNtzpuV9Pdq38tmwkxSf0hzKN3aov2+E69lmt+4U+mN2/2+94yMChDMCsZNVHzM0AFBQICQPP/82LEER/pekQA7hhcOElETi9iR6MC6mJCFizl2w7TrPZC1ZQqDINhpQZkCKxINsTrM9Xc1puzOWpJjQYpsvZlzlSa/Atogiwgni8Jy8TBBVpSbL7nnxKdjKxKJzK+14WdlmC0NI/s7VbVzWnEQmE540Ijrg0IQaOmft9dMDQhNPOnNA5lMpANBoTK3I7EgEJpJ6JjJvOSocsx4IGR//NixCEfgY4wAO4SlBi9qCJQsYOg6icKkRWQOWCVeylFFFFl6CdLdry+oZWtRKcxR70xWuPVBsoMkQHCkuuGgNBouGeVPCloikJiKlCrU65icdTVmga3x/vV51/0pBIqIgVaYsSuJQC76zE8aDY54D3GRTW7AsxQ6nuZQRQOjIBg1ZU6AdCkOOgU5cFIpA8KEmMKLAjAaHyAFPAB6P/zYMQzH2FaHADuXhkmgypAiixHCaRPCXgLx3DqGKbrw+HMnR4l1MBNpR4/UKGol6g1y83LHirEFwgMzmqryahQI1nuXC1d7mFUZRThXkSfkrS0+a/rtdUwLwwjCLd2MqUbMw6QQzAKAnMBoA8vopgDAB4ui+kwAgq3mDMIBSgURlBMMxRaSXYQmpUBhoFlqEqGy0aQrgoJWtPJIP/zYsREH0F2DAD2El1NFvorjAs+tV2lFlNqQ6JywhBFMFxAREZZCWHiClXECIgkxIlTVg0zcNuqlKX+yajeU6uztWOWG/0weAFDOlfaM0ggExzwEjBcBNMAcAU5HaAkYYCErXwUdNpAV5Q8rADSOWOwTyZJCkbR5o8oSK/rkpqCA4sFB4koGFBFmLYXEVKHn2jhPjuKRLKY7T5QCOX/82LEVx75UfgA9h440h6bXMRcJF4ucQp46/XWI00eM+h21vcLftMKF5I6AhdaWZLdKjDsGZMMlQc28COTHXCgMKADkwTQEj4cuOMMQkJZFwjKhO1W4KBWkoYwEIqZIo0CMLOSgiRqjFVwVkpWw85iIFuM9qV5pD1KolKdH6aSeTMhKkvdxTz+eDKyI5lgst4eILLSMywoM72DFkjf//NixGsemY3gAPYeODasXOPC3X49rf/vYlGuxLUCbgAIw/TNET1M+4WM5VyM8NTGSAKBq7E5Wz0VHQRtdrapyrsTpbk21CXUOVWK531aPSrVa6VyuVzpXNbpqV3/6u8k73vXvlhpITOrLKOtPCJ4dMiIGgECpZ4Uf//7OHWKCrpZ9ZYCVGngBuXKG8V6dykJxmgBUmMFAIOWcLlrPv/zYMSAGYDhyBb23hRA4IoCQIjR0FiAPkANBU4KjQVBUIACGxYLCMCQGIA1NhEISATKtCkoLsoiqgmEQ+CJwGiXshYoJhCeRTZldxrc+ST0NB0JQqZ+RO7v+hVgUFui2j8U3rI3FE0eYGbzBajJ4wq5MIsMadOxCex0CZ1BZpCgVIIhhUwUSF3CKZVwK7FNDNhyozIsPFGCFIIkCf/zYsSpGdFJhFzmkgiYgkK0FJjMh2IWAgDSASCRxLkhcA4UUUCRhBCY4cEFCMJgY8ZgI2l1EN04FJJ0oSUJyHFHRUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/82LE0R1hDHzIxrAIVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", "lock": "SUQzBAAAAAABE1RJVDIAAAAYAAADbWVjaGFuaWNhbC1sYXRjaC1saWdodABUWFhYAAAARAAAA2NvbW1lbnQAT3JpZ2luYWwgcHJvZ3JhbW1hdGljIHN5bnRoZXNpczogbm8gcmVjb3JkaW5ncyBvciBzYW1wbGVzLgBUU1NFAAAADwAAA0xhdmY2MC4xNi4xMDAAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAAAcAAAT/AENDQ0NDQ0NDQ0NDQ0NDY2NjY2NjY2NjY2NjY2OCgoKCgoKCgoKCgoKCgqGhoaGhoaGhoaGhoaGhocHBwcHBwcHBwcHBwcHB4ODg4ODg4ODg4ODg4OD//////////////////wAAAABMYXZjNjAuMzEAAAAAAAAAAAAAAAAkBAYAAAAAAAAE/09fPlwAAAAAAAAAAAAAAAAA//NgxAAdwuJoIUEwAof//xjHzHERERGeIiI/c8ghl3f7xEREZ7IEIiDCCEXe///97JkwGTJkyBCM/aP+55MBgMLT/iIiP/dkyZO/7uzyZNO7iIiIiIu98Z/4iP7u7iIiIiMuyZMnrRG3aYfEDuXBD/BAMaFg+D7ygIAgcTBAEAQB8HwfCqqYpj9bxKOiiqoEn/EKSDoxWA7IqRvK//NixBgkKl7S9YlIAAYTxGRk6JNpFIjYuYFgmADuM5PoxuWh7CGK2zvcUQCi+aOShc6zz1hz0D00bolPcDl58/zwmjc5PoUabk00u56NJBP/7P//74Jzns9+R2O9/6aSJAj73v4Yxi359LTNw8iG0PRFIHyjilAHHvSIXgCkg+yEEARK7kq6liPQAytCeYiSmPh4wWGwRRtjUaobD//zYsQXJLEexsPbeAEUJyM4emN2oxOS+fldqWSmn1SXbct4FH+2zTnpXtSsb1GnDIJGAAAJRQnXhWNd7ObZbPxnuW8uOa1pPi0mq7Ft8vwpYQUS67k7oqGaF5RGGPxN93XHWS4wuOt3wbJ/jfONNv5pr+Df/R2WNOLjf653DvlO4//N/hXH/+FqEK3watEwRMyRMOCiEEZMkZMEj6//82LEFCMaBpAM0FmIgzqhZy+T7Ub60cZoI1BrkwZB8GwfBsHOVB7kwc5XuVBrkwYtZaK1QCaM2ILEEakGJENXVK1RU3ql9q3/GaKNUcZ+M/R/RUDCIKFNCNhvsJ/hF/hNZoRo1nsxFYSgJRPaMHjOVpbiss2K/RFCT/oCnVxn/xhoRKBpFa03FU5ltl9DFFP7sQ6GEoNXiwrJodl1//NgxBcjM94AAM+pIC5f/////////6lb6Rt3C25mFG+6YHgGxg3gymGoFoY8YT5o3HImgEu+aUBXJgNhnAnTAomBMiCQIMhiAg4B3lp//////////SSRLxdIsK6CEMAK1A/X0DNjwFIIX2FwkWJ02R/////////////////+ktEyNkV0lbUABXQXdHFCsJqeEr/X56r6vxRx1cID//NixBkZ8gHmXg8VCMMDAQSwhem5XsZ/ux0kdGbhqYRAwKAqKTEX6s5Uvff/7qdNo82u82m////+meYNgJRCFiEMnfkkFl/9rErvY3X5Eqp7jpEqpTzpFpVQ/6kMFYAgoYGCDo6RyNWstlIyayWUjrZk5OjkrEETiGQBNFIqGkaB7JBmYH77toZUdCMjWWWzIylks//5f//////ssv/zYsRBGxIo8CwbBwlZY6GRGrKGBggYMFQNVEVplV+mmn/+mm3/TTV7+0VX/6qr//Kqr/9VVfqklUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "pad": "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", "pickup": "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zc4dFCrekS6O3vc60adLruXfxPx3UXHM1t/dPHVTUfFTW1oYljWspz31TWzPUptdXT6IG5apocrJduz2lSrHIzM0sLq4+yDrOWns1kA52RGhrW2MakFx1rmIqPUMaISn6kyweMlCIrG0eohjg+KEJy5JOcQj7Q4biAjGCCaaco+qvhFe26iEM9mMEOY7tVUXLQr/82DEjR7kFowYAtFQ236vRC+3bt6FjwyO22tFzDS05/6iPURTbMRL5NVsInUzs91em+U4yI053t+8acQmBQ4BR5i6iZrKsRq9vZONlA+vDbCEztyjFHLkw2LQqMO2QzWk8GJezruScokpahqlB+9WK6G6KlDuyof22Zi05esRLFBMRZWLNdjocrqaVjKVTsEDh0V0zfbeyCT6Wfj/82LEoBuUBogYAI1N0Pl32phIOCrCxEyh5990AnEtC3gjAksFDHYYUt3Bo8xZUzOMg6g75WxgIHwT1X7GRMaU35P/Mrp3bpm8rySeWd7N5S4yQ3r97M+8nlevnx/ML2TtbpWsLLNK9m6unZppH71qZp/O1Tol5JOiTZdMSudq50xmyhZ9j4DAF6PtLpouA/Va/7U/YXkjCjWF7Mze//NixMEXjBaEGgFFeEa2JXK5+rXr17z+QtCeYR9sqtVrEW52yq5Eq1XMTIrnfVrCfrpmfP5nr2ad8+lan75ifzPp1f//Ly1PP87/XzXRNje+Habss6JJJyLo/9iW9wVElcEt9Fo1stYBPAKiSTts6aokeAalqU24zeps5a+0XXLA5e0vincZ0BxmQs1ZVEHer0uFqrLcMa1rH6tnVP/zYMTyJdQWTAAAX6Day/WXcu/lVpaXC7Ldd3ytaypq8ZuXLVW9TWt449paXn5d3Z3haq2cVQZ5Zf//7ZZZY5//8ZWssdCP/4qhgoYGCDhBY6tZUdJ//+6lFZNJOE3IURUsdOF0COef/+5IlVlUk1F0EN//9RQoipY6cLlC6aSqyaS7BoEgCgMCoHA+CgXDA4TEJY6oucKgKAwKgv/zYsTpIJQGKAABsa3AeDgLggBYNAiIhkPDYgIyBBOrq6upRlGrhNyEiKljpQugRtuyykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/82LE9iLb9PAEANNQqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq", "pop": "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", "splat": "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d22avPjvjdv37WjTxs4z5SToyckxJLvLScnJooPBgEzvEw4mRO36d60pPTtYC1QkVjisiCvaT9QsaCLPa//9dQJKmBAIixfiJApB5F0cAJhSjnVxOTgnkk8jx2cJwzPZ02iOhR+F5QxWujedymwMQdDan06Zx0m8rO7J11AhCfbz6q5ragV8dyX/82DESTE0ElzRingAc4OaGOk+zqRQQHG+csDU/YzpQpKODftz3n3amqV7vGK3eLflXpVXK0vJ5v5VZdYc7ue3BX404XbN2bttCdX2u/bLeeZ//5v/J5v/5fP/5//3nnfS+ZETTzSyvHn76T//////////uv///+r+7////7p07///a2tXu//+6QAE5AgAAAhbIABe12MopQgHPDz/82LEEySBmnm1hdAAHmcoB2ARZ8Wc75il2DAheiOxhc3PrAAAMCTVmQdZX0r4AFzEsP+reNSxNGDFQKZ7ODm6j4iwW7LiNrCgYJAB81TUrYLeYhuQV8+oiUsa/K901AszI8SDxvPH/z33Dtmr+HL9JYv1LFODRIVBVR4sDTQVBp46Uf/y2+z//9YK6/2v0K5opyONy8BjTgZjfbm9//NixBEfubZYAcbAAbspvVqa1lq1TVuUtnLLPLdnmWfLX6tVaWW1HCROQWhgtUYxAYSPzElMgCY24OVQyoXQbRFQoZEEkQnoGIQoVI4p9K0K7YA/rE3rceaciHJztfuGde3bsaxtdd2GrjT23OVVX/0pXLyVVVv+oeqqnLiSUgbIIggdfEE1K0ZVNQmA8QgAhkEoHXBKXLlrAhFpkv/zYMQiH3HiMABiH0jMAhGw9ASEYpiSWce1daoqbTM0M1yqqtqKr9bfK9CwShMUSDx2mwSsaoOYO8OoWUCCbQcQC0AtAZgHYFKBlDlUgtw/ielhJUqDyOk5lyulLOsPIMMEAOH57kv+SnnK5xYSdmmwS1yJWU6JSREq9/30aiDY4EOAJg4FGgo05JqNIlI41PjaiJQAVgqIoKN05P/zYsQzHbJ56AAzxamNIsDJgEsJBt4li2ztSuBzLR+qliZvCjeVWrpaTs7Li0NYMoboixKA5iYhymcIcWJfG6TpDlcrma261tLNb///oYGMNhoURUsdOLoDZpCWKnC5QucLFSxU4XKIzBKREJY6ULlC5UsVLHShdAbEwpEQyHhsYEZAcOlipw6o2eDIWEI0HxgRiAjXUTSTqbiYEgr/82LETB5Z4MAISwOlgsKRMGsOBDEQ0PlrUMDaElJI5DyPQnkAexIH8dhJHIeROIY8EskHkapppBiVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV", "throw": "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", "tick": "SUQzBAAAAAABDFRJVDIAAAARAAADY2xpY2stY2xpcC1zb2Z0AFRYWFgAAABEAAADY29tbWVudABPcmlnaW5hbCBwcm9ncmFtbWF0aWMgc3ludGhlc2lzOiBubyByZWNvcmRpbmdzIG9yIHNhbXBsZXMuAFRTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABAAAAykAampqampqampqampqampqampqampqampqnJycnJycnJycnJycnJycnJycnJycnJycnM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7/////////////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDTgAAAAAAAAMppjMwQwAAAAAAAAAAAAAAAAD/82DEABeA5qgXSWAACwIye5z8EGLhQMEjlwuCZOoAcNt1CH9Nr16+85Sl5YOCQJBMcOwICJEdmZ/7CxevuUBAaCAIS63rD8H+sHz//wQcXPiMH1Ag4EDmUcJ//h//8uf+CDv4gOFP8Rh+IGAAAQAAohAAFQRC/hgHxYGdh5ybJnA4UBei1wARwbKJ4JkuH+LlEdCC9JnqDohAwAj/82LEMSxbIq1/kqABHA2xvC8QAiWRUtAYMAI/EJh3Dki3Huav5ASGMsyMEmebIJIqMFJskQccwqmyZ0QgFrNe7SkH2SRd1uoZ8cozl06TIrggoQpMzp4mTmtRNJPdn2//N6peMSYLhPlw8bs6KS00NSSjdBKiy6LVLpJLZakknRLyJAuS43ETEgqcTv+KgAgA3+tVVXaqSqqo5EFC//NixA8h2b5JZcbIAE3P/WNLS0tLS0tLS5fvHkSZUkMhKBgpkCpqxWal1NvHLKmlUajUajUapaXHHHmqams/+8atnHmX//cd0sptazwzwq8lOUa3NqAhYc4KzaBQSq6hqfCIqVSZMkVKLA0IiRIkqFAoDQNHa+saNf5Ik1tZX/+3fQ1f/TVwpgKEAFwy2siOfkR6aI16pRV9ymBg0P/zYsQXE7HeBkYIjPT9UVf0Vf1RF//cqTjSzLi8qclrypa1ERR6C0aNKKsEyPrFRb+LM/rbrFG/qF2fxTireLkXRZn8VUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "turbo": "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ZBX1SjdJtvrNVX/UoBOJJj22NVLlVSNYBRv/82LE+CXCDjASwwzY1hqVWcNS/pfqSqX7NW/hqSqR9WN/GZQFE6W8WD8JK7//K+TwVE7/hJnjQVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NixPEjEzX0BHmG7VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zYMRwAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "zap": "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"};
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
// ---------- fireworks over the lake, last lap only ----------
fireworkShow([4990,5090],({shell,rocket,GOLD,PALE,RUBY,PINK})=>{const CYAN=[.3,1.5,2.1,.85],VIO=[1.1,.5,2.1,.85];
  [[150,86,-60,.5,GOLD,PALE],[95,72,-10,1.0,CYAN,PALE],[175,98,10,1.5,PINK,GOLD],[110,80,60,2.1,VIO,CYAN],[60,64,100,2.6,GOLD,RUBY],[160,92,90,3.1,CYAN,PINK]].forEach(([x,y,z,t,a,b])=>{rocket([x,y,z],y,t,.7);shell([x,y,z],t,120,72,2.6,1.7,4.6,1,a,.3,1,b,.9)})});
// ---------- Traumgipfel: what happens on this track while the race runs (hooks of track/track_api.js) ----------
Object.assign(TRACK,{
  hemi:[1.35,1.15],
  grade:{sat:1.1,vig:.24,wb:[1,1,1.03],con:1.05,bloom:[.3,.55,.86]},
  step(dt){hazardsStep();walkersStep(dt)},
  rescueIdx:(r,i)=>i>=CANYON.from-26&&i<=CANYON.to+8?CANYON.land:i,   // over the canyon the guard carries on to the far side
  aiDodge:(r,lat,to)=>hazardsDodge(r,walkersDodge(r,to)),
  aiDrift:i=>i<CANYON.from-120||i>CANYON.land+40,
  frame(dt,t,f){SKY.tick(t,f);FORGE.time.value=t%1000;LAKEW.mat.uniforms.uT.value=t%5000;PROPS.tick();hazardsFrame(dt,t);walkersFrame(t);figuresFrame(dt,t,f)},
  load(job){for(const f of['natur','bauten','wunder'])job.glb('traum/'+f,g=>PROPS.models(g.scene))},
  ready(){PROPS.build();figuresBuild();lampHalos();lakeMirror()},
  tier(k){PROPS.scale=[1,.8,.62][k];PROPS.last=null},
  crowd:i=>within(i,PLACE.fest)||within(i,PLACE.fest2)||within(i,PLACE.ziel)?1:within(i,PLACE.dorf)||within(i,PLACE.schloss)?.5:0,
  section:i=>placeAt(i).name,
  map(line){for(const id of['mBrO','mBrW','mBr'])line(id,PLACE.bruecke.from,PLACE.bruecke.to);line('mTun',PLACE.hoehle.from,PLACE.hoehle.to)},
});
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
function throwTrap(r,type,fw){const fx=Math.sin(r.vh),fz=Math.cos(r.vh),s=fw?1:-1,d=fw?(type==='mine'?17:12):type==='oil'?6.5:type==='mine'?5.5:8,from=v3(r.x+s*fx*1.6,r.ey+1.4,r.z+s*fz*1.6),to=v3(r.x+s*fx*d,0,r.z+s*fz*d);to.y=EL[nearestXZ(to.x,to.z,r.idx)];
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
  if(openEdge(r.idx)){const n=NL[r.idx],t=TG[r.idx],sd=Math.sign(latOf(r))||1,a=(r.fvx*t.x+r.fvz*t.z)*.6,l=sd*Math.max(4,Math.min(6,sd*(r.fvx*n.x+r.fvz*n.z)));r.fvx=t.x*a+n.x*l;r.fvz=t.z*a+n.z*l;r.fside=sd}r.ground=false;r.air=false;r.dDir=0;r.dT=0;r.pick=false;r.boost=0;r.cap=0;r.falls=(r.falls||0)+1;r.resc=null;guardCall(r);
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
  if(r.ground&&r.y<-1){r.pitT=(r.pitT||0)+dt;if(r.pitT>.3){const {i,o,h,say}=TRACK.gapBack(r),pp=at(i,o);r.x=pp.x;r.z=pp.z;r.idx=i;r.y=h;r.vh=r.h=yawAt(i);r.slip=0;r.yr=0;r.spd=Math.max(16,r.spd*.4);r.dDir=0;r.dT=0;r.pick=false;r.pitT=0;r.recover=.8;lat=o;fl=h;r.vy=0;if(r.me){flash(say,'#9ff3ff');sfx('splat')}}}else r.pitT=0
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
  u.rope.visible=false;h.position.copy(hangPos(r,t));h.visible=true;h.rotation.y=r.vh;if(k==='hook'){if(!u.mesh)u.item.traverse(x=>{if(x.isMesh)u.mesh=x});if(u.mesh)u.mesh.morphTargetInfluences[1]=.5+Math.sin(t*3+r.id)*.5}}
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

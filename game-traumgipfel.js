// ---------- three.js and its helpers (vendor/, see the import map in index.html); build.py puts everything else behind these lines ----------
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
{
// ---------- version of the game and the address of its files ----------
// Raise BUILD for every version that goes live (phones keep old files otherwise); tools/build.py writes it into
// index.html and sw.js.
const BUILD = '27.0';
const fileUrl = path => 'assets/' + path + '?v=' + BUILD;
// ---------- renderer, scene, camera and the small helpers everybody uses ----------
const T = THREE;
const $ = id => document.getElementById(id);
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
let PR = Math.min(devicePixelRatio, 1.6);
R.setPixelRatio(PR);
R.info.autoReset = false;
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 0.9;
const S = new T.Scene();
const cam = new T.PerspectiveCamera(62, 1, 0.5, 1600);
S.fog = new T.Fog('#cfe9fb', 220, 900);

// ---------- helpers ----------
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0, ...o });
function add(geo, m, parent, x = 0, y = 0, z = 0, sh = true) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = sh;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const v3 = (x, y, z) => new T.Vector3(x, y, z);
const RB = (w, h, d, r, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);
const dm = new T.Object3D();
const softT = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
});
const flare = (c, s, parent, x, y, z, o = 0.9) => {
  const sp = new T.Sprite(
    new T.SpriteMaterial({
      map: softT,
      color: c,
      transparent: true,
      opacity: o,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  sp.scale.set(s, s, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
};
// the clock of everything that sways in the wind (flags, fans, leaves): one shared time value in the shaders
const WAVE = { value: 0 };
// ---------- the one material of everything that is modelled with tools/forge ----------
// These models carry no textures. Every vertex brings its colour (sRGB) and _mat = (roughness, metalness, glow, sway in
// the wind), so they stay sharp at any distance and world, riders, vehicles, wheels and items share the same shader and
// the same colour world (tools/forge/palette.py). aLit is the light of nearby lanterns, worked out while the scenery is
// built (world/lamplight.js); things without that attribute get none. Two versions: forgeMat() with reflections
// (riders, vehicles, items), forgeMat({far:true}) for scenery.
const FORGE = { time: { value: 0 }, rim: { value: new T.Color('#9db8ff') }, glow: { value: 2.4 }, gain: { value: 1 } };
const FORGE_VERTEX = `#include <common>
attribute vec4 _mat;attribute vec3 aLit;varying vec4 vForge;varying vec3 vLit;uniform float uForgeTime;`;
const FORGE_COLOR = `vec3 fcol=color.rgb;fcol=fcol*(fcol*(fcol*.305306+.682171)+.012523);
#if defined( USE_COLOR_ALPHA )
 vColor=vec4(fcol,1.);
#else
 vColor=fcol;
#endif
#ifdef USE_INSTANCING_COLOR
 vColor.rgb*=instanceColor.rgb;
#endif
vForge=_mat;vLit=aLit*aLit*9.;`;
const FORGE_SWAY = `#include <begin_vertex>
if(_mat.w>0.){vec3 fpos=vec3(0.);
#ifdef USE_INSTANCING
 fpos=instanceMatrix[3].xyz;
#endif
 float fph=uForgeTime*1.7+fpos.x*.21+fpos.z*.17;transformed.x+=sin(fph)*_mat.w*uSway;transformed.z+=cos(fph*.83+position.y)*_mat.w*uSway*.6;}`;
function forgeMat({ far = false, rim = 0.35, env = 0.7, sway = 0.6, ...o } = {}) {
  const m = far
    ? new T.MeshLambertMaterial({ vertexColors: true, ...o })
    : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: env, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {
      uForgeTime: FORGE.time,
      uRimC: FORGE.rim,
      uGlow: FORGE.glow,
      uGain: FORGE.gain,
      uRimS: { value: rim },
      uSway: { value: sway }
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', FORGE_VERTEX + 'uniform float uSway;')
      .replace('#include <color_vertex>', FORGE_COLOR)
      .replace('#include <begin_vertex>', FORGE_SWAY);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vForge;varying vec3 vLit;uniform vec3 uRimC;uniform float uRimS,uGlow,uGain;'
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(.05,vForge.x);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vForge.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*(vForge.z*uGlow+vLit);')
      .replace(
        '#include <opaque_fragment>',
        `{float fr=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight=outgoingLight*uGain+uRimC*(fr*fr*fr*uRimS*(1.-vForge.z));}
#include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'forge' + (far ? 'F' : 'N');
  return m;
}
// a part of a loaded file: its geometry and the place it had there (forge files store small whole numbers, the node
// scales them back)
const partMesh = (root, name) => {
  const o = root.getObjectByName(name);
  o.updateMatrix();
  return { geometry: o.geometry, material: o.material, matrix: o.matrix.clone() };
};
const partOf = (p, parent) => {
  const o = new T.Mesh(p.geometry, p.material);
  p.matrix.decompose(o.position, o.quaternion, o.scale);
  parent.add(o);
  return o;
};
// ---------- FAHRWERTE (v19, Fahrphysik neu in v23) – alles, was man beim Fahren spürt, an einer Stelle ----------
// Zum Feintunen nur hier Zahlen ändern, dann `python3 tools/build.py`. Gilt für alle zwölf Fahrer gleich (du und die
// KI).
// Einheiten: Meter, Sekunden, m/s (37,7 m/s ≈ 136 km/h), Winkel in Radiant (0,1 rad ≈ 6°).

// --- Tempo und Antritt ---
const MAX = 37.7; // Höchsttempo
const FAHR = {
  antritt: 36, // Schub aus dem Stand (m/s²): höher = spritzigerer Antritt
  // Schub kurz vor dem Höchsttempo: kleiner = weicheres Einlaufen (heute: 90 % nach 1,1 s, voll nach 2 s)
  antrittRest: 15,
  ausrollen: 6, // ohne Gas: so stark rollt es aus (m/s²); klein = rollt lange weiter
  bremse: 34, // Bremse (Pfeil runter oder S) in m/s²
  // nach einem Turbo: so schnell fällt das Tempo wieder aufs Höchsttempo (m/s²), Schwere halten ihren Schwung länger
  // (GEWICHT.schwung)
  ueberTempo: 26,
  gras: 0.4, // Gras: Höchsttempo minus 40 %
  grasRand: 1.6, // über so viele Meter blendet das Gras weich ein (kein harter Ruck an der Kante)
  grasBremse: 10, // so schnell bremst Gras auf sein Tempo herunter (m/s²)
  // --- Lenkung ---
  // Eingabe-Glättung beim Einlenken: höher = direkter (26 ≈ 40 ms, bis die Räder folgen; zappelt trotzdem nicht)
  lenkGlaett: 26,
  lenkZurueck: 18, // v23: Rückkehr zur Mitte beim Loslassen, etwas sanfter als das Einlenken (18 ≈ 55 ms)
  lenkKraft: 1.65, // Drehrate bei voll eingeschlagen (rad/s): höher = engere Kurven
  lenkTempo: 0.2, // bei Höchsttempo lenkt es um diesen Anteil ruhiger (0,2 = 20 % weniger) …
  // … und im Turbo noch etwas ruhiger (bis 125 % des Höchsttempos), damit Boosts kontrollierbar bleiben
  lenkTempoMax: 1.25,
  lenkFolgt: 15, // wie schnell die Drehung des Fahrzeugs der Lenkung folgt (Trägheit um die Hochachse)
  // Grip-Kurven (ohne Drift) kosten etwas Tempo: so lohnt sich Driften mit Mini-Turbo mehr (m/s² bei voll
  // eingeschlagen)
  kurvenBremse: 5,
  // --- Haftung (v23): die Lenkung dreht das FAHRZEUG, die Fahrtrichtung folgt ihm mit der Seitenhaftung des
  // Untergrunds (Tabelle UNTERGRUND).
  // Viel Haftung = fährt wie auf Schienen-nah, wenig = die Nase dreht vor, das Heck schiebt. Nie mehr Schräglage als
  // maxRutsch. ---
  // größter Winkel zwischen Nase und Fahrtrichtung ohne Drift (rad, ≈ 26°): so geht die Kontrolle nie ganz verloren
  maxRutsch: 0.45,
  luftLenk: 0.8, // in der Luft (Rampen) dreht sich die Nase so stark wie am Boden mal diesen Faktor …
  // … aber die Flugbahn folgt ihr nur träge (Anteil der Haftung am Boden): du zielst in der Luft und beißt bei der
  // Landung zu
  luftGrip: 0.12,
  luftSchub: 0.5, // in der Luft schiebt der Motor nur so stark (kein Tempoverlust, nur weniger Zuwachs)
  // --- Bodenhaftung und Sprünge ---
  schwerkraft: 27, // m/s² (echte Erde 9,8): hoch = kurze, satte Sprünge. Rampen über Lücken sind darauf abgestimmt
  kleben: 0.45, // Kuppen und Kanten bis zu dieser Höhe (m): bleibt am Boden statt abzuheben (Rampen ausgenommen)
  neigungFolgt: 10, // wie schnell sich das Fahrzeug sichtbar an Steigung und Gefälle ausrichtet
  neigungMax: 0.3, // größte sichtbare Neigung nach vorn/hinten (rad)
  // --- Drift (Werte seit v13.1, von dir als „top“ bewertet) ---
  hop: 2.6, // Hüpfer beim Driftstart (m/s nach oben, ≈ 19 cm, 0,24 s wie MK8)
  driftFolgt: 10, // wie schnell der Drift dem Stick folgt
  driftKick: 0.06, // Gegenlenken: so stark nimmt eine Stickbewegung im Drift die Richtung sofort mit
  driftWinkelLenk: 0.05, // so viel mehr/weniger Schräglage, wenn du enger/weiter lenkst
  driftRutschFolgt: 3.5, // wie schnell sich die Drift-Schräglage aufbaut (Drift-Einstieg)
  // v23: Drift kostet Tempo: Höchsttempo im Drift minus bis zu 3 % (eng mehr, weit weniger) – der Mini-Turbo zahlt es
  // zurück
  driftTempo: 0.03,
  // beim Loslassen übernimmt die Fahrtrichtung diesen Anteil der Drift-Schräglage (das Fahrzeug schießt leicht nach
  // innen raus)
  driftAusgang: 0.2,
  driftErholung: 6, // so schnell richtet sich die Nase danach gerade (1/s)
  nachDriftGrip: 0.6,
  nachDriftZeit: 0.3, // kurz nach dem Drift etwas weniger Seitenhaftung: weicher Übergang statt Einrasten
  // --- Windschatten: dicht hinter einem Gegner herfahren lädt einen kleinen Schub ---
  windAbstand: 16, // höchstens so weit hinter dem Gegner (m)
  windBreite: 1.7, // seitlich höchstens so weit daneben (m)
  windZeit: 1.1, // so lange dranbleiben, bis der Schub kommt (s)
  windDauer: 0.8, // Länge des Schubs (s)
  windMul: 1.15, // Schub-Tempo (1,15 = 15 % über Höchsttempo)
  windMinTempo: 0.6, // erst ab 60 % des Höchsttempos
  // --- Trick über einer Rampe: Landeboost, länger je länger der Flug war ---
  trickBoost: [0.4, 0.9], // Dauer nach einem kurzen und nach einem langen Flug (s)
  trickFlug: 1.5, // ab so vielen Sekunden in der Luft gibt es den vollen Boost
  trickMul: 1.24, // Tempo im Landeboost
  // --- Raketenstart: Gas drücken, wenn die „2“ erscheint ---
  startTempo: 12, // Tempo beim Losfahren (m/s)
  startDauer: 0.9, // Länge des Start-Turbos (s)
  startMul: 1.12 // Start-Turbo-Tempo (1,12 = 12 % über Höchsttempo)
};
// --- Drift-Charakter: wie ein Fahrzeug um die Kurve rutscht (VEHICLES[...].drift in garage.js wählt eine Art) ---
//   breit = Karts: das Heck schwingt weit aus, der Wagen schiebt erst nach außen und beißt sich dann in die Kurve
//   eng   = Bikes: kippt sofort hinein, zieht engere Bögen mit weniger Schräglage, lädt dafür etwas langsamer
// innen/mitte/aussen = Radius in Metern, je nachdem ob der Stick in die Kurve, neutral oder dagegen zeigt; winkel =
// Schräglage (rad);
// schub = Anteil der Kurve, der am Anfang noch fehlt (minus = Extra-Biss), schubZeit = so schnell verschwindet er (s);
// laden = Ladetempo
const DRIFTART = {
  breit: {
    txt: 'Kart: driftet weit, lädt schneller',
    innen: 36,
    mitte: 80,
    aussen: 220,
    winkel: 0.58,
    schub: 0.45,
    schubZeit: 0.2,
    laden: 1
  },
  eng: {
    txt: 'Bike: driftet eng, dreht sofort ein',
    innen: 31,
    mitte: 66,
    aussen: 190,
    winkel: 0.42,
    schub: -0.3,
    schubZeit: 0.18,
    laden: 0.93
  }
};
// v23 Drift-Ladung in Einheiten (Schwellen wie in der MK8DX-Tabelle bei Mini-Turbo-Stufe 18: 216 / 462 / 708).
// MK8 zählt pro Bild 2 (locker) oder 5 (fest) Einheiten; wir zählen stufenlos nach der tatsächlich gefahrenen Kurve:
// Einheiten pro 1/60 s = weit .. eng (proBild), mal Tempo-Anteil (unter tempoMin nichts, ab tempoVoll alles), mal
// Mini-Turbo-Wert.
// Ergebnis bei Stick neutral (R 80 m): blau ≈ 1,0 s, orange ≈ 2,1 s, lila ≈ 3,2 s ab dem Hüpfer (MK8-Video: 0,9–1,0 /
// 2,1–2,3 s); eng ≈ 25 % schneller, weit ≈ 20 % langsamer. Wand oder Stillstand: keine Ladung. Halten über die Stufe
// hinaus bringt nichts extra.
const LADUNG = { proBild: [3.2, 4.9], tempoMin: 10, tempoVoll: 24, miniAnteil: 0.5 };
const LV = [216, 462, 708]; // Einheiten bis Stufe 1/2/3 (blau, orange, lila)
const LVC = ['#3fa9ff', '#ff8a1f', '#c04dff'];
const LVN = ['Blauer', 'Oranger', 'Lila']; // Funkenfarben und Namen der Stufen
// Mini-Turbo je Stufe: [Dauer s, Tempo-Faktor, Schub 1/s]. Dauer = MK8 (38/106/174 Bilder bei 60 FPS = 0,633/1,767/2,9
// s).
// MK8 gibt allen Stufen dasselbe Tempo (×1,14 bei MT-Stufe 18); unser Faktor 1,25 ist eigene Skala (unsere
// Grundgeschwindigkeit und Kamera wirken ruhiger, 1,14 fühlte sich im Test zu schwach an). Die Stufen unterscheiden
// sich in Länge, Funken, Klang und Schub.
const BOOST = [
  [0.633, 1.25, 14],
  [1.767, 1.25, 16],
  [2.9, 1.25, 18]
];
// --- Treffer: was ein Item mit dem Fahrzeug macht, solange man benommen ist ---
// bis = langsamer wird er dadurch nicht (m/s), bremst = m/s², dreht = rad/s, schiebt = rutscht so schnell zur Seite
// (m/s)
const TREFFER = {
  slip: { bis: 9, bremst: 26, dreht: 13, schiebt: 3.2 },
  mine: { bis: 0.8, bremst: 95, dreht: 9 },
  drone: { bis: 0.8, bremst: 95, dreht: 9 },
  zap: { bis: MAX * 0.35, bremst: 55, dreht: 0 },
  tumble: { bis: MAX * 0.5, bremst: 45, dreht: 9 },
  ball: { bis: MAX * 0.3, bremst: 70, dreht: 11 }
};
// --- Wände ---
const WAND = {
  abprall: 0.05, // wie stark die Wand dich weg schubst (rad)
  verlust: 0.04,
  verlustWinkel: 0.8, // Tempoverlust: Grundwert + je steiler du reinfährst
  driftVerlust: 0.03,
  driftWinkel: 0.5, // dasselbe im Drift (weniger, damit lange Drifts an der Kante überleben)
  schleifen: 6
}; // Tempoverlust pro Sekunde beim Entlangschleifen
// --- Fahrer gegeneinander: jedes Fahrzeug = zwei Kreise (Radius r, Abstand o von der Mitte) ---
// turn = wie stark ein Rempler die Richtung dreht, loss = Tempoverlust
const CONT = { r: 0.95, o: 0.8, turn: 0.05, loss: 0.05 };
// v23 Gewicht = Fahrer × Fahrzeug × Reifen (statsOf). ref = Mittelwert. Schwer: schiebt andere weg, prallt weniger von
// Wänden ab, reagiert minimal träger beim Einlenken (lenk), federt bei Landungen tiefer ein. Leicht: agiler, wird
// leichter geschoben.
// Höchsttempo und Lenkradius hängen NICHT am Gewicht (das tun tempo/lenk), damit beide Klassen Spaß machen.
// Hochzahlen: 0 = Gewicht egal, 1 = doppelt so schwer wirkt doppelt so stark
const GEWICHT = { ref: 1.15, lenk: 0.25, wand: 0.5, lande: 0.5, schwung: 0.6, hang: 0.5 };
// --- Berg und Tal: bergab wird es schneller, bergauf langsamer (Schwere merken beides mehr: GEWICHT.hang) ---
const GEFAELLE = {
  tempo: 1.1, // je 1 % Steigung so viel % Höchsttempo weniger, bergab genauso viel mehr
  zug: 27, // so stark zieht der Hang beim Anfahren und Ausrollen (m/s², mal Steigung)
  turbo: 0.4
}; // im Turbo zählt der Berg nur so viel: er zieht dich hinauf
// --- Steilkurven: Wer zur tieferen Seite lenkt, hat mehr Halt und kommt enger herum; nach oben hinaus lenkt es sich
// schwerer ---
// Lenkkraft je Neigung (0,15 = 15 %), und so viel weniger kostet die Kurve Tempo
const STEIL = { hinein: 1.7, hinaus: 0.7, bremse: 5 };
// --- Untergründe (v23): seite = Seitenhaftung (1/s, wie schnell die Fahrtrichtung der Nase folgt), laengs =
// Antritt/Bremse,
// lenk = Drehfreude, drift = wie fest der Drift greift, tempo = Höchsttempo. Traktion der Fahrer mildert alles außer
// Asphalt.
// Asphalt: Strecke. nass: Regen-Item (Wetterumschwung). erde: Gras/Seitenstreifen (dazu FAHR.gras fürs Tempo). schnee,
// eis: Traumgipfel
//     (welcher Untergrund wo liegt, sagt jede Strecke mit surface(i) in ihrer layout.js). ---
const UNTERGRUND = {
  asphalt: { seite: 36, laengs: 1, lenk: 1, drift: 1, tempo: 1 },
  nass: { seite: 11, laengs: 0.85, lenk: 0.85, drift: 0.8, tempo: 0.97 },
  erde: { seite: 14, laengs: 0.8, lenk: 0.9, drift: 0.85, tempo: 1 },
  schnee: { seite: 12, laengs: 0.85, lenk: 0.95, drift: 0.85, tempo: 0.985 },
  eis: { seite: 5.5, laengs: 0.7, lenk: 0.95, drift: 0.72, tempo: 1 }
};
const UNTERGRUND_WECHSEL = 7; // so schnell gehen die Werte ineinander über, wenn der Untergrund wechselt (1/s)
// Werte der Fahrer, Fahrzeuge und Räder: src/config/garage.js (statsOf multipliziert sie)
// --- Kamera ---
const CAM = {
  d: 6.6,
  h: 3.7,
  la: 8,
  ly: 0.4,
  fov: 60, // Abstand, Höhe, Blickpunkt voraus, Blickhöhe, Blickfeld (Grad)
  fovTempo: 3,
  fovTurbo: 1.5,
  fovKick: 6,
  fovKapsel: 6, // Blickfeld weiter: mit Tempo, im Turbo, kurzer Stoß am Turbo-Start, Turbo-Kapsel
  zug: 0.022,
  zugMax: 0.8,
  turboZurueck: 0.45,
  federn: 3.5, // Kamera bleibt beim Beschleunigen etwas zurück, kommt beim Bremsen näher, im Turbo weiter weg
  landeDip: 0.32, // Kamera federt bei der Landung nach unten (m bei harter Landung)
  driftDreh: 0.5, // Kamera dreht im Drift so stark mit (Anteil der Schräglage)
  vorausschau: 0.36, // Kamera schwenkt schon vor der Kurve mit (Anteil; 0,3 = vorher)
  kurvenNeigung: 0.5, // in Steilkurven neigt sich das Bild mit (Anteil der Straßenneigung)
  turboRuck: 0.12,
  wackeln: 0.2
}; // kleines Wackeln beim Turbo-Start (s); Ausschlag bei einem harten Treffer (m)
// --- Gewicht durch Optik (nur Zeichnung, die Steuerung wird nie verzögert) ---
const OPT = {
  rollKurve: 0.0017,
  rollDrift: 0.03,
  rollMax: 0.11, // Auto-Karosserie neigt sich mit der Fliehkraft, im Drift etwas mehr
  fahrerKurve: 0.09,
  fahrerLenk: 0.05,
  fahrerDrift: 0.1,
  fahrerMax: 0.26, // Fahrer im Auto lehnt sich in die Kurve
  bikeKurve: 0.32,
  bikeDrift: 0.14,
  bikeMax: 0.6, // Bikes legen sich in die Kurve
  spuren: 900, // Anzahl Reifenspur-Stücke auf der Strecke
  // v19.1 mehr Leben (alles nur Zeichnung):
  radLenk: 0.42,
  radLenkBike: 0.2, // so weit schlagen die Vorderräder sichtbar ein (rad)
  fahrerFeder: 70,
  fahrerDaempf: 14, // Fahrer lehnt sich leicht verzögert rein und schwingt kurz nach (Feder / Dämpfung)
  rollDaempf: 12, // Karosserie-Roll federt nach (kleiner = schwingt mehr)
  driftExtra: 0.06,
  driftExtraLenk: 0.02, // im Drift zeigt das Modell stärker in die Kurve als die echte Fahrtrichtung (rad)
  driftFeder: 90,
  driftDaempf: 16, // Heck schwingt beim Driftstart erst mit Ruck raus, dann ruhiges Gleiten
  wippen: 0,
  wippenLenk: 0,
  wippenHz: 7, // Wippen im Drift, mehr je stärker gelenkt
  nickAcc: 0.0035, // Nase hebt beim Antritt, taucht beim Bremsen
  turboNicken: 0.9,
  turboSitz: 0.12, // Mini-Turbo: Nase hebt sich, Fahrer wird in den Sitz gedrückt
  vibAsphalt: 0.002,
  vibStein: 0.01,
  vibGras: 0.016, // Fahrbahn-Vibration bei Tempo je Untergrund
  funkenMit: 0.85, // Driftfunken fliegen so stark mit dem Fahrzeug mit (1 = kleben am Rad, wie MK8; 0 = lange Spur)
  rauch: 0.55, // Größe der Driftrauch-Puffs (nur bis die ersten Funken kommen, wie MK8)
  kopfKurve: 0.9,
  kopfGegner: 0.5,
  kopfMax: 0.05
}; // Kopf schaut in die nächste Kurve und zu Gegnern direkt neben dir

// Turbo-Flamme hinten (dezent, damit die Driftfunken das Auffälligste bleiben)
// Länge m, Radius m, Extra-Länge beim Turbo-Start, Helligkeit, Neigung nach oben (rad), Glut-Größe an der Düse,
// Funken-Anteil pro Bild
const FLAMME = { laenge: 1.3, breite: 0.15, kick: 0.7, hell: 1.3, hoch: 0, glut: 1, funken: 0.35 };
// ---------- everything you can choose in the garage: riders, vehicles, wheels ----------
// Driving values multiply: rider x vehicle x wheels (statsOf). 1 = standard; a value that is not named is 1. The steps
// stay small on purpose: every set can win, but each one asks for another way of driving.
// tempo = top speed, antritt = acceleration, lenk = handling, gewicht = weight (pushes others, is pushed less, turns in
// a little later),
// mini = length of the drift turbo, traktion = grip off the road, erholung = time dizzy after a hit (smaller = tougher)
// file = model in assets/models (riders) or assets/models/fahrzeuge (vehicles, wheels); how they are built:
// tools/forge/README.md

// scale and face only for the two riders with their own scanned-in body; all others are built in metres
// (tools/forge/fahrer.py)
const RIDERS = {
  AyVe: {
    file: 'ayve2/ayve_game',
    col: '#7b3cff',
    vehicle: 'ayve',
    wheels: 'ayve',
    scale: 1.52,
    txt: 'Flinker Drifter: starker Antritt und Mini-Turbo',
    v: { gewicht: 1.3 }
  },
  Fenn: {
    file: 'fahrer/fenn',
    col: '#ff8a3a',
    vehicle: 'fuchs',
    wheels: 'stern',
    txt: 'Flink aus jeder Kurve',
    v: { antritt: 1.02, lenk: 1.01, gewicht: 1.15, traktion: 1.02 }
  },
  Orbi: {
    file: 'fahrer/orbi',
    col: '#8c5cff',
    vehicle: 'untertasse',
    wheels: 'schwebe',
    txt: 'Sicher und stabil, schnell wieder fit',
    v: { antritt: 1.01, lenk: 1.01, gewicht: 1.2, traktion: 1.03, erholung: 0.95 }
  },
  Basalt: {
    file: 'fahrer/basalt',
    col: '#ffb14a',
    vehicle: 'magma',
    wheels: 'slick',
    txt: 'Schwerer Brocken: träge beim Anfahren, schiebt alle weg',
    v: { tempo: 1.0025, antritt: 0.96, lenk: 0.98, gewicht: 1.35, mini: 0.964, traktion: 1.05, erholung: 0.9 }
  },
  'Queen Sirin': {
    file: 'sirin2/sirin_game',
    col: '#e9c24a',
    vehicle: 'sirin',
    wheels: 'sirin',
    scale: 1.7415,
    txt: 'Hohes Tempo, gemächlicher Antritt',
    v: { tempo: 1.0025, antritt: 0.985, lenk: 0.995, gewicht: 1.2, mini: 1.018, traktion: 0.98 }
  },
  Nori: {
    file: 'fahrer/nori',
    col: '#2cc0c4',
    vehicle: 'tauchboot',
    wheels: 'zahn',
    txt: 'Wendig und spritzig',
    v: { tempo: 0.995, antritt: 1.02, lenk: 1.03, gewicht: 1.05, erholung: 1.03 }
  },
  Vela: {
    file: 'fahrer/vela',
    col: '#b98cff',
    vehicle: 'falter',
    wheels: 'kristall',
    txt: 'Leicht wie eine Feder, gleitet durch jede Kurve',
    v: { lenk: 1.01, gewicht: 1, mini: 1.036, traktion: 0.97 }
  },
  Kobalt: {
    file: 'fahrer/kobalt',
    col: '#3f6bff',
    vehicle: 'sternross',
    wheels: 'stern',
    txt: 'Hohes Tempo, aber träge in Kurven',
    v: { tempo: 1.0075, antritt: 0.98, lenk: 0.98, gewicht: 1.25, traktion: 0.98, erholung: 0.97 }
  },
  Knospa: {
    file: 'fahrer/knospa',
    col: '#ff8fd0',
    vehicle: 'ranke',
    wheels: 'stollen',
    txt: 'Leicht und wendig, zu Hause auf der Wiese',
    v: { tempo: 0.995, antritt: 1.02, lenk: 1.02, gewicht: 0.95, mini: 1.036, traktion: 1.05, erholung: 1.05 }
  },
  Riff: {
    file: 'fahrer/riff',
    col: '#ff4f7d',
    vehicle: 'rochen',
    wheels: 'feder',
    txt: 'Der stärkste Antritt am Start',
    v: { antritt: 1.04, gewicht: 1.05, traktion: 0.97 }
  },
  Miso: {
    file: 'fahrer/miso',
    col: '#c9a0ff',
    vehicle: 'roller',
    wheels: 'ballon',
    txt: 'Kurvenkünstler mit langem Drift-Turbo',
    v: { tempo: 0.995, lenk: 1.03, gewicht: 1, mini: 1.054 }
  },
  Zapp: {
    file: 'fahrer/zapp',
    col: '#ffd23a',
    vehicle: 'blitz',
    wheels: 'kristall',
    txt: 'Blitzstart, aber leicht und empfindlich',
    v: { tempo: 0.995, antritt: 1.04, lenk: 1.02, gewicht: 0.92, mini: 1.036, traktion: 0.96, erholung: 1.07 }
  }
};

// drift:'eng' = bike: tips straight into the bend; without it a kart that swings its tail out (DRIFTART,
// config/fahrwerte.js)
const VEHICLES = {
  ayve: {
    name: 'AyVe-Flitzer',
    txt: 'Beschleunigt stark und liebt Drifts',
    v: { tempo: 0.995, antritt: 1.05, lenk: 1.03, mini: 1.09, gewicht: 0.85 }
  },
  fuchs: {
    name: 'Fuchspfote',
    txt: 'Ausgewogener Buggy für jeden Weg',
    v: { antritt: 1.02, lenk: 1.01, traktion: 1.06 }
  },
  untertasse: {
    name: 'Untertasse',
    txt: 'Liegt ruhig und lenkt weich',
    v: { lenk: 1.03, mini: 0.982, traktion: 1.05 }
  },
  magma: {
    name: 'Magmakessel',
    txt: 'Schwer, schnell und kaum aufzuhalten',
    v: { tempo: 1.01, antritt: 0.95, lenk: 0.975, gewicht: 1.15, mini: 0.964 }
  },
  sirin: {
    name: 'Königswagen',
    txt: 'Zieht auf der Geraden davon',
    v: { tempo: 1.0125, antritt: 0.965, lenk: 0.985, gewicht: 1.04, mini: 1.018, traktion: 0.96 }
  },
  tauchboot: {
    name: 'Tiefseeboot',
    txt: 'Schwer genug für jede Rempelei',
    v: { antritt: 0.99, gewicht: 1.1, traktion: 1.08 }
  },
  falter: {
    name: 'Nachtfalter',
    drift: 'eng',
    txt: 'Leichtes Bike mit langem Drift-Turbo',
    v: { tempo: 1.005, lenk: 1.015, gewicht: 0.85, mini: 1.054, traktion: 0.94 }
  },
  sternross: {
    name: 'Sternross',
    drift: 'eng',
    txt: 'Schnelles, schweres Bike',
    v: { tempo: 1.01, antritt: 0.97, lenk: 0.985, gewicht: 1.02 }
  },
  ranke: {
    name: 'Blütenranke',
    drift: 'eng',
    txt: 'Wendiges Bike, auch neben der Straße stark',
    v: { tempo: 0.9925, antritt: 1.02, lenk: 1.025, gewicht: 0.92, mini: 1.018, traktion: 1.1 }
  },
  rochen: {
    name: 'Rochen',
    drift: 'eng',
    txt: 'Flaches Bike mit gutem Antritt',
    v: { tempo: 1.005, antritt: 1.02, lenk: 0.995, gewicht: 0.88, traktion: 0.95 }
  },
  roller: {
    name: 'Laternenroller',
    drift: 'eng',
    txt: 'Dreht auf der Stelle, dafür weniger Tempo',
    v: { tempo: 0.99, antritt: 1.03, lenk: 1.04, gewicht: 0.88, mini: 1.054 }
  },
  blitz: {
    name: 'Blitzlicht',
    drift: 'eng',
    txt: 'Schießt los wie ein Funke',
    v: { antritt: 1.06, gewicht: 0.82, mini: 1.036, traktion: 0.92 }
  }
};

const WHEELS = {
  ayve: {
    name: 'Flitzerräder',
    txt: 'Klein und spritzig',
    v: { antritt: 1.025, lenk: 1.01, mini: 1.054, gewicht: 0.95 }
  },
  stern: { name: 'Sternfelgen', txt: 'Von allem genau richtig', v: {} },
  slick: {
    name: 'Glattreifen',
    txt: 'Mehr Tempo, auf der Wiese rutschig',
    v: { tempo: 1.0075, antritt: 0.985, traktion: 0.82, gewicht: 1.03 }
  },
  stollen: {
    name: 'Stollenreifen',
    txt: 'Beißen sich durch Gras und Regen',
    v: { tempo: 0.9925, antritt: 1.02, lenk: 0.995, traktion: 1.25, gewicht: 1.05 }
  },
  kristall: {
    name: 'Kristallräder',
    txt: 'Sammeln Licht für längere Drift-Turbos',
    v: { tempo: 1.0025, antritt: 0.99, mini: 1.081, traktion: 0.93 }
  },
  feder: {
    name: 'Drahträder',
    txt: 'Federleicht: schneller Antritt, leicht zu schieben',
    v: { tempo: 0.995, antritt: 1.035, lenk: 1.02, gewicht: 0.88 }
  },
  ballon: {
    name: 'Ballonreifen',
    txt: 'Weich, griffig und gemütlich',
    v: { tempo: 0.99, antritt: 1.03, lenk: 0.99, mini: 1.036, traktion: 1.12, gewicht: 0.93 }
  },
  schwebe: {
    name: 'Schweberinge',
    txt: 'Gleiten zackig in jede Kurve',
    v: { antritt: 0.98, lenk: 1.035, mini: 0.973, traktion: 1.05 }
  },
  zahn: {
    name: 'Zahnräder',
    txt: 'Schweres Uhrwerk mit viel Schwung',
    v: { tempo: 1.005, antritt: 0.97, gewicht: 1.12, traktion: 1.06 }
  },
  sirin: {
    name: 'Königsräder',
    txt: 'Edel und schnell geradeaus',
    v: { tempo: 1.005, lenk: 0.99, mini: 1.018, traktion: 0.97 }
  }
};

const STATKEYS = ['tempo', 'antritt', 'lenk', 'gewicht', 'mini', 'traktion', 'erholung'];
const STATC = new Map();
// the values of a whole set; r = racer (or anything with name, vehicle, wheels)
function statsOf(r) {
  const key = r.name + '|' + r.vehicle + '|' + r.wheels;
  let o = STATC.get(key);
  if (!o) {
    o = {};
    for (const k of STATKEYS)
      o[k] = (RIDERS[r.name].v[k] ?? 1) * (VEHICLES[r.vehicle].v[k] ?? 1) * (WHEELS[r.wheels].v[k] ?? 1);
    STATC.set(key, o);
  }
  return o;
}
// ---------- Strecken für die Auswahl im Menü. Neue Strecke: Paket in src/tracks/<id>/, Eintrag in tools/build.py
// (TRACKS), im Startskript der index.html und hier. Bild: assets/tex/strecken/<id>.webp (640 × 300) ----------
const STRECKEN = [
  {
    id: 'kronenring',
    name: 'Kronenring',
    txt: 'Burgring am Tag: volles Stadion, Werkstatt-Tunnel und die schwingende Glocke auf der Brücke.',
    km: '2,2 km',
    runden: 3,
    stufe: 1,
    marken: ['Burg', 'Tunnel', 'Glockenbrücke']
  },
  {
    id: 'traumgipfel',
    name: 'Traumgipfel',
    txt: 'Märchennacht im Gebirge: Leuchtwald, Kristallhöhle, Mondsprung über die Schlucht und die Spirale um den Traumbaum.',
    km: '3,2 km',
    runden: 2,
    stufe: 2,
    marken: ['Nacht', 'Mondsprung', 'Steilkurven']
  }
];
// ---------- the contract between the shared game and one race track ----------
// The shared packages (physics, ai, hud, render, game ...) never name a building of one particular track. They read
//   - the geometry arrays from track/core.js (P, TG, NL, L, EL, CURV, at(), yawAt() ...),
// - the section data the track package defines in its layout.js (SEC, WL, WF, TUN, ELV, GRASS, okR, inGap, openEdge,
// EDGE),
//   - and TRACK below: a few facts and hooks. A track package sets what it needs with Object.assign(TRACK, {...}).
// tools/build.py checks that every track package defines the names it owes. See src/track/README.md.
const TRACK = {
  id: '', // folder name in src/tracks/, also the key of the best times
  name: '', // shown in the menu and on the pause card
  laps: 3,
  podium: 40, // point index where the winners' podium stands
  hemi: [1.15, 0.6], // strength of the sky light: outside, in a tunnel
  grade: {}, // overrides for the final picture (render/render.js): sat, vig, wb, con, bloom
  ground: {}, // colours of what the wheels throw up: {dust, grass:[two]} (fx/recipes.js)
  sharedMats: [], // building materials used by many meshes (render/static_batching.js keeps instanced copies apart)
  // --- race logic (called in the fixed world step, same for all riders)
  step(dt) {}, // moving obstacles and what they hit
  reset() {}, // before every race
  floor(i, lat) {
    return 0;
    // extra road height besides the ramps (upper level, banked bend), metres above EL; set it in layout.js, building uses
    // it
  },
  bank(i) {
    return 0;
  }, // side slope of the road at point i (+ = driver's left side higher): vehicles and camera lean with it
  gapBack(r) {
    return null;
  }, // where a rider who dropped into a shallow gap goes on: {i, o, h, say: message}; null = the guard carries him
  deepGap(i) {
    return false;
  }, // a gap without a bottom: whoever drops into it falls and is carried back by the guard
  rescueIdx(r, i) {
    return i;
  }, // last safe point -> point where the guard sets the rider down (behind a gap, never across a tower)
  surface(i) {
    return 'asphalt';
  }, // what the road is made of here: a name from UNTERGRUND (config/fahrwerte.js)
  gravity(r) {
    return 1;
  }, // share of the usual gravity here
  aiDodge(r, lat, to) {
    return to;
  }, // AI sees this obstacle: lane beside it
  aiLane(r, a, lat, to) {
    return to;
  }, // AI at special places: which lane to take
  aiDrift(i) {
    return true;
  }, // may the AI drift here
  // --- drawing, sound, menu
  frame(dt, t, f) {}, // moving scenery, once per picture; f = what the camera follows (x, ey, z)
  tier(k) {}, // graphics step 0..2 changed
  ready() {}, // all files are there, just before the shader warm-up
  load(job) {}, // files the track needs before the start: job.glb, job.tex, job.item (game/loading.js)
  crowd(i) {
    return 0;
  }, // how loud the audience is at point i (0..1)
  wind(i) {
    return 0;
  }, // how much wind one hears at point i (0..1), audio/ambience.js
  chimes(i) {
    return 0;
  }, // how many little crystal bells ring at point i (0..1)
  // race music in assets/sfx; loop:[start, end] in seconds if the file has a run-in (tools/musik_schleife.py)
  music: { file: 'music_race' },
  section(i) {
    return '';
  }, // name of the place, for the performance read-out
  map(line) {} // extra lines on the mini map: line(svgId, i0, i1, side offset)
};
// ---------- track path: control points [x, z, height] -> evenly spaced points, 0.6 m apart ----------
// Every track package hands its control points to trackPath() (src/tracks/<id>/points.js). `start` says where index 0
// (the start line) lies: the point nearest to (start.x, start.z) that runs in the direction +z.
function trackPath(pts, start) {
  // closed centripetal Catmull-Rom through x,z and elevation
  const n = pts.length;
  const raw = [];
  const cr = (p0, p1, p2, p3, t) => {
    const a = (q, r) => Math.pow(Math.hypot(q[0] - r[0], q[1] - r[1]), 0.5) || 1e-3;
    const t0 = 0;
    const t1 = t0 + a(p0, p1);
    const t2 = t1 + a(p1, p2);
    const t3 = t2 + a(p2, p3);
    const u = t1 + (t2 - t1) * t;
    const L = (A, B, ta, tb) => A.map((v, k) => ((tb - u) / (tb - ta)) * v + ((u - ta) / (tb - ta)) * B[k]);
    const A1 = L(p0, p1, t0, t1);
    const A2 = L(p1, p2, t1, t2);
    const A3 = L(p2, p3, t2, t3);
    const B1 = L(A1, A2, t0, t2);
    const B2 = L(A2, A3, t1, t3);
    return L(B1, B2, t1, t2);
  };
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 60; k++) raw.push(cr(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], k / 60));
  const resample = (arr, step) => {
    const out = [];
    let acc = 0;
    out.push(arr[0]);
    for (let i = 1; i <= arr.length; i++) {
      const a = arr[i - 1];
      const b = arr[i % arr.length];
      let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let f = 0;
      while (acc + d * (1 - f) >= step) {
        const need = step - acc;
        f += (need / d) * 1;
        acc = 0;
        out.push(a.map((v, k) => v + (b[k] - v) * f));
        d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      }
      acc += d * (1 - f);
    }
    if (Math.hypot(out[out.length - 1][0] - out[0][0], out[out.length - 1][1] - out[0][1]) < step * 0.5) out.pop();
    return out;
  };
  let P = resample(raw, 0.6);
  // Laplacian smoothing (keeps the layout, removes kinks); elevation smoothed harder
  for (let it = 0; it < 60; it++) {
    const Q = P.map((p, i) => {
      let sx = 0;
      let sz = 0;
      let sy = 0;
      for (let d = -6; d <= 6; d++) {
        const q = P[(i + d + P.length) % P.length];
        sx += q[0];
        sz += q[1];
        sy += q[2];
      }
      return [p[0] * 0.5 + (sx / 13) * 0.5, p[1] * 0.5 + (sz / 13) * 0.5, p[2] * 0.3 + (sy / 13) * 0.7];
    });
    P = Q;
  }
  for (let it = 0; it < 80; it++) {
    P = P.map((p, i) => {
      let sy = 0;
      for (let d = -10; d <= 10; d++) sy += P[(i + d + P.length) % P.length][2];
      return [p[0], p[1], sy / 21];
    });
  }
  P = resample(P, 0.6);
  // index 0 = start line
  let bi = 0;
  let bd = 1e9;
  P.forEach((p, i) => {
    const d = Math.abs(p[0] - start.x) + Math.abs(p[1] - start.z) + (i && P[(i + 1) % P.length][1] > p[1] ? 0 : 100);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  return P.slice(bi).concat(P.slice(0, bi));
}
// ---------- night over the dream world: moon light, sky dome, stars, sleeping moon, aurora, shooting stars, sea of
// clouds ----------
// The whole sky travels with the viewer (SKY.g), so it is always endlessly far away. Moon and jump on the ridge line
// up: whoever takes the big ramp flies towards the moon.
const MOON = v3(0.66, 0.2, 0.75).normalize();
const SUND = v3(0.58, 0.78, 0.42).normalize();
const NIGHT = { fog: '#4b4fb4', rim: '#a9b8ff' };
const hemi = new T.HemisphereLight('#9fb0ff', '#6a4a9a', 1.35);
S.add(hemi);
const sun = new T.DirectionalLight('#cfdcff', 2.1);
sun.castShadow = true;
{
  const n = Math.min(innerWidth, innerHeight) > 700 ? 2048 : 1536;
  sun.shadow.mapSize.set(n, n);
}
const sc = sun.shadow.camera;
sc.left = sc.bottom = -46;
sc.right = sc.top = 46;
sc.near = 1;
sc.far = 300;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
sun.shadow.radius = 2.5;
S.add(sun, sun.target);
const SHX = v3(0, 1, 0).cross(SUND).normalize();
const SHY = SUND.clone().cross(SHX); // the axes of the shadow map (render.js moves it in whole pixels)
S.fog = new T.Fog(NIGHT.fog, 120, 1250);
S.background = new T.Color('#141a4e');
R.toneMappingExposure = 1.12;
FORGE.rim.value.set(NIGHT.rim);

const SKY = { g: new T.Group(), uT: { value: 0 }, R: 1380 };
SKY.g.renderOrder = -2;
S.add(SKY.g);
const skyRnd = (() => {
  let s = 4711;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
const skyDir = (az, el) => v3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
const skyMat = (o, vs, fs) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.AdditiveBlending,
    uniforms: { uT: SKY.uT, ...o },
    vertexShader: vs,
    fragmentShader: fs
  });
// colour of the sky in a direction: deep blue above, violet, then a rosy glow at the horizon, warmer below the moon
const skyColor = (() => {
  const stops = [
    [-1, '#3a3f9e'],
    [-0.06, '#5a57ba'],
    [0, '#8a68cc'],
    [0.05, '#a673cf'],
    [0.12, '#7a5cc8'],
    [0.24, '#4a48b4'],
    [0.42, '#2a318e'],
    [0.7, '#171d63'],
    [1, '#0e1246']
  ].map(([y, c]) => [y, new T.Color(c)]);
  const warm = new T.Color('#ffa9a0');
  const milk = new T.Color('#7f7be0');
  const flat = v3(MOON.x, 0, MOON.z).normalize();
  const band = v3(-0.55, 0.62, 0.56).normalize();
  return (d, out) => {
    let k = 0;
    while (k < stops.length - 2 && d.y > stops[k + 1][0]) k++;
    const [y0, c0] = stops[k];
    const [y1, c1] = stops[k + 1];
    out.copy(c0).lerp(c1, Math.max(0, Math.min(1, (d.y - y0) / (y1 - y0))));
    const h = Math.hypot(d.x, d.z) || 1;
    const m = Math.max(0, (d.x * flat.x + d.z * flat.z) / h);
    const low = Math.pow(1 - Math.min(1, Math.abs(d.y)), 6);
    out.lerp(warm, Math.pow(m, 5) * low * 0.75);
    const b = Math.abs(d.dot(band));
    const n = 0.5 + 0.5 * Math.sin(d.x * 9 + Math.sin(d.z * 7) * 2) * Math.sin(d.y * 11 + d.x * 5);
    if (d.y > 0.05) out.lerp(milk, Math.exp(-b * b * 26) * (0.25 + 0.35 * n) * Math.min(1, d.y * 3));
    return out;
  };
})();
{
  const g = new T.SphereGeometry(SKY.R, 72, 44);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const d = v3();
  const q = new T.Color();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    skyColor(d, q);
    c.set([q.r, q.g, q.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })
  );
  m.renderOrder = -5;
  SKY.g.add(m);
}
// stars: small round ones that twinkle, some as four-pointed sparkles (the emblem of this world)
{
  const n = 1500;
  const pos = [];
  const a = [];
  const c = [];
  const q = new T.Color();
  const tones = ['#ffffff', '#cfe0ff', '#ffe9b8', '#ffd0f0', '#b8f4ff'];
  for (let k = 0; k < n; k++) {
    const big = k < 70;
    const el = Math.asin(0.04 + 0.94 * skyRnd());
    const d = skyDir(skyRnd() * 6.283, el).multiplyScalar(SKY.R * 0.97);
    pos.push(d.x, d.y, d.z);
    a.push(big ? 14 + skyRnd() * 16 : 1.6 + Math.pow(skyRnd(), 3) * 3.4, skyRnd() * 6.283, big ? 1 : 0);
    q.set(tones[(skyRnd() * 5) | 0]);
    c.push(q.r, q.g, q.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aS', new T.Float32BufferAttribute(a, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.Points(
    g,
    skyMat(
      { uP: { value: PR } },
      'attribute vec3 aS;attribute vec3 color;uniform float uT,uP;varying vec4 vC;varying float vB;void main(){float tw=.6+.4*sin(uT*(.8+aS.y*.5)+aS.y*9.);vC=vec4(color,tw*smoothstep(.0,.12,normalize(position).y));vB=aS.z;gl_PointSize=aS.x*uP*(.75+.25*tw);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      'varying vec4 vC;varying float vB;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=vB>.5?exp(-r*r*18.)+.55*max(0.,1.-r)*(exp(-abs(p.x)*22.)+exp(-abs(p.y)*22.)):smoothstep(1.,.2,r);gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}'
    )
  );
  m.renderOrder = -4;
  m.frustumCulled = false;
  SKY.g.add(m);
  SKY.stars = m;
}
// the sleeping moon with its halo
{
  const t = canvasTex(512, 512, (g, w, h) => {
    const c = w / 2;
    const r = w * 0.47;
    const gr = g.createRadialGradient(c * 0.8, c * 0.72, r * 0.1, c, c, r);
    gr.addColorStop(0, '#fffdf2');
    gr.addColorStop(0.55, '#ffeecb');
    gr.addColorStop(1, '#f3c796');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(c, c, r, 0, 7);
    g.fill();
    g.save();
    g.clip();
    for (const [x, y, q] of [
      [0.26, 0.3, 0.07],
      [0.7, 0.2, 0.05],
      [0.8, 0.46, 0.075],
      [0.22, 0.66, 0.05],
      [0.62, 0.84, 0.08],
      [0.44, 0.14, 0.035],
      [0.36, 0.84, 0.04],
      [0.86, 0.7, 0.04],
      [0.14, 0.46, 0.035]
    ]) {
      const s = g.createRadialGradient(x * w - q * w * 0.25, y * h - q * w * 0.25, q * w * 0.1, x * w, y * h, q * w);
      s.addColorStop(0, 'rgba(214,160,116,.5)');
      s.addColorStop(0.8, 'rgba(226,178,134,.35)');
      s.addColorStop(0.92, 'rgba(255,250,232,.5)');
      s.addColorStop(1, 'rgba(255,250,232,0)');
      g.fillStyle = s;
      g.beginPath();
      g.arc(x * w, y * h, q * w, 0, 7);
      g.fill();
    }
    g.strokeStyle = 'rgba(120,74,82,.85)';
    g.lineCap = 'round';
    g.lineWidth = w * 0.018;
    for (const x of [0.36, 0.62]) {
      g.beginPath();
      g.arc(x * w, h * 0.46, w * 0.062, 0.25, Math.PI - 0.25);
      g.stroke();
      for (const a of [0.55, 1.57, 2.6]) {
        g.beginPath();
        g.moveTo(x * w + Math.cos(a) * w * 0.066, h * 0.46 + Math.sin(a) * w * 0.066);
        g.lineTo(x * w + Math.cos(a) * w * 0.092, h * 0.46 + Math.sin(a) * w * 0.092);
        g.stroke();
      }
    }
    g.beginPath();
    g.arc(w * 0.49, h * 0.585, w * 0.075, 0.45, Math.PI - 0.45);
    g.stroke();
    for (const x of [0.27, 0.71]) {
      const s = g.createRadialGradient(x * w, h * 0.57, 0, x * w, h * 0.57, w * 0.07);
      s.addColorStop(0, 'rgba(255,140,140,.55)');
      s.addColorStop(1, 'rgba(255,140,140,0)');
      g.fillStyle = s;
      g.fillRect((x - 0.08) * w, h * 0.49, w * 0.16, h * 0.16);
    }
    const e = g.createRadialGradient(c * 0.8, c * 0.75, r * 0.75, c, c, r * 1.02);
    e.addColorStop(0, 'rgba(120,70,150,0)');
    e.addColorStop(1, 'rgba(120,70,150,.38)');
    g.fillStyle = e;
    g.fillRect(0, 0, w, h);
    g.restore();
  });
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  const D = SKY.R * 0.9;
  const halo = (c, s, o, k) => {
    const q = flare(c, s, SKY.g, MOON.x * D, MOON.y * D, MOON.z * D, o);
    q.renderOrder = k;
    return q;
  };
  halo('#ffb9a0', 1250, 0.16, -4);
  halo('#ffe6c0', 560, 0.34, -4);
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      fog: false,
      color: new T.Color(1.5, 1.45, 1.4)
    })
  );
  m.scale.set(300, 300, 1);
  m.position.copy(MOON).multiplyScalar(D);
  m.renderOrder = -3;
  SKY.g.add(m);
  SKY.moon = m;
}
// aurora: two slow curtains high in the north and east
{
  const pos = [];
  const uv = [];
  const ix = [];
  for (const [a0, a1, el, h, wob, v] of [
    [-1.5, 0.45, 0.34, 0.3, 0.07, 0],
    [1.35, 3.2, 0.42, 0.26, 0.09, 1]
  ]) {
    const n = 60;
    const o = pos.length / 3;
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      const az = a0 + (a1 - a0) * u;
      const e = el + Math.sin(u * 7 + v * 2) * wob;
      for (const s of [0, 1]) {
        const d = skyDir(az + s * 0.04, e + s * h).multiplyScalar(SKY.R * 0.93);
        pos.push(d.x, d.y, d.z);
        uv.push(u * 4 + v * 7, s);
      }
      if (k < n) ix.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    skyMat(
      {},
      'varying vec2 vU;uniform float uT;void main(){vU=uv;vec3 p=position;p.y+=sin(uv.x*3.+uT*.25)*18.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      'varying vec2 vU;uniform float uT;void main(){float r=.5+.5*sin(vU.x*21.+sin(vU.x*5.+uT*.3)*3.+uT*.5),f=.5+.5*sin(vU.x*2.3-uT*.16),e=smoothstep(0.,.07,vU.y)*pow(1.-vU.y,1.7);vec3 c=mix(vec3(.12,1.,.72),vec3(.72,.3,1.),smoothstep(.1,.75,vU.y));float s=smoothstep(0.,.5,fract(vU.x/4.))*smoothstep(1.,.5,fract(vU.x/4.));gl_FragColor=vec4(c*e*(.35+.65*r)*(.25+.75*f)*s*.42,1.);}'
    )
  );
  m.material.side = T.DoubleSide;
  m.renderOrder = -4;
  m.frustumCulled = false;
  SKY.g.add(m);
}
// shooting stars: eight streaks, each on its own slow clock
{
  const pos = [];
  const a = [];
  const b = [];
  const ix = [];
  for (let k = 0; k < 8; k++) {
    const az = skyRnd() * 6.283;
    const d0 = skyDir(az, 0.5 + skyRnd() * 0.5);
    const d1 = skyDir(az + (skyRnd() < 0.5 ? -1 : 1) * (0.5 + skyRnd() * 0.4), 0.12 + skyRnd() * 0.2);
    const o = k * 4;
    for (const [e, s] of [
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1]
    ]) {
      pos.push(d0.x, d0.y, d0.z);
      a.push(d1.x, d1.y, d1.z);
      b.push(e, s, 5 + k * 1.7, skyRnd() * 0 + k * 1.31);
    }
    ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTo', new T.Float32BufferAttribute(a, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(b, 4));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    skyMat(
      { uR: { value: SKY.R * 0.95 } },
      'attribute vec3 aTo;attribute vec4 aK;uniform float uT,uR;varying vec3 vK;void main(){float u=mod(uT+aK.w*3.,aK.z)/1.15,h=clamp(u,0.,1.),e=clamp(u-.22,0.,1.);vec3 p0=normalize(mix(position,aTo,e)),p1=normalize(mix(position,aTo,h)),d=normalize(p1-p0+vec3(1e-4)),s=normalize(cross(d,p1));vec3 p=mix(p0,p1,aK.x)*uR+s*aK.y*(1.2+aK.x*4.);vK=vec3(aK.x,aK.y,step(u,1.2)*smoothstep(0.,.1,u)*(1.-smoothstep(.75,1.15,u)));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      'varying vec3 vK;void main(){float a=pow(vK.x,2.2)*(1.-vK.y*vK.y)*vK.z;gl_FragColor=vec4(mix(vec3(.45,.7,1.),vec3(1.6,1.5,1.2),vK.x)*a*1.6,1.);}'
    )
  );
  m.material.side = T.DoubleSide;
  m.renderOrder = -3;
  m.frustumCulled = false;
  SKY.g.add(m);
}
// what shiny things mirror: the same sky, the moon and a few warm lantern lights near the ground
{
  const es = new T.Scene();
  const g = new T.SphereGeometry(50, 32, 20);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const d = v3();
  const q = new T.Color();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    skyColor(d, q);
    if (d.y < -0.04) q.lerp(new T.Color('#2a2560'), Math.min(1, -d.y * 3));
    q.multiplyScalar(1.25);
    c.set([q.r, q.g, q.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  es.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const spot = (dir, r, col, k) => {
    const m = new T.Mesh(
      new T.SphereGeometry(r, 16, 10),
      new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k) })
    );
    m.position.copy(dir).multiplyScalar(44);
    es.add(m);
  };
  spot(MOON.clone().setY(0.45).normalize(), 6, '#fff2d8', 5);
  spot(skyDir(3.6, 0.9), 8, '#b9c6ff', 1.7);
  for (let k = 0; k < 9; k++)
    spot(skyDir(k * 0.7 + 0.3, 0.07 + 0.05 * (k % 3)), 1.7, k % 3 ? '#ffb45a' : '#ff7ac0', 4.5);
  spot(skyDir(1.9, 0.25), 3, '#6ff0ff', 2);
  const pm = new T.PMREMGenerator(R);
  S.environment = pm.fromScene(es, 0.02).texture;
  pm.dispose();
}
// sea of clouds around the mountains: hides where the land ends
{
  const m = new T.Mesh(
    new T.RingGeometry(0, 1, 96, 24).rotateX(-Math.PI / 2).scale(SKY.R * 0.985, 1, SKY.R * 0.985),
    new T.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uT: SKY.uT,
        uO: { value: new T.Vector2() },
        uF: { value: new T.Color(NIGHT.fog) },
        uM: { value: v3(MOON.x, 0, MOON.z).normalize() }
      },
      vertexShader:
        'varying vec3 vP;varying vec3 vL;uniform vec2 uO;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vP;varying vec3 vL;uniform float uT;uniform vec3 uF,uM;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vP.xz*.006+vec2(uT*.008,uT*.003);float a=n(p)*.55+n(p*2.7+3.)*.3+n(p*6.1)*.15,b=n(p+.12*uM.xz)*.55+n((p+.12*uM.xz)*2.7+3.)*.3+n((p+.12*uM.xz)*6.1)*.15,l=clamp(.5+(a-b)*4.,0.,1.);
 float r=length(vL.xz)/1360.,m=pow(max(0.,dot(normalize(vL.xz),uM.xz)),6.);vec3 c=mix(vec3(.1,.1,.36),vec3(.42,.4,.86),l*.75+a*.25);c=mix(c,vec3(1.,.66,.66),m*.45*l);c=mix(c,vec3(.36,.27,.68),smoothstep(.45,1.,r)*.85);gl_FragColor=vec4(c,smoothstep(.08,.3,r));
 #include <colorspace_fragment>
}`
    })
  );
  m.position.y = -16;
  m.renderOrder = -3;
  m.frustumCulled = false;
  SKY.sea = m;
  SKY.g.add(m);
}
SKY.tick = (t, f) => {
  SKY.uT.value = t % 3600;
  SKY.g.position.set(f.x, 0, f.z);
};
// ---------- Traumgipfel: a fairy-tale mountain world at night, 3.2 km per lap, climbs from the lake (0 m) to the moon
// ridge (52 m) ----------
// festival straight by the lake -> lake bend -> glowing forest -> crystal cave -> snowy serpentines -> moon ridge with
// the big jump
// -> moon castle -> star observatory (tunnel) -> sky bridge high above the forest -> spiral around the dream tree ->
// ice field
// -> lantern village -> last bend. Control points [x east, z north, height] as seen on a map.
const PTS = (() => {
  const S = 1;
  const C = [
    [0, -150, 0],
    [0, -90, 0],
    [0, -30, 0],
    [0, 30, 0],
    [0, 90, 0], // festival straight (heading north)
    [7, 132, 0],
    [26, 160, 0],
    [56, 176, 0.4],
    [92, 178, 1], // lake bend
    [134, 166, 2],
    [174, 150, 3.6],
    [214, 156, 5.4],
    [246, 184, 7],
    [260, 224, 8],
    [272, 264, 9],
    [302, 292, 10],
    [346, 300, 11.4], // glowing forest: S-bends
    [390, 290, 13.6],
    [434, 284, 16],
    [474, 298, 18.4],
    [500, 332, 21],
    [506, 374, 23.6], // crystal cave, out into the snow
    [502, 416, 26.4],
    [480, 446, 29],
    [446, 452, 31.4],
    [418, 430, 33.8],
    [406, 394, 36.4], // serpentines: first hairpin
    [386, 362, 39],
    [350, 350, 41.4],
    [318, 370, 43.8],
    [306, 408, 46], // second hairpin
    [302, 446, 48],
    [280, 476, 49.6],
    [246, 492, 51], // up to the ridge
    [214, 512, 52],
    [188, 542, 52.6],
    [162, 573, 52],
    [136, 604, 50.4], // moon ridge: ramp, canyon, landing
    [102, 630, 48.4],
    [58, 634, 47],
    [20, 608, 46],
    [8, 564, 45], // around the moon castle
    [22, 522, 43.6],
    [44, 484, 42],
    [46, 442, 40.4],
    [24, 404, 39], // observatory tunnel
    [2, 368, 37.6],
    [4, 328, 36],
    [30, 294, 34.4],
    [64, 264, 32.8],
    [90, 228, 31.4],
    [106, 184, 30],
    [128, 142, 28.4],
    [164, 114, 26.6], // sky bridge, crosses 28 m above the forest road
    [212, 100, 24.6],
    [262, 95, 22.4],
    [298, 81, 20.6],
    [312, 46, 18.6],
    [298, 11, 16.6],
    [262, -4, 14.6],
    [227, 11, 12.8],
    [212, 46, 11.2],
    [227, 81, 9.8],
    [262, 96, 8.4],
    [299, 82, 7],
    [314, 46, 5.8],
    [304, 6, 4.8], // spiral around the dream tree
    [276, -30, 4.2],
    [234, -46, 4.4],
    [196, -66, 4.6], // ice field
    [172, -100, 4],
    [172, -142, 2.8],
    [162, -184, 1.8], // lantern village
    [130, -212, 1],
    [88, -220, 0.4],
    [46, -212, 0],
    [13, -187, 0]
  ]; // last bend onto the straight
  // mirrored: three.js is right-handed, +x is the driver's left when heading +z
  const pts = C.map(([x, z, y]) => [-x * S, z * S, y]);
  return trackPath(pts, { x: 0, z: -20 });
})();
// ---------- track geometry shared by every track: the arrays every other package reads ----------
// PTS comes from src/tracks/<id>/points.js. W = half road width, KB = kerb, GRS = shoulder, WALL = usual wall distance.
// Per point: P position, TG direction, NL side vector (+ = driver's left), L distance from the start line, EL height,
// CURV curvature.
// WL (half width of the usable ground), WF (visible wall face), TUN (tunnel), ELV (raised part) are filled in by
// tracks/<id>/layout.js.
const N = PTS.length;
const W = 12;
const KB = 2.2;
const GRS = 5;
const WALL = W + KB + GRS;
const P = [];
const TG = [];
const NL = [];
const L = [0];
const EL = [];
const WL = [];
const TUN = [];
const CURV = [];
const ELV = [];
for (let i = 0; i < N; i++) {
  P.push(v3(PTS[i][0], 0, PTS[i][1]));
  EL.push(Math.max(0, PTS[i][2]));
}
for (let i = 0; i < N; i++) {
  const a = P[(i - 1 + N) % N];
  const b = P[(i + 1) % N];
  const t = b.clone().sub(a).normalize();
  TG.push(t);
  NL.push(v3(t.z, 0, -t.x));
  if (i) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
}
const LEN = L[N - 1] + P[N - 1].distanceTo(P[0]);
const idw = i => ((i % N) + N) % N;
for (let i = 0; i < N; i++) {
  const a = TG[idw(i - 6)];
  const b = TG[idw(i + 6)];
  CURV.push((a.x * b.z - a.z * b.x) / 7.2);
}
const sm = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const at = (i, o, y = 0) => {
  i = idw(Math.round(i));
  const p = P[i];
  const n = NL[i];
  return v3(p.x + n.x * o, y + EL[i], p.z + n.z * o);
}; // o>0 = driver's left
const yawAt = i => {
  const t = TG[idw(Math.round(i))];
  return Math.atan2(t.x, t.z);
};
// ---------- Traumgipfel: places, road width, banked bends, jumps, obstacles (all positions are track points, 0.6 m
// apart) ----------
const SEC = { hazards: [], critters: [] };
// places of one lap; `look` picks the road surface (road.js), `edge` what stands beside it (edges.js)
const PLACES = [
  { id: 'fest', name: 'Festplatz', from: 0, look: 'stern', edge: 'bande' },
  { id: 'see', name: 'Seebogen', from: 222, look: 'stern', edge: 'mauer' },
  { id: 'wald', name: 'Leuchtwald', from: 452, look: 'weg', edge: 'zaun' },
  { id: 'hoehle', name: 'Kristallhöhle', from: 1030, to: 1236, look: 'kristall', edge: 'tunnel' },
  { id: 'serpentinen', name: 'Serpentinen', from: 1237, look: 'schnee', edge: 'schnee' },
  { id: 'grat', name: 'Mondgrat', from: 2076, look: 'stern', edge: 'mauer' },
  { id: 'schloss', name: 'Mondschloss', from: 2392, look: 'stern', edge: 'mauer' },
  { id: 'warte', name: 'Sternwarte', from: 2758, to: 2932, look: 'stern', edge: 'tunnel' },
  { id: 'bruecke', name: 'Himmelsbrücke', from: 2933, look: 'holz', edge: 'gelaender' },
  { id: 'baum', name: 'Traumbaum', from: 3636, look: 'holz', edge: 'gelaender' },
  { id: 'eis', name: 'Eisfeld', from: 4470, look: 'eis', edge: 'schnee' },
  { id: 'dorf', name: 'Laternendorf', from: 4738, look: 'pflaster', edge: 'mauer' },
  { id: 'ziel', name: 'Zielbogen', from: 4986, look: 'stern', edge: 'mauer' },
  { id: 'fest2', name: 'Festplatz', from: 5202, look: 'stern', edge: 'bande' }
];
const GROUNDS = { serpentinen: 'schnee', eis: 'eis' }; // everywhere else the road has normal grip
const PLACE = {};
PLACES.forEach((p, k) => {
  p.to = (PLACES[k + 1] ? PLACES[k + 1].from : N) - 1;
  PLACE[p.id] = p;
});
const placeAt = i => {
  i = idw(i);
  let p = PLACES[0];
  for (const q of PLACES) if (q.from <= i) p = q;
  return p;
};
const within = (i, p) => {
  i = idw(i);
  return i >= p.from && i <= p.to;
};

// ---------- banked bends: s = side slope, + lifts the driver's left side (right-hand bends) ----------
const BANKS = [
  { from: 236, to: 436, s: 0.14 },
  { from: 1376, to: 1636, s: -0.15 },
  { from: 1676, to: 1902, s: 0.15 },
  { from: 2394, to: 2706, s: -0.14 },
  { from: 3730, to: 4430, s: 0.06 },
  { from: 5004, to: 5190, s: 0.14 }
];
const BANK = new Float32Array(N);
{
  const EASE = 50;
  for (const b of BANKS)
    for (let i = b.from - EASE; i <= b.to + EASE; i++) {
      const k = sm(Math.min(i - b.from + EASE, b.to + EASE - i) / EASE);
      BANK[idw(i)] += b.s * k;
    }
}
const bankH = (i, lat) => {
  const s = BANK[i];
  return s === 0 ? 0 : s > 0 ? Math.max(0, s * (lat + 15)) : Math.max(0, -s * (15 - lat));
}; // the inner edge stays on the ground

// ---------- the canyon on the moon ridge ----------
const CANYON = { from: 2212, to: 2256, depth: 34, land: 2268 };
const inGap = i => {
  i = idw(i);
  return i >= CANYON.from && i < CANYON.to;
};
const roadFloor = (i, lat) => (inGap(i) ? -CANYON.depth : bankH(i, lat));

// ---------- width: usable half width WL (= drawn wall), tunnels, raised parts, soft shoulders ----------
const NARROW = W + KB + 0.9;
const DECK = W + KB + 0.7; // beside banked bends, tunnels, walls / on bridge decks
const isDeck = i => within(i, PLACE.bruecke) || within(i, PLACE.baum);
{
  const wide = i =>
    ['fest', 'fest2', 'wald', 'eis'].includes(placeAt(i).id) || (i > 1290 && i < 1322) || (i > 1960 && i < 2060);
  const raw = [];
  for (let i = 0; i < N; i++) raw.push(isDeck(i) ? DECK : wide(i) && Math.abs(BANK[i]) < 0.005 ? WALL : NARROW);
  const R = 26;
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let d = -R; d <= R; d++) s += raw[idw(i + d)];
    const p = placeAt(i);
    TUN.push(p.edge === 'tunnel');
    ELV.push(isDeck(i));
    WL.push(isDeck(i) ? DECK : p.edge === 'tunnel' ? NARROW : s / (2 * R + 1));
  }
}
const WF = WL.slice();
const GRASS = WL.map((w, i) => w > W + KB + 1.5 && !TUN[i] && !ELV[i]);
const okR = () => false; // no tyre barriers here, the track builds its own edges (edges.js)

// ---------- sky bridge: open edge between star posts; whoever leaves the deck there falls and is carried back ----------
const RESPAWN_T = 2.0;
const OPEN = { from: 3010, to: 3572 };
const openEdge = i => {
  i = idw(i);
  return i >= OPEN.from && i <= OPEN.to;
};
const EDGE = {
  pw: DECK,
  post: DECK + 0.2,
  face: DECK + 0.7,
  obs: [],
  gap: 16,
  near: i => idw(i - OPEN.from + 20) <= OPEN.to - OPEN.from + 40
};
for (let i = OPEN.from; i <= OPEN.to; i += EDGE.gap)
  for (const s of [1, -1]) EDGE.obs.push({ i, o: s * EDGE.post, hs: 0.34, hl: 0.34, y0: -1.5, y1: 2.2, post: 1 });
for (const [i, d] of [
  [OPEN.from - 1, -1],
  [OPEN.to + 1, 1]
])
  // where the closed railing begins and ends
  for (const s of [1, -1]) EDGE.obs.push({ i, ds: d * 5, o: s * (EDGE.pw + 0.35), hs: 5, hl: 0.35, y0: -9, y1: 1.2 });

// ---------- ramps, boost pads, item boxes, crystals ----------
const FULL = DECK + 0.3;
SEC.ramps = [
  { i0: 752, len: 16, o0: -W + 0.8, o1: -3.4, h: 1.5 },
  { i0: 1330, len: 16, o0: -4.6, o1: 4.6, h: 1.5 },
  { i0: 1648, len: 12, o0: 2.6, o1: W - 0.6, h: 1.2 },
  { i0: 2084, len: 16, o0: -W + 0.8, o1: -3.6, h: 1.5 },
  { i0: CANYON.from - 22, len: 22, o0: -FULL, o1: FULL, h: 2.6, moon: true },
  { i0: 3170, len: 16, o0: 2.4, o1: 9.6, h: 1.5 },
  { i0: 3318, len: 16, o0: -9.6, o1: -2.4, h: 1.5 },
  { i0: 3604, len: 16, o0: -4.6, o1: 4.6, h: 1.5 },
  { i0: 4506, len: 12, o0: -W, o1: W, h: 0.95 },
  { i0: 4556, len: 12, o0: -W, o1: W, h: 0.95 },
  { i0: 4606, len: 12, o0: -W, o1: W, h: 0.95 },
  { i0: 4752, len: 16, o0: -4.4, o1: 4.4, h: 1.6 }
];
SEC.lips = [];
SEC.pads = [
  [96, 6],
  [470, -6.6],
  [716, -7.4],
  [1012, 0],
  [1300, 0],
  [1640, 6.6],
  [1930, 6],
  [2150, -7],
  [2150, 0],
  [2150, 7],
  [2720, 6.6],
  [2960, 0],
  [3140, 6],
  [3290, -6],
  [3570, 0],
  [3790, -7.6],
  [3950, -7.6],
  [4110, -7.6],
  [4270, -7.6],
  [4486, 0],
  [4726, 0],
  [4890, -7],
  [5120, -7],
  [5196, 0]
].map(([i, o]) => ({ i, o, w: 3.2 }));
SEC.boxRows = [
  { i: 150 },
  { i: 662 },
  { i: 1262 },
  { i: 1962 },
  { i: 2392 },
  { i: 2944 },
  { i: 3460, o: [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], dbl: [-4.5, 4.5] },
  { i: 4030 },
  { i: 4690 },
  { i: 5000 }
];
SEC.gemRows = [
  [60, -5],
  [330, -8],
  [560, 6],
  [770, -7.4],
  [900, 7],
  [1110, -5],
  [1345, 0],
  [1500, 8],
  [1760, -8],
  [2010, 5],
  [2218, -6],
  [2218, 6],
  [2560, 8],
  [2840, -7],
  [3050, 0],
  [3186, 6],
  [3334, -6],
  [3700, -9],
  [3880, 0],
  [4190, 7],
  [4380, -8],
  [4566, 5],
  [4768, 0],
  [4940, -7],
  [5090, -9],
  [5250, 6]
];

// ---------- obstacles (track/hazards.js) and forest folk crossing the road (track/walkers.js) ----------
SEC.hazards = [
  { kind: 'pendulum', i: 2486, c: 0, len: 12.6, piv: 15.4, amp: 0.6, per: 5.4, r: 2.2, shift: 0, look: 'laterne' },
  { kind: 'pendulum', i: 2622, c: 0, len: 12.6, piv: 15.4, amp: 0.6, per: 5.4, r: 2.2, shift: 1.9, look: 'laterne' },
  { kind: 'roller', i: 1500, from: 17, to: -17, r: 2.2, roll: 3.6, every: 6.4, shift: 0, look: 'schneekugel' },
  { kind: 'roller', i: 1560, from: 17, to: -17, r: 2.2, roll: 3.6, every: 6.4, shift: 3.1, look: 'schneekugel' },
  { kind: 'roller', i: 1788, from: 17, to: -17, r: 2.2, roll: 3.8, every: 6.8, shift: 1.4, look: 'schneekugel' },
  { kind: 'falling', i0: 3040, i1: 3160, wide: 9, every: 3.4, warn: 1.7, r: 2.7, seed: 3, look: 'sternschnuppe' },
  { kind: 'falling', i0: 3340, i1: 3450, wide: 9, every: 3.8, warn: 1.7, r: 2.7, seed: 8, look: 'sternschnuppe' },
  { kind: 'spring', i: 842, o: -8.5, r: 2.3, vy: 9.2, look: 'pilz' },
  { kind: 'spring', i: 960, o: 8.2, r: 2.3, vy: 9.2, look: 'pilz' },
  { kind: 'spring', i: 588, o: -8, r: 2.3, vy: 9.2, look: 'pilz' }
];
SEC.critters = [
  { i: 520, lo: -W + 1.5, hi: -1 },
  { i: 690, lo: 1, hi: W - 1.5 },
  { i: 905, lo: -6, hi: 6 }
];

// the moon ridge pulls less: after the big ramp everybody glides towards the moon
const moonPull = r => (r.idx >= CANYON.from - 24 && r.idx < 2420 ? 0.42 : 1);
Object.assign(TRACK, {
  id: 'traumgipfel',
  name: 'Traumgipfel',
  laps: 2,
  podium: 60,
  floor: roadFloor,
  bank: i => BANK[i],
  surface: i => GROUNDS[placeAt(i).id] || 'asphalt',
  gravity: moonPull,
  deepGap: inGap,
  ground: { dust: '#d9cff5', grass: ['#46cfae', '#2b8f88'] }
});
// ---------- road surface: ramps (every track) plus what the track package adds ----------
// ramps: {i0, len, o0..o1, h}; a ramp is a wedge with a clean, lit edge. Heights are metres above EL[i].
function rampH(i, lat) {
  i = idw(i);
  for (const r of SEC.ramps) {
    const d = idw(i - r.i0);
    if (d < r.len && lat > r.o0 && lat < r.o1) return (r.h * (d + 1)) / r.len;
  }
  return TRACK.floor(i, lat);
}
// just before an edge where a rider takes off: no drift hop, tricks count already
function nearLip(r) {
  for (const rm of SEC.ramps) {
    const d = idw(rm.i0 + rm.len - r.idx);
    if (d < 12) return true;
  }
  for (const l of SEC.lips) {
    if (idw(l.i - r.idx) < 12 && latOf(r) > l.o0) return true;
  }
  return false;
}
// ---------- walkers: figures that cross the road slowly (tunnel workers, forest folk ...) ----------
// The track package builds the figures and fills `critters`; movement, contact and drawing are the same everywhere.
// One entry: {m: mesh, i: track point, lat, lo..hi: way across, dir, spd, ph: phase, hit: Set, x, y, z, hop, r2:
// contact radius²}
const critters = [];
function walkersStep(dt) {
  for (const c of critters) {
    c.lat += c.dir * c.spd * dt;
    if (c.lat > c.hi) {
      c.dir = -1;
      c.lat = c.hi;
    }
    if (c.lat < c.lo) {
      c.dir = 1;
      c.lat = c.lo;
    }
    const p = at(c.i, c.lat);
    c.x = p.x;
    c.z = p.z;
    c.y = p.y;
    if (c.hop > 0) c.hop -= dt;
    // one contact slows a rider once
    for (const r of racers) {
      const d2 = (r.x - c.x) ** 2 + (r.z - c.z) ** 2;
      if (d2 < c.r2 && r.y < 0.9) {
        if (!c.hit.has(r.id)) {
          c.hit.add(r.id);
          c.hop = 0.3;
          if (!prot(r) && r.stun <= 0) {
            gemLoss(r);
            r.spd *= 0.6;
            r.bump = 0.4;
            r.dDir = 0;
            r.dT = 0;
            if (r.me) {
              sfx('bump');
              flash('Rums!', '#ffd27a');
            }
          }
        }
      } else if (d2 > 16) {
        c.hit.delete(r.id);
      }
    }
  }
}
function walkersFrame(t) {
  for (const c of critters) {
    c.m.position.set(
      c.x,
      c.y + (c.hop > 0 ? Math.sin((c.hop / 0.3) * Math.PI) * 0.25 : Math.abs(Math.sin(t * 5 + c.ph)) * 0.04),
      c.z
    );
    c.m.rotation.y = yawAt(c.i) + (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
}
// AI: a lane beside a walker it sees
function walkersDodge(r, to) {
  for (const c of critters) {
    const d = idw(c.i - r.idx);
    if (d > 4 && d < 80 && Math.abs(c.lat + c.dir * 1.2 - to) < 2.8) return c.lat + (to > c.lat ? 3.4 : -3.4);
  }
  return to;
}
// ---------- v17 real surfaces: photo textures (Poly Haven, CC0, see assets/tex/QUELLEN.md) loaded at boot ----------
// TX holds the loaded textures; TXA lists what to do once one has arrived. Until then (or if a file is missing) the
// drawn canvas textures below stay in place, so the game never waits on them.
const TX = {};
const TXA = [];
// ---------- v17 Meshy scenery (castle palace, towers, gatehouse, belfries, clockwork): each model is one mesh with one
// texture, drawn as instances at fixed places. They stream in after the start screen is ready (until then the simple
// code shapes stand there) and neither cast nor receive shadows. One shared shader, compiled at boot by a hidden dummy,
// so nothing stalls mid-race. ----------
const MAPM = { q: [], on: {}, busy: true };
window.__map = MAPM;
function mapMat(tex, em = 0.16) {
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.82,
    metalness: 0,
    envMapIntensity: 0.4,
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: em
  });
}
function mapAdd(file, spots, after, em) {
  MAPM.q.push([file, spots, after, em]);
}
function mapNext() {
  const e = MAPM.q.shift();
  if (!e) {
    MAPM.busy = false;
    return;
  }
  MAPM.busy = true;
  const [file, spots0, after, em] = e;
  const groups = spots0.some(s => s.length && Array.isArray(s[0])) ? spots0 : [spots0];
  const L = MAPM.L || (MAPM.L = new GLTFLoader());
  const nx = () => setTimeout(mapNext, 60);
  L.load(
    'assets/models/map/' + file + '.glb?v=' + BUILD,
    g => {
      try {
        let src = null;
        g.scene.traverse(o => {
          if (o.isMesh && !src) src = o;
        });
        const tex = src.material.map;
        tex.anisotropy = 4;
        R.initTexture(tex);
        const mt = mapMat(tex, em);
        let im = null;
        for (const spots of groups) {
          if (!spots.length) continue;
          im = new T.InstancedMesh(src.geometry, mt, spots.length);
          spots.forEach(([x, y, z, ry, s, sy, sz], k) => {
            dm.position.set(x, y, z);
            dm.rotation.set(0, ry, 0);
            dm.scale.set(s, sy || s, sz || s);
            dm.updateMatrix();
            im.setMatrixAt(k, dm.matrix);
          });
          im.castShadow = false;
          im.receiveShadow = false;
          im.computeBoundingSphere();
          S.add(im);
        }
        dm.scale.set(1, 1, 1);
        dm.rotation.set(0, 0, 0);
        MAPM.on[file] = im;
        if (after) after(im);
      } catch (e) {
        console.warn('map', file, e);
      }
      nx();
    },
    undefined,
    nx
  );
}
// ---------- v18 tribuene: stands with four ranks, wooden benches, stairs, castle wall with doorways; the eight fan
// characters and their cheer ----------
// Spectators: eight fan characters (fox, frog, robot, moth, human, plant figure, raccoon, alien) from
// assets/models/map/fans.glb, all on ONE atlas (assets/tex/fans_atlas.webp). They are pre-arranged as double blocks of
// seats (three arrangements) that repeat along every stand. Near the camera the front rank uses the detailed meshes and
// the ranks behind the simple ones; further away only the two front ranks are meshes and the rest are picture cards;
// far away everything is a card (CROWD.tick switches per piece by distance).
// All movement is in the vertex shader: arms swing about the shoulder, hop, lean, ears/antennae/flag sway. The cheer is
// no timer:
// CROWD.tick passes the positions of the twelve riders, a figure gets excited while riders are close (a group counts
// more than one rider) and calms down after them. Every figure has its own small delay and its own way to cheer, so
// twins in one block differ.
const CROWD = {
  pieces: [],
  chunks: [],
  back: null,
  far: null,
  ZERO: new T.Matrix4().makeScale(0, 0, 0),
  near: 46,
  mid: 100,
  grp: Array.from({ length: 12 }, () => new T.Vector3()),
  tick() {}
};
const FAN = {
  H: 2.3,
  names: ['fox', 'frog', 'robot', 'moth', 'human', 'plant', 'raccoon', 'alien'],
  // shoulder (x,y) and hand (x,y) of the unit-high master figures; the moth has wings instead of arms
  arm: {
    fox: [0.105, 0.5, 0.335, 0.335],
    frog: [0.135, 0.46, 0.32, 0.26],
    robot: [0.16, 0.39, 0.275, 0.19],
    human: [0.105, 0.655, 0.245, 0.36],
    plant: [0.21, 0.285, 0.418, 0.185],
    raccoon: [0.15, 0.445, 0.36, 0.325],
    alien: [0.115, 0.42, 0.28, 0.195]
  }
};
function fanAnim(m, card) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = WAVE;
    sh.uniforms.uG = { value: CROWD.grp };
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uT;uniform vec3 uG[12];attribute vec4 aF;attribute vec4 aB;attribute vec3 aP;varying float vRole;
vec3 fRot(vec3 v,vec3 ax,float a){float c=cos(a),s=sin(a);return v*c+cross(ax,v)*s+ax*dot(ax,v)*(1.-c);}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{vRole=aF.w;float fx=max(1e-4,length(instanceMatrix[0].xyz)),ih=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453),fh=fract(aF.x*13.7+ih*5.3),f2=fract(fh*7.31),f3=fract(fh*3.17+.4);
 vec3 wb=(instanceMatrix*vec4(aB.xyz,1.)).xyz;float ex=0.;
 for(int k=0;k<12;k++){ex+=uG[k].z*(1.-smoothstep(30.,66.,distance(wb.xz,uG[k].xy)+(fh-.5)*18.));}
 ex=min(1.,ex)*(.72+.28*f3);
 int ty=int(aF.w+.5);float sw=sin(uT*(6.5+f2*3.)+fh*40.),idle=sin(uT*(1.1+f2)+fh*31.),hop=.12;
` +
          (card
            ? ` if(ty==0)hop=.8;else if(ty==3||f2>=.5)hop=.3;
 vec3 cd=cameraPosition-instanceMatrix[3].xyz;vec2 cl=normalize(vec2(dot(instanceMatrix[0].xyz,cd)/fx-aB.x*fx,dot(instanceMatrix[2].xyz,cd)-aB.z));
 transformed=aB.xyz+vec3(cl.y/fx,0.,-cl.x)*aP.x+vec3(0.,aP.y+ex*hop*max(0.,sw)+.02*idle,0.);
`
            : ` float side=sign(aF.y),wgt=abs(aF.y),up=0.,osc=0.,lean=0.,rest=.06,work=0.,look=0.;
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
`) +
          ` if(fh<.07&&ty<8)transformed=aB.xyz;}`
      );
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRole;');
    // the workshop robot is copper: its pale shell takes the colour, eyes and dark parts stay
    if (!card)
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nif(vRole>8.5){float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.4,.16)*(.22+mx*.9),(1.-smoothstep(.18,.4,mx-mn))*smoothstep(.12,.3,mx));}'
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.2;'
        );
  };
  m.customProgramCacheKey = () => 'fan18' + (card ? 'c' : 'm');
  return m;
}
const FANM = fanAnim(
  new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0, envMapIntensity: 0.3 }),
  false
);
const FANC = fanAnim(new T.MeshBasicMaterial({ color: '#efe4d8', alphaTest: 0.5, side: T.DoubleSide }), true);
function fanTex(t) {
  t.flipY = false;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  t.needsUpdate = true;
  FANM.map = FANC.map = t;
  FANM.needsUpdate = FANC.needsUpdate = true;
}
// called once when fans.glb has arrived (before the start button is released): builds the double blocks and puts one on
// every piece
function fanBuild(scene) {
  const src = {};
  scene.traverse(o => {
    if (o.isMesh) {
      o.updateWorldMatrix(true, false);
      const g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      src[o.name] = g;
    }
  });
  const H = FAN.H;
  const R4 = (() => {
    let s = 977;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  })();
  const UW = 2048;
  const UH = 1536;
  const raw = (pos, uv, aw, idx) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('_aw', new T.Float32BufferAttribute(aw, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // props (unit space of the master figures): the raccoon's flag on its raised arm, the frog's scarf (modelled in the
  // raised pose)
  const flag = (() => {
    const A = FAN.arm.raccoon;
    const l = Math.hypot(A[2] - A[0], A[3] - A[1]);
    const dx = (A[2] - A[0]) / l;
    const dy = (A[3] - A[1]) / l;
    const px = -dy;
    const py = dx;
    const z = 0.07;
    const pos = [];
    const uv = [];
    const aw = [];
    const idx = [];
    const quad = (a, b, c, d, ua, ub, uc, ud, w) => {
      const n = pos.length / 3;
      for (const [p, u, k] of [
        [a, ua, 0],
        [b, ub, 1],
        [c, uc, 2],
        [d, ud, 3]
      ]) {
        pos.push(p[0], p[1], p[2]);
        uv.push(u[0], u[1]);
        aw.push(1, w[k], 0);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2);
    };
    const at = t => [A[2] + dx * t, A[3] + dy * t];
    const p0 = at(-0.04);
    const p1 = at(0.62);
    const wu = [(768 + 32) / UW, (1280 + 32) / UH];
    quad(
      [p0[0] - px * 0.013, p0[1] - py * 0.013, z],
      [p1[0] - px * 0.013, p1[1] - py * 0.013, z],
      [p1[0] + px * 0.013, p1[1] + py * 0.013, z],
      [p0[0] + px * 0.013, p0[1] + py * 0.013, z],
      wu,
      wu,
      wu,
      wu,
      [0, 0, 0, 0]
    );
    quad(
      [p0[0], p0[1], z - 0.013],
      [p1[0], p1[1], z - 0.013],
      [p1[0], p1[1], z + 0.013],
      [p0[0], p0[1], z + 0.013],
      wu,
      wu,
      wu,
      wu,
      [0, 0, 0, 0]
    );
    const a = at(0.28);
    const b = at(0.6);
    quad(
      [a[0], a[1], z],
      [b[0], b[1], z],
      [b[0] + px * 0.34, b[1] + py * 0.34, z],
      [a[0] + px * 0.34, a[1] + py * 0.34, z],
      [2 / UW, 1470 / UH],
      [254 / UW, 1470 / UH],
      [254 / UW, 1282 / UH],
      [2 / UW, 1282 / UH],
      [0, 0, 0.8, 0.8]
    );
    return raw(pos, uv, aw, idx);
  })();
  const scarf = (() => {
    const pts = [
      [-0.175, 0.73],
      [-0.3, 0.9]
    ];
    for (let k = 1; k < 8; k++) {
      const u = k / 8;
      pts.push([-0.3 + 0.6 * u, 0.9 + 0.19 * Math.sin(Math.PI * u)]);
    }
    pts.push([0.3, 0.9], [0.175, 0.73]);
    const pos = [];
    const uv = [];
    const aw = [];
    const idx = [];
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(n - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      const u = (258 + (k / (n - 1)) * 508) / UW;
      pos.push(
        pts[k][0] + nx * 0.055,
        pts[k][1] + ny * 0.055,
        0.06,
        pts[k][0] - nx * 0.055,
        pts[k][1] - ny * 0.055,
        0.06
      );
      uv.push(u, 1282 / UH, u, 1406 / UH);
      aw.push(1, 2, 0, 1, 2, 0);
      if (k) {
        const q = k * 2;
        idx.push(q - 2, q - 1, q, q, q - 1, q + 1, q - 2, q, q - 1, q, q + 1, q - 1);
      }
    }
    return raw(pos, uv, aw, idx);
  })();
  // one figure (or prop) in block space: scaled, turned, moved; per vertex aF (id, arm weight, second weight, type), aB
  // (foot point, yaw), aP (shoulder of its arm)
  const put = (g0, ty, x, y, z, yaw, sc, id, role) => {
    const A = FAN.arm[FAN.names[ty]];
    const k = H * sc;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const P = g0.attributes.position;
    const Nn = g0.attributes.normal;
    const U = g0.attributes.uv;
    const AW = g0.attributes._aw;
    const n = P.count;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const aF = new Float32Array(n * 4);
    const aB = new Float32Array(n * 4);
    const aP = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const px = P.getX(i) * k;
      const py = P.getY(i) * k;
      const pz = P.getZ(i) * k;
      const aw = A && AW ? AW.getX(i) : 0;
      const sec = AW ? AW.getY(i) : 0;
      const nx = Nn.getX(i);
      const nz = Nn.getZ(i);
      pos[i * 3] = x + px * c + pz * s;
      pos[i * 3 + 1] = y + py;
      pos[i * 3 + 2] = z - px * s + pz * c;
      nor[i * 3] = nx * c + nz * s;
      nor[i * 3 + 1] = Nn.getY(i);
      nor[i * 3 + 2] = -nx * s + nz * c;
      uv[i * 2] = U.getX(i);
      uv[i * 2 + 1] = U.getY(i);
      aF[i * 4] = id;
      aF[i * 4 + 1] = aw;
      aF[i * 4 + 2] = sec;
      aF[i * 4 + 3] = role === undefined ? ty : role;
      aB[i * 4] = x;
      aB[i * 4 + 1] = y;
      aB[i * 4 + 2] = z;
      aB[i * 4 + 3] = yaw;
      if (sec > 1.5) {
        aP[i * 3] = 0;
        aP[i * 3 + 1] = 0.55 * k;
        aP[i * 3 + 2] = 0.24 * k;
      } else if (aw) {
        const sx = Math.sign(aw) * A[0] * k;
        aP[i * 3] = x + sx * c;
        aP[i * 3 + 1] = y + A[1] * k;
        aP[i * 3 + 2] = z - sx * s;
      } else {
        aP[i * 3] = x;
        aP[i * 3 + 1] = y;
        aP[i * 3 + 2] = z;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('aF', new T.BufferAttribute(aF, 4));
    g.setAttribute('aB', new T.BufferAttribute(aB, 4));
    g.setAttribute('aP', new T.BufferAttribute(aP, 3));
    g.setIndex(Array.from(g0.index.array));
    return g;
  };
  const card = (ty, x, y, z, yaw, sc, id) => {
    const k = H * sc;
    const w = (1.04 * k) / 2;
    const y0 = -0.02 * k;
    const y1 = 1.02 * k;
    const u0 = (ty * 256 + 1.5) / UW;
    const u1 = (ty * 256 + 254.5) / UW;
    const v0 = 1025.5 / UH;
    const v1 = 1278.5 / UH;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([x, y, z, x, y, z, x, y, z, x, y, z], 3));
    g.setAttribute('normal', new T.Float32BufferAttribute([0, 0.6, -0.8, 0, 0.6, -0.8, 0, 0.6, -0.8, 0, 0.6, -0.8], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([u0, v1, u1, v1, u1, v0, u0, v0], 2));
    g.setAttribute('aF', new T.Float32BufferAttribute([id, 0, 0, ty, id, 0, 0, ty, id, 0, 0, ty, id, 0, 0, ty], 4));
    g.setAttribute('aB', new T.Float32BufferAttribute([x, y, z, yaw, x, y, z, yaw, x, y, z, yaw, x, y, z, yaw], 4));
    g.setAttribute('aP', new T.Float32BufferAttribute([-w, y0, 0, w, y0, 0, w, y1, 0, -w, y1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const FRONT = [
    [1, 0, 4, 6, 2, 7, 3, 0, 5, 1],
    [6, 2, 0, 5, 3, 1, 4, 7, 0, 6],
    [0, 7, 1, 3, 6, 2, 0, 5, 4, 1]
  ];
  const G = { near: [], mid: [], back: [], all: [] };
  const big = g => {
    g.computeBoundingSphere();
    g.boundingSphere.radius += 3.2;
    return g;
  };
  for (let a = 0; a < 3; a++) {
    const near = [];
    const mid = [];
    const back = [];
    const all = [];
    let prev = [];
    for (let r = 0; r < 4; r++) {
      const row = [];
      for (let q = 0; q < 10; q++) {
        let ty = FRONT[a][q];
        let n = 0;
        if (r)
          do {
            ty = (R4() * 8) | 0;
            n++;
          } while (n < 24 && (ty === row[q - 1] || ty === row[q - 2] || ty === prev[q]));
        row.push(ty);
        const x = (q < 5 ? -4.8 : 4.8) + ((q % 5) - 2) * 1.42 + (r % 2 ? 0.33 : -0.33) + (R4() - 0.5) * 0.24;
        const y = CROWD.Y0 + r * CROWD.RH;
        const z = r * CROWD.RD + 0.95 + (R4() - 0.5) * 0.3;
        const yaw = Math.PI + (R4() - 0.5) * 0.6;
        const sc = 0.9 + R4() * 0.2;
        const id = R4();
        const mesh = lod => {
          const g0 = src['fan_' + FAN.names[ty] + '_' + lod];
          if (!g0) return [];
          const o = [put(g0, ty, x, y, z, yaw, sc, id)];
          if (ty === 6) o.push(put(flag, ty, x, y, z, yaw, sc, id));
          if (ty === 1) o.push(put(scarf, ty, x, y, z, yaw, sc, id));
          return o;
        };
        near.push(...mesh(r ? 1 : 0));
        if (r < 2) mid.push(...mesh(1));
        else back.push(card(ty, x, y, z, yaw, sc, id));
        all.push(card(ty, x, y, z, yaw, sc, id));
      }
      prev = row;
    }
    G.near.push(big(mergeGeometries(near)));
    G.mid.push(big(mergeGeometries(mid)));
    G.back.push(big(mergeGeometries(back)));
    G.all.push(big(mergeGeometries(all)));
  }
  // meshes: one object per piece and detail level (only what is near gets drawn). Cards: ONE object per arrangement for
  // all stands; a piece that is not at that distance gets an empty matrix there, so the far crowd of the whole track
  // costs six draw calls
  const cnt = [0, 1, 2].map(a => CROWD.pieces.filter(p => p.a === a).length);
  const cards = g =>
    g.map((q, a) => {
      const o = new T.InstancedMesh(q, FANC, Math.max(1, cnt[a]));
      for (let k = 0; k < o.count; k++) o.setMatrixAt(k, CROWD.ZERO);
      o.castShadow = o.receiveShadow = false;
      o.frustumCulled = false;
      S.add(o);
      return o;
    });
  CROWD.back = cards(G.back);
  CROWD.far = cards(G.all);
  const slot = [0, 0, 0];
  for (const p of CROWD.pieces) {
    const mk = g => {
      const o = new T.InstancedMesh(g, FANM, 1);
      o.setMatrixAt(0, p.M);
      o.instanceMatrix.needsUpdate = true;
      o.castShadow = o.receiveShadow = false;
      o.computeBoundingSphere();
      o.visible = false;
      S.add(o);
      return o;
    };
    CROWD.chunks.push({
      x: p.x,
      z: p.z,
      l: -1,
      a: p.a,
      k: slot[p.a]++,
      M: p.M,
      near: mk(G.near[p.a]),
      mid: mk(G.mid[p.a])
    });
  }
  if (CROWD.shop) CROWD.shop({ src, put, raw, UW, UH });
} // v18: the robot and the fox of the workshop tunnel are two more figures of the same kind
CROWD.Y0 = 0.6;
CROWD.RH = 1.15;
CROWD.RD = 2.4;
// which detail each block of seats shows, and where the riders are (the figures cheer for them)
CROWD.tick = () => {
  const n2 = CROWD.near * CROWD.near;
  const m2 = CROWD.mid * CROWD.mid;
  for (const c of CROWD.chunks) {
    const d = (cam.position.x - c.x) ** 2 + (cam.position.z - c.z) ** 2;
    const l = d < n2 ? 0 : d < m2 ? 1 : 2;
    if (l !== c.l) {
      c.l = l;
      c.near.visible = l === 0;
      c.mid.visible = l === 1;
      const b = CROWD.back[c.a];
      const f = CROWD.far[c.a];
      b.setMatrixAt(c.k, l === 1 ? c.M : CROWD.ZERO);
      f.setMatrixAt(c.k, l === 2 ? c.M : CROWD.ZERO);
      b.instanceMatrix.needsUpdate = f.instanceMatrix.needsUpdate = true;
    }
  }
  for (let k = 0; k < 12; k++) {
    const r = racers[k];
    const g = CROWD.grp[k];
    if (r) g.set(r.x, r.z, r.me ? 0.8 : 0.42);
    else g.z = 0;
  }
};
// ---------- tyre barrier ----------
// One 4 m module from Blender: on the outside of the real bends on ground sections, bent along the curve
// (one instance per 4 m, turned to the track), its front exactly on the wall face WF, so what you see is what you hit.
// A wall contact pushes the nearby modules back a little and they spring back (drawing only).
const BANDE = { segs: [], hits: [] };
function bandeBuild(geo) {
  const segs = [];
  for (let i = 0; i < N;) {
    const c = CURV[i];
    if (Math.abs(c) > 1 / 170 && okR(i) && okR(i + 4) && okR(i - 4) && !openEdge(i)) {
      const s = Math.sign(c);
      const o = s * (WF[i] + 0.36);
      const p = at(i, o);
      segs.push({ i, s, x: p.x, y: p.y, z: p.z, h: yawAt(i), d: 0, n: NL[i] });
    }
    let j = i;
    let len = 0;
    while (len < 4 && j < N - 1) {
      len += L[j + 1] - L[j];
      j++;
    }
    i = j + (len < 4 ? 1 : 0);
  }
  const m = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.4 }),
    segs.length
  );
  m.receiveShadow = true;
  m.castShadow = true;
  BANDE.m = m;
  BANDE.segs = segs;
  segs.forEach((g, k) => bandeSet(k));
  S.add(m);
}
function bandeSet(k) {
  const g = BANDE.segs[k];
  dm.position.set(g.x + g.n.x * g.s * g.d, g.y, g.z + g.n.z * g.s * g.d);
  dm.rotation.set(0, g.h, g.d * g.s * 0.15);
  dm.scale.set(1, 1, 1);
  dm.updateMatrix();
  BANDE.m.setMatrixAt(k, dm.matrix);
}
function bandeHit(x, z, f) {
  if (!BANDE.m) return;
  for (let k = 0; k < BANDE.segs.length; k++) {
    const g = BANDE.segs[k];
    const d2 = (g.x - x) ** 2 + (g.z - z) ** 2;
    if (d2 < 36) g.d = Math.max(g.d, 0.28 * f * (1 - Math.sqrt(d2) / 6));
  }
}
function bandeTick(dt) {
  if (!BANDE.m) return;
  let ch = false;
  for (let k = 0; k < BANDE.segs.length; k++) {
    const g = BANDE.segs[k];
    if (g.d > 0) {
      g.d = Math.max(0, g.d - dt * 0.9);
      bandeSet(k);
      ch = true;
    }
  }
  if (ch) BANDE.m.instanceMatrix.needsUpdate = true;
}
// ---------- boost pads ----------
// boost pads: glowing orange/gold chevron plates (own design), clearly brighter than the asphalt
const padT = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#ff6408';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff1a8';
  for (let y = 8; y < h; y += 64) {
    g.beginPath();
    g.moveTo(10, y + 40);
    g.lineTo(w / 2, y);
    g.lineTo(w - 10, y + 40);
    g.lineTo(w - 10, y + 58);
    g.lineTo(w / 2, y + 18);
    g.lineTo(10, y + 58);
    g.closePath();
    g.fill();
  }
  g.strokeStyle = '#fff1a8';
  g.lineWidth = 8;
  g.strokeRect(4, 4, w - 8, h - 8);
});
padT.wrapT = T.RepeatWrapping;
const padM = mat('#fff', {
  map: padT,
  emissive: '#ff5a00',
  emissiveMap: padT,
  emissiveIntensity: 0.75,
  roughness: 0.4,
  envMapIntensity: 0.2
});
for (const pd of SEC.pads) {
  const m = add(new T.PlaneGeometry(pd.w || 3.2, 6.2), padM, S, 0, 0, 0, false);
  const p = at(pd.i, pd.o, 0.06 + rampH(pd.i, pd.o));
  m.position.copy(p);
  m.rotation.set(-Math.PI / 2, yawAt(pd.i), 0, 'YXZ');
  pd.m = m;
  pd.p = p;
}
// ---------- colour world of the game: name -> [colour, roughness, metal, glow] ----------
// Written by tools/forge/palette.py (python3 tools/forge/palette.py). Change colours there, not here.
const PALETTE = {
  nacht: ['#232a63', 0.55, 0, 0],
  tiefblau: ['#1a1f4a', 0.6, 0, 0],
  violett: ['#6a4bd0', 0.5, 0, 0],
  flieder: ['#a78be8', 0.55, 0, 0],
  creme: ['#fff1d6', 0.5, 0, 0],
  weiss: ['#f6f8ff', 0.45, 0, 0],
  schwarz: ['#15172b', 0.5, 0, 0],
  gold: ['#f2b84b', 0.28, 0.85, 0],
  abzeichen: ['#ffcb52', 0.3, 0.35, 0.14],
  messing: ['#c98f3a', 0.35, 0.8, 0],
  silber: ['#cfd8ea', 0.25, 0.85, 0],
  eisen: ['#4a5170', 0.45, 0.6, 0],
  kupfer: ['#d07a4a', 0.35, 0.75, 0],
  kristall: ['#6ff2ff', 0.15, 0, 0.85],
  kristallviolett: ['#b98cff', 0.15, 0, 0.75],
  kristallpink: ['#ff8fd0', 0.15, 0, 0.75],
  sternlicht: ['#fff3b8', 0.3, 0, 1],
  laterne: ['#ffc45c', 0.3, 0, 0.95],
  fenster: ['#ffb347', 0.4, 0, 0.9],
  glut: ['#ff7a2e', 0.4, 0, 0.9],
  neongruen: ['#7dff9a', 0.3, 0, 0.8],
  neonrot: ['#ff4d5e', 0.3, 0, 0.85],
  fels: ['#6d74a3', 0.9, 0, 0],
  felsdunkel: ['#474d7c', 0.92, 0, 0],
  felshell: ['#9aa2cf', 0.88, 0, 0],
  schnee: ['#e6f0ff', 0.7, 0, 0],
  eis: ['#a9dcff', 0.15, 0, 0.12],
  moos: ['#3f9a7e', 0.9, 0, 0],
  laub: ['#2f8a83', 0.85, 0, 0],
  laubhell: ['#57c2a0', 0.85, 0, 0],
  laubviolett: ['#7f62d8', 0.85, 0, 0],
  laubpink: ['#e07ac0', 0.85, 0, 0],
  tanne: ['#23636f', 0.88, 0, 0],
  rinde: ['#6b4a63', 0.9, 0, 0],
  holz: ['#a06a4e', 0.75, 0, 0],
  holzdunkel: ['#5e3f52', 0.8, 0, 0],
  holzhell: ['#d79a68', 0.7, 0, 0],
  pilzrot: ['#e8506a', 0.5, 0, 0.1],
  pilzblau: ['#4d8df0', 0.5, 0, 0.16],
  pilzstiel: ['#f3e3d8', 0.7, 0, 0.05],
  putz: ['#e9dcd9', 0.85, 0, 0],
  putzwarm: ['#f2cfae', 0.85, 0, 0],
  putzblau: ['#a9b9ea', 0.85, 0, 0],
  stein: ['#9298bd', 0.88, 0, 0],
  steinhell: ['#c4c9e6', 0.85, 0, 0],
  dachblau: ['#3557b8', 0.6, 0, 0],
  dachrot: ['#c04468', 0.6, 0, 0],
  dachviolett: ['#6a43b5', 0.6, 0, 0],
  dachtuerkis: ['#2a94a6', 0.6, 0, 0],
  gummi: ['#20222e', 0.85, 0, 0],
  gummihell: ['#3a3e52', 0.8, 0, 0],
  glas: ['#8fd3ff', 0.08, 0.1, 0.1],
  glasdunkel: ['#1b2b52', 0.08, 0.3, 0.02],
  rot: ['#e23b4e', 0.32, 0, 0],
  orange: ['#ff8a2b', 0.32, 0, 0],
  gelb: ['#ffcf3a', 0.32, 0, 0],
  gruen: ['#48c063', 0.35, 0, 0],
  tuerkis: ['#1fb8b0', 0.32, 0, 0],
  blau: ['#2f6df0', 0.32, 0, 0],
  pink: ['#ff5fa8', 0.32, 0, 0],
  lila: ['#8a4df0', 0.32, 0, 0]
};
// ---------- moving obstacles on a fixed clock (RACE.t): every rider sees the same thing, nothing is random ----------
// A track lists them in SEC.hazards (sides in metres from the middle, + = driver's left; heights above the road) and
// hangs a figure on each entry (h.m, an Object3D). Kinds:
//   pendulum {i, c, len, piv, amp, per, r}        swings across the road
//   roller   {i, from, to, r, roll, every}        rolls across the road in `roll` seconds, then waits outside
// falling  {i0, i1, wide, every, warn, r, seed} drops from the sky; a ring (h.ring) shows the spot `warn` seconds
// before
//   spring   {i, o, r, vy}                        throws riders up like a ramp, does no harm
// `shift` moves an entry on the clock. The state of an entry lies in h.s = {i, lat, y, live, k}.
const HAZARD_AT = {
  pendulum(h, t, s) {
    s.k = h.amp * Math.sin((t * 2 * Math.PI) / h.per);
    s.i = h.i;
    s.lat = h.c + h.len * Math.sin(s.k);
    s.y = h.piv - h.len * Math.cos(s.k) - h.r;
    s.live = true;
  },
  roller(h, t, s) {
    s.k = (t % h.every) / h.roll;
    s.i = h.i;
    s.lat = h.from + (h.to - h.from) * Math.min(1, s.k);
    s.y = 0;
    s.live = s.k < 1;
  },
  falling(h, t, s) {
    const n = Math.floor(t / h.every);
    const u = t - n * h.every;
    const f = q => {
      const x = Math.sin((n + 1) * q + h.seed * 17.3) * 43758.5453;
      return x - Math.floor(x);
    };
    s.n = n;
    s.k = u / h.warn;
    s.i = Math.round(h.i0 + f(12.99) * (h.i1 - h.i0));
    s.lat = (f(78.23) * 2 - 1) * h.wide;
    s.y = Math.max(0, (h.warn - u) * 70);
    s.live = u >= h.warn && u < h.warn + 0.22;
  },
  spring(h, t, s) {
    s.i = h.i;
    s.lat = h.o;
    s.y = 0;
    s.live = true;
    s.k = 0;
  }
};
// what a hit does to the rider (items/hits.js)
const HAZARD_KIND = { pendulum: 'tumble', roller: 'tumble', falling: 'mine' };
const hazardClock = h => (RACE.go ? RACE.t : 0) + (h.shift || 0) + 60;
const hazardAt = (h, t) => {
  HAZARD_AT[h.kind](h, t, h.s || (h.s = {}));
  return h.s;
};
function hazardsStep() {
  for (const h of SEC.hazards) {
    const s = hazardAt(h, hazardClock(h));
    if (h.kind === 'falling' && s.live && h.boom !== s.n) {
      h.boom = s.n;
      const p = at(s.i, s.lat, 0.4);
      const d = Math.sqrt(dist2(p, st));
      if (d < 120) {
        sfx('fw', 1 - d / 120);
        burst(p, '#ffe38a');
        burst(p, '#9fe8ff');
      }
    }
    for (const r of racers) {
      const di = idw(r.idx - s.i);
      const ds = (di > N / 2 ? di - N : di) * 0.6;
      if (Math.abs(ds) > 6) continue;
      const dl = latOf(r) - s.lat;
      const h0 = r.y - rampH(r.idx, latOf(r));
      const inside = ds * ds + dl * dl < (h.r + 0.55) ** 2;
      if (h.kind === 'spring') {
        if (inside && r.ground && r.stun <= 0 && !r.fall) {
          r.vy = h.vy;
          r.ground = false;
          r.air = true;
          r.airT = 0;
          r.trick = false;
          r.rampV = 0;
          h.hop = 0.5;
          if (r.me || dist2(r, st) < 900) sfx('swing');
        }
      } else if (inside && s.live && h0 < s.y + h.r * 2 && h0 + 1.7 > s.y) {
        if (!(h.hit || (h.hit = new Set())).has(r.id)) {
          h.hit.add(r.id);
          hitRacer(r, HAZARD_KIND[h.kind], 'track');
        }
      } else if (h.hit && ds * ds + dl * dl > (h.r + 2.5) ** 2) {
        h.hit.delete(r.id);
      }
    }
  }
}
// AI: where will it be when I get there? Then a lane beside it, on the side with more room
const hazardGuess = {};
function hazardsDodge(r, to) {
  for (const h of SEC.hazards) {
    if (h.kind === 'spring') continue;
    const ahead = idw((h.i ?? h.i0) - r.idx);
    const span = h.i === undefined ? h.i1 - h.i0 : 0;
    if (ahead > 95 && ahead < N - span) continue;
    HAZARD_AT[h.kind](h, hazardClock(h) + (h.i === undefined ? 0.5 : (ahead * 0.6) / Math.max(12, r.spd)), hazardGuess);
    const g = hazardGuess;
    const d = idw(g.i - r.idx);
    if (d < 3 || d > 95 || (h.kind !== 'falling' && !g.live) || (h.kind === 'falling' && g.k > 1.2)) continue;
    const room = h.r + 2.1;
    if (Math.abs(g.lat - to) < room) {
      const side = to >= g.lat ? 1 : -1;
      const a = g.lat + side * room;
      to = Math.abs(a) < W - 1 ? a : g.lat - side * room;
    }
  }
  return to;
}
// drawing: place the figures (TRACK.frame)
function hazardsFrame(dt, t) {
  for (const h of SEC.hazards) {
    const s = hazardAt(h, hazardClock(h));
    const m = h.m;
    if (!m) continue;
    if (h.kind === 'pendulum') {
      m.rotation.z = s.k;
      continue;
    }
    const p = at(s.i, s.lat, rampH(s.i, s.lat));
    if (h.kind === 'roller') {
      m.visible = s.live;
      m.position.set(p.x, p.y + h.r * 0.96, p.z);
      m.rotation.y = yawAt(h.i);
      m.children[0].rotation.z = -s.lat / h.r;
    } else if (h.kind === 'falling') {
      m.visible = s.k < 1.02;
      m.position.set(p.x, p.y + s.y + 0.6, p.z);
      m.rotation.y = t * 5;
      h.ring.visible = s.k < 1.14;
      h.ring.position.set(p.x, p.y + 0.09, p.z);
      h.ring.scale.setScalar(h.r * (1.9 - 0.9 * Math.min(1, s.k)));
      h.ring.material.opacity = Math.min(1, s.k * 2) * (0.55 + 0.45 * Math.sin(t * 18));
    } else if (h.kind === 'spring') {
      h.hop = Math.max(0, (h.hop || 0) - dt);
      const q = Math.sin(h.hop * 26) * h.hop * 0.7;
      m.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
    }
  }
}
// ---------- lamp light without real lamps ----------
// A night track has hundreds of lanterns; real lights would be far too slow. Every lamp is only a point in a list:
// while the scenery is built, each vertex (road, land, edges) and each placed prop asks litAt() how much light arrives
// there and stores it (attribute aLit, added in core/forge.js). At race time that costs nothing. Riders ask once per
// picture (riderLight).
const LAMPS = { list: [], cell: 16, grid: new Map(), key: (a, b) => (a + 4096) * 8192 + b + 4096 };
function addLamp(x, y, z, color = '#ffb45a', reach = 12, power = 1, halo = 0.34) {
  const c = new T.Color(color);
  const l = { x, y, z, r: c.r * power, g: c.g * power, b: c.b * power, reach, w: 1 / (reach * reach), halo };
  const q = LAMPS.cell;
  LAMPS.list.push(l);
  for (let a = Math.floor((x - reach) / q); a <= Math.floor((x + reach) / q); a++)
    for (let b = Math.floor((z - reach) / q); b <= Math.floor((z + reach) / q); b++) {
      const k = LAMPS.key(a, b);
      const L = LAMPS.grid.get(k);
      if (L) L.push(l);
      else LAMPS.grid.set(k, [l]);
    }
  return l;
}
// light at a point, optionally for a surface that faces (nx,ny,nz); result in out[o..o+2]
function litAt(x, y, z, out, o = 0, nx = 0, ny = 0, nz = 0) {
  let r = 0;
  let g = 0;
  let b = 0;
  const L = LAMPS.grid.get(LAMPS.key(Math.floor(x / LAMPS.cell), Math.floor(z / LAMPS.cell)));
  if (L)
    for (const l of L) {
      const dx = l.x - x;
      const dy = l.y - y;
      const dz = l.z - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      const f = 1 - d2 * l.w;
      if (f <= 0) continue;
      let k = f * f;
      if (nx || ny || nz) {
        const c = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2 + 0.01);
        k *= Math.max(0, 0.35 + 0.65 * c);
      }
      r += l.r * k;
      g += l.g * k;
      b += l.b * k;
    }
  out[o] = r;
  out[o + 1] = g;
  out[o + 2] = b;
  return out;
}
const litByte = v => Math.min(255, Math.sqrt(v) * 85); // how aLit is stored in a byte (the shader squares it again)
// a soft halo around every lamp (halo = size as a share of its reach, 0 = none): all of them in one draw call
function lampHalos(strength = 0.5) {
  const L = LAMPS.list.filter(l => l.halo > 0);
  const pos = [];
  const col = [];
  const size = [];
  const q = new T.Color();
  for (const l of L) {
    pos.push(l.x, l.y, l.z);
    q.setRGB(l.r, l.g, l.b);
    const k = 1 / Math.max(q.r, q.g, q.b, 0.01);
    col.push(q.r * k, q.g * k, q.b * k);
    size.push(l.reach * l.halo);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('aS', new T.Float32BufferAttribute(size, 1));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: T.AdditiveBlending,
      uniforms: { uH: { value: innerHeight * PR }, uA: { value: strength } },
      vertexShader:
        'attribute vec3 color;attribute float aS;uniform float uH;varying vec4 vC;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;gl_Position=projectionMatrix*p;gl_Position.z-=aS*.35*gl_Position.w/max(d,1.)*.02;gl_PointSize=clamp(aS*projectionMatrix[1][1]*uH*.5/max(d,.1),0.,190.);vC=vec4(color,(1.-smoothstep(170.,420.,d))*smoothstep(1.5,7.,d));}',
      fragmentShader:
        'varying vec4 vC;uniform float uA;void main(){float r=length(gl_PointCoord*2.-1.),a=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(vC.rgb*a*vC.a*uA,1.);}'
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.userData.keep = true;
  S.add(m);
  LAMPS.halos = m;
  return m;
}
// ---------- geometry built in the browser, in the vertex format of core/forge.js (colour, material, lamp light per
// corner) ----------
// forgeBuilder() collects flat pieces into squares of `cell` metres, so only what the camera sees is drawn. Colours are
// names from PALETTE (core/palette.js, the colour world shared with tools/forge).
const PAL = new Map();
function pal(name) {
  let e = PAL.get(name);
  if (!e) {
    const [hex, rough, metal, glow] = PALETTE[name] || [name, 0.7, 0, 0];
    const c = parseInt(hex.slice(1), 16);
    e = [c >> 16, (c >> 8) & 255, c & 255, Math.round(rough * 255), Math.round(metal * 255), Math.round(glow * 255)];
    PAL.set(name, e);
  }
  return e;
}
function forgeBuilder(cell = 150) {
  const cells = new Map();
  const lit = [0, 0, 0];
  const pile = (x, z) => {
    const k = Math.floor(x / cell) + ',' + Math.floor(z / cell);
    let c = cells.get(k);
    if (!c) cells.set(k, (c = { p: [], n: [], c: [], m: [], l: [], i: [] }));
    return c;
  };
  const B = {
    // one corner; shade darkens the colour (0..1)
    corner(c, p, n, m, shade = 1) {
      const e = typeof m === 'string' ? pal(m) : m;
      c.p.push(p[0], p[1], p[2]);
      c.n.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0);
      c.c.push(e[0] * shade, e[1] * shade, e[2] * shade, 255);
      c.m.push(e[3], e[4], e[5], 0);
      litAt(p[0] + n[0] * 0.3, p[1] + n[1] * 0.3, p[2] + n[2] * 0.3, lit, 0, n[0], n[1], n[2]);
      c.l.push(litByte(lit[0]), litByte(lit[1]), litByte(lit[2]), 0);
      return c.p.length / 3 - 1;
    },
    // four corners in order (seen from outside against the clock); shade = one value or one per corner
    quad(a, b, c, d, m, shade = 1, normal = null) {
      const ux = b[0] - a[0];
      const uy = b[1] - a[1];
      const uz = b[2] - a[2];
      const vx = d[0] - a[0];
      const vy = d[1] - a[1];
      const vz = d[2] - a[2];
      let n = normal;
      if (!n) {
        n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const l = Math.hypot(...n) || 1;
        n = [n[0] / l, n[1] / l, n[2] / l];
      }
      const t = pile(a[0], a[2]);
      const s = k => (Array.isArray(shade) ? shade[k] : shade);
      const i = B.corner(t, a, n, m, s(0));
      B.corner(t, b, n, m, s(1));
      B.corner(t, c, n, m, s(2));
      B.corner(t, d, n, m, s(3));
      t.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    },
    // box standing on (x,y,z), size [w,h,d], turned by yaw; base = false leaves out the underside
    box(x, y, z, [w, h, d], yaw, m, top = m) {
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const q = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c];
      const X = w / 2;
      const Z = d / 2;
      B.quad(q(-X, 0, Z), q(X, 0, Z), q(X, h, Z), q(-X, h, Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(X, 0, -Z), q(-X, 0, -Z), q(-X, h, -Z), q(X, h, -Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(X, 0, Z), q(X, 0, -Z), q(X, h, -Z), q(X, h, Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(-X, 0, -Z), q(-X, 0, Z), q(-X, h, Z), q(-X, h, -Z), m, [0.75, 0.75, 1, 1]);
      B.quad(q(-X, h, Z), q(X, h, Z), q(X, h, -Z), q(-X, h, -Z), top);
    },
    // a cross-section pulled along the track: parts = [[o0,y0,o1,y1,material,shade0,shade1], ...] from the road
    // outwards (up the inner face, over the top, down the outer face); o = metres outwards from line(i) on side s (+1 =
    // driver's left), y = height above the road there. Material may be a function of the track point (null = nothing
    // there)
    along({ from, to, step = 4, s, line, parts, skip, floor = true }) {
      for (let i = from; i < to; i += step) {
        const j = Math.min(to, i + step);
        if (skip && (skip(i) || skip(j))) continue;
        const la = line(i);
        const lb = line(j);
        const A = (k, l, o, y) => {
          const e = s * (l + o);
          const v = at(k, e, y + (floor ? rampFloor(k, e) : 0));
          return [v.x, v.y, v.z];
        };
        for (const [o0, y0, o1, y1, m, s0 = 1, s1 = 1] of parts) {
          const mm = typeof m === 'function' ? m(i) : m;
          if (!mm) continue;
          const a = A(i, la, o0, y0);
          const b = A(j, lb, o0, y0);
          const c = A(j, lb, o1, y1);
          const d = A(i, la, o1, y1);
          if (s > 0) B.quad(a, b, c, d, mm, [s0, s0, s1, s1]);
          else B.quad(b, a, d, c, mm, [s0, s0, s1, s1]);
        }
      }
    },
    // meshes, one per square
    done(mat, { shadow = true, parent = S } = {}) {
      const out = [];
      for (const c of cells.values()) {
        const g = new T.BufferGeometry();
        const n = c.p.length / 3;
        g.setAttribute('position', new T.Float32BufferAttribute(c.p, 3));
        g.setAttribute('normal', new T.BufferAttribute(new Int8Array(c.n), 4, true));
        g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c.c), 4, true));
        g.setAttribute('_mat', new T.BufferAttribute(new Uint8Array(c.m), 4, true));
        g.setAttribute('aLit', new T.BufferAttribute(new Uint8Array(c.l), 4, true));
        g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(c.i, 1) : new T.Uint16BufferAttribute(c.i, 1));
        const m = new T.Mesh(g, mat);
        m.castShadow = shadow;
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        m.userData.keep = true;
        parent.add(m);
        out.push(m);
      }
      cells.clear();
      return out;
    }
  };
  return B;
}
const rampFloor = (i, o) => TRACK.floor(idw(i), o); // height of the banked road at side offset o
// ---------- land around a track: a height field that carries the road and grows into hills and mountains ----------
// landBuild() asks the track for every point: anchor(i) = {h: ground height at the road, far: ground height some way
// off}. Near the road the land lies just below it, further out it blends to `far` and to the shape(x,z,h,d) the track
// gives it (mountains, lake ...).
const LAND = { g: 10 };
const smoothNoise = (() => {
  const h = (x, z) => {
    const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return (x, z) => {
    const a = Math.floor(x);
    const b = Math.floor(z);
    const u = x - a;
    const v = z - b;
    const p = u * u * (3 - 2 * u);
    const q = v * v * (3 - 2 * v);
    return (h(a, b) * (1 - p) + h(a + 1, b) * p) * (1 - q) + (h(a, b + 1) * (1 - p) + h(a + 1, b + 1) * p) * q;
  };
})();
const fbm = (x, z, n = 4) => {
  let s = 0;
  let a = 0.5;
  let t = 0;
  for (let k = 0; k < n; k++) {
    s += a * smoothNoise(x, z);
    t += a;
    a *= 0.5;
    x = x * 2.03 + 17.1;
    z = z * 2.03 + 9.7;
  }
  return s / t;
};
const ridged = (x, z, n = 4) => {
  let s = 0;
  let a = 0.5;
  let t = 0;
  for (let k = 0; k < n; k++) {
    const v = 1 - Math.abs(smoothNoise(x, z) * 2 - 1);
    s += a * v * v;
    t += a;
    a *= 0.5;
    x = x * 2.07 + 31.7;
    z = z * 2.07 + 5.3;
  }
  return s / t;
};
function landBuild({ margin = 260, anchor, shape, reach = 170 }) {
  const g = LAND.g;
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (const p of P) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  x0 = Math.floor((x0 - margin) / g) * g;
  z0 = Math.floor((z0 - margin) / g) * g;
  const nx = Math.ceil((x1 + margin - x0) / g) + 1;
  const nz = Math.ceil((z1 + margin - z0) / g) + 1;
  const H = new Float32Array(nx * nz);
  const D = new Float32Array(nx * nz).fill(1e9);
  const SW = new Float32Array(nx * nz);
  const SA = new Float32Array(nx * nz);
  const SB = new Float32Array(nx * nz);
  Object.assign(LAND, { x0, z0, nx, nz, H, D });
  for (let i = 0; i < N; i += 5) {
    const p = P[i];
    const { h, far } = anchor(i);
    const a0 = Math.max(0, Math.ceil((p.x - reach - x0) / g));
    const a1 = Math.min(nx - 1, Math.floor((p.x + reach - x0) / g));
    const b0 = Math.max(0, Math.ceil((p.z - reach - z0) / g));
    const b1 = Math.min(nz - 1, Math.floor((p.z + reach - z0) / g));
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const dx = x0 + a * g - p.x;
        const dz = z0 + b * g - p.z;
        const d2 = dx * dx + dz * dz;
        const k = b * nx + a;
        if (d2 > reach * reach) continue;
        if (d2 < D[k]) D[k] = d2;
        const w = 1 / (d2 * d2 * d2 + 4e5);
        SW[k] += w;
        SA[k] += w * h;
        SB[k] += w * far;
      }
  }
  for (let b = 0; b < nz; b++)
    for (let a = 0; a < nx; a++) {
      const k = b * nx + a;
      const d = (D[k] = Math.sqrt(D[k]));
      const x = x0 + a * g;
      const z = z0 + b * g;
      const near = SW[k] ? SA[k] / SW[k] : 0;
      const far = SW[k] ? SB[k] / SW[k] : 0;
      const t = sm((d - 19) / 55);
      const edge = Math.min(a, b, nx - 1 - a, nz - 1 - b) * g;
      H[k] = shape(x, z, near + (far - near) * t, Math.min(d, reach * 1.4), edge);
    }
}
const landRead = (F, x, z) => {
  const u = Math.max(0, Math.min(LAND.nx - 1.001, (x - LAND.x0) / LAND.g));
  const v = Math.max(0, Math.min(LAND.nz - 1.001, (z - LAND.z0) / LAND.g));
  const a = Math.floor(u);
  const b = Math.floor(v);
  const p = u - a;
  const q = v - b;
  const k = b * LAND.nx + a;
  return (F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + LAND.nx] * (1 - p) + F[k + LAND.nx + 1] * p) * q;
};
LAND.d = (x, z) => Math.min(400, landRead(LAND.D, x, z)); // metres to the middle of the nearest road
LAND.h = (x, z) => {
  const d = LAND.d(x, z);
  const r = sm((d - 24) / 40);
  return landRead(LAND.H, x, z) + (r > 0 ? (fbm(x * 0.045, z * 0.045, 3) - 0.5) * 7 * r : 0);
}; // with small bumps away from the road
LAND.slope = (x, z) => {
  const e = 4;
  const a = (LAND.h(x + e, z) - LAND.h(x - e, z)) / (2 * e);
  const b = (LAND.h(x, z + e) - LAND.h(x, z - e)) / (2 * e);
  return [a, b];
};
// the mesh: squares of 160 m, 5 m fine near the road and 10 m further out, with a skirt that hides the joints; four
// neighbours are drawn as one
function landMesh(material, colour) {
  const blocks = new Map();
  const SQ = 160;
  const cols = Math.ceil(((LAND.nx - 1) * LAND.g) / SQ);
  const rows = Math.ceil(((LAND.nz - 1) * LAND.g) / SQ);
  const q = [0, 0, 0, 0, 0];
  const lit = [0, 0, 0];
  for (let cz = 0; cz < rows; cz++) {
    for (let cx = 0; cx < cols; cx++) {
      const X = LAND.x0 + cx * SQ;
      const Z = LAND.z0 + cz * SQ;
      let near = 1e9;
      let top = -1e9;
      for (let a = 0; a <= SQ; a += 20)
        for (let b = 0; b <= SQ; b += 20) {
          near = Math.min(near, LAND.d(X + a, Z + b));
          top = Math.max(top, LAND.h(X + a, Z + b));
        }
      if (top < -14) continue;
      const st = near < 75 ? 5 : 10;
      const n = SQ / st;
      const w = n + 3;
      const pos = new Float32Array(w * w * 3);
      const nor = new Int8Array(w * w * 4);
      const col = new Uint8Array(w * w * 4);
      const mt = new Uint8Array(w * w * 4);
      const li = new Uint8Array(w * w * 4);
      const ix = [];
      for (let b = 0; b < w; b++) {
        for (let a = 0; a < w; a++) {
          const k = b * w + a;
          const ea = Math.max(0, Math.min(n, a - 1));
          const eb = Math.max(0, Math.min(n, b - 1));
          const skirt = a !== ea + 1 || b !== eb + 1;
          const x = X + ea * st;
          const z = Z + eb * st;
          const y = LAND.h(x, z);
          const [sx, sz] = LAND.slope(x, z);
          const l = Math.hypot(sx, 1, sz);
          pos.set([x, skirt ? y - 9 : y, z], k * 3);
          nor.set([(-sx / l) * 127, 127 / l, (-sz / l) * 127], k * 4);
          colour(x, y, z, 1 / l, LAND.d(x, z), q);
          col.set([q[0], q[1], q[2], 255], k * 4);
          mt.set([q[3], 0, q[4] || 0, 0], k * 4);
          litAt(x, y + 0.4, z, lit, 0, -sx / l, 1 / l, -sz / l);
          li.set([litByte(lit[0]), litByte(lit[1]), litByte(lit[2]), 0], k * 4);
          if (a < w - 1 && b < w - 1) ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(nor, 4, true));
      g.setAttribute('color', new T.BufferAttribute(col, 4, true));
      g.setAttribute('_mat', new T.BufferAttribute(mt, 4, true));
      g.setAttribute('aLit', new T.BufferAttribute(li, 4, true));
      g.setIndex(ix);
      const key = (cx >> 1) + ',' + (cz >> 1);
      blocks.set(key, [...(blocks.get(key) || []), g]);
    }
  }
  for (const squares of blocks.values()) {
    const m = new T.Mesh(mergeGeometries(squares), material);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.userData.keep = true;
    S.add(m);
  }
}
// ---------- road surface: one ribbon in pieces, each place with its own look; banked bends, lamp light baked in ----------
// looks = {name: material}; lookAt(i) names the look at a track point; skip(i) leaves holes (canyon); tint(i,o) =
// brightness 0..1
const ROAD_O = [-W, -10.4, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10.4, W];
const ROAD_TILE = 8;
function roadMat(map, normal, o = {}) {
  const m = new T.MeshStandardMaterial({
    map,
    normalMap: normal,
    roughness: 0.5,
    metalness: 0,
    envMapIntensity: 0.8,
    vertexColors: true,
    ...o
  });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLit;varying vec3 vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit*aLit*9.;');
    // bright parts of the picture (polished stone, ice) shine more than dark joints
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLit;')
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=roughness*(1.25-.5*dot(sampledDiffuseColor.rgb,vec3(.5)));'
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=(diffuseColor.rgb*.85+.055)*vLit;');
  };
  m.customProgramCacheKey = () => 'road26';
  return m;
}
function roadBuild({ looks, lookAt, skip = () => false, tint = () => 1, step = 3, piece = 330 }) {
  const wrapV = Math.round(LEN / ROAD_TILE) / LEN;
  const n = ROAD_O.length;
  const lit = [0, 0, 0];
  const row = (i, A) => {
    const k = idw(i);
    const t = TG[k];
    const s = i >= N ? LEN + L[k] : L[k];
    const slope = (EL[idw(k + 3)] - EL[idw(k - 3)]) / 3.6;
    for (const o of ROAD_O) {
      const h = TRACK.floor(k, o);
      const p = at(k, o, h);
      const side = TRACK.floor(k, o + 0.5) - TRACK.floor(k, o - 0.5);
      const nl = NL[k];
      let x = -t.x * slope - nl.x * side;
      let y = 1;
      let z = -t.z * slope - nl.z * side;
      const l = Math.hypot(x, y, z);
      x /= l;
      y /= l;
      z /= l;
      const e = Math.abs(o) / W;
      const g = tint(k, o) * (1 - 0.22 * e * e * e) * 255;
      A.p.push(p.x, p.y, p.z);
      A.n.push(x * 127, y * 127, z * 127, 0);
      A.u.push(o / ROAD_TILE, s * wrapV);
      A.c.push(g, g, g, 255);
      litAt(p.x, p.y + 0.2, p.z, lit, 0, 0, 1, 0);
      A.l.push(litByte(lit[0]), litByte(lit[1]), litByte(lit[2]), 0);
    }
  };
  for (let i = 0; i < N;) {
    const look = lookAt(i);
    let j = i;
    while (j < N && j - i < piece && lookAt(j) === look && !skip(j)) j += step;
    if (j === i) {
      i += step;
      continue;
    }
    j = Math.min(j, N);
    const A = { p: [], n: [], u: [], c: [], l: [] };
    const ix = [];
    let r = 0;
    for (let k = i; ; k = Math.min(j, k + step)) {
      row(k, A);
      if (r)
        for (let q = 0; q < n - 1; q++) {
          const a = (r - 1) * n + q;
          const b = a + n;
          ix.push(a, b, a + 1, a + 1, b, b + 1);
        }
      r++;
      if (k >= j) break;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(A.n), 4, true));
    g.setAttribute('uv', new T.Float32BufferAttribute(A.u, 2));
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(A.c), 4, true));
    g.setAttribute('aLit', new T.BufferAttribute(new Uint8Array(A.l), 4, true));
    g.setIndex(ix);
    const m = new T.Mesh(g, looks[look]);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.userData.keep = true;
    S.add(m);
    i = j;
  }
}
// ramps: a solid wedge with glowing arrows and a lit lip; colours come from the track
const rampArrowT = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#1c2260';
  g.fillRect(0, 0, w, h);
  for (let k = 0; k < 4; k++) {
    const y = h - k * 64 - 8;
    g.fillStyle = k % 2 ? '#ffc45c' : '#ffe9b0';
    g.beginPath();
    g.moveTo(w * 0.12, y);
    g.lineTo(w * 0.5, y - 34);
    g.lineTo(w * 0.88, y);
    g.lineTo(w * 0.88, y - 22);
    g.lineTo(w * 0.5, y - 56);
    g.lineTo(w * 0.12, y - 22);
    g.closePath();
    g.fill();
  }
});
const RAMP_M = mat('#ffffff', {
  map: rampArrowT,
  emissive: '#ffffff',
  emissiveMap: rampArrowT,
  emissiveIntensity: 0.55,
  roughness: 0.45,
  envMapIntensity: 0.5
});
function rampsBuild(b) {
  for (const r of SEC.ramps) {
    const pos = [];
    const uv = [];
    const ix = [];
    const reps = Math.max(1, Math.round((r.o1 - r.o0) / 3.2));
    const cols = reps * 2;
    const H = (d, o) => (r.h * d) / r.len + 0.03 + TRACK.floor(r.i0 + Math.min(d, r.len - 1), o);
    for (let d = 0; d <= r.len; d += 2)
      for (let c = 0; c <= cols; c++) {
        const o = r.o0 + ((r.o1 - r.o0) * c) / cols;
        const p = at(r.i0 + d, o, H(d, o));
        pos.push(p.x, p.y, p.z);
        uv.push(c / 2, (d / r.len) * ((r.len * 0.6) / 6.4));
      }
    const rows = Math.floor(r.len / 2) + 1;
    for (let d = 0; d < rows - 1; d++)
      for (let c = 0; c < cols; c++) {
        const a = d * (cols + 1) + c;
        const q = a + cols + 1;
        ix.push(a, q, a + 1, a + 1, q, q + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new T.Mesh(g, RAMP_M);
    m.receiveShadow = true;
    m.castShadow = true;
    m.userData.keep = true;
    S.add(m);
    const V = (d, o, y) => {
      const p = at(r.i0 + d, o, y + TRACK.floor(r.i0 + Math.min(d, r.len - 1), o));
      return [p.x, p.y, p.z];
    };
    const e = r.len;
    const mid = (r.o0 + r.o1) / 2;
    for (const [o, s] of [
      [r.o1, 1],
      [r.o0, -1]
    ]) {
      const a = V(0, o, 0);
      const q = V(e, o, 0);
      const c = V(e, o, r.h + 0.03);
      if (s > 0) b.quad(a, a, c, q, 'violett', [0.8, 0.8, 1, 0.6], [NL[idw(r.i0)].x, 0, NL[idw(r.i0)].z]);
      else b.quad(q, c, a, a, 'violett', [0.6, 1, 0.8, 0.8], [-NL[idw(r.i0)].x, 0, -NL[idw(r.i0)].z]);
    }
    b.quad(V(e, r.o1, 0), V(e, r.o1, r.h), V(e, r.o0, r.h), V(e, r.o0, 0), 'nacht', [0.6, 1, 1, 0.6]);
    const lip = at(r.i0 + e, mid, r.h - 0.05 + TRACK.floor(r.i0 + e - 1, mid));
    b.box(lip.x, lip.y, lip.z, [r.o1 - r.o0 + 0.2, 0.2, 0.34], yawAt(r.i0 + e), 'laterne');
    for (const o of [r.o0 - 0.35, r.o1 + 0.35]) {
      const q = at(r.i0 + e - 1, o, TRACK.floor(r.i0 + e - 1, o));
      b.box(q.x, q.y, q.z, [0.4, r.h + 1, 0.4], yawAt(r.i0 + e), 'messing');
      b.box(q.x, q.y + r.h + 1, q.z, [0.62, 0.62, 0.62], yawAt(r.i0 + e) + 0.785, 'laterne');
      if (!r.moon) addLamp(q.x, q.y + r.h + 1.2, q.z, '#ffb45a', 7, 0.7);
    }
  }
}
// ---------- thousands of placed things (trees, lanterns, houses ...) for a few dozen draw calls ----------
// PROPS.put() only notes where something stands. The models come from GLB files made with tools/forge: "name" is the
// detailed version, "name~" the simple one for the distance. While driving, PROPS.tick() collects what the camera can
// see, square by square, into one instanced mesh per model. kinds[name] = {near: metres up to which the detailed
// version is used, far: no longer drawn beyond, lamps: [[x,y,z,colour,reach,power], ...]} (positions in the model,
// before scaling).
const PROPS = { cell: 60, kinds: {}, all: [], cells: [], geo: {}, scale: 1, ready: false };
PROPS.put = (kind, x, y, z, yaw = 0, s = 1, tint = null) => {
  const k = PROPS.kinds[kind];
  if (!k) throw Error('unknown prop ' + kind);
  const c = Math.cos(yaw) * s;
  const n = Math.sin(yaw) * s;
  PROPS.all.push({ kind, x, y, z, yaw, s, tint });
  if (k.lamps)
    for (const [a, b, e, col, reach = 12, pow = 1] of k.lamps)
      addLamp(x + a * c + e * n, y + b * s, z - a * n + e * c, col, reach * Math.sqrt(s), pow);
};
PROPS.models = scene => {
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (o.isMesh) {
      const g = o.geometry;
      const m = o.matrixWorld.clone();
      g.computeBoundingSphere();
      PROPS.geo[o.name] = {
        g,
        m,
        r: g.boundingSphere.radius * m.getMaxScaleOnAxis(),
        c: g.boundingSphere.center.clone().applyMatrix4(m)
      };
    }
  });
};
// after the files are there: one instanced mesh per model and detail, squares with their content
PROPS.build = (parent = S) => {
  const M = forgeMat({ far: true });
  const lit = [0, 0, 0];
  const cells = new Map();
  const q0 = PROPS.cell;
  let missing = new Set();
  for (const [name, k] of Object.entries(PROPS.kinds)) {
    const n = PROPS.all.filter(p => p.kind === name).length;
    k.lod = [];
    if (!n) continue;
    for (const lod of [name, name + '~']) {
      const e = PROPS.geo[lod];
      if (!e) {
        if (lod === name) missing.add(name);
        k.lod.push(null);
        continue;
      }
      const g = e.g.clone();
      const cap = Math.min(n, k.max || n);
      const im = new T.InstancedMesh(g, k.mat || M, cap);
      im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      g.setAttribute('aLit', new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
      im.frustumCulled = false;
      im.count = 0;
      im.castShadow = lod === name && k.shadow !== false;
      im.receiveShadow = true;
      im.userData.keep = true;
      im.name = lod;
      parent.add(im);
      k.lod.push({ im, n: 0, cap, lit: g.attributes.aLit, col: im.instanceColor });
    }
    if (!k.lod[1]) k.lod[1] = k.lod[0];
  }
  for (const p of PROPS.all) {
    const k = PROPS.kinds[p.kind];
    const e = PROPS.geo[p.kind];
    if (!e) continue;
    const w = new T.Matrix4()
      .makeRotationY(p.yaw)
      .scale(v3(p.s, p.s, p.s))
      .setPosition(p.x, p.y, p.z);
    const c = e.c.clone().applyMatrix4(w);
    p.r = e.r * p.s;
    p.cx = c.x;
    p.cy = c.y;
    p.cz = c.z;
    p.M = [e, PROPS.geo[p.kind + '~'] || e].map(g => w.clone().multiply(g.m).elements.slice());
    if (k.dark) lit.fill(0);
    else litAt(c.x, p.y + Math.min(p.r, 3), c.z, lit);
    p.lit = lit.map(v => Math.min(1.3, Math.sqrt(v / 9) * 1));
    p.col = p.tint ? new T.Color(p.tint).toArray() : [1, 1, 1];
    p.k = k;
    const key = Math.floor(c.x / q0) + ',' + Math.floor(c.z / q0);
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = { L: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, far: 0 }));
    cell.L.push(p);
    cell.x0 = Math.min(cell.x0, c.x - p.r);
    cell.x1 = Math.max(cell.x1, c.x + p.r);
    cell.y0 = Math.min(cell.y0, c.y - p.r);
    cell.y1 = Math.max(cell.y1, c.y + p.r);
    cell.z0 = Math.min(cell.z0, c.z - p.r);
    cell.z1 = Math.max(cell.z1, c.z + p.r);
    cell.far = Math.max(cell.far, (k.far || 400) + p.r);
  }
  PROPS.cells = [...cells.values()].map(c => ({
    ...c,
    s: new T.Sphere(
      v3((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2),
      Math.hypot(c.x1 - c.x0, c.y1 - c.y0, c.z1 - c.z0) / 2
    )
  }));
  PROPS.ready = true;
  if (missing.size) console.warn('props without a model: ' + [...missing].join(' '));
};
// one single movable mesh of a model (sails, arms, balloons ...)
PROPS.mesh = (name, mat) => {
  const e = PROPS.geo[name];
  const m = new T.Mesh(e.g, mat || PROPS.mat || (PROPS.mat = forgeMat({ far: true })));
  m.matrixAutoUpdate = false;
  m.matrix.copy(e.m);
  m.castShadow = false;
  m.receiveShadow = true;
  m.userData.keep = true;
  const g = new T.Group();
  g.add(m);
  return g;
};
// a shape made in code instead of a file
PROPS.own = (name, g) => {
  g.computeBoundingSphere();
  PROPS.geo[name] = { g, m: new T.Matrix4(), r: g.boundingSphere.radius, c: g.boundingSphere.center.clone() };
};
// collects what is visible; force = also when the camera has hardly moved
PROPS.tick = force => {
  if (!PROPS.ready) return;
  const now = camMoved(force ? null : PROPS.last, 1.2, 0.02);
  if (!now) return;
  PROPS.last = now;
  const seen = camSees(6);
  PROPS.fill(cam.position, q => seen.intersectsSphere(q));
};
// puts everything that seen(sphere) lets through into the instanced meshes, as looked at from c
PROPS.fill = (c, seen) => {
  for (const n in PROPS.kinds) for (const b of PROPS.kinds[n].lod || []) if (b) b.n = 0;
  for (const q of PROPS.cells) {
    const d = q.s.center.distanceTo(c) - q.s.radius;
    if (d > q.far * PROPS.scale || !seen(q.s)) continue;
    for (const p of q.L) {
      const k = p.k;
      const dx = p.cx - c.x;
      const dy = p.cy - c.y;
      const dz = p.cz - c.z;
      const dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const far = (k.far || 400) * (k.big ? 1 : PROPS.scale);
      if (dd - p.r > far) continue;
      if (p.r > 9 || dd < 90) {
        SEEN.ball.center.set(p.cx, p.cy, p.cz);
        SEEN.ball.radius = p.r;
        if (!seen(SEEN.ball)) continue;
      }
      const lo = dd - p.r * 0.6 < (k.near || 55) * PROPS.scale ? 0 : 1;
      const b = k.lod[lo];
      if (!b || b.n >= b.cap) continue;
      const i = b.n++;
      b.im.instanceMatrix.array.set(p.M[lo], i * 16);
      b.lit.array.set(p.lit, i * 3);
      b.col.array.set(p.col, i * 3);
    }
  }
  for (const n in PROPS.kinds) {
    const L = PROPS.kinds[n].lod;
    if (L)
      for (const b of L[0] === L[1] ? [L[0]] : L)
        if (b) {
          b.im.count = b.n;
          b.im.visible = b.n > 0;
          if (b.n) {
            b.im.instanceMatrix.updateRange.count = b.n * 16;
            b.lit.updateRange.count = b.col.updateRange.count = b.n * 3;
            b.im.instanceMatrix.needsUpdate = b.lit.needsUpdate = b.col.needsUpdate = true;
          }
        }
  }
};
// ---------- Traumgipfel: seven road surfaces (pictures made by tools/forge/surfaces.py) ----------
const roadTex = (name, colour) => {
  const t = new T.TextureLoader().load(fileUrl('tex/traum/' + name + '.webp'));
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = T.SRGBColorSpace;
  return t;
};
const roadLook = (name, o) => roadMat(roadTex(name, true), roadTex(name + '_n'), o);
const LOOKS = {
  stern: roadLook('stern', { roughness: 0.34, envMapIntensity: 1.1 }),
  weg: roadLook('weg', { roughness: 0.62, envMapIntensity: 0.55 }),
  kristall: roadLook('kristall', { roughness: 0.26, envMapIntensity: 1.15 }),
  holz: roadLook('holz', { roughness: 0.5, envMapIntensity: 0.7 }),
  eis: roadLook('eis', { roughness: 0.14, envMapIntensity: 1 }),
  schnee: roadLook('schnee', { roughness: 0.7, envMapIntensity: 0.6 }),
  pflaster: roadLook('pflaster', { roughness: 0.42, envMapIntensity: 0.95 })
};
// ---------- Traumgipfel: shape and colours of the land (world/land.js builds it) ----------
// Lake in the west (driver's left on the festival straight), gorge below the sky bridge, canyon across the moon ridge,
// mountains all around that sink into the sea of clouds.
const LAKE = { x: 196, z: 30, rx: 150, rz: 205, y: -1.5 };
const mapNoise = (x, z) => fbm(x * 0.011 + 3, z * 0.011 + 8, 4);
// how far the land falls away beside the road (metres, 70 m out)
const landFall = i => {
  const p = placeAt(i).id;
  return p === 'grat'
    ? -26
    : p === 'schloss'
      ? -15
      : p === 'serpentinen'
        ? -3
        : p === 'wald'
          ? 3
          : p === 'hoehle'
            ? 16
            : p === 'warte'
              ? 9
              : p === 'eis'
                ? 2
                : p === 'dorf'
                  ? 1.5
                  : 0;
};
const LANDFALL = (() => {
  const raw = [];
  for (let i = 0; i < N; i++) raw.push(landFall(i));
  const out = [];
  let s = 0;
  const R = 45;
  for (let d = -R; d <= R; d++) s += raw[idw(d)];
  for (let i = 0; i < N; i++) {
    out.push(s / (2 * R + 1));
    s += raw[idw(i + R + 1)] - raw[idw(i - R)];
  }
  return out;
})();
// ground below the decks: a gorge under the sky bridge, a hollow around the dream tree; where another road passes
// below, its level counts
const LOWROADS = [];
for (let i = 0; i < N; i += 6) if (!isDeck(i)) LOWROADS.push(i);
const underDeck = i => {
  const a = PLACE.bruecke.from;
  const b = PLACE.baum.to;
  const h =
    EL[i] -
    1.2 -
    (EL[i] - 1.2 - Math.min(EL[i] - 2.4, i < 3560 ? 7 : 3.2)) * Math.min(sm((i - a) / 90), sm((b - i) / 60));
  let near = 1e9;
  let j = 0;
  for (const k of LOWROADS) {
    const d = (P[k].x - P[i].x) ** 2 + (P[k].z - P[i].z) ** 2;
    if (d < near) {
      near = d;
      j = k;
    }
  }
  return EL[j] < EL[i] - 5 ? h + (EL[j] - 1.25 - h) * sm((75 - Math.sqrt(near)) / 30) : h;
};
function landAnchor(i) {
  const h = isDeck(i) ? underDeck(i) : EL[i] - 1.25;
  return { h, far: h + (isDeck(i) ? 1 : LANDFALL[i]) };
}
// the canyon runs across the ridge, along the side vector of its middle point
const GORGE = (() => {
  const i = Math.round((CANYON.from + CANYON.to) / 2);
  return { p: P[i], t: TG[i], n: NL[i], y: EL[i] };
})();
function gorgeCut(x, z) {
  const dx = x - GORGE.p.x;
  const dz = z - GORGE.p.z;
  const o = dx * GORGE.n.x + dz * GORGE.n.z;
  const s = dx * GORGE.t.x + dz * GORGE.t.z + Math.sin(o * 0.05) * 5;
  return sm(1 - (Math.abs(s) - 9) / 11) * sm((150 - Math.abs(o)) / 40);
}
function landShape(x, z, h, d, edge) {
  const out = sm((d - 45) / 150);
  const north = sm((z - 60) / 260);
  const lakeSide = sm((x - 60) / 120) * (1 - sm((z - 300) / 160));
  let y =
    h +
    out *
      ((ridged(x * 0.0062 + 2, z * 0.0062 + 7, 4) * 150 - 24) * (0.35 + 0.65 * north) * (1 - 0.85 * lakeSide) +
        (mapNoise(x, z) - 0.5) * 30);
  y += (mapNoise(x * 2.1, z * 2.1) - 0.5) * 10 * sm((d - 24) / 40);
  // the lake lies in a flat bowl
  const e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  const bowl = sm((1.25 - e) / 0.42);
  y += (LAKE.y - 5.5 - y) * bowl * sm((d - 20) / 14);
  const cut = gorgeCut(x, z);
  if (cut > 0) y += (GORGE.y - CANYON.depth - y) * cut;
  return y + (-34 - y) * sm((90 - edge) / 90);
}

// ---------- colours: moss and flowers below, rock on steep parts, snow higher up; a darker band close to the road ----------
const LANDC = ['#2f7f78', '#3f9a86', '#5b56a6', '#474a86', '#6f74b4', '#dfeaff', '#b7c8f4', '#4f6fae', '#7a5ec0'].map(
  c => {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
);
const [cMoss, cMossL, cHeath, cRock, cRockL, cSnow, cSnowD, cShore, cBloom] = LANDC;
const lerp3 = (a, b, t, o) => {
  o[0] = a[0] + (b[0] - a[0]) * t;
  o[1] = a[1] + (b[1] - a[1]) * t;
  o[2] = a[2] + (b[2] - a[2]) * t;
  return o;
};
function snowAt(x, z, y) {
  const ice = Math.exp(-(((x + 250) / 70) ** 2 + ((z + 52) / 46) ** 2));
  return Math.max(sm((y - 15 + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 14) / 9), sm(ice * 2.4 - 0.5));
}
function landColour(x, y, z, up, d, o) {
  const n = fbm(x * 0.035, z * 0.035, 3);
  const f = fbm(x * 0.16 + 5, z * 0.16, 2);
  const snow = snowAt(x, z, y) * sm((up - 0.62) / 0.2);
  lerp3(cMoss, cMossL, sm((n - 0.3) / 0.4), o);
  lerp3(o, cHeath, sm((n - 0.52) / 0.14) * 0.7, o);
  if (f > 0.58) lerp3(o, cBloom, (f - 0.58) * 1.6, o);
  if (y < LAKE.y + 2.2 && x > 30) lerp3(o, cShore, sm((LAKE.y + 2.2 - y) / 2.5), o);
  const steep = sm((0.8 - up) / 0.2);
  if (steep > 0) {
    const band = 0.5 + 0.5 * Math.sin(y * 0.9 + n * 9);
    lerp3(o, lerp3(cRock, cRockL, band * 0.6 + f * 0.3, [0, 0, 0]), steep, o);
  }
  if (snow > 0) lerp3(o, lerp3(cSnowD, cSnow, f * 1.2, [0, 0, 0]), snow, o);
  const k = 0.82 + 0.36 * f;
  o[0] = Math.min(255, o[0] * k);
  o[1] = Math.min(255, o[1] * k);
  o[2] = Math.min(255, o[2] * k);
  o[3] = snow > 0.5 ? 170 : 235;
  o[4] = 0;
}
landBuild({ anchor: landAnchor, shape: landShape });
// ---------- Traumgipfel: everything that runs along the road: glowing edge lines, kerbs, shoulders, walls, railings,
// decks, tunnels ----------
// Each piece is a cross-section pulled along the track (world/forge_build.js). The inner face of every wall stands
// exactly at WL, where the physics stops the vehicle.
const FM = forgeMat({ far: true, rim: 0.16 });
function edgesBuild() {
  const b = forgeBuilder(150);
  const wall = i => WL[idw(i)];
  const alt =
    (a, c, n = 8) =>
    i =>
      Math.floor(i / n) % 2 ? a : c;
  const snowy = i => snowAt(P[idw(i)].x, P[idw(i)].z, EL[idw(i)]) > 0.5;
  const line = i => {
    const p = placeAt(i).id;
    return p === 'hoehle' || p === 'eis' || p === 'grat' || p === 'schloss' || p === 'warte' ? 'kristall' : 'laterne';
  };
  const soil = i => (snowy(i) ? 'schnee' : placeAt(i).look === 'pflaster' ? 'steinhell' : 'moos');
  const runs = (from, to, f) => {
    for (const s of [1, -1]) f(s, from, to);
  };
  for (const pl of PLACES) {
    runs(pl.from, pl.to + 1, (s, from, to) => {
      const skip = inGap;
      const put = (parts, l = wall, o = {}) => b.along({ from, to, s, line: l, parts, skip, ...o });
      const deck = isDeck(from);
      const tun = pl.edge === 'tunnel';
      // edge line and kerb stones
      put([[-0.62, 0.035, -0.24, 0.035, line]], () => W);
      put(
        [
          [0, 0.02, 0.1, 0.12, alt('violett', 'creme'), 0.8],
          [0.1, 0.12, KB - 0.25, 0.12, alt('violett', 'creme')],
          [KB - 0.25, 0.12, KB, 0.02, alt('violett', 'creme'), 1, 0.7]
        ],
        () => W
      );
      // ground between kerb and wall
      if (!deck)
        (put([[0, 0.02, 1, 0.06, soil, 0.75, 1]], () => W + KB),
          b.along({ from, to, s, line: () => 0, skip, parts: [] }));
      if (!deck)
        for (const q of [0.5, 1])
          b.along({
            from,
            to,
            s,
            skip,
            line: i => {
              const a = W + KB + 1;
              const c = WL[idw(i)];
              return a + (c - a) * (q - 0.5);
            },
            parts: [[0, 0.06, 0, 0.06, null]]
          });
      if (!deck)
        strip(
          b,
          from,
          to,
          s,
          i => W + KB + 1,
          i => Math.max(W + KB + 1.01, WL[idw(i)]),
          0.06,
          soil,
          skip
        );
      if (pl.edge === 'mauer' || pl.edge === 'schnee') {
        put([
          [0, 0, 0.06, 1.0, snowy(from) ? 'fels' : 'stein', 0.55, 1],
          [0.06, 1.0, 0.06, 1.16, line],
          [-0.08, 1.16, 0.02, 1.34, 'steinhell', 0.9],
          [0.02, 1.34, 0.78, 1.34, i => (snowy(i) ? 'schnee' : 'steinhell')],
          [0.78, 1.34, 0.86, 1.1, 'steinhell', 0.9, 0.7],
          [0.86, 1.1, 1.0, -0.4, 'stein', 0.8, 0.5]
        ]);
      } else if (pl.edge === 'zaun') {
        put([
          [0, 0, 0.12, 0.5, 'fels', 0.5, 1],
          [0.12, 0.5, 0.7, 0.62, 'moos'],
          [0.7, 0.62, 1.1, -0.4, 'fels', 0.9, 0.5],
          [0.3, 0.78, 0.3, 1.02, 'holzdunkel'],
          [0.3, 1.02, 0.5, 1.02, 'holz'],
          [0.5, 1.02, 0.5, 0.78, 'holzdunkel'],
          [0.3, 1.3, 0.3, 1.5, 'holzdunkel'],
          [0.3, 1.5, 0.5, 1.5, 'holzhell'],
          [0.5, 1.5, 0.5, 1.3, 'holzdunkel']
        ]);
      } else if (pl.edge === 'bande') {
        put([
          [0, 0, -0.1, 0.35, alt('pink', 'violett', 12), 0.6, 0.9],
          [-0.1, 0.35, 0.1, 0.9, alt('pink', 'violett', 12), 0.9, 1],
          [0.1, 0.9, 0.5, 1.12, alt('pink', 'violett', 12)],
          [0.5, 1.12, 0.95, 0.9, alt('pink', 'violett', 12)],
          [0.95, 0.9, 1.1, 0, alt('pink', 'violett', 12), 0.9, 0.5],
          [-0.06, 0.5, -0.02, 0.62, 'sternlicht']
        ]);
      } else if (deck) {
        // deck with a thick edge; the railing leaves the open part of the sky bridge free
        const open = i => openEdge(i);
        const rail = (parts, o) => b.along({ from, to, s, line: wall, parts, skip: i => open(i), ...o });
        strip(b, from, to, s, () => W + KB, wall, 0.02, 'holzhell', skip);
        put([
          [0, 0.02, 0, 0.3, 'holz', 0.8],
          [0, 0.3, 0.5, 0.3, 'holzhell'],
          [0.5, 0.3, 0.62, -0.9, 'holzdunkel', 1, 0.7],
          [0.62, -0.9, -1.2, -1.5, 'holzdunkel', 0.6, 0.4],
          [0.1, 0.3, 0.34, 0.36, line]
        ]);
        strip(
          b,
          from,
          to,
          s,
          () => 0,
          () => DECK - 1.2,
          -1.5,
          'holzdunkel',
          skip,
          true
        );
        rail([
          [0.05, 0.62, 0.05, 0.78, 'messing'],
          [0.05, 0.78, 0.4, 0.78, 'messing'],
          [0.4, 0.78, 0.4, 0.62, 'messing'],
          [-0.02, 1.12, -0.02, 1.32, 'gold'],
          [-0.02, 1.32, 0.46, 1.32, 'gold'],
          [0.46, 1.32, 0.46, 1.12, 'gold']
        ]);
        for (let i = Math.ceil(from / 8) * 8; i < to; i += 8)
          if (!open(i)) {
            const p = at(i, s * (wall(i) + 0.22), rampFloor(i, s * wall(i)));
            b.box(p.x, p.y + 0.3, p.z, [0.24, 1.1, 0.24], yawAt(i), 'messing');
          }
      }
      // apron: ties the wall to the land outside
      if (!deck && !tun)
        b.along({
          from,
          to,
          s,
          line: wall,
          skip,
          parts: [
            [0.9, -0.1, 3.4, -1.1, i => (snowy(i) ? 'schnee' : 'fels'), 0.7, 0.8],
            [3.4, -1.1, 9.5, -4.6, i => (snowy(i) ? 'schnee' : 'moos'), 0.8, 0.6]
          ]
        });
    });
  }
  // banked bends: the raised side stands on a stone foundation
  for (const k of BANKS)
    if (!isDeck(k.from))
      b.along({
        from: k.from - 40,
        to: k.to + 40,
        s: Math.sign(k.s),
        line: wall,
        parts: [[1, 1, 1.5, -6.5, i => (snowy(i) ? 'fels' : 'stein'), 0.8, 0.45]]
      });
  tunnelBuild(b, PLACE.hoehle, {
    rib: 'kristallviolett',
    wall: ['felsdunkel', 'fels', 'felsdunkel', 'nacht'],
    crystal: true
  });
  tunnelBuild(b, PLACE.warte, { rib: 'messing', wall: ['nacht', 'tiefblau', 'nacht', 'tiefblau'], crystal: false });
  starLine(b);
  canyonWalls(b);
  rampsBuild(b);
  for (const pd of SEC.pads) {
    const h = TRACK.floor(pd.i, pd.o);
    for (const sd of [-1, 1]) {
      const p = at(pd.i, pd.o + sd * (pd.w / 2 + 0.12), h);
      b.box(p.x, p.y, p.z, [0.18, 0.1, 6.3], yawAt(pd.i), 'glut');
    }
    addLamp(...at(pd.i, pd.o, h + 1).toArray(), '#ff9a3a', 6, 0.5);
  }
  b.done(FM);
}
// the middle line of this world: small stars laid into the road
function starLine(b) {
  const flat = (i, o, pts) => {
    const t = TG[idw(i)];
    const c = pts.map(([a, e]) => {
      const v = at(i, o + e, rampFloor(i, o + e) + 0.035);
      return [v.x + t.x * a, v.y, v.z + t.z * a];
    });
    b.quad(c[0], c[1], c[2], c[3], 'sternlicht', 1, [0, 1, 0]);
  };
  const blocked = i =>
    inGap(i) ||
    SEC.ramps.some(r => {
      const d = idw(i - r.i0);
      return (d < r.len + 3 || d > N - 4) && r.o0 < 1 && r.o1 > -1;
    }) ||
    SEC.pads.some(p => Math.abs(p.o) < 3 && Math.abs(p.i - i) < 8);
  for (let i = 8; i < N; i += 16)
    if (!blocked(i)) {
      const l = 1.15;
      const w = 0.17;
      const s = 0.42;
      flat(i, 0, [
        [-l, 0],
        [0, w],
        [l, 0],
        [0, -w]
      ]);
      flat(i, 0, [
        [-w, 0],
        [0, s],
        [w, 0],
        [0, -s]
      ]);
    }
}
// flat strip between two side offsets, level with the road's bank (down = seen from below)
function strip(b, from, to, s, o0, o1, y, m, skip, down = false) {
  const step = down ? 8 : 4;
  for (let i = from; i < to; i += step) {
    const j = Math.min(to, i + step);
    if (skip && (skip(i) || skip(j))) continue;
    const A = (k, o) => {
      const e = s * o;
      const v = at(k, e, y + rampFloor(k, e));
      return [v.x, v.y, v.z];
    };
    const a = A(i, o0(i));
    const c = A(j, o0(j));
    const d = A(j, o1(j));
    const e = A(i, o1(i));
    const mm = typeof m === 'function' ? m(i) : m;
    if (s > 0 !== down) b.quad(a, c, d, e, mm);
    else b.quad(c, a, e, d, mm);
  }
}
// a vault over the road: faceted inner skin, ribs with a glowing edge every 12 points, a portal at both ends
const VAULT = [
  [0, 0],
  [0.9, 3.2],
  [0.2, 6.4],
  [-3.2, 9.6],
  [-8.4, 11.6],
  [-15.1, 12.2]
];
function tunnelBuild(b, pl, { rib, wall, crystal }) {
  const from = pl.from;
  const to = pl.to + 1;
  const H = crystal ? 1 : 0.94;
  for (const s of [1, -1]) {
    const L = i => WL[idw(i)];
    const bump = (i, k) =>
      crystal ? (smoothNoise(i * 0.23 + k * 9, k * 3.7 + s) - 0.5) * 1.5 * (k > 0 && k < 5 ? 1 : 0.3) : 0;
    for (let i = from; i < to; i += 4) {
      const j = Math.min(to, i + 4);
      for (let k = 0; k < 5; k++) {
        const A = (q, n) => {
          const v = at(
            q,
            s * (L(q) + VAULT[n][0] + Math.max(0, bump(q, n)) * (n < 3 ? 1 : 0)),
            VAULT[n][1] * H + (n >= 3 ? Math.abs(bump(q, n)) : 0)
          );
          return [v.x, v.y, v.z];
        };
        const m = wall[(k + Math.floor(i / 4) * (crystal ? 1 : 0)) % 4];
        const a = A(i, k);
        const c = A(j, k);
        const d = A(j, k + 1);
        const e = A(i, k + 1);
        const sh = 0.75 + 0.25 * smoothNoise(i * 0.7, k * 2.3);
        if (s > 0) b.quad(a, c, d, e, m, sh);
        else b.quad(c, a, e, d, m, sh);
      }
    }
    for (let i = from; i <= to; i += 12) {
      for (let k = 0; k < 5; k++) {
        const e = q => {
          const v = at(i, s * (L(i) + VAULT[q][0] - 0.25), VAULT[q][1] * H);
          return v;
        };
        const p = e(k);
        const q = e(k + 1);
        const d = q.clone().sub(p);
        const t = TG[idw(i)];
        const w = i === from || i === to - ((to - from) % 12) ? 1.1 : 0.42;
        const n = d
          .clone()
          .cross(v3(t.x, 0, t.z))
          .normalize()
          .multiplyScalar(s * 0.5);
        const V = (a, f, g) => [a.x + t.x * f + n.x * g, a.y + n.y * g, a.z + t.z * f + n.z * g];
        const f1 = [V(p, -w, 1), V(p, w, 1), V(q, w, 1), V(q, -w, 1)];
        if (s > 0) b.quad(...f1, rib);
        else b.quad(f1[1], f1[0], f1[3], f1[2], rib);
        for (const z of [-1, 1]) {
          const g = [V(p, z * w, 0), V(p, z * w, 1), V(q, z * w, 1), V(q, z * w, 0)];
          if (s > 0 === z > 0) b.quad(...g, 'eisen');
          else b.quad(g[1], g[0], g[3], g[2], 'eisen');
        }
      }
    }
    // outer skin above the ground, so the vault is no paper wall from outside
    b.along({
      from,
      to,
      step: 8,
      s,
      line: L,
      parts: [
        [2.2, -3, 2.6, 7, 'felsdunkel', 0.6, 1],
        [2.6, 7, -3, 12.4, 'fels'],
        [-3, 12.4, -L(from), 14, 'felshell']
      ]
    });
  }
  if (crystal)
    for (let i = from + 6; i < to; i += 18)
      for (const s of [1, -1])
        addLamp(...at(i, s * (WL[i] - 1.2), 4).toArray(), (i / 18) & 1 ? '#7feaff' : '#c08cff', 14, 1.15, 0);
  else starVault(b, from, to, H);
  for (const i of [from, to]) {
    const d = i === from ? -1 : 1;
    for (const s of [1, -1]) {
      const A = (o, y) => {
        const v = at(i, s * o, y);
        return [v.x + TG[idw(i)].x * d * 0.3, v.y, v.z + TG[idw(i)].z * d * 0.3];
      };
      const w = WL[idw(i)];
      for (let k = 0; k < 5; k++) {
        const f = [
          A(w + VAULT[k][0], VAULT[k][1] * H),
          A(w + 6 - k * 0.6, VAULT[k][1] * H * 1.2),
          A(w + 6 - (k + 1) * 0.6 + VAULT[k + 1][0] * 0.86, VAULT[k + 1][1] * H * 1.28),
          A(w + VAULT[k + 1][0], VAULT[k + 1][1] * H)
        ];
        if (s > 0 === d < 0) b.quad(f[1], f[0], f[3], f[2], crystal ? 'fels' : 'stein', 0.9);
        else b.quad(...f, crystal ? 'fels' : 'stein', 0.9);
      }
    }
  }
}
// the observatory tunnel is a planetarium: stars on the vault, joined to constellations by thin lines
function starVault(b, from, to, H) {
  for (const s of [1, -1]) {
    let last = null;
    for (let i = from + 3; i < to - 2; i += 2) {
      const r = smoothNoise(i * 1.7, s * 5.3);
      const k = 1 + Math.floor(smoothNoise(i * 0.9 + 4, s * 2.1) * 3.99);
      const f = 0.15 + 0.7 * smoothNoise(i * 2.3, s * 9.1);
      if (r < 0.4) continue;
      const A = q => at(i, s * (WL[i] + VAULT[q][0] - 0.22), VAULT[q][1] * H - 0.1);
      const p = A(k).lerp(A(k + 1), f);
      const u = A(k + 1)
        .sub(A(k))
        .normalize();
      const t = TG[idw(i)];
      const z = 0.16 + 0.75 * r * r;
      const P2 = (a, e) => [p.x + t.x * a + u.x * e, p.y + u.y * e, p.z + t.z * a + u.z * e];
      const both = (w, x, y, q, m) => {
        b.quad(w, x, y, q, m);
        b.quad(q, y, x, w, m);
      };
      const m = i % 5 ? 'sternlicht' : 'kristall';
      both(P2(-z, 0), P2(0, -z * 0.2), P2(z, 0), P2(0, z * 0.2), m);
      both(P2(0, -z), P2(z * 0.2, 0), P2(0, z), P2(-z * 0.2, 0), m);
      if (last && last.p.distanceTo(p) < 9 && r > 0.5) {
        const w = 0.035;
        both(
          [last.p.x - u.x * w, last.p.y - u.y * w, last.p.z - u.z * w],
          [p.x - u.x * w, p.y - u.y * w, p.z - u.z * w],
          [p.x + u.x * w, p.y + u.y * w, p.z + u.z * w],
          [last.p.x + u.x * w, last.p.y + u.y * w, last.p.z + u.z * w],
          'flieder'
        );
      }
      last = { p };
    }
  }
}
// where the road breaks off at the canyon: rock face with crystal veins on both sides
function canyonWalls(b) {
  for (const [i, d] of [
    [CANYON.from, 1],
    [CANYON.to, -1]
  ]) {
    const t = TG[i];
    const n = 24;
    const A = (k, y, r) => {
      const o = ((k / n) * 2 - 1) * 24;
      const v = at(i, o, y);
      const q = d * (r + (smoothNoise(k * 0.9, y * 0.3 + i) - 0.3) * 2.4 * (y < -0.5 ? 1 : 0));
      return [v.x + t.x * q, v.y, v.z + t.z * q];
    };
    const Y = [0, -1.2, -5, -11, -19, -30];
    const R = [0, 0.5, -0.4, -1.8, -3.6, -7];
    for (let k = 0; k < n; k++)
      for (let q = 0; q < 5; q++) {
        const a = A(k, Y[q], R[q]);
        const c = A(k + 1, Y[q], R[q]);
        const e = A(k + 1, Y[q + 1], R[q + 1]);
        const f = A(k, Y[q + 1], R[q + 1]);
        const m = q === 0 ? 'steinhell' : (k + q) % 3 ? 'fels' : 'felsdunkel';
        const sh = [1, 1, 0.8 - q * 0.08, 0.8 - q * 0.08];
        if (d > 0) b.quad(a, f, e, c, m, [sh[0], sh[2], sh[2], sh[0]]);
        else b.quad(c, e, f, a, m, [sh[0], sh[2], sh[2], sh[0]]);
      }
    for (const s of [1, -1]) addLamp(...at(i, s * 9, -6).toArray(), '#7feaff', 16, 1, 0);
  }
}
// ---------- Traumgipfel: what stands where (models: tools/forge/traum_natur.py, traum_bauten.py, traum_wunder.py) ----------
// near = metres with full detail, far = visible up to, lamps = [x,y,z,colour,reach,power,halo] in the model, big =
// keeps its range on weak phones
const WARM = '#ffb45a';
const COOL = '#7fdcff';
const ROSE = '#ff8ad0';
const plant = (near, far) => ({ near, far, shadow: false });
const windows = (...w) => w.map(([x, y, z]) => [x, y, z, WARM, 9, 0.7]);
Object.assign(PROPS.kinds, {
  tanne: { near: 48, far: 430 },
  tanneschnee: { near: 48, far: 430 },
  kugelbaum: { near: 48, far: 380 },
  kugelviolett: { near: 48, far: 380 },
  wirbelbaum: { near: 48, far: 330 },
  pilzblau: { near: 60, far: 420, lamps: [[0, 8, 0, COOL, 17, 0.9]] },
  pilzpink: { near: 60, far: 420, lamps: [[0, 6.6, 0, ROSE, 15, 0.9]] },
  pilze: { near: 36, far: 150, shadow: false, lamps: [[0, 1.6, 0, ROSE, 6, 0.5]] },
  pilzeblau: { near: 36, far: 150, shadow: false, lamps: [[0, 1.6, 0, COOL, 6, 0.5]] },
  busch: plant(34, 190),
  buschviolett: plant(34, 190),
  gras: plant(22, 72),
  grasblau: plant(22, 72),
  blumen: plant(24, 90),
  blumenblau: plant(24, 90),
  farn: plant(24, 90),
  fels1: plant(44, 260),
  fels2: plant(44, 260),
  felsschnee: plant(44, 260),
  kristalle: { near: 46, far: 260, shadow: false, lamps: [[0, 1.6, 0, COOL, 11, 1]] },
  kristallviolett: { near: 46, far: 260, shadow: false, lamps: [[0, 1.6, 0, '#b98cff', 11, 1]] },
  zapfen: { near: 40, far: 160, shadow: false, lamps: [[0, -1.4, 0, COOL, 7, 0.6]] },
  schneewicht: { near: 50, far: 200 },
  berg1: { far: 1500, big: 1, shadow: false },
  berg2: { far: 1500, big: 1, shadow: false },
  wolke1: { near: 120, far: 1300, big: 1, shadow: false },
  wolke2: { near: 120, far: 1300, big: 1, shadow: false },
  laterne: { near: 40, far: 260, lamps: [[0, 4.1, 1.42, WARM, 19, 1.5, 0.25]] },
  laterneblau: { near: 40, far: 260, lamps: [[0, 4.1, 1.42, COOL, 19, 1.3, 0.25]] },
  sternpfosten: { near: 36, far: 320, shadow: false, lamps: [[0, 2.3, 0, '#ffe9b0', 9, 0.8]] },
  flutlicht: { dark: 1, near: 80, far: 700, big: 1, lamps: [[0, 20, 1.6, '#e6efff', 26, 0.25, 0.62]] },
  lichtkegel: { far: 420, big: 1, shadow: false },
  lichterbogen: {
    near: 80,
    far: 420,
    lamps: [-14, -7, 0, 7, 14].map((x, k) => [x, 9.4, 0, k % 2 ? ROSE : WARM, 15, 0.8])
  },
  startbogen: {
    dark: 1,
    near: 160,
    far: 700,
    big: 1,
    lamps: [
      [0, 13.3, 0, '#ffe9b0', 26, 0.8],
      [-15, 8, 0, ROSE, 15, 0.7],
      [15, 8, 0, ROSE, 15, 0.7]
    ]
  },
  tribuene: {
    near: 70,
    far: 560,
    big: 1,
    lamps: [
      [-5, 8.4, 1, WARM, 14, 0.9],
      [5, 8.4, 1, WARM, 14, 0.9]
    ]
  },
  wimpel: { near: 60, far: 240, shadow: false },
  pfeil: { near: 60, far: 260, shadow: false, lamps: [[0, 2.2, 0.8, WARM, 9, 0.7]] },
  pfeilrechts: { near: 60, far: 260, shadow: false, lamps: [[0, 2.2, 0.8, WARM, 9, 0.7]] },
  haus1: { near: 62, far: 480, lamps: windows([1.5, 2.8, 4.6], [-1.6, 2.2, 4]) },
  haus2: { near: 62, far: 480, lamps: windows([-1.3, 2.8, 4.4], [1.4, 2.2, 3.8]) },
  haus3: { near: 62, far: 480, lamps: windows([1.8, 2.8, 4.6], [-1.8, 2.2, 4]) },
  haus4: { near: 62, far: 480, lamps: windows([-1.2, 2.8, 4.4], [1.2, 2.2, 3.8]) },
  markt: { near: 44, far: 240, lamps: [[0, 2.8, 1.4, WARM, 9, 0.9]] },
  markt2: { near: 44, far: 240, lamps: [[0, 2.8, 1.4, WARM, 9, 0.9]] },
  brunnen: { near: 44, far: 240, lamps: [[0, 4, 0, COOL, 12, 1]] },
  muehle: { near: 60, far: 520 },
  wandlaterne: { near: 40, far: 220, shadow: false, lamps: [[0, -0.5, 0.9, WARM, 15, 1.2, 0.25]] },
  schloss: {
    dark: 1,
    near: 190,
    far: 1100,
    big: 1,
    lamps: [
      [0, 24, 26, WARM, 60, 0.8, 0.2],
      [-24, 12, 10, WARM, 40, 0.7, 0.2],
      [24, 12, 10, WARM, 40, 0.7, 0.2]
    ]
  },
  sternwarte: { dark: 1, near: 110, far: 700, big: 1, lamps: [[0, 6, 11, WARM, 22, 0.9]] },
  pfeiler: { near: 90, far: 520 },
  traumbaum: {
    dark: 1,
    near: 150,
    far: 900,
    big: 1,
    lamps: [
      [0, 8, 14, WARM, 30, 1.1],
      [13, 14, -6, WARM, 30, 1.1],
      [-13, 22, -6, ROSE, 34, 1],
      [0, 40, 0, ROSE, 60, 0.7, 0.1]
    ]
  },
  galgen: { near: 80, far: 380 }
});
// a beam of light below every floodlight: an open cone, bright at the lamp, fading out (additive)
{
  const g = new T.CylinderGeometry(2.4, 9.5, 24, 20, 1, true)
    .translate(0, -12, 0)
    .rotateX(-0.42)
    .translate(0, 20.2, 1.4);
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.fill(i < n / 2 ? 0.085 : 0, i * 3, i * 3 + 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  PROPS.own('lichtkegel', g);
  PROPS.kinds.lichtkegel.mat = new T.MeshBasicMaterial({
    color: '#cfe0ff',
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    fog: false
  });
}

// ---------- helpers: positions beside the road, room that is already taken ----------
const deco = (() => {
  let s = 90210;
  const f = () => (s = (s * 16807) % 2147483647) / 2147483647;
  f.in = (a, b) => a + (b - a) * f();
  f.of = L => L[Math.floor(f() * L.length)];
  return f;
})(); // own random row: the world is the same in every race
const TAKEN = [];
const taken = (x, z, r) => {
  for (const t of TAKEN) {
    const d = t[2] + r;
    if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < d * d) return true;
  }
  return false;
};
const take = (x, z, r) => TAKEN.push([x, z, r]);
const faceRoad = (i, s) => {
  const n = NL[idw(i)];
  return Math.atan2(-n.x * s, -n.z * s);
}; // the model's front (+z) looks at the road
const onWall = (i, s) => at(i, s * (WL[idw(i)] + 0.42), rampFloor(i, s * WL[idw(i)]) + 1.3); // on top of the wall
// something standing on the land beside the road: o metres outside the wall, sunk a little
function beside(kind, i, s, o, { size = 1, yaw = faceRoad(i, s), sink = 0.3, room = 0, y = null, tint = null } = {}) {
  i = idw(i);
  const p = at(i, s * (WL[idw(i)] + o));
  if (LAND.d(p.x, p.z) < WL[idw(i)] + Math.min(o, 2) - 1.5) return null;
  p.y = y === null ? LAND.h(p.x, p.z) - sink : EL[idw(i)] + y;
  PROPS.put(kind, p.x, p.y, p.z, yaw, size, tint);
  if (room) take(p.x, p.z, room);
  return p;
}
// light on the road without a lamp in sight
const pool = (i, o, color = '#dfe8ff', reach = 22, power = 0.42) => {
  const p = at(i, o, 6);
  addLamp(p.x, p.y, p.z, color, reach, power, 0);
};
const everyBoth = (from, to, step, f) => {
  let k = 0;
  for (let i = from; i <= to; i += step, k++) f(i, k % 2 ? 1 : -1, k);
};
// ---------- Traumgipfel: stands full of fans, giant fans between them ----------
// A stand is the model "tribuene" (four ranks, 19.2 m) plus one block of the shared fan figures (world/crowd_fans.js).
const GIANTS = [];
function standAt(i, s, o, y = null) {
  const p = at(i, s * o);
  const n = NL[idw(i)];
  const out = v3(n.x * s, 0, n.z * s);
  const along = v3(out.z, 0, -out.x);
  const h = y === null ? EL[idw(i)] + 0.1 : y;
  PROPS.put('tribuene', p.x, h, p.z, Math.atan2(out.x, out.z));
  const M = new T.Matrix4().makeBasis(along, v3(0, 1, 0), out);
  M.setPosition(p.x - out.x * 0.18, h, p.z - out.z * 0.18);
  CROWD.pieces.push({ M, a: CROWD.pieces.length % 3, x: p.x + out.x * 4.8, z: p.z + out.z * 4.8 });
  take(p.x + out.x * 5, p.z + out.z * 5, 11);
}
// giant fan: body and two arms, waves when riders come (figures.js moves them)
function giantAt(kind, i, s, o, size = 1, y = null) {
  const p = at(i, s * o);
  GIANTS.push({
    kind,
    x: p.x,
    y: y === null ? EL[idw(i)] - 0.4 : LAND.h(p.x, p.z) + y,
    z: p.z,
    yaw: faceRoad(i, s),
    size,
    ph: GIANTS.length * 1.7,
    ex: 0
  });
  take(p.x, p.z, 6 * size);
}
// festival straight: rows on both sides, a giant after every third stand; the lake stays visible on the left behind the
// finish
{
  const kinds = ['baer', 'eule', 'katze', 'frosch'];
  const step = 33;
  let k = 0;
  for (const s of [-1, 1]) {
    for (let j = 0, i = 5222 - N; i < 206; j++) {
      if (Math.abs(i) < 14) {
        i = 20;
        continue;
      } // room for the arch
      if (j % 4 === 3) {
        giantAt(kinds[k++ % 4], i - 3, s, WALL + 10.5, 1);
        i += 22;
        continue;
      }
      if (s > 0 && i > 96) {
        i += step;
        continue;
      }
      standAt(i, s, WALL + 3.4);
      i += step;
    }
  }
  // castle, village, last bend, ice field
  for (const [i, s] of [
    [2418, -1],
    [2452, -1],
    [2716, -1],
    [2748, -1],
    [4488, 1],
    [4522, 1],
    [4996, -1],
    [5196, 1],
    [2098, -1],
    [2132, -1]
  ])
    if (!TUN[i]) standAt(i, s, WL[i] + 3.2, EL[i] - 0.3);
  giantAt('katze', 2500, 1, WL[2500] + 17, 1.35, -1);
  giantAt('baer', 2590, -1, WL[2590] + 13, 1.3, -1);
  giantAt('frosch', 620, -1, WL[620] + 13, 1.15, -1);
  giantAt('eule', 1400, 1, WL[1400] + 14, 1.25, -1);
  giantAt('baer', 1720, -1, WL[1720] + 13, 1.25, -1);
  giantAt('frosch', 4600, 1, WL[4600] + 12, 1.15, -1);
  giantAt('eule', 4980, 1, WL[4980] + 16, 1.3, -1);
  giantAt('katze', 350, -1, WL[350] + 14, 1.2, -1);
}
// ---------- Traumgipfel: buildings, lanterns, woods: everything that stands still (kinds and helpers: props.js) ----------
// ---------- landmarks ----------
{
  const c = at(0, 0);
  PROPS.put('startbogen', c.x, c.y - 0.1, c.z, yawAt(0), 1.1);
  // floodlights: festival, castle, ice field, village, last bend
  for (const [i, s] of [
    [5226, 1],
    [5226, -1],
    [5320, 1],
    [5320, -1],
    [24, 1],
    [24, -1],
    [118, 1],
    [118, -1],
    [212, 1],
    [212, -1],
    [2420, -1],
    [2560, -1],
    [2690, -1],
    [4486, -1],
    [4560, 1],
    [4640, -1],
    [4990, -1],
    [5090, -1],
    [5170, -1]
  ]) {
    const p = beside('flutlicht', i, s, within(i, PLACE.fest) || within(i, PLACE.fest2) ? 17 : 9, { room: 4 });
    if (p) {
      PROPS.put('lichtkegel', p.x, p.y, p.z, faceRoad(i, s));
      pool(i, s * 7);
      pool(i + 12, s * 2);
      pool(i - 12, s * 2);
    }
  }
  // arches of lights where a new place begins
  for (const i of [452, 1246, 2078, 2392, 4738, 4990, 5204]) {
    const p = at(i, 0, -0.9);
    PROPS.put('lichterbogen', p.x, p.y, p.z, yawAt(i), (WL[i] + 2.4) / 18.4);
  }
  // castle on its rock inside the long bend, observatory on the hill over the tunnel
  {
    const x = -68;
    const z = 572;
    const y = LAND.h(x, z);
    PROPS.put('schloss', x, y + 7, z, Math.atan2(-60, 60), 1.18);
    take(x, z, 40);
  }
  {
    const p = at(2846, 3);
    PROPS.put('sternwarte', p.x, EL[2846] + 15.4, p.z, yawAt(2846) + 2.2, 1.05);
    take(p.x, p.z, 13);
  }
  // dream tree in the middle of the spiral
  {
    const x = -262;
    const z = 46;
    PROPS.put('traumbaum', x, LAND.h(x, z) + 4, z, 0.6, 1);
    take(x, z, 25);
  }
  for (const h of SEC.hazards)
    if (h.kind === 'pendulum') {
      const p = at(h.i, 0, -0.2);
      PROPS.put('galgen', p.x, p.y, p.z, yawAt(h.i), 1);
    }
  // windmills by the lake and behind the village
  for (const [x, z, a] of [
    [52, 214, -0.9],
    [96, -186, 0.8],
    [-118, -262, 2.6]
  ]) {
    PROPS.put('muehle', x, LAND.h(x, z) - 0.5, z, a, 1.5);
    take(x, z, 8);
    (PROPS.mills || (PROPS.mills = [])).push([x, LAND.h(x, z) - 0.5 + 9.4 * 1.5, z, a]);
  }
}

// ---------- light along the road: lanterns on the walls and railings, star posts on the open bridge, arrows in sharp
// bends ----------
for (let i = OPEN.from; i <= OPEN.to; i += EDGE.gap)
  for (const s of [1, -1]) {
    const p = at(i, s * EDGE.post, 0.25);
    PROPS.put('sternpfosten', p.x, p.y, p.z, yawAt(i));
  }
for (const pl of PLACES) {
  if (pl.edge === 'tunnel') continue;
  const kind = ['grat', 'eis', 'warte'].includes(pl.id) ? 'laterneblau' : 'laterne';
  everyBoth(pl.from + 8, pl.to - 6, pl.id === 'dorf' ? 16 : 24, (i, s) => {
    if (TUN[idw(i)] || inGap(i + 20) || inGap(i - 20) || inGap(i) || openEdge(i)) return;
    if (pl.edge === 'bande') {
      beside(kind, i, s, 1.9, { y: -0.5, size: 1.15 });
    } else if (pl.edge === 'zaun') {
      const p = at(i, s * (WL[idw(i)] + 0.4), 0.5);
      PROPS.put((i / 48) & 1 ? 'laterneblau' : kind, p.x, p.y, p.z, faceRoad(i, s));
    } else if (isDeck(i)) {
      const p = at(i, s * (WL[idw(i)] + 0.25), rampFloor(i, s * WL[idw(i)]) + 0.3);
      PROPS.put(kind, p.x, p.y, p.z, faceRoad(i, s), 0.95);
    } else {
      const p = onWall(i, s);
      PROPS.put(kind, p.x, p.y, p.z, faceRoad(i, s), 0.95);
    }
  });
}
for (const [i0, i1, s] of [
  [262, 412, 1],
  [1402, 1612, -1],
  [1690, 1880, 1],
  [2430, 2680, -1],
  [4620, 4720, -1],
  [4830, 4960, 1],
  [5020, 5170, 1]
])
  for (let i = i0; i <= i1; i += 30) {
    const o = s * (WL[i] + 2.2);
    const p = at(i, o, rampFloor(i, s * WL[i]) + 0.9);
    PROPS.put(s < 0 ? 'pfeil' : 'pfeilrechts', p.x, p.y, p.z, yawAt(i) + Math.PI + s * 0.5, 1);
  }

// ---------- sky bridge: pillars ----------
for (let i = PLACE.bruecke.from + 34; i < PLACE.baum.to - 20; i += i < 3560 ? 62 : 78) {
  if (Math.abs(i - 3408) < 14) continue;
  const p = at(i, 0, -1.4);
  let clear = true;
  for (let q = 0; q < N; q += 4)
    if (Math.abs(idw(q - i + N / 2) - N / 2) > 60 && (P[q].x - p.x) ** 2 + (P[q].z - p.z) ** 2 < 17 * 17) clear = false;
  if (clear) PROPS.put('pfeiler', p.x, p.y, p.z, yawAt(i));
}

// ---------- village: two rows of crooked houses, market, fountain, bunting ----------
{
  const H = ['haus1', 'haus2', 'haus3', 'haus4'];
  let k = 0;
  for (let i = 4748; i < 4982; i += 17)
    for (const s of [1, -1]) {
      const m = H[k++ % 4];
      if ((s > 0 && i > 4836 && i < 4866) || (s < 0 && i > 4780 && i < 4800)) continue;
      beside(m, i + Math.round(deco.in(-2, 2)), s, 6.4 + deco() * 1.4, {
        size: 1.12 + deco() * 0.16,
        room: 6,
        yaw: faceRoad(i, s) + deco.in(-0.13, 0.13),
        sink: 0.9
      });
    }
  for (let i = 4756; i < 4990; i += 21)
    for (const s of [1, -1])
      beside(H[k++ % 4], i, s, 19 + deco() * 4, {
        size: 1.2 + deco() * 0.3,
        room: 6.5,
        yaw: faceRoad(i, s) + deco.in(-0.4, 0.4),
        sink: 1
      });
  for (let i = 4770; i < 4970; i += 26)
    for (const s of [1, -1])
      beside(H[k++ % 4], i, s, 34 + deco() * 8, {
        size: 1.3 + deco() * 0.3,
        room: 7,
        yaw: faceRoad(i, s) + deco.in(-0.7, 0.7),
        sink: 1.2
      });
  beside('brunnen', 4851, 1, 8.5, { size: 1.5, room: 7, sink: 0.4 });
  beside('markt', 4838, 1, 5.2, { size: 1.15, room: 3 });
  beside('markt2', 4864, 1, 5.2, { size: 1.15, room: 3 });
  beside('markt2', 4790, -1, 5, { size: 1.15, room: 3 });
  beside('markt', 4782, -1, 5, { size: 1.15, room: 3 });
  for (let i = 4758; i < 4980; i += 22) {
    const p = at(i, 0, 9.6);
    PROPS.put('wimpel', p.x, p.y, p.z, yawAt(i) + deco.in(-0.12, 0.12), 1.12);
  }
  // single huts on the mountain road and around the castle
  for (const [i, s, o] of [
    [1286, 1, 9],
    [1350, -1, 11],
    [1442, 1, 8],
    [1640, 1, 9],
    [1668, -1, 9],
    [1930, 1, 10],
    [1990, -1, 10],
    [2110, 1, 9],
    [2404, 1, 10],
    [2470, 1, 22],
    [2560, 1, 26],
    [2660, 1, 20],
    [2730, -1, 9],
    [262, -1, 12],
    [330, -1, 16],
    [404, -1, 12],
    [5030, -1, 14],
    [5110, -1, 14],
    [4500, 1, 13],
    [4660, 1, 14]
  ])
    beside(H[k++ % 4], i, s, o, { size: 1.25 + deco() * 0.3, room: 7, sink: 1.1 });
  for (let i = 5230; i < 5400; i += 34)
    for (const at0 of [i, i - 5204]) {
      const p = at(at0, 0, 11.4);
      PROPS.put('wimpel', p.x, p.y, p.z, yawAt(at0), 1.34);
    }
}

// ---------- observatory tunnel: lanterns on the walls ----------
for (let i = PLACE.warte.from + 8; i < PLACE.warte.to - 4; i += 24)
  for (const s of [1, -1]) {
    const p = at(i, s * (WL[i] + 0.3), 4.4);
    PROPS.put('wandlaterne', p.x, p.y, p.z, faceRoad(i, s), 1.5);
  }

// ---------- canyon: a field of crystals lights the gap from below ----------
for (let k = 0; k < 26; k++) {
  const p = at(Math.round(deco.in(CANYON.from + 7, CANYON.to - 7)), deco.in(-34, 34));
  PROPS.put(k % 2 ? 'kristalle' : 'kristallviolett', p.x, LAND.h(p.x, p.z) - 1, p.z, deco() * 6, 2.4 + deco() * 4);
}

// ---------- crystal cave: crystals along the walls, more hanging from the vault ----------
for (let i = PLACE.hoehle.from + 5; i < PLACE.hoehle.to - 3; i += 5) {
  for (const s of [1, -1]) {
    if (deco() < 0.62) {
      const o = s * (WL[i] + 0.35 + deco() * 0.9);
      const p = at(i, o, -0.1);
      PROPS.put(deco() < 0.5 ? 'kristalle' : 'kristallviolett', p.x, p.y, p.z, deco() * 6, 0.75 + deco() * 0.85);
    }
    if (deco() < 0.4) {
      const o = s * deco.in(3, 12);
      const p = at(i, o, 11.7 - Math.abs(o) * 0.02);
      PROPS.put('zapfen', p.x, p.y, p.z, deco() * 6, 1.2 + deco() * 1.3);
    }
  }
}

// ---------- along the road: a dense, tidy border behind the walls and on the soft shoulders ----------
const BORDER = {
  // [model, share, size from, size to]
  fest: [
    ['blumen', 3, 1, 1.5],
    ['blumenblau', 2, 1, 1.5],
    ['gras', 3, 1, 1.6]
  ],
  fest2: [
    ['blumen', 3, 1, 1.5],
    ['blumenblau', 2, 1, 1.5],
    ['gras', 3, 1, 1.6]
  ],
  see: [
    ['busch', 3, 0.9, 1.5],
    ['blumen', 3, 1, 1.7],
    ['kugelbaum', 1, 0.8, 1.2],
    ['pilze', 1, 0.8, 1.4],
    ['grasblau', 3, 1, 1.7]
  ],
  wald: [
    ['farn', 3, 1, 1.7],
    ['gras', 3, 1.1, 1.8],
    ['pilzeblau', 2, 0.9, 1.7],
    ['pilze', 2, 0.9, 1.7],
    ['busch', 2, 0.8, 1.4],
    ['blumenblau', 2, 1, 1.6],
    ['fels1', 1, 0.8, 1.5]
  ],
  serpentinen: [
    ['fels1', 2, 0.9, 1.8],
    ['felsschnee', 3, 0.9, 1.9],
    ['tanneschnee', 3, 0.8, 1.3],
    ['busch', 1, 0.8, 1.2],
    ['schneewicht', 0.35, 1, 1.3]
  ],
  grat: [
    ['felsschnee', 4, 0.9, 1.9],
    ['kristalle', 1.4, 0.7, 1.4],
    ['kristallviolett', 1.4, 0.7, 1.4],
    ['tanneschnee', 1, 0.8, 1.2]
  ],
  schloss: [
    ['buschviolett', 4, 0.9, 1.5],
    ['blumen', 2, 1, 1.6],
    ['wirbelbaum', 1.4, 0.9, 1.4],
    ['kugelviolett', 1, 0.8, 1.2],
    ['kristallviolett', 0.8, 0.6, 1]
  ],
  eis: [
    ['felsschnee', 3, 0.8, 1.5],
    ['kristalle', 2, 0.7, 1.5],
    ['tanneschnee', 3, 0.8, 1.3],
    ['schneewicht', 0.6, 1, 1.4]
  ],
  dorf: [
    ['busch', 3, 0.8, 1.2],
    ['blumen', 3, 1, 1.5],
    ['blumenblau', 2, 1, 1.5]
  ],
  ziel: [
    ['busch', 3, 0.9, 1.4],
    ['blumen', 3, 1, 1.6],
    ['kugelviolett', 1, 0.8, 1.2],
    ['pilze', 1, 0.8, 1.3]
  ]
};
const pick = L => {
  let t = 0;
  for (const e of L) t += e[1];
  let r = deco() * t;
  for (const e of L) if ((r -= e[1]) <= 0) return e;
  return L[0];
};
for (let i = 0; i < N; i += 2) {
  for (const s of [1, -1]) {
    const id = placeAt(i).id;
    const L = BORDER[id];
    if (!L || inGap(i) || inGap(i + 8) || inGap(i - 8)) continue;
    const w = WL[i];
    if (GRASS[i] && w > 17.5 && deco() < 0.55) {
      const o = deco.in(W + KB + 1.2, w - 0.8);
      const p = at(i, s * o, 0.02);
      PROPS.put(
        deco.of(
          id === 'eis'
            ? ['felsschnee']
            : id === 'wald'
              ? ['gras', 'farn', 'blumenblau', 'grasblau']
              : ['gras', 'blumen', 'blumenblau']
        ),
        p.x,
        p.y,
        p.z,
        deco() * 6,
        id === 'eis' ? 0.4 : 0.8 + deco() * 0.5
      );
    } // on the shoulder: only soft things
    if (deco() < 0.5) {
      const [m, , a, b] = pick(L);
      const o = 1.9 + deco() * deco() * 7;
      const p = at(i, s * (w + o));
      const big = /baum|tanne/.test(m) ? 1.6 : 0.6;
      if (taken(p.x, p.z, big) || LAND.d(p.x, p.z) < w + 1) continue;
      beside(m, i, s, o + (big > 1 ? 2 : 0), { size: deco.in(a, b), yaw: deco() * 6.28, sink: 0.25 });
    }
  }
}

// ---------- the land between and around: woods, meadows of mushrooms, rocks; everything by height, slope and distance
// to the road ----------
{
  const q = 10.5;
  for (let x = LAND.x0 + 70; x < LAND.x0 + (LAND.nx - 1) * LAND.g - 70; x += q) {
    for (let z = LAND.z0 + 70; z < LAND.z0 + (LAND.nz - 1) * LAND.g - 70; z += q) {
      const X = x + deco.in(-0.42, 0.42) * q;
      const Z = z + deco.in(-0.42, 0.42) * q;
      const d = LAND.d(X, Z);
      if (d < 23 || d > 235) continue;
      const y = LAND.h(X, Z);
      if (y < -8) continue;
      const [sx, sz] = LAND.slope(X, Z);
      const steep = Math.hypot(sx, sz);
      const wet = X > 40 && y < LAKE.y + 0.5;
      if (wet) continue;
      const wood = fbm(X * 0.017 + 4, Z * 0.017 + 2, 3);
      const snow = snowAt(X, Z, y) > 0.5;
      const near = sm((120 - d) / 90);
      const want = sm((wood - 0.36) / 0.2) * (0.4 + 0.5 * near);
      if (steep > 0.95 || taken(X, Z, 2.6)) continue;
      if (steep > 0.62) {
        if (deco() < 0.3)
          PROPS.put(
            snow ? 'felsschnee' : deco() < 0.5 ? 'fels1' : 'fels2',
            X,
            y - 0.6,
            Z,
            deco() * 6,
            1.6 + deco() * 2.4
          );
        continue;
      }
      if (deco() > want) {
        if (deco() < 0.12 * near + 0.03)
          PROPS.put(
            snow ? 'felsschnee' : deco.of(['busch', 'buschviolett', 'fels2', 'pilzeblau', 'pilze']),
            X,
            y - 0.3,
            Z,
            deco() * 6,
            1.2 + deco() * 1.4
          );
        continue;
      }
      const r = deco();
      const big = 1.05 + deco() * 0.95;
      if (snow)
        PROPS.put(
          r < 0.9 ? 'tanneschnee' : 'kristalle',
          X,
          y - 0.5,
          Z,
          deco() * 6,
          r < 0.9 ? big * 1.25 : 1.2 + deco()
        );
      else if (r < 0.5) PROPS.put('tanne', X, y - 0.4, Z, deco() * 6, big * 1.3, deco() < 0.3 ? '#c9d8ff' : null);
      else if (r < 0.68) PROPS.put('kugelbaum', X, y - 0.3, Z, deco() * 6, big);
      else if (r < 0.82) PROPS.put('kugelviolett', X, y - 0.3, Z, deco() * 6, big);
      else if (r < 0.9) PROPS.put('wirbelbaum', X, y - 0.3, Z, deco() * 6, big);
      else if (d < 130) PROPS.put(r < 0.95 ? 'pilzblau' : 'pilzpink', X, y - 0.6, Z, deco() * 6, 0.8 + deco() * 0.75);
      else PROPS.put('tanne', X, y - 0.4, Z, deco() * 6, big * 1.4);
    }
  }
  // giants among the mushrooms: the light of the glowing forest
  for (let i = 470; i < 1015; i += 13)
    for (const s of [1, -1])
      if (deco() < 0.72) {
        const o = 5 + deco() * 16;
        const p = at(i, s * (WL[i] + o));
        if (LAND.d(p.x, p.z) < WL[i] + 3.5 || taken(p.x, p.z, 3)) continue;
        beside(deco() < 0.55 ? 'pilzblau' : 'pilzpink', i, s, o, {
          size: 0.9 + deco() * 1.15,
          yaw: deco() * 6,
          sink: 0.8,
          room: 3
        });
      }
  for (let i = 2080; i < 2392; i += 11)
    for (const s of [1, -1])
      if (deco() < 0.5)
        beside(deco() < 0.5 ? 'kristalle' : 'kristallviolett', i, s, 3 + deco() * 9, {
          size: 1.5 + deco() * 2.2,
          yaw: deco() * 6,
          sink: 0.6
        });
  // far mountains in a ring, banks of cloud between them
  for (let k = 0; k < 19; k++) {
    const a = (k / 19) * 6.283 + deco.in(-0.1, 0.1);
    const R = 690 + deco() * 260;
    const x = -120 + Math.sin(a) * R;
    const z = 200 + Math.cos(a) * R;
    const moon = Math.abs(
      Math.atan2(Math.sin(a - Math.atan2(MOON.x, MOON.z)), Math.cos(a - Math.atan2(MOON.x, MOON.z)))
    );
    PROPS.put(k % 2 ? 'berg1' : 'berg2', x, -46, z, deco() * 6, moon < 0.35 ? 0.75 : 1.15 + deco() * 0.75);
  }
  for (let k = 0; k < 54; k++) {
    const a = deco() * 6.283;
    const R = 330 + deco() * 560;
    const x = -150 + Math.sin(a) * R;
    const z = 200 + Math.cos(a) * R;
    if (LAND.d(x, z) < 150) continue;
    PROPS.put(deco() < 0.5 ? 'wolke1' : 'wolke2', x, -24 + deco() * deco() * 120, z, deco() * 6, 5 + deco() * 9);
  }
}
// ---------- Traumgipfel: everything that moves by itself: obstacles, forest folk, giant fans, mills, balloons, boats,
// the sky whale ----------
const MOVING = { sails: [], float: [], giants: [], lanterns: null, whale: null, uT: { value: 0 } };
// called when the models are there (live.js)
function figuresBuild() {
  const add2 = (g, x, y, z, yaw = 0, s = 1) => {
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    g.scale.setScalar(s);
    S.add(g);
    return g;
  };
  // obstacles (track/hazards.js moves h.m and h.ring)
  const ringG = new T.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2);
  const ringM = new T.MeshBasicMaterial({
    color: '#ffe08a',
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide
  });
  for (const h of SEC.hazards) {
    if (h.kind === 'pendulum') {
      const c = at(h.i, h.c, h.piv);
      const g = add2(new T.Group(), c.x, c.y, c.z, yawAt(h.i));
      h.m = PROPS.mesh('pendel');
      h.m.children[0].castShadow = true;
      g.add(h.m);
    } else if (h.kind === 'roller') {
      h.m = new T.Group();
      const b = PROPS.mesh('schneekugel');
      b.children[0].castShadow = true;
      b.scale.setScalar(h.r);
      h.m.add(b);
      S.add(h.m);
    } else if (h.kind === 'falling') {
      h.m = new T.Group();
      const b = PROPS.mesh('sternschnuppe');
      b.scale.setScalar(1.7);
      h.m.add(b);
      S.add(h.m);
      h.ring = new T.Mesh(ringG, ringM.clone());
      h.ring.renderOrder = 2;
      S.add(h.ring);
    } else if (h.kind === 'spring') {
      const p = at(h.i, h.o, rampFloor(h.i, h.o));
      h.m = add2(new T.Group(), p.x, p.y, p.z, yawAt(h.i));
      const b = PROPS.mesh('pilzfeder');
      b.scale.setScalar(h.r / 2.1);
      h.m.add(b);
    }
  }
  // forest folk with lanterns
  SEC.critters.forEach((c, k) => {
    for (let q = 0; q < 2; q++) {
      const m = new T.Group();
      const b = PROPS.mesh('wicht');
      b.children[0].castShadow = true;
      b.scale.setScalar(1.05 + q * 0.12);
      m.add(b);
      S.add(m);
      const lat = q ? c.lo + 1 : c.hi - 1;
      const p = at(c.i + q * 16, lat);
      critters.push({
        m,
        i: c.i + q * 16,
        lat,
        lo: c.lo,
        hi: c.hi,
        dir: q ? 1 : -1,
        spd: 1 + 0.2 * q,
        ph: k * 2 + q,
        hit: new Set(),
        x: p.x,
        y: p.y,
        z: p.z,
        hop: 0,
        r2: 3.2
      });
    }
  });
  // giant fans
  for (const f of GIANTS) {
    const g = add2(new T.Group(), f.x, f.y, f.z, f.yaw, f.size);
    const b = PROPS.mesh('riese_' + f.kind);
    g.add(b);
    const arms = [1, -1].map(s => {
      const a = PROPS.mesh('arm_' + f.kind);
      a.position.set(s * 3.3, 6.9, 0.5);
      a.scale.x = s;
      g.add(a);
      return a;
    });
    MOVING.giants.push({ f, g, arms });
  }
  for (const [x, y, z, a] of PROPS.mills || []) {
    const s = PROPS.mesh('fluegel');
    MOVING.sails.push(s);
    add2(s, x + Math.sin(a) * 3.35 * 1.5, y, z + Math.cos(a) * 3.35 * 1.5, a, 1.5);
  }
  // balloons over the valley, boats with lanterns on the lake
  [
    ['ballon', 60, 74, 250, 1.5],
    ['ballon2', -20, 58, 330, 1.3],
    ['ballon', -160, 66, 150, 1.4],
    ['ballon2', -330, 74, 330, 1.7],
    ['ballon2', 90, 40, -60, 1.2],
    ['ballon', -120, 92, 520, 1.6],
    ['ballon2', -420, 60, 120, 1.6]
  ].forEach(([m, x, y, z, s], k) => {
    const g = add2(PROPS.mesh(m), x, y, z, k, s);
    MOVING.float.push({ g, y, a: 2.4, w: 0.22 + k * 0.03, p: k * 2, r: 0.03 });
  });
  [
    [92, -10, 0.4],
    [118, 60, 2.1],
    [168, 10, 1.1],
    [80, 104, 2.8],
    [150, -70, 0.2],
    [206, 70, 3.6]
  ].forEach(([x, z, a], k) => {
    const g = add2(PROPS.mesh('boot'), x, LAKE.y + 0.1, z, a, 1.25);
    MOVING.float.push({ g, y: LAKE.y + 0.1, a: 0.12, w: 0.9, p: k * 1.3, r: 0.05 });
    addLamp(x, LAKE.y + 4, z, WARM, 16, 1);
  });
  // sky lanterns that keep rising over the lake, the village and the castle
  {
    const n = 90;
    const e = PROPS.geo.himmelslaterne;
    const g = e.g.clone();
    const im = new T.InstancedMesh(g, PROPS.mat, n);
    im.frustumCulled = false;
    im.userData.keep = true;
    MOVING.lanterns = {
      im,
      e,
      L: Array.from({ length: n }, (_, k) => {
        const c = [
          [120, 20, 110],
          [-160, -170, 90],
          [-40, 590, 120],
          [-150, 300, 190],
          [-262, 46, 90]
        ][k % 5];
        return {
          x: c[0] + deco.in(-1, 1) * c[2],
          z: c[1] + deco.in(-1, 1) * c[2],
          y0: deco() * 110,
          v: 1.1 + deco() * 1.1,
          s: 0.9 + deco() * 1.1,
          p: deco() * 6
        };
      })
    };
    S.add(im);
  }
  // the whale swims a wide loop around the sky bridge
  {
    const g = new T.Group();
    const b = PROPS.mesh('wal');
    const f = PROPS.mesh('walflosse');
    f.position.set(0, 1.6, -15.2);
    g.add(b, f);
    g.scale.setScalar(1.9);
    S.add(g);
    MOVING.whale = { g, f, b };
  }
  fireflies();
  snowfall();
}
// glow worms over the forest floor and around the dream tree, all in one draw call; they wander in the shader
function fireflies() {
  const pos = [];
  const a = [];
  const spots = [];
  for (let i = 470; i < 1015; i += 4) for (const s of [1, -1]) spots.push([i, s]);
  for (let i = 3700; i < 4460; i += 9) spots.push([i, 1], [i, -1]);
  for (const [i, s] of spots) {
    const p = at(i, s * deco.in(W - 2, WL[i] + 16), deco.in(0.8, 6.5));
    pos.push(p.x, p.y, p.z);
    a.push(deco() * 6.28, 0.5 + deco(), deco() < 0.3 ? 1 : 0);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(a, 3));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: T.AdditiveBlending,
      uniforms: { uT: MOVING.uT, uH: { value: innerHeight * PR } },
      vertexShader:
        'attribute vec3 aK;uniform float uT,uH;varying vec4 vC;void main(){vec3 q=position+vec3(sin(uT*.6*aK.y+aK.x),sin(uT*.8*aK.y+aK.x*2.)*.6,cos(uT*.5*aK.y+aK.x*3.))*1.6;vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp(.34*projectionMatrix[1][1]*uH*.5/max(d,.1),1.5,26.);vC=vec4(mix(vec3(1.,.86,.35),vec3(.45,1.,.95),aK.z),(.35+.65*pow(.5+.5*sin(uT*1.7*aK.y+aK.x*5.),2.))*(1.-smoothstep(60.,130.,d)));}',
      fragmentShader:
        'varying vec4 vC;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vC.rgb*(pow(max(0.,1.-r),3.)*2.2+exp(-r*r*26.)*1.6)*vC.a,1.);}'
    })
  );
  m.frustumCulled = false;
  m.userData.keep = true;
  S.add(m);
  MOVING.fly = m;
}
// snow around the camera, only high up and on the ice (MOVING.snow fades it)
function snowfall() {
  const n = 520;
  const B = 46;
  const pos = new Float32Array(n * 3);
  const a = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    pos.set([deco() * B, deco() * B, deco() * B], k * 3);
    a[k] = deco();
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('aK', new T.BufferAttribute(a, 1));
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uT: MOVING.uT, uC: { value: new T.Vector3() }, uA: { value: 0 }, uH: { value: innerHeight * PR } },
      vertexShader: `attribute float aK;uniform float uT,uH,uA;uniform vec3 uC;varying float vA;void main(){vec3 o=uC-${(B / 2).toFixed(1)},q=position+vec3(sin(uT*.7+aK*30.)*1.4,-uT*(2.2+aK*1.8),cos(uT*.6+aK*20.)*1.4);q=o+mod(q-o,${B.toFixed(1)});vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=clamp((.09+.08*aK)*projectionMatrix[1][1]*uH*.5/max(d,.1),1.,9.);vA=uA*smoothstep(1.5,5.,d)*(1.-smoothstep(16.,23.,d));}`,
      fragmentShader:
        'varying float vA;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(.92,.95,1.,smoothstep(1.,.2,r)*vA*.85);}'
    })
  );
  m.frustumCulled = false;
  m.userData.keep = true;
  S.add(m);
  MOVING.snow = m;
}
const showM = new T.Matrix4();
const showQ = new T.Matrix4();
function figuresFrame(dt, t, f) {
  MOVING.uT.value = t % 5000;
  for (const s of MOVING.sails) s.rotation.z += dt * 0.55;
  for (const o of MOVING.float) {
    o.g.position.y = o.y + Math.sin(t * o.w + o.p) * o.a;
    o.g.rotation.z = Math.sin(t * o.w * 1.3 + o.p) * o.r;
    o.g.rotation.x = Math.cos(t * o.w * 1.1 + o.p) * o.r;
  }
  // giants: calm sway, big waves while riders pass
  for (const { f: F, g, arms } of MOVING.giants) {
    let near = 0;
    for (const r of racers) {
      const d2 = (r.x - F.x) ** 2 + (r.z - F.z) ** 2;
      if (d2 < 8100) near += r.me ? 0.8 : 0.3;
    }
    F.ex += (Math.min(1, near) - F.ex) * Math.min(1, dt * 2.2);
    const e = F.ex;
    const w = t * (2 + 2.6 * 0) + F.ph;
    const hop = Math.max(0, Math.sin(t * 5.2 + F.ph)) * e;
    g.position.y = F.y + hop * 0.9 * F.size;
    g.rotation.z = Math.sin(w * 0.9) * (0.02 + 0.05 * e);
    g.scale.set(
      F.size * (1 + 0.025 * e * Math.cos(t * 10.4 + F.ph)),
      F.size * (1 - 0.03 * e * Math.cos(t * 10.4 + F.ph)),
      F.size
    );
    arms[0].rotation.z = -0.15 + Math.sin(w) * 0.1 + e * (0.1 + Math.sin(t * 6.4 + F.ph) * 0.38);
    arms[1].rotation.z = 0.15 + Math.sin(w + 1) * 0.1 - e * (0.1 + Math.sin(t * 6.4 + F.ph + 0.9) * 0.38);
    arms[0].rotation.x = arms[1].rotation.x = -0.12 * e;
  }
  if (MOVING.lanterns) {
    const { im, e, L } = MOVING.lanterns;
    for (let k = 0; k < L.length; k++) {
      const l = L[k];
      const h = (l.y0 + t * l.v) % 130;
      const fade = Math.min(1, h / 8, (130 - h) / 14) * l.s;
      showM
        .makeScale(fade, fade, fade)
        .setPosition(l.x + Math.sin(t * 0.2 + l.p) * 4, h + 4, l.z + Math.cos(t * 0.17 + l.p) * 4);
      im.setMatrixAt(k, showQ.multiplyMatrices(showM, e.m));
    }
    im.instanceMatrix.needsUpdate = true;
  }
  if (MOVING.whale) {
    const a = t * 0.045 + 2.2;
    const w = MOVING.whale;
    const R = 118;
    const x = -150 + Math.sin(a) * R * 1.25;
    const z = 262 + Math.cos(a) * R;
    w.g.position.set(x, 62 + Math.sin(t * 0.35) * 5, z);
    w.g.rotation.set(
      -Math.cos(t * 0.35) * 0.06,
      Math.atan2(Math.cos(a) * 1.25, -Math.sin(a)),
      Math.sin(t * 0.35) * 0.05
    );
    w.f.rotation.x = Math.sin(t * 0.9) * 0.35;
  }
  if (MOVING.snow) {
    const c = cam.position;
    const u = MOVING.snow.material.uniforms;
    const i = st.idx;
    const on = TUN[idw(i)] ? 0 : snowAt(c.x, c.z, LAND.h(c.x, c.z) + 2);
    u.uC.value.copy(c);
    u.uA.value += (on - u.uA.value) * Math.min(1, dt * 1.5);
    MOVING.snow.visible = u.uA.value > 0.02;
  }
  if (MOVING.fly) {
    const i = idw(st.idx);
    MOVING.fly.visible = (i > 380 && i < 1100) || (i > 3560 && i < 4560);
  }
}
// ---------- Traumgipfel: the lake ----------
// The water mirrors a picture of its real surroundings (a cube map taken once from the middle of the lake, before the
// race), broken up by moving waves; clear and turquoise at the shore, deep blue further out, with a glitter path below
// the moon and a foam line at the edge.
const LAKEW = { mat: null, cube: null };
{
  const q = 8;
  const pos = [];
  const dep = [];
  const ix = [];
  const id = new Map();
  const R = Math.max(LAKE.rx, LAKE.rz) * 1.35;
  const V = (a, b) => {
    const k = a + ',' + b;
    let i = id.get(k);
    if (i === undefined) {
      i = pos.length / 3;
      id.set(k, i);
      const x = LAKE.x + a * q;
      const z = LAKE.z + b * q;
      pos.push(x, LAKE.y, z);
      dep.push(LAKE.y - LAND.h(x, z));
    }
    return i;
  };
  const n = Math.ceil(R / q);
  for (let a = -n; a < n; a++)
    for (let b = -n; b < n; b++) {
      const c = [V(a, b), V(a + 1, b), V(a + 1, b + 1), V(a, b + 1)];
      if (Math.max(...c.map(i => dep[i])) < -0.4 || pos[c[0] * 3] < 20) continue;
      ix.push(c[0], c[2], c[1], c[0], c[3], c[2]);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aD', new T.Float32BufferAttribute(dep, 1));
  g.setIndex(ix);
  LAKEW.cube = new T.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    type: T.HalfFloatType
  });
  LAKEW.mat = new T.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uE: { value: LAKEW.cube.texture },
      uM: { value: MOON },
      uF: { value: new T.Color(NIGHT.fog) },
      uC: { value: v3(LAKE.x, LAKE.y + 9, LAKE.z) }
    },
    vertexShader:
      'attribute float aD;varying vec3 vW;varying float vD;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vD=aD;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;varying float vD;uniform float uT;uniform samplerCube uE;uniform vec3 uM,uF,uC;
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
}`,
    transparent: true
  });
  const m = new T.Mesh(g, LAKEW.mat);
  m.userData.keep = true;
  m.name = 'lake';
  m.renderOrder = 1;
  S.add(m);
  LAKEW.mesh = m;
}
// the mirror picture: everything around the lake, once, with the water itself hidden
function lakeMirror() {
  const c = v3(LAKE.x - 40, LAKE.y + 7, LAKE.z);
  const cc = new T.CubeCamera(1, 1600, LAKEW.cube);
  cc.position.copy(c);
  S.add(cc);
  LAKEW.mesh.visible = false;
  LAKEW.mat.uniforms.uC.value.copy(c);
  SKY.g.position.copy(c);
  PROPS.fill(c, () => true);
  const sh = R.shadowMap.autoUpdate;
  R.shadowMap.autoUpdate = false;
  cc.update(R, S);
  R.shadowMap.autoUpdate = sh;
  LAKEW.mesh.visible = true;
  S.remove(cc);
  PROPS.last = null;
}
// ---------- star crystals to collect: cut cyan stones in a gold ring, short rows along the road ----------
const gems = [];
let gemI = null;
const GEM_SIZE = 1;
const GEMM = new T.Matrix4();
SEC.gemRows.forEach(([i, o]) => {
  for (let k = 0; k < 4; k++) {
    const j = i + k * 6;
    const m = new T.Object3D();
    m.position.copy(at(j, o, 1.1 + rampH(j, o)));
    m.scale.setScalar(GEM_SIZE);
    gems.push({ m, i: j, o, t: 0, y: m.position.y });
  }
});
function gemsBuild() {
  gemI = manyOf(ITEM_PARTS.juwel.geometry, itemMany, gems.length);
}
function gemsDraw(t) {
  if (!gemI) return;
  let n = 0;
  for (const g of gems) {
    const m = g.m;
    if (!m.visible || !inSight(m.position, 170)) continue;
    m.rotation.y = t * 2 + g.i;
    m.position.y = g.y + Math.sin(t * 3 + g.i) * 0.15;
    m.updateMatrix();
    gemI.setMatrixAt(n++, GEMM.multiplyMatrices(m.matrix, ITEM_PARTS.juwel.matrix));
  }
  gemI.count = n;
  gemI.instanceMatrix.needsUpdate = true;
}
// ---------- static batching: scenery that never moves is merged per material and map square, so the phone issues a few
// dozen draw calls for the world instead of several hundred. Moving parts (bell, flywheel, flags, clouds, crystals)
// stay apart.
const matSig = m => {
  if (m.userData.sig) return m.userData.sig;
  const u = t =>
    t ? t.uuid + (t.repeat ? t.repeat.x + ',' + t.repeat.y + ',' + t.offset.x + ',' + t.offset.y : '') : '';
  const h = c => (c ? c.getHexString() : '');
  return (m.userData.sig = [
    m.type,
    h(m.color),
    m.roughness,
    m.metalness,
    h(m.emissive),
    m.emissiveIntensity,
    u(m.map),
    u(m.emissiveMap),
    u(m.normalMap),
    u(m.alphaMap),
    m.side,
    m.flatShading,
    m.envMapIntensity,
    m.opacity,
    m.clearcoat,
    m.clearcoatRoughness,
    m.alphaTest,
    m.depthWrite,
    m.fog,
    m.toneMapped,
    m.polygonOffset ? m.polygonOffsetFactor : '',
    m.customProgramCacheKey ? m.customProgramCacheKey() : '',
    m.onBeforeCompile ? String(m.onBeforeCompile).length : ''
  ].join('/'));
};
// v18: untextured standard materials (iron, gold, brass, copper, joints, dark wood, burgundy cloth ...) differ only in
// colour, roughness and metalness. bakeStatic writes those three into vertex attributes, so all such parts of a cell
// are one draw call instead of one per material.
const PLAIN = new Map();
const isPlain = m =>
  m.isMeshStandardMaterial &&
  !m.isMeshPhysicalMaterial &&
  !m.map &&
  !m.normalMap &&
  !m.emissiveMap &&
  !m.alphaMap &&
  !m.roughnessMap &&
  !m.metalnessMap &&
  !m.aoMap &&
  !m.envMap &&
  m.side === T.FrontSide &&
  !m.flatShading &&
  !m.wireframe &&
  m.opacity === 1 &&
  !m.alphaTest &&
  m.depthWrite &&
  m.depthTest &&
  m.fog &&
  m.toneMapped &&
  !m.polygonOffset &&
  !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') &&
  !Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') &&
  !m.userData.noPlain;
const plainE = m => m.emissiveIntensity > 0 && m.emissive.getHex() !== 0;
function plainM(env) {
  let m = PLAIN.get(env);
  if (!m) {
    m = new T.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 1,
      metalness: 1,
      envMapIntensity: env
    });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec2 aMR;attribute vec3 aE;varying vec2 vMR;varying vec3 vE;'
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=aMR;vE=aE;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vMR;varying vec3 vE;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMR.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vE;');
    };
    m.customProgramCacheKey = () => 'plain18';
    PLAIN.set(env, m);
  }
  return m;
}
const FARCULL = [];
function farTick() {
  const p = cam.position;
  for (const e of FARCULL) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dz = p.z - e.z;
    e.o.visible = dx * dx + dy * dy + dz * dz < e.d2;
  }
}
function bakeStatic(skipRoots) {
  const skip = new Set(skipRoots.filter(Boolean));
  const CELL = 150;
  const groups = new Map();
  let before = 0;
  let after = 0;
  S.updateMatrixWorld(true);
  const c = new T.Vector3();
  const bx = new T.Box3();
  (function walk(o) {
    if (skip.has(o) || !o.visible) return;
    if (
      o.isMesh &&
      !o.isInstancedMesh &&
      !o.isSkinnedMesh &&
      !Array.isArray(o.material) &&
      !o.material.transparent &&
      !o.material.vertexColors &&
      o.frustumCulled &&
      o.geometry.attributes.position &&
      !o.userData.keep
    ) {
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
      // long ribbons keep their own draw call
      const big = g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) > CELL * 0.8;
      if (!big) {
        // v18: plain parts of a cell are one pile whatever their shadow flags; elsewhere a raised part that only
        // receives shadows joins the casting pile
        const pl = isPlain(o.material);
        let lift = pl;
        if (!pl && o.receiveShadow && !o.castShadow && !o.material.alphaTest) {
          bx.setFromObject(o);
          lift = bx.max.y - bx.min.y > 0.3 || bx.min.y > 0.3;
        } // flat ground decals stay as they are
        if (pl || lift) o.castShadow = o.receiveShadow = true;
        const cs = pl ? CELL * 3 : CELL;
        const k =
          (pl ? 'PLAIN' + o.material.envMapIntensity : matSig(o.material)) +
          '|' +
          o.renderOrder +
          '|' +
          Math.floor(c.x / cs) +
          ',' +
          Math.floor(c.z / cs) +
          '|' +
          (o.castShadow ? 1 : 0) +
          (o.receiveShadow ? 1 : 0);
        let L = groups.get(k);
        if (!L) groups.set(k, (L = []));
        L.push(o);
      } else if (isPlain(o.material) && g.attributes.position.count < 3000) {
        o.castShadow = o.receiveShadow = true;
        const k = 'PLAIN' + o.material.envMapIntensity + '|' + o.renderOrder + '|far';
        let L = groups.get(k);
        if (!L) groups.set(k, (L = []));
        L.push(o);
      }
    }
    for (const ch of o.children) walk(ch);
  })(S);
  for (const L of groups.values()) {
    before += L.length;
    if (L.length < 2) {
      after++;
      continue;
    }
    const plain = isPlain(L[0].material);
    const geos = L.map(o => {
      const g = o.geometry.clone();
      for (const k of Object.keys(g.attributes))
        if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
      g.morphAttributes = {};
      g.clearGroups();
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.position.count;
      if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2));
      for (const k of ['position', 'normal', 'uv']) {
        const a = g.attributes[k];
        if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || a.normalized) {
          const f = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++) {
            f[i * a.itemSize] = a.getX(i);
            f[i * a.itemSize + 1] = a.getY(i);
            if (a.itemSize > 2) f[i * a.itemSize + 2] = a.getZ(i);
          }
          g.setAttribute(k, new T.Float32BufferAttribute(f, a.itemSize));
        }
      }
      if (!g.index) {
        const ix = new Array(n);
        for (let i = 0; i < n; i++) ix[i] = i;
        g.setIndex(ix);
      }
      if (plain) {
        g.deleteAttribute('uv');
        const c = o.material.color;
        const cl = new Float32Array(n * 3);
        const mr = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
          cl[i * 3] = c.r;
          cl[i * 3 + 1] = c.g;
          cl[i * 3 + 2] = c.b;
          mr[i * 2] = o.material.roughness;
          mr[i * 2 + 1] = o.material.metalness;
        }
        g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
        g.setAttribute('aMR', new T.Float32BufferAttribute(mr, 2));
        const em = new Float32Array(n * 3);
        const e = o.material.emissive;
        const ei = o.material.emissiveIntensity;
        if (plainE(o.material))
          for (let i = 0; i < n; i++) {
            em[i * 3] = e.r * ei;
            em[i * 3 + 1] = e.g * ei;
            em[i * 3 + 2] = e.b * ei;
          }
        g.setAttribute('aE', new T.Float32BufferAttribute(em, 3));
      }
      g.applyMatrix4(o.matrixWorld);
      if (o.matrixWorld.determinant() < 0) {
        const ix = g.index.array;
        for (let i = 0; i < ix.length; i += 3) {
          const t = ix[i];
          ix[i] = ix[i + 2];
          ix[i + 2] = t;
        }
      }
      return g;
    });
    const mg = mergeGeometries(geos, false);
    if (!mg) {
      after += L.length;
      continue;
    }
    const m = new T.Mesh(mg, plain ? plainM(L[0].material.envMapIntensity) : L[0].material);
    m.castShadow = L[0].castShadow;
    m.receiveShadow = L[0].receiveShadow;
    m.renderOrder = L[0].renderOrder;
    m.matrixAutoUpdate = false;
    S.add(m);
    after++;
    // v18: a merged pile of small parts (lantern cages, iron fittings, joints, gold knobs) is not drawn once its parts
    // are below about a pixel
    {
      let rs = 0;
      for (const o of L) rs += o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
      rs /= L.length;
      const mt = L[0].material;
      if (
        rs < 1.2 &&
        !L.some(o => o.material.emissiveIntensity > 1 && o.material.emissive.getHex() !== 0) &&
        !mt.isMeshBasicMaterial
      ) {
        mg.computeBoundingSphere();
        const b = mg.boundingSphere;
        const far = Math.max(170, rs * 600) + b.radius;
        FARCULL.push({ o: m, x: b.center.x, y: b.center.y, z: b.center.z, d2: far * far });
      }
    }
    for (const o of L) {
      if (o.children.length) o.geometry = new T.BufferGeometry();
      else o.parent.remove(o);
    }
  }
  bakeStatic.stat = { before, after };
  bakeStatic.dbg = [...groups].map(([k, L]) => [
    k.split('|').slice(1).join('|'),
    L[0].material.color.getHexString() + (L[0].material.map ? 'm' : ''),
    L.length
  ]);
}
// ---------- v24.5 fewer shader switches per frame, same picture ----------
// three.js looks up a new shader each time one material is drawn on another mesh kind (instanced / plain, skinned,
// morphs), and draws see-through two-sided parts twice with a material rebuild in between. That cost about 40 look-ups
// per frame.
const DEPTHK = {};
function depthKind(o) {
  if (!o.isMesh || !o.castShadow || o.customDepthMaterial) return;
  const n = (o.geometry.morphAttributes.position || []).length;
  const k =
    (o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : '') + (o.isSkinnedMesh ? 's' : '') + (n ? 'm' + n : '');
  if (k)
    o.customDepthMaterial = DEPTHK[k] || (DEPTHK[k] = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }));
}
function drawTidy(root) {
  // static materials (textures set before the start, never changed later)
  const twin = new Map(TRACK.sharedMats.map(m => [m, null]));
  root.traverse(o => {
    if (!o.isMesh) return;
    depthKind(o);
    const m = o.material;
    if (Array.isArray(m)) return;
    if (o.isInstancedMesh && twin.has(m)) {
      let t = twin.get(m);
      if (!t) {
        t = m.clone();
        t.onBeforeCompile = m.onBeforeCompile;
        t.customProgramCacheKey = m.customProgramCacheKey;
        twin.set(m, t);
      }
      o.material = t;
    }
    // two-sided see-through parts whose drawing order cannot change the picture (adding light, or one flat colour) are
    // drawn in one pass
    if (
      m.transparent &&
      m.side === T.DoubleSide &&
      !m.depthWrite &&
      !m.forceSinglePass &&
      (m.blending === T.AdditiveBlending ||
        (m.isMeshBasicMaterial && m.blending === T.NormalBlending && !m.map && !m.alphaMap && !m.vertexColors))
    )
      m.forceSinglePass = true;
  });
}
// ---------- what the camera sees ----------
// the camera's place if it has moved or turned since `last` (metres, share of a turn), otherwise null: lists are only
// made again when needed
function camMoved(last, metres, turn) {
  cam.updateMatrixWorld();
  const c = cam.position;
  const e = cam.matrixWorldInverse.elements;
  if (
    last &&
    Math.abs(last[0] - c.x) + Math.abs(last[1] - c.y) + Math.abs(last[2] - c.z) < metres &&
    Math.abs(last[3] - e[2]) + Math.abs(last[4] - e[6]) + Math.abs(last[5] - e[10]) < turn
  )
    return null;
  return [c.x, c.y, c.z, e[2], e[6], e[10]];
}
// the picture as a frustum, wider by a margin, so nothing pops up at the edge between two lists
const SEEN = { f: new T.Frustum(), m: new T.Matrix4(), ball: new T.Sphere() };
function camSees(margin) {
  SEEN.f.setFromProjectionMatrix(SEEN.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const p of SEEN.f.planes) p.constant += margin;
  return SEEN.f;
}

// ---------- big sets of equal things that never move (panels, merlons, trees): only the pieces in sight are drawn ----------
// three.js can only leave out an instanced mesh as a whole. Every set here keeps the places of all its pieces and
// copies the ones that the camera can see, or whose shadow could reach the picture, to the front. Meshes the game moves
// say so with DynamicDrawUsage and stay as they are.
const SETS = { list: [], last: null };
function setsBuild() {
  const m = new T.Matrix4();
  const v = new T.Vector3();
  for (const o of S.children) {
    const M = o.instanceMatrix;
    if (!M || M.usage !== T.StaticDrawUsage || o.userData.keep || o.instanceColor || !o.visible || o.count < 20)
      continue;
    const g = o.geometry;
    const all = M.array.slice(0, o.count * 16);
    const balls = new Float32Array(o.count * 4);
    if (!g.boundingSphere) g.computeBoundingSphere();
    o.updateMatrixWorld();
    for (let k = 0; k < o.count; k++) {
      m.fromArray(all, k * 16).premultiply(o.matrixWorld);
      v.copy(g.boundingSphere.center)
        .applyMatrix4(m)
        .toArray(balls, k * 4);
      balls[k * 4 + 3] = g.boundingSphere.radius * m.getMaxScaleOnAxis();
    }
    o.frustumCulled = false;
    M.setUsage(T.DynamicDrawUsage);
    SETS.list.push({ o, all, balls });
  }
}
function setsTick() {
  if (!SETS.list.length) return;
  const now = camMoved(SETS.last, 3, 0.05);
  if (!now) return;
  SETS.last = now;
  const seen = camSees(10);
  const ball = SEEN.ball;
  const near = (sun.shadow.camera.right * 1.4) ** 2;
  for (const { o, all, balls } of SETS.list) {
    const M = o.instanceMatrix;
    let n = 0;
    for (let k = 0; k < balls.length; k += 4) {
      ball.center.fromArray(balls, k);
      ball.radius = balls[k + 3];
      if (seen.intersectsSphere(ball) || (o.castShadow && dist2(ball.center, st) < near)) {
        const from = k * 4;
        for (let e = 0; e < 16; e++) M.array[n + e] = all[from + e];
        n += 16;
      }
    }
    o.count = n / 16;
    M.updateRange.count = n;
    M.needsUpdate = true;
  }
}
// ---------- Traumgipfel: last step of building the world: with every lamp known, road, edges and land get their light ----------
roadBuild({
  looks: LOOKS,
  lookAt: i => placeAt(i).look,
  skip: inGap,
  tint: (i, o) => (placeAt(i).look === 'eis' ? 0.7 : 1) * (1 - 0.13 * Math.exp(-(((Math.abs(o) - 4.6) / 2.1) ** 2)))
});
edgesBuild();
landMesh(forgeMat({ far: true, rim: 0.1 }), landColour);
bakeStatic([SKY.g]);
// ---------- particles: every puff, star, spark, ring and splinter of the game is one quad of ONE mesh (a single draw
// call) ----------
// A kind says how a particle looks and ages; the recipes (fx/recipes.js) put kinds together. Movement is worked out
// here, the look in the shader.
//   look  what the shader paints                     add   1 = adds light, 0 = covers what is behind it
//   drag  how quickly it slows down (1/s)            grow  size at the end compared with the start
// g     pulled down by itself (m/s², - = rises)    spin  turns (rad/s, either way)     fade  last share of its life in
// which it disappears
const PUFF = { look: 0, add: 0, drag: 2.8, grow: 1.9, g: -1.2, spin: 0.7, fade: 1 };
const STAR = { look: 1, add: 1, drag: 1.8, grow: 0.3, g: 5, spin: 3, fade: 0.5 };
const SPARK = { look: 2, add: 1, drag: 1.2, grow: 0.5, g: 9, spin: 0, fade: 0.7 };
const RING = { look: 3, add: 1, drag: 0, grow: 7, g: 0, spin: 0, fade: 1 };
const GLOW = { look: 4, add: 1, drag: 0, grow: 1.3, g: 0, spin: 0, fade: 1 };
const SHARD = { look: 5, add: 0, drag: 0.6, grow: 0.7, g: 13, spin: 9, fade: 0.3 };
const PART_MAX = 520;
// particles at the same time; how much brighter than white the shining ones are (feeds the bloom)
const PART_GAIN = 1.7;
const PART = (() => {
  const geo = new T.InstancedBufferGeometry();
  const at = {};
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, n] of [
    ['iPlace', 4],
    ['iWay', 4],
    ['iTint', 4],
    ['iTurn', 2]
  ]) {
    at[name] = new T.InstancedBufferAttribute(new Float32Array(PART_MAX * n), n);
    at[name].setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, at[name]);
  }
  const mat = new T.ShaderMaterial({
    uniforms: { uRide: { value: new T.Vector3() } },
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
uniform vec3 uRide;                                        // speed of the player: streaks are drawn as he sees them
attribute vec4 iPlace,iWay,iTint;attribute vec2 iTurn;   // place + size, way + look, colour + strength, turn + light share
varying vec2 vQ,vLook,vSun;varying vec4 vTint;
void main(){
  vec2 q=position.xy;float size=iPlace.w,look=iWay.w,s=sin(iTurn.x),k=cos(iTurn.x);mat2 turn=mat2(k,s,-s,k);
  vec4 c=viewMatrix*vec4(iPlace.xyz,1.);
  if(look>2.5&&look<3.5)c=viewMatrix*vec4(iPlace.xyz+vec3(q.x,0.,-q.y)*size,1.);          // a ring lies flat on the road
  else if(look>1.5&&look<2.5){vec2 d=(viewMatrix*vec4(iWay.xyz-uRide,0.)).xy*.05;float l=length(d);  // a spark is drawn out along its way
    vec2 a=l>1e-3?d/l:vec2(0.,1.);l=min(l,size*14.);c.xy+=a*q.y*(size+l)+vec2(a.y,-a.x)*q.x*size;}
  else c.xy+=turn*q*size;
  vQ=q;vSun=vec2(.35,.75)*turn;vTint=iTint;vLook=vec2(look,iTurn.y);gl_Position=projectionMatrix*c;
  if(look<1.5||look>3.5){vec4 near=projectionMatrix*vec4(c.xy,min(-.6,c.z+size*(look<.5?1.4:4.)),1.);gl_Position.z=near.z/near.w*gl_Position.w;}}   // depth of a point closer to the eye: the road never cuts through a round one`,
    fragmentShader: `
varying vec2 vQ,vLook,vSun;varying vec4 vTint;
void main(){
  vec2 q=vQ,b=max(abs(q),vec2(1e-3));float d=length(q),k=vTint.a,a;vec3 c=vTint.rgb;
  if(vLook.x<.5){                                                    // puff: a little cloud of four balls, lit from above, that melts away
    float best=-1.,melt=mix(.3,1.,sqrt(k));vec3 n=vec3(0.,0.,1.);
    for(int i=0;i<4;i++){float w=float(i)*2.094,r=(i==3?.62:.5-.05*float(i))*melt;vec2 o=q-(i==3?vec2(0.):vec2(cos(w),sin(w))*.42);float z=r*r-dot(o,o);if(z>best){best=z;n=vec3(o,sqrt(max(z,0.)))/r;}}
    a=smoothstep(0.,.05,best)*min(1.,k*4.);float l=dot(n,vec3(vSun,.55));c=c*mix(vec3(.42,.36,.68),vec3(1.05),smoothstep(-.25,.75,l))+.16*smoothstep(.75,1.,l);}
  else if(vLook.x<1.5){float s=pow(b.x,.6)+pow(b.y,.6);a=smoothstep(1.,.4,s)*k;c=mix(c,vec3(max(c.r,max(c.g,c.b))),smoothstep(.75,.2,s));}   // star with four points
  else if(vLook.x<2.5){a=(1.-smoothstep(.1,1.,b.x))*smoothstep(-1.,.8,q.y)*smoothstep(1.,.85,q.y)*k;c=mix(c,vec3(1.6),smoothstep(.5,0.,b.x)*smoothstep(0.,1.,q.y)*.7);}
  else if(vLook.x<3.5){float w=mix(.03,.17,k);a=(smoothstep(1.,1.-w*.4,d)*smoothstep(1.-w*2.,1.-w*.4,d)+.14*d*d*step(d,1.))*k;}
  else if(vLook.x<4.5){a=max(0.,1.-d);a*=a*k;}
  else{float s=b.x*1.8+b.y;a=smoothstep(1.,.9,s)*k;c*=q.x>0.?1.3:.72;}                      // splinter with two facets
  if(a<.004)discard;
  gl_FragColor=vec4(c*a,a*(1.-vLook.y));}`
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  S.add(mesh);
  const pool = Array.from({ length: PART_MAX }, () => ({
    kind: PUFF,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    max: 1,
    size: 1,
    g: 0,
    turn: 0,
    spin: 0,
    c: null
  }));
  return { mesh, geo, at, pool, next: 0, n: 0, ride: mat.uniforms.uRide.value };
})();

// effects throw their own dice: how many sparks are drawn must never change what the riders do
let fxSeed = 77;
const dice = () => (fxSeed = (fxSeed * 16807) % 2147483647) / 2147483647;
const spread = w => (dice() - 0.5) * w;
const TINTS = new Map();
const tintOf = c => {
  let t = TINTS.get(c);
  if (!t) TINTS.set(c, (t = new T.Color(c)));
  return t;
};

let FX = 1;
let fxAcc = 0; // share of the particles that is drawn (graphics step)
function emit(kind, p, c, v, life, size, g = kind.g) {
  if (FX < 1) {
    fxAcc += FX;
    if (fxAcc < 1) return;
    fxAcc -= 1;
  }
  const q = PART.pool[PART.next++ % PART_MAX];
  q.kind = kind;
  q.x = p.x;
  q.y = p.y;
  q.z = p.z;
  q.vx = v.x;
  q.vy = v.y;
  q.vz = v.z;
  q.life = q.max = life;
  q.size = size;
  q.g = g;
  q.c = tintOf(c);
  q.turn = kind.spin ? dice() * 6.283 : 0;
  q.spin = kind.spin * spread(2);
}
function partWrite(kind, x, y, z, vx, vy, vz, size, c, k, turn) {
  const i = PART.n;
  const A = PART.at;
  const gain = kind.add ? PART_GAIN : 1;
  if (i >= PART_MAX) return;
  PART.n++;
  A.iPlace.setXYZW(i, x, y, z, size);
  A.iWay.setXYZW(i, vx, vy, vz, kind.look);
  A.iTint.setXYZW(i, c.r * gain, c.g * gain, c.b * gain, k);
  A.iTurn.setXY(i, turn, kind.add);
}
// for this one picture only: lights that belong to something that moves (nozzle glow, charge glow at the wheels)
const glint = (kind, x, y, z, c, size, k = 1, turn = 0) => partWrite(kind, x, y, z, 0, 0, 0, size, tintOf(c), k, turn);
// once per picture, before anything calls glint()
function partTick(dt) {
  PART.n = 0;
  PART.ride.set(Math.sin(st.vh) * st.spd, 0, Math.cos(st.vh) * st.spd);
  for (const q of PART.pool) {
    if (q.life <= 0 || (q.life -= dt) <= 0) continue;
    const K = q.kind;
    const slow = Math.exp(-K.drag * dt);
    const k = q.life / q.max;
    const age = 1 - k;
    q.vx *= slow;
    q.vz *= slow;
    q.vy = q.vy * slow - q.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    q.turn += q.spin * dt;
    partWrite(
      K,
      q.x,
      q.y,
      q.z,
      q.vx,
      q.vy,
      q.vz,
      q.size * (1 + (K.grow - 1) * age * (2 - age)),
      q.c,
      Math.min(1, k / K.fade),
      q.turn
    );
  }
}
// once per picture, after the last glint()
function partFlush() {
  PART.geo.instanceCount = PART.n;
  PART.mesh.visible = PART.n > 0;
  for (const k in PART.at) {
    const a = PART.at[k];
    a.updateRange.count = PART.n * a.itemSize;
    a.needsUpdate = true;
  }
}
const partClear = () =>
  PART.pool.forEach(q => {
    q.life = 0;
  });
// ---------- tyre marks: one mesh (one draw call, built at load), a ring of OPT.spuren quads; the drifting rear wheels
// lay them down, the oldest get overwritten ----------
const SKID = (() => {
  const n = OPT.spuren;
  const pos = new Float32Array(n * 12);
  const ix = new Uint16Array(n * 6);
  for (let k = 0; k < n; k++) ix.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3], k * 6);
  const g = new T.BufferGeometry();
  const pa = new T.BufferAttribute(pos, 3);
  pa.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', pa);
  g.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: '#15110d',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  S.add(m);
  let i = 0;
  let lo = 1e9;
  let hi = -1;
  return {
    m,
    add(a, b, nx, nz, w) {
      const o = (i++ % n) * 12;
      pos[o] = a.x + nx * w;
      pos[o + 1] = a.y;
      pos[o + 2] = a.z + nz * w;
      pos[o + 3] = a.x - nx * w;
      pos[o + 4] = a.y;
      pos[o + 5] = a.z - nz * w;
      pos[o + 6] = b.x + nx * w;
      pos[o + 7] = b.y;
      pos[o + 8] = b.z + nz * w;
      pos[o + 9] = b.x - nx * w;
      pos[o + 10] = b.y;
      pos[o + 11] = b.z - nz * w;
      lo = Math.min(lo, o);
      hi = Math.max(hi, o + 12);
    },
    flush() {
      if (hi < 0) return;
      pa.updateRange.offset = lo;
      pa.updateRange.count = hi - lo;
      pa.needsUpdate = true;
      lo = 1e9;
      hi = -1;
    },
    clear() {
      pos.fill(0);
      pa.updateRange.offset = 0;
      pa.updateRange.count = -1;
      pa.needsUpdate = true;
      i = 0;
      lo = 1e9;
      hi = -1;
    }
  };
})();
// ---------- v18 fireworks: the show of the last lap (each track lays out its own, see fireworkShow below)
// One mesh of spark streaks, built once at load and moved in its vertex shader: one draw call, nothing is made at race
// time.
// FW.fire() starts the show. Its only caller is the lap code of the human player (last lap, own progress), once per
// race; reset() stops it and frees it for the next race. The clock is the render time step, so a pause holds it.
const FW = { t: -1, end: 0, cue: 0, cues: [], at: [0, 0] };
// build(tools) places rockets and shells; at = [from, to] track points where the player's last lap starts the show
function fireworkShow(at0, build) {
  FW.at = at0;
  const Q = [];
  const V = [];
  const K = [];
  const C = [];
  const A = [];
  const F = [];
  const I = [];
  let sd = 18;
  let nq = 0;
  const r = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
  const GOLD = [1.75, 0.92, 0.1, 0.9];
  const PALE = [2, 1.45, 0.5, 0.8];
  const RUBY = [1.9, 0.1, 0.3, 0.92];
  const PINK = [2.1, 0.55, 0.75, 0.85];
  // one spark = one streak (a quad between where the spark is and where it was `trail` seconds ago); kind 1 = round
  // glow
  const spark = (c, v, t0, life, drag, grav, width, col, trail, tw, kind = 0) => {
    for (const [al, sdn] of [
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1]
    ]) {
      Q.push(c[0], c[1], c[2]);
      V.push(v[0], v[1], v[2], t0);
      K.push(life, drag, grav, width);
      C.push(col[0], col[1], col[2], col[3]);
      A.push(al, sdn, trail);
      F.push(tw, kind);
    }
    I.push(nq, nq + 1, nq + 2, nq + 2, nq + 1, nq + 3);
    nq += 4;
    FW.end = Math.max(FW.end, t0 + life + 0.05);
  };
  // a shell: n sparks spread evenly over a sphere (golden-angle spiral) and a short glow at the burst
  const shell = (c, t0, n, speed, life, drag, grav, width, col, trail, tw, col2, snd) => {
    for (let k = 0; k < n; k++) {
      const y = 1 - (2 * (k + 0.5)) / n;
      const rad = Math.sqrt(1 - y * y);
      const a = k * 2.39996 + r() * 0.3;
      const s = speed * (0.84 + 0.16 * r());
      spark(
        c,
        [Math.cos(a) * rad * s, y * s, Math.sin(a) * rad * s],
        t0,
        life * (0.8 + 0.2 * r()),
        drag,
        grav,
        width,
        col2 && k % 4 === 0 ? col2 : col,
        trail,
        tw ? 0.05 + r() * 6 : 0
      );
    }
    spark(
      c,
      [0, 0, 0],
      t0,
      0.36,
      1,
      0,
      (speed / drag) * 0.8,
      [col[0] * 0.3, col[1] * 0.3, col[2] * 0.3, 0.12],
      0,
      0,
      1
    );
    if (snd) FW.cues.push([t0, snd]);
  };
  // the rocket climbs from behind the castle (walls and roofs hide its lower way) and ends where its shell opens
  const rocket = (c, h, t0, dur) => {
    const k = 2.6;
    const e = (1 - Math.exp(-k * dur)) / k;
    spark(
      [c[0], c[1] - h, c[2]],
      [(r() - 0.5) * 3, h / e, (r() - 0.5) * 3],
      t0 - dur,
      dur,
      k,
      0,
      0.9,
      [1.6, 1.2, 0.7, 0.6],
      0.16,
      0
    );
  };
  // a point behind a castle as the driver sees it from track index i: back metres behind the castle centre, lat metres
  // to the driver's left
  const behind = (cx, cz, i, back, lat, y) => {
    const p = P[i];
    const dx = cx - p.x;
    const dz = cz - p.z;
    const l = Math.hypot(dx, dz);
    return [cx + (dx / l) * back + (dz / l) * lat, y, cz + (dz / l) * back - (dx / l) * lat];
  };
  build({ shell, rocket, behind, GOLD, PALE, RUBY, PINK });
  FW.cues.sort((a, b) => a[0] - b[0]);
  const g = new T.BufferGeometry();
  const at = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
  at('position', Q, 3);
  at('aV', V, 4);
  at('aK', K, 4);
  at('aC', C, 4);
  at('aQ', A, 3);
  at('aF', F, 2);
  g.setIndex(I);
  FW.u = { uT: { value: -1 } };
  const m = new T.ShaderMaterial({
    uniforms: FW.u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `uniform float uT;attribute vec4 aV,aK,aC;attribute vec3 aQ;attribute vec2 aF;varying vec4 vC;varying vec3 vQ;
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
    fragmentShader: `varying vec4 vC;varying vec3 vQ;
void main(){float a;if(vQ.z>.5){float d=length(vec2(vQ.x*2.-1.,vQ.y));a=1.-smoothstep(0.,1.,d);a*=a;}
 else{a=(1.-smoothstep(.25,1.,abs(vQ.y)))*(1.-vQ.x)*(1.-vQ.x)*(1.+.8*(1.-smoothstep(0.,.25,vQ.x)));}
 gl_FragColor=vec4(vC.rgb*a,min(1.,vC.a*a));}`
  });
  FW.mesh = new T.Mesh(g, m);
  FW.mesh.frustumCulled = false;
  FW.mesh.visible = false;
  FW.mesh.renderOrder = 4;
  FW.mesh.userData.keep = true;
  S.add(FW.mesh);
  FW.n = nq / 4;
}
FW.fire = () => {
  FW.t = 0;
  FW.cue = 0;
  FW.u.uT.value = 0;
  FW.mesh.visible = true;
  FW.count = (FW.count || 0) + 1;
};
FW.stop = () => {
  FW.t = -1;
  FW.u.uT.value = -1;
  FW.mesh.visible = false;
};
FW.tick = dt => {
  if (FW.t < 0) return;
  FW.t += dt;
  if (FW.t >= FW.end) {
    FW.stop();
    return;
  }
  FW.u.uT.value = FW.t;
  while (FW.cue < FW.cues.length && FW.t >= FW.cues[FW.cue][0]) sfx('fw', FW.cues[FW.cue++][1]);
};
window.__fw = FW;
// ---------- input ----------
const inp = { steer: 0, gas: false, drift: false, back: false, aimY: 0 };
const lookBack = () => inp.back || !!keys.KeyQ;
// v24.7 aim with the thumb stick: pulled down = backwards (-> 1), pushed up = forwards (-> -1); read when an item is
// used (keyboard: Q = back)
const aimY = () => inp.aimY;
const pad = $('pad');
let padId = null;
// v15.1 steering: an analog thumb stick. Only the sideways travel of the thumb counts (up/down does nothing), the value
// is stepless: a small push = a small correction, half way = a medium bend, full travel (about 84 % of the stick
// radius) = full lock.
// A thumb that lands on the stick steers at once from the stick centre; one that lands elsewhere in the big left touch
// area brings the stick to itself and starts straight. Past full lock the stick follows the thumb, so going from full
// right to full left is always the same short way, in the same touch, without lifting or staying on a narrow strip.
// The finger stays captured until it lifts; lift, cancel, pause, blur, app switch and page hide all give a clean zero.
const lz = $('lz');
const PADK = { raw: 0, full: 50, ox: 0, oy: 0, bx: 0, by: 0, dz: 0.06 };
function padCurve(v) {
  const a = Math.abs(v);
  return a < PADK.dz ? 0 : Math.sign(v) * Math.min(1, Math.pow((a - PADK.dz) / (1 - PADK.dz), 1.15));
}
// drawing only: knob offset (px from the stick centre) and stick offset from its home place
function stickShow(dx, dy, bx = PADK.bx, by = PADK.by) {
  const F = PADK.full;
  const k = Math.max(-F, Math.min(F, dx));
  pad.style.transform = bx || by ? 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)' : '';
  $('padDot').style.transform =
    k || dy ? 'translate(' + k.toFixed(1) + 'px,' + Math.max(-12, Math.min(12, dy * 0.3)).toFixed(1) + 'px)' : '';
  $('padFill').style.transform =
    'translateX(' + Math.min(0, k).toFixed(1) + 'px) scaleX(' + Math.abs(k).toFixed(1) + ')';
}
function padStart(e) {
  const R = pad.offsetWidth / 2;
  const hx = pad.offsetLeft + R;
  const hy = pad.offsetTop + R; // home place (layout, without the stick's own offset or snap-back)
  PADK.full = R * 0.84;
  PADK.hx = hx;
  PADK.hy = hy;
  if (Math.hypot(e.clientX - hx, e.clientY - hy) <= R * 1.15) {
    PADK.ox = hx;
    PADK.oy = hy;
  } else {
    PADK.ox = e.clientX;
    PADK.oy = e.clientY;
  }
  padSet(e);
}
function padSet(e) {
  const F = PADK.full;
  const R = F / 0.84;
  let dx = e.clientX - PADK.ox;
  let dy = e.clientY - PADK.oy;
  if (dx > F) PADK.ox += dx - F;
  else if (dx < -F) PADK.ox += dx + F;
  if (dy > R * 0.75) PADK.oy += dy - R * 0.75;
  else if (dy < -R * 0.75) PADK.oy += dy + R * 0.75;
  // the stick stays on screen and inside the left half; a thumb further out simply holds full lock
  PADK.ox = Math.max(R + 4, Math.min(innerWidth * 0.46 - R, PADK.ox));
  PADK.oy = Math.max(innerHeight * 0.34 + R, Math.min(innerHeight - R - 4, PADK.oy));
  dx = e.clientX - PADK.ox;
  dy = e.clientY - PADK.oy;
  inp.aimY = dy > R * 0.68 ? 1 : dy < -R * 0.3 ? -1 : 0;
  const raw = Math.max(-1, Math.min(1, -dx / F));
  PADK.raw = raw;
  const s = padCurve(raw);
  inp.steer = s;
  PADK.bx = PADK.ox - PADK.hx;
  PADK.by = PADK.oy - PADK.hy;
  stickShow(dx, dy);
  if (window.__tlog) window.__tlog.push(['steer', performance.now(), e.pointerId, e.clientX, s]);
}
function padReset() {
  padId = null;
  inp.steer = 0;
  inp.aimY = 0;
  PADK.raw = 0;
  PADK.bx = PADK.by = 0;
  pad.classList.remove('act');
  stickShow(0, 0, 0, 0);
}
// v20.1 look-back button sits on the left (above the stick): a finger that lands on it holds it and never steers
let bbId = null;
const bbEl = $('bb');
const onBb = e => {
  const r = bbEl.getBoundingClientRect();
  return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.8;
};
function bbSet(on) {
  inp.back = on;
  bbEl.classList.toggle('on', on);
}
lz.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (bbId === null && onBb(e)) {
    bbId = e.pointerId;
    try {
      lz.setPointerCapture(e.pointerId);
    } catch (_) {}
    bbSet(true);
    audio();
    return;
  }
  if (padId !== null) return;
  padId = e.pointerId;
  try {
    lz.setPointerCapture(e.pointerId);
  } catch (_) {}
  pad.classList.add('act');
  padStart(e);
  hideTip();
  audio();
});
lz.addEventListener('pointermove', e => {
  if (e.pointerId === padId) {
    const ce = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    padSet(ce && ce.length ? ce[ce.length - 1] : e);
  }
});
const padUp = e => {
  if (e.pointerId === bbId) {
    bbId = null;
    bbSet(false);
    return;
  }
  if (e.pointerId !== padId) return;
  padReset();
};
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => lz.addEventListener(t, padUp));
// right hand: every finger keeps the button it landed on until it lifts; rolling the thumb onto the neighbouring button
// adds that one too.
const rzEl = $('rz');
const rz = new Map();
const BTN = [
  ['gas', $('gas')],
  ['drift', $('drift')],
  ['item', $('ib')]
];
function hitBtn(x, y) {
  let best = null;
  let bd = 1e9;
  for (const [k, el] of BTN) {
    const r = el.getBoundingClientRect();
    const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) / (r.width / 2);
    if (d < bd) {
      bd = d;
      best = k;
    }
  }
  return bd < 1.75 ? best : null;
}
function rUpd() {
  let g = false;
  let d = false;
  for (const v of rz.values()) {
    if (v.base === 'gas' || v.over === 'gas') g = true;
    if (v.base === 'drift' || v.over === 'drift') d = true;
  }
  inp.gas = g;
  inp.drift = d;
  $('gas').classList.toggle('on', g);
  $('drift').classList.toggle('on', d);
  if (window.__tlog) window.__tlog.push(['btn', performance.now(), g, d]);
}
// v16 AUTO: a tap switches automatic gas on/off (default off). It only gives gas once the race runs (the start trick at
// "2" stays manual); off means the real button state again at once. Stun, fall/rescue and the finish override it in
// drive().
let AUTOGAS = false;
function setAuto(on) {
  AUTOGAS = !!on;
  $('auto').classList.toggle('on', AUTOGAS);
  $('auto').setAttribute('aria-pressed', AUTOGAS);
  if (AC) beep(AUTOGAS ? 990 : 660, 0.06, 0.04);
  if (window.__tlog) window.__tlog.push(['auto', performance.now(), AUTOGAS]);
}
function onAuto(x, y) {
  const r = $('auto').getBoundingClientRect();
  return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 6;
}
addEventListener('keydown', e => {
  if (e.code === 'KeyG' && !e.repeat) setAuto(!AUTOGAS);
});
rzEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (onAuto(e.clientX, e.clientY)) {
    setAuto(!AUTOGAS);
    audio();
    return;
  }
  const k = hitBtn(e.clientX, e.clientY);
  if (!k) return;
  try {
    rzEl.setPointerCapture(e.pointerId);
  } catch (_) {}
  rz.set(e.pointerId, { base: k, over: k });
  if (k === 'item') {
    $('ib').classList.add('on');
    audio();
    useItem(st);
    if (window.__tlog) window.__tlog.push(['item', performance.now()]);
  }
  rUpd();
  hideTip();
  audio();
});
rzEl.addEventListener('pointermove', e => {
  const v = rz.get(e.pointerId);
  if (!v || v.base === 'item') return;
  const k = hitBtn(e.clientX, e.clientY);
  const o = k && k !== 'item' ? k : v.base;
  if (o !== v.over) {
    v.over = o;
    rUpd();
  }
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t =>
  rzEl.addEventListener(t, e => {
    const v = rz.get(e.pointerId);
    if (!v) return;
    if (v.base === 'item') $('ib').classList.remove('on');
    rz.delete(e.pointerId);
    rUpd();
  })
);
function clearTouch() {
  rz.clear();
  rUpd();
  padReset();
  bbId = null;
  bbSet(false);
  inp.trick = false;
  $('ib').classList.remove('on');
}
addEventListener('blur', clearTouch);
// motion trick: a short, sharp flick (rotation-rate spike) counts; slow tilts and normal hand movement are ignored
const MOT = { ok: false, last: 0, base: 0 };
function onMotion(e) {
  const r = e.rotationRate;
  if (!r) return;
  MOT.ok = true;
  const m = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0);
  const now = performance.now();
  MOT.base += (m - MOT.base) * 0.05;
  if (m > 260 && m > MOT.base * 3.2 && now - MOT.last > 450) {
    MOT.last = now;
    if (st && (st.air || nearLip(st))) inp.trick = true;
  }
}
function askMotion() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission)
      DeviceMotionEvent.requestPermission()
        .then(p => {
          if (p === 'granted') addEventListener('devicemotion', onMotion);
        })
        .catch(() => {});
    else addEventListener('devicemotion', onMotion);
  } catch (e) {}
}
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (e.code === 'Space') e.preventDefault();
  audio();
  hideTip();
});
addEventListener('keyup', e => (keys[e.code] = 0));
document.addEventListener('contextmenu', e => e.preventDefault());
let tipT = null;
function hideTip() {
  if (!tipT) tipT = setTimeout(() => ($('tip').style.opacity = 0), 3000);
}
setTimeout(hideTip, 2500);

// what the player wants right now (touch or keys), in the form the driving model takes (physics/drive.js)
function playerCtl() {
  const steer = inp.steer || (keys.ArrowLeft || keys.KeyA ? 1 : 0) - (keys.ArrowRight || keys.KeyD ? 1 : 0);
  const drift = !!(inp.drift || keys.Space || keys.ShiftLeft || keys.KeyX);
  const brake = !!(keys.ArrowDown || keys.KeyS || inp.brake);
  const gas = !brake && !!(inp.gas || drift || keys.ArrowUp || keys.KeyW || (AUTOGAS && RACE.go));
  const trick = inp.trick;
  inp.trick = false;
  return { steer, drift, gas, brake, trick };
}
// ---------- sound: arcade kart engine (synth, see voice() below), whoosh and beeps ----------
function makeEngine(ctx, out) {
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 2.5;
  comp.attack.value = 0.01;
  comp.release.value = 0.2;
  // low cut removes the boom on phone speakers and in headphones; a gentle dip at the harsh 2.5 kHz region
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 105;
  hp.Q.value = 0.6;
  const dip = ctx.createBiquadFilter();
  dip.type = 'peaking';
  dip.frequency.value = 2600;
  dip.Q.value = 1.2;
  dip.gain.value = -5;
  master.connect(hp);
  hp.connect(dip);
  dip.connect(comp);
  comp.connect(out);
  // tunnel: a short slap-back from the workshop walls
  const dl = ctx.createDelay(0.3);
  dl.delayTime.value = 0.075;
  const fb = ctx.createGain();
  fb.gain.value = 0.28;
  const wet = ctx.createGain();
  wet.gain.value = 0;
  dip.connect(dl);
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(comp);
  // v21.7: bright arcade kart engine: two slightly detuned saw waves + a triangle one octave down, through a lowpass
  // that opens with load. pitch follows rpm (110 .. 420 Hz), the detune gives the typical buzz; no bass, so it never
  // drones.
  function voice(dest) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2.2;
    lp.frequency.value = 1500;
    const vg = ctx.createGain();
    vg.gain.value = 0;
    lp.connect(vg);
    vg.connect(dest);
    const mk = (type, g) => {
      const o = ctx.createOscillator();
      const n = ctx.createGain();
      o.type = type;
      n.gain.value = g;
      o.connect(n);
      n.connect(lp);
      o.start();
      return o;
    };
    const o1 = mk('sawtooth', 0.5);
    const o2 = mk('sawtooth', 0.4);
    const o3 = mk('triangle', 0.35);
    return {
      stop(t) {
        vg.gain.setTargetAtTime(0, t, 0.05);
        [o1, o2, o3].forEach(o => o.stop(t + 0.4));
      },
      set(t, f, load, gain, tc = 0.06) {
        const b = 110 + (f - 15) * 7.7;
        o1.frequency.setTargetAtTime(b, t, tc);
        o2.frequency.setTargetAtTime(b * 1.011, t, tc);
        o3.frequency.setTargetAtTime(b / 2, t, tc);
        lp.frequency.setTargetAtTime(900 + 2400 * load + f * 30, t, 0.05);
        vg.gain.setTargetAtTime(gain * 0.5 * VOL.eng, t, 0.07);
      }
    };
  }
  let me = voice(master);
  const rp = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const rg = ctx.createGain();
  rg.gain.value = 1;
  if (rp) {
    rg.connect(rp);
    rp.connect(master);
  } else {
    rg.connect(master);
  }
  let riv = voice(rg);
  // one-shot whoosh source buffer (made once)
  const nb = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  let b0 = 0;
  for (let i = 0; i < nd.length; i++) {
    b0 = 0.97 * b0 + 0.03 * (Math.random() * 2 - 1);
    nd[i] = (Math.random() * 2 - 1) * 0.5 + b0 * 3;
  }
  let rpm = 0.12;
  let load = 0;
  let wob = 0;
  let cru = 0;
  return {
    rpm: () => rpm,
    // throttle: gas held; spdF: speed / top speed; rpm follows the bike (it never jumps), load answers the throttle at
    // once
    update(t, dt, throttle, spdF, boosting, on, duck = 1, echo = 0) {
      const target = throttle ? Math.min(1.06, 0.2 + 0.8 * spdF + (boosting ? 0.06 : 0)) : Math.max(0.12, spdF * 0.86);
      rpm += (target - rpm) * Math.min(1, dt * (target > rpm ? (throttle ? 4.2 : 2.2) : 1.6));
      load += ((throttle ? (boosting ? 1.15 : 1) : 0.12) - load) * Math.min(1, dt * (throttle ? 11 : 9));
      // steady cruising: after ~1.5 s at constant speed the engine settles back (quieter, softer), so it never drones;
      // any change of throttle or a boost brings it straight back
      cru =
        throttle && !boosting && Math.abs(target - rpm) < 0.035
          ? Math.min(1, cru + dt / 1.6)
          : Math.max(0, cru - dt * 5);
      wob += dt;
      const f =
        (15 + rpm * 40) *
        (1 + Math.sin(wob * 1.7) * 0.011 + Math.sin(wob * 0.43) * 0.013 + Math.sin(wob * 0.19) * 0.008);
      const g = on ? (0.36 + 0.5 * load) * (0.6 + 0.4 * Math.min(1, rpm * 1.4)) * duck * (1 - 0.34 * cru) : 0;
      me.set(t, f, load * (1 - 0.3 * cru), g);
      master.gain.setTargetAtTime(on ? 0.34 : 0, t, 0.1);
      wet.gain.setTargetAtTime(echo * 0.32, t, 0.25);
    },
    // the nearest rival: heard only when close, panned to its side, quieter than your own engine
    rival(t, on, v, pan, spdF, boosting, pitch = 1.03) {
      const f = 15 + (0.2 + 0.8 * Math.min(1.1, spdF)) * 40;
      riv.set(t, f * pitch, 0.7, on ? v * v * 0.32 : 0, 0.1);
      if (rp) rp.pan.setTargetAtTime(pan * 0.8, t, 0.1);
    },
    whoosh(t) {
      const s = ctx.createBufferSource();
      s.buffer = nb;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(320, t);
      bp.frequency.exponentialRampToValueAtTime(1800, t + 0.25);
      bp.frequency.exponentialRampToValueAtTime(600, t + 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.06);
      g.gain.setTargetAtTime(0, t + 0.25, 0.16);
      s.connect(bp);
      bp.connect(g);
      g.connect(out);
      s.start(t);
      s.stop(t + 1.2);
    },
    beep(t, f, d = 0.12, v = 0.05) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.01);
      g.gain.setTargetAtTime(0, t + d * 0.5, d * 0.3);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + d * 3);
    }
  };
}

let AC = null;
let ENG = null;
let muted = false;
// v21.6: separate volume for music and engine (pause menu sliders), saved
const VOL = { mus: 1, eng: 1 };
try {
  Object.assign(VOL, JSON.parse(localStorage.getItem('turboArenaVol') || '{}'));
} catch (e) {}
function audio() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    ENG = makeEngine(AC, AC.destination);
    SFX = makeSfx(AC, AC.destination);
    loadEL();
  } catch (e) {
    AC = null;
  }
}
// ---------- recorded sounds made with ElevenLabs (files in assets/sfx, see AUDIO_QUELLEN.md); the synth above stays as
// fallback ----------
const ELS = {};
const MUS = { g: null, s: null, mg: null, ms: null };
const elGet = (n, ext = 'mp3') =>
  fetch('assets/sfx/' + n + '.' + ext + '?v=' + BUILD)
    .then(r => {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    })
    .then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no)));
function loadEL() {
  [
    'turbo',
    'pickup',
    'lock',
    'tick',
    'pad',
    'boom',
    'hit',
    'throw',
    'splat',
    'zap',
    'clang',
    'land',
    'shield',
    'launch',
    'pop',
    'bump',
    'finish',
    'cd3',
    'cd2',
    'cd1',
    'cdgo'
  ].forEach(n =>
    elGet(n)
      .then(b => {
        ELS[n] = b;
        if (SFX) SFX.SB[n] = b;
      })
      .catch(() => {})
  );
  const loop = (n, k, part) =>
    elGet(n)
      .then(b => {
        const s = AC.createBufferSource();
        const g = AC.createGain();
        g.gain.value = 0;
        s.buffer = b;
        s.loop = true;
        if (part) [s.loopStart, s.loopEnd] = part;
        s.connect(g);
        g.connect(AC.destination);
        s.start(0, part ? part[0] : 0);
        MUS[k + 'g'] = g;
        MUS[k + 's'] = s;
      })
      .catch(() => {});
  loop(TRACK.music.file, '', TRACK.music.loop);
  loop('music_menu', 'm');
}
// plays a recorded one-shot; false if it is not loaded (yet)
function elPlay(n, v = 0.7) {
  if (!AC || muted || !ELS[n]) return false;
  const s = AC.createBufferSource();
  const g = AC.createGain();
  s.buffer = ELS[n];
  g.gain.value = v;
  s.connect(g);
  g.connect(AC.destination);
  s.start();
  return true;
}
const beep = (f, d, v) => {
  if (AC && !muted) ENG.beep(AC.currentTime, f, d, v);
};
function setMuted(on) {
  muted = on;
  $('mute').classList.toggle('off', on);
  $('pSound').textContent = on ? 'Ton: aus' : 'Ton: an';
  audio();
}
for (const id of ['mute', 'pSound']) $(id).addEventListener('click', () => setMuted(!muted));
// ---------- sound effects for items (own synthesis) ----------
function makeSfx(ctx, out) {
  const g0 = ctx.createGain();
  g0.gain.value = 0.9;
  g0.connect(out);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const tone = (t, f, d, v, type = 'triangle', f2) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    o.connect(g);
    g.connect(g0);
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const noise = (t, d, v, ftype, f, f2, q = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    const bf = ctx.createBiquadFilter();
    bf.type = ftype;
    bf.Q.value = q;
    bf.frequency.setValueAtTime(f, t);
    if (f2) bf.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    s.connect(bf);
    bf.connect(g);
    g.connect(g0);
    s.start(t);
    s.stop(t + d + 0.05);
  };
  let warnG = null;
  const SB = {};
  for (const k in SFXDATA) {
    try {
      const bin = atob(SFXDATA[k]);
      const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      ctx
        .decodeAudioData(u.buffer)
        .then(b => {
          if (!ELS[k]) SB[k] = b;
        })
        .catch(() => {});
    } catch (e) {}
  }
  const play = (k, t, v = 0.6, rate = 1) => {
    if (!SB[k]) return false;
    const s = ctx.createBufferSource();
    s.buffer = SB[k];
    s.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = v;
    s.connect(g);
    g.connect(g0);
    s.start(t);
    return true;
  };
  // tyre scrub while drifting: filtered noise, brighter with each drift-turbo stage
  const cr = ctx.createBufferSource();
  cr.buffer = nb;
  cr.loop = true;
  cr.playbackRate.value = 0.5;
  const crF = ctx.createBiquadFilter();
  crF.type = 'bandpass';
  crF.Q.value = 0.7;
  crF.frequency.value = 900;
  const crG = ctx.createGain();
  crG.gain.value = 0;
  cr.connect(crF);
  crF.connect(crG);
  crG.connect(g0);
  cr.start();
  const sk = ctx.createBufferSource();
  sk.buffer = nb;
  sk.loop = true;
  const skF = ctx.createBiquadFilter();
  skF.type = 'bandpass';
  skF.Q.value = 2.2;
  skF.frequency.value = 900;
  const skG = ctx.createGain();
  skG.gain.value = 0;
  sk.connect(skF);
  skF.connect(skG);
  skG.connect(g0);
  sk.start();
  return {
    SB,
    skid(t, on, lvl, mute, kn = 0, tone = 1) {
      if (on && !this.skOn) {
        this.skAcc = 0.35;
      }
      this.skOn = !!on;
      if (this.skAcc > 0) this.skAcc -= 0.016;
      const lvlUp = lvl !== this.skL;
      this.skL = lvl;
      if (on && lvlUp && lvl) this.skAcc = 0.25;
      skG.gain.setTargetAtTime(
        mute ? 0 : on * (0.008 + 0.004 * kn + (this.skAcc > 0 ? (0.03 * this.skAcc) / 0.35 : 0)),
        t,
        0.05
      );
      skF.frequency.setTargetAtTime((700 + lvl * 260 + kn * 200) * tone, t, 0.06);
    },
    crowd(t, v) {
      crG.gain.setTargetAtTime(v * 0.028, t, 0.6);
      crF.frequency.setTargetAtTime(900 + Math.sin(t * 0.7) * 120, t, 0.3);
    },
    bell(t, v) {
      [
        [1, 1],
        [2.0, 0.5],
        [2.38, 0.42],
        [3.0, 0.25],
        [4.16, 0.18],
        [5.43, 0.1]
      ].forEach(([m, a]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = 196 * m;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.07 * a * v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 2.6 / m + 0.4);
        o.connect(g);
        g.connect(g0);
        o.start(t);
        o.stop(t + 3.2);
      });
    },
    wbeep(t, type, tti, hw) {
      // own warning tone per incoming item: pitch, waveform and the interval of the second note
      const close = tti <= hw;
      const [f0, wv, iv] = {
        drone: [980, 'sawtooth', 1.33],
        rball: [1250, 'square', 1.5],
        beetle: [560, 'sawtooth', 1.26],
        hook: [700, 'triangle', 0.75],
        curse: [330, 'sine', 1.19]
      }[type] || [820, 'square', 1.5];
      const f = f0 * (close ? 1.35 : 1);
      tone(t, f, 0.07, close ? 0.11 : 0.08, wv);
      tone(t + 0.035, f * iv, 0.05, close ? 0.07 : 0.05, wv);
    },
    pad(t) {
      if (!play('pad', t, 0.4)) tone(t, 400, 0.3, 0.1, 'sawtooth', 1400);
    },
    land(t) {
      if (!play('land', t, 0.6)) tone(t, 120, 0.15, 0.15, 'sine', 60);
    },
    pop(t) {
      if (!play('pop', t, 0.55)) noise(t, 0.12, 0.2, 'bandpass', 1800);
    },
    bump(t) {
      if (!play('bump', t, 0.6)) tone(t, 300, 0.12, 0.1, 'sine', 180);
    },
    pickup(t) {
      if (!play('pickup', t, 0.55)) {
        [988, 1319, 1760, 2349].forEach((f, i) => tone(t + i * 0.045, f, 0.16, 0.09));
        noise(t, 0.18, 0.05, 'highpass', 5000);
      }
    },
    tick(t) {
      if (!play('tick', t, 0.35)) tone(t, 2400, 0.03, 0.05, 'square');
    },
    // v18: the bell mechanism clicks before every swing (two dry ratchet clicks, the second with a low knock)
    ratchet(t, v = 1) {
      tone(t, 1700, 0.016, 0.05 * v, 'square');
      noise(t, 0.03, 0.05 * v, 'highpass', 3500);
      tone(t + 0.13, 1250, 0.02, 0.06 * v, 'square');
      tone(t + 0.13, 170, 0.08, 0.1 * v, 'triangle');
      noise(t + 0.13, 0.04, 0.06 * v, 'bandpass', 2200);
    },
    lock(t) {
      play('lock', t, 0.6);
      tone(t, 1200, 0.05, 0.06, 'square');
      tone(t + 0.03, 1568, 0.25, 0.08);
      tone(t + 0.03, 2093, 0.3, 0.05);
    },
    // every boost has its own signature between 600 Hz and 3 kHz (where phone speakers play; the recorded whoosh below
    // is mostly bass): drift turbo = one, two or three rising notes by stage with a longer air rush each, landing boost
    // = short bright double chirp, rocket start = low rising sweep with a thump, item capsule = long jet with two
    // detuned voices
    turbo(t, kind = 'd1') {
      const [rate, v] = {
        d1: [1, 0.3],
        d2: [1.14, 0.34],
        d3: [1.3, 0.38],
        land: [1.55, 0.2],
        start: [0.84, 0.4],
        item: [0.92, 0.4]
      }[kind] || [1, 0.34];
      if (!play('turbo', t, v, rate)) {
        tone(t, 180 * rate, 0.45, 0.12, 'sawtooth', 520 * rate);
        noise(t, 0.5, 0.2, 'bandpass', 600, 3000, 1.5);
      }
      if (kind === 'd1') {
        tone(t, 659, 0.32, 0.12);
        noise(t, 0.3, 0.07, 'bandpass', 900, 2200, 1.2);
      } else if (kind === 'd2') {
        tone(t, 659, 0.18, 0.12);
        tone(t + 0.1, 880, 0.4, 0.13);
        noise(t, 0.45, 0.09, 'bandpass', 900, 2800, 1.2);
      } else if (kind === 'd3') {
        tone(t, 659, 0.16, 0.12);
        tone(t + 0.09, 880, 0.16, 0.13);
        tone(t + 0.18, 1319, 0.55, 0.14);
        noise(t + 0.03, 0.95, 0.13, 'bandpass', 700, 3200, 1.1);
      } else if (kind === 'land') {
        tone(t, 1568, 0.09, 0.1);
        tone(t + 0.07, 2093, 0.22, 0.1);
        noise(t, 0.16, 0.08, 'highpass', 3500);
      } else if (kind === 'start') {
        tone(t, 150, 0.6, 0.14, 'sawtooth', 900);
        noise(t, 0.4, 0.18, 'lowpass', 1400, 300, 0.8);
        noise(t + 0.05, 0.5, 0.08, 'bandpass', 800, 2400, 1.3);
      } else if (kind === 'item') {
        tone(t, 440, 1.1, 0.07, 'sawtooth', 1320);
        tone(t, 443, 1.1, 0.07, 'sawtooth', 1333);
        noise(t + 0.04, 1.25, 0.14, 'bandpass', 500, 3000, 1.1);
      }
    },
    // coasting: air and tyre roll when the throttle is lifted at speed (this game has no brake pedal: lifting is the
    // braking)
    coast(t, v, sp) {
      if (!this.coN) {
        const s = ctx.createBufferSource();
        s.buffer = nb;
        s.loop = true;
        s.playbackRate.value = 0.7;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 0.6;
        f.frequency.value = 500;
        const g = ctx.createGain();
        g.gain.value = 0;
        s.connect(f);
        f.connect(g);
        g.connect(g0);
        s.start();
        this.coN = { f, g };
      }
      this.coN.g.gain.setTargetAtTime(v * 0.03, t, 0.12);
      this.coN.f.frequency.setTargetAtTime(300 + 700 * sp, t, 0.1);
    },
    shield(t) {
      if (play('shield', t, 0.5)) return;
      [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.03, f, 0.9, 0.05, 'sine'));
    },
    throwIt(t) {
      if (!play('throw', t, 0.55)) tone(t, 700, 0.18, 0.06, 'triangle', 300);
    },
    splat(t) {
      if (!play('splat', t, 0.6)) noise(t, 0.25, 0.25, 'lowpass', 900, 200);
    },
    boom(t) {
      if (!play('boom', t, 0.75)) {
        noise(t, 0.7, 0.6, 'lowpass', 1400, 90);
        tone(t, 90, 0.5, 0.25, 'sine', 40);
      }
    },
    fw(t, v = 1) {
      noise(t, 0.5, 0.16 * v, 'lowpass', 380, 70);
      tone(t, 64, 0.4, 0.09 * v, 'sine', 36);
      for (let k = 0; k < 6; k++)
        noise(t + 0.14 + k * 0.075 + (k % 3) * 0.02, 0.07, 0.022 * v, 'bandpass', 3200 + k * 260, 5200, 2);
    }, // far firework: soft thud, then a little crackle
    clang(t) {
      if (!play('clang', t, 0.7)) {
        [523, 1347, 2213, 3191, 4410].forEach((f, i) => tone(t, f, 0.9 - i * 0.12, 0.09 / (1 + i * 0.3), 'sine'));
        noise(t, 0.12, 0.25, 'highpass', 3000);
      }
    },
    zap(t) {
      if (play('zap', t, 0.6)) return;
      noise(t, 0.35, 0.35, 'highpass', 2500);
      [0, 0.06, 0.13].forEach(d => tone(t + d, 1800, 0.08, 0.07, 'sawtooth', 400));
    },
    launch(t) {
      if (play('launch', t, 0.55)) return;
      tone(t, 300, 0.6, 0.07, 'sawtooth', 1200);
      noise(t, 0.6, 0.12, 'bandpass', 800, 2400);
    },
    hit(t) {
      if (!play('hit', t, 0.7)) {
        tone(t, 160, 0.25, 0.2, 'square', 60);
        noise(t, 0.2, 0.2, 'lowpass', 700);
      }
    },
    swing(t) {
      noise(t, 0.25, 0.18, 'bandpass', 500, 2500, 2);
    },
    // v21.2: own sound per item use and per hit type (synth)
    use_gball(t) {
      tone(t, 500, 0.14, 0.1, 'triangle', 900);
      noise(t, 0.1, 0.12, 'bandpass', 1200, 2500, 2);
    },
    use_rball(t) {
      tone(t, 900, 0.3, 0.09, 'sawtooth', 300);
      tone(t + 0.05, 1300, 0.2, 0.05, 'square', 600);
    },
    use_oil(t) {
      noise(t, 0.3, 0.2, 'lowpass', 700, 200);
      tone(t, 200, 0.25, 0.12, 'sine', 90);
    },
    use_mine(t) {
      tone(t, 300, 0.08, 0.12, 'square');
      tone(t + 0.12, 300, 0.08, 0.12, 'square');
      tone(t + 0.12, 150, 0.1, 0.1, 'triangle');
    },
    use_fakebox(t) {
      [784, 988, 1175].forEach((f, i) => tone(t + i * 0.06, f, 0.18, 0.07, 'triangle'));
    },
    use_drone(t) {
      tone(t, 180, 0.7, 0.07, 'sawtooth', 520);
      tone(t, 184, 0.7, 0.07, 'sawtooth', 530);
      noise(t, 0.5, 0.1, 'bandpass', 900, 2200, 3);
    },
    use_beetle(t) {
      for (let k = 0; k < 6; k++) tone(t + k * 0.035, 1500 + k * 80, 0.03, 0.05, 'square');
    },
    use_hook(t) {
      noise(t, 0.18, 0.2, 'highpass', 2500);
      tone(t, 1200, 0.15, 0.08, 'triangle', 400);
    },
    use_curse(t) {
      tone(t, 110, 1, 0.12, 'sawtooth', 55);
      tone(t, 116, 1, 0.1, 'square', 58);
      noise(t, 0.8, 0.1, 'lowpass', 500, 100);
    },
    use_weather(t) {
      noise(t, 0.9, 0.18, 'bandpass', 600, 3000, 0.7);
      tone(t, 80, 0.8, 0.1, 'sine', 50);
    },
    use_comet(t) {
      tone(t, 150, 0.8, 0.14, 'sawtooth', 1100);
      noise(t, 0.8, 0.2, 'lowpass', 2000, 300);
    },
    bounce(t) {
      tone(t, 700, 0.07, 0.1, 'triangle', 1100);
    },
    hit_ball(t) {
      tone(t, 500, 0.1, 0.2, 'square', 150);
      noise(t, 0.15, 0.2, 'bandpass', 900, 300);
    },
    hit_slip(t) {
      tone(t, 900, 0.5, 0.1, 'sine', 200);
      noise(t, 0.3, 0.15, 'lowpass', 800, 200);
    },
    hit_tumble(t) {
      noise(t, 0.1, 0.2, 'highpass', 3000);
      [1047, 1319, 1568, 2093].forEach((f, i) => tone(t + i * 0.05, f, 0.2, 0.08));
    },
    hit_mine(t) {
      noise(t, 0.7, 0.5, 'lowpass', 1400, 90);
      tone(t, 90, 0.5, 0.25, 'sine', 40);
      noise(t, 0.15, 0.2, 'highpass', 3000);
    },
    hit_drone(t) {
      noise(t, 0.35, 0.35, 'highpass', 2500);
      tone(t, 260, 0.4, 0.18, 'sawtooth', 60);
    },
    warnStart(t, d) {
      this.warnStop(t);
      const o = ctx.createOscillator();
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(500, t);
      o.frequency.exponentialRampToValueAtTime(1500, t + d);
      l.frequency.setValueAtTime(6, t);
      l.frequency.linearRampToValueAtTime(18, t + d);
      lg.gain.value = 0.035;
      l.connect(lg);
      lg.connect(g.gain);
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.045, t + d);
      o.connect(g);
      g.connect(g0);
      o.start(t);
      l.start(t);
      o.stop(t + d + 0.1);
      l.stop(t + d + 0.1);
      warnG = { o, l, g };
    },
    warnStop(t) {
      if (warnG) {
        try {
          warnG.g.gain.cancelScheduledValues(t);
          warnG.g.gain.setTargetAtTime(0, t, 0.02);
          warnG.o.stop(t + 0.1);
          warnG.l.stop(t + 0.1);
        } catch (e) {}
        warnG = null;
      }
    }
  };
}
let SFX = null;
// CC0 sound effects (SFX Kit by Wyzowl via @fastmotion/sfx 0.6.0), trimmed + normalised; see AUDIO_QUELLEN.md
const SFXDATA = {
  boom: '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',
  bump: 'SUQzBAAAAAABDlRJVDIAAAATAAADcG9wLW1lZGl1bS1idWJibGUAVFhYWAAAAEQAAANjb21tZW50AE9yaWdpbmFsIHByb2dyYW1tYXRpYyBzeW50aGVzaXM6IG5vIHJlY29yZGluZ3Mgb3Igc2FtcGxlcy4AVFNTRQAAAA8AAANMYXZmNjAuMTYuMTAwAAAAAAAAAAAAAAD/83DAAAAAAAAAAAAASW5mbwAAAA8AAAAHAAAE/wBDQ0NDQ0NDQ0NDQ0NDQ2NjY2NjY2NjY2NjY2NjgoKCgoKCgoKCgoKCgoKhoaGhoaGhoaGhoaGhoaHBwcHBwcHBwcHBwcHBweDg4ODg4ODg4ODg4ODg//////////////////8AAAAATGF2YzYwLjMxAAAAAAAAAAAAAAAAJAMqAAAAAAAABP/Y3ZcfAAAAAAAAAAAAAAAAAP/zYMQAHpkKRAlb2AAK6Iij2XLUvgplgyAmLj5nyEaMhGcEhgQOZyxnE0Z2dmc2ymCmBx82cOrmKgxlRkBkgxE/NfbTZUEQkxusCb2wmejJfYxAaMeGjFApCBAWYcHGGAiXDI0V1N37qRiNy+3UpKSk5XjEYpMN09Pb1G5fbeGNQIOKOL//8uoQCANDLYVgSHxiCEzInGNE0LNUTv/zYsQUJPlyVAmd8ABhAIKdNtTM36tk5Vh4ZJk1qrYiDAGhMehqXZklCFmLKJcbThvBlOgxmEABQZL7VRvOnZmK2DGYa4mBhPgwiQmi8VqpHR91+mC4DOQAWGAqASXyYE987Kf//g5mb3KasisXcf3///tygecmJ+TP7///6/////7lvus+2dM/0ihoJf26aJ4FAEwBAMwDAMwDAMv/82LEECMA/lAB3eABjq8Z+CQHMDQRMGQZMIQZMJQHBwvBApGCYLGP4ZGWYIGX4GGnq1Hl/WHu6qnHzCGcbUn/t4eOsB0aLG2CEZNOocgwaNzKI/MRhsxcGkzHhAoJMGg8weDzBoJBQHV3AKX5d8vGkWxORxB3GvuW/8v7UpKSw/44eeHh4/APD/joWCCiqlR5AgzQ85bOfj/4/6Oa//NixBQkQSZAAMa6hZLIERNE3OFPOxpOXWOrANOWBqkxsIEyIM81Oac2AN0wyKc1Dew3DPgzLW4xYz01+gQ4lZA3eO021I412KYyaToyaEYyXG0zFG8yXFkxnEcwnB8SCwwwAsLg8HAUHANPrRLulyS8KYrvT8MuS5L+xnH//9ZfvGZyCugoKdiKxmpLDuW9f/////5YxmGnZYEIgv/zYMQTItD98ADfuunMSAjXVY1SXNPhDCzCiMUIVcxzzfjGRRxOFSd85IHdTdklPOF4cI4Cz6jOSJRN1tj44GWADQ9H2MG8NwyEzmDUlYcNbk1AyAk/zMFG9M8gCczQQOTsBeDWmCzTMRjRhOjRI1jKYdjIcbTGETzC8AwYBA0Ai749O9qV//z2wGXMqGCI63qNYQCgGD8BDoNGkf/zYsQWHNEZ2AAPdNGXBHmUZ+GTl3nofMHgc4HRtyHLZSGdxNmKYhGJQhmIIuGFAsmHAxmJJLGHx+mNyNGxZAGr0Em2RnmFJdGeqOGXxJmBw3GaZ7GX4RHq7gB8ZsiCjBfNnbsTda9bwqWVHWn1y/WZho8zA2iJw4kEkFssiUPJgHwEVyrSUVUURnBgQmdnCbnH0G3/AzqAMxma5rL/82LEMhzROXwIZrDoAbdKbQIDnYiHBVMATZMwN5BENShe7a4NZXkvNXChYYEwkCjxhiARJqMtZbE772uM6MlilHZpqoZCYjAQSRaaWzqVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  clang:
    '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',
  hit: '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',
  land: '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',
  lock: 'SUQzBAAAAAABE1RJVDIAAAAYAAADbWVjaGFuaWNhbC1sYXRjaC1saWdodABUWFhYAAAARAAAA2NvbW1lbnQAT3JpZ2luYWwgcHJvZ3JhbW1hdGljIHN5bnRoZXNpczogbm8gcmVjb3JkaW5ncyBvciBzYW1wbGVzLgBUU1NFAAAADwAAA0xhdmY2MC4xNi4xMDAAAAAAAAAAAAAAAP/zcMAAAAAAAAAAAABJbmZvAAAADwAAAAcAAAT/AENDQ0NDQ0NDQ0NDQ0NDY2NjY2NjY2NjY2NjY2OCgoKCgoKCgoKCgoKCgqGhoaGhoaGhoaGhoaGhocHBwcHBwcHBwcHBwcHB4ODg4ODg4ODg4ODg4OD//////////////////wAAAABMYXZjNjAuMzEAAAAAAAAAAAAAAAAkBAYAAAAAAAAE/09fPlwAAAAAAAAAAAAAAAAA//NgxAAdwuJoIUEwAof//xjHzHERERGeIiI/c8ghl3f7xEREZ7IEIiDCCEXe///97JkwGTJkyBCM/aP+55MBgMLT/iIiP/dkyZO/7uzyZNO7iIiIiIu98Z/4iP7u7iIiIiMuyZMnrRG3aYfEDuXBD/BAMaFg+D7ygIAgcTBAEAQB8HwfCqqYpj9bxKOiiqoEn/EKSDoxWA7IqRvK//NixBgkKl7S9YlIAAYTxGRk6JNpFIjYuYFgmADuM5PoxuWh7CGK2zvcUQCi+aOShc6zz1hz0D00bolPcDl58/zwmjc5PoUabk00u56NJBP/7P//74Jzns9+R2O9/6aSJAj73v4Yxi359LTNw8iG0PRFIHyjilAHHvSIXgCkg+yEEARK7kq6liPQAytCeYiSmPh4wWGwRRtjUaobD//zYsQXJLEexsPbeAEUJyM4emN2oxOS+fldqWSmn1SXbct4FH+2zTnpXtSsb1GnDIJGAAAJRQnXhWNd7ObZbPxnuW8uOa1pPi0mq7Ft8vwpYQUS67k7oqGaF5RGGPxN93XHWS4wuOt3wbJ/jfONNv5pr+Df/R2WNOLjf653DvlO4//N/hXH/+FqEK3watEwRMyRMOCiEEZMkZMEj6//82LEFCMaBpAM0FmIgzqhZy+T7Ub60cZoI1BrkwZB8GwfBsHOVB7kwc5XuVBrkwYtZaK1QCaM2ILEEakGJENXVK1RU3ql9q3/GaKNUcZ+M/R/RUDCIKFNCNhvsJ/hF/hNZoRo1nsxFYSgJRPaMHjOVpbiss2K/RFCT/oCnVxn/xhoRKBpFa03FU5ltl9DFFP7sQ6GEoNXiwrJodl1//NgxBcjM94AAM+pIC5f/////////6lb6Rt3C25mFG+6YHgGxg3gymGoFoY8YT5o3HImgEu+aUBXJgNhnAnTAomBMiCQIMhiAg4B3lp//////////SSRLxdIsK6CEMAK1A/X0DNjwFIIX2FwkWJ02R/////////////////+ktEyNkV0lbUABXQXdHFCsJqeEr/X56r6vxRx1cID//NixBkZ8gHmXg8VCMMDAQSwhem5XsZ/ux0kdGbhqYRAwKAqKTEX6s5Uvff/7qdNo82u82m////+meYNgJRCFiEMnfkkFl/9rErvY3X5Eqp7jpEqpTzpFpVQ/6kMFYAgoYGCDo6RyNWstlIyayWUjrZk5OjkrEETiGQBNFIqGkaB7JBmYH77toZUdCMjWWWzIylks//5f//////ssv/zYsRBGxIo8CwbBwlZY6GRGrKGBggYMFQNVEVplV+mmn/+mm3/TTV7+0VX/6qr//Kqr/9VVfqklUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  pad: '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',
  pickup:
    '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zc4dFCrekS6O3vc60adLruXfxPx3UXHM1t/dPHVTUfFTW1oYljWspz31TWzPUptdXT6IG5apocrJduz2lSrHIzM0sLq4+yDrOWns1kA52RGhrW2MakFx1rmIqPUMaISn6kyweMlCIrG0eohjg+KEJy5JOcQj7Q4biAjGCCaaco+qvhFe26iEM9mMEOY7tVUXLQr/82DEjR7kFowYAtFQ236vRC+3bt6FjwyO22tFzDS05/6iPURTbMRL5NVsInUzs91em+U4yI053t+8acQmBQ4BR5i6iZrKsRq9vZONlA+vDbCEztyjFHLkw2LQqMO2QzWk8GJezruScokpahqlB+9WK6G6KlDuyof22Zi05esRLFBMRZWLNdjocrqaVjKVTsEDh0V0zfbeyCT6Wfj/82LEoBuUBogYAI1N0Pl32phIOCrCxEyh5990AnEtC3gjAksFDHYYUt3Bo8xZUzOMg6g75WxgIHwT1X7GRMaU35P/Mrp3bpm8rySeWd7N5S4yQ3r97M+8nlevnx/ML2TtbpWsLLNK9m6unZppH71qZp/O1Tol5JOiTZdMSudq50xmyhZ9j4DAF6PtLpouA/Va/7U/YXkjCjWF7Mze//NixMEXjBaEGgFFeEa2JXK5+rXr17z+QtCeYR9sqtVrEW52yq5Eq1XMTIrnfVrCfrpmfP5nr2ad8+lan75ifzPp1f//Ly1PP87/XzXRNje+Habss6JJJyLo/9iW9wVElcEt9Fo1stYBPAKiSTts6aokeAalqU24zeps5a+0XXLA5e0vincZ0BxmQs1ZVEHer0uFqrLcMa1rH6tnVP/zYMTyJdQWTAAAX6Day/WXcu/lVpaXC7Ldd3ytaypq8ZuXLVW9TWt449paXn5d3Z3haq2cVQZ5Zf//7ZZZY5//8ZWssdCP/4qhgoYGCDhBY6tZUdJ//+6lFZNJOE3IURUsdOF0COef/+5IlVlUk1F0EN//9RQoipY6cLlC6aSqyaS7BoEgCgMCoHA+CgXDA4TEJY6oucKgKAwKgv/zYsTpIJQGKAABsa3AeDgLggBYNAiIhkPDYgIyBBOrq6upRlGrhNyEiKljpQugRtuyykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/82LE9iLb9PAEANNQqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
  pop: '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',
  splat:
    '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d22avPjvjdv37WjTxs4z5SToyckxJLvLScnJooPBgEzvEw4mRO36d60pPTtYC1QkVjisiCvaT9QsaCLPa//9dQJKmBAIixfiJApB5F0cAJhSjnVxOTgnkk8jx2cJwzPZ02iOhR+F5QxWujedymwMQdDan06Zx0m8rO7J11AhCfbz6q5ragV8dyX/82DESTE0ElzRingAc4OaGOk+zqRQQHG+csDU/YzpQpKODftz3n3amqV7vGK3eLflXpVXK0vJ5v5VZdYc7ue3BX404XbN2bttCdX2u/bLeeZ//5v/J5v/5fP/5//3nnfS+ZETTzSyvHn76T//////////uv///+r+7////7p07///a2tXu//+6QAE5AgAAAhbIABe12MopQgHPDz/82LEEySBmnm1hdAAHmcoB2ARZ8Wc75il2DAheiOxhc3PrAAAMCTVmQdZX0r4AFzEsP+reNSxNGDFQKZ7ODm6j4iwW7LiNrCgYJAB81TUrYLeYhuQV8+oiUsa/K901AszI8SDxvPH/z33Dtmr+HL9JYv1LFODRIVBVR4sDTQVBp46Uf/y2+z//9YK6/2v0K5opyONy8BjTgZjfbm9//NixBEfubZYAcbAAbspvVqa1lq1TVuUtnLLPLdnmWfLX6tVaWW1HCROQWhgtUYxAYSPzElMgCY24OVQyoXQbRFQoZEEkQnoGIQoVI4p9K0K7YA/rE3rceaciHJztfuGde3bsaxtdd2GrjT23OVVX/0pXLyVVVv+oeqqnLiSUgbIIggdfEE1K0ZVNQmA8QgAhkEoHXBKXLlrAhFpkv/zYMQiH3HiMABiH0jMAhGw9ASEYpiSWce1daoqbTM0M1yqqtqKr9bfK9CwShMUSDx2mwSsaoOYO8OoWUCCbQcQC0AtAZgHYFKBlDlUgtw/ielhJUqDyOk5lyulLOsPIMMEAOH57kv+SnnK5xYSdmmwS1yJWU6JSREq9/30aiDY4EOAJg4FGgo05JqNIlI41PjaiJQAVgqIoKN05P/zYsQzHbJ56AAzxamNIsDJgEsJBt4li2ztSuBzLR+qliZvCjeVWrpaTs7Li0NYMoboixKA5iYhymcIcWJfG6TpDlcrma261tLNb///oYGMNhoURUsdOLoDZpCWKnC5QucLFSxU4XKIzBKREJY6ULlC5UsVLHShdAbEwpEQyHhsYEZAcOlipw6o2eDIWEI0HxgRiAjXUTSTqbiYEgr/82LETB5Z4MAISwOlgsKRMGsOBDEQ0PlrUMDaElJI5DyPQnkAexIH8dhJHIeROIY8EskHkapppBiVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  throw:
    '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',
  tick: 'SUQzBAAAAAABDFRJVDIAAAARAAADY2xpY2stY2xpcC1zb2Z0AFRYWFgAAABEAAADY29tbWVudABPcmlnaW5hbCBwcm9ncmFtbWF0aWMgc3ludGhlc2lzOiBubyByZWNvcmRpbmdzIG9yIHNhbXBsZXMuAFRTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABAAAAykAampqampqampqampqampqampqampqampqnJycnJycnJycnJycnJycnJycnJycnJycnM7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7/////////////////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQDTgAAAAAAAAMppjMwQwAAAAAAAAAAAAAAAAD/82DEABeA5qgXSWAACwIye5z8EGLhQMEjlwuCZOoAcNt1CH9Nr16+85Sl5YOCQJBMcOwICJEdmZ/7CxevuUBAaCAIS63rD8H+sHz//wQcXPiMH1Ag4EDmUcJ//h//8uf+CDv4gOFP8Rh+IGAAAQAAohAAFQRC/hgHxYGdh5ybJnA4UBei1wARwbKJ4JkuH+LlEdCC9JnqDohAwAj/82LEMSxbIq1/kqABHA2xvC8QAiWRUtAYMAI/EJh3Dki3Huav5ASGMsyMEmebIJIqMFJskQccwqmyZ0QgFrNe7SkH2SRd1uoZ8cozl06TIrggoQpMzp4mTmtRNJPdn2//N6peMSYLhPlw8bs6KS00NSSjdBKiy6LVLpJLZakknRLyJAuS43ETEgqcTv+KgAgA3+tVVXaqSqqo5EFC//NixA8h2b5JZcbIAE3P/WNLS0tLS0tLS5fvHkSZUkMhKBgpkCpqxWal1NvHLKmlUajUajUapaXHHHmqams/+8atnHmX//cd0sptazwzwq8lOUa3NqAhYc4KzaBQSq6hqfCIqVSZMkVKLA0IiRIkqFAoDQNHa+saNf5Ik1tZX/+3fQ1f/TVwpgKEAFwy2siOfkR6aI16pRV9ymBg0P/zYsQXE7HeBkYIjPT9UVf0Vf1RF//cqTjSzLi8qclrypa1ERR6C0aNKKsEyPrFRb+LM/rbrFG/qF2fxTireLkXRZn8VUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  turbo:
    'SUQzBAAAAAABD1RJVDIAAAAUAAADd2hvb3NoLW1lZGl1bS1oYXJkAFRYWFgAAABEAAADY29tbWVudABPcmlnaW5hbCBwcm9ncmFtbWF0aWMgc3ludGhlc2lzOiBubyByZWNvcmRpbmdzIG9yIHNhbXBsZXMuAFRTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAAGAAAD2cAFRUVFSAgICAqKioqNDQ0ND4+Pj5ISEhIU1NTU1NdXV1dZ2dnZ3FxcXF7e3t7hYWFhZCQkJCQmpqamqSkpKSurq6uuLi4uMLCwsLNzc3NzdfX19fh4eHh6+vr6/X19fX/////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEUQAAAAAAAA9nbsPYoQAAAAAAAAAAAAAAAAD/82DEABMonlwOSkxMGi3eu2FEIngXRBtJy+oFQu0K1kHIIgMLJhD2DhenkygGtgQGg+AwOHwiXIVHJMTgR2IKi7/8v2J6x7/eX//bMX9Ig9+U/+p27aGN31IJX+uzrQZdUGjg1CGBw2V0LjoSVYnGYyJiktkFs/bJpwST/R3ijOiAiR82S2kT7O+WzqLAJXeHTYkTIV2zwiDpZFf/82LEQh9ZOnSkewZdjg89J/loLWYiH22BGO7Aistqze4E/0CPP1IPPiQHiPfwhPvX/8+/12B8RTNiry+fIIf5W/u275v///+1gAAb1lsBBS0Wi766lLkJbAku2pQ4+rpGSgoKYyj2kvdFGn6oQf5IyZLSaNI43rcvo6dQLl+sqhTw76fyuFYni0UjZ4F/P3Nzx3YbclFnsJhD043E//NixFQmIm5xRMPGnSVobpEHgHc7b7FJKRgCcd0KmLLVXy/xZnKtNS44RTMFJdqySb/dMuAjSDz38srdGEhE8ZjkNJ6u5BfPh/LyPuoj3Me+ZQ/GFYQFcyyL7oEi/EbZOzlnTVCJrMEP06250TaNkbM2hfWNJyIqLPbm26zGyRuibknQuyhWSo0/bCWbPq60qdam1AJkY4CC2CcRoP/zYsRLLcQSdALCR04FCUFEIpAVGmiJUZEgIiEhTBUnSIe9H0ZIAh5CRoUDidGgQIE3wSxbHdUDBCFoEjhHiFjuTADgbuhG538g/LBCAkOkRF93apf3y3O3shHpl5zLMkR/6f88m//7cyeLzIWC280hFq/mQLeEhjUgDfpk4KmslEptmmTae8Mxj43HoImtONObk6ATVaYiEFBJxMT/82DEJCcKipAMwwbdAvpicXVSopKyJycSgUHcoqEIz5DKasxN0P8vxPN8siy6Qxm6ImI7JbqqkgyMaHcFOh/lcyxkd6aNCyz8wdrpt4s7SYI4TdTz3lXWKLxkRCERJDtuP85HgEbPjnsTuz1xuTN2YO17vgcf3usfbsQGcnDhRbfU7F/IqgkAt4ZujiEocjtCE8NxRopKJ5DWdC3/82LEFiSSJqTEewa9Ql8kLRgUycoQCSX3nSc6pgMhAMGiQnXnBfX4BB1MPBVM36HSiEycvtH4+c1fCvyq+y27+WPGnGmIlHJkVIhOru7uDm5YlA7nypN3s4UNCp5uguI1BgIxv9evejV/ocgnYckDd5YB76nL2dt4/837/ZkPd9Un/zfn/+/6/CoIEqTihBQgCJR0Jg4GuEsnJHiU//NixBMik9a4pmJGndECRmY8uuscWKqOUDGDhH2CUiobPmyMgFC4bI66OArs7O0bW54YxDDixEAAA6+zusCIRmUEgpxCud3ZOhzuV5KdPPzKdNETpxyhFMyw49tLMpmdT55vTy++hf84/Pnnc72eld6W3/91cpp5OZwZbImIQErLTXDp6glamhXYNHCyCZt5UqhD/Cv94sNxXzoGdf/zYsQYJWM+zKRiRv1FJ2MYuuNb1lsGBA5qCBc2NUQSEBAgyiWJdqCBssy5S8RmMEbZAq/GJXfNRRt1pAzeii53HaxuoezFIJzle5c5Epshogix1YDiRzVycWEKn5vRcQInoRIXXaxISJkWbk/uT2QpNLoAYQbSYGbmbDnIkneM6dA8PEOkAAP3XnoNABJJz1GeKFHZhAAADhgMZBr/82DEEiRT/uzWGYepwWTjGR3KnE+U1/1PYZiIf+XM7XQq8iUnvTGtJLOxm3ZqDYhdLKPF1aeoiSiJMsUmSRdky5ZA4vexpng9cWeenEghFDISUEDQ2IyNEPvjPYEQWC0thDDiD/dy0eF6C88PB1kJTJie0ILCGH6KhKwzITiIJNUECEiFgQg85j0iQaqHosaMOAkTwNE7Yemojbb/82LEDyK6RtQgSYeJTIXFElCE4gL3SSusQNNKEoWIYrGiFNPFCERBfrFUVKskSaBpMNGibYzXKOhIFdnsjdgqrLiHnSXWjBL5MyxKu2pXmNuoipil1gQqtnSjHNjUKuGLEneboq7twjhcJkzopfzvsaFPxNhNPlJUkhvhWXxbKfCfk//v/8/vywW9smqcyvF4ldOKdOQ21wtulArt//NixBQfmk7EBHpKuSgEmF3xgVALw0cAYLWCRcrEPlQFgcFRgqY3Jmio4Gs8pzjHndiZjW6kxjGQHZJ2QxSwVlKEt6IXvmZZWRKW+VrJtm+nVR1LjMNV+xX+f6bfe9uXhOlYfy32S73yn/92TzrfiDLs9x5j+nNKgCUlOTCJpEKBTAyb+eDASHTY3QyH+CIaHDeisLB7B0uKSultKP/zYsQlHiGKwM5iSlxWPNI0nokD+kEilPBmrEbxxBjtqGIisrOVN3IRipcz1x0iHRhMWAMaFI+YdItLJnoke+3rSswdcd0KPSy0tNAYFhCd7BqJI6ROzzEiyBKGR8rj2IoCApuWYSQtXAyAaYlQ4hDMWmDyHAZqeLBmWSCtOSsyT2iaMiYD0SMEXoKCFgI2ygICeyxCdqqMCJ9t4KL/82DEPB8RJrhOYkbl560mevftWqxw7K9cs2uXoLm2yKfrX4y99fI39VdY7NjZ36V3ryWtVK/01RvX/MOAf1lP8jt5Wb56V8uNK9TcVWqgtdcJ4W4MskAL1cC3E9T6TTDWoENSigUKuJ+S2qeNZsXi5byOACAo6ES1lRTexw6ajEPok0T0b0kXMlWiCApDmP+NjgwQ+ODZFDttcwP/82LETh7pYqAMekbsiiw9R6hiGjSQTQLERbZpI3AFpUaSYjWYXQtrby1skmpk8KMehF5XIxUta1bYtTpJzrwdRTjgJo6aBoqAuKAJUoUEXRJluqpzoM5M0i2RoNDJZp1CpVc5cVUO5cV0lsFMYS55B6nWOqOUjSrdu+vcehdCJbT8hNy8iB8/mcNVpdk8vPUzuzWB8DLXExUZLXea//NixGId2kacDnpG6P3C+LUxyxOvXUuuG0NKgomZGGLmuQocCppztxnmKVjIdBjsZ70R5bySq9kO9QMhYFQIH0AmOmCZ4pkgNYVno1CJ6NFoYcsSpInonvf3CyVMxUE3183JT/VTsrDicNA1INTEoq2SPLcdnJo8SKtFgM4RFRELBI4eFzBLSvN3pZ5+LrOvTt36GvPMSVYatvXauv/zYsR6HmFmlDZ6RrRIFp7YCqADwUFlBQkzDkYilSrkc51GUNdqFo16Eo+sFYdHjdcs6peW6ZELNClWFQVLqDiZfNAQtxSzs/nu2RiyRZLqJlk+oiqCQ8m0JhsUADxQSTBJTyplMIh0WW6iJTovg32tpEq2E3Coq0ala5btrWipFFvo21UZu0gLK8AqAxCSgB4TUNYGKDFJNyQAwV//82DEkB3pToQUewyoXiQrwmpZSoh4/emyinz+VEHArFa6dO1ehFkD0bkIl7kXRoXi/D2+tnK3sLGGJzZyDAGB17j4LoBxSzAIraIWLY6Lis8MQYFeLZOxuBk6BUsbXc+RxVOqHHWsHL0ff9qAzpcErCxMD4I4aIDCOFGG6W1Xixk3OEnBNDcJ2fY80UjlaipGQ/WGVWvkbOimB8r/82LEpx25LnQKek0kx4oiFFhyIMV1k+RK5SlbOJtnyY77NwvN70xwqDBxbzY5RYGEkxYwhcmWHtHoKrS5yWHREwCSA1o5StxWJNzbrrHiKWjYlujykql1f+8fv1E6dlhChchbKKIJ1dNuYBbVcnkMJQshxKJqXKfZWdyeKsyZVKoWGCjJcgNGQ0KjhdyRK+D1lWeyhU/Sq/nTiqh+//NixMAfQUpwCoPMPCvhfjJOGlQtoFBhT9EmCEwcEDci2ULi4pRixgZlQK3L89iYorQv7XndArLHPfnr/O/8///d/fl5zXtVGlSte65N8DQVAt4toKkv6ysloglymjCEO8DI01efVsGZaiVNVZsWVt1LZ4JLGplIlDiOyaYuTOCtM00bU1s2JNmlxnrlx/W5tbJm0zN218hISgsFRP/zYMTTH1kqaArD0nHPRWkNAAe4JB5qgVi5a0JOaosztTEV2txWnco8/cdIaFdsy2kKu+oIg+3IssFFiHgaJHlwC7xf1BKCgtBZcnqXZXaDAsncxUzxgdH0RjlSIoAwpIq8mgJCkQS1jS5clLK06YKY6sKlrTy1eYrF2wLl61dDWWWXbfKWl1KbUvElTiXciaixuUWiaRzvjAKgFf/zYsTkHwGmYDR7DKwAmA5EjW2W84yVVV13I4DQVDsqhEtAoFGjdbpV/Bmp4iJEgK7WWKyO7b5XEsr7a0WUQcInAjYA9CFCBNocJrCEmQP43TpeGkvrtUsUaRmTsB+siKHAsJGhIkac8yUS1tZIuKNRNR/pBj8McFKXtVVSAhQUylWNZBX1SjdJtvrNVX/UoBOJJj22NVLlVSNYBRv/82LE+CXCDjASwwzY1hqVWcNS/pfqSqX7NW/hqSqR9WN/GZQFE6W8WD8JK7//K+TwVE7/hJnjQVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NixPEjEzX0BHmG7VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zYMRwAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  zap: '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'
};
const sfx = (n, ...a) => {
  if (AC && SFX && !muted) SFX[n](AC.currentTime, ...a);
};
// ---------- items: names, groups and chances (their models and pictures: items/models.js, ui/portraits.js) ----------
const ITEMS = {
  turbo: { n: 'Turbo-Kapsel' },
  oil: { n: 'Ölklecks' },
  mine: { n: 'Bombe' },
  drone: { n: 'Jäger-Drohne' },
  hammer: { n: 'Gewitterhammer' },
  comet: { n: 'Rakete' },
  gball: { n: 'Ringkugel' },
  rball: { n: 'Spürkugel' },
  turbo3: { n: 'Dreifach-Turbo-Kapsel' },
  double: { n: 'Doppel-Ich' },
  fakebox: { n: 'Falsche Sternbox' },
  beetle: { n: 'Spiegelkäfer' },
  hook: { n: 'Greifarm' },
  curse: { n: 'Königsfluch' },
  weather: { n: 'Wetterumschwung' }
};
const IKEYS = Object.keys(ITEMS);
// v20: 14 fixed items (ITEMS.md; Turbo-Kapsel has a single and a 3-charge form). Group: T tempo, V defence, N trap, A
// attack, S super-rare.
// Weights per place band 1-2 / 3-5 / 6-7 / 8-12 (percent, ITEMS.md table, every band sums to 100).
const IG = {
  turbo: 'T',
  turbo3: 'T',
  comet: 'T',
  hammer: 'V',
  double: 'V',
  oil: 'N',
  mine: 'N',
  fakebox: 'N',
  beetle: 'A',
  gball: 'A',
  rball: 'A',
  drone: 'A',
  hook: 'A',
  curse: 'S',
  weather: 'S'
};
const WT = {
  turbo: [22, 19, 18, 14],
  turbo3: [0, 3, 7, 12],
  comet: [0, 0, 4, 14],
  hammer: [20, 10, 4, 0],
  double: [0, 10, 6, 3],
  oil: [14, 9, 5, 0],
  mine: [12, 8, 5, 2],
  fakebox: [12, 7, 3, 0],
  beetle: [8, 8, 8, 6],
  gball: [12, 12, 8, 4],
  rball: [0, 9, 11, 10],
  drone: [0, 0, 7, 9],
  hook: [0, 5, 6, 10],
  curse: [0, 0, 4, 9],
  weather: [0, 0, 4, 7]
};
// these five hang behind the kart right after pickup (while in the front slot) and absorb one hit from behind until
// used
const HAM_R = 7;
// hammer slam radius; items 1st place cannot use (nobody ahead) are discarded at the next item box
const NOUSE1 = ['hook', 'rball', 'beetle'];
const HANG = ['oil', 'mine', 'fakebox'];
// HANGV = what is drawn on the kart rear; only HANG blocks hits (the Greifarm sits there but does not block)
const HANGV = [...HANG, 'hook'];
const band = p => (p <= 2 ? 0 : p <= 5 ? 1 : p <= 7 ? 2 : 3);
// box draw: weights of the place band. No duplicate of a held item (single and 3er Turbo-Kapsel count as one), no
// super-rare while one is held or in play (one at a time, 20 s pause after it ends)
const fam = k => (k === 'turbo3' ? 'turbo' : k);
function drawItem(place, held = [], rnd = Math.random, real = place, gap = 0, lap = 2) {
  if (place >= 6 && !(RACE.droneN | 0) && lap >= 2 && !held.some(k => k && fam(k) === fam('drone'))) return 'drone';
  const b = band(place);
  const hf = held.filter(Boolean).map(fam);
  const srOk = !(RACE.srBusy > 0) && !held.some(k => k && IG[k] === 'S');
  let tot = 0;
  const w = [];
  for (const k of IKEYS) {
    let x = WT[k][b];
    // v24.3 Rakete: only real places 7-12, rarest at 7, more likely the further back and the bigger the gap to the
    // leader
    if (k === 'comet') x = real >= 7 && lap >= 2 ? (real - 6) * 0.9 * (0.25 + Math.min(gap / 200, 1.5) * 1.1) : 0;
    if (
      x > 0 &&
      !(k === 'beetle' && place === 1) &&
      !(k === 'drone' && (place < 6 || (RACE.droneN | 0) >= (RACE.droneMax || 2) || (lap < 2 && gap < 250))) &&
      !hf.includes(fam(k)) &&
      !(IG[k] === 'S' && !srOk)
    ) {
      w.push([k, x]);
      tot += x;
    }
  }
  if (!tot) return 'turbo';
  let x = rnd() * tot;
  for (const [k, v] of w) {
    x -= v;
    if (x <= 0) return k;
  }
  return w[w.length - 1][0];
}
// homing projectiles: a fixed, learnable final approach. HW = hammer window before impact
const PRJ = {
  ballR2: 5.2,
  drone: { fin: 3, hw: 0.9, rad: 7, coins: 5, name: 'Jäger-Drohne', col: '#3a8bff' },
  rball: { fin: 0.5, hw: 0.25, name: 'Spürkugel', col: '#ff4a3a' },
  beetle: { fin: 1, hw: 0, name: 'Spiegelkäfer' },
  hook: { fin: 0.6, hw: 0, name: 'Greifarm' },
  curse: { fin: 0.3, hw: 0, name: 'Königsfluch' }
};
// v21.2 hit levels: light .8 s, medium 1.2 s, heavy 2 s (ITEMS.md)
const DUR = { slip: 0.8, mine: 2, drone: 1.2, tumble: 1.2, ball: 1.2 };
// ---------- item models: how big each item is, how it lies in the HUD picture and what moves on it ----------
// One file from the forge (tools/forge/items.py) holds everything and it is there before the race starts, so nothing
// streams in later and no shader is built in the middle of a race. Every model is about one metre big; hand / rear /
// world = size in the raised hand, hanging behind the vehicle and out on the track (up = height of its middle above the
// road).
const ITEM_PARTS = {}; // part name -> {geometry, matrix, material}, filled by shelveItems()
const itemM = forgeMat({ env: 0.9, rim: 0.5 });
// single things / instanced ones (boxes, gems): one material must not serve both
const itemMany = forgeMat({ env: 0.9, rim: 0.5 });
const itemPart = (name, parent) => partOf(ITEM_PARTS[name], parent);
// a part that turns around the point (x,y,z)
function itemJoint(name, parent, x, y, z) {
  const joint = new T.Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  itemPart(name, joint);
  return joint;
}

const LOOK = {
  turbo: { part: 'turbo', world: 1.05, pic: [0.25, -0.45, -0.6] },
  hammer: { part: 'hammer', hand: 0.95, pic: [0.15, -0.55, -0.5] },
  comet: { part: 'rakete', hand: 0.8, world: 3.9, pic: [0.55, -0.85, 0.25] },
  oil: { part: 'flasche', rear: 0.95, world: 0.95, pic: [0.2, -0.35, -0.2] },
  mine: { part: 'bombe', rear: 0.9, world: 1.2, up: 0.53, pic: [0.2, -0.35, 0] },
  fakebox: {
    part: 'falsch_rahmen',
    rear: 0.62,
    world: 0.98,
    up: 1.3,
    pic: [0.3, -0.5, 0],
    moving(body) {
      itemPart('falsch_stern', body);
      body.add(new T.Mesh(boxG, fakeGlass));
    }
  },
  double: { part: 'doppel', hand: 0.75, pic: [0.15, -0.2, 0] },
  weather: { part: 'wetter', hand: 0.75, pic: [0.15, -0.35, 0] },
  curse: { part: 'krone', hand: 0.7, world: 1.35, pic: [0.5, 0, 0] },
  // four rotors, neighbours turn against each other
  drone: {
    part: 'drohne',
    hand: 0.72,
    world: 1.6,
    pic: [0.45, -0.55, 0],
    moving(body) {
      const rotors = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1]
      ].map(([x, z]) => itemJoint('drohne_rotor', body, x * 0.36, 0.115, z * 0.36));
      return t =>
        rotors.forEach((o, k) => {
          o.rotation.y = t * (k % 2 ? 34 : -34);
        });
    }
  },
  // two crystal wings over the mirror shell
  beetle: {
    part: 'kaefer',
    hand: 0.72,
    world: 1.35,
    pic: [0.5, -0.6, 0],
    moving(body) {
      const wings = [1, -1].map(s => {
        const o = itemJoint('kaefer_fluegel', body, s * 0.05, 0.3, -0.02);
        o.scale.x = s;
        return o;
      });
      return t =>
        wings.forEach((o, k) => {
          o.rotation.z = (k ? -1 : 1) * (0.45 + Math.sin(t * 58) * 0.5);
        });
    }
  },
  // the ring circles the ball the other way round
  gball: {
    part: 'ringkugel',
    hand: 0.72,
    world: 1.7,
    pic: [0.35, -0.3, 0.2],
    moving(body) {
      const ring = itemJoint('ringkugel_ring', body, 0, 0, 0);
      return t => {
        ring.rotation.set(0.32 + Math.sin(t * 4) * 0.1, t * 5, 0.3, 'XZY');
      };
    }
  },
  // it keeps an eye on its target and only rolls a little
  rball: {
    part: 'spuerkugel',
    hand: 0.72,
    world: 1.7,
    pic: [0.2, -0.55, 0],
    moving(body) {
      return t => {
        body.rotation.z = Math.sin(t * 9) * 0.22;
      };
    }
  },
  // three fingers; the second value is how far they are open (0..1)
  hook: {
    part: 'greifarm',
    rear: 0.95,
    world: 1.3,
    pic: [0.5, -0.8, 0],
    moving(body) {
      const fingers = [0, 1, 2].map(k => {
        const side = new T.Group();
        const joint = new T.Group();
        side.rotation.z = (k * Math.PI * 2) / 3;
        joint.position.set(0, 0.2, 0.06);
        side.add(joint);
        body.add(side);
        itemPart('greif_finger', joint).position.sub(joint.position);
        return joint;
      });
      return (t, open = 0.5) =>
        fingers.forEach(o => {
          o.rotation.x = 0.32 - open * 0.85;
        });
    }
  }
};
LOOK.turbo3 = LOOK.turbo;

// a complete item of the wanted size; userData.move(t,open) turns its moving parts
function itemModel(key, use = 'world', s = 1) {
  const L = LOOK[key];
  const g = new T.Group();
  const body = new T.Group();
  g.add(body);
  itemPart(L.part, body);
  body.scale.setScalar((L[use] ?? 1) * s);
  if (use === 'world') body.position.y = L.up || 0;
  g.userData.move = L.moving?.(body);
  return g;
}
const itemMove = (o, t, open) => o.userData.move?.(t, open);
// the rocket a racer turns into (its flame: rocketTick in items/worn.js)
function rocketModel() {
  const g = new T.Group();
  const m = itemModel('comet');
  m.position.y = 1.25;
  g.add(m);
  g.userData.move = t => {
    m.rotation.z = Math.sin(t * 3) * 0.14;
  };
  return g;
}

// what is thrown on the road: bomb, fake box or the oil flask, which breaks when it lands and leaves the puddle
function trapModel(type) {
  const g = new T.Group();
  const flying = itemModel(type);
  g.add(flying);
  S.add(g);
  if (type === 'oil') {
    const pool = new T.Group();
    itemPart('pfuetze', pool);
    pool.scale.setScalar(1.12);
    pool.visible = false;
    g.add(pool);
    g.userData.land = () => {
      flying.visible = false;
      pool.visible = true;
    };
  }
  return g;
}
// is a point near the camera and not behind it? (for things that are drawn in large numbers)
const EYE = new T.Vector3();
const inSight = (p, far) => {
  const x = p.x - cam.position.x;
  const z = p.z - cam.position.z;
  return x * x + z * z < far * far && x * EYE.x + z * EYE.z > -6;
};
// everything of the file onto the shelf, then what is drawn in large numbers
function shelveItems(gltf) {
  gltf.scene.traverse(o => {
    if (o.isMesh) ITEM_PARTS[o.name] = { ...partMesh(gltf.scene, o.name), material: itemM };
  });
  boxesBuild();
  gemsBuild();
}

const balls = [];
// ---------- item boxes: rows of crystal cubes across the road, inside a glowing star that always looks at you ----------
const BOX_O = [-9, -6, -3, 0, 3, 6, 9];
const BOX_DBL_O = [-6, 6];
const BOX_APPEAR = 1.2;
const BOX_BACK = 0.3;
// lanes of a row; of these the stacked pairs (a twin 1.55 m above, one pick-up = two items); back after .3 s, pick-up
// radius 2.3 m
const BOX_R2 = 5.2;
const ROWS = SEC.boxRows.map(r => r.i); // a track row may name its own lanes: {i, o:[...], dbl:[...]}
const boxes = [];
SEC.boxRows.forEach(({ i, o: lanes = BOX_O, dbl = BOX_DBL_O }) =>
  lanes.forEach(o => {
    const put = (up, more) => {
      const p = at(i, o, 1.3 + up + rampH(i, o));
      const m = new T.Object3D();
      m.position.copy(p);
      m.scale.setScalar(0.01);
      const b = { m, i, o, p, t: 0, ph: Math.random() * 6, ...more };
      boxes.push(b);
      return b;
    };
    const b = put(0, { dbl: dbl.includes(o) });
    if (b.dbl) put(1.55, { tw: b });
  })
);

// the glass: clear when you look straight through, a rainbow where the light only grazes it. Only front sides are
// drawn, once.
const boxG = RB(1.34, 1.34, 1.34, 0.2, 2);
function glassMat(tint) {
  const m = new T.MeshBasicMaterial({ color: tint, transparent: true, depthWrite: false });
  m.onBeforeCompile = s => {
    s.uniforms.uT = FORGE.time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGN,vGV,vGP;')
      .replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
#ifdef USE_INSTANCING
 vGN=normalMatrix*mat3(instanceMatrix)*normal;
#else
 vGN=normalMatrix*normal;
#endif
 vGV=-mvPosition.xyz;vGP=position;`
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGN,vGV,vGP;uniform float uT;')
      .replace(
        '#include <opaque_fragment>',
        `float graze=1.-clamp(dot(normalize(vGN),normalize(vGV)),0.,1.);
vec3 rainbow=.5+.5*cos(6.2832*(graze*.6+vGP.y*.32+vGP.x*.22+uT*.1+vec3(.02,.36,.62)));
outgoingLight=mix(rainbow,vec3(1.),graze*graze*.5)*diffuseColor.rgb*1.15;diffuseColor.a=.42+.4*graze*graze;
#include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'boxglass';
  return m;
}
const boxGlass = glassMat('#ffffff');
const fakeGlass = glassMat('#ff8fb8'); // the fake box: the same glass, a touch too pink

const boxI = {};
const BOX_SEE = 170;
const BOXM = { star: new T.Matrix4(), out: new T.Matrix4() };
const manyOf = (geometry, material, n) => {
  const q = new T.InstancedMesh(geometry, material, n);
  q.frustumCulled = false;
  q.instanceMatrix.setUsage(T.DynamicDrawUsage);
  S.add(q);
  return q;
};
function boxesBuild() {
  boxI.frame = manyOf(ITEM_PARTS.box_rahmen.geometry, itemMany, boxes.length);
  boxI.star = manyOf(ITEM_PARTS.box_stern.geometry, itemMany, boxes.length);
  boxI.glass = manyOf(boxG, boxGlass, boxes.length);
  boxI.glass.renderOrder = 3;
}
// each frame: pop up or shrink away, float, sparkle; only boxes near the camera and in front of it are handed to the
// graphics chip
function boxTick(dt, t) {
  if (!boxI.glass) return;
  const open = (RACE.go && RACE.t >= BOX_APPEAR) || RACE.wait || !RACE.go;
  const { star, out } = BOXM;
  let n = 0;
  for (const b of boxes) {
    const on = open && b.t <= 0;
    const m = b.m;
    const s = m.scale.x;
    m.scale.setScalar(s + ((on ? 1 : 0.01) - s) * Math.min(1, dt * (on ? 9 : 24)));
    if (m.scale.x < 0.02 || !inSight(b.p, BOX_SEE)) continue;
    m.rotation.set(Math.sin(t * 0.7 + b.ph) * 0.12, t * 0.55 + b.ph, Math.cos(t * 0.6 + b.ph) * 0.1);
    m.position.y = b.p.y + Math.sin(t * 1.6 + b.ph) * 0.14;
    m.updateMatrix();
    boxI.glass.setMatrixAt(n, m.matrix);
    boxI.frame.setMatrixAt(n, out.multiplyMatrices(m.matrix, ITEM_PARTS.box_rahmen.matrix));
    star.makeRotationY(Math.atan2(cam.position.x - b.p.x, cam.position.z - b.p.z) - m.rotation.y);
    boxI.star.setMatrixAt(n, out.multiplyMatrices(m.matrix, star).multiply(ITEM_PARTS.box_stern.matrix));
    n++;
    if (on && dice() < dt * 0.9 && inView(b.p, 60)) twinkleFx(b.p, 1.4);
  }
  for (const k in boxI) {
    boxI[k].count = n;
    boxI[k].instanceMatrix.needsUpdate = true;
  }
}

// whoever touches a box first gets it (in a new order every time); those who already carry something pass through, but
// the box is gone
const boxOrder = Object.keys(RIDERS).map((_, i) => i);
function boxesStep(dt) {
  for (let k = boxOrder.length - 1; k > 0; k--) {
    const j = (Math.random() * (k + 1)) | 0;
    [boxOrder[k], boxOrder[j]] = [boxOrder[j], boxOrder[k]];
  }
  for (const b of boxes) {
    if (b.t > 0) {
      b.t -= dt;
      continue;
    }
    if (RACE.t < BOX_APPEAR || b.tw) continue;
    for (const k of boxOrder) {
      const r = racers[k];
      const far = dist2(r, b.p);
      if (r.fin || far >= BOX_R2 || r.y >= 2.8 || r === b.who) continue; // the last one has to leave first
      boxTaken(b, r);
      break;
    }
    if (b.who && dist2(b.who, b.p) >= BOX_R2 * 1.6) b.who = null;
  }
}
function boxTaken(b, r) {
  b.t = BOX_BACK;
  b.who = r;
  if (b.dbl) boxes.find(q => q.tw === b).t = BOX_BACK;
  if (r.item2 || r.roll > 0) {
    if (r.me) {
      flash('Box weggeschnappt!', '#ffe9a8');
      sfx('pop');
    }
  } else {
    if (r.place === 1 && NOUSE1.includes(r.item)) {
      r.item = null;
      r.icount = 0;
      if (r.me) {
        hudItem();
        flash('Item weggeworfen: neue Chance', '#ffe9a8');
      }
    }
    giveItem(r, b.dbl);
  }
  const near = dist2(r, st);
  if (near < 1200) boxFx(b.p);
  if (r.me) buzz('item');
  else if (near < 300) sfx('tick');
}
// ---------- one skeleton solver for all twelve riders ----------
// Every rider model has the same bones (Hips, Spine02, Spine01, Spine, neck, Head, shoulders, arms, legs). There are no
// baked clips: each frame characters/driver_pose.js asks for turns and for hand and foot spots, and this file works out
// the bones (two-bone IK for arms and legs).
// Everything is counted in the space of the SEAT: origin = hip, +z forward, +x = the rider's left, metres. A bone keeps
// its rest data and one extra rotation D ("how far it is turned away from the rest pose, seen from the seat"); from D
// follow its own rotation and the places of its children. So a pose costs a few dozen multiplications, no matrix of the
// scene is touched and nothing is allocated.
const RIG = (() => {
  const vec = () => new T.Vector3();
  const quat = () => new T.Quaternion();
  const q1 = quat();
  const e1 = new T.Euler(0, 0, 0, 'YXZ');
  const v1 = vec();
  const v2 = vec();
  const v3_ = vec();
  const dir = vec();
  const elbow = vec();
  const reach = vec();

  // hangs a loaded rider model into a group whose origin is his hip and reads the rest pose
  function make(scene, scale = 1) {
    const group = new T.Group();
    const bones = {};
    group.add(scene);
    group.scale.setScalar(scale);
    group.updateWorldMatrix(true, true);
    const hip = scene.getObjectByName('Hips').getWorldPosition(vec());
    group.position.copy(hip).negate();
    group.updateWorldMatrix(true, true);
    scene.traverse(o => {
      if (!o.isBone) return;
      const up = bones[o.parent.name];
      // P0 = rest rotation of the parent, R0 = own rest rotation, X0 = rest place, D = extra turn now, X = place now
      bones[o.name] = {
        bone: o,
        up,
        P0: up ? up.R0 : o.parent.getWorldQuaternion(quat()),
        R0: o.getWorldQuaternion(quat()),
        X0: o.getWorldPosition(vec()),
        D: quat(),
        X: o.getWorldPosition(vec())
      };
    });
    group.removeFromParent();
    return { group, bones };
  }

  const STILL = quat();
  // write D into the bone: own rotation = (parent now)^-1 x (bone now)
  function write(b) {
    q1.copy(b.up ? b.up.D : STILL)
      .multiply(b.P0)
      .invert();
    b.bone.quaternion.copy(q1.multiply(b.D).multiply(b.R0));
  }
  function place(b) {
    if (b.up) b.X.copy(b.X0).sub(b.up.X0).applyQuaternion(b.up.D).add(b.up.X);
  }
  // turn a bone by angles about the seat axes, on top of what it inherits
  function turn(b, x, y, z) {
    place(b);
    b.D.setFromEuler(e1.set(x, y, z));
    if (b.up) b.D.multiply(b.up.D);
    write(b);
  }
  // the shortest turn that moves the line from bone b to its child c onto the direction "to"
  function point(b, c, to) {
    v1.copy(c.X0).sub(b.X0).applyQuaternion(b.up.D).normalize();
    b.D.setFromUnitVectors(v1, to).multiply(b.up.D);
    write(b);
  }
  // two-bone limb: a (shoulder, hip) > b (elbow, knee) > c (hand, foot) reaches "spot"; the middle joint bends towards
  // "pole"
  function limb(a, b, c, spot, pole) {
    place(a);
    const l1 = v1.copy(b.X0).distanceTo(a.X0);
    const l2 = v1.copy(c.X0).distanceTo(b.X0);
    dir.copy(spot).sub(a.X);
    const d = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(l1 + l2 - 1e-4, dir.length()));
    dir.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const side = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    // the part of the pole that stands square to the limb
    v2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    elbow.copy(a.X).addScaledVector(dir, along).addScaledVector(v2, side);
    reach.copy(a.X).addScaledVector(dir, d);
    point(a, b, v3_.copy(elbow).sub(a.X).normalize());
    b.X.copy(elbow);
    point(b, c, v3_.copy(reach).sub(elbow).normalize());
    c.X.copy(reach);
  }
  // keep a foot or hand level: its turn is given directly, whatever the limb does
  function level(b, x, y = 0, z = 0) {
    b.D.setFromEuler(e1.set(x, y, z));
    write(b);
  }
  return { make, turn, limb, level };
})();
// ---------- living faces: events of the race -> expression -> face morphs (25 per rider, same names on all twelve) ----------
// Events are read from fields of the racer (no hooks in other files): r.react (flinch = hit, cheer = hit someone),
// r.boost, r.place (overtake), r.item (pick-up), r.fin. Priority: finish > hit > turbo > joy/grin > blink.
const EXPRESSIONS = (() => {
  // both sides of the face at once: Blink -> Blink_L and Blink_R; Brow_In = inner end, Brow_Out = outer end
  const both = o => {
    const m = {};
    for (const k in o) {
      const [a, b] = k.split('/');
      if (a === 'Jaw') m.Jaw_Open = o[k];
      else for (const s of ['L', 'R']) m[a + '_' + s + (b ? '_' + b : '')] = o[k];
    }
    return m;
  };
  const calm = { 'Brow/Inner_Down': 0.2 };
  const scanned = {
    neutral: both(calm),
    blink: both({ Blink: 1 }),
    lookA: { ...both(calm), Eye_L_In: 0.9, Eye_R_Out: 0.9 },
    lookB: { ...both(calm), Eye_L_Out: 0.9, Eye_R_In: 0.9 },
    joy: both({ 'Mouth/Smile': 0.8, 'Cheek/Raise': 0.6, 'Brow/Inner_Up': 0.3, Jaw: 0.12 }),
    grin: both({ 'Mouth/Smile': 1, 'Cheek/Raise': 0.9, Jaw: 0.3, Blink: 0.15 }),
    squint: both({ Blink: 0.5, 'Brow/Inner_Down': 0.8, 'Brow/Outer_Down': 0.3, 'Mouth/Smile': 0.25 }),
    angry: both({ 'Brow/Inner_Down': 1, 'Brow/Outer_Down': 0.5, 'Mouth/Frown': 1, Blink: 0.3, Jaw: 0.25 }),
    cheer: both({ Jaw: 0.75, 'Mouth/Smile': 1, 'Cheek/Raise': 1, Blink: 0.55, 'Brow/Outer_Up': 0.5 }),
    frown: both({ 'Brow/Inner_Up': 1, 'Mouth/Frown': 1, Blink: 0.25 })
  };
  // the ten modelled riders have bigger eyes and mouths: they keep their eyes open when they cheer
  const toy = {
    ...scanned,
    neutral: both({ 'Mouth/Smile': 0.25 }),
    lookA: { ...both({ 'Mouth/Smile': 0.25 }), Eye_L_In: 0.8, Eye_R_Out: 0.8 },
    lookB: { ...both({ 'Mouth/Smile': 0.25 }), Eye_L_Out: 0.8, Eye_R_In: 0.8 },
    joy: both({ 'Mouth/Smile': 0.9, 'Cheek/Raise': 0.35, Jaw: 0.35, 'Brow/Inner_Up': 0.3 }),
    grin: both({ 'Mouth/Smile': 1, 'Cheek/Raise': 0.5, Jaw: 0.15, Blink: 0.15 }),
    squint: both({ Blink: 0.3, 'Brow/Inner_Down': 0.8, 'Mouth/Smile': 0.4 }),
    angry: both({ 'Brow/Inner_Down': 1, 'Brow/Outer_Up': 0.3, 'Mouth/Frown': 1, Blink: 0.15, Jaw: 0.3 }),
    cheer: both({ Jaw: 0.95, 'Mouth/Smile': 1, 'Cheek/Raise': 0.35, 'Brow/Outer_Up': 0.6, 'Brow/Inner_Up': 0.5 }),
    frown: both({ 'Brow/Inner_Up': 1, 'Mouth/Frown': 1, Blink: 0.2, 'Eye/Down': 0.4 })
  };
  return { scanned, toy };
})();
const MORPHS = [
  ...new Set(Object.values(EXPRESSIONS.toy).concat(Object.values(EXPRESSIONS.scanned)).flatMap(Object.keys))
];

const faceState = () => ({
  ex: 'neutral',
  sp: 10,
  hold: 0,
  pri: 0,
  bl: 2 + Math.random() * 3,
  rc: null,
  gz: 0,
  pl: 0,
  it: null,
  fin: false,
  now: {}
});
function faceSet(f, e, hold, pri, sp = 10) {
  if (f.hold > 0 && pri < f.pri) return;
  f.pri = pri;
  f.hold = hold;
  if (e !== f.ex) {
    f.ex = e;
    f.sp = sp;
  }
}
// what he feels right now; d = springs of vehicles/motion.js (d.hd = where he looks, + = left)
function faceTick(f, d, r, dt) {
  const go = RACE.go;
  f.hold -= dt;
  if (r.react && r.react !== f.rc) {
    f.rc = r.react;
    const hit = r.react.k === 'flinch';
    faceSet(f, hit ? 'angry' : 'joy', hit ? 1.3 : 1, hit ? 4 : 2);
  }
  if (r.boost > 0) faceSet(f, 'squint', 0.15, 3, 14);
  if (r.item && !f.it && go) faceSet(f, 'joy', 0.7, 2);
  f.it = r.item;
  if (go && !r.fin && f.pl && r.place < f.pl) faceSet(f, 'grin', 1.1, 2);
  f.pl = go ? r.place : 0;
  if (r.fin && !f.fin) faceSet(f, r.place === 1 ? 'cheer' : r.place < 4 ? 'grin' : 'frown', 4.5, 5, 7);
  f.fin = r.fin;
  if (f.hold > 0) return;
  f.pri = 0;
  f.bl -= dt;
  if (f.bl < 0) {
    f.bl = 2.2 + Math.random() * 3.8;
    faceSet(f, 'blink', 0.1, 1, 16);
    return;
  }
  const a = Math.abs(d.hd);
  f.gz = a > 0.5 ? Math.sign(d.hd) : a < 0.25 ? 0 : f.gz;
  const look = f.gz > 0 ? 'lookB' : f.gz < 0 ? 'lookA' : 'neutral';
  if (look !== f.ex) faceSet(f, look, 0, 0, 6);
}
// the shown face glides towards the expression
function faceShow(f, rider, dt) {
  const want = (rider.toy ? EXPRESSIONS.toy : EXPRESSIONS.scanned)[f.ex];
  const k = Math.min(1, dt * f.sp);
  const now = f.now;
  for (const n of MORPHS) {
    const was = now[n] || 0;
    const to = want[n] || 0;
    const v = Math.abs(to - was) < 0.002 ? to : was + (to - was) * k;
    if (v === was && f.shown === rider) continue;
    now[n] = v;
    for (const o of rider.faces) {
      const i = o.morphTargetDictionary[n];
      if (i !== undefined) o.morphTargetInfluences[i] = v;
    }
  }
  f.shown = rider;
}
// ---------- things that hang on a rider and swing: ears, tails, scarves, wings, feelers, fins ----------
// The models call these bones X_<kind><number or side>. Each one is a small pendulum: it is pushed back by the wind and
// by accelerating, outwards in a bend, up and down by the suspension; the kind says how stiff it is and whether it
// flutters or flaps by itself.
//   [stiffness, damping, wind (rad at full speed), push, flutter (rad), flutter speed (1/s)]
const SWING = {
  Ohr: [210, 15, -0.16, 0.5, 0.03, 13],
  Fuehler: [150, 8, -0.3, 0.9, 0.05, 9],
  Antenne: [240, 7, -0.12, 0.8, 0.03, 17],
  Feder: [130, 10, -0.35, 0.8, 0.05, 11],
  Knospe: [150, 11, -0.12, 0.6, 0.03, 5],
  Flosse: [190, 13, -0.18, 0.5, 0.05, 8],
  Schweif: [60, 8, 0.1, 1, 0.13, 2.6],
  Schal: [70, 8, 0.55, 1.2, 0.2, 12],
  Arm: [90, 9, -0.2, 0.9, 0.09, 3.4],
  Fluegel: [90, 9, 0, 0.35, 0, 0]
};
function swingRig(bones) {
  return Object.keys(bones)
    .filter(n => n.startsWith('X_'))
    .map((n, i) => {
      const kind = /^X_([A-Za-z]+?)(?=\d|_|$)/.exec(n)[1];
      const side = n.endsWith('_L') ? 1 : n.endsWith('_R') ? -1 : 0;
      return {
        b: bones[n],
        k: SWING[kind],
        wing: kind === 'Fluegel',
        side,
        ph: i * 1.3 + side,
        x: 0,
        z: 0,
        vx: 0,
        vz: 0
      };
    });
}
// push = {back: acceleration (m/s²), side: sideways force (m/s²), up: spring speed (m/s)}; fast = 0..1
function swingTick(list, push, fast, dt, t) {
  const h = Math.min(dt, 0.033);
  const back = Math.max(-14, Math.min(14, push.back)) * 0.013;
  const side = Math.max(-24, Math.min(24, push.side)) * 0.011;
  for (const s of list) {
    const [stiff, damp, wind, gain, amp, hz] = s.k;
    const a = amp * (0.35 + 0.65 * fast);
    const tx = wind * fast - back * gain + push.up * 0.1 * gain + Math.sin(t * hz + s.ph) * a * 0.6;
    const tz = -side * gain + Math.cos(t * hz * 0.77 + s.ph) * a;
    s.vx += ((tx - s.x) * stiff - s.vx * damp) * h;
    s.vz += ((tz - s.z) * stiff - s.vz * damp) * h;
    s.x += s.vx * h;
    s.z += s.vz * h;
    // wings beat about the upright axis, faster with speed
    RIG.turn(s.b, s.x, s.wing ? (Math.sin(t * (6 + 9 * fast)) * (0.1 + 0.16 * fast) + 0.08) * s.side : 0, s.z);
  }
}
// ---------- what a rider does with his body: hands on the wheel or handlebar, leaning, looking, cheering, ducking,
// holding an item ----------
// Works on the skeleton of characters/rig.js; the numbers come from the racer (game state) and the springs of
// vehicles/motion.js.
const HAND = {
  L: new T.Vector3(),
  R: new T.Vector3(),
  foot: new T.Vector3(),
  pole: new T.Vector3(),
  q: new T.Quaternion(),
  spot: new T.Vector3()
};
const GRIP = (84 * Math.PI) / 180; // hands at "quarter to three" on a steering wheel

// where a hand (side +1 = left, -1 = right) holds the wheel or handlebar, in the space of the vehicle body
function gripSpot(mount, side, steer, out) {
  const L = mount.lenk;
  const [cx, cy, cz] = L.c;
  if (L.art === 'stange') {
    const a = steer * 0.42;
    return out.set(cx + side * L.R * Math.cos(a), cy, cz - side * L.R * Math.sin(a));
  }
  const a = GRIP * side + steer * 1.5;
  const t = (L.neig * Math.PI) / 180;
  const up = Math.cos(a) * L.R;
  return out.set(cx + Math.sin(a) * L.R, cy + up * Math.cos(t), cz + up * Math.sin(t));
}
// the steering wheel or handlebar itself
function steerTurn(pivot, mount, steer) {
  if (mount.lenk.art === 'stange') pivot.rotation.y = steer * 0.42;
  else pivot.children[0].rotation.z = steer * 1.5;
}

// m = model of the racer (racers/assemble.js), d = springs, f = face state
function driverPose(r, m, d, f, dt, t) {
  const B = m.rider.bones;
  const seat = m.seat;
  const q = r.react;
  const kart = m.kart;
  const steer = Math.max(-1, Math.min(1, d.st / d.mx));
  const fast = Math.min(1, Math.abs(r.spd) / MAX);
  const cheer = q && q.k === 'cheer' && q.t > 0 ? Math.sin(Math.min(1, 1 - q.t / 0.9) * Math.PI) : 0;
  const duck = q && q.k !== 'cheer' && q.t > 0 ? Math.min(1, q.t / 0.5) : 0;
  const win = r.fin && f.ex === 'cheer' && f.hold > 0 ? Math.min(1, f.hold * 2) : 0;
  const sad = r.fin && f.ex === 'frown' && f.hold > 0 ? Math.min(1, f.hold * 2) : 0;
  const stunt = r.trickT > 0 ? Math.sin(Math.min(1, r.trickT / 0.42) * Math.PI) : 0;
  const strike = r.ham >= 0 ? Math.min(1, r.ham / 0.18) : -1;
  d.boost += ((r.boost > 0 ? 1 : 0) - d.boost) * Math.min(1, dt * 8);
  // item: raised beside the head while he has it, one swing of the arm when it is gone
  if (d.item && !r.item && RACE.go) d.swing = 0.45;
  d.item = r.item;
  if (d.swing > 0) d.swing -= dt;
  const holding = m.holding && !duck ? 1 : 0;
  const swing = d.swing > 0 ? 1 - d.swing / 0.45 : 0;
  d.raise += (holding - d.raise) * Math.min(1, dt * 9);

  // seat: nods with the throttle, turns a little with the wheel, bounces with joy; the lean itself comes from the spine
  seat.position.y = m.mount.sitz[1] + Math.abs(Math.sin(t * 9)) * 0.05 * win;
  seat.rotation.set(d.nod, -d.st * 0.18, d.sway + Math.sin(t * 9) * 0.05 * win);
  const lean = d.ln * (kart ? 1.3 : 0.9) + Math.sin(t * 2.3 + r.id) * 0.01 * fast;
  const nod = 0.1 - 0.2 * d.boost - 0.12 * win + 0.1 * duck + 0.16 * sad + (kart ? 0 : 0.1 + 0.12 * fast);
  for (const [n, k] of driverPose.spine) RIG.turn(B[n], nod * k, -steer * 0.12 * k, -lean * k);
  // head: looks along the bend and stays upright while the body leans; shakes sadly after a bad finish, breathes while
  // standing
  const hx = 0.04 * d.boost - 0.18 * win + Math.sin(t * 2.6 + r.id * 1.7) * 0.02 * (1 - fast);
  const hy = d.hd * 0.5 + d.st * 0.18 + Math.sin(t * 8) * 0.35 * sad;
  const hz = d.ln * 0.8;
  RIG.turn(B.neck, hx * 0.35 - nod * 0.25, hy * 0.4, hz * 0.4);
  RIG.turn(B.Head, hx * 0.65 - nod * 0.45, hy * 0.6, hz * 0.6);

  // hands: on the grips, or up (cheer), pulled in (hit), one swing (item gone), item held up beside the head
  HAND.q.copy(seat.quaternion).invert();
  const up = Math.max(cheer * 0.85, win, stunt * 0.95);
  const A = m.rider.arm;
  for (const side of [1, -1]) {
    const p = gripSpot(m.mount, side, steer, side > 0 ? HAND.L : HAND.R)
      .sub(seat.position)
      .applyQuaternion(HAND.q);
    if (up > 0)
      p.lerp(
        HAND.spot.set(
          side * (A.x + A.len * (m.rider.toy ? 0.55 : 0.3)),
          A.y + A.len * (m.rider.toy ? 0.7 : 0.86) + Math.sin(t * 17 + side) * 0.04 * up,
          A.z + (m.rider.toy ? 0.16 : 0.06)
        ),
        Math.min(1, up)
      );
    if (side < 0 && d.raise > 0.01)
      p.lerp(HAND.spot.set(-A.x - A.len * 0.34, A.y + A.len * 0.52, A.z + A.len * 0.32), d.raise);
    if (side < 0 && swing > 0)
      p.lerp(HAND.spot.set(-0.08, A.y + 0.02, A.z + A.len * 0.95), Math.sin(swing * Math.PI) * 0.95);
    if (side < 0 && strike >= 0)
      // hammer: from behind the head down to the front
      p.set(-A.x * (1 - 0.6 * strike), A.y + A.len * (0.7 - 0.95 * strike), A.z + A.len * (-0.1 + 0.95 * strike));
    if (duck > 0) p.lerp(HAND.spot.set(side * 0.16, A.y - 0.05, A.z + 0.24), duck * 0.8);
    RIG.turn(side > 0 ? B.LeftShoulder : B.RightShoulder, 0, 0, side * (up * 0.35 + (side < 0 ? d.raise * 0.22 : 0)));
    HAND.pole.set(side * 0.7, -0.55, -0.25);
    if (side > 0) RIG.limb(B.LeftArm, B.LeftForeArm, B.LeftHand, p, HAND.pole);
    else RIG.limb(B.RightArm, B.RightForeArm, B.RightHand, p, HAND.pole);
  }
  m.hold.position.copy(HAND.R);

  // feet: on the pedals (right = gas) or foot rests, knees up and a bit out
  const [fx, fy, fz] = m.mount.fuss;
  const P = seat.position;
  for (const side of [1, -1]) {
    HAND.foot.set(side * fx, fy - P.y - (side < 0 && r.gas && kart ? 0.03 : 0), fz - P.z);
    HAND.pole.set(side * 0.25, 1, 0.3);
    const F = side > 0 ? B.LeftFoot : B.RightFoot;
    if (side > 0) RIG.limb(B.LeftUpLeg, B.LeftLeg, F, HAND.foot, HAND.pole);
    else RIG.limb(B.RightUpLeg, B.RightLeg, F, HAND.foot, HAND.pole);
    RIG.level(F, m.rider.toe);
  }
  steerTurn(m.steer, m.mount, steer);
}
driverPose.spine = [
  ['Spine02', 0.3],
  ['Spine01', 0.35],
  ['Spine', 0.35]
];
// ---------- how a vehicle moves on its wheels: drawing only, the driving itself never waits for it ----------
// One set of springs per racer: suspension (up/down), pitch, roll, the rider's lean and his look. motionTick turns them
// into the position of the body and of the four (or two) wheels; characters/driver_pose.js uses the same numbers for
// the rider. All values: OPT in config/fahrwerte.js.
const motionState = () => ({
  front: 0,
  rear: 0,
  st: 0,
  mx: 0.6,
  sus: 0,
  sv: 0,
  pl: 0,
  pv: 0,
  acc: 0,
  pit: 0,
  pv2: 0,
  rol: 0,
  rv: 0,
  ln: 0,
  lv: 0,
  hd: 0,
  kb: 0,
  kicked: false,
  nod: 0,
  sway: 0,
  boost: 0,
  raise: 0,
  swing: 0,
  item: null
});

// start trick: how hard the engine is being revved before the start (0..1), only the player shows it
const revving = r => (r.me && !RACE.go && RACE.charge ? Math.min(1, (RACE.gasAt - RACE.cd) / 1.2) : 0);

function motionTick(r, m, d, dt, t) {
  const kart = m.kart;
  const rev = revving(r);
  const [fa, ra] = m.mount.achsen;
  // wheels: roll by distance / radius; in a drift the front wheels point where the vehicle is going (counter-steer you
  // can see)
  const roll = (r.stun > 0 ? r.spd * 0.4 : r.spd) * dt;
  const TAU = Math.PI * 2;
  d.front = (d.front + roll / fa[1]) % TAU;
  d.rear = (d.rear + roll / ra[1]) % TAU;
  d.mx = kart ? 0.6 : 0.2;
  const slip = wrap(r.vh - r.h) - (r.vyw || 0);
  const steer = Math.max(-d.mx, Math.min(d.mx, slip * 0.95 + r.steer * (kart ? OPT.radLenk : OPT.radLenkBike)));
  d.st += (steer - d.st) * Math.min(1, dt * 9);
  if (dt > 0) {
    const h = Math.min(dt, 0.05);
    // suspension: a landing pushes the body down onto the wheels, in the air the wheels hang a little
    if (r.land > d.pl + 0.01) d.sv += 1.1 + Math.min(1.6, ((r.landK || 0.05) - 0.05) * 16);
    d.pl = r.land > 0 ? r.land : 0;
    d.sv += (-(d.sus - (r.air ? -0.035 : 0)) * 230 - d.sv * 13) * dt;
    d.sus = Math.max(-0.05, Math.min(0.11, d.sus + d.sv * dt));
    // pitch: squats on the throttle, dips its nose when braking, lifts it at the start of a turbo
    d.acc = (r.spd - d.pv) / dt;
    d.pv = r.spd;
    if (r.boostEdge && !d.kicked) d.pv2 += OPT.turboNicken;
    d.kicked = r.boostEdge;
    const pitch =
      Math.max(-0.07, Math.min(0.07, d.acc * OPT.nickAcc + (r.boost > 0 ? 0.02 : 0))) +
      rev * (0.05 + Math.sin(t * 60) * 0.008) +
      (r.air ? Math.max(-0.12, Math.min(0.1, -r.vy * 0.012)) : 0);
    d.pv2 += ((pitch - d.pit) * 110 - d.pv2 * 15) * h;
    d.pit += d.pv2 * h;
    // roll: karts lean outwards with the sideways force and swing back through the middle in a quick slalom (bikes lean
    // as a whole, render/racer_frame.js)
    const out =
      kart && r.ground
        ? Math.max(-OPT.rollMax, Math.min(OPT.rollMax, r.spd * r.yr * OPT.rollKurve + r.dDir * OPT.rollDrift))
        : 0;
    d.rv += ((out - d.rol) * 150 - d.rv * OPT.rollDaempf) * h;
    d.rol += d.rv * h;
    // rider: leans into the bend a touch late and swings back once; looks into the next bend and at a rival right
    // beside him
    const lean = Math.max(
      -OPT.fahrerMax,
      Math.min(OPT.fahrerMax, r.yr * OPT.fahrerKurve + r.steer * OPT.fahrerLenk + r.dDir * OPT.fahrerDrift)
    );
    d.lv += ((lean - d.ln) * OPT.fahrerFeder - d.lv * OPT.fahrerDaempf) * h;
    d.ln += d.lv * h;
    d.hd +=
      (Math.max(-1, Math.min(1, wrap(yawAt(r.idx + 18) - r.vh) * OPT.kopfKurve + lookAside(r))) - d.hd) *
      Math.min(1, dt * 5);
    d.kb += ((r.kick > 0 ? 1 : 0) - d.kb) * Math.min(1, dt * 14);
  }
  // road surface: a fine tremble (grass > stone > asphalt)
  const rough =
    r.ground && !r.air
      ? (r.gk > 0.3 ? OPT.vibGras : r.y > 0.4 || TUN[r.idx] ? OPT.vibStein : OPT.vibAsphalt) *
        Math.min(1, r.spd / MAX) *
        (Math.sin(t * 41 + r.id) * 0.6 + Math.sin(t * 67.3 + r.id * 3) * 0.4)
      : 0;
  m.body.position.y = -(d.sus + rough);
  m.body.rotation.set(-d.pit, 0, d.rol);
  // rider in the seat: tucks in on a boost, dips on a landing, crouches and trembles while revving, reels after a hit
  d.nod =
    (r.boost > 0 ? 0.07 : 0) -
    OPT.turboSitz * d.kb +
    rev * 0.1 +
    d.sus * 0.5 +
    (r.stun > 0 ? Math.sin(t * 20) * 0.05 : 0);
  d.sway = -(r.trick && r.air ? Math.sin(t * 14) * 0.1 : 0) - rev * Math.sin(t * 31) * 0.025;
  const q = r.react;
  if (q && q.t > 0) {
    q.t -= dt;
    if (q.k === 'cheer') {
      const k = Math.sin(Math.min(1, 1 - q.t / 0.9) * Math.PI);
      d.nod -= 0.16 * k;
      d.sway -= Math.sin(t * 16) * 0.09 * k;
    } else {
      const k = Math.min(1, q.t / 0.5);
      d.nod += 0.18 * k;
      d.sway -= Math.sin(t * 42) * 0.06 * k;
    }
    if (q.t <= 0) r.react = null;
  }
  wheelsPlace(m, d);
}

// a rival beside you (within 3 m along the road) turns your head
function lookAside(r) {
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  for (const o of racers) {
    if (o === r || o.fall) continue;
    const dx = o.x - r.x;
    const dz = o.z - r.z;
    if (dx * dx + dz * dz < 20 && Math.abs(dx * fx + dz * fz) < 3) return Math.sign(dx * fz - dz * fx) * OPT.kopfGegner;
  }
  return 0;
}

// all wheels of a racer are one instanced mesh: every wheel is the unit wheel (radius 1, width 1) stretched to its axle
const WPL = {
  m: new T.Matrix4(),
  p: new T.Vector3(),
  q: new T.Quaternion(),
  s: new T.Vector3(),
  e: new T.Euler(0, 0, 0, 'YXZ')
};
function wheelsPlace(m, d) {
  let k = 0;
  for (const [x, radius, z, width, front] of m.mount.achsen) {
    for (const side of x ? [1, -1] : [1]) {
      const spin = front ? d.front : d.rear; // the wheel on the right is the same wheel turned round
      WPL.e.set(side * spin, (front ? d.st : 0) + (side < 0 ? Math.PI : 0), 0);
      WPL.m
        .compose(WPL.p.set(x * side, radius, z), WPL.q.setFromEuler(WPL.e), WPL.s.set(width, radius, radius))
        .multiply(m.wheels.userData.unit);
      m.wheels.setMatrixAt(k++, WPL.m);
    }
  }
  m.wheels.instanceMatrix.needsUpdate = true;
}
// ---------- the paint of one racer: what rider, vehicle and wheels of the same racer have in common ----------
// uFade: he turns see-through (dithered) when he drives between the camera and your own vehicle; uProt: soft light
// along the outline while he is protected against items. Modelled parts use the forge material (core/forge.js), AyVe,
// Queen Sirin and their vehicles their own textures.
// Every kind of mesh (plain, skinned, morphing, instanced) gets its own copy: three.js looks for another shader each
// time ONE material changes between the kinds, and that costs more than the copies.
const PAINT_FRAG = [
  ['#include <common>', '#include <common>\nuniform float uFade;uniform vec4 uProt;'],
  [
    '#include <map_fragment>',
    'if(uFade<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uFade)discard;\n#include <map_fragment>'
  ],
  [
    '#include <dithering_fragment>',
    'gl_FragColor.rgb+=uProt.rgb*uProt.a*pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.);\n#include <dithering_fragment>'
  ]
];
// the textured ones get the same light along the edge that the forge material has, so all twelve stand in the same
// world
const PAINT_RIM = [
  '#include <opaque_fragment>',
  '{float e=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight+=uRimC*(e*e*e*.3);}\n#include <opaque_fragment>'
];
function racerMat(m, u, rim) {
  const base = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    base.call(m, s);
    Object.assign(s.uniforms, u, { uRimC: FORGE.rim });
    for (const [a, b] of rim ? [...PAINT_FRAG, PAINT_RIM] : PAINT_FRAG)
      s.fragmentShader = s.fragmentShader.replace(a, b);
    if (rim) s.fragmentShader = 'uniform vec3 uRimC;\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => key + '|racer';
  return m;
}
// clone() leaves the shader changes of a material behind
function copyMat(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}
function racerPaint() {
  const u = { uFade: { value: 1 }, uProt: { value: new T.Vector4(0.62, 0.95, 1, 0) } };
  const made = new Map();
  // own = the material the model file came with; it is kept on the mesh, because riders and vehicles change hands in
  // the garage
  const paint = o => {
    const own = o.userData.own || (o.userData.own = o.material);
    const forged = !!o.geometry.attributes._mat;
    const kind = (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '') + (o.morphTargetInfluences ? 'm' : '');
    const key = kind + (forged ? '' : own.uuid);
    if (!made.has(key)) made.set(key, racerMat(forged ? forgeMat() : copyMat(own), u, !forged));
    o.material = made.get(key);
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false;
    depthKind(o);
  };
  return { u, paint };
}
// ---------- one racer = rider + vehicle + wheels, put together from the parts shelf ----------
// K (place on the track, heading) > B (height in a jump, banked road, leaning bike, stunt spin) > body (springs) > seat
// (hip of the rider) > wheels (stay on the road)
// Near racers show the fine models with a moving face, a turning steering wheel and full wheels; far ones a light
// version of the same parts.
const node = (parent, order) => {
  const g = new T.Group();
  if (order) g.rotation.order = order;
  if (parent) parent.add(g);
  return g;
};
// until the files are there a racer already has a size, so nothing else has to ask
const MOUNT0 = {
  sitz: [0, 0.5, -0.2],
  lenk: { art: 'rad', c: [0, 0.77, 0.17], R: 0.15, neig: 30 },
  fuss: [0.12, 0.3, 0.32],
  achsen: [
    [0.6, 0.32, 0.66, 0.27, 1],
    [0.62, 0.34, -0.68, 0.32, 0]
  ],
  auspuff: [[0, 0.42, -1.1]],
  breit: 0.76
};
function racerFrame() {
  const K = node(S, 'YXZ');
  const B = node(K);
  const body = node(B);
  const seat = node(body);
  const hold = node(seat);
  return {
    K,
    B,
    body,
    seat,
    hold,
    steer: node(body),
    paint: racerPaint(),
    d: motionState(),
    face: faceState(),
    mount: MOUNT0,
    kart: true,
    near: null,
    holding: false,
    built: false
  };
}

function assemble(r) {
  const m = r.model;
  const V = PARTS.vehicle[r.vehicle];
  const W = PARTS.wheels[r.wheels];
  const F = PARTS.rider[r.name];
  const { paint } = m.paint;
  // take off what was there before (the old rider may already sit in another seat)
  for (const o of m.own || []) o.removeFromParent();
  if (m.wheels) {
    m.wheels.removeFromParent();
    m.wheels.dispose();
  }
  m.mount = V.mount;
  m.kart = V.mount.lenk.art === 'rad';
  r.hw = V.mount.breit;
  m.seat.position.set(...V.mount.sitz);
  m.chassis = partOf(V.near, m.body);
  m.chassisFar = partOf(V.far, m.body);
  // steering wheel: its plane is the xy plane of the pivot, z towards the rider; a handlebar only turns about the
  // upright axis
  const L = V.mount.lenk;
  const pivot = node(m.steer);
  m.steer.position.set(...L.c);
  m.steer.rotation.set(m.kart ? ((L.neig - 180) * Math.PI) / 180 : 0, 0, m.kart ? Math.PI : 0, 'XYZ');
  m.bar = partOf(V.steer, pivot);
  const count = V.mount.achsen.reduce((n, a) => n + (a[0] ? 2 : 1), 0);
  m.wheels = new T.InstancedMesh(W.near.geometry, W.near.material, count);
  m.wheelSet = W;
  m.B.add(m.wheels);
  m.rider = F;
  m.seat.add(F.group);
  m.own = [m.chassis, m.chassisFar, pivot];
  for (const o of [m.chassis, m.chassisFar, m.bar, m.wheels, ...F.near, ...(F.far ? [F.far] : [])]) paint(o);
  // the shadow is always thrown by the light version (eyes and mouth of the two scanned riders throw none)
  m.casts = [m.chassisFar, m.wheels, ...(F.far ? [F.far] : F.near.filter(o => !F.faces.includes(o)))];
  for (const o of [m.chassis, m.bar, ...F.near]) o.castShadow = m.casts.includes(o);
  m.shade = true;
  m.near = null;
  detail(r, true);
  m.built = true;
  poseRacer(r, 0, 0);
}
// fine or light version
function detail(r, near) {
  const m = r.model;
  if (m.near === near) return;
  m.near = near;
  m.wheels.userData.unit = m.wheelSet[near ? 'near' : 'far'].matrix;
  showVersion(m, near);
}
function showVersion(m, near) {
  const F = m.rider;
  m.chassis.visible = m.bar.visible = near;
  m.chassisFar.visible = !near;
  for (const o of F.near) o.visible = near || !F.far;
  if (F.far) F.far.visible = !near;
  m.wheels.geometry = m.wheelSet[near ? 'near' : 'far'].geometry;
}
// while the shadow map is drawn everybody wears the light version: the same outline with a third of the triangles
{
  const map = R.shadowMap;
  const draw = map.render;
  const wear = near => {
    for (const r of racers) {
      const m = r.model;
      if (m.near && m.K.visible) showVersion(m, near);
    }
  };
  map.render = (lights, ...rest) => {
    if (!lights.length || !(map.autoUpdate || map.needsUpdate)) return;
    wear(false);
    draw.call(map, lights, ...rest);
    wear(true);
  };
}

// ---------- choosing in the garage ----------
// the player takes a rider: whoever had him before gets the player's old one, with the vehicle and wheels that belong
// to him
function chooseRider(name) {
  const j = racers.findIndex(r => r.name === name);
  if (j <= 0) return;
  const a = racers[0];
  const b = racers[j];
  const old = RIDERS[a.name];
  Object.assign(b, { name: a.name, col: old.col, vehicle: old.vehicle, wheels: old.wheels });
  a.name = name;
  a.col = RIDERS[name].col;
  dress(a);
  for (const r of [a, b]) if (partsFor(r)) assemble(r);
}
// vehicle and wheels of the player: what he has chosen himself (kept in SAVE), otherwise what belongs to his rider
function dress(r) {
  const own = RIDERS[r.name];
  r.vehicle = VEHICLES[SAVE.d.vehicle] ? SAVE.d.vehicle : own.vehicle;
  r.wheels = WHEELS[SAVE.d.wheels] ? SAVE.d.wheels : own.wheels;
}
function choosePart(kind, id) {
  const r = racers[0];
  SAVE.d[kind] = id === RIDERS[r.name][kind] ? null : id;
  dress(r);
  if (partsFor(r)) assemble(r);
}
// ---------- the twelve racers: state of the race, place on the grid, look ----------
const racers = [];
const START_O = 2.8;
const GEM = { max: 10, bonus: 1.07, loss: 3, prot: 3.5 };
function mkState(i, idx, o) {
  const h0 = yawAt(idx);
  const p = at(idx, o);
  return {
    id: i,
    x: p.x,
    z: p.z,
    y: 0,
    vy: 0,
    vh: h0,
    h: h0,
    slip: 0,
    yr: 0,
    spd: 0,
    idx,
    steer: 0,
    dDir: 0,
    dT: 0,
    dAge: 0,
    su: null,
    pick: false,
    pickT: 0,
    lvlPrev: 0,
    boost: 0,
    bMul: 1,
    bCol: '#ffb020',
    lap: 1,
    cp: false,
    lapT: 0,
    tot: 0,
    laps: [],
    go: false,
    fin: false,
    finT: 0,
    gems: 0,
    gemLost: 0,
    vox: 0,
    voz: 0,
    voh: 0,
    hitProt: 0,
    ground: true,
    prevDrift: false,
    prevPr: idx / N,
    lean: 0,
    hit: 0,
    land: 0,
    gas: false,
    boostEdge: false,
    item: null,
    roll: 0,
    rollItem: null,
    stun: 0,
    stunType: '',
    recover: 0,
    ws: 0,
    wsCd: 0,
    gp: 0,
    vyw: 0,
    vyv: 0,
    lv: 0,
    cap: 0,
    capBlend: 0,
    spinA: 0,
    slideDir: 0,
    hitBy: new Set(),
    ham: -1,
    hamWave: false,
    kick: 0,
    lastPlace: 0,
    hamUsed: false,
    warn: null,
    place: 12,
    prog: 0,
    cd: 3.6,
    ey: EL[idx],
    air: false,
    airT: 0,
    trick: false,
    rampV: 0,
    padT: 0,
    bump: 0,
    grass: false,
    inc: null,
    icount: 0,
    item2: null,
    icount2: 0,
    decoy: 0,
    invert: 0,
    invN: 0,
    invS: 0,
    curse: 0,
    cCd: 0,
    react: null,
    mmWob: 0,
    sparkCd: 0,
    resc: null
  };
}
const GRID = [];
for (let k = 0; k < 12; k++) {
  const row = Math.floor(k / 2);
  const idx = N - 12 - row * 9;
  GRID.push([idx, k % 2 ? -3.2 : START_O]);
}
// grid order: the player starts second to last on the left, the computer drivers fill the other places from the front
const PLAYER_SLOT = 10;
const LINE_UP = [
  'AyVe',
  'Riff',
  'Knospa',
  'Kobalt',
  'Fenn',
  'Miso',
  'Vela',
  'Basalt',
  'Nori',
  'Orbi',
  'Zapp',
  'Queen Sirin'
];
LINE_UP.forEach((name, i) => {
  const slot = i === 0 ? PLAYER_SLOT : i - 1 < PLAYER_SLOT ? i - 1 : i;
  const def = RIDERS[name];
  racers.push(
    Object.assign(mkState(i, ...GRID[slot]), {
      me: i === 0,
      name,
      col: def.col,
      vehicle: def.vehicle,
      wheels: def.wheels,
      model: racerFrame(),
      hw: MOUNT0.breit,
      hands: {}
    })
  );
});
// shows that take over the picture: podium, garage, and the camera they bring along (ui/podium.js)
const CER = { on: false };
const PICK = { on: false, a: 0 };
const SHOW = { cam: null };
// where the rear wheels touch the road (world x, z, width): tyre marks and drift sparks start there
function rearWheels(r) {
  const [x, , z, w] = r.model.mount.achsen[1];
  const h = r.hv ?? r.h;
  const s = Math.sin(h);
  const c = Math.cos(h);
  return (x ? [-x, x] : [0]).map(q => ({ x: r.x + s * z + c * q, z: r.z + c * z - s * q, w }));
}
// ---------- the parts shelf: every rider, vehicle and wheel set as it was loaded ----------
// Riders exist once (a skeleton can only sit in one seat); vehicles and wheels are shared: every racer builds his own
// meshes on the same geometry.
const PARTS = { rider: {}, vehicle: {}, wheels: {} };
// textures of the two scanned riders and their vehicles: no extra shine, sharp at a flat angle
function calmLook(root, scanned) {
  root.traverse(o => {
    if (!o.isMesh || o.geometry.attributes._mat) return;
    const m = o.material;
    m.envMapIntensity = 0.7;
    if (m.map) m.map.anisotropy = 4;
    if (scanned && m.map) {
      m.roughness = 1;
      m.metalness = 1;
    }
  });
}

// their wheels come with a painted-on tyre; the game draws it black, exact to the pixel (the vertex colour is the place
// on the wheel disc)
function blackTyre(root) {
  for (const n of ['rad', 'rad~']) {
    const o = root.getObjectByName(n);
    const m = (o.material = o.material.clone());
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        '{vec2 w=vColor.xy*2.-1.;float r=length(w),lug=step(0.,sin(atan(w.x,w.y)*16.))*smoothstep(.9,.96,r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0128)*(1.+.5*lug),smoothstep(.5,.56,r));}'
      );
    };
    m.customProgramCacheKey = () => 'tyre';
  }
}

function shelveRider(name, gltf) {
  const scene = gltf.scene;
  const def = RIDERS[name];
  const rig = RIG.make(scene, def.scale || 1);
  const B = rig.bones;
  const skins = [];
  const faces = [];
  calmLook(scene, true);
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.name.includes('~') ? (rig.far = o) : skins.push(o);
    if (o.morphTargetDictionary) faces.push(o);
  });
  // the arm in numbers: where the shoulder sits and how long it is (driver_pose.js reaches for things with it); toe =
  // how the foot stands at rest
  const len = B.LeftArm.X0.distanceTo(B.LeftForeArm.X0) + B.LeftForeArm.X0.distanceTo(B.LeftHand.X0);
  const s = B.LeftArm.X0;
  Object.assign(rig, {
    near: skins,
    faces,
    swing: swingRig(B),
    arm: { x: s.x, y: s.y, z: s.z, len },
    toe: def.scale ? 0.35 : 0.1,
    toy: !def.scale
  });
  PARTS.rider[name] = rig;
}
function shelveVehicle(id, gltf) {
  const s = gltf.scene;
  calmLook(s);
  PARTS.vehicle[id] = {
    near: partMesh(s, 'karosse'),
    far: partMesh(s, 'karosse~'),
    steer: partMesh(s, 'lenker'),
    mount: s.userData
  };
  if (s.getObjectByName('rad')) {
    blackTyre(s);
    shelveWheels(id, s, 'rad');
  }
}
function shelveWheels(id, scene, name = id) {
  PARTS.wheels[id] = { near: partMesh(scene, name), far: partMesh(scene, name + '~') };
}

// a racer can only be built when his three parts are there
const partsFor = r => PARTS.rider[r.name] && PARTS.vehicle[r.vehicle] && PARTS.wheels[r.wheels];
const racersReady = () => racers.every(r => r.model.built);
// called whenever a file has arrived: build everybody who has become complete
function partsArrived() {
  let fresh = false;
  for (const r of racers)
    if (!r.model.built && partsFor(r)) {
      assemble(r);
      fresh = true;
    }
  if (fresh) retakeHeads();
}
function loadParts() {
  for (const name in RIDERS)
    JOB.must(RIDERS[name].file, g => {
      shelveRider(name, g);
      partsArrived();
    });
  for (const id in VEHICLES)
    JOB.must('fahrzeuge/' + id, g => {
      shelveVehicle(id, g);
      partsArrived();
    });
  JOB.must('fahrzeuge/raeder', g => {
    for (const id in WHEELS) if (g.scene.getObjectByName(id)) shelveWheels(id, g.scene);
    partsArrived();
  });
}
// ---------- fireworks over the lake, last lap only ----------
fireworkShow([4990, 5090], ({ shell, rocket, GOLD, PALE, RUBY, PINK }) => {
  const CYAN = [0.3, 1.5, 2.1, 0.85];
  const VIO = [1.1, 0.5, 2.1, 0.85];
  [
    [150, 86, -60, 0.5, GOLD, PALE],
    [95, 72, -10, 1.0, CYAN, PALE],
    [175, 98, 10, 1.5, PINK, GOLD],
    [110, 80, 60, 2.1, VIO, CYAN],
    [60, 64, 100, 2.6, GOLD, RUBY],
    [160, 92, 90, 3.1, CYAN, PINK]
  ].forEach(([x, y, z, t, a, b]) => {
    rocket([x, y, z], y, t, 0.7);
    shell([x, y, z], t, 120, 72, 2.6, 1.7, 4.6, 1, a, 0.3, 1, b, 0.9);
  });
});
// ---------- Traumgipfel: what happens on this track while the race runs (hooks of track/track_api.js) ----------
// what one hears of the place itself: wind on the heights, little bells where something glows
const WINDY = { see: 0.25, serpentinen: 0.6, grat: 1, schloss: 0.5, bruecke: 1, baum: 0.8, eis: 0.6 };
const CHIMING = { wald: 0.35, hoehle: 1, warte: 0.7, baum: 0.45, eis: 0.3 };
Object.assign(TRACK, {
  hemi: [1.35, 1.15],
  grade: { sat: 1.08, vig: 0.26, wb: [1.01, 1, 1.02], con: 1.1, bloom: [0.24, 0.5, 0.9] },
  step(dt) {
    hazardsStep();
    walkersStep(dt);
  },
  // over the canyon the guard carries on to the far side
  rescueIdx: (r, i) => (i >= CANYON.from - 26 && i <= CANYON.to + 8 ? CANYON.land : i),
  aiDodge: (r, lat, to) => hazardsDodge(r, walkersDodge(r, to)),
  aiDrift: i => i < CANYON.from - 120 || i > CANYON.land + 40,
  frame(dt, t, f) {
    SKY.tick(t, f);
    FORGE.time.value = t % 1000;
    LAKEW.mat.uniforms.uT.value = t % 5000;
    PROPS.tick();
    hazardsFrame(dt, t);
    walkersFrame(t);
    figuresFrame(dt, t, f);
  },
  load(job) {
    for (const f of ['natur', 'bauten', 'wunder']) job.glb('traum/' + f, g => PROPS.models(g.scene));
  },
  ready() {
    PROPS.build();
    figuresBuild();
    lampHalos();
    lakeMirror();
  },
  tier(k) {
    PROPS.scale = [1, 0.8, 0.62][k];
    PROPS.last = null;
  },
  crowd: i =>
    within(i, PLACE.fest) || within(i, PLACE.fest2) || within(i, PLACE.ziel)
      ? 1
      : within(i, PLACE.dorf) || within(i, PLACE.schloss)
        ? 0.5
        : 0,
  wind: i => WINDY[placeAt(i).id] || 0,
  chimes: i => CHIMING[placeAt(i).id] || 0,
  music: { file: 'music_traum', loop: [0.25, 26.696] },
  section: i => placeAt(i).name,
  map(line) {
    for (const id of ['mBrO', 'mBrW', 'mBr']) line(id, PLACE.bruecke.from, PLACE.bruecke.to);
    line('mTun', PLACE.hoehle.from, PLACE.hoehle.to);
  }
});
// ---------- loading gate: models are fetched, uploaded to the GPU and all shaders compiled BEFORE the race can start ----------
const BOOT = { ready: false, left: 0, tot: 0 };
// runs fn; a broken file must never stop the start
function safely(what, fn) {
  try {
    fn();
  } catch (e) {
    console.warn(what, e);
  }
}

// v21.2: a download that hangs (mobile network, cold CDN) is asked again after 20 s under a new URL, a failed one after
// 0.8 s (once)
function hardy(loader) {
  const load = loader.load.bind(loader);
  const again = u => u + (u.includes('?') ? '&' : '?') + 'r=1';
  loader.load = (u, ok, progress, fail) => {
    let done = false;
    let tries = 0;
    const go = url => {
      const timer = setTimeout(() => {
        if (!done && tries < 1) {
          tries++;
          go(again(u));
        }
      }, 20000);
      load(
        url,
        res => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          ok(res);
        },
        progress,
        e => {
          if (done) return;
          clearTimeout(timer);
          if (tries < 1) {
            tries++;
            setTimeout(() => go(again(u)), 800);
          } else {
            done = true;
            if (fail) fail(e);
          }
        }
      );
    };
    go(u);
  };
  return loader;
}
const LOADER = { glb: hardy(new GLTFLoader()), tex: hardy(new T.TextureLoader()) };
const firstGeometry = gltf => {
  let geo = null;
  gltf.scene.traverse(o => {
    if (o.isMesh && !geo) geo = o.geometry;
  });
  return geo;
};

// ---------- boot jobs: every one of them has to finish (or fail) before the start button is released ----------
function bootStep() {
  BOOT.last = performance.now();
  BOOT.left--;
  const b = $('startBtn');
  if (!BOOT.ready && b) b.textContent = 'Lädt … ' + (BOOT.tot - BOOT.left) + '/' + BOOT.tot;
  $('travelBar').style.width = Math.round(((BOOT.tot - BOOT.left) / BOOT.tot) * 100) + '%';
  if (BOOT.left <= 0) requestAnimationFrame(() => requestAnimationFrame(bootDone));
}
function bootJob(run) {
  BOOT.left++;
  BOOT.tot++;
  run(bootStep);
}
// what a track package gets in TRACK.load(): files it needs before the start
const JOB = {
  glb(file, use) {
    bootJob(done =>
      LOADER.glb.load(
        fileUrl('models/' + file + '.glb'),
        g => {
          safely(file, () => use(g));
          done();
        },
        undefined,
        done
      )
    );
  },
  tex(file, use) {
    bootJob(done =>
      LOADER.tex.load(
        fileUrl('tex/' + file),
        t => {
          safely(file, () => {
            use(t);
            R.initTexture(t);
          });
          done();
        },
        undefined,
        done
      )
    );
  },
  // a file nobody can race without: a failed or hanging download is asked again up to five times (new URL each time:
  // the loader merges identical requests); it still counts when it arrives after the start screen, and the countdown
  // waits for it (racersReady)
  must(file, use) {
    bootJob(done => {
      let fin = false;
      const url = fileUrl('models/' + file + '.glb');
      const end = g => {
        if (fin) return;
        fin = true;
        if (g) safely(file, () => use(g));
        done();
      };
      const attempt = n => {
        if (fin) return;
        LOADER.glb.load(n ? url + (url.includes('?') ? '&' : '?') + 'r=' + n : url, end, undefined, () => {
          if (n < 5) setTimeout(() => attempt(n + 1), 1500);
          else end(null);
        });
        setTimeout(
          () => {
            if (!fin && n < 5) attempt(n + 1);
          },
          n ? 20000 : 30000
        );
      };
      attempt(0);
    });
  }
};
// v17 surface textures: each one is applied as soon as it is there (TXA: list of [name, colour texture?, use(texture)])
function loadSurfaces() {
  for (const [name, srgb, use] of TXA)
    JOB.tex(name + '.jpg', t => {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 8;
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      TX[name] = t;
      use(t);
    });
}

// ---------- riders, vehicles, wheels (racers/parts.js) ----------
// minimap heads are pictures of the models: taken again when a model arrives late
function retakeHeads() {
  if (!BOOT.ready) return;
  clearTimeout(MM.re);
  MM.re = setTimeout(() => safely('heads', mkHeads), 300);
}

function loadAll() {
  loadSurfaces();
  loadParts();
  JOB.glb('veg/bande_seg', g => bandeBuild(firstGeometry(g)));
  JOB.must('items/items', shelveItems);
  // v18: the fan characters of the stands (two detail levels of eight figures in one file) and their shared atlas
  JOB.glb('map/fans', g => fanBuild(g.scene));
  JOB.tex('fans_atlas.webp', fanTex);
  TRACK.load(JOB);
  if (!BOOT.tot) requestAnimationFrame(bootDone);
  // no gate for ever: 45 s at most, or 20 s without any progress
  setTimeout(bootDone, 45000);
  BOOT.last = performance.now();
  const watch = setInterval(() => {
    if (BOOT.ready) clearInterval(watch);
    else if (performance.now() - BOOT.last > 20000) bootDone();
  }, 2000);
}

// ---------- warm-up ----------
// one hidden frame with everything visible and nothing culled: every shader variant (colour + shadow pass), mesh and
// texture is created now, so nothing has to be built when it first shows up mid-race (that was the freeze at the tunnel
// and at first sight of things)
function warmUp() {
  const G = new T.Group();
  const show = make => {
    try {
      const o = make();
      if (o) G.add(o);
    } catch (e) {}
  };
  for (const k in LOOK) show(() => itemModel(k));
  [() => trapModel('oil'), rocketModel, ...racers.map(r => () => holoMake(r))].forEach(show);
  const ball = new T.SphereGeometry(0.15, 8, 6);
  for (const k in fxM)
    for (const sh of [false, true]) {
      const m = new T.Mesh(ball, fxM[k]);
      m.castShadow = m.receiveShadow = sh;
      G.add(m);
    }
  G.position.copy(cam.position);
  S.add(G);
  drawTidy(S);
  const hidden = [];
  const culled = [];
  (function walk(o) {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
    if (o.frustumCulled) {
      culled.push(o);
      o.frustumCulled = false;
    }
    for (const c of o.children) walk(c);
  })(S);
  try {
    comp.render();
  } catch (e) {}
  hidden.forEach(o => (o.visible = false));
  culled.forEach(o => (o.frustumCulled = true));
  S.remove(G);
  try {
    comp.render();
    // the normal picture again at once: the warm-up picture (everything visible) must never reach the screen
  } catch (e) {}
}
function bootDone() {
  if (BOOT.ready) return;
  BOOT.ready = true;
  safely('track', TRACK.ready);
  safely('sets', setsBuild);
  safely('guard', guardInit);
  safely('podium', podiumBuild);
  safely('warm-up', warmUp);
  IKEYS.forEach(k =>
    safely('picture ' + k, () => {
      ITEM_PIC[k] = itemPicture(k);
    })
  );
  safely('heads', mkHeads);
  setTimeout(mapNext, 60);
  const b = $('startBtn');
  b.disabled = false;
  b.textContent = 'Jetzt spielen';
  PERF.skip = 40;
  safely('menu', menuReady);
}

loadAll();

// make sure the newest build is running: a home-screen app can hold on to the previous page for a few minutes after an
// update
if (location.protocol === 'https:') {
  fetch('sw.js?t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.text())
    .then(t => {
      const m = /turbo-arena-v([\d-]+)/.exec(t);
      if (!m) return;
      const v = m[1].replace(/-/g, '.');
      let seen = null;
      try {
        seen = sessionStorage.getItem('ta_upd');
      } catch (e) {}
      if (v !== BUILD && seen !== v && RACE.wait) {
        try {
          sessionStorage.setItem('ta_upd', v);
        } catch (e) {}
        location.replace(location.pathname + '?v=' + v);
      }
    })
    .catch(() => {});
}
// ---------- the running race: st = the player, traps and drones on the road, RACE = clock and phase of the race ----------
let st = racers[0];
const traps = [];
const drones = [];
const RACE = { t: 0, go: false, cd: 3.6, lastC: 4, gasAt: null, fin: false, wait: true, charge: false };
// ---------- input: item button + key ----------
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', TOUCH);
$('tip').innerHTML = TOUCH
  ? 'Links: Daumen-Stick (nur seitlich) · Rechts: Gas und Drift · darüber: Item · AUTO über GAS: Gas von allein<br>Drift loslassen = Drift-Turbo · in der Luft Drift tippen = Landeboost'
  : 'Pfeiltasten oder A/D: Lenken · W: Gas · S: Bremse · Leertaste: Drift (in der Luft: Trick) · E: Item · G: Auto-Gas · P: Pause';
$('pHelp').innerHTML = $('tip').innerHTML;
addEventListener('keydown', e => {
  if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) useItem(st);
});
// ---------- game: shared rules for all twelve riders ----------
const LAPS = TRACK.laps; // Fahrwerte (MAX, DR, LV, BOOST, CAM, CONT ...) stehen in config/fahrwerte.js
const big = $('big');
let resT = 0;
let PAUSED = false;
const fmt = t => {
  const m = (t / 60) | 0;
  const s = t % 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};
function shout(t) {
  big.textContent = t;
  big.classList.remove('on');
  void big.offsetWidth;
  big.classList.add('on');
}
// v19.5: no feedback texts during the race ("Getroffen!", "Blauer Drift-Turbo!" ...): like MK8 the game speaks through
// sparks, sounds and animations. Only note() still shows text (lap number, 30-FPS hint). Calls to flash() stay as
// markers, show nothing.
function flash() {}
// v24.7: only the small "Letzte Runde" tag at the top edge (the lap counter is the one at the left)
const lapB = $('lapB');
function lapBanner(n) {
  if (n < LAPS) return;
  lapB.className = '';
  void lapB.offsetWidth;
  lapB.className = 'on';
}
function note(t, c) {
  const m = $('msg');
  m.textContent = t;
  m.style.color = c || '#fff';
  m.classList.add('on');
  clearTimeout(note.t);
  note.t = setTimeout(() => m.classList.remove('on'), 1500);
}
function nearestXZ(x, z, h) {
  let bi = h;
  let bd = 1e9;
  for (let d = -40; d <= 40; d++) {
    const i = (h + d + N) % N;
    const dx = P[i].x - x;
    const dz = P[i].z - z;
    const q = dx * dx + dz * dz;
    if (q < bd) {
      bd = q;
      bi = i;
    }
  }
  return bi;
}
const nearest = r => nearestXZ(r.x, r.z, r.idx);
const wrap = a => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
const latOf = r => {
  const p = P[r.idx];
  const n = NL[r.idx];
  return (r.x - p.x) * n.x + (r.z - p.z) * n.z;
};
// height of the road surface (ramps and banked bends included) at a place in the world; hint = a track point nearby
const roadY = (x, z, hint) => {
  const idx = nearestXZ(x, z, hint);
  return EL[idx] + rampH(idx, latOf({ x, z, idx }));
};
const progOf = r => (r.lap - 1) * LEN + L[r.idx] - (r.idx > N / 2 && !r.cp ? LEN : 0);
const prot = r => r.cap > 0;
// best total time, one entry per track (the Kronenring keeps its old key)
const BEST_KEY = TRACK.id === 'kronenring' ? 'turboArenaBest2' : 'ta_best_' + TRACK.id;
let bestTot = null;
try {
  bestTot = +localStorage.getItem(BEST_KEY) || null;
} catch (e) {}
// ---------- local save (Phase 0): progress, permanent gems (separate from the 0-10 race counter), unlocks, graphics
// choice ----------
// One JSON entry 'ta_save_v1'. Gems of a race are credited exactly once, at the regular finish, keyed by the race id:
// a restart, a second look at the result card or a reload can never credit the same race again.
const SAVE = (() => {
  const K = 'ta_save_v1';
  const D = {
    v: 1,
    gems: 0,
    races: 0,
    wins: 0,
    podiums: 0,
    best: {},
    unlocked: [],
    credited: [],
    gfx: null,
    first: Date.now()
  };
  let d = D;
  try {
    const o = JSON.parse(localStorage.getItem(K) || 'null');
    if (o && typeof o === 'object') d = Object.assign({}, D, o);
  } catch (e) {}
  if (!d.best[TRACK.id] && bestTot) d.best[TRACK.id] = bestTot;
  const save = () => {
    try {
      localStorage.setItem(K, JSON.stringify(d));
      return true;
    } catch (e) {
      return false;
    }
  };
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {}
  return {
    get d() {
      return d;
    },
    save,
    credit(raceId, gems, place, tot) {
      if (d.credited.includes(raceId)) return false;
      d.credited.push(raceId);
      if (d.credited.length > 20) d.credited.splice(0, d.credited.length - 20);
      d.gems += Math.max(0, gems | 0);
      d.races++;
      if (place === 1) d.wins++;
      if (place <= 3) d.podiums++;
      if (!d.best[TRACK.id] || tot < d.best[TRACK.id]) d.best[TRACK.id] = tot;
      save();
      return true;
    },
    has: id => d.unlocked.includes(id),
    unlock(id, cost = 0) {
      if (d.unlocked.includes(id)) return true;
      if (cost > d.gems) return false;
      d.gems -= cost;
      d.unlocked.push(id);
      save();
      return true;
    }, // for later unlocks (no shop in Phase 0)
    setGfx(v) {
      d.gfx = v;
      save();
    },
    reset() {
      d = Object.assign({}, D, { first: Date.now() });
      save();
    }
  };
})();
function saveHud() {
  const e = $('bank');
  if (e) e.textContent = SAVE.d.gems;
}
// ---------- shape of the track for the little maps (minimap in the race, track tab in the garage) ----------
function setupMap() {
  let x0 = 1e9;
  let x1 = -1e9;
  let z0 = 1e9;
  let z1 = -1e9;
  for (const p of P) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  const s = 96 / Math.max(x1 - x0, z1 - z0);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  MAPF = (x, z) => [(-(x - cx) * s).toFixed(1), (-(z - cz) * s).toFixed(1)];
  let d = '';
  for (let i = 0; i <= N; i += 4) {
    const [a, b] = MAPF(P[i % N].x, P[i % N].z);
    d += (i ? 'L' : 'M') + a + ' ' + b;
  }
  d += 'Z';
  ['mT0', 'mT1', 'mT2'].forEach(id => $(id).setAttribute('d', d));
  {
    const [a, b] = MAPF(P[0].x, P[0].z);
    $('mStart').setAttribute('transform', 'translate(' + a + ' ' + b + ') rotate(' + (yawAt(0) * 180) / Math.PI + ')');
  }
  TRACK.map((id, i0, i1, o = 0) => {
    let d = '';
    for (let i = i0; i <= i1; i += 4) {
      const p = at(i, o);
      const [a, b] = MAPF(p.x, p.z);
      d += (i === i0 ? 'M' : 'L') + a + ' ' + b;
    }
    $(id).setAttribute('d', d);
  });
  mmBuild();
}
let MAPF = null;
// ---------- small pictures of riders, vehicles and wheels, taken once from the real models (minimap, results, garage) ----------
const STUDIO = (() => {
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(28, 1, 0.05, 60);
  const light = new T.DirectionalLight('#fff4e0', 2.6);
  const rim = new T.DirectionalLight('#9db8ff', 1.4);
  light.position.set(0.6, 1.4, 2);
  rim.position.set(-1.5, 1, -2);
  scene.add(new T.HemisphereLight('#ffffff', '#6a6f80', 2.2), light, rim);
  // things = what to show, at = point to look at, from = camera place relative to it
  return (things, at, from, size) => {
    const rt = new T.WebGLRenderTarget(size, size, { samples: 4 });
    const px = new Uint8Array(size * size * 4);
    const cv = document.createElement('canvas');
    const old = new T.Color();
    const alpha = R.getClearAlpha();
    rt.texture.colorSpace = T.SRGBColorSpace;
    R.getClearColor(old);
    const homes = things.map(o => o.parent);
    scene.add(...things);
    scene.environment = S.environment;
    scene.updateMatrixWorld(true);
    cam.position.copy(at).add(from);
    cam.lookAt(at);
    R.setRenderTarget(rt);
    R.setClearColor(0, 0);
    R.clear();
    R.render(scene, cam);
    R.readRenderTargetPixels(rt, 0, 0, size, size, px);
    R.setRenderTarget(null);
    R.setClearColor(old, alpha);
    rt.dispose();
    things.forEach((o, i) => (homes[i] ? homes[i].add(o) : scene.remove(o)));
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    const img = c.createImageData(size, size);
    for (let y = 0; y < size; y++)
      img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
    c.putImageData(img, 0, 0);
    return cv.toDataURL();
  };
})();

// head of a rider as he looks right now
function headPicture(r, size = 84) {
  const m = r.model;
  if (!m.built) return '';
  const K = m.K;
  const was = [K.position.clone(), K.rotation.y, K.visible, m.near];
  const hold = m.hold.visible;
  K.position.set(0, 0, 0);
  K.rotation.y = 0;
  K.visible = true;
  m.hold.visible = false;
  detail(r, true);
  K.updateMatrixWorld(true);
  const at = m.rider.bones.Head.bone.getWorldPosition(new T.Vector3());
  at.y += m.rider.toy ? 0.27 : 0.16;
  const url = STUDIO([K], at, new T.Vector3(0.42, 0.16, m.rider.toy ? 1.95 : 1.5), size);
  K.position.copy(was[0]);
  K.rotation.y = was[1];
  K.visible = was[2];
  m.hold.visible = hold;
  detail(r, was[3] !== false);
  return url;
}
// a vehicle with the wheels that belong to it, seen from the front left
function vehiclePicture(id, size = 220) {
  const V = PARTS.vehicle[id];
  const owner = Object.values(RIDERS).find(d => d.vehicle === id);
  const W = PARTS.wheels[owner.wheels];
  if (!V || !W) return '';
  const g = new T.Group();
  const { paint } = racerPaint();
  const put = (p, parent) => {
    const o = partOf(p, parent);
    paint(o);
    return o;
  };
  const L = V.mount.lenk;
  put(V.near, g);
  const pivot = new T.Group();
  pivot.position.set(...L.c);
  if (L.art === 'rad') pivot.rotation.set(((L.neig - 180) * Math.PI) / 180, 0, Math.PI);
  g.add(pivot);
  put(V.steer, pivot);
  for (const [x, radius, z, width] of V.mount.achsen)
    for (const side of x ? [1, -1] : [1]) {
      const h = new T.Group();
      h.position.set(x * side, radius, z);
      h.scale.set(width, radius, radius);
      if (side < 0) h.rotation.y = Math.PI;
      g.add(h);
      put(W.near, h);
    }
  return STUDIO(
    [g],
    new T.Vector3(0, 0.5, 0),
    new T.Vector3(3.1, 1.7, 4.1).multiplyScalar(L.art === 'rad' ? 1.0 : 0.94),
    size
  );
}
function wheelPicture(id, size = 220) {
  const W = PARTS.wheels[id];
  if (!W) return '';
  const g = new T.Group();
  const h = new T.Group();
  const { paint } = racerPaint();
  h.scale.set(0.8, 1, 1);
  g.add(h);
  paint(partOf(W.near, h));
  return STUDIO([g], new T.Vector3(), new T.Vector3(3.9, 1.1, 2.4).multiplyScalar(1.5), size);
}
// an item, turned the way its shape reads best (LOOK.pic)
function itemPicture(key, size = 170) {
  const m = itemModel(key, 'picture');
  m.rotation.set(...LOOK[key].pic);
  itemMove(m, 0.2, 0.55);
  m.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(m);
  const at = box.getCenter(new T.Vector3());
  const d = box.getSize(new T.Vector3());
  return STUDIO([m], at, new T.Vector3(0, 0, Math.max(d.x, d.y) * 2.12 + d.z * 0.5), size);
}
// ---------- v16 minimap: head portraits taken once from each rider's own model; position from race progress (so bridge
// and underpass never mix up), smoothed; a confirmed hit wobbles the head once (separate from the position) ----------
const MM = { url: [], g: [], w: [], d: [] };
function mkHeads() {
  MM.url = racers.map(r => headPicture(r));
  mmBuild();
}
function mmBuild() {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a, p) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  };
  const g = $('mDots');
  g.innerHTML = '';
  $('mMe').style.display = 'none';
  const defs = el('defs', {}, g);
  el('circle', { r: 1 }, el('clipPath', { id: 'mmc', clipPathContentUnits: 'objectBoundingBox' }, defs));
  const order = racers.filter(r => !r.me).concat(racers.filter(r => r.me));
  MM.g = [];
  MM.w = [];
  for (const r of order) {
    const k = racers.indexOf(r);
    const R0 = r.me ? 9 : 7;
    const o = el('g', {}, g);
    const w = el('g', {}, o);
    if (r.me) el('circle', { class: 'me-ring', r: R0 + 1.5, fill: 'none', stroke: '#fff', 'stroke-width': 2.5 }, w);
    el('circle', { r: R0 + 1, fill: r.col, stroke: r.me ? '#fff' : '#170d42', 'stroke-width': r.me ? 2.4 : 1.2 }, w);
    el('circle', { r: R0 - 0.4, fill: '#2b1f7c' }, w);
    if (MM.url[k]) {
      const im = el(
        'image',
        { href: MM.url[k], x: -R0, y: -R0, width: 2 * R0, height: 2 * R0, 'clip-path': 'circle(' + (R0 - 0.4) + 'px)' },
        w
      );
      im.style.clipPath = 'circle(50%)';
    }
    MM.g[k] = o;
    MM.w[k] = w;
    MM.d[k] = undefined;
  }
}
function mmTick(dt, t) {
  if (!MAPF || !MM.g.length) return;
  for (let k = 0; k < racers.length; k++) {
    const r = racers[k];
    const o = MM.g[k];
    if (!o) continue;
    const pr = r.fin ? LEN * LAPS : r.prog;
    if (MM.d[k] === undefined || Math.abs(pr - MM.d[k]) > 60) MM.d[k] = pr;
    else MM.d[k] += (pr - MM.d[k]) * Math.min(1, dt * 9);
    let s = ((MM.d[k] % LEN) + LEN) % LEN;
    let lo = 0;
    let hi = N - 1;
    while (lo < hi) {
      const mi = (lo + hi + 1) >> 1;
      if (L[mi] <= s) lo = mi;
      else hi = mi - 1;
    }
    const i = lo;
    const j = (i + 1) % N;
    const seg = (j ? L[j] : LEN) - L[i];
    const f = seg > 0 ? Math.min(1, (s - L[i]) / seg) : 0;
    const [a, b] = MAPF(P[i].x + (P[j].x - P[i].x) * f, P[i].z + (P[j].z - P[i].z) * f);
    o.setAttribute('transform', 'translate(' + a + ' ' + b + ')');
    if (r.mmWob > 0) {
      r.mmWob -= dt;
      const kk = Math.max(0, r.mmWob / 0.6);
      MM.w[k].setAttribute(
        'transform',
        'rotate(' +
          (Math.sin((0.6 - r.mmWob) * 30) * 24 * kk).toFixed(1) +
          ') scale(' +
          (1 + 0.18 * kk).toFixed(2) +
          ')'
      );
      if (r.mmWob <= 0) MM.w[k].removeAttribute('transform');
    }
  }
}
// ---------- the course of a race: grid, start lamps, ranking, finish, result table, restart ----------
// start lights in the picture: n red lamps, or all green
function setLamps(n, green) {
  document.querySelectorAll('#lamps i').forEach((el, i) => {
    el.className = green ? 'g' : i < n ? 'r' : '';
  });
  $('lamps').classList.toggle('on', !green || n < 3);
}
// start grid: the player keeps the back row; the eleven rivals are drawn into a new order for every race
function reset() {
  ceStop();
  const ord = [...Array(11).keys()];
  for (let i = 10; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ord[i], ord[j]] = [ord[j], ord[i]];
  }
  racers.forEach((r, k) => {
    const q = k === 0 ? 0 : ord[k - 1];
    const slot = k === 0 ? PLAYER_SLOT : q < PLAYER_SLOT ? q : q + 1;
    const s = mkState(r.id, ...GRID[slot]);
    Object.assign(r, s);
    if (r.comet) r.comet.visible = false;
    r.model.B.visible = true;
    if (!r.me) {
      const q = r.id;
      r.ai = {
        t: 0,
        line: -7 + ((q * 5.3) % 14),
        wf: 0.12 + ((q * 0.37) % 0.25),
        ph: q * 1.7,
        err: 0.018 + ((q * 0.013) % 0.03),
        boxSkill: 0.6 + ((q * 0.11) % 0.32),
        inside: 2.5 + ((q * 1.7) % 4),
        padSkill: 0.5 + ((q * 0.23) % 0.45),
        rampSkill: 0.4 + ((q * 0.31) % 0.5),
        trickSkill: 0.5 + ((q * 0.19) % 0.45),
        sight: 0.6 + ((q * 0.07) % 0.35),
        react: 0.12 + ((q * 0.05) % 0.2),
        wide: 0,
        wideO: 0,
        boxRow: -1,
        boxGo: false,
        boxO: 0,
        padI: -1,
        padGo: false,
        rampI: -1,
        rampGo: false,
        drift: 0,
        driftCool: 2 + Math.random() * 4,
        useT: 0,
        hamAt: null,
        hamFor: null,
        pass: 0,
        passO: 0,
        trickWait: 0
      };
    }
  });
  traps.splice(0).forEach(t => S.remove(t.mesh));
  X16.splice(0).forEach(o => S.remove(o.m));
  GUARD.list.forEach(q => {
    q.r = null;
    q.g.visible = false;
  });
  drones.splice(0).forEach(d => S.remove(d.mesh));
  balls.splice(0).forEach(b => S.remove(b.m));
  boxes.forEach(b => {
    b.t = 0;
    b.m.scale.setScalar(0.01);
  });
  critters.forEach(c => c.hit.clear());
  TRACK.reset();
  $('tint').className = HUDC.tint = '';
  FW.stop();
  SKID.clear();
  partClear();
  Object.assign(RACE, {
    t: 0,
    go: false,
    droneN: 0,
    droneMax: 2,
    cd: 3.6,
    lastC: 4,
    gasAt: null,
    fin: false,
    fw: false,
    charge: false,
    srBusy: 0,
    rain: 0,
    rainBy: null,
    hold: 0,
    id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    credit: null
  });
  st = racers[0];
  setLamps(0, false);
  $('res').classList.remove('on');
  gemHud(true);
  gems.forEach(g => {
    g.m.visible = true;
    g.t = 0;
  });
  camInit = false;
  big.classList.remove('on');
  hudItem();
  $('inc').classList.remove('on');
  resT = 0;
  standings();
}
function standings() {
  for (const r of racers) r.prog = r.fin ? 1e7 - r.finT * 100 : progOf(r);
  const s = [...racers].sort((a, b) => b.prog - a.prog);
  s.forEach((r, i) => (r.place = i + 1));
  return s;
}
function finish(r) {
  r.fin = true;
  r.finT = RACE.t;
  r.dDir = 0;
  r.pick = false;
  if (!r.me) return;
  const tot = r.laps.reduce((a, b) => a + b, 0);
  let rec = false;
  if (bestTot === null || tot < bestTot) {
    bestTot = tot;
    rec = true;
    try {
      localStorage.setItem(BEST_KEY, tot);
    } catch (e) {}
  }
  if (SAVE.credit(RACE.id, r.gems, r.place, tot)) RACE.credit = r.gems;
  saveHud();
  RACE.fin = true;
  RACE.rec = rec;
  shout(r.place + '. Platz!');
  elPlay('finish', 0.6);
  for (let k = 0; k < 5; k++)
    setTimeout(
      () => firework(r.x + (Math.random() - 0.5) * 60, 30 + Math.random() * 25, r.z + (Math.random() - 0.5) * 60, 40),
      k * 260
    );
  setTimeout(() => {
    if (!RACE.fin) return;
    big.classList.remove('on');
    ceStart();
  }, 2400);
  // v21.8: podium ceremony first, the result card comes up at its end  // v20.6: 2.4 s to see AyVe's face first (a
  // restart inside these 2.4 s must not bring the old result card up)
}
function fillResults() {
  const r = st;
  const tot = r.laps.reduce((a, b) => a + b, 0);
  const S = standings();
  const top = S.slice(0, 3);
  const pod = $('podium');
  const ol = $('rLaps');
  const head = q => MM.url[racers.indexOf(q)];
  const k = RACE.id + top.map(q => q.id).join();
  if (pod.dataset.k !== k) {
    pod.dataset.k = k;
    pod.innerHTML = [1, 0, 2]
      .map(i => {
        const q = top[i];
        if (!q) return '';
        const u = head(q);
        return (
          '<div class="p' +
          (i + 1) +
          (q.me ? ' me' : '') +
          '">' +
          (u ? '<img src="' + u + '" alt="">' : '') +
          '<span>' +
          q.name +
          '</span><i style="height:' +
          [58, 42, 30][i] +
          'px">' +
          (i + 1) +
          '</i></div>'
        );
      })
      .join('');
  }
  $('rTot').textContent = r.place + '. Platz · ' + fmt(tot);
  const eta = q => (q.fin ? q.finT : RACE.t + Math.max(0, LEN * LAPS - progOf(q)) / Math.max(18, q.spd || 0));
  const t1 = eta(S[0]); // gap to the leader; not finished = estimate from distance left and speed
  if (ol.dataset.k !== RACE.id) {
    ol.dataset.k = RACE.id;
    ol.innerHTML = '';
    S.forEach((q, i) => {
      const li = document.createElement('li');
      li.dataset.id = q.id;
      li.style.setProperty('--i', i);
      if (q.me) li.className = 'me';
      li.innerHTML = '<b></b><img alt=""><span>' + q.name + '</span><em></em>';
      ol.append(li);
    });
  }
  S.forEach(q => {
    const li = ol.querySelector('[data-id="' + q.id + '"]');
    const im = li.children[1];
    const u = head(q);
    li.style.order = q.place;
    li.children[0].textContent = q.place;
    if (u && im.getAttribute('src') !== u) im.src = u;
    li.children[3].textContent =
      q.place === 1
        ? q.fin
          ? fmt(q.finT)
          : 'vorn'
        : (q.fin ? '' : '~') +
          '+' +
          Math.max(0, eta(q) - t1)
            .toFixed(1)
            .replace('.', ',') +
          ' s';
  });
  $('rBest').innerHTML =
    '<span>⏱</span> Beste Runde <b>' +
    fmt(Math.min(...r.laps)) +
    '</b>' +
    (RACE.rec ? '' : bestTot ? ' · Rekord <b>' + fmt(bestTot) + '</b>' : '') +
    '<small>' +
    r.laps.map(fmt).join(' · ') +
    '</small>';
  $('rRec').classList.toggle('on', !!RACE.rec);
  if (RACE.cu !== RACE.id) {
    RACE.cu = RACE.id;
    const c = RACE.credit;
    const g = SAVE.d.gems;
    $('rGems').innerHTML =
      (c !== null && c !== undefined ? '💎 +<b id="rGa">0</b> · ' : '') +
      'Guthaben <b id="rGb">' +
      (c ? g - c : g) +
      '</b>';
    setTimeout(() => {
      countUp($('rGa'), 0, c);
      countUp($('rGb'), g - (c || 0), g);
    }, 900);
  }
}
function countUp(el, a, b) {
  if (!el || a === b) {
    if (el) el.textContent = b;
    return;
  }
  let t = 0;
  const iv = setInterval(() => {
    t += 0.04;
    const k = Math.min(1, t / 1.2);
    el.textContent = Math.round(a + (b - a) * (1 - (1 - k) * (1 - k)));
    if (k >= 1) clearInterval(iv);
  }, 40);
}
function confetti() {
  const c = $('rConf');
  const col = ['#ffcf5e', '#7a5cff', '#ff5fae', '#fff0c2', '#6fe9ff'];
  c.innerHTML = '';
  for (let i = 0; i < 44; i++) {
    const e = document.createElement('i');
    e.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;background:' +
      col[i % 5] +
      ';animation-delay:' +
      (Math.random() * 0.9).toFixed(2) +
      's;animation-duration:' +
      (2.4 + Math.random() * 1.4).toFixed(2) +
      's;--dx:' +
      ((Math.random() - 0.5) * 18).toFixed(1) +
      'vw';
    c.append(e);
  }
  setTimeout(() => {
    c.innerHTML = '';
  }, 5000);
}
function restart() {
  clearTouch();
  reset();
  PERF.n = 0;
  PERF.hit.length = 0;
  RACE.wait = false;
  PAUSED = false;
  $('pause').classList.remove('on');
  $('start').classList.remove('on');
}
$('again').addEventListener('click', restart);
$('rMenu').addEventListener('click', () => {
  clearTouch();
  reset();
  PERF.n = 0;
  PERF.hit.length = 0;
  RACE.wait = true;
  $('start').classList.add('on');
});
// ---------- the start: waiting for everybody, three lamps, rocket start ----------
function countdownStep(dt, gas) {
  // it only begins once all twelve have arrived (a slow connection), but after 90 s at the latest
  if (RACE.cd > 3.5 && !racersReady() && (RACE.hold = (RACE.hold || 0) + dt) < 90) {
    const half = Math.floor(RACE.hold * 2);
    if (half !== RACE.holdN) {
      RACE.holdN = half;
      if (half % 2 === 0) flash('Fahrer laden …', '#ffffff');
    }
    return;
  }
  RACE.cd -= dt;
  st.cd = RACE.cd;
  const count = Math.ceil(RACE.cd);
  if (count !== RACE.lastC && count <= 3 && count > 0) {
    shout(count);
    RACE.lastC = count;
    setLamps(4 - count, false);
    if (!elPlay('cd' + count, 0.9)) beep(440, 0.15);
  }
  // rocket start: press gas when the "2" appears and hold it; a near miss is just a normal start
  st.gas = gas;
  if (!gas) RACE.gasAt = null;
  else if (RACE.gasAt === null) RACE.gasAt = RACE.cd;
  RACE.charge = gas && RACE.gasAt <= 2.02 && RACE.gasAt >= 1.35;
  if (RACE.charge) {
    const k = Math.min(1, (RACE.gasAt - RACE.cd) / 1.4);
    if (dice() < 0.5 + k) revFx(st, k);
  }
  if (RACE.cd <= 0) raceOff();
}

function raceOff() {
  RACE.go = true;
  racers.forEach(r => (r.go = true));
  setLamps(3, true);
  shout('LOS!');
  buzz('go');
  if (!elPlay('cdgo', 0.9)) beep(880, 0.3);
  setTimeout(() => {
    if (RACE.go && !st.fin) big.classList.remove('on');
  }, 700);
  const rocket = r =>
    Object.assign(r, {
      spd: FAHR.startTempo,
      boost: FAHR.startDauer,
      bMul: FAHR.startMul,
      bSoft: true,
      bCol: '#ffb020'
    });
  if (RACE.charge) {
    rocket(st);
    st.kick = 0.35;
    st.boostEdge = true;
    sfx('turbo', 'start');
    flash('Raketenstart!');
  }
  racers.forEach(r => {
    if (!r.me && Math.random() < 0.4) rocket(r);
  });
}
// ---------- hits, recovery, items ----------
// v15.1: an effective item hit costs 3 gems (never below 0) and gives 3.5 s of protection against further ITEM hits (no
// new stun, speed loss or gem loss; items landing in the same moment count once). Obstacles (the bell) keep their own
// rule. hanging item: ball, mine and ram hits that come from behind (the source point lies behind the nose) only break
// the hanging item
function hangBlock(r, type, from) {
  if (!from || !HANG.includes(r.item) || !['ball', 'mine', 'tumble'].includes(type)) return false;
  if ((from.x - r.x) * Math.sin(r.vh) + (from.z - r.z) * Math.cos(r.vh) > -0.3) return false;
  if (r.item === 'mine') {
    bombBlow(v3(r.x - Math.sin(r.vh) * 1.9, r.ey + r.y + 0.7, r.z - Math.cos(r.vh) * 1.9), r, r);
    r.item = null;
    r.icount = 0;
    r.hitProt = Math.max(r.hitProt, 0.6);
    if (r.me) {
      promote(r);
      hudItem();
    }
    return true;
  }
  r.item = null;
  r.icount = 0;
  r.hitProt = Math.max(r.hitProt, 0.6);
  if (r.me || dist2(r, st) < 900) {
    burst(v3(r.x - Math.sin(r.vh) * 2, r.ey + r.y + 0.8, r.z - Math.cos(r.vh) * 2), '#ffd23a');
    sfx('clang');
  }
  if (r.me) {
    promote(r);
    hudItem();
    flash('Anhänger hat den Treffer abgefangen', '#ffe9a8');
  }
  return true;
}
// hanging item position behind the kart (oil, bomb, fake box, Greifarm)
function hangPos(r, t = 0) {
  const hk = r.item === 'hook';
  const d = 0.95 - r.model.mount.achsen[1][2] - (hk ? 0.3 : 0);
  return v3(
    r.x - Math.sin(r.vh) * d,
    r.ey + r.y + (hk ? 0.42 : 0.7) + Math.sin(t * 9 + r.id) * 0.03 * !hk,
    r.z - Math.cos(r.vh) * d
  );
} // the Greifarm sits low and tight on the rear (no hover)
function hitRacer(r, type, src = 'item', by = null, from = null, coins = null) {
  if (prot(r) || r.stun > 0 || r.recover > 0 || r.fin || r.fall) return false;
  if (src === 'item') {
    if (r.hitProt > 0) return false;
    if (hangBlock(r, type, from)) return false;
    r.hitProt = GEM.prot;
  }
  gemLoss(r, coins ?? (type === 'drone' ? PRJ.drone.coins : GEM.loss));
  hitEv(r, by);
  r.stun = DUR[type] * statsOf(r).erholung;
  r.stunType = type;
  r.dDir = 0;
  r.dT = 0;
  r.pick = false;
  r.boost = 0;
  if (type === 'mine' || type === 'drone') {
    r.vy = 5.5;
    r.ground = false;
    r.air = false;
  }
  if (type === 'ball') {
    r.vy = 3.2;
    r.ground = false;
    r.air = false;
  }
  if (type === 'slip') r.slideDir = Math.random() < 0.5 ? -1 : 1;
  hitFx(r, type);
  if (r.me) {
    flash(
      { slip: 'Ausgerutscht!', mine: 'Bumm!', drone: 'Getroffen!', tumble: 'Gerammt!', ball: 'Getroffen!' }[type],
      '#ffd23a'
    );
  }
  return true;
}
// v21.2 hit feel by level (0 light, 1 medium, 2 heavy): camera shake, spark shower, short freeze (player only), own
// sound, annoyed face longer
let HSTOP = 0;
function hitFx(r, type) {
  const lv = DUR[type] < 1 ? 0 : DUR[type] < 1.6 ? 1 : 2;
  const near = r.me || dist2(r, st) < 900;
  r.react = { k: 'flinch', t: 0.5 + 0.35 * lv };
  if (near) {
    sfx('hit_' + type);
    hitBurst(r, type, lv);
  }
  if (r.me) {
    shake = Math.max(shake, [0.1, 0.2, 0.34][lv]);
    if (lv > 0) HSTOP = 0.04 + 0.03 * lv;
  }
}
// v24.7: stick pushed up = thrown ahead (bomb 17 m, oil 12 m); otherwise behind: the bomb is only laid down (3.2 m,
// flat), oil as before
function throwTrap(r, type, fw) {
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  const s = fw ? 1 : -1;
  const d = fw ? (type === 'mine' ? 17 : 12) : type === 'oil' ? 6.5 : type === 'mine' ? 5.5 : 8;
  const from = v3(r.x + s * fx * 1.6, r.ey + 1.4, r.z + s * fz * 1.6);
  const to = v3(r.x + s * fx * d, 0, r.z + s * fz * d);
  to.y = roadY(to.x, to.z, r.idx);
  const mesh = trapModel(type);
  mesh.position.copy(from);
  const t = {
    type,
    mesh,
    from,
    to,
    f: 0,
    state: 'fly',
    age: 0,
    owner: r,
    safe: 1.0,
    arc: !fw && type === 'mine' ? 0.5 : 3
  };
  traps.push(t);
  if (traps.length > 18) {
    const o = traps.shift();
    S.remove(o.mesh);
  }
  if (r.me || dist2(r, st) < 900) sfx('use_' + type);
}
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
// ---------- gems: counter per rider for the running race (0..10) ----------
function gemHud(force) {
  const n = st.gems;
  if (!force && gemHud.n === n) return;
  const up = gemHud.n !== undefined && n > gemHud.n;
  gemHud.n = n;
  $('gemN').textContent = String(n).padStart(2, '0');
  const b = $('gemBox');
  b.classList.toggle('max', n >= GEM.max);
  if (force) {
    b.classList.remove('pop');
    return;
  }
  if (up && n >= GEM.max) flash('10 Edelsteine: Tempo-Bonus!', '#7ff6ff');
}
function gemLoss(r, n = GEM.loss) {
  if (r.fin || r.gems <= 0) return;
  const had = r.gems;
  r.gems = Math.max(0, r.gems - n);
  r.gemLost = had - r.gems;
  if (r.me) {
    gemHud();
    const b = $('gemBox');
    b.classList.remove('lose');
    void b.offsetWidth;
    b.classList.add('lose');
    if (window.__gemLog) window.__gemLog.push(['loss', RACE.t, had, r.gems]);
  }
  if (r.me || dist2(r, st) < 900) spray(SHARD, Math.min(4, had - r.gems), spot(r, 0, 1.2), ['#7ff6ff'], 5, 6, 0.8, 0.3);
}
function gemTick(dt) {
  for (let gk = 0; gk < gems.length; gk++) {
    const g = gems[gk];
    if (g.t > 0) {
      g.t -= dt;
      if (g.t <= 0) g.m.visible = true;
      continue;
    }
    if (!g.m.visible || !RACE.go) continue;
    const gp = g.m.position;
    for (const r of racers) {
      if (r.fin || r.fall) continue;
      const dx = gp.x - r.x;
      const dz = gp.z - r.z;
      if (dx * dx + dz * dz < 3.2 && r.y < 2) {
        g.m.visible = false;
        g.t = 7;
        if (r.gems < GEM.max) r.gems++;
        if (r.me) {
          gemHud();
          beep(1660, 0.08, 0.04);
          if (window.__gemLog) window.__gemLog.push(['pick', RACE.t, r.gems]);
        }
        if (r.me || dist2(r, st) < 900) gemFx(gp, 5);
        break;
      }
    }
  }
}
// ---------- using an item: what happens when the button is pressed ----------
// the rider directly ahead by race progress (Spürkugel target); null when leading
function aheadOf(r) {
  const s = standings();
  const q = s[r.place - 2];
  return q && !q.fin ? q : null;
}
// the front slot; with the look-back button held (player only) a Ringkugel flies backwards and a Spürkugel hunts the
// rider behind
function useItem(r) {
  if (!r.item || r.stun > 0 || !RACE.go || r.fin) return;
  const back = r.me && (lookBack() || aimY() > 0);
  const fwd = r.me && aimY() < 0;
  if ((r.item === 'rball' && !back) || r.item === 'beetle' || r.item === 'hook') {
    if (!aheadOf(r)) {
      if (r.me) flash('Niemand vor dir: Item bleibt in der Hand', '#ffd0c8');
      return;
    }
  }
  if (r.item === 'hook' && aheadOf(r).prog - r.prog > 35) {
    if (r.me) flash('Greifarm: zu weit weg (bis 35 m)', '#ffd0c8');
    return;
  }
  const it = r.item;
  r.item = null;
  if (it === 'turbo') {
    r.boost = Math.max(r.boost, 1.05);
    r.bMul = 1.38;
    r.bCol = '#2fe0c8';
    r.kick = 0.35;
    if (r.me) sfx('turbo', 'item');
  } else if (it === 'oil' || it === 'mine') {
    throwTrap(r, it, fwd);
  } else if (it === 'drone') {
    const lead = standings().find(q => q !== r && !q.fin);
    if (lead) {
      const m = itemModel('drone');
      S.add(m);
      m.position.set(r.x, r.ey + 2.2, r.z);
      drones.push({
        type: 'drone',
        owner: r,
        target: lead,
        prog: r.prog + 2,
        mesh: m,
        phase: 'fly',
        t: 0,
        from: new T.Vector3(),
        lat: latOf(r)
      });
      if (r.me || lead.me || dist2(r, st) < 900) sfx('use_drone');
      if (r.me) flash('Jäger-Drohne auf ' + lead.name + '!', '#7fd0ff');
    }
  } else if (it === 'hammer') {
    r.ham = 0;
    if (r.me || dist2(r, st) < 900) sfx('swing');
  } else if (it === 'comet') {
    r.cap = 3.2;
    r.dDir = 0;
    r.pick = false;
    r.stun = 0;
    if (!r.comet) S.add((r.comet = rocketModel()));
    r.comet.visible = true;
    r.model.B.visible = false;
    if (r.me || dist2(r, st) < 900) sfx('use_comet');
  } else if (it === 'gball' || (it === 'rball' && back)) {
    const d = back ? -1 : 1;
    const hx = Math.sin(r.h) * d;
    const hz = Math.cos(r.h) * d;
    const m = itemModel(it);
    S.add(m);
    balls.push({
      type: it,
      str: true,
      owner: r,
      m,
      x: r.x + hx * 1.9,
      z: r.z + hz * 1.9,
      dx: hx,
      dz: hz,
      v: Math.max(48, r.spd + 18),
      idx: r.idx,
      age: 0,
      bn: 0
    });
    if (r.me || dist2(r, st) < 900) sfx('use_' + it);
  } // v25: Ringkugel and backwards Spürkugel fly straight (no aiming), bounce off the walls, break on the 4th contact
  else if (it === 'rball') {
    const d = back ? -1 : 1;
    const tg = aheadOf(r);
    const m = itemModel('rball');
    S.add(m);
    m.position.set(r.x, r.ey + 0.6, r.z);
    balls.push({
      type: 'rball',
      owner: r,
      target: tg,
      m,
      dir: d,
      prog: r.prog + 5 * d,
      lat: latOf(r),
      phase: 'fly',
      t: 0,
      from: new T.Vector3(),
      idx: r.idx,
      age: 0,
      s0: m.position.clone(),
      v: Math.max(66, r.spd + 22)
    });
    if (r.me || tg.me || dist2(r, st) < 900) sfx('use_rball');
    if (r.me) flash('Spürkugel auf ' + tg.name + '!', '#ff9a8a');
  } else {
    use16(r, it);
  }
  promote(r);
  if (r.me) hudItem();
}

// v24 Bombe: explosion with a small smoke cloud and sparks; hits everyone within ~3 m (the carrier is spared when it
// was carrying it)
function bombBlow(p, owner, skip) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.type === 'rball' && !b.str && dist2(b.m.position, p) < 31 && Math.abs(b.m.position.y - p.y) < 3) {
      shatter(b.m.position, '#ff4a3a');
      if (b.target && b.target.me) flash('Abgewehrt!', '#9ff3ff');
      S.remove(b.m);
      balls.splice(i, 1);
    }
  }
  for (const q of racers)
    if (q !== skip && dist2(q, p) < 31 && Math.abs(q.ey + q.y - p.y) < 3) hitRacer(q, 'mine', 'item', owner, p);
  if (dist2(p, st) < 2500) {
    boom(FXP.set(p.x, p.y + 0.5, p.z), '#ffb020');
    sfx('boom');
  }
}
// ---------- the special items: use, flight, effect, clean-up ----------
const fxM = {
  holo: new T.MeshBasicMaterial({
    color: '#5ff2ff',
    transparent: true,
    opacity: 0.35,
    blending: T.AdditiveBlending,
    depthWrite: false
  }),
  hose: new T.MeshStandardMaterial({ color: '#c98f3a', roughness: 0.4, metalness: 0.7 })
};
const fxG = { hose: new T.CylinderGeometry(0.09, 0.09, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2) };
// v23.5: the beetle sits with its underside on the rear of the target's kart/bike
const BR = new T.Vector3();
const BUG_BACK = 1.25;
const BUG_UP = 0.85;
function bugRear(v, t) {
  return v.set(t.x - Math.sin(t.h) * BUG_BACK, t.ey + t.y + BUG_UP, t.z - Math.cos(t.h) * BUG_BACK);
}
// v24.7 final approach of the homing items: straight at the target at constant speed (always faster than the kart,
// never trailing behind it); o.t / o.ft = time to impact
function homeTo(p, to, v, dt, o, key = 't') {
  const dx = to.x - p.x;
  const dy = to.y - p.y;
  const dz = to.z - p.z;
  const L = Math.hypot(dx, dy, dz);
  const s = v * dt;
  if (L <= s + 0.9) {
    p.copy(to);
    o[key] = 0;
  } else {
    p.x += (dx / L) * s;
    p.y += (dy / L) * s;
    p.z += (dz / L) * s;
    o[key] = (L - 0.9) / v;
  }
}
const X16 = []; // flying v16 items: boomerang, barrel, beetle, hook, curse
const IDUR = { double: 7, beetle: 5, curse: 8, weather: 5 };
// one hit event for pose, minimap, sound and gems (gems are inside hitRacer); blocked hits give no reaction at all
function hitEv(v, by) {
  v.mmWob = 0.6;
  v.react = { k: 'flinch', t: 0.5 };
  if (by && by !== v && !by.fin && !(by.react && by.react.k === 'flinch' && by.react.t > 0))
    by.react = { k: 'cheer', t: 0.9 };
  if (by && by.me && !v.me && !(hitEv.cd > RACE.t)) {
    hitEv.cd = RACE.t + 0.5;
    beep(1320, 0.09, 0.05);
    setTimeout(() => beep(1760, 0.12, 0.05), 90);
  }
  if (window.__hitLog) window.__hitLog.push([RACE.t, v.id, by ? by.id : -1]);
}
// effect without a spin (mirror beetle, horn push): same blocking rules as an item hit, same event, no gem loss
function affect(v, by) {
  if (prot(v) || v.fin || v.fall) return false;
  hitEv(v, by);
  return true;
}
function decoyHit(r) {
  if (!(r.decoy > 0) || Math.random() >= 0.3) return false;
  r.decoy = 0;
  if (r.me || dist2(r, st) < 2500) {
    shatter(v3(r.x + 1.6, r.ey + r.y + 1, r.z), '#5ff2ff');
    sfx('pop');
  }
  if (r.me) flash('Doppel-Ich hat es abgefangen!', '#9ff3ff');
  return true;
}
function srDone(d) {
  RACE.srBusy = d + 20;
}
function use16(r, it) {
  const me = r.me;
  const near = me || dist2(r, st) < 900;
  switch (it) {
    case 'turbo3':
      r.boost = Math.max(r.boost, 1.05);
      r.bMul = 1.38;
      r.bCol = '#2fe0c8';
      r.kick = 0.35;
      if (me) sfx('turbo', 'item');
      r.icount = (r.icount || 3) - 1;
      if (r.icount > 0) {
        r.item = 'turbo3';
        if (me) hudItem();
        else r.ai.useT = 1 + Math.random() * 1.5;
      }
      break;
    case 'double':
      r.decoy = IDUR.double;
      if (near) sfx('shield');
      break;
    case 'fakebox':
      throwTrap(r, it);
      break;
    case 'beetle': {
      const tg = aheadOf(r);
      if (!tg) break;
      const m = itemModel('beetle');
      S.add(m);
      m.position.set(r.x, r.ey + r.y + 1.6, r.z);
      X16.push({
        k: 'beetle',
        owner: r,
        target: tg,
        m,
        prog: r.prog + 5,
        lat: latOf(r),
        phase: 'fly',
        t: 0,
        from: new T.Vector3(),
        s0: m.position.clone(),
        v: Math.max(72, r.spd + 24)
      });
      if (near || tg.me) sfx('use_beetle');
      if (me) flash('Spiegelkäfer auf ' + tg.name + '!', '#9ff3e0');
      break;
    }
    case 'hook': {
      const tg = aheadOf(r);
      if (!tg) break;
      const m = new T.Mesh(fxG.hose, fxM.hose);
      m.frustumCulled = false;
      S.add(m);
      X16.push({ k: 'hook', owner: r, target: tg, m, phase: 'final', t: 0 });
      if (near || tg.me) sfx('use_hook');
      break;
    }
    case 'curse': {
      const tg = standings().find(q => q !== r && !q.fin);
      if (!tg) break;
      const m = itemModel('curse');
      S.add(m);
      m.position.set(tg.x, tg.ey + tg.y + CURSE_HEAD, tg.z);
      m.scale.setScalar(0.01);
      RACE.cChain = new Set([r.id, tg.id]);
      X16.push({ k: 'curse', owner: r, target: tg, m, phase: 'final', t: PRJ.curse.fin });
      RACE.srBusy = 999;
      sfx('use_curse');
      flash('Königsfluch auf ' + tg.name + '!', '#e0b3ff');
      break;
    }
    case 'weather':
      RACE.rain = IDUR.weather;
      RACE.rainBy = r;
      srDone(IDUR.weather);
      sfx('use_weather');
      flash(me ? 'Wetterumschwung: nur du hast Grip!' : 'Regen! Weniger Grip', '#9fb8ff');
      break;
  }
}
// flights of the new items; called once per step after the other projectiles
function step16(dt) {
  for (let i = X16.length - 1; i >= 0; i--) {
    const o = X16[i];
    o.t += dt;
    let dead = false;
    if (o.k === 'beetle') {
      const tg = o.target;
      itemMove(o.m, o.t);
      if (o.phase === 'ride') {
        if (!(tg.invert > 0) || tg.fall || tg.fin) {
          dead = true;
          if (dist2(tg, st) < 2500) burst(o.m.position, '#2a8f86');
        } else {
          bugRear(o.m.position, tg);
          o.m.rotation.y = tg.h;
          o.m.position.y += Math.sin(o.t * 9) * 0.04;
        }
      } else if (!tg || tg.fin) {
        dead = true;
      } else if (o.phase === 'fly') {
        o.prog += o.v * dt;
        const gap = tg.prog - o.prog;
        o.lat += (latOf(tg) - o.lat) * Math.min(1, dt * 3);
        const fi = ((((o.prog % LEN) + LEN) % LEN) / LEN) * N;
        const j = Math.floor(fi);
        o.m.position.copy(at(j, o.lat, 1.8));
        // v24.7 leaves the kart straight ahead, never behind it
        if (o.t < 0.2) o.m.position.lerpVectors(o.s0, o.m.position, o.t / 0.2);
        o.m.rotation.y = yawAt(j);
        if (gap < 26) {
          o.phase = 'final';
          o.t = 0;
          o.ft = PRJ.beetle.fin;
          o.from.copy(o.m.position);
        }
      } else {
        bugRear(BR, tg);
        homeTo(o.m.position, BR, o.v, dt, o, 'ft');
        o.m.rotation.y += (tg.h - o.m.rotation.y) * Math.min(1, dt * 6);
        if (o.ft <= 0) {
          if (!decoyHit(tg) && affect(tg, o.owner)) {
            tg.invert = IDUR.beetle;
            tg.invN = 0;
            tg.invS = 0;
            o.phase = 'ride';
            o.t = 0;
            if (tg.me) {
              sfx('hit');
              flash('Spiegelkäfer! Lenkung vertauscht: schnell hin und her schütteln', '#9ff3e0');
            }
          } else {
            dead = true;
            if (dist2(tg, st) < 2500) burst(o.m.position, '#2a8f86');
          }
        }
      }
    } else if (o.k === 'hook') {
      const w = o.owner;
      const tg = o.target;
      if (tg.fin || w.fin || w.fall || tg.fall) {
        dead = true;
      } else {
        const tl = PRJ.hook.fin - o.t;
        const sx = Math.sin(w.vh);
        const cz = Math.cos(w.vh);
        // v24.6 Greifarm (v24.7: from the kart front): the arm leaves the kart, the hose grows towards the rider ahead
        // (claw head at its tip), the claw closes, hose and claw are pulled back
        const a = v3(w.x + sx * 1.7, w.ey + w.y + 1, w.z + cz * 1.7);
        const b = v3(tg.x, tg.ey + tg.y + 1.2, tg.z);
        if (tl > 0) o.b = b;
        else b.copy(o.b || b);
        const d = a.distanceTo(b);
        const u = -tl;
        const ez = x => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        };
        const ext = tl > 0 ? ez(o.t / 0.45) : 1 - ez((u - 0.15) / 0.3);
        const len = Math.max(0.1, d * ext);
        if (!o.h) {
          o.h = itemModel('hook');
          S.add(o.h);
        }
        o.m.position.copy(a);
        o.m.lookAt(b);
        o.m.scale.set(1, 1, Math.max(0.1, len - 0.5));
        o.h.position.copy(a).lerp(b, len / d);
        o.h.lookAt(b);
        itemMove(o.h, o.t, u > 0 ? Math.max(0, 1 - u / 0.12) : 1);
        o.left = tl;
        if (tl <= 0 && !o.done) {
          o.done = true;
          if (!decoyHit(tg) && affect(tg, w)) {
            const k = tg.item && tg.roll <= 0 ? tg.item : null;
            if (k) {
              const n = tg.icount;
              tg.item = null;
              tg.icount = 0;
              if (tg.me) {
                hudItem();
                flash(w.name + ' hat dein Item geklaut!', '#ff9a8a');
              }
              if (w.roll <= 0 && grant(w, k, k === 'turbo3' ? Math.max(1, n) : 0) && w.me) {
                hudItem();
                sfx('lock');
              }
            }
            w.spd = Math.min(w.spd + 6, MAX * 1.15);
            if (dist2(w, st) < 2500) {
              sfx('clang');
              for (let q = 0; q < 6; q++) trailFx(FXP.lerpVectors(a, b, q / 6), '#7fffd0');
            }
          }
        }
        if (u > 0.45) dead = true;
      }
    } else if (o.k === 'curse') {
      const tg = o.target;
      if (o.phase === 'ride') {
        if (!(tg.curse > 0) || tg.fin) {
          dead = true;
          srDone(0);
        } else {
          if (o.on !== tg) {
            o.on = tg;
          }
          o.m.scale.setScalar(1);
          o.m.position.set(tg.x, tg.ey + tg.y + CURSE_HEAD + Math.sin(o.t * 3) * 0.18, tg.z);
          o.m.rotation.y += dt * 2;
        }
      } else if (tg.fin) {
        dead = true;
        srDone(0);
      } else {
        o.ft = (o.ft ?? PRJ.curse.fin) - dt;
        o.left = o.ft;
        const k = 1 - Math.max(0, o.ft) / PRJ.curse.fin;
        const e = k * k * (3 - 2 * k);
        o.m.position.set(tg.x, tg.ey + tg.y + CURSE_HEAD, tg.z);
        o.m.scale.setScalar(0.36 + 0.64 * e);
        o.m.rotation.y += dt * 6; // v24.7 teleport: pops up above the target at once
        if (o.ft <= 0) {
          if (affect(tg, o.owner)) {
            tg.curse = IDUR.curse;
            o.phase = 'ride';
            o.target = tg;
            sfx('boom');
            if (tg.me) flash('Königsfluch: schwer und langsamer. Ramm jemanden, um ihn loszuwerden!', '#e0b3ff');
          } else {
            dead = true;
            srDone(0);
            if (dist2(tg, st) < 2500) shatter(o.m.position, '#b34dff');
          }
        }
      }
    }
    if (dead) {
      S.remove(o.m);
      if (o.h) S.remove(o.h);
      X16.splice(i, 1);
    }
  }
  // v21.2 trails: comet rainbow, Spürkugel red sparks, drone blue glints
  for (const r of racers) if (r.cap > 0 && dice() < 0.8) cometFx(r);
  for (const b of balls)
    if (inView(b.m.position, 60)) trailFx(b.m.position, b.type === 'gball' ? '#5cf07a' : '#ff6a5a');
  for (const d of drones) if (dice() < 0.6 && inView(d.mesh.position, 60)) trailFx(d.mesh.position, '#7fd0ff');
  // the curse jumps to whoever the cursed rider bumps (crown follows: the ride object reads the new target)
  if (RACE.rain > 0) {
    RACE.rain -= dt;
    if (RACE.rain <= 0) RACE.rainBy = null;
  }
  if (RACE.srBusy > 0 && RACE.srBusy < 900) RACE.srBusy -= dt;
}
const CURSE_HEAD = 3.3; // v24.7 crown floats above rider and vehicle (height above the ground point)
function passCurse(a, b) {
  if (!(a.curse > 0) || b.curse > 0 || a.cCd > RACE.t || b.fin || RACE.cChain?.has(b.id)) return;
  RACE.cChain?.add(b.id);
  b.curse = a.curse;
  a.curse = 0;
  b.cCd = RACE.t + 1;
  const o = X16.find(x => x.k === 'curse' && x.target === a);
  if (o) o.target = b;
  if (a.me || b.me) {
    sfx('clang');
    flash(a.me ? 'Fluch weitergegeben!' : 'Du hast den Königsfluch!', '#e0b3ff');
  }
}
// ---------- two item slots: front = used by the button, back = moves up as soon as the front is free ----------
// a bot gets its own wait before it uses the item (its "plan"); the hammer is used by the hammer logic itself (a.hamAt)
function aiArm(r, k) {
  const a = r.ai;
  a.hamAt = null;
  a.useT =
    k === 'turbo'
      ? 0.3 + Math.random() * 1.7
      : k === 'oil' || k === 'mine'
        ? 8 + Math.random() * 7
        : k === 'hammer'
          ? 1e9
          : k === 'gball'
            ? 0.8 + Math.random() * 2
            : k === 'double'
              ? 2 + Math.random() * 6
              : k === 'fakebox'
                ? 6 + Math.random() * 8
                : 0.5 + Math.random() * 1.8;
}
// puts an item into the first free slot; false when both are full
function grant(r, k, n = 0) {
  if (!r.item) {
    r.item = k;
    r.icount = n;
  } else if (!r.item2) {
    r.item2 = k;
    r.icount2 = n;
  } else {
    return false;
  }
  if (!r.me && r.item === k) aiArm(r, k);
  return true;
}
function promote(r) {
  if (r.item || !r.item2) return false;
  r.item = r.item2;
  r.icount = r.icount2;
  r.item2 = null;
  r.icount2 = 0;
  if (!r.me) aiArm(r, r.item);
  return true;
}
// v21.2 fairness: far behind the leader counts as a worse place (stronger items), the box draw itself stays the weight
// table
function fairPlace(r) {
  const lead = standings()[0];
  if (!lead || lead === r || r.fin) return r.place;
  const g = lead.prog - r.prog;
  return Math.min(12, r.place + (g > 220 ? 3 : g > 110 ? 1 : 0));
}
function giveItem(r, two) {
  r.roll = 1.15;
  const gp = Math.max(0, (standings()[0]?.prog || 0) - r.prog);
  r.rollItem = drawItem(fairPlace(r), [r.item, r.item2], Math.random, r.place, gp, r.lap);
  r.rollItem2 = two && !r.item ? drawItem(fairPlace(r), [r.rollItem], Math.random, r.place, gp, r.lap) : null;
  if (r.rollItem === 'drone' || r.rollItem2 === 'drone') RACE.droneN = (RACE.droneN | 0) + 1;
  r.rollPlace = r.place;
  if (r.me) {
    sfx('pickup');
    rollUI.t = 0;
    rollUI.last = -1;
  }
}

// the item wheel turns after a box; when it stops the item is his
function rollStep(dt) {
  for (const r of racers) {
    if (r.roll > 0) {
      r.roll -= dt;
      if (r.roll <= 0) {
        const first = r.rollItem;
        const second = r.rollItem2;
        r.rollItem = r.rollItem2 = null;
        for (const k of [first, second]) if (k) grant(r, k, k === 'turbo3' ? 3 : 0);
        if (IG[first] === 'S') RACE.srBusy = 999;
        if (r.me) {
          sfx('lock');
          hudItem();
        }
      }
    }
    if (promote(r) && r.me) hudItem();
  }
}
// ---------- traps on the road: oil, bomb and fake box; and the bomb that hangs behind somebody ----------
function trapsStep(dt) {
  // whoever bumps into a hanging bomb from behind sets it off
  for (const r of racers) {
    if (r.item !== 'mine' || r.fall || r.fin) continue;
    const fx = Math.sin(r.vh);
    const fz = Math.cos(r.vh);
    const hangs = v3(r.x - fx * 1.9, r.ey + r.y + 0.7, r.z - fz * 1.9);
    if (
      racers.some(
        q =>
          q !== r &&
          !q.fall &&
          !q.fin &&
          dist2(q, hangs) < 3.2 &&
          (q.x - r.x) * fx + (q.z - r.z) * fz < -0.4 &&
          Math.abs(q.ey + q.y - hangs.y) < 1.6
      )
    ) {
      bombBlow(hangs, r, r);
      r.item = null;
      r.icount = 0;
      if (r.me) {
        promote(r);
        hudItem();
      }
    }
  }
  for (let i = traps.length - 1; i >= 0; i--) {
    const t = traps[i];
    t.age += dt;
    if (t.state === 'fly') {
      trapFly(t, dt);
    } else if (trapGone(t, dt)) {
      S.remove(t.mesh);
      traps.splice(i, 1);
    }
  }
}

// thrown in an arc to its place
function trapFly(t, dt) {
  const f = (t.f = Math.min(1, t.f + dt / 0.45));
  t.mesh.position.set(
    t.from.x + (t.to.x - t.from.x) * f,
    t.from.y * (1 - f) + t.to.y * f + (t.arc ?? 3) * f * (1 - f),
    t.from.z + (t.to.z - t.from.z) * f
  );
  if (f >= 1) {
    t.state = 'set';
    t.mesh.position.y = t.to.y;
    t.mesh.userData.land?.();
    if (t.type === 'oil' && dist2(t.mesh.position, st) < 900) sfx('splat');
  }
}

function trapGone(t, dt) {
  const p = t.mesh.position;
  const blow = () => {
    bombBlow(p.clone(), t.owner, null);
    return true;
  };
  t.safe -= dt;
  if (t.type === 'mine') {
    t.mesh.scale.setScalar(1 + Math.max(0, t.age - 1.2) * 0.12 * Math.sin(t.age * 22));
    if (t.age >= 2.5) return blow();
  } // a thrown bomb goes off by itself
  if (t.age > 28) return true;
  if (t.type === 'fakebox') t.mesh.rotation.y += dt * 1.2;
  if (t.type === 'mine' && balls.some(b => b.type === 'rball' && !b.str && b.m.position.distanceToSquared(p) < 7))
    return blow(); // a homing ball flies into it
  const reach = t.type === 'oil' ? 1.7 : 2.1;
  const r = racers.find(r => !(r === t.owner && t.safe > 0) && dist2(r, p) < reach && r.y < 1);
  if (!r) return false;
  if (t.type === 'mine') return blow();
  if (t.type === 'oil') {
    hitRacer(r, 'slip', 'item', t.owner);
  } else {
    hitRacer(r, 'tumble', 'item', t.owner, null, 5);
    if (dist2(p, st) < 2500) {
      shatter(FXP.copy(p).setY(p.y + 1), '#ff5fa2');
      sfx('pop');
    }
  }
  return true;
}
// ---------- everything that flies at somebody: hunter drone, straight ball, homing ball; and the hammer that breaks it ----------
const heard = p => dist2(p, st) < 2500; // near enough for the player to hear it
// which homing thing reaches a racer first, and when (warning, hammer, double)
function incoming() {
  for (const r of racers) r.inc = null;
  const note = (r, type, t, p) => {
    if (!r.inc || t < r.inc.t) r.inc = { type, t, p };
  };
  for (const d of drones) if (d.phase === 'final') note(d.target, 'drone', d.t, d);
  for (const b of balls) if (b.type === 'rball' && b.phase === 'final') note(b.target, 'rball', b.t, b);
  for (const o of X16)
    if (o.phase === 'final') {
      const t = o.k === 'beetle' ? o.ft : (o.left ?? PRJ[o.k].fin);
      if (t > 0) note(o.target, o.k, t, o);
    }
}

function flyersStep(dt) {
  for (let i = drones.length - 1; i >= 0; i--)
    if (droneStep(drones[i], dt)) {
      S.remove(drones[i].mesh);
      drones.splice(i, 1);
    }
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.age += dt;
    const end = b.str ? ballStraight(b, dt) : ballHoming(b, dt);
    if (end) {
      burst(b.m.position, b.type === 'gball' ? '#5cf07a' : '#ff6a5a');
      if (heard(b.m.position)) sfx('pop');
      S.remove(b.m);
      balls.splice(i, 1);
    }
  }
}

// a place along the lap given in metres: track point (with its fraction)
const lapPoint = prog => ((((prog % LEN) + LEN) % LEN) / LEN) * N;

// flies along the track to the leader, circles above for three seconds, dives. Only the hammer stops it; whoever is
// close is hit too.
function droneStep(d, dt) {
  const aim = d.target;
  const p = d.mesh.position;
  if (aim.fin) return true;
  if (d.phase === 'fly') {
    d.prog += 62 * dt;
    const gap = aim.prog - d.prog;
    const i = Math.floor(lapPoint(d.prog));
    d.lat += (latOf(aim) - d.lat) * Math.min(1, dt * 2);
    p.copy(at(i, d.lat, 2.4));
    d.mesh.rotation.y = yawAt(i);
    if (gap < 26) {
      d.phase = 'final';
      d.t = PRJ.drone.fin;
      d.from.copy(p);
    }
    return false;
  }
  d.t -= dt;
  const k = 1 - Math.max(0, d.t) / PRJ.drone.fin;
  const near = sm(k / 0.3);
  const dive = Math.max(0, (k - 0.86) / 0.14);
  const turn = k * 16;
  const wide = 2.6 * near * (1 - dive);
  const ground = aim.ey + aim.y;
  p.set(
    d.from.x + (aim.x - d.from.x) * near + Math.cos(turn) * wide,
    (d.from.y + (ground + 3.4 + Math.sin(k * 20) * 0.25 - d.from.y) * near) * (1 - dive) + (ground + 1.6) * dive,
    d.from.z + (aim.z - d.from.z) * near + Math.sin(turn) * wide
  );
  d.mesh.rotation.y = -turn + Math.PI / 2;
  d.mesh.rotation.z = 0.25 * (1 - dive);
  if (d.t > 0) return false;
  hitRacer(aim, 'drone', 'item', d.owner);
  for (const q of racers)
    if (
      q !== aim &&
      q !== d.owner &&
      !q.fin &&
      Math.hypot(q.x - aim.x, q.z - aim.z) < PRJ.drone.rad &&
      Math.abs(q.ey + q.y - aim.ey - aim.y) < 4
    )
      hitRacer(q, 'drone', 'item', d.owner);
  boom(p.clone(), '#3a8bff');
  if (heard(aim)) sfx('boom');
  return true;
}

// thrown along the nose: glides over the road and bounces off the walls three times
function ballStraight(b, dt) {
  const parts = Math.max(1, Math.ceil((dt * b.v) / 1.2));
  let lat = 0;
  let end = false;
  for (let s = 0; s < parts && !end; s++) {
    b.x += (b.dx * b.v * dt) / parts;
    b.z += (b.dz * b.v * dt) / parts;
    b.idx = nearestXZ(b.x, b.z, b.idx);
    const p = P[b.idx];
    const n = NL[b.idx];
    const wall = WL[b.idx];
    lat = (b.x - p.x) * n.x + (b.z - p.z) * n.z;
    if (b.age > 8) {
      end = true;
      break;
    }
    if (Math.abs(lat) > wall - 0.5) {
      if (++b.bn > 3) {
        end = true;
        break;
      }
      const over = lat - Math.sign(lat) * (wall - 0.7);
      const into = b.dx * n.x + b.dz * n.z;
      b.x -= n.x * over;
      b.z -= n.z * over;
      b.dx -= 2 * into * n.x;
      b.dz -= 2 * into * n.z;
      const l = Math.hypot(b.dx, b.dz) || 1;
      b.dx /= l;
      b.dz /= l;
      if (heard(b)) {
        sfx('bounce');
        burst(v3(b.x, EL[b.idx] + 0.6, b.z), '#5cf07a');
      }
    }
    const hit = racers.find(
      q => !((q === b.owner && b.age < 0.6) || q.fin) && (q.x - b.x) ** 2 + (q.z - b.z) ** 2 < PRJ.ballR2 && q.y < 1.6
    );
    if (hit) {
      hitRacer(hit, 'ball', 'item', b.owner, b);
      end = true;
    }
  }
  const y = EL[b.idx] + rampH(b.idx, lat) + 1 + Math.sin(b.age * 6) * 0.04;
  b.gy = b.gy === undefined ? y : b.gy + (y - b.gy) * Math.min(1, dt * 14); // it hovers, steps are smoothed out
  b.m.position.set(b.x, b.gy, b.z);
  b.m.rotation.y = Math.atan2(b.dx, b.dz);
  return end;
}

// follows the track to the racer ahead, then straight at him
function ballHoming(b, dt) {
  const aim = b.target;
  const p = b.m.position;
  if (!aim || aim.fin) return true;
  if (b.phase === 'fly') {
    b.prog += b.dir * b.v * dt;
    const gap = b.dir * (aim.prog - b.prog);
    b.lat += (latOf(aim) - b.lat) * Math.min(1, dt * 3);
    b.idx = Math.floor(lapPoint(b.prog));
    const way = at(b.idx, b.lat + Math.sin(b.age * 7) * 1.1 * Math.min(1, b.age), 1);
    if (b.age < 0.2) p.lerpVectors(b.s0, way, b.age / 0.2);
    else p.copy(way);
    b.m.rotation.y = yawAt(b.idx);
    if (gap < 30) {
      b.phase = 'final';
      b.t = PRJ.rball.fin;
      b.from.copy(p);
    }
    return false;
  }
  homeTo(p, v3(aim.x, aim.ey + aim.y + 1, aim.z), b.v, dt, b);
  b.m.rotation.y = Math.atan2(aim.x - p.x, aim.z - p.z);
  if (b.t > 0) return false;
  if (!decoyHit(aim)) hitRacer(aim, 'ball', 'item', b.owner, p);
  return true;
}

// the swing: for .3 s it breaks what comes flying at the swinger, then it hits the ground and everybody around
function hammerStep(dt) {
  for (const r of racers) {
    if (r.ham < 0) continue;
    r.ham += dt;
    if (r.ham > 0.08 && r.ham < 0.38) {
      const broken = (p, colour) => {
        shatter(p, colour);
        if (heard(r)) sfx('clang');
        if (r.me) flash('Abgewehrt!', '#9ff3ff');
      };
      for (let i = drones.length - 1; i >= 0; i--) {
        const d = drones[i];
        if (d.target === r && d.phase === 'final' && d.t <= PRJ.drone.hw) {
          broken(d.mesh.position, '#3a8bff');
          S.remove(d.mesh);
          drones.splice(i, 1);
        }
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.type === 'rball' && !b.str && b.target === r && b.phase === 'final') {
          broken(b.m.position, '#ff4a3a');
          S.remove(b.m);
          balls.splice(i, 1);
        }
      }
      incoming();
    }
    if (r.ham > 0.18 && !r.hamHit) {
      r.hamHit = true;
      const p = v3(r.x, r.ey + r.y + 0.3, r.z);
      for (const q of racers)
        if (q !== r && !q.fin && !q.fall && dist2(q, p) < HAM_R * HAM_R && Math.abs(q.ey + q.y - p.y) < 3)
          hitRacer(q, 'ball', 'item', r, p, 4);
      if (heard(r)) {
        hammerFx(r, p);
        sfx('boom');
      }
    }
    if (r.ham > 0.5) {
      r.ham = -1;
      r.hamHit = false;
    }
  }
}
// ---------- AI: medium. own lines, pads/ramps by choice, dodges what it sees, sometimes errs ----------
function aiCtl(r, dt) {
  const a = r.ai;
  a.t += dt;
  const lat = latOf(r);
  let to = a.line * 0.8 + Math.sin(RACE.t * a.wf + a.ph) * 1.8;
  const cA = CURV[idw(r.idx + 40)];
  to -= Math.sign(cA) * Math.min(1, Math.abs(cA) * 70) * a.inside;
  if (a.wide > 0) {
    a.wide -= dt;
    to = a.wideO;
  } else if (Math.random() < dt * a.err) {
    a.wide = 0.8 + Math.random() * 1.2;
    const sd = Math.sign(cA) || 1;
    a.wideO = Math.max(-W + 0.5, Math.min(W - 0.5, lat + sd * (4 + Math.random() * 3)));
  }
  let fixed = false;
  if (!r.item2 && r.roll <= 0)
    for (const row of ROWS) {
      const d = idw(row - r.idx);
      if (d > 6 && d < 80) {
        if (a.boxRow !== row) {
          a.boxRow = row;
          a.boxGo = Math.random() < a.boxSkill;
          let best = 1e9;
          for (const b of boxes)
            if (b.i === row && b.t <= 0) {
              const e = Math.abs(b.o - lat) + Math.random() * 2.5;
              if (e < best) {
                best = e;
                a.boxO = b.o;
              }
            }
        }
        if (a.boxGo) {
          to = a.boxO;
          fixed = true;
        }
      }
    }
  if (!fixed)
    for (const pd of SEC.pads) {
      const d = idw(pd.i - r.idx);
      if (d > 8 && d < 90) {
        if (a.padI !== pd.i) {
          a.padI = pd.i;
          a.padGo = Math.random() < a.padSkill;
        }
        if (a.padGo) {
          to = pd.o;
          fixed = true;
        }
      }
    }
  if (!fixed)
    for (const rm of SEC.ramps) {
      const d = idw(rm.i0 - r.idx);
      if (d > 4 && d < 110) {
        if (a.rampI !== rm.i0) {
          a.rampI = rm.i0;
          a.rampGo = Math.random() < a.rampSkill;
        }
        if (a.rampGo) {
          to = (rm.o0 + rm.o1) / 2;
          fixed = true;
        }
      }
    }
  // overtaking: pick the free side of a rider just ahead
  if (a.pass > 0) {
    a.pass -= dt;
    if (!fixed) to = a.passO;
  } else {
    for (const q of racers) {
      if (q === r) continue;
      const dd = q.prog - r.prog;
      if (dd > 0 && dd < 9) {
        const ql = latOf(q);
        if (Math.abs(ql - lat) < 1.9) {
          const side = ql > lat ? -1 : 1;
          const o = ql + side * 2.8;
          a.passO = Math.abs(o) < W - 1 ? o : ql - side * 2.8;
          a.pass = 1.2;
          if (!fixed) to = a.passO;
          break;
        }
      }
    }
  }
  // dodge visible obstacles: residents and traps on the line
  if (Math.random() < a.sight) {
    to = TRACK.aiDodge(r, lat, to);
    for (const t of traps) {
      if (t.state !== 'set' || t.owner === r) continue;
      const ti = nearestXZ(t.mesh.position.x, t.mesh.position.z, r.idx);
      const d = idw(ti - r.idx);
      if (d > 3 && d < 55) {
        const n = NL[ti];
        const tl = (t.mesh.position.x - P[ti].x) * n.x + (t.mesh.position.z - P[ti].z) * n.z;
        if (Math.abs(tl - to) < 2.2) {
          to = tl + (to > tl ? 2.7 : -2.7);
          break;
        }
      }
    }
  }
  to = TRACK.aiLane(r, a, lat, to);
  // traps: drop them on the follower's line
  if ((r.item === 'oil' || r.item === 'mine' || r.item === 'fakebox') && r.roll <= 0) {
    for (const q of racers) {
      const dd = r.prog - q.prog;
      if (q !== r && dd > 3 && dd < 26) {
        to = latOf(q);
        break;
      }
    }
  }
  to = Math.max(-W + 0.8, Math.min(W - 0.8, to));
  const j = r.idx + 16 + Math.round(r.spd * 0.3);
  const tp = at(j, to);
  const e = wrap(Math.atan2(tp.x - r.x, tp.z - r.z) - r.vh);
  let steer = Math.max(-1, Math.min(1, e * 2.6 + (Math.random() - 0.5) * 0.08));
  let drift = false;
  // Ringkugel: line the bike up on a rider ahead before throwing
  // (only on straighter parts, and never further towards an edge that is already close: aiming used to pin riders to
  // the tunnel wall)
  if (r.item === 'gball' && r.roll <= 0 && a.useT <= 0 && Math.abs(CURV[idw(r.idx + 20)]) < 1 / 160) {
    let best = null;
    let bd = 1e9;
    for (const q of racers) {
      if (q === r || q.fin) continue;
      const dx = q.x - r.x;
      const dz = q.z - r.z;
      const d = Math.hypot(dx, dz);
      if (d > 7 && d < 38) {
        const ang = wrap(Math.atan2(dx, dz) - r.h);
        if (Math.abs(ang) < 0.45 && d < bd) {
          bd = d;
          best = ang;
        }
      }
    }
    if (best !== null) {
      const s2 = Math.max(-1, Math.min(1, steer * 0.35 - best * 3.2));
      if (!(Math.abs(lat) > W - 3.5 && s2 * lat > 0)) steer = s2;
    }
  }
  // close to a wall: steer away from it (steer > 0 is left, lat > 0 is the left side)
  if (Math.abs(lat) > WL[r.idx] - 2.6) steer = Math.max(-1, Math.min(1, steer - Math.sign(lat) * 0.7));
  // drift-turbos in real bends only, in the bend's direction
  const cD = CURV[idw(r.idx + 25)];
  a.driftCool -= dt;
  if (a.drift > 0) {
    a.drift -= dt;
    drift = true;
    if (a.drift > a.driftLen - 0.3) steer = -Math.sign(a.dSign) * 0.7;
    if (Math.abs(cD) < 1 / 200 && a.drift < a.driftLen - 1) a.drift = 0;
  } else if (
    a.driftCool <= 0 &&
    !a.boxGo &&
    r.spd > 26 &&
    r.stun <= 0 &&
    Math.abs(cD) > 1 / 110 &&
    r.ground &&
    TRACK.aiDrift(r.idx)
  ) {
    a.dSign = Math.sign(cD);
    a.driftLen = a.drift = 2.4 + Math.random() * 2.6;
    a.driftCool = 2 + Math.random() * 3.5;
    drift = true;
    steer = -a.dSign * 0.7;
  }
  // mirror beetle on board: after a moment of surprise it is shaken off (hard left, hard right ...), beside an open
  // edge at once
  if (r.invert > 0) {
    a.bug = (a.bug || 0) + dt;
    if (a.bug > (EDGE.near(r.idx) ? 0.2 : 1.3) + a.react) {
      steer = Math.floor(a.bug / 0.2) % 2 ? 1 : -1;
      drift = false;
    }
  } else {
    a.bug = 0;
  }
  // tricks off ramps (landing boost) — not always
  if (r.air && !r.trick && r.airT > 0.06) {
    if (a.trickWait === 0) a.trickWait = Math.random() < a.trickSkill ? 0.05 + Math.random() * 0.15 : -1;
    if (a.trickWait > 0 && r.airT > a.trickWait) {
      return { steer: 0, drift: false, gas: true, trick: true };
    }
  }
  if (r.ground) a.trickWait = 0;
  // items
  if (r.item && r.stun <= 0) {
    const k = r.item;
    a.useT -= dt;
    let use = a.useT <= 0;
    if (k === 'oil' || k === 'mine' || k === 'fakebox') {
      for (const q of racers) {
        const dd = r.prog - q.prog;
        if (q !== r && dd > 3 && dd < 18 && Math.random() < dt * 1.2) {
          use = true;
          break;
        }
      }
    }
    const inc = r.inc;
    if (k === 'double' && inc) use = true;
    if (k === 'curse' && r.place === 1) use = false;
    if (k === 'hook') {
      const q = aheadOf(r);
      use = use && !!q && q.prog - r.prog < 30 && (!!q.item || a.useT < -5);
    }
    // Turbo-Kapsel: on a straight, with a free line ahead; in the tunnel wait if the line is blocked
    if ((k === 'turbo' || k === 'turbo3') && use) {
      const curvy = Math.abs(CURV[idw(r.idx + 30)]) > 1 / 70;
      let blocked = false;
      for (const q of racers) {
        if (q === r) continue;
        const dd = q.prog - r.prog;
        if (dd > 0 && dd < 14 && Math.abs(latOf(q) - lat) < 2.2) blocked = true;
      }
      if ((curvy || blocked) && a.useT > -4) use = false;
    }
    if (k === 'hammer') {
      use = false;
      if (inc && PRJ[inc.type].hw > 0) {
        if (a.hamFor !== inc.p) {
          a.hamFor = inc.p;
          const hw = PRJ[inc.type].hw;
          const x = Math.random();
          a.hamAt =
            x < 0.8
              ? 0.14 + Math.random() * (hw + 0.12) + a.react * 0.2
              : x < 0.9
                ? hw + 0.45 + Math.random() * 0.3
                : Math.random() * 0.05;
        }
        if (inc.t <= a.hamAt) use = true;
      }
    }
    if (k === 'gball') {
      const ready = a.useT <= 0;
      use = false;
      if (ready)
        for (const q of racers) {
          if (q === r || q.fin) continue;
          const dx = q.x - r.x;
          const dz = q.z - r.z;
          const d = Math.hypot(dx, dz);
          if (d > 7 && d < 34) {
            const ang = Math.abs(wrap(Math.atan2(dx, dz) - r.h));
            if (ang < 0.07 + Math.random() * 0.06) {
              use = true;
              break;
            }
          }
        }
      if (a.useT < -6) use = true;
    }
    if (k === 'rball' || k === 'beetle') use = use && !!aheadOf(r);
    if (use) useItem(r);
  }
  return { steer, drift, gas: true };
}
// ---------- Kronenwächter: a small propeller robot of its own (not one of the twelve riders) ----------
// Before the start he shows the countdown 3-2-1 above the grid (from the race clock) and flies off upwards. After a real
// fall he catches the rider, lifts him and sets him down on the right level, facing the way to drive (about 2 s). There
// is a small pool of them, so several falls at once work.
const GUARD = { list: [], cdG: null, catchT: 0.5 };
function mkGuard() {
  const g = new T.Group();
  const b = new T.Group();
  g.add(b);
  itemPart('waechter', b);
  const rot = [-1, 1].map(s => {
    const o = itemJoint('drohne_rotor', b, s * 1.7, 0.4, 0);
    o.scale.setScalar(2.8);
    return o;
  });
  const claws = [-1, 1].map(s => {
    const o = itemJoint('waechter_kralle', b, s * 0.34, -0.58, 0);
    o.scale.x = s;
    return o;
  });
  const board = new T.Group();
  b.add(board);
  itemPart('waechter_tafel', board);
  board.visible = g.visible = false;
  const lamps = [-0.6, 0, 0.6].map(x =>
    add(
      new T.SphereGeometry(0.2, 16, 10),
      new T.MeshStandardMaterial({ color: '#2a1a30', emissive: '#ff2020', emissiveIntensity: 0 }),
      board,
      x,
      -1.35,
      0.12,
      false
    )
  );
  S.add(g);
  return { g, b, rot, claws, lamps, board, r: null, rel: -1, from: new T.Vector3(), to: new T.Vector3() };
}
function guardInit() {
  if (!GUARD.list.length) for (let k = 0; k < 3; k++) GUARD.list.push(mkGuard());
  GUARD.cdG = GUARD.list[0];
}
// where the rider is set down: the last safe track point (right level: bridge or road below), a little back, towards
// the middle
function rsTarget(r) {
  let i = r.safeI ?? r.idx;
  if (i >= 8) i -= 6;
  i = TRACK.rescueIdx(r, i);
  const lat = Math.max(-7, Math.min(7, (r.safeLat ?? 0) * 0.6));
  return { i, lat, p: at(i, lat), y: rampH(i, lat) };
}
function guardTick(dt, t) {
  if (!GUARD.list.length) return;
  // countdown: hovers over the grid in front of the last rows, numbers on its lamps come from RACE.cd
  const G = GUARD.cdG;
  const gi = GRID[PLAYER_SLOT][0] + 14;
  if (!RACE.wait && (!RACE.go || RACE.t < 2.2)) {
    const g = G.g;
    const base = at(gi, 0, 4.4);
    const yw = yawAt(gi) + Math.PI;
    G.r = G.r || 'cd';
    g.scale.setScalar(1.35);
    if (!RACE.go) {
      g.position.set(base.x, base.y + Math.sin(t * 2.2) * 0.15, base.z);
      g.rotation.y = yw;
      const c = Math.ceil(RACE.cd);
      const n = c > 3 ? 0 : 4 - c;
      G.lamps.forEach((l, k) => {
        l.material.emissiveIntensity = k < n ? 2.4 : 0;
        l.material.emissive.set('#ff2020');
      });
    } else {
      const k = Math.min(1, RACE.t / 2);
      const e = k * k;
      g.position.set(base.x + Math.sin(yw - 1.2) * e * 40, base.y + e * 26, base.z + Math.cos(yw - 1.2) * e * 40);
      g.rotation.y = yw + e * 1.2;
      G.lamps.forEach(l => {
        l.material.emissive.set('#20ff50');
        l.material.emissiveIntensity = 2.4;
      });
    }
    g.visible = true;
    G.b.rotation.z = Math.sin(t * 1.7) * 0.06;
  } else if (G.r === 'cd') {
    G.r = null;
    G.g.visible = false;
    G.g.scale.setScalar(1);
  }
  for (const q of GUARD.list) {
    q.board.visible = q.r === 'cd';
    q.rot.forEach((rr, k) => (rr.rotation.y += dt * (k ? -38 : 38)));
    if (!q.r || q.r === 'cd') continue;
    const r = q.r;
    if (r.fall) {
      const ft = r.fallT;
      const hp = v3(r.x + (r.vox || 0), r.ey + r.y + 2.25, r.z + (r.voz || 0));
      if (ft < GUARD.catchT) {
        const k = ft / GUARD.catchT;
        const e = 1 - (1 - k) * (1 - k);
        q.g.position.copy(q.from).lerp(hp, e);
      } else {
        q.g.position.copy(hp);
      }
      q.g.rotation.y = r.h;
      q.b.rotation.x = ft < GUARD.catchT ? 0.35 : Math.sin(t * 6) * 0.05;
      q.claws.forEach((c, k) => (c.rotation.z = (ft < GUARD.catchT ? 0.55 : 0) * (k ? 1 : -1)));
      q.g.visible = true;
    } else {
      if (q.rel < 0) {
        q.rel = 0;
        q.to.copy(q.g.position);
      }
      q.rel += dt;
      const e = q.rel * q.rel;
      q.g.position.set(q.to.x, q.to.y + e * 14, q.to.z);
      q.b.rotation.x = -0.3;
      if (q.rel > 1.3) {
        q.g.visible = false;
        q.r = null;
      }
    }
  }
}
function guardCall(r) {
  const q = GUARD.list.find(x => !x.r) || GUARD.list.find(x => x.r && x.r !== 'cd' && !x.r.fall);
  if (!q) return;
  q.r = r;
  q.rel = -1;
  q.from.set(r.x + Math.sin(r.vh) * 12, r.ey + r.y + 10, r.z + Math.cos(r.vh) * 12);
  q.g.position.copy(q.from);
  q.g.visible = true;
}
// ---------- small helpers of the driving model and the ground under the wheels ----------
// exact share of a smooth approach at rate k in dt: the same at every frame rate
const ek = (k, dt) => 1 - Math.exp(-k * dt);
const massOf = r => statsOf(r).gewicht;
// what the track has here (road, snow, ice), rain on the road (not for the one who called it) or a test ground; grass
// is blended in over the edge of the road. The grip off the road of a set (traktion) softens everything that is worse
// than the normal road.
// The values glide when the ground changes. One scratch object per racer, no garbage per step.
function surfOf(r, grass, able, dt) {
  const own = r.testSurf || TRACK.surface(r.idx);
  const here = UNTERGRUND[own === 'asphalt' && RACE.rain > 0 && RACE.rainBy !== r ? 'nass' : own];
  const now = r.su || (r.su = { ...UNTERGRUND.asphalt });
  const best = UNTERGRUND.asphalt;
  const earth = UNTERGRUND.erde;
  const soft = Math.max(0, 2 - able.traktion);
  const share = ek(UNTERGRUND_WECHSEL, dt);
  for (const k in best) {
    const v = here[k] + (earth[k] - here[k]) * grass;
    now[k] += (best[k] + (v - best[k]) * soft - now[k]) * share;
  }
  return now;
}

// slope of the road along the lap (+ = uphill, .07 = 7 m up on 100 m), taken over about 7 m so single points do not
// jerk
const SLOPE = Float32Array.from(P, (_, i) => {
  const a = idw(i - 6);
  const b = idw(i + 6);
  return (EL[b] - EL[a]) / ((L[b] - L[a] + LEN) % LEN);
});
// the slope a racer feels on his own way: along the road all of it, across it nothing, against the lap the other way
// round; nothing in the air
const climbOf = r =>
  r.ground ? SLOPE[r.idx] * Math.cos(r.vh - CAR.road) * (CAR.able.gewicht / GEWICHT.ref) ** GEWICHT.hang : 0;
// how much the banked road helps a turn to this side (+ = towards the lower side)
const bankHelp = (r, side) => (r.ground ? -Math.sign(side) * TRACK.bank(r.idx) : 0);
// ---------- fixed time step: the driving model always moves in steps of 1/120 s, whatever the frame rate ----------
// So a vehicle drives the same at 30, 60, 90 or 144 FPS. The physics may run up to one step ahead of the picture;
// physLerp() draws in between.
const PHYS = { h: 1 / 120, acc: 0, a: 1, max: 12 };
// true: put every racer between his last two physics steps for the picture (place and heading only); false: back again
function physLerp(on) {
  const a = PHYS.a;
  if (a >= 1) return;
  for (const r of racers) {
    if (r.ix === undefined || r.fall) continue;
    if (on) {
      if ((r.x - r.ix) ** 2 + (r.z - r.iz) ** 2 > 25) {
        r.lerp = false;
        continue;
      }
      r.lerp = true;
      r.sx = r.x;
      r.sz = r.z;
      r.sy = r.y;
      r.sh = r.h;
      r.svh = r.vh;
      r.x = r.ix + (r.x - r.ix) * a;
      r.z = r.iz + (r.z - r.iz) * a;
      r.y = r.iy + (r.y - r.iy) * a;
      r.h = r.ih + wrap(r.h - r.ih) * a;
      r.vh = r.ivh + wrap(r.vh - r.ivh) * a;
    } else if (r.lerp) {
      r.x = r.sx;
      r.z = r.sz;
      r.y = r.sy;
      r.h = r.sh;
      r.vh = r.svh;
      r.lerp = false;
    }
  }
}
// everybody drives with the same wishes for all small steps of this picture
function driveAll(dt, wishes) {
  PHYS.acc += dt;
  let steps = 0;
  while (PHYS.acc > 1e-7 && steps < PHYS.max) {
    steps++;
    PHYS.acc -= PHYS.h;
  }
  if (steps >= PHYS.max) PHYS.acc = 0;
  PHYS.a = Math.max(0, Math.min(1, 1 + PHYS.acc / PHYS.h));
  for (let s = 0; s < steps; s++)
    racers.forEach((r, i) => {
      if (s === steps - 1) {
        r.ix = r.x;
        r.iz = r.z;
        r.iy = r.y;
        r.ih = r.h;
        r.ivh = r.vh;
      }
      drive(r, PHYS.h, wishes[i]);
    });
}
// ---------- walls: how far a vehicle may go to the side, and what happens when it touches ----------
// v20.6: how far the vehicle's middle may go to each side here: the drawn wall face minus half its width, and a step up
// beside it (upper rampart line, side of a ramp) counts as a wall for the vehicle's SIDE, not only for its middle
const WLIM = [0, 0];
const stepUp = (i, j, l, y) => rampH(i, l) > y || rampH(j, l) > y;
function wallLim(r, i, lat) {
  const hw = r.hw || 0.95;
  const lim = WF[i] - hw;
  let hi = lim;
  let lo = -lim;
  if (openEdge(i)) {
    WLIM[0] = -EDGE.face - 3;
    WLIM[1] = EDGE.face + 3;
    return WLIM;
  } // v24.9 open edge: no wall line, the posts are solid (edgePush) and the middle past the post line falls
  const j = idw(i + 1);
  const y = r.y + 0.6; // this and the next point: the nose reaches past the point's border
  // a step right in front of his middle (far side of a gap) is no side wall: stepAhead() in height.js stops him there
  if (!stepUp(i, j, lat, y)) {
    for (const s of [1, -1]) {
      const e = lat + s * hw;
      if (stepUp(i, j, e, y)) {
        let a = lat;
        let b = e;
        for (let k = 0; k < 7; k++) {
          const m = (a + b) / 2;
          if (stepUp(i, j, m, y)) b = m;
          else a = m;
        }
        if (s > 0) hi = Math.min(hi, a - hw);
        else lo = Math.max(lo, a + hw);
      }
    }
  }
  WLIM[0] = lo;
  WLIM[1] = hi;
  return WLIM;
}
// after a shove from another rider: back inside the walls at once (the bridge's open edge stays open)
function wallKeep(r) {
  if (r.fall || r.fin) return;
  const i = (r.idx = nearest(r));
  if (openEdge(i)) {
    edgePush(r);
    return;
  }
  const p = P[i];
  const n = NL[i];
  const lat = (r.x - p.x) * n.x + (r.z - p.z) * n.z;
  const lo = wallLim(r, i, lat)[0];
  const hi = WLIM[1];
  const t = lat > hi ? hi : lat < lo ? lo : lat;
  if (t !== lat) {
    r.x += n.x * (t - lat);
    r.z += n.z * (t - lat);
  }
}
// v24.9: solid things at an open edge (EDGE.obs of the track: posts, parapet ends, towers). The vehicle is two circles
// (nose and tail, CONT) against boxes (and round towers) in track coordinates. It is pushed out along the nearest face
// in small steps (no snap); the part of the motion into the face is taken away: while driving the travel direction
// turns along it (like the wall), while falling the fall velocity loses that part. Returns true when it touched
// something.
function edgePush(r) {
  const i = r.idx;
  if (!EDGE.near(i)) return false;
  const p = P[i];
  const n = NL[i];
  const t = TG[i];
  const dx = r.x - p.x;
  const dz = r.z - p.z;
  const sK = dx * t.x + dz * t.z;
  const lat = dx * n.x + dz * n.z;
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  const fa = hx * t.x + hz * t.z;
  const fl = hx * n.x + hz * n.z;
  let ps = 0;
  let pl = 0;
  let hit = false;
  let fw = 0;
  let bw = 0;
  let lq = 0;
  let sg = 0;
  for (const o of EDGE.obs) {
    const sd = L[o.i] + (o.ds || 0) - L[i];
    if (Math.abs(sd) > (o.cr ? o.cr + 3 : 14) || r.y + 1.3 < o.y0 || r.y > o.y1) continue;
    for (const c of [-1, 1]) {
      const cs = sK + ps + c * CONT.o * fa - sd;
      const cl = lat + pl + c * CONT.o * fl;
      let es, el, d;
      if (o.cr) {
        const b = cl - o.o;
        const dd = Math.hypot(cs, b) || 1e-4;
        es = cs / dd;
        el = b / dd;
        d = dd - o.cr;
      } // round tower: distance to its wall
      else {
        const qs = Math.max(-o.hs, Math.min(o.hs, cs));
        const ql = Math.max(o.o - o.hl, Math.min(o.o + o.hl, cl));
        es = cs - qs;
        el = cl - ql;
        d = Math.hypot(es, el);
        if (d < 1e-4) {
          es = 0;
          el = Math.abs(o.o) > Math.abs(cl) ? -Math.sign(o.o) : Math.sign(o.o);
        } else {
          es /= d;
          el /= d;
        }
      } // middle inside a box: out to the nearer side
      if (d >= CONT.r) continue;
      const k = CONT.r - d;
      ps += es * k;
      pl += el * k;
      hit = true;
      if (es > 0.3) fw = 1;
      if (es < -0.3) bw = 1;
      if (!o.cr) {
        const g = Math.sign(o.o);
        const ao = Math.max(0, Math.abs(cs) - o.hs);
        lq = Math.max(lq, g * cl - (Math.abs(o.o) - o.hl - Math.sqrt(Math.max(0, CONT.r * CONT.r - ao * ao))));
        sg = g;
      }
    }
  }
  if (!hit) return false;
  if (fw && bw && sg) {
    ps = 0;
    pl = -sg * lq;
  } // wedged between two posts (the gap is shorter than the vehicle): out sideways onto the deck
  const L2 = Math.hypot(ps, pl);
  const ns = ps / L2;
  const nl = pl / L2;
  const wx = t.x * ns + n.x * nl;
  const wz = t.z * ns + n.z * nl;
  const px = t.x * ps + n.x * pl;
  const pz = t.z * ps + n.z * pl;
  r.x += px;
  r.z += pz;
  r.postHit = 1;
  if (!r.fall) {
    r.vox = (r.vox || 0) - px;
    r.voz = (r.voz || 0) - pz;
  } // the drawn vehicle glides out (like a contact push), no snap
  if (r.fall) {
    const vn = r.fvx * wx + r.fvz * wz;
    if (vn < 0) {
      r.fvx -= vn * wx;
      r.fvz -= vn * wz;
    }
    return true;
  }
  const vx = Math.sin(r.vh);
  const vz = Math.cos(r.vh);
  const vn = vx * wx + vz * wz;
  if (vn < 0) {
    // along the face (the side nearer to the way it was going; head-on: the way of the track), turned off it a little
    // like the wall
    let tx = vx - vn * wx;
    let tz = vz - vn * wz;
    const tl = Math.hypot(tx, tz);
    if (tl < 0.2) {
      const sg = Math.sign(t.x * -wz + t.z * wx) || 1;
      tx = -wz * sg;
      tz = wx * sg;
    } else {
      tx /= tl;
      tz /= tl;
    }
    const dfl = Math.min(WAND.abprall, Math.asin(Math.min(1, -vn)) * 0.2);
    const nx = tx * Math.cos(dfl) + wx * Math.sin(dfl);
    const nz = tz * Math.cos(dfl) + wz * Math.sin(dfl);
    const dv = wrap(Math.atan2(nx, nz) - r.vh);
    r.vh += dv;
    r.h += dv;
    r.voh = (r.voh || 0) - dv * 0.85;
    if (r.hit <= 0) {
      const loss = Math.min(0.45, WAND.verlust + WAND.verlustWinkel * -vn);
      r.spd *= 1 - loss;
      r.hit = 0.3;
      r.wallHit = (r.wallHit || 0) + 1;
      if (loss > 0.1 && r.me) sfx('bump');
    }
  }
  return true;
}

// false = he has fallen over an open edge or had to be put back on the track
function wallStep(r, dt) {
  if (edgePush(r)) CAR.lat = latOf(r);
  const lat = CAR.lat;
  const open = openEdge(r.idx);
  const lo = wallLim(r, r.idx, lat)[0];
  const hi = WLIM[1];
  if (open && Math.abs(lat) > EDGE.post && (r.y < 0.5 || Math.abs(lat) > EDGE.face)) {
    startFall(r);
    return false;
  } // his middle has passed the line of the posts (in the air: the deck)
  if (Math.abs(lat) > (open ? EDGE.face : CAR.wall) + 3 || !isFinite(r.x + r.z)) {
    // safety net: whoever is outside the world is put back at once
    r.safeI = r.safeI ?? r.idx;
    const spd = r.spd;
    startFall(r);
    respawn(r);
    r.spd = Math.max(r.spd, Math.min(spd * 0.5, 20));
    return false;
  }
  if (lat > hi) hitWall(r, dt, 1, hi - lat);
  else if (lat < lo) hitWall(r, dt, -1, lo - lat);
  return true;
}

// the path turns along the wall with a small bounce away (the shown body follows within 0.1 s, so nothing snaps); the
// steeper the hit, the more speed is lost, and he can steer away at once
function hitWall(r, dt, side, push) {
  const n = CAR.n;
  r.x += n.x * push;
  r.z += n.z * push;
  const into = Math.sin(r.vh - CAR.road) * side;
  if (into <= 0) return;
  const angle = Math.asin(Math.min(1, into));
  const bounce = Math.min(WAND.abprall, angle * 0.2) * (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.wand;
  const turn = wrap(
    (Math.cos(r.vh - CAR.road) >= 0 ? CAR.road - side * bounce : CAR.road + Math.PI + side * bounce) - r.vh
  );
  r.vh += turn;
  r.h += turn;
  r.voh = (r.voh || 0) - turn * 0.85;
  if (r.yr * Math.cos(r.vh - CAR.road) * side > 0) r.yr *= 0.5;
  if (r.hit > 0) {
    r.spd = Math.max(0, r.spd - WAND.schleifen * dt);
    return;
  } // scraping along it
  const steep = Math.sin(Math.min(angle, 1.2));
  const loss = r.dDir
    ? Math.min(0.3, WAND.driftVerlust + WAND.driftWinkel * steep)
    : Math.min(0.45, WAND.verlust + WAND.verlustWinkel * steep);
  r.spd *= 1 - loss * (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.wand;
  r.hit = 0.3;
  r.wallHit = (r.wallHit || 0) + 1;
  if (loss > 0.06) bandeHit(r.x, r.z, Math.min(1, loss * 4));
  if (loss > 0.1 && r.sparkCd <= RACE.t && (r.me || dist2(r, st) < 900)) {
    r.sparkCd = RACE.t + 0.45;
    const out = side * (r.hw || 0.95);
    if (r.me) sfx('bump');
    wallFx(r, v3(r.x + n.x * out, r.ey + 0.7, r.z + n.z * out));
  }
}
// ---------- falls: over an edge or into a gap; the guard catches him and carries him back ----------
function startFall(r) {
  if (r.fall || r.fin) return;
  r.fall = true;
  r.fallT = 0;
  r.fvx = Math.sin(r.vh) * r.spd;
  r.fvz = Math.cos(r.vh) * r.spd;
  r.fside = 0;
  // v24.9 over the open edge: it leaves the deck sideways (4-6 m/s outwards, less along the bridge: it tips over the
  // edge, it does not fly into the towers), so it never slides along the posts
  if (openEdge(r.idx)) {
    const n = NL[r.idx];
    const t = TG[r.idx];
    const sd = Math.sign(latOf(r)) || 1;
    const a = (r.fvx * t.x + r.fvz * t.z) * 0.6;
    const l = sd * Math.max(4, Math.min(6, sd * (r.fvx * n.x + r.fvz * n.z)));
    r.fvx = t.x * a + n.x * l;
    r.fvz = t.z * a + n.z * l;
    r.fside = sd;
  }
  r.ground = false;
  r.air = false;
  r.dDir = 0;
  r.dT = 0;
  r.pick = false;
  r.boost = 0;
  r.cap = 0;
  r.invert = 0;
  r.falls = (r.falls || 0) + 1;
  r.resc = null;
  guardCall(r);
  if (r.me) {
    flash('Absturz!', '#ff9a7a');
    if (window.__fallLog) window.__fallLog.push(['fall', RACE.t, r.idx]);
  }
}
function respawn(r) {
  if (!r.fall) return;
  const tg = r.resc || rsTarget(r);
  const i = tg.i;
  const lat = tg.lat;
  const p = tg.p;
  r.resc = null;
  Object.assign(r, {
    fall: false,
    fallT: 0,
    x: p.x,
    z: p.z,
    idx: i,
    ey: EL[i],
    y: rampH(i, lat),
    vy: 0,
    ground: true,
    air: false,
    slip: 0,
    yr: 0,
    steer: 0,
    spd: 6,
    dDir: 0,
    dT: 0,
    pick: false,
    stun: 0,
    spinA: 0,
    recover: 1.6,
    pLat: undefined,
    rampV: 0,
    trick: false,
    prevDrift: true,
    land: 0.22,
    landK: 0.11
  });
  r.fside = 0;
  r.vh = r.h = yawAt(i);
  r.respawns = (r.respawns || 0) + 1;
  if (r.me || dist2(r, st) < 900) sfx('land');
  if (r.me) {
    flash('Zurück auf der Strecke!', '#9ff3ff');
    if (window.__fallLog) window.__fallLog.push(['respawn', RACE.t, i, +lat.toFixed(2)]);
  }
}

// one step of a fall: first he drops (off an open edge he tips over the side), then he is carried: up first, clear of
// parapets and towers, and across to the point where he goes on
function fallStep(r, dt) {
  r.fallT += dt;
  if (r.fallT < GUARD.catchT) dropStep(r, dt);
  else carryStep(r);
  if (!r.fin) {
    r.lapT += dt;
    r.tot += dt;
  }
  if (r.fallT >= RESPAWN_T) respawn(r);
}

function dropStep(r, dt) {
  r.x += r.fvx * dt;
  r.z += r.fvz * dt;
  r.vy -= FAHR.schwerkraft * dt;
  if (!r.fside) {
    r.y += r.vy * dt;
    r.fvx *= 1 - dt * 5;
    r.fvz *= 1 - dt * 5;
    r.spinA += dt * 4;
    return;
  }
  // along the bridge he slows down fast, sideways only a little; he stays on the deck until his middle is clear of it,
  // posts and towers are solid
  r.idx = nearest(r);
  const n = NL[r.idx];
  const side = r.fvx * n.x + r.fvz * n.z;
  const along = 1 - dt * 5;
  const across = 1 - dt * 2;
  r.fvx = (r.fvx - n.x * side) * along + n.x * side * across;
  r.fvz = (r.fvz - n.z * side) * along + n.z * side * across;
  edgePush(r);
  const turned = Math.abs(Math.sin(r.h) * n.x + Math.cos(r.h) * n.z);
  // how far the body reaches back towards the deck
  const reach = (CONT.o + CONT.r) * turned + (r.hw || 0.95) * Math.sqrt(1 - turned * turned);
  r.y += r.vy * dt;
  if (Math.abs(latOf(r)) - reach < EDGE.face && r.y > -0.3 && r.y < 0) {
    r.vy = 0;
    r.y = 0;
  } else if (r.y < 0) {
    r.spinA += dt * 4;
  }
}

function carryStep(r) {
  if (!r.resc) {
    const to = rsTarget(r);
    r.resc = Object.assign(to, { x0: r.x, z0: r.z, y0: r.ey + r.y, h0: r.h + r.spinA, h1: yawAt(to.i) });
    r.spinA = 0;
  }
  const q = r.resc;
  const k = Math.min(1, (r.fallT - GUARD.catchT) / (RESPAWN_T - GUARD.catchT));
  const over = sm((k - 0.3) / 0.7);
  const ground = EL[q.i] + q.y;
  const lift = Math.sin(Math.min(1, k * 3.3) * Math.PI * 0.5) * (Math.max(q.y0, ground) + (r.fside ? 5.2 : 3.2) - q.y0);
  const high = q.y0 + lift;
  r.x = q.x0 + (q.p.x - q.x0) * over;
  r.z = q.z0 + (q.p.z - q.z0) * over;
  r.y = (k < 0.8 ? high : high + (ground + 0.05 - high) * ((k - 0.8) / 0.2)) - r.ey;
  r.h = r.vh = q.h0 + wrap(q.h1 - q.h0) * over;
  r.vy = 0;
}
// ---------- one physics step (PHYS.h = 1/120 s) for one racer ----------
// c = what the driver wants: {steer (+ = left), drift, gas, brake, trick}. The order matters: dizzy and spells > drift
// > speed > direction > move > walls > up and down > lap. Only numbers of r change here; the picture follows later
// (render/racer_frame.js).
// CAR is the racer being moved right now: what he wants, what his set can do (config/garage.js) and where he stands.
const CAR = {
  steer: 0,
  drift: false,
  gas: false,
  brake: false,
  trick: false, // the driver's wishes (spells and hits change them)
  able: null,
  speed: 1, // values of rider x vehicle x wheels; factor on the top speed
  n: null,
  lat: 0,
  road: 0,
  wall: 0, // road here: its side, metres to the left of the middle, heading, room up to the wall
  dx: 0,
  dz: 0, // the way he goes in this step
  grass: 0,
  ground: null
}; // share of grass under the wheels; grip of the ground (surfOf)

function drive(r, dt, c) {
  if (r.fall) {
    fallStep(r, dt);
    return;
  }
  CAR.steer = c.steer;
  CAR.drift = c.drift;
  CAR.gas = c.gas;
  CAR.brake = c.brake;
  CAR.trick = c.trick;
  CAR.able = statsOf(r);
  CAR.speed = CAR.able.tempo;
  const pushed = r.boost > 0;
  dizzyStep(r, dt);
  spellStep(r, dt);
  if (r.fin) {
    CAR.steer = steerTo(r, 16, 0);
    CAR.drift = false;
    CAR.gas = true;
  } else {
    r.lapT += dt;
    r.tot += dt;
  }
  r.gas = CAR.gas;
  // the stick reaches the wheels in about 40 ms, back to the middle a little softer; a reversal counts as turning in
  const back = Math.abs(CAR.steer) < Math.abs(r.steer) && CAR.steer * r.steer >= 0;
  r.steer += (CAR.steer - r.steer) * ek(back ? FAHR.lenkZurueck : FAHR.lenkGlaett, dt);
  standOn(r);
  driftStep(r, dt);
  speedStep(r, dt);
  steerStep(r, dt);
  CAR.dx = Math.sin(r.vh);
  CAR.dz = Math.cos(r.vh);
  r.x += CAR.dx * r.spd * dt;
  r.z += CAR.dz * r.spd * dt;
  standOn(r);
  if (wallStep(r, dt) && heightStep(r, dt)) {
    lapStep(r);
    groundFx(r);
  }
  if (!pushed && r.boost > 0) r.boostEdge = true;
}

// nearest point of the road and what it is like there
function standOn(r) {
  const i = (r.idx = nearest(r));
  r.ey = EL[i];
  CAR.n = NL[i];
  CAR.lat = latOf(r);
  CAR.road = Math.atan2(TG[i].x, TG[i].z);
  CAR.wall = WF[i] - (r.hw || 0.95);
}
// the stick an autopilot holds to reach the point `ahead` points further on
const steerTo = (r, ahead, lat) => {
  const p = at(r.idx + ahead, lat);
  return Math.max(-1, Math.min(1, wrap(Math.atan2(p.x - r.x, p.z - r.z) - r.vh) * 3));
};

// dizzy after a hit: no steering, no gas; every kind of hit brakes, spins and pushes in its own way (TREFFER,
// config/fahrwerte.js)
function dizzyStep(r, dt) {
  if (r.stun > 0) {
    r.stun -= dt;
    CAR.steer = 0;
    CAR.drift = false;
    CAR.gas = false;
    const hit = TREFFER[r.stunType];
    if (hit) {
      r.spinA += dt * hit.dreht;
      r.spd = Math.max(hit.bis, r.spd - hit.bremst * dt);
      if (hit.schiebt) {
        const n = NL[r.idx];
        r.x += n.x * r.slideDir * hit.schiebt * dt;
        r.z += n.z * r.slideDir * hit.schiebt * dt;
      }
    }
    if (r.stun <= 0) {
      r.recover = 1.2;
      r.spinA = 0;
    }
  } else if (r.recover > 0) {
    r.recover -= dt;
  }
  if (r.hitProt > 0) r.hitProt -= dt;
}

// items that change the driving: curse (slower), mirror beetle (steering swapped, four hard turns shake it off),
// Turbo-Kapsel (drives by itself)
function spellStep(r, dt) {
  if (r.decoy > 0) r.decoy -= dt;
  if (r.curse > 0) {
    r.curse -= dt;
    CAR.speed *= 0.92;
  }
  if (r.invert > 0) {
    r.invert -= dt;
    const side = Math.abs(CAR.steer) > 0.6 ? Math.sign(CAR.steer) : 0;
    if (side && side !== r.invS) {
      r.invS = side;
      if (++r.invN >= 4) {
        r.invert = 0;
        if (r.me) flash('Käfer abgeschüttelt!', '#9ff3e0');
      }
    }
    CAR.steer = -CAR.steer;
  }
  if (r.cap > 0) {
    r.cap -= dt;
    CAR.speed *= 1.65;
    CAR.drift = false;
    CAR.gas = true;
    CAR.steer = steerTo(r, 30, 0);
    r.boost = Math.max(r.boost, 0.05);
    r.bMul = 1;
    if (r.cap <= 0) {
      Object.assign(r, { capBlend: 0.6, boost: 0.6, bMul: 1.15, vh: yawAt(r.idx), slip: 0, yr: 0 });
      r.model.B.visible = true;
      if (r.comet) r.comet.visible = false;
      r.hitBy.clear();
    }
  } else if (r.capBlend > 0) {
    // the stick comes back to the driver bit by bit
    r.capBlend -= dt;
    const auto = steerTo(r, 30, latOf(r));
    const k = Math.max(0, r.capBlend / 0.6);
    CAR.steer = auto * k + CAR.steer * (1 - k);
  }
}

// laps count from start line to start line, but only with the far side of the track in between
function lapStep(r) {
  const share = r.idx / N;
  const before = r.prevPr;
  if (share > 0.4 && share < 0.6) r.cp = true;
  if (!r.fin && before > 0.85 && share < 0.15 && r.cp) {
    r.laps.push(r.lapT);
    r.cp = false;
    r.lapT = 0;
    if (r.lap >= LAPS) {
      finish(r);
    } else {
      r.lap++;
      if (r.me) {
        lapBanner(r.lap);
        beep(r.lap >= LAPS ? 1320 : 990, 0.2);
      }
    }
  }
  if (before < 0.15 && share > 0.85) r.cp = false;
  if (r.me && !RACE.fw && r.lap === LAPS && r.cp && !r.fin && r.idx >= FW.at[0] && r.idx < FW.at[1]) {
    RACE.fw = true;
    FW.fire();
  } // the fireworks of the track, once per race
  r.prevPr = share;
}

// what flies off the wheels
function groundFx(r) {
  if (!r.ground || !(r.me || dist2(r, st) < 1600)) return;
  if (r.dDir && (r.me || dice() < 0.35)) driftFx(r, r.lvl, Math.min(1, r.dT / LV[2]));
  if (CAR.grass > 0.3 && r.spd > 8 && dice() < (r.me ? 0.2 : 0.03)) dirtFx(r);
  if (r.grass && r.me && r.spd > 12 && dice() < 0.5) grassFx(r);
  const under = TRACK.surface(r.idx);
  if (under === 'schnee' && r.spd > 12 && dice() < (r.me ? 0.3 : 0.05)) snowFx(r);
  if (under === 'eis' && (r.dDir || Math.abs(r.slip) > 0.06) && dice() < (r.me ? 0.5 : 0.1)) iceFx(r);
}
// ---------- drift: hop > pick a side > slide and charge > let go = drift turbo ----------
function driftStep(r, dt) {
  const tap = CAR.drift && !r.prevDrift;
  if (tap && r.ground && r.spd > 8 && !nearLip(r))
    Object.assign(r, { vy: FAHR.hop, ground: false, air: false, dDir: 0, dT: 0, pick: true, pickT: 0, pickA: 0 });
  trickStep(r, dt, tap);
  if (r.pick) pickSide(r, dt);
  const level = r.dT >= LV[2] ? 3 : r.dT >= LV[1] ? 2 : r.dT >= LV[0] ? 1 : 0;
  r.lvl = r.dDir ? level : 0;
  if (r.dDir && level > r.lvlPrev) {
    r.lvlPrev = level;
    if (r.me) {
      beep([0, 660, 880, 1175][level], 0.12, 0.05);
      buzz('level');
    }
  }
  if (r.dDir && (!CAR.drift || r.spd < 6)) {
    if (level && !CAR.drift) driftTurbo(r, level);
    r.dDir = 0;
    r.dT = 0;
    r.ndT = FAHR.nachDriftZeit;
  }
  if (!r.dDir) r.dT = 0;
  if (r.ndT > 0) r.ndT -= dt;
  r.prevDrift = CAR.drift;
}

// the first clear push of the stick after the hop decides the side; whoever waits too long only hopped
function pickSide(r, dt) {
  if (!CAR.drift) {
    r.pick = false;
    return;
  }
  r.pickA += dt;
  if (r.ground) r.pickT += dt;
  if (Math.abs(r.steer) > 0.25 && r.spd > 8 && r.pickA > 0.07)
    Object.assign(r, { dDir: Math.sign(r.steer), dk: null, dAge: 0, pick: false, lvlPrev: 0 });
  else if (r.pickT > 0.28) r.pick = false;
}

// the better the level, the longer the push
function driftTurbo(r, level) {
  const [seconds, speed, push] = BOOST[level - 1];
  const colour = LVC[level - 1];
  Object.assign(r, {
    boost: Math.max(r.boost, seconds * CAR.able.mini),
    bMul: speed,
    bPush: push,
    bSoft: false,
    bCol: colour,
    kick: Math.max(r.kick || 0, 0.2 + level * 0.06)
  });
  if (r.me || inView(r, 30)) turboFx(r, colour);
  if (r.me) {
    flash(LVN[level - 1] + ' Drift-Turbo!', colour);
    sfx('turbo', 'd' + level);
  }
}

// the charge follows the bend that is really driven (1/radius) and the speed; it starts with the hop, not in a ramp
// jump, and never while scraping along a wall. Nothing extra past the last level.
function chargeStep(r, dt, kind) {
  if (r.air) return;
  const bend = Math.abs(r.yr) / Math.max(r.spd, 1);
  const tight = Math.max(0, Math.min(1, (bend - 1 / 250) / (1 / kind.innen - 1 / 250)));
  const fast = Math.max(0, Math.min(1, (r.spd - LADUNG.tempoMin) / (LADUNG.tempoVoll - LADUNG.tempoMin)));
  r.kn = tight;
  r.dT = Math.min(
    LV[2] + 1,
    r.dT +
      dt *
        60 *
        fast *
        (LADUNG.proBild[0] + (LADUNG.proBild[1] - LADUNG.proBild[0]) * tight) *
        kind.laden *
        (1 + (CAR.able.mini - 1) * LADUNG.miniAnteil) *
        (r.hit > 0 ? 0 : 1)
  );
}

// a trick: fresh tap on drift or a flick of the phone within the take-off window, once per jump
function trickStep(r, dt, tap) {
  if (CAR.trick || tap) r.trickBuf = 0.22;
  else if (r.trickBuf > 0) r.trickBuf -= dt;
  if (r.trickBuf > 0 && r.air && !r.trick && r.airT < 0.6) {
    r.trick = true;
    r.trickT = 0;
    r.trickBuf = 0;
    if (r.me || inView(r, 30)) trickFx(r);
    if (r.me) sfx('swing');
  }
}
// ---------- speed: boost pads, grass, top speed, engine and brake ----------
function speedStep(r, dt) {
  padStep(r, dt);
  // grass only where grass lies (beside the road, not on ramps or bridges); the outer wheels touch it first, so it
  // blends in instead of biting at a line
  const lat = CAR.lat;
  const off = GRASS[r.idx] && r.ground && r.y < TRACK.floor(r.idx, lat) + 0.05;
  CAR.grass = off ? Math.max(0, Math.min(1, (Math.abs(lat) - (W + KB - 1)) / FAHR.grasRand)) : 0;
  r.grass = CAR.grass > 0.5;
  const ground = (CAR.ground = surfOf(r, CAR.grass, CAR.able, dt));
  const climb = climbOf(r);
  const top = topSpeed(r, ground, climb);
  if (r.boost > 0) {
    r.boost -= dt;
    if (r.spd < top * 0.97) r.spd += (top * 0.97 - r.spd) * ek(r.bSoft ? 6 : r.bPush || 16, dt);
    if (r.boost <= 0) {
      r.bSoft = false;
      r.bPush = 0;
    }
  }
  if (CAR.brake && !r.dDir && !r.fin) {
    r.spd = Math.max(0, r.spd - FAHR.bremse * ground.laengs * dt);
  } else if (CAR.gas || r.dDir) {
    // a strong push from standstill that fades softly into the top speed; too fast (after a turbo) comes down softly
    // too
    if (r.spd < top) {
      const x = 1 - r.spd / top;
      const push =
        (FAHR.antritt * CAR.able.antritt * x + FAHR.antrittRest * Math.sqrt(x)) *
        ground.laengs *
        (r.air ? FAHR.luftSchub : 1);
      r.spd = Math.min(top, r.spd + (push - GEFAELLE.zug * climb * x) * dt);
    } else {
      r.spd = Math.max(
        top,
        r.spd -
          (CAR.grass > 0 ? FAHR.grasBremse : FAHR.ueberTempo * (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.schwung) * dt
      );
    }
  } else {
    r.spd = Math.max(0, r.spd - (FAHR.ausrollen + GEFAELLE.zug * climb) * dt);
  }
  // turning without a drift costs a little, on a banked road less
  if (!r.dDir && r.ground && r.cap <= 0)
    r.spd = Math.max(
      0,
      r.spd -
        FAHR.kurvenBremse *
          r.steer *
          r.steer *
          Math.min(1, r.spd / MAX) *
          Math.max(0, 1 - STEIL.bremse * Math.max(0, bankHelp(r, r.steer))) *
          dt
    );
}

function topSpeed(r, ground, climb) {
  if (r.fin) return 20; // after the finish line everybody rolls on calmly
  let top = Math.max(MAX * (r.boost > 0 ? r.bMul : 1), r.gems >= GEM.max ? MAX * GEM.bonus : 0) * CAR.speed;
  // a turbo carries you across the grass
  if (r.boost <= 0 && r.cap <= 0) top *= (1 - FAHR.gras * CAR.grass * (2 - CAR.able.traktion)) * ground.tempo;
  if (r.dDir && r.cap <= 0) top *= 1 - FAHR.driftTempo * (0.3 + 0.7 * (r.kn || 0));
  if (r.cap <= 0) top *= 1 - GEFAELLE.tempo * climb * (r.boost > 0 ? GEFAELLE.turbo : 1);
  return top;
}

function padStep(r, dt) {
  if (r.padT > 0) {
    r.padT -= dt;
    return;
  }
  if (!r.ground) return;
  for (const pad of SEC.pads) {
    const along = idw(r.idx - pad.i + 5);
    if (
      along >= 10 ||
      Math.abs(CAR.lat - pad.o) >= (pad.w || 3.2) / 2 + 0.3 ||
      Math.abs(r.y - rampH(pad.i, pad.o)) >= 0.5
    )
      continue;
    if (r.boost <= 0.42) {
      r.boost = 0.42;
      r.bMul = 1.2;
      r.bSoft = true;
    }
    r.bCol = '#ff9a2f';
    r.padT = 0.6;
    r.kick = 0.15;
    if (r.me) {
      sfx('pad');
      buzz('pad');
    }
    return;
  }
}
// ---------- steering and grip ----------
// Two angles: the path (r.vh, where he really goes) and the body (r.h = r.vh + r.slip). The stick asks for a yaw rate
// (r.yr), the body turns with some inertia (heavy ones a little later). On the road the path follows the body with the
// side grip of the ground (r.gsl = what is left between them: hardly anything on the road, a real slide on ice). In a
// drift the path follows the drift bend and the body stands at the drift angle (r.dsl); afterwards it straightens out
// and a share of it goes into the path.
function steerStep(r, dt) {
  if (r.slip === 0) r.dsl = r.gsl = 0; // set back from outside (rescue, end of the capsule)
  const late = (GEWICHT.ref / CAR.able.gewicht) ** GEWICHT.lenk;
  if (r.dDir) driftSteer(r, dt, late);
  else roadSteer(r, dt, late);
  r.slip = r.dsl + r.gsl;
  r.h = r.vh + r.slip;
  if (!r.me || r.cap > 0 || r.capBlend > 0 || r.fin) edgeHelp(r, dt);
}

function roadSteer(r, dt, late) {
  const flying = r.cap > 0;
  // calmer at high speed; the capsule may turn harder
  const calm = FAHR.lenkTempo * Math.min(flying ? 1 : FAHR.lenkTempoMax, r.spd / MAX);
  const want =
    r.steer *
    FAHR.lenkKraft *
    CAR.able.lenk *
    Math.min(1, r.spd / 8) *
    (1 - calm) *
    (flying ? 1.9 : 1) *
    CAR.ground.lenk *
    bankTurn(r, r.steer) *
    (r.air ? FAHR.luftLenk : 1);
  r.yr += (want - r.yr) * ek(FAHR.lenkFolgt * late, dt);
  if (r.dsl) {
    const back = r.dsl * ek(FAHR.driftErholung, dt);
    r.dsl -= back;
    r.vh += back * FAHR.driftAusgang;
    if (Math.abs(r.dsl) < 1e-4) r.dsl = 0;
  }
  const open = r.gsl + r.yr * dt;
  const grip =
    open * ek(CAR.ground.seite * (r.ndT > 0 ? FAHR.nachDriftGrip : 1) * (r.air && !flying ? FAHR.luftGrip : 1), dt);
  r.vh += grip;
  r.gsl = Math.max(-FAHR.maxRutsch, Math.min(FAHR.maxRutsch, open - grip));
}

// a banked road turns you in more willingly towards its lower side
const bankTurn = (r, side) => {
  const help = bankHelp(r, side);
  return 1 + help * (help > 0 ? STEIL.hinein : STEIL.hinaus);
};

// the stick sets the radius of the bend: pressed into it = tight, neutral = medium, against it = long and wide (linear
// in 1/radius, so a small movement of the thumb always does a little). At the start a kart still pushes outwards, a
// bike bites at once (DRIFTART).
const driftKind = r => DRIFTART[VEHICLES[r.vehicle].drift || 'breit'];
function driftSteer(r, dt, late) {
  const kind = driftKind(r);
  const into = r.steer * r.dDir;
  const rolling = Math.min(1, r.spd / 8);
  const middle = 1 / kind.mitte;
  const bend = middle + (into >= 0 ? 1 / kind.innen - middle : middle - 1 / kind.aussen) * into;
  r.dAge += dt;
  const want =
    r.dDir *
    Math.min(2.6, Math.max(r.spd, 7) * bend) *
    rolling *
    (0.5 + 0.5 * CAR.ground.drift) *
    (1 - kind.schub * Math.exp(-r.dAge / kind.schubZeit)) *
    bankTurn(r, r.dDir);
  // counter-steering is felt at once: while the stick moves, the path shifts a little with it, the radius does the rest
  const before = r.dk ?? into;
  r.dk = before + (into - before) * ek(13, dt);
  r.vh += r.dDir * (r.dk - before) * FAHR.driftKick * rolling;
  chargeStep(r, dt, kind);
  r.yr += (want - r.yr) * ek(FAHR.driftFolgt * late, dt);
  if (r.gsl) {
    r.dsl += r.gsl;
    r.gsl = 0;
  }
  r.vh += r.yr * dt;
  r.dsl +=
    (r.dDir * (kind.winkel + FAHR.driftWinkelLenk * into) - r.dsl) * ek(FAHR.driftRutschFolgt * CAR.ground.drift, dt);
}

// rivals and autopilots get some help near the edge. The player never does: an unseen hand there would feel like a
// wall.
function edgeHelp(r, dt) {
  const off = wrap(CAR.road - r.vh);
  const side = Math.sign(CAR.lat) || 1;
  const room = CAR.wall - Math.abs(CAR.lat);
  // wrong way round or already on the way back
  if (Math.abs(off) >= Math.PI / 2 || side * (Math.sin(r.vh) * CAR.n.x + Math.cos(r.vh) * CAR.n.z) <= 0) return;
  if (room < 6) r.vh += off * ek(Math.pow(1 - Math.max(0, room) / 6, 2) * (r.dDir ? 5 : 3.5), dt);
  if (!r.dDir || Math.abs(off) >= 0.5 || Math.abs(CAR.lat) >= W + KB * 0.5) return;
  // drifting at a shallow angle towards a wall: the closer, the less sideways speed is left, so the drift runs along
  // the edge instead of into it
  const out = side * Math.sin(wrap(r.vh - CAR.road)) * r.spd;
  const most = Math.max(0, Math.min(room - 1.1, W + KB * 0.5 - 0.5 - Math.abs(CAR.lat))) * 2.2;
  if (out > most) r.vh = CAR.road + side * Math.asin(Math.min(1, most / Math.max(r.spd, 1)));
}
// ---------- up and down: steps, gaps, jumps and landings. Heights (r.y) are metres above the road ----------
// false = he has fallen or was put back, the rest of this step is off
function heightStep(r, dt) {
  let floor = rampH(r.idx, CAR.lat);
  if (r.pLat === undefined) rememberPlace(r);
  if (floor - r.y > 0.6) floor = stepAhead(r);
  r.hit -= dt;
  if (r.y < -1.6 && TRACK.deepGap(r.idx)) {
    startFall(r);
    return false;
  } // over a gap without a bottom: the guard comes
  if (r.ground && r.y < -1) {
    r.pitT = (r.pitT || 0) + dt;
    if (r.pitT > 0.3) {
      const back = TRACK.gapBack(r);
      if (!back) {
        startFall(r);
        return false;
      }
      floor = outOfPit(r, back);
    }
  } else {
    r.pitT = 0;
  }
  rememberPlace(r);
  if (r.ground && r.stun <= 0 && Math.abs(CAR.lat) < W + KB - 0.5 && !inGap(r.idx, CAR.lat) && r.y > -0.5) {
    r.safeI = r.idx;
    r.safeLat = CAR.lat;
  }
  if (r.ground) followRoad(r, dt, floor);
  else flyStep(r, dt, floor);
  return true;
}
const rememberPlace = r => {
  r.px = r.x;
  r.pz = r.z;
  r.pIdx = r.idx;
  r.pLat = CAR.lat;
};

// a step up that nobody can drive onto is a wall: beside him (side of a ramp or an upper line) he slides along it, in
// front of him (far side of a gap) he bumps back. Gives back the floor he stands on then.
function stepAhead(r) {
  const beside = rampH(r.idx, r.pLat);
  if (beside - r.y <= 0.6) {
    const push = r.pLat - CAR.lat;
    r.x += CAR.n.x * push;
    r.z += CAR.n.z * push;
    CAR.lat = r.pLat;
    r.vh += wrap(CAR.road - r.vh) * 0.2;
    if (r.hit <= 0) {
      r.spd *= 0.94;
      r.hit = 0.25;
    }
    return beside;
  }
  r.x = r.px - CAR.dx * 0.45;
  r.z = r.pz - CAR.dz * 0.45;
  CAR.lat = r.pLat;
  r.spd *= 0.25;
  r.boost = 0;
  const floor = Math.min(rampH(r.pIdx, CAR.lat), rampH(idw(r.pIdx - 2), CAR.lat));
  return floor - r.y > 0.6 ? -9 : floor;
}

// dropped into a gap: back onto the road behind it, facing the right way
function outOfPit(r, { i, o, h, say }) {
  const p = at(i, o);
  const yaw = yawAt(i);
  Object.assign(r, {
    x: p.x,
    z: p.z,
    idx: i,
    y: h,
    vh: yaw,
    h: yaw,
    slip: 0,
    yr: 0,
    spd: Math.max(16, r.spd * 0.4),
    dDir: 0,
    dT: 0,
    pick: false,
    pitT: 0,
    recover: 0.8,
    vy: 0
  });
  CAR.lat = o;
  if (r.me) {
    flash(say, '#9ff3ff');
    sfx('splat');
  }
  return h;
}

function flyStep(r, dt, floor) {
  r.vy -= FAHR.schwerkraft * TRACK.gravity(r) * dt;
  r.y += r.vy * dt;
  r.airT += dt;
  if (r.y <= floor && r.vy <= 0) land(r, floor);
}

function land(r, floor) {
  const hard = Math.min(1, -r.vy / 9);
  Object.assign(r, {
    y: floor,
    vy: 0,
    ground: true,
    land: 0.16 + 0.12 * hard,
    landK: (0.05 + 0.09 * hard) * (CAR.able.gewicht / GEWICHT.ref) ** GEWICHT.lande
  });
  if (r.air) {
    if (r.me && r.airT > 0.2) sfx('land');
    if (r.airT > 0.3 && (r.me || inView(r, 30))) landFx(r, hard);
    if (r.trick) {
      const [short, long] = FAHR.trickBoost;
      const seconds = short + (long - short) * Math.min(1, r.airT / FAHR.trickFlug);
      if (r.boost <= seconds) {
        r.boost = seconds;
        r.bMul = FAHR.trickMul;
        r.bSoft = true;
      }
      r.bCol = '#7ff6ff';
      r.kick = 0.25;
      if (r.me) {
        sfx('turbo', 'land');
        flash('Landeboost!', '#7ff6ff');
      }
    }
  }
  r.air = r.trick = false;
}

// On the road. The climb rate comes from the last rise of the floor as a whole: the floor rises in small steps per
// track point, so a single physics step would see either nothing or double, and every jump would start differently.
function followRoad(r, dt, floor) {
  if (floor >= r.y - 0.02) {
    const rise = floor - r.y;
    r.rampA = (r.rampA || 0) + dt;
    if (rise > 0.002) {
      r.rampV = rise / Math.max(r.rampA, 1e-4);
      r.rampA = 0;
    } else if (r.rampA > 0.09) {
      r.rampV = 0;
    }
    r.y = floor;
  } else if (r.y - floor > 0.12 && (r.rampV > 1 || r.y - floor > FAHR.kleben || nearLip(r))) {
    Object.assign(r, {
      ground: false,
      air: true,
      airT: 0,
      trick: false,
      vy: r.rampV > 1 ? Math.min(9, r.rampV * 0.95 + 1.4) : 0,
      rampV: 0
    });
  } else {
    r.y = floor;
  }
}
// ---------- racers among each other: pushing and slipstream ----------
// Every vehicle is two circles (nose and tail, CONT), the same size for cars and bikes. Whoever is heavier is pushed
// less.
function contactStep(dt) {
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      const apart = dist2(a, b);
      if (apart < 16 && !a.fall && !b.fall && Math.abs(a.y - b.y) < 1.2) {
        const touch = overlap(a, b);
        if (touch) pushApart(a, b, touch);
      } else if (apart > 25) {
        a.hitBy.delete(b.id);
        b.hitBy.delete(a.id);
      }
    }
  }
  for (const r of racers) if (r.ct > 0) r.ct -= dt;
}

// the deepest overlap of the two pairs of circles: how deep, and the direction from a to b
function overlap(a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const ax = Math.sin(a.h) * CONT.o;
  const az = Math.cos(a.h) * CONT.o;
  const bx = Math.sin(b.h) * CONT.o;
  const bz = Math.cos(b.h) * CONT.o;
  let best = null;
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const x = dx + bx * q - ax * s;
      const z = dz + bz * q - az * s;
      const far = Math.hypot(x, z);
      const deep = CONT.r * 2 - far;
      if (deep > (best ? best.deep : 0) && far > 1e-4) best = { deep, x: x / far, z: z / far };
    }
  return best;
}

function pushApart(a, b, { deep, x, z }) {
  const ma = massOf(a);
  const mb = massOf(b);
  const toA = (deep * mb) / (ma + mb);
  const toB = (deep * ma) / (ma + mb);
  // the physics moves at once, the shown vehicle glides after it (vox, voz)
  a.x -= x * toA;
  a.z -= z * toA;
  b.x += x * toB;
  b.z += z * toB;
  a.vox = (a.vox || 0) + x * toA;
  a.voz = (a.voz || 0) + z * toA;
  b.vox = (b.vox || 0) - x * toB;
  b.voz = (b.voz || 0) - z * toB;
  wallKeep(a);
  wallKeep(b);
  if (a.stun <= 0 && b.stun <= 0) {
    const hard = Math.min(1, deep * 3);
    shove(a, x, z, -1, hard, (2 * mb) / (ma + mb));
    shove(b, x, z, 1, hard, (2 * ma) / (ma + mb));
    if (!(a.ct > 0) && !(b.ct > 0) && deep > 0.04) {
      a.bump = b.bump = 0.3;
      if (a.me || b.me) sfx('bump');
    }
    a.ct = b.ct = 0.35;
  }
  for (const [r, other] of [
    [a, b],
    [b, a]
  ]) {
    // whoever is protected (capsule) knocks the other one over; a crown changes heads
    if (prot(r) && !prot(other) && !r.hitBy.has(other.id)) {
      r.hitBy.add(other.id);
      hitRacer(other, 'tumble', 'item', r, r);
    }
    passCurse(r, other);
  }
}

// the push also turns the path a little; the one who drives into the other loses some speed, the one in front gains a
// bit.
// away = side of r the push comes from (-1 for a, 1 for b); heavier > 1 when the other one is the heavier
function shove(r, x, z, away, hard, heavier) {
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  const into = -away * (fx * x + fz * z);
  const turn = (fz * x - fx * z) * away * CONT.turn * hard * heavier * (r.dDir ? 0.4 : 1);
  r.vh += turn;
  r.h += turn;
  r.voh = (r.voh || 0) - turn;
  if (into > 0.5) r.spd *= 1 - Math.min(0.2, CONT.loss * hard * (into - 0.5) * 2 * heavier);
  else if (into < -0.5) r.spd = Math.min(Math.max(r.spd, MAX * 0.5), r.spd * (1 + CONT.loss * 0.6 * hard));
}

// staying close behind a rival at speed charges a small push, for everybody
function slipstreamStep(dt) {
  for (const r of racers) {
    if (r.wsCd > 0) {
      r.wsCd -= dt;
      continue;
    }
    const free =
      r.ground &&
      r.stun <= 0 &&
      !r.fall &&
      !r.fin &&
      r.boost <= 0 &&
      r.cap <= 0 &&
      !r.dDir &&
      r.spd > MAX * FAHR.windMinTempo;
    r.ws = free && racers.some(o => inSlipstream(r, o)) ? (r.ws || 0) + dt : Math.max(0, (r.ws || 0) - dt * 2);
    if (r.ws >= FAHR.windZeit) {
      Object.assign(r, {
        ws: 0,
        wsCd: 1.5,
        boost: FAHR.windDauer,
        bMul: FAHR.windMul,
        bSoft: true,
        bCol: '#dff6ff',
        kick: 0.15,
        boostEdge: true
      });
      if (r.me) {
        sfx('pad');
        flash('Windschatten!', '#dff6ff');
      }
    }
    if (r.me && r.ws > 0.25 && dice() < 0.6) slipstreamFx(r);
  }
}
function inSlipstream(r, o) {
  if (o === r || o.fall || o.spd < MAX * 0.5) return false;
  const fx = Math.sin(r.vh);
  const fz = Math.cos(r.vh);
  const dx = o.x - r.x;
  const dz = o.z - r.z;
  const ahead = dx * fx + dz * fz;
  return (
    ahead >= 2.5 &&
    ahead <= FAHR.windAbstand &&
    Math.abs(dx * fz - dz * fx) <= FAHR.windBreite &&
    Math.abs(o.y - r.y) <= 1
  );
}
// ---------- one step of the whole race, once per picture (the driving inside runs in fixed small steps, clock.js) ----------
function step(dt) {
  const wish = playerCtl();
  if (RACE.wait) return;
  for (const r of racers) r.boostEdge = false;
  if (!RACE.go) {
    countdownStep(dt, wish.gas);
    return;
  }
  RACE.t += dt;
  rollStep(dt);
  driveAll(
    dt,
    racers.map(r => (r.me && !(AUTO || window.__auto) ? wish : aiCtl(r, dt)))
  );
  contactStep(dt);
  slipstreamStep(dt);
  gemTick(dt);
  gemHud();
  standings();
  TRACK.step(dt); // moving obstacles of the track
  boxesStep(dt);
  trapsStep(dt);
  flyersStep(dt);
  step16(dt);
  incoming();
  hammerStep(dt);
}
// ---------- what the hand feels: a short vibration per moment (ms on, off, on ...) ----------
// Android phones can do it. iPhones do not let a web page vibrate: there the same moments are carried by camera shake,
// freeze frames and sound alone.
const BUZZ = {
  level: [12],
  turbo: [18, 28, 30],
  pad: [22],
  trick: [10],
  land: [18],
  wall: [28],
  item: [10],
  light: [40],
  medium: [60, 40, 50],
  heavy: [90, 40, 70],
  go: [35],
  warn: [40, 50, 40]
};
const canBuzz = typeof navigator.vibrate === 'function';
const buzz = name => {
  if (canBuzz && SAVE.d.buzz !== false && !PAUSED) navigator.vibrate(BUZZ[name]);
};
// ---------- recipes: what a moment of the race looks like, and what the player's hand feels. Physics and items only
// say what happened. ----------
// an explosion cools down through the colours of the night sky
const SMOKE = ['#ffe9b8', '#ff9d6b', '#ff6fa8', '#8a5cff', '#4d3fa8'];
const PARTY = ['#ff5fa2', '#ffd23a', '#3ce6a0', '#3a9bff', '#b98cff'];
const HIT_COLOUR = { slip: '#b98cff', mine: '#ffb020', drone: '#3a8bff', tumble: '#ff5fa2', ball: '#5cf07a' };
const GROUND = { dust: '#d8ccb4', grass: ['#8fd14a', '#5f9e2e'], ...TRACK.ground };
const STILL = v3(0, 0, 0);
const FXV = new T.Vector3();
const FXP = new T.Vector3();
const RIDE = new T.Vector3();
const inView = (p, far) => dist2(p, st) < far * far;
const riding = (r, share) => RIDE.set(Math.sin(r.vh) * r.spd * share, 0, Math.cos(r.vh) * r.spd * share);
// a point behind a rider
const spot = (r, back, up) => FXP.set(r.x - Math.sin(r.h) * back, r.ey + r.y + up, r.z - Math.cos(r.h) * back);
// n particles in every direction: speed along the ground, up into the air (m/s); colours take turns; ride = they travel
// along with somebody
function spray(kind, n, p, colours, speed, up, life, size, ride = STILL) {
  for (let k = 0; k < n; k++) {
    const a = dice() * 6.283;
    const s = speed * (0.4 + 0.6 * dice());
    emit(
      kind,
      p,
      colours[k % colours.length],
      FXV.set(ride.x + Math.cos(a) * s, up * (0.35 + 0.8 * dice()), ride.z + Math.sin(a) * s),
      life * (0.7 + 0.5 * dice()),
      size * (0.7 + 0.6 * dice())
    );
  }
}
// n sparks backwards out of a rider, w = how far they fan out
function jet(kind, n, r, p, colours, speed, w, life, size) {
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  for (let k = 0; k < n; k++) {
    const s = speed * (0.5 + 0.6 * dice());
    emit(
      kind,
      p,
      colours[k % colours.length],
      FXV.set(-hx * s + spread(w), 1 + dice() * w * 0.6, -hz * s + spread(w)),
      life * (0.7 + 0.5 * dice()),
      size * (0.7 + 0.6 * dice())
    );
  }
}

// --- big moments
function boom(p, c) {
  emit(GLOW, p, '#ffe2a0', STILL, 0.3, 3.6);
  emit(STAR, p, '#fff8e0', STILL, 0.24, 3.2);
  emit(RING, p, c, STILL, 0.5, 1.1);
  spray(PUFF, 9, p, SMOKE.slice(2), 6, 4, 1.2, 0.62);
  spray(PUFF, 11, p, SMOKE.slice(0, 3), 9, 5.5, 0.62, 0.55);
  spray(STAR, 9, p, [c, '#ffffff', '#ffd23a'], 11, 9, 0.9, 0.42);
  spray(SPARK, 12, p, ['#fff1c0', c], 15, 8, 0.5, 0.07);
}
function burst(p, c) {
  emit(GLOW, p, c, STILL, 0.22, 1.7);
  spray(STAR, 7, p, [c, '#ffffff'], 6, 5, 0.55, 0.34);
  spray(SPARK, 6, p, [c], 9, 5, 0.35, 0.05);
}
function shatter(p, c = '#3a8bff') {
  emit(GLOW, p, c, STILL, 0.2, 1.5);
  spray(SHARD, 11, p, [c, '#e6f2ff', '#ffd27a'], 7, 6, 0.9, 0.24);
  spray(SPARK, 6, p, ['#ffffff', c], 10, 5, 0.35, 0.05);
}
// the ring grows to HAM_R, exactly as far as the hammer reaches
function hammerFx(r, p) {
  const v = riding(r, 0.9);
  emit(RING, p, '#6fc4ff', v, 0.42, HAM_R / RING.grow);
  emit(RING, p, '#bfe6ff', v, 0.3, (HAM_R / RING.grow) * 0.6);
  emit(GLOW, p, '#7fd0ff', v, 0.22, 2.4);
  spray(SPARK, 14, p, ['#ffffff', '#7fd0ff'], 16, 7, 0.45, 0.07, v);
  spray(PUFF, 10, p, [GROUND.dust], 11, 1.5, 0.5, 0.4, v);
  spray(STAR, 7, p, ['#7fd0ff', '#fff1c0'], 8, 8, 0.6, 0.36, v);
}
function hitBurst(r, type, level) {
  const p = spot(r, 0, 1);
  const c = HIT_COLOUR[type];
  const v = riding(r, 0.5);
  emit(GLOW, p, c, v, 0.22, 1.6 + level * 0.5);
  emit(STAR, p, '#ffffff', v, 0.18, 1.6 + level * 0.6);
  spray(STAR, 5 + level * 3, p, [c, '#ffffff', '#ffd23a'], 6 + level * 2, 5 + level * 2, 0.7, 0.36, v);
  spray(SPARK, 6 + level * 3, p, ['#ffffff', c], 11, 6, 0.4, 0.06, v);
  if (level) spray(PUFF, 3 + level, p, ['#ffffff', c], 8, 2, 0.5, 0.3, v);
  if (r.me) buzz(['light', 'medium', 'heavy'][level]);
}
function firework(x, y, z, n = 36) {
  const p = v3(x, y, z);
  const c = PARTY[(dice() * 5) | 0];
  const c2 = PARTY[(dice() * 5) | 0];
  emit(GLOW, p, c, STILL, 0.35, 9);
  for (let k = 0; k < n; k++) {
    const a = dice() * 6.283;
    const u = 2 * dice() - 1;
    const w = Math.sqrt(1 - u * u);
    const s = 15 + dice() * 5;
    emit(
      k % 4 ? SPARK : STAR,
      p,
      k % 3 ? c : c2,
      FXV.set(Math.cos(a) * w * s, u * s, Math.sin(a) * w * s),
      1.2 + dice() * 0.4,
      k % 4 ? 0.16 : 0.8,
      4
    );
  }
}

// --- driving
function driftFx(r, lvl, charge) {
  const c = lvl ? LVC[lvl - 1] : '#fff3cf';
  const s = r.spd * OPT.funkenMit - 3;
  const hx = Math.sin(r.vh);
  const hz = Math.cos(r.vh); // the sparks travel along with the wheel
  for (const w of rearWheels(r)) {
    const p = FXP.set(w.x, r.ey + r.y + 0.12, w.z);
    for (let k = r.me && lvl > 1 ? 2 : 1; k--;)
      emit(
        SPARK,
        p,
        c,
        FXV.set(hx * s + spread(9), 2.4 + dice() * 4 * (0.6 + charge), hz * s + spread(9)),
        0.24 + charge * 0.14,
        0.036 + lvl * 0.008
      );
    if (!r.me) continue;
    if (lvl) {
      if (dice() < 0.14 + lvl * 0.07)
        emit(STAR, p, c, FXV.set(hx * s + spread(5), 3 + dice() * 3, hz * s + spread(5)), 0.36, 0.24 + lvl * 0.07);
    } else if (dice() < 0.3) {
      emit(
        PUFF,
        p,
        GROUND.dust,
        FXV.set(hx * (s - 2) + spread(2), 1 + dice(), hz * (s - 2) + spread(2)),
        0.4,
        OPT.rauch * (0.4 + dice() * 0.3)
      );
    }
  }
}
// charge glow at the rear wheels, drawn anew for every picture
function chargeFx(r, t) {
  const c = LVC[r.lvl - 1];
  for (const w of rearWheels(r)) {
    const y = r.ey + r.y + 0.16;
    const s = 0.34 + r.lvl * 0.13 + spread(0.12);
    glint(GLOW, w.x, y, w.z, c, s * 2, 0.75);
    glint(STAR, w.x, y, w.z, c, s * 1.5, 0.9, t * 9 + w.x);
    glint(STAR, w.x, y, w.z, '#ffffff', s * 0.7, 0.9, -t * 7);
  }
}
function turboFx(r, c) {
  const p = spot(r, 1.2, 0.4);
  const v = riding(r, 0.8);
  emit(GLOW, p, c, v, 0.2, 1.25);
  jet(SPARK, 14, r, p, [c, '#ffffff'], 9 - r.spd * 0.5, 7, 0.35, 0.055);
  jet(STAR, 6, r, p, [c, '#ffffff'], 7 - r.spd * 0.5, 6, 0.5, 0.34);
  emit(RING, spot(r, 0.8, 0.08), c, v, 0.35, 0.35);
  if (r.me) buzz('turbo');
}
function trickFx(r) {
  const p = spot(r, 0, 0.8);
  const v = riding(r, 0.9);
  emit(GLOW, p, '#9ff3ff', v, 0.2, 1.6);
  spray(STAR, 9, p, ['#9ff3ff', '#ffffff', '#ffd23a'], 6, 3, 0.5, 0.34, v);
  if (r.me) buzz('trick');
}
function wallFx(r, p) {
  if (r.me) buzz('wall');
  spray(SPARK, 8, p, ['#ffe9a0', '#ffffff'], 9, 5, 0.35, 0.05);
  emit(STAR, p, '#fff1c0', STILL, 0.14, 0.8);
}
function landFx(r, hard) {
  const p = spot(r, 0, 0.12);
  const v = riding(r, 0.55);
  const n = r.me ? 7 + Math.round(hard * 6) : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283 + dice() * 0.5;
    const s = 4 + hard * 4;
    emit(
      PUFF,
      p,
      GROUND.dust,
      FXV.set(v.x + Math.sin(a) * s, 0.6 + dice(), v.z + Math.cos(a) * s),
      0.45 + hard * 0.25,
      0.3 + hard * 0.2
    );
  }
  if (hard > 0.5) emit(RING, p, '#ffffff', v, 0.3, 0.35);
  if (r.me) buzz('land');
}
function dirtFx(r) {
  const p = spot(r, 1.4, 0.25);
  emit(
    PUFF,
    p,
    GROUND.dust,
    FXV.set(spread(2) - Math.sin(r.vh) * 2, 1 + dice(), spread(2) - Math.cos(r.vh) * 2),
    0.7,
    0.26 + dice() * 0.2
  );
}
function grassFx(r) {
  emit(
    SHARD,
    spot(r, 1.2, 0.2),
    GROUND.grass[(dice() * 2) | 0],
    FXV.set(spread(4), 2 + dice() * 3, spread(4)),
    0.5,
    0.13
  );
}
// powder behind the wheels on snow, chips of ice when somebody slides
function snowFx(r) {
  emit(
    PUFF,
    spot(r, 1.4, 0.2),
    '#f4f6ff',
    FXV.set(spread(2.5) - Math.sin(r.vh) * 1.5, 1.4 + dice(), spread(2.5) - Math.cos(r.vh) * 1.5),
    0.55,
    0.22 + dice() * 0.2
  );
}
function iceFx(r) {
  emit(
    SHARD,
    spot(r, 1.2, 0.12),
    dice() < 0.5 ? '#bff2ff' : '#ffffff',
    FXV.set(spread(5), 1.5 + dice() * 2.5, spread(5)),
    0.45,
    0.1
  );
}
function slipstreamFx(r) {
  const p = spot(r, -2, 0.6 + dice() * 0.8);
  const s = dice() < 0.5 ? -1.3 : 1.3;
  const hx = Math.sin(r.h);
  const hz = Math.cos(r.h);
  p.x += hz * s;
  p.z -= hx * s;
  emit(SPARK, p, '#e8f6ff', FXV.set(-hx * 26, 0, -hz * 26), 0.18, 0.05, 0);
}
function revFx(r, k) {
  jet(PUFF, 1, r, spot(r, 1.5, 0.45), [dice() < 0.5 ? '#ffcf8a' : '#ff8a5f'], 3 + k * 4, 1, 0.3, 0.13 + k * 0.1);
}

// --- items on their way
function trailFx(p, c) {
  emit(STAR, p, c, FXV.set(spread(1), 0.6, spread(1)), 0.4, 0.24);
  emit(GLOW, p, c, STILL, 0.16, 0.55);
}
function cometFx(r) {
  const p = spot(r, 2, 1.2);
  emit(dice() < 0.5 ? STAR : PUFF, p, PARTY[(dice() * 5) | 0], FXV.set(spread(3), dice() * 2, spread(3)), 0.55, 0.4, 0);
}
function boxFx(p) {
  emit(GLOW, p, '#bfe6ff', STILL, 0.2, 1.5);
  spray(SHARD, 8, p, ['#bff6ff', '#ffd6f2', '#fff2b8'], 6, 5, 0.6, 0.24);
  spray(STAR, 7, p, PARTY, 7, 5, 0.55, 0.34);
}
function gemFx(p, n) {
  emit(GLOW, p, '#7ff6ff', STILL, 0.18, 1.1);
  spray(STAR, n, p, ['#7ff6ff', '#ffffff'], 3.5, 4, 0.45, 0.26);
}
const twinkleFx = (p, w) =>
  emit(STAR, FXP.set(p.x + spread(w), p.y + spread(w), p.z + spread(w)), '#ffffff', STILL, 0.45, 0.26);
const smokeFx = p =>
  emit(PUFF, p, '#dfe3f2', FXV.set(spread(1.5), 1 + dice(), spread(1.5)), 0.55, 0.16 + dice() * 0.12);
// stars around the head of somebody who has just been hit
function dizzyFx(r, t) {
  const y = r.ey + r.y + (r.model.kart ? 2.3 : 2.5);
  const k = Math.min(1, r.stun * 2);
  for (let i = 0; i < 4; i++) {
    const a = t * 7 + i * 1.571;
    glint(
      STAR,
      r.x + Math.cos(a) * 0.75,
      y + Math.sin(a * 2) * 0.08,
      r.z + Math.sin(a) * 0.75,
      i % 2 ? '#ffffff' : '#ffd23a',
      0.3,
      k,
      a
    );
  }
}
// ---------- rain of the weather item: streaks in a box around the camera (one draw call, moved in the shader), rings
// where drops hit the road ----------
const RAIN = (() => {
  const n = 640;
  const geo = new T.InstancedBufferGeometry();
  const drop = new Float32Array(n * 4).map(() => dice());
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('iDrop', new T.InstancedBufferAttribute(drop, 4));
  const mat = new T.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uEye: { value: new T.Vector3() }, uShow: { value: 0 } },
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.AdditiveBlending,
    vertexShader: `
attribute vec4 iDrop;uniform float uT;uniform vec3 uEye;varying vec2 vQ;varying float vKind;
void main(){vec3 box=vec3(34.,18.,34.),fall=vec3(.17,-.98,.06);vQ=position.xy;vKind=iDrop.w;
  vec3 p=mod(iDrop.xyz*box+fall*uT*(26.+9.*iDrop.w)-uEye+box*.5,box)+uEye-box*.5;                     // the same drops come round again
  vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p-fall*(1.1+.8*iDrop.w),1.);vec2 d=b.xy-a.xy;
  vec4 c=mix(a,b,position.y);c.xy+=normalize(vec2(d.y,-d.x)+1e-5)*position.x*.024*max(1.,-a.z*.12);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `
uniform float uShow;varying vec2 vQ;varying float vKind;
void main(){float a=(1.-abs(vQ.x))*(1.-vQ.y)*uShow;gl_FragColor=vec4(mix(vec3(.62,.82,1.),vec3(1.,.72,.95),step(.8,vKind))*a,a);}`
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 7;
  S.add(mesh);
  return { mesh, u: mat.uniforms };
})();
function rainTick(dt, t) {
  const u = RAIN.u;
  const on = RACE.rain > 0;
  u.uShow.value += ((on ? 0.95 : 0) - u.uShow.value) * Math.min(1, dt * 4);
  RAIN.mesh.visible = u.uShow.value > 0.01;
  if (!RAIN.mesh.visible) return;
  u.uT.value = t % 900;
  u.uEye.value.copy(cam.position);
  if (on)
    for (let k = 0; k < 3; k++) {
      const i = idw(st.idx + 4 + Math.floor(dice() * 70));
      const lat = spread(2 * W);
      emit(RING, at(i, lat, rampH(i, lat) + 0.05), '#bfe2ff', STILL, 0.34, 0.07);
    }
}
// ---------- the sound of a place: wind on open heights, little crystal bells in a cave (own synthesis, no files) ----------
// TRACK.wind(i) and TRACK.chimes(i) say how much of it there is at point i (0..1).
const AMBIENCE = { wind: null, echo: null, next: 0 };
// C major without the half tones: any two of them sound good together
const CHIME_NOTES = [1047, 1175, 1319, 1568, 1760, 2093, 2349];

function windVoice(ctx, out) {
  const seconds = 3;
  const noise = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = noise.getChannelData(0);
  let slow = 0;
  for (let i = 0; i < data.length; i++) {
    slow += (Math.random() * 2 - 1 - slow) * 0.06;
    data[i] = slow * 3 * Math.min(1, i / 2000, (data.length - i) / 2000);
  }
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'bandpass';
  f.Q.value = 1.6;
  f.frequency.value = 420;
  g.gain.value = 0;
  s.connect(f);
  f.connect(g);
  g.connect(out);
  s.start();
  return { f, g };
}
function echoRoom(ctx, out) {
  const d = ctx.createDelay(1);
  const back = ctx.createGain();
  d.delayTime.value = 0.27;
  back.gain.value = 0.42;
  d.connect(back);
  back.connect(d);
  d.connect(out);
  return d;
}

function chime(ctx, t, loud) {
  const f = CHIME_NOTES[(dice() * CHIME_NOTES.length) | 0];
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(loud, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0004, t + 1.5);
  for (const [times, share] of [
    [1, 1],
    [2.76, 0.28]
  ]) {
    const o = ctx.createOscillator();
    const part = ctx.createGain();
    part.gain.value = share;
    o.frequency.value = f * times;
    o.connect(part);
    part.connect(g);
    o.start(t);
    o.stop(t + 1.6);
  }
  if (pan) {
    pan.pan.value = dice() * 1.6 - 0.8;
    g.connect(pan);
    pan.connect(ctx.destination);
  } else {
    g.connect(ctx.destination);
  }
  g.connect(AMBIENCE.echo);
}

function ambience(t) {
  const quiet = muted || PAUSED;
  const A = AMBIENCE;
  if (!A.wind) {
    A.wind = windVoice(AC, AC.destination);
    A.echo = echoRoom(AC, AC.destination);
  }
  const gust = 0.75 + 0.25 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
  A.wind.g.gain.setTargetAtTime(
    quiet ? 0 : TRACK.wind(st.idx) * (0.1 + 0.14 * Math.min(1, st.spd / MAX)) * gust,
    t,
    0.5
  );
  A.wind.f.frequency.setTargetAtTime(320 + 260 * gust, t, 0.4);
  const share = quiet ? 0 : TRACK.chimes(st.idx);
  if (share > 0 && t >= A.next) {
    chime(AC, t + 0.02, 0.035 * share);
    A.next = t + (0.25 + dice() * 0.9) / share;
  }
}
// ---------- the sound of driving: engine, tyres, wind and warning beeps, once per picture ----------
let warnNext = 0;
// ground: pitch of the tyre noise, how much of it one hears while just rolling
const TYRE_SOUND = { asphalt: [1, 0], schnee: [0.45, 0.5], eis: [2.1, 0.12] };
// (T, E, X: a test can pass its own clock, engine and effects, e.g. from an OfflineAudioContext, to render the sound of
// a recorded drive)
function sound(dt, T, E = ENG, X = SFX) {
  if (T === undefined && (!AC || !ENG)) return;
  const t = T === undefined ? AC.currentTime : T;
  const inc = st.inc;
  if (T === undefined) {
    const off = muted || PAUSED;
    const v = VOL.mus;
    const fin = RACE.fin || RACE.wait;
    if (MUS.g) {
      MUS.g.gain.setTargetAtTime(off || fin ? 0 : v * (RACE.go ? (inc ? 0.16 : 0.4) : 0.1), t, fin ? 0.8 : 0.3);
      MUS.s.playbackRate.setTargetAtTime(st.lap >= LAPS && RACE.go ? 1.07 : 1, t, 1.5);
    } // last lap: a bit faster
    if (MUS.mg) MUS.mg.gain.setTargetAtTime(!muted && !PAUSED && fin ? v * 0.2 : 0, t, 0.8);
  }

  const thr = st.gas && st.stun <= 0 && !PAUSED && !RACE.wait;
  const spdF = RACE.go ? st.spd / MAX : RACE.charge ? 0.5 + Math.min(0.4, (RACE.gasAt - RACE.cd) * 0.4) : 0;
  E.update(t, dt, thr, spdF, st.boost > 0, !muted && !PAUSED && !RACE.wait, inc ? 0.5 : 1, TUN[st.idx] ? 1 : 0);
  // one shared voice for the nearest rival: close riders are heard briefly and in their direction, far ones fade
  {
    let nr = null;
    let nd = 1e9;
    for (const r of racers) {
      if (r.me || r.fin) continue;
      const d = dist2(r, st);
      if (d < nd && Math.abs(r.ey + r.y - (st.ey + st.y)) < 5) {
        nd = d;
        nr = r;
      }
    }
    if (nr) {
      const d = Math.sqrt(nd);
      const rx = nr.x - st.x;
      const rz = nr.z - st.z;
      const side = (rx * Math.cos(camYaw) - rz * Math.sin(camYaw)) / Math.max(d, 1);
      E.rival(
        t,
        !muted && !PAUSED && RACE.go,
        Math.max(0, 1 - d / 26),
        Math.max(-1, Math.min(1, -side)),
        nr.spd / MAX,
        nr.boost > 0,
        nr.model.kart ? 0.94 : 1.2
      );
    } else {
      E.rival(t, false, 0, 0, 0, false);
    }
  }
  if (X && X.coast)
    X.coast(
      t,
      !muted && !PAUSED && RACE.go && !st.gas && st.ground && st.stun <= 0 ? Math.min(1, st.spd / MAX) : 0,
      Math.min(1, st.spd / MAX)
    );
  const [tone, roll] = TYRE_SOUND[TRACK.surface(st.idx)] || TYRE_SOUND.asphalt;
  X.skid(
    t,
    PAUSED || !st.ground || st.stun > 0
      ? 0
      : st.dDir
        ? 1
        : st.grass && st.spd > 10
          ? 0.35
          : roll * Math.min(1, st.spd / MAX),
    st.lvl || 0,
    muted,
    st.kn || 0,
    tone
  );
  X.crowd(t, muted || PAUSED ? 0 : TRACK.crowd(st.idx) * (RACE.go ? 0.5 : 0.35));
  if (T === undefined) ambience(t);
  // warning tone: beeps get denser exactly as the projectile closes in (time to impact)
  if (inc && !PAUSED) {
    if (t >= warnNext) {
      if (T !== undefined) X.wbeep(t, inc.type, inc.t, PRJ[inc.type].hw);
      else sfx('wbeep', inc.type, inc.t, PRJ[inc.type].hw);
      warnNext = t + Math.max(0.065, Math.min(0.42, inc.t * 0.26));
    }
  } else {
    warnNext = 0;
  }
}
// ---------- HUD: item window roulette, item button, incoming warning ----------
const rollUI = { t: 0, last: -1 };
// ---------- item slots: front (used) and back (moves up); every item shows its rendered 3D model ----------
// every item shows a picture of its own 3D model (taken once at the start, ui/portraits.js). Group colour on the frame:
// T orange, V blue, N green, A red, S purple.
const ITEM_PIC = {};
const icon = k => (ITEM_PIC[fam(k)] ? '<img alt="" src="' + ITEM_PIC[fam(k)] + '">' : '');
const slotImg = (k, n) =>
  // 3 capsules = 3 pictures, one less after each use
  !k ? '' : k === 'turbo3' ? '<span class="c3">' + icon(k).repeat(n || 3) + '</span>' : icon(k);
function hudItem() {
  const a = st.item;
  const b = st.item2;
  const fa = slotImg(a, st.icount);
  $('itemIcon').innerHTML = fa;
  $('ibIcon').innerHTML = fa;
  $('item2Icon').innerHTML = slotImg(b, st.icount2);
  for (const [e, k] of [
    ['item', a],
    ['item2', b],
    ['ib', a]
  ]) {
    const el = $(e);
    el.classList.toggle('has', !!k);
    el.dataset.g = k ? IG[k] : '';
  }
  $('item').setAttribute('aria-label', a ? 'Item: ' + ITEMS[a].n : 'Item-Slot leer');
  if (a && a !== hudItem.f) flashName(ITEMS[a].n);
  hudItem.f = a;
}
function flashName(n) {
  const e = $('itemName');
  e.textContent = n;
  e.classList.remove('on');
  void e.offsetWidth;
  e.classList.add('on');
}
function hudRoll(dt) {
  const two = !!st.rollItem2;
  const back = !!st.item;
  $('item').classList.toggle('roll', st.roll > 0 && (two || !back));
  $('item2').classList.toggle('roll', st.roll > 0 && (two || back));
  if (st.roll <= 0) return;
  rollUI.t += dt;
  const el = 1.15 - st.roll;
  const step = el < 0.65 ? 0.055 : el < 0.9 ? 0.11 : 0.2;
  const ix = Math.floor(el / step);
  if (ix !== rollUI.last) {
    rollUI.last = ix; // v24.2: with a double box both slots spin at the same time
    if (two || !back) $('itemIcon').innerHTML = slotImg(IKEYS[(ix * 5 + st.id) % IKEYS.length], 0);
    if (two || back) $('item2Icon').innerHTML = slotImg(IKEYS[(ix * 5 + st.id + (two ? 3 : 0)) % IKEYS.length], 0);
    sfx('tick');
  }
}
const incEl = $('inc');
let incType = null;
// v21.2: edge arrow showing which side the incoming item comes from (camera frame), vibration once per warning
const incArr = $('incArr');
function hudIncoming() {
  const inc = st.inc;
  if (!inc || PAUSED) {
    incEl.classList.remove('on');
    incArr.classList.remove('on');
    incType = null;
    return;
  }
  if (incType !== inc.type) {
    incType = inc.type;
    $('incIcon').innerHTML = icon(inc.type);
    incArr.lastChild.innerHTML = icon(inc.type);
    buzz('warn');
  }
  {
    const pm = inc.p.mesh || inc.p.m;
    if (pm) {
      const rx = pm.position.x - st.x;
      const rz = pm.position.z - st.z;
      const fw = rx * Math.sin(camYaw) + rz * Math.cos(camYaw);
      const sd = rx * Math.cos(camYaw) - rz * Math.sin(camYaw);
      const th = Math.atan2(sd, fw);
      const W = innerWidth;
      const H = innerHeight;
      const ax = W / 2 + Math.sin(th) * W * 0.4;
      const ay = H * 0.46 - Math.cos(th) * H * 0.36;
      incArr.style.transform = `translate(${ax.toFixed(0)}px,${ay.toFixed(0)}px) rotate(${th.toFixed(3)}rad)`;
      incArr.firstChild.style.transform = '';
      incArr.lastChild.style.transform = `rotate(${(-th).toFixed(3)}rad)`;
      incArr.classList.add('on');
      incArr.classList.toggle('now', inc.t <= PRJ[inc.type].hw);
    }
  }
  const p = v3(st.x, st.ey + st.y + 3.3, st.z).project(cam);
  const x = (p.x * 0.5 + 0.5) * innerWidth;
  const y = (-p.y * 0.5 + 0.5) * innerHeight;
  incEl.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
  incEl.classList.add('on');
  const hw = PRJ[inc.type].hw;
  incEl.classList.toggle('now', inc.t <= hw);
  incEl.style.setProperty('--pd', Math.max(0.09, Math.min(0.5, inc.t * 0.3)).toFixed(2) + 's');
  $('incBar').style.transform = 'scaleX(' + Math.max(0, Math.min(1, inc.t / PRJ[inc.type].fin)).toFixed(3) + ')';
}
// ---------- ring around the drift button: its colour is the level one gets now, over it grows the next one while the
// drift charges ----------
const driftRing = { el: $('drift'), share: 0, level: 0 };
function hudDrift() {
  const level = st.dDir ? st.lvl : 0;
  const from = level ? LV[level - 1] : 0;
  const to = LV[Math.min(level, 2)];
  // in steps of 4 %: the page is only touched when something changes
  const share = !st.dDir || level > 2 ? 0 : Math.round(((st.dT - from) / (to - from)) * 25) / 25;
  if (share === driftRing.share && level === driftRing.level) return;
  Object.assign(driftRing, { share, level });
  const css = driftRing.el.style;
  css.setProperty('--p', share);
  css.setProperty('--next', LVC[level] || 'transparent');
  css.setProperty('--da', level ? LVC[level - 1] : st.dDir ? 'rgba(217,208,255,.3)' : 'transparent');
}
// ---------- items you can see on a racer: in his raised hand, hanging behind the vehicle, circling around it, his
// hologram ----------
const CIRCLING = ['turbo', 'turbo3'];
// in the hand once the roulette has locked, gone the moment it is used; the hammer grows and swings down when it
// strikes (r.ham = seconds since)
function handTick(r, t) {
  const m = r.model;
  const strikes = r.ham >= 0;
  const key = r.item && !HANGV.includes(r.item) && !CIRCLING.includes(r.item) ? r.item : null;
  m.holding = !!key || strikes;
  m.hold.visible = m.holding;
  for (const k of [key, strikes && 'hammer']) if (k && !r.hands[k]) m.hold.add((r.hands[k] = itemModel(k, 'hand')));
  for (const k in r.hands) {
    const h = r.hands[k];
    h.visible = k === key || (k === 'hammer' && strikes);
    if (!h.visible) continue;
    if (k === 'hammer') {
      const s = strikes ? Math.min(1, r.ham / 0.18) : 0;
      h.rotation.set(strikes ? -1.2 + s * 2.6 : -0.25, strikes ? (Math.min(1, s * 2) * Math.PI) / 2 : 0, 0);
      h.scale.setScalar(strikes ? 1.35 : 0.85);
    } // the head turns so that its face hits the ground
    else {
      h.rotation.y = Math.sin(t * 2 + r.id) * 0.4;
      h.position.y = 0.16 + Math.sin(t * 4 + r.id) * 0.02;
      itemMove(h, t + r.id, 0.3);
    }
  }
}

// hanging item (oil, bomb, fake box, grabber): sits directly on the rear; hangBlock() (items/hits.js) breaks it off
// when a hit comes from behind
function hangTick(r, t) {
  const key = HANGV.includes(r.item) && !r.fall && !r.fin ? r.item : null;
  let h = r.hangM;
  if (!key) {
    if (h) h.visible = false;
    return;
  }
  if (!h || h.userData.key !== key) {
    if (h) S.remove(h);
    h = r.hangM = itemModel(key, 'rear');
    h.userData.key = key;
    S.add(h);
  }
  h.visible = true;
  h.position.copy(hangPos(r, t));
  h.rotation.y = r.vh;
  itemMove(h, t, 0.5 + Math.sin(t * 3 + r.id) * 0.5);
}

// turbo capsules circle the vehicle, one per charge left; each use makes one disappear
function orbTick(r, t) {
  const n =
    CIRCLING.includes(r.item) && !r.fall && !r.fin && (r.me || dist2(r, st) < 3600)
      ? r.item === 'turbo'
        ? 1
        : r.icount || 3
      : 0;
  let o = r.orb;
  if (!n) {
    if (o) o.visible = false;
    return;
  }
  if (!o) {
    o = r.orb = new T.Group();
    for (let k = 0; k < 3; k++) {
      const w = new T.Group();
      const c = itemModel('turbo');
      c.rotation.z = -Math.PI / 2;
      w.add(c);
      o.add(w);
    }
    S.add(o);
  }
  o.visible = true;
  o.position.set(r.x, r.ey + r.y + 0.8, r.z);
  const R = r.model.kart ? 1.75 : 1.5;
  o.children.forEach((w, k) => {
    w.visible = k < n;
    const a = t * 3.4 + (k * Math.PI * 2) / n;
    w.position.set(Math.cos(a) * R, Math.sin(t * 5 + k * 2) * 0.12, Math.sin(a) * R);
    w.rotation.y = -a - Math.PI / 2;
  });
}

// Doppel-Ich: a see-through twin drives beside him and copies every move. It borrows the light version of rider and
// vehicle and the very same bones, only shifted sideways, so nothing has to be animated twice.
function holoMake(r) {
  const g = new T.Group();
  const m = r.model;
  const parts = [];
  const rider = m.rider.far ? [m.rider.far] : m.rider.near;
  for (const o of rider) {
    const c = new T.SkinnedMesh(o.geometry, fxM.holo);
    c.bindMode = 'detached';
    c.bind(o.skeleton, new T.Matrix4());
    g.add(c);
  }
  const car = new T.Mesh(m.chassisFar.geometry, fxM.holo);
  const wheels = new T.InstancedMesh(m.wheelSet.far.geometry, fxM.holo, m.wheels.count);
  for (const [o, from] of [
    [car, m.chassisFar],
    [wheels, m.wheels]
  ]) {
    o.matrixAutoUpdate = false;
    parts.push([o, from]);
    g.add(o);
  }
  g.traverse(o => {
    o.frustumCulled = false;
  });
  g.userData = { parts, of: m.own, side: 0 };
  return g;
}
function holoTick(r, dt, t) {
  let h = r.holo;
  if (!(r.decoy > 0) || !r.model.built) {
    if (h) h.visible = false;
    return;
  }
  if (h && h.userData.of !== r.model.own) {
    S.remove(h);
    h = null;
  }
  if (!h) S.add((h = r.holo = holoMake(r)));
  const n = NL[r.idx];
  const u = h.userData;
  if (!h.visible) u.side = 0;
  h.visible = true;
  u.side += ((latOf(r) > 0 ? -1 : 1) - u.side) * (1 - Math.exp(-Math.min(dt, 0.05) * 3));
  h.position.set(n.x * u.side * 2.6, 0, n.z * u.side * 2.6);
  fxM.holo.opacity = 0.3 + Math.sin(t * 3) * 0.06;
  for (const [o, from] of u.parts) {
    from.updateWorldMatrix(true, false);
    o.matrix.copy(from.matrixWorld);
    if (o.isInstancedMesh) {
      o.instanceMatrix.array.set(from.instanceMatrix.array);
      o.instanceMatrix.needsUpdate = true;
    }
  }
}
// everything that is under way on the track turns its own parts: rotors, rings, wings
function flyingTick(t) {
  for (const o of balls) itemMove(o.m, t);
  for (const o of drones) itemMove(o.mesh, t);
}
// the rocket he has turned into rolls a little and burns
function rocketTick(r, t) {
  const o = r.comet;
  if (!(r.cap > 0) || !o) return;
  o.position.set(r.x, r.ey + r.y, r.z);
  o.rotation.y = r.vh;
  itemMove(o, t);
  o.updateMatrixWorld();
  flame(o.matrixWorld, [0, 1.25, -1.95], 1.5, 3.2, '#ffb020', 1.3, 0);
}
// ---------- turbo flame: one small flame per exhaust pipe (the pipes are part of the vehicle: mount.auspuff); all
// flames of all riders are ONE draw call ----------
// A tapered tube whose radius bulges just behind the nozzle and wobbles along its length; the colour runs white-hot
// core -> boost colour -> soft transparent edge, flickering all the time. Kept small (FLAMME) so drift sparks stay the
// eye-catcher. Every pow() gets a clamped base: on iPhone (Metal) pow() of a tiny negative number is NaN, and one NaN
// pixel turns the whole bloomed picture black.
const JETS = (() => {
  const max = 40;
  const geo = new T.CylinderGeometry(0.05, 1, 1, 12, 8, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
  const look = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  const fire = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); // colour + strength; length + phase
  geo.setAttribute('iLook', look);
  geo.setAttribute('iFire', fire);
  const mat = new T.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    vertexShader: `
attribute vec4 iLook;attribute vec2 iFire;uniform float uT;varying float vT;varying vec2 vFlick;varying vec3 vN,vV;varying vec4 vLook;
void main(){vT=uv.y;vLook=iLook;vFlick=vec2(uT,iFire.y);
  vec3 p=position;float t=clamp(vT,0.,1.),prof=sin(min(1.,t*2.4+.12)*1.5708)*pow(max(1.-t*.92,0.),.8),w=sin(t*9.-uT*31.+iFire.y)*.5+sin(t*15.-uT*47.+iFire.y*1.7)*.5;
  p.xy*=prof*(1.+w*.18);p.x+=w*.06*t;p.y+=sin(t*7.-uT*23.+iFire.y)*.05*t;p.z*=iFire.x*(1.+sin(uT*37.+iFire.y)*.08);
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `
varying float vT;varying vec2 vFlick;varying vec3 vN,vV;varying vec4 vLook;
void main(){float t=clamp(vT,0.,1.),f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.),edge=mix(.45,1.,pow(f,1.3)),tail=pow(max(1.-t,0.),1.4),
    flick=.82+.18*sin(vFlick.x*53.+vFlick.y*3.+t*11.),core=smoothstep(.55,1.,f)*(1.-smoothstep(.05,.5,t));
  float a=clamp(vLook.a*edge*tail*flick,0.,1.);gl_FragColor=vec4(clamp(mix(vLook.rgb,vec3(1.,.97,.9),core*.9)*a,0.,1.),a);}`
  });
  const mesh = new T.InstancedMesh(geo, mat, max);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  S.add(mesh);
  return { mesh, look, fire, max, own: new T.Matrix4(), p: new T.Vector3() };
})();
// one flame for this picture: where on the vehicle (its world matrix and a point on it), radius and length in metres,
// colour, strength, phase of the flicker
function flame(world, at, w, len, colour, strength, phase) {
  const i = JETS.mesh.count;
  const c = tintOf(colour);
  if (i >= JETS.max) return;
  JETS.mesh.count++;
  dm.position.fromArray(at);
  dm.rotation.set(FLAMME.hoch, 0, 0);
  dm.scale.set(w, w, 1);
  dm.updateMatrix();
  dm.rotation.set(0, 0, 0);
  dm.scale.set(1, 1, 1);
  JETS.mesh.setMatrixAt(i, JETS.own.multiplyMatrices(world, dm.matrix));
  JETS.look.setXYZW(i, c.r, c.g, c.b, strength);
  JETS.fire.setXY(i, len, phase);
}
function flameTick(r, t) {
  const on =
    (r.boost > 0 || (r.me && RACE.charge)) && r.cap <= 0 && !r.fall && r.model.K.visible && (r.me || inView(r, 60));
  const pipes = r.model.mount.auspuff;
  const body = r.model.body;
  if (!on && !r.flaming) return;
  body.updateWorldMatrix(true, false);
  if (!on) {
    r.flaming = false;
    if (r.boost <= 0 && (r.me || inView(r, 30)))
      for (const q of pipes) smokeFx(JETS.p.fromArray(q).applyMatrix4(body.matrixWorld));
    return;
  }
  r.flaming = true;
  const wait = r.me && !RACE.go;
  const kick = r.kick > 0 ? 1 : 0;
  const colour = wait ? '#ffb020' : r.bCol || '#ffb020';
  const len = FLAMME.laenge * (1 + kick * FLAMME.kick) * (wait ? 0.55 : 1);
  const w = FLAMME.breite * (pipes.length > 1 ? 1 : 1.2) * (1 + kick * 0.35);
  const k = FLAMME.glut * (0.85 + dice() * 0.3) * (1 + kick * 0.6);
  pipes.forEach((q, n) => {
    flame(body.matrixWorld, q, w, len, colour, FLAMME.hell * (1 + kick * 0.5), r.id * 1.7 + n * 2.3);
    const p = JETS.p.fromArray(q);
    p.z -= 0.12;
    p.applyMatrix4(body.matrixWorld);
    glint(GLOW, p.x, p.y, p.z, colour, 0.52 * k, 0.7);
    glint(GLOW, p.x, p.y, p.z, '#fff4dc', 0.2 * k, 0.8);
    if ((r.me || inView(r, 20)) && dice() < FLAMME.funken)
      jet(SPARK, 1, r, p, [colour, '#fff1c0'], 5 - r.spd * 0.8, 2, 0.18, 0.05);
  });
}
function jetsFlush(t) {
  JETS.mesh.material.uniforms.uT.value = t % 600;
  if (JETS.mesh.count) for (const a of [JETS.mesh.instanceMatrix, JETS.look, JETS.fire]) a.needsUpdate = true;
}
// ---------- every frame: put each racer where the physics has him, then let vehicle and rider move ----------
// metres from the camera: fine model up to near (back to the light one beyond far), shadow up to shade; the fine one
// only for the `fine` nearest rivals
const RFR = { near: 17, far: 19.5, shade: 34, fine: 5, last: 99 };

// place on the track: heading, slope, banked road, lean of a bike, stunt spin (drawing only, the physics never waits
// for it)
function placeRacer(r, dt) {
  const m = r.model;
  const h = Math.min(dt, 0.05);
  // a push from another racer moves the physics at once; the shown vehicle glides there within ~0.1 s (no sideways pop)
  if (r.vox || r.voz || r.voh) {
    const k = Math.exp(-h * 16);
    r.vox *= k;
    r.voz *= k;
    r.voh *= k;
    const far = Math.hypot(r.vox, r.voz);
    if (far > 0.25) {
      r.vox *= 0.25 / far;
      r.voz *= 0.25 / far;
    }
    if (far + Math.abs(r.voh) < 1e-3) r.vox = r.voz = r.voh = 0;
  }
  m.K.position.set(r.x + r.vox, r.ey, r.z + r.voz);
  // drift: the model turns further into the bend than it really travels; an under-damped spring = a quick snap out,
  // then calm gliding
  const out =
    r.dDir && !r.fall
      ? r.dDir * (OPT.driftExtra + OPT.driftExtraLenk * Math.max(-1, Math.min(1, r.steer * r.dDir)))
      : 0;
  r.vyv += ((out - r.vyw) * OPT.driftFeder - r.vyv * OPT.driftDaempf) * h;
  r.vyw += r.vyv * h;
  r.hv = r.h + r.vyw;
  m.K.rotation.y = r.hv + r.spinA + r.voh;
  // uphill and downhill: slope of the road two points ahead and behind, along the nose; level in the air
  let slope = 0;
  if (r.ground && !r.fall) {
    const lat = latOf(r);
    const a = idw(r.idx - 2);
    const b = idw(r.idx + 2);
    const len = (((L[b] - L[a]) % LEN) + LEN) % LEN || 1;
    slope = -Math.atan((EL[b] + rampH(b, lat) - EL[a] - rampH(a, lat)) / len) * Math.cos(r.h - yawAt(r.idx));
  }
  r.gp += (Math.max(-FAHR.neigungMax, Math.min(FAHR.neigungMax, slope)) - r.gp) * Math.min(1, dt * FAHR.neigungFolgt);
  m.K.rotation.x = r.gp;
  // banked bend: the vehicle lies on the slope (in the air it keeps the lean it had)
  if (r.ground)
    r.gz =
      (r.gz || 0) + (Math.atan(TRACK.bank(r.idx)) * Math.cos(r.h - yawAt(r.idx)) - (r.gz || 0)) * Math.min(1, dt * 7);
  // a bike lies into the bend: a spring, a touch late, swings back once
  const lean = -Math.max(-OPT.bikeMax, Math.min(OPT.bikeMax, r.yr * OPT.bikeKurve + r.dDir * OPT.bikeDrift));
  r.lv += ((lean - r.lean) * OPT.fahrerFeder * 0.7 - r.lv * OPT.fahrerDaempf) * h;
  r.lean += r.lv * h;
  if (r.land > 0) r.land -= dt;
  if (r.bump > 0) r.bump -= dt;
  r.trickT = r.trick && r.air ? (r.trickT || 0) + dt : 0;
  const spin = Math.min(1, r.trickT / 0.42);
  m.B.position.y = r.y;
  m.B.rotation.set(
    r.air ? Math.max(-0.2, Math.min(0.16, -r.vy * 0.022)) : 0,
    spin * Math.PI * 2 * (r.id % 2 ? 1 : -1),
    (r.gz || 0) + (m.kart ? 0 : r.lean) + (r.bump > 0 ? Math.sin(r.bump * 40) * 0.08 : 0)
  );
}

// tyre marks while drifting, near the camera only
function skidTick(r) {
  if (!r.dDir || !r.ground || r.fall || !(r.me || dist2(r, st) < 900)) {
    r.skP = null;
    return;
  }
  const last = r.skP || (r.skP = []);
  const y = r.ey + r.y + 0.03;
  const h = r.hv;
  const nx = Math.cos(h);
  const nz = -Math.sin(h);
  rearWheels(r).forEach((w, k) => {
    const q = last[k];
    const far = q ? (w.x - q.x) ** 2 + (w.z - q.z) ** 2 : 99;
    if (far <= 0.25) return;
    const p = { x: w.x, y, z: w.z };
    if (far < 9) SKID.add(q, p, nx, nz, w.w * 0.42);
    last[k] = p;
  });
}

// what moves on the racer: springs and wheels, rider, face, ears and scarves
const PUSH = { back: 0, side: 0, up: 0 };
function poseRacer(r, dt, t) {
  const m = r.model;
  const d = m.d;
  const f = m.face;
  if (!m.rider) return;
  motionTick(r, m, d, dt, t);
  faceTick(f, d, r, dt);
  driverPose(r, m, d, f, dt, t);
  PUSH.back = d.acc;
  PUSH.side = r.spd * r.yr;
  PUSH.up = d.sv;
  swingTick(m.rider.swing, PUSH, Math.min(1, Math.abs(r.spd) / MAX), dt, t);
  if (m.near) faceShow(f, m.rider, dt);
}

// one soft dark spot under every vehicle, all twelve in one draw call
const SPOTS = new T.InstancedMesh(
  new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ map: softT, color: '#05030f', transparent: true, opacity: 0.6, depthWrite: false }),
  12
);
SPOTS.frustumCulled = false;
SPOTS.renderOrder = 1;
S.add(SPOTS);
const SPOT = {
  m: new T.Matrix4(),
  p: new T.Vector3(),
  q: new T.Quaternion(),
  e: new T.Euler(0, 0, 0, 'YXZ'),
  s: new T.Vector3()
};
function spotTick(r, k) {
  const m = r.model;
  const air = Math.max(0, 1 - r.y * 0.22);
  const on = m.K.visible && !r.fall && m.B.visible && air > 0;
  const [f, b] = m.mount.achsen;
  SPOT.e.set(r.gp, r.hv ?? r.h, r.gz || 0);
  SPOT.s.set(on ? (m.mount.breit * 2 + 0.9) * air : 0, 1, on ? (f[2] - b[2] + 2) * air : 0);
  SPOTS.setMatrixAt(
    k,
    SPOT.m.compose(
      SPOT.p.set(r.x, r.ey + 0.05 + (r.y < 1.2 && r.ground ? r.y : 0), r.z),
      SPOT.q.setFromEuler(SPOT.e),
      SPOT.s
    )
  );
}

// drawn at all? how fine? and how often does he move? (the twelfth racer far ahead needs no fresh pose sixty times a
// second)
function racerFrameTick(r, dt, t) {
  const m = r.model;
  placeRacer(r, dt);
  if (r.kick > 0) r.kick -= dt;
  m.wait = (m.wait || 0) + dt;
  if (!m.built || !m.K.visible) {
    hangTick(r, t);
    orbTick(r, t);
    holoTick(r, dt, t);
    flameTick(r, t);
    return;
  }
  const dist = r.me ? 0 : Math.hypot(r.x - cam.position.x, r.z - cam.position.z);
  detail(r, r.me || dist < (m.near ? Math.min(RFR.far, RFR.last * 1.12) : Math.min(RFR.near, RFR.last)));
  const every = dist < 30 ? 1 : dist < 65 ? 2 : 4;
  if ((FRAME + r.id) % every === 0) {
    handTick(r, t);
    poseRacer(r, Math.min(0.1, m.wait), t);
    m.wait = 0;
  }
  // protected after a hit: a calm, soft light along the outline that fades out in the last half second
  const u = m.paint.u;
  u.uProt.value.w = r.hitProt > 0 ? Math.min(1, r.hitProt / 0.5) * (0.85 + 0.12 * Math.sin(t * 3.1)) : 0;
  // a rival between the camera and your own vehicle turns see-through, so he never blocks the view of the road (his
  // item goes with him)
  u.uFade.value = r.me || dist > 6 ? 1 : Math.max(0.2, (dist - 2.6) / 3.4);
  if (!r.me && dist < 4.4) m.hold.visible = false;
  if (m.shade !== dist < RFR.shade) {
    m.shade = dist < RFR.shade;
    for (const o of m.casts) o.castShadow = m.shade;
  }
  skidTick(r);
  hangTick(r, t);
  orbTick(r, t);
  holoTick(r, dt, t);
  flameTick(r, t);
  rocketTick(r, t);
  if (r.lvl && r.dDir && r.ground && (r.me || dist < 30)) chargeFx(r, t);
  if (r.stun > 0 && (r.me || dist < 40)) dizzyFx(r, t);
}
// after the camera has moved: who is in the picture? (behind the camera or beyond 200 m nobody is drawn)
const CVW = new T.Vector3();
function racersCull() {
  cam.getWorldDirection(CVW);
  const wide = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * 1.1;
  const len = Math.hypot(CVW.x, CVW.z) || 1;
  const fx = CVW.x / len;
  const fz = CVW.z / len;
  if (!CER.on) {
    for (const r of racers) {
      const x = r.x - cam.position.x;
      const z = r.z - cam.position.z;
      const ahead = x * fx + z * fz;
      r.model.K.visible =
        r.me || (!PICK.on && ahead > -3 && ahead < 200 && Math.abs(x * fz - z * fx) < Math.max(0, ahead) * wide + 5);
    }
  }
  RFR.last =
    racers
      .filter(r => !r.me && r.model.K.visible)
      .map(r => Math.hypot(r.x - cam.position.x, r.z - cam.position.z))
      .sort((a, b) => a - b)[RFR.fine - 1] ?? 99;
  racers.forEach(spotTick);
  SPOTS.instanceMatrix.needsUpdate = true;
}
// ---------- race camera: slightly raised chaser ----------
// Looks into the bend ahead, follows the travel direction (so a drifting tail shows) and glides over jumps. All
// numbers: CAM in config/fahrwerte.js.
const camPos = new T.Vector3();
const look = new T.Vector3();
const want = new T.Vector3();
let camInit = false;
let camYaw = 0;
let camEl = 0;
let camAir = 0;
let camDK = 0;
let camBk = 0;
let shake = 0;
let fovB = 0;
let fovKick = 0; // yaw, road height, height in the air, share of drift, looking back, shaking, wider view
const camV = { acc: 0, pv: 0, bk: 0, dip: 0, dv: 0, pl: 0 };

// springs: stays back a little while accelerating, comes closer when braking or hit, further back in a turbo; dips on a
// landing
function cameraSprings(dt) {
  const h = Math.min(dt, 0.05);
  const acc = h > 0 ? Math.max(-60, Math.min(60, (st.spd - camV.pv) / h)) : 0;
  camV.pv = st.spd;
  camV.acc += (acc - camV.acc) * Math.min(1, dt * 6);
  const back =
    Math.max(-CAM.zugMax * 0.6, Math.min(CAM.zugMax, camV.acc * CAM.zug)) + (st.boost > 0 ? CAM.turboZurueck : 0);
  camV.bk += (back - camV.bk) * Math.min(1, dt * CAM.federn);
  if (st.land > camV.pl + 0.01) camV.dv -= CAM.landeDip * 13.5 * Math.min(1, (st.landK || 0.05) / 0.14);
  camV.pl = st.land > 0 ? st.land : 0;
  camV.dv += (-camV.dip * 90 - camV.dv * 12) * h;
  camV.dip += camV.dv * h;
}

// in a tunnel the camera stays inside the walls
function cameraWalls() {
  const i = nearestXZ(camPos.x, camPos.z, st.idx);
  if (!TUN[i]) return;
  const n = NL[i];
  const side = (camPos.x - P[i].x) * n.x + (camPos.z - P[i].z) * n.z;
  const lim = WF[i] - 0.2;
  if (Math.abs(side) > lim) {
    const push = Math.sign(side) * lim - side;
    camPos.x += n.x * push;
    camPos.z += n.z * push;
  }
}

// a knock: quick smooth swings to the side, up and around the view axis that die away (no random jumps from picture to
// picture)
function cameraShake(t) {
  if (shake <= 0) return;
  const a = Math.min(1, shake * 3.2);
  const k = a * a * CAM.wackeln;
  cam.translateX(k * Math.sin(t * 53));
  cam.translateY(k * Math.sin(t * 67 + 1));
  cam.rotateZ(k * 0.09 * Math.sin(t * 41 + 2));
}

function raceCamera(dt, t) {
  const x = st.x + (st.vox || 0);
  const z = st.z + (st.voz || 0); // the shown vehicle: a push from a rival glides, the camera too
  camDK += ((st.dDir ? 1 : 0) - camDK) * Math.min(1, dt * 5); // drift on/off blends in: no kink in the turn rate
  const ahead = yawAt(st.idx + Math.round(14 + st.spd * 0.45));
  const target =
    st.vh + wrap(ahead - st.vh) * (CAM.vorausschau - 0.04 * camDK) + st.slip * (0.1 + (CAM.driftDreh - 0.1) * camDK);
  camYaw += wrap(target - camYaw) * Math.min(1, dt * (4.2 - 1.6 * camDK));
  if (!camInit) {
    camYaw = target;
    camEl = st.ey;
    camAir = st.y;
    camDK = st.dDir ? 1 : 0;
    Object.assign(camV, { acc: 0, pv: st.spd, bk: 0, dip: 0, dv: 0, pl: 0 });
  }
  cameraSprings(dt);
  camEl += (st.ey - camEl) * Math.min(1, dt * 5);
  const y = st.fall ? Math.max(st.y, -3) : st.y;
  camAir += (y - camAir) * Math.min(1, dt * (y > camAir ? 3.2 : 6.5));
  // look back (button held): the camera jumps round to the front; after the finish it swings round to the rider's face
  const back = lookBack() && RACE.go && !st.fin ? 1 : 0;
  if (st.fin) {
    camBk += (1 - camBk) * Math.min(1, dt * 2.5);
  } else if (back !== camBk) {
    camInit = false;
    camBk = back;
  }
  const yaw = camYaw + camBk * Math.PI;
  const dist = CAM.d + camV.bk;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  want.set(x - sin * dist, camEl + CAM.h + camV.dip + camAir * 0.55, z - cos * dist);
  if (!camInit) {
    camPos.copy(want);
    camInit = true;
  }
  camPos.lerp(want, 1 - Math.exp(-dt * 25));
  const dx = camPos.x - x;
  const dz = camPos.z - z;
  const far = Math.hypot(dx, dz);
  const most = dist * 1.22;
  if (far > most) {
    camPos.x = x + (dx / far) * most;
    camPos.z = z + (dz / far) * most;
  }
  cameraWalls();
  cam.position.copy(camPos);
  if (st.boostEdge) {
    shake = Math.max(shake, CAM.turboRuck);
    fovKick = 1;
  }
  if (st.stun > 0 && ['mine', 'drone', 'ball'].includes(st.stunType)) shake = 0.25;
  shake = Math.max(0, shake - dt);
  look.set(x + sin * CAM.la, camEl + CAM.ly + camAir * 0.3 + camV.dip * 0.5, z + cos * CAM.la);
  cam.lookAt(look);
  if (st.gz) cam.rotateZ(-st.gz * CAM.kurvenNeigung * Math.cos(camBk * Math.PI));
  cameraShake(t);
  if (window.__camHook) window.__camHook(cam, st); // tests look from somewhere else
  // field of view: wider with speed and in a turbo; on narrow screens the width of a 16:9 picture is kept
  fovKick *= Math.exp(-dt * 2.4);
  fovB +=
    ((st.boost > 0 ? CAM.fovTurbo : 0) + (st.cap > 0 ? CAM.fovKapsel : 0) + CAM.fovKick * fovKick - fovB) *
    Math.min(1, dt * 7);
  const base =
    cam.aspect >= 16 / 9
      ? CAM.fov
      : (2 * Math.atan((Math.tan((CAM.fov * Math.PI) / 360) * (16 / 9)) / cam.aspect) * 180) / Math.PI;
  const fov = base + (st.spd / MAX) * CAM.fovTempo + fovB;
  if (!RACE.go && !fovB) cam.fov = fov;
  cam.fov += (fov - cam.fov) * Math.min(1, dt * 6);
  cam.updateProjectionMatrix();
}
// ---------- draws one picture: moving things, camera, light, then bloom and colour grading ----------
let FRAME = 0;
const HUDC = { lap: '', time: '', sl: -1, lapE: $('lapN'), timeE: $('time') };
function render(dt, t) {
  FRAME++;
  if (CER.on) ceTick(dt, t);
  else if (PICK.on) pkPre();
  R.info.reset();
  const fx = Math.sin(st.vh);
  const fz = Math.cos(st.vh);
  partTick(dt);
  JETS.mesh.count = 0;
  for (const r of racers) racerFrameTick(r, dt, t);
  SKID.flush();
  jetsFlush(t);
  WAVE.value = t;
  CROWD.tick();
  FW.tick(dt);
  farTick();
  padT.offset.y -= dt * 1.4;
  TRACK.frame(dt, t, CER.on ? CER.foc : st);
  cam.getWorldDirection(EYE);
  boxTick(dt, t);
  gemsDraw(t);
  flyingTick(t);
  hudRoll(dt);
  hudDrift();
  {
    const tc = RACE.rain > 0 ? 'rain on' : st.slow > 0 ? 'blue on' : '';
    if (HUDC.tint !== tc) {
      HUDC.tint = tc;
      $('tint').className = tc;
    }
  }
  const place = st.place;
  if (place !== st.lastPlace) {
    const pe = $('place');
    pe.innerHTML = place + '<sup>.</sup>';
    pe.className = 'o pop p' + place;
    setTimeout(() => pe.classList.remove('pop'), 200);
    st.lastPlace = place;
  }
  mmTick(dt, t);
  guardTick(dt, t);
  bandeTick(dt);
  raceCamera(dt, t);
  if (SHOW.cam) SHOW.cam(dt, t);
  racersCull();
  setsTick();
  // the light follows the rider in whole shadow-map pixels; a freely gliding light makes every shadow edge crawl while
  // driving
  const sf = CER.on ? CER.foc : st;
  {
    const tx = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x;
    const a = sf.x * SHX.x + sf.ey * SHX.y + sf.z * SHX.z;
    const b = sf.x * SHY.x + sf.ey * SHY.y + sf.z * SHY.z;
    const da = Math.round(a / tx) * tx - a;
    const db = Math.round(b / tx) * tx - b;
    const px = sf.x + SHX.x * da + SHY.x * db;
    const py = sf.ey + SHX.y * da + SHY.y * db;
    const pz = sf.z + SHX.z * da + SHY.z * db;
    sun.position.set(px + SUND.x * 100, py + SUND.y * 100, pz + SUND.z * 100);
    sun.target.position.set(px, py, pz);
  }
  // tunnel: warm fill light that travels with the rider, so riders and items stay readable
  {
    const it = TUN[st.idx] || TUN[idw(st.idx + 12)];
    tunL.intensity += ((it ? 60 : 0) - tunL.intensity) * Math.min(1, dt * 4);
    tunL.position.set(st.x + fx * 4, st.ey + 5.5, st.z + fz * 4);
    hemi.intensity += (TRACK.hemi[it ? 1 : 0] - hemi.intensity) * Math.min(1, dt * 3);
  }
  {
    const a = Math.min(st.lap, LAPS) + '/' + LAPS;
    if (a !== HUDC.lap) {
      HUDC.lap = a;
      HUDC.lapE.textContent = a;
    }
    if ((FRAME & 1) === 0) {
      const b = fmt(st.tot);
      if (b !== HUDC.time) {
        HUDC.time = b;
        HUDC.timeE.textContent = b;
      }
    }
  }
  if (RACE.fin && $('res').classList.contains('on')) {
    resT += dt;
    if (resT > 0.5) {
      resT = 0;
      fillResults();
    }
  }
  {
    const u = grade.uniforms;
    const o = st.boost > 0 ? Math.min(0.8, st.boost * 2) : 0;
    u.ln.value += (o - u.ln.value) * Math.min(1, dt * 18);
    if (u.ln.value < 0.004) u.ln.value = 0;
    if (o > 0) u.lr.value = Math.random() * 0.14;
    u.asp.value = cam.aspect;
  }
  hudIncoming();
  if (SHN > 1) {
    R.shadowMap.needsUpdate = FRAME % SHN === 0;
  }
  rainTick(dt, t);
  partFlush();
  if (!window.__norender) comp.render();
  if (CER.on || PICK.on) ceRestore();
}
const tunL = new T.PointLight('#ffc27a', 0, 34, 1.6);
S.add(tunL);
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
const comp = new EffectComposer(R, rt);
comp.renderTarget1.samples = 0;
comp.addPass(new RenderPass(S, cam));
// final picture; a track may set its own mood
const GRADE = { sat: 1.02, vig: 0.16, wb: [1.03, 1.0, 0.91], con: 1.04, bloom: [0.16, 0.4, 0.97], ...TRACK.grade };
const bloom = new UnrealBloomPass(new T.Vector2(256, 256), ...GRADE.bloom);
comp.addPass(bloom);
comp.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    sat: { value: GRADE.sat },
    vig: { value: GRADE.vig },
    wb: { value: new T.Vector3(...GRADE.wb) },
    con: { value: GRADE.con },
    ln: { value: 0 },
    lr: { value: 0 },
    asp: { value: 2 }
  },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'uniform sampler2D tDiffuse;uniform float sat,vig,con,ln,lr,asp;uniform vec3 wb;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=wb;c.rgb=clamp((c.rgb-.5)*con+.5,0.,1.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);float d=distance(vUv,vec2(.5));c.rgb*=1.-vig*smoothstep(.45,.9,d);' +
    // speed lines while boosting: thin white wedges from the screen edges towards the vanishing point, new on every
    // frame
    'if(ln>0.){vec2 q=vec2((vUv.x-.5)*asp,vUv.y-.38);float a=(atan(q.y,q.x)+lr)*5.2087,s=fract(a),hh=fract(sin(floor(a)*12.9898+lr*91.)*43758.5453),hw=.02+.04*hh,w=smoothstep(.5-hw-.015,.5-hw,s)*(1.-smoothstep(.5+hw,.5+hw+.015,s)),R=sqrt(.36*asp*asp+.5184),r0=mix(.2,.5,fract(hh*7.31))*R;c.rgb=mix(c.rgb,vec3(1.),w*smoothstep(r0,r0+.35*R,length(q))*.9*ln);}gl_FragColor=c;}'
});
comp.addPass(grade);
// ---------- picture size, full screen, start screen and pause menu ----------
function resize() {
  const cv = $('c');
  const w = Math.max(1, Math.round(cv.clientWidth || innerWidth));
  const h = Math.max(1, Math.round(cv.clientHeight || innerHeight));
  if (w === resize.w && h === resize.h && PR === resize.p) return;
  resize.w = w;
  resize.h = h;
  resize.p = PR;
  R.setSize(w, h, false);
  comp.setPixelRatio(PR);
  comp.setSize(w, h);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe($('c'));
addEventListener('pageshow', () => {
  resize.w = 0;
  resize();
});
addEventListener('orientationchange', () => {
  resize();
  setTimeout(resize, 250);
  setTimeout(resize, 700);
});
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
document.addEventListener('fullscreenchange', resize);
document.addEventListener('webkitfullscreenchange', resize);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    resize();
    setTimeout(resize, 300);
  }
});
const FS = { el: document.documentElement };
FS.can = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function goFull() {
  try {
    const el = FS.el;
    const f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (f && !(document.fullscreenElement || document.webkitFullscreenElement)) {
      const p = f.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  } catch (e) {}
}
if (FS.can) $('fsBtn').style.display = '';
$('fsBtn').addEventListener('click', () => {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    goFull();
  }
});
resize();
setupMap();
reset();
RACE.wait = true;
// start screen (exactly one button) and pause menu
$('startBtn').addEventListener('click', () => {
  if (!BOOT.ready) return;
  audio();
  askMotion();
  goFull();
  $('start').classList.remove('on');
  RACE.wait = false;
  hideTip();
  setTimeout(resize, 300);
});
const setPause = on => {
  PAUSED = on;
  $('pause').classList.toggle('on', on);
  if (on) {
    clearTouch();
    if (PERF.on) $('perfRep').textContent = perfReport();
  }
};
$('pauseBtn').addEventListener('click', () => {
  if (!RACE.wait) setPause(true);
});
$('pResume').addEventListener('click', () => setPause(false));
$('pRestart').addEventListener('click', () => {
  restart();
  audio();
});
$('pBuzz').hidden = !canBuzz;
const buzzText = () => {
  $('pBuzz').textContent = 'Vibration: ' + (SAVE.d.buzz === false ? 'aus' : 'an');
};
buzzText();
$('pBuzz').addEventListener('click', () => {
  SAVE.d.buzz = SAVE.d.buzz === false;
  SAVE.save();
  buzzText();
  if (canBuzz && SAVE.d.buzz) navigator.vibrate(BUZZ.turbo);
});
for (const [id, k] of [
  ['vMus', 'mus'],
  ['vEng', 'eng']
]) {
  const el = $(id);
  el.value = VOL[k];
  el.addEventListener('input', () => {
    VOL[k] = +el.value;
    try {
      localStorage.setItem('turboArenaVol', JSON.stringify(VOL));
    } catch (e) {}
  });
}
addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP') && !RACE.wait) setPause(!PAUSED);
});
document.addEventListener('visibilitychange', () => {
  clearTouch();
  if (document.hidden && !RACE.wait && !RACE.fin) setPause(true);
  last = performance.now();
});
addEventListener('pagehide', clearTouch);
// ---------- performance: measured quality steps, frame log, optional read-out (pause menu: "FPS-Anzeige") ----------
// Steps only change resolution / anti-aliasing / glow / shadow rate, never the shader set, so a change costs no
// rebuild.
// Phase 0: three steps the player can pick (Hoch / Mittel / Niedrig). Only picture work changes (resolution, edge
// smoothing, glow, shadow refresh, number of particles); physics, input, AI and every obstacle are the same on all
// steps.
const TIERS = [
  { pr: 1.6, ms: 4, bloom: 1, sh: 1, fx: 1 },
  { pr: 1.3, ms: 2, bloom: 1, sh: 1, fx: 0.75 },
  { pr: 1.05, ms: 0, bloom: 0, sh: 2, fx: 0.5 }
];
let SHN = 1;
const QA = { n: 0, sum: 0, slow: 0, lvl: 0, wait: 0, before: 0, base: 0, done: false, cap: false };
function setTier(k) {
  k = Math.max(0, Math.min(TIERS.length - 1, k));
  QA.lvl = k;
  const q = TIERS[k];
  CROWD.near = [46, 30, 0][k];
  CROWD.mid = [100, 80, 55][k];
  TRACK.tier(k);
  PR = Math.min(devicePixelRatio, q.pr);
  R.setPixelRatio(PR);
  bloom.enabled = !!q.bloom;
  const t2 = comp.renderTarget2;
  if (t2.samples !== q.ms) {
    t2.samples = q.ms;
    t2.dispose();
  }
  SHN = q.sh;
  FX = q.fx;
  R.shadowMap.autoUpdate = q.sh === 1;
  R.shadowMap.needsUpdate = true;
  resize();
  try {
    localStorage.setItem('ta_tier', String(k));
  } catch (e) {}
}
function quality(raw) {
  if (QA.done || window.__noqa || !BOOT.ready || document.hidden || PAUSED || PERF.skip > 0) return;
  QA.sum += Math.min(raw, 0.05);
  QA.n++;
  if (raw > 0.0205) QA.slow++;
  if (QA.n < 50) return;
  const avg = QA.sum / QA.n;
  const slow = QA.slow;
  QA.n = 0;
  QA.sum = 0;
  QA.slow = 0; // single long frames do not count: at least 6 of 10 frames must be slow
  if (QA.wait) {
    // did the last step down help at all? if not, the limit is elsewhere (e.g. the phone's 30-fps battery saver): go
    // back up and stop
    QA.wait = 0;
    // v24.5: at 30 Hz a lighter step only shows once the whole frame fits into 16.7 ms, so one step without gain proves
    // nothing: try the next one
    if (avg > QA.before * 0.93 && avg > 0.028 && avg < 0.04) {
      if (QA.lvl < TIERS.length - 1) {
        QA.wait = 1;
        setTier(QA.lvl + 1);
        PERF.skip = 30;
        return;
      }
      QA.cap = true;
      QA.done = true;
      setTier(QA.base);
      PERF.skip = 30;
      return;
    }
  } // not even the lightest step helps: a 30-fps limit (battery saver), keep the sharp picture
  if (slow >= 30 && QA.lvl < TIERS.length - 1) {
    QA.before = avg;
    QA.base = QA.lvl;
    QA.wait = 1;
    setTier(QA.lvl + 1);
    PERF.skip = 30;
  }
}
const PERF = {
  on: false,
  skip: 0,
  ema: 0.017,
  ms: new Float32Array(24000),
  n: 0,
  hit: [],
  acc: 0,
  cnt: 0,
  worst: 0,
  fps: 0,
  js: 0,
  jsAcc: 0,
  el: $('fps')
};
try {
  PERF.on = localStorage.getItem('ta_fps') === '1';
  const k = Math.min(TIERS.length - 1, +localStorage.getItem('ta_tier') || 0);
  if (k > 1) setTier(k - 1);
} catch (e) {}
function perfFrame(raw, js) {
  if (PERF.skip > 0) {
    PERF.skip--;
    return;
  }
  if (raw > 0.5) return;
  if (RACE.go && !PAUSED && !st.fin) {
    if (PERF.n < PERF.ms.length) PERF.ms[PERF.n++] = raw * 1000;
    if (raw > 0.1 && raw > PERF.ema * 2.5 && PERF.hit.length < 40)
      PERF.hit.push([RACE.t, st.idx, Math.round(raw * 1000)]);
    PERF.ema += (Math.min(raw, 0.2) - PERF.ema) * 0.05;
  }
  PERF.acc += raw;
  PERF.cnt++;
  PERF.jsAcc += js;
  if (raw > PERF.worst) PERF.worst = raw;
  if (PERF.acc >= 0.5) {
    PERF.fps = PERF.cnt / PERF.acc;
    PERF.js = PERF.jsAcc / PERF.cnt;
    if (PERF.on)
      PERF.el.textContent =
        'v' +
        BUILD +
        ' · ' +
        PERF.fps.toFixed(0) +
        ' FPS · längstes Bild ' +
        Math.round(PERF.worst * 1000) +
        ' ms · Rechnen ' +
        PERF.js.toFixed(1) +
        ' ms · Stufe ' +
        QA.lvl +
        (QA.cap ? ' · 30er-Grenze' : '');
    PERF.acc = 0;
    PERF.cnt = 0;
    PERF.jsAcc = 0;
    PERF.worst = 0;
  }
}
function perfReport() {
  const n = PERF.n;
  let gpu = '?';
  try {
    const g = R.getContext();
    const e = g.getExtension('WEBGL_debug_renderer_info');
    gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
  } catch (e) {}
  let L = [
    'Turbo Arena v' +
      BUILD +
      ' · Stufe ' +
      QA.lvl +
      ' · Auflösung x' +
      PR.toFixed(2) +
      (QA.cap ? ' · 30er-Grenze erkannt (Stromsparmodus?)' : ''),
    'Bild ' + resize.w + 'x' + resize.h + ' · Gerät x' + devicePixelRatio + ' · ' + gpu
  ];
  if (n > 30) {
    const a = Array.from(PERF.ms.subarray(0, n)).sort((x, y) => x - y);
    const avg = a.reduce((x, y) => x + y, 0) / n;
    const p = q => a[Math.min(n - 1, Math.floor(n * q))];
    L.push(
      'Rennen: ' +
        (1000 / avg).toFixed(0) +
        ' FPS im Schnitt · typisch ' +
        (1000 / p(0.5)).toFixed(0) +
        ' · schwächste 1 %: ' +
        (1000 / p(0.99)).toFixed(0) +
        ' FPS',
      'Bilder: ' +
        n +
        ' · über 50 ms: ' +
        a.filter(x => x > 50).length +
        ' · über 100 ms: ' +
        a.filter(x => x > 100).length
    );
    if (PERF.hit.length)
      L.push(
        'Hänger: ' +
          PERF.hit
            .slice(0, 12)
            .map(h => TRACK.section(h[1]) + ' ' + fmt(h[0]) + ' ' + h[2] + 'ms')
            .join(', ')
      );
  } else {
    L.push('Noch zu wenig Messwerte: erst ein Stück fahren, dann Pause.');
  }
  L.push(
    'Zeichnen: ' +
      R.info.render.calls +
      ' Aufrufe · ' +
      Math.round(R.info.render.triangles / 1000) +
      'k Dreiecke · Rechnen ' +
      PERF.js.toFixed(1) +
      ' ms'
  );
  return L.join('\n');
}
function perfUI() {
  $('pFps').textContent = 'FPS-Anzeige: ' + (PERF.on ? 'an' : 'aus');
  PERF.el.classList.toggle('on', PERF.on);
  $('pause').classList.toggle('fps', PERF.on);
  const r = $('perfRep');
  r.classList.toggle('on', PERF.on);
  if (PERF.on) r.textContent = perfReport();
}
// graphics choice in the pause menu: automatic (adapts to the device, default) or one fixed step (sharp / balanced /
// smooth)
const GFX = { names: ['Automatisch', 'Hoch', 'Mittel', 'Niedrig'], v: 0 };
try {
  GFX.v = Math.max(
    0,
    Math.min(3, SAVE.d.gfx !== null && SAVE.d.gfx !== undefined ? +SAVE.d.gfx : +localStorage.getItem('ta_gfx') || 0)
  );
} catch (e) {}
function gfxApply(user) {
  $('pGfx').textContent = 'Grafik: ' + GFX.names[GFX.v];
  $('sGfx').lastChild.textContent = 'Grafik: ' + GFX.names[GFX.v];
  if (GFX.v === 0) {
    if (user) {
      QA.done = false;
      QA.cap = false;
      QA.n = QA.sum = QA.slow = QA.wait = 0;
      setTier(0);
    }
  } else {
    QA.done = true;
    setTier(GFX.v - 1);
  }
  PERF.skip = 30;
  if (user) {
    try {
      localStorage.setItem('ta_gfx', String(GFX.v));
    } catch (e) {}
    SAVE.setGfx(GFX.v);
    if (PERF.on) $('perfRep').textContent = perfReport();
  }
}
$('pGfx').addEventListener('click', () => {
  GFX.v = (GFX.v + 1) % 4;
  gfxApply(true);
});
$('sGfx').addEventListener('click', e => {
  e.stopPropagation();
  GFX.v = (GFX.v + 1) % 4;
  gfxApply(true);
});
gfxApply(false);
saveHud();
// item mode (start screen): Rotation = 12 per lap (4 fixed + 8 drawn), Klassisch = all 25 with the place weights, Chaos
// = all 25, every item at its strongest weight
$('pFps').addEventListener('click', () => {
  PERF.on = !PERF.on;
  try {
    localStorage.setItem('ta_fps', PERF.on ? '1' : '0');
  } catch (e) {}
  perfUI();
});
perfUI();
$('ver').textContent = 'Version ' + BUILD;
// ---------- garage: rider, vehicle, wheels and track are chosen on tabs before the race ----------
// Every tab is one entry of TABS: what there is to choose, what is chosen now, what a tap does. The middle of the
// screen shows the real rider on the grid (camera: ui/podium.js, PICK), the bars show the values of the whole set
// (statsOf, config/garage.js).
const BARS = [
  ['Tempo', 'tempo', 0.97, 0.06],
  ['Beschleunigung', 'antritt', 0.88, 0.24],
  ['Gewicht', 'gewicht', 0.7, 0.85],
  ['Handling', 'lenk', 0.92, 0.16],
  ['Traktion', 'traktion', 0.85, 0.3],
  ['Mini-Turbo', 'mini', 0.9, 0.34]
]; // name, value, empty at, range (Erholung stays hidden)
const GARAGE = { tab: 'fahrer', heads: {}, parts: {}, bars: {} };
// pictures of vehicles and wheels are taken when their tab is opened for the first time
function partPicture(kind, id) {
  const k = kind + id;
  return GARAGE.parts[k] || (GARAGE.parts[k] = kind === 'vehicle' ? vehiclePicture(id) : wheelPicture(id));
}
const TABS = {
  fahrer: {
    label: 'Fahrer',
    cols: 4,
    list: () => Object.keys(RIDERS).map(n => ({ id: n, name: n.replace('Queen ', ''), img: GARAGE.heads[n] })),
    now: () => racers[0].name,
    pick(name) {
      chooseRider(name);
      SAVE.d.rider = name;
      SAVE.save();
    },
    head: () => [racers[0].name, RIDERS[racers[0].name].txt]
  },
  fahrzeug: {
    label: 'Fahrzeug',
    cols: 3,
    things: true,
    list: () => Object.keys(VEHICLES).map(id => ({ id, name: VEHICLES[id].name, img: partPicture('vehicle', id) })),
    now: () => racers[0].vehicle,
    pick(id) {
      choosePart('vehicle', id);
      SAVE.save();
    },
    head: () => [VEHICLES[racers[0].vehicle].name, VEHICLES[racers[0].vehicle].txt + '\n' + driftKind(racers[0]).txt]
  },
  raeder: {
    label: 'Räder',
    cols: 3,
    things: true,
    list: () => Object.keys(WHEELS).map(id => ({ id, name: WHEELS[id].name, img: partPicture('wheels', id) })),
    now: () => racers[0].wheels,
    pick(id) {
      choosePart('wheels', id);
      SAVE.save();
    },
    head: () => [WHEELS[racers[0].wheels].name, WHEELS[racers[0].wheels].txt]
  },
  strecke: {
    label: 'Strecke',
    cols: 2,
    wide: true,
    list: () => STRECKEN.map(s => ({ id: s.id, html: trackCard(s) })),
    now: () => TRACK.id,
    pick: travelTo,
    head: () => ['', '']
  }
};
const trackCard = s => {
  const b = SAVE.d.best[s.id];
  return (
    '<span class="gPic" style="background-image:url(' +
    fileUrl('tex/strecken/' + s.id + '.webp') +
    ')"></span><strong>' +
    s.name +
    '</strong><em>' +
    s.txt +
    '</em><span class="gFacts"><b>' +
    s.km +
    '</b><b>' +
    s.runden +
    ' Runden</b><b class="gStars">' +
    '✦'.repeat(s.stufe) +
    '<i>' +
    '✦'.repeat(3 - s.stufe) +
    '</i></b>' +
    (b ? '<b>Rekord ' + fmt(b) + '</b>' : '') +
    '</span>'
  );
};

function garageShow(tab) {
  const T0 = TABS[tab];
  GARAGE.tab = tab;
  const now = T0.now();
  const [title, text] = T0.head();
  const p = $('pick');
  p.classList.toggle('wide', !!T0.wide);
  $('gTabs').innerHTML = Object.entries(TABS)
    .map(
      ([id, t]) =>
        '<button data-tab="' +
        id +
        '" class="' +
        (id === tab ? 'on' : '') +
        '"><i class="gi gi-' +
        id +
        '"></i>' +
        t.label +
        '</button>'
    )
    .join('');
  const g = $('pkGrid');
  g.style.setProperty('--cols', T0.cols);
  g.innerHTML = T0.list()
    .map(
      e =>
        '<button data-id="' +
        e.id +
        '" class="' +
        (e.id === now ? 'on' : '') +
        '" aria-label="' +
        (e.name || e.id) +
        '">' +
        (e.html ||
          (e.img ? '<img alt=""' + (T0.things ? ' class="gThing"' : '') + ' src="' + e.img + '">' : '') +
            '<span>' +
            e.name +
            '</span>') +
        '</button>'
    )
    .join('');
  $('pkName').textContent = title;
  $('pkTxt').textContent = text;
  garageBars();
}
// the six values of rider x vehicle x wheels; a short green or red tail shows what the last tap changed
function garageBars() {
  const s = statsOf(racers[0]);
  $('pkBars').innerHTML = BARS.map(([label, key, lo, range]) => {
    const v = Math.max(0.06, Math.min(1, (s[key] - lo) / range)) * 100;
    const old = GARAGE.bars[key] ?? v;
    const d = v - old;
    GARAGE.bars[key] = v;
    return (
      '<div><span>' +
      label +
      '</span><i><b style="width:' +
      Math.min(v, old).toFixed(1) +
      '%"></b>' +
      (Math.abs(d) > 1
        ? '<u class="' + (d > 0 ? 'up' : 'down') + '" style="width:' + Math.abs(d).toFixed(1) + '%"></u>'
        : '') +
      '</i></div>'
    );
  }).join('');
}
function garagePick(tab, id) {
  TABS[tab].pick(id);
  if (tab !== 'strecke') {
    sfx('tick');
    garageShow(tab);
  }
}
function garageOpen(tab = GARAGE.tab) {
  if (!BOOT.ready) return;
  if (!Object.keys(GARAGE.heads).length && MM.url.length)
    racers.forEach((r, k) => {
      if (MM.url[k]) GARAGE.heads[r.name] = MM.url[k];
    });
  PICK.on = true;
  PICK.a = Math.PI;
  $('pick').classList.add('on');
  garageShow(tab);
}
function garageClose() {
  PICK.on = false;
  $('pick').classList.remove('on');
  safely('heads', mkHeads);
  menuLabels();
}
function menuLabels() {
  $('sPick').lastChild.textContent = 'Garage: ' + racers[0].name;
  $('sTrack').lastChild.textContent = 'Strecke: ' + TRACK.name;
  const l = $('trackLine');
  if (l) l.textContent = TRACK.name + ' · ' + LAPS + ' Runden';
}

// ---------- another track is another game file: remember the choice, show the travel picture, load the page again ----------
function travelTo(id) {
  const s = STRECKEN.find(q => q.id === id);
  if (!s || id === TRACK.id) return;
  try {
    localStorage.setItem('ta_track', id);
    sessionStorage.setItem('ta_travel', id);
  } catch (e) {}
  travelShow(s);
  setTimeout(() => location.reload(), 420);
}
function travelShow(s) {
  const e = $('travel');
  e.style.backgroundImage = 'url(' + fileUrl('tex/strecken/' + s.id + '.webp') + ')';
  $('travelName').textContent = s.name;
  e.classList.add('on');
}
// called once when everything is loaded: after a journey the menu opens where it was left
function menuReady() {
  menuLabels();
  let t = null;
  try {
    t = sessionStorage.getItem('ta_travel');
    sessionStorage.removeItem('ta_travel');
  } catch (e) {}
  $('travel').classList.remove('on');
  if (t) garageOpen('strecke');
}

$('sPick').addEventListener('click', e => {
  e.stopPropagation();
  garageOpen('fahrer');
});
$('sTrack').addEventListener('click', e => {
  e.stopPropagation();
  garageOpen('strecke');
});
$('pkOk').addEventListener('click', garageClose);
$('gTabs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) garageShow(b.dataset.tab);
});
$('pkGrid').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) garagePick(GARAGE.tab, b.dataset.id);
});
// drag beside the panels to turn the vehicle
{
  const p = $('pick');
  let x = null;
  p.addEventListener('pointerdown', e => {
    if (!e.target.closest('.gBox')) {
      x = e.clientX;
      PICK.dn = true;
    }
  });
  addEventListener('pointerup', () => {
    x = null;
    PICK.dn = false;
  });
  p.addEventListener('pointermove', e => {
    if (x !== null) {
      PICK.a -= (e.clientX - x) * 0.012;
      x = e.clientX;
    }
  });
}
// the saved choice counts from the first moment on (the models are put together as soon as their files are there)
if (RIDERS[SAVE.d.rider]) chooseRider(SAVE.d.rider);
dress(racers[0]);
menuLabels();
// ---------- podium: the ceremony after the race ----------
const PODH = [0, 1.5, 1.05, 0.75];
// three steps from the forge (heights = PODH), the numbers are written on
function podiumBuild() {
  const g = (CER.g = new T.Group());
  g.visible = false;
  S.add(g);
  itemPart('podest', g);
  for (let p = 1; p <= 3; p++) {
    const num = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.font = 'bold 100px Lilita One,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 10;
      c.strokeStyle = '#2a1450';
      c.fillStyle = '#fff0c2';
      c.strokeText(p, 64, 70);
      c.fillText(p, 64, 70);
    });
    const o = new T.Mesh(
      new T.PlaneGeometry(1.4, 1.4),
      new T.MeshBasicMaterial({ map: num, transparent: true, depthTest: false })
    );
    o.position.set([0, 3.4, -3.4][p - 1], PODH[p] / 2 - 0.02, 1.6);
    o.renderOrder = 10;
    g.add(o);
  }
}
const CEK = [
  'x',
  'z',
  'ey',
  'y',
  'h',
  'hv',
  'vyw',
  'vox',
  'voz',
  'voh',
  'spinA',
  'ground',
  'air',
  'spd',
  'boost',
  'stun',
  'dDir',
  'steer',
  'yr',
  'vy',
  'fall',
  'cap',
  'hitProt',
  'trick',
  'lean'
];
function ceFan() {
  if (!AC || muted) return;
  const t0 = AC.currentTime + 0.05;
  const v = 0.16 * (typeof VOL !== 'undefined' && VOL.mus !== undefined ? VOL.mus : 1);
  const note = (f, t, d, w) => {
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = w;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t0 + t);
    g.gain.linearRampToValueAtTime(v, t0 + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + t + d);
    o.connect(g);
    g.connect(AC.destination);
    o.start(t0 + t);
    o.stop(t0 + t + d + 0.05);
  };
  [
    [523.25, 0],
    [659.25, 0.16],
    [783.99, 0.32],
    [1046.5, 0.48]
  ].forEach(([f, t]) => {
    note(f, t, 0.3, 'square');
    note(f / 2, t, 0.3, 'triangle');
  });
  [523.25, 659.25, 783.99, 1046.5].forEach(f => {
    note(f, 0.8, 1.4, 'sawtooth');
    note(f / 2, 0.8, 1.4, 'triangle');
  });
}
function ceStart() {
  if (CER.on) return;
  const S3 = standings().slice(0, 3);
  CER.top = S3;
  CER.t = 0;
  CER.on = true;
  CER.card = false;
  CER.fw = 0;
  const i0 = CER.i0 ?? TRACK.podium;
  const c = at(i0, 0);
  const y = yawAt(i0);
  CER.c = c;
  CER.y = y;
  CER.ey = EL[i0];
  CER.g.position.set(c.x, CER.ey, c.z);
  CER.g.rotation.y = y;
  CER.g.visible = true;
  gems.forEach(g => (g.m.visible = false));
  critters.forEach(c => (c.m.visible = false));
  document.body.classList.add('cer');
  $('cerBtn').classList.add('on');
  CER.foc = { x: c.x, z: c.z, ey: CER.ey };
  CER.slot = S3.map((q, k) => {
    const xl = [0, 3.4, -3.4][k];
    return { x: c.x + Math.cos(y) * xl, z: c.z - Math.sin(y) * xl };
  });
  racers.forEach(r => {
    r.item = r.item2 = null;
    r.icount = 0;
    r.cap = 0;
    r.curse = 0;
    r.invert = 0;
  });
  for (const L of [X16, balls, traps, drones])
    // v24.7 podium: only riders and vehicles
    for (const o of L) for (const m of [o.m, o.mesh, o.h]) if (m) m.visible = false;
  ceFan();
  confetti();
}
function ceStop() {
  if (!CER.on) return;
  CER.on = false;
  if (CER.g) CER.g.visible = false;
  document.body.classList.remove('cer');
  $('cerBtn').classList.remove('on');
  racers.forEach(r => {
    r.model.K.visible = true;
  });
  critters.forEach(c => (c.m.visible = true));
}
function ceCard() {
  if (CER.card) return;
  CER.card = true;
  fillResults();
  $('res').classList.add('on');
  confetti();
  $('cerBtn').classList.remove('on');
}
$('cerBtn').addEventListener('click', ceCard);
function ceSave() {
  CER.sv = [];
  racers.forEach(r => {
    const o = {};
    for (const k of CEK) o[k] = r[k];
    CER.sv.push(o);
  });
}
function pkPre() {
  ceSave();
  for (let k = 1; k < racers.length; k++) {
    racers[k].ey = -400;
    racers[k].y = 0;
  }
} // the other riders are drawn far below the world while you choose
function ceTick(dt, t) {
  CER.t += Math.min(dt, 0.05);
  const T0 = CER.t;
  const top = CER.top;
  ceSave();
  racers.forEach(r => {
    r.spd = 0;
    r.boost = 0;
    r.stun = 0;
    r.dDir = 0;
    r.steer = 0;
    r.yr = 0;
    r.vy = 0;
    r.fall = false;
    r.cap = 0;
    r.trick = false;
    r.ground = false;
    r.air = false;
    r.vox = r.voz = r.voh = 0;
    r.vyw = 0;
    r.spinA = 0;
    r.hitProt = 0;
    r.ham = -1;
    const k = top.indexOf(r);
    const K = r.model.K;
    if (k < 0) {
      K.visible = false;
      r.x = CER.c.x;
      r.z = CER.c.z - 400;
      r.ey = -400;
      r.y = 0;
      return;
    } // everybody else (and what hangs on them) is drawn far away, not on the podium
    const d = T0 - [1.4, 0.8, 0.3][k];
    const u = Math.max(0, Math.min(1, d / 0.6));
    const e = 1 - Math.pow(1 - u, 3) * (1 + (1 - u) * 1.2);
    const H = PODH[k + 1];
    const sw = [0.5, 0.28, 0.16][k];
    const hop = d > 0.6 ? Math.abs(Math.sin((d - 0.6) * [4.2, 3.2, 2.6][k])) * [0.5, 0.22, 0.12][k] : 0;
    K.visible = u > 0;
    r.model.B.visible = true;
    r.x = CER.slot[k].x;
    r.z = CER.slot[k].z;
    r.ey = CER.ey;
    r.y = -(1 - e) * (H + 1.2) + H + hop;
    r.h = r.hv = CER.y + Math.sin(T0 * [2.4, 1.9, 1.6][k] + k) * sw;
    if (d > 0.7 && (!r.cT || T0 - r.cT > 1.4)) {
      r.cT = T0;
      r.react = { k: 'cheer', t: 0.9 };
    }
  });
  if (T0 < 7 && T0 > CER.fw) {
    CER.fw = T0 + 0.5;
    const c = CER.c;
    firework(c.x + (Math.random() - 0.5) * 34, CER.ey + 16 + Math.random() * 14, c.z + (Math.random() - 0.5) * 34, 36);
  }
  if (T0 > 2.2 && !CER.cf) {
    CER.cf = true;
    setTimeout(() => {
      CER.cf = false;
    }, 2600);
    if (!CER.card) confetti();
  }
  if (T0 > 7.5) ceCard();
}
function ceRestore() {
  racers.forEach((r, i) => {
    const o = CER.sv && CER.sv[i];
    if (o) for (const k of CEK) r[k] = o[k];
  });
}
// ----- camera for both -----
SHOW.cam = (dt, t) => {
  if (PICK.on) {
    if (!PICK.dn) PICK.a += dt * 0.45;
    const a = PICK.a;
    const x = st.x;
    const y = st.ey + st.y + 1.05;
    const z = st.z;
    const Rd = 6.6;
    cam.position.set(x + Math.sin(a) * Rd, y + 1, z + Math.cos(a) * Rd);
    cam.fov = 36;
    cam.updateProjectionMatrix();
    cam.lookAt(x, y - 0.05, z);
    return;
  }
  if (CER.on) {
    const T0 = CER.t;
    const u = Math.min(1, T0 / 5);
    const e = u * u * (3 - 2 * u);
    const a = (1 - e) * -1.25 + Math.sin(T0 * 0.35) * 0.14 * e;
    const rad = 17 - e * 7.5;
    const h = 1.1 + e * 2.1;
    const y = CER.y;
    const c = CER.c;
    const cy = CER.ey;
    const f = [Math.sin(y), Math.cos(y)];
    const rt = [Math.cos(y), -Math.sin(y)];
    cam.position.set(
      c.x + f[0] * rad * Math.cos(a) + rt[0] * rad * Math.sin(a),
      cy + h,
      c.z + f[1] * rad * Math.cos(a) + rt[1] * rad * Math.sin(a)
    );
    cam.fov = 46 - e * 6;
    cam.updateProjectionMatrix();
    cam.lookAt(c.x, cy + 1.9 + e * 0.4, c.z);
  }
};
// ---------- self-test (?bench=1): the AI drives a seeded lap, frame times are logged per section (see bench.js) ----------
let last = performance.now();
let AUTO = false;
if (/[?&]bench=/.test(location.search)) {
  window.__G = {
    get st() {
      return st;
    },
    CER,
    PICK,
    ceStart,
    chooseRider,
    choosePart,
    racers,
    RACE,
    R,
    BOOT,
    PERF,
    QA,
    setTier,
    SEC,
    N,
    TIERS,
    BUILD,
    restart,
    set auto(v) {
      AUTO = !!v;
    },
    setPR(v) {
      PR = v;
      R.setPixelRatio(PR);
      resize();
    }
  };
  import('./bench.js').catch(() => {});
}
let sndAcc = 0;
let sndN = 0;
// even motion: browsers report frame times with noise (Safari rounds them to whole milliseconds: 16, 17, 17, 16 ...).
// The game advances by the display's real frame interval instead, so every frame moves exactly the same distance.
const PACE = { p: 1 / 60, buf: [], n: 0 };
function pace(raw) {
  const b = PACE.buf;
  b.push(raw);
  if (b.length > 45) b.shift();
  if (++PACE.n % 15 === 0 && b.length >= 15) {
    const s = b.slice().sort((x, y) => x - y);
    const med = s[s.length >> 1];
    let best = 60;
    let bd = 1;
    for (const hz of [144, 120, 90, 75, 60, 50, 48, 40, 30, 24, 20]) {
      const d = Math.abs(med * hz - 1);
      if (d < bd) {
        bd = d;
        best = hz;
      }
    }
    PACE.p = bd < 0.08 ? 1 / best : med;
  }
  const k = Math.max(1, Math.round(raw / PACE.p));
  return Math.abs(raw - k * PACE.p) < PACE.p * 0.3 ? k * PACE.p : raw;
}
const CAP30 = { t: 0, shown: false };
function cap30(dt) {
  // v24.5: only once the automatic picture steps are settled (while it still tries lighter steps, 30 fps is not the
  // battery saver)
  if (CAP30.shown || !RACE.go || PAUSED || st.fin || !QA.done) return;
  if (PACE.p > 1 / 40 && PACE.p < 1 / 25) {
    CAP30.t += dt;
    if (CAP30.t > 3) {
      CAP30.shown = true;
      note('Nur 30 FPS: Stromsparmodus an? Für 60 FPS ausschalten', '#ffd27a');
      const m = $('msg');
      clearTimeout(flash.t);
      flash.t = setTimeout(() => m.classList.remove('on'), 4500);
    }
  } else {
    CAP30.t = 0;
  }
}
function loop(now) {
  const raw = (now - last) / 1000;
  const dt = raw < 0.25 ? Math.min(0.05, pace(raw)) : 0.05;
  last = now;
  if (raw < 0.25) quality(raw);
  if (resize.h > resize.w) {
    requestAnimationFrame(loop);
    return;
  }
  const j0 = performance.now();
  if (!PAUSED) {
    if (HSTOP > 0) HSTOP -= dt;
    else step(dt);
  }
  if (AC && ENG) {
    sndAcc += dt;
    if (++sndN % 3 === 0) {
      sound(sndAcc);
      sndAcc = 0;
    }
  }
  physLerp(true);
  render(PAUSED ? 0 : dt, now / 1000);
  physLerp(false);
  perfFrame(raw, performance.now() - j0);
  cap30(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
}

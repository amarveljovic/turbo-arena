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
  ueberTempo:26,             // nach einem Turbo: so schnell fällt das Tempo wieder aufs Höchsttempo (m/s²), Schwere halten ihren Schwung länger (GEWICHT.schwung)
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
  luftLenk:.8,               // in der Luft (Rampen) dreht sich die Nase so stark wie am Boden mal diesen Faktor …
  luftGrip:.12,              // … aber die Flugbahn folgt ihr nur träge (Anteil der Haftung am Boden): du zielst in der Luft und beißt bei der Landung zu
  luftSchub:.5,              // in der Luft schiebt der Motor nur so stark (kein Tempoverlust, nur weniger Zuwachs)
// --- Bodenhaftung und Sprünge ---
  schwerkraft:27,            // m/s² (echte Erde 9,8): hoch = kurze, satte Sprünge. Rampen über Lücken sind darauf abgestimmt
  kleben:.45,                // Kuppen und Kanten bis zu dieser Höhe (m): bleibt am Boden statt abzuheben (Rampen ausgenommen)
  neigungFolgt:10,           // wie schnell sich das Fahrzeug sichtbar an Steigung und Gefälle ausrichtet
  neigungMax:.3,             // größte sichtbare Neigung nach vorn/hinten (rad)
// --- Drift (Werte seit v13.1, von dir als „top“ bewertet) ---
  hop:2.6,                   // Hüpfer beim Driftstart (m/s nach oben, ≈ 19 cm, 0,24 s wie MK8)
  driftFolgt:10,             // wie schnell der Drift dem Stick folgt
  driftKick:.06,             // Gegenlenken: so stark nimmt eine Stickbewegung im Drift die Richtung sofort mit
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
// --- Trick über einer Rampe: Landeboost, länger je länger der Flug war ---
  trickBoost:[.4,.9],        // Dauer nach einem kurzen und nach einem langen Flug (s)
  trickFlug:1.5,             // ab so vielen Sekunden in der Luft gibt es den vollen Boost
  trickMul:1.24,             // Tempo im Landeboost
// --- Raketenstart: Gas drücken, wenn die „2“ erscheint ---
  startTempo:12,             // Tempo beim Losfahren (m/s)
  startDauer:.9,             // Länge des Start-Turbos (s)
  startMul:1.12              // Start-Turbo-Tempo (1,12 = 12 % über Höchsttempo)
};
// --- Drift-Charakter: wie ein Fahrzeug um die Kurve rutscht (VEHICLES[...].drift in garage.js wählt eine Art) ---
//   breit = Karts: das Heck schwingt weit aus, der Wagen schiebt erst nach außen und beißt sich dann in die Kurve
//   eng   = Bikes: kippt sofort hinein, zieht engere Bögen mit weniger Schräglage, lädt dafür etwas langsamer
// innen/mitte/aussen = Radius in Metern, je nachdem ob der Stick in die Kurve, neutral oder dagegen zeigt; winkel = Schräglage (rad);
// schub = Anteil der Kurve, der am Anfang noch fehlt (minus = Extra-Biss), schubZeit = so schnell verschwindet er (s); laden = Ladetempo
const DRIFTART={
  breit:{txt:'Kart: driftet weit, lädt schneller',innen:36,mitte:80,aussen:220,winkel:.58,schub:.45,schubZeit:.2,laden:1},
  eng:{txt:'Bike: driftet eng, dreht sofort ein',innen:31,mitte:66,aussen:190,winkel:.42,schub:-.3,schubZeit:.18,laden:.93}};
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
// --- Treffer: was ein Item mit dem Fahrzeug macht, solange man benommen ist ---
//     bis = langsamer wird er dadurch nicht (m/s), bremst = m/s², dreht = rad/s, schiebt = rutscht so schnell zur Seite (m/s)
const TREFFER={slip:{bis:9,bremst:26,dreht:13,schiebt:3.2},mine:{bis:.8,bremst:95,dreht:9},drone:{bis:.8,bremst:95,dreht:9},
  zap:{bis:MAX*.35,bremst:55,dreht:0},tumble:{bis:MAX*.5,bremst:45,dreht:9},ball:{bis:MAX*.3,bremst:70,dreht:11}};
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
const GEWICHT={ref:1.15,lenk:.25,wand:.5,lande:.5,schwung:.6,hang:.5};   // Hochzahlen: 0 = Gewicht egal, 1 = doppelt so schwer wirkt doppelt so stark
// --- Berg und Tal: bergab wird es schneller, bergauf langsamer (Schwere merken beides mehr: GEWICHT.hang) ---
const GEFAELLE={tempo:1.1,        // je 1 % Steigung so viel % Höchsttempo weniger, bergab genauso viel mehr
  zug:27,                     // so stark zieht der Hang beim Anfahren und Ausrollen (m/s², mal Steigung)
  turbo:.4};                  // im Turbo zählt der Berg nur so viel: er zieht dich hinauf
// --- Steilkurven: Wer zur tieferen Seite lenkt, hat mehr Halt und kommt enger herum; nach oben hinaus lenkt es sich schwerer ---
const STEIL={hinein:1.7, hinaus:.7, bremse:5};   // Lenkkraft je Neigung (0,15 = 15 %), und so viel weniger kostet die Kurve Tempo
// --- Untergründe (v23): seite = Seitenhaftung (1/s, wie schnell die Fahrtrichtung der Nase folgt), laengs = Antritt/Bremse,
//     lenk = Drehfreude, drift = wie fest der Drift greift, tempo = Höchsttempo. Traktion der Fahrer mildert alles außer Asphalt.
//     Asphalt: Strecke. nass: Regen-Item (Wetterumschwung). erde: Gras/Seitenstreifen (dazu FAHR.gras fürs Tempo). schnee, eis: Traumgipfel
//     (welcher Untergrund wo liegt, sagt jede Strecke mit surface(i) in ihrer layout.js). ---
const UNTERGRUND={
  asphalt:{seite:36,laengs:1,lenk:1,drift:1,tempo:1},
  nass:{seite:11,laengs:.85,lenk:.85,drift:.8,tempo:.97},
  erde:{seite:14,laengs:.8,lenk:.9,drift:.85,tempo:1},
  schnee:{seite:12,laengs:.85,lenk:.95,drift:.85,tempo:.985},
  eis:{seite:5.5,laengs:.7,lenk:.95,drift:.72,tempo:1}};
const UNTERGRUND_WECHSEL=7;   // so schnell gehen die Werte ineinander über, wenn der Untergrund wechselt (1/s)
// Werte der Fahrer, Fahrzeuge und Räder: src/config/garage.js (statsOf multipliziert sie)
// --- Kamera ---
const CAM={d:6.6,h:3.7,la:8,ly:.4,fov:60,          // Abstand, Höhe, Blickpunkt voraus, Blickhöhe, Blickfeld (Grad)
  fovTempo:3, fovTurbo:1.5, fovKick:6, fovKapsel:6,   // Blickfeld weiter: mit Tempo, im Turbo, kurzer Stoß am Turbo-Start, Turbo-Kapsel
  zug:.022, zugMax:.8, turboZurueck:.45, federn:3.5,  // Kamera bleibt beim Beschleunigen etwas zurück, kommt beim Bremsen näher, im Turbo weiter weg
  landeDip:.32,                                       // Kamera federt bei der Landung nach unten (m bei harter Landung)
  driftDreh:.5,                                       // Kamera dreht im Drift so stark mit (Anteil der Schräglage)
  vorausschau:.36,                                    // Kamera schwenkt schon vor der Kurve mit (Anteil; 0,3 = vorher)
  kurvenNeigung:.5,                                   // in Steilkurven neigt sich das Bild mit (Anteil der Straßenneigung)
  turboRuck:.12, wackeln:.2};                         // kleines Wackeln beim Turbo-Start (s); Ausschlag bei einem harten Treffer (m)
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

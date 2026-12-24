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

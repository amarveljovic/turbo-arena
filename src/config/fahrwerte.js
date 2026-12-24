// ---------- Fahrwerte: alles, was man beim Fahren spürt, an einer Stelle ----------
// Zum Feintunen nur hier Zahlen ändern, dann `python3 tools/build.py`. Gilt für alle zwölf Fahrer gleich (du und die KI);
// was Fahrer, Fahrzeuge und Räder unterscheidet, steht in garage.js.
// Einheiten: Meter, Sekunden, m/s (37,7 m/s ≈ 136 km/h), Winkel in Radiant (0,1 rad ≈ 6°).

// Höchsttempo
const MAX = 37.7;

const FAHR = {
  // --- Antritt und Bremse (m/s²) ---
  antritt: 36, // Schub aus dem Stand: höher = spritziger
  antrittRest: 15, // Schub kurz vor dem Höchsttempo: kleiner = läuft weicher ein
  ausrollen: 6, // ohne Gas: klein = rollt lange weiter
  bremse: 34,
  ueberTempo: 26, // nach einem Turbo zurück aufs Höchsttempo (Schwere halten ihren Schwung länger: GEWICHT.schwung)

  // --- Gras ---
  gras: 0.4, // Höchsttempo minus 40 %
  grasRand: 1.6, // über so viele Meter blendet es weich ein (kein Ruck an der Kante)
  grasBremse: 10, // so schnell bremst es herunter (m/s²)

  // --- Lenkung ---
  lenkGlaett: 26, // Glättung beim Einlenken: höher = direkter (26 ≈ 40 ms)
  lenkZurueck: 18, // Rückkehr zur Mitte beim Loslassen, etwas sanfter (18 ≈ 55 ms)
  lenkKraft: 1.65, // Drehrate bei vollem Einschlag (rad/s): höher = engere Kurven
  lenkTempo: 0.2, // bei Höchsttempo lenkt es um diesen Anteil ruhiger …
  lenkTempoMax: 1.25, // … und im Turbo noch etwas ruhiger, bis zu diesem Vielfachen des Höchsttempos
  lenkFolgt: 15, // wie schnell die Drehung der Lenkung folgt (Trägheit um die Hochachse)
  kurvenBremse: 5, // Kurven ohne Drift kosten Tempo (m/s² bei vollem Einschlag), damit sich Driften lohnt

  // --- Haftung: Die Lenkung dreht das Fahrzeug, die Fahrtrichtung folgt mit der Seitenhaftung (UNTERGRUND) ---
  maxRutsch: 0.45, // größter Winkel zwischen Nase und Fahrtrichtung ohne Drift: So geht die Kontrolle nie ganz verloren

  // --- In der Luft ---
  luftLenk: 0.8, // die Nase dreht sich so stark wie am Boden mal diesen Faktor …
  luftGrip: 0.12, // … die Flugbahn folgt ihr aber nur träge: Man zielt in der Luft und beißt bei der Landung zu
  luftSchub: 0.5, // der Motor schiebt nur so stark

  // --- Bodenhaftung und Sprünge ---
  schwerkraft: 27, // m/s² (Erde 9,8): hoch = kurze, satte Sprünge. Die Rampen über Lücken sind darauf abgestimmt
  kleben: 0.45, // über Kuppen und Kanten bis zu dieser Höhe bleibt es am Boden (Rampen ausgenommen)
  neigungFolgt: 10, // wie schnell es sich sichtbar an die Steigung legt
  neigungMax: 0.3, // größte sichtbare Neigung nach vorn und hinten

  // --- Drift (Winkel, Radien und Ladetempo je Bauart: DRIFTART) ---
  hop: 2.6, // Hüpfer beim Driftstart (m/s nach oben, ≈ 19 cm, 0,24 s)
  driftFolgt: 10, // wie schnell der Drift dem Stick folgt
  driftKick: 0.06, // Gegenlenken: so stark nimmt eine Stickbewegung die Richtung sofort mit
  driftWinkelLenk: 0.05, // so viel mehr oder weniger Schräglage, wenn man enger oder weiter lenkt
  driftRutschFolgt: 3.5, // wie schnell sich die Schräglage aufbaut
  driftTempo: 0.03, // ein enger Drift kostet bis zu 3 % Höchsttempo, der Drift-Turbo zahlt es zurück
  driftAusgang: 0.2, // beim Loslassen geht dieser Anteil der Schräglage in die Fahrtrichtung (schießt leicht nach innen)
  driftErholung: 6, // so schnell wird die Nase danach gerade (1/s)
  nachDriftGrip: 0.6, // kurz nach dem Drift etwas weniger Seitenhaftung: weicher Übergang statt Einrasten …
  nachDriftZeit: 0.3, // … so lange

  // --- Windschatten: dicht hinter einem Gegner lädt sich ein kleiner Schub auf ---
  windAbstand: 16, // höchstens so weit dahinter
  windBreite: 1.7, // höchstens so weit daneben
  windZeit: 1.1, // so lange dranbleiben
  windDauer: 0.8, // Länge des Schubs
  windMul: 1.15, // 15 % über Höchsttempo
  windMinTempo: 0.6, // erst ab 60 % des Höchsttempos

  // --- Trick über einer Rampe: Landeboost, länger je länger der Flug war ---
  trickBoost: [0.4, 0.9], // Dauer nach einem kurzen und nach einem langen Flug
  trickFlug: 1.5, // ab dieser Flugzeit gibt es den vollen Boost
  trickMul: 1.24,

  // --- Raketenstart: Gas drücken, wenn die „2“ erscheint ---
  startTempo: 12, // Tempo beim Losfahren
  startDauer: 0.9,
  startMul: 1.12
};

// ---------- Drift ----------
// Wie ein Fahrzeug um die Kurve rutscht. VEHICLES[...].drift in garage.js wählt die Art.
//   breit = Karts: Das Heck schwingt weit aus, der Wagen schiebt erst nach außen und beißt sich dann in die Kurve.
//   eng   = Bikes: kippen sofort hinein, ziehen engere Bögen mit weniger Schräglage und laden dafür etwas langsamer.
// innen, mitte, aussen = Kurvenradius, je nachdem ob der Stick in die Kurve, neutral oder dagegen zeigt
// winkel = Schräglage; laden = Ladetempo
// schub = Anteil der Kurve, der am Anfang noch fehlt (minus = beißt extra); schubZeit = so schnell verschwindet er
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

// Ladung: Einheiten je 1/60 s von weit bis eng (proBild), mal Tempo-Anteil (unter tempoMin nichts, ab tempoVoll alles),
// mal Mini-Turbo-Wert des Sets. Gezählt wird die Kurve, die man wirklich fährt; an der Wand zählt nichts.
// Ergebnis mit neutralem Stick: blau nach ≈ 1,0 s, orange ≈ 2,1 s, lila ≈ 3,2 s ab dem Hüpfer.
const LADUNG = { proBild: [3.2, 4.9], tempoMin: 10, tempoVoll: 24, miniAnteil: 0.5 };
// Stufen 1, 2, 3: nötige Einheiten, Funkenfarbe, Name
const LV = [216, 462, 708];
const LVC = ['#3fa9ff', '#ff8a1f', '#c04dff'];
const LVN = ['Blauer', 'Oranger', 'Lila'];
// Drift-Turbo je Stufe: [Dauer, Tempo-Faktor, Schub 1/s]
const BOOST = [
  [0.633, 1.25, 14],
  [1.767, 1.25, 16],
  [2.9, 1.25, 18]
];

// ---------- Straße ----------
// Berg und Tal: bergab wird es schneller, bergauf langsamer (Schwere merken beides mehr: GEWICHT.hang)
const GEFAELLE = {
  tempo: 1.1, // je 1 % Steigung so viel % Höchsttempo weniger, bergab genauso viel mehr
  zug: 27, // so stark zieht der Hang beim Anfahren und Ausrollen (m/s², mal Steigung)
  turbo: 0.4 // im Turbo zählt der Berg nur so viel: Er zieht einen hinauf
};

// Steilkurven: Zur tieferen Seite lenkt es sich leichter, nach oben hinaus schwerer (Anteil je Neigung)
const STEIL = {
  hinein: 1.7,
  hinaus: 0.7,
  bremse: 5 // so viel weniger kostet die Kurve Tempo
};

// Untergründe. Welcher wo liegt, sagt jede Strecke mit surface(i) in ihrer layout.js; nass macht das Wetter-Item.
// seite = Seitenhaftung (1/s, wie schnell die Fahrtrichtung der Nase folgt), laengs = Antritt und Bremse,
// lenk = Drehfreude, drift = wie fest der Drift greift, tempo = Höchsttempo.
// Die Traktion eines Sets mildert alles, was kein Asphalt ist.
const UNTERGRUND = {
  asphalt: { seite: 36, laengs: 1, lenk: 1, drift: 1, tempo: 1 },
  nass: { seite: 11, laengs: 0.85, lenk: 0.85, drift: 0.8, tempo: 0.97 },
  erde: { seite: 14, laengs: 0.8, lenk: 0.9, drift: 0.85, tempo: 1 },
  schnee: { seite: 12, laengs: 0.85, lenk: 0.95, drift: 0.85, tempo: 0.985 },
  eis: { seite: 5.5, laengs: 0.7, lenk: 0.95, drift: 0.72, tempo: 1 }
};
// so schnell gehen die Werte ineinander über, wenn der Untergrund wechselt (1/s)
const UNTERGRUND_WECHSEL = 7;

// ---------- Berührungen ----------
// Was ein Item mit dem Fahrzeug macht, solange man benommen ist:
// bis = langsamer wird man dadurch nicht, bremst = m/s², dreht = rad/s, schiebt = rutscht so schnell zur Seite
const TREFFER = {
  slip: { bis: 9, bremst: 26, dreht: 13, schiebt: 3.2 },
  mine: { bis: 0.8, bremst: 95, dreht: 9 },
  drone: { bis: 0.8, bremst: 95, dreht: 9 },
  zap: { bis: MAX * 0.35, bremst: 55, dreht: 0 },
  tumble: { bis: MAX * 0.5, bremst: 45, dreht: 9 },
  ball: { bis: MAX * 0.3, bremst: 70, dreht: 11 }
};

const WAND = {
  abprall: 0.05, // so stark schubst die Wand zurück (rad)
  verlust: 0.04, // Tempoverlust: Grundwert …
  verlustWinkel: 0.8, // … und mehr, je steiler man hineinfährt
  driftVerlust: 0.03, // im Drift weniger, damit lange Drifts an der Kante überleben
  driftWinkel: 0.5,
  schleifen: 6 // Tempoverlust pro Sekunde beim Entlangschleifen
};

// Fahrzeuge stoßen als je zwei Kreise zusammen: r = Radius, o = Abstand von der Mitte nach vorn und hinten,
// turn = so stark dreht ein Rempler die Richtung, loss = Tempoverlust
const CONT = { r: 0.95, o: 0.8, turn: 0.05, loss: 0.05 };

// Gewicht des Sets (statsOf), ref = Mittelwert. Schwer: schiebt andere weg, prallt weniger ab, lenkt minimal träger ein,
// federt tiefer. Höchsttempo und Kurvenradius hängen NICHT am Gewicht, damit beide Klassen Spaß machen.
// Hochzahlen: 0 = Gewicht egal, 1 = doppelt so schwer wirkt doppelt so stark.
const GEWICHT = { ref: 1.15, lenk: 0.25, wand: 0.5, lande: 0.5, schwung: 0.6, hang: 0.5 };

// ---------- Kamera ----------
const CAM = {
  d: 6.6, // Abstand
  h: 3.7, // Höhe
  la: 8, // Blickpunkt voraus
  ly: 0.4, // Höhe des Blickpunkts
  fov: 60, // Blickfeld (Grad); es wird weiter: …
  fovTempo: 3, // … mit Tempo
  fovTurbo: 1.5, // … im Turbo
  fovKick: 6, // … als kurzer Stoß am Turbo-Start
  fovKapsel: 6, // … mit der Turbo-Kapsel
  zug: 0.022, // bleibt beim Beschleunigen zurück und kommt beim Bremsen näher
  zugMax: 0.8,
  turboZurueck: 0.45, // im Turbo weiter weg
  federn: 3.5,
  landeDip: 0.32, // federt bei einer harten Landung so weit nach unten (m)
  driftDreh: 0.5, // dreht im Drift mit (Anteil der Schräglage)
  vorausschau: 0.36, // schwenkt schon vor der Kurve mit (Anteil)
  kurvenNeigung: 0.5, // neigt sich in Steilkurven mit (Anteil der Straßenneigung)
  turboRuck: 0.12, // Wackeln beim Turbo-Start (s)
  wackeln: 0.2 // Ausschlag bei einem harten Treffer (m)
};

// ---------- Bewegung, die man nur sieht: Die Steuerung wartet nie darauf ----------
const OPT = {
  // Karts: Die Karosserie neigt sich mit der Fliehkraft, im Drift etwas mehr, und federt nach (kleiner = schwingt mehr)
  rollKurve: 0.0017,
  rollDrift: 0.03,
  rollMax: 0.11,
  rollDaempf: 12,
  // Bikes legen sich in die Kurve
  bikeKurve: 0.32,
  bikeDrift: 0.14,
  bikeMax: 0.6,
  // Fahrer im Kart lehnen sich hinein und schwingen kurz nach (Feder, Dämpfung)
  fahrerKurve: 0.09,
  fahrerLenk: 0.05,
  fahrerDrift: 0.1,
  fahrerMax: 0.26,
  fahrerFeder: 70,
  fahrerDaempf: 14,
  // der Kopf schaut in die nächste Kurve und zu Gegnern direkt daneben
  kopfKurve: 0.9,
  kopfGegner: 0.5,
  // so weit schlagen die Vorderräder sichtbar ein (rad)
  radLenk: 0.42,
  radLenkBike: 0.2,
  // im Drift zeigt das Fahrzeug stärker in die Kurve, als es fährt (rad); beim Driftstart schwingt das Heck mit einem Ruck aus
  driftExtra: 0.06,
  driftExtraLenk: 0.02,
  driftFeder: 90,
  driftDaempf: 16,
  // die Nase hebt sich beim Antritt und taucht beim Bremsen; im Drift-Turbo drückt es den Fahrer in den Sitz
  nickAcc: 0.0035,
  turboNicken: 0.9,
  turboSitz: 0.12,
  // Zittern der Fahrbahn bei Tempo
  vibAsphalt: 0.002,
  vibStein: 0.01,
  vibGras: 0.016,
  // Reifenspuren (Anzahl Stücke), Driftfunken (1 = kleben am Rad, 0 = lange Spur), Größe des Driftrauchs
  spuren: 900,
  funkenMit: 0.85,
  rauch: 0.55
};

// Turbo-Flamme am Auspuff, dezent, damit die Driftfunken das Auffälligste bleiben: Länge, Radius, Extra-Länge am Start,
// Helligkeit, Neigung nach oben (rad), Größe der Glut, Funken je Bild
const FLAMME = { laenge: 1.3, breite: 0.15, kick: 0.7, hell: 1.3, hoch: 0, glut: 1, funken: 0.35 };

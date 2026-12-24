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

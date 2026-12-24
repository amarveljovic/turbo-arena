# track – was jede Strecke gemeinsam hat
- `track_api.js` der Vertrag `TRACK`: Angaben und Haken, über die eine Strecke dem Spiel sagt, was bei ihr besonders ist. Jede Zeile ist dort erklärt.
- `spline.js` `trackPath()`: aus wenigen Stützpunkten `[x, z, Höhe]` wird eine Punktreihe im Abstand von 0,6 m.
- `core.js` die Felder, die alle lesen: Punkte `P`, Richtung `TG`, links `NL`, Weglänge `L`, Höhe `EL`, Krümmung `CURV`; `at(i, seitlich, hoch)`, `yawAt(i)`.
- `surface.js` `rampH(i, lat)`: Höhe der Straße über `EL` (Rampen und was die Strecke über `TRACK.floor` dazugibt).
- `hazards.js` bewegte Hindernisse nach fester Uhr, für alle gleich, ohne Zufall. `walkers.js` Figuren, die langsam über die Straße gehen.
- `boost_pads.js` Aussehen der Turbo-Felder.

Alle Orte sind Streckenpunkte (0,6 m), `lat` ist der Abstand zur Mitte (+ = links in Fahrtrichtung).

## Neue Strecke
1. Ordner `src/tracks/<id>/` mit `points.js` (Weg) und `layout.js` (Breite, Abschnitte `SEC`, Mauern `WF`, Tunnel `TUN`, Haken in `TRACK`).
2. In `tools/build.py` unter `TRACKS` eintragen. Das Skript meldet, welche Namen noch fehlen.
3. Aussehen aus dem Baukasten in `src/world/` (Land, Straße, Lampen, Teile). `src/tracks/traumgipfel/` ist das beste Vorbild.
4. Karte in `config/strecken.js`, Bild `assets/tex/strecken/<id>.webp` (640 × 300), Name im Startskript der `index.html`, Datei in `sw.js`.
5. Prüfen: `tests/track_race.js <id>.html` (alle zwölf kommen an) und `tests/track_walls.js <id>.html` (nirgends durch die Wand).

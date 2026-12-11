# Tests (Drei-Linien-Drifttest, Touch, Rennen)

Diese Skripte prüfen das Spiel in einem Chrome ohne Bildschirm (Playwright). Sie werden nach jedem größeren Umbau erneut ausgeführt.

```
python3 tests/mk.py "$PWD/index.html"        # Testkopie nach /tmp/harness/site (mit Messhaken, auch gespiegelt als mirror.html)
(cd /tmp/harness/site && python3 -m http.server 8765 &)
node tests/drift.js "$(cat tests/scenR.json)"   # Rechtskurve: innen / Mitte / außen, eng-weit-eng, äußere Itembox, Daumen halten
node tests/drift.js "$(cat tests/scenL.json)"   # dasselbe spiegelverkehrt
python3 tests/plot.py drift_drei_linien.png      # überlagerte Fahrspuren + Ladezeiten
node tests/touch.js                              # echte Mehrfinger-Ereignisse: Gas halten, lenken, driften, Item
node tests/race.js                               # 3 Runden mit allen Gegnern
```

Der Drifttest startet immer am selben Punkt vor der Stadionkurve (Index 200, 4 m links der Mitte, 34 m/s).
Aufgezeichnet werden Zeit, Lenkwert, Driftrichtung, Fahrzeugausrichtung, Fahrspur, Ladung und Bandenkontakte.

## Leistung (seit v13.8)

```
node tests/bench.js '' 600     # Rechenzeit pro Bild (Schritt / Zeichnen), Zeichenaufrufe, Dreiecke, teuerste Funktionen
node tests/hitch.js 3 3        # 3 Runden KI-Rennen: meldet jede Stelle, an der NACH dem Start noch ein Shader gebaut
                               # oder eine Textur/Geometrie angelegt wird (jede davon kann auf dem Handy ein Hänger sein)
```

Soll: `hitch.js` meldet nach dem Start keine neuen `physical`/`standard`-Programme (v13.7: über 20, davon 16 auf einen
Schlag am Tunneleingang, weil das Tunnel-Licht ein- und ausgeschaltet wurde). `mk.py` baut dafür einen Autopiloten ein
(`window.__auto=true`: die KI fährt auch das Spielerfahrzeug).


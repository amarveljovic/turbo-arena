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

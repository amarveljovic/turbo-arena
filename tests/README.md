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

## Fahrphysik (seit v23)

```
node tests/physik.js [seite] ['{"FAHR":{"lenkZurueck":20}}']   # Antritt 0-50/90/99 %, Bremse, Turbo je Stufe, Ladung eng/neutral/weit,
                                                                 # Treffer-Erholung, gleiche Fahrt bei 30-144 FPS, Slalom je Untergrund
node tests/race.js [seite] ['{"__noItems":1}'] ['{"seed":3}']   # KI-Rennen; ohne Items + fester Zufall = vergleichbar
```
Das zweite Argument überschreibt Werte zum Ausprobieren (FAHR, UNTERGRUND, LADUNG, BOOST, STATS, GEWICHT), ohne neu zu bauen.

## Leistung (seit v13.8)

```
node tests/bench.js '' 600     # Rechenzeit pro Bild (Schritt / Zeichnen), Zeichenaufrufe, Dreiecke, teuerste Funktionen
node tests/hitch.js 3 3        # 3 Runden KI-Rennen: meldet jede Stelle, an der NACH dem Start noch ein Shader gebaut
                               # oder eine Textur/Geometrie angelegt wird (jede davon kann auf dem Handy ein Hänger sein)
```

Soll: `hitch.js` meldet nach dem Start keine neuen `physical`/`standard`-Programme (v13.7: über 20, davon 16 auf einen
Schlag am Tunneleingang, weil das Tunnel-Licht ein- und ausgeschaltet wurde). `mk.py` baut dafür einen Autopiloten ein
(`window.__auto=true`: die KI fährt auch das Spielerfahrzeug).


## Phase 0 (v15)

```
sh tests/phase0.sh                 # alles nacheinander, Protokoll in /tmp/res/phase0_test.txt
node tests/steer.js                # Lenk-Reaktion: L-R-L auf der Geraden (Zeit bis zur Gegenrichtung) und eng/weit im Drift
node tests/gems.js                 # Edelsteine: 9 -> 10 -> Treffer -> 6 -> 10, Tempo +7 %, Schild, KI, kein Blitz
node tests/respawn.js              # Sturz links/rechts von der Glockenbrücke, Schlussrampe + Graben ohne Respawn, Runde läuft weiter
node tests/save.js                 # Spielstand: einmalige Gutschrift, Browser ganz schließen und wieder öffnen
node tests/scen.js <name> [stufe]  # Rechen-/Zeichenzeit Start, Stadionkurve, Tunnel bis Brücke (SwiftShader: nur Vergleichswerte)
node tests/tour.js <ordner> '[{"name":"06","i":880,"lat":0}]'   # Rennkamera-Bilder an Streckenpunkten (Raster-Vergleich)
```

## v15.1: Fahrgefühl, Daumen-Stick, Trefferregeln

```
sh tests/v151.sh                   # alles nacheinander, Protokoll in /tmp/res/v151_test.txt
node tests/feel.js [seite]         # Tempo, Slalom (voll/60 %/30 %), freie Linie: geradeaus/lenkend aufs Gras, Bande am Boden
                                   # und im Tunnel (Kontakt-Position), selbst zurück vom Gras, weiter Drift, äußere Itembox
node tests/rivals.js [seite] [s]   # 12 KI-Fahrer: Positions- und Drehruckler des gezeigten Modells, extra direkt nach Kontakten
node tests/touch.js                # echter Mehrfinger-Test mit dem Daumen-Stick (23 Prüfungen)
node tests/gems.js                 # 10 -> Treffer -> 7, zwei Items zugleich = ein Treffer, Schutz 3,5 s + Kontur, 7 -> 4 -> 1 -> 0
node tests/clip.js tests/clips/joy.json /tmp/res/joy && sh tests/mkclip.sh /tmp/res/joy clip.mp4   # Stadionkurve mit Stick
```

Vergleich mit dem alten Stand: `python3 tests/mk.py <alte index.html> "" /tmp/harness/site/v150.html`, dann `node tests/feel.js v150.html`.


## v16: Items, Rotation, AUTO-Gas, Kronenwächter

```
node tests/items14.js              # v20: 14 Items, Gewichte, zwei Plätze, Hänger + Block, Rückblick-Wurf, alle Items benutzbar, 3D-Bilder
                                   # pro Platz/Runde, alle 25 Items im laufenden Rennen, Trefferereignis (Pose, Minimap) und Abwehr
node tests/auto.js                 # echte Touches: AUTO über GAS, Countdown ohne Auto-Gas, lenken/driften/Item, AUTO aus, Sturz
node tests/clip.js /tmp/res/clip16 tests/clips/v16.json && sh tests/mkclip.sh /tmp/res/clip16 v16.mp4   # Countdown, Drift, Treffer, Bergung
```


## v18: Kronenring nach den Vorlagen (Glocke, Tribüne, Garten, Werkstatttunnel, Feuerwerk)

```
python3 tests/mk.py "$PWD/index.html" "" /tmp/harness/site/dev.html   # Arbeitsfassung als zweite Testseite (dev.html)
node tests/bell.js [seite]         # Glockenbogen: Driftlinie an der pendelnden Glocke vorbei (8 Phasen), bewusster Kontakt, Trefferband
node tests/fw.js [seite] [ordner]  # Feuerwerk hinter den Schlössern: kein Start in Runde 1/2 (auch wenn alle Gegner schon in Runde 3
                                   # sind) und in einer ungültigen Runde 3, genau ein Start in der gültigen Runde 3, kein zweiter Start
                                   # nach Fahrzeug-Reset, Neustart räumt auf, neues Rennen zeigt es wieder, Pause hält die Schau an.
                                   # Mit Ordner: Rennkamera-Bilder der Schau. FW_PART=2: nur der Pausentest in der echten Spielschleife.
node tests/perf18.js <name> [seite] [rennen] [jedesNteBild]   # Messrennen mit 12 Fahrern: Zeichenzeit (p50/p95/max), Aufrufe und
                                   # Dreiecke je Vorlagen-Stelle, langsamste Bilder, alles nach dem Start neu Gebaute, Objektzahlen
node tests/leak.js [seite] [rennen=6]   # Neustart-Prüfung: mehrere volle Rennen hintereinander über „Nochmal fahren“. Nach jedem
                                   # Neustart wird die Szene gezählt. Bleiben darf nur, was benannt und begrenzt ist (Effektteile und
                                   # Item-Modelle in der Hand, höchstens eines je Fahrer und Art). Dazu: Feuerwerk genau einmal je Rennen.
node tests/clip.js <ordner> tests/clips/v18_glocke_drift.json   # Clip des Glocken-Manövers aus bell.js: innen im Drift anfahren,
                                   # gegenlenken, außen an der Glocke vorbei, Linie wieder zuziehen (weitere Rezepte: v18_jubel,
                                   # v18_werkstatt, v18_glocke, v18_feuerwerk)
node tests/view.js bild.png '[i,lat,h]' '[i,lat,h]' [w h] [seite] [zeit] [1]   # freie Kamera von Streckenpunkt zu Streckenpunkt
node tests/top.js bild.png cx cz hoehe [w h] [seite] [neigung]                 # Draufsicht für die Platzierung
node tests/q.js '<js, bekommt G>' [seite]                                      # Zahlen aus dem laufenden Spiel (Streckenpunkte, Zähler)
```

Die Zeiten aus `perf18.js` stammen vom Software-Renderer (SwiftShader) und gelten nur als Vergleich zweier Stände, die direkt
nacheinander auf derselben Maschine gemessen wurden. Sie sind keine iPhone-Werte.

## Wände (v20.6)

```
node tests/walls.js 1      # an JEDEM Streckenpunkt links/rechts gegen die Wand (steil + Drift), echte Abstände; dazu Strahlen gegen
                           # alles Gezeichnete: nichts darf in ein Fahrzeug am Kollisionsrand ragen. Soll: "ALLE WÄNDE DICHT"
```
Neue Deko an der Strecke → diesen Test laufen lassen. Ragt etwas in die Fahrbahn, Deko zurücksetzen oder die Wandlinie dort in der
Tabelle unter `WF` (src/track/track.js, v20.6) eintragen.

## AyVe-Skelettfahrer (v22.0)
- `tests/ayve_play.js`: Autopilot-Rennen, Bilder bei Start/Boost/Drift, meldet Fehler, Rig-Flag, Dreiecke.
- `tests/ayve_screens.js`: AyVe in Fahrerwahl und auf dem Podest.
- `tests/ayve_rigtest.html`: Einzelansicht Auto + Rig mit Pose-Parametern (steer, lean, throw, exp ...).
- `tests/bell_edge.js [von] [bis]`: rammt den Rand der Glockenbrücke an jedem Index (beide Seiten, steil/Drift/flach, mehrere Tempi und Breiten); meldet Durchkommen oder Teleport. Soll: `nbad:0`.
- `tests/lineup.js out.png [back|front|side|top]`: alle 12 Fahrer in zwei Reihen aus einer Kamera (Größenvergleich, braucht Harness auf :8765).

## v24.7 Nachtlauf
- `tests/aim.js`: Daumenstick zielt (Bombe vor/zurück, Spürkugel zurück), Käfer/Kugel starten nie hinter dem Fahrzeug, Krone schwebt, Itembox-Trefferradius und Nachladezeit.
- `tests/wall_stress.js [von] [bis] [schritt]`: Rammen mit Boost-Tempo (bis 1,9x), Luft, Betäubung; Soll `nbad:0` (zwei bekannte Rücksetzer: Graben ~1392-1404 rechts, Stadionrand ~2238-2250 links).
- `tests/edge_fall.js [schritt]` (v24.9): offene Kante der Glockenbrücke. Fährt an jedem n-ten Punkt beidseitig in die Kante (flach/steil, langsam/schnell/Boost, Drift) und verfolgt Sturz, Bergung und Respawn; jede Bewegung des Fahrzeugs (Nase/Mitte/Heck, drei Höhen), die eine gezeichnete Wand kreuzt (Pfeiler, Pfosten, Bordstein, Türme), ist ein Durchrutscher. Soll: `KANTE DICHT`, dabei weiterhin Stürze zwischen den Pfeilern.
- `tests/fall_floor.js`: Sturz von der offenen Glockenbrücke (Strahl-Test, nur Anhaltspunkt: trifft den Kronenwächter).

## Gleichheits-Prüfung (seit v24.8)

```
node tests/same.js [port]   # eine Zeile: Szene (Objekte, Dreiecke, Hash) + Hash von zwei Rennsimulationen mit festem Zufall
```
Für Umbauten ohne Spieländerung: Testseite vom alten und vom neuen Stand auf zwei Ports bauen (`tests/mk.py`), beide Zeilen müssen gleich sein.
(`tests/gems.js` meldet seit v23 7 veraltete Prüfungen zu Tempo-Bonus/Schutz, unabhängig vom Code-Umbau.)

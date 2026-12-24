# Tests

Alle Prüfungen laufen in einem Chrome ohne Bildschirm (Playwright). Ein Befehl macht alles:

```
python3 tools/build.py      # Spiel bauen
node tests/alle.js          # Testseiten bauen, Server starten, 21 Prüfungen auf beiden Strecken (rund 4 Minuten)
node tests/alle.js touch    # nur die Tests mit „touch" im Namen
```

Je Test erscheint eine Zeile, die ganze Ausgabe liegt in `/tmp/turbo-tests/<name>.txt`.

## Einen Test allein starten

```
python3 tests/mk.py "$PWD/index.html"                 # Testseiten nach /tmp/harness/site
(cd /tmp/harness/site && python3 -m http.server 8765 &)
node tests/track_race.js traumgipfel.html 21          # ohne Seite = Kronenring
```

`mk.py` baut aus dem fertigen Spiel Testseiten: `index.html` (Kronenring), eine je weiterer Strecke (`traumgipfel.html`) und `mirror.html`
(Kronenring gespiegelt). Dort liegt das Innenleben des Spiels unter `window.__G`. Neue Namen, die ein Test braucht, kommen in die Liste `NAMES`.

Jeder Test beginnt mit `lib/spiel.js`: Seite öffnen, warten, Fehler sammeln. Das Spiel läuft dann nicht von selbst, der Test ruft
`G.step(1/60)` und `G.render()` auf. Dadurch ist ein Lauf mit festem Zufall (`window.__seed(5)`) jedes Mal gleich.

## Was prüft was

| Datei | Prüft | Soll |
|---|---|---|
| `track_race.js` | ganzes Rennen mit zwölf KI-Fahrern: Runden, Stürze, Hänger | alle 12 im Ziel |
| `track_walls.js` | Wände und Kanten: an jedem Punkt flach, steil, mit Turbo, in der Luft | 0 durch die Wand, 0 verschwunden |
| `edge_fall.js` | offene Kante der Glockenbrücke mit Sturz und Bergung (Kronenring) | KANTE DICHT |
| `respawn.js` | Sturz und Bergung, Runde läuft weiter (Kronenring) | ALLE BESTANDEN |
| `regeln.js` | Edelsteine, Itemboxen, Wurfrichtung, Kugeln, Trefferstufen | ALLE BESTANDEN |
| `items14.js` | alle 14 Items: Verteilung, Einsatz, Mitziehen und Blocken, Bilder | ALLES OK |
| `touch.js`, `auto.js` | echte Mehrfinger-Eingaben, AUTO-Gas | 23/23, ALLE BESTANDEN |
| `pause.js`, `save.js` | Pausenmenü, Spielstand nach dem Schließen des Browsers | errors 0, ALLE BESTANDEN |
| `laden.js` | Start trotz schlechter Bedingungen: Browser ohne Entpacken, kaputtes Entpacken, scheiternde Downloads | ALLE BESTANDEN |
| `neustart.js` | „Nochmal fahren": nichts bleibt im Speicher liegen | NICHTS BLEIBT LIEGEN |
| `leistung.js` | keine neuen Shader im Rennen, Zeichenaufrufe, Dreiecke, Rechenzeit | SHADER OK, Zahlen nicht höher als im Skill `rendering-and-performance` |
| `sfxtest.js` | Klangcode rechnet alle Turbo-Klänge und fährt ohne Fehler | errors 0 |

Diese Werkzeuge geben Zahlen oder Bilder aus und entscheiden nicht selbst über „bestanden":

| Datei | Wofür |
|---|---|
| `same.js` | Umbau ohne Spieländerung: gleiche Zeile vorher und nachher = gleiches Spiel |
| `physik.js` | Antritt, Bremse, Turbo, Driftladung, Erholung nach Treffern, gleiche Fahrt bei 30 bis 144 FPS |
| `gelaende.js` | Steigung, Kuppe, Senke, Steilkurve, Untergründe, Drift von Kart und Bike, Gewicht beim Rempeln |
| `balance.js` | Rundenzeiten je Fahrer, Fahrzeug, Radsatz, bestes und schwächstes Set |
| `loadsize.js` | geladene Bytes bis zum Startknopf und danach |
| `sfxana.py` | misst die WAV-Dateien aus `sfxtest.js`: Länge, Lautstärke, Klangfarbe |
| `studio.js` | bleibt offen und macht auf Zuruf Bilder von jeder Stelle, jedem Menü und jedem Moment |
| `modelle.js`, `figuren.html` | Modelle einer GLB-Datei von allen Seiten, Fahrer mit allen Gesichtern |

## Studio

```
node tests/studio.js 9101 traumgipfel.html &           # öffnet das Spiel und wartet
curl -s --data-binary @bild.js 'localhost:9101/?shot=/tmp/bild.png'
```

`bild.js` ist der Rumpf einer Funktion mit `G` (Spiel) und `W` (Werkzeuge: freie Kamera, HUD ausblenden, Fahrer setzen, siehe Kopf der Datei).
Vor `G.render` muss `window.__norender = false` stehen.

## Regeln

- Der Rechner zeichnet ohne Grafikkarte. Zeiten und Bildraten sind nur Vergleichswerte zwischen zwei Ständen, nie Handy-Werte.
- Nach einer Änderung läuft der passende Test, vor einem Release `alle.js`.
- Ein neuer Test nutzt `lib/spiel.js`, sagt im Kopf, was er prüft und was herauskommen soll, und bekommt eine Zeile in `alle.js` und hier.

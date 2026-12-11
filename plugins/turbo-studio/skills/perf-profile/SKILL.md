---
name: perf-profile
description: "Leistung von Turbo Arena prüfen: Bildzeit, Zeichenaufrufe, Dreiecke, Shader-Hänger, Ladezeit, Speicher; nach Wirkung sortierte Verbesserungen fürs iPhone. Nutzen bei 'ruckelt', 'zu langsam', 'FPS', 'Ladezeit'."
argument-hint: "[voll | start | strecke | laden | Bereich]"
---

# Leistungs-Check

## Budgets (Ziel: iPhone, 60 FPS)
- Bildzeit gesamt ≤ 16,7 ms; davon Rechnen (Schritt) und Zeichnen getrennt betrachten.
- Keine neuen Shader-Programme, Texturen oder Geometrien nach dem Start (jeder Neubau kann ein Hänger sein).
- Zeichenaufrufe und Dreiecke: gegen die letzten gemessenen Werte in `tests/README.md`, `ROADMAP.md` oder früheren Berichten unter `design/studio/perf/` vergleichen. Steht kein Wert da: „kein Budget festgelegt“ sagen und einen vorschlagen.
- Ladezeit bis Startbildschirm und Download-Größe vor dem Start.

## Ablauf
1. Messdaten suchen: Gibt es aktuelle Zahlen (Berichte, Testprotokolle, Angaben des Entwicklers)? Wenn nicht, die Messbefehle aus `tests/README.md` nennen (z. B. `bench.js`, `hitch.js`, `scen.js`) und fragen, ob sie laufen sollen. Ohne Messung: Abschnitt „NICHT BEWERTET – KEINE DATEN“. Hinweis: Werte aus einem Browser ohne Grafikkarte (SwiftShader) taugen nur zum Vergleich vorher/nachher, nicht als iPhone-Wert.
2. Im Code nach typischen Kostentreibern suchen (Grep): Objekte, Materialien oder Vektoren, die pro Bild neu erzeugt werden; Lichter/Schatten, die an- und ausgeschaltet werden; nicht zusammengefasste statische Geometrie; große Texturen; Partikel ohne Obergrenze; teure Schleifen über alle Fahrer × alle Items.
3. Bericht:

```
## Leistung [Bereich] – Version [x]
Messgrundlage: [Befehl, Gerät, Datum] oder NICHT BEWERTET
| Messgröße | Budget | Ist | Status |
Größte Kostentreiber: | Stelle (Datei:Zeile) | Kosten | Beleg |
Verbesserungen nach Wirkung: | # | Maßnahme | erwarteter Gewinn | Aufwand | Risiko für die Optik |
```
4. Nach einer Änderung immer gleich messen wie vorher und beide Zahlen zeigen.

Ablage: `design/studio/perf/[datum]-[bereich].md`.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

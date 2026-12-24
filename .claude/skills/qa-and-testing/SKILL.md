---
name: qa-and-testing
description: Turbo Arena QA (which test to run, regression, bug list, owner playtest notes, release checklist, honest status levels) - use before calling anything done, before a release, when a bug is reported, or when the owner sends test notes.
---
# QA & Testing

**Zweck:** Nichts gilt als fertig ohne passenden Beleg, und der gemeldete Stand stimmt immer.

**Wann:** nach jeder Änderung (kurzer Test), vor jedem Release (volle Runde), bei Fehlermeldungen.

## Testkarte (Befehle in `tests/README.md`)
| Änderung | Test |
|---|---|
| Umbau ohne Spieländerung | `same.js` vorher und nachher, beide Strecken |
| Lenkung, Drift, Fahrgefühl | `physik.js`, `gelaende.js` |
| Werte der Fahrer, Fahrzeuge, Räder | `balance.js` |
| Wände, Strecke, Sturz | `track_walls.js`, `edge_fall.js`, `respawn.js` |
| Items, Treffer, Edelsteine | `items14.js`, `regeln.js` |
| KI, Rennen | `track_race.js` |
| Modelle, Gesichter, Bilder | `studio.js`, `modelle.js`, `figuren.html` |
| Klang | `sfxtest.js` |
| Touch, Pause, Spielstand | `touch.js`, `auto.js`, `pause.js`, `save.js` |
| Leistung, Hänger, Speicher | `leistung.js`, `neustart.js`, `loadsize.js` |
| Release | `alle.js` (alles zusammen, vier zugleich) |

Testkopie immer mit `python3 tests/mk.py "$PWD/index.html"` nach `python3 tools/build.py` (`alle.js` macht das selbst).

## Status-Stufen
Siehe `CLAUDE.md`. Ergebnisse mit echten Zahlen, nie „bestanden“ ohne Lauf. Wackelige Tests als wackelig nennen (Quote).

## Fehler-Schwere
S1: Absturz, schwarzes Bild oder Rennen unspielbar, das blockiert den Release. S2: Fehler mit Umweg. S3: Schönheitsfehler.

## Fehlerliste
Ein gemeldeter Fehler, der nicht sofort behoben wird, bekommt eine Datei `design/studio/bugs/BUG-###-kurzname.md`
(nächste freie Nummer):
```
# BUG-### Titel
Status: offen · Schwere: S1/S2/S3 · Version: BUILD · Gerät · Häufigkeit: immer/manchmal/einmal
Schritte: 1. … · Erwartet: … · Tatsächlich: …
Vermutete Stelle: src/<paket>/<datei>.js:Zeile (Funktion), als Vermutung gekennzeichnet
Test, der es künftig fängt: vorhandener Test oder Idee
```
Höchstens 3 Rückfragen (Gerät, Version, passiert es immer?). Geschlossen wird nur mit nachvollziehbarer Behebung (Commit)
**und** einem passenden erfolgreichen Test oder einer reproduzierbaren Verifikation (die Schritte von oben laufen jetzt fehlerfrei).
Ein Verweis auf eine Codezeile allein reicht nicht. Dann Status „behoben in vX“ plus Datum und Beleg. Sofort behobene Kleinigkeiten brauchen keine Datei.

## Testnotizen des Owners
Notizen vom iPhone (Stichpunkte, Sprachnotiz-Text) werden zu einer sortierten Liste:
1. Jeden Punkt einordnen: Fehler · Gefühl · Balance · Leistung · Bedienung · Optik/Ton · Wunsch.
2. Gleiche Punkte zusammenfassen und gegen `ROADMAP.md` abgleichen (schon geplant oder erledigt?).
3. Ausgabe: kurzer Gesamteindruck (auch was gut war), Tabelle `# | Art | Beobachtung | Schwere S1–S3 | in Roadmap? | Vorschlag`,
   die 3 wichtigsten Punkte und offene Fragen. S1- und S2-Fehler kommen in die Fehlerliste.
Ablage nur bei Bedarf: `design/studio/playtests/datum.md`.

## Release-Checkliste
Build-Version erhöht (`BUILD` in `src/core/version.js`, `build.py` zieht `sw.js` nach) · kurzer Test pro Änderung grün · `alle.js` ohne Fehler ·
`leistung.js` 0 neue Programme · Konsole ohne Fehler · PR mit Beschreibung · **Merge erst nach Freigabe des Owners** · Pages-Deploy über Actions-Run prüfen.

## Rückmeldung an den Owner
In klaren Worten: was geht, was nicht und was er auf dem iPhone testen soll (höchstens 3 Punkte). Sichtprüfungen laufen intern. Bilder gibt es nur auf Wunsch oder bei wichtigen Gestaltungsentscheidungen, keine Protokoll- oder Bildermengen.

## Typische Fehler
Nur in der Spiegelversion oder nur rechts getestet. Leistung mit SwiftShader als iPhone-Wert ausgegeben. Neue Funktion ohne Test, keine Lücke gemeldet.

## Ressourcen
Re-runs nur für fehlgeschlagene Tests. Ist seit dem letzten grünen Lauf nichts geändert, wird nicht neu getestet.

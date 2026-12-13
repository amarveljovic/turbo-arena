---
name: qa-and-testing
description: Turbo Arena QA (which test to run for a change, regression, bug severity, release checklist, honest status levels) - use before calling anything done, before a release, or when a bug is reported.
---
# QA & Testing

**Zweck:** Nichts gilt als fertig ohne passenden Beleg, und der gemeldete Stand stimmt immer.

**Wann:** nach jeder Änderung (kurzer Test), vor jedem Release (volle Runde), bei Fehlermeldungen.

## Testkarte (Befehle in `tests/README.md`)
| Änderung | Test |
|---|---|
| Lenkung, Drift, Fahrgefühl | `drift.js` (R+L), `steer.js`, `feel.js` / `feel21.js` |
| Wände, Strecke, Sturz | `walls.js`, `respawn.js` |
| Items, Treffer | `items14.js`, `multihit.js`, `balls.js`, `dbl.js` |
| KI, Rennen | `race.js`, `ai.js`, `rivals.js` |
| Fahrer, Modelle | `rider.js`, `rider_podium.js`, `loadsize.js` |
| Touch, Pause, Spielstand | `touch.js`, `pause.js`, `save.js` |
| Leistung, Hänger, Speicher | `hitch.js`, `bench.js`, `perf18.js`, `leak.js` |
| Release | `accept.js` + Leistung + ein volles KI-Rennen |

Testkopie immer mit `python3 tests/mk.py "$PWD/index.html"` nach `python3 tools/build.py`.

## Status-Stufen
Siehe `CLAUDE.md`. Ergebnisse mit echten Zahlen, nie „bestanden“ ohne Lauf. Wackelige Tests als wackelig nennen (Quote).

## Fehler-Schwere
S1: Absturz, schwarzes Bild oder Rennen unspielbar, das blockiert den Release. S2: Fehler mit Umweg. S3: Schönheitsfehler.

## Release-Checkliste
Build-Version erhöht (`BUILD` in 22, `build.py` zieht `sw.js` nach) · kurzer Test pro Änderung grün · volles KI-Rennen alle im Ziel ·
`hitch.js` 0 neue Programme · Konsole ohne Fehler · PR mit Beschreibung · **Merge erst nach Amars OK** · Pages-Deploy über Actions-Run prüfen.

## Für Amar
Keine Bilder, Videos oder Protokolle schicken. Nur in klaren Worten: Was geht, was nicht, was soll er auf dem iPhone testen (höchstens 3 Punkte).

## Typische Fehler
Nur in der Spiegelversion oder nur rechts getestet. Leistung mit SwiftShader als iPhone-Wert ausgegeben. Neue Funktion ohne Test, keine Lücke gemeldet.

## Ressourcen
Re-runs nur für fehlgeschlagene Tests. Ist seit dem letzten grünen Lauf nichts geändert, wird nicht neu getestet.

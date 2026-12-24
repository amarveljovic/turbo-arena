---
name: production-management
description: Turbo Arena production (roadmap upkeep, work packages S/M/L and sprint plans, dependencies, branches/PRs/releases, patch notes, documentation placement, model choice per job) - use when planning work, releasing, writing "what's new", or updating docs and roadmap.
---
# Production & Technical Management

**Zweck:** Ordnung ohne Bürokratie: ein Plan, eine Wahrheit pro Thema, sauberer Weg von Branch über PR bis live.

**Wann:** Arbeit planen oder aufteilen, Roadmap abhaken, Release, Doku ablegen, Modellwahl begründen.

## Ein Ort pro Information
Tabelle „Wo steht was“ in `CLAUDE.md`. Neue Erkenntnisse kommen in die **bestehende** Datei, kein zweites Dokument zum selben Thema.
`ROADMAP.md` auf `main` ist der eine Plan (Marken `[ ]`, `[~]`, `[x] vX`). Private Kopien (Notizen, Projektdateien) nachziehen.

## Aufgaben schneiden
Eine Aufgabe = ein Bereich, ein Thread, ein Branch, ein PR. Abhängigkeiten zuerst nennen (z. B. Kart-Baukasten braucht getrennte Modelle).
Reihenfolge nach `game-director`.

## Pakete und Sprint
Größe pro Paket: **S** = unter 1 Stunde Claude-Arbeit, **M** = einige Stunden, **L** = zu groß, wird aufgeteilt.
Die Zeitangaben sind grobe Planungswerte, keine verbindlichen Zeitversprechen.
Ein Sprint sind 3–6 Pakete, die zusammen eine testbare Version ergeben. Offene S1-Fehler (siehe `qa-and-testing`) kommen zuerst.
```
## Sprint N – Ziel: ein Satz, was der Spieler danach merkt
| # | Paket | Größe | hängt ab von | Abnahme (1–3 prüfbare Sätze) | Test |
Nicht in diesem Sprint: … (warum) · Risiken: …
```
Umfang schützen: Neue Wünsche nicht still in den laufenden Sprint schieben, sondern eine Phase oder den Ideen-Parkplatz vorschlagen.
Ablage nur bei Bedarf: `design/studio/plans/sprint-N.md`. Häkchen in `ROADMAP.md` erst nach dem Release.

## Git und Release
- Branch `claude/...`, Commits mit klarer Versionsangabe (`vX.Y: Was`). Nie direkt auf `main`.
- `src/` ändern, dann `python3 tools/build.py`, `game*.js`, `index.html`, `sw.js` mit committen. Für ein Release `BUILD` in `src/core/version.js` erhöhen.
- PR-Beschreibung nach Vorlage der Sitzung. **Merge nur nach Freigabe des Owners** (pro PR). Danach den Pages-Deploy über den Actions-Run prüfen.
- Bestehende fremde Branches nicht anfassen. Veraltete PRs dem Owner zum Schließen vorschlagen.

## Patchnotes
„Was ist neu“ in Spielersprache, nur aus Commits seit der letzten Version (Versionsnummer steht im Commit-Text). Interne Dinge
(Tests, Werkzeuge, Doku) bleiben weg, nichts wird erfunden. Gliederung, nur Abschnitte mit Inhalt:
`Neu` · `Fahrgefühl` · `Items` · `Behoben` · `Schneller`. Kurzfassung höchstens 6 Zeilen.

## Doku
Wichtige Ergebnisse kurz festhalten (Ergebnis, Werte, offene Punkte) und zusätzlich dort ablegen, wo der Owner es im privaten Projektspeicher festgelegt hat.

## Modellwahl pro Auftrag
Nach den Regeln in `CLAUDE.md` (nach Komplexität, nicht nach Fachbereich). Die Begründung steht in einer Zeile im Plan.

## Typische Fehler
Drei Threads zum selben Thema. Roadmap-Kopien laufen auseinander. Release ohne Versionssprung (der Service Worker liefert dann die alte Version).

## Ressourcen
Doku nur ändern, wenn sich etwas wirklich geändert hat. Keine Statusberichte ohne Neuigkeit.

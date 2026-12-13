---
name: production-management
description: Turbo Arena production (roadmap upkeep, task splitting, dependencies, branches/PRs/releases, documentation placement, vault notes, model choice per job) - use when planning work, releasing, or updating docs and roadmap.
---
# Production & Technical Management

**Zweck:** Ordnung ohne Bürokratie: ein Plan, eine Wahrheit pro Thema, sauberer Weg von Branch über PR bis live.

**Wann:** Arbeit planen oder aufteilen, Roadmap abhaken, Release, Doku ablegen, Modellwahl begründen.

## Ein Ort pro Information
Tabelle „Wo steht was“ in `CLAUDE.md`. Neue Erkenntnisse kommen in die **bestehende** Datei, kein zweites Dokument zum selben Thema.
`ROADMAP.md` auf `main` ist der eine Plan (Marken `[ ]`, `[~]`, `[x] vX`). Kopien in Vault und Projektdateien nachziehen.

## Aufgaben schneiden
Eine Aufgabe = ein Bereich, ein Thread, ein Branch, ein PR. Abhängigkeiten zuerst nennen (z. B. Kart-Baukasten braucht getrennte Modelle).
Reihenfolge nach `game-director`.

## Git und Release
- Branch `claude/...`, Commits mit klarer Versionsangabe (`vX.Y: Was`). Nie direkt auf `main`.
- `src/` ändern, dann `python3 tools/build.py`, `game.js` mit committen. Für ein Release `BUILD` in `src/22_loading.js` erhöhen.
- PR-Beschreibung nach Vorlage der Sitzung. **Merge nur nach Amars OK** (pro PR). Danach den Pages-Deploy über den Actions-Run prüfen.
- Bestehende fremde Branches nicht anfassen. Veraltete PRs Amar zum Schließen vorschlagen.

## Doku und Vault
Wichtige Ergebnisse auch als Notiz im Vault `CLAUDE BRAIN/01 Projekte/Turbo Arena/` (über die Geräte-Ordner des Macs).
Kurz halten: Ergebnis, Werte, offene Punkte.

## Modellwahl pro Auftrag
Haiku: Text oder einzelne Werte. Sonnet: normaler Code, UI, Doku. Opus: Physik, Fahrgefühl, Shader, schwere Fehler.
Fable nur auf Amars Wunsch. Die Begründung steht in einer Zeile im Plan.

## Typische Fehler
Drei Threads zum selben Thema. Roadmap-Kopien laufen auseinander. Release ohne Versionssprung (der Service Worker liefert dann die alte Version).

## Ressourcen
Doku nur ändern, wenn sich etwas wirklich geändert hat. Keine Statusberichte ohne Neuigkeit.

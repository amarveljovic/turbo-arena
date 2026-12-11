---
name: brainstorm
description: "Ideen für Turbo Arena finden und bewerten: Items, Strecken, Modi, Spielgefühl, Belohnungen. Nutzen bei 'Ideen für', 'was könnte man noch einbauen', 'mehr Spielspaß'."
argument-hint: "[Thema, z. B. 'neue Strecke' oder 'Abkürzungen']"
---

# Brainstorm

1. Thema aus dem Argument nehmen, sonst einmal nachfragen. Vorher prüfen, was es schon gibt: `ROADMAP.md` (inkl. „Ideen-Parkplatz“) und bei Items `ITEMS.md`. Keine Idee vorschlagen, die schon drinsteht, außer als Verbesserung.
2. 6–8 Ideen erzeugen, bewusst gemischt: 2 sichere, 3 mutige, 1–2 verrückte.
3. Jede Idee prüfen gegen diese Rennspiel-Leitlinien (aus dem Racing-Baukasten der Vorlage):
   - Eine Kurve ist eine Entscheidung, kein Unfall: Driften leicht anfangen, leicht halten, gut beenden.
   - Ein Fehler kostet Sekunden, nie das Rennen (schnelles Zurücksetzen, faire Aufholhilfe).
   - Das Rennen bleibt bis zur letzten Runde spannend (Gegner bleiben dran).
   - Tempo spürt man (Sicht, Wind, Motorton), ohne dass das Lenken schlechter wird.
   - Läuft auf dem iPhone mit 60 FPS und mit einem Daumen.
4. Ausgabe als Tabelle: Idee | Was der Spieler erlebt (1 Satz) | Spaß 1–5 | Aufwand S/M/L | Risiko (Leistung, Fairness) | passende Roadmap-Phase.
5. Empfiehl die 2 besten mit Begründung und frag, ob eine davon mit `/turbo-studio:quick-design` ausgearbeitet werden soll.
6. Auf Wunsch die gewählten Ideen in den „Ideen-Parkplatz“ von `ROADMAP.md` eintragen (nur nach Ja).

Ablage auf Wunsch: `design/studio/ideas/[datum]-[thema].md`.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

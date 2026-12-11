---
name: scope-check
description: "Prüfen, ob eine Roadmap-Phase oder ein Vorhaben von Turbo Arena aus dem Plan herauswächst: was kam dazu, wie viel mehr, was könnte raus. Nutzen bei 'wird das zu viel', 'Scope', 'verzetteln wir uns'."
argument-hint: "[Phase, z. B. 'Phase 1', oder Vorhaben]"
---

# Scope-Check

1. Ursprünglicher Plan: die Phase in `ROADMAP.md` und, falls vorhanden, ihr Stand in der Git-Historie dieser Datei (`git log -p --follow ROADMAP.md`, nur die Abschnitte zur Phase). Das „Änderungslog der Roadmap“ unten in der Datei hilft.
2. Heutiger Stand: dieselbe Phase jetzt, plus erledigte Arbeit dazu (`git log --oneline` mit passenden Stichworten).
3. Vergleichen:
```
## Scope-Check [Phase]
Ursprünglich geplant: [n Punkte]  · Heute: [m Punkte]  · Zuwachs: [+x %]
Neu dazugekommen: | Punkt | wann | nötig fürs Ziel der Phase? ja/nein |
Erledigt / offen: [x / y]
Einschätzung: IM PLAN / WÄCHST / UFERT AUS
Vorschlag: was in eine spätere Phase oder in den Ideen-Parkplatz kann
```
4. Nichts in `ROADMAP.md` verschieben ohne ausdrückliches Ja.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

---
name: sprint-plan
description: "Die nächsten Arbeitspakete für Turbo Arena aus der Roadmap schnüren: Reihenfolge, Größe, Abhängigkeiten, Abnahme. Nutzen bei 'was machen wir als Nächstes', 'plane die nächsten Schritte', 'Sprint'."
argument-hint: "[neu | stand | Thema]"
---

# Sprint-Plan

## neu (Standard)
1. Lies die offenen Punkte der aktuellen Phase in `ROADMAP.md` (und der folgenden, falls die aktuelle fast fertig ist), offene Bugs unter `design/studio/bugs/` und den letzten Plan unter `design/studio/plans/`.
2. Wähle 3–6 Pakete, die zusammen ein spielbares Ergebnis geben (eine neue Version, die man auf dem Handy testen kann). Offene S1-Bugs kommen zuerst.
3. Für jedes Paket: Größe S (unter 1 Stunde Claude-Arbeit) / M (einige Stunden) / L (lieber aufteilen), Abhängigkeiten, Abnahme in 1–3 prüfbaren Sätzen, passender Test.
4. Ausgabe:
```
## Sprint [Nr] – Ziel: [ein Satz, was der Spieler danach merkt]
| # | Paket | Größe | hängt ab von | Abnahme | Test |
Nicht in diesem Sprint: [was bewusst wartet und warum]
Risiken: ...
```
5. Hinweis zu Kosten: Große Pakete verbrauchen viel Limit. L-Pakete aufteilen und lange Läufe nur bewusst starten.

## stand
Vergleiche den neuesten Plan mit `git log` und `ROADMAP.md`: was ist erledigt, was hängt, was ist neu dazugekommen.

Ablage: `design/studio/plans/sprint-[nr].md`. Häkchen in `ROADMAP.md` nur nach ausdrücklichem Ja setzen.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

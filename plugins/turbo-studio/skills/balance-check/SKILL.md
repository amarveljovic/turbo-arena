---
name: balance-check
description: "Balancing von Turbo Arena prüfen: Item-Wahrscheinlichkeiten je Platz und Runde, Item-Stärke, Fahrerwerte, Aufholhilfe, Edelsteine. Nutzen bei 'ist das fair', 'zu stark', 'Balance prüfen'."
argument-hint: "[items | fahrer | aufholhilfe | Pfad]"
---

# Balance-Check

## 1. Bereich und Daten
- Bereich aus dem Argument (items, fahrer, aufholhilfe, edelsteine) oder einmal nachfragen.
- Sollwerte: `ITEMS.md` (Regeln für faire Items, Prozent-Tabellen, Rotation) und die passende Phase in `ROADMAP.md`.
- Istwerte: im Code per Grep suchen (bei Items z. B. `ITEMS`, `IG`, `WT`, `drawItem`, `rollRotation`, `IMODE`; bei Fahrern Tempo-, Beschleunigungs- und Gewichtskonstanten). Nur die gefundenen Bereiche lesen.
- Jede gelesene Quelle mit Datei:Zeile notieren. Fehlt Soll oder Ist: Abschnitt „NICHT BEWERTET – KEINE DATEN“.

## 2. Prüfen
- Jeder Wert gegen seinen Sollwert. Abweichung = Zeile in „Ausreißer“. Wert ohne Soll = „kein Sollbereich, nicht bewertet“.
- Items: Summen je Platzgruppe = 100 %? Bekommt Platz 1 zu viel Angriff, Platz 12 zu wenig Hilfe? Gibt es ein Item, das in jeder Lage das beste ist (dominant), oder eines, das nie lohnt? Kettentreffer (mehrere Angriffe kurz nacheinander auf denselben Fahrer)? Superseltene wirklich selten?
- Fahrer: Spitzentempo, Beschleunigung, Gewicht, Kurvenverhalten. Ist ein Fahrer in allem besser?
- Aufholhilfe: Holen Hintere auf, ohne dass Vorne chancenlos wird? Bleibt Können wichtiger als Glück?
- Wenn sinnvoll: kleine Rechnung (z. B. erwartete Angriffe pro Runde auf Platz 1) zeigen und erklären.

## 3. Ergebnis
```
## Balance-Check: [Bereich]
Quellen: [Liste]
Gesamt: [KRITISCH / BEDENKEN / NICHT BEWERTET / GESUND]
Ausreißer: | Wert | Soll | Ist | Problem |
Dominante oder nutzlose Optionen: ...
Empfehlungen: | Priorität | Problem | Vorschlag (alt → neu) | Wirkung |
```
Note nach dem schlimmsten Fund: KRITISCH (eine Option schlägt alle, Fairness kaputt) > BEDENKEN (Feintuning nötig) > NICHT BEWERTET (Daten fehlen) > GESUND.

4. Fragen: A) wichtigsten Punkt jetzt angehen, B) Bericht speichern unter `design/studio/balance/[datum]-[bereich].md`, C) nur anschauen. Werte im Code nur nach ausdrücklichem Ja ändern.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

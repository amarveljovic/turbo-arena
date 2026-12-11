---
name: bug-report
description: "Saubere Fehlermeldung für Turbo Arena mit Schritten zum Nachstellen, Schwere und vermuteter Code-Stelle. Auch: bestehende Meldungen prüfen oder schließen. Nutzen bei 'Bug', 'Fehler', 'geht nicht', 'hängt'."
argument-hint: "[Beschreibung] | prüfen [BUG-Nr] | schließen [BUG-Nr]"
---

# Fehlermeldung

## Neue Meldung
1. Beschreibung aus dem Argument. Höchstens 3 Rückfragen: Gerät/Browser, Version, passiert es immer?
2. Im Code nach der wahrscheinlichen Stelle suchen (Grep nach den Begriffen aus der Beschreibung). Nur Vermutung, als solche kennzeichnen.
3. Nächste freie Nummer: höchste `BUG-###` in `design/studio/bugs/` plus 1.
4. Datei `design/studio/bugs/BUG-###-[kurzname].md`:

```
# BUG-### [Titel]
Status: offen · Schwere: S1 Absturz/Rennen unspielbar | S2 Fehler mit Umweg | S3 Schönheitsfehler
Version: [BUILD] · Gerät: [...] · Häufigkeit: immer / manchmal / einmal
Schritte:
1. ...
Erwartet: ... · Tatsächlich: ...
Vermutete Stelle: index.html:[Zeile] ([Funktionsname]) – Vermutung
Test, der das künftig fängt: [vorhandener Test in tests/ oder Idee für neuen]
```

## prüfen / schließen
- `prüfen BUG-###`: Meldung lesen, Code an der Stelle ansehen, sagen ob behoben (mit Beleg: Commit, Test, Zeile) oder nicht.
- `schließen BUG-###`: nur mit Beleg. Status auf „behoben in [Version]“, Datum und Beleg ergänzen.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

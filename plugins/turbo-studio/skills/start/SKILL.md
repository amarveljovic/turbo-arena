---
name: start
description: "Studio-Überblick für Turbo Arena: aktueller Stand, offene Punkte der Roadmap und die drei besten nächsten Schritte. Nutzen bei 'wo stehen wir', 'was als Nächstes', Sitzungsbeginn."
argument-hint: "[leer oder Thema]"
---

# Start: Wo steht Turbo Arena?

1. Lies `ROADMAP.md` (nur Überschriften und offene `- [ ]`-Punkte per Grep), die letzten 15 Commits (`git log --oneline -15`) und die Versionsnummer (`grep -n "const BUILD" index.html`).
2. Wenn `design/studio/` existiert: schau nach offenen Bugs (`design/studio/bugs/`) und dem neuesten Plan (`design/studio/plans/`).
3. Antworte in diesem Aufbau:

```
## Stand: Version [BUILD], aktuelle Phase [Name]
Zuletzt gemacht: [2–3 Punkte aus git log, in Spielersprache]
Offen in dieser Phase: [max. 5 Punkte]
Bekannte Fehler: [Anzahl + die schlimmsten 2, oder „keine erfasst“]

## Die 3 besten nächsten Schritte
1. [Schritt] – warum jetzt, Aufwand S/M/L, passender Befehl
2. ...
3. ...
```

4. Liste danach in einer Zeile die Befehle dieses Plugins: brainstorm, quick-design, balance-check, playtest-report, bug-report, qa-plan, perf-profile, scope-check, sprint-plan, patch-notes (jeweils mit `/turbo-studio:` davor).

Bei einem Thema als Argument: nur die Punkte zu diesem Thema zeigen.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

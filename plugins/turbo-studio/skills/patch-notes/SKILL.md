---
name: patch-notes
description: "Spielerfreundlicher 'Was ist neu'-Text für eine Turbo-Arena-Version aus Git-Historie und Roadmap. Nutzen bei 'Patchnotes', 'was ist neu', 'Text für Freunde'."
argument-hint: "[Version] [kurz | ausführlich]"
---

# Patch-Notes

1. Bereich bestimmen: Commits seit der vorherigen Version (`git log --oneline`, Versionsnummern stehen in den Commit-Texten, z. B. „v16.7:“). Bei Unklarheit die letzten 20 Commits nehmen und fragen.
2. Technik in Spielersprache übersetzen: nicht „quantisierte Geometrie“, sondern „Das Spiel startet schneller“. Interne Änderungen (Tests, Werkzeuge, Doku) weglassen.
3. Gliederung:
```
# Turbo Arena [Version] – [Motto in 3–5 Wörtern]
🆕 Neu: ...
🏎️ Fahrgefühl: ...
🎁 Items: ...
🔧 Behoben: ...
⚡ Schneller: ...
```
Nur Abschnitte mit Inhalt. „kurz“ = höchstens 6 Zeilen, „ausführlich“ = je Punkt ein Satz, warum es Spaß macht.
4. Nichts erfinden: Jeder Punkt muss auf einen Commit zurückgehen.

Ablage auf Wunsch: `design/studio/patch-notes/[version].md`.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

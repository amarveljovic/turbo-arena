---
name: qa-plan
description: "Testplan für eine Turbo-Arena-Version: welche automatischen Tests in tests/ laufen müssen und welche Handy-Prüfungen von Hand nötig sind. Nutzen vor einem Release, nach großen Umbauten, bei 'was muss ich testen'."
argument-hint: "[Version oder Thema, z. B. 'items' oder '16.8']"
---

# QA-Plan

1. Was hat sich geändert? `git log --oneline` seit dem letzten Versions-Commit bzw. die Commits zum Thema, plus `git diff --stat` für die betroffenen Dateien.
2. Lies `tests/README.md` und die Liste `ls tests/`. Ordne jeder Änderung die passenden Tests zu (z. B. Lenkung → steer.js, drift.js; Items → items26.js, multihit.js; Rennen/KI → race.js, ai.js, rivals.js; Sturz → respawn.js; Speicherstand → save.js; Leistung → bench.js, hitch.js; Abnahmefahrt → accept.js). Es gilt, was im README steht, nicht diese Beispielliste.
3. Jede Änderung einer Testart zuordnen:
   - Logik (Werte, Regeln) → automatischer Test Pflicht
   - Zusammenspiel (Rennen, KI, Items im Rennen) → automatischer Test oder Abnahmefahrt
   - Optik / Ton → Bild, Clip oder Hörprobe als Beleg
   - Bedienung (Touch, Menüs) → Handprüfung auf dem iPhone
4. Plan ausgeben:

```
## QA-Plan [Version/Thema]
Änderungen: [Liste]
Automatisch: | Test | Befehl | deckt ab | Pflicht/optional |
Von Hand auf dem iPhone: [nummerierte Checkliste, je 1 Satz, z. B. „Kaltstart im Stromsparmodus: Startbildschirm < 12 s“]
Lücken: [Änderungen ohne Test] → Vorschlag für neuen Test
Freigabe, wenn: [klare Bedingungen]
```

5. Tests nur ausführen, wenn der Entwickler das will. Ergebnisse dann mit echten Zahlen eintragen, nie „bestanden“ ohne Lauf.

Ablage: `design/studio/qa/[datum]-[version].md`.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

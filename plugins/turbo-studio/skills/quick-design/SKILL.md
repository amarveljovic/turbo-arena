---
name: quick-design
description: "Kurze Spezifikation für eine kleine Änderung an Turbo Arena (Wert anpassen, neues Item, Mechanik ändern), bevor gebaut wird. Nutzen bei 'plane die Änderung', 'wie genau soll X funktionieren'."
argument-hint: "[Änderung in einem Satz]"
---

# Quick-Design: kleine Spezifikation

1. Änderung aus dem Argument nehmen. Suche im Code, wo das heute geregelt ist (Grep nach Namen, Konstanten, Item-Schlüsseln) und notiere die Fundstellen mit Zeilennummer.
2. Höchstens 3 Rückfragen, nur wenn etwas wirklich offen ist. Sonst sinnvolle Annahmen treffen und als Annahme kennzeichnen.
3. Schreibe die Spezifikation:

```
# [Titel]
Ziel (Spielersicht): [1–2 Sätze, was sich besser anfühlen soll]
Heute: [wie es jetzt ist, mit Fundstellen index.html:Zeile]
Neu: [genaue Regeln]
Werte: | Name | alt | neu | Einheit | warum |
Betroffen: [Items/Fahrer/KI/HUD/Ton/Speicherstand]
Leistung: [neue Modelle, Lichter, Shader, Partikel? Risiko fürs iPhone]
Abnahme: [3–6 prüfbare Sätze, z. B. „Treffer bremst 1,2 s auf 60 %“]
Test: [welcher bestehende Test in tests/ passt, oder was neu nötig wäre]
Roadmap: [Phase und Punkt]
```

4. Ablage: `design/studio/specs/[datum]-[kurzname].md`. Danach fragen, ob gebaut werden soll.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

---
name: playtest-report
description: "Testnotizen zu Turbo Arena (z. B. vom iPhone, Sprachnotizen, Stichpunkte) in einen geordneten Testbericht mit Prioritäten verwandeln. Nutzen bei 'hab getestet', 'mein Feedback', 'Testbericht'."
argument-hint: "[Notizen oder Pfad zu Notizen]"
---

# Testbericht (Playtest)

1. Notizen aus dem Argument oder einer genannten Datei nehmen. Fehlen Gerät, Version oder Grafikstufe, einmal kurz nachfragen (oder `BUILD` aus `index.html` als Annahme nehmen).
2. Jeden Punkt einordnen: Fehler (etwas ist kaputt) · Gefühl (Lenkung, Tempo, Treffer, Kamera) · Balance · Leistung (Ruckler, Ladezeit, Hitze) · Bedienung (Touch, Menüs) · Optik/Ton · Wunsch/Idee.
3. Gleiche Punkte zusammenfassen und zählen. Gegen `ROADMAP.md` abgleichen: ist das schon geplant oder erledigt?
4. Bericht:

```
## Testbericht [datum] – Version [x], Gerät [y]
Gesamteindruck: [1–2 Sätze, auch was gut war]
| # | Art | Beobachtung (Spielersicht) | Wie schlimm 1–3 | Schon in Roadmap? | Vorschlag |
Die 3 wichtigsten Punkte: ...
Offene Fragen an den Tester: ...
```
Schwere: 3 = Rennen kaputt oder unfair, 2 = stört den Spaß deutlich, 1 = Kleinigkeit.

5. Für jeden Fehler der Stufe 3 anbieten, mit `/turbo-studio:bug-report` eine Fehlermeldung anzulegen.

Ablage: `design/studio/playtests/[datum].md`.

## Grundregeln (gelten immer)

- Sprache: Deutsch, einfach und kurz. Der Entwickler ist Anfänger: Fachwörter kurz erklären.
- Projekt: Turbo Arena, ein Three.js-Rennspiel fürs Handy (PWA). Fast der ganze Code steht in `index.html` (über 250 KB): nie ganz lesen, sondern mit Grep die passenden Stellen suchen und nur diese Bereiche lesen.
- Wichtige Quellen: `ROADMAP.md` (Phasen und Häkchen), `ITEMS.md` (Item-Katalog, Prozente), `tests/README.md` (wie die Tests laufen), `git log`.
- Keine Daten, keine Note: Fehlt etwas, das du zum Bewerten brauchst, schreib „NICHT BEWERTET – KEINE DATEN“ und sag, was fehlt. Nie schätzen und als geprüft ausgeben.
- `index.html`, `sw.js` und `manifest.webmanifest` nur ändern, wenn der Entwickler es in diesem Gespräch ausdrücklich will.
- Ergebnisse, die bleiben sollen, unter `design/studio/` ablegen (Ordner steht oben beim Befehl) und am Ende den Pfad nennen.

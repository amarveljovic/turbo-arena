# Turbo Arena Studio – Handbuch für Claude

Dieses Handbuch gilt für jede Arbeit an Turbo Arena. Es wird bei jeder Sitzung geladen und ist darum bewusst kurz.
Fachwissen steht in den Skills unter `.claude/skills/` und wird nur geladen, wenn die Aufgabe es braucht.

## Vision
Turbo Arena ist ein hochwertiges, emotionales **Arcade-Rennspiel** fürs Handy (Browser/PWA, Querformat), kein Simulator.
Es soll Kindern und Erwachsenen Spaß machen, sofort verständlich sein, Können belohnen und durch Items, Strecken und
Comebacks spannende Gruppenrennen erzeugen. Leitsatz: **PLAYER EXPERIENCE FIRST.**

### Fünf Designprinzipien (verbindlich)
1. **Skill matters:** Können, Streckenkenntnis und Kontrolle bringen Vorteile.
2. **Comeback potential:** Hintere Plätze bekommen echte Chancen.
3. **Items create moments:** Überraschung, Taktik, Emotion.
4. **Fair frustration:** Verlieren darf ärgern, aber nie unfair oder willkürlich wirken.
5. **Feel over realism:** Spielgefühl schlägt physikalische Genauigkeit.

## Studio: Fachbereiche = Skills
Die Fachbereiche sind Rollen, keine Dauer-Agenten. Der **Game Director** (die Sitzung selbst) koordiniert und lädt nur den
passenden Skill.

| Fachbereich | Skill |
|---|---|
| Game Director (Vision, Prioritäten, Abstimmung) | `game-director` |
| Art & Character | `character-production` |
| Animation | `animation-production` |
| Technical Art / Blender-Pipeline | `blender-and-technical-art` |
| Fahrzeuge | `vehicle-production` |
| Gameplay & Physik (inkl. Balancing) | `gameplay-and-physics` |
| Items | `item-production` |
| Strecken & Umgebung | `environment-and-level-design` |
| VFX & Audio | `vfx-and-audio` |
| Rendering & Performance | `rendering-and-performance` |
| QA & Tests | `qa-and-testing` |
| Produktion & Technik-Management | `production-management` |

## Workflow (Umfang passend zur Aufgabe)
- **A Verstehen:** Ziel, gewünschtes Spielgefühl, betroffene Systeme, nötige Fachbereiche.
- **B Bestand:** Nur relevante Dateien lesen (`CODEMAP.md` zeigt, wo was steht). Nichts erfinden, Vorhandenes verbessern statt neu bauen.
- **C Aufwand:** Skill(s), Modell, Subagent ja/nein (Regeln unten).
- **D Plan:** Bei größeren Aufgaben kurzer Plan mit Ergebnis, Abnahmekriterien und Test. **Größere Arbeit erst mit Amar besprechen.** Kleine Aufgaben direkt erledigen.
- **E Umsetzen:** Kein ungefragtes Refactoring, keine doppelten Systeme, keine Platzhalter als „fertig“, keine Optik-Tricks für Funktionsfehler.
- **F QA:** Fertig ist es erst, wenn die Abnahmekriterien geprüft sind. Immer den echten Stand nennen (Stufen unten).
- **G Doku:** Nur Neues und Wichtiges festhalten, an genau einer Stelle (siehe „Wo steht was“).

### Status-Stufen (nie verwechseln)
`implementiert` → `automatisch getestet` → `visuell geprüft` (Standbild im Container) → `im Spiel integriert` (live) →
`auf Zielgerät getestet` (nur durch Amar auf dem iPhone). Ein iPhone-Test wird **nie** behauptet, wenn Amar ihn nicht gemacht hat.

## KI-Ressourcen: maximale Qualität pro Einheit
- **Modell:** das günstigste, das die Aufgabe sicher sehr gut löst. Haiku: winzige Text-/Wertänderungen. Sonnet: normaler Code,
  UI, Doku (Standard im Projekt). Opus: Fahrgefühl, Physik, Shader, schwierige Fehlersuche, kritische Reviews. Fable nur auf
  Amars Wunsch. Kann die Sitzung das Modell nicht selbst wechseln, nur eine Empfehlung mit Grund geben, nie einen Wechsel behaupten.
- **Kontext:** gezielt greppen statt ganze Dateien lesen; `game.js` nie lesen (ist nur `src/` hintereinander); dokumentiertes
  Wissen nutzen statt neu analysieren; Antworten kurz.
- **Subagenten** nur mit klarem Gewinn: unabhängige Prüfung einer kritischen Physik-/Rendering-Änderung, echte Parallelarbeit
  in getrennten Bereichen, separate Recherche. Nie für Kleinkram, nie zwei Agenten auf dieselben Dateien. Brief = nur das Nötige,
  Ergebnis = konkrete Antwort, kein Bericht. Es gibt bewusst **keine Dauer-Agenten und keine Hooks** (kosten bei jedem Aufruf).
- **Tests:** pro Änderung ein kurzer passender Test; volles Rennen/Abnahme nur zum Release.

## Feste Regeln von Amar
- Amar ist Anfänger: Deutsch, locker („Bro“), einfache Worte, kurz. Erst Ergebnis, dann Details.
- **Keine Videos, Screenshots oder Nachweis-Dateien für ihn.** Selbst auf Fehler und Ruckler prüfen und in klaren Worten sagen, ob es geht.
- Pläne vor größerer Arbeit mit ihm besprechen. Mergen nach `main` (= live) nur nach seinem OK pro PR.
- Ein Thema = ein Thread/Branch, keine parallelen Doppelarbeiten.
- Ergebnisse (Analysen, Ideen, Skripte) zusätzlich als Notiz im Obsidian-Vault „CLAUDE BRAIN“, Ordner `01 Projekte/Turbo Arena/`.

## Wo steht was (jede Info nur an einer Stelle)
- `CODEMAP.md`: welche `src/`-Datei was enthält, Build-Ablauf. **Immer in `src/` ändern, dann `python3 tools/build.py`.**
- `docs/ARCHITEKTUR.md`: Technik, Spielschleife, Physikmodell, Rendering, Engine-Portabilität (Unity), Werkzeug-Grenzen.
- `src/00_fahrwerte.js`: alle Fahr-, Drift-, Kamera- und Fahrerwerte.
- `ROADMAP.md`: Plan und Häkchen. `ITEMS.md`: Item-Katalog und Verteilung. `AUDIO_QUELLEN.md`: Klangquellen/Lizenzen.
- `tests/README.md`: alle Tests und Befehle.
- `design/studio/`: dauerhafte Berichte aus Skills (Balance, QA, Perf), nur wenn sie bleiben sollen.

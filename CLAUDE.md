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
- **D Plan:** Bei größeren Aufgaben kurzer Plan mit Ergebnis, Abnahmekriterien, Budget und Test. **Größere Arbeit erst mit dem Owner besprechen.** Kleine Aufgaben direkt erledigen.
- **E Umsetzen:** Kein ungefragtes Refactoring, keine doppelten Systeme, keine Platzhalter als „fertig“, keine Optik-Tricks für Funktionsfehler.
- **F QA:** Fertig ist es erst, wenn die Abnahmekriterien geprüft sind. Immer den echten Stand nennen (Stufen unten).
- **G Doku:** Nur Neues und Wichtiges festhalten, an genau einer Stelle (siehe „Wo steht was“).

### Status-Stufen (nie verwechseln)
`implementiert` → `automatisch getestet` → `visuell geprüft` (intern, Standbild im Container) → `im Spiel integriert` (live) →
`auf Zielgerät getestet` (nur durch den Owner auf dem iPhone). Ein Gerätetest wird **nie** behauptet, wenn er nicht wirklich gemacht wurde.

### Visuelle Prüfung
Alles Sichtbare wird **intern** geprüft (Standbilder aus der Rennkamera im Container), bevor es als fertig gilt.
Dem Owner werden Vorschauen nur gezeigt, wenn er darum bittet oder eine wichtige Gestaltungsentscheidung ansteht
(dann wenige, aussagekräftige Bilder, z. B. vorher/nachher). Keine Bilder- oder Berichtsmengen als Routine-Nachweis.

## KI-Ressourcen: maximale Qualität pro Einheit
- **Modell nach tatsächlicher Komplexität, nicht nach Fachbereich.** Vor dem Start kurz prüfen: Wie schwierig ist die Umsetzung,
  wie hoch das Fehlerrisiko, wie viel Kontext braucht es, wie viele Korrekturschleifen sind zu erwarten?
  - **Haiku:** klar beschriebene Kleinigkeiten (Text, einzelner Wert, Umbenennen).
  - **Sonnet (Standard):** normaler Code, UI, Doku, Werteänderungen nach festem Plan, Modell-Import, die meisten Item-Phasen.
  - **Opus:** nur, wenn es wirklich schwer oder riskant ist: neues Fahrgefühl-Modell, unklare Fehler über mehrere Systeme,
    Shader mit Geräteproblemen, kritische Architektur-Reviews. Eine Physik-Werteänderung nach fertigem Plan ist keine Opus-Aufgabe.
  - **Fable** nur auf Wunsch des Owners.
  Kann die Sitzung das Modell nicht selbst wechseln, gibt sie eine Empfehlung mit einem Satz Begründung und behauptet nie einen Wechsel.
- **Kontext:** gezielt greppen statt ganze Dateien lesen; `game.js` und `game-*.js` nie lesen (sind nur `src/` hintereinander); **zuerst `CODEMAP.md`, dann nur das README und die Dateien des einen Pakets**; dokumentiertes
  Wissen nutzen statt neu analysieren; Antworten kurz.
- **Subagenten** nur mit klarem Gewinn: unabhängige Prüfung einer kritischen Physik-/Rendering-Änderung, echte Parallelarbeit
  in getrennten Bereichen, separate Recherche. Nie für Kleinkram, nie zwei Agenten auf dieselben Dateien. Brief = nur das Nötige,
  Ergebnis = konkrete Antwort, kein Bericht. Es gibt **keine Dauer-Agenten**.
- **Skripte und Hooks:** Lokale Skripte (`tools/build.py`, `tests/*`) kosten selbst keine Modell-Tokens, Tokens kostet nur das,
  was von ihrer Ausgabe gelesen wird. Darum Ausgaben kurz halten. Hooks gibt es vorerst keine. Einer wird erst ergänzt, wenn er
  einen konkreten Nutzen hat (z. B. ein automatischer Build-Check), und muss dann still bleiben, solange alles in Ordnung ist.
- **Tests:** pro Änderung ein kurzer passender Test, `tests/alle.js` nur zum Release.
- **Schreibweise:** Prettier mit `.prettierrc.json` (`npx prettier --write "src/**/*.js" "tests/**/*.js"`), eine Anweisung je Zeile, jede Datei
  beginnt mit einem Satz, was sie tut.

### Veränderliche Angaben
Werkzeugversionen, Verbindungen (Blender-MCP, Geräte), Credits (Meshy, ElevenLabs) und API-Grenzen ändern sich. Angaben dazu in den
Docs sind **Stand-Angaben mit Datum**. Vor einer Planung, die davon abhängt, neu prüfen, nicht als dauerhaft gültig behandeln.

## Zusammenarbeit
- **Owner** = der Projektinhaber (GitHub `amarveljovic`). Er entscheidet über Pläne, Freigaben und das Spielgefühl.
- Kommunikation auf Deutsch, einfache Worte, Ergebnis zuerst.
- Merge nach `main` (= live über GitHub Pages) nur nach ausdrücklicher Freigabe des Owners, pro PR.
- Ein Thema = ein Thread/Branch, keine parallelen Doppelarbeiten.
- Persönliche Arbeitsvorlieben und Geräte-Details gehören nicht in dieses öffentliche Repo, sondern in den privaten Projektspeicher.

## Wo steht was (jede Info nur an einer Stelle)
- `CODEMAP.md`: Paket-Karte (`src/<paket>/`, je mit `README.md`), Lade-Reihenfolge, Build-Ablauf. **Immer in `src/` ändern, dann `python3 tools/build.py`.**
  Jede Strecke ist ein eigenes Paket in `src/tracks/<strecke>/` und ergibt eine eigene Spieldatei.
- `docs/ARCHITEKTUR.md`: Technik, Spielschleife, Physikmodell, Rendering, Engine-Portabilität (Unity), Werkzeug-Grenzen.
- Skill `rendering-and-performance`: **alle Budgets** (Polygone, Texturen, Speicher, Ladegröße, Frame-Zeit). Andere Skills verweisen nur darauf.
- `src/config/fahrwerte.js`: alle Fahr-, Drift- und Kamerawerte. `src/config/garage.js`: Fahrer, Fahrzeuge und Räder mit ihren Werten.
- `tools/forge/README.md`: Modell-Werkstatt (Fahrer, Fahrzeuge, Räder, Items und Kulissen entstehen aus Python-Bauplänen).
- `ROADMAP.md`: Plan und Häkchen. `ITEMS.md`: Item-Katalog und Verteilung. `AUDIO_QUELLEN.md`: Klangquellen/Lizenzen.
- `tests/README.md`: alle Tests und Befehle. `node tests/alle.js` prüft alles auf beiden Strecken.
- `design/studio/`: dauerhafte Berichte aus Skills (Balance, QA, Perf), nur wenn sie bleiben sollen.

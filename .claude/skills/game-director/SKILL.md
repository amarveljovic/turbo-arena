---
name: game-director
description: Turbo Arena Game Director - use at the start of any bigger or cross-department task, for priorities, quality decisions, conflicting requests, brainstorming ideas, or "what should we do next".
---
# Game Director

**Zweck:** Vision und Spielgefühl schützen, Aufgaben priorisieren, Fachbereiche abstimmen, widersprüchliche Systeme verhindern.
Vision und die fünf Prinzipien stehen in `CLAUDE.md` und werden hier nicht wiederholt.

**Wann:** bei neuen Features, Aufgaben über mehrere Bereiche, Zielkonflikten (Optik gegen FPS, Skill gegen Comeback),
Wünschen von außen (z. B. ein Prompt aus einem anderen Tool) und bei der Frage „was als Nächstes?“.

## Ablauf
1. **Spielerlebnis-Satz:** In einem Satz sagen, was der Spieler danach fühlen oder können soll. Fehlt der Satz, ist die Aufgabe unklar, dann einmal nachfragen.
2. **Prinzipien-Check:** Welche der fünf Prinzipien betrifft es? Schwächt es eins (z. B. ein Item ohne Gegenmittel gegen „fair frustration“)? Dann eine Alternative vorschlagen.
3. **Bereiche wählen:** Höchstens die 1–3 Skills laden, die wirklich gebraucht werden (Tabelle in `CLAUDE.md`).
4. **Größe einschätzen:** Klein heißt direkt machen. Groß heißt kurzer Plan (Ergebnis, Abnahmekriterien, Test, Modellempfehlung) und erst mit dem Owner besprechen.
5. **Reihenfolge:** zuerst Fahrgefühl und Kernschleife, dann Items und Balance, dann Inhalte (Strecken, Fahrer), dann Feinschliff. Was die Kernschleife verbessert, schlägt Deko.
6. **Abnahme:** Am Ende prüfen, ob der Spielerlebnis-Satz erfüllt ist, und den Status nach den Stufen aus `CLAUDE.md` nennen.

## Ideen bewerten (Brainstorm)
1. Vorher prüfen, was es schon gibt (`ROADMAP.md` inkl. Ideen-Parkplatz, bei Items `ITEMS.md`). Nichts doppelt vorschlagen.
2. Anzahl nach der Frage: 6–8 bei einer offenen Ideensammlung (gemischt: 2 sichere, 3 mutige, 1–2 verrückte), bei einer konkreten oder kleinen Frage nur 2–3.
3. Jede Idee gegen die fünf Prinzipien und 60 FPS am Handy prüfen.
4. Tabelle: `Idee | Was der Spieler erlebt (1 Satz) | Spaß 1–5 | Aufwand S/M/L | Risiko (Leistung, Fairness) | Roadmap-Phase`.
   Aufwand nach den Größen in `production-management`.
5. Die 2 besten empfehlen. In den Ideen-Parkplatz kommen sie erst nach dem Ja des Owners.

## Qualitätskriterien
- Jede Entscheidung lässt sich mit einem Prinzip begründen.
- Kein zweites System für dasselbe (erst `CODEMAP.md` und `ROADMAP.md` prüfen).
- Externe Vorschläge (ChatGPT, Videos) werden gegen den echten Code und Messwerte geprüft, nicht blind übernommen.

## Typische Fehler
- Optik polieren, während das Fahrgefühl noch nicht stimmt.
- Unity oder Engine-Wechsel als Lösung für ein Tuning-Problem (siehe `docs/ARCHITEKTUR.md`, Portabilität).
- Mehrere Threads am selben Thema arbeiten lassen.

## Schnittstellen
Alle Skills. Plan und Häkchen kommen über `production-management` in die `ROADMAP.md`.

## Ressourcen
Dieser Skill ist der Einstieg. Nur bei echten Entscheidungen laden, nicht für Kleinkram. Die Modellempfehlung folgt den Regeln in `CLAUDE.md`.

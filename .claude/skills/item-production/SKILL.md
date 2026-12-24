---
name: item-production
description: Turbo Arena items end-to-end in six phases (design, modelling, animation, gameplay integration, balancing, QA) - use when adding, reworking or balancing an item.
---
# Item Production

**Zweck:** Items erzeugen Momente (Prinzip 3) und bleiben fair (Prinzip 4). Ein Item ist **eine** zusammenhängende Aufgabe in
einem Thread. Sie läuft aber in sechs kleinen Phasen, jede mit eigenem Ergebnis und eigener Prüfung. So gibt es keine riesigen Einzelschritte.

**Wann:** neues Item, Item überarbeiten, Verteilung oder Stärke ändern (dann nur die betroffenen Phasen).

## Wo
Regeln und Verteilung je Platz in Worten: `ITEMS.md`. Code: Paket `src/items/`, Aufgaben der Dateien im README dort (`catalog.js` Chancen, `models.js` Aussehen,
`use.js` Knopf, `traps.js`/`flyers.js`/`specials.js` Wirkung, `hits.js` Treffer, `worn.js` was man am Fahrer sieht). Modelle: `tools/forge/items.py` → `assets/models/items/items.glb`.
Effekte: `src/fx/recipes.js`, Klänge: `src/audio/sfx_synth.js`.

## Die sechs Phasen
| Phase | Ergebnis | Fertig, wenn |
|---|---|---|
| 1 Design | Steckbrief in `ITEMS.md`: Zweck, Platzgruppe, Gegenmittel, Wirkung, Zahlen, Warnung | Prinzipien-Check bestanden (`game-director`), Gegenmittel benannt |
| 2 Modellierung | Bauplan in `tools/forge/items.py`, Eintrag in `LOOK` (Bild für die Anzeige entsteht von selbst) | Budget eingehalten (`rendering-and-performance`), intern aus der Rennkamera lesbar |
| 3 Animation | gehalten, hinten hängend, fliegend, Aufprall | intern geprüft, keine Verzögerung der Steuerung |
| 4 Gameplay-Integration | Aktivierung, Flug, Kollision, Reaktion des Getroffenen, VFX und Sound (`vfx-and-audio`), KI-Nutzung | Test der Item-Logik grün (`tests/items14.js`) |
| 5 Balancing | Gewichte je Platzgruppe, Zeitverlust, Schutzzeit | Balance-Check in `gameplay-and-physics` ohne kritische Funde, Wirkung aufs ganze Rennen betrachtet |
| 6 QA | Abnahme | KI-Rennen fehlerfrei, `tests/leistung.js` 0 neue Programme, Status-Stufe ehrlich genannt |

Jede Phase endet mit einem kurzen Zwischenstand. Fehlt ein Teil (z. B. das Modell), wird die Phase so weit wie möglich
vorbereitet und klar als offen markiert, nie mit einem Platzhalter als „fertig“.

## Standards
Jedes Angriffs-Item hat ein Gegenmittel oder ein Ausweichfenster. Verfolgende Items warnen mit Richtung. Zeitverlust pro Treffer
ist begrenzt, eine Schutzzeit verhindert Kettentreffer. Werfen bleibt immer manuell.

## Typische Fehler
Nur das Modell getauscht und „fertig“ gemeldet. Mehrere Threads bauen parallel an Items. Neues Item ohne Eintrag in `ITEMS.md`. Balance nur für Platz 1 geprüft.

## Schnittstellen
`gameplay-and-physics`, `vfx-and-audio`, `blender-and-technical-art`, `rendering-and-performance`, `qa-and-testing`.

## Ressourcen
Modellwahl je Phase nach `CLAUDE.md`. Design, Balancing und Modell-Import reichen meist mit Sonnet. Nur eine schwierige
Flug- oder Trefferlogik kann Opus rechtfertigen.

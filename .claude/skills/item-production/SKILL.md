---
name: item-production
description: Turbo Arena items end-to-end (design, model, HUD icon, held/hanging model, throw/flight, hit detection, victim reaction, VFX, sound, distribution, tests) - use when adding, reworking or balancing an item.
---
# Item Production

**Zweck:** Items erzeugen Momente (Prinzip 3) und bleiben dabei fair (Prinzip 4). Ein Item ist erst fertig, wenn alle 10 Punkte stimmen.

**Wann:** neues Item, Item überarbeiten, Verteilung oder Stärke ändern.

## Wo
Katalog, Regeln und Verteilung je Platz: `ITEMS.md` (die Quelle). Code: `src/20_items.js` (`ITEMS`, `WT`, `IG`, `HANG`, `drawItem`),
`src/26_items16.js` (Meshes, Wirkung, Flug, Plätze `grant/promote`, KI `aiArm`), `src/25_hits_gems.js` (`hitRacer`, `useItem`, `hangBlock`),
Klänge `src/19_sound_items.js`, Modelle `assets/models/items/`. Feste Auswahl: 14 Items (siehe `ITEMS.md`).

## Die 10 Punkte (Abnahme)
1. Design und Wiedererkennbarkeit (Form und Farbe, HUD-Icon in der schwarzen Blase)
2. Modell und Material (Größe passend zum Kart)
3. Animation (gehalten, hängend, fliegend)
4. Spawn und Aktivierung (Touch, zwei Item-Plätze)
5. Flug- und Bewegungslogik (Strecke, Wände, Höhe)
6. Kollision und Treffer (auch hinten hängend als Block)
7. Reaktion des Getroffenen (Dreher, Zeitverlust, Gesicht, Edelsteine, Schutzzeit)
8. VFX und Sound
9. Balance (Verteilung je Platz, Gegenmittel, Wirkung aufs Rennen)
10. Integration und Tests (`tests/items14.js`, `multihit.js`, `balls.js`, KI benutzt es sinnvoll)

## Standards
Jedes Angriffs-Item hat ein Gegenmittel oder ein Ausweichfenster. Mit Warnung (Richtung) bei verfolgenden Items.
Zeitverlust pro Treffer begrenzt, Schutzzeit gegen Kettentreffer. Werfen bleibt immer manuell.

## Ablauf
Steckbrief in `ITEMS.md` (Zweck, Platzgruppe, Gegenmittel, Werte) → Modell (`blender-and-technical-art`) → Logik → Treffer →
Reaktion → VFX und Sound → Balance-Check (`gameplay-and-physics`) → Tests → QA.

## Typische Fehler
Nur Modell getauscht und „fertig“ gemeldet. Drei Threads bauen parallel an Items. Neues Item ohne Eintrag in `ITEMS.md`.

## Schnittstellen
`gameplay-and-physics`, `vfx-and-audio`, `blender-and-technical-art`, `qa-and-testing`.

## Ressourcen
Ein Item pro Auftrag, alle 10 Punkte in einem Durchgang. Kein paralleles Arbeiten an mehreren Items in verschiedenen Threads.

---
name: vehicle-production
description: Turbo Arena cars and bikes (look, wheels, suspension feel, rider fit, future kart builder) - use when designing or changing a vehicle model or its visible driving reactions.
---
# Vehicle Production

**Zweck:** Fahrzeuge, die gut aussehen und sich schwer, geerdet und lebendig anfühlen.

**Wann:** neues Fahrzeug, Räder, Federung oder Neigung, Fahrer im Fahrzeug, später der Kart-Baukasten (Fahrer, Fahrzeug, Räder getrennt wählbar).

## Stand
6 Autos und 6 Bikes, je ein Fahrer pro Fahrzeug (Meshy-Modelle). Gewicht `GEWICHT`, Fahrerwerte `STATS` in `src/config/fahrwerte.js`.
Sichtbare Reaktionen (Rollen, Nicken, Räder einschlagen, Vibration, Turbo-Nicken) kommen aus `OPT` und sind nur Zeichnung.

## Standards
- Gewicht zeigt sich durch **wenig, gut gedämpfte** Bewegung. Viel Wackeln wirkt leicht und billig.
- Räder: sichtbares Einlenken (`OPT.radLenk`), Drehung passend zum Tempo, Bodenkontakt ohne Schweben.
- Bikes legen sich in die Kurve (`OPT.bike*`), Autos rollen leicht nach außen.
- Für den Baukasten müssen Karosserie, Fahrer und Räder getrennte, benannte Teile mit gleichen Ankerpunkten haben (wie bei AyVe).

## Ablauf
Design → Modell (`blender-and-technical-art`) → Teile trennen (`tools/wheels.py`) → `SKINS` eintragen → Fahr-Optik-Werte prüfen →
intern in Kurve, Drift und Turbo prüfen → QA.

## Qualitätskriterien
Räder berühren in Kurve und Drift sichtbar den Boden. Kein Durchdringen von Fahrer und Fahrzeug. Lesbar aus der Rennkamera.

## Typische Fehler
Optik-Federn so weich, dass die Nase wackelt. Fahrzeugwerte so stark unterschiedlich, dass ein Fahrzeug dominiert (siehe `gameplay-and-physics`).

## Schnittstellen
`gameplay-and-physics` (Werte), `animation-production`, `character-production`.

## Ressourcen
Erst `OPT`-Werte tunen, dann Modelle anfassen.

---
name: vehicle-production
description: Turbo Arena cars and bikes (look, wheels, suspension feel, rider fit, future kart builder) - use when designing or changing a vehicle model or its visible driving reactions.
---
# Vehicle Production

**Zweck:** Fahrzeuge, die gut aussehen und sich schwer, geerdet und lebendig anfühlen.

**Wann:** neues Fahrzeug, Räder, Federung oder Neigung, Fahrer im Fahrzeug, später der Kart-Baukasten (Fahrer, Fahrzeug, Räder getrennt wählbar).

## Stand (v27)
Zwölf Fahrzeuge (Karts und Bikes) und zehn Radsätze, frei kombinierbar. Werte und Texte: `VEHICLES` und `WHEELS` in `src/config/garage.js`,
Modelle: `tools/forge/fahrzeuge.py`. Zusammengesetzt wird in `src/racers/assemble.js` über Ankerpunkte im Modell (Sitz, Griffe, Radplätze, Auspuff).
Bewegung (Rollen, Nicken, Räder, Vibration) kommt aus `src/vehicles/motion.js` mit den Zahlen aus `OPT` und ist nur Zeichnung.

## Standards
- Gewicht zeigt sich durch **wenig, gut gedämpfte** Bewegung. Viel Wackeln wirkt leicht und billig.
- Räder: sichtbares Einlenken (`OPT.radLenk`), Drehung passend zum Tempo, Bodenkontakt ohne Schweben.
- Bikes legen sich in die Kurve (`OPT.bike*`), Autos rollen leicht nach außen.
- Ein Fahrzeug kennt kein Rad und keinen Fahrer, nur seine Ankerpunkte. So passt jede Mischung ohne Sonderfall im Code.
- Kart oder Bike entscheidet auch den Drift: `drift: 'eng'` in `VEHICLES` = Bike (`DRIFTART` in `config/fahrwerte.js`).

## Ablauf
Design → Bauplan in `fahrzeuge.py` → Eintrag in `garage.js` → in der Garage und im Rennen ansehen (Kurve, Drift, Turbo) →
`tests/balance.js` (kein Set darf dominieren) → QA.

## Qualitätskriterien
Räder berühren in Kurve und Drift sichtbar den Boden. Kein Durchdringen von Fahrer und Fahrzeug. Lesbar aus der Rennkamera.

## Typische Fehler
Optik-Federn so weich, dass die Nase wackelt. Fahrzeugwerte so stark unterschiedlich, dass ein Fahrzeug dominiert (siehe `gameplay-and-physics`).

## Schnittstellen
`gameplay-and-physics` (Werte), `animation-production`, `character-production`.

## Ressourcen
Erst `OPT`-Werte tunen, dann Modelle anfassen.

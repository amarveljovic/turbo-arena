---
name: gameplay-and-physics
description: Turbo Arena driving feel and balancing (acceleration, steering, drift charge, mini-turbo, weight, traction, collisions, hit reactions, rider stats) - use for any change to how vehicles drive or for balance questions.
---
# Gameplay & Physics

**Zweck:** Arcade-Fahrgefühl auf Profi-Niveau: direkt, schwer und geerdet, Drift belohnt Können, nichts fühlt sich zufällig an.

**Wann:** Fahrwerte, Drift, Lenkung, Antritt, Gewicht, Kollisionen, Trefferreaktionen, Fahrerwerte, Balance.

## Wo
Werte: **nur** `src/config/fahrwerte.js` (Fahrgefühl) und `src/config/garage.js` (Unterschiede der Fahrer, Fahrzeuge, Räder).
Logik: Paket `src/physics/`, ein Baustein je Aufgabe (Lenkung, Drift, Tempo, Höhe, Mauern, Sturz, Rempler), Übersicht im README dort. Modell: `docs/ARCHITEKTUR.md`. Keine Zahlen im Code verstecken.

## Standards
- Eingabe wirkt sofort, die Optik folgt gedämpft. Die Steuerung wird nie durch Animation verzögert.
- **Drift:** Der Stick ändert vor allem die Bahn (Radius) und kaum den Fahrzeugwinkel. Enger lädt etwas schneller (Ziel ca. ±25 %, nicht ×4).
  Messreferenz MK8-Video (2026-12-13): blau ca. 0,9–1,0 s, orange ca. 2,1–2,3 s nach dem Hüpfer.
- **Gewicht:** Antritt baut sich spürbar auf, keine Rakete. Kaum Seitenrutschen ohne Drift. Gedämpfte Federn.
- **Turbo-Längen** pro Stufe nach Referenz (ca. 0,6 / 1,7 / 2,6 s).
- **Fahrerwerte** klein und fair (±3–10 %). Kein Fahrer darf in allem besser sein.
- Keine Lenkhilfe (Entscheidung des Owners). Rocket-Start bleibt ein Skill-Element.

## Ablauf
1. Gefühl in Worten festhalten („Nase wackelt im Drift“), Ursache im Code finden und mit Datei:Zeile belegen.
2. Vorher messen (`tests/physik.js` Antritt, Bremse, Drift, Turbo; `tests/gelaende.js` Berg, Steilkurve, Untergrund, Sprung). Werte als Tabelle alt → neu vorschlagen, bei größeren Änderungen erst das Go des Owners.
3. Ändern, `python3 tools/build.py`, gleich messen und vergleichen. KI-Rennen (`tests/track_race.js`, beide Strecken): alle kommen ins Ziel, Rundenzeit plausibel.
4. Der Owner testet auf dem iPhone. Sein Urteil ist die Abnahme.

## Balance-Check (bei „ist das fair?“)
Sets: `tests/balance.js` (bestes und schwächstes Set höchstens rund 6 % auseinander, Stand v27). Items: Soll-Werte aus `ITEMS.md`, Ist-Werte per Grep. Jede Abweichung als Tabelle (Wert, Soll, Ist, Problem).
Dominante oder nutzlose Optionen suchen. Wirkung aufs ganze Rennen abschätzen (Treffer pro Runde, Zeitverlust).
Ohne Daten: „NICHT BEWERTET – KEINE DATEN“. Ablage nur bei Bedarf in `design/studio/balance/`.

## Typische Fehler
Kommentar mitten in einer Zeile verschluckt Code (v19). Werte doppelt an zwei Stellen. Bot-Rundenzeiten nach dem Tuning nicht geprüft.
Ein Fahrgefühl-Problem mit Kamera-Tricks kaschieren.

## Schnittstellen
`vehicle-production` (Optik-Federn), `item-production` (Treffer), `qa-and-testing`, `vfx-and-audio` (Skid- und Turbo-Klang synchron zum Zustand).

## Ressourcen
Modellwahl nach `CLAUDE.md`: Werteänderungen nach festem Plan, Tests und Balance-Checks mit Sonnet. Opus nur für ein neues Fahrmodell oder eine unklare Ursache über mehrere Systeme. Ein unabhängiger Review-Agent lohnt sich nur bei großen Umbauten von `drive()`.

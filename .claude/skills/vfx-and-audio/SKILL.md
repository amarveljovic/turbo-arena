---
name: vfx-and-audio
description: Turbo Arena effects and sound (drift sparks, turbo flame, hit feedback, particles, engine, tyre squeal, music mix, ElevenLabs/synth) - use when adding or changing any visual effect or sound.
---
# VFX & Audio

**Zweck:** Rückmeldung, die man sofort spürt: Drift-Stufe an Funken und Quietschen erkennbar, Treffer fühlbar, Turbo kräftig, aber nichts überlädt das Bild oder den Ton.

**Wann:** Partikel, Funken, Flamme, Treffer-Effekte, Wetter, Motor, Quietschen, Musik, Lautstärken.

## Wo
Effekte: Rezepte je Ereignis in `src/fx/recipes.js` (hier anfangen), alle Teilchen in einem Netz (`particles.js`), Flamme, Spuren, Regen, Feuerwerk daneben, Vibration in `haptics.js`.
Klang: Motor und geladene Klänge `src/audio/sound_engine.js`, Fahren je Bild `engine_drive.js`, Orte `ambience.js`, erzeugte Klänge `sfx_synth.js`.
Musik je Strecke: `TRACK.music`, nahtlos geschnitten mit `tools/musik_schleife.py`. Dateien `assets/sfx/`, Quellen `AUDIO_QUELLEN.md`.

## Standards
- **Synchron:** Klang und Effekt folgen dem Spielzustand im selben Frame (Quietschen an und aus mit Drift, Lautstärke nach Driftstärke).
- Hierarchie: Drift-Funken sind das Auffälligste, Flamme und Rauch bleiben dezent. Motor dezent unter der Musik, die Musik trägt die Stimmung.
- Shader: jede `pow()`-Basis und jede Ausgabe begrenzen (NaN gibt schwarze Bilder auf dem iPhone).
- Partikel mit Obergrenze, keine neuen Materialien oder Texturen im Rennen.
- Vibration nur kurz und selten. Safari auf dem iPhone kennt sie nicht, dort muss Bild und Ton reichen.
- Nichts aus anderen Spielen kopieren, nur im Stil nachbauen. Fremdklänge nur mit freier Lizenz.

## Ablauf
Moment festlegen → Effekt oder Klang bauen → im Container messen: Bilder als Standbild, Ton als Spektrum und Pegel
(`tests/sfxtest.js`) → Leistung (`tests/leistung.js`) → der Owner hört auf dem iPhone ab.

## Grenzen
Claude kann **nicht hören**: Klangurteile nur über Messung und das Ohr des Owners. ElevenLabs (Stand 2026-12-24, vor Nutzung neu prüfen): Sound-Generierung bis ca. 30 s,
max. 2 Aufrufe parallel, die Musik-API ist kostenpflichtig. Referenzvideos brauchen eine Tonspur (Bildschirmaufnahmen sind oft stumm).

## Typische Fehler
Effekt sieht in SwiftShader gut aus, flackert aber auf Metal. Klang startet verzögert. Mehrere Lautstärkeregler für dasselbe.

## Schnittstellen
`gameplay-and-physics` (Zustände), `item-production`, `rendering-and-performance`.

## Ressourcen
Klanggenerierung bündeln, Kandidaten in den Projektdateien ablegen, nicht wiederholt neu erzeugen.

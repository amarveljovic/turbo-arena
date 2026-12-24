# audio – Klang
- `sound_engine.js` Audio-Kontext, Motorstimme, geladene Klänge (`elPlay`), Musik `MUS`, Ton an/aus (`setMuted`).
- `engine_drive.js` `sound(dt)`: Motor, Reifen je Untergrund (`TYRE_SOUND`) und Warntöne, einmal je Bild.
- `ambience.js` der Klang eines Ortes: Wind auf Höhen, Glöckchen in der Höhle. Wie viel davon, sagt die Strecke (`TRACK.wind`, `TRACK.chimes`).
- `sfx_synth.js` erzeugte Klänge der Items (`sfx('turbo')`).

Jede Strecke hat eigene Rennmusik (`TRACK.music`). Quellen und Lizenzen: `AUDIO_QUELLEN.md`.

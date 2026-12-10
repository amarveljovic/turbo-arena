# Audio-Quellen und Lizenzen (Turbo Arena)

Stand: v11 (Kronenring), 10.12.2026

## Aufnahmen im Spiel

Alle Klangdateien stammen aus dem **SFX Kit by Wyzowl** (https://github.com/wyzowl/sfx-kit, Commit 92780e7ab0cdfb557497a988089c47f46e8c7412).
Bezogen über das npm-Paket **@fastmotion/sfx 0.6.0** (https://www.npmjs.com/package/@fastmotion/sfx), das die Dateien als FLAC enthält.

**Lizenz:** CC0 1.0 Universal (Public Domain Dedication). Freie Nutzung, auch kommerziell, ohne Namensnennung.
Lizenztext: https://creativecommons.org/publicdomain/zero/1.0/ (liegt dem Paket als `LICENSE-SOUNDS` bei).

Bearbeitung: gekürzt, ausgeblendet, auf -3 dB Spitze normalisiert, mono 22,05 kHz, MP3 48 kbit/s, als Base64 in `index.html` eingebettet.

| Im Spiel | Originaldatei |
|---|---|
| Item-Box eingesammelt | shimmers/shimmer-short-sparkle.flac |
| Roulette rastet ein | mechanical/mechanical-latch-light.flac |
| Roulette-Ticks | interface/click-clip-soft.flac |
| Turbo-Pilz / Drift-Turbo | whooshes/whoosh-medium-hard.flac |
| Boost-Pad | swishes-and-zips/zip-in-hard.flac |
| Landung | impacts/impact-heavy-soft.flac |
| Treffer | impacts/impact-medium-firm.flac |
| Puck-Mine / Drohne explodiert | booms-and-bass/boom-hit-medium.flac |
| Hammer trifft Projektil | cinematic-hits/cinematic-metal-big.flac |
| Ölklecks landet | everyday-props/props-splash.flac |
| Wurf | swishes-and-zips/swish-medium.flac |
| Blitz | cinematic-hits/cinematic-thunder-big.flac |
| Kugel zerplatzt | pops/pop-large-bubble.flac |
| Streckenbewohner angestoßen | pops/pop-medium-bubble.flac |

## Synthetisch erzeugt (kein Sample)

- **Motor (v11 neu gebaut, weiterhin synthetisch):** Auch für v11 wurden die erreichbaren Quellen erneut geprüft (npm: sfxmint, @netforge/asset-library-files, @fastmotion/sfx). Keine enthält eine CC0-Aufnahme eines kleinen Motors. Der Motor ist deshalb kein Sample, sondern eine eigene Synthese, jetzt aber ohne Dauerton:
  - Beim Start werden zwei nahtlose Schleifen aus einzelnen Zündstößen erzeugt (48 Stöße mit leicht wechselnder Stärke und Lage, durch drei Auspuff-Resonanzen gefiltert): eine für niedrige, eine für hohe Drehzahl.
  - Drehzahl, Last (Gas) und Leerlauf werden getrennt gerechnet; die beiden Schleifen werden über die Drehzahl überblendet, ein Tiefpass folgt der Last.
  - Hochpass bei 105 Hz gegen Dröhnen, leichte Absenkung bei 2,6 kHz, kurzer Hall im Werkstatt-Tunnel.
  - Gegner: eine gemeinsame, nach links/rechts verteilte Stimme für den nächsten Fahrer (unter 26 m), damit sich 11 Motoren nicht aufsummieren.
  - Messung (gleiche Fahrsequenz, `v11/motor_vorher_nachher.wav`): Leerlauf vorher 93 % der Energie unter 100 Hz, jetzt unter 1 %; stärkster Einzelton vorher 39 bis 48 % der Energie, jetzt 2 bis 8 %.
- **Reifen/Drift-Rutschen, Projektil-Warnton, Countdown-Pieptöne:** eigene WebAudio-Synthese, weil sie exakt auf Spielzeit (Driftstufe, Ankunft des Projektils) abgestimmt werden müssen.

Sobald eine passende CC0-Motoraufnahme vorliegt (z. B. von freesound.org mit CC0-Filter), kann sie als Loop eingesetzt werden; Quelle bitte hier ergänzen.

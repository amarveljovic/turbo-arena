# Audio-Quellen und Lizenzen (Turbo Arena)

Stand: v12 (Kronenring + ElevenLabs-Sounds), 10.12.2026

## Neu in v12: Sounds von ElevenLabs (elevenlabs.io)

Erzeugt am 10.12.2026 mit **ElevenLabs** (https://elevenlabs.io), kostenloser Plan, einmalig vorab. Die Dateien liegen fertig in `assets/sfx/`; das Spiel ruft ElevenLabs nie auf und enthält keinen Schlüssel.

**Bedingungen (kostenloser Plan):** Namensnennung „elevenlabs.io“ ist Pflicht (steht im Startbildschirm und hier). Kommerzielle Nutzung ist im Free-Plan laut ElevenLabs-Hilfe nicht erlaubt; vor einem Verkauf oder Werbung im Spiel einen bezahlten Plan nehmen und die Sounds neu erzeugen. Quelle: https://help.elevenlabs.io/hc/en-us/articles/13313564601361

| Datei | Was | Wie erzeugt |
|---|---|---|
| ~~engine_idle / mid / high (.wav)~~ | (seit v18.4 entfernt: der Motor ist seit v14 selbst synthetisiert, die Dateien wurden nie geladen) | ElevenLabs (eleven_text_to_sound_v2) |
| turbo, pickup, lock, tick, pad, boom, hit, throw, splat, zap, clang, land, shield, launch, pop, bump | Item- und Fahr-Effekte | Soundeffekt-Modell, 0,5 bis 1,8 s; Stille abgeschnitten, auf -1 dB normalisiert |
| finish | Fanfare im Ziel | Soundeffekt-Modell, 3 s |
| cd3, cd2, cd1, cdgo | Ansage „Drei! Zwei! Eins! Los geht's!“ | Sprachausgabe eleven_multilingual_v2, Stimme „Charlie“ (Standardstimme) |
| music_race | Musik im Rennen (30-s-Schleife) | Soundeffekt-Modell als Schleife (die Musik-Schnittstelle gibt es nur in bezahlten Plänen) |

Wenn eine Datei fehlt oder nicht lädt, nimmt das Spiel automatisch die älteren Sounds unten bzw. den synthetischen Motor.

## v21.6/21.7 (13.12.2026): neue Musik; Motor wieder selbst erzeugt (ElevenLabs, Sound-Modell, Free-Plan, Namensnennung wie oben)

| Datei | Was |
|---|---|
| music_race.mp3 | Funk-Pop-Rennmusik, 30-s-Schleife (letzte Runde 7 % schneller) |
| music_menu.mp3 | ruhigere Funk-Version für Ergebnis und Menü |

Der Motor (v21.7) ist keine Aufnahme mehr, sondern ein kleiner Synthesizer im Code (zwei leicht verstimmte Sägezahnwellen plus Dreieck, Tonhöhe 110 bis 420 Hz nach Drehzahl, Filter öffnet mit dem Gas). Keine Lizenzfragen. Freie Motoraufnahmen (CC0) von OpenGameArt, Freesound oder Kenney waren aus der Entwicklungsumgebung nicht erreichbar.

## v27.0 (24.12.2026): eigener Klang für den Traumgipfel

| Datei / Klang | Was | Quelle |
|---|---|---|
| music_traum.mp3 | Rennmusik des Traumgipfels: Spieluhr, Flöte, gezupfte Streicher, Schellen, C-Dur, 145 Schläge je Minute, 16 Takte | ElevenLabs, Sound-Modell (`eleven_text_to_sound_v2`), Free-Plan, Namensnennung wie oben; mit `tools/musik_schleife.py` auf ganze Takte geschnitten |
| Wind, Glöckchen (`src/audio/ambience.js`) | Wind auf Grat und Himmelsbrücke, Kristallglöckchen in Höhle, Sternwarte und Traumbaum | eigene WebAudio-Synthese |
| Reifen auf Schnee und Eis (`TYRE_SOUND` in `src/audio/engine_drive.js`) | tieferes Knirschen auf Schnee, helles Kratzen auf Eis | eigene WebAudio-Synthese |

Geprüft durch Messung (Tempo, Tonart, Naht der Schleife, Pegel je Streckenteil mit `tests/sfxtest.js`), nicht durch Anhören.

## Ältere Aufnahmen (Ersatz, falls eine ElevenLabs-Datei fehlt)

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

## v13: Motor entdröhnt

- Messung am v12-Motor: In der mittleren Schleife lagen 79 % der Energie zwischen 100 und 300 Hz, mit einem stehenden Ton bei etwa 222 Hz. Das ist das Dröhnen bei Dauertempo.
- Im Spiel: Nach etwa 1,5 s konstantem Tempo nimmt sich der Motor zurück (leiser, weicher); bei Gaswechsel oder Turbo ist er sofort wieder da. Die Drehzahl schwankt minimal, damit kein Dauerton steht.
- Gemessen (Motor allein, gleicher Ablauf): Anteil der 20 stärksten Einzeltöne bei Dauertempo vorher 12 %, nachher 4 %; Pegel bei Dauertempo etwa 4 dB niedriger.
- Echte Fahrzeugaufnahmen mit freier Lizenz waren aus der Arbeitsumgebung nicht erreichbar; die Schleifen sind KI-erzeugt, keine Mikrofonaufnahmen.

## v14: Turbo-Arten, Ausrollen, Gegner

- Jede Turbo-Art hat eine eigene Kennung aus eigener WebAudio-Synthese über dem aufgenommenen Rauschen (`SFX.turbo`): Drift-Turbo Stufe 1, 2, 3 mit ein, zwei, drei steigenden Tönen (659 / 880 / 1319 Hz), Landeschub als kurzer Doppelton (1568 / 2093 Hz), Raketenstart als ansteigender Sägezahn, Turbo-Kapsel als verstimmter Düsenton. Grund: Die Aufnahme liegt zu etwa 90 % unter 400 Hz und ist auf Handy-Lautsprechern kaum zu unterscheiden.
- Ausrollen (`SFX.coast`): Rollgeräusch aus gefiltertem Rauschen, solange das Gas losgelassen ist. Das Spiel hat keine Bremse, deshalb gibt es kein Bremsgeräusch.
- Gegner-Motor: eine Stimme für den nächsten Fahrer, Tonhöhe nach Fahrzeugtyp (Auto tiefer, Motorrad höher), Lautstärke nach Abstand.
- Neue Aufnahmen oder Fremddateien sind in v14 nicht dazugekommen. Geprüft wurde durch Messung (`tests/sfxtest.js`, `tests/sfxana.py`, `tests/sfxspec.py`), nicht durch Anhören.

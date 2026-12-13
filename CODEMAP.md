# CODEMAP – wo steht was (seit v18.4)

**Arbeitsweise:** Der Spielcode liegt in `src/NN_name.js` (33 kleine Dateien, alle im selben Bereich, in dieser Reihenfolge).
`python3 tools/build.py` hängt sie einfach hintereinander zu `game.js` (nichts wird umgeschrieben, kein Bundler) und trägt
die Version (`const BUILD` in `src/22_loading.js`) in `index.html` und `sw.js` nach. **Immer in `src/` ändern, dann bauen, dann
`game.js` mit committen.** `index.html` = nur Seite/HUD-Markup, `style.css` = Gestaltung.
Alle Dateien teilen sich einen Namensraum: Namen aus früheren Dateien sind in späteren sichtbar, nicht umgekehrt (Funktionen
werden meist erst später aufgerufen). Der gemeinsame Zufallsgenerator `rnd()` ist ein Strom: neue Deko darf keinen
zusätzlichen `rnd()`-Aufruf machen, sondern nimmt `rnd4` (Datei 06).

| Datei | Inhalt |
|---|---|
| 00_fahrwerte | **alle Fahrwerte zum Feintunen** (v19): `MAX`, `FAHR` (Antritt, Bremse, Lenkung, Haftung, Drift, Windschatten, Start), `DR/LV/LVC/BOOST`, `WAND`, `CONT/GEWICHT`, Kamera `CAM`, Optik `OPT` |
| 00_core | imports, Renderer, Szene `S`, Helfer `mat/add/canvasTex/glow`, Hilfsfunktionen |
| 01_sky_light | Himmel `SKY`, Sonne, Hemisphärenlicht, Flutlicht |
| 02_track | Strecke: Stützpunkte `PTS`, `at(i,d)`, Abschnitte `SEC`, Tunnel/Brücke/Rampen-Daten, Höhen `EL` |
| 03_textures | Fototexturen `TX`, `boxMap`, Asphalt `roadM`, Randsteine |
| 04_map_models | Meshy-Modelle streamen (`mapAdd`), Boden, Stein, Kupfer, Kronen-Geometrie |
| 05_kit | v18-Bausatz `KIT` (Mauerteile, Bögen, Laternen, Pflanzen) |
| 06_rampart | Wehrgang/zweite Linie, Rampe, `freeOk` (Bäume), `rnd4` |
| 07_stands | Zuschauer `CROWD`/`FAN`, Tribünen (Shader-Animation) |
| 08_tunnel_bell | Burgtor, Werkstatt-Tunnel `MECH`, Glockenturm `BELLG` |
| 09_outer_wall | linke Außenmauer (Vorlage 06) |
| 10_world_bande | Zielrampe, Boost-Pads, Lichtinseln, Burg-Ring, Hügel, Bäume, Reifenbande `BANDE`, Hecken |
| 11_garden | Schlossgarten `GARD` |
| 12_scenery_gems | Bäume, Wasser, Wolken, Vögel, Sonne, Mühle, Edelsteine `gems` |
| 13_static_batching | `bakeStatic`/`plainBake` (Statik zusammenfassen), `holdArm` |
| 14_rider_player | Kaitos Motorrad und Figur |
| 15_rivals | die elf Gegner und ihre Fahrzeuge `RIVALS` |
| 16_particles_fireworks | Partikel `FX`, Landestaub, Reifenspuren `SKID`, Feuerwerk `FW` |
| 17_input | Tasten, Touch, Daumen-Stick, Auto-Gas |
| 18_sound_engine | Motor, Audio-Kontext, geladene Klänge (`elPlay`) |
| 19_sound_items | synthetisierte Item-Klänge `SFX` (groß, reine Daten) |
| 20_items | die 14 Items `ITEMS`, Gewichte `WT`, Gruppen `IG`, Hänger `HANG`, Ziehung `drawItem`, Item-Boxen |
| 21_ayve_rig | AyVe-Skelettfahrer (v22.0), neues Auto `ayvek_lod0/1.glb` (v22.2, gebaut mit `tools/kart_split.py`: Räder getrennt, Lenkrad als Knoten `steer`): `ayve_game.glb` (10k Tris, 25 Morphs) im alten `driver`-Knoten, Lenkrad, Zwei-Knochen-IK für Arme/Beine, Gesichts-Morphs (`AYR.pose/face`, `ayveAttach/ayvePose`); Bau des GLB: `tools/ayve_game.py`; v23.1: Queen Sirin fährt mit demselben Rig (`SKINS[x].rig` = Schlüssel, `AYG[key]`, `AYR.OVER[key]` = Größe): `sirin2/sirin_game.glb` aus `tools/ayve_game.py` (Blender-Export, `AYNOANIM=1`), Auto `sirin_lod0/1.glb` aus `tools/sirin_car.py` (209k-Tri-Sportwagen auf 37k/20k, Räder + Lenkrad getrennt; Eingabe = per `gltf-transform copy`+`dequantize` entpackte Datei) |
| 21_face | lebendiges Gesicht (v20.6): ein Decal auf dem Kopf geteilter Fahrer (`SKINS[..].face`), ein Atlas mit allen Ausdrücken, `faceRig/faceAnim`; Ereignisse aus `r.react/boost/place/item/fin` |
| 21_racers | `racers`, Startaufstellung, Skins, Fahrer-Rig/Animation |
| 22_loading | `BUILD`, Ladetor `loadSkins/warmUp/bootDone`, `RACE` |
| 23_rules_save | Runden, Fortschritt `progOf`, Spielstand `SAVE` |
| 24_minimap_raceflow | Minikarte `MM`, `reset/standings/finish/restart` |
| 25_hits_gems | Treffer `hitRacer` (+ Hänger-Block `hangBlock`), `useItem` (vorderer Platz, Rückblick-Wurf), Edelsteine |
| 26_items16 | Meshes, Wirkung, Flug der neueren Items; zwei Item-Plätze `grant/promote/giveItem`, KI-Plan `aiArm` |
| 27_ai | KI `aiCtl` |
| 28_physics_guard | Fahrphysik `drive/step`, Respawn, Kronenwächter `GUARD` |
| 29_hud_render | HUD, Item-Plätze `hudItem`, 3D-Item-Bilder `bakeIcon`, Roulette, Hänger `hangTick`, `render()` (Kamera inkl. Rückblick, Fahrer-Posen) |
| 30_perf | Qualitätsstufen `TIERS`, FPS-Anzeige, Grafik-Menü |
| 30b_select_podium | **Fahrerauswahl** (v21.8: `pkOpen/pkSel`, Karte `#pick`, Auswahl in `SAVE.d.rider`, `riderSet` in 21 tauscht Optik/Name mit dem Spieler) und **Siegerehrung** (`ceStart/ceTick/ceCard`: Podest bei Index 40, Kamerafahrt, Jubel, Feuerwerk, Fanfare; zeichnet nur, die Rennphysik läuft unverändert, Zustand wird gesichert/zurückgesetzt). Werte-Tabelle der Fahrer `STATS` steht in 00_fahrwerte |
| 31_loop | Selbsttest `?bench=1`, Takt `pace`, Hauptschleife `loop` |

Tests: `tests/README.md`. Testkopie: `python3 tests/mk.py "$PWD/index.html"` (setzt `game.js`/`style.css` wieder in die Seite ein).
Nach Strecken-/Szenenänderungen `tests/hitch.js`, `tests/perf18.js`, `tests/loadsize.js`.

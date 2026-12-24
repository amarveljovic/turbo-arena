# world – Baukasten für das Aussehen einer Strecke
Geteilte Bausteine ohne Ortsangaben: Was wo steht, sagt das Streckenpaket.
- `land.js` Gelände als Höhenfeld, das die Straße trägt und zu Bergen anwächst (`landBuild`, Rauschen `fbm`, `ridged`).
- `road.js` Straße als Band mit eigenem Aussehen je Ort, Steilkurven, Rampen (`roadBuild`, `rampsBuild`).
- `forge_build.js` Geometrie im Browser bauen, im selben Format wie die Modelle aus `tools/forge` (`forgeBuilder`).
- `lamplight.js` Lampenlicht ohne echte Lampen: Jede Lampe wird in Straße, Land und Teile eingerechnet (`addLamp`, `litAt`, `lampHalos`).
- `prop_field.js` `PROPS`: tausende Teile (Bäume, Häuser, Laternen) in wenigen Zeichenaufrufen, mit Fernstufen.
- `crowd_fans.js` Zuschauer (acht Figuren, Jubel im Shader). `bande.js` Reifenbande an Kurven.
- `surfaces.js` Fototexturen `TX`. `model_stream.js` Kulissen, die nach dem Start nachladen (`mapAdd`).

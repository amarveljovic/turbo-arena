# core – Grundlage (zuerst geladen)
Ladereihenfolge: `imports` (three.js-Imports, build.py setzt danach den gemeinsamen Block `{`), `base`.
- `imports.js`: nur die `import`-Zeilen (Three.js r158 + Zusatzteile).
- `base.js`: `T`=THREE, `$()`, Renderer `R`, Szene `S`, Kamera `cam`, Helfer `mat/phys/glow/add/canvasTex/rnd/v3/RB/limb/rim/selfLit/flare/noUV`, Zufallsstrom `rnd()` (`seed`).
Regel: neue Deko darf keinen zusätzlichen `rnd()`-Aufruf machen (verschiebt alle Zufallsplätze), sie nimmt `rnd4` (`world/rampart.js`).

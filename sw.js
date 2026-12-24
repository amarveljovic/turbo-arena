// Offline-Cache: Nach dem ersten Laden läuft das Spiel auch ohne Internet.
// VERSION trägt tools/build.py ein (aus src/core/version.js); mit jeder neuen Version holen sich Handys die neuen Dateien.
// Ablauf seit v13.8:
//  - Die Seite selbst kommt immer frisch aus dem Netz (nur ohne Netz aus dem Cache).
//  - Beim Installieren wird nur der kleine Kern geladen. Modelle und Sounds landen im Cache, sobald das Spiel sie
//    das erste Mal holt. So läuft während eines Rennens kein großer Download im Hintergrund.
//  - Es wird nur im Cache DIESER Version gesucht; Modelle und Sounds tragen ?v=BUILD, alte Dateien können nicht mehr
//    unter gleichem Namen wieder auftauchen.
const VERSION = 'turbo-arena-v27-0';
const CORE = [
  './',
  'index.html',
  'style.css?v=27.0',
  'game.js?v=27.0',
  'game-traumgipfel.js?v=27.0',
  'assets/fonts/lilita-one-latin-400-normal.woff2',
  'assets/fonts/lilita-one-latin-ext-400-normal.woff2',
  'assets/fonts/lilita-one.css',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'manifest.webmanifest',
  'vendor/three/build/three.module.js',
  'vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js',
  'vendor/three/examples/jsm/loaders/GLTFLoader.js',
  'vendor/three/examples/jsm/postprocessing/EffectComposer.js',
  'vendor/three/examples/jsm/postprocessing/MaskPass.js',
  'vendor/three/examples/jsm/postprocessing/OutputPass.js',
  'vendor/three/examples/jsm/postprocessing/Pass.js',
  'vendor/three/examples/jsm/postprocessing/RenderPass.js',
  'vendor/three/examples/jsm/postprocessing/ShaderPass.js',
  'vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js',
  'vendor/three/examples/jsm/shaders/CopyShader.js',
  'vendor/three/examples/jsm/shaders/LuminosityHighPassShader.js',
  'vendor/three/examples/jsm/shaders/OutputShader.js',
  'vendor/three/examples/jsm/utils/BufferGeometryUtils.js'
];
self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then(c => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r.url, { cache: 'no-cache' })
        .then(res => {
          if (res.ok) {
            const cp = res.clone();
            caches.open(VERSION).then(c => c.put('index.html', cp));
          }
          return res;
        })
        .catch(() => caches.open(VERSION).then(c => c.match('index.html')))
    );
    return;
  }
  if (new URL(r.url).pathname.endsWith('/sw.js')) return;
  e.respondWith(
    caches.open(VERSION).then(c =>
      c.match(r).then(
        hit =>
          hit ||
          fetch(r).then(res => {
            if (res.ok && res.type === 'basic') c.put(r, res.clone());
            return res;
          })
      )
    )
  );
});

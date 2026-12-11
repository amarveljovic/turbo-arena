// Offline-Cache: Nach dem ersten Laden läuft das Spiel auch ohne Internet.
// Bei jeder neuen Version VERSION hochzählen, dann holen sich Handys die neuen Dateien.
const VERSION='turbo-arena-v13-7';
const FILES=['./','index.html',
  'assets/fonts/lilita-one-latin-400-normal.woff2',
  'assets/fonts/lilita-one-latin-ext-400-normal.woff2',
  'assets/fonts/lilita-one.css',
  'assets/models/ayve_lod0.glb','assets/models/vela_lod1.glb','assets/models/fenn_lod1.glb','assets/models/orbi_lod1.glb','assets/models/basalt_lod1.glb','assets/models/sirin_lod1.glb','assets/models/nori_lod1.glb','assets/models/kobalt_lod1.glb','assets/models/knospa_lod1.glb','assets/models/riff_lod1.glb','assets/models/miso_lod1.glb','assets/models/zapp_lod1.glb',
  'assets/sfx/boom.mp3',
  'assets/sfx/bump.mp3',
  'assets/sfx/cd1.mp3',
  'assets/sfx/cd2.mp3',
  'assets/sfx/cd3.mp3',
  'assets/sfx/cdgo.mp3',
  'assets/sfx/clang.mp3',
  'assets/sfx/engine_high2.wav',
  'assets/sfx/engine_idle2.wav',
  'assets/sfx/engine_mid2.wav',
  'assets/sfx/finish.mp3',
  'assets/sfx/hit.mp3',
  'assets/sfx/land.mp3',
  'assets/sfx/launch.mp3',
  'assets/sfx/lock.mp3',
  'assets/sfx/music_race.mp3',
  'assets/sfx/pad.mp3',
  'assets/sfx/pickup.mp3',
  'assets/sfx/pop.mp3',
  'assets/sfx/shield.mp3',
  'assets/sfx/splat.mp3',
  'assets/sfx/throw.mp3',
  'assets/sfx/tick.mp3',
  'assets/sfx/turbo.mp3',
  'assets/sfx/zap.mp3',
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
  'vendor/three/examples/jsm/utils/BufferGeometryUtils.js',
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  // Seite selbst: erst Netz (neueste Version), sonst Cache. Alles andere: erst Cache.
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(VERSION).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html')));return}
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r)));
});

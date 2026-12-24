// ---------- renderer, scene, camera and the small helpers everybody uses ----------
const T = THREE;
const $ = id => document.getElementById(id);
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
let PR = Math.min(devicePixelRatio, 1.6);
R.setPixelRatio(PR);
R.info.autoReset = false;
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 0.9;
const S = new T.Scene();
const cam = new T.PerspectiveCamera(62, 1, 0.5, 1600);
S.fog = new T.Fog('#cfe9fb', 220, 900);

// ---------- helpers ----------
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0, ...o });
function add(geo, m, parent, x = 0, y = 0, z = 0, sh = true) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = sh;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const v3 = (x, y, z) => new T.Vector3(x, y, z);
const RB = (w, h, d, r, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);
const dm = new T.Object3D();
const softT = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
});
const flare = (c, s, parent, x, y, z, o = 0.9) => {
  const sp = new T.Sprite(
    new T.SpriteMaterial({
      map: softT,
      color: c,
      transparent: true,
      opacity: o,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  sp.scale.set(s, s, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
};
// the clock of everything that sways in the wind (flags, fans, leaves): one shared time value in the shaders
const WAVE = { value: 0 };

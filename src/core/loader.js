// ---------- loading files: packed models, a second try for downloads that hang or fail ----------
// tools/build.py writes a packed copy next to every model (vela.glb -> vela.glb.gz, about half the download).
// An old browser that cannot unpack gets the plain file, and so does every second try: whatever went wrong with the
// packed one, it cannot go wrong twice.
const UNPACKS = 'DecompressionStream' in window;
const modelUrl = file => fileUrl('models/' + file + (UNPACKS ? '.glb.gz' : '.glb'));
// a new URL for try n, so that no half-finished answer is used again
const retryUrl = (url, n) => url.replace('.glb.gz', '.glb') + '&r=' + n;

// some servers unpack on their own: the first two bytes say what has arrived
const isPacked = data => {
  const [a, b] = new Uint8Array(data, 0, 2);
  return a === 0x1f && b === 0x8b;
};
async function fetchModel(url) {
  const res = await fetch(url);
  if (!res.ok) throw Error(res.status + ' ' + url);
  const data = await res.arrayBuffer();
  if (!isPacked(data)) return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const GLTF = new GLTFLoader();
const modelLoader = {
  load(url, ok, progress, fail) {
    fetchModel(url)
      .then(data => GLTF.parse(data, '', ok, fail))
      .catch(fail);
  }
};

// a download that hangs (mobile network, cold CDN) is asked again after 20 s under a new URL, a failed one after
// 0.8 s (once)
function hardy(loader) {
  const load = loader.load.bind(loader);
  loader.load = (u, ok, progress, fail) => {
    let done = false;
    let tries = 0;
    const go = url => {
      const timer = setTimeout(() => {
        if (!done && tries < 1) go(retryUrl(u, ++tries));
      }, 20000);
      load(
        url,
        res => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          ok(res);
        },
        progress,
        e => {
          if (done) return;
          clearTimeout(timer);
          if (tries < 1) setTimeout(() => go(retryUrl(u, ++tries)), 800);
          else {
            done = true;
            if (fail) fail(e);
          }
        }
      );
    };
    go(u);
  };
  return loader;
}
const LOADER = { glb: hardy(modelLoader), tex: hardy(new T.TextureLoader()) };

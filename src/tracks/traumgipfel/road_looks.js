// ---------- Traumgipfel: seven road surfaces (pictures made by tools/forge/surfaces.py) ----------
const roadTex = (name, colour) => {
  const t = new T.TextureLoader().load(fileUrl('tex/traum/' + name + '.webp'));
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = T.SRGBColorSpace;
  return t;
};
const roadLook = (name, o) => roadMat(roadTex(name, true), roadTex(name + '_n'), o);
const LOOKS = {
  stern: roadLook('stern', { roughness: 0.34, envMapIntensity: 1.1 }),
  weg: roadLook('weg', { roughness: 0.62, envMapIntensity: 0.55 }),
  kristall: roadLook('kristall', { roughness: 0.26, envMapIntensity: 1.15 }),
  holz: roadLook('holz', { roughness: 0.5, envMapIntensity: 0.7 }),
  eis: roadLook('eis', { roughness: 0.14, envMapIntensity: 1 }),
  schnee: roadLook('schnee', { roughness: 0.7, envMapIntensity: 0.6 }),
  pflaster: roadLook('pflaster', { roughness: 0.42, envMapIntensity: 0.95 })
};

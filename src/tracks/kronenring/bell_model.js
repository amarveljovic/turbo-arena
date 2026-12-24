// ---------- the two Blender models of this track (bell, tunnel workers) ----------
// workers: more saturated and a little self-light, so they look bright in the shade; bell: warm bronze
function tuneModel(root, bright) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    o.castShadow = false;
    m.envMapIntensity = 0.8;
    if (!bright) {
      Object.assign(m, {
        metalness: 0.3,
        roughness: 0.35,
        envMapIntensity: 1.3,
        emissiveMap: m.map,
        emissiveIntensity: 0.45
      });
      m.emissive.set('#b0602a');
      return;
    }
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n{float lq=dot(diffuseColor.rgb,vec3(.299,.587,.114));diffuseColor.rgb=clamp(mix(vec3(lq),diffuseColor.rgb,1.55)*1.1,0.,1.);}'
      );
    };
    m.customProgramCacheKey = () => 'bright';
    if (m.map) {
      m.emissive.set('#ffffff');
      m.emissiveMap = m.map;
      m.emissiveIntensity = 0.2;
    }
  });
  return root;
}
// a copy as large as wanted (longest side), standing on its lowest point in the middle
function fitModel(root, size) {
  const o = root.clone();
  o.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(o);
  const d = box.getSize(new T.Vector3());
  const c = box.getCenter(new T.Vector3());
  const s = size / Math.max(d.x, d.y, d.z);
  o.scale.setScalar(s);
  o.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  const g = new T.Group();
  g.add(o);
  return g;
}

// v18: the big bell on the bridge. The streamed model becomes as wide as its hit circle (lip = 2 x BELL.r), gets a
// light patina (own material, the item bell keeps its look) and a subtle crown relief on both faces that follows the
// curved surface.
function bell18(m) {
  m.updateMatrixWorld(true);
  const inv = m.matrixWorld.clone().invert();
  const bb = new T.Box3().setFromObject(m).applyMatrix4(inv);
  const sz = bb.getSize(new T.Vector3());
  const H = sz.y;
  const sx = (2 * BELL.r * 1.04) / Math.max(sz.x, sz.z);
  const sy = 1.12;
  let r1 = 0;
  let r2 = 0;
  const v = new T.Vector3();
  m.traverse(o => {
    if (!o.isMesh) return;
    const M = inv.clone().multiply(o.matrixWorld);
    const ps = o.geometry.attributes.position;
    for (let i = 0; i < ps.count; i++) {
      v.fromBufferAttribute(ps, i).applyMatrix4(M);
      const h = v.y / H;
      const r = Math.hypot(v.x, v.z);
      if (h > 0.2 && h < 0.3) r1 = Math.max(r1, r);
      else if (h > 0.5 && h < 0.6) r2 = Math.max(r2, r);
    }
    const mm = o.material.clone();
    mm.onBeforeCompile = sh => {
      sh.uniforms.uBM = { value: M };
      sh.uniforms.uBH = { value: H };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uBM;varying vec3 vBP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=(uBM*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uBH;varying vec3 vBP;\nfloat bellPat(){float h=vBP.y/uBH,a=atan(vBP.z,vBP.x),n=sin(a*7.+h*9.)*.5+sin(a*13.-h*5.3)*.3+sin(a*29.+h*17.)*.2;float lip=smoothstep(.17,.02,h),top=smoothstep(.56,.84,h),st=smoothstep(.25,.9,n*.5+.5)*smoothstep(.06,.5,h)*smoothstep(.95,.6,h);return clamp(lip*.5+top*.4+st*.3,0.,1.)*(.6+.4*(n*.5+.5));}'
        )
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nfloat bpt=bellPat();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.72,.62),bpt*.44);'
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(.10,.22,.19),bpt*.6);'
        );
    };
    mm.customProgramCacheKey = () => 'bell18';
    o.material = mm;
  });
  m.scale.set(sx, sy, sx);
  // crown relief: bent onto the cone between the two measured radii
  const yc = 0.4 * H;
  const rAt = y => (r1 + (r2 - r1) * ((y / H - 0.25) / 0.3)) * sx;
  const S = 1.55;
  const sh = new T.Shape();
  [
    [-0.4, -0.2],
    [-0.47, 0.26],
    [-0.22, 0.02],
    [0, 0.4],
    [0.22, 0.02],
    [0.47, 0.26],
    [0.4, -0.2]
  ].forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const gs = [
    new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }),
    new T.BoxGeometry(0.92, 0.13, 0.06, 10, 1, 1).translate(0, -0.3, 0.03)
  ];
  for (const [x, y] of [
    [-0.47, 0.31],
    [0, 0.46],
    [0.47, 0.31]
  ])
    gs.push(new T.SphereGeometry(0.07, 8, 6).scale(1, 1, 0.6).translate(x, y, 0.03));
  const cg = kitMerge(gs);
  const ps = cg.attributes.position;
  for (let i = 0; i < ps.count; i++) {
    const x = ps.getX(i) * S;
    const y = ps.getY(i) * S;
    const z = ps.getZ(i) * S;
    const R = rAt(yc + y / sy) - 0.02 + z;
    const a = x / R;
    ps.setXYZ(i, R * Math.sin(a), yc * sy + y, R * Math.cos(a));
  }
  cg.computeVertexNormals();
  const cm = mat('#cf8f58', { metalness: 0.6, roughness: 0.36, emissive: '#6a3512', emissiveIntensity: 0.3 });
  for (const ry of [0, Math.PI]) {
    const c = new T.Mesh(cg, cm);
    c.rotation.y = ry;
    c.castShadow = false;
    c.userData.keep = true;
    m.add(c);
    c.scale.set(1 / sx, 1 / sy, 1 / sx);
  }
}

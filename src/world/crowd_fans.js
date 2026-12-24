// ---------- v18 tribuene: stands with four ranks, wooden benches, stairs, castle wall with doorways; the eight fan
// characters and their cheer ----------
// Spectators: eight fan characters (fox, frog, robot, moth, human, plant figure, raccoon, alien) from
// assets/models/map/fans.glb, all on ONE atlas (assets/tex/fans_atlas.webp). They are pre-arranged as double blocks of
// seats (three arrangements) that repeat along every stand. Near the camera the front rank uses the detailed meshes and
// the ranks behind the simple ones; further away only the two front ranks are meshes and the rest are picture cards;
// far away everything is a card (CROWD.tick switches per piece by distance).
// All movement is in the vertex shader: arms swing about the shoulder, hop, lean, ears/antennae/flag sway. The cheer is
// no timer:
// CROWD.tick passes the positions of the twelve riders, a figure gets excited while riders are close (a group counts
// more than one rider) and calms down after them. Every figure has its own small delay and its own way to cheer, so
// twins in one block differ.
const CROWD = {
  pieces: [],
  chunks: [],
  back: null,
  far: null,
  ZERO: new T.Matrix4().makeScale(0, 0, 0),
  near: 46,
  mid: 100,
  grp: Array.from({ length: 12 }, () => new T.Vector3()),
  tick() {}
};
const FAN = {
  H: 2.3,
  names: ['fox', 'frog', 'robot', 'moth', 'human', 'plant', 'raccoon', 'alien'],
  // shoulder (x,y) and hand (x,y) of the unit-high master figures; the moth has wings instead of arms
  arm: {
    fox: [0.105, 0.5, 0.335, 0.335],
    frog: [0.135, 0.46, 0.32, 0.26],
    robot: [0.16, 0.39, 0.275, 0.19],
    human: [0.105, 0.655, 0.245, 0.36],
    plant: [0.21, 0.285, 0.418, 0.185],
    raccoon: [0.15, 0.445, 0.36, 0.325],
    alien: [0.115, 0.42, 0.28, 0.195]
  }
};
function fanAnim(m, card) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = WAVE;
    sh.uniforms.uG = { value: CROWD.grp };
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uT;uniform vec3 uG[12];attribute vec4 aF;attribute vec4 aB;attribute vec3 aP;varying float vRole;
vec3 fRot(vec3 v,vec3 ax,float a){float c=cos(a),s=sin(a);return v*c+cross(ax,v)*s+ax*dot(ax,v)*(1.-c);}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
{vRole=aF.w;float fx=max(1e-4,length(instanceMatrix[0].xyz)),ih=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453),fh=fract(aF.x*13.7+ih*5.3),f2=fract(fh*7.31),f3=fract(fh*3.17+.4);
 vec3 wb=(instanceMatrix*vec4(aB.xyz,1.)).xyz;float ex=0.;
 for(int k=0;k<12;k++){ex+=uG[k].z*(1.-smoothstep(30.,66.,distance(wb.xz,uG[k].xy)+(fh-.5)*18.));}
 ex=min(1.,ex)*(.72+.28*f3);
 int ty=int(aF.w+.5);float sw=sin(uT*(6.5+f2*3.)+fh*40.),idle=sin(uT*(1.1+f2)+fh*31.),hop=.12;
` +
          (card
            ? ` if(ty==0)hop=.8;else if(ty==3||f2>=.5)hop=.3;
 vec3 cd=cameraPosition-instanceMatrix[3].xyz;vec2 cl=normalize(vec2(dot(instanceMatrix[0].xyz,cd)/fx-aB.x*fx,dot(instanceMatrix[2].xyz,cd)-aB.z));
 transformed=aB.xyz+vec3(cl.y/fx,0.,-cl.x)*aP.x+vec3(0.,aP.y+ex*hop*max(0.,sw)+.02*idle,0.);
`
            : ` float side=sign(aF.y),wgt=abs(aF.y),up=0.,osc=0.,lean=0.,rest=.06,work=0.,look=0.;
 if(ty==0){up=2.05;osc=.16;hop=.8;}                                             // fox: jumps up, both arms high
 else if(ty==1){up=2.25;osc=.08;hop=.1;}                                        // frog: lifts the fan scarf over its head
 else if(ty==6){if(side>0.){up=2.1;osc=.4;rest=.8;}else{up=.5;osc=.1;}hop=.14;} // raccoon: waves the chequered flag
 else if(ty==3){lean=.2;hop=.32;}                                               // moth: flutters and leans forward
 else if(ty==8){if(side>0.){up=2.3;osc=.3;}else{up=.3;osc=.03;}hop=0.;lean=.05;}  // fox on the workshop gallery: lifts one hand and waves while riders pass
 else if(ty==9){up=.15;hop=0.;rest=.15;float wk=sin(uT*.9);if(side>0.)work=1.85+.2*sin(uT*7.3)*step(0.,wk);look=.14*(1.-smoothstep(-.7,-.15,wk));} // robot at the workbench: turns a screw, then bends over the gear
 else if(f2<.5){up=1.2;osc=.5;lean=.2;hop=.1;}else{up=1.95;osc=.2;lean=.05;hop=.3;} // robot, human, plant, alien: clap and lean, or arms up
 if(f3<.25&&ty!=1&&ty!=6&&side<0.)up*=.3;                                       // some cheer with one arm only
 float ang=(rest+.05*idle)*(1.-ex)+ex*(up+osc*sw);
 vec3 fw=vec3(sin(aB.w),0.,cos(aB.w)),rt=vec3(fw.z,0.,-fw.x);
 if(aF.z>1.5){float r=clamp(ang/2.25,0.,1.);transformed.y-=(1.-r)*aP.y;transformed+=fw*(1.-r)*aP.z;}   // the scarf travels with the hands
 else{if(wgt>0.)transformed=aP+fRot(transformed-aP,fw,side*ang*min(1.,wgt*1.5));
  if(work>0.&&wgt>0.)transformed=aP+fRot(transformed-aP,rt,-work*min(1.,wgt*1.5));
  if(aF.z>0.){transformed+=rt*sin(uT*(2.3+f2*2.)+fh*17.+position.y*2.)*(.03+.07*ex)*aF.z;if(ty==3)transformed+=fw*aF.z*sin(uT*10.+fh*10.)*.16*(.25+ex)*sign(dot(transformed-aB.xyz,rt));}}
 transformed=aB.xyz+fRot(transformed-aB.xyz,rt,ex*lean*(.7+.3*sw)+.025*idle+look);
 transformed.y+=ex*hop*max(0.,sw)+.02*idle;transformed.x=aB.x+(transformed.x-aB.x)/fx;
`) +
          ` if(fh<.07&&ty<8)transformed=aB.xyz;}`
      );
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRole;');
    // the workshop robot is copper: its pale shell takes the colour, eyes and dark parts stay
    if (!card)
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nif(vRole>8.5){float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.4,.16)*(.22+mx*.9),(1.-smoothstep(.18,.4,mx-mn))*smoothstep(.12,.3,mx));}'
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.2;'
        );
  };
  m.customProgramCacheKey = () => 'fan18' + (card ? 'c' : 'm');
  return m;
}
const FANM = fanAnim(
  new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0, envMapIntensity: 0.3 }),
  false
);
const FANC = fanAnim(new T.MeshBasicMaterial({ color: '#efe4d8', alphaTest: 0.5, side: T.DoubleSide }), true);
function fanTex(t) {
  t.flipY = false;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  t.needsUpdate = true;
  FANM.map = FANC.map = t;
  FANM.needsUpdate = FANC.needsUpdate = true;
}
// called once when fans.glb has arrived (before the start button is released): builds the double blocks and puts one on
// every piece
function fanBuild(scene) {
  const src = {};
  scene.traverse(o => {
    if (o.isMesh) {
      o.updateWorldMatrix(true, false);
      const g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      src[o.name] = g;
    }
  });
  const H = FAN.H;
  const R4 = (() => {
    let s = 977;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  })();
  const UW = 2048;
  const UH = 1536;
  const raw = (pos, uv, aw, idx) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('_aw', new T.Float32BufferAttribute(aw, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // props (unit space of the master figures): the raccoon's flag on its raised arm, the frog's scarf (modelled in the
  // raised pose)
  const flag = (() => {
    const A = FAN.arm.raccoon;
    const l = Math.hypot(A[2] - A[0], A[3] - A[1]);
    const dx = (A[2] - A[0]) / l;
    const dy = (A[3] - A[1]) / l;
    const px = -dy;
    const py = dx;
    const z = 0.07;
    const pos = [];
    const uv = [];
    const aw = [];
    const idx = [];
    const quad = (a, b, c, d, ua, ub, uc, ud, w) => {
      const n = pos.length / 3;
      for (const [p, u, k] of [
        [a, ua, 0],
        [b, ub, 1],
        [c, uc, 2],
        [d, ud, 3]
      ]) {
        pos.push(p[0], p[1], p[2]);
        uv.push(u[0], u[1]);
        aw.push(1, w[k], 0);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2);
    };
    const at = t => [A[2] + dx * t, A[3] + dy * t];
    const p0 = at(-0.04);
    const p1 = at(0.62);
    const wu = [(768 + 32) / UW, (1280 + 32) / UH];
    quad(
      [p0[0] - px * 0.013, p0[1] - py * 0.013, z],
      [p1[0] - px * 0.013, p1[1] - py * 0.013, z],
      [p1[0] + px * 0.013, p1[1] + py * 0.013, z],
      [p0[0] + px * 0.013, p0[1] + py * 0.013, z],
      wu,
      wu,
      wu,
      wu,
      [0, 0, 0, 0]
    );
    quad(
      [p0[0], p0[1], z - 0.013],
      [p1[0], p1[1], z - 0.013],
      [p1[0], p1[1], z + 0.013],
      [p0[0], p0[1], z + 0.013],
      wu,
      wu,
      wu,
      wu,
      [0, 0, 0, 0]
    );
    const a = at(0.28);
    const b = at(0.6);
    quad(
      [a[0], a[1], z],
      [b[0], b[1], z],
      [b[0] + px * 0.34, b[1] + py * 0.34, z],
      [a[0] + px * 0.34, a[1] + py * 0.34, z],
      [2 / UW, 1470 / UH],
      [254 / UW, 1470 / UH],
      [254 / UW, 1282 / UH],
      [2 / UW, 1282 / UH],
      [0, 0, 0.8, 0.8]
    );
    return raw(pos, uv, aw, idx);
  })();
  const scarf = (() => {
    const pts = [
      [-0.175, 0.73],
      [-0.3, 0.9]
    ];
    for (let k = 1; k < 8; k++) {
      const u = k / 8;
      pts.push([-0.3 + 0.6 * u, 0.9 + 0.19 * Math.sin(Math.PI * u)]);
    }
    pts.push([0.3, 0.9], [0.175, 0.73]);
    const pos = [];
    const uv = [];
    const aw = [];
    const idx = [];
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(n - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      const u = (258 + (k / (n - 1)) * 508) / UW;
      pos.push(
        pts[k][0] + nx * 0.055,
        pts[k][1] + ny * 0.055,
        0.06,
        pts[k][0] - nx * 0.055,
        pts[k][1] - ny * 0.055,
        0.06
      );
      uv.push(u, 1282 / UH, u, 1406 / UH);
      aw.push(1, 2, 0, 1, 2, 0);
      if (k) {
        const q = k * 2;
        idx.push(q - 2, q - 1, q, q, q - 1, q + 1, q - 2, q, q - 1, q, q + 1, q - 1);
      }
    }
    return raw(pos, uv, aw, idx);
  })();
  // one figure (or prop) in block space: scaled, turned, moved; per vertex aF (id, arm weight, second weight, type), aB
  // (foot point, yaw), aP (shoulder of its arm)
  const put = (g0, ty, x, y, z, yaw, sc, id, role) => {
    const A = FAN.arm[FAN.names[ty]];
    const k = H * sc;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const P = g0.attributes.position;
    const Nn = g0.attributes.normal;
    const U = g0.attributes.uv;
    const AW = g0.attributes._aw;
    const n = P.count;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const aF = new Float32Array(n * 4);
    const aB = new Float32Array(n * 4);
    const aP = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const px = P.getX(i) * k;
      const py = P.getY(i) * k;
      const pz = P.getZ(i) * k;
      const aw = A && AW ? AW.getX(i) : 0;
      const sec = AW ? AW.getY(i) : 0;
      const nx = Nn.getX(i);
      const nz = Nn.getZ(i);
      pos[i * 3] = x + px * c + pz * s;
      pos[i * 3 + 1] = y + py;
      pos[i * 3 + 2] = z - px * s + pz * c;
      nor[i * 3] = nx * c + nz * s;
      nor[i * 3 + 1] = Nn.getY(i);
      nor[i * 3 + 2] = -nx * s + nz * c;
      uv[i * 2] = U.getX(i);
      uv[i * 2 + 1] = U.getY(i);
      aF[i * 4] = id;
      aF[i * 4 + 1] = aw;
      aF[i * 4 + 2] = sec;
      aF[i * 4 + 3] = role === undefined ? ty : role;
      aB[i * 4] = x;
      aB[i * 4 + 1] = y;
      aB[i * 4 + 2] = z;
      aB[i * 4 + 3] = yaw;
      if (sec > 1.5) {
        aP[i * 3] = 0;
        aP[i * 3 + 1] = 0.55 * k;
        aP[i * 3 + 2] = 0.24 * k;
      } else if (aw) {
        const sx = Math.sign(aw) * A[0] * k;
        aP[i * 3] = x + sx * c;
        aP[i * 3 + 1] = y + A[1] * k;
        aP[i * 3 + 2] = z - sx * s;
      } else {
        aP[i * 3] = x;
        aP[i * 3 + 1] = y;
        aP[i * 3 + 2] = z;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('aF', new T.BufferAttribute(aF, 4));
    g.setAttribute('aB', new T.BufferAttribute(aB, 4));
    g.setAttribute('aP', new T.BufferAttribute(aP, 3));
    g.setIndex(Array.from(g0.index.array));
    return g;
  };
  const card = (ty, x, y, z, yaw, sc, id) => {
    const k = H * sc;
    const w = (1.04 * k) / 2;
    const y0 = -0.02 * k;
    const y1 = 1.02 * k;
    const u0 = (ty * 256 + 1.5) / UW;
    const u1 = (ty * 256 + 254.5) / UW;
    const v0 = 1025.5 / UH;
    const v1 = 1278.5 / UH;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([x, y, z, x, y, z, x, y, z, x, y, z], 3));
    g.setAttribute('normal', new T.Float32BufferAttribute([0, 0.6, -0.8, 0, 0.6, -0.8, 0, 0.6, -0.8, 0, 0.6, -0.8], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([u0, v1, u1, v1, u1, v0, u0, v0], 2));
    g.setAttribute('aF', new T.Float32BufferAttribute([id, 0, 0, ty, id, 0, 0, ty, id, 0, 0, ty, id, 0, 0, ty], 4));
    g.setAttribute('aB', new T.Float32BufferAttribute([x, y, z, yaw, x, y, z, yaw, x, y, z, yaw, x, y, z, yaw], 4));
    g.setAttribute('aP', new T.Float32BufferAttribute([-w, y0, 0, w, y0, 0, w, y1, 0, -w, y1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const FRONT = [
    [1, 0, 4, 6, 2, 7, 3, 0, 5, 1],
    [6, 2, 0, 5, 3, 1, 4, 7, 0, 6],
    [0, 7, 1, 3, 6, 2, 0, 5, 4, 1]
  ];
  const G = { near: [], mid: [], back: [], all: [] };
  const big = g => {
    g.computeBoundingSphere();
    g.boundingSphere.radius += 3.2;
    return g;
  };
  for (let a = 0; a < 3; a++) {
    const near = [];
    const mid = [];
    const back = [];
    const all = [];
    let prev = [];
    for (let r = 0; r < 4; r++) {
      const row = [];
      for (let q = 0; q < 10; q++) {
        let ty = FRONT[a][q];
        let n = 0;
        if (r)
          do {
            ty = (R4() * 8) | 0;
            n++;
          } while (n < 24 && (ty === row[q - 1] || ty === row[q - 2] || ty === prev[q]));
        row.push(ty);
        const x = (q < 5 ? -4.8 : 4.8) + ((q % 5) - 2) * 1.42 + (r % 2 ? 0.33 : -0.33) + (R4() - 0.5) * 0.24;
        const y = CROWD.Y0 + r * CROWD.RH;
        const z = r * CROWD.RD + 0.95 + (R4() - 0.5) * 0.3;
        const yaw = Math.PI + (R4() - 0.5) * 0.6;
        const sc = 0.9 + R4() * 0.2;
        const id = R4();
        const mesh = lod => {
          const g0 = src['fan_' + FAN.names[ty] + '_' + lod];
          if (!g0) return [];
          const o = [put(g0, ty, x, y, z, yaw, sc, id)];
          if (ty === 6) o.push(put(flag, ty, x, y, z, yaw, sc, id));
          if (ty === 1) o.push(put(scarf, ty, x, y, z, yaw, sc, id));
          return o;
        };
        near.push(...mesh(r ? 1 : 0));
        if (r < 2) mid.push(...mesh(1));
        else back.push(card(ty, x, y, z, yaw, sc, id));
        all.push(card(ty, x, y, z, yaw, sc, id));
      }
      prev = row;
    }
    G.near.push(big(mergeGeometries(near)));
    G.mid.push(big(mergeGeometries(mid)));
    G.back.push(big(mergeGeometries(back)));
    G.all.push(big(mergeGeometries(all)));
  }
  // meshes: one object per piece and detail level (only what is near gets drawn). Cards: ONE object per arrangement for
  // all stands; a piece that is not at that distance gets an empty matrix there, so the far crowd of the whole track
  // costs six draw calls
  const cnt = [0, 1, 2].map(a => CROWD.pieces.filter(p => p.a === a).length);
  const cards = g =>
    g.map((q, a) => {
      const o = new T.InstancedMesh(q, FANC, Math.max(1, cnt[a]));
      for (let k = 0; k < o.count; k++) o.setMatrixAt(k, CROWD.ZERO);
      o.castShadow = o.receiveShadow = false;
      o.frustumCulled = false;
      S.add(o);
      return o;
    });
  CROWD.back = cards(G.back);
  CROWD.far = cards(G.all);
  const slot = [0, 0, 0];
  for (const p of CROWD.pieces) {
    const mk = g => {
      const o = new T.InstancedMesh(g, FANM, 1);
      o.setMatrixAt(0, p.M);
      o.instanceMatrix.needsUpdate = true;
      o.castShadow = o.receiveShadow = false;
      o.computeBoundingSphere();
      o.visible = false;
      S.add(o);
      return o;
    };
    CROWD.chunks.push({
      x: p.x,
      z: p.z,
      l: -1,
      a: p.a,
      k: slot[p.a]++,
      M: p.M,
      near: mk(G.near[p.a]),
      mid: mk(G.mid[p.a])
    });
  }
  if (CROWD.shop) CROWD.shop({ src, put, raw, UW, UH });
} // v18: the robot and the fox of the workshop tunnel are two more figures of the same kind
CROWD.Y0 = 0.6;
CROWD.RH = 1.15;
CROWD.RD = 2.4;
// which detail each block of seats shows, and where the riders are (the figures cheer for them)
CROWD.tick = () => {
  const n2 = CROWD.near * CROWD.near;
  const m2 = CROWD.mid * CROWD.mid;
  for (const c of CROWD.chunks) {
    const d = (cam.position.x - c.x) ** 2 + (cam.position.z - c.z) ** 2;
    const l = d < n2 ? 0 : d < m2 ? 1 : 2;
    if (l !== c.l) {
      c.l = l;
      c.near.visible = l === 0;
      c.mid.visible = l === 1;
      const b = CROWD.back[c.a];
      const f = CROWD.far[c.a];
      b.setMatrixAt(c.k, l === 1 ? c.M : CROWD.ZERO);
      f.setMatrixAt(c.k, l === 2 ? c.M : CROWD.ZERO);
      b.instanceMatrix.needsUpdate = f.instanceMatrix.needsUpdate = true;
    }
  }
  for (let k = 0; k < 12; k++) {
    const r = racers[k];
    const g = CROWD.grp[k];
    if (r) g.set(r.x, r.z, r.me ? 0.8 : 0.42);
    else g.z = 0;
  }
};

// GoKarto: Home screen stage and podium
// The garage has its own scene and lights, so night or rain never dims the menu
const studio = new THREE.Scene(),
  show3d = new THREE.Group();
show3d.position.set(0, 220, 0);
studio.add(show3d);
studio.background = new THREE.Color(0x07050f);
const key = new THREE.DirectionalLight(0xffffff, 0.62),
  rim = new THREE.DirectionalLight(0xffffff, 0.55),
  fill = new THREE.DirectionalLight(0x9fb4ff, 0.22);
key.position.set(3, 6, 7);
rim.position.set(-6, 4, -5);
fill.position.set(-7, 2, 4);
studio.add(new THREE.HemisphereLight(0xe8e4ff, 0x2a2038, 0.62), key, rim, fill);
mesh(cy(3.4, 0.4, 40), 0x231b36, 0, -0.2, 0, show3d);
const halo = mesh(new THREE.TorusGeometry(3.4, 0.08, 6, 60), 0, 0, 0.05, 0, show3d);
halo.rotation.x = Math.PI / 2;
halo.material = new THREE.MeshBasicMaterial();
let hero,
  man,
  arm,
  lid,
  pop = 0;
const glowOf = t => {
  if (t === 0) return '#ff2b2b';
  const lum = h => {
      const n = parseInt(h, 16);
      return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
    },
    [, a, b] = TEAMS[t];
  return '#' + (lum(a) > 70 ? a : lum(b) > 70 ? b : '6b7cff');
};
const glowMats = [],
  glowMat = (o = {}) => {
    const m = basic(0xffffff, o);
    glowMats.push(m);
    return m;
  },
  walls = {};
const garage = new THREE.Group();
show3d.add(garage);
const wall = new THREE.Mesh(
  new THREE.CylinderGeometry(15, 15, 14, 64, 1, true, Math.PI - 1.7, 3.4),
  basic(0xffffff, { side: THREE.BackSide })
);
wall.position.y = 5;
garage.add(wall);
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(15, 64),
  basic(0xffffff, {
    transparent: true,
    map: canvasTex(512, 512, d => {
      const g = d.createRadialGradient(256, 256, 20, 256, 256, 256);
      g.addColorStop(0, '#3a3358');
      g.addColorStop(0.45, '#18122a');
      g.addColorStop(1, '#07050f');
      d.fillStyle = g;
      d.fillRect(0, 0, 512, 512);
      d.strokeStyle = 'rgba(255,255,255,.09)';
      d.lineWidth = 1.5;
      for (let r = 70; r < 256; r += 34) {
        d.beginPath();
        d.arc(256, 256, r, 0, 7);
        d.stroke();
      }
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI) / 18;
        d.beginPath();
        d.moveTo(256 + Math.cos(a) * 70, 256 + Math.sin(a) * 70);
        d.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256);
        d.stroke();
      }
    })
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.42;
garage.add(floor);
for (const [r, w, y] of [
  [3.75, 0.035, -0.38],
  [4.7, 0.025, -0.4],
  [14.7, 0.12, -0.35]
]) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 90), glowMat());
  m.rotation.x = Math.PI / 2;
  m.position.y = y;
  garage.add(m);
}
for (const a of [-1.25, -0.92, -0.62, 0.62, 0.92, 1.25]) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 9, 0.14),
    glowMat({ transparent: true, opacity: 0.9 })
  );
  m.position.set(Math.sin(a) * 14.6, 3.6, -Math.cos(a) * 14.6);
  garage.add(m);
}
const beams = [-5.5, 0, 5.5].map((x, i) => {
  const m = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 12, 32, 1, true),
    glowMat({
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  m.position.set(x, 5.4, -4 - (i % 2) * 2);
  garage.add(m);
  return m;
});
const sparkPos = new Float32Array(240 * 3);
for (let i = 0; i < 240; i++)
  sparkPos.set([Math.random() * 18 - 9, Math.random() * 8, Math.random() * 12 - 8], i * 3);
const sparkGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)),
  sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      size: 0.045,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
sparks.frustumCulled = false;
glowMats.push(sparks.material);
garage.add(sparks);
function wallTex(t, col) {
  return (
    walls[t] ||
    (walls[t] = canvasTex(2048, 576, d => {
      const W_ = 2048,
        g = d.createLinearGradient(0, 0, 0, 576);
      g.addColorStop(0, '#05030b');
      g.addColorStop(1, '#140f26');
      d.fillStyle = g;
      d.fillRect(0, 0, W_, 576);
      const r = d.createRadialGradient(1024, 400, 10, 1024, 400, 620);
      r.addColorStop(0, col + 'aa');
      r.addColorStop(0.45, col + '33');
      r.addColorStop(1, col + '00');
      d.fillStyle = r;
      d.fillRect(0, 0, W_, 576);
      for (let x = -200; x < W_ + 300; x += 96) {
        const near = 1 - Math.min(1, Math.abs(x - 1024) / 900);
        d.globalAlpha = 0.05 + near * 0.08;
        shape(
          d,
          [
            [x, 576],
            [x + 34, 576],
            [x + 250, 0],
            [x + 216, 0]
          ],
          col
        );
      }
      d.globalAlpha = 0.2;
      d.font = "italic 800 170px 'Barlow Condensed',sans-serif";
      d.textAlign = 'center';
      d.textBaseline = 'middle';
      d.fillStyle = '#fff';
      d.fillText(TEAMS[t][0].toUpperCase(), 1024, 345, 1150);
      d.globalAlpha = 1;
    }))
  );
}
function dress(t, col) {
  const tx = wallTex(t, col);
  tx.repeat.x = -1;
  tx.offset.x = 1;
  wall.material.map = tx;
  wall.material.needsUpdate = true;
  for (const m of glowMats) m.color.set(col);
  rim.color.set(col);
}
const plinth = new THREE.Group();
plinth.position.set(-1.85, 0, 2.3);
show3d.add(plinth);
mesh(cy(0.42, 0.5, 24), 0x3a2f55, 0, 0.25, 0, plinth);
function driver(t, num) {
  const [, , b, s, h] = TEAMS[t],
    n = x => parseInt(x, 16),
    g = new THREE.Group(),
    S_ = n(s),
    B_ = n(b),
    dk = 0x14141a;
  const L = [
    [torsoGeo(0.25, 0.37, 0.9, 0.4), S_, 0, 1.02, 0],
    [cy(0.265, 0.13, 16), dk, 0, 1.04, 0],
    [cy(0.11, 0.14, 12), dk, 0, 1.93, 0],
    [new THREE.TorusGeometry(0.12, 0.035, 8, 20), B_, 0, 1.91, 0, Math.PI / 2]
  ];
  L.push(
    ...limb([0.33, 1.78, 0], [0.47, 1.42, 0.03], 0.12, 0.095, S_),
    ...limb([0.47, 1.42, 0.03], [0.52, 1.03, 0.1], 0.095, 0.07, S_),
    ...limb([0.522, 1.02, 0.1], [0.53, 0.93, 0.12], 0.082, 0.075, dk),
    [sp(0.12), B_, 0.33, 1.79, 0],
    [sp(0.12), B_, -0.33, 1.79, 0]
  );
  for (const q of [-1, 1])
    L.push(
      ...limb([q * 0.15, 1.02, 0], [q * 0.19, 0.6, 0.02], 0.155, 0.11, S_),
      ...limb([q * 0.19, 0.6, 0.02], [q * 0.21, 0.17, 0], 0.11, 0.08, S_),
      ...limb([q * 0.21, 0.2, 0], [q * 0.215, 0.1, 0.02], 0.095, 0.1, dk),
      [bx(0.2, 0.13, 0.38), dk, q * 0.215, 0.08, 0.1],
      [bx(0.21, 0.04, 0.39), B_, q * 0.215, 0.02, 0.1]
    );
  g.add(bake(L), helmet(t, num, 0, 2.25, 0), suitDecals(t));
  const arm = new THREE.Group();
  arm.position.set(-0.33, 1.78, 0);
  arm.add(
    bake([
      ...limb([0, 0, 0], [-0.27, 0.29, 0.02], 0.12, 0.095, S_),
      ...limb([-0.27, 0.29, 0.02], [-0.38, 0.68, 0.06], 0.095, 0.07, S_),
      ...limb([-0.385, 0.7, 0.06], [-0.4, 0.8, 0.07], 0.085, 0.09, dk)
    ])
  );
  g.add(arm);
  return { g, arm };
}
let podiumOn = false,
  pod,
  winners = [],
  podAge = 0,
  spotWas = 0,
  podFx = null;
// studio reflections, so that the metal of a trophy looks like metal
let envCube = null;
function trophyEnv() {
  if (envCube) return envCube;
  const face = n => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const d = c.getContext('2d');
    const g = d.createLinearGradient(0, 0, 0, 128);
    if (n === 2) {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#cfd6e6');
    } else if (n === 3) {
      g.addColorStop(0, '#3a2c2c');
      g.addColorStop(1, '#140f16');
    } else {
      g.addColorStop(0, '#e8ecf6');
      g.addColorStop(0.42, '#8b86a4');
      g.addColorStop(0.5, '#241c30');
      g.addColorStop(0.68, '#6a4a50');
      g.addColorStop(1, '#d8b4a0');
    }
    d.fillStyle = g;
    d.fillRect(0, 0, 128, 128);
    d.fillStyle = '#ffffff';
    if (n !== 3) {
      d.fillRect(14 + n * 7, 8, 13, 104);
      d.fillRect(80 - n * 5, 18, 26, 70);
      d.fillStyle = '#14101c';
      d.fillRect(48 + n * 3, 0, 12, 128);
      d.fillRect(114, 0, 8, 128);
    }
    return c;
  };
  envCube = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(face));
  envCube.needsUpdate = true;
  return envCube;
}
const metal = tone =>
  new THREE.MeshPhongMaterial({
    color: tone,
    envMap: trophyEnv(),
    reflectivity: 0.92,
    shininess: 160,
    specular: 0xffffff,
    emissive: new THREE.Color(tone).multiplyScalar(0.14),
    side: THREE.DoubleSide
  });
// three different cups, turned on a lathe like the real thing
function trophy(rank, name) {
  const g = new THREE.Group(),
    m = metal([0xffd06a, 0xe6ecf5, 0xe09a62][rank]),
    dark = new THREE.MeshPhongMaterial({ color: 0x14101a, shininess: 120, specular: 0x8888aa });
  const add = (geo, mat, y = 0) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.y = y;
      g.add(o);
      return o;
    },
    lathe = pts =>
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(p[0], p[1])),
        40
      );
  add(new THREE.CylinderGeometry(0.24, 0.27, 0.16, 32), dark, 0.08);
  add(new THREE.CylinderGeometry(0.247, 0.262, 0.055, 32), m, 0.09);
  add(new THREE.CylinderGeometry(0.2, 0.23, 0.04, 32), m, 0.18);
  const tube = (pts, r, side) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new V(p[0] * side, p[1], p[2] || 0)));
    add(new THREE.TubeGeometry(c, 40, r, 10, false), m);
  };
  if (rank === 0) {
    add(
      lathe([
        [0.19, 0.2],
        [0.09, 0.24],
        [0.045, 0.32],
        [0.04, 0.44],
        [0.085, 0.47],
        [0.04, 0.5],
        [0.07, 0.55],
        [0.2, 0.62],
        [0.29, 0.76],
        [0.32, 0.92],
        [0.33, 1.04],
        [0.36, 1.08],
        [0.33, 1.085],
        [0.3, 1.0],
        [0.27, 0.82],
        [0.16, 0.66],
        [0.01, 0.62]
      ]),
      m
    );
    for (const s of [-1, 1]) {
      tube(
        [
          [0.29, 0.99],
          [0.46, 1.07],
          [0.55, 0.93],
          [0.45, 0.74],
          [0.25, 0.66],
          [0.21, 0.7]
        ],
        0.028,
        s
      );
      add(new THREE.SphereGeometry(0.045, 12, 8), m, 1.06).position.x = s * 0.45;
    }
    add(new THREE.TorusGeometry(0.335, 0.022, 10, 40), m, 1.05).rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(0.285, 0.012, 8, 40), m, 0.8).rotation.x = Math.PI / 2;
    add(
      lathe([
        [0.3, 1.09],
        [0.24, 1.14],
        [0.1, 1.19],
        [0.035, 1.21],
        [0.03, 1.25],
        [0.001, 1.25]
      ]),
      m
    );
    add(new THREE.SphereGeometry(0.065, 16, 12), m, 1.3);
    add(new THREE.ConeGeometry(0.03, 0.12, 10), m, 1.41);
  } else if (rank === 1) {
    add(
      lathe([
        [0.19, 0.2],
        [0.07, 0.25],
        [0.038, 0.4],
        [0.05, 0.62],
        [0.09, 0.66],
        [0.05, 0.7],
        [0.13, 0.78],
        [0.2, 0.92],
        [0.23, 1.1],
        [0.27, 1.24],
        [0.245, 1.245],
        [0.2, 1.1],
        [0.16, 0.94],
        [0.08, 0.8],
        [0.01, 0.76]
      ]),
      m
    );
    for (const s of [-1, 1])
      tube(
        [
          [0.1, 0.68],
          [0.31, 0.78],
          [0.34, 0.98],
          [0.24, 1.12],
          [0.27, 1.2]
        ],
        0.022,
        s
      );
    for (const y of [0.93, 1.02, 1.11])
      add(
        new THREE.TorusGeometry(y === 0.93 ? 0.205 : y === 1.02 ? 0.222 : 0.233, 0.009, 8, 40),
        m,
        y
      ).rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(0.262, 0.018, 10, 40), m, 1.24).rotation.x = Math.PI / 2;
  } else {
    add(
      lathe([
        [0.2, 0.2],
        [0.1, 0.26],
        [0.06, 0.34],
        [0.1, 0.4],
        [0.24, 0.5],
        [0.33, 0.64],
        [0.31, 0.82],
        [0.22, 0.92],
        [0.25, 0.98],
        [0.23, 0.99],
        [0.19, 0.93],
        [0.27, 0.8],
        [0.29, 0.65],
        [0.2, 0.52],
        [0.01, 0.45]
      ]),
      m
    );
    for (const s of [-1, 1])
      tube(
        [
          [0.23, 0.93],
          [0.41, 0.9],
          [0.46, 0.72],
          [0.32, 0.58]
        ],
        0.03,
        s
      );
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        o = add(new THREE.SphereGeometry(0.022, 8, 6), m, 0.73);
      o.position.x = Math.cos(a) * 0.325;
      o.position.z = Math.sin(a) * 0.325;
    }
    add(new THREE.TorusGeometry(0.24, 0.016, 10, 40), m, 0.985).rotation.x = Math.PI / 2;
  }
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.09),
    basic(0xffffff, {
      map: canvasTex(200, 60, d => {
        d.fillStyle = ['#8a6414', '#5c6675', '#7a431c'][rank];
        d.fillRect(0, 0, 200, 60);
        d.fillStyle = '#fff';
        d.font = "italic 800 40px 'Barlow Condensed',sans-serif";
        d.textAlign = 'center';
        d.textBaseline = 'middle';
        d.fillText(['1ST', '2ND', '3RD'][rank] + '  ' + name.toUpperCase().slice(0, 8), 100, 32, 190);
      })
    })
  );
  tag.position.set(0, 0.09, 0.268);
  g.add(tag);
  return g;
}
// a driver with two arms that move, for celebrating
function champion(t, num) {
  const [, , b, s] = TEAMS[t],
    n = x => parseInt(x, 16),
    g = new THREE.Group(),
    S_ = n(s),
    B_ = n(b),
    dk = 0x14141a;
  const L = [
    [torsoGeo(0.25, 0.37, 0.9, 0.4), S_, 0, 1.02, 0],
    [cy(0.265, 0.13, 16), dk, 0, 1.04, 0],
    [cy(0.11, 0.14, 12), dk, 0, 1.93, 0],
    [new THREE.TorusGeometry(0.12, 0.035, 8, 20), B_, 0, 1.91, 0, Math.PI / 2],
    [sp(0.12), B_, 0.33, 1.79, 0],
    [sp(0.12), B_, -0.33, 1.79, 0]
  ];
  for (const q of [-1, 1])
    L.push(
      ...limb([q * 0.15, 1.02, 0], [q * 0.19, 0.6, 0.02], 0.155, 0.11, S_),
      ...limb([q * 0.19, 0.6, 0.02], [q * 0.21, 0.17, 0], 0.11, 0.08, S_),
      ...limb([q * 0.21, 0.2, 0], [q * 0.215, 0.1, 0.02], 0.095, 0.1, dk),
      [bx(0.2, 0.13, 0.38), dk, q * 0.215, 0.08, 0.1],
      [bx(0.21, 0.04, 0.39), B_, q * 0.215, 0.02, 0.1]
    );
  g.add(bake(L), helmet(t, num, 0, 2.25, 0), suitDecals(t));
  const arms = [-1, 1].map(q => {
    const a = new THREE.Group();
    a.position.set(q * 0.33, 1.78, 0);
    a.add(
      bake([
        ...limb([0, 0, 0], [q * 0.03, -0.39, 0], 0.12, 0.095, S_),
        ...limb([q * 0.03, -0.39, 0], [q * 0.01, -0.74, 0.05], 0.095, 0.07, S_),
        ...limb([q * 0.01, -0.75, 0.05], [q * 0.01, -0.85, 0.06], 0.085, 0.09, dk)
      ])
    );
    const hand = new THREE.Group();
    hand.position.set(q * 0.01, -0.84, 0.07);
    a.add(hand);
    a.userData.hand = hand;
    g.add(a);
    return a;
  });
  return { g, arms };
}
function bottle() {
  const g = new THREE.Group(),
    m = new THREE.MeshPhongMaterial({
      color: 0x14532d,
      shininess: 140,
      specular: 0xbbffcc,
      envMap: trophyEnv(),
      reflectivity: 0.25,
      combine: THREE.AddOperation
    });
  const o = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.1, 0],
        [0.105, 0.3],
        [0.075, 0.4],
        [0.035, 0.48],
        [0.033, 0.6]
      ].map(p => new THREE.Vector2(p[0], p[1])),
      20
    ),
    m
  );
  o.position.y = -0.2;
  g.add(o);
  const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.12, 16), metal(0xffd06a));
  foil.position.y = 0.34;
  g.add(foil);
  const lab = new THREE.Mesh(
    new THREE.CylinderGeometry(0.108, 0.108, 0.13, 20, 1, true),
    basic(0xf4ead2, { side: THREE.DoubleSide })
  );
  lab.position.y = -0.04;
  g.add(lab);
  return g;
}
// the sponsor wall behind the podium
function podiumWall(col) {
  return canvasTex(2048, 576, d => {
    const g = d.createLinearGradient(0, 0, 0, 576);
    g.addColorStop(0, '#05040c');
    g.addColorStop(1, '#141030');
    d.fillStyle = g;
    d.fillRect(0, 0, 2048, 576);
    const all = SPONSORS.flat();
    d.globalAlpha = 0.5;
    for (let row = 0; row < 5; row++)
      for (let c = 0; c < 10; c++)
        sticker(
          d,
          c * 220 + (row % 2) * 110 - 60,
          150 + row * 84,
          150,
          42,
          all[(row * 7 + c * 3) % all.length]
        );
    d.globalAlpha = 1;
    const shade = d.createLinearGradient(0, 120, 0, 576);
    shade.addColorStop(0, '#0a0818ee');
    shade.addColorStop(0.4, '#0a081855');
    shade.addColorStop(1, '#05040ccc');
    d.fillStyle = shade;
    d.fillRect(0, 120, 2048, 456);
    const r = d.createRadialGradient(1024, 330, 20, 1024, 330, 560);
    r.addColorStop(0, col + '88');
    r.addColorStop(1, col + '00');
    d.fillStyle = r;
    d.fillRect(0, 0, 2048, 576);
  });
}
function podium(top) {
  if (pod) {
    studio.remove(pod);
    pod = null;
    podFx = null;
  }
  const dressing = on => show3d.children.forEach(c => (c.visible = on || c === garage));
  if (!top) {
    if (podiumOn) {
      spot.intensity = spotWas;
      floor.visible = true;
    }
    podiumOn = false;
    dressing(true);
    return;
  }
  podiumOn = true;
  podAge = 0;
  dressing(false);
  spotWas = spot.intensity;
  pod = new THREE.Group();
  pod.position.set(0, 220, 0);
  studio.add(pod);
  winners = [];
  dress(top[0].team, glowOf(top[0].team));
  const tx = podiumWall(glowOf(top[0].team));
  tx.repeat.x = -1;
  tx.offset.x = 1;
  wall.material.map = tx;
  wall.material.needsUpdate = true;
  const glow = (c, o) =>
    new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: o,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
  // sunburst turning behind the champion
  const burst = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), glow(0xffd27a, 0.5));
  burst.material.map = canvasTex(512, 512, d => {
    d.clearRect(0, 0, 512, 512);
    d.translate(256, 256);
    for (let i = 0; i < 20; i++) {
      d.rotate(Math.PI / 10);
      const g = d.createLinearGradient(0, 0, 250, 0);
      g.addColorStop(0, 'rgba(255,255,255,.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      d.fillStyle = g;
      d.beginPath();
      d.moveTo(0, 0);
      d.lineTo(250, -17);
      d.lineTo(250, 17);
      d.fill();
    }
  });
  burst.position.set(0, 3.9, -2.6);
  pod.add(burst);
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.8, 0.3, 64),
    new THREE.MeshPhongMaterial({
      color: 0x171127,
      shininess: 120,
      specular: 0x6a5a90,
      envMap: trophyEnv(),
      reflectivity: 0.12,
      combine: THREE.AddOperation
    })
  );
  deck.position.y = -0.17;
  pod.add(deck);
  for (const [r, c] of [
    [5.62, 0xf2c14e],
    [4.7, 0xffffff]
  ]) {
    const o = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.045, 8, 90),
      new THREE.MeshBasicMaterial({ color: c })
    );
    o.rotation.x = Math.PI / 2;
    o.position.y = 0.0;
    pod.add(o);
  }
  const spec = [
    [0, 1.5, 0xf2c14e, '#f2c14e'],
    [-2.75, 1.15, 0xcfd5e2, '#cfd5e2'],
    [2.75, 0.75, 0xd8925a, '#d8925a']
  ];
  top.forEach((k, i) => {
    const [x, h, medal, css] = spec[i],
      name = k.isMe ? cfg.name : k.name;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, h, 2),
      new THREE.MeshPhongMaterial({
        color: 0x1c1538,
        shininess: 110,
        specular: 0x8878b0,
        envMap: trophyEnv(),
        reflectivity: 0.1,
        combine: THREE.AddOperation
      })
    );
    block.position.set(x, h / 2, 0);
    pod.add(block);
    for (const [w, t, y] of [
      [2.62, 0.11, h - 0.02],
      [2.56, 0.06, 0.06]
    ]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(w, t, 2.1), metal(medal));
      e.position.set(x, y, 0);
      pod.add(e);
    }
    for (const s of [-1, 1]) {
      const led = box(0.04, h - 0.2, 0.04, 0, x + s * 1.23, h / 2, 1.02, pod);
      led.material = new THREE.MeshBasicMaterial({ color: medal });
    }
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, h - 0.16),
      basic(0xffffff, {
        transparent: true,
        map: canvasTex(460, Math.round((h - 0.16) * 200), d => {
          const H = Math.round((h - 0.16) * 200);
          d.textAlign = 'center';
          d.textBaseline = 'middle';
          d.font = `italic 800 ${Math.min(H * 0.68, 210)}px 'Barlow Condensed',sans-serif`;
          const g = d.createLinearGradient(0, 0, 0, H);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.45, css);
          g.addColorStop(1, '#6a5030');
          d.fillStyle = g;
          d.fillText(i + 1, 230, H * 0.4);
          d.fillStyle = '#ffffff';
          d.font = `italic 800 ${Math.min(46, H * 0.18)}px 'Barlow Condensed',sans-serif`;
          d.fillText(name.toUpperCase(), 230, H * 0.86, 420);
        })
      })
    );
    face.position.set(x, h / 2, 1.015);
    pod.add(face);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 32, 1, true), glow(medal, 0.07));
    beam.position.set(x, h + 4.5, -0.3);
    pod.add(beam);
    const d = champion(k.team, i === 0 && k.isMe ? cfg.num : ((k.team * 7 + 11) % 90) + 1);
    d.g.position.set(x, h, 0);
    pod.add(d.g);
    const cup = trophy(i, name);
    d.g.add(cup);
    const fizz = bottle();
    pod.add(fizz);
    fizz.visible = false;
    winners.push({ g: d.g, arms: d.arms, cup, fizz, h, i, x, pose: '' });
  });
  // confetti: thousands of little foil strips that tumble as they fall
  const n = 520,
    conf = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.09, 0.2),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      n
    ),
    bits = [],
    inks = [0xffd06a, 0xffe9a8, 0xe6ecf5, 0xff4b5c, 0x3fa9ff, 0x35d07f, 0xff6fc4];
  for (let i = 0; i < n; i++) {
    bits.push({
      x: Math.random() * 18 - 9,
      y: Math.random() * 11,
      z: Math.random() * 7 - 3.2,
      v: 0.8 + Math.random() * 1.4,
      a: Math.random() * 6.3,
      b: Math.random() * 6.3,
      s: 2 + Math.random() * 6
    });
    conf.setColorAt(i, new THREE.Color(inks[i % (i % 3 ? 7 : 3)]));
  }
  conf.frustumCulled = false;
  pod.add(conf);
  const points = (count, size, opacity) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3).fill(-99), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const p = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size,
        map: dot(),
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    p.frustumCulled = false;
    pod.add(p);
    return p;
  };
  podFx = {
    burst,
    conf,
    bits,
    spray: points(700, 0.13, 0.85),
    drops: [],
    next: 0,
    fire: points(600, 0.17, 1),
    sparks: [],
    shot: 0,
    boom: 0.3
  };
}
const easeTo = (o, x, z, dt) => {
  const f = Math.min(1, dt * 7);
  o.rotation.x += (x - o.rotation.x) * f;
  o.rotation.z += (z - o.rotation.z) * f;
};
function podiumStage(t, dt) {
  podAge += dt;
  const fx = podFx;
  if (!fx) return;
  const beat = Math.floor(podAge / 4.2) % 3;
  for (const w of winners) {
    const rise = Math.min(1, Math.max(0, podAge * 1.6 - (2 - w.i) * 0.6)),
      [left, right] = w.arms;
    w.g.visible = rise > 0;
    // each step on the podium has its own routine, and they change every few seconds
    const pose =
      podAge < 2.2
        ? 'lift'
        : [
            ['lift', 'chest', 'lift'],
            ['spray', 'lift', 'wave'],
            ['wave', 'spray', 'lift']
          ][w.i][beat];
    let hop = 0,
      turn = Math.sin(t * 1.1 + w.i * 2) * 0.14;
    w.fizz.visible = false;
    w.cup.visible = true;
    if (pose === 'lift') {
      easeTo(left, -0.12, -2.93, dt);
      easeTo(right, -0.12, 2.93, dt);
      w.cup.position.set(0, 2.66 + Math.sin(t * 5 + w.i) * 0.035, 0.12);
      w.cup.rotation.set(0, Math.sin(t * 1.7 + w.i) * 0.5, 0);
      w.cup.scale.setScalar(1.22);
      hop = Math.abs(Math.sin(t * 4.2 + w.i)) * (w.i ? 0.1 : 0.24);
    } else if (pose === 'chest') {
      easeTo(left, -1.05, 0.42, dt);
      easeTo(right, -1.05, -0.42, dt);
      w.cup.position.set(0, 1.28, 0.62);
      w.cup.rotation.set(0.04, Math.sin(t * 1.4) * 0.35, 0);
      w.cup.scale.setScalar(1.15);
      hop = Math.abs(Math.sin(t * 2.4)) * 0.05;
    } else if (pose === 'wave') {
      easeTo(left, 0, -2.45 + Math.sin(t * 9 + w.i) * 0.35, dt);
      easeTo(right, -0.75, -0.12, dt);
      w.cup.position.set(0.46, 0.95, 0.55);
      w.cup.rotation.set(0, t * 0.8, 0);
      w.cup.scale.setScalar(1);
      hop = Math.max(0, Math.sin(t * 5 + w.i)) * 0.14;
    } else {
      const side = w.x > 0 ? -1 : w.x < 0 ? 1 : beat % 2 ? 1 : -1,
        up = side > 0 ? right : left,
        down = side > 0 ? left : right;
      easeTo(up, -1.25, side * 0.55 + Math.sin(t * 13) * 0.12, dt);
      easeTo(down, -0.35, -side * 0.15, dt);
      w.cup.position.set(-side * 0.92, 0, 0.6);
      w.cup.rotation.set(0, t * 0.6, 0);
      w.cup.scale.setScalar(1.05);
      turn = side * 0.35;
      w.fizz.visible = rise === 1;
      w.g.updateMatrixWorld();
      const hand = up.userData.hand.getWorldPosition(new V()).sub(pod.position);
      w.fizz.position.copy(hand);
      const aim = new V(side * 0.75, 0.66 + Math.sin(t * 3) * 0.12, 0.14).normalize();
      w.fizz.quaternion.setFromUnitVectors(new V(0, 1, 0), aim);
      if (rise === 1)
        for (let n = 0; n < Math.round(dt * 420); n++) {
          const tip = hand.clone().addScaledVector(aim, 0.42),
            v = aim.clone().multiplyScalar(3.4 + Math.random() * 2.4);
          v.x += (Math.random() - 0.5) * 1.1;
          v.y += (Math.random() - 0.5) * 1.1;
          v.z += (Math.random() - 0.5) * 1.1;
          fx.drops[fx.next++ % 700] = { p: tip, v, life: 0.9 };
        }
    }
    w.g.position.y = w.h + (1 - rise) ** 3 * 3 + (rise === 1 ? hop : 0);
    w.g.rotation.y = turn;
  }
  const sa = fx.spray.geometry.attributes;
  for (let i = 0; i < 700; i++) {
    const d = fx.drops[i];
    if (!d || d.life <= 0) {
      sa.position.setXYZ(i, 0, -99, 0);
      continue;
    }
    d.life -= dt;
    d.v.y -= 6.5 * dt;
    d.p.addScaledVector(d.v, dt);
    const a = Math.min(1, d.life * 1.6);
    sa.position.setXYZ(i, d.p.x, d.p.y, d.p.z);
    sa.color.setXYZ(i, a, a * 0.95, a * 0.72);
  }
  sa.position.needsUpdate = sa.color.needsUpdate = true;
  // fireworks over the wall
  if ((fx.boom -= dt) < 0) {
    fx.boom = 0.55 + Math.random() * 0.6;
    const c = new THREE.Color([0xffd06a, 0xff4b6e, 0x59c7ff, 0x6dff9e, 0xd58bff][(Math.random() * 5) | 0]),
      o = new V((Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 4), 4.6 + Math.random() * 2.2, -2.5);
    for (let n = 0; n < 85; n++) {
      const v = new V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(2 + Math.random() * 1.1);
      fx.sparks[fx.shot++ % 600] = { p: o.clone(), v, c, life: 1.25 };
    }
  }
  const fa = fx.fire.geometry.attributes;
  for (let i = 0; i < 600; i++) {
    const s = fx.sparks[i];
    if (!s || s.life <= 0) {
      fa.position.setXYZ(i, 0, -99, 0);
      continue;
    }
    s.life -= dt;
    s.v.multiplyScalar(Math.exp(-1.4 * dt));
    s.v.y -= 1.3 * dt;
    s.p.addScaledVector(s.v, dt);
    const a = Math.min(1, s.life);
    fa.position.setXYZ(i, s.p.x, s.p.y, s.p.z);
    fa.color.setXYZ(i, s.c.r * a, s.c.g * a, s.c.b * a);
  }
  fa.position.needsUpdate = fa.color.needsUpdate = true;
  const o = new THREE.Object3D();
  fx.bits.forEach((b, i) => {
    b.y -= b.v * dt;
    if (b.y < 0) b.y += 11;
    b.a += b.s * dt;
    b.b += b.s * 0.6 * dt;
    o.position.set(b.x + Math.sin(b.a * 0.5) * 0.25, b.y, b.z);
    o.rotation.set(b.a, b.b, b.a * 0.3);
    o.updateMatrix();
    fx.conf.setMatrixAt(i, o.matrix);
  });
  fx.conf.instanceMatrix.needsUpdate = true;
  fx.burst.rotation.z = t * 0.12;
  floor.visible = false;
  beams.forEach((m, i) => (m.rotation.z = Math.sin(t * 0.5 + i * 2) * 0.22));
  const w = innerWidth,
    h = innerHeight,
    small = h < 600;
  cam.setViewOffset(w, h, w * 0.17, h * (small ? 0.02 : 0.015), w, h);
  const push = Math.max(0, 1 - podAge / 2.6) ** 2;
  cam.position.set(Math.sin(t * 0.28) * 1.6, 223.7 + push * 1.5, (small ? 12.8 : 11.9) + push * 5);
  cam.lookAt(0, small ? 222.8 : 223.1, 0);
  cam.fov = w / h < 1.9 ? 50 : 45;
}
function show(t) {
  const [name, a, b, s, h] = TEAMS[t],
    n = x => parseInt(x, 16);
  if (hero) show3d.remove(hero, man);
  hero = kart(t, cfg.num);
  show3d.add(hero);
  hero.position.x = 0.6;
  man = new THREE.Group();
  show3d.add(man);
  man.position.set(-1.7, 0, 0.3);
  if (lid) plinth.remove(lid);
  lid = helmet(t, cfg.num, 0, 1.0, 0, 0.62);
  plinth.add(lid);
  const d = driver(t, cfg.num);
  man.add(d.g);
  arm = d.arm;
  halo.material.color.set(glowOf(t));
  pop = 0;
  const col = glowOf(t);
  dress(t, col);
  const c = $('card');
  if (c)
    c.innerHTML = `<div class="head"><span><b>${name.replace(' ', '<br>')}</b></span><i class="tl tl${t}"></i></div><div class="num">${cfg.num}<small>DRIVER</small></div><div class="spon">${SPONSORS[t].map(p => `<img alt="${p.name}" src="${brandURL(p)}">`).join('')}</div>`;
  const m = $('menu');
  if (m.style.setProperty) m.style.setProperty('--c', col);
}
function stage(t, dt) {
  pop = Math.min(1, pop + dt * 1.4);
  const e = (1 - pop) ** 3;
  hero.rotation.y = t * 0.5 + e * 7;
  hero.position.y = e * 3;
  man.position.y = e * 5;
  man.rotation.y = Math.sin(t * 0.8) * 0.25;
  if (lid) {
    lid.rotation.y = Math.sin(t * 0.7) * 1.5;
    lid.position.y = 1 + e * 4;
  }
  arm.rotation.z = Math.sin(t * 5) * 0.25;
  const w = innerWidth,
    h = innerHeight,
    g = $('menu').className === 'gridpage',
    small = h < 600;
  cam.setViewOffset(w, h, -w * (g ? 0.3 : small ? 0.19 : 0.13), h * (g ? 0.02 : small ? 0.015 : 0.075), w, h);
  cam.position.set(Math.sin(t * 0.3) * 1.3, 223, g ? 8.6 : small ? 9.2 : 8.4);
  cam.lookAt(0, 221, 0);
  cam.fov = w / h < 1.6 ? 54 : 44;
  const sp = sparkGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    let y = sp.getY(i) + dt * (0.18 + (i % 5) * 0.05);
    if (y > 8) y -= 8;
    sp.setY(i, y);
  }
  sp.needsUpdate = true;
  beams.forEach((m, i) => (m.rotation.z = Math.sin(t * 0.5 + i * 2) * 0.22));
}

// GoKarto: Kart, helmet, driver and wheel shapes
const paint = new THREE.MeshLambertMaterial({ vertexColors: true }),
  UP = new V(0, 1, 0);
function bake(list) {
  const p = [],
    n = [],
    c = [];
  for (const [geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new V(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new V(1, 1, 1)
      )
    );
    const k = new THREE.Color(col);
    p.push(...g.attributes.position.array);
    n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
  }
  const g = new THREE.BufferGeometry();
  [
    ['position', p],
    ['normal', n],
    ['color', c]
  ].forEach(([a, v]) => g.setAttribute(a, new THREE.Float32BufferAttribute(v, 3)));
  return new THREE.Mesh(g, paint);
}
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cy = (r, h, s = 14) => new THREE.CylinderGeometry(r, r, h, s),
  sp = r => new THREE.SphereGeometry(r, 16, 12);
function rod(a, b, r, col) {
  const A = new V(...a),
    d = new V(...b).sub(A),
    g = cy(r, d.length(), 7);
  g.applyMatrix4(
    new THREE.Matrix4().makeRotationFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
    )
  );
  A.addScaledVector(d, 0.5);
  return [g, col, A.x, A.y, A.z];
}
// Full-face helmet: a shaped shell painted per team, with visor, sun strip, pivots, vents, rim and rear spoiler
function lidShape(v) {
  let { x, y, z } = v;
  const r = Math.hypot(x, z);
  if (y < -0.2 && r > 1e-4) {
    const k = Math.min(0.7, (-y - 0.2) / 0.6),
      f = (r + (0.92 - r) * k) / r;
    x *= f;
    z *= f;
  }
  return v.set(
    x * 0.93,
    Math.max(-0.78, y * 0.98),
    z * 1.1 + (z > 0 ? 0.13 * z * Math.min(1, Math.max(0, -y) * 1.6) : 0)
  );
}
function lidGeo(k, phi0, phiLen, th0, thLen, taper) {
  const g = new THREE.SphereGeometry(1, taper ? 36 : 48, taper ? 10 : 32, phi0, phiLen, th0, thLen),
    p = g.attributes.position;
  if (p && p.count) {
    const v = new V(),
      mid = Math.cos(1.5);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      if (taper) {
        const d = Math.min(1, Math.abs(Math.atan2(v.x, v.z)) / 1.3),
          r = Math.hypot(v.x, v.z),
          y = mid + (v.y - mid) * (1 - 0.45 * d ** 4),
          f = Math.sqrt(1 - y * y) / (r || 1);
        v.set(v.x * f, y, v.z * f);
      }
      lidShape(v).multiplyScalar(k);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    if (!taper) {
      const n = g.attributes.normal;
      for (let row = 0; row <= 32; row++) {
        const a = row * 49,
          b = a + 48,
          m = new V().fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize();
        n.setXYZ(a, m.x, m.y, m.z);
        n.setXYZ(b, m.x, m.y, m.z);
      }
    }
  }
  return g;
}
let lidParts;
function lidKit() {
  if (lidParts) return lidParts;
  const front = Math.PI / 2,
    at_ = (a, y, k) =>
      lidShape(
        new V(Math.sin(a) * Math.sqrt(1 - y * y), y, Math.cos(a) * Math.sqrt(1 - y * y))
      ).multiplyScalar(k);
  const trim = [
    [
      new THREE.TorusGeometry(0.8, 0.055, 6, 36).rotateX(Math.PI / 2).scale(0.97, 1, 1.19),
      0x1b1c22,
      0,
      -0.755,
      0.05
    ],
    [bx(0.2, 0.05, 0.04), 0x07070a, 0, -0.33, at_(0, -0.33, 1).z - 0.005],
    [bx(0.16, 0.06, 0.34), 0x1b1c22, 0, 0.97, 0.12]
  ];
  for (const q of [-1, 1]) {
    const c = at_(q * 1.27, 0.07, 1.02);
    trim.push(
      [cy(0.17, 0.08, 16), 0x14151b, c.x, c.y, c.z, 0, q * 1.27, Math.PI / 2],
      [cy(0.075, 0.12, 6), 0xaeb4be, c.x, c.y, c.z, 0, q * 1.27, Math.PI / 2]
    );
  }
  return (lidParts = {
    shell: lidGeo(1, 0, Math.PI * 2, 0, Math.PI),
    seal: lidGeo(1.014, front - 1.36, 2.72, 0.33 * Math.PI, 0.25 * Math.PI, true),
    visor: lidGeo(1.028, front - 1.28, 2.56, 0.345 * Math.PI, 0.22 * Math.PI, true),
    strip: lidGeo(1.038, front - 0.95, 1.9, 0.352 * Math.PI, 0.05 * Math.PI, true),
    trim: bake(trim).geometry
  });
}
// one livery per team: given a point on the shell, which colour is it? (a = body, b = accent)
const LIVERY = [
  (x, y, z, a, b, w, k) =>
    y > 0.62 ? b : y > 0.45 ? a : y > 0.4 ? k : y > -0.28 ? a : y > -0.34 ? b : y > -0.55 ? k : a,
  (x, y, z, a, b, w, k) => {
    const q = y + z * 0.45;
    return q > 0.45 ? a : q > 0.35 ? w : q > -0.05 ? k : q > -0.15 ? w : a;
  },
  (x, y, z, a, b, w, k) =>
    Math.abs(x) < 0.13 && y > 0
      ? b
      : Math.abs(x) < 0.19 && y > 0
        ? w
        : y + Math.abs(x) * 0.7 > 0.75
          ? 0xf2b705
          : y < -0.45
            ? b
            : a,
  (x, y, z, a, b, w, k) => {
    const q = y - z * 0.3 + Math.sin(z * 3.2) * 0.12;
    return q > 0.5 ? k : q > 0.42 ? b : q > -0.3 ? a : q > -0.38 ? b : k;
  },
  (x, y, z, a, b, w, k) => {
    const q = (((y * 2.4 + Math.abs(Math.atan2(x, z)) * 1.5) % 1) + 1) % 1;
    return y > 0.7 ? w : y < 0.45 && y > -0.2 ? a : q < 0.28 ? b : q < 0.38 ? w : a;
  },
  (x, y, z, a, b, w, k) => {
    const r = Math.atan2(x, -z);
    return y > 0.55 ? (Math.floor((r + Math.PI) * 2.55) % 2 ? b : w) : y > 0.48 ? k : y < -0.4 ? b : a;
  },
  (x, y, z, a, b, w, k) =>
    y > 0.35 + 0.28 * Math.sin(Math.atan2(x, z) * 5)
      ? b
      : y > 0.27 + 0.28 * Math.sin(Math.atan2(x, z) * 5)
        ? w
        : y < -0.5
          ? b
          : a,
  (x, y, z, a, b, w, k) =>
    y < -0.2 && y > -0.62
      ? (Math.floor(Math.atan2(x, z) * 6) + Math.floor(y * 9)) % 2
        ? w
        : k
      : Math.abs(Math.abs(x) - 0.22) < 0.07 && y > 0
        ? k
        : y > 0.8
          ? k
          : a,
  (x, y, z, a, b, w, k) => {
    const q = y + z * 0.55 - Math.abs(x) * 0.25;
    return q > 0.72 ? b : q > 0.62 ? a : q > 0.5 ? b : y < -0.55 ? w : a;
  },
  (x, y, z, a, b, w, k) => {
    const q = x * 0.75 + y * 0.55 - z * 0.35;
    return q > 0.3 ? b : q > 0.2 ? w : q < -0.55 ? w : a;
  }
];
const lidMats = {};
function lidMat(t, num) {
  const key = t + '-' + num;
  if (lidMats[key]) return lidMats[key];
  const n = c => parseInt(c, 16),
    [name, a, b, , h] = TEAMS[t],
    base = n(h),
    body = base === n(a) ? n(a) : base,
    accent = [n(a), n(b)].find(c => c !== body) ?? 0xffffff,
    W_ = 512,
    H_ = 256;
  const c = document.createElement('canvas');
  c.width = W_;
  c.height = H_;
  const d = c.getContext('2d'),
    img = d.createImageData(W_, H_);
  if (img && img.data instanceof Uint8ClampedArray) {
    for (let j = 0; j < H_; j++) {
      const th = ((j + 0.5) / H_) * Math.PI,
        y = Math.cos(th),
        r = Math.sin(th);
      for (let i = 0; i < W_; i++) {
        const ph = ((i + 0.5) / W_) * Math.PI * 2,
          col = LIVERY[t % LIVERY.length](
            -Math.cos(ph) * r,
            y,
            Math.sin(ph) * r,
            body,
            accent,
            0xf4f4f4,
            0x14151c
          ),
          o = (j * W_ + i) * 4;
        img.data[o] = col >> 16;
        img.data[o + 1] = (col >> 8) & 255;
        img.data[o + 2] = col & 255;
        img.data[o + 3] = 255;
      }
    }
    d.putImageData(img, 0, 0);
  }
  // number on both sides and the brow, team name across the chin
  d.textAlign = 'center';
  d.textBaseline = 'middle';
  d.lineJoin = 'round';
  const text = (str, x, y, size) => {
    d.font = `italic 800 ${size}px 'Barlow Condensed',sans-serif`;
    d.lineWidth = size / 5;
    d.strokeStyle = '#14151c';
    d.strokeText(str, x, y);
    d.fillStyle = '#fff';
    d.fillText(str, x, y);
  };
  if (num != null) for (const x of [286, 482]) text(num, x, 158, 46);
  text(name.split(' ')[0].toUpperCase(), 128, 176, 24);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return (lidMats[key] = new THREE.MeshPhongMaterial({ map: tex, specular: 0x777777, shininess: 70 }));
}
const stripMats = {};
function stripMat(t) {
  if (stripMats[t]) return stripMats[t];
  const [name, a, b] = TEAMS[t],
    c = document.createElement('canvas');
  c.width = 512;
  c.height = 32;
  const d = c.getContext('2d'),
    bg = a === '111111' || a === 'ffffff' ? b : a;
  d.fillStyle = '#' + bg;
  d.fillRect(0, 0, 512, 32);
  d.fillStyle = parseInt(bg, 16) > 0xbbbbbb ? '#111' : '#fff';
  d.font = "italic 800 28px 'Barlow Condensed',sans-serif";
  d.textAlign = 'center';
  d.textBaseline = 'middle';
  d.fillText(name.toUpperCase(), 256, 17);
  return (stripMats[t] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
}
let visorMat, sealMat, spoilerGeo;
function helmet(t, num, x, y, z, size = 0.34) {
  const K_ = lidKit(),
    g = new THREE.Group(),
    n = c => parseInt(c, 16);
  visorMat = visorMat || new THREE.MeshPhongMaterial({ color: 0x0b1018, specular: 0x55709a, shininess: 60 });
  sealMat = sealMat || new THREE.MeshLambertMaterial({ color: 0x08080b });
  for (const [geo, m] of [
    [K_.shell, lidMat(t, num)],
    [K_.seal, sealMat],
    [K_.visor, visorMat],
    [K_.strip, stripMat(t)],
    [K_.trim, paint]
  ])
    g.add(new THREE.Mesh(geo, m));
  const wing = new THREE.Mesh(
    spoilerGeo || (spoilerGeo = bx(0.95, 0.07, 0.3)),
    new THREE.MeshLambertMaterial({ color: n(TEAMS[t][2]) })
  );
  wing.position.set(0, 0.3, -1.08);
  wing.rotation.x = 0.35;
  g.add(wing);
  g.scale.setScalar(size);
  g.position.set(x, y, z);
  return g;
}
// body parts: a tapered limb with rounded joints, a flat-fronted torso and a tyre with soft shoulders
function limb(a, b, r1, r2, col) {
  const A = new V(...a),
    d = new V(...b).sub(A),
    g = new THREE.CylinderGeometry(r2, r1, d.length(), 8, 1, true);
  g.applyMatrix4(
    new THREE.Matrix4().makeRotationFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
    )
  );
  A.addScaledVector(d, 0.5);
  return [
    [g, col, A.x, A.y, A.z],
    [new THREE.SphereGeometry(r1, 8, 6), col, ...a],
    [new THREE.SphereGeometry(r2, 8, 6), col, ...b]
  ];
}
function torsoGeo(waist, chest, h, depth) {
  const sh = new THREE.Shape();
  sh.moveTo(-waist, 0);
  sh.lineTo(waist, 0);
  sh.quadraticCurveTo(chest * 0.95, h * 0.45, chest, h * 0.76);
  sh.quadraticCurveTo(chest * 0.98, h, chest * 0.55, h);
  sh.lineTo(-chest * 0.55, h);
  sh.quadraticCurveTo(-chest * 0.98, h, -chest, h * 0.76);
  sh.quadraticCurveTo(-chest * 0.95, h * 0.45, -waist, 0);
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: depth - 0.1,
    bevelSize: 0.035,
    bevelThickness: 0.05,
    bevelSegments: 1,
    curveSegments: 5
  });
  g.translate(0, 0, -(depth - 0.1) / 2);
  return g;
}
const tyreGeo = (r, w) =>
  new THREE.LatheGeometry(
    [
      [r * 0.56, -w / 2],
      [r * 0.86, -w / 2],
      [r * 0.97, -w * 0.4],
      [r, -w * 0.24],
      [r, w * 0.24],
      [r * 0.97, w * 0.4],
      [r * 0.86, w / 2],
      [r * 0.56, w / 2]
    ].map(q => new THREE.Vector2(...q)),
    18
  );
const numberMats = {};
function numberMat(t, num) {
  return (
    numberMats[t + '-' + num] ||
    (numberMats[t + '-' + num] = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const d = c.getContext('2d');
      d.fillStyle = '#ffd400';
      d.beginPath();
      d.moveTo(26, 4);
      d.lineTo(102, 4);
      d.quadraticCurveTo(126, 6, 124, 34);
      d.lineTo(116, 104);
      d.quadraticCurveTo(112, 124, 92, 124);
      d.lineTo(36, 124);
      d.quadraticCurveTo(16, 124, 12, 104);
      d.lineTo(4, 34);
      d.quadraticCurveTo(2, 6, 26, 4);
      d.fill();
      logo(d, t, 46, 6, 36);
      d.fillStyle = '#000';
      d.textAlign = 'center';
      d.font = "italic 800 78px 'Barlow Condensed',sans-serif";
      d.fillText(num, 64, 108, 100);
      return new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(c),
        transparent: true,
        alphaTest: 0.4
      });
    })())
  );
}
// a six-sided block from four bottom corners and four top corners, flat shaded for crisp bodywork
function solid(lo, hi) {
  const v = [...lo, ...hi],
    m = [0, 1, 2].map(i => v.reduce((a, p) => a + p[i], 0) / 8),
    pos = [];
  for (const f of [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7]
  ])
    for (const t of [
      [f[0], f[1], f[2]],
      [f[0], f[2], f[3]]
    ]) {
      let [a, b, c] = t.map(i => v[i]);
      const u = b.map((x, i) => x - a[i]),
        w = c.map((x, i) => x - a[i]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) + n[2] * (a[2] - m[2]) < 0) [b, c] = [c, b];
      pos.push(...a, ...b, ...c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function kart(t, num) {
  const [, a, b, s, h] = TEAMS[t].map((x, i) => (i ? parseInt(x, 16) : x)),
    dk = 0x17171b,
    mt = 0xc2c7d0,
    grey = 0x565b66,
    skin = 0x17171b;
  const L = [];
  const add = (...e) => L.push(...e),
    tube = (p, q, r = 0.045, col = mt) => L.push(rod(p, q, r, col));
  // tubular frame, floor tray and axles
  add([bx(0.86, 0.04, 1.9), 0x26262c, 0, 0.23, 0.15]);
  for (const q of [-1, 1]) {
    tube([q * 0.46, 0.27, -1.3], [q * 0.46, 0.27, 0.7]);
    tube([q * 0.46, 0.27, 0.7], [q * 0.3, 0.3, 1.45]);
    tube([q * 0.3, 0.3, 1.45], [q * 0.3, 0.34, 1.75], 0.035);
    tube([q * 0.46, 0.27, -0.05], [q * 0.66, 0.34, -0.05], 0.035, grey);
    tube([q * 0.3, 0.32, 1.2], [q * 0.86, 0.3, 1], 0.04);
    tube([q * 0.16, 0.42, 0.98], [q * 0.86, 0.33, 1.02], 0.02, grey);
    tube([q * 0.45, 0.34, -1.3], [q * 0.4, 0.47, -1.62], 0.035, grey);
    add(
      [bx(0.11, 0.2, 0.05), mt, q * 0.14, 0.4, 1.08, 0.35],
      [bx(0.06, 0.14, 0.03), q < 0 ? 0x2fbf5b : 0xe0342c, q * 0.14, 0.5, 1.11, 0.35]
    );
  }
  for (const z of [-1.3, -0.6, 0.7, 1.45]) tube([-0.46, 0.27, z], [0.46, 0.27, z], 0.038);
  tube([-1.04, 0.46, -1], [1.04, 0.46, -1], 0.055);
  add(
    [cy(0.19, 0.06, 18), grey, -0.6, 0.46, -1, 0, 0, Math.PI / 2],
    [cy(0.12, 0.08, 18), 0x8d929c, 0.66, 0.46, -1, 0, 0, Math.PI / 2]
  );
  // pointed front splitter with a flat face for the sponsor
  const W2 = 0xf2f4f8;
  add(
    [
      solid(
        [
          [-0.42, 0.28, 1.38],
          [-0.42, 0.28, 1.915],
          [0.42, 0.28, 1.915],
          [0.42, 0.28, 1.38]
        ],
        [
          [-0.36, 0.68, 1.38],
          [-0.42, 0.56, 1.915],
          [0.42, 0.56, 1.915],
          [0.36, 0.68, 1.38]
        ]
      ),
      a
    ],
    [bx(0.14, 0.03, 0.46), b, 0, 0.645, 1.66, 0.22]
  );
  for (const q of [-1, 1])
    add(
      [
        solid(
          [
            [q * 0.42, 0.26, 1.38],
            [q * 0.42, 0.26, 1.91],
            [q * 1.07, 0.26, 1.54],
            [q * 1.07, 0.26, 1.34]
          ],
          [
            [q * 0.42, 0.56, 1.38],
            [q * 0.42, 0.52, 1.91],
            [q * 1.07, 0.36, 1.54],
            [q * 1.07, 0.5, 1.34]
          ]
        ),
        a
      ],
      [
        solid(
          [
            [q * 0.62, 0.485, 1.4],
            [q * 0.62, 0.485, 1.76],
            [q * 0.92, 0.43, 1.57],
            [q * 0.92, 0.45, 1.4]
          ],
          [
            [q * 0.62, 0.52, 1.4],
            [q * 0.62, 0.505, 1.76],
            [q * 0.92, 0.45, 1.57],
            [q * 0.92, 0.49, 1.4]
          ]
        ),
        b
      ],
      [
        solid(
          [
            [q * 0.4, 0.2, 1.9],
            [q * 0.4, 0.2, 1.99],
            [q * 1.11, 0.2, 1.57],
            [q * 1.11, 0.2, 1.45]
          ],
          [
            [q * 0.4, 0.265, 1.9],
            [q * 0.4, 0.265, 1.99],
            [q * 1.11, 0.265, 1.57],
            [q * 1.11, 0.265, 1.45]
          ]
        ),
        dk
      ],
      [bx(0.05, 0.26, 0.34), b, q * 1.08, 0.42, 1.42]
    );
  add([bx(0.84, 0.06, 0.14), W2, 0, 0.23, 1.94]);
  const nose = new THREE.Shape(
      [
        [-0.2, 0],
        [0.2, 0],
        [0.34, 0.5],
        [0.24, 0.66],
        [-0.24, 0.66],
        [-0.34, 0.5]
      ].map(q => new THREE.Vector2(...q))
    ),
    ng = new THREE.ExtrudeGeometry(nose, {
      depth: 0.07,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      bevelSegments: 2
    });
  add(
    [ng, a, 0, 0.56, 1.24, -0.5],
    [bx(0.035, 0.6, 0.05), W2, -0.27, 0.84, 1.12, -0.5, 0, 0.16],
    [bx(0.035, 0.6, 0.05), W2, 0.27, 0.84, 1.12, -0.5, 0, -0.16],
    [bx(0.5, 0.04, 0.09), b, 0, 1.17, 0.9, -0.5],
    [bx(0.3, 0.16, 0.2), a, 0, 0.62, 1.3, -0.2]
  );
  // wedge side pods: upright outer face, kicked-up tail, contrast blade and white sill
  for (const q of [-1, 1]) {
    add(
      [
        solid(
          [
            [q * 0.62, 0.27, -0.5],
            [q * 1.075, 0.27, -0.5],
            [q * 1.075, 0.27, 0.52],
            [q * 0.62, 0.27, 0.82]
          ],
          [
            [q * 0.62, 0.66, -0.5],
            [q * 1.075, 0.66, -0.5],
            [q * 1.075, 0.6, 0.44],
            [q * 0.66, 0.66, 0.66]
          ]
        ),
        a
      ],
      [
        solid(
          [
            [q * 0.7, 0.655, -0.02],
            [q * 1.085, 0.63, -0.16],
            [q * 1.085, 0.6, 0.42],
            [q * 0.72, 0.655, 0.62]
          ],
          [
            [q * 0.7, 0.685, -0.02],
            [q * 1.085, 0.662, -0.16],
            [q * 1.085, 0.625, 0.42],
            [q * 0.72, 0.685, 0.62]
          ]
        ),
        b
      ],
      [
        solid(
          [
            [q * 0.8, 0.66, -0.52],
            [q * 1.08, 0.66, -0.52],
            [q * 1.08, 0.66, -0.3],
            [q * 0.8, 0.66, -0.3]
          ],
          [
            [q * 0.82, 0.78, -0.54],
            [q * 1.06, 0.78, -0.54],
            [q * 1.06, 0.69, -0.3],
            [q * 0.82, 0.69, -0.3]
          ]
        ),
        b
      ],
      [bx(0.03, 0.05, 1.02), W2, q * 1.09, 0.29, 0.01],
      [
        solid(
          [
            [q * 0.66, 0.3, 0.55],
            [q * 0.94, 0.3, 0.62],
            [q * 0.9, 0.3, 0.72],
            [q * 0.66, 0.3, 0.86]
          ],
          [
            [q * 0.66, 0.54, 0.55],
            [q * 0.94, 0.5, 0.6],
            [q * 0.9, 0.48, 0.68],
            [q * 0.66, 0.56, 0.8]
          ]
        ),
        dk
      ]
    );
  }
  // rear body: faceted bumper, raised corner fins, diffuser strakes and lamps
  add(
    [bx(0.3, 0.18, 0.03), dk, 0, 0.62, -1.635],
    [
      solid(
        [
          [-0.78, 0.24, -1.62],
          [-0.9, 0.24, -1.46],
          [0.9, 0.24, -1.46],
          [0.78, 0.24, -1.62]
        ],
        [
          [-1, 0.54, -1.66],
          [-1.04, 0.54, -1.48],
          [1.04, 0.54, -1.48],
          [1, 0.54, -1.66]
        ]
      ),
      a
    ],
    [bx(1.04, 0.3, 0.08), a, 0, 0.47, -1.63],
    [bx(2.04, 0.045, 0.18), b, 0, 0.56, -1.57]
  );
  for (const x of [-0.45, -0.15, 0.15, 0.45]) add([bx(0.035, 0.14, 0.2), dk, x, 0.24, -1.6]);
  for (const q of [-1, 1])
    add(
      [
        solid(
          [
            [q * 0.62, 0.56, -1.66],
            [q * 1.04, 0.56, -1.66],
            [q * 1.04, 0.56, -1.46],
            [q * 0.62, 0.56, -1.46]
          ],
          [
            [q * 0.86, 0.74, -1.7],
            [q * 1.04, 0.74, -1.7],
            [q * 1.04, 0.6, -1.46],
            [q * 0.86, 0.6, -1.46]
          ]
        ),
        b
      ],
      [bx(0.2, 0.08, 0.05), 0xff3322, q * 0.72, 0.46, -1.675],
      [bx(0.05, 0.2, 0.24), W2, q * 1.055, 0.44, -1.56]
    );
  // bucket seat
  add(
    [torsoGeo(0.27, 0.36, 0.6, 0.16), dk, 0, 0.34, -0.8, -0.3],
    [bx(0.56, 0.09, 0.5), dk, 0, 0.36, -0.52, 0.08]
  );
  for (const q of [-1, 1]) add([bx(0.07, 0.34, 0.42), dk, q * 0.33, 0.52, -0.58, -0.2]);
  // engine on the right with cooling fins, spark plug and exhaust; radiator on the left
  add([bx(0.34, 0.26, 0.42), grey, 0.6, 0.44, -0.72], [cy(0.13, 0.26, 14), 0x8d929c, 0.6, 0.66, -0.68, 0.25]);
  for (let i = 0; i < 5; i++) add([bx(0.34, 0.018, 0.34), mt, 0.6, 0.57 + i * 0.045, -0.68 - i * 0.01, 0.25]);
  add([cy(0.03, 0.12, 8), 0xf1f1f1, 0.6, 0.85, -0.64, 0.25]);
  tube([0.72, 0.5, -0.6], [0.82, 0.46, -0.95], 0.055, 0x8a7a66);
  tube([0.82, 0.46, -0.95], [0.55, 0.5, -1.34], 0.06, 0x8a7a66);
  tube([0.55, 0.5, -1.34], [0.12, 0.52, -1.42], 0.1, 0xb9bec7);
  tube([0.12, 0.52, -1.42], [-0.1, 0.52, -1.52], 0.045, grey);
  add([bx(0.09, 0.56, 0.44), 0x20222a, -0.66, 0.66, -0.55, -0.18]);
  for (let i = 0; i < 6; i++)
    add([bx(0.11, 0.016, 0.4), grey, -0.66, 0.45 + i * 0.085, -0.51 - i * 0.015, -0.18]);
  tube([-0.66, 0.92, -0.6], [-0.25, 0.6, -0.9], 0.035, dk);
  tube([-0.66, 0.44, -0.42], [0.5, 0.34, -0.6], 0.035, dk);
  // fuel tank, steering column and flat-bottomed wheel
  add([bx(0.3, 0.2, 0.34), 0xe9e9ee, 0, 0.37, 0.5], [cy(0.06, 0.05, 10), 0xd5202f, 0, 0.5, 0.5]);
  tube([0, 0.32, 0.98], [0, 0.86, 0.42], 0.032, mt);
  for (const k of [0, Math.PI]) {
    const g_ = new THREE.TorusGeometry(0.225, 0.045, 8, 14, 2.1);
    g_.rotateZ(k - 1.05);
    add([g_, dk, 0, 0.9, 0.37, -0.55]);
  }
  add(
    [bx(0.27, 0.15, 0.07), grey, 0, 0.9, 0.37, -0.55],
    [bx(0.17, 0.08, 0.02), 0x9fe4ff, 0, 0.915, 0.33, -0.55],
    [bx(0.035, 0.035, 0.02), 0xff3b30, -0.095, 0.87, 0.34, -0.55],
    [bx(0.035, 0.035, 0.02), 0x35d46a, 0.095, 0.87, 0.34, -0.55],
    [bx(0.3, 0.035, 0.035), dk, 0, 0.83, 0.41, -0.55]
  );
  // the driver: reclined, knees up, feet on the pedals, hands on the wheel
  add(
    [torsoGeo(0.2, 0.34, 0.64, 0.3), s, 0, 0.52, -0.5, -0.27],
    [torsoGeo(0.205, 0.3, 0.09, 0.32), b, 0, 0.72, -0.555, -0.27],
    [new THREE.SphereGeometry(0.23, 10, 7), s, 0, 0.53, -0.47]
  );
  add([cy(0.11, 0.14, 12), skin, 0, 1.19, -0.68, -0.2]);
  for (const q of [-1, 1]) {
    const sh = [q * 0.33, 1.03, -0.66],
      el = [q * 0.47, 0.78, -0.24],
      ha = [q * 0.22, 0.92, 0.31],
      hip = [q * 0.14, 0.5, -0.42],
      kn = [q * 0.31, 0.76, 0.26],
      ft = [q * 0.17, 0.37, 0.95];
    add(
      ...limb(sh, el, 0.115, 0.085, s),
      ...limb(el, ha, 0.085, 0.062, s),
      ...limb([q * 0.3, 0.86, 0.03], [q * 0.26, 0.89, 0.14], 0.082, 0.08, b),
      [new THREE.SphereGeometry(0.082, 8, 6), dk, q * 0.215, 0.93, 0.34],
      ...limb(hip, kn, 0.15, 0.11, s),
      ...limb(kn, ft, 0.105, 0.072, s),
      ...limb([q * 0.18, 0.43, 0.86], [q * 0.17, 0.37, 0.97], 0.085, 0.085, dk),
      [bx(0.13, 0.1, 0.24), dk, q * 0.17, 0.39, 1.03, -0.5],
      [new THREE.SphereGeometry(0.085, 8, 6), b, q * 0.33, 1.04, -0.66]
    );
  }
  const g = new THREE.Group();
  g.add(
    bake(L),
    helmet(t, num, 0, 1.5, -0.66, 0.345),
    kartDecals(t),
    decals(t, 'seat', () => [['rear', 0.4, 0.125, 0, 0.99, -0.852, -0.27, Math.PI]])
  );
  const nm = numberMat(t, num);
  for (const [w, x, y, z, rx, ry] of [
    [0.46, 0, 0.935, 1.195, -0.5, 0],
    [0.34, 0, 0.73, -1.66, 0, Math.PI]
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), nm);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0, 'YXZ');
    g.add(m);
  }
  // wheels are separate so they can roll and the front pair can steer
  g.userData.wheels = [];
  for (const [z, r, w, x] of [
    [1, 0.31, 0.31, 0.99],
    [-1, 0.46, 0.54, 1.08]
  ])
    for (const q of [-1, 1]) {
      const pivot = new THREE.Group(),
        m = new THREE.Mesh(wheelGeo(t, r, w, q), paint);
      pivot.position.set(q * x, r, z);
      pivot.add(m);
      g.add(pivot);
      g.userData.wheels.push({ pivot, m, r, front: z > 0 });
    }
  scene.add(g);
  return g;
}
const wheelGeos = {};
function wheelGeo(t, r, w, q) {
  const key = [t, r, q].join();
  if (wheelGeos[key]) return wheelGeos[key];
  const a = parseInt(TEAMS[t][1], 16),
    b = parseInt(TEAMS[t][2], 16),
    mt = 0xc2c7d0,
    L = [],
    flat_ = [0, 0, Math.PI / 2],
    mark = b === 0x111111 ? 0xf4f4f4 : b;
  L.push(
    [tyreGeo(r, w), 0x101013, 0, 0, 0, ...flat_],
    [cy(r * 0.57, w * 0.8, 20), 0x34363d, 0, 0, 0, ...flat_],
    [new THREE.TorusGeometry(r * 0.56, 0.022, 4, 18), mt, q * (w / 2 - 0.01), 0, 0, 0, Math.PI / 2],
    [cy(r * 0.17, w + 0.06, 10), a, 0, 0, 0, ...flat_],
    [new THREE.TorusGeometry(r * 0.43, r * 0.085, 6, 22), a, q * (w / 2 - 0.02), 0, 0, 0, Math.PI / 2]
  );
  for (let k = 0; k < 5; k++)
    L.push([bx(0.03, r * 0.98, r * 0.13), mt, q * (w / 2 - 0.07), 0, 0, k * Math.PI * 0.4]);
  // sidewall lettering arcs and tread grooves: these are what the eye follows as it rolls
  for (const k of [0, 1]) {
    const arc = new THREE.TorusGeometry(r * 0.79, 0.017, 4, 10, 1.15);
    arc.rotateZ(k * Math.PI);
    arc.rotateY(Math.PI / 2);
    L.push([arc, k ? 0xf4f4f4 : mark, q * (w / 2 + 0.004), 0, 0]);
  }
  for (let k = 0; k < 8; k++) {
    const th = (k * Math.PI) / 4;
    L.push([
      bx(w * 0.66, 0.012, r * 0.16),
      0x383a44,
      0,
      Math.cos(th) * (r + 0.002),
      Math.sin(th) * (r + 0.002),
      th
    ]);
  }
  return (wheelGeos[key] = bake(L).geometry);
}
function rollWheels(k, dt) {
  const u = k.m.userData;
  if (!u.wheels || !dt) return;
  let dh = k.h - (u.h ?? k.h);
  u.h = k.h;
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  const want = Math.max(-0.48, Math.min(0.48, Math.abs(dh) > 0.6 ? 0 : ((dh / dt) * 4.2) / Math.max(k.v, 9)));
  u.turn = (u.turn || 0) + (want - (u.turn || 0)) * Math.min(1, dt * 10);
  for (const w of u.wheels) {
    w.m.rotation.x = (w.m.rotation.x + Math.min(0.3, (k.v / w.r) * dt)) % (Math.PI * 2);
    if (w.front) w.pivot.rotation.y = u.turn;
  }
}

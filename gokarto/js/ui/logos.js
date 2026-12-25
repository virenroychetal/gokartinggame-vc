// GoKarto: Draws team logos, sponsor decals and liveries
function partner(d, x, y, w, h, b) {
  d.save();
  d.fillStyle = b.bg;
  d.fillRect(x, y, w, h);
  d.fillStyle = b.fg;
  d.textAlign = 'center';
  d.textBaseline = 'middle';
  const serif = b.style === 'serif',
    size = (h * (serif ? (b.sub ? 0.5 : 0.58) : b.style === 'round' ? 0.66 : 0.62)) | 0;
  d.font = serif
    ? `600 ${size}px Georgia,'Times New Roman',serif`
    : `${b.style === 'heavy' ? 'italic 900' : '800'} ${size}px 'Barlow Condensed',sans-serif`;
  if (serif && 'letterSpacing' in d) d.letterSpacing = ((h * 0.07) | 0) + 'px';
  d.fillText(b.name, x + w / 2, y + h * (b.sub ? 0.4 : 0.54), w * 0.88);
  if (b.sub) {
    d.font = `700 ${(h * 0.24) | 0}px 'Barlow Condensed',sans-serif`;
    if ('letterSpacing' in d) d.letterSpacing = ((h * 0.09) | 0) + 'px';
    d.fillText(b.sub, x + w / 2, y + h * 0.8, w * 0.8);
  }
  d.restore();
}
function shape(d, pts, fill) {
  d.fillStyle = fill;
  d.beginPath();
  pts.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y)));
  d.closePath();
  d.fill();
}
function arc(d, x, y, r, from, to, colour, width) {
  d.strokeStyle = colour;
  d.lineWidth = width;
  d.beginPath();
  d.arc(x, y, r, from, to);
  d.stroke();
}
const starPts = (x, y, R_, r, n = 4) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n - Math.PI / 2,
      q = i % 2 ? r : R_;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  });
function icon(d, kind, x, y, r, c) {
  d.save();
  d.translate(x, y);
  d.scale(r / 10, r / 10);
  d.lineCap = 'round';
  if (kind === 'bolt')
    shape(
      d,
      [
        [2, -10],
        [-7, 2],
        [-1, 2],
        [-3, 10],
        [7, -2],
        [1, -2]
      ],
      c
    );
  else if (kind === 'wing')
    for (let i = 0; i < 3; i++)
      shape(
        d,
        [
          [-10, -7 + i * 6],
          [10 - i * 3, -7 + i * 6],
          [7 - i * 3, -3 + i * 6],
          [-7, -3 + i * 6]
        ],
        c
      );
  else if (kind === 'grid')
    for (const [a, b] of [
      [-9, -9],
      [1, -9],
      [-9, 1],
      [4, 4]
    ]) {
      d.fillStyle = c;
      d.fillRect(a, b, 8, 8);
    }
  else if (kind === 'ring') {
    arc(d, 0, 0, 8, 0, 7, c, 3.5);
    d.fillStyle = c;
    d.fillRect(-2, -2, 4, 4);
  } else if (kind === 'sun') {
    d.fillStyle = c;
    d.beginPath();
    d.arc(0, 0, 5, 0, 7);
    d.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      shape(
        d,
        [
          [Math.cos(a - 0.2) * 7, Math.sin(a - 0.2) * 7],
          [Math.cos(a) * 11, Math.sin(a) * 11],
          [Math.cos(a + 0.2) * 7, Math.sin(a + 0.2) * 7]
        ],
        c
      );
    }
  } else if (kind === 'peak')
    shape(
      d,
      [
        [-11, 8],
        [-3, -8],
        [1, 0],
        [4, -4],
        [11, 8]
      ],
      c
    );
  else if (kind === 'hex')
    shape(
      d,
      Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047) * 10, Math.sin(i * 1.047) * 10]),
      c
    );
  else if (kind === 'drop') {
    shape(
      d,
      [
        [0, -11],
        [7, 2],
        [-7, 2]
      ],
      c
    );
    d.fillStyle = c;
    d.beginPath();
    d.arc(0, 2, 7, 0, Math.PI);
    d.fill();
  } else if (kind === 'wave')
    for (const o of [-4, 4]) {
      d.strokeStyle = c;
      d.lineWidth = 3.5;
      d.beginPath();
      d.moveTo(-10, o);
      d.quadraticCurveTo(-5, o - 7, 0, o);
      d.quadraticCurveTo(5, o + 7, 10, o);
      d.stroke();
    }
  else shape(d, starPts(0, 0, 11, 3.5), c);
  d.restore();
}
function rounded(d, x, y, w, h, r, fill) {
  d.fillStyle = fill;
  d.beginPath();
  d.moveTo(x + r, y);
  d.arcTo(x + w, y, x + w, y + h, r);
  d.arcTo(x + w, y + h, x, y + h, r);
  d.arcTo(x, y + h, x, y, r);
  d.arcTo(x, y, x + w, y, r);
  d.closePath();
  d.fill();
}
function sticker(d, x, y, w, h, b) {
  rounded(d, x, y, w, h, h * 0.18, b.bg);
  icon(d, b.icon, x + h * 0.55, y + h / 2, h * 0.3, b.fg);
  d.fillStyle = b.fg;
  d.textAlign = 'center';
  d.textBaseline = 'middle';
  d.font = `italic 800 ${(h * 0.62) | 0}px 'Barlow Condensed',sans-serif`;
  d.fillText(b.name, x + h * 0.55 + (w - h * 0.55) / 2 + h * 0.1, y + h * 0.54, w - h * 1.25);
}
function logo(d, t, x, y, size) {
  d.save();
  d.translate(x, y);
  d.scale(size / 100, size / 100);
  d.lineJoin = 'round';
  d.lineCap = 'round';
  const badge = (bg, edge) => {
    rounded(d, 2, 2, 96, 96, 22, edge);
    rounded(d, 7, 7, 86, 86, 18, bg);
  };
  if (t === 0) {
    badge('#c4121f', '#ffffff');
    shape(
      d,
      [
        [14, 76],
        [50, 16],
        [86, 76],
        [68, 76],
        [50, 45],
        [32, 76]
      ],
      '#fff'
    );
    shape(
      d,
      [
        [38, 82],
        [50, 62],
        [62, 82]
      ],
      '#ffd23f'
    );
  } else if (t === 1) {
    badge('#ff8a1f', '#2b2b2b');
    for (let i = 0; i < 3; i++)
      shape(
        d,
        [
          [14 + i * 22, 24],
          [32 + i * 22, 24],
          [50 + i * 22, 50],
          [32 + i * 22, 76],
          [14 + i * 22, 76],
          [32 + i * 22, 50]
        ],
        ['#2b2b2b', '#5a3a1a', '#fff'][i]
      );
  } else if (t === 2) {
    badge('#17245c', '#d5202f');
    d.strokeStyle = '#d5202f';
    d.lineWidth = 10;
    d.beginPath();
    d.moveTo(16, 20);
    d.quadraticCurveTo(14, 50, 38, 48);
    d.moveTo(84, 20);
    d.quadraticCurveTo(86, 50, 62, 48);
    d.stroke();
    shape(
      d,
      [
        [32, 44],
        [68, 44],
        [60, 72],
        [50, 86],
        [40, 72]
      ],
      '#ffd23f'
    );
    shape(
      d,
      [
        [40, 56],
        [47, 60],
        [40, 62]
      ],
      '#17245c'
    );
    shape(
      d,
      [
        [60, 56],
        [53, 60],
        [60, 62]
      ],
      '#17245c'
    );
  } else if (t === 3) {
    badge('#14181d', '#c3c9d1');
    for (const [o, c] of [
      [0, '#14b8a6'],
      [13, '#c3c9d1'],
      [26, '#14b8a6']
    ])
      shape(
        d,
        [
          [10, 56 + o],
          [62, 32 + o * 0.3],
          [58, 44 + o * 0.3]
        ],
        c
      );
    shape(d, starPts(67, 34, 24, 8, 5), '#fff');
  } else if (t === 4) {
    badge('#0b5c3b', '#a3e635');
    shape(
      d,
      [
        [30, 20],
        [70, 20],
        [86, 42],
        [50, 84],
        [14, 42]
      ],
      '#a3e635'
    );
    shape(
      d,
      [
        [30, 20],
        [42, 42],
        [14, 42]
      ],
      '#d9ff9a'
    );
    shape(
      d,
      [
        [42, 42],
        [58, 42],
        [50, 84]
      ],
      '#eaffd0'
    );
    shape(
      d,
      [
        [70, 20],
        [86, 42],
        [58, 42]
      ],
      '#6fae1c'
    );
  } else if (t === 5) {
    badge('#2454d6', '#ff5fa8');
    for (let i = 0; i < 8; i++) {
      d.save();
      d.translate(50, 50);
      d.rotate(i * 0.785);
      d.fillStyle = '#fff';
      d.fillRect(-7, -40, 14, 13);
      d.restore();
    }
    arc(d, 50, 50, 26, 0, 7, '#fff', 10);
    shape(
      d,
      [
        [55, 30],
        [38, 54],
        [49, 54],
        [44, 72],
        [63, 46],
        [52, 46]
      ],
      '#ff5fa8'
    );
  } else if (t === 6) {
    badge('#b9bcc0', '#1b1b1d');
    shape(
      d,
      [
        [14, 70],
        [38, 24],
        [54, 24],
        [30, 70]
      ],
      '#1b1b1d'
    );
    shape(
      d,
      [
        [38, 76],
        [62, 30],
        [78, 30],
        [54, 76]
      ],
      '#f50537'
    );
    shape(
      d,
      [
        [64, 70],
        [80, 40],
        [88, 56],
        [80, 70]
      ],
      '#1b1b1d'
    );
  } else if (t === 7) {
    badge('#0a3cc2', '#64c4ff');
    shape(
      d,
      [
        [10, 78],
        [36, 32],
        [52, 60],
        [64, 42],
        [90, 78]
      ],
      '#64c4ff'
    );
    shape(
      d,
      [
        [36, 32],
        [46, 50],
        [38, 45],
        [30, 52],
        [26, 50]
      ],
      '#fff'
    );
    shape(
      d,
      [
        [64, 42],
        [72, 54],
        [64, 50],
        [58, 54]
      ],
      '#fff'
    );
    shape(d, starPts(72, 24, 13, 3), '#fff');
  } else if (t === 8) {
    badge('#eef0f3', '#e6002b');
    d.fillStyle = '#1a1a1c';
    d.beginPath();
    d.arc(50, 50, 32, 0, 7);
    d.fill();
    arc(d, 50, 50, 19, 0, 7, '#eef0f3', 4);
    shape(
      d,
      [
        [14, 50],
        [86, 50],
        [86, 56],
        [14, 56]
      ],
      '#eef0f3'
    );
    shape(
      d,
      [
        [47, 16],
        [53, 16],
        [53, 84],
        [47, 84]
      ],
      '#e6002b'
    );
  } else {
    badge('#f4f6fb', '#1e41ff');
    shape(
      d,
      [
        [58, 10],
        [24, 56],
        [46, 56],
        [38, 90],
        [76, 40],
        [53, 40]
      ],
      '#1e41ff'
    );
    shape(
      d,
      [
        [14, 70],
        [32, 70],
        [28, 76],
        [10, 76]
      ],
      '#e3002b'
    );
    shape(
      d,
      [
        [68, 70],
        [90, 70],
        [86, 76],
        [64, 76]
      ],
      '#e3002b'
    );
  }
  d.restore();
}
// a kart's sticker sheet, and the flat panels it is mapped onto
const CELLS = {
  side: [0, 0, 512, 128],
  front: [0, 128, 512, 128],
  corner: [0, 256, 256, 128],
  rear: [256, 256, 256, 128],
  badge: [0, 384, 128, 128]
};
function sheet(t) {
  return canvasTex(512, 512, d => {
    const n = c => '#' + c,
      [, a, b] = TEAMS[t],
      S_ = SPONSORS[t];
    d.fillStyle = n(a);
    d.fillRect(0, 0, 512, 128);
    const band = (pts, c) => shape(d, pts, c),
      low = (y, c) =>
        band(
          [
            [0, y],
            [512, y],
            [512, 128],
            [0, 128]
          ],
          c
        ),
      slash = (x, w, c) =>
        band(
          [
            [x + 70, 0],
            [x + 70 + w, 0],
            [x + w, 128],
            [x, 128]
          ],
          c
        );
    [
      () => {
        low(104, '#ffffff');
        low(118, '#111114');
      }, // scarlet over white
      () => {
        band(
          [
            [210, 128],
            [330, 0],
            [512, 0],
            [512, 128]
          ],
          n(b)
        );
        slash(196, 14, '#47c7fc');
      }, // papaya into black
      () => {
        slash(250, 60, '#e3002b');
        slash(318, 26, '#ffcc00');
      },
      () => {
        band(
          [
            [0, 128],
            [0, 70],
            [512, 104],
            [512, 128]
          ],
          '#111114'
        );
        slash(300, 16, n(b));
        slash(330, 8, n(b));
      }, // silver over black
      () => {
        slash(290, 18, n(b));
        low(116, n(b));
      },
      () => {
        band(
          [
            [260, 128],
            [360, 0],
            [512, 0],
            [512, 128]
          ],
          n(b)
        );
        low(110, '#10204f');
      },
      () => {
        band(
          [
            [280, 128],
            [390, 0],
            [512, 0],
            [512, 128]
          ],
          '#1b1b1d'
        );
        slash(262, 22, n(b));
      },
      () => {
        low(92, '#06246f');
        slash(300, 30, n(b));
        slash(344, 10, '#ffffff');
      },
      () => {
        band(
          [
            [240, 128],
            [350, 0],
            [512, 0],
            [512, 128]
          ],
          '#1a1a1c'
        );
        slash(218, 26, n(b));
      },
      () => {
        low(90, n(b));
        slash(320, 40, n(b));
        slash(372, 12, '#e3002b');
      }
    ][t]();
    logo(d, t, 10, 14, 100);
    sticker(d, 124, 18, 376, 92, S_[0]);
    sticker(d, 4, 146, 504, 92, S_[1]);
    sticker(d, 4, 276, 248, 88, S_[2]);
    sticker(d, 260, 276, 248, 88, S_[3]);
    logo(d, t, 4, 388, 120);
  });
}
function panels(list) {
  const pos = [],
    uv = [];
  for (const [cell, w, h, x, y, z, rx = 0, ry = 0] of list) {
    const [u, v, cw, ch] = CELLS[cell],
      g = new THREE.PlaneGeometry(w, h).toNonIndexed(),
      m = new THREE.Matrix4().compose(
        new V(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')),
        new V(1, 1, 1)
      );
    const p = g.attributes.position;
    if (!p || !p.count) continue;
    g.applyMatrix4(m);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      uv.push((u + g.attributes.uv.getX(i) * cw) / 512, 1 - (v + (1 - g.attributes.uv.getY(i)) * ch) / 512);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const decalMats = {},
  decalGeos = {};
function decals(t, key, list) {
  const m =
    decalMats[t] ||
    (decalMats[t] = new THREE.MeshLambertMaterial({
      map: sheet(t),
      transparent: false,
      alphaTest: 0.5,
      emissive: 0x222222
    }));
  return new THREE.Mesh(decalGeos[key] || (decalGeos[key] = panels(list())), m);
}
function kartDecals(t) {
  return decals(t, 'kart', () => {
    const l = [
      ['front', 0.7, 0.2, 0, 0.44, 1.93],
      ['rear', 0.98, 0.28, 0, 0.47, -1.678, 0, Math.PI],
      ['badge', 0.36, 0.36, 0, 0.64, 1.53, -Math.PI / 2]
    ];
    for (const q of [-1, 1])
      l.push(
        ['side', 0.98, 0.245, q * 1.09, 0.46, 0, 0, (q * Math.PI) / 2],
        ['corner', 0.46, 0.2, q * 0.636, 0.44, 1.8, 0, q * 0.464],
        ['badge', 0.28, 0.28, q * 0.82, 0.668, -0.2, -Math.PI / 2]
      );
    return l;
  });
}
function suitDecals(t) {
  return decals(t, 'suit', () => [
    ['badge', 0.27, 0.27, 0.15, 1.79, 0.212],
    ['front', 0.6, 0.15, 0, 1.37, 0.212],
    ['corner', 0.3, 0.15, -0.17, 1.77, 0.212],
    ['side', 0.62, 0.2, 0, 1.55, -0.214, 0, Math.PI],
    ['rear', 0.5, 0.16, 0, 1.3, -0.206, 0, Math.PI]
  ]);
}
// the same badges and stickers as images for the menus
const brandCache = {};
function brandURL(b) {
  return (
    brandCache[b.name] ||
    (brandCache[b.name] = (() => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 80;
      sticker(c.getContext('2d'), 0, 0, 256, 80, b);
      return c.toDataURL();
    })())
  );
}
function logoCSS() {
  let st = $('logos');
  if (!st) {
    st = document.createElement('style');
    st.id = 'logos';
    document.head && document.head.append(st);
  }
  st.textContent = TEAMS.map((_, t) => {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    logo(c.getContext('2d'), t, 0, 0, 96);
    return `.tl.tl${t}{background-image:url(${c.toDataURL()})}`;
  }).join('');
}

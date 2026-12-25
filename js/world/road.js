// GoKarto: Road surface, kerbs, stands, finish line
// Driving guide: arrows ahead of you that turn amber then red when you are too fast for what is coming
const GN = 11,
  GSTEP = 3;
let guide;
function makeGuide() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GN * 36), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(GN * 48), 4));
  guide = new THREE.Mesh(
    geo,
    basic(0xffffff, {
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    })
  );
  guide.frustumCulled = false;
  guide.visible = false;
  world.add(guide);
}
function updateGuide() {
  if (!guide) return;
  guide.visible = cfg.guide !== false && state !== 'menu' && state !== 'done' && !!me;
  if (!guide.visible) return;
  const P_ = guide.geometry.attributes.position,
    C = guide.geometry.attributes.color,
    first = Math.floor((me.i + 4) / GSTEP) * GSTEP;
  let v = 0;
  for (let n = 0; n < GN; n++) {
    const i = mod(first + n * GSTEP),
      over = me.v - SP[i],
      col = over > 2.5 ? [1, 0.16, 0.2] : over > -3.5 ? [1, 0.76, 0.05] : [0.1, 0.95, 0.85],
      far = Math.max(0, n * GSTEP + first - me.i - 4) / (GN * GSTEP),
      a = n >= GN - 2 ? 0 : 0.96 * Math.min(1, (1 - far) * 2.1) * Math.min(1, 0.25 + n / 3);
    // a slim chevron: two swept arms meeting at the tip
    const tip = at(mod(i + 1), 0, 0.09),
      tail = at(i, 0, 0.09),
      l = at(mod(i - 1), -1.35, 0.09),
      r = at(mod(i - 1), 1.35, 0.09),
      il = at(mod(i - 2), -1.35, 0.09),
      ir = at(mod(i - 2), 1.35, 0.09);
    for (const q of [tip, l, il, tip, il, tail, tip, ir, r, tip, tail, ir]) {
      P_.setXYZ(v, q.x, q.y, q.z);
      C.setXYZW(v, col[0], col[1], col[2], a);
      v++;
    }
  }
  P_.needsUpdate = C.needsUpdate = true;
}
const skinCache = {};
function skinTex(name, w, h, draw) {
  if (skinCache[name]) return skinCache[name];
  let q = name.length * 977 + name.charCodeAt(0) * 131 + 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const t = canvasTex(w, h, d => draw(d, r, w, h));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return (skinCache[name] = t);
}
const speck = (d, r, w, h, n, size, dark, light) => {
  for (let i = 0; i < n; i++) {
    d.fillStyle = r() < 0.5 ? `rgba(0,0,0,${dark * r()})` : `rgba(255,255,255,${light * r()})`;
    const s = 1 + r() * size;
    d.fillRect(r() * w, r() * h, s, s);
  }
};
// two kerb blocks to a tile: cast joints, rumble ribs, a lit crest, scuffs and rubber on the track side
const kerbTex = () =>
  skinTex('kerb', 256, 128, (d, r, w, h) => {
    d.fillStyle = '#e9e9e9';
    d.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      d.fillStyle = 'rgba(0,0,0,.16)';
      d.fillRect(x, 0, 5, h);
      d.fillStyle = 'rgba(255,255,255,.55)';
      d.fillRect(x + 5, 0, 3, h);
    }
    const g = d.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,.28)');
    g.addColorStop(0.3, 'rgba(0,0,0,0)');
    g.addColorStop(0.62, 'rgba(255,255,255,.18)');
    g.addColorStop(1, 'rgba(0,0,0,.22)');
    d.fillStyle = g;
    d.fillRect(0, 0, w, h);
    speck(d, r, w, h, 2600, 2.2, 0.34, 0.3);
    for (let i = 0; i < 38; i++) {
      d.strokeStyle = `rgba(20,20,22,${0.1 + r() * 0.26})`;
      d.lineWidth = 1 + r() * 5;
      const x = r() * w,
        y = r() * r() * h * 0.6;
      d.beginPath();
      d.moveTo(x, y);
      d.lineTo(x + 20 + r() * 60, y + r() * 10 - 5);
      d.stroke();
    }
    for (const x of [0, 128]) {
      d.fillStyle = 'rgba(0,0,0,.55)';
      d.fillRect(x, 0, 3, h);
      d.fillStyle = 'rgba(255,255,255,.4)';
      d.fillRect(x + 3, 0, 2, h);
    }
  });
const paintTex = () =>
  skinTex('paint', 256, 256, (d, r, w, h) => {
    d.fillStyle = '#e6e6e6';
    d.fillRect(0, 0, w, h);
    speck(d, r, w, h, 9000, 2.4, 0.3, 0.5);
    for (let i = 0; i < 60; i++) {
      d.fillStyle = `rgba(${r() < 0.6 ? '0,0,0' : '255,255,255'},${0.03 + r() * 0.07})`;
      d.beginPath();
      d.ellipse(r() * w, r() * h, 8 + r() * 40, 4 + r() * 16, r() * 3, 0, 7);
      d.fill();
    }
  });
const gravelTex = () =>
  skinTex('gravel', 256, 256, (d, r, w, h) => {
    d.fillStyle = '#d2d2d2';
    d.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const x = r() * w,
        y = r() * h,
        R = 1 + r() * 2.8,
        v = (150 + r() * 105) | 0;
      d.fillStyle = 'rgba(60,40,20,.35)';
      d.beginPath();
      d.arc(x + 1, y + 1.4, R, 0, 7);
      d.fill();
      d.fillStyle = `rgb(${v},${v},${v})`;
      d.beginPath();
      d.arc(x, y, R, 0, 7);
      d.fill();
    }
  });
const paveTex = () =>
  skinTex('pave', 256, 256, (d, r, w, h) => {
    d.fillStyle = '#dcdcdc';
    d.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64)
      for (let x = -32; x < w; x += 64) {
        const o = ((y / 64) % 2) * 32,
          v = (200 + r() * 45) | 0;
        d.fillStyle = `rgb(${v},${v},${v})`;
        d.fillRect(x + o + 2, y + 2, 60, 60);
      }
    speck(d, r, w, h, 3500, 2, 0.25, 0.3);
  });
const groundTex = kind =>
  skinTex('ground-' + kind, 512, 512, (d, r, w, h) => {
    d.fillStyle = '#dedede';
    d.fillRect(0, 0, w, h);
    if (kind === 'grass') {
      d.fillStyle = 'rgba(0,0,0,.09)';
      d.fillRect(0, 0, w / 2, h);
      for (let i = 0; i < 14000; i++) {
        const x = r() * w,
          y = r() * h,
          v = r();
        d.strokeStyle = v < 0.5 ? `rgba(0,0,0,${0.1 + r() * 0.22})` : `rgba(255,255,230,${0.15 + r() * 0.4})`;
        d.lineWidth = 1 + r();
        d.beginPath();
        d.moveTo(x, y);
        d.lineTo(x + r() * 4 - 2, y - 2 - r() * 6);
        d.stroke();
      }
    } else if (kind === 'sand') {
      for (let y = 0; y < h; y += 18) {
        d.strokeStyle = 'rgba(120,80,30,.14)';
        d.lineWidth = 5;
        d.beginPath();
        for (let x = 0; x <= w; x += 16) d.lineTo(x, y + Math.sin((x / w) * Math.PI * 6 + y) * 6);
        d.stroke();
      }
      speck(d, r, w, h, 12000, 2, 0.2, 0.5);
    } else {
      for (let y = 0; y < h; y += 42)
        for (let x = 0; x < w; x += 42) {
          d.fillStyle = `rgba(0,0,0,${r() * 0.1})`;
          d.fillRect(x, y, 41, 41);
          d.fillStyle = 'rgba(0,0,0,.16)';
          d.fillRect(x, y, 42, 2);
          d.fillRect(x, y, 2, 42);
        }
      speck(d, r, w, h, 8000, 2, 0.22, 0.3);
    }
    for (let i = 0; i < 70; i++) {
      d.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,220'},${0.03 + r() * 0.06})`;
      d.beginPath();
      d.ellipse(r() * w, r() * h, 14 + r() * 46, 10 + r() * 30, r() * 3, 0, 7);
      d.fill();
    }
  });
const waterTex = () =>
  skinTex('water', 256, 256, (d, r, w, h) => {
    d.fillStyle = '#cfcfcf';
    d.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = r() * w,
        y = r() * h,
        l = 8 + r() * 26;
      d.strokeStyle =
        r() < 0.55 ? `rgba(255,255,255,${0.15 + r() * 0.5})` : `rgba(0,0,0,${0.06 + r() * 0.14})`;
      d.lineWidth = 1 + r() * 2;
      d.beginPath();
      d.moveTo(x, y);
      d.quadraticCurveTo(x + l / 2, y - 2 - r() * 4, x + l, y);
      d.stroke();
    }
  });
// flat textured ribbon along the lap; uv u counts tiles of `unit` samples, v runs across
function ribbonFlat(cols, unit, tex, color) {
  const v = [],
    c = [],
    uv = [],
    tint = SKIES[env.time].tint;
  for (let i = 0; i < N; i++) {
    const h = new THREE.Color(color(i)).multiplyScalar(tint);
    for (let j = 0; j + 1 < cols.length; j++) {
      const [o0, y0, k0] = cols[j],
        [o1, y1, k1] = cols[j + 1],
        q = [
          [at(i, o0, y0), i / unit, j / (cols.length - 1), k0],
          [at(i, o1, y1), i / unit, (j + 1) / (cols.length - 1), k1],
          [at(i + 1, o0, y0), (i + 1) / unit, j / (cols.length - 1), k0],
          [at(i + 1, o1, y1), (i + 1) / unit, (j + 1) / (cols.length - 1), k1]
        ];
      for (const n of [0, 1, 2, 1, 3, 2]) {
        const [p, a, b, k] = q[n];
        v.push(p.x, p.y, p.z);
        uv.push(a, b);
        c.push(h.r * k, h.g * k, h.b * k);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, basic(0xffffff, { vertexColors: true, map: tex, side: THREE.DoubleSide }));
  m.frustumCulled = false;
  world.add(m);
}
// ground, sand, paving and sea get their grain once the world is built
function dressWorld() {
  const paved = ['monaco', 'singapore', 'vegas', 'baku', 'yas', 'madring'].includes(TR.venue),
    kind = paved ? 'pave' : TR.theme === 'desert' || TR.venue === 'zandvoort' ? 'sand' : 'grass';
  for (const o of world.children) {
    const g = o.geometry;
    if (!g || !o.userData.surface) continue;
    const p = g.attributes.position,
      uv = new Float32Array(p.count * 2),
      flatPlane = !!g.parameters,
      sea = o.userData.surface === 'sea',
      size = sea ? 34 : kind === 'grass' ? 26 : 20;
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / size;
      uv[i * 2 + 1] = (flatPlane ? p.getY(i) : p.getZ(i)) / size;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const t = sea ? waterTex() : groundTex(kind);
    o.material.map = t;
    o.material.color.multiplyScalar(kind === 'sand' ? 0.86 : 0.8);
    if (!sea && kind !== 'pave') groundPatches(o);
    o.material.needsUpdate = true;
    if (sea) anim.push(n => t.offset.set(n * 0.012, n * 0.02));
  }
}
function facadeTex(style, night) {
  return skinTex('facade-' + style + (night ? 'n' : ''), 256, 256, (d, r, w, h) => {
    const lit = () => night && r() < 0.5;
    if (style === 'glass') {
      d.fillStyle = night ? '#141a34' : '#dfe9f2';
      d.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          const g = d.createLinearGradient(x, y, x + 32, y + 32);
          if (lit()) {
            g.addColorStop(0, '#ffe6a8');
            g.addColorStop(1, '#e8b45e');
          } else {
            const v = (r() * 30) | 0;
            g.addColorStop(0, night ? '#263058' : `rgb(${150 + v},${186 + v},${214 + v})`);
            g.addColorStop(1, night ? '#18203e' : `rgb(${70 + v},${104 + v},${142 + v})`);
          }
          d.fillStyle = g;
          d.fillRect(x + 2, y + 5, 28, 25);
        }
        d.fillStyle = night ? '#2a3358' : '#f4f7fa';
        d.fillRect(0, y, w, 4);
      }
    } else {
      d.fillStyle = night ? '#2a2440' : '#f2efe9';
      d.fillRect(0, 0, w, h);
      speck(d, r, w, h, 2600, 3, 0.1, 0.3);
      for (let f = 0; f < 4; f++) {
        const y = f * 64;
        d.fillStyle = night ? '#3a3454' : '#ffffff';
        d.fillRect(0, y, w, 5);
        d.fillStyle = 'rgba(0,0,0,.22)';
        d.fillRect(0, y + 5, w, 3);
        for (let b = 0; b < 4; b++) {
          const x = b * 64 + 16,
            on = lit();
          d.fillStyle = 'rgba(0,0,0,.2)';
          d.fillRect(x - 3, y + 14, 38, 42);
          d.fillStyle = night ? '#4a4462' : '#fbfaf6';
          d.fillRect(x - 2, y + 13, 36, 40);
          const g = d.createLinearGradient(x, y + 15, x + 30, y + 50);
          g.addColorStop(0, on ? '#ffe9b0' : night ? '#20203a' : '#9fc0d8');
          g.addColorStop(1, on ? '#f0b860' : night ? '#14142a' : '#2e4a64');
          d.fillStyle = g;
          d.fillRect(x + 1, y + 16, 30, 34);
          d.fillStyle = night ? '#4a4462' : '#e8e4da';
          d.fillRect(x + 15, y + 16, 2, 34);
          d.fillRect(x + 1, y + 30, 30, 2);
          if ((f + b) % 3 === 0) {
            d.fillStyle = night ? '#181428' : '#5a5e68';
            d.fillRect(x - 7, y + 52, 46, 3);
            for (let k = x - 6; k < x + 38; k += 6) d.fillRect(k, y + 40, 2, 13);
            d.fillRect(x - 7, y + 39, 46, 2);
          } else {
            d.fillStyle = 'rgba(0,0,0,.28)';
            d.fillRect(x - 4, y + 53, 40, 4);
            if (r() < 0.5) {
              d.fillStyle = ['#3f7a5a', '#3a6a9a', '#8a4a3a'][(r() * 3) | 0];
              if (night) d.fillStyle = '#2a2a3a';
              d.fillRect(x - 10, y + 15, 8, 36);
              d.fillRect(x + 34, y + 15, 8, 36);
            }
          }
        }
      }
    }
  });
}
// a box whose facade repeats at a fixed floor height, with a plain roof
function tower_(w, h, d, style, color, x, y, z, parent = world) {
  const geo = new THREE.BoxGeometry(w, h, d),
    uv = geo.attributes.uv,
    night = env.time === 'night';
  for (let i = 0; uv && i < uv.count; i++) {
    const face = (i / 4) | 0;
    if (face === 2 || face === 3) {
      uv.setXY(i, 0.02, 0.985);
      continue;
    }
    uv.setXY(
      i,
      (uv.getX(i) * Math.max(1, Math.round((face < 2 ? d : w) / 2.4))) / 4,
      (uv.getY(i) * Math.max(1, Math.round(h / 2.8))) / 4
    );
  }
  const map = facadeTex(style, night),
    m = new THREE.Mesh(geo, night ? basic(0xffffff, { map }) : new THREE.MeshLambertMaterial({ map, color }));
  m.position.set(x, y + h / 2, z);
  parent.add(m);
  return m;
}
const roofTex = () =>
  skinTex('corrugated', 64, 128, (d, r, w, h) => {
    d.fillStyle = '#e8e8e8';
    d.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      d.fillStyle = 'rgba(0,0,0,.22)';
      d.fillRect(0, y, w, 3);
      d.fillStyle = 'rgba(255,255,255,.6)';
      d.fillRect(0, y + 4, w, 2);
    }
    for (let i = 0; i < 300; i++) {
      d.fillStyle = `rgba(60,40,20,${r() * 0.12})`;
      d.fillRect(r() * w, r() * h, 2, 1 + r() * 6);
    }
  });
let truss_;
const trussMat = () =>
  truss_ ||
  (truss_ = (() => {
    const t = skinTex('truss', 128, 64, (d, r, w, h) => {
      d.clearRect(0, 0, w, h);
      d.strokeStyle = '#d5d9e2';
      d.lineWidth = 7;
      d.strokeRect(0, 4, w, h - 8);
      d.lineWidth = 4;
      d.beginPath();
      d.moveTo(0, h - 6);
      d.lineTo(w / 2, 6);
      d.lineTo(w, h - 6);
      d.moveTo(w / 2, 6);
      d.lineTo(w / 2, h - 6);
      d.stroke();
    });
    return basic(0xbfc4ce, { map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  })());
// the open steel framework under the seats, as seen from either end of a stand
function standEnd(g, x, back, tall, z, team) {
  const t = skinTex('scaffold', 256, 256, (d, r, w, h) => {
    const bg = d.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#4a4d58');
    bg.addColorStop(1, '#1c1e25');
    d.fillStyle = bg;
    d.fillRect(0, 0, w, h);
    d.strokeStyle = '#9da4b2';
    d.lineWidth = 3;
    for (let i = 0; i < w; i += 51)
      for (let j = h; j > 0; j -= 64) {
        d.beginPath();
        d.moveTo(i, j);
        d.lineTo(i + 51, j - 64);
        d.moveTo(i + 51, j);
        d.lineTo(i, j - 64);
        d.stroke();
      }
    d.lineWidth = 7;
    d.strokeStyle = '#c3c9d4';
    for (let i = 2; i < w; i += 51) {
      d.beginPath();
      d.moveTo(i, 0);
      d.lineTo(i, h);
      d.stroke();
    }
    for (let j = 62; j < h; j += 64) {
      d.lineWidth = 5;
      d.beginPath();
      d.moveTo(0, j);
      d.lineTo(w, j);
      d.stroke();
    }
    d.fillStyle = '#7b818e';
    for (let k = 0; k < 12; k++) d.fillRect(120 + k * 9, h - 12 - k * 13, 16, 6);
  });
  const v = [
      [x(0.2), 0],
      [x(back), 0],
      [x(back), tall],
      [x(0.2), 1.6]
    ],
    pos = [],
    uv = [];
  for (const i of [0, 1, 2, 0, 2, 3]) {
    pos.push(v[i][0], v[i][1], z);
    uv.push(Math.abs(v[i][0]) / 11, v[i][1] / 11);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  g.add(
    new THREE.Mesh(geo, basic(env.time === 'night' ? 0x7a80a0 : 0xffffff, { map: t, side: THREE.DoubleSide }))
  );
  const rail = box(0.12, 0.12, 0.34, 0xe8ebf0, x(0.2), 2.1, z, g);
  const cap = new THREE.BufferGeometry(),
    dx = x(back) - x(0.2),
    dy = tall - 1.6,
    len = Math.hypot(dx, dy),
    m = box(len, 0.34, 0.42, team, (x(back) + x(0.2)) / 2, (tall + 1.6) / 2 + 0.12, z, g);
  m.rotation.z = Math.atan(dy / dx);
}
// the outer face: concrete bays, windows, gates and a painted band
function standBack(g, x, back, tall, team) {
  const t = skinTex('standwall', 512, 256, (d, r, w, h) => {
    d.fillStyle = '#d9d6ce';
    d.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      d.fillStyle = `rgba(40,35,30,${r() * 0.1})`;
      d.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 8);
    }
    for (let i = 0; i < w; i += 64) {
      d.fillStyle = 'rgba(0,0,0,.28)';
      d.fillRect(i, 0, 5, h);
      d.fillStyle = 'rgba(255,255,255,.5)';
      d.fillRect(i + 5, 0, 3, h);
      for (const y of [34, 104]) {
        const gr = d.createLinearGradient(0, y, 0, y + 40);
        gr.addColorStop(0, '#26344c');
        gr.addColorStop(1, '#6b88a8');
        d.fillStyle = gr;
        d.fillRect(i + 14, y, 42, 40);
        d.fillStyle = '#e8e8e2';
        d.fillRect(i + 34, y, 3, 40);
        d.fillRect(i + 12, y + 40, 46, 5);
      }
      d.fillStyle = i % 192 === 0 ? '#2a2622' : '#b7b2a8';
      d.fillRect(i + 16, 186, 38, 70);
    }
    d.fillStyle = 'rgba(0,0,0,.2)';
    d.fillRect(0, 164, w, 8);
  });
  for (const off of [0.28, -0.28]) {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(28.6, tall - 0.8),
      new THREE.MeshLambertMaterial({ map: t })
    );
    p.rotation.y = (Math.PI / 2) * Math.sign(x(1)) * Math.sign(off);
    p.position.set(x(back) + off * Math.sign(x(1)), (tall - 0.8) / 2, 0);
    g.add(p);
  }
  box(0.62, 0.5, 28.7, team, x(back), tall - 0.35, 0, g);
}
function pitFront(g, s, len, team) {
  const t = skinTex('pit', 512, 192, (d, r, w, h) => {
    d.fillStyle = '#d5d3cd';
    d.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 166;
      const gr = d.createLinearGradient(0, 30, 0, h);
      gr.addColorStop(0, '#14151b');
      gr.addColorStop(1, '#3a3d46');
      d.fillStyle = gr;
      d.fillRect(x, 30, 150, 162);
      d.fillStyle = 'rgba(255,255,255,.85)';
      for (let k = 0; k < 4; k++) d.fillRect(x + 12 + k * 35, 36, 22, 4);
      for (let k = 0; k < 5; k++) {
        d.fillStyle = ['#9aa1ad', '#6c7380', '#b4bac4'][(r() * 3) | 0];
        const bx_ = x + 8 + k * 28;
        d.fillRect(bx_, 92, 25, 34);
        d.fillStyle = 'rgba(0,0,0,.35)';
        for (let j = 98; j < 122; j += 8) d.fillRect(bx_ + 3, j, 19, 2);
      }
      for (let k = 0; k < 3; k++) {
        d.fillStyle = '#10131c';
        d.fillRect(x + 20 + k * 44, 62, 34, 22);
        d.fillStyle = '#4fb4e8';
        d.fillRect(x + 22 + k * 44, 64, 30, 18);
      }
      for (const tx of [x + 10, x + 118])
        for (let j = 0; j < 4; j++) {
          d.fillStyle = '#0b0b0e';
          d.beginPath();
          d.roundRect(tx, 174 - j * 13, 30, 12, 5);
          d.fill();
          d.fillStyle = '#e8d24a';
          d.fillRect(tx + 3, 179 - j * 13, 24, 2);
        }
      for (const cx of [x + 52, x + 92]) {
        d.fillStyle = '#e9e9ee';
        d.fillRect(cx - 6, 138, 12, 24);
        d.fillStyle = '#22242c';
        d.fillRect(cx - 6, 162, 5, 28);
        d.fillRect(cx + 1, 162, 5, 28);
        d.fillStyle = '#c68a63';
        d.beginPath();
        d.arc(cx, 132, 6, 0, 7);
        d.fill();
      }
      d.fillStyle = '#b9bcc3';
      d.fillRect(x, 30, 150, 8);
    }
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(len, 3.9),
    basic(env.time === 'night' ? 0xd8dcf0 : 0xffffff, { map: t, side: THREE.DoubleSide })
  );
  face.position.set(s * 3.53, 1.95, 0);
  face.rotation.y = (s * Math.PI) / 2;
  g.add(face);
  box(0.14, 0.34, len, team, s * 3.6, 3.8, 0, g);
}
// a flag is a sheet of cloth: ripples grow away from the pole, the free end sags, folds are shaded
const clothArt = new WeakMap();
function cloth(draw, w, h, parent, x, y, z, phase, amp = 1) {
  const NX = w < 2 ? 10 : 18,
    NY = w < 2 ? 4 : 8,
    geo = new THREE.PlaneGeometry(w, h, NX, NY);
  geo.translate(w / 2, 0, 0);
  const pos = geo.attributes.position,
    rest = Float32Array.from(pos.array),
    col = new Float32Array(pos.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  let tex = clothArt.get(draw);
  if (!tex)
    clothArt.set(
      draw,
      (tex = canvasTex(192, 128, d => {
        d.save();
        d.scale(3, 128 / 44);
        draw(d);
        d.restore();
        for (let px = 0; px < 192; px += 2) {
          d.fillStyle = `rgba(255,255,255,${0.035 + 0.03 * Math.sin(px * 0.9)})`;
          d.fillRect(px, 0, 1, 128);
        }
        const g = d.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, 'rgba(255,255,255,.14)');
        g.addColorStop(0.5, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,.2)');
        d.fillStyle = g;
        d.fillRect(0, 0, 192, 128);
        d.strokeStyle = 'rgba(0,0,0,.35)';
        d.lineWidth = 3;
        d.strokeRect(0, 0, 192, 128);
        d.fillStyle = 'rgba(235,235,235,.95)';
        d.fillRect(0, 0, 5, 128);
      }))
    );
  const m = new THREE.Mesh(geo, basic(0xffffff, { map: tex, side: THREE.DoubleSide, vertexColors: true }));
  m.position.set(x, y, z);
  m.frustumCulled = false;
  parent.add(m);
  const A = amp * h * 0.2;
  const wave = t => {
    for (let i = 0; i < pos.count; i++) {
      const u = rest[i * 3] / w,
        v = rest[i * 3 + 1] / h,
        a = u * 9.5 - t * 7.2 + phase + v * 1.6,
        b = u * 17 - t * 11 + phase * 2 - v * 3;
      const rip = Math.sin(a) + 0.35 * Math.sin(b),
        slope = Math.cos(a) * 9.5 + 0.35 * Math.cos(b) * 17;
      pos.array[i * 3] = rest[i * 3] * (1 - 0.05 * u * (1 + Math.sin(t * 2.1 + phase)));
      pos.array[i * 3 + 1] =
        rest[i * 3 + 1] -
        u * u * h * (0.16 + 0.07 * Math.sin(t * 1.7 + phase)) +
        Math.sin(a * 0.8 + 1) * u * h * 0.05;
      pos.array[i * 3 + 2] = rip * A * Math.min(1, u * 1.5);
      const sh = Math.max(0.5, Math.min(1.12, 0.86 + slope * 0.022 * Math.min(1, u * 2.5) + v * 0.08));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh;
    }
    pos.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  wave(0);
  anim.push(wave);
  return m;
}
// pole with a foot, a taper and a gilt finial
function mast(parent, x, z, h, r) {
  const metal = new THREE.MeshPhongMaterial({ color: 0xd5dae2, shininess: 90, specular: 0xffffff });
  const add = (g, m, y) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  add(new THREE.CylinderGeometry(r * 0.6, r, h, 10), metal, h / 2);
  add(
    new THREE.CylinderGeometry(r * 2.6, r * 3, 0.35, 12),
    new THREE.MeshPhongMaterial({ color: 0x6f737c }),
    0.17
  );
  add(
    new THREE.SphereGeometry(r * 1.7, 10, 8),
    new THREE.MeshPhongMaterial({ color: 0xd9b24a, shininess: 110, specular: 0xfff0c0 }),
    h + r * 1.2
  );
}
const standFlags = [];
const standFlag = i =>
  standFlags[i] ||
  (standFlags[i] = d => {
    const c = ['#d5202f', '#1f5fd0', '#f2b705', '#ffffff', '#168a4a', '#ff6a00', '#7b2ff7'][i];
    d.fillStyle = c;
    d.fillRect(0, 0, 64, 44);
    d.fillStyle = i === 3 ? '#d5202f' : '#ffffff';
    d.fillRect(0, 17, 64, 10);
  });
const marshalFlag = d => {
  d.fillStyle = '#ffd400';
  d.fillRect(0, 0, 64, 44);
};
function finishLine() {
  const v = [],
    c = [],
    tint = SKIES[env.time].tint,
    cols = Math.round((W * 2) / 0.56),
    cw = (W * 2) / cols,
    rows = 2,
    len = cw / DS,
    white = new THREE.Color(0xf4f4f0).multiplyScalar(tint),
    black = new THREE.Color(0x0d0d11).multiplyScalar(tint),
    edge = 0.2 / DS;
  const quad = (s0, s1, a, b, h) => {
    const q = [at(s0, a, 0.075), at(s0, b, 0.075), at(s1, a, 0.075), at(s1, b, 0.075)];
    for (const k of [0, 1, 2, 1, 3, 2]) {
      v.push(q[k].x, q[k].y, q[k].z);
      c.push(h.r, h.g, h.b);
    }
  };
  // split a square where it crosses a road sample, so it follows every bend and crest
  const cell = (s0, s1, a, b, h) => {
    const m = Math.floor(s0) + 1;
    if (m < s1 - 1e-6) {
      quad(s0, m, a, b, h);
      quad(m, s1, a, b, h);
    } else quad(s0, s1, a, b, h);
  };
  for (let i = 0; i < cols; i++) {
    const a = -W + i * cw,
      b = a + cw;
    cell(0, edge, a, b, white);
    for (let r = 0; r < rows; r++)
      cell(
        edge + r * len,
        edge + (r + 1) * len,
        a,
        b,
        (i + r) % 2 ? black : white.clone().multiplyScalar(0.93 + (0.07 * ((i * 7 + r * 3) % 5)) / 4)
      );
    cell(edge + rows * len, edge * 2 + rows * len, a, b, white);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  world.add(new THREE.Mesh(g, basic(0xffffff, { vertexColors: true, side: THREE.DoubleSide })));
}
// Asphalt: tiling stone grain, a rubbered-in racing line, dusty edges, patches and skid marks
let tarTex;
function asphalt() {
  if (tarTex) return tarTex;
  const S_ = 512,
    c = document.createElement('canvas');
  c.width = c.height = S_;
  const d = c.getContext('2d');
  let q = 29;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  d.fillStyle = '#c4c4c4';
  d.fillRect(0, 0, S_, S_);
  const wrap = (x, y, m, f) => {
    for (const ox of [-S_, 0, S_])
      for (const oy of [-S_, 0, S_])
        if (x + ox > -m && x + ox < S_ + m && y + oy > -m && y + oy < S_ + m) f(x + ox, y + oy);
  };
  for (let i = 0; i < 130; i++) {
    const x = r() * S_,
      y = r() * S_,
      R = 14 + r() * 46,
      g = r() < 0.5 ? '70,70,70' : '255,255,255',
      a = 0.05 + r() * 0.07;
    wrap(x, y, R, (X, Y) => {
      d.fillStyle = `rgba(${g},${a})`;
      d.beginPath();
      d.ellipse(X, Y, R, R * 0.7, i, 0, 7);
      d.fill();
    });
  }
  for (let i = 0; i < 11000; i++) {
    const x = r() * S_,
      y = r() * S_,
      R = 0.6 + r() * r() * 1.9,
      v = r() < 0.55 ? (135 + r() * 45) | 0 : (205 + r() * 38) | 0;
    wrap(x, y, 5, (X, Y) => {
      d.fillStyle = 'rgba(60,60,60,.38)';
      d.beginPath();
      d.arc(X + 1, Y + 1.2, R, 0, 7);
      d.fill();
      d.fillStyle = `rgb(${v},${v},${v})`;
      d.beginPath();
      d.arc(X, Y, R, 0, 7);
      d.fill();
    });
  }
  d.strokeStyle = 'rgba(45,45,45,.42)';
  d.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) {
    let x = 60 + r() * 390,
      y = 60 + r() * 390;
    d.beginPath();
    d.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += r() * 24 - 12;
      y += r() * 20 - 4;
      d.lineTo(x, y);
    }
    d.stroke();
  }
  tarTex = new THREE.CanvasTexture(c);
  tarTex.wrapS = tarTex.wrapT = THREE.RepeatWrapping;
  tarTex.anisotropy =
    R.capabilities && R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : 8;
  return tarTex;
}
function road(wet) {
  const tint = SKIES[env.time].tint,
    COLS = 16,
    reps = Math.round(LEN / 7),
    base = new THREE.Color(wet ? 0x4a4e5a : 0x7e7b83).multiplyScalar(tint),
    v = [],
    c = [],
    uv = [];
  const line = P.map((p, i) => {
    let a = 0;
    for (let j = -18; j <= 18; j += 3) a += K[mod(i + j)];
    return Math.max(-1, Math.min(1, (a / 13) * 38)) * (W - 2.2);
  });
  const shade = (i, x) => {
    const d = x - line[i],
      rubber = Math.exp((-d * d) / 5) * 0.2 + Math.exp(-((Math.abs(d) - 0.95) ** 2) * 5) * 0.09,
      edge = Math.max(0, (Math.abs(x) - W + 2.2) / 2.2) * 0.16,
      t = (i / N) * Math.PI * 2;
    return 1 - rubber + edge + Math.sin(t * 23 + x * 0.5) * 0.035 + Math.sin(t * 61 - x * 1.3) * 0.025;
  };
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    for (let n = 0; n < COLS; n++) {
      const a = -W + (2 * W * n) / COLS,
        b = -W + (2 * W * (n + 1)) / COLS,
        q = [
          [i, a, i / N],
          [i, b, i / N],
          [j, a, (i + 1) / N],
          [j, b, (i + 1) / N]
        ];
      for (const k of [0, 1, 2, 1, 3, 2]) {
        const [m, x, f] = q[k],
          p = at(m, x, 0),
          h = shade(m, x);
        v.push(p.x, p.y, p.z);
        c.push(base.r * h, base.g * h, base.b * h);
        uv.push(x / 7, f * reps);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  world.add(
    new THREE.Mesh(g, basic(0xffffff, { map: asphalt(), vertexColors: true, side: THREE.DoubleSide }))
  );
  // skid marks into the tighter corners
  const sv = [];
  let last = -99,
    q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 30; i < N - 10; i++) {
    if (Math.abs(K[i]) < 0.016 || Math.abs(K[i - 6]) >= 0.016 || i - last < 30) continue;
    last = i;
    for (let m = 0; m < 3; m++) {
      const off = line[i] * (0.2 + r() * 0.6) + (r() - 0.5) * 2.5,
        from = i - 14 - ((r() * 8) | 0),
        len = 12 + ((r() * 12) | 0),
        bend = (r() - 0.5) * 2;
      for (const tw of [-0.9, 0.9])
        for (let n = 0; n < len; n++) {
          const A = mod(from + n),
            B = mod(from + n + 1),
            o = k => Math.max(-W + 0.6, Math.min(W - 0.6, off + tw + bend * (k / len) ** 2)),
            w = 0.17 * Math.min(1, (n + 1) / 4, (len - n) / 3),
            p = [
              at(A, o(n) - w, 0.015),
              at(A, o(n) + w, 0.015),
              at(B, o(n + 1) - w, 0.015),
              at(B, o(n + 1) + w, 0.015)
            ];
          for (const k of [0, 1, 2, 1, 3, 2]) sv.push(p[k].x, p[k].y, p[k].z);
        }
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
  world.add(
    new THREE.Mesh(
      sg,
      basic(0x0c0c0f, {
        transparent: true,
        opacity: wet ? 0.16 : 0.27,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    )
  );
}

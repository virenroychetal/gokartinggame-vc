// GoKarto: Landmarks that make each circuit look like its country
function venue() {
  sights = [];
  const v = TR.venue,
    night = env.time === 'night',
    cx = P.reduce((a, p) => a + p.x, 0) / N,
    cz = P.reduce((a, p) => a + p.z, 0) / N,
    xs = P.map(p => p.x),
    zs = P.map(p => p.z),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    z0 = Math.min(...zs),
    z1 = Math.max(...zs);
  const G = (x, y, z, parent = world) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const lit = (c, o) => basic(c, o),
    shine = (c, o = {}) =>
      new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: 70, specular: 0x666677 }, o));
  const M_ = (geo, m, x, y, z, parent) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const reserve = (p, r) => {
    for (let x = -r; x <= r; x += 9) for (let z = -r; z <= r; z += 9) used.push(new V(p.x + x, 0, p.z + z));
  };
  // a clear plot beside the circuit, as near as possible to the given fraction of the lap, facing the road
  const plot = (frac, rad, gap = 10) => {
    const c = Math.floor(frac * N);
    for (let k = 0; k < N / 2; k += 5)
      for (const d of [k, -k])
        for (const s of [-1, 1])
          for (const far of [0, 14, 30]) {
            const i = mod(c + d),
              p = at(i, s * (W + M + gap + rad + far), 0);
            p.y = 0;
            if (
              onRamp(i, 12) ||
              !clear_(p, W + M + rad + 4) ||
              stands.some(u => Math.hypot(u.x - p.x, u.z - p.z) < rad + 19) ||
              !free(p, rad * 0.8)
            )
              continue;
            reserve(p, rad);
            const q = at(i, 0),
              g = G(p.x, 0, p.z);
            g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
            g.userData.i = i;
            sights.push(g);
            return g;
          }
    return null;
  };
  // somewhere on the skyline, well outside the circuit
  const horizon = (dx, dz, far = 110) => {
    const g = G(dx < 0 ? x0 - far : dx > 0 ? x1 + far : cx, 0, dz < 0 ? z0 - far : dz > 0 ? z1 + far : cz);
    g.rotation.y = Math.atan2(cx - g.position.x, cz - g.position.z);
    reserve(g.position, 30);
    sights.push(g);
    return g;
  };
  // the biggest open ground inside the loop, for lakes
  const lake = (colour, max = 70) => {
    let best = null,
      br = 0;
    for (let x = x0; x < x1; x += 14)
      for (let z = z0; z < z1; z += 14) {
        let d = 1e9;
        for (let j = 0; j < N; j += 3) d = Math.min(d, Math.hypot(P[j].x - x, P[j].z - z));
        if (d > br && !stands.some(u => Math.hypot(u.x - x, u.z - z) < d * 0.7)) {
          br = d;
          best = [x, z];
        }
      }
    const r = Math.min(max, br - W - M - 6);
    if (!best || r < 12) return;
    const m = flat(new THREE.CircleGeometry(r, 40), mat(night ? 0x123a63 : colour), best[0], 0.03, best[1]);
    reserve(new V(best[0], 0, best[1]), r * 0.8);
    for (let i = 0; i < 5; i++) {
      const b = G(best[0] + (rnd() - 0.5) * r, 0.2, best[1] + (rnd() - 0.5) * r);
      box(1, 0.6, 3, 0xf4f4f4, 0, 0.3, 0, b);
      box(0.1, 3, 0.1, 0xdddddd, 0, 1.8, 0, b);
      anim.push(t => {
        b.position.y = 0.2 + Math.sin(t + i) * 0.12;
        b.rotation.y = t * 0.08 + i;
      });
    }
  };
  const skyline = (dx, dz, n, cols, hmin, hmax, far = 150) => {
    const g = horizon(dx, dz, far),
      glassy = cols.some(c => new THREE.Color(c).b > new THREE.Color(c).r);
    for (let i = 0; i < n; i++) {
      const h = hmin + rnd() * (hmax - hmin),
        w = 8 + rnd() * 9,
        x = (i - n / 2) * 13 + rnd() * 5,
        z = -rnd() * 45,
        style = glassy || i % 4 === 0 ? 'glass' : 'flats',
        c = cols[i % cols.length],
        top = rnd() < 0.55 ? h * 0.16 : 0;
      tower_(w, h - top, w, style, c, x, 0, z, g);
      if (top) tower_(w * 0.66, top, w * 0.66, style, c, x, h - top, z, g);
      box(w * 0.3, 2, w * 0.3, 0x8a8f99, x, h + 1, z, g);
      if (i % 3 === 0) box(0.25, 7, 0.25, 0x555a66, x, h + 5, z, g);
    }
    return g;
  };
  const tower = (g, prof, m, segs = 20) =>
    M_(
      new THREE.LatheGeometry(
        prof.map(a => new THREE.Vector2(...a)),
        segs
      ),
      m,
      0,
      0,
      0,
      g
    );
  const flagPole = (g, x, draw) => {
    mast(g, x, 0, 10.2, 0.13);
    cloth(draw, 4.2, 2.7, g, x + 0.12, 8.6, 0, x * 0.9);
  };
  const bands = cols => d =>
    cols.forEach((c, i) => {
      d.fillStyle = c;
      d.fillRect(0, (i * 44) / cols.length, 64, 44 / cols.length + 1);
    });
  const flagsAt = (frac, draw) => {
    const g = plot(frac, 9, 4);
    if (g) for (const x of [-7, 0, 7]) flagPole(g, x, draw);
  };
  const banner = (frac, text, colour) => {
    const g = plot(frac, 8, 3);
    if (g) {
      for (const x of [-7, 7]) box(0.5, 5, 0.5, 0xdddddd, x, 2.5, 0, g);
      sign(text, colour, 15, 3, g, 0, 5.6, 0, 0);
    }
  };
  const wheel = (g, r) => {
    const w = G(0, r + 6, 0, g),
      spin = G(0, 0, 0, w);
    M_(new THREE.TorusGeometry(r, 0.7, 6, 48), lit(night ? 0xff7ad9 : 0xf4f4f4), 0, 0, 0, spin);
    M_(new THREE.TorusGeometry(r * 0.85, 0.3, 5, 48), lit(0xcfd6e6), 0, 0, 0, spin);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      box(r * 2, 0.25, 0.25, 0xdddddd, 0, 0, 0, spin).rotation.z = a;
      const c = box(3, 3, 2.6, 0, Math.cos(a) * r, Math.sin(a) * r, 0, spin);
      c.material = night ? basic(hex(i)) : mat(hex(i));
    }
    for (const x of [-1, 1]) {
      box(1, r + 8, 1, 0xbbbbbb, x * r * 0.3, -r / 2 - 3, 1.5, w).rotation.z = x * 0.3;
    }
    anim.push(t => (spin.rotation.z = t * 0.12));
  };
  const block = (frac, rad, fn) => {
    const g = plot(frac, rad);
    if (g) fn(g);
  };

  if (v === 'sakhir') {
    block(0.12, 9, g => {
      tower(
        g,
        [
          [5, 0],
          [4, 3],
          [3.4, 26],
          [7, 29],
          [7, 33],
          [2, 35],
          [0, 40]
        ],
        shine(0xf0e2c4)
      );
      for (const y of [30, 31.6])
        M_(
          new THREE.TorusGeometry(7.1, 0.35, 6, 32),
          lit(night ? 0x6ad8ff : 0x6a5a4a),
          0,
          y,
          0,
          g
        ).rotation.x = Math.PI / 2;
    });
    flagsAt(0.6, bands(['#ce1126', '#ffffff', '#ce1126']));
  }
  if (v === 'monza') {
    block(0.55, 30, g => {
      const tar = shine(0x8d8a86, { side: THREE.DoubleSide, shininess: 5 });
      for (let k = -7; k <= 7; k++) {
        const a = k * 0.085,
          s = G(Math.sin(a) * 60, 0, Math.cos(a) * 60 - 72, g);
        s.rotation.y = a;
        const deck = M_(bx(5.3, 0.5, 13), tar, 0, 4.2, 0, s);
        deck.rotation.x = 0.62;
        box(5.3, 8, 0.6, 0xbdb8ae, 0, 4, -5.6, s);
        box(5.3, 0.8, 0.8, 0xd5202f, 0, 8.4, -5.6, s);
      }
    });
    banner(0.3, 'PARCO DEI CIPRESSI', '#0b5c3b');
    flagsAt(0.75, d =>
      ['#009246', '#ffffff', '#ce2b37'].forEach((c, i) => {
        d.fillStyle = c;
        d.fillRect(i * 22, 0, 22, 44);
      })
    );
  }
  if (v === 'monaco') {
    // the casino, the palace on its rock and the tunnel
    block(0.27, 19, g => {
      box(30, 11, 13, 0xf1dcae, 0, 5.5, 0, g);
      box(31, 1, 14, 0xfaf3e0, 0, 11.4, 0, g);
      box(12, 4, 10, 0xf1dcae, 0, 14, 0, g);
      M_(new THREE.SphereGeometry(5.5, 20, 10, 0, 6.3, 0, 1.57), shine(0x4f9a80), 0, 16, 0, g);
      for (const x of [-12, 12]) {
        box(5, 18, 6, 0xf6e6c2, x, 9, 4, g);
        M_(new THREE.SphereGeometry(3.2, 16, 10, 0, 6.3, 0, 1.57), shine(0x4f9a80), x, 18, 4, g);
        M_(new THREE.ConeGeometry(0.5, 3, 8), shine(0xd4af37), x, 22.4, 4, g);
      }
      for (let x = -9; x <= 9; x += 3.6) {
        const w = box(1.6, 4, 0.3, 0, x, 4, 6.6, g);
        w.material = lit(night ? 0xffd98a : 0x3a4a62);
      }
      sign('GRAND CASINO', '#8a6a2a', 15, 1.8, g, 0, 9, 7, 0);
    });
    const r = horizon(-1, 1, 60);
    reserve(r.position, 46);
    {
      const g = new THREE.CylinderGeometry(25, 40, 20, 22, 5).toNonIndexed(),
        p = g.attributes.position,
        h = (x, y, z) => {
          const v =
            Math.sin(Math.round(x * 10) * 1.29 + Math.round(y * 10) * 7.82 + Math.round(z * 10) * 3.77) *
            43758.5;
          return v - Math.floor(v);
        },
        col = new Float32Array(p.count * 3),
        c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k = y > 9.9 ? 1 : 0.86 + h(x, y, z) * 0.3;
        p.setXYZ(i, x * k, y, z * k * 0.72);
      }
      for (let i = 0; i < p.count; i += 3) {
        const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3,
          v = h(p.getX(i), y, p.getZ(i));
        c.set(y > 9.9 ? 0xc9bea6 : v < 0.34 ? 0x5c7a45 : v < 0.62 ? 0x9c8a70 : 0xb0a086).multiplyScalar(
          0.9 + v * 0.2
        );
        for (let n = 0; n < 3; n++) col.set([c.r, c.g, c.b], (i + n) * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      M_(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 0, 10, 0, r);
    }
    for (let i = 0; i < 46; i++) {
      const a = rnd() * 6.283,
        y = 2 + rnd() * 15,
        R = 40 - y * 0.75;
      M_(
        new THREE.IcosahedronGeometry(1.4 + rnd() * 1.6, 0),
        mat([0x3f6b35, 0x4f7d3c, 0x33592e][i % 3]),
        Math.cos(a) * R,
        y,
        Math.sin(a) * R * 0.72,
        r
      );
    }
    box(40, 1.6, 23, 0xd9ccb0, 0, 20.4, 0, r);
    tower_(28, 8, 10, 'flats', 0xf6e3c6, 0, 21, -1, r);
    box(29, 0.8, 11, 0xfbf4e4, 0, 29.3, -1, r);
    box(27, 1.6, 9, 0xb4553a, 0, 30.4, -1, r);
    tower_(8, 12, 11, 'flats', 0xfaead0, 0, 21, 0, r);
    box(9, 0.8, 12, 0xfbf4e4, 0, 33.3, 0, r);
    const cap = M_(new THREE.ConeGeometry(6.6, 4, 4), mat(0xa8482f), 0, 35.7, 0, r);
    cap.rotation.y = Math.PI / 4;
    box(0.25, 6, 0.25, 0xdddddd, 0, 40, 0, r);
    box(3, 1.8, 0.1, 0xd5202f, 1.6, 42, 0, r);
    box(3, 0.9, 0.12, 0xf4f4f4, 1.6, 41.5, 0, r);
    for (const x of [-17, 17]) {
      tower_(7, 13, 8, 'flats', 0xefd8b8, x, 21, 0, r);
      box(7.8, 0.7, 8.8, 0xfbf4e4, x, 34.3, 0, r);
      for (let i = -3; i <= 3; i += 2)
        for (const z of [-3.9, 3.9]) box(1.1, 1.3, 0.7, 0xefd8b8, x + i, 35.3, z, r);
      for (let i = -2; i <= 2; i += 2)
        for (const e of [-3.4, 3.4]) box(0.7, 1.3, 1.1, 0xefd8b8, x + e, 35.3, i * 1.3, r);
    }
    for (let x = -19; x <= 19; x += 2.4) box(1.2, 1, 0.8, 0xe4d8bc, x, 21.6, 11.2, r);
    for (const x of [-11, -7, 7, 11]) {
      box(0.4, 2, 0.4, 0x6b4a2a, x, 22.2, 7, r);
      M_(new THREE.ConeGeometry(1.1, 4, 7), mat(0x2f5a2c), x, 24.6, 7, r);
    }
    flagsAt(0.85, bands(['#ce1126', '#ffffff']));
    block(0.8, 13, g => {
      box(20, 0.5, 11, 0xe9e4d8, 0, 0.25, 0, g);
      box(16, 0.2, 7, 0x35b9e6, 0, 0.55, 0, g);
      for (let z = -1.75; z < 2; z += 1.75) box(16, 0.05, 0.12, 0xffffff, 0, 0.68, z, g);
      box(20, 3, 0.6, 0xf6f2e8, 0, 1.5, -6, g);
      sign('HARBOUR POOL', '#1f6fb0', 12, 1.6, g, 0, 4, -6, 0);
    });
  }
  if (v === 'suzuka') {
    block(0.93, 26, g => wheel(g, 20));
    flagsAt(0.4, d => {
      d.fillStyle = '#fff';
      d.fillRect(0, 0, 64, 44);
      d.fillStyle = '#bc002d';
      d.beginPath();
      d.arc(32, 22, 13, 0, 7);
      d.fill();
    });
  }
  if (v === 'yas') {
    // the hotel that wraps its glowing lattice shell over the circuit
    let at_ = -1;
    for (let i = 110; i < N - 90; i += 4)
      if (
        Math.abs(K[i]) < 0.006 &&
        clear_(at(i, W + M + 16), W + M + 8) &&
        clear_(at(i, -W - M - 16), W + M + 8)
      ) {
        at_ = i;
        if (i > N * 0.55) break;
      }
    if (at_ >= 0) {
      const g = group(at_, 0),
        o = W + M + 13;
      for (const x of [-o, o]) {
        const h = M_(new THREE.CylinderGeometry(7, 7, 13, 24), shine(0x9fc4d8), x, 6.5, 0, g);
        h.scale.z = 2.3;
        for (let y = 3; y < 13; y += 3.2) {
          const f = M_(
            new THREE.TorusGeometry(7.05, 0.18, 4, 36),
            lit(night ? 0xffd98a : 0x34516e),
            x,
            y,
            0,
            g
          );
          f.rotation.x = Math.PI / 2;
          f.scale.y = 2.3;
        }
        reserve(at(at_, x), 12);
      }
      const shell = M_(
        new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        basic(0x66e0ff, { wireframe: true, transparent: true, opacity: 0.85 }),
        0,
        9,
        0,
        g
      );
      shell.scale.set(o + 9, 9, 22);
      anim.push(t => shell.material.color.setHSL((t * 0.05) % 1, 0.8, night ? 0.62 : 0.45));
    }
  }
  if (v === 'spielberg') {
    block(0.42, 20, g => {
      const hide = shine(0x3a3f4a),
        gold = shine(0xd4a836);
      const ring = M_(new THREE.TorusGeometry(17, 1.3, 8, 40, 4.4), shine(0x9aa0ac), 0, 15, -2, g);
      ring.rotation.z = -0.62;
      const body = M_(new THREE.SphereGeometry(1, 20, 14), hide, 0, 11, 0, g);
      body.scale.set(9, 5, 4);
      body.rotation.z = 0.28;
      M_(new THREE.SphereGeometry(3.4, 16, 12), hide, 8.5, 14.5, 0, g);
      const snout = M_(new THREE.CylinderGeometry(1.5, 2.4, 4, 12), hide, 11, 12.6, 0, g);
      snout.rotation.z = -2.2;
      for (const z of [-1, 1]) {
        const h = M_(new THREE.ConeGeometry(0.7, 5, 8), gold, 10, 18, z * 2.6, g);
        h.rotation.set(z * 0.7, 0, -0.6);
      }
      for (const [x, y, r] of [
        [6, 6, 0.35],
        [3, 6, -0.5],
        [-6, 5, 0.45],
        [-8, 5.5, -0.35]
      ]) {
        const l = M_(new THREE.CylinderGeometry(1.1, 0.6, 8, 10), hide, x, y, x > 0 ? 2 : -2, g);
        l.rotation.z = r;
      }
      M_(new THREE.CylinderGeometry(0.25, 0.5, 9, 8), hide, -10, 13, 0, g).rotation.z = 1;
    });
    flagsAt(0.8, bands(['#ed2939', '#ffffff', '#ed2939']));
  }
  if (v === 'baku') {
    // the Old City wall, the Maiden Tower and the three Flame Towers
    const stone = [];
    for (let i = Math.floor(N * 0.3); i < N * 0.52; i += 2)
      for (const s of [-1, 1]) {
        const o = s * (wallOf(i, s) + 2.4),
          p = at(i, o);
        if (!clear_(p, Math.abs(o) - 0.8) || stands.some(u => Math.hypot(u.x - p.x, u.z - p.z) < 19))
          continue;
        const ry = yaw(i);
        stone.push([p.clone().setY(3), ['#cdb084', '#c2a375', '#d6bc92'][i % 3], ry]);
        if (i % 4 === 0) stone.push([p.clone().setY(6.4), '#c2a375', ry]);
        used.push(p);
      }
    const slabs = stone.filter(a => a[0].y < 5),
      merlons = stone.filter(a => a[0].y > 5);
    {
      const stoneMap = skinTex('ashlar', 256, 256, (d, r, w, h) => {
        d.fillStyle = '#8a7a5e';
        d.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 32) {
          let x = -r() * 50;
          while (x < w) {
            const bw = 30 + r() * 44,
              v = (190 + r() * 65) | 0;
            d.fillStyle = `rgb(${v},${v - 6},${v - 20})`;
            d.fillRect(x + 2, y + 2, bw - 3, 29);
            d.fillStyle = 'rgba(255,255,255,.3)';
            d.fillRect(x + 2, y + 2, bw - 3, 3);
            d.fillStyle = 'rgba(0,0,0,.2)';
            d.fillRect(x + 2, y + 27, bw - 3, 4);
            x += bw;
          }
        }
        for (let i = 0; i < 2200; i++) {
          d.fillStyle = `rgba(60,40,20,${r() * 0.22})`;
          d.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
        }
      });
      const wall = () => new THREE.MeshLambertMaterial({ map: stoneMap });
      many(new THREE.BoxGeometry(1.8, 6, DS * 2.1), slabs, wall());
      many(new THREE.BoxGeometry(1.8, 0.9, DS * 1.2), merlons, wall());
    }
    block(0.4, 10, g => {
      tower(
        g,
        [
          [8, 0],
          [7.6, 20],
          [7.9, 21],
          [7.6, 23],
          [6, 23]
        ],
        shine(0xbf9e6e, { shininess: 5 }),
        28
      );
      box(3.4, 22, 8, 0xbf9e6e, 5.6, 11, -2, g);
      for (let y = 4; y < 20; y += 3)
        M_(new THREE.TorusGeometry(7.95, 0.22, 4, 36), mat(0xa88658), 0, y, 0, g).rotation.x = Math.PI / 2;
    });
    const f = horizon(-1, -1, 35);
    f.scale.setScalar(1.5);
    [
      [0, 82, 0],
      [-27, 66, 9],
      [25, 72, 8]
    ].forEach(([x, h, z], i) => {
      const fl = G(x, 14, z, f),
        skin = shine(night ? 0x2a3c6a : 0x5f93c8, {
          shininess: 140,
          specular: 0xcfe6ff,
          emissive: night ? [0xc8401a, 0xd07a10, 0x1f5fc0][i] : 0x000000
        });
      const m = tower(
        fl,
        [
          [9, 0],
          [12, h * 0.25],
          [11, h * 0.5],
          [7, h * 0.75],
          [2.4, h * 0.93],
          [0, h]
        ],
        skin,
        24
      );
      m.scale.z = 0.55;
      if (night) anim.push(t => skin.emissive.setHSL((t * 0.06 + i * 0.3) % 1, 0.85, 0.4));
    });
    box(90, 14, 30, 0xcdb084, 0, 7, 0, f);
    flagsAt(0.93, d => {
      ['#0098c3', '#e4002b', '#00af66'].forEach((c, i) => {
        d.fillStyle = c;
        d.fillRect(0, i * 15, 64, 15);
      });
      d.fillStyle = '#fff';
      d.beginPath();
      d.arc(30, 22, 6, 0, 7);
      d.fill();
      d.fillStyle = '#e4002b';
      d.beginPath();
      d.arc(33, 22, 5, 0, 7);
      d.fill();
    });
  }
  if (v === 'silverstone') {
    // The Wing, the race control tower and the hangars of the old airfield
    block(0.97, 32, g => {
      box(60, 7, 12, 0xf4f5f8, 0, 3.5, 0, g);
      const glass = box(58, 2.4, 0.3, 0, 0, 4.2, 6.1, g);
      glass.material = shine(0x2a4a6a, { shininess: 140 });
      const roof = box(66, 0.7, 17, 0xe4e8ee, 0, 9.6, 0, g);
      roof.rotation.z = 0.055;
      const fin = box(20, 0.6, 15, 0xc8ced8, 28, 13, 0, g);
      fin.rotation.z = 0.3;
      for (let x = -24; x <= 24; x += 12) box(0.4, 3, 0.4, 0xaab0bc, x, 8, 4, g);
      sign('WINDMILL FIELDS', '#0b1f5c', 20, 2, g, 0, 6.6, 6.3, 0);
    });
    for (const f of [0.45, 0.62])
      block(f, 14, g => {
        const h = M_(
          new THREE.CylinderGeometry(8, 8, 24, 20, 1, false, -Math.PI / 2, Math.PI),
          shine(0x9aa6a0, { side: THREE.DoubleSide }),
          0,
          0,
          0,
          g
        );
        h.rotation.x = -Math.PI / 2;
        box(9, 5, 0.3, 0x3a4044, 0, 2.5, 12, g);
      });
    const uk = d => {
      d.fillStyle = '#012169';
      d.fillRect(0, 0, 64, 44);
      const l = (c, w) => {
        d.strokeStyle = c;
        d.lineWidth = w;
        d.beginPath();
        d.moveTo(0, 0);
        d.lineTo(64, 44);
        d.moveTo(64, 0);
        d.lineTo(0, 44);
        d.stroke();
      };
      l('#fff', 9);
      l('#c8102e', 4);
      d.fillStyle = '#fff';
      d.fillRect(25, 0, 14, 44);
      d.fillRect(0, 15, 64, 14);
      d.fillStyle = '#c8102e';
      d.fillRect(28, 0, 8, 44);
      d.fillRect(0, 18, 64, 8);
    };
    for (const f of [0.3, 0.72, 0.9]) flagsAt(f, uk);
  }
  if (v === 'spa') {
    // deep Ardennes forest, the village chalets and steep green hills
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        g = G(cx + Math.cos(a) * (x1 - x0) * 0.85, 0, cz + Math.sin(a) * (z1 - z0) * 0.85),
        h = M_(new THREE.SphereGeometry(1, 20, 12), mat(i % 2 ? 0x2c5a34 : 0x24502e), 0, -4, 0, g);
      h.scale.set(75 + rnd() * 50, 26 + rnd() * 20, 60 + rnd() * 40);
      if (!clear_(g.position, h.scale.x + W + M)) world.remove(g);
    }
    for (const f of [0.18, 0.5, 0.83])
      block(f, 9, g => {
        box(11, 5, 8, 0xf4ead8, 0, 2.5, 0, g);
        box(11.2, 2, 8.2, 0x5a3a28, 0, 6, 0, g);
        for (const k of [-1, 1]) box(12.4, 0.5, 6, 0x3a2a26, 0, 8.4, k * 2.2, g).rotation.x = k * 0.66;
      });
    banner(0.12, 'ARDENNES FOREST', '#c22f23');
    banner(0.62, 'BELGIUM', '#24502e');
    flagsAt(0.35, d =>
      ['#111111', '#fdda24', '#ef3340'].forEach((c, i) => {
        d.fillStyle = c;
        d.fillRect(i * 22, 0, 22, 44);
      })
    );
  }
  if (v === 'singapore') {
    // Marina Bay Sands, the Flyer and the Supertree glow
    const s = horizon(1, -1, 80);
    for (const x of [-30, 0, 30]) {
      for (const k of [-1, 1]) {
        const t = box(9, 74, 6, 0, x + k * 2, 37, 0, s);
        t.material = night ? basic(0x33406e) : shine(0xbfd3e6);
        t.rotation.x = k * 0.045;
        for (let y = 6; y < 72; y += 4) {
          const l = box(8.6, 0.7, 0.3, 0, x + k * 2, y, 3.3 + k * (37 - y) * 0.045, s);
          l.material = lit(night ? 0xffd98a : 0x5c7fa0);
        }
      }
    }
    const deck = M_(new THREE.CylinderGeometry(9, 9, 5, 24), shine(0xe8ecf2), 0, 77, 0, s);
    deck.scale.set(5, 1, 1);
    box(70, 1.6, 9, 0x3f8a4c, 4, 80, 0, s);
    block(0.95, 24, g => wheel(g, 19));
    skyline(-1, -1, 14, [0xbfd8ee, 0x9fc4d8], 30, 80, 90);
    flagsAt(0.3, d => {
      d.fillStyle = '#ef3340';
      d.fillRect(0, 0, 64, 22);
      d.fillStyle = '#fff';
      d.fillRect(0, 22, 64, 22);
      d.beginPath();
      d.arc(15, 11, 8, 0, 7);
      d.fill();
      d.fillStyle = '#ef3340';
      d.beginPath();
      d.arc(19, 11, 7, 0, 7);
      d.fill();
    });
  }
  if (v === 'vegas') {
    // the Sphere, a half-size Eiffel Tower and the welcome sign
    block(0.2, 30, g => {
      const tex = canvasTex(512, 256, d => {
        const gr = d.createLinearGradient(0, 0, 512, 256);
        ['#ff3d7f', '#7b3dff', '#1fb6ff', '#22e6a8', '#ffd23f', '#ff3d7f'].forEach((c, i) =>
          gr.addColorStop(i / 5, c)
        );
        d.fillStyle = gr;
        d.fillRect(0, 0, 512, 256);
        d.fillStyle = 'rgba(0,0,0,.28)';
        for (let y = 0; y < 256; y += 8) d.fillRect(0, y, 512, 2);
        for (let x = 0; x < 512; x += 8) d.fillRect(x, 0, 2, 256);
        d.fillStyle = '#fff';
        d.font = 'italic bold 34px sans-serif';
        d.textAlign = 'center';
        d.fillText('NEON MIRAGE', 128, 140);
        d.fillText('GOKARTO', 384, 140);
      });
      tex.wrapS = THREE.RepeatWrapping;
      const b = M_(new THREE.SphereGeometry(26, 48, 32), basic(0xffffff, { map: tex }), 0, 20, 0, g);
      anim.push(t => (b.rotation.y = t * 0.18));
    });
    block(0.5, 16, g => {
      const iron = shine(0xc9a45a, { emissive: night ? 0x6a4a10 : 0 });
      for (const [sx, sz] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1]
      ])
        for (const [a, b, r] of [
          [[12, 0], [5.5, 22], 1.1],
          [[5.5, 22], [2.2, 42], 0.8],
          [[2.2, 42], [0.5, 66], 0.45]
        ]) {
          const A = new V(sx * a[0], a[1], sz * a[0]),
            B = new V(sx * b[0], b[1], sz * b[0]),
            d = B.clone().sub(A),
            m = M_(new THREE.CylinderGeometry(r * 0.8, r, d.length(), 6), iron, 0, 0, 0, g);
          m.position.copy(A).addScaledVector(d, 0.5);
          m.quaternion.setFromUnitVectors(UP, d.normalize());
        }
      for (const [y, w] of [
        [22, 13],
        [42, 6]
      ])
        M_(bx(w, 1.2, w), iron, 0, y, 0, g);
      M_(new THREE.ConeGeometry(0.8, 7, 8), iron, 0, 69, 0, g);
    });
    block(0.83, 9, g => {
      for (const x of [-4, 4]) box(0.5, 7, 0.5, 0xdddddd, x, 3.5, 0, g);
      const d_ = M_(
        new THREE.PlaneGeometry(13, 9),
        basic(0xffffff, {
          transparent: true,
          side: THREE.DoubleSide,
          map: canvasTex(256, 176, d => {
            d.fillStyle = '#fff6da';
            d.strokeStyle = '#ffd23f';
            d.lineWidth = 9;
            d.beginPath();
            d.moveTo(128, 6);
            d.lineTo(250, 88);
            d.lineTo(128, 170);
            d.lineTo(6, 88);
            d.closePath();
            d.fill();
            d.stroke();
            d.textAlign = 'center';
            d.fillStyle = '#1f4fb6';
            d.font = 'bold 20px sans-serif';
            d.fillText('WELCOME TO THE', 128, 68);
            d.fillStyle = '#d5202f';
            d.font = 'italic bold 40px sans-serif';
            d.fillText('Neon Mirage', 128, 108);
            d.fillStyle = '#1f4fb6';
            d.font = 'bold 18px sans-serif';
            d.fillText('NIGHT CIRCUIT', 128, 134);
          })
        }),
        0,
        10,
        0,
        g
      );
    });
  }
  if (v === 'interlagos') {
    lake(0x3f7f8a, 55);
    skyline(1, -1, 22, [0xf4f1ea, 0xe6ddd0, 0xd8c8c0], 18, 62, 100);
    skyline(-1, -1, 14, [0xf4f1ea, 0xc8d0da], 16, 46, 120);
    banner(0.1, 'TWIN LAKES', '#0b7a3b');
    for (const f of [0.3, 0.66, 0.92])
      flagsAt(f, d => {
        d.fillStyle = '#009c3b';
        d.fillRect(0, 0, 64, 44);
        d.fillStyle = '#ffdf00';
        d.beginPath();
        d.moveTo(32, 3);
        d.lineTo(60, 22);
        d.lineTo(32, 41);
        d.lineTo(4, 22);
        d.fill();
        d.fillStyle = '#002776';
        d.beginPath();
        d.arc(32, 22, 10, 0, 7);
        d.fill();
      });
  }
  if (v === 'zandvoort') {
    // rolling dunes with marram grass, the lighthouse, wind turbines and orange everywhere
    const tuft = [];
    for (const p of (() => {
      const a = [];
      for (let i = 0; i < 400 && a.length < 75; i++) {
        const q = new V(x0 - 90 + rnd() * (x1 - x0 + 180), 0, z0 - 90 + rnd() * (z1 - z0 + 110));
        if (clear_(q, W + M + 15) && free(q, 13) && !stands.some(u => Math.hypot(u.x - q.x, u.z - q.z) < 24))
          a.push(q);
      }
      return a;
    })()) {
      used.push(p);
      const r = 6 + rnd() * 7,
        h = 0.28 + rnd() * 0.25,
        m = mesh(new THREE.SphereGeometry(r, 14, 8), 0xd9c38c, p.x, -r * 0.08, p.z);
      m.scale.y = h;
      for (let j = 0; j < 6; j++) {
        const x = (rnd() - 0.5) * r,
          z = (rnd() - 0.5) * r;
        tuft.push([
          new V(
            p.x + x,
            r * h * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (r * r))) - r * 0.08 + 0.4,
            p.z + z
          ),
          ['#7d8f4a', '#93a054', '#6f8040'][j % 3],
          0,
          0.7 + rnd() * 0.6
        ]);
      }
    }
    many(new THREE.ConeGeometry(0.6, 1.4, 5), tuft);
    const l = horizon(-1, 1, 30);
    for (let k = 0; k < 6; k++)
      M_(
        new THREE.CylinderGeometry(3.6 - k * 0.3, 3.9 - k * 0.3, 6, 16),
        shine(k % 2 ? 0xd5202f : 0xf4f4f4),
        0,
        3 + k * 6,
        0,
        l
      );
    M_(new THREE.CylinderGeometry(2.4, 2.4, 3, 12), lit(0xffe9a8), 0, 37.5, 0, l);
    M_(new THREE.ConeGeometry(2.8, 3, 12), shine(0x33333a), 0, 40.5, 0, l);
    for (let i = 0; i < 4; i++) {
      const g = G(x0 - 60 + (i * (x1 - x0 + 120)) / 3, 0, z1 + 95);
      box(1.2, 44, 1.2, 0xeeeeee, 0, 22, 0, g);
      const hub = G(0, 44, 1, g);
      for (let k = 0; k < 3; k++) {
        const arm = G(0, 0, 0, hub);
        arm.rotation.z = k * 2.094;
        box(1, 16, 0.2, 0xf6f6f6, 0, 8, 0, arm);
      }
      anim.push(t => (hub.rotation.z = t * 1.4 + i));
    }
    for (const f of [0.16, 0.4, 0.64, 0.88]) flagsAt(f, bands(['#ff7a00', '#ff7a00', '#ffffff', '#ff7a00']));
    banner(0.08, 'NORTH SEA DUNES', '#ff6a00');
  }
  if (v === 'montreal') {
    // the island in the river, the Biosphere and the city beyond
    for (const s of [-1, 1]) {
      const m = flat(
        new THREE.PlaneGeometry(600, 1400),
        mat(night ? 0x123a63 : 0x2a78a8),
        cx + s * ((x1 - x0) / 2 + 440),
        0,
        cz
      );
      m.position.y = -0.05;
    }
    const b = horizon(1, 0, 28),
      ball = G(0, 20, 0, b);
    for (const [r, d] of [
      [21, 2],
      [19, 1]
    ]) {
      M_(
        new THREE.IcosahedronGeometry(r, d),
        basic(night ? 0x7fe0ff : 0x8a929c, { wireframe: true }),
        0,
        0,
        0,
        ball
      );
    }
    reserve(b.position, 24);
    skyline(-1, -1, 24, [0xbfd8ee, 0xdfe6ee, 0x8fa8c0], 25, 85, 120);
    banner(0.06, 'BIENVENUE AU QUEBEC', '#1f4fb6');
    flagsAt(0.5, d => {
      d.fillStyle = '#fff';
      d.fillRect(0, 0, 64, 44);
      d.fillStyle = '#d80621';
      d.fillRect(0, 0, 16, 44);
      d.fillRect(48, 0, 16, 44);
      d.beginPath();
      [
        [32, 8],
        [36, 17],
        [42, 15],
        [39, 27],
        [44, 28],
        [34, 32],
        [34, 39],
        [30, 39],
        [30, 32],
        [20, 28],
        [25, 27],
        [22, 15],
        [28, 17]
      ].forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y)));
      d.fill();
    });
  }
  if (v === 'melbourne') {
    lake(0x2f8fc0, 80);
    const c = skyline(1, -1, 20, [0xbfd8ee, 0xdfe6ee, 0x9fc4d8], 24, 70, 90);
    box(9, 100, 9, 0x3a4f70, 0, 50, 8, c);
    box(9.4, 14, 9.4, 0xd4af37, 0, 105, 8, c);
    banner(0.1, 'SOUTHERN LAKES', '#0b5c3b');
    flagsAt(0.55, bands(['#00247d', '#00247d', '#ffffff', '#00247d']));
  }
  if (v === 'austin') {
    // the observation tower with its sweep of red tubes
    block(0.46, 24, g => {
      box(3, 72, 3, 0xf2f2f2, 0, 36, -4, g);
      box(14, 1.2, 9, 0xf2f2f2, 0, 66, -1, g);
      const red = shine(0xd5202f);
      for (let i = -5; i <= 5; i++) {
        const c = new THREE.CatmullRomCurve3([
          new V(i * 0.55, 74, -2),
          new V(i * 0.7, 56, 4),
          new V(i * 1.3, 30, 6),
          new V(i * 2.2, 10, 10),
          new V(i * 3.4, 0.5, 16)
        ]);
        M_(new THREE.TubeGeometry(c, 24, 0.28, 6), red, 0, 0, 0, g);
      }
    });
    const tx = d => {
      d.fillStyle = '#fff';
      d.fillRect(0, 0, 64, 22);
      d.fillStyle = '#bf0a30';
      d.fillRect(0, 22, 64, 22);
      d.fillStyle = '#002868';
      d.fillRect(0, 0, 22, 44);
      d.fillStyle = '#fff';
      d.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - 1.57,
          r = i % 2 ? 3 : 7.5;
        d.lineTo(11 + Math.cos(a) * r, 22 + Math.sin(a) * r);
      }
      d.fill();
    };
    for (const f of [0.12, 0.7, 0.9]) flagsAt(f, tx);
    banner(0.02, 'LONE STAR HILLS', '#002868');
  }
  if (v === 'buddh') {
    banner(0.1, 'SAFFRON PLAINS', '#ff7a00');
    flagsAt(0.55, d => {
      ['#ff9933', '#ffffff', '#138808'].forEach((c, i) => {
        d.fillStyle = c;
        d.fillRect(0, i * 15, 64, 15);
      });
      d.strokeStyle = '#000080';
      d.lineWidth = 2;
      d.beginPath();
      d.arc(32, 22, 6, 0, 7);
      d.stroke();
    });
  }
  if (v === 'imola') {
    // Imola sits among the rolling hills and vineyards of Emilia-Romagna, with the
    // Santerno river running past the paddock - terraced vineyard slopes and a stone
    // farmhouse stand in for that countryside, instead of the harbor-theme buildings
    // this venue would otherwise get (see build.js/terrain.js imola exclusions).
    block(0.4, 26, g => {
      for (let t = 0; t < 4; t++) {
        const y = t * 2.6,
          w = 30 - t * 5;
        box(w, 1.2, 9, 0x9a7a52, 0, y, -t * 7, g);
        for (let x = -w / 2 + 2; x < w / 2; x += 2.6)
          mesh(
            new THREE.SphereGeometry(0.7, 6, 5),
            ['#3f7f34', '#55953a', '#2f6a2c'][(rnd() * 3) | 0],
            x,
            y + 1.1,
            -t * 7,
            g
          );
      }
      const h = G(0, 10.4, -28, g);
      box(9, 5, 7, 0xe8dcc0, 0, 2.5, 0, h);
      const roof = mesh(new THREE.ConeGeometry(7, 3.4, 4), 0xa8432c, 0, 6.6, 0, h);
      roof.rotation.y = Math.PI / 4;
    });
    banner(0.15, 'SANTERNO PARK', '#2f6a2c');
    flagsAt(0.75, d =>
      ['#009246', '#ffffff', '#ce2b37'].forEach((c, i) => {
        d.fillStyle = c;
        d.fillRect(i * 22, 0, 22, 44);
      })
    );
  }
  if (v === 'bosphorus') {
    // real Istanbul Park's skyline is dominated by a pair of seven-floor paddock towers for
    // VIPs and media - this stands in for the alpine chalets/cable car removed from this venue
    block(0.08, 20, g => {
      for (const x of [-9, 9]) {
        const t_ = G(x, 0, 0, g);
        box(7, 24, 7, 0xcfd6de, 0, 12, 0, t_);
        for (let f = 1; f < 7; f++) box(7.2, 0.3, 7.2, 0x4a6a85, 0, f * 3.3, 0, t_);
        box(7.4, 1, 7.4, 0xc8102e, 0, 24.5, 0, t_);
      }
    });
    banner(0.02, 'BOSPHORUS EIGHT', '#c8102e');
    flagsAt(0.55, d => {
      d.fillStyle = '#e30a17';
      d.fillRect(0, 0, 64, 44);
      d.fillStyle = '#ffffff';
      d.beginPath();
      d.arc(24, 22, 9, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = '#e30a17';
      d.beginPath();
      d.arc(27, 22, 7.2, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = '#ffffff';
      d.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 2.4 : 5.5,
          px = 40 + Math.cos(a) * r,
          py = 22 + Math.sin(a) * r;
        i ? d.lineTo(px, py) : d.moveTo(px, py);
      }
      d.closePath();
      d.fill();
    });
  }
  if (v === 'madring') {
    // the Madring runs around Madrid's IFEMA exhibition centre - flat-roofed convention
    // halls flank the circuit, with the paddock built into the halls themselves
    block(0.35, 28, g => {
      for (const x of [-20, 20]) {
        box(16, 9, 22, 0xf2f2f0, x, 4.5, 0, g);
        box(16.4, 0.6, 22.4, 0xb5b0a4, x, 9.2, 0, g);
        sign('IFEMA MADRID', '#004990', 13, 2, g, x, 9.9, 11.3, 0);
      }
    });
    banner(0.05, 'LA MONUMENTAL', '#c60b1e');
    flagsAt(0.6, d => {
      d.fillStyle = '#c60b1e';
      d.fillRect(0, 0, 64, 44);
      d.fillStyle = '#ffc400';
      d.fillRect(0, 11, 64, 22);
    });
  }
  if (v === 'monsoon') {
    // Sepang-style grandstands with canopies shaped like palm-oil-tree leaves, built on
    // the plantation the circuit replaced (see the 'monsoon' flora override above)
    block(0.5, 24, g => {
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.26,
          s = G(Math.sin(a) * 34, 0, Math.cos(a) * 34 - 20, g);
        s.rotation.y = a;
        box(6, 7, 11, 0xd8d0bc, 0, 3.5, 0, s);
        const leaf = mesh(new THREE.ConeGeometry(5, 1.4, 4), 0x2f7d3a, 0, 7.6, -1, s);
        leaf.rotation.set(0.5, Math.PI / 4, 0);
      }
    });
    banner(0.1, 'MONSOON TWIN', '#cc0000');
    flagsAt(0.7, d => {
      ['#cc0000', '#ffffff'].forEach((c, i) => {
        d.fillStyle = c;
        for (let s = i; s < 8; s += 2) d.fillRect(0, s * 5.5, 64, 5.5);
      });
      d.fillStyle = '#010066';
      d.fillRect(0, 0, 28, 22);
      d.fillStyle = '#ffcc00';
      d.beginPath();
      d.arc(14, 11, 7, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = '#010066';
      d.beginPath();
      d.arc(17, 11, 5.6, 0, Math.PI * 2);
      d.fill();
    });
  }
}

function build(id, time, wet) {
  const before = worldKey;
  buildFlat(id, time, wet);
  if (worldKey !== before) {
    raiseWorld();
    dressWorld();
  }
}

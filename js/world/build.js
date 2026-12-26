// GoKarto: Puts a whole circuit together
function buildFlat(id, time, wet) {
  const key = [id, time, wet, cfg.laps].join();
  if (key === worldKey) return;
  worldKey = key;
  TER = RH = null;
  if (world) {
    scene.remove(world);
    world.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.map) o.material.map.dispose();
    });
  }
  world = new THREE.Group();
  scene.add(world);
  obs = [];
  flying = [];
  anim = [];
  stands = [];
  used = [];
  seed = 5;
  env = { time, wet };
  grip = wet ? 0.72 : 1;
  TR = TRACKS[id] || TRACKS[0];
  W = TR.width / 2;
  M = TR.margin;
  const curve = new THREE.CatmullRomCurve3(
    TR.points.map(p => new V(p[0], 0, p[1])),
    true,
    'centripetal'
  );
  LEN = curve.getLength();
  DS = LEN / N;
  P = curve.getSpacedPoints(N).slice(0, N);
  T = P.map((p, i) =>
    P[(i + 1) % N]
      .clone()
      .sub(P[(i + N - 1) % N])
      .normalize()
  );
  K = P.map((p, i) => {
    const a = T[mod(i - 4)],
      b = T[mod(i + 4)];
    return Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / (8 * DS);
  });
  makeHeights();
  SP = K.map(k => Math.min(VMAX * (wet ? 0.93 : 1), Math.sqrt((34 * grip) / (Math.abs(k) + 1e-5))));
  for (let n = 2 * N; n > 0; n--) {
    const i = mod(n);
    SP[i] = Math.min(SP[i], Math.sqrt(SP[mod(i + 1)] ** 2 + 2 * 20 * grip * DS));
  }
  LAPT = SP.reduce((s, v) => s + DS / v, 0);
  const xs = P.map(p => p.x),
    zs = P.map(p => p.z),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    z0 = Math.min(...zs),
    z1 = Math.max(...zs),
    sc = Math.min(280 / (x1 - x0), 190 / (z1 - z0));
  MX = p => 150 + (p.x - (x0 + x1) / 2) * sc;
  MZ = p => 105 + (p.z - (z0 + z1) / 2) * sc;

  // These venues share a theme bucket that doesn't match their real geography, and the
  // harbor/alpine horizon art paints an actual sea or snow-capped mountains as part of its
  // 2D skybox texture (see the sea()/land() calls in scenery.js) - separate from, and in
  // addition to, the 3D ground/water fixes already applied to these venues. Giving them the
  // forest palette (green rolling land, no water, no snow peaks) instead fixes the horizon
  // picture itself: Imola and Madring are landlocked, and Bosphorus (Istanbul Park) is hilly
  // countryside, explicitly compared to Spa, not the actual Alps.
  const skyTheme = ['imola', 'madring', 'bosphorus'].includes(TR.venue) ? 'forest' : TR.theme,
    S = Object.assign({}, SKIES[time], skyFor(skyTheme, time, wet)),
    night = time === 'night',
    grey = new THREE.Color(night ? 0x151a24 : 0x7b8491),
    wash = c => new THREE.Color(c).lerp(grey, wet ? 0.72 : 0);
  scene.background = new THREE.Color(S.fog);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1300, 48, 24),
    basic(0xffffff, {
      map: (skyMaps.forEach(t => t && t.dispose && t.dispose()),
      (skyMaps = [skyTexture(time, wet, skyTheme), horizonTex(skyTheme, time, wet)]))[0],
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    })
  );
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  world.add(dome);
  anim.push(() => dome.position.set(cam.position.x, 0, cam.position.z));
  const far = new THREE.Mesh(
    new THREE.CylinderGeometry(720, 720, 390, 96, 1, true),
    basic(0xffffff, { map: skyMaps[1], side: THREE.BackSide, fog: false, depthWrite: false, alphaTest: 0.5 })
  );
  far.renderOrder = -0.5;
  far.frustumCulled = false;
  far.position.y = 163;
  world.add(far);
  anim.push(() => far.position.set(cam.position.x, 163, cam.position.z));
  scene.fog.color.set(S.fog);
  scene.fog.near = wet ? 80 : 520;
  scene.fog.far = wet ? 620 : 2900;
  hemi.color.set(S.hemi[0]);
  hemi.groundColor.set(S.hemi[1]);
  hemi.intensity = S.hemi[2] * (wet ? 0.85 : 1);
  sun.color.set(S.sun[0]);
  sun.intensity = S.sun[1] * (wet ? 0.35 : 1);
  sun.position.set(
    { morning: 1, day: 0.35, evening: -1, night: -0.6 }[time],
    { morning: 0.6, day: 1.5, evening: 0.45, night: 1 }[time],
    0.45
  );
  spot.intensity = night ? 1.7 : 0;
  const ground = new THREE.Color(groundColour()).multiplyScalar(wet ? 0.72 : 1);
  ((flat(new THREE.PlaneGeometry(1800, 1800, 200, 200), ground.getHex(), 0, 0, 0).material = mat(
    ground.getHex()
  )),
    (world.children[world.children.length - 1].position.y = -0.1));
  world.children[world.children.length - 1].userData.surface = 'ground';
  road(wet);
  const KERB = {
    spa: [0xe3202f, 0xffd100],
    yas: [0x1d6fd6, 0xffffff],
    suzuka: [0xd5202f, 0xffffff, 0x1f8a4c, 0xffffff],
    monza: [0xd5202f, 0xffffff, 0x1f8a4c, 0xffffff]
  }[TR.venue] || [0xd5202f, 0xffffff];
  for (const s of [-1, 1]) {
    ribbonFlat(
      [
        [s * W, 0.03, 0.82],
        [s * (W + 0.3), 0.09, 1],
        [s * (W + 1.15), 0.15, 1.08],
        [s * (W + 1.6), 0.04, 0.72]
      ],
      4,
      kerbTex(),
      i => KERB[(i >> 1) % KERB.length]
    );
    ribbonFlat(
      [
        [s * (W - 0.48), 0.036, 1],
        [s * (W - 0.18), 0.036, 1]
      ],
      7,
      paintTex(),
      () => 0xf4f4f4
    );
  }
  makeGuide();
  bridge();
  finishLine();
  // Where two parts of the circuit run close, or inside tight corners, the barrier moves in to sit between them
  const nearest = (x, z, h) => {
    let b = 1e9;
    for (let j = 0; j < N; j++) {
      if (HT && Math.abs(HT[j] - h) > 3) continue;
      const dx = P[j].x - x,
        dz = P[j].z - z,
        d = dx * dx + dz * dz;
      if (d < b) b = d;
    }
    return Math.sqrt(b);
  };
  BR = [-1, 1].map(side => {
    const a = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let o = W + M + 0.7;
      for (; o > W + 1.7; o -= 0.3) {
        const p = at(i, side * o);
        if (nearest(p.x, p.z, p.y) >= o - 0.25) break;
      }
      a[i] = o;
    }
    const b = a.slice();
    for (let i = 0; i < N; i++)
      for (let j = -5; j <= 5; j++) b[i] = Math.min(b[i], a[mod(i + j)] + Math.abs(j) * 0.45);
    return b;
  });
  const wallAt = (i, side, extra = 0) => at(i, side * (wallOf(i, side) + extra));

  // Stands, crowd, barriers
  const fans = [],
    brollies = [];
  // spectators are painted: two frames of a seated crowd, swapped to make them cheer
  let q = 11;
  const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const sheetC = document.createElement('canvas');
  sheetC.width = 2048;
  sheetC.height = 1024;
  {
    const d = sheetC.getContext('2d'),
      skin = ['#f1c7a5', '#c68a63', '#a56b45', '#7b4a30'],
      hair = ['#1c1410', '#3a2416', '#111111', '#8a5a2a', '#d9d9d9'];
    d.scale(2, 2);
    const dim = (c, k) => {
        const n = parseInt(c.slice(1), 16);
        return `rgb(${((n >> 16) * k) | 0},${(((n >> 8) & 255) * k) | 0},${((n & 255) * k) | 0})`;
      },
      pants = ['#26324a', '#3a3a42', '#5a4632', '#1c1c22', '#3d5a80'];
    const line = (c, w, ...p) => {
        d.strokeStyle = c;
        d.lineWidth = w;
        d.lineCap = 'round';
        d.lineJoin = 'round';
        d.beginPath();
        p.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y)));
        d.stroke();
      },
      disc = (c, x, y, rx, ry = rx, from = 0, to = 7) => {
        d.fillStyle = c;
        d.beginPath();
        d.ellipse(x, y, rx, ry, 0, from, to);
        d.fill();
      };
    for (let f = 0; f < 2; f++) {
      const top = f * 256;
      const bg = d.createLinearGradient(0, top, 0, top + 256);
      bg.addColorStop(0, '#3b3846');
      bg.addColorStop(1, '#514d5b');
      d.fillStyle = bg;
      d.fillRect(0, top, 1024, 256);
      q = 11;
      for (let row = 0; row < 6; row++) {
        const y = top + row * 42 + 6;
        d.fillStyle = '#23212b';
        d.fillRect(0, y + 31, 1024, 11);
        d.fillStyle = '#8b8794';
        d.fillRect(0, y + 40, 1024, 1.5);
        for (let x = 8; x < 1018; x += 16) {
          const px = x + rn() * 5 - 2,
            col = FANS[(rn() * 7) | 0],
            face = skin[(rn() * 4) | 0],
            h = hair[(rn() * 5) | 0],
            leg = pants[(rn() * 5) | 0],
            empty = rn() < (wet ? 0.28 : 0.06),
            pose = rn(),
            up = pose < (f ? 0.5 : 0.12),
            style = rn(),
            brolly = wet && rn() < 0.16,
            flag = rn() < 0.04,
            wave = (f ? 2 : -2) * (rn() < 0.5 ? 1 : -1),
            lift = f && up ? 3 : 0;
          if (empty) {
            d.fillStyle = '#6a6676';
            d.fillRect(px - 6, y + 19, 12, 12);
            continue;
          }
          const t = y + 13 - lift;
          line(leg, 4.5, [px - 3, t + 17], [px - 5, t + 24], [px - 5, t + 29]);
          line(leg, 4.5, [px + 3, t + 17], [px + 5, t + 24], [px + 5, t + 29]);
          d.fillStyle = col;
          d.beginPath();
          d.moveTo(px - 4, t + 19);
          d.lineTo(px - 7, t + 4);
          d.quadraticCurveTo(px - 6, t, px, t);
          d.quadraticCurveTo(px + 6, t, px + 7, t + 4);
          d.lineTo(px + 4, t + 19);
          d.fill();
          d.fillStyle = 'rgba(0,0,0,.22)';
          d.beginPath();
          d.moveTo(px + 1, t + 1);
          d.lineTo(px + 7, t + 4);
          d.lineTo(px + 4, t + 19);
          d.lineTo(px + 1, t + 19);
          d.fill();
          if (up)
            for (const k of [-1, 1]) {
              const e = [px + k * 9 + wave * 0.4, t - 2],
                hd = [px + k * 7 + wave, t - 10];
              line(dim(col, 0.85), 3.6, [px + k * 5, t + 3], e);
              line(face, 2.6, e, hd);
              disc(face, hd[0], hd[1], 1.8);
            }
          else if (pose > 0.82)
            for (const k of [-1, 1]) {
              line(dim(col, 0.82), 3.4, [px + k * 5.5, t + 3], [px + k * 7, t + 10]);
              line(face, 2.4, [px + k * 7, t + 10], [px + k * (f ? 3 : 1), t + 7]);
              disc(face, px + k * (f ? 2.4 : 1), t + 7, 1.7);
            }
          else
            for (const k of [-1, 1]) {
              line(dim(col, 0.82), 3.4, [px + k * 5.5, t + 3], [px + k * 7, t + 11]);
              line(face, 2.4, [px + k * 7, t + 11], [px + k * 3, t + 17]);
              disc(face, px + k * 3, t + 17, 1.6);
            }
          line(dim(face, 0.85), 2.6, [px, t - 1], [px, t + 1]);
          disc(face, px, t - 5, 3.9, 4.7);
          disc('rgba(0,0,0,.16)', px, t - 5, 3.9, 4.7, -1.3, 1.5);
          if (style < 0.22) {
            disc(col, px, t - 6.6, 4.4, 3.8, Math.PI, Math.PI * 2);
            line(dim(col, 0.7), 1.6, [px - 4.4, t - 6.4], [px + 4.4, t - 6.4]);
          } else if (style < 0.45) {
            disc(h, px, t - 6, 4.6, 4.4, Math.PI * 0.85, Math.PI * 2.15);
            line(h, 2.4, [px - 4, t - 6], [px - 4.6, t + 1]);
            line(h, 2.4, [px + 4, t - 6], [px + 4.6, t + 1]);
          } else disc(h, px, t - 6.8, 4.1, 3.3, Math.PI, Math.PI * 2);
          disc('#2a1a16', px - 1.5, t - 4.8, 0.55);
          disc('#2a1a16', px + 1.5, t - 4.8, 0.55);
          if (up) disc('#5a201c', px, t - 2.4, 1, 0.9);
          if (flag) {
            line('#dddddd', 1, [px + 7, t + 6], [px + 9, t - 16]);
            d.fillStyle = FANS[(rn() * 7) | 0];
            d.beginPath();
            d.moveTo(px + 9, t - 16);
            d.lineTo(px + 22, t - 13 + wave);
            d.lineTo(px + 9.6, t - 8);
            d.fill();
          }
          if (brolly) {
            const b = FANS[(rn() * 7) | 0];
            line('#333333', 1, [px, t - 8], [px, t + 8]);
            disc(b, px, t - 9, 11, 7, Math.PI, Math.PI * 2);
          }
        }
      }
    }
  }
  const shade = { morning: 0xfff4ea, day: 0xffffff, evening: 0xffd9c4, night: 0xc4c4dc }[time];
  const crowdMats = [0, 1].map(n => {
    const t = new THREE.CanvasTexture(sheetC);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(1, 0.5);
    t.offset.y = n ? 0 : 0.5;
    t.anisotropy = 4;
    return { t, m: basic(shade, { map: t, side: THREE.DoubleSide }) };
  });
  anim.push(now =>
    crowdMats.forEach(({ t }, n) => (t.offset.y = (Math.floor(now * 3.2 + n * 1.6) + n) % 2 ? 0 : 0.5))
  );
  const bunting = canvasTex(512, 48, d => {
    d.clearRect(0, 0, 512, 48);
    d.fillStyle = '#ffffff';
    d.fillRect(0, 0, 512, 7);
    for (let i = 0; i < 16; i++) {
      const c =
        TR.venue === 'zandvoort'
          ? ['#ff7a00', '#ffffff', '#ff9a2a'][i % 3]
          : TR.theme === 'india'
            ? ['#ff9933', '#ffffff', '#138808'][i % 3]
            : TR.theme === 'sakura'
              ? ['#ff9ec4', '#ffffff'][i % 2]
              : ['#d5202f', '#ffffff', '#2454d6'][i % 3];
      d.fillStyle = c;
      d.beginPath();
      d.arc(i * 32 + 16, 7, 15, 0, Math.PI);
      d.fill();
    }
  });
  // a flat panel in a stand's own space: depth away from the track, height, and length along it
  function panel(g, s, d0, y0, d1, y1, len, material, reps = 1) {
    const x0 = -s * d0,
      x1 = -s * d1,
      geo = new THREE.BufferGeometry(),
      h = len / 2,
      a = s > 0 ? -h : h,
      b = -a;
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([x0, y0, a, x0, y0, b, x1, y1, a, x0, y0, b, x1, y1, b, x1, y1, a], 3)
    );
    geo.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute([0, 0, reps, 0, 0, 1, reps, 0, reps, 1, 0, 1], 2)
    );
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, material);
    g.add(m);
    return m;
  }
  const buntMat = basic(shade, { map: bunting, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  for (
    let i = 20;
    i < N &&
    stands.length <
      { desert: 14, forest: 14, harbor: 18, sakura: 11, marina: 18, india: 14, alpine: 9 }[TR.theme];
    i += 6
  )
    for (const s of [-1, 1]) {
      if ((i < 85 && s === 1) || onRamp(i, 14)) continue;
      const roomy = () => {
        const c = at(i, s * (W + 11)),
          t = T[i];
        for (let z = -16; z <= 16; z += 4)
          for (let d = -1.4; d <= 14; d += 2.2) {
            const x = c.x + t.x * z - t.z * s * d,
              y = c.z + t.z * z + t.x * s * d;
            for (let j = 0; j < N; j += 2)
              if ((P[j].x - x) ** 2 + (P[j].z - y) ** 2 < (W + M + 1.6) ** 2) return false;
          }
        return true;
      };
      if (!free(at(i, s * (W + 16)), 27) || !roomy()) continue;
      const n = stands.length,
        g = group(i, s * (W + 11));
      used.push(at(i, s * (W + 16)));
      stands.push(g.position);
      const x = d => -s * d,
        team = hex(n),
        [concrete, wallA, wallB, roofA, roofB] = {
          desert: [0xe8d2a8, 0xc8935a, 0xe3bd84, 0xfff6e2, 0xd9a05c],
          forest: [0xd8d4cc, 0x3f5a44, 0x9a4a34, 0x2f4a38, 0xa8462e],
          harbor: [0xf4f2ec, 0x2b5c9a, 0xf0e6d2, 0x1f6fc0, 0xffffff],
          sakura: [0xe4ded4, 0x8a2f33, 0xf0e8dc, 0x3b3f4a, 0x7a2e35],
          marina: [0xc8ccd8, 0x26304a, 0x3a2a5a, 0xf4f6ff, 0x2ee6cf],
          india: [0xf0dcc0, 0xd9805a, 0xc0586a, 0xc22f23, 0xf4f4f4],
          alpine: [0xc8b49a, 0x7a4a2a, 0x96633a, 0x8a2e28, 0x5a2e22]
        }[TR.theme],
        cm = crowdMats[n % 2].m,
        checker = TR.theme === 'india',
        big = n % 3 === 0;
      box(0.4, 1.5, 28, concrete, x(-0.2), 0.75, 0, g);
      box(0.5, 0.35, 28, team, x(-0.25), 1.45, 0, g);
      panel(g, s, 0.1, 1.5, 6, 5.2, 28, cm);
      box(1.3, 0.35, 28.6, concrete, x(6.6), 5.2, 0, g);
      panel(g, s, 5.92, 4.6, 5.92, 5.45, 28, buntMat, 2);
      if (big) {
        box(0.3, 1.3, 28, 0x6b6772, x(6.9), 5.9, 0, g);
        panel(g, s, 6.8, 6.4, 11.6, 10, 28, cm);
        panel(g, s, 6.75, 5.8, 6.75, 6.6, 28, buntMat, 2);
      }
      const back = big ? 12 : 7.6,
        tall = big ? 11 : 7;
      box(0.5, tall, 28.6, n % 2 ? wallA : wallB, x(back), tall / 2, 0, g);
      for (const z of [-14.2, 14.2]) standEnd(g, x, big ? 12 : 7.6, big ? 10.6 : 7, z, team);
      standBack(g, x, big ? 12 : 7.6, big ? 11 : 7, team);
      const roofY = big ? 13.6 : 9.8;
      for (const z of [-13.5, 0, 13.5]) box(0.28, roofY, 0.28, 0xe9e9f0, x(back - 0.3), roofY / 2, z, g);
      panel(g, s, back - 8.4, roofY - 1.15, back - 8.4, roofY - 0.1, 28, trussMat(), 7);
      const th = TR.theme,
        rx = x(back - 3.6),
        slab = (w, h, d, c, px, py, pz, tilt = 0) => {
          const m = box(w, h, d, c, px, py, pz, g);
          if (w > 1) m.material = new THREE.MeshLambertMaterial({ color: c, map: roofTex() });
          m.rotation.z = tilt;
          return m;
        };
      if (checker) {
        for (let a = 0; a < 14; a++)
          for (let b = 0; b < 4; b++)
            box(
              2.3,
              0.25,
              2,
              (a + b) % 2 ? roofA : roofB,
              x(back - 7 + b * 2.3),
              roofY + 0.2 - b * 0.12,
              -13 + a * 2,
              g
            );
      } else if (TR.venue === 'monaco' || TR.venue === 'singapore' || TR.venue === 'spa') {
        // Batch 1 showcase circuits: one of the 5 distinct grandstand roof profiles from
        // js/world/structures.js, in this stand's own theme colours, instead of the shared
        // roof shape its theme would otherwise get below.
        structuresReady();
        const profile = { monaco: 'arch', singapore: 'tensile', spa: 'gable' }[TR.venue],
          rw = big ? 24 : 16;
        for (const [geo, c, px = 0, py = 0, pz = 0] of ROOFS[profile](rw, 29, roofY + 0.5, n % 2 ? roofA : roofB, roofB))
          mesh(geo, c, rx + px, py, pz, g);
      } else if (th === 'sakura') {
        slab(9.5, 0.35, 30, roofA, rx, roofY, 0);
        slab(6, 0.6, 30.6, roofB, x(back - 2.6), roofY + 0.45, 0);
        slab(3, 0.3, 30.8, roofA, x(back - 8.4), roofY + 0.35, 0, -s * 0.25);
      } else if (th === 'desert') {
        for (const z of [-10.5, -3.5, 3.5, 10.5]) {
          const c = mesh(new THREE.ConeGeometry(5.1, 3.6, 4), n % 2 ? roofA : roofB, rx, roofY + 1.4, z, g);
          c.rotation.y = Math.PI / 4;
          box(0.12, 2.6, 0.12, 0xbfc3cc, rx, roofY + 3.6, z, g);
        }
      } else if (th === 'alpine' || th === 'forest') {
        for (const k of [-1, 1])
          slab(
            5.2,
            0.3,
            29.6,
            th === 'alpine' ? roofA : n % 2 ? roofA : roofB,
            rx + k * 2.4,
            roofY + 1,
            0,
            -k * 0.42
          );
        for (const z of [-14.6, 14.6]) slab(8.6, 0.45, 0.3, wallB, rx, roofY + 0.1, z);
      } else if (th === 'harbor') {
        for (let k = 0; k < 12; k++)
          slab(9.6, 0.22, 2.46, k % 2 ? roofA : roofB, rx, roofY, -13.55 + k * 2.46, s * 0.14);
      } else {
        for (let k = 0; k < 5; k++)
          slab(
            2.3,
            0.22,
            29.6,
            roofA,
            x(back - 7.6 + k * 2),
            roofY + Math.sin((k / 4) * Math.PI) * 1.3,
            0,
            -s * (k - 2) * 0.22
          );
        slab(0.4, 0.5, 29.8, 0, x(back - 8.8), roofY, 0).material = basic(n % 2 ? 0x2ee6cf : 0xff5fa8);
      }
      for (let z = -12; z <= 12; z += 8) {
        box(0.1, 2.2, 0.1, 0xdddddd, x(back), tall + 1.1, z, g);
        cloth(
          standFlag(((n + z + 20) % 7) | 0),
          1.5,
          0.95,
          g,
          x(back),
          tall + 1.95,
          z + 0.06,
          n + z,
          1.1
        ).rotation.y = -Math.PI / 2;
      }
    }
  // sponsor hoardings along the barrier, a catch fence above them, painted run-off at the corners
  const STREET = ['monaco', 'baku', 'singapore', 'vegas', 'madring'].includes(TR.venue);
  const boards = canvasTex(4096, 64, d => {
    const at_ = i => (i % 2 ? PARTNERS[1 + ((i >> 1) % (PARTNERS.length - 1))] : MAIN);
    if (STREET) {
      d.fillStyle = '#b9bcc2';
      d.fillRect(0, 0, 4096, 64);
      d.fillStyle = '#a3a6ad';
      d.fillRect(0, 50, 4096, 14);
      d.fillStyle = '#6f727a';
      for (let x = 0; x < 4096; x += 128) d.fillRect(x, 0, 3, 64);
    }
    for (let i = 0; i < 16; i++) partner(d, i * 256 + 1, STREET ? 4 : 1, 254, STREET ? 48 : 62, at_(i));
  });
  function verge(side) {
    const G1 = W + 1.6,
      type =
        {
          monaco: 'street',
          baku: 'street',
          singapore: 'street',
          vegas: 'street',
          yas: 'blue',
          austin: 'stripes',
          sakhir: 'tarmac',
          silverstone: 'tarmac',
          montreal: 'tarmac'
        }[TR.venue] || 'gravel',
      tint = SKIES[env.time].tint,
      pos = [],
      col = [],
      uvs = [];
    const bend = [];
    for (let i = 0; i < N; i++) {
      let k = 0;
      for (let j = -7; j <= 7; j++) {
        const v = K[mod(i + j)];
        if (Math.abs(v) > Math.abs(k)) k = v;
      }
      bend.push(Math.abs(k) > 0.012 && side === (k > 0 ? -1 : 1));
    }
    const hash = (a, b) => {
      const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let i = 0; i < N; i++) {
      const e0 = wallOf(i, side) - 0.1,
        e1 = wallOf(i + 1, side) - 0.1;
      if (Math.min(e0, e1) < G1 + 0.3) continue;
      const out = bend[i];
      if (type !== 'street' && !out) continue;
      const cuts = type === 'street' ? 1 : 4,
        from = type === 'gravel' ? G1 + 0.5 : G1;
      for (let c = 0; c < cuts; c++) {
        const f = c / cuts,
          g = (c + 1) / cuts,
          o = (e, t) => side * (from + (Math.max(from, e) - from) * t),
          q = [
            at(i, o(e0, f), 0.022),
            at(i, o(e0, g), 0.022),
            at(i + 1, o(e1, f), 0.022),
            at(i + 1, o(e1, g), 0.022)
          ];
        const hex_ =
          type === 'street'
            ? (i >> 4) % 2
              ? 0x6f7178
              : 0x74767d
            : type === 'gravel'
              ? 0xcdb27c
              : type === 'blue'
                ? [0x1c4fb8, 0x2364d6, 0x2a7be0, 0x1c4fb8][c]
                : type === 'stripes'
                  ? [0xc8202f, 0xf2f2f2, 0x1f3f8f, 0x65676e][(c + (i >> 5)) % 4]
                  : c === 3 && TR.venue !== 'sakhir'
                    ? (i >> 3) % 2
                      ? 0x2a6fd0
                      : 0xf0f0f0
                    : 0x66686f;
        const h = new THREE.Color(hex_).multiplyScalar(
          tint * (type === 'gravel' ? 0.8 + hash(i, c) * 0.32 : 0.97 + hash(i, c) * 0.06)
        );
        for (const k of [0, 1, 2, 1, 3, 2]) {
          pos.push(q[k].x, q[k].y, q[k].z);
          uvs.push(q[k].x / 7, q[k].z / 7);
          col.push(h.r, h.g, h.b);
        }
      }
    }
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(
      geo,
      basic(0xffffff, {
        vertexColors: true,
        map: type === 'gravel' ? gravelTex() : type === 'street' ? paveTex() : paintTex(),
        side: THREE.DoubleSide
      })
    );
    m.frustumCulled = false;
    world.add(m);
  }
  boards.wrapS = THREE.RepeatWrapping;
  boards.anisotropy = 4;
  const mesh_ = canvasTex(64, 64, d => {
    d.clearRect(0, 0, 64, 64);
    d.strokeStyle = 'rgba(230,235,245,.95)';
    d.lineWidth = 3;
    d.strokeRect(0, 0, 64, 64);
    d.beginPath();
    d.moveTo(0, 32);
    d.lineTo(64, 32);
    d.moveTo(32, 0);
    d.lineTo(32, 64);
    d.stroke();
  });
  mesh_.wrapS = mesh_.wrapT = THREE.RepeatWrapping;
  function ribbon(extra, y0, y1, unit, material, side) {
    const pos = [],
      uv = [];
    for (let i = 0; i < N; i += 2) {
      const a = wallAt(i, side, extra),
        b = wallAt(i + 2, side, extra);
      const u0 = (-side * i * DS) / unit,
        u1 = (-side * (i + 2) * DS) / unit;
      pos.push(
        a.x,
        a.y + y0,
        a.z,
        b.x,
        b.y + y0,
        b.z,
        a.x,
        a.y + y1,
        a.z,
        b.x,
        b.y + y0,
        b.z,
        b.x,
        b.y + y1,
        b.z,
        a.x,
        a.y + y1,
        a.z
      );
      uv.push(u0, 0, u1, 0, u0, 1, u1, 0, u1, 1, u0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, material);
    m.frustumCulled = false;
    world.add(m);
  }
  const boardMat = basic(shade, { map: boards, side: THREE.DoubleSide }),
    fenceMat = basic(shade, {
      map: mesh_,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    posts = [];
  const fenceTex = mesh_;
  fenceTex.repeat.set(3, 3);
  // plain backing so boards up on a bridge never read back to front from below
  if (HT)
    for (const s of [-1, 1]) {
      const L = [];
      for (let i = 0; i < N; i += 2) {
        if (HT[i] < 1) continue;
        const a = wallAt(i, s, 0.18),
          b = wallAt(i + 2, s, 0.18),
          up = (v, y) => new V(v.x, v.y + y, v.z);
        for (const q of [up(a, 0), up(b, 0), up(a, 1.45), up(b, 0), up(b, 1.45), up(a, 1.45)])
          L.push(q.x, q.y, q.z);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
      const m = new THREE.Mesh(g, basic(0x8d8f96, { side: THREE.DoubleSide }));
      m.frustumCulled = false;
      world.add(m);
    }
  for (const s of [-1, 1]) {
    ribbon(0, 0, 1.25, 104, boardMat, s);
    ribbon(0.05, 1.25, 1.45, 52, basic(STREET ? 0xd9dbe0 : 0xc22f23, { side: THREE.DoubleSide }), s);
    ribbon(0.3, 1.45, 4, 3, fenceMat, s);
    for (let i = 0; i < N; i += 6) {
      const p = wallAt(i, s, 0.3);
      p.y += 2.2;
      posts.push([p, '#c9ced6']);
    }
    verge(s);
  }
  many(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 5), posts);
  for (let i = 4; i < N; i += 11)
    for (const s of [-1, 1]) {
      const c = at(i, s * (W + M + 4));
      if (onRamp(i, 6) || !clear_(c, W + M + 2.5) || !free(c, 17)) continue;
      for (let j = -3; j <= 3; j++) {
        const p = at(i + j * 0.65, s * (W + M + 3.4 + rnd() * 1.6), 0.8);
        if (clear_(p, W + M + 2)) {
          const c0 = at(i + j * 0.65, 0);
          fans.push([
            p,
            FANS[(rnd() * 7) | 0],
            '#c68a63',
            Math.atan2(c0.x - p.x, c0.z - p.z) + (rnd() - 0.5) * 0.7
          ]);
        }
      }
    }
  many(new THREE.ConeGeometry(0.9, 0.5, 8), brollies);

  // real corner names, on a board just before each one
  for (const [f, name] of TR.corners) {
    const i = mod(Math.round(f * N) - 7),
      k = K[mod(Math.round(f * N))];
    for (const s of k > 0 ? [-1, 1] : [1, -1]) {
      const o = s * (wallOf(i, s) + 1.6),
        p = at(i, o);
      if (onRamp(i, 6) || !clear_(p, Math.abs(o) - 0.6)) continue;
      const g = group(i, o);
      for (const x of [-3.8, 3.8]) box(0.22, 6, 0.22, 0xdddde2, x, 3, 0, g);
      const mt = basic(0xffffff, {
        side: THREE.FrontSide,
        map: canvasTex(512, 112, d => {
          d.fillStyle = '#0d2f6e';
          d.fillRect(0, 0, 512, 112);
          d.fillStyle = '#fff';
          d.fillRect(0, 96, 512, 16);
          d.fillStyle = '#e10600';
          d.fillRect(0, 96, 200, 16);
          d.fillStyle = '#fff';
          d.font = "italic 800 66px 'Barlow Condensed',sans-serif";
          d.textAlign = 'center';
          d.fillText(name.toUpperCase(), 256, 72, 480);
        })
      });
      for (const r of [0, Math.PI]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2), mt);
        m.position.set(0, 6, r ? 0.02 : -0.02);
        m.rotation.y = r + Math.PI;
        g.add(m);
      }
      break;
    }
  }

  // Start line, grid boxes, garages
  makeGantry();
  for (let n = 0; n < 20; n++) {
    const m = flat(
      new THREE.PlaneGeometry(2.8, 0.35),
      basic(0xffffff),
      ...at((-8 - n * 4.5 + 2) / DS, n % 2 ? 3 : -3, 0.08).toArray()
    );
    m.rotation.z = yaw((-8 - n * 4.5) / DS + N);
  }
  for (let n = 0; n < 10; n++) {
    const i = 20 + n * 6,
      o = W + M + 7,
      s = clear_(at(i, o), o - 2) ? 1 : -1,
      p = at(i, s * o);
    if (!clear_(p, o - 2) || !free(p, 8)) continue;
    used.push(p);
    const g = group(i, s * o);
    box(7, 4, DS * 5.8, 0xe8e2d8, 0, 2, 0, g);
    pitFront(g, s, DS * 5.8, hex(n));
    sign(TEAMS[n][0], '#160f24', DS * 5, 1.3, g, s * 3.8, 4.7, 0, (s * Math.PI) / 2);
    panel(g, s, -2.6, 4.2, 1.5, 6.8, DS * 5.8, crowdMats[n % 2].m, (DS * 5.8) / 28);
    panel(g, s, -2.9, 3.9, -2.9, 4.8, DS * 5.8, buntMat, 1);
    for (const z of [-2.7, 2.7]) box(0.25, 5, 0.25, 0xffffff, s * -1.4, 6.4, z * DS, g);
    box(7.6, 0.3, DS * 6, 0xf7f7fb, 0, 9, 0, g);
  }

  // Trackside and on-track detail
  const ADS = [0, 1, 0, 5, 0, 3, 0, 7, 0, 8].map(i => PARTNERS[i].name),
    BG = ['#c22f23', '#2454d6', '#0b5c3b', '#160f24'];
  for (let i = 40, n = 0; i < N; i += 33) {
    const s = K[i] > 0 ? -1 : 1,
      o = W + M + 2.5;
    if (!onRamp(i, 4) && clear_(at(i, s * o), o - 1.5))
      sign(ADS[n++ % 10], BG[n % 4], 11, 2, world, ...at(i, s * o, 2.2).toArray(), yaw(i) + Math.PI / 2);
  }
  const tyres = [],
    cones = [],
    coats = [],
    faces = [];
  let lastT = -99,
    bridges = 0,
    lastB = 60,
    lastS = 0;
  for (let i = 0; i < N; i++) {
    const k = Math.abs(K[i]);
    if (onRamp(i, 6)) continue;
    if (k > 0.022 && i % 3 === 0) {
      const out = K[i] > 0 ? -1 : 1,
        p = at(i, out * (wallOf(i, out) - 0.9), 0.35);
      if (wallOf(i, out) > W + 3) {
        const o = { x: p.x, z: p.z, r: 0.75, kind: 'tyre', ids: [] };
        obs.push(o);
        for (let h = 0; h < 3; h++) {
          o.ids.push(tyres.length);
          // real tyre barriers are stacked worn rubber tyres, not a painted oil-drum - so each
          // one gets its own near-black rubber shade instead of a flat black/white band
          tyres.push([p.clone().setY(0.3 + h * 0.45), `hsl(0,0%,${(8 + rnd() * 9) | 0}%)`]);
        }
      }
    }

    if (k > 0.022 && i - lastT > 60) {
      lastT = i;
      const p = at(i, (K[i] > 0 ? -1 : 1) * (W + M + 2.5));
      if (clear_(p, W + M + 1)) {
        {
          const c0 = at(i, 0);
          coats.push([p.clone().setY(p.y + 0.8), '#ff7a1a', Math.atan2(c0.x - p.x, c0.z - p.z)]);
        }
        const f = new THREE.Group();
        f.position.set(p.x, 2.4, p.z);
        world.add(f);
        mast(f, 0, 0, 1.1, 0.04);
        cloth(marshalFlag, 1.5, 1, f, 0.04, 0.55, 0, i, 1.4);
        anim.push(t => (f.rotation.z = Math.sin(t * 7 + i) * 0.5));
      }
    }
    if (
      i > lastB + 150 &&
      bridges < 3 &&
      k < 0.004 &&
      Math.abs(K[mod(i + 10)]) < 0.006 &&
      clear_(at(i, W + M + 3), W + M + 1) &&
      clear_(at(i, -W - M - 3), W + M + 1)
    ) {
      lastB = i;
      const g = group(i, 0),
        o = W + M + 2,
        c = [0x2454d6, 0x0b5c3b, 0xc22f23][bridges];
      for (const x of [-o, o]) box(1.2, 10, 2, 0xd9d9de, x, 5, 0, g);
      box(o * 2 + 1.2, 2.2, 2.4, c, 0, 10, 0, g);
      sign(ADS[(bridges + 1) % 4], BG[(bridges + 1) % 4], o * 1.5, 1.8, g, 0, 10, -1.3, Math.PI);
      bridges++;
    }
    if (k < 0.003 && i > lastS + 110) {
      lastS = i;
      const m = flat(
        new THREE.PlaneGeometry(W * 1.5, 2.6),
        basic(0xffffff, {
          map: canvasTex(512, 96, d => {
            d.fillStyle = '#fff';
            d.font = 'italic bold 76px sans-serif';
            d.textAlign = 'center';
            d.fillText(ADS[((i / 110) | 0) % 10], 256, 76, 500);
          }),
          transparent: true,
          opacity: 0.4,
          depthWrite: false
        }),
        ...at(i, 0, 0.04).toArray()
      );
      m.rotation.z = yaw(i) + Math.PI;
    }
  }
  // a torus reads as an actual tyre (open centre, rounded tread) instead of a solid oil-drum
  // disc; it keeps the same footprint as the old cylinder so collision radii stay unchanged
  const tireGeo = new THREE.TorusGeometry(0.54, 0.21, 8, 16);
  tireGeo.rotateX(Math.PI / 2);
  const tm = many(tireGeo, tyres),
    cm = many(new THREE.ConeGeometry(0.45, 1.2, 8), cones);
  for (const o of obs)
    if (o.ids)
      o.parts = o.ids.map(n => [
        o.kind === 'tyre' ? tm : cm,
        n,
        (o.kind === 'tyre' ? tyres : cones)[n][0].clone()
      ]);
  people(coats.map(a => [a[0], a[1], '#c68a63', a[2]]));
  // Big screens and marquees close to the circuit
  let screens = 0;
  for (let i = 90; i < N && screens < 4; i += 140) {
    const p = at(i, -(W + M + 9));
    if (onRamp(i, 8) || !clear_(p, W + M + 6) || !free(p, 12)) continue;
    used.push(p);
    screens++;
    const g = group(i, -(W + M + 9));
    for (const z of [-5, 5]) box(0.6, 7, 0.6, 0x333338, 0, 3.5, z, g);
    box(1, 7, 13, 0x111116, 0, 10, 0, g);
    for (const k of [-1, 1]) sign('GOKARTO LIVE', '#2454d6', 12, 5.5, g, k * 0.6, 10, 0, (k * Math.PI) / 2);
  }
  const tents = [],
    poles = [];
  // Batch 1 showcase circuits: fans wear this venue's own national colours (crowds.js)
  // instead of the generic FANS palette, and a few real waving flags dot the picnic area.
  const showcaseVenue = TR.venue === 'monaco' || TR.venue === 'singapore' || TR.venue === 'spa',
    fanPalette = showcaseVenue ? countryPalette(TR.venue === 'spa' ? 'belgium' : TR.venue) : null,
    flagSpots = [];
  for (let i = 8; i < N; i += 17) {
    const s = i % 2 ? 1 : -1,
      p = at(i, s * (W + M + 10 + rnd() * 8));
    if (onRamp(i, 8) || !clear_(p, W + M + 7) || !free(p, 13)) continue;
    used.push(p);
    tents.push([p.clone().setY(3.6), fanPalette ? fanPalette[(rnd() * fanPalette.length) | 0] : FANS[(rnd() * 7) | 0]]);
    poles.push([p.clone().setY(1.4), '#f1e7d6']);
    if (showcaseVenue) flagSpots.push(p);
    for (let j = 0; j < 7; j++) {
      const q = p.clone().add(new V((rnd() - 0.5) * 9, 0.7, (rnd() - 0.5) * 9));
      fans.push([q, fanPalette ? fanPalette[(rnd() * fanPalette.length) | 0] : FANS[(rnd() * 7) | 0], '#8a5a3c', rnd() * 6]);
    }
  }
  many(new THREE.ConeGeometry(4, 2.4, 8), tents);
  many(new THREE.CylinderGeometry(2.6, 2.6, 2.8, 8), poles);
  if (showcaseVenue && flagSpots.length) {
    // one small flag near a handful of the already-verified-clear tent spots, rather than
    // one big random radius that could land a flag on the track or in the trees
    const picks = flagSpots.slice(0, 6);
    for (const p of picks) crowdFlags(1, p.x, p.z, 3, TR.venue === 'spa' ? 'belgium' : TR.venue, world);
  }

  const waves = [0, 1, 2].map(n => people(fans.filter((_, i) => i % 3 === n)));
  anim.push(t => waves.forEach((g, n) => (g.position.y = Math.max(0, Math.sin(t * 7 + n * 2.1)) * 0.22)));
  // the start gantry: lattice towers, a lit name board and the five-column start lights
  function makeGantry() {
    const g = group(3, 0),
      X = W + M + 1.6,
      steel = 0xc3c9d3,
      dark = 0x15151b;
    const bar = (x0, y0, x1, y1, z, t = 0.14) => {
      const b = box(Math.hypot(x1 - x0, y1 - y0), t, t, steel, (x0 + x1) / 2, (y0 + y1) / 2, z, g);
      b.rotation.z = Math.atan2(y1 - y0, x1 - x0);
      return b;
    };
    for (const x of [-X, X]) {
      box(2, 0.8, 1.8, 0x8d8a86, x, 0.4, 0, g);
      for (const dx of [-0.55, 0.55])
        for (const z of [-0.45, 0.45]) box(0.18, 12.8, 0.18, steel, x + dx, 6.4, z, g);
      for (let y = 0.8, n = 0; y < 12; y += 1.25, n++)
        for (const z of [-0.45, 0.45]) {
          bar(x - 0.55, y + (n % 2 ? 1.25 : 0), x + 0.55, y + (n % 2 ? 0 : 1.25), z, 0.1);
          bar(x - 0.55, y, x + 0.55, y, z, 0.1);
        }
      sign(PARTNERS[x > 0 ? 0 : 1].name, '#160f24', 3.6, 0.9, g, x, 4.4, -0.62, Math.PI);
    }
    for (const z of [-0.45, 0.45]) {
      bar(-X, 8.7, X, 8.7, z, 0.18);
      bar(-X, 9.3, X, 9.3, z, 0.18);
      for (let x = -X, n = 0; x < X - 0.1; x += X / 14, n++)
        bar(x, n % 2 ? 9.3 : 8.7, x + X / 14, n % 2 ? 8.7 : 9.3, z, 0.1);
    }
    // name board
    const board = canvasTex(2048, 224, d => {
      d.fillStyle = '#07070b';
      d.fillRect(0, 0, 2048, 224);
      for (const x0 of [0, 2048 - 168])
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 4; b++) {
            d.fillStyle = (a + b) % 2 ? '#f4f4f4' : '#07070b';
            d.fillRect(x0 + a * 56, b * 56, 56, 56);
          }
      d.textAlign = 'center';
      d.textBaseline = 'middle';
      d.fillStyle = '#ffffff';
      d.font = "italic 800 138px 'Barlow Condensed',sans-serif";
      d.fillText(TR.name.toUpperCase(), 1024, 90, 1600);
      d.fillStyle = '#ff3b30';
      d.fillRect(324, 166, 1400, 6);
      d.font = "700 40px 'Barlow Condensed',sans-serif";
      d.fillStyle = '#c9ced9';
      d.fillText('G O K A R T O   G R A N D   P R I X', 1024, 198);
      d.fillStyle = 'rgba(0,0,0,.22)';
      for (let y = 0; y < 224; y += 5) d.fillRect(0, y, 2048, 1.5);
    });
    box(X * 2 + 1.4, 2.7, 0.5, dark, 0, 10.7, 0, g);
    for (const [z, ry] of [
      [-0.27, Math.PI],
      [0.27, 0]
    ]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(X * 2 + 1, 2.5), basic(0xffffff, { map: board }));
      m.position.set(0, 10.7, z);
      m.rotation.y = ry;
      g.add(m);
    }
    // five light columns, two lamps each
    box(8.6, 0.22, 0.3, steel, 0, 8.55, -0.45, g);
    startLamps = [];
    for (let j = 0; j < 5; j++) {
      const x = (2 - j) * 1.6;
      box(0.16, 0.5, 0.16, dark, x, 8.3, -0.45, g);
      box(1.3, 2.5, 0.55, dark, x, 6.9, -0.45, g);
      const material = basic(0x2a0a0a, { fog: false });
      for (const y of [7.45, 6.35]) {
        const ring = new THREE.Mesh(new THREE.CircleGeometry(0.52, 28), basic(0x33343c));
        ring.position.set(x, y, -0.735);
        ring.rotation.y = Math.PI;
        g.add(ring);
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.43, 28), material);
        lamp.position.set(x, y, -0.745);
        lamp.rotation.y = Math.PI;
        g.add(lamp);
        box(1.05, 0.1, 0.34, dark, x, y + 0.56, -0.86, g);
      }
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: dot(),
          color: 0xff2a14,
          transparent: true,
          opacity: 0.75,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false
        })
      );
      glow.scale.set(2.3, 4, 1);
      glow.position.set(x, 6.9, -1);
      glow.visible = false;
      g.add(glow);
      startLamps.push({ material, glow });
    }
    // officials' plate on one side, lap count on the other
    const plate = (x, bg, big, small) => {
      box(2.5, 1.9, 0.25, dark, x, 7.35, -0.45, g);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 1.7),
        basic(0xffffff, {
          map: canvasTex(256, 190, d => {
            d.fillStyle = bg;
            d.fillRect(0, 0, 256, 190);
            d.fillStyle = '#fff';
            d.textAlign = 'center';
            d.textBaseline = 'middle';
            d.font = "italic 800 112px 'Barlow Condensed',sans-serif";
            d.fillText(big, 128, 78, 230);
            d.font = "700 34px 'Barlow Condensed',sans-serif";
            d.fillText(small, 128, 158, 230);
          })
        })
      );
      m.position.set(x, 7.35, -0.59);
      m.rotation.y = Math.PI;
      g.add(m);
    };
    plate(5.6, '#12357a', 'GK', 'RACE CONTROL');
    plate(-5.6, '#101016', String(cfg.laps), 'LAPS');
  }
  // Scenery by theme
  const spots = (n, clear, w = 620, d = 460, gap = 9) => {
    const a = [];
    for (let i = 0; i < n * 5 && a.length < n; i++) {
      const p = new V((x0 + x1) / 2 + (rnd() - 0.5) * w, 0, (z0 + z1) / 2 + (rnd() - 0.5) * d);
      if (
        clear_(p, clear) &&
        free(p, gap) &&
        !stands.some(u => Math.hypot(u.x - p.x, u.z - p.z) < 21) &&
        !((TR.theme === 'harbor' || TR.theme === 'marina') && p.z > z1 + 22) &&
        !(TR.venue === 'montreal' && (p.x < x0 - 125 || p.x > x1 + 125))
      )
        a.push(p);
    }
    return a;
  };
  venue();
  if (TR.venue === 'monza' || TR.venue === 'spa') {
    // the circuit runs through dense parkland and forest
    {
      const woods = {},
        add = (k, p, s) => (woods[k] = woods[k] || []).push([p.clone(), s]);
      for (const p of spots(TR.venue === 'spa' ? 420 : 300, W + M + 13, 700, 520, 7))
        add(
          TR.venue === 'spa' ? (rnd() < 0.82 ? 'pine' : 'oak') : rnd() < 0.8 ? 'oak' : 'cypress',
          p,
          0.7 + rnd() * 0.7
        );
      plant(woods);
    }
  }
  const flags = [];
  for (let i = 0; i < N; i += 22) {
    const p = at(i, -W - M - 3);
    if (!onRamp(i) && clear_(p, W + M + 1)) flags.push([i, p]);
  }
  {
    const inks = [...Array(8)].map((_, n) => '#' + new THREE.Color(hex(n)).getHexString()),
      arts = inks.map((c, n) => d => {
        d.fillStyle = c;
        d.fillRect(0, 0, 64, 44);
        d.fillStyle = '#ffffff';
        if (n % 3 === 0) {
          d.fillRect(0, 17, 64, 10);
        } else if (n % 3 === 1) {
          d.beginPath();
          d.moveTo(0, 0);
          d.lineTo(26, 22);
          d.lineTo(0, 44);
          d.fill();
        } else {
          for (let a = 0; a < 4; a++)
            for (let b = 0; b < 4; b++) if ((a + b) % 2) d.fillRect(40 + a * 6, b * 11, 6, 11);
        }
        if (n % 3 === 2) {
          d.fillStyle = '#ffffff';
          d.beginPath();
          d.arc(22, 22, 11, 0, 7);
          d.fill();
          d.fillStyle = c;
          d.beginPath();
          d.arc(22, 22, 5, 0, 7);
          d.fill();
        }
      });
    for (const [i, p] of flags) {
      const g = new THREE.Group(),
        a = at(i - 2, 0),
        b = at(i + 2, 0);
      g.position.set(p.x, 0, p.z);
      g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
      world.add(g);
      mast(g, 0, 0, 6.6, 0.09);
      cloth(arts[((i / 22) | 0) % 8], 2.7, 1.5, g, 0.08, 5.6, 0, i, 1.1);
    }
  }
  // same reasoning as the 'sea' flag in terrain.js: Imola and Madring (landlocked Madrid)
  // have no open water to show
  const water =
    (TR.theme === 'harbor' || TR.theme === 'marina') &&
    TR.venue !== 'vegas' &&
    TR.venue !== 'imola' &&
    TR.venue !== 'madring';
  if (water) {
    flat(new THREE.PlaneGeometry(1800, 700), mat(night ? 0x0b2a4a : 0x1f7fb5), 0, 0, 0).material = mat(
      night ? 0x123a63 : 0x1f7fb5
    );
    const sea = world.children[world.children.length - 1];
    sea.userData.surface = 'sea';
    sea.position.set(0, -0.05, z1 + 372);
    {
      const paint = new THREE.MeshPhongMaterial({
        vertexColors: true,
        shininess: 60,
        specular: 0x555566,
        side: THREE.DoubleSide
      });
      // hull outline seen from above (x across, bow towards +z), extruded to height t
      const hull = (w, len, t) => {
        const sh = new THREE.Shape();
        [
          [-w * 0.86, -len],
          [w * 0.86, -len],
          [w, -len * 0.1],
          [w * 0.78, len * 0.45],
          [w * 0.34, len * 0.82],
          [0, len],
          [-w * 0.34, len * 0.82],
          [-w * 0.78, len * 0.45],
          [-w, -len * 0.1]
        ].forEach(([x, z], n) => (n ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
        const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
        g.rotateX(-Math.PI / 2);
        return g;
      };
      const yacht = (trim, tiers) => {
        const L = [
          [hull(2.5, 7.6, 0.4), 0x14263f, 0, 0, 0],
          [hull(2.66, 7.9, 1.25), 0xf7f8fa, 0, 0.4, 0],
          [hull(2.7, 7.95, 0.14), trim, 0, 1.15, 0],
          [hull(2.45, 7.4, 0.1), 0xc59a66, 0, 1.65, 0]
        ];
        L.push(
          [hull(1.85, 4.4, 1.25), 0xfafbfd, 0, 1.75, -1.2],
          [hull(1.9, 4.45, 0.5), 0x1c2c44, 0, 2.15, -1.2],
          [hull(2.05, 4.6, 0.14), 0xf2f4f7, 0, 3, -1.4]
        );
        if (tiers > 1)
          L.push(
            [hull(1.3, 2.6, 1), 0xfafbfd, 0, 3.14, -2],
            [hull(1.34, 2.65, 0.38), 0x1c2c44, 0, 3.5, -2],
            [hull(1.55, 2.8, 0.12), 0xf2f4f7, 0, 4.14, -2.2]
          );
        const top = tiers > 1 ? 4.26 : 3.14;
        for (const k of [-1, 1])
          L.push(
            [bx(0.16, 1.5, 0.5), 0xf2f4f7, k * 0.95, top + 0.6, -3, -0.35],
            [bx(0.06, 0.06, 9), 0xcfd6e0, k * 2.3, 2.3, -1.6],
            [bx(0.9, 0.5, 0.9), 0xd8dde6, k * 0.8, 1.95, 4.2]
          );
        for (let z = -6; z <= 2.8; z += 1.5)
          for (const k of [-1, 1]) L.push([bx(0.07, 0.65, 0.07), 0xcfd6e0, k * 2.3, 2, z]);
        L.push(
          [bx(2.05, 0.12, 0.6), 0xf2f4f7, 0, top + 1.3, -3.3],
          [cy(0.06, 2.4, 6), 0x9aa2ae, 0, top + 2.5, -3.3],
          [sp(0.42), 0xffffff, 0, top + 1.65, -3.3],
          [bx(3.8, 0.18, 1.3), 0xc59a66, 0, 0.55, -8.3]
        );
        return bake(L).geometry;
      };
      const sail = trim => {
        const tri = (a, b, c) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute(
            'position',
            new THREE.Float32BufferAttribute([0, a[1], a[0], 0, b[1], b[0], 0, c[1], c[0]], 3)
          );
          g.computeVertexNormals();
          return g;
        };
        return bake([
          [hull(1.5, 5.6, 0.3), 0x14263f],
          [hull(1.6, 5.8, 0.85), trim, 0, 0.3, 0],
          [hull(1.45, 5.4, 0.1), 0xc59a66, 0, 1.15, 0],
          [hull(0.85, 2, 0.6), 0xfafbfd, 0, 1.25, -1],
          [cy(0.09, 12.5, 8), 0xd8dde6, 0, 7.4, 0.4],
          [cy(0.06, 4.6, 6), 0xd8dde6, 0, 3, -1.9, Math.PI / 2],
          [tri([0.5, 13.4], [0.5, 3.2], [-4, 3.2]), 0xfdfbf4],
          [tri([0.4, 12.6], [5.3, 1.7], [0.4, 2.4]), 0xf1ede2]
        ]).geometry;
      };
      const fleet = [
        yacht(0x1f4fb6, 2),
        yacht(0xc22f23, 1),
        sail(0xf7f8fa),
        yacht(0x0b7a5a, 2),
        sail(0x14263f)
      ];
      const wake = basic(0xffffff, { map: dot(), transparent: true, opacity: 0.34, depthWrite: false });
      for (let i = 0; i < (TR.venue === 'zandvoort' ? 0 : 22); i++) {
        const g = new THREE.Group(),
          p = new V(x0 - 80 + i * 23 + rnd() * 10, 0, z1 + 38 + rnd() * 76);
        world.add(g);
        g.position.copy(p);
        const big = fleet[i % fleet.length],
          boat = new THREE.Mesh(big, paint);
        boat.scale.setScalar(0.8 + rnd() * 0.45);
        boat.rotation.y = (rnd() - 0.5) * 0.5 + (i % 2 ? Math.PI : 0);
        g.add(boat);
        const foam = new THREE.Mesh(new THREE.PlaneGeometry(9, 23), wake);
        foam.rotation.x = -Math.PI / 2;
        foam.position.y = 0.08;
        g.add(foam);
        anim.push(t => {
          g.position.y = Math.sin(t * 1.2 + i) * 0.16;
          g.rotation.z = Math.sin(t * 0.8 + i) * 0.025;
        });
      }
    }
  }
  const win = facadeTex('glass', night).clone();
  win.repeat.set(3, 3);
  win.needsUpdate = true;
  if (TR.theme === 'marina')
    for (const p of spots(
      TR.venue === 'yas' ? 40 : TR.venue === 'vegas' ? 80 : 120,
      W + M + 14,
      600,
      420,
      16
    )) {
      used.push(p);
      const h = 18 + rnd() * 52,
        w = 8 + rnd() * 7,
        kind = (rnd() * 4) | 0,
        m = mesh(
          new THREE.CylinderGeometry(
            w * [0.71, 0.6, 0.25, 0.62][kind],
            w * [0.71, 0.6, 0.75, 0.5][kind],
            h,
            [4, 14, 4, 6][kind]
          ),
          0,
          p.x,
          h / 2,
          p.z
        );
      m.rotation.y = kind === 1 ? 0 : Math.PI / 4;
      m.material = night
        ? basic(0xffffff, { map: win })
        : new THREE.MeshLambertMaterial({ map: win, color: [0xbfd8ee, 0xdfe6ee, 0x9fc4d8][(rnd() * 3) | 0] });
      const cap = mesh(
        new THREE.CylinderGeometry(
          w * [0.74, 0.63, 0.27, 0.65][kind],
          w * [0.74, 0.63, 0.27, 0.65][kind],
          0.6,
          [4, 14, 4, 6][kind]
        ),
        0,
        p.x,
        h + 0.3,
        p.z
      );
      cap.rotation.y = m.rotation.y;
      cap.material = basic([0x2ee6cf, 0xff5fa8, 0x8f7bff][(rnd() * 3) | 0]);
    }
  // Madring gets its own IFEMA exhibition-hall buildings in landmarks.js instead of this
  // generic pastel waterfront block
  if (TR.theme === 'harbor' && TR.venue !== 'zandvoort' && TR.venue !== 'imola' && TR.venue !== 'madring') {
    const pal =
      TR.venue === 'baku'
        ? [0xd9bd8c, 0xcaa874, 0xe6d3ac, 0xbfa580, 0xd0b898]
        : [0xf3d9b1, 0xe8a68a, 0xf1ede4, 0xd7c4e0, 0xbcd9d2];
    for (const p of spots(TR.venue === 'baku' ? 110 : 170, W + M + 13, 560, 380, 13)) {
      used.push(p);
      const h = 6 + rnd() * 13,
        w = 8 + rnd() * 6;
      tower_(w, h, w, 'flats', pal[(rnd() * 5) | 0], p.x, 0, p.z);
      const T = [
        [bx(w + 0.9, 0.5, w + 0.9), 0xf4ecdc, 0, h + 0.25, 0],
        [bx(w + 0.3, 1.1, w + 0.3), 0xd8cdb8, 0, 0.55, 0]
      ];
      if (TR.venue !== 'baku' && rnd() < 0.6)
        T.push(
          [
            new THREE.ConeGeometry(w * 0.76, 3, 4),
            [0xb4553a, 0xa8482f, 0xc0664a][(rnd() * 3) | 0],
            0,
            h + 2,
            0,
            0,
            Math.PI / 4
          ],
          [bx(0.8, 2.2, 0.8), 0x9a5a44, w * 0.22, h + 2.4, 0]
        );
      else {
        for (const k of [-1, 1])
          T.push(
            [bx(w + 0.9, 0.9, 0.3), 0xe6dcc6, 0, h + 0.9, k * (w / 2 + 0.3)],
            [bx(0.3, 0.9, w + 0.9), 0xe6dcc6, k * (w / 2 + 0.3), h + 0.9, 0]
          );
        T.push(
          [bx(2, 1.3, 2.6), 0x9aa0a8, -w * 0.18, h + 1.15, 0],
          [bx(1.4, 0.9, 1.4), 0x7d828c, w * 0.22, h + 0.95, w * 0.15]
        );
      }
      const t = bake(T);
      t.position.set(p.x, 0, p.z);
      world.add(t);
    }
  }

  flora();
  houses();
  const cars = [],
    roofs = [];
  for (const p of spots(40, W + M + 22, 620, 440, 18))
    for (let j = 0; j < 4; j++) {
      const q = p.clone().add(new V(j * 4, 0.8, 0));
      if (clear_(q, W + M + 14)) {
        cars.push([q, FANS[(rnd() * 7) | 0]]);
        roofs.push([q.clone().setY(2), '#dfe8f0']);
      }
    }
  {
    const wheels = [];
    for (const x of [-1.15, 1.15])
      for (const z of [-1.45, 1.45])
        wheels.push(
          [cy(0.52, 0.38, 8), 0x15161a, x, -0.28, z, 0, 0, Math.PI / 2],
          [cy(0.26, 0.42, 5), 0x9aa0aa, x, -0.28, z, 0, 0, Math.PI / 2]
        );
    many(
      bake([
        [bx(2.3, 0.8, 4.6), 0xffffff, 0, 0.1, 0],
        [bx(2.2, 0.35, 1.2), 0xffffff, 0, 0.55, 1.65],
        [bx(1.95, 0.7, 2.3), 0x2a3a52, 0, 0.82, -0.3],
        [bx(2.05, 0.14, 1.9), 0xffffff, 0, 1.24, -0.35],
        [bx(1.7, 0.22, 0.08), 0xfff4c4, 0, 0.2, 2.32],
        [bx(1.7, 0.22, 0.08), 0xd5202f, 0, 0.2, -2.32],
        ...wheels
      ]).geometry,
      cars,
      new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x555555 })
    );
  }
  if (TR.theme === 'desert') {
    for (const p of spots(26, W + M + 9, 420, 300, 9)) {
      const g = new THREE.Group();
      g.position.copy(p);
      g.rotation.y = rnd() * 6;
      world.add(g);
      box(1.3, 1.5, 3, 0xa9743f, 0, 2.4, 0, g);
      mesh(new THREE.SphereGeometry(0.8, 7, 5), 0xa9743f, 0, 3.3, 0, g);
      box(0.5, 2, 0.5, 0xa9743f, 0, 3.3, 1.7, g);
      box(0.6, 0.6, 1.1, 0x8d5f33, 0, 4.4, 2, g);
      for (const x of [-0.45, 0.45])
        for (const z of [-1.1, 1.1]) box(0.28, 1.8, 0.28, 0x8d5f33, x, 0.9, z, g);
    }
    for (const p of spots(60, W + M + 12, 640, 460, 14))
      mesh(new THREE.SphereGeometry(8 + rnd() * 8, 10, 6), 0xe0ac72, p.x, -6, p.z).scale.y = 0.45;
  }
  if (!water)
    for (const p of spots(6, W + M + 20, 300, 200, 24)) {
      used.push(p);
      const m = flat(new THREE.CircleGeometry(13 + rnd() * 6, 24), mat(0x2f8fc0), p.x, 0.02, p.z);
      m.scale.y = 0.7;
      mesh(new THREE.TorusGeometry(2.5, 0.25, 5, 20), 0xffffff, p.x, 0.3, p.z).rotation.x = Math.PI / 2;
    }
  if (TR.venue === 'monaco') {
    const s = Math.round(N * 0.46);
    for (let i = s; i < s + 63; i += 7) {
      if (!clear_(at(i, W + M + 2), W + M) || !clear_(at(i, -W - M - 2), W + M)) continue;
      const g = group(i, 0),
        o = W + M + 1.6;
      for (const x of [-o, o]) box(1, 8, 1.4, 0x6a6a74, x, 4, 0, g);
      box(o * 2 + 1, 0.8, DS * 4, 0x55555f, 0, 8.4, 0, g);
      const l = box(3, 0.15, 1, 0, 0, 7.9, 0, g);
      l.material = basic(0xffe9a8);
    }
  }
  if (TR.venue === 'madring') {
    // two overhead motorway tunnels; the roof sits well above real scale so the chase camera never clips it
    const o = W + M + 1.6,
      roofY = 15.5;
    for (const start of [0.06, 0.46]) {
      const s = Math.round(N * start);
      for (let i = s; i < s + 44; i += 7) {
        if (!clear_(at(i, o + 2), o) || !clear_(at(i, -o - 2), o)) continue;
        const g = group(i, 0);
        for (const x of [-o, o]) box(1.4, roofY, 1.6, 0x8f949c, x, roofY / 2, 0, g);
        box(o * 2 + 1.4, 1, DS * 4, 0x7a7f88, 0, roofY + 0.5, 0, g);
      }
    }
    // the banked sweep of Turn 12: a curved spectator terrace rising on the outside edge
    const bendAt = Math.round(N * 0.835),
      side = K[bendAt] > 0 ? -1 : 1;
    for (let i = bendAt - 20; i < bendAt + 20; i += 3) {
      if (!clear_(at(i, side * (o + 8)), 8)) continue;
      const g = group(i, side * (o + 3));
      box(6, 0.6, 2.6, 0xc9a227, 0, 0.3, 0, g);
      for (let t = 1; t < 5; t++) box(6, 0.5, 2.3 - t * 0.35, 0xd8d8de, 0, 0.3 + t * 0.55, -t * 1.1, g);
    }
  }

  landmarks();
  // Landmarks
  const fw = new THREE.Group();
  fw.visible = false;
  fw.position.set(x1 + 75, 46, 20);
  fw.rotation.y = Math.PI / 2;
  world.add(fw);
  const wh = new THREE.Group();
  fw.add(wh);
  mesh(new THREE.TorusGeometry(38, 1, 6, 40), 0, 0, 0, 0, wh).material = basic(night ? 0xff7ad9 : 0xffffff);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    box(76, 0.5, 0.5, 0xdddddd, 0, 0, 0, wh).rotation.z = a;
    const c = box(5, 5, 4, 0, Math.cos(a) * 38, Math.sin(a) * 38, 0, wh);
    c.material = night ? basic(hex(i)) : mat(hex(i));
  }
  for (const x of [-14, 14]) box(2, 52, 2, 0xbbbbbb, x, -23, 3, fw).rotation.z = x > 0 ? 0.28 : -0.28;
  anim.push(t => (wh.rotation.z = t * 0.15));
  balloons();
  helicopter(night);

  // Trees native to each place
  function flora() {
    // Batch 1 showcase circuits: genuinely distinct tree species from js/world/foliage.js,
    // in place of the shared generic tree-shape pipeline used by every other venue below.
    if (TR.venue === 'monaco' || TR.venue === 'singapore' || TR.venue === 'spa') {
      const mix = {
        monaco: [
          ['pine_umbrella', 0.4],
          ['cypress', 0.35],
          ['olive', 0.25]
        ],
        singapore: [
          ['supertree', 0.3],
          ['palm_coconut', 0.45],
          ['palm_date', 0.25]
        ],
        spa: [
          ['broadleaf', 0.55],
          ['alpine', 0.45]
        ]
      }[TR.venue];
      const n = TR.venue === 'spa' ? 260 : 150,
        byKind = {};
      for (const p of spots(n, W + M + 7, 680, 500, 7)) {
        let r = rnd(),
          kind = mix[mix.length - 1][0];
        for (const [k, w] of mix) {
          if (r < w) {
            kind = k;
            break;
          }
          r -= w;
        }
        (byKind[kind] = byKind[kind] || []).push([p, rnd() * Math.PI * 2, 0.8 + rnd() * 0.55]);
      }
      for (const k in byKind) plantFoliage(k, byKind[k]);
      return;
    }
    const th =
        TR.venue === 'spa'
          ? 'alpine'
          : TR.venue === 'zandvoort'
            ? 'dunes'
            : TR.venue === 'baku'
              ? 'harbor'
              : // Sepang-style Monsoon Twin is built on a palm-oil plantation, not temperate
                // forest - give it the tropical palm flora used by the marina/coastal venues
                TR.venue === 'monsoon'
                ? 'marina'
                : TR.theme,
      bins = {},
      put = (k, p, c, ry = 0, s = 1) => (bins[k] = bins[k] || []).push([p, c, ry, s]),
      off = (p, x, y, z, s = 1) => p.clone().add(new V(x * s, y * s, z * s)),
      pick_ = a => a[(rnd() * a.length) | 0];
    const trees = {},
      tree = (k, p, s) => (trees[k] = trees[k] || []).push([p.clone(), s]),
      shades = [];
    const palm = (p, s) => {
      const a = rnd() * 6.28;
      put('ptrunk', p, pick_(['#8a6440', '#7a5836']), a, s);
      const top = off(p, Math.cos(a) * 1.25, 8, -Math.sin(a) * 1.25, s);
      for (let j = 0; j < 11; j++)
        put(
          'frond',
          top,
          pick_(th === 'desert' ? ['#8aa648', '#9bb04c', '#749446'] : ['#3fa055', '#5abb60', '#35924a']),
          j * 0.57 + rnd() * 0.3,
          s * (0.9 + rnd() * 0.35)
        );
      put('clump', off(top, 0, -0.35, 0), th === 'india' ? '#8a7a30' : '#a86a28', 0, s * 0.2);
      shades.push([p, 3 * s]);
    };
    const oak = (p, s, cols) => {
      const c = cols.join();
      tree(
        c.includes('#ffb7d0')
          ? 'cherry'
          : c.includes('#d8402c') || (c.includes('#d8582c') && rnd() < 0.5)
            ? 'maple'
            : 'oak',
        p,
        s
      );
    };
    const flat_ = (p, s, cols) => tree(cols[0] === '#e8452c' ? 'flame' : 'umbrella', p, s);
    const pine = (p, s, snowy) => tree(snowy ? 'snowpine' : 'pine', p, s);
    const bamboo = p => {
      for (let j = 0; j < 3; j++)
        tree('bamboo', off(p, rnd() * 5 - 2.5, 0, rnd() * 5 - 2.5), 0.7 + rnd() * 0.5);
    };
    const each = (n, clear, gap, fn, w = 720, d = 520) => {
      for (const p of spots(
        TR.venue === 'silverstone' ? (n * 0.3) | 0 : TR.venue === 'austin' ? (n * 0.4) | 0 : n,
        W + M + clear,
        w,
        d,
        gap
      ))
        fn(p, 0.75 + rnd() * 0.6);
    };
    if (th === 'dunes') {
      each(50, 6, 8, (p, s) => tree('drybush', p, s * 0.8));
    } else if (th === 'desert') {
      each(120, 3, 7, palm, 620, 460);
      each(160, 5, 4, (p, s) => tree('drybush', p, s * 0.75));
    } else if (th === 'forest') {
      each(330, 6, 6, (p, s) =>
        oak(
          p,
          s,
          TR.venue === 'montreal'
            ? ['#d8582c', '#e8a02a', '#3f7f34', '#55953a', '#b83a2a']
            : ['#3f7f34', '#55953a', '#2f6a2c', '#6ba23e']
        )
      );
      each(120, 5, 4, (p, s) => tree('cypress', p, s));
      each(90, 7, 8, (p, s) => flat_(p, s, ['#2f6236', '#3b7040'], '#7a5a40'));
    } else if (th === 'alpine') {
      each(620, 6, 5, (p, s) => pine(p, s, TR.venue !== 'spa' && rnd() < 0.55));
      each(60, 6, 6, (p, s) => {
        tree('oak', p, s * 0.7);
      });
    } else if (th === 'sakura') {
      each(250, 4, 6, (p, s) => oak(p, s, ['#ffb7d0', '#ff9ac0', '#ffd3e2', '#f783ac']));
      each(55, 8, 9, bamboo);
      each(50, 6, 8, (p, s) => oak(p, s * 0.9, ['#d8402c', '#e8632a', '#b82c2c']));
      each(70, 7, 6, (p, s) => pine(p, s * 0.9));
    } else if (th === 'harbor') {
      each(45, 3, 6, palm, 620, 460);
      each(90, 4, 5, (p, s) => tree('cypress', p, s * 0.8));
      each(30, 6, 9, (p, s) => flat_(p, s, ['#38703c', '#45803e'], '#8a6a4c'));
    } else if (th === 'marina') {
      each(95, 3, 7, palm, 620, 460);
      each(60, 5, 5, (p, s) => tree('bush', p, s * 0.9));
    } else {
      each(80, 3, 9, palm);
      each(60, 8, 13, (p, s) => {
        if (p) return tree('banyan', p, s);
        put('fat', off(p, 0, 2, 0, s), '#7a6450', 0, s);
        for (let j = 0; j < 7; j++) {
          const a = j * 0.9,
            R_ = j ? 3.1 : 0;
          put(
            'clump',
            off(p, Math.cos(a) * R_, j ? 5.2 : 6.6, Math.sin(a) * R_, s),
            pick_(['#2f6a2c', '#3d7a30', '#4f8a34']),
            rnd() * 6,
            s * 1.15
          );
          if (j && j % 2)
            put('cane', off(p, Math.cos(a) * R_ * 0.9, 2, Math.sin(a) * R_ * 0.9, s), '#8a7458', 0, s * 0.5);
        }
      });
      each(90, 5, 7, (p, s) => flat_(p, s, ['#e8452c', '#f2682a', '#d8322c'], '#6b4a36'));
      each(90, 4, 6, (p, s) => oak(p, s * 0.85, ['#4f8a34', '#6a9c3a', '#3a7030']));
    }
    plant(trees);
    contact(shades);
    const frond = new THREE.PlaneGeometry(4.6, 1.5, 8, 2),
      fp = frond.attributes.position;
    for (let i = 0; fp && i < fp.count; i++) {
      const t = fp.getX(i) / 4.6 + 0.5,
        w = fp.getY(i),
        k = Math.sin(Math.PI * Math.min(0.97, t * 0.86 + 0.1));
      fp.setXYZ(i, t * 4.6, 1.9 * t - 3 * t * t - Math.abs(w) * 0.5 * k, w * k * (1 + (i % 2) * 0.18));
    }
    frond.computeVertexNormals && frond.computeVertexNormals();
    const bent = new THREE.CylinderGeometry(0.24, 0.46, 8, 7, 8),
      bp = bent.attributes.position;
    for (let i = 0; bp && i < bp.count; i++) {
      const t = bp.getY(i) / 8 + 0.5,
        ring = 1 + (Math.round(t * 8) % 2) * 0.14;
      bp.setXYZ(i, bp.getX(i) * ring + t * t * 1.25, t * 8, bp.getZ(i) * ring);
    }
    bent.computeVertexNormals && bent.computeVertexNormals();
    const cyp = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.55, 0.3],
        [1.25, 2.2],
        [1.15, 4.6],
        [0.7, 7],
        [0, 9.2]
      ].map(a => new THREE.Vector2(...a)),
      8
    );
    // foliage built from many small lumps, shaded as one soft crown and speckled with leaves
    const leafTex = skinTex('leaf', 128, 128, (d, r, w, h) => {
      d.fillStyle = '#c4c4c4';
      d.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const v = r();
        d.fillStyle = v < 0.45 ? `rgba(0,0,0,${0.12 + r() * 0.3})` : `rgba(255,255,235,${0.15 + r() * 0.55})`;
        d.beginPath();
        d.ellipse(r() * w, r() * h, 2 + r() * 3.5, 1 + r() * 1.8, r() * 3, 0, 7);
        d.fill();
      }
    });
    const leafy = (parts, soft) => {
      const pos = [],
        uv = [],
        nor = [],
        col = [],
        h = (x, y, z) => {
          const v = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5;
          return v - Math.floor(v);
        };
      let y0 = 1e9,
        y1 = -1e9;
      const list = parts.map(([geo, x, y, z, j]) => {
        const g = geo.index ? geo.toNonIndexed() : geo,
          p = g.attributes.position,
          q = [];
        for (let i = 0; i < p.count; i++) {
          const a = p.getX(i),
            b = p.getY(i),
            c = p.getZ(i),
            k = 1 + (h(a, b, c) - 0.5) * j,
            v = [a * k + x, b * (1 + (h(c, a, b) - 0.5) * j * 0.6) + y, c * k + z];
          y0 = Math.min(y0, v[1]);
          y1 = Math.max(y1, v[1]);
          q.push(v);
        }
        return [g, q];
      });
      for (const [g, q] of list) {
        const t = g.attributes.uv;
        for (let i = 0; i < q.length; i += 3) {
          const my = (q[i][1] + q[i + 1][1] + q[i + 2][1]) / 3,
            shade = (0.6 + (0.55 * (my - y0)) / (y1 - y0 || 1)) * (0.86 + h(q[i][0], my, i) * 0.28);
          for (let n = i; n < i + 3; n++) {
            const [a, b, c] = q[n];
            pos.push(a, b, c);
            uv.push(t.getX(n) * soft, t.getY(n) * soft);
            const ny = (b - (y0 + y1) / 2) * 1.2 + (y1 - y0) * 0.18,
              l = Math.hypot(a, ny, c) || 1;
            nor.push(a / l, ny / l, c / l);
            col.push(shade, shade, shade);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      for (const [n, a, s] of [
        ['position', pos, 3],
        ['uv', uv, 2],
        ['normal', nor, 3],
        ['color', col, 3]
      ])
        g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
      return g;
    };
    const lump = (r, x, y, z, j = 0.55) => [new THREE.IcosahedronGeometry(r, 0), x, y, z, j],
      bunch = (R0, n, flat) => {
        const L = [lump(R0 * 0.78, 0, 0, 0)];
        for (let i = 0; i < n; i++) {
          const a = i * 2.4,
            u = 1 - (2 * (i + 0.5)) / n,
            w = Math.sqrt(1 - u * u);
          L.push(
            lump(R0 * 0.42, Math.cos(a) * w * R0 * 0.72, u * R0 * 0.66 * flat, Math.sin(a) * w * R0 * 0.72)
          );
        }
        return L;
      };
    const geos = {
      ptrunk: bent,
      frond,
      trunk: new THREE.CylinderGeometry(0.3, 0.5, 3.2, 6),
      tall: new THREE.CylinderGeometry(0.22, 0.42, 6, 6),
      fat: new THREE.CylinderGeometry(0.9, 1.5, 4, 8),
      clump: leafy(bunch(2.6, 11, 1), 3),
      crown: leafy(
        bunch(3.3, 13, 0.5).map(([g, x, y, z, j]) => [g.scale(1, 0.55, 1), x, y * 0.6, z, j]),
        3
      ),
      fir: leafy([[new THREE.ConeGeometry(2.6, 5.5, 13, 4), 0, 0, 0, 0.42]], 3),
      fir2: leafy([[new THREE.ConeGeometry(1.8, 4, 11, 3), 0, 0, 0, 0.4]], 2),
      tip: new THREE.ConeGeometry(0.72, 1.5, 7),
      cane: new THREE.CylinderGeometry(0.13, 0.17, 8, 5),
      tuft: new THREE.ConeGeometry(0.9, 1.8, 5),
      cypress: cyp,
      shrub: leafy(bunch(1.5, 6, 0.8), 2)
    };
    const leaves = new Set(['clump', 'crown', 'fir', 'fir2', 'shrub']);
    const frondMap = skinTex('frond', 256, 96, (d, r, w, h) => {
      d.clearRect(0, 0, w, h);
      for (let x = 4; x < w - 6; x += 5) {
        const t = x / w,
          l = (h / 2 - 4) * Math.sin(Math.PI * Math.min(0.96, t * 0.82 + 0.12));
        for (const k of [-1, 1]) {
          const v = (150 + r() * 105) | 0;
          d.strokeStyle = `rgb(${v},${v},${v})`;
          d.lineWidth = 3 + r() * 2;
          d.beginPath();
          d.moveTo(x, h / 2);
          d.quadraticCurveTo(x + 12, h / 2 + k * l * 0.6, x + 22 + r() * 8, h / 2 + k * l);
          d.stroke();
        }
      }
      d.strokeStyle = '#d8d8c0';
      d.lineWidth = 4;
      d.beginPath();
      d.moveTo(0, h / 2);
      d.lineTo(w - 8, h / 2);
      d.stroke();
    });
    for (const k in bins)
      many(
        geos[k],
        bins[k],
        new THREE.MeshLambertMaterial({
          side: THREE.DoubleSide,
          vertexColors: leaves.has(k),
          map: k === 'frond' ? frondMap : leaves.has(k) ? leafTex : null,
          alphaTest: k === 'frond' ? 0.4 : 0
        })
      );
  }
  // Houses and towers that belong to each place, built once and repeated
  function houses() {
    tufts();
    const th = TR.venue === 'baku' ? 'desert' : TR.theme,
      night = env.time === 'night',
      glass = night ? 0xffd98a : 0x3f5870,
      pyr = (r, h) => {
        const g = new THREE.ConeGeometry(r, h, 4);
        g.rotateY(Math.PI / 4);
        return g;
      };
    const place_ = (protos, n, minR, gap) => {
      if (!protos.length) return;
      spots(n, W + M + minR, 560, 420, gap).forEach((p, i) => {
        used.push(p);
        const m = new THREE.Mesh(protos[i % protos.length], paint);
        m.position.copy(p);
        m.rotation.y = rnd() * 6.28;
        m.scale.setScalar(0.85 + rnd() * 0.4);
        world.add(m);
      });
    };
    // Batch 1 showcase circuits: genuinely distinct architectural styles from
    // js/world/buildings.js, scattered with the same place_() helper used elsewhere here.
    if (TR.venue === 'monaco' || TR.venue === 'singapore' || TR.venue === 'spa') {
      buildingsReady();
      const styles = {
        monaco: ['mediterranean', 'mediterranean_big', 'townhouse', 'townhouse_big'],
        singapore: ['shophouse', 'shophouse_big', 'desert_tower', 'desert_tower_big'],
        spa: ['chalet', 'chalet_big']
      }[TR.venue];
      place_(
        styles.map(k => BUILDINGS[k].geometry),
        TR.venue === 'spa' ? 10 : 20,
        16,
        24
      );
      return;
    }
    const win = (L, w, h, d, y, cols, rows, arch) => {
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = ((i + 0.5) / cols) * w - w / 2,
            yy = y + j * 2.6;
          for (const s of [-1, 1]) {
            L.push(
              [bx(0.9, 1.3, 0.18), glass, x, yy, (s * d) / 2],
              [bx(1.16, 1.56, 0.1), 0xfbf6ea, x, yy, (s * d) / 2],
              [bx(1.34, 0.14, 0.42), 0xe6dcc8, x, yy - 0.82, (s * d) / 2],
              [bx(0.08, 1.3, 0.2), 0xfbf6ea, x, yy, (s * d) / 2]
            );
            if (!arch || (i + j) % 2)
              for (const k of [-1, 1])
                L.push([
                  bx(0.38, 1.36, 0.14),
                  [0x3f7a5a, 0x3a6a9a, 0x8a4a3a][(cols + rows) % 3],
                  x + k * 0.8,
                  yy,
                  (s * d) / 2
                ]);
            if (arch) L.push([cy(0.45, 0.12, 10), glass, x, yy + 0.65, (s * d) / 2, Math.PI / 2]);
          }
        }
    };
    const make = fn => {
      const L = [];
      fn(L);
      return bake(L).geometry;
    };
    if (th === 'desert') {
      const sand = [0xe8c794, 0xd9ac74, 0xf1dcb4];
      place_(
        sand.map((c, k) =>
          make(L => {
            const w = 8 + k * 2,
              h = 4 + k * 1.4;
            L.push([bx(w, h, 7), c, 0, h / 2, 0], [bx(w + 0.4, 0.5, 7.4), 0xb98552, 0, h + 0.2, 0]);
            for (let i = 0; i <= w; i += 1.4)
              for (const s of [-1, 1]) L.push([bx(0.6, 0.7, 0.4), c, i - w / 2, h + 0.7, s * 3.5]);
            win(L, w, h, 7, 2, 3, k ? 2 : 1, true);
            if (k === 2)
              L.push(
                [new THREE.SphereGeometry(2.4, 14, 8, 0, 6.283, 0, 1.6), 0xf8f0dc, 1.5, h + 0.4, 0],
                [cy(0.12, 1.6, 6), 0xd4af37, 1.5, h + 3.4, 0]
              );
          })
        ),
        34,
        15,
        16
      );
      place_(
        [
          make(L => {
            L.push(
              [bx(4, 13, 4), 0xd9ac74, 0, 6.5, 0],
              [bx(4.6, 0.6, 4.6), 0xb98552, 0, 13, 0],
              [bx(3.6, 4, 3.6), 0xe8c794, 0, 15.3, 0],
              [bx(4.4, 0.6, 4.4), 0xb98552, 0, 17.6, 0]
            );
            for (const x of [-1, 0, 1])
              for (const s of [-1, 1])
                L.push(
                  [bx(0.55, 3, 0.2), 0x5a3a28, x, 15.2, s * 1.85],
                  [bx(0.2, 3, 0.55), 0x5a3a28, s * 1.85, 15.2, x]
                );
            for (const x of [-1.6, 1.6])
              for (const z of [-1.6, 1.6]) L.push([cy(0.12, 1.6, 5), 0x6b4a2f, x, 18.6, z]);
          })
        ],
        9,
        18,
        30
      );
    } else if (th === 'forest') {
      const villa = (c, w, h) =>
        make(L => {
          L.push(
            [bx(w, h, 6.5), c, 0, h / 2, 0],
            [pyr(w * 0.78, 3), 0xb4553a, 0, h + 1.5, 0],
            [bx(0.9, 2, 0.9), 0xa8503c, w * 0.25, h + 2.2, 1],
            [bx(1.4, 2.4, 0.16), 0x6b4a2f, 0, 1.2, 3.27]
          );
          win(L, w, h, 6.5, 3.6, 3, h > 6 ? 2 : 1, true);
        });
      place_([villa(0xf2d7a6, 9, 6), villa(0xe9b384, 8, 8), villa(0xf4ead8, 11, 5.5)], 30, 15, 18);
      if (TR.venue === 'monza')
        place_(
          [
            make(L => {
              L.push(
                [bx(4.4, 22, 4.4), 0xd8b48a, 0, 11, 0],
                [bx(5, 0.6, 5), 0xf4ead8, 0, 17.5, 0],
                [bx(5, 0.6, 5), 0xf4ead8, 0, 22, 0],
                [pyr(3.6, 7), 0xa8462e, 0, 25.6, 0]
              );
              for (const s of [-1, 1])
                L.push(
                  [bx(1.6, 2.6, 0.2), 0x3a2a22, 0, 19.6, s * 2.2],
                  [bx(0.2, 2.6, 1.6), 0x3a2a22, s * 2.2, 19.6, 0],
                  [cy(0.8, 0.2, 12), 0xfdf6e8, 0, 15, s * 2.22, Math.PI / 2]
                );
            })
          ],
          4,
          26,
          40
        );
    } else if (th === 'sakura') {
      const home = (w, wall) =>
        make(L => {
          L.push([bx(w, 4.2, 6), wall, 0, 2.4, 0], [bx(w + 1.6, 0.4, 7.6), 0x6b4a36, 0, 0.3, 0]);
          for (let x = -w / 2; x <= w / 2 + 0.1; x += w / 4)
            L.push([bx(0.3, 4.2, 6.15), 0x4a3228, x, 2.4, 0]);
          for (const s of [-1, 1])
            L.push(
              [bx(w + 2.4, 0.35, 4.8), 0x2e3646, 0, 5.7, s * 2, s * 0.5],
              [bx(w + 2.6, 0.3, 0.7), 0x454f64, 0, 4.75, s * 4.1]
            );
          L.push([bx(w + 2.6, 0.55, 0.6), 0x1c222e, 0, 6.95, 0]);
          win(L, w, 4, 6, 2.2, 3, 1);
        });
      place_([home(9, 0xf4ece0), home(12, 0xe8d8bc), home(8, 0xf8f4ec)], 32, 14, 17);
    } else if (th === 'india') {
      const haveli = (c, h) =>
        make(L => {
          L.push(
            [bx(9, h, 7), c, 0, h / 2, 0],
            [bx(9.8, 0.5, 7.8), 0xfdf6e8, 0, h, 0],
            [bx(9.6, 0.35, 7.6), 0xfdf6e8, 0, h * 0.52, 0]
          );
          for (let i = -4; i <= 4; i += 1.6)
            for (const s of [-1, 1]) L.push([bx(0.7, 0.8, 0.35), c, i, h + 0.55, s * 3.6]);
          win(L, 9, h, 7, 2, 3, Math.floor((h - 1) / 2.8), true);
          for (const x of [-2.8, 2.8])
            L.push(
              [bx(2, 0.3, 1.2), 0xfdf6e8, x, h * 0.55, 4],
              [bx(1.7, 1.9, 0.8), 0xfdf6e8, x, h * 0.55 + 1.1, 3.9],
              [bx(0.9, 1.3, 0.1), 0x8a3a46, x, h * 0.55 + 1, 4.32],
              [new THREE.SphereGeometry(1, 10, 6, 0, 6.283, 0, 1.6), c, x, h * 0.55 + 2, 3.9]
            );
          for (const x of [-3, 3]) {
            for (const dx of [-0.8, 0.8])
              for (const dz of [-0.8, 0.8]) L.push([cy(0.13, 2, 6), 0xfdf6e8, x + dx, h + 1.2, dz]);
            L.push(
              [bx(2.4, 0.25, 2.4), 0xfdf6e8, x, h + 2.3, 0],
              [new THREE.SphereGeometry(1.3, 12, 8, 0, 6.283, 0, 1.6), 0xfdf6e8, x, h + 2.4, 0],
              [cy(0.08, 1, 5), 0xd4af37, x, h + 4, 0]
            );
          }
        });
      place_(
        [haveli(0xe8908a, 9), haveli(0xf2b060, 7.5), haveli(0x7fb0d0, 10.5), haveli(0xf4d8a0, 8)],
        30,
        15,
        18
      );
    } else if (th === 'harbor') {
      const casa = (c, h) =>
        make(L => {
          L.push([bx(7, h, 6), c, 0, h / 2, 0], [pyr(5.6, 2.6), 0xb4553a, 0, h + 1.3, 0]);
          for (let y = 3.4; y < h; y += 2.6)
            for (const s of [-1, 1]) L.push([bx(5.6, 0.16, 0.8), 0x3a4656, 0, y - 0.8, s * 3.3]);
          win(L, 7, h, 6, 2, 3, Math.floor(h / 2.6), false);
        });
      place_([casa(0xf3d9b1, 8), casa(0xe8a68a, 11), casa(0xbcd9d2, 9), casa(0xf7f2e8, 13)], 24, 13, 14);
    }
  }
  // a television helicopter: glazed nose, tapered tail, four thin blades and skids
  function helicopter(night) {
    const he = new THREE.Group(),
      body = new THREE.Group();
    he.position.set(165, 36, 0);
    body.scale.setScalar(1.15);
    he.add(body);
    world.add(he);
    const gloss = (c, o = {}) =>
        new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: 80, specular: 0x777788 }, o)),
      white = gloss(0xf1f2f6),
      red = gloss(0xc81f2e),
      dark = gloss(0x1a1b22),
      metal = gloss(0x9aa0ac),
      glass = gloss(0x254a78, { shininess: 160, specular: 0xcfe6ff });
    const add = (g, m, x = 0, y = 0, z = 0, parent = body) => {
        const o = new THREE.Mesh(g, m);
        o.position.set(x, y, z);
        parent.add(o);
        return o;
      },
      ball = () => new THREE.SphereGeometry(1, 28, 18);
    add(ball(), white).scale.set(1.3, 1.25, 2.7);
    add(ball(), glass, 0, 0.2, 1.35).scale.set(1.22, 1.08, 1.55);
    for (const a of [-0.42, 0.42]) {
      const f = add(new THREE.TorusGeometry(1, 0.03, 6, 40, Math.PI), white, 0, 0.2, 1.35);
      f.rotation.set(0, Math.PI / 2 + a, 0);
      f.scale.set(1.56, 1.09, 1.2);
    }
    add(new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 1.72, 0.42), red).scale.set(1.325, 1.275, 2.73);
    add(ball(), red, 0, 1.05, -0.45).scale.set(0.82, 0.62, 1.65);
    add(cy(0.2, 0.5, 10), dark, 0.45, 1.25, -1.7).rotation.x = 1.45;
    const boom = add(new THREE.CylinderGeometry(0.5, 0.17, 5.6, 14), white, 0, 0.42, -4.9);
    boom.rotation.x = 1.52;
    add(new THREE.CylinderGeometry(0.26, 0.2, 1.5, 12), red, 0, 0.55, -7.2).rotation.x = 1.52;
    const fin = new THREE.Shape();
    [
      [0, 0],
      [1.1, 0],
      [1.75, 1.9],
      [1.05, 1.9]
    ].forEach(([x, y], i) => (i ? fin.lineTo(x, y) : fin.moveTo(x, y)));
    const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.12, bevelEnabled: false });
    add(fg, red, -0.06, 0.5, -6.5).rotation.y = Math.PI / 2;
    add(fg.clone(), red, 0.06, 0.5, -7.1).rotation.set(Math.PI, Math.PI / 2, 0);
    add(bx(2.6, 0.07, 0.6), white, 0, 0.5, -5.9);
    for (const x of [-1.3, 1.3]) add(bx(0.07, 0.75, 0.7), red, x, 0.5, -5.95);
    const tail = new THREE.Group();
    tail.position.set(0.32, 0.65, -7.55);
    body.add(tail);
    add(cy(0.14, 0.3, 10), metal, 0, 0, 0, tail).rotation.z = Math.PI / 2;
    for (const a of [0, Math.PI / 2]) add(bx(0.04, 2.2, 0.17), dark, 0.1, 0, 0, tail).rotation.x = a;
    add(cy(0.13, 0.9, 10), metal, 0, 1.85, -0.2);
    add(cy(0.34, 0.18, 14), dark, 0, 2.27, -0.2);
    const rotor = new THREE.Group();
    rotor.position.set(0, 2.32, -0.2);
    body.add(rotor);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        b = add(bx(6, 0.045, 0.3), dark, Math.cos(a) * 3.15, 0, -Math.sin(a) * 3.15, rotor);
      b.rotation.y = a;
      const tip = add(bx(0.5, 0.05, 0.31), basic(0xf2c14e), Math.cos(a) * 5.9, 0, -Math.sin(a) * 5.9, rotor);
      tip.rotation.y = a;
    }
    const blur = add(
      new THREE.CircleGeometry(6.2, 48),
      basic(0xdfe6f5, { transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
      0,
      2.31,
      -0.2
    );
    blur.rotation.x = -Math.PI / 2;
    for (const x of [-1.15, 1.15]) {
      add(cy(0.09, 4.6, 10), metal, x, -1.85, 0.1).rotation.x = Math.PI / 2;
      add(cy(0.09, 0.9, 10), metal, x, -1.67, 2.72).rotation.x = 1.05;
      for (const z of [-0.9, 1.15]) {
        const st = add(cy(0.07, 1.15, 8), metal, x * 0.82, -1.35, z);
        st.rotation.z = x * 0.42;
      }
    }
    add(ball(), dark, 0, -1.22, 1.9).scale.setScalar(0.36);
    add(new THREE.CircleGeometry(0.14, 14), basic(0x6fc8ff), 0, -1.24, 2.27);
    const logo_ = basic(0xffffff, {
      map: canvasTex(256, 64, d => {
        d.fillStyle = '#c81f2e';
        d.fillRect(0, 0, 256, 64);
        d.fillStyle = '#fff';
        d.font = 'italic 800 40px sans-serif';
        d.textAlign = 'center';
        d.fillText('GOKARTO TV', 128, 46, 236);
      })
    });
    for (const x of [-1, 1])
      add(new THREE.PlaneGeometry(2.3, 0.56), logo_, x * 1.33, 0.12, -0.45).rotation.y = (x * Math.PI) / 2;
    const lamps = [
      [-1.34, -0.3, 0.4, 0xff2a2a],
      [1.34, -0.3, 0.4, 0x2aff6a],
      [0, 1.2, -7.5, 0xffffff]
    ].map(([x, y, z, c]) => add(new THREE.SphereGeometry(0.11, 8, 6), basic(c), x, y, z));
    anim.push(t => {
      const a = t * 0.2;
      he.position.set(Math.cos(a) * 165, 36 + Math.sin(t * 0.7) * 1.2, Math.sin(a) * 125);
      he.rotation.y = Math.atan2(-Math.sin(a) * 165, Math.cos(a) * 125);
      body.rotation.z = -0.09;
      body.rotation.x = 0.07;
      rotor.rotation.y = t * 19;
      tail.rotation.x = t * 31;
      lamps.forEach((l, i) => (l.visible = (t * 1.6 + i * 0.33) % 1 < (night ? 0.6 : 0.3)));
    });
  }
  // hot-air balloons belong to the Alpine Ring only - Bosphorus shares the 'alpine' theme
  // bucket but isn't in the Alps, so it's excluded the same way Zandvoort/Imola are
  // excluded from logic keyed to their nominal theme elsewhere
  function balloons() {
    if (env.wet || env.time === 'night' || TR.theme !== 'alpine' || TR.venue === 'bosphorus') return;
    const prof = [
      [0.9, -7.4],
      [1.6, -6.4],
      [4.2, -3.6],
      [6.4, 0],
      [6.8, 2.6],
      [5.9, 5.4],
      [3.6, 7.4],
      [0, 8.2]
    ].map(a => new THREE.Vector2(...a));
    for (let i = 0; i < 3; i++) {
      const L = [],
        cols = [
          [0xd5202f, 0xf4f4f4],
          [0x2454d6, 0xf2b705],
          [0x14b8a6, 0xff7a1a],
          [0x7a3fb0, 0xf4d35e]
        ][i];
      for (let k = 0; k < 12; k++)
        L.push([new THREE.LatheGeometry(prof, 3, (k * Math.PI) / 6, Math.PI / 6), cols[k % 2]]);
      L.push([bx(2, 1.5, 2), 0x7a5233, 0, -10.8, 0]);
      for (const x of [-0.8, 0.8])
        for (const z of [-0.8, 0.8]) L.push([cy(0.05, 3.2, 4), 0x333333, x, -8.8, z]);
      const g = bake(L),
        a = i * 1.7 + 0.6,
        R_ = 250 + i * 45;
      world.add(g);
      anim.push(t =>
        g.position.set(
          Math.cos(a) * R_ + Math.sin(t * 0.04 + i) * 30,
          62 + i * 13 + Math.sin(t * 0.4 + i) * 3,
          Math.sin(a) * R_
        )
      );
    }
  }
  function landmarks() {
    const th = TR.theme,
      night = env.time === 'night',
      lit = c => basic(c);
    // an arch over the track on straight sections
    const straight = n => {
      const out = [];
      for (let i = 104; i < N - 90 && out.length < n; i += 6)
        if (
          !onRamp(i, 8) &&
          Math.abs(K[i]) < 0.006 &&
          Math.abs(K[mod(i + 8)]) < 0.008 &&
          clear_(at(i, W + M + 3), W + M + 1) &&
          clear_(at(i, -W - M - 3), W + M + 1) &&
          (!out.length || i - out[out.length - 1] > 110)
        )
          out.push(i);
      return out;
    };
    const around = (n, minR, gap, fn) => {
      for (const p of spots(n, W + M + minR, 520, 400, gap)) {
        used.push(p);
        const g = new THREE.Group();
        g.position.copy(p);
        world.add(g);
        fn(g, p);
      }
    };
    if (th === 'sakura') {
      // torii gates, pagodas and the great snow-capped mountain
      for (const i of straight(3)) {
        const g = group(i, 0),
          o = W + M + 1.8;
        for (const x of [-o, o]) {
          mesh(new THREE.CylinderGeometry(0.55, 0.7, 11, 8), 0xd63a2a, x, 5.5, 0, g);
          box(1.6, 0.7, 1.6, 0x222222, x, 0.35, 0, g);
        }
        box(o * 2 + 5, 1, 1.4, 0xd63a2a, 0, 9, 0, g);
        box(o * 2 + 8, 0.8, 1.8, 0xd63a2a, 0, 11.3, 0, g);
        box(o * 2 + 8.6, 0.45, 2, 0x1c1c22, 0, 11.9, 0, g);
        box(1, 1.6, 1, 0xd63a2a, 0, 10.1, 0, g);
      }
      around(5, 22, 26, g => {
        for (let f = 0; f < 4; f++) {
          const w = 9 - f * 1.5;
          box(w * 0.7, 3, w * 0.7, 0xf1e6d2, 0, f * 4 + 1.5, 0, g);
          const r = mesh(new THREE.ConeGeometry(w * 0.85, 1.6, 4), 0x5a2a30, 0, f * 4 + 3.6, 0, g);
          r.rotation.y = Math.PI / 4;
        }
        box(0.3, 3, 0.3, 0xd4af37, 0, 17.5, 0, g);
      });
    }
    if (th === 'marina' && TR.venue === 'yas') {
      // glowing trees, a ring bridge between twin towers and neon gates
      around(26, 9, 11, (g, p) => {
        const c = [0x2ee6cf, 0xff5fa8, 0x8f7bff][(rnd() * 3) | 0],
          h = 8 + rnd() * 8;
        mesh(new THREE.CylinderGeometry(0.35, 0.9, h, 7), 0x3c3450, 0, h / 2, 0, g);
        const top = mesh(new THREE.ConeGeometry(h * 0.42, h * 0.3, 10, 1, true), 0, 0, h + h * 0.1, 0, g);
        top.rotation.x = Math.PI;
        top.material = basic(c, { wireframe: true });
        const ring = mesh(new THREE.TorusGeometry(h * 0.42, 0.14, 5, 28), 0, 0, h + h * 0.25, 0, g);
        ring.rotation.x = Math.PI / 2;
        ring.material = lit(c);
      });
      const tx = new THREE.Group();
      tx.position.set(x0 - 70, 0, z0 - 60);
      world.add(tx);
      for (const x of [-24, 24]) {
        const b = box(14, 110, 14, 0, x, 55, 0, tx);
        b.material = basic(night ? 0xffffff : 0xbfd6ea, {
          map: canvasTex(32, 128, d => {
            d.fillStyle = '#1d2440';
            d.fillRect(0, 0, 32, 128);
            for (let y = 3; y < 126; y += 5)
              for (let k = 2; k < 30; k += 6) {
                d.fillStyle = (k + y * 7) % 11 < 6 ? '#ffe29a' : '#44507a';
                d.fillRect(k, y, 3, 3);
              }
          })
        });
      }
      const halo_ = mesh(new THREE.TorusGeometry(34, 3, 8, 48), 0, 0, 116, 0, tx);
      halo_.rotation.x = Math.PI / 2;
      halo_.material = lit(0x2ee6cf);
      for (const [n, i] of straight(3).entries()) {
        const g = group(i, 0),
          a = mesh(new THREE.TorusGeometry(W + M + 1.5, 0.35, 6, 40, Math.PI), 0, 0, 0, 0, g);
        a.material = lit([0x2ee6cf, 0xff5fa8, 0x8f7bff][n % 3]);
      }
    }
    if (th === 'india') {
      // domed pavilions with minarets, a great gateway and marigold garlands
      const dome_ = (g, y, r) => {
        const d = mesh(new THREE.SphereGeometry(r, 16, 10, 0, 6.283, 0, 1.75), 0xfdf6e8, 0, y, 0, g);
        d.scale.y = 1.25;
        mesh(new THREE.ConeGeometry(r * 0.14, r * 0.8, 8), 0xd4af37, 0, y + r * 1.55, 0, g);
      };
      around(7, 18, 24, g => {
        box(12, 1.5, 12, 0xb5623c, 0, 0.75, 0, g);
        for (const x of [-4.5, 4.5])
          for (const z of [-4.5, 4.5]) {
            box(1, 7, 1, 0xe0a06a, x, 5, z, g);
          }
        box(11, 1.2, 11, 0xc97a4a, 0, 9, 0, g);
        dome_(g, 9.4, 4.2);
        for (const x of [-5, 5])
          for (const z of [-5, 5]) {
            mesh(new THREE.CylinderGeometry(0.45, 0.6, 13, 8), 0xe0a06a, x, 6.5, z, g);
            mesh(new THREE.SphereGeometry(0.9, 8, 6), 0xfdf6e8, x, 13.4, z, g);
          }
      });
      const gate = new THREE.Group();
      gate.position.set(x0 - 55, 0, (z0 + z1) / 2);
      gate.rotation.y = Math.PI / 2;
      world.add(gate);
      for (const x of [-13, 13]) box(10, 34, 9, 0xc98a5a, x, 17, 0, gate);
      box(36, 8, 9, 0xc98a5a, 0, 38, 0, gate);
      box(40, 2, 11, 0xb5623c, 0, 43, 0, gate);
      const top_ = new THREE.Group();
      gate.add(top_);
      dome_(top_, 44, 6);
      const gold = [];
      for (const i of straight(4)) {
        const g = group(i, 0),
          o = W + M + 1.5;
        for (const x of [-o, o]) box(0.6, 9, 0.6, 0xc22f23, x, 4.5, 0, g);
        g.updateMatrixWorld();
        for (let x = -o; x <= o; x += 0.8)
          gold.push([
            g.localToWorld(new V(x, 9 - Math.sin(((x + o) / (o * 2)) * Math.PI * 3) ** 2 * 1.3, 0)),
            rnd() < 0.5 ? '#ff9d00' : '#ffd000'
          ]);
      }
      many(new THREE.IcosahedronGeometry(0.45, 0), gold);
    }
    // Istanbul Park (Bosphorus Eight) shares the 'alpine' theme bucket for its hilly terrain,
    // but it's hills above a Turkish strait, not the actual Alps - so it skips this Austrian
    // ski-village scenery (chalets, cable car, "ALPINE RING" signage) entirely.
    if (th === 'alpine' && TR.venue !== 'bosphorus') {
      for (const i of straight(3)) {
        const g = group(i, 0),
          o = W + M + 1.6;
        for (const x of [-o, o]) {
          box(1, 9, 1, 0x7a4a2a, x, 4.5, 0, g);
          mesh(new THREE.ConeGeometry(1.2, 1.6, 4), 0x5a2e22, x, 9.8, 0, g);
        }
        box(o * 2 + 2, 0.7, 0.9, 0x7a4a2a, 0, 8.9, 0, g);
        box(o * 2 + 2, 0.5, 0.8, 0x5a2e22, 0, 7, 0, g);
        sign('ALPINE RING', '#7a2e35', 9, 1.3, g, 0, 7.95, -0.55, Math.PI);
        for (let x = -o + 1; x < o; x += 1.6) {
          const f = box(0.7, 0.9, 0.08, (((x + o) / 1.6) | 0) % 2 ? 0xd5202f : 0xffffff, x, 6.3, 0, g);
        }
      }
      // chalets, a cable car up the slopes and a village church
      around(16, 14, 19, g => {
        g.rotation.y = rnd() * 6;
        box(8, 4, 6, 0xf4ead8, 0, 2, 0, g);
        box(8.2, 1.6, 6.2, 0x7a4a2a, 0, 4.6, 0, g);
        for (const k of [-1, 1]) {
          const r = box(9.4, 0.45, 4.6, 0x5a2e22, 0, 6.4, k * 1.75, g);
          r.rotation.x = k * 0.62;
        }
        for (const x of [-2.2, 2.2]) box(1.4, 1.3, 6.1, night ? 0xffd98a : 0x4a6a85, x, 2.2, 0, g);
        if (night) g.children.slice(-2).forEach(w => (w.material = basic(0xffd98a)));
      });
      around(1, 30, 30, g => {
        box(8, 9, 12, 0xf7f3ea, 0, 4.5, 0, g);
        box(5, 20, 5, 0xf7f3ea, 0, 10, -7, g);
        const s_ = mesh(new THREE.ConeGeometry(4.2, 11, 4), 0x7a2e35, 0, 25.5, -7, g);
        s_.rotation.y = Math.PI / 4;
        const r = mesh(new THREE.ConeGeometry(7, 5, 4), 0x7a2e35, 0, 11.5, 1, g);
        r.rotation.y = Math.PI / 4;
      });
      const a = new V(x1 + 40, 8, z0 + 20),
        b = new V(x1 + 150, 110, z0 - 200),
        cabins = [];
      for (let i = 0; i <= 4; i++) {
        const p = a.clone().lerp(b, i / 4);
        box(1.2, p.y, 1.2, 0x8a8f99, p.x, p.y / 2, p.z);
      }
      world.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([a, b]),
          new THREE.LineBasicMaterial({ color: 0x222222 })
        )
      );
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Group();
        world.add(c);
        box(4, 3.4, 4, i % 2 ? 0xd5202f : 0xf2b705, 0, -2.6, 0, c);
        box(0.2, 1.8, 0.2, 0x222222, 0, 0, 0, c);
        cabins.push(c);
      }
      anim.push(t => cabins.forEach((c, i) => c.position.lerpVectors(a, b, (t * 0.025 + i / 4) % 1)));
    }
  }
  // Lamps and sky objects
  const pools = [],
    lamps = [];
  for (let i = 20; i < N; i += night ? 32 : 50) {
    const p = at(i, W + M + 4);
    if (onRamp(i, 4) || !clear_(p, W + M + 2)) continue;
    mesh(new THREE.CylinderGeometry(0.3, 0.35, 18, 6), 0xcccccc, p.x, 9, p.z);
    lamps.push([p.clone().setY(18.5), '#fff6c8', yaw(i)]);
    pools.push(at(i, 1.5, 0.09));
  }
  many(new THREE.BoxGeometry(1.4, 1.6, 4), lamps, night ? basic(0xffffff) : null);
  if (night && lamps.length) {
    const glow = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(lamps.map(l => l[0])),
      new THREE.PointsMaterial({
        map: dot(),
        color: 0xfff1c4,
        size: 17,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    glow.frustumCulled = false;
    world.add(glow);
  }
  if (night)
    for (const p of pools) {
      flat(
        new THREE.PlaneGeometry(36, 36),
        basic(0xffe6a0, {
          map: dot(),
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        p.x,
        p.y,
        p.z
      );
      if (wet)
        flat(
          new THREE.PlaneGeometry(1.3, 15),
          basic(0xffe6a0, {
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }),
          p.x + 2,
          0.1,
          p.z
        );
    }
  if (night && !wet && (TR.theme === 'marina' || TR.theme === 'india'))
    for (let n = 0; n < 4; n++) {
      const v = [];
      for (let i = 0; i < 80; i++)
        v.push(new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(22));
      const f = new THREE.Points(
        new THREE.BufferGeometry().setFromPoints(v),
        new THREE.PointsMaterial({
          color: [0xffe066, 0xff5fa8, 0x66e0ff, 0xffffff][n],
          size: 3.4,
          map: dot(),
          transparent: true,
          fog: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      world.add(f);
      f.position.set(-160 + n * 105, 75, -60 + (n % 2) * 110);
      anim.push(t => {
        const q = (t * 0.4 + n * 0.27) % 1;
        f.scale.setScalar(0.1 + q);
        f.material.opacity = 1 - q;
      });
    }

  // Rain, puddles, splashes and spray
  rain = spray = splash = null;
  if (wet) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const px = 64 + (rnd() - 0.5) * 52,
        py = 64 + (rnd() - 0.5) * 52,
        r = 18 + rnd() * 22,
        gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, 'rgba(255,255,255,.75)');
      gr.addColorStop(0.7, 'rgba(255,255,255,.35)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(px, py, r, 0, 7);
      x.fill();
    }
    const puddle = basic(night ? 0x6d84b8 : 0x9fb6d0, {
      map: new THREE.CanvasTexture(cv),
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    for (let i = 15; i < N; i += 11) {
      const m = flat(
          new THREE.PlaneGeometry(1, 1),
          puddle,
          ...at(i, (rnd() - 0.5) * (W * 2 - 4), 0.06).toArray()
        ),
        r = 2.5 + rnd() * 3.5;
      m.scale.set(r, r * 1.8, 1);
      m.rotation.z = yaw(i);
    }
    drops = Array.from({ length: 2600 }, () => [
      Math.random() * 60 - 30,
      Math.random() * 24,
      Math.random() * 60 - 30,
      0.5 + Math.random() * 0.9
    ]);
    const rg_ = new THREE.BufferGeometry(),
      tint = new Float32Array(drops.length * 6);
    for (let i = 0; i < drops.length; i++) {
      const b = 0.35 + Math.random() * 0.65;
      tint.set([0.75 * b, 0.84 * b, b, 0, 0, 0], i * 6);
    }
    rg_.setAttribute('position', new THREE.BufferAttribute(new Float32Array(drops.length * 6), 3));
    rg_.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    rain = new THREE.LineSegments(
      rg_,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    spray = puffs(20 * 30, 0, night ? 0x8fa0c0 : 0xd5deea, 0.3);
    splash = puffs(160, 1, 0xdbe8ff, 0.38);
    for (const o of [rain, spray, splash]) {
      o.userData.noLift = true;
      o.frustumCulled = false;
      world.add(o);
    }
  }
}

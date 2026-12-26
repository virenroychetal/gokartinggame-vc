// GoKarto: Skies, horizon, mountains, trees and ground
const SKIES = {
  morning: {
    zen: '#3b78c9',
    mid: '#94c6ee',
    low: '#ffd6b0',
    fog: '#e9d8c8',
    cloud: ['#ffffff', '#ffc9b8'],
    sunCol: '#fff2b8',
    sunEl: 11,
    hemi: [0xdff0ff, 0x8a7a60, 0.92],
    sun: [0xffe6bc, 0.66],
    tint: 1
  },
  day: {
    zen: '#1c62c6',
    mid: '#55a6ec',
    low: '#cdeaff',
    fog: '#c4def2',
    cloud: ['#ffffff', '#c9dcf2'],
    sunCol: '#ffffff',
    sunEl: 42,
    hemi: [0xeaf6ff, 0x8a8068, 0.95],
    sun: [0xfff8e8, 0.72],
    tint: 1.04
  },
  evening: {
    zen: '#1b1d55',
    mid: '#83407f',
    low: '#ff8148',
    fog: '#d97e5c',
    cloud: ['#ffb36b', '#6d3b78'],
    sunCol: '#ffd27a',
    sunEl: 7,
    hemi: [0xffd9c4, 0x574070, 0.82],
    sun: [0xff9455, 0.78],
    tint: 0.93
  },
  night: {
    zen: '#01020a',
    mid: '#0a1434',
    low: '#2c2d5e',
    fog: '#161a38',
    cloud: ['#26305c', '#121a3a'],
    sunCol: '#eef2ff',
    sunEl: 24,
    hemi: [0x93a8ff, 0x1c1c2a, 0.56],
    sun: [0xaabfff, 0.24],
    tint: 0.7
  }
};
// Every circuit has its own sky: [zenith, middle, horizon, haze, lit cloud, shaded cloud] for each time of day
const PAL = {
  desert: {
    morning: '5f8fc4 c9c3c0 ffd39a ecd3ae fff1d8 dfae8c',
    day: '2f79c4 86bbe0 f1dfb6 e7d6b0 fffaf0 e3d3b8',
    evening: '34285c c4603a ffc24e e09a5a ffd08a 8a3f4e',
    night: '030208 120f30 3a2a48 221a30 3a2f50 1c1530'
  },
  forest: {
    morning: '4a83c8 a9cdea ffe2b4 dfe3d4 ffffff f2c9b4',
    day: '1f6fd1 63b0f0 d4efff c3dcea ffffff b7cbe4',
    evening: '2b548f 8c9fc0 ffd07c d9b98e ffe0a8 8b7a9c',
    night: '01040c 08152c 1d3350 101e30 243450 101a2e'
  },
  harbor: {
    morning: '3f86c6 9fd4e4 ffd9c2 e2d9d4 fff6ee f0bfb0',
    day: '0f66c0 3fa9e8 bfeaff b9ddee ffffff bfd8f0',
    evening: '15366c 6a6fb0 ff9d78 cf8f8c ffc4a8 6f5590',
    night: '010410 061636 1b3668 101f3c 213058 0e1833'
  },
  sakura: {
    morning: '7d9fd8 d3c6ea ffd9dc ecd9de ffffff f4bcd0',
    day: '4f8fd8 a9d0f4 fbe4ef e4dfec ffffff ecc8dc',
    evening: '3a2d70 a866a8 ffb0bc d894a6 ffc9d2 7d4b88',
    night: '05041a 1a1548 4a3470 28204a 453a70 1f1a40'
  },
  marina: {
    morning: '2f86b0 8fd0d0 ffe0b8 d4ddd2 fff4e4 e8c0a8',
    day: '0a5fa8 2fb0d8 c4f2f0 b4dde0 ffffff bfe2ea',
    evening: '0d1844 26708c ff6f92 b86a86 ff9fb0 3f4a7a',
    night: '02030f 0a1846 37206a 1a1842 2c2a66 141238'
  },
  india: {
    morning: '6d8fc0 d8c4b4 ffc98e e8cdb0 fff0dc e0a890',
    day: '3577b8 93bede f6e3c4 e3d5bc fff8ec c9bcc4',
    evening: '482050 bc3a44 ff9a2c d97a4a ffb45e 6e2a52',
    night: '06030f 1c1038 4a2850 2a1a34 3f2a54 1e1230'
  },
  alpine: {
    morning: '2f6fc4 8fc4ee ffd8d0 dbe2ee ffffff f6bcc4',
    day: '0a4fb4 3a92e4 bfe0ff bcd6ee ffffff b2c8ea',
    evening: '12295c 5272b4 f6a89c b48fa8 ffc0b4 55568c',
    night: '010511 04163a 123a5c 0c2038 1c3458 0b1830'
  }
};
function skyFor(theme, time, wet) {
  const [zen, mid, low, fog, c1, c2] = PAL[theme][time].split(' ').map(h => '#' + h),
    night = time === 'night';
  if (!wet) return { zen, mid, low, fog, cloud: [c1, c2] };
  const g = (c, to, a) => '#' + new THREE.Color(c).lerp(new THREE.Color(to), a).getHexString();
  return {
    zen: g(zen, night ? '#05070f' : '#4b5566', 0.8),
    mid: g(mid, night ? '#10141f' : '#6b7585', 0.8),
    low: g(low, night ? '#1d222f' : '#98a1ad', 0.8),
    fog: g(fog, night ? '#1d222f' : '#98a1ad', 0.75),
    cloud: night ? ['#232a3a', '#0c0f17'] : ['#aeb7c4', '#586274']
  };
}
// ---------- value noise shared by the backdrop, clouds and ground ----------
const NZ = (() => {
  const P_ = new Uint8Array(512),
    V_ = new Float32Array(256);
  let q = 9127;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 256; i++) {
    P_[i] = i;
    V_[i] = r();
  }
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0,
      t = P_[i];
    P_[i] = P_[j];
    P_[j] = t;
  }
  for (let i = 0; i < 256; i++) P_[i + 256] = P_[i];
  const n = (x, y) => {
    const xf = Math.floor(x),
      yf = Math.floor(y),
      X = xf & 255,
      Y = yf & 255,
      u = x - xf,
      v = y - yf,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      h = P_[X] + Y,
      k = P_[X + 1] + Y,
      p = V_[P_[h]],
      q_ = V_[P_[k]],
      s = V_[P_[h + 1]],
      t = V_[P_[k + 1]];
    return p + (q_ - p) * a + (s + (t - s) * a - (p + (q_ - p) * a)) * b;
  };
  const fbm = (x, y, o) => {
    let s = 0,
      a = 0.5,
      t = 0;
    for (let i = 0; i < o; i++) {
      s += n(x, y) * a;
      t += a;
      a *= 0.5;
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.2;
    }
    return s / t;
  };
  const ridged = (x, y, o) => {
    let s = 0,
      a = 0.5,
      t = 0,
      w = 1;
    for (let i = 0; i < o; i++) {
      let v = 1 - Math.abs(n(x, y) * 2 - 1);
      v *= v;
      s += v * a * w;
      t += a;
      w = Math.min(1, v * 1.6);
      a *= 0.52;
      x = x * 2.07 + 31.7;
      y = y * 2.07 + 11.3;
    }
    return s / t;
  };
  return { n, fbm, ridged };
})();
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// ---------- distant terrain: a height field seen from the circuit, lit by the sun of that hour ----------
function vista(d, time, wet, C, o) {
  const W2 = 2048,
    H2 = 370,
    B2 = 470,
    night = time === 'night';
  const cv = document.createElement('canvas');
  cv.width = W2;
  cv.height = H2;
  const g = cv.getContext('2d');
  if (!g.createImageData) return;
  const im = g.createImageData(W2, H2),
    px = im.data;
  if (!px || !px.length) return;
  const hex = c => {
      const n = parseInt(c.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    },
    fog = hex(C.fog),
    grey = night ? [29, 34, 47] : [141, 150, 163];
  const L = {
      morning: [1.02, 0.95, 0.9],
      day: [1, 1, 1],
      evening: [1, 0.68, 0.62],
      night: [0.16, 0.22, 0.42]
    }[time],
    sun = {
      morning: [-0.8, 0.45, 0.35],
      day: [-0.45, 0.8, 0.3],
      evening: [0.85, 0.34, 0.2],
      night: [0.4, 0.7, 0.5]
    }[time],
    amb = {
      morning: [0.5, 0.55, 0.68],
      day: [0.52, 0.6, 0.74],
      evening: [0.5, 0.4, 0.6],
      night: [0.7, 0.75, 0.9]
    }[time],
    sc = {
      morning: [1.05, 0.92, 0.78],
      day: [1, 0.96, 0.86],
      evening: [1.2, 0.7, 0.42],
      night: [0.4, 0.45, 0.6]
    }[time];
  const gc = new THREE.Color(groundColour()),
    under = [gc.r * 255, gc.g * 255, gc.b * 255].map((v, k) => {
      let x = v * L[k] * 1.02;
      if (wet) x = x * 0.72;
      return x + (fog[k] - x) * (wet ? 0.35 : 0.1);
    });
  const D0 = 3,
    D1 = 13,
    STEPS = 130,
    K = (o.k || 235) * 1.24,
    off = o.seed || 0;
  for (let c = 0; c < W2; c++) {
    const u = c / W2,
      th = u * 6.28318,
      dx = Math.cos(th),
      dz = Math.sin(th);
    let ymax = 0;
    for (let s = 0; s < STEPS; s++) {
      const t = s / STEPS,
        dist = D0 + (D1 - D0) * t * (0.35 + 0.65 * t),
        x = dx * dist + off,
        z = dz * dist + off * 0.7,
        h = o.h(x, z, u, dist, 4),
        sy = (h / dist) * K;
      if (sy <= ymax + 0.01) continue;
      const e = 0.06,
        hx = o.h(x + e, z, u, dist, 4) - h,
        hz = o.h(x, z + e, u, dist, 4) - h;
      let nx = (-hx / e) * o.steep,
        nz = (-hz / e) * o.steep,
        ny = 1;
      const nl = Math.hypot(nx, ny, nz);
      nx /= nl;
      ny /= nl;
      nz /= nl;
      const lam = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]);
      const top = Math.min(H2, Math.ceil(sy));
      for (let y = Math.floor(ymax); y < top; y++) {
        const hy = (y / K) * dist,
          fine = NZ.fbm(x * 9 + y * 0.05, z * 9 + y * 0.11, 3),
          col = o.col(hy, ny, x, z, fine, u, y);
        const shade = Math.max(0, Math.min(1.25, lam * (0.75 + fine * 0.6))),
          haze = Math.min(
            0.93,
            (o.haze || 0.12) +
              (1 - (o.haze || 0.12)) * smooth(D0, D1 * 1.05, dist) * 0.82 +
              (1 - smooth(0, o.mist || 1.1, hy)) * (wet ? 0.2 : 0.02) +
              (wet ? 0.2 : 0)
          );
        const i = ((H2 - 1 - y) * W2 + c) * 4;
        for (let k = 0; k < 3; k++) {
          let v = col[k] * (amb[k] * 0.72 + sc[k] * shade * 0.9) * L[k];
          if (wet) v += (grey[k] - v) * 0.4;
          v += (fog[k] - v) * haze * (0.4 + 0.6 * smooth(0, 1.3, hy));
          v += (under[k] - v) * (1 - smooth(0.12, 1.15, hy)) * 0.94;
          px[i + k] = v;
        }
        px[i + 3] = y === top - 1 ? Math.round(255 * (1 - (top - sy) * 0.8)) : 255;
      }
      ymax = sy;
      if (ymax >= H2) break;
    }
  }
  for (let y = H2 - 78; y < H2; y++) {
    const row = y * W2 * 4,
      src = px.slice(row, row + W2 * 4),
      mix = Math.min(1, (y - (H2 - 78)) / 30),
      R_ = 22;
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      for (let x = -R_; x <= R_; x++) sum += src[((x + W2) % W2) * 4 + k];
      for (let x = 0; x < W2; x++) {
        if (src[x * 4 + 3] === 255)
          px[row + x * 4 + k] = src[x * 4 + k] + (sum / (2 * R_ + 1) - src[x * 4 + k]) * mix;
        sum += src[((x + R_ + 1) % W2) * 4 + k] - src[((x - R_ + W2) % W2) * 4 + k];
      }
    }
  }
  g.putImageData(im, 0, 0);
  d.imageSmoothingEnabled = true;
  d.drawImage(cv, 0, B2 - H2, 4096, H2);
  d.fillStyle = `rgb(${under.map(Math.round)})`;
  d.fillRect(0, B2 - 1, 4096, 513 - B2);
  let q = 4177;
  const rn = () => (q = (q * 16807) % 2147483647) / 2147483647,
    bare = TR.theme === 'desert' || TR.venue === 'zandvoort';
  for (const [shade, lift, size] of [
    [0.86, 4, bare ? 3 : 6],
    [0.74, 1, bare ? 2.5 : 4.5]
  ]) {
    d.fillStyle = `rgb(${under.map(v => Math.round(v * shade))})`;
    d.beginPath();
    for (let x = 0; x < 4096; x += 3 + rn() * 5) {
      const r = size * (0.5 + rn() * 0.9) * (NZ.n(x / 90, shade * 9) > 0.42 ? 1.25 : 0.55);
      d.moveTo(x + r, B2 - lift);
      d.ellipse(x, B2 - lift, r, r * (bare ? 0.45 : 0.85), 0, 0, 7);
    }
    d.fill();
    d.fillRect(0, B2 - lift, 4096, lift);
  }
}
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// terrain presets: colours are what the ground is really made of
function land(kind, opt = {}) {
  const R_ = NZ.ridged,
    F = NZ.fbm,
    mask = opt.mask || (() => 1);
  const rock = [124, 112, 104],
    snow = [246, 248, 255],
    forest = [52, 78, 46],
    dark = [34, 58, 36],
    meadow = [104, 128, 62],
    field = [158, 150, 84],
    soil = [128, 100, 70];
  if (kind === 'alps')
    return {
      steep: 1.5,
      seed: opt.seed || 3,
      mist: 0.8,
      haze: opt.haze,
      k: opt.k,
      h: (x, z, u, dist, o) => {
        const f = R_(x * 0.23, z * 0.23, o + 1),
          big = F(x * 0.16 + 9, z * 0.16, 3),
          reach = smooth(3, 7.5, dist);
        return (
          mask(u) *
          (Math.pow(f, 1.5) * (2.6 + big * 5.2) * reach +
            F(x * 0.9, z * 0.9, 3) * 0.65 * smooth(2.8, 4.5, dist))
        );
      },
      col: (h, ny, x, z, fine) => {
        const line = (opt.snow || 2.35) - 0.35 + (F(x * 2.3, z * 2.3, 3) - 0.5) * 1.5;
        if (h > line && ny > 0.34) return snow;
        if (h > line - 0.7 && fine > 0.62 && ny > 0.4) return snow;
        if (ny < 0.52 || h > 2.1) return mix3(rock, [96, 88, 92], fine);
        if (h < 0.55 && F(x * 3, z * 3, 2) > 0.55) return mix3(meadow, field, fine);
        return fine > 0.52 ? forest : dark;
      }
    };
  if (kind === 'hills')
    return {
      steep: 1.3,
      seed: opt.seed || 11,
      mist: 0.55,
      haze: opt.haze,
      k: opt.k,
      h: (x, z, u, dist, o) =>
        mask(u) *
        ((opt.base || 0.25) +
          Math.pow(F(x * 0.5, z * 0.5, o + 1), 2.1) * (opt.amp || 4.2) * smooth(3, 6.5, dist) +
          F(x * 1.7, z * 1.7, 3) * 0.35),
      col: (h, ny, x, z, fine) => {
        if (ny < 0.45) return mix3(rock, soil, fine);
        const patch = F(x * 2.6, z * 2.6, 2),
          wood = F(x * 1.4 + 40, z * 1.4, 3);
        if (wood > (opt.wood || 0.47)) {
          const a = opt.tree || forest;
          return fine > 0.55 ? a : mix3(a, [18, 30, 20], 0.45);
        }
        return patch > 0.56 ? field : patch > 0.44 ? meadow : mix3(meadow, soil, fine * 0.7);
      }
    };
  if (kind === 'desert')
    return {
      steep: 1.2,
      seed: opt.seed || 23,
      mist: 0.4,
      haze: opt.haze,
      k: opt.k,
      h: (x, z, u, dist, o) => {
        const v = F(x * 0.45, z * 0.45, o + 1),
          m = smooth(0.5, 0.6, v) * 0.62 + smooth(0.6, 0.66, v) * 0.38;
        return mask(u) * (m * (opt.amp || 1.9) * smooth(3.4, 6, dist) + F(x * 1.3, z * 1.3, 4) * 0.5 + 0.1);
      },
      col: (h, ny, x, z, fine, u, y) => {
        if (ny < 0.75) {
          const band = NZ.n(h * 11 + x * 0.2, 3.7);
          return mix3(opt.cliff || [170, 98, 68], [220, 160, 108], band * band + fine * 0.3);
        }
        return mix3(opt.sand || [206, 162, 108], [232, 196, 142], fine);
      }
    };
  if (kind === 'fuji')
    return {
      steep: 1.25,
      seed: 41,
      mist: 0.7,
      haze: 0.16,
      k: opt.k,
      h: (x, z, u, dist, o) => {
        let v = Math.pow(F(x * 0.6, z * 0.6, o), 2) * 1.6 * smooth(3, 5, dist) + 0.05;
        const a = (((u - 0.56 + 1.5) % 1) - 0.5) * 6.28318,
          fx = Math.sin(a) * dist,
          fz = dist * Math.cos(a) - 9,
          r = Math.hypot(fx, fz * 0.9);
        if (r < 6) {
          const t = 1 - r / 6,
            gully = R_(Math.atan2(fz, fx) * 7, r * 0.35, 3);
          const cone = 10.2 * Math.pow(t, 1.75) * (1 - 0.07 * (1 - gully) * smooth(0, 0.6, 1 - t));
          v = Math.max(v, Math.min(cone, 7.9 + NZ.n(fx * 9, fz * 9) * 0.3));
        }
        return v;
      },
      col: (h, ny, x, z, fine, u) => {
        if (h < 1.3) return fine > 0.5 ? [64, 92, 58] : [44, 70, 46];
        const streak = NZ.fbm(u * 900, h * 0.7, 3),
          line = 5.2 + (streak - 0.5) * 4.6;
        if (h > line) return snow;
        return mix3([74, 76, 102], [112, 100, 112], fine);
      }
    };
}
// ---------- clouds: layered noise seen in perspective, lit from above ----------
function clouds(d, time, wet, theme, C) {
  const w = 1024,
    h = 128,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  if (!g.createImageData) return;
  const im = g.createImageData(w, h),
    px = im.data;
  if (!px || !px.length) return;
  const night = time === 'night',
    hex = c => {
      const n = parseInt(c.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    },
    hi = hex(C.cloud[0]),
    lo = hex(C.cloud[1]),
    mid = hex(C.mid),
    low = hex(C.low);
  const [cover, scale, wisp, soft] = wet
    ? [0.3, 1, 0.2, 0.3]
    : {
        desert: [0.66, 0.8, 0.7, 0.22],
        forest: [0.5, 1, 0.25, 0.17],
        harbor: [0.55, 1.3, 0.2, 0.16],
        sakura: [0.52, 0.75, 0.6, 0.3],
        marina: [0.54, 1.5, 0.35, 0.2],
        india: [0.56, 0.9, 0.4, 0.2],
        alpine: [0.53, 1.1, 0.3, 0.17]
      }[theme];
  const dens = (x, z) => {
    const a = NZ.fbm(x * scale + NZ.n(x * 2, z * 2) * 0.5, z * scale, 5),
      b = NZ.fbm(x * scale * 0.5, z * scale * 3.2, 4);
    return smooth(cover, cover + soft, a * (1 - wisp * 0.55) + b * wisp * 0.55);
  };
  for (let y = 0; y < h; y++) {
    const el = (1 - (y * 2) / 256) * 1.5708,
      r = 1.35 / (Math.tan(Math.max(0, el)) + 0.16),
      fade = smooth(0, 0.09, el) * (1 - smooth(1.15, 1.45, el));
    for (let c = 0; c < w; c++) {
      const th = (c / w) * 6.28318,
        x = Math.cos(th) * r + 31,
        z = Math.sin(th) * r + 57,
        a = dens(x, z);
      if (a <= 0) continue;
      const up = dens(x * 0.93 + 2.1, z * 0.93 + 3.9),
        lit = Math.max(
          0,
          Math.min(
            1,
            0.62 + (a - up) * 1.4 - (a > 0.8 ? (a - 0.8) * 1.1 : 0) + (NZ.n(x * 14, z * 14) - 0.5) * 0.22
          )
        );
      const col = mix3(lo, hi, lit),
        far = 1 - smooth(0.02, 0.45, el),
        i = (y * w + c) * 4;
      for (let k = 0; k < 3; k++) px[i + k] = col[k] + (low[k] - col[k]) * far * 0.55;
      px[i + 3] = 255 * a * fade * (night ? 0.45 : wet ? 0.92 : 0.94);
    }
  }
  g.putImageData(im, 0, 0);
  d.drawImage(cv, 0, 0, 2048, 256);
}
// ---------- trees painted leaf by leaf ----------
const TREES = {
  oak: [13, 13],
  maple: [12, 12],
  cherry: [13, 11.5],
  pine: [7.5, 13.5],
  snowpine: [7.5, 13.5],
  cypress: [3.6, 12],
  umbrella: [14, 11],
  flame: [14, 11],
  banyan: [18, 13],
  bamboo: [6, 12],
  bush: [4.4, 2.8],
  drybush: [3.8, 2.2]
};
const treeTex = {};
function treeArt(kind) {
  return (
    treeTex[kind] ||
    (treeTex[kind] = (() => {
      const S = 512,
        [wm, hm] = TREES[kind],
        cv = document.createElement('canvas');
      cv.width = S;
      cv.height = S;
      const d = cv.getContext('2d');
      let q = kind.length * 7919 + kind.charCodeAt(0) * 101 + kind.charCodeAt(2) * 13;
      const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
      const PALS = {
        oak: ['#1d3a1b', '#2f5524', '#47732e', '#6a963a', '#93b94e'],
        maple: ['#5a1f14', '#8c2f18', '#bd4a1c', '#e0742a', '#f0a43c'],
        cherry: ['#a8547a', '#d9789f', '#f09cbd', '#fbc0d6', '#ffe1ec'],
        pine: ['#0f2a1e', '#18402a', '#245436', '#356b41', '#4d8450'],
        cypress: ['#10261a', '#1a3a24', '#264c2c', '#356036', '#4a7440'],
        umbrella: ['#1c3c1e', '#2b5628', '#3f7032', '#5c8c3c', '#82ab4c'],
        flame: ['#7a1c12', '#b02c16', '#dc4a1c', '#f57628', '#ffa640'],
        banyan: ['#152e16', '#23461f', '#355f29', '#4d7a32', '#6f983e'],
        bamboo: ['#3c5a1c', '#557a24', '#729a2e', '#94b83e', '#b7d255'],
        bush: ['#1e3c1c', '#305626', '#477230', '#64903a', '#8ab04a'],
        drybush: ['#4a4424', '#66602e', '#857c3a', '#a39a4c', '#c2b866']
      };
      const pal = PALS[kind === 'snowpine' ? 'pine' : kind],
        X = v => v * S,
        limb = (x0, y0, x1, y1, w0, w1, c = '#4a3322') => {
          const dx = x1 - x0,
            dy = y1 - y0,
            l = Math.hypot(dx, dy) || 1,
            nx = -dy / l,
            ny = dx / l;
          d.fillStyle = c;
          d.beginPath();
          d.moveTo(X(x0) + (nx * w0) / 2, X(y0) + (ny * w0) / 2);
          d.quadraticCurveTo(
            X((x0 + x1) / 2) + (nx * (w0 + w1)) / 4 + (r() - 0.5) * 18,
            X((y0 + y1) / 2),
            X(x1) + (nx * w1) / 2,
            X(y1) + (ny * w1) / 2
          );
          d.lineTo(X(x1) - (nx * w1) / 2, X(y1) - (ny * w1) / 2);
          d.lineTo(X(x0) - (nx * w0) / 2, X(y0) - (ny * w0) / 2);
          d.fill();
          d.strokeStyle = 'rgba(255,225,190,.22)';
          d.lineWidth = w1 * 0.35;
          d.beginPath();
          d.moveTo(X(x0) - w0 * 0.25, X(y0));
          d.lineTo(X(x1) - w1 * 0.25, X(y1));
          d.stroke();
        },
        leaf = (x, y, len, wid, a, c) => {
          d.fillStyle = c;
          d.beginPath();
          d.ellipse(x, y, len, wid, a, 0, 7);
          d.fill();
        },
        // one clump of foliage: shadowed core, mid tones, then leaves catching the light from above left
        clump = (cx, cy, rx, ry, n, lift, sz = 1) => {
          for (let i = 0; i < n; i++) {
            const a = r() * 6.283,
              m = Math.sqrt(r()),
              x = cx + Math.cos(a) * m * rx,
              y = cy + Math.sin(a) * m * ry,
              t = Math.max(
                0,
                Math.min(
                  0.999,
                  (i / n) * 0.55 +
                    ((-(x - cx) / rx) * 0.16 - ((y - cy) / ry) * 0.3) +
                    0.18 +
                    lift +
                    (r() - 0.5) * 0.3
                )
              );
            leaf(
              X(x),
              X(y),
              (3.5 + r() * 4.5) * sz,
              (2 + r() * 2.4) * sz,
              r() * 3.14,
              pal[(t * pal.length) | 0]
            );
          }
        },
        crown = (cx, cy, rx, ry, k, n, sz) => {
          const L = [];
          for (let i = 0; i < k; i++) {
            const a = i * 2.39996,
              m = Math.sqrt((i + 0.5) / k) * 0.78;
            L.push([cx + Math.cos(a) * m * rx, cy + Math.sin(a) * m * ry]);
          }
          L.sort((p, q_) => p[1] - q_[1]).reverse();
          for (const [x, y] of L)
            clump(
              x,
              y,
              rx * (0.26 + r() * 0.14),
              ry * (0.26 + r() * 0.14),
              n,
              ((cy - y) / ry) * 0.22 + ((cx - x) / rx) * 0.08,
              sz
            );
        };
      if (kind === 'pine' || kind === 'snowpine') {
        limb(0.5, 1, 0.5, 0.08, 26, 4);
        const tiers = 15;
        for (let i = 0; i < tiers; i++) {
          const t = i / (tiers - 1),
            y = 0.86 - t * 0.8,
            half = 0.46 * (1 - t * 0.92) + 0.03;
          for (const s of [-1, 1, -0.5, 0.5, 0]) {
            const ex = 0.5 + s * half * (0.85 + r() * 0.3),
              ey = y + Math.abs(s) * 0.055 + r() * 0.02;
            limb(0.5, y - 0.02, ex, ey, 6, 1, '#3a2a1c');
            for (let j = 0; j < 120; j++) {
              const f = r(),
                x = 0.5 + (ex - 0.5) * f,
                yy = y - 0.02 + (ey - y + 0.02) * f + (r() - 0.3) * 0.05 * (1.1 - f * 0.5),
                li = Math.max(
                  0,
                  Math.min(0.999, 0.3 + f * 0.3 - (x - 0.5) * 0.5 - (yy - y) * 4 + (r() - 0.5) * 0.4)
                );
              leaf(
                X(x),
                X(yy),
                2 + r() * 9,
                1.2 + r() * 1.4,
                (x < 0.5 ? -0.5 : 0.5) + (r() - 0.5),
                pal[(li * 5) | 0]
              );
              if (kind === 'snowpine' && yy < y - 0.008 && r() < 0.55)
                leaf(X(x), X(yy - 0.006), 3 + r() * 5, 1.6 + r() * 2, 0, r() < 0.5 ? '#f4f8ff' : '#cfdcf0');
            }
          }
        }
      } else if (kind === 'cypress') {
        limb(0.5, 1, 0.5, 0.85, 30, 22);
        for (let i = 0; i < 90; i++) {
          const t = i / 90,
            y = 0.92 - t * 0.86,
            half = 0.4 * Math.sin(Math.PI * Math.min(0.96, t * 0.82 + 0.1));
          clump(0.5 + (r() - 0.5) * half * 1.1, y, half * 0.62 + 0.02, 0.075, 110, (r() - 0.5) * 0.2, 0.9);
        }
      } else if (kind === 'bamboo') {
        for (let i = 0; i < 11; i++) {
          const x = 0.2 + r() * 0.6,
            top = 0.06 + r() * 0.22,
            xt = x + (r() - 0.5) * 0.2;
          limb(x, 1, xt, top, 13, 6, ['#6f8c2c', '#8aa63a', '#a3b84c'][i % 3]);
          for (let j = 1; j < 9; j++) {
            const f = j / 9;
            d.fillStyle = 'rgba(40,50,10,.55)';
            d.fillRect(X(x + (xt - x) * f) - 7, X(1 + (top - 1) * f), 14, 3);
          }
          for (let j = 0; j < 9; j++) {
            const f = 0.45 + r() * 0.55,
              bx_ = x + (xt - x) * f,
              by = 1 + (top - 1) * f;
            for (let k = 0; k < 22; k++)
              leaf(
                X(bx_ + (r() - 0.5) * 0.2),
                X(by + (r() - 0.4) * 0.1),
                9 + r() * 9,
                2 + r() * 1.5,
                0.5 + r() * 0.9 + (r() < 0.5 ? 1.3 : 0),
                pal[Math.min(4, (r() * 3 + (1 - by) * 2.4) | 0)]
              );
          }
        }
      } else if (kind === 'bush' || kind === 'drybush') {
        crown(0.5, 0.6, 0.47, 0.38, 26, 230, 1.6);
        if (kind === 'bush')
          for (let i = 0; i < 70; i++)
            leaf(
              X(0.15 + r() * 0.7),
              X(0.3 + r() * 0.4),
              4,
              4,
              0,
              ['#e0508a', '#f4e070', '#ffffff'][i % 9 < 1 ? 0 : i % 9 < 2 ? 1 : 2].replace('#ffffff', pal[4])
            );
      } else {
        const bark = kind === 'cherry' ? '#4a2c2c' : kind === 'banyan' ? '#6a5a44' : '#4f3826',
          flat = kind === 'umbrella' || kind === 'flame',
          cy = flat ? 0.3 : kind === 'cherry' ? 0.42 : 0.4,
          ry = flat ? 0.22 : kind === 'cherry' ? 0.33 : 0.37,
          rx = 0.46;
        if (kind === 'banyan') {
          for (let i = 0; i < 13; i++) {
            const x = 0.2 + r() * 0.6;
            limb(x, 1, x + (r() - 0.5) * 0.06, 0.45, 6 + r() * 7, 4, bark);
          }
          limb(0.5, 1, 0.5, 0.5, 78, 44, bark);
        } else limb(0.5 + (r() - 0.5) * 0.02, 1, 0.5, cy + 0.18, flat ? 30 : 40, flat ? 18 : 24, bark);
        const bases = flat ? 0.62 : 0.66;
        for (let i = 0; i < 7; i++) {
          const a = (i / 6 - 0.5) * 2.5;
          limb(
            0.5,
            bases + (r() - 0.5) * 0.08,
            0.5 + Math.sin(a) * rx * 0.72,
            cy - Math.cos(a) * ry * 0.45 + ry * 0.25,
            17,
            4,
            bark
          );
        }
        crown(
          0.5,
          cy,
          rx,
          ry,
          flat ? 30 : 40,
          kind === 'cherry' ? 230 : 250,
          kind === 'cherry' ? 0.85 : 1.05
        );
      }
      const t = new THREE.CanvasTexture(cv);
      t.anisotropy = 4;
      return t;
    })())
  );
}
// three crossed cards per tree, standing on their base
const treeGeos = {};
function treeGeo(kind) {
  return (
    treeGeos[kind] ||
    (treeGeos[kind] = (() => {
      const [w, h] = TREES[kind],
        pos = [],
        uv = [];
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3 + 0.3,
          cx = (Math.cos(a) * w) / 2,
          cz = (Math.sin(a) * w) / 2;
        const q = [
          [-cx, 0, -cz, 0, 0],
          [cx, 0, cz, 1, 0],
          [cx, h, cz, 1, 1],
          [-cx, 0, -cz, 0, 0],
          [cx, h, cz, 1, 1],
          [-cx, h, -cz, 0, 1]
        ];
        for (const [x, y, z, u, v] of q) {
          pos.push(x, y, z);
          uv.push(u, v);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    })())
  );
}
// plants them, with a soft shadow on the ground under each
function plant(bins) {
  const tint = { morning: 0xfff0e2, day: 0xffffff, evening: 0xf0b490, night: 0x4a5680 }[env.time],
    dim = new THREE.Color(tint).multiplyScalar(env.wet ? 0.82 : 1),
    shade = [];
  for (const k in bins) {
    const list = bins[k].map(([p, s], i) => {
      const v = 0.86 + ((((p.x * 7.3 + p.z * 3.1 + i) % 1) + 1) % 1) * 0.22;
      shade.push([p, TREES[k][0] * s * (k === 'cypress' || k === 'bamboo' ? 0.9 : 0.62)]);
      return [p, dim.clone().multiplyScalar(v), (p.x * 13.7) % 6.28, s];
    });
    many(
      treeGeo(k),
      list,
      new THREE.MeshBasicMaterial({ map: treeArt(k), alphaTest: 0.42, side: THREE.DoubleSide })
    );
  }
  contact(shade);
}
function contact(list) {
  list = list
    .map(([p, r]) => {
      let d = 1e9;
      for (const q of P) {
        const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
        if (e < d) d = e;
      }
      return [p, Math.min(r, (Math.sqrt(d) - W) / 1.45 - 1)];
    })
    .filter(a => a[1] > 0.5);
  if (!list.length) return;
  const geo = new THREE.PlaneGeometry(2, 2);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: dark(),
        transparent: true,
        depthWrite: false,
        opacity: env.time === 'night' || env.wet ? 0.45 : 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      }),
      list.length
    ),
    o = new THREE.Object3D();
  list.forEach(([p, r], i) => {
    o.position.set(p.x, p.y + 0.12, p.z);
    o.scale.set(r, 1, r);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.frustumCulled = false;
  world.add(m);
}
// ---------- tufts of real grass along the barriers ----------
function tufts() {
  if (env.wet && env.time === 'night') return;
  const th = TR.theme,
    paved = ['monaco', 'singapore', 'vegas', 'baku', 'yas', 'madring'].includes(TR.venue);
  if (paved || th === 'desert') return;
  const tex = skinTex('tuft', 128, 64, (d, r, w, h) => {
    d.clearRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const x = 12 + r() * (w - 24),
        l = 18 + r() * 40,
        c = (110 + r() * 110) | 0;
      d.strokeStyle = `rgb(${c},${c + 30},${(c * 0.55) | 0})`;
      d.lineWidth = 1.2 + r() * 1.6;
      d.beginPath();
      d.moveTo(x, h);
      d.quadraticCurveTo(x + (r() - 0.5) * 10, h - l * 0.7, x + (r() - 0.5) * 30, h - l);
      d.stroke();
    }
  });
  const pos = [],
    uv = [];
  for (let k = 0; k < 2; k++) {
    const a = k * 1.5708 + 0.4,
      cx = Math.cos(a) * 0.8,
      cz = Math.sin(a) * 0.8;
    for (const [x, y, z, u, v] of [
      [-cx, 0, -cz, 0, 0],
      [cx, 0, cz, 1, 0],
      [cx, 0.75, cz, 1, 1],
      [-cx, 0, -cz, 0, 0],
      [cx, 0.75, cz, 1, 1],
      [-cx, 0.75, -cz, 0, 1]
    ]) {
      pos.push(x, y, z);
      uv.push(u, v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const base = new THREE.Color(groundColour()).multiplyScalar(
      1.5 * (env.time === 'night' ? 0.45 : env.time === 'evening' ? 0.85 : 1)
    ),
    list = [];
  for (let i = 0; i < N; i += 2)
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const o = s * (W + M + 2.2 + rnd() * 13),
          p = at(i + rnd() * 2, o);
        if (!clear_(p, W + M + 1.6) || stands.some(u => Math.hypot(u.x - p.x, u.z - p.z) < 15)) continue;
        p.y = 0;
        list.push([p, base.clone().multiplyScalar(0.82 + rnd() * 0.4), rnd() * 6.28, 0.6 + rnd() * 0.9]);
      }
  many(g, list, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide }));
}
// natural ground colours in place of the poster-paint ones
function groundColour() {
  // Dense urban street circuits are paved right up to the barriers in real life - Monaco's
  // Monte Carlo streets, Baku's Old City, Singapore's Marina Bay roads, the Las Vegas Strip and
  // Madrid's IFEMA access roads - not open grass/scrub, so they get a neutral pavement tone
  // instead of whatever green their nominal theme (harbor/marina) would otherwise paint.
  if (['baku', 'monaco', 'singapore', 'vegas', 'madring'].includes(TR.venue)) return 0x8f8c84;
  // Imola is landlocked - rolling Emilia-Romagna hills and vineyards beside the Santerno river,
  // not a coast - so it gets the same green countryside tone as the forest-themed circuits
  // instead of its nominal 'harbor' theme (see the matching exclusions in build.js/terrain.js).
  if (TR.venue === 'imola') return 0x5d7a38;
  const th = TR.venue === 'zandvoort' ? 'desert' : TR.theme;
  return {
    desert: 0xc7a574,
    forest: 0x5d7a38,
    harbor: 0x77824c,
    sakura: 0x6a8a44,
    marina: 0x4f6a48,
    india: 0x8a8a4a,
    alpine: 0x55743c
  }[th];
}
// broad patches of lighter, drier and darker ground
function groundPatches(o) {
  const g = o.geometry,
    p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    flatPlane = !!g.parameters,
    sandy = TR.theme === 'desert' || TR.venue === 'zandvoort';
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = flatPlane ? p.getY(i) : p.getZ(i),
      a = NZ.fbm(x / 55 + 3, z / 55, 4),
      b = NZ.fbm(x / 19, z / 19 + 9, 3),
      v = 0.72 + b * 0.56,
      dry = smooth(0.5, 0.68, a);
    col[i * 3] = v * (1 + dry * (sandy ? 0.06 : 0.34));
    col[i * 3 + 1] = v * (1 + dry * (sandy ? 0.02 : 0.1));
    col[i * 3 + 2] = v * (1 - dry * (sandy ? 0.08 : 0.14));
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  o.material.vertexColors = true;
  o.material.needsUpdate = true;
}
// sky dome: gradient, sun or moon, stars and the cloud type that belongs to the place
function skyTexture(time, wet, theme) {
  return canvasTex(2048, 512, d => {
    const S = SKIES[time],
      C = skyFor(theme, time, wet),
      night = time === 'night',
      W_ = 2048,
      hz = 256;
    let q = 7 + theme.length * 31 + theme.charCodeAt(0);
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const g = d.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, C.zen);
    g.addColorStop(0.3, C.mid);
    g.addColorStop(0.5, C.low);
    g.addColorStop(1, C.low);
    d.fillStyle = g;
    d.fillRect(0, 0, W_, 512);
    const rgba = (h, a) =>
      `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
    // a soft blob, wrapped round the seam
    const puff = (x, y, rx, ry, col, a) => {
      for (const xx of [x, x - W_, x + W_]) {
        if (xx < -rx || xx > W_ + rx) continue;
        d.save();
        d.translate(xx, y);
        d.scale(1, ry / rx);
        const gr = d.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, rgba(col, a));
        gr.addColorStop(0.55, rgba(col, a * 0.75));
        gr.addColorStop(1, rgba(col, 0));
        d.fillStyle = gr;
        d.beginPath();
        d.arc(0, 0, rx, 0, 7);
        d.fill();
        d.restore();
      }
    };
    if (night && !wet) {
      for (let i = 0; i < 900; i++) {
        d.globalAlpha = 0.2 + r() * 0.65;
        d.fillStyle = r() < 0.1 ? '#ffe9c0' : '#ffffff';
        const z = r() < 0.03 ? 2 : 1.05;
        d.fillRect(r() * W_, r() * 236, z, z * 0.55);
      }
      d.globalAlpha = 1;
      if (theme === 'desert')
        for (let i = 0; i < 900; i++) {
          const t = r(),
            x = t * W_,
            y = 40 + Math.sin(t * 6.283) * 70 + 80 + (r() - 0.5) * (r() * 70);
          puff(x, y, i % 9 ? 2 : 16, i % 9 ? 1.5 : 8, i % 3 ? '#b9a8e8' : '#e8d4ff', i % 9 ? 0.6 : 0.06);
        }
      if (theme === 'alpine')
        for (let k = 0; k < 3; k++)
          for (let x = 0; x < W_; x += 9) {
            const a = (x / W_) * 6.283,
              y = 96 + k * 30 + Math.sin(a * (3 + k)) * 26 + Math.sin(a * (7 + k * 2)) * 10,
              h = 34 + Math.sin(a * 11 + k) * 16,
              gr = d.createLinearGradient(0, y - h, 0, y + 10);
            gr.addColorStop(0, 'rgba(90,80,255,0)');
            gr.addColorStop(0.75, k === 1 ? 'rgba(60,255,170,.2)' : 'rgba(70,220,200,.11)');
            gr.addColorStop(1, 'rgba(60,255,160,0)');
            d.fillStyle = gr;
            d.fillRect(x, y - h, 9, h + 10);
          }
    }
    const sx = W_ * { morning: 0.12, day: 0.3, evening: 0.62, night: 0.8 }[time],
      sy = hz - (S.sunEl / 90) * 256 * (theme === 'alpine' ? 1.5 : 1);
    if (!wet) {
      const big = theme === 'desert' || theme === 'india' ? 1.5 : theme === 'sakura' && night ? 2.4 : 1;
      if (night) {
        puff(sx, sy, 90 * big, 50 * big, '#8fa6ff', 0.55);
        d.fillStyle = '#eef2ff';
        d.beginPath();
        d.ellipse(sx, sy, 15 * big, 8.5 * big, 0, 0, 7);
        d.fill();
        for (const [a, b, c] of [
          [-5, -2, 4],
          [6, 2, 3],
          [1, 4, 2]
        ])
          puff(sx + a * big, sy + b * big, c * big * 1.4, c * big, '#aab4d4', 0.8);
      } else {
        const e = time === 'evening';
        puff(sx, sy, (e ? 430 : 260) * big, (e ? 190 : 140) * big, S.sunCol, time === 'day' ? 0.5 : 0.8);
        puff(sx, sy, 90 * big, 52 * big, '#ffffff', 0.9);
        d.fillStyle = S.sunCol;
        d.beginPath();
        d.ellipse(sx, sy, (e ? 30 : 18) * big, (e ? 17 : 10) * big, 0, 0, 7);
        d.fill();
      }
    }
    const [hi, lo] = C.cloud,
      alpha = night ? 0.3 : 1;
    // heaped cloud with a flat shaded base and a bright crown
    clouds(d, time, wet, theme, C);
    const h = d.createLinearGradient(0, hz - 52, 0, hz - 4);
    h.addColorStop(0, rgba(C.fog, 0));
    h.addColorStop(1, rgba(C.fog, wet ? 1 : 0.55));
    d.fillStyle = h;
    d.fillRect(0, hz - 52, W_, 48);
    d.fillStyle = C.fog;
    d.fillRect(0, hz - 4, W_, 260);
  });
}
// The far distance, painted as a panorama: what you would see from this place
function horizonTex(theme, time, wet) {
  return canvasTex(4096, 512, d => {
    const W_ = 4096,
      B = 470,
      C = skyFor(theme, time, wet),
      night = time === 'night',
      lamps = night || time === 'evening';
    let q = 101 + theme.length * 17 + theme.charCodeAt(1);
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const L = {
        morning: [1.04, 0.97, 0.93],
        day: [1, 1, 1],
        evening: [0.95, 0.66, 0.68],
        night: [0.2, 0.26, 0.46]
      }[time],
      fog = new THREE.Color(C.fog),
      grey = new THREE.Color(night ? 0x1d222f : 0x8d96a3);
    const tone = (hex, depth) => {
      const c = new THREE.Color(hex);
      c.r *= L[0];
      c.g *= L[1];
      c.b *= L[2];
      if (wet) c.lerp(grey, 0.45);
      return '#' + c.lerp(fog, Math.min(1, depth + (wet ? 0.15 : 0))).getHexString();
    };
    // seamless ridge line, 0..1; rough gives craggy, low gives rolling
    const ridge = (rough, first = 6) => {
      const n = 1024,
        a = new Float32Array(n + 1);
      for (let i = 0; i < first; i++) a[((i * n) / first) | 0] = r();
      a[n] = a[0];
      let pts = [];
      for (let i = 0; i <= first; i++) pts.push(r());
      pts[first] = pts[0];
      let amp = 0.6;
      while (pts.length < n) {
        const next = [];
        for (let i = 0; i < pts.length - 1; i++)
          next.push(pts[i], (pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * amp);
        next.push(pts[pts.length - 1]);
        pts = next;
        amp *= rough;
      }
      const lo = Math.min(...pts),
        hi = Math.max(...pts);
      return x => {
        const u = ((((x / W_) % 1) + 1) % 1) * (pts.length - 1),
          i = u | 0,
          f = u - i;
        return (pts[i] + (pts[(i + 1) % pts.length] - pts[i]) * f - lo) / (hi - lo || 1);
      };
    };
    const STEP = 4,
      shape = (h, col, depth, hazeAt = 0.55) => {
        let top = 0;
        const ys = [];
        for (let x = 0; x <= W_; x += STEP) {
          const y = h(x);
          ys.push(y);
          top = Math.max(top, y);
        }
        const g = d.createLinearGradient(0, B - top, 0, B);
        g.addColorStop(0, tone(col, depth));
        g.addColorStop(1, tone(col, depth + (1 - depth) * hazeAt));
        d.fillStyle = g;
        d.beginPath();
        d.moveTo(0, 512);
        ys.forEach((y, i) => d.lineTo(i * STEP, B - y));
        d.lineTo(W_, 512);
        d.fill();
        return ys;
      };
    // rock faces away from the light, and snow above the snow line
    const box_ = (x, y, w, h, col, depth) => {
      for (const xx of [x, x - W_]) {
        d.fillStyle = tone(col, depth);
        d.fillRect(xx, y, w, h);
        if (w < 5 || h < 7) continue;
        d.fillStyle = night ? 'rgba(0,0,10,.3)' : 'rgba(20,25,60,.2)';
        d.fillRect(xx + w * 0.64, y, w * 0.36, h);
        d.fillStyle = 'rgba(255,245,220,' + (night ? 0.04 : 0.16) + ')';
        d.fillRect(xx, y, Math.max(1, w * 0.09), h);
        if (!lamps && w < 60) {
          d.fillStyle = 'rgba(20,30,55,.34)';
          for (let j = y + 3; j < y + h - 3; j += 6)
            for (let i = xx + 2; i < xx + w - 2; i += 4) d.fillRect(i, j, 2, 3);
        } else if (!lamps) {
          d.fillStyle = 'rgba(60,30,20,.1)';
          for (let j = y + 3; j < y + h; j += 5) d.fillRect(xx, j, w, 1);
        }
      }
    };
    const windows = (x, y, w, h, p) => {
      if (!lamps) return;
      d.fillStyle = '#ffdc8c';
      for (let j = y + 4; j < y + h - 3; j += 7)
        for (let i = x + 2; i < x + w - 2; i += 5) if (r() < p) d.fillRect(i, j, 2, 3);
    };
    const dome_ = (x, y, rad, col, depth) => {
      d.fillStyle = tone(col, depth);
      d.beginPath();
      d.moveTo(x - rad, y);
      d.bezierCurveTo(x - rad * 1.15, y - rad * 0.9, x - rad * 0.35, y - rad, x, y - rad * 1.45);
      d.bezierCurveTo(x + rad * 0.35, y - rad, x + rad * 1.15, y - rad * 0.9, x + rad, y);
      d.fill();
      d.fillRect(x - 1, y - rad * 1.8, 2, rad * 0.5);
    };
    const minaret = (x, h, col, depth) => {
      box_(x - 3, B - h, 6, h, col, depth);
      box_(x - 6, B - h, 12, 4, col, depth);
      box_(x - 5, B - h * 0.7, 10, 3, col, depth);
      dome_(x, B - h, 6, col, depth);
    };
    // tree crowns along a ridge
    const woods = (ys, col, depth, size, pine, every = 2) => {
      d.fillStyle = tone(col, depth);
      for (let i = 0; i < ys.length; i += every) {
        const x = i * STEP + r() * 6,
          y = B - ys[i] + 3 + r() * 6,
          s = size * (0.6 + r() * 0.8);
        d.beginPath();
        if (pine) {
          d.moveTo(x - s * 0.55, y + 3);
          d.lineTo(x, y - s * 1.7);
          d.lineTo(x + s * 0.55, y + 3);
        } else d.arc(x, y, s * 0.7, 0, 7);
        d.fill();
      }
    };
    d.fillStyle = C.fog;
    d.fillRect(0, B, W_, 512 - B);
    const sea = (from, to) => {
      const x0_ = from * W_,
        w = (to - from) * W_,
        g = d.createLinearGradient(0, B - 20, 0, B + 20);
      g.addColorStop(0, tone(0x4f9ccc, 0.55));
      g.addColorStop(1, tone(0x14608e, 0.12));
      for (const s of [0, -W_, W_]) {
        d.fillStyle = g;
        d.fillRect(x0_ + s, B - 20, w, 62);
      }
      d.fillStyle = tone(night ? 0x9fc4ff : 0xffffff, 0.2);
      for (let i = 0; i < (to - from) * 900; i++) {
        const x = (x0_ + r() * w + W_) % W_,
          y = B - 18 + r() * r() * 34;
        d.globalAlpha = 0.15 + r() * 0.5;
        d.fillRect(x, y, 4 + r() * 14, 1);
      }
      d.globalAlpha = 1;
      for (let i = 0; i < (to - from) * 22; i++) {
        const x = (x0_ + 40 + r() * (w - 80) + W_) % W_,
          y = B - 9 + r() * 12,
          s = 0.7 + r();
        d.fillStyle = tone(0xffffff, 0.25);
        d.beginPath();
        d.moveTo(x - 13 * s, y);
        d.lineTo(x + 15 * s, y);
        d.lineTo(x + 9 * s, y + 4 * s);
        d.lineTo(x - 10 * s, y + 4 * s);
        d.fill();
        d.fillRect(x - 5 * s, y - 3 * s, 9 * s, 3 * s);
        d.fillRect(x, y - 18 * s, 1.5, 15 * s);
      }
    };
    if (theme === 'desert') {
      vista(d, time, wet, C, land('desert', { amp: 2.1 }));
      // a gulf skyline shimmering far off
      for (let i = 0; i < 26; i++) {
        const x = W_ * 0.22 + i * 19 + r() * 10,
          h = 50 + r() * 90 + (i === 12 ? 110 : 0),
          w = 8 + r() * 10;
        box_(x, B - h, w, h, 0x6a6f8c, 0.5);
        if (i % 5 === 2) {
          d.fillStyle = tone(0x6a6f8c, 0.5);
          d.beginPath();
          d.moveTo(x, B - h);
          d.lineTo(x + w / 2, B - h - 40);
          d.lineTo(x + w, B - h);
          d.fill();
        }
        windows(x, B - h, w, h, 0.3);
      }
    } else if (theme === 'forest') {
      const v_ = TR.venue;
      if (v_ === 'monza') {
        vista(d, time, wet, C, land('alps', { snow: 2.9, mask: u => 0.78 }));
        vista(d, time, wet, C, land('hills', { amp: 1.6, haze: 0.05, k: 200 }));
      } else
        vista(
          d,
          time,
          wet,
          C,
          v_ === 'austin'
            ? land('hills', { amp: 2.2, wood: 0.6, tree: [96, 100, 54], seed: 19 })
            : v_ === 'silverstone'
              ? land('hills', { amp: 1.3, wood: 0.56, seed: 29 })
              : v_ === 'spa'
                ? land('hills', { amp: 4.4, wood: 0.38, base: 0.4, seed: 5, tree: [34, 62, 38] })
                : land('hills', { amp: 2, wood: 0.5, seed: 37 })
        );
      // a hill town with its bell tower - this is a generic, unrelated motif that would
      // duplicate or clash with venues that already have their own specific landmarks here
      // (Imola's vineyard/farmhouse) or don't suit it at all: Monsoon Twin (tropical
      // Malaysia), Bosphorus (Istanbul hillside) and Madring (central Madrid) - see
      // build.js's skyTheme override for why these three share the forest sky palette
      if (!['monsoon', 'bosphorus', 'madring', 'imola'].includes(v_))
        for (const u of [0.18, 0.66]) {
          for (let i = 0; i < 20; i++) {
            const x = u * W_ + r() * 220,
              y = B - 40 - r() * 34,
              w = 9 + r() * 12;
            box_(x, y, w, 11, [0xf2d7a6, 0xe9b384, 0xf4ead8][i % 3], 0.22);
            d.fillStyle = tone(0xb4553a, 0.22);
            d.beginPath();
            d.moveTo(x - 2, y);
            d.lineTo(x + w / 2, y - 7);
            d.lineTo(x + w + 2, y);
            d.fill();
            windows(x, y - 4, w, 14, 0.5);
          }
          box_(u * W_ + 110, B - 132, 12, 90, 0xe6c79c, 0.22);
          d.fillStyle = tone(0xa8462e, 0.22);
          d.beginPath();
          d.moveTo(u * W_ + 106, B - 132);
          d.lineTo(u * W_ + 116, B - 156);
          d.lineTo(u * W_ + 126, B - 132);
          d.fill();
        }
    } else if (theme === 'harbor') {
      const inland = x => {
        const u = x / W_,
          f = Math.min(1, Math.max(0, (Math.min(u, 1 - u) - 0.14) * 9));
        return f * (70 + 95);
      };
      vista(
        d,
        time,
        wet,
        C,
        land('hills', {
          amp: TR.venue === 'zandvoort' ? 1.1 : TR.venue === 'baku' ? 2.6 : 5.6,
          base: 0.35,
          wood: 0.5,
          tree: [70, 92, 56],
          seed: 57,
          mask: u => smooth(0.12, 0.27, Math.min(u, 1 - u))
        })
      );
      // pastel houses stacked up the hillside
      for (let i = 0; i < 900; i++) {
        const x = r() * W_,
          hmax = inland(x) * 0.55;
        if (hmax < 20) continue;
        const y = B - 6 - r() * r() * hmax,
          w = 6 + r() * 12,
          h = 7 + r() * 13;
        const under = d.getImageData && d.getImageData(((x + w / 2) % W_) | 0, (y - h) | 0, 1, 1);
        if (under && under.data && under.data[3] < 200) continue;
        box_(x, y - h, w, h, [0xf3d9b1, 0xe8a68a, 0xf7f2e8, 0xd7c4e0, 0xbcd9d2, 0xf2c078][i % 6], 0.2);
        box_(x - 1, y - h - 3, w + 2, 3, 0xa8503c, 0.2);
        windows(x, y - h, w, h, 0.35);
      }
      sea(-0.17, 0.17);
    } else if (theme === 'sakura') {
      vista(d, time, wet, C, land('fuji'));
      for (const [base, amp, col, depth, size] of [
        [36, 52, 0x5e8a86, 0.45, 6],
        [14, 44, 0x46725a, 0.24, 9],
        [0, 30, 0x35603c, 0.08, 12]
      ]) {
        const n = ridge(0.46, 9),
          y2 = shape(x => base + n(x) * amp, col, depth, 0.4);
        woods(y2, col, depth, size, false);
        for (let i = 0; i < 90; i++) {
          const x = r() * W_,
            k = (x / STEP) | 0;
          d.fillStyle = tone(0xf7a8c4, depth);
          d.beginPath();
          d.arc(x, B - y2[k] + 8 + r() * 14, size * (0.5 + r() * 0.6), 0, 7);
          d.fill();
        }
        const g = d.createLinearGradient(0, B - base - 34, 0, B - base + 6);
        g.addColorStop(0, C.fog + '00');
        g.addColorStop(1, C.fog + (wet ? '99' : '2a'));
        d.fillStyle = g;
        d.fillRect(0, B - base - 34, W_, 40);
      }
    } else if (theme === 'marina') {
      const towers = (n, depth, hmax, col, p) => {
        for (let i = 0; i < n; i++) {
          const u = 0.13 + r() * 0.74,
            x = u * W_,
            w = 12 + r() * 26,
            h = 30 + r() * r() * hmax,
            k = (r() * 5) | 0;
          box_(x, B - h, w, h, col, depth);
          d.fillStyle = tone(col, depth);
          d.beginPath();
          if (k === 0) {
            d.moveTo(x, B - h);
            d.lineTo(x + w / 2, B - h - w * 1.6);
            d.lineTo(x + w, B - h);
            d.fill();
          } else if (k === 1) {
            d.arc(x + w / 2, B - h, w / 2, Math.PI, 0);
            d.fill();
          } else if (k === 2) {
            d.moveTo(x, B - h);
            d.quadraticCurveTo(x + w * 0.1, B - h - w * 2, x + w, B - h - w * 2.2);
            d.lineTo(x + w, B - h);
            d.fill();
          } else if (k === 3) box_(x + w * 0.25, B - h - 12, w * 0.5, 12, col, depth);
          windows(x, B - h, w, h, p);
          d.fillStyle = tone(0xffffff, depth + 0.1);
          d.globalAlpha = night ? 0.1 : 0.28;
          for (let j = x + 3; j < x + w - 2; j += 6) d.fillRect(j, B - h + 3, 2, h - 6);
          d.globalAlpha = 1;
        }
      };
      vista(
        d,
        time,
        wet,
        C,
        TR.venue === 'vegas'
          ? land('desert', { amp: 3.4, sand: [176, 140, 112], cliff: [150, 92, 84] })
          : land('hills', { amp: 1.8, base: 0.2, seed: 83, mask: u => smooth(0.14, 0.3, Math.min(u, 1 - u)) })
      );
      towers(80, 0.55, 170, 0x5f7a9c, 0.2);
      towers(55, 0.3, 190, 0x33486e, 0.3);
      // the needle tower and a white domed mosque
      d.fillStyle = tone(0x55688c, 0.3);
      d.beginPath();
      d.moveTo(W_ * 0.4 - 20, B);
      d.lineTo(W_ * 0.4 - 3, B - 250);
      d.lineTo(W_ * 0.4, B - 375);
      d.lineTo(W_ * 0.4 + 3, B - 250);
      d.lineTo(W_ * 0.4 + 20, B);
      d.fill();
      windows(W_ * 0.4 - 8, B - 220, 16, 220, 0.4);
      box_(W_ * 0.4 - 12, B - 262, 24, 7, 0xd8e0ee, 0.3);
      const m = W_ * 0.7;
      box_(m - 120, B - 46, 240, 46, 0xf4efe6, 0.18);
      for (const [dx, s] of [
        [0, 40],
        [-66, 24],
        [66, 24],
        [-108, 14],
        [108, 14]
      ])
        dome_(m + dx, B - 46, s, 0xfaf6ee, 0.18);
      for (const dx of [-138, -92, 92, 138]) minaret(m + dx, 170, 0xf4efe6, 0.18);
      windows(m - 116, B - 40, 232, 40, 0.5);
      for (let i = 0; i < 260; i++) {
        const u = 0.13 + r() * 0.74;
        d.fillStyle = tone(0x2f6b52, 0.2);
        d.beginPath();
        d.arc(u * W_, B - 5 - r() * 5, 6 + r() * 6, 0, 7);
        d.fill();
      }
      sea(-0.15, 0.15);
    } else if (theme === 'india') {
      vista(d, time, wet, C, land('hills', { amp: 2.6, wood: 0.55, tree: [78, 92, 50], seed: 71 }));
      const ys = Array(1025).fill(80);
      // hill forts: long crenellated walls, bastions and domed pavilions
      for (const u of [0.24, 0.73]) {
        const cx = u * W_,
          top = B - ys[(cx / STEP) | 0],
          y = Math.min(top + 22, B - 96),
          col = 0xc98a58,
          dp = 0.3;
        d.fillStyle = tone(0x8c5c48, dp);
        d.beginPath();
        d.moveTo(cx - 380, B);
        d.quadraticCurveTo(cx - 280, y + 30, cx - 240, y + 34);
        d.lineTo(cx + 240, y + 34);
        d.quadraticCurveTo(cx + 300, y + 40, cx + 390, B);
        d.fill();
        box_(cx - 240, y, 480, 36, col, dp);
        for (let x = cx - 240; x < cx + 236; x += 13) box_(x, y - 7, 7, 7, col, dp);
        for (let k = -2; k <= 2; k++) {
          box_(cx + k * 116 - 17, y - 20, 34, 62, col, dp);
          dome_(cx + k * 116, y - 20, 15, 0xf0d4ac, dp);
        }
        box_(cx - 64, y - 58, 128, 58, 0xd89c68, dp);
        for (const dx of [-44, 0, 44]) dome_(cx + dx, y - 58, dx ? 17 : 27, 0xf8e8cc, dp);
        windows(cx - 60, y - 50, 120, 44, 0.5);
        windows(cx - 230, y + 6, 460, 26, 0.14);
      }
      for (const u of [0.02, 0.48, 0.9]) {
        const cx = u * W_;
        for (let i = 0; i < 18; i++) {
          const x = cx + r() * 260 - 130,
            h = 20 + r() * 46,
            w = 14 + r() * 22;
          box_(x, B - h, w, h, [0xe59a8a, 0xf2c078, 0x9fc0d8, 0xf4e2c4][i % 4], 0.25);
          if (i % 4 === 0) dome_(x + w / 2, B - h, w * 0.4, 0xfdf6e8, 0.25);
          windows(x, B - h, w, h, 0.4);
        }
        minaret(cx - 150, 140, 0xe0b088, 0.25);
        minaret(cx + 150, 140, 0xe0b088, 0.25);
      }
      const n = ridge(0.6, 30),
        y2 = shape(x => 8 + n(x) * 24, 0x4e7038, 0.14, 0.3);
      woods(y2, 0x456a34, 0.14, 10, false);
    } else {
      vista(d, time, wet, C, land('alps', { snow: 2.2, k: 265 }));
      for (const [base, amp, col, depth, size] of [
        [38, 44, 0x335c52, 0.3, 9],
        [10, 40, 0x214a38, 0.12, 13]
      ]) {
        const n = ridge(0.5, 11),
          y2 = shape(x => base + n(x) * amp, col, depth, 0.3);
        woods(y2, col, depth, size, true, 1);
      }
    }
    const g = d.createLinearGradient(0, B - 26, 0, B + 4);
    g.addColorStop(0, C.fog + '00');
    g.addColorStop(1, C.fog + (wet ? 'c0' : '26'));
    d.fillStyle = g;
    d.fillRect(0, B - 18, W_, 22);
  });
}
let skyMaps = [];
let dotTex;
const dot = () =>
  dotTex ||
  (dotTex = canvasTex(64, 64, d => {
    const g = d.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,245,210,.75)');
    g.addColorStop(1, 'rgba(255,230,170,0)');
    d.fillStyle = g;
    d.fillRect(0, 0, 64, 64);
  }));

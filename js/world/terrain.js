// GoKarto: Hills, climbs and bridges
const yaw = i => Math.atan2(T[mod(i)].x, T[mod(i)].z);
let rain,
  spray,
  splash,
  drops = [],
  obs = [],
  flying = [],
  startLamps = [];

// Circuits that cross themselves (Suzuka) carry one leg over the other on a bridge
let HT = null,
  BI = 0,
  fxY = 0,
  TER = null,
  RH = null;
const lerpN = (A, s) => {
  const i = mod(s),
    f = s - Math.floor(s);
  return A[i] + (A[(i + 1) % N] - A[i]) * f;
};
const bridgeH = s => (HT ? lerpN(HT, s) : 0); // Suzuka's crossover only
const hgt = s => bridgeH(s) + (RH ? lerpN(RH, s) : 0); // road height above the lowest point of the lap
const grade = s => (hgt(s + 1.5) - hgt(s - 1.5)) / (3 * DS);
// height of the circuit at points round the lap [fraction, height], following each real venue
const ELEV = {
  spa: [
    [0, 11],
    [0.035, 11],
    [0.13, 0],
    [0.19, 11],
    [0.27, 16],
    [0.35, 22],
    [0.42, 15],
    [0.55, 10],
    [0.67, 0],
    [0.87, 6],
    [0.96, 11]
  ],
  austin: [
    [0, 2],
    [0.09, 14],
    [0.18, 9],
    [0.27, 7],
    [0.45, 2],
    [0.66, 0],
    [0.8, 4],
    [0.93, 2]
  ],
  interlagos: [
    [0, 13],
    [0.08, 8],
    [0.15, 5],
    [0.3, 2],
    [0.38, 1],
    [0.5, 9],
    [0.62, 7],
    [0.7, 9],
    [0.77, 5],
    [0.85, 0],
    [0.94, 9]
  ],
  spielberg: [
    [0, 1],
    [0.1, 6],
    [0.32, 17],
    [0.5, 12],
    [0.7, 8],
    [0.88, 2],
    [0.95, 0]
  ],
  monaco: [
    [0, 2],
    [0.08, 2],
    [0.18, 8],
    [0.27, 14],
    [0.32, 11],
    [0.37, 7],
    [0.42, 1.5],
    [0.5, 0],
    [0.8, 0],
    [0.9, 1]
  ],
  suzuka: [
    [0, 5],
    [0.09, 1],
    [0.19, 3],
    [0.3, 6],
    [0.38, 7],
    [0.43, 7],
    [0.5, 4],
    [0.62, 9],
    [0.73, 8],
    [0.79, 7],
    [0.85, 7],
    [0.92, 6]
  ],
  baku: [
    [0, 0],
    [0.3, 1],
    [0.45, 7],
    [0.55, 8],
    [0.75, 3],
    [0.86, 0]
  ],
  zandvoort: [
    [0, 1],
    [0.11, 1],
    [0.23, 4],
    [0.34, 2],
    [0.44, 6],
    [0.6, 2],
    [0.77, 3],
    [0.9, 1]
  ],
  // old-school flow through gentle rolling hills, rising into the uphill chicane
  imola: [
    [0, 3],
    [0.12, 1],
    [0.28, 5],
    [0.4, 8],
    [0.5, 11],
    [0.6, 7],
    [0.72, 3],
    [0.85, 1],
    [0.95, 4]
  ],
  // mostly flat tropical lowland, barely any relief
  monsoon: [
    [0, 1],
    [0.25, 2],
    [0.5, 0],
    [0.75, 2],
    [0.92, 1]
  ],
  // rolling olive hills climbing to the sweeping corner, then back down
  bosphorus: [
    [0, 4],
    [0.15, 8],
    [0.3, 14],
    [0.45, 18],
    [0.6, 15],
    [0.72, 9],
    [0.85, 3],
    [0.95, 1]
  ],
  // sharp downhill drop mid-lap, climbing back up through the banked curve
  madring: [
    [0, 14],
    [0.1, 12],
    [0.22, 4],
    [0.32, 0],
    [0.5, 2],
    [0.65, 6],
    [0.78, 11],
    [0.9, 14]
  ],
  // a natural bowl: the start/finish sits on the rim, the track dips into the valley at the hairpin
  danube: [
    [0, 9],
    [0.06, 9],
    [0.12, 3],
    [0.18, 0],
    [0.3, 2],
    [0.45, 6],
    [0.55, 9],
    [0.68, 5],
    [0.8, 2],
    [0.9, 6],
    [0.97, 9]
  ],
  sakhir: [
    [0, 2],
    [0.11, 0],
    [0.25, 2],
    [0.48, 6],
    [0.7, 2],
    [0.9, 2]
  ],
  silverstone: [
    [0, 1],
    [0.2, 0],
    [0.4, 2],
    [0.6, 2.5],
    [0.8, 0]
  ],
  monza: [
    [0, 0],
    [0.21, 1],
    [0.47, 2.5],
    [0.66, 0]
  ],
  buddh: [
    [0, 0],
    [0.12, 4],
    [0.3, 1.5],
    [0.55, 5],
    [0.75, 1]
  ]
};
// the ground takes the height of the nearest road, easing back to level well away from it
function makeTerrain() {
  const E = ELEV[TR.venue];
  if (!E) return null;
  let h = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const f = i / N;
    let k = E.length - 1;
    while (k > 0 && E[k][0] > f) k--;
    const a = E[k],
      b = E[(k + 1) % E.length],
      span = (b[0] - a[0] + 1) % 1 || 1,
      u = ((f - a[0] + 1) % 1) / span;
    h[i] = a[1] + (b[1] - a[1]) * u;
  }
  for (let pass = 0; pass < 3; pass++) {
    const o = h.slice();
    for (let i = 0; i < N; i++) {
      let t = 0;
      for (let j = -7; j <= 7; j++) t += o[mod(i + j)];
      h[i] = t / 15;
    }
  }
  const R_ = W + 2.2,
    // Imola (riverside hills) and Madring (landlocked Madrid) are excluded from the harbor
    // theme's sea plane the same way Vegas (desert strip) is excluded from marina's.
    sea =
      (TR.theme === 'harbor' && TR.venue !== 'imola' && TR.venue !== 'madring') ||
      (TR.theme === 'marina' && TR.venue !== 'vegas'),
    south = Math.max(...P.map(p => p.z));
  for (let i = 0; i < N; i++) h[i] *= 1.3;
  // where two parts of the lap run side by side they must sit at about the same level
  const pairs = [];
  for (let i = 0; i < N; i++)
    for (let j = i + 1; j < N; j++) {
      const arc = Math.min(j - i, N - j + i) * DS,
        d = Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z);
      if (d < W * 2 + 16 && arc > d * 1.8 + 12) pairs.push([i, j, Math.min(1, (W * 2 + 16 - d) / 12)]);
    }
  for (let pass = 0; pass < 14 && pairs.length; pass++) {
    const add = new Float32Array(N),
      n = new Float32Array(N);
    for (const [i, j, w] of pairs) {
      const d = (h[j] - h[i]) * 0.5 * w;
      add[i] += d;
      add[j] -= d;
      n[i]++;
      n[j]++;
    }
    for (let i = 0; i < N; i++) if (n[i]) h[i] += add[i] / n[i];
    const o = h.slice();
    for (let i = 0; i < N; i++) {
      let t = 0;
      for (let j = -3; j <= 3; j++) t += o[mod(i + j)];
      h[i] = t / 7;
    }
  }
  // no slope steeper than a kart could climb
  for (let pass = 0; pass < 600; pass++) {
    let worst = 0;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N,
        d = h[j] - h[i],
        over = Math.abs(d) - 0.11 * DS;
      if (over > 0) {
        const c = Math.sign(d) * over * 0.5;
        h[i] += c;
        h[j] -= c;
        worst = Math.max(worst, over);
      }
    }
    if (worst < 0.01) break;
  }
  const exact = (x, z) => {
    let ws = 0,
      hs = 0,
      near = 1e9;
    for (let j = 0; j < N; j++) {
      const dx = P[j].x - x,
        dz = P[j].z - z,
        d2 = dx * dx + dz * dz;
      if (d2 < near) near = d2;
      const e = Math.max(0.2, Math.sqrt(d2) - R_),
        q = e * e,
        w = 1 / (q * q);
      ws += w;
      hs += w * h[j];
    }
    let t = hs / ws;
    const u = Math.min(1, Math.max(0, (Math.sqrt(near) - 45) / 130));
    t *= 1 - u * u * (3 - 2 * u);
    if (sea) t *= Math.min(1, Math.max(0, (south + 21 - z) / 11));
    return t;
  };
  // heights are worked out once on a 4-unit grid, then read off it
  const C = 4,
    gx = Math.floor((Math.min(...P.map(p => p.x)) - 196) / C) * C,
    gz = Math.floor((Math.min(...P.map(p => p.z)) - 196) / C) * C,
    nx = Math.ceil((Math.max(...P.map(p => p.x)) + 196 - gx) / C) + 1,
    nz = Math.ceil((Math.max(...P.map(p => p.z)) + 196 - gz) / C) + 1,
    cache = new Float32Array(nx * nz).fill(NaN);
  const node = (i, j) => {
    const k = j * nx + i;
    let v = cache[k];
    if (v !== v) v = cache[k] = exact(gx + i * C, gz + j * C);
    return v;
  };
  const read = (x, z) => {
    const u = (x - gx) / C,
      v = (z - gz) / C;
    if (!(u >= 0 && v >= 0 && u < nx - 1 && v < nz - 1)) return 0;
    const i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j;
    return (
      (node(i, j) * (1 - a) + node(i + 1, j) * a) * (1 - b) +
      (node(i, j + 1) * (1 - a) + node(i + 1, j + 1) * a) * b
    );
  };
  read.x0 = gx;
  read.z0 = gz;
  read.x1 = gx + (nx - 1) * C;
  read.z1 = gz + (nz - 1) * C;
  return read;
}
function raiseWorld() {
  const f = makeTerrain();
  if (!f) return;
  for (const a of anim) a(0);
  const done = new Set(),
    v = new V(),
    q = new THREE.Quaternion(),
    sc = new V(),
    mx = new THREE.Matrix4(),
    xs = P.map(p => p.x),
    zs = P.map(p => p.z);
  const bend = (g, drop = 0) => {
    if (done.has(g)) return;
    done.add(g);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + f(p.getX(i), p.getZ(i)) - drop);
    p.needsUpdate = true;
    g.computeBoundingSphere();
    g.boundingBox = null;
  };
  const ground = m => {
    const axis = (lo, hi, a0, a1) => {
        const a = [-900];
        for (let t = lo; t < hi; t += t >= a0 && t < a1 ? 4 : 12) a.push(t);
        a.push(hi, 900);
        return a;
      },
      snap = v => Math.round(v / 12) * 12,
      X = axis(f.x0, f.x1, f.x0 + snap(160), f.x1 - snap(160)),
      Z = axis(f.z0, f.z1, f.z0 + snap(160), f.z1 - snap(160)),
      pos = [],
      idx = [];
    for (const z of Z)
      for (const x of X) pos.push(x, Math.abs(x) < 900 && Math.abs(z) < 900 ? f(x, z) - 0.3 : -0.3, z);
    for (let j = 0; j < Z.length - 1; j++)
      for (let i = 0; i < X.length - 1; i++) {
        const a = j * X.length + i,
          b = a + X.length;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    m.geometry.dispose();
    m.geometry = g;
    m.rotation.set(0, 0, 0);
    m.position.set(0, 0, 0);
  };
  const visit = o => {
    const g = o.geometry,
      a = g && g.parameters;
    if (o.userData.noLift || (a && (a.radius >= 700 || a.radiusTop >= 700))) return;
    if (a && a.width === 1800 && a.height === 1800) {
      ground(o);
      return;
    }
    if (a && g.type === 'PlaneGeometry' && a.width >= 300) return; // open water stays level
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, mx);
        mx.decompose(v, q, sc);
        v.y += f(v.x + o.position.x, v.z + o.position.z);
        mx.compose(v, q, sc);
        o.setMatrixAt(i, mx);
      }
      o.instanceMatrix.needsUpdate = true;
      return;
    }
    const still =
      o.position.lengthSq() < 1e-8 &&
      Math.abs(o.quaternion.w) > 0.99999 &&
      Math.abs(o.scale.x - 1) < 1e-6 &&
      Math.abs(o.scale.y - 1) < 1e-6;
    if (still && (o.isMesh || o.isPoints || o.isLine)) {
      bend(g);
      return;
    }
    if (still && !g) {
      o.children.forEach(visit);
      return;
    }
    if (
      o.isMesh &&
      g.type === 'PlaneGeometry' &&
      Math.abs(o.rotation.x + Math.PI / 2) < 0.01 &&
      a.width < 60
    ) {
      o.updateMatrix();
      const c = g.clone();
      c.applyMatrix4(o.matrix);
      o.geometry = c;
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      bend(c);
      return;
    }
    // buildings and frames move as one piece, sitting on the lowest ground under them
    const box = new THREE.Box3().setFromObject(o),
      x = o.position.x,
      z = o.position.z;
    let low = f(x, z);
    if (isFinite(box.min.x)) {
      const rx = Math.min(12, (box.max.x - box.min.x) / 2),
        rz = Math.min(12, (box.max.z - box.min.z) / 2);
      for (const i of [-1, 1]) for (const k of [-1, 1]) low = Math.min(low, f(x + i * rx, z + k * rz) + 0.6);
    }
    o.position.y += low;
  };
  world.children.forEach(visit);
  for (const o of obs) if (o.parts) for (const part of o.parts) part[2].y += f(part[2].x, part[2].z);
  RH = new Float32Array(N);
  for (let i = 0; i < N; i++) RH[i] = f(P[i].x, P[i].z);
  TER = f;
}
const onRamp = (i, r = 0) => {
  if (!HT) return false;
  for (let j = -r; j <= r; j += 2) if (HT[mod(i + j)] > 0.1) return true;
  return false;
};
function makeHeights() {
  HT = null;
  if (TR.venue !== 'suzuka') return;
  const cr = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  for (let i = 0; i < N; i++)
    for (let j = i + 20; j < N - 20; j++) {
      const a = P[i],
        b = P[(i + 1) % N],
        c = P[j],
        d = P[(j + 1) % N];
      if (cr(a, b, c) * cr(a, b, d) < 0 && cr(c, d, a) * cr(c, d, b) < 0) {
        BI = j;
        HT = new Float32Array(N);
        for (let s = 0; s < N; s++) {
          const q = Math.min(Math.abs(s - j), N - Math.abs(s - j)),
            F = 13,
            E = 105;
          HT[s] = q <= F ? 6.5 : q < E ? 3.25 * (1 + Math.cos((Math.PI * (q - F)) / (E - F))) : 0;
        }
        return;
      }
    }
}
function bridge() {
  if (!HT) return;
  const low = [];
  for (let j = 0; j < N; j++) if (HT[j] < 0.1) low.push(P[j]);
  const clearBelow = p => !low.some(q => Math.hypot(q.x - p.x, q.z - p.z) < W + M + 2.5);
  const quads = [],
    deck = [],
    under = [],
    E = W + Math.min(M, 4) + 0.6;
  const quad = (L, a, b, c, d) => {
    for (const q of [a, b, c, b, d, c]) L.push(q.x, q.y, q.z);
  };
  for (let i = 0; i < N; i++) {
    if (HT[i] < 0.15) continue;
    quad(deck, at(i, -E, -0.06), at(i, E, -0.06), at(i + 1, -E, -0.06), at(i + 1, E, -0.06));
    for (const s of [-1, 1]) {
      const a = at(i, s * E, -0.06),
        b = at(i + 1, s * E, -0.06),
        open = !clearBelow(a) && HT[i] > 5,
        down = v => new V(v.x, open ? v.y - 1 : 0, v.z);
      quad(quads, a, b, down(a), down(b));
    }
    if (HT[i] > 5 && !clearBelow(at(i, 0)))
      quad(under, at(i, -E, -1), at(i, E, -1), at(i + 1, -E, -1), at(i + 1, E, -1));
  }
  const add = (v, c) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.Mesh(g, basic(c, { side: THREE.DoubleSide }));
    m.frustumCulled = false;
    world.add(m);
  };
  add(deck, 0x6f6e76);
  add(quads, 0x9b978f);
  add(under, 0x55535b);
  for (let i = BI - 40; i <= BI + 40; i++)
    for (const s of [-1, 1]) {
      const p = at(i, s * E),
        q = at(i + 1, s * E);
      if (clearBelow(p) !== clearBelow(q)) {
        const r = clearBelow(p) ? p : q;
        box(1.6, r.y, 1.6, 0x77736c, r.x, r.y / 2, r.z);
      }
    }
  const g = group(BI, 0);
  sign('SAKURA', '#c22f23', 12, 1.6, g, 0, -1.9, 0, 0);
  g.rotation.y += Math.PI / 2;
}

// ---- the sights that tell you where you are ----
let sights = [];

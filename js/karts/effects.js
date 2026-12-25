// GoKarto: Barriers, sparks, smoke and camera shake
let BR = null;
const wallOf = (i, side) => BR[side < 0 ? 0 : 1][mod(i)];
// keep the whole kart inside the barrier; how hard it hits depends on how squarely it arrives
function fence(k, i) {
  fxY = hgt(i);
  const side = k.off < 0 ? -1 : 1,
    t = T[i],
    th = Math.atan2(t.x, t.z),
    rel = Math.atan2(Math.sin(k.h - th), Math.cos(k.h - th)),
    reach = k.stun > 0 ? 2.1 : 1.3 * Math.abs(Math.cos(rel)) + 1.95 * Math.abs(Math.sin(rel)),
    lim = Math.max(W * 0.6, wallOf(i, side) - reach - 0.15);
  if (Math.abs(k.off) <= lim) return;
  const nx = -t.z * side,
    nz_ = t.x * side,
    over = Math.abs(k.off) - lim;
  k.x -= nx * over;
  k.z -= nz_ * over;
  k.off = side * lim;
  const into = Math.sin(k.h) * nx + Math.cos(k.h) * nz_,
    hit = k.v * Math.max(0, into),
    px = k.x + nx * reach * 0.8,
    pz = k.z + nz_ * reach * 0.8;
  if (into <= 0) return;
  if (hit < 3) {
    if (k.v > 9) hitSparks(px, pz, -nx, -nz_, 2);
    k.v *= 0.995;
  } else {
    hitSparks(px, pz, -nx, -nz_, Math.min(40, (hit * 2.5) | 0));
    k.kx = -nx * Math.min(9, hit * 0.45);
    k.kz = -nz_ * Math.min(9, hit * 0.45);
    const squareness = Math.min(1, into);
    crash(k, hit, Math.sin(rel) * side > 0 ? 1 : -1, squareness);
    k.v *= 1 - 0.45 * squareness;
  }
  // bounce: leave along the barrier, angled back towards the road
  const along = Math.cos(rel) >= 0 ? th : th + Math.PI,
    back = Math.min(0.34, Math.abs(into) * 0.5),
    a = along + back,
    b = along - back;
  k.h = Math.sin(a) * nx + Math.cos(a) * nz_ < Math.sin(b) * nx + Math.cos(b) * nz_ ? a : b;
}
// ---- crash effects: sparks, smoke and bits of bodywork, all swept away within a second or so
let FX = null;
function fxKit() {
  if (FX) return FX;
  const g = new THREE.Group();
  scene.add(g);
  const make = (n, fn) =>
    Array.from({ length: n }, () => {
      const o = fn();
      o.visible = false;
      o.frustumCulled = false;
      g.add(o);
      return { o, life: 0, v: new V(), max: 1 };
    });
  const sg = new THREE.BoxGeometry(0.02, 0.02, 0.6);
  const bg = new THREE.BufferGeometry();
  bg.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0.11, 0, 0, -0.06, 0, 0.07, -0.04, 0.02, -0.06], 3)
  );
  const cloud = canvasTex(128, 128, d => {
    let q = 7;
    const rn = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      const a = rn() * 6.28,
        o = Math.sqrt(rn()) * 36,
        x = 64 + Math.cos(a) * o,
        y = 64 + Math.sin(a) * o,
        r = 10 + rn() * 17,
        g = d.createRadialGradient(x, y, 0, x, y, r),
        v = (205 + rn() * 50) | 0;
      g.addColorStop(0, `rgba(${v},${v},${v},.2)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      d.fillStyle = g;
      d.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const mg = new THREE.PlaneGeometry(0.2, 1);
  mg.rotateX(-Math.PI / 2);
  return (FX = {
    spark: make(
      130,
      () =>
        new THREE.Mesh(
          sg,
          basic(0xffcf6b, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        )
    ),
    puff: make(
      90,
      () =>
        new THREE.Sprite(
          new THREE.SpriteMaterial({ map: cloud, color: 0xd9d5de, transparent: true, depthWrite: false })
        )
    ),
    bit: make(40, () => new THREE.Mesh(bg, basic(0x222228, { side: THREE.DoubleSide }))),
    glow: make(
      6,
      () =>
        new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: dot(),
            color: 0xffdca0,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        )
    ),
    mark: make(140, () => new THREE.Mesh(mg, basic(0x0c0b10, { transparent: true, depthWrite: false }))),
    n: { spark: 0, puff: 0, bit: 0, glow: 0, mark: 0 }
  });
}
function spawn(kind, x, y, z, vx, vy, vz, life) {
  const f = fxKit(),
    p = f[kind][f.n[kind]++ % f[kind].length];
  p.o.position.set(x, y + fxY, z);
  p.floor = fxY + 0.05;
  p.v.set(vx, vy, vz);
  p.life = p.max = life;
  p.o.visible = true;
  return p;
}
const SPARK_HOT = [0xfff6d9, 0xffe49a, 0xffb347, 0xff7a1f];
function hitSparks(x, z, nx, nz_, n) {
  if (n > 8) spawn('glow', x, 0.6, z, 0, 0, 0, 0.14).size = 1 + Math.min(1, n / 30);
  else if (n > 3) spawn('glow', x, 0.55, z, 0, 0, 0, 0.1).size = 0.55;
  for (let i = 0; i < n; i++) {
    const p = spawn(
      'spark',
      x,
      0.25 + Math.random() * 0.4,
      z,
      nx * (4 + Math.random() * 11) + (Math.random() - 0.5) * 13,
      0.6 + Math.random() * 6.5,
      nz_ * (4 + Math.random() * 11) + (Math.random() - 0.5) * 13,
      0.18 + Math.random() * 0.38
    );
    // hottest, whitest sparks are rare; most cool to orange - a believable shower, not a flat color
    const heat = Math.random() * Math.random();
    p.o.material.color.setHex(SPARK_HOT[Math.min(3, (((1 - heat) * 4) | 0))]);
    p.o.material.opacity = 1;
    p.o.scale.set(0.8 + heat * 0.6, 0.8 + heat * 0.6, 0.4 + Math.random() * 1.1);
  }
}
function smoke(x, y, z, n, size = 1) {
  for (let i = 0; i < n; i++) {
    const p = spawn(
      'puff',
      x + (Math.random() - 0.5) * 0.8,
      y * (0.6 + Math.random() * 0.6),
      z + (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 2,
      0.4 + Math.random() * 1.1,
      (Math.random() - 0.5) * 2,
      0.6 + Math.random() * 0.8
    );
    p.size = size * (0.6 + Math.random() * 0.7);
    p.o.scale.setScalar(0.01);
    p.o.material.opacity = 0;
    p.o.material.rotation = Math.random() * 6.28;
    p.spin = (Math.random() - 0.5) * 1.5;
  }
}
function debris(k, n) {
  const cols = [parseInt(TEAMS[k.team][1], 16), parseInt(TEAMS[k.team][2], 16), 0x1b1b1f];
  for (let i = 0; i < n; i++) {
    const p = spawn(
      'bit',
      k.x,
      0.7,
      k.z,
      (Math.random() - 0.5) * 11,
      2 + Math.random() * 5,
      (Math.random() - 0.5) * 11,
      0.7 + Math.random() * 0.5
    );
    p.o.material.color.set(cols[i % 3]);
    p.o.scale.setScalar(0.6 + Math.random() * 0.8);
  }
}
function fxClear() {
  if (FX)
    for (const k of ['spark', 'puff', 'bit', 'glow', 'mark'])
      for (const p of FX[k]) {
        p.life = 0;
        p.o.visible = false;
      }
}
let smokeAt = 0;
function fxStep(dt) {
  for (const k of karts) {
    k.wob = (k.wob || 0) * Math.exp(-4 * dt);
    if (k.hop > 0) k.hop -= dt;
  }
  smokeAt -= dt;
  if (smokeAt <= 0) {
    smokeAt = 0.06;
    for (const k of karts) {
      fxY = hgt(k.prog / DS);
      if (k.stun > 0) {
        const h = k.h + (((k.dir || 1) * k.stun) / k.dur) * Math.PI * 2,
          sx = Math.sin(h),
          cz = Math.cos(h);
        smoke(k.x - sx, 0.35, k.z - cz, 1, 1.1);
        for (const q of [-0.9, 0.9]) {
          const m = spawn('mark', k.x - sx + cz * q, 0.09, k.z - cz - sx * q, 0, 0, 0, 5);
          m.o.rotation.y = Math.atan2(k.x - (k.lx ?? k.x), k.z - (k.lz ?? k.z));
          m.o.scale.z = Math.max(
            0.3,
            Math.min(3, Math.hypot(k.x - (k.lx ?? k.x), k.z - (k.lz ?? k.z)) * 1.1)
          );
        }
      } else if (k.dmg > 0) smoke(k.x - Math.sin(k.h) * 0.9, 0.8, k.z - Math.cos(k.h) * 0.9, 1, 0.55);
      k.lx = k.x;
      k.lz = k.z;
    }
  }
  if (!FX) return;
  for (const kind of ['spark', 'puff', 'bit', 'glow', 'mark'])
    for (const p of FX[kind]) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.o.visible = false;
        continue;
      }
      const q = p.life / p.max;
      if (kind === 'mark') {
        p.o.material.opacity = Math.min(0.42, q * 1.2);
        continue;
      }
      if (kind === 'glow') {
        p.o.scale.setScalar((p.size || 1) * (1 + (1 - q) * 2.4));
        p.o.material.opacity = q;
        continue;
      }
      if (kind !== 'puff') p.v.y -= 22 * dt;
      else {
        p.v.x *= 1 - 1.8 * dt;
        p.v.z *= 1 - 1.8 * dt;
      }
      p.o.position.addScaledVector(p.v, dt);
      if (p.o.position.y < p.floor) {
        p.o.position.y = p.floor;
        p.v.y *= -0.35;
        p.v.x *= 0.7;
        p.v.z *= 0.7;
      }
      if (kind === 'spark') {
        p.o.lookAt(p.o.position.x + p.v.x, p.o.position.y + p.v.y, p.o.position.z + p.v.z);
        // a hot spark fades fast right at the end rather than popping off
        p.o.material.opacity = Math.min(1, q * 2.4);
      } else if (kind === 'puff') {
        p.o.scale.setScalar(p.size * (0.7 + (1 - q) * 2));
        p.o.position.y = Math.max(p.o.position.y, p.floor + p.o.scale.x * 0.45);
        const gap = cam.position.distanceTo ? cam.position.distanceTo(p.o.position) : 20;
        p.o.material.opacity = 0.5 * Math.min(1, (1 - q) * 7) * q * Math.max(0, Math.min(1, (gap - 3) / 4));
        p.o.material.rotation += p.spin * dt;
      } else {
        p.o.rotation.x += 13 * dt;
        p.o.rotation.y += 9 * dt;
      }
    }
}
let flashTimer = 0;
function flash() {
  const e = $('hit');
  if (!e || !e.style) return;
  e.style.opacity = 1;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (e.style.opacity = 0), 140);
}
// a knock shoves a kart sideways as well as slowing it
function knock(k, nx, nz_, power) {
  if (k === me) {
    k.kx = (k.kx || 0) + nx * power;
    k.kz = (k.kz || 0) + nz_ * power;
  } else k.slide = (k.slide || 0) + (nx * -T[k.i].z + nz_ * T[k.i].x) * power;
}
// the chase camera stays on the track side of the barrier
function camKeep(k) {
  let best = 1e9,
    bi = k.i;
  for (let d = -20; d <= 12; d++) {
    const i = mod(k.i + d),
      q = (P[i].x - cam.position.x) ** 2 + (P[i].z - cam.position.z) ** 2;
    if (q < best) {
      best = q;
      bi = i;
    }
  }
  const off = (cam.position.x - P[bi].x) * -T[bi].z + (cam.position.z - P[bi].z) * T[bi].x,
    side = off < 0 ? -1 : 1,
    over = Math.abs(off) - (wallOf(bi, side) - 0.9);
  if (over > 0) {
    cam.position.x += T[bi].z * side * over;
    cam.position.z -= T[bi].x * side * over;
  }
}

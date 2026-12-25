// GoKarto: Spectators and signs
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clear_ = (p, r) => !P.some(q => Math.hypot(q.x - p.x, q.z - p.z) < r),
  free = (p, r = 20) => !used.some(u => Math.hypot(u.x - p.x, u.z - p.z) < r);
function many(geo, list, material) {
  if (!list.length) return;
  const m = new THREE.InstancedMesh(geo, material || new THREE.MeshLambertMaterial(), list.length),
    o = new THREE.Object3D();
  list.forEach(([p, c, ry = 0, s = 1], i) => {
    o.position.copy(p);
    o.rotation.y = ry;
    o.scale.setScalar(s);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, new THREE.Color(c));
  });
  m.frustumCulled = false;
  world.add(m);
  return m;
}
// spectators with legs, shoulders, arms, hair and faces, drawn in bulk
function people(list) {
  const g = new THREE.Group();
  world.add(g);
  if (!list.length) return g;
  const seg = (a, b, r1, r2) => {
      const A = new V(...a),
        d = new V(...b).sub(A),
        c = new THREE.CylinderGeometry(r2, r1, d.length(), 6, 1, true);
      c.applyMatrix4(
        new THREE.Matrix4().makeRotationFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
        )
      );
      A.addScaledVector(d, 0.5);
      return [c, 0xffffff, A.x, A.y, A.z];
    },
    orb = (r, x, y, z, sy = 1, sz = 1) => {
      const c = new THREE.SphereGeometry(r, 10, 8);
      c.scale(1, sy, sz);
      return [c, 0xffffff, x, y, z];
    },
    both = fn => [-1, 1].flatMap(fn),
    geo = L => bake(L).geometry;
  const torso = new THREE.CylinderGeometry(0.29, 0.2, 0.68, 10);
  torso.scale(1, 1, 0.6);
  const legs = geo(
      both(q => [
        seg([q * 0.12, 0.98, 0], [q * 0.15, 0.52, 0.02], 0.13, 0.095),
        seg([q * 0.15, 0.52, 0.02], [q * 0.16, 0.07, 0], 0.095, 0.07),
        [bx(0.15, 0.09, 0.3), 0xffffff, q * 0.16, 0.05, 0.07]
      ])
    ),
    chest = geo([[torso, 0xffffff, 0, 1.3, 0], orb(0.29, 0, 1.62, 0, 0.45, 0.6)]),
    head = geo([
      seg([0, 1.68, 0], [0, 1.83, 0], 0.08, 0.07),
      orb(0.165, 0, 1.95, 0, 1.18, 1.02),
      [bx(0.05, 0.06, 0.06), 0xffffff, 0, 1.93, 0.17]
    ]),
    hairG = new THREE.SphereGeometry(0.183, 12, 7, 0, Math.PI * 2, 0, 1.5),
    eyes = geo(both(q => [[bx(0.035, 0.028, 0.02), 0xffffff, q * 0.06, 1.975, 0.165]]));
  hairG.scale(1, 1.12, 1.05);
  hairG.rotateX(-0.42);
  hairG.translate(0, 1.975, -0.012);
  const sleeves = [
      both(q => [seg([q * 0.29, 1.6, 0], [q * 0.39, 1.27, 0], 0.095, 0.07)]),
      both(q => [seg([q * 0.29, 1.6, 0], [q * 0.52, 1.83, 0], 0.095, 0.07)])
    ].map(geo),
    bare = [
      both(q => [
        seg([q * 0.39, 1.27, 0], [q * 0.4, 0.95, 0.08], 0.062, 0.045),
        orb(0.06, q * 0.4, 0.9, 0.09, 1.2)
      ]),
      both(q => [
        seg([q * 0.52, 1.83, 0], [q * 0.5, 2.2, 0.05], 0.062, 0.045),
        orb(0.065, q * 0.5, 2.27, 0.06, 1.25)
      ])
    ].map(geo);
  const PANTS = ['#26324a', '#3a3a42', '#5a4632', '#1c1c22', '#3d5a80', '#8a8272'],
    HAIR = ['#1c1410', '#3a2416', '#111111', '#8a5a2a', '#b9b3ab'],
    SKIN = ['#f1c7a5', '#c68a63', '#a56b45', '#7b4a30', '#dca880'];
  const men = list.map(([p, shirt, skin, ry = 0], i) => {
    const h = (i * 7919 + ((p.x * 13) | 0) + ((p.z * 31) | 0)) >>> 0;
    return {
      p: p.clone().setY(Math.max(0, p.y - 0.8)),
      ry,
      s: 1 + ((h % 9) - 4) * 0.018,
      shirt,
      skin: SKIN[h % 5],
      pants: PANTS[(h >> 3) % 6],
      hair: HAIR[(h >> 5) % 5],
      up: h % 10 < 3 ? 1 : 0
    };
  });
  const put = (ge, l, key) => {
    const m = many(
      ge,
      l.map(a => [a.p, key ? a[key] : '#241a18', a.ry, a.s])
    );
    if (m) g.add(m);
  };
  put(legs, men, 'pants');
  put(chest, men, 'shirt');
  put(head, men, 'skin');
  put(hairG, men, 'hair');
  put(eyes, men);
  for (const u of [0, 1]) {
    const l = men.filter(a => a.up === u);
    put(sleeves[u], l, 'shirt');
    put(bare[u], l, 'skin');
  }
  return g;
}
function group(i, o) {
  const g = new THREE.Group();
  g.position.copy(at(i, o));
  g.rotation.y = Math.atan2(T[mod(i)].x, T[mod(i)].z);
  world.add(g);
  return g;
}
function sign(text, bg, w, h, parent, x, y, z, ry) {
  const mt = basic(0xffffff, {
    map: canvasTex(512, 96, d => {
      const brand = SPONSORS.flat().find(b => b.name === text),
        main = PARTNERS.find(b => b.name === text),
        team = TEAMS.findIndex(t => t[0] === text);
      if (main) {
        partner(d, 0, 0, 512, 96, main);
        return;
      }
      if (brand) {
        sticker(d, 0, 0, 512, 96, brand);
        return;
      }
      d.fillStyle = bg;
      d.fillRect(0, 0, 512, 96);
      d.fillStyle = '#fff';
      d.font = 'bold 62px sans-serif';
      d.textAlign = 'center';
      if (team < 0) d.fillText(text, 256, 70, 490);
      else {
        logo(d, team, 6, 4, 88);
        d.fillText(text, 300, 70, 400);
      }
    })
  });
  for (const r of [ry, ry + Math.PI]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt);
    m.position.set(x, y, z);
    m.rotation.y = r;
    parent.add(m);
  }
}
const hex = n => parseInt(TEAMS[n % 10][1] === '111111' ? '39ff14' : TEAMS[n % 10][1], 16),
  FANS = ['#e8412f', '#2454d6', '#f2b705', '#ffffff', '#3fae6a', '#ff5fa8', '#111111'];

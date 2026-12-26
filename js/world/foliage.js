// GoKarto: Shared multi-species foliage library (circuit-surroundings revamp)
// Every species is baked once into a single vertex-coloured mesh (via bake(), from
// js/karts/models.js) and then scattered with many() (from js/world/crowd.js), so an
// entire forest of one species is still one InstancedMesh / one draw call.
// plantFoliage(kind, list) is the only thing circuit code needs to call:
//   list is an array of [THREE.Vector3 position, rotationY, scale] triples.
const FOLIAGE_TRUNK = 0x6b4a30,
  FOLIAGE_TRUNK_PALE = 0x9c8468,
  FOLIAGE_TRUNK_GREY = 0x8a8578;
// a few short rod() segments laid end to end, each nudged sideways, for a leaning or curved trunk
function bentTrunk(h, r0, r1, bend, col) {
  const segs = 4,
    out = [];
  let x = 0,
    y = 0;
  for (let i = 0; i < segs; i++) {
    const y1 = y + h / segs,
      x1 = x + bend * ((i + 1) / segs) ** 1.4,
      r = r0 + (r1 - r0) * (i / segs);
    out.push(rod([x, y, 0], [x1, y1, 0], r, col));
    x = x1;
    y = y1;
  }
  return { parts: out, top: [x, y, 0] };
}
// one flat drooping frond: a thin tapered blade, bent down at the tip
function frond(len, droop, ry, col, width = 0.4) {
  const g = new THREE.CylinderGeometry(0.02, width * 0.5, len, 5, 3, true);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / len,
      bend = droop * t * t;
    p.setZ(i, p.getZ(i) - bend);
    p.setY(i, p.getY(i) - bend * 0.3);
  }
  g.computeVertexNormals();
  g.rotateX(-Math.PI / 2 + 0.55);
  g.rotateY(ry);
  return [g, col, 0, 0, 0];
}
function palmCrown(n, len, droop, col, baseY) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(frond(len, droop, (i / n) * Math.PI * 2, col, len * 0.1));
  return out.map(([g, c]) => {
    g.translate(0, baseY, 0);
    return [g, c, 0, 0, 0];
  });
}
function bakeDatePalm() {
  const { parts, top } = bentTrunk(6.5, 0.26, 0.17, 0.9, FOLIAGE_TRUNK_PALE),
    crown = palmCrown(7, 3.2, 1.6, 0x5a8a3f, 0).map(([g, c]) => {
      g.translate(...top);
      return [g, c, 0, 0, 0];
    });
  return bake([...parts, ...crown]);
}
function bakeCoconutPalm() {
  const { parts, top } = bentTrunk(8.5, 0.24, 0.14, 0.5, FOLIAGE_TRUNK_PALE),
    crown = palmCrown(8, 4.2, 2.3, 0x3f7a3a, 0).map(([g, c]) => {
      g.translate(...top);
      return [g, c, 0, 0, 0];
    });
  return bake([...parts, ...crown]);
}
function bakeCypress() {
  // 5 slightly-tapering cone tiers stacked tight, giving the tall narrow flame silhouette
  const parts = [rod([0, 0, 0], [0, 0.6, 0], 0.16, FOLIAGE_TRUNK)];
  let y = 0.4,
    r = 1.05;
  for (let i = 0; i < 5; i++) {
    const h = 1.9 - i * 0.12,
      g = new THREE.ConeGeometry(r, h, 8);
    parts.push([g, 0x335c3f, 0, y + h / 2, 0]);
    y += h * 0.72;
    r *= 0.74;
  }
  return bake(parts);
}
function bakeUmbrellaPine() {
  const parts = [rod([0, 0, 0], [0.3, 6.2, 0], 0.22, FOLIAGE_TRUNK)],
    disc = new THREE.ConeGeometry(2.6, 1.1, 10, 1, true);
  disc.scale(1, 0.5, 1);
  parts.push([disc, 0x4a6b3a, 0.3, 6.6, 0]);
  const under = new THREE.ConeGeometry(2.3, 0.7, 10);
  under.rotateX(Math.PI);
  parts.push([under, 0x3c5a30, 0.3, 6.35, 0]);
  return bake(parts);
}
function bakeBroadleaf() {
  const parts = [
    rod([0, 0, 0], [0, 2.4, 0], 0.22, FOLIAGE_TRUNK),
    rod([0, 2.1, 0], [-1.1, 3.6, 0.3], 0.13, FOLIAGE_TRUNK),
    rod([0, 2.1, 0], [1.2, 3.3, -0.4], 0.13, FOLIAGE_TRUNK),
    rod([0, 2.3, 0], [0.1, 3.8, 1.1], 0.11, FOLIAGE_TRUNK)
  ];
  const lobes = [
    [1.55, -1.2, 4.3, 0.2],
    [1.7, 0.9, 4.0, -0.5],
    [1.4, 0.1, 5.0, 0.9],
    [1.3, -0.3, 3.5, -1.0]
  ];
  for (const [r, x, y, z] of lobes) {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1, 0.82, 1);
    parts.push([g, 0x5a7a3f, x, y, z]);
  }
  return bake(parts);
}
function bakeAlpine() {
  const parts = [rod([0, 0, 0], [0, 0.5, 0], 0.18, FOLIAGE_TRUNK)];
  let y = 0.3,
    r = 1.2;
  for (let i = 0; i < 4; i++) {
    const h = 1.7 - i * 0.14,
      g = new THREE.ConeGeometry(r, h, 7);
    // nudge alternate verts in/out for a jagged (not perfectly smooth) silhouette
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) if (v % 2 === 0) p.setXYZ(v, p.getX(v) * 1.12, p.getY(v), p.getZ(v) * 1.12);
    g.computeVertexNormals();
    parts.push([g, i % 2 ? 0x24402c : 0x2c4a34, 0, y + h / 2, 0]);
    y += h * 0.62;
    r *= 0.72;
  }
  return bake(parts);
}
function bakeSakura() {
  const parts = [
    rod([0, 0, 0], [0.3, 1.1, 0.1], 0.19, 0x4a3a2e),
    rod([0.3, 1.0, 0.1], [-0.4, 2.0, -0.2], 0.12, 0x4a3a2e),
    rod([0.3, 1.0, 0.1], [0.9, 2.1, 0.3], 0.11, 0x4a3a2e)
  ];
  const clusters = [
    [1.1, -0.3, 2.5, -0.1, 0xf7c6d9],
    [1.0, 0.7, 2.7, 0.3, 0xffe6ef],
    [0.9, 0.2, 3.1, -0.4, 0xf7c6d9],
    [0.75, -0.1, 2.1, 0.5, 0xffffff]
  ];
  for (const [r, x, y, z, c] of clusters) {
    const g = new THREE.SphereGeometry(r, 9, 7);
    g.scale(1, 0.78, 1);
    parts.push([g, c, x, y, z]);
  }
  return bake(parts);
}
function bakeOlive() {
  const { parts, top } = bentTrunk(1.6, 0.2, 0.13, 0.7, 0x8a7355);
  const clusters = [
    [0.8, 0, 0, 0x9caf7a],
    [0.65, 0.6, 0.3, 0xa8bb86],
    [0.6, -0.5, -0.2, 0x8ea36c]
  ];
  for (const [r, dx, dz, c] of clusters) {
    const g = new THREE.SphereGeometry(r, 8, 6);
    g.scale(1, 0.7, 1);
    parts.push([g, c, top[0] + dx, top[1], top[2] + dz]);
  }
  return bake(parts);
}
function bakeSupertree() {
  // a flared lattice trunk (tapering cone, open frame look via thin ribs) and a glowing-rim disc canopy
  const parts = [],
    trunk = new THREE.CylinderGeometry(1.6, 0.35, 11, 10, 1, true);
  parts.push([trunk, 0x3a3f4a, 0, 5.5, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2,
      rib = rod([Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(a) * 1.55, 10.8, Math.sin(a) * 1.55], 0.07, 0x4a4f5a);
    parts.push(rib);
  }
  const disc = new THREE.CylinderGeometry(2.1, 2.3, 0.6, 12);
  parts.push([disc, 0x2a2f3a, 0, 11.3, 0]);
  const rim = new THREE.TorusGeometry(2.2, 0.14, 6, 16);
  rim.rotateX(Math.PI / 2);
  parts.push([rim, 0x4ee6ff, 0, 11.3, 0]);
  return bake(parts);
}
function bakeDuneGrass() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + (i % 2) * 0.3,
      len = 0.5 + (i % 3) * 0.15,
      g = new THREE.ConeGeometry(0.035, len, 3);
    g.translate(0, len / 2, 0);
    g.rotateZ(0.3);
    g.rotateY(a);
    parts.push([g, i % 2 ? 0xc9a35a : 0xd9b96a, Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1]);
  }
  return bake(parts);
}
const FOLIAGE = {};
function foliageReady() {
  if (FOLIAGE.ready) return;
  FOLIAGE.ready = true;
  Object.assign(FOLIAGE, {
    palm_date: bakeDatePalm(),
    palm_coconut: bakeCoconutPalm(),
    cypress: bakeCypress(),
    pine_umbrella: bakeUmbrellaPine(),
    broadleaf: bakeBroadleaf(),
    alpine: bakeAlpine(),
    sakura: bakeSakura(),
    olive: bakeOlive(),
    supertree: bakeSupertree(),
    dune_grass: bakeDuneGrass()
  });
}
// list: array of [THREE.Vector3 pos, rotationY, scale]; each kind becomes one InstancedMesh
function plantFoliage(kind, list) {
  foliageReady();
  const k = FOLIAGE[kind];
  if (!k || !list.length) return;
  return many(
    k.geometry,
    list.map(([p, ry = 0, s = 1]) => [p, 0xffffff, ry, s]),
    paint
  );
}

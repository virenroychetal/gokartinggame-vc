// GoKarto: Shared architectural-style building library (circuit-surroundings revamp)
// Same pattern as foliage.js: each style/variant is baked once via bake() into a single
// vertex-coloured mesh, then scattered with many() so a whole district is one draw call.
// plantBuildings(kind, list) is the only entry point circuits need.
function gableRoof(w, d, h, pitch, col) {
  // two angled slabs meeting at a ridge, running along the d (depth) axis
  const slabW = Math.hypot(w / 2, pitch) ,
    ang = Math.atan2(pitch, w / 2),
    L = new THREE.BoxGeometry(slabW, 0.12, d + 0.3),
    R = L.clone();
  L.rotateZ(ang);
  R.rotateZ(-ang);
  return [
    [L, col, -slabW / 4, h + pitch / 2, 0],
    [R, col, slabW / 4, h + pitch / 2, 0]
  ];
}
function windowBand(w, h, y, col, rows = 2, cols = 4) {
  const out = [],
    gw = (w * 0.82) / cols,
    gh = (h * 0.5) / rows;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = -w * 0.41 + gw * (c + 0.5),
        yy = y + gh * (r + 0.5);
      out.push([new THREE.BoxGeometry(gw * 0.7, gh * 0.62, 0.05), col, x, yy, 0]);
    }
  return out;
}
// --- 1. Mediterranean / Spanish stucco: terracotta hip roof, ochre walls, arched doorway ---
function bakeMediterranean(big) {
  const w = big ? 7 : 4.4,
    d = big ? 6 : 3.6,
    h = big ? 5.5 : 3.6,
    parts = [[bx(w, h, d), 0xe4c08a, 0, h / 2, 0]];
  // hipped roof: a low wide box capped with a shallow pyramid-ish cone (approx with scaled box)
  parts.push([bx(w + 0.6, 0.3, d + 0.6), 0xb5603a, 0, h + 0.15, 0]);
  const roofCone = new THREE.ConeGeometry(Math.hypot(w, d) * 0.42, h * 0.3, 4);
  roofCone.rotateY(Math.PI / 4);
  parts.push([roofCone, 0x9c4f32, 0, h + 0.3 + h * 0.15, 0]);
  for (let i = 0; i < (big ? 3 : 2); i++) parts.push([bx(0.8, 1.2, 0.08), 0x5a3a28, -w / 2 + 1 + i * (w - 2) / Math.max(1, (big ? 3 : 2) - 1), 0.8, d / 2 + 0.04]);
  parts.push(...windowBand(w, h, h * 0.45, 0x3a4a52, 1, big ? 3 : 2).map(([g, c, x, y]) => [g, c, x, y, d / 2 + 0.04]));
  return bake(parts);
}
// --- 2. Southeast Asian shophouse: narrow multi-storey, flat roof, cornice, shutter bands ---
function bakeShophouse(big) {
  const w = 4.2,
    d = 4.0,
    floors = big ? 4 : 3,
    h = floors * 2.6,
    wall = [0xd9a86c, 0x8fb3a8, 0xd98e8e, 0xdccf8a][big ? 1 : 2],
    parts = [[bx(w, h, d), wall, 0, h / 2, 0], [bx(w + 0.4, 0.25, d + 0.4), 0x3a3a3a, 0, h + 0.12, 0]];
  for (let f = 0; f < floors; f++) {
    const y = f * 2.6 + 1.3;
    parts.push([bx(w * 0.9, 0.08, 0.5), 0x6a4a32, 0, y - 1.1, d / 2 + 0.2]);
    for (let c = 0; c < 3; c++) parts.push([bx(0.7, 1.3, 0.06), 0x2e3a3f, -w / 2 + 0.9 + c * 1.2, y, d / 2 + 0.04]);
  }
  return bake(parts);
}
// --- 3. Alpine chalet: steep gabled roof, timber trim, stone base ---
function bakeChalet(big) {
  const w = big ? 7.5 : 5.2,
    d = big ? 6.5 : 4.6,
    h = big ? 4.2 : 3.2,
    parts = [
      [bx(w, 1.1, d), 0x8d8578, 0, 0.55, 0],
      [bx(w - 0.3, h - 1.1, d - 0.3), 0xa9774a, 0, 1.1 + (h - 1.1) / 2, 0],
      ...gableRoof(w + 1.2, d + 0.6, h, 2.4, 0x5a3426)
    ];
  for (let c = 0; c < 2; c++) parts.push([bx(0.14, h - 1.1, 0.14), 0x4a3324, -w / 2 + 0.3 + c * (w - 0.6), 1.1 + (h - 1.1) / 2, d / 2]);
  parts.push([bx(w * 0.4, 1.0, 0.06), 0x3a4a52, 0, h * 0.55, d / 2 + 0.04]);
  return bake(parts);
}
// --- 4. Gulf desert tower: modern sandstone/glass tower with sun-shade fins ---
function bakeDesertTower(big) {
  const w = big ? 5.5 : 3.6,
    d = big ? 5.5 : 3.6,
    h = big ? 16 : 9,
    parts = [[bx(w, h, d), 0xcdb48a, 0, h / 2, 0], [bx(w * 0.92, h * 0.98, d * 0.92), 0x5a7a86, 0, h / 2, 0]];
  const fins = big ? 6 : 4;
  for (let i = 0; i < fins; i++) parts.push([bx(0.1, h * 0.96, d + 0.3), 0xb59b6e, -w / 2 + ((i + 0.5) * w) / fins, h / 2, 0]);
  parts.push([bx(w * 1.05, 0.4, d * 1.05), 0x8a7050, 0, h + 0.2, 0]);
  return bake(parts);
}
// --- 5. Harbour townhouse: tall narrow gabled facade (Monaco/Netherlands style) ---
function bakeTownhouse(big) {
  const w = 3.6,
    d = 5.5,
    floors = big ? 5 : 4,
    h = floors * 2.3,
    wall = [0xd8cdb8, 0xc99a7a, 0xb7c2cc, 0xd1b3a0][big ? 3 : 0],
    parts = [[bx(w, h, d), wall, 0, h / 2, 0]];
  parts.push(...gableRoof(w + 0.5, d + 0.3, h, 2.0, 0x3a3a3c));
  for (let f = 0; f < floors; f++) {
    const y = f * 2.3 + 1.6;
    parts.push([bx(1.1, 1.4, 0.06), 0x2a3338, 0, y, d / 2 + 0.03]);
  }
  parts.push([bx(1.3, 2.0, 0.08), 0x4a342a, 0, 1.0, d / 2 + 0.04]);
  return bake(parts);
}
// --- 6. Paddock hangar: flat-roofed modern garage block, for pit/paddock backdrops ---
function bakeHangar(big) {
  const w = big ? 14 : 9,
    d = big ? 8 : 6,
    h = big ? 5.5 : 4.2,
    parts = [[bx(w, h, d), 0xdfe3e6, 0, h / 2, 0], [bx(w + 0.4, 0.3, d + 0.4), 0x2a2e33, 0, h + 0.15, 0]];
  const bays = big ? 4 : 3;
  for (let i = 0; i < bays; i++) parts.push([bx((w / bays) * 0.78, h * 0.72, 0.1), 0x4a4e52, -w / 2 + ((i + 0.5) * w) / bays, h * 0.36, d / 2 + 0.05]);
  parts.push([bx(w * 0.94, 0.5, 0.1), 0xd62828, -w * 0.02, h * 0.74, d / 2 + 0.06]);
  return bake(parts);
}
// --- motorsport furniture: marshal post (raised booth) and a simple sponsor gantry leg-pair ---
function bakeMarshalPost() {
  return bake([
    rod([0, 0, 0], [0, 2.2, 0], 0.09, 0x8a8a8a),
    rod([0, 0, 0.9], [0, 2.2, 0.9], 0.09, 0x8a8a8a),
    rod([0, 0, -0.9], [0, 2.2, -0.9], 0.09, 0x8a8a8a),
    [bx(1.4, 1.5, 2.0), 0xe8e8e8, 0, 2.95, 0],
    [bx(1.5, 0.08, 2.1), 0xffcf40, 0, 3.72, 0]
  ]);
}
function bakeSponsorGantry() {
  return bake([
    rod([-4, 0, 0], [-4, 4.2, 0], 0.14, 0x6b6f73),
    rod([4, 0, 0], [4, 4.2, 0], 0.14, 0x6b6f73),
    [bx(8.6, 1.1, 0.25), 0x1a3a6b, 0, 4.2, 0]
  ]);
}
const BUILDINGS = {};
function buildingsReady() {
  if (BUILDINGS.ready) return;
  BUILDINGS.ready = true;
  Object.assign(BUILDINGS, {
    mediterranean: bakeMediterranean(false),
    mediterranean_big: bakeMediterranean(true),
    shophouse: bakeShophouse(false),
    shophouse_big: bakeShophouse(true),
    chalet: bakeChalet(false),
    chalet_big: bakeChalet(true),
    desert_tower: bakeDesertTower(false),
    desert_tower_big: bakeDesertTower(true),
    townhouse: bakeTownhouse(false),
    townhouse_big: bakeTownhouse(true),
    hangar: bakeHangar(false),
    hangar_big: bakeHangar(true),
    marshal_post: bakeMarshalPost(),
    sponsor_gantry: bakeSponsorGantry()
  });
}
// list: array of [THREE.Vector3 pos, rotationY, scale]
function plantBuildings(kind, list) {
  buildingsReady();
  const k = BUILDINGS[kind];
  if (!k || !list.length) return;
  return many(
    k.geometry,
    list.map(([p, ry = 0, s = 1]) => [p, 0xffffff, ry, s]),
    paint
  );
}

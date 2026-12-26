// GoKarto: Shared grandstand / barrier / trackside-prop library (circuit-surroundings revamp)
// Same bake()+many() pattern as foliage.js and buildings.js. Exposes both ready-to-plant
// baked kinds (STRUCTURES / plantStructures) AND the lower-level part-builders (seatingBank,
// roofFlat/roofArch/roofGable/roofTiered/roofTensile) so later per-venue code can assemble
// a grandstand in its own palette rather than being stuck with one fixed colour set.
function shade(hex, f) {
  const r = Math.min(255, ((hex >> 16) & 0xff) * f) | 0,
    g = Math.min(255, ((hex >> 8) & 0xff) * f) | 0,
    b = Math.min(255, (hex & 0xff) * f) | 0;
  return (r << 16) | (g << 8) | b;
}
function seatingBank(rows, w, d, concrete, seat, big) {
  const parts = [[bx(w + 0.6, 0.6, d + 1.2), concrete, 0, 0.3, 0]],
    seatDark = shade(seat, 0.72),
    rowH = big ? 0.55 : 0.46,
    rowD = d / rows;
  for (let r = 0; r < rows; r++) {
    const y = 0.6 + rowH * (r + 0.5),
      z = -d / 2 + rowD * (r + 0.5);
    parts.push([bx(w, rowH, rowD * 0.92), r % 2 ? seat : seatDark, 0, y, z]);
  }
  // end support walls
  const topY = 0.6 + rowH * rows;
  parts.push([bx(0.4, topY, d), concrete, -w / 2 - 0.1, topY / 2, 0], [bx(0.4, topY, d), concrete, w / 2 + 0.1, topY / 2, 0]);
  return { parts, topY, backZ: d / 2 };
}
function roofFlat(w, d, y, colA, colB) {
  return [
    [bx(w, 0.2, d), colA, 0, y, 0],
    [bx(w, 0.08, 0.3), colB, 0, y - 0.3, d / 2],
    rod([-w / 2 + 0.3, 0, -d / 2 + 0.3], [-w / 2 + 0.3, y, -d / 2 + 0.3], 0.1, 0x6b6f73),
    rod([w / 2 - 0.3, 0, -d / 2 + 0.3], [w / 2 - 0.3, y, -d / 2 + 0.3], 0.1, 0x6b6f73)
  ];
}
function roofArch(w, d, y, colA, colB) {
  // a barrel-vault truss: two parallel arched beams (front/back) tied together by cross struts,
  // built entirely from rod() segments so the curve is always a clean, predictable arc
  const segs = 8,
    r = w * 0.56,
    rise = r * 0.82,
    a0 = Math.PI * 0.14,
    aSpan = Math.PI * 0.72,
    base = Math.sin(a0) * rise,
    pt = t => {
      const ang = a0 + t * aSpan;
      return [Math.cos(ang) * r, y + Math.sin(ang) * rise - base, 0];
    },
    parts = [];
  for (let i = 0; i < segs; i++) {
    const p0 = pt(i / segs),
      p1 = pt((i + 1) / segs);
    parts.push(rod([p0[0], p0[1], -d / 2], [p1[0], p1[1], -d / 2], 0.1, colA));
    parts.push(rod([p0[0], p0[1], d / 2], [p1[0], p1[1], d / 2], 0.1, colA));
  }
  for (let i = 0; i <= segs; i += 2) {
    const p = pt(i / segs);
    parts.push(rod([p[0], p[1], -d / 2], [p[0], p[1], d / 2], 0.07, colB));
  }
  return parts;
}
function roofGable(w, d, y, colA, colB) {
  return gableRoof(w, d, y, w * 0.28, colA).concat([[bx(w * 0.9, 0.1, 0.2), colB, 0, y - 0.1, d / 2]]);
}
function roofTiered(w, d, y, colA, colB) {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const yy = y + i * 0.9,
      ww = w * (1 - i * 0.16);
    parts.push([bx(ww, 0.16, d * 0.94), i % 2 ? colA : colB, 0, yy, -d * 0.03 * i]);
  }
  return parts;
}
function roofTensile(w, d, y, colA, colB) {
  const parts = [],
    peaks = 3;
  for (let i = 0; i < peaks; i++) {
    const cx = -w / 2 + (w / peaks) * (i + 0.5),
      cone = new THREE.ConeGeometry((w / peaks) * 0.72, 1.1, 4, 1, true);
    cone.rotateY(Math.PI / 4);
    parts.push([cone, i % 2 ? colA : colB, cx, y + 0.55, 0]);
    parts.push(rod([cx, 0, -d / 2], [cx, y, 0], 0.08, 0x6b6f73));
  }
  return parts;
}
const ROOFS = { flat: roofFlat, arch: roofArch, gable: roofGable, tiered: roofTiered, tensile: roofTensile };
function bakeGrandstand(profile, big, concrete, seat, colA, colB) {
  const w = big ? 13 : 8,
    d = big ? 7 : 4.5,
    rows = big ? 9 : 6,
    { parts, topY, backZ } = seatingBank(rows, w, d, concrete, seat, big),
    roof = ROOFS[profile](w + (profile === 'arch' ? 0 : 0.8), d + 1.0, topY + 0.5, colA, colB).map(([g, c, x = 0, y = 0, z = 0]) => [g, c, x, y, z]);
  return bake([...parts, ...roof]);
}
// --- barrier runs: one repeating unit, instanced along the trackside with many() ---
function bakeBarrierTyre() {
  const parts = [];
  for (let i = 0; i < 4; i++) parts.push([new THREE.TorusGeometry(0.38, 0.17, 6, 10), i % 2 ? 0x1c1c1c : 0x262626, i * 0.62, 0.38, 0]);
  return bake(parts);
}
function bakeBarrierArmco() {
  return bake([
    [bx(3.2, 0.5, 0.06), 0xc7cdd1, 0, 0.7, 0],
    [bx(3.2, 0.5, 0.06), 0xa9b0b5, 0, 0.42, 0.02],
    rod([-1.4, 0, 0], [-1.4, 0.65, 0], 0.07, 0x5a5f63),
    rod([1.4, 0, 0], [1.4, 0.65, 0], 0.07, 0x5a5f63)
  ]);
}
function bakeBarrierConcrete() {
  const g = new THREE.BoxGeometry(3.0, 0.9, 0.5);
  return bake([[g, 0xcfcfc8, 0, 0.45, 0], [bx(3.0, 0.08, 0.5), 0xe8903a, 0, 0.92, 0]]);
}
function bakeCatchFence() {
  const parts = [rod([-1.5, 0, 0], [-1.5, 3.2, 0], 0.07, 0x5a5f63), rod([1.5, 0, 0], [1.5, 3.2, 0], 0.07, 0x5a5f63)],
    mesh = new THREE.BoxGeometry(3.0, 2.6, 0.03);
  parts.push([mesh, 0x9aa0a3, 0, 1.9, 0]);
  return bake(parts);
}
function bakeAdHoarding() {
  return bake([
    rod([-1.8, 0, 0], [-1.8, 1.5, 0], 0.07, 0x3a3f43),
    rod([1.8, 0, 0], [1.8, 1.5, 0], 0.07, 0x3a3f43),
    [bx(4.0, 1.0, 0.06), 0x1a3a6b, 0, 1.55, 0]
  ]);
}
function bakeTyreStackCorner() {
  const parts = [];
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 3 - layer; i++) parts.push([new THREE.TorusGeometry(0.38, 0.17, 6, 10), 0x1f1f1f, i * 0.8 + layer * 0.4, 0.38 + layer * 0.76, 0]);
  return bake(parts);
}
const STRUCTURES = {};
function structuresReady() {
  if (STRUCTURES.ready) return;
  STRUCTURES.ready = true;
  const cool = [0x9aa0a3, 0x7a828a, 0x2d4f8a, 0xc7cdd1],
    warm = [0xd8c9a8, 0xb79a6e, 0xaa3a2e, 0xe8d9b0];
  Object.assign(STRUCTURES, {
    stand_flat: bakeGrandstand('flat', false, ...cool),
    stand_flat_big: bakeGrandstand('flat', true, ...cool),
    stand_arch: bakeGrandstand('arch', false, ...cool),
    stand_arch_big: bakeGrandstand('arch', true, ...cool),
    stand_gable: bakeGrandstand('gable', false, ...warm),
    stand_gable_big: bakeGrandstand('gable', true, ...warm),
    stand_tiered: bakeGrandstand('tiered', false, ...cool),
    stand_tiered_big: bakeGrandstand('tiered', true, ...cool),
    stand_tensile: bakeGrandstand('tensile', false, ...warm),
    stand_tensile_big: bakeGrandstand('tensile', true, ...warm),
    barrier_tyre: bakeBarrierTyre(),
    barrier_armco: bakeBarrierArmco(),
    barrier_concrete: bakeBarrierConcrete(),
    catch_fence: bakeCatchFence(),
    ad_hoarding: bakeAdHoarding(),
    tyre_stack_corner: bakeTyreStackCorner()
  });
}
function plantStructures(kind, list) {
  structuresReady();
  const k = STRUCTURES[kind];
  if (!k || !list.length) return;
  return many(
    k.geometry,
    list.map(([p, ry = 0, s = 1]) => [p, 0xffffff, ry, s]),
    paint
  );
}

// GoKarto: Shared atmosphere helpers - water and venue mood lighting (circuit-surroundings revamp)
// Deliberately does NOT touch the existing SKIES/time-of-day system in scenery.js (morning/day/
// evening/night, with its own menu UI and saved setting) - that pipeline already works well and
// the user asked not to patch/replace things that already match the bar. This module only adds
// two genuinely new, optional pieces circuits can opt into: a nicer shimmering water surface, and
// six named per-venue "mood" accent lights (small coloured point lights for landmarks/buildings)
// that layer on top of the existing sun/hemi lighting rather than replacing it.
function shimmerWater(w, d, baseColour, x = 0, z = 0) {
  const seg = 24,
    geo = new THREE.PlaneGeometry(w, d, seg, Math.max(2, Math.round((seg * d) / w))),
    pos = geo.attributes.position,
    rest = Float32Array.from(pos.array),
    mat = new THREE.MeshPhongMaterial({ color: baseColour, shininess: 70, specular: 0x9fd8ff, transparent: true, opacity: 0.92 }),
    m = flat(geo, mat, x, 0.02, z);
  let t0 = 0;
  const wave = () => {
    t0 += 1 / 60;
    for (let i = 0; i < pos.count; i++) {
      const rx = rest[i * 3],
        ry = rest[i * 3 + 1];
      pos.setZ(i, Math.sin(rx * 0.25 + t0 * 1.1) * 0.05 + Math.cos(ry * 0.22 - t0 * 0.8) * 0.045);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  wave();
  anim.push(wave);
  return m;
}
// six named ambient moods: a small warm/cool accent point light plus a fog-tint hint a venue can
// use when lighting its own landmark or grandstand, without touching the global sun/hemi/fog
const MOODS = {
  clear: { colour: 0xfff4de, intensity: 0.5, dist: 22 },
  overcast: { colour: 0xcfd8e3, intensity: 0.32, dist: 18 },
  golden: { colour: 0xffb067, intensity: 0.55, dist: 24 },
  neon: { colour: 0x6ee7ff, intensity: 0.75, dist: 20 },
  misty: { colour: 0xb9c7cf, intensity: 0.3, dist: 16 },
  festival: { colour: 0xff6fae, intensity: 0.65, dist: 22 }
};
function moodLight(name, x, y, z, parent = world) {
  const cfg_ = MOODS[name] || MOODS.clear,
    l = new THREE.PointLight(cfg_.colour, cfg_.intensity, cfg_.dist);
  l.position.set(x, y, z);
  parent.add(l);
  return l;
}

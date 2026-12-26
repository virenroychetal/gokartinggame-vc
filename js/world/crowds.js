// GoKarto: Country-palette crowds and flags (circuit-surroundings revamp)
// Deliberately builds ON TOP of the existing people()/many()/cloth() systems in crowd.js and
// road.js rather than replacing them - those are already solid instanced-human and waving-cloth
// generators. This module just adds: (a) per-country shirt-colour palettes so a stand reads as
// "this nation's fans" rather than a generic recolour, and (b) a small, capped number of real
// waving flags (via the existing cloth() system) scattered through a crowd block.
const COUNTRY_PALETTES = {
  bahrain: ['#c8102e', '#c8102e', '#ffffff', '#c8102e', '#2b2b2b'],
  italy: ['#008c45', '#f4f5f0', '#cd212a', '#f4f5f0', '#2b2b2b'],
  monaco: ['#ce1126', '#ffffff', '#ce1126', '#2b2b2b', '#ce1126'],
  japan: ['#ffffff', '#bc002d', '#ffffff', '#2b2b2b', '#bc002d'],
  uae: ['#00732f', '#ffffff', '#000000', '#ce1126', '#ffffff'],
  india: ['#ff9933', '#ffffff', '#138808', '#1a2b5f', '#ffffff'],
  austria: ['#ed2939', '#ffffff', '#ed2939', '#2b2b2b', '#ffffff'],
  azerbaijan: ['#0092bc', '#ed2939', '#509e2f', '#ffffff', '#2b2b2b'],
  gb: ['#c8102e', '#00247d', '#ffffff', '#2b2b2b', '#c8102e'],
  belgium: ['#000000', '#fdda24', '#ef3340', '#2b2b2b', '#fdda24'],
  singapore: ['#ed2939', '#ffffff', '#ed2939', '#2b2b2b', '#ffffff'],
  vegas: ['#111111', '#d4af37', '#c8102e', '#ffffff', '#111111'],
  brazil: ['#009c3b', '#ffdf00', '#002776', '#ffffff', '#ffdf00'],
  netherlands: ['#ae1c28', '#ffffff', '#21468b', '#ff7f00', '#ffffff'],
  canada: ['#ff0000', '#ffffff', '#ff0000', '#2b2b2b', '#ffffff'],
  australia: ['#00008b', '#ffffff', '#ff0000', '#2b2b2b', '#ffffff'],
  usa_austin: ['#3c3b6e', '#b22234', '#ffffff', '#2b2b2b', '#b22234'],
  hungary: ['#ce2939', '#ffffff', '#477050', '#2b2b2b', '#ffffff'],
  malaysia: ['#010066', '#ffcc00', '#cc0001', '#ffffff', '#ffcc00'],
  turkey: ['#e30a17', '#ffffff', '#e30a17', '#2b2b2b', '#ffffff'],
  spain: ['#aa151b', '#f1bf00', '#aa151b', '#2b2b2b', '#f1bf00']
};
function countryPalette(venue) {
  return COUNTRY_PALETTES[venue] || FANS;
}
// n cheering fans scattered in a disc around (cx,cz), handed to the existing people() builder
// with shirt colours drawn from the venue's own palette instead of the generic FANS set
function crowdBlock(n, cx, cz, radius, venue, baseY = 0) {
  const pal = countryPalette(venue),
    list = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2,
      r = Math.sqrt(rnd()) * radius,
      p = new V(cx + Math.cos(a) * r, baseY, cz + Math.sin(a) * r);
    list.push([p, pal[i % pal.length], 0, rnd() * Math.PI * 2]);
  }
  return people(list);
}
// --- small flag-drawing presets keyed by the same venue names as COUNTRY_PALETTES ---
function stripesV(cols) {
  return d => {
    const w = 192 / cols.length;
    cols.forEach((c, i) => {
      d.fillStyle = c;
      d.fillRect(i * w, 0, w + 1, 128);
    });
  };
}
function stripesH(cols) {
  return d => {
    const h = 128 / cols.length;
    cols.forEach((c, i) => {
      d.fillStyle = c;
      d.fillRect(0, i * h, 192, h + 1);
    });
  };
}
const FLAG_DRAWS = {
  bahrain: d => {
    d.fillStyle = '#c8102e';
    d.fillRect(0, 0, 192, 128);
    d.fillStyle = '#fff';
    d.fillRect(0, 0, 60, 128);
  },
  italy: stripesV(['#008c45', '#f4f5f0', '#cd212a']),
  monaco: stripesH(['#ce1126', '#ffffff']),
  japan: d => {
    d.fillStyle = '#fff';
    d.fillRect(0, 0, 192, 128);
    d.fillStyle = '#bc002d';
    d.beginPath();
    d.arc(96, 64, 32, 0, Math.PI * 2);
    d.fill();
  },
  gb: stripesH(['#00247d', '#ffffff', '#c8102e']),
  belgium: stripesV(['#000000', '#fdda24', '#ef3340']),
  singapore: stripesH(['#ed2939', '#ffffff']),
  brazil: stripesH(['#009c3b', '#ffdf00', '#002776']),
  netherlands: stripesH(['#ae1c28', '#ffffff', '#21468b']),
  canada: stripesV(['#ff0000', '#ffffff', '#ff0000']),
  australia: stripesH(['#00008b', '#ffffff']),
  usa_austin: stripesH(['#b22234', '#ffffff', '#3c3b6e']),
  hungary: stripesH(['#ce2939', '#ffffff', '#477050']),
  malaysia: stripesH(['#cc0001', '#ffcc00']),
  turkey: d => {
    d.fillStyle = '#e30a17';
    d.fillRect(0, 0, 192, 128);
  },
  spain: stripesH(['#aa151b', '#f1bf00', '#aa151b'])
};
// a small, capped number of real waving flags (reuses road.js's cloth() system) scattered
// around a crowd block - kept low-count on purpose so the per-frame cloth animation never piles up
function crowdFlags(n, cx, cz, radius, venue, parent, baseY = 0.4) {
  const draw = FLAG_DRAWS[venue];
  if (!draw) return;
  const cap = Math.min(n, 6);
  for (let i = 0; i < cap; i++) {
    const a = rnd() * Math.PI * 2,
      r = Math.sqrt(rnd()) * radius,
      x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    cloth(draw, 0.5, 0.34, parent, x, baseY + 1.7 + rnd() * 0.3, z, rnd() * 10, 0.6);
  }
}

// GoKarto: 3D renderer, camera, lights and shared drawing helpers
const N = 800,
  VMAX = 60;
// rivals by level: corner and straight pace (share of the ideal line), pull, braking, and how hard they chase or wait
const LEVELS = [
  { pace: 0.86, top: 0.86, acc: 15, brake: 28, chase: 0, wait: 0.1, q: 1.14 },
  { pace: 0.972, top: 0.96, acc: 18, brake: 29, chase: 0.03, wait: 0.05, q: 1.065 },
  { pace: 1.012, top: 0.992, acc: 21, brake: 31, chase: 0.035, wait: 0.02, q: 1.03 },
  { pace: 1.022, top: 1.003, acc: 23, brake: 33, chase: 0.045, wait: 0.015, q: 1.014 }
];
const KMH = 5.6,
  level = () => LEVELS[cfg.ai] || LEVELS[1],
  tier = () => (cfg.ai < 1 ? 0 : cfg.ai < 2 ? 1 : 2);
let TR,
  W,
  M,
  P,
  T,
  K,
  SP,
  LEN,
  DS,
  LAPT,
  env = { time: 'evening', wet: false },
  grip = 1,
  world,
  worldKey = '',
  anim = [],
  stands = [],
  used = [],
  MX,
  MZ;
const mod = i => ((Math.floor(i) % N) + N) % N;
const at = (s, o, y = 0) => {
  const i = mod(s),
    j = (i + 1) % N,
    f = s - Math.floor(s),
    m = (a, b) => a + (b - a) * f;
  const x = m(P[i].x - T[i].z * o, P[j].x - T[j].z * o),
    z = m(P[i].z + T[i].x * o, P[j].z + T[j].x * o);
  return new V(x, (HT ? y + m(HT[i], HT[j]) : y) + (TER ? TER(x, z) : 0), z);
};

const R = new THREE.WebGLRenderer({ canvas: $('v'), antialias: true });
const sharpest = () =>
  Math.min(
    window.devicePixelRatio || 1,
    2,
    Math.max(1, Math.sqrt(2600000 / ((window.innerWidth || 844) * (window.innerHeight || 390))))
  );
R.setPixelRatio(sharpest());
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe8915a, 250, 950);
const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 1800);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8),
  sun = new THREE.DirectionalLight(0xffffff, 0.6),
  spot = new THREE.PointLight(0xfff0dd, 0, 26);
sun.position.set(-1, 1, 0.4);
spot.position.set(2, 227, 7);
scene.add(hemi, sun, spot);
const mats = {},
  mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
function mesh(g, c, x = 0, y = 0, z = 0, parent = world) {
  const m = new THREE.Mesh(g, mat(c));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const box = (w, h, d, ...a) => mesh(new THREE.BoxGeometry(w, h, d), ...a);
const basic = (color, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, o));
function flat(geo, material, x, y, z) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.x = -Math.PI / 2;
  world.add(m);
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  return new THREE.CanvasTexture(c);
}

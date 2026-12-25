// GoKarto: Player settings, saved on the device
let cfg = {
  name: 'Player',
  code: 'YOU',
  num: 7,
  team: 0,
  q: 1,
  laps: 3,
  ai: 1,
  track: 0,
  time: 'evening',
  road: 'dry',
  tilt: false,
  auto: false,
  sens: 1
};
try {
  Object.assign(cfg, JSON.parse(localStorage.gk || '{}'));
} catch (e) {}

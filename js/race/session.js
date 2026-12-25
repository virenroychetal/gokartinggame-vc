// GoKarto: Qualifying, starting grid, race start and restart
function clear() {
  karts.forEach(k => scene.remove(k.m));
  karts = [];
}
const pick = (v, a) => (v === 'random' ? a[(Math.random() * a.length) | 0] : v);
function preview() {
  clear();
  me = null;
  build(cfg.track, cfg.time === 'random' ? 'evening' : cfg.time, cfg.road === 'wet');
}
function quali(same) {
  const keep = same === true;
  celeOff();
  fxClear();
  hush();
  story = {};
  noteUntil = 0;
  podium(false);
  audio();
  clear();
  resetObstacles();
  steer = 0;
  build(
    cfg.track,
    keep ? env.time : pick(cfg.time, ['morning', 'day', 'evening', 'night']),
    keep ? env.wet : pick(cfg.road, ['dry', 'wet']) === 'wet'
  );
  me = makeKart(cfg.team, cfg.code, cfg.name, true);
  place(me, -40, 0);
  me.t0 = null;
  state = 'quali';
  clock = 0;
  voice.used.clear();
  say('qwelcome', 3);
  $('menu').className = '';
  $('menu').style.display = 'none';
  $('hud').style.display = 'block';
  musicStop(0.15);
}
function race() {
  hist = [];
  fxClear();
  hush();
  story = { next: 0, quiet: 0 };
  noteUntil = 0;
  clear();
  resetObstacles();
  karts = [];
  grid.forEach((d, n) => {
    const k = makeKart(d.team, d.code, d.name, d.isMe, d.num);
    k.skill = d.skill;
    place(k, -8 - n * 4.5, n % 2 ? 3 : -3);
    if (mp.on) mpKart(k, d);
    if (d.isMe) me = k;
  });
  audio();
  steer = 0;
  lit = 0;
  // most grids stay cautious through the first corner; every so often, let them scrap for position like before
  startCaution = Math.random() < 0.72;
  const slot = grid.findIndex(d => d.isMe) + 1;
  if (slot > 1) say(`mygrid${slot}`, 2);
  state = 'lights';
  clock = -3.5;
  go = 5.5 + Math.random() * 1.5;
  $('menu').style.display = 'none';
  $('hud').style.display = 'block';
  musicStop(0.15);
}
function restartRace() {
  paused = false;
  celeOff();
  podium(false);
  for (const k in keys) keys[k] = 0;
  $('msg').textContent = '';
  $('menu').className = '';
  race();
}
function endQuali() {
  const seats = [];
  TEAMS.forEach((t, i) =>
    DRIVERS[i].forEach((name, j) => {
      if (i !== cfg.team || j) seats.push({ team: i, name });
    })
  ); // you take the first seat in your team
  for (let i = seats.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [seats[i], seats[j]] = [seats[j], seats[i]];
  }
  grid = seats.map(({ team, name }, n) => {
    const skill = level().pace + Math.random() * 0.05 - (n < 3 ? 0.01 : 0.028) + (n < 3 ? 0.012 : 0);
    return {
      team,
      skill,
      code: name.slice(0, 3).toUpperCase(),
      name,
      time: (LAPT * level().q * level().pace) / skill + Math.random() * 0.6
    };
  });
  grid.push({ team: cfg.team, code: cfg.code, name: cfg.name, isMe: true, time: me.best, skill: 1 });
  grid.sort((a, b) => a.time - b.time);
  gridScreen();
}
function gridScreen() {
  hush();
  state = 'menu';
  $('hud').style.display = 'none';
  $('msg').textContent = '';
  const m = $('menu');
  m.style.display = '';
  m.scrollTop = 0;
  m.className = 'gridpage';
  const slot = grid.findIndex(d => d.isMe) + 1,
    pole = grid[0].time,
    col = t => '#' + TEAMS[t][TEAMS[t][1] === '111111' ? 2 : 1];
  m.innerHTML = `<header><h1>Starting grid</h1><p>${TR.name} &middot; ${cfg.laps} laps &middot; ${env.time} &middot; ${env.wet ? 'wet' : 'dry'}</p></header><ol id="slots">${grid.map((d, i) => `<li class="${d.isMe ? 'me' : ''}${i < 3 ? ' top' : ''}" style="--team:${col(d.team)};--d:${i * 35}ms"><b>${i + 1}</b><i class="tl tl${d.team}"></i><span><strong>${esc(d.code)}</strong><small>${TEAMS[d.team][0]}</small></span><em>${i ? '+' + Math.max(0, d.time - pole).toFixed(3) : fmt(pole)}</em></li>`).join('')}</ol>
<aside><div class="you" style="border-color:${col(cfg.team)}"><i class="tl tl${cfg.team}"></i><small>You start</small><b>P${slot}</b><span>${esc(cfg.name)} &middot; ${TEAMS[cfg.team][0]}</span></div><button class="go" id="nx">Start race</button></aside>`;
  show(cfg.team);
  $('nx').onclick = race;
  say(
    [`grid${cfg.track}`, slot === 1 ? 'mypole' : `pole:${grid[0].name}`, env.wet ? 'gridwet' : 'griddry'],
    2
  );
}
const standings = () =>
  karts
    .map(k => ({
      k,
      t:
        (k.done ??
          clock + (cfg.laps * LEN - k.prog) / ((LEN / LAPT) * k.skill * (k.isMe || k.pid ? 0.9 : 1))) +
        (k.pen || 0)
    }))
    .sort((a, b) => a.t - b.t);

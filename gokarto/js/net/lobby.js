// GoKarto: Multiplayer room, grid, live race and results
const mpSettings = () => ({ track: cfg.track, time: cfg.time, road: cfg.road, laps: cfg.laps, ai: cfg.ai });
function mpApply(s) {
  if (!s) return;
  cfg.track = Math.max(0, Math.min(TRACKS.length - 1, s.track | 0));
  cfg.time = ['morning', 'day', 'evening', 'night', 'random'].includes(s.time) ? s.time : 'day';
  cfg.road = ['dry', 'wet', 'random'].includes(s.road) ? s.road : 'dry';
  cfg.laps = [3, 5, 10].includes(s.laps) ? s.laps : 3;
  cfg.ai = Math.max(0, Math.min(3, s.ai | 0));
}
function mpShare() {
  mpAll({ t: 'lobby', players: mp.players, set: mpSettings(), phase: mp.phase });
  if (mp.phase === 'lobby') mpLobby();
}
function mpFromHost(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'pong') mpPong(m);
  else if (m.t === 'you') {
    mp.id = m.id;
    mp.busy = false;
    for (let i = 0; i < 6; i++) setTimeout(mpPing, i * 350);
  } else if (m.t === 'no') mpError(m.why);
  else if (m.t === 'lobby') {
    mp.players = m.players;
    mpApply(m.set);
    if (m.phase === 'lobby') mpLobby();
  } else if (m.t === 'grid') {
    mp.players = m.players;
    mpApply(m.set);
    mpGridIn(m.grid);
    mpSend(mp.link, { t: 'ready' });
  } else if (m.t === 'go') mpWhen(m.go, m.at);
  else if (m.t === 'snap' && mp.live) {
    for (const s of m.k) {
      const k = karts[s[0]];
      if (k && !k.isMe) mpTake(k, s);
    }
  } else if (m.t === 'gone') {
    const k = karts.find(k => k.pid === m.id);
    if (k) {
      mpToast(k.name + ' left. A computer driver has taken over.');
      mpHandOver(k);
    }
  }
}
// ----- the lobby -----
function mpLobby() {
  const was = mp.phase;
  mp.phase = 'lobby';
  mp.busy = false;
  if (was === 'race' || was === 'grid') {
    mp.live = false;
    mp.grid = null;
    mp.keep = true;
    menu();
    mp.keep = false;
  }
  const my = mp.players.find(p => p.id === mp.id);
  if (!my) return;
  cfg.team = my.team;
  const opt = (list, v) =>
      list.map(([k, n]) => `<option value="${k}"${k == v ? ' selected' : ''}>${n}</option>`).join(''),
    sel = (id, label, list) =>
      `<label class="f">${label}<select id="${id}"${mp.host ? '' : ' disabled'}>${opt(list, cfg[id.slice(2)])}</select></label>`;
  const box = mpEl().querySelector('.mpp'),
    scroll = box ? box.scrollTop : 0;
  mpShow(`<header><h2>Room <b class="code">${esc(mp.code)}</b></h2><button type="button" class="x" id="mpx" aria-label="Leave room">&times;</button></header>
<div class="share"><button type="button" class="ghost" id="mpcopy">Copy invite link</button>${navigator.share ? '<button type="button" class="ghost" id="mpshare">Share&hellip;</button>' : ''}<small>Or your friends can choose Multiplayer and enter the code.</small></div>
${mp.host ? `<p class="sub">Backup route (for friends who cannot connect directly): <b class="pn">${esc(mp.backup)}</b></p>` : ''}
<div class="cols"><section><h3>Players ${mp.players.length}/20</h3><ol class="plist">${mp.players.map((p, i) => `<li class="${p.id === mp.id ? 'me' : ''}"><b>P${i + 1}</b><i class="tl tl${p.team}"></i><span>${esc(p.name)}<small>${TEAMS[p.team][0]}${p.id === 1 ? ' &middot; host' : p.ms ? ` &middot; ${p.relay ? 'backup' : 'direct'} ${p.ms} ms` : ''}</small></span></li>`).join('')}</ol><p class="sub">${20 - mp.players.length} computer drivers will join.</p></section>
<section><h3>Your team</h3><div class="tgrid">${TEAMS.map((t, i) => {
    const n = mp.players.filter(p => p.team === i).length;
    return `<button type="button" data-team="${i}" class="${i === my.team ? 'on' : ''}" style="--t:#${t[1]}"${n >= 2 && i !== my.team ? ' disabled' : ''} aria-label="${t[0]}"><i class="tl tl${i}"></i><small>${n}/2</small></button>`;
  }).join('')}</div>
<h3>Race${mp.host ? '' : ' <small>set by the host</small>'}</h3><div class="sets">${sel(
    'mptrack',
    'Circuit',
    TRACKS.map((t, i) => [i, t.name])
  )}${sel('mplaps', 'Laps', [
    [3, 3],
    [5, 5],
    [10, 10]
  ])}${sel('mpai', 'Computer level', [
    [0, 'Rookie'],
    [1, 'Amateur'],
    [2, 'Pro'],
    [3, 'Legend']
  ])}${sel('mptime', 'Time', [
    ['morning', 'Morning'],
    ['day', 'Day'],
    ['evening', 'Evening'],
    ['night', 'Night'],
    ['random', 'Random']
  ])}${sel('mproad', 'Weather', [
    ['dry', 'Dry'],
    ['wet', 'Wet'],
    ['random', 'Random']
  ])}</div></section></div>
${mp.host ? '<button type="button" class="go big" id="mpgo">Go to the grid</button>' : '<p class="msg" role="status">Waiting for the host to start&hellip;</p>'}`);
  mpEl().querySelector('.mpp').scrollTop = scroll;
  $('mpx').onclick = () => {
    mpLeave(true);
    mpStart();
  };
  const copied = () => {
    $('mpcopy').textContent = 'Link copied';
  };
  $('mpcopy').onclick = () => {
    const text = mpLink();
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(copied, () => prompt('Copy this invite link', text));
    else prompt('Copy this invite link', text);
  };
  if ($('mpshare'))
    $('mpshare').onclick = () =>
      navigator
        .share({ title: 'GoKarto', text: 'Race me on GoKarto. Room ' + mp.code, url: mpLink() })
        .catch(() => {});
  for (const b of mpEl().querySelectorAll('[data-team]'))
    b.onclick = () => {
      const team = +b.getAttribute('data-team');
      cfg.team = team;
      if (mp.host) {
        my.team = team;
        mpShare();
      } else mpSend(mp.link, { t: 'team', team });
    };
  if (mp.host) {
    for (const key of ['track', 'laps', 'ai', 'time', 'road'])
      $('mp' + key).onchange = () => {
        const v = $('mp' + key).value;
        cfg[key] = key === 'time' || key === 'road' ? v : +v;
        mpShare();
      };
    $('mpgo').onclick = mpMakeGrid;
  }
}
// ----- the grid: a random draw, humans in their team seats, computer drivers in the rest -----
function mpMakeGrid() {
  if (!mp.host || mp.phase !== 'lobby') return;
  const time = pick(cfg.time, ['morning', 'day', 'evening', 'night']),
    road = pick(cfg.road, ['dry', 'wet']),
    set = { ...mpSettings(), time, road },
    grid = [];
  TEAMS.forEach((t, i) => {
    const people = mp.players.filter(p => p.team === i);
    for (let j = 0; j < 2; j++) {
      const p = people[j];
      if (p)
        grid.push({
          team: i,
          pid: p.id,
          name: p.name,
          num: p.num,
          code: (p.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3) || 'P' + mpP(p.id)).toUpperCase(),
          skill: 1
        });
      else {
        const name = DRIVERS[i][j];
        grid.push({
          team: i,
          pid: 0,
          name,
          code: name.slice(0, 3).toUpperCase(),
          num: 10 + i * 2 + j,
          skill: 0
        });
      }
    }
  });
  for (let i = grid.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [grid[i], grid[j]] = [grid[j], grid[i]];
  }
  let n = 0;
  for (const d of grid)
    if (!d.pid) {
      d.skill = level().pace + Math.random() * 0.05 - (n < 3 ? 0.01 : 0.028) + (n < 3 ? 0.012 : 0);
      n++;
    }
  mp.ready = new Set([1]);
  mpAll({ t: 'grid', players: mp.players, set, grid });
  mpGridIn(grid, set);
  mpReadyState();
  clearTimeout(mp.readyTimer);
  mp.readyTimer = setTimeout(() => mpReadyState(true), 20000);
}
function mpGridIn(list, set) {
  mpHide();
  mp.phase = 'grid';
  mp.live = false;
  const held = mpSettings();
  if (set) mpApply(set);
  clearTimeout(mp.toastTimer);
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
  paused = false;
  build(cfg.track, cfg.time, cfg.road === 'wet');
  mp.grid = list.map(d => ({ ...d, isMe: d.pid === mp.id, time: 0 }));
  grid = mp.grid;
  gridScreen();
  const tags = $('menu').querySelectorAll('#slots li em');
  mp.grid.forEach((d, i) => {
    if (tags[i]) tags[i].textContent = d.pid ? 'P' + mpP(d.pid) : 'CPU';
  });
  const b = $('nx');
  b.disabled = true;
  b.textContent = mp.host ? 'Waiting for players…' : 'Waiting for the host…';
  b.onclick = () => mpStartRace();
  mpApply(held);
}
function mpReadyState(force) {
  if (!mp.host || mp.phase !== 'grid') return;
  const all = [...mp.conns.keys()].every(id => mp.ready.has(id)),
    b = $('nx');
  if (b && (all || force)) {
    b.disabled = false;
    b.textContent = 'Start race';
  }
}
function mpStartRace() {
  if (!mp.host || mp.phase !== 'grid') return;
  const b = $('nx');
  if (b) {
    if (b.disabled) return;
    b.disabled = true;
    b.textContent = 'Starting…';
  }
  const g = 5.5 + Math.random() * 1.5,
    worst = Math.max(0, ...mp.players.map(p => p.ms || 0)),
    at = performance.now() + Math.min(4000, 900 + worst);
  mpAll({ t: 'go', go: g, at });
  mpWhen(g, at);
}
function mpWhen(g, at) {
  clearTimeout(mp.goTimer);
  mp.goTimer = setTimeout(() => mpGo(g, at), Math.max(0, at - mpNow()));
}
function mpGo(g, at) {
  if (!mp.grid || mp.phase !== 'grid') return;
  mp.phase = 'race';
  mp.live = true;
  mp.sendAt = 0;
  mp.podium = '';
  mp.raced = 0;
  race();
  go = g;
  // make up any time this device lost getting here
  clock = -3.5 + Math.max(0, Math.min(3, (mpNow() - at) / 1000));
  last = performance.now();
}
// called by race() for every kart on the grid
function mpKart(k, d) {
  k.pid = d.pid || 0;
  const owned = d.isMe || (mp.host && !d.pid);
  k.net = owned ? null : { s: null, at: 0 };
  if (d.pid && !d.isMe) {
    const tag = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: canvasTex(256, 64, c => {
          rounded(c, 4, 6, 248, 52, 14, '#0d0a18e6');
          c.fillStyle = '#ffd23f';
          c.font = "italic 800 34px 'Barlow Condensed',sans-serif";
          c.textBaseline = 'middle';
          c.textAlign = 'left';
          c.fillText('P' + mpP(d.pid), 18, 34);
          c.fillStyle = '#fff';
          c.fillText(d.name, 74, 34, 170);
        }),
        transparent: true,
        depthWrite: false
      })
    );
    tag.scale.set(2.8, 0.7, 1);
    tag.position.y = 2.9;
    k.m.add(tag);
    k.tag = tag;
  }
}
// ----- sharing positions -----
const R2 = v => Math.round(v * 100) / 100;
const mpState = (k, i) => [
  i,
  R2(k.x),
  R2(k.z),
  R2(k.h),
  R2(k.v),
  R2(k.prog),
  R2(k.off),
  R2(Math.max(0, k.stun || 0)),
  k.dur || 0,
  k.dir || 1,
  k.done == null ? null : R2(k.done),
  k.pen || 0,
  k.best == null ? null : R2(k.best),
  k.lap,
  R2(Math.max(0, k.dmg || 0)),
  Math.round(mpNow())
];
function mpTake(k, s) {
  if (!Array.isArray(s) || !k.net) return;
  for (let i = 1; i < 8; i++) if (!Number.isFinite(s[i])) return;
  if (k.net.s && s[15] < k.net.s[15]) return;
  k.net.s = s;
  k.net.at = performance.now();
}
// a kart driven on someone else's device: work out where it should be by now and ease it there along the track
const mpAlong = prog => {
  const i = mod(Math.floor(prog / DS));
  return Math.atan2(T[i].x, T[i].z);
};
function netStep(k, dt) {
  const n = k.net,
    s = n && n.s;
  if (!s) return;
  const [, , , h, v, prog, off, stun, dur, dir, done, pen, best, lap, dmg, sent] = s;
  const age = Math.max(
      0,
      Math.min(1, Number.isFinite(sent) ? (mpNow() - sent) / 1000 : (performance.now() - n.at) / 1000)
    ),
    want = prog + v * age;
  if (Math.abs(want - k.prog) > 18) {
    k.prog = want;
    k.off = off;
  } else {
    const run = k.prog + v * dt;
    k.prog = run + (want - run) * (1 - Math.exp(-3 * dt));
    k.off += (off - k.off) * (1 - Math.exp(-5 * dt));
  }
  const p = at(k.prog / DS, k.off);
  k.x = p.x;
  k.z = p.z;
  const turn = mpAlong(k.prog) + Math.atan2(Math.sin(h - mpAlong(prog)), Math.cos(h - mpAlong(prog)));
  k.h += Math.atan2(Math.sin(turn - k.h), Math.cos(turn - k.h)) * (1 - Math.exp(-9 * dt));
  k.v = v;
  k.i = mod(k.prog / DS);
  k.lane = k.off;
  k.stun = stun;
  k.dur = dur;
  k.dir = dir;
  k.done = done;
  k.pen = pen;
  k.best = best;
  k.lap = lap;
  k.dmg = dmg;
}
// the pace the computer drivers race against: the average of the people still running
function mpPace() {
  const h = karts.filter(k => (k.isMe || k.pid) && k.done == null);
  return h.length ? { prog: h.reduce((a, k) => a + k.prog, 0) / h.length } : null;
}
function mpTick(dt) {
  if (!mp.on || !mp.live) return;
  // after your own flag the race carries on for everyone else
  if (state === 'menu') {
    clock += dt;
    for (const k of karts) {
      if (k.net) netStep(k, dt);
      else {
        bot(k, dt);
        laps(k);
      }
    }
    collide();
    karts.forEach(pose);
    if (performance.now() > (mp.tableAt || 0)) {
      mp.tableAt = performance.now() + 700;
      mpResults();
    }
  }
  const now = performance.now();
  if (now < mp.sendAt) return;
  const relayed = mp.host ? [...mp.conns.values()].some(c => c.relay) : mp.link && mp.link.relay;
  mp.sendAt =
    now +
    (relayed ? Math.max(80, ((mp.players.length - 1) * 4000) / 70) : mp.host && mp.conns.size > 8 ? 80 : 50); // a full room is a lot to send from one phone

  if (mp.host)
    mpAll({
      t: 'snap',
      k: karts.map((k, i) => (k.net && k.net.s ? [i, ...k.net.s.slice(1)] : mpState(k, i)))
    });
  else {
    const i = karts.indexOf(me);
    if (i >= 0) mpSend(mp.link, { t: 'state', s: mpState(me, i) });
  }
}
function mpResults() {
  const m = $('menu');
  if (!mp.on || m.className !== 'results' || !karts.length) return;
  const rows = standings(),
    mine = rows.findIndex(r => r.k === me) + 1,
    waiting = karts.filter(k => k.pid && k.done == null).length,
    tag = k => (k.isMe ? cfg.name : k.name),
    table = m.querySelector('table');
  if (!table) return;
  const html = rows
    .map(
      ({ k, t }, i) =>
        `<tr class="${(k.isMe ? 'me ' : '') + (i < 3 ? 'p' + (i + 1) : '')}"><td class="pos">${i + 1}</td><td class="tl tl${k.team}"></td><td class="nm">${esc(tag(k))}${k.pid ? ` <small class="pn">P${mpP(k.pid) || ''}</small>` : ''}</td><td class="pen">${k.pen ? `+${k.pen}s` : ''}</td><td class="gap">${k.pid && k.done == null ? 'racing' : i ? '+' + Math.max(0, t - rows[0].t).toFixed(3) : fmt(t)}</td></tr>`
    )
    .join('');
  if (table.innerHTML !== html) table.innerHTML = html;
  const top = rows.slice(0, 3),
    key = top.map(r => karts.indexOf(r.k)).join();
  if (mp.podium && mp.podium !== key && performance.now() > mp.podiumAt) {
    mp.podium = key;
    mp.podiumAt = performance.now() + 3000;
    podium(false);
    podium(top.map(r => r.k));
    const tri = $('tri');
    tri.innerHTML = '';
    for (const i of [1, 0, 2]) {
      const { k, t } = top[i],
        d = document.createElement('div'),
        b = document.createElement('b'),
        sm = document.createElement('span');
      d.className = k.isMe ? 'card me' : 'card';
      d.style.borderTopColor = MEDAL[i];
      d.innerHTML = `<i class="tl tl${k.team}"></i>`;
      b.textContent = tag(k);
      sm.textContent = `${TEAMS[k.team][0]} · ${i ? '+' + Math.max(0, t - top[0].t).toFixed(3) : fmt(t)}`;
      d.append(b, sm);
      tri.append(d);
    }
  }
  if (!mp.podium) {
    mp.podium = key;
    mp.podiumAt = 0;
  }
  [1, 0, 2].forEach((i, n) => {
    const c = $('tri').children[n],
      sm = c && c.querySelector('span'),
      { k, t } = top[i];
    if (sm && c.querySelector('b').textContent === tag(k))
      sm.textContent = `${TEAMS[k.team][0]} · ${i ? '+' + Math.max(0, t - top[0].t).toFixed(3) : fmt(t)}`;
  }); // times settle as people finish
  $('won').textContent = mine === 1 ? 'You win!' : tag(rows[0].k) + ' wins';
  $('mine').textContent =
    `You finished P${mine} of ${rows.length}.` +
    (waiting ? ` Waiting for ${waiting} player${waiting > 1 ? 's' : ''} to finish…` : '');
  const place = m.querySelector('.place');
  if (place) place.textContent = 'P' + mine;
  const again = $('again');
  if (again) {
    again.textContent = mp.host
      ? waiting
        ? 'End race, back to lobby'
        : 'Back to lobby'
      : 'Waiting for host…';
    again.disabled = !mp.host;
    again.onclick = () => {
      if (!mp.host) return;
      mpLobby();
      mpShare();
    };
  }
}
function mpToast(text) {
  let e = $('mptoast');
  if (!e) return;
  e.textContent = text;
  e.className = 'on';
  clearTimeout(mp.toastTimer);
  mp.toastTimer = setTimeout(() => (e.className = ''), 3500);
}
function mpLeave(quiet) {
  const was = mp.phase,
    on = mp.on;
  const peer = mp.peer;
  if (on) {
    const link = mp.link;
    mp.token = null;
    if (mp.host) {
      for (const c of mp.conns.values()) if (c.relay) c.bye();
    } else if (link && link.relay) {
      mp.link = null;
      link.close();
    }
    for (const sock of mp.socks) sock.end();
    mp.socks = new Set();
  }
  mp.peer = null;
  mp.link = null;
  mp.conns = new Map();
  mp.players = [];
  mp.on = mp.host = mp.live = mp.busy = false;
  mp.grid = null;
  mp.phase = 'off';
  clearTimeout(mp.readyTimer);
  if (peer)
    setTimeout(() => {
      try {
        peer.destroy();
      } catch (e) {}
    }, 50);
  if (on && mp.saved) {
    Object.assign(cfg, mp.saved);
    mp.saved = null;
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
  }
  mpHide();
  if (on && (was === 'race' || was === 'grid')) {
    paused = false;
    menu();
  }
}

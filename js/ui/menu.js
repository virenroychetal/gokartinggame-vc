// GoKarto: Home screen and pause menu
function menu() {
  if (mp.on && !mp.keep) {
    mp.phase = 'off';
    mpLeave();
  }
  celeOff();
  hush();
  podium(false);
  preview();
  state = 'menu';
  paused = false;
  $('hud').style.display = 'none';
  $('msg').textContent = '';
  const m = $('menu');
  m.style.display = '';
  const line = pts => {
    const xs = pts.map(p => p[0]),
      zs = pts.map(p => p[1]),
      x0 = Math.min(...xs) - 16,
      z0 = Math.min(...zs) - 16,
      mid = (p, q) => `${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}`;
    return `<svg viewBox="${x0} ${z0} ${Math.max(...xs) - x0 + 16} ${Math.max(...zs) - z0 + 16}" aria-hidden="true"><path d="M${mid(pts[pts.length - 1], pts[0])}${pts.map((p, i) => `Q${p[0]} ${p[1]} ${mid(p, pts[(i + 1) % pts.length])}`).join('')}Z"/></svg>`;
  };
  const ICON = {
    morning: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M5 9l2 2M19 9l-2 2"/>',
    day: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    evening: '<path d="M3 17h18M6 21h12M7 17a5 5 0 0 1 10 0M12 3v7M9 8l3 3 3-3"/>',
    night: '<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"/>',
    random:
      '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>',
    dry: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    wet: '<path d="M7 14a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 1.5A3.3 3.3 0 0 1 17 14zM8 17l-1 3M13 17l-1 3M18 17l-1 3"/>'
  };
  const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const sel = (id, l, o) =>
    `<div class="f f-${id}"><span>${l}</span><select id="${id}" aria-label="${l}">${o.map(([v, n]) => `<option value="${v}"${cfg[id] == v ? ' selected' : ''}>${n}</option>`).join('')}</select><div class="seg" role="group" aria-label="${l}">${o.map(([v, n, inner]) => `<button type="button" data-s="${id}" data-v="${v}" aria-pressed="${cfg[id] == v}" title="${n}">${inner || n}</button>`).join('')}</div></div>`;
  const info = t => {
    const c = new THREE.CatmullRomCurve3(
      t.points.map(p => new V(p[0], 0, p[1])),
      true,
      'centripetal'
    );
    return `${((c.getLength() || 0) / 1000).toFixed(1)} km &middot; ${t.turns} turns`;
  };
  const circuit = () => {
    const t = TRACKS[cfg.track] || TRACKS[0];
    $('circ').innerHTML =
      `<button type="button" class="arrow" data-step="-1" aria-label="Previous circuit">&lsaquo;</button><button type="button" class="hero" id="pickc" aria-label="Choose a circuit">${line(t.points)}<span class="nm">${flag(t)}<b>${t.name}</b></span><span class="co">${t.country}<em> &middot; ${info(t).split(' &middot; ')[0]}</em></span></button><button type="button" class="arrow" data-step="1" aria-label="Next circuit">&rsaquo;</button><span class="dots">${TRACKS.map((_, i) => `<i class="${i === +cfg.track ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="more" data-pick>All circuits</button>`;
  };
  const GEAR =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.500h-4l-.4 2.500a7.600 7.600 0 0 0-1.700 1l-2.400-1-2 3.400 2 1.600a7.600 7.600 0 0 0 0 2l-2 1.600 2 3.400 2.400-1a7.600 7.600 0 0 0 1.700 1l.4 2.500h4l.4-2.500a7.600 7.600 0 0 0 1.700-1l2.4 1 2-3.400z"/></svg>',
    SPK =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>',
    NOTE =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13M9 18a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0zM20 16a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0z"/></svg>';
  const sw = (id, label, note) =>
    `<label class="sw"><span>${label}<small>${note}</small></span><input type="checkbox" id="${id}"><i></i></label>`;
  m.className = 'setup';
  m.innerHTML =
    `<header><div><h1>Go<i>Karto</i></h1><span class="tag">KART RACING</span></div><div class="who"><label>Name <input id="name" maxlength="16" size="9"></label><label>Code <input id="code" maxlength="3" size="3"></label><label>Number <input id="num" type="number" min="1" max="99" style="width:3.6em"></label></div><div class="tools"><button type="button" class="ico" id="qsnd" role="switch" aria-label="Sound">${SPK}</button><button type="button" class="ico" id="qmus" role="switch" aria-label="Music">${NOTE}</button><button type="button" class="ico wide" id="friends" aria-label="Play with friends"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11a3.5 3.5 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20a6 6 0 0 1 12 0M17 11a3 3 0 1 0 0-6M16 14.500a5.500 5.500 0 0 1 6 5.500"/></svg><span>Multiplayer</span></button><button type="button" class="ico wide" id="gear" aria-label="Settings">${GEAR}<span>Settings</span></button></div></header>
<div id="opts"><div id="circ"></div>` +
    sel(
      'time',
      'Time',
      [
        ['morning', 'Morning'],
        ['day', 'Day'],
        ['evening', 'Evening'],
        ['night', 'Night'],
        ['random', 'Random']
      ].map(([v, n]) => [v, n, icon(v) + `<small>${n}</small>`])
    ) +
    sel(
      'road',
      'Weather',
      [
        ['dry', 'Dry'],
        ['wet', 'Wet'],
        ['random', 'Random']
      ].map(([v, n]) => [v, n, icon(v) + `<small>${n}</small>`])
    ) +
    '<div class="tiles">' +
    [
      [
        'q',
        'Quali laps',
        [
          [1, 1],
          [2, 2],
          [3, 3]
        ]
      ],
      [
        'laps',
        'Race laps',
        [
          [3, 3],
          [5, 5],
          [10, 10]
        ]
      ],
      [
        'ai',
        'Level',
        [
          [0, 'Rookie'],
          [1, 'Amateur'],
          [2, 'Pro'],
          [3, 'Legend']
        ]
      ]
    ]
      .map(([id, l, o]) => {
        const at = Math.max(
          0,
          o.findIndex(x => x[0] == cfg[id])
        );
        return `<button type="button" class="tile" data-cycle="${id}" data-list="${o.map(x => x.join(':')).join(',')}"><span>${l}</span><b>${o[at][1]}</b><i>${o.map((_, i) => `<u class="${i === at ? 'on' : ''}"></u>`).join('')}</i></button><select id="${id}" hidden aria-label="${l}">${o.map(([v, n], i) => `<option value="${v}"${i === at ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
      })
      .join('') +
    '</div>' +
    `</div><div id="bar"><div id="teams"></div><button class="go" id="start">Start<br>qualifying &rsaquo;</button></div><div id="card"></div>
<div class="sheet" id="picker"><div class="panel" role="dialog" aria-label="Choose a circuit"><header><h2>Choose your circuit</h2><button type="button" class="x" data-close aria-label="Close">&times;</button></header>${sel(
      'track',
      'Circuit',
      TRACKS.map((t, i) => [
        i,
        t.name,
        `${line(t.points)}<span class="nm">${flag(t)}<b>${t.name}</b></span><span class="co">${t.country}</span><small>${info(t)}</small>`
      ])
    )}</div></div>
<div class="sheet" id="settings"><div class="panel" role="dialog" aria-label="Settings"><header><h2>Settings</h2><button type="button" class="x" data-close aria-label="Close">&times;</button></header><div class="cols">
<section><h3>Sound</h3>${sw('snd', 'Sound', 'Everything you hear')}${sw('music', 'Music', 'Menu, pause and results')}${sw('com', 'Commentary', 'Race commentator')}<div class="sw"><span>Commentator<small>Choose a voice</small></span><div class="seg" id="vo"></div></div><label class="sw"><span>Engine volume</span><input type="range" id="ev" min="0" max="1.2" step=".1"></label></section>
<section><h3>Driving</h3><input type="checkbox" id="auto" hidden><input type="checkbox" id="tilt" hidden><div class="ctlbox" id="ctl"></div>${sw('gl', 'Guide line', 'Racing line on the road')}<input type="range" id="sens" min=".5" max="2.25" step=".25" hidden></section></div><button type="button" class="done" data-close>Done</button></div></div>`;
  const store = () => {
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
  };
  const quick = () => {
    $('qsnd').setAttribute('aria-checked', !mute);
    $('qmus').setAttribute('aria-checked', cfg.music !== false);
    $('snd').checked = !mute;
    $('music').checked = cfg.music !== false;
  };
  const sound_ = on => {
      mute = !on;
      cfg.sound = on;
      if (mute) hush();
      store();
      quick();
    },
    music_ = on => {
      cfg.music = on;
      store();
      quick();
    };
  $('snd').onchange = () => sound_($('snd').checked);
  $('qsnd').onclick = () => sound_(mute);
  $('music').onchange = () => music_($('music').checked);
  $('qmus').onclick = () => music_(cfg.music === false);
  $('com').checked = cfg.commentary !== false;
  $('com').onchange = () => {
    cfg.commentary = $('com').checked;
    if (!cfg.commentary) hush();
    store();
  };
  $('gl').checked = cfg.guide !== false;
  $('gl').onchange = () => {
    cfg.guide = $('gl').checked;
    store();
  };
  $('ev').value = cfg.eng ?? 0.8;
  $('ev').oninput = () => {
    cfg.eng = +$('ev').value;
    store();
  };
  $('auto').onchange = () => {
    cfg.auto = $('auto').checked;
    store();
  };
  $('tilt').onchange = () => {
    cfg.tilt = $('tilt').checked;
    store();
  };
  $('sens').oninput = () => {
    cfg.sens = +$('sens').value;
    store();
  };
  voices($('vo'));
  controlPicker($('ctl'));
  const open_ = (id, on) => $(id).classList[on ? 'add' : 'remove']('on');
  $('gear').onclick = () => open_('settings', true);
  $('friends').onclick = () => {
    cfg.num = +$('num').value || cfg.num;
    cfg.name = $('name').value || cfg.name;
    mpStart();
  };
  for (const id of ['name', 'code', 'num', 'sens']) $(id).value = cfg[id];
  $('tilt').checked = cfg.tilt;
  $('auto').checked = cfg.auto;
  quick();
  TEAMS.forEach((t, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<i class="tl tl${i}"></i><span>${t[0]}</span>`;
    b.style.cssText = '--t:#' + t[1];
    if (i == cfg.team) b.className = 'on';
    b.onclick = () => {
      cfg.team = i;
      show(i);
      [...$('teams').children].forEach((c, j) => (c.className = j == i ? 'on' : ''));
    };
    $('teams').append(b);
  });
  m.onclick = e => {
    const c = sel_ => e.target.closest && e.target.closest(sel_);
    if (
      c('[data-close]') ||
      (e.target.classList && e.target.classList.contains && e.target.classList.contains('sheet'))
    ) {
      open_('picker', false);
      open_('settings', false);
      return;
    }
    if (c('#pickc') || c('[data-pick]')) {
      open_('picker', true);
      return;
    }
    const tile = c('[data-cycle]');
    if (tile) {
      const id = tile.getAttribute('data-cycle'),
        list = tile
          .getAttribute('data-list')
          .split(',')
          .map(x => x.split(':')),
        el = $(id),
        n = (list.findIndex(x => +x[0] == +el.value) + 1) % list.length;
      el.value = list[n][0];
      cfg[id] = +list[n][0];
      store();
      tile.querySelector('b').textContent = list[n][1];
      tile.querySelectorAll('u').forEach((u, i) => (u.className = i === n ? 'on' : ''));
      return;
    }
    const step = c('[data-step]');
    if (step) {
      const el = $('track');
      el.value = (cfg.track + +step.getAttribute('data-step') + TRACKS.length) % TRACKS.length;
      for (const o of $('picker').querySelectorAll ? $('picker').querySelectorAll('button[data-s]') : [])
        o.setAttribute('aria-pressed', o.getAttribute('data-v') === String(el.value));
      el.onchange();
      return;
    }
    const b = c('button[data-s]');
    if (!b) return;
    const el = $(b.dataset.s);
    el.value = b.dataset.v;
    for (const o of b.parentNode.children) o.setAttribute('aria-pressed', o === b);
    if (el.onchange) el.onchange();
    if (b.dataset.s === 'track') open_('picker', false);
  };
  show(cfg.team);
  $('num').onchange = () => {
    cfg.num = Math.max(1, Math.min(99, +$('num').value || 7));
    show(cfg.team);
  };
  for (const id of ['track', 'time', 'road'])
    $(id).onchange = () => {
      cfg[id] = id === 'track' ? +$(id).value : $(id).value;
      preview();
      if (id === 'track') circuit();
    };
  $('track').value = cfg.track;
  circuit();
  $('start').onclick = () => {
    cfg.track = +$('track').value;
    cfg.time = $('time').value;
    cfg.road = $('road').value;
    cfg.name = $('name').value || 'Player';
    cfg.code = ($('code').value || 'YOU').toUpperCase();
    for (const id of ['num', 'q', 'laps', 'ai', 'sens']) cfg[id] = +$(id).value;
    cfg.tilt = $('tilt').checked;
    cfg.auto = $('auto').checked;
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
    const D = window.DeviceOrientationEvent;
    if (cfg.tilt && D && D.requestPermission) D.requestPermission().catch(() => {});
    setTimeout(() => (tiltZero = tiltRaw), 800);
    quali();
  };
}
$('pause').onclick = () => {
  hush();
  paused = true;
  for (const k in keys) keys[k] = 0;
  const m = $('menu');
  m.className = 'pop';
  m.style.display = '';
  const pos = order().indexOf(me) + 1;
  m.innerHTML = `<div class="pm" role="dialog" aria-label="Paused"><div><h1>${mp.live ? 'Menu' : 'Paused'}</h1><p>${flag(TR)} ${TR.name}, ${TR.country}<br>${state === 'quali' ? 'Qualifying' : `Lap ${Math.max(1, Math.min(cfg.laps, me.lap + 1))} of ${cfg.laps}, running P${pos}`}</p><button class="go" id="re">Resume</button>${mp.on ? '' : `<button class="ghost" id="rs">Restart ${state === 'quali' ? 'qualifying' : 'race'}</button>`}<button class="ghost" id="qt">${mp.live ? 'Leave the race' : 'Quit to menu'}</button>${mp.live ? '<small>The race carries on while this is open.</small>' : ''}</div><div><div class="ctlbox" id="ctl"></div><button class="row" id="snd" role="switch"><span>Sound</span><i></i></button><button class="row" id="gl" role="switch"><span>Guide line</span><i></i></button><button class="row" id="mus" role="switch"><span>Music</span><i></i></button><label class="row"><span>Engine volume</span><input type="range" id="ev" min="0" max="1.2" step=".1"></label><button class="row" id="com" role="switch"><span>Commentary</span><i></i></button><div class="row"><span>Commentator</span><div class="seg" id="vo"></div></div><details><summary>Credits</summary><small class="credit">Crowd recordings: Gregor Quendel, <i>Free Crowd Cheering Sounds</i>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, edited. Music: <i>Banger</i> by e s c p (escp.space, CC BY 4.0) and <i>Space Fighter Loop</i> by Kevin MacLeod (incompetech.com, CC BY 3.0), as excerpts; MintoDog and cynicmusic (CC0). Circuit outlines: <a href="https://github.com/bacinger/f1-circuits" target="_blank" rel="noopener">bacinger/f1-circuits</a>, MIT licence, © Tomislav Bacinger</small></details></div></div>`;
  const label = () => $('snd').setAttribute('aria-checked', !mute);
  label();
  const gl = () => $('gl').setAttribute('aria-checked', cfg.guide !== false);
  gl();
  $('gl').onclick = () => {
    cfg.guide = cfg.guide === false;
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
    gl();
    updateGuide();
  };
  const mu = () => $('mus').setAttribute('aria-checked', cfg.music !== false);
  mu();
  $('mus').onclick = () => {
    cfg.music = cfg.music === false;
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
    mu();
  };
  $('ev').value = cfg.eng ?? 0.8;
  $('ev').oninput = () => {
    cfg.eng = +$('ev').value;
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
  };
  $('snd').onclick = () => {
    mute = !mute;
    cfg.sound = !mute;
    if (mute) hush();
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
    label();
  };
  $('re').onclick = () => {
    paused = false;
    audio();
    m.className = '';
    m.style.display = 'none';
  };
  controlPicker($('ctl'));
  $('qt').onclick = menu;
  const rs = $('rs'),
    inQuali = state === 'quali';
  let sure = false;
  if (rs)
    rs.onclick = () => {
      if (!sure) {
        sure = true;
        rs.textContent = 'Tap again to restart';
        return;
      }
      paused = false;
      audio();
      m.className = '';
      m.style.display = 'none';
      inQuali ? quali(true) : restartRace();
    };
  const talkLabel = () => $('com').setAttribute('aria-checked', cfg.commentary !== false);
  talkLabel();
  $('com').onclick = () => {
    cfg.commentary = cfg.commentary === false;
    if (!cfg.commentary) hush();
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (e) {}
    talkLabel();
  };
  voices($('vo'));
};
document.addEventListener('visibilitychange', () => {
  if (ac) {
    document.hidden ? ac.suspend() : ac.resume();
  }
  for (const k in keys) keys[k] = 0;
  if (document.hidden && state !== 'menu' && state !== 'done' && !mp.live) $('pause').click();
});

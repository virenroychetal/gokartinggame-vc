// GoKarto: Chequered flag, celebration and results
const MEDAL = ['#f2c14e', '#cfd5e2', '#d8925a'];
let doneT = 0;
// ---------- the finish, shot like television: a replay past the flag marshal, then the team on the pit wall ----------
let hist = [],
  histT = 0,
  cine = null;
// height of the road at a sample, with the hills and the bridge
const roadY = (i, x, z) => (TER ? bridgeH(i) + TER(x, z) : hgt(i));
const roadPoint = (i, off, up = 0) => {
  const p = at(i, off),
    n = mod(Math.round(i));
  return new V(p.x, roadY(n, p.x, p.z) + up, p.z);
};
// a standing person whose arms can wave
function person(shirt, trousers, cap) {
  const g = new THREE.Group(),
    skin = [0xe8b894, 0xc8946a, 0x8d5a3b, 0xf0c8a8][(Math.random() * 4) | 0],
    dk = 0x15151b;
  const L = [
    [torsoGeo(0.2, 0.29, 0.66, 0.33), shirt, 0, 1.0, 0],
    [cy(0.215, 0.1, 14), dk, 0, 1.01, 0],
    [cy(0.075, 0.12, 10), skin, 0, 1.69, 0],
    [sp(0.17), skin, 0, 1.87, 0],
    [new THREE.SphereGeometry(0.182, 16, 10, 0, 6.283, 0, 1.45), cap, 0, 1.9, 0],
    [bx(0.2, 0.03, 0.14), cap, 0, 1.93, 0.19]
  ];
  for (const q of [-1, 1])
    L.push(
      ...limb([q * 0.12, 1.0, 0], [q * 0.14, 0.55, 0.02], 0.12, 0.085, trousers),
      ...limb([q * 0.14, 0.55, 0.02], [q * 0.15, 0.12, 0], 0.085, 0.065, trousers),
      [bx(0.14, 0.1, 0.28), dk, q * 0.15, 0.05, 0.07],
      [sp(0.075), dk, q * 0.175, 1.88, 0],
      [sp(0.1), shirt, q * 0.27, 1.56, 0]
    );
  g.add(bake(L));
  g.userData.arms = [-1, 1].map(q => {
    const a = new THREE.Group();
    a.position.set(q * 0.28, 1.56, 0);
    a.add(
      bake([
        ...limb([0, 0, 0], [q * 0.03, -0.34, 0], 0.085, 0.065, shirt),
        ...limb([q * 0.03, -0.34, 0], [q * 0.02, -0.66, 0.04], 0.062, 0.05, skin),
        [sp(0.062), skin, q * 0.02, -0.72, 0.05]
      ])
    );
    g.add(a);
    return a;
  });
  return g;
}
const chequer = d => {
  for (let a = 0; a < 8; a++)
    for (let b = 0; b < 6; b++) {
      d.fillStyle = (a + b) % 2 ? '#101014' : '#f6f6f2';
      d.fillRect(a * 8, (b * 44) / 6, 8.3, 44 / 6 + 0.3);
    }
};
function dressFinish(pos) {
  const g = new THREE.Group();
  world.add(g);
  const [, a, b] = TEAMS[me.team],
    n = x => parseInt(x, 16),
    S = 1,
    face = (o, i, off) => {
      const to = roadPoint(i, off);
      o.rotation.y = Math.atan2(to.x - o.position.x, to.z - o.position.z);
    };
  const steel = new THREE.MeshLambertMaterial({ color: 0xb9c0cc }),
    deck = (w, h, d, p, m = steel) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.copy(p);
      g.add(o);
      return o;
    };
  // the marshal's rostrum, leaning out over the line
  const mo = S * (W + 0.9),
    base = roadPoint(0, mo),
    top = 2.5,
    stand = roadPoint(0, mo, top - 0.06);
  deck(1.5, 0.12, 1.5, stand);
  for (const x of [-0.65, 0.65])
    for (const z of [-0.65, 0.65]) deck(0.09, top, 0.09, new V(base.x + x, base.y + top / 2, base.z + z));
  for (const y of [0.55, 1.05]) {
    for (const x of [-0.72, 0.72]) deck(0.05, 0.05, 1.5, new V(base.x + x, base.y + top + y, base.z));
  }
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 1.08, 0.8, 4, 1, true),
    basic(0xffffff, {
      side: THREE.DoubleSide,
      map: canvasTex(512, 128, d => {
        d.fillStyle = '#c4202c';
        d.fillRect(0, 0, 512, 128);
        d.fillStyle = '#fff';
        d.font = "italic 800 58px 'Barlow Condensed',sans-serif";
        d.textAlign = 'center';
        d.textBaseline = 'middle';
        for (let i = 0; i < 4; i++) d.fillText('GOKARTO', 64 + i * 128, 66, 110);
      })
    })
  );
  skirt.rotation.y = Math.PI / 4;
  skirt.position.set(base.x, base.y + top - 0.46, base.z);
  g.add(skirt);
  const marshal = person(0x161a2c, 0x22242c, 0xf4f4f4);
  marshal.position.copy(stand).y += 0.06;
  face(marshal, 3.5, 0);
  g.add(marshal);
  const arm = marshal.userData.arms[1],
    flag = new THREE.Group();
  flag.position.set(0.02, -0.72, 0.05);
  arm.add(flag);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.7, 8), steel);
  stick.position.y = 0.65;
  flag.add(stick);
  cloth(chequer, 2.1, 1.45, flag, 0.03, 0.78, 0, 0, 1.25);
  // the team, up on the pit wall on the other side
  const crew = [],
    ledge = 0.95,
    stone = new THREE.MeshLambertMaterial({ color: 0x4a4f5c }),
    yawAt = i => {
      const t = T[mod(Math.round(i))];
      return Math.atan2(t.x, t.z);
    };
  for (let j = 0; j < 16; j++) {
    const i = -5.4 + (j % 8) * 0.62 + (j > 7 ? 0.3 : 0),
      off = -S * (wallOf(mod(Math.round(i)), -S) - (j > 7 ? 0.05 : 0.75)),
      p = roadPoint(i, off),
      lift = j > 7 ? ledge + 0.55 : ledge;
    const c = person(j % 5 === 4 ? n(b) : n(a), 0x1b1d26, j % 3 ? n(a) : n(b));
    c.position.set(p.x, p.y + lift, p.z);
    face(c, i + 4, 0);
    g.add(c);
    crew.push({ c, y: p.y + lift, ph: Math.random() * 6.3, style: j % 4 });
    const block = deck(0.8, lift, 1.8, new V(p.x, p.y + lift / 2 - 0.02, p.z), stone);
    block.rotation.y = yawAt(i);
  }
  // their pit board, and a flag in team colours
  const board = new THREE.Group(),
    bo = -S * (W + 1),
    bp = roadPoint(-0.7, bo, 2.35);
  board.position.copy(bp);
  face(board, 4, 0);
  g.add(board);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.15),
    basic(0xffffff, {
      side: THREE.DoubleSide,
      map: canvasTex(300, 230, d => {
        d.fillStyle = '#0c0c10';
        d.fillRect(0, 0, 300, 230);
        d.strokeStyle = '#e8ebf0';
        d.lineWidth = 8;
        d.strokeRect(4, 4, 292, 222);
        d.textAlign = 'center';
        d.textBaseline = 'middle';
        d.fillStyle = '#ffd23f';
        d.font = "italic 800 110px 'Barlow Condensed',sans-serif";
        d.fillText('P' + pos, 150, 74, 270);
        d.fillStyle = '#ffffff';
        d.font = "800 58px 'Barlow Condensed',sans-serif";
        d.fillText(cfg.code, 150, 150, 270);
        d.fillStyle = '#4be08a';
        d.font = "700 34px 'Barlow Condensed',sans-serif";
        d.fillText(pos === 1 ? 'WIN!' : pos <= 3 ? 'PODIUM' : 'GOOD JOB', 150, 200, 270);
      })
    })
  );
  board.add(plate);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), steel);
  pole.position.y = -1.3;
  board.add(pole);
  const tf = roadPoint(-6, -S * (wallOf(mod(-6), -S) - 0.3), ledge + 1.3);
  mast(g, tf.x, tf.z, tf.y + 2.2, 0.05);
  cloth(
    d => {
      d.fillStyle = '#' + a;
      d.fillRect(0, 0, 64, 44);
      d.fillStyle = '#' + b;
      d.fillRect(0, 15, 64, 14);
    },
    2.2,
    1.45,
    g,
    tf.x + 0.05,
    tf.y + 1.4,
    tf.z,
    2,
    1.2
  );
  cine = { g, crew, arm, marshal, flag, board, by: bp.y, tc: histT, S, mo };
}
function cineOff() {
  if (cine) {
    world.remove(cine.g);
    cine = null;
    for (const o of karts) o.m.visible = true;
  }
}
function cineStep(t) {
  const c = cine;
  if (!c) return;
  const now = performance.now() / 1000;
  c.arm.rotation.set(-0.35, 0, 2.05 + Math.sin(now * 7) * 0.55);
  c.marshal.userData.arms[0].rotation.z = -0.25;
  c.flag.rotation.set(0, 0, -0.95 + Math.sin(now * 7 + 1.2) * 0.45);
  for (const m of c.crew) {
    const [l, r] = m.c.userData.arms,
      w = Math.sin(now * 9 + m.ph);
    m.c.position.y = m.y + Math.max(0, Math.sin(now * 6 + m.ph)) * (m.style ? 0.16 : 0.04);
    if (m.style === 0) {
      l.rotation.z = -2.7 + w * 0.3;
      r.rotation.z = 2.7 - w * 0.3;
    } else if (m.style === 1) {
      l.rotation.set(-1.5 + w * 0.4, 0, -0.3);
      r.rotation.z = 2.6 + w * 0.4;
    } else if (m.style === 2) {
      l.rotation.z = -2.2 - w * 0.5;
      r.rotation.z = 2.2 + w * 0.5;
    } else {
      l.rotation.set(-1.3, 0, 0.45 + w * 0.3);
      r.rotation.set(-1.3, 0, -0.45 - w * 0.3);
    }
  }
  c.board.position.y = c.by + Math.sin(now * 5) * 0.07;
}
// three shots: across the marshal's flag, the pit wall, then round the kart
// one camera, barely moving: your kart comes past, takes the flag and rolls on down the straight
function cineCam() {
  const c = cine;
  if (!c) return false;
  cineStep(doneT);
  shake = 0;
  const S = c.S,
    t = Math.max(0, doneT);
  for (const o of karts) o.m.visible = o === me;
  // your kart, at a steady racing speed the whole way
  const d = -36 + 32 * t,
    i = d / DS,
    off = S * 1.2,
    p = roadPoint(i, off),
    q = roadPoint(i + 0.5, off),
    m = me.m;
  m.rotation.order = 'YXZ';
  m.position.copy(p);
  m.rotation.set(
    -Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)),
    Math.atan2(q.x - p.x, q.z - p.z),
    0
  );
  // the camera waits past the line looking back, then draws away ahead of you, so you stay head-on
  const dc = 8 + d + 2.5 * Math.log(1 + Math.exp((2 - d) / 2.5));
  cam.position.copy(roadPoint(dc / DS, -S * 0.9, 1.9));
  cam.lookAt(roadPoint((dc - 11) / DS, S * 1.7, 1.3));
  cam.fov = cam.aspect < 1.5 ? 64 : 56;
  return true;
}
// ---------- over the replay: a television finish graphic, with foil and fireworks for the podium ----------
let celeFx = null;
function celeOff() {
  const e = $('cele');
  e.className = '';
  e.innerHTML = '';
  celeFx = null;
  cineOff();
}
function celeStart(cv, pos) {
  const d = cv.getContext && cv.getContext('2d');
  if (!d || pos > 3) return;
  const inks =
    pos === 1 ? ['#ffd66b', '#fff1b8', '#e9a820', '#ffffff'] : ['#ffd66b', '#e6ecf5', '#ffffff', '#c98a4a'];
  celeFx = {
    cv,
    d,
    t: 0,
    pos,
    inks,
    boom: 1,
    sparks: [],
    bits: Array.from({ length: pos === 1 ? 110 : 70 }, (_, i) => ({
      x: Math.random(),
      y: Math.random() * 1.2 - 1.2,
      v: 0.12 + Math.random() * 0.14,
      a: Math.random() * 6.3,
      s: 3 + Math.random() * 6,
      w: 3 + Math.random() * 4,
      c: inks[i % inks.length]
    }))
  };
}
function celeDraw(dt) {
  const f = celeFx;
  if (!f) return;
  const { cv, d } = f,
    W = innerWidth,
    H = innerHeight,
    r = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * r)) {
    cv.width = Math.round(W * r);
    cv.height = Math.round(H * r);
  }
  f.t += dt;
  d.setTransform(r, 0, 0, r, 0, 0);
  d.clearRect(0, 0, W, H);
  d.globalCompositeOperation = 'source-over';
  d.globalAlpha = 0.9;
  for (const b of f.bits) {
    b.y += b.v * dt;
    b.a += b.s * dt;
    if (b.y > 1.08) {
      b.y = -0.08;
      b.x = Math.random();
    }
    const flip = Math.cos(b.a);
    d.save();
    d.translate(b.x * W + Math.sin(b.a * 0.45) * 14, b.y * H);
    d.rotate(Math.sin(b.a * 0.3) * 1.2);
    d.scale(1, Math.max(0.12, Math.abs(flip)));
    d.fillStyle = b.c;
    d.fillRect(-b.w / 2, -b.w * 1.3, b.w, b.w * 2.6);
    d.restore();
  }
  d.globalAlpha = 1;
}
// the moment the player takes the flag
function celebrate() {
  state = 'done';
  doneT = 0;
  const rows = standings(),
    pos = rows.findIndex(r => r.k === me) + 1,
    win = rows[0].k;
  $('hud').style.display = 'none';
  $('msg').textContent = '';
  for (const k in keys) keys[k] = 0;
  cineOff();
  dressFinish(pos);
  const slot = grid.findIndex(d => d.isMe) + 1,
    moved = slot ? slot - pos : 0,
    e = $('cele'),
    medal = pos <= 3 ? MEDAL[pos - 1] : '#e10600';
  e.className = 'on';
  e.innerHTML = `<canvas id="celecv"></canvas><div class="bug" style="--m:${medal}"><i></i><span>Chequered flag<small>${TR.name} &middot; ${cfg.laps} laps</small></span></div>
<div class="third" style="--m:${medal}"><div class="rank">P${pos}</div><div class="who"><h2>${esc(cfg.name)}</h2><p><i class="tl tl${me.team}"></i>${TEAMS[me.team][0]}<em>${pos === 1 ? 'Race winner' : pos <= 3 ? 'Podium finish' : pos <= 10 ? 'Top ten finish' : 'Finished'}</em></p></div>
<div class="nums"><div><span>Race time</span><b>${fmt(rows[pos - 1].t)}</b></div><div><span>Best lap</span><b>${fmt(me.best)}</b></div><div><span>Places</span><b class="${moved > 0 ? 'up' : moved < 0 ? 'down' : ''}">${moved > 0 ? '&#9650; ' + moved : moved < 0 ? '&#9660; ' + -moved : 'Held'}</b></div></div></div><button type="button" id="skip">Results &rsaquo;</button>`;
  celeStart($('celecv'), pos);
  $('skip').onclick = finish;
  cheer(0.4);
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, i === 3 ? 0.6 : 0.16), i * 130));
  say(
    pos === 1
      ? ['iwin', 'rwin', 'rwinreply']
      : pos <= 3
        ? [`win:${win.name}`, 'podium']
        : [`win:${win.name}`, `finishpos#${pos - 4}`],
    3
  );
}
function finish() {
  const rows = standings(),
    mine = rows.findIndex(r => r.k === me) + 1,
    win = rows[0].k,
    laps = rows
      .map(r => r.k)
      .filter(k => k.best != null)
      .sort((a, b) => a.best - b.best)[0],
    tag = k => (k.isMe ? cfg.name : k.name),
    spoke = state === 'done';
  state = 'menu';
  if (!spoke) {
    hush();
    say(
      mine === 1
        ? ['iwin', 'rwin', 'rwinreply']
        : mine <= 3
          ? [`win:${win.name}`, 'podium']
          : [`win:${win.name}`, `finishpos#${mine - 4}`],
      3
    );
  }
  celeOff();
  $('hud').style.display = 'none';
  $('msg').textContent = '';
  podium(rows.slice(0, 3).map(r => r.k));
  cheer(0.32);
  const slot = grid.findIndex(d => d.isMe) + 1,
    moved = slot ? slot - mine : 0,
    my = rows[mine - 1].t,
    gap = (t, i) => (i ? '+' + (t - rows[0].t).toFixed(3) : fmt(t));
  const m = $('menu');
  m.className = 'results';
  m.style.display = '';
  m.scrollTop = 0;
  if (m.style.setProperty) m.style.setProperty('--m', mine <= 3 ? MEDAL[mine - 1] : '#ff4b3a');
  m.innerHTML = `<header><b class="place">P${mine}</b><div><h1 id="won"></h1><p id="mine"></p></div></header><div id="stats"><div><span>Race time</span><b>${fmt(my)}</b></div><div><span>Best lap</span><b>${fmt(me.best)}</b></div><div><span>From grid P${slot || '-'}</span><b class="${moved > 0 ? 'up' : moved < 0 ? 'down' : ''}">${moved > 0 ? '&#9650; ' + moved : moved < 0 ? '&#9660; ' + -moved : 'Held'}</b></div></div>
<section id="board"><h2>${flag(TR)}<span>${TR.name}<small>${cfg.laps} laps &middot; ${env.time} &middot; ${env.wet ? 'wet' : 'dry'}</small></span></h2><div id="list"><table></table></div><div class="acts"><button class="go" id="again">Restart race</button>${mp.on ? '' : '<button id="requal">New qualifying</button>'}<button id="home">Main menu</button></div></section><div id="tri"></div>`;
  if ($('board').insertBefore) $('board').insertBefore($('stats'), $('list'));
  $('won').textContent = mine === 1 ? 'You win!' : tag(win) + ' wins';
  $('mine').textContent =
    `You finished P${mine} of ${rows.length}${me.pen ? ` with a ${me.pen} s penalty` : ''}.${laps ? ` Fastest lap: ${tag(laps)}, ${fmt(laps.best)}.` : ''}`;
  for (const i of [1, 0, 2]) {
    const { k, t } = rows[i],
      d = document.createElement('div'),
      b = document.createElement('b'),
      sm = document.createElement('span');
    d.className = k.isMe ? 'card me' : 'card';
    d.style.borderTopColor = MEDAL[i];
    b.textContent = tag(k);
    sm.textContent = `${TEAMS[k.team][0]} · ${gap(t, i)}`;
    d.insertAdjacentHTML('afterbegin', `<i class="tl tl${k.team}"></i>`);
    d.append(b);
    d.append(sm);
    $('tri').append(d);
  }
  rows.forEach(({ k, t }, i) => {
    const tr = m.querySelector('table').insertRow();
    tr.className = (k.isMe ? 'me ' : '') + (i < 3 ? 'p' + (i + 1) : '');
    const add = (text, cls) => {
      const c = tr.insertCell();
      c.textContent = text;
      if (cls) c.className = cls;
      return c;
    };
    add(i + 1, 'pos');
    add('', 'tl tl' + k.team);
    add(tag(k), 'nm');
    add(k.pen ? `+${k.pen}s` : '', 'pen');
    add(gap(t, i), 'gap');
  });
  $('again').onclick = restartRace;
  if ($('requal')) $('requal').onclick = () => quali();
  $('home').onclick = menu;
  if (mp.on) {
    mp.tableAt = 0;
    mpResults();
  }
}
function voices(vo) {
  const pickVoice = () => {
    for (const b of vo.children) b.setAttribute('aria-pressed', b.getAttribute('data-v') === cfg.voice);
  };
  for (const [v, label] of Object.entries(CAST)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-v', v);
    b.textContent = label;
    b.onclick = () => {
      cfg.voice = v;
      try {
        localStorage.gk = JSON.stringify(cfg);
      } catch (e) {}
      pickVoice();
      hush();
      say('start', 3);
    };
    vo.append(b);
  }
  pickVoice();
}

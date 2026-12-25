// GoKarto: Race screen: leaderboard, map, speed
const map = $('map').getContext('2d'),
  esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'),
  colour = k => '#' + TEAMS[k.team][TEAMS[k.team][1] === '111111' ? 2 : 1];
let towerAt = 0;
const FLAGS = {
  az: '<path fill="#0098c3" d="M0 0h24v5.33H0z"/><path fill="#e4002b" d="M0 5.33h24v5.34H0z"/><path fill="#00af66" d="M0 10.67h24V16H0z"/><circle cx="11.5" cy="8" r="2.2" fill="#fff"/><circle cx="12.3" cy="8" r="1.8" fill="#e4002b"/>',
  gb: '<path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3" d="M0 0l24 16M24 0L0 16"/><path fill="#fff" d="M9 0h6v16H9zM0 5h24v6H0z"/><path fill="#c8102e" d="M10.4 0h3.2v16h-3.2zM0 6.4h24v3.2H0z"/>',
  be: '<path fill="#111" d="M0 0h8v16H0z"/><path fill="#fdda24" d="M8 0h8v16H8z"/><path fill="#ef3340" d="M16 0h8v16h-8z"/>',
  sg: '<path fill="#ef3340" d="M0 0h24v8H0z"/><path fill="#fff" d="M0 8h24v8H0z"/><circle cx="5.5" cy="4" r="2.7" fill="#fff"/><circle cx="6.8" cy="4" r="2.4" fill="#ef3340"/>',
  us: '<path fill="#fff" d="M0 0h24v16H0z"/><path stroke="#b22234" stroke-width="2.3" d="M0 1.2h24M0 5.8h24M0 10.3h24M0 14.8h24"/><path fill="#3c3b6e" d="M0 0h11v8H0z"/>',
  br: '<path fill="#009c3b" d="M0 0h24v16H0z"/><path fill="#ffdf00" d="M12 1.5L22 8l-10 6.500L2 8z"/><circle cx="12" cy="8" r="3.500" fill="#002776"/>',
  nl: '<path fill="#ae1c28" d="M0 0h24v5.33H0z"/><path fill="#fff" d="M0 5.33h24v5.34H0z"/><path fill="#21468b" d="M0 10.67h24V16H0z"/>',
  ca: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#d80621" d="M0 0h6v16H0zM18 0h6v16h-6zM12 3l1.500 3 2-.7-1 4 2 .5-3.200 1.500V14h-.6v-2.700L8.500 9.800l2-.5-1-4 2 .7z"/>',
  au: '<path fill="#00247d" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="1.500" d="M0 0l11 8M11 0L0 8"/><path stroke="#c8102e" stroke-width="1.600" d="M5.500 0v8M0 4h11"/><circle cx="5.500" cy="12" r="1.800" fill="#fff"/><circle cx="17" cy="5" r="1" fill="#fff"/><circle cx="19.500" cy="9" r="1" fill="#fff"/><circle cx="16" cy="12.500" r="1" fill="#fff"/>',
  bh: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#ce1126" d="M24 0H7l4 1.6-4 1.6 4 1.6L7 6.4 11 8l-4 1.6 4 1.6-4 1.6 4 1.6L7 16h17z"/>',
  it: '<path fill="#009246" d="M0 0h8v16H0z"/><path fill="#fff" d="M8 0h8v16H8z"/><path fill="#ce2b37" d="M16 0h8v16h-8z"/>',
  mc: '<path fill="#ce1126" d="M0 0h24v8H0z"/><path fill="#fff" d="M0 8h24v8H0z"/>',
  jp: '<path fill="#fff" d="M0 0h24v16H0z"/><circle cx="12" cy="8" r="4.6" fill="#bc002d"/>',
  ae: '<path fill="#00732f" d="M0 0h24v5.33H0z"/><path fill="#fff" d="M0 5.33h24v5.34H0z"/><path fill="#111" d="M0 10.67h24V16H0z"/><path fill="#f00" d="M0 0h6v16H0z"/>',
  in: '<path fill="#ff9933" d="M0 0h24v5.33H0z"/><path fill="#fff" d="M0 5.33h24v5.34H0z"/><path fill="#138808" d="M0 10.67h24V16H0z"/><circle cx="12" cy="8" r="2" fill="none" stroke="#000080" stroke-width=".8"/>',
  at: '<path fill="#ed2939" d="M0 0h24v16H0z"/><path fill="#fff" d="M0 5.33h24v5.34H0z"/>',
  hu: '<path fill="#ce2939" d="M0 0h24v5.33H0z"/><path fill="#fff" d="M0 5.33h24v5.34H0z"/><path fill="#436f4d" d="M0 10.67h24V16H0z"/>',
  my: '<path fill="#010066" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="1.45" d="M0 2.2h24M0 5.1h24M0 8h24M0 10.9h24M0 13.8h24"/><path fill="#010066" d="M0 0h11v8H0z"/><circle cx="4.6" cy="4" r="2.4" fill="#ffcc00"/><circle cx="5.6" cy="4" r="2" fill="#010066"/><path fill="#ffcc00" d="M8.3 1.6l.6 1.5 1.5-.7-.7 1.5 1.5.6-1.5.7.7 1.5-1.5-.6-.6 1.5-.7-1.5-1.5.6.7-1.5-1.5-.7 1.5-.6z"/>',
  tr: '<path fill="#e30a17" d="M0 0h24v16H0z"/><circle cx="9.3" cy="8" r="3.4" fill="#fff"/><circle cx="10.3" cy="8" r="2.8" fill="#e30a17"/><path fill="#fff" d="M14.6 5.3l.9 2.1 2.3.2-1.7 1.5.5 2.3-2-1.2-2 1.2.5-2.3-1.7-1.5 2.3-.2z"/>',
  es: '<path fill="#aa151b" d="M0 0h24v16H0z"/><path fill="#f1bf00" d="M0 4h24v8H0z"/>'
};
const flag = t =>
  `<svg class="flag" viewBox="0 0 24 16" role="img" aria-label="${t.country}">${FLAGS[t.cc]}</svg>`;
function drawMap() {
  map.setTransform(1, 0, 0, 1, 0, 0);
  map.clearRect(0, 0, 360, 260);
  map.setTransform(1.14, 0, 0, 1.14, 9, 10);
  map.lineJoin = map.lineCap = 'round';
  const path = (a, b, w, c) => {
    map.beginPath();
    for (let i = a; i <= b; i += 4) {
      const p = P[mod(i)];
      map.lineTo(MX(p), MZ(p));
    }
    map.strokeStyle = c;
    map.lineWidth = w;
    map.stroke();
  };
  path(0, N, 21, '#00000066');
  path(0, N, 15, '#e9e6f4');
  path(0, N, 11, '#2b2740');
  ['#ff5a4d', '#4db8ff', '#ffd23f'].forEach((c, n) =>
    path(Math.round((n * N) / 3), Math.round(((n + 1) * N) / 3) + 3, 4, c)
  );
  // chequered start line
  map.save();
  map.translate(MX(P[0]), MZ(P[0]));
  map.rotate(Math.atan2(T[0].z, T[0].x));
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 6; b++) {
      map.fillStyle = (a + b) % 2 ? '#111' : '#fff';
      map.fillRect(-5 + a * 5, -12 + b * 4, 5, 4);
    }
  map.restore();
  const lead = state === 'race' ? order()[0] : null;
  for (const k of karts)
    if (k !== me) {
      map.beginPath();
      map.arc(MX(k), MZ(k), k === lead ? 7 : 5.5, 0, 7);
      map.fillStyle = colour(k);
      map.fill();
      map.lineWidth = k === lead ? 3 : 2;
      map.strokeStyle = k === lead ? '#ffd23f' : '#0d0a18';
      map.stroke();
    }
  // you: a pulsing ring and an arrow showing which way you are pointing
  const x = MX(me),
    z = MZ(me),
    pulse = (performance.now() / 900) % 1;
  map.beginPath();
  map.arc(x, z, 10 + pulse * 13, 0, 7);
  map.strokeStyle = `rgba(255,255,255,${0.8 * (1 - pulse)})`;
  map.lineWidth = 2.5;
  map.stroke();
  map.save();
  map.translate(x, z);
  map.rotate(Math.atan2(Math.cos(me.h), Math.sin(me.h)));
  map.beginPath();
  map.moveTo(14, 0);
  map.lineTo(-9, -10);
  map.lineTo(-4, 0);
  map.lineTo(-9, 10);
  map.closePath();
  map.fillStyle = '#fff';
  map.fill();
  map.lineWidth = 3;
  map.strokeStyle = colour(me);
  map.stroke();
  map.restore();
}
function cornerHud() {
  const el = $('corner'),
    d = ((me.prog % LEN) + LEN) % LEN;
  let name = '';
  for (const [f, n] of TR.corners) {
    const ahead = (((f * LEN - d) % LEN) + LEN) % LEN;
    if (ahead < 75 || ahead > LEN - 18) {
      name = n;
      break;
    }
  }
  const show = !!name && (state === 'race' || state === 'quali');
  if (el.hidden === show) el.hidden = !show;
  if (show && el.textContent !== name) el.textContent = name;
}
function hud() {
  cornerHud();
  const o = order(),
    q = state === 'quali',
    total = q ? cfg.q : cfg.laps,
    pos = o.indexOf(me) + 1,
    lapNo = Math.max(1, Math.min(total, me.lap + 1));
  drawMap();
  const now = performance.now();
  if (now < towerAt) return;
  towerAt = now + 150;
  $('lap').innerHTML =
    `<span><small>${q ? 'Qualifying' : 'Race'}</small>Lap</span><b>${lapNo}<small>/${total}</small></b>`;
  $('lapfill').style.width = Math.max(0, Math.min(100, ((me.prog - me.lap * LEN) / LEN) * 100)) + '%';
  $('trkhead').innerHTML = `${flag(TR)}<span><b>${TR.name}</b><small>${TR.country}</small></span>`;
  $('trk').innerHTML =
    `<span>${env.time}</span><span class="${env.wet ? 'wet' : ''}">${env.wet ? 'wet' : 'dry'}</span><span>${(LEN / 1000).toFixed(1)} km</span>`;
  // show the whole field when it fits, otherwise the leader and the karts around you
  const short = innerHeight < 500,
    fit = Math.max(4, Math.floor((innerHeight - (short ? 300 : 250)) / (short ? 18 : 24)));
  let list = o;
  if (o.length > fit) {
    const from = Math.max(1, Math.min(o.length - fit + 1, pos - 1 - Math.floor((fit - 1) / 2)));
    list = [o[0], ...o.slice(from, from + fit - 1)];
  }
  $('rows').innerHTML = list
    .map(k => {
      const i = o.indexOf(k),
        gap = q
          ? fmt(k.best)
          : state === 'lights'
            ? ''
            : i === 0
              ? 'Leader'
              : k.done != null
                ? 'Finish'
                : '+' + gapTo(o[i - 1], k);
      return `<li class="${k === me ? 'me ' : ''}p${i + 1}" style="--k:${colour(k)}"><b>${i + 1}</b><i class="tl tl${k.team}"></i><span>${esc(k.code)}</span>${k.pen ? `<u>+${k.pen}s</u>` : ''}<em>${gap}</em></li>`;
    })
    .join('');
  const fast = karts.filter(k => k.best != null).sort((a, b) => a.best - b.best)[0];
  $('flap').innerHTML = fast
    ? `<small>Fastest</small><b>${esc(fast.code)}</b><em>${fmt(fast.best)}</em>`
    : '';
  const time = fmt(me.t0 == null || state === 'lights' ? 0 : clock - me.t0);
  controls();
  turnArrow();
  $('plate').innerHTML =
    `<b class="pp">${q ? 'Q' : 'P' + pos}</b><span class="who" style="border-color:${colour(me)}"><b>${esc(cfg.name)} <em style="color:${colour(me)}">${cfg.num}</em></b><small>${me.dmg > 0 ? `<u class="dm">Kart damaged ${Math.ceil(me.dmg)} s</u>` : me.pen ? `<u>+${me.pen} s penalty</u>` : me.cuts ? `<u>Track limits ${me.cuts} of 2</u>` : TEAMS[me.team][0]}</small></span><span class="tm"><b>${time}</b><small>Best ${fmt(me.best)}</small></span><span class="sp"><b>${Math.round(me.v * KMH)}</b><small>km/h</small></span>`;
}

// GoKarto: Buttons, tilt steering, keyboard, vibration and turn arrows
let karts = [],
  me,
  state = 'menu',
  clock = 0,
  lights = 0,
  go = 0,
  paused = false,
  grid = [];
const keys = {};
addEventListener('keydown', e => {
  keys[e.key] = 1;
  if (state !== 'menu' && e.key.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => (keys[e.key] = 0));
// arrows stay until the phone actually reports tilt, so nobody is left without steering
let turnsOf = null,
  turnList = [];
function findTurns() {
  turnsOf = T;
  turnList = [];
  const h = T.map(t => Math.atan2(t.x, t.z)),
    wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
    bend = i => wrap(h[mod(i + 3)] - h[mod(i - 3)]) / (6 * DS);
  let cur = null;
  for (let i = 0; i < N + 20; i++) {
    const c = bend(mod(i)),
      sign = Math.abs(c) > 0.011 ? Math.sign(c) : 0;
    if (cur && (sign === -cur.sign || (!sign && i - cur.end > 5) || i - cur.start > 90)) {
      const a = (Math.abs(cur.total) * 180) / Math.PI;
      if (a > 32 && cur.start < N)
        turnList.push({ start: cur.start, end: cur.end % N, angle: a, right: cur.total < 0 });
      cur = null;
    }
    if (sign) {
      if (!cur) cur = { sign, start: i, end: i, total: 0 };
      cur.end = i;
      cur.total += wrap(h[mod(i + 1)] - h[mod(i)]);
    }
  }
}
let arrowWas = '';
function turnArrow() {
  const box = $('turn');
  if (!box || !box.style || !box.firstChild) return;
  if (turnsOf !== T) findTurns();
  let show = null,
    dist = 0;
  if (
    !cfg.noArrows &&
    me &&
    (state === 'race' || state === 'quali') &&
    !(me.stun > 0) &&
    !$('msg').textContent
  ) {
    let best = 1e9;
    for (const t of turnList) {
      const d = mod(t.start - me.i) * DS;
      if (d < best) {
        best = d;
        show = t;
      }
    }
    dist = best;
    if (dist > Math.max(90, me.v * 3) || dist < 6) show = null;
  }
  const key = show ? (show.right ? 'r' : 'l') + (show.angle > 120 ? 2 : show.angle > 65 ? 1 : 0) : '';
  if (key !== arrowWas) {
    arrowWas = key;
    const c = $('corner');
    if (c && c.style) c.style.visibility = key ? 'hidden' : '';
    box.className = key ? 'on' : '';
    if (key) {
      const d = [
        'M34 92V64Q34 48 46 36L58 24M40 22H60V42',
        'M30 92V52Q30 32 50 32H70M58 18l14 14-14 14',
        'M22 92V36Q22 14 46 14T70 36V70M56 58l14 14 14-14'
      ][+key[1]];
      box.firstChild.innerHTML = `<g transform="${key[0] === 'l' ? 'translate(100 0) scale(-1 1)' : ''}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${key[1] === '2' ? '#ff7a5c' : '#ffd23f'}" stroke-width="12"/></g>`;
      box.setAttribute('aria-label', (key[0] === 'l' ? 'Left' : 'Right') + ' turn ahead');
    }
  }
  if (show) box.lastChild.textContent = Math.max(10, Math.round(dist / 10) * 10) + ' m';
}
function controls() {
  const c = (cfg.auto ? 'auto' : '') + (cfg.tilt && tiltSeen ? ' tilt' : '');
  if (c !== ctlNow) {
    ctlNow = c;
    $('hud').className = c;
    for (const k in keys) keys[k] = 0;
    for (const id of 'LRBG') {
      const e = $(id);
      e.classList && e.classList.remove && e.classList.remove('down');
    }
  }
}
function askTilt() {
  const D = window.DeviceOrientationEvent;
  if (D && D.requestPermission) D.requestPermission().catch(() => {});
}
addEventListener(
  'click',
  () => {
    if (cfg.tilt && !tiltSeen) askTilt();
  },
  true
);
if (turned() && document.documentElement && document.documentElement.classList)
  document.documentElement.classList.add('turned');
function controlPicker(box) {
  if (!box) return;
  const draw = () => {
    const two = (key, label, a, b) =>
      `<div class="opt"><span>${label}</span><div class="two"><button type="button" data-k="${key}" data-v="0" aria-pressed="${!cfg[key]}">${a}</button><button type="button" data-k="${key}" data-v="1" aria-pressed="${!!cfg[key]}">${b}</button></div></div>`;
    const mini = cfg.tilt
      ? `<u style="left:8px"></u>${cfg.auto ? '' : '<u class="g" style="right:8px"></u>'}<em>Lean the phone to steer</em>`
      : `<i style="left:8px">&lsaquo;</i><i style="left:34px">&rsaquo;</i>${cfg.auto ? '<u style="right:8px"></u>' : '<u style="right:32px"></u><u class="g" style="right:8px"></u>'}<em>${cfg.auto ? 'Accelerates on its own' : 'Hold the green pedal to go'}</em>`;
    const many = (key, label, list, now) =>
      `<div class="opt"><span>${label}</span><div class="two">${list.map(([v, n]) => `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${String(now) === String(v)}">${n}</button>`).join('')}</div></div>`;
    const extra =
      (cfg.tilt
        ? many(
            'sens',
            'Sensitivity',
            [
              [0.5, '1'],
              [0.75, '2'],
              [1, '3'],
              [1.5, '4'],
              [2.25, '5']
            ],
            cfg.sens
          ) + '<div class="meter" aria-label="Live tilt steering"><i></i><b></b></div>'
        : '') +
      two('noArrows', 'Turn arrows', 'On', 'Off') +
      (HAS_BUZZ
        ? many(
            'buzz',
            'Vibration',
            [
              ['on', 'On'],
              ['off', 'Off']
            ],
            cfg.buzz === false ? 'off' : 'on'
          )
        : '') +
      (turned()
        ? many(
            'flip',
            'Screen',
            [
              ['0', 'Normal'],
              ['1', 'Flipped']
            ],
            turned() === 90 ? '0' : '1'
          )
        : '');
    box.innerHTML =
      two('tilt', 'Steering', 'Buttons', 'Tilt') +
      two('auto', 'Accelerate', 'Pedal', 'Automatic') +
      extra +
      `<div class="mini" aria-hidden="true">${mini}</div>` +
      (cfg.tilt && $('pause') && paused
        ? '<div class="two"><button type="button" data-center style="flex:1">Center tilt steering</button></div>'
        : '');
  };
  box.className = (box.className || '').replace(/ ?ctl\b(?!box)/, '') + ' ctl';
  draw();
  box.onclick = e => {
    const b = e.target.closest && e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.hasAttribute('data-center')) {
      tiltZero = tiltRaw;
      b.textContent = 'Centered';
      return;
    }
    const k = b.getAttribute('data-k'),
      v = b.getAttribute('data-v');
    if (k === 'flip') {
      if ((v === '1') !== (turned() === -90)) window.parent.gkFlip();
      draw();
      return;
    }
    if (k === 'sens') {
      cfg.sens = +v;
      const x = $('sens');
      if (x) x.value = v;
    } else if (k === 'buzz') {
      cfg.buzz = v === 'on';
      buzz(30);
    } else cfg[k] = v === '1';
    try {
      localStorage.gk = JSON.stringify(cfg);
    } catch (x) {}
    const hidden = $(k);
    if (hidden) hidden.checked = cfg[k];
    if (k === 'tilt' && cfg.tilt) {
      askTilt();
      setTimeout(() => (tiltZero = tiltRaw), 900);
    }
    controls();
    draw();
  };
}
// on iOS the web Vibration API doesn't exist at all (even inside the app's own WKWebView), so real
// haptics there have to go through Capacitor's native Haptics plugin instead of navigator.vibrate
const nativeHaptics =
  window.Capacitor && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable('Haptics')
    ? window.Capacitor.Plugins.Haptics
    : null;
const HAS_BUZZ = !!(navigator.vibrate || nativeHaptics);
const buzz = p => {
  if (cfg.buzz === false) return;
  if (nativeHaptics) {
    try {
      if (Array.isArray(p)) {
        // the taptic engine has no on/off-duration API like navigator.vibrate's pattern array,
        // so approximate the rhythm with a timed series of taps instead
        let t = 0;
        p.forEach((ms, n) => {
          if (n % 2 === 0) setTimeout(() => nativeHaptics.impact({ style: 'HEAVY' }).catch(() => {}), t);
          t += ms;
        });
      } else {
        // impact() (UIImpactFeedbackGenerator) is the low-latency API Apple built for quick UI taps;
        // vibrate(duration) spins up a fresh CHHapticEngine every call, which is far too slow for
        // the rapid-fire taps steering/braking buttons produce during a race. LIGHT is barely
        // perceptible through the engine rumble and the grip of actually driving, so steer/brake/
        // accelerate taps go out at MEDIUM or above rather than at the weakest tier.
        nativeHaptics.impact({ style: p > 20 ? 'HEAVY' : 'MEDIUM' }).catch(() => {});
      }
    } catch (e) {}
    return;
  }
  if (navigator.vibrate)
    try {
      navigator.vibrate(p);
    } catch (e) {}
};
const requestAnimationFrameSafe = f => setTimeout(f, 50);
const lean = () => Math.max(-1, Math.min(1, ((tiltRaw - tiltZero) / 25) * cfg.sens));
function wheel() {
  if (cfg.tilt && document.querySelectorAll) {
    const x = lean();
    for (const e of document.querySelectorAll('.meter'))
      if (e.firstChild) {
        e.firstChild.style.left = 50 + x * 47 + '%';
        e.lastChild.textContent = tiltSeen
          ? Math.abs(x) < 0.04
            ? 'Straight'
            : Math.round(Math.abs(x) * 100) + '% ' + (x < 0 ? 'left' : 'right')
          : 'Lean the phone to test';
      }
  }
  requestAnimationFrameSafe(wheel);
}
requestAnimationFrameSafe(wheel);
for (const id of 'LRBG') {
  const el = $(id);
  for (const t of ['touchstart', 'contextmenu', 'selectstart'])
    el.addEventListener(t, e => e.preventDefault(), { passive: false });
}
for (const id of 'LRBG') {
  const el = $(id),
    set = v => e => {
      e.preventDefault();
      keys[id] = v;
      if (v) buzz(12);
      el.classList && el.classList.add && el.classList[v ? 'add' : 'remove']('down');
    };
  el.onpointerdown = set(1);
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = set(0);
}
function turned() {
  try {
    return (window.parent !== window && window.parent.gkTurn) || 0;
  } catch (e) {
    return 0;
  }
}
let tiltRaw = 0,
  tiltZero = 0,
  tiltSeen = false,
  ctlNow = null;
addEventListener('deviceorientation', e => {
  if (e.beta != null) tiltSeen = true;
  const a = turned() || (screen.orientation ? screen.orientation.angle : window.orientation);
  tiltRaw = ((Math.asin(Math.sin(((e.beta || 0) * Math.PI) / 180)) * 180) / Math.PI) * (a === 90 ? 1 : -1);
});

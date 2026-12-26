// GoKarto: Engine, crowd, brakes, music and button sounds
let hitNote = 0,
  shake = 0,
  lit = 0,
  ac,
  out,
  eng,
  rivals = [],
  eg,
  rg,
  cg,
  bg,
  nz,
  sq,
  wg,
  wind,
  roar,
  lastStand = -1,
  amb,
  master,
  mute = cfg.sound === false,
  steer = 0,
  launchPlayed = false;
function node(type, f, dest) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.value = 0;
  o.connect(g);
  g.connect(dest);
  o.start();
  return [o, g];
}
function noise(type, f, vol, loop, q) {
  const s = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = nz;
  s.loop = loop;
  b.type = type;
  b.frequency.value = f;
  if (q) b.Q.value = q;
  g.gain.value = vol;
  s.connect(b);
  b.connect(g);
  g.connect(out);
  s.start();
  if (!loop) {
    g.gain.setValueAtTime(vol, ac.currentTime);
    s.stop(ac.currentTime + 1);
  }
  return g;
}
// Kart engine: an idling loop and an at-speed loop cut from real go-kart recordings (alex_jauk). [unused, loop seconds]
const LOOPS = { a: [0, 3.2], c: [0, 2.6] };
let calm = 0;
// v runs 0 (idling) to about 1 (flat out)
function pitch(e, v, tc) {
  v = Math.max(0, Math.min(1.08, v));
  const u = Math.min(1, v / 0.3),
    mix = u * u * (3 - 2 * u),
    jit = 1 + (Math.random() - 0.5) * 0.008;
  e.layers.forEach((l, n) => {
    to(l.g.gain, n ? Math.sin(mix * 1.5708) : Math.cos(mix * 1.5708), tc);
    to(l.rate, (n ? 0.82 + 0.78 * v : 1 + 1.1 * v) * jit, tc);
  });
}
// seven gears: revs climb through each one and drop on the upshift
const GEARS = [0, 0.17, 0.31, 0.45, 0.59, 0.73, 0.86, 1.25];
const gearOf = r => {
    let g = 0;
    while (g < 6 && r > GEARS[g + 1]) g++;
    return g;
  },
  revs = (r, g) =>
    g
      ? Math.min(1.04, 0.64 + (0.36 * (r - GEARS[g])) / (Math.min(GEARS[g + 1], 1.04) - GEARS[g]))
      : 0.28 + (0.72 * r) / GEARS[1];
let gear = 0,
  shiftAt = 0,
  wasGas = false;
// the crackle from the exhaust when you lift off or change down
// The crowd is a recording mixed from many voices, claps, horns and whistles
function clipPlay(key, vol, loop) {
  const g = ac.createGain();
  g.gain.value = vol;
  g.connect(amb);
  decode(key)
    .then(b => {
      const s = ac.createBufferSource();
      s.buffer = b;
      if (loop) {
        s.loop = true;
        s.loopStart = 0.5;
        s.loopEnd = 14.5;
      }
      s.connect(g);
      s.start(0, loop ? 0.5 : 0);
    })
    .catch(() => {});
  return g;
}
let cheerAt = 0;
function engine() {
  const f = ac.createBiquadFilter(),
    g = ac.createGain(),
    pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  f.type = 'lowpass';
  f.frequency.value = 3000;
  g.gain.value = 0;
  f.connect(g);
  g.connect(pan);
  pan.connect(out);
  const layers = Object.entries(LOOPS).map(([k, [, len]]) => {
    const lg = ac.createGain(),
      l = { g: lg, rate: { setTargetAtTime() {} } };
    lg.gain.value = 0;
    lg.connect(f);
    decode('motor__' + k)
      .then(b => {
        const s = ac.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.loopStart = 0.25;
        s.loopEnd = 0.25 + len;
        s.connect(lg);
        s.start(0, 0.25 + Math.random() * len * 0.9);
        l.rate = s.playbackRate;
      })
      .catch(() => {});
    return l;
  });
  return { layers, f, g, pan };
}
const to = (param, v, tc = 0.07) => param.setTargetAtTime(v, ac.currentTime, tc);
function crowdLoop() {
  return clipPlay('crowd__loop', 0, true);
}
function cheer(vol) {
  if (!ac || ac.currentTime < cheerAt) return;
  cheerAt = ac.currentTime + 6;
  clipPlay('crowd__cheer' + ((Math.random() * 2) | 0), vol);
}
function audio() {
  if (ac) {
    ac.resume();
    return;
  }
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  ac = new A({ latencyHint: 'playback' });
  out = ac.createGain();
  const lim = ac.createWaveShaper(),
    lc = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) {
    const x = i / 512 - 1,
      a = Math.abs(x);
    lc[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.3 * Math.tanh((a - 0.6) / 0.3));
  }
  lim.curve = lc;
  master = lim;
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 90;
  out.connect(hp);
  hp.connect(lim);
  lim.connect(ac.destination);
  amb = ac.createGain();
  amb.connect(hp);
  voice.bus = ac.createGain();
  voice.bus.gain.value = 0.6;
  voice.bus.connect(lim);
  nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = nz.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = engine();
  rivals = [0, 1, 2, 3].map(() => Object.assign(engine(), { k: null }));
  cg = crowdLoop();
  bg = noise('lowpass', 220, 0, true);
  sq = noise('bandpass', 1500, 0, true, 14);
  wg = noise('highpass', 2600, 0, true);
  wind = noise('lowpass', 500, 0, true);
  // a short branded sting the first moment sound unlocks (the player's first tap), rather than
  // trying to autoplay it under the splash where browsers would just block it. Hold the regular
  // menu playlist off the whole time it's playing, so the sting is never heard layered under a song.
  if (!launchPlayed) {
    launchPlayed = true;
    music.nextAt = Infinity;
    decode('sfx__launch')
      .then(buf => {
        // decoding is async, so by the time this resolves the player may have switched
        // music off, or already be racing (menu hidden) - respect both, same as musicWanted()
        if (mute || cfg.music === false || $('menu').style.display === 'none') {
          music.nextAt = 0;
          return;
        }
        const src = ac.createBufferSource(),
          g = ac.createGain();
        src.buffer = buf;
        g.gain.setValueAtTime(0, ac.currentTime);
        g.gain.linearRampToValueAtTime(0.5, ac.currentTime + 0.1);
        g.gain.setTargetAtTime(0, ac.currentTime + buf.duration - 0.6, 0.2);
        src.connect(g);
        g.connect(master);
        src.start();
        music.nextAt = ac.currentTime + buf.duration + 0.3;
      })
      .catch(() => {
        music.nextAt = 0;
      });
  }
}
// button sounds
function uiSound(kind) {
  if (!ac || mute) return;
  const t = ac.currentTime,
    note = (type, f0, f1, at_, len, vol) => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t + at_);
      o.frequency.exponentialRampToValueAtTime(f1, t + at_ + len);
      g.gain.setValueAtTime(0.001, t + at_);
      g.gain.linearRampToValueAtTime(vol, t + at_ + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + at_ + len);
      o.connect(g);
      g.connect(master);
      o.start(t + at_);
      o.stop(t + at_ + len + 0.02);
    };
  if (kind === 'go') {
    note('triangle', 523, 540, 0, 0.09, 0.22);
    note('triangle', 784, 800, 0.07, 0.1, 0.22);
    note('triangle', 1047, 1070, 0.14, 0.22, 0.24);
  } else if (kind === 'back') {
    note('triangle', 620, 330, 0, 0.14, 0.22);
  } else if (kind === 'pick') {
    note('triangle', 520, 880, 0, 0.08, 0.24);
    note('sine', 1320, 1760, 0.04, 0.07, 0.1);
  } else note('square', 1500, 950, 0, 0.045, 0.09);
}
document.addEventListener('pointerdown', () => audio(), true);
document.addEventListener('keydown', () => audio(), { capture: true, once: true });
document.addEventListener(
  'click',
  e => {
    const b = e.target && e.target.closest && e.target.closest('button,input[type=checkbox]');
    if (!b || (b.classList && b.classList.contains('c'))) return;
    audio();
    uiSound(
      b.classList.contains('go') || b.id === 'start' || b.id === 'nx'
        ? 'go'
        : b.id === 'qt'
          ? 'back'
          : b.closest('#teams') || b.getAttribute('data-s')
            ? 'pick'
            : 'tick'
    );
  },
  true
);
document.addEventListener(
  'change',
  e => {
    if (e.target && e.target.tagName === 'SELECT') uiSound('pick');
  },
  true
);
// racing tracks for the menus, the pause screen and the results; one plays all the way through,
// fades out alone, then (after a short silent gap) the next one fades in - never two at once
const TRACKS_M = 3;
let music = { src: null, g: null, i: -1, end: 0, nextAt: 0, busy: false };
function musicStop(fade) {
  const { src, g } = music;
  if (!src) return;
  music.src = null;
  g.gain.cancelScheduledValues(ac.currentTime);
  g.gain.setValueAtTime(g.gain.value, ac.currentTime);
  g.gain.linearRampToValueAtTime(0, ac.currentTime + fade);
  src.stop(ac.currentTime + fade + 0.05);
}
const musicWanted = () =>
  ac && ac.state === 'running' && !mute && cfg.music !== false && $('menu').style.display !== 'none';
function musicTick() {
  if (!ac) return;
  if (!musicWanted()) {
    musicStop(0.3);
    music.nextAt = 0;
    return;
  }
  if (music.busy) return;
  if (music.src) {
    // still playing: let it run until it's nearly done, then fade it out alone
    if (ac.currentTime >= music.end - 1.3) {
      musicStop(1.2);
      music.nextAt = ac.currentTime + 1.2 + 1.4; // the fade plus a brief silent gap
    }
    return;
  }
  if (ac.currentTime < music.nextAt) return;
  let i = Math.floor(Math.random() * TRACKS_M);
  if (i === music.i) i = (i + 1) % TRACKS_M;
  const data = VOX['music__' + i];
  if (!data) return;
  music.busy = true;
  const raw = atob(data),
    bytes = new Uint8Array(raw.length);
  for (let n = 0; n < raw.length; n++) bytes[n] = raw.charCodeAt(n);
  ac.decodeAudioData(
    bytes.buffer,
    buf => {
      music.busy = false;
      if (!musicWanted() || music.src) return;
      const src = ac.createBufferSource(),
        g = ac.createGain();
      src.buffer = buf;
      g.gain.setValueAtTime(0, ac.currentTime);
      g.gain.linearRampToValueAtTime(0.42, ac.currentTime + 1.2);
      src.connect(g);
      g.connect(master);
      src.start();
      Object.assign(music, { src, g, i, end: ac.currentTime + buf.duration });
    },
    () => {
      music.busy = false;
      music.nextAt = ac.currentTime + 2;
    }
  );
}
setInterval(musicTick, 250);
function tone(f, len) {
  if (!ac) return;
  const [o, g] = node('sine', f, out),
    t = ac.currentTime;
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.stop(t + len);
}
// each kart keeps its own engine note, so you can tell them apart from yours
const RIVAL_TUNE = [0.84, 1.13, 0.91, 1.2, 0.78, 1.06, 0.96];
let whooshAt = 0;
function whoosh(side, strength) {
  if (ac.currentTime < whooshAt) return;
  whooshAt = ac.currentTime + 0.45;
  const t = ac.currentTime,
    src = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  src.buffer = nz;
  f.type = 'bandpass';
  f.Q.value = 1.1;
  f.frequency.setValueAtTime(1800, t);
  f.frequency.exponentialRampToValueAtTime(420, t + 0.5);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(strength, t + 0.14);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
  if (p.pan) {
    p.pan.setValueAtTime(side * 0.3, t);
    p.pan.linearRampToValueAtTime(side * 0.9, t + 0.5);
  }
  src.connect(f);
  f.connect(g);
  g.connect(p);
  p.connect(out);
  src.start(t, Math.random());
  src.stop(t + 0.6);
}
function mixRivals() {
  const RANGE = 60,
    fx = Math.sin(me.h),
    fz = Math.cos(me.h),
    others = karts.filter(k => k !== me).map(k => ({ k, d: Math.hypot(k.x - me.x, k.z - me.z) }));
  // a kart crossing from in front of you to behind, or the other way, close alongside
  for (const { k, d } of others) {
    const dx = k.x - me.x,
      dz = k.z - me.z,
      ahead = dx * fx + dz * fz > 0,
      fast = Math.abs(k.v - me.v);
    if (k.wasAhead !== undefined && k.wasAhead !== ahead && d < 9 && fast > 1.5 && state === 'race')
      whoosh(-dx * fz + dz * fx > 0 ? 1 : -1, (cfg.eng ?? 0.8) * Math.min(0.2, 0.07 + fast * 0.007));
    k.wasAhead = ahead;
  }
  const close = others
    .filter(a => a.d < RANGE)
    .sort((a, b) => a.d - b.d)
    .slice(0, rivals.length);
  for (const r of rivals)
    if (r.k && !close.some(a => a.k === r.k)) {
      r.k = null;
      to(r.g.gain, 0, 0.12);
    }
  close.forEach((a, n) => {
    let r = rivals.find(r => r.k === a.k);
    if (!r) {
      r = rivals.find(r => !r.k);
      if (!r) return;
      r.k = a.k;
    }
    const o = a.k,
      dx = o.x - me.x,
      dz = o.z - me.z,
      d = a.d || 1,
      closing = ((me.v * fx - o.v * Math.sin(o.h)) * dx + (me.v * fz - o.v * Math.cos(o.h)) * dz) / d,
      tune = RIVAL_TUNE[karts.indexOf(o) % RIVAL_TUNE.length];
    const x = Math.min(1, o.v / VMAX);
    pitch(r, x * tune * (1 + Math.max(-0.2, Math.min(0.2, closing / 55))), 0.05);
    // loud and bright close by, fading smoothly with distance; the nearest kart leads so a pack never swamps your own
    const near = Math.min(1, (RANGE - d) / 20) / (1 + (d / 17) ** 2);
    to(r.f.frequency, 1500 + 3600 * near, 0.1);
    to(r.g.gain, (cfg.eng ?? 0.8) * [0.76, 0.46, 0.32, 0.24][n] * (1 - 0.15 * calm) * near, 0.08);
    if (r.pan.pan) to(r.pan.pan, Math.max(-0.85, Math.min(0.85, (-dx * fz + dz * fx) / 8)), 0.1);
  });
}
let soundAt = 0;
// a real tyre-screech sample, looped and pitch-varied with brake intensity - falls back to synthesized
// noise if the clip hasn't decoded yet (or can't), so braking never goes silent
function brakeClipLoop() {
  const g = ac.createGain();
  g.gain.value = 0;
  g.connect(out);
  decode('sfx__brake')
    .then(b => {
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.loopStart = 0;
      s.loopEnd = b.duration;
      s.playbackRate.value = 0.92;
      s.connect(g);
      s.start(0, Math.random() * b.duration);
      g.rate = s.playbackRate;
    })
    .catch(() => {});
  return g;
}
let skid = null,
  skidNear = null,
  skidFallback = null,
  skidNearFallback = null,
  skidAt = 0;
function brakeSound() {
  if (!skid) {
    skid = brakeClipLoop();
    skidNear = brakeClipLoop();
    skidFallback = noise('bandpass', 1150, 0, true, 11);
    skidNearFallback = noise('bandpass', 1450, 0, true, 11);
  }
  const now = ac.currentTime,
    dt = Math.min(0.2, now - skidAt) || 0.05;
  skidAt = now;
  const racing = state === 'race' || state === 'quali' || mp.live;
  const mine =
    racing && (keys.B || keys.ArrowDown) && !(me.stun > 0) && me.v > VMAX * 0.3
      ? Math.min(1, (me.v / VMAX - 0.3) * 2.2)
      : 0;
  to(skid.gain, mine * 1.5, mine ? 0.03 : 0.09);
  // the synthesized layer stands in only until the sample has decoded, then stays silent
  to(skidFallback.gain, skid.rate ? 0 : mine * 1.1, mine ? 0.03 : 0.09);
  if (skid.rate) to(skid.rate, 0.85 + mine * 0.22, 0.1);
  let near = 0;
  for (const k of karts) {
    if (k === me) continue;
    const drop = ((k.pv ?? k.v) - k.v) / dt;
    k.pv = k.v;
    if (drop > 9 && drop < 90 && k.v > VMAX * 0.28 && !(k.stun > 0)) k.brk = now + 0.22;
    if (racing && k.brk > now) {
      const d = Math.hypot(k.x - me.x, k.z - me.z);
      if (d < 40) near = Math.max(near, (1 - d / 40) * Math.min(1, (k.v / VMAX) * 1.6));
    }
  }
  to(skidNear.gain, near * 0.9, near ? 0.04 : 0.1);
  to(skidNearFallback.gain, skidNear.rate ? 0 : near * 0.7, near ? 0.04 : 0.1);
  if (skidNear.rate) to(skidNear.rate, 0.88 + near * 0.3, 0.1);
}
function sound() {
  if (!ac || ac.currentTime < soundAt) return;
  soundAt = ac.currentTime + 0.05;
  const on = state !== 'menu' && !paused && me;
  to(out.gain, (on || podiumOn) && !mute ? 0.95 : 0, 0.12);
  to(amb.gain, (on || podiumOn) && !mute ? (performance.now() < voice.until ? 0.45 : 1) : 0, 0.25);
  if (podiumOn) {
    for (const g of [
      eng.g,
      ...rivals.map(r => r.g),
      sq,
      wg,
      wind,
      bg,
      ...(skid ? [skid, skidNear, skidFallback, skidNearFallback] : [])
    ])
      to(g.gain, 0);
    to(cg.gain, 0.55, 0.4);
  }
  if (!on) return;
  const r = Math.min(1, me.v / VMAX),
    gas =
      state === 'lights'
        ? keys.G || keys.ArrowUp
        : keys.G || keys.ArrowUp || (cfg.auto && !keys.B && !keys.ArrowDown);
  {
    const revving = state === 'lights' && gas,
      rev = revving ? 0.5 + Math.random() * 0.1 : r;
    pitch(eng, rev, revving ? 0.09 : 0.07);
    // held flat out, the note settles to a soft, muffled hum so it never grates; any lift or gear change brings it back
    calm = Math.max(0, Math.min(1, calm + (gas && r > 0.8 ? 0.022 : -0.12)));
    const vol = cfg.eng ?? 0.8;
    to(eng.f.frequency, gas ? 3200 + rev * 1800 - 1400 * calm : 1900 + rev * 1200, 0.12);
    to(eng.g.gain, vol * (gas ? 0.8 - 0.22 * calm : 0.55), 0.1);
  }
  mixRivals();
  brakeSound();
  const sd = Math.min(99, ...stands.map(p => Math.hypot(p.x - me.x, p.z - me.z))),
    steer = keys.L || keys.R || keys.ArrowLeft || keys.ArrowRight;
  const close = Math.max(0, Math.min(1, 1 - (sd - 18) / 45));
  to(cg.gain, 0.035 + 0.17 * close, 0.5);
  const at_ = stands.findIndex(p => Math.hypot(p.x - me.x, p.z - me.z) < 26);
  if (at_ >= 0 && at_ !== lastStand && me.v > 12) {
    lastStand = at_;
    cheer(0.3);
  }
  to(bg.gain, Math.abs(me.off) > W + 1 && me.v > 5 ? 0.18 : 0);
  to(sq.gain, 0);
  to(wg.gain, env.wet ? 0.035 + r * 0.05 : 0, 0.2);
  to(wind.gain, r * r * 0.09);
}

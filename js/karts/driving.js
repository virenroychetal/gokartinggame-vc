// GoKarto: How your kart and the computer drivers move
// most races start clean; only sometimes does the grid bunch up and scrap at the first corner
let startCaution = true;
function drive(k, dt) {
  const left = keys.L || keys.ArrowLeft,
    right = keys.R || keys.ArrowRight,
    brake = keys.B || keys.ArrowDown;
  let st = (right ? 1 : 0) - (left ? 1 : 0);
  if (cfg.tilt && !st) st = Math.max(-1, Math.min(1, ((tiltRaw - tiltZero) / 25) * cfg.sens));
  const spun = k.stun > 0;
  if (spun) {
    k.stun -= dt;
    st = 0;
    k.v = Math.max(0, k.v - 18 * dt);
  }
  const gas = !spun && (keys.G || keys.ArrowUp || (cfg.auto && !brake)),
    off = Math.abs(k.off) > W + 1.6;
  let draft = karts.some(
    o => o !== k && o.prog - k.prog > 2 && o.prog - k.prog < 20 && Math.abs(o.off - k.off) < 2
  );
  const top =
    (off ? 17 : VMAX * (env.wet ? 0.93 : 1) * (draft ? 1.07 : 1)) *
    (k.dmg > 0 ? 0.74 : 1) *
    (1 - 0.8 * grade(k.prog / DS));
  if (brake) k.v -= (34 + 12 * Math.min(1, k.v / VMAX)) * grip * dt;
  else if (gas && k.v < top) k.v += 27 * (env.wet ? 0.82 : 1) * (1 - k.v / (top * 1.12)) * dt;
  else k.v -= 5 * dt;
  if (k.v > top) k.v -= (off ? 25 : 6) * dt;
  k.v = Math.max(0, k.v);
  steer += (st - steer) * Math.min(1, dt * (env.wet ? 4.5 : 14));
  const turn = Math.min(k.v / 9, 1) * Math.min(2, (45 * grip) / Math.max(k.v, 1));
  k.h -= steer * turn * dt;
  k.x += (Math.sin(k.h) * k.v + (k.kx || 0)) * dt;
  k.z += (Math.cos(k.h) * k.v + (k.kz || 0)) * dt;
  const damp = Math.exp(-5 * dt);
  k.kx = (k.kx || 0) * damp;
  k.kz = (k.kz || 0) * damp;
  if (k.dmg > 0) k.dmg -= dt;
  let best = 1e9,
    bi = k.i;
  for (let d = -12; d <= 12; d++) {
    const i = mod(k.i + d),
      q = (P[i].x - k.x) ** 2 + (P[i].z - k.z) ** 2;
    if (q < best) {
      best = q;
      bi = i;
    }
  }
  let d = bi - k.i;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  k.prog += d * DS;
  k.i = bi;
  k.off = (k.x - P[bi].x) * -T[bi].z + (k.z - P[bi].z) * T[bi].x;
  fence(k, bi);
}
function bot(k, dt) {
  const ahead = karts.find(
    o => o !== k && o.prog - k.prog > 0 && o.prog - k.prog < 11 && Math.abs(o.off - k.off) < 2.8
  );
  const lv = level(),
    ref = mp.on ? mpPace() : me,
    gap = ref && (state === 'race' || mp.live) && k.done == null ? ref.prog - k.prog : 0,
    band =
      gap > 8
        ? 1 + lv.chase * Math.min(1, (gap - 8) / 90)
        : gap < -25
          ? 1 - lv.wait * Math.min(1, (-gap - 25) / 120)
          : 1;
  let target =
    Math.min(SP[mod(k.i + 3)] * k.skill, VMAX * (env.wet ? 0.93 : 1) * lv.top * (k.skill / lv.pace)) *
    band *
    (1 - 0.8 * grade(k.prog / DS));
  if (ahead) {
    // right off the line everyone is bunched nose-to-tail; darting sideways then is what causes the pileups.
    // most races, hold your line until the grid has spread out - some races, let the old eager swerve stand.
    const settled = state !== 'race' || clock > 2.2 || !startCaution;
    if (settled && !(k.dodge > clock)) {
      k.lane = ahead.off > 0 ? ahead.off - 3.5 : ahead.off + 3.5;
      k.dodge = clock + 1.5;
    }
    if (ahead.prog - k.prog < 5.8)
      target = Math.min(target, ahead.v * (ahead.prog - k.prog < 4.3 ? 0.94 : 1));
  } else if (Math.random() < dt * 0.15) k.lane = Math.random() * 6 - 3;
  if (k.stun > 0) {
    k.stun -= dt;
    target = 0;
  }
  if (k.dmg > 0) {
    k.dmg -= dt;
    target *= 0.8;
  }
  k.v += Math.max(
    -lv.brake * grip * dt,
    Math.min(lv.acc * (env.wet ? 0.82 : 1) * (1 - 0.45 * Math.min(1, k.v / (VMAX * 1.1))) * dt, target - k.v)
  );
  k.prog += k.v * dt;
  k.i = mod(k.prog / DS);
  let slideTo = Math.max(-3 * dt, Math.min(3 * dt, k.lane - k.off));
  if (
    slideTo &&
    karts.some(
      o =>
        o !== k &&
        Math.abs(o.prog - k.prog) < 4.2 &&
        (o.off - k.off) * slideTo > 0 &&
        Math.abs(o.off - k.off) < 3
    )
  )
    slideTo = 0;
  k.off += slideTo;
  k.off += (k.slide || 0) * dt;
  k.slide = (k.slide || 0) * Math.exp(-5 * dt);
  k.off = Math.max(
    -Math.min(W + Math.min(1.4, M - 1), wallOf(k.i, -1) - 1.5),
    Math.min(W + Math.min(1.4, M - 1), wallOf(k.i, 1) - 1.5, k.off)
  );
  const s = k.prog / DS,
    p = at(s, k.off),
    n = at(s + 2, k.off);
  k.x = p.x;
  k.z = p.z;
  k.h = Math.atan2(n.x - p.x, n.z - p.z);
}
function laps(k) {
  const n = Math.floor(k.prog / LEN);
  if (k.t0 === null) {
    if (k.prog >= 0) k.t0 = clock;
    return;
  }
  if (n > k.lap) {
    const t = clock - k.t0;
    k.best = k.best == null ? t : Math.min(t, k.best);
    k.t0 = clock;
    k.lap = n;
    if ((state === 'race' || state === 'done' || mp.live) && n >= cfg.laps && k.done == null) k.done = clock;
  }
}

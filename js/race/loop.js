// GoKarto: Runs the game frame by frame and keeps it smooth
let last = 0,
  rush = 0;
const look = new V();
// speed streaks round the edges of the screen
function streaks(r, now) {
  const e = $('rush');
  if (!e || !e.style) return;
  const o = Math.max(0, (r - 0.45) / 0.55);
  e.style.opacity = (o * 0.85).toFixed(2);
  if (o > 0) e.style.transform = `rotate(${(Math.floor(now / 45) * 47) % 360}deg)`;
}
let paceT = 0,
  paceN = 0,
  paceGood = 0,
  paceTop = 9,
  paceTry = null,
  paceHold = 0;
function pacing(raw) {
  if (document.hidden || state === 'menu' || (state === 'lights' && clock < -1)) {
    paceT = paceN = 0;
    return;
  }
  if (raw > 1) return;
  paceT += raw;
  paceN++;
  if (paceT < 2) return;
  const fps = Math.round(paceN / paceT);
  mp.fps = fps;
  paceT = paceN = 0;
  const now = R.getPixelRatio ? R.getPixelRatio() : 1;
  const top = Math.min(paceTop, sharpest()),
    low = Math.min(matchMedia('(pointer:coarse)').matches ? 1.5 : 1, top);
  if (paceTry) {
    const was = paceTry;
    paceTry = null;
    if (fps < was.fps * 1.12) {
      R.setPixelRatio(was.ratio);
      paceHold = 30;
      return;
    }
  }
  if (paceHold > 0) {
    paceHold--;
    return;
  }
  if (fps < 38 && now > low) {
    paceTry = { fps, ratio: now };
    R.setPixelRatio(Math.max(low, now - 0.2));
    if (paceGood < 0) paceTop = Math.max(low, now - 0.2);
    paceGood = 0;
  } else if (fps >= 55 && now < top) {
    if (++paceGood >= 3) {
      R.setPixelRatio(Math.min(top, now + 0.15));
      paceGood = -4;
    }
  } else paceGood = paceGood < 0 ? Math.min(0, paceGood + 1) : 0;
}
function step(dt) {
  if (
    state !== 'menu' &&
    (mp.live || (!paused && !matchMedia('(orientation:portrait) and (pointer:coarse)').matches))
  ) {
    clock += dt;
    if (state === 'lights') {
      const n = Math.max(0, Math.min(5, Math.floor(clock)));
      if (n > lit) {
        lit = n;
        tone(440, 0.18);
      }
      $('msg').textContent = clock < 0 ? cfg.name + ', ' + TEAMS[cfg.team][0] : '';
      if (clock >= go) {
        state = 'race';
        clock = 0;
        karts.forEach(k => (k.t0 = 0));
        $('msg').textContent = 'Lights out!';
        tone(880, 0.7);
        cheer(0.32);
        say('start', 3);
      }
    } else {
      for (const k of karts) {
        if (k.net) {
          netStep(k, dt);
          continue;
        }
        k.isMe && state !== 'done' ? drive(k, dt) : bot(k, dt);
        hitObstacles(k);
        limits(k);
        laps(k);
      }
      moveFlying(dt);
      fxStep(dt);
      collide();
      karts.forEach(pose);
      karts.forEach(k => rollWheels(k, dt));
      $('msg').textContent =
        me.stun > 0
          ? 'Big hit!'
          : clock < noteUntil
            ? note
            : state === 'race' && clock < 1.5
              ? 'Lights out!'
              : '';
      if (state === 'race') commentate();
      else if (state === 'quali') qualiTalk();
      if (state === 'quali' && me.lap >= cfg.q) endQuali();
      else if (state === 'race' && me.done != null) celebrate();
      else if (state === 'done') {
        doneT += dt;
        if (doneT > 5.5) finish();
      }
    }
    if (state === 'done') $('msg').textContent = '';
    else if (state !== 'menu') hud();
  }
  // run every frame, even back in the menu, so the arrow hides itself the moment you quit
  // instead of being stuck on screen at whatever it last showed mid-race
  turnArrow();
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.max(0, (now - last) / 1000),
    dt = Math.min(mp.live ? 0.08 : 0.033, raw);
  last = now;
  pacing(raw);
  if (R.domElement.clientWidth !== innerWidth || R.domElement.clientHeight !== innerHeight) {
    R.setPixelRatio(sharpest());
    R.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  }
  if (mp.live) {
    let left = Math.min(0.25, raw);
    while (left > 1e-4) {
      const d = Math.min(left, 0.034);
      step(d);
      mpTick(d);
      left -= d;
    }
  } else step(dt);
  const k = me || { x: P[0].x, z: P[0].z, h: Math.atan2(T[0].x, T[0].z), v: 0 },
    f = new V(Math.sin(k.h), 0, Math.cos(k.h));
  const pace =
    me && state !== 'menu' && state !== 'done' ? Math.max(0, Math.min(1, (k.v - 8) / (VMAX * 0.94 - 8))) : 0;
  rush += (pace - rush) * Math.min(1, dt * 3);
  const on = me && state !== 'menu',
    ky = on ? hgt(me.prog / DS) : 0,
    back = on ? hgt((me.prog - 8) / DS) : 0,
    ahead = on ? hgt((me.prog + 9) / DS) : 0,
    want = new V(k.x, Math.max(back, ky - 1.2) + 3.8 - 1.45 * rush, k.z).addScaledVector(
      f,
      -7.5 + 1.9 * rush + (me && state !== 'menu' ? Math.max(0, k.v) * (1 / (9 + 9 * rush) - dt / 2) : 0)
    );
  cam.position.lerp(want, me ? 1 - Math.exp(-(9 + 9 * rush) * dt) : 1);
  if (me && state !== 'menu' && BR) camKeep(k);
  look.set(k.x, ky + (ahead - ky) * 0.45 + 1.4, k.z).addScaledVector(f, 6);
  cam.position.x += (Math.random() - 0.5) * shake;
  cam.position.y += (Math.random() - 0.5) * shake;
  shake = Math.max(0, shake - dt * 2.5);
  sound();
  updateGuide();
  if (state === 'done') celeDraw(dt);
  cam.lookAt(look);
  cam.fov = 60 + 28 * rush;
  if (rush > 0.65 && !paused) {
    const buzz = (rush - 0.65) * 0.11;
    cam.position.x += (Math.random() - 0.5) * buzz;
    cam.position.y += (Math.random() - 0.5) * buzz * 0.7;
  }
  streaks(state === 'menu' || paused ? 0 : rush, now);
  anim.forEach(a => a(now / 1000));
  startLamps.forEach((l, i) => {
    const on = state === 'lights' && i < lit;
    l.material.color.set(on ? 0xff2a1a : 0x2a0a0a);
    l.glow.visible = on;
  });
  weather(dt);
  if (state === 'menu') (podiumOn ? podiumStage : stage)(now / 1000, dt);
  else {
    cam.clearViewOffset();
    if (state === 'lights' && clock < 0) {
      const a = k.h + clock * 0.9,
        r = 7.5 - clock;
      cam.position.set(k.x - Math.sin(a) * r, ky + 3.8 - clock * 0.8, k.z - Math.cos(a) * r);
      cam.lookAt(k.x, ky + 1, k.z);
    } else if (state === 'done') {
      if (!cineCam(k, ky, dt)) {
        const a = k.h + 0.5 + (doneT - 8) * 0.42,
          r = 6.8 - Math.min(1.6, Math.max(0, doneT - 8) * 0.6);
        cam.position.set(k.x - Math.sin(a) * r, ky + 2.5, k.z - Math.cos(a) * r);
        camKeep(k);
        cam.lookAt(k.x, ky + 1.15, k.z);
        cam.fov = 52;
      }
    }
  }
  cam.updateProjectionMatrix();
  R.render(state === 'menu' ? studio : scene, cam);
}

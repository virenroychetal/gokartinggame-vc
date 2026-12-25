// GoKarto: Chooses what the commentator says and when
let radioBuf = null;
function beep() {
  if (!ac || mute) return;
  const play = b => {
    const n = ac.createBufferSource(),
      g = ac.createGain();
    n.buffer = b;
    g.gain.value = 0.9;
    n.connect(g);
    g.connect(voice.bus || ac.destination);
    n.start();
  };
  if (radioBuf) return play(radioBuf);
  const u = Uint8Array.from(atob(RADIO), c => c.charCodeAt(0));
  ac.decodeAudioData(
    u.buffer,
    b => {
      radioBuf = b;
      play(b);
    },
    () => {}
  );
}
function hush() {
  voice.token++;
  voice.next = voice.now = null;
  voice.until = 0;
  const s = voice.src;
  voice.src = null;
  if (s && ac) {
    s.g.gain.setTargetAtTime(0, ac.currentTime, 0.03);
    s.n.stop(ac.currentTime + 0.15);
  }
}
async function speak(item) {
  const t = ++voice.token;
  voice.now = item;
  voice.until = performance.now() + 9000;
  let radio = false;
  for (const c of item.clips) {
    let buf;
    try {
      buf = await decode(c.key);
    } catch (e) {
      continue;
    }
    if (t !== voice.token) return;
    const isRadio = c.who === 'eng' || c.who === 'drv';
    if (isRadio !== radio) {
      radio = isRadio;
      beep();
      await new Promise(r => setTimeout(r, 560));
      if (t !== voice.token) return;
    }
    const n = ac.createBufferSource(),
      g = ac.createGain();
    n.buffer = buf;
    g.gain.value = c.who === 'analyst' ? 0.85 : 0.95;
    n.connect(g);
    g.connect(voice.bus);
    voice.src = { n, g };
    voice.until = performance.now() + buf.duration * 1000 + 400;
    await new Promise(r => {
      n.onended = r;
      n.start();
    });
    if (t !== voice.token) return;
    voice.used.add(c.key);
  }
  if (radio) beep();
  voice.now = voice.src = null;
  voice.until = performance.now() + 250;
  const q = voice.next;
  voice.next = null;
  if (q && performance.now() - q.at < (q.pri > 2 ? 7000 : 3000)) speak(q);
}
function say(ids, pri = 1) {
  if (cfg.commentary === false || mute || !ac || !voice.bus) return;
  const clips = [].concat(ids).map(clip).filter(Boolean);
  if (!clips.length || (pri < 2 && [].concat(ids).some((id, i) => spent(id)))) return;
  const item = { clips, pri, at: performance.now() },
    cur = voice.now;
  if (!cur) {
    speak(item);
    return;
  }
  if (pri > cur.pri && pri > 1) {
    hush();
    speak(item);
    return;
  }
  if (pri > 1 && (!voice.next || pri >= voice.next.pri)) voice.next = item;
}
const order = () => [...karts].sort((a, b) => (a.done ?? 1e9) - (b.done ?? 1e9) || b.prog - a.prog),
  pickLine = a => a[(Math.random() * a.length) | 0];
const gapTo = (a, b) => (Math.max(0, a.prog - b.prog) / Math.max(15, b.v)).toFixed(1),
  team = k => TEAMS[k.team][0];
function commentate() {
  if (clock < story.next) return;
  story.next = clock + 0.6;
  const o = order(),
    i = o.indexOf(me),
    pos = i + 1,
    lead = o[0],
    ahead = o[i - 1],
    behind = o[i + 1];
  if (!story.pos) {
    Object.assign(story, {
      pos,
      seen: pos,
      held: 0,
      lead,
      lap: 0,
      best: 1e9,
      battle: 8,
      idle: 0,
      turn: 0,
      opening: 0
    });
    return;
  }
  if (story.opening < 2 && clock > 5 + story.opening * 7) {
    say(['start2', 'lap1'][story.opening], story.opening ? 1 : 2);
    story.opening++;
  }
  // a place change is called once it has lasted a second, so a squabble is not called five times
  if (pos !== story.seen) {
    story.seen = pos;
    story.held = clock;
  }
  const fast = o.filter(k => k.best != null).sort((a, b) => a.best - b.best)[0];
  if (lead.lap > story.lap) {
    story.lap = lead.lap;
    for (const k of voice.used) if (/^(eng|drv)__/.test(k)) voice.used.delete(k);
    const left = cfg.laps - lead.lap;
    if (left === 1) {
      say(['final', 'finalwhy'], 3);
      return;
    }
    if (left > 1 && left < 10) {
      say(`togo#${left - 2}`, 2);
      return;
    }
  }
  if (pos !== story.pos && clock - story.held > 1 && clock > 6) {
    const gain = story.pos - pos;
    story.pos = pos;
    if (gain > 0)
      say(
        pos === 1
          ? ['lead']
          : gain > 2
            ? ['pack', `pos#${pos - 2}`]
            : ['up', `pos#${pos - 2}`, ...(Math.random() < 0.35 ? ['upwhy'] : [])],
        2
      );
    else say(Math.random() < 0.4 ? ['down', 'downwhy'] : ['down'], 2);
  } else if (lead !== story.lead && !lead.isMe && clock > 8) say(`newlead:${lead.name}`, 2);
  else if (fast && fast.best < story.best - 0.05) {
    story.best = fast.best;
    say(fast.isMe ? 'fast' : `fast:${fast.name}`, 2);
  } else if (
    ((ahead && ahead.prog - me.prog < 6) || (behind && me.prog - behind.prog < 5)) &&
    clock > story.battle
  ) {
    story.battle = clock + 14;
    say(Math.random() < 0.5 ? ['battle', 'battlewhy'] : ['battle'], 2);
  } else if (!voice.now && clock - story.idle > 5) {
    const turn = story.turn++ % 4,
      gap = ahead ? +gapTo(ahead, me) : 0,
      late = ['reply', ...(env.wet ? ['replywet'] : [])];
    if (turn % 2 === 0) {
      const msg =
        behind && +gapTo(me, behind) < 0.6
          ? 'behind'
          : !ahead
            ? 'clear'
            : gap < 0.6
              ? 'gapclose'
              : gap < 2
                ? 'gapmid'
                : 'gapfar';
      say([msg, pickLine(late)], 1);
    } else
      say(
        turn === 1
          ? pos === 1
            ? 'leading'
            : env.wet
              ? 'colourwet'
              : 'colour'
          : pickLine(['colour', 't' + cfg.track, env.time, env.wet ? 'colourwet' : 'colour']),
        1
      );
  }
  if (voice.now) story.idle = clock;
  story.lead = lead;
}
function qualiTalk() {
  if (voice.now) {
    story.quiet = clock;
    return;
  }
  if (clock - (story.quiet || 0) < 5) return;
  story.quiet = clock;
  const n = (story.turn = (story.turn || 0) + 1);
  say(n % 3 === 0 ? ['qradio', 'reply'] : env.wet && n % 2 ? 'qfill_wet' : 'qfill');
}

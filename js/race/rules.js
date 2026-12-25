// GoKarto: Track limits, penalties, crashes and contact
function limits(k) {
  if (state !== 'race' || k.done != null) return;
  const o = Math.abs(k.off);
  if (!k.out && o > W + 1.6) {
    k.out = true;
    k.cuts = (k.cuts || 0) + 1;
    const penalty = k.cuts > 2;
    if (penalty) k.pen = (k.pen || 0) + 2;
    if (k === me) {
      note = penalty ? '2 second penalty' : `Track limits warning ${k.cuts} of 2`;
      noteUntil = clock + 2.5;
      tone(penalty ? 220 : 520, 0.35);
      say(
        penalty ? ['penalty', 'rpen', 'rpenreply'] : k.cuts === 2 ? ['warn2', 'rwarn2'] : ['warn1', 'rwarn'],
        3
      );
    }
  } else if (k.out && o < W + 0.6) k.out = false;
}
function crash(k, hit, side, squareness = 1) {
  if (k.cool > clock || hit < 3) return;
  fxY = hgt(k.prog / DS);
  k.cool = clock + 1;
  const L = tier();
  k.v *= 1 - [0.15, 0.3, 0.5][L] * Math.min(1, hit / 15);
  const square = Math.max(0, squareness),
    hard = hit > [20, 13, 8][L],
    // a hard, square, front-on hit spins you out; an equally hard but glancing/sideways one just scrubs speed
    big = hard && square > 0.5;
  k.wob = Math.min(1, hit / 14);
  if (big) {
    k.stun = k.dur = [0.6, 1.2, 2][L];
    k.dir = side || (Math.random() < 0.5 ? 1 : -1);
    k.hop = 0.5;
    k.dmg = k.dur + [2, 3.5, 5][L];
    debris(k, k === me ? 12 : 7);
    smoke(k.x, 0.6, k.z, k === me ? 12 : 8, 1.2);
    spawn('glow', k.x, 0.8, k.z, 0, 0, 0, 0.15);
    if (state === 'race' && (k === me || Math.abs(k.prog - me.prog) < 60 || order().indexOf(k) < 8))
      say(k === me ? ['myspin', 'spinwhy'] : `spin:${k.name}`, k === me ? 3 : 2);
  } else if (hard) {
    // glancing hit: still a real knock - scrubs speed and kicks the car sideways - just no spin
    k.v *= 1 - Math.min(0.55, 0.22 + hit / 45);
    k.dmg = Math.max(k.dmg || 0, 0.5 + hit / 40);
    const s = side || (Math.random() < 0.5 ? 1 : -1);
    knock(k, Math.cos(k.h) * s, -Math.sin(k.h) * s, Math.min(7, hit * 0.3));
    debris(k, k === me ? 8 : 5);
    smoke(k.x, 0.5, k.z, k === me ? 7 : 4, 0.9);
  } else if (hit > 6) debris(k, 3);
  if (k === me) {
    shake = big ? 1.6 : Math.min(1.1, 0.25 + hit / 22);
    if (big) {
      flash();
      hitNote = clock + 1.6;
    }
    crunch(hit, big);
    buzz(big ? [120, 60, 200] : hard ? [90, 70] : 60);
  } else if (me && Math.hypot(k.x - me.x, k.z - me.z) < 18) crunch(hit * 0.5, false);
}
// bodywork crunch: a low thump, a burst of rattle and, on a big one, a long scrape
function crunch(hit, big) {
  if (!ac) return;
  const v = Math.min(0.42, 0.08 + hit / 60),
    end = (g, len) => g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + len);
  end(noise('lowpass', big ? 520 : 380, v * 1.2, false), big ? 0.5 : 0.22);
  end(noise('bandpass', 1700 + Math.random() * 600, v * 0.6, false, 3), big ? 0.3 : 0.12);
  if (big) {
    end(noise('bandpass', 3400, v * 0.25, false, 6), 0.9);
    thud(120, v);
  }
}
function shove(k, x, z) {
  if (k === me) {
    k.x += x;
    k.z += z;
  } else k.off += x * -T[k.i].z + z * T[k.i].x;
}
// every kart is a solid rectangle the size of the one you see, turned the way it is drawn (spins included)
const HALF_W = 1.29,
  HALF_L = 1.86;
function body(k) {
  const h = k.h + (k.stun > 0 ? (((k.dir || 1) * k.stun) / k.dur) * Math.PI * 2 : 0),
    fx = Math.sin(h),
    fz = Math.cos(h);
  return { fx, fz, x: k.x + fx * 0.12, z: k.z + fz * 0.12 };
}
// shortest way to pull two rectangles apart: direction from a to b, and how deep they are
function overlap(a, b) {
  const A = body(a),
    B = body(b),
    dx = B.x - A.x,
    dz = B.z - A.z;
  let depth = 1e9,
    nx = 0,
    nz_ = 0;
  for (let n = 0; n < 4; n++) {
    const o = n < 2 ? A : B,
      ux = n % 2 ? o.fz : o.fx,
      uz = n % 2 ? -o.fx : o.fz,
      reach = q => HALF_L * Math.abs(q.fx * ux + q.fz * uz) + HALF_W * Math.abs(q.fz * ux - q.fx * uz),
      d = dx * ux + dz * uz,
      p = reach(A) + reach(B) - Math.abs(d);
    if (p <= 0) return null;
    if (p < depth) {
      depth = p;
      const s = d < 0 ? -1 : 1;
      nx = ux * s;
      nz_ = uz * s;
    }
  }
  return { depth, nx, nz: nz_ };
}
// move a kart without letting it leave the barrier
function nudge(k, dx, dz) {
  const t = T[k.i],
    along = dx * t.x + dz * t.z,
    across = dx * -t.z + dz * t.x;
  if (k === me) {
    k.x += dx;
    k.z += dz;
    k.off += across;
    const side = k.off < 0 ? -1 : 1,
      over = Math.abs(k.off) - (wallOf(k.i, side) - 1.55);
    if (over > 0) {
      k.x += t.z * side * over;
      k.z -= t.x * side * over;
      k.off -= side * over;
    }
  } else {
    const lim = side => Math.min(W + Math.min(1.4, M - 1), wallOf(k.i, side) - 1.5);
    k.prog += along;
    k.off = Math.max(-lim(-1), Math.min(lim(1), k.off + across));
    k.i = mod(k.prog / DS);
    const p = at(k.prog / DS, k.off);
    k.x = p.x;
    k.z = p.z;
  }
}
function collide() {
  for (let pass = 0; pass < 14; pass++) {
    let touching = false;
    for (let i = 0; i < karts.length; i++)
      for (let j = i + 1; j < karts.length; j++) {
        const a = karts[i],
          b = karts[j];
        if (
          (b.x - a.x) ** 2 + (b.z - a.z) ** 2 > 21 ||
          (HT && Math.abs(bridgeH(a.prog / DS) - bridgeH(b.prog / DS)) > 3)
        )
          continue;
        const own = !a.net,
          own2 = !b.net;
        if (!own && !own2) continue;
        const c = overlap(a, b);
        if (!c) continue;
        touching = true;
        let { nx, nz: nz_, depth } = c;
        // the knock itself is judged once, from how fast they were closing
        if (!pass) {
          const cosA = Math.sin(a.h) * nx + Math.cos(a.h) * nz_,
            cosB = Math.sin(b.h) * nx + Math.cos(b.h) * nz_,
            hit = a.v * cosA - b.v * cosB;
          if (hit > 1) {
            const push = Math.min(6, hit * 0.3),
              first = a.prog < b.prog;
            if (own) knock(a, -nx, -nz_, push * 0.6);
            if (own2) knock(b, nx, nz_, push * 0.6);
            if (hit > 3) hitSparks((a.x + b.x) / 2, (a.z + b.z) / 2, 0, 0, Math.min(18, (hit * 1.5) | 0));
            // a nose-to-nose hit spins you; glancing alongside another kart (low squareness) just knocks you about
            if (own) crash(a, first ? hit : hit / 2, undefined, Math.abs(cosA));
            if (own2) crash(b, first ? hit / 2 : hit, undefined, Math.abs(cosB));
            if (first) {
              if (own) a.v = Math.min(a.v, Math.max(0, b.v * 0.97));
            } else if (own2) b.v = Math.min(b.v, Math.max(0, a.v * 0.97));
          }
        }
        // pinned against a barrier, they cannot part sideways: send one forward and one back instead
        if (pass > 4) {
          const t = T[a.i],
            s = b.prog >= a.prog ? 1 : -1;
          nx = t.x * s;
          nz_ = t.z * s;
        }
        const move = (depth + 0.03) / (own && own2 ? 2 : 1);
        if (own) nudge(a, -nx * move, -nz_ * move);
        if (own2) nudge(b, nx * move, nz_ * move);
      }
    if (!touching) break;
  }
}

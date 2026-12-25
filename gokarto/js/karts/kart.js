// GoKarto: Creating and placing a kart
const fmt = t => (t == null ? '--' : Math.floor(t / 60) + ':' + (t % 60).toFixed(3).padStart(6, '0'));

let darkTex;
const dark = () =>
  darkTex ||
  (darkTex = canvasTex(64, 64, d => {
    const g = d.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.6)');
    g.addColorStop(0.6, 'rgba(0,0,0,.4)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.fillRect(0, 0, 64, 64);
  }));
function makeKart(team, code, name, isMe, num) {
  const k = {
    team,
    code,
    name,
    isMe,
    m: kart(team, isMe ? cfg.num : num || karts.length + 10),
    v: 0,
    i: 0,
    prog: 0,
    off: 0,
    lane: 0,
    h: 0,
    x: 0,
    z: 0,
    lap: 0,
    t0: 0,
    best: null,
    done: null,
    skill: 1
  };
  karts.push(k);
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 3.6),
    basic(0xffffff, { map: dark(), transparent: true, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.06;
  k.m.add(sh);
  if (env.time === 'night') {
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      basic(0xfff2c0, {
        map: dot(),
        transparent: true,
        opacity: isMe ? 0.42 : 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.rotation.x = -Math.PI / 2;
    beam.scale.set(isMe ? 4.5 : 2.5, isMe ? 10 : 5, 1);
    beam.position.set(0, 0.12, isMe ? 11 : 6);
    k.m.add(beam);
  }
  return k;
}
function place(k, prog, off) {
  k.prog = prog;
  k.i = mod(prog / DS);
  k.off = k.lane = off;
  const p = at(k.i, off);
  k.x = p.x;
  k.z = p.z;
  k.h = Math.atan2(T[k.i].x, T[k.i].z);
  k.v = 0;
  pose(k);
}
function pose(k) {
  const s = k.prog / DS,
    t = T[mod(k.i)];
  k.m.rotation.order = 'YXZ';
  k.m.rotation.x = -Math.atan(grade(s)) * (Math.sin(k.h) * t.x + Math.cos(k.h) * t.z);
  k.m.position.set(
    k.x,
    (k.hop > 0 ? Math.sin(k.hop * 2 * Math.PI) * 0.6 : 0) + (TER ? bridgeH(s) + TER(k.x, k.z) : hgt(s)),
    k.z
  );
  k.m.rotation.y = k.h + (k.stun > 0 ? (((k.dir || 1) * k.stun) / k.dur) * Math.PI * 2 : 0);
  k.m.rotation.z = (k.wob || 0) * Math.sin(clock * 31) * 0.13;
}

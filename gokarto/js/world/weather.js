// GoKarto: Loose objects on track, rain and spray
// soft round particles (spray) and flat expanding rings (raindrop splashes), each with its own age
function puffs(n, ring, colour, alpha) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('age', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      colour: { value: new THREE.Color(colour) },
      alpha: { value: alpha },
      px: { value: 600 },
      ring: { value: ring },
      size: { value: ring ? 0.9 : 2.1 }
    },
    vertexShader:
      'attribute float age;uniform float px,size,ring;varying float a;void main(){a=age;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(220.,size*(.25+age*(ring>.5?1.:.9))*px/max(1.,-v.z));}',
    fragmentShader:
      'uniform vec3 colour;uniform float alpha,ring;varying float a;void main(){if(a>=1.)discard;vec2 c=gl_PointCoord*2.-1.;float o;if(ring>.5){float r=length(vec2(c.x,c.y*3.2));o=smoothstep(.55,.8,r)*(1.-smoothstep(.8,1.,r));}else{o=1.-smoothstep(.1,1.,length(c));}gl_FragColor=vec4(colour,o*alpha*(1.-a));}'
  });
  return new THREE.Points(g, m);
}

const dummy = new THREE.Object3D();
function moveObstacle(o, dx, dy, dz, spin) {
  if (o.obj) {
    o.obj.position.set(o.x + dx, dy, o.z + dz);
    o.obj.rotation.x = spin;
  } else
    for (const [m, n, p] of o.parts) {
      dummy.position.set(
        p.x + dx * (1 + (n % 3) * 0.25),
        Math.max(0.25, p.y + dy),
        p.z + dz * (1 + (n % 3) * 0.25)
      );
      dummy.rotation.set(spin, 0, spin * 0.3);
      dummy.updateMatrix();
      m.setMatrixAt(n, dummy.matrix);
      m.instanceMatrix.needsUpdate = true;
    }
}
function resetObstacles() {
  for (const o of obs)
    if (o.down) {
      o.down = false;
      if (o.obj) o.obj.visible = true;
      moveObstacle(o, 0, 0, 0, 0);
    }
  flying = [];
}
function hitObstacles(k) {
  const L = tier(),
    nx = k.x + Math.sin(k.h) * 1.3,
    nz = k.z + Math.cos(k.h) * 1.3;
  for (const o of obs) {
    if (o.down || bridgeH(k.prog / DS) > 3) continue;
    const dx = k.x - o.x,
      dz = k.z - o.z;
    if (dx * dx + dz * dz > 16) continue;
    if (Math.min(Math.hypot(dx, dz), Math.hypot(nx - o.x, nz - o.z)) > o.r + 0.85) continue;
    if (o.kind === 'post') {
      const d = Math.hypot(dx, dz) || 1,
        push = Math.max(0, o.r + 1.5 - d);
      shove(k, (dx / d) * push, (dz / d) * push);
      crash(k, k.v * 1.5);
      k.v *= 0.6;
      continue;
    }
    if (k.v < 2) continue;
    o.down = true;
    flying.push({
      o,
      x: 0,
      y: 0,
      z: 0,
      spin: 0,
      vx: Math.sin(k.h) * k.v * 0.7 - dx * 3,
      vy: 4 + k.v * 0.14,
      vz: Math.cos(k.h) * k.v * 0.7 - dz * 3
    });
    if (o.kind === 'tyre') {
      k.v *= [0.65, 0.5, 0.35][L];
      crash(k, Math.max(9, k.v * 1.6));
    } else {
      k.v *= 1 - (o.kind === 'cone' ? [0.07, 0.14, 0.22] : [0.12, 0.22, 0.34])[L];
      if (k === me) {
        shake = Math.max(shake, 0.3);
        thud(o.kind === 'cone' ? 900 : 1800, 0.28);
      }
    }
  }
}
function hideObstacle(o) {
  if (o.obj) o.obj.visible = false;
  else
    for (const [m, n] of o.parts) {
      dummy.position.set(0, -60, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      m.setMatrixAt(n, dummy.matrix);
      m.instanceMatrix.needsUpdate = true;
    }
  dummy.scale.set(1, 1, 1);
}
function moveFlying(dt) {
  flying = flying.filter(f => {
    f.vy -= 25 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.z += f.vz * dt;
    f.spin += 9 * dt;
    const low = f.y <= 0;
    if (low) {
      f.y = 0;
      f.vy = Math.abs(f.vy) * 0.3;
      f.vx *= 0.6;
      f.vz *= 0.6;
    }
    const rest = low && f.vy < 1.5;
    moveObstacle(f.o, f.x, f.y, f.z, rest ? 1.5708 : f.spin);
    // marshals clear it away shortly after it lands, long before anyone is back round
    f.age = (f.age || 0) + dt;
    if (rest) f.still = (f.still || 0) + dt;
    if (f.still > 1 || f.age > 4) {
      hideObstacle(f.o);
      return false;
    }
    return true;
  });
}
function thud(freq, vol) {
  if (ac)
    noise('bandpass', freq, vol, false, 2).gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.16);
}

let sprayAt = 0;
const sprayV = new Float32Array(20 * 30 * 2);
function weather(dt) {
  if (!rain) return;
  const a = rain.geometry.attributes.position,
    c = cam.position,
    racing = state !== 'menu',
    v = racing && me ? me.v : 0,
    hx = racing && me ? Math.sin(me.h) : 0,
    hz = racing && me ? Math.cos(me.h) : 0;
  const sx = 0.07 - hx * v * 0.022,
    sz = -hz * v * 0.022;
  drops.forEach((d, i) => {
    d[1] -= 30 * dt;
    if (d[1] < 0) d[1] += 24;
    const x = c.x + d[0],
      y = c.y - 9 + d[1],
      z = c.z + d[2],
      l = d[3];
    a.setXYZ(i * 2, x, y, z);
    a.setXYZ(i * 2 + 1, x - sx * l, y + l, z - sz * l);
  });
  a.needsUpdate = true;
  const px = innerHeight * Math.min(devicePixelRatio, 2) * 0.75;
  spray.material.uniforms.px.value = splash.material.uniforms.px.value = px;
  const sp = splash.geometry.attributes.position,
    sa = splash.geometry.attributes.age,
    ox = me && racing ? me.x + hx * 12 : c.x,
    oz = me && racing ? me.z + hz * 12 : c.z;
  for (let i = 0; i < sa.count; i++) {
    let g = sa.getX(i) + dt * 3.2;
    if (g >= 1) {
      g = Math.random() * 0.3;
      const j = mod((racing && me ? me.i : 0) + ((Math.random() * 30 - 6) | 0)),
        q_ = at(j, (Math.random() * 2 - 1) * (W - 0.6));
      sp.setXYZ(i, q_.x, roadY(j, q_.x, q_.z) + 0.1, q_.z);
    }
    sa.setX(i, g);
  }
  sp.needsUpdate = sa.needsUpdate = true;
  const p = spray.geometry.attributes.position,
    q = spray.geometry.attributes.age,
    emit = sprayAt;
  sprayAt = (sprayAt + 1) % 30;
  for (let n = 0; n < 20; n++) {
    const k = karts[n];
    for (let j = 0; j < 30; j++) {
      const i = n * 30 + j;
      let g = q.getX(i) + dt * 3.6;
      if (
        (j === emit || j === (emit + 15) % 30) &&
        racing &&
        !paused &&
        k &&
        k.v > 8 &&
        Math.hypot(k.m.position.x - c.x, k.m.position.z - c.z) < 70
      ) {
        const side = (j % 2 ? 1 : -1) * (0.75 + Math.random() * 0.3),
          back = 1.15 + Math.random() * 0.35 + (j === emit ? 0 : k.v * dt * 0.5);
        sprayV[i * 2] = Math.sin(k.m.rotation.y) * k.v * 0.78;
        sprayV[i * 2 + 1] = Math.cos(k.m.rotation.y) * k.v * 0.78;
        g = Math.max(0, 1 - k.v / 34) * 0.5;
        const m = k.m.position,
          h = k.m.rotation.y,
          lean = Math.sin(k.m.rotation.x) * back;
        p.setXYZ(
          i,
          m.x - Math.sin(h) * back + Math.cos(h) * side,
          m.y + 0.25 + lean,
          m.z - Math.cos(h) * back - Math.sin(h) * side
        );
      } else if (g < 1) {
        const slow = Math.exp(-3 * dt);
        sprayV[i * 2] *= slow;
        sprayV[i * 2 + 1] *= slow;
        p.setXYZ(
          i,
          p.getX(i) + sprayV[i * 2] * dt + (Math.random() - 0.5) * dt * 3,
          p.getY(i) + dt * 1.8,
          p.getZ(i) + sprayV[i * 2 + 1] * dt + (Math.random() - 0.5) * dt * 3
        );
      }
      q.setX(i, Math.min(1, g));
    }
  }
  p.needsUpdate = q.needsUpdate = true;
}

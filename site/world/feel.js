export function makeFeel({THREE, scene, camera, small, calm, sound, fx}) {
  const V3 = THREE.Vector3, target = new V3(), tmp = new V3();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const near = (pos, reach) => Math.hypot(pos.x - target.x, pos.z - target.z) < reach;

  const CAP = small ? 90 : 240, bits = [];
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({flatShading: true}), CAP);
  const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), scl = new V3(), col = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.count = CAP;
  for (let i = 0; i < CAP; i++) { mesh.setMatrixAt(i, HIDE); mesh.setColorAt(i, col.setHex(0xffffff)); bits.push({life: 0}); }
  if (!calm) scene.add(mesh);
  let next = 0;
  function bit(p, v, color, size, dur, pull = 9, grow = -0.9) {
    if (calm) return;
    const i = next; next = (next + 1) % CAP;
    const b = bits[i];
    Object.assign(b, {x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, size, dur, life: dur, pull, grow, spin: rnd(-6, 6)});
    mesh.setColorAt(i, col.set(color));
    mesh.instanceColor.needsUpdate = true;
  }
  function moveBits(dt) {
    let any = false;
    for (let i = 0; i < CAP; i++) {
      const b = bits[i];
      if (b.life <= 0) continue;
      any = true;
      b.life -= dt;
      if (b.life <= 0) { mesh.setMatrixAt(i, HIDE); continue; }
      b.vy -= b.pull * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const f = 1 - b.life / b.dur, s = b.size * Math.max(0.02, b.grow < 0 ? 1 + b.grow * f : (1 + b.grow * f) * Math.min(1, (1 - f) * 3));
      quat.setFromAxisAngle(tmp.set(0.3, 1, 0.2).normalize(), b.spin * f);
      mesh.setMatrixAt(i, m4.compose(tmp.set(b.x, b.y, b.z), quat, scl.set(s, s, s)));
    }
    if (any) mesh.instanceMatrix.needsUpdate = true;
  }

  const recoils = [], holds = [];
  let trauma = 0;
  const shove = new V3();
  function hold(who, ms) {
    const mixer = who?.mixer;
    if (!mixer || calm) return;
    const had = holds.find(h => h.mixer === mixer);
    if (had) { had.until = Math.max(had.until, performance.now() + ms); return; }
    holds.push({mixer, was: mixer.timeScale, until: performance.now() + ms});
    mixer.timeScale = 0.04;
  }
  function jolt(pos, hard) { if (!calm && near(pos, 16)) trauma = Math.min(1, trauma + hard * (1 - Math.hypot(pos.x - target.x, pos.z - target.z) / 16)); }
  const CUT = {blade: ['slash', 1], cleaver: ['double', 1.05], dagger: ['slash', 0.7], maul: ['blunt', 0.9], hatchet: ['slash', 0.8], pickaxe: ['blunt', 0.7], hammer: ['blunt', 0.6]};
  function blow(on, by, r, {falcon = false, ghost = false} = {}) {
    const at = on.g.position, h = on.mob ? (on.top || 0.6) : 0.9, heavy = !!r.crit, kept = !!(r.block || r.shield);
    sound.at(kept ? 'block' : heavy ? 'crit' : by?.mob ? 'claw' : 'hit', at);
    if (calm) return;
    if (by && !falcon && !ghost && !kept) {
      const [sheet, size] = by.mob ? ['claw', by.boss || by.guardian ? 2 : 1.3] : CUT[by.weapon] || (by.weapon === 'bow' || by.weapon === 'spear' ? [null, 1] : ['blunt', 0.55]);
      if (sheet) fx(sheet, tmp.copy(at).setY(at.y + h * 0.55).clone(), {scale: size * (heavy ? 1.25 : 1) * Math.min(1.3, Math.max(0.6, h / 0.8)), flip: Math.random() < 0.5});
      if (by.mob && (by.boss || by.guardian)) fx('slam', at.clone(), {scale: 0.8});
    }
    shove.set(0, 0, 0);
    if (by) {
      shove.subVectors(at, by.g.position).setY(0);
      if (shove.lengthSq() > 1e-4) recoils.push({on, x: shove.normalize().x, z: shove.z, far: kept ? 0.06 : heavy ? 0.26 : 0.13, t0: performance.now()});
    }
    hold(on, heavy ? 95 : 55); hold(by, heavy ? 95 : 55);
    if (heavy) jolt(at, 0.42); else if (by?.mob && (by.boss || by.guardian)) jolt(at, 0.3);
    if (!kept && near(at, 30)) for (let i = 0; i < (heavy ? 5 : 2); i++) bit(tmp.set(at.x, at.y + h * 0.6, at.z), {x: shove.x * 1.6 + rnd(-1, 1), y: rnd(1.4, 3), z: shove.z * 1.6 + rnd(-1, 1)}, heavy ? 0xfff0b0 : 0xf4f1ea, 0.05, 0.42);
  }
  function swing(a, kind) {
    sound.at({hatchet: 'chop', pickaxe: 'mine', hammer: 'hammer', hoe: 'dig', bow: 'arrow'}[kind] || 'whoosh', a.g.position, 22, 110);
  }

  const tints = new Map();
  function coloursOf(m) {
    const key = m.mob || m.key;
    if (tints.has(key)) return tints.get(key);
    const out = [];
    m.g.traverse(o => {
      const c = o.isMesh && o.geometry?.attributes?.color;
      if (c && out.length < 6) for (let k = 0; k < 6; k++) { const i = Math.floor(Math.random() * c.count); out.push(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i))); }
    });
    if (!out.length) out.push(new THREE.Color(0x8a7a6a));
    tints.set(key, out);
    return out;
  }
  function fall(m) {
    const at = m.g.position, great = !!(m.boss || m.guardian || m.elite), h = (m.top || 0.6) * (great ? 1.3 : 1);
    sound.at(great ? 'boss' : 'fall', at, great ? 40 : 26);
    if (calm) return;
    jolt(at, great ? 0.7 : 0.22);
    if (!near(at, 34)) return;
    const cs = coloursOf(m), n = small ? (great ? 10 : 5) : great ? 22 : 10;
    for (let i = 0; i < n; i++) bit(tmp.set(at.x + rnd(-0.2, 0.2), at.y + rnd(0.15, h), at.z + rnd(-0.2, 0.2)), {x: rnd(-2.2, 2.2), y: rnd(2, 4.6), z: rnd(-2.2, 2.2)}, cs[i % cs.length], rnd(0.07, 0.15) * (great ? 1.3 : 1), rnd(0.6, 1));
  }

  let fireList = [];
  function fires(list) { fireList = list.slice(0, small ? 3 : 8); }
  let smokeAt = 0, dustAt = 0;

  const BIRDS = calm ? 0 : small ? 2 : 5, FLIES = calm ? 0 : small ? 3 : 7;
  const birdMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({flatShading: true}), Math.max(1, BIRDS * 3));
  const flyMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), Math.max(1, FLIES * 2));
  for (const im of [birdMesh, flyMesh]) { im.frustumCulled = false; im.count = 0; if (!calm) scene.add(im); }
  birdMesh.castShadow = true;
  const birds = [], flies = [], WING = [0xe8e2d4, 0x3a3a44, 0xb07a4a, 0xf4f1ea, 0x55606e], FLY = [0xf2c94c, 0xf4f1ea, 0xff8a5c, 0x7fb8ff, 0xe85bb0, 0xf2c94c, 0xc9a8ff];
  for (let i = 0; i < BIRDS; i++) { birds.push({wait: rnd(1, 9) + i * 2, p: new V3(), v: new V3(), ph: rnd(0, 6)}); for (let k = 0; k < 3; k++) birdMesh.setColorAt(i * 3 + k, col.setHex(WING[i % WING.length])); }
  for (let i = 0; i < FLIES; i++) { flies.push({a: rnd(0, 6.28), r: rnd(2, 9), h: rnd(0.35, 0.9), s: rnd(0.25, 0.6) * (Math.random() < 0.5 ? -1 : 1), ph: rnd(0, 6)}); for (let k = 0; k < 2; k++) flyMesh.setColorAt(i * 2 + k, col.setHex(FLY[i % FLY.length])); }
  const part = new THREE.Matrix4(), body = new THREE.Matrix4(), ey = new THREE.Euler(), UP = new V3(0, 1, 0);
  function wings(dt, ms, night) {
    const day = night < 0.45;
    birdMesh.count = day ? BIRDS * 3 : 0; flyMesh.count = day ? FLIES * 2 : 0;
    if (!day) return;
    birds.forEach((b, i) => {
      if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait <= 0) {
          const a = rnd(0, 6.28), to = a + Math.PI + rnd(-0.6, 0.6);
          b.p.set(target.x + Math.cos(a) * 30, target.y + rnd(3.2, 5.2), target.z + Math.sin(a) * 30);
          b.v.set(Math.cos(to), 0, Math.sin(to)).multiplyScalar(rnd(4.5, 6.5));
        }
        for (let k = 0; k < 3; k++) birdMesh.setMatrixAt(i * 3 + k, HIDE);
        return;
      }
      b.p.addScaledVector(b.v, dt);
      if (Math.hypot(b.p.x - target.x, b.p.z - target.z) > 34) { b.wait = rnd(4, 14); return; }
      const yaw = Math.atan2(b.v.x, b.v.z), flap = Math.sin(ms / 70 + b.ph) * 0.9, bob = Math.sin(ms / 400 + b.ph) * 0.12;
      body.compose(tmp.set(b.p.x, b.p.y + bob, b.p.z), quat.setFromAxisAngle(UP, yaw), scl.set(1, 1, 1));
      birdMesh.setMatrixAt(i * 3, m4.copy(body).multiply(part.makeScale(0.1, 0.08, 0.3)));
      for (const [k, side] of [[1, 1], [2, -1]]) {
        part.makeRotationFromEuler(ey.set(0, 0, side * flap)).multiply(m4.makeTranslation(side * 0.13, 0, 0)).multiply(m4.makeScale(0.26, 0.02, 0.16));
        birdMesh.setMatrixAt(i * 3 + k, m4.copy(body).multiply(part));
      }
    });
    if (BIRDS) birdMesh.instanceMatrix.needsUpdate = true;
    flies.forEach((f, i) => {
      f.a += f.s * dt * 0.5;
      const r = f.r + Math.sin(ms / 2300 + f.ph) * 1.5, x = target.x + Math.cos(f.a) * r, z = target.z + Math.sin(f.a) * r, y = target.y + f.h + Math.sin(ms / 500 + f.ph) * 0.15;
      const flap = 0.2 + Math.abs(Math.sin(ms / 60 + f.ph)) * 1.1;
      body.compose(tmp.set(x, y, z), quat.setFromAxisAngle(UP, -f.a + (f.s > 0 ? 0 : Math.PI)), scl.set(1, 1, 1));
      for (const [k, side] of [[0, 1], [1, -1]]) {
        part.makeRotationFromEuler(ey.set(0, 0, side * flap)).multiply(m4.makeTranslation(side * 0.04, 0, 0)).multiply(m4.makeScale(0.08, 0.008, 0.07));
        flyMesh.setMatrixAt(i * 2 + k, m4.copy(body).multiply(part));
      }
    });
    if (FLIES) flyMesh.instanceMatrix.needsUpdate = true;
  }

  const off = new V3();
  function tick(dt, ms, agents, at, night) {
    target.copy(at);
    sound.hear(at);
    if (calm) return;
    for (let k = recoils.length - 1; k >= 0; k--) {
      const r = recoils[k], f = (ms - r.t0) / 170;
      if (f >= 1 || !r.on.g) { recoils.splice(k, 1); continue; }
      const d = Math.sin(f * Math.PI) * r.far;
      r.on.g.position.x += r.x * d; r.on.g.position.z += r.z * d;
    }
    for (let k = holds.length - 1; k >= 0; k--) if (ms >= holds[k].until) { holds[k].mixer.timeScale = holds[k].was; holds.splice(k, 1); }
    trauma = Math.max(0, trauma - dt * 2.4);
    dustAt -= dt;
    if (dustAt <= 0) {
      dustAt = 0.16;
      let n = 0;
      for (const a of agents.values()) {
        if (n >= 4) break;
        if (!a.near || !a.g.visible || !/^(walk|sprint)/.test(a.anim || '') || !near(a.g.position, 18) || Math.random() < 0.5) continue;
        n++;
        bit(tmp.set(a.g.position.x + rnd(-0.08, 0.08), a.g.position.y + 0.04, a.g.position.z + rnd(-0.08, 0.08)), {x: rnd(-0.3, 0.3), y: rnd(0.3, 0.7), z: rnd(-0.3, 0.3)}, 0xcbb894, 0.06, 0.5, 1.2, -0.7);
      }
    }
    smokeAt -= dt;
    if (smokeAt <= 0) {
      smokeAt = 0.14;
      for (const f of fireList) {
        if (!near(f, 44)) continue;
        const g = 0.5 + Math.random() * 0.22 - night * 0.2;
        bit(tmp.set(f.x + rnd(-0.1, 0.1), f.y + 0.55, f.z + rnd(-0.1, 0.1)), {x: rnd(0.15, 0.45), y: rnd(0.7, 1.1), z: rnd(-0.05, 0.2)}, col.setRGB(g, g, g * 1.04).getHex(), rnd(0.09, 0.14), rnd(2.2, 3.2), -0.12, 1.2);
        if (night > 0.3 && Math.random() < 0.5) bit(tmp.set(f.x + rnd(-0.15, 0.15), f.y + 0.4, f.z + rnd(-0.15, 0.15)), {x: rnd(-0.4, 0.6), y: rnd(1.4, 2.6), z: rnd(-0.4, 0.4)}, 0xffb347, 0.035, rnd(0.6, 1.1), 0.6, -0.8);
      }
    }
    moveBits(dt);
    wings(dt, ms, night);
  }
  function shake() {
    if (trauma <= 0.001) { off.set(0, 0, 0); return; }
    const k = trauma * trauma * 0.22, t = performance.now() / 1000;
    off.set(Math.sin(t * 97) * k, Math.sin(t * 113 + 1.7) * k, Math.sin(t * 89 + 0.6) * k * 0.5);
    camera.position.add(off);
  }
  function unshake() { camera.position.sub(off); off.set(0, 0, 0); }

  return {blow, swing, fall, fires, tick, shake, unshake};
}

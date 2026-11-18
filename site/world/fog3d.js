const v = new URL(import.meta.url).search;

function kitReady(ms = 15_000) {
  return new Promise(res => {
    if (window.wildKit) return res(window.wildKit);
    const t0 = performance.now(), iv = setInterval(() => { if (window.wildKit || performance.now() - t0 > ms) { clearInterval(iv); res(window.wildKit ?? null); } }, 120);
  });
}

const TILE_COLOR = {'.': 0x3a4a42, ',': 0x5a4228, '^': 0x4a2c34, _: 0x9ed4e2, '=': 0x7a5530, O: 0x2a1640};
const WALL = [0x5a666b, 0x667277, 0x4e595e, 0x707b7f];
const PROP = {
  crate: {m: 'srv/chest', s: 1}, remains: {m: 'vox/p/bones', s: 1}, ore: {m: 'vox/p/ore', s: 0.9}, vault: {m: 'srv/chest', s: 1.5, tint: 0xd9a534, glow: 0xffc24a},
  drop: {m: 'srv/box-large', s: 1.1, glow: 0x5fe0c8}, shrine: {m: 'grv/altar-stone', s: 1, glow: 0xb77dff}, spring: {spring: true, glow: 0x5fd3ff},
  fire: {m: 'vox/p/campfire', s: 1, glow: 0xff9a3c}, herbs: {m: 'vox/p/bush', s: 0.8, tint: 0x6fd07a}, life: {m: 'grv/altar-stone', s: 1, tint: 0xd06070, glow: 0xff6a8a},
  supply: {m: 'srv/barrel', s: 1.2, glow: 0xffd77a}, merchant: {m: 'vox/npc_merchant', s: 1, glow: 0xffd77a}, curse: {m: 'grv/pillar-obelisk', s: 0.9, tint: 0x6a4a8a, glow: 0x9b5cff},
  gamble: {m: 'srv/chest', s: 1.2, tint: 0x9b5cff, glow: 0xc77dff}, surge: {mist: true}, rift: {ring: 0xb77dff}, scrap: {m: 'srv/signpost-single', s: 0.8},
  stairs: {stairs: true}, gate: {beam: 0x5fe0c8}, start: {beam: 0x2f6f66}, exit: {beam: 0xffd77a}, paid: {m: 'grv/lantern-candle', s: 1.1, glow: 0xffd77a},
};
const FOES = ['pack', 'elite', 'boss'];
const LAYER_KINDS = [['wolf', 'spider', 'zombie', 'skeleton'], ['skeleton', 'ghost', 'imp', 'scorpion'], ['ghost', 'vampire', 'gargoyle', 'lich']];
const BOSS_KIND = ['skeleton', 'imp', 'vampire'];
const FOG_DENSITY = [0.035, 0.045, 0.06];
const PASS = new Set(['.', ',', '^', '_', '=', 'O']);

function sightOf(t, N, x, y, r) {
  const out = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy;
    if (tx < 0 || ty < 0 || tx >= N || ty >= N || dx * dx + dy * dy > r * r + r) continue;
    let cx = x, cy = y, ok = true;
    const ax = Math.abs(tx - x), ay = -Math.abs(ty - y), sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1;
    let err = ax + ay;
    while (!(cx === tx && cy === ty)) {
      if ((cx !== x || cy !== y) && t[cy * N + cx] === '#') { ok = false; break; }
      const e2 = 2 * err;
      if (e2 >= ay) { err += ay; cx += sx; }
      if (e2 <= ax) { err += ax; cy += sy; }
    }
    if (ok) out.push(ty * N + tx);
  }
  return out;
}
const hash = (a, b = 0) => { let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 3, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export async function createFog3D(host, {T, onState = () => {}, onEnd = () => {}, onPick = null}) {
  const kit = await kitReady();
  if (!kit) return null;
  const {THREE, ARMS} = kit, V3 = THREE.Vector3, calm = kit.calm;
  const canvas = document.createElement('canvas');
  canvas.className = 'f3-canvas';
  const hud = document.createElement('div');
  hud.className = 'f3-hud';
  hud.innerHTML = `<div class="f3-pops" aria-hidden="true"></div><div class="f3-banner" hidden></div><div class="f3-fade" aria-hidden="true"></div>
<div class="f3-bar px"><button type="button" class="f3-play" aria-label="${T.pause}"></button><button type="button" class="f3-speed" aria-label="${T.speed}">1×</button>
<button type="button" class="f3-again" aria-label="${T.again}"><svg viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h5v1h1v1h1v6H9v1H8v1H3V9H2V8h2v1h4V8h1V2H8V1H4v1H3v1H2v1H0V0h1v1h1V0z"/></svg></button>
<i class="f3-track"><b></b></i><span class="f3-step"></span><span class="f3-live" hidden><i aria-hidden="true"></i>${T.live}</span></div>`;
  host.append(canvas, hud);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias: !kit.small, powerPreference: 'high-performance'}); } catch { canvas.remove(); hud.remove(); return null; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040708);
  scene.fog = new THREE.FogExp2(0x061012, FOG_DENSITY[0]);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0x7a9aa6, 0x141a1c, 1.1));
  const moon = new THREE.DirectionalLight(0x9fc6d8, 0.7);
  moon.position.set(-6, 12, 4);
  scene.add(moon);
  const lantern = new THREE.PointLight(0xffc27a, 16, 8, 1.2);
  scene.add(lantern);
  const fx = await import('./fx.js' + v).then(m => m.createFx3D(THREE, scene, camera, {px: 64, far: 80})).catch(() => null);
  fx?.warm(['slash', 'crit', 'claw', 'poof', 'heal', 'coins', 'collect', 'beam', 'portal', 'dark', 'spark']);

  const motes = (() => {
    const n = kit.small ? 140 : 320, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 22; pos[i * 3 + 1] = Math.random() * 3; pos[i * 3 + 2] = (Math.random() - 0.5) * 22; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({color: 0x9fd8cc, size: 0.07, transparent: true, opacity: 0.45, depthWrite: false}));
    scene.add(p);
    return p;
  })();

  let data = null, live = false, L = null, li = -1, N = 0, cover = null, coverAt = null, built = null;
  const props = new Map();
  const goneIds = new Set(), turned = new Map();
  let needRebuild = false;
  let hero = null, heroAt = new V3(), heroFace = 0, pi = -1, ti = 0, playing = true, speed = 1, ended = false, busy = false, stopped = false;
  const state = {hp: 0, max: 0, oil: 0, tide: 0, kills: 0, searched: 0, boons: [], curses: [], layer: 0};
  const lifting = [];
  let shake = 0, focus = new V3(), zoom = 1, yawOff = 0;
  const pops = hud.querySelector('.f3-pops'), banner = hud.querySelector('.f3-banner'), fade = hud.querySelector('.f3-fade');
  const at = (x, y, out = new V3()) => out.set(x - N / 2 + 0.5, 0, y - N / 2 + 0.5);

  function clearLayer() {
    if (built) { for (const o of built) { scene.remove(o); o.geometry?.dispose?.(); } }
    for (const p of props.values()) scene.remove(p.g);
    props.clear();
    built = [];
  }
  function inst(geo, mat, list, setter) {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((it, k) => { setter(o, c, it); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, c); });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    scene.add(m);
    built.push(m);
    return m;
  }
  const mats = {
    ground: new THREE.MeshLambertMaterial({color: 0xffffff}), wall: new THREE.MeshLambertMaterial({color: 0xffffff, flatShading: true}),
    water: new THREE.MeshStandardMaterial({color: 0x123c58, emissive: 0x06223a, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88}),
    ice: new THREE.MeshStandardMaterial({color: 0xbfe8f2, roughness: 0.08, metalness: 0.25}), spike: new THREE.MeshLambertMaterial({color: 0x7a3448}),
    plank: new THREE.MeshLambertMaterial({color: 0x7a5530}), rift: new THREE.MeshBasicMaterial({color: 0xb77dff, transparent: true, opacity: 0.85}),
    cover: new THREE.MeshBasicMaterial({color: 0x040708}),
    beam: c => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}),
  };
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), cone = new THREE.ConeGeometry(0.08, 0.36, 4);
  function buildLayer(k) {
    clearLayer();
    li = k; L = data.layers[k]; N = L.size;
    const t = L.tiles.split('');
    for (const [x, y] of L.fell ?? []) if (t[y * N + x] === '~') t[y * N + x] = '=';
    L.t0 = t;
    const ground = [], walls = [], water = [], ice = [], spikes = [], planks = [], rifts = [];
    for (let i = 0; i < N * N; i++) {
      const x = i % N, y = Math.floor(i / N), ch = t[i];
      if (ch === '?') continue;
      if (ch === '#') { walls.push({x, y, h: 0.6 + hash(x, y) * 0.55}); continue; }
      if (ch === '~' || ch === '=') { water.push({x, y}); if (ch === '=') planks.push({x, y, i}); continue; }
      if (ch === '_') { ice.push({x, y}); continue; }
      ground.push({x, y, ch});
      if (ch === '^') for (let s = 0; s < 3; s++) spikes.push({x: x + (hash(x, y, s) - 0.5) * 0.6, y: y + (hash(y, x, s) - 0.5) * 0.6});
      if (ch === 'O') rifts.push({x, y});
    }
    inst(box, mats.ground, ground, (o, c, g) => { at(g.x, g.y, o.position); o.position.y = g.ch === ',' ? -0.16 : -0.12; o.scale.set(1, 0.24, 1); c.setHex(TILE_COLOR[g.ch] ?? TILE_COLOR['.']).offsetHSL(0, 0, (hash(g.x, g.y, 9) - 0.5) * 0.04); });
    inst(box, mats.wall, walls, (o, c, w) => { at(w.x, w.y, o.position); o.position.y = w.h / 2 - 0.12; o.scale.set(1, w.h, 1); c.setHex(WALL[Math.floor(hash(w.x, w.y, 4) * WALL.length)]); });
    built.water = inst(plane, mats.water, water, (o, c, w) => { at(w.x, w.y, o.position); o.position.y = -0.2; c.setHex(0xffffff); });
    inst(box, mats.ice, ice, (o, c, g) => { at(g.x, g.y, o.position); o.position.y = -0.12; o.scale.set(1, 0.24, 1); c.setHex(0xffffff); });
    inst(cone, mats.spike, spikes, (o, c, s) => { at(s.x, s.y, o.position); o.position.y = 0.16; c.setHex(0xffffff); });
    built.planks = inst(box, mats.plank, planks.flatMap(p => [-0.32, 0, 0.32].map(d => ({...p, d}))), (o, c, p) => { at(p.x, p.y, o.position); o.position.x += p.d; o.position.y = -0.1; o.scale.set(0.26, 0.08, 0.96); c.setHex(0xffffff); });
    built.plankAt = planks.flatMap(p => [p.i, p.i, p.i]);
    for (const r of rifts) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 18).rotateX(Math.PI / 2), mats.rift); at(r.x, r.y, m.position); m.position.y = 0.06; m.userData.spin = true; scene.add(m); built.push(m); }
    const all = [];
    for (let i = 0; i < N * N; i++) all.push(i);
    cover = inst(box, mats.cover, all, (o, c, i) => { at(i % N, Math.floor(i / N), o.position); o.position.y = 0.9; o.scale.set(1.02, 2.2, 1.02); c.setHex(0xffffff); });
    coverAt = new Uint8Array(N * N);
    for (const th of L.things) addProp(th);
    scene.fog.density = FOG_DENSITY[k] ?? 0.06;
  }
  const lift = i => { if (coverAt[i]) return; coverAt[i] = 1; lifting.push({i, t0: performance.now()}); for (const p of props.values()) if (p.ti === i && !p.gone && !p.told) p.g.visible = true; };
  function coverStep(now) {
    const o = new THREE.Object3D();
    for (let k = lifting.length - 1; k >= 0; k--) {
      const {i, t0} = lifting[k], u = Math.min(1, (now - t0) / 520);
      at(i % N, Math.floor(i / N), o.position);
      const e = 1 - (1 - u) ** 3;
      o.position.y = 0.9 + e * 1.4; o.scale.set(1.02 * (1 - e), 2.2 * (1 - e), 1.02 * (1 - e));
      o.updateMatrix();
      cover.setMatrixAt(i, o.matrix);
      if (u >= 1) lifting.splice(k, 1);
    }
    cover.instanceMatrix.needsUpdate = true;
  }
  function see(x, y, r) { for (const i of sightOf(L.t0, N, x, y, r)) if (L.lit[i] === '1') lift(i); }

  async function addProp(th) {
    if (goneIds.has(th.id)) return;
    const kind = turned.get(th.id) ?? th.was ?? th.what, id = th.id, ti = th.at[1] * N + th.at[0], P = {g: new THREE.Group(), kind, at: th.at, ti, gone: false, id, told: !!th.told};
    at(th.at[0], th.at[1], P.g.position);
    P.home = P.g.position.clone();
    P.g.visible = !P.told && !!coverAt?.[ti];
    th = {...th, what: kind};
    props.set(id, P);
    scene.add(P.g);
    const cfg = PROP[th.what];
    if (FOES.includes(th.what)) return dressFoes(P, null);
    if (!cfg) return;
    if (cfg.beam) { const b = beam(cfg.beam, th.what === 'exit' ? 4 : 2.4); P.g.add(b); P.beam = b; }
    if (cfg.stairs) {
      const pit = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.86), new THREE.MeshBasicMaterial({color: 0x000000})); pit.position.y = 0.01; P.g.add(pit);
      for (let s = 0; s < 3; s++) { const st = new THREE.Mesh(box, new THREE.MeshLambertMaterial({color: 0x3d474b})); st.scale.set(0.8, 0.08, 0.2); st.position.set(0, -0.04 - s * 0.08, -0.3 + s * 0.22); P.g.add(st); }
      P.g.add(glow(0xb77dff, 1.2, 0.5));
    }
    if (cfg.spring) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.06, 16), new THREE.MeshStandardMaterial({color: 0x2a9cd8, emissive: 0x1a6aa8, roughness: 0.1, transparent: true, opacity: 0.9})); d.position.y = 0.02; P.g.add(d); }
    if (cfg.ring) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 18).rotateX(Math.PI / 2), mats.rift); m.position.y = 0.08; m.userData.spin = true; P.g.add(m); }
    if (cfg.mist) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({color: 0x9fbce8, transparent: true, opacity: 0.25, depthWrite: false})); m.position.y = 0.4; m.userData.bob = true; P.g.add(m); }
    if (cfg.glow) P.g.add(glow(cfg.glow, 1.4, 0.9));
    if (cfg.m) {
      try {
        const md = await kit.model(cfg.m);
        md.g.scale.setScalar(cfg.s ?? 1);
        if (cfg.tint) md.g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(cfg.tint); } });
        P.g.add(md.g);
        if (md.clips?.length) { P.mixer = new THREE.AnimationMixer(md.inner); const a = THREE.AnimationClip.findByName(md.clips, 'idle'); if (a) P.mixer.clipAction(a).play(); }
      } catch { }
    }
  }
  function glow(color, dist, power) { const l = new THREE.PointLight(color, power * 3, dist * 2.2, 1.6); l.position.y = 0.6; return l; }
  function beam(color, h) {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, h, 14, 1, true), mats.beam(color));
    m.position.y = h / 2; g.add(m);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, h, 8, 1, true), mats.beam(color)); core.position.y = h / 2; g.add(core);
    const l = new THREE.PointLight(color, 4, 4, 1.5); l.position.y = 0.8; g.add(l);
    g.userData.pulse = true;
    return g;
  }
  async function dressFoes(P, foes) {
    const list = foes ?? (P.kind === 'boss' ? [{kind: BOSS_KIND[li] ?? 'skeleton', boss: true}] : P.kind === 'elite' ? [{kind: LAYER_KINDS[li][Math.floor(hash(P.id) * 4)], elite: true}] : [{kind: LAYER_KINDS[li][Math.floor(hash(P.id, 2) * 4)]}]);
    const key = list.map(f => f.kind + (f.boss ? 'B' : f.elite ? 'E' : '')).join(',');
    if (P.foeKey === key) return;
    P.foeKey = key;
    for (const f of P.foes ?? []) P.g.remove(f.g);
    P.foes = [];
    const spots = [[0, 0], [0.42, 0.3], [-0.42, 0.3], [0.3, -0.4], [-0.3, -0.4]];
    await Promise.all(list.slice(0, 5).map(async (f, k) => {
      try {
        const md = await kit.model(`vox/${f.kind}`), s = f.boss ? 1.75 : f.elite ? 1.25 : list.length > 1 ? 0.85 : 1;
        md.g.scale.setScalar(s);
        md.g.position.set(spots[k][0], 0, spots[k][1]);
        const one = {g: md.g, mixer: new THREE.AnimationMixer(md.inner), acts: {}, hp: f.hp ?? 1, max: f.max ?? 1, kind: f.kind, boss: !!f.boss, elite: !!f.elite, top: md.top * s};
        for (const c of md.clips) one.acts[c.name] = one.mixer.clipAction(c);
        playOn(one, 'idle');
        if (f.boss || f.elite) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.42 * s, 0.52 * s, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: f.boss ? 0xff3b5c : 0xff9a3c, transparent: true, opacity: 0.7, depthWrite: false})); ring.position.y = 0.03; md.g.add(ring); }
        P.g.add(md.g);
        P.foes[k] = one;
      } catch { }
    }));
  }
  function playOn(o, name, once = false) {
    const a = o.acts[name] ?? o.acts.idle;
    if (!a) return 0;
    if (o.cur && o.cur !== a) o.cur.fadeOut(0.12);
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.fadeIn(0.12).play();
    o.cur = a;
    return a.getClip().duration;
  }

  async function dressHero() {
    if (hero) { scene.remove(hero.g); hero = null; }
    hero = await kit.figure(data.hero ?? {grade: 'iron', role: 'hunter', look: 0});
    scene.add(hero.g);
  }
  const heroPlay = (name, once = false) => hero?.play(name, once);
  const moves = () => ARMS.movesOf(data.hero?.weapon ?? 'blade');

  let fastTo = -1;
  const fast = () => pi + 1 < fastTo;
  const fxp = (n, p, o) => (fast() ? null : fx?.play(n, p, o));
  const wait = ms => (fast() ? Promise.resolve() : new Promise(res => {
    let left = ms, last = performance.now();
    const tick = () => { if (stopped) return res(); const now = performance.now(); if (playing) left -= (now - last) * speed; last = now; if (left <= 0) res(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
  const fightCache = new Map();
  const fightOf = id => { if (!fightCache.has(id)) fightCache.set(id, fetch(`/api/v1/world/fog/fights/${id}`).then(r => r.json()).then(r => r.fight ?? null).catch(() => null)); return fightCache.get(id); };

  const proj = new V3();
  function pop(text, pos, cls = '', ms = 1100) {
    if (fast()) return;
    const el = document.createElement('b');
    el.className = `f3-pop ${cls}`;
    el.textContent = text;
    el.dataset.x = pos.x; el.dataset.y = pos.y; el.dataset.z = pos.z;
    pops.append(el);
    place(el);
    setTimeout(() => el.remove(), ms / Math.max(1, speed * 0.75));
  }
  function place(el) {
    proj.set(+el.dataset.x, +el.dataset.y, +el.dataset.z).project(camera);
    el.style.left = `${(proj.x * 0.5 + 0.5) * 100}%`;
    el.style.top = `${(-proj.y * 0.5 + 0.5) * 100}%`;
  }
  let bannerT = 0;
  function show(title, line = '', cls = '', ms = 1700) {
    if (fast()) return;
    banner.className = `f3-banner ${cls}`;
    banner.innerHTML = `<b>${esc(title)}</b>${line ? `<span>${esc(line)}</span>` : ''}`;
    banner.hidden = false;
    clearTimeout(bannerT);
    bannerT = setTimeout(() => { banner.hidden = true; }, ms / Math.max(1, speed * 0.8));
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nm = o => (o && typeof o === 'object' ? (T.zh ? o.name_zh ?? o.zh ?? o.name : o.name ?? o.en) : o);
  const above = (p, h = 1.3) => p.clone().add(new V3(0, h, 0));
  const heroTop = () => above(heroAt, 1.25);
  const emit = () => onState({...state, step: Math.max(0, pi + 1), steps: data?.path.length ?? 0, live, ended});

  async function walkTo(x, y, jump = false) {
    const to = at(x, y);
    if (fast()) { heroFace = Math.atan2(to.x - heroAt.x, to.z - heroAt.z) || heroFace; heroAt.copy(to); return; }
    if (jump || heroAt.distanceTo(to) > 1.6) {
      fxp('portal', heroAt.clone().add(new V3(0, 0.5, 0)));
      heroAt.copy(to); hero.g.position.copy(to);
      fxp('portal', to.clone().add(new V3(0, 0.5, 0)));
      await wait(260);
      return;
    }
    if (heroAt.distanceTo(to) < 0.01) return;
    heroFace = Math.atan2(to.x - heroAt.x, to.z - heroAt.z);
    heroPlay(speed >= 3 ? 'sprint' : 'walk');
    const from = heroAt.clone(), ms = 300;
    let u = 0;
    await new Promise(res => {
      let last = performance.now();
      const step = () => { if (stopped) return res(); const now = performance.now(); if (playing) u += (now - last) * speed / ms; last = now; heroAt.lerpVectors(from, to, Math.min(1, u)); if (u >= 1) res(); else requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  async function stepTo(k) {
    const [layer, x, y, sight, oil] = data.path[k];
    if (layer !== li) {
      await goDown(layer, x, y);
    } else {
      const prev = data.path[k - 1], jump = prev && Math.abs(prev[1] - x) + Math.abs(prev[2] - y) > 1 && !isSlide(prev, x, y);
      await walkTo(x, y, jump);
    }
    if (oil != null) state.oil = oil;
    see(x, y, sight ?? 2);
    pi = k;
    emit();
    while (ti < data.timeline.length && data.timeline[ti].i <= k) { const e = data.timeline[ti++]; await beat(e); emit(); }
  }
  const isSlide = (prev, x, y) => prev[1] === x || prev[2] === y;
  async function goDown(layer, x, y) {
    heroPlay('walk');
    fade.classList.add('on');
    await wait(650);
    buildLayer(layer);
    state.layer = layer;
    heroAt.copy(at(x, y)); hero.g.position.copy(heroAt);
    focus.copy(heroAt);
    await wait(200);
    fade.classList.remove('on');
    show(nm(data.layers[layer].name) ?? T.layers[layer], T.downLine, 'down', 2200);
    heroPlay('idle');
    await wait(900);
  }
  const propOf = id => (id != null ? props.get(id) : null);
  function gone(id) { if (id != null) goneIds.add(id); const p = propOf(id); if (!p || p.gone) return; p.gone = true; const t0 = performance.now(); const sink = () => { const u = (performance.now() - t0) / 500; p.g.scale.setScalar(Math.max(0, 1 - u)); if (u < 1) requestAnimationFrame(sink); else p.g.visible = false; }; sink(); }
  function face(target) { heroFace = Math.atan2(target.x - heroAt.x, target.z - heroAt.z); }
  async function lootPops(lots = [], coins = 0, base = heroTop()) {
    const shown = lots.slice(0, 4);
    for (let k = 0; k < shown.length; k++) { pop(nm(shown[k]), base.clone().add(new V3(0, k * 0.28, 0)), `loot ${shown[k].rarity ?? ''}`, 1600); }
    if (lots.length > shown.length) pop(`+${lots.length - shown.length}`, base.clone().add(new V3(0, shown.length * 0.28, 0)), 'loot', 1600);
    if (coins) { pop(`+${coins} ${T.coins}`, base.clone().add(new V3(0.6, 0.1, 0)), 'coin', 1500); fxp('coins', base.clone()); }
    if (shown.length || coins) await wait(650);
  }
  async function beat(e) {
    const P = propOf(e.poi);
    switch (e.k) {
      case 'search': {
        if (P) { face(P.g.position); P.g.visible = true; }
        heroPlay('pick-up', true);
        await wait(520);
        fxp('collect', (P?.g.position ?? heroAt).clone().add(new V3(0, 0.3, 0)));
        state.searched++;
        gone(e.poi);
        await lootPops(e.lots, e.coins);
        heroPlay('idle');
        break;
      }
      case 'meet': {
        if (P) { face(P.g.position); bob(P); }
        heroPlay('interact-right', true);
        if (e.golden && P) { P.g.add(glow(0xffd77a, 2.4, 2.2)); fxp('beam', P.g.position.clone()); show(T.golden, T.goldenLine, 'grace', 2200); await wait(900); }
        else pop(T.things[e.kind] ?? e.kind, above(P?.g.position ?? heroAt, 1.5), 'name', 1400);
        await wait(700);
        break;
      }
      case 'boon': {
        state.boons.push(e.key);
        if (e.hp != null) { state.hp = e.hp; state.max = e.max ?? state.max; }
        fxp('beam', heroAt.clone()); heroPlay('emote-yes', true);
        const b = T.boonInfo?.[e.key];
        show(`${T.boonGot}${b ? nm(b.name) : e.key}`, b ? nm(b.does) : '', `boon ${b?.school ?? ''}`, 2300);
        if (e.set) { await wait(900); const sc = T.schoolInfo?.[e.set]; show(`${sc ? nm(sc.name) : e.set}${T.setOn}`, sc ? nm(sc.does) : '', `set ${e.set}`, 2600); }
        gone(e.poi);
        await wait(1100);
        break;
      }
      case 'curse': case 'life': {
        if (e.healed) { fxp('heal', heroAt.clone()); pop(`+${e.healed}`, heroTop(), 'heal'); state.hp = e.hp ?? state.hp; }
        if (e.curse) { state.curses.push(e.curse); fxp('dark', heroAt.clone()); const c = T.curseInfo?.[e.curse]; show(`${T.curseGot}${c ? nm(c.name) : e.curse}`, c ? nm(c.does) : '', 'curse', 2300); }
        else if (e.blessed) show(T.blessed, '', 'boon', 1800);
        gone(e.poi);
        await wait(1000);
        break;
      }
      case 'leave': pop(T.leave, heroTop(), 'name', 900); await wait(350); break;
      case 'rest': { fxp('heal', heroAt.clone()); pop(`+${e.healed}`, heroTop(), 'heal'); state.hp = e.hp ?? state.hp; if (P) { P.kind = 'gate'; turned.set(P.id, 'gate'); P.g.add(beam(0x5fe0c8, 2.4)); } heroPlay('sit', true); await wait(1000); heroPlay('idle'); break; }
      case 'buy': { fxp('coins', heroTop()); pop(T.bought[e.what] ?? e.what, heroTop(), 'name', 1200); if (e.hp != null) state.hp = e.hp; await wait(600); break; }
      case 'gamble': { if (P) face(P.g.position); heroPlay('interact-right', true); await wait(500); if (e.won) { fxp('coins', heroTop()); gone(e.poi); await lootPops(e.lots, e.coins); } else { fxp('dark', (P?.g.position ?? heroAt).clone()); show(T.mimic, '', 'danger', 1400); gone(e.poi); await wait(600); } break; }
      case 'event': {
        if (['spring', 'herbs', 'supply'].includes(e.kind)) { fxp('heal', heroAt.clone()); if (e.healed) pop(`+${e.healed}`, heroTop(), 'heal'); if (e.kind === 'supply') pop(T.oilUp, heroTop().add(new V3(0.5, 0.25, 0)), 'oil'); if (e.hp != null) state.hp = e.hp; pop(T.things[e.kind], above(heroAt, 1.7), 'name', 1300); }
        if (e.kind === 'surge') { show(T.things.surge, T.surgeLine, 'danger', 1800); thicken(0.05, 3500); }
        if (e.kind === 'scrap') { pop(T.things.scrap, heroTop(), 'name', 1400); if (e.around) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = e.around[0] + dx, y = e.around[1] + dy; if (x >= 0 && y >= 0 && x < N && y < N && L.lit[y * N + x] === '1') lift(y * N + x); } }
        if (e.kind === 'rift') { fxp('portal', heroAt.clone()); pop(T.things.rift, heroTop(), 'name', 1200); }
        gone(e.poi);
        await wait(700);
        break;
      }
      case 'rift': fxp('portal', heroAt.clone().add(new V3(0, 0.4, 0))); await wait(300); break;
      case 'thorns': fxp('thorns', heroAt.clone().add(new V3(0, 0.4, 0))); pop(`-${e.d}`, heroTop(), 'hurt'); state.hp = e.hp ?? state.hp; break;
      case 'bridge': fallBridge(e.at); break;
      case 'alert': {
        if (!P) break;
        P.g.visible = true;
        await dressFoes(P, null);
        for (const f of P.foes ?? []) if (f) pop('!', f.g.getWorldPosition(new V3()).add(new V3(0, (f.top ?? 1) + 0.35, 0)), 'alert', 1200);
        pop(T.spotted, above(P.g.position, 1.9), 'name', 1300);
        await wait(420);
        const from = P.g.position.clone(), to = heroAt.clone().lerp(from, 1 / Math.max(1, from.distanceTo(heroAt)));
        for (const f of P.foes ?? []) if (f) playOn(f, 'run');
        face(from);
        await new Promise(res => { const t0 = performance.now(), ms = 380 + from.distanceTo(to) * 140; const go = () => { if (stopped) return res(); const u = Math.min(1, (performance.now() - t0) * Math.max(1, speed) / ms); P.g.position.lerpVectors(from, to, u); for (const f of P.foes ?? []) if (f) f.g.rotation.y = Math.atan2(heroAt.x - P.g.position.x, heroAt.z - P.g.position.z); if (u < 1 && !fast()) requestAnimationFrame(go); else { P.g.position.copy(to); res(); } }; go(); });
        for (const f of P.foes ?? []) if (f) playOn(f, 'idle');
        break;
      }
      case 'met': await met(e, P); break;
      case 'fight': await fight(e, P); break;
      case 'spoils': {
        if (e.key) pop(T.key, heroTop().add(new V3(0, 0.5, 0)), 'key', 1600);
        await lootPops(e.lots, e.coins);
        if (e.exit && P) { P.kind = 'exit'; turned.set(P.id, 'exit'); for (const f of P.foes ?? []) if (f) f.g.visible = false; P.g.visible = true; const b = beam(0xffd77a, 4); P.g.add(b); fxp('beam', P.g.position.clone()); show(T.exitOpen, '', 'win', 1800); }
        break;
      }
      case 'flee': {
        heroPlay('sprint'); pop(T.fled, heroTop(), 'name', 1200);
        if (e.lost) pop(`-${nm(e.lost)}`, heroTop().add(new V3(0, 0.3, 0)), 'hurt', 1500);
        if (P?.home) P.g.position.copy(P.home);
        if (!P && fightFoes) { for (const f of fightFoes.list) { fxp('poof', f.g.getWorldPosition(new V3())); } scene.remove(fightFoes.g); }
        fightFoes = null;
        dropBars();
        await wait(500);
        heroPlay('idle');
        break;
      }
      case 'tide': {
        state.tide = e.level;
        show(T.tideLevel(e.level), T.tideLine, 'tide', 2400);
        thicken(0.018, 0);
        if (e.pillar) { const g = beam(0xfff1b0, 7); at(e.pillar[0], e.pillar[1], g.position); scene.add(g); built.push(g); }
        if (e.drop) dropFall(e.drop);
        await wait(1200);
        break;
      }
      case 'down': break;
      case 'end': await finale(e); break;
    }
  }
  function bob(P) { const t0 = performance.now(), y0 = P.g.position.y; const go = () => { const u = (performance.now() - t0) / 600; P.g.position.y = y0 + Math.sin(Math.min(1, u) * Math.PI) * 0.18; if (u < 1) requestAnimationFrame(go); else P.g.position.y = y0; }; go(); }
  let densityPlus = 0;
  function thicken(by, ms) { densityPlus += by; if (ms) setTimeout(() => { densityPlus -= by; }, ms / Math.max(1, speed)); }
  function fallBridge([x, y]) {
    const i = y * N + x, o = new THREE.Object3D(), m = built.planks;
    if (!m) return;
    built.plankAt.forEach((pi_, k) => { if (pi_ !== i) return; m.getMatrixAt(k, o.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); o.position.y = -0.6; o.rotation.z = 0.6; o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
    fxp('poof', at(x, y).add(new V3(0, 0.1, 0)));
  }
  function dropFall(d) {
    const P = propOf(d.id);
    if (!P) return;
    P.g.visible = true;
    const g = beam(0x5fe0c8, 6); P.g.add(g);
    const y0 = 7, t0 = performance.now();
    const go = () => { const u = Math.min(1, (performance.now() - t0) / 900); P.g.position.y = y0 * (1 - u * u); if (u < 1) requestAnimationFrame(go); else { P.g.position.y = 0; fxp('smash', P.g.position.clone()); shake = 0.25; } };
    go();
  }

  let fightFoes = null;
  async function met(e, P) {
    let target = P;
    if (!P) {
      const g = new THREE.Group(), [, hx, hy] = data.path[pi], fwd = new V3(Math.sin(heroFace), 0, Math.cos(heroFace));
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => [hx + dx, hy + dy, dx * fwd.x + dy * fwd.z])
        .filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && PASS.has(L.t0[y * N + x])).sort((a, b) => b[2] - a[2]);
      at(...(open[0] ?? [hx, hy]).slice(0, 2), g.position);
      if (!open[0]) g.position.add(fwd.multiplyScalar(0.8));
      scene.add(g);
      target = {g, kind: e.from, foes: null, temp: true};
      await dressFoes(target, e.foes.map(f => ({...f})));
      for (const f of target.foes) if (f) { fxp('dark', f.g.getWorldPosition(new V3())); f.g.position.y = -0.8; rise(f.g); }
      show(e.from === 'ambush' ? T.ambush : e.from === 'hold' ? T.hold : e.from === 'mimic' ? T.mimic : T.met, '', 'danger', 1500);
    } else {
      P.g.visible = true;
      await dressFoes(P, e.foes.map(f => ({...f})));
      const boss = e.foes.find(f => f.boss);
      if (boss) show(nm(boss.name) ?? T.things.boss, `Lv${boss.lvl}`, 'boss', 2200);
      else if (e.from === 'elite') show(T.things.elite, '', 'danger', 1400);
    }
    for (const f of target.foes ?? []) if (f) { f.hp = f.max = e.foes[target.foes.indexOf(f)]?.max ?? 1; f.hp = e.foes[target.foes.indexOf(f)]?.hp ?? f.max; }
    fightFoes = {g: target.g, list: (target.foes ?? []).filter(Boolean), P: target, temp: !!target.temp};
    face(target.g.position);
    heroPlay('holding-right');
    const nextFight = data.timeline.slice(ti).find(x => x.k === 'fight');
    if (nextFight) fightOf(nextFight.fight);
    await wait(700);
  }
  function rise(g) { const t0 = performance.now(); const go = () => { const u = Math.min(1, (performance.now() - t0) / 600); g.position.y = -0.8 * (1 - u); if (u < 1) requestAnimationFrame(go); }; go(); }
  const bars = new Map();
  function hpBar(f) {
    let el = bars.get(f);
    if (!el) { el = document.createElement('i'); el.className = `f3-hp${f.boss ? ' boss' : ''}`; el.innerHTML = '<b></b>'; pops.append(el); bars.set(f, el); }
    const p = f.g.getWorldPosition(new V3()).add(new V3(0, (f.top ?? 1) + 0.25, 0));
    el.dataset.x = p.x; el.dataset.y = p.y; el.dataset.z = p.z;
    el.firstChild.style.width = `${Math.max(0, Math.min(100, f.hp / Math.max(1, f.max) * 100))}%`;
    place(el);
    return el;
  }
  const dropBars = () => { for (const el of bars.values()) el.remove(); bars.clear(); };
  async function fight(e, P) {
    const rec = await fightOf(e.fight);
    const F = fightFoes ?? {list: [], g: P?.g ?? new THREE.Group()};
    if (!fightFoes && P) { await dressFoes(P, null); F.list = P.foes.filter(Boolean); F.g = P.g; }
    if (rec) {
      rec.foes.forEach((f, k) => { if (F.list[k]) { F.list[k].hp = f.hp; F.list[k].max = f.max; } });
      for (const f of F.list) hpBar(f);
      const heroHit = () => heroTop().add(new V3(0, -0.4, 0));
      for (const x of rec.log) {
        if (stopped) return;
        if (x.k === 'round') { await wait(80); continue; }
        const foe = x.t != null && x.a === 0 ? F.list[x.t] : null, actor = x.a >= 100 ? F.list[x.a - 100] : null;
        if (x.a === 0 && foe && ['hit', 'echo', 'riposte', 'bash', 'mirror', 'merc', 'falcon', 'cleave'].includes(x.k)) {
          face(foe.g.getWorldPosition(new V3()));
          const mv = moves(); heroPlay(mv[Math.floor(Math.random() * mv.length)] ?? 'attack-melee-right', true);
          await wait(230);
          const p = foe.g.getWorldPosition(new V3()).add(new V3(0, 0.5, 0));
          fxp(x.c ? 'crit' : 'slash', p);
          if (x.c) shake = 0.18;
          pop(x.c ? `${x.d}!` : `${x.d}`, p.clone().add(new V3(0, 0.6, 0)), x.c ? 'crit' : 'dmg');
          foe.hp = x.h ?? Math.max(0, foe.hp - (x.d || 0)); hpBar(foe);
          if (x.heal != null) { state.hp = x.heal; pop(`+`, heroTop(), 'heal', 600); }
          await wait(260);
          continue;
        }
        if (actor && (x.k === 'hit')) {
          playOn(actor, 'attack-melee-right', true);
          await wait(220);
          if (x.miss) pop(x.dodge ? T.dodge : T.miss, heroHit(), 'miss');
          else { fxp(x.block ? 'block' : 'claw', heroHit()); pop(`-${x.d}`, heroHit().add(new V3(0, 0.3, 0)), 'hurt'); }
          if (x.h != null) state.hp = x.h;
          emit();
          setTimeout(() => playOn(actor, 'idle'), 500);
          await wait(260);
          continue;
        }
        if (actor && ['sweep', 'blast'].includes(x.k)) {
          playOn(actor, 'attack-melee-right', true);
          await wait(240);
          fxp(x.k === 'blast' ? 'slam' : 'smash', heroAt.clone().add(new V3(0, 0.2, 0)));
          shake = x.k === 'blast' ? 0.35 : 0.15;
          const me = (x.x ?? []).find(y => y.t === 0);
          if (me) { pop(me.miss ? T.miss : `-${me.d}`, heroHit(), me.miss ? 'miss' : 'hurt'); if (me.h != null) state.hp = me.h; }
          if (x.k === 'blast') show(T.blast, '', 'danger', 900);
          emit();
          setTimeout(() => playOn(actor, 'idle'), 500);
          await wait(300);
          continue;
        }
        if (x.k === 'gather' && actor) { fxp('zap', actor.g.getWorldPosition(new V3()).add(new V3(0, 0.6, 0))); await wait(200); continue; }
        if (x.k === 'enrage' && actor) { pop(T.enrage, actor.g.getWorldPosition(new V3()).add(new V3(0, actor.top + 0.5, 0)), 'crit', 1100); await wait(250); continue; }
        if (x.k === 'slain' && actor) {
          playOn(actor, 'die', true);
          fxp('poof', actor.g.getWorldPosition(new V3()).add(new V3(0, 0.3, 0)));
          state.kills++;
          const el = bars.get(actor); el?.remove(); bars.delete(actor);
          const g = actor.g; setTimeout(() => { g.visible = false; }, 900 / Math.max(1, speed));
          await wait(380);
          continue;
        }
        if (['heal', 'regen', 'mend'].includes(x.k)) { if (x.a === 0 && x.h != null) { state.hp = x.h; pop(`+${x.n ?? ''}`, heroTop(), 'heal', 700); } await wait(120); continue; }
        if (['summon', 'split'].includes(x.k) && actor && x.foes) {
          const base = F.list.length;
          await Promise.all(x.foes.map(async (f, k) => { try { const md = await kit.model(`vox/${f.kind}`); md.g.scale.setScalar(0.8); md.g.position.set((k ? 1 : -1) * 0.7, 0, 0.6); const one = {g: md.g, mixer: new THREE.AnimationMixer(md.inner), acts: {}, hp: f.hp, max: f.max, kind: f.kind, top: md.top * 0.8}; for (const c of md.clips) one.acts[c.name] = one.mixer.clipAction(c); playOn(one, 'idle'); F.g.add(md.g); F.list[x.n?.[k] ?? base + k] = one; fxp('dark', md.g.getWorldPosition(new V3())); hpBar(one); } catch { } }));
          await wait(400);
          continue;
        }
        if (x.k === 'hold') { fxp('stun', heroTop()); pop(T.held, heroTop(), 'miss', 900); await wait(260); continue; }
        if (x.k === 'bleed' && F.list[x.t]) { F.list[x.t].hp = x.h; hpBar(F.list[x.t]); await wait(90); continue; }
        await wait(60);
      }
    }
    if (e.fell) {
      heroPlay('die', true);
      state.hp = 0;
      emit();
      await wait(1400);
    } else if (e.won) {
      for (const f of F.list) if (f?.g.visible) { playOn(f, 'die', true); fxp('poof', f.g.getWorldPosition(new V3())); }
      dropBars();
      heroPlay('emote-yes', true);
      if (F.P && !F.temp && F.P.kind !== 'boss') gone(F.P.id);
      if (F.temp) setTimeout(() => scene.remove(F.g), 900);
      if (F.P?.kind === 'boss') for (const f of F.P.foes ?? []) if (f) setTimeout(() => { f.g.visible = false; }, 900);
      show(T.won, '', 'win', 1100);
      fightFoes = null;
      await wait(700);
      heroPlay('idle');
    } else {
      dropBars();
    }
    if (e.hp != null) { state.hp = e.hp; state.max = e.max ?? state.max; }
  }
  async function finale(e) {
    if (e.status === 'out') {
      const b = beam(0xfff1b0, 8); b.position.copy(heroAt); scene.add(b); built.push(b);
      fxp('beam', heroAt.clone());
      heroPlay('emote-yes', true);
      await wait(900);
      const t0 = performance.now(); const go = () => { const u = Math.min(1, (performance.now() - t0) / 1400); hero.g.position.y = u * 3; hero.g.traverse(o => { if (o.material && 'opacity' in o.material) { o.material.transparent = true; } }); if (u < 1 && !stopped) requestAnimationFrame(go); }; go();
      await wait(1500);
    } else {
      if (state.hp > 0) heroPlay('die', true);
      show(e.how === 'dark' ? T.dark : e.status === 'timeout' ? T.timeUp : T.lostTitle, '', 'lost', 2200);
      thicken(0.12, 0);
      await wait(1600);
    }
    ended = true;
    emit();
    onEnd(e.status);
  }

  const clock = new THREE.Clock();
  const camPos = new V3(), lookAt = new V3();
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()), now = performance.now();
    const w = host.clientWidth, h = host.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); }
    if (hero) {
      hero.g.position.x = heroAt.x; hero.g.position.z = heroAt.z;
      let d = heroFace - hero.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); hero.g.rotation.y += d * Math.min(1, dt * 10);
      hero.mixer.update(dt * Math.min(3, speed) * (playing ? 1 : 0));
      if (!busyWalking() && hero.anim?.startsWith('walk') && playing && pi >= (data?.path.length ?? 0) - 1) heroPlay('idle');
    }
    const sight = data?.path[pi]?.[3] ?? 2;
    lantern.position.set(heroAt.x + 0.2, 1.4, heroAt.z + 0.2);
    lantern.distance += ((sight + 3) * 1.4 - lantern.distance) * Math.min(1, dt * 3);
    lantern.intensity = 16 + Math.sin(now / 130) * 1.1 + Math.sin(now / 47) * 0.5;
    scene.fog.density += ((FOG_DENSITY[li] ?? 0.06) + state.tide * 0.01 + densityPlus - scene.fog.density) * Math.min(1, dt * 1.5);
    for (const p of props.values()) { p.mixer?.update(dt); for (const f of p.foes ?? []) f?.mixer.update(dt * (playing ? Math.min(2, speed) : 0)); }
    if (fightFoes?.temp) for (const f of fightFoes.list) f.mixer.update(dt * (playing ? Math.min(2, speed) : 0));
    scene.traverse(o => { if (o.userData.spin) o.rotation.y += dt * 1.4; if (o.userData.pulse) o.children.forEach((c, k) => { if (c.material?.opacity != null && k < 2) c.material.opacity = 0.22 + Math.sin(now / 400 + k) * 0.08; }); if (o.userData.bob) o.position.y = 0.4 + Math.sin(now / 500) * 0.08; });
    if (built?.water) mats.water.emissiveIntensity = 0.8 + Math.sin(now / 700) * 0.2;
    if (cover && lifting.length) coverStep(now);
    focus.lerp(heroAt, Math.min(1, dt * 4));
    const yaw = Math.PI * 0.18 + yawOff, dist = 9 * zoom;
    camPos.set(focus.x + Math.sin(yaw) * dist * 0.42, dist * 1.05, focus.z + Math.cos(yaw) * dist * 0.42);
    if (shake > 0 && !calm) { camPos.x += (Math.random() - 0.5) * shake; camPos.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 1.6); }
    camera.position.lerp(camPos, Math.min(1, dt * 5));
    lookAt.copy(focus).add(new V3(0, 0.4, 0));
    camera.lookAt(lookAt);
    motes.position.set(focus.x, 0, focus.z);
    motes.rotation.y += dt * 0.03;
    fx?.tick(now);
    for (const el of pops.children) if (el.dataset.x) place(el);
    renderer.render(scene, camera);
  }
  let walking = false;
  const busyWalking = () => walking;

  let runner = null;
  async function run() {
    if (busy) return;
    busy = true;
    try {
      while (!stopped) {
        if (needRebuild) rebuild();
        if (pi + 1 < data.path.length) {
          walking = true;
          const wasFast = fast();
          await stepTo(pi + 1);
          walking = false;
          if (wasFast && !fast()) { heroPlay('idle'); dropBars(); pops.replaceChildren(); }
          if (live && data.path.length - pi > 40 && speed < 4) speedTo(4, true);
          continue;
        }
        while (ti < data.timeline.length) { await beat(data.timeline[ti++]); emit(); }
        if (!live || ended) break;
        if (autoFast) speedTo(1, true);
        hud.querySelector('.f3-live').hidden = false;
        await wait(800);
      }
    } finally { busy = false; walking = false; }
  }
  let autoFast = false;
  function rebuild() {
    needRebuild = false;
    const keep = coverAt;
    buildLayer(li);
    keep?.forEach((v, i) => { if (v) { coverAt[i] = 1; lifting.push({i, t0: 0}); } });
    for (const p of props.values()) if (coverAt[p.ti] && !p.told) p.g.visible = true;
  }
  function speedTo(s, auto = false) { speed = s; autoFast = auto && s > 1; hud.querySelector('.f3-speed').textContent = `${s}×`; }
  function playIcon() { hud.querySelector('.f3-play').innerHTML = playing ? '<svg viewBox="0 0 8 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h3v10H0zM5 0h3v10H5z"/></svg>' : '<svg viewBox="0 0 8 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h2v1h2v1h2v4H6v1H4v1H2v1H0z"/></svg>'; hud.querySelector('.f3-play').setAttribute('aria-label', playing ? T.pause : T.play); }
  hud.querySelector('.f3-play').addEventListener('click', () => { playing = !playing; playIcon(); });
  hud.querySelector('.f3-speed').addEventListener('click', () => speedTo(speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? 8 : 1));
  hud.querySelector('.f3-again').addEventListener('click', () => restart());
  const track = hud.querySelector('.f3-track');
  track.addEventListener('click', e => { const r = track.getBoundingClientRect(), n = data?.path.length ?? 0; if (n) seek(Math.max(1, Math.round((e.clientX - r.left) / r.width * n))); });
  async function seek(k) {
    if (k <= pi + 1) { await restart(k); return; }
    fastTo = k;
  }
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, yaw: yawOff, moved: 0}; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag) { yawOff = drag.yaw + (e.clientX - drag.x) / 160; drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y)); } });
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new V3(0, 1, 0), 0), hit = new V3();
  canvas.addEventListener('pointerup', e => {
    const d = drag;
    drag = null;
    if (!onPick || !d || d.moved > 6 || !N) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height * 2 - 1)}, camera);
    if (!ray.ray.intersectPlane(ground, hit)) return;
    const x = Math.floor(hit.x + N / 2), y = Math.floor(hit.z + N / 2);
    if (x >= 0 && y >= 0 && x < N && y < N) onPick(x, y);
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.45, Math.min(1.8, zoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, {passive: false});
  playIcon();

  function progress() {
    const n = data?.path.length ?? 0;
    hud.querySelector('.f3-track b').style.width = `${n ? ((pi + 1) / n) * 100 : 0}%`;
    hud.querySelector('.f3-step').textContent = T.stepOf(Math.max(0, pi + 1), n);
  }
  async function restart(seekTo = -1) {
    stopped = true;
    while (busy) await new Promise(r => setTimeout(r, 30));
    stopped = false;
    for (const k of ['boons', 'curses']) state[k] = [];
    Object.assign(state, {hp: data.path.length ? null : 0, kills: 0, searched: 0, tide: 0});
    pi = -1; ti = 0; ended = false; densityPlus = 0; goneIds.clear(); turned.clear(); needRebuild = false; fightFoes = null; dropBars(); pops.replaceChildren(); banner.hidden = true;
    fightCache.clear();
    buildLayer(data.path[0]?.[0] ?? 0);
    state.layer = li;
    state.max = data.max0 ?? data.max; state.hp = state.max;
    await dressHero();
    const [, x, y] = data.path[0] ?? [0, 0, 0];
    heroAt.copy(at(x, y)); hero.g.position.copy(heroAt); focus.copy(heroAt); camera.position.set(heroAt.x + 4, 8, heroAt.z + 6);
    hud.querySelector('.f3-live').hidden = true;
    speedTo(live ? 1 : speed);
    fastTo = seekTo;
    runner = run();
  }
  const _onState = onState;
  onState = s => { progress(); _onState(s); };

  frame();
  return {
    async load(d, {isLive = false} = {}) {
      data = d; live = isLive;
      if (live) {
        await restart();
        return;
      }
      await restart();
    },
    update(d) {
      if (!data || d.run?.run !== data.run?.run) return;
      const grew = d.layers[li]?.tiles !== data.layers[li]?.tiles || d.layers[li]?.things.length !== data.layers[li]?.things.length;
      data = d; live = d.live;
      if (grew) needRebuild = true;
      if (needRebuild && !busy) rebuild();
      if (!busy && !ended) runner = run();
    },
    get live() { return live; },
    destroy() { stopped = true; cancelAnimationFrame(raf); renderer.dispose(); canvas.remove(); hud.remove(); },
  };
}

let THREE;
const MAT = {};
function material(ghost) {
  const k = ghost ? 'ghost' : 'solid';
  MAT[k] ??= new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true, ...(ghost ? {transparent: true, opacity: 0.78, depthWrite: false} : {})});
  return MAT[k];
}
const glowMaterial = () => (MAT.glow ??= new THREE.MeshBasicMaterial({vertexColors: true}));

function box(out, [x, y, z, w, h, d, color], bone, shade = true, lit = 1) {
  const c = new THREE.Color(color), x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
  const faces = [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 0.86], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0.8],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 1.06], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0.6],
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0.95], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0.74]];
  for (const [a, b, cc, d, k] of faces) {
    const base = out.pos.length / 3, f = shade ? k : lit, most = shade ? 1 : Infinity;
    out.pos.push(...a, ...b, ...cc, ...d);
    for (let i = 0; i < 4; i++) { out.col.push(Math.min(most, c.r * f), Math.min(most, c.g * f), Math.min(most, c.b * f)); out.skin.push(bone, 0, 0, 0); out.weight.push(1, 0, 0, 0); }
    out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function build(parts, {ghost = false} = {}) {
  const bones = [], byName = {}, out = {pos: [], col: [], skin: [], weight: [], idx: []}, glow = {pos: [], col: [], skin: [], weight: [], idx: []};
  const root = new THREE.Bone();
  root.name = 'root';
  bones.push(root);
  byName.root = {bone: root, i: 0, world: [0, 0, 0]};
  for (const p of parts) {
    const b = new THREE.Bone();
    b.name = p.name;
    b.position.set(...p.at);
    const parent = byName[p.parent ?? 'root'];
    parent.bone.add(b);
    const world = [parent.world[0] + p.at[0], parent.world[1] + p.at[1], parent.world[2] + p.at[2]];
    byName[p.name] = {bone: b, i: bones.length, world};
    bones.push(b);
    for (const bx of p.boxes) box(bx[7] ? glow : out, [bx[0] + world[0], bx[1] + world[1], bx[2] + world[2], bx[3], bx[4], bx[5], bx[6]], bones.length - 1, !bx[7], bx[7] || 1);
  }
  const geoOf = o => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.skin, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(o.weight, 4));
    geo.setIndex(o.idx);
    geo.computeVertexNormals();
    return geo;
  };
  const skeleton = new THREE.Skeleton(bones), mesh = new THREE.SkinnedMesh(geoOf(out), material(ghost));
  mesh.add(root);
  mesh.bind(skeleton);
  mesh.frustumCulled = false;
  const scene = new THREE.Group();
  scene.add(mesh);
  if (glow.pos.length) {
    const lit = new THREE.SkinnedMesh(geoOf(glow), glowMaterial());
    lit.name = 'glow';
    lit.bind(skeleton);
    lit.frustumCulled = false;
    scene.add(lit);
  }
  return {scene, byName};
}

function clip(name, dur, spec, byName) {
  const tracks = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [bone, keys] of Object.entries(spec)) {
    const b = byName[bone];
    if (!b) continue;
    const times = keys.map(k => k[0] * dur), quats = [], pos = [];
    for (const [, rx = 0, ry = 0, rz = 0, dy = 0] of keys) {
      q.setFromEuler(e.set(rx, ry, rz));
      quats.push(q.x, q.y, q.z, q.w);
      pos.push(b.bone.position.x, b.bone.position.y + dy, b.bone.position.z);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, quats));
    if (keys.some(k => k[4])) tracks.push(new THREE.VectorKeyframeTrack(`${bone}.position`, times, pos));
  }
  return new THREE.AnimationClip(name, dur, tracks);
}
const swing = (a, base = 0) => [[0, base + a], [0.25, base], [0.5, base - a], [0.75, base], [1, base + a]];
const swingB = (a, base = 0) => [[0, base - a], [0.25, base], [0.5, base + a], [0.75, base], [1, base - a]];
const bob = (h, base = 0) => [[0, base, 0, 0, 0], [0.25, base, 0, 0, h], [0.5, base, 0, 0, 0], [0.75, base, 0, 0, h], [1, base, 0, 0, 0]];
const rx = keys => keys.map(([t, a, , , dy]) => [t, a, 0, 0, dy ?? 0]);

function beastClips(byName, {tail = 0} = {}) {
  const legs = s => ({legFL: rx(swing(s)), legBR: rx(swing(s)), legFR: rx(swingB(s)), legBL: rx(swingB(s))});
  const still = {legFL: [[0, 0]], legFR: [[0, 0]], legBL: [[0, 0]], legBR: [[0, 0]]};
  return [
    clip('idle', 2.4, {body: [[0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0.25], [1, 0, 0, 0, 0]], head: [[0, 0], [0.3, 0.06, 0.12], [0.6, 0, -0.1], [1, 0]], ...(tail ? {tail: [[0, 0, 0.3], [0.5, 0, -0.3], [1, 0, 0.3]]} : {}), ...still}, byName),
    clip('walk', 0.8, {body: bob(0.3), head: [[0, 0.05], [0.5, -0.05], [1, 0.05]], ...legs(0.55), ...(tail ? {tail: [[0, 0, 0.25], [0.5, 0, -0.25], [1, 0, 0.25]]} : {})}, byName),
    clip('run', 0.45, {body: [[0, 0.06, 0, 0, 0], [0.5, -0.06, 0, 0, 0.7], [1, 0.06, 0, 0, 0]], head: [[0, 0.1], [0.5, -0.1], [1, 0.1]], ...legs(0.9)}, byName),
    clip('eat', 2, {head: [[0, 0.1], [0.2, 0.75], [0.4, 0.62], [0.6, 0.78], [0.8, 0.62], [1, 0.1]], body: [[0, 0.04], [1, 0.04]], ...still}, byName),
    clip('attack-melee-right', 0.6, {body: [[0, 0, 0, 0, 0], [0.25, -0.18, 0, 0, 0.6], [0.5, 0.15, 0, 0, 0], [1, 0, 0, 0, 0]], head: [[0, 0], [0.3, -0.3], [0.5, 0.4], [1, 0]], ...legs(0.3)}, byName),
    clip('die', 0.9, {root: [[0, 0, 0, 0], [0.6, 0, 0, 1.45], [1, 0, 0, 1.57]], head: [[0, 0], [1, 0.4]]}, byName),
  ];
}
function walkerClips(byName, {reach = 0, float = false} = {}) {
  const arms = (a, base = -reach) => ({armL: rx(swing(a, base)), armR: rx(swingB(a, base))});
  const legs = a => (float ? {} : {legL: rx(swingB(a)), legR: rx(swing(a))});
  return [
    clip('idle', 2.6, {body: float ? [[0, 0, 0, 0, 0], [0.5, 0, 0, 0, 1.2], [1, 0, 0, 0, 0]] : [[0, 0, 0, 0, 0], [0.5, 0.02, 0, 0, 0.2], [1, 0, 0, 0, 0]], head: [[0, 0, 0.1], [0.5, 0, -0.1], [1, 0, 0.1]], ...arms(0.06), ...(float ? {} : {legL: [[0, 0]], legR: [[0, 0]]})}, byName),
    clip('walk', 0.9, {body: float ? [[0, 0.1, 0, 0, 0], [0.5, 0.1, 0, 0, 1], [1, 0.1, 0, 0, 0]] : bob(0.35), ...arms(reach ? 0.15 : 0.6), ...legs(0.6)}, byName),
    clip('run', 0.5, {body: bob(0.6, 0.1), ...arms(reach ? 0.25 : 0.9), ...legs(0.95)}, byName),
    clip('eat', 2.2, {head: [[0, 0], [0.3, 0.5], [0.7, 0.5], [1, 0]], armR: [[0, -0.6], [0.5, -1.2], [1, -0.6]], armL: [[0, -reach]]}, byName),
    clip('attack-melee-right', 0.6, {armR: [[0, -reach], [0.3, -2.6], [0.55, -0.4], [1, -reach]], body: [[0, 0], [0.3, -0.12], [0.55, 0.2], [1, 0]], armL: [[0, -reach]]}, byName),
    clip('die', 1, {root: [[0, 0, 0, 0], [0.7, 0, 0, -1.4], [1, 0, 0, -1.57]], armL: [[0, 0], [1, -0.4]], armR: [[0, 0], [1, -0.4]]}, byName),
  ];
}

function slimeClips(byName) {
  return [
    clip('idle', 1.6, {body: [[0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0.5], [1, 0, 0, 0, 0]]}, byName),
    clip('walk', 0.7, {body: [[0, 0, 0, 0, 0], [0.5, 0.12, 0, 0, 2.2], [1, 0, 0, 0, 0]]}, byName),
    clip('run', 0.45, {body: [[0, 0, 0, 0, 0], [0.5, 0.18, 0, 0, 3], [1, 0, 0, 0, 0]]}, byName),
    clip('eat', 2, {body: [[0, 0], [0.5, 0.25], [1, 0]]}, byName),
    clip('attack-melee-right', 0.6, {body: [[0, 0, 0, 0, 0], [0.3, -0.3, 0, 0, 1.8], [0.55, 0.4, 0, 0, 0], [1, 0, 0, 0, 0]]}, byName),
    clip('die', 0.9, {root: [[0, 0, 0, 0], [0.6, 0, 0, 1.45], [1, 0, 0, 1.57]]}, byName),
  ];
}

function beast({l, w, h, leg, legW = 2, head: [hw, hh, hl], headAt = 0.55, coat, belly, hoof, eye = 0x1a1010, extra = {}, tail = null}) {
  const y = leg, fz = l / 2;
  const parts = [
    {name: 'body', at: [0, y, 0], boxes: [[0, 0, 0, w, h, l, coat], [0, -0.01, 0, w - 1, 1, l - 2, belly], ...(extra.body ?? [])]},
    {name: 'head', parent: 'body', at: [0, h * headAt, fz - 0.5], boxes: [[0, 0, hl / 2, hw, hh, hl, coat], [-(hw / 2 - 0.9), hh * 0.55, hl - 0.6, 0.9, 0.9, 0.5, eye], [hw / 2 - 0.9, hh * 0.55, hl - 0.6, 0.9, 0.9, 0.5, eye], ...(extra.head ?? [])]},
    ...[['legFL', -1, 1], ['legFR', 1, 1], ['legBL', -1, -1], ['legBR', 1, -1]].map(([name, sx, sz]) => ({name, at: [sx * (w / 2 - legW / 2), y, sz * (l / 2 - legW / 2 - 0.4)],
      boxes: [[0, -leg, 0, legW, leg, legW, coat], [0, -leg, 0, legW + 0.05, 1, legW + 0.05, hoof]]})),
    ...(tail ? [{name: 'tail', parent: 'body', at: [0, h * 0.75, -fz], boxes: tail}] : []),
  ];
  return parts;
}
function walker({skin, shirt, pants, boots, hair, eye = 0x1a1010, s = 1, extra = {}, legs = true}) {
  const L = 6 * s, T = 6 * s, A = 5.5 * s, Hd = 5 * s;
  return [
    {name: 'body', at: [0, L, 0], boxes: [[0, 0, 0, 6 * s, T, 3.2 * s, shirt], ...(extra.body ?? [])]},
    {name: 'head', parent: 'body', at: [0, T, 0], boxes: [[0, 0, 0, Hd, Hd, Hd, skin], [0, Hd - 1.2 * s, -0.2 * s, Hd + 0.2, 1.3 * s, Hd - 0.2, hair], [-1.1 * s, Hd * 0.45, Hd / 2, 0.9 * s, 0.9 * s, 0.3, eye], [1.1 * s, Hd * 0.45, Hd / 2, 0.9 * s, 0.9 * s, 0.3, eye], ...(extra.head ?? [])]},
    {name: 'armL', parent: 'body', at: [-4 * s, T - 0.6 * s, 0], boxes: [[0, -A, 0, 2 * s, A, 2 * s, extra.sleeve ?? shirt], [0, -A, 0, 2 * s + 0.02, 1.2 * s, 2 * s + 0.02, skin], ...(extra.armL ?? [])]},
    {name: 'armR', parent: 'body', at: [4 * s, T - 0.6 * s, 0], boxes: [[0, -A, 0, 2 * s, A, 2 * s, extra.sleeve ?? shirt], [0, -A, 0, 2 * s + 0.02, 1.2 * s, 2 * s + 0.02, skin], ...(extra.armR ?? [])]},
    ...(legs ? [{name: 'legL', at: [-1.5 * s, L, 0], boxes: [[0, -L, 0, 2.6 * s, L, 2.6 * s, pants], [0, -L, 0.2 * s, 2.7 * s, 1.4 * s, 3 * s, boots]]},
      {name: 'legR', at: [1.5 * s, L, 0], boxes: [[0, -L, 0, 2.6 * s, L, 2.6 * s, pants], [0, -L, 0.2 * s, 2.7 * s, 1.4 * s, 3 * s, boots]]}] : []),
  ];
}

const npc = (o, reach = 0) => [walker(o), walkerClips, {reach}];
const NPCS = {
  npc_smith: () => npc({skin: 0xc68863, shirt: 0x8a5a3a, pants: 0x3a2a1a, boots: 0x2a1a10, hair: 0x2a1a10, extra: {
    body: [[0, 0.2, 1.62, 4.6, 5, 0.1, 0x3a2a1a]], head: [[0, -0.4, 2.4, 3.6, 2, 0.4, 0x5a3a22]], sleeve: 0xc68863, armR: [[0, -7, 0.6, 0.6, 3, 0.6, 0x6b4a2e], [0, -4.6, 0.6, 1.8, 1.2, 1.2, 0x6a6a72]]}}, 0.4),
  npc_healer: () => npc({skin: 0xf2c9a0, shirt: 0x3e7a5a, pants: 0x3e7a5a, boots: 0x2e5a42, hair: 0xe8dcc0, extra: {
    head: [[0, 3.6, -0.4, 5.6, 2.2, 5.4, 0x2e5a42]], body: [[0, -5.4, 0, 6.4, 5.4, 3.6, 0x3e7a5a], [0, 4.8, 1.62, 1.2, 1.2, 0.1, 0xe8c547]],
    armR: [[0.6, -8, 0.8, 0.6, 12, 0.6, 0x8a5a34], [0.6, 3.6, 0.8, 1.4, 1.4, 1.4, 0x7fe3ff]]}}, 0.3),
  npc_innkeeper: () => npc({skin: 0xe0ac7e, shirt: 0xf4efe0, pants: 0x4a3020, boots: 0x2a1a10, hair: 0x8a5a2e, extra: {
    body: [[0, 0.6, 0.6, 6.6, 4.6, 4.2, 0xf4efe0], [0, 0.4, 1.62, 6, 3.2, 1.6, 0x6e4a2a]], armR: [[0, -6.4, 1, 1.4, 1.6, 1.4, 0xc8a050], [0, -4.8, 1, 1.4, 0.4, 1.4, 0xf4efe0]]}}, 0.6),
  npc_priest: () => npc({skin: 0xf2c9a0, shirt: 0xf4efe0, pants: 0xf4efe0, boots: 0xc8b690, hair: 0x9a9a9a, extra: {
    head: [[0, 4.8, 0, 3.6, 3.4, 3.6, 0xf4efe0], [0, 5.6, 1.82, 1, 2, 0.1, 0xe8c547]], body: [[0, -5.4, 0, 6.6, 5.4, 3.8, 0xf4efe0], [0, 0, 1.62, 1.2, 6, 0.1, 0xe8c547], [0, 3.4, 1.62, 3.4, 1, 0.1, 0xe8c547]],
    armL: [[0, -5.6, 1.4, 2.4, 2.8, 0.8, 0x8a2e2e]]}}, 0.5),
  npc_guard: () => npc({skin: 0xe0ac7e, shirt: 0x8d939e, pants: 0x4a4a52, boots: 0x2a2a30, hair: 0x6a707a, extra: {
    head: [[0, 2.6, 0, 5.4, 2.8, 5.4, 0x8d939e], [0, 1.2, 2.72, 3.8, 0.6, 0.1, 0x2a2a30]], body: [[0, 0, 1.62, 6, 6, 0.1, 0xb5452f], [0, 4.6, 0, 8, 1.4, 3.6, 0x8d939e]],
    armR: [[0, -7, 0.8, 0.5, 14, 0.5, 0x6b4a2e], [0, 7, 0.8, 1, 2, 1, 0xc8ccd4]], armL: [[-1.2, -5.6, 0.6, 0.6, 4, 3.6, 0x6e4a2a]]}}, 0.1),
  npc_merchant: () => npc({skin: 0x8d5a3b, shirt: 0x7a4a8a, pants: 0x3a2440, boots: 0x2a1a20, hair: 0x14101a, extra: {
    head: [[0, 4.4, 0, 5.6, 2.2, 5.6, 0xe8c547], [0, 6, 0, 3, 1, 3, 0xe8c547], [0, 4.6, 2.82, 1, 1, 0.1, 0xd4382e]], body: [[0, 0, 1.62, 1.8, 6, 0.1, 0xe8c547], [2.6, 0, 1.4, 1.6, 1.8, 1, 0xa8784e]]}}, 0.5),
  npc_quartermaster: () => npc({skin: 0xd9a07a, shirt: 0x4f6a5a, pants: 0x4a3a2a, boots: 0x2a2418, hair: 0x6a4a2e, extra: {
    head: [[0, 4.4, 0, 6.8, 0.4, 6.8, 0x6e4a2a], [0, 4.8, 0, 4.8, 1.7, 4.8, 0x6e4a2a], [0, 4.8, 0, 4.9, 0.45, 4.9, 0xc8a050], [0, -0.3, 2.3, 4.4, 2, 0.6, 0x6a4a2e]],
    body: [[0, 0.4, 0, 6.2, 0.8, 3.4, 0x5a3a22], [0, 0.5, 1.72, 0.8, 0.6, 0.1, 0xc8a050], [0, 2.8, 1.62, 0.5, 0.5, 0.1, 0xc8a050], [0, 4.3, 1.62, 0.5, 0.5, 0.1, 0xc8a050],
      [3.4, 0, 0.3, 0.9, 2.2, 2.4, 0x6e4a2a], [3.4, 2.2, 0.3, 0.6, 3.8, 0.6, 0x5a3a22]],
    armR: [[0, -6.4, 1.6, 3, 4, 0.5, 0x8a5a34], [0, -6, 1.88, 2.4, 3.2, 0.1, 0xf4efe0], [0.4, -4.6, 1.95, 1.6, 0.25, 0.05, 0x3a3a40], [0.4, -5.4, 1.95, 1.6, 0.25, 0.05, 0x3a3a40]]}}, 0.5),
  npc_builder: () => npc({skin: 0xd9a07a, shirt: 0x5f7488, pants: 0x5a4a32, boots: 0x2a2018, hair: 0x8a4a2a, extra: {
    head: [[0, 4.5, 0, 6.6, 0.4, 6.6, 0xc8a050], [0, 4.9, 0, 4.6, 1.5, 4.6, 0xd4b058], [0, 4.9, 0, 4.7, 0.45, 4.7, 0x8a5a34]],
    body: [[0, 0.3, 0, 6.2, 0.9, 3.4, 0x5a3a22], [2.5, -0.4, 1.3, 1.6, 1.9, 1.1, 0x6e4a2a], [-1.2, 0.5, 1.72, 0.7, 0.5, 0.1, 0xc8a050]],
    armL: [[0, -5.9, 1.3, 1, 1, 4.4, 0xdfe8ef], [0, -5.9, 1.3, 1.05, 1.05, 0.7, 0x4a7ab0]],
    armR: [[0, -7.6, 0.8, 0.6, 3.6, 0.6, 0x6b4a2e], [0, -4.5, 0.8, 2.2, 1.4, 1.4, 0x8a5a34]]}}, 0.4),
  npc_elder: () => npc({skin: 0xe0ac7e, shirt: 0x6a6a72, pants: 0x5a5a62, boots: 0x3a3a40, hair: 0xe8e8e8, extra: {
    head: [[0, -3, 2.3, 3.4, 3.6, 0.8, 0xe8e8e8], [0, 4.6, -0.2, 5.2, 0.8, 5.2, 0xe8e8e8]], body: [[0, -5.4, 0, 6.4, 5.4, 3.6, 0x6a6a72]],
    armR: [[0.8, -11.6, 1, 0.6, 11, 0.6, 0x5a3a22], [0.8, -1, 1, 1.2, 1, 1.2, 0x5a3a22]]}}, 0.35),
};

const KINDS = {
  hog: () => [beast({l: 12, w: 7, h: 6, leg: 3, head: [6, 5, 4], headAt: 0.15, coat: 0xb97a6a, belly: 0xd9a090, hoof: 0x3a2420, extra: {
    head: [[0, 0.8, 4.4, 3.4, 2.4, 1.2, 0xe8a8a0], [-0.8, 1.6, 5, 0.6, 0.6, 0.2, 0x5a3030], [0.8, 1.6, 5, 0.6, 0.6, 0.2, 0x5a3030], [-2, 0.5, 4.2, 0.6, 1.8, 0.6, 0xf4efe0], [2, 0.5, 4.2, 0.6, 1.8, 0.6, 0xf4efe0],
      [-2.4, 5, 1, 1.4, 1.4, 1, 0x9a5a4a], [2.4, 5, 1, 1.4, 1.4, 1, 0x9a5a4a]],
    body: [[0, 5.6, 1, 2, 0.8, 7, 0x8a5a4a]]}, tail: [[0, -0.5, -0.4, 0.8, 1.6, 0.8, 0x9a5a4a]]}), beastClips],
  deer: () => [beast({l: 11, w: 5, h: 5, leg: 7, legW: 1.4, head: [3.6, 4, 4.5], headAt: 0.85, coat: 0xa8743e, belly: 0xe8d8b0, hoof: 0x2a1a10, extra: {
    head: [[0, 0.6, 4.6, 2.2, 1.6, 1, 0x2a1a10], [-1.2, 4, 0.8, 0.6, 3, 0.6, 0xe8d8b0], [1.2, 4, 0.8, 0.6, 3, 0.6, 0xe8d8b0], [-2.1, 6, 0.8, 2, 0.6, 0.6, 0xe8d8b0], [2.1, 6, 0.8, 2, 0.6, 0.6, 0xe8d8b0],
      [-2.9, 6.6, 0.8, 0.6, 1.6, 0.6, 0xe8d8b0], [2.9, 6.6, 0.8, 0.6, 1.6, 0.6, 0xe8d8b0], [-1.4, 7, 0.8, 0.6, 1.4, 0.6, 0xe8d8b0], [1.4, 7, 0.8, 0.6, 1.4, 0.6, 0xe8d8b0],
      [-2.2, 3.4, -0.2, 1.2, 1.6, 0.6, 0x8a5a2e], [2.2, 3.4, -0.2, 1.2, 1.6, 0.6, 0x8a5a2e]],
    body: [[-1.6, 3.6, -2, 0.8, 0.8, 0.8, 0xe8d8b0], [1.4, 4, 1, 0.8, 0.8, 0.8, 0xe8d8b0], [0.2, 4.4, -3.5, 0.8, 0.8, 0.8, 0xe8d8b0]]}, tail: [[0, -1, -0.4, 1.4, 1.6, 0.8, 0xf4efe0]]}), beastClips],
  fox: () => [beast({l: 10, w: 4.4, h: 4, leg: 3.2, legW: 1.4, head: [4.2, 3.6, 3.6], headAt: 0.55, coat: 0xe8742e, belly: 0xf4efe0, hoof: 0x1a1010, extra: {
    head: [[0, 0.2, 3.8, 2, 1.6, 1.8, 0xf4efe0], [0, 1, 4.7, 0.8, 0.7, 0.4, 0x1a1010], [-1.4, 3.6, 0.6, 1.2, 1.8, 0.8, 0xe8742e], [1.4, 3.6, 0.6, 1.2, 1.8, 0.8, 0xe8742e],
      [-1.4, 4.8, 0.6, 0.8, 0.6, 0.6, 0x1a1010], [1.4, 4.8, 0.6, 0.8, 0.6, 0.6, 0x1a1010]],
    body: [[0, 0.6, 4.6, 3, 2.4, 1, 0xf4efe0]]}, tail: [[0, -1.6, -2.4, 2.4, 2.4, 5, 0xe8742e], [0, -1.6, -5.4, 2.4, 2.4, 1.6, 0xf4efe0]]}), beastClips, {tail: 1}],
  beaver: () => [beast({l: 9, w: 6, h: 5.4, leg: 1.8, legW: 1.8, head: [5, 4.4, 3.4], headAt: 0.2, coat: 0x8a5a34, belly: 0xa8784e, hoof: 0x3a2418, extra: {
    head: [[0, 0.2, 3.4, 3, 1.8, 0.8, 0xa8784e], [-0.5, -0.8, 3.5, 0.8, 1.2, 0.4, 0xf4efe0], [0.5, -0.8, 3.5, 0.8, 1.2, 0.4, 0xf4efe0], [0, 1.4, 3.9, 1, 0.7, 0.3, 0x1a1010],
      [-2.2, 4.2, 0.6, 1, 0.8, 0.8, 0x5a3a22], [2.2, 4.2, 0.6, 1, 0.8, 0.8, 0x5a3a22]]}, tail: [[0, -4.4, -3.6, 4, 0.8, 6, 0x4a3020], [0, -4.35, -3.6, 3, 0.85, 4, 0x3a2418]]}), beastClips, {tail: 1}],
  tiger: () => [beast({l: 14, w: 6, h: 5.6, leg: 5, legW: 2, head: [5.4, 5, 4.4], headAt: 0.5, coat: 0xe8842e, belly: 0xf4efe0, hoof: 0xe8842e, extra: {
    head: [[0, 0, 4.4, 3.2, 2.4, 1.2, 0xf4efe0], [0, 1.6, 5, 1.2, 0.8, 0.4, 0x3a1a10], [-2, 4.8, 0.8, 1.2, 1.2, 0.8, 0xe8842e], [2, 4.8, 0.8, 1.2, 1.2, 0.8, 0xe8842e],
      [0, 4.6, 2.2, 3.6, 0.4, 0.8, 0x1a1010], [-2.75, 2.6, 2, 0.1, 2.4, 0.6, 0x1a1010], [2.75, 2.6, 2, 0.1, 2.4, 0.6, 0x1a1010]],
    body: [-4.5, -1.5, 1.5, 4.5].flatMap(z => [[0, 5.62, z, 6.1, 0.4, 1, 0x1a1010], [-3.03, 2.5, z, 0.1, 3, 1, 0x1a1010], [3.03, 2.5, z, 0.1, 3, 1, 0x1a1010]])},
    tail: [[0, -3, -4, 1.2, 1.2, 6, 0xe8842e], [0, -3, -6, 1.3, 1.3, 1, 0x1a1010], [0, -3, -3, 1.3, 1.3, 1, 0x1a1010]]}), beastClips, {tail: 1}],
  polar: () => [beast({l: 14, w: 8, h: 7.4, leg: 4.4, legW: 2.8, head: [5.6, 5, 4.8], headAt: 0.35, coat: 0xeef2f6, belly: 0xc8d4e0, hoof: 0x8a96a4, extra: {
    head: [[0, 0.4, 4.6, 3.2, 2.4, 1.6, 0xdde4ec], [0, 1.8, 5.5, 1.2, 0.9, 0.4, 0x1a1a20], [-2.2, 4.8, 0.6, 1.2, 1.2, 0.8, 0xdde4ec], [2.2, 4.8, 0.6, 1.2, 1.2, 0.8, 0xdde4ec]],
    body: [[0, 7.2, 3, 5, 1, 4, 0xdde4ec]]}, tail: [[0, -1, -0.4, 1.4, 1.4, 1, 0xdde4ec]]}), beastClips],
  zombie: () => [walker({skin: 0x7fae5c, shirt: 0x5a6b8c, pants: 0x4a3f35, boots: 0x2a2420, hair: 0x2e4a24, eye: 0xc8203a, extra: {
    body: [[1.6, 0.2, 1.62, 1.6, 2.2, 0.1, 0x7fae5c], [-1.8, 3.6, 1.62, 1.2, 1.4, 0.1, 0x3a4560]], head: [[0.8, 0.6, 2.52, 1.6, 0.6, 0.1, 0x3a1a1a]]}}), walkerClips, {reach: 1.35}],
  skeleton: () => [walker({skin: 0xe8e2cc, shirt: 0xe8e2cc, pants: 0xe8e2cc, boots: 0xc8c2ac, hair: 0xe8e2cc, eye: 0x1a1010, extra: {
    body: [0.8, 2.2, 3.6].flatMap(y => [[0, y, 1.62, 5.2, 0.6, 0.1, 0x3a3428]]).concat([[0, 0, 1.62, 1, 6, 0.1, 0xd4cdb4]]), head: [[0, 0.6, 2.52, 2.6, 0.8, 0.1, 0x3a3428], [0, 1.4, 2.52, 0.8, 0.8, 0.1, 0x3a3428]], sleeve: 0xe8e2cc}}), walkerClips, {reach: 0.2}],
  ghost: () => [[
    {name: 'body', at: [0, 3, 0], boxes: [[0, 0, 0, 7, 9, 6, 0xcfe4ff], [0, -1.4, 0, 6, 1.4, 5, 0xb8d0f0], [-2.4, -2.6, 0, 1.6, 1.4, 4, 0xa8c4ec], [0.2, -2.8, 0.4, 1.6, 1.6, 4, 0xa8c4ec], [2.4, -2.4, -0.4, 1.4, 1.2, 4, 0xa8c4ec]]},
    {name: 'head', parent: 'body', at: [0, 9, 0], boxes: [[0, 0, 0, 6, 4, 5.4, 0xdcecff], [-1.4, 0.8, 2.72, 1.4, 1.8, 0.1, 0x1a2440], [1.4, 0.8, 2.72, 1.4, 1.8, 0.1, 0x1a2440], [0, -0.4, 2.72, 1.6, 1, 0.1, 0x1a2440]]},
    {name: 'armL', parent: 'body', at: [-4, 6.5, 0], boxes: [[0, -3.5, 0.6, 1.8, 3.5, 1.8, 0xcfe4ff]]},
    {name: 'armR', parent: 'body', at: [4, 6.5, 0], boxes: [[0, -3.5, 0.6, 1.8, 3.5, 1.8, 0xcfe4ff]]},
  ], walkerClips, {reach: 0.9, float: true}, true],
  vampire: () => [walker({skin: 0xe8dcd8, shirt: 0x1d1620, pants: 0x241c28, boots: 0x100c14, hair: 0x14101a, eye: 0xc8203a, extra: {
    body: [[0, 0.6, -1.9, 7, 6.6, 0.6, 0x1d1620], [0, 0.8, -1.55, 6.4, 6, 0.1, 0xa8182e], [0, 5.8, 0, 7.6, 1.6, 4, 0x1d1620], [0, 5.9, 1.6, 2.6, 0.4, 0.2, 0xa8182e], [0, 2.4, 1.62, 1.2, 1.2, 0.1, 0xc8203a]],
    head: [[0, 4.6, 0, 3.6, 1.4, 4, 0x14101a], [-0.6, 0.4, 2.52, 0.3, 0.6, 0.1, 0xf4efe0], [0.6, 0.4, 2.52, 0.3, 0.6, 0.1, 0xf4efe0]]}}), walkerClips, {reach: 0.3}],
  hare: () => [beast({l: 7, w: 4, h: 4, leg: 2, legW: 1.4, head: [3.4, 3.2, 3], headAt: 0.6, coat: 0xc8b08a, belly: 0xf4efe0, hoof: 0x8a7458, extra: {
    head: [[-0.9, 3.2, 0.6, 0.8, 4, 0.6, 0xc8b08a], [0.9, 3.2, 0.6, 0.8, 4, 0.6, 0xc8b08a], [-0.9, 3.6, 0.92, 0.4, 3, 0.1, 0xe8a8a0], [0.9, 3.6, 0.92, 0.4, 3, 0.1, 0xe8a8a0], [0, 1.2, 3.02, 0.6, 0.5, 0.2, 0xe8a8a0]]},
    tail: [[0, -0.6, -0.6, 1.6, 1.6, 1.2, 0xf4efe0]]}), beastClips, {tail: 1}],
  slime: () => [[
    {name: 'body', at: [0, 0, 0], boxes: [[0, 0, 0, 8, 6, 8, 0x5fd06a], [0, 6, 0, 6, 1.4, 6, 0x8fe8a0], [0, 0.1, 0, 8.2, 1, 8.2, 0x3ea852], [1.6, 2, -1, 2, 2, 2, 0x2e8a44]]},
    {name: 'head', parent: 'body', at: [0, 3, 4], boxes: [[-1.6, 0, 0.02, 1.2, 1.6, 0.2, 0x1a2a1a], [1.6, 0, 0.02, 1.2, 1.6, 0.2, 0x1a2a1a], [0, -1.4, 0.02, 2, 0.4, 0.2, 0x1a2a1a]]},
  ], slimeClips, {}, true],
  wolf: () => [beast({l: 12, w: 5, h: 5, leg: 4.4, legW: 1.6, head: [4.4, 4, 4.4], headAt: 0.6, coat: 0x8a8f9c, belly: 0xc8ccd4, hoof: 0x3a3a40, eye: 0xe8c547, extra: {
    head: [[0, 0.2, 4.2, 2.2, 1.8, 2.2, 0x9aa0ac], [0, 1.2, 5.3, 0.8, 0.6, 0.3, 0x1a1010], [-1.4, 3.8, 0.6, 1.1, 1.6, 0.8, 0x8a8f9c], [1.4, 3.8, 0.6, 1.1, 1.6, 0.8, 0x8a8f9c]],
    body: [[0, 0.4, 4.4, 5.4, 4.6, 1.4, 0x9aa0ac], [0, 5, -1, 2, 0.6, 6, 0x6e7280]]},
    tail: [[0, -1.6, -2.2, 1.6, 1.6, 4.4, 0x8a8f9c], [0, -1.6, -4.6, 1.6, 1.6, 1, 0xc8ccd4]]}), beastClips, {tail: 1}],
  spider: () => [beast({l: 8, w: 7, h: 3.6, leg: 2.6, legW: 1, head: [4.4, 3, 3.2], headAt: 0.1, coat: 0x2a2228, belly: 0x3a2e34, hoof: 0x1a1418, eye: 0xc8203a, extra: {
    head: [[-0.8, -0.6, 3.2, 0.6, 1.4, 0.6, 0xe8e2cc], [0.8, -0.6, 3.2, 0.6, 1.4, 0.6, 0xe8e2cc], [-0.5, 2.2, 3.15, 0.6, 0.6, 0.2, 0xc8203a], [0.5, 2.2, 3.15, 0.6, 0.6, 0.2, 0xc8203a]],
    body: [[0, -0.4, -5.6, 7, 4.6, 6.4, 0x2a2228], [0, 4.22, -5.6, 2, 0.1, 3, 0xc8203a], [0, 1.6, -8.82, 1.6, 1.6, 0.1, 0xc8203a],
      ...[-1.6, 1.6].flatMap(z => [-1, 1].flatMap(sx => [[sx * 5.2, 0.6, z, 3.6, 0.8, 0.8, 0x1a1418], [sx * 6.8, -2.6, z, 0.8, 3.4, 0.8, 0x1a1418]]))]}}), beastClips],
  ram: () => [beast({l: 12, w: 6.4, h: 6, leg: 4.4, legW: 1.8, head: [4, 4.4, 4], headAt: 0.7, coat: 0xe8e2d4, belly: 0xd8d0bc, hoof: 0x3a2e24, extra: {
    head: [[0, 0.2, 3.6, 3, 3, 1, 0x6e5a48], [-2.6, 3, 0.4, 1.4, 1.4, 3, 0xa89878], [-3.2, 1.4, 1.6, 1.2, 2, 1.2, 0xa89878], [-2.8, 0.6, 2.4, 1, 1.2, 1, 0x8a7a5e],
      [2.6, 3, 0.4, 1.4, 1.4, 3, 0xa89878], [3.2, 1.4, 1.6, 1.2, 2, 1.2, 0xa89878], [2.8, 0.6, 2.4, 1, 1.2, 1, 0x8a7a5e]],
    body: [[0, 6, 0, 6.8, 1, 10, 0xf4efe0], [-3.3, 1.4, 2, 0.6, 4, 3, 0xf4efe0], [3.3, 1.4, -2, 0.6, 4, 3, 0xf4efe0]]}, tail: [[0, -0.8, -0.4, 1.6, 1.6, 1, 0xf4efe0]]}), beastClips],
  dryad: () => [walker({s: 1.35, skin: 0x6b4a2e, shirt: 0x5a3a22, pants: 0x4a3220, boots: 0x3a2a18, hair: 0x4f8a3a, eye: 0xffc85a, extra: {
    head: [[0, 4.4, 0, 7.2, 2.6, 7.2, 0x5c9a42], [-3.2, 6, 0.6, 3, 3.2, 3, 0x3e7a34], [3, 6.4, -0.4, 3, 3, 3, 0x6aa84a], [0, 6.8, 0, 4.4, 2.8, 4.4, 0x6aa84a], [0.4, 9.4, 0.2, 2.4, 2, 2.4, 0x4f8a3a]],
    body: [[-4.2, 6, 0, 2.2, 2, 2.6, 0x4f8a3a], [4.2, 6, 0, 2.2, 2, 2.6, 0x5c9a42], [-4.8, 7.6, -0.4, 0.9, 3.6, 0.9, 0x6b4a2e], [-5.2, 10.6, -0.4, 2.6, 2, 2.6, 0x5c9a42],
      [4.8, 7.6, 0.4, 0.9, 3, 0.9, 0x6b4a2e], [5.2, 10, 0.4, 2.4, 1.8, 2.4, 0x3e7a34], [0, 3, 2.1, 1.2, 4, 0.1, 0x8a6a44], [1.6, 1.4, 2.1, 0.8, 1.6, 0.1, 0x8a6a44]], sleeve: 0x5a3a22,
    armL: [[0, -8.4, 0, 1.2, 2.4, 1.2, 0x8a6a44], [-0.8, -9.6, 0, 0.6, 1.4, 0.6, 0x6b4a2e]], armR: [[0, -8.4, 0, 1.2, 2.4, 1.2, 0x8a6a44], [0.8, -9.6, 0, 0.6, 1.4, 0.6, 0x6b4a2e]]}}), walkerClips, {reach: 0.3}],
  golem: () => [walker({s: 1.3, skin: 0x8d8a82, shirt: 0x7d7a72, pants: 0x6d6a64, boots: 0x5c5850, hair: 0x5c8a3a, eye: 0x7fe3ff, extra: {
    body: [[0, 3, 2.1, 1.6, 1.6, 0.1, 0x7fe3ff], [-4.8, 6.4, 0, 3, 2.4, 3.4, 0x9c9990], [4.8, 6.4, 0, 3, 2.4, 3.4, 0x9c9990], [1.6, 1, 2.1, 2, 1, 0.1, 0x5c8a3a]], sleeve: 0x8d8a82,
    armL: [[0, -8.4, 0, 3.4, 2.8, 3.4, 0x9c9990]], armR: [[0, -8.4, 0, 3.4, 2.8, 3.4, 0x9c9990]]}}), walkerClips, {reach: 0.3}],
  scorpion: () => [beast({l: 10, w: 6, h: 3, leg: 2, legW: 1, head: [5, 2.4, 3], headAt: 0.1, coat: 0x8a4a2a, belly: 0x6e3a20, hoof: 0x4a2a18, extra: {
    head: [[-3.6, 0.2, 4, 1.6, 1.6, 4, 0x8a4a2a], [-3.2, 0.2, 6.4, 2.6, 1.4, 1.4, 0x6e3a20], [3.6, 0.2, 4, 1.6, 1.6, 4, 0x8a4a2a], [3.2, 0.2, 6.4, 2.6, 1.4, 1.4, 0x6e3a20]],
    body: [-2, 0, 2].flatMap(z => [-1, 1].flatMap(sx => [[sx * 4.4, 0.4, z, 3, 0.7, 0.7, 0x6e3a20], [sx * 5.6, -1.8, z, 0.7, 2.6, 0.7, 0x6e3a20]]))},
    tail: [[0, -1.2, -1, 2, 2, 3, 0x8a4a2a], [0, 0.6, -2.6, 1.8, 3, 1.8, 0x8a4a2a], [0, 3.4, -2, 1.6, 2.6, 1.6, 0x8a4a2a], [0, 5.6, -0.4, 1.4, 1.4, 2.6, 0x8a4a2a], [0, 5.2, 1.4, 0.6, 1.4, 0.6, 0x1a1010]]}), beastClips, {tail: 1}],
  imp: () => [walker({s: 0.8, skin: 0xd4382e, shirt: 0xb02a22, pants: 0x6e1a14, boots: 0x2a1010, hair: 0x2a1010, eye: 0xf2c94c, extra: {
    head: [[-1.6, 4, 0, 0.8, 1.8, 0.8, 0xf4efe0], [1.6, 4, 0, 0.8, 1.8, 0.8, 0xf4efe0], [0, -0.6, 2.1, 1.6, 0.4, 0.1, 0x2a1010]],
    body: [[-4.4, 2.4, -2, 3.6, 4, 0.4, 0x6e1a14], [4.4, 2.4, -2, 3.6, 4, 0.4, 0x6e1a14], [-5.6, 5.4, -2, 1.2, 2, 0.4, 0x6e1a14], [5.6, 5.4, -2, 1.2, 2, 0.4, 0x6e1a14], [0, -2, -2, 0.6, 4, 0.6, 0xb02a22]],
    armR: [[0, -6.2, 0.6, 1.8, 1.8, 1.8, 0xffb02e], [0, -5.6, 0.6, 1, 1, 2.2, 0xf2c94c]]}}), walkerClips, {reach: 0.4}],
  lich: () => [walker({skin: 0xc8c2ac, shirt: 0x3a2a5a, pants: 0x2a1e44, boots: 0x1a1430, hair: 0x3a2a5a, eye: 0x7fe3ff, extra: {
    head: [[0, 2.6, -0.4, 5.6, 3.4, 5.6, 0x3a2a5a], [0, 5.4, 0, 4, 1, 4, 0xe8c547], [-1.6, 6.4, 0, 0.6, 1.2, 0.6, 0xe8c547], [1.6, 6.4, 0, 0.6, 1.2, 0.6, 0xe8c547], [0, 6.4, 1.6, 0.6, 1.4, 0.6, 0xe8c547]],
    body: [[0, -5.4, 0, 6.6, 5.4, 3.8, 0x3a2a5a], [0, -5.4, 1.92, 1.2, 11, 0.1, 0xb48cff], [0, 5, 0, 7.4, 1.4, 4, 0x2a1e44]],
    armR: [[0.6, -8, 0.8, 0.6, 13, 0.6, 0x3a3428], [0.6, 5, 0.8, 1.8, 1.8, 1.8, 0x7fe3ff]]}}), walkerClips, {reach: 0.3}],
  gargoyle: () => [walker({s: 1.1, skin: 0x6e6684, shirt: 0x5c5470, pants: 0x4a4458, boots: 0x3a3446, hair: 0x5c5470, eye: 0xff6b3d, extra: {
    head: [[-1.8, 5, -0.6, 0.8, 2, 0.8, 0x4a4458], [1.8, 5, -0.6, 0.8, 2, 0.8, 0x4a4458], [0, 0.6, 2.9, 2.4, 1.6, 1, 0x5c5470]],
    body: [[-6, 2, -2.2, 6, 7, 0.6, 0x4a4458], [6, 2, -2.2, 6, 7, 0.6, 0x4a4458], [-8.6, 5, -2.2, 1, 5, 0.6, 0x3a3446], [8.6, 5, -2.2, 1, 5, 0.6, 0x3a3446]],
    armL: [[0, -6.4, 0.6, 2.4, 1, 2.6, 0x3a3446]], armR: [[0, -6.4, 0.6, 2.4, 1, 2.6, 0x3a3446]]}}), walkerClips, {reach: 0.5}],
  chief: () => [walker({s: 1.5, skin: 0x5f8a3e, shirt: 0x5a3a22, pants: 0x4a3020, boots: 0x2a1a10, hair: 0x8a8f9c, eye: 0xe8c547, extra: {
    head: [[-1.6, 1.2, 3.8, 0.8, 1.6, 0.6, 0xf4efe0], [1.6, 1.2, 3.8, 0.8, 1.6, 0.6, 0xf4efe0], [-4.4, 6.6, 0, 1.6, 1.6, 1.6, 0xf4efe0], [4.4, 6.6, 0, 1.6, 1.6, 1.6, 0xf4efe0], [-5.4, 7.8, 0, 1.2, 1.8, 1.2, 0xf4efe0], [5.4, 7.8, 0, 1.2, 1.8, 1.2, 0xf4efe0], [0, 6.2, 0, 7.8, 1.8, 7.8, 0x8a8f9c]],
    body: [[-5.6, 7, 0, 3.4, 2.4, 5.6, 0x6e4a2a], [5.6, 7, 0, 3.4, 2.4, 5.6, 0x6e4a2a], [0, 1.6, 2.46, 9.2, 1.6, 0.4, 0x3a2a1a], [0, 1.8, 2.7, 2, 1.2, 0.2, 0xe8c547]],
    armR: [[0, -9.6, 2.4, 1, 1, 6, 0x6e4a2a], [0, -10.6, 5.4, 0.6, 4, 3, 0xb8c2cf], [0, -10.6, 7, 0.6, 4.4, 0.4, 0xeef2f6]]}}), walkerClips, {reach: 0.15}],
};

function still(boxes) {
  const out = {pos: [], col: [], skin: [], weight: [], idx: []};
  for (const b of boxes) box(out, b, 0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
  geo.setIndex(out.idx);
  geo.computeVertexNormals();
  MAT.still ??= new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true});
  const scene = new THREE.Group();
  scene.add(new THREE.Mesh(geo, MAT.still));
  return {scene, animations: []};
}
const shade = (c, i) => { const k = [1, 0.9, 1.08, 0.94, 1.03][i % 5], x = new THREE.Color(c); return x.setRGB(Math.min(1, x.r * k), Math.min(1, x.g * k), Math.min(1, x.b * k)).getHex(); };
const crown = (cx, y, cz, w, h, d, c, n) => { const out = [[cx, y, cz, w, h, d, c]]; for (let i = 0; i < n; i++) { const a = i * 2.4, r = w * 0.42; out.push([cx + Math.cos(a) * r, y + h * (0.2 + 0.5 * ((i * 37) % 10) / 10), cz + Math.sin(a) * r, w * 0.42, h * 0.5, d * 0.42, shade(c, i + 1)]); } return out; };
const PROPS = {
  oak: () => [[0, 0, 0, 2, 7, 2, 0x6b4a2e], [0, 0, 0, 2.6, 1, 2.6, 0x5a3a22], [1.4, 4, 0, 2, 0.8, 0.8, 0x6b4a2e], ...crown(0, 6, 0, 8, 5, 8, 0x4f8a3a, 6), ...crown(0, 10.4, 0, 5, 3, 5, 0x5c9a42, 3)],
  oak_round: () => [[0, 0, 0, 1.8, 6, 1.8, 0x7a5434], ...crown(0, 5, 0, 7, 6, 7, 0x3e7a34, 7), [0, 11, 0, 4, 1.6, 4, 0x4f8a3a]],
  fruit: () => [[0, 0, 0, 1.8, 5.6, 1.8, 0x6b4a2e], ...crown(0, 5, 0, 7.4, 5, 7.4, 0x5c9a42, 6), ...[[2.6, 7, 3.4], [-3, 6.4, 1.4], [0.6, 9.4, -3.2], [-1.6, 8.4, 3.3], [3.4, 8.6, -1]].map(([x, y, z]) => [x, y, z, 1, 1, 1, 0xd4382e])],
  pine: () => [[0, 0, 0, 1.6, 4, 1.6, 0x5a3a22], ...[[3, 8.4, 0x2e5a34], [5.2, 6.6, 0x2a5230], [7, 4.8, 0x2e5a34], [8.4, 3, 0x26492a]].map(([y, w, c]) => [0, y, 0, w, 2.2, w, c]), [0, 12.4, 0, 1.6, 1.6, 1.6, 0x2e5a34]],
  pine_snow: () => [[0, 0, 0, 1.6, 4, 1.6, 0x5a3a22], ...[[3, 8.4], [5.2, 6.6], [7, 4.8], [8.4, 3]].flatMap(([y, w]) => [[0, y, 0, w, 2.2, w, 0x2a5230], [0, y + 1.9, 0, w - 0.8, 0.5, w - 0.8, 0xeef2f6]]), [0, 10.6, 0, 1.6, 1.6, 1.6, 0xeef2f6]],
  deadtree: () => [[0, 0, 0, 1.8, 7, 1.8, 0x3a2e2a], [0.6, 6.6, 0, 1.4, 3, 1.4, 0x3a2e2a], [-1.6, 4, 0, 3, 0.9, 0.9, 0x3a2e2a], [-2.8, 4.6, 0, 0.9, 2, 0.9, 0x3a2e2a], [1.8, 7.6, 0.4, 2.6, 0.8, 0.8, 0x2e2422],
    [2.8, 8.2, 0.4, 0.8, 1.6, 0.8, 0x2e2422], [0, 3, 1.2, 0.8, 0.8, 2.4, 0x3a2e2a], [0, 0, 0, 2.6, 0.8, 2.6, 0x2a2220], [-2.8, 6.4, 0, 0.8, 0.6, 0.8, 0xff6b3d]],
  rock: () => [[0, 0, 0, 7, 3.4, 6, 0x8d8a82], [-1.4, 3.4, 0.4, 4, 2.4, 4, 0x9c9990], [2.2, 0, 2, 3, 2, 3, 0x7d7a72], [0.6, 5.8, 0.6, 2, 1, 2, 0xaaa69c], [-2.4, 3.4, -1.4, 2, 0.4, 2, 0x5c8a3a]],
  rock2: () => [[0, 0, 0, 5, 4.6, 5, 0x7d7a72], [2.6, 0, -1, 3.4, 2.6, 3.6, 0x8d8a82], [-0.4, 4.6, 0, 3.4, 1.8, 3.6, 0x9c9990], [-2.6, 0, 2, 2.4, 1.6, 2.4, 0x6d6a64]],
  ore: () => [[0, 0, 0, 6.6, 4, 6, 0x6d6a64], [-0.8, 4, 0.4, 4, 2.4, 4, 0x7d7a72], [1.6, 2, 3.02, 1.4, 1.4, 0.2, 0xe8a23e], [-2, 1, 3.02, 1, 1, 0.2, 0xd4882e], [3.32, 2.6, -1, 0.2, 1.4, 1.4, 0xe8a23e],
    [-1, 5.2, 2.42, 1.2, 1, 0.2, 0xffc85a], [0.4, 6.42, -0.4, 1.2, 0.2, 1.2, 0xe8a23e], [-3.32, 2, 1.2, 0.2, 1.2, 1.2, 0xd4882e]],
  bush: () => [...crown(0, 0, 0, 5, 3.4, 5, 0x3e7a34, 4), ...[[1.8, 2.6, 1.6], [-1.6, 3, 0.4], [0.2, 3.6, -1.6]].map(([x, y, z]) => [x, y, z, 0.8, 0.8, 0.8, 0x7a3ac8])],
  flowers: () => [[0, 0, 0, 4, 0.6, 4, 0x3e7a34], ...[[-1, 1.4, 0.6, 0xb45be0], [1.2, 1.8, -0.6, 0xe8553e], [0.2, 2, 1.4, 0xe8c547], [-1.2, 1.6, -1.2, 0xb45be0]].flatMap(([x, h, z, c]) => [[x, 0.6, z, 0.4, h, 0.4, 0x2e5a2a], [x, 0.6 + h, z, 1, 0.8, 1, c]])],
  mushrooms: () => [[0, 0, 0, 0.8, 2, 0.8, 0xf4efe0], [0, 2, 0, 2.6, 1, 2.6, 0xd4382e], [0.6, 2.9, 0.6, 0.5, 0.2, 0.5, 0xf4efe0], [-0.7, 2.9, -0.3, 0.5, 0.2, 0.5, 0xf4efe0],
    [1.8, 0, 1.2, 0.6, 1.2, 0.6, 0xf4efe0], [1.8, 1.2, 1.2, 1.6, 0.7, 1.6, 0xd4382e], [-1.6, 0, 1, 0.6, 1, 0.6, 0xf4efe0], [-1.6, 1, 1, 1.4, 0.6, 1.4, 0xc8a050]],
  grave: () => [[0, 0, 0, 4, 0.6, 2.4, 0x5c584c], [0, 0.6, -0.4, 3, 4.4, 1, 0x8a857c], [0, 5, -0.4, 2, 0.8, 1, 0x8a857c], [0, 3.6, 0.12, 1.6, 0.4, 0.1, 0x5c584c], [0, 2.8, 0.12, 0.4, 1.6, 0.1, 0x5c584c]],
  bones: () => [[0, 0, 0, 5, 0.6, 3, 0x4a4438], [-1, 0.6, 0, 3.4, 0.6, 0.6, 0xe8e2cc], [1.2, 0.6, 0.6, 0.6, 0.6, 2.4, 0xe8e2cc], [0.4, 0.6, -0.8, 1.6, 1.4, 1.4, 0xe8e2cc], [0.4, 1.2, -0.08, 0.4, 0.4, 0.1, 0x1a1010], [1, 1.2, -0.08, 0.4, 0.4, 0.1, 0x1a1010]],
  pillar: () => [[0, 0, 0, 3.4, 1, 3.4, 0x564f69], [0, 1, 0, 2.4, 6, 2.4, 0x6e6684], [0.6, 7, 0, 1.2, 1.6, 2.4, 0x6e6684], [-1.4, 0, 2, 1.4, 1, 1.4, 0x6e6684], [0, 4, 1.22, 0.8, 0.8, 0.1, 0xb48cff]],
  stump: () => [[0, 0, 0, 2.6, 1.6, 2.6, 0x6b4a2e], [0, 1.6, 0, 2.2, 0.1, 2.2, 0xc8a070], [1.6, 0, 0, 1, 0.6, 0.8, 0x5a3a22]],
  tuft: () => [[-0.6, 0, 0, 0.4, 1.6, 0.4, 0x5c9a42], [0, 0, 0.4, 0.4, 2.2, 0.4, 0x4f8a3a], [0.6, 0, -0.2, 0.4, 1.4, 0.4, 0x6aa84a], [0.1, 0, -0.6, 0.4, 1.8, 0.4, 0x5c9a42]],
  flower1: () => [[0, 0, 0, 0.4, 1.8, 0.4, 0x3e7a34], [0, 1.8, 0, 1, 0.8, 1, 0xe8c547], [0.8, 0, 0.4, 0.4, 1.2, 0.4, 0x3e7a34], [0.8, 1.2, 0.4, 0.8, 0.6, 0.8, 0xf4efe0]],
  reed: () => [[-0.9, 0, 0.1, 0.5, 3.4, 0.5, 0x5f8f3a], [0, 0, 0.6, 0.5, 4.6, 0.5, 0x4f7f34], [0.9, 0, -0.3, 0.5, 2.8, 0.5, 0x6a9a44], [0.2, 0, -0.9, 0.5, 4, 0.5, 0x5f8f3a], [-0.4, 0, -0.6, 0.5, 2.2, 0.5, 0x76a64e],
    [0, 4.6, 0.6, 0.9, 1.5, 0.9, 0x6b4a2a], [0.2, 4, -0.9, 0.9, 1.4, 0.9, 0x7a5530], [-0.9, 3.4, 0.1, 0.8, 1.1, 0.8, 0x6b4a2a]],
  lily: () => [[0, 0, 0, 2.4, 0.2, 2, 0x3f8f4a], [-0.3, 0, 0.2, 1.4, 0.24, 1.2, 0x4fa05a], [1.9, 0, 1.3, 1.1, 0.2, 1, 0x47964f], [-1.6, 0, -1.5, 0.9, 0.2, 0.9, 0x3f8f4a],
    [0.4, 0.2, -0.2, 0.8, 0.5, 0.8, 0xf2b8d0], [0.4, 0.7, -0.2, 0.4, 0.3, 0.4, 0xf7e08a]],
  scarecrow: () => [[0, 0, 0, 0.6, 8, 0.6, 0x6b4a2e], [0, 5.4, 0, 6.4, 0.5, 0.5, 0x6b4a2e], [0, 3.4, 0, 2.8, 2.8, 1.2, 0x8a5a34], [0.6, 4.2, 0.62, 0.8, 0.8, 0.1, 0x5c8a3a],
    [-3.4, 5.1, 0, 0.6, 1.2, 0.5, 0xe8c547], [3.4, 5.1, 0, 0.6, 1.2, 0.5, 0xe8c547], [0, 2.6, 0, 1.6, 1, 0.6, 0xe8c547],
    [0, 6.2, 0, 2, 2, 2, 0xd8c48a], [-0.5, 7.1, 1.01, 0.3, 0.3, 0.1, 0x1a1010], [0.5, 7.1, 1.01, 0.3, 0.3, 0.1, 0x1a1010], [0, 6.6, 1.01, 1, 0.2, 0.1, 0x1a1010],
    [0, 8.2, 0, 3.4, 0.3, 3.4, 0xc8a050], [0, 8.5, 0, 2, 1, 2, 0xc8a050]],
  campfire: () => [...[[-1.8, 0], [1.8, 0], [0, 1.8], [0, -1.8], [1.3, 1.3], [-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3]].map(([x, z]) => [x, 0, z, 1.2, 0.8, 1.2, 0x8d8a82]),
    [0, 0, 0, 3, 0.6, 0.8, 0x5a3a22], [0, 0, 0, 0.8, 0.6, 3, 0x6b4a2e], [0, 0.6, 0, 1.6, 1.2, 1.6, 0xff8a2e], [0, 1.6, 0, 1, 1.2, 1, 0xffc85a], [0, 2.6, 0, 0.5, 0.8, 0.5, 0xfff0a0]],
  workbench: () => [[0, 3, 0, 7, 0.8, 4, 0x8a5a34], ...[[-3, -1.6], [3, -1.6], [-3, 1.6], [3, 1.6]].map(([x, z]) => [x, 0, z, 0.8, 3, 0.8, 0x6b4a2e]), [0, 1, 0, 6, 0.4, 3, 0x6b4a2e],
    [-2, 3.8, 0, 1.6, 1.2, 1.6, 0x5c584c], [-2, 5, 0, 2.4, 0.6, 1, 0x7d7a72], [1.6, 3.8, 0.6, 3, 0.3, 0.6, 0xc8ccd4], [1.6, 3.8, -0.6, 0.6, 1.4, 0.6, 0x6b4a2e]],
  dagger: () => [[0, 0, 0, 0.8, 2.2, 0.8, 0x5a3a22], [0, 2.2, 0, 2.6, 0.6, 0.8, 0x8a8f9c], [0, 2.8, 0, 1.2, 4.2, 0.4, 0xd8dce4], [0, 7, 0, 0.6, 0.8, 0.4, 0xeef2f6]],
  maul: () => [[0, 0, 0, 0.9, 9, 0.9, 0x6b4a2e], [0, 0, 0, 1.2, 1, 1.2, 0x3a2a1a], [0, 8.4, 0, 5, 3.6, 3.4, 0x8a8f9c], [0, 9.6, 1.72, 1.6, 1.2, 0.1, 0xe8c547], [0, 8.2, 0, 5.2, 0.4, 3.6, 0x6a6e78]],
  tent: () => [[0, 0, 0, 7, 0.3, 6, 0x6b5236], ...[0, 1, 2, 3, 4].map(i => [0, 0.3 + i * 1.1, 0, 6.4 - i * 1.5, 1.1, 6, i % 2 ? 0xd9c7a3 : 0xc8b690]), [0, 0.3, 3.02, 1.8, 2.6, 0.1, 0x3a2a1a], [0, 5.8, 0, 0.4, 1.6, 0.4, 0x6b4a2e]],
};
export function prop(three, kind) {
  THREE = three;
  return still((PROPS[kind] ?? PROPS.rock)());
}

const L = {red: 0xe0402e, deep: 0xb02a22, orange: 0xf28a2e, flame: 0xffd25a, gold: 0xf2b73a, goldD: 0xd4942a, cream: 0xfff0c8, white: 0xffffff, ink: 0x1a1020,
  pink: 0xff8a80, nose: 0xe8506a, mouth: 0x8a1a1a, jade: 0x3ec46a, bell: 0x6a3a10, cloud: 0xe6f8ff, sky: 0xbfefff, halo: 0xffe27a};
function lump(cx, y0, cz, w, h, d, color, n = 6, keep = 0.82) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 2 - 1, k = Math.sqrt(1 - t * t * keep); out.push([cx, y0 + i * h / n, cz, w * k, h / n + 0.002, d * k, color]); }
  return out;
}
const both = f => [...f(-1), ...f(1)];
function heraldLion() {
  const clouds = true, halo = true;
  const legs = [['legFL', -1, 1], ['legFR', 1, 1], ['legBL', -1, -1], ['legBR', 1, -1]].map(([name, sx, sz]) => ({name, at: [sx * 2.4, 3, sz * 2.4], boxes: [
    [0, -3, 0, 2.4, 3.2, 2.4, L.gold], [0, -3, 0.3, 2.8, 1.1, 3, L.cream], [0, -1.3, 0, 2.8, 0.9, 2.8, L.red], [-0.5, -2.95, 1.82, 0.16, 0.6, 0.1, L.goldD], [0.5, -2.95, 1.82, 0.16, 0.6, 0.1, L.goldD],
    ...(clouds ? [[0, -3.25, 0.2, 3.6, 0.7, 3.8, L.sky], [sx * 1.5, -3.0, -0.9, 1.3, 0.8, 1.3, L.cloud], [-sx * 0.9, -3.0, 1.9, 1.2, 0.7, 1.1, L.cloud]] : [])]}));
  const mane = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    mane.push(...lump(Math.sin(a) * 5.4, 3 + Math.cos(a) * 5.2 - 1.5, 1.4, 3, 3, 2.6, i % 2 ? L.red : L.deep, 3, 0.6), [Math.sin(a) * 6.9, 3 + Math.cos(a) * 6.6 - 0.5, 1.2, 1, 1, 1, i % 2 ? L.flame : L.gold]);
  }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.26; mane.push([Math.sin(a) * 4.6, 3 + Math.cos(a) * 4.4 - 1, 2.4, 2.2, 2, 2, L.orange]); }
  const ring = [];
  if (halo) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; ring.push([Math.sin(a) * 3.6, 12.2, 2.4 + Math.cos(a) * 3.6, 1, 0.5, 1, L.halo]); }
  return [
    {name: 'body', at: [0, 3, 0], boxes: [...lump(0, -0.5, 0, 7, 6, 8.5, L.gold), [0, -0.4, 3.0, 4.6, 3.4, 2.6, L.cream], [0, 5.3, -1, 3, 0.6, 6, L.orange],
      [0, 3.9, 3.4, 6.4, 1.1, 1.8, L.red], ...[-2, 0, 2].map(x => [x, 4.2, 4.32, 0.6, 0.6, 0.2, L.flame]), ...lump(0, 1.4, 4.6, 2.4, 2.4, 2.4, L.flame, 4), [0, 2.4, 5.82, 1.4, 0.3, 0.1, L.bell]]},
    {name: 'head', parent: 'body', at: [0, 5, 3.2], boxes: [...lump(0, -1.5, 2.2, 9, 8.5, 7, L.gold), ...mane,
      ...lump(0, -0.9, 5.6, 5.6, 3.2, 2.4, L.cream, 4), [0, 1.9, 6.75, 2.2, 1.2, 0.8, L.nose], [-0.5, 2.7, 7.12, 0.5, 0.3, 0.1, L.white],
      [0, -0.6, 6.8, 3.6, 0.9, 0.4, L.mouth], [-1, -0.2, 7.0, 0.7, 0.55, 0.2, L.white], [1, -0.2, 7.0, 0.7, 0.55, 0.2, L.white],
      ...both(s => [[s * 2.2, 3.3, 5.68, 2.5, 2.7, 0.3, L.white], [s * 2.0, 3.5, 5.86, 1.5, 1.9, 0.2, L.ink], [s * 2.0 - 0.4, 4.6, 5.98, 0.55, 0.55, 0.1, L.white],
        [s * 2.3, 6.0, 5.4, 3.2, 1.1, 1, L.jade], [s * 2.3, 6.9, 5.3, 2.6, 0.5, 0.8, L.white], [s * 3.7, 2.1, 5.62, 1.3, 0.6, 0.2, L.pink],
        [s * 3.9, 6.6, 2.6, 1.9, 1.9, 1.3, L.gold], [s * 3.9, 6.9, 3.25, 1.1, 1.1, 0.2, L.pink]]),
      [0, 6.5, 4.8, 1.8, 1.8, 1.6, L.flame], [0, 6.9, 5.62, 0.9, 0.9, 0.2, L.red], [0, 8.2, 3.2, 6, 1.4, 3.2, L.red], ...[-2, 0, 2].map(x => [x, 9.6, 3.2, 0.9, 0.9, 0.9, L.flame]), ...ring]},
    ...legs,
    {name: 'tail', parent: 'body', at: [0, 4.6, -4.1], boxes: [[0, 0, -1, 1.4, 1.4, 2.2, L.gold], ...lump(0, 0.2, -3, 3.6, 3.6, 3.6, L.red, 4), ...lump(0, 1.2, -3.6, 2.4, 2.4, 2.4, L.orange, 3), [0, 3.6, -3.2, 1.2, 1.2, 1.2, L.flame]]},
  ];
}
KINDS.envoy = () => [heraldLion(), beastClips, {tail: 1}];

const U = {silver: 0xe9eef6, silverD: 0xc9d3e2, pale: 0xffffff, mist: 0xaebfe0, blue: 0x5b72b8, night: 0x2a3a7a, deep: 0x1c2658, gold: 0xf2c94c, goldD: 0xc89a2a, eye: 0x7fd8ff};
function lunaParts(tier) {
  const wing = s => {
    const f = [[s * 1.15, 0, 0.15, 2.3, 0.22, 2.0, U.silver], [s * 1.25, 0.2, 1.0, 2.5, 0.08, 0.3, U.pale],
      [s * 2.95, -0.02, -0.2, 1.7, 0.2, 1.6, U.silverD], [s * 4.25, -0.04, -0.7, 1.2, 0.18, 1.15, U.mist], [s * 5.3, -0.06, -1.2, 1.0, 0.16, 0.7, U.blue],
      [s * 1.4, -0.03, -0.95, 2.6, 0.16, 0.45, U.mist], [s * 3.0, -0.05, -1.15, 1.7, 0.14, 0.4, U.blue],
      ...[0, 1, 2, 3].map(i => [s * (4.0 + i * 0.45), -0.08, -1.55 - i * 0.28, 0.42, 0.12, 0.95 + i * 0.1, i % 2 ? U.night : U.deep])];
    if (tier >= 2) f.push(...[0, 1, 2].map(i => [s * (1.9 + i * 1.3), 0.13, -0.2 - i * 0.25, 0.2, 0.06, 0.2, U.eye]));
    if (tier >= 4) f.push(...[0, 1, 2, 3].map(i => [s * (4.0 + i * 0.45), -0.09, -2.12 - i * 0.33, 0.38, 0.1, 0.2, U.gold]));
    return f;
  };
  const tails = tier >= 4 ? [-0.9, -0.45, 0, 0.45, 0.9] : [-0.45, 0, 0.45], halo = [];
  if (tier >= 3) for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (0.32 + i / 12 * 1.36), k = 0.16 + 0.26 * Math.sin(i / 12 * Math.PI);
    halo.push([Math.sin(a) * 1.45, 2.45, 0.4 + Math.cos(a) * 1.45, k, 0.14, k, U.gold]);
  }
  return [
    {name: 'body', at: [0, 3, 0], boxes: [...lump(0, -1.05, 0, 2.2, 2.1, 4.2, U.silver), [0, -0.95, 1.25, 1.6, 1.35, 1.1, U.pale], [0, 0.92, -0.35, 1.5, 0.25, 2.3, U.silverD], ...[0, 1, 2].map(i => [0, 1.17, 0.4 - i * 0.75, 1.1 - i * 0.2, 0.06, 0.22, U.mist]),
      ...both(s => [[s * 0.4, -0.55, 1.82, 0.14, 0.2, 0.06, U.mist], [s * 0.25, -0.15, 1.86, 0.12, 0.18, 0.06, U.mist], [s * 0.55, 0.05, 1.7, 0.12, 0.18, 0.06, U.mist],
        [s * 0.4, -1.35, 0.45, 0.28, 0.32, 0.32, U.gold]])]},
    {name: 'head', parent: 'body', at: [0, 0.7, 1.95], boxes: [...lump(0, -0.65, 0.45, 1.6, 1.6, 1.75, U.silver, 4), [0, 0.7, 0.25, 1.2, 0.2, 1.2, U.silverD],
      ...both(s => [[s * 0.68, 0.18, 1.0, 0.36, 0.4, 0.3, U.deep], [s * 0.74, 0.32, 1.13, 0.14, 0.14, 0.06, U.eye],
        [s * 0.62, -0.3, 1.05, 0.18, 0.55, 0.25, U.night],
        [s * 0.33, 0.9, 1.16, 0.16, 0.16, 0.1, U.gold], [s * 0.46, 1.04, 1.12, 0.12, 0.16, 0.08, U.gold]]),
      [0, 0.82, 1.18, 0.5, 0.12, 0.1, U.gold],
      [0, 0.02, 1.38, 0.42, 0.3, 0.36, U.gold], [0, -0.2, 1.6, 0.3, 0.32, 0.26, U.night], ...halo]},
    {name: 'wingL', parent: 'body', at: [-1.0, 0.45, 0.2], boxes: wing(-1)},
    {name: 'wingR', parent: 'body', at: [1.0, 0.45, 0.2], boxes: wing(1)},
    {name: 'tail', parent: 'body', at: [0, -0.2, -1.9], boxes: [...tails.map(x => [x, 0, -1.3, 0.42, 0.16, 2.4, x === 0 ? U.silver : U.silverD]),
      ...tails.map(x => [x, -0.01, -2.65, 0.42, 0.16, 0.5, U.night]), ...(tier >= 4 ? tails.map(x => [x, -0.02, -3.0, 0.42, 0.14, 0.18, U.gold]) : [])]},
  ];
}
function lunaClips(byName) {
  const flap = (a, sweep) => ({wingL: [[0, 0, -sweep, a], [0.5, 0, -sweep * 0.7, -a * 0.8], [1, 0, -sweep, a]], wingR: [[0, 0, sweep, -a], [0.5, 0, sweep * 0.7, a * 0.8], [1, 0, sweep, -a]]});
  return [
    clip('fly', 0.42, {...flap(0.7, 0.42), body: [[0, 0.06, 0, 0, 0], [0.5, -0.04, 0, 0, 0.35], [1, 0.06, 0, 0, 0]], tail: [[0, -0.08], [0.5, 0.08], [1, -0.08]]}, byName),
    clip('glide', 2.2, {...flap(0.1, 0.32), body: [[0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0.25], [1, 0, 0, 0, 0]], head: [[0, 0, 0.25], [0.5, 0, -0.25], [1, 0, 0.25]]}, byName),
    clip('dive', 0.5, {wingL: [[0, 0, -0.9, 0.5], [1, 0, -0.9, 0.5]], wingR: [[0, 0, 0.9, -0.5], [1, 0, 0.9, -0.5]], body: [[0, 0.55], [1, 0.55]], tail: [[0, -0.2], [1, -0.2]]}, byName),
  ];
}
for (const n of [1, 2, 3, 4, 5]) KINDS[`luna${n}`] = () => [lunaParts(n), lunaClips];

const Y = {ob: 0x3a3046, obD: 0x221c2a, obL: 0x5a4a6a, gold: 0xf2b73a, goldL: 0xffd25a, goldD: 0xc8862a,
  mem: 0xf7b846, memL: 0xffd86a, memD: 0xe5902e, memE: 0xb35a1a, horn: 0xf2c94c, hornD: 0xb8862a, tooth: 0xfff0c8, claw: 0xf4e2b0,
  ember: 0xff9a3c, pur: 0x6a2a8a, purD: 0x45185d, purL: 0x8e44b4, disc: 0x120d18, eye: 0xffe9a0, fire: 0xffa63a, ring: 0xffd25a};
const GLOW = 2.4, EMBER = 1.45;
export const WYVERN_SEAT = [0, 6.2, 0.8];
function barrel({y = 0, z0, z1, w, h, prof, color, n, under = null, spine = 0, top = null}) {
  const out = [], dz = (z1 - z0) / n, d = Math.abs(dz);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [kw, kh, rise = 0] = prof(t), W = w * kw, H = h * kh, cy = y + rise, z = z0 + dz * (i + 0.5), c = shade(color, i);
    out.push([0, cy - H * 0.36, z, W, H * 0.72, d + 0.02, c], [0, cy - H / 2, z, W * 0.7, H, d + 0.02, c]);
    if (top) out.push([0, cy + H / 2 - 0.05, z, W * 0.4, 0.3, d * 0.9, top]);
    if (under) out.push([0, cy - H / 2 - 0.08, z, W * 0.72 + 0.06, H * 0.17, d * 0.84, i % 2 ? under[1] : under[0]]);
    if (spine && i % 2 === 0) { const s = spine * (0.55 + 0.45 * kh); out.push([0, cy + H / 2, z, 0.5 + 0.5 * kh, s, d * 0.62, Y.gold], [0, cy + H / 2 + s, z - dz * 0.12, 0.25 + 0.3 * kh, s * 0.5, d * 0.36, Y.goldL]); }
  }
  return out;
}
function rod(x0, z0, x1, z1, y, t0, t1, color, step = 1.1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step)), out = [];
  for (let i = 0; i <= n; i++) { const f = i / n, t = t0 + (t1 - t0) * f; out.push([x0 + (x1 - x0) * f, y - t / 2, z0 + (z1 - z0) * f, t, t, t, color]); }
  return out;
}
const WRIST = [-15, 0, 2.4];
function wingParts(s) {
  const m = -s;
  const tipA = [-36, 3.6], tipB = [-31, -9], tipC = [-22, -16], wr = [WRIST[0], WRIST[2]];
  const scallop = (p, q, k = 0.3) => [(p[0] + q[0]) / 2 + (wr[0] - (p[0] + q[0]) / 2) * k, (p[1] + q[1]) / 2 + (wr[1] - (p[1] + q[1]) / 2) * k];
  const outline = [[0, 1.2], wr, tipA, scallop(tipA, tipB), tipB, scallop(tipB, tipC), tipC, scallop(tipC, [-8, -15], 0.18), [-8, -15], [-0.6, -12]];
  const inside = (x, z) => { let c = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [xi, zi] = outline[i], [xj, zj] = outline[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const lead = x => (x > wr[0] ? 1.2 + (wr[1] - 1.2) * (x / wr[0]) : wr[1] + (tipA[1] - wr[1]) * ((x - wr[0]) / (tipA[0] - wr[0])));
  const arm = [], hand = [], C = 1.25;
  for (let z = 4; z >= -17; z -= C) {
    let run = null;
    const flush = () => { if (!run) return; const [x0, x1, col, onHand] = run, w = x1 - x0 + C, cx = (x0 + x1) / 2; (onHand ? hand : arm).push([m * (cx - (onHand ? WRIST[0] : 0)), -0.25, z - (onHand ? WRIST[2] : 0), w + 0.02, 0.5, C + 0.02, col, col === Y.ember ? EMBER : 0]); run = null; };
    for (let x = -36; x <= 0; x += C) {
      const cx = x + C / 2, cz = z - C / 2;
      if (!inside(cx, cz)) { flush(); continue; }
      const dd = lead(cx) - cz, edge = !inside(cx, cz - C), col = edge ? Y.ember : dd < 2.6 ? Y.memL : dd < 8 ? Y.mem : Y.memD, onHand = cx < WRIST[0];
      if (run && run[2] === col && run[3] === onHand) run[1] = x; else { flush(); run = [x, x, col, onHand]; }
    }
    flush();
  }
  arm.push(...rod(0, 1.2, wr[0], wr[1], 0.2, 2.2, 1.6, Y.ob).map(b => [m * b[0], b[1], b[2], b[3], b[4], b[5], b[6]]),
    ...[-4, -8, -12].map(x => [m * x, 0.7, lead(x) + 0.9, 0.5, 0.9, 1.0, Y.gold]));
  const fromWrist = (b) => [m * (b[0] - WRIST[0]), b[1], b[2] - WRIST[2], b[3], b[4], b[5], b[6]];
  hand.push(...[tipA, tipB, tipC].flatMap((t, i) => rod(wr[0], wr[1], t[0], t[1], 0.15, [1.6, 1.2, 1.0][i], 0.5, Y.ob)).map(fromWrist),
    ...[[tipA, Y.goldL], [tipB, Y.gold], [tipC, Y.gold]].map(([t, c]) => fromWrist([t[0], -0.35, t[1], 0.8, 0.8, 1.4, c])),
    ...[-19, -24, -29, -33].map(x => fromWrist([x, 0.55, lead(x) + 0.8, 0.45, 0.8, 0.9, Y.gold])),
    fromWrist([wr[0], -0.5, wr[1] + 2.0, 1.1, 1.1, 2.4, Y.gold]), fromWrist([wr[0], -0.35, wr[1] + 3.5, 0.6, 0.7, 1.0, Y.goldL]));
  return {arm, hand};
}
function wyvernParts() {
  const W = [-1, 1].map(wingParts);
  const ring = (s, cx, cy, cz, r, n, b) => Array.from({length: n}, (_, i) => { const a = (i / n) * Math.PI * 2; return [s * cx, cy + Math.sin(a) * r - 0.22, cz + Math.cos(a) * r, 0.1, 0.44, 0.44, Y.ring, b]; });
  return [
    {name: 'body', at: [0, 16, 0], boxes: [
      ...barrel({z0: -11, z1: 11, w: 12, h: 10, n: 11, color: Y.ob, under: [Y.gold, Y.goldD], spine: 1.7, top: Y.obL,
        prof: t => { const k = 0.66 + 0.34 * Math.sin(Math.PI * (0.12 + 0.82 * t)); return [k, k * (0.92 + 0.1 * t), 0.4 * t]; }}),
      [0, 4.9, 0.8, 5.8, 1.0, 6.4, Y.pur], [0, 5.9, 0.8, 4.8, 0.3, 5.2, Y.purL], [0, 5.4, 4.3, 2.6, 2.4, 1.0, Y.gold], [0, 7.8, 4.3, 1.4, 0.8, 1.2, Y.goldL],
      [0, 5.4, -2.7, 4.6, 2.0, 1.0, Y.gold], [0, 7.4, -2.7, 3.8, 0.5, 1.2, Y.goldL],
      ...both(s => [[s * 5.2, 3.3, 0.8, 2.2, 1.7, 7.4, Y.pur], [s * 6.07, -1.7, 0.8, 0.3, 5.2, 7.4, Y.pur], [s * 6.12, -2.3, 0.8, 0.4, 0.7, 7.8, Y.gold],
        [s * 6.12, -1.7, 4.55, 0.4, 5.2, 0.5, Y.goldD], [s * 6.12, -1.7, -2.95, 0.4, 5.2, 0.5, Y.goldD], [s * 5.0, -5.0, 2.6, 0.4, 3.6, 0.9, Y.purD],
        [s * 6.24, -0.4, 0.8, 0.14, 2.8, 2.8, Y.disc], ...ring(s, 6.3, 1.0, 0.8, 1.55, 14, GLOW * 0.8),
        ...[[0, 2.15], [Math.PI, 2.15], [Math.PI / 2, 2.15], [-Math.PI / 2, 2.15]].map(([a, r]) => [s * 6.28, 1.0 + Math.sin(a) * r - 0.2, 0.8 + Math.cos(a) * r, 0.1, 0.4, 0.4, Y.gold])]),
      [0, -5.3, 2.6, 8.6, 0.5, 0.9, Y.purD]]},
    {name: 'neck1', parent: 'body', at: [0, 2.2, 10.4], boxes: barrel({z0: 0, z1: 5, w: 8.6, h: 8.4, n: 3, color: Y.ob, under: [Y.gold, Y.goldD], spine: 1.4, top: Y.obL, prof: t => [1 - 0.1 * t, 1 - 0.1 * t, 3.4 * t]})},
    {name: 'neck2', parent: 'neck1', at: [0, 3.4, 5], boxes: barrel({z0: 0, z1: 4.6, w: 7.6, h: 7.4, n: 3, color: Y.ob, under: [Y.goldD, Y.gold], spine: 1.2, top: Y.obL, prof: t => [1 - 0.1 * t, 1 - 0.1 * t, 3.8 * t]})},
    {name: 'neck3', parent: 'neck2', at: [0, 3.8, 4.6], boxes: barrel({z0: 0, z1: 4, w: 6.6, h: 6.4, n: 3, color: Y.ob, under: [Y.gold, Y.goldD], spine: 1.0, top: Y.obL, prof: t => [1 - 0.08 * t, 1 - 0.08 * t, 2.8 * t]})},
    {name: 'head', parent: 'neck3', at: [0, 2.8, 4], boxes: [
      ...barrel({z0: -1, z1: 4.6, w: 6.4, h: 5.8, n: 3, color: Y.ob, top: Y.obL, prof: t => [1 - 0.08 * t, 1 - 0.1 * t, 0]}),
      ...barrel({y: -0.8, z0: 4.6, z1: 10.2, w: 4.6, h: 3.4, n: 4, color: Y.ob, top: Y.obL, prof: t => [1 - 0.18 * t, 1 - 0.2 * t, -0.3 * t]}),
      ...both(s => [[s * 2.0, 2.4, 3.0, 1.7, 0.9, 3.6, Y.obL],
        [s * 3.0, -0.1, 3.5, 0.3, 1.5, 2.2, Y.obD], [s * 3.12, 0.15, 3.65, 0.14, 0.9, 1.4, Y.eye, GLOW],
        [s * 1.0, 0.25, 10.05, 0.7, 0.5, 0.3, Y.obD], [s * 1.0, 0.3, 10.15, 0.4, 0.3, 0.2, Y.fire, GLOW * 0.7],
        ...[0, 1, 2, 3].map(i => [s * 1.92, -3.0, 5.4 + i * 1.2, 0.4, i ? 0.6 : 0.85, 0.5, Y.tooth]),
        [s * 2.2, 2.4, 0.8, 1.4, 1.4, 2.4, Y.horn], [s * 2.5, 3.2, -1.2, 1.2, 1.2, 2.4, Y.horn], [s * 2.8, 4.0, -3.2, 1.0, 1.0, 2.4, Y.hornD],
        [s * 3.0, 4.8, -5.0, 0.7, 0.8, 2.0, Y.horn], [s * 3.1, 5.5, -6.4, 0.4, 0.6, 1.4, Y.goldL],
        [s * 3.2, 0.6, 0.4, 0.8, 0.8, 2.4, Y.hornD], [s * 3.6, 1.0, -1.4, 0.6, 0.6, 2.0, Y.horn], [s * 3.9, 1.4, -2.8, 0.4, 0.4, 1.4, Y.goldL],
        [s * 3.3, -1.8, 1.2, 0.5, 2.6, 2.6, Y.goldD], [s * 3.6, -1.4, -0.4, 0.4, 1.8, 1.6, Y.gold]]),
      [0, 2.9, 1.8, 0.7, 1.4, 1.6, Y.gold], [0, 2.9, -0.2, 0.6, 1.0, 1.4, Y.goldD]]},
    {name: 'jaw', parent: 'head', at: [0, -2.4, 3], boxes: [
      ...barrel({y: -0.7, z0: 0, z1: 6.8, w: 4.2, h: 1.6, n: 4, color: Y.ob, prof: t => [1 - 0.2 * t, 1 - 0.15 * t, 0]}),
      [0, 0.0, 3.4, 2.4, 0.2, 4.8, Y.fire, GLOW],
      ...both(s => [...[0, 1, 2].map(i => [s * 1.55, 0.0, 2.4 + i * 1.3, 0.4, 0.6, 0.5, Y.tooth]), [s * 1.4, -2.1, 0.6, 0.5, 1.2, 0.8, Y.goldD]]),
      [0, -1.9, 1.2, 1.2, 0.6, 1.0, Y.gold]]},
    ...[[8.4, 7.6, -6, -0.6], [7.2, 6.4, -6, -0.4], [6, 5.2, -5.6, -0.3], [4.6, 4, -5.4, -0.2], [3.4, 2.8, -5, -0.1], [2.4, 2, -4, 0]].map(([w, h, len, rise], i, all) => ({
      name: `tail${i + 1}`, parent: i ? `tail${i}` : 'body', at: i ? [0, all[i - 1][3], all[i - 1][2]] : [0, 0.6, -10.5],
      boxes: [...barrel({z0: 0, z1: len, w, h, n: 3, color: Y.ob, under: i < 5 ? [Y.gold, Y.goldD] : null, spine: i < 5 ? 1.3 - i * 0.16 : 0, top: Y.obL, prof: t => [1 - 0.14 * t, 1 - 0.14 * t, rise * t]}),
        ...(i === 5 ? [[0, -0.15, -5.0, 6.6, 0.4, 2.4, Y.gold], [0, -0.15, -6.6, 4.6, 0.4, 1.6, Y.goldL], [0, -0.15, -7.8, 2.4, 0.4, 1.2, Y.gold],
          ...both(s => [[s * 3.7, -0.15, -3.8, 1.4, 0.4, 1.8, Y.goldD], [s * 1.9, 0.3, -3.4, 0.4, 1.6, 2.4, Y.goldD]]), [0, 0.5, -5.0, 0.4, 2.2, 3.0, Y.goldD]] : [])]})),
    ...[['L', -1], ['R', 1]].flatMap(([k, s]) => [
      {name: `thigh${k}`, parent: 'body', at: [s * 4.4, -2.4, -6.4], boxes: [[0, -6.4, 0.4, 4.2, 7.6, 6.2, Y.ob], [s * 0.4, -3.6, 0.6, 3.8, 3.4, 5.6, Y.obL], [0, -6.4, 3.4, 1.0, 1.0, 1.0, Y.gold]]},
      {name: `shin${k}`, parent: `thigh${k}`, at: [0, -6, 1.2], boxes: [[0, -6, -0.4, 2.6, 6.4, 2.8, Y.ob], [0, -5.4, 1.0, 1.8, 5.0, 0.4, Y.goldD]]},
      {name: `foot${k}`, parent: `shin${k}`, at: [0, -6, -0.6], boxes: [[0, -1.4, 0.8, 3.4, 1.4, 3.6, Y.obD],
        ...[-1.2, 0, 1.2].flatMap(x => [[x, -1.4, 3.4, 0.9, 1.0, 2.6, Y.ob], [x, -1.5, 5.1, 0.6, 1.0, 1.2, Y.claw]]), [0, -1.4, -1.4, 0.8, 0.9, 1.8, Y.ob], [0, -1.5, -2.7, 0.5, 0.8, 0.9, Y.claw]]},
    ]),
    {name: 'wingL', parent: 'body', at: [-5.6, 3.4, 4.6], boxes: W[0].arm},
    {name: 'handL', parent: 'wingL', at: [WRIST[0], WRIST[1], WRIST[2]], boxes: W[0].hand},
    {name: 'wingR', parent: 'body', at: [5.6, 3.4, 4.6], boxes: W[1].arm},
    {name: 'handR', parent: 'wingR', at: [-WRIST[0], WRIST[1], WRIST[2]], boxes: W[1].hand},
  ];
}
function wyvernClips(byName) {
  const keys = (n, f) => Array.from({length: n + 1}, (_, i) => { const t = i / n; return [t, ...f(t)]; });
  const TAU = Math.PI * 2;
  const beat = (A, B, beats, fold = 0.3) => ({
    wingL: keys(16, t => [0, -0.12, -A * Math.cos(TAU * beats * t)]), wingR: keys(16, t => [0, 0.12, A * Math.cos(TAU * beats * t)]),
    handL: keys(16, t => [0, -fold * (0.55 + 0.45 * Math.cos(TAU * beats * t)), -B * Math.cos(TAU * (beats * t - 0.22))]),
    handR: keys(16, t => [0, fold * (0.55 + 0.45 * Math.cos(TAU * beats * t)), B * Math.cos(TAU * (beats * t - 0.22))])});
  const tail = (a, waves, lift = 0) => Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [`tail${i}`, keys(16, t => [lift + 0.05 * Math.sin(TAU * (waves * t - i * 0.12)), a * (0.4 + i * 0.12) * Math.sin(TAU * (waves * t - i * 0.15)), 0])]));
  const legs = (th, sh, ft) => Object.fromEntries(['L', 'R'].flatMap(k => [[`thigh${k}`, [[0, th]]], [`shin${k}`, [[0, sh]]], [`foot${k}`, [[0, ft]]]]));
  return [
    clip('hover', 4, {...beat(0.55, 0.45, 2), ...tail(0.16, 1, -0.05), ...legs(-0.42, 0.95, 0.5),
      body: keys(16, t => [-0.04, 0, 0, 1.4 * Math.sin(TAU * (2 * t - 0.3))]),
      neck1: keys(8, t => [-0.08 + 0.04 * Math.sin(TAU * 2 * t), 0.1 * Math.sin(TAU * t), 0]), neck2: keys(8, t => [-0.02, 0.12 * Math.sin(TAU * t - 0.6), 0]),
      head: keys(8, t => [0.18 + 0.05 * Math.sin(TAU * 2 * t), 0.28 * Math.sin(TAU * t - 1.2), 0.06 * Math.sin(TAU * t)]),
      jaw: [[0, 0], [0.62, 0], [0.7, 0.22], [0.8, 0.05], [1, 0]]}, byName),
    clip('fly', 1.2, {...beat(0.78, 0.6, 1, 0.42), ...tail(0.1, 1, 0.06), ...legs(1.15, 0.65, 0.7),
      body: keys(16, t => [0.1, 0, 0, 1.8 * Math.sin(TAU * (t - 0.3))]), neck1: [[0, 0.06], [1, 0.06]], neck2: [[0, 0.02], [1, 0.02]], head: [[0, 0.1], [0.5, 0.16], [1, 0.1]]}, byName),
    clip('glide', 3, {wingL: keys(8, t => [0, -0.06, -0.14 + 0.06 * Math.sin(TAU * t)]), wingR: keys(8, t => [0, 0.06, 0.14 - 0.06 * Math.sin(TAU * t)]),
      handL: [[0, 0, -0.08, 0.1], [1, 0, -0.08, 0.1]], handR: [[0, 0, 0.08, -0.1], [1, 0, 0.08, -0.1]], ...tail(0.14, 1, 0.04), ...legs(1.2, 0.7, 0.75),
      body: keys(8, t => [0.08, 0, 0.06 * Math.sin(TAU * t), 0.8 * Math.sin(TAU * t)]), neck1: [[0, 0.05], [1, 0.05]], neck2: [[0, 0.02], [1, 0.02]], head: [[0, 0.12], [1, 0.12]]}, byName),
    clip('breath', 1.6, {wingL: [[0, 0, -0.12, -0.3], [0.3, 0, -0.3, -0.95], [0.5, 0, -0.1, 0.25], [0.85, 0, -0.1, 0.1], [1, 0, -0.12, -0.3]],
      wingR: [[0, 0, 0.12, 0.3], [0.3, 0, 0.3, 0.95], [0.5, 0, 0.1, -0.25], [0.85, 0, 0.1, -0.1], [1, 0, 0.12, 0.3]],
      handL: [[0, 0, -0.3, 0.2], [0.3, 0, -0.5, -0.5], [0.5, 0, -0.1, 0.3], [1, 0, -0.3, 0.2]], handR: [[0, 0, 0.3, -0.2], [0.3, 0, 0.5, 0.5], [0.5, 0, 0.1, -0.3], [1, 0, 0.3, -0.2]],
      body: [[0, 0, 0, 0, 0], [0.3, -0.16, 0, 0, 1.6], [0.5, 0.06, 0, 0, -0.4], [1, 0, 0, 0, 0]], ...legs(-0.42, 0.95, 0.5), ...tail(0.2, 1.5, 0.05),
      neck1: [[0, 0], [0.3, -0.38], [0.48, 0.3], [0.85, 0.26], [1, 0]], neck2: [[0, 0], [0.3, -0.3], [0.48, 0.22], [0.85, 0.2], [1, 0]],
      neck3: [[0, 0], [0.3, -0.2], [0.48, 0.15], [1, 0]], head: [[0, 0.1], [0.3, -0.32], [0.48, 0.18], [0.85, 0.15], [1, 0.1]],
      jaw: [[0, 0], [0.25, 0.3], [0.45, 0.8], [0.85, 0.72], [1, 0]]}, byName),
  ];
}
KINDS.wyvern = () => [wyvernParts(), wyvernClips];

export function creature(three, kind) {
  THREE = three;
  const [parts, clipsOf, opts = {}, ghost = false] = (KINDS[kind] ?? NPCS[kind] ?? KINDS.hog)();
  const {scene, byName} = build(parts, {ghost});
  return {scene, animations: clipsOf(byName, opts)};
}

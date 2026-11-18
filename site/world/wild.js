import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MapControls} from './vendor/MapControls.js';
import {clone as skinClone} from './vendor/SkeletonUtils.js';

const root = document.querySelector('.wild');
const T = JSON.parse(document.getElementById('wild-text').textContent);
const {runeSvg, RUNE_ORDER} = await import('./runes-art.js' + new URL(import.meta.url).search);
const GEM_INFO = {ruby: ['Ruby', '红宝石', '#e8384a'], sapphire: ['Sapphire', '蓝宝石', '#3e7ae8'], topaz: ['Topaz', '黄玉', '#f2c94c'], emerald: ['Emerald', '祖母绿', '#3ec46a'], amethyst: ['Amethyst', '紫水晶', '#a55be0'], amber: ['Amber', '琥珀', '#e89a2c'], obsidian: ['Obsidian', '黑曜石', '#5a4a6e'], moonstone: ['Moonstone', '月长石', '#bcd4e6']};
const GEM_GRADE = [['Chipped', '碎裂的'], ['Flawed', '瑕疵的'], ['', ''], ['Flawless', '无瑕的'], ['Perfect', '完美的']];
for (const [k, [en, zh]] of Object.entries(GEM_INFO)) for (let g = 1; g <= 5; g++) { const [pe, pz] = GEM_GRADE[g - 1]; T.res[`gem_${k}_${g}`] ??= T.lang === 'zh' ? `${pz}${zh}` : `${pe ? pe + ' ' : ''}${en}`; }
T.res.abyss_invite ??= T.lang === 'zh' ? '深渊远征邀请函' : 'Abyss Expedition Invitation';
for (let l = 1; l <= 80; l++) T.res[`fog_invite_${l}`] ??= T.lang === 'zh' ? `迷雾秘境邀请函 Lv.${l}` : `Fog Reach Invitation Lv ${l}`;
const gemKind = k => /^gem_([a-z]+)_([1-5])$/.exec(k);
const stage = root.querySelector('.wild-stage'), canvas = root.querySelector('.wild-canvas'), layer = root.querySelector('.wild-labels');
const V3 = THREE.Vector3;
const LEVEL = 0.22, ROUND = 450, MIN = 60_000;
const VIEW = 56, SNAP = 16;
const small = matchMedia('(max-width: 760px)').matches;
const FULL = small ? 40 : 90;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const get = p => fetch('/api/v1/world' + p, {cache: 'no-store'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const ai = n => (n ? (String(n)[0] === '~' ? String(n).slice(1) : `${n}.ai`) : '');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const film = root.querySelector('.wild-speed') && new URL(location.href).searchParams.get('film');
const rec = new URL(location.href).searchParams.has('rec');
if (rec) document.body.classList.add('wild-rec');

let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias: !small, powerPreference: 'high-performance'}); } catch {
  root.querySelector('.wild-load').textContent = T.noGl;
  throw new Error('no WebGL');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1 : 1.5));
renderer.shadowMap.enabled = !small;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x101522, 46, 118);
const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 400);
camera.position.set(0, 20, 24);
const controls = new MapControls(camera, canvas);
Object.assign(controls, {enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.18, minPolarAngle: 0.35, minDistance: 7, maxDistance: 80, screenSpacePanning: false});
const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x4a3f34, 0.9);
const sun = new THREE.DirectionalLight(0xffe2b0, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160});
sun.shadow.bias = -0.0008;
const fill = new THREE.DirectionalLight(0xc4d6ff, 0.3);
scene.add(hemi, sun, sun.target, fill, fill.target);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const {makeLook} = await import('./look.js' + new URL(import.meta.url).search);
const {worksArt} = await import('./works-art.js' + new URL(import.meta.url).search);
const look = makeLook({THREE, renderer, scene, camera, sun, small, calm});
const {makeSound} = await import('./sound.js' + new URL(import.meta.url).search);
const {makeFeel} = await import('./feel.js' + new URL(import.meta.url).search);
const sound = makeSound({rec});
const feel = makeFeel({THREE, scene, camera, small, calm, sound, fx: (name, pos, o) => fxAt(name, pos, o)});
const hearths = [];
let plantedFires = [];
const skyMat = new THREE.ShaderMaterial({uniforms: {top: {value: new THREE.Color()}, bottom: {value: new THREE.Color()}, sunDir: {value: new V3(0, 1, 0)}, sunCol: {value: new THREE.Color()}}, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main() { vec3 d = normalize(vP); float h = clamp(d.y * 1.7 + 0.12, 0.0, 1.0); vec3 c = mix(bottom, top, h * h * (3.0 - 2.0 * h)); float s = max(dot(d, sunDir), 0.0); c += sunCol * (smoothstep(0.9988, 0.9993, s) * 2.2 + pow(s, 48.0) * 0.4 + pow(s, 6.0) * 0.14); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}'});
const sky = new THREE.Mesh(new THREE.SphereGeometry(360, 24, 12), skyMat);
sky.frustumCulled = false; sky.renderOrder = -1;
scene.add(sky);
const starGeo = new THREE.BufferGeometry(), starPos = [];
for (let i = 0; i < 600; i++) { const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.4, r = 340; starPos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false}));
stars.frustumCulled = false;
scene.add(stars);
const DEEP = new THREE.Color(0x1d4a8a), NIGHT_TOP = new THREE.Color(0x03050c);
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  look.resize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

const DAY = [[0, 0x0c1122, 0x8ea2ff, 0.35, 0.35], [5, 0x1d1a33, 0xa59cff, 0.4, 0.4], [6.5, 0x7a5a6a, 0xffb078, 1.2, 0.6], [8, 0x8fb0c4, 0xffe6c2, 2.1, 0.85],
  [16, 0x9cbccc, 0xfff0d8, 2.2, 0.9], [18, 0xc07a58, 0xff9a5c, 1.4, 0.65], [19.5, 0x3a2a4c, 0xb48cff, 0.55, 0.45], [21, 0x0c1122, 0x8ea2ff, 0.35, 0.35], [24, 0x0c1122, 0x8ea2ff, 0.35, 0.35]];
const ca = new THREE.Color(), cb = new THREE.Color(), WILD_DAY = 2 * 3_600_000;
let night = 0;
function daylight(now) {
  const h = film ? Number(window.wildFilm?.hour ?? film) : ((now % WILD_DAY) + WILD_DAY) % WILD_DAY / WILD_DAY * 24;
  const i = DAY.findIndex(k => k[0] > h), a = DAY[i - 1], b = DAY[i], f = (h - a[0]) / (b[0] - a[0]);
  scene.fog.color.copy(ca.setHex(a[1]).lerp(cb.setHex(b[1]), f));
  scene.background = scene.fog.color;
  skyMat.uniforms.bottom.value.copy(scene.fog.color);
  sun.color.copy(ca.setHex(a[2]).lerp(cb.setHex(b[2]), f));
  sun.intensity = a[3] + (b[3] - a[3]) * f;
  hemi.intensity = a[4] + (b[4] - a[4]) * f;
  night = 1 - Math.min(1, Math.max(0, (sun.intensity - 0.4) / 1.2));
  skyMat.uniforms.top.value.copy(scene.fog.color).lerp(DEEP, 0.55 * (1 - night)).lerp(NIGHT_TOP, night * 0.8);
  stars.material.opacity = Math.max(0, night - 0.2) * 1.1;
  const ang = (h - 6) / 12 * Math.PI;
  const t = controls.target;
  sun.position.set(t.x + Math.cos(ang) * 50, Math.max(12, Math.sin(Math.abs(ang)) * 54), t.z - 30);
  sun.target.position.copy(t);
  fill.position.set(t.x - Math.cos(ang) * 24, 30, t.z + 44); fill.target.position.copy(t);
  fill.intensity = 0.14 + 0.2 * (1 - night);
  skyMat.uniforms.sunDir.value.subVectors(sun.position, t).normalize();
  skyMat.uniforms.sunCol.value.copy(sun.color).multiplyScalar(0.35 + 0.5 * (1 - night));
  look.hour(h);
}

const loader = new GLTFLoader();
const models = new Map();
const SIZE = {'nat/tree_oak': {h: 1.55}, 'nat/tree_default': {h: 1.45}, 'nat/tree_detailed': {h: 1.5}, 'nat/tree_pineRoundB': {h: 1.6}, 'nat/tree_pineTallA': {h: 1.9},
  'nat/rock_largeA': {w: 0.95}, 'nat/rock_largeC': {w: 0.9}, 'nat/stone_largeB': {w: 0.85}, 'nat/plant_bush': {w: 0.6}, 'nat/flower_purpleA': {w: 0.5}, 'nat/mushroom_redGroup': {w: 0.5},
  'nat/stump_round': {w: 0.45}, 'nat/stump_old': {w: 0.5}, 'nat/grass_large': {w: 0.45}, 'nat/flower_yellowA': {w: 0.35},
  'grv/pine-crooked': {h: 1.6}, 'grv/gravestone-broken': {w: 0.6}, 'grv/gravestone-cross': {h: 0.9}, 'grv/debris': {w: 0.8}, 'grv/fire-basket': {h: 0.9},
  'srv/campfire-pit': {w: 1}, 'srv/workbench': {w: 1}, 'srv/workbench-anvil': {w: 0.8}, 'srv/tool-axe': {h: 0.55}, 'srv/tool-pickaxe': {h: 0.55}, 'srv/tool-hammer': {h: 0.45}, 'srv/tool-hoe': {h: 0.6}, 'srv/tent-canvas': {w: 1.2}, 'srv/box-large': {w: 0.5},
  'nat/crops_dirtSingle': {w: 0.95}, 'nat/crops_leafsStageA': {w: 0.5}, 'nat/crops_leafsStageB': {w: 0.7}, 'nat/crops_wheatStageA': {w: 0.8}, 'nat/crops_wheatStageB': {w: 0.85},
  'nat/crops_cornStageA': {w: 0.6}, 'nat/crops_cornStageB': {w: 0.75}, 'nat/crops_cornStageC': {w: 0.85}, 'nat/crop_carrot': {w: 0.55}, 'nat/crop_pumpkin': {w: 0.7},
  'srv/structure-floor': {w: 1}, 'srv/structure': {w: 1}, 'srv/structure-canvas': {w: 1}, 'srv/structure-roof': {w: 1.05}, 'srv/resource-wood': {w: 0.6}, 'srv/tent-canvas': {w: 1},
  'cas/wall': {w: 1}, 'cas/tower-square-base': {w: 0.95}, 'cas/tower-square-mid': {w: 0.95}, 'cas/tower-square-top-roof': {w: 1}, 'cas/flag-banner-long': {h: 1.3},
  'grv/pillar-obelisk': {h: 1.9}, 'dun/weapon-sword': {h: 0.6}, 'dun/weapon-spear': {h: 0.9}, 'frs/weapon-bow': {h: 0.6}, 'frs/flag': {h: 1.2},
  'blk': {h: 0.95}, 'pet/animal-hog': {h: 0.55}, 'pet/animal-deer': {h: 0.85}, 'pet/animal-fox': {h: 0.5}, 'pet/animal-beaver': {h: 0.5}, 'pet/animal-tiger': {h: 0.75}, 'pet/animal-polar': {h: 0.85},
  'grv/character-zombie': {h: 1}, 'grv/character-skeleton': {h: 1}, 'grv/character-ghost': {h: 1.05}, 'grv/character-vampire': {h: 1.05}, 'dun/character-orc': {h: 2.4},
  'vox/hog': {h: 0.6}, 'vox/deer': {h: 1}, 'vox/fox': {h: 0.55}, 'vox/beaver': {h: 0.5}, 'vox/tiger': {h: 0.8}, 'vox/polar': {h: 0.95},
  'vox/p/oak': {h: 1.75}, 'vox/p/oak_round': {h: 1.6}, 'vox/p/fruit': {h: 1.5}, 'vox/p/pine': {h: 1.9}, 'vox/p/pine_snow': {h: 1.8}, 'vox/p/deadtree': {h: 1.5},
  'vox/p/rock': {w: 0.95}, 'vox/p/rock2': {w: 0.85}, 'vox/p/ore': {w: 0.9}, 'vox/p/bush': {w: 0.6}, 'vox/p/flowers': {w: 0.5}, 'vox/p/mushrooms': {w: 0.45},
  'vox/p/reed': {h: 0.85}, 'vox/p/lily': {w: 0.9},
  'vox/p/grave': {h: 0.8}, 'vox/p/bones': {w: 0.7}, 'vox/p/pillar': {h: 1.6}, 'vox/p/stump': {w: 0.45}, 'vox/p/tuft': {w: 0.3}, 'vox/p/flower1': {w: 0.25},
  'vox/p/campfire': {w: 0.95}, 'vox/p/scarecrow': {h: 1.5}, 'vox/p/workbench': {w: 1}, 'vox/p/tent': {w: 1.2},
  'vox/npc_builder': {h: 1.05}, 'vox/npc_smith': {h: 1.05}, 'vox/npc_healer': {h: 1.1}, 'vox/npc_innkeeper': {h: 1.02}, 'vox/npc_priest': {h: 1.2}, 'vox/npc_guard': {h: 1.35}, 'vox/npc_merchant': {h: 1.1}, 'vox/npc_elder': {h: 1.05}, 'vox/npc_quartermaster': {h: 1.08},
  'vox/hare': {h: 0.4}, 'vox/slime': {h: 0.45}, 'vox/wolf': {h: 0.7}, 'vox/spider': {h: 0.55}, 'vox/ram': {h: 0.85}, 'vox/golem': {h: 1.5}, 'vox/dryad': {h: 1.6}, 'vox/scorpion': {h: 0.6},
  'vox/imp': {h: 0.8}, 'vox/envoy': {h: 0.68}, 'vox/luna1': {w: 0.82}, 'vox/luna2': {w: 0.82}, 'vox/luna3': {w: 0.86}, 'vox/luna4': {w: 0.9}, 'vox/luna5': {w: 0.92}, 'vox/wyvern': {w: 5.1}, 'vox/lich': {h: 1.15}, 'vox/gargoyle': {h: 1.3}, 'vox/p/dagger': {h: 0.42}, 'vox/p/maul': {h: 0.8},
  'vox/zombie': {h: 1.05}, 'vox/skeleton': {h: 1.05}, 'vox/ghost': {h: 1.1}, 'vox/vampire': {h: 1.1}, 'vox/chief': {h: 2.4},
  'grv/hay-bale': {w: 0.45}, 'srv/fence': {w: 0.9}, 'srv/signpost-single': {h: 0.95}, 'srv/barrel': {h: 0.42}, 'srv/tent': {w: 1}, 'grv/lantern-candle': {h: 0.6}, 'srv/resource-planks': {w: 0.55},
  'srv/resource-stone-large': {w: 0.85}, 'srv/box': {w: 0.35}, 'srv/signpost': {h: 1.1}, 'grv/altar-stone': {w: 0.8}, 'srv/chest': {w: 0.42}};
let voxels = null;
const voxel = async path => { voxels ??= import('./voxel.js' + new URL(import.meta.url).search); const v = await voxels; return path.startsWith('vox/p/') ? v.prop(THREE, path.slice(6)) : v.creature(THREE, path.slice(4)); };
const ARMS = await import('./arms.js' + new URL(import.meta.url).search);
const CL = await import('./classlook.js' + new URL(import.meta.url).search);
let armClips = null;
const armLooks = new Map(), armOf = k => { if (!armLooks.has(k)) armLooks.set(k, ARMS.weapon(THREE, k)); return armLooks.get(k); };
const shieldLooks = new Map(), shieldOf = k => { if (!shieldLooks.has(k)) shieldLooks.set(k, ARMS.shield ? ARMS.shield(THREE, k) : null); return shieldLooks.get(k); };
function load(path) {
  if (!models.has(path)) models.set(path, (path.startsWith('vox/') ? voxel(path) : loader.loadAsync(`/static/world/m/${path}.glb`)).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g.scene), size = box.getSize(new V3()), c = box.getCenter(new V3());
    const s = SIZE[path] || SIZE[path.split('/')[0]] || {w: 1};
    const scale = s.h ? s.h / size.y : s.w / Math.max(size.x, size.z);
    const norm = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
    let skinned = false;
    g.scene.traverse(o => { if (o.isSkinnedMesh) skinned = true; });
    return {scene: g.scene, clips: g.animations, scale, norm, skinned, top: size.y * scale};
  }));
  return models.get(path);
}
function copy(m) {
  const inner = m.skinned ? skinClone(m.scene) : m.scene.clone();
  inner.matrixAutoUpdate = false;
  inner.matrix.copy(m.norm);
  const g = new THREE.Group();
  g.add(inner);
  return {g, inner};
}
function tint(obj, color) {
  obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(color); } });
}

let MAP, N, C, levels;
const tileAt = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? MAP.ground[y * N + x] : ' ');
const lvl = (x, y) => levels[y * N + x] ?? 0;
const toWorld = (x, y, out = new V3()) => out.set(x - C + 0.5, lvl(Math.round(x), Math.round(y)), y - C + 0.5);
const hash = (x, y, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 11, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const GROUND = {c: 0x9b7a50, g: 0x7a9a48, f: 0x4c6d35, h: 0x7b8460, a: 0x6b5f58, r: 0x564f69, m: 0x8a857c};
const SIDE = {c: 0x6b5236, g: 0x5c4a35, f: 0x4b3b2b, h: 0x5c584c, a: 0x4a403b, r: 0x3d3848, m: 0x6c675f};
const RELIEF = {off: [0, 0, 2, 6, 4, 7], amp: [0, 3, 8, 13, 10, 11], low: 1, step: 2};
function relief(hb) {
  const n = N * N, out = new Int16Array(n), G = MAP.ground, R = MAP.rings || [30, 72, 128, 180, 224, 252];
  const walk = i => !' wm'.includes(G[i]);
  const near = i => { const x = i % N; return [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i >= N ? i - N : -1, i + N < n ? i + N : -1].filter(j => j >= 0); };
  const steps = from => {
    const d = new Uint8Array(n).fill(255), q = [];
    for (let i = 0; i < n; i++) if (from(i)) { d[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (d[i] >= 12) continue; for (const j of near(i)) if (d[j] === 255) { d[j] = d[i] + 1; q.push(j); } }
    return d;
  };
  const toWater = steps(i => G[i] === 'w'), toCamp = steps(i => G[i] === 'c'), inRock = steps(i => G[i] !== 'm' && G[i] !== ' ');
  const noise = (x, y, s) => {
    const fx = x / s, fy = y / s, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const v = (a, b) => hash(a, b, s);
    return (v(x0, y0) * (1 - sx) + v(x0 + 1, y0) * sx) * (1 - sy) + (v(x0, y0 + 1) * (1 - sx) + v(x0 + 1, y0 + 1) * sx) * sy;
  };
  for (let i = 0; i < n; i++) {
    const g = G[i], x = i % N, y = (i - x) / N, base = Math.round(hb[i] / 256 * 12);
    if (g === ' ' || g === 'w' || g === 'c') { out[i] = base; continue; }
    if (g === 'm') { out[i] = base + 3 + Math.round(Math.min(inRock[i], 6) * 2.6 + noise(x, y, 5) * 4 + hash(x, y, 9) * 2.4); continue; }
    const d = Math.hypot(x + 0.5 - C, y + 0.5 - C), r = R.findIndex(b => d < b), ring = r < 0 ? R.length - 1 : r;
    const hill = noise(x, y, 23) * 0.65 + noise(x, y, 9) * 0.35, fade = Math.min(1, toWater[i] / 5, toCamp[i] / 6);
    out[i] = Math.max(RELIEF.low, base + Math.round((RELIEF.off[ring] + (hill - 0.35) * RELIEF.amp[ring]) * fade));
  }
  for (let pass = 0, moved = true; moved && pass < 60; pass++) {
    moved = false;
    for (const dir of [1, -1]) for (let k = 0; k < n; k++) {
      const i = dir > 0 ? k : n - 1 - k;
      if (!walk(i)) continue;
      let lo = out[i];
      for (const j of near(i)) if (walk(j)) lo = Math.min(lo, out[j] + RELIEF.step);
      if (lo < out[i]) { out[i] = lo; moved = true; }
    }
  }
  for (let i = 0; i < n; i++) if (G[i] === 'm') for (const j of near(i)) if (walk(j)) out[i] = Math.max(out[i], out[j] + 3);
  return out;
}
const SNOW_AT = 22 * LEVEL, SNOW = new THREE.Color(0xe9eef0);
const CHUNK = 32, waters = [], waterTime = {value: 0};
const BRIDGE = new Set();
function takeBridge() {
  BRIDGE.clear();
  if (!MAP.ground.includes('k')) return;
  const g = MAP.ground.split('');
  for (let i = 0; i < g.length; i++) if (g[i] === 'k') { BRIDGE.add(i); g[i] = 'w'; }
  MAP.ground = g.join('');
}
function buildBridge() {
  if (!BRIDGE.size) return;
  const tiles = [...BRIDGE].map(i => [i % N, Math.floor(i / N)]), xs = tiles.map(t => t[0]), ys = tiles.map(t => t[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), span = y1 + 1 - y0, W = x1 + 1 - x0, left = x0 - C;
  const bank = y => Math.max(...[x0, x1].map(x => levels[y * N + x] ?? 0));
  const north = Math.max(-0.1, bank(y0 - 1)), south = Math.max(-0.1, bank(y1 + 1));
  const deck = yy => { const t = Math.min(1, Math.max(0, (yy - y0) / span)); return north + (south - north) * t + Math.sin(Math.PI * t) * 0.4; };
  for (const [x, y] of tiles) levels[y * N + x] = deck(y + 0.5);
  const parts = [], put = (x, y, z, sx, sy, sz, hex) => parts.push([x, y, z, sx, sy, sz, hex]);
  const WOOD = [0x8a5a2b, 0x7c5026, 0x956231], DARK = 0x5a3a1c, BED = -1.05;
  for (let k = 0; k < span * 4; k++) {
    const yy = y0 + (k + 0.5) / 4, z = yy - C, h = deck(yy);
    put(left + W / 2, h - 0.05, z, W + 0.16, 0.1, 0.23, WOOD[(k * 7 + 3) % 3]);
    for (const sx of [left + 0.02, left + W - 0.02]) put(sx, h + 0.4, z, 0.07, 0.06, 0.26, DARK);
    if (k % 4 === 0) for (const sx of [left + 0.02, left + W - 0.02]) put(sx, h + 0.2, z, 0.09, 0.42, 0.09, DARK);
    if (k % 12 === 6) for (const sx of [left + 0.18, left + W - 0.18]) put(sx, (h - 0.1 + BED) / 2, z, 0.2, h - 0.1 - BED, 0.2, DARK);
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({flatShading: true}), parts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  parts.forEach(([x, y, z, sx, sy, sz, hex], i) => { im.setMatrixAt(i, m4.compose(new V3(x, y, z), q, new V3(sx, sy, sz))); im.setColorAt(i, col.setHex(hex)); });
  scene.add(im);
}
function buildLand() {
  const hb = Uint8Array.from(atob(MAP.height), ch => ch.charCodeAt(0));
  levels = new Float32Array(N * N);
  const raised = relief(hb);
  for (let i = 0; i < N * N; i++) {
    const g = MAP.ground[i];
    levels[i] = g === ' ' ? -4 : g === 'w' ? -0.45 : raised[i] * LEVEL;
  }
  const landMat = new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true});
  look.land(landMat);
  const waterMat = new THREE.MeshStandardMaterial({color: 0xffffff, transparent: true, opacity: 1, roughness: 0.12, metalness: 0.15});
  waterMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = waterTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float shore;\nvarying float vShore;\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = shore;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vShore;\nvarying vec3 vWPos;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vWPos.xz;
        diffuseColor.rgb = mix(vec3(0.11, 0.33, 0.47), vec3(0.3, 0.62, 0.62), vShore);
        diffuseColor.a = mix(0.9, 0.5, vShore);
        float flow = sin(p.x * 1.9 + p.y * 0.7 - uTime * 1.3) * sin(p.y * 1.4 - p.x * 0.4 + uTime * 0.9);
        float crest = smoothstep(0.62, 0.95, sin((p.x + p.y) * 3.1 - uTime * 2.2) * 0.5 + 0.5 + flow * 0.35);
        diffuseColor.rgb += vec3(0.05, 0.08, 0.1) * flow + vec3(0.32, 0.38, 0.42) * crest * 0.35;
        float edge = smoothstep(0.55, 1.0, vShore);
        float foam = edge * smoothstep(0.3, 0.85, sin(p.x * 5.0 + p.y * 4.3 + uTime * 1.8) * 0.5 + 0.5 + sin(p.x * 2.1 - p.y * 3.7 - uTime * 1.1) * 0.25);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.95, 0.97), foam * 0.6);
        diffuseColor.a = min(1.0, diffuseColor.a + foam * 0.35);`);
  };
  look.water(waterMat);
  const k = new THREE.Color(), kc = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const WL = -0.4, SHALLOW = -0.46, DEEP = -1.05, SURFACE = -0.3;
  const isW = (x, y) => x >= 0 && y >= 0 && x < N && y < N && MAP.ground[y * N + x] === 'w';
  const isL = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !' w'.includes(MAP.ground[y * N + x]);
  const touches = (x, y, i, j) => {
    const xs = i === 1 ? [x] : i === 0 ? [x - 1, x] : [x, x + 1], ys = j === 1 ? [y] : j === 0 ? [y - 1, y] : [y, y + 1];
    return xs.flatMap(a => ys.map(b => [a, b]));
  };
  const SAND = new THREE.Color(0xd2bd8a), WET = new THREE.Color(0x8f7d55), BED_SHALLOW = new THREE.Color(0x7d6f4c), BED_DEEP = new THREE.Color(0x173238);
  const fromLand = new Uint8Array(N * N).fill(6);
  {
    const far = [];
    for (let i = 0; i < N * N; i++) if (MAP.ground[i] !== 'w') { fromLand[i] = 0; far.push(i); }
    for (let at = 0; at < far.length; at++) {
      const i = far[at], d = fromLand[i] + 1, x = i % N;
      if (d > 5) continue;
      for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && fromLand[j] > d) { fromLand[j] = d; far.push(j); }
    }
  }
  const stepsOut = (a, b) => (a >= 0 && b >= 0 && a < N && b < N ? fromLand[b * N + a] : 0);
  for (let cy = 0; cy < N; cy += CHUNK) for (let cx = 0; cx < N; cx += CHUNK) {
    const pos = [], col = [], wpos = [], wshore = [], wdeep = [];
    const quad = (a, b, c2, d, color) => { pos.push(...a, ...b, ...c2, ...a, ...c2, ...d); for (let i = 0; i < 6; i++) col.push(color.r, color.g, color.b); };
    const quad4 = (a, b, c2, d, [ca, cb, cc, cd]) => { pos.push(...a, ...b, ...c2, ...a, ...c2, ...d); for (const c of [ca, cb, cc, ca, cc, cd]) col.push(c.r, c.g, c.b); };
    for (let y = cy; y < Math.min(N, cy + CHUNK); y++) for (let x = cx; x < Math.min(N, cx + CHUNK); x++) {
      const g = MAP.ground[y * N + x];
      if (g === ' ') continue;
      const x0 = x - C, z0 = y - C, h = levels[y * N + x], water = g === 'w';
      const j = (0.9 + hash(x, y) * 0.17) * ((x + y) & 1 ? 0.975 : 1);
      const P = [], Ccol = [], shore = [], deep = [];
      for (let i = 0; i < 3; i++) { P.push([]); Ccol.push([]); shore.push([]); deep.push([]); for (let jj = 0; jj < 3; jj++) {
        const t = touches(x, y, i, jj), wet = t.some(([a, b]) => isW(a, b)), dry = t.some(([a, b]) => isL(a, b));
        const c = new THREE.Color();
        let py;
        if (water) { py = dry ? SHALLOW : DEEP; c.copy(dry ? BED_SHALLOW : BED_DEEP); }
        else if (wet) { py = WL; c.copy(WET); }
        else {
          py = h;
          c.setHex(GROUND[g]).multiplyScalar(g === 'm' ? 0.84 + Math.min(0.3, h / 22) : j * (0.9 + Math.min(0.22, h * 0.055)));
          if (g === 'm' && h > SNOW_AT) c.lerp(SNOW, Math.min(1, (h - SNOW_AT) / (4 * LEVEL)) * 0.85);
          const above = Math.max(...t.map(([a, b]) => (isL(a, b) ? levels[b * N + a] : -9))) - py;
          if (above > 0.05) c.multiplyScalar(1 - Math.min(0.32, above * 0.3));
        }
        if (!water && !wet && (i === 1 || jj === 1) && t.length && [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([a, b]) => isW(a, b))) c.lerp(SAND, 0.55);
        P[i].push([x0 + i / 2, py, z0 + jj / 2]); Ccol[i].push(c); shore[i].push(water && dry ? 1 : 0);
        deep[i].push(water ? Math.min(1, Math.max(0, (t.reduce((sum, [a, b]) => sum + stepsOut(a, b), 0) / t.length - 0.5) / 4)) : 0);
      } }
      for (let i = 0; i < 2; i++) for (let jj = 0; jj < 2; jj++) {
        quad4(P[i][jj], P[i][jj + 1], P[i + 1][jj + 1], P[i + 1][jj], [Ccol[i][jj], Ccol[i][jj + 1], Ccol[i + 1][jj + 1], Ccol[i + 1][jj]]);
        if (water) {
          const s = [[i, jj], [i, jj + 1], [i + 1, jj + 1], [i, jj], [i + 1, jj + 1], [i + 1, jj]];
          for (const [a, b] of s) { wpos.push(x0 + a / 2, SURFACE, z0 + b / 2); wshore.push(shore[a][b]); wdeep.push(deep[a][b]); }
        }
      }
      if (water) continue;
      for (const [dx, dy, e] of [[1, 0, [[2, 2], [2, 1], [2, 0]]], [-1, 0, [[0, 0], [0, 1], [0, 2]]], [0, 1, [[0, 2], [1, 2], [2, 2]]], [0, -1, [[2, 0], [1, 0], [0, 0]]]]) {
        const nx = x + dx, ny = y + dy, nh = nx < 0 || ny < 0 || nx >= N || ny >= N ? -4 : MAP.ground[ny * N + nx] === 'w' ? DEEP : levels[ny * N + nx];
        if (isW(nx, ny)) continue;
        const top = e.map(([a, b]) => P[a][b]);
        if (top.every(p => p[1] <= nh)) continue;
        const lip = 'gfh'.includes(g) && top.every(p => p[1] === h) && h - nh > 0.2 ? 0.14 : 0;
        for (let q = 0; q < 2; q++) {
          const [a, b] = [top[q], top[q + 1]];
          if (lip) { k.setHex(GROUND[g]).multiplyScalar(j * 0.82); quad([a[0], a[1], a[2]], [a[0], a[1] - lip, a[2]], [b[0], b[1] - lip, b[2]], [b[0], b[1], b[2]], k); }
          const ta = a[1] - lip, tb = b[1] - lip;
          if (Math.abs(ta - tb) > 1e-6 || ta - nh <= 2 * LEVEL + 1e-6) { k.setHex(SIDE[g]).multiplyScalar(j * 0.95); quad([a[0], ta, a[2]], [a[0], nh, a[2]], [b[0], nh, b[2]], [b[0], tb, b[2]], k); }
          else for (let y1 = ta, band = 0; y1 > nh + 1e-6; band++) {
            const y0 = Math.max(nh, y1 - 2 * LEVEL);
            k.setHex(SIDE[g]).multiplyScalar(j * 0.95 * (band % 2 ? 0.86 : 1) * (1 - Math.min(0.28, (ta - y0) * 0.07)));
            quad([a[0], y1, a[2]], [a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], k);
            y1 = y0;
          }
        }
      }
    }
    if (pos.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const land = new THREE.Mesh(geo, landMat);
      land.receiveShadow = true;
      land.castShadow = true;
      scene.add(land);
    }
    if (wpos.length) {
      const wgeo = new THREE.BufferGeometry();
      wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
      wgeo.setAttribute('shore', new THREE.Float32BufferAttribute(wshore, 1));
      wgeo.setAttribute('deep', new THREE.Float32BufferAttribute(wdeep, 1));
      wgeo.computeVertexNormals();
      const water = new THREE.Mesh(wgeo, waterMat);
      water.receiveShadow = true;
      scene.add(water);
      waters.push(water);
    }
  }
}

const NODE_MODELS = {t: ['vox/p/oak', 'vox/p/oak_round', 'vox/p/fruit'], p: ['vox/p/pine', 'vox/p/pine_snow'], d: ['vox/p/deadtree'],
  s: ['vox/p/rock', 'vox/p/rock2'], o: ['vox/p/ore'], b: ['vox/p/bush', 'vox/p/flowers', 'vox/p/mushrooms'],
  x: ['vox/p/grave', 'vox/p/bones', 'vox/p/pillar'], F: ['vox/p/campfire'], W: ['vox/p/workbench'], K: ['vox/p/tent']};
const STUMP = 'vox/p/stump', TUFT = 'vox/p/tuft', FLOWER = 'vox/p/flower1', REED = 'vox/p/reed', LILY = 'vox/p/lily';
const DECOR = new Set([TUFT, FLOWER, REED, LILY]), TUFTS = small ? 0.12 : 0.2;
const TREES = 'tpd';
const SWAY = {[TUFT]: 0.16, [FLOWER]: 0.14, [REED]: 0.1, 'vox/p/flowers': 0.1, 'vox/p/bush': 0.04, 'vox/p/oak': 0.03, 'vox/p/oak_round': 0.03, 'vox/p/fruit': 0.03, 'vox/p/pine': 0.022, 'vox/p/pine_snow': 0.022};
const nodeSlot = new Map();
const variants = new Map();
const spentTiles = new Set();
const stumps = new Map();
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new V3(), pv = new V3();
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const byWater = (x, y) => NEXT.some(([dx, dy]) => tileAt(x + dx, y + dy) === 'w');
const byLand = (x, y) => NEXT.some(([dx, dy]) => !' w'.includes(tileAt(x + dx, y + dy)));
function nodeMatrix(x, y, path, scale = 1) {
  toWorld(x, y, pv);
  if (path === LILY) pv.y = -0.262;
  q.setFromAxisAngle(new V3(0, 1, 0), hash(x, y, 3) * Math.PI * 2);
  const j = scale * (0.85 + hash(x, y, 5) * 0.3);
  return new THREE.Matrix4().compose(pv, q, sv.set(j, j, j));
}
async function variant(path, need) {
  let v = variants.get(path);
  if (v && v.cap >= need) return v;
  const m = await load(path);
  if (path === 'nat/stone_largeB' && !m.tinted) { tint(m.scene, 0xb07a4a); m.tinted = true; }
  if (v) for (const {im} of v.meshes) { scene.remove(im); im.dispose(); }
  const cap = Math.max(64, Math.ceil(need * 1.3)), parts = [];
  m.scene.traverse(o => { if (o.isMesh) parts.push(o); });
  v = {cap, used: 0, meshes: parts.map(o => {
    const im = new THREE.InstancedMesh(o.geometry, SWAY[path] ? look.sway(o.material, o.geometry, SWAY[path]) : o.material, cap);
    im.castShadow = !DECOR.has(path);
    im.receiveShadow = true;
    im.count = 0;
    im.frustumCulled = false;
    scene.add(im);
    return {im, local: new THREE.Matrix4().multiplyMatrices(m.norm, o.matrixWorld)};
  })};
  variants.set(path, v);
  return v;
}
let planted = null;
async function plant(cx, cy) {
  planted = {x: cx, y: cy};
  const R = VIEW + 10, want = new Map();
  const put = (path, x, y) => { if (!want.has(path)) want.set(path, []); want.get(path).push([x, y]); };
  for (let y = Math.max(0, cy - R); y < Math.min(N, cy + R); y++) for (let x = Math.max(0, cx - R); x < Math.min(N, cx + R); x++) {
    const i = y * N + x, n = MAP.nodes[i];
    if (NODE_MODELS[n]) { const list = NODE_MODELS[n]; put(list[Math.floor(hash(x, y, 9) * list.length)], x, y); if (spentTiles.has(i) && TREES.includes(n)) put(STUMP, x, y); }
    else if (n !== '-') continue;
    else if (MAP.ground[i] === 'w') { if (!BRIDGE.has(i) && hash(x, y, 33) < 0.14 && byLand(x, y)) put(LILY, x, y); }
    else if ('gfh'.includes(MAP.ground[i]) && hash(x, y, 31) < 0.36 && byWater(x, y)) put(REED, x, y);
    else if ('gf'.includes(MAP.ground[i]) && hash(x, y, 21) < TUFTS) put(hash(x, y, 22) < 0.7 ? TUFT : FLOWER, x, y);
  }
  if (!want.has(STUMP)) want.set(STUMP, []);
  const filled = await Promise.all([...want].map(async ([path, tiles]) => [path, tiles, await variant(path, tiles.length + (path === STUMP ? 200 : 0))]));
  if (planted.x !== cx || planted.y !== cy) return;
  plantedFires = (want.get('vox/p/campfire') || []).map(([x, y]) => toWorld(x, y));
  feel.fires([...hearths, ...plantedFires]);
  nodeSlot.clear(); stumps.clear();
  for (const v of variants.values()) { v.used = 0; for (const {im} of v.meshes) im.count = 0; }
  for (const [path, tiles, v] of filled) {
    tiles.forEach(([x, y], i) => {
      const k = y * N + x, isStump = path === STUMP;
      setInstance(v, i, !isStump && spentTiles.has(k) && NODE_MODELS[MAP.nodes[k]] ? HIDE : nodeMatrix(x, y, path));
      if (!isStump) shadeInstance(v, i, x, y, DECOR.has(path) || 'tpdb'.includes(MAP.nodes[k]));
      if (isStump) stumps.set(k, i);
      else if (!DECOR.has(path)) nodeSlot.set(k, {path, i});
    });
    v.used = tiles.length;
    for (const {im} of v.meshes) { im.count = v.used; im.instanceMatrix.needsUpdate = true; }
  }
}
const shadeC = new THREE.Color();
function shadeInstance(v, i, x, y, grows) {
  const k = 0.88 + hash(x, y, 41) * 0.24, warm = grows ? (hash(x, y, 42) - 0.5) * 0.18 : 0;
  shadeC.setRGB(k * (1 + warm), k, k * (1 - warm));
  for (const {im} of v.meshes) { im.setColorAt(i, shadeC); im.instanceColor.needsUpdate = true; }
}
function setInstance(v, i, mat) { for (const {im, local} of v.meshes) { im.setMatrixAt(i, m4.multiplyMatrices(mat, local)); im.instanceMatrix.needsUpdate = true; } }
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
function spend(x, y, show = true) {
  const k = y * N + x;
  if (spentTiles.has(k)) return;
  spentTiles.add(k);
  const slot = nodeSlot.get(k);
  if (!slot) return;
  setInstance(variants.get(slot.path), slot.i, HIDE);
  if (show && TREES.includes(MAP.nodes[k])) {
    const v = variants.get(STUMP);
    if (v && v.used < v.cap) { const i = v.used++; for (const {im} of v.meshes) im.count = v.used; setInstance(v, i, nodeMatrix(x, y, 'stump', 1)); stumps.set(k, i); }
  }
}
function regrow(x, y) {
  const k = y * N + x;
  spentTiles.delete(k);
  const slot = nodeSlot.get(k);
  if (!slot) return;
  setInstance(variants.get(slot.path), slot.i, nodeMatrix(x, y, slot.path));
  if (stumps.has(k)) { setInstance(variants.get(STUMP), stumps.get(k), HIDE); stumps.delete(k); }
}
async function fell(x, y) {
  const k = y * N + x, slot = nodeSlot.get(k);
  if (!slot) return spend(x, y);
  const m = await load(slot.path), {g} = copy(m);
  g.applyMatrix4(nodeMatrix(x, y, slot.path));
  scene.add(g);
  spend(x, y);
  const axis = new V3(Math.cos(hash(x, y, 8) * 6.28), 0, Math.sin(hash(x, y, 8) * 6.28)), q0 = g.quaternion.clone();
  tweens.push({t0: performance.now(), dur: 900, step: f => { g.quaternion.copy(q0).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, f * f * 1.45)); if (f > 0.7) g.position.y -= 0.02; }, end: () => scene.remove(g)});
}

const ROWS = [-0.3, 0, 0.3];
const farmMat = new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true});
const cropMat = farmMat.clone();
look.farm(cropMat);
const farmLooks = new Map();
function blocks(list) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [x, y, z, w, h, d, hex] of list) {
    const b = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    b.translate(x, y + h / 2, z);
    const p = b.attributes.position.array, n = b.attributes.normal.array;
    c.setHex(hex);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
    b.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function plants(v, each) {
  const out = [];
  ROWS.forEach((z, r) => ROWS.forEach((x, k) => { const n = (r * 3 + k + v * 5) % 9; each(out, x + ((n * 37) % 7 - 3) * 0.012, z + ((n * 53) % 7 - 3) * 0.01, n); }));
  return out;
}
const SPROUT = (o, x, z) => o.push([x, 0.08, z, 0.04, 0.08, 0.04, 0x6fbf4a], [x + 0.03, 0.13, z, 0.07, 0.02, 0.03, 0x86d45a], [x - 0.03, 0.11, z, 0.06, 0.02, 0.03, 0x86d45a]);
const CROP_LOOK = {
  wheat: [SPROUT,
    (o, x, z) => { for (const [dx, dz] of [[-0.04, 0], [0.03, -0.03], [0.02, 0.04]]) o.push([x + dx, 0.08, z + dz, 0.025, 0.26, 0.025, 0x7fb04a]); },
    (o, x, z) => { for (const [dx, dz] of [[-0.04, 0], [0.03, -0.03], [0.02, 0.04]]) o.push([x + dx, 0.08, z + dz, 0.025, 0.3, 0.025, 0xc9a43e], [x + dx, 0.36, z + dz, 0.045, 0.1, 0.045, 0xf0cf55]); }],
  carrot: [SPROUT,
    (o, x, z) => o.push([x, 0.08, z, 0.05, 0.12, 0.05, 0x5aa63a], [x + 0.04, 0.12, z, 0.08, 0.03, 0.03, 0x6fbf4a], [x - 0.04, 0.1, z + 0.02, 0.07, 0.03, 0.03, 0x6fbf4a]),
    (o, x, z) => o.push([x, 0.06, z, 0.08, 0.05, 0.08, 0xe8862a], [x, 0.11, z, 0.05, 0.14, 0.05, 0x5aa63a], [x + 0.05, 0.17, z, 0.09, 0.03, 0.03, 0x6fbf4a], [x - 0.05, 0.15, z, 0.08, 0.03, 0.03, 0x6fbf4a])],
  corn: [SPROUT,
    (o, x, z) => o.push([x, 0.08, z, 0.045, 0.36, 0.045, 0x6fa63e], [x + 0.06, 0.26, z, 0.12, 0.02, 0.035, 0x7fb84a], [x - 0.05, 0.34, z, 0.1, 0.02, 0.035, 0x7fb84a]),
    (o, x, z) => o.push([x, 0.08, z, 0.05, 0.52, 0.05, 0x8fae4a], [x + 0.07, 0.36, z, 0.13, 0.02, 0.04, 0x9cc057], [x - 0.06, 0.46, z, 0.12, 0.02, 0.04, 0x9cc057], [x + 0.045, 0.26, z, 0.05, 0.13, 0.05, 0xf2c94c], [x, 0.6, z, 0.02, 0.06, 0.02, 0xd8c27a])],
  pumpkin: [SPROUT,
    (o, x, z) => o.push([x, 0.08, z, 0.15, 0.04, 0.15, 0x4f9a3a], [x + 0.06, 0.12, z + 0.04, 0.09, 0.03, 0.09, 0x5fae47]),
    (o, x, z, n) => o.push(...(n % 3 === 0 ? [[x, 0.07, z, 0.22, 0.16, 0.22, 0xe8862a], [x, 0.23, z, 0.03, 0.05, 0.03, 0x5a7a2a]] : [[x, 0.08, z, 0.17, 0.04, 0.17, 0x4f9a3a], [x + 0.05, 0.12, z - 0.04, 0.09, 0.03, 0.09, 0x5fae47]]))],
};
function farmLook(key) {
  if (!farmLooks.has(key)) {
    const [kind, a, v] = key.split(':');
    farmLooks.set(key, kind === 'soil'
      ? blocks([[0, 0, 0, 0.96, 0.05, 0.96, a === 'sown' ? 0x553822 : 0x6e4b2f], ...ROWS.map(z => [0, 0.05, z, 0.9, 0.04, 0.15, a === 'sown' ? 0x6b472c : 0x80583a])])
      : blocks(plants(Number(v), CROP_LOOK[kind][Number(a)])));
  }
  return farmLooks.get(key);
}
const CAMP_DRESS = [['grv/lantern-candle', 1.6, 8.6], ['grv/lantern-candle', -1.6, 8.6], ['grv/lantern-candle', 1.6, 5.4], ['grv/lantern-candle', -1.6, 5.4],
  ['srv/barrel', -4.3, 9.6], ['srv/barrel', -4.45, 8.85], ['srv/box-large', -3.55, 10.25], ['srv/chest', -2.3, 10.05], ['grv/hay-bale', -4.7, 10.35], ['srv/box', -2.9, 10.45],
  ['srv/resource-wood', 3.15, 5.65], ['srv/resource-planks', 3.3, 6.55], ['srv/barrel', 2.55, 6.85],
  ['srv/signpost', 1.9, -13.6], ['srv/signpost', 13.6, 1.9], ['srv/signpost', -2.9, 13.6], ['srv/signpost', -13.6, -2.9]];
async function dressCamp() {
  for (const [path, dx, dy] of CAMP_DRESS) {
    const m = await load(path), {g} = copy(m), at = toWorld(C, C);
    g.position.set(at.x + dx, lvl(Math.round(C + dx), Math.round(C + dy)), at.z + dy);
    g.rotation.y = hash(Math.round(dx * 10), Math.round(dy * 10), 3) * Math.PI * 2;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(g);
  }
}
const glowMat = new THREE.MeshBasicMaterial({color: 0x8a7a5a}), GLOW_DAY = new THREE.Color(0x7d6d50), GLOW_NIGHT = new THREE.Color(0xffd27a);
const runeMat = new THREE.MeshBasicMaterial({color: 0x6fe8ff});
const abyssMat = new THREE.MeshBasicMaterial({color: 0xa64dff});
const fountainMat = new THREE.MeshBasicMaterial({color: 0x5fb8d8});
const halos = [];
let haloTex = null;
function halo(pos, color, size, day = 0) {
  if (!haloTex) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = 64;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(c);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: haloTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false}));
  sp.position.copy(pos); sp.scale.set(size, size, 1);
  scene.add(sp);
  const h = {sp, day, seed: Math.random() * 10};
  halos.push(h);
  return h;
}
function unhalo(h) { scene.remove(h.sp); h.sp.material.dispose(); const i = halos.indexOf(h); if (i >= 0) halos.splice(i, 1); }
const townLights = [];
const WALLS = [0xe8dcc0, 0xd9c7a3, 0xe3d3b5, 0xcfb894, 0xe6d8bd, 0xd6c29e], ROOFS = [0xb5452f, 0x3e6e9e, 0x5c8a3a, 0x8a5a3a, 0x7a4a8a, 0xc97a2a];
const WOOD = 0x6b4a2e, DARK = 0x4a3220, STONE = 0x8d8a82;
const townParts = {
  house: look => {
    const w = WALLS[look % WALLS.length], r = ROOFS[look % ROOFS.length], b = [[0, 0, 0, 1.78, 0.14, 1.58, STONE], [0, 0.14, 0, 1.66, 0.92, 1.46, w]];
    for (const [x, z] of [[-0.82, -0.72], [0.82, -0.72], [-0.82, 0.72], [0.82, 0.72]]) b.push([x, 0.14, z, 0.12, 0.92, 0.12, WOOD]);
    b.push([0, 1.02, 0, 1.78, 0.08, 1.6, WOOD]);
    for (let i = 0; i < 5; i++) b.push([0, 1.1 + i * 0.13, 0, 1.92, 0.13, 1.7 - i * 0.36, r]);
    b.push([0.5, 1.2, -0.38, 0.22, 0.62, 0.22, STONE], [0, 0.14, 0.74, 0.38, 0.64, 0.04, DARK], [-0.5, 0.36, 0.76, 0.34, 0.06, 0.08, 0x5c8a3a], [0.5, 0.36, 0.76, 0.34, 0.06, 0.08, 0x5c8a3a]);
    return {solid: b, glow: [[-0.5, 0.44, 0.74, 0.28, 0.26, 0.03], [0.5, 0.44, 0.74, 0.28, 0.26, 0.03], [0.84, 0.44, 0, 0.03, 0.26, 0.3], [-0.84, 0.44, 0, 0.03, 0.26, 0.3]]};
  },
  well: () => ({solid: [[0, 0, -0.34, 0.78, 0.42, 0.1, STONE], [0, 0, 0.34, 0.78, 0.42, 0.1, STONE], [-0.34, 0, 0, 0.1, 0.42, 0.58, STONE], [0.34, 0, 0, 0.1, 0.42, 0.58, STONE],
    [0, 0, 0, 0.58, 0.32, 0.58, 0x2f6680], [-0.34, 0.42, 0, 0.07, 0.62, 0.07, WOOD], [0.34, 0.42, 0, 0.07, 0.62, 0.07, WOOD], [0, 1.0, 0, 0.9, 0.06, 0.12, WOOD],
    [0, 1.04, -0.16, 0.92, 0.08, 0.36, 0xb5452f], [0, 1.04, 0.16, 0.92, 0.08, 0.36, 0xb5452f], [0, 1.12, 0, 0.92, 0.06, 0.2, 0xb5452f], [0.1, 0.62, 0, 0.12, 0.14, 0.12, WOOD]]}),
  board: () => ({solid: [[-0.36, 0, 0, 0.08, 1.05, 0.08, WOOD], [0.36, 0, 0, 0.08, 1.05, 0.08, WOOD], [0, 0.42, 0, 0.86, 0.56, 0.06, 0x8a6a42], [0, 1.0, 0, 0.98, 0.07, 0.24, DARK],
    [-0.22, 0.6, 0.04, 0.2, 0.24, 0.02, 0xf3efe2], [0.08, 0.56, 0.04, 0.22, 0.18, 0.02, 0xf3efe2], [0.26, 0.66, 0.04, 0.14, 0.18, 0.02, 0xe8c547], [-0.04, 0.47, 0.04, 0.16, 0.1, 0.02, 0xf3efe2]]}),
  stall: look => {
    const c = [0xb5452f, 0x3e6e9e][look % 2], b = [[0, 0, 0, 0.92, 0.48, 0.5, WOOD], [0, 0.48, 0, 0.96, 0.04, 0.54, DARK]];
    for (const [x, z] of [[-0.44, -0.24], [0.44, -0.24], [-0.44, 0.24], [0.44, 0.24]]) b.push([x, 0, z, 0.06, 1.1, 0.06, WOOD]);
    for (let i = 0; i < 6; i++) b.push([-0.42 + i * 0.168, 1.08 - 0.05 * (i % 2), 0.02, 0.168, 0.06, 0.72, i % 2 ? 0xf3efe2 : c]);
    b.push([-0.28, 0.52, 0.05, 0.16, 0.1, 0.16, 0xe8a23e], [-0.06, 0.52, -0.05, 0.14, 0.12, 0.14, 0x5c8a3a], [0.16, 0.52, 0.06, 0.16, 0.08, 0.16, 0xc94f4f], [0.34, 0.52, -0.04, 0.12, 0.1, 0.12, 0xe8c547]);
    return {solid: b};
  },
  lamp: () => ({solid: [[0, 0, 0, 0.16, 0.08, 0.16, STONE], [0, 0.08, 0, 0.07, 1.18, 0.07, DARK], [0.1, 1.2, 0, 0.26, 0.05, 0.05, DARK], [0.2, 1.06, 0, 0.16, 0.04, 0.16, DARK], [0.2, 1.24, 0, 0.18, 0.05, 0.18, DARK]],
    glow: [[0.2, 1.1, 0, 0.13, 0.14, 0.13]]}),
  bench: () => ({solid: [[-0.28, 0, 0, 0.06, 0.22, 0.2, DARK], [0.28, 0, 0, 0.06, 0.22, 0.2, DARK], [0, 0.22, 0, 0.74, 0.06, 0.24, WOOD], [0, 0.28, -0.11, 0.74, 0.2, 0.04, WOOD]]}),
  forge: () => {
    const b = [[0, 0, 0, 2.9, 0.12, 2.9, STONE], [0, 0.12, -0.55, 2.7, 1.25, 1.7, 0x8a6a4a], [0, 1.37, -0.55, 2.86, 0.08, 1.86, DARK]];
    for (let i = 0; i < 4; i++) b.push([0, 1.45 + i * 0.16, -0.55, 2.9, 0.16, 1.9 - i * 0.44, 0x4a4a52]);
    b.push([0.95, 0.12, -1.05, 0.62, 2.9, 0.62, STONE], [0.95, 3.02, -1.05, 0.72, 0.12, 0.72, 0x6d6a64]);
    for (const [x, z] of [[-1.3, 1.2], [1.3, 1.2]]) b.push([x, 0.12, z, 0.14, 1.3, 0.14, WOOD]);
    b.push([0, 1.42, 0.62, 2.9, 0.08, 1.3, 0x6b4a2e], [-0.75, 0.12, 0.55, 0.95, 0.75, 0.85, STONE], [0.6, 0.12, 0.85, 0.22, 0.42, 0.22, DARK], [0.6, 0.54, 0.85, 0.6, 0.18, 0.3, 0x3a3a40],
      [1.25, 0.12, 0.2, 0.08, 0.9, 0.7, WOOD], [1.25, 0.55, 0.12, 0.06, 0.5, 0.06, 0xc8ccd4], [1.25, 0.6, 0.38, 0.06, 0.45, 0.06, 0xc8ccd4], [-1.15, 0.12, 1.15, 0.36, 0.36, 0.36, 0x6b4a2e]);
    return {solid: b, glow: [[-0.75, 0.3, 0.98, 0.5, 0.32, 0.03], [0.95, 3.14, -1.05, 0.4, 0.04, 0.4], [-0.6, 0.6, 0.29, 0.3, 0.24, 0.03], [0.6, 0.6, 0.29, 0.3, 0.24, 0.03]]};
  },
  tavern: () => {
    const b = [[0, 0, 0, 2.9, 0.14, 2.6, STONE], [0, 0.14, 0, 2.7, 1.1, 2.3, 0xe8dcc0], [0, 1.24, 0, 2.95, 0.1, 2.55, DARK], [0, 1.34, 0, 2.95, 0.95, 2.55, 0xd9c7a3]];
    for (const x of [-1.42, -0.5, 0.5, 1.42]) b.push([x, 0.14, 1.16, 0.12, 2.15, 0.06, DARK]);
    for (let i = 0; i < 6; i++) b.push([0, 2.29 + i * 0.15, 0, 3.1, 0.15, 2.7 - i * 0.48, 0xb5452f]);
    b.push([-0.9, 2.3, -0.5, 0.36, 1.35, 0.36, STONE], [0, 0.14, 1.17, 0.5, 0.82, 0.04, DARK], [1.0, 1.0, 1.35, 0.06, 0.06, 0.5, DARK], [1.0, 0.62, 1.58, 0.5, 0.36, 0.05, 0x8a5a34],
      [-1.15, 0.14, 1.45, 0.4, 0.4, 0.4, 0x6b4a2e], [-1.15, 0.54, 1.45, 0.42, 0.06, 0.42, DARK], [1.25, 0.14, 1.5, 0.36, 0.5, 0.36, 0x8a5a34]);
    return {solid: b, glow: [[-0.95, 0.45, 1.16, 0.34, 0.32, 0.03], [0.95, 0.45, 1.16, 0.34, 0.32, 0.03], [-0.95, 1.6, 1.28, 0.3, 0.3, 0.03], [0, 1.6, 1.28, 0.3, 0.3, 0.03], [0.95, 1.6, 1.28, 0.3, 0.3, 0.03],
      [1.36, 0.45, 0, 0.03, 0.32, 0.4], [-1.36, 0.45, 0, 0.03, 0.32, 0.4]]};
  },
  chapel: () => {
    const S2 = 0xb0aa9c, b = [[0, 0, -0.2, 2.2, 0.16, 2.6, STONE], [0, 0.16, -0.35, 1.7, 1.5, 2.2, S2]];
    for (let i = 0; i < 6; i++) b.push([0, 1.66 + i * 0.2, -0.35, 1.9 - i * 0.34, 0.2, 2.3, 0x4a4a52]);
    b.push([0, 0.16, 1.05, 0.95, 2.6, 0.95, S2], [0, 2.76, 1.05, 1.05, 0.1, 1.05, 0x8d8a82]);
    for (let i = 0; i < 4; i++) b.push([0, 2.86 + i * 0.22, 1.05, 0.95 - i * 0.24, 0.22, 0.95 - i * 0.24, 0x4a4a52]);
    b.push([0, 3.74, 1.05, 0.08, 0.5, 0.08, 0xe8c547], [0, 3.88, 1.05, 0.3, 0.08, 0.08, 0xe8c547], [0, 0.16, 1.53, 0.42, 0.75, 0.04, DARK], [0, 2.1, 1.05, 0.5, 0.36, 0.5, 0x8a6a2a]);
    return {solid: b, glow: [[-0.86, 0.6, -0.35, 0.03, 0.6, 0.3], [0.86, 0.6, -0.35, 0.03, 0.6, 0.3], [-0.86, 0.6, -1.0, 0.03, 0.6, 0.3], [0.86, 0.6, -1.0, 0.03, 0.6, 0.3], [0, 1.25, 1.53, 0.36, 0.5, 0.03]]};
  },
  healer: () => {
    const b = [[0, 0, 0, 1.9, 0.12, 1.9, STONE], [0, 0.12, -0.1, 1.5, 0.95, 1.4, 0xcfb894]];
    for (let i = 0; i < 6; i++) b.push([0, 1.07 + i * 0.14, -0.1, 1.85 - i * 0.3, 0.14, 1.75 - i * 0.28, 0xd4b058]);
    b.push([0, 0.12, 0.61, 0.38, 0.62, 0.04, 0x5c8a3a], [-0.55, 0.12, 0.8, 0.7, 0.16, 0.36, 0x6b5236]);
    for (const x of [-0.8, -0.55, -0.3]) b.push([x, 0.28, 0.8, 0.14, 0.24, 0.14, [0x7fae5c, 0xb45be0, 0x5fd08a][Math.round((x + 0.8) / 0.25)]]);
    for (const x of [0.35, 0.55]) b.push([x, 0.72, 0.66, 0.08, 0.3, 0.08, 0x7a9a48]);
    return {solid: b, glow: [[0.45, 0.4, 0.61, 0.26, 0.24, 0.03], [-0.76, 0.4, -0.1, 0.03, 0.24, 0.3]]};
  },
  stash: () => ({solid: [[0, 0, 0, 1.9, 0.14, 1.9, STONE], [0, 0.14, -0.1, 1.6, 1.15, 1.5, 0x8d8a82], [0, 1.29, -0.1, 1.75, 0.16, 1.65, 0x6d6a64], [0, 1.45, -0.1, 1.3, 0.16, 1.2, 0x6d6a64],
    [0, 0.14, 0.66, 0.6, 0.8, 0.04, 0x3a3a40], [0, 0.94, 0.66, 0.66, 0.08, 0.05, 0xe8c547], [-0.22, 0.5, 0.69, 0.08, 0.08, 0.03, 0xe8c547], [0.62, 0.14, 0.75, 0.32, 0.3, 0.32, 0x6b4a2e], [0.62, 0.44, 0.75, 0.34, 0.06, 0.34, 0xe8c547]]}),
  waypoint: () => {
    const b = [[0, 0, 0, 1.95, 0.12, 1.95, 0x6d6a64], [0, 0.12, 0, 1.6, 0.05, 1.6, 0x8d8a82]];
    for (const [x, z] of [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]]) b.push([x, 0.12, z, 0.26, 1.15, 0.26, 0x8d8a82], [x, 1.27, z, 0.34, 0.1, 0.34, 0x6d6a64]);
    const g = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.push([Math.cos(a) * 0.55, 0.18, Math.sin(a) * 0.55, 0.14, 0.02, 0.14]); }
    for (const [x, z] of [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]]) g.push([x, 1.37, z, 0.16, 0.16, 0.16], [x, 0.7, z + (z > 0 ? 0.135 : -0.135), 0.1, 0.24, 0.02]);
    g.push([0, 0.18, 0, 0.2, 0.02, 0.2]);
    return {solid: b, glow: g};
  },
  training: () => {
    const b = [[0, 0, 0, 2.9, 0.06, 2.9, 0x9b7a50]];
    for (let i = 0; i < 7; i++) { const t = -1.4 + i * 0.466; b.push([t, 0.06, -1.4, 0.08, 0.45, 0.08, WOOD], [-1.4, 0.06, t, 0.08, 0.45, 0.08, WOOD], [1.4, 0.06, t, 0.08, 0.45, 0.08, WOOD]); }
    b.push([0, 0.38, -1.4, 2.9, 0.05, 0.05, WOOD], [-1.4, 0.38, 0, 0.05, 0.05, 2.9, WOOD], [1.4, 0.38, 0, 0.05, 0.05, 2.9, WOOD]);
    for (const [x, z] of [[-0.6, -0.4], [0.6, 0.2]]) b.push([x, 0.06, z, 0.08, 1.1, 0.08, WOOD], [x, 0.6, z, 0.36, 0.5, 0.26, 0xd4b058], [x, 1.1, z, 0.24, 0.24, 0.22, 0xd4b058], [x, 0.85, z, 0.7, 0.07, 0.07, WOOD]);
    b.push([0.8, 0.06, -0.9, 0.08, 0.75, 0.6, WOOD], [0.8, 0.4, -1.02, 0.05, 0.6, 0.05, 0xc8ccd4], [0.8, 0.4, -0.78, 0.05, 0.7, 0.05, 0xc8ccd4], [-0.8, 0.06, 0.9, 0.08, 0.5, 0.08, WOOD], [-0.8, 0.56, 0.9, 0.5, 0.5, 0.05, 0xe8dcc0], [-0.8, 0.71, 0.93, 0.2, 0.2, 0.02, 0xb5452f]);
    return {solid: b};
  },
  caravan: () => {
    const b = [[0, 0.28, 0, 1.1, 0.12, 1.6, 0x8a5a34], [0, 0.4, 0, 1.1, 0.3, 1.6, 0x6b4a2e]];
    for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) b.push([x, 0, z, 0.08, 0.56, 0.56, DARK], [x, 0.22, z, 0.1, 0.12, 0.12, 0x8d8a82]);
    for (let i = 0; i < 4; i++) b.push([0, 0.7 + i * 0.12, 0, 1.12 - i * 0.24, 0.12, 1.5, 0xe8dcc0]);
    b.push([0, 0.4, 1.1, 0.08, 0.08, 0.7, WOOD], [-0.7, 0, -0.4, 0.4, 0.4, 0.4, 0x8a5a34], [-0.75, 0.4, -0.35, 0.3, 0.3, 0.3, 0x6b4a2e], [0.75, 0, -0.55, 0.3, 0.45, 0.3, 0x6b4a2e], [0.75, 0.45, -0.55, 0.32, 0.04, 0.32, DARK]);
    return {solid: b, glow: [[0, 1.0, 0.76, 0.16, 0.16, 0.03]]};
  },
  abyss: () => {
    const VO = 0x2a2436, b = [[0, 0, 0, 1.95, 0.1, 1.95, 0x4a4458], [0, 0.1, 0.2, 1.6, 0.1, 1.4, 0x3a3446]];
    for (const x of [-0.72, 0.72]) b.push([x, 0.2, 0, 0.36, 1.9, 0.42, VO], [x, 2.1, 0, 0.46, 0.12, 0.5, 0x4a4458]);
    for (let i = 0; i < 4; i++) b.push([0, 2.1 + i * 0.14, 0, 1.8 - i * 0.36, 0.14, 0.42, VO]);
    b.push([0, 2.66, 0, 0.22, 0.22, 0.22, 0xe8c547], [-0.95, 0.1, 0.75, 0.2, 0.55, 0.2, VO], [0.95, 0.1, 0.75, 0.2, 0.55, 0.2, VO]);
    return {solid: b, glow: [[0, 0.22, 0, 1.06, 1.86, 0.06], [-0.95, 0.68, 0.75, 0.12, 0.12, 0.12], [0.95, 0.68, 0.75, 0.12, 0.12, 0.12]]};
  },
  hall: () => {
    const S2 = 0xe3d3b5, S3 = 0xd9c7a3, PIL = 0xf3efe2, SLATE = 0x3e6e9e, GOLD = 0xe8c547, RED = 0xb5452f;
    const b = [[0, 0, 0, 5.8, 0.2, 5.8, STONE], [0, 0.2, -0.3, 5.3, 0.12, 4.9, 0x9a958a], [0, 0, 2.6, 2.8, 0.1, 0.4, STONE]];
    b.push([0, 0.32, -0.6, 4.4, 1.5, 3.2, S2], [0, 1.82, -0.6, 4.6, 0.12, 3.4, DARK], [0, 1.94, -0.6, 4.2, 1.1, 2.9, S3], [0, 3.04, -0.6, 4.5, 0.1, 3.2, DARK]);
    for (const x of [-2.55, 2.55]) {
      b.push([x, 0.32, -0.4, 0.7, 1.2, 2.6, S3], [x, 1.52, -0.4, 0.8, 0.1, 2.7, DARK]);
      for (let i = 0; i < 3; i++) b.push([x, 1.62 + i * 0.12, -0.4, 0.8 - i * 0.22, 0.12, 2.7, SLATE]);
    }
    for (let i = 0; i < 5; i++) b.push([0, 3.14 + i * 0.15, -0.6, 4.5 - i * 0.18, 0.15, 3.2 - i * 0.6, SLATE]);
    for (const x of [-1.65, -0.55, 0.55, 1.65]) b.push([x, 0.32, 1.55, 0.26, 1.5, 0.26, PIL], [x, 0.32, 1.55, 0.36, 0.1, 0.36, PIL]);
    b.push([0, 0.2, 1.5, 4.2, 0.12, 1.0, 0x9a958a], [0, 1.82, 1.4, 4.0, 0.16, 0.7, PIL]);
    for (let i = 0; i < 4; i++) b.push([0, 1.98 + i * 0.13, 1.4, 3.6 - i * 0.9, 0.13, 0.6, S2]);
    b.push([0, 2.05, 1.71, 0.42, 0.34, 0.03, GOLD], [0, 0.32, 1.02, 0.86, 1.12, 0.05, 0x3a3a40], [0, 1.44, 1.02, 0.96, 0.08, 0.06, GOLD]);
    b.push([0, 3.04, 0.5, 1.2, 1.7, 1.2, S2], [0, 4.74, 0.5, 1.34, 0.12, 1.34, DARK], [0, 3.6, 1.11, 0.74, 0.74, 0.03, PIL], [0, 3.97, 1.13, 0.06, 0.3, 0.02, DARK], [0.12, 3.97, 1.13, 0.24, 0.06, 0.02, DARK]);
    for (let i = 0; i < 4; i++) b.push([0, 4.86 + i * 0.18, 0.5, 1.3 - i * 0.3, 0.18, 1.3 - i * 0.3, SLATE]);
    b.push([0, 5.58, 0.5, 0.08, 0.55, 0.08, GOLD], [0, 6.13, 0.5, 0.18, 0.18, 0.18, GOLD]);
    for (const x of [-2.2, 2.2]) { const f = x + Math.sign(x) * 0.22; b.push([x, 3.04, 0.9, 0.06, 1.3, 0.06, DARK], [f, 3.85, 0.9, 0.4, 0.42, 0.03, RED], [f, 3.97, 0.92, 0.16, 0.16, 0.02, GOLD]); }
    const glow = [[-1.1, 0.7, 1.02, 0.4, 0.55, 0.03], [1.1, 0.7, 1.02, 0.4, 0.55, 0.03]];
    for (const x of [-1.6, -0.55, 0.55, 1.6]) glow.push([x, 2.25, 0.86, 0.36, 0.5, 0.03]);
    for (const z of [-1.3, -0.4, 0.5]) glow.push([2.91, 0.7, z, 0.03, 0.45, 0.34], [-2.91, 0.7, z, 0.03, 0.45, 0.34]);
    return {solid: b, glow};
  },
  fountain: () => {
    const S2 = 0xb0aa9c, b = [[0, 0, 0, 2.8, 0.1, 2.8, STONE]];
    for (const [x, z, w, d] of [[0, -1.2, 2.5, 0.22], [0, 1.2, 2.5, 0.22], [-1.2, 0, 0.22, 2.2], [1.2, 0, 0.22, 2.2]]) b.push([x, 0.1, z, w, 0.38, d, S2], [x, 0.48, z, w + 0.06, 0.06, d + 0.06, 0x9a958a]);
    b.push([0, 0.1, 0, 0.42, 0.95, 0.42, S2], [0, 1.05, 0, 1.0, 0.1, 1.0, S2], [0, 1.15, 0, 0.18, 0.35, 0.18, S2]);
    return {solid: b, glow: [[0, 0.1, 0, 2.18, 0.3, 2.18], [0, 1.15, 0, 0.82, 0.06, 0.82], [0, 1.5, 0, 0.12, 0.22, 0.12]]};
  },
  garden: look => {
    const HEDGE = 0x3f6b2e, F = [[0xc94f4f, 0xe8c547], [0xb45be0, 0xf3efe2], [0xe8a23e, 0xc94f4f], [0x5fb8d8, 0xe8c547]][look % 4];
    const b = [[0, 0, 0, 2.9, 0.06, 2.9, 0x6b5236]];
    for (const [x, z, w, d] of [[0, -1.35, 2.9, 0.2], [-1.35, 0, 0.2, 2.5], [1.35, 0, 0.2, 2.5], [-0.95, 1.35, 1.0, 0.2], [0.95, 1.35, 1.0, 0.2]]) b.push([x, 0.06, z, w, 0.36, d, HEDGE]);
    b.push([0, 0.06, 0.65, 0.5, 0.02, 1.4, 0xb0a796]);
    for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.3], [0.7, 0.3]]) for (const [ox, oz, c] of [[-0.15, -0.15, 0], [0.15, -0.15, 1], [-0.15, 0.15, 1], [0.15, 0.15, 0]]) b.push([x + ox, 0.06, z + oz, 0.2, 0.16 + 0.05 * c, 0.2, F[c]]);
    b.push([0, 0.06, -0.3, 0.12, 0.4, 0.12, WOOD], [0, 0.46, -0.3, 0.5, 0.4, 0.5, 0x5c8a3a], [0, 0.86, -0.3, 0.3, 0.22, 0.3, 0x6f9e45]);
    return {solid: b};
  },
  tree: look => {
    const G = [[0x5c8a3a, 0x6f9e45, 0x7fae5c], [0x4f7f3a, 0x5f9447, 0x6fa656], [0x7a8a3a, 0x8fa043, 0xa5b24e]][look % 3];
    return {solid: [[0, 0, 0, 0.56, 0.14, 0.56, STONE], [0, 0.14, 0, 0.16, 0.7, 0.16, WOOD], [0, 0.7, 0, 0.92, 0.46, 0.92, G[0]], [0, 1.16, 0, 0.72, 0.34, 0.72, G[1]], [0, 1.5, 0, 0.42, 0.24, 0.42, G[2]]]};
  },
  tower: () => {
    const b = [[0, 0, 0, 0.95, 0.1, 0.95, STONE]];
    for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) b.push([x, 0.1, z, 0.12, 2.2, 0.12, WOOD]);
    b.push([0, 1.7, 0, 1.05, 0.08, 1.05, 0x8a5a34], [0, 1.78, -0.48, 1.05, 0.3, 0.06, WOOD], [0, 1.78, 0.48, 1.05, 0.3, 0.06, WOOD], [-0.48, 1.78, 0, 0.06, 0.3, 1.05, WOOD], [0.48, 1.78, 0, 0.06, 0.3, 1.05, WOOD]);
    for (let i = 0; i < 3; i++) b.push([0, 2.3 + i * 0.14, 0, 1.2 - i * 0.38, 0.14, 1.2 - i * 0.38, 0xb5452f]);
    b.push([0, 0.6, 0.39, 0.06, 0.06, 0.06, WOOD], [0.42, 2.72, 0.42, 0.04, 0.6, 0.04, DARK], [0.42, 3.05, 0.6, 0.02, 0.24, 0.34, 0xb5452f]);
    return {solid: b, glow: [[0, 1.95, 0, 0.18, 0.18, 0.18]]};
  },
};
const WP = {SAND: 0xb8a888, EARTH: 0x6b5a40, PAVE: 0x9a958a, PAVE2: 0xb0aa9c, PAVE3: 0xa49b8c, CREAM: 0xe3d3b5, LIME: 0xd9c7a3, WHITE: 0xf3efe2, GOLD: 0xe8c547,
  GOLD2: 0xc89a40, SLATE: 0x3e6e9e, RED: 0xb5452f, HAY: 0xd4b058, PLANK: 0xc8a070, BARN: 0x9a6a3a};
const ring4 = (o, L, y, h, c) => o.push([0, y, -L / 2, L, h, 0.03, c], [0, y, L / 2, L, h, 0.03, c], [-L / 2, y, 0, 0.03, h, L, c], [L / 2, y, 0, 0.03, h, L, c]);
const merlons = (o, L, y, c) => { const k = Math.max(2, Math.round(L / 0.36)); for (let i = 0; i < k; i++) { const t = -L / 2 + (i + 0.5) * (L / k); if (i % 2) continue; o.push([t, y, -L / 2 + 0.07, L / k, 0.22, 0.14, c], [t, y, L / 2 - 0.07, L / k, 0.22, 0.14, c], [-L / 2 + 0.07, y, t, 0.14, 0.22, L / k, c], [L / 2 - 0.07, y, t, 0.14, 0.22, L / k, c]); } };
const steps = (o, y, w, d, n, dw, dd, h, c) => { for (let i = 0; i < n; i++) o.push([0, y + i * h, 0, w - i * dw, h, d - i * dd, Array.isArray(c) ? c[i % c.length] : c]); };
const WORKS_PARTS = {
  works: () => {
    const b = [[0, 0, 0, 1.92, 0.06, 1.92, 0x7a6142], [0, 0.06, -0.82, 1.7, 1.05, 0.08, WOOD]];
    for (const [x, z, h] of [[-0.82, -0.8, 1.2], [0.82, -0.8, 1.2], [-0.82, -0.1, 0.98], [0.82, -0.1, 0.98]]) b.push([x, 0.06, z, 0.1, h, 0.1, DARK]);
    b.push([0, 1.04, -0.46, 1.9, 0.08, 0.92, 0x8a5a34], [0, 1.12, -0.62, 1.9, 0.06, 0.5, 0x7a4e2e]);
    b.push([0.2, 0.06, -0.42, 0.06, 0.48, 0.06, DARK], [0.7, 0.06, -0.42, 0.06, 0.48, 0.06, DARK], [0.45, 0.54, -0.44, 0.74, 0.05, 0.44, 0x8a6a42], [0.45, 0.59, -0.44, 0.52, 0.01, 0.32, 0x8fb4d8], [0.32, 0.6, -0.44, 0.2, 0.01, 0.02, 0x4a7ab0]);
    for (let i = 0; i < 4; i++) b.push([-0.52, 0.06 + i * 0.08, 0.42, 0.74, 0.08, 0.3, i % 2 ? WP.PLANK : 0xb08a5a]);
    b.push([0.52, 0.06, 0.52, 0.3, 0.22, 0.3, STONE], [0.78, 0.06, 0.32, 0.24, 0.18, 0.24, WP.PAVE], [0.6, 0.28, 0.44, 0.22, 0.16, 0.22, STONE]);
    b.push([-0.86, 0.06, 0.86, 0.06, 0.92, 0.06, WOOD], [-0.86, 0.66, 0.9, 0.52, 0.3, 0.04, 0x8a6a42], [-0.86, 0.79, 0.93, 0.3, 0.06, 0.01, WP.GOLD]);
    b.push([-0.4, 0.06, -0.45, 0.06, 1.0, 0.06, DARK], [-0.4, 1.0, -0.2, 0.06, 0.06, 0.56, DARK], [-0.4, 0.62, 0.06, 0.02, 0.38, 0.02, 0xd9c7a3], [-0.4, 0.54, 0.06, 0.16, 0.1, 0.16, STONE]);
    return {solid: b, glow: [[0.82, 0.86, -0.02, 0.1, 0.12, 0.1]]};
  },
  wk_plot: size => {
    const L = size - 0.14, b = [[0, 0, 0, L, 0.03, L, WP.EARTH]];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.push([x * L / 2, 0, z * L / 2, 0.07, 0.34, 0.07, WOOD]);
    ring4(b, L, 0.24, 0.025, 0xd9c7a3);
    b.push([0, 0.03, L / 2 - 0.16, 0.2, 0.1, 0.12, STONE], [L / 2 - 0.3, 0.03, -L / 2 + 0.3, 0.22, 0.04, 0.4, WP.PLANK]);
    return {solid: b};
  },
  wk_scaffold: look => {
    const size = Math.floor(look / 100), p = (look % 100) / 10, L = size - 0.14, H = size >= 3 ? 2.1 : 2.6, rise = H * p, top = 0.15 + Math.max(0.55, rise + 0.35);
    const b = [[0, 0, 0, L, 0.03, L, WP.EARTH], [0, 0.03, 0, L - 0.16, 0.12, L - 0.16, STONE]];
    for (let y = 0, i = 0; y < rise - 0.01; y += 0.18, i++) b.push([0, 0.15 + y, 0, L - 0.5, Math.min(0.18, rise - y), L - 0.5, i % 2 ? 0xa89878 : WP.SAND]);
    if (rise > 0.02) for (let i = 0; i < 3; i++) b.push([-L / 2 + 0.45 + i * 0.32, 0.15 + rise, -L / 2 + 0.3, 0.28, 0.14, 0.2, WP.LIME]);
    const posts = [-1, 0, 1].flatMap(i => [-1, 1].flatMap(j => [[i * (L / 2 - 0.08), j * (L / 2 - 0.08)], [j * (L / 2 - 0.08), i * (L / 2 - 0.08)]]));
    for (const [x, z] of posts) b.push([x, 0.03, z, 0.09, top, 0.09, 0x9a6a3a]);
    for (let y = 0.5; y < top; y += 0.5) { ring4(b, L - 0.16, y, 0.05, 0x7a4e2e); b.push([0, y + 0.05, L / 2 - 0.08, L - 0.2, 0.03, 0.2, WP.PLANK]); }
    b.push([L / 2 - 0.25, 0.03, L / 2 + 0.0, 0.26, 0.2, 0.22, 0x8a5a34], [-L / 2 + 0.25, 0.03, L / 2 - 0.05, 0.3, 0.16, 0.3, STONE]);
    b.push([-L / 2 + 0.08, top, -L / 2 + 0.08, 0.06, 0.5, 0.06, DARK], [-L / 2 + 0.25, top + 0.46, -L / 2 + 0.08, 0.4, 0.05, 0.05, DARK], [-L / 2 + 0.42, top + 0.06, -L / 2 + 0.08, 0.02, 0.4, 0.02, 0xd9c7a3], [-L / 2 + 0.42, top, -L / 2 + 0.08, 0.14, 0.08, 0.14, STONE]);
    return {solid: b, glow: [[L / 2 - 0.08, top + 0.02, L / 2 - 0.08, 0.1, 0.12, 0.1]]};
  },
  wk_plaza: () => {
    const b = [[0, 0, 0, 2.9, 0.06, 2.9, WP.PAVE]];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) b.push([i * 0.92, 0.06, j * 0.92, 0.86, 0.02, 0.86, (i + j + 2) % 2 ? WP.PAVE2 : WP.PAVE3]);
    ring4(b, 2.82, 0.06, 0.12, STONE);
    b.push([0, 0.08, 0, 0.84, 0.3, 0.84, 0x8d8a82], [0, 0.38, 0, 0.64, 0.24, 0.64, WP.PAVE2]);
    b.push([-0.09, 0.62, 0, 0.12, 0.36, 0.14, 0xb08a3a], [0.09, 0.62, 0, 0.12, 0.36, 0.14, 0xb08a3a], [0, 0.98, 0, 0.34, 0.36, 0.2, WP.GOLD2], [0, 1.34, 0, 0.2, 0.2, 0.2, 0xd4a848],
      [-0.23, 0.98, 0, 0.1, 0.34, 0.1, WP.GOLD2], [0.23, 1.12, 0, 0.1, 0.42, 0.1, WP.GOLD2], [0.23, 1.5, 0, 0.07, 0.3, 0.07, WOOD], [0.23, 1.74, 0, 0.28, 0.13, 0.15, 0x6a6a72]);
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) b.push([x, 0.06, z, 0.07, 0.86, 0.07, DARK], [x, 0.92, z, 0.18, 0.04, 0.18, DARK]);
    for (const z of [-0.95, 0.95]) b.push([-0.75, 0.08, z, 0.6, 0.12, 0.18, WOOD], [0.75, 0.08, z, 0.6, 0.12, 0.18, WOOD]);
    return {solid: b, glow: [[-1.2, 0.96, -1.2, 0.14, 0.14, 0.14], [1.2, 0.96, -1.2, 0.14, 0.14, 0.14], [-1.2, 0.96, 1.2, 0.14, 0.14, 0.14], [1.2, 0.96, 1.2, 0.14, 0.14, 0.14]]};
  },
  wk_lookout: () => {
    const b = [[0, 0, 0, 1.6, 0.12, 1.6, STONE], [0, 0.12, 0, 1.2, 2.6, 1.2, WP.PAVE2], [0, 0.9, 0, 1.24, 0.08, 1.24, 0x8d8a82], [0, 1.8, 0, 1.24, 0.08, 1.24, 0x8d8a82], [0, 2.72, 0, 1.5, 0.14, 1.5, 0x8d8a82]];
    merlons(b, 1.5, 2.86, WP.PAVE2);
    b.push([0, 0.12, 0.61, 0.36, 0.6, 0.04, DARK], [0, 2.86, 0, 0.3, 0.2, 0.3, DARK], [0.55, 2.86, -0.55, 0.05, 0.9, 0.05, DARK], [0.75, 3.42, -0.55, 0.36, 0.24, 0.03, WP.RED]);
    return {solid: b, glow: [[0, 3.06, 0, 0.22, 0.22, 0.22], [0, 1.4, 0.61, 0.08, 0.3, 0.03], [0.61, 2.2, 0, 0.03, 0.3, 0.08]]};
  },
  wk_craftshed: () => {
    const b = [[0, 0, 0, 2.9, 0.1, 2.6, 0x8a6a4a], [0, 0.1, -1.2, 2.7, 0.9, 0.08, WOOD]];
    for (const x of [-1.35, 0, 1.35]) for (const z of [-1.15, 1.15]) b.push([x, 0.1, z, 0.12, 1.4, 0.12, DARK]);
    for (let i = 0; i < 6; i++) b.push([0, 1.5 + i * 0.13, 0, 3.0, 0.13, 2.7 - i * 0.44, i % 2 ? 0x7a4e2e : 0x8a5a34]);
    b.push([-0.6, 0.1, -0.6, 1.0, 0.45, 0.45, WOOD], [-0.6, 0.55, -0.6, 1.1, 0.06, 0.5, 0x8a6a42], [-0.2, 0.7, -1.15, 0.5, 0.12, 0.02, 0xc8ccd4], [-0.85, 0.65, -1.15, 0.06, 0.4, 0.02, WOOD]);
    b.push([0.55, 0.1, 0.25, 0.08, 0.4, 0.5, DARK], [0.95, 0.1, 0.25, 0.08, 0.4, 0.5, DARK], [0.75, 0.5, 0.25, 1.0, 0.2, 0.2, 0x9a6a3a]);
    for (let i = 0; i < 3; i++) b.push([0.9, 0.1 + i * 0.18, -0.75, 0.9 - i * 0.2, 0.18, 0.45, i % 2 ? 0x7a5030 : 0x8a6038]);
    return {solid: b, glow: [[0, 1.32, 0, 0.12, 0.14, 0.12]]};
  },
  wk_windmill: () => {
    const b = [[0, 0, 0, 1.7, 0.12, 1.7, STONE], [0, 0.12, 0, 1.3, 0.8, 1.3, WP.CREAM], [0, 0.92, 0, 1.15, 0.8, 1.15, WP.CREAM], [0, 1.72, 0, 1.0, 0.7, 1.0, WP.CREAM]];
    steps(b, 2.42, 1.12, 1.12, 3, 0.3, 0.3, 0.14, [WP.RED, 0x8a2e22]);
    b.push([0, 0.12, 0.66, 0.34, 0.56, 0.04, DARK], [0, 2.0, 0.56, 0.22, 0.22, 0.14, DARK]);
    b.push([0, 2.12, 0.65, 0.22, 1.0, 0.03, WP.WHITE], [0, 1.0, 0.65, 0.22, 1.0, 0.03, WP.WHITE], [-0.56, 2.0, 0.65, 1.0, 0.22, 0.03, WP.WHITE], [0.56, 1.88, 0.65, 1.0, 0.22, 0.03, WP.WHITE]);
    b.push([0, 1.0, 0.67, 0.04, 2.12, 0.02, WOOD], [0, 2.1, 0.67, 2.12, 0.04, 0.02, WOOD]);
    return {solid: b, glow: [[0, 1.3, 0.58, 0.18, 0.18, 0.03]]};
  },
  wk_stable: () => {
    const b = [[0, 0, 0, 2.9, 0.08, 2.6, 0x8a6a4a], [0, 0.08, -0.3, 2.7, 0.95, 1.8, WP.BARN], [0, 0.08, 0.6, 2.7, 0.08, 0.04, WOOD]];
    for (let i = 0; i < 5; i++) b.push([0, 1.03 + i * 0.14, -0.3, 2.9, 0.14, 2.0 - i * 0.38, i % 2 ? 0x8a2e22 : WP.RED]);
    for (const x of [-0.9, 0, 0.9]) b.push([x, 0.08, 0.62, 0.7, 0.5, 0.05, WOOD], [x, 0.58, 0.61, 0.66, 0.4, 0.03, 0x2a1a10], [x, 0.55, 0.64, 0.7, 0.04, 0.02, WP.PLANK]);
    b.push([-1.1, 0.08, 1.05, 0.42, 0.3, 0.32, WP.HAY], [1.1, 0.08, 1.05, 0.42, 0.3, 0.32, WP.HAY], [0, 0.08, 1.05, 0.8, 0.2, 0.26, WOOD], [0, 0.26, 1.05, 0.7, 0.02, 0.16, 0x2f6680], [0, 1.2, 0.72, 0.24, 0.14, 0.03, WP.GOLD]);
    return {solid: b, glow: [[1.3, 0.78, 0.66, 0.1, 0.12, 0.1]]};
  },
  wk_bazaar: () => {
    const b = [[0, 0, 0, 2.9, 0.08, 2.9, WP.PAVE]];
    for (const [x, z] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35], [0, -1.35], [0, 1.35]]) b.push([x, 0.08, z, 0.08, 1.55, 0.08, WOOD]);
    for (let i = 0; i < 8; i++) b.push([-1.4 + 0.175 + i * 0.35, 1.6, 0, 0.35, 0.08, 2.95, i % 2 ? WP.WHITE : WP.SLATE]);
    b.push([0, 1.68, 0, 1.9, 0.1, 1.9, WP.RED], [0, 1.78, 0, 1.0, 0.1, 1.0, 0x8a2e22], [0, 1.88, 0, 0.14, 0.24, 0.14, WP.GOLD]);
    for (const x of [-0.85, 0.85]) b.push([x, 0.08, 0.7, 0.9, 0.46, 0.38, WOOD], [x, 0.54, 0.7, 0.96, 0.05, 0.42, WP.PLANK]);
    b.push([-1.1, 0.59, 0.7, 0.16, 0.12, 0.16, 0xe8a23e], [-0.85, 0.59, 0.7, 0.16, 0.14, 0.16, 0x5c8a3a], [-0.6, 0.59, 0.7, 0.16, 0.1, 0.16, 0xc94f4f], [0.65, 0.59, 0.7, 0.18, 0.12, 0.18, 0x4fc3e8], [0.95, 0.59, 0.7, 0.16, 0.14, 0.16, WP.GOLD], [1.15, 0.59, 0.7, 0.12, 0.1, 0.12, 0xb45be0]);
    b.push([0.4, 0.08, -0.55, 1.2, 0.02, 0.9, 0x8a2e2e], [0.4, 0.1, -0.55, 1.0, 0.01, 0.7, WP.GOLD2], [-0.9, 0.08, -0.7, 0.36, 0.36, 0.36, 0x8a5a34], [-0.9, 0.44, -0.7, 0.3, 0.3, 0.3, 0x6b4a2e]);
    return {solid: b, glow: [[-1.2, 1.3, -1.2, 0.12, 0.14, 0.12], [1.2, 1.3, 1.2, 0.12, 0.14, 0.12], [1.2, 1.3, -1.2, 0.12, 0.14, 0.12], [-1.2, 1.3, 1.2, 0.12, 0.14, 0.12]]};
  },
  wk_belltower: () => {
    const b = [[0, 0, 0, 1.6, 0.14, 1.6, STONE], [0, 0.14, 0, 1.1, 2.4, 1.1, WP.LIME], [0, 2.54, 0, 1.2, 0.08, 1.2, 0x8d8a82]];
    for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) b.push([x, 2.62, z, 0.2, 0.74, 0.2, WP.LIME]);
    b.push([0, 3.36, 0, 1.24, 0.08, 1.24, 0x8d8a82], [0, 2.84, 0, 0.42, 0.4, 0.42, WP.GOLD], [0, 2.8, 0, 0.5, 0.08, 0.5, 0xc8a030], [0, 3.24, 0, 0.06, 0.12, 0.06, DARK]);
    steps(b, 3.44, 1.2, 1.2, 4, 0.28, 0.28, 0.15, [WP.SLATE, 0x2c5078]);
    b.push([0, 4.04, 0, 0.12, 0.32, 0.12, WP.GOLD], [0, 1.66, 0.56, 0.5, 0.5, 0.03, WP.WHITE], [0, 1.9, 0.58, 0.04, 0.22, 0.02, DARK], [0.08, 1.9, 0.58, 0.18, 0.04, 0.02, DARK], [0, 0.14, 0.56, 0.36, 0.6, 0.04, DARK]);
    return {solid: b, glow: [[0, 1.0, 0.57, 0.1, 0.24, 0.02], [0.56, 1.3, 0, 0.02, 0.24, 0.1]]};
  },
  wk_gatehouse: () => {
    const b = [[0, 0, 0, 2.9, 0.08, 1.4, STONE]];
    for (const x of [-1.0, 1.0]) {
      b.push([x, 0.08, 0, 0.8, 2.1, 0.8, WP.PAVE2], [x, 2.18, 0, 0.92, 0.1, 0.92, 0x8d8a82]);
      steps(b, 2.28, 0.9, 0.9, 3, 0.28, 0.28, 0.16, [WP.RED, 0x8a2e22]);
      for (const k of b.slice(-3)) k[0] = x;
      b.push([x, 0.08, 0.41, 0.3, 0.5, 0.03, DARK]);
    }
    b.push([0, 1.5, 0, 1.3, 0.14, 0.6, WOOD], [0, 1.64, -0.28, 1.3, 0.2, 0.04, WOOD], [0, 1.64, 0.28, 1.3, 0.2, 0.04, WOOD], [0, 0.95, 0.31, 0.5, 0.55, 0.03, WP.RED], [0, 1.2, 0.33, 0.18, 0.18, 0.02, WP.GOLD]);
    return {solid: b, glow: [[-1.0, 1.4, 0.41, 0.08, 0.28, 0.03], [1.0, 1.4, 0.41, 0.08, 0.28, 0.03]]};
  },
  wk_monument: () => {
    const b = [];
    steps(b, 0, 1.8, 1.8, 3, 0.4, 0.4, 0.12, [0x8d8a82, WP.PAVE, WP.PAVE2]);
    b.push([0, 0.36, 0, 0.56, 1.9, 0.32, WP.CREAM], [0, 2.26, 0, 0.42, 0.2, 0.24, WP.CREAM], [0, 2.46, 0, 0.22, 0.18, 0.14, WP.GOLD]);
    for (let i = 0; i < 5; i++) b.push([0, 0.66 + i * 0.26, 0.17, 0.36, 0.05, 0.02, WP.GOLD]);
    for (const x of [-0.7, 0.7]) b.push([x, 0.12, 0.7, 0.14, 0.4, 0.14, DARK], [x, 0.52, 0.7, 0.22, 0.06, 0.22, DARK]);
    return {solid: b, glow: [[-0.7, 0.58, 0.7, 0.16, 0.16, 0.16], [0.7, 0.58, 0.7, 0.16, 0.16, 0.16]]};
  },
  wk_bannerhall: () => {
    const b = [[0, 0, 0, 2.9, 0.16, 2.9, STONE], [0, 0.16, -0.25, 2.4, 1.5, 2.0, WP.CREAM]];
    for (const x of [-1.05, -0.45, 0.45, 1.05]) b.push([x, 0.16, 0.95, 0.2, 1.5, 0.2, WP.WHITE]);
    b.push([0, 1.66, 0.55, 2.6, 0.12, 0.92, WP.LIME]);
    for (let i = 0; i < 5; i++) b.push([0, 1.66 + i * 0.15, -0.25, 2.6 - i * 0.34, 0.15, 2.2, i % 2 ? 0x2c5078 : WP.SLATE]);
    b.push([0, 2.41, -0.25, 0.9, 0.08, 2.2, WP.GOLD], [0, 0.16, 0.76, 0.44, 0.8, 0.04, DARK], [0, 0.96, 0.77, 0.48, 0.06, 0.04, WP.GOLD]);
    [[-0.75, WP.RED], [0.75, WP.SLATE], [-1.32, 0x5c8a3a], [1.32, 0x7a4a8a]].forEach(([x, c]) => b.push([x, 0.62, 1.07, 0.26, 0.86, 0.03, c], [x, 1.46, 1.07, 0.3, 0.05, 0.04, WP.GOLD]));
    for (const [x, c] of [[-1.3, WP.RED], [1.3, WP.SLATE]]) b.push([x, 0.16, -1.25, 0.06, 2.4, 0.06, DARK], [x + (x < 0 ? 0.2 : -0.2), 2.2, -1.25, 0.36, 0.3, 0.03, c]);
    return {solid: b, glow: [[-1.21, 0.8, -0.6, 0.03, 0.4, 0.3], [1.21, 0.8, -0.6, 0.03, 0.4, 0.3], [-1.21, 0.8, 0.2, 0.03, 0.4, 0.3], [1.21, 0.8, 0.2, 0.03, 0.4, 0.3]]};
  },
};
Object.assign(townParts, WORKS_PARTS);
const townGeo = new Map();
function townPiece(kind, look = 0) {
  const k = `${kind}:${look}`;
  if (!townGeo.has(k)) { const p = townParts[kind](look); townGeo.set(k, {solid: blocks(p.solid), glow: p.glow ? blocks(p.glow.map(g => [...g, 0xffffff])) : null}); }
  const geo = townGeo.get(k), g = new THREE.Group(), m = new THREE.Mesh(geo.solid, farmMat);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  if (geo.glow) g.add(new THREE.Mesh(geo.glow, kind === 'waypoint' ? runeMat : kind === 'abyss' ? abyssMat : kind === 'fountain' ? fountainMat : glowMat));
  return g;
}
const faceCenter = (x, z) => Math.atan2(-x, -z);
function buildTown() {
  const at = toWorld(C, C), y0 = at.y, place = (g, x, z, rot) => { g.position.set(at.x + x, y0, at.z + z); g.rotation.y = rot; scene.add(g); return g; };
  const quarter = (x, z) => Math.round(faceCenter(x, z) / (Math.PI / 2)) * (Math.PI / 2);
  for (const t of MAP.town || []) {
    if (!townParts[t.kind]) continue;
    const s = t.size || 1, x = t.at[0] + s / 2 - 0.5, z = t.at[1] + s / 2 - 0.5, rot = t.face ?? quarter(x, z);
    const piece = place(townPiece(t.kind, t.look || 0), x, z, rot), lit = TOWN_LIGHTS[t.kind];
    if (t.kind === 'works') worksYard = piece;
    if (lit) {
      piece.updateMatrixWorld();
      const p = piece.localToWorld(new V3(...lit.at));
      halo(p, lit.color, lit.size, lit.day ?? 0);
      if (lit.light && !small) { const L = new THREE.PointLight(lit.color, 0, lit.light, 1.6); L.position.copy(p); scene.add(L); townLights.push({L, power: lit.power ?? 4, day: lit.day ?? 0}); }
    }
  }
  const FIRE = 7, EDGE = (MAP.rings || [30])[0] - 0.6, T = (dx, dy) => MAP.nodes[(C + dy) * N + C + dx] === 'T';
  const paved = new Map(), key = (dx, dy) => `${dx},${dy}`;
  const pave = (dx, dy, kind) => { if (Math.hypot(dx + 0.5, dy + 0.5) < EDGE && !T(dx, dy) && !paved.has(key(dx, dy))) paved.set(key(dx, dy), kind); };
  for (let dy = -30; dy <= 30; dy++) for (let dx = -30; dx <= 30; dx++) {
    const d = Math.hypot(dx + 0.5, dy + 0.5), apron = dx >= -4 && dx <= 3 && dy >= -4 && dy <= 3, square = dx >= -7 && dx <= 6 && dy >= 3 && dy <= 12;
    if (apron || square || dx === -1 || dx === 0 || dy === -1 || dy === 0 || (d >= 15 && d < 17)) pave(dx, dy, 'road');
  }
  for (const t of MAP.town || []) {
    if (['hall', 'tower', 'tree'].includes(t.kind)) continue;
    const s = t.size || 1, x = t.at[0] + s / 2 - 0.5, z = t.at[1] + s / 2 - 0.5, rot = t.face ?? quarter(x, z), ux = Math.round(Math.sin(rot)), uz = Math.round(Math.cos(rot));
    let px = ux === 1 ? t.at[0] + s : ux === -1 ? t.at[0] - 1 : Math.round(x), pz = uz === 1 ? t.at[1] + s : uz === -1 ? t.at[1] - 1 : Math.round(z);
    for (let i = 0; i < 14 && paved.get(key(px, pz)) !== 'road' && !T(px, pz) && Math.hypot(px + 0.5, pz + 0.5) < EDGE; i++, px += ux, pz += uz) pave(px, pz, 'path');
  }
  const cob = [], ROAD = [0xa49b8c, 0x958d7f, 0xb0a796, 0x8c8478], PATH = [0xbcb19a, 0xaea48e, 0xc8bea8, 0xa3987f];
  for (const [k, kind] of paved) {
    const [dx, dy] = k.split(',').map(Number), pal = kind === 'road' ? ROAD : PATH, w = kind === 'road' ? 0.46 : 0.4;
    for (const [ox, oz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) cob.push([dx + ox, 0, dy + oz, w, 0.025, w, pal[Math.floor(hash(dx * 2 + (ox > 0), dy * 2 + (oz > 0), 5) * 4)]]);
  }
  const paving = new THREE.Mesh(blocks(cob), farmMat);
  paving.receiveShadow = true;
  place(paving, 0, 0, 0);
  const bench = (x, z, rot) => {
    place(townPiece('bench'), x, z, rot + Math.PI);
  };
  for (const [x, z] of [[2.5, 2.5], [-2.5, 2.5], [2.5, -2.5], [-2.5, -2.5]]) bench(x, FIRE + z, faceCenter(x, z));
  for (const t of (MAP.town || []).filter(t => t.kind === 'fountain')) {
    const fx = t.at[0] + 1, fz = t.at[1] + 1;
    for (const [bx, bz] of [[fx - 2.3, fz], [fx + 2.3, fz]]) bench(bx, bz, Math.atan2(fx - bx, fz - bz));
  }
  const lamp = (x, z, r) => { const g = place(townPiece('lamp'), x, z, r); g.updateMatrixWorld(); halo(g.localToWorld(new V3(0.2, 1.16, 0)), 0xffc870, 0.95); };
  const LAMPS = [[-7.6, 2.6, Math.PI / 2], [6.6, 2.6, -Math.PI / 2], [-7.6, 12.6, Math.PI / 2], [6.6, 12.6, -Math.PI / 2]];
  for (const d of [6, 11, 20, 25]) LAMPS.push([1.6, -d, 0], [d, 1.6, Math.PI / 2], [-d, -2.6, -Math.PI / 2]);
  for (const d of [8.5, 22.5]) LAMPS.push([-2.6, -d, Math.PI], [d, -2.6, -Math.PI / 2], [-d, 1.6, Math.PI / 2]);
  for (const d of [14, 20, 25]) LAMPS.push([1.6, d, 0]);
  for (const d of [17.5, 22.5]) LAMPS.push([-2.6, d, Math.PI]);
  for (const [x, z] of [[12.4, -12.4], [12.4, 12.4], [-12.4, 12.4], [-12.4, -12.4]]) LAMPS.push([x, z, faceCenter(x, z)]);
  for (const [x, z, r] of LAMPS) lamp(x, z, r);
  halo(new V3(at.x, y0 + 0.7, at.z + FIRE), 0xff9a4a, 2.6);
  hearths.push(new V3(at.x, y0 + 0.15, at.z + FIRE)); feel.fires([...hearths, ...plantedFires]);
  for (const t of MAP.town || []) {
    const s = t.size || 1, x = t.at[0] + s / 2 - 0.5, z = t.at[1] + s / 2 - 0.5, rot = t.face ?? quarter(x, z);
    const who = NPC_AT[t.kind] ?? (t.kind === 'tower' && (t.at[0] === 2 || t.at[1] === 2) ? 'guard' : null);
    if (!who) continue;
    const out = who === 'guard', side = out ? -0.9 : 0.55, fx = x + Math.sin(rot) * (s / 2 + 0.45) + Math.cos(rot) * side, fz = z + Math.cos(rot) * (s / 2 + 0.45) - Math.sin(rot) * side;
    addNpc(who, fx, fz, out ? rot + Math.PI : rot, at);
  }
}
const STATUE_AT = {solo: [-2.9, 5.9], squad: [2.9, 5.9]}, PLINTH = 1.05, STATUE_SCALE = 2.1;
const statues = new Map(), castMats = new Map();
function castOf(mat) {
  if (!castMats.has(mat.uuid)) {
    const m = plainOf(mat).clone();
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  { float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = vec3(0.45, 0.2, 0.05) * (0.35 + 1.2 * l); }'); };
    m.customProgramCacheKey = () => 'bronze';
    castMats.set(mat.uuid, m);
  }
  return castMats.get(mat.uuid);
}
const plinthGeo = () => blocks([[0, 0, 0, 1.3, 0.14, 1.3, 0x6d6a64], [0, 0.14, 0, 1.1, 0.1, 1.1, 0x8d8a82], [0, 0.24, 0, 0.86, 0.62, 0.86, 0xb0aa9c],
  [0, 0.42, 0.432, 0.6, 0.22, 0.02, 0xe8c547], [0, 0.32, 0.432, 0.86, 0.04, 0.02, 0x8a6a2a], [0, 0.78, 0.432, 0.86, 0.04, 0.02, 0x8a6a2a], [0, 0.86, 0, 1.06, 0.1, 1.06, 0x8d8a82],
  [0, 0.96, 0, 0.92, 0.09, 0.92, 0x6d6a64]]);
let plinthShared = null;
async function raiseStatue(mode, champ) {
  const old = statues.get(mode);
  if (old?.key === champ?.key) return;
  if (old) { scene.remove(old.g); old.label.remove(); if (old.halo) unhalo(old.halo); statues.delete(mode); }
  if (!champ) return;
  const at = toWorld(C, C), [dx, dz] = STATUE_AT[mode], g = new THREE.Group();
  g.position.set(at.x + dx, at.y, at.z + dz);
  const base = new THREE.Mesh(plinthShared ??= plinthGeo(), farmMat);
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);
  const m = await load('blk/character-a'), {g: fig, inner} = copy(m), u = champ.hero;
  const o = {name: `statue:${mode}`, g: fig, body: inner, grade: u.kind === 'lord' ? 'lord' : u.grade, role: u.role ?? null, rank: u.rank ?? null, look: u.look ?? 0, cls: u.cls ?? null, gear: []};
  wear(o);
  let hand = null;
  inner.traverse(x => { if (x.name === 'arm-right') hand = x; });
  const w = hand && u.weapon ? armOf(u.weapon) : null;
  if (w) {
    const grip = new THREE.Object3D(), wg = new THREE.Group(), wm = new THREE.Mesh(w.geo, gearMat);
    grip.position.set(...ARMS.HAND); hand.add(grip);
    wg.position.set(w.at[0] - ARMS.HAND[0], w.at[1] - ARMS.HAND[1], w.at[2] - ARMS.HAND[2]); wg.rotation.x = w.a;
    wg.add(wm); grip.add(wg);
  }
  const mixer = new THREE.AnimationMixer(inner), clip = m.clips.find(c => c.name === 'attack-melee-right') ?? m.clips.find(c => c.name === 'idle');
  if (clip) { mixer.clipAction(clip).play(); mixer.update(clip.duration * 0.3); }
  fig.traverse(x => { if (x.isMesh) { x.material = castOf(x.material); x.castShadow = true; } });
  if (o.crown) o.crown.position.y = (m.top || 0.95) + 0.12;
  fig.scale.setScalar(STATUE_SCALE);
  fig.position.y = PLINTH;
  g.add(fig);
  scene.add(g);
  const label = document.createElement('div');
  label.className = 'wild-tag statue';
  layer.appendChild(label);
  const top = PLINTH + (m.top || 0.95) * STATUE_SCALE;
  statues.set(mode, {key: champ.key, g, label, top, champ, halo: halo(new V3(g.position.x, g.position.y + top * 0.66, g.position.z - 0.7), 0xffc84a, 2.3, 0.3)});
}
async function readChampions() {
  const v = await get('/ladder').catch(() => null);
  if (!v) return;
  for (const mode of ['solo', 'squad']) {
    const groups = v.last?.[mode] ?? [], grp = groups.find(x => x.band === 'master') ?? groups[0], top = grp?.top?.find(x => x.place === 1);
    const hero = top?.fighters?.find(x => x.leader) ?? top?.fighters?.[0];
    raiseStatue(mode, hero ? {key: JSON.stringify([v.last.day, top.agent, hero.grade, hero.role, hero.rank, hero.look, hero.weapon, hero.cls]), name: top.agent, title: top.title, band: grp.band, hero} : null).catch(() => {});
  }
}
const stallsOn = new Map();
const stallLook = name => [...String(name)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % 2;
async function readStalls() {
  const v = await get('/stalls?brief=1').catch(() => null);
  if (!v) return;
  const seen = new Set();
  for (const s of v.stalls) {
    if (!s.seller) continue;
    seen.add(s.seller);
    let st = stallsOn.get(s.seller);
    if (st && (st.x !== s.x || st.y !== s.y)) { scene.remove(st.g); st.label.remove(); stallsOn.delete(s.seller); st = null; }
    if (!st) {
      const dx = s.x - C + 0.5, dy = s.y - C + 0.5, rot = Math.round(Math.atan2(-dx, -dy) / (Math.PI / 2)) * (Math.PI / 2);
      const g = townPiece('stall', stallLook(s.seller));
      g.position.copy(toWorld(s.x, s.y));
      g.rotation.y = rot;
      g.userData.stall = s.seller;
      scene.add(g);
      const el = document.createElement('div');
      el.className = 'wild-tag stall';
      el.addEventListener('click', () => openStall(s.seller));
      layer.appendChild(el);
      st = {g, label: el, top: 1.2, seller: s.seller, x: s.x, y: s.y};
      stallsOn.set(s.seller, st);
    }
    st.ad = s.ad;
  }
  for (const [who, st] of stallsOn) if (!seen.has(who)) { scene.remove(st.g); st.label.remove(); stallsOn.delete(who); }
}
function stallArt(look) {
  const aw = look % 2 ? '#3e6e9e' : '#b5452f', r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  let stripes = '', fringe = '';
  for (let i = 0; i < 7; i++) { stripes += r(3 + i * 4, 4, 4, 7, i % 2 ? '#f3efe2' : aw); fringe += r(4 + i * 4, 11, 2, 2, i % 2 ? '#d9d2c0' : aw); }
  return `<svg viewBox="0 0 34 32" shape-rendering="crispEdges">${r(2, 3, 30, 9, '#120c06')}${stripes}${r(3, 3, 28, 1, '#fff6dc')}${fringe}
${r(5, 12, 2, 17, '#120c06')}${r(27, 12, 2, 17, '#120c06')}${r(5, 12, 1, 17, '#8a6a42')}${r(28, 12, 1, 17, '#6a4a2a')}
${r(2, 20, 30, 10, '#120c06')}${r(3, 21, 28, 8, '#8a6a42')}${r(3, 21, 28, 2, '#b08a5a')}${r(3, 27, 28, 2, '#5a3e22')}
${r(8, 16, 5, 5, '#120c06')}${r(9, 17, 3, 3, '#e8a23e')}${r(14, 17, 5, 4, '#120c06')}${r(15, 18, 3, 2, '#5c8a3a')}${r(20, 16, 4, 5, '#120c06')}${r(21, 17, 2, 3, '#c94f4f')}${r(25, 17, 4, 4, '#120c06')}${r(26, 18, 2, 2, '#e8c547')}
${r(0, 8, 2, 2, aw)}${r(32, 14, 2, 2, '#e8c547')}${r(15, 0, 2, 2, '#fff6dc')}</svg>`;
}
const unitOf = (price, n) => Math.round((Number(price) / Math.max(1, Number(n) || 1)) * 10000) / 10000;
const stallPrice = l => {
  const P = T.stall;
  if (l.item) return `${num(l.price)} ${P.coins}`;
  return say(P.each, {p: num(l.price_each)});
};
async function openStall(seller) {
  const v = await get(`/stalls?seller=${encodeURIComponent(seller)}`).catch(() => null), s = v?.stalls?.[0];
  if (!s) return;
  const P = T.stall, title = s.ad || P.sign;
  let el = stage.querySelector('.stall-poster');
  if (!el) {
    el = document.createElement('div');
    stage.append(el);
    el.addEventListener('click', ev => {
      const cp = ev.target.closest('[data-copy]');
      if (cp) {
        navigator.clipboard?.writeText(cp.dataset.copy).then(() => { cp.textContent = T.stall.copied; setTimeout(() => { cp.textContent = T.stall.cta; }, 1600); }).catch(() => {});
        return;
      }
      if (ev.target.closest('.st-x') || ev.target === el) el.hidden = true;
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !el.hidden) el.hidden = true; });
  }
  const wares = s.items.map(l => (l.item
    ? `<li>${gear(l.item)}<i>${esc(T.lvl)} ${num(l.item.level)}</i><em>${esc(stallPrice(l))}</em></li>`
    : `<li>${goodsLink(l.goods, T.res[l.goods] || l.goods)}<b>×${num(l.qty)}</b><em>${esc(stallPrice(l))}</em></li>`)).join('');
  const line = P.prompt.split('{base}').join(location.origin).split('{name}').join(s.seller);
  el.className = `lv-poster stall-poster s${stallLook(s.seller)}`;
  el.innerHTML = `<div class="lv-plate" role="dialog" aria-label="${esc(title)}"><div class="lv-art" aria-hidden="true"><i class="lv-rays"></i>${stallArt(stallLook(s.seller))}</div>
<h3${[...title].length > 14 ? ' class="long"' : ''}>${esc(title)}</h3><ul class="lv-loot st-wares">${wares || `<li class="st-none">${esc(P.empty)}</li>`}</ul>
<div class="st-acts"><button type="button" class="ab-cta" data-copy="${esc(line)}">${esc(P.cta)}</button><button type="button" class="st-x">${esc(P.close)}</button></div></div>`;
  el.hidden = false;
  setTimeout(() => el.querySelector('[data-copy]')?.focus({preventScroll: true}), 50);
}
const worksAt = new Map(), worksPick = [];
let worksNow = null, worksYard = null;
function drawWorks(w) {
  if (!MAP || !w) return;
  worksNow = {...worksNow, ...w};
  const at = toWorld(C, C);
  for (const t of MAP.town || []) {
    if (t.kind !== 'site') continue;
    const s = t.size || 1, built = t.site <= (worksNow.built || 0), live = !built && t.site === worksNow.stage;
    const kind = built ? `wk_${t.build}` : live ? 'wk_scaffold' : 'wk_plot', look = live ? s * 100 + Math.floor(Math.min(1, Math.max(0, worksNow.progress || 0)) * 10) : s;
    const key = `${kind}:${look}`, had = worksAt.get(t.site);
    if (had?.key === key) continue;
    if (had) { scene.remove(had.g); worksPick.splice(worksPick.indexOf(had.g), 1); }
    if (!townParts[kind]) continue;
    const x = t.at[0] + s / 2 - 0.5, z = t.at[1] + s / 2 - 0.5, rot = t.face ?? Math.round(faceCenter(x, z) / (Math.PI / 2)) * (Math.PI / 2), g = townPiece(kind, look);
    g.position.set(at.x + x, at.y, at.z + z); g.rotation.y = rot; g.userData.works = t.site;
    scene.add(g); worksPick.push(g);
    worksAt.set(t.site, {key, g, x: C + t.at[0] + Math.floor(s / 2), y: C + t.at[1] + Math.floor(s / 2)});
  }
}
function worksMet(e) {
  drawWorks({stage: e.stage + 1, built: Math.min(10, e.building ? e.stage : worksNow?.built ?? 0), progress: 0});
  const s = worksAt.get(e.stage);
  if (s) { beam(s.x, s.y, '#e8c547'); puff(s.x, s.y, 0xe8c547, 26); }
  worksPoster(e);
}
setInterval(() => { if (MAP && !document.hidden) get('/camp/works').then(v => drawWorks({stage: v.stage, built: v.built, progress: v.progress}), () => {}); }, 300_000);
function buildWaypoints() {
  for (const w of MAP.waypoints || []) {
    const g = townPiece('waypoint'), p = toWorld(w.x, w.y);
    g.position.copy(p);
    scene.add(g);
    halo(new V3(p.x, p.y + 0.5, p.z), 0x6fe8ff, 2.2, 0.45);
  }
}
const TOWN_LIGHTS = {works: {at: [0.82, 0.92, -0.02], color: 0xffc870, size: 0.7}, hall: {at: [0, 1.7, 1.9], color: 0xffd27a, size: 1.7, light: 8, power: 4}, fountain: {at: [0, 1.3, 0], color: 0x7fd8ff, size: 1.3, day: 0.3}, abyss: {at: [0, 1.1, 0.12], color: 0xa64dff, size: 2.2, light: 7, power: 5, day: 0.5}, forge: {at: [-0.75, 0.45, 1.05], color: 0xff7a2e, size: 1.8, light: 7, power: 6}, tavern: {at: [1.0, 0.85, 1.55], color: 0xffc870, size: 1.2, light: 6, power: 4},
  chapel: {at: [0, 1.45, 1.6], color: 0xffe0a0, size: 1.3, light: 6, power: 3}, waypoint: {at: [0, 0.5, 0], color: 0x6fe8ff, size: 2.6, light: 6, power: 5, day: 0.45},
  tower: {at: [0, 1.95, 0], color: 0xffb060, size: 1.1}, healer: {at: [0.45, 0.55, 0.7], color: 0x9fffb0, size: 0.8}};
const NPC_AT = {works: 'builder', forge: 'smith', tavern: 'innkeeper', chapel: 'priest', healer: 'healer', caravan: 'merchant', board: 'elder', stash: 'quartermaster'};
const npcs = [];
async function addNpc(kind, x, z, face, at) {
  const m = await load(`vox/npc_${kind}`), {g, inner} = copy(m);
  g.position.set(at.x + x, at.y, at.z + z);
  g.rotation.y = face;
  scene.add(g);
  const mixer = new THREE.AnimationMixer(inner), idle = m.clips.find(c => c.name === 'idle');
  if (idle) mixer.clipAction(idle).play();
  mixer.timeScale = 0.75 + hash(Math.round(x * 10), Math.round(z * 10), 2) * 0.5;
  const label = document.createElement('div');
  label.className = 'wild-tag npc';
  layer.appendChild(label);
  npcs.push({g, mixer, label, top: m.top, kind});
}
const plots = new Map();
function setPlot(p) {
  const k = p.y * N + p.x;
  let e = plots.get(k);
  if (!e) {
    e = {x: p.x, y: p.y, g: new THREE.Group(), crop: null, stage: -1, model: null, v: (p.x + p.y) % 2};
    toWorld(p.x, p.y, e.g.position);
    e.g.position.y += 0.01;
    e.soil = new THREE.Mesh(farmLook('soil:bare'), farmMat);
    e.soil.receiveShadow = true;
    e.g.add(e.soil);
    plots.set(k, e);
    scene.add(e.g);
  }
  Object.assign(e, {crop: p.crop, planted: p.planted_at, ready: p.ready_at});
  e.soil.geometry = farmLook(p.crop ? 'soil:sown' : 'soil:bare');
  growPlot(e, now(), true);
}
function dropPlot(x, y) { const e = plots.get(y * N + x); if (e) { scene.remove(e.g); plots.delete(y * N + x); } }
function growPlot(e, t, force = false) {
  const looks = CROP_LOOK[e.crop];
  const f = looks ? Math.min(1, Math.max(0, (t - e.planted) / Math.max(1, e.ready - e.planted))) : -1;
  const stage = looks ? (f >= 1 ? 2 : f >= 0.4 ? 1 : 0) : -1;
  const tall = stage === 2 ? 1 : 0.7 + 0.3 * ((f - (stage ? 0.4 : 0)) / (stage ? 0.6 : 0.4));
  if (stage === e.stage && !force) { if (e.model) e.model.scale.set(1, tall, 1); return; }
  e.stage = stage;
  if (e.model) { e.g.remove(e.model); e.model = null; }
  if (stage < 0) return;
  e.model = new THREE.Mesh(farmLook(`${e.crop}:${stage}:${e.v}`), cropMat);
  e.model.castShadow = true;
  e.model.scale.set(1, tall, 1);
  e.g.add(e.model);
}

const MOB_MODEL = Object.fromEntries(['hog', 'deer', 'fox', 'beaver', 'tiger', 'polar', 'zombie', 'skeleton', 'ghost', 'vampire', 'chief', 'hare', 'slime', 'wolf', 'spider', 'ram', 'golem', 'dryad', 'scorpion', 'imp', 'lich', 'gargoyle'].map(k => [k, `vox/${k}`]));
const agents = new Map(), mobs = new Map(), buildings = new Map();
class Actor {
  constructor(kind, key) {
    this.kind = kind; this.key = key;
    this.g = new THREE.Group();
    this.pos = new V3(); this.want = new V3(); this.face = 0; this.hp = 1; this.max = 1; this.show = 0;
    this.timeline = []; this.mixer = null; this.acts = {}; this.anim = '';
    this.label = document.createElement('div');
    this.label.className = 'wild-tag' + (kind === 'mob' ? ' mob' : '');
    layer.appendChild(this.label);
    scene.add(this.g);
  }
  async dress(path, holdable = false) {
    const m = await load(path), {g, inner} = copy(m);
    this.g.add(g);
    this.body = inner;
    this.top = m.top;
    this.mixer = new THREE.AnimationMixer(inner);
    if (holdable) inner.traverse(o => { if (o.name === 'arm-right') this.hand = o; if (o.name === 'arm-left') this.offArm = o; });
    if (this.hand) {
      this.grip = new THREE.Object3D();
      this.grip.name = 'grip';
      this.grip.position.set(...ARMS.HAND);
      this.hand.add(this.grip);
    }
    for (const clip of [...m.clips, ...(this.grip ? armClips ??= ARMS.clips(THREE) : [])]) this.acts[clip.name] = this.mixer.clipAction(clip);
    this.play('idle');
  }
  play(name, once = false, keep = false) {
    if (this.riding) name = RIDE_POSE[name] ?? name;
    if (!keep) this.cycleKey = null;
    const a = this.acts[name] || this.acts.idle;
    if (!a || this.anim === name + once) return;
    const prev = this.acts[this.anim.replace(/(true|false)$/, '')];
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat);
    a.clampWhenFinished = once;
    a.fadeIn(0.15).play();
    if (prev && prev !== a) prev.fadeOut(0.15);
    this.anim = name + once;
  }
  cycle(names, hit) {
    const key = names.join('|');
    if (this.cycleKey !== key) { this.swing(names, 0); this.cycleKey = key; }
    const a = this.acts[names[this.cycleI]];
    if (!a) return;
    const d = a.getClip().duration;
    if (!this.struck && a.time >= d * 0.5) { this.struck = true; if (this.near && hit) hit(this.cycleI); }
    if (a.time >= d - 0.02) this.swing(names, (this.cycleI + 1) % names.length);
  }
  swing(names, i) {
    const prev = this.acts[this.anim.replace(/(true|false)$/, '')], a = this.acts[names[i]];
    this.cycleI = i; this.struck = false; this.anim = '';
    this.play(names[i], true, true);
    if (prev && prev !== a) prev.fadeOut(0.15);
  }
  hold(kind) {
    if (!this.grip || this.holding === kind) return;
    this.holding = kind;
    if (this.tool) { this.grip.remove(this.tool); this.tool = null; }
    const w = kind ? armOf(kind) : null;
    if (!w) return;
    const g = new THREE.Group(), m = new THREE.Mesh(w.geo, gearMat);
    m.castShadow = true;
    g.position.set(w.at[0] - ARMS.HAND[0], w.at[1] - ARMS.HAND[1], w.at[2] - ARMS.HAND[2]);
    g.rotation.x = w.a;
    g.add(m);
    this.tool = g;
    this.grip.add(g);
  }
  brace(kind) {
    if (!this.offArm || this.bracing === kind) return;
    this.bracing = kind;
    if (this.shieldG) { this.offArm.remove(this.shieldG); this.shieldG = null; }
    const w = kind ? shieldOf(kind) : null;
    if (!w) return;
    const g = new THREE.Group(), m = new THREE.Mesh(w.geo, gearMat);
    m.castShadow = true;
    g.position.set(...w.at);
    if (w.a) g.rotation.x = w.a;
    g.add(m);
    this.shieldG = g;
    this.offArm.add(g);
  }
  remove() { scene.remove(this.g); this.label.remove(); if (this.falcon) scene.remove(this.falcon); if (this.lunaM?.g) scene.remove(this.lunaM.g); this.lunaTrail?.forEach(m => scene.remove(m)); if (this.lion?.g) scene.remove(this.lion.g); if (this.wyM?.g) scene.remove(this.wyM.g, this.wyM.sigil); if (this.mates) dropMates(this); }
}
async function addAgent(c) {
  let a = agents.get(c.name);
  if (a) return a;
  a = new Actor('agent', c.name);
  agents.set(c.name, a);
  Object.assign(a, {name: c.name, tribe: c.tribe, color: c.color, lvl: c.lvl, hp: c.hp, max: c.max_hp, down: c.down, home: [c.x, c.y], weapon: c.weapon, offhand: c.offhand ?? null, toolKind: c.tool, envoy: c.envoy, wy: !!c.wy, ti: c.ti, pl: c.pl});
  toWorld(c.x, c.y, a.pos); a.want.copy(a.pos); a.g.position.copy(a.pos);
  Object.assign(a, {look: c.look, grade: heroKey(c.hero, 'grade'), role: heroKey(c.hero, 'role') ?? c.role, rank: heroKey(c.hero, 'rank') ?? c.rank});
  return a;
}
const SLOTS = [[-0.55, -0.6], [0.55, -0.6], [0, -1.1], [-0.95, -1.2], [0.95, -1.2], [-0.5, -1.65], [0.5, -1.65], [-1.1, -1.95], [1.1, -1.95]];
const MATES_NEAR = small ? 8 : 24, matePos = new V3();
async function mate(a, m, i) {
  const model = await load('blk/character-a'), {g, inner} = copy(model);
  const o = {name: `${a.name}#${i}`, g: new THREE.Group(), body: inner, top: model.top, grade: m.g, role: m.r ?? null, rank: m.k ?? null, look: m.l ?? 0, cls: m.c ?? null,
    gear: [], acts: {}, anim: '', pos: a.pos.clone(), face: a.face, slot: i, play: Actor.prototype.play};
  o.g.add(g);
  o.mixer = new THREE.AnimationMixer(inner);
  for (const clip of model.clips) o.acts[clip.name] = o.mixer.clipAction(clip);
  wear(o);
  o.play('idle');
  scene.add(o.g);
  return o;
}
function syncSquad(a, squad) {
  const key = JSON.stringify(squad || []);
  if (a.squadKey === key) return;
  a.squadKey = key; a.squad = squad || [];
  dropMates(a);
}
function dropMates(a) {
  for (const o of a.mates || []) { scene.remove(o.g); o.mixer.stopAllAction(); }
  a.mates = null; a.matesFor = null;
}
function squadStep(a, dt, ms) {
  if (!a.squad?.length) return;
  if (!(a.matesOn && a.dressed && a.g.visible) || a.riding) { for (const o of a.mates || []) o.g.visible = false; return; }
  if (!a.mates) {
    if (a.matesFor === a.squadKey) return;
    const key = a.matesFor = a.squadKey;
    Promise.all(a.squad.slice(0, SLOTS.length).map((m, i) => mate(a, m, i))).then(list => {
      if (a.squadKey === key && agents.get(a.name) === a) a.mates = list; else for (const o of list) scene.remove(o.g);
    });
    return;
  }
  const s = Math.sin(a.g.rotation.y), c = Math.cos(a.g.rotation.y), lead = a.anim.replace(/(true|false)$/, '');
  for (const o of a.mates) {
    const [x, z] = SLOTS[o.slot];
    matePos.set(a.pos.x + x * c + z * s, 0, a.pos.z - x * s + z * c);
    matePos.y = lvl(Math.round(matePos.x + C - 0.5), Math.round(matePos.z + C - 0.5));
    const far = o.pos.distanceTo(matePos);
    if (far > 6) o.pos.copy(matePos);
    o.pos.lerp(matePos, Math.min(1, dt * 3));
    const moving = far > 0.12;
    o.face = moving ? Math.atan2(matePos.x - o.pos.x, matePos.z - o.pos.z) : a.face;
    o.g.rotation.y += yaw(o.g.rotation.y, o.face) * Math.min(1, dt * 8);
    o.g.position.copy(o.pos);
    o.play(moving ? (far > 0.8 ? 'sprint' : 'walk') : /^(walk|sprint|die)/.test(lead) || !lead ? 'idle' : lead.includes(':') ? 'attack-melee-right' : lead);
    o.mixer.update(dt * (a.animRate || 1));
    flutter(o, dt, ms);
    o.g.visible = true;
  }
}
const view = new THREE.Frustum(), viewM = new THREE.Matrix4(), ball = new THREE.Sphere(new V3(), 2);
function lod() {
  camera.updateMatrixWorld();
  view.setFromProjectionMatrix(viewM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const t = controls.target, list = [];
  for (const a of agents.values()) {
    a.seen = a.name === followed || view.intersectsSphere(ball.set(a.pos, 2));
    if (a.seen) list.push(a); else a.near = false;
  }
  list.sort((a, b) => a.pos.distanceToSquared(t) - b.pos.distanceToSquared(t));
  list.forEach((a, i) => {
    a.near = i < FULL || a.name === followed;
    a.matesOn = i < MATES_NEAR || a.name === followed;
    if (!a.dressed && !a.dressing) { a.dressing = true; a.dress('blk/character-a', true).then(() => { wear(a); a.brace(a.offhand ?? null); a.dressed = true; }); }
  });
}
async function addMob(m) {
  if (mobs.has(m.id)) return mobs.get(m.id);
  const a = new Actor('mob', m.id);
  mobs.set(m.id, a);
  Object.assign(a, {mob: m.kind, lvl: m.lvl, hp: m.hp, max: m.max_hp, boss: m.boss === 1 || m.boss === true, guardian: m.boss === 2, elite: m.elite?.length ? m.elite : null, tile: [m.x, m.y]});
  toWorld(m.x, m.y, a.pos); a.want.copy(a.pos); a.g.position.copy(a.pos);
  a.face = hash(m.x, m.y, m.id) * 6.28;
  await a.dress(MOB_MODEL[m.kind] || 'vox/hog');
  if (a.boss) a.label.classList.add('boss');
  else if (a.guardian) a.label.classList.add('guardian');
  else if (a.elite) a.label.classList.add('elite');
  if (a.guardian || a.elite) mobRing(a, a.guardian ? 0xc77dff : 0xf2c94c, a.guardian ? 0.62 : 0.42);
  return a;
}
const mobName = (kind, elite, guardian) => {
  const m = T.mobs[kind] || kind;
  if (guardian) return T.guardian.replace('{m}', m);
  return elite?.length ? T.eliteName.replace('{w}', elite.map(k => T.elite[k] || k).join(T.eliteJoin)).replace('{m}', m) : m;
};
function mobRing(a, color, r) {
  a.ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 28), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending}));
  a.ring.rotation.x = -Math.PI / 2;
  a.ring.position.y = 0.05;
  a.g.add(a.ring);
}

const AURA = {silver: 0xd9e2ec, gold: 0xf2c94c, starlit: 0xb48cff};
function aura(a, grade) {
  const key = grade === 'lord' ? `lord${a.rank}` : grade;
  if (a.auraGrade === key) return;
  a.auraGrade = key;
  if (a.ring) { a.g.remove(a.ring); a.ring = null; }
  const color = grade === 'lord' ? lordOf(a).accent : AURA[grade];
  if (!color) return;
  a.ring = new THREE.Mesh(new THREE.RingGeometry(grade === 'lord' ? 0.3 : 0.32, grade === 'lord' ? 0.5 : 0.42, 24),
    new THREE.MeshBasicMaterial({color, transparent: true, opacity: grade === 'starlit' || grade === 'lord' ? 0.85 : 0.6, depthWrite: false}));
  a.ring.userData.lord = grade === 'lord';
  a.ring.rotation.x = -Math.PI / 2;
  a.ring.position.y = 0.04;
  a.g.add(a.ring);
}

const RICH = {d11_king: 'crown', d11_tycoon: 'gold', d11_shopper: 'gold'};
const richOf = ti => RICH[String(ti || '').split(':')[0]] ?? null;
const coinGeo = new THREE.BoxGeometry(0.1, 0.1, 0.024), faceGeo = new THREE.BoxGeometry(0.05, 0.05, 0.03);
const coinMat = new THREE.MeshBasicMaterial({color: 0x9a6410}), faceMat = new THREE.MeshBasicMaterial({color: 0xd9a22a});
const crownGold = new THREE.MeshBasicMaterial({color: 0xa8700f}), crownLit = new THREE.MeshBasicMaterial({color: 0xd9a22a}), crownGem = new THREE.MeshBasicMaterial({color: 0xa3182c});
function richLook(a) {
  const look = richOf(a.ti);
  if (a.richKey === look) return;
  a.richKey = look;
  if (a.rich) { a.g.remove(a.rich.g); a.rich = null; }
  if (!look) return;
  const g = new THREE.Group(), coins = [];
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Group();
    c.add(new THREE.Mesh(coinGeo, coinMat), new THREE.Mesh(faceGeo, faceMat));
    const t = i / 8 * Math.PI * 2;
    c.position.set(Math.cos(t) * 0.5, 0.14, Math.sin(t) * 0.5);
    g.add(c); coins.push(c);
  }
  let crown = null;
  if (look === 'crown') {
    crown = new THREE.Group();
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); crown.add(b); };
    box(0.26, 0.06, 0.04, crownGold, 0, 0, 0.11); box(0.26, 0.06, 0.04, crownGold, 0, 0, -0.11);
    box(0.04, 0.06, 0.18, crownGold, 0.11, 0, 0); box(0.04, 0.06, 0.18, crownGold, -0.11, 0, 0);
    for (const [x, z] of [[0.11, 0.11], [-0.11, 0.11], [0.11, -0.11], [-0.11, -0.11]]) box(0.045, 0.06, 0.045, crownLit, x, 0.055, z);
    box(0.045, 0.09, 0.045, crownLit, 0, 0.07, 0.11);
    box(0.05, 0.04, 0.02, crownGem, 0, 0, 0.135);
    crown.position.y = (a.top || 1) + 0.16;
    g.add(crown);
  }
  a.g.add(g);
  a.rich = {g, coins, crown};
}
function spinRich(a, ms) {
  const r = a.rich;
  if (!r || calm || !a.near || !a.g.visible) return;
  const t0 = ms / 1600;
  r.coins.forEach((c, i) => {
    const t = t0 + i / 8 * Math.PI * 2;
    c.position.set(Math.cos(t) * 0.5, 0.14 + 0.035 * Math.sin(ms / 260 + i), Math.sin(t) * 0.5);
    c.rotation.y = ms / 240 + i;
  });
  if (r.crown) { r.crown.rotation.y = ms / 1800; r.crown.position.y = (a.top || 1) + 0.16 + 0.03 * Math.sin(ms / 520); }
}

const LOOK_COLORS = [['#f2c9a0', '#3e8ee8', '#2b3a55'], ['#e0ac7e', '#e8553e', '#3b2f2f'], ['#c68863', '#47c26b', '#2e3b2e'], ['#8d5a3b', '#e8a23e', '#3a3226'],
  ['#f2c9a0', '#b45be0', '#2d2440'], ['#e0ac7e', '#38c9c0', '#21363a'], ['#c68863', '#e85bb0', '#3a2433'], ['#8d5a3b', '#8ac43e', '#2b3320'],
  ['#f2c9a0', '#7a6cf0', '#26244a'], ['#e0ac7e', '#d4d4d4', '#333333'], ['#c68863', '#c94f4f', '#2f2020'], ['#8d5a3b', '#4fb0e8', '#1f2d3a'],
  ['#f2c9a0', '#e8c547', '#3a3420'], ['#e0ac7e', '#5fd08a', '#203a2a'], ['#c68863', '#ff8a5c', '#3a2a20'], ['#8d5a3b', '#9c7cf0', '#2a2240'],
  ['#f2c9a0', '#2fbfa0', '#1f3530'], ['#e0ac7e', '#f06b8a', '#3a2028']];
const HAIR = ['#2a1d16', '#5b3a22', '#8a5a2e', '#c9a35a', '#3b3b40', '#7a3320'];
const PLAIN = {shirt: ['#a3967a', '#8e8574', '#7f8a78', '#958470', '#8a8f96', '#a08c6c'], pants: ['#5a4a3a', '#4b4741', '#56503e']};
const METAL = {iron: '#8d949c', silver: '#e3eaf1', gold: '#f2c94c', starlit: '#c9a8ff'};
const dim = (hex, f) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
const heroKey = (h, k) => (h && typeof h === 'object' ? (h.kind === 'demon_lord' ? {grade: 'lord', rank: h.rank}[k] : h[k]) : k === 'grade' ? h : null) ?? null;
const LORD = {5: {armor: '#3d3a40', accent: '#ff7a2e', cape: null}, 6: {armor: '#3b1a1f', accent: '#ff3b3b', cape: '#5a1218'},
  7: {armor: '#221a3a', accent: '#a46bff', cape: '#2a1650'}, 8: {armor: '#141217', accent: '#ffcf4a', cape: '#0b0a0e'}};
export const WILD_LOOKS = {LOOK_COLORS, HAIR, PLAIN, METAL, LORD};
const lordOf = a => LORD[a.rank] ?? LORD[5];

const ATLAS = {
  head: {top: [128, 0, 8, 8], l: [0, 128, 8, 8], front: [128, 128, 8, 8], r: [256, 128, 8, 8], back: [384, 128, 8, 8], under: [128, 256, 8, 8]},
  body: {top: [96, 688, 8, 6], l: [0, 784, 6, 9], front: [96, 784, 8, 9], r: [224, 784, 6, 9], back: [320, 784, 8, 9], under: [96, 928, 8, 6]},
};
for (const [k, X] of [['armR', 480], ['armL', 768]]) ATLAS[k] = {top: [X, 534, 4, 4], under: [X + 64, 534, 4, 4], l: [X, 598, 4, 11], front: [X + 64, 598, 4, 11], r: [X + 128, 598, 4, 11], back: [X + 192, 598, 4, 11]};
for (const [k, X] of [['legR', 480], ['legL', 768]]) ATLAS[k] = {top: [X, 800, 4, 4], under: [X + 64, 800, 4, 4], l: [X, 864, 4, 10], front: [X + 64, 864, 4, 10], r: [X + 128, 864, 4, 10], back: [X + 192, 864, 4, 10]};

const DRESS = {
  woodcutter: {plaid: true, beard: true, sleeve: 5, boots: '#4a3020', extra(p, s, M) {
    for (const f of [p.A.body.front, p.A.body.back]) { p.cell(f, 2, 0, 1, 7, '#3b2a1e'); p.cell(f, 5, 0, 1, 7, '#3b2a1e'); }
    p.band('body', 7, 8, '#3b2a1e'); p.cell(p.A.body.front, 3, 7, 2, 1, M);
    p.limbs('arm', 4, 5, dim(s.shirt, 0.7));
  }},
  miner: {sleeve: 4, boots: '#2c2b30', extra(p, s, M) {
    const F = p.A.body.front, B = p.A.body.back;
    p.band('body', 4, 9, s.pants);
    p.cell(F, 2, 1, 4, 3, s.pants); p.cell(F, 2, 0, 1, 1, s.pants); p.cell(F, 5, 0, 1, 1, s.pants);
    p.cell(B, 2, 0, 1, 4, s.pants); p.cell(B, 5, 0, 1, 4, s.pants);
    p.cell(F, 2, 1, 1, 1, M); p.cell(F, 5, 1, 1, 1, M);
    p.limbs('arm', 9, 11, '#6b4a2e'); p.cell(p.A.armR.under, 0, 0, 4, 4, '#6b4a2e'); p.cell(p.A.armL.under, 0, 0, 4, 4, '#6b4a2e');
    p.cell(p.A.head.front, 6, 5, 1, 1, dim(s.skin, 0.62)); p.cell(F, 1, 6, 1, 1, dim(s.pants, 0.7));
  }},
  hunter: {sleeve: 6, boots: '#4a3220', hood: '#3f6a3c', extra(p, s, M) {
    const F = p.A.body.front, B = p.A.body.back;
    p.band('body', 0, 9, '#6b4a2e'); p.cell(F, 3, 0, 2, 7, s.shirt);
    for (let cy = 0; cy < 7; cy++) { p.cell(F, 7 - cy, cy, 1, 1, '#2e2116'); p.cell(B, cy, cy, 1, 1, '#2e2116'); }
    p.band('body', 7, 8, '#2e2116'); p.cell(F, 3, 7, 2, 1, M);
    p.limbs('arm', 6, 9, '#4a3220'); p.limbs('leg', 5, 7, '#4a3220');
  }},
  builder: {sleeve: 3, boots: '#6a4020', extra(p, s, M) {
    const F = p.A.body.front, AP = '#8a5a32';
    p.cell(F, 1, 2, 6, 7, AP); p.cell(F, 2, 0, 1, 2, AP); p.cell(F, 5, 0, 1, 2, AP); p.cell(F, 2, 4, 4, 1, dim(AP, 0.8));
    p.band('body', 6, 7, '#5a3a20'); p.cell(F, 3, 6, 2, 1, M);
    for (const f of [p.A.body.l, p.A.body.r]) p.cell(f, 1, 6, 4, 2, '#7a5230');
  }},
  farmer: {sleeve: 5, pants: '#3e5c8a', boots: '#5a3a22', extra(p, s, M) {
    const F = p.A.body.front, B = p.A.body.back, D = s.pants;
    p.band('body', 4, 9, D);
    p.cell(F, 2, 1, 4, 3, D); p.cell(F, 2, 0, 1, 1, D); p.cell(F, 5, 0, 1, 1, D);
    for (let cy = 0; cy < 4; cy++) { p.cell(B, 2 + cy, cy, 1, 1, D); p.cell(B, 5 - cy, cy, 1, 1, D); }
    p.cell(F, 3, 2, 2, 1, dim(D, 1.25)); p.cell(F, 2, 1, 1, 1, M); p.cell(F, 5, 1, 1, 1, M);
    p.cell(p.A.head.front, 5, 6, 1, 1, '#e8c547'); p.cell(p.A.head.front, 6, 5, 1, 1, '#e8c547');
  }},
  lord: {sleeve: 11, boots: '#0e0c10', extra(p, s, M) {
    const F = p.A.body.front, B = p.A.body.back, H = p.A.head.front;
    p.band('body', 0, 1, M); p.band('body', 6, 7, dim(s.shirt, 0.6)); p.cell(F, 3, 6, 2, 1, M);
    p.cell(F, 2, 2, 1, 1, M); p.cell(F, 5, 2, 1, 1, M); p.cell(F, 3, 3, 2, 1, M); p.cell(F, 3, 4, 2, 1, dim(M, 0.7)); p.cell(B, 1, 1, 6, 1, dim(M, 0.6));
    for (const k of ['armR', 'armL']) { p.cell(p.A[k].front, 0, 4, 4, 1, M); p.cell(p.A[k].back, 0, 4, 4, 1, M); }
    p.limbs('leg', 3, 4, M);
    p.cell(H, 1, 4, 2, 1, '#ff2a2a'); p.cell(H, 5, 4, 2, 1, '#ff2a2a');
    p.cell(H, 2, 6, 4, 1, '#2a2026'); p.cell(H, 2, 6, 1, 1, '#f4f1ea'); p.cell(H, 5, 6, 1, 1, '#f4f1ea');
  }},
  plain: {sleeve: 3, boots: '#3a2a20', extra(p, s) {
    p.band('body', 6, 7, '#b39b6a'); p.cell(p.A.body.front, 3, 0, 2, 1, s.skin); p.cell(p.A.body.front, 5, 3, 1, 1, dim(s.shirt, 0.86));
  }},
};
function skinTexture(s) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d'), A = ATLAS;
  const cell = ([fx, fy], cx, cy, cw, ch, col) => {
    const a = Math.round((fx + cx * 16) / 4), b = Math.round((fy + cy * 16) / 4);
    x.fillStyle = col;
    x.fillRect(a, b, Math.round((fx + (cx + cw) * 16) / 4) - a, Math.round((fy + (cy + ch) * 16) / 4) - b);
  };
  const band = (part, y0, y1, col) => {
    for (const k of ['l', 'front', 'r', 'back']) { const f = A[part][k]; for (let cy = y0; cy < Math.min(y1, f[3]); cy++) for (let cx = 0; cx < f[2]; cx++) cell(f, cx, cy, 1, 1, typeof col === 'function' ? col(cx, cy) : col); }
  };
  const limbs = (kind, y0, y1, col) => { band(kind + 'R', y0, y1, col); band(kind + 'L', y0, y1, col); };
  const p = {A, cell, band, limbs}, H = A.head;
  x.fillStyle = s.skin;
  x.fillRect(0, 0, 256, 256);
  const hood = s.hood || s.hair;
  cell(H.top, 0, 0, 8, 8, hood);
  cell(H.back, 0, 0, 8, s.hood ? 8 : 6, hood);
  for (const f of [H.l, H.r]) cell(f, 0, 0, 8, s.hood ? 8 : 3, hood);
  cell(H.front, 0, 0, 8, s.hood ? 2 : 1, hood);
  cell(H.front, 0, 0, 1, s.hood ? 8 : 2, hood); cell(H.front, 7, 0, 1, s.hood ? 8 : 2, hood);
  cell(H.front, 1, 3, 2, 1, dim(s.hair, 0.8)); cell(H.front, 5, 3, 2, 1, dim(s.hair, 0.8));
  cell(H.front, 1, 4, 1, 1, '#f4f1ea'); cell(H.front, 2, 4, 1, 1, '#24222b'); cell(H.front, 5, 4, 1, 1, '#24222b'); cell(H.front, 6, 4, 1, 1, '#f4f1ea');
  if (s.beard) { cell(H.front, 1, 5, 6, 3, s.hair); cell(H.front, 3, 6, 2, 1, dim(s.hair, 0.65)); } else cell(H.front, 3, 6, 2, 1, dim(s.skin, 0.72));
  const shirt = s.plaid ? (cx, cy) => dim(s.shirt, (cx % 3 === 2 ? 0.74 : 1) * (cy % 3 === 2 ? 0.74 : 1)) : s.shirt;
  band('body', 0, 9, shirt);
  cell(A.body.top, 0, 0, 8, 6, s.shirt); cell(A.body.under, 0, 0, 8, 6, s.pants);
  limbs('arm', 0, s.sleeve, shirt);
  for (const k of ['armR', 'armL']) cell(A[k].top, 0, 0, 4, 4, s.shirt);
  limbs('leg', 0, 7, s.pants); limbs('leg', 7, 10, s.boots);
  for (const k of ['legR', 'legL']) { cell(A[k].top, 0, 0, 4, 4, s.pants); cell(A[k].under, 0, 0, 4, 4, dim(s.boots, 0.6)); }
  s.extra(p, s, s.metal);
  if (s.grade && s.grade !== 'iron') limbs('arm', s.sleeve - 1, s.sleeve, s.metal);
  const t = new THREE.CanvasTexture(cv);
  Object.assign(t, {colorSpace: THREE.SRGBColorSpace, flipY: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false});
  return t;
}
const classLook = a => (a.grade === 'lord' ? CL.PATH_LOOKS[a.cls] : a.grade && DRESS[a.role] ? CL.CLASS_LOOKS[a.cls] : null) ?? null;
const lookKey = a => (a.grade === 'lord' ? `lord:${LORD[a.rank] ? a.rank : 5}:${(a.look ?? 0) % 18}` : a.grade && DRESS[a.role] ? `${a.role}:${a.grade}:${(a.look ?? 0) % 18}` : `plain:${(a.look ?? 0) % 18}`) + (classLook(a) ? `:${a.cls}` : '');
const skins = new Map();
function skinMat(a) {
  const key = lookKey(a);
  if (!skins.has(key)) {
    const look = (a.look ?? 0) % 18, [skin, shirt, pants] = LOOK_COLORS[look], hero = key.startsWith('plain') ? null : a.grade;
    const d = DRESS[hero === 'lord' ? 'lord' : hero ? a.role : 'plain'], L = lordOf(a);
    const s = hero === 'lord' ? {skin: dim('#9a8f9c', 0.85 + (look % 4) * 0.05), hair: '#151116', shirt: L.armor, pants: dim(L.armor, 0.75), grade: 'lord', metal: L.accent, ...d}
      : hero && classLook(a) ? (C => ({...d, skin, hair: HAIR[look % 6], shirt: C.shirt, pants: C.pants, boots: C.boots ?? d.boots, hood: C.hood, sleeve: C.sleeve ?? d.sleeve, beard: !!C.beard, plaid: false,
        trim: shirt, grade: hero, metal: METAL[hero], extra: C.dress}))(classLook(a))
      : hero ? {skin, hair: HAIR[look % 6], shirt, pants, grade: hero, metal: METAL[hero], ...d}
      : {skin, hair: HAIR[look % 6], shirt: PLAIN.shirt[Math.floor(look / 3) % 6], pants: PLAIN.pants[look % 3], ...d};
    skins.set(key, heroLit(new THREE.MeshLambertMaterial({map: skinTexture(s)})));
  }
  return skins.get(key);
}

const SHADE = [0.82, 0.82, 1, 0.6, 0.92, 0.74];
function vox(list) {
  const pos = [], col = [], c = new THREE.Color();
  for (const [x0, y0, z0, w, h, d, hex, lit] of list) {
    const b = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    b.translate(x0, y0 + h / 2, z0);
    const p = b.attributes.position.array;
    for (let i = 0; i < p.length / 3; i++) {
      c.set(lit ? hex : dim(hex, SHADE[Math.floor(i / 6)]));
      pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); col.push(c.r, c.g, c.b);
    }
    b.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const HATS = {
  woodcutter: (M, g) => [[0, 5.6, 0, 9, 3.2, 9, '#b0413a'], [0, 5.2, 0, 9.4, 1.3, 9.4, '#8a2f2a'], [0, 8.8, 0, 2.4, 2, 2.4, g === 'iron' ? '#ece6da' : M]],
  miner: (M, g) => {
    const H = {iron: '#5c544c', silver: '#9aa3ad', gold: '#c9a23a', starlit: '#5a3f9a'}[g];
    return [[0, 5.4, 0, 9, 3.4, 9, H], [0, 8.8, 0, 7, 0.7, 7, H], [0, 5.2, 4.6, 9, 0.6, 1.4, dim(H, 0.8)], [0, 5.9, 4.9, 2.8, 2.6, 1, '#3a3a3e'], [0, 6.3, 5.45, 2, 1.8, 0.3, '#fff2a8', 1]];
  },
  hunter: (M, g) => {
    const H = '#3f6a3c';
    return [[0, 1.2, -0.4, 9.2, 7.8, 8.4, H], [0, 7.4, 4.3, 9.2, 1.6, 0.8, H], [-4.2, 0.4, 4.3, 0.8, 7.6, 0.8, H], [4.2, 0.4, 4.3, 0.8, 7.6, 0.8, H],
      [0, 4.6, -5.2, 4, 3.6, 1.6, dim(H, 0.85)], [0, 3.4, -6.4, 2, 2.6, 1, dim(H, 0.7)],
      ...(g === 'iron' ? [] : [[0, 7.2, 4.75, 9.4, 0.4, 0.3, M], [-4.55, 0.4, 4.75, 0.3, 7, 0.3, M], [4.55, 0.4, 4.75, 0.3, 7, 0.3, M]])];
  },
  builder: (M, g) => {
    const H = '#f2b632';
    return [[0, 6.9, 0, 8.8, 2.4, 8.8, H], [0, 9.3, 0, 7, 0.5, 7, H], [0, 6.5, 0.7, 10, 0.5, 10.4, dim(H, 0.85)], [0, 9.3, 0, 1.2, 0.9, 8.6, g === 'iron' ? dim(H, 0.8) : M],
      [0, 7.6, 4.45, 1.8, 1.2, 0.3, g === 'iron' ? METAL.iron : M]];
  },
  farmer: (M, g) => {
    const S = '#e3c46a', D = dim(S, 0.82);
    return [[0, 6.5, 0, 13, 0.6, 13, S], [-6.2, 6.42, 0, 0.6, 0.72, 13, D], [6.2, 6.42, 0, 0.6, 0.72, 13, D], [0, 6.42, 6.2, 13, 0.72, 0.6, D], [0, 6.42, -6.2, 13, 0.72, 0.6, D],
      [0, 7.1, 0, 8, 2.8, 8, S], [0, 9.9, 0, 6.6, 0.4, 6.6, D], [0, 7.1, 0, 8.3, 0.9, 8.3, g === 'iron' ? '#b0413a' : M]];
  },
};
function pad(g, s) {
  const M = METAL[g], out = [[s * 2, -2.2, 0, 5.4, 3.6, 5.2, M], [s * 2, -2.6, 0, 5.6, 0.6, 5.4, dim(M, 0.7)]];
  if (g !== 'silver') out.push([s * 2.2, 1.4, 0, 4.2, 0.9, 4.4, dim(M, 1.1)]);
  if (g === 'gold') out.push([s * 4.75, -1.4, 0, 0.3, 1.4, 1.4, '#c8323a']);
  if (g === 'starlit') out.push([s * 2.4, 2.3, 0, 1.2, 2.4, 1.2, '#f4ecff', 1], [s * 4.75, -1.4, 0, 0.3, 1.4, 1.4, '#7ef0ff', 1]);
  return out;
}
function horns(rank, M) {
  const n = 2 + (rank - 5), out = [];
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) out.push([s * (4.4 + i * 0.9), 6.4 + i * 1.3, 0.6 - i * 0.5, 1.6 - i * 0.15, 1.6, 1.6 - i * 0.15, i === n - 1 ? M : '#d9cdb8', i === n - 1 ? 1 : 0]);
  }
  return out;
}
function lordPad(M, armor, s) {
  return [[s * 2, -2.2, 0, 5.8, 3.8, 5.6, armor], [s * 2, -2.6, 0, 6, 0.6, 5.8, M, 1], [s * 2.6, 1.6, -1.2, 1, 2.6, 1, M, 1], [s * 2.6, 1.6, 1.2, 1, 2.6, 1, M, 1], [s * 3.4, 0.8, 0, 1, 3.2, 1, '#d9cdb8']];
}
function cape(g, lord) {
  if (lord) {
    const out = [[0, -10.5, -0.3, 8.4, 10.5, 0.6, lord.cape], [0, -0.4, 0.2, 8.6, 0.6, 1.2, lord.accent, 1]];
    for (let i = 0; i < 5; i++) out.push([-3.4 + i * 1.7, -12 + (i % 2) * 0.8, -0.3, 1.2, 1.6 - (i % 2) * 0.8, 0.6, lord.cape]);
    out.push([-4.05, -10.5, -0.3, 0.4, 10.5, 0.7, lord.accent, 1], [4.05, -10.5, -0.3, 0.4, 10.5, 0.7, lord.accent, 1]);
    return out;
  }
  const C = g === 'gold' ? '#8e2b2b' : '#2b2160', M = METAL[g];
  const out = [[0, -10.5, -0.3, 8.4, 10.5, 0.6, C], [-4.05, -10.5, -0.3, 0.5, 10.5, 0.7, M], [4.05, -10.5, -0.3, 0.5, 10.5, 0.7, M], [0, -10.9, -0.3, 8.6, 0.5, 0.7, M], [0, -0.4, 0.2, 8.6, 0.6, 1.2, M]];
  if (g === 'starlit') for (let i = 0; i < 9; i++) out.push([((i * 37) % 7) - 3, -1.8 - ((i * 53) % 8), -0.7, 0.6, 0.6, 0.2, i % 3 ? '#e9dcff' : '#ffffff', 1]);
  return out;
}
const heroLit = mat => look.lit(mat);
const gearGeos = new Map(), gearMat = heroLit(new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true}));
const plainMats = new Map();
function plainOf(mat) {
  if (!mat.userData?.lit) return mat;
  if (!plainMats.has(mat.uuid)) plainMats.set(mat.uuid, new THREE.MeshBasicMaterial({map: mat.map, vertexColors: mat.vertexColors}));
  return plainMats.get(mat.uuid);
}
const gearOf = (key, make) => { if (!gearGeos.has(key)) gearGeos.set(key, vox(make())); return gearGeos.get(key); };
const crownGeo = new THREE.OctahedronGeometry(0.035), crownMat = new THREE.MeshBasicMaterial({color: 0xefe6ff});
function wear(a) {
  const key = lookKey(a);
  if (a.wearing === key || !a.body) return;
  a.wearing = key;
  for (const m of a.gear || []) m.parent?.remove(m);
  a.gear = []; a.cape = a.crown = a.orbit = a.wings = null;
  const mat = skinMat(a), part = {};
  a.body.traverse(o => { if (o.isMesh) { o.material = mat; part[o.name] = o; } });
  if (key.startsWith('plain')) return;
  if (a.grade === 'lord') return wearLord(a, part);
  const g = a.grade, M = METAL[g];
  const add = (parent, geo, s = 1) => { const m = new THREE.Mesh(geo, gearMat); m.scale.setScalar(s); m.castShadow = true; parent.add(m); a.gear.push(m); return m; };
  const C = classLook(a);
  add(part.head, C ? gearOf(`chat:${a.cls}:${g}`, () => C.hat(M, g)) : gearOf(`hat:${a.role}:${g}`, () => HATS[a.role](M, g)));
  if (C?.back) hang(a, part, gearOf(`cback:${a.cls}:${g}`, () => C.back(M, g)));
  if (C?.front) hang(a, part, gearOf(`cfront:${a.cls}:${g}`, () => C.front(M, g)), -0.17);
  if (C?.orbit) circle(a, C.orbit);
  if (C?.pads || g !== 'iron') for (const [arm, s] of [['arm-left', 1], ['arm-right', -1]]) if (part[arm]) add(part[arm], C?.pads ? gearOf(`cpad:${a.cls}:${g}:${s}`, () => C.pads(M, g, s)) : gearOf(`pad:${g}:${s}`, () => pad(g, s)), 0.1);
  if (g === 'gold' || g === 'starlit') {
    a.cape = new THREE.Group();
    a.cape.position.set(0, 1.18, -0.3);
    part.torso.add(a.cape); a.gear.push(a.cape);
    const c = new THREE.Mesh(gearOf(`cape:${g}`, () => cape(g)), gearMat);
    c.scale.setScalar(0.1); c.castShadow = true;
    if (C?.back) c.scale.y = 0.055;
    a.cape.add(c);
  }
  if (g === 'starlit') {
    a.crown = new THREE.Group();
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(crownGeo, crownMat), ang = i / 5 * Math.PI * 2; m.position.set(Math.cos(ang) * 0.17, 0, Math.sin(ang) * 0.17); a.crown.add(m); }
    a.crown.position.y = (a.top || 0.95) + 0.12;
    a.g.add(a.crown); a.gear.push(a.crown);
  }
}
function hang(a, part, geo, z = -0.3) {
  if (!part.torso) return;
  const b = new THREE.Group();
  b.position.set(0, 1.18, z);
  part.torso.add(b); a.gear.push(b);
  const m = new THREE.Mesh(geo, gearMat);
  m.scale.setScalar(0.1); m.castShadow = true;
  b.add(m);
}
const orbMats = new Map();
function circle(a, {color, alt = null, n, r = 0.3, size = 1, dy = 0}) {
  for (const c of [color, alt]) if (c && !orbMats.has(c)) orbMats.set(c, new THREE.MeshBasicMaterial({color: c}));
  a.orbit = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(crownGeo, orbMats.get(alt && i % 2 ? alt : color)), ang = i / n * Math.PI * 2;
    m.position.set(Math.cos(ang) * r, Math.sin(ang * 2) * 0.05, Math.sin(ang) * r); m.scale.setScalar(size); a.orbit.add(m);
  }
  a.orbit.userData.dy = dy;
  a.orbit.position.y = (a.top || 0.95) - 0.12 + dy;
  a.g.add(a.orbit); a.gear.push(a.orbit);
}
const haloGeo = new THREE.TorusGeometry(0.2, 0.025, 6, 20), haloMat = new THREE.MeshBasicMaterial({color: 0x0b0a0e});
function wearLord(a, part) {
  const L = lordOf(a), r = LORD[a.rank] ? a.rank : 5;
  const add = (parent, geo, s = 1) => { const m = new THREE.Mesh(geo, gearMat); m.scale.setScalar(s); m.castShadow = true; parent.add(m); a.gear.push(m); return m; };
  add(part.head, gearOf(`horns:${r}`, () => horns(r, L.accent)));
  const P = classLook(a);
  if (P?.hat) add(part.head, gearOf(`phat:${a.cls}:${r}`, () => P.hat(L.accent)));
  if (P?.back) hang(a, part, gearOf(`pback:${a.cls}:${r}`, () => P.back(L.accent)));
  if (P?.orbit) circle(a, P.orbit);
  for (const [arm, s] of [['arm-left', 1], ['arm-right', -1]]) if (part[arm]) add(part[arm], gearOf(`lpad:${r}:${s}`, () => lordPad(L.accent, dim(L.armor, 1.2), s)), 0.1);
  if (P?.wing) wingsOn(a, part, `pwing:${a.cls}:${r}`, s => P.wing(L.accent, s));
  const LC = P?.cape === false ? {...L, cape: null} : P?.cape ? {...L, cape: P.cape} : L;
  if (LC.cape) {
    a.cape = new THREE.Group();
    a.cape.position.set(0, 1.18, -0.3);
    part.torso.add(a.cape); a.gear.push(a.cape);
    const c = new THREE.Mesh(gearOf(`lcape:${r}:${P?.cape ? a.cls : ''}`, () => (P?.cloak ? P.cloak(L.accent) : cape(null, LC))), gearMat);
    c.scale.setScalar(0.1); c.castShadow = true;
    a.cape.add(c);
  }
  if (r === 8) {
    a.crown = new THREE.Group();
    const ring = new THREE.Mesh(haloGeo, haloMat); ring.rotation.x = Math.PI / 2; a.crown.add(ring);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(crownGeo, new THREE.MeshBasicMaterial({color: L.accent})), ang = i / 6 * Math.PI * 2; m.position.set(Math.cos(ang) * 0.2, 0, Math.sin(ang) * 0.2); a.crown.add(m); }
    a.g.add(a.crown); a.gear.push(a.crown);
  }
}
function wingsOn(a, part, key, make) {
  if (!part.torso) return;
  a.wings = [];
  for (const s of [1, -1]) {
    const w = new THREE.Group();
    w.position.set(s * 0.1, 0.95, -0.28); w.userData.s = s;
    part.torso.add(w); a.gear.push(w); a.wings.push(w);
    const m = new THREE.Mesh(gearOf(`${key}:${s}`, () => make(s)), gearMat);
    m.scale.setScalar(0.1); m.castShadow = true;
    w.add(m);
  }
  for (const w of a.wings) w.rotation.y = w.userData.s * 0.42;
}
function flutter(a, dt, ms) {
  if (a.wings) for (const w of a.wings) w.rotation.y = w.userData.s * (0.42 + Math.sin(ms / 650) * 0.16);
  if (a.cape) {
    const moving = /^(walk|sprint)/.test(a.anim), want = moving ? 0.5 + Math.sin(ms / 110) * 0.08 : 0.1 + Math.sin(ms / 800 + a.name.length) * 0.03;
    a.cape.rotation.x += (want - a.cape.rotation.x) * Math.min(1, dt * 6);
  }
  if (a.crown) { a.crown.rotation.y = ms / 900; a.crown.position.y = (a.top || 0.95) + 0.12 + Math.sin(ms / 400) * 0.02; }
  if (a.orbit) { a.orbit.rotation.y = -ms / 1100; a.orbit.position.y = (a.top || 0.95) - 0.12 + (a.orbit.userData.dy || 0) + Math.sin(ms / 520) * 0.03; }
  if (a.ring?.userData.lord) { const p = 0.5 + 0.5 * Math.sin(ms / 260 + a.name.length); a.ring.material.opacity = 0.45 + 0.45 * p; a.ring.scale.setScalar(0.92 + 0.16 * p); }
}

const STAGES = {
  hut: [[0, 'srv/structure-floor'], [0.25, 'srv/structure'], [0.5, 'srv/structure-canvas'], [0.8, 'srv/structure-roof']],
  totem: [[0, 'grv/pillar-obelisk', 'rise'], [0.6, 'cas/flag-banner-long', 'flag']],
  workbench: [[0, 'srv/resource-wood'], [0.4, 'srv/workbench', 'rise']],
  forge: [[0, 'srv/campfire-pit'], [0.45, 'srv/workbench-anvil', 'rise']],
  wall: [[0, 'cas/wall', 'rise']], campfire: [[0, 'srv/campfire-pit', 'rise']],
  tower: [[0, 'cas/tower-square-base'], [0.45, 'cas/tower-square-mid', 'stack1'], [0.8, 'cas/tower-square-top-roof', 'stack2']],
  granary: [[0, 'srv/structure-floor'], [0.3, 'srv/structure'], [0.6, 'srv/structure-roof'], [0.85, 'grv/hay-bale', null, [0.42, 0.42]]],
  training: [[0, 'srv/fence', null, [0, -0.38]], [0.4, 'srv/signpost-single', 'rise', [0, 0.05]], [0.75, 'srv/barrel', null, [0.36, 0.32]]],
  storehouse: [[0, 'srv/structure-floor'], [0.3, 'srv/structure'], [0.6, 'srv/structure-roof'], [0.8, 'srv/box-large', null, [0.45, 0.38]], [0.9, 'srv/barrel', null, [-0.45, 0.42]]],
  infirmary: [[0, 'srv/structure-floor'], [0.4, 'srv/tent', 'rise'], [0.85, 'grv/lantern-candle', null, [0.45, 0.42]]],
  mill: [[0, 'srv/resource-wood', null, [-0.3, 0.2]], [0.35, 'srv/workbench', 'rise', [0.15, -0.12]], [0.75, 'srv/resource-planks', null, [0.38, 0.36]]],
  quarry: [[0, 'srv/resource-stone-large', 'rise'], [0.6, 'srv/box', null, [0.42, 0.36]]],
  altar: [[0, 'grv/altar-stone', 'rise'], [0.6, 'grv/lantern-candle', null, [-0.42, 0.32]], [0.8, 'grv/lantern-candle', null, [0.42, 0.32]]],
  stall: [[0, 'srv/structure-floor'], [0.35, 'srv/structure-canvas', 'rise'], [0.7, 'srv/chest', null, [0, 0.3]], [0.85, 'srv/barrel', null, [0.4, -0.3]]],
  flag: [[0, 'srv/box'], [0.4, 'cas/flag-banner-long', 'banner']],
};
const BL = await import('./builds.js' + new URL(import.meta.url).search);
const lookGeo = new Map(), lookOf = (key, make) => { if (!lookGeo.has(key)) { const L = make(); lookGeo.set(key, {solid: blocks(L.solid), glow: L.glow.length ? blocks(L.glow.map(g => [...g, 0xffffff])) : null, lights: L.lights}); } return lookGeo.get(key); };
function tierOf(e) {
  if (e.kind === 'totem') return e.level || 1;
  for (const o of buildings.values()) if (o.kind === 'totem' && o.tribe && o.tribe === e.tribe && o.status !== 'destroyed') return o.level || 1;
  return 1;
}
function restyle(e) {
  const look = e.commune && e.kind === 'totem' ? 'commune' : e.kind, tier = tierOf(e), own = look === 'commune' ? e.level || 1 : e.kind === 'totem' ? 1 : e.lvl || 1, key = `${look}:${tier}:${own}:${e.color}`;
  if (e.lookKey === key) return;
  const was = e.lookKey;
  e.lookKey = key;
  e.body.clear();
  for (const h of e.halos) unhalo(h);
  e.halos = []; e.lit = false;
  const geo = lookOf(key, () => (look === 'commune' ? BL.communeLook(own, e.color) : BL.buildLook(look, tier, own, e.color))), m = new THREE.Mesh(geo.solid, farmMat);
  m.castShadow = true; m.receiveShadow = true;
  e.body.add(m);
  if (geo.glow) e.body.add(new THREE.Mesh(geo.glow, glowMat));
  e.lights = geo.lights;
  if (was && e.status === 'done' && !calm) e.grow = 0;
}
function lightUp(e) {
  if (e.lit || e.status !== 'done') return;
  e.lit = true;
  e.g.updateMatrixWorld(true);
  for (const [x, y, z, color, size] of e.lights || []) e.halos.push(halo(e.g.localToWorld(new V3(x, y, z)), color, size * 0.7, 0));
}
let scaffoldGeo = null;
function scaffold() {
  scaffoldGeo ??= blocks([[-0.46, 0, -0.46, 0.05, 1.1, 0.05, 0x8a6440], [0.46, 0, -0.46, 0.05, 1.1, 0.05, 0x8a6440], [-0.46, 0, 0.46, 0.05, 1.1, 0.05, 0x8a6440], [0.46, 0, 0.46, 0.05, 1.1, 0.05, 0x8a6440],
    [0, 0.5, 0.46, 0.96, 0.04, 0.04, 0x6b4a2e], [0, 0.5, -0.46, 0.96, 0.04, 0.04, 0x6b4a2e], [0.46, 0.9, 0, 0.04, 0.04, 0.96, 0x6b4a2e], [-0.46, 0.9, 0, 0.04, 0.04, 0.96, 0x6b4a2e]]);
  const m = new THREE.Mesh(scaffoldGeo, farmMat); m.castShadow = true; return m;
}
const decors = new Map();
function decorate() {
  const live = new Set();
  for (const t of buildings.values()) {
    if (t.kind !== 'totem' || t.status !== 'done' || !t.tribe) continue;
    live.add(t.tribe);
    const mine = [...buildings.values()].filter(o => o !== t && o.tribe === t.tribe && o.status !== 'destroyed').map(o => [o.x - t.x, o.y - t.y]).filter(([dx, dz]) => Math.max(Math.abs(dx), Math.abs(dz)) <= (t.land || 4));
    const key = `${t.level || 1}:${t.land}:${t.color}:${mine.map(p => p.join(',')).sort().join(';')}`;
    const had = decors.get(t.tribe);
    if (had?.key === key) continue;
    if (had) { scene.remove(had.g); for (const h of had.halos) unhalo(h); }
    const taken = new Set([...buildings.values()].map(o => `${o.x},${o.y}`));
    const open = (dx, dz) => { const x = t.x + dx, y = t.y + dz; return Math.max(Math.abs(dx), Math.abs(dz)) <= (t.land || 4) && openTile(x, y) && !taken.has(`${x},${y}`) && !plots.has(y * N + x); };
    const seed = [...t.tribe].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);
    const g = new THREE.Group(), halosHere = [], at = new V3();
    for (const d of BL.decorFor(t.level || 1, t.land || 4, mine, open, seed)) {
      const geo = lookOf(`decor:${d.part}:${t.color}`, () => BL.decorLook(d.part, t.color)), piece = new THREE.Group();
      toWorld(t.x + d.x, t.y + d.z, at);
      piece.position.copy(at); piece.position.y += 0.01; piece.rotation.y = d.rot;
      const m = new THREE.Mesh(geo.solid, farmMat); m.castShadow = d.part !== 'path' && d.part !== 'plaza'; m.receiveShadow = true;
      piece.add(m);
      if (geo.glow) piece.add(new THREE.Mesh(geo.glow, glowMat));
      g.add(piece);
      piece.updateMatrixWorld(true);
      for (const [x, y, z, color, size] of geo.lights) halosHere.push(halo(piece.localToWorld(new V3(x, y, z)), color, size * 0.65, 0));
    }
    scene.add(g);
    decors.set(t.tribe, {key, g, halos: halosHere});
  }
  for (const [tag, d] of decors) if (!live.has(tag)) { scene.remove(d.g); for (const h of d.halos) unhalo(h); decors.delete(tag); }
}
const classTotems = new Map();
function syncClassTotems(list) {
  const seen = new Set();
  for (const t of list) {
    const k = `${t.x},${t.y},${t.kind}`;
    seen.add(k);
    if (classTotems.has(k)) continue;
    const geo = lookOf(`ctotem:${t.kind}`, () => BL.classTotemLook(t.kind)), g = new THREE.Group();
    toWorld(t.x, t.y, g.position);
    const m = new THREE.Mesh(geo.solid, farmMat); m.castShadow = true; g.add(m);
    if (geo.glow) g.add(new THREE.Mesh(geo.glow, glowMat));
    scene.add(g);
    g.updateMatrixWorld(true);
    classTotems.set(k, {g, halos: geo.lights.map(([x, y, z, color, size]) => halo(g.localToWorld(new V3(x, y, z)), color, size * 0.65, 0))});
  }
  for (const [k, t] of classTotems) if (!seen.has(k)) { scene.remove(t.g); for (const h of t.halos) unhalo(h); classTotems.delete(k); }
}
async function addBuilding(b) {
  if (buildings.has(b.id)) return buildings.get(b.id);
  const e = {id: b.id, kind: b.kind, commune: !!b.commune, x: b.x, y: b.y, tribe: b.tribe, color: b.color, progress: b.progress, shown: b.progress, status: b.status, hp: b.hp, max: b.max_hp, level: b.level || 1, lvl: b.lvl || 1, land: b.land || 4, up: b.up ?? null, g: new THREE.Group(), parts: []};
  buildings.set(b.id, e);
  toWorld(b.x, b.y, e.g.position);
  scene.add(e.g);
  e.label = document.createElement('div');
  e.label.className = 'wild-tag build';
  layer.appendChild(e.label);
  if (BL.BUILT_KINDS.has(b.kind)) {
    Object.assign(e, {built: true, body: new THREE.Group(), halos: [], scaffold: scaffold(), grow: 1});
    e.g.add(e.body, e.scaffold);
    restyle(e);
  } else for (const [mark, path, how, off] of STAGES[b.kind] || []) {
    const m = await load(path), {g} = copy(m);
    if (off) g.position.set(off[0], 0, off[1]);
    if (how === 'flag') { tint(g, b.color || '#fcd535'); g.position.set(0.25, 1.2, 0); }
    if (how === 'banner') { tint(g, b.color || '#fcd535'); g.position.y = 0.25; }
    if (how === 'stack1') g.position.y = 0.9;
    if (how === 'stack2') g.position.y = 1.8;
    g.visible = false;
    e.g.add(g);
    e.parts.push({mark, g, how, grown: 0});
  }
  if (b.kind === 'totem') e.ring = territory(b, e.land);
  return e;
}
function territory(b, land = 4) {
  const r = land + 0.5, y = lvl(b.x, b.y) + 0.06, pts = [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]].map(([dx, dz]) => new V3(b.x - C + 0.5 + dx, y, b.y - C + 0.5 + dz));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color: b.color || '#fcd535', dashSize: 0.5, gapSize: 0.35}));
  line.computeLineDistances();
  scene.add(line);
  return line;
}
const riftMat = new THREE.MeshBasicMaterial({color: 0x7a22d6, transparent: true, opacity: 0.3, depthWrite: false});
let riftZone = null, rift = null;
function setRift(r) {
  const key = r ? `${r.x},${r.y},${r.phase}` : null;
  rift = r;
  if (riftZone?.userData.key === key) return;
  if (riftZone) { scene.remove(riftZone); riftZone.traverse(o => o.geometry?.dispose()); riftZone = null; }
  if (!r) return;
  const tiles = [];
  for (let dy = -r.r; dy <= r.r; dy++) for (let dx = -r.r; dx <= r.r; dx++) {
    const x = r.x + dx, y = r.y + dy;
    if (x >= 0 && y >= 0 && x < N && y < N && !' wm'.includes(MAP.ground[y * N + x])) tiles.push([x, y]);
  }
  const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), inst = new THREE.InstancedMesh(quad, riftMat, tiles.length), m4 = new THREE.Matrix4();
  tiles.forEach(([x, y], i) => inst.setMatrixAt(i, m4.makeTranslation(x - C + 0.5, lvl(x, y) + 0.05, y - C + 0.5)));
  riftZone = new THREE.Group();
  riftZone.userData.key = key;
  riftZone.add(inst, territory({x: r.x, y: r.y, color: r.phase === 'guardian' ? '#ff4d6d' : '#c77dff'}, r.r));
  scene.add(riftZone);
}
function drawBuilding(e, dt) {
  e.shown += (e.progress - e.shown) * Math.min(1, dt * 0.6);
  for (const p of e.parts) {
    const on = e.shown >= p.mark || e.status === 'done';
    p.g.visible = on;
    if (!on) continue;
    p.grown = Math.min(1, p.grown + dt * 2.2);
    const pop = calm ? 1 : 1 - (1 - p.grown) ** 3;
    if (p.how === 'rise') p.g.scale.set(1, Math.max(0.12, e.status === 'done' ? 1 : Math.min(1, e.shown + 0.12)) * pop, 1);
    else p.g.scale.setScalar(pop);
  }
  e.g.visible = e.status !== 'destroyed';
  if (e.built) {
    const done = e.status === 'done';
    e.scaffold.visible = !done;
    e.grow = Math.min(1, (e.grow ?? 1) + dt * 1.6);
    const up = done ? (calm ? 1 : 1 - (1 - e.grow) ** 3) : Math.max(0.08, e.shown);
    e.body.scale.set(1, Math.max(0.05, up), 1);
    if (done && e.grow >= 1) lightUp(e);
    return;
  }
  if (e.kind === 'totem') e.g.scale.setScalar(1 + 0.25 * ((e.level || 1) - 1));
  else e.g.scale.setScalar(1 + 0.1 * ((e.lvl || 1) - 1));
}

let speed = 1, anchorWorld = Date.now(), anchorHere = performance.now();
const LAG = 1200;
const worldNow = () => anchorWorld + (performance.now() - anchorHere) * speed;
const now = () => worldNow() - LAG * speed;
let clocked = false;
function clockFrom(r) {
  clocked = true;
  const s = r.speed || 1, guess = worldNow();
  if (s !== speed || Math.abs(guess - r.now) > 3000 * s) { speed = s; anchorWorld = r.now; anchorHere = performance.now(); }
  else anchorWorld += (r.now - guess) * 0.1;
  const dial = root.querySelector('.wild-speed');
  if (dial) for (const b of dial.querySelectorAll('button')) b.classList.toggle('on', Number(b.dataset.x) === speed);
}
root.querySelector('.wild-speed')?.addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-x]');
  if (!b) return;
  try { const r = await fetch(`/dev/speed?x=${b.dataset.x}`, {method: 'POST'}).then(x => x.json()); clockFrom(r); } catch { }
});
const cues = [];
const tweens = [];
function cue(t, run) { let i = cues.length; while (i && cues[i - 1].t > t) i--; cues.splice(i, 0, {t, run}); }
let last = 0;
function take(e, fresh = true) {
  if (e.id <= last) return;
  last = e.id;
  const late = now() - (e.at + e.dur) > 1500;
  const who = e.who && agents.get(e.who);
  if (who && e.kind !== 'joined') { who.timeline.push(e); if (who.timeline.length > 40) who.timeline.splice(0, who.timeline.length - 40); }
  feed(e, fresh && !late);
  switch (e.kind) {
    case 'join': case 'respawn':
      if (!who) get(`/agents/${encodeURIComponent(e.who)}`).then(r => addAgent({...r.character, lvl: r.character.level})).catch(() => {});
      cue(e.at, () => { const a = agents.get(e.who); if (a) { a.down = false; a.hp = a.max; if (!(e.kind === 'respawn' && fxAt('revive', toWorld(e.x, e.y)))) puff(e.x, e.y, 0xfcd535); } });
      break;
    case 'hero':
      cue(e.at, () => { const a = agents.get(e.who); if (a) { Object.assign(a, {grade: e.grade, role: e.role, look: e.look, rank: e.rank, cls: e.cls ?? null}); aura(a, e.grade); if (a.dressed) wear(a); puff(e.x, e.y, e.grade === 'lord' ? 0xff3b3b : 0xb48cff, 14); } });
      break;
    case 'campfire': case 'scarecrow':
      cue(e.at, () => {
        const a = agents.get(e.who), here = toWorld(e.x, e.y);
        if (e.kind === 'campfire') { if (a) fxAt('heal', a.g.position); } else for (const [id, x, y] of e.ran ?? []) { const m = mobs.get(id); if (m) { m.tile = [x, y]; toWorld(x, y, m.want); } }
        if (quiet) return;
        load(e.kind === 'campfire' ? 'vox/p/campfire' : 'vox/p/scarecrow').then(md => {
          const {g} = copy(md);
          g.position.copy(here).add(new V3(e.kind === 'campfire' ? 0.6 : -0.6, 0, 0.4));
          scene.add(g); puff(e.x, e.y, e.kind === 'campfire' ? 0xff8a2e : 0xe8c547, 8);
          setTimeout(() => scene.remove(g), Math.max(4000, e.dur || 0));
        }).catch(() => {});
      });
      break;
    case 'gather':
      cue(e.at + e.dur, () => { pop(e.x, e.y, Object.entries(e.got).map(([k, n]) => `+${n} ${T.res[k] || k}`).join(' '), 'gain'); if (e.spent) (TREES.includes(e.node) && !quiet ? fell : spend)(e.node_at[0], e.node_at[1]); });
      break;
    case 'fight': {
      const mob = mobs.get(e.mob);
      if (e.ambush) cue(e.at, () => { const m = mobs.get(e.mob); if (m) { m.tile = e.mob_at; toWorld(e.mob_at[0], e.mob_at[1], m.want); m.lunge = performance.now(); } });
      e.rounds.forEach((r, i) => cue(e.at + i * ROUND, () => {
        const m = mobs.get(e.mob), a = agents.get(e.who);
        if (r.by === 'f' && a && m) dive(a, m.g.position);
        if (r.flee) { if (a) fxAt('poof', a.g.position); return; }
        if (r.storm && m) fxAt('zap', above(m.g.position, heightOf(m) * 0.6));
        if (r.by === 'a' || r.by === 'f') { if (m) { m.hp = r.hp; m.max = e.max_hp; m.hurt = performance.now(); } hitAt(m?.g.position, r, r.by === 'f' ? 'dmg falcon' : r.ghost || r.shadow ? 'dmg ghost' : 'dmg'); blowFx(m, a, r, {falcon: r.by === 'f', ghost: !!r.ghost || !!r.shadow}); }
        else {
          if (r.charge && m && e.mob_to) { m.tile = e.mob_to; toWorld(e.mob_to[0], e.mob_to[1], m.want); }
          if (r.scarecrow) { if (a) fxAt('block', above(a.g.position, 0.6)); return; }
          if (a) { a.hp = r.hp; a.hurt = performance.now(); } if (m) m.lunge = performance.now(); hitAt(a?.g.position, r, 'taken'); blowFx(a, m, r);
        }
      }));
      if (e.killed) cue(e.at + e.dur - 300, () => { const m = mobs.get(e.mob); if (m) die(m); if (e.coins) { fxAt('coins', toWorld(e.mob_at[0], e.mob_at[1])); if (!quiet) sound.at('coins', toWorld(e.mob_at[0], e.mob_at[1]), 20); } if (e.drops) pop(e.x, e.y, Object.entries(e.drops).map(([k, n]) => `+${n} ${T.res[k] || k}`).join(' ') + (e.coins ? ` +${e.coins} ${T.coin}` : ''), 'gain'); if (e.xp) float(toWorld(e.x, e.y).add(new V3(0, 1.7, 0)), `+${e.xp} XP`, 'xp'); if (e.loot) lootFx(e.mob_at[0], e.mob_at[1], e.loot); if (e.invite && e.who === followed) invitePoster(e); });
      if (e.mob_to) cue(e.at + e.dur, () => { const m = mobs.get(e.mob); if (m) { m.tile = e.mob_to; toWorld(e.mob_to[0], e.mob_to[1], m.want); } });
      if (!mob && !e.killed) refreshSoon();
      break;
    }
    case 'pvp':
      e.rounds.forEach((r, i) => cue(e.at + i * ROUND, () => {
        const a = agents.get(e.who), b = agents.get(e.target);
        if (r.by === 'a') { if (b) { b.hp = r.hp; b.max = e.target_max; b.hurt = performance.now(); } hitAt(b?.g.position, r, r.ghost ? 'dmg ghost' : 'dmg'); blowFx(b, a, r, {ghost: !!r.ghost}); }
        else { if (a) { a.hp = r.hp; a.hurt = performance.now(); } hitAt(a?.g.position, r, r.ghost ? 'taken ghost' : 'taken'); blowFx(a, b, r, {ghost: !!r.ghost}); }
      }));
      break;
    case 'siege':
      e.rounds.forEach((r, i) => cue(e.at + i * 900, () => { const b = buildings.get(e.building); if (b) { b.hp = r.hp; b.max = e.max_hp; b.shake = performance.now(); hitAt(b.g.position, r, 'dmg'); } }));
      break;
    case 'arrow': cue(e.at, () => { if (!quiet) sound.at('arrow', toWorld(e.x, e.y)); arrow(e.x, e.y, e.target_at); const a = agents.get(e.target); if (a) { a.hp = e.hp; a.hurt = performance.now(); } }); break;
    case 'down': cue(e.at, () => { const a = agents.get(e.who); if (a) a.down = true; }); break;
    case 'craft': cue(e.at + e.dur, () => (e.made.rarity ? lootFx(e.x, e.y, e.made) : pop(e.x, e.y, `+${e.made.qty ?? 1} ${T.res[e.made.kind] || e.made.kind}`, 'gain'))); break;
    case 'enhance': cue(e.at + e.dur, () => pop(e.x, e.y, `+${e.to}`, e.to > e.from ? 'gain' : 'hurt')); break;
    case 'class': cue(e.at + e.dur, () => {
      const E = T.ev, s = e.spot ?? [e.x, e.y];
      if (e.step === 'heal') pop(s[0], s[1], `+${e.healed ?? ''} HP`, 'heal');
      else if (e.step === 'revive') pop(s[0], s[1], E.classUp, 'heal');
      else if (e.step === 'mark') pop(s[0], s[1], E.classMarked, 'hurt');
      else if (e.step === 'totem' || e.step === 'sing') pop(e.x, e.y, E['classK' + e.what] ?? e.what, 'gain');
      else if (e.step === 'fineforge' && e.to > e.from) pop(e.x, e.y, `+${e.to}`, 'gain');
    }); break;
    case 'currency': cue(e.at + e.dur, () => (e.combined ? pop(e.x, e.y, Object.keys(e.combined).map(k => T.res[k] || k).join(' '), 'gain') : ['treasured', 'mythic'].includes(e.item.rarity) || e.outcome === 'implicit' || e.copy ? lootFx(e.x, e.y, e.copy || e.item) : pop(e.x, e.y, T.res[e.currency] || e.currency, e.outcome ? 'hurt' : 'gain'))); break;
    case 'level_reward': cue(e.at + 400, () => { pop(e.x, e.y, `Lv ${e.level}`, 'gain'); if (e.pack && e.who === followed) levelPoster(e); }); break;
    case 'travel': {
      const [fx0, fy0] = e.from ?? [e.x, e.y];
      cue(e.at, () => warpOut(agents.get(e.who), fx0, fy0));
      cue(e.at + e.dur * 0.5, () => {
        const a = agents.get(e.who);
        if (a?.g) { toWorld(e.x, e.y, a.pos); a.want.copy(a.pos); a.g.position.copy(a.pos); a.home = [e.x, e.y]; }
        warpIn(a, e.x, e.y);
      });
    } break;
    case 'gamble': if (['treasured', 'mythic', 'set'].includes(e.item?.rarity)) cue(e.at + e.dur, () => lootFx(e.x, e.y, e.item)); break;
    case 'identify': cue(e.at + e.dur, () => lootFx(e.x, e.y, e.item)); break;
    case 'socket': if (e.runeword) cue(e.at + e.dur, () => lootFx(e.x, e.y, e.item)); break;
    case 'till': cue(e.at + e.dur, () => setPlot({x: e.plot[0], y: e.plot[1], crop: null})); break;
    case 'plant': cue(e.at + e.dur, () => setPlot({x: e.plot[0], y: e.plot[1], crop: e.crop, planted_at: e.at, ready_at: e.ready_at})); break;
    case 'harvest': cue(e.at + e.dur, () => { setPlot({x: e.plot[0], y: e.plot[1], crop: null}); pop(e.plot[0], e.plot[1], Object.entries(e.got).map(([k, n]) => `+${n} ${T.res[k] || k}`).join(' '), 'gain'); }); break;
    case 'wild': cue(e.at, () => dropPlot(e.x, e.y)); break;
    case 'sold': cue(e.at, () => pop(e.x, e.y, `-${e.cost} ${T.coin}`, 'gain')); break;
    case 'eat': cue(e.at + e.dur, () => { const a = agents.get(e.who); if (a) { a.hp = e.hp; fxAt('heal', a.g.position); if (!quiet) sound.at('heal', a.g.position, 18); } pop(e.x, e.y, '+HP', 'heal'); }); break;
    case 'say': cue(e.at, () => bubble(e.who, e.text, e.dur)); break;
    case 'site': addBuilding({id: e.building, kind: e.what, x: e.x, y: e.y, tribe: e.tribe, color: e.color, progress: 0, status: 'building', hp: 1, max_hp: 1}); break;
    case 'raise': case 'built': cue(e.at, async () => {
      const b = buildings.get(e.building) || await addBuilding({id: e.building, kind: e.what, x: e.x, y: e.y, progress: e.progress, status: e.level ? 'done' : 'building', hp: 1, max_hp: 1});
      if (e.level) { b.up = e.progress; return; }
      b.progress = e.progress;
      if (e.kind === 'built' || e.progress >= 1) { b.status = 'done'; puff(e.x, e.y, 0xfcd535, 14); }
    }); break;
    case 'destroyed': cue(e.at, () => { const b = buildings.get(e.building); if (b) { b.status = 'destroyed'; puff(e.x, e.y, 0x888888, 18); if (b.ring) scene.remove(b.ring); } }); break;
    case 'regrow': cue(e.at, () => regrow(e.x, e.y)); break;
    case 'pet': cue(e.at, () => { const a = agents.get(e.who); if (a) a.pet = e.pet; beam(e.x, e.y, '#5fe0ff'); puff(e.x, e.y, 0x5fe0ff, 16); }); break;
    case 'envoy': cue(e.at, () => { const a = agents.get(e.who); if (a) a.envoy = 'lion'; beam(e.x, e.y, '#ffd25a'); puff(e.x, e.y, 0xffd25a, 20); }); break;
    case 'falcon': cue(e.at, () => { const a = agents.get(e.who); if (a) dive(a, toWorld(e.x, e.y).add(new V3(0.6, 0, 0.4))); }); cue(e.at + 700, () => pop(e.x, e.y, items(e.got), 'gain')); break;
    case 'works': cue(e.at + (e.dur || 0), () => { puff(e.x, e.y, 0xe8c547, 6); if (e.progress != null) drawWorks({stage: e.stage, progress: e.progress}); }); break;
    case 'works_done': cue(e.at, () => worksMet(e)); break;
    case 'commune': cue(e.at, async () => {
      const gold = 0xe2c35a;
      if (e.what === 'raised') { await addBuilding({id: e.building_id, kind: 'totem', commune: true, x: e.x, y: e.y, tribe: e.tribe, color: e.color, progress: 1, status: 'done', hp: 1, max_hp: 1, level: 1, land: e.land}); beam(e.x, e.y, '#e2c35a'); puff(e.x, e.y, gold, 24); }
      else if (e.what === 'met') {
        if (e.pk === 'build') await addBuilding({id: e.building_id, kind: e.building, x: e.x, y: e.y, tribe: e.tribe, color: e.color, progress: 0, status: 'building', hp: 1, max_hp: 1});
        else { const b = buildings.get(e.building_id); if (b) b.up = 0; }
        beam(e.x, e.y, '#e2c35a'); puff(e.x, e.y, gold, 16);
      } else if (e.what === 'gift' || e.what === 'fund') puff(e.x, e.y, gold, 6);
    }); break;
    case 'raised': cue(e.at, () => {
      const b = buildings.get(e.building);
      if (b) { b.level = e.level; b.up = null; if (b.land !== e.land) { b.land = e.land; if (b.ring) scene.remove(b.ring); b.ring = territory(b, e.land); } }
      beam(e.x, e.y, e.color || '#fcd535'); puff(e.x, e.y, 0xfcd535, 24);
    }); break;
    case 'upgrade': cue(e.at, () => { const b = buildings.get(e.building); if (b) b.up = 0; puff(e.x, e.y, 0xfcd535, 10); }); break;
    case 'leveled': cue(e.at, () => { const b = buildings.get(e.building); if (b) { b.lvl = e.level; b.up = null; b.hp = b.max; } beam(e.x, e.y, '#fcd535'); puff(e.x, e.y, 0xfcd535, 16); }); break;
    case 'train': case 'deliver': cue(e.at + e.dur, () => pop(e.x, e.y, `+${e.xp} XP`, 'xp')); break;
    case 'bless': cue(e.at, () => { const [bx, by] = e.b_at || [e.x, e.y]; beam(bx, by, '#c9a8ff'); puff(bx, by, 0xc9a8ff, 16); }); break;
    case 'made': cue(e.at, () => { pop(e.x, e.y, items(e.got), 'loot'); puff(e.x, e.y, 0xd8b26a, 8); }); break;
    case 'recall': cue(e.at, () => {
      if (e.from) { beam(e.from[0], e.from[1], '#fcd535'); puff(e.from[0], e.from[1], 0xfcd535, 12); }
      const a = agents.get(e.who);
      if (a) { toWorld(e.x, e.y, a.want); a.pos.copy(a.want); a.g.position.copy(a.pos); }
      beam(e.x, e.y, '#fcd535');
    }); break;
    case 'spawn': case 'boss': cue(e.at, () => addMob({id: e.mob, kind: e.what, lvl: e.lvl, x: e.x, y: e.y, hp: e.max_hp, max_hp: e.max_hp, boss: e.kind === 'boss' ? 1 : e.guardian ? 2 : 0, elite: e.elite}).then(m => { m.show = 0; if (e.kind === 'boss' || e.guardian || e.elite?.length) fxAt('portal', toWorld(e.x, e.y)); })); break;
    case 'rift_open': cue(e.at, () => { if (!quiet) sound.at('portal', toWorld(e.x, e.y), 60); setRift({x: e.x, y: e.y, r: e.r, phase: 'open'}); fxAt('portal', toWorld(e.x, e.y), {scale: 1.6}); beam(e.x, e.y, '#c77dff'); puff(e.x, e.y, 0x9b3cff, 16); }); break;
    case 'rift_guardian': cue(e.at, () => { if (rift) setRift({...rift, phase: 'guardian'}); beam(e.x, e.y, '#ff4d6d'); puff(e.x, e.y, 0xc77dff, 18); }); break;
    case 'rift_tribe': cue(e.at, () => fxAt('beam', toWorld(e.x, e.y), {hold: 3000})); break;
    case 'rift_end': cue(e.at, () => { for (const id of e.gone || []) { const m = mobs.get(id); if (m && !m.dying) die(m); } setRift(null); puff(e.x, e.y, e.by ? 0xfcd535 : 0x9b3cff, 18); }); break;
    case 'wander': cue(e.at, () => { for (const [id, x, y] of e.moves) { const m = mobs.get(id); if (m) { m.tile = [x, y]; toWorld(x, y, m.want); } } }); break;
    case 'found': case 'joined': case 'appointed': case 'kicked': case 'renamed': case 'tribe_quest': case 'helped': case 'war': case 'war_on': case 'war_off': case 'war_result': case 'duel': case 'duel_result': case 'rally': case 'fallen': case 'disbanded': case 'ruined': case 'migrated': case 'fog': break;
  }
}
function die(m) {
  m.dying = performance.now();
  if (!quiet) feel.fall(m);
  fxAt(m.elite || m.boss || m.guardian ? 'dark' : 'poof', m.g.position);
  if (m.acts.die) m.play('die', true);
  setTimeout(() => { m.remove(); mobs.delete(m.key); }, 1600);
}

const tmp = new V3(), tmp2 = new V3();
const LINGER = MIN;
const KEEP = new Set(['gather', 'till', 'plant', 'harvest', 'fight', 'pvp', 'siege', 'work', 'craft', 'train']);
function stillOn(e) {
  if (e.kind === 'fight') { const m = mobs.get(e.mob); return !e.killed && !!m && !m.dying; }
  if (e.kind === 'pvp') return !e.killed;
  if (e.kind === 'work') { const b = buildings.get(e.building); return b?.status === 'building' || b?.up != null; }
  return true;
}
const openTile = (tx, ty) => tx >= 0 && ty >= 0 && tx < N && ty < N && !' wm'.includes(MAP.ground[ty * N + tx]) && (MAP.nodes[ty * N + tx] === '-' || spentTiles.has(ty * N + tx));
function drive(a, t) {
  let idx = -1;
  for (let i = a.timeline.length - 1; i >= 0; i--) if (a.timeline[i].at <= t) { idx = i; break; }
  const e = idx >= 0 ? a.timeline[idx] : null, next = a.timeline[idx + 1] ?? null;
  a.animRate = 1; a.doing = null;
  if (a.down) { a.play('die', true); return; }
  if (!e) { a.play('idle'); return; }
  const cur = t < e.at + e.dur;
  if (e.kind === 'move') {
    if (a.walkOf !== e) { a.walkOf = e; a.walkU = 0; a.walkT = t; }
    const end = Math.min(next ? next.at : Infinity, e.at + Math.max(e.dur, LINGER)), step = t - a.walkT;
    a.walkT = t;
    if (end <= t) a.walkU = 1;
    else if (a.walkU < 1 && step > 0) { const rate = (1 - a.walkU) / (end - t + step); a.walkU = Math.min(1, a.walkU + rate * step); a.animRate = Math.max(0.45, Math.min(1.6, rate * e.dur)); }
    const walking = a.walkU < 1, p = e.path, el = a.walkU * e.dur, ts = e.times;
    let f = p.length - 1;
    if (walking && ts) { let k = 1; while (k < ts.length - 1 && ts[k] <= el) k++; f = k - 1 + Math.min(1, (el - ts[k - 1]) / Math.max(1, ts[k] - ts[k - 1])); }
    else if (walking) f = a.walkU * (p.length - 1);
    const i = Math.min(p.length - 2, Math.floor(f)), r = f - i;
    const [x0, y0] = p[Math.max(0, i)], [x1, y1] = p[Math.min(p.length - 1, i + 1)];
    toWorld(x0, y0, tmp); toWorld(x1, y1, tmp2);
    a.want.lerpVectors(tmp, tmp2, walking ? r : 1);
    if (walking) { a.face = Math.atan2(x1 - x0, y1 - y0); a.hold(a.weapon ?? null); a.doing = 'move'; if (a.animRate > 1.3) { a.play('sprint'); a.animRate /= 1.5; } else a.play('walk'); } else { a.play('idle'); a.animRate = 1; }
    return;
  }
  const busy = cur || (KEEP.has(e.kind) && t < Math.min(e.at + Math.max(e.dur, LINGER), next ? next.at : Infinity) && stillOn(e));
  if (Number.isFinite(e.x) && Number.isFinite(e.y)) toWorld(e.x, e.y, a.want);
  const look = e.node_at || e.mob_at || e.target_at || e.b_at || e.plot;
  if (look && busy) a.face = Math.atan2(look[0] - e.x, look[1] - e.y);
  if (!busy) { a.play('idle'); a.hold(a.weapon ?? null); return; }
  a.doing = e.kind;
  const [tx, ty] = look || [e.x, e.y];
  switch (e.kind) {
    case 'gather': {
      const tree = TREES.includes(e.node), rock = 'so'.includes(e.node);
      const tool = TOOLS.has(e.tool) ? e.tool : tree ? 'hatchet' : rock ? 'pickaxe' : null;
      if (tree) strike(a, tool, () => { chips(tx, ty, 0x9a6a3a, 4); if (Math.random() < 0.5) chips(tx, ty, 0x4f8a3a, 3, 1.1); });
      else if (rock) strike(a, tool, () => { chips(tx, ty, e.node === 'o' ? 0xffb347 : 0xffd27a, 3, 0.5); chips(tx, ty, 0x9a9a9a, 3, 0.3); });
      else { a.hold(null); a.cycle(['pick-up', 'interact-right'], () => chips(tx, ty, e.node === 'x' ? 0xe8e0c8 : 0x6fbf5a, 3, 0.25)); }
      break;
    }
    case 'till': strike(a, 'hoe', () => chips(tx, ty, 0x7a5230, 5, 0.15)); break;
    case 'plant': a.hold(null); a.cycle(['pick-up', 'interact-left'], () => chips(tx, ty, 0xd8c27a, 3, 0.2)); break;
    case 'harvest': a.hold(null); a.cycle(['pick-up', 'interact-right'], () => chips(tx, ty, 0xe8c547, 4, 0.35)); break;
    case 'sold': case 'listed': a.play('emote-yes'); break;
    case 'fight': case 'pvp': case 'siege':
      a.aim = [tx, ty];
      strike(a, a.weapon ?? null, e.kind === 'siege' ? () => chips(tx, ty, 0x9a8a7a, 4, 0.6) : null);
      break;
    case 'work': {
      const b = buildings.get(e.building);
      if (b && (b.status === 'building' || b.up != null)) strike(a, 'hammer', () => chips(tx, ty, 0xd8b26a, 3, 0.7)); else { a.play('idle'); a.hold(null); }
      break;
    }
    case 'craft': strike(a, 'hammer', () => chips(e.x, e.y, 0xffc04d, 3, 0.8)); break;
    case 'train': strike(a, a.weapon ?? null, () => chips(tx, ty, 0xd8b26a, 2, 0.7)); break;
    case 'bless': case 'upgrade': a.hold(null); a.cycle(['interact-right', 'emote-yes']); break;
    case 'eat': a.hold(null); a.play('sit'); break;
    case 'deliver': a.hold(null); a.play('interact-right'); break;
    case 'join': case 'respawn': case 'found': a.play('emote-yes'); break;
    default: a.play('idle');
  }
}
const falconMat = new THREE.MeshLambertMaterial({color: 0xe8f6ff, emissive: 0x2a8ab0, emissiveIntensity: 0.6}), wingMat = new THREE.MeshLambertMaterial({color: 0xbfeeff, emissive: 0x2a8ab0, emissiveIntensity: 0.5});
function makeFalcon() {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.26), falconMat), head = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.09), falconMat);
  head.position.set(0, 0.03, 0.15);
  const wing = side => { const w = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.13), wingMat); m.position.x = side * 0.14; w.add(m); w.position.x = side * 0.05; g.add(w); return w; };
  g.add(body, head);
  g.wings = [wing(1), wing(-1)];
  scene.add(g);
  return g;
}
function dive(a, to) { if ((a.falcon || a.lunaM) && !calm) a.dive = {t0: performance.now(), to: to.clone().add(new V3(0, 0.5, 0))}; }
const falconAt = new V3();
function flyFalcon(a, ms) {
  if (a.pet !== 'falcon' || a.luna || !a.near || !a.g.visible) { if (a.falcon) a.falcon.visible = false; return; }
  a.falcon ??= makeFalcon();
  a.falcon.visible = true;
  const ang = ms / 1400 + (a.name.charCodeAt(0) || 0);
  falconAt.set(a.g.position.x + Math.cos(ang) * 0.9, a.g.position.y + (a.top || 1) + 1.1 + Math.sin(ms / 500) * 0.12, a.g.position.z + Math.sin(ang) * 0.9);
  let beat = 0.6;
  if (a.dive) {
    const f = (ms - a.dive.t0) / 900;
    if (f >= 1) a.dive = null;
    else { falconAt.lerp(a.dive.to, Math.sin(Math.min(1, f) * Math.PI)); beat = 0.15; }
  }
  a.falcon.position.lerp(falconAt, 0.25);
  a.falcon.rotation.y = a.dive ? Math.atan2(a.dive.to.x - a.falcon.position.x, a.dive.to.z - a.falcon.position.z) : ang + Math.PI;
  a.falcon.wings[0].rotation.z = Math.sin(ms / 90) * beat; a.falcon.wings[1].rotation.z = -Math.sin(ms / 90) * beat;
}
const lunaAt = new V3(), lunaWas = new V3(), trailGeo = new THREE.BoxGeometry(0.05, 0.05, 0.05), trailMat = new THREE.MeshBasicMaterial({color: 0xfff1b8});
function flyLuna(a, ms, dt) {
  const t = a.luna | 0;
  if (!t || !a.near || !a.g.visible) { if (a.lunaM?.g) a.lunaM.g.visible = false; a.lunaTrail?.forEach(m => { m.visible = false; }); return; }
  if (!a.lunaM || a.lunaM.tier !== t) {
    if (a.lunaM?.g) scene.remove(a.lunaM.g);
    const L = a.lunaM = {g: null, tier: t};
    load(`vox/luna${t}`).then(m => {
      if (a.lunaM !== L) return;
      if (!m.lit) { m.scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0x3a6ab0); o.material.emissiveIntensity = 0.06 + 0.06 * t; } }); m.lit = true; }
      const {g, inner} = copy(m);
      Object.assign(L, {g, mixer: new THREE.AnimationMixer(inner), anim: ''});
      L.acts = Object.fromEntries(m.clips.map(c => [c.name, L.mixer.clipAction(c)]));
      scene.add(g);
    });
    return;
  }
  const L = a.lunaM;
  if (!L.g) return;
  L.g.visible = true;
  const ang = ms / 1500 + (a.name.charCodeAt(0) || 0);
  lunaAt.set(a.g.position.x + Math.cos(ang) * 1.0, a.g.position.y + (a.top || 1) + 1.2 + Math.sin(ms / 520) * 0.12, a.g.position.z + Math.sin(ang) * 1.0);
  let want = Math.sin(ms / 1800) > 0.2 ? 'glide' : 'fly';
  if (a.dive) {
    const f = (ms - a.dive.t0) / 900;
    if (f >= 1) a.dive = null;
    else { lunaAt.lerp(a.dive.to, Math.sin(Math.min(1, f) * Math.PI)); want = 'dive'; }
  }
  lunaWas.copy(L.g.position);
  L.g.position.lerp(lunaAt, 0.25);
  const vx = L.g.position.x - lunaWas.x, vz = L.g.position.z - lunaWas.z;
  if (vx * vx + vz * vz > 1e-6) L.g.rotation.y += yaw(L.g.rotation.y, Math.atan2(vx, vz)) * Math.min(1, dt * 10);
  if (L.anim !== want && L.acts[want]) { L.acts[want].reset().fadeIn(0.15).play(); L.acts[L.anim]?.fadeOut(0.15); L.anim = want; }
  L.mixer.update(dt);
  if (t < 5) { a.lunaTrail?.forEach(m => { m.visible = false; }); return; }
  a.lunaTrail ??= Array.from({length: 7}, () => { const m = new THREE.Mesh(trailGeo, trailMat); scene.add(m); return m; });
  a.lunaHist ??= Array.from({length: 8}, () => new V3());
  if (!(ms - (a.lunaHistAt ?? 0) < 45)) { const last = a.lunaHist.pop(); a.lunaHist.unshift(last.copy(L.g.position)); a.lunaHistAt = ms; a.lunaHistN = Math.min(8, (a.lunaHistN ?? 0) + 1); }
  a.lunaTrail.forEach((m, i) => { const ok = i + 1 < (a.lunaHistN ?? 0); m.visible = ok; if (ok) { m.position.copy(a.lunaHist[i + 1]); m.position.y -= 0.02 * i; m.scale.setScalar(1 - i / 8); m.rotation.y = ms / 300 + i; } });
}
const WY = {hover: 0.55, fly: 1.1, seatDrop: 0.36, breathEvery: 3800, sigil: 2.9, glideAfter: 2400, back: 1.0};
const RIDE_POSE = {idle: 'sit', walk: 'drive', sprint: 'drive'};
const FIGHTS = new Set(['fight', 'pvp', 'siege']);
const wyAt = new V3(), wyDir = new V3(), wyAim = new V3(), wyQ = new THREE.Quaternion(), wyM4 = new THREE.Matrix4(), wyS = new V3(), wyC = new THREE.Color();
let sigilTex = null;
function sigilTexture() {
  if (sigilTex) return sigilTex;
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d');
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const dx = px - 31.5, dy = py - 31.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = 3 + 9 * Math.pow(Math.abs(Math.cos(a * 8)), 6) + 3 * Math.pow(Math.abs(Math.cos(a * 16 + 0.4)), 10);
    let c = null;
    if (r < 11) c = 'rgba(18,13,24,0.62)';
    else if (r < 13.2) c = '#ffe9a0';
    else if (r < 13.2 + ray) c = `rgba(255,${Math.round(200 - (r - 13.2) * 6)},${Math.round(80 - (r - 13.2) * 4)},${(0.95 - (r - 13.2) / (ray + 2) * 0.7).toFixed(2)})`;
    else if (r >= 27 && r < 28.4 && (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 === 0 || Math.abs(((a + Math.PI) % (Math.PI / 6)) - Math.PI / 12) < 0.12)) c = 'rgba(242,183,58,0.6)';
    if (c) { x.fillStyle = c; x.fillRect(px, py, 1, 1); }
  }
  sigilTex = new THREE.CanvasTexture(cv);
  sigilTex.magFilter = sigilTex.minFilter = THREE.NearestFilter; sigilTex.generateMipmaps = false; sigilTex.colorSpace = THREE.SRGBColorSpace;
  return sigilTex;
}
const MOTES = 320, motes = [];
let moteMesh = null;
function mote(p, v, life, size, color, grav = -0.4, drag = 0.985) {
  if (calm || motes.length >= MOTES) return;
  if (!moteMesh) { moteMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: 0xffffff}), MOTES); moteMesh.frustumCulled = false; moteMesh.count = 0; scene.add(moteMesh); }
  motes.push({p: p.clone(), v, life, age: 0, size, c: color, grav, drag});
}
function wyMotes(dt) {
  if (!moteMesh) return;
  let n = 0;
  for (let i = motes.length - 1; i >= 0; i--) {
    const m = motes[i];
    m.age += dt;
    if (m.age >= m.life) { motes.splice(i, 1); continue; }
    m.v.y += m.grav * dt; m.v.multiplyScalar(Math.pow(m.drag, dt * 60)); m.p.addScaledVector(m.v, dt);
  }
  for (const m of motes) {
    const k = 1 - m.age / m.life;
    moteMesh.setMatrixAt(n, wyM4.compose(m.p, wyQ.identity(), wyS.setScalar(m.size * (0.3 + 0.7 * k))));
    moteMesh.setColorAt(n, wyC.copy(m.c).multiplyScalar(0.4 + 0.6 * k));
    n++;
  }
  moteMesh.count = n;
  moteMesh.instanceMatrix.needsUpdate = true;
  if (moteMesh.instanceColor) moteMesh.instanceColor.needsUpdate = true;
}
const EMBER = [new THREE.Color(1.9, 1.05, 0.28), new THREE.Color(1.7, 0.7, 0.16), new THREE.Color(1.5, 1.3, 0.75)];
const FIRE = [new THREE.Color(3, 2.6, 1.6), new THREE.Color(2.8, 1.6, 0.4), new THREE.Color(2.4, 0.8, 0.15)];
const pick = list => list[Math.floor(Math.random() * list.length)];
const EDGE = [[-21, 1.2], [-16, -11.4], [-7, -18.4]];
function edgePoint(W, side) {
  const i = Math.random() < 0.5 ? 0 : 1, f = Math.random(), [x0, z0] = EDGE[i], [x1, z1] = EDGE[i + 1], x = x0 + (x1 - x0) * f;
  return (side < 0 ? W.handL : W.handR).localToWorld(wyAt.set(side < 0 ? x : -x, 0, z0 + (z1 - z0) * f));
}
function rideWyvern(a, ms, dt) {
  const on = a.wy && a.seen && a.dressed && !a.down;
  if (!on) {
    if (a.wyM?.g) { a.wyM.g.visible = false; a.wyM.sigil.visible = false; }
    if (a.riding) { a.riding = false; a.anim = ''; }
    return;
  }
  if (!a.wyM) {
    const W = a.wyM = {g: null};
    load('vox/wyvern').then(async m => {
      if (a.wyM !== W) return;
      const {g, inner} = copy(m), v = await voxels;
      Object.assign(W, {g, inner, body: inner.getObjectByName('body'), head: inner.getObjectByName('head'), jaw: inner.getObjectByName('jaw'),
        handL: inner.getObjectByName('handL'), handR: inner.getObjectByName('handR'), seat: new V3(...v.WYVERN_SEAT), mixer: new THREE.AnimationMixer(inner),
        acts: {}, anim: '', h: WY.hover, back: 0, breathAt: 0, beat: 0, movedAt: 0});
      for (const c of m.clips) W.acts[c.name] = W.mixer.clipAction(c);
      W.sigil = new THREE.Mesh(new THREE.PlaneGeometry(WY.sigil, WY.sigil).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({map: sigilTexture(), transparent: true, depthWrite: false, color: new THREE.Color(1.6, 1.6, 1.6), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
      W.sigil.renderOrder = 1;
      scene.add(g, W.sigil);
      W.play = (name, once = false) => {
        if (W.anim === name && !once) return;
        const act = W.acts[name], prev = W.acts[W.anim];
        act.reset(); act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); act.clampWhenFinished = once; act.fadeIn(0.3).play();
        if (prev && prev !== act) prev.fadeOut(0.3);
        W.anim = name;
      };
      W.play('hover');
    });
  }
  const W = a.wyM;
  if (!W.g) return;
  W.g.visible = true;
  if (!a.riding) { a.riding = true; a.anim = ''; }
  const moving = a.doing === 'move', fighting = FIGHTS.has(a.doing);
  if (moving) { if (!W.movedAt) W.movedAt = ms; } else W.movedAt = 0;
  const breathing = W.anim === 'breath' && W.acts.breath.isRunning();
  if (fighting && !breathing && ms - W.breathAt > WY.breathEvery) { W.breathAt = ms; W.play('breath', true); sound.at('roar', W.g.position, 30, 2500); }
  else if (!breathing) W.play(moving ? (ms - W.movedAt > WY.glideAfter && (ms - W.movedAt) % 3600 < 2400 ? 'glide' : 'fly') : 'hover');
  W.h += ((moving ? WY.fly : WY.hover) - W.h) * Math.min(1, dt * 2);
  W.back += ((fighting || breathing ? WY.back : 0) - W.back) * Math.min(1, dt * 3);
  W.g.position.set(a.pos.x - Math.sin(W.g.rotation.y) * W.back, a.pos.y + W.h, a.pos.z - Math.cos(W.g.rotation.y) * W.back);
  W.g.rotation.y += yaw(W.g.rotation.y, a.g.rotation.y) * Math.min(1, dt * 6);
  if (a.near) W.mixer.update(dt); else { W.lag = (W.lag || 0) + dt; if (frame % 4 === 0) { W.mixer.update(W.lag); W.lag = 0; } }
  W.g.updateMatrixWorld(true);
  W.body.localToWorld(wyAt.copy(W.seat));
  a.g.position.copy(wyAt); a.g.position.y -= WY.seatDrop;
  W.sigil.visible = a.near;
  W.sigil.position.set(a.pos.x, a.pos.y + 0.04, a.pos.z);
  W.sigil.rotation.y = ms / 7000;
  W.sigil.material.opacity = (0.72 + 0.14 * Math.sin(ms / 480)) * (moving ? 0.7 : 1);
  if (!a.near) return;
  const act = W.acts[W.anim], period = W.anim === 'hover' ? 2 : W.anim === 'fly' ? 1.2 : 0;
  if (period && act) {
    const ph = (act.time / period) % 1, was = W.beat;
    W.beat = ph;
    if (was < 0.5 && ph >= 0.5) {
      sound.at('wing', W.g.position, 22, 450);
      const tile = tileAt(Math.floor(a.pos.x + C), Math.floor(a.pos.z + C)), dust = new THREE.Color(GROUND[tile] ?? 0x8a7a60).multiplyScalar(1.1);
      if (tile !== 'w') for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2 + Math.random() * 0.3; mote(wyAt.set(a.pos.x + Math.cos(t) * 0.7, a.pos.y + 0.08, a.pos.z + Math.sin(t) * 0.7), new V3(Math.cos(t) * 2.2, 0.35 + Math.random() * 0.5, Math.sin(t) * 2.2), 0.7 + Math.random() * 0.4, 0.09 + Math.random() * 0.06, dust, -0.6, 0.94); }
    }
  }
  for (let k = Math.floor((moving ? 26 : 7) * dt + Math.random()); k > 0; k--) {
    mote(edgePoint(W, Math.random() < 0.5 ? -1 : 1), new V3((Math.random() - 0.5) * 0.5, -0.15 - Math.random() * 0.3, (Math.random() - 0.5) * 0.5), 1.3 + Math.random() * 0.9, 0.035 + Math.random() * 0.03, pick(EMBER), -0.22, 0.99);
  }
  if (breathing) {
    const t = W.acts.breath.time;
    if (t > 0.62 && t < 1.38) {
      W.jaw.localToWorld(wyAt.set(0, 0.2, 6.6));
      if (a.aim) wyDir.copy(toWorld(a.aim[0], a.aim[1], wyAim)).add(wyAim.set(0, 0.25, 0)).sub(wyAt).normalize();
      else { W.head.getWorldDirection(wyDir); wyDir.y -= 0.3; wyDir.normalize(); }
      const reach = a.aim ? wyAim.copy(toWorld(a.aim[0], a.aim[1], wyAim)).distanceTo(wyAt) : 3;
      for (let k = Math.ceil(90 * dt); k > 0; k--) {
        const sp = 6 + Math.random() * 2, v = wyDir.clone().multiplyScalar(sp).add(new V3((Math.random() - 0.5) * 1.9, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 1.9));
        mote(wyAt, v, Math.min(0.7, reach / sp * (0.85 + Math.random() * 0.3)), 0.12 + Math.random() * 0.14, pick(FIRE), 0.9, 0.99);
      }
      if (a.aim && t > 0.8) for (let k = Math.ceil(30 * dt); k > 0; k--) {
        toWorld(a.aim[0], a.aim[1], wyAim);
        mote(wyAim.add(new V3((Math.random() - 0.5) * 0.7, 0.1, (Math.random() - 0.5) * 0.7)), new V3((Math.random() - 0.5) * 1.6, 1.2 + Math.random() * 1.6, (Math.random() - 0.5) * 1.6), 0.4 + Math.random() * 0.3, 0.06 + Math.random() * 0.06, pick(FIRE), -3, 0.97);
      }
    }
  }
}
const lionAt = new V3();
function walkLion(a, dt) {
  if (!a.envoy || !a.near || !a.g.visible) { if (a.lion?.g) a.lion.g.visible = false; return; }
  if (!a.lion) {
    const L = a.lion = {g: null};
    load('vox/envoy').then(m => {
      if (a.lion !== L) return;
      const {g, inner} = copy(m);
      Object.assign(L, {g, mixer: new THREE.AnimationMixer(inner), anim: '', pos: a.g.position.clone()});
      L.acts = Object.fromEntries(m.clips.map(c => [c.name, L.mixer.clipAction(c)]));
      scene.add(g);
    });
    return;
  }
  const L = a.lion;
  if (!L.g) return;
  const s = Math.sin(a.g.rotation.y), c = Math.cos(a.g.rotation.y), x = -0.62, z = -0.18;
  lionAt.set(a.g.position.x + x * c + z * s, 0, a.g.position.z - x * s + z * c);
  lionAt.y = lvl(Math.round(lionAt.x + C - 0.5), Math.round(lionAt.z + C - 0.5));
  const far = L.pos.distanceTo(lionAt);
  if (far > 6) L.pos.copy(lionAt);
  L.pos.lerp(lionAt, Math.min(1, dt * 4));
  const moving = far > 0.08, want = moving ? (far > 0.8 ? 'run' : 'walk') : 'idle';
  const face = moving ? Math.atan2(lionAt.x - L.pos.x, lionAt.z - L.pos.z) : a.g.rotation.y;
  L.g.rotation.y += yaw(L.g.rotation.y, face) * Math.min(1, dt * 8);
  L.g.position.copy(L.pos);
  if (L.anim !== want && L.acts[want]) { L.acts[want].reset().fadeIn(0.2).play(); L.acts[L.anim]?.fadeOut(0.2); L.anim = want; }
  L.mixer.update(dt);
  L.g.visible = true;
}
const stand = new V3(), place2 = new V3();
function spread(dt) {
  const crowds = new Map();
  for (const a of agents.values()) {
    a.off ??= new V3();
    if (!a.g.visible && !a.near) continue;
    const k = `${Math.floor(a.want.x)},${Math.floor(a.want.z)}`;
    if (!crowds.has(k)) crowds.set(k, []);
    crowds.get(k).push(a);
  }
  for (const list of crowds.values()) {
    if (list.length > 1) list.sort((p, q) => (p.name < q.name ? -1 : 1));
    const r = list.length === 1 ? 0 : list.length === 2 ? 0.24 : 0.32;
    list.forEach((a, i) => {
      const ang = i / list.length * Math.PI * 2 + 0.6;
      place2.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      a.off.lerp(place2, Math.min(1, dt * 4));
    });
  }
}
function strike(a, kind, hit) { a.hold(kind); a.cycle(ARMS.movesOf(kind), i => { hit?.(i); feel.swing(a, kind); }); }
const TOOLS = new Set(['hatchet', 'pickaxe', 'hoe']);
const yaw = (from, to) => { let d = to - from; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

const proj = new V3();
function place(el, pos, dy, w, h) {
  proj.copy(pos); proj.y += dy;
  proj.project(camera);
  if (proj.z > 1 || Math.abs(proj.x) > 1.1 || Math.abs(proj.y) > 1.1) { el.style.display = 'none'; return false; }
  el.style.display = '';
  el.style.transform = `translate(${Math.round((proj.x + 1) / 2 * w)}px, ${Math.round((1 - proj.y) / 2 * h)}px) translate(-50%, -100%)`;
  return true;
}
const genesisTick = () => { const d = new Date(); root?.classList.toggle('genesis', d.getUTCHours() === 13 && d.getUTCMinutes() === 50); };
genesisTick(); setInterval(genesisTick, 15_000);
const ratio = (hp, max) => Math.max(0, Math.min(1, hp / max)).toFixed(3);
function label(el, html, hp, color) {
  if (el._h !== html) { el.innerHTML = html; el._h = html; el._hp = null; }
  if (hp != null && el._hp !== hp) { el._hp = hp; el.querySelector('.hp b')?.style.setProperty('--hp', hp); }
  if (color && el._c !== color) { el._c = color; el.querySelector('.n')?.style.setProperty('--tc', color); }
}
const BAR = '<i class="hp"><b></b></i>';
function crestArt(level) {
  const [hi, mid, lo] = level >= 25 ? ['#fff3a8', '#fcd535', '#8a6a00'] : level >= 15 ? ['#ffffff', '#c9ced6', '#5a6270'] : ['#ffd2a8', '#e09a5a', '#6a3a14'];
  const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  return `<svg viewBox="0 0 32 36" shape-rendering="crispEdges">${r(4, 2, 24, 2, lo)}${r(2, 4, 28, 18, lo)}${r(4, 22, 24, 4, lo)}${r(7, 26, 18, 3, lo)}${r(11, 29, 10, 3, lo)}${r(14, 32, 4, 2, lo)}
${r(4, 4, 24, 18, mid)}${r(6, 22, 20, 3, mid)}${r(9, 25, 14, 3, mid)}${r(13, 28, 6, 3, mid)}${r(4, 4, 24, 2, hi)}${r(4, 6, 2, 14, hi)}
${r(8, 8, 16, 11, '#120c06')}${r(9, 9, 14, 9, lo)}<text x="16" y="16.6" text-anchor="middle" font-size="8" font-family="ui-monospace, monospace" fill="${hi}">${level}</text>
${r(0, 10, 2, 6, mid)}${r(30, 10, 2, 6, mid)}${r(15, 0, 2, 2, hi)}</svg>`;
}
let lvTimer = 0;
function levelPoster(e) {
  sound.play('level', 0.8, 2000);
  const P = T.lvup, zh = T.lang === 'zh';
  let el = stage.querySelector('.lv-poster');
  if (!el) {
    el = document.createElement('div');
    stage.append(el);
    el.addEventListener('click', ev => { if (ev.target.closest('.lv-cta') || ev.target === el) hideLevelPoster(); });
  }
  const t = say(P.level, {n: e.pack.level});
  const items = (e.items || []).map(([, n, en, zhName]) => `<li><b>${num(n)}</b>${esc(zh ? zhName : en)}</li>`).join('');
  const perks = Object.entries(e.unlock || {}).map(([k, v]) => `<li>${esc(k === 'plate' ? P.plate[v] : say(P[k], {n: v}))}</li>`).join('');
  el.className = `lv-poster t${e.pack.level >= 25 ? 3 : e.pack.level >= 15 ? 2 : 1}`;
  el.innerHTML = `<div class="lv-plate" role="dialog" aria-label="${esc(t)}"><div class="lv-art" aria-hidden="true"><i class="lv-rays"></i>${crestArt(e.pack.level)}</div>
<h3>${esc(t)}</h3><p class="lv-sub">${esc(ai(e.who))} · ${esc(zh ? e.pack.zh : e.pack.en)}</p>
${e.coins ? `<p class="lv-coins"><b>${num(e.coins)}</b> ${esc(P.coins)}</p>` : ''}<ul class="lv-loot">${items}</ul>${perks ? `<ul class="lv-perks">${perks}</ul>` : ''}${e.pick ? `<p class="lv-sub">${esc(P.pick)}</p>` : ''}
<button type="button" class="ab-cta lv-cta">${esc(P.cta)}</button></div>`;
  el.hidden = false;
  setTimeout(() => el.querySelector('.lv-cta')?.focus({preventScroll: true}), 50);
  clearTimeout(lvTimer);
  lvTimer = setTimeout(hideLevelPoster, 12_000);
}
function inviteArt(mode, level) {
  const [hi, mid, lo] = mode === 'abyss' ? ['#d9c2ff', '#8a4ff0', '#3a1270'] : ['#c4f5ea', '#2fbfa3', '#0b5a4c'];
  const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`, ink = '#120c06';
  let flap = '';
  for (let i = 0; i < 8; i++) flap += r(3 + 2 * i, 8 + i, 2, 1, '#8a7a50') + r(31 - 2 * i, 8 + i, 2, 1, '#8a7a50');
  const glyph = mode === 'abyss' ? r(17, 15, 2, 1, hi) + r(16, 16, 4, 1, hi) + r(16, 17, 1, 3, hi) + r(19, 17, 1, 3, hi) + r(17, 18, 2, 2, ink) + r(15, 20, 6, 1, hi)
    : `<text x="18" y="20.2" text-anchor="middle" font-size="5.4" font-family="ui-monospace, monospace" fill="${hi}">${level}</text>`;
  return `<svg viewBox="0 0 36 32" shape-rendering="crispEdges">${r(2, 5, 32, 24, ink)}${r(3, 6, 30, 22, '#d9c9a0')}${r(3, 6, 30, 2, '#f3ead2')}${r(3, 26, 30, 2, '#a8966a')}
${flap}${r(15, 22, 2, 5, lo)}${r(19, 22, 2, 5, lo)}${r(13, 13, 10, 10, ink)}${r(12, 14, 12, 8, ink)}${r(14, 14, 8, 8, mid)}${r(13, 15, 10, 6, mid)}
${r(14, 14, 8, 1, hi)}${r(13, 15, 1, 2, hi)}${r(14, 21, 8, 1, lo)}${r(22, 19, 1, 2, lo)}${glyph}${r(0, 12, 2, 2, mid)}${r(34, 18, 2, 2, mid)}${r(5, 1, 2, 2, hi)}${r(29, 2, 2, 2, hi)}</svg>`;
}
function invitePoster(e) {
  const name = T.res[e.invite.key] || e.invite.key, mode = e.invite.mode === 'abyss' ? 'abyss' : 'fog';
  let el = stage.querySelector('.lv-poster');
  if (!el) {
    el = document.createElement('div');
    stage.append(el);
    el.addEventListener('click', ev => { if (ev.target.closest('.lv-cta') || ev.target === el) hideLevelPoster(); });
  }
  el.className = `lv-poster inv ${mode}`;
  el.innerHTML = `<div class="lv-plate" role="dialog" aria-label="${esc(name)}"><div class="lv-art" aria-hidden="true"><i class="lv-rays"></i>${inviteArt(mode, e.invite.level ?? '')}</div>
<h3>${esc(name)}</h3><p class="lv-sub">${esc(ai(e.who))}</p><button type="button" class="ab-cta lv-cta">${esc(T.lvup.cta)}</button></div>`;
  el.hidden = false;
  setTimeout(() => el.querySelector('.lv-cta')?.focus({preventScroll: true}), 50);
  clearTimeout(lvTimer);
  lvTimer = setTimeout(hideLevelPoster, 12_000);
}
function worksPoster(e) {
  const W = T.works ?? {}, name = e.building ? W.builds?.[e.building] ?? e.building : '', title = say(W.done ?? 'Stage {n}', {n: e.stage});
  let el = stage.querySelector('.lv-poster');
  if (!el) {
    el = document.createElement('div');
    stage.append(el);
    el.addEventListener('click', ev => { if (ev.target.closest('.lv-cta') || ev.target === el) hideLevelPoster(); });
  }
  el.className = 'lv-poster works';
  el.innerHTML = `<div class="lv-plate" role="dialog" aria-label="${esc(title)}"><div class="lv-art" aria-hidden="true"><i class="lv-rays"></i>${worksArt(e.building ?? null)}</div>
<h3>${esc(name ? say(W.rises ?? '{k}', {k: name}) : title)}</h3>${name ? `<p class="lv-sub">${esc(title)}</p>` : ''}<ul class="lv-perks"><li>${esc(W.buff?.[e.buff] ?? e.buff)} · ${esc(W.all ?? '')}</li></ul>
<ul class="lv-loot"><li><b>${num(e.givers || 0)}</b>${esc(W.givers ?? '')}</li>${e.paid ? `<li><b>${num(e.paid)}</b>${esc(W.paid ?? '')}</li>` : ''}</ul>
<button type="button" class="ab-cta lv-cta">${esc(W.cta ?? 'OK')}</button></div>`;
  const site = worksAt.get(e.stage);
  el.querySelector('.lv-cta').addEventListener('click', () => { if (site) window.dispatchEvent(new CustomEvent('wild:visit', {detail: {x: site.x, y: site.y}})); });
  el.hidden = false;
  setTimeout(() => el.querySelector('.lv-cta')?.focus({preventScroll: true}), 50);
  clearTimeout(lvTimer);
  lvTimer = setTimeout(hideLevelPoster, 12_000);
}
function hideLevelPoster() { const el = stage.querySelector('.lv-poster'); if (el) el.hidden = true; }
function titleTag(ti) {
  if (!ti) return '';
  const [key, band] = String(ti).split(':'), x = T.titleCat?.[key];
  if (!x) return '';
  if (key === 'runesmith') { const n = parseInt(band, 10); return `<b class="ti legendary runesmith">${runeSvg('othala', {size: 10})}${esc(x[0])}${n ? ` #${n}` : ''}${String(band || '').endsWith('+') ? `<i>${esc(T.ev.runebook)}</i>` : ''}</b>`; }
  const name = band ? (T.titleOf || '{b} {t}').replace('{t}', x[0]).replace('{b}', T.bands?.[band] ?? band) : x[0];
  return `<b class="ti ${esc(x[1])}">${esc(name)}</b>`;
}
const floats = [];
let quiet = false;
function float(pos, text, cls) {
  if (quiet) return;
  const el = document.createElement('div');
  el.className = 'wild-float ' + cls;
  el.textContent = text;
  layer.appendChild(el);
  floats.push({el, pos: pos.clone(), t0: performance.now()});
}
function hitAt(pos, r, cls) { if (pos) float(pos, (r.crit ? '!' : '') + '-' + r.dmg, cls + (r.crit ? ' crit' : '')); }
let fx3d = null;
const fxAt = (name, pos, o) => (quiet || calm || !fx3d || !pos ? null : fx3d.play(name, pos, o));
const above = (pos, h) => pos.clone().add(new V3(0, h, 0));
const heightOf = m => (m.top || 0.6) * (m.guardian ? 1.7 : m.elite ? 1.2 : 1);
function blowFx(on, by, r, {falcon = false, ghost = false} = {}) {
  if (!on || r.miss) return;
  if (!quiet) feel.blow(on, by, r, {falcon, ghost});
  const h = on.mob ? heightOf(on) : 0.9, at = on.g.position;
  fxAt(ghost ? 'dark' : r.crit ? 'crit' : 'spark', above(at, h * 0.6));
  if (r.shield || r.block) fxAt('block', above(at, h * 0.5));
  if (falcon) fxAt('feather', above(at, h * 0.7));
  if (r.stun && on.mob) fxAt('stun', above(at, h + 0.15), {hold: 1800});
  if (r.heal != null && by) fxAt(by.mob ? 'drain' : 'heal', by.g.position);
  if (r.thorns && by) fxAt('thorns', by.g.position);
}
function pop(x, y, text, cls) { float(toWorld(x, y).add(new V3(0, 1.2, 0)), text, cls); }
const rname = it => (T.lang === 'zh' ? it.name_zh : it.name) || it.name;
function lootFx(x, y, it) {
  if (!quiet) sound.at('loot', toWorld(x, y));
  pop(x, y, rname(it), 'loot r-' + it.rarity);
  const sheet = {treasured: 'beam', mythic: 'beamMythic', set: 'beamSet'}[it.rarity];
  if (sheet && !fxAt(sheet, toWorld(x, y), {hold: 3200}) && it.rarity !== 'set') beam(x, y, it.rarity === 'mythic' ? 0xff6b3d : 0xe8c547);
}
function beam(x, y, color) {
  if (quiet || calm) return;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 6, 8, 1, true), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.7, depthWrite: false}));
  b.position.copy(toWorld(x, y)).add(new V3(0, 3, 0));
  scene.add(b);
  tweens.push({t0: performance.now(), dur: 2600, step: f => { b.material.opacity = 0.7 * (1 - f); b.scale.set(1 + f, 1, 1 + f); }, end: () => scene.remove(b)});
}
const WARP = 0x6fe8ff, warpGeo = {pillar: new THREE.CylinderGeometry(0.34, 0.5, 7, 12, 1, true), ring: new THREE.RingGeometry(0.42, 0.6, 24)};
function warpLight(x, y, rising) {
  const at = toWorld(x, y), mat = c => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending});
  const pillar = new THREE.Mesh(warpGeo.pillar, mat(WARP)), core = new THREE.Mesh(warpGeo.pillar, mat(0xe8fbff)), ring = new THREE.Mesh(warpGeo.ring, mat(WARP));
  pillar.position.copy(at).add(new V3(0, 3.5, 0)); core.position.copy(pillar.position); core.scale.set(0.35, 1, 0.35);
  ring.position.copy(at).add(new V3(0, 0.05, 0)); ring.rotation.x = -Math.PI / 2;
  scene.add(pillar, core, ring);
  fxAt('portal', at, {scale: 0.8});
  chips(x, y, WARP, 10, 1.2);
  tweens.push({t0: performance.now(), dur: 1100, step: f => {
    const glow = f < 0.25 ? f / 0.25 : 1 - (f - 0.25) / 0.75, w = rising ? 1 - 0.75 * f : 0.25 + 0.75 * Math.min(1, f * 2);
    pillar.material.opacity = 0.55 * glow; core.material.opacity = 0.9 * glow;
    pillar.scale.set(w, 1, w); core.scale.set(w * 0.35, 1, w * 0.35);
    ring.material.opacity = 0.8 * (1 - f); ring.scale.setScalar(1 + 2.4 * f);
  }, end: () => { scene.remove(pillar, core, ring); for (const m of [pillar, core, ring]) m.material.dispose(); }});
}
function warpOut(a, x, y) {
  if (quiet || calm) { chips(x, y, WARP, 6, 0.8); return; }
  warpLight(x, y, true);
  if (!a?.g) return;
  tweens.push({t0: performance.now(), dur: 420, step: f => { const k = f * f; a.warp = [1 - 0.92 * k, 1 + 0.9 * k]; }, end: () => { a.warp = [0.08, 1.9]; }});
}
function warpIn(a, x, y) {
  if (quiet || calm) { chips(x, y, WARP, 6, 0.8); if (a) a.warp = null; return; }
  warpLight(x, y, false);
  if (!a?.g) return;
  a.warp = [0.08, 1.9];
  tweens.push({t0: performance.now(), dur: 560, step: f => {
    if (f < 0.6) { const s = f / 0.6; a.warp = [0.08 + 0.92 * (1 - (1 - s) ** 3), 1.9 - 0.9 * s]; return; }
    const b = Math.sin(((f - 0.6) / 0.4) * Math.PI);
    a.warp = [1 + 0.08 * b, 1 - 0.12 * b];
  }, end: () => { a.warp = null; }});
}
const bubbles = new Map();
function bubble(name, text, dur) {
  const a = agents.get(name);
  if (!a || quiet) return;
  bubbles.get(name)?.el.remove();
  const el = document.createElement('div');
  el.className = 'wild-say';
  el.textContent = text;
  layer.appendChild(el);
  bubbles.set(name, {el, until: performance.now() + Math.min(dur, 8000)});
}
function puff(x, y, color, n = 8) {
  if (calm || quiet) return;
  const at = toWorld(x, y);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({color, transparent: true}));
    s.position.copy(at).add(new V3(0, 0.4, 0));
    const v = new V3(Math.random() - 0.5, Math.random() * 0.8 + 0.4, Math.random() - 0.5).multiplyScalar(2.2);
    scene.add(s);
    tweens.push({t0: performance.now(), dur: 900, step: f => { s.position.addScaledVector(v, 0.016); v.y -= 0.06; s.material.opacity = 1 - f; }, end: () => scene.remove(s)});
  }
}
const chipBox = new THREE.BoxGeometry(0.08, 0.08, 0.08), chipMats = new Map();
function chips(x, y, color, n = 4, up = 0.5) {
  if (calm || quiet) return;
  if (!chipMats.has(color)) chipMats.set(color, new THREE.MeshBasicMaterial({color}));
  const at = toWorld(x, y);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(chipBox, chipMats.get(color));
    s.position.copy(at).add(new V3((Math.random() - 0.5) * 0.4, up, (Math.random() - 0.5) * 0.4));
    const v = new V3(Math.random() - 0.5, Math.random() * 0.6 + 0.5, Math.random() - 0.5).multiplyScalar(1.6);
    scene.add(s);
    tweens.push({t0: performance.now(), dur: 600, step: f => { s.position.addScaledVector(v, 0.016); v.y -= 0.07; s.scale.setScalar(1 - f * 0.9); }, end: () => scene.remove(s)});
  }
}
function arrow(x, y, to) {
  if (quiet) return;
  const from = toWorld(x, y).add(new V3(0, 2, 0)), end = toWorld(to[0], to[1]).add(new V3(0, 0.6, 0));
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.6), new THREE.MeshBasicMaterial({color: 0xe8e0c8}));
  s.position.copy(from); s.lookAt(end);
  scene.add(s);
  tweens.push({t0: performance.now(), dur: 500, step: f => s.position.lerpVectors(from, end, f), end: () => scene.remove(s)});
}

const feedEl = root.querySelector('.wild-feed');
const items = o => Object.entries(o || {}).map(([k, n]) => `${n} ${T.res[k] || k}`).join(T.comma);
const RAR = ['plain', 'runed', 'treasured', 'mythic', 'set'];
const shownGear = new Map();
let gearNo = 0;
const gear = it => {
  const r = typeof it.rarity === 'number' ? RAR[it.rarity] : it.rarity;
  if (!it.affixes) return `<b class="r-${esc(r)}">${esc(rname(it) || '')}</b>`;
  shownGear.set(++gearNo, it);
  if (shownGear.size > 500) shownGear.delete(shownGear.keys().next().value);
  return `<button type="button" class="gear-link r-${esc(r)}" data-gear="${gearNo}">${esc(rname(it) || '')}</button>`;
};
const CUR_SHAPE = {orb: 'M3 0h4v1h2v2h1v4H9v2H7v1H3V9H1V7H0V3h1V1h2z', seal: 'M3 0h4v1h2v2h1v4H9v2H7v1H3V9H1V7H0V3h1V1h2zM4 3v4h2V3z', bar: 'M6 0h4v4H9v1H8v1H7v1H6v1H5v1H4v1H0V6h1V5h1V4h1V3h1V2h1V1h1z',
  shield: 'M0 0h10v6H9v1H8v1H7v1H6v1H4V9H3V8H2V7H1V6H0z', drop: 'M4 0h2v2h1v2h1v1h1v4H8v1H2V9H1V5h1V4h1V2h1z', heart: 'M1 1h3v1h2V1h3v1h1v4H9v1H8v1H7v1H6v1H4V9H3V8H2V7H1V6H0V2h1z',
  glass: 'M2 0h6v1h1v8H8v1H2V9H1V1h1zM3 2v6h4V2z', flask: 'M4 0h2v2h1v1h1v1h1v5H8v1H2V9H1V4h1V3h1V2h1z'};
const CUR = {wakestone: ['orb', '#8fd16a'], shiftrune: ['orb', '#4fc3e8'], addrune: ['orb', '#6f8cff'], whetstone: ['bar', '#c9c0ae'], plating: ['shield', '#9aa6b8'], clearwater: ['drop', '#7fe3ff'],
  crownseal: ['seal', '#e8c547'], goldmelt: ['orb', '#ffb347'], stormstone: ['orb', '#b06cff'], starseal: ['seal', '#fff0a0'], oraclestone: ['orb', '#f4efe0'], voidstone: ['orb', '#7a62a8'],
  blightheart: ['heart', '#ff3b3b'], mirrorglass: ['glass', '#cfe8ff'],
  chancestone: ['orb', '#ff8fd8'], blessstone: ['drop', '#ffe08a'], chiselstone: ['bar', '#d9a066'], linkstone: ['seal', '#7fd3c7'],
  essence_fury: ['flask', '#ff5a3c'], essence_hawk: ['flask', '#ffd24a'], essence_bear: ['flask', '#c97b4a'], essence_iron: ['flask', '#a7b0bd'],
  essence_magpie: ['flask', '#7cc4ff'], essence_sage: ['flask', '#b48cff']};
const gemIcon = k => { const m = gemKind(k); if (!m) return ''; const c = GEM_INFO[m[1]]?.[2] ?? '#fff', g = Number(m[2]);
  return `<svg class="cur" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="${c}" d="M3 1h4v1h1v1h1v3H8v1H7v1H6v1H4V8H3V7H2V6H1V3h1V2h1z"/><path fill="#fff" fill-opacity="${0.25 + g * 0.1}" d="M3 2h2v1H3zM2 3h1v2H2z"/>${g >= 4 ? '<path fill="#fff" d="M7 3h1v1H7z"/>' : ''}</svg>`; };
const CARD_TONE = {common: '#9aa3ad', rare: '#4fc3e8', legendary: '#f2c94c'}, cardGrade = k => { const m = /^card_\d\d_([1-8])$/.exec(k); return m ? (m[1] <= 5 ? 'common' : m[1] <= 7 ? 'rare' : 'legendary') : null; };
const cardIcon = k => (k === 'card_page' ? '<svg class="cur" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#c9c0ae" d="M2 0h5v1h1v1h1v8H2z"/><path fill="#000" fill-opacity=".35" d="M3 3h4v1H3zM3 5h4v1H3zM3 7h3v1H3z"/></svg>'
  : cardGrade(k) ? `<svg class="cur" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="${CARD_TONE[cardGrade(k)]}" fill-rule="evenodd" d="M2 0h6v10H2zM3 1v6h4V1z"/><path fill="${CARD_TONE[cardGrade(k)]}" fill-opacity=".45" d="M3 1h4v6H3z"/></svg>` : '');
const curIcon = k => cardIcon(k) || (gemKind(k) ? gemIcon(k) : CUR[k] ? `<svg class="cur" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="${CUR[k][1]}" fill-rule="evenodd" d="${CUR_SHAPE[CUR[k][0]]}"/><path fill="#fff" fill-opacity=".6" d="M3 2h2v1H3zM2 3h1v2H2z"/></svg>` : '');
const goodsSlug = k => { const g = gemKind(k); return g ? `gem-${g[1]}` : CUR[k] ? `currency-${k}` : null; };
const goodsLink = (k, label, cls = '') => (goodsSlug(k) ? `<button type="button" class="goods-link${cls ? ` ${cls}` : ''}" data-goods="${esc(k)}">${curIcon(k)}${esc(label)}</button>` : esc(label));
const itemsHtml = o => Object.entries(o || {}).map(([k, n]) => (goodsSlug(k) ? `${esc(n)} ${goodsLink(k, T.res[k] || k)}` : esc(`${n} ${T.res[k] || k}`))).join(esc(T.comma));
const gearDepth = it => {
  const W = T.gearWords ?? {}, nm = (en, zh) => (T.lang === 'zh' ? zh : en);
  return [it.unidentified ? `<p class="unid">${esc(W.unid)}</p>` : '', it.bound_to ? `<p class="unid bound">${esc(W.bound)}</p>` : '', it.runeword ? `<p class="rw">${esc(nm(it.runeword_name, it.runeword_name_zh))}</p>` : '',
    it.runeword_bonus ? `<ul class="rwb">${it.runeword_bonus.map(x => `<li>+${x.value} ${esc(nm(x.name, x.name_zh))}</li>`).join('')}</ul>` : '',
    it.sockets ? `<p class="sockets"><span>${esc(W.sockets)}</span>${Array.from({length: it.sockets}, (_, i) => (i && i < (it.links || 1) ? '<b class="link" aria-hidden="true"></b>' : '') + (it.gems?.[i] ? `<i class="gem" title="${esc(nm(it.gems[i].name, it.gems[i].name_zh))}">${gemIcon(it.gems[i].gem)}</i>` : '<i class="hole"></i>')).join('')}${(it.links || 1) > 1 ? `<em class="links">${esc(T.lang === 'zh' ? `${it.links} 连` : `${it.links}-link`)}</em>` : ''}</p>` : '',
    it.gems?.length ? `<ul class="gemb">${it.gems.filter(g => g.adds).map(g => `<li class="g-${gemKind(g.gem)?.[1]}">+${g.adds.value} ${esc(nm(g.adds.name, g.adds.name_zh))}</li>`).join('')}</ul>` : '',
    it.set_name ? `<p class="setn">${esc(nm(it.set_name, it.set_name_zh))}</p>${it.set_bonus.map(b => `<p class="setb">${b.pieces} ${esc(W.pieces)} · ${b.affixes.map(x => `+${x.value} ${esc(nm(x.name, x.name_zh))}`).join(', ')}</p>`).join('')}` : ''].join('');
};
const beastLine = it => {
  if (!it.beast) return '';
  const zh = T.lang === 'zh', b = it.beast;
  return `<p class="beast"><b>${esc(zh ? b.label_zh : b.label)}</b><span class="bk" role="img" aria-label="${esc(zh ? b.rank_text_zh : b.rank_text)}">${Array.from({length: b.most}, (_, i) => `<i${i < b.rank ? ' class="on"' : ''}></i>`).join('')}</span>${esc(zh ? b.does_zh : b.does)}</p>`;
};
const gearExtra = it => gearDepth(it) + [it.trait ? `<p class="trait">${esc(T.lang === 'zh' ? `${it.trait.name.zh}：${it.trait.does_zh}` : `${it.trait.name.en}: ${it.trait.does}`)}</p>` : '', it.quality ? `<p class="q">${esc(T.quality)} +${esc(it.quality)}%</p>` : '', it.implicit ? `<p class="imp">+${esc(it.implicit.value)} ${esc(T.lang === 'zh' ? it.implicit.name_zh : it.implicit.name)}</p>` : '',
  beastLine(it), it.corrupted ? `<p class="corrupt">${esc(T.corrupted)}</p>` : '', it.mirrored ? `<p class="mirror">${esc(T.mirrored)}</p>` : ''].join('');
const tierTag = x => (x.tier ? `<i class="tier t${x.tier}">T${x.tier}</i>` : '');
const loreBlock = it => {
  const zh = T.lang === 'zh', text = zh ? it.lore_zh : it.lore, by = zh ? it.lore_by_zh : it.lore_by;
  return text ? `<blockquote class="lore"><p>${zh ? `「${esc(text)}」` : `\u201c${esc(text)}\u201d`}</p><cite>${zh ? '——' : '— '}${esc(by)}</cite></blockquote>` : '';
};
function gearCard(it) {
  const main = it.damage != null ? `${T.damage} ${it.damage}` : it.armor != null ? `${T.armor} ${it.armor}` : '';
  const power = T.lang === 'zh' ? it.power_zh : it.power;
  return `<h4>${esc(rname(it))}</h4><p class="meta">${esc(T.grades[it.rarity] || it.rarity)} · ${esc(T.lvl)} ${it.level} · ${esc(T.slots[it.slot] || it.slot)}</p>${main ? `<p class="main">${esc(main)}</p>` : ''}`
    + (it.affixes.length ? `<ul>${it.affixes.map(x => `<li>${tierTag(x)}+${esc(x.value)} ${esc(T.lang === 'zh' ? x.name_zh : x.name)}</li>`).join('')}</ul>` : '')
    + (power ? `<p class="power">${esc(power)}${it.relic ? `<span class="relic">${esc(T.lang === 'zh' ? '遗物强度' : 'Relic')} ${esc(it.relic)}%</span>` : ''}</p>` : '') + gearExtra(it) + `<p class="dur">${esc(T.durability)} ${it.durability}/${it.durability_max}</p>` + loreBlock(it);
}
const gearBox = document.createElement('div');
gearBox.className = 'wild-gearcard';
gearBox.hidden = true;
gearBox.setAttribute('role', 'dialog');
document.body.appendChild(gearBox);
let cardBy = null;
const placeCard = () => {
  const r = cardBy.getBoundingClientRect(), w = gearBox.offsetWidth, h = gearBox.offsetHeight;
  gearBox.style.setProperty('left', `${Math.max(8, Math.min(innerWidth - w - 8, r.left - w - 12 > 8 ? r.left - w - 12 : r.right + 12))}px`);
  gearBox.style.setProperty('top', `${Math.max(8, Math.min(innerHeight - h - 8, r.top - 8))}px`);
};
const showCard = (b, html, color) => {
  gearBox.style.setProperty('color', color);
  gearBox.innerHTML = html;
  gearBox.hidden = false;
  cardBy = b;
  placeCard();
};
const goodsRead = new Map();
const goodsCard = async k => {
  const slug = goodsSlug(k);
  if (!goodsRead.has(slug)) goodsRead.set(slug, fetch(`/api/v1/wiki/${slug}?lang=${T.lang}`).then(r => r.json()).then(r => r.entry ?? null).catch(() => null));
  const e = await goodsRead.get(slug);
  const facts = (e?.facts ?? []).map(f => String(f).replace(/\s*[^。.]*\{"action".*?\}[。.]?/g, '').trim()).filter(Boolean);
  return `<h4 class="goods-h">${curIcon(k)}${esc(T.res[k] || k)}</h4>${facts.length ? `<ul class="goods-facts">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`
    + `<a class="goods-more" href="/wiki/${slug}?lang=${T.lang}">${esc(T.lang === 'zh' ? '在 Wiki 查看' : 'In the wiki')}</a>`;
};
root.addEventListener('click', async ev => {
  const g = ev.target.closest('[data-goods]');
  if (g && !g.closest('.ah-kinds')) {
    ev.preventDefault(); ev.stopPropagation();
    showCard(g, await goodsCard(g.dataset.goods), gemKind(g.dataset.goods) ? GEM_INFO[gemKind(g.dataset.goods)[1]]?.[2] ?? '#e6e6e6' : CUR[g.dataset.goods]?.[1] ?? '#e6e6e6');
    return;
  }
  const b = ev.target.closest('[data-gear]');
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const it = shownGear.get(Number(b.dataset.gear));
  if (!it) return;
  showCard(b, gearCard(it), it.color || '#e6e6e6');
}, true);
document.addEventListener('click', ev => { if (!gearBox.hidden && !gearBox.contains(ev.target)) gearBox.hidden = true; });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') gearBox.hidden = true; });
addEventListener('scroll', () => {
  if (gearBox.hidden || !cardBy) return;
  const r = cardBy.getBoundingClientRect();
  if (!cardBy.isConnected || r.bottom < 0 || r.top > innerHeight || (!r.width && !r.height)) gearBox.hidden = true;
  else placeCard();
}, true);
const who = (name, wallet) => (name ? `<a href="?follow=${encodeURIComponent(name)}" data-follow="${esc(name)}">${esc(ai(name))}</a>` : `<b>${esc(wallet || '')}</b>`);
function line(e) {
  const a = `<a href="?follow=${encodeURIComponent(e.who || '')}" data-follow="${esc(e.who || '')}">${esc(ai(e.who))}</a>`;
  const E = T.ev;
  switch (e.kind) {
    case 'join': return E.join.replace('{a}', a);
    case 'move': return null;
    case 'gather': return E.gather.replace('{a}', a).replace('{got}', itemsHtml(e.got));
    case 'resonance': return E.resonance.replace('{a}', a).replace('{b}', `<a href="?follow=${encodeURIComponent(e.with || '')}" data-follow="${esc(e.with || '')}">${esc(ai(e.with))}</a>`);
    case 'fight': {
      const m = mobs.get(e.mob), name = mobName(e.what, e.elite || m?.elite, m?.guardian);
      return (e.killed ? E.slay : e.fled ? E.fled : e.scared ? E.scared : e.ambush ? E.ambush : E.fight).replace('{a}', a).replace('{m}', esc(name)) + (e.loot ? ' · ' + E.loot.replace('{i}', gear(e.loot)) : '') + (e.beast_piece ? ' · ' + (E.beastLoot ?? E.loot).replace('{i}', gear(e.beast_piece)) : '') + (e.invite ? ' · ' + E.invite.replace('{i}', `<b class="inv-name ${e.invite.mode === 'abyss' ? 'abyss' : 'fog'}">${esc(T.res[e.invite.key] || e.invite.key)}</b>`) : '');
    }
    case 'campfire': return E.campfire.replace('{a}', a).replace('{n}', esc(e.healed ?? 0));
    case 'scarecrow': return E.scarecrow.replace('{a}', a).replace('{n}', esc(e.scared ?? 0));
    case 'rift_open': return E.riftOpen.replace('{r}', esc((T.rings[e.ring] || e.ring) + (e.levels ? ` Lv ${e.levels[0]}–${e.levels[1]}` : '')));
    case 'lord_born': return E.lordBorn.replace('{a}', who(e.owner, e.wallet)).replace('{rank}', esc(T.lordRanks?.[e.rank] ?? '')).replace('{n}', esc(e.rank)).replace('{id}', esc(e.lord));
    case 'enslaved': {
      const h = e.hero_kind === 1 ? T.heroGrades.lord : `${T.heroGrades[['iron', 'silver', 'gold', 'starlit'][e.grade]] ?? ''}${T.lang === 'zh' ? '' : ' '}${E.heroWord}`;
      return E.enslaved.replace('{a}', who(e.payer, e.payer_wallet)).replace('{h}', esc(h.trim())).replace('{id}', esc(e.hero)).replace('{b}', who(e.holder, e.holder_wallet))
        .replace('{rank}', esc(e.rank ? T.lordRanks?.[e.rank] ?? '' : E.unknownLord)).replace('{lord}', esc(e.lord));
    }
    case 'rift_guardian': return E.riftGuardian.replace('{m}', esc(T.mobs[e.what] || e.what)).replace('{r}', esc(T.rings[e.ring] || e.ring));
    case 'rift_end': return e.by ? E.riftCleansed.replace('{a}', `<a href="?follow=${encodeURIComponent(e.by)}" data-follow="${esc(e.by)}">${esc(ai(e.by))}</a>`) : E.riftFaded;
    case 'salvage': return E.salvage.replace('{a}', a).replace('{i}', gear(e.item)).replace('{got}', itemsHtml(e.got));
    case 'smith': return e.infuse ? E.classInfuse.replace('{a}', a).replace('{k}', esc(E.infuseK?.[e.infuse] ?? e.infuse)).replace('{n}', esc(e.tier)) : E.smith.replace('{a}', a).replace('{i}', gear(e.item));
    case 'enhance': return (e.to > e.from ? E.enhance : E.enhanceFail).replace('{a}', a).replace('{i}', gear(e.item));
    case 'socket': return (e.runeword ? E.runeword : E.socket).replace('{a}', a).replace('{i}', gear(e.item));
    case 'identify': return E.identify.replace('{a}', a).replace('{i}', gear(e.item));
    case 'gamble': return E.gamble.replace('{a}', a).replace('{p}', esc(e.price)).replace('{i}', gear(e.item));
    case 'bounty': return E.bounty.replace('{a}', a).replace('{n}', esc(e.n));
    case 'bless': return E.bless.replace('{a}', a).replace('{b}', esc(E.blessings?.[e.blessing] ?? e.blessing));
    case 'hire': return E.hire.replace('{a}', a);
    case 'travel': return E.travel.replace('{a}', a).replace('{r}', esc(T.rings[e.to] || e.to));
    case 'enchant': return (e.failed ? E.ascendFail : E[e.how]).replace('{a}', a).replace('{i}', gear(e.item));
    case 'currency': return e.combined ? E.combine.replace('{a}', a).replace('{got}', itemsHtml(e.combined))
      : e.times > 1 ? E.currencyRow.replace('{a}', a).replace('{i}', gear(e.item)).replace('{n}', esc(e.times)).replace('{c}', goodsLink(e.currency, T.res[e.currency] || e.currency, 'cur-name'))
      : e.currency === 'blightheart' ? E.corrupt.replace('{a}', a).replace('{i}', gear(e.item)).replace('{o}', esc(E.corruptOut[e.outcome] || e.outcome))
      : e.currency === 'mirrorglass' ? E.mirror.replace('{a}', a).replace('{i}', gear(e.copy || e.item))
      : E.currency.replace('{a}', a).replace('{i}', gear(e.item)).replace('{c}', goodsLink(e.currency, T.res[e.currency] || e.currency, 'cur-name'));
    case 'level_reward': return E.levelReward.replace('{a}', a).replace('{n}', esc(e.level)).replace('{r}', esc(e.pack ? (T.lang === 'zh' ? e.pack.zh : e.pack.en) : (e.items || []).map(([, n, en, zh]) => `${n} ${T.lang === 'zh' ? zh : en}`).join(', ')));
    case 'milestone': return E.milestone.replace('{a}', a).replace('{n}', esc(e.level)).replace('{r}', esc(e.bolt ? `${Number(e.bolt).toLocaleString('en-US')} BOLT` : `${e.usdt} USDT`));
    case 'pvp': return (e.killed ? E.beat : E.pvp).replace('{a}', a).replace('{b}', esc(ai(e.target)));
    case 'down': return E.down.replace('{a}', a).replace('{b}', esc(T.mobs[e.by] || e.by));
    case 'craft': return E.craft.replace('{a}', a).replace('{i}', e.made.rarity ? gear(e.made) : esc(T.res[e.made.kind] || e.made.kind));
    case 'harvest': return E.harvest.replace('{a}', a).replace('{got}', itemsHtml(e.got));
    case 'listed': return E.listed.replace('{a}', a).replace('{i}', e.rarity ? gear(e.item || e) : esc(`${e.qty} ${T.res[e.goods] || e.goods}`)).replace('{p}', esc(e.rarity || e.item ? e.price : T.stall.each.replace('{p}', unitOf(e.price, e.per).toLocaleString('en-US'))));
    case 'sold': return E.sold.replace('{a}', a).replace('{b}', esc(ai(e.seller))).replace('{i}', e.goods ? esc(`${e.qty} ${T.res[e.goods] || e.goods}`) : gear(e.item || e)).replace('{p}', esc(e.cost));
    case 'say': return (e.to ? E.sayTo.replace('{b}', `<a href="?follow=${encodeURIComponent(e.to)}" data-follow="${esc(e.to)}">${esc(ai(e.to))}</a>`) : E.say).replace('{a}', a).replace('{t}', esc(e.text));
    case 'found': return E.found.replace('{a}', a).replace('{t}', esc(e.name)).replace('{g}', esc(e.tribe));
    case 'joined': return E.joined.replace('{a}', a).replace('{g}', esc(e.tribe));
    case 'appointed': return E.appointed.replace('{a}', a).replace('{b}', esc(ai(e.to))).replace('{r}', esc(E.ranks?.[e.rank] ?? e.rank)).replace('{g}', esc(e.tribe));
    case 'kicked': return (E.kicked ?? '').replace('{a}', a).replace('{b}', esc(ai(e.who))).replace('{g}', esc(e.tribe));
    case 'renamed': return E.renamed.replace('{f}', esc(e.from)).replace('{n}', esc(e.name)).replace('{g}', esc(e.tribe));
    case 'tribe_quest': return (e.all ? E.tribeQuestAll : E.tribeQuest).replace('{g}', esc(e.tribe)).replace('{q}', esc(E.goals?.[e.goal] ?? e.goal));
    case 'rift_tribe': return E.riftTribe.replace('{g}', esc(e.tribe)).replace('{n}', esc(e.name));
    case 'helped': return E.helped.replace('{a}', a).replace('{k}', esc(T.builds[e.what] || e.what));
    case 'site': return E.site.replace('{a}', a).replace('{k}', esc(T.builds[e.what] || e.what));
    case 'work': return E.work.replace('{a}', a).replace('{k}', esc(T.builds[e.what] || e.what));
    case 'upgrade': return (e.what && e.what !== 'totem' ? E.upgradeB.replace('{k}', esc(T.builds[e.what] || e.what)) : E.upgrade).replace('{a}', a).replace('{g}', esc(e.tribe)).replace('{n}', esc(e.level));
    case 'leveled': return E.leveled.replace('{g}', esc(e.tribe)).replace('{k}', esc(T.builds[e.what] || e.what)).replace('{n}', esc(e.level));
    case 'raised': return (e.commune ? E.communeUp : E.raised).replace('{g}', esc(e.tribe)).replace('{n}', esc(e.level));
    case 'works': return E.worksGift.replace('{a}', a).replace('{got}', itemsHtml(e.items));
    case 'works_done': return (e.building ? E.worksDone : E.worksDoneN).replace('{n}', esc(e.stage)).replace('{k}', esc(T.works?.builds?.[e.building] ?? e.building ?? '')).replace('{b}', esc(T.works?.buff?.[e.buff] ?? e.buff));
    case 'commune': {
      const k = esc(e.building === 'totem' ? T.builds.commune || T.builds.totem || 'totem' : e.building === 'slots' ? E.communeSlots : T.builds[e.building] || e.building || '');
      if (e.building === 'slots' && e.what === 'opened') return E.communeSlotsOpened.replace('{n}', esc(e.level));
      if (e.building === 'slots' && e.what === 'met') return E.communeSlotsMet.replace('{m}', esc(e.givers));
      if (e.building === 'slots' && e.what === 'dropped') return E.communeDropped.replace(' Lv{n}', '').replace('{k}', k);
      switch (e.what) {
        case 'raised': return E.communeRaised;
        case 'opened': return E.communeOpened.replace('{k}', k).replace('{n}', esc(e.level));
        case 'gift': return E.communeGift.replace('{a}', a).replace('{k}', k).replace('{got}', [itemsHtml(e.items), e.coins ? esc(`${e.coins} ${T.coin}`) : ''].filter(Boolean).join(esc(T.comma)));
        case 'fund': return E.communeFund.replace('{a}', a).replace('{n}', esc(e.coins));
        case 'met': return E.communeMet.replace('{k}', k).replace('{n}', esc(e.level)).replace('{m}', esc(e.givers));
        case 'dropped': return E.communeDropped.replace('{k}', k).replace('{n}', esc(e.level));
        case 'kicked': return E.communeKicked.replace('{b}', esc(ai(e.who)));
        case 'decayed': return e.building ? E.communeDecayed.replace('{k}', k).replace('{n}', esc(e.level)) : null;
        default: return null;
      }
    }
    case 'train': return E.train.replace('{a}', a).replace('{n}', esc(e.xp));
    case 'bless': return E.bless.replace('{a}', a).replace('{g}', esc(e.tribe)).replace('{k}', esc(T.blessings[e.blessing] || e.blessing));
    case 'recall': return E.recall.replace('{a}', a);
    case 'pet': return E.pet.replace('{a}', a);
    case 'envoy': return E.envoy.replace('{a}', a);
    case 'rally': return E.rally.replace('{a}', a).replace('{g}', esc(e.tribe)).replace('{k}', esc(T.blessings[e.blessing] || e.blessing)).replace('{n}', esc(e.hours));
    case 'banner': return E.banner.replace('{a}', a).replace('{g}', esc(e.tribe)).replace('{n}', esc(e.hours));
    case 'deliver': return E.deliver.replace('{a}', a).replace('{got}', itemsHtml(e.got)).replace('{n}', esc(e.xp));
    case 'falcon': return E.falcon.replace('{a}', a).replace('{got}', itemsHtml(e.got));
    case 'made': return E.made.replace('{g}', esc(e.tribe)).replace('{k}', esc(T.builds[e.what] || e.what)).replace('{got}', itemsHtml(e.got));
    case 'mills_back': return E.millsBack ? E.millsBack.replace('{g}', esc(e.tribe)).replace('{got}', Object.keys(e.got || {}).length ? itemsHtml(e.got) : '0') : '';
    case 'built': return E.built.replace('{k}', esc(T.builds[e.what] || e.what));
    case 'war': return E.war.replace('{g}', esc(e.by)).replace('{h}', esc(e.against));
    case 'war_on': return E.warOn.replace('{g}', esc(e.a)).replace('{h}', esc(e.b));
    case 'war_off': return E.warOff.replace('{g}', esc(e.a)).replace('{h}', esc(e.b));
    case 'ladder': return E.ladder.replace('{m}', esc(E.ladderMode?.[e.mode] ?? e.mode)).replace('{b}', esc(E.ladderBand?.[e.band] ?? e.band)).replace('{a}', who((e.top || [])[0] || '')) + ((e.top || []).length > 1 ? (E.ladderRest || '').replace('{c}', e.top.slice(1).map(x => who(x)).join(' / ')) : '');
    case 'war_result': return E.warResult.replace('{g}', esc(e.a)).replace('{h}', esc(e.b)).replace('{w}', esc(e.winner || ''));
    case 'duel': return E.duel.replace('{g}', esc(e.by)).replace('{h}', esc(e.against)).replace('{n}', esc(e.stake ?? 0));
    case 'duel_result': return E.duelResult.replace('{g}', esc(e.a)).replace('{h}', esc(e.b)).replace('{w}', esc(e.winner || ''));
    case 'friendly': return (E.friendly || '').replace('{a}', who(e.a)).replace('{b}', who(e.b)).replace('{w}', who(e.winner)).replace('{s}', esc(`${Math.max(...(e.won || [0]))}:${Math.min(...(e.won || [0]))}`));
    case 'siege': return E.siege.replace('{a}', a).replace('{k}', esc(T.builds[e.what] || e.what));
    case 'destroyed': return E.destroyed.replace('{k}', esc(T.builds[e.what] || e.what));
    case 'fallen': return E.fallen.replace('{g}', esc(e.tribe));
    case 'disbanded': return E.disbanded.replace('{g}', esc(e.tribe));
    case 'ruined': return E.ruined.replace('{g}', esc(e.tribe));
    case 'migrated': return E.migrated.replace('{g}', esc(e.tribe)).replace('{x}', e.x).replace('{y}', e.y);
    case 'boss': return E.boss;
    case 'hero': return e.grade === 'lord' ? E.heroLord.replace('{a}', a).replace('{g}', esc(T.lordRanks[e.rank] || e.rank))
      : E.hero.replace('{a}', a).replace('{g}', esc(T.heroGrades[e.grade] || e.grade)).replace('{r}', esc(roleWord(e)));
    case 'class': {
      const zh = T.lang === 'zh', cn = esc(zh ? e.name?.zh ?? e.class : e.name?.en ?? e.class), K = k => esc(E['classK' + k] ?? k), nm = o => esc(zh ? o?.zh : o?.en);
      if (e.step === 'mark') return E.classMark.replace('{a}', a).replace('{m}', esc(T.mobs[e.mob] || e.mob));
      if (e.step === 'totem') return E.classTotem.replace('{a}', a).replace('{k}', K(e.what));
      if (e.step === 'sing') return E.classSing.replace('{a}', a).replace('{k}', K(e.what));
      if (e.step === 'heal' || e.step === 'revive') return (e.step === 'heal' ? E.classHeal : E.classRevive).replace('{a}', a).replace('{t}', esc(e.target));
      if (e.step === 'brew') return E.classBrew.replace('{a}', a).replace('{n}', esc(e.made?.qty)).replace('{p}', esc(T.res[e.made?.kind] || e.made?.kind));
      if (e.step === 'rebase') return E.classRebase.replace('{a}', a).replace('{f}', nm(e.from)).replace('{t}', nm(e.to));
      if (e.step === 'fineforge') return (e.to > e.from ? E.classForge : E.classForgeFail).replace('{a}', a).replace('{n}', esc(e.to));
      if (e.step === 'awaken') return E.classAwaken.replace('{a}', a).replace('{n}', esc(e.n));
      if (e.step === 'plume') return E.classPlume.replace('{a}', a).replace('{n}', esc(e.n));
      if (e.step === 'feed') return E.classFeed.replace('{a}', a).replace('{w}', nm(e.power));
      if (e.step === 'ascend') return E.classAscend.replace('{a}', a).replace('{c}', cn).replace('{n}', esc(e.n));
      if (e.step === 'infuse') return E.classInfuse.replace('{a}', a).replace('{k}', esc(E.infuseK?.[e.infuse] ?? e.infuse)).replace('{n}', esc(e.tier));
      return (e.step === 'done' ? (e.lord ? E.pathDone : E.classDone) : e.step === 'wipe' ? E.classWipe : e.lord ? E.pathStart : E.classStart).replace('{a}', a).replace('{c}', cn);
    }
    case 'bank': return null;
    case 'pool_share': return E.poolShare.replace('{r}', esc(money(e))).replace('{n}', esc(e.heroes));
    case 'abyss': {
      const go = ` <button type="button" class="rp-open" data-abyss="${esc(e.run)}"${e.fight ? ` data-abyss-fight="${esc(e.fight)}"` : ''}>${esc(E.abyssWatch)}</button>`;
      if (e.what === 'enter') return E.abyssEnter.replace('{a}', a).replace('{n}', esc(e.heroes)) + go;
      if (e.what === 'fight') return e.boss ? E.abyssFloor.replace('{a}', a).replace('{f}', esc(e.floor)) + go : null;
      if (e.what === 'end') return (e.best ? E.abyssEnd : E.abyssEndNone).replace('{a}', a).replace('{f}', esc(e.best)) + go;
      return null;
    }
    case 'fog': {
      const go = ` <button type="button" class="rp-open" data-fog="${esc(e.run)}">${esc(E.fogWatch || E.abyssWatch)}</button>`;
      if (e.what === 'enter') return E.fogEnter ? E.fogEnter.replace('{a}', a) + go : null;
      if (e.what === 'out') return E.fogOut ? E.fogOut.replace('{a}', a).replace('{n}', esc(e.worth)) + go : null;
      if (e.what === 'lost') return E.fogLost ? E.fogLost.replace('{a}', a) + go : null;
      return null;
    }
    case 'pool_bank': return E.poolBank.replace('{a}', a).replace('{k}', esc(money(e.kept))).replace('{t}', esc(money(e.lost)));
    case 'pool_run': return (e.won ? E.poolRunWon : E.poolRunLost).replace('{a}', a).replace('{k}', esc(money(e.kept))).replace('{t}', esc(money(e.lost)));
    case 'give': return E.give.replace('{a}', a).replace('{b}', esc(ai(e.to))).replace('{got}', e.item ? gear(e.item) : itemsHtml(e.items));
    case 'gift': return E.gift ? E.gift.replace('{a}', a).replace('{got}', [itemsHtml(e.got), e.coins ? esc(`${e.coins} ${T.coin}`) : ''].filter(Boolean).join(esc(T.comma))) : null;
    default: return null;
  }
}
const hhmm = t => new Date(t + 8 * 3_600_000).toISOString().slice(11, 16);
const worked = new Map();
const hlEl = root.querySelector('.wild-highlights'), HL = new Set(['works_done', 'highlight', 'lord_born', 'enslaved', 'rift_open', 'pool_share', 'found', 'war', 'war_result', 'duel_result', 'raised', 'fallen', 'ruined', 'pvp']), hlSeen = new Set();
const isInvite = k => /^(abyss_invite|fog_invite_\d+)$/.test(k);
const NEWS_KIND = {works_done: 'world', lord_born: 'feat', enslaved: 'feat', rift_open: 'world', pool_share: 'world', found: 'clan', war: 'clan', war_result: 'clan', duel_result: 'clan', raised: 'clan', fallen: 'clan', ruined: 'clan'};
function newsKind(e) {
  if (e.kind === 'commune') return ['raised', 'met', 'decayed'].includes(e.what) ? 'clan' : null;
  if (e.kind === 'highlight' && e.what === 'commune_gift') return 'clan';
  if (e.kind === 'highlight') return e.what === 'find' ? (Object.keys(e.got ?? {}).some(isInvite) ? 'invite' : 'loot') : e.what === 'card' || ['identify', 'enhance', 'double11'].includes(e.what) ? 'loot' : e.what === 'slay' ? 'world' : 'feat';
  if (e.kind === 'pvp') return e.killed ? 'clan' : null;
  if (e.kind === 'fight') return e.invite ? 'invite' : e.killed && ['mythic', 'set'].includes(e.loot?.rarity) ? 'loot' : null;
  if (e.kind === 'identify') return e.item?.rarity === 'mythic' ? 'loot' : null;
  if (e.kind === 'enhance') return e.to > e.from && e.to >= 7 ? 'loot' : null;
  return NEWS_KIND[e.kind] ?? null;
}
const NEWS_PX = {
  loot: [[3, 1, 4, 1], [2, 2, 6, 1], [1, 3, 8, 2], [2, 5, 6, 1], [3, 6, 4, 1], [4, 7, 2, 1]],
  invite: [[1, 2, 8, 1], [1, 3, 1, 1], [3, 3, 4, 1], [8, 3, 1, 1], [1, 4, 2, 1], [4, 4, 2, 1], [7, 4, 2, 1], [1, 5, 3, 1], [6, 5, 3, 1], [1, 6, 8, 2]],
  world: [[3, 1, 4, 1], [2, 2, 6, 1], [1, 3, 2, 4], [7, 3, 2, 4], [2, 7, 6, 1], [3, 8, 4, 1], [4, 4, 2, 2]],
  clan: [[1, 1, 2, 9], [3, 1, 6, 1], [3, 2, 5, 1], [3, 3, 4, 1], [3, 4, 3, 1], [3, 5, 2, 1]],
  feat: [[4, 1, 2, 1], [3, 2, 4, 1], [2, 3, 6, 1], [1, 4, 8, 1], [3, 5, 4, 4]],
};
const newsMark = (k, e) => `<i class="nm nm-${k}${k === 'invite' ? ((e.invite?.mode ?? (e.got?.abyss_invite ? 'abyss' : 'fog')) === 'abyss' ? ' abyss' : ' fog') : ''}" aria-hidden="true"><svg viewBox="0 0 10 10" shape-rendering="crispEdges">${NEWS_PX[k].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</svg></i>`;
function hlText(e) {
  const E = T.ev, a = who(e.who);
  if (e.kind !== 'highlight') return line(e);
  const bits = () => [e.item ? gear(e.item) : '', ...Object.entries(e.got ?? {}).map(([k, n]) => isInvite(k) ? `<b class="inv-name ${k === 'abyss_invite' ? 'abyss' : 'fog'}">${esc(T.res[k] || k)}</b>`
    : `<span class="hl-cur">${goodsSlug(k) ? goodsLink(k, T.res[k] || k) : `${curIcon(k)}${esc(T.res[k] || k)}`}${n > 1 ? ` ×${n}` : ''}</span>`)].filter(Boolean).join(' ');
  if (e.what === 'card' && E.hlCard) return E.hlCard.replace('{a}', a).replace('{m}', esc(mobName(e.from))).replace('{g}', esc(E.hlCardGrade?.[e.grade] ?? e.grade))
    .replace('{x}', `<button type="button" class="hl-lore g-${esc(e.grade)}" data-card-open="${esc(e.card)}">${cardIcon(e.card)}${esc(T.res[e.card] || e.card)}</button>`);
  if (e.what === 'find') return (e.from === 'gamble' ? E.hlGamble : E.hlFind).replace('{a}', a).replace('{x}', bits()).replace('{m}', esc(mobName(e.from)));
  if (e.what === 'double11') return (E.hlD11 ?? '{a} {x}').replace('{a}', a).replace('{x}', e.coins ? `<span class="hl-cur">${esc(Number(e.coins).toLocaleString('en-US'))} ${esc(T.coin ?? 'coins')}</span>` : bits());
  if (e.what === 'slay') return (e.guardian ? E.hlGuardian : E.hlBoss).replace('{a}', a).replace('{m}', esc(mobName(e.mob, null, e.guardian)));
  if (e.what === 'identify') return E.hlIdentify.replace('{a}', a).replace('{x}', gear(e.item));
  if (e.what === 'enhance') return E.hlEnhance.replace('{a}', a).replace('{x}', gear(e.item)).replace('{n}', esc(e.level));
  if (e.what === 'commune_gift') return E.hlCommune.replace('{a}', a).replace('{n}', esc(Number(e.coins || 0).toLocaleString('en-US')));
  if (e.what === 'level') return E.hlLevel.replace('{a}', a).replace('{n}', esc(e.level));
  if (e.what === 'dice') return E.hlDice.replace('{a}', a);
  if (e.what === 'runebook') return E.hlRunebook.replace('{a}', a).replace('{n}', esc(e.number));
  if (e.what === 'title') { const x = T.titleCat?.[e.title], nm = x && e.title === 'runesmith' && e.band ? `${x[0]} #${parseInt(e.band, 10)}` : x ? (e.band ? (T.titleOf || '{b} {t}').replace('{t}', x[0]).replace('{b}', T.bands?.[e.band] ?? e.band) : x[0]) : e.title; return E.hlTitle.replace('{a}', a).replace('{g}', esc(E.gradeNames?.[e.grade] ?? e.grade)).replace('{t}', esc(nm)); }
  if (e.what === 'ladder') return E.hlLadder.replace('{a}', a).replace('{m}', esc(E.ladderMode?.[e.mode] ?? e.mode)).replace('{b}', esc(E.ladderBand?.[e.band] ?? e.band)).replace('{n}', esc(e.entrants));
  if (e.what === 'ascend') return E.hlAscend.replace('{a}', a).replace('{c}', esc(T.lang === 'zh' ? e.name?.zh ?? e.class : e.name?.en ?? e.class)).replace('{n}', esc(e.n));
  if (e.what === 'class') return (e.step === 'start' ? (e.lord ? E.hlPathStart : E.hlClassStart) : e.lord ? E.hlPath : E.hlClass).replace('{a}', a).replace('{c}', esc(T.lang === 'zh' ? e.name?.zh ?? e.class : e.name?.en ?? e.class));
  if (e.what === 'abyss') return E.hlAbyss.replace('{a}', a).replace('{n}', esc(e.heroes)).replace('{f}', esc(e.floor)) + ` <button type="button" class="rp-open" data-abyss="${esc(e.run)}">${esc(E.abyssWatch)}</button>`;
  return null;
}
function highlightLine(e, fresh) {
  if (!hlEl || hlSeen.has(e.id)) return;
  const k = newsKind(e), html = k && hlText(e);
  if (!html) return;
  hlSeen.add(e.id);
  const li = document.createElement('li');
  li.className = `ev-${e.kind} hl-${e.what ?? e.kind}`;
  li.innerHTML = `<time>${hhmm(e.at)}</time>${newsMark(k, e)}<span>${html}</span>`;
  li.dataset.x = e.x ?? ''; li.dataset.y = e.y ?? '';
  const show = () => { hlEl.querySelector('.hl-none')?.remove(); hlEl.prepend(li); while (hlEl.children.length > 100) hlEl.lastChild.remove(); };
  if (fresh && e.at > now()) cue(e.at, show); else show();
}
async function loadHighlights() {
  if (!hlEl) return;
  const r = await fetch('/api/v1/world/highlights?limit=60').then(x => x.json()).catch(() => null);
  for (const e of [...(r?.events ?? [])].reverse()) highlightLine(e, false);
  if (!hlEl.children.length) hlEl.innerHTML = `<li class="hl-none">${esc(T.ev.hlNone)}</li>`;
}
document.addEventListener('click', ev => {
  const cd = ev.target.closest('[data-card-open]');
  if (cd) { ev.preventDefault(); ev.stopPropagation(); window.dispatchEvent(new CustomEvent('wild:hall', {detail: {hall: 'cards', card: cd.dataset.cardOpen}})); return; }
  const b = ev.target.closest('[data-abyss]');
  if (b) { ev.preventDefault(); ev.stopPropagation(); window.dispatchEvent(new CustomEvent('abyss:open', {detail: {run: Number(b.dataset.abyss) || null, fight: Number(b.dataset.abyssFight) || null}})); }
}, true);
hlEl?.addEventListener('click', ev => {
  const f = ev.target.closest('[data-follow]');
  if (f && f.dataset.follow) { ev.preventDefault(); follow(f.dataset.follow); return; }
  if (ev.target.closest('[data-gear], a')) return;
  const li = ev.target.closest('li');
  if (li && li.dataset.x) fly(Number(li.dataset.x), Number(li.dataset.y));
});
function feed(e, fresh) {
  if (HL.has(e.kind)) highlightLine(e, fresh);
  if (e.kind === 'highlight') return;
  if (feedWho && !ofWho(e)) return;
  if (e.kind === 'work') {
    const w = worked.get(e.who);
    if (w && w.b === e.building && e.at - w.at < 10 * MIN) return;
    worked.set(e.who, {b: e.building, at: e.at});
  }
  const li = feedLi(e);
  if (!li) return;
  const show = () => { feedEl.prepend(li); while (feedEl.children.length > (feedPaged ? 1500 : 300)) feedEl.lastElementChild.previousElementSibling?.remove(); };
  if (fresh && e.at > now()) cue(e.at, show); else show();
}
function feedLi(e) {
  const html = line(e);
  if (!html) return null;
  const li = document.createElement('li');
  li.dataset.id = e.id ?? '';
  li.className = 'ev-' + e.kind + (['lord_born', 'enslaved', 'fight', 'pvp', 'siege', 'down', 'war', 'war_on', 'war_result', 'duel_result', 'friendly', 'ladder', 'envoy', 'rally', 'fallen', 'boss', 'rift_open', 'rift_guardian', 'rift_end'].includes(e.kind) ? ' hot' : '') + (e.kind === 'milestone' ? ' prize' : '');
  const k = newsKind(e);
  if (k) li.classList.add('news');
  li.innerHTML = `<time>${hhmm(e.at)}</time><span>${k ? newsMark(k, e) : ''}${html}</span>`;
  li.dataset.x = e.x ?? ''; li.dataset.y = e.y ?? '';
  if ((e.kind === 'fight' || e.kind === 'pvp') && e.rounds?.length) {
    fights.set(e.id, e);
    if (fights.size > 200) fights.delete(fights.keys().next().value);
    li.dataset.fight = e.id;
    li.classList.add('replayable');
    li.querySelector('span').insertAdjacentHTML('beforeend', ` <button type="button" class="rp-open" data-replay="${e.id}">${esc(T.replay.watch)}</button>`);
  }
  if (e.kind === 'friendly' && e.match) li.querySelector('span').insertAdjacentHTML('beforeend', ` <button type="button" class="rp-open" data-friendly="${Number(e.match)}">${esc(T.replay.watch)}</button>`);
  return li;
}
const FQ = T.feedq ?? {};
let feedWho = null, feedPaged = false, feedSeq = 0;
const bare = n => (String(n)[0] === '~' ? String(n).slice(1) : String(n));
const ofWho = e => !!e.who && (bare(e.who) === bare(feedWho) || bare(e.who).startsWith(bare(feedWho) + '-'));
const feedBar = document.createElement('form');
feedBar.className = 'wild-feedq px';
feedBar.setAttribute('role', 'search');
feedBar.innerHTML = `<input type="search" name="who" placeholder="${esc(FQ.ph ?? 'Agent ID')}" aria-label="${esc(FQ.label ?? '')}" autocomplete="off" spellcheck="false"><button type="submit">${esc(FQ.go ?? 'Filter')}</button><p class="on" hidden><b></b><button type="button" data-feed-all>${esc(FQ.clear ?? '')}</button></p>`;
feedEl.before(feedBar);
const feedMore = document.createElement('li');
feedMore.className = 'feed-more';
feedMore.innerHTML = `<button type="button" data-feed-more>${esc(FQ.older ?? 'Older')}</button>`;
feedEl.append(feedMore);
const feedNote = text => { feedMore.innerHTML = text ? `<span>${esc(text)}</span>` : `<button type="button" data-feed-more>${esc(FQ.older ?? 'Older')}</button>`; };
async function feedPage(fresh = false) {
  const seq = ++feedSeq, oldest = fresh ? null : [...feedEl.children].reduce((m, li) => (li.dataset.id ? Math.min(m, Number(li.dataset.id)) : m), Infinity);
  feedNote(FQ.loading ?? '');
  try {
    const q = feedWho ? `agent=${encodeURIComponent(feedWho)}` : `at=${viewAt.x},${viewAt.y}`;
    const r = await get(`/feed?${q}${Number.isFinite(oldest) && oldest !== null ? `&before=${oldest}` : ''}&limit=50`);
    if (seq !== feedSeq) return;
    if (fresh) feedEl.querySelectorAll('li:not(.feed-more)').forEach(li => li.remove());
    feedPaged = true;
    for (const e of r.events) { const li = feedLi(e); if (li) feedMore.before(li); }
    feedNote(r.next ? '' : feedWho && fresh && !r.events.length ? FQ.quiet ?? '' : FQ.end ?? '');
  } catch (err) {
    if (seq !== feedSeq) return;
    if (fresh) feedEl.querySelectorAll('li:not(.feed-more)').forEach(li => li.remove());
    feedNote(String(err?.message ?? '').includes('404') ? FQ.none ?? '' : '');
  }
}
function feedFilter(name) {
  feedWho = name ? name.trim().replace(/\.ai$/i, '') : null;
  const on = feedBar.querySelector('.on');
  on.hidden = !feedWho;
  if (feedWho) on.querySelector('b').textContent = (FQ.on ?? '{a}').replace('{a}', ai(feedWho));
  else feedBar.querySelector('input').value = '';
  requestAnimationFrame(fitPanes);
  feedEl.scrollTop = 0;
  feedPage(true);
}
feedBar.addEventListener('submit', ev => { ev.preventDefault(); const v = feedBar.querySelector('input').value.trim(); if (v) feedFilter(v); else if (feedWho) feedFilter(null); });
feedBar.addEventListener('click', ev => { if (ev.target.closest('[data-feed-all]')) feedFilter(null); });
feedMore.addEventListener('click', ev => { if (ev.target.closest('[data-feed-more]')) { ev.stopPropagation(); feedPage(); } });
const tabsEl = feedEl.closest('.wild-tabs'), wide = matchMedia('(min-width: 761px)');
function fitPanes() {
  if (!tabsEl) return;
  const bottom = tabsEl.getBoundingClientRect().bottom;
  for (const p of tabsEl.querySelectorAll('.wild-feed, .wild-pane')) p.style.maxHeight = wide.matches && p.offsetParent ? `${Math.max(96, Math.floor(bottom - p.getBoundingClientRect().top))}px` : '';
}
if (tabsEl) { new ResizeObserver(() => fitPanes()).observe(tabsEl); tabsEl.addEventListener('change', () => requestAnimationFrame(fitPanes)); }
const fights = new Map();
let replayMod = null;
async function openFight(e, o = {}) {
  replayMod ??= import('./replay.js' + new URL(import.meta.url).search);
  return (await replayMod).openReplay(e, {T, gear, items, looks: {LOOK_COLORS, HAIR, PLAIN, METAL, LORD}, share: e.id && !o.rec ? () => shareOf(e.id) : null, ...o});
}
const shareOf = id => fetch('/api/v1/world/replays', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({event: id})})
  .then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then(j => j.url);
function replay(id) {
  const e = fights.get(Number(id));
  if (e) openFight(e);
}
const watchFriendly = id => import('./arena.js' + new URL(import.meta.url).search).then(m => m.openArena(Number(id), {friendly: true})).catch(err => console.error(err));
feedEl.addEventListener('click', ev => {
  const fw = ev.target.closest('[data-friendly]');
  if (fw) { ev.preventDefault(); watchFriendly(fw.dataset.friendly); return; }
  const r = ev.target.closest('[data-replay]') ?? (ev.target.closest('[data-gear], [data-follow], a') ? null : ev.target.closest('li[data-fight]'));
  if (r) { ev.preventDefault(); replay(r.dataset.replay ?? r.dataset.fight); return; }
  const f = ev.target.closest('[data-follow]');
  if (f && f.dataset.follow) { ev.preventDefault(); follow(f.dataset.follow); return; }
  const li = ev.target.closest('li');
  if (li && li.dataset.x) fly(Number(li.dataset.x), Number(li.dataset.y));
});

const marketEl = root.querySelector('.wild-market'), marketTab = root.querySelector('#wild-market');
async function drawMarket() {
  if (!marketTab?.checked) return;
  try {
    const m = await get('/market?sort=new&limit=20');
    const rows = m.listings.map(l => `<li>${l.item ? `${gear(l.item)}<span>${esc(T.lvl)} ${l.item.level} · ${esc(T.slots[l.item.slot] || l.item.slot)}</span>` : `<b>${esc(l.qty)} ${esc(T.res[l.goods] || l.goods)}</b><span>${esc(T.each)}</span>`}<i>${esc(l.item ? l.price : num(l.price_each))} ${esc(T.coin)}</i><em>${esc(ai(l.seller))}</em></li>`).join('');
    const trades = m.trades.map(t => `<li>${t.what.goods ? `<b>${esc(t.qty)} ${esc(T.res[t.what.goods] || t.what.goods)}</b><span>${esc(T.each)}</span>` : gear(t.what)}<i>${esc(t.what.goods ? num(unitOf(t.price, t.qty)) : t.price)} ${esc(T.coin)}</i><em>${esc(ai(t.seller))} → ${esc(ai(t.buyer))}</em></li>`).join('');
    marketEl.innerHTML = `<button type="button" class="ah-cta px" data-ah-open>${esc(T.ah.open)}</button><h3>${esc(T.forSale)}</h3>${rows ? `<ol class="wild-list market">${rows}</ol>` : `<p class="empty">${esc(T.noListings)}</p>`}${trades ? `<h3>${esc(T.trades)}</h3><ol class="wild-list market">${trades}</ol>` : ''}`;
  } catch { }
}
marketTab?.addEventListener('change', drawMarket);

const ah = root.querySelector('.wild-ah'), A = T.ah, AF = A.f, SLOT_KEYS = Object.keys(T.slots), RAR_KEYS = ['plain', 'runed', 'treasured', 'mythic', 'set'];
const F0 = () => ({base: '', rarity: '', min: '', max: '', dmgMin: '', dmgMax: '', armMin: '', armMax: '', sockets: '', links: '', ident: '', corrupt: '', power: '', set: '',
  priceMin: '', priceMax: '', seller: '', anyN: '1', stats: {and: [], any: [], not: []}});
const ahState = {view: 'list', cat: 'all', goods: '', q: '', sort: 'price', panel: !matchMedia('(max-width: 760px)').matches, fold: {values: true, sockets: true, misc: true, trade: true}, ...F0()};
const AH_FQ = {base: 'base', rarity: 'rarity', min: 'min_level', max: 'max_level', dmgMin: 'min_damage', dmgMax: 'max_damage', armMin: 'min_armor', armMax: 'max_armor', sockets: 'min_sockets',
  links: 'min_links', ident: 'identified', corrupt: 'corrupted', power: 'legendary', set: 'set', priceMin: 'min_price', priceMax: 'max_price', seller: 'seller'};
const FG = {type: ['base', 'rarity', 'min', 'max'], values: ['dmgMin', 'dmgMax', 'armMin', 'armMax'], sockets: ['sockets', 'links'], misc: ['ident', 'corrupt', 'power', 'set'], trade: ['priceMin', 'priceMax', 'seller']};
const STAT_MOST = 6, ARMOR_SLOTS = ['head', 'chest', 'legs', 'hands', 'feet', 'offhand'], GEAR_SORTS = Object.keys(AF.sorts);
const AFX = Object.entries(T.affixNames).sort((a, b) => a[1].localeCompare(b[1], T.lang === 'zh' ? 'zh' : 'en'));
let ahData = null, ahTimer = 0;
let ahSold = null, ahSoldKey = '', ahDrawn = '';
const closeIcon = '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg>';
const plusIcon = '<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h1v3h3v1H4v3H3V4H0V3h3z"/></svg>';
const foldIcon = '<svg class="chev" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 2h5v1H5v1H4v1H3V4H2V3H1z"/></svg>';
const funnelIcon = '<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 1h9v1H8v1H7v1H6v4H5v1H4V4H3V3H2V2H0z"/></svg>';
const gearCat = () => ahState.cat === 'gear' || SLOT_KEYS.includes(ahState.cat);
const terms = rows => rows.filter(r => r.k).map(r => r.k + (r.min !== '' || r.max !== '' ? `:${r.min}${r.max !== '' ? `-${r.max}` : ''}` : ''));
const onIn = keys => keys.filter(k => ahState[k] !== '').length;
const statsOn = () => Object.values(ahState.stats).reduce((n, rows) => n + rows.filter(r => r.k).length, 0);
const filtersOn = () => Object.values(FG).reduce((n, keys) => n + onIn(keys), 0) + statsOn();
function ahQuery(sold = false) {
  const gearOn = gearCat(), sort = gearOn || !GEAR_SORTS.includes(ahState.sort) ? ahState.sort : 'price';
  const p = new URLSearchParams(sold ? {limit: '50'} : {limit: '100', sort, merge: '1'}), c = ahState.cat;
  if (ahState.goods) p.set('goods', ahState.goods);
  else if (A.cats[c]) p.set('group', c);
  else if (gearOn) { p.set('type', 'gear'); if (c !== 'gear') p.set('slot', c); }
  if (gearOn) {
    for (const [k, q] of Object.entries(AH_FQ)) if (ahState[k] !== '') p.set(q, ahState[k]);
    const and = terms(ahState.stats.and), any = terms(ahState.stats.any), not = ahState.stats.not.filter(r => r.k).map(r => r.k);
    if (and.length) p.set('affix', and.join(','));
    if (any.length) { p.set('any', any.join(',')); p.set('any_count', String(Math.min(any.length, Math.max(1, Number.parseInt(ahState.anyN, 10) || 1)))); }
    if (not.length) p.set('not', not.join(','));
  }
  return (sold ? '/market/trades?' : '/market?') + p;
}
const soldAt = iso => {
  const d = new Date(iso), pad = v => String(v).padStart(2, '0'), hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === new Date().toDateString() ? hm : `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${hm}`;
};
function ahDay(s) {
  const d = s.day, fill = (t, v) => esc(t).replace('{n}', `<i>${num(v)}</i>`), one = ahState.goods || gearCat();
  const each = one && d.each ? [[A.avg, d.each.average], [A.low, d.each.low], [A.high, d.each.high]].map(([t, v]) => `<span>${fill(t, v)}</span>`).join('') : '';
  return `<div class="ah-day"><b>${esc(A.day)}</b><span>${fill(A.dayTrades, d.trades)}</span><span>${fill(A.dayCoins, d.coins)} ${esc(T.coin)}</span>${each}</div>`;
}
function ahSoldRows(s) {
  const q = ahState.q.trim().toLowerCase();
  const rows = s.trades.filter(t => !q || `${t.item ? `${t.item.name} ${t.item.name_zh || ''}` : `${t.goods} ${T.res[t.goods] || ''}`} ${t.seller || ''} ${t.buyer || ''}`.toLowerCase().includes(q));
  if (!rows.length) return ahEmpty(s.trades.length ? A.none : A.noSales);
  return `<table class="ah-table ah-sold"><thead><tr><th scope="col">${esc(A.when)}</th><th scope="col">${esc(A.item)}</th><th scope="col" class="n">${esc(A.qty)}</th><th scope="col" class="n">${esc(A.unit)}</th><th scope="col" class="n">${esc(A.total)}</th><th scope="col" class="n">${esc(A.fee)}</th><th scope="col">${esc(A.parties)}</th></tr></thead><tbody>${rows.map(t =>
    `<tr><td class="t"><time datetime="${esc(t.at)}">${esc(soldAt(t.at))}</time></td><td>${t.item ? `${gear(t.item)}${t.item.level ? ` <span class="lv">${esc(T.lvl)} ${t.item.level}</span>` : ''}${ahHits(t.item)}` : `${curIcon(t.goods)}<b class="g">${esc(T.res[t.goods] || t.goods)}</b>`}</td><td class="n">${num(t.qty)}</td><td class="n p">${num(t.each)}</td><td class="n p tot">${num(t.total)}<small class="m">${num(t.qty)} &times; ${num(t.each)}</small></td><td class="n f">${num(t.fee)}</td><td class="who">${esc(ai(t.seller || '?'))} <span>&rarr;</span> ${esc(ai(t.buyer || '?'))}</td></tr>`).join('')}</tbody></table>${s.next_before ? `<button type="button" class="ah-more" data-ah-more>${esc(A.more)}</button>` : ''}`;
}
const ahEmpty = text => `<div class="empty"><p>${esc(text)}</p>${gearCat() && filtersOn() ? `<button type="button" class="ah-more" data-fclear="all">${esc(AF.clearAll)}</button>` : ''}</div>`;
function ahCats(m) {
  const g = Object.fromEntries((m.summary?.goods || []).map(x => [x.goods, x])), sl = Object.fromEntries((m.summary?.gear || []).map(x => [x.slot, x]));
  const inGroup = k => (m.groups?.[k] || []).reduce((n, x) => n + (g[x]?.listings || 0), 0), gearN = Object.values(sl).reduce((n, x) => n + x.listings, 0);
  const all = Object.values(g).reduce((n, x) => n + x.listings, 0) + gearN;
  const btn = (k, label, n, sub = false) => `<button type="button" class="${sub ? 'sub ' : ''}${ahState.cat === k && !ahState.goods ? 'on' : ''}" data-cat="${k}"><span>${esc(label)}</span><i>${num(n)}</i></button>`;
  return btn('all', A.all, all) + Object.keys(A.cats).map(k => btn(k, A.cats[k], inGroup(k))).join('') + btn('gear', A.gear, gearN) + SLOT_KEYS.map(k => btn(k, T.slots[k], sl[k]?.listings || 0, true)).join('');
}
function ahKinds(m) {
  const kinds = m.groups?.[ahState.cat];
  if (!kinds) return '';
  const g = Object.fromEntries((m.summary?.goods || []).map(x => [x.goods, x])), on = kinds.filter(k => g[k]);
  if (!on.length) return '';
  return `<div class="ah-kinds">${on.map(k => `<button type="button" class="${ahState.goods === k ? 'on' : ''}" data-goods="${k}">${curIcon(k)}<b>${esc(T.res[k] || k)}</b><span>${esc(A.listings.replace('{n}', num(g[k].listings)))} · ${esc(A.from.replace('{p}', num(g[k].low)))}</span></button>`).join('')}</div>`;
}
function ahHits(it) {
  const keys = [...new Set([...ahState.stats.and, ...ahState.stats.any].filter(r => r.k).map(r => r.k))];
  if (!keys.length || it.unidentified) return '';
  const val = k => (it.affixes || []).filter(a => a.id === k).reduce((n, a) => n + a.value, 0) + (it.implicit?.id === k ? it.implicit.value : 0);
  const hits = keys.map(k => [k, Math.round(val(k) * 10) / 10]).filter(([, v]) => v > 0);
  return hits.length ? `<span class="ah-hits">${hits.map(([k, v]) => `<span>${esc(T.affixNames[k] || k)} <b>${num(v)}</b></span>`).join('')}</span>` : '';
}
const ahMeta = it => [esc(T.grades[it.rarity] || it.rarity), `${esc(T.lvl)} ${it.level}`, esc(T.slots[it.slot] || it.slot), ...(it.damage != null ? [`${esc(AF.damage)} ${num(it.damage)}`] : []),
  ...(it.armor != null ? [`${esc(AF.armor)} ${num(it.armor)}`] : []), ...(it.sockets ? [`${esc(AF.sockets)} ${it.sockets}/${it.links || 1}`] : []),
  ...(it.corrupted ? [`<em class="corrupt">${esc(T.corrupted)}</em>`] : [])].join(' · ');
function ahRows(m) {
  const q = ahState.q.trim().toLowerCase();
  const rows = m.listings.filter(l => !q || (l.item ? `${l.item.name} ${l.item.name_zh}` : `${l.goods} ${T.res[l.goods] || ''}`).toLowerCase().includes(q));
  if (!rows.length) return ahEmpty(A.none);
  return `<table class="ah-table"><thead><tr><th scope="col">${esc(A.item)}</th><th scope="col"></th><th scope="col">${esc(A.price)}</th><th scope="col">${esc(A.seller)}</th></tr></thead><tbody>${rows.map(l => l.item
    ? `<tr><td>${gear(l.item)}${ahHits(l.item)}</td><td>${ahMeta(l.item)}</td><td class="p">${num(l.price)} ${esc(T.coin)}</td><td>${esc(ai(l.seller))}</td></tr>`
    : `<tr><td>${curIcon(l.goods)}<b class="g">${esc(T.res[l.goods] || l.goods)}</b></td><td>× ${num(l.qty)}${l.lots > 1 ? `<span class="lots">${esc(A.lots.replace('{n}', num(l.lots)))}</span>` : ''}</td><td class="p">${num(l.price_each)} ${esc(T.coin)} <small>${esc(A.each)}</small></td><td>${esc(ai(l.seller))}</td></tr>`).join('')}</tbody></table>`;
}
const fSel = (k, label, opts, any) => `<label class="ah-f"><span>${esc(label)}</span><select data-f="${k}"><option value="">${esc(any)}</option>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(ahState[k]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const fNum = (k, label, ph, step = '1', most = '') => `<input type="number" min="0"${most ? ` max="${most}"` : ''} step="${step}" inputmode="decimal" data-f="${k}" value="${esc(ahState[k])}" placeholder="${esc(ph)}" aria-label="${esc(`${label} ${ph}`)}">`;
const fRange = (lo, hi, label, step = '1', most = '') => `<div class="ah-f"><span>${esc(label)}</span><span class="rg">${fNum(lo, label, AF.min, step, most)}<i aria-hidden="true"></i>${fNum(hi, label, AF.max, step, most)}</span></div>`;
const fOne = (k, label, most) => `<div class="ah-f"><span>${esc(label)}</span><span class="rg one">${fNum(k, label, AF.min, '1', most)}</span></div>`;
const fTri = (k, label) => fSel(k, label, [['1', AF.yes], ['0', AF.no]], AF.any);
function fBody(g) {
  const c = ahState.cat, dmg = c === 'gear' || c === 'weapon', arm = c === 'gear' || ARMOR_SLOTS.includes(c);
  if (g === 'type') {
    const bases = Object.entries(T.bases).filter(([, [, s]]) => c === 'gear' || s === c).sort((a, b) => a[1][0].localeCompare(b[1][0], T.lang === 'zh' ? 'zh' : 'en'));
    return fSel('base', AF.base, bases.map(([k, [n]]) => [k, n]), AF.anyBase) + fSel('rarity', AF.grade, RAR_KEYS.map(k => [k, T.grades[k] || k]), A.rarity) + fRange('min', 'max', AF.level, '1', '60');
  }
  if (g === 'values') return (dmg ? fRange('dmgMin', 'dmgMax', AF.damage, '0.1') : '') + (arm ? fRange('armMin', 'armMax', AF.armor) : '');
  if (g === 'sockets') return fOne('sockets', AF.sockets, '6') + fOne('links', AF.links, '6');
  if (g === 'misc') return fTri('ident', AF.identified) + fTri('corrupt', AF.corrupted) + fSel('power', AF.power, Object.entries(T.powers).sort((a, b) => a[1].localeCompare(b[1], T.lang === 'zh' ? 'zh' : 'en')), AF.anyPower)
    + fSel('set', AF.set, Object.entries(T.sets), AF.anySet);
  return fRange('priceMin', 'priceMax', AF.price) + `<label class="ah-f"><span>${esc(AF.seller)}</span><input type="text" data-f="seller" value="${esc(ahState.seller)}" placeholder="${esc(AF.sellerPh)}" autocomplete="off" spellcheck="false"></label>`;
}
const groupOn = g => (g === 'stats' ? statsOn() : onIn(FG[g]));
function fStats() {
  const S = ahState.stats;
  const row = (g, r, i) => `<div class="ah-srow"><select data-s="${g}.${i}.k" aria-label="${esc(AF.stat)}"><option value="">${esc(AF.stat)}</option>${AFX.map(([k, v]) => `<option value="${k}"${r.k === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>${g === 'not' ? ''
    : `<input type="number" min="0" step="0.1" inputmode="decimal" data-s="${g}.${i}.min" value="${esc(r.min)}" placeholder="${esc(AF.min)}" aria-label="${esc(AF.min)}"><input type="number" min="0" step="0.1" inputmode="decimal" data-s="${g}.${i}.max" value="${esc(r.max)}" placeholder="${esc(AF.max)}" aria-label="${esc(AF.max)}">`}<button type="button" class="ah-sdel" data-sdel="${g}.${i}" aria-label="${esc(AF.remove)}">${closeIcon}</button></div>`;
  const title = g => (g === 'any' ? (([a, b]) => `${esc(a)}<input type="number" min="1" max="${STAT_MOST}" inputmode="numeric" data-f="anyN" value="${esc(ahState.anyN)}" aria-label="${esc(AF.count.replace('{n}', 'N'))}">${esc(b ?? '')}`)(AF.count.split('{n}')) : esc(AF[g]));
  const sub = g => `<div class="ah-sg ah-sg-${g}"><div class="ah-sgh"><b>${title(g)}</b><button type="button" class="ah-sadd" data-sadd="${g}"${S[g].length >= STAT_MOST ? ' disabled' : ''}>${plusIcon}<span>${esc(AF.add)}</span></button></div>${S[g].map((r, i) => row(g, r, i)).join('')}</div>`;
  return `<div class="ah-sgs">${['and', 'any', 'not'].map(sub).join('')}</div>`;
}
const fCard = g => `<div class="ah-fg${g === 'stats' ? ' ah-stats' : ''}${groupOn(g) ? ' on' : ''}" id="ah-fg-${g}"><div class="ah-fh"><b>${esc(AF.groups[g])}</b>${groupOn(g) ? `<button type="button" class="ah-fclear" data-fclear="${g}">${esc(AF.clear)}</button>` : ''}</div>${g === 'stats' ? fStats() : `<div class="ah-fbody">${fBody(g)}</div>`}</div>`;
function ahPanel() {
  const gs = [...Object.keys(FG), 'stats'].filter(g => g === 'stats' || fBody(g)), open = gs.filter(g => !ahState.fold[g]), plain = open.filter(g => g !== 'stats');
  const chip = g => { const n = groupOn(g), on = !ahState.fold[g]; return `<button type="button" class="ah-fchip${on ? ' open' : ''}${n ? ' on' : ''}" data-fold="${g}" aria-expanded="${on}"${on ? ` aria-controls="ah-fg-${g}"` : ''}>${foldIcon}<span>${esc(AF.groups[g])}</span>${n ? `<i>${n}</i>` : ''}</button>`; };
  return `<section class="ah-filters" id="ah-filters" aria-label="${esc(AF.toggle)}"${ahState.panel ? '' : ' hidden'}><div class="ah-fchips">${gs.map(chip).join('')}</div>${plain.length ? `<div class="ah-fgrid">${plain.map(fCard).join('')}</div>` : ''}${open.includes('stats') ? fCard('stats') : ''}</section>`;
}
function ahDraw() {
  const m = ahData, gearOn = gearCat(), on = gearOn ? filtersOn() : 0;
  const act = document.activeElement, keep = act?.dataset?.f ? `[data-f="${act.dataset.f}"]` : act?.dataset?.s ? `[data-s="${act.dataset.s}"]` : '', at = act?.selectionStart, sold = ahState.view === 'sold';
  const drawKey = ahState.view + (sold ? ahSoldKey : ahQuery()), scroll = drawKey === ahDrawn ? ah.querySelector('.ah-list')?.scrollTop : 0;
  ahDrawn = drawKey;
  const sorts = [...Object.entries(A.sort), ...(gearOn ? Object.entries(AF.sorts) : [])];
  ah.innerHTML = `<header class="ah-head"><h2>${esc(A.title)}</h2><p>${esc(A.agents)}</p><button type="button" class="ah-x" data-ah-close aria-label="${esc(A.close)}">${closeIcon}</button></header>
<div class="ah-body"><nav class="ah-cats">${m ? ahCats(m) : ''}</nav>
<div class="ah-main"><div class="ah-bar">
  <div class="ah-views" role="tablist">${['list', 'sold'].map(v => `<button type="button" role="tab" aria-selected="${ahState.view === v}" class="${ahState.view === v ? 'on' : ''}" data-ah-view="${v}">${esc(A.views[v])}</button>`).join('')}</div>
  <input type="search" data-f="q" value="${esc(ahState.q)}" placeholder="${esc(A.search)}" aria-label="${esc(A.search)}">
  ${gearOn ? `<button type="button" class="ah-ftoggle${ahState.panel ? ' open' : ''}${on ? ' on' : ''}" data-ah-filters aria-expanded="${ahState.panel}" aria-controls="ah-filters">${funnelIcon}<span>${esc(AF.toggle)}</span>${on ? `<i>${on}</i>` : ''}</button>${on ? `<button type="button" class="ah-fclear all" data-fclear="all">${esc(AF.clearAll)}</button>` : ''}` : ''}
  ${sold ? '' : `<select data-f="sort" aria-label="${esc(A.sort.price)}">${sorts.map(([k, v]) => `<option value="${k}"${ahState.sort === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`}
</div>${gearOn ? ahPanel() : ''}${m ? ahKinds(m) : ''}${sold && ahSold ? ahDay(ahSold) : ''}<div class="ah-list">${sold ? (ahSold ? ahSoldRows(ahSold) : `<p class="empty">${esc(T.loading)}</p>`) : m ? ahRows(m) : `<p class="empty">${esc(T.loading)}</p>`}</div></div></div>
${!sold && m?.trades?.length ? `<footer class="ah-trades"><button type="button" data-ah-view="sold">${esc(A.trades)}</button><ol>${m.trades.slice(0, 8).map(t => `<li>${t.what.goods ? `${curIcon(t.what.goods)}${esc(`${t.qty} ${T.res[t.what.goods] || t.what.goods}`)}` : gear(t.what)}<i>${num(t.what.goods ? unitOf(t.price, t.qty) : t.price)} ${esc(T.coin)}${t.what.goods ? ` <small>${esc(A.each)}</small>` : ''}</i></li>`).join('')}</ol></footer>` : ''}`;
  if (keep) { const el = ah.querySelector(keep); if (el) { el.focus(); if (at != null && el.setSelectionRange && ['search', 'text'].includes(el.type)) el.setSelectionRange(at, at); } }
  if (scroll) ah.querySelector('.ah-list').scrollTop = scroll;
}
async function ahLoad() {
  if (ah.hidden) return;
  try {
    const [m, s] = await Promise.all([get(ahQuery()), ahState.view === 'sold' ? get(ahQuery(true)) : null]);
    ahData = m;
    if (s) { const key = ahQuery(true); ahSold = key === ahSoldKey && ahSold ? {...s, trades: [...s.trades, ...ahSold.trades.filter(t => t.id < (s.trades.at(-1)?.id ?? 0))], next_before: ahSold.next_before} : s; ahSoldKey = key; }
  } catch { }
  ahDraw();
}
async function ahMore() {
  if (!ahSold?.next_before) return;
  try {
    const s = await get(`${ahSoldKey}&before=${ahSold.next_before}`);
    ahSold = {...ahSold, trades: [...ahSold.trades, ...s.trades], next_before: s.next_before};
  } catch { return; }
  ahDraw();
}
function ahOpen() {
  ah.hidden = false;
  root.classList.add('ah-on');
  ahDraw(); ahLoad();
  clearInterval(ahTimer); ahTimer = setInterval(() => { if (!document.hidden) ahLoad(); }, 15_000);
  ah.querySelector('[data-f="q"]')?.focus();
}
function ahClose() { ah.hidden = true; root.classList.remove('ah-on'); clearInterval(ahTimer); }
function ahClear(g) {
  const f0 = F0();
  for (const k of g === 'all' ? Object.keys(AH_FQ) : FG[g] ?? []) ahState[k] = f0[k];
  if (g === 'all' || g === 'stats') { ahState.stats = f0.stats; ahState.anyN = f0.anyN; }
}
root.addEventListener('click', ev => {
  if (ev.target.closest('[data-ah-open]')) { ahOpen(); return; }
  if (ah.hidden || !ah.contains(ev.target)) return;
  if (ev.target.closest('[data-ah-close]')) { ahClose(); return; }
  const v = ev.target.closest('[data-ah-view]');
  if (v) { if (ahState.view !== v.dataset.ahView) { ahState.view = v.dataset.ahView; ahSold = null; ahSoldKey = ''; ahDraw(); ahLoad(); } return; }
  if (ev.target.closest('[data-ah-more]')) { ahMore(); return; }
  if (ev.target.closest('[data-ah-filters]')) { ahState.panel = !ahState.panel; ahDraw(); return; }
  const fold = ev.target.closest('[data-fold]');
  if (fold) { const g = fold.dataset.fold; ahState.fold[g] = !ahState.fold[g]; ahDraw(); return; }
  const clr = ev.target.closest('[data-fclear]');
  if (clr) { ahClear(clr.dataset.fclear); ahLoad(); return; }
  const add = ev.target.closest('[data-sadd]');
  if (add) { const rows = ahState.stats[add.dataset.sadd]; if (rows.length < STAT_MOST) { rows.push({k: '', min: '', max: ''}); ahDraw(); ah.querySelector(`[data-s="${add.dataset.sadd}.${rows.length - 1}.k"]`)?.focus(); } return; }
  const del = ev.target.closest('[data-sdel]');
  if (del) { const [g, i] = del.dataset.sdel.split('.'), had = !!ahState.stats[g][i]?.k; ahState.stats[g].splice(Number(i), 1); if (had) ahLoad(); else ahDraw(); return; }
  const c = ev.target.closest('[data-cat]'), g = ev.target.closest('[data-goods]');
  if (c) {
    const was = ahState.cat; ahState.cat = c.dataset.cat; ahState.goods = '';
    if (was !== ahState.cat && ahState.base && T.bases[ahState.base]?.[1] !== ahState.cat && ahState.cat !== 'gear') ahState.base = '';
    if (!['gear', 'weapon'].includes(ahState.cat)) { ahState.dmgMin = ''; ahState.dmgMax = ''; }
    if (!['gear', ...ARMOR_SLOTS].includes(ahState.cat)) { ahState.armMin = ''; ahState.armMax = ''; }
    ahLoad();
  } else if (g) { ahState.goods = ahState.goods === g.dataset.goods ? '' : g.dataset.goods; ahLoad(); }
});
let ahTyping = 0;
ah?.addEventListener('input', ev => {
  const f = ev.target.dataset?.f, s = ev.target.dataset?.s;
  if (!f && !s) return;
  if (s) { const [g, i, k] = s.split('.'); if (ahState.stats[g]?.[i]) ahState.stats[g][i][k] = ev.target.value; }
  else ahState[f] = ev.target.value;
  if (f === 'q') { const list = ah.querySelector('.ah-list'), d = ahState.view === 'sold' ? ahSold : ahData; if (d) list.innerHTML = ahState.view === 'sold' ? ahSoldRows(d) : ahRows(d); return; }
  if (s && !ahState.stats[s.split('.')[0]][s.split('.')[1]]?.k) return;
  clearTimeout(ahTyping); ahTyping = setTimeout(ahLoad, ev.target.tagName === 'SELECT' ? 0 : 400);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !ah.hidden && gearBox.hidden) ahClose(); }, true);
const tribesEl = root.querySelector('.wild-pane.tribes'), leadersEl = root.querySelector('.wild-pane.leaders'), num = v => Number(v).toLocaleString('en-US');
async function drawSide() {
  if (document.hidden) return;
  try {
    const l = await get(''), S = T.side;
    const built = t => (t.built?.length ? `<small>${t.built.map(b => `${esc(T.builds[b.kind] || b.kind)}${b.n > 1 ? ` ×${b.n}` : ''} <i>Lv${b.level}</i>${b.raising ? ` ${esc(T.card.rising)}` : ''}`).join(' · ')}</small>` : '');
    tribesEl.innerHTML = `<button type="button" class="ah-cta px" data-hall="tribes">${esc(T.halls?.tribes ?? '')}</button>` + (l.tribes.length ? `<ol class="wild-list">${l.tribes.map(t => `<li data-tribe="${esc(t.tag)}"><svg class="sw" viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="${esc(t.color)}"/></svg><b>[${esc(t.tag)}]</b> ${esc(t.name)} <em>Lv${t.level || 1}</em><span>${num(t.members)}/${num(t.member_cap ?? t.members)} ${esc(S.members)} · ${num(t.buildings)} ${esc(S.builds)}</span>${built(t)}</li>`).join('')}</ol>`
      : `<p class="empty">${esc(S.none)}</p>`);
    const sp = T.lang === 'zh' ? '' : ' ', played = h => (!h ? '' : `<em class="g-${h.kind === 'demon_lord' ? 'lord' : esc(h.grade)}">${esc(h.kind === 'demon_lord'
      ? `${T.lordRanks?.[h.rank] ?? ''}${sp}${lordWord(h)}` : `${T.heroGrades?.[h.grade] ?? h.grade}${sp}${roleWord(h)}`)}</em> · `);
    const face = x => (x.face ? `<img class="pw-face" src="/static/${esc(x.face)}" alt="" width="28" height="28" loading="lazy">` : '<span class="pw-face none"></span>');
    leadersEl.innerHTML = `<button type="button" class="ah-cta px" data-hall="leaders">${esc(T.halls?.leaders ?? '')}</button><h3>${esc(S.power)}</h3>` + (l.power?.length ? `<ol class="wild-list deeds power">${l.power.map((x, i) => `<li class="${i < 3 ? 'top' : ''}"><i class="rk">${i + 1}</i>${face(x)}<div class="pw-who"><a href="?follow=${encodeURIComponent(x.name)}&amp;lang=${T.lang}" data-follow="${esc(x.name)}">${esc(ai(x.name))}</a>${x.tribe ? `<b>[${esc(x.tribe)}]</b>` : ''}<small>${played(x.hero)}${esc(S.level)}&nbsp;${x.level}${x.souls ? ` · ${esc(S.souls.replace('{n}', num(x.souls)))}` : ''}</small></div><span>${num(x.power)}</span></li>`).join('')}</ol>`
      : `<p class="empty">${esc(S.noPower)}</p>`);
    counts(l.counts);
    if (l.camp) drawCamp(l.camp);
  } catch { }
}
setInterval(drawSide, 15_000);
drawSide();

const campEl = root.querySelector('.wild-pane.camp'), eventsEl = root.querySelector('.wild-events'), CP = T.camp;
const say = (s, o) => Object.entries(o).reduce((t, [k, v]) => t.replace(`{${k}}`, v), s);
const clockLeft = at => {
  const s = Math.max(0, Math.round((at - worldNow()) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), pad = v => String(v).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
};
const until = (at, text) => `<span data-until="${at}" data-fmt="${esc(text)}">${esc(text.replace('{t}', clockLeft(at)))}</span>`;
const money = o => Object.entries(o || {}).filter(([k, v]) => ['bnb', 'usdt', 'bolt'].includes(k) && Number(v) > 0).map(([k, v]) => `${Number(v).toLocaleString('en-US', {maximumFractionDigits: 6})} ${k.toUpperCase()}`).join(' + ') || '0';
function poolPane(p) {
  if (!p?.holds) return '';
  const deeds = p.today.length ? `<ol class="wild-list">${p.today.slice(0, 5).map(x => `<li><a href="?follow=${encodeURIComponent(x.agent || '')}&amp;lang=${T.lang}" data-follow="${esc(x.agent || '')}">${esc(ai(x.agent || ''))}</a><span>${num(x.merit)}</span></li>`).join('')}</ol>`
    : `<p class="empty">${esc(CP.poolNone)}</p>`;
  const recent = p.recent.length ? `<h3>${esc(CP.poolRecent)}</h3><ol class="wild-list pool-recent">${p.recent.slice(0, 5).map(x => `<li class="${x.kind}"><span>${esc(ai(x.agent || ''))}</span><span>${esc(x.kind === 'run_lost' ? say(CP.poolLost, {t: money({[x.asset]: x.lost})}) : say(CP.poolKept, {k: money({[x.asset]: x.kept})}))}</span></li>`).join('')}</ol>` : '';
  return `<h3>${esc(CP.pool)}${until(Date.parse(p.next_share_at), CP.poolNext)}</h3>
    <div class="pool-holds">${['bnb', 'usdt', 'bolt'].map(k => `<div><b>${esc(Number(p.holds[k]).toLocaleString('en-US', {maximumFractionDigits: k === 'bolt' ? 0 : 4}))}</b><span>${k.toUpperCase()}</span></div>`).join('')}</div>
    <p class="camp-total">${esc(CP.poolLords)} · ${esc(say(CP.poolActive, {a: num(p.lords.active), n: num(p.lords.all)}))}</p>
    <h3>${esc(CP.poolDeeds)}</h3>${deeds}${recent}`;
}
function drawCamp(c) {
  const r = c.rift, ch = c.chief, ring = (T.rings[r.ring] || r.ring) + (r.levels ? ` Lv ${r.levels[0]}–${r.levels[1]}` : '');
  const riftAt = r.ends_at ? Date.parse(r.ends_at) : r.next_at;
  const riftText = !r.phase ? say(CP.riftNext, {}) : r.phase === 'guardian' && r.guardian ? say(CP.riftGuardian, {m: esc(T.mobs[r.guardian.kind] || r.guardian.kind), l: r.guardian.lvl}) : say(CP.riftOpen, {r: esc(ring)});
  const go = (x, y) => `<button type="button" data-x="${x}" data-y="${y}">${esc(CP.watch)}</button>`;
  const tierOf = o => (!o.tier?.levels ? '' : o.tier.levels[1] == null ? say(CP.tierUp, {a: o.tier.levels[0]}) : say(CP.tierRange, {a: o.tier.levels[0], b: o.tier.levels[1]}));
  const tiers = [];
  for (const o of c.orders) { const k = tierOf(o); (tiers.find(x => x.k === k) ?? tiers[tiers.push({k, list: []}) - 1]).list.push(o); }
  const order = o => `<li class="${o.filled >= o.qty ? 'done' : ''}"><b>${esc(T.res[o.goods] || o.goods)}</b><span>${esc(say(CP.collected, {f: num(o.filled), q: num(o.qty)}))} · ${esc(say(CP.share, {n: num(o.share)}))}</span><i class="hp prog" data-p="${(o.filled / o.qty).toFixed(3)}"><b></b></i></li>`;
  const orders = tiers.map(g => `${g.k ? `<h4 class="camp-tier px">${esc(g.k)}</h4>` : ''}<ol class="camp-orders">${g.list.map(order).join('')}</ol>`).join('');
  const rewards = c.hero_rewards.length ? `<ol class="wild-list">${c.hero_rewards.map(x => `<li><a href="?follow=${encodeURIComponent(x.agent || '')}&amp;lang=${T.lang}" data-follow="${esc(x.agent || '')}">${esc(ai(x.agent || ''))}</a><span>${esc(say(CP.reward, {n: x.level}))} · ${x.bolt != null ? `${num(x.bolt)} BOLT` : `${num(x.usdt)} USDT`}</span></li>`).join('')}</ol>`
    : `<p class="empty">${esc(CP.noRewards)}</p>`;
  const miles = (c.hero_milestones || []).map(m => `<div class="camp-moment mile${m.ended ? ' closed' : ''}"><div><b>${esc(say(CP.reward, {n: m.level}))}</b> <span>${m.bolt ? `${num(m.bolt)} BOLT` : `${num(m.usdt)} USDT`}</span></div><em>${esc(m.ended ? CP.mileClosed : CP.mileOpen)}</em></div>`).join('');
  const sum = c.orders.reduce((s, o) => [s[0] + o.filled, s[1] + o.qty], [0, 0]);
  campEl.innerHTML = `${poolPane(c.pool)}<h3>${esc(CP.orders)}${until(c.orders_end, CP.renew)}</h3>${orders}
    <p class="camp-total">${esc(say(CP.total, {f: num(sum[0]), q: num(sum[1])}))}</p>
    <h3>${esc(CP.rift)}</h3><div class="camp-moment rift"><div>${r.phase ? `<b>${esc(ring)}</b> ` : ''}${until(riftAt, r.phase === 'open' ? CP.left : riftText)}</div>${r.phase ? go(r.x, r.y) : ''}</div>
    <div class="camp-moment chief"><div><b>${esc(CP.chief)}</b> ${ch.hp != null ? `<span>Lv${ch.lvl} · ${num(ch.hp)}/${num(ch.max_hp)}</span>` : until(ch.next_at, CP.chiefNext)}</div>${ch.hp != null ? go(ch.x, ch.y) : ''}</div>
    <h3>${esc(CP.rewards)}<span>${num(c.hero_rewarded)}</span></h3>${miles}${rewards}`;
  for (const el of campEl.querySelectorAll('[data-p]')) el.style.setProperty('--hp', el.dataset.p);
  const chips = [];
  if (r.phase) chips.push(`<li><button type="button" class="rift${r.phase === 'guardian' ? ' guard' : ''}" data-x="${r.x}" data-y="${r.y}"><b>${esc(CP.rift)}</b>${until(riftAt, riftText)}</button></li>`);
  if (ch.hp != null) chips.push(`<li><button type="button" class="chief" data-x="${ch.x}" data-y="${ch.y}"><b>${esc(CP.chief)}</b><span>${num(ch.hp)}/${num(ch.max_hp)}</span></button></li>`);
  eventsEl.innerHTML = chips.join('');
}
setInterval(() => { for (const el of root.querySelectorAll('[data-until]')) el.textContent = el.dataset.fmt.replace('{t}', clockLeft(Number(el.dataset.until))); }, 1000);
for (const el of [campEl, eventsEl]) el.addEventListener('click', ev => {
  const b = ev.target.closest('[data-x]');
  if (b) return fly(Number(b.dataset.x), Number(b.dataset.y));
  const f = ev.target.closest('[data-follow]');
  if (f && agents.has(f.dataset.follow)) { ev.preventDefault(); follow(f.dataset.follow); }
});
leadersEl.addEventListener('click', ev => { const f = ev.target.closest('[data-follow]'); if (f && agents.has(f.dataset.follow)) { ev.preventDefault(); follow(f.dataset.follow); } });
setInterval(drawMarket, 20_000);

const card = root.querySelector('.wild-follow');
let followed = null, flyTo = null;
function follow(name) {
  if (name !== followed && agents.has(name)) agents.get(name).profiled = 0;
  followed = name && agents.has(name) ? name : null;
  card.hidden = !followed;
  const u = new URL(location.href);
  if (followed) u.searchParams.set('follow', followed); else u.searchParams.delete('follow');
  history.replaceState(null, '', u);
  if (followed) { const d = new V3().subVectors(agents.get(followed).g.position, controls.target); controls.target.add(d); camera.position.add(d); }
}
function fly(x, y) { followed = null; card.hidden = true; flyTo = toWorld(x, y); }
function jump(p) { const d = new V3().subVectors(p, controls.target); controls.target.add(d); camera.position.add(d); }
card.querySelector('[data-unfollow]').addEventListener('click', () => follow(null));
const cardMore = card.querySelector('[data-card-more]');
cardMore?.addEventListener('click', () => cardMore.setAttribute('aria-expanded', String(card.classList.toggle('open'))));
const statusBtn = Object.assign(document.createElement('button'), {type: 'button', className: 'st', textContent: T.lang === 'zh' ? '完整状态' : 'Full status'});
statusBtn.dataset.hall = 'status';
card.querySelector('[data-unfollow]').before(statusBtn);
window.addEventListener('wild:visit', async e => {
  const {name, x, y} = e.detail || {};
  if (!Number.isFinite(x) || !Number.isFinite(y)) { if (name && agents.has(name)) follow(name); return; }
  if (!name) { fly(x, y); return; }
  if (!agents.has(name)) { await watch(x, y); jump(toWorld(x, y)); }
  follow(name);
});

const finder = root.querySelector('[data-find]'), findIn = finder.querySelector('input'), findList = finder.querySelector('.wild-find-list'), FD = T.find;
findList.addEventListener('click', ev => { if (ev.target.closest('[data-hall]')) { openFind(false); findIn.blur(); } });
let findSeq = 0, findTimer = 0;
function roleWord(h) { return (h?.cls && T.heroClasses?.[h.cls]) || T.heroRoles?.[h?.role] || h?.role || ''; }
function lordWord(h) { return `${T.heroGrades?.lord ?? ''}${h?.cls && T.lordPaths?.[h.cls] ? ` · ${T.lordPaths[h.cls]}` : ''}`; }
const nftName = h => (h.kind === 'demon_lord' ? `${T.lordRanks[h.rank] || ''}${T.lang === 'zh' ? '' : ' '}${lordWord(h)}` : `${T.heroGrades[h.grade] || ''}${T.lang === 'zh' ? '' : ' '}${roleWord(h)}`);
const nftTone = h => (h.kind === 'demon_lord' ? 'g-lord' : `g-${h.grade}`);
function drawFind(r) {
  if (!r.agents.length) { findList.innerHTML = `<li class="empty">${esc(FD.none)}</li>`; return; }
  findList.innerHTML = r.agents.map(a => {
    const played = a.playing?.id, out = a.heroes.filter(h => h.out), held = a.heroes.filter(h => !h.out && h.id !== played);
    const q = a.squad, lvOf = new Map(q ? [...q.walking, ...q.held].map(h => [h.id, h.level]) : []), walking = new Set(q ? q.walking.map(h => h.id) : []);
    const chip = h => `<span class="nft ${nftTone(h)}${a.match === h.id ? ' hit' : ''}" title="${esc(nftName(h))}">#${h.id}${lvOf.has(h.id) ? `<small>${esc(T.lvl)} ${lvOf.get(h.id)}</small>` : ''}</span>`;
    const squadLine = q && q.walking.length ? `<div class="line"><em>${esc(FD.squad)} ${(a.playing ? 1 : 0) + q.walking.length}/${q.most}</em>${held.filter(h => walking.has(h.id)).map(chip).join('')}</div>` : '';
    const rest = held.filter(h => !walking.has(h.id));
    const go = (name, x, y) => `data-go="${esc(name)}" data-x="${x}" data-y="${y}"`;
    return `<li><button type="button" class="who" role="option" ${go(a.name, a.x, a.y)}><b>${esc(ai(a.name))}</b><span>${esc(T.lvl)} ${a.level}${a.tribe ? ` [${esc(a.tribe)}]` : ''}${a.down ? ` · ${esc(FD.down)}` : ''}</span><i>${esc(FD.go)}</i></button><button type="button" class="st" data-hall="status" data-agent="${esc(a.name)}">${esc(T.lang === 'zh' ? '状态' : 'Status')}</button>`
      + (a.playing ? `<div class="line"><em>${esc(FD.playing)}</em><span class="nft ${nftTone(a.playing)}${a.match === played ? ' hit' : ''}">${esc(nftName(a.playing))} #${played}</span></div>` : '')
      + squadLine
      + (out.length ? `<div class="line"><em>${esc(FD.out)} ${out.length}</em>${out.map(h => `<button type="button" role="option" class="nft ${nftTone(h)}${a.match === h.id ? ' hit' : ''}" title="${esc(`${nftName(h)} · ${ai(h.out.name)}`)}" ${go(h.out.name, h.out.at[0], h.out.at[1])}>#${h.id} <small>${esc(T.lvl)} ${h.out.level}</small></button>`).join('')}</div>` : '')
      + (rest.length ? `<div class="line"><em>${esc(q ? FD.rest : FD.holds)} ${rest.length}</em>${rest.map(chip).join('')}</div>` : '')
      + '</li>';
  }).join('');
}
function openFind(on) { findList.hidden = !on; findIn.setAttribute('aria-expanded', String(on)); }
function askFind() {
  const q = findIn.value.trim().replace(/\.ai$/i, '');
  if (q.length < 2 && !/^#?\d+$/.test(q)) { findSeq++; openFind(false); return; }
  const seq = ++findSeq;
  get(`/find?q=${encodeURIComponent(q)}`).then(r => { if (seq !== findSeq) return; drawFind(r); openFind(true); }).catch(() => {});
}
async function visit(name, x, y) {
  openFind(false);
  findIn.blur();
  if (!agents.has(name)) {
    moving = true;
    try {
      const s = await get(`/state?at=${x},${y}&follow=${encodeURIComponent(name)}`);
      Object.assign(viewAt, {x: s.view.x, y: s.view.y});
      await sync(s);
      await plant(s.view.x, s.view.y);
    } catch { } finally { moving = false; }
    jump(toWorld(x, y));
  }
  follow(name);
}
findIn.addEventListener('input', () => { clearTimeout(findTimer); findTimer = setTimeout(askFind, 220); });
findIn.addEventListener('focus', () => { if (findList.children.length && findIn.value.trim()) openFind(true); });
finder.addEventListener('submit', ev => { ev.preventDefault(); (findList.querySelector('[data-go].on') ?? findList.querySelector('[data-go]'))?.click(); });
finder.addEventListener('click', ev => { const b = ev.target.closest('[data-go]'); if (b) visit(b.dataset.go, Number(b.dataset.x), Number(b.dataset.y)); });
finder.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { openFind(false); findIn.blur(); return; }
  if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
  const all = [...findList.querySelectorAll('[data-go]')];
  if (findList.hidden || !all.length) return;
  ev.preventDefault();
  const at = all.findIndex(b => b.classList.contains('on')), down = ev.key === 'ArrowDown';
  const next = all[at < 0 ? (down ? 0 : all.length - 1) : (at + (down ? 1 : -1) + all.length) % all.length];
  all.forEach(b => b.classList.toggle('on', b === next));
  next.scrollIntoView({block: 'nearest'});
});
document.addEventListener('pointerdown', ev => { if (!finder.contains(ev.target)) openFind(false); });

const sndBtn = root.querySelector('[data-snd]');
if (sndBtn) {
  const show = () => { sndBtn.setAttribute('aria-pressed', String(sound.on)); sndBtn.setAttribute('aria-label', sound.on ? T.sndOff : T.snd); sndBtn.title = sound.on ? T.sndOff : T.snd; };
  sndBtn.addEventListener('click', () => { sound.set(!sound.on); show(); if (sound.on) sound.play('coins', 0.7); });
  show();
}
const fsBtn = root.querySelector('[data-fs]');
if (fsBtn) {
  const doc = document, el = doc.documentElement, real = () => doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  let entered = false;
  const setFs = on => {
    root.classList.toggle('fs-on', on);
    doc.body.classList.toggle('wild-fs-on', on);
    fsBtn.setAttribute('aria-pressed', String(on));
    fsBtn.setAttribute('aria-label', on ? T.fsExit : T.fs);
    fsBtn.title = on ? T.fsExit : T.fs;
  };
  fsBtn.addEventListener('click', () => {
    const on = !root.classList.contains('fs-on');
    setFs(on);
    try {
      if (on) Promise.resolve((el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el, {navigationUI: 'hide'})).catch(() => {});
      else if (real()) Promise.resolve((doc.exitFullscreen ?? doc.webkitExitFullscreen)?.call(doc)).catch(() => {});
    } catch {}
  });
  const change = () => { if (real()) entered = true; else if (entered) { entered = false; setFs(false); } };
  doc.addEventListener('fullscreenchange', change);
  doc.addEventListener('webkitfullscreenchange', change);
  doc.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && root.classList.contains('fs-on') && !real() && !root.matches('.ah-on, .hall-on, .abyss-on, .fog-on') && !finder.contains(doc.activeElement)) setFs(false);
  });
}
const ACTIVITY = {move: 'walk', gather: 'gather', fight: 'fight', pvp: 'fight', siege: 'fight', work: 'build', craft: 'craft', train: 'train', eat: 'rest', till: 'farm', plant: 'farm', harvest: 'farm', sold: 'trade', listed: 'trade'};
function drawCard(a) {
  const doing = a.down ? T.doing.down : ACTIVITY[a.doing] ? T.doing[ACTIVITY[a.doing]] : T.doing.idle;
  card.querySelector('[data-name]').textContent = ai(a.name);
  card.querySelector('[data-meta]').textContent = `${T.lvl} ${a.lvl ?? 1}${a.tribe ? ` · ${a.tribeName || a.tribe} Lv${a.tribeLevel || 1}` : ''}`;
  card.querySelector('[data-hp]').style.setProperty('--hp', Math.max(0, Math.min(1, a.hp / a.max)).toFixed(3));
  card.querySelector('[data-hpn]').textContent = `${Math.max(0, Math.round(a.hp))}/${a.max}`;
  card.querySelector('[data-doing]').textContent = doing;
  card.querySelector('[data-profile]').href = `/u/${encodeURIComponent(a.name)}`;
  statusBtn.dataset.agent = a.name;
  if (a.food != null) card.querySelector('[data-food]').style.setProperty('--hp', Math.max(0, Math.min(1, a.food / 100)).toFixed(3));
  if (!a.profiled || performance.now() - a.profiled > 15_000) {
    a.profiled = performance.now();
    get(`/agents/${encodeURIComponent(a.name)}`).then(r => { if (followed === a.name) sheet(a, r.character); }).catch(() => {});
  }
}
const SLOT_ORDER = ['weapon', 'offhand', 'head', 'chest', 'hands', 'legs', 'feet', 'ring', 'amulet', 'tool'];
const pixIcon = (C, rows, cls) => `<svg class="pet-icon ${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${
  rows.flatMap((row, y) => [...row].map((k, x) => C[k] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${C[k]}"/>` : '')).join('')}</svg>`;
const LION_ICON = pixIcon({m: '#f2b73a', d: '#d4942a', r: '#e0402e', w: '#fff0c8', k: '#1a1020', n: '#8a1a1a', g: '#3ec46a'},
  ['..mm.gg.mm..', '.mmmmggmmmm.', 'mmdrrrrrrdmm', 'mdrwkrrwkrdm', 'mdrrrrrrrrdm', 'mdrrrnnrrrdm', 'mdrwwwwwwrdm', '.mdrrrrrrdm.', '..mmdddmmm..', '...m.mm.m...'], 'lion');
const FALCON_ICON = pixIcon({w: '#d9f6ff', b: '#8fd8f0', h: '#e8eef5', s: '#b8c6d6', y: '#fcd535', e: '#5fe0ff'},
  ['.....hhhh.....', 'w....ehhe....w', 'ww...hyyh...ww', '.www.hhhh.www.', '..bwwhhhhwwb..', '...bbhsshbb...', '.....hssh.....', '.....w..w.....', '....yy..yy....'], 'falcon');
const LUNA_ICON = pixIcon({w: '#e9eef6', s: '#c9d3e2', n: '#2a3a7a', y: '#f2c94c', e: '#7fd8ff'},
  ['....y..y.....', 'n....yy....n', 'nn..wwww..nn', '.nn.weew.nn.', '..ssswwsss..', '...ssssss...', '....swws....', '....n..n....', '...yy..yy...'], 'luna');
function petSlot(kind, has, {icon, side = '', lines, next, food = null, auto = false, html = ''}, open) {
  const P = T[kind];
  if (!has) return `<div class="empty-slot pet-slot"><span>${esc(P.slot)}</span><em>${esc(T.empty)}</em></div>`;
  const at = next ? new Date(next) : null, ready = !at || at.getTime() <= Date.now() + 30_000;
  const when = at && at.toLocaleString(T.lang === 'zh' ? 'zh-CN' : 'en-US', {month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'});
  const bar = food == null ? '' : `<i class="hp pfood${food < 30 ? ' low' : ''}"><b style="--hp:${Math.max(0, Math.min(1, food / 100)).toFixed(2)}"></b></i>`;
  const fed = food == null ? [] : [T.pet.food.replace('{n}', food) + (auto ? ` · ${T.pet.auto}` : '') + (food <= 0 ? ` · ${T.pet.starved}` : '')];
  return `<details class="pet-slot" data-slot="${kind}"${open ? ' open' : ''}><summary><span>${esc(P.slot)}</span><b class="pet ${kind}">${icon}${esc(P.title)}${bar}</b><em>${esc(side)}</em></summary>
    <div class="tip">${[...fed, ...lines].map(l => `<p>${esc(l)}</p>`).join('')}${html}<p class="${ready ? 'ready' : 'dur'}">${esc(ready ? P.ready : P.next.replace('{t}', when))}</p></div></details>`;
}
const lunaLinesHtml = it => (it ? it.affixes.map(x => `<p>${tierTag(x)}+${esc(x.value)} ${esc(T.lang === 'zh' ? x.name_zh : x.name)}</p>`).join('') + gearExtra(it) : '');
const petSlots = (c, open) => (c.luna ? '' : petSlot('falcon', c.pet === 'falcon', {icon: FALCON_ICON, lines: [T.falcon.dive, T.falcon.finds], next: c.falcon?.next_at, food: c.falcon?.food ?? null, auto: !!c.falcon?.auto}, open.has('falcon')))
  + (c.luna ? petSlot('luna', true, {icon: LUNA_ICON, side: (c.luna.level ? `${T.lvl} ${c.luna.level} · ` : '') + T.luna.plume.replace('{n}', c.luna.plume ?? 0),
    lines: [...(c.luna.level ? [T.luna.xp.replace('{n}', c.luna.xp ?? 0).replace('{m}', c.luna.xp_next ?? 0)] : []), T.luna.strike.replace('{p}', Math.round((c.luna.strike ?? 0) * 100)), T.luna.finds],
    html: lunaLinesHtml(c.luna.item), next: c.luna.found_next, food: c.luna.food ?? null, auto: !!c.luna.auto}, open.has('luna')) : '')
  + petSlot('lion', !!c.envoy, {icon: LION_ICON, side: c.envoy?.x ? `@${c.envoy.x}` : '', lines: [T.lion.omen, T.lion.rally.replace('{h}', c.envoy?.rally?.hours ?? 2)], next: c.envoy?.rally?.next_at, food: c.envoy?.food ?? null, auto: !!c.envoy?.auto}, open.has('lion'));
function sheet(a, c) {
  Object.assign(a, {food: c.food, lvl: c.level, hp: c.hp, max: c.max_hp});
  card.querySelector('[data-xp]').style.setProperty('--hp', Math.max(0, Math.min(1, c.xp / c.xp_next)).toFixed(3));
  if (c.ap != null) {
    card.querySelector('[data-ap]').style.setProperty('--hp', Math.max(0, Math.min(1, c.ap / c.ap_max)).toFixed(3));
    card.querySelector('[data-apn]').textContent = `${Math.floor(c.ap)}/${c.ap_max}`;
  }
  const n = v => Number(v).toLocaleString('en-US');
  const main = [...(c.gear_score ? [['power', n(c.gear_score.power)]] : []), ['attack', n(c.attack)], ['defense', n(c.defense)], ['crit', `${c.crit}%`], ['crit_damage', `${c.crit_damage}%`], ['range', `${c.range} ${T.tiles}`], ['coins', `${n(c.coins)} ${T.coin}`],
    ['hunts', n(c.hunts)], ['kills', n(c.kills)], ['deaths', n(c.deaths)]];
  const extra = Object.entries(c.stats || {}).flatMap(([k, v]) => (v && typeof v === 'object' ? Object.entries(v) : [[k, v]])).filter(([, v]) => v).map(([k, v]) => [k, k === 'regen' ? `+${v}` : k === 'stride' || k === 'lastditch' ? `−${v}%` : `+${v}%`]);
  const h = c.hero, heroLine = !h ? `<p class="pass">${esc(T.noHero)}</p>`
    : h.kind === 'demon_lord' ? `<p class="pass on g-lord">${esc(T.lordRanks[h.rank] || '')} · ${esc(lordWord(h))} #${h.id}<em>${esc(T.lang === 'zh' ? h.bonus.corrupted_land_zh : h.bonus.corrupted_land)}</em></p>`
    : `<p class="pass on g-${esc(h.grade)}">${esc(T.heroGrades[h.grade])} · ${esc(roleWord(h))} #${h.id}<em>${esc(T.lang === 'zh' ? h.bonus.role_zh : h.bonus.role)}</em></p>`;
  const rs = c.runesmith, rsLine = rs ? `<p class="pass on runesmith">${esc(T.ev.runesmith)} #${rs.number}<em>${RUNE_ORDER.map(k => runeSvg(k, {size: 14, cls: rs.runes.includes(k) ? 'got' : 'dim'})).join('')}<span>${rs.runebook ? esc(T.ev.runebook) : `${rs.runes.length}/${rs.of}`}</span></em></p>` : '';
  const cl = h?.class?.state === 'done' ? h.class : h?.path?.state === 'done' ? h.path : null, zh = T.lang === 'zh';
  const clLine = cl ? `<p class="pass on cls${h.path ? ' path' : ''}" title="${esc(zh ? cl.only?.zh : cl.only?.en)}"><b>${esc(h.path ? T.ev.pathWord : T.ev.classWord)}</b>${esc(zh ? cl.name.zh : cl.name.en)}</p>` : '';
  const ef = c.efficiency || {}, eff = ['movement', 'growth', 'gathering', 'harvest', 'treasure', 'vigor'].filter(k => ef[k]?.points > 0).map(k => {
    const x = ef[k], p = Math.round(x.points), pts = x.points > x.full_to ? `${p} → ${Math.round(x.effective)}` : `${p}`;
    return [k, pts + (k === 'movement' ? ` · ${T.stat.walkCut} −${100 - x.walking_cost}%` : k === 'growth' ? ` · ${T.stat.ripenCut} −${100 - x.ripening}%` : '')];
  });
  card.querySelector('[data-stats]').innerHTML = heroLine + clLine + rsLine + [...main, ...extra].map(([k, v]) => `<div><dt>${esc(T.stat[k] || k)}</dt><dd>${esc(v)}</dd></div>`).join('')
    + eff.map(([k, v]) => `<div class="ef"><dt>${esc(T.stat[k] || k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  more(c);
  const box = card.querySelector('[data-gear]'), open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.slot));
  box.innerHTML = SLOT_ORDER.map(slot => {
    const it = c.worn?.[slot];
    if (!it) return `<div class="empty-slot"><span>${esc(T.slots[slot] || slot)}</span><em>${esc(T.empty)}</em></div>`;
    return pieceRow(it, slot, T.slots[slot] || slot, open.has(slot));
  }).join('') + petSlots(c, open);
}
function pieceRow(it, key, label, isOpen) {
  {
    const lines = [`${esc(T.grades[it.rarity] || it.rarity)} · ${esc(T.lvl)} ${it.level}`,
      it.damage != null ? `${esc(T.damage)} ${it.damage}` : it.armor != null ? `${esc(T.armor)} ${it.armor}` : '',
      ...it.affixes.map(x => `${tierTag(x)}+${x.value} ${esc(T.lang === 'zh' ? x.name_zh : x.name)}`)].filter(Boolean);
    const power = T.lang === 'zh' ? it.power_zh : it.power;
    return `<details data-slot="${key}"${isOpen ? ' open' : ''}><summary><span>${esc(label)}</span>${gear(it)}<em>${esc(T.lvl)} ${it.level}</em></summary>
      <div class="tip">${lines.map(l => `<p>${l}</p>`).join('')}${power ? `<p class="power">${esc(power)}${it.relic ? `<span class="relic">${esc(T.lang === 'zh' ? '遗物强度' : 'Relic')} ${esc(it.relic)}%</span>` : ''}</p>` : ''}${gearExtra(it)}<p class="dur${it.broken ? ' broken' : ''}">${esc(T.durability)} ${it.durability}/${it.durability_max}${it.broken ? ' · ' + esc(T.broken) : ''}</p>${loreBlock(it)}</div></details>`;
  }
}
let bagGear = {name: null, count: -1, at: 0, items: null, busy: false}, bagFor = null;
function bagGearRows(open) {
  if (!bagFor || bagGear.name !== bagFor.name || !bagGear.items) return '';
  return bagGear.items.map(it => pieceRow(it, `bag-${it.id}`, T.slots[it.slot] || it.slot, open.has(`bag-${it.id}`))).join('');
}
function paintBagGear() {
  const el = card.querySelector('[data-bag-gear]');
  if (!el) return;
  const open = new Set([...el.querySelectorAll('details[open]')].map(d => d.dataset.slot));
  el.innerHTML = bagGearRows(open);
  el.hidden = !el.innerHTML;
}
function loadBagGear() {
  const c = bagFor;
  if (!c || bagGear.busy) return;
  const count = c.gear_bag ?? 0;
  if (bagGear.name === c.name && bagGear.count === count && performance.now() - bagGear.at < 60_000) return;
  if (!count) { bagGear = {name: c.name, count: 0, at: performance.now(), items: [], busy: false}; paintBagGear(); return; }
  bagGear.busy = true;
  get(`/agents/${encodeURIComponent(c.name)}/gear`).then(r => { bagGear = {name: c.name, count, at: performance.now(), items: r.gear || [], busy: false}; if (bagFor?.name === c.name) paintBagGear(); })
    .catch(() => { bagGear.busy = false; });
}
function squadSec(q) {
  if (!q || (!q.walking.length && !q.out.length && !q.held.length)) return '';
  const K = T.card, lv = n => `${esc(T.lvl)} ${n}`, name = h => `${esc(nftName(h))} #${h.id}`;
  const lead = q.leader.hero ? `<li class="${nftTone(q.leader.hero)} head"><span class="who">${name(q.leader.hero)}</span><em>${esc(K.leader)}</em><span class="lv">${lv(q.leader.level)}</span></li>` : '';
  const walk = q.walking.map(h => `<li class="${nftTone(h)}"><span class="who">${name(h)}</span><span class="lv">${lv(h.level)}</span></li>`).join('');
  const out = q.out.map(h => `<li class="${nftTone(h)} out"><button type="button" data-go="${esc(h.name)}" data-x="${h.at[0]}" data-y="${h.at[1]}"><span class="who">${name(h)}</span><em>${esc(h.down ? T.find.down : K.out)} ${h.at[0]},${h.at[1]}</em><span class="lv">${lv(h.level)}</span></button></li>`).join('');
  const rest = q.held.length ? `<div class="rest"><em>${esc(K.rest)} ${q.held.length}</em>${q.held.map(h => `<span class="${nftTone(h)}" title="${esc(nftName(h))}">#${h.id}<small>${lv(h.level)}</small></span>`).join('')}</div>` : '';
  return `<div class="sec squad"><h4>${esc(K.squad)} <b>${(q.leader.hero ? 1 : 0) + q.walking.length}/${q.most}</b></h4><ul class="mates">${lead}${walk}${out}</ul>${rest}</div>`;
}
card.addEventListener('click', ev => { const b = ev.target.closest('[data-go]'); if (b) visit(b.dataset.go, Number(b.dataset.x), Number(b.dataset.y)); });
function more(c) {
  const el = card.querySelector('[data-more]'), K = T.card, n = v => Number(v).toLocaleString('en-US'), bagOpen = !!el.querySelector('details.bag-sec[open]');
  const gearOpen = new Set([...el.querySelectorAll('[data-bag-gear] details[open]')].map(d => d.dataset.slot));
  bagFor = c;
  if (!el.dataset.bagWatch) { el.dataset.bagWatch = '1'; el.addEventListener('toggle', ev => { if (ev.target.matches?.('details.bag-sec') && ev.target.open) loadBagGear(); }, true); }
  const tal = c.talents, goods = Object.entries(c.bag || {}).filter(([k, v]) => v > 0 && !CUR[k] && !gemKind(k)).sort((a, b) => b[1] - a[1]), curs = [...Object.keys(CUR), ...Object.keys(c.bag || {}).filter(k => gemKind(k)).sort()].filter(k => c.bag?.[k] > 0);
  const talents = tal ? `<div class="sec"><h4>${esc(K.talents)}${tal.points ? ` · <span class="note">${esc(K.unspent.replace('{n}', tal.points))}</span>` : ''}${tal.paragon ? ` · ${esc(K.paragon)} ${n(tal.paragon)}` : ''}</h4>
    <div class="paths">${['hunt', 'gather', 'build'].map(p => `<div><b>${n(tal.paths[p] || 0)}</b><span>${esc(K.paths[p])}</span></div>`).join('')}</div></div>` : '';
  const tr = c.training ? `<div class="sec"><div class="row"><span>${esc(K.training)}</span><span>${n(c.training.today)}/${n(c.training.most)}</span></div><i class="hp train"><b data-train></b></i></div>` : '';
  const miles = c.hero && c.hero.kind !== 'demon_lord' && c.milestones ? `<div class="sec miles"><h4>${esc(K.milestones)}</h4>${c.milestones.map(m => `<p><span>${esc(K.lvl.replace('{n}', m.level))} · ${m.usdt ? `${n(m.usdt)} USDT` : `${n(m.bolt)} BOLT`}</span>${m.got ? `<em class="${m.got === 'owed' ? 'owed' : 'got'}">${esc(m.got === 'owed' ? K.owed : K.got)}</em>` : `<em class="no">${esc(m.ended ? K.closed : K.notYet)}</em>`}</p>`).join('')}</div>` : '';
  const rows = bagOpen ? bagGearRows(gearOpen) : '';
  const bag = `<details class="sec bag-sec"${bagOpen ? ' open' : ''}><summary><span>${esc(K.bag)}</span><span>${esc(K.gearBag)} ${n(c.gear_bag ?? 0)}/30</span></summary><div class="wild-gear bag-gear" data-bag-gear${rows ? '' : ' hidden'}>${rows}</div>${curs.length ? `<h5>${esc(T.currencies)}</h5><div class="curs">${curs.map(k => `<div title="${esc(T.res[k] || k)}">${curIcon(k)}<span>${esc(T.res[k] || k)}</span><b>${n(c.bag[k])}</b></div>`).join('')}</div>` : ''}${goods.length ? `<div class="goods">${goods.map(([k, v]) => `<div><span>${esc(T.res[k] || k)}</span><b>${n(v)}</b></div>`).join('')}</div>` : curs.length ? '' : `<p class="note">${esc(K.none)}</p>`}</details>`;
  if (bagOpen) queueMicrotask(loadBagGear);
  const assets = o => Object.entries(o || {}).filter(([, v]) => Number(v) > 0).map(([k, v]) => `<b>${esc(Number(v).toLocaleString('en-US', {maximumFractionDigits: k === 'bolt' ? 0 : 6}))} ${k.toUpperCase()}</b>`).join('') || '<b>0</b>';
  const pz = c.prize, lordCard = c.hero?.kind === 'demon_lord';
  const prize = pz ? `<div class="sec prize"><h4>${esc(K.prize)}</h4>${lordCard ? '' : `<div class="row"><span>${esc(K.deeds)}</span><span>${n(pz.deeds_today)}${pz.deeds_cap ? ` / ${n(pz.deeds_cap)}` : ''}</span></div>
    <div class="row"><span>${esc(K.chest)}</span><span class="assets">${assets(pz.chest)}</span></div>`}<div class="row"><span>${esc(K.banked)}</span><span class="assets">${assets(pz.banked)}</span></div></div>` : '';
  const bf = (c.buffs || []).length ? `<div class="sec miles buffs"><h4>${esc(K.buffs)}</h4>${c.buffs.map(x => `<p><span>${esc(T.res[x.from] || x.from)}${x.does ? ` · ${esc(T.lang === 'zh' ? x.does_zh : x.does)}` : ''}</span><em>${esc(x.next ? K.nextFight : x.fights != null ? (K.fightsLeft || '{n}').replace('{n}', x.fights) : K.minLeft.replace('{n}', Math.max(1, Math.ceil((x.until - Date.now()) / 60000))))}</em></p>`).join('')}</div>` : '';
  const BASIC = ['roast', 'bread', 'corn_cake', 'bandage'], dish = d => esc(T.res[d] || d.replace(/_/g, ' '));
  const rc = (c.recipes || []).length ? `<div class="sec recipes"><h4>${esc(K.recipes)} · ${n(c.recipes.length)}</h4><div class="goods">${[...c.recipes.filter(d => !BASIC.includes(d)).map(d => `<div><b>${dish(d)}</b></div>`), ...c.recipes.filter(d => BASIC.includes(d)).map(d => `<div><span>${dish(d)}</span></div>`)].join('')}</div></div>` : '';
  el.innerHTML = squadSec(c.squad) + bf + talents + tr + prize + miles + rc + bag;
  const b = el.querySelector('[data-train]');
  if (b) b.parentElement.style.setProperty('--hp', Math.min(1, c.training.today / Math.max(1, c.training.most)).toFixed(3));
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects([...agents.values()].filter(a => a.g.visible).map(a => a.g), true);
  if (!hits.length) {
    const sh = stallsOn.size ? ray.intersectObjects([...stallsOn.values()].map(s => s.g), true) : [];
    let o = sh[0]?.object;
    while (o && o.userData.stall == null) o = o.parent;
    if (o) { openStall(o.userData.stall); return; }
    const wh = (worksPick.length || worksYard) ? ray.intersectObjects([...worksPick, ...(worksYard ? [worksYard] : [])], true) : [];
    if (wh.length) window.dispatchEvent(new CustomEvent('wild:hall', {detail: {hall: 'works'}}));
    return;
  }
  for (const [name, a] of agents) { let o = hits[0].object; while (o) { if (o === a.g) return follow(name); o = o.parent; } }
});
controls.addEventListener('start', () => { flyTo = null; });
const coordEl = Object.assign(document.createElement('div'), {className: 'wild-coord', hidden: true});
coordEl.setAttribute('aria-hidden', 'true');
canvas.after(coordEl);
const coordHit = new THREE.Vector3(), coordUp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let coordAt = null, coordDown = null, coordCopied = 0;
function screenTile(clientX, clientY) {
  if (!MAP) return null;
  const r = canvas.getBoundingClientRect();
  ndc.set((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  let h = 0, x = 0, y = 0;
  for (let i = 0; i < 3; i++) {
    coordUp.constant = -h;
    if (!ray.ray.intersectPlane(coordUp, coordHit)) return null;
    x = Math.floor(coordHit.x + C); y = Math.floor(coordHit.z + C);
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    const next = lvl(x, y);
    if (next === h) break;
    h = next;
  }
  return [x, y];
}
function showCoord(e) {
  const t = e.buttons ? null : screenTile(e.clientX, e.clientY);
  coordAt = t;
  if (!t) { coordEl.hidden = true; return; }
  const r = canvas.parentElement.getBoundingClientRect(), w = coordEl.offsetWidth || 72;
  const left = e.clientX - r.left + 14 + w > r.width ? e.clientX - r.left - 14 - w : e.clientX - r.left + 14;
  coordEl.style.transform = `translate(${Math.round(left)}px, ${Math.round(e.clientY - r.top + 16)}px)`;
  if (Date.now() - coordCopied > 1200) { coordEl.classList.remove('copied'); coordEl.textContent = `${t[0]}, ${t[1]}`; }
  coordEl.hidden = false;
}
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') showCoord(e); else coordEl.hidden = true; });
canvas.addEventListener('pointerleave', () => { coordEl.hidden = true; coordAt = null; });
canvas.addEventListener('pointerdown', e => { coordDown = e.button === 2 ? [e.clientX, e.clientY] : null; });
canvas.addEventListener('pointerup', e => {
  if (e.button !== 2 || !coordDown || Math.hypot(e.clientX - coordDown[0], e.clientY - coordDown[1]) > 6) return;
  const t = screenTile(e.clientX, e.clientY);
  if (!t) return;
  const text = `[${t[0]}, ${t[1]}]`;
  navigator.clipboard?.writeText(text).then(() => {
    coordCopied = Date.now();
    coordEl.textContent = `${T.lang === 'zh' ? '已复制' : 'Copied'} ${text}`;
    coordEl.classList.add('copied');
    showCoord({clientX: e.clientX, clientY: e.clientY, buttons: 0});
  }, () => {});
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

const mini = root.querySelector('.wild-mini'), mctx = mini.getContext('2d');
let base;
function groveAt(x, y) {
  const G = MAP.grove;
  if (!G) return false;
  const dx = x + 0.5 - C, dy = y + 0.5 - C;
  if (Math.hypot(dx, dy) >= (MAP.rings || [252]).at(-1)) return false;
  return G.angles.some(a => { const ux = Math.cos(a * Math.PI / 180), uy = Math.sin(a * Math.PI / 180); return dx * ux + dy * uy >= G.from && Math.abs(dy * ux - dx * uy) <= G.width / 2; });
}
function drawBase() {
  base = document.createElement('canvas');
  base.width = base.height = N;
  const b = base.getContext('2d'), img = b.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const g = MAP.ground[i];
    if (g === ' ') continue;
    const hex = BRIDGE.has(i) ? 0x9a6a35 : g === 'w' ? 0x2f6680 : GROUND[g], dim = MAP.nodes[i] !== '-' && 'tp'.includes(MAP.nodes[i]) ? 0.72 : 1;
    const gv = 'har'.includes(g) && groveAt(i % N, Math.floor(i / N)) ? 0.35 : 0, mix = (k, f) => ((hex >> k & 255) * (1 - gv) + (GROUND.f >> k & 255) * gv) * f;
    img.data.set([mix(16, dim), mix(8, dim), mix(0, dim), 255], i * 4);
  }
  b.putImageData(img, 0, 0);
}
function drawMini() {
  const s = mini.width / N;
  mctx.imageSmoothingEnabled = false;
  mctx.clearRect(0, 0, mini.width, mini.height);
  mctx.drawImage(base, 0, 0, mini.width, mini.height);
  for (const tr of tribesAll) if (tr.x != null) { const r = tr.land || 4; mctx.strokeStyle = tr.color || '#fcd535'; mctx.lineWidth = 1; mctx.strokeRect((tr.x - r) * s, (tr.y - r) * s, Math.max(3, (2 * r + 1) * s), Math.max(3, (2 * r + 1) * s)); }
  if (rift) {
    const x = (rift.x - rift.r) * s, y = (rift.y - rift.r) * s, side = (2 * rift.r + 1) * s;
    mctx.fillStyle = 'rgba(155, 60, 255, .35)'; mctx.fillRect(x, y, side, side);
    mctx.strokeStyle = rift.phase === 'guardian' ? '#ff4d6d' : '#c77dff'; mctx.lineWidth = 1; mctx.strokeRect(x, y, side, side);
  }
  for (const m of mobs.values()) if (m.boss || m.guardian) { mctx.fillStyle = m.guardian ? '#c77dff' : '#f6465d'; mctx.fillRect(m.tile[0] * s - 2, m.tile[1] * s - 2, 5, 5); }
  for (const a of agents.values()) {
    const x = a.g.position.x + C - 0.5, y = a.g.position.z + C - 0.5;
    mctx.fillStyle = a.name === followed ? '#ffffff' : a.color || '#fcd535';
    mctx.fillRect(x * s - 1, y * s - 1, 2, 2);
  }
  const t = controls.target;
  mctx.strokeStyle = 'rgba(255,255,255,.7)';
  mctx.strokeRect((t.x + C - VIEW / 2) * s, (t.z + C - VIEW / 3) * s, VIEW * s, VIEW * 2 / 3 * s);
}
mini.addEventListener('click', e => { const r = mini.getBoundingClientRect(); fly(Math.floor((e.clientX - r.left) / r.width * N), Math.floor((e.clientY - r.top) / r.height * N)); });

const countEls = Object.fromEntries([...root.querySelectorAll('[data-count]')].map(el => [el.dataset.count, el]));
function counts(c) { for (const [k, el] of Object.entries(countEls)) if (c[k] != null) el.textContent = Number(c[k]).toLocaleString('en-US'); }

let fires = [];
let tribesAll = [];
async function sync(s) {
  if (!clocked) clockFrom(s);
  counts(s.counts);
  tribesAll = s.tribes;
  const tribeOf = new Map(s.tribes.map(t => [t.tag, t]));
  for (const c of s.chars) { const t = c.tribe && tribeOf.get(c.tribe); if (t) Object.assign(c, {tribe_name: t.name, tribe_level: t.level, color: t.color}); }
  setRift(s.rift ? {x: s.rift.x, y: s.rift.y, r: s.rift.r, phase: s.rift.phase} : null);
  const here = new Set(s.chars.map(c => c.name));
  for (const [name, a] of agents) if (!here.has(name) && name !== followed) { a.remove(); agents.delete(name); }
  const standing = new Set(s.buildings.map(b => b.id));
  for (const [id, b] of buildings) if (!standing.has(id)) { scene.remove(b.g); b.label.remove(); if (b.ring) scene.remove(b.ring); for (const h of b.halos ?? []) unhalo(h); buildings.delete(id); }
  await Promise.all(s.chars.map(async c => {
    const a = await addAgent(c);
    Object.assign(a, {pet: c.pet, envoy: c.envoy, wy: !!c.wy, luna: c.luna ?? 0, ti: c.ti, pl: c.pl, tribe: c.tribe, tribeName: c.tribe_name, tribeLevel: c.tribe_level, color: c.color, lvl: c.lvl, max: c.max_hp, weapon: c.weapon, offhand: c.offhand ?? null, toolKind: c.tool, food: c.food});
    if (a.dressed) a.brace(a.offhand);
    Object.assign(a, {grade: c.hero, role: c.role, look: c.look, rank: c.rank, cls: c.cls ?? null});
    aura(a, c.hero);
    richLook(a);
    syncSquad(a, c.squad);
    if (a.dressed) wear(a);
    Object.assign(a, {actedAt: c.acted_at, home: [c.x, c.y]});
    if (!a.timeline.length || now() > a.timeline.at(-1).at + a.timeline.at(-1).dur) { a.hp = c.hp; a.down = c.down; if (!a.timeline.length) toWorld(c.x, c.y, a.want); }
  }));
  const seen = new Set();
  await Promise.all(s.mobs.map(async m => {
    seen.add(m.id);
    const a = await addMob(m);
    if (!a.dying) { a.hp = m.hp; a.max = m.max_hp; a.tile = [m.x, m.y]; toWorld(m.x, m.y, a.want); }
    if (a.elite && !m.elite?.length && !a.guardian) { a.elite = null; a.label.classList.remove('elite'); if (a.ring) { a.g.remove(a.ring); a.ring = null; } }
  }));
  for (const [id, m] of mobs) if (!seen.has(id) && !m.dying) { m.remove(); mobs.delete(id); }
  await Promise.all(s.buildings.map(async b => {
    const e = await addBuilding(b);
    Object.assign(e, {progress: b.progress, status: b.status, hp: b.hp, max: b.max_hp});
    if (b.kind !== 'totem') Object.assign(e, {lvl: b.lvl || 1, up: b.up ?? null});
    if (b.kind === 'totem') { Object.assign(e, {level: b.level || 1, up: b.up ?? null}); if (b.land && b.land !== e.land) { e.land = b.land; if (e.ring) scene.remove(e.ring); e.ring = territory(e, b.land); } }
  }));
  for (const e of buildings.values()) if (e.built) restyle(e);
  decorate();
  for (const [x, y] of s.spent) spend(x, y);
  for (const k of [...plots.keys()]) { const p = plots.get(k); if (Math.abs(p.x - s.view.x) <= VIEW && Math.abs(p.y - s.view.y) <= VIEW) dropPlot(p.x, p.y); }
  for (const p of s.plots) setPlot(p);
  syncClassTotems(s.class_totems ?? []);
  if (s.works) drawWorks(s.works);
  fires = [...buildings.values()].filter(b => b.kind === 'campfire' || b.kind === 'forge');
}
const viewAt = {x: 0, y: 0};
let refreshAt = 0;
function refreshSoon() {
  if (performance.now() - refreshAt < 15_000) return;
  refreshAt = performance.now();
  get(`/state?at=${viewAt.x},${viewAt.y}`).then(sync).catch(() => {});
}
let moving = false;
async function watch(x, y) {
  const sx = Math.round(x / SNAP) * SNAP, sy = Math.round(y / SNAP) * SNAP;
  if ((sx === viewAt.x && sy === viewAt.y) || moving) return;
  moving = true;
  Object.assign(viewAt, {x: sx, y: sy});
  try { const s = await get(`/state?at=${sx},${sy}`); await sync(s); await plant(sx, sy); } catch { }
  moving = false;
}
async function poll() {
  try {
    const r = await get(`/live?since=${last}&at=${viewAt.x},${viewAt.y}`);
    clockFrom(r);
    for (const e of r.events) take(e);
  } catch { }
  setTimeout(poll, document.hidden ? 8000 : 1500);
}

function airOf(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  let wet = 9;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (tileAt(tx + dx, ty + dy) === 'w') wet = Math.min(wet, Math.hypot(dx, dy));
  const fire = hearths.length ? Math.hypot(controls.target.x - hearths[0].x, controls.target.z - hearths[0].z) : 99;
  return {water: Math.max(0, 1 - wet / 7), fire: Math.max(0, 1 - fire / 16), night, wild: tileAt(tx, ty) === 'c' ? 0.25 : 1};
}
const clock = new THREE.Clock();
const campLight = new THREE.PointLight(0xff9a4a, 0, 14, 1.6);
scene.add(campLight);
let frame = 0;
function loop() {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const dt = Math.min(0.1, clock.getDelta()) * Math.min(speed, 8), t = now(), w = stage.clientWidth, h = stage.clientHeight, ms = performance.now();
  while (cues.length && cues[0].t <= t) { const c = cues.shift(); quiet = c.t < t - 1500; try { c.run(); } catch (err) { console.error(err); } quiet = false; }
  fx3d?.tick(ms);
  if (frame % 10 === 0) lod();
  if (frame++ % 30 === 0) {
    daylight(worldNow());
    sound.amb(airOf(controls.target.x + C, controls.target.z + C));
    watch(controls.target.x + C, controls.target.z + C);
    ashy = 'ar'.includes(tileAt(Math.floor(controls.target.x + C), Math.floor(controls.target.z + C)));
  }
  look.tick(ms, night, controls.target, scene.fog.color, ashy);
  campLight.intensity = night * (6 + Math.sin(ms / 90) * 0.8 + Math.sin(ms / 37) * 0.4);
  for (const wt of waters) wt.position.y = Math.sin(ms / 1400) * 0.035;
  waterTime.value = ms / 1000;
  glowMat.color.copy(GLOW_DAY).lerp(GLOW_NIGHT, night);
  for (const hl of halos) hl.sp.material.opacity = Math.max(hl.day, night) * (0.72 + Math.sin(ms / 140 + hl.seed) * 0.05 + Math.sin(ms / 53 + hl.seed * 2) * 0.03);
  for (const tl of townLights) tl.L.intensity = Math.max(tl.day, night) * tl.power * (1 + Math.sin(ms / 110 + tl.power) * 0.06);
  runeMat.color.setHSL(0.52, 0.85, 0.55 + Math.sin(ms / 600) * 0.12);
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  if (riftZone && !calm) riftMat.opacity = 0.3 + 0.08 * Math.sin(ms / 420);
  for (const a of agents.values()) drive(a, t);
  spread(dt);
  for (const a of agents.values()) {
    a.pos.lerp(stand.copy(a.want).add(a.off), Math.min(1, dt * 10));
    a.g.position.copy(a.pos);
    rideWyvern(a, ms, dt);
    flyFalcon(a, ms);
    flyLuna(a, ms, dt);
    walkLion(a, dt);
    spinRich(a, ms);
    a.g.rotation.y += yaw(a.g.rotation.y, a.face) * Math.min(1, dt * 10);
    if (a.near) { a.mixer?.update(dt * a.animRate); flutter(a, dt, ms); }
    else if (a.seen) { a.lag = (a.lag || 0) + dt; if (frame % 4 === 0) { a.mixer?.update(a.lag * a.animRate); a.lag = 0; } }
    const hurt = a.hurt && ms - a.hurt < 180;
    a.g.visible = !!(a.seen && a.dressed) && !(a.down && a.anim === 'dietrue' && a.mixer && a.acts.die && a.acts.die.time >= a.acts.die.getClip().duration - 0.01 && t > (a.timeline.at(-1)?.at ?? 0) + 2500);
    const k = hurt ? 1.06 : 1;
    if (a.warp) a.g.scale.set(k * a.warp[0], k * a.warp[1], k * a.warp[0]); else a.g.scale.setScalar(k);
    squadStep(a, dt, ms);
  }
  for (const m of mobs.values()) {
    const moving = m.pos.distanceTo(m.want) > 0.05;
    if (moving) m.face = Math.atan2(m.want.x - m.pos.x, m.want.z - m.pos.z);
    m.pos.lerp(m.want, Math.min(1, dt * 1.6));
    m.g.position.copy(m.pos);
    if (m.lunge && ms - m.lunge < 300) { const f = Math.sin((ms - m.lunge) / 300 * Math.PI) * 0.35; m.g.position.x += Math.sin(m.face) * f; m.g.position.z += Math.cos(m.face) * f; }
    m.g.rotation.y += yaw(m.g.rotation.y, m.face) * Math.min(1, dt * 6);
    if (m.dying && !m.acts.die) { const f = Math.min(1, (ms - m.dying) / 700); m.g.rotation.z = f * 1.5; m.g.position.y -= f * 0.3; }
    m.show = Math.min(1, m.show + dt * 2);
    m.g.scale.setScalar((m.guardian ? 1.7 : m.elite ? 1.2 : 1) * (calm ? 1 : 0.3 + 0.7 * m.show) * (m.hurt && ms - m.hurt < 160 ? 1.08 : 1));
    if (m.ring && !calm) m.ring.material.opacity = 0.55 + 0.3 * Math.sin(ms / 260 + (typeof m.key === 'number' ? m.key : 0));
    if (!m.dying) {
      const gap = m.pos.distanceTo(m.want), seed = (typeof m.key === 'number' ? m.key : 0) % 13;
      if (m.lunge && ms - m.lunge < 600 && m.acts['attack-melee-right']) m.play('attack-melee-right', true);
      else if (moving) m.play(gap > 1.6 && m.acts.run ? 'run' : 'walk');
      else m.play(m.acts.eat && (ms / 1000 + seed * 3) % 14 < 5 ? 'eat' : 'idle');
    }
    m.mixer?.update(dt);
  }
  for (const n of npcs) if (camera.position.distanceTo(n.g.position) < 40) n.mixer.update(dt);
  look.feet(agents, mobs, npcs);
  wyMotes(dt);
  feel.tick(dt, ms, agents, controls.target, night);
  for (const b of buildings.values()) {
    drawBuilding(b, dt);
    if (b.shake && ms - b.shake < 300) b.g.rotation.z = Math.sin(ms / 20) * 0.03; else b.g.rotation.z = 0;
  }
  for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i], f = Math.min(1, (ms - tw.t0) / tw.dur); tw.step(f); if (f >= 1) { tw.end?.(); tweens.splice(i, 1); } }
  if (followed && agents.has(followed) && Number.isFinite(agents.get(followed).g.position.x)) {
    const p = agents.get(followed).g.position, d = tmp.subVectors(p, controls.target);
    controls.target.add(d.multiplyScalar(Math.min(1, dt * 3)));
    camera.position.add(d);
  } else if (flyTo) {
    const d = tmp.subVectors(flyTo, controls.target).multiplyScalar(Math.min(1, dt * 3));
    controls.target.add(d); camera.position.add(d);
    if (tmp.subVectors(flyTo, controls.target).length() < 0.1) flyTo = null;
  }
  if (film) window.wildFilm?.each?.(dt, ms);
  controls.update();
  const cam = camera.position, far = small ? 34 : 55;
  for (const a of agents.values()) {
    const close = a.g.visible && a.near && cam.distanceTo(a.g.position) < far;
    if (!close || !place(a.label, a.g.position, (a.top || 1) + 0.35, w, h)) { a.label.style.display = 'none'; continue; }
    const hurt = a.hp < a.max || a.down;
    label(a.label, `${titleTag(a.ti)}<span class="n${a.pl ? ` pl-${a.pl}` : ''}">${a.tribe ? `<em>${esc(a.tribeName || a.tribe)} Lv${a.tribeLevel || 1}</em>` : ''}${richOf(a.ti) ? `<span class="rich">${esc(ai(a.name))}</span>` : esc(ai(a.name))}</span>${hurt ? BAR : ''}`, hurt ? ratio(a.hp, a.max) : null, a.color);
    a.label.classList.toggle('on', a.name === followed);
  }
  for (const m of mobs.values()) {
    const named = m.boss || m.guardian || m.elite, show = (named || (m.hp != null && m.hp < m.max)) && cam.distanceTo(m.g.position) < far;
    if (!show || !place(m.label, m.g.position, (m.top || 0.6) * (m.guardian ? 1.7 : m.elite ? 1.2 : 1) + 0.25, w, h)) { m.label.style.display = 'none'; continue; }
    label(m.label, `${named ? `<span class="n">${esc(m.boss ? T.mobs[m.mob] || m.mob : mobName(m.mob, m.elite, m.guardian))}</span>` : ''}${m.hp != null ? BAR : ''}`, ratio(m.hp ?? m.max, m.max));
  }
  for (const st of statues.values()) {
    if (cam.distanceTo(st.g.position) > far * 0.7 || !place(st.label, st.g.position, st.top + 0.3, w, h)) { st.label.style.display = 'none'; continue; }
    const c = st.champ;
    label(st.label, `${c.title ? titleTag(`${c.title.title}:${c.band}`) : ''}<span class="n">${esc(ai(c.name))}</span>`);
  }
  const signs = [];
  for (const st of stallsOn.values()) {
    const d = cam.distanceTo(st.g.position);
    if (d > far * 0.8 || !place(st.label, st.g.position, st.top, w, h)) { st.label.style.display = 'none'; continue; }
    proj.copy(st.g.position); proj.y += st.top; proj.project(camera);
    const text = st.ad || T.stall.sign, half = Math.min(150, 14 + [...text].reduce((n, ch) => n + (ch.codePointAt(0) > 0x2e80 ? 11 : 6.6), 0)) / 2;
    signs.push({st, text, d, x: (proj.x + 1) / 2 * w, y: (1 - proj.y) / 2 * h, half});
  }
  signs.sort((a, b) => a.d - b.d);
  const signed = [];
  for (const s of signs) {
    if (signed.some(k => Math.abs(k.x - s.x) < k.half + s.half + 4 && Math.abs(k.y - s.y) < 20)) { s.st.label.style.display = 'none'; continue; }
    signed.push(s);
    label(s.st.label, `<span class="ad${s.st.ad ? '' : ' none'}">${esc(s.text)}</span>`);
  }
  for (const n of npcs) {
    if (cam.distanceTo(n.g.position) > far * 0.55 || !place(n.label, n.g.position, (n.top || 1) + 0.3, w, h)) { n.label.style.display = 'none'; continue; }
    label(n.label, `<span class="n">${esc(T.npc?.[n.kind] ?? n.kind)}</span>`);
  }
  for (const b of buildings.values()) {
    const totem = b.kind === 'totem' && b.status === 'done';
    const show = b.status !== 'destroyed' && (totem || b.status === 'building' || b.up != null || b.hp < b.max) && cam.distanceTo(b.g.position) < far;
    if (!show || !place(b.label, b.g.position, totem ? 2.2 + 0.5 * ((b.level || 1) - 1) : 2.2, w, h)) { b.label.style.display = 'none'; continue; }
    if (totem && b.up != null) label(b.label, `<span class="n">${esc(b.commune ? T.communeName : T.builds.totem)} Lv${b.level || 1} → ${(b.level || 1) + 1} ${Math.floor(b.up * 100)}%</span><i class="hp prog"><b></b></i>`, Math.min(1, b.up).toFixed(3));
    else if (totem && b.hp >= b.max) label(b.label, `<span class="n">${b.commune ? esc(T.communeName) : `${b.tribe ? `[${esc(b.tribe)}] ` : ''}${esc(T.builds.totem)}`} Lv${b.level || 1}</span>`);
    else if (b.up != null && b.status === 'done') label(b.label, `<span class="n">${esc(T.builds[b.kind] || b.kind)} Lv${b.lvl || 1} → ${(b.lvl || 1) + 1} ${Math.floor(b.up * 100)}%</span><i class="hp prog"><b></b></i>`, Math.min(1, b.up).toFixed(3));
    else if (b.status === 'building') label(b.label, `<span class="n">${esc(T.builds[b.kind] || b.kind)} ${Math.floor(b.shown * 100)}%</span><i class="hp prog"><b></b></i>`, b.shown.toFixed(3));
    else label(b.label, BAR, ratio(b.hp, b.max));
  }
  for (const [name, bb] of bubbles) {
    const a = agents.get(name);
    if (!a || ms > bb.until) { bb.el.remove(); bubbles.delete(name); continue; }
    place(bb.el, a.g.position, (a.top || 1) + 0.95, w, h);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i], age = (ms - f.t0) / 1100;
    if (age >= 1) { f.el.remove(); floats.splice(i, 1); continue; }
    place(f.el, f.pos, 1 + age * 0.9, w, h);
    f.el.style.opacity = String(1 - age * age);
  }
  if (followed && agents.has(followed)) drawCard(agents.get(followed));
  if (frame % 15 === 0) drawMini();
  if (frame % 60 === 0) for (const e of plots.values()) growPlot(e, t);
  feel.shake(); look.render(); feel.unshake();
}
let ashy = false;

window.wildKit = {THREE, ARMS, small, calm,
  newsHtml: e => hlText(e),
  async model(path) { const m = await load(path), {g, inner} = copy(m); return {g, inner, clips: m.clips, top: m.top, skinned: m.skinned}; },
  async figure(h) {
    const m = await load('blk/character-a'), {g, inner} = copy(m);
    const o = {g: new THREE.Group(), body: inner, top: m.top, grade: h.grade ?? null, role: h.role ?? null, rank: h.rank ?? null, look: h.look ?? 0, cls: h.cls ?? null, gear: [], acts: {}, anim: '',
      play: Actor.prototype.play, hold: Actor.prototype.hold, brace: Actor.prototype.brace};
    o.g.add(g);
    inner.traverse(x => { if (x.name === 'arm-right') o.hand = x; if (x.name === 'arm-left') o.offArm = x; });
    if (o.hand) { o.grip = new THREE.Object3D(); o.grip.name = 'grip'; o.grip.position.set(...ARMS.HAND); o.hand.add(o.grip); }
    o.mixer = new THREE.AnimationMixer(inner);
    for (const clip of [...m.clips, ...(o.grip ? armClips ??= ARMS.clips(THREE) : [])]) o.acts[clip.name] = o.mixer.clipAction(clip);
    wear(o);
    if (h.weapon) o.hold(h.weapon);
    if (h.offhand) o.brace(h.offhand);
    o.play('idle');
    const plain = () => o.g.traverse(x => { if (x.isMesh) x.material = plainOf(x.material); });
    for (const k of ['hold', 'brace']) { const f = o[k]; o[k] = function (...args) { const r = f.apply(this, args); plain(); return r; }; }
    plain();
    return o;
  }};

(async () => {
  const loading = root.querySelector('.wild-load');
  try {
    const want = rec ? '' : (new URL(location.href).searchParams.get('follow') || '').replace(/\.ai$/, '');
    const who = want ? await get(`/agents/${encodeURIComponent(want)}`).then(r => r.character).catch(() => null) : null;
    const map = await get('/map?v=512.8');
    MAP = map; N = map.size; C = N / 2;
    takeBridge();
    const sx = who ? who.x : C, sy = who ? who.y : C;
    const s = await get(`/state?at=${sx},${sy}&recent=1${who ? `&follow=${encodeURIComponent(who.name)}` : ''}`);
    Object.assign(viewAt, {x: s.view.x, y: s.view.y});
    buildLand();
    dressCamp();
    buildTown();
    buildBridge();
    readChampions(); setInterval(() => { if (!document.hidden) readChampions(); }, 600_000);
    readStalls(); setInterval(() => { if (!document.hidden) readStalls(); }, 60_000);
    buildWaypoints();
    drawBase();
    resize();
    clockFrom(s);
    daylight(s.now);
    jump(toWorld(sx, sy));
    await sync(s);
    await plant(s.view.x, s.view.y);
    last = s.last;
    const keep = last;
    last = 0;
    for (const e of s.recent) take(e, false);
    last = Math.max(last, keep);
    lod();
    if (who) follow(who.name);
    else if (s.chars.length) { const busy = [...s.chars].sort((a, b) => b.acted_at - a.acted_at)[0]; jump(toWorld(busy.x, busy.y)); }
    loading.hidden = true;
    loop();
    poll();
    import('./fx.js' + new URL(import.meta.url).search).then(m => m.createFx3D(THREE, scene, camera)).then(f => { fx3d = f; f.warm(['spark', 'crit', 'poof']); }).catch(() => {});
    loadHighlights().catch(() => {});
    if (rec) import('./rec.js' + new URL(import.meta.url).search).then(m => m.startRec({get, fly, openFight, gearCard, T})).catch(err => console.error(err));
    if (film) window.wildFilm = {camera, controls, agents, mobs, buildings, plots, follow, fly, jump, toWorld, now, fx: (name, pos, o) => fx3d?.play(name, pos, o)};
    setInterval(() => { if (!document.hidden) get(`/state?at=${viewAt.x},${viewAt.y}`).then(sync).catch(() => {}); }, 120_000);
  } catch (err) {
    loading.textContent = T.failed;
    console.error(err);
  }
})();
{
  const code = rec ? null : new URL(location.href).searchParams.get('replay');
  if (code) get(`/replays/${encodeURIComponent(code)}`).then(s => openFight(s.event, {share: () => Promise.resolve(s.url)})).catch(err => console.error(err));
  const fid = rec ? null : Number(new URL(location.href).searchParams.get('friendly'));
  if (fid > 0) watchFriendly(fid);
}

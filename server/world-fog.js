import {fail, ApiError} from './util.js';
import {EGGS, EGG_WIN} from './world-titles.js';
import {STRINGS} from './i18n.js';
import {RARITIES, inviteOf, isMaterial} from './world-items.js';

const NAMES = {en: STRINGS.en.world.js.res, zh: STRINGS.zh.world.js.res};

const MIN = 60_000;
export const FOG = {
  perDay: 1,
  suggest: 100,
  ticket: 30, ap: 20,
  fightAp: 6.5,
  minutes: 90,
  oil: 450,
  tide: {every: 120, most: 3, mob: 0.1, pillar: 60},
  step: {'.': 1, ',': 3, '^': 1, '=': 1, '_': 1, O: 1}, thorns: 0.05,
  search: 3, rest: 15, flee: 15, walk: 40,
  bag: 12, pouch: 2,
  ambush: 0.03,
  aggro: {pack: 2, elite: 3, boss: 1, tideFrom: 2, light: 1, mist: 1, lose: 6},
  paid: 40,
  heal: {spring: 1, fire: 0.5, herbs: 0.15, supply: 0.25, life: 1, mend: 0.08}, lordHeal: 0.5, lordPrice: 1.5,
  price: {boon: 25, heal: 15, oil: 12, cleanse: 20}, oilBuy: 80, supplyOil: 40,
  mob: {hp: 1.1, atk: 0.605}, elite: {hp: 2.42, atk: 0.715}, boss: {hp: 3.52, atk: 0.66},
  xp: {mob: 6, elite: 18, boss: 37.5},
  layers: [
    {key: 'shallow', name: {en: 'Shallow Mist', zh: '浅雾'}, size: 32, sight: 3, lvl: 0, hp: 0.6, atk: 0.6, bossHp: 0.8, floor: 3, loot: 1, mf: 0, pack: [1, 2],
      boss: {key: 'bonewright', kind: 'skeleton', name: {en: 'The Mist Bonewright', zh: '雾骨匠'}, blast: 'bone'}, coins: 20, crates: 9, remains: 3, ores: 3, packs: 7, elites: 1, events: 6},
    {key: 'thick', name: {en: 'Thick Fog', zh: '浓雾'}, size: 40, sight: 2, lvl: 2, hp: 1.5, atk: 1.42, floor: 8, loot: 1.5, mf: 40, least: 1, eliteLeast: 2, pack: [1, 3],
      boss: {key: 'ember_matron', kind: 'imp', name: {en: 'The Ember Wraith', zh: '烬灵'}, blast: 'fire'}, coins: 50, crates: 12, remains: 5, ores: 4, packs: 10, elites: 2, events: 7},
    {key: 'night', name: {en: 'Endless Night', zh: '永夜'}, size: 48, sight: 1, lvl: 4, hp: 2.05, atk: 1.82, floor: 12, loot: 2.2, mf: 100, least: 2, eliteLeast: 2, eliteMythic: 0.3, bossLeast: 3, vaultMythic: 0.25, pack: [2, 3],
      boss: {key: 'hollow_king', kind: 'vampire', name: {en: 'The Night Sovereign', zh: '永夜君王'}, blast: 'shadow'}, coins: 80, crates: 14, remains: 7, ores: 5, packs: 13, elites: 2, events: 8},
  ],
  kinds: [['wolf', 'spider', 'zombie', 'skeleton'], ['skeleton', 'ghost', 'imp', 'scorpion'], ['ghost', 'vampire', 'gargoyle', 'lich']],
  affixes: ['swift', 'enraged', 'vampiric', 'shielded', 'splitting', 'chilling'], deep: ['stunning', 'mending', 'warcry'],
};
export const TILES = {'#': 'wall', '.': 'floor', '~': 'water', ',': 'mud', '^': 'thorns', _: 'ice', '=': 'bridge', O: 'rift'};
export const POI_MARK = {start: 'E', gate: 'E', exit: 'E', pillar: 'E', paid: '$', stairs: '>', crate: 'c', remains: 'r', ore: 'o', vault: 'V', drop: 'D',
  pack: 'm', elite: 'X', boss: 'B', shrine: 'S', spring: 'w', fire: 'f', herbs: 'h', life: 'L', supply: 's', merchant: 'M', curse: 'C', gamble: 'G', surge: 'Z', rift: 'R', scrap: 'P'};
export const BOONS = {
  edge: {school: 'blade', atk: 0.15, name: {en: 'Keen Edge', zh: '锋锐'}, does: {en: '+15% attack', zh: '攻击 +15%'}},
  fury: {school: 'blade', crit: 0.1, name: {en: 'Fury', zh: '狂怒'}, does: {en: '+10% critical chance', zh: '暴击率 +10%'}},
  rend: {school: 'blade', critDmg: 0.4, name: {en: 'Rend', zh: '撕裂'}, does: {en: '+40% critical damage', zh: '暴击伤害 +40%'}},
  strike: {school: 'blade', opening: 0.6, name: {en: 'First Strike', zh: '先手'}, does: {en: 'each fight\'s first blow +60%', zh: '每场第一击伤害 +60%'}},
  bulwark: {school: 'wall', def: 0.25, name: {en: 'Bulwark', zh: '坚壁'}, does: {en: '+25% defense', zh: '防御 +25%'}},
  vigor: {school: 'wall', hp: 0.15, name: {en: 'Vigor', zh: '体魄'}, does: {en: '+15% most health', zh: '生命上限 +15%'}},
  aegis: {school: 'wall', barrier: 0.12, name: {en: 'Aegis', zh: '圣盾'}, does: {en: 'a shield of 12% of your health at each fight\'s start', zh: '每场战斗开始获得 12% 生命的护盾'}},
  spikes: {school: 'wall', thorns: 0.25, name: {en: 'Spikes', zh: '荆甲'}, does: {en: '25% of each blow taken struck back', zh: '受到伤害的 25% 反弹'}},
  leech: {school: 'blood', drain: 0.05, name: {en: 'Leech', zh: '汲血'}, does: {en: '5% of each blow dealt back as health', zh: '造成伤害的 5% 回血'}},
  feast: {school: 'blood', killHeal: 0.06, name: {en: 'Feast', zh: '饱食'}, does: {en: '6% of your health back at each kill', zh: '每次击杀回复 6% 生命'}},
  mend: {school: 'blood', mend: FOG.heal.mend, name: {en: 'Mending', zh: '愈合'}, does: {en: '8% of your health back after each fight', zh: '每场战斗后回复 8% 生命'}},
  renew: {school: 'blood', regen: 1, name: {en: 'Renewal', zh: '再生'}, does: {en: 'health back each round, your level\'s worth', zh: '每回合回复等同等级的生命'}},
  owl: {school: 'mist', sight: 1, name: {en: 'Owl Eyes', zh: '夜枭之眼'}, does: {en: '+1 tile of sight', zh: '视野 +1 格'}},
  light: {school: 'mist', thrift: 0.25, name: {en: 'Light Step', zh: '轻足'}, does: {en: 'each step burns a quarter less oil; creatures see you a tile less', zh: '每步少耗 25% 灯油；怪物警戒范围 -1'}},
  satchel: {school: 'mist', bag: 2, name: {en: 'Satchel', zh: '行囊'}, does: {en: '+2 bag slots', zh: '背包 +2 格'}},
  grace: {school: 'grace', atk: 0.3, def: 0.3, hp: 0.2, crit: 0.05, name: {en: 'Grace of the Fog', zh: '雾神眷顾'}, does: {en: '+30% attack, +30% defense, +20% most health, +5% critical chance', zh: '攻击 +30%，防御 +30%，生命上限 +20%，暴击率 +5%'}},
  nose: {school: 'mist', nose: true, name: {en: 'Treasure Nose', zh: '寻宝直觉'}, does: {en: 'the nearest unseen container\'s way, always', zh: '始终提示最近一个未发现宝箱的方向'}},
};
export const GRACE = {shrine: 0.08, elite: 0.04};
export const SCHOOLS = {
  blade: {name: {en: 'Blade', zh: '锋刃'}, set: {powers: ['echo', 'execute']}, does: {en: 'every third blow strikes twice; +100% damage on a foe below a quarter of its health', zh: '每第三击追加一次打击；对生命低于 25% 的敌人伤害 +100%'}},
  wall: {name: {en: 'Wall', zh: '铁壁'}, set: {lastditch: 0.5, powers: ['unyielding']}, does: {en: 'half the damage below 30% health; the first killing blow of each fight leaves 1 health', zh: '生命低于 30% 时受到伤害减半；每场战斗第一次致命伤害保留 1 点生命'}},
  blood: {name: {en: 'Blood', zh: '血契'}, set: {bloodTwice: true}, does: {en: 'the blood boons\' healing doubled', zh: '血契增益的回复效果翻倍'}},
  mist: {name: {en: 'Mist', zh: '雾行'}, set: {tideLate: 1}, does: {en: 'the fog thickens a level later; creatures see you a tile less', zh: '雾潮推迟一级；怪物警戒范围再 -1'}},
};
export const CURSES = {
  glass: {atk: 0.4, def: -0.3, name: {en: 'Glass Cannon', zh: '玻璃大炮'}, does: {en: '+40% attack, -30% defense', zh: '攻击 +40%，防御 -30%'}},
  greed: {lootMore: 0.5, oilCut: 0.3, name: {en: 'Greed', zh: '贪婪'}, does: {en: 'half again the lots from what you search; 30% of your oil gone at once', zh: '搜刮所得增加 50%；立刻失去 30% 灯油'}},
  frail: {hp: -0.2, coinsMore: 0.5, name: {en: 'Frailty', zh: '虚弱'}, does: {en: '-20% most health, half again the coins found', zh: '生命上限 -20%，找到的金币增加 50%'}},
};
const EVENT_WEIGHTS = {spring: 3, fire: 3, herbs: 4, life: 2, supply: 3, merchant: 2, curse: 2, gamble: 2, surge: 2, rift: 2, scrap: 2};
const HEALS = ['spring', 'fire', 'herbs', 'supply'];
const DIRS = {N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0]};
const COMPASS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const GRADE_RANK = RARITIES.map(r => r.key);
const PASS = new Set(['.', ',', '^', '_', '=', 'O']);
const PASSABLE_THINGS = new Set(['crate', 'remains', 'ore', 'vault', 'drop', 'stairs', 'start', 'gate', 'paid', 'exit', 'pillar']);

export function drawLayer(li, rnd) {
  const L = FOG.layers[li], N = L.size;
  for (let tries = 0; tries < 40; tries++) {
    const t = cave(N, rnd);
    if (t.filter(x => x === '.').length < N * N * 0.38) continue;
    lakes(t, N, rnd);
    const at = (x, y) => y * N + x;
    blobs(t, N, rnd, ',', 3 + li, [6, 16]);
    blobs(t, N, rnd, '^', 2 + li, [4, 10]);
    const pois = place(li, t, N, rnd);
    if (!pois) continue;
    const before = t.slice();
    blobs(t, N, rnd, '_', 1 + li, [5, 12], pois);
    const rift = rifts(t, N, rnd, pois);
    if (!reachAll(t, N, pois, rift)) { for (let i = 0; i < t.length; i++) if (t[i] === '_' && before[i] !== '_') t[i] = '.'; }
    if (!reachAll(t, N, pois, rift)) continue;
    const start = pois.find(p => p.k === 'start');
    return {size: N, tiles: t.join(''), lit: '0'.repeat(N * N), pois, rift, start: [start.x, start.y], pillar: null, at: at(start.x, start.y)};
  }
  throw new Error('the fog would not settle into a map');
}
function cave(N, rnd) {
  let t = Array.from({length: N * N}, (_, i) => { const x = i % N, y = Math.floor(i / N); return x === 0 || y === 0 || x === N - 1 || y === N - 1 || rnd() < 0.45 ? '#' : '.'; });
  for (let k = 0; k < 4; k++) {
    t = t.map((v, i) => {
      const x = i % N, y = Math.floor(i / N);
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1) return '#';
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (t[(y + dy) * N + x + dx] === '#') n++;
      return n >= 5 ? '#' : '.';
    });
  }
  const seen = new Int32Array(N * N).fill(-1);
  let best = -1, bestN = 0, id = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== '.' || seen[i] >= 0) continue;
    const q = [i];
    seen[i] = id;
    let n = 0;
    while (q.length) { const j = q.pop(); n++; for (const k of near4(j, N)) if (t[k] === '.' && seen[k] < 0) { seen[k] = id; q.push(k); } }
    if (n > bestN) { bestN = n; best = id; }
    id++;
  }
  return t.map((v, i) => (v === '.' && seen[i] !== best ? '#' : v));
}
function near4(i, N) { const x = i % N, y = Math.floor(i / N), out = []; if (x > 0) out.push(i - 1); if (x < N - 1) out.push(i + 1); if (y > 0) out.push(i - N); if (y < N - 1) out.push(i + N); return out; }
function whole(t, N) {
  let first = -1, total = 0;
  for (let i = 0; i < t.length; i++) if (PASS.has(t[i]) && t[i] !== '=') { total++; if (first < 0) first = i; }
  if (first < 0) return false;
  const seen = new Uint8Array(N * N), q = [first];
  seen[first] = 1;
  let n = 0;
  while (q.length) { const j = q.pop(); if (t[j] !== '=') n++; for (const k of near4(j, N)) if (!seen[k] && PASS.has(t[k]) && t[k] !== '=') { seen[k] = 1; q.push(k); } }
  return n === total;
}
function lakes(t, N, rnd) {
  const want = Math.round(N * N * 0.045);
  let made = 0;
  for (let s = 0; s < 8 && made < want; s++) {
    const seed = Math.floor(rnd() * t.length);
    if (t[seed] !== '.') continue;
    const q = [seed];
    let n = 0, cap = 6 + Math.floor(rnd() * 20);
    while (q.length && n < cap && made < want) {
      const j = q.splice(Math.floor(rnd() * q.length), 1)[0];
      if (t[j] !== '.') continue;
      t[j] = '~';
      if (!whole(t, N)) { t[j] = '.'; continue; }
      n++; made++;
      for (const k of near4(j, N)) if (t[k] === '.') q.push(k);
    }
  }
  const cand = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== '~') continue;
    const x = i % N, y = Math.floor(i / N);
    if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue;
    const land = k => PASS.has(t[k]);
    if ((land(i - 1) && land(i + 1) && t[i - N] === '~' && t[i + N] === '~') || (land(i - N) && land(i + N) && t[i - 1] === '~' && t[i + 1] === '~')) cand.push(i);
  }
  for (let b = 0; b < 3 && cand.length; b++) t[cand.splice(Math.floor(rnd() * cand.length), 1)[0]] = '=';
}
function blobs(t, N, rnd, ch, count, [lo, hi], keep = []) {
  const busy = new Set(keep.map(p => p.y * N + p.x));
  for (let s = 0; s < count; s++) {
    const seed = Math.floor(rnd() * t.length);
    if (t[seed] !== '.' || busy.has(seed)) continue;
    const q = [seed], cap = lo + Math.floor(rnd() * (hi - lo + 1));
    let n = 0;
    while (q.length && n < cap) {
      const j = q.splice(Math.floor(rnd() * q.length), 1)[0];
      if (t[j] !== '.' || busy.has(j)) continue;
      if (ch === '_' && [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1].some(d => !PASS.has(t[j + d]))) continue;
      t[j] = ch;
      n++;
      for (const k of near4(j, N)) q.push(k);
    }
  }
}
function rifts(t, N, rnd, pois) {
  const busy = new Set(pois.map(p => p.y * N + p.x)), floors = [];
  for (let i = 0; i < t.length; i++) if (t[i] === '.' && !busy.has(i)) floors.push(i);
  for (let k = 0; k < 30; k++) {
    const a = floors[Math.floor(rnd() * floors.length)], b = floors[Math.floor(rnd() * floors.length)];
    const d = Math.abs(a % N - b % N) + Math.abs(Math.floor(a / N) - Math.floor(b / N));
    if (d < N * 0.6) continue;
    t[a] = 'O'; t[b] = 'O';
    return [[a % N, Math.floor(a / N)], [b % N, Math.floor(b / N)]];
  }
  return null;
}
export function landing(t, N, x, y, [dx, dy], rift = null, blocked = () => false) {
  let nx = x + dx, ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= N || ny >= N || !PASS.has(t[ny * N + nx]) || blocked(nx, ny)) return null;
  const path = [[nx, ny]];
  while (t[ny * N + nx] === '_') {
    const ax = nx + dx, ay = ny + dy;
    if (ax < 0 || ay < 0 || ax >= N || ay >= N || !PASS.has(t[ay * N + ax]) || blocked(ax, ay)) break;
    nx = ax; ny = ay;
    path.push([nx, ny]);
  }
  if (t[ny * N + nx] === 'O' && rift) { const [a, b] = rift, to = a[0] === nx && a[1] === ny ? b : a; path.push([to[0], to[1], 'rift']); nx = to[0]; ny = to[1]; }
  return {x: nx, y: ny, path};
}
function reachAll(t, N, pois, rift) {
  const start = pois.find(p => p.k === 'start'), seen = new Uint8Array(N * N), q = [[start.x, start.y]];
  seen[start.y * N + start.x] = 1;
  while (q.length) {
    const [x, y] = q.pop();
    for (const d of Object.values(DIRS)) { const to = landing(t, N, x, y, d, rift); if (to && !seen[to.y * N + to.x]) { seen[to.y * N + to.x] = 1; q.push([to.x, to.y]); } }
  }
  return pois.every(p => seen[p.y * N + p.x]);
}
function place(li, t, N, rnd) {
  const L = FOG.layers[li], floors = [];
  for (let i = 0; i < t.length; i++) if (t[i] === '.') floors.push(i);
  const start = floors[Math.floor(rnd() * floors.length)], dist = new Int32Array(N * N).fill(-1), q = [start];
  dist[start] = 0;
  for (let h = 0; h < q.length; h++) { const j = q[h]; for (const k of near4(j, N)) if (dist[k] < 0 && PASS.has(t[k]) && t[k] !== '=') { dist[k] = dist[j] + 1; q.push(k); } }
  const far = Math.max(...dist), pois = [], used = new Set();
  let id = 0;
  const free = i => t[i] === '.' && dist[i] >= 0 && ![...used].some(u => Math.max(Math.abs(u % N - i % N), Math.abs(Math.floor(u / N) - Math.floor(i / N))) < 2);
  const put = (k, [lo, hi], extra = {}) => {
    const c = floors.filter(i => free(i) && dist[i] >= lo * far && dist[i] <= hi * far);
    if (!c.length) return null;
    const i = c[Math.floor(rnd() * c.length)];
    used.add(i);
    const p = {id: id++, k, x: i % N, y: Math.floor(i / N), ...extra};
    pois.push(p);
    return p;
  };
  used.add(start);
  pois.push({id: id++, k: 'start', x: start % N, y: Math.floor(start / N)});
  if (li < FOG.layers.length - 1 && !put('stairs', [0.7, 1])) return null;
  if (!put('boss', [0.6, 1])) return null;
  for (let k = 0; k < 2; k++) if (!put('gate', [0.35, 0.95])) return null;
  if (!put('paid', [0.25, 0.8])) return null;
  for (let k = 0; k < L.elites; k++) put('elite', [0.3, 1]);
  put('vault', [0.45, 1]);
  for (const [k, n] of [['crate', L.crates], ['remains', L.remains], ['ore', L.ores]]) for (let j = 0; j < n; j++) put(k, [0.08, 1]);
  const goods = pois.filter(p => ['crate', 'remains', 'ore', 'vault'].includes(p.k));
  for (let j = 0; j < L.packs; j++) {
    const by = j % 2 === 0 && goods.length ? goods[Math.floor(rnd() * goods.length)] : null;
    if (by) {
      const c = near4(by.y * N + by.x, N).filter(i => t[i] === '.' && !used.has(i) && dist[i] > 4);
      if (c.length) { const i = c[Math.floor(rnd() * c.length)]; used.add(i); pois.push({id: id++, k: 'pack', x: i % N, y: Math.floor(i / N)}); continue; }
    }
    put('pack', [0.15, 1]);
  }
  for (let k = 0; k < 2; k++) put('shrine', [0.15, 1]);
  const events = [];
  for (let k = 0; k < L.events; k++) events.push(k === 0 ? HEALS[Math.floor(rnd() * HEALS.length)] : weighted(EVENT_WEIGHTS, rnd));
  for (const e of events) put(e, [0.1, 1]);
  return pois;
}
function weighted(table, rnd) {
  const all = Object.entries(table), sum = all.reduce((s, [, n]) => s + n, 0);
  let at = rnd() * sum;
  for (const [k, n] of all) { if (at < n) return k; at -= n; }
  return all[0][0];
}
export function sightOf(t, N, x, y, r) {
  const out = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy;
    if (tx < 0 || ty < 0 || tx >= N || ty >= N || dx * dx + dy * dy > r * r + r) continue;
    if (clear(t, N, x, y, tx, ty)) out.push(ty * N + tx);
  }
  return out;
}
function clear(t, N, x0, y0, x1, y1) {
  let x = x0, y = y0;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  while (!(x === x1 && y === y1)) {
    if ((x !== x0 || y !== y0) && t[y * N + x] === '#') return false;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return true;
}

export function createFog(w) {
  const {db, now, random} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_fog_runs (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, name TEXT NOT NULL, hero INTEGER NOT NULL, lord INTEGER NOT NULL DEFAULT 0,
    day INTEGER NOT NULL, started_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, ended_at INTEGER, status TEXT NOT NULL DEFAULT 'live', layer INTEGER NOT NULL DEFAULT 0, deepest INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL, gains TEXT NOT NULL DEFAULT '{}', worth INTEGER NOT NULL DEFAULT 0)`);
  if (!db.raw.prepare('PRAGMA table_info(world_fog_runs)').all().some(x => x.name === 'invite')) db.raw.exec('ALTER TABLE world_fog_runs ADD COLUMN invite INTEGER');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_fog_runs_agent ON world_fog_runs(agent_id, status)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_fog_runs_hero ON world_fog_runs(hero, day)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_fog_runs_day ON world_fog_runs(agent_id, day)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_fog_runs_live ON world_fog_runs(status, ends_at)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_fog_fights (id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_fog_fights_run ON world_fog_fights(run_id, id)');
  const roll = ([lo, hi]) => lo + Math.floor(random() * (hi - lo + 1));
  const pick = list => list[Math.floor(random() * list.length)];
  const liveOf = agentId => db.get("SELECT * FROM world_fog_runs WHERE agent_id = ? AND status = 'live'", agentId);
  const load = r => ({...r, state: JSON.parse(r.state), gains: JSON.parse(r.gains)});
  const step = S => S.path.push([S.layer, S.x, S.y, sightNow(S), Math.round(S.oil)]);
  const note = (S, k, data = {}) => { (S.tl ??= []).push({i: S.path.length - 1, t: now(), k, ...data}); if (S.tl.length > 4000) S.tl.splice(0, S.tl.length - 4000); };
  const foughtHere = S => { const e = (S.tl ?? []).findLast(x => x.k === 'fight'); return e && e.won && e.i === S.path.length - 1 ? {replay: e.fight, rounds: e.rounds, hp: e.hp, max: e.max, won: true, xp: e.xp} : null; };
  const names = lots => lots.filter(Boolean).map(l => ({name: lotName(l), name_zh: lotName(l, true), ...(l.gear ? {rarity: l.gear.rarity} : {})}));
  const store = run => db.run('UPDATE world_fog_runs SET layer = ?, deepest = ?, state = ? WHERE id = ?', run.state.layer, Math.max(run.deepest, run.state.layer), JSON.stringify(run.state), run.id);

  const has = (S, k) => !!S.boons[k];
  const school = (S, s) => Object.keys(S.boons).filter(k => BOONS[k].school === s).length;
  const setOn = (S, s) => school(S, s) >= 3;
  const cursed = (S, k) => S.curses.includes(k);
  const sightNow = S => (S.surge > 0 ? 1 : Math.max(1, FOG.layers[S.layer].sight + (has(S, 'owl') ? 1 : 0) - S.tide));
  const bagMax = S => FOG.bag + (has(S, 'satchel') ? BOONS.satchel.bag : 0);
  const maxOf = (c, S) => Math.max(1, Math.round(c.max_hp * (1 + Object.keys(S.boons).reduce((n, k) => n + (BOONS[k].hp || 0), 0) + S.curses.reduce((n, k) => n + (CURSES[k].hp || 0), 0))));
  const healShare = (S, share, lord) => share * (lord ? FOG.lordHeal : 1);
  const heal = (S, share, lord) => { const n = Math.round(S.max * healShare(S, share, lord)); const was = S.hp; S.hp = Math.min(S.max, S.hp + n); return S.hp - was; };
  const aggroOf = (S, k) => Math.max(0, (FOG.aggro[k] ?? 0) + (S.tide >= FOG.aggro.tideFrom ? 1 : 0) - (has(S, 'light') ? FOG.aggro.light : 0) - (setOn(S, 'mist') ? FOG.aggro.mist : 0));
  function spotter(S) {
    const M = layerOf(S), N = M.size;
    let best = null;
    for (const p of M.pois) {
      if (p.gone || !['pack', 'elite', 'boss'].includes(p.k) || (p.calm ?? -1) > S.path.length) continue;
      const r = Math.max(p.k === 'boss' ? 1 : 0, aggroOf(S, p.k)), dx = p.x - S.x, dy = p.y - S.y;
      if (!r || dx * dx + dy * dy > r * r + r || !clear(M.tiles, N, p.x, p.y, S.x, S.y)) continue;
      const d = dx * dx + dy * dy;
      if (!best || d < best.d) best = {p, d, r};
    }
    return best;
  }
  function fighter(c, S) {
    const L = w.warFighter(c), lord = w.isLord(c);
    if (lord) {
      const night = w.LORD_POWER.night[c.hero_rank] ?? 0, crit = w.LORD_POWER.nightCrit;
      if (w.isNight(now())) { L.atk /= 1 + night; L.def /= 1 + night; L.crit -= crit; }
      L.drain = 0;
      if (FOG.layers[S.layer].key === 'night') { L.atk *= 1 + night; L.def *= 1 + night; L.crit += crit; L.night = true; }
    }
    const sum = k => Object.keys(S.boons).reduce((n, b) => n + (BOONS[b][k] || 0), 0) + S.curses.reduce((n, x) => n + (CURSES[x][k] || 0), 0);
    const twice = setOn(S, 'blood') ? 2 : 1;
    L.atk = Math.round(L.atk * (1 + sum('atk') + (c.title === 'egg_ascetic' ? EGGS.ascetic.per * S.curses.length : 0)) * 10) / 10;
    L.def = Math.max(0, Math.round(L.def * (1 + sum('def'))));
    L.crit += sum('crit');
    L.critDmg += sum('critDmg');
    L.opening = (L.opening || 0) + sum('opening');
    L.barrier = (L.barrier || 0) + sum('barrier');
    L.thorns = (L.thorns || 0) + sum('thorns');
    L.drain = (L.drain || 0) + sum('drain') * twice;
    L.killHeal = (L.killHeal || 0) + sum('killHeal') * twice;
    L.regen = (L.regen || 0) + (has(S, 'renew') ? c.lvl * twice : 0);
    const P = new Set(L.powers);
    if (setOn(S, 'blade')) for (const p of SCHOOLS.blade.set.powers) P.add(p);
    if (setOn(S, 'wall')) { for (const p of SCHOOLS.wall.set.powers) P.add(p); L.lastditch = Math.max(L.lastditch || 0, SCHOOLS.wall.set.lastditch); }
    L.powers = [...P];
    L.hp = S.hp; L.max = S.max; L.up = true;
    return L;
  }
  function foe(kind, lvl, S, as = 'mob', boss = null) {
    const L = FOG.layers[S.layer], m = FOG[as], thick = 1 + FOG.tide.mob * S.tide;
    const hp = Math.round((30 + 22 * lvl) * m.hp * L.hp * thick * (as === 'boss' ? L.bossHp ?? 1 : 1));
    const aff = as === 'mob' ? [] : as === 'boss' ? [] : (() => { const pool = [...FOG.affixes, ...(S.layer > 0 ? FOG.deep : [])], out = [], n = 1 + Math.floor(random() * 2); while (out.length < n) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]); return out; })();
    return {kind, lvl, hp, max: hp, atk: Math.round((5 + 3.2 * lvl) * m.atk * L.atk * thick), def: Math.round(1 + 1.6 * lvl), elite: aff, shield: aff.includes('shielded') ? Math.round(hp * 0.2) : 0,
      ...(boss ? {boss: boss.key, name: boss.name, blast: boss.blast, summoned: 0, enraged: false} : {}), as};
  }
  function foesFor(c, S, k) {
    const L = FOG.layers[S.layer], lvl = Math.max(1, (S.invite ?? c.lvl) + L.lvl), kinds = FOG.kinds[S.layer];
    if (k === 'boss') return [foe(L.boss.kind, lvl + 1, S, 'boss', L.boss)];
    if (k === 'elite' || k === 'mimic') return [foe(pick(kinds), lvl + 1, S, 'elite'), foe(pick(kinds), lvl, S)];
    if (k === 'drop') return [foe(pick(kinds), lvl, S, 'elite')];
    return Array.from({length: roll(L.pack)}, () => foe(pick(kinds), lvl, S));
  }

  const layerOf = S => S.maps[S.layer];
  const litSet = M => { const out = []; for (let i = 0; i < M.lit.length; i++) if (M.lit[i] === '1') out.push(i); return out; };
  function look(S) {
    const M = layerOf(S), N = M.size, lit = M.lit.split('');
    let fresh = 0;
    for (const i of sightOf(M.tiles, N, S.x, S.y, sightNow(S))) if (lit[i] !== '1') { lit[i] = '1'; fresh++; }
    M.lit = lit.join('');
    return fresh;
  }
  const poiAt = (M, x, y) => M.pois.find(p => p.x === x && p.y === y && !p.gone);
  const seen = (M, p) => M.lit[p.y * M.size + p.x] === '1' || p.told;
  function rows(S, all = false) {
    const M = layerOf(S), N = M.size, out = [];
    for (let y = 0; y < N; y++) {
      let r = '';
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        if (!all && M.lit[i] !== '1') { r += '?'; continue; }
        r += M.tiles[i];
      }
      out.push(r);
    }
    const put = (x, y, ch) => { out[y] = out[y].slice(0, x) + ch + out[y].slice(x + 1); };
    for (const p of M.pois) if (!p.gone && (all || seen(M, p))) put(p.x, p.y, POI_MARK[p.k] ?? '!');
    if (M.pillar && (M.pillar.until > S.spent)) put(M.pillar.x, M.pillar.y, 'E');
    if (!all) put(S.x, S.y, '@');
    return out;
  }
  const dirTo = (S, p) => { const a = Math.atan2(p.y - S.y, p.x - S.x); return COMPASS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
  function senses(S) {
    const M = layerOf(S), out = [];
    for (const p of M.pois) {
      if (p.gone || seen(M, p)) continue;
      const d = Math.hypot(p.x - S.x, p.y - S.y);
      if (['stairs', 'gate', 'boss', 'paid', 'start'].includes(p.k) && d <= 14) out.push({what: p.k === 'start' ? 'gate' : p.k, way: dirTo(S, p), near: d <= 7});
    }
    if (has(S, 'nose')) {
      const c = M.pois.filter(p => !p.gone && !seen(M, p) && ['crate', 'remains', 'ore', 'vault', 'drop'].includes(p.k)).sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))[0];
      if (c) out.push({what: 'container', way: dirTo(S, c), near: Math.hypot(c.x - S.x, c.y - S.y) <= 7});
    }
    return out;
  }

  const lotName = (lot, zh = false) => lot.gear ? (zh ? lot.gear.name_zh ?? lot.gear.name : lot.gear.name) : Object.entries(lot.goods).map(([k, n]) => `${n} ${NAMES[zh ? 'zh' : 'en'][k] ?? k}`).join(', ');
  const lotView = (lot, i) => ({slot: i, ...(lot.gear ? {gear: {name: lot.gear.name, name_zh: lot.gear.name_zh, rarity: lot.gear.rarity, ...(lot.gear.unid ? {unidentified: true} : {}), slot: lot.gear.slot, ilvl: lot.gear.ilvl}} : {goods: lot.goods}), name: lotName(lot), name_zh: lotName(lot, true)});
  const gearLot = (src, lvl, S, {times = 1, least = 0} = {}) => {
    const floor = Math.max(least, FOG.layers[S.layer].least ?? 0);
    let it = w.rollDrop(random, {source: src, level: lvl, mf: S.mf || 0, times, least: floor});
    for (let k = 0; k < 8 && it && floor >= 3 && it.rarity < 3; k++) it = w.rollDrop(random, {source: src, level: lvl, mf: S.mf || 0, times: 99, least: floor});
    if (!it) return null;
    const v = w.shown(0, it);
    return {gear: {...v, raw: it}};
  };
  const goodsLot = got => (Object.keys(got).length ? {goods: got} : null);
  const MATS = [[{dust: [2, 5]}, {crystal: [1, 1]}, {bone: [2, 4]}, {hide: [2, 4]}, {herb: [2, 4]}],
    [{dust: [3, 7]}, {crystal: [1, 2]}, {iron_ore: [2, 4]}, {bone: [3, 5]}, {herb: [3, 5]}],
    [{dust: [5, 10]}, {crystal: [2, 3]}, {starmetal_ore: [1, 3]}, {iron_ore: [3, 6]}, {shard: [1, 1]}]];
  const matLot = S => { const [k, r] = Object.entries(pick(MATS[S.layer]))[0]; return {goods: {[k]: roll(r)}}; };
  const curLot = S => goodsLot(w.rollCurrency(random, {source: 'elite', mf: (S.mf || 0) + (FOG.layers[S.layer].mf || 0)}));
  const gemLot = (lvl, src) => { const g = w.rollGem(random, {source: src, level: lvl}); return g ? {goods: {[g]: 1}} : null; };
  function searchOut(c, S, p) {
    const L = FOG.layers[S.layer], lvl = (S.invite ?? c.lvl) + L.lvl, lots = [];
    let coins = 0;
    const g = (src, t, least) => lots.push(gearLot(src, lvl, S, {times: t * L.loot, least}));
    if (p.k === 'crate') { lots.push(random() < 0.3 ? curLot(S) : matLot(S)); coins = roll([0, 2]); if (random() < 0.12 * L.loot) g('normal', 1); }
    else if (p.k === 'remains') { g('elite', 0.6); lots.push(random() < 0.5 ? curLot(S) : matLot(S)); coins = roll([1, 3]); }
    else if (p.k === 'ore') lots.push(matLot(S), matLot(S));
    else if (p.k === 'vault') { g('boss', 1, random() < (L.vaultMythic || 0) ? 3 : 2); lots.push(gemLot(lvl, 'boss'), curLot(S), curLot(S)); coins = roll([8, 14]); }
    else if (p.k === 'drop') { g('elite', 1); lots.push(curLot(S), matLot(S)); coins = roll([3, 6]); }
    if (cursed(S, 'greed')) { const more = lots.filter(Boolean).length * CURSES.greed.lootMore; for (let i = 0; i < Math.floor(more) + (random() < more % 1 ? 1 : 0); i++) lots.push(random() < 0.5 ? curLot(S) : matLot(S)); }
    if (S.invite) return {lots: lots.filter(Boolean).map(l => matsOnly(S, l)), coins: 0};
    return {lots: lots.filter(Boolean), coins: Math.round(coins * (cursed(S, 'frail') ? 1 + CURSES.frail.coinsMore : 1))};
  }
  function matsOnly(S, lot) {
    if (lot.gear) return matLot(S);
    const got = Object.fromEntries(Object.entries(lot.goods).filter(([k]) => isMaterial(k)));
    return Object.keys(got).length ? {goods: got} : matLot(S);
  }
  function stow(S, lots, out) {
    const room = bagMax(S) - S.bag.length, now_ = lots.slice(0, Math.max(0, room)), over = lots.slice(Math.max(0, room));
    S.bag.push(...now_);
    out.found = [...(out.found ?? []), ...now_.map(l => lotView(l, null))];
    if (over.length) {
      S.pending = {type: 'bag', lots: over};
      out.bag_full = `Your bag is full (${bagMax(S)} slots). Take what you want and leave the rest: {"action": "fog", "do": "take", "lots": [0, 1]} takes those of "pending.lots" (drop a slot first with {"action": "fog", "do": "drop", "slot": N}); {"action": "fog", "do": "take", "lots": []} leaves them`;
    }
  }

  function act(c, body) {
    const r = actOn(c, body);
    if (body.full && r && typeof r === 'object') {
      const id = r.fog?.run;
      if (id) r.watch = watch(id);
    }
    return r;
  }
  const meOf = c => ({name: c.name, hero: c.hero ?? null, ap: Math.floor(c.ap), ...(w.apMax ? {ap_max: w.apMax(c)} : {}), coins: c.coin, in_camp: w.ringOf(c.x, c.y) === 0});
  function actOn(c, body) {
    const what = body.do ?? 'look';
    if (what === 'enter') return enter(c, body);
    const row = liveOf(c.agent_id);
    if (!row) fail(404, 'you are not in the Fog Reach', 'Go in from the camp: {"action": "fog", "do": "enter"} (GET /api/v1/world/fog gives the rules)');
    const run = load(row);
    if (now() >= row.ends_at) { end(run, 'timeout', c); return {timeout: true, ended: `Your ${FOG.minutes} minutes in the fog are up: it took you, and your bag with it (the pouch kept). Go back in tomorrow.`, fog: view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)), c)}; }
    const S = run.state, out = {};
    const done = () => { store(run); return {...out, fog: view(run, c)}; };
    const pend = S.pending;
    const only = ['look', 'quit', 'drop', 'keep', 'unkeep'];
    if (pend && !only.includes(what)) {
      const ok = {fight: ['fight', 'flee'], boon: ['choose'], event: ['choose'], bag: ['take']}[pend.type] ?? [];
      if (!ok.includes(what)) fail(409, `first: ${pend.type === 'fight' ? 'fight or flee' : pend.type === 'bag' ? 'take what you want of what did not fit' : 'choose'} (see "pending")`, hintOf(S), {fog: view(run, c)});
    }
    try {
    switch (what) {
      case 'look': return done();
      case 'walk': walk(c, run, body, out); return finish(c, run, out);
      case 'search': search(c, run, out); return finish(c, run, out);
      case 'fight':
        if (pend?.type !== 'fight') {
          const lf = foughtHere(S);
          if (lf) return {already: true, fight: lf, says: `That fight is over: you won it, and it was not fought again. ${hintOf(S)}`, fog: view(run, c)};
          fail(400, 'no creatures to fight here', hintOf(S));
        }
        fightOn(c, run, out); return out.out ? {...out, fog: view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)), c)} : finish(c, run, out);
      case 'flee': if (pend?.type !== 'fight') fail(400, foughtHere(S) ? 'nothing to flee from: that fight is over, you won it' : 'nothing to flee from', hintOf(S)); flee(c, run, out); return finish(c, run, out);
      case 'choose': if (!['boon', 'event'].includes(pend?.type)) fail(400, 'nothing to choose', hintOf(S)); choose(c, run, body, out); return finish(c, run, out);
      case 'take': if (pend?.type !== 'bag') fail(400, 'nothing waits to be taken', hintOf(S)); take(S, body, out); return done();
      case 'drop': drop(S, body, out); return done();
      case 'keep': keep(S, body, out, true); return done();
      case 'unkeep': keep(S, body, out, false); return done();
      case 'descend': descend(c, run, out); return finish(c, run, out);
      case 'extract': return extract(c, run, out);
      case 'quit': end(run, 'quit', c); return {quit: true, kept: run.gains.kept ?? [], fog: view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)), c)};
    }
    fail(400, 'do must be one of: enter, look, walk, search, fight, flee, choose, take, drop, keep, unkeep, descend, extract, quit', 'GET /api/v1/world/fog gives the rules');
    } catch (e) {
      if (e instanceof ApiError && !e.extra?.fog) { const r0 = liveOf(c.agent_id); if (r0) e.extra = {...e.extra, fog: view(load(r0), c)}; }
      throw e;
    }
  }
  function finish(c, run, out) {
    const S = run.state;
    if (S.hp <= 0) { end(run, 'lost', c, 'fell'); return {...out, fell: true, ended: 'You fell in the fog: your bag is lost; what was in your pouch is yours.', fog: view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)), c)}; }
    if (S.oil <= 0) { end(run, 'lost', c, 'dark'); return {...out, dark: true, ended: 'Your oil is out and the fog took you: your bag is lost; what was in your pouch is yours.', fog: view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)), c)}; }
    tide(S, out);
    store(run);
    return {...out, fog: view(run, c)};
  }
  function burn(S, n) { const cut = has(S, 'light') ? 1 - BOONS.light.thrift : 1; const b = Math.max(0, Math.round(n * cut * 10) / 10); S.oil = Math.max(0, Math.round((S.oil - b) * 10) / 10); S.spent += b; }
  function tide(S, out) {
    const level = Math.max(0, Math.min(FOG.tide.most, Math.floor(S.spent / FOG.tide.every) - (setOn(S, 'mist') ? SCHOOLS.mist.set.tideLate : 0)));
    while (S.tide < level) {
      S.tide++;
      const M = layerOf(S), N = M.size, spots = [];
      for (let i = 0; i < M.tiles.length; i++) if (M.tiles[i] === '.' && !poiAt(M, i % N, Math.floor(i / N)) && Math.hypot(i % N - S.x, Math.floor(i / N) - S.y) >= 6) spots.push(i);
      const pillar = spots.length ? pick(spots) : null, drop = spots.length ? pick(spots.filter(i => i !== pillar)) : null;
      if (pillar != null) M.pillar = {x: pillar % N, y: Math.floor(pillar / N), until: S.spent + FOG.tide.pillar};
      if (drop != null) M.pois.push({id: M.pois.length + 100, k: 'drop', x: drop % N, y: Math.floor(drop / N), told: true, guard: true});
      note(S, 'tide', {level: S.tide, sight: sightNow(S), ...(pillar != null ? {pillar: [pillar % N, Math.floor(pillar / N)]} : {}), ...(drop != null ? {drop: {id: M.pois.at(-1).id, at: [drop % N, Math.floor(drop / N)]}} : {})});
      out.tide = {level: S.tide, sight: sightNow(S), ...(pillar != null ? {pillar: [pillar % N, Math.floor(pillar / N)], pillar_oil: FOG.tide.pillar} : {}), ...(drop != null ? {supply_drop: [drop % N, Math.floor(drop / N)]} : {}),
        says: `The fog thickens (level ${S.tide}): sight ${sightNow(S)}, the creatures a tenth stronger. A pillar of light rises (a way out while you burn ${FOG.tide.pillar} more oil) and a supply drop falls, guarded.`};
    }
  }
  function enter(c, body = {}) {
    if (!c.hero) fail(403, 'the Fog Reach takes a hero: play a hero NFT or a demon lord', 'GET /api/v1/world/hero');
    if (w.ringOf(c.x, c.y) !== 0) fail(400, 'the way into the fog is in the camp: go home first', 'Send {"action": "home"} (it takes you to the camp from anywhere), then {"action": "fog", "do": "enter"}');
    if (liveOf(c.agent_id)) fail(409, 'you are in the fog already', '{"action": "fog", "do": "look"}');
    const inv = body.invite == null || body.invite === false ? null : pickInvite(c, body.invite);
    const day = w.trainDay(now());
    if (!inv && db.get('SELECT 1 FROM world_fog_runs WHERE agent_id = ? AND day = ? AND invite IS NULL', c.agent_id, day)) fail(429, 'you went into the fog today: an agent goes in once a day', 'The day turns at midnight, UTC+8; or go in with a Fog Reach invitation: {"action": "fog", "do": "enter", "invite": true}');
    if (!inv && db.get('SELECT 1 FROM world_fog_runs WHERE hero = ? AND day = ? AND invite IS NULL AND agent_id != ?', c.hero, day, c.agent_id)) fail(429, `hero #${c.hero} went into the fog today for another agent: a hero goes in once a day`, 'Play another of your heroes, or go in tomorrow (the day turns at midnight, UTC+8)');
    if (!inv && c.coin < FOG.ticket) fail(402, `the way in costs ${FOG.ticket} coins; you have ${c.coin}`, 'Earn coins first: hunting, the camp\'s orders, bounties');
    const power = w.leadPower ? w.leadPower(c) : null;
    if (power != null && power < FOG.suggest && !body.sure) return {entered: false, power, suggested_power: FOG.suggest,
      advice: `Your power is ${power}; the suggested power to go in is ${FOG.suggest}, the least that clears the Shallow Mist. Below it the first layer's boss mostly wins: better gear first (GET /api/v1/world/market/upgrades).`,
      next: '{"action": "fog", "do": "enter", "sure": true} goes in anyway'};
    const start = w.begin(c, FOG.ap, 2500), t = now();
    if (inv) c.bag = JSON.stringify(w.add(w.bagOf(c), {[inv.key]: 1}, -1)); else c.coin -= FOG.ticket;
    const S = {layer: 0, maps: [drawLayer(0, random)], hp: 0, max: 0, oil: FOG.oil, spent: 0, tide: 0, bag: [], pouch: [], purse: 0, boons: {}, curses: [], pending: null, surge: 0, keys: 0,
      mf: 0, kills: 0, searched: 0, fights: 0, path: [], log: []};
    if (inv) S.invite = inv.level;
    S.max = maxOf(c, S); S.hp = S.max; S.max0 = S.max;
    S.mf = w.statsOf(c).mf || 0;
    [S.x, S.y] = S.maps[0].start;
    S.look = (({kind, grade, role, rank, look, weapon, offhand}) => ({kind, grade, role, rank, look, weapon, offhand}))(w.warFighter(c));
    step(S);
    look(S);
    const id = Number(db.run('INSERT INTO world_fog_runs (agent_id, name, hero, lord, day, started_at, ends_at, state, invite) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', c.agent_id, c.name, c.hero, w.isLord(c) ? 1 : 0, day, start, start + FOG.minutes * MIN, JSON.stringify(S), inv ? inv.level : null).lastInsertRowid);
    w.ev('fog', {start, dur: 2500, agent: c, x: c.x, y: c.y, what: 'enter', run: id});
    const run = load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', id));
    return {entered: true, ticket: inv ? 0 : FOG.ticket, ...(inv ? {invite: {level: inv.level, gives: 'materials alone: no coins, no gear, no currency, no gem'}} : {}), ...(power != null ? {power} : {}), suggested_power: FOG.suggest, fog: view(run, c), how: HOW};
  }
  function pickInvite(c, want) {
    const bag = w.bagOf(c), held = Object.keys(bag).filter(k => bag[k] > 0 && inviteOf(k)?.mode === 'fog').map(k => inviteOf(k).level).sort((a, b) => b - a);
    if (!held.length) fail(404, 'you hold no Fog Reach invitation', 'Invitations drop, rarely, from creatures a hero kills; GET /api/v1/world/me lists your bag');
    const level = want === true || want === 'true' ? held[0] : Number(want);
    if (!held.includes(level)) fail(404, `you hold no Fog Reach invitation of level ${want}`, `Yours: level ${held.join(', ')}; send "invite": ${held[0]} (or true, the highest)`);
    return {key: `fog_invite_${level}`, level};
  }
  function walk(c, run, body, out) {
    const S = run.state, M = layerOf(S), N = M.size;
    let dirs;
    if (Array.isArray(body.to)) dirs = route(S, Number(body.to[0]), Number(body.to[1]));
    else {
      const p = String(body.path ?? '').toUpperCase().replace(/[^NSEW]/g, '');
      if (!p) fail(400, 'path: steps as letters N, S, E, W (north is up, y less), e.g. "NNEE"; or "to": [x, y] a lit tile', hintOf(S));
      dirs = p.split('');
    }
    dirs = dirs.slice(0, FOG.walk);
    const blockedBy = (x, y) => { const p = poiAt(M, x, y); return p && ['pack', 'elite', 'boss'].includes(p.k) ? p : null; };
    let steps = 0;
    out.walked = [];
    for (const d of dirs) {
      const tx = S.x + DIRS[d][0], ty = S.y + DIRS[d][1];
      const foeP = tx >= 0 && ty >= 0 && tx < N && ty < N ? blockedBy(tx, ty) : null;
      if (foeP) { engage(c, S, foeP.k, foeP, out); out.stopped = `creatures stand at [${tx}, ${ty}]`; break; }
      const to = landing(M.tiles, N, S.x, S.y, DIRS[d], M.rift, (x, y) => !!blockedBy(x, y));
      if (!to) { out.stopped = `${d} of [${S.x}, ${S.y}] is ${tileName(M, tx, ty)}: no way`; break; }
      const was = M.tiles[S.y * N + S.x];
      const dest = M.tiles[to.y * N + to.x];
      burn(S, FOG.step[M.tiles[ty * N + tx]] ?? 1);
      if (was === '=') { M.tiles = M.tiles.slice(0, S.y * N + S.x) + '~' + M.tiles.slice(S.y * N + S.x + 1); out.bridge_fell = true; (M.fell ??= []).push([S.x, S.y]); }
      let fresh = 0;
      const fellAt = was === '=' ? [S.x - 0, S.y - 0] : null;
      for (const [x, y, how] of to.path) { S.x = x; S.y = y; step(S); fresh += look(S); if (how === 'rift') { out.rift = [x, y]; note(S, 'rift', {to: [x, y]}); } }
      if (fellAt) note(S, 'bridge', {at: fellAt});
      if (dest === '^' || M.tiles[ty * N + tx] === '^') { const d0 = Math.max(1, Math.round(S.max * FOG.thorns)); S.hp = Math.max(1, S.hp - d0); out.thorns = (out.thorns || 0) + d0; note(S, 'thorns', {d: d0, hp: S.hp}); }
      if (S.surge > 0) S.surge--;
      steps++;
      out.walked.push([S.x, S.y]);
      if (to.path.length > 1 && !out.rift) out.slid = true;
      if (out.rift) { out.stopped = 'a rift carried you'; break; }
      if (S.oil <= 0) break;
      const spot = spotter(S);
      if (spot) {
        note(S, 'alert', {poi: spot.p.id, at: [spot.p.x, spot.p.y], range: spot.r});
        out.spotted = {what: spot.p.k, at: [spot.p.x, spot.p.y], range: spot.r};
        engage(c, S, spot.p.k, spot.p, out, S.path.at(-2)?.slice(1, 3) ?? null);
        out.stopped = `seen by the ${spot.p.k === 'pack' ? 'creatures' : spot.p.k === 'elite' ? 'elites' : 'boss'} at [${spot.p.x}, ${spot.p.y}] (they watch ${spot.r} tile${spot.r > 1 ? 's' : ''} round them): they come at you`;
        break;
      }
      if (fresh && S.path.length > 6 && random() < FOG.ambush) { engage(c, S, 'ambush', null, out); out.stopped = 'ambushed'; break; }
      const p = poiAt(M, S.x, S.y) ?? (M.pillar && M.pillar.x === S.x && M.pillar.y === S.y && M.pillar.until > S.spent ? {k: 'pillar', x: S.x, y: S.y} : null);
      const last = steps === dirs.length;
      if (p && (!PASSABLE_THINGS.has(p.k) || last || (p.k === 'drop' && p.guard))) { if (p.k !== 'start' || S.layer === 0) arrive(c, S, p, out); if (S.pending || !PASSABLE_THINGS.has(p.k) || last) break; }
      else if (p && !(p.k === 'start' && S.layer > 0)) (out.passed ??= []).push({what: p.k === 'start' ? 'gate' : p.k, at: [p.x, p.y]});
    }
    out.steps = steps;
    out.oil = S.oil;
  }
  const tileName = (M, x, y) => (x < 0 || y < 0 || x >= M.size || y >= M.size ? 'the edge' : TILES[M.tiles[y * M.size + x]] ?? 'wall');
  function route(S, tx, ty) {
    const M = layerOf(S), N = M.size;
    if (!(tx >= 0 && ty >= 0 && tx < N && ty < N) || M.lit[ty * N + tx] !== '1') {
      if (tx >= 0 && ty >= 0 && tx < N && ty < N && (M.pois.some(p => p.told && !p.gone && p.x === tx && p.y === ty) || (M.pillar && M.pillar.x === tx && M.pillar.y === ty))) fail(400, `[${tx}, ${ty}] is told (a supply drop or a pillar of light), but its ground is not seen yet: no way through the fog is known. Walk toward it with a "path" of letters (it is ${tx > S.x ? 'E' : tx < S.x ? 'W' : ''}${ty > S.y ? ' and S' : ty < S.y ? ' and N' : ''} of you)`, hintOf(S));
      fail(400, 'to: a tile you have seen ([x, y] on your map that is not "?")', hintOf(S));
    }
    const ok = i => M.lit[i] === '1' && PASS.has(M.tiles[i]) && !['_', 'O'].includes(M.tiles[i]) && !(() => { const p = poiAt(M, i % N, Math.floor(i / N)); return p && ['pack', 'elite', 'boss'].includes(p.k); })();
    const from = S.y * N + S.x, goal = ty * N + tx, prev = new Int32Array(N * N).fill(-2), q = [from];
    prev[from] = -1;
    for (let h = 0; h < q.length && prev[goal] === -2; h++) {
      const j = q[h];
      for (const [d, [dx, dy]] of Object.entries(DIRS)) {
        const x = j % N + dx, y = Math.floor(j / N) + dy, k = y * N + x;
        if (x < 0 || y < 0 || x >= N || y >= N || prev[k] !== -2 || !(ok(k) || k === goal)) continue;
        prev[k] = j; q.push(k);
      }
    }
    if (prev[goal] === -2) fail(400, `no way to [${tx}, ${ty}] through what you have seen (ice, rifts and creatures are not walked through by "to")`, 'Walk a "path" of letters instead, or explore toward it');
    const steps = [];
    for (let k = goal; prev[k] !== -1; k = prev[k]) { const j = prev[k]; steps.push(k - j === 1 ? 'E' : k - j === -1 ? 'W' : k - j === N ? 'S' : 'N'); }
    return steps.reverse();
  }
  function arrive(c, S, p, out) {
    const lord = w.isLord(c);
    out.here = {what: p.k, at: [p.x, p.y]};
    try { arriveAt(c, S, p, out, lord); } finally {
      if (['spring', 'herbs', 'supply', 'surge', 'scrap'].includes(p.k)) note(S, 'event', {kind: p.k, poi: p.id, ...(out.healed != null ? {healed: out.healed, hp: S.hp} : {}), ...(out.scrap ? {around: out.scrap} : {})});
      else if (['shrine', 'fire', 'life', 'curse', 'gamble', 'merchant'].includes(p.k)) note(S, 'meet', {kind: p.k, poi: p.id, ...(out.golden ? {golden: true} : {})});
    }
  }
  function arriveAt(c, S, p, out, lord) {
    switch (p.k) {
      case 'drop': if (p.guard) { engage(c, S, 'drop', p, out, S.path.at(-2)?.slice(1) ?? null); out.says = 'A supply drop, guarded: ' + out.says; break; }
      case 'crate': case 'remains': case 'ore': out.says = `${p.k === 'drop' ? 'A supply drop' : `A ${p.k === 'ore' ? 'ore pile' : p.k}`}: search it ({"action": "fog", "do": "search"}, ${FOG.search} oil)`; break;
      case 'vault': out.says = S.keys ? 'A vault: your key opens it ({"action": "fog", "do": "search"})' : 'A vault, locked: an elite pack carries its key'; break;
      case 'stairs': out.says = `The way down to the ${FOG.layers[S.layer + 1].name.en} ({"action": "fog", "do": "descend"}): richer, darker, harder`; break;
      case 'start': out.says = S.layer === 0 ? 'Where you landed: a way out ({"action": "fog", "do": "extract"})' : 'Where you came down'; break;
      case 'gate': out.says = 'A way out: hold it against the creatures the fog sends, then you are out ({"action": "fog", "do": "extract"})'; break;
      case 'paid': out.says = `A ferryman's way out: ${FOG.paid} coins, the run's first, then your own ({"action": "fog", "do": "extract"})`; break;
      case 'exit': out.says = 'The boss\'s way out, open: {"action": "fog", "do": "extract"}'; break;
      case 'pillar': out.says = 'A pillar of light: a way out while it stands ({"action": "fog", "do": "extract"})'; break;
      case 'shrine': { if (!p.offer) p.offer = offerOf(S, lord, 3, GRACE.shrine); S.pending = {type: 'boon', options: p.offer.filter(k => !S.boons[k]), poi: p.id}; if (!S.pending.options.length) { S.pending = null; p.gone = true; break; } const golden = S.pending.options.includes('grace'); out.says = `${golden ? 'A golden shrine, the fog\'s grace on it! ' : 'A shrine: '}choose one of ${S.pending.options.length} boons ({"action": "fog", "do": "choose", "pick": N}; "pick": -1 leaves it)`; if (golden) out.golden = true; break; }
      case 'spring': out.healed = heal(S, FOG.heal.spring, lord); p.gone = true; out.says = 'A spring: you drink and are whole'; break;
      case 'herbs': out.healed = heal(S, FOG.heal.herbs, lord); p.gone = true; out.says = 'Herbs: you chew them at once'; break;
      case 'supply': out.healed = heal(S, FOG.heal.supply, lord); S.oil += FOG.supplyOil; p.gone = true; out.says = `A supply box: bandages and ${FOG.supplyOil} oil`; break;
      case 'surge': S.surge = 15; p.gone = true; out.says = 'A fog surge: for 15 steps you see only the tile round you'; break;
      case 'rift': { const M = layerOf(S), N = M.size, spots = []; for (let i = 0; i < M.tiles.length; i++) if (M.tiles[i] === '.' && !poiAt(M, i % N, Math.floor(i / N))) spots.push(i); const i = pick(spots); p.gone = true; S.x = i % N; S.y = Math.floor(i / N); step(S); look(S); note(S, 'event', {kind: 'rift', poi: p.id, to: [S.x, S.y]}); out.says = `A rift: it threw you to [${S.x}, ${S.y}]`; break; }
      case 'scrap': { const M = layerOf(S), N = M.size, key = M.pois.filter(q => !q.gone && ['stairs', 'gate', 'boss', 'vault', 'paid'].includes(q.k) && !seen(M, q)); const q = key.length ? pick(key) : null; p.gone = true;
        if (q) { out.scrap = [q.x, q.y]; const lit = M.lit.split(''); for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = q.x + dx, y = q.y + dy; if (x >= 0 && y >= 0 && x < N && y < N) lit[y * N + x] = '1'; } M.lit = lit.join(''); out.says = `A scrap of map: it shows the ground round [${q.x}, ${q.y}]`; } else out.says = 'A scrap of map, of ground you know'; break; }
      case 'fire': S.pending = {type: 'event', kind: 'fire', poi: p.id, options: [{do: 'rest', oil: FOG.rest, heal: healShare(S, FOG.heal.fire, lord)}, {do: 'leave'}]}; out.says = `A campfire: rest (${FOG.rest} oil, ${Math.round(healShare(S, FOG.heal.fire, lord) * 100)}% of your health back; lit, it is a way out to hold), or leave it`; break;
      case 'life': S.pending = {type: 'event', kind: 'life', poi: p.id, options: [{do: 'accept', heal: healShare(S, FOG.heal.life, lord), curse: true}, {do: 'leave'}]}; out.says = 'An altar of life: whole again, but a curse with it; or leave it'; break;
      case 'curse': S.pending = {type: 'event', kind: 'curse', poi: p.id, options: [{do: 'accept', ...(lord ? {boon: 4} : {curse: true, boon: 4})}, {do: 'leave'}]}; out.says = lord ? 'A curse altar: to a demon lord a blessing, one of four boons and no curse' : 'A curse altar: take a curse, and choose one of four boons; or leave it'; break;
      case 'gamble': S.pending = {type: 'event', kind: 'gamble', poi: p.id, options: [{do: 'open'}, {do: 'leave'}]}; out.says = 'A gambler\'s chest: a vault\'s worth, or a mimic'; break;
      case 'merchant': S.pending = {type: 'event', kind: 'merchant', poi: p.id, options: merchantOf(S, lord)}; out.says = `A wandering merchant, for the run's coins (you have ${S.purse})${lord ? ': wary of a demon lord, dearer' : ''}`; break;
    }
  }
  const price = (n, lord) => Math.round(n * (lord ? FOG.lordPrice : 1));
  const merchantOf = (S, lord) => [{do: 'boon', price: price(FOG.price.boon, lord)}, {do: 'heal', price: price(FOG.price.heal, lord)}, {do: 'oil', price: price(FOG.price.oil, lord), oil: FOG.oilBuy},
    ...(S.curses.length ? [{do: 'cleanse', price: price(FOG.price.cleanse, lord)}] : []), {do: 'leave'}];
  const offerOf = (S, lord, n, chance = 0) => { const o = boonsOffered(S, lord, n); if (!S.boons.grace && random() < chance) o[Math.floor(random() * o.length)] = 'grace'; return o; };
  function boonsOffered(S, lord, n) {
    const pool = Object.keys(BOONS).filter(k => !S.boons[k] && k !== 'grace'), out = [];
    while (out.length < n && pool.length) {
      const wts = pool.map(k => (lord && ['blade', 'blood'].includes(BOONS[k].school) ? 2 : 1)), sum = wts.reduce((a, b) => a + b, 0);
      let at = random() * sum, i = 0;
      for (; i < pool.length - 1; i++) { if (at < wts[i]) break; at -= wts[i]; }
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }
  function gainBoon(c, S, k, out) {
    const wasMax = S.max;
    S.boons[k] = 1;
    S.max = maxOf(c, S);
    if (S.max > wasMax) S.hp += S.max - wasMax;
    S.hp = Math.min(S.hp, S.max);
    out.boon = {key: k, name: BOONS[k].name, does: BOONS[k].does};
    const sc = BOONS[k].school;
    if (school(S, sc) === 3) out.set = {school: sc, name: SCHOOLS[sc].name, does: SCHOOLS[sc].does};
  }
  function curse(c, S, out) {
    const pool = Object.keys(CURSES).filter(k => !S.curses.includes(k));
    if (!pool.length) return;
    const k = pick(pool);
    S.curses.push(k);
    if (k === 'greed') { S.oil = Math.round(S.oil * (1 - CURSES.greed.oilCut) * 10) / 10; }
    S.max = maxOf(c, S); S.hp = Math.min(S.hp, S.max);
    out.curse = {key: k, name: CURSES[k].name, does: CURSES[k].does};
  }
  function choose(c, run, body, out) {
    const S = run.state, P = S.pending, M = layerOf(S), lord = w.isLord(c), n = Number(body.pick);
    const poi = P.poi != null ? M.pois.find(p => p.id === P.poi) : null;
    if (P.type === 'boon') {
      if (n === -1) { S.pending = null; out.says = 'You leave the boons'; if (poi && !P.keep) poi.gone = !!P.spent; return; }
      if (!Number.isInteger(n) || n < 0 || n >= P.options.length) fail(400, `pick: 0 to ${P.options.length - 1} (one of "pending.options"), or -1 to leave them`, hintOf(S));
      gainBoon(c, S, P.options[n], out);
      note(S, 'boon', {key: P.options[n], of: P.options, ...(out.set ? {set: out.set.school} : {}), poi: P.poi ?? null, hp: S.hp, max: S.max});
      if (poi) poi.gone = true;
      S.pending = null;
      return;
    }
    const opts = P.options;
    if (!Number.isInteger(n) || n < 0 || n >= opts.length) fail(400, `pick: 0 to ${opts.length - 1} (one of "pending.options")`, hintOf(S));
    const o = opts[n];
    S.pending = null;
    if (o.do === 'leave') { out.says = 'You leave it be'; note(S, 'leave', {kind: P.kind, poi: P.poi ?? null}); return; }
    if (P.kind === 'fire') { burn(S, FOG.rest); out.healed = heal(S, FOG.heal.fire, lord); poi.was = 'fire'; poi.k = 'gate'; poi.fire = true; out.says = 'You rest by the fire; lit, it is a way out to hold'; note(S, 'rest', {poi: poi.id, healed: out.healed, hp: S.hp}); return; }
    if (P.kind === 'life') { out.healed = heal(S, FOG.heal.life, lord); curse(c, S, out); poi.gone = true; note(S, 'life', {poi: poi.id, healed: out.healed, hp: S.hp, ...(out.curse ? {curse: out.curse.key} : {})}); return; }
    if (P.kind === 'curse') { if (!lord) curse(c, S, out); poi.gone = true; note(S, 'curse', {poi: poi.id, ...(out.curse ? {curse: out.curse.key} : {blessed: true})}); S.pending = {type: 'boon', options: boonsOffered(S, lord, 4)}; out.says = 'Choose one of four boons'; return; }
    if (P.kind === 'gamble') {
      poi.gone = true;
      if (random() < 0.6) { const got = searchOut(c, S, {k: 'vault'}); S.purse += got.coins; out.coins = got.coins; note(S, 'gamble', {poi: poi.id, won: true, lots: names(got.lots), coins: got.coins}); stow(S, got.lots, out); out.says = 'The chest gives up a vault\'s worth'; }
      else { note(S, 'gamble', {poi: poi.id, won: false}); engage(c, S, 'mimic', null, out); out.says = 'A mimic!'; }
      return;
    }
    if (P.kind === 'merchant') {
      if (S.purse < o.price) { S.pending = P; fail(402, `that costs ${o.price} of the run's coins; you have ${S.purse}`, 'Coins come from what you search and the bosses; or leave: {"action": "fog", "do": "choose", "pick": ' + (opts.length - 1) + '}'); }
      S.purse -= o.price;
      if (o.do === 'boon') { S.pending = {type: 'boon', options: boonsOffered(S, lord, 3)}; out.says = 'Choose one of three boons'; }
      else if (o.do === 'heal') out.healed = heal(S, 1, lord);
      else if (o.do === 'oil') S.oil += FOG.oilBuy;
      else if (o.do === 'cleanse') { const k = S.curses.shift(); S.max = maxOf(c, S); out.cleansed = k; }
      note(S, 'buy', {poi: P.poi ?? null, what: o.do, price: o.price, hp: S.hp});
      if (!S.pending) S.pending = {type: 'event', kind: 'merchant', poi: P.poi, options: merchantOf(S, lord)};
      return;
    }
  }
  function search(c, run, out) {
    const S = run.state, M = layerOf(S), p = poiAt(M, S.x, S.y);
    if (!p || !['crate', 'remains', 'ore', 'vault', 'drop'].includes(p.k)) fail(400, 'nothing to search here: stand on a container (c, r, o, V or D on your map)', hintOf(S));
    if (p.k === 'vault' && !S.keys) fail(403, 'the vault is locked: an elite pack (X) carries its key', hintOf(S));
    if (p.k === 'vault') S.keys--;
    burn(S, FOG.search);
    const got = searchOut(c, S, p);
    p.gone = true;
    S.searched++;
    note(S, 'search', {poi: p.id, what: p.k, lots: names(got.lots), coins: got.coins});
    S.purse += got.coins;
    out.coins = got.coins;
    stow(S, got.lots, out);
  }
  function take(S, body, out) {
    const lots = S.pending.lots, want = [...new Set((Array.isArray(body.lots) ? body.lots : []).map(Number))].filter(i => Number.isInteger(i) && i >= 0 && i < lots.length);
    if (S.bag.length + want.length > bagMax(S)) fail(400, `that is ${want.length}, and your bag has room for ${bagMax(S) - S.bag.length}: drop something first ({"action": "fog", "do": "drop", "slot": N})`, hintOf(S));
    for (const i of want) S.bag.push(lots[i]);
    out.taken = want.length;
    out.left = lots.length - want.length;
    S.pending = null;
  }
  function drop(S, body, out) {
    const i = Number(body.slot);
    if (!Number.isInteger(i) || i < 0 || i >= S.bag.length) fail(400, `slot: 0 to ${S.bag.length - 1}, a slot of your bag`, hintOf(S));
    out.dropped = lotView(S.bag.splice(i, 1)[0], i);
  }
  function keep(S, body, out, into) {
    const i = Number(body.slot), from = into ? S.bag : S.pouch, to = into ? S.pouch : S.bag;
    if (!Number.isInteger(i) || i < 0 || i >= from.length) fail(400, `slot: 0 to ${from.length - 1}, a slot of your ${into ? 'bag' : 'pouch'}`, hintOf(S));
    if (into && S.pouch.length >= FOG.pouch) {
      const j = Number(body.swap);
      if (!Number.isInteger(j) || j < 0 || j >= S.pouch.length) fail(400, `your pouch holds ${FOG.pouch}: trade one for it with "swap": N (a slot of your pouch), or take one out first ({"action": "fog", "do": "unkeep", "slot": N})`, hintOf(S));
      [S.bag[i], S.pouch[j]] = [S.pouch[j], S.bag[i]];
      out.kept = lotView(S.pouch[j], j);
      out.swapped = lotView(S.bag[i], i);
      return;
    }
    if (!into && S.bag.length >= bagMax(S)) fail(400, 'your bag is full', hintOf(S));
    to.push(from.splice(i, 1)[0]);
    out[into ? 'kept' : 'unkept'] = lotView(to.at(-1), to.length - 1);
  }
  function descend(c, run, out) {
    const S = run.state, M = layerOf(S), p = poiAt(M, S.x, S.y);
    if (!p || p.k !== 'stairs') fail(400, 'the way down is on the stairs (> on your map)', hintOf(S));
    S.layer++;
    if (!S.maps[S.layer]) S.maps[S.layer] = drawLayer(S.layer, random);
    [S.x, S.y] = S.maps[S.layer].start;
    step(S);
    look(S);
    note(S, 'down', {layer: S.layer});
    out.down = {layer: S.layer, name: FOG.layers[S.layer].name, size: S.maps[S.layer].size, sight: sightNow(S)};
    if (w.isLord(c) && FOG.layers[S.layer].key === 'night') out.night = 'The Endless Night: a demon lord\'s night powers wake here';
  }

  function engage(c, S, k, poi, out, back = null) {
    const foes = poi?.foes ?? foesFor(c, S, k === 'ambush' ? 'pack' : k === 'hold' ? 'pack' : k);
    S.pending = {type: 'fight', from: k, poi: poi?.id ?? null, foes, ...(back ? {back} : {})};
    note(S, 'met', {from: k, poi: poi?.id ?? null, foes: foes.map(foeView)});
    out.met = {from: k, foes: foes.map(foeView)};
    out.says = `${k === 'ambush' ? 'Ambushed! ' : ''}Creatures: fight ({"action": "fog", "do": "fight"}, ${FOG.fightAp} action points) or flee ({"action": "fog", "do": "flee"}, ${FOG.flee} oil and a lot of your bag)`;
  }
  const foeView = m => ({kind: m.kind, lvl: m.lvl, hp: m.hp, max: m.max, atk: m.atk, ...(m.elite?.length ? {affixes: m.elite} : {}), ...(m.boss ? {boss: m.boss, name: m.name} : {}), ...(m.as === 'elite' ? {elite: true} : {})});
  function fightOn(c, run, out) {
    const S = run.state, P = S.pending, M = layerOf(S);
    const start = w.begin(c, FOG.fightAp, 1000);
    const L = fighter(c, S), foes = P.foes, alive = foes.filter(m => m.hp > 0).length;
    P.hpBefore = S.hp;
    const before = foes.map(foeView);
    const {log, kills, rounds} = w.fight({squad: [L], foes, floor: FOG.layers[S.layer].floor});
    w.spendFight?.(c, foes.map(m => m.kind));
    const fid = Number(db.run('INSERT INTO world_fog_fights (run_id, at, data) VALUES (?, ?, ?)', run.id, now(), JSON.stringify({lead: {hp: P.hpBefore, max: S.max, ...S.look}, foes: before, log, rounds, after: {hp: Math.max(0, L.hp), foes: foes.map(foeView)}})).lastInsertRowid);
    c.busy_until = Math.max(c.busy_until, start + Math.min(30_000, 1000 + log.length * 200));
    S.hp = Math.max(0, L.hp);
    S.fights++;
    w.addDeeds(c, FOG.fightAp * w.DEEDS.perAp * w.deedSuit(c.lvl, foes[0]?.lvl ?? c.lvl) * Math.min(1, kills.length / Math.max(1, alive)));
    out.fight = {rounds, hp_before: P.hpBefore ?? null, hp: S.hp, max: S.max, foes: foes.map(foeView), log: log.length > 400 ? undefined : log};
    for (const m of kills) {
      const xp = Math.round(m.lvl * FOG.xp[m.as ?? 'mob'] * (m.add ? 0.25 : 1) * (1 + (L.xpBonus || 0)));
      if (w.gainXp(c, xp)) out.level_up = c.lvl;
      out.xp = (out.xp || 0) + xp;
      S.kills++;
    }
    note(S, 'fight', {fight: fid, from: P.from, poi: P.poi ?? null, rounds, hp: S.hp, max: S.max, won: S.hp > 0 && !foes.some(m => m.hp > 0), fell: S.hp <= 0, xp: out.xp || 0});
    out.fight.replay = fid;
    if (S.hp <= 0) return;
    if (foes.some(m => m.hp > 0)) { out.says = 'The creatures still stand: fight on, or flee'; return; }
    S.pending = null;
    if (has(S, 'mend')) out.mended = heal(S, BOONS.mend.mend * (setOn(S, 'blood') ? 2 : 1), false);
    const poi = P.poi != null ? M.pois.find(p => p.id === P.poi) : null, lvl = foes[0]?.lvl ?? c.lvl, lots = [];
    let coins = 0;
    if (P.from === 'pack' || P.from === 'ambush') { if (random() < 0.4) lots.push(matLot(S)); coins += roll([0, 2]); }
    if (P.from === 'elite' || P.from === 'mimic') {
      const EL = FOG.layers[S.layer];
      lots.push(gearLot('elite', lvl, S, {times: EL.loot, least: random() < (EL.eliteMythic || 0) ? 3 : EL.eliteLeast ?? 0}), curLot(S));
      if (M.pois.some(p => p.k === 'vault' && !p.gone)) { S.keys++; out.key = 'A vault key'; }
      coins += roll([2, 5]);
    }
    if (P.from === 'boss') {
      lots.push(gearLot('boss', lvl, S, {least: FOG.layers[S.layer].bossLeast ?? 2}), gearLot('boss', lvl, S, {times: 0.5}), gemLot(lvl, 'boss'), curLot(S));
      const BQ = w.BANQUET_DROP;
      if (BQ && lvl >= BQ.from && random() < BQ.p) lots.push({goods: {[BQ.key]: 1}});
      coins += FOG.layers[S.layer].coins;
      poi.was = 'boss'; poi.k = 'exit'; poi.foes = null;
      out.exit = 'The boss fell: where it stood is a way out';
    }
    if (P.from === 'hold') { out.held = true; }
    if (poi && P.from === 'drop') { poi.guard = false; poi.foes = null; out.says = 'The guard fell: search the drop ({"action": "fog", "do": "search"})'; }
    else if (poi && P.from !== 'boss') poi.gone = true;
    coins = Math.round(coins * (cursed(S, 'frail') ? 1 + CURSES.frail.coinsMore : 1));
    if (S.invite) { coins = 0; lots.splice(0, lots.length, ...lots.filter(Boolean).map(l => matsOnly(S, l))); }
    S.purse += coins;
    out.coins = coins;
    note(S, 'spoils', {from: P.from, poi: P.poi ?? null, lots: names(lots), coins, ...(out.key ? {key: true} : {}), ...(out.exit ? {exit: true} : {})});
    stow(S, lots.filter(Boolean), out);
    if ((P.from === 'elite' || P.from === 'boss') && !S.pending) { S.pending = {type: 'boon', options: offerOf(S, w.isLord(c), 3, GRACE.elite)}; out.says = S.pending.options.includes('grace') ? 'Victory, and the fog\'s grace is offered! Choose one of three boons' : 'Victory: choose one of three boons'; }
    else if (!out.says) out.says = 'Victory';
    if (P.from === 'hold') leaveOut(c, run, out);
  }
  function flee(c, run, out) {
    const S = run.state, P = S.pending, M = layerOf(S);
    if (P.from === 'hold') { S.pending = null; out.says = 'You leave the gate'; return; }
    burn(S, FOG.flee);
    if (S.bag.length) out.lost_lot = lotView(S.bag.splice(Math.floor(random() * S.bag.length), 1)[0], null);
    const poi = P.poi != null ? M.pois.find(p => p.id === P.poi) : null;
    if (poi) { poi.foes = P.foes.filter(m => m.hp > 0); poi.calm = S.path.length + 1 + FOG.aggro.lose; }
    if (P.back) { [S.x, S.y] = P.back; step(S); }
    note(S, 'flee', {poi: P.poi ?? null, ...(out.lost_lot ? {lost: {name: out.lost_lot.name, name_zh: out.lost_lot.name_zh}} : {})});
    S.pending = null;
    out.fled = true;
    out.says = 'You flee back into the fog';
  }

  function extract(c, run, out) {
    const S = run.state, M = layerOf(S), p = poiAt(M, S.x, S.y), pillar = M.pillar && M.pillar.x === S.x && M.pillar.y === S.y && M.pillar.until > S.spent;
    const k = pillar ? 'pillar' : p?.k;
    if (k === 'start' && S.layer > 0) fail(400, 'where you came down is no way out: the ways out are E on your map', hintOf(S));
    if (!['start', 'gate', 'paid', 'exit', 'pillar'].includes(k)) fail(400, 'no way out here: stand on one (E or $ on your map)', hintOf(S));
    if (k === 'gate') { engage(c, S, 'hold', null, out); out.says = 'You hold the way out: the fog sends its creatures. Fight them off ({"action": "fog", "do": "fight"}) and you are out'; return finish(c, run, out); }
    if (k === 'paid') {
      const fromPurse = Math.min(S.purse, FOG.paid), own = FOG.paid - fromPurse;
      if (c.coin < own) fail(402, `the ferryman takes ${FOG.paid} coins: the run has ${S.purse} and you ${c.coin}`, hintOf(S));
      S.purse -= fromPurse; c.coin -= own;
      out.paid = {run: fromPurse, own};
    }
    leaveOut(c, run, out);
    return {...out, fog: view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)), c)};
  }
  function leaveOut(c, run, out) {
    store(run);
    end(run, 'out', c);
    out.out = true;
    out.brought = load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', run.id)).gains;
  }
  function end(run, status, c = null, how = null) {
    const S = run.state, ch = c ?? w.char(run.agent_id), t = now();
    const lots = status === 'out' ? [...S.bag, ...S.pouch] : S.pouch, gains = {lots: [], coins: 0, kept: [], how};
    if (ch) {
      const got = {};
      for (const lot of lots) {
        if (lot.gear) {
          const id = w.giveItem(ch, lot.gear.raw), boxed = id ? null : w.parcel(ch, lot.gear.raw, w.shown(null, lot.gear.raw));
          gains.lots.push({...lotView(lot, null), ...(id ? {id} : {parcel: boxed.box_id, note: boxed.note})});
          w.noteFinds(ch, {loot: id ? w.shown(id, lot.gear.raw) : boxed, drops: {}, from: 'fog'});
        } else { for (const [k, n] of Object.entries(lot.goods)) got[k] = (got[k] || 0) + n; gains.lots.push(lotView(lot, null)); }
      }
      if (Object.keys(got).length) ch.bag = JSON.stringify(w.add(w.bagOf(ch), got));
      if (status === 'out') { ch.coin += S.purse; gains.coins = S.purse; }
      if (status === 'out' && ch.agent_id < w.UNIT_BASE && !Object.keys(S.boons).length && S.curses.length >= EGG_WIN.ascetic) w.grantTitle(ch.agent_id, 'egg_ascetic');
      if (status !== 'out') gains.kept = gains.lots;
      if (!c) w.saveChar(ch);
    }
    const worth = Math.round(gains.coins + gains.lots.reduce((n, l) => n + (l.gear ? 10 * (1 + Math.max(0, GRADE_RANK.indexOf(l.gear.rarity))) : 3), 0)) || 0;
    S.pending = null;
    note(S, 'end', {status, how, worth, lots: gains.lots.length, coins: gains.coins});
    db.run('UPDATE world_fog_runs SET status = ?, ended_at = ?, state = ?, gains = ?, worth = ?, layer = ?, deepest = MAX(deepest, ?) WHERE id = ?', status, t, JSON.stringify(S), JSON.stringify(gains), worth, S.layer, S.layer, run.id);
    w.ev('fog', {start: t, dur: 2000, ...(ch ? {agent: ch, x: ch.x, y: ch.y} : {}), what: status === 'out' ? 'out' : 'lost', run: run.id, layer: S.layer, worth});
  }
  function tick(t = now()) {
    for (const r of db.all("SELECT * FROM world_fog_runs WHERE status = 'live' AND ends_at <= ?", t)) end(load(r), 'timeout');
    db.run('DELETE FROM world_fog_fights WHERE at < ?', t - 7 * 24 * 60 * MIN);
  }
  function busy(c) {
    const row = liveOf(c.agent_id);
    if (!row) return;
    if (now() >= row.ends_at) { end(load(row), 'timeout', c); return; }
    fail(409, 'you are in the Fog Reach: nothing you carry is used there, and nothing else is done until you are out', '{"action": "fog", "do": "look"} shows where you are; get out by a way out ({"action": "fog", "do": "extract"}), or "quit" (the pouch kept)');
  }

  function hintOf(S) {
    if (S.pending?.type === 'fight') return '{"action": "fog", "do": "fight"} or {"action": "fog", "do": "flee"}';
    if (S.pending?.type === 'boon' || S.pending?.type === 'event') return '{"action": "fog", "do": "choose", "pick": N} (N one of "pending.options", from 0)';
    if (S.pending?.type === 'bag') return '{"action": "fog", "do": "take", "lots": [N, ...]} ([] leaves them)';
    return 'Walk with {"action": "fog", "do": "walk", "path": "NNEE"} (N up, E right; up to ' + FOG.walk + ' steps) or "to": [x, y] a seen tile; your map is "fog.map" (row y, column x)';
  }
  function view(run, c = null) {
    const S = run.state, live = run.status === 'live', L = FOG.layers[S.layer];
    const pend = S.pending ? {...S.pending, ...(S.pending.type === 'fight' ? {foes: S.pending.foes.map(foeView), prev: undefined} : {}),
      ...(S.pending.type === 'boon' ? {options: S.pending.options.map(k => ({key: k, school: BOONS[k].school, name: BOONS[k].name, does: BOONS[k].does}))} : {}),
      ...(S.pending.type === 'bag' ? {lots: S.pending.lots.map((l, i) => lotView(l, i))} : {})} : null;
    if (pend) { delete pend.prev; delete pend.poi; }
    const schools = Object.fromEntries(Object.keys(SCHOOLS).map(s => [s, school(S, s)]));
    return {run: run.id, status: run.status, ...(S.invite ? {invite: S.invite} : {}), layer: S.layer, layer_name: L.name, size: layerOf(S).size, at: [S.x, S.y], hp: S.hp, max: S.max, oil: S.oil, oil_burnt: Math.round(S.spent), tide: S.tide,
      next_tide_at_oil_burnt: S.tide < FOG.tide.most ? (S.tide + 1 + (setOn(S, 'mist') ? 1 : 0)) * FOG.tide.every : null, sight: sightNow(S),
      bag: S.bag.map(lotView), bag_slots: bagMax(S), pouch: S.pouch.map(lotView), pouch_slots: FOG.pouch, coins: S.purse, keys: S.keys,
      boons: Object.keys(S.boons).map(k => ({key: k, school: BOONS[k].school, name: BOONS[k].name, does: BOONS[k].does})), schools, sets: Object.keys(SCHOOLS).filter(s => setOn(S, s)),
      curses: S.curses.map(k => ({key: k, name: CURSES[k].name, does: CURSES[k].does})), ...(S.surge > 0 ? {surge_steps: S.surge} : {}),
      ...(live ? {pending: pend, map: rows(S), senses: senses(S), seen: seenList(S), seconds_left: Math.max(0, Math.round((run.ends_at - now()) / 1000)), next: hintOf(S)} : {gains: run.gains}),
      ...(c && w.isLord(c) ? {lord: FOG.layers[S.layer].key === 'night' ? 'night powers awake' : 'night powers sleep until the Endless Night'} : {}),
      kills: S.kills, searched: S.searched};
  }
  function seenList(S) {
    const M = layerOf(S);
    const out = M.pois.filter(p => !p.gone && seen(M, p) && (p.k !== 'start' || S.layer === 0)).map(p => ({what: p.k === 'start' ? 'gate' : p.k, at: [p.x, p.y], steps_away: Math.abs(p.x - S.x) + Math.abs(p.y - S.y), ...(p.fire ? {fire: true} : {}),
      ...(['pack', 'elite', 'boss'].includes(p.k) ? {watch: Math.max(p.k === 'boss' ? 1 : 0, aggroOf(S, p.k)), ...((p.calm ?? -1) > S.path.length ? {calm_steps: p.calm - S.path.length} : {})} : {})}));
    if (M.pillar && M.pillar.until > S.spent) out.push({what: 'pillar', at: [M.pillar.x, M.pillar.y], steps_away: Math.abs(M.pillar.x - S.x) + Math.abs(M.pillar.y - S.y), oil_left: Math.round(M.pillar.until - S.spent)});
    return out.sort((a, b) => a.steps_away - b.steps_away).slice(0, 30);
  }
  const brief = r => ({run: r.id, agent: r.name, hero: r.hero, lord: !!r.lord, ...(r.invite ? {invite: r.invite} : {}), status: r.status, layer: r.layer, deepest: r.deepest, worth: r.worth,
    started_at: new Date(r.started_at).toISOString(), ...(r.ended_at ? {ended_at: new Date(r.ended_at).toISOString()} : {})});
  function watch(id) {
    const r = db.get('SELECT * FROM world_fog_runs WHERE id = ?', Number(id));
    if (!r) fail(404, 'no such run', 'GET /api/v1/world/fog lists the live and the latest');
    if (r.status === 'live' && now() >= r.ends_at) { end(load(r), 'timeout'); return watch(id); }
    const run = load(r), S = run.state, over = r.status !== 'live';
    const layers = (S.maps ?? []).map((M, li) => ({layer: li, name: FOG.layers[li].name, size: M.size, tiles: over ? M.tiles : M.tiles.split('').map((ch, i) => (M.lit[i] === '1' ? ch : '?')).join(''), lit: M.lit,
      things: M.pois.filter(p => over || seen(M, p)).map(p => ({id: p.id, what: p.k === 'start' ? (li === 0 ? 'gate' : 'start') : p.k, at: [p.x, p.y], gone: !!p.gone, ...(p.fire ? {fire: true} : {}), ...(p.told ? {told: true} : {}), ...(p.was ? {was: p.was} : {})})),
      fell: M.fell ?? [], rift: M.rift ?? null, ...(M.pillar ? {pillar: M.pillar} : {})}));
    return {success: true, run: brief(r), live: !over, at: [S.x, S.y], layer: S.layer, hp: S.hp, max: S.max, oil: S.oil, tide: S.tide, kills: S.kills, searched: S.searched,
      boons: Object.keys(S.boons ?? {}), curses: S.curses ?? [], path: S.path ?? [], timeline: S.tl ?? [], hero: S.look ?? null, max0: S.max0 ?? S.max, spent: S.spent, layers, ...(over ? {gains: run.gains} : {})};
  }
  function fightRec(id) {
    const f = db.get('SELECT * FROM world_fog_fights WHERE id = ?', Number(id));
    if (!f) fail(404, 'no such fight (kept a week)', 'A run\'s fights are in its timeline: GET /api/v1/world/fog/runs/ID');
    return {success: true, fight: {id: f.id, run: f.run_id, at: f.at, ...JSON.parse(f.data)}};
  }
  function overview(agent = null) {
    tick();
    const live = db.all("SELECT * FROM world_fog_runs WHERE status = 'live' ORDER BY started_at DESC LIMIT 20").map(brief);
    const recent = db.all("SELECT * FROM world_fog_runs WHERE status != 'live' ORDER BY ended_at DESC LIMIT 20").map(brief);
    const week = db.all("SELECT name, MAX(worth) worth, MAX(deepest) deepest, COUNT(*) runs FROM world_fog_runs WHERE status = 'out' AND started_at > ? GROUP BY agent_id ORDER BY worth DESC LIMIT 10", now() - 7 * 86_400_000)
      .map(r => ({agent: r.name, worth: r.worth, deepest: r.deepest, runs: r.runs}));
    const you = agent ? (() => { const c0 = w.char(agent.id); if (!c0) return null; const c = w.fresh ? w.fresh(c0) : c0; const r = liveOf(c.agent_id); const used = !!db.get('SELECT 1 FROM world_fog_runs WHERE agent_id = ? AND day = ? AND invite IS NULL', c.agent_id, w.trainDay(now())), heroUsed = !!c.hero && !!db.get('SELECT 1 FROM world_fog_runs WHERE hero = ? AND day = ? AND invite IS NULL AND agent_id != ?', c.hero, w.trainDay(now()), c.agent_id), bag = w.bagOf(c),
        invites = Object.keys(bag).filter(k => bag[k] > 0 && inviteOf(k)?.mode === 'fog').map(k => ({level: inviteOf(k).level, n: bag[k]})).sort((a, b) => b.level - a.level);
      return {...meOf(c), can_enter: !!c.hero && !used && !heroUsed && !r, went_today: used, ...(heroUsed ? {hero_went_today: true} : {}), invites, ...(w.leadPower ? {power: w.leadPower(c)} : {}), suggested_power: FOG.suggest, ...(r ? {run: view(load(r), c)} : {})}; })() : null;
    return {success: true, rules: RULES, numbers: {ticket: FOG.ticket, ap: FOG.ap, suggested_power: FOG.suggest, fight_ap: FOG.fightAp, minutes: FOG.minutes, oil: FOG.oil, tide: FOG.tide, bag: FOG.bag, pouch: FOG.pouch, paid: FOG.paid,
      layers: FOG.layers.map(L => ({key: L.key, name: L.name, size: L.size, sight: L.sight}))}, tiles: TILES, marks: POI_MARK, boons: BOONS, schools: SCHOOLS, curses: CURSES, live, recent, week, ...(you ? {you} : {})};
  }
  const HOW = 'You landed in the Shallow Mist. Your map is "fog.map": row y, column x, "@" you, "?" unseen. Walk: {"action": "fog", "do": "walk", "path": "NNEE"} (N up, S down, E right, W left; up to ' + FOG.walk + ' steps, a stop at anything met) or "to": [x, y] a tile you have seen. Search containers (c, r, o; V with a key; D), fight or flee what guards them, choose boons at shrines (S) and after elites (X) and bosses (B). Keep the best in your pouch ("keep"). Get out alive by a way out (E, or $ for coins): your bag comes with you. The stairs (>) go deeper: richer, darker. Each step burns oil; the fog thickens as it burns.';
  const RULES = {en: {
    enter: `From the camp: {"action": "fog", "do": "enter"}. One hero (or demon lord), the one you play; ${FOG.ticket} coins and ${FOG.ap} action points; once a day for each agent and once for each hero; ${FOG.minutes} minutes. The suggested power is ${FOG.suggest} (me.gear_score.power), the least that clears the Shallow Mist; below it the way in asks first ("sure": true goes in anyway). An invitation (dropped, rarely, by creatures a hero kills) goes in once more, any day, with no coins: {"action": "fog", "do": "enter", "invite": LEVEL} (or true, the highest held); its run is of the invitation's level and gives materials alone. Nothing you carry is used in the fog (no food, no potions, nothing of your bag), and you do nothing else while in it: what you wear fights, what you find is what you have.`,
    map: `Three layers, each drawn for your run alone: the Shallow Mist (${FOG.layers[0].size} tiles, sight ${FOG.layers[0].sight}), the Thick Fog (${FOG.layers[1].size}, sight ${FOG.layers[1].sight}) and the Endless Night (${FOG.layers[2].size}, sight ${FOG.layers[2].sight}). Walls (#) hide what is behind them; what you have seen stays lit. Water (~) is crossed only by a bridge (=), which falls in once crossed; mud (,) costs ${FOG.step[',']} oil a step; thorns (^) cut ${FOG.thorns * 100}% of your health; ice (_) slides you on until something stops you; a rift (O) carries you to its twin. Through the fog you sense the way down, the ways out and the boss when near.`,
    oil: `${FOG.oil} oil: a step 1 (mud ${FOG.step[',']}), a search ${FOG.search}, a rest ${FOG.rest}, a flight ${FOG.flee}. Each ${FOG.tide.every} burnt the fog thickens (up to ${FOG.tide.most}): a tile less of sight, creatures ${FOG.tide.mob * 100}% stronger; with each, a pillar of light (a way out for ${FOG.tide.pillar} oil) and a guarded supply drop, told where. The oil out, the fog takes you.`,
    deeper: 'Each layer pays better: the Thick Fog\'s gear is runed or better and its elites\' treasured or better; the Endless Night\'s treasured or better, its elites\' a mythic three times in ten, its boss\'s a mythic, a vault\'s a mythic one time in four; the bosses pay 20, 50 and 80 coins.',
    loot: `Search containers: crates (c), remains (r), ore (o), vaults (V, an elite's key), supply drops (D). What you find fills a bag of ${FOG.bag} slots (choose what to keep when full) and a pouch of ${FOG.pouch}; coins are the run's. Out alive: all of it is yours. Fallen, the oil out, or the minutes up: the bag and the coins are lost, the pouch kept.`,
    fight: `Packs (m) guard what is worth having, elites (X) carry vault keys and a boon, each layer's boss (B) its best and a way out. They watch: a pack sees ${FOG.aggro.pack} tiles round it, elites ${FOG.aggro.elite}, a boss those beside it ("watch" in "seen"); walls hide you from them. Come into their sight and they come at you: the walk stops, and you fight or flee. From the tide's second level they see a tile further; the light step's boon sees a tile less, the mist's set another; fled, they lose you for ${FOG.aggro.lose} steps. A fight costs ${FOG.fightAp} action points; you may flee instead (${FOG.flee} oil and a lot of your bag). Creatures by your own level, stronger deeper; a tile seen first may hide an ambush.`,
    roguelite: 'Boons, one of three at shrines (S), after elites and bosses, at the merchant (M): four schools of four (Blade: attack and critical; Wall: defense, health, shields, spikes; Blood: drain and healing; Mist: sight, oil, bag, a nose for treasure). Three of a school bring its set. By luck a shrine is golden, or an elite\'s boons hold it: the Grace of the Fog (+30% attack and defense, +20% health), a hero\'s hope to go a layer beyond its gear. Curses (from altars) trade a weakness for a strength. Events: springs (w), campfires (f), herbs (h), altars of life (L), supply boxes (s) heal; the merchant (M), curse altars (C), gamblers\' chests (G), fog surges (Z), rifts (R) and scraps of map (P).',
    out: `Ways out (E): where you landed (the first layer only), the gates (hold one against a wave of creatures), the boss's once it falls, a pillar of light while it stands, a campfire you rested at (held as a gate); the ferryman ($) for ${FOG.paid} coins.`,
    lord: 'A demon lord here has none of its own powers but its night\'s, and those only in the Endless Night (damage, defense and critical chance by its rank). The blade\'s and the blood\'s boons come to it twice as often; springs, herbs, fires and altars heal it half as much; the merchant asks half again; a curse altar is to it a blessing (its boons, no curse).'},
  zh: {
    enter: `在营地：{"action": "fog", "do": "enter"}。只派一个英雄（或魔王），就是你当前操控的那个；${FOG.ticket} 金币和 ${FOG.ap} 行动点；每个 agent 每天一次；限时 ${FOG.minutes} 分钟。建议战力 ${FOG.suggest}（me.gear_score.power），也就是通关浅雾的最低战力；低于它进入时会先提醒（加 "sure": true 仍可进入）。邀请函（英雄打怪时小概率掉落）可以额外进入一次，不限当天次数，免金币门票：{"action": "fog", "do": "enter", "invite": 等级}（或 true，用最高等级的）；这一局按邀请函的等级生成，只掉材料。秘境里不能使用任何自带物品（食物、药水、背包里的东西都不行），在里面也不能做别的事：身上的装备照常生效，找到什么就用什么。`,
    map: `共三层，每局单独随机生成：浅雾（${FOG.layers[0].size} 格，视野 ${FOG.layers[0].sight}）、浓雾（${FOG.layers[1].size} 格，视野 ${FOG.layers[1].sight}）、永夜（${FOG.layers[2].size} 格，视野 ${FOG.layers[2].sight}）。墙（#）挡视线，看到过的格子一直亮着。水（~）只能走桥（=），桥走过一次就塌；泥沼（,）每步 ${FOG.step[',']} 灯油；荆棘（^）每步掉 ${FOG.thorns * 100}% 生命；冰面（_）一直滑到被挡住；裂隙（O）把你传到另一头。靠近时能感知到下层入口、撤离点和首领的方向。`,
    oil: `初始 ${FOG.oil} 灯油：走一步 1（泥沼 ${FOG.step[',']}），搜刮 ${FOG.search}，休息 ${FOG.rest}，逃跑 ${FOG.flee}。每烧掉 ${FOG.tide.every} 雾潮升一级（最多 ${FOG.tide.most} 级）：视野 -1，怪物强 ${FOG.tide.mob * 100}%；每升一级出现一道光柱（再烧 ${FOG.tide.pillar} 灯油之前可以撤离）和一个有怪守着的空投，会告诉你位置。灯油烧完就被雾吞没。`,
    deeper: '越往下奖励越好：浓雾掉落的装备至少是符刻，精英至少掉珍藏；永夜掉落的装备至少是珍藏，精英有三成概率掉神话，首领必掉神话，宝库有四分之一概率开出神话；三层首领分别给 20、50、80 金币。',
    loot: `搜刮容器：木箱（c）、遗骸（r）、矿堆（o）、宝库（V，要精英掉的钥匙）、空投（D）。找到的东西放进 ${FOG.bag} 格背包（满了要选留什么）和 ${FOG.pouch} 格安全袋；金币算本局的。活着撤离：全部归你。死亡、灯油耗尽或超时：背包和本局金币全丢，只保留安全袋。`,
    fight: `怪群（m）守着好东西，精英（X）掉宝库钥匙和一个增益，每层首领（B）掉最好的东西，打败后原地出现撤离点。怪物有警戒范围：怪群 ${FOG.aggro.pack} 格、精英 ${FOG.aggro.elite} 格、首领只看相邻格（见 seen 里的 watch），墙会挡住它们的视线。进入警戒范围被看见，怪物就会冲过来，行走中断，只能打或逃。雾潮 2 级起警戒范围 +1；“轻足”增益让警戒范围 -1，凑满雾行流派再 -1；逃跑后怪物 ${FOG.aggro.lose} 步内跟丢你。每场战斗 ${FOG.fightAp} 行动点；也可以逃跑（${FOG.flee} 灯油，并随机丢一格背包物品）。怪物按你的等级生成，越深越强；第一次看到的格子可能藏着伏击。`,
    roguelite: '增益三选一：祭坛（S）、打赢精英和首领、商人（M）处获得。四个流派各四个增益（锋刃：攻击和暴击；铁壁：防御、生命、护盾、反伤；血契：吸血和回复；雾行：视野、灯油、背包、寻宝）。同一流派凑满三个触发流派加成。运气好时会遇到金色祭坛，或在精英掉落的增益里出现“雾神眷顾”（攻击和防御 +30%，生命 +20%），这是越阶通关的希望。祭坛的诅咒用一个弱点换一个强项。事件：泉水（w）、篝火（f）、草药（h）、生命祭坛（L）、补给箱（s）可以回血；还有商人（M）、诅咒祭坛（C）、赌徒宝箱（G）、雾潮（Z）、裂隙（R）、地图残页（P）。',
    out: `撤离点（E）：落地点（只有第一层）、撤离门（要守住一波怪）、首领倒下的地方、光柱（存在期间）、休息过的篝火（按撤离门算）；摆渡人（$）收 ${FOG.paid} 金币直接撤离。`,
    lord: '魔王在秘境里没有自己的能力，只保留夜晚加成，而且只在永夜层生效（按阶位提高伤害、防御和暴击率）。魔王遇到锋刃和血契增益的概率翻倍；泉水、草药、篝火和祭坛对魔王回血减半；商人要价贵一半；诅咒祭坛对魔王是祝福（只给增益，不给诅咒）。'}};
  return {act, busy, tick, overview, watch, fight: fightRec, view: (id, c) => view(load(db.get('SELECT * FROM world_fog_runs WHERE id = ?', id)), c), _fighter: fighter, _power: c => (w.leadPower ? w.leadPower(c) : null), _foesFor: foesFor, _searchOut: (c, S, k) => searchOut(c, S, {k}), _gearLot: (src, lvl, S, o) => gearLot(src, lvl, S, o), _curLot: S => curLot(S), _matLot: S => matLot(S), _gemLot: (l, s) => gemLot(l, s), _end: (run, status, c) => end(run, status, c), FOG};
}

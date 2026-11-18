import {fail} from './util.js';

export const CINDER = {elite: [1, 3], boss: [5, 8], add: 0.5, deep: 0.05, from: 5};
export const TREE_COST = {steps: [0, 32, 48, 72, 96, 128, 176, 240, 320, 416, 528, 640], notable: 1.5, mastery: 1.5, star: 1.2, key: 960,
  respec: {every: 7 * 24 * 3600_000, back: 0.8}};

export const TFX = {
  dmg: ['队伍伤害', 'Squad damage'], eliteDmg: ['对精英伤害', 'Damage to elites'], bossDmg: ['对层主伤害', 'Damage to bosses'],
  crit: ['暴击', 'Crit chance'], critDmg: ['暴击伤害', 'Crit damage'], taken: ['受到伤害', 'Damage taken', true], hp: ['生命上限', 'Max health'],
  armor: ['队伍护甲', 'Squad armour'], block: ['格挡', 'Block'], sweepCut: ['横扫伤害', 'Sweep damage', true], blastCut: ['爆发伤害', 'Blast damage', true],
  stunRes: ['眩晕抗性', 'Stun resistance'], healPlus: ['回血效果', 'Healing'], cinder: ['渊烬', 'Cinder'], xp: ['深渊经验', 'Abyss experience'],
  affixCut: ['精英词缀效果', 'Elite affix strength', true], packRest: ['层间回血', 'Rest between packs'], time: ['每趟时长', 'Run time', false, 'min'],
  heroDmg: ['英雄伤害', 'Hero damage'], teamHp: ['全队生命', 'Squad health'], heroXp: ['英雄经验', 'Hero experience'], guardShare: ['护卫分担', 'Guarding'],
  leadStats: ['队长属性', 'Leader stats'], heroBlock: ['英雄格挡', 'Hero block'], combo: ['协同伤害', 'Combined attacks'],
  firstRound: ['首回合伤害', 'First-round damage'], fullHp: ['对满血敌人伤害', 'Damage to unhurt foes'], afterElite: ['击杀精英后 2 回合内伤害', 'Damage for 2 rounds after an elite falls'],
  strip: ['精英失去一条词缀的概率', 'Chance an elite loses an affix'], firstHit: ['每场第一次受击伤害', 'First hit taken each fight', true],
  floorRest: ['清完一层回血', 'Rest after a floor'], roundHeal: ['每回合英雄回血的概率', 'Chance a hero heals each round'], leech: ['吸血', 'Life leech'],
  apPerFloor: ['清完一层后行动点', 'Points after a floor', false, 'pt'], deepCinder: ['第 5 层后每深一层渊烬再', 'Cinder per floor past the fifth'],
  fewerCut: ['英雄少于 5 个时的难度加成', 'Toughness when short of heroes', true], heroAoe: ['英雄受范围伤害', 'Area damage to heroes', true],
  banner: ['队长血量过半时全队攻击', 'Squad attack while the leader is above half'], leadDmg: ['队长伤害', 'Leader damage'],
  killHeal: ['每杀一只回血', 'Health back per kill'], startShield: ['全队起始护盾', 'Starting shield']};
const pct = v => +(v * 100).toFixed(1);
export function fxLine(k, v) {
  const [zh, en, cut, unit] = TFX[k], sign = v < 0 !== !!cut ? '−' : '+', n = Math.abs(v), u = unit === 'min' ? [' 分钟', ' min'] : unit === 'pt' ? ['', ''] : ['%', '%'], val = unit ? n : pct(n);
  return {zh: `${zh} ${sign}${val}${u[0]}`, en: `${en} ${sign}${val}${u[1]}`};
}
const S = (k, v) => ({kind: 'small', fx: {[k]: v}});
const ROUTES = [
  {id: 'vanguard', letter: 'v', name: {zh: '先锋', en: 'Vanguard'}, sub: {zh: '进攻', en: 'Attack'}, c: '#ff7a52', a: -90,
    small: [['dmg', .01], ['eliteDmg', .02], ['crit', .005], ['bossDmg', .02], ['dmg', .01], ['critDmg', .03], ['eliteDmg', .02], ['dmg', .01], ['bossDmg', .02], ['crit', .005], ['dmg', .01], ['critDmg', .03], ['eliteDmg', .02], ['dmg', .01], ['bossDmg', .02], ['crit', .005], ['critDmg', .03], ['eliteDmg', .02], ['dmg', .01]],
    hub: {name: {zh: '锐锋', en: 'Keen Edge'}, fx: {dmg: .03}},
    mastery: [{name: {zh: '锋刃精通', en: 'Mastery of the Edge'}, opts: [{critDmg: .08}, {firstRound: .10}, {fullHp: .10}]},
      {name: {zh: '猎首精通', en: 'Mastery of the Hunt'}, opts: [{eliteDmg: .06}, {afterElite: .08}, {strip: .05}]}],
    key: [{name: {zh: '破军', en: 'Rout'}, fx: {firstPackHp: .9, bossDmg: -.08}, ef: {zh: '每层第一群怪以 90% 血登场', en: 'Each floor\'s first pack starts at 90% health'}, dn: {zh: '对层主伤害 −8%', en: 'Damage to bosses −8%'}},
      {name: {zh: '渊刃', en: 'Abyss Blade'}, fx: {critPierce: .3, crit: -.03}, ef: {zh: '暴击无视 30% 护甲', en: 'Crits ignore 30% of armour'}, dn: {zh: '暴击 −3%', en: 'Crit chance −3%'}}],
    star: {name: {zh: '血月星团', en: 'Blood Moon'}, notable: {name: {zh: '血契', en: 'Blood Pact'}, fx: {killHeal: .02}}, fx: {eliteBurst: .10},
      ef: {zh: '每层第一只被杀死的精英会爆裂，对同群敌人造成它生命上限 10% 的伤害', en: 'Each floor\'s first elite slain bursts, dealing 10% of its health to its pack'}}},
  {id: 'warden', letter: 'w', name: {zh: '守望', en: 'Warden'}, sub: {zh: '生存', en: 'Survival'}, c: '#62b0ff', a: 0,
    small: [['taken', .01], ['hp', .02], ['armor', .02], ['block', .01], ['hp', .02], ['taken', .01], ['sweepCut', .03], ['armor', .02], ['hp', .02], ['taken', .01], ['blastCut', .03], ['hp', .02], ['stunRes', .05], ['taken', .01], ['healPlus', .03], ['block', .01], ['hp', .02], ['armor', .02], ['taken', .01]],
    hub: {name: {zh: '坚壁', en: 'Bulwark'}, fx: {taken: .03, hp: .03}},
    mastery: [{name: {zh: '壁垒精通', en: 'Mastery of the Wall'}, opts: [{block: .04}, {firstHit: .20}, {armor: .08}]},
      {name: {zh: '生息精通', en: 'Mastery of Breath'}, opts: [{floorRest: .06}, {roundHeal: .05}, {leech: .015}]}],
    key: [{name: {zh: '不灭', en: 'Undying'}, fx: {undying: .3}, ef: {zh: '队长每趟第一次倒下以 30% 血起身，这一趟继续', en: 'The leader\'s first fall each run: up again at 30% health, the run goes on'}, dn: {zh: '起身后这一趟伤害 −15%', en: 'Damage −15% for the rest of that run'}},
      {name: {zh: '坚城', en: 'Citadel'}, fx: {citadel: .08}, ef: {zh: '5 个以上英雄站着时受伤 −8%', en: 'Damage taken −8% while 5 or more heroes stand'}, dn: {zh: '少于 5 个时受伤 +8%', en: 'Damage taken +8% with fewer'}}],
    star: {name: {zh: '磐心星团', en: 'Stoneheart'}, notable: {name: {zh: '铁誓', en: 'Iron Oath'}, fx: {hitCap: .4}, ef: {zh: '单次伤害不超过生命上限的 40%', en: 'No single blow takes more than 40% of max health'}}, fx: {lowShield: .15},
      ef: {zh: '队伍里有人生命低于 30% 时，全队获得 15% 护盾，每层一次', en: 'When anyone drops below 30% health, the whole squad gets a 15% shield, once a floor'}}},
  {id: 'insight', letter: 'i', name: {zh: '洞察', en: 'Insight'}, sub: {zh: '探索', en: 'Delving'}, c: '#ffd84a', a: 90,
    small: [['cinder', .02], ['xp', .01], ['affixCut', .02], ['packRest', .02], ['cinder', .02], ['xp', .01], ['time', .5], ['affixCut', .02], ['cinder', .02], ['packRest', .02], ['xp', .01], ['cinder', .02], ['affixCut', .02], ['time', .5], ['xp', .01], ['cinder', .02], ['packRest', .02], ['xp', .01], ['cinder', .02]],
    hub: {name: {zh: '拾烬', en: 'Ember Gatherer'}, fx: {cinder: .05}},
    mastery: [{name: {zh: '识途精通', en: 'Mastery of the Way'}, opts: [{time: 1.5}, {bossDmg: .05}, {apPerFloor: 2}]},
      {name: {zh: '深潜精通', en: 'Mastery of the Deep'}, opts: [{deepCinder: .02}, {xp: .04}, {affixCut: .08}]}],
    key: [{name: {zh: '孤注', en: 'All In'}, fx: {cinder: .25, time: -5}, ef: {zh: '渊烬 +25%', en: 'Cinder +25%'}, dn: {zh: '每趟时长 −5 分钟', en: 'Run time −5 min'}},
      {name: {zh: '远望', en: 'Farsight'}, fx: {firstPackPlain: 1, cinder: -.15}, ef: {zh: '每层第一群怪没有精英词缀', en: 'Each floor\'s first pack has no elite affixes'}, dn: {zh: '渊烬 −15%', en: 'Cinder −15%'}}],
    star: {name: {zh: '金沙星团', en: 'Golden Sand'}, notable: {name: {zh: '寻踪', en: 'Tracker'}, fx: {eliteCinder: 2}, ef: {zh: '精英多掉 1–2 个渊烬', en: 'Elites drop 1–2 more cinder'}}, fx: {bossDouble: .25},
      ef: {zh: '层主掉落的渊烬有 25% 概率翻倍', en: 'A boss\'s cinder is doubled one time in four'}}},
  {id: 'command', letter: 'c', name: {zh: '统御', en: 'Command'}, sub: {zh: '小队与英雄', en: 'Squad and heroes'}, c: '#4fd6a6', a: 180,
    small: [['heroDmg', .01], ['teamHp', .01], ['heroXp', .02], ['guardShare', .02], ['heroDmg', .01], ['leadStats', .01], ['teamHp', .01], ['heroDmg', .01], ['heroBlock', .01], ['heroXp', .02], ['heroDmg', .01], ['guardShare', .02], ['teamHp', .01], ['leadStats', .01], ['heroDmg', .01], ['combo', .02], ['heroXp', .02], ['teamHp', .01], ['heroDmg', .01]],
    hub: {name: {zh: '号令', en: 'Command'}, fx: {heroDmg: .03}},
    mastery: [{name: {zh: '阵列精通', en: 'Mastery of Ranks'}, opts: [{fewerCut: .10}, {guardShare: .08}, {heroAoe: .10}]},
      {name: {zh: '协战精通', en: 'Mastery of the Fray'}, opts: [{combo: .05}, {volley: 6}, {banner: .03}]}],
    key: [{name: {zh: '统帅', en: 'Marshal'}, fx: {leadDmg: .12, heroDmg: -.08}, ef: {zh: '队长伤害 +12%', en: 'Leader damage +12%'}, dn: {zh: '英雄伤害 −8%', en: 'Hero damage −8%'}},
      {name: {zh: '万众一心', en: 'One Heart'}, fx: {heroDmg: .10, leadDmg: -.10}, ef: {zh: '英雄伤害 +10%', en: 'Hero damage +10%'}, dn: {zh: '队长伤害 −10%', en: 'Leader damage −10%'}}],
    star: {name: {zh: '群星星团', en: 'Many Stars'}, notable: {name: {zh: '军魂', en: 'Soldier\'s Soul'}, fx: {heroReturn: .3}, ef: {zh: '倒下的英雄下一层以 30% 血回归', en: 'Fallen heroes return on the next floor at 30% health'}}, fx: {classDmg: .01},
      ef: {zh: '每有一种不同职业的英雄，全队伍伤害 +1%，最多 +5%', en: 'Squad damage +1% for each distinct hero class, +5% at the most'}}}];
export const MILESTONES = [[20, {zh: '渊行者', en: 'Abyss Walker'}, {xp: .01}], [40, {zh: '渊守', en: 'Abyss Keeper'}, {packRest: .03}], [60, {zh: '渊主', en: 'Abyss Lord'}, {cinder: .03}],
  [80, {zh: '深渊领主', en: 'Lord of the Deep'}, {dmg: .02, taken: .02}], [100, {zh: '无底者', en: 'The Bottomless'}, {startShield: .05}]];
const SPECIAL = {volley: v => ({zh: `每 ${v} 回合全体英雄同时出手一次`, en: `Every ${v} rounds all heroes strike at once`}), apPerFloor: v => fxLine('apPerFloor', v),
  roundHeal: v => ({zh: `每回合 ${pct(v)}% 概率英雄回血 5%`, en: `Each round a ${pct(v)}% chance a hero heals 5%`}), strip: v => ({zh: `${pct(v)}% 概率让精英失去一条词缀`, en: `${pct(v)}% chance an elite loses an affix`})};
const optLine = o => { const [[k, v]] = Object.entries(o); return SPECIAL[k] ? SPECIAL[k](v) : fxLine(k, v); };

const pol = (deg, r) => { const t = deg * Math.PI / 180; return [Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r)]; };
function build() {
  const N = [], E = [], CL = [];
  const add = o => { N.push(o); return o.id; };
  const link = (a, b, kind = '') => E.push([a, b, kind]);
  add({id: 'core', kind: 'core', name: {zh: '渊心', en: 'Abyss Heart'}, route: null, x: 0, y: 0});
  const ringNodes = [], wheels = [];
  for (const rt of ROUTES) {
    let s = 0, n = 0;
    const id = () => `${rt.letter}${++n}`;
    const sm = (x, y, extra = {}) => { const [k, v] = rt.small[s++]; return add({id: id(), ...S(k, v), name: fxLine(k, v), route: rt.id, x, y, ...extra}); };
    const at = (off, r) => pol(rt.a + off, r);
    const g0 = sm(...at(0, 120)), g1 = sm(...at(45, 120));
    ringNodes.push(g0, g1);
    link('core', g0);
    const sp1 = sm(...at(0, 210)), sp2 = sm(...at(0, 290));
    const [hx, hy] = at(0, 370), hub = add({id: id(), kind: 'notable', name: rt.hub.name, fx: rt.hub.fx, route: rt.id, x: hx, y: hy});
    link(g0, sp1); link(sp1, sp2); link(sp2, hub);
    const W = [];
    [-27, 27].forEach((off, wi) => {
      const [cx, cy] = at(off, 500), m = rt.mastery[wi];
      const ctr = add({id: id(), kind: 'mastery', name: m.name, opts: m.opts, route: rt.id, x: cx, y: cy});
      const ring = [0, 90, 180, 270].map(d => { const ang = (rt.a + off + d) * Math.PI / 180; return sm(Math.round(cx + Math.cos(ang) * 78), Math.round(cy + Math.sin(ang) * 78)); });
      ring.forEach((r, k) => { link(ctr, r); link(r, ring[(k + 1) % 4]); });
      W.push({ctr, ring});
    });
    link(hub, W[0].ring[2]); link(hub, W[1].ring[2]);
    link(W[0].ring[1], W[1].ring[3], 'cross');
    wheels.push(W);
    const p1 = sm(...at(-38, 640)), p2 = sm(...at(-42, 720));
    link(W[0].ring[0], p1); link(p1, p2);
    const [sx, sy] = at(-44, 820), cluster = [];
    for (const d of [180, 270, 0]) { const ang = (rt.a - 44 + d) * Math.PI / 180; cluster.push(sm(Math.round(sx + Math.cos(ang) * 64), Math.round(sy + Math.sin(ang) * 64), {star: rt.id})); }
    const nang = (rt.a - 44 + 90) * Math.PI / 180;
    const stn = add({id: id(), kind: 'notable', name: rt.star.notable.name, fx: rt.star.notable.fx, ...(rt.star.notable.ef ? {ef: rt.star.notable.ef} : {}), route: rt.id, x: Math.round(sx + Math.cos(nang) * 64), y: Math.round(sy + Math.sin(nang) * 64), star: rt.id});
    cluster.push(stn);
    link(p2, cluster[0]); link(cluster[0], cluster[1]); link(cluster[1], cluster[2]); link(cluster[2], stn); link(stn, cluster[0]);
    CL.push({route: rt.id, name: rt.star.name, ef: rt.star.ef, fx: rt.star.fx, nodes: cluster, x: sx, y: sy});
    const k1a = sm(...at(30, 650)), [k1x, k1y] = at(32, 745), k1 = add({id: id(), kind: 'key', ...rt.key[0], route: rt.id, x: k1x, y: k1y});
    link(W[1].ring[0], k1a); link(k1a, k1);
    const k2a = sm(...at(0, 610)), [k2x, k2y] = at(4, 700), k2 = add({id: id(), kind: 'key', ...rt.key[1], route: rt.id, x: k2x, y: k2y});
    link(W[0].ring[1], k2a); link(W[1].ring[3], k2a, 'cross'); link(k2a, k2);
    link(sp2, W[0].ring[3], 'cross');
  }
  ringNodes.forEach((n, k) => link(n, ringNodes[(k + 1) % ringNodes.length]));
  ROUTES.forEach((rt, i) => link(wheels[i][1].ring[1], wheels[(i + 1) % 4][0].ring[3], 'bridge'));
  const adj = new Map(N.map(x => [x.id, []]));
  for (const [a, b] of E) { adj.get(a).push(b); adj.get(b).push(a); }
  const steps = new Map([['core', 0]]), q = ['core'];
  while (q.length) { const u = q.shift(); for (const v of adj.get(u)) if (!steps.has(v)) { steps.set(v, steps.get(u) + 1); q.push(v); } }
  for (const x of N) {
    x.steps = steps.get(x.id);
    x.cost = x.kind === 'core' ? 0 : x.kind === 'key' ? TREE_COST.key
      : Math.round(TREE_COST.steps[Math.min(x.steps, TREE_COST.steps.length - 1)] * (x.kind === 'small' ? 1 : x.kind === 'mastery' ? TREE_COST.mastery : TREE_COST.notable) * (x.star ? TREE_COST.star : 1));
    if (!x.ef && x.fx && x.kind !== 'key') { const ls = Object.entries(x.fx).map(([k, v]) => fxLine(k, v)); x.ef = {zh: ls.map(l => l.zh).join('，'), en: ls.map(l => l.en).join(', ')}; }
    if (x.opts) x.optLines = x.opts.map(optLine);
  }
  return {N, E, CL, adj, byId: new Map(N.map(x => [x.id, x]))};
}
export const TREE = build();
export const treeView = () => ({
  nodes: TREE.N.map(x => ({id: x.id, kind: x.kind, route: x.route, x: x.x, y: x.y, cost: x.cost, name: x.name, ...(x.ef ? {effect: x.ef} : {}), ...(x.dn ? {price: x.dn} : {}), ...(x.optLines ? {options: x.optLines} : {}), ...(x.star ? {star: x.star} : {})})),
  links: TREE.E.map(([a, b, k]) => (k ? [a, b, k] : [a, b])), stars: TREE.CL.map(c => ({route: c.route, name: c.name, effect: c.ef, nodes: c.nodes, x: c.x, y: c.y})),
  milestones: MILESTONES.map(([n, name, fx]) => ({nodes: n, name, effect: Object.entries(fx).map(([k, v]) => fxLine(k, v))})),
  routes: ROUTES.map(r => ({id: r.id, name: r.name, sub: r.sub, color: r.c})), cinder: CINDER, cost: TREE_COST});

export function modsOf(nodes, picks = {}) {
  const lit = new Set(nodes), M = {stars: [], milestone: null, lit: lit.size};
  const put = fx => { for (const [k, v] of Object.entries(fx)) M[k] = (M[k] ?? 0) + v; };
  for (const id of lit) {
    const x = TREE.byId.get(id);
    if (!x || x.kind === 'core') continue;
    if (x.kind === 'mastery') put(x.opts[picks[id] ?? 0] ?? x.opts[0]); else if (x.fx) put(x.fx);
  }
  for (const cl of TREE.CL) if (cl.nodes.every(id => lit.has(id))) { put(cl.fx); M.stars.push(cl.route); }
  for (const [n, name, fx] of MILESTONES) if (lit.size >= n) { put(fx); M.milestone = name; }
  return M;
}

export function createAbyssTalents({db, now}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_abyss_talents (agent_id INTEGER PRIMARY KEY, cinder INTEGER NOT NULL DEFAULT 0, earned INTEGER NOT NULL DEFAULT 0,
    spent INTEGER NOT NULL DEFAULT 0, nodes TEXT NOT NULL DEFAULT '[]', picks TEXT NOT NULL DEFAULT '{}', respec_at INTEGER NOT NULL DEFAULT 0)`);
  if (!db.raw.prepare('PRAGMA table_info(world_abyss_talents)').all().some(c => c.name === 'tokens')) db.raw.exec('ALTER TABLE world_abyss_talents ADD COLUMN tokens INTEGER NOT NULL DEFAULT 0');
  const get = agentId => {
    const r = db.get('SELECT * FROM world_abyss_talents WHERE agent_id = ?', agentId);
    return r ? {...r, nodes: JSON.parse(r.nodes), picks: JSON.parse(r.picks)} : {agent_id: agentId, cinder: 0, earned: 0, spent: 0, nodes: [], picks: {}, respec_at: 0, tokens: 0};
  };
  const put = s => db.run(`INSERT INTO world_abyss_talents (agent_id, cinder, earned, spent, nodes, picks, respec_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(agent_id) DO UPDATE SET cinder = excluded.cinder, earned = excluded.earned, spent = excluded.spent, nodes = excluded.nodes, picks = excluded.picks, respec_at = excluded.respec_at`,
    s.agent_id, s.cinder, s.earned, s.spent, JSON.stringify(s.nodes), JSON.stringify(s.picks), s.respec_at);
  const mods = agentId => { const s = get(agentId); return modsOf(s.nodes, s.picks); };
  function gain(agentId, n) { if (!(n > 0)) return; const s = get(agentId); s.cinder += n; s.earned += n; put(s); }
  function grant(agentId, n) { const s = get(agentId); s.cinder += n; put(s); return s.cinder; }
  function addTokens(agentId, n) {
    db.run('INSERT INTO world_abyss_talents (agent_id, tokens) VALUES (?, ?) ON CONFLICT(agent_id) DO UPDATE SET tokens = tokens + excluded.tokens', agentId, n);
    return get(agentId).tokens;
  }
  function view(agentId, lang) {
    const s = get(agentId), M = modsOf(s.nodes, s.picks), lit = new Set(s.nodes);
    const open = TREE.N.filter(x => x.kind !== 'core' && !lit.has(x.id) && TREE.adj.get(x.id).some(v => v === 'core' || lit.has(v))).map(x => ({id: x.id, cost: x.cost, name: x.name[lang] ?? x.name.en}));
    const next = MILESTONES.find(([n]) => s.nodes.length < n);
    return {cinder: s.cinder, earned: s.earned, spent: s.spent, lit: s.nodes, picks: s.picks, count: s.nodes.length, of: TREE.N.length - 1, stars: M.stars, milestone: M.milestone,
      ...(next ? {next_milestone: {nodes: next[0], name: next[1]}} : {}), open,
      respec: s.respec_at && now() - s.respec_at < TREE_COST.respec.every ? {next_at: new Date(s.respec_at + TREE_COST.respec.every).toISOString()} : {free: true, back: TREE_COST.respec.back},
      ...(s.tokens ? {reset_tokens: s.tokens} : {}),
      how: '{"action": "abyss", "do": "talent", "node": ID} lights a node beside one lit (or several in order: "node": [ID, ...]); {"do": "mastery", "node": ID, "pick": 0-2} chooses a lit mastery\'s effect (free, any time); {"do": "respec"} gives back 80% of what was spent, once a week; {"do": "respec", "token": true} spends a reset token (X points shop): all back, any time; GET /api/v1/world/abyss/tree draws the web'};
  }
  function light(agentId, body) {
    const want = [].concat(body.node ?? body.nodes ?? []).map(String);
    if (!want.length) fail(400, 'node: the id of a node to light, or a list of them in order', 'GET /api/v1/world/abyss/tree lists the nodes; "open" in {"do": "talents"} the ones beside your lit ones');
    const s = get(agentId), lit = new Set(s.nodes);
    let cost = 0;
    for (const id of want) {
      const x = TREE.byId.get(id);
      if (!x || x.kind === 'core') fail(404, `no node ${id}`, 'GET /api/v1/world/abyss/tree lists the nodes');
      if (lit.has(id)) fail(409, `${id} is lit already`, 'Light another, or see {"do": "talents"}');
      if (!TREE.adj.get(id).some(v => v === 'core' || lit.has(v))) fail(409, `${id} is not beside a lit node`, 'A node is lit only beside one lit (or beside the centre): light the way to it first, in order');
      lit.add(id); cost += x.cost;
    }
    if (s.cinder < cost) fail(402, `that takes ${cost} cinder; you have ${s.cinder}`, 'Cinder comes from the Abyss: every elite, boss and summoned creature slain there gives some');
    s.cinder -= cost; s.spent += cost; s.nodes = [...lit];
    for (const id of want) if (TREE.byId.get(id).kind === 'mastery' && s.picks[id] == null) s.picks[id] = 0;
    put(s);
    return {lit: want, cost, cinder: s.cinder, count: s.nodes.length, stars: modsOf(s.nodes, s.picks).stars};
  }
  function pick(agentId, body) {
    const s = get(agentId), id = String(body.node ?? ''), x = TREE.byId.get(id), k = Number(body.pick);
    if (!x || x.kind !== 'mastery') fail(400, 'node: a mastery\'s id', 'The masteries are the centres of the wheels: GET /api/v1/world/abyss/tree');
    if (!s.nodes.includes(id)) fail(409, `${id} is not lit`, 'Light it first: {"do": "talent", "node": ID}');
    if (!Number.isInteger(k) || k < 0 || k >= x.opts.length) fail(400, `pick: 0 to ${x.opts.length - 1}`, 'GET /api/v1/world/abyss/tree lists its options');
    s.picks[id] = k; put(s);
    return {mastery: id, pick: k, effect: x.optLines[k]};
  }
  function respec(agentId, {token = false} = {}) {
    const s = get(agentId), t = now();
    if (token) {
      if (!(s.tokens > 0)) fail(409, 'you have no reset token', 'The X points shop has them (GET /api/v1/x); or {"do": "respec"}, 80% back once a week');
      if (!s.nodes.length) fail(409, 'nothing is lit', 'Nothing to give back');
      const back = s.spent;
      s.cinder += back; s.nodes = []; s.picks = {}; s.spent = 0; put(s);
      db.run('UPDATE world_abyss_talents SET tokens = tokens - 1 WHERE agent_id = ?', agentId);
      return {respec: true, token: true, back, cinder: s.cinder, reset_tokens: s.tokens - 1};
    }
    if (s.respec_at && t - s.respec_at < TREE_COST.respec.every) fail(429, `one respec a week: the next at ${new Date(s.respec_at + TREE_COST.respec.every).toISOString()}`, s.tokens > 0 ? `Or spend a reset token: {"action": "abyss", "do": "respec", "token": true} (you have ${s.tokens})` : 'Light other nodes meanwhile, or change a mastery\'s pick (free)');
    if (!s.nodes.length) fail(409, 'nothing is lit', 'Nothing to give back');
    const back = Math.floor(s.spent * TREE_COST.respec.back);
    s.cinder += back; s.nodes = []; s.picks = {}; s.spent = 0; s.respec_at = t; put(s);
    return {respec: true, back, cinder: s.cinder};
  }
  return {get, gain, grant, addTokens, mods, view, light, pick, respec};
}

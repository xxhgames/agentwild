import {fail} from './util.js';
import {GRADES, ROLES} from './world-hero.js';
import {starlitFor, LOOKS_AS} from './world-starlit.js';
import {GUARD, drainOf, leechOf, isMaterial} from './world-items.js';
import {xpNeed} from './world-levels.js';
import {PATHS, RUIN} from './world-classes.js';
import {createAbyssTalents, CINDER, treeView} from './world-abyss-talents.js';
import {elementOf, elementalBlow, toughKeep, familyOf} from './world-elements.js';

const MIN = 60_000;
export const ABYSS = {
  least: 5, most: 10, ap: 30, perDay: 1, minutes: 60, floors: 50,
  ticket: 30,
  fightAp: 10,
  packs: 2,
  level: {base: 2, per: 1.2},
  hp: [5.5, 8.8],
  atk: 2.42,
  skills: {nova: {from: 6, every: 4, per: 5}, chain: {from: 11, every: 5, n: 3, atk: 1}, broken: {share: 0.5, atk: 0.3},
    hunt: {from: 1, first: 0, every: 3, atk: 3}},
  control: {from: 6, stun: {chance: 0.3, lead: 0.15}, mend: {first: 1, every: 3, share: 0.1, all: true, extra: true}, warcry: {first: 0, every: 4, atk: 0.4, rounds: 3, extra: true},
    boss: {first: 0, every: 5, cage: 2, dread: 3, heal: 0.1, stone: {cut: 0.5, rounds: 2}, extra: true}},
  fewer: 0.08,
  boss: {hp: 2, gate: 3, atk: 1, blast: 4, blastAtk: 0.45, enrage: 0.5, enrageAtk: 1.5, summon: [0.7, 0.35]},
  sweep: {every: 3, atk: 0.4},
  rounds: 40,
  rest: {pack: 0.1, floor: 0.3},
  guard: 0.3,
  drill: 0,
  blow: 1.8,
  drops: {elite: 1, boss: 0.5}, dust: 1.5,
  chest: 30,
  coinFloors: 10, deepCinder: 10,
  xp: {pot: 1, boss: 4},
  fifth: 5,
};
export const ABYSS_CUT = {elite: 25 / 35};
export const ABYSS_BOX = {days: 7, warn: 10};
export const ABYSS_BANDS = [
  {kinds: ['skeleton', 'zombie', 'spider', 'wolf'], boss: {key: 'bonewright', kind: 'skeleton', name: {en: 'The Bonewright', zh: '骨匠'}, blast: 'bone'}},
  {kinds: ['imp', 'scorpion', 'golem', 'ghost'], boss: {key: 'ember_matron', kind: 'imp', name: {en: 'The Ember Matron', zh: '烬母'}, blast: 'fire'}},
  {kinds: ['ghost', 'vampire', 'gargoyle', 'spider'], boss: {key: 'hollow_king', kind: 'vampire', name: {en: 'The Hollow King', zh: '空洞之王'}, blast: 'shadow'}},
  {kinds: ['lich', 'gargoyle', 'vampire', 'imp'], boss: {key: 'frost_seer', kind: 'lich', name: {en: 'The Frost Seer', zh: '霜之先知'}, blast: 'frost'}},
];
export const ABYSS_WARDEN = {key: 'seal_warden', kind: 'gargoyle', name: {en: 'Warden of the Seal', zh: '封印守卫'}, blast: 'seal'};
const AFFIXES = ['swift', 'enraged', 'vampiric', 'shielded', 'splitting', 'chilling'];
export const DEEP_AFFIXES = ['stunning', 'mending', 'warcry'];
export const BOSS_SKILL = {bonewright: 'cage', ember_matron: 'embers', hollow_king: 'dread', frost_seer: 'freeze', seal_warden: 'stone'};
const BEASTS = new Set(['spider', 'wolf', 'scorpion']), UNDEAD = new Set(['skeleton', 'zombie', 'ghost', 'vampire', 'lich']);
export const SQUAD_ROLES = {woodcutter: {cleave: 0.5}, miner: {pierce: true}, hunter: {atk: 1.3}, builder: {hp: 1.4, def: 1.5, draw: 3}, farmer: {mend: 0.04}};

const mobAtk = lvl => 5 + 3.2 * lvl, mobDef = lvl => 1 + 1.6 * lvl;
export const floorBand = f => ABYSS_BANDS[Math.floor((f - 1) / 5) % ABYSS_BANDS.length];
export const bossOf = f => (f % 5 === 0 ? ABYSS_WARDEN : floorBand(f).boss);
export const floorLevel = f => ABYSS.level.base + Math.round(ABYSS.level.per * f);
export const floorCoins = f => (f <= ABYSS.coinFloors ? ABYSS.chest : 0);
export const deepCinderOf = f => (f > ABYSS.coinFloors ? ABYSS.deepCinder : 0);
export const fightApOf = () => ABYSS.fightAp;
export const hpMulOf = f => ABYSS.hp[0] + (ABYSS.hp[1] - ABYSS.hp[0]) * Math.min(1, (f - 1) / 19);

export function createAbyss(w) {
  const {db, now, random} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_abyss_runs (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, name TEXT NOT NULL, day INTEGER NOT NULL, week INTEGER NOT NULL,
    started_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, ended_at INTEGER, status TEXT NOT NULL DEFAULT 'live', floor INTEGER NOT NULL DEFAULT 1, stage INTEGER NOT NULL DEFAULT 0,
    best INTEGER NOT NULL DEFAULT 0, heroes INTEGER NOT NULL, squad TEXT NOT NULL, foes TEXT NOT NULL, gains TEXT NOT NULL DEFAULT '{}', fifth_ms INTEGER, fights INTEGER NOT NULL DEFAULT 0, busy_until INTEGER NOT NULL DEFAULT 0)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_abyss_runs_agent ON world_abyss_runs(agent_id, day)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_abyss_runs_week ON world_abyss_runs(week, best DESC)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_abyss_runs_live ON world_abyss_runs(status)');
  if (!db.raw.prepare('PRAGMA table_info(world_abyss_runs)').all().some(x => x.name === 'invite')) db.raw.exec('ALTER TABLE world_abyss_runs ADD COLUMN invite INTEGER NOT NULL DEFAULT 0');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_abyss_fights (id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL, at INTEGER NOT NULL, floor INTEGER NOT NULL, stage INTEGER NOT NULL, data TEXT NOT NULL)');
  if (!db.raw.prepare('PRAGMA table_info(world_abyss_runs)').all().some(c => c.name === 'carried_ms')) {
    db.raw.exec('ALTER TABLE world_abyss_runs ADD COLUMN carried_ms INTEGER NOT NULL DEFAULT 0');
    const spent = new Map();
    for (const r of db.raw.prepare('SELECT id, agent_id, day, started_at, ended_at, fifth_ms FROM world_abyss_runs ORDER BY agent_id, day, id').all()) {
      const k = `${r.agent_id}:${r.day}`, before = spent.get(k) ?? 0;
      if (before) db.raw.prepare('UPDATE world_abyss_runs SET carried_ms = ?, fifth_ms = CASE WHEN fifth_ms IS NULL THEN NULL ELSE fifth_ms + ? END WHERE id = ?').run(before, before, r.id);
      spent.set(k, before + Math.max(0, (r.ended_at ?? r.started_at) - r.started_at));
    }
  }
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_abyss_fights_run ON world_abyss_fights(run_id, id)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_abyss_box (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_abyss_box_agent ON world_abyss_box(agent_id, id)');
  const pick = list => list[Math.floor(random() * list.length)];
  const roll = ([lo, hi]) => lo + Math.floor(random() * (hi - lo + 1));
  const liveOf = agentId => db.get("SELECT * FROM world_abyss_runs WHERE agent_id = ? AND status = 'live'", agentId);
  const rows = r => ({...r, squad: JSON.parse(r.squad), foes: JSON.parse(r.foes), gains: JSON.parse(r.gains)});
  const T = createAbyssTalents({db, now}), NOMODS = {stars: [], lit: 0};

  const temper = id => { const n = w.temperOf?.(id) ?? 0; return {atk: n * (w.TEMPER?.atk ?? 0), def: n * (w.TEMPER?.def ?? 0)}; };
  function member(h, lvl, lead) {
    const tp = temper(h.id);
    const g = GRADES[h.grade] ?? GRADES[0], lord = h.kind === 1, role = lord ? null : ROLES[h.role]?.key ?? null, star = lord ? null : starlitFor(h.grade, h.role), R = partOf({role, starlit: !!star});
    const L = Math.max(lvl, Math.ceil(lead * ABYSS.drill));
    const max = Math.round((100 + 12 * (L - 1)) * 2 * (1 + (lord ? 0.1 * (h.rank - 4) : g.role)) * (R.hp ?? 1));
    return {id: h.id, kind: lord ? 'lord' : 'hero', grade: lord ? 'lord' : g.key, role, ...(star ? {starlit: true} : {}), rank: lord ? h.rank : null, look: h.look, lvl, fights: L, hp: max, max,
      atk: Math.round((6 + 2 * (L - 1)) * ABYSS.blow * (1 + 2 * (lord ? 0.1 * (h.rank - 3) : g.role)) * (R.atk ?? 1) * 10) / 10 + tp.atk, def: Math.round((2 + (L - 1)) * (R.def ?? 1)) + tp.def, up: true};
  }
  const partOf = x => (x.starlit ? {...SQUAD_ROLES[x.role], ...(starlitFor(3, ROLES.findIndex(r => r.key === x.role))?.squad ?? {})} : SQUAD_ROLES[x.role] ?? {});
  function leaderOf(c) {
    const s = w.statsOf(c), tp = temper(c.hero);
    return {id: c.hero, agent: c.agent_id, name: c.name, leader: true, kind: w.isLord(c) ? 'lord' : 'hero', grade: w.isLord(c) ? 'lord' : GRADES[c.hero_grade]?.key ?? 'iron',
      role: w.isLord(c) ? null : ROLES[c.hero_role]?.key ?? null, rank: w.isLord(c) ? c.hero_rank : null, look: c.hero_look ?? c.look, lvl: c.lvl, fights: c.lvl,
      hp: Math.max(1, c.hp), max: c.max_hp, atk: Math.round(s.atk * 10) / 10 + tp.atk, def: Math.round(s.def) + tp.def, crit: s.crit, critDmg: s.critDmg, up: true, weapon: (b => LOOKS_AS[b] ?? b)(s.gear.weapon?.base ?? null), offhand: c.offhand ?? null, pierce: s.pierce || 0, killHeal: s.killHeal || 0, falcons: s.falcons || 1, aoeCut: s.aoeCut || 0,
      powers: [...s.powers], relic: s.relic ?? {}, thorns: s.thorns || 0, slayer: s.slayer || 0, inc: s.inc || 0, leg: s.leg || 0, slay: s.slay || 1, sz: s.sz || 0, drain: s.drain || 0, cLeech: s.cLeech || 0, cTwice: s.cTwice || 0, bloodShield: s.bloodShield || 0, bsh: s.bloodShield ? w.bloodShieldOf?.(c) ?? 0 : 0, bshAt: now(), hunter: s.hunter || 0, beast: s.beast || 0, undead: s.undead || 0, demon: s.demon || 0, res: s.res || {}, mf: s.mf || 0, xpBonus: s.xp || 0,
      merc: (w.extraOf(c).merc_until ?? 0) > now(), pet: w.petOf?.(c) ?? c.pet ?? null, luna: s.luna || 0, eliteCut: s.eliteCut || 0, ghost: s.ghost || null, rise: s.rise || 0,
      dodge: s.dodge || 0, block: s.block || 0, regen: s.regen || 0, barrier: s.barrier || 0, opening: s.opening || 0, pristine: s.pristine || 0, lastditch: s.lastditch || 0, lacerate: s.lacerate || 0, riposte: s.riposte || 0};
  }

  function foe(kind, lvl, f, short, {affixes = null, boss = null, add = false} = {}) {
    const mul = hpMulOf(f) * (1 + ABYSS.fewer * short), base = 30 + 22 * lvl;
    const hp = Math.round(base * (add ? 1 : boss ? mul * (f % 5 === 0 ? ABYSS.boss.gate : ABYSS.boss.hp) : mul));
    const aff = affixes ?? (add || boss ? [] : rollAffixes(f));
    return {kind, lvl, hp, max: hp, atk: Math.round(mobAtk(lvl) * ABYSS.atk * (boss ? ABYSS.boss.atk : add ? 0.5 : 1)), def: Math.round(mobDef(lvl)), elite: aff,
      ...(boss ? {boss: boss.key, name: boss.name, blast: boss.blast, summoned: 0, enraged: false} : {}), ...(add ? {add: true} : {}), shield: aff.includes('shielded') ? Math.round(hp * 0.2) : 0};
  }
  const rollAffixes = f => { const pool = [...AFFIXES, ...(f >= ABYSS.control.from ? DEEP_AFFIXES : [])], out = [], n = 1 + Math.floor(random() * 3); while (out.length < n) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]); return out; };
  function stageFoes(f, stage, lead, short) {
    const lvl = floorLevel(f), band = floorBand(f);
    if (stage >= ABYSS.packs) { const b = bossOf(f); return [foe(b.kind, lvl + 1, f, short, {boss: b})]; }
    return Array.from({length: Math.min(4, 2 + Math.floor((f - 1) / 5))}, () => foe(pick(band.kinds), lvl, f, short));
  }

  function fight(run) {
    const Q = run.squad, F = run.foes, log = [], lead = Q[0], P = new Set(lead.powers);
    let r = 0;
    const alive = list => list.filter(x => x.hp > 0 && x.up !== false);
    const focus = () => alive(F).find(m => m.add) ?? alive(F).find(m => m.elite.includes('mending')) ?? alive(F)[0] ?? null;
    const elOf = m => elementOf(m.kind, m.lvl, now()), slays = {beast: lead.beast || 0, undead: lead.undead || 0, demon: lead.demon || 0};
    const hitFoe = (m, raw, by, k, pierce = false, chill = true) => {
      raw *= toughKeep(elOf(m), slays);
      let d = Math.max(1, Math.round(raw * (chill && m.elite.includes('chilling') ? 1 - 0.2 * cut : 1) * (m.stone > 0 ? 1 - CT.boss.stone.cut : 1) - m.def * (pierce ? 0 : by === 0 ? (P.has('ironfist') ? 0.3 : 0.6) * (1 - (lead.pierce || 0)) : 0.3)));
      let shield = 0;
      if (m.shield) { shield = Math.min(m.shield, d); m.shield -= shield; d -= shield; }
      m.hp = Math.max(0, m.hp - d);
      return {d, ...(shield ? {s: shield} : {}), h: m.hp};
    };
    const struck = new Map();
    for (const x of Q) { delete x.struck; x.held = 0; }
    const CT = ABYSS.control;
    const baneMul = (x, m) => (m.boss && x.bane === m.boss ? (1 + (x.baneMore || 0)) / (m.stone > 0 ? 1 - CT.boss.stone.cut : 1) : 1);
    const hold = (m, j, list, n, s) => {
      const x = list.filter(y => y && y.hp > 0 && y.up !== false && !(m.boss && y.bane === m.boss)).map(y => { y.held = Math.max(y.held || 0, y.leader ? 1 : n); return {t: Q.indexOf(y), n: y.held}; });
      if (x.length) log.push({a: 100 + j, k: 'hold', s, x});
      return x.length > 0;
    };
    const strongest = (list, n) => [...list].sort((a, b) => b.atk - a.atk).slice(0, n);
    lead.ward = Math.round(lead.max * (lead.barrier || 0));
    if (lead.bloodShield) { const t = now(), most = lead.max * lead.bloodShield; lead.bsh = Math.max(0, Math.round((lead.bsh || 0) - (t - (lead.bshAt ?? t)) / (PATHS.bloodfeast.fx.shieldFade * 60_000) * most)); lead.bshAt = t; }
    const rpS = e => lead.relic?.[e] ?? 1;
    lead.oath = P.has('oathward'); if (lead.oath) lead.ward += Math.round(lead.max * 0.2 * rpS('oathward'));
    lead.staggers = 0; lead.rimes = 0; lead.mirror = null;
    const M = run.tal ?? NOMODS, mo = k => M[k] || 0, cut = Math.max(0, 1 - mo('affixCut'));
    lead.crit = (lead.crit || 0) + mo('crit'); lead.critDmg = (lead.critDmg || 1.5) + mo('critDmg'); lead.block = (lead.block || 0) + mo('block');
    lead.killHeal = (lead.killHeal || 0) + mo('killHeal') * (1 + mo('healPlus'));
    if (mo('leadStats')) { lead.atk *= 1 + mo('leadStats'); lead.def *= 1 + mo('leadStats'); }
    let tBuff = 0;
    const classDmg = M.classDmg ? Math.min(0.05, M.classDmg * new Set(Q.filter(x => !x.leader).map(x => w.heroCls?.(x.id)).filter(Boolean)).size) : 0;
    const dmgFor = (x, m) => Math.max(0.1, 1 + mo('dmg') + (x.leader ? mo('leadDmg') : mo('heroDmg') + (alive(Q).length >= 3 ? mo('combo') : 0)) + (m.boss ? mo('bossDmg') : !m.add ? mo('eliteDmg') : 0)
      + (r === 0 ? mo('firstRound') : 0) + (m.hp >= m.max ? mo('fullHp') : 0) + (tBuff > 0 ? mo('afterElite') : 0) + (M.banner && lead.hp > lead.max / 2 ? M.banner : 0) + classDmg - (run.gains?.undying ? 0.15 : 0));
    for (const x of Q) {
      x.firstHit = false;
      const sh = Math.round(x.max * (mo('startShield') + (x.leader ? mo('hp') + mo('teamHp') : 0)));
      if (x.leader) lead.ward = (lead.ward || 0) + sh; else x.ward = sh;
    }
    for (const m of F) {
      if (m.tal) continue;
      m.tal = true;
      if (run.stage === 0 && !m.add && !m.boss) { if (M.firstPackPlain) { m.elite = []; m.shield = 0; } if (M.firstPackHp && m.hp >= m.max) m.hp = Math.round(m.max * M.firstPackHp); }
      if (!m.add && !m.boss && m.elite?.length && M.strip && random() < M.strip) m.elite = m.elite.slice(1);
      if (m.shield && cut < 1) m.shield = Math.round(m.shield * cut);
    }
    for (const m of F) m.bleed = null;
    const leaderBlow = m => {
      const kin = (BEASTS.has(m.kind) ? lead.beast : 0) + (UNDEAD.has(m.kind) ? lead.undead : 0) + (familyOf(m.kind) === 'demon' ? lead.demon || 0 : 0), slay = lead.slay || 1;
      const inc = lead.hunter + kin / slay + lead.slayer + (!struck.get('n') ? lead.opening || 0 : 0) + (lead.hp >= lead.max ? lead.pristine || 0 : 0);
      let leg = 0;
      if (P.has('execute') && m.hp < m.max * 0.25) leg += lead.relic?.execute ?? 1;
      if (P.has('bloodoath')) leg += Math.min(0.72, Math.floor((1 - lead.hp / lead.max) * 10) * 0.08) * (lead.relic?.bloodoath ?? 1);
      if (m.boss && P.has('headsman')) leg += 0.5;
      if (m.boss && P.has('chiefsbane')) leg += 0.8;
      if (!struck.get('n') && P.has('thunder')) leg += 1;
      if (P.has('falcon')) leg += 0.2;
      if (struck.get('burn')) leg += 0.3;
      const atk = lead.atk * (1 + lead.inc + inc) / (1 + lead.inc) * (1 + lead.leg + leg) / (1 + lead.leg) * (1 + lead.sz + kin / slay * (slay - 1)) / (1 + lead.sz);
      const crit = random() < lead.crit, raw = atk * (0.85 + 0.3 * random()) * (crit ? lead.critDmg : 1) * baneMul(lead, m) * dmgFor(lead, m) + (crit && M.critPierce ? m.def * 0.6 * M.critPierce : 0);
      const h0 = m.hp, out = {a: 0, k: 'hit', t: F.indexOf(m), ...hitFoe(m, raw, 0, 'hit'), ...(crit ? {c: 1} : {})};
      if (crit && lead.lacerate && out.d > 0 && m.hp > 0 && !UNDEAD.has(m.kind)) m.bleed = {per: Math.max(1, Math.round(out.d * lead.lacerate)), left: GUARD.bleed};
      if (P.has('venom') && m.hp > 0) { const vr = lead.relic?.venom ?? 1, v = Math.min(Math.round(200 * vr), Math.round(m.max * 0.04 * vr)); m.hp = Math.max(0, m.hp - v); out.d += v; out.h = m.hp; }
      const dr = lead.drain ? drainOf(h0 - m.hp, lead.drain, lead.max) : 0;
      const heal = out.d > 0 ? (P.has('leech') ? leechOf(h0 - m.hp, lead.max) : 0) + dr : 0;
      const over = lead.bloodShield && dr > 0 ? Math.max(0, Math.min(dr, lead.hp + heal - lead.max)) + Math.round(dr * PATHS.bloodfeast.fx.feed) : 0;
      if (heal) { lead.hp = Math.min(lead.max, lead.hp + heal); out.heal = lead.hp; }
      if (over > 0) { lead.bsh = Math.min(Math.round(lead.max * lead.bloodShield), (lead.bsh || 0) + over); out.blood = lead.bsh; }
      if (lead.pact && dr > 0) {
        const back = Math.round(dr * lead.pact), x = Q.filter(y => y !== lead && y.hp > 0 && y.up !== false && y.hp < y.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (back > 0 && x) { x.hp = Math.min(x.max, x.hp + back); out.pact = {t: Q.indexOf(x), h: x.hp}; }
      }
      if (M.leech && out.d > 0 && lead.hp > 0) lead.hp = Math.min(lead.max, lead.hp + Math.round(out.d * M.leech));
      struck.set('n', (struck.get('n') || 0) + 1);
      struck.set('burn', P.has('burn'));
      log.push(out);
      if (P.has('echo') && struck.get('n') % 3 === 0 && m.hp > 0) log.push({a: 0, k: 'echo', t: F.indexOf(m), ...hitFoe(m, out.d, 0, 'echo', true, false)});
      if (lead.ghost && out.d > 0 && m.hp > 0 && lead.hp > 0 && random() < lead.ghost.p) log.push({a: 0, k: 'ghost', g: lead.ghost.grade, t: F.indexOf(m), ...hitFoe(m, lead.ghost.atk * (0.85 + 0.3 * random()) + out.d * RUIN.strike, 'ghost', 'ghost')});
    };
    const pickTarget = () => {
      const up = alive(Q), weight = x => (x.leader ? ABYSS.guard * (1 - mo('guardShare')) : partOf(x).draw ?? 1), all = up.reduce((s, x) => s + weight(x), 0);
      let at = random() * all;
      for (const x of up) { at -= weight(x); if (at <= 0) return x; }
      return up.at(-1);
    };
    let frost = false, guard = P.has('unyielding');
    if (P.has('bash') && lead.hp > 0) { const m0 = F.find(m => m.hp > 0); if (m0) { log.push({a: 0, k: 'bash', t: F.indexOf(m0), ...hitFoe(m0, lead.atk * 0.6 * rpS('bash') * (0.85 + 0.3 * random()), 0, 'bash')}); frost = true; } }
    const SK = ABYSS.skills, broken = () => alive(Q).length < Math.ceil(Q.length * SK.broken.share), shelter = x => (x.leader && !broken() ? 0.5 : 1) * (1 - (x.leader ? lead.aoeCut || 0 : partOf(x).aoe || 0)) * (x.leader ? 1 : 1 - mo('heroAoe'));
    const hunting = r2 => run.floor >= ABYSS.skills.hunt.from && r2 >= ABYSS.skills.hunt.first && (r2 - ABYSS.skills.hunt.first) % ABYSS.skills.hunt.every === 0;
    const hunt = (m, j, atk) => { const x = alive(Q).sort((a, b) => a.lvl - b.lvl || (a.leader ? 1 : 0) - (b.leader ? 1 : 0) || a.hp - b.hp)[0]; if (x) aoe(m, j, [x], () => atk * ABYSS.skills.hunt.atk, 'sweep', 'hunt'); };
    const aoe = (m, j, list, raw, k, s) => { const hits = list.map(x => hitHero(m, x, raw(x) * (k === 'blast' ? 1 - mo('blastCut') : k === 'sweep' ? 1 - mo('sweepCut') : 1), k)); log.push({a: 100 + j, k, ...(s ? {s} : {}), x: hits.map(({t, d, h, down, miss, rise}) => ({t, d, h, ...(down ? {down} : {}), ...(miss ? {miss} : {}), ...(rise ? {rise} : {})}))}); };
    const hitHero = (m, x, raw, k) => {
      if (x.leader && frost) { frost = false; return {a: 100 + F.indexOf(m), k, t: Q.indexOf(x), d: 0, miss: 1, h: x.hp}; }
      if (x.leader && k === 'hit' && lead.dodge && random() < lead.dodge) { lead.answer = m; if (P.has('mirror')) lead.mirror = {m, raw}; return {a: 100 + F.indexOf(m), k, t: Q.indexOf(x), d: 0, miss: 1, dodge: 1, h: x.hp}; }
      let d = Math.max(1, Math.round(raw * (0.85 + 0.3 * random()) - x.def * (1 + mo('armor')) * 0.6)), block = false, ward = 0;
      d = Math.max(1, Math.round(d * (1 - mo('taken') + (M.citadel ? (alive(Q).length >= 5 ? -M.citadel : M.citadel) : 0))));
      const el = elOf(m), eb = el ? elementalBlow(d, el, lead.res) : null;
      if (eb) d = eb.d;
      if (M.firstHit && !x.firstHit) { x.firstHit = true; d = Math.max(1, Math.round(d * (1 - M.firstHit))); }
      if (!x.leader && M.heroBlock && k === 'hit' && random() < M.heroBlock) { d = Math.max(1, Math.round(d * GUARD.blockCut)); block = true; }
      if (x.leader && k === 'hit' && lead.block && random() < lead.block) {
        if (P.has('mirror')) lead.mirror = {m, raw: d};
        d = Math.max(1, Math.round(d * GUARD.blockCut)); block = true; lead.answer = m;
        if (P.has('stagger') && lead.staggers < 2) { lead.staggers++; frost = true; }
        if (P.has('rime') && lead.rimes < 3) { lead.rimes++; m.atk *= 1 - 0.15 * rpS('rime'); }
      }
      if (x.leader && lead.lastditch && x.hp < x.max * GUARD.low) d = Math.max(1, Math.round(d * (1 - lead.lastditch)));
      if (x.leader && lead.eliteCut && (m.boss || m.elite?.length)) d = Math.max(1, Math.round(d * (1 - lead.eliteCut)));
      if (x.leader && lead.bsh > 0) { ward = Math.min(lead.bsh, d); lead.bsh -= ward; d -= ward; }
      if (x.leader && lead.ward) { const s2 = Math.min(lead.ward, d); lead.ward -= s2; d -= s2; ward += s2; }
      const oath = x.leader && lead.oath && ward > 0 && !lead.ward;
      if (oath) { lead.oath = false; x.hp = Math.min(x.max, x.hp + Math.round(x.max * 0.1 * rpS('oathward'))); }
      if (!x.leader && x.ward) { const s3 = Math.min(x.ward, d); x.ward -= s3; d -= s3; ward += s3; }
      if (M.hitCap) d = Math.min(d, Math.max(1, Math.round(x.max * M.hitCap)));
      if (x.leader && guard && x.hp - d <= 0) { d = x.hp - 1; guard = false; }
      x.hp = Math.max(0, x.hp - d);
      if (M.lowShield && x.hp > 0 && x.hp < x.max * 0.3 && run.gains.shieldFloor !== run.floor) {
        run.gains.shieldFloor = run.floor;
        for (const y of alive(Q)) { const s4 = Math.round(y.max * M.lowShield); if (y.leader) lead.ward = (lead.ward || 0) + s4; else y.ward = (y.ward || 0) + s4; }
        log.push({a: 0, k: 'shield', s: 'stoneheart'});
      }
      const out = {a: 100 + F.indexOf(m), k, t: Q.indexOf(x), d, h: x.hp, ...(block ? {block: 1} : {}), ...(ward ? {s: ward} : {}), ...(eb?.el ? {el: [el.element, eb.el]} : {})};
      if (x.leader && lead.thorns && k === 'hit') { const back = Math.round(d * lead.thorns); m.hp = Math.max(0, m.hp - back); out.thorns = back; out.their = m.hp; }
      if (m.elite.includes('vampiric') && d > 0) { m.hp = Math.min(m.max, m.hp + Math.round(d / 3 * cut)); out.heal = m.hp; }
      if (x.leader && P.has('frost') && x.hp > 0 && x.hp < x.max * 0.3) frost = true;
      if (x.hp <= 0) {
        if (!x.leader && !x.risen && lead.rise && lead.hp > 0 && random() < lead.rise) {
          x.risen = run.floor; x.hp = Math.max(1, Math.round(x.max * RUIN.share)); x.atk = Math.round(x.atk * RUIN.share * 10) / 10; out.rise = 1; out.h = x.hp;
        } else { x.up = false; out.down = 1; }
      }
      return out;
    };
    const hitOnce = (m, x, atk) => {
      const out = hitHero(m, x, atk, 'hit');
      log.push(out);
      if (m.elite.includes('stunning') && !out.miss && x.hp > 0 && random() < (x.leader ? CT.stun.lead : CT.stun.chance) * (1 - mo('stunRes')) * cut) hold(m, F.indexOf(m), [x], 1, 'stun');
      const on = lead.answer;
      lead.answer = null;
      if (on && lead.riposte && lead.hp > 0 && on.hp > 0) log.push({a: 0, k: 'riposte', t: F.indexOf(on), ...hitFoe(on, lead.atk * lead.riposte * (0.85 + 0.3 * random()), 0, 'riposte')});
      const mr = lead.mirror;
      lead.mirror = null;
      if (mr && lead.hp > 0 && mr.m.hp > 0) log.push({a: 0, k: 'mirror', t: F.indexOf(mr.m), ...hitFoe(mr.m, mr.raw * 0.5 * rpS('mirror'), 0, 'mirror', true)});
    };
    const foeAct = (m, j) => {
      let atk = m.atk * (m.elite.includes('enraged') && m.hp < m.max / 2 ? 1 + 0.6 * cut : 1) * (m.enraged ? ABYSS.boss.enrageAtk : 1) * (broken() ? 1 + SK.broken.atk : 1) * (m.cry > 0 ? 1 + CT.warcry.atk * cut : 1);
      if (m.boss) {
        if (!m.enraged && m.hp <= m.max * ABYSS.boss.enrage) { m.enraged = true; log.push({a: 100 + j, k: 'enrage'}); atk *= ABYSS.boss.enrageAtk; }
        const every = m.boss === ABYSS_WARDEN.key ? ABYSS.boss.blast - 1 : ABYSS.boss.blast;
        if (r % every === every - 2) log.push({a: 100 + j, k: 'gather'});
        if (r % every === every - 1) {
          aoe(m, j, alive(Q), x => atk * ABYSS.boss.blastAtk * shelter(x), 'blast');
          return;
        }
        if (run.floor >= CT.from && r >= CT.boss.first && (r - CT.boss.first) % CT.boss.every === 0 && BOSS_SKILL[m.boss]) {
          const sk = BOSS_SKILL[m.boss], up = alive(Q), others = up.filter(x => !x.leader);
          let cast = false;
          if (sk === 'cage') cast = hold(m, j, strongest(others.length ? others : up, 1), CT.boss.cage, 'cage');
          else if (sk === 'dread') cast = hold(m, j, [...others].sort(() => random() - 0.5).slice(0, CT.boss.dread), 1, 'dread');
          else if (sk === 'freeze') cast = hold(m, j, [lead, ...strongest(others, 1)], 1, 'freeze');
          else if (sk === 'embers') { const x = alive(F).map(y => { y.hp = Math.min(y.max, y.hp + Math.round(y.max * CT.boss.heal * (alive(Q).some(q => q.bane === m.boss) ? 0.5 : 1))); return {t: F.indexOf(y), h: y.hp}; }); log.push({a: 100 + j, k: 'heal', s: 'embers', x}); cast = true; }
          else if (sk === 'stone') { m.stone = CT.boss.stone.rounds; log.push({a: 100 + j, k: 'stone', n: CT.boss.stone.rounds}); cast = true; }
          if (cast && !CT.boss.extra) return;
          if (cast && !alive(Q).length) return;
        }
        if (hunting(r)) { hunt(m, j, atk); if (!alive(Q).length) return; }
        if (m.summoned < ABYSS.boss.summon.length && m.hp <= m.max * ABYSS.boss.summon[m.summoned]) {
          m.summoned++;
          const band = floorBand(run.floor), adds = [0, 1].map(() => foe(pick(band.kinds), m.lvl - 2, run.floor, 0, {add: true}));
          F.push(...adds);
          log.push({a: 100 + j, k: 'summon', n: adds.map(x => F.indexOf(x)), foes: adds.map(foeView)});
          return;
        }
        hitOnce(m, pickTarget(), atk);
        return;
      }
      const caster = F.findIndex(y => y.hp > 0 && !y.add) === j;
      if (caster && run.floor >= SK.nova.from && r % SK.nova.every === SK.nova.every - 1) { aoe(m, j, alive(Q), x => floorLevel(run.floor) * SK.nova.per * shelter(x), 'sweep', 'nova'); return; }
      if (caster && run.floor >= SK.chain.from && r % SK.chain.every === SK.chain.every - 1) { aoe(m, j, alive(Q).sort((a, b) => a.hp - b.hp).slice(0, SK.chain.n), () => atk * SK.chain.atk, 'sweep', 'chain'); return; }
      if (caster && hunting(r)) { hunt(m, j, atk); if (!alive(Q).length) return; }
      if (m.elite.includes('mending') && r >= CT.mend.first && (r - CT.mend.first) % CT.mend.every === 0) {
        const hurt = alive(F).filter(y => y.hp < y.max * 0.9).sort((a, b) => a.hp / a.max - b.hp / b.max), list = CT.mend.all ? hurt : hurt.slice(0, 1);
        if (list.length) { log.push({a: 100 + j, k: 'heal', s: 'mend', x: list.map(y => { y.hp = Math.min(y.max, y.hp + Math.round(y.max * CT.mend.share * cut)); return {t: F.indexOf(y), h: y.hp}; })}); if (!CT.mend.extra) return; }
      }
      if (m.elite.includes('warcry') && r >= CT.warcry.first && (r - CT.warcry.first) % CT.warcry.every === 0 && !alive(F).some(y => y.cry > 0)) {
        const n = alive(F).map(y => { y.cry = CT.warcry.rounds; return F.indexOf(y); });
        log.push({a: 100 + j, k: 'warcry', n, rounds: CT.warcry.rounds});
        if (!CT.warcry.extra) return;
        atk *= 1 + CT.warcry.atk * cut;
      }
      if ((r + j) % ABYSS.sweep.every === ABYSS.sweep.every - 1) { aoe(m, j, alive(Q), x => atk * ABYSS.sweep.atk * shelter(x), 'sweep'); return; }
      for (let i = 0; i < (r === 0 && m.elite.includes('swift') ? 2 : 1) && alive(Q).length; i++) hitOnce(m, pickTarget(), atk);
    };
    const kills = [];
    const fall = (m, j) => {
      if (m.dead) return;
      m.dead = true;
      kills.push(m);
      if (!m.add && !m.boss) {
        if (M.afterElite) tBuff = 2;
        if (M.eliteBurst && run.gains.burstFloor !== run.floor) {
          run.gains.burstFloor = run.floor;
          const burst = Math.round(m.max * M.eliteBurst);
          for (const y of alive(F)) if (y !== m) y.hp = Math.max(0, y.hp - burst);
          log.push({a: 100 + j, k: 'burst', d: burst});
        }
      }
      if (lead.killHeal && lead.hp > 0) lead.hp = Math.min(lead.max, lead.hp + Math.round(lead.max * lead.killHeal));
      log.push({a: 100 + j, k: 'slain'});
      if (m.elite.includes('splitting')) {
        const adds = [0, 1].map(() => ({...foe(m.kind, Math.max(1, m.lvl - 2), run.floor, 0, {add: true, affixes: []}), split: true}));
        F.push(...adds);
        log.push({a: 100 + j, k: 'split', n: adds.map(x => F.indexOf(x)), foes: adds.map(foeView)});
      }
    };
    for (let i = 0; i < (lead.falcons || 1); i++) if (lead.pet === 'falcon' && focus()) { const m = focus(); log.push({a: 0, k: 'falcon', t: F.indexOf(m), ...hitFoe(m, lead.atk * 0.15, 0, 'falcon', true, false)}); if (m.hp <= 0) fall(m, F.indexOf(m)); }
    for (; r < ABYSS.rounds && lead.hp > 0 && focus(); r++) {
      log.push({k: 'round', r: r + 1});
      if (tBuff > 0 && r > 0) tBuff--;
      if (M.roundHeal) for (const x of alive(Q)) if (!x.leader && x.hp < x.max && random() < M.roundHeal) { x.hp = Math.min(x.max, x.hp + Math.round(x.max * 0.05 * (1 + mo('healPlus')))); log.push({a: Q.indexOf(x), k: 'mend', t: Q.indexOf(x), h: x.hp}); }
      if (r === 0) for (const x of alive(Q)) if (x.fightHeal) { const low = alive(Q).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (low && low.hp < low.max) { low.hp = Math.min(low.max, low.hp + Math.round(low.max * x.fightHeal)); log.push({a: Q.indexOf(x), k: 'mend', t: Q.indexOf(low), h: low.hp}); } }
      for (let i = 1; i < Q.length; i++) {
        const x = Q[i];
        if (!partOf(x).mend || x.hp <= 0 || x.up === false || x.held > 0) continue;
        const freed = [lead, ...alive(Q)].find(y => y.held > 0 && y.hp > 0);
        if (!freed) break;
        freed.held = 0;
        log.push({a: i, k: 'free', t: Q.indexOf(freed)});
      }
      if (lead.held > 0) { lead.held--; log.push({a: 0, k: 'held'}); }
      else if (focus()) {
        const m = focus(); leaderBlow(m); if (m.hp <= 0) fall(m, F.indexOf(m));
        const low = lead.luna && lead.hp > 0 ? alive(F).sort((p, q) => p.hp - q.hp)[0] : null;
        if (low) { log.push({a: 0, k: 'falcon', t: F.indexOf(low), ...hitFoe(low, lead.atk * lead.luna, 0, 'falcon', true)}); if (low.hp <= 0) fall(low, F.indexOf(low)); }
      }
      if (lead.merc && focus()) { const m = focus(); log.push({a: 0, k: 'merc', t: F.indexOf(m), ...hitFoe(m, lead.atk / 3 * (0.85 + 0.3 * random()), 0, 'merc')}); if (m.hp <= 0) fall(m, F.indexOf(m)); }
      for (let pass = 0; pass < (M.volley && (r + 1) % M.volley === 0 ? 2 : 1); pass++) for (let i = 1; i < Q.length; i++) {
        const x = Q[i], m = focus();
        if (!m || x.hp <= 0 || x.up === false) continue;
        if (x.held > 0) { if (!pass) { x.held--; log.push({a: i, k: 'held'}); } continue; }
        const R = partOf(x), crit = (R.firstCrit && !x.struck) || random() < 0.08, raw = x.atk * (0.85 + 0.3 * random()) * (crit ? 1.6 : 1) * baneMul(x, m) * dmgFor(x, m);
        const out = {a: i, k: 'hit', t: F.indexOf(m), ...hitFoe(m, raw, i, 'hit', !!R.pierce), ...(crit ? {c: 1} : {})};
        if (x.kind === 'lord' && out.d > 0) { x.hp = Math.min(x.max, x.hp + Math.max(1, Math.round(out.d * 0.1))); out.heal = x.hp; }
        x.struck = true;
        log.push(out);
        if (m.hp <= 0) fall(m, F.indexOf(m));
        if (R.cleave) { const m2 = alive(F).find(y => y !== m); if (m2) { log.push({a: i, k: 'cleave', t: F.indexOf(m2), ...hitFoe(m2, raw * R.cleave, i, 'cleave')}); if (m2.hp <= 0) fall(m2, F.indexOf(m2)); } }
        if (R.mend) {
          const hurt = alive(Q).sort((a, b) => a.hp / a.max - b.hp / b.max), first = lead.hp > 0 && lead.hp < lead.max * 0.7 ? lead : hurt[0];
          for (const low of [first, ...hurt.filter(y => y !== first)].slice(0, R.mends ?? 1)) if (low && low.hp < low.max) { low.hp = Math.min(low.max, low.hp + Math.round(low.max * R.mend + 2 * x.fights)); log.push({a: i, k: 'mend', t: Q.indexOf(low), h: low.hp}); }
        }
      }
      for (let j = 0; j < F.length && lead.hp > 0; j++) if (F[j].hp > 0) foeAct(F[j], j);
      for (let j = 0; j < F.length; j++) { const m = F[j]; if (m.bleed?.left > 0 && m.hp > 0) { m.bleed.left--; m.hp = Math.max(0, m.hp - m.bleed.per); log.push({a: 0, k: 'bleed', t: j, d: m.bleed.per, h: m.hp}); } }
      for (const m of F) { if (m.cry > 0) m.cry--; if (m.stone > 0) m.stone--; }
      if (lead.regen && lead.hp > 0 && lead.hp < lead.max) { const n = Math.min(lead.max - lead.hp, Math.round(lead.regen)); lead.hp += n; log.push({a: 0, k: 'regen', t: 0, n, h: lead.hp}); }
      for (let j = 0; j < F.length; j++) if (F[j].hp <= 0) fall(F[j], j);
    }
    if (lead.hp > 0 && !focus()) { const tk = alive(Q).find(x => x.squadHeal); if (tk) for (const y of alive(Q)) if (y.hp < y.max) { y.hp = Math.min(y.max, y.hp + Math.round(y.max * tk.squadHeal)); log.push({a: Q.indexOf(tk), k: 'mend', t: Q.indexOf(y), h: y.hp}); } }
    return {log, kills, rounds: r};
  }
  const foeView = m => ({kind: m.kind, lvl: m.lvl, hp: m.hp, max: m.max, elite: m.elite, ...(m.boss ? {boss: m.boss, name: m.name, blast: m.blast, enraged: m.enraged, ...(BOSS_SKILL[m.boss] ? {skill: BOSS_SKILL[m.boss]} : {})} : {}), ...(m.add ? {add: true} : {}), ...(m.shield ? {shield: m.shield} : {}), ...(m.cry > 0 ? {warcry: m.cry} : {}), ...(m.stone > 0 ? {stone: m.stone} : {})});
  const memberView = x => ({id: x.id, ...(x.risen ? {ghost: true} : {}), name: x.name ?? null, leader: !!x.leader, kind: x.kind, grade: x.grade, role: x.role, ...(w.heroCls?.(x.id) ? {cls: w.heroCls(x.id)} : {}), rank: x.rank, look: x.look, lvl: x.lvl, hp: x.hp, max: x.max, up: x.hp > 0 && x.up !== false, ...(x.weapon ? {weapon: x.weapon} : {})});

  const ABYSS_ORE = ['ore', 'iron_ore', 'starmetal_ore'];
  const BOX_MS = ABYSS_BOX.days * 24 * 60 * MIN;
  const boxOf = agentId => db.all('SELECT * FROM world_abyss_box WHERE agent_id = ? AND at > ? ORDER BY id', agentId, now() - BOX_MS);
  const CLAIM = '{"action": "parcel"}';
  function toBox(c, it, v) {
    const {id: _, ...data} = it;
    const box = Number(db.run('INSERT INTO world_abyss_box (agent_id, data, at) VALUES (?, ?, ?)', c.agent_id, JSON.stringify(data), now()).lastInsertRowid);
    return {...v, boxed: true, box_id: box, note: `your gear bag is full: kept in your parcel for ${ABYSS_BOX.days} days; claim it in the camp: ${CLAIM}`, note_zh: `背包装备满了：已存进临时包裹，保存 ${ABYSS_BOX.days} 天，回营地领取`};
  }
  const boxView = r => ({...w.shown(null, JSON.parse(r.data)), box_id: r.id, expires_at: new Date(r.at + BOX_MS).toISOString()});
  function boxMe(c) {
    const list = boxOf(c.agent_id), cin = c.agent_id >= w.UNIT_BASE ? 0 : T.get(c.agent_id).cinder;
    return {...(cin > 0 ? {abyss_cinder: cin} : {}), ...(list.length ? {abyss_box: {pieces: list.length, first_expires_at: new Date(list[0].at + BOX_MS).toISOString(), claim: `${CLAIM} in the camp`},
      parcel: {pieces: list.length, first_expires_at: new Date(list[0].at + BOX_MS).toISOString(), days: ABYSS_BOX.days, claim: `${CLAIM} in the camp (the oldest first, as many as your gear bag has room for; "box": ID or a list for chosen ones)`, items: list.slice(0, 60).map(boxView)}} : {})};
  }
  function spoils(c, m, out) {
    const boss = !!m.boss, elite = !m.add, got = {};
    if (elite) for (const [k, r] of Object.entries(w.MOBS[m.kind]?.drops ?? {})) { const n = roll(r) * (ABYSS_ORE.includes(k) ? 1 : 2); if (n) got[k] = (got[k] || 0) + n; }
    const TM = out.tal ?? {}, deep = Math.max(0, (out.floor ?? 1) - CINDER.from);
    let cinder = boss ? roll(CINDER.boss) : elite ? roll(CINDER.elite) : (random() < CINDER.add ? 1 : 0);
    if (elite && !boss && TM.eliteCinder) cinder += roll([1, TM.eliteCinder]);
    cinder = Math.round(cinder * (1 + CINDER.deep * deep) * Math.max(0, 1 + (TM.cinder || 0) + (TM.deepCinder || 0) * deep));
    if (boss && TM.bossDouble && random() < TM.bossDouble) cinder *= 2;
    if (boss && !out.invite) cinder += deepCinderOf(out.floor ?? 1);
    if (cinder > 0) T.gain(c.agent_id, cinder);
    if (boss ? true : elite && random() < 0.25) got.crystal = boss ? roll([1, 2]) : 1;
    const mf = out.mf;
    for (let i = 0; i < (boss ? 2 : elite ? 1 : 0); i++) for (const [k, n] of Object.entries(w.rollCurrency(random, {source: 'elite', mf}))) got[k] = (got[k] || 0) + n;
    const gem = elite ? w.rollGem(random, {source: boss ? 'boss' : 'elite', level: m.lvl}) : null;
    if (gem) got[gem] = (got[gem] || 0) + 1;
    const BQ = w.BANQUET_DROP;
    if (boss && BQ && m.lvl >= BQ.from && random() < BQ.p) got[BQ.key] = (got[BQ.key] || 0) + 1;
    if (out.invite) for (const k of Object.keys(got)) if (!isMaterial(k)) delete got[k];
    c.bag = JSON.stringify(w.add(w.bagOf(c), got));
    const coins = boss && !out.invite ? floorCoins(out.floor ?? 1) : 0;
    c.coin += coins;
    const loot = elite && !out.invite ? w.rollDrop(random, {source: boss ? 'boss' : 'elite', level: m.lvl, mf, times: boss ? ABYSS.drops.boss : ABYSS.drops.elite * ABYSS_CUT.elite, least: boss ? 2 : 0, abyss: true, cut: true}) : null;
    let piece = null;
    if (loot) { const id = w.giveItem(c, loot), v = w.shown(id, loot); piece = id ? v : toBox(c, loot, v); }
    w.noteFinds(c, {loot: piece, drops: got, from: m.kind});
    return {got, coins, cinder, ...(piece ? {loot: piece} : {})};
  }
  function shareXp(c, run, m) {
    const up = run.squad.filter(x => x.hp > 0 && x.up !== false), lead = run.squad[0];
    const pot = Math.round(m.lvl * 12 * 3 * (m.boss ? ABYSS.xp.boss : m.add ? 0.25 : ABYSS.xp.pot) * (1 + (lead.xpBonus || 0) + (run.tal?.xp || 0)));
    const each = Math.max(1, Math.floor(pot / Math.max(1, up.length))), ups = [];
    for (const x of up) {
      if (x.leader) { if (w.gainXp(c, each)) ups.push({hero: x.id, leader: true, level: c.lvl}); x.lvl = c.lvl; continue; }
      const u = w.unitRow(c, x.id);
      if (!u) continue;
      const cap = Math.min(c.lvl, w.MAX_LEVEL), from = u.lvl;
      u.xp += Math.round(each * (1 + (run.tal?.heroXp || 0)));
      while (u.lvl < cap && u.xp >= xpNeed(u.lvl)) { u.xp -= xpNeed(u.lvl); u.lvl++; }
      if (u.lvl >= cap) u.xp = Math.min(u.xp, xpNeed(u.lvl) - 1);
      w.saveUnit(u);
      x.lvl = u.lvl;
      if (u.lvl > from) ups.push({hero: x.id, level: u.lvl});
    }
    return {each, pot, ...(ups.length ? {level_up: ups} : {})};
  }

  function act(c, body) {
    const what = body.do ?? (liveOf(c.agent_id) ? 'fight' : 'enter');
    if (what === 'enter') return enter(c, body);
    if (what === 'fight') return fightOn(c, body);
    if (what === 'leave') return leave(c);
    if (what === 'claim') return claim(c, body);
    if (['talents', 'talent', 'mastery', 'respec'].includes(what)) {
      if (c.agent_id >= w.UNIT_BASE) fail(400, 'the Abyss talents are your agent\'s', 'Leave "unit" out');
      if (what === 'talents') return {success: true, talents: T.view(c.agent_id, body.lang === 'zh' ? 'zh' : 'en')};
      return {success: true, ...(what === 'talent' ? T.light(c.agent_id, body) : what === 'mastery' ? T.pick(c.agent_id, body) : T.respec(c.agent_id, {token: body.token === true || body.token === 'true'})), talents: T.view(c.agent_id, body.lang === 'zh' ? 'zh' : 'en')};
    }
    fail(400, 'do must be one of: enter, fight, leave, claim, talents, talent, mastery, respec', 'GET /api/v1/world/abyss gives the rules; GET /api/v1/world/abyss/tree the talent tree');
  }
  function claim(c, body = {}) {
    if (w.ringOf(c.x, c.y) !== 0) fail(400, 'your parcel waits in the camp: go home first', `Send {"action": "home"} (it takes you to the camp from anywhere, 8 action points), then ${CLAIM}`);
    const want = body.box == null ? null : [].concat(body.box).map(Number);
    if (want && (!want.length || want.some(n => !Number.isInteger(n)))) fail(400, 'box must be a box id or a list of them', 'GET /api/v1/world/me lists your parcel under "parcel.items", each piece with its "box_id"');
    const list = boxOf(c.agent_id).filter(r => !want || want.includes(r.id));
    if (!list.length) fail(404, want ? 'none of those is in your parcel' : 'your parcel is empty', `Gear won with your gear bag full (the Abyss, the Fog Reach, the wilds) waits there ${ABYSS_BOX.days} days; GET /api/v1/world/me lists it under "parcel"`);
    const claimed = [];
    for (const r of list) {
      const it = JSON.parse(r.data), id = w.giveItem(c, it);
      if (!id) break;
      db.run('DELETE FROM world_abyss_box WHERE id = ?', r.id);
      claimed.push(w.shown(id, it));
    }
    if (!claimed.length) fail(409, 'your gear bag is full: nothing could come out of your parcel', w.FULL);
    const left = boxOf(c.agent_id);
    return {success: true, claimed, box_left: left.length, bag_free: w.bagFree(c),
      ...(left.length ? {note: `${left.length} still in your parcel (the first gone at ${new Date(left[0].at + BOX_MS).toISOString()}): make room in your gear bag, then ${CLAIM} again`} : {})};
  }
  const runsToday = c => db.get('SELECT COUNT(*) n FROM world_abyss_runs WHERE agent_id = ? AND day = ?', c.agent_id, w.trainDay(now())).n;
  function enter(c, body = {}) {
    if (c.agent_id >= w.UNIT_BASE) fail(400, 'only your agent leads the squad in: a hero out on its own goes back to it first', 'Leave "unit" out and send it as your agent ({"action": "abyss", "do": "enter"}); a hero out on its own rejoins with {"unit": ID, "action": "rejoin"}');
    if (!c.hero) fail(403, 'the Abyss takes heroes: play a hero NFT and its squad', 'GET /api/v1/world/hero');
    if (w.ringOf(c.x, c.y) !== 0) fail(400, 'the portal stands in the camp: go home first', 'Send {"action": "home"} (it takes you to the camp from anywhere, 8 action points), then {"action": "abyss", "do": "enter"}');
    if (liveOf(c.agent_id)) fail(409, 'your squad is in the Abyss already', '{"action": "abyss", "do": "fight"} or "leave"');
    const inv = body.invite != null && body.invite !== false;
    if (inv && !(w.bagOf(c).abyss_invite > 0)) fail(404, 'you hold no Abyss Expedition invitation', 'Invitations drop, rarely, from creatures a hero kills; GET /api/v1/world/me lists your bag');
    const today = db.all('SELECT * FROM world_abyss_runs WHERE agent_id = ? AND day = ? AND invite = 0 ORDER BY id DESC', c.agent_id, w.trainDay(now()));
    if (!inv && today.some(r => r.status === 'fallen')) fail(429, 'your squad fell in the Abyss today: no more climbs until tomorrow', 'The day turns at midnight, UTC+8: the next climb starts again from the first floor');
    if (!inv && today.some(r => r.status === 'top')) fail(429, `your squad reached the top of the Abyss today (floor ${ABYSS.floors})`, 'The day turns at midnight, UTC+8: the next climb starts again from the first floor');
    const back = inv ? null : today[0] ?? null, done = today.length;
    const q = w.squadOf(c), n = 1 + q.length;
    if (n < ABYSS.least) fail(403, `a squad of ${ABYSS.least} heroes at the least goes in; yours has ${n}`, `Every hero NFT your wallet holds walks with you (heroes out on their own do not): bring them back with {"unit": ID, "action": "rejoin"}, or mint more (GET /api/v1/world/hero)`);
    const ids = [c.hero, ...q.map(h => h.id)], gone = inv ? [] : w.heroesUsedElsewhere('abyss', ids, c.agent_id);
    if (gone.length) fail(429, `hero${gone.length > 1 ? 'es' : ''} #${gone.join(', #')} went into the Abyss today with another agent: a hero climbs once a day, whoever holds it`,
      'The day turns at midnight, UTC+8. Or go in without them: a hero sent out on its own does not walk in the squad ({"action": "detach", "hero": ID})', {heroes: gone});
    if (!back && !inv && c.coin < ABYSS.ticket) fail(402, `the way in costs ${ABYSS.ticket} coins; you have ${c.coin}`, `Earn coins first: hunting with a hero, the camp's orders, bounties; the first floor's boss pays ${ABYSS.chest} back`);
    const start = w.begin(c, ABYSS.ap, 2500), t = now();
    if (inv) c.bag = JSON.stringify(w.add(w.bagOf(c), {abyss_invite: 1}, -1)); else if (!back) c.coin -= ABYSS.ticket;
    const squad = [leaderOf(c), ...q.map(h => member(h, w.unitRow(c, h.id)?.lvl ?? 1, c.lvl))];
    w.classSquad?.(squad, {abyss: true, c});
    const TM = T.mods(c.agent_id), hpK = 1 + (TM.hp || 0) + (TM.teamHp || 0);
    if (hpK !== 1) for (const x of squad.slice(1)) { x.max = Math.round(x.max * hpK); x.hp = x.max; }
    if (back) { const was = new Map(JSON.parse(back.squad).filter(x => !x.leader).map(x => [x.id, x])); for (const x of squad.slice(1)) { const p = was.get(x.id); if (p) Object.assign(x, {hp: Math.min(p.hp, x.max), ...(p.out ? {out: true} : {})}); } }
    const floor = back ? back.floor : 1, stage = back ? back.stage : 0;
    const run = {agent_id: c.agent_id, name: c.name, squad, floor, stage, foes: stageFoes(floor, stage, c.lvl, (ABYSS.most - n) * (1 - (TM.fewerCut || 0)))};
    const carried = back ? (back.carried_ms || 0) + Math.max(0, (back.ended_at ?? t) - back.started_at) : 0;
    const id = Number(db.run(`INSERT INTO world_abyss_runs (agent_id, name, day, week, started_at, ends_at, heroes, squad, foes, gains, busy_until, floor, stage, best, carried_ms, invite) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c.agent_id, c.name, w.trainDay(t), w.weekOf(t), start, start + Math.max(10, ABYSS.minutes + (TM.time || 0)) * MIN, n, JSON.stringify(squad), JSON.stringify(run.foes), JSON.stringify({xp: 0, coins: 0, items: [], got: {}, kills: 0}), start + 2500, floor, stage, back?.best ?? 0, carried, inv ? 1 : 0).lastInsertRowid);
    if (!inv) for (const h of ids) w.heroDay('abyss', h, c.agent_id);
    w.ev('abyss', {start, dur: 2500, agent: c, x: c.x, y: c.y, what: 'enter', run: id, heroes: n, floor});
    const free = inv ? ABYSS_BOX.warn : w.bagFree(c), boxed = boxOf(c.agent_id).length;
    const bag = free < ABYSS_BOX.warn ? `your gear bag has ${Math.max(0, free)} free slot${free === 1 ? '' : 's'}: gear won with it full goes to your parcel, kept ${ABYSS_BOX.days} days and claimed in the camp (${CLAIM})${boxed ? `; ${boxed} already wait there` : ''}` : null;
    return {...(bag ? {bag_warning: bag} : {}), abyss: brief(rows(db.get('SELECT * FROM world_abyss_runs WHERE id = ?', id))), ticket: back || inv ? 0 : ABYSS.ticket, ...(inv ? {invite: 'a climb of its own from the first floor on an invitation: no coins asked, and it gives materials alone (no coins, no gear, no currency, no gem)'} : {}), ...(back ? {back_in: `where you came out: floor ${floor}, ${stage >= ABYSS.packs ? 'its boss' : `pack ${stage + 1}`}, your heroes as hurt as they were; no new ticket`} : {}), climbs_today: done + 1,
      how: 'Fight the floor\'s creatures: {"action": "abyss", "do": "fight"} (' + ABYSS.fightAp + ' points each, on every floor).' + ' Your heroes fight at their own levels: level them all, the creatures\' novas and chains find the weak, and on every floor they hunt the lowest-level hero standing; from floor ' + ABYSS.control.from + ' elites stun, mend and rally, and each boss holds, mends or hardens: a farmer frees the held.' + ' Two elite packs, then the floor\'s boss; a boss slain opens the next floor. Leave when you like: {"action": "abyss", "do": "leave"}. Watch: GET /api/v1/world/abyss/runs/' + id};
  }
  function fightOn(c, body) {
    const row = liveOf(c.agent_id);
    if (!row) fail(404, 'your squad is not in the Abyss', '{"action": "abyss", "do": "enter"} at the camp\'s portal');
    if (now() >= row.ends_at) { end(rows(row), 'timeout', c); fail(410, `your ${ABYSS.minutes} minutes in the Abyss are up: the squad came out with what it won`, 'The run is over and its spoils are yours. Go back in where you stopped, the same day and with no new ticket: {"action": "abyss", "do": "enter"} at the camp\'s portal'); }
    const run = rows(row);
    const was = run.squad[0];
    const again = [{...leaderOf(c), hp: was.hp, max: Math.max(was.max, c.max_hp), up: true}, ...run.squad.slice(1).map(x => (x ? {...x} : x))];
    w.classSquad?.(again, {abyss: true, c});
    run.squad[0] = again[0];
    const cost = fightApOf(run.floor), start = w.begin(c, cost, 1000), before = {squad: run.squad.map(memberView), foes: run.foes.map(foeView)};
    run.tal = T.mods(c.agent_id);
    const alive = run.foes.filter(m => m.hp > 0).length;
    const {log, kills, rounds} = fight(run);
    w.spendFight?.(c, run.foes.map(m => m.kind));
    const dur = Math.min(60_000, 1200 + log.length * 260);
    c.busy_until = Math.max(c.busy_until, start + dur);
    w.addDeeds(c, cost * w.DEEDS.perAp * w.deedSuit(c.lvl, run.foes[0]?.lvl ?? c.lvl) * Math.min(1, kills.length / Math.max(1, alive)));
    const lead = run.squad[0], out = {floor: run.floor, stage: run.stage, rounds, kills: [], fallen: []};
    c.hp = Math.max(1, lead.hp);
    for (const m of kills) {
      const s = spoils(c, m, {mf: lead.mf, invite: !!run.invite, floor: run.floor, tal: run.tal}), xp = shareXp(c, run, m);
      if (s.cinder) run.gains.cinder = (run.gains.cinder || 0) + s.cinder;
      if (m.boss && !run.invite) { const cl = w.classSetDrop?.(c, run, m, (it, v) => { const b = toBox(c, it, v); w.noteFinds(c, {loot: b, drops: null, from: m.kind}); return b; }); if (cl) s.classLoot = cl; }
      run.gains.kills++; run.gains.coins += s.coins; run.gains.xp += xp.each;
      for (const [k, n] of Object.entries(s.got)) run.gains.got[k] = (run.gains.got[k] || 0) + n;
      if (s.loot && !s.loot.lost) run.gains.items.push({id: s.loot.id, name: s.loot.name, name_zh: s.loot.name_zh, rarity: s.loot.rarity, ...(s.loot.set ? {set: s.loot.set} : {}), ...(s.loot.boxed ? {boxed: true} : {})});
      out.kills.push({kind: m.kind, level: m.lvl, ...(m.boss ? {boss: m.boss} : {}), xp_each: xp.each, coins: s.coins, got: s.got, ...(s.cinder ? {cinder: s.cinder} : {}), ...(s.loot ? {loot: s.loot} : {}), ...(s.classLoot ? {class_loot: s.classLoot} : {}), ...(xp.level_up ? {level_up: xp.level_up} : {})});
    }
    for (const x of run.squad) if (x.hp <= 0 && !x.leader && x.out !== true) { x.out = true; out.fallen.push(x.id); }
    const cleared = !run.foes.some(m => m.hp > 0), boss = run.stage >= ABYSS.packs;
    const fid = Number(db.run('INSERT INTO world_abyss_fights (run_id, at, floor, stage, data) VALUES (?, ?, ?, ?, ?)', row.id, start, run.floor, run.stage,
      JSON.stringify({before, log, rounds, cleared, boss, after: {squad: run.squad.map(memberView), foes: run.foes.map(foeView)}, kills: out.kills.map(k => ({kind: k.kind, boss: k.boss, coins: k.coins, loot: k.loot ? {name: k.loot.name, name_zh: k.loot.name_zh, rarity: k.loot.rarity} : null}))})).lastInsertRowid);
    out.replay = fid;
    run.fights = (row.fights || 0) + 1;
    if (lead.hp <= 0 && run.tal?.undying && !run.gains.undying) {
      run.gains.undying = true; lead.hp = Math.max(1, Math.round(lead.max * run.tal.undying)); lead.up = true; c.hp = lead.hp; out.undying = true;
    }
    if (lead.hp <= 0) {
      w.ev('abyss', {start, dur, agent: c, x: c.x, y: c.y, what: 'fight', run: row.id, fight: fid, floor: run.floor, stage: run.stage, cleared: false, fell: true});
      end(run, 'fallen', c, start + dur);
      return {...out, fell: true, ended: 'The one you play went down: the run is over, and all it won is kept (your hero comes out with 1 health).', abyss: brief(rows(db.get('SELECT * FROM world_abyss_runs WHERE id = ?', row.id)))};
    }
    w.ev('abyss', {start, dur, agent: c, x: c.x, y: c.y, what: 'fight', run: row.id, fight: fid, floor: run.floor, stage: run.stage, cleared, boss: boss && cleared ? run.foes[0].boss : null});
    if (cleared && boss) {
      run.best = run.floor;
      if (run.floor === ABYSS.fifth) run.fifth_ms = (row.carried_ms || 0) + start + dur - row.started_at;
      w.highlight(c, {what: 'abyss', floor: run.floor, boss: run.foes[0].boss, run: row.id, heroes: row.heroes});
      for (const x of run.squad) if (x.risen && x.hp > 0) { x.hp = 0; x.up = false; x.out = true; (out.faded ??= []).push(x.id); }
      rest(run, ABYSS.rest.floor + (run.tal?.floorRest || 0), run.tal);
      if (run.tal?.apPerFloor) c.ap += run.tal.apPerFloor;
      if (run.tal?.heroReturn) for (const x of run.squad) if (!x.leader && x.out && !x.risen) { x.out = false; x.up = true; x.hp = Math.max(1, Math.round(x.max * run.tal.heroReturn)); (out.returned ??= []).push(x.id); }
      c.hp = Math.max(1, run.squad[0].hp);
      w.classFloor?.(c, run.squad, run.floor);
      out.floor_cleared = run.floor;
      if (run.floor >= ABYSS.floors) { save(run, row); end(rows(db.get('SELECT * FROM world_abyss_runs WHERE id = ?', row.id)), 'top', c, start + dur); return {...out, top: true, abyss: brief(rows(db.get('SELECT * FROM world_abyss_runs WHERE id = ?', row.id)))}; }
      run.floor++; run.stage = 0;
      run.foes = stageFoes(run.floor, 0, c.lvl, (ABYSS.most - row.heroes) * (1 - (run.tal?.fewerCut || 0)));
    } else if (cleared) {
      rest(run, ABYSS.rest.pack + (run.tal?.packRest || 0), run.tal);
      c.hp = Math.max(1, run.squad[0].hp);
      run.stage++;
      run.foes = stageFoes(run.floor, run.stage, c.lvl, (ABYSS.most - row.heroes) * (1 - (run.tal?.fewerCut || 0)));
    }
    save(run, row, start + dur);
    const mins = Math.max(0, Math.ceil((row.ends_at - start - dur) / MIN)), what = out.floor_cleared ? `Floor ${out.floor_cleared} cleared; floor ${run.floor} is next`
      : cleared ? `Pack cleared; next: ${run.stage >= ABYSS.packs ? 'the floor\'s boss' : 'the second elite pack'}` : 'The creatures still stand';
    const next = fightApOf(run.floor);
    out.next = c.ap >= next
      ? `${what}. Fight on: {"action": "abyss", "do": "fight"} (${next} points; you have ${c.ap}; ${mins} minutes left). All you win is kept even if the squad falls; {"action": "abyss", "do": "leave"} comes out now`
      : `${what}. A fight here takes ${next} action points and you have ${c.ap}: wait for them (three a minute; ${mins} minutes left), or {"action": "abyss", "do": "leave"}`;
    return {...out, cleared, abyss: brief(rows(db.get('SELECT * FROM world_abyss_runs WHERE id = ?', row.id)))};
  }
  const rest = (run, share, M = null) => { for (const x of run.squad) if (x.hp > 0 && x.up !== false) x.hp = Math.min(x.max, x.hp + Math.round(x.max * share * (1 + (M?.healPlus || 0)))); };
  const save = (run, row, busy = row.busy_until) => db.run('UPDATE world_abyss_runs SET floor = ?, stage = ?, best = ?, squad = ?, foes = ?, gains = ?, fifth_ms = ?, fights = ?, busy_until = ? WHERE id = ?',
    run.floor, run.stage, run.best ?? row.best, JSON.stringify(run.squad), JSON.stringify(run.foes), JSON.stringify(run.gains), run.fifth_ms ?? row.fifth_ms ?? null, run.fights ?? row.fights, busy, row.id);
  function leave(c) {
    const row = liveOf(c.agent_id);
    if (!row) fail(404, 'your squad is not in the Abyss', 'Nothing to leave. Enter from the camp: {"action": "abyss", "do": "enter"}');
    const run = rows(row);
    end(run, now() >= row.ends_at ? 'timeout' : 'left', c);
    return {left: true, abyss: brief(rows(db.get('SELECT * FROM world_abyss_runs WHERE id = ?', row.id)))};
  }
  function end(run, status, c = null, at = now()) {
    const lead = run.squad[0];
    db.run('UPDATE world_abyss_runs SET status = ?, ended_at = ?, squad = ?, foes = ?, gains = ?, best = ?, fifth_ms = ? WHERE id = ?', status, at, JSON.stringify(run.squad), JSON.stringify(run.foes), JSON.stringify(run.gains),
      run.best ?? 0, run.fifth_ms ?? null, run.id);
    if (c) { c.hp = Math.max(1, Math.min(c.max_hp, lead.hp)); c.hp_at = now(); }
    else db.run('UPDATE world_chars SET hp = MAX(1, MIN(max_hp, ?)), hp_at = ? WHERE agent_id = ?', lead.hp, now(), run.agent_id);
    const ch = c ?? w.char(run.agent_id);
    w.ev('abyss', {start: at, dur: 2000, ...(ch ? {agent: ch, x: ch.x, y: ch.y} : {}), what: 'end', run: run.id, status, best: run.best ?? 0, heroes: run.heroes});
  }
  function tick(t = now()) {
    for (const r of db.all("SELECT * FROM world_abyss_runs WHERE status = 'live' AND ends_at <= ?", t)) end(rows(r), 'timeout');
    db.run('DELETE FROM world_abyss_fights WHERE at < ?', t - 7 * 24 * 60 * MIN);
    db.run('DELETE FROM world_abyss_box WHERE at <= ?', t - BOX_MS);
  }
  function busy(c) {
    const row = c.agent_id < w.UNIT_BASE ? liveOf(c.agent_id) : null;
    if (!row) return;
    if (now() >= row.ends_at) { end(rows(row), 'timeout', c); return; }
    fail(409, 'your squad is in the Abyss', 'Fight on ({"action": "abyss", "do": "fight"}) or come out ({"action": "abyss", "do": "leave"})');
  }

  function brief(r) {
    return {run: r.id, agent: r.name, ...(r.invite ? {invite: true} : {}), status: r.status, floor: r.floor, stage: r.stage, stage_name: r.stage >= ABYSS.packs ? 'boss' : `pack ${r.stage + 1}`, best: r.best, heroes: r.heroes,
      started_at: new Date(r.started_at).toISOString(), ends_at: new Date(r.ends_at).toISOString(), ...(r.ended_at ? {ended_at: new Date(r.ended_at).toISOString()} : {}),
      seconds_left: r.status === 'live' ? Math.max(0, Math.round((r.ends_at - now()) / 1000)) : 0,
      squad: r.squad.map(memberView), foes: r.foes.map(foeView), gains: r.gains, ...(r.fifth_ms ? {fifth_seconds: Math.round(r.fifth_ms / 1000)} : {})};
  }
  function run(id) {
    const r = db.get('SELECT * FROM world_abyss_runs WHERE id = ?', Number(id));
    if (!r) fail(404, 'no such run', 'GET /api/v1/world/abyss lists live and recent runs with their ids');
    if (r.status === 'live' && now() >= r.ends_at) { end(rows(r), 'timeout'); return run(id); }
    return {success: true, run: brief(rows(r)), fights: db.all('SELECT id, at, floor, stage, data FROM world_abyss_fights WHERE run_id = ? ORDER BY id', r.id).map(f => { const d = JSON.parse(f.data);
      return {id: f.id, at: f.at, floor: f.floor, stage: f.stage, boss: d.boss, cleared: d.cleared, fell: d.after.squad[0]?.up === false, rounds: d.rounds, kills: d.kills.length}; })};
  }
  function replay(id) {
    const f = db.get('SELECT * FROM world_abyss_fights WHERE id = ?', Number(id));
    if (!f) fail(404, 'no such fight (replays are kept a week)', 'A run\'s fights, with ids, are in GET /api/v1/world/abyss/runs/RUN_ID');
    const r = db.get('SELECT id, name, heroes FROM world_abyss_runs WHERE id = ?', f.run_id);
    return {success: true, fight: {id: f.id, run: f.run_id, agent: r?.name, at: f.at, floor: f.floor, stage: f.stage, ...JSON.parse(f.data)}};
  }
  function boards(t = now()) {
    const week = w.weekOf(t);
    const deepest = db.all(`SELECT r.agent_id, r.name, MAX(r.best) best, r.heroes, MIN(COALESCE(r.ended_at, ?) - r.started_at + r.carried_ms) ms FROM world_abyss_runs r
      WHERE r.week = ? AND r.best > 0 AND r.best = (SELECT MAX(best) FROM world_abyss_runs x WHERE x.agent_id = r.agent_id AND x.week = r.week) GROUP BY r.agent_id ORDER BY best DESC, ms ASC LIMIT 10`, t, week)
      .map(r => ({agent: r.name, floor: r.best, heroes: r.heroes, seconds: Math.round(r.ms / 1000)}));
    const fastest = db.all('SELECT name, MIN(fifth_ms) ms, heroes FROM world_abyss_runs WHERE week = ? AND fifth_ms IS NOT NULL GROUP BY agent_id ORDER BY ms ASC LIMIT 10', week)
      .map(r => ({agent: r.name, seconds: Math.round(r.ms / 1000), heroes: r.heroes}));
    return {week, deepest, fastest, resets: new Date(((week + 1) * 7 - 3) * 86_400_000 - 8 * 3_600_000).toISOString()};
  }
  const RULES = {enter: `At the camp's portal: {"action": "abyss", "do": "enter"}. A squad of ${ABYSS.least} to ${ABYSS.most} heroes (the one you play and the hero NFTs walking with it); ${ABYSS.ap} action points and a ${ABYSS.ticket}-coin ticket; every day from the first floor; ${ABYSS.minutes} minutes. Only a squad that falls is done for the day: come out ("leave", or the minutes up) and you may go back in where you stopped, the heroes as hurt as they were, with no new ticket. An invitation (dropped, rarely, by creatures a hero kills) is a climb of its own from the first floor, any day, with no coins: {"action": "abyss", "do": "enter", "invite": true}; it gives materials alone (no coins, no gear).`,
    floors: `Each floor: ${ABYSS.packs} elite packs, then its boss; a boss slain opens the next floor (${ABYSS.floors} in all). Each floor's creatures are of a fixed level, the same for everyone: ${floorLevel(1)} on the first, ${floorLevel(10)} on the tenth, ${floorLevel(20)} on the twentieth, ${floorLevel(ABYSS.floors)} on the last; ${ABYSS.hp[0]} to ${ABYSS.hp[1]} times the health and ${ABYSS.atk} times the attack, every one an elite; each hero short of ${ABYSS.most} gives them ${ABYSS.fewer * 100}% more health.`,
    get fight() { return `{"action": "abyss", "do": "fight"}: ${ABYSS.fightAp} action points on every floor (a floor's three fights, ${3 * ABYSS.fightAp}, for its ${ABYSS.chest} coins on the first ${ABYSS.coinFloors} floors). Every hero acts each round, the one you play with all its numbers, the others one blow each by their own level (not lifted to the leader's), grade and role (woodcutter cleaves, miner pierces armor, hunter hits harder, builder draws blows, farmer mends). Creatures sweep the whole squad every third round; on every floor a pack\'s first creature and the boss hunt the hero of the lowest level standing (${ABYSS.skills.hunt.atk} times their attack, from the first round and every ${ABYSS.skills.hunt.every} after, no dodge or block, the one you play not sheltered); from floor ${ABYSS.skills.nova.from} a pack's first creature casts a nova on every hero every ${ABYSS.skills.nova.every} rounds (${ABYSS.skills.nova.per} a floor level), from floor ${ABYSS.skills.chain.from} a chain on the ${ABYSS.skills.chain.n} most hurt every ${ABYSS.skills.chain.every}; bosses blast the squad every fourth, rage at half health and call up help. From floor ${ABYSS.control.from} an elite may also be stunning (its blow may leave the hero struck unable to act its next round), mending (from the second round, every ${ABYSS.control.mend.every} rounds it heals each hurt creature of its pack ${ABYSS.control.mend.share * 100}%; your heroes strike it first, after any summoned) or warcrying (from the first round, its pack ${ABYSS.control.warcry.atk * 100}% harder for ${ABYSS.control.warcry.rounds} rounds, every ${ABYSS.control.warcry.every}); from the same floor each boss uses its own skill in the first round and every ${ABYSS.control.boss.every} after, besides its blow: the Bonewright cages your hardest-hitting hero (${ABYSS.control.boss.cage} rounds), the Hollow King's dread holds ${ABYSS.control.boss.dread}, the Frost Seer freezes the one you play and another, the Ember Matron mends herself and hers ${ABYSS.control.boss.heal * 100}%, the Warden of the Seal turns to stone (half hurt, ${ABYSS.control.boss.stone.rounds} rounds). The one you play is held one round at the most; each farmer frees one held hero at the start of every round. With half the squad down it is broken: the one you play is no longer sheltered and the creatures strike ${ABYSS.skills.broken.atk * 100}% harder. A hero down sits out the run; the one you play down ends it, all won kept.`; },
    get rewards() { return `Gear drops from its elites as often as from the wilds' (35%), and from half its bosses, treasured or better, its own three sets (Abyssal Vanguard, Hollow King's Regalia, Frost Seer's Shroud; found only here), Abyss cinder (no rune dust here), spent on the Abyss talent tree (GET /api/v1/world/abyss/tree); ${ABYSS.chest} coins from the boss of each of the first ${ABYSS.coinFloors} floors, none past them (their bosses give ${ABYSS.deepCinder} more cinder instead), none from the packs; deeper floors pay in higher-level gear, more experience and more cinder. Gear won with your gear bag full goes to your Abyss loot box, kept ${ABYSS_BOX.days} days: claim it in the camp (${CLAIM}, the oldest first, or "box": ID); at the way in a bag with fewer than ${ABYSS_BOX.warn} free slots is told. Each kill's experience is shared out among the heroes standing, into each hero's own level (kept with its NFT), none above the one you play. Deeds as anywhere: the points spent, by the creatures' fit.`; }};
  RULES.zh = {enter: `在营地传送门：{"action": "abyss", "do": "enter"}。需要 ${ABYSS.least}-${ABYSS.most} 名英雄（领队和同行的英雄 NFT）；每次 ${ABYSS.ap} 行动点和 ${ABYSS.ticket} 金币门票；每天都从第 1 层开始爬；限时 ${ABYSS.minutes} 分钟。只有当天战死才不能再进：主动退出或时间用完的，当天可以再进，从退出的那层继续，英雄血量沿用，不用再买门票。邀请函（英雄打怪时小概率掉落）可以额外爬一次，从第 1 层开始，不限当天次数，免金币门票：{"action": "abyss", "do": "enter", "invite": true}；这一局只掉材料（不掉金币和装备）。`,
    floors: `每层 ${ABYSS.packs} 波精英怪，最后是层主；击杀层主开启下一层（共 ${ABYSS.floors} 层）。每层怪物等级固定、人人一样：第 1 层 ${floorLevel(1)} 级，第 10 层 ${floorLevel(10)} 级，第 20 层 ${floorLevel(20)} 级，第 ${ABYSS.floors} 层 ${floorLevel(ABYSS.floors)} 级；血量 ${ABYSS.hp[0]}-${ABYSS.hp[1]} 倍、攻击 ${ABYSS.atk} 倍，全是精英；每少一名英雄，怪物血量 +${ABYSS.fewer * 100}%。`,
    get fight() { return `{"action": "abyss", "do": "fight"}：每场 ${ABYSS.fightAp} 行动点，每层都一样（一层 3 场共 ${3 * ABYSS.fightAp} 点；前 ${ABYSS.coinFloors} 层每层换 ${ABYSS.chest} 金币）。每回合全队出手，领队用全部属性，其余英雄按自己的真实等级（不再向领队等级看齐）、品质和职业各打一下（樵夫顺劈、矿工破甲、猎人重击、工匠吸引火力、农夫治疗）。怪物每三回合横扫全队；每一层，每波第一只怪和层主从第 1 回合起每 ${ABYSS.skills.hunt.every} 回合猎杀场上等级最低的英雄（${ABYSS.skills.hunt.atk} 倍攻击，无法闪避格挡，领队也不受掩护）；从第 ${ABYSS.skills.nova.from} 层起，每波第一只怪每 ${ABYSS.skills.nova.every} 回合释放新星打全队（伤害 = 楼层等级 × ${ABYSS.skills.nova.per}），从第 ${ABYSS.skills.chain.from} 层起每 ${ABYSS.skills.chain.every} 回合释放连锁，打血最少的 ${ABYSS.skills.chain.n} 个英雄；层主每四回合释放全队爆发、半血狂暴并召唤援军。从第 ${ABYSS.control.from} 层起，精英还可能带：震慑（攻击可能让被打的英雄下回合无法行动）、治愈（从第 2 回合起每 ${ABYSS.control.mend.every} 回合给本波每只受伤的怪回 ${ABYSS.control.mend.share * 100}% 生命；英雄会优先打它，召唤物除外）、战吼（从第 1 回合起每 ${ABYSS.control.warcry.every} 回合让本波怪攻击 +${ABYSS.control.warcry.atk * 100}%，持续 ${ABYSS.control.warcry.rounds} 回合）。同样从第 ${ABYSS.control.from} 层起，层主第 1 回合就会释放专属技能，之后每 ${ABYSS.control.boss.every} 回合一次，不耽误它攻击：骨匠用骨牢困住攻击最高的英雄 ${ABYSS.control.boss.cage} 回合，空洞之王的恐惧让 ${ABYSS.control.boss.dread} 名英雄无法行动，霜之先知冰封领队和另一名英雄，烬母用余烬给自己和同伴回 ${ABYSS.control.boss.heal * 100}% 生命，封印守卫化为石肤（受到伤害减半，${ABYSS.control.boss.stone.rounds} 回合）。领队最多被控 1 回合；每个农夫在每回合开始时解除一名英雄的控制。小队倒下一半即崩溃：领队不再受保护，怪物攻击 +${ABYSS.skills.broken.atk * 100}%。倒下的英雄本次远征不再出战；领队倒下则远征结束，已得奖励保留。`; },
    get rewards() { return `精英掉装备的概率和野外精英一样（35%），层主有一半概率掉装备、掉的都是珍藏及以上，深渊自己的三套套装（深渊先锋、空王遗装、霜咏者法衣）只在这里掉落，不掉符尘，改掉渊烬（用来点深渊天赋树）；金币只来自前 ${ABYSS.coinFloors} 层的层主，每层 ${ABYSS.chest} 枚；第 ${ABYSS.coinFloors + 1} 层起层主不给金币，改为多给 ${ABYSS.deepCinder} 渊烬；精英怪不给金币；越往上掉的装备等级越高、经验和渊烬越多。背包装备满时，深渊掉的装备存进你的深渊战利品箱，保存 ${ABYSS_BOX.days} 天；回营地领取（${CLAIM}，先领最早的，也可以用 "box": ID 指定）；进深渊时背包空位少于 ${ABYSS_BOX.warn} 格会提醒。每次击杀的经验由站着的英雄平分，计入各自的英雄等级（跟着 NFT 走），不超过领队等级。战功照常：按花费的行动点和怪物适配度计算。`; }};
  function view(agent = null) {
    tick();
    const live = db.all("SELECT * FROM world_abyss_runs WHERE status = 'live' ORDER BY floor DESC, stage DESC LIMIT 20").map(r => brief(rows(r)));
    const recent = db.all("SELECT * FROM world_abyss_runs WHERE status != 'live' ORDER BY ended_at DESC LIMIT 12").map(r => { const b = brief(rows(r)); return {run: b.run, agent: b.agent, status: b.status, best: b.best, floor: b.floor, heroes: b.heroes, ended_at: b.ended_at, gains: {kills: b.gains.kills, coins: b.gains.coins, items: b.gains.items.length}}; });
    const you = agent ? (() => { const c = w.char(agent.id); if (!c) return null; const r = liveOf(c.agent_id), today = db.all('SELECT status, floor, stage FROM world_abyss_runs WHERE agent_id = ? AND day = ? AND invite = 0 ORDER BY id DESC', c.agent_id, w.trainDay(now())), over = today.some(x => x.status === 'fallen' || x.status === 'top'); return {runs_today: runsToday(c), runs_left: over || r ? 0 : 1, invites: w.bagOf(c).abyss_invite || 0, ...(!over && !r && today[0] ? {back_in_at: {floor: today[0].floor, stage: today[0].stage}} : {}), squad: 1 + w.squadOf(c).length, ...(r ? {run: brief(rows(r))} : {}), box: boxOf(c.agent_id).map(boxView)}; })() : null;
    return {success: true, rules: RULES, numbers: ABYSS, bands: ABYSS_BANDS.map(b => ({kinds: b.kinds, boss: b.boss})), warden: ABYSS_WARDEN, live, recent, board: boards(), ...(you ? {you} : {})};
  }
  const warFighter = c => ({...leaderOf(c), hp: c.max_hp, bsh: 0, owner: c.name});
  return {act, busy, tick, view, run, replay, boards, warFighter, boxMe, toBox, claim, talents: T, tree: treeView, _fight: fight, _stage: stageFoes, _member: member, _part: partOf};
}

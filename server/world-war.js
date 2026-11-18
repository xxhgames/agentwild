import {GUARD, MYTHIC_FX, drainOf, leechOf} from './world-items.js';
import {PATHS, RUIN} from './world-classes.js';

const MIN = 60_000;

export const TRIBE_WAR = {
  deposit: 500,
  peace: 3 * 24 * 60 * MIN,
  prepare: 24 * 60 * MIN,
  cooldown: 48 * 60 * MIN,
  stance: 24 * 60 * MIN,
  loot: {share: 0.3, keep: {1: 0.25, 2: 0.45, 3: 0.65}},
  rounds: 200,
  critDmg: 1.6,
  tower: {hp: {1: 200, 2: 260, 3: 340}, atk: {1: 16, 2: 22, 3: 28}, def: {1: 3, 2: 5, 3: 8}, shots: 1, draw: 1},
  underdog: {from: 2, per: 0.08, most: 0.8},
  infamy: {days: 3, most: 9, reach: 6, every: 1 * MIN, perDay: 100},
};

export const DUEL = {expires: 24 * 60 * MIN, most: 100_000};

export function battle(a, d, towers, random, {underdog = true, tie = 'd', log = null} = {}) {
  const T = TRIBE_WAR;
  const avg = list => (list.length ? list.reduce((n, x) => n + (x.lvl || 1), 0) / list.length : 0), U = T.underdog;
  const buff = underdog && d.length && a.length ? Math.min(U.most, Math.max(0, avg(a) - avg(d) - U.from) * U.per) : 0;
  const lift = x => (buff ? {...x, hp: Math.round(x.hp * (1 + buff)), max: Math.round(x.max * (1 + buff)), atk: x.atk * (1 + buff)} : x);
  const units = [...a.map(x => ({...x, side: 'a'})), ...d.map(x => ({...lift(x), side: 'd'})),
    ...towers.map(t => { const l = T.tower.hp[t.lvl] ? t.lvl : 1; return {tower: t.id, owner: 'tower', name: 'tower', lvl: l, side: 'd', hp: T.tower.hp[l], max: T.tower.hp[l], atk: T.tower.atk[l], def: T.tower.def[l], part: {}}; })];
  for (const x of units) {
    if (x.powers?.includes('fumble')) x.critDmg = (x.critDmg || T.critDmg) - MYTHIC_FX.fumble.critDmg + MYTHIC_FX.fumble.battle;
    if (x.powers?.includes('bramble') && x.thorns) { const rb = x.relic?.bramble ?? 1; x.thorns *= (1 + MYTHIC_FX.bramble.battle * rb) / (1 + rb); }
  }
  for (const x of units) { x.hp = Math.max(1, x.hp); x.dealt = 0; x.kills = 0; x.up = true; x.struck = 0; x.bleed = null; x.ward = Math.round(x.max * (x.barrier || 0)); }
  const standing = side => units.filter(x => x.up && x.side === side);
  const weight = x => (x.tower ? T.tower.draw : 1);
  const target = foes => {
    let at = random() * foes.reduce((n, x) => n + weight(x), 0);
    for (const x of foes) { at -= weight(x); if (at <= 0) return x; }
    return foes.at(-1);
  };
  const idx = new Map(units.map((x, i) => [x, i]));
  let r = 0, last = null;
  const note = e => { if (log) { last = e; log.push(e); } };
  const strike = (x, y, raw, pierce = false, answer = true, crit = false) => {
    if (y.dodge && !y.tower && random() < y.dodge) {
      note({r: r + 1, a: idx.get(x), t: idx.get(y), d: 0, m: 1, ...(answer ? {} : {p: 1}), h: y.hp, s: Math.round(x.hp)});
      if (answer && y.riposte && y.up) strike(y, x, y.atk * y.riposte, false, false);
      return 0;
    }
    let d = Math.max(1, Math.round(raw * (0.85 + 0.3 * random()) - y.def * (pierce ? 0 : 0.6)));
    const blocked = !!y.block && random() < y.block;
    if (blocked) d = Math.max(1, Math.round(d * GUARD.blockCut));
    if (y.lastditch && y.hp < y.max * GUARD.low) d = Math.max(1, Math.round(d * (1 - y.lastditch)));
    if (y.bsh > 0) { const s = Math.min(y.bsh, d); y.bsh -= s; d -= s; }
    if (y.ward) { const s = Math.min(y.ward, d); y.ward -= s; d -= s; }
    y.hp = Math.max(0, y.hp - d);
    x.dealt += d;
    if (y.thorns && !x.tower) { const back = Math.round(d * y.thorns); x.hp = Math.max(0, x.hp - back); y.dealt += back; if (!x.hp && x.up) { x.up = false; y.kills++; } }
    if (!y.hp && y.up) { y.up = false; x.kills++; }
    note({r: r + 1, a: idx.get(x), t: idx.get(y), d, ...(crit ? {c: 1} : {}), ...(blocked ? {b: 1} : {}), ...(answer ? {} : {p: 1}), h: Math.round(y.hp), s: Math.round(x.hp)});
    if (blocked && answer && y.up && y.riposte && x.up) strike(y, x, y.atk * y.riposte, false, false);
    return d;
  };
  for (; r < T.rounds && standing('a').length && standing('d').length; r++) {
    const order = units.filter(x => x.up).map(x => [random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    for (const x of order) {
      if (!x.up) continue;
      const foes = standing(x.side === 'a' ? 'd' : 'a');
      if (!foes.length) break;
      if (x.tower) { for (let i = 0; i < T.tower.shots && foes.some(y => y.up); i++) strike(x, target(foes.filter(y => y.up)), x.atk); continue; }
      const pool = 1 + (x.inc || 0), more = (x.struck++ ? 0 : x.opening || 0) + (x.hp >= x.max ? x.pristine || 0 : 0);
      const y = target(foes), crit = random() < (x.crit || 0), mark = log?.length ?? 0, h0 = y.hp, d = strike(x, y, x.atk * (pool + more) / pool * (crit ? x.critDmg || T.critDmg : 1), false, true, crit);
      if (crit && x.lacerate && d > 0 && y.up) y.bleed = {per: Math.max(1, Math.round(d * x.lacerate)), left: GUARD.bleed, by: x};
      const dr = x.drain ? drainOf(h0 - y.hp, x.drain, x.max) : 0, heal = dr + (x.powers?.includes('leech') ? leechOf(h0 - y.hp, x.max) : 0);
      const over = x.bloodShield && dr > 0 && x.up ? Math.max(0, Math.min(dr, x.hp + heal - x.max)) + Math.round(dr * PATHS.bloodfeast.fx.feed) : 0;
      if (heal && x.up) { x.hp = Math.min(x.max, x.hp + heal); if (log?.[mark]) Object.assign(log[mark], {l: heal, s: Math.round(x.hp)}); }
      if (over > 0) x.bsh = Math.min(Math.round(x.max * x.bloodShield), (x.bsh || 0) + over);
      if (x.ghost && d > 0 && x.up && y.up && random() < x.ghost.p) {
        let gd = Math.max(1, Math.round(x.ghost.atk * (0.85 + 0.3 * random()) - y.def * 0.6)) + Math.round(d * RUIN.strike);
        if (y.bsh > 0) { const s = Math.min(y.bsh, gd); y.bsh -= s; gd -= s; }
        if (y.ward) { const s = Math.min(y.ward, gd); y.ward -= s; gd -= s; }
        y.hp = Math.max(0, y.hp - gd); x.dealt += gd;
        if (!y.hp && y.up) { y.up = false; x.kills++; }
        note({r: r + 1, a: idx.get(x), t: idx.get(y), d: gd, gh: 1 + x.ghost.grade, h: Math.round(y.hp), s: Math.round(x.hp)});
      }
    }
    for (const x of units) {
      if (x.up && x.bleed?.left > 0) { x.bleed.left--; const d = Math.min(x.hp, x.bleed.per); x.hp -= d; x.bleed.by.dealt += d; if (!x.hp) { x.up = false; x.bleed.by.kills++; } note({r: r + 1, k: 'bleed', t: idx.get(x), d, h: Math.round(x.hp)}); }
      if (x.up && x.regen && x.hp < x.max) { x.hp = Math.min(x.max, x.hp + Math.round(x.regen)); note({r: r + 1, k: 'regen', t: idx.get(x), h: Math.round(x.hp)}); }
    }
  }
  const dealt = s => units.filter(x => x.side === s).reduce((n, x) => n + x.dealt, 0);
  const upA = standing('a').length > 0, upD = standing('d').length > 0;
  const byDealt = () => (dealt('a') > dealt('d') ? 'a' : dealt('d') > dealt('a') ? 'd' : random() < 0.5 ? 'a' : 'd');
  const winner = tie === 'dealt' && upA === upD ? byDealt() : !upA ? 'd' : !upD ? 'a' : 'd';
  const sideOf = s => {
    const list = units.filter(x => x.side === s), by = new Map();
    for (const x of list) { const o = by.get(x.owner) ?? {name: x.owner, fighters: 0, standing: 0, dealt: 0, kills: 0}; o.fighters++; if (x.up) o.standing++; o.dealt += x.dealt; o.kills += x.kills; by.set(x.owner, o); }
    return {fighters: list.length, standing: list.filter(x => x.up).length, dealt: list.reduce((n, x) => n + x.dealt, 0), by: [...by.values()].sort((p, q) => q.dealt - p.dealt)};
  };
  return {winner, rounds: r, a: sideOf('a'), d: sideOf('d'), buff: Math.round(buff * 100) / 100};
}

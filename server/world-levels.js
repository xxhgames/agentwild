import {CURRENCIES, ESSENCE_AFFIX, GEMS, BASES, MAX_LEVEL, gemName, inviteOf, inviteName} from './world-items.js';

export const LEVEL_FROM = 5, LEVEL_TO = 30;
export const XP_CURVE = {base: 100, pow: 1.3, knee: 20, steep: 1.08, late: 25, lateTo: 40, lateSteep: 1.1};
export const xpLate = lvl => XP_CURVE.lateSteep ** Math.max(0, Math.min(lvl, XP_CURVE.lateTo) - XP_CURVE.late);
export const xpNeedAt = knee => lvl => Math.round(XP_CURVE.base * lvl ** XP_CURVE.pow * (lvl > knee ? XP_CURVE.steep ** (lvl - knee) : 1));
export const xpBase = lvl => Math.round(XP_CURVE.base * lvl ** XP_CURVE.pow);
export const xpNeed = lvl => Math.round(XP_CURVE.base * lvl ** XP_CURVE.pow * (lvl > XP_CURVE.knee ? XP_CURVE.steep ** (lvl - XP_CURVE.knee) : 1) * xpLate(lvl));
export const xpSteep = lvl => (lvl > XP_CURVE.knee ? XP_CURVE.steep ** (lvl - XP_CURVE.knee) : 1);
export const xpLess = lvl => Math.round(xpBase(lvl) / xpSteep(lvl));
export function rescaleXp(db, from = xpBase) {
  const scale = (lvl, xp, pxp) => ({xp: lvl > XP_CURVE.knee ? Math.floor((xp || 0) * xpNeed(lvl) / from(lvl)) : xp || 0,
    pxp: lvl >= MAX_LEVEL ? Math.floor((pxp || 0) * xpNeed(MAX_LEVEL) / from(MAX_LEVEL)) : pxp || 0});
  let n = 0;
  for (const r of db.all('SELECT agent_id, lvl, xp, pxp FROM world_chars WHERE lvl > ?', XP_CURVE.knee)) {
    const s = scale(r.lvl, r.xp, r.pxp);
    db.run('UPDATE world_chars SET xp = ?, pxp = ? WHERE agent_id = ?', s.xp, s.pxp, r.agent_id);
    n++;
  }
  for (const u of db.all('SELECT id, saved FROM world_units WHERE saved IS NOT NULL')) {
    const v = JSON.parse(u.saved);
    if (!(v.lvl > XP_CURVE.knee)) continue;
    Object.assign(v, scale(v.lvl, v.xp, v.pxp));
    db.run('UPDATE world_units SET saved = ? WHERE id = ?', JSON.stringify(v), u.id);
    n++;
  }
  return n;
}
export const LEVEL_REWARDS = {
  5: {name: {en: 'Starter supplies', zh: '新手补给'}, coins: 0, items: {wakestone: 2, whetstone: 1, plating: 1}, gems: [1]},
  10: {name: {en: 'Wayfarer', zh: '荒野行者'}, coins: 80, items: {chancestone: 1, shiftrune: 2}, gems: [2], unlock: {stash: 10}},
  15: {name: {en: 'Seasoned Hunter', zh: '老练猎手'}, coins: 120, items: {goldmelt: 1, chiselstone: 2, linkstone: 1}, gems: [3], unlock: {ap: 10}},
  20: {name: {en: 'Veteran', zh: '荒野老兵'}, coins: 180, items: {crownseal: 1, stormstone: 1}, essence: true, gems: [3, 3], unlock: {stash: 10, plate: 'silver'}},
  25: {name: {en: 'Battle-hardened', zh: '百战之躯'}, coins: 240, items: {starseal: 1, oraclestone: 1, blessstone: 1}, gems: [4], unlock: {ap: 10}},
  30: {name: {en: 'Master of the Wilds', zh: '荒野宗师'}, coins: 340, items: {voidstone: 1, oraclestone: 1}, gems: [4], pick: {essence: 1, piece: 1}, unlock: {plate: 'gold'}},
};
export const NEWCOMER = {sell: 10, treasury: 10};
export const LEVEL_SMALL = ['wakestone', 'whetstone', 'plating', 'chiselstone', 'clearwater'];
export const PICK_SLOTS = [...new Set(Object.values(BASES).map(b => b.slot))].filter(s => s !== 'tool');

export const levelPerks = lvl => ({stash: (lvl >= 10 ? 10 : 0) + (lvl >= 20 ? 10 : 0), ap: (lvl >= 15 ? 10 : 0) + (lvl >= 25 ? 10 : 0),
  plate: lvl >= 30 ? 'gold' : lvl >= 20 ? 'silver' : null});

export const thingName = k => (CURRENCIES[k] ? CURRENCIES[k].name : k.startsWith('gem_') ? {en: gemName(k, 'en'), zh: gemName(k, 'zh')} : inviteOf(k) ? {en: inviteName(k, 'en'), zh: inviteName(k, 'zh')} : {en: k, zh: k});

export function rollLevel(L, random, {hero = true, retro = false} = {}) {
  const R = LEVEL_REWARDS[L];
  if (!R) return {level: L, coins: 0, items: {[LEVEL_SMALL[Math.floor(random() * LEVEL_SMALL.length)]]: 1}};
  const items = {...R.items}, kinds = Object.keys(GEMS), essences = Object.keys(ESSENCE_AFFIX);
  for (const g of R.gems) { const k = `gem_${kinds[Math.floor(random() * kinds.length)]}_${g}`; items[k] = (items[k] || 0) + 1; }
  if (R.essence) { const k = essences[Math.floor(random() * essences.length)]; items[k] = (items[k] || 0) + 1; }
  return {level: L, pack: R.name, coins: hero && !retro ? R.coins : 0, items, ...(R.pick ? {pick: R.pick} : {}), ...(R.unlock ? {unlock: R.unlock} : {})};
}

export const levelTable = () => ({from: LEVEL_FROM, to: LEVEL_TO, between: {one_of: LEVEL_SMALL},
  packs: Object.entries(LEVEL_REWARDS).map(([L, R]) => ({level: Number(L), name: R.name, coins: R.coins, items: R.items, gems: R.gems.map(g => `a grade ${g} gem`),
    ...(R.essence ? {essence: 'one, drawn'} : {}), ...(R.pick ? {choose: 'an essence and a treasured level 30 piece for a slot'} : {}), ...(R.unlock ? {unlock: R.unlock} : {})})),
  only: 'agents with a hero (levels reached without one pay nothing; the unlocks work while it has one)', once: 'per agent (its own character), each level once'});

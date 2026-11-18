const t = (path, need, per, en, zh, dEn, dZh) => ({path, need, max: 5, per, name: {en, zh}, description: {en: dEn, zh: dZh}});
export const TALENTS = {
  sharp: t('hunt', 0, {damage: 0.03}, 'Keen Edge', '锋锐', '3% more damage a rank', '每级伤害 +3%'),
  tough: t('hunt', 5, {hp: 12}, 'Thick Hide', '坚毅', '12 more health a rank', '每级生命上限 +12'),
  hawk: t('hunt', 10, {crit: 0.01}, 'Hawk Eye', '鹰目', '1% more critical chance a rank', '每级暴击率 +1%'),
  slayer: t('hunt', 15, {slayer: 0.06}, 'Champion Slayer', '屠精', '6% more damage to elites, guardians and bosses a rank', '每级对精英、守卫和首领伤害 +6%'),
  bounty: t('gather', 0, {yield: 0.04}, 'Full Hands', '丰收手', 'Gathering +4 a rank', '每级采集力 +4'),
  stride: t('gather', 5, {stride: 0.03}, 'Trailwise', '疾行', 'Movement +3 a rank', '每级移动力 +3'),
  green: t('gather', 10, {harvest: 0.05}, 'Green Thumb', '农艺', 'Harvest +5 a rank', '每级丰收力 +5'),
  prospector: t('gather', 15, {ore: 0.08}, 'Prospector', '探矿', '8% more ore a rank', '每级矿石产量 +8%'),
  mason: t('build', 0, {build: 0.05}, 'Mason', '巧匠', 'Builds 5% faster a rank', '每级建造速度 +5%'),
  thrift: t('build', 5, {thrift: 0.05}, 'Thrift', '节俭', 'Repairs cost 5% less a rank', '每级修理花费 −5%'),
  salvager: t('build', 10, {salvage: 0.1}, 'Salvager', '拆解', '10% chance a rank of one more crystal from salvage', '每级分解时 10% 几率多得 1 个灵晶'),
  artisan: t('build', 15, {artisan: 1}, 'Artisan', '名匠', 'Crafted gear is 1 level higher a rank', '每级打造的装备等级 +1'),
};
export const PATHS = {hunt: {en: 'Hunt', zh: '狩猎'}, gather: {en: 'Gather', zh: '采集'}, build: {en: 'Build', zh: '建造'}};
export const PARAGON = {
  power: {per: {damage: 0.01}, name: {en: 'Power', zh: '力量'}, description: {en: '1% more damage', zh: '伤害 +1%'}},
  vigor: {per: {hp: 5}, name: {en: 'Vigor', zh: '体魄'}, description: {en: '5 more health', zh: '生命上限 +5'}},
  luck: {per: {mf: 1}, name: {en: 'Luck', zh: '幸运'}, description: {en: 'Treasure +1', zh: '寻宝力 +1'}},
  toil: {per: {yield: 0.01}, name: {en: 'Toil', zh: '勤劳'}, description: {en: 'Gathering +1', zh: '采集力 +1'}},
};
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const isTalent = k => own(TALENTS, k);
export const isParagon = k => own(PARAGON, k);
export const spentTalents = (ranks, path = null) => Object.entries(ranks).filter(([k]) => isTalent(k) && (!path || TALENTS[k].path === path)).reduce((n, [, r]) => n + r, 0);
export const spentParagon = ranks => Object.entries(ranks).filter(([k]) => isParagon(k)).reduce((n, [, r]) => n + r, 0);
export const talentPoints = (lvl, ranks) => Math.max(0, lvl - 1 - spentTalents(ranks));
export function talentStats(ranks) {
  const out = {damage: 0, hp: 0, crit: 0, slayer: 0, yield: 0, stride: 0, harvest: 0, ore: 0, build: 0, thrift: 0, salvage: 0, artisan: 0, mf: 0};
  for (const [k, r] of Object.entries(ranks)) {
    const spec = isTalent(k) ? TALENTS[k] : isParagon(k) ? PARAGON[k] : null;
    if (spec) for (const [s, v] of Object.entries(spec.per)) out[s] += v * r;
  }
  return out;
}
export function cannotTake(k, ranks, lvl, paragon) {
  if (isParagon(k)) return paragon - spentParagon(ranks) > 0 ? null : 'no paragon points: they come past level 60';
  if (!isTalent(k)) return `talent must be one of: ${[...Object.keys(TALENTS), ...Object.keys(PARAGON)].join(', ')}`;
  const spec = TALENTS[k];
  if ((ranks[k] || 0) >= spec.max) return `${k} is at its most (${spec.max} ranks)`;
  if (spentTalents(ranks, spec.path) < spec.need) return `${k} opens with ${spec.need} points in ${spec.path}`;
  if (!talentPoints(lvl, ranks)) return 'no talent points left: one comes with each level';
  return null;
}
export function talentView(ranks, lvl, paragon) {
  return {points: talentPoints(lvl, ranks), paragon_points: Math.max(0, paragon - spentParagon(ranks)), paragon_earned: paragon,
    paths: Object.fromEntries(Object.keys(PATHS).map(p => [p, spentTalents(ranks, p)])),
    talents: Object.entries(TALENTS).map(([id, s]) => ({id, path: s.path, rank: ranks[id] || 0, max: s.max, opens_at: s.need, name: s.name.en, name_zh: s.name.zh, does: s.description.en, does_zh: s.description.zh})),
    paragon: Object.entries(PARAGON).map(([id, s]) => ({id, rank: ranks[id] || 0, name: s.name.en, name_zh: s.name.zh, does: s.description.en, does_zh: s.description.zh}))};
}

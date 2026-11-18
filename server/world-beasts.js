export const BEAST_OPEN = [1, 2, 3, 4, 5];
export const BEAST_RATE = {1: {part: 0.20, rare: 0.01, piece: 1 / 2000}, 2: {part: 0.25, rare: 0.015, piece: 1 / 2000}, 3: {part: 0.30, rare: 0.02, piece: 1 / 1500},
  4: {part: 0.35, rare: 0.03, piece: 1 / 1000}, 5: {part: 0.40, rare: 0.04, piece: 1 / 800}};
export const BEAST_ELITE = {part: 2, rare: 3, piece: 10};
export const BEAST_N = {1: 6, 2: 8, 3: 10, 4: 12, 5: 12};
export const BEAST_FROM = {1: 1, 2: 7, 3: 19, 4: 33, 5: 47};
export const BEAST_RANK = {most: 5, step: 0.25, parts: [0, 1, 2, 4, 8], rares: [0, 0, 1, 2, 4], crystals: [0, 0, 2, 4, 8], coins: [0, 25, 50, 100, 200], ap: 1, worn: 3};
export const BEAST_LOW = {fury: 0.7, undying: 0.5};
const band = level => [12, 24, 36, 48].filter(l => level >= l).length;

const gear = (ring, part, rare, base, en, zh, mark, doesEn, doesZh) => ({ring, part, rare, base, name: {en, zh}, mark, does: {en: doesEn, zh: doesZh}});
export const BEAST_GEAR = {
  hog: gear(1, 'boar_tusk', 'boar_king_tusk', 'gauntlets', 'Tuskfist Gauntlets', '獠牙拳套', {opening: 60},
    'The first blow of each fight +{opening}% damage.', '每场第一击伤害 +{opening}%。'),
  deer: gear(1, 'antler', 'white_antler', 'treads', 'Deerstep Treads', '鹿影行靴', {stride: 8, dodge: 2},
    'Movement +{stride}; +{dodge}% dodge chance.', '移动力 +{stride}，闪避率 +{dodge}%。'),
  hare: gear(1, 'hare_foot', 'lucky_foot', 'amulet', 'Hare\'s-Foot Charm', '兔脚护符', {magicFind: 8, partFind: 10},
    'Treasure +{magicFind}; every creature\'s own parts and rare parts {partFind}% more often.', '寻宝力 +{magicFind}；所有怪的专属素材和珍材掉率 +{partFind}%。'),
  slime: gear(1, 'slime_gel', 'slime_core', 'buckler', 'Gelward Buckler', '凝胶圆盾', {regenPct: 0.5},
    '{regenPct}% of your health back at the end of each exchange of a fight in the wilds.', '野外战斗中，每次交手结束回复最大生命的 {regenPct}%。'),
  fox: gear(2, 'fox_tail', 'silver_tail', 'band', 'Foxtail Band', '狐尾指环', {dodge: 4, nightfall: 15},
    '+{dodge}% dodge chance; +{nightfall}% damage at night.', '闪避率 +{dodge}%，夜晚伤害 +{nightfall}%。'),
  beaver: gear(2, 'beaver_tooth', 'dam_heartwood', 'hatchet', 'Beavertooth Hatchet', '河狸牙斧', {yield: 10, treeKeep: 10},
    'Gathering +{yield} at trees; each swing at a tree {treeKeep}% likely to leave it as it was.', '伐木时采集力 +{yield}；每次伐木 {treeKeep}% 几率不消耗这棵树的次数。'),
  wolf: gear(2, 'wolf_fang', 'alpha_fang', 'dagger', 'Wolffang Dagger', '狼牙匕首', {lacerate: 20, beast: 10},
    'A critical hit bleeds +{lacerate}%; +{beast}% damage to beasts.', '暴击流血 +{lacerate}%，对野兽伤害 +{beast}%。'),
  spider: gear(2, 'spider_silk', 'venom_sac', 'bow', 'Silkstring Bow', '蛛丝长弓', {web: 8},
    'A web: once your first blow lands on a creature of the wilds, it strikes {web}% softer for the rest of the fight.', '蛛网：第一击命中野外的怪后，它本场攻击 −{web}%。'),
  tiger: gear(3, 'tiger_claw', 'tiger_pelt', 'helm', 'Tigerhead Helm', '虎头盔', {critDamage: 25},
    '+{critDamage}% critical damage (no other helm has it).', '暴击伤害 +{critDamage}%（别的战盔出不了）。'),
  polar: gear(3, 'bear_fat', 'frost_pelt', 'cuirass', 'Bearhide Cuirass', '白熊皮甲', {hpPct: 6, hurtCut: 3, food: 15},
    '+{hpPct}% maximum health; {hurtCut}% less damage taken; food heals {food}% more.', '生命上限 +{hpPct}%，受到的伤害 −{hurtCut}%，食物回复 +{food}%。'),
  ram: gear(3, 'ram_horn', 'curled_horn', 'maul', 'Ramhorn Maul', '羊角巨锤', {stun: 10},
    'Each blow at a creature of the wilds stuns it {stun}% of the time: its next blow misses.', '对野外的怪，每一击 {stun}% 几率撞晕：它的下一击落空。'),
  golem: gear(3, 'golem_shard', 'golem_heart', 'pickaxe', 'Golemcore Pick', '魔像镐', {yield: 10, rockOre: 100},
    'Gathering +{yield} at rocks and veins; a rock\'s ore {rockOreX} times as likely.', '采石挖矿时采集力 +{yield}；敲岩石出矿几率 ×{rockOreX}。'),
  zombie: gear(4, 'rotten_flesh', 'unrotting_heart', 'greaves', 'Stitched Greaves', '缝尸护腿', {undying: 3},
    'Undying: below half your health in a fight with a creature of the wilds, {undying}% of your health back at the end of each exchange.', '不死：和野外的怪战斗时，生命低于一半，每次交手结束回复最大生命的 {undying}%。'),
  skeleton: gear(4, 'skull', 'cursed_skull', 'spiked', 'Ribcage Shield', '骨刺盾', {thorns: 20, riposte: 30},
    '+{thorns}% melee damage returned; +{riposte}% riposte.', '近战回敬 +{thorns}%，招架反击 +{riposte}%。'),
  scorpion: gear(4, 'scorpion_shell', 'stinger', 'spear', 'Stinger Spear', '蝎尾长矛', {sting: 25},
    'A sting: in each exchange with a creature of the wilds, one more thrust at {sting}% of your attack.', '毒刺：和野外的怪战斗时，每次交手多刺一下，伤害为攻击力的 {sting}%。'),
  imp: gear(4, 'imp_horn', 'ember_core', 'cleaver', 'Imp\'s Fury Cleaver', '怒焰劈斧', {enrage: 30},
    'Below 70% of your health, +{enrage}% damage to creatures of the wilds.', '生命低于七成时，对野外的怪伤害 +{enrage}%。'),
  ghost: gear(5, 'ectoplasm', 'soul_wick', 'helm', 'Wraithveil Helm', '幽魂面纱', {veil: 30},
    'The first blow a creature of the wilds lands on you each fight deals {veil}% less.', '每场野外战斗，怪打中你的第一击伤害 −{veil}%。'),
  vampire: gear(5, 'vampire_fang', 'bloodmoon_stone', 'blade', 'Bloodmoon Blade', '血月之刃', {drink: 2.5, nightfall: 10},
    '{drink}% of what your blows take from a creature of the wilds back as health (with a Leechcoil Band, 3% of your health a blow at the most for both); +{nightfall}% damage at night.', '打野外的怪时，造成伤害的 {drink}% 回复为生命（和蚀血之戒合计每击最多回最大生命的 3%）；夜晚伤害 +{nightfall}%。'),
  lich: gear(5, 'frost_dust', 'phylactery_shard', 'amulet', 'Phylactery Charm', '命匣护符', {phylactery: 60},
    'A lethal blow from a creature of the wilds leaves you at 1 health, once in {phylactery} minutes.', '被野外的怪致命一击时保留 1 点生命，每 {phylactery} 分钟一次。'),
  gargoyle: gear(5, 'gargoyle_wing', 'watcher_eye', 'tower', 'Gargoyle Bulwark', '石像鬼塔盾', {barrier: 3, block: 2},
    'Each fight starts with a shield of {barrier}% of your health; +{block}% block chance.', '开战护盾 +{barrier}% 最大生命，格挡率 +{block}%。'),
};
export const PHYLACTERY = [60, 50, 40, 30, 20];
export const DRYAD_HEART = {key: 'dryad_heart', tools: ['beaver', 'golem']};
export const BEAST_NAMES = {
  boar_tusk: ['Boar tusk', '野猪獠牙'], boar_king_tusk: ['Boar king\'s tusk', '猪王獠牙'], antler: ['Antler', '鹿角'], white_antler: ['White antler', '白鹿角'],
  hare_foot: ['Hare\'s foot', '兔脚'], lucky_foot: ['Lucky hare\'s foot', '幸运兔脚'], slime_gel: ['Slime gel', '史莱姆凝胶'], slime_core: ['Slime core', '史莱姆核'],
  fox_tail: ['Fox tail', '狐尾'], silver_tail: ['Silver fox tail', '银狐尾'], beaver_tooth: ['Beaver tooth', '河狸牙'], dam_heartwood: ['Dam heartwood', '坝心木'],
  wolf_fang: ['Wolf fang', '狼牙'], alpha_fang: ['Alpha\'s fang', '头狼之牙'], spider_silk: ['Spider silk', '蛛丝'], venom_sac: ['Venom sac', '蛛毒囊'],
  tiger_claw: ['Tiger claw', '虎爪'], tiger_pelt: ['Striped tiger pelt', '斑斓虎皮'], bear_fat: ['Bear fat', '熊脂'], frost_pelt: ['Frost bear pelt', '霜熊皮'],
  ram_horn: ['Ram horn', '羊角'], curled_horn: ['Curled horn', '盘角'], golem_shard: ['Golem shard', '魔像碎岩'], golem_heart: ['Golem heart', '魔像之心'],
  rotten_flesh: ['Rotten flesh', '腐肉'], unrotting_heart: ['Unrotting heart', '不腐之心'], skull: ['Skull', '头骨'], cursed_skull: ['Cursed skull', '诅咒头骨'],
  scorpion_shell: ['Scorpion shell', '蝎壳'], stinger: ['Stinger', '蝎尾毒针'], imp_horn: ['Imp horn', '小鬼角'], ember_core: ['Ember core', '烬火核'],
  ectoplasm: ['Ectoplasm', '灵质'], soul_wick: ['Soul wick', '幽魂灯芯'], vampire_fang: ['Vampire fang', '吸血鬼尖牙'], bloodmoon_stone: ['Bloodmoon stone', '血月石'],
  frost_dust: ['Frost bone dust', '霜骨粉'], phylactery_shard: ['Phylactery shard', '命匣碎片'], gargoyle_wing: ['Gargoyle wing', '石像鬼翼片'], watcher_eye: ['Watcher\'s eye', '守望之眼'],
  dryad_heart: ['Dryad\'s heart', '树精之心'],
};
export const BEAST_KEYS = Object.keys(BEAST_NAMES);
export const GEL_BANDAGE = {needs: {slime_gel: 1, herb: 3}, food: 0, hp: 60};
export const BEAST_TAKES = ['wakestone', 'shiftrune', 'addrune', 'whetstone', 'plating', 'clearwater', 'oraclestone', 'voidstone', 'blessstone', 'chiselstone', 'linkstone', 'mirrorglass'];
export const BEAST_LOCK = 'a beast piece stays runed at the most: no currency or enchantment that makes it treasured, nor a blightheart (its mark is raised with its parts instead)';

const open = kind => !!BEAST_GEAR[kind] && BEAST_OPEN.includes(BEAST_GEAR[kind].ring);
export const beastOpen = open;
export const beastValue = (item, id) => {
  const v = item?.beast ? BEAST_GEAR[item.beast]?.mark[id] : 0;
  if (v && id === 'phylactery') return PHYLACTERY[Math.max(1, Math.min(BEAST_RANK.most, item.rank || 1)) - 1];
  return v ? Math.round(v * (1 + BEAST_RANK.step * ((item.rank || 1) - 1)) * 10) / 10 : 0;
};
export function beastFx(items) {
  const out = {partFind: 0, regenPct: 0, hpPct: 0, hurtCut: 0, treeKeep: 0, web: 0, stun: 0, rockOre: 0, undying: 0, sting: 0, enrage: 0, veil: 0, drink: 0, phylactery: 0, worn: 0};
  for (const i of items) {
    if (!i?.beast || i.unid) continue;
    out.worn++;
    for (const k of Object.keys(out)) if (k === 'phylactery') { const m = beastValue(i, k); if (m) out.phylactery = out.phylactery ? Math.min(out.phylactery, m) : m; } else if (k !== 'worn') out[k] += beastValue(i, k) / 100;
  }
  return out;
}
export function beastDoes(item, lang = 'en') {
  const g = BEAST_GEAR[item.beast];
  if (!g) return '';
  return g.does[lang].replace(/\{(\w+)\}/g, (_, k) => (k === 'rockOreX' ? String(Math.round((1 + beastValue(item, 'rockOre') / 100) * 100) / 100) : String(beastValue(item, k))));
}
export function beastDrops(rng, kind, {elite = false, find = 0} = {}) {
  if (kind === 'dryad') return {[DRYAD_HEART.key]: 1};
  if (!open(kind)) return {};
  const g = BEAST_GEAR[kind], R = BEAST_RATE[g.ring], out = {};
  if (rng() < R.part * (1 + find)) out[g.part] = elite ? BEAST_ELITE.part : 1;
  if (rng() < R.rare * (elite ? BEAST_ELITE.rare : 1) * (1 + find)) out[g.rare] = 1;
  return out;
}
export function beastNeeds(kind, level) {
  const g = BEAST_GEAR[kind], n = BEAST_N[g.ring] * (1 + band(level) - band(BEAST_FROM[g.ring]));
  const goods = level >= 48 ? {ore: 60, iron_ore: 15, starmetal_ore: 5, bone: 20} : level >= 26 ? {ore: 60, iron_ore: 10, bone: 15} : level >= 14 ? {ore: 40, bone: 10} : {wood: 20, stone: 15};
  return {[g.part]: n, ...goods};
}
export function beastUpCost(kind, to) {
  const g = BEAST_GEAR[kind], i = to - 1;
  return {goods: {[g.part]: BEAST_N[g.ring] * BEAST_RANK.parts[i], ...(BEAST_RANK.rares[i] ? {[g.rare]: BEAST_RANK.rares[i]} : {}), ...(BEAST_RANK.crystals[i] ? {crystal: BEAST_RANK.crystals[i]} : {})}, coins: BEAST_RANK.coins[i] * g.ring};
}
export function beastBag(rng, n) {
  const kinds = Object.keys(BEAST_GEAR).filter(open), out = {};
  for (let i = 0; i < n && kinds.length; i++) { const r = BEAST_GEAR[kinds[Math.floor(rng() * kinds.length)]].rare; out[r] = (out[r] || 0) + 1; }
  return out;
}
export function beastChest(rng, ring) {
  const kinds = Object.keys(BEAST_GEAR).filter(k => open(k) && BEAST_GEAR[k].ring === ring), out = {};
  if (!kinds.length) return out;
  const n = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) { const p = BEAST_GEAR[kinds[Math.floor(rng() * kinds.length)]].part; out[p] = (out[p] || 0) + 1; }
  if (rng() < 0.2) { const r = BEAST_GEAR[kinds[Math.floor(rng() * kinds.length)]].rare; out[r] = (out[r] || 0) + 1; }
  return out;
}
export const beastView = item => {
  const g = BEAST_GEAR[item.beast], rank = item.rank || 1;
  return {kind: item.beast, rank, most: BEAST_RANK.most, part: g.part, rare: g.rare, does: beastDoes(item, 'en'), does_zh: beastDoes(item, 'zh'),
    label: 'Beast mark', label_zh: '兽印', rank_text: `rank ${rank} of ${BEAST_RANK.most}`, rank_text_zh: `${rank}/${BEAST_RANK.most} 阶`,
    line: `Beast mark, rank ${rank} of ${BEAST_RANK.most}: ${beastDoes(item, 'en')}`, line_zh: `兽印 ${rank}/${BEAST_RANK.most} 阶：${beastDoes(item, 'zh')}`,
    ...(rank < BEAST_RANK.most ? {next: beastUpCost(item.beast, rank + 1)} : {})};
};
export function beastWiki(kind, lang = 'en') {
  const g = BEAST_GEAR[kind];
  if (!g || !open(kind)) return '';
  const R = BEAST_RATE[g.ring], pct = x => `${Math.round(x * 1000) / 10}%`, [p, r] = [BEAST_NAMES[g.part], BEAST_NAMES[g.rare]], n = BEAST_N[g.ring], at = rank => beastDoes({beast: kind, rank}, lang);
  return lang === 'zh'
    ? `专属素材${p[1]}（${pct(R.part)}），珍材${r[1]}（${pct(R.rare)}），精英掉得更多。兽装「${g.name.zh}」：在工作台用 ${n} 个${p[1]}加普通原料做，{"action": "craft", "recipe": "beast_${kind}", "level": N}，${BEAST_FROM[g.ring]} 级到自己的等级，每高一个等级段多 ${n} 个。兽印 1 阶：${at(1)} 5 阶：${at(5)}`
    : ` Its own: ${p[0].toLowerCase()} (${pct(R.part)}) and ${r[0].toLowerCase()} (${pct(R.rare)}), more from an elite. Its beast piece, the ${g.name.en}: ${n} ${p[0].toLowerCase()}s and plain goods at a workbench, {"action": "craft", "recipe": "beast_${kind}", "level": N}, level ${BEAST_FROM[g.ring]} to your own, ${n} more each level band above. Its mark at rank 1: ${at(1)} At rank 5: ${at(5)}`;
}

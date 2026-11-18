export const MAX_LEVEL = 60;
export const BASES = {
  blade: {slot: 'weapon', damage: 6, name: {en: 'Blade', zh: '刃'}},
  cleaver: {slot: 'weapon', damage: 10, name: {en: 'Cleaver', zh: '劈斧'}},
  spear: {slot: 'weapon', damage: 8, name: {en: 'Spear', zh: '长矛'}},
  bow: {slot: 'weapon', damage: 5.75, range: 3, twoHand: true, name: {en: 'Longbow', zh: '长弓'}},
  dagger: {slot: 'weapon', damage: 5, grants: {crit: 5}, name: {en: 'Dagger', zh: '匕首'}},
  maul: {slot: 'weapon', damage: 15, twoHand: true, name: {en: 'Maul', zh: '巨锤'}},
  helm: {slot: 'head', armor: 0.22, name: {en: 'Helm', zh: '战盔'}},
  cuirass: {slot: 'chest', armor: 0.38, name: {en: 'Cuirass', zh: '胸铠'}},
  greaves: {slot: 'legs', armor: 0.26, name: {en: 'Greaves', zh: '胫甲'}},
  treads: {slot: 'feet', armor: 0.14, name: {en: 'Treads', zh: '行靴'}},
  gauntlets: {slot: 'hands', armor: 0.12, name: {en: 'Gauntlets', zh: '护手'}},
  buckler: {slot: 'offhand', armor: 0.10, name: {en: 'Buckler', zh: '圆盾'}},
  kite: {slot: 'offhand', armor: 0.18, name: {en: 'Kite Shield', zh: '鸢盾'}},
  tower: {slot: 'offhand', armor: 0.30, name: {en: 'Tower Shield', zh: '塔盾'}},
  spiked: {slot: 'offhand', armor: 0.14, name: {en: 'Spiked Shield', zh: '刺盾'}},
  band: {slot: 'ring', jewel: true, grants: {magicFind: 5}, name: {en: 'Band', zh: '指环'}},
  amulet: {slot: 'amulet', jewel: true, grants: {xp: 5}, name: {en: 'Amulet', zh: '护符'}},
  hatchet: {slot: 'tool', does: 'wood', name: {en: 'Hatchet', zh: '伐木斧'}},
  pickaxe: {slot: 'tool', does: 'stone', name: {en: 'Pickaxe', zh: '矿镐'}},
  hoe: {slot: 'tool', does: 'farm', name: {en: 'Hoe', zh: '锄头'}},
};
export const SLOTS = ['weapon', 'offhand', 'head', 'chest', 'hands', 'legs', 'feet', 'ring', 'amulet', 'tool'];
export const twoHanded = base => !!BASES[base]?.twoHand;
export const RARITIES = [
  {key: 'plain', name: {en: 'Plain', zh: '凡品'}, color: '#d6d0c2', affixes: [0, 0]},
  {key: 'runed', name: {en: 'Runed', zh: '符刻'}, color: '#4fc3e8', affixes: [1, 2]},
  {key: 'treasured', name: {en: 'Treasured', zh: '珍藏'}, color: '#e8c547', affixes: [3, 4]},
  {key: 'mythic', name: {en: 'Mythic', zh: '神话'}, color: '#ff6b3d', affixes: [3, 3]},
  {key: 'set', name: {en: 'Set', zh: '套装'}, color: '#5fd06a', affixes: [2, 2]},
];
const W = ['blade', 'cleaver', 'spear', 'bow', 'dagger', 'maul'], A = ['helm', 'cuirass', 'gauntlets', 'greaves', 'treads'], T = ['hatchet', 'pickaxe', 'hoe'], J = ['band', 'amulet'], S = ['buckler', 'kite', 'tower', 'spiked'], ALL = [...W, ...A, ...S, ...T, ...J];
const BASE_WEIGHT = {buckler: 0.5, kite: 0.5, tower: 0.5, spiked: 0.5};
const affix = (id, bases, range, en, zh, wordEn, wordZh, side = 'prefix', extra = {}) => ({id, bases, range, name: {en, zh}, word: {en: wordEn, zh: wordZh}, side, ...extra});
import {CLASS_MATS, CLASS_SETS, DAISY, FINEFORGE, INFUSE, LUNA, REBASE, gemMore, infOf, ringsMost} from './world-classes.js';
import {BEAST_GEAR, BEAST_TAKES, BEAST_LOCK, BEAST_FROM, BEAST_RATE, BEAST_ELITE, BEAST_RANK, beastValue, beastView, beastOpen} from './world-beasts.js';
export const AFFIXES = Object.fromEntries([
  affix('damage', W, [8, 70], 'Damage %', '伤害%', 'Savage', '野蛮'),
  affix('crit', [...W, 'helm', 'gauntlets', ...J], [2, 10], 'Critical chance %', '暴击率%', 'of the Hawk', '鹰眼', 'suffix'),
  affix('critDamage', [...W, 'amulet'], [15, 90], 'Critical damage %', '暴击伤害%', 'Brutal', '残暴'),
  affix('beast', [...W, 'band'], [10, 45], 'Damage to beasts %', '对野兽伤害%', 'of the Hunter', '猎手', 'suffix'),
  affix('undead', [...W, 'band'], [10, 45], 'Damage to the undead %', '对亡灵伤害%', 'Hallowed', '圣洁'),
  affix('demon', [...W, 'band'], [10, 45], 'Damage to fiends %', '对魔物伤害%', 'of the Exorcist', '驱魔', 'suffix'),
  affix('armor', [...A, ...S], [0.4, 1.4], 'Armor', '护甲', 'Plated', '镶甲', 'prefix', {perLevel: true}),
  affix('hp', [...A, ...S, ...J], [6, 70], 'Maximum health', '生命上限', 'of the Bear', '巨熊', 'suffix'),
  affix('thorns', ['cuirass', 'greaves', ...S], [4, 30], 'Melee damage returned %', '近战回敬%', 'Barbed', '倒刺'),
  affix('stride', ['treads'], [5, 22], 'Movement', '移动力', 'of the Fox', '灵狐', 'suffix'),
  affix('food', [...A, ...S], [10, 45], 'Food healing %', '食物回复%', 'of the Hearth', '炉火', 'suffix'),
  affix('yield', T, [10, 55], 'Gathering', '采集力', 'Bountiful', '丰饶'),
  affix('harvest', ['hoe'], [10, 65], 'Harvest', '丰收力', 'of Plenty', '丰收', 'suffix'),
  affix('sturdy', ALL, [15, 90], 'Maximum durability %', '耐久上限%', 'Ironbound', '铁箍'),
  affix('magicFind', ALL, [4, 30], 'Treasure', '寻宝力', 'of the Magpie', '喜鹊', 'suffix'),
  affix('xp', ALL, [3, 18], 'Experience %', '经验%', 'of the Sage', '智者', 'suffix'),
  ...[['might', 'Might', '膂力', 'Hulking', '魁梧'], ['grit', 'Grit', '坚韧', 'Hale', '强健']].map(([id, en, zh, w, z]) => affix(id, ALL, [2, 18], en, zh, w, z, 'prefix', {group: 'attribute'})),
  affix('dodge', ['treads', 'gauntlets', 'band', 'buckler'], [2, 12], 'Dodge chance %', '闪避率%', 'of the Wisp', '幽影', 'suffix'),
  affix('block', ['cuirass', 'greaves', 'helm', ...S], [4, 20], 'Block chance %', '格挡率%', 'Bulwarked', '坚壁'),
  affix('regen', ['cuirass', 'amulet', 'band', ...S], [1, 25], 'Health per exchange', '每回合回血', 'of Renewal', '回春', 'suffix'),
  affix('barrier', ['cuirass', 'amulet', ...S], [4, 20], 'Fight-start shield %', '开战护盾%', 'Warded', '护佑'),
  affix('opening', [...W, 'gauntlets'], [15, 80], 'First blow damage %', '首击伤害%', 'Ambushing', '伏击'),
  affix('pristine', ['helm', 'amulet'], [8, 45], 'Damage at full health %', '满血伤害%', 'of the Unscathed', '无瑕', 'suffix'),
  affix('nightfall', [...W, 'band'], [8, 45], 'Damage at night %', '夜晚伤害%', 'of the Night', '夜行', 'suffix'),
  affix('lastditch', ['cuirass', 'greaves', ...S], [10, 40], 'Damage taken at low health −%', '低血减伤%', 'of Defiance', '背水', 'suffix'),
  affix('bloodrush', ['band', 'amulet'], [4, 20], 'Kill refund chance %', '击杀回点率%', 'Bloodrushing', '嗜战'),
  affix('lacerate', ['blade', 'dagger', 'spear'], [10, 40], 'Bleed on critical %', '暴击流血%', 'Lacerating', '撕裂'),
  affix('riposte', ['blade', 'spear', 'gauntlets', ...S], [20, 80], 'Riposte %', '招架反击%', 'of the Riposte', '招架', 'suffix'),
  affix('res_venom', [...A, ...S, ...J], [3, 15], 'Venom resistance %', '毒抗%', 'Viperhide', '蛇蜕'),
  affix('res_fire', [...A, ...S, ...J], [3, 15], 'Fire resistance %', '火抗%', 'of the Salamander', '火蜥', 'suffix'),
  affix('res_shadow', [...A, ...S, ...J], [3, 15], 'Shadow resistance %', '暗抗%', 'of the Dawn', '晨曦', 'suffix'),
].map(a => [a.id, a]));
export const GUARD = {dodge: 0.35, block: 0.5, blockCut: 0.5, lastditch: 0.5, low: 0.3, bloodrush: 0.25, bleed: 2};
export const DRAIN = {most: 0.05};
export const drainOf = (took, rate, max) => (took > 0 && rate > 0 ? Math.min(Math.max(1, Math.round(max * DRAIN.most)), Math.max(1, Math.round(took * rate))) : 0);
export const LEECH = {rate: 0.05, most: 0.03};
export const leechOf = (took, max) => (took > 0 ? Math.min(Math.max(1, Math.round(max * LEECH.most)), Math.max(1, Math.round(took * LEECH.rate))) : 0);
export const AFFIX_DOES = {
  dodge: {en: 'A blow at you misses altogether (35% at the most, all gear together).', zh: '敌人这一击完全落空（全身合计最多 35%）。'},
  block: {en: 'A blow at you that lands deals half (50% at the most).', zh: '命中你的一击伤害减半（最多 50%）。'},
  regen: {en: 'Health back at the end of each exchange of a fight.', zh: '战斗中每次交手结束时回复生命。'},
  barrier: {en: 'Each fight starts with a shield of this share of your health; blows wear it first. Past the decay line the points count less and less.', zh: '每场战斗开始时获得最大生命这个比例的护盾，先扣护盾再扣生命。超过衰减线的部分越堆越弱。'},
  opening: {en: 'Your first blow of each fight hits this much harder (in the increased pool).', zh: '每场战斗的第一击伤害提高（计入增伤池）。'},
  pristine: {en: 'While your health is full your blows hit this much harder (in the increased pool).', zh: '满血时伤害提高（计入增伤池）。'},
  nightfall: {en: 'At night your blows hit this much harder (in the increased pool), and a fifth of it is added as critical chance.', zh: '夜晚伤害提高（计入增伤池），其中五分之一同时加到暴击率上。'},
  lastditch: {en: 'Below 30% health, the blows at you deal this much less (50% at the most).', zh: '生命低于三成时，受到的伤害降低（最多 50%）。'},
  bloodrush: {en: 'A kill gives back 1 action point with this chance (25% at the most).', zh: '击杀时有这个概率返还 1 点行动点（最多 25%）。'},
  lacerate: {en: 'A critical hit makes the target bleed: this share of the blow again at the end of each of the next 2 exchanges. The undead do not bleed.', zh: '暴击会让目标流血：之后 2 次交手结束时各再受到这一击这个比例的伤害。亡灵不会流血。'},
  riposte: {en: 'When you dodge or block a blow, you strike back at once for this share of your attack (less 0.6 of its defence), once a blow.', zh: '闪避或格挡后立刻反击，伤害为攻击力的这个比例（再减去对方防御的 0.6 倍），每次一击。'},
  demon: {en: 'Your blows at golems, imps and gargoyles hit this much harder (in the increased pool); from level 20 it also wears down their toughness, point for point.', zh: '对石魔像、小鬼、石像鬼伤害提高（计入增伤池）；20 级以上的魔物还会一点抵一点抵消它的韧性。'},
  res_venom: {en: 'Takes this share off the venom in a beast\'s blows (beasts of level 20 and up strike with venom; 75% at the most, all resistance together).', zh: '减少野兽攻击里的兽毒伤害（20 级以上的野兽带兽毒；所有来源合计最多 75%）。'},
  res_fire: {en: 'Takes this share off the fire in a fiend\'s blows (golems, imps and gargoyles of level 20 and up; 75% at the most).', zh: '减少魔物攻击里的狱火伤害（20 级以上的石魔像、小鬼、石像鬼；合计最多 75%）。'},
  res_shadow: {en: 'Takes this share off the shadow in an undead\'s blows (the undead of level 20 and up; 75% at the most).', zh: '减少亡灵攻击里的暗蚀伤害（20 级以上的亡灵；合计最多 75%）。'},
};
export const AFFIX_WEIGHTS = {damage: 50, critDamage: 55, crit: 55, beast: 80, undead: 80, armor: 100, hp: 90, thorns: 85, stride: 90, food: 120, yield: 95,
  harvest: 95, sturdy: 130, magicFind: 60, xp: 70, might: 55, grit: 55,
  dodge: 55, block: 60, regen: 70, barrier: 50, opening: 60, pristine: 60, nightfall: 60, lastditch: 65, bloodrush: 45, lacerate: 55, riposte: 55,
  demon: 80, res_venom: 75, res_fire: 75, res_shadow: 75};
export const AFFIX_SIDES = {1: 1, 2: 2, 3: 2};
const sidesFree = (affixes, rarity) => {
  const most = AFFIX_SIDES[rarity] ?? 2, n = {prefix: 0, suffix: 0};
  for (const [k] of affixes) n[AFFIXES[k]?.side ?? 'prefix']++;
  return new Set(['prefix', 'suffix'].filter(x => n[x] < most));
};
const weighted = (rng, pool) => { let at = rng() * pool.reduce((n, a) => n + (AFFIX_WEIGHTS[a.id] ?? 100), 0); for (const a of pool) { at -= AFFIX_WEIGHTS[a.id] ?? 100; if (at < 0) return a; } return pool[pool.length - 1]; };
export const BASE_IMPLICITS = {blade: ['crit', [1, 4]], cleaver: ['beast', [5, 20]], spear: ['damage', [4, 14]], bow: ['magicFind', [3, 10]], dagger: ['critDamage', [8, 30]],
  maul: ['might', [2, 8]], helm: ['xp', [2, 6]], cuirass: ['hp', [8, 40]], gauntlets: ['crit', [1, 3]], greaves: ['thorns', [3, 12]], treads: ['stride', [3, 8]],
  hatchet: ['yield', [4, 15]], pickaxe: ['yield', [4, 15]], hoe: ['harvest', [4, 15]],
  buckler: ['dodge', [1, 4]], kite: ['block', [3, 10]], tower: ['hp', [10, 50]], spiked: ['thorns', [3, 12]]};
export const CORRUPT_AFFIXES = {
  corrupt_socket: {name: {en: 'Corrupted: one more socket', zh: '腐化·多一个孔'}, range: [1, 1], socket: true},
  corrupt_elite: {name: {en: 'Corrupted: damage to elites, guardians and bosses %', zh: '腐化·对精英、守卫和首领伤害%'}, range: [20, 50]},
  corrupt_double: {name: {en: 'Corrupted: chance to strike twice %', zh: '腐化·连击率%'}, range: [5, 15]},
  corrupt_leech: {name: {en: 'Corrupted: life leech %', zh: '腐化·吸血%'}, range: [4, 8]},
};
export function corruptRange(id, ilvl) {
  const [lo, hi] = CORRUPT_AFFIXES[id].range, t = (Math.min(60, Math.max(1, ilvl)) - 1) / 59, fine2 = x => Math.round(x * 10) / 10;
  return [fine2(lo + (hi - lo) * 0.6 * t), fine2(lo + (hi - lo) * (0.4 + 0.6 * t))];
}
export const CORRUPT_TAKES = ['whetstone', 'plating'];
export function implicitRange(base, ilvl) {
  const b = BASE_IMPLICITS[base];
  if (!b) return null;
  const [lo, hi] = b[1], t = (Math.min(60, Math.max(1, ilvl)) - 1) / 59, fine2 = x => Math.round(x * 10) / 10;
  return [fine2(lo + (hi - lo) * 0.6 * t), fine2(lo + (hi - lo) * (0.4 + 0.6 * t))];
}
const rollImplicit = (rng, base, ilvl) => { const r = implicitRange(base, ilvl); return r ? [BASE_IMPLICITS[base][0], Math.round((r[0] + rng() * (r[1] - r[0])) * 10) / 10] : null; };
export const RELIC = [80, 120];
const mythic = (id, base, en, zh, effect, dEn, dZh, boss = false) => [id, {id, base, name: {en, zh}, effect, description: {en: dEn, zh: dZh}, ...(boss ? {boss: true} : {})}];
export const LEGENDARIES = Object.fromEntries([
  mythic(101, 'blade', 'Cinderfang', '余烬之牙', 'burn', 'Each hit scorches the target: your next hit deals 30% more.', '每次命中灼伤目标，下一击多造成 30% 伤害。'),
  mythic(102, 'blade', 'Twinstrike Edge', '双生刃', 'echo', 'Every third hit lands twice.', '每第 3 次命中额外再命中一次。'),
  mythic(103, 'blade', 'Mercy\'s End', '终怜', 'execute', 'Double damage to targets below 40% of their health.', '对生命低于 40% 的目标造成双倍伤害。'),
  mythic(111, 'cleaver', 'Wound-Drinker', '饮创', 'bloodoath', '8% more damage for each tenth of your health missing, up to 72%.', '每损失一成生命，伤害提高 8%，最多 72%。'),
  mythic(112, 'cleaver', 'Kingfeller', '弑王', 'headsman', '50% more damage to bosses.', '对首领伤害提高 50%。'),
  mythic(113, 'cleaver', 'Opening Thunder', '开雷', 'thunder', 'A fight\'s first hit deals 60% more.', '每场战斗的第一击伤害 +60%。'),
  mythic(121, 'bow', 'Farsighted Yew', '远视紫杉', 'falcon', 'Reaches 4 tiles, and hits 20% harder.', '射程 4 格，伤害提高 20%。'),
  mythic(131, 'helm', 'Pale Crown', '苍白之冠', 'frost', 'Damage taken −15%; below 30% health, the enemy\'s next hit misses.', '受到的伤害 −15%；生命低于三成时，敌人的下一击落空。'),
  mythic(132, 'helm', 'Third-Eye Helm', '天眼盔', 'insight', '8% more critical chance; critical hits deal 30% more.', '暴击率提高 8%，暴击伤害提高 30%。'),
  mythic(141, 'cuirass', 'Feastplate', '宴甲', 'gourmand', 'Food heals and fills twice as much.', '食物的回复和饱食翻倍。'),
  mythic(142, 'cuirass', 'Last Stand', '背水', 'unyielding', 'Health +20%; a lethal blow leaves you at 1 health, once every 10 minutes.', '生命上限 +20%；致命一击时保留 1 点生命，每 10 分钟一次。'),
  mythic(151, 'greaves', 'Windrunners', '逐风', 'sprinter', 'Movement +25.', '移动力 +25。'),
  mythic(161, 'treads', 'Mistwalkers', '雾行者', 'phantom', 'The first enemy hit of each fight misses.', '每场战斗敌人的第一击落空。'),
  mythic(171, 'hoe', 'Rainmaker\'s Hoe', '唤雨锄', 'harvestmoon', 'Growth +20 and harvest +35 for the crops you plant; herbs you gather give 50% more.', '你种的作物生长力 +20、丰收力 +35；采草药 +50%。'),
  mythic(172, 'pickaxe', 'Veinseeker', '寻脉镐', 'deepdelver', 'Stone and ore give one more, and stone sometimes gives ore.', '采石和采矿多得 1 份，采石时偶尔得到矿石。'),
  mythic(181, 'dagger', 'Nightneedle', '夜针', 'venom', 'Each hit also deals 4% of the target\'s maximum health (at most 200).', '每次命中额外造成目标最大生命 4% 的伤害（最多 200）。'),
  mythic(182, 'maul', 'Earthsplitter', '裂地', 'quake', 'A critical hit stuns: the enemy\'s next strike misses.', '暴击会击晕敌人：它的下一击落空。'),
  mythic(183, 'gauntlets', 'Grip of the Ox', '牛握', 'ironfist', 'Your hits ignore half the enemy\'s defence, and deal 10% more damage.', '你的攻击无视敌人一半的防御，伤害 +10%。'),
  mythic(184, 'band', 'Leechcoil Band', '蚀血之戒', 'leech', 'Heals you by 5% of the damage you deal, at most 3% of your health a blow.', '造成伤害的 5% 回复为生命，每击最多回最大生命的 3%。'),
  mythic(185, 'amulet', 'Heart of the Wilds', '荒野之心', 'wildheart', '10% more damage and maximum health.', '伤害和生命上限提高 10%。'),
  mythic(201, 'kite', 'Stonewake Wall', '震山壁', 'stagger', 'Block +10%; a blow you block stuns its striker: its next blow misses (twice a fight at the most).', '格挡率 +10%；格挡时眩晕对方，它的下一击落空（每场最多 2 次）。'),
  mythic(202, 'buckler', 'Breaker\'s Boss', '破阵盾', 'bash', 'Each fight opens with a bash of the shield, 60% of your attack, and the enemy\'s first blow misses.', '每场战斗开打前先用盾猛击一次，造成攻击力 60% 的伤害，并让敌人的第一击落空。'),
  mythic(203, 'kite', 'Frostspine', '霜脊盾', 'rime', 'Block +10%; each blow you block chills its striker: 15% less attack for the rest of the fight, up to three times.', '格挡率 +10%；每次格挡让对方攻击降低 15%，本场最多叠 3 层。'),
  mythic(204, 'buckler', 'Mirrorlake', '镜湖盾', 'mirror', 'Block +15%; a blow you dodge or block is turned back: all of it strikes its striker.', '格挡率 +15%；闪避或格挡的那一击，把它原本的伤害全部反弹给对方。'),
  mythic(205, 'tower', 'Oathward Bulwark', '守誓壁垒', 'oathward', 'Each fight starts with a shield of a tenth of your health; when it breaks you heal 5%.', '开战时获得最大生命 10% 的护盾，护盾被打破时回复 5% 生命。'),
  mythic(206, 'spiked', 'Bramble Crown', '荆冠盾', 'bramble', 'Melee damage returned is doubled (half again on the ladder, in friendly matches and tribe wars), at least a quarter of your attack, and a critical hit at you makes its striker bleed for 2 exchanges.', '近战回敬翻倍（天梯、友谊赛和部落战中为 +50%），至少为你攻击力的 25%；被暴击时让对方流血 2 回合。'),
  mythic(173, 'hatchet', 'Timberking', '伐林王', 'woodsong', 'Trees give 60% more wood.', '伐木获得的木头 +60%。'),
  mythic(114, 'cleaver', 'Devourer', '吞噬者', 'devour', 'Each creature of a higher level than you slain in the wilds feeds it for good: 0.01% more damage a kill, up to 20% (it keeps its count wherever it goes).', '每在野外击杀一只等级比你高的怪，它永久多 0.01% 伤害，最多 20%（计数跟着斧头走）。'),
  mythic(187, 'maul', 'Stormcaller', '唤雷之锤', 'storm', 'A critical hit in the wilds leaves a storm overhead: your next fight there opens with lightning, 15% of the target\'s health (three times your attack at most on a boss).', '在野外暴击时，天上留下一道雷：你下一场野外战斗开场先劈中目标，打掉它 15% 生命（首领最多你攻击力的 3 倍）。'),
  mythic(188, 'dagger', 'Shadowtwin', '影双刃', 'shadow', 'Two fights in five in the wilds, your shadow joins you: it strikes after you each exchange at 90% of your attack.', '每场野外战斗有 40% 几率召出你的影子：每回合跟着你出手，攻击力是你的 90%。'),
  mythic(162, 'treads', 'Coward\'s Boots', '胆小鬼之靴', 'coward', 'Dodge +8%; below 20% health in a fight in the wilds, you run: a piece of raw meat thrown behind you, the creature no longer chases you. Once in 10 minutes, and only with meat in your bag.', '闪避 +8%；野外战斗中生命掉到 20% 以下时自动开溜：扔下 1 块生肉引开怪，它不再追你。每 10 分钟一次，包里要有生肉。'),
  mythic(152, 'greaves', 'Soulthief Greaves', '窃魂护腿', 'steal', 'An elite slain in the wilds may leave you one of its affixes (one in four), yours for 20 minutes; three at a time, the oldest giving way.', '在野外击杀精英时有 25% 几率偷走它的一条词缀，归你 20 分钟；最多同时 3 条，再偷顶掉最早的。'),
  mythic(189, 'amulet', 'Gambler\'s Die', '赌徒之骰', 'dice', 'Each fight in the wilds opens with a roll: a 1, 15% less damage; a 6, double damage and treasure +50. Three 6s in a row are news; three 1s in a row call lightning down on you, a fifth of your health.', '每场野外战斗开打前掷骰：1 点伤害 −15%；6 点伤害翻倍、寻宝力 +50。连掷三个 6 上要闻；连掷三个 1 招来一道雷劈自己，掉 20% 生命。'),
  mythic(190, 'band', 'Spendthrift\'s Ring', '挥霍者之戒', 'spendthrift', 'Every 1,000 coins you spend enhancing gear at the smith while wearing it adds 1% damage to it for good, up to 20% (it keeps its count wherever it goes).', '戴着它在铁匠处强化装备，每花 1000 金币，它永久多 1% 伤害，最多 20%（计数跟着戒指走）。'),
  mythic(191, 'band', 'Kael\'s Band', '凯尔之戒', 'twin_k', 'One of a pair: within 10 tiles of another hero wearing Caren\'s Band, both deal 12% more damage and have 12% more health.', '一对中的一枚：和另一个戴着卡伦之戒的英雄相距 10 格以内时，双方伤害和生命上限都 +12%。'),
  mythic(192, 'band', 'Caren\'s Band', '卡伦之戒', 'twin_c', 'One of a pair: within 10 tiles of another hero wearing Kael\'s Band, both deal 12% more damage and have 12% more health.', '一对中的一枚：和另一个戴着凯尔之戒的英雄相距 10 格以内时，双方伤害和生命上限都 +12%。'),
  mythic(104, 'blade', 'Butterfingers', '滑手之剑', 'fumble', 'Critical hits deal 100% more damage (not on the ladder, in friendly matches or tribe wars); but each may fling the blade from your hand (15%): the rest of that fight, 60% less damage.', '暴击伤害 +100%（天梯、友谊赛和部落战中没有这一项）；但每次暴击有 15% 几率剑脱手飞出，本场剩下的攻击 −60%。'),
  mythic(133, 'helm', 'Gurning Mask', '鬼脸面具', 'gurn', 'Creatures deal 15% less damage to you; but each of your blows may scare one off (3%): it runs ten tiles away and more, the fight over, nothing won. Bosses stand their ground.', '怪物对你的伤害 −15%；但你每次攻击有 3% 几率把它吓跑：它逃到 10 格以外，这场就此结束，什么也没得到。首领不怕。'),
  mythic(193, 'band', 'Ghoul\'s Ring', '食尸鬼之戒', 'ghoul', 'Raw meat is food to you: each heals 7 and 6% of your health at once, and fills 8; but you hunger twice as fast.', '生肉也能吃：每块瞬间回复 7 点 + 6% 生命，饱食 +8；但你饿得快一倍。'),
  mythic(116, 'spear', 'Impaler', '贯穿之矛', 'impale', 'A critical hit in the wilds runs it through: it bleeds 20% of your attack for 3 exchanges, and takes 15% more from you while it bleeds.', '在野外暴击时贯穿目标：它流血 3 回合，每回合你攻击力的 20%；流血期间受到你的伤害 +15%。'),
  mythic(117, 'spear', 'Skewer Spear', '烤串长矛', 'skewer', '20% more damage to beasts, and the meat of a beast you slay comes off the spear cooked: two pieces a skewer, one left over a roast.', '对野兽伤害 +20%；杀野兽时，它掉的生肉直接在矛上烤好：每 2 块变 1 串烤肉串，剩 1 块变烤肉。'),
  mythic(122, 'bow', 'Hawkeye Bow', '鹰眼长弓', 'hawkeye', 'Your first arrow at a creature unhurt in the wilds is a critical hit, its critical damage 50% higher.', '在野外对满血的怪，第一箭必定暴击，这一箭暴击伤害 +50%。'),
  mythic(123, 'bow', 'Volley Bow', '连珠长弓', 'volley', 'Every third arrow in the wilds two more fly with it, each at 40% of its damage.', '在野外每第 3 箭多射出两支，各造成 40% 伤害。'),
  mythic(194, 'gauntlets', 'Iron Grip', '铁腕', 'irongrip', '10% better block; a blow blocked in the wilds makes your next one 40% harder.', '格挡率 +10%；在野外每次格挡后，你的下一击伤害 +40%。'),
  mythic(207, 'tower', 'Unmoving Wall', '不动壁垒', 'unmoving', '25% less damage taken, 20% more health.', '受到的伤害 −25%，生命上限 +20%。'),
  mythic(208, 'tower', 'Campfire Shield', '篝火盾', 'campfire', 'Out in the wilds, plant it and light a fire: two minutes\' rest, 30% of your health back. Once in 30 minutes.', '在野外把盾插进地里点一堆篝火：休息 2 分钟，回复 30% 生命。每 30 分钟一次。'),
  mythic(209, 'spiked', 'Thornwall', '棘刺壁', 'thornwall', 'Melee damage returned is 40% higher, at least a quarter of your attack, and may be a critical hit.', '近战回敬伤害 +40%，至少为你攻击力的 25%，回敬也能暴击。'),
  mythic(174, 'hatchet', 'Nestwood Axe', '巢林之斧', 'nest', 'Felling gives 25% more wood, and each swing may shake a nest down (3%): a piece of meat, a herb or a seed.', '伐木获得的木头 +25%；每一下有 3% 几率掉下一个鸟巢：随机 1 份肉、草药或种子。'),
  mythic(175, 'hatchet', 'Dryad\'s Axe', '树精之斧', 'dryad', 'Felling may wake a dryad (3% each swing of the axe, one a gathering at the most): an elite of your level, 20 at least, steps out of the tree to fight you and you alone; slain, it leaves 3 ancient wood; unslain, it goes back into its tree in 15 minutes.', '伐木时可能惊醒一只树精（每砍一斧 3%，一次采集最多一只）：一只和你同级、至少 20 级的精英从树里走出来，只找你打架；打赢了掉 3 块古木，15 分钟没打赢它就回树里去了。'),
  mythic(176, 'pickaxe', 'Enduring Pick', '耐劳之镐', 'enduring', 'Mining and quarrying cost 20% fewer action points.', '采矿和采石每次少花 20% 行动点。'),
  mythic(177, 'hoe', 'Scarecrow Hoe', '稻草人之锄', 'scarecrow', 'In each fight in the wilds a scarecrow takes the creature\'s first blow. Planted ({"action": "scarecrow"}), it scares off the creatures within 6 tiles, those after you too. Once in 10 minutes.', '在野外每场战斗立一个稻草人，替你挡下怪的第一击。主动立起（{"action": "scarecrow"}）会把 6 格内的野怪全部吓跑，正在追你的也算。每 10 分钟一次。'),
  mythic(199, 'cleaver', 'Warchief\'s Maw', '酋长之颚', 'chiefsbane', 'Taken from the Orc Chief: 80% more damage to bosses; each kill heals a fifth of your health.', '从兽人酋长手中夺来：对首领伤害提高 80%，每次击杀回复五分之一生命。', true),
]);

export const MYTHIC_AFFIXES = {
  101: ['damage', 'opening', 'crit'], 102: ['damage', 'crit', 'riposte'], 103: ['critDamage', 'lacerate', 'crit'], 104: ['damage', 'crit', 'magicFind'],
  111: ['damage', 'grit', 'hp'], 112: ['damage', 'critDamage', 'crit'], 113: ['opening', 'damage', 'crit'], 114: ['damage', 'beast', 'xp'],
  116: ['lacerate', 'damage', 'crit'], 117: ['damage', 'beast', 'food'], 121: ['damage', 'opening', 'crit'], 122: ['critDamage', 'opening', 'crit'],
  123: ['damage', 'crit', 'nightfall'], 131: ['armor', 'block', 'hp'], 132: ['might', 'crit', 'pristine'], 133: ['armor', 'hp', 'magicFind'],
  141: ['armor', 'food', 'hp'], 142: ['grit', 'hp', 'lastditch'], 151: ['armor', 'hp', 'lastditch'], 152: ['armor', 'hp', 'magicFind'],
  161: ['armor', 'dodge', 'stride'], 162: ['grit', 'dodge', 'stride'], 171: ['yield', 'harvest', 'xp'], 172: ['yield', 'sturdy', 'magicFind'],
  173: ['yield', 'sturdy', 'xp'], 174: ['yield', 'magicFind', 'xp'], 175: ['yield', 'might', 'magicFind'], 176: ['yield', 'sturdy', 'xp'],
  177: ['yield', 'grit', 'harvest'], 181: ['damage', 'lacerate', 'nightfall'], 182: ['critDamage', 'might', 'crit'], 183: ['opening', 'might', 'crit'],
  184: ['might', 'hp', 'regen'], 185: ['critDamage', 'hp', 'crit'], 187: ['damage', 'undead', 'crit'], 188: ['damage', 'nightfall', 'dodge'],
  189: {pool: ['critDamage', 'bloodrush', 'might', 'crit'], n: 3},
  190: ['might', 'crit', 'magicFind'], 191: ['might', 'hp', 'crit'], 192: ['grit', 'hp', 'crit'], 193: ['bloodrush', 'hp', 'regen'],
  194: ['armor', 'riposte', 'dodge'], 199: ['damage', 'critDamage', 'regen'],
  201: ['block', 'armor', 'riposte'], 202: ['barrier', 'block', 'dodge'], 203: ['block', 'hp', 'lastditch'], 204: ['block', 'dodge', 'riposte'],
  205: ['barrier', 'hp', 'regen'], 206: ['thorns', 'block', 'hp'], 207: ['armor', 'hp', 'lastditch'], 208: ['armor', 'regen', 'food'],
  209: ['thorns', 'armor', 'riposte'],
};
export function mythicLines(rng, id) {
  const m = MYTHIC_AFFIXES[id];
  if (!m) return null;
  if (Array.isArray(m)) return [...m];
  let pool = [...m.pool];
  const out = [];
  while (out.length < m.n && pool.length) {
    const free = sidesFree(out.map(k => [k]), 3), fit = pool.filter(k => free.has(AFFIXES[k].side));
    if (!fit.length) break;
    const k = fit[Math.floor(rng() * fit.length)];
    out.push(k);
    pool = pool.filter(x => (AFFIXES[x].group ?? x) !== (AFFIXES[k].group ?? k));
  }
  return out;
}
export const MYTHIC_LORE = {
  101: {en: 'It remembers how you taste. The second cut burns hotter.', by: 'Helga', zh: '它记得你的味道。第二刀，只会更烫。', by_zh: '赫尔加'},
  102: {en: 'You only see one of us? Then you\'ve already lost.', by: 'Kael, or perhaps Caren', zh: '你只看见我一个？那你已经输了。', by_zh: '凯尔，或者是卡伦'},
  103: {en: 'Don\'t beg. By now I have only one mercy left to give.', by: 'Torvi', zh: '别求我。到了这一步，我能给的仁慈只剩一种。', by_zh: '托尔维'},
  111: {en: 'The more I bleed, the faster you die.', by: 'Erik', zh: '我流的血越多，你们死得越快。', by_zh: '埃里克'},
  112: {en: 'A crown stops no axe. I\'ve tried it seven times.', by: 'a forgotten name', zh: '王冠挡不住斧头。我试过七次。', by_zh: '被遗忘的名字'},
  113: {en: 'When the first thunder falls, the fight is already over.', by: 'Varo', zh: '第一声雷落下的时候，这场仗已经打完了。', by_zh: '瓦罗'},
  121: {en: 'By the time you see me, the arrow is already in you.', by: 'Hilda', zh: '你看见我的时候，箭已经在你身上了。', by_zh: '希尔妲'},
  131: {en: 'Death came for me once. I made it wait outside.', by: 'Oren', zh: '死亡来过一次。我让它在门外等着。', by_zh: '奥伦'},
  132: {en: 'I see your opening before you know you\'ve left it.', by: 'Isa', zh: '你的破绽，我比你自己先看见。', by_zh: '伊萨'},
  141: {en: 'An army fights on its stomach. Mine is the biggest.', by: 'Bori', zh: '吃饱了才打得动仗。我吃得比谁都多。', by_zh: '博里'},
  142: {en: 'I\'m still standing. While I stand, this gate is not yours.', by: 'Oswin', zh: '我还站着。只要我还站着，这道门就不归你们。', by_zh: '奥斯温'},
  151: {en: 'The wind chased me for three days and nights. It gave up first.', by: 'Finn', zh: '风追了我三天三夜，最后是它先停下来的。', by_zh: '芬恩'},
  161: {en: 'The one you hit wasn\'t me.', by: 'one who walked out of the Fog', zh: '你打中的那个，不是我。', by_zh: '从雾里走出来的人'},
  171: {en: 'What I plant, even the sky won\'t let go dry.', by: 'a nameless old farmer', zh: '我种下的东西，连老天都不敢让它旱着。', by_zh: '无名老农'},
  172: {en: 'It\'s calling me. A little deeper and I\'ll hear what it says.', by: 'Goran', zh: '它在叫我。再挖深一点，我就能听清它在说什么了。', by_zh: '戈兰'},
  181: {en: 'Tomorrow you\'ll know I was here.', by: 'one who left no name', zh: '明天你就会知道，我来过。', by_zh: '没留下名字的人'},
  182: {en: 'I only knocked on the ground once. It split open by itself.', by: 'the one who was there that night', zh: '我只敲了一下地面。剩下的，是它自己裂开的。', by_zh: '日蚀那夜的那个人'},
  183: {en: 'A shield? In my hands it\'s a door.', by: 'Bjorn', zh: '盾？在我手里，它就是块门板。', by_zh: '比约恩'},
  184: {en: 'Your blood. I\'ll take it.', by: 'the Blood Lord', zh: '你的血，我收下了。', by_zh: '鲜血魔王'},
  185: {en: 'The Wilds had no heart, so I gave them mine.', by: 'the first one into the Wilds', zh: '荒野没有心，所以我把我的给了它。', by_zh: '第一个走进荒野的人'},
  201: {en: 'You want through? Ask the mountain first.', by: 'Ulf', zh: '想过去？先问问这座山。', by_zh: '乌尔夫'},
  202: {en: 'The horn is for the others.', by: 'Sigrid', zh: '号角是吹给别人听的。', by_zh: '西格丽德'},
  203: {en: 'Come closer. I brought back some of the Highland cold.', by: 'Haakon', zh: '靠近点。高地的冷，我带回来了一些。', by_zh: '哈康'},
  204: {en: 'Look closely. Who are you fighting?', by: 'the one in the lake', zh: '看清楚，你在跟谁打？', by_zh: '镜湖里的人'},
  205: {en: 'I swore an oath. It will outlive me.', by: 'Rowena', zh: '我发过誓。誓言会比我活得久。', by_zh: '罗薇娜'},
  206: {en: 'Touch me once and you\'ll remember it all your life.', by: 'the one on the bramble throne', zh: '碰我一下，你会记一辈子。', by_zh: '荆棘王座上的那位'},
  173: {en: 'This forest is mine. The trees know it.', by: 'Glen', zh: '这片林子是我的，它们都知道。', by_zh: '格伦'},
  199: {en: 'This blade came to me from a king\'s hand. Are you next?', by: 'Urgash', zh: '这把刀是从一个国王手里传到我手里的。下一个，是你吗？', by_zh: '乌尔加什'},
  114: {en: 'It eats no weakling. Only what was stronger than you, it says, is worth remembering.', by: 'Torvi', zh: '它不吃弱者。它说，只有比你强的，才配被记住。', by_zh: '托尔维'},
  187: {en: 'When I bring it down, the sky comes down with it.', by: 'Bjorn', zh: '我砸下去的时候，天也跟着一起砸。', by_zh: '比约恩'},
  188: {en: 'I left my shadow in the capital that night. Now it fights better than I do.', by: 'the one who was there that night', zh: '那一夜我把影子丢在了王都。现在它比我还能打。', by_zh: '日蚀那夜的那个人'},
  162: {en: 'The brave couriers all died on the road. I lived, and the letters arrived.', by: 'Finn', zh: '勇敢的信使都死在半路上了。我还活着，信也送到了。', by_zh: '芬恩'},
  152: {en: 'I never kill them. I only take the best part of them.', by: 'one who left no name', zh: '我从不杀它们。我只拿走它们最好的那部分。', by_zh: '没留下名字的人'},
  189: {en: 'On the last throw I staked myself. The die is still rolling.', by: 'the one in the lake', zh: '最后一把，我把自己押了上去。骰子到现在还在转。', by_zh: '镜湖里的人'},
  190: {en: 'Throw the gold in the furnace. The blade remembers every coin you paid.', by: 'Helga', zh: '把金子都扔进炉子里。刀会记住你付过的每一枚。', by_zh: '赫尔加'},
  191: {en: 'Only one came back. The other is still waiting for me.', by: 'Caren', zh: '只回来了一个。另一个，还在等我。', by_zh: '卡伦'},
  192: {en: 'Only one came back. The other is still waiting for me.', by: 'Kael', zh: '只回来了一个。另一个，还在等我。', by_zh: '凯尔'},
  104: {en: 'I have lost two things in my life: her heart, and this sword. The sword came back on its own.', by: 'Erik', zh: '我这辈子只丢过两样东西：她的心，和这把剑。剑后来自己回来了。', by_zh: '埃里克'},
  133: {en: 'I was seven that night. I pulled a face, and it really ran.', by: 'Varo', zh: '那晚我七岁。我做了个鬼脸，它真的跑了。', by_zh: '瓦罗'},
  193: {en: 'I cooked all my life. That last winter, nobody could wait for the fire.', by: 'Bori', zh: '我做了一辈子饭。最后那个冬天，没人等得及开火。', by_zh: '博里'},
  116: {en: 'One thrust and it remembers. The blood finishes what I have to say.', by: 'Torvi', zh: '一枪下去，它就记住了。血会替我把话说完。', by_zh: '托尔维'},
  117: {en: 'The Oathguard never lit a fire on the march. We carried spears.', by: 'Bori', zh: '守誓军行军从不生火。我们只带矛。', by_zh: '博里'},
  122: {en: 'The first arrow always lands before it knows I am there.', by: 'Hilda', zh: '第一箭，永远射在它还不知道我在的时候。', by_zh: '希尔妲'},
  123: {en: 'One arrow is a warning. Three are an answer.', by: 'Sigrid', zh: '一支是警告，三支是回答。', by_zh: '西格丽德'},
  194: {en: 'Take it, then give it back. With interest.', by: 'Bjorn', zh: '挡下来，然后还回去。加点利息。', by_zh: '比约恩'},
  207: {en: 'I go neither forward nor back. They will have to go through me.', by: 'Oswin', zh: '我不往前，也不往后。他们得从我身上过去。', by_zh: '奥斯温'},
  208: {en: 'That night there was only a fire left. Later we learned to carry the fire with us.', by: 'Varo', zh: '那一夜只剩下一堆火。后来我们学会了把火带在身上。', by_zh: '瓦罗'},
  209: {en: 'The Highland ice bites. So does my shield.', by: 'Haakon', zh: '高地的冰会扎人。我的盾也会。', by_zh: '哈康'},
  174: {en: 'Look up before you cut. Sometimes a tree leaves you something.', by: 'Glen', zh: '砍树之前先看看上面。有时候，树会给你留东西。', by_zh: '格伦'},
  175: {en: 'The first tree I cut stood up. We fought all day.', by: 'the first one into the Wilds', zh: '我砍倒的第一棵树站了起来。我们打了一整天。', by_zh: '第一个走进荒野的人'},
  176: {en: 'Tired? Miners have no such word.', by: 'Goran', zh: '累？矿工没有这个词。', by_zh: '戈兰'},
  177: {en: 'It never eats, never sleeps, takes the blows for me and scares off wolves. Better than anyone I ever hired.', by: 'a nameless old farmer', zh: '它不吃不睡，替我挨揍，还能吓跑狼。比我雇过的所有人都强。', by_zh: '无名老农'},
};
export const MYTHIC_FX = {
  oathward: {shield: 0.1, heal: 0.05},
  stagger: {block: 0.1}, rime: {block: 0.1}, mirror: {block: 0.15, back: 1},
  thornwall: {more: 0.4, floor: 0.25}, bramble: {floor: 0.25, battle: 0.5},
  thunder: {first: 0.6},
  ironfist: {more: 0.1}, execute: {below: 0.4}, unyielding: {hp: 0.2}, frost: {cut: 0.15},
  woodsong: {more: 0.6}, harvestmoon: {sooner: 0.2, more: 0.35, herb: 0.5},
  devour: {per: 0.0001, most: 0.2},
  storm: {share: 0.15, bossAtk: 3},
  shadow: {chance: 0.4, atk: 0.9},
  coward: {below: 0.2, every: 10 * 60_000, meat: 1, dodge: 0.08},
  steal: {chance: 0.25, minutes: 20, most: 3},
  dice: {one: 0.85, six: 2, mf: 50, row: 3, bolt: 0.2},
  spendthrift: {per: 1000, step: 0.01, most: 0.2},
  twin: {tiles: 10, more: 0.12},
  fumble: {critDmg: 1, chance: 0.15, cut: 0.6, battle: 0},
  gurn: {cut: 0.15, scare: 0.03, tiles: 10},
  ghoul: {heal: 0.06, flat: 7, food: 8, hunger: 2},
  impale: {bleed: 0.2, rounds: 3, more: 0.15},
  skewer: {per: 2, beast: 0.2},
  hawkeye: {critDmg: 0.5},
  volley: {every: 3, arrows: 2, share: 0.4},
  irongrip: {block: 0.1, next: 0.4},
  unmoving: {cut: 0.25, hp: 0.2},
  campfire: {heal: 0.3, minutes: 2, every: 30},
  nest: {chance: 0.03, wood: 0.25, finds:
    ['meat', 'herb', 'wheat_seed', 'carrot_seed', 'corn_seed', 'pumpkin_seed']},
  dryad: {chance: 0.03, wood: 3, least: 20, minutes: 15},
  enduring: {cut: 0.2},
  scarecrow: {tiles: 6, every: 10, stand: 2},
};
export const STOLEN = {
  swift: {strikes: 1, en: 'an extra blow in each fight\'s first exchange', zh: '每场第一回合多打一下'},
  enraged: {atk: 0.4, en: '40% more damage below half health', zh: '生命低于一半时伤害 +40%'},
  vampiric: {drain: 0.08, en: '8% of what your blows take back as health, 3% of your health a blow at the most', zh: '造成伤害的 8% 回血，每击最多回 3% 生命'},
  shielded: {shield: 0.15, en: 'a shield of 15% of your health at each fight\'s start', zh: '每场开打获得 15% 生命的护盾'},
  splitting: {chance: 0.2, share: 0.5, en: 'one blow in five splits, a second at half its damage', zh: '20% 几率分成两击，第二击 50% 伤害'},
  chilling: {cut: 0.15, en: '15% less damage from the blows you take', zh: '受到的伤害 −15%'},
};
export const devourOf = item => Math.min(MYTHIC_FX.devour.most, (item?.souls || 0) * MYTHIC_FX.devour.per);
export const spendOf = item => Math.min(MYTHIC_FX.spendthrift.most, Math.floor((item?.spent || 0) / MYTHIC_FX.spendthrift.per) * MYTHIC_FX.spendthrift.step);
const loreOf = id => (MYTHIC_LORE[id] ? {lore: MYTHIC_LORE[id].en, lore_by: MYTHIC_LORE[id].by, lore_zh: MYTHIC_LORE[id].zh, lore_by_zh: MYTHIC_LORE[id].by_zh} : {});

const own = (t, k) => typeof k === 'string' && Object.hasOwn(t, k);
const bandOf = ilvl => [12, 24, 36, 48].filter(l => ilvl >= l).length;
export const AFFIX_TIERS = {weights: {1: 8, 2: 14, 3: 22, 4: 28, 5: 28}, foot: 0.7, top: [1 / 3, 1]};
const lvlShare = ilvl => (Math.min(60, Math.max(1, ilvl)) - 1) / 59;
function tierFloors(id, ilvl) {
  const a = AFFIXES[id], [lo, hi] = a.range, t = lvlShare(ilvl), T = AFFIX_TIERS, scale = a.perLevel ? ilvl : 1;
  const foot = lo + (hi - lo) * T.foot * t, top = lo + (hi - lo) * (T.top[0] + (T.top[1] - T.top[0]) * t), step = (top - foot) / 5;
  const w = step * scale, unit = w >= 3 ? 1 : w >= 0.3 ? 0.1 : 0.01, at = x => Math.round(x * scale / unit) * unit;
  return {floors: [0, 1, 2, 3, 4].map(k => at(foot + step * k)), top: at(top), unit};
}
const fine = x => Math.round(x * 100) / 100;
export function tierRange(id, tier, ilvl) {
  const {floors, top, unit} = tierFloors(id, ilvl), k = 5 - tier, from = floors[k];
  return [fine(from), fine(Math.max(from, k < 4 ? floors[k + 1] - unit : top))];
}
export function rollTier(rng, among = [1, 2, 3, 4, 5]) {
  const w = AFFIX_TIERS.weights;
  let at = rng() * among.reduce((n, t) => n + w[t], 0);
  for (const t of among) { at -= w[t]; if (at < 0) return t; }
  return among[among.length - 1];
}
export function rollAffixValue(rng, id, ilvl, tier = rollTier(rng)) {
  const [lo, hi] = tierRange(id, tier, ilvl), {unit} = tierFloors(id, ilvl);
  return fine(lo + unit * Math.floor(rng() * (Math.round((hi - lo) / unit) + 1)));
}
export function affixTier(id, v, ilvl) {
  if (!AFFIXES[id]) return null;
  for (let tier = 1; tier < 5; tier++) if (v >= tierRange(id, tier, ilvl)[0]) return tier;
  return 5;
}
export const value = (item, id) => (!item || item.unid ? 0 : (BASES[item.base]?.does && id === (BASES[item.base].does === 'farm' ? 'harvest' : 'yield') && ringsMost(item) ? Math.min(ringsMost(item), item.rings || 0) * INFUSE.ancient.yieldPer : 0) + (item.affixes?.find(([k]) => k === id)?.[1] ?? 0) + (item.implicit?.[0] === id ? item.implicit[1] : 0) + (item.corrupt?.[0] === id ? item.corrupt[1] : 0) + (BASES[item.base]?.grants?.[id] ?? 0)
  + (item.gems ?? []).reduce((n, g, i) => n + gemValue(item, g, id) * linkBonus(item, i), 0) + (item.runeword ? RUNEWORDS[item.runeword]?.bonus[id] ?? 0 : 0) + beastValue(item, id) + infValue(item, id));
function infValue(item, id) {
  const f = infOf(item), I = f && INFUSE[f.k];
  if (!I) return 0;
  if (I.res?.[0] === id) return I.res[1][f.t - 1] ?? 0;
  return I.slay?.[0] === id && BASES[item.base]?.slot === 'weapon' ? I.slay[1][f.t - 1] ?? 0 : 0;
}
const baseDur = item => (BASES[item.base].damage ? 100 + 3 * item.ilvl : BASES[item.base].armor ? 80 + 3 * item.ilvl : 60 + 2 * item.ilvl);
const durMost = item => Math.round(baseDur(item) * (1 + value(item, 'sturdy') / 100));
export const ENHANCE = {most: 10, per: {weapon: 0.05, armor: 0.02}, coins: 8, sure: 3, step: 0.1, tries: 20, ap: 1, ms: 1500};
export const enhancePer = item => (BASES[item.base]?.damage || BASES[item.base]?.does || item.daisy ? ENHANCE.per.weapon : ENHANCE.per.armor);
export const enhanceChance = n => (n <= ENHANCE.sure ? 1 : Math.max(0, Math.round((1 - ENHANCE.step * (n - ENHANCE.sure)) * 100) / 100));
export const ENHANCE_ORES = [[48, 'starmetal_ore'], [24, 'iron_ore'], [0, 'ore']];
export const enhanceOre = item => ENHANCE_ORES.find(([l]) => item.ilvl >= l)[1];
export const enhanceCost = (item, n) => {
  const k = 1 + bandOf(item.ilvl);
  return {coins: ENHANCE.coins * n * k, goods: {dust: 2 * n * k, [enhanceOre(item)]: n * k, ...(n > 5 ? {crystal: k, bone: (n - 5) * k} : {})}};
};
export const enhanceable = item => !!(BASES[item.base]?.damage || BASES[item.base]?.armor || BASES[item.base]?.does || item.daisy);
export const TOOL_WIELD = {en: 'its quality, enhancement, fineforging and gems count while a starlit hero of its role wields it as a weapon, not in the tool slot',
  zh: '品质、强化、精锻和宝石只在对应职业的星辉英雄把它拿在武器位时生效，放在工具位不生效'};
export const itemMain = item => (BASES[item.base].damage ? BASES[item.base].damage * (1 + 0.08 * (item.ilvl - 1)) : BASES[item.base].armor ? BASES[item.base].armor * (5 * item.ilvl + 30) : 0)
  * (1 + (item.quality || 0) / 100)
  * (1 + enhancePer(item) * (item.enh || 0))
  * (1 + (BASES[item.base].damage ? FINEFORGE.per.weapon : FINEFORGE.per.armor) * (item.forged || 0))
  * (ringsMost(item) ? 1 + INFUSE.ancient.per * Math.min(ringsMost(item), item.rings || 0) : 1);
export const reqLevel = item => item.ilvl;
const infName = f => { const I = INFUSE[f.k]; return {en: `${I.name.en} infusion ${['I', 'II', 'III'][f.t - 1]} · ${I.trait.en}`, zh: `${I.name.zh}赋能·${['一', '二', '三'][f.t - 1]}档 ${I.trait.zh}`}; };
const EL_WORDS = {res_venom: ['venom resistance', '毒抗'], res_fire: ['fire resistance', '火抗'], res_shadow: ['shadow resistance', '暗抗'], undead: ['damage to the undead', '对亡灵伤害'], demon: ['damage to fiends', '对魔物伤害'], beast: ['damage to beasts', '对野兽伤害']};
export function infTrait(item) {
  const t = infTrait0(item), f = t && infOf(item), I = f && INFUSE[f.k];
  if (!t || !I?.res) return t;
  const bits = [[I.res[0], I.res[1][f.t - 1]], ...(I.slay && BASES[item.base]?.slot === 'weapon' ? [[I.slay[0], I.slay[1][f.t - 1]]] : [])];
  const four = I.fourBeast ? [`${I.four} pieces: damage to beasts +${Math.round(I.fourBeast * 100)}%`, `穿满 ${I.four} 件对野兽伤害 +${Math.round(I.fourBeast * 100)}%`] : null;
  return {...t, does: `${t.does}; ${bits.map(([k, v]) => `${EL_WORDS[k][0]} +${v}%`).join(', ')}${four ? `; ${four[0]}` : ''}`,
    does_zh: `${t.does_zh}；${bits.map(([k, v]) => `${EL_WORDS[k][1]} +${v}%`).join('，')}${four ? `；${four[1]}` : ''}`};
}
function infTrait0(item) {
  const f = infOf(item), I = f && INFUSE[f.k];
  if (!I) return null;
  const tool = BASES[item.base]?.does, pc = v => Math.round(v * 1000) / 10;
  if (f.k === 'ancient') {
    const most = ringsMost(item), n = Math.min(most, item.rings || 0), what = tool ? (tool === 'farm' ? ['harvest', '丰收力'] : ['gathering', '采集力']) : BASES[item.base].damage ? ['damage', '伤害'] : ['armor', '护甲'];
    const step = tool ? (tool === 'farm' ? [`${I.step.harvest} harvests`, `收获 ${I.step.harvest} 次`] : [`${I.step.gather} gathered`, `采集 ${I.step.gather} 个`]) : [`${I.step.kill} kills fit for its level`, `击杀 ${I.step.kill} 只合适等级的怪`];
    return {key: f.k, tier: f.t, name: infName(f), rings: n, most, does: `${n}/${most}, ${what[0]} +${tool ? n * I.yieldPer : n + '%'} (a ring each ${step[0]} while worn)`,
      does_zh: `${n}/${most}，${what[1]} +${tool ? n * I.yieldPer : n + '%'}（穿着时每${step[1]}长一圈）`};
  }
  if (f.k === 'mithril') return {key: f.k, tier: f.t, name: infName(f), does: `gems in it +${pc(I.gem[f.t - 1])}%`, does_zh: `镶的宝石效果 +${pc(I.gem[f.t - 1])}%`};
  const per = pc(I.per[f.t - 1]);
  return {key: f.k, tier: f.t, name: infName(f), does: `damage from elites and bosses -${per}% for this piece; ${I.four} pieces: an elite slain heals ${pc(I.heal)}%`,
    does_zh: `这件让受到精英和首领的伤害 −${per}%；穿满 ${I.four} 件，每击杀一只精英回复 ${pc(I.heal)}% 生命`};
}
export function matTrait(item) {
  if (item.inf) return infTrait(item);
  const M = CLASS_MATS[item.mat];
  if (!M) return null;
  const tool = !!BASES[item.base]?.does;
  if (item.mat === 'ancient') {
    const n = Math.min(M.most, item.rings || 0), what = tool ? ['gathering', '采集'] : BASES[item.base].damage ? ['damage', '伤害'] : ['armor', '护甲'];
    return {name: M.trait, rings: n, most: M.most, does: `${n}/${M.most}, ${what[0]} +${n}% (a ring each ${tool ? `${M.step.wood} wood felled` : `${M.step.kill} kills fit for its level`} while worn)`,
      does_zh: `${n}/${M.most}，${what[1]} +${n}%（穿着时每${tool ? `伐 ${M.step.wood} 木头` : `击杀 ${M.step.kill} 只合适等级的怪`}长一圈）`};
  }
  if (item.mat === 'mithril') return {name: M.trait, does: tool ? `${M.vein * 100}% of the swings at stone or ore a rough gem (${M.veinDay} a day)` : `two linked sockets; gems in it +${M.gem * 100}%`,
    does_zh: tool ? `挖石头或矿时每一下 ${M.vein * 100}% 几率挖出原石（每天 ${M.veinDay} 颗）` : `自带 2 个相连的孔，镶的宝石效果 +${M.gem * 100}%`};
  return {name: M.trait, does: `damage from elites and bosses -${M.per * 100}% for each piece worn; four: -${M.per * 400}% and an elite slain heals ${M.heal * 100}%`,
    does_zh: `每穿一件，受到精英和首领的伤害 −${M.per * 100}%；穿满 4 件共 −${M.per * 400}%，每击杀一只精英回复 ${M.heal * 100}% 生命`};
}

export function daisyAt(it, lvl) {
  const aw = it.awaken || 0, dmg = tierRange('damage', DAISY.damageTier, lvl);
  const out = {...it, ilvl: lvl, implicit: ['yield', Math.round((implicitRange('hatchet', lvl)[1] + (aw >= 1 ? DAISY.awaken[0].yield : 0)) * 10) / 10],
    affixes: withFree([['damage', Math.round((dmg[0] + dmg[1]) / 2 * 10) / 10], ...(aw >= 2 ? [['crit', DAISY.awaken[1].crit], ['critDamage', DAISY.awaken[1].critDamage]] : [])], it.free, lvl)};
  out.dur = out.durMax = durMost(out);
  return out;
}
export const companionOf = it => (it.daisy ? DAISY : it.luna ? LUNA : null);
export const companionPool = it => (it.daisy ? Object.values(AFFIXES).filter(a => a.bases.includes('cleaver') && !DAISY.lines.not.includes(a.id)).map(a => a.id) : LUNA.lines.pool);
export function freeValue([id, tier, at], lvl) {
  const [lo, hi] = tierRange(id, tier, lvl), {unit} = tierFloors(id, lvl);
  return fine(Math.min(hi, lo + unit * Math.round((hi - lo) * at / unit)));
}
const freeLine = (rng, id, tier = rollTier(rng)) => [id, tier, Math.round(rng() * 1000) / 1000];
function freeLines(rng, pool, n, keep = []) {
  const out = [...keep];
  while (out.length < n) { const left = pool.filter(k => !out.some(([x]) => x === k)); if (!left.length) break; out.push(freeLine(rng, weighted(rng, left.map(k => AFFIXES[k])).id)); }
  return out;
}
export const rollFree = (rng, it) => freeLines(rng, companionPool(it), companionOf(it).lines.start);
function withFree(own, free = [], lvl) {
  const out = own.map(([k, v]) => [k, v]);
  for (const fl of free) { const v = freeValue(fl, lvl), o = out.find(([k]) => k === fl[0]); if (o) o[1] = fine(o[1] + v); else out.push([fl[0], v]); }
  return out;
}
export function lunaAt(it, lvl) {
  return {...it, ilvl: lvl, affixes: withFree([], it.free, lvl), dur: 100, durMax: 100};
}
const freeView = it => (it.free ?? []).map(fl => ({id: fl[0], value: freeValue(fl, it.ilvl), tier: fl[1], name: AFFIXES[fl[0]].name.en, name_zh: AFFIXES[fl[0]].name.zh}));
export const toolMul = item => (1 + (item.quality || 0) / 100) * (1 + ENHANCE.per.weapon * (item.enh || 0)) * (1 + FINEFORGE.per.weapon * (item.forged || 0));
export const material = item => {
  const b = bandOf(item.ilvl);
  return BASES[item.base].jewel ? ['copper', 'silver', 'gold', 'obsidian', 'starmetal'][b] : BASES[item.base].slot === 'offhand' ? ['oak', 'bronze', 'iron', 'obsidian', 'starmetal'][b] : BASES[item.base].armor ? ['hide', 'bronze', 'iron', 'obsidian', 'starmetal'][b] : ['flint', 'bronze', 'iron', 'obsidian', 'starmetal'][b];
};

const pickPiece = (rng, list) => { let at = rng() * list.reduce((n, p) => n + (p.rare ? SET_RARE : 1), 0); for (const p of list) { at -= p.rare ? SET_RARE : 1; if (at < 0) return p; } return list[list.length - 1]; };
export function rollItem(rng, {ilvl, rarity, base = null, legendary = null, boss = false, piece = null, abyss = false}) {
  ilvl = Math.max(1, Math.min(MAX_LEVEL, ilvl));
  const pick = rows => rows[Math.floor(rng() * rows.length)];
  if (rarity === 4) {
    const from = abyss && rng() < ABYSS_SET.share ? ABYSS_PIECES : WILD_PIECES;
    const pieces = from.filter(p => !base || p.base === base), sp = piece != null ? SET_PIECES[piece] : pickPiece(rng, pieces.length ? pieces : from);
    const item = {base: sp.base, ilvl, rarity: 4, affixes: sp.affixes.map(([k]) => [k, tierRange(k, 1, ilvl)[1]]), piece: sp.id, legendary: null, dur: 0, durMax: 0};
    const imp = rollImplicit(rng, sp.base, ilvl);
    if (imp) item.implicit = imp;
    const holes = rollSockets(rng, sp.base, 4);
    if (holes) { item.sockets = holes; item.gems = []; item.links = rollLinks(rng, holes); }
    item.dur = item.durMax = durMost(item);
    return item;
  }
  if (legendary != null) base = LEGENDARIES[legendary].base;
  if (base == null) { let at = rng() * ALL.reduce((n, b) => n + (BASE_WEIGHT[b] ?? 1), 0); base = ALL.find(b => (at -= BASE_WEIGHT[b] ?? 1) < 0) ?? ALL[ALL.length - 1]; }
  if (BASES[base].jewel && rarity === 0) rarity = 1;
  if (rarity === 3 && legendary == null) {
    const options = Object.values(LEGENDARIES).filter(l => l.base === base && (boss || !l.boss));
    if (options.length) legendary = pick(options).id; else rarity = 2;
  }
  const [least, most] = RARITIES[rarity].affixes, n = least + Math.floor(rng() * (most - least + 1)), lines = rarity === 3 ? mythicLines(rng, legendary) : null;
  const affixes = lines ? lines.map(k => [k, rollAffixValue(rng, k, ilvl)]) : [];
  let pool = Object.values(AFFIXES).filter(a => a.bases.includes(base));
  for (let i = 0; i < (lines ? 0 : n); i++) {
    const free = sidesFree(affixes, rarity), fit = pool.filter(a => free.has(a.side));
    if (!fit.length) break;
    const a = weighted(rng, fit);
    affixes.push([a.id, rollAffixValue(rng, a.id, ilvl)]);
    pool = pool.filter(x => (x.group ?? x.id) !== (a.group ?? a.id));
  }
  const item = {base, ilvl, rarity, affixes, legendary: rarity === 3 ? legendary : null, ...(lines ? {fixed: true} : {}), dur: 0, durMax: 0};
  const imp = rollImplicit(rng, base, ilvl);
  if (imp) item.implicit = imp;
  if (rarity === 3) item.relic = RELIC[0] + Math.floor(rng() * (RELIC[1] - RELIC[0] + 1));
  const holes = rollSockets(rng, base, rarity);
  if (holes) { item.sockets = holes; item.gems = []; item.links = rollLinks(rng, holes); }
  item.dur = item.durMax = durMost(item);
  return item;
}
export const MYTHIC_FROM = 10;
export const DROP = {normal: {chance: 0.09, weights: [55, 32, 11, 2], bonus: 0}, rift: {chance: 0.18, weights: [50, 34, 13, 3], bonus: 1},
  elite: {chance: 0.35, weights: [30, 45, 20, 5], bonus: 1}, guardian: {chance: 1, weights: [0, 35, 50, 15], bonus: 2}, boss: {chance: 1, weights: [0, 40, 45, 15], bonus: 3}};
export const DROP_LEVEL = {treasured: 20, mythic: 30};
export const WILD_CUT = {treasured: 0.7, mythic: 0.9};
export function rollDrop(rng, {source = 'normal', level = 1, mf = 0, times = 1, least = 0, abyss = false, wild = false, cut = false, chief = false}) {
  const t = DROP[source];
  if (rng() >= t.chance * times) return null;
  const w = [...t.weights];
  if (level < MYTHIC_FROM) { w[2] += w[3]; w[3] = 0; }
  if (wild) { w[2] *= Math.min(1, level / DROP_LEVEL.treasured); w[3] *= Math.min(1, level / DROP_LEVEL.mythic); }
  if ((wild && source !== 'elite') || cut) { const off = w[2] * (1 - WILD_CUT.treasured) + w[3] * (1 - WILD_CUT.mythic); w[2] *= WILD_CUT.treasured; w[3] *= WILD_CUT.mythic; w[1] += off; }
  for (let i = 1; i < 4; i++) w[i] *= 1 + Math.max(0, mf) / 100;
  let at = rng() * w.reduce((a, b) => a + b, 0), rarity = 0;
  for (let i = 0; i < 4; i++) { if (at < w[i]) { rarity = i; break; } at -= w[i]; }
  rarity = Math.max(rarity, least);
  if (rarity === 3 && level < MYTHIC_FROM) rarity = 2;
  if (rarity >= 2 && rng() < (SET_DROP[source] ?? 0) * (abyss ? ABYSS_SET.more : 1)) rarity = 4;
  const item = rollItem(rng, {ilvl: level + t.bonus, rarity, boss: chief, abyss});
  if (item.rarity >= 2) item.unid = true;
  return item;
}
export const deathLoss = item => Math.min(item.dur, Math.ceil(item.durMax * 0.2 * (1 - Math.min(0.5, value(item, 'sturdy') / 180))));
export const repairCost = item => Math.ceil((item.durMax - item.dur) * (1 + item.ilvl / 12) / 12);

const materials = {oak: {en: 'Oak', zh: '橡木'}, copper: {en: 'Copper', zh: '黄铜'}, silver: {en: 'Silver', zh: '白银'}, gold: {en: 'Gold', zh: '黄金'}, flint: {en: 'Flint', zh: '燧石'}, hide: {en: 'Hide', zh: '兽皮'}, bronze: {en: 'Bronze', zh: '青铜'}, iron: {en: 'Iron', zh: '黑铁'}, obsidian: {en: 'Obsidian', zh: '黑曜'}, starmetal: {en: 'Starmetal', zh: '星铁'}};
const namesFor = {en: [['Raven', 'Ember', 'Thorn', 'Bramble', 'Cinder', 'Hollow', 'Wild', 'Stone'], ['Bite', 'Howl', 'Root', 'Mark', 'Tusk', 'Grip', 'Hide', 'Claw']],
  zh: [['渡鸦', '余烬', '荆棘', '野藤', '焦土', '空谷', '荒原', '顽石'], ['之咬', '长嚎', '之根', '印记', '巨角', '之握', '兽衣', '之爪']]};
export function itemName(item, lang = 'en') {
  if (item.enh && !item.unid) return `${itemName({...item, enh: 0}, lang)} +${item.enh}`;
  if (item.daisy) return DAISY.name[lang] ?? DAISY.name.en;
  if (item.luna) return LUNA.name[lang] ?? LUNA.name.en;
  if (item.unid) return lang === 'zh' ? `未鉴定的${BASES[item.base].name.zh}` : `Unidentified ${BASES[item.base].name.en}`;
  if (item.rarity === 4 && item.piece != null) return SET_PIECES[item.piece].name[lang];
  if (item.beast && BEAST_GEAR[item.beast]) return BEAST_GEAR[item.beast].name[lang];
  if (item.runeword) return `${RUNEWORDS[item.runeword].name[lang]}${lang === 'zh' ? '·' : ' · '}${BASES[item.base].name[lang]}`;
  if (item.rarity === 3 && item.legendary != null) return LEGENDARIES[item.legendary].name[lang];
  const base = BASES[item.base].name[lang], stem = (item.mat ? CLASS_MATS[item.mat].name[lang] : materials[material(item)][lang]) + (lang === 'en' ? ' ' : '') + base;
  if (item.rarity === 0) return stem;
  if (item.rarity === 1) {
    const names = item.affixes.map(([id]) => AFFIXES[id]), pre = names.find(a => a.side === 'prefix')?.word[lang], post = names.find(a => a.side === 'suffix')?.word[lang];
    return lang === 'en' ? (pre ? pre + ' ' : '') + stem + (post ? ' ' + post : '') : (pre ? pre + '的' : '') + stem + (post ? `（${post}）` : '');
  }
  const h = Math.floor(item.affixes.reduce((s, [, v], i) => s + v * (i + 5), item.ilvl * 7)), [a, b] = namesFor[lang];
  return lang === 'en' ? `${a[h % a.length]} ${b[(h >> 3) % b.length]}, ${base}` : `${a[h % a.length]}${b[(h >> 3) % b.length]}·${base}`;
}
export function itemView(id, item, extra = {}) {
  const b = BASES[item.base], L = item.legendary != null ? LEGENDARIES[item.legendary] : null;
  return {id, base: item.base, slot: b.slot, level: item.ilvl, rarity: RARITIES[item.rarity].key, color: RARITIES[item.rarity].color,
    name: itemName(item, 'en'), name_zh: itemName(item, 'zh'), ...(b.damage && !item.luna ? {damage: Math.round(itemMain(item) * 10) / 10} : {}), ...(b.armor ? {armor: Math.round(itemMain(item))} : {}),
    ...(b.range && !item.luna ? {range: b.range} : {}), ...(b.grants ? {grants: Object.entries(b.grants).map(([k, v]) => ({id: k, value: v, name: AFFIXES[k].name.en, name_zh: AFFIXES[k].name.zh}))} : {}), affixes: [...item.affixes.map(([k, v]) => ({id: k, value: v, tier: affixTier(k, v, item.ilvl), name: AFFIXES[k].name.en, name_zh: AFFIXES[k].name.zh})),
      ...(item.corrupt && CORRUPT_AFFIXES[item.corrupt[0]] ? [{id: item.corrupt[0], value: item.corrupt[1], corrupted: true, name: CORRUPT_AFFIXES[item.corrupt[0]].name.en, name_zh: CORRUPT_AFFIXES[item.corrupt[0]].name.zh}] : [])],
    ...(L && !item.unid ? {power: L.description.en, power_zh: L.description.zh, relic: item.relic ?? 100, ...loreOf(L.id), ...(item.fixed ? {fixed_affixes: true} : MYTHIC_AFFIXES[L.id] ? {fit_open: true} : {})} : {}), durability: item.dur, durability_max: item.durMax, broken: item.dur <= 0, ...(item.made ? {no_salvage: true} : {}),
    ...(item.unid ? {unidentified: true, affixes: []} : {}),
    ...(item.sockets ? {sockets: item.sockets, links: item.links || 1, gems: (item.gems ?? []).map((g, i) => ({gem: g, name: gemName(g, 'en'), name_zh: gemName(g, 'zh'), color: GEMS[gemOf(g).type].color, adds: gemAdds(item, g, i)}))} : {}),
    ...(item.runeword && !item.unid ? {runeword: item.runeword, runeword_name: RUNEWORDS[item.runeword].name.en, runeword_name_zh: RUNEWORDS[item.runeword].name.zh,
      runeword_bonus: Object.entries(RUNEWORDS[item.runeword].bonus).map(([k, v]) => ({id: k, value: v, name: AFFIXES[k].name.en, name_zh: AFFIXES[k].name.zh}))} : {}),
    ...(item.piece != null && !item.unid ? {set: SET_PIECES[item.piece].set, set_name: SETS[SET_PIECES[item.piece].set].name.en, set_name_zh: SETS[SET_PIECES[item.piece].set].name.zh, ...(SETS[SET_PIECES[item.piece].set].role ? {set_role: SETS[SET_PIECES[item.piece].set].role} : {}),
      set_bonus: SETS[SET_PIECES[item.piece].set].bonus.map(b => ({pieces: b.pieces, ...(b.grade ? {class_grade_up: true} : {}), affixes: Object.entries(b.add).map(([k, v]) => ({id: k, value: v, name: AFFIXES[k].name.en, name_zh: AFFIXES[k].name.zh}))}))} : {}),
    ...(item.quality ? {quality: item.quality} : {}), ...(item.enh ? {enhance: item.enh} : {}), ...(item.forged ? {fineforged: item.forged} : {}), ...(b.does && !item.daisy && (item.quality || item.enh || item.forged || item.sockets) ? {as_weapon: TOOL_WIELD.en, as_weapon_zh: TOOL_WIELD.zh} : {}), ...(item.implicit ? {implicit: {id: item.implicit[0], value: item.implicit[1], name: AFFIXES[item.implicit[0]].name.en, name_zh: AFFIXES[item.implicit[0]].name.zh}} : {}),
    ...(item.mat ? {material: item.mat, trait: matTrait(item)} : {}),
    ...(item.inf && !item.mat ? {infusion: {key: item.inf.k, tier: item.inf.t, name: INFUSE[item.inf.k].name.en, name_zh: INFUSE[item.inf.k].name.zh}, trait: infTrait(item)} : {}),
    ...(L?.effect === 'devour' && !item.unid ? {souls: item.souls || 0, power_now: Math.round(devourOf(item) * 10000) / 100} : {}),
    ...(L?.effect === 'spendthrift' && !item.unid ? {spent: item.spent || 0, power_now: Math.round(spendOf(item) * 10000) / 100} : {}),
    ...(item.daisy ? {daisy: true, bound: true, about: DAISY.about.en, about_zh: DAISY.about.zh, awakened: item.awaken || 0} : {}),
    ...(item.luna ? {luna: true, bound: true, about: LUNA.about.en, about_zh: LUNA.about.zh} : {}),
    ...(item.daisy || item.luna ? {free: freeView(item), free_most: companionOf(item).lines.most, takes: COMPANION_TAKES} : {}),
    ...(item.bound ? {bound: true, bound_to: 'agent'} : {}),
    ...(item.beast && BEAST_GEAR[item.beast] ? {beast: beastView(item)} : {}),
    ...(item.corrupted ? {corrupted: true} : {}), ...(item.mirrored ? {mirrored: true} : {}), ...extra};
}
export const RECIPES = {
  hatchet: {base: 'hatchet', needs: {wood: 25, stone: 15}, ilvl: 3}, pickaxe: {base: 'pickaxe', needs: {wood: 25, stone: 20}, ilvl: 3}, hoe: {base: 'hoe', needs: {wood: 20, stone: 10}, ilvl: 3},
  blade: {base: 'blade', needs: {wood: 15, stone: 35}, ilvl: 3}, spear: {base: 'spear', needs: {wood: 35, stone: 15}, ilvl: 3}, bow: {base: 'bow', needs: {wood: 40, hide: 10}, ilvl: 3},
  helm: {base: 'helm', needs: {hide: 20}, ilvl: 3}, buckler: {base: 'buckler', needs: {wood: 20, hide: 10}, ilvl: 3}, cuirass: {base: 'cuirass', needs: {hide: 40}, ilvl: 3}, greaves: {base: 'greaves', needs: {hide: 30}, ilvl: 3}, treads: {base: 'treads', needs: {hide: 15}, ilvl: 3},
  bone_bow: {base: 'bow', needs: {wood: 50, bone: 80}, ilvl: 28, forge: true}, bone_cuirass: {base: 'cuirass', needs: {bone: 120, ore: 50}, ilvl: 30, forge: true},
};
export const ORES = {ore: {tier: 'bronze', ilvl: 14, ring: 3}, iron_ore: {tier: 'iron', ilvl: 26, ring: 4}, starmetal_ore: {tier: 'starmetal', ilvl: 48, ring: 5}};
export const FORGE_PLUS = 3;
const METAL = {blade: {ore: 60, wood: 20}, cleaver: {ore: 80, wood: 30}, spear: {ore: 50, wood: 35}, bow: {ore: 30, wood: 50, hide: 10}, helm: {ore: 45, hide: 15},
  dagger: {ore: 40, wood: 15}, maul: {ore: 100, wood: 35}, gauntlets: {ore: 35, hide: 15}, cuirass: {ore: 90, hide: 25}, greaves: {ore: 75, hide: 20}, treads: {ore: 40, hide: 15}, hatchet: {ore: 35, wood: 25}, pickaxe: {ore: 40, wood: 25}, hoe: {ore: 30, wood: 20},
  buckler: {ore: 40, wood: 15}, kite: {ore: 60, wood: 20}, tower: {ore: 90, wood: 30}, spiked: {ore: 55, wood: 20}};
for (const [ore, o] of Object.entries(ORES)) for (const [base, {ore: n, ...rest}] of Object.entries(METAL)) {
  RECIPES[`${o.tier}_${base}`] = {base, ilvl: o.ilvl, metal: true, needs: {[ore]: n, ...rest, ...(ore === 'ore' ? {} : {bone: Math.round(n / 3)})}};
}
export const CRAFT_WEIGHTS = [66, 26, 7, 1];
export function rollCraft(rng, recipe, {hero = true, forge = false, plus = 0, ilvl = null, least = 0} = {}) {
  const r = RECIPES[recipe];
  let at = rng() * 100, rarity = 0;
  for (let i = 0; i < 4; i++) { if (at < CRAFT_WEIGHTS[i]) { rarity = i; break; } at -= CRAFT_WEIGHTS[i]; }
  if (!hero) rarity = 0; else if (!forge) rarity = Math.min(rarity, 2);
  if (hero) rarity = Math.max(rarity, least);
  return rollItem(rng, {ilvl: (ilvl ?? r.ilvl) + (forge && r.metal ? FORGE_PLUS : 0) + plus, rarity, base: r.base});
}

export const ESSENCES = ['dust', 'crystal', 'shard'];
export function salvageOf(item) {
  const k = 1 + bandOf(item.ilvl), got = [{dust: 2}, {dust: 3, crystal: 1}, {dust: 4, crystal: 2, shard: 1}, {crystal: 3, shard: 3}, {crystal: 3, shard: 2}][item.rarity];
  return Object.fromEntries(Object.entries(got).map(([e, n]) => [e, e === 'dust' ? Math.round(n * k * 1.5) : n * k]));
}
export const ENCHANT = {reforge: {needs: {crystal: 2, dust: 4}}, imbue: {needs: {dust: 8, crystal: 1}}, ascend: {needs: {shard: 2, crystal: 3}, chance: 0.4}};
export const enchantCost = (how, item) => Object.fromEntries(Object.entries(ENCHANT[how].needs).map(([e, n]) => [e, n * (1 + bandOf(item.ilvl))]));
function newAffix(rng, item, not = [], rarity = Math.max(1, item.rarity)) {
  const taken = new Set([...item.affixes.map(([k]) => AFFIXES[k].group ?? k), ...not]), free = sidesFree(item.affixes, rarity);
  const pool = Object.values(AFFIXES).filter(a => a.bases.includes(item.base) && !taken.has(a.group ?? a.id) && free.has(a.side));
  if (!pool.length) return null;
  const a = weighted(rng, pool);
  return [a.id, rollAffixValue(rng, a.id, item.ilvl)];
}
const redur = item => { const f = item.durMax ? item.dur / item.durMax : 1; item.durMax = durMost(item); item.dur = Math.round(item.durMax * f); return item; };
export function reforge(rng, item, id) {
  if (item.runeword) return null;
  const i = item.affixes.findIndex(([k]) => k === id);
  if (i < 0) return null;
  const rest = {...item, affixes: item.affixes.filter((_, j) => j !== i)}, a = newAffix(rng, rest, [AFFIXES[id].group ?? id]);
  if (!a) return null;
  rest.affixes.splice(i, 0, a);
  return redur(rest);
}
export function imbue(rng, item) {
  if (item.runeword) return null;
  if (item.rarity > 1 || (item.rarity === 1 && item.affixes.length >= 2)) return null;
  const a = newAffix(rng, item);
  return a ? redur({...item, rarity: 1, affixes: [...item.affixes, a]}) : null;
}
export function rebaseItem(rng, item, to) {
  const g = REBASE.groups.find(x => x.includes(item.base));
  if (!g || !g.includes(to) || to === item.base || !BASES[to] || item.rarity > 2 || item.legendary != null || item.piece != null || item.corrupted || item.mirrored || item.unid || item.beast) return null;
  if (!item.affixes.every(([k]) => AFFIXES[k]?.bases.includes(to))) return null;
  const out = {...item, base: to};
  delete out.implicit;
  const imp = rollImplicit(rng, to, item.ilvl);
  if (imp) out.implicit = imp;
  return redur(out);
}
export function tierUp(rng, item, chance) {
  let n = 0;
  const affixes = item.affixes.map(([k, v]) => { const t = affixTier(k, v, item.ilvl); if (t > 1 && rng() < chance) { n++; return [k, rollAffixValue(rng, k, item.ilvl, t - 1)]; } return [k, v]; });
  return n ? {item: redur({...item, affixes}), n} : {item, n};
}
export function ascend(rng, item) {
  if (item.beast) return null;
  if (item.runeword) return null;
  if (item.rarity !== 1) return null;
  if (rng() >= ENCHANT.ascend.chance) return {...item, failed: true};
  const out = {...item, rarity: 2, affixes: [...item.affixes]};
  while (out.affixes.length < 3) { const a = newAffix(rng, out, [], 2); if (!a) break; out.affixes.push(a); }
  return redur(out);
}
const cur = (tier, w, en, zh, dEn, dZh, extra = {}) => ({tier, w, name: {en, zh}, does: {en: dEn, zh: dZh}, ...extra});
export const ESSENCE_AFFIX = {essence_fury: ['damage', 'Essence of Fury', '怒火精华'], essence_hawk: ['crit', 'Essence of the Hawk', '鹰眼精华'],
  essence_bear: ['hp', 'Essence of the Bear', '巨熊精华'], essence_iron: ['armor', 'Essence of Iron', '铁壁精华'],
  essence_magpie: ['magicFind', 'Essence of the Magpie', '喜鹊精华'], essence_sage: ['xp', 'Essence of the Sage', '智者精华']};
export const CURRENCIES = {
  wakestone: cur(0, 20, 'Wakestone', '启灵石', 'A plain piece becomes runed, with one affix.', '凡品变符刻，带 1 条词缀。'),
  shiftrune: cur(0, 25, 'Shiftrune', '易符石', 'Rerolls a runed piece\'s affixes.', '重洗符刻装备的词缀。'),
  addrune: cur(0, 18, 'Addrune', '添符石', 'Adds an affix to a runed piece with one.', '给只有 1 条词缀的符刻装备加 1 条。'),
  whetstone: cur(0, 14, 'Whetstone', '磨刀石', 'Weapon quality: +5% on a plain piece, +2% runed, +1% better (up to 20%, more damage).', '武器品质：凡品 +5%，符刻 +2%，更高 +1%（上限 20%，加伤害）。'),
  plating: cur(0, 14, 'Plating', '护甲片', 'Armor quality: +5% on a plain piece, +2% runed, +1% better (up to 20%, more armor).', '护甲品质：凡品 +5%，符刻 +2%，更高 +1%（上限 20%，加护甲）。'),
  clearwater: cur(0, 9, 'Clearwater', '净水', 'Washes a runed or treasured piece back to plain.', '把符刻或珍藏装备洗回凡品。'),
  crownseal: cur(1, 40, 'Crownseal', '王冠印', 'A runed piece becomes treasured, keeping its affixes and adding one.', '符刻升珍藏，保留原词缀再加 1 条。'),
  goldmelt: cur(1, 30, 'Goldmelt', '熔金石', 'A plain piece becomes treasured (3 or 4 affixes).', '凡品直接变珍藏（3~4 条词缀）。', {keep: 0.5}),
  stormstone: cur(1, 30, 'Stormstone', '乱流石', 'Rerolls a treasured piece\'s affixes.', '重洗珍藏装备的全部词缀。'),
  starseal: cur(2, 30, 'Starseal', '星辉印', 'Adds an affix to a treasured piece (up to 4).', '给珍藏装备加 1 条词缀（最多 4 条）。'),
  oraclestone: cur(2, 35, 'Oraclestone', '神谕石', 'Rerolls the values of a piece\'s affixes, keeping them.', '不换词缀，只重洗数值。'),
  voidstone: cur(2, 35, 'Voidstone', '湮灭石', 'Removes one affix at random.', '随机去掉 1 条词缀。'),
  chancestone: cur(1, 14, 'Chancestone', '机会石', 'A plain piece becomes a random grade: runed 74%, treasured 23%, mythic 3%.', '凡品随机变品质：符刻 74%，珍藏 23%，神话 3%。', {keep: 0.5}),
  blessstone: cur(1, 14, 'Blessstone', '祝福石', 'Rerolls the value of a piece\'s base affix; a piece from before base affixes gains its base\'s.', '重洗装备基底自带词缀的数值；还没有基底词缀的旧装备会获得一条。'),
  chiselstone: cur(0, 12, 'Chiselstone', '凿孔石', 'Rerolls how many sockets an empty-socketed piece has: up to 3 plain, 2 runed, 1 treasured.', '重洗装备的孔数（孔里不能有宝石）：凡品最多 3 孔，符刻 2 孔，珍藏 1 孔。'),
  linkstone: cur(1, 10, 'Linkstone', '链结石', 'Rerolls how many of a piece\'s sockets are linked (3 sockets: 1, 2 or 3 linked 60/30/10%; 2 sockets: 1 or 2 linked 70/30%); each gem linked adds 20% more for each other gem linked with it.', '重洗装备的孔位连接数（3 孔：1、2、3 连的概率 60%、30%、10%；2 孔：1、2 连 70%、30%）；相连孔位里的每颗宝石，每多连一颗，效果 +20%。'),
  ...Object.fromEntries(Object.entries(ESSENCE_AFFIX).map(([k, [id, en, zh]]) => [k, cur(1, 3, en, zh,
    `A plain or treasured piece becomes treasured with ${AFFIXES[id].name.en} for certain (T2-T4), the rest rolled anew.`, `凡品或珍藏装备变成珍藏，必定带「${AFFIXES[id].name.zh}」（T2–T4），其余词缀重新随机。`, {essence: id, keep: 0.5})])),
  blightheart: cur(3, 0, 'Blightheart', '腐化之心', 'Corrupts a piece, a quarter each: nothing; one more line, a corrupted affix of its own (one more socket, damage to elites, a chance to strike twice, life leech); its affixes all rerolled, its grade kept; or one lost. After, its affixes stay as they are; enhancement, fineforging, quality and gems still go on.', '腐化装备，各 25%：不变；多一条只有腐化才有的词缀（多一个孔、对精英伤害、连击、吸血）；词缀全部重来但品级不变；或失去一条。之后词缀不能再改，强化、精锻、加品质和镶宝石照常。'),
  mirrorglass: cur(3, 0, 'Mirrorglass', '倒影镜', 'Makes a copy of a piece; the copy takes nothing more.', '复制一件装备，复制品不能再改。'),
};
export const CURRENCY_DROP = {normal: {chance: 0.045, tiers: [85, 13, 2]},
  rift: {chance: 0.15, tiers: [72, 22, 6], blight: 0.04}, elite: {chance: 0.3, tiers: [60, 30, 10]},
  guardian: {count: 2, tiers: [45, 38, 17], blight: 0.08}, boss: {count: 3, tiers: [35, 42, 23], mirror: 0.005},
  bounty: {count: 1, tiers: [75, 22, 3]}, bountyElite: {count: 2, tiers: [60, 32, 8]}};
export const CURRENCY_LEVELS = [1, 7, 19];
export const currencyTop = (level, source) => Math.max(0, Math.min(CURRENCY_LEVELS.length - 1, CURRENCY_LEVELS.filter(l => level >= l).length - 1 + (source === 'elite' || source === 'rift' ? 1 : 0)));
export function rollCurrency(rng, {source = 'normal', mf = 0, rift = false, level = null}) {
  const t = CURRENCY_DROP[source], out = {}, give = k => { out[k] = (out[k] || 0) + 1; };
  const n = t.count ?? (rng() < t.chance ? 1 : 0);
  for (let i = 0; i < n; i++) for (let again = true; again;) {
    again = false;
    const top = level == null ? Infinity : currencyTop(level, source);
    const w = t.tiers.map((x, j) => (j > top ? 0 : x * (j ? 1 + Math.max(0, mf) / 100 : 1)));
    let at = rng() * w.reduce((a, b) => a + b, 0), tier = 0;
    for (let j = 0; j < w.length; j++) { if (at < w[j]) { tier = j; break; } at -= w[j]; }
    const rows = Object.entries(CURRENCIES).filter(([, c]) => c.tier === tier);
    let pick = rng() * rows.reduce((a, [, c]) => a + c.w, 0);
    for (const [k, c] of rows) { if (pick < c.w) { if (c.keep == null || rng() < c.keep) give(k); else again = t.count != null; break; } pick -= c.w; }
  }
  if ((t.blight || 0) && (rift || source === 'guardian') && rng() < t.blight) give('blightheart');
  if (t.mirror && rng() < t.mirror) give('mirrorglass');
  return out;
}
const rollValue = (rng, id, ilvl, tier) => rollAffixValue(rng, id, ilvl, tier ?? rollTier(rng));
function rerolled(rng, item, rarity) {
  const fresh = rollItem(rng, {ilvl: item.ilvl, rarity, base: item.base});
  return {...item, rarity, affixes: fresh.affixes};
}
const weapon = item => !!(BASES[item.base].damage || BASES[item.base].does), armored = item => !!BASES[item.base].armor;
export const COMPANION_TAKES = ['stormstone', 'oraclestone', 'voidstone', 'starseal', ...Object.keys(ESSENCE_AFFIX)];
function companionCurrency(rng, it, key) {
  const who = companionOf(it), name = who.name.en, free = it.free ?? [], pool = companionPool(it), most = who.lines.most;
  if (!COMPANION_TAKES.includes(key)) return {error: `${name} takes only ${COMPANION_TAKES.join(', ')}, on her free lines`};
  let next;
  if (key === 'starseal') { if (free.length >= most) return {error: `${name} has ${most} free lines, the most`}; next = freeLines(rng, pool, free.length + 1, free); }
  else if (!free.length && !ESSENCE_AFFIX[key]) return {error: `${name} has no free line: a starseal adds one`};
  else if (key === 'stormstone') next = freeLines(rng, pool, free.length);
  else if (key === 'oraclestone') next = free.map(([k, tier]) => [k, tier, Math.round(rng() * 1000) / 1000]);
  else if (key === 'voidstone') { const i = Math.floor(rng() * free.length); next = free.filter((_, j) => j !== i); }
  else {
    const id = ESSENCE_AFFIX[key][0];
    if (!pool.includes(id)) return {error: `${name} takes no ${AFFIXES[id].name.en} line`};
    next = freeLines(rng, pool, Math.max(1, free.length), [freeLine(rng, id, rollTier(rng, [2, 3, 4]))]);
  }
  return {item: (it.daisy ? daisyAt : lunaAt)({...it, free: next}, it.ilvl)};
}
export function useCurrency(rng, item, key) {
  if (item.daisy || item.luna) return companionCurrency(rng, item, key);
  if (!own(CURRENCIES, key)) return {error: 'no such currency'};
  if (item.mirrored) return {error: 'a mirrored piece takes nothing more'};
  if (item.corrupted && !CORRUPT_TAKES.includes(key)) return {error: 'a corrupted piece takes only quality now (a whetstone or plating); its affixes stay as they are'};
  if (item.runeword && !RUNEWORD_TAKES.includes(key)) return {error: RUNEWORD_LOCK};
  if (item.beast && !BEAST_TAKES.includes(key)) return {error: BEAST_LOCK};
  const r = item.rarity, n = item.affixes.length;
  if (item.unid) return {error: 'identify it first (the elder, in the camp)'};
  const takes = ['whetstone', 'plating', 'blightheart', 'mirrorglass', 'blessstone', 'linkstone', ...(r === 3 ? ['oraclestone'] : [])];
  if (r >= 3 && !takes.includes(key)) return {error: `a ${r === 3 ? 'mythic' : 'set'} piece takes only ${takes.join(', ')}`};
  const done = it => ({item: redur(it)});
  switch (key) {
    case 'wakestone': { if (r !== 0) return {error: 'a wakestone works on a plain piece'}; const a = newAffix(rng, item); return a ? done({...item, rarity: 1, affixes: [a]}) : {error: 'no affix fits it'}; }
    case 'shiftrune': return r === 1 ? done(rerolled(rng, item, 1)) : {error: 'a shiftrune works on a runed piece'};
    case 'addrune': { if (r !== 1 || n !== 1) return {error: 'an addrune works on a runed piece with one affix'}; const a = newAffix(rng, item); return a ? done({...item, affixes: [...item.affixes, a]}) : {error: 'no other affix fits it'}; }
    case 'whetstone': case 'plating': {
      if (key === 'whetstone' ? !weapon(item) : !armored(item)) return {error: key === 'whetstone' ? 'a whetstone works on a weapon' : 'plating works on armor'};
      if ((item.quality || 0) >= 20) return {error: 'it is at 20% quality already'};
      return done({...item, quality: Math.min(20, (item.quality || 0) + [5, 2, 1, 1, 1][r])});
    }
    case 'clearwater': return r === 1 || r === 2 ? done({...item, rarity: 0, affixes: []}) : {error: 'clearwater works on a runed or treasured piece'};
    case 'crownseal': { if (r !== 1) return {error: 'a crownseal works on a runed piece'}; const a = newAffix(rng, item, [], 2); return done({...item, rarity: 2, affixes: a ? [...item.affixes, a] : [...item.affixes]}); }
    case 'goldmelt': return r === 0 ? done(rerolled(rng, item, 2)) : {error: 'a goldmelt works on a plain piece'};
    case 'stormstone': return r === 2 ? done(rerolled(rng, item, 2)) : {error: 'a stormstone works on a treasured piece'};
    case 'starseal': { if (r !== 2 || n >= 4) return {error: 'a starseal works on a treasured piece with fewer than 4 affixes'}; const a = newAffix(rng, item); return a ? done({...item, affixes: [...item.affixes, a]}) : {error: 'no other affix fits it'}; }
    case 'oraclestone': return n ? done({...item, affixes: item.affixes.map(([k, v]) => [k, rollValue(rng, k, item.ilvl, affixTier(k, v, item.ilvl))]),
      ...(r === 3 ? {relic: RELIC[0] + Math.floor(rng() * (RELIC[1] - RELIC[0] + 1))} : {})}) : {error: 'it has no affixes to reroll'};
    case 'chancestone': {
      if (r !== 0) return {error: 'a chancestone works on a plain piece'};
      const roll = rng(), to = roll < 0.74 ? 1 : roll < 0.97 ? 2 : 3, fresh = rollItem(rng, {ilvl: item.ilvl, rarity: to, base: item.base});
      return done({...item, rarity: fresh.rarity, affixes: fresh.affixes, legendary: fresh.legendary, ...(fresh.relic ? {relic: fresh.relic} : {}), ...(fresh.fixed ? {fixed: true} : {})});
    }
    case 'blessstone': {
      const range = implicitRange(item.base, item.ilvl);
      if (!range) return {error: 'its base has no base affix (rings and amulets have their fixed ones)'};
      return done({...item, implicit: rollImplicit(rng, item.base, item.ilvl)});
    }
    case 'chiselstone': {
      const most = [3, 2, 1][r];
      if (!slotClass(item.base) || !most) return {error: 'a chiselstone works on plain, runed or treasured weapons and armour'};
      if ((item.gems ?? []).length) return {error: 'its sockets hold gems: a chiselstone works on empty sockets'};
      const holes = 1 + Math.floor(rng() * most);
      return done({...item, sockets: holes, gems: [], links: Math.min(item.links || 1, holes)});
    }
    case 'linkstone': {
      if ((item.sockets || 0) < 2) return {error: 'a linkstone needs two sockets at least'};
      return done({...item, links: rollLinks(rng, item.sockets)});
    }
    case 'voidstone': { if (!n) return {error: 'it has no affixes to remove'}; const i = Math.floor(rng() * n); return done({...item, affixes: item.affixes.filter((_, j) => j !== i)}); }
    case 'blightheart': {
      const roll = Math.floor(rng() * 4), out = {...item, corrupted: true};
      let outcome = ['nothing', 'implicit', 'rerolled', 'lost'][roll];
      if (roll === 1) {
        const pool = Object.keys(CORRUPT_AFFIXES).filter(k => !CORRUPT_AFFIXES[k].socket || BASES[item.base].damage || BASES[item.base].armor || BASES[item.base].does), k = pool[Math.floor(rng() * pool.length)];
        if (CORRUPT_AFFIXES[k].socket) Object.assign(out, {corrupt: [k, 1], sockets: (item.sockets || 0) + 1, gems: item.gems ?? []});
        else { const [lo, hi] = corruptRange(k, item.ilvl); out.corrupt = [k, Math.round((lo + rng() * (hi - lo)) * 10) / 10]; }
      } else if (roll === 2) {
        if (r === 4) outcome = 'nothing';
        else Object.assign(out, r === 3 ? {affixes: item.affixes.map(([k]) => [k, rollValue(rng, k, item.ilvl)])} : rerolled(rng, item, r || 1 + Math.floor(rng() * 2)), {corrupted: true});
      } else if (roll === 3) {
        if (n) { const i = Math.floor(rng() * n); out.affixes = item.affixes.filter((_, j) => j !== i); } else outcome = 'nothing';
      }
      return {...done(out), outcome};
    }
    case 'mirrorglass': return {item, copy: {...item, affixes: item.affixes.map(x => [...x]), mirrored: true}};
    default: {
      const id = CURRENCIES[key].essence;
      if (!id) break;
      if (r !== 0 && r !== 2) return {error: 'an essence works on a plain or treasured piece'};
      if (!AFFIXES[id].bases.includes(item.base)) return {error: `${AFFIXES[id].name.en} does not go on a ${item.base}`};
      const sure = [id, rollAffixValue(rng, id, item.ilvl, rollTier(rng, [2, 3, 4]))], out = {...item, rarity: 2, affixes: [sure], legendary: null};
      const want = 3 + Math.floor(rng() * 2);
      while (out.affixes.length < want) { const a = newAffix(rng, out, [], 2); if (!a) break; out.affixes.push(a); }
      return done(out);
    }
  }
  return {error: 'no such currency'};
}
export const BENCH = {coins: 40, currency: ['', 'addrune', 'starseal']};
export const benchCost = item => ({coins: BENCH.coins * (1 + bandOf(item.ilvl)), currency: BENCH.currency[item.rarity] || null});
export function benchAffix(rng, item, id) {
  if (item.unid) return {error: 'identify it first (the elder, in the camp)'};
  if (item.corrupted || item.mirrored) return {error: 'a corrupted or mirrored piece\'s affixes stay as they are'};
  if (item.runeword) return {error: RUNEWORD_LOCK};
  if (item.crafted) return {error: 'the smith has worked this piece already'};
  if (item.rarity !== 1 && item.rarity !== 2) return {error: 'the smith works runed and treasured pieces'};
  if (item.affixes.length >= (item.rarity === 1 ? 2 : 4)) return {error: 'it has no room for another affix'};
  const a = AFFIXES[id];
  if (!a || !a.bases.includes(item.base)) return {error: `that affix does not go on a ${item.base}: one of ${Object.values(AFFIXES).filter(x => x.bases.includes(item.base)).map(x => x.id).join(', ')}`};
  if (item.affixes.some(([k]) => (AFFIXES[k].group ?? k) === (a.group ?? a.id))) return {error: 'it has that affix (or one of its kind) already'};
  if (!sidesFree(item.affixes, item.rarity).has(a.side)) return {error: `it has no room for another ${a.side} (at most ${AFFIX_SIDES[item.rarity]} a side on a ${RARITIES[item.rarity].key} piece)`};
  return {item: redur({...item, affixes: [...item.affixes, [id, rollAffixValue(rng, id, item.ilvl, rollTier(rng, [3, 4, 5]))]], crafted: id})};
}
export const REFINE = {coins: 20, mythic: 3, lock: 2, goods: {dust: 4, crystal: 1}, ap: 1, ms: 1200};
export const refineCost = (item, kept = 0) => {
  const k = 1 + bandOf(item.ilvl);
  return {coins: REFINE.coins * k * (item.rarity === 3 ? REFINE.mythic : 1) * REFINE.lock ** kept, goods: Object.fromEntries(Object.entries(REFINE.goods).map(([g, n]) => [g, n * k]))};
};
export function refineBlock(item, keep = []) {
  if (item.daisy || item.luna) return `${companionOf(item).name.en}'s lines are her own: currencies reroll her free lines`;
  if (item.unid) return 'identify it first (the elder, in the camp)';
  if (item.corrupted || item.mirrored) return 'a corrupted or mirrored piece\'s affixes stay as they are';
  if (item.runeword) return RUNEWORD_LOCK;
  if (item.rarity === 4) return 'a set piece\'s affixes are its set\'s own, at their best: nothing to refine';
  if (item.rarity !== 2 && item.rarity !== 3) return 'the smith refines treasured and mythic pieces';
  const ids = item.affixes.map(([k]) => k), odd = keep.find(k => !ids.includes(k));
  if (odd != null) return `it has no ${odd} to keep; its affixes: ${ids.join(', ') || 'none'}`;
  if (!ids.length || keep.length >= ids.length) return 'keep fewer than all its affixes: at least one is drawn anew';
  return null;
}
export function refine(rng, item, keep = []) {
  const why = refineBlock(item, keep);
  if (why) return {error: why};
  if (item.fixed) return {item: redur({...item, affixes: item.affixes.map(([k, v]) => (keep.includes(k) ? [k, v] : [k, rollAffixValue(rng, k, item.ilvl)]))})};
  let out = {...item, affixes: item.affixes.filter(([k]) => keep.includes(k))};
  while (out.affixes.length < item.affixes.length) {
    const a = newAffix(rng, out, [], item.rarity);
    if (!a) break;
    out = {...out, affixes: [...out.affixes, a]};
  }
  return {item: redur(out)};
}
export function fitBlock(item) {
  if (item.daisy || item.luna) return `${companionOf(item).name.en}'s lines are her own: the smith does not fit her`;
  if (item.unid) return 'identify it first (the elder, in the camp)';
  if (item.rarity !== 3 || item.legendary == null) return 'the smith fits mythic pieces alone';
  if (item.fixed) return 'its affixes are its mythic\'s own already: a piece is fitted once (refine it to draw their tiers anew)';
  if (!MYTHIC_AFFIXES[item.legendary]) return 'this mythic has no affixes of its own';
  if (item.corrupted || item.mirrored) return 'a corrupted or mirrored piece\'s affixes stay as they are';
  return null;
}
export function fitMythic(rng, item) {
  const why = fitBlock(item);
  if (why) return {error: why};
  return {item: redur({...item, affixes: mythicLines(rng, item.legendary).map(k => [k, rollAffixValue(rng, k, item.ilvl)]), fixed: true})};
}
export const GEMS = {
  ruby: {name: {en: 'Ruby', zh: '红宝石'}, color: '#e8384a', weapon: ['damage', [6, 9, 13, 18, 25]], armor: ['hp', [12, 22, 34, 48, 66]]},
  sapphire: {name: {en: 'Sapphire', zh: '蓝宝石'}, color: '#3e7ae8', weapon: ['critDamage', [8, 12, 18, 25, 34]], armor: ['xp', [1, 2, 3, 4, 5]]},
  topaz: {name: {en: 'Topaz', zh: '黄玉'}, color: '#f2c94c', weapon: ['crit', [1, 2, 3, 4, 6]], armor: ['magicFind', [2, 3, 4, 6, 8]]},
  emerald: {name: {en: 'Emerald', zh: '祖母绿'}, color: '#3ec46a', weapon: ['beast', [6, 10, 15, 21, 28]], armor: ['stride', [2, 3, 5, 7, 9]]},
  amethyst: {name: {en: 'Amethyst', zh: '紫水晶'}, color: '#a55be0', weapon: ['undead', [6, 10, 15, 21, 28]], armor: ['thorns', [3, 5, 8, 11, 15]]},
  amber: {name: {en: 'Amber', zh: '琥珀'}, color: '#e89a2c', family: 'beast', weapon: ['res_venom', [1.5, 2.5, 4, 5.5, 7.5]], armor: ['res_venom', [3, 5, 8, 11, 15]]},
  obsidian: {name: {en: 'Obsidian', zh: '黑曜石'}, color: '#5a4a6e', family: 'demon', weapon: ['demon', [6, 10, 15, 21, 28]], armor: ['res_fire', [3, 5, 8, 11, 15]]},
  moonstone: {name: {en: 'Moonstone', zh: '月长石'}, color: '#bcd4e6', family: 'undead', weapon: ['res_shadow', [1.5, 2.5, 4, 5.5, 7.5]], armor: ['res_shadow', [3, 5, 8, 11, 15]]},
};
export const FAMILY_GEM = {normal: 0.02, elite: 0.10};
export function rollFamilyGem(rng, {family, level = 1, elite = false}) {
  const type = Object.keys(GEMS).find(k => GEMS[k].family === family);
  if (!type || rng() >= FAMILY_GEM[elite ? 'elite' : 'normal']) return null;
  return `gem_${type}_${Math.min(5, 1 + Math.floor(level / 18) + (elite ? 1 : 0) + (rng() < 0.15 ? 1 : 0))}`;
}
export const GEM_GRADES = [{en: 'Chipped', zh: '碎裂的'}, {en: 'Flawed', zh: '瑕疵的'}, {en: '', zh: ''}, {en: 'Flawless', zh: '无瑕的'}, {en: 'Perfect', zh: '完美的'}];
export const GEM_KEYS = Object.keys(GEMS).flatMap(k => [1, 2, 3, 4, 5].map(g => `gem_${k}_${g}`));
export const gemOf = key => { const [, type, g] = /^gem_([a-z]+)_([1-5])$/.exec(String(key)) ?? []; return type && GEMS[type] ? {type, grade: Number(g)} : null; };
export const gemName = (key, lang = 'en') => { const g = gemOf(key); if (!g) return key; const p = GEM_GRADES[g.grade - 1][lang]; return lang === 'zh' ? `${p}${GEMS[g.type].name.zh}` : `${p ? p + ' ' : ''}${GEMS[g.type].name.en}`; };
const slotClass = base => (BASES[base].damage || BASES[base].does ? 'weapon' : BASES[base].armor ? 'armor' : null);
function gemAdds(item, key, i = 99) {
  const g = gemOf(key), cls = item.daisy || item.luna ? 'weapon' : slotClass(item.base);
  if (!g || !cls) return null;
  const [k, vals] = GEMS[g.type][cls];
  return {id: k, value: Math.round(vals[g.grade - 1] * linkBonus(item, i) * (1 + gemMore(item)) * 10) / 10, name: AFFIXES[k].name.en, name_zh: AFFIXES[k].name.zh};
}
export const LINK = 0.2;
export const LINK_ODDS = {1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1]};
export function rollLinks(rng, holes) {
  const odds = LINK_ODDS[holes] ?? [1];
  let r = rng();
  for (let n = 0; n < odds.length; n++) { if (r < odds[n]) return n + 1; r -= odds[n]; }
  return odds.length;
}
export function linkBonus(item, i) {
  const n = Math.min(item.links || 1, (item.gems ?? []).length);
  return i < n ? 1 + LINK * (n - 1) : 1;
}
function gemValue(item, key, id) {
  const g = gemOf(key), cls = item.daisy || item.luna ? 'weapon' : slotClass(item.base);
  if (!g || !cls) return 0;
  const [k, vals] = GEMS[g.type][cls];
  return k === id ? vals[g.grade - 1] * (1 + gemMore(item)) : 0;
}
export const GEM_CAP = {damage: 60, critDamage: 80, crit: 8, beast: 40, undead: 40, hp: 120, xp: 12, thorns: 20, demon: 40, res_venom: 30, res_fire: 30, res_shadow: 30};
export const DECAY = {movement: 40, gathering: 60, harvest: 40, growth: 40, treasure: 60, vigor: 50, barrier: 12, crit: 40, critDamage: 120};
export const HALVE = {movement: 100, growth: 60};
export const decayed = (points, line) => (points > line ? line * (1 + Math.log(points / line)) : Math.max(0, points));
export const halved = (k, points) => HALVE[k] / (HALVE[k] + points);
export const gemPart = (item, id) => (!item || item.unid ? 0 : (item.gems ?? []).reduce((n, g, i) => n + gemValue(item, g, id) * linkBonus(item, i), 0));
export const gemOver = (items, id) => (GEM_CAP[id] == null ? 0 : Math.max(0, items.reduce((s, i) => s + gemPart(i, id), 0) - GEM_CAP[id]));
export const TOP_SOCKETS = {one: 0.13, two: 0.02, most: 2, price: 2};
export const socketMost = item => (item.rarity >= 3 ? TOP_SOCKETS.most : 3) + (item.corrupt?.[0] === 'corrupt_socket' ? 1 : 0);
export const socketPrice = item => (60 + 4 * item.ilvl) * ((item.sockets || 0) + 1) * (item.rarity >= 3 ? TOP_SOCKETS.price : 1);
function rollSockets(rng, base, rarity) {
  if (!slotClass(base)) return 0;
  if (rarity > 2) { const r = rng(); return r < TOP_SOCKETS.two ? 2 : r < TOP_SOCKETS.two + TOP_SOCKETS.one ? 1 : 0; }
  const [chance, most] = [[0.4, 3], [0.25, 2], [0.15, 1]][rarity];
  return rng() < chance ? 1 + Math.floor(rng() * most) : 0;
}
export const GEM_DROP = {normal: 0.03, rift: 0.06, elite: 0.15, guardian: 1, boss: 1};
const GEM_FIVE = ['ruby', 'sapphire', 'topaz', 'emerald', 'amethyst'];
export function rollGem(rng, {source = 'normal', level = 1}) {
  if (rng() >= GEM_DROP[source]) return null;
  const grade = Math.min(5, 1 + Math.floor(level / 18) + (source === 'elite' ? 1 : source === 'guardian' || source === 'boss' ? 2 : 0) + (rng() < 0.15 ? 1 : 0));
  return `gem_${GEM_FIVE[Math.floor(rng() * 5)]}_${grade}`;
}
export function socketGem(item, key, at = null) {
  if (item.unid) return {error: 'identify it first (the elder, in the camp)'};
  if (!gemOf(key)) return {error: `gem: one of gem_<kind>_<grade>, kinds ${Object.keys(GEMS).join(', ')}`};
  if (!item.sockets) return {error: 'it has no sockets (the smith can open one)'};
  const had = item.gems ?? [];
  let gems = null, replaced = null;
  if (at != null) {
    if (!Number.isInteger(at) || at < 1 || at > item.sockets) return {error: `at: a socket of its ${item.sockets}, 1 to ${item.sockets}`};
    if (at <= had.length) {
      if (item.runeword) return {error: 'a runeword piece\'s gems are its runeword: none is set over'};
      gems = [...had]; replaced = gems[at - 1]; gems[at - 1] = key;
    }
  }
  if (!gems && had.length >= item.sockets) return {error: `its sockets are full: name one to set it over ("at": 1 to ${item.sockets}); the gem in it is gone`};
  const out = {...item, gems: gems ?? [...had, key]};
  if (out.gems.length === out.sockets && out.rarity === 0 && !out.beast) {
    const kinds = out.gems.map(g => gemOf(g).type).join(','), rw = Object.entries(RUNEWORDS).find(([, r]) => r.slots.includes(BASES[out.base].slot) && r.gems.join(',') === kinds);
    if (rw) out.runeword = rw[0];
  }
  return {item: redur(out), ...(replaced ? {replaced} : {})};
}

export const RUNEWORD_LOCK = 'a runeword piece takes no affix and no other grade: its runeword is its own (quality, its base affix, links, the mirror and enhancement still work)';
export const RUNEWORD_TAKES = ['whetstone', 'plating', 'blessstone', 'linkstone', 'mirrorglass'];
export const RUNEWORDS = {
  thunderOath: {name: {en: 'Thunder Oath', zh: '雷誓'}, slots: ['weapon'], gems: ['topaz', 'ruby', 'topaz'], bonus: {damage: 35, crit: 6, critDamage: 30}},
  huntersMoon: {name: {en: 'Hunter\'s Moon', zh: '猎月'}, slots: ['weapon'], gems: ['emerald', 'sapphire'], bonus: {beast: 40, crit: 5, damage: 18}},
  lastLight: {name: {en: 'Last Light', zh: '余光'}, slots: ['weapon'], gems: ['amethyst', 'sapphire', 'ruby'], bonus: {undead: 60, damage: 25, hp: 40}},
  boneWard: {name: {en: 'Bone Ward', zh: '骨守'}, slots: ['chest', 'legs'], gems: ['amethyst', 'ruby', 'amethyst'], bonus: {hp: 90, thorns: 20, food: 25}},
  sagesCrown: {name: {en: 'Sage\'s Crown', zh: '智者之冠'}, slots: ['head'], gems: ['sapphire', 'sapphire'], bonus: {xp: 15, crit: 4, magicFind: 10}},
  steadyHand: {name: {en: 'Steady Hand', zh: '稳手'}, slots: ['hands'], gems: ['topaz', 'ruby'], bonus: {crit: 4, damage: 12}},
  bastion: {name: {en: 'Bastion', zh: '堡垒'}, slots: ['offhand'], gems: ['ruby', 'sapphire'], bonus: {block: 10, hp: 60, barrier: 8}},
  wayfarer: {name: {en: 'Wayfarer', zh: '远行'}, slots: ['feet'], gems: ['emerald', 'topaz'], bonus: {stride: 18, magicFind: 20}},
};

export const SETS = {
  thornwarden: {name: {en: 'Thornwarden\'s Vigil', zh: '棘守者的守望'}, bonus: [{pieces: 2, add: {hp: 60, thorns: 15}}, {pieces: 4, add: {damage: 25, crit: 5, food: 30}}]},
  ashwalker: {name: {en: 'Ashwalker\'s Regalia', zh: '灰行者的礼装'}, bonus: [{pieces: 2, add: {damage: 20, critDamage: 25}}, {pieces: 4, add: {crit: 8, stride: 10, undead: 30}}]},
  pilgrim: {name: {en: 'Starlit Pilgrim', zh: '星辉朝圣者'}, bonus: [{pieces: 2, add: {xp: 10, magicFind: 15}}, {pieces: 4, add: {damage: 30, hp: 80, beast: 25}}]},
  abyssal: {abyss: true, name: {en: 'Abyssal Vanguard', zh: '深渊先锋'}, bonus: [{pieces: 2, add: {hp: 90, damage: 18}}, {pieces: 4, add: {critDamage: 45, crit: 6, undead: 30, magicFind: 20}}]},
  hollowcrown: {abyss: true, name: {en: 'Hollow King\'s Regalia', zh: '空王遗装'}, bonus: [{pieces: 2, add: {damage: 22, critDamage: 30}}, {pieces: 4, add: {crit: 7, hp: 110, undead: 35, xp: 10}}]},
  frostseer: {abyss: true, name: {en: 'Frost Seer\'s Shroud', zh: '霜咏者法衣'}, bonus: [{pieces: 2, add: {hp: 100, thorns: 20}}, {pieces: 4, add: {damage: 30, crit: 6, critDamage: 35, magicFind: 15}}]},
};
const piece = (id, set, base, en, zh, affixes, rare = false) => [id, {id, set, base, name: {en, zh}, affixes: affixes.map(k => [k]), ...(rare ? {rare: true} : {})}];
export const SET_PIECES = Object.fromEntries([
  piece(201, 'thornwarden', 'blade', 'Thornwarden\'s Edge', '棘守者之刃', ['damage', 'beast'], true), piece(202, 'thornwarden', 'helm', 'Thornwarden\'s Visor', '棘守者面甲', ['hp', 'crit']),
  piece(203, 'thornwarden', 'cuirass', 'Thornwarden\'s Bark', '棘守者树皮甲', ['armor', 'thorns']), piece(204, 'thornwarden', 'treads', 'Thornwarden\'s Roots', '棘守者根靴', ['stride', 'hp']),
  piece(211, 'ashwalker', 'cleaver', 'Ashwalker\'s Cinder', '灰行者余烬斧', ['damage', 'critDamage'], true), piece(212, 'ashwalker', 'helm', 'Ashwalker\'s Hood', '灰行者兜帽', ['crit', 'magicFind']),
  piece(213, 'ashwalker', 'greaves', 'Ashwalker\'s Greaves', '灰行者胫甲', ['armor', 'hp']), piece(214, 'ashwalker', 'treads', 'Ashwalker\'s Soles', '灰行者踏灰靴', ['stride', 'xp']),
  piece(221, 'pilgrim', 'bow', 'Pilgrim\'s Starbow', '朝圣者星弓', ['damage', 'crit'], true), piece(222, 'pilgrim', 'helm', 'Pilgrim\'s Halo', '朝圣者光环', ['xp', 'magicFind']),
  piece(223, 'pilgrim', 'cuirass', 'Pilgrim\'s Mantle', '朝圣者披甲', ['hp', 'armor']), piece(224, 'pilgrim', 'greaves', 'Pilgrim\'s Steps', '朝圣者步履', ['armor', 'magicFind']),
  piece(231, 'abyssal', 'spear', 'Vanguard\'s Abyssal Pike', '先锋深渊长枪', ['damage', 'critDamage']), piece(232, 'abyssal', 'gauntlets', 'Vanguard\'s Grasp', '先锋深渊之握', ['crit', 'armor']),
  piece(233, 'abyssal', 'band', 'Vanguard\'s Seal Ring', '先锋封印指环', ['magicFind', 'undead']), piece(234, 'abyssal', 'amulet', 'Vanguard\'s Ember Heart', '先锋余烬之心', ['hp', 'critDamage'], true),
  piece(241, 'hollowcrown', 'dagger', 'Hollow King\'s Fang', '空王之牙', ['damage', 'crit']), piece(242, 'hollowcrown', 'helm', 'Hollow King\'s Crown', '空王之冠', ['hp', 'undead'], true),
  piece(243, 'hollowcrown', 'cuirass', 'Hollow King\'s Shroud', '空王裹尸甲', ['armor', 'hp']), piece(244, 'hollowcrown', 'band', 'Hollow King\'s Signet', '空王印戒', ['critDamage', 'magicFind']),
  piece(251, 'frostseer', 'maul', 'Frost Seer\'s Glacier', '霜咏者冰川锤', ['damage', 'critDamage']), piece(252, 'frostseer', 'greaves', 'Frost Seer\'s Rime Greaves', '霜咏者凝霜胫甲', ['armor', 'thorns']),
  piece(253, 'frostseer', 'treads', 'Frost Seer\'s Drift', '霜咏者雪行靴', ['stride', 'hp']), piece(254, 'frostseer', 'amulet', 'Frost Seer\'s Eye', '霜咏者之眼', ['crit', 'magicFind'], true),
]);
export const SET_RARE = 0.2;
for (const [key, cs] of Object.entries(CLASS_SETS)) {
  SETS[key] = {abyss: true, role: cs.role, name: cs.name, bonus: cs.bonus};
  for (const [id, base, en, zh, affixes, rare] of cs.pieces) SET_PIECES[id] = {id, set: key, base, name: {en, zh}, affixes: affixes.map(k => [k]), ...(rare ? {rare: true} : {})};
}
export const SET_DROP = {normal: 0, rift: 0.02, elite: 0.06, guardian: 0.2, boss: 0.25};
export const ABYSS_SET = {more: 2, share: 0.75};
export const ABYSS_PIECES = Object.values(SET_PIECES).filter(p => SETS[p.set].abyss && !SETS[p.set].role), WILD_PIECES = Object.values(SET_PIECES).filter(p => !SETS[p.set].abyss && !SETS[p.set].role);
export function setBonus(items) {
  const count = {}, out = {};
  for (const it of items) if (it.piece != null && !it.unid && it.dur > 0) { const s = SET_PIECES[it.piece]?.set; if (s && !SETS[s].role) count[s] = (count[s] || 0) + 1; }
  for (const [s, n] of Object.entries(count)) for (const b of SETS[s].bonus) if (n >= b.pieces) for (const [k, v] of Object.entries(b.add)) out[k] = (out[k] || 0) + v;
  return out;
}
export const identify = item => { const {unid, ...rest} = item; return rest; };
export const validItem = item => item && own(BASES, item.base) && Number.isInteger(item.ilvl) && RARITIES[item.rarity];

export const INVITES = {fog: {normal: 1 / 600, elite: 1 / 120}, abyss: {normal: 1 / 2000, elite: 1 / 400}, most: 80};
export const INVITE_KEYS = ['abyss_invite', ...Array.from({length: INVITES.most}, (_, i) => `fog_invite_${i + 1}`)];
export const inviteOf = key => {
  if (key === 'abyss_invite') return {mode: 'abyss'};
  const m = /^fog_invite_(\d+)$/.exec(String(key)), level = m ? Number(m[1]) : 0;
  return level >= 1 && level <= INVITES.most ? {mode: 'fog', level} : null;
};
export const inviteName = (key, lang = 'en') => {
  const v = inviteOf(key);
  if (!v) return key;
  if (v.mode === 'abyss') return lang === 'zh' ? '深渊远征邀请函' : 'Abyss Expedition Invitation';
  return lang === 'zh' ? `迷雾秘境邀请函 Lv.${v.level}` : `Fog Reach Invitation Lv ${v.level}`;
};
export const ABYSS_INVITE_FROM = 25;
export const abyssInviteOdds = (k, who = ABYSS_INVITE_FROM) => INVITES.abyss[k] * Math.min(1, (Math.max(1, Number(who) || 1) / ABYSS_INVITE_FROM) ** 2);
export function rollInvite(rng, {elite = false, level = 1, who = ABYSS_INVITE_FROM} = {}) {
  const k = elite ? 'elite' : 'normal';
  if (rng() < INVITES.fog[k]) return `fog_invite_${Math.max(1, Math.min(INVITES.most, Math.round(level) || 1))}`;
  if (rng() < abyssInviteOdds(k, who)) return 'abyss_invite';
  return null;
}
export const isMaterial = k => !Object.hasOwn(CURRENCIES, k) && !gemOf(k) && !inviteOf(k);

export function rollBeast(rng, kind, {ilvl, rarity = 0, rank = 1}) {
  let it = rollItem(rng, {ilvl, rarity: Math.min(1, rarity), base: BEAST_GEAR[kind].base});
  while (it.rarity === 1 && it.affixes.length < 2) { const a = newAffix(rng, it); if (!a) break; it = {...it, affixes: [...it.affixes, a]}; }
  return redur({...it, beast: kind, rank: Math.max(1, Math.min(BEAST_RANK.most, rank))});
}
export function beastPiece(rng, kind, {elite = false, level = 1} = {}) {
  if (!beastOpen(kind)) return null;
  const g = BEAST_GEAR[kind];
  if (rng() >= BEAST_RATE[g.ring].piece * (elite ? BEAST_ELITE.piece : 1)) return null;
  return rollBeast(rng, kind, {ilvl: Math.max(BEAST_FROM[g.ring], level), rarity: rng() < (elite ? 0.75 : 0.5) ? 1 : 0, rank: rng() < 0.5 ? 2 : 1});
}

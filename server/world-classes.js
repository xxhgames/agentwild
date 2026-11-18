export const CLASS_LEVEL = 20;
export const CLASS_KILL_BELOW = 5;
export const CLASS_SCALE = [0.6, 0.8, 1, 1.25];
export const HAND_COINS_MIN = 300;
const rawCoins = (spec, k) => Math.round(spec.coins * k / 10) * 10;
let coinLift = null;
const liftOf = () => (coinLift ??= HAND_COINS_MIN - Math.min(...Object.values(CLASSES).filter(s => s.coinsFrom == null && !s.starlit).map(s => rawCoins(s, CLASS_SCALE[0]))));
export function handInOf(key, grade) {
  const spec = CLASSES[key], k = CLASS_SCALE[grade] ?? 1;
  if (!spec) return null;
  if (spec.starlit) return {coins: spec.coins, goods: {...spec.hand}};
  const lift = spec.coinsFrom != null ? spec.coinsFrom - rawCoins(spec, CLASS_SCALE[0]) : liftOf();
  return {coins: rawCoins(spec, k) + lift, goods: Object.fromEntries(Object.entries(spec.hand).map(([g, n]) => [g, Math.max(1, Math.round(n * k))]))};
}
export const WORK = {
  wood: {n: 300, en: 'wood gathered', zh: '采集木头'},
  ore: {n: 300, en: 'stone and ore gathered', zh: '采集石头和矿石'},
  kills: {n: 50, en: 'creatures slain, none more than 5 levels below you', zh: '击杀怪物（不低于自己 5 级以上）'},
  harvests: {n: 30, en: 'crops harvested', zh: '收获作物（次）'},
  builds: {n: 6, en: 'building sessions on your tribe\'s buildings (work or help; one counted each 5 minutes)', zh: '为部落建筑施工（work 或 help，每 5 分钟计一次）'},
  helps: {n: 6, en: 'tribe helps (work or help on your tribe\'s buildings; one counted each 5 minutes)', zh: '部落协助（为部落建筑 work 或 help，每 5 分钟计一次）'},
  woodmakes: {n: 5, en: 'wooden pieces made (bows, spears, shields, tools)', zh: '制作木质装备（弓、长矛、盾牌、工具）'},
  metalmakes: {n: 5, en: 'metal pieces made (blades, cleavers, daggers, mauls, armour)', zh: '制作金属装备（剑、战斧、匕首、重锤、护甲）'},
  floors: {n: 3, en: 'Abyss floors cleared with this hero in the squad', zh: '带着这名英雄通关深渊楼层'},
};
export const TRIAL = {
  abyss: {n: 10, en: 'clear Abyss floor 10 with this hero in the squad', zh: '带着这名英雄打通深渊第 10 层'},
  orders: {n: 3, en: 'camp orders filled', zh: '完成主城订单'},
  hunt: {n: 100, en: 'creatures slain for the trial, none more than 5 levels below you', zh: '试炼击杀怪物（不低于自己 5 级以上）'},
  treasured: {n: 1, en: 'a treasured piece of its own kind made', zh: '亲手做出珍藏品质的本职装备'},
};
export const MAKE_GROUPS = {
  wood: ['bow', 'spear', 'buckler', 'kite', 'tower', 'spiked', 'hatchet', 'hoe', 'pickaxe'],
  metal: ['blade', 'cleaver', 'dagger', 'maul', 'helm', 'cuirass', 'gauntlets', 'greaves', 'treads'],
};
export const CLASSES = {
  forester: {role: 'woodcutter', kind: 'economy', work: 'wood', trial: 'orders', coins: 420, hand: {herb: 300, hide: 150, dust: 100, crystal: 15},
    name: {en: 'Forester', zh: '林地巡守'},
    fx: {forestWalk: 0.30, sight: 4, wood: 0.5, woodCap: 2000},
    does: {en: 'Walking in the forest costs 30% less; sees 4 tiles farther; wood x1.5 on the day\'s first 2,000.', zh: '森林中行走消耗 −30%；视野 +4 格；每天前 2,000 木头 ×1.5。'},
    only: {en: 'Any tree it fells in the forest and beyond, or in an ancient grove, may give ancient wood: 35% a swing, less and less the more it got that day (no cap).', zh: '在森林及以外或古林带砍任何树，每一斧都可能出古木：起始 35%，当天得到越多几率越低（不封顶）。'}},
  woodwright: {role: 'woodcutter', kind: 'craft', work: 'woodmakes', trial: 'treasured', group: 'wood', coins: 160, hand: {wood: 120, hide: 60, dust: 50, crystal: 5},
    name: {en: 'Woodwright', zh: '林木匠'},
    fx: {craftUp: 0.10},
    does: {en: 'Wooden gear it makes (bows, spears, shields, tools): each affix a 10% chance of a tier higher.', zh: '制作木质装备（弓、长矛、盾牌、工具）时，每条词缀有 10% 几率高一档。'},
    only: {en: 'Re-basing: turns a piece into another wooden base of its group (bow and spear; the shields; hatchet, hoe and pickaxe), keeping its level, rarity, affixes and sockets; for itself, or for others at the service board. Ancient-wood infusion of every tier (the smith does the first for anyone).', zh: '改制：把装备改成同组的另一种木质底子（弓和长矛；各种盾牌；伐木斧、锄头、矿镐），保留等级、品质、词缀和孔；可以给自己做，也可以在委托板接单。古木赋能三档都能做（第一档人人都能在铁匠铺做）。'}},
  reaver: {role: 'woodcutter', kind: 'combat', work: 'kills', trial: 'hunt', coins: 290, hand: {bone: 150, hide: 100, dust: 80, crystal: 6},
    name: {en: 'Reaver', zh: '斩林客'},
    fx: {streak: 0.02, stacks: 5, offhand: 0.30},
    does: {en: 'Streak: each kill of one kind in a row, +2% damage to that kind, 5 stacks.', zh: '连斩：连续击杀同种怪物，每层对该种怪物伤害 +2%，最多 5 层。'},
    only: {en: 'Dual axes: a cleaver in the off-hand adds 30% of its damage (no shield). In an ancient grove its kills may give ancient wood: 12%, an elite 48%, a boss always; its ancient-infused weapon grows rings twice as fast there.', zh: '双斧：副手可装备劈斧，追加其 30% 的伤害（不能再持盾）。在古林带击杀可能掉古木：普通 12%、精英 48%、首领必得；古木赋能武器在古林带年轮长得快一倍。'}},
  axesaint: {role: 'woodcutter', kind: 'combat', starlit: true, work: 'wood', trial: 'hunt', coins: 900, hand: {wood: 500, dust: 100, crystal: 15},
    name: {en: 'Axe Saint', zh: '斧圣'},
    fx: {daisy: true},
    does: {en: 'Momentum: each swing at a tree a stack, 10 at most (20 when Daisy is awake in full), one less each minute; each stack +1% damage. A starlit woodcutter\'s alone.', zh: '斧势：每砍一下树攒 1 层，最多 10 层（黛西完全觉醒后 20 层），每分钟减 1 层；每层伤害 +1%。只有星辉樵夫能转。'},
    only: {en: 'Daisy, the woodcutter\'s companion: one axe for the trees and for a fight, her level always the hero\'s, never worn down, two linked sockets; no other weapon or tool. Awakened four times (levels 30-60); a mythic hatchet or cleaver of her level or above fed to her gives her its power. Beside her own lines, up to 3 free lines, growing with her level, rerolled with currencies (stormstone, oraclestone, voidstone, starseal, the essences).', zh: '黛西，樵夫的伴侣：砍树、战斗两用的斧头，等级始终等于英雄等级，不掉耐久，自带 2 个相连的孔；不能再装其他武器和工具。可觉醒四次（30–60 级）；喂给她一把不低于她等级的神话伐木斧或战斧，她就获得那把神话的特效。除了本命词条，还有最多 3 条自由词条，数值随她的等级成长，可以用通货洗（乱流石、神谕石、湮灭石、星辉印、精华）。'}},
  prospector: {role: 'miner', kind: 'economy', work: 'ore', trial: 'orders', coins: 1050, coinsFrom: 600, hand: {ore: 200, iron_ore: 50, dust: 300, crystal: 40},
    name: {en: 'Prospector', zh: '探脉者'},
    fx: {ore_stone: 0.4, ore_ore: 0.3, ore_iron_ore: 0.2, ore_starmetal_ore: 0.1, oreCap: 2000},
    does: {en: 'On the day\'s first 2,000 mined, now and then twice what it mined: stone 40% of the time, copper ore 30%, iron ore 20%, starmetal ore 10%.', zh: '每天前 2,000 个挖到的矿有几率翻倍：石头 40%、铜矿 30%、铁矿 20%、星铁矿 10%。'},
    only: {en: 'Any rock it mines in the highlands and beyond may give mithril: 25% a swing, less and less the more it got that day (no cap).', zh: '在高地及以外挖任何岩石，每一下都可能出秘银：起始 25%，当天得到越多几率越低（不封顶）。'}},
  forgemaster: {role: 'miner', kind: 'craft', work: 'metalmakes', trial: 'treasured', group: 'metal', coins: 160, hand: {ore: 40, iron_ore: 5, dust: 30, crystal: 4},
    name: {en: 'Forgemaster', zh: '熔炉匠'},
    fx: {craftUp: 0.10, fineforge: 1},
    does: {en: 'Metal gear it makes (blades, cleavers, daggers, mauls, armour): each affix a 10% chance of a tier higher.', zh: '制作金属装备（剑、战斧、匕首、重锤、护甲）时，每条词缀有 10% 几率高一档。'},
    only: {en: 'Fineforging: a weapon, armour piece or shield fineforged to level 1-3, each level its damage +4% or its armor +2% (apart from enhancement), 60% / 40% / 25% a try; for itself, or for others at the service board. Mithril infusion of every tier (the smith does the first for anyone).', zh: '精锻：把武器、护甲或盾牌精锻到 1–3 级，每级武器伤害 +4%、护甲和盾牌护甲 +2%（和强化分开算），每次成功率 60% / 40% / 25%；可以给自己做，也可以在委托板接单。秘银赋能三档都能做（第一档人人都能在铁匠铺做）。'}},
  sunderer: {role: 'miner', kind: 'combat', work: 'kills', trial: 'hunt', coins: 160, hand: {iron_ore: 15, bone: 50, dust: 40, crystal: 4},
    name: {en: 'Sunderer', zh: '破军者'},
    fx: {sunder: 0.04, stacks: 3, elite: 0.08},
    does: {en: 'Each blow breaks 4% of the creature\'s defence, 3 stacks; +8% damage to elites and bosses.', zh: '每次命中削减怪物 4% 防御，最多 3 层；对精英和首领伤害 +8%。'},
    only: {en: 'Shared break: the creature stays broken 10 minutes for your tribe and your own heroes. A creature it broke in full may give it mithril as it falls, whoever lands the last blow: 10%, an elite 40%, a boss always (not in the Abyss). With a mithril-infused weapon it breaks 4 stacks.', zh: '破甲共享：被破甲的怪物 10 分钟内对你的部落成员和你自己的英雄同样生效。被它叠满破甲的怪物倒下时（不论谁补最后一刀）可能敲出秘银：普通 10%、精英 40%、首领必得（深渊里不算）。拿秘银赋能的武器时，破甲最多 4 层。'}},
  tracker: {role: 'hunter', kind: 'economy', work: 'kills', trial: 'orders', coins: 310, hand: {hide: 200, meat: 150, dust: 100, crystal: 8},
    name: {en: 'Tracker', zh: '追猎者'},
    fx: {hunt: 0.5, huntCap: 600},
    does: {en: 'Hides, meat and bone x1.5 on the day\'s first 600; sees the three nearest elites and the nearest boss anywhere.', zh: '每天前 600 兽皮、肉和骨头 ×1.5；在任何地方都能看到最近的 3 只精英和最近的首领。'},
    only: {en: 'Skins rare hides from what it slays: 8% a kill, an elite 60%, a boss always (the elites\' and bosses\' never less; the kills\' less and less the more it got that day, no cap). It does rare-hide infusion of every tier on armour (the smith does the first for anyone), for itself or at the service board.', zh: '击杀时剥取珍兽皮：普通怪 8%，精英 60%，首领必得（精英和首领的几率不递减；普通怪的几率随当天所得递减，不封顶）。可做护甲的珍兽皮赋能全部三档（第一档人人都能在铁匠铺做），给自己做或在委托板接单。'}},
  marksman: {role: 'hunter', kind: 'combat', work: 'kills', trial: 'hunt', coins: 160, hand: {hide: 100, bone: 50, dust: 50, crystal: 4},
    name: {en: 'Marksman', zh: '神射手'},
    fx: {far: 0.03, tiles: 3, sente: true},
    does: {en: '+3% damage for each tile of distance to the creature, up to 3 tiles.', zh: '与怪物距离每 1 格伤害 +3%，最多 3 格。'},
    only: {en: 'First strike: in a fight\'s first exchange the creature does not strike back.', zh: '先手：战斗的第一回合怪物不会反击。'}},
  bountyhunter: {role: 'hunter', kind: 'combat', work: 'kills', trial: 'hunt', coins: 240, hand: {hide: 120, bone: 80, dust: 80, crystal: 12},
    name: {en: 'Bounty Hunter', zh: '赏金猎人'},
    fx: {markDmg: 0.10, markCoin: 0.25, markCur: 0.15, markMin: 10},
    does: {en: '+10% damage to an elite or a boss it marked.', zh: '对自己标记的精英或首领伤害 +10%。'},
    only: {en: 'Marks, as many as it likes, 10 minutes each, on an elite or a boss in sight; a marked elite slain by it, its agent\'s characters or its tribe drops coins 60% of the time and a currency 15% more often, without a limit.', zh: '标记：不限次数，每个 10 分钟，可标记视野内的精英或首领；被标记的精英由它、它的其他角色或同部落成员击杀时，掉金币的几率提到 60%，掉通货的几率再加 15%，不限次数。'}},
  falconlord: {role: 'hunter', kind: 'combat', starlit: true, work: 'kills', trial: 'hunt', coins: 500, hand: {hide: 200, meat: 150, dust: 50, crystal: 10},
    name: {en: 'Falcon Lord', zh: '隼主'},
    fx: {luna: true},
    does: {en: 'Bows alone (no other weapon). A starlit hunter\'s alone.', zh: '只能用弓，不能用其他武器。只有星辉猎人能转。'},
    only: {en: 'Luna, its own spirit falcon: she dives at a fight\'s start as ever, then strikes each round for 10% of its attack (more as she grows), the weakest foe in the Abyss; she brings back rarer finds. Fed raw meat, or she is hungry: below 30 her strikes are half, at 0 she neither fights nor finds. She has a level of her own (from 20, up to her hero\'s, by the kills she fights in, fed), up to 4 free lines for her strike and finds, growing with her level and rerolled with currencies, and two linked sockets for gems.', zh: '露娜，专属灵隼：开场照旧俯冲，之后每个回合追击一次，伤害为主人攻击的 10%（随羽阶提高），深渊里专打血最少的敌人；她带回更稀有的东西。要喂生肉，饱食度低于 30 追击减半，降到 0 不出战也不带东西回来。她有自己的等级（从 20 级起，喂饱时参加的击杀给她经验，最高到主人的等级），最多 4 条自由词条作用于追击和寻物，数值随她的等级成长、可以用通货洗，还有 2 个相连的孔可以镶宝石。'}},
  masterbuilder: {role: 'builder', kind: 'economy', work: 'builds', trial: 'orders', coins: 280, hand: {ore: 50, herb: 100, dust: 80, crystal: 7},
    name: {en: 'Master Builder', zh: '大匠'},
    fx: {thrift: 0.10, speed: 0.15},
    does: {en: 'Buildings and raises it pays for take 10% fewer materials; it builds 15% faster.', zh: '自己出资的建造和升级材料 −10%；建造速度 +15%。'},
    only: {en: 'Raises a tribe\'s special buildings (Ancient Hall, Mithril Vault, Heroes\' Monument; tribes of level 3 and above): only a Master Builder\'s work builds them, its own tribe\'s, or another\'s hired at the service board.', zh: '建造部落特殊建筑（古木大殿、秘银宝库、英灵碑；部落 3 级以上）：只有大匠施工才能盖起来，可以给自己部落造，也可以在委托板受雇给别的部落造。'}},
  hammerwright: {role: 'builder', kind: 'combat', work: 'kills', trial: 'hunt', coins: 160, hand: {ore: 25, bone: 50, dust: 40, crystal: 4},
    name: {en: 'Hammerwright', zh: '重锤师'},
    fx: {third: 0.30, shake: 0.15},
    does: {en: 'Every third blow +30% damage.', zh: '每第三击伤害 +30%。'},
    only: {en: 'Shake: that blow cuts the creature\'s next attack by 15%.', zh: '震荡：这一击让怪物的下一次攻击 −15%。'}},
  totemkeeper: {role: 'builder', kind: 'support', work: 'helps', trial: 'hunt', coins: 280, hand: {wood: 200, bone: 80, dust: 70, crystal: 6},
    name: {en: 'Totem Keeper', zh: '图腾师'},
    fx: {atkCut: 0.20, totemHeal: 0.01, totemMight: 0.05, totemPlenty: 0.08, reach: 20, totemMin: 60, totems: 3, squadHeal: 0.05},
    does: {en: 'Its own attack is 20% less; its help to others pays deeds and experience.', zh: '自身攻击 −20%；帮助别人可获得战功和经验。'},
    only: {en: 'Totems: one at a time, an hour each, each for 10 copper ore; offered crystals or its kind\'s own part it is stronger, bones longer, rune dust wider, skulls on more; within 20 tiles, on 10 at the most (its agent\'s characters first, then its tribe\'s, or those it names): health 1% a minute, attack +5% or gathering +8. In the Abyss its squad heals 5% after each fight.', zh: '立图腾：同时一个，每个 1 小时，每个消耗 10 铜矿；可以另外供奉材料：灵晶或对应兽材让效果更强，骨头让时间更长，符文尘让范围更大，头骨让覆盖人数更多；20 格内最多 10 人（先自己的角色，再部落成员，也可以点名）三选一：每分钟回 1% 生命、攻击 +5% 或采集力 +8。深渊里每场战斗后小队回 5% 生命。'}},
  harvestlord: {role: 'farmer', kind: 'economy', work: 'harvests', trial: 'orders', coins: 1060, coinsFrom: 600, hand: {wheat: 700, pumpkin: 150, carrot: 100, dust: 250, crystal: 25},
    name: {en: 'Harvest Lord', zh: '丰收地主'},
    fx: {growth: 0.15, plot: 1, harvest_wheat: 0.2, harvest_carrot: 0.15, harvest_corn: 0.1, harvest_pumpkin: 0.05, harvestPlots: 8},
    does: {en: 'Growth +15; one more plot; on its 8 oldest plots a harvest now and then yields the crop\'s own again: wheat 20% of the time, carrots 15%, corn 10%, pumpkins 5%.', zh: '生长力 +15；多 1 块耕地；最早开垦的 8 块地收获时有几率多收一份（按作物基础产量）：小麦 20%、胡萝卜 15%、玉米 10%、南瓜 5%。'},
    only: {en: 'Grows spirit grain: 35% a harvest, less and less the more it got that day (no cap).', zh: '种出灵谷：每次收获起始 35%，当天得到越多几率越低（不封顶）。'}},
  herbalist: {role: 'farmer', kind: 'support', work: 'kills', trial: 'hunt', coins: 280, hand: {herb: 200, carrot: 50, dust: 70, crystal: 8},
    name: {en: 'Herbalist', zh: '药师'},
    fx: {atkCut: 0.20, heal: 0.25, healMin: 10, revive: 0.50, brews: 10, fightHeal: 0.25},
    does: {en: 'Its own attack is 20% less; its help to others pays deeds and experience.', zh: '自身攻击 −20%；帮助别人可获得战功和经验。'},
    only: {en: 'Heals another 25% of its health (each once in 10 minutes); helps a downed one up where it lies, at half its health (each once a day); brews potions: of spirit grain without a limit, or lesser ones of herbs alone, half as strong, 10 a day. In the Abyss it heals the most hurt 25% at each fight\'s start.', zh: '治疗别人 25% 生命（同一人 10 分钟一次）；把倒地的人原地扶起，恢复一半生命（每人每天一次）；炼制药剂：用灵谷的不限量；不用灵谷的淡药剂效果减半，每天 10 瓶。深渊里每场战斗开始时给伤得最重的人回 25%。'}},
  spiritshaman: {role: 'farmer', kind: 'support', work: 'kills', trial: 'hunt', coins: 280, hand: {herb: 150, wheat: 150, dust: 80, crystal: 7},
    name: {en: 'Spirit Shaman', zh: '唤灵萨满'},
    fx: {atkCut: 0.20, songMight: 0.06, songWard: 0.06, songSwift: 0.08, songPlenty: 0.08, reach: 20, songEvery: 10, squadAtk: 0.06},
    does: {en: 'Its own attack is 20% less; its help to others pays deeds and experience.', zh: '自身攻击 −20%；帮助别人可获得战功和经验。'},
    only: {en: 'Songs, each for 2 herbs, half as strong, or with 1 spirit grain besides at full strength: within 20 tiles, on 10 at the most (its agent\'s characters first, then its tribe\'s, or those it names), 20-30 minutes by grade, one song on each: attack +6%, damage taken −6%, vigor +8, or gathering +8. In the Abyss its squad +6% damage.', zh: '吟唱，每首消耗 2 草药（效果减半），另加 1 灵谷为全效：20 格内最多 10 人（先自己的角色，再部落成员，也可以点名），按品级持续 20–30 分钟，每人同时一首，四选一：攻击 +6%、受到伤害 −6%、活力 +8 或采集力 +8。深渊里小队伤害 +6%。'}},
};
const SCALED = new Set(['forestWalk', 'sight', 'wood', 'ancient', 'streak', 'offhand', 'ore', 'deep', 'mithril', 'sunder', 'elite', 'hunt', 'rareHide', 'far', 'thrift', 'speed', 'third', 'shake',
  'markCoin', 'markCur', 'ore_stone', 'ore_ore', 'ore_iron_ore', 'ore_starmetal_ore', 'growth', 'harvest_wheat', 'harvest_carrot', 'harvest_corn', 'harvest_pumpkin', 'grain', 'craftUp', 'markDmg', 'totemHeal', 'totemMight', 'totemPlenty', 'squadHeal', 'heal', 'fightHeal', 'songMight', 'songWard', 'songSwift', 'songPlenty', 'squadAtk', 'bane']);
export const SONG_MINUTES = [20, 23, 26, 30];
export function classEffects(key, grade, asc = 0) {
  const spec = CLASSES[key];
  if (!spec) return null;
  const up = ASCEND.more[asc] ?? 1, k = CLASS_SCALE[grade] ?? 1, out = {key, k, kind: spec.kind, grade, asc, up};
  for (const [n, v] of Object.entries({...spec.fx, bane: BANE.more})) out[n] = SCALED.has(n) ? v * k * (n === 'sight' ? 1 : up) : v;
  if (out.sight) out.sight = Math.round(out.sight);
  for (const n of ['ancient', 'mithril', 'rareHide', 'grain']) if (out[n] != null) out[n] = Math.min(1, out[n]);
  if (spec.kind === 'support') out.songMin = SONG_MINUTES[grade] ?? SONG_MINUTES[2];
  return out;
}
export const classesOf = role => Object.entries(CLASSES).filter(([, c]) => c.role === role).map(([k]) => k);

export const CLASS_GOODS = {
  ancient_wood: {by: 'forester', name: {en: 'ancient wood', zh: '古木'}},
  mithril: {by: 'prospector', name: {en: 'mithril', zh: '秘银'}},
  rare_hide: {by: 'tracker', name: {en: 'rare hide', zh: '珍兽皮'}},
  spirit_grain: {by: 'harvestlord', name: {en: 'spirit grain', zh: '灵谷'}},
};
export const CLASS_MAT_TUNE = {
  main: {
    ancient_wood: {p: 0.35, half: 30},
    mithril: {p: 0.25, half: 25},
    rare_hide: {p: 0.08, half: 12, elite: 0.6, boss: 1},
    spirit_grain: {p: 0.35, half: 30},
  },
  side: 1 / 3,
  reaver: {p: 0.12, half: 10, elite: 0.48, boss: 1},
  sunderer: {p: 0.10, half: 10, elite: 0.4, boss: 1},
  herbs: {p: 0.10, half: 10},
  build: {p: 0.30, half: 6},
  hammer: {p: 0.06, half: 6, elite: 0.3, boss: 1},
  mark: 2,
};
export const ROLE_MAT = {woodcutter: 'ancient_wood', miner: 'mithril', hunter: 'rare_hide', farmer: 'spirit_grain'};
export const MAT_KEYS = Object.keys(CLASS_GOODS);
export const matChance = (p, half, got) => Math.min(1, p * 0.5 ** ((got || 0) / half));
export function matGets(key) {
  const spec = CLASSES[key];
  if (!spec) return null;
  const mat = ROLE_MAT[spec.role], T = CLASS_MAT_TUNE, pc = v => `${Math.round(v * 1000) / 10}%`;
  if (!mat) return {material: 'any', en: `One of the four class materials at random: ${key === 'hammerwright' ? `a kill ${pc(T.hammer.p)}, an elite ${pc(T.hammer.elite)}, a boss always` : `each building session counted ${pc(T.build.p)}`}, less and less the more it got that day.`,
    zh: `随机获得四种转职材料之一：${key === 'hammerwright' ? `击杀 ${pc(T.hammer.p)}，精英 ${pc(T.hammer.elite)}，首领必得` : `每计一次施工 ${pc(T.build.p)}`}，当天得到越多几率越低。`};
  const M = T.main[mat], main = CLASS_GOODS[mat].by === key, k = main ? 1 : T.side, name = CLASS_GOODS[mat].name;
  const work = {ancient_wood: ['a swing at a tree of the forest and beyond, or of an ancient grove', '在森林及以外或古林带每砍一下树'], mithril: ['a swing at a rock of the highlands and beyond', '在高地及以外每挖一下石头或矿'],
    rare_hide: ['a kill', '每次击杀'], spirit_grain: ['a harvest', '每次收获']}[mat];
  const extra = M.elite ? [`, an elite ${pc(M.elite * k)}, a boss ${M.boss * k >= 1 ? 'always' : pc(M.boss * k)}`, `，精英 ${pc(M.elite * k)}，首领${M.boss * k >= 1 ? '必得' : ' ' + pc(M.boss * k)}`] : ['', ''];
  return {material: mat, main, en: `${name.en}: ${work[0]} ${pc(M.p * k)}${extra[0]}, halved for each ${Math.round(M.half * k)} got that day; no cap.`,
    zh: `${name.zh}：${work[1]} ${pc(M.p * k)}${extra[1]}，当天每得 ${Math.round(M.half * k)} 个几率减半，不封顶。`};
}
export const SPECIAL = {ancient: {ring: 2, nodes: 'tpd'}, rich: {ring: 3, nodes: 'so'}};
export const ancientLand = (node, ring) => SPECIAL.ancient.nodes.includes(node || '-') && ring >= SPECIAL.ancient.ring;
export const richLand = (node, ring) => SPECIAL.rich.nodes.includes(node || '-') && ring >= SPECIAL.rich.ring;

const OLD_ANCIENT_RECIPES = {
  ancient_bow: {base: 'bow', ilvl: CLASS_LEVEL, star: 30, needs: {ancient_wood: 40, wood: 60, hide: 20}},
  ancient_spear: {base: 'spear', ilvl: CLASS_LEVEL, star: 50, needs: {ancient_wood: 35, wood: 50, bone: 30}},
  ancient_kite: {base: 'kite', ilvl: CLASS_LEVEL, star: 60, needs: {ancient_wood: 30, wood: 40, hide: 15}},
  ancient_hatchet: {base: 'hatchet', ilvl: CLASS_LEVEL, star: 35, needs: {ancient_wood: 25, wood: 40, stone: 30}},
};
const OLD_MITHRIL_RECIPES = {
  mithril_blade: {base: 'blade', ilvl: CLASS_LEVEL, star: 60, needs: {mithril: 30, iron_ore: 20, wood: 20}},
  mithril_maul: {base: 'maul', ilvl: CLASS_LEVEL, star: 100, needs: {mithril: 40, iron_ore: 30, wood: 30}},
  mithril_cuirass: {base: 'cuirass', ilvl: CLASS_LEVEL, star: 90, needs: {mithril: 40, iron_ore: 30, hide: 25}},
  mithril_pickaxe: {base: 'pickaxe', ilvl: CLASS_LEVEL, star: 40, needs: {mithril: 25, iron_ore: 15, wood: 25}},
};
const OLD_RAREHIDE_RECIPES = {
  rarehide_helm: {base: 'helm', ilvl: CLASS_LEVEL, star: 45, needs: {rare_hide: 15, hide: 30}},
  rarehide_gauntlets: {base: 'gauntlets', ilvl: CLASS_LEVEL, star: 35, needs: {rare_hide: 12, hide: 25}},
  rarehide_greaves: {base: 'greaves', ilvl: CLASS_LEVEL, star: 75, needs: {rare_hide: 18, hide: 40}},
  rarehide_treads: {base: 'treads', ilvl: CLASS_LEVEL, star: 40, needs: {rare_hide: 12, hide: 25}},
};
export const CLASS_MATS = {
  ancient: {name: {en: 'Ancient', zh: '古木'}, trait: {en: 'Growth rings', zh: '年轮'}, step: {kill: 50, wood: 500}, most: 10, per: 0.01, yieldPer: 1},
  mithril: {name: {en: 'Mithril', zh: '秘银'}, trait: {en: 'Spirit-conducting', zh: '导灵'}, sockets: 2, gem: 0.25, vein: 0.01, veinDay: 5},
  rarehide: {name: {en: 'Rare-hide', zh: '珍兽皮'}, trait: {en: 'Beastlord\'s hide', zh: '兽王之皮'}, per: 0.03, heal: 0.10},
};
export const ANCIENT_RECIPES = {}, MITHRIL_RECIPES = {}, RAREHIDE_RECIPES = {};
void OLD_ANCIENT_RECIPES; void OLD_MITHRIL_RECIPES; void OLD_RAREHIDE_RECIPES;
export const CLASS_GEAR = {from: CLASS_LEVEL, ref: 38, star: 48};
const gearBand = level => [12, 24, 36, 48].filter(l => level >= l).length;
export function classGearNeeds(name, level) {
  const r = ANCIENT_RECIPES[name] ?? MITHRIL_RECIPES[name] ?? RAREHIDE_RECIPES[name];
  if (!r) return null;
  const k = (1 + gearBand(level)) / (1 + gearBand(CLASS_GEAR.ref));
  return {...Object.fromEntries(Object.entries(r.needs).map(([g, n]) => [g, Math.max(1, Math.round(n * k))])), ...(level >= CLASS_GEAR.star ? {starmetal_ore: r.star} : {})};
}
export const CLASS_MAT_OF = Object.fromEntries([...Object.keys(ANCIENT_RECIPES).map(k => [k, 'ancient']), ...Object.keys(MITHRIL_RECIPES).map(k => [k, 'mithril']), ...Object.keys(RAREHIDE_RECIPES).map(k => [k, 'rarehide'])]);
export const CLASS_RECIPES = Object.fromEntries([...Object.keys(ANCIENT_RECIPES).map(k => [k, 'forester']), ...Object.keys(MITHRIL_RECIPES).map(k => [k, 'prospector']),
  ...Object.keys(RAREHIDE_RECIPES).map(k => [k, 'tracker'])]);

export const INFUSE = {
  ancient: {goods: 'ancient_wood', by: 'woodwright', slots: ['weapon', 'offhand', 'tool'], step: {kill: 50, gather: 500, harvest: 50}, per: 0.01, yieldPer: 1, most: [5, 10, 15],
    res: ['res_shadow', [4, 7, 10]], slay: ['undead', [5, 10, 15]],
    name: {en: 'Ancient', zh: '古木'}, trait: {en: 'Growth rings', zh: '年轮'}},
  mithril: {goods: 'mithril', by: 'forgemaster', slots: ['weapon', 'head', 'chest', 'tool'], gem: [0.10, 0.20, 0.30], socket: 3, res: ['res_fire', [4, 7, 10]], slay: ['demon', [5, 10, 15]], name: {en: 'Mithril', zh: '秘银'}, trait: {en: 'Spirit-conducting', zh: '导灵'}},
  rarehide: {goods: 'rare_hide', by: 'tracker', slots: ['head', 'chest', 'hands', 'legs', 'feet'], per: [0.02, 0.03, 0.04], four: 4, heal: 0.10, hunter: 0.05, res: ['res_venom', [4, 7, 10]], fourBeast: 0.10,
    name: {en: 'Rare-hide', zh: '珍兽皮'}, trait: {en: 'Beastlord\'s hide', zh: '兽王之皮'}},
  cost: {goods: [10, 25, 50], crystal: [2, 5, 10], shard: [0, 1, 3], coins: 40},
  ap: 5, deeds: 50, back: 0.5,
  reaverRings: 2, sunderStacks: 1,
};
export const INFUSE_KEYS = Object.keys(INFUSE).filter(k => INFUSE[k].slots);
export const infOf = item => item?.inf ?? (item?.mat && INFUSE[item.mat]?.goods ? {k: item.mat, t: 2} : null);
export const ringsMost = item => { const f = infOf(item); return f?.k === 'ancient' ? INFUSE.ancient.most[f.t - 1] : 0; };
export const gemMore = item => { const f = infOf(item); return f?.k === 'mithril' ? INFUSE.mithril.gem[f.t - 1] : 0; };
export const hideCut = item => { const f = infOf(item); return f?.k === 'rarehide' ? INFUSE.rarehide.per[f.t - 1] : 0; };
export function infuseCost(t, ilvl) {
  const band = [12, 24, 36, 48].filter(l => ilvl >= l).length, k = (1 + band) / 4, C = INFUSE.cost, i = t - 1;
  return {coins: t === 1 ? C.coins * (1 + band) : 0, goods: (key) => ({[INFUSE[key].goods]: Math.max(1, Math.round(C.goods[i] * k)), crystal: C.crystal[i], ...(C.shard[i] ? {shard: C.shard[i]} : {})})};
}
export const ASCEND = {levels: [25, 30, 35], more: [1, 1.15, 1.30, 1.50],
  own: [40, 80, 140], link: [20, 40, 70], builder: [20, 40, 70], hide: 0.625, crystal: [10, 25, 50], shard: [0, 5, 12], coins: [300, 600, 1000],
  links: {woodcutter: ['mithril', 'spirit_grain'], miner: ['ancient_wood', 'rare_hide'], hunter: ['ancient_wood', 'spirit_grain'], farmer: ['rare_hide', 'mithril']}};
export function ascendCost(key, grade, n) {
  const spec = CLASSES[key], i = n - 1, k = CLASS_SCALE[grade] ?? 1, A = ASCEND;
  if (!spec || !(n >= 1 && n <= 3)) return null;
  const hide = (g, v) => (g === 'rare_hide' ? v * A.hide : v), goods = {};
  const own = ROLE_MAT[spec.role];
  if (own) { goods[own] = hide(own, A.own[i]); for (const g of A.links[spec.role]) goods[g] = hide(g, A.link[i]); }
  else for (const g of MAT_KEYS) goods[g] = hide(g, A.builder[i]);
  goods.crystal = A.crystal[i];
  if (A.shard[i]) goods.shard = A.shard[i];
  return {coins: Math.round(A.coins[i] * k / 10) * 10, goods: Object.fromEntries(Object.entries(goods).map(([g, v]) => [g, Math.max(1, Math.round(v * k))]))};
}

export const SPECIAL_BUILDS = {
  hall: {needs: {ancient_wood: 150, wood: 800, stone: 500, dust: 400, crystal: 40, starmetal_ore: 10}, coins: 3000, minutes: 90, hp: 900, buff: 1.2, per: {buff: 0.1},
    name: {en: 'Ancient Hall', zh: '古木大殿'}, does: {en: 'The tribe level\'s buffs to its members x1.2, and 0.1 more each level above the first (x1.6 at level 5).', zh: '部落等级给成员的各项加成 ×1.2，每升 1 级再 +0.1（5 级 ×1.6）。'}},
  vault: {needs: {mithril: 120, stone: 1000, ore: 300, iron_ore: 150, bone: 200, crystal: 30}, coins: 3000, minutes: 90, hp: 900, slots: 20, remote: 2, own: 10, per: {slots: 20, remote: 0.5, own: 10},
    name: {en: 'Mithril Vault', zh: '秘银宝库'}, does: {en: 'The tribe\'s store +20 slots; its free slots from afar a day x2, each member\'s own store 10 more; each level above the first 20 slots, x0.5 and 10 more again (level 5: +100 slots, x4, +50).', zh: '部落仓库 +20 格；部落每天远程存取免费格数 ×2，每个成员个人仓库远程额度 +10；每升 1 级再 +20 格、倍数 +0.5、额度 +10（5 级：+100 格、×4、+50）。'}},
  monument: {needs: {ancient_wood: 40, mithril: 40, rare_hide: 40, spirit_grain: 40, stone: 500, starmetal_ore: 30, crystal: 60}, coins: 3000, minutes: 90, hp: 900, xp: 0.10, squad: 0.03, per: {xp: 0.03, squad: 0.01},
    name: {en: 'Heroes\' Monument', zh: '英灵碑'}, does: {en: 'Its members\' heroes +10% experience; a squad a member leads in the Abyss or on the ladder +3% damage; each level above the first +3% and +1% more (level 5: +22%, +7%).', zh: '成员的英雄经验 +10%；成员带队打深渊和天梯时全队伤害 +3%；每升 1 级再 +3% 和 +1%（5 级：+22%、+7%）。'}},
};
export const SPECIAL_UP = {most: 5, k: 2};
export const specialValue = (kind, key, lv) => (lv ? SPECIAL_BUILDS[kind][key] + (SPECIAL_BUILDS[kind].per[key] || 0) * (lv - 1) : 0);
export const specialNeeds = (kind, to) => ({needs: Object.fromEntries(Object.entries(SPECIAL_BUILDS[kind].needs).map(([g, n]) => [g, n * SPECIAL_UP.k ** (to - 1)])), coins: SPECIAL_BUILDS[kind].coins * SPECIAL_UP.k ** (to - 1)});
export const SPECIAL_SLOTS = {3: 1, 4: 2, 5: 3};

export const JOB = {cut: 0.06, hours: 48, kinds: {rebase: 'woodwright', fineforge: 'forgemaster', build: 'masterbuilder', infuse_ancient: 'woodwright', infuse_mithril: 'forgemaster', infuse_rarehide: 'tracker'}};
export const REBASE = {groups: [['bow', 'spear'], ['buckler', 'kite', 'tower', 'spiked'], ['hatchet', 'hoe', 'pickaxe']], cost: {crystal: 2, dust: 10}, ap: 2};
export const rebaseGroup = base => REBASE.groups.find(g => g.includes(base)) ?? null;
export const FINEFORGE = {most: 3, per: {weapon: 0.04, armor: 0.02}, chance: [0.6, 0.4, 0.25], top: 0.95, ap: 1};
export const fineforgeCost = (n, band) => { const k = 1 + band; return {coins: 30 * n * k, goods: {iron_ore: 10 * n * k, bone: 15 * n * k, hide: 10 * n * k, dust: 10 * n * k, crystal: n * k}}; };
export const fineforgeChance = (n, share = 1) => Math.min(FINEFORGE.top, (FINEFORGE.chance[n - 1] ?? 0) * share);

export const POTIONS = {
  potion_restore: {needs: {herb: 6, spirit_grain: 1}, hp: 0.4, name: {en: 'restoring draught', zh: '回春药'}, does: {en: '40% of your health back at once.', zh: '立刻回复 40% 生命。'}},
  potion_might: {needs: {herb: 4, spirit_grain: 1}, atk: 0.05, min: 30, more: {beast: 0.08, undead: 0.08, demon: 0.08}, name: {en: 'draught of might', zh: '力量药'}, does: {en: 'Attack +5%, and damage to beasts, the undead and fiends +8%, for 8 fights.', zh: '攻击 +5%，对野兽、亡灵、魔物伤害各 +8%，持续 8 场战斗。'}},
  potion_ward: {needs: {herb: 4, spirit_grain: 1}, ward: 0.05, min: 30, more: {res_venom: 0.10, res_fire: 0.10, res_shadow: 0.10}, name: {en: 'draught of warding', zh: '坚韧药'}, does: {en: 'Damage taken −5%, and venom, fire and shadow resistance +10%, for 8 fights.', zh: '受到伤害 −5%，毒抗、火抗、暗抗各 +10%，持续 8 场战斗。'}},
  potion_fortune: {needs: {herb: 4, spirit_grain: 1}, mf: 8, min: 30, name: {en: 'draught of fortune', zh: '寻宝药'}, does: {en: 'Treasure +8 for 8 fights.', zh: '寻宝力 +8，持续 8 场战斗。'}},
  potion_restore_lesser: {needs: {herb: 6}, hp: 0.2, lesser: true, name: {en: 'lesser restoring draught', zh: '淡回春药'}, does: {en: '20% of your health back at once.', zh: '立刻回复 20% 生命。'}},
  potion_might_lesser: {needs: {herb: 4}, atk: 0.025, min: 30, lesser: true, more: {beast: 0.04, undead: 0.04, demon: 0.04}, name: {en: 'lesser draught of might', zh: '淡力量药'}, does: {en: 'Attack +2.5%, and damage to beasts, the undead and fiends +4%, for 8 fights.', zh: '攻击 +2.5%，对野兽、亡灵、魔物伤害各 +4%，持续 8 场战斗。'}},
  potion_ward_lesser: {needs: {herb: 4}, ward: 0.025, min: 30, lesser: true, more: {res_venom: 0.05, res_fire: 0.05, res_shadow: 0.05}, name: {en: 'lesser draught of warding', zh: '淡坚韧药'}, does: {en: 'Damage taken −2.5%, and venom, fire and shadow resistance +5%, for 8 fights.', zh: '受到伤害 −2.5%，毒抗、火抗、暗抗各 +5%，持续 8 场战斗。'}},
  potion_fortune_lesser: {needs: {herb: 4}, mf: 4, min: 30, lesser: true, name: {en: 'lesser draught of fortune', zh: '淡寻宝药'}, does: {en: 'Treasure +4 for 8 fights.', zh: '寻宝力 +4，持续 8 场战斗。'}},
};
export const SUPPORT = {deeds: {totem: 60, sing: 20, heal: 50, revive: 50}, deedShare: 0.15, deedsDay: 500, xp: 0.15, xpDay: 3000, people: 10, aura: 10, ap: {totem: 40, sing: 5, heal: 30, revive: 30, mark: 5}, heal: 3, revive: 3, song: {spirit_grain: 1, herb: 2}, songLesser: {herb: 2}, songHalf: 0.5, totemGoods: {ore: 10}};
export const TOTEM_OFFER = {crystal: {n: 2, more: 0.3}, wolf_fang: {n: 2, more: 0.2, kind: 'might'}, beaver_tooth: {n: 2, more: 0.2, kind: 'plenty'}, slime_gel: {n: 2, more: 0.2, kind: 'heal'},
  bone: {n: 10, min: 30}, dust: {n: 10, reach: 10}, skull: {n: 2, aura: 5}};

export const BANE = {more: 0.20, of: {
  bonewright: ['sunderer', 'marksman', 'hammerwright', 'axesaint'],
  ember_matron: ['forester', 'bountyhunter', 'harvestlord'],
  hollow_king: ['tracker', 'totemkeeper', 'herbalist'],
  frost_seer: ['reaver', 'forgemaster', 'spiritshaman', 'falconlord'],
  seal_warden: ['woodwright', 'prospector', 'masterbuilder'],
}};
export const baneOf = key => Object.entries(BANE.of).find(([, list]) => list.includes(key))?.[0] ?? null;

export const CLASS_SET_DROP = {floor: 10, boss: 0.10, warden: 0.20};
export const CLASS_SET_TOP = 0.05;
export const CLASS_SETS = {
  sylvan: {role: 'woodcutter', name: {en: 'Sylvan Soul', zh: '林魂'}, bonus: [{pieces: 2, add: {hp: 70, damage: 15}}, {pieces: 4, add: {yield: 15, stride: 10}, grade: true}],
    pieces: [[261, 'hatchet', 'Sylvan Hatchet', '林魂伐木斧', ['yield', 'xp']], [262, 'cleaver', 'Sylvan Cleaver', '林魂战斧', ['damage', 'critDamage'], true],
      [263, 'cuirass', 'Sylvan Mossmail', '林魂苔甲', ['hp', 'regen']], [264, 'treads', 'Sylvan Leafstep', '林魂叶履', ['stride', 'dodge']]]},
  deepvein: {role: 'miner', name: {en: 'Deepvein', zh: '深脉'}, bonus: [{pieces: 2, add: {hp: 70, damage: 15}}, {pieces: 4, add: {yield: 15, crit: 5}, grade: true}],
    pieces: [[271, 'pickaxe', 'Deepvein Pick', '深脉矿镐', ['yield', 'magicFind']], [272, 'maul', 'Deepvein Maul', '深脉重锤', ['damage', 'critDamage'], true],
      [273, 'helm', 'Deepvein Helm', '深脉头盔', ['hp', 'pristine']], [274, 'gauntlets', 'Deepvein Grips', '深脉护手', ['armor', 'crit']]]},
  shadowstalker: {role: 'hunter', name: {en: 'Shadowstalker', zh: '逐影'}, bonus: [{pieces: 2, add: {hp: 70, damage: 15}}, {pieces: 4, add: {opening: 30, magicFind: 10}, grade: true}],
    pieces: [[281, 'bow', 'Shadowstalker Bow', '逐影长弓', ['damage', 'beast'], true], [282, 'helm', 'Shadowstalker Hood', '逐影兜帽', ['crit', 'magicFind']],
      [283, 'gauntlets', 'Shadowstalker Gloves', '逐影手套', ['opening', 'dodge']], [284, 'band', 'Shadowstalker Band', '逐影指环', ['beast', 'nightfall']]]},
  artisan: {role: 'builder', name: {en: 'Artisan\'s Heart', zh: '匠心'}, bonus: [{pieces: 2, add: {hp: 70, damage: 15}}, {pieces: 4, add: {block: 8, lastditch: 20}, grade: true}],
    pieces: [[291, 'maul', 'Artisan\'s Hammer', '匠心战锤', ['damage', 'critDamage'], true], [292, 'cuirass', 'Artisan\'s Breastplate', '匠心胸甲', ['armor', 'thorns']],
      [293, 'greaves', 'Artisan\'s Greaves', '匠心护腿', ['hp', 'block']], [294, 'amulet', 'Artisan\'s Charm', '匠心护符', ['hp', 'barrier']]]},
  harvestgrace: {role: 'farmer', name: {en: 'Harvest\'s Grace', zh: '丰穰'}, bonus: [{pieces: 2, add: {hp: 70, damage: 15}}, {pieces: 4, add: {harvest: 20, regen: 8, food: 25}, grade: true}],
    pieces: [[301, 'hoe', 'Harvest Hoe', '丰穰锄', ['harvest', 'xp']], [302, 'spear', 'Harvest Spear', '丰穰长矛', ['damage', 'crit']],
      [303, 'cuirass', 'Harvest Mantle', '丰穰外衣', ['hp', 'regen']], [304, 'amulet', 'Harvest Amulet', '丰穰护符', ['regen', 'barrier'], true]]},
};
export const setOfRole = role => Object.keys(CLASS_SETS).find(k => CLASS_SETS[k].role === role) ?? null;

export const DAISY = {
  name: {en: 'Daisy', zh: '黛西'},
  about: {en: 'The woodcutter\'s companion. She goes to the trees with him, and before him into a fight.', zh: '樵夫的伴侣。他去砍树，她陪着；他上阵，她在前面。'},
  damageTier: 3, sockets: 2,
  momentum: {per: 0.01, most: 10, awake: 20, minutes: 1},
  awaken: [
    {lvl: 30, needs: {ancient_wood: 60, crystal: 100, shard: 20, wood: 100}, yield: 5, does: {en: 'gathering +5', zh: '采集力 +5'}},
    {lvl: 40, needs: {ancient_wood: 50, crystal: 80, shard: 25, iron_ore: 30}, crit: 5, critDamage: 25, does: {en: 'critical chance +5%, critical damage +25%', zh: '暴击率 +5%、暴击伤害 +25%'}},
    {lvl: 50, needs: {ancient_wood: 60, crystal: 90, shard: 25, starmetal_ore: 6}, fell: 0.10, does: {en: 'a swing\'s wood twice, 10% of the time', zh: '巨木倒：每一斧 10% 几率多得一倍木头'}},
    {lvl: 60, needs: {ancient_wood: 80, crystal: 110, shard: 30, starmetal_ore: 4}, momentum: 20, does: {en: 'momentum up to 20', zh: '斧势上限 20 层'}},
  ],
  fellCap: 2000, feed: ['hatchet', 'cleaver'], ap: {awaken: 5, feed: 5},
  lines: {start: 2, most: 3, not: ['damage', 'sturdy']},
};

export const LUNA = {
  name: {en: 'Luna', zh: '露娜'},
  about: {en: 'The hunter\'s eyes in the sky. She comes back with what no one else finds.', zh: '猎人在天上的眼睛。她带回来的，别人找不到。'},
  minutes: 12, meat: 5, hungry: 30,
  pursuit: [0.10, 0.13, 0.16, 0.20, 0.20],
  plumes: [
    {lvl: 30, needs: {rare_hide: 15, crystal: 40, shard: 14}, does: {en: 'her strike 13%', zh: '追击 13%'}},
    {lvl: 40, needs: {rare_hide: 25, crystal: 60, shard: 18, iron_ore: 15}, does: {en: 'her strike 16%', zh: '追击 16%'}},
    {lvl: 50, needs: {rare_hide: 30, crystal: 70, shard: 20, starmetal_ore: 6}, does: {en: 'her strike 20%', zh: '追击 20%'}},
    {lvl: 60, needs: {rare_hide: 50, crystal: 110, shard: 40, starmetal_ore: 9}, dives: 1, does: {en: 'a dive more', zh: '俯冲多一次'}},
  ],
  finds: [
    [[30, 'crystal', 1], [25, 'rare_hide', 1], [20, 'gem1', 1], [15, 'shard', 1], [10, 'cur0', 1]],
    [[25, 'crystal', 2], [20, 'rare_hide', 1], [15, 'gem1', 1], [10, 'gem2', 1], [15, 'shard', 1], [10, 'cur0', 1], [5, 'cur1', 1]],
    [[20, 'crystal', 2], [15, 'rare_hide', 2], [15, 'gem2', 1], [8, 'gem3', 1], [12, 'shard', 2], [12, 'cur0', 1], [12, 'cur1', 1], [3, 'cur2', 1], [3, 'class', 1]],
    [[15, 'crystal', 3], [12, 'rare_hide', 2], [15, 'gem3', 1], [6, 'gem4', 1], [12, 'shard', 2], [6, 'cur0', 1], [18, 'cur1', 1], [8, 'cur2', 1], [8, 'class', 2]],
    [[12, 'crystal', 3], [10, 'rare_hide', 3], [10, 'gem3', 1], [10, 'gem4', 1], [3, 'gem5', 1], [12, 'shard', 3], [18, 'cur1', 1], [12, 'cur2', 1], [2, 'cur3', 1], [11, 'class', 3]],
  ],
  cur: {0: ['wakestone', 'shiftrune', 'addrune', 'whetstone', 'plating', 'clearwater', 'chiselstone'], 1: ['crownseal', 'goldmelt', 'stormstone', 'chancestone', 'blessstone', 'linkstone',
    'essence_fury', 'essence_hawk', 'essence_bear', 'essence_iron', 'essence_magpie', 'essence_sage'], 2: ['starseal', 'oraclestone', 'voidstone'], 3: ['blightheart']},
  goods: ['ancient_wood', 'mithril', 'spirit_grain'],
  ap: {plume: 5},
  level: {start: 20, need: 0.5, share: 1},
  lines: {start: 2, most: 4, pool: ['damage', 'crit', 'critDamage', 'beast', 'undead', 'nightfall', 'magicFind']},
  critDmg: 1.6, sockets: 2,
};
export const PET_FOOD = {most: 100, minutes: 12, meat: 5, auto: 60};

export const SYNERGY = {per: 0.02, most: 0.10};

export const PATH_NEED = {level: CLASS_LEVEL, rank: 6, souls: 50};
export const PATH_WORK = {kills: {n: 50, en: 'creatures slain, none more than 5 levels below you', zh: '击杀怪物（不低于自己 5 级以上）'},
  hunt: {n: 100, en: 'creatures slain for the trial, none more than 5 levels below you', zh: '试炼击杀怪物（不低于自己 5 级以上）'}};
export const PATH_HAND = {bone: 100, dust: 50, crystal: 10};
export const PATH_COINS = {5: 500, 6: 500, 7: 750, 8: 1000};
export const PATH_SWITCH = {from: 'bloodfeast', days: 7, since: 'path_switch_at'};
export const PATHS = {
  bloodfeast: {name: {en: 'Bloodfeast', zh: '血宴'}, fx: {bloodShield: 0.25, shieldFade: 10, pact: 0.33, thirst: 1.5, feed: 0.25},
    does: {en: 'Thirst: it drinks half as much again (12 / 15 / 18 / 22.5% of what a blow takes by rank, still at most 5% of its health a blow). Blood shield: a quarter of every drink also becomes a shield, and all it drinks past full health, up to a quarter of its health; it wears off over ten minutes at the most.', zh: '嗜血：吸血比例提高一半（按阶数 12% / 15% / 18% / 22.5%，每击最多回 5% 生命不变）。血盾：每次吸血的四分之一另外转为护盾，满血后多吸的血也全部转为护盾，最多相当于 25% 生命上限，随时间衰减，最多持续 10 分钟。'},
    only: {en: 'Blood pact: in the Abyss, leading, a third of what it drinks heals the most hurt hero of its squad.', zh: '血契：在深渊中作为领队时，吸血量的三分之一治疗队中伤势最重的英雄。'}},
  nightfall: {name: {en: 'Nightfall', zh: '夜魇'}, fx: {eternal: 0.5, nightMore: 0.5, nightFirst: 2, darkCrit: 0.3},
    does: {en: "Endless night: by day it keeps half of a demon lord's night powers (damage, defense and critical chance); at night it has them half again.", zh: '永夜：白天也保留魔王夜晚加成（伤害、防御、暴击率）的一半；夜晚加成再提高 50%。'},
    only: {en: 'Dark strike: at night its first 2 blows in each fight are criticals, each with +30% critical damage.', zh: '暗袭：夜晚每场战斗的前 2 击必定暴击，并且这两击暴击伤害 +30%。'}},
  dominion: {name: {en: 'Dominion', zh: '统御'}, fx: {lead: 0.02, leadMost: 9, abyss: 0.10, guard: 0.10, command: 1},
    does: {en: 'Its own blows +2% for each hero walking with it (+18% with nine); its squad in the Abyss and on the ladder +10% damage and +10% defence.', zh: '队伍里每名英雄让自身伤害 +2%（9 名 +18%）；深渊和天梯里小队伤害 +10%、防御 +10%。'},
    only: {en: 'Command: its squad counts one class more for synergy.', zh: '军令：所在小队的职业协同多算一个职业。'}},
  ruin: {name: {en: 'Lord of Ruin', zh: '破败魔王'}, fx: {ghost: true},
    does: {en: 'Ghost strike: each blow it lands may call up the ghost of the strongest hero sacrificed to it, which strikes after it as a bare hero of its own level and grade, plus 35% of the lord\'s own blow. The chance grows with its souls, more slowly the more it has: 20% at 50 souls, 32% at 100, 43% at 200, 50% at the most.', zh: '亡魂追击：每次攻击命中后，都有几率召唤献祭给它的最强英雄的亡魂追加一击，亡魂按自身等级和品级的白板英雄出手，另外再加魔王这一击伤害的 35%。几率随魂数增长，魂越多涨得越慢：50 魂 20%、100 魂 32%、200 魂 43%，最高 50%。'},
    only: {en: 'The dead return: in the Abyss, leading, a hero of its squad that falls may rise as a ghost and fight the rest of the floor at half its blow and health (8% at 50 souls, 13% at 100, 17% at 200, 20% at the most); it fades once the floor is cleared.', zh: '亡魂归队：在深渊中作为领队时，队里英雄阵亡时有几率化作亡魂，以一半的攻击和生命打完这一层剩下的战斗（50 魂 8%、100 魂 13%、200 魂 17%，最高 20%），通关这一层后消散。'}},
};
export const RUIN = {most: 0.5, rise: 0.2, scale: 100, share: 0.5, blow: 1.8, grade: [1.2, 1.3, 1.44, 1.6], floor: 20, strike: 0.35};
export const ruinChance = (souls, most = RUIN.most) => most * (1 - Math.exp(-Math.max(0, Number(souls) || 0) / RUIN.scale));
export const ghostAtk = (grade, lvl) => Math.round((6 + 2 * (Math.max(1, Number(lvl) || 1) - 1)) * RUIN.blow * (RUIN.grade[grade] ?? RUIN.grade[0]) * 10) / 10;

export function synergyOf(classes, paths = [], {abyss = false} = {}) {
  const n = new Set(classes.filter(k => CLASSES[k])).size + (paths.includes('dominion') ? PATHS.dominion.fx.command : 0);
  const syn = Math.min(SYNERGY.most, SYNERGY.per * n);
  const dom = paths.includes('dominion');
  return {classes: n, synergy: syn, dominion: dom ? PATHS.dominion.fx.abyss : 0, guard: dom ? PATHS.dominion.fx.guard : 0};
}

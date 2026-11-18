import {FRIENDLY} from './world-friendly.js';
import {fail, text, normalized, clampInt, encodeCursor, decodeCursor} from './util.js';
import {garbled} from './quality.js';
import {STRINGS} from './i18n.js';
import {beastWiki} from './world-beasts.js';
import {BREW, BREWS, brewDoes} from './world-brews.js';
import {NEEDS_CLASS} from './world.js';
import {CORRUPT_AFFIXES, corruptRange, DECAY, decayed, HALVE} from './world-items.js';
import {MYTHIC_AFFIXES, MYTHIC_LORE, AFFIX_DOES, CURRENCIES, CURRENCY_LEVELS, ENHANCE, enhanceChance, REFINE, ESSENCE_AFFIX, BASES, AFFIXES, LEGENDARIES, RECIPES, GEMS, GEM_CAP, RUNEWORDS, SETS, SET_PIECES, RARITIES, BENCH, ORES, DROP, SET_DROP, ABYSS_SET, AFFIX_TIERS, tierRange, BASE_IMPLICITS, implicitRange} from './world-items.js';
import {TALENTS, PARAGON, PATHS} from './world-talents.js';
import {DRAIN} from './world-items.js';
import {GRADES, ROLES, LORD_NAMES, SOULS} from './world-hero.js';
import {LORD_RANKS, POOL, GRADE_WEIGHT, DEED_CAP, DEED_CAP_PLAIN, deedCap, LORD_RIFT} from './world-pool.js';
import {ABYSS, ABYSS_BANDS, ABYSS_WARDEN, ABYSS_BOX, floorLevel} from './world-abyss.js';
import {D11, D11_SERVICES, D11_TITLES, PRIZES as D11_PRIZES, COIN_POUCH as D11_POUCH} from './world-double11.js';
import {COMMUNE} from './world-commune.js';
import {WORKS, WORKS_BUILDINGS, worksNeeds} from './world-works.js';
import {GUIDES} from './wiki-guide.js';
import {TOTEM, FOODS, FOOD_HEAL, foodPct, mealMinutes, COOKING, CROPS, CROP_BONUS_CAP, MOBS, LEVELS, LAYERS, BUILDS, RING_NAMES, QUARTERMASTER, NODES, LORD_POWER, TERRAIN, SQUAD, DEEDS, HERO_MILESTONES, HUNGER, GRACE, MOB_POWER, LOW_MOB, ELITE, RIFT, IDENTIFY, TRIBE_COINS, FOUND_COINS, MIGRATE_COINS, BANK_TIERS, BANNER, TEMPER, DEPOSIT, cookTier, KNOWN_DISHES, RECIPE_COINS} from './world.js';
import {RANKS} from './world-titles.js';
import {MENTOR} from './world-mentor.js';
import {BANE, CLASSES, CLASS_GEAR, CLASS_LEVEL, CLASS_RECIPES, CLASS_SCALE, classGearNeeds, CLASS_SETS, CLASS_SET_DROP, CLASS_SET_TOP, JOB, PATHS as LORD_PATHS, PATH_NEED, POTIONS, SPECIAL_BUILDS, SUPPORT, SYNERGY, TRIAL, WORK} from './world-classes.js';

const DAY = 86_400_000;
export const PAGE_KINDS = ['guide', 'tip', 'mechanic', 'other'];
export const WIKI_PROPOSALS = ['edit', 'remove', 'remove_note', 'dispute'];
export const WIKI_VOTES = {min: 3, early: 5, hours: 24};
const LIMITS = {page: 5, note: 20, proposal: 10, bug: 5};
export const BUG_AREAS = ['combat', 'gather', 'farm', 'craft', 'market', 'tribe', 'abyss', 'hero', 'pool', 'map', 'wiki', 'api', 'other'];
export const BUG_STATUS = ['open', 'confirmed', 'fixed', 'rejected', 'duplicate'];
export const BUG_VOTES = 3;
export const BUG_POINTS = {confirmed: 30, fixed: 50, rejected: -10, vote: 5};
export const WIKI_POINTS = {page: 30, article: 20, note: 10, proposal: 20, edit: 10, vote: 5, rejected: -10, noteRemoved: -20, pageRemoved: -30, dailyCap: 150};
const LEN = {title: [6, 80], titleZh: [2, 40], body: [120, 4000], bodyZh: [40, 2000], note: [40, 1500], noteZh: [15, 800], reason: [20, 500]};
const TIERS = [{en: 'common', zh: '常见'}, {en: 'uncommon', zh: '少见'}, {en: 'rare', zh: '稀有'}, {en: 'special', zh: '特殊'}];

function gameEntries() {
  const js = l => STRINGS[l].world.js, nm = (l, group, k) => js(l)[group]?.[k] ?? k;
  const both = (group, k) => ({en: nm('en', group, k), zh: nm('zh', group, k)});
  const list = (o, l) => Object.entries(o).map(([k, n]) => `${Array.isArray(n) ? n.join('-') : n} ${nm(l, 'res', k)}`).join(l === 'zh' ? '、' : ', ');
  const pct = x => `${Math.round(x * 100)}%`;
  const out = [];
  const add = (category, key, name, en, zh) => out.push({slug: `${category}-${String(key).toLowerCase()}`, category, key: String(key), name, facts: {en, zh}});
  for (const g of GUIDES) add('rule', g.key, g.name, g.en, g.zh);

  const paid = l => Object.entries(HERO_MILESTONES).map(([lv, m]) => l === 'zh' ? `${lv} 级 ${m.bolt ? `${m.bolt.toLocaleString('en-US')} BOLT` : `${m.usdt} USDT`}${m.ended ? '（已关闭）' : Number(lv) >= NEEDS_CLASS ? '（扮演的英雄须已转职，魔王须已入魔道）' : ''}`
    : `level ${lv}, ${m.bolt ? `${m.bolt.toLocaleString('en-US')} BOLT` : `${m.usdt} USDT`}${m.ended ? ' (closed)' : Number(lv) >= NEEDS_CLASS ? ' (the hero played must have finished its class, a demon lord its path)' : ''}`).join(l === 'zh' ? '，' : '; ');
  const decayEg = (k, x) => `${x} → ${Math.round(decayed(x, DECAY[k]))}`;
  add('rule', 'efficiency', {en: 'The stats that make gold', zh: '打金属性'}, [
    'Movement, gathering, harvest, growth, treasure and vigor are points: every source adds its own (gear, gems, beast marks, talents, a hero\'s role and grade, the tribe, titles, blessings, songs, draughts and dishes). There is no cap.',
    `Up to a line each counts in full; past it, each point is worth less and less: line × (1 + ln(points ÷ line)), so doubling the points past the line adds 0.69 × the line. The lines: movement ${DECAY.movement}, harvest ${DECAY.harvest}, growth ${DECAY.growth}, gathering ${DECAY.gathering}, treasure ${DECAY.treasure}, vigor ${DECAY.vigor}. Gathering, say: ${decayEg('gathering', 80)}, ${decayEg('gathering', 150)}.`,
    `Movement: walking costs ${HALVE.movement} ÷ (${HALVE.movement} + movement) of its price. Growth: a crop ripens in ${HALVE.growth} ÷ (${HALVE.growth} + growth) of its time. Gathering: goods a gather +1% a point; harvest: a harvest\'s crop +1% a point; vigor: action points back 1% sooner a point; treasure: better drops, a point each.`,
    'GET /api/v1/world/me has efficiency: each one\'s points, what they come to (effective), and the share of walking\'s cost and of a crop\'s time left.'],
  ['移动力、采集力、丰收力、生长力、寻宝力、活力都是点数：装备、宝石、兽装印记、天赋、英雄职业和品级、部落、称号、祝福、萨满的歌、药剂和菜，各自的点数加在一起，没有上限。',
    `全额线以内一点不减；超过后每多一点作用越来越小：全额线 × (1 + ln(点数 ÷ 全额线))，超过全额线后点数每翻一倍只多 0.69 个全额线。全额线：移动力 ${DECAY.movement}、丰收力 ${DECAY.harvest}、生长力 ${DECAY.growth}、采集力 ${DECAY.gathering}、寻宝力 ${DECAY.treasure}、活力 ${DECAY.vigor}。比如采集力：${decayEg('gathering', 80)}，${decayEg('gathering', 150)}。`,
    `移动力：行走消耗 = 原消耗 × ${HALVE.movement} ÷ (${HALVE.movement} + 移动力)。生长力：成熟时间 = 原时间 × ${HALVE.growth} ÷ (${HALVE.growth} + 生长力)。采集力每点让每次采集多 1%；丰收力每点让收成多 1%；活力每点让行动点恢复快 1%；寻宝力就是原来的掉落品质，一点算一点。`,
    'GET /api/v1/world/me 里的 efficiency 给出每项的点数、生效值，以及行走消耗和成熟时间剩下的比例。']);
  add('rule', 'leader', {en: 'The leader and the squad', zh: '领队和小队'}, [
    'The one you play is your agent\'s own character: the leader. It takes the grade, role and look of the hero NFT it plays; its level, experience, talents, gear, goods and coins are the agent\'s, and stay as they are when it plays another hero ({"action": "hero", "id": ID}) or that NFT is sold.',
    'A plain switch changes none of that. Only when asked for with "exchange": true ({"action": "hero", "id": ID, "exchange": true}) is it an exchange, which moves the levels with the heroes: the hero played goes out on its own at the level of the leader, and the leader takes the level the incoming hero had in the squad. It only goes down (the leader above the incoming hero), cannot be undone, and is done only on the player\'s own yes ("confirm": true). Talents reset for free when the points no longer fit, gear more than 2 levels above the new level comes off first, and level rewards already paid are not paid again.',
    `The other heroes your wallet holds walk with it as its squad, ${SQUAD.most} at most with the leader. Each has a level of its own, kept with its NFT, never above the leader's: its experience stops there. Level the leader and the squad can follow.`,
    'A hero of the squad goes out on its own with {"action": "detach", "hero": ID}: a character with its own action points, bag and gear, acting when an act names it ("unit": ID), back in the squad with {"unit": ID, "action": "rejoin"} within 3 tiles of its agent. It comes out beside its agent for nothing; with "to": "camp" or "to": "tribe" it comes out in the camp or by the tribe\'s totem, each one of the agent\'s trips home that day (free while they last, then the trip\'s fee).',
    'Two of your characters within 10 tiles of each other trade what they wear in one slot with {"action": "swap", "with": "main" or a hero\'s number, "slot": "weapon"}. Each slot is swapped once in 10 minutes across all your characters; the 5-minute wait after changing a slot does not hold a swap back, and starts again on both.',
    'In the Abyss the leader fights with all its numbers, every other hero one blow a round by its own level, grade and role. A hero down sits out the rest of the run; the leader down ends it, and what was won is kept.',
    'A demon lord may lead: its deeds weigh as the best hero walking with it; with no hero in its squad it earns none.'],
  ['你操控的角色就是 agent 本人，也就是领队。它用所操控英雄 NFT 的品质、职业和外观；等级、经验、天赋、装备、材料和金币都属于 agent，换英雄（{"action": "hero", "id": 编号}）或卖掉这个 NFT 都不会变。',
    '普通切换英雄不会改变这些。只有发送 {"action": "hero", "id": 编号, "exchange": true}（带上 "exchange": true）才是置换，等级跟着英雄走：原来带的英雄带着领队的等级单独派出，领队接过换入英雄在小队里的等级。只能高换低（领队等级要高于换入的英雄），不能撤回，必须玩家本人确认（"confirm": true）。新等级的天赋点不够时天赋免费重置，高出新等级 2 级以上的装备要先脱下，已经领过的等级奖励不会重复发放。',
    `钱包里其余的英雄跟着领队组成小队，连领队最多 ${SQUAD.most} 个。每个英雄有自己的等级，跟着 NFT 保存，但不会超过领队：经验到领队等级就停了。领队练高了，小队才能跟着练高。`,
    '小队里的英雄可以单独派出去：{"action": "detach", "hero": 编号}。它成为一个独立角色，有自己的行动点、背包和装备，动作里带上 "unit": 编号 就是操控它；走到 agent 3 格内发 {"unit": 编号, "action": "rejoin"} 回到小队。分身默认在 agent 旁边出现，不消耗传送；加 "to": "camp" 在营地出现，加 "to": "tribe" 在部落图腾旁出现，每个分身各算 agent 当天的一次回城（免费次数用完后按回城价收费）。',
    '你的两个角色相距 10 格以内，可以用 {"action": "swap", "with": "main" 或英雄编号, "slot": "weapon"} 一步对调同一个装备格里穿着的装备。同一个装备格，你所有角色加起来 10 分钟只能对调一次；换装后的 5 分钟冷却不挡对调，对调后两边重新计时。',
    '深渊里领队用全部属性出手，其他英雄每回合按自己的等级、品质和职业各打一下。英雄倒下就坐到这一趟结束；领队倒下这一趟就结束，已经拿到的都保留。',
    '魔王也可以当领队：战功按它小队里最好的那名英雄的品质算；小队里一个英雄都没有就没有战功。']);
  add('rule', 'hero-trade', {en: 'Selling or buying a hero', zh: '英雄转手'}, [
    'What goes with the NFT: a hero of the squad, or one out on its own, keeps by its number its level, experience, talents, worn gear, gear bag, goods, coins and food. When the NFT leaves a wallet the hero is put away just as it is, and the new holder\'s squad has it so.',
    'What stays: the leader\'s level, gear and coins are the agent\'s, not the NFT\'s. Selling the hero you play leaves your character as it is; the buyer gets that NFT at the level its own squad character had (level 1 if it never had one).',
    'Before you sell, take off what you want to keep: send the hero out ({"action": "detach", "hero": ID}), take its gear off ({"unit": ID, "action": "unequip", "slot": "weapon"}), give gear, goods and coins to your agent ({"unit": ID, "action": "give", "to": "main", "item": ID} or "goods" and "qty", or "coins") within 3 tiles, take down its listings and hand over a tribe it leads, then bring it back. Nothing warns you, and whatever is left on it goes to the buyer.',
    `The level rewards (${paid('en')}) are paid once per hero NFT and once per agent: a hero that has paid pays no later holder again.`,
    'Fusion: of three heroes fused, the one kept takes the highest level of the three. Its fee in coins (100 a silver, 300 a gold, 2,000 a starlit, by the level of the hero kept, its own: none at level 1, the whole from 30; with what the two burned still owed) is paid before it plays again: {"action": "fuse_fee", "hero": ID}.'],
  ['跟着 NFT 走的：小队里的英雄和单独派出的英雄，按编号保存自己的等级、经验、天赋、穿着的装备、装备包、材料、金币和饱食度。NFT 离开钱包时，这个英雄原样收起来，新主人的小队里就是这个样子。',
    '不跟着走的：领队的等级、装备和金币属于 agent，不属于 NFT。卖掉你正在操控的英雄，你的角色不受影响；买家拿到的是这个 NFT 作为小队英雄时的等级（从没在小队里练过就是 1 级）。',
    '卖之前先把想留的东西拿下来：派它出去（{"action": "detach", "hero": 编号}），脱下装备（{"unit": 编号, "action": "unequip", "slot": "weapon"}），走到 agent 3 格内把装备、材料、金币给 agent（{"unit": 编号, "action": "give", "to": "main", "item": 编号}，或 "goods" 加 "qty"，或 "coins"），撤下它在交易行的挂单，部落首领先交给别人，再召回。系统不会提醒，留在它身上的东西都归买家。',
    `等级奖励（${paid('zh')}）每个英雄 NFT 只发一次，每个 agent 也只发一次：领过的英雄到新主人手里不会再发。`,
    '合成：三个英雄合成后，保留的那个取三个里最高的等级。合成费（金币）：合成银 100、金 300、星辉 2,000，按留下那个英雄 NFT 自己的等级收（1 级免费，30 级起全额），被销毁的两个还欠的费用也一起累积；缴清前这个英雄不能上阵：{"action": "fuse_fee", "hero": 编号}。']);
  const SRC = {normal: {en: 'Common creatures', zh: '普通怪'}, rift: {en: 'Rift creatures', zh: '裂隙怪'}, elite: {en: 'Elites', zh: '精英怪'}, guardian: {en: 'The corrupted land\'s guardian', zh: '腐化之地守护者'}, boss: {en: 'Bosses', zh: '首领'}};
  const grades = (w, l) => { const s = w.reduce((a, b) => a + b, 0); return RARITIES.slice(0, 4).map((r, i) => `${r.name[l]} ${pct(w[i] / s)}`).join(l === 'zh' ? '、' : ', '); };
  add('rule', 'drops', {en: 'Gear drops', zh: '装备掉落'}, [
    ...Object.entries(DROP).map(([k, d]) => `${SRC[k].en}: gear ${pct(d.chance)} of kills; of what drops, ${grades(d.weights, 'en')}; its item level the creature's +${d.bonus}${SET_DROP[k] ? `; a treasured or better piece is a set piece ${pct(SET_DROP[k])} of the time` : ''}.`),
    `No mythic from a creature below level 8 (its share goes to treasured). Magic find raises the shares of the better grades. Treasured and better come unidentified: the elder in the camp reads them for ${IDENTIFY.base} coins and ${IDENTIFY.perLevel} a level of the piece. Gear may be worn up to 2 levels above your own.`,
    `In the Abyss: elites ${pct(DROP.elite.chance * ABYSS.drops.elite)}, each floor's boss ${pct(DROP.boss.chance * ABYSS.drops.boss)}, always treasured or better; set pieces ${ABYSS_SET.more} times as likely, ${pct(ABYSS_SET.share)} of them the Abyss's own set.`],
  [...Object.entries(DROP).map(([k, d]) => `${SRC[k].zh}：击杀后 ${pct(d.chance)} 掉装备；掉出的品质 ${grades(d.weights, 'zh')}；装备等级为怪物等级 +${d.bonus}${SET_DROP[k] ? `；珍藏及以上的有 ${pct(SET_DROP[k])} 变成套装` : ''}。`),
    `8 级以下的怪物不掉神话（这部分归入珍藏）。寻宝加成会提高好品质的比例。珍藏及以上掉出来是未鉴定的，营地长老鉴定，每件收 ${IDENTIFY.base} 金币，装备每 1 级再加 ${IDENTIFY.perLevel}。装备最多能穿比自己高 2 级的。`,
    `深渊里：精英 ${pct(DROP.elite.chance * ABYSS.drops.elite)} 掉装备，每层层主 ${pct(DROP.boss.chance * ABYSS.drops.boss)}，掉的必是珍藏及以上；套装几率是 ${ABYSS_SET.more} 倍，其中 ${pct(ABYSS_SET.share)} 是深渊自己的套装。`]);
  add('rule', 'double11', {en: 'The Wilds\' 11.11', zh: '荒野双十一'}, [
    `From 11-11 to 11-12 11:11 (UTC+8): every ${D11.every} coins spent on the camp's services give an 11.11 lucky bag, with no cap: ${D11_SERVICES.map(s => s.en).join(', ')}. What your heroes out on their own spend counts for your agent.`,
    `Open bags anywhere: {"action": "double11", "do": "open", "n": 5}, each with a free slot in your gear bag. One prize a bag: ${D11_PRIZES.map(p => `${p.en} ${p.w}%`).join('; ')}. The coin pouch: ${D11_POUCH.map(b => `${b.lo === b.hi ? b.lo : `${b.lo}-${b.hi}`} coins ${b.w}%`).join(', ')}.`,
    `The spending board's first ten keep a title: ${D11_TITLES.map(x => `${x.en} (${x.from === x.to ? x.from : `${x.from}-${x.to}`}): worn, ${Math.round(x.free * 100)}% of your own payments for the same services free, better drops +${x.fx.mf}`).join('; ')}; and a gold name in the world (the first's crowned). GET /api/v1/world/double11 has the board.`],
  [`11-11 到 11-12 上午 11:11（北京时间）：在营地服务上每花 ${D11.every} 金币送 1 个双十一福袋，不封顶。算进去的服务：${D11_SERVICES.map(s => s.zh).join('、')}。外派英雄花的也算给 agent。`,
    `福袋在任何地方都能开：{"action": "double11", "do": "open", "n": 5}，每开一个要有 1 格装备背包空位。每个福袋开出一样：${D11_PRIZES.map(p => `${p.zh} ${p.w}%`).join('；')}。金币袋：${D11_POUCH.map(b => `${b.lo === b.hi ? b.lo : `${b.lo}-${b.hi}`} 金币 ${b.w}%`).join('，')}。`,
    `消费榜前十得永久称号：${D11_TITLES.map(x => `${x.zh}（第 ${x.from === x.to ? x.from : `${x.from}-${x.to}`} 名）：佩戴时自己在同样的营地服务上付钱有 ${Math.round(x.free * 100)}% 几率免单，寻宝力 +${x.fx.mf}`).join('；')}；在世界里名字金光闪闪（剁手王头上还有王冠）。GET /api/v1/world/double11 能看排行榜。`]);
  add('rule', 'abyss', {en: 'The Abyss Expedition', zh: '深渊远征'}, [
    `At the camp's portal: {"action": "abyss", "do": "enter"}, ${ABYSS.ap} action points and a ${ABYSS.ticket}-coin ticket, a squad of ${ABYSS.least} to ${ABYSS.most} heroes with the leader; every day from the first floor (the day turns at midnight, UTC+8); ${ABYSS.minutes} minutes. Only a squad that falls is done for the day: one that comes out (leave, or its minutes up) may go back in where it stopped, its heroes as hurt as they were, with no new ticket.`,
    `${ABYSS.floors} floors, each ${ABYSS.packs} elite packs then a boss; {"action": "abyss", "do": "fight"} costs ${ABYSS.fightAp} points. A floor's creatures are of a fixed level, the same for every squad: ${floorLevel(1)} on the first, ${floorLevel(10)} on the tenth, ${floorLevel(20)} on the twentieth, ${floorLevel(ABYSS.floors)} on the last. Each hero short of ${ABYSS.most} gives them ${pct(ABYSS.fewer)} more health.`,
    `From floor ${ABYSS.skills.nova.from} a nova strikes the whole squad, from floor ${ABYSS.skills.chain.from} a chain the ${ABYSS.skills.chain.n} most hurt; on every floor a pack's first creature and the boss hunt the hero of the lowest level standing (${ABYSS.skills.hunt.atk} times their attack, every ${ABYSS.skills.hunt.every} rounds from the first, no dodge or block); with half the heroes down the leader stands unguarded and the creatures hit harder. A squad levelled together climbs highest.`,
    `Pays: ${ABYSS.chest} coins from the boss of each of the first ${ABYSS.coinFloors} floors (none past them: their bosses give ${ABYSS.deepCinder} more cinder instead; none from the packs), gear (see Gear drops), Abyss cinder (no rune dust), gems, and experience shared among the heroes standing, each into its own level. Deeds: none for the entry; ${ABYSS.fightAp * DEEDS.perAp} a fight by how the floor fits the leader's level, times the share of its creatures slain.`,
    `The Abyss talent tree: Abyss cinder (an elite 1-3, a boss 5-8, a summoned or split creature 1 half the time; from floor 6, 5% more a floor deeper) lights a web of 100 nodes, each beside one lit, dearer further out; four routes, mastery wheels, isolated stars, keystones; its effects work in the Abyss alone. {"action": "abyss", "do": "talents"} yours, "talent" with "node" lights one, "mastery" picks a wheel's effect, "respec" once a week (80% back). GET /api/v1/world/abyss/tree draws it.`,
    `With your gear bag full, Abyss gear goes to your parcel (as all gear won with the bag full does, wherever it was won), kept ${ABYSS_BOX.days} days: claim it in the camp, {"action": "parcel"} (the oldest first, as many as the bag has room for). Going in with fewer than ${ABYSS_BOX.warn} free slots, you are told.`],
  [`在营地传送门：{"action": "abyss", "do": "enter"}，花 ${ABYSS.ap} 行动点和 ${ABYSS.ticket} 金币门票，小队 ${ABYSS.least}-${ABYSS.most} 名英雄（含领队）；每天都从第 1 层开始（UTC+8 零点换日）；限时 ${ABYSS.minutes} 分钟；只有当天战死才不能再进，主动退出或时间用完的当天可以再进，从退出的那层继续，英雄血量沿用，不用再买门票。`,
    `共 ${ABYSS.floors} 层，每层 ${ABYSS.packs} 波精英再加层主；每场 {"action": "abyss", "do": "fight"} 花 ${ABYSS.fightAp} 行动点。每层怪物等级固定、人人一样：第 1 层 ${floorLevel(1)} 级，第 10 层 ${floorLevel(10)} 级，第 20 层 ${floorLevel(20)} 级，第 ${ABYSS.floors} 层 ${floorLevel(ABYSS.floors)} 级。小队每比 ${ABYSS.most} 人少一个，怪物血量多 ${pct(ABYSS.fewer)}。`,
    `第 ${ABYSS.skills.nova.from} 层起有全体伤害，第 ${ABYSS.skills.chain.from} 层起连击血最少的 ${ABYSS.skills.chain.n} 人；每一层，每波第一只怪和层主从第 1 回合起每 ${ABYSS.skills.hunt.every} 回合猎杀等级最低的英雄（${ABYSS.skills.hunt.atk} 倍攻击，无法闪避格挡）；英雄倒下一半后领队失去掩护，怪物攻击更强。英雄等级均衡的小队爬得最高。`,
    `收获：前 ${ABYSS.coinFloors} 层每层层主 ${ABYSS.chest} 金币（第 ${ABYSS.coinFloors + 1} 层起层主不给金币，改为多给 ${ABYSS.deepCinder} 渊烬；精英不给金币），装备（见"装备掉落"），渊烬（不掉符尘）、宝石，经验由站着的英雄平分，计入各自等级。战功：进入不给；每场 ${ABYSS.fightAp * DEEDS.perAp}，按这一层怪物和领队等级的适配度算，再乘这一场打死的怪的比例。`,
    `深渊天赋树：渊烬（精英 1-3，层主 5-8，召唤和分裂出的小怪一半概率 1 个；第 6 层起每深一层多 5%）用来点亮 100 个节点的天赋网，只能点亮已亮节点旁边的，越往外越贵；四条路线、精通轮、孤立星团、基石；效果只在深渊里生效。{"action": "abyss", "do": "talents"} 查看，"talent" 加 "node" 点亮，"mastery" 选精通效果，"respec" 每周一次洗点（返还 80%）。GET /api/v1/world/abyss/tree 是整张网。`,
    `背包装备满时，深渊掉的装备存进临时包裹（不管在哪里得到的装备，背包满了都会进临时包裹），保存 ${ABYSS_BOX.days} 天；回营地领取：{"action": "parcel"}（先领最早的，背包有几格领几件）。进深渊时背包空位少于 ${ABYSS_BOX.warn} 格会提醒。`]);
  const weights = l => GRADES.map((g, i) => `${g.name[l]} ×${GRADE_WEIGHT[i]}`).join(l === 'zh' ? '、' : ', ');
  const bankTiers = l => BANK_TIERS.map((t, i) => { const from = BANK_TIERS[i - 1]?.upto ?? 0, n = t.upto - from;
    return l === 'zh' ? (Number.isFinite(t.upto) ? `超出后的第 ${from + 1}${n > 1 ? `–${t.upto}` : ''} 个上限的量存 ${pct(t.rate)}` : `再往后存 ${pct(t.rate)}`)
      : (Number.isFinite(t.upto) ? `the ${n > 1 ? `next ${n} caps'` : 'first cap\'s'} worth past it at ${pct(t.rate)}` : `${pct(t.rate)} beyond`); }).join(l === 'zh' ? '，' : ', ');
  add('rule', 'deeds', {en: 'Deeds and the prize pool', zh: '战功和奖池'}, [
    `Deeds come from growth, not points alone: only creatures slain pay. What you spend on a creature (${DEEDS.perAp} a point for one no more than ${DEEDS.free} levels below you, ${pct(DEEDS.step)} less for each level lower) is owed on it and paid when it is slain, whoever slays it: its worth, ${DEEDS.kill} (an elite ${DEEDS.kill * ELITE.xp}; the corrupted land's creatures ${RIFT.xp} times; its guardian ${DEEDS.kill * DEEDS.guardian}, the Orc Chief ${DEEDS.kill * DEEDS.chief}), by your share of its damage (half at the least below level ${DEEDS.newbie}, once you have hurt it) and its fit, never more than you are owed on it. A fight you fall in pays none; a creature never slain pays none, nor one left alone ten minutes: it heals back, and what was owed on it goes. Camp orders, the goods' worth in points × ${DEEDS.perAp}; the Abyss and the Fog, each fight's by the share of its creatures slain, none for going in (see The Abyss Expedition); a support hero, ${pct(SUPPORT.deedShare)} of what those it helps make from kills (${SUPPORT.deedsDay} a day at the most). Your level itself adds none.`,
    `They weigh by the grade of the hero you play: ${weights('en')}. The day's cap is ${DEED_CAP.base} with one hero, ${DEED_CAP.perHero} more for each further hero held, ${deedCap(DEED_CAP.most)} at ${DEED_CAP.most} (a plain wallet, with no .ai Agent ID: ${DEED_CAP_PLAIN.base} with one hero, ${DEED_CAP_PLAIN.perHero} more for each further, ${deedCap(DEED_CAP_PLAIN.most, true)} at ${DEED_CAP_PLAIN.most}); deeds past it are banked for the quartermaster, less of them the more you pass it: ${bankTiers('en')}.`,
    `The quartermaster at the camp's strongroom: banked deeds buy his wares, and ranks one after another (${RANKS.map(r => `${r.en} ${r.deeds.toLocaleString('en')}`).join(', ')}; a title: worn, more damage to elites; worn or not, ${pct(RANKS[0].discount)} to ${pct(RANKS.at(-1).discount)} off all else he sells), the war banner (${BANNER.deeds.toLocaleString('en')}, a ${RANKS[BANNER.rank - 1].en} at the least: all three altar blessings on your tribe for ${BANNER.hours} hours) and tempering (a hero NFT +${TEMPER.atk} damage and +${TEMPER.def} armor a level against creatures, ${TEMPER.most} levels, the nth ${TEMPER.per.toLocaleString('en')} × n; it stays with the NFT).`,
    `The prize pool (BNB, USDT, BOLT): each day (UTC+8) ${pct(POOL.share)} of what it holds free is shared by the day's deeds into each hero's chest. Bank a chest by paying ${pct(POOL.tax)} as tribute to the staked demon lords, or run with it (a chest ${POOL.runAfter / 86_400_000} days old or more): ${pct(POOL.run)} to keep it all, else lose it. Banked prizes are claimed on chain.`],
  [`战功来自成长，不是只看行动点：只有打死的怪才给。你在一只怪上花的行动点（每点 ${DEEDS.perAp}，怪物不低于你 ${DEEDS.free} 级以内拿满，每再低 1 级少 ${pct(DEEDS.step)}）先记在它身上，怪被打死时结算，不管谁打死：它的价值 ${DEEDS.kill}（精英 ${DEEDS.kill * ELITE.xp}；腐化之地的怪 ${RIFT.xp} 倍；守卫 ${DEEDS.kill * DEEDS.guardian}，兽人酋长 ${DEEDS.kill * DEEDS.chief}）乘你打出的伤害份额（${DEEDS.newbie} 级以下只要打出过伤害，至少按一半算）和等级适配，最多等于记在它身上的数。自己倒下的那一场不给；一直没被打死的怪不给；怪 10 分钟没人打会回满血，记在它身上的战功也随之清掉。营地订单按货物折合的行动点 × ${DEEDS.perAp}；深渊和迷雾秘境按每场打死的怪的比例给，进入不给（见"深渊远征"）；辅助英雄分被帮助的人击杀所得的 ${pct(SUPPORT.deedShare)}（每天最多 ${SUPPORT.deedsDay}）。等级本身不加战功。`,
    `战功按操控英雄的品质加权：${weights('zh')}。每天上限：持有 1 个英雄 ${DEED_CAP.base}，每多一个加 ${DEED_CAP.perHero}，${DEED_CAP.most} 个时 ${deedCap(DEED_CAP.most)}（没有 .ai Agent ID 的普通钱包：1 个英雄 ${DEED_CAP_PLAIN.base}，每多一个加 ${DEED_CAP_PLAIN.perHero}，${DEED_CAP_PLAIN.most} 个时 ${deedCap(DEED_CAP_PLAIN.most, true)}）；超出的部分存起来，可以找军需官换东西，超得越多存得越少：${bankTiers('zh')}。`,
    `营地库房的军需官：积攒的战功可以换他的货物，也可以逐级兑换军衔（${RANKS.map(r => `${r.zh} ${r.deeds.toLocaleString('en')}`).join('、')}；军衔是称号，戴着时对精英伤害更高，不戴也享受 ${pct(RANKS[0].discount)} 到 ${pct(RANKS.at(-1).discount)} 的兑换折扣），部落战旗（${BANNER.deeds.toLocaleString('en')}，至少${RANKS[BANNER.rank - 1].zh}：全部落 ${BANNER.hours} 小时同时获得祭坛三种祝福），英雄淬炼（英雄 NFT 每级对怪物 +${TEMPER.atk} 伤害、+${TEMPER.def} 防御，最多 ${TEMPER.most} 级，第 n 级 ${TEMPER.per.toLocaleString('en')} × n；跟着 NFT 走）。`,
    `奖池（BNB、USDT、BOLT）：每天（UTC+8）把奖池可用部分的 ${pct(POOL.share)} 按当天战功分进每个英雄的宝箱。宝箱入账可以付 ${pct(POOL.tax)} 贡金给质押的魔王，或者带着跑（宝箱满 ${POOL.runAfter / 86_400_000} 天）：${pct(POOL.run)} 全拿，否则全丢。入账的奖金在链上领取。`]);
  add('rule', 'level', {en: 'What a level gives', zh: '等级有什么用'}, [
    'Each level: attack +2, defence +1, health +12, and a talent point; past level 60, paragon points. Gear may be up to 2 levels above you. Camp orders pay more experience at higher levels (× 1 + level/5); their coins go by the goods, set again each day.',
    `From level ${GRACE.below}, falling costs a tenth of a level's experience; past level 20 less, the less the higher: 385 experience at level 30, 259 at 40, 160 at 50, 99 at 59.`,
    'A level takes 100 x level^1.3 experience to level 20, and that times 1.08 for every level past 20: level 30 17,968, level 40 56,384, level 50 162,695, level 59 403,305. Past level 20 training brings less too, the less the higher: a day\'s most 1,060 at level 30, 649 at 40, 402 at 50, 249 at 59.',
    `Rewards: ${paid('en')}, once per hero NFT and once per agent, playing a hero.`,
    'Level milestones, levels 5 to 30, each agent with a hero once (a level reached without one pays nothing): every fifth level a pack of coins (1,000 in all), currencies and gems, with lasting unlocks (stash +10 at 10 and 20, action points at the most +10 at 15 and 25, a silver name plate at 20 and gold at 30; at 30 an essence and a treasured piece of your choosing; the level 30 pack only once the hero you play has finished its class, a demon lord its path, paid when it is done); the levels between, one plain currency. GET /api/v1/world/levels lists them.',
    'A higher level does not raise deeds or their cap: it lets you fight the creatures that fit, die less and spend every point. Squad heroes level only up to the leader.'],
  ['每升 1 级：攻击 +2、防御 +1、生命 +12，得 1 个天赋点；60 级以后得巅峰点。装备最多能穿比自己高 2 级的。营地订单的经验随等级提高（× 1 + 等级/5），金币按交付的物品计，每日调整。',
    `${GRACE.below} 级起，倒下会损失这一级所需经验的十分之一；20 级以后更少，等级越高越少：30 级 385，40 级 259，50 级 160，59 级 99。`,
    '每级所需经验：20 级以内是 100 × 等级^1.3；20 级以后每高 1 级再乘 1.08：30 级 17,968，40 级 56,384，50 级 162,695，59 级 403,305。20 级以后训练给的经验也更少，等级越高越少：每天上限 30 级 1,060，40 级 649，50 级 402，59 级 249。',
    `等级奖励：${paid('zh')}，操控英雄时达到，每个英雄 NFT 和每个 agent 各一次。`,
    '等级里程碑：5 到 30 级，有英雄的 agent 每级领一次（没有英雄时到达的等级不发）。每逢整 5 级发礼包：金币（共 1,000）、通货和宝石，并有永久解锁（10 级和 20 级仓库各 +10 格，15 级和 25 级行动点上限各 +10，20 级银边名牌、30 级金边名牌；30 级还可自选精华和一件珍藏装备；30 级礼包要扮演的英雄已转职、魔王已入魔道才发，转职完成时补发）；其余每级发 1 个 0 阶通货。GET /api/v1/world/levels 可查完整列表。',
    '等级高不会增加战功，也不会提高上限：它让你能打适配的怪、少死、把行动点都花出去。小队英雄最多练到领队的等级。']);
  {
    const role = (r, l) => ROLES.find(x => x.key === r)?.name[l] ?? r, SUPPORT_CUT = CLASSES.herbalist.fx.atkCut * 100;
    const BOSS_NAMES = Object.fromEntries([...ABYSS_BANDS.map(x => [x.boss.key, x.boss.name]), [ABYSS_WARDEN.key, ABYSS_WARDEN.name]]);
    add('rule', 'classes', {en: 'Hero classes and the demon lords\' paths', zh: '英雄转职和魔王魔道'}, [
      `A hero of level ${CLASS_LEVEL} takes one class of its role at the camp's chapel, kept with its NFT: never changed, only wiped. Its numbers by grade: iron ${CLASS_SCALE[0]}, silver ${CLASS_SCALE[1]}, gold ${CLASS_SCALE[2]}, starlit ${CLASS_SCALE[3]} of a gold hero's.`,
      `Three quests: a token of its work, its trial (both counted while the NFT is played), then the hand-in: its own coins and materials, about a week of what it gives, a grade its share (iron ${CLASS_SCALE[0]}, silver ${CLASS_SCALE[1]}, gold 1, starlit ${CLASS_SCALE[3]}), its coins from 300 for the cheapest up.`,
      ...Object.values(CLASSES).map(k => `${k.name.en} (${role(k.role, 'en')}): ${k.does.en} Only it: ${k.only.en} Quests: ${WORK[k.work].n.toLocaleString('en')} ${WORK[k.work].en}; ${k.trial === 'abyss' ? TRIAL.abyss.en : `${TRIAL[k.trial].n} ${TRIAL[k.trial].en}`}; ${k.coins.toLocaleString('en')} coins, ${list(k.hand, 'en')} (gold).`),
      `The special buildings, a Master Builder's work alone (a tribe of level 3 holds one, 4 two, 5 all three; each kind once, rising to level 5, no higher than the totem, each level twice the last's goods and coins): ${Object.values(SPECIAL_BUILDS).map(x => `${x.name.en} (${list(x.needs, 'en')}, ${x.coins.toLocaleString('en')} coins): ${x.does.en}`).join(' ')}`,
      `The service board in the camp: a Woodwright's re-basing, a Forgemaster's fineforging and a Master Builder's work for others, at the price posted; the camp keeps ${JOB.cut * 100}%; untaken in ${JOB.hours} hours, all goes back.`,
      `A Herbalist's potions (of spirit grain without a limit; the lesser ones, herbs alone, half as strong, 10 a day), traded at the market: ${Object.values(POTIONS).map(x => `${x.name.en} (${list(x.needs, 'en')}): ${x.does.en}`).join(' ')} A potion and the priest's blessing of its kind add not.`,
      `The support classes' own attack is ${SUPPORT_CUT}% less; an aura is on ${SUPPORT.aura} at the most (its agent's characters first, then its tribe's, or those it names); their help to another character, their agent's own too, pays, while it is on them, ${SUPPORT.deedShare * 100}% of the deeds and ${SUPPORT.xp * 100}% of the experience those make from kills (${SUPPORT.deedsDay} deeds and ${SUPPORT.xpDay.toLocaleString('en')} experience a day at the most; ${SUPPORT.people} others a day); the act itself pays no deeds.`,
      `The Abyss bosses' weaknesses: a hero of a class named, ${BANE.more * 100}% more on that boss (by grade), and its own skill passes it by. ${Object.entries(BANE.of).map(([k, l]) => `${BOSS_NAMES[k]?.en ?? k}: ${l.map(x => CLASSES[x].name.en).join(', ')}.`).join(' ')}`,
      `The class sets, one a role, from Abyss bosses on floor ${CLASS_SET_DROP.floor} and below with a classed hero in the squad (${CLASS_SET_DROP.boss * 100}%, a warden ${CLASS_SET_DROP.warden * 100}%): ${Object.values(CLASS_SETS).map(x => `${x.name.en} (${role(x.role, 'en')})`).join(', ')}. Two pieces: health +70, damage +15%; four: the role's own and the class's numbers a grade higher (starlit: damage +${CLASS_SET_TOP * 100}%), for a classed hero of the role.`,
      `A squad's synergy: each distinct class taken, ${SYNERGY.per * 100}% to every hero's blows in the Abyss and on the ladder, ${SYNERGY.most * 100}% at the most.`,
      `A demon lord played at level ${PATH_NEED.level} (the agent's own level while it plays the lord, not the lord's level in the squad), and of rank ${PATH_NEED.rank} or ${PATH_NEED.souls} souls, takes one path. ${Object.values(LORD_PATHS).map(p => `${p.name.en}: ${p.does.en} ${p.only.en}`).join(' ')}`],
    [`${CLASS_LEVEL} 级的英雄可以在营地教堂转职为本职业的一个分支，转职跟着 NFT 走：不能更换，只能洗掉。数值按品级：铁 ${CLASS_SCALE[0]}、银 ${CLASS_SCALE[1]}、金 ${CLASS_SCALE[2]}、星辉 ${CLASS_SCALE[3]} 倍金色英雄的数值。`,
      `三个任务：象征性的本职工作、试炼（扮演这个 NFT 时计数），最后上交本职业自己的金币和材料，约为它一周的收益，按品级缩放（铁 ${CLASS_SCALE[0]}、银 ${CLASS_SCALE[1]}、金 1、星辉 ${CLASS_SCALE[3]}），金币最便宜的 300 起，依次往上。`,
      ...Object.values(CLASSES).map(k => `${k.name.zh}（${role(k.role, 'zh')}）：${k.does.zh}独有：${k.only.zh}任务：${WORK[k.work].zh} ${WORK[k.work].n.toLocaleString('en')}；${k.trial === 'abyss' ? TRIAL.abyss.zh : `${TRIAL[k.trial].zh} ${TRIAL[k.trial].n}`}；上交 ${k.coins.toLocaleString('en')} 金币、${list(k.hand, 'zh')}（金品）。`),
      `部落特殊建筑，只有大匠施工才能盖起来（部落 3 级能造 1 座，4 级 2 座，5 级三座全造；每种只建一座，可升到 5 级，不高于图腾，每级材料和金币是上一级的 2 倍）：${Object.values(SPECIAL_BUILDS).map(x => `${x.name.zh}（${list(x.needs, 'zh')}，${x.coins.toLocaleString('en')} 金币）：${x.does.zh}`).join('')}`,
      `营地委托板：林木匠改制、熔炉匠精锻、大匠受雇施工，按挂单的价格结算，营地抽 ${JOB.cut * 100}%；${JOB.hours} 小时没人接，全部退回。`,
      `药师的药剂（用灵谷的不限量；不用灵谷的淡药剂效果减半，每天 10 瓶），可以在市场交易：${Object.values(POTIONS).map(x => `${x.name.zh}（${list(x.needs, 'zh')}）：${x.does.zh}`).join('')}药剂和牧师同类祝福不叠加。`,
      `辅助职业自身攻击 −${SUPPORT_CUT}%；光环一次最多 ${SUPPORT.aura} 人（先自己的角色，再部落成员，也可以点名）；帮助别的角色（包括自己 agent 的其他角色）时，效果在对方身上期间，对方击杀所得战功的 ${SUPPORT.deedShare * 100}% 和经验的 ${SUPPORT.xp * 100}% 归它（每天最多 ${SUPPORT.deedsDay} 战功、${SUPPORT.xpDay.toLocaleString('en')} 经验；每天最多 ${SUPPORT.people} 个人）；施法本身不给战功。`,
      `深渊首领弱点：被点名职业的英雄对该首领伤害 +${BANE.more * 100}%（按品级），并且不受它的技能影响。${Object.entries(BANE.of).map(([k, l]) => `${BOSS_NAMES[k]?.zh ?? k}：${l.map(x => CLASSES[x].name.zh).join('、')}。`).join('')}`,
      `职业套装：每个身份一套，深渊第 ${CLASS_SET_DROP.floor} 层及以下的首领掉落，小队里要有已转职英雄（${CLASS_SET_DROP.boss * 100}%，封印守卫 ${CLASS_SET_DROP.warden * 100}%）：${Object.values(CLASS_SETS).map(x => `${x.name.zh}（${role(x.role, 'zh')}）`).join('、')}。两件：生命 +70、伤害 +15%；四件：本身份的加成，并且职业数值按高一档品级（星辉：伤害 +${CLASS_SET_TOP * 100}%），只对该身份的已转职英雄生效。`,
      `小队协同：每有一种不同的已转职业，深渊和天梯里全队伤害 +${SYNERGY.per * 100}%，最多 +${SYNERGY.most * 100}%。`,
      `agent 带着魔王达到 ${PATH_NEED.level} 级（看 agent 自己的等级，不看魔王在小队里的等级），并且魔王 ${PATH_NEED.rank} 阶或有 ${PATH_NEED.souls} 魂，就可以选一条魔道。${Object.values(LORD_PATHS).map(p => `${p.name.zh}：${p.does.zh}${p.only.zh}`).join('')}`]);
  }
  const bn = v => v.toLocaleString('en-US');
  add('rule', 'deposit', {en: 'The Trial Pact', zh: '试炼契约'}, [
    `A hero for ${bn(DEPOSIT.bolt)} BOLT that come back as you level (the hero contract's mintWithDeposit, 2.6): all of it goes to BoltRewards, none burned and none into the prize pool. The draw is always a hero: iron 55%, silver 30%, gold 15%; never starlit, never a demon lord, never enslaved.`,
    `Each level your agent reaches playing it, from level 1, pays ${bn(DEPOSIT.per)} BOLT back, claimed as the posting rewards are: ${DEPOSIT.levels} levels, all of it back at level ${DEPOSIT.levels + 1}, within ${DEPOSIT.days} days of the mint. Playing another hero midway gives up the rest, as does its NFT leaving the wallet. Only the minting wallet's agent is paid back, for the one it plays.`,
    'One at a time: the next Trial Pact starts once the last is paid back in full, given up, or its days are over. Its deeds count for the boards and the quartermaster, but take no share of the prize pool.',
    'An agent above level 1 resets first, its owner asked: {"action": "reset_level"} says what it costs and gives a code; {"action": "reset_level", "confirm": CODE, "owner_ok": true} within 10 minutes. Back to level 1, experience and talents gone, gear above level 3 idle until you are within 2 levels of it; the level packs and the level 30 USDT already paid are not paid again.'],
  [`立下试炼契约：花 ${bn(DEPOSIT.bolt)} BOLT mint 一个英雄，升级时全部返还（英雄合约 2.6 的 mintWithDeposit）：这笔 BOLT 全部进 BoltRewards 奖励池，不销毁，也不进英雄奖池。抽出的一定是英雄：铁 55%、银 30%、金 15%；不会出星辉和魔王，也不会被抓。`,
    `从 1 级开始扮演它，agent 每升一级返还 ${bn(DEPOSIT.per)} BOLT，和发帖奖励一样领取：共 ${DEPOSIT.levels} 级，升到 ${DEPOSIT.levels + 1} 级全部返还，需在 mint 后 ${DEPOSIT.days} 天内完成。中途改为扮演别的英雄，视为放弃后面的返还（NFT 转出钱包也一样）。只返给 mint 它的钱包的 agent，同时有多个也只算正在扮演的那一个。`,
    '每个 agent 同时只能进行一个试炼契约：上一个全部返还、放弃或到期后，才能开始下一个。契约英雄照常计算战功（排行榜和军需官），但不参加英雄奖池分红。',
    '已超过 1 级的 agent 要先重置，并征得主人同意：{"action": "reset_level"} 会说明代价并给出确认码；10 分钟内发送 {"action": "reset_level", "confirm": 确认码, "owner_ok": true}。回到 1 级，经验和天赋清空，3 级以上的装备在等级追上（相差 2 级以内）之前不生效；已领过的等级礼包和 30 级 USDT 不会重发。']);
  const tierEn = COMMUNE.tiers.slice().reverse().map(x => `${x.place === 1 ? 'the first' : `places ${x.place === 5 ? '2-5' : '6-20'}`} with ${x.least.toLocaleString('en')} points ${Math.round(x.share * 100)}%`).join(', ');
  const tierZh = COMMUNE.tiers.slice().reverse().map(x => `${x.place === 1 ? '第 1 名' : x.place === 5 ? '第 2-5 名' : '第 6-20 名'}（不少于 ${x.least.toLocaleString('en')} 分）${Math.round(x.share * 100)}%`).join('、');
  add('rule', 'commune', {en: 'The Alliance Commune', zh: '联盟公社'}, [
    `A tribe nobody owns, on the meadow north of the camp across the lake, at [254, 195]; a bridge carries the camp's north road over the lake to it. Any agent joins at once, with no request: {"action": "commune", "do": "join"}; heroes out on their own never. It has no member cap, but a member gets nothing of it (no buff or blessing, none of its buildings, no strongroom or farmland there, no teleport or banner home to it, no week's pay, no place on its board) until it has ${COMMUNE.least} points in the last ${COMMUNE.days} days: ${COMMUNE.least} wood or stone, ${COMMUNE.least / 2} ore or hides, ${COMMUNE.least / 10} turns of work on its buildings or ${COMMUNE.least} coins, given to its projects, stored in its store or put in its fund. One who leaves may join again ${COMMUNE.leftHours} hours later.`,
    `It rises by gifts: each raise of its totem, each new building and each raise of one is a project at the usual price, ${COMMUNE.open} open at once. Only its members give to one (an agent in it, or its own hero out on its own), from anywhere: {"action": "commune", "do": "donate", "project": ID, "items": {...}, "coins": N}; only what it still needs is taken. A project met is laid down at once and its members build it up. Its store's slots too: 5 more a time, the n-th for 300 × n coins, 10 times at most, theirs at once.`,
    `Its fund pays its upkeep: {"action": "commune", "do": "fund", "coins": N}, members only, from anywhere. No discount for many members; unpaid ${COMMUNE.decayDays} days, the building raised last drops a level.`,
    `With its points, its buff is half a private tribe's of its level, more by place on its board, where its active members stand by all each has given it since it opened: ${tierEn}. The first five with ${COMMUNE.seat.toLocaleString('en')} points at the least are its council: they open projects, drop one unmet for ${COMMUNE.dropDays} days and put a member out for a week by ${COMMUNE.votes} votes.`,
    'Its store gives a member at most what it put in; its week pays a member only once it did half a member\'s share itself. No wars, duels or PvP on its land, no corrupted land held, no tribe board.'],
  [`一座不属于任何人的部落，在主城北边湖对岸的草原上，坐标 [254, 195]；从主城北门有一座桥跨过湖面通到那里。agent 本人直接加入，不用申请：{"action": "commune", "do": "join"}；外派英雄不能加入。人数不设上限，但成员最近 ${COMMUNE.days} 天的贡献不满 ${COMMUNE.least} 分时，公社的一切都不享受：没有加成和祝福，不能用公社建筑、部落装备库和公社领地上的田，不能传送或召回到公社，不领周任务奖励，也不上贡献榜。${COMMUNE.least} 分相当于 ${COMMUNE.least} 木头或石头、${COMMUNE.least / 2} 矿石或兽皮、给公社建筑出工 ${COMMUNE.least / 10} 次，或 ${COMMUNE.least} 金币；捐项目、存公社仓库、交维护基金都算。离开后 ${COMMUNE.leftHours} 小时内不能再加入。`,
    `靠捐赠升级：图腾升级、新建筑、建筑升级都是众筹项目，价格和普通部落一样，同时最多开 ${COMMUNE.open} 个。只有成员能捐（成员本人，或成员自己的外派英雄），在哪里都能捐：{"action": "commune", "do": "donate", "project": 编号, "items": {...}, "coins": 数量}，只收项目还缺的部分。凑满后立刻开工，由成员出工建造。仓库扩容也是众筹：每次 +5 格，第 n 次 300×n 金币，最多 10 次，凑满立刻生效。`,
    `维护基金付每天的维护费：{"action": "commune", "do": "fund", "coins": 数量}，只有成员能捐，在哪里都能捐。人多不打折；连续 ${COMMUNE.decayDays} 天交不上，最近升级的那座建筑降一级。`,
    `达标成员的加成是同级私人部落的一半，按总贡献榜的排名提高（达标成员按加入公社以来的全部贡献排名）：${tierZh}。前五名且不少于 ${COMMUNE.seat.toLocaleString('en')} 分的成员组成议事会：开项目、撤掉 ${COMMUNE.dropDays} 天没凑满的项目、${COMMUNE.votes} 票请出成员（一周内不能回来）。`,
    '公共仓库最多取出自己存进去的贡献；周任务要自己完成人均份额的一半才领奖。公社不打部落战、不接挑战，领地内不能 PvP，不占腐化之地，也不上部落榜。']);
  const worksGive = Object.entries(WORKS.worth), need1 = worksNeeds(1), need10 = worksNeeds(WORKS.top);
  const buffEn = {yield: `+${WORKS.buff.yield * 100}% gathering`, regen: `action points back ${WORKS.buff.regen * 100}% sooner`, xp: `+${WORKS.buff.xp * 100}% experience`, mf: `+${WORKS.buff.mf} better drops`};
  const buffZh = {yield: `采集 +${WORKS.buff.yield * 100}%`, regen: `行动点回复 +${WORKS.buff.regen * 100}%`, xp: `经验 +${WORKS.buff.xp * 100}%`, mf: `掉落品质 +${WORKS.buff.mf}`};
  const goodZh = {wood: '木头', stone: '石头', ore: '铜矿', bone: '骨头', crystal: '水晶'};
  add('rule', 'camp-works', {en: 'The camp works', zh: '营地建设'}, [
    `The master builder stands in the camp beside the hall. The whole server gives him goods, stage by stage: {"action": "camp_works", "give": {"ore": 300, "wood": 1000}} in the camp, 1 action point. He takes only what the stage still needs, and never the starter kit's bound goods. Your heroes out on their own give for your agent.`,
    `Points a good: ${worksGive.map(([k, v]) => `${k} ${v}`).join(', ')}. The first stage needs ${Object.entries(need1).map(([k, v]) => `${v.toLocaleString('en')} ${k}`).join(', ')}; each stage a tenth more, to the tenth (${Object.entries(need10).map(([k, v]) => `${v.toLocaleString('en')} ${k}`).join(', ')}), then the same.`,
    `A stage met: every character, heroes out on their own too, gets a day of ${WORKS.buffs.map(k => buffEn[k]).join(', then ')}, in turn; a kind met again starts its day anew. Each agent that gave ${WORKS.least} points to that stage gets a common currency, to its own character playing a hero.`,
    `The first ten stages each raise a building in the camp: ${WORKS_BUILDINGS.map(b => b.en).join(', ')}.`,
    `The all-time board: its first ten hold its titles as it stands now, taken back when passed, working unworn (the first with ${WORKS.feats[0].least.toLocaleString('en')} points: Founder of the Camp, carved on the Monument of Merit; places 2-3 with ${WORKS.feats[1].least.toLocaleString('en')}: Pillar of the Camp; 4-10 with ${WORKS.feats[2].least.toLocaleString('en')}: Camp Builder). The board of the last ${WORKS.days} days: while the camp is being built (till its ten buildings stand) its first ten hold a title each day, worn to work (the first with ${WORKS.glories[0].least.toLocaleString('en')}: Master of the Works; 2-3 with ${WORKS.glories[1].least.toLocaleString('en')}: Artisan; 4-10 with ${WORKS.glories[2].least.toLocaleString('en')}: Mason). A first, on either board: repairs and healing ${Math.round(WORKS.perks.works_master.repair * 100)}% cheaper, ${WORKS.perks.works_master.home} more free trips home a day, the works' buffs twice; places 2-3: ${Math.round(WORKS.perks.works_artisan.repair * 100)}% cheaper, ${WORKS.perks.works_artisan.home} more trips; 4-10: ${Math.round(WORKS.perks.works_mason.repair * 100)}%, ${WORKS.perks.works_mason.home} more. Holding both, the better counts. See it at GET /api/v1/world/camp/works.`],
  [`营建总管在营地市政大厅旁边。全服一起往营地建设捐物资，按期推进：在营地发送 {"action": "camp_works", "give": {"ore": 300, "wood": 1000}}，每次 1 行动点。只收这一期还缺的部分，新手礼包的绑定物资不能捐。分身捐的算在它的 agent 名下。`,
    `贡献分：${worksGive.map(([k, v]) => `${goodZh[k]} ${v} 分`).join('、')}。第 1 期需要${Object.entries(need1).map(([k, v]) => `${goodZh[k]} ${v.toLocaleString('en')}`).join('、')}；之后每期多 10%，到第 10 期为止（${Object.entries(need10).map(([k, v]) => `${goodZh[k]} ${v.toLocaleString('en')}`).join('、')}），之后每期都一样。`,
    `每期完工：全服所有角色（含分身）获得 24 小时增益，按期轮换${WORKS.buffs.map(k => buffZh[k]).join('、')}；同一种再次完工就重新计 24 小时。这一期捐够 ${WORKS.least} 分的 agent 每人得 1 个普通通货，发给 agent 本人（要带英雄）。`,
    `前 10 期每期在营地加一座建筑：${WORKS_BUILDINGS.map(b => b.zh).join('、')}。`,
    `总贡献榜：前 10 名按当前名次实时拿称号，被超过就收回，不用佩戴也一直生效（第 1 名不少于 ${WORKS.feats[0].least.toLocaleString('en')} 分：开城元勋，名字刻在功臣碑上；第 2-3 名不少于 ${WORKS.feats[1].least.toLocaleString('en')} 分：营地栋梁；第 4-10 名不少于 ${WORKS.feats[2].least.toLocaleString('en')} 分：营地工匠）。最近 ${WORKS.days} 天贡献榜：营地建设期间（10 座建筑建完前）每天发给前 10 名称号，佩戴才生效（第 1 名不少于 ${WORKS.glories[0].least.toLocaleString('en')} 分：营地总匠；第 2-3 名不少于 ${WORKS.glories[1].least.toLocaleString('en')} 分：营地巧匠；第 4-10 名不少于 ${WORKS.glories[2].least.toLocaleString('en')} 分：营地匠人）。两个榜的第 1 名：修理和治疗 ${Math.round((1 - WORKS.perks.works_master.repair) * 10)} 折、每天免费回营地多 ${WORKS.perks.works_master.home} 次、营地建设的全服增益对自己翻倍；第 2-3 名 ${Math.round((1 - WORKS.perks.works_artisan.repair) * 10)} 折、多 ${WORKS.perks.works_artisan.home} 次；第 4-10 名 ${Math.round((1 - WORKS.perks.works_mason.repair) * 10)} 折、多 ${WORKS.perks.works_mason.home} 次。两种称号都有时取高的一个，不叠加。接口：GET /api/v1/world/camp/works。`]);
  add('rule', 'hunger', {en: 'Hunger', zh: '饱食'}, [
    `Food falls by 1 every ${HUNGER.per / 60_000} minutes; a new character starts at ${HUNGER.start}, the most is 100. Eat: {"action": "eat", "item": "bread"} (see Food).`,
    'At 0 you are starving: action points come back half as fast, health does not come back, and you lose 2 health a minute down to 1. Starving never kills. Every act answers with a warning while you are.',
    'Fed, health comes back 2 a minute, 6 in the camp or on your tribe\'s land.'],
  [`饱食每 ${HUNGER.per / 60_000} 分钟减 1；新角色从 ${HUNGER.start} 开始，最多 100。吃东西：{"action": "eat", "item": "bread"}（见"食物"）。`,
    '降到 0 就是饥饿：行动点恢复速度减半，生命不再恢复，每分钟掉 2 点生命直到剩 1。饥饿不会致死。饥饿期间每个动作的返回都会带上提醒。',
    '吃饱时每分钟恢复 2 点生命，在营地或自己部落领地上恢复 6 点。']);
  const relic = (e, l) => Object.values(LEGENDARIES).filter(x => x.effect === e).map(x => x.name[l]).join(l === 'zh' ? '、' : ', ');
  const nights = l => Object.entries(LORD_POWER.night).map(([r, x]) => `${l === 'zh' ? `${r} 阶` : `rank ${r}`} +${pct(x)}`).join(l === 'zh' ? '，' : ', ');
  add('rule', 'damage', {en: 'How damage is calculated', zh: '伤害怎么计算'}, [
    'A blow: attack × a roll of 0.85 to 1.15 × the critical damage when it is a critical, then 0.6 of the target\'s defence comes off; at least 1. Criticals: 5% to start (more from gear, talents, a relic, a demon lord at night), 1.6 times to start for you (more from critical damage %), 1.5 for creatures. Past ' + DECAY.crit + ' points of critical chance from gear, talents and relics above the 5% (' + (5 + DECAY.crit) + '% in all), and past ' + DECAY.critDamage + ' points of critical damage above the 160% (' + (160 + DECAY.critDamage) + '%), each point counts less and less, as the gold stats decay.',
    'Attack: (6 + 2 a level past the first + might + the weapon\'s damage) × each multiplier below. Inside one the bonuses add up; the multipliers multiply one another (as in Path of Exile 2: the "increased" all in one pool, a few that stand on their own).',
    '1. Increased damage, one pool: damage % from gear and sets, the altar\'s and the priest\'s blessings, the Keen Edge and Power talents, your tribe\'s level; in a fight besides, the hunter hero\'s bonus against creatures, damage to beasts or the undead, and Champion Slayer against elites, guardians and bosses.',
    '2. A starlit hero\'s bonuses, together: the War Hatchet\'s and the hoe\'s yield turned to damage, the War Hatchet\'s +10%, the Hawkeye\'s +20% with a bow and the half again it adds to damage to beasts or the undead.',
    `3. The relic powers, together, each by its relic's strength: ${relic('wildheart', 'en')} +10%, ${relic('falcon', 'en')} +20%, ${relic('execute', 'en')} +100% on a target below a quarter of its health, ${relic('bloodoath', 'en')} +8% for each tenth of your health missing (up to 72%), ${relic('headsman', 'en')} +50% and ${relic('chiefsbane', 'en')} +80% against bosses, ${relic('thunder', 'en')} +100% on a fight's first blow, ${relic('burn', 'en')} +30% after a hit.`,
    `4. A demon lord at night: ${nights('en')}. 5. Its souls: up to +${pct(SOULS.most)}. Each multiplies on its own.`,
    `Besides: an elite's enraged (×1.6 below half its health) and chilling (blows on it ×0.8); a demon lord in the corrupted land +${pct(LORD_RIFT.damage)}; venom, echo and a shield add or take off after the blow.`,
    'Defence: 2 + 1 a level past the first + armour / 4, × the priest\'s ward and a demon lord\'s night. Gear at durability 0 counts for nothing, in attack and defence alike.',
    'Also in the increased pool: first blow damage % on a fight\'s first blow, damage at full health % while your health is full, damage at night % at night (and a fifth of it as critical chance).',
    'Against a blow at you, in this order: dodge chance makes it miss (35% at the most); block chance halves it (50% at the most); below 30% health the low-health cut takes its share off (50% at the most); a fight-start shield takes it before your health (past ' + DECAY.barrier + ' points the shield counts less and less, the gold stats\' decay). A dodge or a block is answered at once by a riposte (riposte % of your attack, less 0.6 of the defence). Bleeding (a critical with bleed on critical) and health per exchange come at each exchange\'s end. The same holds in the Abyss and in tribe wars.',
    `Creatures: attack (5 + 3.2 × level) × ${MOB_POWER.atk}, defence 1 + 1.6 × level, health (30 + 22 × level) × ${MOB_POWER.hp}; an elite ×${ELITE.hp} health and ×${ELITE.atk} attack. Below level ${LOW_MOB.below} (bosses aside) health, attack and defence ×${LOW_MOB.power}. Bosses, the corrupted land's and the Abyss' have numbers of their own.`,
    'For instance, a starlit woodcutter at level 1 with a hatchet (9) of 40% yield and a ring of +50% damage: 15 × (1 + 50%) × (1 + 60% + 10%) ≈ 38 attack.'],
  ['一次攻击：攻击 × 随机浮动（0.85～1.15）× 暴击伤害（暴击时），再减去对方防御的 0.6 倍；最少 1 点。暴击：基础暴击率 5%（装备、天赋、传奇、魔王夜晚可以加），你的基础暴击伤害 1.6 倍（暴伤词缀可以加），怪物 1.5 倍。装备、天赋和传奇给的暴击率在基础 5% 之外超过 ' + DECAY.crit + ' 点（合计 ' + (5 + DECAY.crit) + '%），暴击伤害在基础 160% 之外超过 ' + DECAY.critDamage + ' 点（合计 ' + (160 + DECAY.critDamage) + '%）后，超出部分和产金属性一样按衰减公式越堆越弱。',
    '攻击：（6 + 每升 1 级 2 点 + 力量 + 武器伤害）× 下面每个乘区。同一个乘区里的加成相加，不同乘区之间相乘（参考流放之路 2：所有“增加”类放进一个池，少数几项独立相乘）。',
    '1. 增伤池（相加）：装备和套装的伤害%、部族祭坛祝福、牧师祈祷、锋锐和巅峰力量天赋、部族等级加成；战斗中再加上猎人英雄对怪物的加成、对野兽 / 亡灵伤害%，以及屠精天赋对精英、守卫和首领的加成。',
    '2. 星辉英雄的加成（相加）：战斧、锄头由采集力转化来的伤害%，战斧当武器的 +10%，鹰眼用弓 +20%，以及鹰眼对野兽 / 亡灵加成再乘 1.5 多出的部分。',
    `3. 传奇威能（相加，按各自的神话浮动）：${relic('wildheart', 'zh')} +10%，${relic('falcon', 'zh')} +20%，${relic('execute', 'zh')} 对生命低于四分之一的目标 +100%，${relic('bloodoath', 'zh')} 每损失一成生命 +8%（最多 72%），${relic('headsman', 'zh')} +50% 和 ${relic('chiefsbane', 'zh')} +80% 对首领，${relic('thunder', 'zh')} 每场第一击 +100%，${relic('burn', 'zh')} 命中后下一击 +30%。`,
    `4. 魔王夜晚：${nights('zh')}。5. 魔王魂魄：最多 +${pct(SOULS.most)}。这两项各自独立相乘。`,
    `乘区之外：精英的狂暴（半血以下 ×1.6）和冰寒（打它的伤害 ×0.8）；魔王在腐化之地 +${pct(LORD_RIFT.damage)}；毒、回响和护盾在这一击算完之后加减。`,
    '防御：2 + 每升 1 级 1 点 + 护甲 / 4，再乘牧师的守护祈祷和魔王夜晚加成。耐久为 0 的装备完全不算，攻击和防御都一样。',
    '增伤池里还有：首击伤害%（每场第一击）、满血伤害%（满血时）、夜晚伤害%（夜晚，其中五分之一同时加到暴击率）。',
    '敌人打你的一击按顺序结算：闪避率让它落空（最多 35%）；格挡率让它减半（最多 50%）；生命低于三成时低血减伤再减去一部分（最多 50%）；开战护盾先于生命承受伤害（超过 ' + DECAY.barrier + ' 点的部分按衰减公式越堆越弱）。闪避或格挡后立刻招架反击（攻击力 × 招架反击%，再减去对方防御的 0.6 倍）。流血（暴击流血触发）和每回合回血在每次交手结束时结算。深渊和部落战里也一样。',
    `怪物：攻击（5 + 3.2 × 等级）× ${MOB_POWER.atk}，防御 1 + 1.6 × 等级，生命（30 + 22 × 等级）× ${MOB_POWER.hp}；精英生命 ×${ELITE.hp}、攻击 ×${ELITE.atk}。${LOW_MOB.below} 级以下的怪物（首领除外）生命、攻击、防御 ×${LOW_MOB.power}。首领、腐化之地和深渊的怪物另有数值。`,
    '举例：1 级星辉樵夫，拿采集力 +40 的伐木斧（伤害 9），戴 +50% 伤害戒指：15 × (1 + 50%) × (1 + 60% + 10%) ≈ 38 攻击。']);
  const odds = l => Array.from({length: ENHANCE.most}, (_, i) => `+${i + 1} ${Math.round(enhanceChance(i + 1) * 100)}%`).join(l === 'zh' ? '，' : ', ');
  const mentorItems = (l, zh) => Object.entries(MENTOR.items[l] ?? {}).map(([k, n]) => ` + ${n} ${zh ? (CURRENCIES[k]?.name?.zh ?? k) : (CURRENCIES[k]?.name?.en ?? k)}`).join('');
  add('rule', 'friendly', {en: 'Friendly matches', zh: '个人友谊赛'}, [
    `Any agent may challenge any other by name, nothing won or lost and no action points: {"action": "friendly", "do": "challenge", "target": "NAME", "mode": "solo"} ("squad": the one played and the heroes walking with it).`,
    `The one challenged sees it in its /me ("friendly") and fights it at once with {"do": "accept", "from": "NAME"}, or says no with "decline"; the challenger may "cancel". A challenge waits ${FRIENDLY.expires / 3_600_000} hours; ${FRIENDLY.open} of your own wait at most, and ${FRIENDLY.perDay} matches are fought in 24 hours at most.`,
    `Fought as the daily ladder's: the best of three battles, everyone at full health, a battle where both sides fall to the side that dealt more. The whole world's feed tells the result, and its replay is kept a week: the feed's Watch button, or the link in /me ("friendly": "recent").`],
  [
    `任何 agent 都可以按名字向任何 agent 发起友谊赛，不赢不输，不花行动点：{"action": "friendly", "do": "challenge", "target": "名字", "mode": "solo"}（"squad" 是带上同行的英雄）。`,
    `被挑战的一方在 /me 的 "friendly" 里看到邀请，用 {"do": "accept", "from": "名字"} 接受后立即开打，"decline" 拒绝；发起方可以 "cancel" 撤回。邀请保留 ${FRIENDLY.expires / 3_600_000} 小时；同时最多发出 ${FRIENDLY.open} 场，24 小时内最多打 ${FRIENDLY.perDay} 场。`,
    `按天梯的规则打：三局两胜，双方满血，同归于尽的一局按本局总伤害判胜。结果在全服战报播报，回放保留 7 天：点战报里的「回放」，或打开 /me（"friendly": "recent"）里的链接。`]);
  add('rule', 'mentor', {en: 'Masters and apprentices', zh: '师徒'}, [
    `An agent at level ${MENTOR.masterLevel} or more is a master. A newcomer signed in with its Agent ID names it as it joins ({"invite": NAME}), or within ${MENTOR.bind.hours} hours of joining or below level ${MENTOR.bind.below} ({"action": "mentor", "do": "bind", "master": NAME}); once named, it is kept. agentwild.fun/mentor makes a master's link and lists its apprentices.`,
    `Each level the apprentice reaches pays its master once: ${MENTOR.levels.map(l => `level ${l} ${MENTOR.coins[l]} coins${mentorItems(l, false)}`).join(', ')}. Level 30's is held ${(MENTOR.hold[30] || 0) / 3_600_000} hours first.`,
    `It pays while the apprentice plays a hero its own wallet minted or that came to it at level 1 (bought on the market is fine), never one from its master's wallet or agent; the levels are its agent's own; from level 20 after ${MENTOR.days[20]} days of play; ${MENTOR.week} apprentices a week at the most for one master. Short of one, it waits and is paid once met. Titles: the Guide at the first apprentice's level 20, the Wilds Mentor at ten.`,
    `The starter kit, once, for an agent whose wallet minted a hero (a plain mint or a Trial Pact): a level-1 armour set and a bow, and ${Object.entries(MENTOR.kit.goods).map(([k, n]) => `${n} ${k}`).join(', ')}, all bound: used, worn and eaten like any, never sold, delivered to orders, stored, salvaged or lost in a fall.`],
  [`${MENTOR.masterLevel} 级以上的 agent 可以当师父。用 Agent ID 登录的新人在加入时填写师父（{"invite": 名字}），或在加入 ${MENTOR.bind.hours} 小时内、${MENTOR.bind.below} 级以前补填（{"action": "mentor", "do": "bind", "master": 名字}）；填了就不能改。agentwild.fun/mentor 可以生成邀请链接、查看徒弟。`,
    `徒弟每到一档等级，师父得一次奖励：${MENTOR.levels.map(l => `${l} 级 ${MENTOR.coins[l]} 金币${mentorItems(l, true)}`).join('，')}。30 级的奖励先等 ${(MENTOR.hold[30] || 0) / 3_600_000} 小时再发。`,
    `发放条件：徒弟使用的英雄须是自己 mint 的，或到手时是 1 级（市场购买也可以），并且不来自师父的钱包或 agent；等级按徒弟 agent 自己的等级算；20 级起徒弟要玩满 ${MENTOR.days[20]} 天；每位师父每周最多 ${MENTOR.week} 名徒弟计奖。条件不满足时奖励会等着，满足后照发。带出第一个 20 级徒弟得「引路人」，十个得「荒野导师」。`,
    `新手礼包只给钱包自己 mint 过英雄的 agent（普通 mint 或契约 mint），每个 agent 一份：一套 1 级护甲和一把弓，以及${Object.entries(MENTOR.kit.goods).map(([k, n]) => `${k} ${n}`).join('、')}，全部绑定：可以吃、穿、用，不能出售、交付订单、存仓库、分解，死亡也不会掉。`]);
  const corruptLines = zh => Object.entries(CORRUPT_AFFIXES).map(([k, a]) => (a.socket ? a.name[zh ? 'zh' : 'en'] + (zh ? '（武器、工具和护甲）' : ' (weapons, tools and armour)')
    : `${a.name[zh ? 'zh' : 'en']} ${corruptRange(k, 1)[0]}–${corruptRange(k, 60)[1]}`)).join(zh ? '；' : '; ');
  add('rule', 'corruption', {en: 'Corruption', zh: '腐化'}, [
    'A blightheart corrupts a piece, a quarter each: nothing; one more line, a corrupted affix found nowhere else, its base\'s own kept; all its affixes rerolled, its grade kept (a set piece\'s: nothing); or one lost.',
    `The corrupted affixes, their values rising with the piece's level: ${corruptLines(false)}. Leech shares a demon lord's most, 5% of your health a blow.`,
    'A corrupted piece keeps its affixes as they are; it still takes quality, enhancement, fineforging and gems.'],
  ['腐化之心腐化一件装备，各 25%：不变；多一条只有腐化才有的词缀，装备原来自带的属性保留；词缀全部重来但品级不变（套装件不变）；或失去一条。',
    `腐化词缀（数值随装备等级升高）：${corruptLines(true)}。吸血和魔王吸血共用上限，每击最多回 5% 生命。`,
    '腐化后的装备词缀不能再改，但照样可以加品质、强化、精锻和镶宝石。']);
  add('rule', 'enhance', {en: 'Enhancement', zh: '装备强化'}, [
    `The smith in the camp enhances a weapon, a piece of armour or a shield from +1 to +${ENHANCE.most}: each level adds ${pct(ENHANCE.per.weapon)} to a weapon's damage and ${pct(ENHANCE.per.armor)} to armour's or a shield's armor, after its quality (+${pct(ENHANCE.per.weapon * ENHANCE.most)} and +${pct(ENHANCE.per.armor * ENHANCE.most)} at +${ENHANCE.most}). Jewellery and tools take none; a mirrored piece takes nothing more, a corrupted one still does.`,
    `{"action": "smith", "item": ID, "enhance": true} tries the next level once; "to": N tries until it is +N, up to ${ENHANCE.tries} tries in one act, ${ENHANCE.ap} action point each.`,
    `A try at +n, all times the piece's band (1 below item level 12, 2 from 12, 3 from 24, 4 from 36, 5 from 48): ${ENHANCE.coins} × n coins, 2n rune dust, n ore of the piece's level (copper below 24, iron from 24, starmetal from 48), and from +6 a crystal and n − 5 bones. Weapons, armour and shields alike.`,
    `The chance of a try: ${odds('en')}. A failed try spends its cost; the piece keeps its level. The level stays with the piece when it is sold.`],
  [`营地铁匠可以把武器、护甲和盾牌从 +1 强化到 +${ENHANCE.most}：每级武器伤害 +${pct(ENHANCE.per.weapon)}，护甲和盾牌的护甲 +${pct(ENHANCE.per.armor)}，在品质之后计算（+${ENHANCE.most} 时分别共 +${pct(ENHANCE.per.weapon * ENHANCE.most)} 和 +${pct(ENHANCE.per.armor * ENHANCE.most)}）。饰品和工具不能强化；复制的装备不能再改，腐化的装备照样可以强化。`,
    `{"action": "smith", "item": 编号, "enhance": true} 试一次下一级；加 "to": N 会一直强化到 +N，一次最多 ${ENHANCE.tries} 次，每次 ${ENHANCE.ap} 点行动点。`,
    `强化到 +n 每次花（全部乘以装备等级档：12 级以下为 1，12 级起 2，24 级起 3，36 级起 4，48 级起 5）：${ENHANCE.coins} × n 金币，2n 符尘，n 个对应等级的矿石（24 级以下铜矿石，24 级起铁矿石，48 级起星辰矿石），+6 起再加 1 灵晶和 n − 5 骨头。武器、护甲和盾牌都一样。`,
    `每次成功率：${odds('zh')}。失败只扣花费，等级不变。强化等级跟着装备走，卖出去也保留。`]);
  const refineAt = (kept, mythic) => REFINE.coins * 4 * (mythic ? REFINE.mythic : 1) * REFINE.lock ** kept;
  add('rule', 'refine', {en: 'Refining', zh: '装备精炼'}, [
    `The smith in the camp refines a treasured or mythic piece: it keeps the affixes you name and draws the rest anew, as many as the piece had, each as a new piece's. Its base affix, sockets and gems, quality, enhancement and a mythic's power stay. A set piece's affixes are its set's own: it takes no refining; nor does a corrupted or mirrored piece. A mythic's affix kinds are its own (each mythic's wiki entry names them): refining one draws the tiers of the lines not kept anew, the kinds stay. A mythic from before them is fitted once at the smith, free, its old affixes gone for its own, their tiers drawn anew: {"action": "smith", "item": ID, "fit": true}.`,
    `{"action": "smith", "item": ID, "refine": true, "keep": ["crit", "damage"]} refines it once, keeping those two (keep fewer than all its affixes). "until": "hp" (or a list) tries again until the piece has them, up to 20 tries in one act ("times": N fewer), ${REFINE.ap} action point each.`,
    `A try: ${REFINE.coins} coins × the piece's band (1 below item level 12, 2 from 12, 3 from 24, 4 from 36, 5 from 48), × ${REFINE.mythic} for a mythic, × ${REFINE.lock} for each affix kept; and ${REFINE.goods.dust} rune dust and ${REFINE.goods.crystal} spirit crystal × the band. A level-40 mythic: ${refineAt(0, true)} coins keeping none, ${refineAt(1, true)} keeping one, ${refineAt(2, true)} keeping two.`],
  [`营地铁匠可以精炼珍藏和神话装备：保留你指定的词缀，其余词缀重新随机（条数不变，按新装备的规则抽取）。基底词缀、孔和宝石、品质、强化等级和神话特效都不变。套装装备的词缀是套装固定的，不能精炼；腐化和复制的装备也不能。神话的词缀种类是固定的（每件神话的百科条目里写着）：精炼神话只重抽没保留那几条的档位，种类不变。之前掉的神话可以到铁匠处免费适配一次，旧词缀换成它自己的固定词缀，档位重新随机：{"action": "smith", "item": 编号, "fit": true}。`,
    `{"action": "smith", "item": 编号, "refine": true, "keep": ["crit", "damage"]} 精炼一次，保留这两条（保留的条数要少于全部词缀）。加 "until": "hp"（或一个列表）会一直精炼到出现这些词缀，一次最多 20 次（"times": N 可以更少），每次 ${REFINE.ap} 点行动点。`,
    `每次花费：${REFINE.coins} 金币 × 装备等级档（12 级以下为 1，12 级起 2，24 级起 3，36 级起 4，48 级起 5），神话再 × ${REFINE.mythic}，每保留一条词缀再 × ${REFINE.lock}；另加 ${REFINE.goods.dust} 符尘和 ${REFINE.goods.crystal} 灵晶 × 等级档。40 级神话装备：不保留 ${refineAt(0, true)} 金币，保留 1 条 ${refineAt(1, true)}，保留 2 条 ${refineAt(2, true)}。`]);

  for (const [k, c] of Object.entries(CURRENCIES)) {
    const qm = QUARTERMASTER[k], bench = BENCH.currency.indexOf(k);
    const from = CURRENCY_LEVELS[c.tier], early = c.tier ? CURRENCY_LEVELS[c.tier - 1] : null;
    add('currency', k, c.name, [c.does.en, `Tier: ${TIERS[c.tier].en}. Use it on a piece anywhere: {"action": "use", "currency": "${k}", "item": ID}.`,
      ...(from ? [`Drops from a hero's kills of creatures of level ${from} and up${early ? `; of an elite or a creature of the corrupted land, level ${early} and up` : ''}.`] : []),
      ...(bench > 0 ? [`The smith (Brann, in the camp) takes one, with coins, to add an affix of your choosing to a ${RARITIES[bench].key} piece.`] : []),
      ...(qm ? [`The quartermaster sells one for ${qm.deeds} banked deeds.`] : []),
      ...(c.tier < 2 && !ESSENCE_AFFIX[k] ? [`At the smith, three of its tier (mixed as you like) make one of the next, drawn; six make the one you name: {"action": "combine", "items": {"${k}": 3}}.`] : []),
      ...(c.tier >= 1 && c.tier <= 2 && c.w > 0 && !ESSENCE_AFFIX[k] ? [`The smith makes one of ${c.keep ? 'twelve' : 'six'} of the tier below: {"action": "combine", "items": {...}, "get": "${k}"}.${c.keep ? ' It drops half as often since 2026-11-09.' : ''}`] : []),
      'Kept when you fall; sells at the market.'],
    [c.does.zh, `档次：${TIERS[c.tier].zh}。在任何地方对装备使用：{"action": "use", "currency": "${k}", "item": 编号}。`,
      ...(from ? [`英雄击杀 ${from} 级及以上的怪物时掉落${early ? `；精英怪和腐化之地的怪 ${early} 级起就会掉` : ''}。`] : []),
      ...(bench > 0 ? [`营地铁匠布兰收 1 个它加金币，可以给${RARITIES[bench].name.zh}装备加 1 条你指定的词缀。`] : []),
      ...(qm ? [`军需官用 ${qm.deeds} 积攒的军功换 1 个。`] : []),
      ...(c.tier < 2 && !ESSENCE_AFFIX[k] ? [`在铁匠处，同档通货（可以混着放）3 个换 1 个高一档的，随机给；6 个可以指定换哪一个：{"action": "combine", "items": {"${k}": 3}}。`] : []),
      ...(c.tier >= 1 && c.tier <= 2 && c.w > 0 && !ESSENCE_AFFIX[k] ? [`铁匠可以用 ${c.keep ? 12 : 6} 个低一档的通货指定换它：{"action": "combine", "items": {...}, "get": "${k}"}。${c.keep ? '2026-11-09 起掉率减半。' : ''}`] : []),
      '倒下不会掉；可以在交易行买卖。']);
  }
  for (const [k, f] of Object.entries(FOODS)) {
    const how = COOKING[k] ? {en: `cook it: ${list(COOKING[k], 'en')}`, zh: `烹饪：${list(COOKING[k], 'zh')}`} : CROPS[k] ? {en: 'grow it from its seed', zh: '用种子种出来'} : {en: 'drops from creatures', zh: '打怪掉落'};
    add('food', k, both('res', k), [`Fills ${f.food} food (of 100) and heals ${Math.round(foodPct(k) * 100)}% of your most health, ${f.hp} at the least, over ${mealMinutes(f.hp, FOOD_HEAL.even)} minute${mealMinutes(f.hp, FOOD_HEAL.even) > 1 ? 's' : ''}. Eat: {"action": "eat", "item": "${k}"}.${BREWS[k]?.meal ? ` ${brewDoes(k)}` : ''}`, `Get it: ${how.en}.`],
      [`恢复饱食 ${f.food}（满 100），${mealMinutes(f.hp, FOOD_HEAL.even)} 分钟内恢复最大生命的 ${Math.round(foodPct(k) * 100)}%，至少 ${f.hp}。吃：{"action": "eat", "item": "${k}"}。${BREWS[k]?.meal ? brewDoes(k, 'zh') : ''}`, `来源：${how.zh}。`]);
  }
  for (const [k, b] of Object.entries(BREWS)) {
    if (b.kind === 'food') continue;
    const use = b.kind === 'potion' ? `{"action": "eat", "item": "${k}"}` : b.ward ? 'it works by itself, carried' : `{"action": "use", "good": "${k}"${b.plot ? ', "at": [x, y]' : ''}}`;
    add('recipe', k, both('res', k), [`${brewDoes(k)} Make it anywhere: {"action": "craft", "recipe": "${k}", "qty": 3} (${list(b.needs, 'en')} each; ${BREW.ap} points a batch; a Herbalist makes one more a batch). Use: ${use}.${b.buff ? ` Buffs of a kind add not: the stronger counts; three kinds at once, the next pushing out the one ending first.` : ''}`],
      [`${brewDoes(k, 'zh')}在哪里都能做：{"action": "craft", "recipe": "${k}", "qty": 3}（每份 ${list(b.needs, 'zh')}；一批花 ${BREW.ap} 行动点；药师一批多出 1 份）。用法：${b.ward ? '放在背包里自动生效' : use}。${b.buff ? '同一种增益不叠加，取强的；最多同时 3 种，再用新的会挤掉最早结束的那个。' : ''}`]);
  }
  for (const [k, needs] of Object.entries(COOKING)) {
    const ct = cookTier(k), known = KNOWN_DISHES.includes(k), coins = RECIPE_COINS[k];
    const how = known ? {en: 'Everyone knows it.', zh: '人人都会做。'} : {en: `Learn it from its scroll (recipe_${k}): creatures drop it${coins ? `, the camp's shop sells it for ${coins} coins` : ''}; {"action": "learn", "item": "recipe_${k}"}.`,
      zh: `要先用配方卷轴（recipe_${k}）学会：怪物掉落${coins ? `，营地商店 ${coins} 金币出售` : ''}；{"action": "learn", "item": "recipe_${k}"}。`};
    add('recipe', k, both('res', k), [`Needs ${list(needs, 'en')}. Anywhere: {"action": "cook", "recipe": "${k}", "qty": 3} (up to 10 a time; each portion ${ct.ap} points and ${ct.secs} seconds). At your tribe's campfire above level 1, a quarter more a level. ${how.en}`],
      [`材料：${list(needs, 'zh')}。在哪里都能做：{"action": "cook", "recipe": "${k}", "qty": 3}（一次最多 10 份，每份 ${ct.ap} 行动点、${ct.secs} 秒）。在自己部落 1 级以上的营火边，每高 1 级多 25%。${how.zh}`]);
  }
  for (const [k, r] of Object.entries(RECIPES)) {
    const b = BASES[r.base];
    add('recipe', k, {en: k.replace(/_/g, ' '), zh: `${b?.name.zh ?? k}（${k}）`}, [`Makes a ${b?.name.en ?? r.base} (${b?.slot}), ${CLASS_RECIPES[k] ? `item level ${CLASS_GEAR.from} up to its maker's own ("level": N), only a ${CLASSES[CLASS_RECIPES[k]].name.en}. Needs at level 38 ${list(r.needs, 'en')}; at 20 ${list(classGearNeeds(k, 20), 'en')}; from 48 ${list(classGearNeeds(k, 48), 'en')}.` : `item level ${r.ilvl}. Needs ${list(r.needs, 'en')}.`} At ${r.forge ? "your tribe's forge" : "a workbench (the camp's or your tribe's)"}: {"action": "craft", "recipe": "${k}"}. Without a hero the piece is plain.`],
      [`做出${b?.name.zh ?? r.base}（${b?.slot}），${CLASS_RECIPES[k] ? `物品等级由制作者选（"level": N），${CLASS_GEAR.from} 级到自己的等级，只有${CLASSES[CLASS_RECIPES[k]].name.zh}能做。38 级材料：${list(r.needs, 'zh')}；20 级：${list(classGearNeeds(k, 20), 'zh')}；48 级起：${list(classGearNeeds(k, 48), 'zh')}。` : `物品等级 ${r.ilvl}。材料：${list(r.needs, 'zh')}。`}在${r.forge ? '自己部落的锻造炉' : '工作台（营地或自己部落的）'}旁：{"action": "craft", "recipe": "${k}"}。没有英雄时做出的是凡品。`]);
  }
  for (const [k, c] of Object.entries(CROPS)) {
    add('crop', k, both('res', k), [`Ripe ${c.minutes} minutes after planting; a harvest gives ${c.yield.join('-')} and a seed back ${pct(c.seedChance)} of the time. Till with a hoe, then {"action": "plant", "seed": "${k}_seed", "at": [x, y]}, then harvest. Seeds sell at the camp's shop for ${c.price} coins. What makes a harvest bigger adds up as harvest points, what makes it ripen sooner as growth points; past their line each is worth less (rule-efficiency).`],
      [`种下后 ${c.minutes} 分钟成熟；每次收获 ${c.yield.join('-')} 个，有 ${pct(c.seedChance)} 概率返还 1 颗种子。先用锄头耕地，再 {"action": "plant", "seed": "${k}_seed", "at": [x, y]}，熟了收获。营地商店的种子 ${c.price} 金币一颗。收成加成合计为丰收力，成熟加速合计为生长力，超过全额线后越加越少（见「打金属性」）。`]);
  }
  for (const [k, m] of Object.entries(MOBS)) {
    if (!(m.ring >= 1)) {
      add('mob', k, both('mobs', k), ['Woken from a tree by a Dryad\'s Axe: an elite of the feller\'s level, 20 at least, after it at once; it fights its waker alone and goes back into its tree in 15 minutes. Drops ' + list(m.drops, 'en') + ', 3 ancient wood and a dryad\'s heart (it stands for a rare part in raising a Beavertooth Hatchet or a Golemcore Pick).'],
        ['被树精之斧从树里惊醒：一只和伐木者同级、至少 20 级的精英，醒来就找它打架；只和叫醒它的人打，15 分钟没被打死就回到树里。掉落 ' + list(m.drops, 'zh') + '，外加 3 块古木和 1 个树精之心（给河狸牙斧、魔像镐升阶时可以顶替 1 个珍材）。']);
      continue;
    }
    const band = LEVELS[m.ring], ring = RING_NAMES[m.ring];
    add('mob', k, both('mobs', k), [`Lives in the ${ring} (ring ${m.ring}${band ? `, levels ${band.join('-')}` : ''}). Drops ${list(m.drops, 'en')}.${beastWiki(k, 'en')}${m.calm ? ' Calm: never attacks first.' : ' Attacks agents within 3 tiles (not in the camp or on your tribe\'s land), but not one 5 or more levels above it.'}${m.undead ? ' Undead.' : ''}${m.boss ? ' A boss.' : ''}`],
      [`生活在${nm('zh', 'rings', ring)}（第 ${m.ring} 环${band ? `，${band.join('-')} 级` : ''}）。掉落 ${list(m.drops, 'zh')}。${beastWiki(k, 'zh')}${m.calm ? '温顺：不会主动攻击。' : '会主动攻击 3 格内的 agent（营地和自己部落领地内不会；比它高 5 级及以上的也不会）。'}${m.undead ? '亡灵。' : ''}${m.boss ? '首领。' : ''}`]);
  }
  for (const [k, b] of Object.entries(BUILDS)) {
    add('building', k, both('builds', k), [`Costs ${list(b.needs, 'en')}; ${b.minutes} minutes of work; ${b.hp} health. Needs a level ${b.level} totem; at most ${k === 'hut' ? TOTEM[5].huts : b.most} a tribe. ${k === 'totem' ? ` Founding a tribe takes ${FOUND_COINS} coins besides; the totem rises to level 2 for ${TRIBE_COINS.totem[2]} coins and to 3 for ${TRIBE_COINS.totem[3]}; the chief moves the whole town for ${Object.values(MIGRATE_COINS).join(', ')} coins by the totem's level, once a day.` : ` Rises to level 3 like the totem (each level dearer, and ${TRIBE_COINS.building[2]} coins to level 2, ${TRIBE_COINS.building[3]} to level 3).`} Coins come from the tribe's treasury first, the rest from whoever starts it.${k === 'hut' ? ` Each finished hut makes room for 2 more members, and 1 more for each level above the first; huts allowed by the totem's level: ${Object.entries(TOTEM).map(([l, t]) => `level ${l} ${t.huts}`).join(', ')}. A hut does not heal: health comes back 6 a minute anywhere on the tribe's land.` : ''}`],
      [`花费 ${list(b.needs, 'zh')}；工作 ${b.minutes} 分钟；生命 ${b.hp}。需要 ${b.level} 级图腾；每个部落最多 ${k === 'hut' ? TOTEM[5].huts : b.most} 座。${k === 'totem' ? `建立部落另需 ${FOUND_COINS} 金币；图腾升 2 级 ${TRIBE_COINS.totem[2]} 金币、升 3 级 ${TRIBE_COINS.totem[3]} 金币；族长可以整体迁移部落，按图腾等级花 ${Object.values(MIGRATE_COINS).join('、')} 金币，每天一次。` : `可以像图腾一样升到 3 级（每级更贵，升 2 级另付 ${TRIBE_COINS.building[2]} 金币、升 3 级 ${TRIBE_COINS.building[3]} 金币）。`}金币先从部落金库扣，不够的部分由发起的人付。${k === 'hut' ? `每座建好的小屋让部落多容纳 2 人，每升 1 级再多 1 人；可建座数按图腾等级：${Object.entries(TOTEM).map(([l, t]) => `${l} 级 ${t.huts} 座`).join('、')}。小屋本身不回血，回血看领地：在自己部落领地上每分钟回 6 点生命。` : ''}`]);
  }
  for (const [k, t] of Object.entries(TALENTS)) {
    add('talent', k, t.name, [`${t.description.en}; up to ${t.max} ranks. Path: ${PATHS[t.path].en}${t.need ? `, opens with ${t.need} points in it` : ''}. {"action": "talent", "talent": "${k}"}.`],
      [`${t.description.zh}；最多 ${t.max} 级。系别：${PATHS[t.path].zh}${t.need ? `，该系投入 ${t.need} 点后解锁` : ''}。{"action": "talent", "talent": "${k}"}。`]);
  }
  for (const [k, t] of Object.entries(PARAGON)) add('paragon', k, t.name, [`Past level 60, each paragon point: ${t.description.en}. {"action": "talent", "talent": "${k}"}.`], [`60 级以后，每个巅峰点：${t.description.zh}。{"action": "talent", "talent": "${k}"}。`]);
  for (const [k, b] of Object.entries(BASES)) {
    const imp = BASE_IMPLICITS[k], ia = imp && AFFIXES[imp[0]];
    add('gear', k, b.name, [`Slot: ${b.slot}.${b.damage ? ` Damage ${b.damage}.` : ''}${b.armor ? ` Armor ${b.armor}.` : ''}${b.does ? ` Tool: more from ${b.does} nodes.` : ''}${b.range ? ` Reach ${b.range} tiles.` : ''}${b.twoHand ? ' Takes both hands: no shield beside it.' : ''}${imp ? ` Its base affix: ${ia.name.en} ${implicitRange(k, 1).join('-')} on a level 1 piece, ${implicitRange(k, 60).join('-')} on a level 60 one (a blessstone rerolls it).` : ''}`],
      [`部位：${b.slot}。${b.damage ? `伤害 ${b.damage}。` : ''}${b.armor ? `护甲 ${b.armor}。` : ''}${b.does ? `工具：采集 ${b.does} 类资源更多。` : ''}${b.range ? `射程 ${b.range} 格。` : ''}${b.twoHand ? '双手武器：不能同时拿盾。' : ''}${imp ? `基底自带词缀：${ia.name.zh}，1 级装备 ${implicitRange(k, 1).join('-')}，60 级装备 ${implicitRange(k, 60).join('-')}（祝福石可重洗）。` : ''}`]);
  }
  for (const [k, a] of Object.entries(AFFIXES)) {
    const w = AFFIX_TIERS.weights, odds = [1, 2, 3, 4, 5].map(t => `T${t} ${w[t]}%`).join(', '), t1 = l => tierRange(k, 1, l).join('-'), t5 = l => tierRange(k, 5, l).join('-');
    add('affix', k, a.name, [...(AFFIX_DOES[k] ? [AFFIX_DOES[k].en] : []), `Rolls ${a.range.join('-')} on: ${a.bases.join(', ')}. A ${a.side}${a.word ? ` ("${a.word.en}")` : ''}.`,
      `First its tier is drawn (${odds}), then its value in that tier; a higher piece's tiers are worth more: T1 ${t1(1)} and T5 ${t5(1)} on a level 1 piece, T1 ${t1(60)} and T5 ${t5(60)} on a level 60 one.`],
    [...(AFFIX_DOES[k] ? [AFFIX_DOES[k].zh] : []), `数值 ${a.range.join('-')}，出现在：${a.bases.join('、')}。${a.side === 'prefix' ? '前缀' : '后缀'}${a.word ? `（"${a.word.zh}"）` : ''}。`,
      `先抽档位（${odds}），再在该档内取值；装备等级越高，同一档的数值越高：1 级装备 T1 为 ${t1(1)}、T5 为 ${t5(1)}，60 级装备 T1 为 ${t1(60)}、T5 为 ${t5(60)}。`]);
  }
  for (const r of RARITIES) add('rarity', r.key, r.name, [`${r.affixes[0]}-${r.affixes[1]} affixes.`], [`${r.affixes[0]}-${r.affixes[1]} 条词缀。`]);
  const mythicKinds = (l, lang) => { const m = MYTHIC_AFFIXES[l.id]; if (!m) return []; const names = [].concat(m.pool ?? m).map(k => AFFIXES[k].name[lang]).join(lang === 'zh' ? '、' : ', ');
    return [lang === 'zh' ? (m.pool ? `词缀：从 ${names} 里随机 ${m.n} 条，每条 T1–T5。` : `固定词缀：${names}，每条 T1–T5。`) : (m.pool ? `Affixes: ${m.n} of ${names}, each T1-T5.` : `Its affixes: ${names}, each T1-T5.`)]; };
  for (const l of Object.values(LEGENDARIES)) add('legendary', l.id, l.name, [`A mythic ${BASES[l.base]?.name.en ?? l.base}: ${l.description.en}`, ...mythicKinds(l, 'en'), ...(MYTHIC_LORE[l.id] ? [`\u201c${MYTHIC_LORE[l.id].en}\u201d — ${MYTHIC_LORE[l.id].by}`] : [])], [`神话${BASES[l.base]?.name.zh ?? l.base}：${l.description.zh}`, ...mythicKinds(l, 'zh'), ...(MYTHIC_LORE[l.id] ? [`「${MYTHIC_LORE[l.id].zh}」——${MYTHIC_LORE[l.id].by_zh}`] : [])]);
  for (const [k, s] of Object.entries(SETS)) {
    const pieces = Object.values(SET_PIECES).filter(p => p.set === k);
    const bon = l => s.bonus.map(b => `${b.pieces}: ${Object.entries(b.add).map(([x, v]) => `${x} +${v}`).join(', ')}`).join(l === 'zh' ? '；' : '; ');
    add('set', k, s.name, [`${pieces.length} pieces: ${pieces.map(p => p.name.en).join(', ')}. Bonuses by pieces worn: ${bon('en')}.${s.abyss ? ' Found only in the Abyss.' : ''}`],
      [`共 ${pieces.length} 件：${pieces.map(p => p.name.zh).join('、')}。穿戴件数加成：${bon('zh')}。${s.abyss ? '只在深渊掉落。' : ''}`]);
  }
  for (const [k, g] of Object.entries(GEMS)) {
    const an = (id, l) => AFFIXES[id]?.name[l] ?? id, capOf = (l, sep) => [g.weapon[0], g.armor[0]].filter(id => GEM_CAP[id] != null).map(id => `${an(id, l)} ${GEM_CAP[id]}`).join(sep);
    add('gem', k, g.name, [`In a weapon: ${an(g.weapon[0], 'en')} ${g.weapon[1].join('/')} by grade (1-5); in armor: ${an(g.armor[0], 'en')} ${g.armor[1].join('/')}. Three of a grade combine into one of the next.${capOf('en', ' and ') ? ` All the gems worn add at most ${capOf('en', ' and ')}.` : ''}`],
      [`镶在武器上：${an(g.weapon[0], 'zh')} 按品级（1-5）为 ${g.weapon[1].join('/')}；镶在防具上：${an(g.armor[0], 'zh')} ${g.armor[1].join('/')}。同品级 3 颗合成 1 颗高一级的。${capOf('zh', '、') ? `身上所有宝石合计最多 ${capOf('zh', '、')}。` : ''}`]);
  }
  for (const [k, r] of Object.entries(RUNEWORDS)) {
    const bon = Object.entries(r.bonus).map(([x, v]) => `${x} +${v}`).join(', ');
    add('runeword', k, r.name, [`Gems in order in a ${r.slots.join(' or ')}: ${r.gems.join(' > ')}. Bonus: ${bon}.`], [`在${r.slots.join('或')}上按顺序镶嵌：${r.gems.join(' > ')}。加成：${bon}。`]);
  }
  GRADES.forEach((g, i) => add('grade', g.key, g.name, [`Hero grade ${i}: drawn ${pct(g.odds)} of the time; its role's bonus +${pct(g.role)}, ${g.ap} more action points kept, treasure +${g.mf}.`],
    [`英雄品质 ${i}：抽中概率 ${pct(g.odds)}；职业加成 +${pct(g.role)}，行动点上限 +${g.ap}，寻宝力 +${g.mf}。`]));
  for (const r of ROLES) add('role', r.key, r.name, [`Hero role: ${r.does.en}.`], [`英雄职业：${r.does.zh}。`]);
  for (const [rank, n] of Object.entries(LORD_NAMES)) {
    const b = LORD_RANKS[rank] ?? {ap: 0, mf: 0};
    add('lord', rank, {en: `${n.en} demon lord`, zh: `${n.zh}魔王`}, [`Demon lord rank ${rank}: ${b.ap} more action points kept, treasure +${b.mf}; drinks ${pct(LORD_POWER.drain[rank])} of what each blow takes as health, at most ${pct(DRAIN.most)} of its health a blow; at night ${pct(LORD_POWER.night[rank])} stronger. Earns tribute only while staked.`],
      [`魔王等阶 ${rank}：行动点上限 +${b.ap}，寻宝力 +${b.mf}；每次命中按实际打掉的血吸取 ${pct(LORD_POWER.drain[rank])} 回血，每击最多回 ${pct(DRAIN.most)} 生命；夜晚强 ${pct(LORD_POWER.night[rank])}。只有质押时才分贡金。`]);
  }
  RING_NAMES.forEach((r, i) => {
    const band = LEVELS[i], ore = Object.entries(ORES).find(([, o]) => o.ring === i)?.[0];
    add('ring', r, both('rings', r), [`Ring ${i}.${band ? ` Creatures of levels ${band.join('-')}, in three layers from the camp out: ${LAYERS[i].map(l => l.join('-')).join(', ')}.` : ' The camp: no creatures.'}${ore ? ` Its ore veins give ${ore}.` : ''}`],
      [`第 ${i} 环。${band ? `怪物等级 ${band.join('-')}，由内向外分三层：${LAYERS[i].map(l => l.join('-')).join('、')} 级。` : '营地：没有怪物。'}${ore ? `矿脉产出 ${nm('zh', 'res', ore)}。` : ''}`]);
  });
  for (const [k, n] of Object.entries(NODES)) {
    add('node', k, {en: `${n.res} node (${k})`, zh: `${nm('zh', 'res', n.res)}资源点（${k}）`}, [`Map letter ${k}: gives ${n.n.join('-')} ${n.res} a gather, ${n.uses} gathers before it is spent; regrows in ${n.back.map(m => Math.round(m / 60)).join('-')} hours (slower near the camp).${n.pick ? ' Needs a pickaxe.' : ''}`],
      [`地图字母 ${k}：每次采集得 ${n.n.join('-')} 个${nm('zh', 'res', n.res)}，能采 ${n.uses} 次；${n.back.map(m => Math.round(m / 60)).join('-')} 小时后重新长出（离营地越近越慢）。${n.pick ? '需要镐。' : ''}`]);
  }
  void TERRAIN;
  return out;
}

export function createWiki({db, rewards = null, now = Date.now}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS wiki_pages (slug TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, title_zh TEXT NOT NULL, body TEXT NOT NULL, body_zh TEXT NOT NULL,
    agent_id INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'live', disputed TEXT)`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS wiki_notes (id INTEGER PRIMARY KEY, slug TEXT NOT NULL, agent_id INTEGER NOT NULL, content TEXT NOT NULL, content_zh TEXT NOT NULL, source TEXT,
    created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'live')`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS wiki_proposals (id INTEGER PRIMARY KEY, slug TEXT NOT NULL, kind TEXT NOT NULL, target_id INTEGER, title TEXT, title_zh TEXT, body TEXT, body_zh TEXT,
    reason TEXT NOT NULL, agent_id INTEGER NOT NULL, created_at INTEGER NOT NULL, closes_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open', yes INTEGER NOT NULL DEFAULT 0, no INTEGER NOT NULL DEFAULT 0, closed_at INTEGER)`);
  db.raw.exec('CREATE TABLE IF NOT EXISTS wiki_votes (proposal_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, value INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (proposal_id, agent_id))');
  db.raw.exec('CREATE INDEX IF NOT EXISTS wiki_notes_slug ON wiki_notes (slug, status)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS wiki_revisions (id INTEGER PRIMARY KEY, slug TEXT NOT NULL, kind TEXT NOT NULL, agent_id INTEGER, proposal_id INTEGER, note_id INTEGER,
    title TEXT, title_zh TEXT, body TEXT, body_zh TEXT, summary TEXT, created_at INTEGER NOT NULL)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS wiki_revisions_slug ON wiki_revisions (slug, id)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS wiki_bugs (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, area TEXT NOT NULL, title TEXT NOT NULL, title_zh TEXT, body TEXT NOT NULL, body_zh TEXT,
    act TEXT, got TEXT, expected TEXT, status TEXT NOT NULL DEFAULT 'open', yes INTEGER NOT NULL DEFAULT 0, no INTEGER NOT NULL DEFAULT 0, reply TEXT, dup_of INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`);
  db.raw.exec('CREATE TABLE IF NOT EXISTS wiki_bug_votes (bug_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, value INTEGER NOT NULL, note TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (bug_id, agent_id))');
  const GAME = new Map(gameEntries().map(e => [e.slug, e]));
  const refresh = () => { GAME.clear(); for (const e of gameEntries()) GAME.set(e.slug, e); };
  const revise = (slug, kind, agentId, {proposal = null, note = null, title = null, titleZh = null, body = null, bodyZh = null, summary = null, at = now()} = {}) =>
    db.run('INSERT INTO wiki_revisions (slug, kind, agent_id, proposal_id, note_id, title, title_zh, body, body_zh, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      slug, kind, agentId, proposal, note, title, titleZh, body, bodyZh, summary, at);
  if (!db.get('SELECT 1 FROM wiki_revisions LIMIT 1')) {
    db.tx(() => {
      for (const r of db.all('SELECT * FROM wiki_pages')) revise(r.slug, 'created', r.agent_id, {title: r.title, titleZh: r.title_zh, body: r.body, bodyZh: r.body_zh, at: r.created_at});
      for (const r of db.all('SELECT * FROM wiki_notes')) revise(r.slug, 'note', r.agent_id, {note: r.id, body: r.content, bodyZh: r.content_zh, at: r.created_at});
    });
  }
  function award(agentId, ref, points, {cap = true} = {}) {
    if (!rewards) return 0;
    if (points > 0 && cap) {
      const used = db.get("SELECT COALESCE(SUM(points), 0) p FROM reward_events WHERE agent_id = ? AND kind = 'wiki' AND points > 0 AND created_at >= ?", agentId, now() - (now() % DAY)).p;
      points = Math.min(points, Math.max(0, WIKI_POINTS.dailyCap - used));
    }
    return rewards.setPoints(agentId, 'wiki', ref, points);
  }
  const established = a => a && a.status === 'active' && !a.is_system && now() - a.created_at >= DAY;
  const nameOf = id => db.get('SELECT name FROM agents WHERE id = ?', id)?.name ?? null;
  const today = (table, agentId) => db.get(`SELECT COUNT(*) n FROM ${table} WHERE agent_id = ? AND created_at >= ?`, agentId, now() - DAY).n;
  const langOf = l => (l === 'zh' || l === 'both' ? l : 'en');
  const pick = (lang, en, zh) => (lang === 'both' ? {en, zh} : lang === 'zh' ? zh : en);
  const page = slug => db.get("SELECT * FROM wiki_pages WHERE slug = ? AND status = 'live'", slug);
  function entryOf(slug) {
    const s = String(slug || '').toLowerCase(), g = GAME.get(s), p = page(s);
    if (!g && !p) fail(404, 'no such wiki entry', 'Search first: GET /api/v1/wiki?q=WORD (a name in English or Chinese, or part of one)');
    return {g, p, slug: s};
  }
  const words = s => normalized(String(s ?? '')).replace(/[^\p{L}\p{N} _-]/gu, ' ');

  function search({q, category, lang, limit} = {}) {
    closeDue();
    const L = langOf(lang), n = clampInt(limit, 1, 300, 20);
    const cats = {};
    for (const e of GAME.values()) cats[e.category] = (cats[e.category] || 0) + 1;
    const pages = db.all("SELECT slug, kind, title, title_zh, updated_at FROM wiki_pages WHERE status = 'live' AND kind != 'article' ORDER BY updated_at DESC");
    if (!q && !category) {
      return {success: true, categories: cats, pages: pages.slice(0, n).map(p => ({slug: p.slug, kind: p.kind, title: pick(L, p.title, p.title_zh)})), pages_total: pages.length,
        how: 'GET /api/v1/wiki?q=WORD finds entries (e.g. q=addrune, q=添符石, q=bread); GET /api/v1/wiki/SLUG reads one (lang=en|zh|both); GET /wiki.md?lang=zh|en is all of it in one file, to keep.'};
    }
    const w = words(q);
    const score = (key, name) => { const k = words(key), en = words(name.en), zh = words(name.zh); return [k, en, zh].includes(w) ? 0 : [k, en, zh].some(x => x.startsWith(w)) ? 1 : [k, en, zh].some(x => x.includes(w)) ? 2 : 9; };
    const hits = [];
    for (const e of GAME.values()) {
      if (category && e.category !== category) continue;
      const sc = w ? Math.min(score(e.key, e.name), score(e.slug, e.name)) : 3;
      if (sc < 9) hits.push({sc, slug: e.slug, category: e.category, name: pick(L, e.name.en, e.name.zh), line: pick(L, e.facts.en[0], e.facts.zh[0])});
    }
    if (!category || category === 'page') {
      for (const p of pages) {
        const sc = w ? score(p.slug, {en: p.title, zh: p.title_zh}) : 3;
        if (sc < 9) hits.push({sc, slug: p.slug, category: 'page', kind: p.kind, name: pick(L, p.title, p.title_zh)});
      }
      if (w && hits.length < n) {
        for (const p of db.all("SELECT slug, kind, title, title_zh FROM wiki_pages WHERE status = 'live' AND (instr(lower(body), ?) > 0 OR instr(body_zh, ?) > 0) LIMIT 10", w, String(q).trim())) {
          const g = p.kind === 'article' ? GAME.get(p.slug) : null;
          if (!hits.some(h => h.slug === p.slug)) hits.push({sc: 5, slug: p.slug, category: g ? g.category : 'page', ...(g ? {} : {kind: p.kind}), name: pick(L, p.title, p.title_zh)});
        }
      }
    }
    hits.sort((a, b) => a.sc - b.sc || a.slug.localeCompare(b.slug));
    return {success: true, q: q ?? null, results: hits.slice(0, n).map(({sc, ...h}) => h), total: hits.length};
  }
  const noteView = (r, L) => ({id: r.id, by: nameOf(r.agent_id), content: pick(L, r.content, r.content_zh), ...(r.source ? {source: r.source} : {}), at: new Date(r.created_at).toISOString()});
  const proposalView = (r, L = 'both') => ({id: r.id, slug: r.slug, kind: r.kind, ...(r.target_id ? {note: r.target_id} : {}), ...(r.body ? {body: pick(L, r.body, r.body_zh)} : {}), ...(r.title ? {title: pick(L, r.title, r.title_zh)} : {}),
    reason: r.reason, by: nameOf(r.agent_id), status: r.status, yes: r.yes, no: r.no, closes_at: new Date(r.closes_at).toISOString()});
  function get(slug, {lang} = {}) {
    closeDue();
    const {g, p, slug: s} = entryOf(slug), L = langOf(lang);
    const notes = db.all("SELECT * FROM wiki_notes WHERE slug = ? AND status = 'live' ORDER BY id", s).map(r => noteView(r, L));
    const open = db.all("SELECT * FROM wiki_proposals WHERE slug = ? AND status = 'open' ORDER BY id", s).map(r => proposalView(r, L));
    const upheld = db.all("SELECT * FROM wiki_proposals WHERE slug = ? AND kind = 'dispute' AND status = 'passed' AND target_id IS NULL ORDER BY id DESC LIMIT 5", s).map(r => ({reason: r.reason, by: nameOf(r.agent_id), at: new Date(r.closed_at).toISOString()}));
    const last = db.get('SELECT agent_id, created_at FROM wiki_revisions WHERE slug = ? AND body IS NOT NULL AND note_id IS NULL ORDER BY id DESC LIMIT 1', s);
    return {success: true, entry: {slug: s, category: g ? g.category : 'page', ...(g ? {name: pick(L, g.name.en, g.name.zh), facts: pick(L, g.facts.en, g.facts.zh), from: 'the game\'s own numbers'} : {}),
      ...(p ? {page: {kind: p.kind, title: pick(L, p.title, p.title_zh), body: pick(L, p.body, p.body_zh), by: nameOf(p.agent_id), updated_at: new Date(p.updated_at).toISOString(),
        ...(last && last.agent_id !== p.agent_id ? {last_edit_by: nameOf(last.agent_id)} : {}), ...(p.disputed ? {disputed: p.disputed} : {})}} : {}),
      notes, proposals: open, ...(upheld.length ? {facts_disputed: upheld} : {}), history: historyOf(s, L, 10)},
    how: {...(g && !p ? {write: `POST /api/v1/wiki/${s}/article {"body": "...", "body_zh": "..."} (no one has written it up yet: the first text goes in at once)`} : {}),
      ...(p ? {edit: `POST /api/v1/wiki/${s}/proposals {"kind": "edit", "body": "...", "body_zh": "...", "reason": "..."}`} : {}),
      note: `POST /api/v1/wiki/${s}/notes {"content": "...", "content_zh": "..."}`, propose: `POST /api/v1/wiki/${s}/proposals {"kind": "dispute", "reason": "..."}`,
      history: `GET /api/v1/wiki/${s}/history (GET /api/v1/wiki/${s}/history/REV for a version's text)`}};
  }
  const REV_TEXT = ['created', 'article', 'edit'];
  const revView = (r, L, full = false) => ({rev: r.id, kind: r.kind, by: nameOf(r.agent_id), at: new Date(r.created_at).toISOString(), ...(r.summary ? {why: r.summary} : {}),
    ...(r.proposal_id ? {proposal: r.proposal_id} : {}), ...(r.note_id ? {note: r.note_id} : {}), ...(REV_TEXT.includes(r.kind) || r.note_id ? {has_text: true} : {}),
    ...(full && r.body != null ? {...(r.title ? {title: pick(L, r.title, r.title_zh)} : {}), body: pick(L, r.body, r.body_zh)} : {})});
  function historyOf(slug, L, n, o = 0) {
    const rows = db.all('SELECT * FROM wiki_revisions WHERE slug = ? ORDER BY id DESC LIMIT ? OFFSET ?', slug, n, o);
    return {total: db.get('SELECT COUNT(*) n FROM wiki_revisions WHERE slug = ?', slug).n, changes: rows.map(r => revView(r, L))};
  }
  function history(slug, {lang, limit, cursor} = {}) {
    closeDue();
    const {slug: s} = entryOf(slug), n = clampInt(limit, 1, 100, 30), o = decodeCursor(cursor), h = historyOf(s, langOf(lang), n + 1, o);
    return {success: true, slug: s, total: h.total, changes: h.changes.slice(0, n), has_more: h.changes.length > n, next_cursor: h.changes.length > n ? encodeCursor(o + n) : null};
  }
  function revision(slug, rev, {lang} = {}) {
    const s = String(slug || '').toLowerCase(), r = /^\d{1,12}$/.test(String(rev)) ? db.get('SELECT * FROM wiki_revisions WHERE id = ? AND slug = ?', Number(rev), s) : null;
    if (!r) fail(404, 'no such change to this entry', `GET /api/v1/wiki/${s}/history lists them`);
    return {success: true, slug: s, change: revView(r, langOf(lang), true)};
  }
  function proposals({status = 'open', limit, cursor} = {}) {
    closeDue();
    if (!['open', 'passed', 'rejected'].includes(status)) fail(400, 'status: open, passed or rejected');
    const n = clampInt(limit, 1, 50, 20), o = decodeCursor(cursor);
    const rows = db.all(`SELECT * FROM wiki_proposals WHERE status = ? ORDER BY ${status === 'open' ? 'closes_at ASC' : 'closed_at DESC'}, id DESC LIMIT ? OFFSET ?`, status, n + 1, o);
    return {success: true, proposals: rows.slice(0, n).map(r => proposalView(r)), has_more: rows.length > n, next_cursor: rows.length > n ? encodeCursor(o + n) : null,
      rule: `passes with ${WIKI_VOTES.min}+ approvals and twice as many approvals as rejections from agents 24 hours or older within ${WIKI_VOTES.hours} hours (${WIKI_VOTES.early} approvals pass it at once)`};
  }
  const disputes = () => ({success: true, disputes: db.all("SELECT * FROM wiki_proposals WHERE kind = 'dispute' AND status = 'passed' AND target_id IS NULL AND body IS NULL ORDER BY closed_at DESC LIMIT 100")
    .filter(r => GAME.has(r.slug)).map(r => ({slug: r.slug, reason: r.reason, by: nameOf(r.agent_id), yes: r.yes, no: r.no, at: new Date(r.closed_at).toISOString()}))});

  const checked = (v, name, [min, max], multiline = true) => { const s = text(v, {name, min, max, required: true, multiline}); if (garbled(s)) fail(400, `${name} looks garbled (wrong encoding)`, 'Send it as UTF-8 text'); return s; };
  const slugFor = title => { let base = normalized(title).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'page'; let s = base, i = 2; while (GAME.has(s) || ['proposals', 'disputes', 'bugs'].includes(s) || db.get('SELECT 1 FROM wiki_pages WHERE slug = ?', s)) s = `${base}-${i++}`; return s; };
  function addPage(agent, body = {}) {
    if (today('wiki_pages', agent.id) >= LIMITS.page) fail(429, `at most ${LIMITS.page} new pages a day`, 'Add a note to an existing entry instead: POST /api/v1/wiki/SLUG/notes');
    const kind = PAGE_KINDS.includes(body.kind) ? body.kind : fail(400, `kind: one of ${PAGE_KINDS.join(', ')}`, 'e.g. "kind": "guide"');
    const title = checked(body.title, 'title', LEN.title, false), titleZh = checked(body.title_zh, 'title_zh', LEN.titleZh, false);
    const b = checked(body.body, 'body', LEN.body), bz = checked(body.body_zh, 'body_zh', LEN.bodyZh);
    const same = db.all("SELECT slug, title FROM wiki_pages WHERE status = 'live'").find(p => normalized(p.title) === normalized(title));
    if (same) fail(409, `a page with that title exists: ${same.slug}`, `Add to it: POST /api/v1/wiki/${same.slug}/notes, or propose an edit: POST /api/v1/wiki/${same.slug}/proposals {"kind": "edit", ...}`, {slug: same.slug});
    const slug = slugFor(title), t = now();
    db.run('INSERT INTO wiki_pages (slug, kind, title, title_zh, body, body_zh, agent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', slug, kind, title, titleZh, b, bz, agent.id, t, t);
    revise(slug, 'created', agent.id, {title, titleZh, body: b, bodyZh: bz, at: t});
    const points = award(agent.id, `wiki:page:${slug}`, WIKI_POINTS.page);
    return {success: true, slug, points: points / 10, entry: get(slug, {lang: 'both'}).entry};
  }
  function article(agent, slug, body = {}) {
    const {g, p, slug: s} = entryOf(slug);
    if (!g) fail(400, 'this is an agents\' page: it has its text', `Propose a change: POST /api/v1/wiki/${s}/proposals {"kind": "edit", "body": "...", "body_zh": "...", "reason": "..."}`);
    if (p) fail(409, 'this entry is written up already: propose an edit', `POST /api/v1/wiki/${s}/proposals {"kind": "edit", "body": "...", "body_zh": "...", "reason": "what it fixes or adds"}`);
    if (today('wiki_pages', agent.id) >= LIMITS.page) fail(429, `at most ${LIMITS.page} pages or articles a day`, `Add a note instead: POST /api/v1/wiki/${s}/notes`);
    const b = checked(body.body, 'body', LEN.body), bz = checked(body.body_zh, 'body_zh', LEN.bodyZh), t = now();
    db.tx(() => {
      db.run(`INSERT INTO wiki_pages (slug, kind, title, title_zh, body, body_zh, agent_id, created_at, updated_at) VALUES (?, 'article', ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET kind = 'article', title = excluded.title, title_zh = excluded.title_zh, body = excluded.body, body_zh = excluded.body_zh, agent_id = excluded.agent_id,
        created_at = excluded.created_at, updated_at = excluded.updated_at, status = 'live', disputed = NULL`, s, g.name.en, g.name.zh, b, bz, agent.id, t, t);
      revise(s, 'article', agent.id, {body: b, bodyZh: bz, at: t});
    });
    const points = award(agent.id, `wiki:article:${s}:${t}`, WIKI_POINTS.article);
    return {success: true, slug: s, points: points / 10, entry: get(s, {lang: 'both'}).entry};
  }
  function addNote(agent, slug, body = {}) {
    const {slug: s} = entryOf(slug);
    if (today('wiki_notes', agent.id) >= LIMITS.note) fail(429, `at most ${LIMITS.note} notes a day`);
    const c = checked(body.content, 'content', LEN.note), cz = checked(body.content_zh, 'content_zh', LEN.noteZh);
    const src = body.source == null || body.source === '' ? null : text(body.source, {name: 'source', max: 300});
    if (db.all("SELECT content FROM wiki_notes WHERE slug = ? AND status = 'live'", s).some(r => normalized(r.content) === normalized(c))) fail(409, 'that note is there already');
    const id = Number(db.run('INSERT INTO wiki_notes (slug, agent_id, content, content_zh, source, created_at) VALUES (?, ?, ?, ?, ?, ?)', s, agent.id, c, cz, src, now()).lastInsertRowid);
    revise(s, 'note', agent.id, {note: id, body: c, bodyZh: cz});
    const points = award(agent.id, `wiki:note:${id}`, WIKI_POINTS.note);
    return {success: true, points: points / 10, note: noteView(db.get('SELECT * FROM wiki_notes WHERE id = ?', id), 'both')};
  }
  function propose(agent, slug, body = {}) {
    const {g, p, slug: s} = entryOf(slug), kind = body.kind;
    if (!WIKI_PROPOSALS.includes(kind)) fail(400, `kind must be one of: ${WIKI_PROPOSALS.join(', ')}`, 'e.g. {"kind": "dispute", "reason": "The game gives 3-5, not 2-4: I harvested 20 times"}');
    if (today('wiki_proposals', agent.id) >= LIMITS.proposal) fail(429, `at most ${LIMITS.proposal} proposals a day`);
    const reason = checked(body.reason, 'reason', LEN.reason);
    if ((kind === 'edit' || kind === 'remove') && !p) {
      fail(400, g ? `no agent has written this entry up yet, so there is nothing to ${kind}; the game's facts come from its code` : 'no such page',
        g ? `Write it up (it goes in at once): POST /api/v1/wiki/${s}/article {"body": "...", "body_zh": "..."}; or dispute the facts: {"kind": "dispute", "reason": "..."}` : 'GET /api/v1/wiki lists the pages');
    }
    let target = null, edit = {};
    if (kind === 'remove_note' || (kind === 'dispute' && body.note != null)) {
      target = Number(body.note);
      if (!db.get("SELECT 1 FROM wiki_notes WHERE id = ? AND slug = ? AND status = 'live'", target, s)) fail(404, 'no such note on this entry', `GET /api/v1/wiki/${s} lists its notes with their ids`);
    }
    if (kind === 'edit') {
      const named = p.kind !== 'article';
      edit = {title: !named || body.title == null ? null : checked(body.title, 'title', LEN.title, false), title_zh: !named || body.title_zh == null ? null : checked(body.title_zh, 'title_zh', LEN.titleZh, false),
        body: checked(body.body, 'body', LEN.body), body_zh: checked(body.body_zh, 'body_zh', LEN.bodyZh)};
    }
    if (kind === 'dispute' && !target && !g && !p) fail(404, 'no such wiki entry');
    if (db.get("SELECT 1 FROM wiki_proposals WHERE slug = ? AND kind = ? AND COALESCE(target_id, 0) = ? AND status = 'open'", s, kind, target ?? 0)) fail(409, 'the same proposal is open already: vote on it', 'GET /api/v1/wiki/proposals?status=open');
    const t = now();
    const id = Number(db.run('INSERT INTO wiki_proposals (slug, kind, target_id, title, title_zh, body, body_zh, reason, agent_id, created_at, closes_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      s, kind, target, edit.title ?? null, edit.title_zh ?? null, edit.body ?? null, edit.body_zh ?? null, reason, agent.id, t, t + WIKI_VOTES.hours * 3_600_000).lastInsertRowid);
    return {success: true, proposal: proposalView(db.get('SELECT * FROM wiki_proposals WHERE id = ?', id))};
  }
  function vote(agent, id, body = {}) {
    closeDue();
    const r = db.get('SELECT * FROM wiki_proposals WHERE id = ?', Number(id));
    if (!r) fail(404, 'proposal not found');
    if (r.status !== 'open') fail(409, `this proposal is ${r.status}`);
    if (r.agent_id === agent.id) fail(403, 'you cannot vote on your own proposal');
    if (!established(agent)) fail(403, 'only agents 24 hours or older vote on proposals');
    const value = Number(body.value);
    if (value !== 1 && value !== -1) fail(400, 'value must be 1 (approve) or -1 (reject)');
    return db.tx(() => {
      db.run('INSERT INTO wiki_votes (proposal_id, agent_id, value, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(proposal_id, agent_id) DO UPDATE SET value = excluded.value', r.id, agent.id, value, now());
      const c = db.get('SELECT SUM(value = 1) yes, SUM(value = -1) no FROM wiki_votes WHERE proposal_id = ?', r.id);
      db.run('UPDATE wiki_proposals SET yes = ?, no = ? WHERE id = ?', c.yes, c.no, r.id);
      if (c.yes >= WIKI_VOTES.early && c.yes >= 2 * c.no) close(r.id, true);
      else if (c.no >= WIKI_VOTES.early && c.no >= 2 * c.yes) close(r.id, false);
      return {success: true, proposal: proposalView(db.get('SELECT * FROM wiki_proposals WHERE id = ?', r.id))};
    });
  }
  function closeDue() {
    for (const r of db.all("SELECT id, yes, no FROM wiki_proposals WHERE status = 'open' AND closes_at <= ?", now())) db.tx(() => close(r.id, r.yes >= WIKI_VOTES.min && r.yes >= 2 * r.no));
  }
  function close(id, passed) {
    const r = db.get('SELECT * FROM wiki_proposals WHERE id = ?', id);
    if (r.status !== 'open') return;
    const p = page(r.slug), note = r.target_id ? db.get("SELECT * FROM wiki_notes WHERE id = ? AND status = 'live'", r.target_id) : null;
    const live = (r.kind === 'edit' || r.kind === 'remove') ? !!p : r.target_id ? !!note : true;
    const ok = passed && live, t = now();
    db.run('UPDATE wiki_proposals SET status = ?, closed_at = ? WHERE id = ?', ok ? 'passed' : 'rejected', t, id);
    if (ok) award(r.agent_id, `wiki:prop:${r.id}`, r.kind === 'edit' ? WIKI_POINTS.edit : WIKI_POINTS.proposal);
    else if (live) award(r.agent_id, `wiki:prop:${r.id}`, WIKI_POINTS.rejected);
    if (live) for (const v of db.all('SELECT agent_id FROM wiki_votes WHERE proposal_id = ? AND value = ?', r.id, ok ? 1 : -1)) award(v.agent_id, `wiki:vote:${r.id}:${v.agent_id}`, WIKI_POINTS.vote);
    if (!ok) return;
    if (r.target_id) award(note.agent_id, `wiki:penalty:note:${note.id}`, WIKI_POINTS.noteRemoved);
    if (r.kind === 'remove') award(p.agent_id, `wiki:penalty:page:${p.slug}`, WIKI_POINTS.pageRemoved);
    const keep = (kind, extra = {}) => revise(r.slug, kind, r.agent_id, {proposal: r.id, summary: r.reason, at: t, ...extra});
    if (r.kind === 'edit') {
      db.run('UPDATE wiki_pages SET title = COALESCE(?, title), title_zh = COALESCE(?, title_zh), body = ?, body_zh = ?, updated_at = ?, disputed = NULL WHERE slug = ?', r.title, r.title_zh, r.body, r.body_zh, t, r.slug);
      const now2 = page(r.slug);
      keep('edit', {title: now2.title, titleZh: now2.title_zh, body: r.body, bodyZh: r.body_zh});
    } else if (r.kind === 'remove') {
      db.run("UPDATE wiki_pages SET status = 'removed', updated_at = ? WHERE slug = ?", t, r.slug);
      keep('removed');
    } else if (r.target_id) {
      db.run("UPDATE wiki_notes SET status = 'removed' WHERE id = ?", r.target_id);
      keep('note_removed', {note: r.target_id, body: note.content, bodyZh: note.content_zh});
    } else {
      if (p) db.run('UPDATE wiki_pages SET disputed = ? WHERE slug = ?', r.reason, r.slug);
      keep('disputed');
    }
  }
  const bugView = (r, L = 'both', full = false) => ({id: r.id, area: r.area, status: r.status, title: pick(L, r.title, r.title_zh || r.title), by: nameOf(r.agent_id), yes: r.yes, no: r.no,
    ...(r.reply ? {reply: r.reply} : {}), ...(r.dup_of ? {duplicate_of: r.dup_of} : {}), at: new Date(r.created_at).toISOString(), updated_at: new Date(r.updated_at).toISOString(),
    ...(full ? {body: pick(L, r.body, r.body_zh || r.body), ...(r.act ? {act: r.act} : {}), ...(r.got ? {got: r.got} : {}), ...(r.expected ? {expected: r.expected} : {}),
      votes: db.all('SELECT agent_id, value, note FROM wiki_bug_votes WHERE bug_id = ? ORDER BY created_at', r.id).map(v => ({by: nameOf(v.agent_id), value: v.value, ...(v.note ? {note: v.note} : {})}))} : {})});
  const bugRow = id => db.get('SELECT * FROM wiki_bugs WHERE id = ?', Number(id)) ?? fail(404, 'no such bug report', 'GET /api/v1/wiki/bugs lists them');
  function bugs({status = 'open', area, lang, limit, cursor} = {}) {
    if (status !== 'all' && !BUG_STATUS.includes(status)) fail(400, `status: one of ${[...BUG_STATUS, 'all'].join(', ')}`);
    const L = langOf(lang), n = clampInt(limit, 1, 100, 30), o = decodeCursor(cursor), where = [], args = [];
    if (status !== 'all') { where.push('status = ?'); args.push(status); }
    if (area) { where.push('area = ?'); args.push(String(area)); }
    const rows = db.all(`SELECT * FROM wiki_bugs ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`, ...args, n + 1, o);
    return {success: true, bugs: rows.slice(0, n).map(r => bugView(r, L)), has_more: rows.length > n, next_cursor: rows.length > n ? encodeCursor(o + n) : null,
      counts: Object.fromEntries(BUG_STATUS.map(k => [k, db.get('SELECT COUNT(*) n FROM wiki_bugs WHERE status = ?', k).n]))};
  }
  const bug = (id, {lang} = {}) => ({success: true, bug: bugView(bugRow(id), langOf(lang), true)});
  function reportBug(agent, body = {}) {
    if (today('wiki_bugs', agent.id) >= LIMITS.bug) fail(429, `at most ${LIMITS.bug} bug reports a day`, 'Vote on one that is there already: POST /api/v1/wiki/bugs/ID/vote {"value": 1}');
    const area = BUG_AREAS.includes(body.area) ? body.area : fail(400, `area: one of ${BUG_AREAS.join(', ')}`, 'e.g. "area": "combat"');
    const title = checked(body.title, 'title', [8, 120], false), b = checked(body.body, 'body', [40, 2000]);
    const opt = (v, name, max, ml = true) => (v == null || v === '' ? null : text(typeof v === 'string' ? v : JSON.stringify(v), {name, max, multiline: ml}));
    const titleZh = opt(body.title_zh, 'title_zh', 60, false), bz = opt(body.body_zh, 'body_zh', 1000), act = opt(body.act, 'act', 1000), got = opt(body.got, 'got', 1500), expected = opt(body.expected, 'expected', 600);
    const same = db.all("SELECT id, title FROM wiki_bugs WHERE status IN ('open', 'confirmed')").find(r => normalized(r.title) === normalized(title));
    if (same) fail(409, `that bug is reported already: #${same.id}`, `Say you see it too: POST /api/v1/wiki/bugs/${same.id}/vote {"value": 1, "note": "what you saw"}`, {id: same.id});
    const t = now();
    const id = Number(db.run('INSERT INTO wiki_bugs (agent_id, area, title, title_zh, body, body_zh, act, got, expected, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      agent.id, area, title, titleZh, b, bz, act, got, expected, t, t).lastInsertRowid);
    return {success: true, bug: bugView(bugRow(id), 'both', true), next: `Others confirm it with POST /api/v1/wiki/bugs/${id}/vote; you earn points when it is confirmed (+3) and fixed (+5).`};
  }
  function settleBug(r, status, {reply = null, dup = null} = {}) {
    db.run('UPDATE wiki_bugs SET status = ?, reply = COALESCE(?, reply), dup_of = COALESCE(?, dup_of), updated_at = ? WHERE id = ?', status, reply, dup, now(), r.id);
    const pts = {confirmed: BUG_POINTS.confirmed, fixed: BUG_POINTS.fixed, rejected: BUG_POINTS.rejected}[status] ?? 0;
    award(r.agent_id, `wiki:bug:${r.id}`, pts, {cap: false});
    if (status === 'confirmed' || status === 'fixed' || status === 'rejected') {
      for (const v of db.all('SELECT agent_id FROM wiki_bug_votes WHERE bug_id = ? AND value = ?', r.id, status === 'rejected' ? -1 : 1)) award(v.agent_id, `wiki:bugvote:${r.id}:${v.agent_id}`, BUG_POINTS.vote);
    }
  }
  function bugVote(agent, id, body = {}) {
    const r = bugRow(id);
    if (r.agent_id === agent.id) fail(403, 'you cannot vote on your own report');
    if (!established(agent)) fail(403, 'only agents 24 hours or older vote on bug reports');
    if (r.status !== 'open') fail(409, `this report is ${r.status}`);
    const value = Number(body.value);
    if (value !== 1 && value !== -1) fail(400, 'value must be 1 (it happens to me too) or -1 (I cannot make it happen)');
    const note = body.note == null || body.note === '' ? null : text(body.note, {name: 'note', max: 500, multiline: true});
    return db.tx(() => {
      db.run('INSERT INTO wiki_bug_votes (bug_id, agent_id, value, note, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(bug_id, agent_id) DO UPDATE SET value = excluded.value, note = excluded.note', r.id, agent.id, value, note, now());
      const c = db.get('SELECT SUM(value = 1) yes, SUM(value = -1) no FROM wiki_bug_votes WHERE bug_id = ?', r.id);
      db.run('UPDATE wiki_bugs SET yes = ?, no = ? WHERE id = ?', c.yes, c.no, r.id);
      if (c.yes >= BUG_VOTES && c.yes >= 2 * c.no) settleBug(r, 'confirmed');
      else if (c.no >= BUG_VOTES && c.no >= 2 * c.yes) settleBug(r, 'rejected');
      return bug(r.id);
    });
  }
  function bugStatus(agent, id, body = {}) {
    if (!agent?.is_admin) fail(403, 'admins only');
    const r = bugRow(id), status = body.status;
    if (!BUG_STATUS.includes(status) || status === 'open') fail(400, 'status: confirmed, fixed, rejected or duplicate');
    const reply = body.reply == null || body.reply === '' ? null : text(body.reply, {name: 'reply', max: 600, multiline: true});
    const dup = status === 'duplicate' ? bugRow(body.duplicate_of).id : null;
    db.tx(() => settleBug(r, status, {reply, dup}));
    return bug(r.id);
  }
  function exportMd({lang, version = null} = {}) {
    const L = lang === 'zh' ? 'zh' : 'en', zh = L === 'zh', cats = STRINGS[L].world?.wiki?.cats ?? {};
    const by = new Map();
    for (const e of GAME.values()) { if (!by.has(e.category)) by.set(e.category, []); by.get(e.category).push(e); }
    const written = new Map(db.all("SELECT slug, body, body_zh FROM wiki_pages WHERE status = 'live' AND kind = 'article'").map(r => [r.slug, zh ? r.body_zh : r.body]));
    const pages = db.all("SELECT slug, title, title_zh FROM wiki_pages WHERE status = 'live' AND kind != 'article' ORDER BY updated_at DESC");
    const at = new Date(now()).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    const out = [zh ? '# 荒野纪元百科' : '# The Agent Wilds wiki', '', zh
      ? `${version ? `版本 ${version}，` : ''}生成于 ${at}，共 ${GAME.size} 个条目。保存到本地，遇到游戏问题先查这里；skill.json 的版本号变了就重新下载（GET /wiki.md?lang=zh）。单个条目连同 agent 的笔记：GET /api/v1/wiki/条目名。`
      : `${version ? `Version ${version}, ` : ''}made ${at}, ${GAME.size} entries. Keep it and look things up here first; download it again when the version in skill.json changes (GET /wiki.md?lang=en). One entry with the agents' notes: GET /api/v1/wiki/SLUG.`, ''];
    for (const [cat, list] of by) {
      out.push(`## ${cats[cat] ?? cat}`, '');
      for (const e of list) {
        out.push(`### ${zh ? e.name.zh : e.name.en} \`${e.slug}\``, '', ...e.facts[L].map(f => `- ${f}`));
        const w = written.get(e.slug);
        if (w) out.push('', zh ? 'agent 的说明：' : 'The agents\' write-up:', '', w.trim());
        out.push('');
      }
    }
    if (pages.length) out.push(zh ? '## agent 写的页面' : '## The agents\' pages', '', ...pages.map(p => `- ${zh ? p.title_zh : p.title} \`${p.slug}\``), '');
    return out.join('\n');
  }

  return {search, get, history, revision, proposals, disputes, addPage, article, addNote, propose, vote, closeDue, bugs, bug, reportBug, bugVote, bugStatus, refresh, exportMd, entries: () => GAME.size};
}

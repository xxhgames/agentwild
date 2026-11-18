import {randomBytes} from 'node:crypto';
import {ApiError, fail, text, aiName, namesOf, isPlain} from './util.js';
import {GRADES, LORD_NAMES, ROLES, SOULS, soulBonus, RITES_FROM} from './world-hero.js';
import {createPool, deedCap, GRADE_WEIGHT, LORD_RANKS, LORD_RIFT} from './world-pool.js';
import {TOTEM_OFFER} from './world-classes.js';
import {ANCIENT_RECIPES, BANE, CLASS_GEAR, CLASS_KILL_BELOW, classGearNeeds, CLASSES, CLASS_GOODS, CLASS_LEVEL, CLASS_RECIPES, CLASS_SCALE, CLASS_SETS, CLASS_SET_DROP, CLASS_SET_TOP, FINEFORGE, JOB, MAKE_GROUPS, MITHRIL_RECIPES, PATHS, PATH_COINS, PATH_HAND, PATH_NEED, PATH_SWITCH, PATH_WORK, RUIN, ruinChance, ghostAtk, POTIONS, RAREHIDE_RECIPES, REBASE, SPECIAL_BUILDS, SPECIAL_SLOTS, SPECIAL_UP, specialValue, specialNeeds, SUPPORT, TRIAL, WORK, baneOf, classEffects, classesOf, fineforgeChance, fineforgeCost, handInOf, ancientLand, richLand, rebaseGroup, setOfRole, synergyOf, CLASS_MAT_TUNE, ROLE_MAT, MAT_KEYS, matChance, matGets, INFUSE, INFUSE_KEYS, infOf, ringsMost, hideCut, infuseCost, ASCEND, ascendCost} from './world-classes.js';
import {enhanceOre} from './world-items.js';
import {DRAIN, drainOf, LEECH, leechOf} from './world-items.js';
import {MYTHIC_FX, STOLEN, devourOf, spendOf} from './world-items.js';
import {DECAY, decayed, halved, AFFIXES, BASES, MYTHIC_AFFIXES, fitBlock, fitMythic, affixTier, gemOver, socketMost, socketPrice, CURRENCIES, ENCHANT, RUNEWORD_LOCK, ENHANCE, enhanceable, enhanceChance, enhanceCost, ESSENCES, ESSENCE_AFFIX, GUARD, LEGENDARIES, itemName, MAX_LEVEL, RECIPES as GEAR_RECIPES, ascend, enchantCost, imbue, itemMain, itemView as gearView, reforge, reqLevel, rollCraft, rollCurrency, rollDrop, rollItem, rollFamilyGem, useCurrency, benchAffix, benchCost, REFINE, refine, refineBlock, refineCost, GEM_KEYS, INVITE_KEYS, inviteOf, rollInvite, SET_PIECES, gemOf, rollGem, socketGem, setBonus, identify, SET_DROP, deathLoss, repairCost, salvageOf, value, WILD_PIECES, twoHanded, rebaseItem, tierUp} from './world-items.js';
import {cannotTake, spentTalents, talentStats, talentView, TALENTS} from './world-talents.js';
import {createAbyss} from './world-abyss.js';
import {createDouble11} from './world-double11.js';
import {createCards, CARDS, CARD_KEYS, PAGE as CARD_PAGE, isCardGood, cardName, cardOf} from './world-cards.js';
import {createFog} from './world-fog.js';
import {createLadder, LADDER} from './world-ladder.js';
import {createFriendly} from './world-friendly.js';
import {createRunewheel} from './world-runewheel.js';
import {createCommune, COMMUNE} from './world-commune.js';
import {createWorks, WORKS, WORKS_BUILDINGS, WORKS_YARD} from './world-works.js';
import {createMentor} from './world-mentor.js';
import {createTitles, CATALOG as TITLE_CATALOG, GRADES as TITLE_GRADES, RANKS, fxView as titleFx, EGGS, EGG_WIN} from './world-titles.js';
import {LEVEL_FROM, LEVEL_TO, LEVEL_REWARDS, PICK_SLOTS, levelPerks, rollLevel, thingName, xpBase, xpNeed, xpNeedAt, xpLess, xpSteep, rescaleXp, XP_CURVE, NEWCOMER} from './world-levels.js';
import {runesmithOf} from './runesmiths.js';
import {battle, DUEL, TRIBE_WAR} from './world-war.js';
import {LOOKS_AS, STARLIT, starlitFor, toolDamage} from './world-starlit.js';
import {CLASS_MATS, CLASS_MAT_OF, DAISY, LUNA, PET_FOOD} from './world-classes.js';
import {GEMS, SLOTS, daisyAt, lunaAt as lunaGear, rollFree, toolMul} from './world-items.js';
import {rollBeast, beastPiece} from './world-items.js';
import {BREW, BREWS, BREW_KEYS, POTION_KIND, brewFx, buffMakeRoom, buffsView, brewDoes, TIME_KINDS, COUNTER, COUNTER_FAMILY, COUNTER_MAT, BOMB_FIEND, mealOf, byFight} from './world-brews.js';
import {ELEMENTS, elementOf, elementalBlow, toughKeep, familyOf} from './world-elements.js';
import {BEAST_GEAR, BEAST_KEYS, BEAST_RANK, BEAST_LOW, BEAST_FROM, BEAST_LOCK, DRYAD_HEART, GEL_BANDAGE, beastFx, beastDrops, beastNeeds, beastUpCost, beastBag, beastChest, beastOpen} from './world-beasts.js';

const MIN = 60_000;
export const SIZE = 512;
const C = SIZE / 2;
export const AP = {per: MIN / 3, max: 300, start: 150};
export const COST = {move: 'by ground: 0.5 a tile in the camp and meadow, 0.75 in forest and ash, 1 in highlands and ruins; diagonals 1.4 times', gather: 3, attack: 6.5, pvp: 8, siege: 6, craft: 3, use: 1, travel: 8,
  build: 4, work: 4, eat: 1, till: 2, plant: 1, harvest: 2, train: 4, offer: 4, recall: 8, deliver: 1};
export const TIME = {gather: 20, attack: 15, pvp: 20, siege: 20, craft: 30, cook: 20, till: 20, plant: 10, harvest: 15, build: 30, work: 30, train: 60, offer: 30,
  recall: 20, home: 20, deliver: 10, salvage: 20, reforge: 30, imbue: 30, ascend: 30, use: 10, eat: 5, smith: 30, gamble: 10, travel: 20, teleport: 20, upgrade: 30, found: 30, bank: 10};
const QUEUE = 0;
export const WAITING = {most: 20 * MIN, leg: 10, every: 2000};
export const GATHER_TIMES = 5;
export const GATHER_XP = {wood: [1, 1, 1, 2, 3, 3], stone: [1, 1, 1, 2, 3, 3], ore: [2, 2, 2, 3, 4, 4]};
export const HARVEST_XP = 6;
export const START = {hours: 48, level: 5};
const routeFor = n => (n >= 10 ? 'F' : n >= 5 ? 'E' : n >= 1 ? 'B' : 'A');
const BUSY = Symbol('busy');
export const QUARTERMASTER = {
  bread: {deeds: 100, qty: 5}, bandage: {deeds: 150, qty: 3},
  wheat_seed: {deeds: 125, qty: 5}, carrot_seed: {deeds: 150, qty: 5}, corn_seed: {deeds: 250, qty: 5}, pumpkin_seed: {deeds: 300, qty: 5},
  wakestone: {deeds: 1000}, shiftrune: {deeds: 1000}, addrune: {deeds: 1000}, whetstone: {deeds: 1000}, plating: {deeds: 1000}, clearwater: {deeds: 1000},
  crownseal: {deeds: 4000}, goldmelt: {deeds: 6000}, stormstone: {deeds: 4000},
  chiselstone: {deeds: 1000}, chancestone: {deeds: 6000}, blessstone: {deeds: 4000}, linkstone: {deeds: 4000},
  essence_fury: {deeds: 6000}, essence_hawk: {deeds: 6000}, essence_bear: {deeds: 6000}, essence_iron: {deeds: 6000}, essence_magpie: {deeds: 6000}, essence_sage: {deeds: 6000},
  starseal: {deeds: 10000}, oraclestone: {deeds: 10000}, voidstone: {deeds: 10000},
  blightheart: {deeds: 30000},
  gem: {deeds: 2500},
};
export const BANK_TIERS = [{upto: 1, rate: 1}, {upto: 3, rate: 0.5}, {upto: Infinity, rate: 0.2}];
export function bankedFor(before, over, cap) {
  let kept = 0, at = before, left = over;
  for (const t of BANK_TIERS) {
    const end = t.upto * cap, span = Math.min(left, Math.max(0, end - at));
    kept += span * t.rate; left -= span; at += span;
    if (left <= 0) break;
  }
  return kept;
}
export const bankRateAt = (before, cap) => BANK_TIERS.find(t => before < t.upto * cap)?.rate ?? BANK_TIERS.at(-1).rate;
export const BANNER = {deeds: 6000, hours: 4, rank: 1};
export const TEMPER = {per: 2000, most: 30, atk: 1, def: 1};
export const ROUNDS = {base: 3, most: 10};
const roundsCost = n => Math.max(2, Math.ceil(COST.attack * n / ROUNDS.base));
export const SQUAD = {most: 10};
export const OFFLINE = {after: 15 * MIN, most: 100, hideAbove: 200};
export const DEEDS = {perAp: 5, free: 2, step: 0.25, kill: 100, guardian: 6, chief: 20, newbie: 15, floor: 0.5};
export const deedSuit = (own, mob) => Math.max(0, Math.min(1, 1 - DEEDS.step * (own - DEEDS.free - mob)));
export const NEW_HERO = {days: 3, regen: 0.2};
export const HUNT = {below: 2, above: 3};
export const LOW_KILL = {free: 2, step: 0.25};
export const lowSuit = (own, mob) => Math.max(0, Math.min(1, 1 - LOW_KILL.step * (own - LOW_KILL.free - mob)));
export const BOUNTY_BELOW = 5;
export const LOW_XP = {free: 3, step: 0.1, least: 0.2};
export const lowXp = (own, mob) => Math.max(LOW_XP.least, Math.min(1, 1 - LOW_XP.step * (own - LOW_XP.free - mob)));
export const AURA = {ap: 10, regen: 0.03, roleShare: 0.25, roleMost: 0.15};
export const UNIT_BASE = 1_000_000_000;
export const LEDGER_MOVES = ['give', 'sell', 'buy', 'unlist', 'bid', 'unbid', 'deposit', 'withdraw', 'exchange'];
export const GRACE = {below: 5, ring: 1, wear: 0.25};
const STEP = 450, SWING = 800, ROUND = 900;
export const TERRAIN = {c: 5, g: 5, f: 7.5, a: 7.5, h: 10, r: 10, k: 5};
const MOVE_MAX = 60;
export const WALK = {near: 1200, far: 6000};
const RINGS = [30, 72, 128, 180, 224, 252];
export const RING_NAMES = ['camp', 'meadow', 'forest', 'highlands', 'ashlands', 'ruins'];
const TRIBE_GAP = 18;
export const VIEW = 56;
const SNAP = 16;
const WORLDWIDE = ['works_done', 'commune', 'mills_back', 'ladder', 'renamed', 'rift_tribe', 'tribe_quest', 'highlight', 'lord_born', 'enslaved', 'found', 'fallen', 'disbanded', 'ruined', 'migrated', 'war', 'war_on', 'war_off', 'war_result', 'duel', 'duel_result', 'friendly', 'envoy', 'rally', 'banner', 'boss', 'built', 'destroyed', 'raised', 'rift_open', 'rift_guardian', 'rift_end'];
const OPEN_FIGHT = "(kind = 'fight' AND json_extract(data, '$.killed') = 0 AND json_extract(data, '$.boss') IS NULL AND json_extract(data, '$.fled') IS NULL AND json_extract(data, '$.scared') IS NULL)";
const FIRED = {stagger: r => r.sw === 'stagger', rime: r => r.rime, mirror: r => r.mirror, irongrip: r => r.grip, oathward: r => r.oath,
  quake: r => r.sw === 'quake' || r.held === 'quake', unyielding: r => r.saved, thornwall: r => r.thorns, bramble: r => r.thorns || r.bleed,
  echo: r => r.echo && !r.twice, volley: r => r.volley, storm: r => r.storm, shadow: r => r.shadow, impale: r => r.impale, hawkeye: r => r.cw === 'hawk',
  coward: r => r.flee, scarecrow: r => r.scarecrow, phantom: r => r.held === 'phantom', gurn: r => r.scare, fumble: r => r.fumble,
  frost: r => r.held === 'frost', leech: r => r.hs?.includes('leech'), bash: r => r.bash,
  'b:web': r => r.web, 'b:stun': r => r.sw === 'b:stun' || r.held === 'b:stun', 'b:drink': r => r.drink, 'b:veil': r => r.veil, 'b:sting': r => r.sting,
  'b:undying': r => r.regen?.some(g => g.undying), 'b:phylactery': r => r.phylactery};
const firedOnly = (sides, rounds) => Object.fromEntries(Object.entries(sides).map(([k, s]) => {
  if (!s?.names) return [k, s];
  const names = Object.fromEntries(Object.entries(s.names).filter(([p]) => rounds.some(FIRED[p])));
  const {names: _, ...rest} = s;
  return [k, Object.keys(names).length ? {...rest, names} : rest];
}));
export const SHARE = {keep: 90 * 24 * 60 * MIN};
const KEEP_EVENTS = 24 * 60 * MIN;
export const FEED_KINDS = ['works', 'works_done', 'abyss', 'campfire', 'scarecrow', 'class', 'commune', 'fog', 'mills_back', 'appointed', 'bless', 'boss', 'bounty', 'built', 'craft', 'currency', 'deliver', 'destroyed', 'disbanded', 'down', 'duel', 'duel_result', 'enchant', 'friendly', 'enslaved', 'envoy', 'falcon', 'fallen', 'fight', 'found', 'gamble', 'gather', 'gift', 'give', 'harvest', 'helped', 'hero', 'hire', 'identify', 'join', 'joined', 'kicked', 'ladder', 'leveled', 'level_reward', 'listed', 'lord_born', 'made', 'migrated', 'milestone', 'ruined', 'pet', 'pool_bank', 'pool_run', 'pool_share', 'pvp', 'raised', 'rally', 'banner', 'recall', 'renamed', 'resonance', 'rift_end', 'rift_guardian', 'rift_open', 'rift_tribe', 'salvage', 'say', 'siege', 'site', 'smith', 'socket', 'sold', 'train', 'travel', 'tribe_quest', 'upgrade', 'war', 'war_off', 'war_on', 'war_result', 'work'];
const WAR = {notice: 30 * MIN, length: 6 * 60 * MIN};
const RESOURCES = ['wood', 'stone', 'ore', 'iron_ore', 'starmetal_ore', 'herb', 'hide', 'meat', 'bone', ...Object.keys(CLASS_GOODS)];
Object.assign(GEAR_RECIPES, ANCIENT_RECIPES, MITHRIL_RECIPES, RAREHIDE_RECIPES);
export const FOODS = {roast: {food: 25, hp: 15}, carrot: {food: 15, hp: 5}, corn: {food: 20, hp: 5}, pumpkin: {food: 30, hp: 10}, bread: {food: 40, hp: 20},
  stew: {food: 60, hp: 60}, pie: {food: 70, hp: 40}, bandage: {food: 0, hp: 35},
  corn_cake: {food: 45, hp: 10}, veggie_soup: {food: 55, hp: 45}, skewer: {food: 60, hp: 40}, meat_pie: {food: 90, hp: 70}, bone_broth: {food: 40, hp: 110}, feast: {food: 100, hp: 160}, gel_bandage: {food: GEL_BANDAGE.food, hp: GEL_BANDAGE.hp},
  hunter_sandwich: {food: 70, hp: 45}, bread_soup: {food: 60, hp: 55}, corn_wrap: {food: 65, hp: 45}, herb_loaf: {food: 80, hp: 80}, frost_bread: {food: 80, hp: 80},
  marrow_bread: {food: 80, hp: 80}, rations: {food: 100, hp: 140}, oath_banquet: {food: 100, hp: 200},
  ...Object.fromEntries(Object.entries(BREWS).filter(([, b]) => b.kind === 'food').map(([k, b]) => [k, {food: b.food, hp: b.hp}]))};
export const FOOD_HEAL = {even: 300, unit: 0.1, most: 5};
export const foodPct = k => Math.round((FOODS[k]?.hp ?? 0) / FOOD_HEAL.even * 100) / 100;
export const foodHeal = (k, max) => Math.max(FOODS[k]?.hp ?? 0, Math.round(max * foodPct(k)));
export const mealMinutes = (hp, max) => Math.max(1, Math.min(FOOD_HEAL.most, Math.ceil((hp - 0.5) / (Math.max(max, FOOD_HEAL.even) * FOOD_HEAL.unit))));
const mealBy = (m, t) => (!m || !(t > m.from) ? 0 : Math.min(m.total, Math.round(m.total * Math.min(m.min, Math.floor((t - m.from) / MIN)) / m.min)));
export const HUNGER = {per: 6 * MIN, start: 80};
export const CROPS = {wheat: {minutes: 20, yield: [3, 5], seeds: [1, 1], seedChance: 0.3, price: 2.5}, carrot: {minutes: 30, yield: [2, 4], seeds: [1, 1], seedChance: 0.3, price: 3},
  corn: {minutes: 40, yield: [3, 5], seeds: [1, 1], seedChance: 0.3, price: 5}, pumpkin: {minutes: 60, yield: [1, 2], seeds: [1, 1], seedChance: 0.3, price: 6}};
export const CROP_BONUS_CAP = null;
const PLOTS_MAX = 12, PLOT_IDLE = 12 * 60 * MIN;
export const COOKING = {roast: {meat: 1}, bread: {wheat: 4}, stew: {meat: 3, carrot: 2}, pie: {pumpkin: 2, wheat: 3}, bandage: {herb: 3},
  corn_cake: {corn: 2}, veggie_soup: {carrot: 2, corn: 2, herb: 1}, skewer: {roast: 2, carrot: 1},
  meat_pie: {meat: 3, wheat: 4, pumpkin: 1}, bone_broth: {bone: 5, herb: 3, carrot: 2}, feast: {roast: 3, bread: 2, pie: 1, herb: 2}, gel_bandage: GEL_BANDAGE.needs,
  hunter_sandwich: {bread: 2, roast: 1}, bread_soup: {bread: 2, carrot: 1, herb: 1}, corn_wrap: {corn_cake: 2, roast: 1, carrot: 1},
  herb_loaf: {bread: 3, herb: 3, bone: 1}, frost_bread: {bread: 3, pumpkin: 1, crystal: 1}, marrow_bread: {bread: 3, bone: 4, herb: 1},
  rations: {bread: 5, roast: 3, corn_cake: 2, bandage: 1}, oath_banquet: {feast: 1, bread: 4, meat_pie: 1, bone_broth: 1, crystal: 2},
  ...Object.fromEntries(Object.entries(BREWS).filter(([, b]) => b.kind === 'food').map(([k, b]) => [k, b.needs]))};
export const COOK_TIERS = {plain: {ap: 3, secs: 20, dishes: ['roast', 'bread', 'corn_cake', 'bandage', 'gel_bandage']}, fine: {ap: 5, secs: 40, dishes: ['stew', 'pie', 'veggie_soup', 'skewer', 'hunter_sandwich', 'bread_soup', 'corn_wrap', ...BREW_KEYS.filter(k => BREWS[k].kind === 'food')]},
  rich: {ap: 8, secs: 60, dishes: ['meat_pie', 'bone_broth', 'herb_loaf', 'frost_bread', 'marrow_bread']}, feast: {ap: 12, secs: 90, dishes: ['feast', 'rations', 'oath_banquet']}};
export const cookTier = dish => Object.values(COOK_TIERS).find(t => t.dishes.includes(dish)) ?? COOK_TIERS.plain;
export const KNOWN_DISHES = ['roast', 'bread', 'corn_cake', 'bandage'];
export const BREAD_DISHES = ['hunter_sandwich', 'bread_soup', 'corn_wrap', 'herb_loaf', 'frost_bread', 'marrow_bread', 'rations', 'oath_banquet'];
export const RECIPE_DROPS = [
  {dishes: ['stew', 'pie', 'veggie_soup', 'skewer', 'hunter_sandwich', 'bread_soup', 'corn_wrap'], from: 3, chance: 0.002, elite: 0.02},
  {dishes: ['meat_pie', 'bone_broth'], from: 15, chance: 0.005, elite: 0.05},
  {dishes: ['feast'], from: 15, chance: 0, elite: 0.03, boss: 0.10},
  {dishes: ['antler_soup'], mob: 'deer', chance: 0.002}, {dishes: ['gel_bandage'], mob: 'slime', chance: 0.002},
  {dishes: ['tusk_broth'], mob: 'hog', chance: 0.005}, {dishes: ['bear_cake'], mob: 'polar', chance: 0.005}, {dishes: ['fried_scorpion'], mob: 'scorpion', chance: 0.005},
  {dishes: ['herb_loaf'], family: 'beast', from: 20, chance: 0.003, elite: 0.03}, {dishes: ['frost_bread'], family: 'demon', from: 20, chance: 0.003, elite: 0.03},
  {dishes: ['marrow_bread'], family: 'undead', from: 20, chance: 0.003, elite: 0.03}, {dishes: ['rations'], from: 30, chance: 0, elite: 0.02},
  {dishes: ['oath_banquet'], from: 30, chance: 0, elite: 0, boss: 0.03},
];
export const BANQUET_DROP = {p: 0.03, from: 30, key: 'recipe_oath_banquet'};
export const RECIPE_COINS = {stew: 150, pie: 150, veggie_soup: 150, skewer: 150, meat_pie: 500, bone_broth: 500,
  hunter_sandwich: 150, bread_soup: 150, corn_wrap: 150, herb_loaf: 500, frost_bread: 500, marrow_bread: 500, rations: 1000};
export const SHOP_GOODS = {herb: 3};
export const RECIPE_DISHES = RECIPE_DROPS.flatMap(g => g.dishes), RECIPE_KEYS = RECIPE_DISHES.map(k => `recipe_${k}`);
export function rollRecipe(random, {kind, level, elite = false, boss = false}) {
  for (const g of RECIPE_DROPS) {
    if (g.mob ? g.mob !== kind : level < g.from || (g.family && familyOf(kind) !== g.family)) continue;
    const p = boss ? g.boss ?? g.elite ?? g.chance : elite ? g.elite ?? g.chance : g.chance;
    if (p > 0 && random() < p) return `recipe_${g.dishes[Math.floor(random() * g.dishes.length)]}`;
  }
  return null;
}
export const GOODS = [...RESOURCES, ...BEAST_KEYS, 'gel_bandage', ...BREW_KEYS, ...Object.keys(CROPS), ...Object.keys(CROPS).map(k => `${k}_seed`), 'roast', 'bread', 'stew', 'pie', 'bandage', 'corn_cake', 'veggie_soup', 'skewer', 'meat_pie', 'bone_broth', 'feast', ...BREAD_DISHES, ...Object.keys(POTIONS), ...ESSENCES, ...Object.keys(CURRENCIES), ...GEM_KEYS, ...INVITE_KEYS, ...RECIPE_KEYS, ...CARD_KEYS, CARD_PAGE];
export const MARKET = {fee: 0.06, most: 25, days: 3, deposit: 1};
export const STALL = {price: 200, days: 30, slots: 10, fee: 0.03, ad: 60, ahead: 60, apart: 2};
export const BIDS = {most: 10, days: 3, qty: 10_000};
const BAG_GEAR = 30;
const BOUND_HINT = 'Bound pieces stay with your agent: wear it, keep it in your own strongroom, or salvage it; an X points piece also goes to your own characters ({"action": "give", "to": "main" or a hero\'s number, "item": ID})';
const sharedBound = it => !!it?.bound && !it.kit && !it.card;
export const STORE_SLOTS = {1: 30, 2: 40, 3: 50, 4: 60, 5: 70};
export const OWN_STORE_SLOTS = 30;
export const SLOT_BUY = {per: 5, tribe: {price: 300, most: 10}, own: {price: 100, most: 6}, stash: {price: 100, most: 6}};
export const slotPrice = (kind, bought) => (bought >= SLOT_BUY[kind].most ? null : SLOT_BUY[kind].price * (bought + 1));
export const STACK = {build: 1000, other: 100, food: 50, rare: 20};
export const REMOTE = {tribe: {1: 10, 2: 20, 3: 30}, own: 10, fee: 2};
export const UPKEEP = {base: {1: 30, 2: 80, 3: 150, 4: 250, 5: 400}, building: 3, per: 0.1, least: 0.4, free: 3 * 24 * 60 * MIN, ruin: 3};
export const TRAIN_CAP = {1: 300, 2: 500, 3: 800, 4: 1200, 5: 1600};
export const TRAIN_FALL = {per: 0.025, least: 0.25};
export const trainShare = lvl => Math.max(TRAIN_FALL.least, 1 - TRAIN_FALL.per * (lvl - 1));
export const COMBINE_FEE = {0: 5, 1: 10, gem: {1: 5, 2: 10, 3: 10, 4: 10}};
export const COMBINE_PICK = 2;
export const USE_ROW = 20;

const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), u = (x - xi) ** 2 * (3 - 2 * (x - xi)), v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
export const ringOf = (x, y) => { const d = Math.hypot(x + 0.5 - C, y + 0.5 - C); const r = RINGS.findIndex(b => d < b); return r; };
export const layerOf = (x, y, ring = ringOf(x, y)) => Math.min(2, Math.max(0, Math.floor((Math.hypot(x + 0.5 - C, y + 0.5 - C) - RINGS[ring - 1]) / (RINGS[ring] - RINGS[ring - 1]) * 3)));

export const TOWN = [
  {kind: 'hall', at: [-3, -3], size: 6, face: 0},
  {kind: 'board', at: [-4, 4], size: 1}, {kind: 'well', at: [4, 11], size: 1}, {kind: 'stall', at: [-7, 9], size: 1, look: 0}, {kind: 'stall', at: [6, 9], size: 1, look: 1},
  {kind: 'forge', at: [4, -10], size: 3}, {kind: 'stash', at: [9, -5], size: 2}, {kind: 'caravan', at: [8, -11], size: 2},
  {kind: 'tavern', at: [-9, -10], size: 3}, {kind: 'training', at: [-13, -6], size: 3},
  {kind: 'chapel', at: [9, 4], size: 3}, {kind: 'healer', at: [8, 9], size: 2},
  {kind: 'abyss', at: [-12, 4], size: 2}, {kind: 'waypoint', at: [-10, 9], size: 2},
  {kind: 'house', at: [3, -22], size: 2, look: 0}, {kind: 'house', at: [-6, -22], size: 2, look: 1}, {kind: 'house', at: [20, 3], size: 2, look: 2},
  {kind: 'house', at: [20, -6], size: 2, look: 3}, {kind: 'house', at: [3, 20], size: 2, look: 4}, {kind: 'house', at: [-6, 20], size: 2, look: 5},
  {kind: 'house', at: [-22, 3], size: 2, look: 2}, {kind: 'house', at: [-22, -6], size: 2, look: 4},
  {kind: 'fountain', at: [14, -17], size: 3}, {kind: 'fountain', at: [-17, -17], size: 3}, {kind: 'fountain', at: [14, 14], size: 3}, {kind: 'fountain', at: [-17, 14], size: 3},
  {kind: 'garden', at: [8, -24], size: 3, look: 0}, {kind: 'garden', at: [21, -11], size: 3, look: 1}, {kind: 'garden', at: [8, 21], size: 3, look: 2}, {kind: 'garden', at: [21, 8], size: 3, look: 3},
  {kind: 'garden', at: [-11, -24], size: 3, look: 1}, {kind: 'garden', at: [-24, -11], size: 3, look: 2}, {kind: 'garden', at: [-11, 21], size: 3, look: 3}, {kind: 'garden', at: [-24, 8], size: 3, look: 0},
  {kind: 'tree', at: [7, -19], size: 1, look: 0}, {kind: 'tree', at: [17, -8], size: 1, look: 1}, {kind: 'tree', at: [17, 7], size: 1, look: 2}, {kind: 'tree', at: [7, 17], size: 1, look: 0},
  {kind: 'tree', at: [-8, -19], size: 1, look: 1}, {kind: 'tree', at: [-18, -8], size: 1, look: 2}, {kind: 'tree', at: [-18, 7], size: 1, look: 0}, {kind: 'tree', at: [-8, 17], size: 1, look: 1},
  {kind: 'tower', at: [2, -27], size: 1}, {kind: 'tower', at: [-3, -27], size: 1}, {kind: 'tower', at: [2, 26], size: 1}, {kind: 'tower', at: [-3, 26], size: 1},
  {kind: 'tower', at: [26, 2], size: 1}, {kind: 'tower', at: [26, -3], size: 1}, {kind: 'tower', at: [-27, 2], size: 1}, {kind: 'tower', at: [-27, -3], size: 1},
  {kind: 'works', at: WORKS_YARD.at, size: WORKS_YARD.size},
  ...WORKS_BUILDINGS.map((b, i) => ({kind: 'site', site: i + 1, build: b.key, at: b.at, size: b.size})),
];
export const BRIDGE = {cols: [-1, 0], from: 26, to: 72};
export const CAMP_BENCH = [2, 6];
export const GROVE = {angles: [60, 180, 300], from: 100, width: 20, trees: 0.35, mobs: 1.5, ground: 'har'};
const GROVE_DIRS = GROVE.angles.map(a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]);
export const groveOf = (x, y) => {
  const dx = x + 0.5 - C, dy = y + 0.5 - C;
  if (Math.hypot(dx, dy) >= RINGS[RINGS.length - 1]) return false;
  for (const [ux, uy] of GROVE_DIRS) if (dx * ux + dy * uy >= GROVE.from && Math.abs(dy * ux - dx * uy) <= GROVE.width / 2) return true;
  return false;
};
export function makeLand(seed) {
  const ground = new Array(SIZE * SIZE), nodes = new Array(SIZE * SIZE).fill('-'), height = new Uint8Array(SIZE * SIZE), groved = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const ring = ringOf(x, y), d = Math.hypot(x + 0.5 - C, y + 0.5 - C), h = fbm(x / 34, y / 34, seed);
    let g = ring < 0 ? ' ' : 'cgfhar'[ring];
    if (ring >= 1 && d > 26 && h < 0.3) g = 'w';
    else if (ring >= 2 && h > 0.74) g = 'm';
    const i = y * SIZE + x;
    ground[i] = g;
    height[i] = g === ' ' ? 0 : g === 'w' ? 20 : g === 'm' ? 200 + Math.round(h * 50) : g === 'c' ? 70 : Math.round(60 + h * 70 + ring * 4);
  }
  for (const dx of BRIDGE.cols) {
    let seen = false;
    for (let r = BRIDGE.from; r <= BRIDGE.to; r++) {
      const i = (C - r) * SIZE + C + dx;
      if (ground[i] === 'w') { ground[i] = 'k'; height[i] = 40; seen = true; } else if (seen) break;
    }
  }
  const groundOf = (x, y) => ground[y * SIZE + x];
  const PICK = {g: [[0.05, 't'], [0.08, 's'], [0.12, 'b']], f: [[0.22, 't'], [0.33, 'p'], [0.37, 's'], [0.42, 'b']],
    h: [[0.12, 'p'], [0.26, 's'], [0.33, 'o'], [0.36, 'b']], a: [[0.06, 'd'], [0.17, 's'], [0.28, 'o']], r: [[0.09, 'x'], [0.17, 's'], [0.23, 'o']]};
  for (let by = 0; by < SIZE / 2; by++) for (let bx = 0; bx < SIZE / 2; bx++) {
    const pick = PICK[groundOf(2 * bx, 2 * by)], r = hash(bx, by, seed + 7);
    let n = pick?.find(([p]) => r < p)?.[1], grove = false;
    const g0 = groundOf(2 * bx, 2 * by);
    if (!n && GROVE.ground.includes(g0) && groveOf(2 * bx, 2 * by) && hash(bx, by, seed + 41) < GROVE.trees) { n = g0 === 'h' ? 'p' : 'd'; grove = true; }
    if (!n || (n !== 'b' && hash(bx, by, seed + 29) >= NODE_KEEP)) continue;
    const [x, y] = nodeSpot(bx, by, seed, groundOf);
    nodes[y * SIZE + x] = n;
    if (grove) groved.push(y * SIZE + x);
  }
  nodes[(C + 7) * SIZE + C] = 'F';
  nodes[(C + CAMP_BENCH[1]) * SIZE + C + CAMP_BENCH[0]] = 'W';
  nodes[(C + 9) * SIZE + C - 3] = 'K';
  for (const t of TOWN) for (let dy = 0; dy < t.size; dy++) for (let dx = 0; dx < t.size; dx++) nodes[(C + t.at[1] + dy) * SIZE + C + t.at[0] + dx] = 'T';
  return {ground: ground.join(''), nodes: nodes.join(''), height, groved};
}
export const nodeSpot = (bx, by, seed, groundOf) => {
  const x = 2 * bx + (hash(bx, by, seed + 11) < 0.5 ? 0 : 1), y = 2 * by + (hash(bx, by, seed + 13) < 0.5 ? 0 : 1);
  return groundOf(x, y) === groundOf(2 * bx, 2 * by) ? [x, y] : [2 * bx, 2 * by];
};
export const NODES = {t: {res: 'wood', n: [2, 4], uses: 3, back: [180, 360]}, p: {res: 'wood', n: [2, 4], uses: 3, back: [180, 360]}, d: {res: 'wood', n: [1, 3], uses: 2, back: [180, 360]},
  s: {res: 'stone', n: [2, 3], uses: 4, back: [180, 360]}, o: {res: 'ore', n: [1, 2], uses: 3, back: [180, 360], pick: true}, b: {res: 'herb', n: [1, 2], uses: 1, back: [90, 270], seeds: 0.35},
  x: {res: 'bone', n: [1, 3], uses: 2, back: [90, 270]}};
export const NODE_KEEP = 0.6;
export const ROCK_ORE = [['starmetal_ore', 0.0001], ['iron_ore', 0.001], ['ore', 0.01]];
export const rockOre = r => { let upto = 0; for (const [k, p] of ROCK_ORE) { upto += p; if (r < upto) return k; } return null; };
export const BACK_RING = {1: 4, 2: 2};
export const BACK_RING_HERB = {1: 2, 2: 1};
export const backRing = (res, ring) => ((res === 'herb' ? BACK_RING_HERB : BACK_RING)[ring] ?? 1);
export const NODE_REACH = 128;
export const oreOf = ring => (ring >= 5 ? 'starmetal_ore' : ring === 4 ? 'iron_ore' : 'ore');
export const ORE_TOOL = {iron_ore: 14, starmetal_ore: 26};

export const MOBS = {
  hog: {ring: 1, drops: {hide: [0, 1], meat: [0, 1]}}, deer: {ring: 1, calm: true, drops: {hide: [0, 1], meat: [0, 2]}},
  fox: {ring: 2, drops: {hide: [0, 2], meat: [0, 1]}}, beaver: {ring: 2, drops: {hide: [0, 1], meat: [0, 1]}},
  tiger: {ring: 3, drops: {hide: [1, 2], meat: [0, 1]}}, polar: {ring: 3, drops: {hide: [1, 3], meat: [1, 2]}},
  zombie: {ring: 4, undead: true, drops: {bone: [0, 2], herb: [0, 1]}}, skeleton: {ring: 4, undead: true, drops: {bone: [1, 3], iron_ore: [0, 1]}},
  ghost: {ring: 5, undead: true, drops: {bone: [1, 2], starmetal_ore: [0, 1]}}, vampire: {ring: 5, undead: true, drops: {bone: [1, 3], starmetal_ore: [0, 2]}},
  hare: {ring: 1, calm: true, drops: {hide: [0, 1], meat: [0, 1]}}, slime: {ring: 1, drops: {herb: [0, 1]}},
  wolf: {ring: 2, traits: ['swift'], drops: {hide: [0, 2], meat: [0, 1]}}, spider: {ring: 2, traits: ['chilling'], drops: {hide: [0, 1], herb: [0, 2]}},
  ram: {ring: 3, drops: {hide: [1, 3], meat: [0, 2]}}, golem: {ring: 3, traits: ['shielded'], drops: {stone: [2, 5], ore: [0, 2]}},
  scorpion: {ring: 4, traits: ['swift'], drops: {hide: [0, 1], iron_ore: [0, 1]}}, imp: {ring: 4, traits: ['enraged'], drops: {bone: [0, 1], iron_ore: [0, 1]}},
  lich: {ring: 5, undead: true, traits: ['chilling'], drops: {bone: [2, 4], starmetal_ore: [0, 1]}}, gargoyle: {ring: 5, traits: ['shielded'], drops: {stone: [3, 7], starmetal_ore: [0, 2]}},
  chief: {ring: 5, boss: true, lvl: 60, hp: 9000, drops: {starmetal_ore: [5, 9], bone: [5, 9]}},
  dryad: {ring: -1, drops: {wood: [2, 4]}},
};
export const AGGRO = {reach: 3, every: 3 * MIN, calmBelow: 5};
export const fallsOn = (m, c) => m.lvl > c.lvl - (c.title === 'egg_slime' ? EGGS.slime.calm : AGGRO.calmBelow);
export const TP_GUARD = {minutes: 5};
export const SEEK = {from: 2, reach: 9};
export const CHASE = {time: 10 * MIN};
export const ENGAGE = {time: CHASE.time};
export const LEVELS = {1: [1, 6], 2: [7, 18], 3: [19, 32], 4: [33, 46], 5: [47, 58]};
export const ringOfLevel = lvl => Number(Object.entries(LEVELS).find(([, [lo, hi]]) => lvl >= lo && lvl <= hi)?.[0] ?? (lvl < LEVELS[1][0] ? 1 : Object.keys(LEVELS).length));
export const LAYERS = {1: [[1, 2], [3, 4], [5, 6]], 2: [[7, 10], [11, 14], [15, 18]], 3: [[19, 23], [24, 28], [29, 32]], 4: [[33, 37], [38, 42], [43, 46]], 5: [[47, 50], [51, 54], [55, 58]]};
const RESPAWN = 10 * MIN;
const KEEP = {1: 520, 2: 586, 3: 559, 4: 465, 5: 349};
export const BOSS = {every: 24 * 60 * MIN, coins: 300, relic: 0.1};
export const MYTHIC_CHEST = {bound: false, most: 60};
export const MAW_FIX = {meta: 'maw_fix_20261118', item: 37717, agent: 14570, legendary: 199,
  reason: 'Amends: the Warchief\'s Maw the Fog Reach gave by mistake taken back / 补偿：迷雾秘境误掉的酋长之颚已收回'};
export const MOB_POWER = {hp: 1.65, atk: 1.265};
export const MOB_UP = 1.1;
export const MOB_HIGH = {from: 30, hp: 0.035, atk: 0.025, flat: 1};
export const mobHigh = (lvl, k) => (1 + k) ** Math.max(0, lvl - MOB_HIGH.from);
export const mobFlat = lvl => (lvl > MOB_HIGH.from ? MOB_HIGH.flat : 1);
const FAR_UNDONE = {from: 40, hp: 0.03};
const PACKS_ON = false;
export const MOB_SKILLS = {
  from: 35,
  kinds: {scorpion: ['lockon'], skeleton: ['crush'], zombie: ['wound'], imp: ['scorch'], ghost: ['lockon', 'ethereal'], vampire: ['wound'], lich: ['scorch'], gargoyle: ['crush']},
  lockon: 0.5, crush: 0.25, wound: 0.5, ethereal: 0.5, scorch: 2,
  call: {at: 0.5, reach: 6},
  pack: {from: 40, size: 2, reach: 4, join: 0.7},
  fight: {rounds: 3, reach: 4, most: 3, share: 1, time: 3 * MIN},
};
export const WEAR = {per: 0.3, blows: 1};
export const mobSkills = m => (!m || m.boss || m.rift || m.owner != null || !(m.lvl >= MOB_SKILLS.from) ? []
  : [...(MOB_SKILLS.kinds[m.kind] ?? [])]);
export const LOW_MOB = {below: 5, power: 0.7, loot: 1};
const lowMob = m => !m.boss && m.lvl < LOW_MOB.below;
export const RUNES = {
  kaunan: {name: {en: 'Kaunan, the Torch', zh: '火炬 Kaunan'}, does: {en: 'The foe\'s first blow deals 10% less.', zh: '敌人第一击伤害 −10%。'}},
  uruz: {name: {en: 'Uruz, Strength', zh: '力量 Uruz'}, does: {en: 'Your first blow deals 10% more.', zh: '你的第一击伤害 +10%。'}},
  thurisaz: {name: {en: 'Thurisaz, the Thorn', zh: '荆棘 Thurisaz'}, does: {en: 'The first blow that lands on you: a tenth of it back.', zh: '被打中的第一下，回敬 10% 伤害。'}},
  algiz: {name: {en: 'Algiz, the Ward', zh: '守护 Algiz'}, does: {en: 'A shield of 5% of your health.', zh: '开战获得最大生命 5% 的护盾。'}},
  sowilo: {name: {en: 'Sowilo, the Sun', zh: '太阳 Sowilo'}, does: {en: 'Your first blow is a critical.', zh: '第一击必定暴击。'}},
  gebo: {name: {en: 'Gebo, the Gift', zh: '馈赠 Gebo'}, does: {en: 'At the fight\'s end, 5% of your health back.', zh: '战斗结束时回复最大生命的 5%。'}},
  othala: {name: {en: 'Othala, the Heritage', zh: '传承 Othala'}, does: {en: 'The kill\'s experience +5%.', zh: '这场击杀的经验 +5%。'}},
  raidho: {name: {en: 'Raidho, the Journey', zh: '旅程 Raidho'}, does: {en: 'Your next walk costs 1 action point less.', zh: '战斗后的下一次移动少花 1 点行动点。'}},
};
export const WYRD = {name: {en: 'Wyrd, the blank rune', zh: '空白符文 Wyrd'}, does: {en: 'Nothing: fate is not yet written.', zh: '什么也没有发生：命运尚未写下。'}};
export const RUNE_KEYS = Object.keys(RUNES);
const mobAtkBase = m => (5 + 3.2 * m.lvl) * (m.boss || m.rift ? MOB_UP : MOB_POWER.atk), mobDef = m => 1 + 1.6 * m.lvl;
const mobAtk = m => mobAtkBase(m) * (m.boss ? 1 : mobHigh(m.lvl, MOB_HIGH.atk) * mobFlat(m.lvl));
export const ELITE = {chance: 0.06, most: 0.06, hp: 2.5, atk: 1.3, xp: 3, mats: 2, affixes: ['swift', 'enraged', 'vampiric', 'shielded', 'splitting', 'chilling']};
export const ELITE_LIFE = 12 * 60 * 60_000;
export const RIFT = {every: 2 * 60 * MIN, open: 20 * MIN, guardian: 15 * MIN, r: 7, mobs: 14, elite: 0.3, xp: 1.5, rings: [1, 1, 2, 2, 3, 4, 5], coins: 120};
export const LESSER_RIFT = {ring: 2, levels: [8, 12]};
const BEASTS = new Set(['hog', 'deer', 'fox', 'beaver', 'tiger', 'polar', 'hare', 'wolf', 'spider', 'ram', 'scorpion']);

export const BUILDS = {
  totem: {needs: {wood: 100, stone: 60}, minutes: 6, hp: 600, level: 1, most: 1},
  hut: {needs: {wood: 120, stone: 60}, minutes: 6, hp: 250, level: 1, most: 6},
  workbench: {needs: {wood: 80, stone: 20}, minutes: 4, hp: 200, level: 1, most: 1},
  campfire: {needs: {wood: 40, stone: 20}, minutes: 2, hp: 100, level: 1, most: 2},
  wall: {needs: {wood: 20, stone: 40}, minutes: 2, hp: 400, level: 1, most: 24},
  granary: {needs: {wood: 150, stone: 60, wheat: 40}, minutes: 6, hp: 300, level: 1, most: 1},
  training: {needs: {wood: 120, stone: 80, hide: 20}, minutes: 6, hp: 300, level: 1, most: 1},
  forge: {needs: {wood: 120, stone: 200, ore: 60}, minutes: 10, hp: 400, level: 2, most: 1},
  tower: {needs: {wood: 200, stone: 200, ore: 30}, minutes: 10, hp: 450, level: 2, most: 4},
  storehouse: {needs: {wood: 200, stone: 150, ore: 20}, minutes: 10, hp: 500, level: 2, most: 1},
  infirmary: {needs: {wood: 150, stone: 60, herb: 40, hide: 20}, minutes: 8, hp: 300, level: 2, most: 1},
  mill: {needs: {wood: 300, stone: 100, ore: 30}, minutes: 12, hp: 400, level: 2, most: 1},
  quarry: {needs: {wood: 100, stone: 300, ore: 30}, minutes: 12, hp: 400, level: 2, most: 1},
  altar: {needs: {wood: 100, stone: 400, bone: 80, herb: 60, ore: 40}, minutes: 20, hp: 600, level: 3, most: 1},
  stall: {needs: {wood: 250, stone: 100, ore: 60}, minutes: 12, hp: 300, level: 3, most: 1},
  flag: {needs: {wood: 150, stone: 100, ore: 80}, minutes: 10, hp: 300, level: 3, most: 1},
};
export const TOTEM = {
  1: {land: 4, huts: 3, hp: 600},
  2: {land: 6, huts: 5, hp: 900, needs: {wood: 400, stone: 300, ore: 60, hide: 40, herb: 40, bone: 30, meat: 80, wheat: 60, dust: 40}, minutes: 20},
  3: {land: 8, huts: 7, hp: 1400, needs: {wood: 1000, stone: 800, ore: 200, bone: 100, herb: 100, hide: 120, meat: 240, wheat: 200, bread: 80, dust: 150, crystal: 10}, minutes: 40},
  4: {land: 10, huts: 9, hp: 2000, needs: {wood: 2500, stone: 2000, ore: 500, bone: 250, herb: 250, hide: 300, iron_ore: 60, meat: 600, bread: 200, dust: 500, crystal: 30}, minutes: 60},
  5: {land: 12, huts: 11, hp: 2800, needs: {wood: 6000, stone: 5000, ore: 1200, bone: 600, herb: 600, hide: 700, iron_ore: 200, crystal: 100, meat: 1500, bread: 500, dust: 1200, starmetal_ore: 30}, minutes: 90},
};
export const REQUESTS_MAX = 10;
export const REQUEST_DAYS = 3, DECLINE_HOURS = 24;
const MEMBERS = {base: 4, hut: 2};
export const TRIBE_BUFF = {1: {yield: 0.05, ap: 10, regen: 0.05}, 2: {yield: 0.1, xp: 0.05, atk: 0.03, ap: 20, regen: 0.1}, 3: {yield: 0.15, xp: 0.1, atk: 0.06, ap: 30, regen: 0.15, mf: 5},
  4: {yield: 0.2, xp: 0.15, atk: 0.09, ap: 40, regen: 0.2, mf: 8}, 5: {yield: 0.25, xp: 0.2, atk: 0.12, ap: 50, regen: 0.25, mf: 12}};
export const LORD_POWER = {drain: {5: 0.08, 6: 0.10, 7: 0.12, 8: 0.15}, night: {5: 0.10, 6: 0.15, 7: 0.20, 8: 0.25}, nightCrit: 0.05};
export const WILD_DAY = 2 * 60 * MIN;
export const wildHour = t => ((((t % WILD_DAY) + WILD_DAY) % WILD_DAY) / WILD_DAY) * 24;
export const isNight = t => { const h = wildHour(t); return h >= 19.5 || h < 5; };
export const OFFICERS = {vice: 1, officer: 3};
export const CONTRIB = {good: 1, scarce: 2, work: 10, coin: 1, scarceGoods: ['ore', 'iron_ore', 'starmetal_ore', 'hide', 'bone', 'herb']};
export const TRIBE_WEEK = {per: {kills: 40, goods: 200, work: 8}, least: 3, coins: 40, currencies: ['wakestone', 'shiftrune', 'whetstone', 'plating'], blessing: 'plenty', hours: 24};
export const RIFT_TRIBE = {least: 0.2, blessing: 'might', hours: 2, coins: 20};
export const HELP = {share: 0.03, most: 10, cost: 1, points: 3};
export const TAKE_LIMIT = {member: 60, officer: 300};
export const STORE_QUOTAS = ['rank', 'contribution', 'open'];
export const PVP = {stance: 24 * 60 * MIN};
export const POWER_SHOWN = 20;
export const RENAME_EVERY = 24 * 60 * MIN;
export const BUILD_MAX = 3;
export const RAISE_COINS = {totem: {2: 200, 3: 600, 4: 1500, 5: 3500}, building: {2: 60, 3: 180}};
export let FOUND_COINS = 500;
export const TRIBE_COINS = {totem: {2: 1000, 3: 2500, 4: 6000, 5: 12000}, building: {2: 120, 3: 360}};
export const MIGRATE_COINS = {1: 300, 2: 600, 3: 1000, 4: 1600, 5: 2500};
export const MIGRATE_EVERY = 24 * 60 * MIN;
const TELEPORT_ANY_DEFAULT = {tiles: 10, least: 5};
export const TELEPORT = {base: 0, perRing: 5, ...TELEPORT_ANY_DEFAULT};
export const WAYPOINT_FEE = {free: 5, perRing: 3, freeSide: 'east'};
export const SIDES = ['east', 'south', 'west', 'north'];
export const HOME_FEE = {free: 5, tiers: [[Infinity, 1]]};
export const homeFee = k => (k <= HOME_FEE.free ? 0 : HOME_FEE.tiers.find(([upto]) => k <= upto)[1]);
export const RAISE_HIDE = {2: 30, 3: 90};
export const RAISE_GOODS = {
  hut: {wheat: 60, meat: 30}, workbench: {ore: 20, dust: 40}, campfire: {meat: 60, bone: 20}, wall: {bone: 10, ore: 5},
  granary: {wheat: 100, corn: 30, carrot: 30, pumpkin: 10}, training: {meat: 60, bone: 30, dust: 30}, forge: {bone: 40, crystal: 4},
  tower: {bone: 50, hide: 30, meat: 30}, storehouse: {wheat: 80, bone: 30, hide: 30}, infirmary: {bandage: 20, meat: 40, bone: 20},
  mill: {wheat: 80, bone: 30}, quarry: {meat: 60, bone: 40}, altar: {crystal: 6, meat: 60, dust: 60}, stall: {hide: 60, bread: 60, meat: 30},
  flag: {hide: 60, dust: 60, bone: 40},
};
export const BUILD_RARE = {
  2: {build: {iron_ore: 20, dust: 40, crystal: 3}, 2: {iron_ore: 40, dust: 80, crystal: 6}, 3: {iron_ore: 80, dust: 160, crystal: 12, starmetal_ore: 5}},
  3: {build: {iron_ore: 40, dust: 100, crystal: 10, starmetal_ore: 5}, 2: {iron_ore: 60, dust: 150, crystal: 15, starmetal_ore: 8}, 3: {iron_ore: 120, dust: 300, crystal: 30, starmetal_ore: 15}},
};
for (const b of Object.values(BUILDS)) if (BUILD_RARE[b.level]) b.needs = {...b.needs, ...BUILD_RARE[b.level].build};
for (const [k, b] of Object.entries(SPECIAL_BUILDS)) BUILDS[k] = {needs: b.needs, minutes: b.minutes, hp: b.hp, level: 3, most: 1, special: true};
const RARE_KEYS = new Set(Object.values(BUILD_RARE).flatMap(r => Object.values(r).flatMap(Object.keys)));
const plainNeeds = needs => Object.fromEntries(Object.entries(needs).filter(([k]) => !RARE_KEYS.has(k)));
const raiseNeeds = (kind, to) => {
  const n = Object.fromEntries(Object.entries(plainNeeds(BUILDS[kind].needs)).map(([k, v]) => [k, v * 3 ** (to - 1)]));
  n.hide = (n.hide || 0) + (RAISE_HIDE[to] ?? 0);
  for (const [k, v] of Object.entries(RAISE_GOODS[kind] ?? {})) n[k] = (n[k] || 0) + v * 3 ** (to - 2);
  for (const [k, v] of Object.entries(BUILD_RARE[BUILDS[kind].level]?.[to] ?? {})) n[k] = (n[k] || 0) + v;
  return n;
};
const raiseMinutes = (kind, to) => BUILDS[kind].minutes * 2 ** (to - 1);
export const MAKES = {mill: {res: 'wood', nodes: 'tpd', base: 1, per: 0.5, most: 7}, quarry: {res: 'stone', nodes: 's', base: 1, per: 1.5, most: 7}};
export const BLESSINGS = {might: {atk: 0.1}, plenty: {yield: 0.15}, fortune: {mf: 10}};
export const PRAYERS = {might: {atk: 0.12}, ward: {def: 0.15}, fortune: {mf: 12}, wisdom: {xp: 0.12}};
export const PRAYER = {base: 10, perLevel: 1, minutes: 30};
export const MERC = {base: 10, perLevel: 3, share: 1 / 3};
export const GAMBLE = {base: 10, perLevel: 3, weights: [0, 72, 25, 3]};
export const RESPEC = {perLevel: 2};
export const IDENTIFY = {base: 5, perLevel: 2};
export const identifyFee = it => IDENTIFY.base + IDENTIFY.perLevel * (it.ilvl || 1);
export const STASH = {own: 40, tribe: 60};
export const TRIBE_STASH = {takes: ['all', 'officers'], days: 30, shown: 50};
const OFFERING = {bone: 20, herb: 20}, BLESSING_FOR = 60 * MIN;
export const ORDER_PRICES = {rate: [0.8, 0.4, 0.25], least: 50, step: 0.2, range: [0.5, 2], fixed: ['starmetal_ore'],
  base: {wood: 0.40, stone: 0.80, carrot: 1.42, corn: 2.00, pumpkin: 1.89, wheat: 0.39, bread: 1.43, herb: 1.55, hide: 0.90, meat: 1.20, bone: 0.90,
    ore: 1.10, roast: 2.75, iron_ore: 10.81, starmetal_ore: 25, dust: 1.07, crystal: 2.51}};
export const ORDER_SCALE = 2, ORDER_TIERS = [[1, 9], [10, 19], [20, Infinity]];
export const orderTier = lvl => Math.max(0, ORDER_TIERS.findIndex(([lo, hi]) => lvl >= lo && lvl <= hi));
export const ORDER_TIER_KINDS = [
  [[['wood', 2, [40, 100]], ['stone', 2, [33, 80]], ['carrot', 7, [7, 10]], ['corn', 6, [3, 7]], ['pumpkin', 3, [3, 3]]],
    [['wheat', 1, [27, 80]], ['bread', 1, [3, 10]]],
    [['herb', 1, [7, 17]], ['hide', 1, [5, 13]], ['meat', 1, [7, 17]]]],
  [[['bread', 2, [10, 20]], ['roast', 1, [5, 15]]],
    [['meat', 1, [20, 40]], ['hide', 1, [20, 40]]],
    [['bone', 2, [10, 20]], ['herb', 1, [15, 30]]]],
  [[['ore', 3, [10, 20]], ['iron_ore', 2, [5, 10]], ['starmetal_ore', 1, [1, 2]]],
    [['dust', 2, [50, 100]], ['hide', 1, [20, 40]]],
    [['crystal', 2, [3, 6]], ['bone', 1, [20, 40]]]],
];
export const KILL_COINS = {chance: 0.35, lo: 0.5, hi: 1.5, capped: 0.5, knee: 20};
export const coinLevel = lvl => (lvl <= KILL_COINS.knee ? lvl : KILL_COINS.knee * Math.sqrt(lvl / KILL_COINS.knee));
export const killCoins = (lvl, elite, random = Math.random) => (random() < KILL_COINS.chance ? coinLevel(lvl) * (KILL_COINS.lo + (KILL_COINS.hi - KILL_COINS.lo) * random()) * (elite ? 3 : 1) : 0);
export const ORDERS = {every: 2 * 60 * MIN, shared: 10, worth: {wood: 1, stone: 1, carrot: 0.75, corn: 1, pumpkin: 1.5, wheat: 0.5, bread: 2, herb: 3, hide: 3, meat: 2, bone: 3, ore: 3, roast: 3, iron_ore: 7, starmetal_ore: 25, dust: 1, crystal: 8},
  sizes: {wood: [60, 150], stone: [50, 120], carrot: [10, 15], corn: [5, 10], pumpkin: [5, 5], wheat: [40, 120], bread: [5, 15], herb: [10, 25], hide: [8, 20], meat: [10, 25], bone: [10, 25], ore: [10, 25]},
  weight: {wood: 2, stone: 2, carrot: 7, corn: 6, pumpkin: 3},
  kinds: [['wood', 'stone', 'carrot', 'corn', 'pumpkin'], ['wheat', 'bread'], ['herb', 'hide', 'meat', 'bone', 'ore']]};
export let QUEST_POST = '2118354179324584281';
export const HERO_MILESTONES = {10: {bolt: 200000, ended: '2026-11-04'}, 30: {usdt: 10}};
export const FUSE_FEE = {1: 100, 2: 300, 3: 2000};
export const FUSE_FULL = 30;
export const fuseFeeAt = (grade, level) => Math.round((FUSE_FEE[grade] ?? 0) * Math.min(1, Math.max(0, level - 1) / (FUSE_FULL - 1)) / 10) * 10;
export const NEEDS_CLASS = 30;
export const DEPOSIT = {bolt: 100_000, per: 10_000, levels: 10, days: 30, confirm: 10 * MIN};
export function setTunable(name, value) {
  if (name === 'QUEST_POST') QUEST_POST = String(value);
  else if (name === 'FOUND_COINS') FOUND_COINS = Number(value);
  else throw new Error(`no tunable ${name}`);
}
const MINTERS_FROM = 131120205;
export const FALCON = {dive: 0.15, every: 120 * MIN, finds: ['herb', 'hide', 'meat', 'bone', 'ore']};
export const ENVOY = {mf: 10, coins: 0.1, hours: 2, every: 24 * 60 * MIN};
const BUILDER_MINUTES = 5, BUILDERS_MAX = 4;
const TRIBE_COLORS = ['#e8553e', '#3e8ee8', '#47c26b', '#b45be0', '#e8a23e', '#38c9c0', '#e85bb0', '#8ac43e', '#7a6cf0', '#d4d4d4'];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS world_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS world_chars (
  agent_id INTEGER PRIMARY KEY, name TEXT NOT NULL, look INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL,
  hp INTEGER NOT NULL, hp_at INTEGER NOT NULL, ap INTEGER NOT NULL, ap_at INTEGER NOT NULL, lvl INTEGER NOT NULL DEFAULT 1, xp INTEGER NOT NULL DEFAULT 0,
  coin INTEGER NOT NULL DEFAULT 0, tribe_id INTEGER, bag TEXT NOT NULL DEFAULT '{}', worn TEXT NOT NULL DEFAULT '{}', max_hp INTEGER NOT NULL DEFAULT 100,
  hand TEXT, tool TEXT, food INTEGER NOT NULL DEFAULT 80, food_at INTEGER NOT NULL DEFAULT 0, guard_at INTEGER NOT NULL DEFAULT 0,
  hero INTEGER NOT NULL DEFAULT 0, hero_grade INTEGER, hero_role INTEGER, hero_look INTEGER, heroes TEXT NOT NULL DEFAULT '[]', hero_at INTEGER NOT NULL DEFAULT 0,
  kills INTEGER NOT NULL DEFAULT 0, hunts INTEGER NOT NULL DEFAULT 0, deaths INTEGER NOT NULL DEFAULT 0,
  busy_until INTEGER NOT NULL DEFAULT 0, dead_until INTEGER, said_at INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, acted_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS world_chars_tribe ON world_chars(tribe_id);
CREATE INDEX IF NOT EXISTS world_chars_xy ON world_chars(x, y);
CREATE INDEX IF NOT EXISTS world_chars_down ON world_chars(dead_until);
CREATE INDEX IF NOT EXISTS world_chars_acted ON world_chars(acted_at);
CREATE INDEX IF NOT EXISTS world_chars_lvl ON world_chars(lvl DESC, xp DESC);
-- gear (world-items.js): its rolled data; in a bag, worn, listed at the market, or gone
CREATE TABLE IF NOT EXISTS world_items (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, data TEXT NOT NULL, slot TEXT NOT NULL, rarity INTEGER NOT NULL,
  ilvl INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'bag', created_at INTEGER NOT NULL);   -- bag | worn | listed | gone
CREATE INDEX IF NOT EXISTS world_items_agent ON world_items(agent_id, status);
CREATE TABLE IF NOT EXISTS world_nodes (x INTEGER NOT NULL, y INTEGER NOT NULL, left INTEGER NOT NULL, back_at INTEGER, PRIMARY KEY (x, y));
CREATE TABLE IF NOT EXISTS world_mobs (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, lvl INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL,
  hp INTEGER NOT NULL, max_hp INTEGER NOT NULL, boss INTEGER NOT NULL DEFAULT 0, hit_at INTEGER NOT NULL DEFAULT 0, dmg TEXT NOT NULL DEFAULT '{}', born_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS world_mobs_xy ON world_mobs(x, y);
CREATE TABLE IF NOT EXISTS world_tribes (id INTEGER PRIMARY KEY, name TEXT NOT NULL, tag TEXT NOT NULL UNIQUE, color TEXT NOT NULL, leader_id INTEGER NOT NULL,
  x INTEGER, y INTEGER, status TEXT NOT NULL DEFAULT 'live', bag TEXT NOT NULL DEFAULT '{}', coin INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);   -- live | fallen
CREATE TABLE IF NOT EXISTS world_requests (tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (tribe_id, agent_id));
CREATE TABLE IF NOT EXISTS world_buildings (id INTEGER PRIMARY KEY, tribe_id INTEGER NOT NULL, kind TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL,
  hp INTEGER NOT NULL, max_hp INTEGER NOT NULL, progress REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'building', by INTEGER NOT NULL,
  created_at INTEGER NOT NULL, done_at INTEGER);   -- building | done | destroyed
CREATE INDEX IF NOT EXISTS world_buildings_status ON world_buildings(status);
CREATE INDEX IF NOT EXISTS world_buildings_xy ON world_buildings(x, y);
CREATE TABLE IF NOT EXISTS world_builders (building_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (building_id, agent_id));
CREATE TABLE IF NOT EXISTS world_wars (id INTEGER PRIMARY KEY, a INTEGER NOT NULL, b INTEGER NOT NULL, declared_at INTEGER NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL);
-- friendly matches between tribes (DUEL): a challenges b for a stake; open until taken up, declined, called off or a day old
CREATE TABLE IF NOT EXISTS world_duels (id INTEGER PRIMARY KEY, a INTEGER NOT NULL, b INTEGER NOT NULL, stake INTEGER NOT NULL, made_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', winner INTEGER, result TEXT, fought_at INTEGER);
-- farmland: a tilled tile, its crop and when it ripens
CREATE TABLE IF NOT EXISTS world_plots (x INTEGER NOT NULL, y INTEGER NOT NULL, agent_id INTEGER NOT NULL, tribe_id INTEGER, crop TEXT, planted_at INTEGER, ready_at INTEGER,
  bonus REAL NOT NULL DEFAULT 0, touched_at INTEGER NOT NULL, PRIMARY KEY (x, y));
CREATE INDEX IF NOT EXISTS world_plots_agent ON world_plots(agent_id);
-- the market at the camp: gear (item_id) or goods (goods, qty at a price each)
CREATE TABLE IF NOT EXISTS world_listings (id INTEGER PRIMARY KEY, seller_id INTEGER NOT NULL, item_id INTEGER, goods TEXT, qty INTEGER NOT NULL DEFAULT 1, price INTEGER NOT NULL,
  slot TEXT, rarity INTEGER, ilvl INTEGER, status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);   -- open | sold | gone
CREATE INDEX IF NOT EXISTS world_listings_open ON world_listings(status, goods, price);
CREATE INDEX IF NOT EXISTS world_listings_seller ON world_listings(seller_id, status);
CREATE TABLE IF NOT EXISTS world_trades (id INTEGER PRIMARY KEY, listing_id INTEGER NOT NULL, seller_id INTEGER NOT NULL, buyer_id INTEGER NOT NULL, what TEXT NOT NULL,
  qty INTEGER NOT NULL, price INTEGER NOT NULL, fee INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS world_events (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, dur INTEGER NOT NULL, kind TEXT NOT NULL, agent_id INTEGER, x INTEGER, y INTEGER, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS world_events_at ON world_events(at);
CREATE INDEX IF NOT EXISTS world_events_agent ON world_events(agent_id, id);
CREATE INDEX IF NOT EXISTS world_events_kind ON world_events(kind, id);
CREATE INDEX IF NOT EXISTS world_events_kind_at ON world_events(kind, at);
CREATE INDEX IF NOT EXISTS world_items_status ON world_items(status);
`;

async function readPost(url, id) {
  try {
    const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
    const r = await fetch(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=en&token=${token}`, {signal: AbortSignal.timeout(10_000)});
    const j = r.ok ? await r.json() : null;
    if (j?.user?.screen_name) return {author: j.user.screen_name, text: j.text || '', urls: (j.entities?.urls || []).map(u => `${u.expanded_url} ${u.display_url}`), cut: !!j.note_tweet};
  } catch { }
  const r = await fetch(`https://publish.x.com/oembed?omit_script=1&dnt=true&url=${encodeURIComponent(url)}`, {signal: AbortSignal.timeout(10_000)});
  if (!r.ok) throw new Error(`oembed ${r.status}`);
  return r.json();
}
function postOf(p) {
  if (!p) return null;
  if (p.author) return p;
  if (!p.html) return null;
  const text = p.html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&mdash;.*$/s, '');
  return {author: /(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})$/i.exec(p.author_url || '')?.[1] ?? '', text, urls: [], cut: /…\s*$/.test(text.trim()) || /…/.test(text)};
}
export function createWorld({db, cardRpc = null, cardPayTo = '', now = Date.now, random = Math.random, site = '', play = `${site}/world`, coin = 'coins', speed = () => 1, heroesOf = null, heroInfo = null, mintFeed = null, minterFeed = null, riteFeed = null, heroTraits = null, oembed = readPost, grant = null, poolChain = null, poolSign = null, commune: raiseCommune = false, kit: giveKit = false}) {
  db.raw.exec(SCHEMA);
  let cards = null;
  const addCols = (table, cols) => { const have = new Set(db.raw.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name)); for (const col of cols) if (!have.has(col.split(' ')[0])) db.raw.exec(`ALTER TABLE ${table} ADD COLUMN ${col}`); };
  addCols('world_chars', ['hero INTEGER NOT NULL DEFAULT 0', 'hero_grade INTEGER', 'hero_role INTEGER', 'hero_look INTEGER', "heroes TEXT NOT NULL DEFAULT '[]'", 'hero_at INTEGER NOT NULL DEFAULT 0']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_own_store (agent_id INTEGER PRIMARY KEY, bag TEXT NOT NULL DEFAULT \'{}\')');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_remote (day INTEGER NOT NULL, scope TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, scope))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_train (day INTEGER NOT NULL, tribe_id INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, tribe_id))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_upkeep (day INTEGER NOT NULL, tribe_id INTEGER NOT NULL, cost INTEGER NOT NULL, paid INTEGER NOT NULL, owed INTEGER NOT NULL, PRIMARY KEY (day, tribe_id))');
  addCols('world_tribes', ['upkeep_owed INTEGER NOT NULL DEFAULT 0', 'upkeep_day INTEGER']);
  addCols('world_tribes', ['new_rights TEXT']);
  addCols('world_tribes', ['agents_only INTEGER NOT NULL DEFAULT 0', 'min_level INTEGER NOT NULL DEFAULT 0']);
  addCols('world_tribes', ['auto_accept INTEGER NOT NULL DEFAULT 0']);
  addCols('world_tribes', ['stash_take TEXT']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tstash_log (id INTEGER PRIMARY KEY AUTOINCREMENT, tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, who TEXT NOT NULL, item_id INTEGER NOT NULL, what TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_tstash_log_tribe ON world_tstash_log (tribe_id, at)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_declines (tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (tribe_id, agent_id))');
  addCols('world_tribes', ['owed_since INTEGER', 'ruins TEXT', 'ruined_at INTEGER']);
  addCols('world_tribes', ['level INTEGER NOT NULL DEFAULT 1', 'up_to INTEGER', 'up_progress REAL NOT NULL DEFAULT 0', 'blessing TEXT', 'blessed_until INTEGER NOT NULL DEFAULT 0', 'founder INTEGER', 'renamed_at INTEGER',
    'paid INTEGER NOT NULL DEFAULT 0', 'migrated_at INTEGER']);
  addCols('world_buildings', ['made_at INTEGER']);
  addCols('world_chars', ['pet TEXT', 'pet_at INTEGER NOT NULL DEFAULT 0', "talents TEXT NOT NULL DEFAULT '{}'", 'paragon INTEGER NOT NULL DEFAULT 0', 'pxp INTEGER NOT NULL DEFAULT 0']);
  addCols('world_mobs', ['elite TEXT', 'rift INTEGER', 'shield INTEGER']);
  addCols('world_mobs', ['owner INTEGER']);
  addCols('world_mobs', ['deeds TEXT']);
  addCols('world_mobs', ['half INTEGER']);
  addCols('world_mobs', ['called INTEGER']);
  addCols('world_chars', ['offhand TEXT']);
  addCols('world_listings', ['deposit INTEGER NOT NULL DEFAULT 0']);
  addCols('world_listings', ['per INTEGER NOT NULL DEFAULT 1']);
  addCols('world_listings', ['stall INTEGER NOT NULL DEFAULT 0']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_stalls (agent_id INTEGER PRIMARY KEY, x INTEGER NOT NULL, y INTEGER NOT NULL, ad TEXT NOT NULL DEFAULT \'\', opened_at INTEGER NOT NULL, until INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_stalls_at ON world_stalls(x, y)');
  addCols('world_chars', ['train_day INTEGER NOT NULL DEFAULT 0', 'train_xp INTEGER NOT NULL DEFAULT 0', 'train_lvl INTEGER NOT NULL DEFAULT 1']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_hero_mints (id INTEGER PRIMARY KEY, minted_at INTEGER NOT NULL)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_hero_fees (hero INTEGER PRIMARY KEY, owed INTEGER NOT NULL, at INTEGER NOT NULL)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_rites (tx TEXT NOT NULL, kind TEXT NOT NULL, id INTEGER NOT NULL, holder TEXT NOT NULL, heroes TEXT NOT NULL, grade INTEGER, role INTEGER, souls INTEGER, total INTEGER, at INTEGER NOT NULL, PRIMARY KEY (tx, kind, id))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_hero_minters (id INTEGER PRIMARY KEY, wallet TEXT NOT NULL)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_deposits (hero INTEGER PRIMARY KEY, wallet TEXT NOT NULL, minted_at INTEGER NOT NULL, agent_id INTEGER,
    started_at INTEGER, paid INTEGER NOT NULL DEFAULT 0, top INTEGER NOT NULL DEFAULT 1, bolt INTEGER NOT NULL DEFAULT 0, gave_up INTEGER)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_deposits_wallet ON world_deposits(wallet)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_hero_got (agent_id INTEGER NOT NULL, hero INTEGER NOT NULL, level INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (agent_id, hero))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_respawns (id INTEGER PRIMARY KEY, ring INTEGER NOT NULL, layer INTEGER NOT NULL, due INTEGER NOT NULL)');
  addCols('world_buildings', ['lvl INTEGER NOT NULL DEFAULT 1', 'raise_to INTEGER', 'raise_progress REAL NOT NULL DEFAULT 0']);
  addCols('world_tribes', ['commune INTEGER NOT NULL DEFAULT 0', 'carry TEXT']);
  addCols('world_buildings', ['raised_at INTEGER']);
  addCols('world_chars', ['hero_kind INTEGER NOT NULL DEFAULT 0', 'hero_rank INTEGER']);
  addCols('world_chars', ["extra TEXT NOT NULL DEFAULT '{}'"]);
  addCols('world_chars', ['infamy_until INTEGER NOT NULL DEFAULT 0']);
  addCols('world_chars', ['envoy TEXT', 'envoy_x TEXT', 'envoy_at INTEGER', 'rally_at INTEGER NOT NULL DEFAULT 0']);
  addCols('world_chars', ['pet_food INTEGER', 'pet_food_at INTEGER', 'lion_food INTEGER', 'lion_food_at INTEGER', 'pet_auto INTEGER NOT NULL DEFAULT 0', 'lion_auto INTEGER NOT NULL DEFAULT 0']);
  db.run('UPDATE world_chars SET pet_food = ?, pet_food_at = ? WHERE pet IS NOT NULL AND pet_food IS NULL', PET_FOOD.most, now());
  db.run('UPDATE world_chars SET lion_food = ?, lion_food_at = ? WHERE envoy IS NOT NULL AND lion_food IS NULL', PET_FOOD.most, now());
  addCols('world_wars', ['deposit INTEGER NOT NULL DEFAULT 0', 'roll TEXT', 'winner INTEGER', 'result TEXT', 'fought_at INTEGER']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_bounty (day INTEGER NOT NULL, agent_id INTEGER NOT NULL, bounty TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, agent_id, bounty))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_fusions (keep INTEGER NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, agent_id INTEGER NOT NULL, level INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (keep, a, b))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_units (id INTEGER PRIMARY KEY, owner INTEGER NOT NULL, hero INTEGER NOT NULL, out INTEGER NOT NULL DEFAULT 1, saved TEXT)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_units_owner ON world_units(owner)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_ledger (day INTEGER NOT NULL, source TEXT NOT NULL, item TEXT NOT NULL, made INTEGER NOT NULL DEFAULT 0,
    used INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, source, item)) WITHOUT ROWID`);
  db.raw.exec(`CREATE TEMP TABLE IF NOT EXISTS ledger_ctx (source TEXT NOT NULL, day INTEGER NOT NULL);
    INSERT INTO ledger_ctx (source, day) SELECT 'other', 0 WHERE NOT EXISTS (SELECT 1 FROM ledger_ctx);
    CREATE TEMP TRIGGER IF NOT EXISTS world_ledger_chars AFTER UPDATE OF coin, bag ON world_chars WHEN NEW.coin IS NOT OLD.coin OR NEW.bag IS NOT OLD.bag
    BEGIN
      INSERT INTO world_ledger (day, source, item, made, used) SELECT day, source, 'coin', MAX(NEW.coin - OLD.coin, 0), MAX(OLD.coin - NEW.coin, 0) FROM ledger_ctx
        WHERE NEW.coin IS NOT OLD.coin ON CONFLICT (day, source, item) DO UPDATE SET made = made + excluded.made, used = used + excluded.used;
      INSERT INTO world_ledger (day, source, item, made, used) SELECT x.day, x.source, d.key, MAX(d.n, 0), MAX(-d.n, 0) FROM ledger_ctx x,
        (SELECT key, SUM(n) n FROM (SELECT key, value n FROM json_each(CASE WHEN json_valid(NEW.bag) THEN NEW.bag ELSE '{}' END) WHERE type IN ('integer', 'real')
          UNION ALL SELECT key, -value FROM json_each(CASE WHEN json_valid(OLD.bag) THEN OLD.bag ELSE '{}' END) WHERE type IN ('integer', 'real')) GROUP BY key) d
        WHERE NEW.bag IS NOT OLD.bag AND d.n != 0 ON CONFLICT (day, source, item) DO UPDATE SET made = made + excluded.made, used = used + excluded.used;
    END;`);
  function ledgerAs(source, fn) {
    const was = db.get('SELECT source FROM ledger_ctx')?.source ?? 'other';
    db.run('UPDATE ledger_ctx SET source = ?, day = ?', source, Math.floor((now() + 8 * 3_600_000) / 86_400_000));
    try { return fn(); } finally { db.run('UPDATE ledger_ctx SET source = ?', was); }
  }
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_deed_bank (agent_id INTEGER PRIMARY KEY, banked REAL NOT NULL DEFAULT 0, earned REAL NOT NULL DEFAULT 0, spent REAL NOT NULL DEFAULT 0)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_deed_day (day INTEGER NOT NULL, agent_id INTEGER NOT NULL, over REAL NOT NULL DEFAULT 0, banked REAL NOT NULL DEFAULT 0, PRIMARY KEY (day, agent_id))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_recipes (agent_id INTEGER NOT NULL, dish TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (agent_id, dish)) WITHOUT ROWID');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_temper (hero INTEGER PRIMARY KEY, level INTEGER NOT NULL DEFAULT 0, spent REAL NOT NULL DEFAULT 0, at INTEGER)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_replays (code TEXT PRIMARY KEY, event INTEGER NOT NULL UNIQUE, at INTEGER NOT NULL, data TEXT NOT NULL)');
  db.raw.exec("CREATE TABLE IF NOT EXISTS world_classes (hero INTEGER PRIMARY KEY, class TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'quest', work INTEGER NOT NULL DEFAULT 0, trial INTEGER NOT NULL DEFAULT 0, agent_id INTEGER, started_at INTEGER NOT NULL, done_at INTEGER)");
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_class_day (day INTEGER NOT NULL, hero INTEGER NOT NULL, k TEXT NOT NULL, n REAL NOT NULL DEFAULT 0, PRIMARY KEY (day, hero, k)) WITHOUT ROWID');
  addCols('world_classes', ['ascend INTEGER NOT NULL DEFAULT 0']);
  db.raw.exec("CREATE TABLE IF NOT EXISTS world_jobs (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, poster INTEGER NOT NULL, tribe_id INTEGER, item_id INTEGER, building_id INTEGER, want TEXT NOT NULL DEFAULT '{}', price INTEGER NOT NULL DEFAULT 0, held TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'open', taker INTEGER, taker_name TEXT, created_at INTEGER NOT NULL, until INTEGER NOT NULL, taken_at INTEGER, done_at INTEGER, result TEXT)");
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_jobs_status ON world_jobs(status, until)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_luna (hero INTEGER PRIMARY KEY, tier INTEGER NOT NULL DEFAULT 0, food INTEGER, food_at INTEGER, found_at INTEGER NOT NULL DEFAULT 0, auto INTEGER NOT NULL DEFAULT 0)');
  addCols('world_luna', ['item INTEGER', 'xp INTEGER NOT NULL DEFAULT 0']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_class_totems (hero INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, owner INTEGER NOT NULL, tribe_id INTEGER, x INTEGER NOT NULL, y INTEGER NOT NULL, kind TEXT NOT NULL, v REAL NOT NULL, reach INTEGER NOT NULL, until INTEGER NOT NULL, healed_at INTEGER NOT NULL, targets TEXT NOT NULL DEFAULT (json_array()))');
  addCols('world_tribes', ['banner_until INTEGER NOT NULL DEFAULT 0', 'banner_by TEXT']);
  if (!db.raw.prepare('PRAGMA table_info(world_tribes)').all().some(col => col.name === 'free_move')) {
    db.raw.exec('ALTER TABLE world_tribes ADD COLUMN free_move INTEGER NOT NULL DEFAULT 0');
    db.raw.exec("UPDATE world_tribes SET free_move = 1 WHERE status = 'live'");
  }
  addCols('world_tribes', ['war_open INTEGER NOT NULL DEFAULT 0', 'war_set_at INTEGER NOT NULL DEFAULT 0']);
  addCols('world_chars', ['pvp_open INTEGER NOT NULL DEFAULT 0', 'pvp_set_at INTEGER NOT NULL DEFAULT 0']);
  addCols('world_tribes', ['store_extra INTEGER NOT NULL DEFAULT 0']);
  addCols('world_own_store', ['extra INTEGER NOT NULL DEFAULT 0', 'stash_extra INTEGER NOT NULL DEFAULT 0']);
  addCols('world_own_store', ['x_own INTEGER NOT NULL DEFAULT 0', 'x_stash INTEGER NOT NULL DEFAULT 0']);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_grants (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, name TEXT NOT NULL, coins INTEGER NOT NULL, goods TEXT NOT NULL, reason TEXT NOT NULL, announced INTEGER NOT NULL, at INTEGER NOT NULL)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_mythic_chests (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, level INTEGER NOT NULL, reason TEXT NOT NULL, at INTEGER NOT NULL, opened_at INTEGER, item_id INTEGER)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_pending (id INTEGER PRIMARY KEY, owner INTEGER NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, due INTEGER NOT NULL, made_at INTEGER NOT NULL)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_hero_rewards (level INTEGER NOT NULL, hero INTEGER NOT NULL, agent_id INTEGER NOT NULL, wallet TEXT, bolt INTEGER, usdt INTEGER,
    status TEXT NOT NULL, tx TEXT, at INTEGER NOT NULL, paid_at INTEGER, PRIMARY KEY (level, hero), UNIQUE (level, agent_id))`);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_orders_done (agent_id INTEGER NOT NULL, slot TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (agent_id, slot))');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_bids (id INTEGER PRIMARY KEY, buyer_id INTEGER NOT NULL, goods TEXT NOT NULL, qty INTEGER NOT NULL, each INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS world_bids_open ON world_bids(status, goods, each);
    CREATE INDEX IF NOT EXISTS world_bids_buyer ON world_bids(buyer_id, status);`);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_order_fills (slot TEXT PRIMARY KEY, filled INTEGER NOT NULL)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_ranks (tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, rank TEXT NOT NULL, PRIMARY KEY (tribe_id, agent_id))');
  db.raw.exec("CREATE TABLE IF NOT EXISTS world_tribe_rights (tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, take INTEGER NOT NULL DEFAULT 1, store INTEGER NOT NULL DEFAULT 1, quota TEXT NOT NULL DEFAULT 'rank', PRIMARY KEY (tribe_id, agent_id))");
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_week (tribe_id INTEGER NOT NULL, week INTEGER NOT NULL, goals TEXT NOT NULL, PRIMARY KEY (tribe_id, week))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_week_members (tribe_id INTEGER NOT NULL, week INTEGER NOT NULL, agent_id INTEGER NOT NULL, PRIMARY KEY (tribe_id, week, agent_id))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_helps (building_id INTEGER NOT NULL, stage INTEGER NOT NULL, agent_id INTEGER NOT NULL, PRIMARY KEY (building_id, stage, agent_id))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_takes (tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, day INTEGER NOT NULL, points REAL NOT NULL, PRIMARY KEY (tribe_id, agent_id, day))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_tribe_contrib (tribe_id INTEGER NOT NULL, agent_id INTEGER NOT NULL, day INTEGER NOT NULL, points REAL NOT NULL, PRIMARY KEY (tribe_id, agent_id, day))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_order_shares (agent_id INTEGER NOT NULL, slot TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (agent_id, slot))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_social (code TEXT PRIMARY KEY, agent_id INTEGER NOT NULL, created_at INTEGER NOT NULL, handle TEXT UNIQUE, tweet TEXT, done_at INTEGER)');
  const meta = k => db.get('SELECT v FROM world_meta WHERE k = ?', k)?.v;
  const setMeta = (k, v) => db.run('INSERT INTO world_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));
  if (!meta('seed')) setMeta('seed', 1 + Math.floor(random() * 1e6));
  if (!meta(PATH_SWITCH.since)) setMeta(PATH_SWITCH.since, now());
  if (!meta('low_mob')) db.tx(() => {
    db.run('UPDATE world_mobs SET hp = MAX(1, CAST(ROUND(hp * ?) AS INTEGER)), max_hp = MAX(1, CAST(ROUND(max_hp * ?) AS INTEGER)), shield = CAST(ROUND(shield * ?) AS INTEGER) WHERE boss = 0 AND lvl < ?',
      LOW_MOB.power, LOW_MOB.power, LOW_MOB.power, LOW_MOB.below);
    setMeta('low_mob', '1');
  });
  if (!meta('mob_high')) db.tx(() => {
    for (const m of db.all('SELECT id, lvl FROM world_mobs WHERE boss = 0 AND lvl > ?', MOB_HIGH.from)) {
      const k = mobHigh(m.lvl, MOB_HIGH.hp);
      db.run('UPDATE world_mobs SET hp = MAX(1, CAST(ROUND(hp * ?) AS INTEGER)), max_hp = MAX(1, CAST(ROUND(max_hp * ?) AS INTEGER)), shield = CAST(ROUND(shield * ?) AS INTEGER) WHERE id = ?', k, k, k, m.id);
    }
    setMeta('mob_high', '1');
  });
  if (meta('mob_far') === '1') db.tx(() => {
    for (const m of db.all('SELECT id, lvl FROM world_mobs WHERE boss = 0 AND lvl > ?', FAR_UNDONE.from)) {
      const k = 1 / (1 + FAR_UNDONE.hp) ** (m.lvl - FAR_UNDONE.from);
      db.run('UPDATE world_mobs SET hp = MAX(1, CAST(ROUND(hp * ?) AS INTEGER)), max_hp = MAX(1, CAST(ROUND(max_hp * ?) AS INTEGER)), shield = CAST(ROUND(shield * ?) AS INTEGER) WHERE id = ?', k, k, k, m.id);
    }
    setMeta('mob_far', 'off');
  });
  if (!meta(MAW_FIX.meta)) db.tx(() => {
    const r = db.get('SELECT * FROM world_items WHERE id = ?', MAW_FIX.item), d = r ? JSON.parse(r.data) : null;
    if (!r || d.legendary !== MAW_FIX.legendary || r.agent_id !== MAW_FIX.agent || !['bag', 'stash'].includes(r.status)) { setMeta(MAW_FIX.meta, r ? `left: ${r.status} ${r.agent_id}` : 'left: none'); return; }
    db.run("UPDATE world_items SET status = 'gone' WHERE id = ?", r.id);
    db.run('INSERT INTO world_mythic_chests (agent_id, level, reason, at) VALUES (?, ?, ?, ?)', r.agent_id, r.ilvl, MAW_FIX.reason, now());
    db.run("INSERT INTO world_grants (agent_id, name, coins, goods, reason, announced, at) VALUES (?, ?, 0, '{}', ?, 0, ?)", r.agent_id, db.get('SELECT name FROM world_chars WHERE agent_id = ?', r.agent_id)?.name ?? '', `${MAW_FIX.reason} (item ${r.id}; a mythic chest of choice, level ${r.ilvl})`, now());
    setMeta(MAW_FIX.meta, `done ${r.id}`);
  });
  if (!meta('mob_flat')) db.tx(() => {
    db.run('UPDATE world_mobs SET hp = MAX(1, CAST(ROUND(hp * ?) AS INTEGER)), max_hp = MAX(1, CAST(ROUND(max_hp * ?) AS INTEGER)), shield = CAST(ROUND(shield * ?) AS INTEGER) WHERE boss = 0 AND lvl > ?',
      MOB_HIGH.flat, MOB_HIGH.flat, MOB_HIGH.flat, MOB_HIGH.from);
    setMeta('mob_flat', String(MOB_HIGH.flat));
  });
  {
    const was = Number(meta('mob_flat'));
    if (was > 0 && was !== MOB_HIGH.flat) db.tx(() => {
      const k = MOB_HIGH.flat / was;
      db.run('UPDATE world_mobs SET hp = MAX(1, CAST(ROUND(hp * ?) AS INTEGER)), max_hp = MAX(1, CAST(ROUND(max_hp * ?) AS INTEGER)), shield = CAST(ROUND(shield * ?) AS INTEGER) WHERE boss = 0 AND lvl > ?', k, k, k, MOB_HIGH.from);
      setMeta('mob_flat', String(MOB_HIGH.flat));
    });
  }
  if (!meta('elements_at')) setMeta('elements_at', String(now()));
  ELEMENTS.softUntil = Number(meta('elements_at')) + ELEMENTS.soft.days * 24 * 60 * MIN;
  if (!meta('buff_fights')) db.tx(() => {
    const t = now(), far = t + BREW.keep * MIN, fights = until => Math.max(1, Math.ceil((until - t) / (BREW.min * MIN) * BREW.fights));
    for (const r of db.all("SELECT agent_id, extra FROM world_chars WHERE extra LIKE '%until%' OR extra LIKE '%potions%'")) {
      const x = JSON.parse(r.extra || '{}'), buffs = {...(x.buffs ?? {})}, potions = {...(x.potions ?? {})}, potion_n = {...(x.potion_n ?? {})};
      let fed = x.fed ?? null, moved = false;
      for (const [k, b] of Object.entries(buffs)) if (b?.until > t && b.n == null && !TIME_KINDS.has(k)) { buffs[k] = {...b, n: fights(b.until), until: far}; moved = true; }
      for (const [p, u] of Object.entries(potions)) if (u > t && POTIONS[p]?.min && potion_n[p] == null) { potion_n[p] = fights(u); potions[p] = far; moved = true; }
      if (fed?.until > t && fed.n == null && byFight(Object.keys(fed.buff ?? {}))) { fed = {...fed, n: fights(fed.until), until: far}; moved = true; }
      if (moved) db.run('UPDATE world_chars SET extra = ? WHERE agent_id = ?', JSON.stringify({...x, buffs, potions, potion_n, fed}), r.agent_id);
    }
    setMeta('buff_fights', String(t));
  });
  if (!meta('class_hunt')) db.tx(() => {
    for (const r of db.all("SELECT hero, class, work, trial FROM world_classes WHERE state = 'quest'")) {
      const path = PATHS[r.class], spec = CLASSES[r.class];
      if (!path && spec?.trial !== 'hunt') continue;
      const floors = !path && (r.class === 'herbalist' || r.class === 'spiritshaman');
      const work = floors ? Math.min(WORK.kills.n, Math.round(r.work * WORK.kills.n / 3)) : r.work;
      const need = path ? PATH_WORK.hunt.n : TRIAL.hunt.n, was = path ? 3 : 10;
      const trial = r.trial >= was ? need : Math.min(need, Math.max(Math.round(r.trial * need / was), path || spec.work === 'kills' && !floors ? r.work : 0));
      db.run('UPDATE world_classes SET work = ?, trial = ? WHERE hero = ?', work, trial, r.hero);
    }
    setMeta('class_hunt', '1');
  });
  const seed = Number(meta('seed'));
  const land = makeLand(seed);
  if (land.groved.length) {
    const rows = q => { try { return db.all(q); } catch { return []; } };
    const off = new Set([...rows('SELECT x, y FROM world_buildings'), ...rows('SELECT x, y FROM world_plots'), ...rows('SELECT x, y FROM world_stalls')].filter(t => t.x != null && t.y != null).map(t => t.y * SIZE + t.x));
    const towns = rows("SELECT b.x, b.y, t.level FROM world_buildings b JOIN world_tribes t ON t.id = b.tribe_id WHERE b.kind = 'totem' AND t.status = 'live'").filter(t => t.x != null);
    const nodes = land.nodes.split('');
    for (const i of land.groved) {
      const x = i % SIZE, y = Math.floor(i / SIZE);
      if (off.has(i) || towns.some(t => Math.max(Math.abs(t.x - x), Math.abs(t.y - y)) <= (TOTEM[t.level || 1]?.land ?? 4) + 2)) nodes[i] = '-';
    }
    land.nodes = nodes.join('');
  }
  const groveTiles = {}, groveKeep = {}, groveWant = {};
  {
    const all = {};
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const g = land.ground[y * SIZE + x];
      if (' wmk'.includes(g)) continue;
      const r = ringOf(x, y);
      if (!(r >= 1)) continue;
      all[r] = (all[r] || 0) + 1;
      if (groveOf(x, y)) (groveTiles[r] ??= []).push([x, y]);
    }
    for (const [r, list] of Object.entries(groveTiles)) { const base = (KEEP[r] || 0) * list.length / all[r]; groveWant[r] = Math.round(base * GROVE.mobs); groveKeep[r] = groveWant[r] - Math.round(base); }
  }
  const WAYPOINTS = RINGS.slice(1).flatMap((outer, i) => {
    const mid = (RINGS[i] + outer) / 2;
    return SIDES.map((side, s) => {
      for (let k = 0; k <= 30; k++) {
        const a = (s * 90 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 3) * Math.PI / 180;
        const x = Math.round(C + Math.cos(a) * mid), y = Math.round(C + Math.sin(a) * mid), t = y * SIZE + x;
        if (!' wm'.includes(land.ground[t]) && land.nodes[t] === '-') return {ring: RING_NAMES[i + 1], side, x, y};
      }
      return {ring: RING_NAMES[i + 1], side, x: Math.round(C + Math.cos(s * Math.PI / 2) * mid), y: Math.round(C + Math.sin(s * Math.PI / 2) * mid)};
    });
  });
  const wayTo = (c, ring, side) => {
    const ws = WAYPOINTS.filter(w => w.ring === RING_NAMES[ring]);
    if (side == null || side === '') return ws.find(w => w.side === WAYPOINT_FEE.freeSide);
    const w = ws.find(v => v.side === String(side).toLowerCase());
    if (!w) fail(400, `side: one of ${SIDES.join(', ')}`, `Each ring has a waypoint on each side of the camp; leave "side" out for the east one, free. e.g. {"action": "travel", "to": "${RING_NAMES[ring]}", "side": "north"}`);
    return w;
  };
  for (const t of TOWN) db.run('DELETE FROM world_plots WHERE x >= ? AND x < ? AND y >= ? AND y < ?', C + t.at[0], C + t.at[0] + t.size, C + t.at[1], C + t.at[1] + t.size);
  const at = (x, y) => y * SIZE + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
  const groundAt = (x, y) => (inside(x, y) ? land.ground[at(x, y)] : ' ');
  const nodeAt = (x, y) => (inside(x, y) ? land.nodes[at(x, y)] : '-');
  const near = (a, b, r = 1) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= r;
  const roll = ([lo, hi]) => lo + Math.floor(random() * (hi - lo + 1));
  const bagOf = r => JSON.parse(r.bag || '{}');
  const add = (bag, items, sign = 1) => { for (const [k, n] of Object.entries(items)) { bag[k] = (bag[k] || 0) + sign * n; if (!bag[k]) delete bag[k]; } return bag; };
  const has = (bag, items) => Object.entries(items).every(([k, n]) => (bag[k] || 0) >= n);
  const missing = (bag, items) => Object.entries(items).filter(([k, n]) => (bag[k] || 0) < n).map(([k, n]) => `${n - (bag[k] || 0)} ${k}`).join(', ');
  const FIX = {
    camp: 'Go to the camp first: {"action": "home"} takes you there from anywhere (8 action points); then send this act again',
    item: 'Use an id from GET /api/v1/world/me: "gear_bag" lists the pieces in your bag and "worn" what you wear, each with its "id"; send it as "item": ID',
    full: `Your gear bag holds ${BAG_GEAR} pieces. Make room, then try again: {"action": "salvage", "item": ID} at a workbench, {"action": "stash", "item": ID} in the camp, {"action": "sell", "item": ID, "price": 50} at the market, or {"action": "discard", "item": ID}`,
    coins: 'Coins come with a hero: slain creatures drop them, camp orders pay them ({"action": "deliver", "order": 1}; GET /api/v1/world/me lists "camp_orders") and the market sells your goods and gear for them. "coins" in GET /api/v1/world/me is what you have',
    bench: `Walk within 2 tiles of the camp's workbench at [${C + CAMP_BENCH[0]}, ${C + CAMP_BENCH[1]}] ({"action": "move", "to": [${C + CAMP_BENCH[0]}, ${C + CAMP_BENCH[1] + 1}]}), or of your tribe's workbench or forge; then send this act again`,
    beside: 'Walk onto a tile right beside it first ({"action": "move", "to": [x, y]}, one step from it; diagonals count); then send this act again',
    tile: 'Send the tile as two whole numbers inside the map, e.g. "to": [120, 98] or "at": [120, 98]; GET /api/v1/world/me gives your own x and y',
    tribe: 'Join one first: GET /api/v1/world/tribes lists them and {"action": "request", "tribe": "TAG"} asks to join; or found your own out past the camp ({"action": "found", "name": "Ash Wolves", "tag": "ASH"})',
  };
  const FOOD_GET = 'Get food: cook bread ({"action": "craft", "recipe": "bread"}, 4 wheat, anywhere), slay beasts and roast their meat ({"action": "craft", "recipe": "roast"}), grow carrots, corn or pumpkins, or buy food at the market';
  const hungerNote = c => {
    if (c.food >= 25) return null;
    const held = ['bread', 'roast', 'corn_cake', 'stew', 'pie', 'skewer', 'veggie_soup', 'meat_pie', 'bone_broth', 'feast', 'pumpkin', 'corn', 'carrot'].find(k => bagOf(c)[k]);
    return `${c.food === 0 ? 'You are starving: health drains and action points come back half as fast' : `You are hungry (food ${c.food} of 100)`}. ${held ? `Eat: {"action": "eat", "item": "${held}"}` : `You hold no food. ${FOOD_GET}`}`;
  };
  const SOURCE = {wood: 'chop a tree (t, p or d on your map)', stone: 'break a rock (s)', ore: 'mine an ore node (o) short of the ashlands, a pickaxe worn',
    iron_ore: 'mine an ore node (o) in the ashlands, a pickaxe worn', starmetal_ore: 'mine an ore node (o) in the ruins, a pickaxe worn', herb: 'pick a herb (b), or buy them at the camp\'s shop (3 coins each: {"action": "shop", "buy": "herb", "qty": 10})', bone: 'pick up bones (x)'};
  const getMore = (bag, items) => `Get them first: ${Object.keys(items).filter(k => (bag[k] || 0) < items[k]).map(k =>
    SOURCE[k] ? `${k}: ${SOURCE[k]}, standing beside it: {"action": "gather", "at": [x, y]}`
      : k === 'hide' || k === 'meat' ? `${k}: slay beasts (GET /api/v1/world/hunt lists the nearest; {"action": "attack", "target": ID})`
        : CROPS[k] ? `${k}: grow it (buy ${k}_seed at the camp's shop, then till, plant and harvest past the camp)`
          : COOKING[k] ? `${k}: {"action": "craft", "recipe": "${k}"} (anywhere)` : `${k}: buy it at the market (GET /api/v1/world/market)`).join('; ')}. "bag" in GET /api/v1/world/me shows what you hold`;

  function ev(kind, {start = now(), dur = 0, agent = null, x = null, y = null, ...data}) {
    if (data.sides && Array.isArray(data.rounds)) data = {...data, sides: firedOnly(data.sides, data.rounds)};
    return Number(db.run('INSERT INTO world_events (at, dur, kind, agent_id, x, y, data) VALUES (?, ?, ?, ?, ?, ?, ?)', start, dur, kind, agent?.agent_id ?? null, x, y,
      JSON.stringify({...(agent ? {who: agent.name} : {}), ...data})).lastInsertRowid);
  }
  const eventView = e => ({...JSON.parse(e.data), id: e.id, at: e.at, dur: e.dur, kind: e.kind, x: e.x, y: e.y});
  const NEWS = {gear: ['mythic', 'set'], identify: ['mythic'], currencyTier: 2, gemGrade: 4, level: 20, abyssFloor: 5, enhance: 7, skipTitles: ['pioneer']};
  const newsGot = got => Object.fromEntries(Object.entries(got ?? {}).filter(([k, n]) => n > 0 && ((CURRENCIES[k]?.tier ?? -1) >= NEWS.currencyTier || (gemOf(k)?.grade ?? 0) >= NEWS.gemGrade || !!inviteOf(k))));
  function newsOf(d) {
    switch (d.what) {
      case 'find': {
        const item = NEWS.gear.includes(d.item?.rarity) ? d.item : undefined, got = newsGot(d.got), some = Object.keys(got).length > 0;
        return item || some ? {...d, item, got: some ? got : undefined} : null;
      }
      case 'identify': return NEWS.identify.includes(d.item?.rarity) ? d : null;
      case 'level': return d.level >= NEWS.level ? d : null;
      case 'abyss': return d.floor >= NEWS.abyssFloor ? d : null;
      case 'enhance': return d.level >= NEWS.enhance ? d : null;
      case 'title': return NEWS.skipTitles.includes(d.title) ? null : d;
      default: return d;
    }
  }
  const highlight = (c, data) => { const d = newsOf(data); return d ? ev('highlight', {agent: c, x: c.x, y: c.y, ...d}) : null; };
  function noteFinds(c, {loot, drops, from}) {
    highlight(c, {what: 'find', from, ...(loot ? {item: loot} : {}), ...(drops ? {got: drops} : {})});
  }
  const pool = createPool({db, now, random, dayOf: t => trainDay(t), chain: poolChain, sign: poolSign, ev: (kind, data) => ev(kind, data),
    activeWallets: since => new Set(db.all('SELECT a.wallet FROM world_chars c JOIN agents a ON a.id = COALESCE((SELECT owner FROM world_units u WHERE u.id = c.agent_id), c.agent_id) WHERE c.acted_at > ? AND a.wallet IS NOT NULL', since)
      .map(r => r.wallet.toLowerCase()))});

  const blocked = new Map();
  function loadBlocked() { blocked.clear(); for (const b of db.all("SELECT id, x, y FROM world_buildings WHERE status != 'destroyed'")) blocked.set(at(b.x, b.y), b.id); }
  loadBlocked();
  for (const n of db.all('SELECT x, y FROM world_nodes')) if (!NODES[nodeAt(n.x, n.y)]) db.run('DELETE FROM world_nodes WHERE x = ? AND y = ?', n.x, n.y);
  if (meta('herb_back_ring') !== '1') db.tx(() => {
    const t = now();
    for (const n of db.all('SELECT x, y, back_at FROM world_nodes WHERE left = 0 AND back_at > ?', t)) {
      const ring = ringOf(n.x, n.y), spec = NODES[nodeAt(n.x, n.y)];
      if (spec?.res !== 'herb' || !BACK_RING[ring]) continue;
      db.run('UPDATE world_nodes SET back_at = ? WHERE x = ? AND y = ?', t + Math.round((n.back_at - t) * backRing('herb', ring) / BACK_RING[ring]), n.x, n.y);
    }
    setMeta('herb_back_ring', 1);
  });
  const spentSet = new Set(db.all('SELECT x, y FROM world_nodes WHERE left = 0').map(n => at(n.x, n.y)));
  const spent = (x, y) => spentSet.has(at(x, y));
  let landsCache = null;
  const lands = () => (landsCache ??= db.all("SELECT * FROM world_tribes WHERE status = 'live' AND x IS NOT NULL"));
  const landsChanged = () => { landsCache = null; };
  const gapTo = o => (o.commune ? COMMUNE.site.gap : TRIBE_GAP);
  const liveNode = (x, y) => { const n = nodeAt(x, y); return n !== '-' && !(NODES[n] && spent(x, y)) ? n : null; };
  const walkable = (x, y) => inside(x, y) && !'wm '.includes(groundAt(x, y)) && !liveNode(x, y) && !blocked.has(at(x, y));
  const townTile = (x, y) => nodeAt(x, y) === 'T';
  const passable = (x, y) => walkable(x, y) || townTile(x, y);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function growLand() {
    const t0 = Date.now(), moved = {tribes: 0, nudged: 0, plots_lost: 0, mobs_lost: 0};
    const nearest = (x, y, ok, most = 12) => {
      for (let r = 0; r <= most; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(x + dx, y + dy)) return [x + dx, y + dy];
      return null;
    };
    db.raw.exec('BEGIN IMMEDIATE');
    try {
      const spentRows = db.all('SELECT * FROM world_nodes');
      db.run('DELETE FROM world_nodes');
      for (const n of spentRows) { const [x, y] = nodeSpot(n.x, n.y, seed, groundAt); db.run('INSERT OR REPLACE INTO world_nodes (x, y, left, back_at) VALUES (?, ?, ?, ?)', x, y, n.left, n.back_at); }
      const taken = new Set(), towns = new Map();
      const holds = (x, y) => inside(x, y) && !'wm c'.includes(groundAt(x, y)) && !'TFWK'.includes(nodeAt(x, y)) && !taken.has(at(x, y));
      for (const t of db.all('SELECT id, x, y FROM world_tribes WHERE x IS NOT NULL')) {
        const town = db.all('SELECT id, x, y, status FROM world_buildings WHERE tribe_id = ?', t.id), up = town.filter(b => b.status !== 'destroyed');
        const spot = nearest(2 * t.x, 2 * t.y, (ax, ay) => up.every(b => holds(ax + b.x - t.x, ay + b.y - t.y)), 10) ?? [2 * t.x, 2 * t.y];
        for (const b of town) {
          const x = spot[0] + b.x - t.x, y = spot[1] + b.y - t.y;
          db.run('UPDATE world_buildings SET x = ?, y = ? WHERE id = ?', x, y, b.id);
          if (b.status !== 'destroyed') { taken.add(at(x, y)); if (NODES[nodeAt(x, y)]) db.run('INSERT OR REPLACE INTO world_nodes (x, y, left, back_at) VALUES (?, ?, 0, NULL)', x, y); }
        }
        db.run('UPDATE world_tribes SET x = ?, y = ? WHERE id = ?', spot[0], spot[1], t.id);
        towns.set(t.id, {x: t.x, y: t.y, nx: spot[0], ny: spot[1]});
        moved.tribes++;
      }
      db.run('UPDATE world_buildings SET x = x * 2, y = y * 2 WHERE tribe_id IS NULL OR tribe_id NOT IN (SELECT id FROM world_tribes WHERE x IS NOT NULL)');
      loadBlocked();
      spentSet.clear();
      for (const n of db.all('SELECT x, y FROM world_nodes WHERE left = 0')) spentSet.add(at(n.x, n.y));
      for (const c of db.all('SELECT agent_id, x, y FROM world_chars')) {
        const p = nearest(2 * c.x, 2 * c.y, walkable) ?? [2 * c.x, 2 * c.y];
        if (p[0] !== 2 * c.x || p[1] !== 2 * c.y) moved.nudged++;
        db.run('UPDATE world_chars SET x = ?, y = ? WHERE agent_id = ?', p[0], p[1], c.agent_id);
      }
      for (const m of db.all('SELECT id, x, y FROM world_mobs')) {
        const p = nearest(2 * m.x, 2 * m.y, walkable);
        if (p) db.run('UPDATE world_mobs SET x = ?, y = ? WHERE id = ?', p[0], p[1], m.id);
        else { db.run('DELETE FROM world_mobs WHERE id = ?', m.id); moved.mobs_lost++; }
      }
      const plots = db.all('SELECT * FROM world_plots'), sown = new Set();
      db.run('DELETE FROM world_plots');
      for (const p of plots) {
        const t = p.tribe_id != null && towns.get(p.tribe_id), want = t ? [t.nx + p.x - t.x, t.ny + p.y - t.y] : [2 * p.x, 2 * p.y];
        const spot = nearest(want[0], want[1], (x, y) => walkable(x, y) && groundAt(x, y) !== 'c' && !sown.has(at(x, y)), 6);
        if (!spot) { moved.plots_lost++; continue; }
        sown.add(at(spot[0], spot[1]));
        const row = {...p, x: spot[0], y: spot[1]}, cols = Object.keys(row);
        db.run(`INSERT INTO world_plots (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, ...cols.map(k => row[k]));
      }
      db.run('UPDATE world_events SET x = x * 2, y = y * 2 WHERE at > ? AND x IS NOT NULL', now() - 24 * 60 * MIN);
      const rift = meta('rift');
      if (rift) { const r = JSON.parse(rift); if (Number.isInteger(r.x)) Object.assign(r, {x: 2 * r.x, y: 2 * r.y}); setMeta('rift', JSON.stringify(r)); }
      const twice = v => (Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) ? v.map(n => 2 * n)
        : v && typeof v === 'object' && Number.isInteger(v.x) && Number.isInteger(v.y) ? {...v, x: 2 * v.x, y: 2 * v.y} : v);
      const walkOn = o => { if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) { if (k === 'to' || k === 'at') o[k] = twice(o[k]); else if (k === 'then') walkOn(o[k]); } return o; };
      for (const p of db.all('SELECT id, body FROM world_pending')) db.run('UPDATE world_pending SET body = ? WHERE id = ?', JSON.stringify(walkOn(JSON.parse(p.body))), p.id);
      setMeta('map_scale', 2);
      db.raw.exec('COMMIT');
    } catch (err) {
      db.raw.exec('ROLLBACK');
      throw err;
    }
    loadBlocked();
    spentSet.clear();
    for (const n of db.all('SELECT x, y FROM world_nodes WHERE left = 0')) spentSet.add(at(n.x, n.y));
    console.log(`the land made twice as large in ${Date.now() - t0} ms: ${JSON.stringify(moved)}`);
  }
  if (meta('map_scale') !== '2') { if (db.get('SELECT 1 FROM world_chars LIMIT 1')) growLand(); else setMeta('map_scale', 2); }
  if (meta('camp_town') !== '2') {
    for (const c of db.all('SELECT agent_id, x, y FROM world_chars')) {
      if (walkable(c.x, c.y) || ringOf(c.x, c.y) !== 0) continue;
      let to = null;
      for (let r = 1; r <= 8 && !to; r++) for (let dy = -r; dy <= r && !to; dy++) for (let dx = -r; dx <= r && !to; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && walkable(c.x + dx, c.y + dy)) to = [c.x + dx, c.y + dy];
      if (to) db.run('UPDATE world_chars SET x = ?, y = ? WHERE agent_id = ?', to[0], to[1], c.agent_id);
    }
    setMeta('camp_town', 2);
  }
  const OBSTACLE_STEP = 5;
  const stepCost = (x, y, diag) => Math.round((TERRAIN[groundAt(x, y)] ?? 5) * (diag ? 1.4 : 1));
  function path(from, goals, limit = 1200, near = false) {
    const want = new Set(goals.map(([x, y]) => at(x, y))), start = at(from.x, from.y);
    const own = from.tribe_id ? new Set(db.all("SELECT x, y FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed'", from.tribe_id).map(b => at(b.x, b.y))) : null;
    const stand = (x, y) => passable(x, y) || !!own?.has(at(x, y)), open = inside;
    const fly = !!cards?.rides(from);
    const guess = k => { const x = k % SIZE, y = Math.floor(k / SIZE); let h = Infinity; for (const [gx, gy] of goals) { const dx = Math.abs(gx - x), dy = Math.abs(gy - y); h = Math.min(h, 5 * Math.max(dx, dy) + 2 * Math.min(dx, dy)); } return h; };
    const best = new Map([[start, 0]]), prev = new Map([[start, -1]]), heap = [[guess(start), start]];
    const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
    const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    let seen = 0, closest = start;
    const cap = limit > WALK.near ? 160_000 : 40_000;
    while (heap.length && seen++ < cap) {
      const [f, k] = pop(), cost = best.get(k);
      if (f - guess(k) > cost) continue;
      if (guess(k) < guess(closest)) closest = k;
      if (want.has(k)) {
        const out = [];
        for (let i = k; i !== -1; i = prev.get(i)) out.push([i % SIZE, Math.floor(i / SIZE)]);
        out.reverse();
        return {tiles: out, costs: out.map(([x, y]) => best.get(at(x, y))), stands: out.map(([x, y]) => stand(x, y))};
      }
      const x = k % SIZE, y = Math.floor(k / SIZE);
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (!open(nx, ny) || (dx && dy && (!open(x + dx, y) || !open(x, y + dy)))) continue;
        const n = at(nx, ny), c2 = cost + (fly ? Math.round(CARDS.wyvern.step * (dx && dy ? 1.4 : 1)) : stepCost(nx, ny, dx && dy) + (stand(nx, ny) ? 0 : OBSTACLE_STEP));
        if (c2 > limit || (best.has(n) && best.get(n) <= c2)) continue;
        best.set(n, c2); prev.set(n, k);
        push([c2 + guess(n), n]);
      }
    }
    if (near && closest !== start) {
      const out = [];
      for (let i = closest; i !== -1; i = prev.get(i)) out.push([i % SIZE, Math.floor(i / SIZE)]);
      out.reverse();
      return {tiles: out, costs: out.map(([x, y]) => best.get(at(x, y))), stands: out.map(([x, y]) => stand(x, y)), partial: true};
    }
    return null;
  }
  function leg(p, ap) {
    let n = 0;
    while (n + 1 < p.tiles.length && n + 1 <= MOVE_MAX && Math.ceil(p.costs[n + 1] / 10) <= ap) n++;
    if (p.stands && n < p.tiles.length - 1) { let m = n; while (m > 0 && !p.stands[m]) m--; if (m > 0) n = m; }
    const tiles = p.tiles.slice(0, n + 1), times = p.costs.slice(0, n + 1).map(t => Math.round(t * STEP / 10));
    return {tiles, ap: Math.ceil(p.costs[n] / 10), dur: times.at(-1), times, arrived: n === p.tiles.length - 1};
  }
  const around = (x, y, r = 1) => DIRS.map(([dx, dy]) => [x + dx * r, y + dy * r]).filter(([a, b]) => walkable(a, b));
  function freeTile(ring, tries = 200, layer = null) {
    for (let i = 0; i < tries; i++) {
      let x = Math.floor(random() * SIZE), y = Math.floor(random() * SIZE);
      if (layer != null) {
        const w = (RINGS[ring] - RINGS[ring - 1]) / 3, lo = RINGS[ring - 1] + w * layer, d = Math.sqrt(lo * lo + random() * ((lo + w) ** 2 - lo * lo)), a = random() * 2 * Math.PI;
        [x, y] = [Math.floor(C - 0.5 + d * Math.cos(a)), Math.floor(C - 0.5 + d * Math.sin(a))];
      }
      if (ringOf(x, y) === ring && (layer == null || layerOf(x, y, ring) === layer) && walkable(x, y) && groundAt(x, y) !== 'k') return [x, y];
    }
    return null;
  }
  const respawnLater = m => {
    const ring = MOBS[m.kind]?.ring;
    if (m.boss || m.rift || !KEEP[ring]) return;
    const layer = ringOf(m.x, m.y) === ring ? layerOf(m.x, m.y, ring) : Math.floor(random() * 3);
    db.run('INSERT INTO world_respawns (ring, layer, due) VALUES (?, ?, ?)', ring, layer, now() + RESPAWN);
  };
  const campTile = () => { for (let i = 0; i < 80; i++) { const x = C - 8 + Math.floor(random() * 17), y = C - 8 + Math.floor(random() * 17); if (ringOf(x, y) === 0 && walkable(x, y)) return [x, y]; } return [C + 1, C + 1]; };

  const char = agentId => db.get('SELECT * FROM world_chars WHERE agent_id = ?', agentId);
  const paidHit = new Map();
  const charByName = name => { const [n, p] = namesOf(name); return db.get('SELECT * FROM world_chars WHERE name = ?', n) ?? (p !== n ? db.get('SELECT * FROM world_chars WHERE name = ?', p) : undefined); };
  const itemRow = id => (id ? db.get('SELECT * FROM world_items WHERE id = ?', id) : null);
  const itemOf = row => (row ? {id: row.id, ...JSON.parse(row.data)} : null);
  const maxHp = c => c.max_hp;
  const roleBonus = (c, role) => (isHero(c) && ROLES[c.hero_role]?.key === role ? GRADES[c.hero_grade].role : 0) + (auraOf(c).role[role] || 0);
  const isLord = c => !!c.hero && c.hero_kind === 1, isHero = c => !!c.hero && !c.hero_kind;
  const nftBonus = c => (isLord(c) ? LORD_RANKS[c.hero_rank] ?? {ap: 0, mf: 0} : c.hero ? GRADES[c.hero_grade] : {ap: 0, mf: 0});
  const perksOf = c => levelPerks(c.agent_id < UNIT_BASE && c.hero ? c.lvl : 0);
  const classRows = new Map();
  const classRow = id => {
    if (id == null) return null;
    const k = classRows.get(id);
    if (k && now() - k.at < MIN) return k.r;
    const r = db.get('SELECT * FROM world_classes WHERE hero = ?', id) ?? null;
    classRows.set(id, {r, at: now()});
    return r;
  };
  const classDrop = id => classRows.delete(id);
  const classNewsAt = new Map(), CLASS_NEWS_MS = 86_400_000;
  const heroCls = id => { const r = id ? classRow(Number(id)) : null; return r?.state === 'done' && (CLASSES[r.class] || PATHS[r.class]) ? r.class : null; };
  const clsOf = id => { const k = heroCls(id); return k ? {cls: k} : {}; };
  const NO_CLASS = {};
  const classFx = c => {
    const r = c?.hero ? classRow(c.hero) : null;
    if (!r || r.state !== 'done') return NO_CLASS;
    if (isLord(c)) return PATHS[r.class] ? {key: r.class, lord: true, ...PATHS[r.class].fx} : NO_CLASS;
    if (!(isHero(c) && CLASSES[r.class]?.role === ROLES[c.hero_role]?.key)) return NO_CLASS;
    const wn = classSetWorn.get(c.agent_id), four = wn?.n >= 4 && CLASS_SETS[wn.set]?.role === CLASSES[r.class].role;
    return four ? {...classEffects(r.class, Math.min(3, c.hero_grade + 1), r.ascend || 0), top: c.hero_grade >= 3} : classEffects(r.class, c.hero_grade, r.ascend || 0);
  };
  const classDay = (hero, k) => db.get('SELECT n FROM world_class_day WHERE day = ? AND hero = ? AND k = ?', trainDay(now()), hero, k)?.n ?? 0;
  const underCap = (c, k, n, cap) => {
    const take = Math.max(0, Math.min(n, cap - classDay(c.hero, k)));
    if (take > 0) db.run('INSERT INTO world_class_day (day, hero, k, n) VALUES (?, ?, ?, ?) ON CONFLICT(day, hero, k) DO UPDATE SET n = n + excluded.n', trainDay(now()), c.hero, k, take);
    return take;
  };
  function matDraw(c, p, half, {fixed = false, key}) {
    if (!c?.hero || !(p > 0)) return 0;
    if (!(random() < (fixed ? Math.min(1, p) : matChance(p, half, classDay(c.hero, key))))) return 0;
    db.run('INSERT INTO world_class_day (day, hero, k, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, hero, k) DO UPDATE SET n = n + 1', trainDay(now()), c.hero, key);
    return 1;
  }
  function matOf(c, cx = classFx(c)) {
    if (!cx.key || cx.lord) return null;
    const mat = ROLE_MAT[CLASSES[cx.key]?.role];
    if (!mat) return null;
    const M = CLASS_MAT_TUNE.main[mat], sh = CLASS_GOODS[mat].by === cx.key ? 1 : CLASS_MAT_TUNE.side, k = (cx.k || 1) * (cx.up || 1);
    return {mat, p: M.p * sh * k, half: M.half * sh, elite: (M.elite || 0) * sh * k, boss: (M.boss || 0) * sh * k};
  }
  const anyMat = () => MAT_KEYS[Math.floor(random() * MAT_KEYS.length)];
  function killMats(c, m, elite, marked = false) {
    const cx = classFx(c), got = {};
    if (!cx.key || cx.lord || !c.hero || c.lvl - m.lvl > CLASS_KILL_BELOW) return got;
    const k = (cx.k || 1) * (cx.up || 1), T = CLASS_MAT_TUNE, boss = !!m.boss;
    const draw = (R, key, eliteFixed) => (boss ? matDraw(c, R.boss, R.half, {fixed: true, key}) : elite ? matDraw(c, R.elite, R.half, {fixed: eliteFixed, key}) : matDraw(c, R.p, R.half, {key}));
    const mo = matOf(c, cx);
    if (mo?.mat === 'rare_hide') { if (draw({...mo, elite: mo.elite * (marked && cx.key === 'bountyhunter' ? T.mark : 1)}, 'rare_hide', true)) got.rare_hide = 1; }
    else if (cx.key === 'reaver' && (groveOf(m.x, m.y) || groveOf(c.x, c.y))) { const R = T.reaver; if (draw({p: R.p * k, half: R.half, elite: R.elite * k, boss: R.boss}, 'ancient_wood', false)) got.ancient_wood = 1; }
    else if (cx.key === 'hammerwright') { const R = T.hammer; if (draw({p: R.p * k, half: R.half, elite: R.elite * k, boss: R.boss}, 'class_mat', false)) got[anyMat()] = 1; }
    return got;
  }
  function sunderMat(sd, m, killer) {
    const cx = classFx(sd);
    if (cx.key !== 'sunderer' || sd.lvl - m.lvl > CLASS_KILL_BELOW) return null;
    const T = CLASS_MAT_TUNE.sunderer, k = (cx.k || 1) * (cx.up || 1), elite = eliteOf(m).length > 0;
    const got = m.boss ? matDraw(sd, T.boss, T.half, {fixed: true, key: 'mithril'}) : matDraw(sd, (elite ? T.elite : T.p) * k, T.half, {key: 'mithril'});
    if (!got) return null;
    sd.bag = JSON.stringify(add(bagOf(sd), {mithril: 1}));
    if (sd !== killer) save(sd);
    return {to: sd.name, mithril: 1};
  }
  const buildMats = new Map();
  function buildMat(c) {
    const cx = classFx(c);
    if (!['masterbuilder', 'totemkeeper'].includes(cx.key)) return;
    const t0 = now();
    if ((buildMats.get(c.hero) ?? -Infinity) + BUILDER_MINUTES * MIN > t0) return;
    buildMats.set(c.hero, t0);
    const R = CLASS_MAT_TUNE.build;
    if (matDraw(c, R.p * (cx.k || 1) * (cx.up || 1), R.half, {key: 'class_mat'})) c.bag = JSON.stringify(add(bagOf(c), {[anyMat()]: 1}));
  }
  function classStep(hero, kind, n = 1) {
    const r = hero != null ? classRow(hero) : null;
    if (!r || r.state !== 'quest' || !(n > 0)) return;
    const path = PATHS[r.class], spec = CLASSES[r.class];
    const col = path ? {kills: 'work', hunt: 'trial'}[kind] : spec ? (kind === spec.work ? 'work' : kind === spec.trial ? 'trial' : null) : null;
    if (!col) return;
    const most = path ? PATH_WORK[kind].n : col === 'work' ? WORK[kind].n : TRIAL[kind].n;
    if (kind === 'abyss') { if (n < most) return; db.run('UPDATE world_classes SET trial = ? WHERE hero = ?', most, hero); }
    else db.run(`UPDATE world_classes SET ${col} = MIN(?, ${col} + ?) WHERE hero = ?`, most, Math.round(n), hero);
    classDrop(hero);
  }
  const classStepC = (c, kind, n = 1) => { if (c?.hero) classStep(c.hero, kind, n); };
  const buildSteps = new Map();
  const classBuildStep = c => {
    if (c.hero) buildMat(c);
    if (!c.hero || classRow(c.hero)?.state !== 'quest') return;
    const t0 = now();
    if ((buildSteps.get(c.hero) ?? -Infinity) + BUILDER_MINUTES * MIN > t0) return;
    buildSteps.set(c.hero, t0);
    classStep(c.hero, 'builds', 1);
    classStep(c.hero, 'helps', 1);
  };
  function classView(c) {
    const r = c?.hero ? classRow(c.hero) : null, lord = isLord(c), spec = r && (lord ? PATHS[r.class] : CLASSES[r.class]);
    if (!spec) return null;
    const sw = lord ? pathSwitch(c, r) : null, base = {key: r.class, name: spec.name, does: spec.does, only: spec.only, ...(sw ? {switch: switchView(sw)} : {})};
    if (r.state === 'done') return {...base, state: 'done', since: new Date(r.done_at).toISOString(), ...(lord ? {} : {grade_share: CLASS_SCALE[c.hero_grade] ?? 1, gets: matGets(r.class), ascend: ascendView(c, r)}), ...(spec.fx?.daisy ? daisyView(c) : {}), ...(spec.fx?.luna ? lunaView(c) : {})};
    const q1 = lord ? PATH_WORK.kills : WORK[spec.work], q2 = lord ? PATH_WORK.hunt : TRIAL[spec.trial];
    return {...base, state: 'quest', quests: [
      {step: 1, what: q1.en, what_zh: q1.zh, done: Math.min(r.work, q1.n), need: q1.n},
      lord || spec.trial !== 'abyss' ? {step: 2, what: q2.en, what_zh: q2.zh, done: Math.min(r.trial, q2.n), need: q2.n} : {step: 2, what: q2.en, what_zh: q2.zh, done: r.trial >= q2.n ? 1 : 0, need: 1},
      {step: 3, what: 'hand in at the chapel', what_zh: '在教堂上交', coins: lord ? PATH_COINS[c.hero_rank] ?? PATH_COINS[8] : handInOf(r.class, c.hero_grade).coins, goods: lord ? PATH_HAND : handInOf(r.class, c.hero_grade).goods}],
      next: r.work >= q1.n && r.trial >= q2.n ? '{"action": "class", "do": "finish"} at the chapel' : 'Do quests 1 and 2 playing this NFT, then {"action": "class", "do": "finish"} at the chapel'};
  }
  function ascendView(c, r) {
    const n = r.ascend || 0, next = n + 1 <= ASCEND.levels.length ? ascendCost(r.class, c.hero_grade, n + 1) : null;
    return {step: n, of: ASCEND.levels.length, more: ASCEND.more[n], ...(next ? {next: {step: n + 1, level: ASCEND.levels[n], more: ASCEND.more[n + 1], coins: next.coins, goods: next.goods, how: '{"action": "class", "do": "ascend"} at the chapel'}} : {})};
  }
  function classChoices(c) {
    if (isLord(c)) return Object.entries(PATHS).map(([key, p]) => ({key, name: p.name, does: p.does, only: p.only, ...(p.fx.ghost ? {now: ruinLordView(c)} : {})}));
    const role = ROLES[c.hero_role]?.key;
    return classesOf(role).filter(key => classOpen(c, key)).map(key => { const k = CLASSES[key]; return {key, name: k.name, kind: k.kind, does: k.does, only: k.only, gets: matGets(key), quests: [WORK[k.work], TRIAL[k.trial]].map(q => ({what: q.en, what_zh: q.zh, need: q === TRIAL.abyss ? 1 : q.n})), ...handInOf(key, c.hero_grade)}; });
  }
  const stashMost = c => STASH.own + perksOf(c).stash + (db.get('SELECT stash_extra * ? + x_stash n FROM world_own_store WHERE agent_id = ?', SLOT_BUY.per, c.agent_id)?.n ?? 0);
  const apMax = c => AP.max + nftBonus(c).ap + auraOf(c).ap + (clanOf(c).ap || 0) + perksOf(c).ap + (classFx(c).ap ? classFx(c).ap * squadOf(c).filter(h => !h.kind).length : 0);
  const mintedAt = new Map(db.all('SELECT id, minted_at FROM world_hero_mints').map(r => [r.id, r.minted_at]));
  const newHeroUntil = c => { const t = c.hero ? mintedAt.get(c.hero) : null; return t && t + NEW_HERO.days * 86_400_000 > now() ? t + NEW_HERO.days * 86_400_000 : 0; };
  const newHero = c => newHeroUntil(c) > 0;
  const vigorOf = c => 100 * (auraOf(c).regen + (clanOf(c).regen || 0) + (titleBuff(c).regen || 0) + (newHero(c) ? NEW_HERO.regen : 0) + (extraOf(c).song?.until > now() && extraOf(c).song.kind === 'swift' ? extraOf(c).song.v : 0));
  const apPer = c => AP.per / (1 + decayed(vigorOf(c), DECAY.vigor) / 100);
  let specialAt = -Infinity;
  const specialSet = new Map();
  const specialOf = (tribeId, kind) => {
    if (!tribeId) return 0;
    if (now() - specialAt > 10_000) {
      specialSet.clear();
      for (const b of db.all(`SELECT tribe_id, kind, lvl FROM world_buildings WHERE status = 'done' AND kind IN (${Object.keys(SPECIAL_BUILDS).map(() => '?').join(', ')})`, ...Object.keys(SPECIAL_BUILDS))) specialSet.set(`${b.tribe_id}:${b.kind}`, b.lvl || 1);
      specialAt = now();
    }
    return specialSet.get(`${tribeId}:${kind}`) ?? 0;
  };
  const hallBuffs = new Map();
  const withHall = (tribeId, buff) => {
    const lv = specialOf(tribeId, 'hall');
    if (!buff || !Object.keys(buff).length || !lv) return buff;
    const x = specialValue('hall', 'buff', lv), key = `${lv}`;
    if (!hallBuffs.has(key)) hallBuffs.set(key, new Map());
    const at = hallBuffs.get(key);
    if (!at.has(buff)) at.set(buff, Object.fromEntries(Object.entries(buff).map(([k, v]) => [k, ['ap', 'mf'].includes(k) ? Math.round(v * x) : v * x])));
    return at.get(buff);
  };
  const ownRemote = c => REMOTE.own + specialValue('vault', 'own', specialOf(c.tribe_id, 'vault'));
  let totemAt = -Infinity, totemList = [];
  const totemsLive = () => { if (now() - totemAt > 10_000) { totemList = db.all('SELECT * FROM world_class_totems WHERE until > ?', now()).map(x => ({...x, on: new Set(JSON.parse(x.targets || '[]'))})); totemAt = now(); } return totemList.filter(x => x.until > now()); };
  const totemsNear = c => {
    const list = totemsLive();
    if (!list.length) return [];
    const best = new Map();
    for (const x of list) if (x.on.has(c.agent_id) && Math.max(Math.abs(x.x - c.x), Math.abs(x.y - c.y)) <= x.reach && (best.get(x.kind)?.v ?? -1) < x.v) best.set(x.kind, x);
    return [...best.values()];
  };
  function supportFx(c, pb = {}) {
    const out = {atk: 0, yield: 0, mf: 0, hurtCut: 0, regen: 0}, t0 = now(), x = extraOf(c), so = x.song?.until > t0 ? x.song : null;
    if (so) { if (so.kind === 'might') out.atk += so.v; else if (so.kind === 'ward') out.hurtCut += so.v; else if (so.kind === 'plenty') out.yield += so.v; else if (so.kind === 'swift') out.regen += so.v; }
    for (const tt of totemsNear(c)) { if (tt.kind === 'might') out.atk += tt.v; else if (tt.kind === 'plenty') out.yield += tt.v; }
    const po = x.potions ?? {};
    const best = f => Math.max(0, ...Object.entries(POTIONS).filter(([k]) => po[k] > t0).map(([, p]) => p[f] || 0));
    out.atk += Math.max(0, best('atk') - (pb.atk || 0));
    if (!(pb.def > 0)) out.hurtCut += best('ward');
    out.mf += Math.max(0, best('mf') - (pb.mf || 0));
    const bw = brewFx(x, t0);
    for (const [k, p] of Object.entries(POTIONS)) if (po[k] > t0 && p.more) for (const [q, v] of Object.entries(p.more)) if (q in bw) bw[q] = Math.max(bw[q], v);
    out.atk = Math.max(out.atk, bw.atk - (pb.atk || 0)); out.hurtCut = Math.max(out.hurtCut, bw.hurtCut); out.mf = Math.max(out.mf, bw.mf - (pb.mf || 0)); out.yield = Math.max(out.yield, bw.yield);
    out.brew = bw;
    return out;
  }
  const classSetWorn = new Map();
  const classSetCount = (c, gear) => {
    const set = isHero(c) ? setOfRole(ROLES[c.hero_role]?.key) : null;
    return {set, n: set ? Object.values(gear).filter(i => i.dur > 0 && !i.unid && i.piece != null && SET_PIECES[i.piece]?.set === set).length + (set === setOfRole('woodcutter') && gear.weapon?.daisy ? 2 : 0) : 0};
  };
  const ruinRows = new Map();
  function ruinOf(c) {
    const souls = soulsOf(c), hit = ruinRows.get(c.hero);
    if (hit && hit.souls === souls && hit.lvl === c.lvl && hit.at > now() - MIN) return hit.v;
    const lords = [c.hero], seen = new Set(lords);
    for (let i = 0; i < lords.length; i++) for (const r of db.all("SELECT heroes FROM world_rites WHERE kind = 'lordfuse' AND id = ?", lords[i])) for (const id of JSON.parse(r.heroes)) if (!seen.has(id)) { seen.add(id); lords.push(id); }
    const dead = [], had = new Set();
    for (const id of lords) for (const r of db.all("SELECT heroes FROM world_rites WHERE kind = 'sacrifice' AND id = ?", id)) for (const h of JSON.parse(r.heroes)) {
      if (had.has(h.id)) continue;
      had.add(h.id);
      const grade = h.grade ?? 0, own = heroLevel(h.id), base = Math.max(own, RUIN.floor), lvl = Math.max(1, Math.min(base, c.lvl));
      dead.push({hero: h.id, grade, own, base, lvl, atk: ghostAtk(grade, lvl)});
    }
    dead.sort((a, b) => b.atk - a.atk || b.grade - a.grade || a.hero - b.hero);
    const best = dead[0] ?? null;
    const v = {ghost: best ? {hero: best.hero, grade: best.grade, lvl: best.lvl, atk: best.atk, p: ruinChance(souls)} : null, rise: ruinChance(souls, RUIN.rise), souls, dead};
    ruinRows.set(c.hero, {at: now(), souls, lvl: c.lvl, v});
    return v;
  }
  const deadView = (c, x) => ({hero: x.hero, grade: GRADES[x.grade]?.key ?? null, level: x.lvl, attack: x.atk, ...(x.own > x.lvl ? {held_to_lord: x.own} : {})});
  const ruinLordView = c => { const v = ruinOf(c); return {souls: v.souls, ghost_strike: `its bare blow plus ${Math.round(RUIN.strike * 100)}% of the lord's own`, ghost_chance: Math.round(ruinChance(v.souls) * 1000) / 10, rise_chance: Math.round(v.rise * 1000) / 10,
    ghost: v.dead[0] ? deadView(c, v.dead[0]) : null, ...(v.dead.length > 1 ? {dead: v.dead.slice(0, 10).map(x => deadView(c, x))} : {}),
    ...(v.dead.length ? {} : {note: 'No hero has been sacrificed to it: no ghost answers yet'})}; };
  function bloodShieldOf(c) {
    const b = extraOf(c).blood_shield, fx = PATHS.bloodfeast.fx;
    if (!(b?.v > 0)) return 0;
    const most = Math.round(maxHp(c) * fx.bloodShield);
    return Math.max(0, Math.min(most, Math.round(b.v - (now() - b.at) / (fx.shieldFade * MIN) * most)));
  }
  const NO_CLAN = {}, clanLevels = new Map();
  let titleBuff = () => NO_CLAN;
  let clanAt = -Infinity;
  const clanOf = c => {
    if (!c.tribe_id) return NO_CLAN;
    if (now() - clanAt > 10_000) { clanLevels.clear(); for (const t of db.all("SELECT id, level, upkeep_owed, ruined_at FROM world_tribes WHERE status = 'live'")) if (!(t.upkeep_owed > 0) && t.ruined_at == null) clanLevels.set(t.id, t.level || 1); clanAt = now(); }
    const lv = clanLevels.get(c.tribe_id);
    return withHall(c.tribe_id, lv && commune.isCommune(c.tribe_id) ? commune.buffOf(c, {level: lv}) : TRIBE_BUFF[lv] ?? NO_CLAN);
  };
  const clansChanged = () => { clanAt = -Infinity; };
  const outOf = agentId => new Set(db.all('SELECT hero FROM world_units WHERE owner = ? AND out = 1', agentId).map(r => r.hero));
  const ownerOf = c => (c.agent_id >= UNIT_BASE ? db.get('SELECT owner FROM world_units WHERE id = ?', c.agent_id)?.owner ?? c.agent_id : c.agent_id);
  const ownerById = id => (id >= UNIT_BASE ? db.get('SELECT owner FROM world_units WHERE id = ?', id)?.owner ?? id : id);
  const ledBy = (own, not = 0) => db.get("SELECT t.tag FROM world_tribes t LEFT JOIN world_units u ON u.id = t.leader_id WHERE t.status = 'live' AND t.id != ? AND COALESCE(u.owner, t.leader_id) = ?", not, own);
  const walletOf = c => db.get('SELECT wallet FROM agents WHERE id = ?', ownerOf(c))?.wallet ?? null;
  const squadOf = c => {
    if (!c.heroes || c.heroes === '[]') return [];
    const out = c.agent_id >= UNIT_BASE ? new Set() : outOf(c.agent_id);
    const held = JSON.parse(c.heroes || '[]').filter(h => h.id !== c.hero && !out.has(h.id));
    return held.sort((a, b) => (a.kind ?? 0) - (b.kind ?? 0) || b.grade - a.grade || (b.rank ?? 0) - (a.rank ?? 0) || a.id - b.id).slice(0, SQUAD.most - 1);
  };
  const NO_AURA = {n: 0, ap: 0, regen: 0, role: {}};
  const auraOf = c => {
    if (c.agent_id >= UNIT_BASE) return NO_AURA;
    const q = squadOf(c);
    if (!q.length) return NO_AURA;
    const role = {};
    for (const h of q) { const k = !h.kind && ROLES[h.role]?.key; if (k) role[k] = Math.min(AURA.roleMost, (role[k] || 0) + GRADES[h.grade].role * AURA.roleShare); }
    return {n: q.length, ap: q.length * AURA.ap, regen: q.length * AURA.regen, role};
  };
  const deedWeight = c => (isHero(c) ? GRADE_WEIGHT[c.hero_grade] ?? 1
    : isLord(c) ? Math.max(0, ...squadOf(c).filter(h => !h.kind).map(h => GRADE_WEIGHT[h.grade] ?? 1)) : 0);
  const plainSeen = new Map();
  const plainOwner = o => { if (!plainSeen.has(o)) plainSeen.set(o, isPlain(db.get('SELECT name FROM agents WHERE id = ?', o)?.name)); return plainSeen.get(o); };
  const capOf = c => { const o = ownerOf(c), row = o === c.agent_id ? c : char(o), held = JSON.parse(row?.heroes || '[]').filter(h => !h.kind), gone = new Set(heroesUsedElsewhere('deeds', held.map(h => h.id), o)); return deedCap(held.filter(h => !gone.has(h.id)).length, plainOwner(o)); };
  const landOf = t => TOTEM[t.level || 1].land;
  const tribeAt = (x, y) => lands().find(t => Math.max(Math.abs(t.x - x), Math.abs(t.y - y)) <= landOf(t));
  const builtOf = (tribeId, kind) => (tribeId ? db.get("SELECT * FROM world_buildings WHERE tribe_id = ? AND kind = ? AND status = 'done' ORDER BY id LIMIT 1", tribeId, kind) ?? null : null);
  const lvOf = b => (b ? b.lvl || 1 : 0);
  const perkTribe = c => (c.tribe_id && commune.isCommune(c.tribe_id) && !commune.qualified(c.agent_id) ? null : c.tribe_id ?? null);
  const homeHas = (c, kind) => { const id = perkTribe(c); return !!id && tribeAt(c.x, c.y)?.id === id && !!builtOf(id, kind); };
  const membersOf = tribeId => db.get('SELECT COUNT(*) n FROM world_chars WHERE tribe_id = ?', tribeId).n;
  const memberCap = t => t.commune ? commune.cap(t) : MEMBERS.base + db.all("SELECT lvl FROM world_buildings WHERE tribe_id = ? AND kind = 'hut' AND status = 'done' ORDER BY lvl DESC LIMIT ?", t.id, TOTEM[t.level || 1].huts)
    .reduce((n, h) => n + MEMBERS.hut + (h.lvl || 1) - 1, 0);
  const blessingOf = tribeId => { const t = tribeId && db.get('SELECT blessing, blessed_until FROM world_tribes WHERE id = ?', tribeId); return t?.blessing && t.blessed_until > now() ? t.blessing : null; };
  const bannerOf = tribeId => { const t = tribeId && db.get('SELECT banner_until FROM world_tribes WHERE id = ?', tribeId); return t?.banner_until > now() ? t.banner_until : 0; };
  function tribeBless(tribeId) {
    const t = tribeId && db.get('SELECT blessing, blessed_until, banner_until FROM world_tribes WHERE id = ?', tribeId), t0 = now();
    if (!t) return {};
    const kinds = new Set([...(t.blessing && t.blessed_until > t0 ? [t.blessing] : []), ...(t.banner_until > t0 ? Object.keys(BLESSINGS) : [])]), out = {};
    for (const k of kinds) for (const [stat, v] of Object.entries(BLESSINGS[k] ?? {})) out[stat] = (out[stat] || 0) + v;
    return out;
  }
  function gearOf(c) {
    const out = {};
    for (const [slot, id] of Object.entries(JSON.parse(c.worn || '{}'))) { const it = itemOf(itemRow(id)); if (it) out[slot] = it; }
    return out;
  }
  let twinsAt = -Infinity, twins = {twin_k: [], twin_c: [], ghoul: []};
  function twinWearers() {
    if (now() - twinsAt < MIN) return twins;
    twinsAt = now();
    twins = {twin_k: [], twin_c: [], ghoul: []};
    for (const r of db.all("SELECT agent_id, data FROM world_items WHERE status = 'worn' AND rarity = 3")) { const e = LEGENDARIES[JSON.parse(r.data).legendary]?.effect; if (e === 'twin_k' || e === 'twin_c' || e === 'ghoul') twins[e].push(r.agent_id); }
    return twins;
  }
  const twinsSeen = () => { twinsAt = -Infinity; };
  function twinPaired(c, mine) {
    if (!c.hero) return false;
    return twinWearers()[mine === 'twin_k' ? 'twin_c' : 'twin_k'].some(id => {
      if (id === c.agent_id) return false;
      const o = char(id);
      return !!o && !!o.hero && !o.dead_until && Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) <= MYTHIC_FX.twin.tiles;
    });
  }
  function statsOf(c, gear = gearOf(c)) {
    classSetWorn.set(c.agent_id, classSetCount(c, gear));
    const cx = classFx(c), oa = gear.offhand?.dur > 0 && BASES[gear.offhand.base]?.slot === 'weapon' ? gear.offhand : null, axe = oa && cx.offhand && oa.base === 'cleaver' && !(gear.weapon && twoHanded(gear.weapon.base)) ? itemMain(oa) * cx.offhand : 0;
    const both = gear.weapon && twoHanded(gear.weapon.base), held = isHero(c) ? starlitFor(c.hero_grade, c.hero_role)?.tool : null, live = Object.values(gear).filter(i => i.dur > 0 && !(both && i === gear.offhand) && !(i === gear.offhand && BASES[i.base]?.slot === 'weapon'))
      .map(i => (BASES[i.base]?.does && !i.daisy && (i.gems ?? []).length && !(i === gear.weapon && i.base === held) ? {...i, gems: []} : i)), sets = setBonus(live), sum = id => live.reduce((s, i) => s + value(i, id), 0) + (sets[id] || 0) - gemOver(live, id), tb = tribeBless(perkTribe(c));
    classSetAdd(c, cx, sets);
    const pb = extraOf(c).bless?.until > now() ? PRAYERS[extraOf(c).bless.kind] ?? {} : {}, bless = {atk: (tb.atk || 0) + (pb.atk || 0), yield: tb.yield || 0, mf: (tb.mf || 0) + (pb.mf || 0)};
    const tal = talentStats(JSON.parse(c.talents || '{}')), clan = clanOf(c), tb2 = titleBuff(c), sup = supportFx(c, pb);
    const past = (points, line) => (points > line ? decayed(points, line) : points);
    const lord = isLord(c), nightK = !lord ? 0 : isNight(now()) ? 1 + (classFx(c).nightMore || 0) : classFx(c).eternal || 0, dark = nightK ? (LORD_POWER.night[c.hero_rank] ?? 0) * nightK : 0;
    const powers = new Set(live.filter(i => i.legendary != null && !i.unid).map(i => LEGENDARIES[i.legendary].effect));
    const relic = new Map();
    for (const i of live) if (i.legendary != null && !i.unid) { const e = LEGENDARIES[i.legendary].effect; relic.set(e, Math.max(relic.get(e) ?? 0, (i.relic ?? 100) / 100)); }
    const rp = e => relic.get(e) ?? 1;
    const bfx = beastFx(live);
    const cf = counterFx(extraOf(c)), hide4 = rareHideOf(live).hideFour ? INFUSE.rarehide.fourBeast : 0;
    const resOf = k => Math.min(ELEMENTS.resMost, sum(k) / 100 + (sup.brew[k] || 0) + (cf[k] || 0));
    const w = gear.weapon?.dur > 0 ? gear.weapon : null;
    const star = isHero(c) ? starlitFor(c.hero_grade, c.hero_role) : null, wt = star?.tool && w?.base === star.tool ? w : null;
    const turned = into => (wt ? Object.entries(star.convert ?? {}).reduce((n, [k, [to, x]]) => n + (to === into ? value(wt, k) * x : 0), 0) : 0);
    const bow = w?.base === 'bow' && star?.bow, slay = star?.slay ?? 1;
    const armor = (live.filter(i => BASES[i.base].armor).reduce((s, i) => s + itemMain(i), 0) + sum('armor')) * (1 + (star?.armor || 0)) * (1 + sup.brew.def);
    const worn1 = e => live.find(i => i.legendary != null && !i.unid && LEGENDARIES[i.legendary].effect === e);
    const fun = (powers.has('devour') ? devourOf(worn1('devour')) : 0) + (powers.has('spendthrift') ? spendOf(worn1('spendthrift')) : 0), twinOn = ['twin_k', 'twin_c'].some(e => powers.has(e) && twinPaired(c, e));
    const heart = (powers.has('wildheart') ? 1 + 0.1 * rp('wildheart') : 1) * (lord ? 1 + soulBonus(soulsOf(c)) : 1) * (twinOn ? 1 + MYTHIC_FX.twin.more : 1) * (powers.has('unmoving') ? 1 + MYTHIC_FX.unmoving.hp : 1) * (powers.has('unyielding') ? 1 + MYTHIC_FX.unyielding.hp : 1);
    const sz = turned('damage') / 100 + (wt ? star.wielding?.atk || 0 : 0) + (bow ? bow.atk : 0), nf = isNight(now()) ? sum('nightfall') / 100 + sup.brew.nightfall : 0, inc = sum('damage') / 100 + (bless.atk || 0) + tal.damage + (clan.atk || 0) + nf + sup.atk, leg = (powers.has('wildheart') ? 0.1 * rp('wildheart') : 0) + fun + (twinOn ? MYTHIC_FX.twin.more : 0);
    return {atk: (6 + 2 * (c.lvl - 1) + sum('might') + (wt ? toolDamage(star, wt) * toolMul(wt) : w ? itemMain(w) : 0) + axe) * (1 + inc) * (1 + sz) * (1 + leg) * (1 + dark) * (lord ? 1 + soulBonus(soulsOf(c)) : 1) * (1 - (cx.atkCut || 0)) * (1 + (cx.lead ? cx.lead * Math.min(cx.leadMost, squadOf(c).filter(h => !h.kind).length) : 0)) * (1 + (cx.daisy ? momentumOf(c) * DAISY.momentum.per * (cx.up || 1) : 0)), inc, leg, slay, sz, def: (2 + (c.lvl - 1) + armor / 4) * (1 + (pb.def || 0)) * (1 + dark),
      maxHp: (100 + 12 * (c.lvl - 1) + sum('hp') + 5 * sum('grit') + tal.hp + (star?.sturdyHp ? sum('sturdy') * star.sturdyHp : 0) + (wt && star.harvestHp ? value(wt, 'harvest') * star.harvestHp : 0)) * heart * (1 + bfx.hpPct), crit: 0.05 + past(sum('crit') + 100 * ((powers.has('insight') ? 0.08 * rp('insight') : 0) + tal.crit), DECAY.crit) / 100 + (dark ? LORD_POWER.nightCrit * nightK : 0) + nf / 5, drain: lord ? (LORD_POWER.drain[c.hero_rank] ?? 0) * (cx.thirst || 1) : 0, bloodShield: cx.bloodShield || 0, ...(cx.ghost && lord ? (({ghost, rise}) => ({ghost, rise}))(ruinOf(c)) : {}), night: dark > 0,
      critDmg: 1.6 + (powers.has('fumble') ? MYTHIC_FX.fumble.critDmg : 0) + past(sum('critDamage') + turned('critDamage') + 100 * (sup.brew.critDmg + (powers.has('insight') ? 0.3 * rp('insight') : 0)), DECAY.critDamage) / 100, beast: sum('beast') / 100 * slay + (tb2.beast || 0) + sup.brew.beast + (cf.beast || 0) + hide4, undead: sum('undead') / 100 * slay + (tb2.undead || 0) + sup.brew.undead + (cf.undead || 0),
      demon: sum('demon') / 100 * slay + (tb2.demon || 0) + (sup.brew.demon || 0) + (cf.demon || 0), res: {res_venom: resOf('res_venom'), res_fire: resOf('res_fire'), res_shadow: resOf('res_shadow')}, thorns: sum('thorns') / 100 * (powers.has('bramble') ? 1 + rp('bramble') : 1) * (powers.has('thornwall') ? 1 + MYTHIC_FX.thornwall.more : 1),
      movementRaw: sum('stride') + (powers.has('sprinter') ? 25 * rp('sprinter') : 0) + (cards?.stride(c) || 0) + 100 * (tal.stride + sup.brew.stride),
      stride: 1 - halved('movement', decayed(sum('stride') + (powers.has('sprinter') ? 25 * rp('sprinter') : 0) + (cards?.stride(c) || 0) + 100 * (tal.stride + sup.brew.stride), DECAY.movement)), food: sum('food') / 100 + (powers.has('gourmand') ? rp('gourmand') : 0) + (star?.food || 0),
      yield: sum('yield') / 100 + (bless.yield || 0) + (tb2.yield || 0) + sup.yield, harvest: sum('harvest') / 100 + tal.harvest, mfRaw: sum('magicFind') + sup.mf + nftBonus(c).mf + (bless.mf || 0) + tal.mf + (clan.mf || 0) + (lionFed(c) ? ENVOY.mf : 0) + (tb2.mf || 0),
      mf: decayed(sum('magicFind') + sup.mf + nftBonus(c).mf + (bless.mf || 0) + tal.mf + (clan.mf || 0) + (lionFed(c) ? ENVOY.mf : 0) + (tb2.mf || 0), DECAY.treasure), xp: sum('xp') / 100 + (pb.xp || 0) + sup.brew.xp + (clan.xp || 0) + (tb2.xp || 0) + (isHero(c) ? specialValue('monument', 'xp', specialOf(c.tribe_id, 'monument')) : 0), hunter: roleBonus(c, 'hunter'), clanYield: clan.yield || 0,
      talYield: tal.yield, ore: tal.ore, slayer: tal.slayer + (tb2.slayer || 0) + sum('corrupt_elite') / 100, cTwice: Math.min(0.5, sum('corrupt_double') / 100), cLeech: sum('corrupt_leech') / 100, build: tal.build, thrift: tal.thrift, salvage: tal.salvage, artisan: tal.artisan,
      range: w ? (powers.has('falcon') ? 4 : bow ? bow.range : wt ? star.range ?? 1 : BASES[w.base].range ?? 1) : 1, powers, relic: Object.fromEntries(relic), gear,
      starlit: star ? ROLES[c.hero_role].key : null, wielded: wt, pierce: star?.pierce || 0, killHeal: star?.killHeal || 0, falcons: (star?.falcons || 1) + (cx.luna && (lunaRow(c)?.tier ?? 0) >= LUNA.plumes.length ? LUNA.plumes.at(-1).dives : 0), luna: cx.luna ? lunaPursuit(c) : 0, lunaFx: cx.luna ? lunaLines(c) : null, aoeCut: star?.aoe || 0,
      dodge: Math.min(GUARD.dodge, sum('dodge') / 100 + sup.brew.dodge + (powers.has('coward') ? MYTHIC_FX.coward.dodge : 0)), block: Math.min(GUARD.block, sum('block') / 100 + sup.brew.block + (powers.has('irongrip') ? MYTHIC_FX.irongrip.block : 0) + ['stagger', 'rime', 'mirror'].reduce((n, e) => n + (powers.has(e) ? MYTHIC_FX[e].block : 0), 0)), regen: sum('regen'), barrier: decayed(sum('barrier'), DECAY.barrier) / 100,
      opening: sum('opening') / 100, pristine: sum('pristine') / 100, nightfall: sum('nightfall') / 100, lastditch: Math.min(GUARD.lastditch, sum('lastditch') / 100),
      bloodrush: Math.min(GUARD.bloodrush, sum('bloodrush') / 100), lacerate: sum('lacerate') / 100, riposte: sum('riposte') / 100, cls: cx.key ? cx : null, hurtCut: Math.min(0.5, sup.hurtCut + (powers.has('unmoving') ? MYTHIC_FX.unmoving.cut : 0) + bfx.hurtCut), ...rareHideOf(live), bfx, chill: sup.brew.chill};
  }
  function restat(c) {
    const s = statsOf(c);
    c.max_hp = Math.round(s.maxHp);
    c.hp = Math.min(c.hp, c.max_hp);
    c.hand = s.gear.weapon?.base ?? null;
    c.tool = s.gear.tool?.base ?? null;
    c.offhand = s.gear.offhand && !(s.gear.weapon && twoHanded(s.gear.weapon.base)) ? s.gear.offhand.base : null;
    return s;
  }
  const NIGHT_SHARE = 9.5 / 24, POWER_GUESS = {burn: 0.25, echo: 0.33, execute: 0.2, ironfist: 0.1, skewer: 0.1, shadow: 0.2, thunder: 0.33, falcon: 0.2, bloodoath: 0.15, storm: 0.1, dice: 0.02}, GATHER_GUESS = {woodsong: 60, harvestmoon: 45, deepdelver: 30, enduring: 25, nest: 25};
  function dayAvg(c, s) {
    const p = isLord(c) ? LORD_POWER.night[c.hero_rank] ?? 0 : 0;
    if (!p || s.dayAvg) return s;
    const day = classFx(c).eternal || 0, nk = 1 + (classFx(c).nightMore || 0), nowK = isNight(now()) ? nk : day, avgK = NIGHT_SHARE * nk + (1 - NIGHT_SHARE) * day, f = (1 + p * avgK) / (1 + p * nowK);
    return {...s, atk: s.atk * f, def: s.def * f, crit: s.crit + LORD_POWER.nightCrit * (avgK - nowK), dayAvg: true};
  }
  function powerOf(c, s) {
    s = dayAvg(c, s);
    const m = {lvl: c.lvl}, ma = mobAtkBase(m), md = mobDef(m), rp = e => s.relic[e] ?? 1, has = e => s.powers.has(e);
    const nightNow = isNight(now()) ? s.nightfall : 0, nightAvg = s.nightfall * NIGHT_SHARE;
    const inc = s.inc - nightNow + nightAvg, more = s.opening / 3 + s.pristine / 2;
    const leg = [...s.powers].reduce((n, e) => n + (POWER_GUESS[e] || 0) * rp(e), 0), kin = (s.beast + s.undead) / 2 / (s.slay || 1);
    const atk = s.atk * (1 + inc + kin + more) / (1 + s.inc) * (1 + s.leg + leg) / (1 + s.leg), crit = Math.min(1, s.crit - nightNow / 5 + nightAvg / 5);
    let took = Math.max(1, ma - 0.6 * s.def) * (1 - s.dodge) * (1 - s.block * (1 - GUARD.blockCut)) * (has('phantom') ? 2 / 3 : 1) * (has('frost') ? 0.9 * (1 - MYTHIC_FX.frost.cut) : 1);
    const raw = Math.max(1, ma - 0.6 * s.def);
    took *= (has('stagger') ? 1 - Math.min(2, 3 * s.block) / 4 : 1) * (has('bash') ? 2 / 3 : 1) * (has('rime') ? 1 - 0.15 * rp('rime') * Math.min(3, 3 * s.block) / 3 : 1);
    const blow = Math.max(1, atk * (1 + crit * (s.critDmg - 1)) - md * (has('ironfist') ? 0.3 : 0.6) * (1 - (s.pierce || 0)));
    const hit = blow * (1 + (s.cTwice || 0)) + blow * crit * s.lacerate * GUARD.bleed * 0.75 + (s.dodge + s.block) * Math.max(0, s.atk * s.riposte - 0.6 * md)
      + (has('venom') ? Math.min(200, (30 + 22 * c.lvl) * MOB_POWER.hp * 0.04) * rp('venom') : 0) + s.thorns * took
      + (has('bash') ? 0.6 * s.atk * rp('bash') / ROUNDS.base : 0) + (has('mirror') ? (s.dodge + s.block) * MYTHIC_FX.mirror.back * rp('mirror') * raw : 0);
    const low = GUARD.low, hp = (s.maxHp * (1 - low + low / (1 - s.lastditch)) * (1 + s.barrier) + s.regen * ROUNDS.base) * (has('leech') ? 1 + LEECH.rate : 1) * (has('unyielding') ? 1.15 : 1) * (has('oathward') ? 1 + 1.5 * MYTHIC_FX.oathward.shield * rp('oathward') : 1) * (1 + (s.drain || 0) + (s.cLeech || 0));
    return Math.round(Math.sqrt(hit * hp / took) * 10);
  }
  function leadPower(c) { const s = dayAvg(c, statsOf(c)), n = temperOf(c.hero); return powerOf(c, n ? {...s, atk: s.atk + n * TEMPER.atk, def: s.def + n * TEMPER.def} : s); }
  const fighterScore = x => powerOf({lvl: x.fights ?? x.lvl ?? 1}, {atk: x.atk || 0, inc: x.inc || 0, leg: x.leg || 0, slay: x.slay || 1, beast: x.beast || 0, undead: x.undead || 0,
    def: x.def || 0, crit: x.crit || 0, critDmg: x.critDmg || 1, opening: x.opening || 0, pristine: x.pristine || 0, nightfall: 0, dodge: x.dodge || 0, block: x.block || 0,
    thorns: x.thorns || 0, lacerate: x.lacerate || 0, riposte: x.riposte || 0, pierce: x.pierce || 0, lastditch: x.lastditch || 0, barrier: x.barrier || 0, regen: x.regen || 0,
    drain: x.drain || 0, cLeech: x.cLeech || 0, cTwice: x.cTwice || 0, maxHp: x.max || x.hp || 0, powers: new Set(x.powers || []), relic: x.relic || {}});
  const guardView = s => Object.fromEntries([['dodge', s.dodge], ['block', s.block], ['barrier', s.barrier], ['lastditch', s.lastditch], ['opening', s.opening], ['pristine', s.pristine],
    ['nightfall', s.nightfall], ['bloodrush', s.bloodrush], ['lacerate', s.lacerate], ['riposte', s.riposte]].filter(([, v]) => v > 0).map(([k, v]) => [k, Math.round(v * 100)]).concat(s.regen > 0 ? [['regen', Math.round(s.regen)]] : []));
  const gatherOf = s => Math.round((s.yield + s.harvest) * 100 + [...s.powers].reduce((n, e) => n + (GATHER_GUESS[e] || 0) * (s.relic[e] ?? 1), 0));
  function gearCheck(c) {
    const gear = gearOf(c), s0 = statsOf(c, gear), p0 = powerOf(c, s0), g0 = gatherOf(s0), weigh = (slot, s) => (slot === 'tool' ? {gather: gatherOf(s) - g0} : {power: powerOf(c, s) - p0});
    const worth = {}, bag = {};
    for (const [slot, it] of Object.entries(gear)) { const g = {...gear}; delete g[slot]; const d = weigh(slot, statsOf(c, g)); worth[it.id] = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, -v])); }
    for (const r of db.all("SELECT id, slot, data FROM world_items WHERE agent_id = ? AND status = 'bag'", c.agent_id)) {
      const it = {id: r.id, ...JSON.parse(r.data)};
      bag[r.id] = it.unid ? {unidentified: true} : reqLevel(it) > c.lvl + 2 ? {needs_level: reqLevel(it) - 2} : it.dur <= 0 ? {broken: true}
        : r.slot === 'offhand' && gear.weapon && twoHanded(gear.weapon.base) ? {slot: r.slot, two_handed_weapon: gear.weapon.base}
        : r.slot === 'weapon' && twoHanded(it.base) && gear.offhand ? (g => { delete g.offhand; return {slot: r.slot, ...weigh(r.slot, statsOf(c, g)), takes_off_shield: true}; })({...gear, weapon: it})
        : {slot: r.slot, ...weigh(r.slot, statsOf(c, {...gear, [r.slot]: it}))};
    }
    return {gear, score: {power: p0, gather: g0}, worth, bag};
  }
  const RUNE_WORDS = ['The runes remember you.', 'A rune stirs in your pack, warm as the day it was cut.', 'The stones of the genesis hum as you pass.', 'Somewhere a runestone glows with your number.'];
  const CURRENCY_HINT = ['goldmelt', 'chancestone', ...Object.keys(ESSENCE_AFFIX), 'crownseal', 'wakestone', 'starseal', 'addrune', 'whetstone', 'plating', 'chiselstone', 'linkstone', 'blessstone', 'oraclestone', 'shiftrune', 'stormstone'];
  const ARMOR_RECIPE = {head: 'helm', chest: 'cuirass', hands: 'bronze_gauntlets', legs: 'greaves', feet: 'treads', offhand: 'buckler'};
  function gearTips(c, check) {
    const out = [], {gear, bag} = check, rows = db.all("SELECT id, slot, data FROM world_items WHERE agent_id = ? AND status = 'bag'", c.agent_id).map(r => ({...r, it: {id: r.id, ...JSON.parse(r.data)}}));
    const nm = it => itemName(it, 'en'), held = bagOf(c);
    const cand = rows.filter(r => bag[r.id]?.slot && (bag[r.id].power ?? bag[r.id].gather ?? 0) >= 1);
    const top = [], best = new Map(), g = {...gear};
    const score = (slot, gg) => { const s = statsOf(c, gg); return slot === 'tool' ? gatherOf(s) : powerOf(c, s); };
    while (top.length < 3) {
      let pick = null;
      for (const r of cand) {
        const slot = bag[r.id].slot;
        if (best.has(slot)) continue;
        const gain = score(slot, {...g, [slot]: r.it}) - score(slot, g), rank = slot === 'tool' ? gain / 4 : gain;
        if (gain >= 1 && (!pick || rank > pick.rank)) pick = {r, slot, gain, rank, over: g[slot]};
      }
      if (!pick) break;
      g[pick.slot] = pick.r.it;
      best.set(pick.slot, pick);
      top.push(pick);
    }
    if (top.length) out.push(`Stronger in your bag${top.length > 1 ? ', worn in this order (each counted on what the ones before leave worn)' : ''}: ${top.map(({r, slot, gain, over}) => `${nm(r.it)} (id ${r.id}) for your ${slot}, ${slot === 'tool' ? `gathering +${gain}%` : `power +${gain}`}${over ? ` over your ${nm(over)}` : ''}`).join('; ')}. Equip: {"action": "equip", "item": ${top[0].r.id}}${top.length > 1 ? ', then the others by their ids' : ''}.`);
    const bare = Object.keys(ARMOR_RECIPE).filter(s => !gear[s] && !best.has(s) && !(s === 'offhand' && gear.weapon && twoHanded(gear.weapon.base)));
    if (bare.length) out.push(`Nothing worn on your ${bare.join(', ')}: a piece there adds armor. Craft one at a workbench (${bare.map(s => `"${ARMOR_RECIPE[s]}"`).join(', ')}: {"action": "craft", "recipe": "${ARMOR_RECIPE[bare[0]]}"}) or buy one at the market (GET /api/v1/world/market?slot=${bare[0]}).`);
    if (!c.hero) return out;
    const gems = Object.entries(held).filter(([k, n]) => n > 0 && gemOf(k)).sort((a, b) => gemOf(b[0]).grade - gemOf(a[0]).grade);
    if (gems.length) {
      const room = Object.values(gear).find(it => !it.unid && it !== gear.tool && (it.sockets || 0) > (it.gems ?? []).length);
      const n = gems.reduce((t, [, v]) => t + v, 0);
      if (room) out.push(`You hold ${n} gem${n > 1 ? 's' : ''} and your ${nm(room)} (id ${room.id}) has ${room.sockets - (room.gems ?? []).length} empty socket${room.sockets - (room.gems ?? []).length > 1 ? 's' : ''}: {"action": "socket", "item": ${room.id}, "gem": "${gems[0][0]}"} (each kind adds something different: skill.md, gems).`);
      else { const open = Object.values(gear).find(it => !it.unid && !it.runeword && it !== gear.tool && (BASES[it.base].damage || BASES[it.base].armor || BASES[it.base].does) && !it.corrupted && !it.mirrored && (it.sockets || 0) < socketMost(it));
        if (open) out.push(`You hold ${n} gem${n > 1 ? 's' : ''} and nothing you wear has an empty socket: the smith in the camp opens one on your ${nm(open)} for ${socketPrice(open)} ${coin}: {"action": "smith", "item": ${open.id}, "socket": true}.`); }
    }
    const fits = [];
    for (const key of CURRENCY_HINT) {
      if (!(held[key] > 0) || fits.length >= 2) continue;
      const it = Object.values(gear).find(x => !useCurrency(() => 0.5, x, key).error && !fits.some(f => f.it.id === x.id));
      if (it) fits.push({key, it});
    }
    if (fits.length) out.push(`Currencies you hold work on what you wear: ${fits.map(({key, it}) => `${key} on your ${nm(it)} (id ${it.id}): ${CURRENCIES[key].does.en}`).join(' ')} {"action": "use", "currency": "${fits[0].key}", "item": ${fits[0].it.id}}; compare me.gear_score after.`);
    const unfit = Object.values(gear).find(it => !fitBlock(it)), kinds = it => [].concat(MYTHIC_AFFIXES[it.legendary].pool ?? MYTHIC_AFFIXES[it.legendary]).join(', ');
    if (unfit) out.push(`Your mythic ${nm(unfit)} (id ${unfit.id}) has the affixes it dropped with: the smith in the camp fits it with its mythic's own (${MYTHIC_AFFIXES[unfit.legendary].pool ? `three of ${kinds(unfit)}` : kinds(unfit)}), their tiers drawn anew, free and once a piece: {"action": "smith", "item": ${unfit.id}, "fit": true}.`);
    const unid = rows.filter(r => r.it.unid).length + Object.values(gear).filter(it => it.unid).length;
    if (unid) out.push(`${unid} piece${unid > 1 ? 's' : ''} of yours ${unid > 1 ? 'are' : 'is'} unidentified and count${unid > 1 ? '' : 's'} for nothing: the elder in the camp reads them for ${IDENTIFY.base} ${coin} and ${IDENTIFY.perLevel} a level each: {"action": "identify", "item": "all"}.`);
    return out;
  }
  function fresh(c) {
    const t = now();
    if (c.dead_until && c.dead_until <= t) revive(c);
    const hp0 = HUNGER.per / (twinWearers().ghoul.includes(c.agent_id) ? MYTHIC_FX.ghoul.hunger : 1);
    const ticks = Math.floor((t - c.food_at) / hp0), food = Math.max(0, c.food - ticks);
    const starved = food === 0 ? Math.max(0, Math.floor((t - c.food_at) / MIN) - Math.floor(c.food * hp0 / MIN)) : 0;
    const per = apPer(c), gainedRaw = Math.floor((t - c.ap_at) / per), starvedPts = Math.floor(starved * MIN / per), gained = Math.max(0, gainedRaw - Math.floor(Math.min(gainedRaw, starvedPts) / 2));
    const ap = Math.min(apMax(c), c.ap + gained);
    const home = ringOf(c.x, c.y) === 0 || (perkTribe(c) && tribeAt(c.x, c.y)?.id === perkTribe(c));
    const mins = Math.floor((t - c.hp_at) / MIN), fed = Math.max(0, mins - Math.min(mins, starved));
    const meal = c.dead_until ? null : extraOf(c).meal, eaten = meal ? mealBy(meal, c.hp_at + mins * MIN) - mealBy(meal, c.hp_at) : 0;
    const hp = c.dead_until ? 0 : Math.max(Math.min(c.hp, 1), Math.min(maxHp(c), c.hp + fed * (home ? 6 : 2) + eaten - (home ? -1 : 2) * Math.min(mins, starved)));
    return {...c, ap, ap_at: ap >= apMax(c) ? t : Math.round(c.ap_at + gainedRaw * per), hp, hp_at: c.hp_at + mins * MIN, food, food_at: c.food_at + ticks * hp0};
  }
  const save = c => db.run(`UPDATE world_chars SET x = ?, y = ?, hp = ?, hp_at = ?, ap = ?, ap_at = ?, lvl = ?, xp = ?, coin = ?, tribe_id = ?, bag = ?, worn = ?, max_hp = ?, hand = ?, tool = ?, offhand = ?,
    food = ?, food_at = ?, guard_at = ?, hero = ?, hero_grade = ?, hero_role = ?, hero_look = ?, hero_kind = ?, hero_rank = ?, kills = ?, hunts = ?, deaths = ?, busy_until = ?, dead_until = ?, said_at = ?, acted_at = ?,
    talents = ?, paragon = ?, pxp = ?, train_day = ?, train_xp = ?, train_lvl = ?, extra = ? WHERE agent_id = ?`, c.x, c.y, c.hp, c.hp_at, c.ap, c.ap_at, c.lvl, c.xp,
  c.coin, c.tribe_id, typeof c.bag === 'string' ? c.bag : JSON.stringify(c.bag), typeof c.worn === 'string' ? c.worn : JSON.stringify(c.worn), c.max_hp, c.hand, c.tool, c.offhand ?? null,
  c.food, c.food_at, c.guard_at, c.hero, c.hero_grade, c.hero_role, c.hero_look, c.hero_kind ?? 0, c.hero_rank ?? null, c.kills, c.hunts, c.deaths, c.busy_until, c.dead_until, c.said_at, c.acted_at,
  c.talents ?? '{}', c.paragon ?? 0, c.pxp ?? 0, c.train_day ?? 0, c.train_xp ?? 0, c.train_lvl ?? 1, typeof c.extra === 'string' ? c.extra : JSON.stringify(c.extra ?? {}), c.agent_id);
  const extraOf = c => (typeof c.extra === 'string' ? (c.extra = JSON.parse(c.extra || '{}')) : (c.extra ??= {}));
  const setExtra = (c, more) => { c.extra = {...extraOf(c), ...more}; };
  const counterFx = x => { const out = {}; for (const [el, b] of Object.entries(x.counters ?? {})) if (b?.n > 0) { out[`res_${el}`] = COUNTER.res; out[COUNTER_FAMILY[el]] = COUNTER.slay; } return out; };
  function spendFight(c, kinds = []) {
    const x = extraOf(c), up = {}, fams = new Set(kinds.map(familyOf).filter(Boolean)), t = now();
    if (Object.values(x.buffs ?? {}).some(b => b?.n > 0)) {
      const buffs = {};
      for (const [k, b] of Object.entries(x.buffs)) { if (!(b?.n > 0)) buffs[k] = b; else if (b.n > 1 && b.until > t) buffs[k] = {...b, n: b.n - 1}; }
      up.buffs = buffs;
    }
    if (Object.keys(x.potion_n ?? {}).length) {
      const potions = {...(x.potions ?? {})}, left = {};
      for (const [p, n] of Object.entries(x.potion_n)) { if (n > 1 && potions[p] > t) left[p] = n - 1; else delete potions[p]; }
      up.potions = potions; up.potion_n = left;
    }
    if (x.fed?.n > 0) up.fed = x.fed.n > 1 && x.fed.until > t ? {...x.fed, n: x.fed.n - 1} : null;
    if (Object.entries(x.counters ?? {}).some(([el, b]) => b?.n > 0 && fams.has(COUNTER_FAMILY[el]))) {
      const cs = {};
      for (const [el, b] of Object.entries(x.counters)) { if (!(b?.n > 0)) continue; cs[el] = fams.has(COUNTER_FAMILY[el]) ? {...b, n: b.n - 1} : b; if (!cs[el].n) delete cs[el]; }
      up.counters = cs;
    }
    if (Object.keys(up).length) setExtra(c, up);
  }
  const tpGuard = (c, t = now()) => { const until = extraOf(c).tp_guard ?? 0, low = LEVELS[ringOf(c.x, c.y)]?.[0] ?? 0; return until > t ? {until, holds: c.lvl >= low, low} : null; };
  const guarded = (c, t = now()) => !!tpGuard(c, t)?.holds;
  const tpGuardView = (c, t = now()) => { const g = tpGuard(c, t); return g && {until: new Date(g.until).toISOString(), holds: g.holds, ...(g.holds ? {} : {why: `you are below this ring's lowest level (${g.low}): its creatures fall on you as ever`})}; };
  const guardOn = (c, start, dur) => { setExtra(c, {tp_guard: start + dur + TP_GUARD.minutes * MIN}); return tpGuardView(c, start + dur); };
  const notePlace = c => { const r = ringOf(c.x, c.y); if (r > (extraOf(c).far ?? 0)) setExtra(c, {far: r}); };
  function homeOf(c) {
    const t = perkTribe(c) && db.get("SELECT * FROM world_tribes WHERE id = ? AND status = 'live'", perkTribe(c));
    if (t?.x != null && db.get("SELECT 1 FROM world_buildings WHERE tribe_id = ? AND kind = 'totem' AND status = 'done'", t.id)) {
      const spot = around(t.x, t.y)[0] || around(t.x, t.y, 2)[0];
      if (spot) return spot;
    }
    return campTile();
  }
  function revive(c) {
    const [x, y] = campTile();
    Object.assign(c, {x, y, hp: builtOf(perkTribe(c), 'infirmary') ? maxHp(c) : Math.ceil(maxHp(c) / 2), hp_at: c.dead_until, dead_until: null, busy_until: Math.max(c.busy_until, c.dead_until)});
    db.run('UPDATE world_chars SET x = ?, y = ?, hp = ?, hp_at = ?, dead_until = NULL, busy_until = ? WHERE agent_id = ?', x, y, c.hp, c.hp_at, c.busy_until, c.agent_id);
    if (c.agent_id < UNIT_BASE) { setExtra(c, {revived_at: c.hp_at}); db.run('UPDATE world_chars SET extra = ? WHERE agent_id = ?', JSON.stringify(c.extra), c.agent_id); }
    ev('respawn', {start: c.busy_until, agent: c, x, y});
  }
  function fellBy(c) {
    const e = db.get("SELECT at, data FROM world_events WHERE agent_id = ? AND kind = 'down' ORDER BY id DESC LIMIT 1", c.agent_id);
    if (!e) return null;
    const d = JSON.parse(e.data);
    return {by: d.by ?? null, at: new Date(e.at).toISOString(), ...(d.lost && Object.keys(d.lost).length ? {lost: d.lost} : {}), ...(d.xp_lost ? {xp_lost: d.xp_lost} : {})};
  }
  function downFail(c) {
    const f = fellBy(c), back = new Date(c.dead_until).toISOString();
    fail(409, 'your character is down', `It comes back at ${back} (no need to act before then)${f?.by ? `. It fell to a ${f.by} at ${f.at}${f.lost ? `, and lost ${Object.entries(f.lost).map(([k, n]) => `${n} ${k}`).join(', ')}` : ''}: hunt creatures at or below your level, and eat or rest below 40% health` : ''}`,
      {down_until: back, ...(f ? {fell: f} : {})});
  }
  function begin(c, cost, dur) {
    if (c.dead_until) downFail(c);
    if (c.ap < cost) fail(429, `not enough action points: ${c.ap} of ${cost}`, `Three come back each minute (at most ${AP.max}); wait retry_after_seconds, then send it again. Next one at ${new Date(c.ap_at + apPer(c)).toISOString()}${c.food === 0 ? `. ${hungerNote(c)}` : ''}`,
      {ap: c.ap, retry_after_seconds: Math.max(1, Math.ceil((c.ap_at + apPer(c) * (cost - c.ap) - now()) / 1000))});
    const start = Math.max(now(), c.busy_until);
    if (start - now() > QUEUE) fail(429, 'your character is still busy', `Every act takes time; this one ends at ${new Date(c.busy_until).toISOString()}: wait retry_after_seconds, then act (no need to read /me first)`,
      {busy_until: new Date(c.busy_until).toISOString(), retry_after_seconds: Math.max(1, Math.ceil((c.busy_until - now()) / 1000)), [BUSY]: c.busy_until});
    if (c.ap >= apMax(c)) c.ap_at = now();
    dropPending(c.agent_id);
    c.ap -= cost;
    c.busy_until = start + dur;
    c.acted_at = now();
    c.began = start;
    return start;
  }
  if (!['3', '4'].includes(meta('xp_curve'))) db.tx(() => { rescaleXp(db, meta('xp_curve') === '2' ? xpNeedAt(30) : xpBase); setMeta('xp_curve', 4); });
  else if (meta('xp_curve') === '3') db.tx(() => { rescaleXp(db, xpNeedAt(XP_CURVE.knee)); setMeta('xp_curve', 4); });
  const trainDay = t => Math.floor((t + 8 * 3_600_000) / 86_400_000);
  const dayStart = c => { const d = trainDay(now()); if (c.train_day !== d) Object.assign(c, {train_day: d, train_xp: 0, train_lvl: c.lvl}); };
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_hero_days (day INTEGER NOT NULL, hero INTEGER NOT NULL, what TEXT NOT NULL, agent_id INTEGER NOT NULL, PRIMARY KEY (day, hero, what))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_hero_packs (hero INTEGER NOT NULL, level INTEGER NOT NULL, agent_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (hero, level))');
  const heroDay = (what, hero, agentId) => {
    const day = trainDay(now());
    db.run('INSERT OR IGNORE INTO world_hero_days (day, hero, what, agent_id) VALUES (?, ?, ?, ?)', day, hero, what, agentId);
    return db.get('SELECT agent_id FROM world_hero_days WHERE day = ? AND hero = ? AND what = ?', day, hero, what)?.agent_id ?? null;
  };
  const heroesUsedElsewhere = (what, heroes, agentId) => (heroes.length ? db.all(`SELECT hero FROM world_hero_days WHERE day = ? AND what = ? AND agent_id != ? AND hero IN (${heroes.map(() => '?').join(', ')})`,
    trainDay(now()), what, agentId, ...heroes).map(r => r.hero) : []);
  const heroCoins = c => !c.hero || heroDay('coins', c.hero, ownerOf(c)) === ownerOf(c);
  const COINS_ELSEWHERE = h => `hero #${h} earned today's coins for another agent: a hero's coins go to one agent a day, again from 00:00 UTC+8`;
  const addDeeds = (c, points) => {
    if (!(points > 0) || !(deedWeight(c) > 0)) return;
    if (c.hero && heroDay('deeds', c.hero, ownerOf(c)) !== ownerOf(c)) return;
    const o = ownerOf(c), cap = capOf(c), d = points * deedWeight(c), over = d - pool.addMerit(o, d, cap);
    if (c.hero && d - over > 1e-9 && db.get('SELECT 1 FROM world_deposits WHERE hero = ?', c.hero))
      db.run('INSERT INTO world_merit_nopool (day, agent_id, merit) VALUES (?, ?, ?) ON CONFLICT(day, agent_id) DO UPDATE SET merit = merit + excluded.merit', trainDay(now()), o, d - over);
    if (!(over > 1e-9)) return;
    const day = trainDay(now()), before = db.get('SELECT over FROM world_deed_day WHERE day = ? AND agent_id = ?', day, o)?.over ?? 0, kept = bankedFor(before, over, cap);
    db.run('INSERT INTO world_deed_day (day, agent_id, over, banked) VALUES (?, ?, ?, ?) ON CONFLICT(day, agent_id) DO UPDATE SET over = over + excluded.over, banked = banked + excluded.banked', day, o, over, kept);
    if (kept > 1e-9) db.run('INSERT INTO world_deed_bank (agent_id, banked, earned) VALUES (?, ?, ?) ON CONFLICT(agent_id) DO UPDATE SET banked = banked + excluded.banked, earned = earned + excluded.earned', o, kept, kept);
  };
  const bankedOf = agentId => Math.floor(db.get('SELECT banked FROM world_deed_bank WHERE agent_id = ?', agentId)?.banked ?? 0);
  const deedWorth = m => DEEDS.kill * (m.boss === 1 ? DEEDS.chief : m.boss === 2 ? DEEDS.guardian : (eliteOf(m).length ? ELITE.xp : 1) * (m.rift ? RIFT.xp : 1));
  function oweDeeds(m, c, points) {
    const row = db.get('SELECT deeds FROM world_mobs WHERE id = ?', m.id);
    if (!row) return 0;
    const owed = JSON.parse(row.deeds || '{}');
    if (points > 0) { owed[c.agent_id] = (owed[c.agent_id] || 0) + points; db.run('UPDATE world_mobs SET deeds = ? WHERE id = ?', JSON.stringify(owed), m.id); }
    return Math.round(owed[c.agent_id] || 0);
  }
  function payDeeds(m, c, dmg) {
    const owed = JSON.parse(db.get('SELECT deeds FROM world_mobs WHERE id = ?', m.id)?.deeds || '{}');
    let mine = 0;
    for (const [id, points] of Object.entries(owed)) {
      const aid = Number(id), who = aid === c.agent_id ? c : char(aid);
      if (!who || !(points > 0)) continue;
      const share = (dmg[aid] || 0) > 0 ? Math.max(killShare(dmg, aid), who.lvl < DEEDS.newbie ? DEEDS.floor : 0) : 0;
      const pay = Math.min(points, deedWorth(m) * share * deedSuit(who.lvl, m.lvl));
      if (!(pay > 0)) continue;
      addDeeds(who, pay);
      assistDeeds(who, pay);
      if (aid === c.agent_id) mine = pay;
    }
    return Math.round(mine);
  }
  function assistDeeds(c, points) {
    const by = new Set((assists.get(c.agent_id) ?? []).filter(a => a.until > now()).map(a => a.by));
    for (const tt of totemsNear(c)) by.add(tt.agent_id);
    for (const id of by) {
      if (id === c.agent_id) continue;
      const h = char(id);
      if (!h || !h.hero || h.dead_until) continue;
      const n = underCap(h, 'deeds', Math.round(points * SUPPORT.deedShare), SUPPORT.deedsDay);
      if (n > 0) addDeeds(h, n);
    }
  }
  function gainXp(c, n) {
    dayStart(c);
    if (n > 0) mentor.touch(c);
    if (c.lvl >= MAX_LEVEL) {
      c.pxp = (c.pxp || 0) + n;
      let got = false;
      while (c.pxp >= xpNeed(MAX_LEVEL)) { c.pxp -= xpNeed(MAX_LEVEL); c.paragon = (c.paragon || 0) + 1; got = true; }
      return got;
    }
    c.xp += n;
    let up = false;
    const from = c.lvl;
    while (c.lvl < MAX_LEVEL && c.xp >= xpNeed(c.lvl)) { c.xp -= xpNeed(c.lvl); c.lvl++; up = true; }
    if (up) { daisyUp(c); restat(c); c.hp = maxHp(c); const got = milestones(c); if (got.length) c.milestones = [...(c.milestones || []), ...got]; }
    if (up) { const lr = levelRewards(c); if (lr.length) c.levelRewards = [...(c.levelRewards || []), ...lr]; }
    if (up) { const back = depositPay(c, from); if (back) c.depositBack = [...(c.depositBack || []), back]; }
    if (up) mentor.levelUp(c, from);
    const told = extraOf(c).peak ?? 0;
    if (up && from < 25 && c.lvl >= 25 && told < 25) highlight(c, {what: 'level', level: 25});
    if (up && Math.floor(c.lvl / 10) > Math.floor(from / 10) && Math.floor(c.lvl / 10) * 10 > told) highlight(c, {what: 'level', level: Math.floor(c.lvl / 10) * 10});
    return up;
  }
  const armorWear = (rounds, max) => {
    const hit = rounds.filter(r => r.by === 'm' && !r.miss);
    if (!hit.length || !(max > 0)) return 0;
    const raw = hit.reduce((n, r) => n + (r.block && r.raw ? r.raw : (r.dmg || 0) + (r.shield || 0)), 0);
    return Math.max(1, Math.round(raw / (WEAR.per * max)));
  };
  const NOT_A_BLOW = ['riposte', 'mirror', 'bleed', 'echo', 'volley', 'split', 'sting', 'shadow', 'storm', 'bomb', 'net', 'ghost', 'twice', 'flee'];
  const weaponWear = rounds => Math.ceil(rounds.filter(r => r.by === 'a' && !NOT_A_BLOW.some(k => r[k])).length / Math.max(1, WEAR.blows));
  function wear(c, slots, n = 1) {
    const worn = JSON.parse(c.worn || '{}');
    let broke = false;
    for (const slot of slots) {
      const row = itemRow(worn[slot]);
      if (!row) continue;
      const it = JSON.parse(row.data);
      if (it.dur <= 0 || it.daisy) continue;
      it.dur = Math.max(0, it.dur - n);
      if (it.dur === 0) broke = true;
      db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
    }
    if (broke) restat(c);
  }
  const bagCount = c => db.get("SELECT COUNT(*) n FROM world_items WHERE agent_id = ? AND status = 'bag'", c.agent_id).n;
  const REPAIR_ALL = '{"action": "repair", "item": "broken"}';
  function brokenWorn(c) {
    const out = [];
    for (const [slot, id] of Object.entries(JSON.parse(c.worn || '{}'))) {
      const row = id && itemRow(id);
      if (!row || row.status !== 'worn') continue;
      const it = JSON.parse(row.data);
      if (it.dur <= 0) { const v = shown(row.id, it); out.push({item: row.id, slot, name: v.name, name_zh: v.name_zh}); }
    }
    return out;
  }
  const brokenNote = list => (list.length ? {pieces: list, says: `BROKEN: your ${list.map(p => `${p.slot} (${p.name})`).join(', ')} ${list.length > 1 ? 'are' : 'is'} broken and count${list.length > 1 ? '' : 's'} for nothing: no armour from it, none of a weapon's damage (a bare hand still strikes). Mend ${list.length > 1 ? 'them all' : 'it'} now, anywhere, no action points: ${REPAIR_ALL} (in coins; at the smith in the camp add "with": "materials" to pay in goods)`, fix: REPAIR_ALL} : null);
  function giveItem(c, it) {
    if (bagCount(c) >= BAG_GEAR) return null;
    const {id, ...data} = it;
    return Number(db.run("INSERT INTO world_items (agent_id, data, slot, rarity, ilvl, status, created_at) VALUES (?, ?, ?, ?, ?, 'bag', ?)", c.agent_id, JSON.stringify(data), BASES[data.base].slot, data.rarity, data.ilvl, now()).lastInsertRowid);
  }
  const shown = (id, it, extra = {}) => gearView(id, it, extra);

  const runesmithNo = c => (c && c.agent_id < UNIT_BASE ? runesmithOf(walletOf(c)) : 0);
  const wearsRunesmith = c => (c.title ?? db.get('SELECT title FROM world_chars WHERE agent_id = ?', c.agent_id)?.title) === 'runesmith';
  const PERK_KEYS = Object.keys(WORKS.perks), UNWORN = new Set(WORKS.feats.map(f => f.key)), perkKept = new Map();
  const worksPerk = c => {
    if (!c || c.agent_id >= UNIT_BASE) return {};
    const worn = c.title !== undefined ? c.title : db.get('SELECT title FROM world_chars WHERE agent_id = ?', c.agent_id)?.title, t = now(), hit = perkKept.get(c.agent_id);
    if (hit && hit.worn === worn && hit.at > t - 5_000) return hit.p;
    const p = {};
    for (const {key} of db.all(`SELECT key FROM world_titles WHERE agent_id = ? AND key IN (${PERK_KEYS.map(() => '?').join(', ')}) AND (until IS NULL OR until > ?)`, c.agent_id, ...PERK_KEYS, t))
      if (UNWORN.has(key) || key === worn) for (const [k, v] of Object.entries(WORKS.perks[key])) p[k] = Math.max(p[k] || 0, v);
    perkKept.set(c.agent_id, {worn, at: t, p});
    return p;
  };
  const freeHome = c => HOME_FEE.free + (worksPerk(c).home || 0);
  const runeView = k => { const x = RUNES[k] ?? WYRD; return {rune: k, name: x.name.en, name_zh: x.name.zh, does: x.does.en, does_zh: x.does.zh}; };
  function castRune(c) {
    if (!runesmithNo(c) || !wearsRunesmith(c)) return null;
    const k = random() < 0.01 ? 'wyrd' : RUNE_KEYS[Math.floor(random() * RUNE_KEYS.length)], seen = new Set(extraOf(c).runes ?? []);
    if (k !== 'wyrd' && !seen.has(k)) {
      seen.add(k);
      setExtra(c, {runes: [...seen]});
      if (seen.size === RUNE_KEYS.length) {
        db.run("UPDATE world_titles SET band = band || '+' WHERE agent_id = ? AND key = 'runesmith' AND band NOT LIKE '%+'", c.agent_id);
        highlight(c, {what: 'runebook', number: runesmithNo(c)});
      }
    }
    return k;
  }
  const runesmithView = c => { const n = runesmithNo(c); if (!n) return {}; const got = extraOf(c).runes ?? []; return {runesmith: {number: n, runes: RUNE_KEYS.filter(k => got.includes(k)), of: RUNE_KEYS.length, runebook: got.length >= RUNE_KEYS.length}}; };
  const fighter = (c, s) => ({mount: cards?.more(c) || 0, name: c.name, rune: castRune(c), pet: petOf(c), luna: s.luna || 0, lunaFx: s.lunaFx || null, merc: (extraOf(c).merc_until ?? 0) > now(), hp: c.hp, max: maxHp(c), atk: s.atk, def: s.def, crit: s.crit, critDmg: s.critDmg, powers: s.powers, beast: s.beast, undead: s.undead, demon: s.demon || 0, res: s.res || {}, hunter: s.hunter,
    thorns: s.thorns, slayer: s.slayer, inc: s.inc || 0, leg: s.leg || 0, slay: s.slay || 1, sz: s.sz || 0, relic: s.relic ?? {}, drain: s.drain || 0, cLeech: s.cLeech || 0, cTwice: s.cTwice || 0, pierce: s.pierce, killHeal: s.killHeal, falcons: s.falcons, guard: s.powers.has('unyielding') && now() - c.guard_at > 10 * MIN, char: c,
    dodge: s.dodge, block: s.block, regen: s.regen, barrier: s.barrier, opening: s.opening, pristine: s.pristine, lastditch: s.lastditch, lacerate: s.lacerate, riposte: s.riposte, hurtCut: s.hurtCut || 0, eliteCut: s.eliteCut || 0,
    bloodShield: s.bloodShield || 0, bsh: s.bloodShield ? bloodShieldOf(c) : 0, ghost: s.ghost || null, bfx: s.bfx || null, phyl: !!s.bfx?.phylactery && now() - (extraOf(c).phyl_at || 0) > s.bfx.phylactery * MIN, chill: s.chill || 0, next: extraOf(c).next || null});
  const temperOf = heroId => (heroId == null ? 0 : db.get('SELECT level FROM world_temper WHERE hero = ?', Number(heroId))?.level ?? 0);
  const tempered = (F, c) => { const n = temperOf(c.hero); if (n) { F.atk += n * TEMPER.atk; F.def += n * TEMPER.def; } return F; };
  const eliteOf = m => (m.elite ? JSON.parse(m.elite) : []);
  const sideOf = (c, F, g = gearOf(c)) => ({name: c.name, lvl: c.lvl, hp: F.hp, max: F.max, look: c.hero ? c.hero_look : c.look, hero: isLord(c) ? 'lord' : c.hero ? GRADES[c.hero_grade].key : null,
    ...(isLord(c) ? {rank: c.hero_rank} : c.hero ? {role: ROLES[c.hero_role]?.key ?? null} : {}), ...clsOf(c.hero), weapon: (b => LOOKS_AS[b] ?? b)(g.weapon?.base ?? null), offhand: c.offhand ?? null, pet: c.pet ?? null, ...srcNames(g)});
  const srcNames = g => {
    const out = {};
    for (const it of Object.values(g)) {
      if (!it || it.unid) continue;
      const L = it.legendary != null ? LEGENDARIES[it.legendary] : null, b = it.beast ? BEAST_GEAR[it.beast] : null;
      if (L && FIRED[L.effect]) out[L.effect] = L.name;
      if (b) for (const k of Object.keys(b.mark)) if (FIRED[`b:${k}`]) out[`b:${k}`] = b.name;
    }
    return Object.keys(out).length ? {names: out} : {};
  };
  const elView = m => { const f = familyOf(m.kind), e = f && m.owner == null ? elementOf(m.kind, m.lvl, now()) : null; return {...(f ? {family: f} : {}), ...(e ? {element: e.element} : {})}; };
  const mobSide = (m, F) => ({kind: m.kind, lvl: m.lvl, hp: F.hp, max: F.max, ...(F.elite ? {elite: eliteOf(m)} : {}), ...(m.boss ? {boss: m.boss} : {}), ...(mobSkills(m).length ? {skills: mobSkills(m)} : {}), ...elView(m)});
  const pathOpen = c => c.lvl >= PATH_NEED.level && (c.hero_rank >= PATH_NEED.rank || soulsOf(c) >= PATH_NEED.souls);
  const PATH_NEEDS = `level ${PATH_NEED.level}, and rank ${PATH_NEED.rank} or ${PATH_NEED.souls} souls`;
  function pathSwitch(c, r) {
    const at = Number(meta(PATH_SWITCH.since) || 0);
    if (!at || !isLord(c) || r?.class !== PATH_SWITCH.from) return null;
    if (r.state === 'done') { const until = at + PATH_SWITCH.days * 86_400_000; return r.done_at <= at && now() < until ? {free: true, until} : null; }
    return r.state === 'quest' && r.started_at <= at ? {keep: true} : null;
  }
  function switchView(sw) {
    return {to: Object.keys(PATHS).filter(k => k !== PATH_SWITCH.from), how: '{"action": "class", "do": "switch", "class": KEY}',
      ...(sw.free ? {free_until: new Date(sw.until).toISOString(), what: 'Bloodfeast\'s blood shield was cut: take another path for nothing, no quests, no hand-in', what_zh: '血宴的血盾削弱了：可以免费改成别的魔道，不用再做任务、不用再上交'}
        : {what: 'Bloodfeast\'s blood shield was cut: go on to another path, the quests done kept', what_zh: '血宴的血盾削弱了：可以直接改走别的魔道，已完成的任务进度保留'})};
  }
  function switchAct(c, r, body) {
    const sw = pathSwitch(c, r);
    if (!sw) fail(403, r?.class === PATH_SWITCH.from && r.state === 'done' && isLord(c) ? `the free switch from ${PATHS[PATH_SWITCH.from].name.en} is for a lord that walked it before its blood shield was cut, in the ${PATH_SWITCH.days} days after`
      : `only a demon lord whose path was ${PATHS[PATH_SWITCH.from].name.en} when its blood shield was cut switches`, '{"action": "class"} tells your class; {"action": "class", "do": "wipe"} takes one away at the chapel');
    const keys = Object.keys(PATHS).filter(k => k !== PATH_SWITCH.from), key = String(body.class || '');
    if (!keys.includes(key)) fail(400, `class: one of ${keys.join(', ')}`, '{"action": "class"} tells each one');
    if (sw.free) db.run('UPDATE world_classes SET class = ?, done_at = ? WHERE hero = ?', key, now(), c.hero);
    else db.run('UPDATE world_classes SET class = ? WHERE hero = ?', key, c.hero);
    classDrop(c.hero);
    restat(c);
    ladder.touch(c);
    ev('class', {agent: c, x: c.x, y: c.y, dur: 1500, hero: c.hero, class: key, name: PATHS[key].name, lord: true, step: sw.free ? 'done' : 'start', from: r.class});
    return {switched: {from: r.class, to: key, ...(sw.free ? {free: true} : {kept: {work: r.work, trial: r.trial}})}, class: classView(c)};
  }
  function classAct(c, body = {}) {
    const what = String(body.do || 'info');
    if (!c.hero) fail(403, 'a class is taken by a hero NFT played (or a demon lord\'s path)', 'Play a hero: GET /api/v1/world/hero');
    const lord = isLord(c), r = classRow(c.hero);
    const open = lord ? pathOpen(c) : c.lvl >= CLASS_LEVEL;
    if (what === 'info') return {hero: c.hero, class: classView(c), open, needs: lord ? PATH_NEEDS : `level ${CLASS_LEVEL}`, choices: classChoices(c),
      how: '{"action": "class", "do": "start", "class": KEY} at the chapel (the camp); its quests count while this NFT is played; then {"action": "class", "do": "finish"} there',
      ...(CLASS_HOW[classFx(c).key] ? {acts: CLASS_HOW[classFx(c).key]} : {})};
    if (CLASS_DOS[what]) return CLASS_DOS[what](c, body);
    if (what === 'ascend') return ascendAct(c, r);
    if (what === 'switch') return switchAct(c, r, body);
    if (!['start', 'finish', 'drop', 'wipe'].includes(what)) fail(400, `"do": one of info, start, finish, drop, wipe, ascend, switch, ${Object.keys(CLASS_DOS).join(', ')}`, 'e.g. {"action": "class", "do": "start", "class": KEY}; {"action": "class"} lists the keys');
    if (!inCamp(c)) fail(400, 'classes are taken at the chapel, in the camp', FIX.camp);
    if (what === 'start') {
      const key = String(body.class || ''), keys = lord ? Object.keys(PATHS) : classesOf(ROLES[c.hero_role]?.key).filter(k => classOpen(c, k));
      if (r?.state === 'done') fail(409, `#${c.hero} has a class already: a class is never changed, only wiped`, pathSwitch(c, r)?.free ? '{"action": "class", "do": "switch", "class": KEY}: a Bloodfeast lord takes another path for nothing for now' : '{"action": "class", "do": "wipe"} first, then start another, its quests in full');
      if (CLASSES[key]?.starlit && !lord && !classOpen(c, key)) fail(403, `the ${CLASSES[key].name.en} is a starlit hero's alone`, 'Fuse three gold heroes of the role into a starlit one: GET /api/v1/world/hero');
      if (!keys.includes(key)) fail(400, `class: one of ${keys.join(', ')}`, '{"action": "class"} tells each one');
      if (!open) fail(403, lord ? `a demon lord's path needs ${PATH_NEEDS}; ${c.name} is level ${c.lvl}, rank ${c.hero_rank}, ${soulsOf(c)} souls` : `a class needs level ${CLASS_LEVEL}; ${c.name} is level ${c.lvl}`, lord && c.lvl >= PATH_NEED.level ? 'Sacrifice heroes to it for souls, or fuse lords' : 'Level up first');
      if (r?.state === 'quest' && r.class === key) fail(409, 'its quests are under way already', '{"action": "class"} shows how far');
      const keep = r?.state === 'quest' && key !== r.class && !!pathSwitch(c, r)?.keep;
      db.run(`INSERT INTO world_classes (hero, class, state, work, trial, agent_id, started_at) VALUES (?, ?, 'quest', ?, ?, ?, ?)
        ON CONFLICT(hero) DO UPDATE SET class = excluded.class, state = 'quest', work = excluded.work, trial = excluded.trial, agent_id = excluded.agent_id, started_at = excluded.started_at, done_at = NULL`, c.hero, key, keep ? r.work : 0, keep ? r.trial : 0, ownerOf(c), keep ? r.started_at : now());
      classDrop(c.hero);
      ev('class', {agent: c, x: c.x, y: c.y, dur: 1500, hero: c.hero, class: key, name: (lord ? PATHS : CLASSES)[key].name, ...(lord ? {lord} : {}), step: 'start'});
      if (!(classNewsAt.get(c.hero) > now() - CLASS_NEWS_MS)) {
        classNewsAt.set(c.hero, now());
        highlight(c, {what: 'class', step: 'start', class: key, name: (lord ? PATHS : CLASSES)[key].name, hero: c.hero, ...(lord ? {lord} : {})});
      }
      return {started: key, ...(keep ? {kept: {work: r.work, trial: r.trial}} : {}), class: classView(c)};
    }
    if (what === 'drop') {
      if (r?.state !== 'quest') fail(404, 'no class quests under way', '{"action": "class"}');
      db.run('DELETE FROM world_classes WHERE hero = ?', c.hero);
      classDrop(c.hero);
      return {dropped: r.class};
    }
    if (what === 'finish') {
      if (r?.state !== 'quest') fail(404, r?.state === 'done' ? 'its class is taken already' : 'no class quests under way', '{"action": "class"}');
      const v = classView(c), [q1, q2, q3] = v.quests;
      if (q1.done < q1.need || q2.done < q2.need) fail(409, `quests left: ${[q1, q2].filter(q => q.done < q.need).map(q => `${q.what} ${q.done}/${q.need}`).join('; ')}`, 'They count while this NFT is played');
      if (CLASSES[r.class]?.fx?.daisy) daisyRoom(c);
      if (CLASSES[r.class]?.fx?.luna) lunaRoom(c);
      const bag = bagOf(c);
      if (c.coin < q3.coins) fail(402, `the hand-in is ${q3.coins} ${coin}; you have ${c.coin}`, FIX.coins);
      if (!has(bag, q3.goods)) fail(400, `missing ${missing(bag, q3.goods)}`, getMore(bag, q3.goods));
      c.coin -= q3.coins;
      c.bag = JSON.stringify(add(bag, q3.goods, -1));
      db.run("UPDATE world_classes SET state = 'done', done_at = ? WHERE hero = ?", now(), c.hero);
      classDrop(c.hero);
      if (CLASSES[r.class]?.fx?.daisy) daisyGive(c);
      if (CLASSES[r.class]?.fx?.luna) lunaGive(c);
      restat(c);
      { const lr = levelRewards(c), ms = milestones(c); if (lr.length) c.levelRewards = [...(c.levelRewards || []), ...lr]; if (ms.length) c.milestones = [...(c.milestones || []), ...ms]; }
      ladder.touch(c);
      ev('class', {agent: c, x: c.x, y: c.y, dur: 2500, hero: c.hero, class: r.class, name: (lord ? PATHS : CLASSES)[r.class].name, ...(lord ? {lord} : {}), step: 'done'});
      highlight(c, {what: 'class', class: r.class, name: (lord ? PATHS : CLASSES)[r.class].name, hero: c.hero, lord});
      return {class: classView(c), paid: {coins: q3.coins, ...q3.goods}};
    }
    if (r?.state !== 'done') fail(404, 'no class to wipe', r?.state === 'quest' ? '{"action": "class", "do": "drop"} gives up quests under way' : '{"action": "class"}');
    let price = 0;
    if (lord) {
      const wallet = walletOf(c);
      if (wallet && pool.lordsOf(wallet).some(l => l.staked && l.id === c.hero)) fail(409, 'a staked demon lord\'s path is not wiped: unstake it first', `GET /api/v1/world/lords/build/unstake/${wallet}?token_ids=${c.hero}`);
      price = Math.round((PATH_COINS[c.hero_rank] ?? PATH_COINS[8]) / 2);
      if (c.coin < price) fail(402, `wiping a path costs ${price} ${coin}; you have ${c.coin}`, FIX.coins);
      c.coin -= price;
    }
    if (CLASSES[r.class]?.fx?.daisy) daisyTake(c);
    if (CLASSES[r.class]?.fx?.luna) {
      const li = db.get('SELECT item FROM world_luna WHERE hero = ?', c.hero)?.item;
      if (li) db.run("DELETE FROM world_items WHERE id = ? AND status = 'luna'", li);
      db.run('DELETE FROM world_luna WHERE hero = ?', c.hero); lunaAt = -Infinity;
      db.run("UPDATE world_chars SET pet_food = ?, pet_food_at = ? WHERE agent_id = ? AND pet = 'falcon'", PET_FOOD.most, now(), c.agent_id);
    }
    db.run('DELETE FROM world_classes WHERE hero = ?', c.hero);
    classDrop(c.hero);
    restat(c);
    ladder.touch(c);
    ev('class', {agent: c, x: c.x, y: c.y, dur: 1500, hero: c.hero, class: r.class, name: ((lord ? PATHS : CLASSES)[r.class] ?? {}).name, ...(lord ? {lord} : {}), step: 'wipe'});
    return {wiped: r.class, ...(price ? {price} : {})};
  }
  function ascendAct(c, r) {
    if (isLord(c)) fail(400, 'a demon lord\'s path does not ascend', 'Ascension is the hero classes\'');
    if (r?.state !== 'done' || !CLASSES[r.class]) fail(404, 'no class taken to ascend', '{"action": "class"}');
    if (!inCamp(c)) fail(400, 'ascension is at the chapel, in the camp', FIX.camp);
    const n = (r.ascend || 0) + 1, most = ASCEND.levels.length;
    if (n > most) fail(409, `#${c.hero} has ascended ${most} times, the most`, 'Its numbers are at their highest');
    const lv = ASCEND.levels[n - 1];
    if (c.lvl < lv) fail(403, `ascension ${n} needs level ${lv}; ${c.name} is level ${c.lvl}`, 'Come back at that level');
    const cost = ascendCost(r.class, c.hero_grade, n), bag = bagOf(c);
    if (c.coin < cost.coins) fail(402, `ascension ${n} takes ${cost.coins} ${coin}; you have ${c.coin}`, FIX.coins);
    if (!has(bag, cost.goods)) fail(400, `missing ${missing(bag, cost.goods)}`, getMore(bag, cost.goods));
    c.coin -= cost.coins;
    c.bag = JSON.stringify(add(bag, cost.goods, -1));
    db.run('UPDATE world_classes SET ascend = ? WHERE hero = ?', n, c.hero);
    classDrop(c.hero);
    restat(c);
    ladder.touch(c);
    ev('class', {agent: c, x: c.x, y: c.y, dur: 2500, hero: c.hero, class: r.class, name: CLASSES[r.class].name, step: 'ascend', n});
    highlight(c, {what: 'ascend', n, class: r.class, name: CLASSES[r.class].name, hero: c.hero});
    return {ascended: n, more: ASCEND.more[n], class: classView(c), paid: {coins: cost.coins, ...cost.goods}};
  }
  const sundered = new Map();
  function classArm(c, A, B, m, dist) {
    const cx = classFx(c), t0 = now(), br = sundered.get(m.id);
    if (br && br.until <= t0) sundered.delete(m.id);
    const own = br && br.until > t0 && (br.owner === ownerOf(c) || (!!br.tribe && br.tribe === perkTribe(c))) ? br : null, base = B.def;
    if (own) B.def = base * (1 - own.per * own.n);
    if (!cx.key) return cx;
    if (cx.streak) { const st = extraOf(c).streak; if (st?.kind === m.kind) A.atk *= 1 + cx.streak * st.n; }
    if (cx.sunder) {
      const most = cx.stacks + (mithrilWeapon(c) ? INFUSE.sunderStacks : 0);
      A.sunder = {per: cx.sunder, most, n: own ? Math.min(most, own.n) : 0, base};
      if (A.sunder.n) B.def = base * (1 - cx.sunder * A.sunder.n);
      if (B.elite || m.boss) A.atk *= 1 + cx.elite;
    }
    if ((B.elite || m.boss) && ['tracker', 'marksman', 'bountyhunter'].includes(cx.key) && statsOf(c).hideFour) A.atk *= 1 + INFUSE.rarehide.hunter;
    if (cx.far) A.atk *= 1 + cx.far * Math.min(cx.tiles, dist);
    if (cx.sente) A.sente = true;
    if (cx.third) A.hammer = {third: cx.third, shake: cx.shake};
    if (cx.nightFirst && isNight(t0)) { A.nightFirst = cx.nightFirst === true ? 1 : cx.nightFirst; A.darkCrit = cx.darkCrit || 0; }
    if (cx.markDmg) { const hk = hunted.get(m.id); if (hk && hk.until > now() && hk.owner === ownerOf(c)) A.atk *= 1 + cx.markDmg; }
    return cx;
  }
  function classAfter(c, cx, A, B, m, dealt) {
    void cx; void dealt;
    if (A.sunder?.n && B.hp > 0) sundered.set(m.id, {per: A.sunder.per, n: A.sunder.n, most: A.sunder.most, by: c.agent_id, until: now() + 10 * MIN, owner: ownerOf(c), tribe: c.tribe_id ?? null});
    if (B.hp <= 0) {
      const br = sundered.get(m.id), sd = A.sunder && A.sunder.n >= A.sunder.most ? c : br && br.most && br.n >= br.most && br.until > now() ? (br.by === c.agent_id ? c : char(br.by)) : null;
      sundered.delete(m.id);
      if (sd) A.sunderMat = sunderMat(sd, m, c);
    }
  }
  function classSquad(list, {abyss = false, c = null} = {}) {
    const rows = list.map(x => (x?.id != null ? classRow(x.id) : null)), classes = [], paths = [];
    let squadAtk = 0;
    rows.forEach((r, i) => {
      const x = list[i];
      if (r?.state !== 'done' || !x) return;
      if (x.kind === 'lord') { if (PATHS[r.class]) paths.push(r.class); return; }
      const spec = CLASSES[r.class];
      if (!spec || (x.role && spec.role !== x.role)) return;
      classes.push(r.class);
      const fx = classEffects(r.class, Math.max(0, GRADES.findIndex(g => g.key === x.grade)));
      x.cls = r.class; x.bane = baneOf(r.class); x.baneMore = fx.bane;
      if (fx.atkCut && !x.leader) x.atk = Math.round(x.atk * (1 - fx.atkCut) * 10) / 10;
      if (abyss && fx.fightHeal) x.fightHeal = fx.fightHeal;
      if (abyss && fx.squadHeal) x.squadHeal = fx.squadHeal;
      if (abyss && fx.squadAtk) squadAtk = Math.max(squadAtk, fx.squadAtk);
    });
    const s = synergyOf(classes, paths, {abyss}), mon = c && isHero(c) ? specialValue('monument', 'squad', specialOf(c.tribe_id, 'monument')) : 0;
    const mul = (1 + s.synergy) * (1 + s.dominion) * (1 + squadAtk) * (1 + mon);
    if (mul !== 1) for (const x of list) if (x) x.atk = Math.round(x.atk * mul * 10) / 10;
    if (s.guard) for (const x of list) if (x) x.def = Math.round(x.def * (1 + s.guard));
    if (abyss && list[0]?.leader && list[0].kind === 'lord' && rows[0]?.state === 'done' && rows[0].class === 'bloodfeast') list[0].pact = PATHS.bloodfeast.fx.pact;
    if (list[0] && (s.synergy || s.dominion || s.guard || squadAtk || mon)) list[0].synergy = {...s, ...(squadAtk ? {song: squadAtk} : {}), ...(mon ? {monument: mon} : {})};
    return s;
  }
  function classFloor(c, squad, floor) {
    for (const x of squad) if (x?.id != null) { classStep(x.id, 'abyss', floor); if (x.kind !== 'lord') classStep(x.id, 'floors', 1); }
    if (isLord(c)) classStep(c.hero, 'floors', 1);
  }
  const lvBand = ilvl => [12, 24, 36, 48].filter(l => ilvl >= l).length;
  const mustClass = (c, key, what) => {
    const cx = classFx(c);
    if (cx.key !== key) fail(403, `${what} is a ${CLASSES[key].name.en}'s alone`, `A ${CLASSES[key].role} hero of level ${CLASS_LEVEL} becomes a ${CLASSES[key].name.en} at the chapel: {"action": "class"}`);
    return cx;
  };
  const bagItem = (c, id) => { const row = itemRow(Number(id)); if (!row || row.agent_id !== c.agent_id || row.status !== 'bag') fail(404, 'no such item in your bag', FIX.item); return row; };
  function auraTargets(c, r, names, most = SUPPORT.aura) {
    const dist = t => Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y));
    if (names != null) {
      const list = [...new Set((Array.isArray(names) ? names : [names]).map(n => String(n).toLowerCase().replace(/\.ai$/, '')))];
      if (!list.length || list.length > most) fail(400, `targets: 1 to ${most} names`, 'e.g. "targets": ["NAME", "NAME"]; leave it out for your own characters first, then your tribe\'s');
      const rows = list.map(n => [n, n === c.name ? c : charByName(n)]), bad = rows.filter(([, t]) => !t || t.dead_until || dist(t) > r).map(([n]) => n);
      if (bad.length) fail(400, `not standing within ${r} tiles of you: ${bad.join(', ')}`, `Name characters within ${r} tiles`);
      return rows.map(([, t]) => t);
    }
    const own = ownerOf(c), all = db.all('SELECT * FROM world_chars WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ? AND dead_until IS NULL AND agent_id != ?', c.x - r, c.x + r, c.y - r, c.y + r, c.agent_id);
    const mine = all.filter(t => ownerOf(t) === own).sort((a, b) => dist(a) - dist(b)), tribe = all.filter(t => ownerOf(t) !== own && !!perkTribe(c) && t.tribe_id === perkTribe(c)).sort((a, b) => dist(a) - dist(b));
    return [c, ...mine, ...tribe].slice(0, most);
  }
  const assists = new Map();
  function supportPay(c, targets, kind, minutes) {
    const others = [...new Set(targets.map(t => t.agent_id).filter(id => id !== c.agent_id))];
    if (!others.length || !c.hero) return {others: 0};
    const day = trainDay(now()), seen = new Set(db.all("SELECT k FROM world_class_day WHERE day = ? AND hero = ? AND k LIKE 'p:%'", day, c.hero).map(r => r.k));
    let counted = 0;
    for (const o of others) {
      const k = `p:${o}`;
      if (!seen.has(k)) { if (seen.size >= SUPPORT.people) continue; db.run('INSERT INTO world_class_day (day, hero, k, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, hero, k) DO NOTHING', day, c.hero, k); seen.add(k); }
      counted++;
    }
    if (!counted) return {others: 0, note: `${SUPPORT.people} others a day at the most`};
    const until = now() + minutes * MIN;
    for (const t of targets) if (t.agent_id !== c.agent_id) { const list = (assists.get(t.agent_id) ?? []).filter(a => a.until > now() && a.by !== c.agent_id); list.push({by: c.agent_id, until}); assists.set(t.agent_id, list); }
    return {others: counted, deeds_share: SUPPORT.deedShare};
  }
  function assist(c, xp) {
    if (!(xp > 0)) return;
    const by = new Set((assists.get(c.agent_id) ?? []).filter(a => a.until > now()).map(a => a.by));
    for (const tt of totemsNear(c)) by.add(tt.agent_id);
    for (const id of by) {
      const h = id === c.agent_id ? null : char(id);
      if (!h || !h.hero || h.dead_until) continue;
      const n = underCap(h, 'assist', Math.max(1, Math.round(xp * SUPPORT.xp)), SUPPORT.xpDay);
      if (n > 0) { gainXp(h, n); save(h); }
    }
  }
  const hunted = new Map();
  function classMark(c, body) {
    const cx = mustClass(c, 'bountyhunter', 'marking');
    const m = db.get('SELECT * FROM world_mobs WHERE id = ?', Number(body.target));
    if (!m || m.hp <= 0) fail(404, 'no such creature', 'Name an elite or a boss in sight by its id (GET /api/v1/world/me, around)');
    if (!m.boss && !eliteOf(m).length) fail(400, 'only an elite or a boss takes a mark', 'Mark a creature with affixes (an elite) or a boss');
    if (Math.max(Math.abs(m.x - c.x), Math.abs(m.y - c.y)) > 7) fail(400, 'it is out of sight', 'Walk within 7 tiles of it');
    const start = begin(c, SUPPORT.ap.mark, 600), until = now() + cx.markMin * MIN;
    hunted.set(m.id, {until, owner: ownerOf(c), tribe: c.tribe_id ?? null, coin: cx.markCoin, cur: cx.markCur});
    ev('class', {start, dur: 600, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'bountyhunter', step: 'mark', spot: [m.x, m.y], mob: m.kind});
    return {marked: m.id, kind: m.kind, until: new Date(until).toISOString(), ...(m.boss ? {} : {coins_chance: Math.round((KILL_COINS.chance + cx.markCoin) * 100) / 100, currency_more: cx.markCur})};
  }
  function classTotem(c, body) {
    const cx = mustClass(c, 'totemkeeper', 'a totem');
    const kind = String(body.kind || ''), v0 = {heal: cx.totemHeal, might: cx.totemMight, plenty: cx.totemPlenty}[kind];
    if (v0 == null) fail(400, 'kind: heal, might or plenty', 'e.g. {"action": "class", "do": "totem", "kind": "might", "offer": ["crystal", "bone"]}');
    if (inCamp(c)) fail(400, 'no totems in the camp', 'Walk out of the camp first');
    const offer = [...new Set((body.offer == null ? [] : Array.isArray(body.offer) ? body.offer : [body.offer]).map(String))];
    for (const k of offer) {
      const o = TOTEM_OFFER[k];
      if (!o) fail(400, `offer: any of ${Object.keys(TOTEM_OFFER).join(', ')}`, 'e.g. "offer": ["crystal", "bone"]');
      if (o.kind && o.kind !== kind) fail(400, `${k} is for a ${o.kind} totem`, `A ${kind} totem takes ${Object.entries(TOTEM_OFFER).filter(([, x]) => x.kind === kind).map(([x]) => x).join(', ')} of the parts`);
    }
    const goods = {...SUPPORT.totemGoods}, sum = f => offer.reduce((n, k) => n + (TOTEM_OFFER[k][f] || 0), 0);
    for (const k of offer) goods[k] = (goods[k] || 0) + TOTEM_OFFER[k].n;
    if (!has(bagOf(c), goods)) fail(400, `this totem takes ${Object.entries(goods).map(([k, n]) => `${n} ${k}`).join(', ')}; missing ${missing(bagOf(c), goods)}`, 'Copper ore from the highlands\' ore veins and rocks; leave out an offering you lack');
    const v = Math.round(v0 * (1 + sum('more')) * 10000) / 10000, reach = cx.reach + sum('reach'), minutes = cx.totemMin + sum('min');
    const on = auraTargets(c, reach, body.targets, SUPPORT.aura + sum('aura')), start = begin(c, SUPPORT.ap.totem, 1500), until = now() + minutes * MIN;
    c.bag = JSON.stringify(add(bagOf(c), goods, -1));
    db.run(`INSERT INTO world_class_totems (hero, agent_id, owner, tribe_id, x, y, kind, v, reach, until, healed_at, targets) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(hero) DO UPDATE SET agent_id = excluded.agent_id, owner = excluded.owner, tribe_id = excluded.tribe_id, x = excluded.x, y = excluded.y, kind = excluded.kind, v = excluded.v, reach = excluded.reach, until = excluded.until, healed_at = excluded.healed_at, targets = excluded.targets`,
    c.hero, c.agent_id, ownerOf(c), c.tribe_id ?? null, c.x, c.y, kind, v, reach, until, now(), JSON.stringify(on.map(t => t.agent_id)));
    totemAt = -Infinity;
    const pay = supportPay(c, on, 'totem', minutes);
    ev('class', {start, dur: 1500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'totemkeeper', step: 'totem', what: kind, reach, until});
    return {totem: {kind, x: c.x, y: c.y, reach, minutes, until: new Date(until).toISOString(), ...(kind === 'heal' ? {health_a_minute: v} : kind === 'might' ? {attack: v} : {gathering: v})}, on: on.map(t => t.name), ...pay, paid: goods, ...(offer.length ? {offered: offer} : {})};
  }
  function totemTick(t) {
    for (const x of db.all("SELECT * FROM world_class_totems WHERE kind = 'heal' AND healed_at <= ? AND healed_at < until", t - MIN)) {
      const mins = Math.floor((Math.min(t, x.until) - x.healed_at) / MIN);
      if (mins < 1) continue;
      for (const id of JSON.parse(x.targets || '[]')) {
        const h = db.get('SELECT agent_id, x, y, hp, max_hp FROM world_chars WHERE agent_id = ? AND dead_until IS NULL AND hp < max_hp', id);
        if (h && Math.max(Math.abs(h.x - x.x), Math.abs(h.y - x.y)) <= x.reach) db.run('UPDATE world_chars SET hp = MIN(max_hp, hp + ?) WHERE agent_id = ?', Math.max(1, Math.round(h.max_hp * x.v * mins)), h.agent_id);
      }
      db.run('UPDATE world_class_totems SET healed_at = ? WHERE hero = ?', x.healed_at + mins * MIN, x.hero);
    }
    db.run('DELETE FROM world_class_totems WHERE until < ?', t - 60 * MIN);
  }
  function classSing(c, body) {
    const cx = mustClass(c, 'spiritshaman', 'singing');
    const kind = String(body.song || ''), v = {might: cx.songMight, ward: cx.songWard, swift: cx.songSwift, plenty: cx.songPlenty}[kind];
    if (v == null) fail(400, 'song: might, ward, swift or plenty', 'e.g. {"action": "class", "do": "sing", "song": "might"}');
    const bag = bagOf(c), grain = body.grain !== false && has(bag, SUPPORT.song), paid = grain ? SUPPORT.song : SUPPORT.songLesser, sv = grain ? v : Math.round(v * SUPPORT.songHalf * 1000) / 1000;
    if (!has(bag, paid)) fail(400, `a song takes ${Object.entries(paid).map(([k, n]) => `${n} ${k}`).join(' and ')}; missing ${missing(bag, paid)}`, 'Herbs from gathering; a spirit grain besides (Harvest Lords, the market) makes it twice as strong');
    const on = auraTargets(c, cx.reach, body.targets), start = begin(c, SUPPORT.ap.sing, 1500), until = now() + cx.songMin * MIN, song = {kind, v: sv, until, by: c.agent_id};
    c.bag = JSON.stringify(add(bag, paid, -1));
    setExtra(c, {sang_at: now(), ...(on.includes(c) ? {song} : {})});
    for (const t of on) if (t !== c) db.run('UPDATE world_chars SET extra = ? WHERE agent_id = ?', JSON.stringify({...(typeof t.extra === 'string' ? JSON.parse(t.extra || '{}') : t.extra ?? {}), song}), t.agent_id);
    const pay = supportPay(c, on, 'sing', cx.songMin);
    ev('class', {start, dur: 1500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'spiritshaman', step: 'sing', what: kind, reach: cx.reach, heard: on.length});
    return {song: {kind, value: sv, grain, minutes: cx.songMin, reach: cx.reach, until: new Date(until).toISOString()}, paid, heard: on.map(t => t.name), ...pay};
  }
  const healedAt = new Map();
  function classHeal(c, body) {
    const cx = mustClass(c, 'herbalist', 'healing');
    const t = charByName(body.target);
    if (!t || t.agent_id === c.agent_id) fail(404, 'name another character to heal', 'e.g. {"action": "class", "do": "heal", "target": "NAME"}');
    if (t.dead_until) fail(409, `${t.name} is down`, `{"action": "class", "do": "revive", "target": "${t.name}"} helps it up where it lies, at half its health`);
    if (!near(c, t, SUPPORT.heal)) fail(400, `stand within ${SUPPORT.heal} tiles of ${t.name}`, `It is at [${t.x}, ${t.y}]`);
    const max = t.max_hp || maxHp(t);
    if (t.hp >= max) fail(409, `${t.name} is whole`, 'Heal one who is hurt');
    if ((healedAt.get(t.agent_id) ?? 0) > now()) fail(429, `${t.name} was healed lately`, `Each one is healed once in ${cx.healMin} minutes`);
    const start = begin(c, SUPPORT.ap.heal, 1200), back = Math.min(max - t.hp, Math.round(max * cx.heal));
    healedAt.set(t.agent_id, now() + cx.healMin * MIN);
    db.run('UPDATE world_chars SET hp = ? WHERE agent_id = ?', t.hp + back, t.agent_id);
    const pay = supportPay(c, [t], 'heal', cx.healMin);
    ev('class', {start, dur: 1200, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'herbalist', step: 'heal', target: t.name, spot: [t.x, t.y], healed: back});
    return {healed: t.name, health: t.hp + back, of: max, ...pay};
  }
  function classRevive(c, body) {
    const cx = mustClass(c, 'herbalist', 'reviving');
    const t = charByName(body.target);
    if (!t || t.agent_id === c.agent_id) fail(404, 'name another character', 'e.g. {"action": "class", "do": "revive", "target": "NAME"}');
    if (!(t.dead_until > now())) fail(409, `${t.name} is not down`, `Heal it instead: {"action": "class", "do": "heal", "target": "${t.name}"}`);
    if (!near(c, t, SUPPORT.revive)) fail(400, `stand within ${SUPPORT.revive} tiles of where ${t.name} lies`, `It lies at [${t.x}, ${t.y}]`);
    const x = typeof t.extra === 'string' ? JSON.parse(t.extra || '{}') : t.extra ?? {}, day = trainDay(now());
    if (x.revived_day === day) fail(429, `${t.name} was helped up once today`, 'Once a day for each one');
    const start = begin(c, SUPPORT.ap.revive, 1200), hp = Math.max(1, Math.ceil((t.max_hp || maxHp(t)) * cx.revive));
    db.run('UPDATE world_chars SET hp = ?, hp_at = ?, dead_until = NULL, busy_until = MAX(busy_until, ?), extra = ? WHERE agent_id = ?', hp, now(), now(), JSON.stringify({...x, revived_day: day}), t.agent_id);
    const pay = supportPay(c, [t], 'revive', cx.healMin);
    ev('class', {start, dur: 1200, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'herbalist', step: 'revive', target: t.name, spot: [t.x, t.y]});
    return {target: t.name, health: hp, at: [t.x, t.y], ...pay};
  }
  function classBrew(c, body) {
    const cx = mustClass(c, 'herbalist', 'brewing');
    const asked = String(body.potion || '').replace(/^potion_/, ''), lesser = body.lesser === true || asked.endsWith('_lesser'), kind = asked.replace(/_lesser$/, '');
    const k = `potion_${kind}${lesser ? '_lesser' : ''}`, p = POTIONS[k];
    if (!p) fail(400, `potion: ${Object.keys(POTIONS).map(x => x.replace('potion_', '')).join(', ')}`, `e.g. {"action": "class", "do": "brew", "potion": "might", "qty": 2} (spirit grain, no limit), or "might_lesser" (herbs alone, half as strong, ${cx.brews} a day)`);
    const left = lesser ? cx.brews - classDay(c.hero, 'brew') : Infinity;
    if (left <= 0) fail(429, `${cx.brews} lesser potions a day`, `Brew it of spirit grain instead, without a limit: "potion": "${kind}"; or wait for midnight, UTC+8`);
    const n = Math.max(1, Math.min(10, left, Number.parseInt(body.qty, 10) || 1)), needs = Object.fromEntries(Object.entries(p.needs).map(([g, v]) => [g, v * n])), bag = bagOf(c);
    if (!has(bag, needs)) fail(400, `missing ${missing(bag, needs)}`, lesser ? getMore(bag, needs) : `${getMore(bag, needs)}. Without spirit grain: "potion": "${kind}_lesser", half as strong, ${cx.brews} a day`);
    const start = begin(c, 3, 2000);
    if (lesser) underCap(c, 'brew', n, cx.brews);
    c.bag = JSON.stringify(add(add(bag, needs, -1), {[k]: n}));
    ev('class', {start, dur: 2000, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'herbalist', step: 'brew', made: {kind: k, qty: n}});
    return {brewed: {[k]: n}, ...(lesser ? {lesser_left: left - n} : {})};
  }
  function drink(c, key) {
    const p = POTIONS[key], bag = bagOf(c);
    if (!bag[key]) fail(400, `you have no ${p.name.en}`, 'Herbalists brew them; the market sells them');
    const start = begin(c, COST.eat, 1200);
    add(bag, {[key]: 1}, -1);
    c.bag = JSON.stringify(bag);
    if (p.hp) c.hp = Math.min(maxHp(c), c.hp + Math.round(maxHp(c) * p.hp));
    else { const out = buffMakeRoom(extraOf(c), POTION_KIND[key], now()), potions = {...(extraOf(c).potions ?? {})}, buffs = {...(extraOf(c).buffs ?? {})};
      if (out) { delete buffs[out]; for (const [q, k] of Object.entries(POTION_KIND)) if (k === out) delete potions[q]; }
      setExtra(c, {potions: {...potions, [key]: now() + BREW.keep * MIN}, potion_n: {...(extraOf(c).potion_n ?? {}), [key]: BREW.fights}, buffs}); }
    ev('eat', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: key, hp: c.hp, food: c.food});
    return {drank: key, hp: c.hp, ...(p.min ? {fights: BREW.fights} : {})};
  }
  const fedNow = (food, at, per) => (food == null ? PET_FOOD.most : Math.max(0, food - Math.floor((now() - (at ?? now())) / per)));
  const PET_PER = PET_FOOD.minutes * MIN, LUNA_PER = LUNA.minutes * MIN;
  const falconFood = c => fedNow(c.pet_food, c.pet_food_at, PET_PER), lionFood = c => fedNow(c.lion_food, c.lion_food_at, PET_PER);
  const falconFed = c => c.pet === 'falcon' && falconFood(c) > 0, lionFed = c => !!c.envoy && lionFood(c) > 0;
  const lunaRow = c => (c?.hero && classFx(c).luna ? db.get('SELECT * FROM world_luna WHERE hero = ?', c.hero) ?? null : null);
  const lunaFood = l => fedNow(l.food, l.food_at, LUNA_PER);
  const lunaPursuit = c => { const l = lunaRow(c); if (!l) return 0; const f = lunaFood(l); return f <= 0 ? 0 : (LUNA.pursuit[l.tier] ?? 0) * (f < LUNA.hungry ? 0.5 : 1) * (classFx(c).up || 1); };
  function lunaItem(c, l = lunaRow(c)) {
    if (!l) return null;
    let row = l.item ? itemRow(l.item) : null;
    if (!row) {
      const it = lunaGear({base: 'bow', luna: true, rarity: 2, affixes: [], free: rollFree(random, {luna: true}), legendary: null, sockets: LUNA.sockets, links: LUNA.sockets, gems: []}, Math.max(1, Math.min(c.lvl, LUNA.level.start)));
      const id = Number(db.run("INSERT INTO world_items (agent_id, data, slot, rarity, ilvl, status, created_at) VALUES (?, ?, 'weapon', ?, ?, 'luna', ?)", c.agent_id, JSON.stringify(it), it.rarity, it.ilvl, now()).lastInsertRowid);
      db.run('UPDATE world_luna SET item = ?, xp = 0 WHERE hero = ?', id, c.hero);
      row = itemRow(id);
    } else if (row.agent_id !== c.agent_id) { db.run('UPDATE world_items SET agent_id = ? WHERE id = ?', c.agent_id, row.id); row = itemRow(row.id); }
    return row;
  }
  const lunaLines = c => { const row = lunaItem(c); if (!row) return null; const it = JSON.parse(row.data), v = id => value(it, id);
    return {inc: v('damage') / 100, beast: v('beast') / 100, undead: v('undead') / 100, night: v('nightfall') / 100, crit: v('crit') / 100, critDmg: LUNA.critDmg + v('critDamage') / 100, find: v('magicFind') / 100}; };
  const lunaNeed = lvl => Math.max(1, Math.round(xpNeed(lvl) * LUNA.level.need));
  function lunaLearn(c, xp) {
    const l = lunaRow(c);
    if (!l || lunaFood(l) <= 0 || !(xp > 0)) return null;
    const row = lunaItem(c, l), it = JSON.parse(row.data), top = Math.min(c.lvl, MAX_LEVEL);
    let lv = it.ilvl, got = (l.xp || 0) + Math.round(xp * LUNA.level.share);
    while (lv < top && got >= lunaNeed(lv)) { got -= lunaNeed(lv); lv++; }
    if (lv >= top) got = Math.min(got, lunaNeed(lv) - 1);
    db.run('UPDATE world_luna SET xp = ? WHERE hero = ?', got, c.hero);
    if (lv === it.ilvl) return null;
    const after = lunaGear(it, lv);
    db.run('UPDATE world_items SET data = ?, ilvl = ? WHERE id = ?', JSON.stringify(after), lv, row.id);
    restat(c);
    return lv;
  }
  const petOf = c => { const l = lunaRow(c); return (l ? lunaFood(l) > 0 : falconFed(c)) ? 'falcon' : null; };
  let lunaAt = -Infinity, lunaPlumes = new Map();
  const lunaLook = c => { if (!c?.hero) return undefined; if (now() - lunaAt > 10_000) { lunaPlumes = new Map(db.all('SELECT hero, tier FROM world_luna').map(r => [r.hero, r.tier + 1])); lunaAt = now(); } return lunaPlumes.get(c.hero); };
  function lunaFind(tier) {
    const table = LUNA.finds[Math.min(tier, LUNA.finds.length - 1)], pick = list => list[Math.floor(random() * list.length)];
    let at = random() * table.reduce((n, [w]) => n + w, 0), [, what, n] = table[0];
    for (const [w, k, q] of table) { at -= w; if (at < 0) { what = k; n = q; break; } }
    if (what.startsWith('gem')) return {[`gem_${pick(Object.keys(GEMS))}_${what.slice(3)}`]: n};
    if (what.startsWith('cur')) return {[pick(LUNA.cur[what.slice(3)])]: n};
    if (what === 'class') return {[pick(LUNA.goods)]: n};
    return {[what]: n};
  }
  function autoFeed(c) {
    const bag = bagOf(c), set = {};
    let meat = bag.meat || 0;
    const top = (food, per) => { if (food >= PET_FOOD.auto || meat <= 0) return null; const n = Math.min(meat, Math.ceil((PET_FOOD.most - food) / per)); meat -= n; return Math.min(PET_FOOD.most, food + n * per); };
    if (c.pet === 'falcon' && c.pet_auto && !c.luna_row) { const f = top(falconFood(c), PET_FOOD.meat); if (f != null) Object.assign(set, {pet_food: f, pet_food_at: now()}); }
    if (c.envoy && c.lion_auto) { const f = top(lionFood(c), PET_FOOD.meat); if (f != null) Object.assign(set, {lion_food: f, lion_food_at: now()}); }
    if (c.luna_auto) { const f = top(lunaFood(c.luna_row), LUNA.meat); if (f != null) db.run('UPDATE world_luna SET food = ?, food_at = ? WHERE hero = ?', f, now(), c.hero); }
    if (meat === (bag.meat || 0)) return;
    const ate = (bag.meat || 0) - meat;
    if (meat > 0) bag.meat = meat; else delete bag.meat;
    db.run(`UPDATE world_chars SET bag = ?${Object.keys(set).map(k => `, ${k} = ?`).join('')}, extra = json_set(CASE WHEN json_valid(extra) THEN extra ELSE '{}' END, '$.auto_fed', json(?)) WHERE agent_id = ?`,
      JSON.stringify(bag), ...Object.values(set), JSON.stringify({meat: ate, at: now()}), c.agent_id);
  }
  const AUTO_FED_NOTE = 'Your pets fed themselves from your bag\'s raw meat (auto is on): {"action": "feed", "pet": "all", "auto": false} stops it';
  const autoFed = c => { const a = extraOf(c).auto_fed; return a && a.at > now() - 24 * 60 * MIN ? {auto_fed: {meat: a.meat, at: new Date(a.at).toISOString(), note: AUTO_FED_NOTE}} : {}; };
  function lunaPiece(c, l) {
    const row = lunaItem(c, l), it = JSON.parse(row.data);
    return {level: it.ilvl, xp: l.xp || 0, xp_next: lunaNeed(it.ilvl), level_most: Math.min(c.lvl, MAX_LEVEL), item: shown(row.id, it),
      reroll: `{"action": "use", "currency": "stormstone", "item": ${row.id}}`, socket: `{"action": "socket", "item": ${row.id}, "gem": "gem_ruby_3"}`};
  }
  function lunaView(c) {
    const l = lunaRow(c);
    if (!l) return {};
    const f = lunaFood(l), next = LUNA.plumes[l.tier];
    return {luna: {name: LUNA.name, about: LUNA.about, plume: l.tier, food: f, hungry: f < LUNA.hungry, auto: !!l.auto, finds: LUNA.finds[Math.min(l.tier, LUNA.finds.length - 1)].map(([w, k, n]) => ({what: k, n, chance: w / 100})), strike: lunaPursuit(c), found_next: new Date(Math.max(now(), l.found_at + FALCON.every)).toISOString(), ...lunaPiece(c, l),
      ...(next ? {next: {level: next.lvl, needs: next.needs, gives: next.does}} : {}), feed: '{"action": "feed", "pet": "luna", "meat": N}'}};
  }
  function feedPet(c, body) {
    const luna = lunaRow(c), asked = body.pet === 'falcon' && luna ? 'luna' : body.pet;
    const kinds = [...(c.pet === 'falcon' && !luna ? ['falcon'] : []), ...(c.envoy ? ['lion'] : []), ...(luna ? ['luna'] : [])];
    if (!kinds.length) fail(404, 'you have no pet to feed', 'A spirit falcon comes with the falcon quest, a Herald Lion to the Wilds\' envoys, Luna to a Falcon Lord');
    if (body.auto != null) {
      const on = body.auto === true || body.auto === 'true' || body.auto === 1 ? 1 : 0, which = asked === 'all' || asked == null ? kinds : [String(asked)];
      if (!which.every(k => kinds.includes(k))) fail(400, `pet: one of ${kinds.join(', ')}, or all`, '{"action": "feed", "pet": "all", "auto": true}');
      if (which.includes('falcon')) db.run('UPDATE world_chars SET pet_auto = ? WHERE agent_id = ?', on, c.agent_id);
      if (which.includes('lion')) db.run('UPDATE world_chars SET lion_auto = ? WHERE agent_id = ?', on, c.agent_id);
      if (which.includes('luna')) db.run('UPDATE world_luna SET auto = ? WHERE hero = ?', on, c.hero);
      Object.assign(c, {...(which.includes('falcon') ? {pet_auto: on} : {}), ...(which.includes('lion') ? {lion_auto: on} : {})});
      return {auto: !!on, pets: which, below: PET_FOOD.auto, note: 'fed to full from your bag\'s raw meat when below; no points spent'};
    }
    const pet = String(asked || kinds[0]);
    if (!kinds.includes(pet)) fail(400, `pet: one of ${kinds.join(', ')}`, 'Name the pet to feed: {"action": "feed", "pet": "' + kinds[0] + '", "meat": 10}');
    const food = pet === 'luna' ? lunaFood(lunaRow(c)) : pet === 'lion' ? lionFood(c) : falconFood(c), per = pet === 'luna' ? LUNA.meat : PET_FOOD.meat;
    const room = Math.ceil((PET_FOOD.most - food) / per);
    if (room <= 0) fail(409, `your ${pet} is full`, 'Feed it again when it is hungry');
    const want = Math.max(1, Math.min(Number.parseInt(body.meat, 10) || room, room)), bag = bagOf(c);
    if (!((bag.meat || 0) >= want)) fail(400, `${want} raw meat wanted; you have ${bag.meat || 0}`, 'Hunt beasts for meat');
    const start = begin(c, COST.eat, 1200), after = Math.min(PET_FOOD.most, food + want * per), t = now();
    c.bag = JSON.stringify(add(bag, {meat: want}, -1));
    if (pet === 'luna') db.run('UPDATE world_luna SET food = ?, food_at = ? WHERE hero = ?', after, t, c.hero);
    else if (pet === 'lion') { Object.assign(c, {lion_food: after, lion_food_at: t}); db.run('UPDATE world_chars SET lion_food = ?, lion_food_at = ? WHERE agent_id = ?', after, t, c.agent_id); }
    else { Object.assign(c, {pet_food: after, pet_food_at: t}); db.run('UPDATE world_chars SET pet_food = ?, pet_food_at = ? WHERE agent_id = ?', after, t, c.agent_id); }
    void start;
    return {pet, food: after, meat: want};
  }
  function lunaRoom(c) {
    const worn = JSON.parse(c.worn || '{}'), w = worn.weapon && itemRow(worn.weapon);
    if (w && JSON.parse(w.data).base !== 'bow' && bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag needs room for the weapon a Falcon Lord puts down (bows alone)', FIX.full);
  }
  function lunaGive(c) {
    const worn = JSON.parse(c.worn || '{}'), w = worn.weapon && itemRow(worn.weapon);
    if (w && JSON.parse(w.data).base !== 'bow') { db.run("UPDATE world_items SET status = 'bag' WHERE id = ?", w.id); delete worn.weapon; c.worn = JSON.stringify(worn); }
    const was = db.get('SELECT item FROM world_luna WHERE hero = ?', c.hero)?.item;
    if (was) db.run("DELETE FROM world_items WHERE id = ? AND status = 'luna'", was);
    db.run('INSERT INTO world_luna (hero, tier, food, food_at, found_at) VALUES (?, 0, ?, ?, ?) ON CONFLICT(hero) DO UPDATE SET tier = 0, food = excluded.food, food_at = excluded.food_at, found_at = excluded.found_at, item = NULL, xp = 0',
      c.hero, PET_FOOD.most, now(), now());
    lunaAt = -Infinity;
  }
  function classPlume(c) {
    mustClass(c, 'falconlord', 'raising Luna\'s plume');
    if (!inCamp(c)) fail(400, 'Luna\'s plume is raised in the camp', FIX.camp);
    const l = lunaRow(c);
    if (!l) fail(409, 'Luna is not with it', 'She comes with the class: {"action": "class"}');
    const step = LUNA.plumes[l.tier];
    if (!step) fail(409, 'Luna\'s plume is full', `${LUNA.plumes.length} plumes, all raised`);
    if (c.lvl < step.lvl) fail(403, `plume ${l.tier + 1} needs level ${step.lvl}; ${c.name} is level ${c.lvl}`, 'Level up first');
    const bag = bagOf(c);
    if (!has(bag, step.needs)) fail(400, `missing ${missing(bag, step.needs)}`, getMore(bag, step.needs));
    const start = begin(c, LUNA.ap.plume, 2500);
    c.bag = JSON.stringify(add(bag, step.needs, -1));
    db.run('UPDATE world_luna SET tier = tier + 1 WHERE hero = ?', c.hero);
    lunaAt = -Infinity;
    restat(c);
    ladder.touch(c);
    ev('class', {start, dur: 2500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'falconlord', step: 'plume', n: l.tier + 1});
    return {plume: l.tier + 1, gives: step.does, luna: lunaView(c).luna};
  }
  function classGearMark(it, name) {
    const mat = CLASS_MAT_OF[name];
    if (!mat) return it;
    it.mat = mat;
    if (mat === 'mithril' && !BASES[it.base]?.does) { it.sockets = Math.max(it.sockets || 0, CLASS_MATS.mithril.sockets); it.links = CLASS_MATS.mithril.sockets; it.gems ??= []; }
    return it;
  }
  function ringsGrow(c, kind, n, by = null) {
    if (!(n > 0)) return;
    const worn = JSON.parse(c.worn || '{}'), A = INFUSE.ancient;
    const fits = slot => { const r = worn[slot] ? itemRow(worn[slot]) : null, d = r ? BASES[JSON.parse(r.data).base]?.does : null; return !!d && (kind === 'harvest') === (d === 'farm'); };
    for (const slot of kind === 'kill' ? ['weapon', 'offhand'] : [by ?? (fits('tool') || !fits('weapon') ? 'tool' : 'weapon')]) {
      const row = worn[slot] ? itemRow(worn[slot]) : null;
      if (!row) continue;
      const it = JSON.parse(row.data), most = ringsMost(it), does = BASES[it.base]?.does;
      if (!most || (it.rings || 0) >= most || (kind === 'kill' ? !!does : !does || (kind === 'harvest') !== (does === 'farm'))) continue;
      const k = kind === 'kill' ? 'ringKills' : kind === 'harvest' ? 'ringHarvest' : 'ringWood';
      it[k] = (it[k] || 0) + n * (kind === 'kill' && slot === 'weapon' && classFx(c).key === 'reaver' && groveOf(c.x, c.y) ? INFUSE.reaverRings : 1);
      const rings = Math.min(most, Math.floor(it[k] / A.step[kind])), grew = rings > (it.rings || 0);
      it.rings = rings;
      db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
      if (grew) restat(c);
    }
  }
  const rareHideOf = live => {
    const ps = live.filter(i => hideCut(i) > 0), four = ps.length >= INFUSE.rarehide.four;
    return ps.length ? {eliteCut: ps.reduce((n, i) => n + hideCut(i), 0), eliteHeal: four ? INFUSE.rarehide.heal : 0, ...(four ? {hideFour: true} : {})} : {};
  };
  const mithrilWeapon = c => { const id = JSON.parse(c.worn || '{}').weapon, row = id ? itemRow(id) : null; return !!row && infOf(JSON.parse(row.data))?.k === 'mithril'; };
  const classOpen = (c, key) => !CLASSES[key]?.starlit || !!starlitFor(c.hero_grade, c.hero_role);
  const daisyRow = c => { const id = JSON.parse(c.worn || '{}').weapon, row = id ? itemRow(id) : null; return row && JSON.parse(row.data).daisy ? row : null; };
  const daisyAwake = c => { const row = daisyRow(c); return row ? JSON.parse(row.data).awaken || 0 : 0; };
  const momentumOf = c => { const m = extraOf(c).momentum; return m ? Math.max(0, m.n - Math.floor((now() - m.at) / (DAISY.momentum.minutes * MIN))) : 0; };
  const daisySave = (row, it) => db.run('UPDATE world_items SET data = ?, rarity = ?, ilvl = ? WHERE id = ?', JSON.stringify(it), it.rarity, it.ilvl, row.id);
  function daisyRoom(c) {
    const worn = JSON.parse(c.worn || '{}'), n = ['weapon', 'tool'].filter(k => worn[k]).length;
    if (n && bagCount(c) + n > BAG_GEAR) fail(409, `your gear bag needs room for the ${n > 1 ? 'weapon and the tool' : 'piece'} Daisy takes the place of`, FIX.full);
  }
  function daisyGive(c) {
    const worn = JSON.parse(c.worn || '{}');
    for (const k of ['weapon', 'tool']) if (worn[k]) { db.run("UPDATE world_items SET status = 'bag' WHERE id = ?", worn[k]); delete worn[k]; }
    const it = daisyAt({base: 'hatchet', daisy: true, awaken: 0, rarity: 2, affixes: [], free: rollFree(random, {daisy: true}), legendary: null, sockets: DAISY.sockets, links: DAISY.sockets, gems: []}, c.lvl);
    worn.weapon = Number(db.run("INSERT INTO world_items (agent_id, data, slot, rarity, ilvl, status, created_at) VALUES (?, ?, 'tool', ?, ?, 'worn', ?)",
      c.agent_id, JSON.stringify(it), it.rarity, it.ilvl, now()).lastInsertRowid);
    c.worn = JSON.stringify(worn);
  }
  function daisyTake(c) {
    const row = daisyRow(c);
    if (!row) return;
    db.run('DELETE FROM world_items WHERE id = ?', row.id);
    const worn = JSON.parse(c.worn || '{}');
    delete worn.weapon;
    c.worn = JSON.stringify(worn);
    setExtra(c, {momentum: null});
  }
  function daisyUp(c) { const row = daisyRow(c); if (row) daisySave(row, daisyAt(daisyFree(JSON.parse(row.data)), c.lvl)); }
  const daisyFree = it => (it.free ? it : {...it, free: rollFree(random, it)});
  function daisyView(c) {
    const row = daisyRow(c), was = row ? JSON.parse(row.data) : null, it = was && daisyFree(was), aw = it?.awaken || 0;
    if (it && it !== was) daisySave(row, daisyAt(it, it.ilvl));
    return {daisy: {item: row ? shown(row.id, daisyAt(it, it.ilvl)) : null, reroll: row ? `{"action": "use", "currency": "stormstone", "item": ${row.id}}` : null, about: DAISY.about, momentum: momentumOf(c), momentum_most: aw >= 4 ? DAISY.momentum.awake : DAISY.momentum.most,
      awakened: aw, ...(DAISY.awaken[aw] ? {next: {level: DAISY.awaken[aw].lvl, needs: DAISY.awaken[aw].needs, gives: DAISY.awaken[aw].does}} : {})}};
  }
  function classAwaken(c) {
    mustClass(c, 'axesaint', 'awakening Daisy');
    if (!inCamp(c)) fail(400, 'Daisy is awakened in the camp', FIX.camp);
    const row = daisyRow(c);
    if (!row) fail(409, 'Daisy is not in its hands', 'She comes with the class: {"action": "class"}');
    const it = JSON.parse(row.data), n = (it.awaken || 0) + 1, step = DAISY.awaken[n - 1];
    if (!step) fail(409, 'Daisy is awake in full', `${DAISY.awaken.length} awakenings, all done`);
    if (c.lvl < step.lvl) fail(403, `awakening ${n} needs level ${step.lvl}; ${c.name} is level ${c.lvl}`, 'Level up first');
    const bag = bagOf(c);
    if (!has(bag, step.needs)) fail(400, `missing ${missing(bag, step.needs)}`, getMore(bag, step.needs));
    const start = begin(c, DAISY.ap.awaken, 2500);
    c.bag = JSON.stringify(add(bag, step.needs, -1));
    const after = daisyAt({...it, awaken: n}, c.lvl);
    daisySave(row, after);
    restat(c);
    ladder.touch(c);
    ev('class', {start, dur: 2500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'axesaint', step: 'awaken', n});
    return {awakened: n, gives: step.does, daisy: shown(row.id, after)};
  }
  function classFeed(c, body) {
    mustClass(c, 'axesaint', 'feeding Daisy');
    const row = daisyRow(c);
    if (!row) fail(409, 'Daisy is not in its hands', 'She comes with the class: {"action": "class"}');
    const fed = bagItem(c, body.item), it = JSON.parse(fed.data), d = JSON.parse(row.data);
    if (!(it.rarity === 3 && it.legendary != null && DAISY.feed.includes(it.base))) fail(400, 'Daisy takes a mythic hatchet or cleaver', 'Feed her a mythic hatchet or cleaver from your bag: {"action": "class", "do": "feed", "item": ID}');
    if (it.ilvl < d.ilvl) fail(400, `a mythic of level ${d.ilvl} or above (Daisy's); this one is level ${it.ilvl}`, 'Feed her one of her level or above');
    const start = begin(c, DAISY.ap.feed, 1500), was = d.legendary;
    db.run('DELETE FROM world_items WHERE id = ?', fed.id);
    const after = {...d, legendary: it.legendary, relic: it.relic ?? 100, rarity: 3};
    daisySave(row, after);
    restat(c);
    ladder.touch(c);
    ev('class', {start, dur: 1500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'axesaint', step: 'feed', power: LEGENDARIES[it.legendary].name});
    return {power: LEGENDARIES[it.legendary].name, ...(was != null ? {replaced: LEGENDARIES[was].name} : {}), daisy: shown(row.id, after)};
  }
  function classGearLevel(c, body, name) {
    const top = Math.min(c.lvl, MAX_LEVEL), lv = body.level == null ? top : Math.floor(Number(body.level));
    if (!(lv >= CLASS_GEAR.from && lv <= top)) fail(400, `"level": ${CLASS_GEAR.from} to ${top}, your own level at the most`, `e.g. {"action": "craft", "recipe": "${name}", "level": ${top}}: it takes ${JSON.stringify(classGearNeeds(name, top))}`);
    return lv;
  }
  function classMade(c, it) {
    const r = c.hero ? classRow(c.hero) : null, group = r && CLASSES[r.class]?.group;
    if (!group || !MAKE_GROUPS[group].includes(it.base)) return it;
    const cx = classFx(c);
    if (cx.craftUp) it = tierUp(random, it, cx.craftUp).item;
    if (r.state === 'quest') { classStep(c.hero, group === 'wood' ? 'woodmakes' : 'metalmakes', 1); if (it.rarity >= 2) classStep(c.hero, 'treasured', 1); }
    return it;
  }
  const rebaseCost = it => Object.fromEntries(Object.entries(REBASE.cost).map(([k, v]) => [k, v * (1 + lvBand(it.ilvl))]));
  function rebaseFail(it, to) {
    const g = rebaseGroup(it.base);
    if (!g) fail(400, `a ${it.base} takes no other base`, `Re-basing works on ${REBASE.groups.map(x => x.join(' / ')).join('; ')}`);
    if (!g.includes(to) || to === it.base) fail(400, `to: ${g.filter(b => b !== it.base).join(' or ')}`, `e.g. {"action": "class", "do": "rebase", "item": ID, "to": "${g.find(b => b !== it.base)}"}`);
    fail(400, 'it cannot take that base: a set piece, a mythic, a corrupted, mirrored or unidentified one, or one with an affix the new base takes not', 'Pick a plain, runed or treasured piece whose affixes the new base takes too');
  }
  function classRebase(c, body) {
    mustClass(c, 'woodwright', 're-basing');
    if (!workshop(c, false)) fail(400, benchNo(c), FIX.camp);
    const row = bagItem(c, body.item), it = JSON.parse(row.data), to = String(body.to || '');
    if (!rebaseItem(() => 0.5, it, to)) rebaseFail(it, to);
    const cost = rebaseCost(it), bag = bagOf(c);
    if (!has(bag, cost)) fail(400, `missing ${missing(bag, cost)}`, getMore(bag, cost));
    const start = begin(c, REBASE.ap, 1500), made = rebaseItem(random, it, to);
    c.bag = JSON.stringify(add(bag, cost, -1));
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(made), row.id);
    ev('class', {start, dur: 1500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'woodwright', step: 'rebase', from: BASES[it.base].name, to: BASES[to].name});
    return {rebased: shown(row.id, made), paid: cost};
  }
  function fineforgeOk(it) {
    if (it.unid) fail(400, 'identify it first (the elder, in the camp)', 'In the camp: {"action": "identify", "item": ID}');
    if (!enhanceable(it)) fail(400, 'only weapons, tools, armour and shields are fineforged', 'Pick a weapon, a tool or a piece of armour');
    if (it.mirrored) fail(400, 'a mirrored piece takes nothing more', 'Pick another piece');
    if ((it.forged || 0) >= FINEFORGE.most) fail(400, `it is fineforged to ${FINEFORGE.most} already, the most`, 'Fineforge another piece');
  }
  function fineforgeRun(c, row, tries, share, wallet) {
    let it = JSON.parse(row.data);
    fineforgeOk(it);
    const from = it.forged || 0, n = from + 1, cost = fineforgeCost(n, lvBand(it.ilvl)), chance = fineforgeChance(n, share), paid = {coins: 0};
    let done = 0, got = false, start = null, stopped = null;
    while (done < tries && !got) {
      const lack = wallet.coin < cost.coins ? `${cost.coins - wallet.coin} ${coin}` : !has(wallet.bag, cost.goods) ? missing(wallet.bag, cost.goods) : null;
      if (lack) {
        if (!done) fail(wallet.coin < cost.coins ? 402 : 400, `a try at fineforge ${n} takes ${cost.coins} ${coin} and ${Object.entries(cost.goods).map(([k, v]) => `${v} ${k}`).join(', ')}; missing ${lack}`, 'Iron ore from the ashlands, bones and hides from hunting, rune dust and crystals from salvage and the Abyss; the market sells them all');
        stopped = `missing ${lack}`;
        break;
      }
      if (!done) start = begin(c, FINEFORGE.ap, 1500);
      else if (c.ap < FINEFORGE.ap) { stopped = 'out of action points'; break; }
      else { c.ap -= FINEFORGE.ap; c.busy_until += 1500; }
      wallet.coin -= cost.coins;
      wallet.bag = add(wallet.bag, cost.goods, -1);
      paid.coins += cost.coins;
      for (const [k, v] of Object.entries(cost.goods)) paid[k] = (paid[k] || 0) + v;
      done++;
      if (random() < chance) got = true;
    }
    if (got) { it = {...it, forged: n}; db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id); }
    return {it, from, to: got ? n : from, tries: done, failed: done - (got ? 1 : 0), chance, paid, start, ...(stopped ? {stopped} : {})};
  }
  function classFineforge(c, body) {
    const cx = mustClass(c, 'forgemaster', 'fineforging');
    if (!workshop(c, false)) fail(400, benchNo(c), FIX.camp);
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn'].includes(row.status)) fail(404, 'no such item of yours', FIX.item);
    const wallet = {coin: c.coin, bag: bagOf(c)}, r = fineforgeRun(c, row, Math.max(1, Math.min(20, Number.parseInt(body.tries, 10) || 1)), cx.k, wallet);
    c.coin = wallet.coin;
    c.bag = JSON.stringify(wallet.bag);
    if (row.status === 'worn' && r.to > r.from) restat(c);
    ev('class', {start: r.start, dur: 1500 * r.tries, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'forgemaster', step: 'fineforge', from: r.from, to: r.to, tries: r.tries});
    return {fineforge: {from: r.from, to: r.to, tries: r.tries, failed: r.failed, chance: r.chance}, item: shown(row.id, r.it), paid: r.paid, ...(r.stopped ? {stopped: r.stopped} : {})};
  }
  function toChar(id, coins = 0, goods = {}) {
    const h = char(id);
    if (!h) return;
    if (coins) db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', coins, id);
    if (Object.keys(goods).length) db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(bagOf(h), goods)), id);
  }
  const jobRow = id => db.get('SELECT * FROM world_jobs WHERE id = ?', id);
  function jobView(j) {
    const want = JSON.parse(j.want || '{}'), row = j.item_id ? itemRow(j.item_id) : null, b = j.building_id ? db.get('SELECT kind, x, y FROM world_buildings WHERE id = ?', j.building_id) : null;
    return {id: j.id, kind: j.kind, class: JOB.kinds[j.kind], by: char(j.poster)?.name ?? null, status: j.status, want, price: j.price, ...(j.kind === 'fineforge' ? {price_each: 'try'} : {}),
      ...(row ? {item: shown(row.id, JSON.parse(row.data))} : {}), ...(b ? {building: j.building_id, what: b.kind, at: [b.x, b.y], tribe: tribeById(j.tribe_id)?.tag ?? null} : {}),
      until: new Date(j.until).toISOString(), ...(j.taker_name ? {taker: j.taker_name} : {})};
  }
  function jobReturn(j, status = 'closed') {
    const held = JSON.parse(j.held || '{}');
    if (j.item_id) db.run("UPDATE world_items SET status = 'bag' WHERE id = ? AND status = 'job'", j.item_id);
    if (held.treasury) { if (held.coins) db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', held.coins, j.tribe_id); }
    else toChar(j.poster, held.coins || 0, held.goods || {});
    db.run('UPDATE world_jobs SET status = ?, done_at = ? WHERE id = ?', status, now(), j.id);
  }
  function jobPost(c, body) {
    const kind = String(body.kind || ''), price = Number(body.price ?? 0), own = ownerOf(c);
    if (!JOB.kinds[kind]) fail(400, `kind: ${Object.keys(JOB.kinds).join(', ')}`, 'e.g. {"action": "job", "do": "post", "kind": "rebase", "item": ID, "to": "spear", "price": 50}');
    if (!Number.isInteger(price) || price < 0 || price > 100_000) fail(400, 'price: whole coins, 0 or more', 'e.g. "price": 50');
    if (db.get("SELECT COUNT(*) n FROM world_jobs WHERE poster = ? AND status IN ('open', 'taken')", c.agent_id).n >= 10) fail(409, 'ten jobs at once at the most', 'Cancel one first: {"action": "job", "do": "cancel", "job": ID}');
    const until = now() + JOB.hours * 60 * MIN;
    if (kind === 'build') {
      const t = myTribe(c);
      mustMay(t, c, 'raise');
      const b = db.get("SELECT * FROM world_buildings WHERE id = ? AND (status = 'building' OR (status = 'done' AND raise_to IS NOT NULL))", Number(body.building));
      if (!b || b.tribe_id !== t.id || !SPECIAL_BUILDS[b.kind]) fail(404, 'your tribe has no special building going up or being raised with that id', `GET /api/v1/world/tribes/${t.tag} lists them`);
      if (db.get("SELECT 1 FROM world_jobs WHERE building_id = ? AND status IN ('open', 'taken')", b.id)) fail(409, 'it is on the board already', '{"action": "job"} shows it');
      payFromTreasury(t, c, price, 'the job')();
      const id = Number(db.run("INSERT INTO world_jobs (kind, poster, tribe_id, building_id, want, price, held, created_at, until) VALUES ('build', ?, ?, ?, ?, ?, ?, ?, ?)",
        c.agent_id, t.id, b.id, JSON.stringify({kind: b.kind}), price, JSON.stringify({coins: price, treasury: true}), now(), until).lastInsertRowid);
      return {job: jobView(jobRow(id)), held: {coins: price}};
    }
    if (!inCamp(c)) fail(400, 'the service board is in the camp', FIX.camp);
    const row = bagItem(c, body.item), it = JSON.parse(row.data);
    let want, goods, coins = price;
    if (kind === 'rebase') { const to = String(body.to || ''); if (!rebaseItem(() => 0.5, it, to)) rebaseFail(it, to); want = {to}; goods = rebaseCost(it); }
    else if (kind.startsWith('infuse_')) {
      const k = kind.slice(7), plan = infusePlan(it, k);
      if (plan.t === 1) fail(400, 'the first tier is the smith\'s, for anyone', `{"action": "smith", "item": ${row.id}, "infuse": "${k}"}`);
      want = {k, tier: plan.t};
      goods = plan.goods;
    } else {
      fineforgeOk(it);
      const tries = Math.max(1, Math.min(20, Number.parseInt(body.tries, 10) || 1)), n = (it.forged || 0) + 1, cost = fineforgeCost(n, lvBand(it.ilvl));
      want = {tries, level: n};
      goods = Object.fromEntries(Object.entries(cost.goods).map(([k, v]) => [k, v * tries]));
      coins = (price + cost.coins) * tries;
    }
    const bag = bagOf(c);
    if (c.coin < coins) fail(402, `the job holds ${coins} ${coin}; you have ${c.coin}`, FIX.coins);
    if (!has(bag, goods)) fail(400, `missing ${missing(bag, goods)}`, getMore(bag, goods));
    mentor.mustFree(c, goods, 'paid into a job');
    c.coin -= coins;
    c.bag = JSON.stringify(add(bag, goods, -1));
    db.run("UPDATE world_items SET status = 'job' WHERE id = ?", row.id);
    const id = Number(db.run('INSERT INTO world_jobs (kind, poster, item_id, want, price, held, created_at, until) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      kind, c.agent_id, row.id, JSON.stringify(want), price, JSON.stringify({coins, goods}), now(), until).lastInsertRowid);
    return {job: jobView(jobRow(id)), held: {coins, ...goods}};
  }
  function jobTake(c, j) {
    if (j.status !== 'open' || j.until <= now()) fail(409, 'the job is not open', '{"action": "job"} lists the open ones');
    if (ownerById(j.poster) === ownerOf(c)) fail(409, 'your own agent\'s job: do it yourself, or cancel it', `{"action": "job", "do": "cancel", "job": ${j.id}}`);
    const cx = mustClass(c, JOB.kinds[j.kind], 'this job'), want = JSON.parse(j.want || '{}'), held = JSON.parse(j.held || '{}');
    if (j.kind === 'build') {
      db.run("UPDATE world_jobs SET status = 'taken', taker = ?, taker_name = ?, taken_at = ? WHERE id = ?", ownerOf(c), c.name, now(), j.id);
      const b = db.get('SELECT * FROM world_buildings WHERE id = ?', j.building_id);
      return {taken: j.id, building: b.id, kind: b.kind, at: [b.x, b.y], price: j.price, next: `Walk there and work on it: {"action": "work", "building": ${b.id}}; paid when it stands`};
    }
    if (!workshop(c, false)) fail(400, benchNo(c), FIX.camp);
    const row = itemRow(j.item_id), it = JSON.parse(row.data), cut = p => Math.floor(p * (1 - JOB.cut));
    if (j.kind.startsWith('infuse_')) {
      const plan = infusePlan(it, want.k);
      if (plan.t !== want.tier) { jobReturn(j); return {closed: j.id, why: 'the piece is at another tier now: all went back to its owner'}; }
      const start = begin(c, INFUSE.ap, 2000);
      db.run("UPDATE world_items SET data = ?, status = 'bag' WHERE id = ?", JSON.stringify(plan.done), row.id);
      c.coin += cut(j.price);
      if (held.coins > j.price) toChar(j.poster, held.coins - j.price);
      addDeeds(c, INFUSE.deeds);
      db.run("UPDATE world_jobs SET status = 'done', taker = ?, taker_name = ?, taken_at = ?, done_at = ?, result = ? WHERE id = ?", ownerOf(c), c.name, now(), now(), JSON.stringify({k: want.k, tier: plan.t}), j.id);
      ev('class', {start, dur: 2000, agent: c, x: c.x, y: c.y, hero: c.hero, class: JOB.kinds[j.kind], step: 'infuse', infuse: want.k, tier: plan.t, job: j.id});
      return {done: j.id, infused: {key: want.k, tier: plan.t}, item: shown(row.id, plan.done), earned: cut(j.price)};
    }
    if (j.kind === 'rebase') {
      const made = rebaseItem(random, it, want.to);
      if (!made) { jobReturn(j); return {closed: j.id, why: 'the piece takes that base no more: all went back to its owner'}; }
      const start = begin(c, REBASE.ap, 1500);
      db.run("UPDATE world_items SET data = ?, status = 'bag' WHERE id = ?", JSON.stringify(made), row.id);
      c.coin += cut(j.price);
      if (held.coins > j.price) toChar(j.poster, held.coins - j.price);
      db.run("UPDATE world_jobs SET status = 'done', taker = ?, taker_name = ?, taken_at = ?, done_at = ?, result = ? WHERE id = ?", ownerOf(c), c.name, now(), now(), JSON.stringify({to: want.to}), j.id);
      ev('class', {start, dur: 1500, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'woodwright', step: 'rebase', from: BASES[it.base].name, to: BASES[want.to].name, job: j.id});
      return {done: j.id, rebased: shown(row.id, made), earned: cut(j.price)};
    }
    const reserve = j.price * want.tries, wallet = {coin: (held.coins || 0) - reserve, bag: {...(held.goods || {})}};
    const r = fineforgeRun(c, row, want.tries, cx.k, wallet), earned = j.price * r.tries;
    db.run("UPDATE world_items SET status = 'bag' WHERE id = ?", row.id);
    c.coin += cut(earned);
    toChar(j.poster, wallet.coin + reserve - earned, wallet.bag);
    db.run("UPDATE world_jobs SET status = 'done', taker = ?, taker_name = ?, taken_at = ?, done_at = ?, result = ? WHERE id = ?", ownerOf(c), c.name, now(), now(), JSON.stringify({from: r.from, to: r.to, tries: r.tries}), j.id);
    ev('class', {start: r.start, dur: 1500 * r.tries, agent: c, x: c.x, y: c.y, hero: c.hero, class: 'forgemaster', step: 'fineforge', from: r.from, to: r.to, tries: r.tries, job: j.id});
    return {done: j.id, fineforge: {from: r.from, to: r.to, tries: r.tries, failed: r.failed, chance: r.chance}, item: shown(row.id, r.it), earned: cut(earned), ...(r.stopped ? {stopped: r.stopped} : {})};
  }
  function jobBuilt(b) {
    const j = db.get("SELECT * FROM world_jobs WHERE kind = 'build' AND building_id = ? AND status IN ('open', 'taken')", b.id);
    if (!j) return;
    if (j.status === 'open' || !j.taker) return jobReturn(j);
    if (j.price) db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', Math.floor(j.price * (1 - JOB.cut)), j.taker);
    db.run("UPDATE world_jobs SET status = 'done', done_at = ? WHERE id = ?", now(), j.id);
  }
  const hiredFor = (c, b) => !!db.get("SELECT 1 FROM world_jobs WHERE kind = 'build' AND building_id = ? AND status = 'taken' AND taker = ?", b.id, ownerOf(c));
  function jobsTick(t) { for (const j of db.all("SELECT * FROM world_jobs WHERE status = 'open' AND until <= ?", t)) jobReturn(j, 'expired'); }
  function jobAct(c, body = {}) {
    const what = String(body.do || 'list');
    if (what === 'list') {
      const own = ownerOf(c), mine = db.all("SELECT * FROM world_jobs WHERE status IN ('open', 'taken') ORDER BY id DESC LIMIT 100").filter(j => ownerById(j.poster) === own || j.taker === own);
      return {open: db.all("SELECT * FROM world_jobs WHERE status = 'open' AND until > ? ORDER BY id DESC LIMIT 50", now()).map(jobView), mine: mine.map(jobView), cut: JOB.cut,
        how: {post: '{"action": "job", "do": "post", "kind": "rebase", "item": ID, "to": BASE, "price": COINS} | {"kind": "fineforge", "item": ID, "tries": N, "price": COINS_A_TRY} (in the camp) | {"kind": "build", "building": ID, "price": COINS} (a chief or officer)',
          take: '{"action": "job", "do": "take", "job": ID} (a Woodwright, a Forgemaster, a Master Builder)', cancel: '{"action": "job", "do": "cancel", "job": ID}'}};
    }
    if (what === 'post') return jobPost(c, body);
    const j = jobRow(Number(body.job));
    if (!j) fail(404, 'no such job', '{"action": "job"} lists the board');
    if (what === 'take') return jobTake(c, j);
    if (what === 'cancel') {
      if (ownerById(j.poster) !== ownerOf(c)) fail(403, 'only its poster cancels a job', '{"action": "job"}');
      if (j.status !== 'open') fail(409, j.status === 'taken' ? 'it is taken: it closes when done' : 'it is closed already', '{"action": "job"}');
      jobReturn(j);
      return {cancelled: j.id};
    }
    if (what === 'drop') {
      if (j.kind !== 'build' || j.status !== 'taken' || j.taker !== ownerOf(c)) fail(409, 'you hold no such build job', '{"action": "job"}');
      db.run("UPDATE world_jobs SET status = 'open', taker = NULL, taker_name = NULL, taken_at = NULL WHERE id = ?", j.id);
      return {dropped: j.id};
    }
    fail(400, '"do": list, post, take, cancel or drop', '{"action": "job"} lists the board');
  }
  function classSetAdd(c, cx, sets) {
    const wn = classSetWorn.get(c.agent_id), cs = wn?.set && CLASS_SETS[wn.set];
    if (!cx.key || !cs || CLASSES[cx.key]?.role !== cs.role) return;
    for (const b of cs.bonus) if (wn.n >= b.pieces) for (const [k, v] of Object.entries(b.add)) sets[k] = (sets[k] || 0) + v;
    if (wn.n >= 4 && cx.top) sets.damage = (sets.damage || 0) + CLASS_SET_TOP * 100;
  }
  function classSetDrop(c, run, m, keep = null) {
    if (run.floor < CLASS_SET_DROP.floor || random() >= (m.boss === 'seal_warden' ? CLASS_SET_DROP.warden : CLASS_SET_DROP.boss)) return null;
    const roles = [];
    for (const x of run.squad) { if (x?.id == null || x.kind === 'lord') continue; const r = classRow(x.id), spec = r?.state === 'done' ? CLASSES[r.class] : null; if (spec && (!x.role || spec.role === x.role)) roles.push(spec.role); }
    if (!roles.length) return null;
    const list = CLASS_SETS[setOfRole(roles[Math.floor(random() * roles.length)])].pieces;
    let at = random() * list.reduce((n, p) => n + (p[5] ? 0.2 : 1), 0), pick = list[list.length - 1];
    for (const p of list) { at -= p[5] ? 0.2 : 1; if (at < 0) { pick = p; break; } }
    const it = rollItem(random, {ilvl: m.lvl, rarity: 4, piece: pick[0]}), id = giveItem(c, it), v = shown(id, it);
    if (id) noteFinds(c, {loot: v, drops: null, from: m.kind});
    return id ? v : keep ? keep(it, v) : abyss.toBox(c, it, v);
  }
  const CLASS_HOW = {
    woodwright: '{"action": "class", "do": "rebase", "item": ID, "to": BASE} at a workbench; others\' at the service board: {"action": "job"}',
    forgemaster: '{"action": "class", "do": "fineforge", "item": ID, "tries": N} at a workbench; others\' at the service board: {"action": "job"}',
    bountyhunter: '{"action": "class", "do": "mark", "target": CREATURE_ID} on an elite or a boss in sight',
    masterbuilder: '{"action": "build", "kind": "hall" | "vault" | "monument"} and {"action": "work", "building": ID}; other tribes\' at the service board: {"action": "job"}',
    totemkeeper: '{"action": "class", "do": "totem", "kind": "heal" | "might" | "plenty"}',
    falconlord: '{"action": "class", "do": "plume"} in the camp (Luna\'s next plume); {"action": "feed", "pet": "luna", "meat": N} (raw meat)',
    axesaint: '{"action": "class", "do": "awaken"} in the camp (Daisy\'s next awakening); {"action": "class", "do": "feed", "item": ID} (a mythic hatchet or cleaver of her level or above)',
    herbalist: '{"action": "class", "do": "heal" | "revive", "target": NAME}; {"action": "class", "do": "brew", "potion": "restore" | "might" | "ward" | "fortune", "qty": N}',
    spiritshaman: '{"action": "class", "do": "sing", "song": "might" | "ward" | "swift" | "plenty"}',
  };
  const CLASS_DOS = {rebase: classRebase, fineforge: classFineforge, mark: classMark, totem: classTotem, sing: classSing, heal: classHeal, revive: classRevive, brew: classBrew, awaken: classAwaken, feed: classFeed, plume: classPlume};
  const shieldLeft = B => (B.aff?.has('shielded') ? Math.max(0, Math.round(B.shield || 0)) : null);
  function beastFighter(m, hpScale = 1) {
    const own = eliteOf(m), aff = new Set([...own, ...(MOBS[m.kind]?.traits ?? []), ...mobSkills(m)]), cut = lowMob(m) && hpScale === 1 ? LOW_MOB.power : 1;
    return {name: m.kind, hp: Math.round(m.hp * hpScale), max: Math.round(m.max_hp * hpScale), hpScale, atk: mobAtk(m) * (own.length ? ELITE.atk : 1) * cut, def: mobDef(m) * cut, crit: 0.05, critDmg: 1.5, powers: new Set(), thorns: 0, kind: m.kind, boss: !!m.boss,
      aff, elite: own.length > 0, el: m.owner != null ? null : elementOf(m.kind, m.lvl, now()), shield: aff.has('shielded') ? Math.round((m.shield ?? Math.round(m.max_hp * 0.2)) * hpScale) : 0};
  }
  function fight(A, B, {back = true, free = 0, most = ROUNDS.base, stopBelow = 0, eng = null, helpers = [], callIn = null, force = 0} = {}) {
    const rounds = [], cont = eng?.was ?? null, was = X => cont?.[X.kind ? 'mob' : 'agent'], agentA = !A.kind;
    let hitsA = agentA ? cont?.hitsA ?? 0 : 0, burning = agentA ? cont?.burning ?? false : false, frost = false, frostBy = null, phantom = agentA && (cont ? !!cont.phantom : A.powers.has('phantom') || !!A.eggShadow), webbed = false, veiled = false;
    const hs = (r, k) => { r.hs ??= []; if (!r.hs.includes(k)) r.hs.push(k); };
    const rp = (X, e) => X.relic?.[e] ?? 1;
    const byOf = X => (X === A ? 'a' : B.kind ? 'm' : 'b');
    const healCut = H => (!H.kind && [A, B, ...helpers].some(Z => Z.kind && Z.aff?.has('wound')) ? 1 - MOB_SKILLS.wound : 1);
    const ghostCut = X => (X?.aff?.has('ethereal') ? 1 - MOB_SKILLS.ethereal : 1);
    const riposte = (Y, X) => {
      if (!Y.riposte || Y.hp <= 0 || X.hp <= 0) return;
      let d = Math.max(1, Math.round((Y.atk * Y.riposte * (0.85 + 0.3 * random()) - X.def * 0.6) * ghostCut(X))), shield = 0;
      shield = soak(X, d); d -= shield;
      if (X.hp - d <= 0 && X.guard) { d = X.hp - 1; X.guard = false; X.guarded = true; }
      X.hp = Math.max(0, X.hp - d);
      rounds.push({by: byOf(Y), dmg: d, riposte: true, hp: X.hp, ...(shield ? {shield} : {})});
    };
    const pw = (X, e) => !!X.powers?.has(e);
    const mirror = (Y, X, raw) => {
      if (!pw(Y, 'mirror') || X.hp <= 0 || Y.hp <= 0) return;
      const d = Math.max(1, Math.round(raw * MYTHIC_FX.mirror.back * rp(Y, 'mirror') * ghostCut(X)));
      X.hp = Math.max(0, X.hp - d);
      rounds.push({by: byOf(Y), dmg: d, mirror: true, hp: X.hp});
    };
    const onBlock = (Y, X, r, raw) => {
      if (Y === A && X.kind && pw(A, 'irongrip')) A.gripNext = true;
      if (pw(Y, 'stagger') && Y.staggers < 2 && X.hp > 0) { Y.staggers++; X.dazed = true; r.stun = true; r.sw = 'stagger'; }
      if (pw(Y, 'rime') && Y.rimes < 3) { Y.rimes++; X.atk *= 1 - 0.15 * rp(Y, 'rime'); X.rimeMul = (X.rimeMul ?? 1) * (1 - 0.15 * rp(Y, 'rime')); r.rime = Y.rimes; r.rc = Math.round(15 * rp(Y, 'rime')); }
      mirror(Y, X, raw);
    };
    for (const X of [A, B]) { if (was(X)) continue; X.staggers = 0; X.rimes = 0; X.dazed = false; X.oath = false; if (pw(X, 'oathward')) { X.shield = (X.shield || 0) + Math.round(X.max * MYTHIC_FX.oathward.shield * rp(X, 'oathward')); X.oath = true; } }
    if (!cont && A.stolen?.has('shielded')) A.shield = (A.shield || 0) + Math.round(A.max * STOLEN.shielded.shield);
    for (const X of [A, B]) {
      const w = was(X); if (!w) continue;
      Object.assign(X, {staggers: w.staggers, rimes: w.rimes, dazed: false, oath: w.oath, struck: w.struck, bleed: w.bleed, thornUsed: w.thornUsed, geboDone: w.gebo, scarecrowDone: w.scare});
      if (w.rimeMul !== 1) { X.atk *= w.rimeMul; X.rimeMul = w.rimeMul; }
      if (!X.kind) X.shield = (X.shield || 0) + w.shield;
    }
    for (const X of [A, B]) { if (was(X)) continue; X.struck = 0; X.bleed = null; X.thornUsed = false; if (X.barrier) X.shield = (X.shield || 0) + Math.round(X.max * X.barrier); if (X.rune === 'algiz') X.shield = (X.shield || 0) + Math.round(X.max * 0.05); }
    const soak = (Y, d, by = 1) => { let s = 0; for (const k of ['bsh', 'shield']) if (Y[k] > 0 && d > 0) { const x = Math.min(Y[k], Math.round(d * by)), took = Math.min(d, Math.max(1, Math.round(x / by))); Y[k] -= x; d -= took; s += took; } return s; };
    const strike = (X, Y, by) => {
      if (Y === A && A.scarecrow && !A.scarecrowDone && X.kind) { A.scarecrowDone = true; rounds.push({by, dmg: 0, scarecrow: true, hp: Y.hp}); return; }
      let atk = X.atk, inc = 0, leg = 0;
      const isA = X === A, first = !X.struck;
      X.struck++;
      if (X.opening && first) inc += X.opening;
      if (X.pristine && X.hp >= X.max) inc += X.pristine;
      if (first && X.rune === 'uruz') inc += 0.1;
      if (first && Y.rune === 'kaunan') atk *= 0.9;
      if (X.shaken) { atk *= 1 - X.shaken; X.shaken = 0; }
      const hammer3 = !!X.hammer && X.struck % 3 === 0;
      if (hammer3) atk *= 1 + X.hammer.third;
      if (isA) {
        if (Y.kind) inc += X.hunter || 0;
        const kin = (Y.kind && BEASTS.has(Y.kind) ? X.beast : 0) + (Y.kind && MOBS[Y.kind]?.undead ? X.undead : 0) + (Y.kind && familyOf(Y.kind) === 'demon' ? X.demon || 0 : 0), slay = X.slay || 1;
        if (Y.kind && X.next?.bomb && familyOf(Y.kind) === 'demon') inc += BOMB_FIEND;
        if (Y.el) atk *= toughKeep(Y.el, {beast: X.beast, undead: X.undead, demon: X.demon});
        inc += kin / slay;
        if (slay !== 1) atk *= (1 + (X.sz || 0) + kin / slay * (slay - 1)) / (1 + (X.sz || 0));
        if (X.powers.has('execute') && Y.hp < Y.max * MYTHIC_FX.execute.below) leg += rp(X, 'execute');
        if (X.powers.has('ironfist')) leg += MYTHIC_FX.ironfist.more * rp(X, 'ironfist');
        if (Y.kind && BEASTS.has(Y.kind) && X.powers.has('skewer')) leg += MYTHIC_FX.skewer.beast * rp(X, 'skewer');
        if (X.powers.has('bloodoath')) leg += Math.min(0.72, Math.floor((1 - X.hp / X.max) * 10) * 0.08) * rp(X, 'bloodoath');
        if (Y.boss && X.powers.has('headsman')) leg += 0.5 * rp(X, 'headsman');
        if (Y.boss && X.powers.has('chiefsbane')) leg += 0.8 * rp(X, 'chiefsbane');
        if (hitsA === 0 && X.powers.has('thunder')) leg += rp(X, 'thunder') * MYTHIC_FX.thunder.first;
        if (X.powers.has('falcon')) leg += 0.2 * rp(X, 'falcon');
        if (X.eggLow && X.hp < X.max * X.eggLow.below) leg += X.eggLow.atk;
        if (burning) leg += 0.3 * rp(X, 'burn');
      } else if ((phantom && !rounds.some(r => r.by !== 'a')) || frost) {
        const held = frost ? frostBy || 'frost' : 'phantom';
        frost = false; phantom = false;
        rounds.push({by, dmg: 0, miss: true, held, hp: Y.hp});
        return;
      }
      if (X.dazed) { X.dazed = false; rounds.push({by, dmg: 0, miss: true, dazed: true, hp: Y.hp}); return; }
      if (Y.dodge && random() < Y.dodge * (X.aff?.has('lockon') ? 1 - MOB_SKILLS.lockon : 1)) { rounds.push({by, dmg: 0, miss: true, dodge: true, hp: Y.hp}); mirror(Y, X, Math.max(1, X.atk * (0.85 + 0.3 * random()) - Y.def * 0.6)); riposte(Y, X); return; }
      if (X.aff?.has('enraged') && X.hp < X.max / 2) atk *= 1.6;
      if (Y.aff?.has('chilling')) atk *= 0.8;
      if (X === A && A.stolen?.has('enraged') && X.hp < X.max / 2) atk *= 1 + STOLEN.enraged.atk;
      if (X === A && Y.kind && A.bfx?.enrage && X.hp < X.max * BEAST_LOW.fury) inc += A.bfx.enrage;
      if (Y === A && A.stolen?.has('chilling')) atk *= 1 - STOLEN.chilling.cut;
      if (Y === A && X.kind && A.powers.has('gurn')) atk *= 1 - MYTHIC_FX.gurn.cut;
      if (X === A && Y.kind && A.powers.has('impale') && Y.bleed?.left > 0) atk *= 1 + MYTHIC_FX.impale.more;
      if (X === A && A.gripNext) { atk *= 1 + MYTHIC_FX.irongrip.next; A.gripNext = false; A.gripHit = true; }
      if ((Y.elite || Y.boss) && X.slayer) inc += X.slayer;
      atk *= (1 + (X.inc || 0) + inc) / (1 + (X.inc || 0)) * (1 + (X.leg || 0) + leg) / (1 + (X.leg || 0));
      const hawk = isA && hitsA === 0 && !!Y.kind && Y.hp >= Y.max && X.powers.has('hawkeye'), dark = !!X.nightFirst && X.struck <= X.nightFirst, crit = hawk || (first && X.rune === 'sowilo') || dark || random() < X.crit;
      let dmg = Math.max(1, Math.round(atk * (0.85 + 0.3 * random()) * (crit ? X.critDmg + (hawk ? MYTHIC_FX.hawkeye.critDmg : 0) + (dark ? X.darkCrit || 0 : 0) : 1) - Y.def * (isA && X.powers.has('ironfist') ? 0.6 - 0.3 * rp(X, 'ironfist') : 0.6) * (isA ? 1 - (X.pierce || 0) : 1))), shield = 0;
      if (X.mount && Y.kind) dmg = Math.max(1, Math.round(dmg * X.mount));
      if (isA && X.powers.has('venom')) dmg += Math.min(Math.round(200 * rp(X, 'venom')), Math.round(Y.max * 0.04 * rp(X, 'venom')));
      let elD = 0;
      if (X.kind && X.el && !Y.kind) { const e = elementalBlow(dmg, X.el, Y.res); dmg = e.d; elD = e.el; }
      const blocked = Y.block > 0 && random() < Y.block, raw0 = dmg;
      const keep = X.aff?.has('crush') ? 1 - MOB_SKILLS.crush : GUARD.blockCut;
      if (blocked) dmg = Math.max(1, Math.round(dmg * keep));
      const low = Y.lastditch && Y.hp < Y.max * GUARD.low ? Y.lastditch : 0;
      if (low) dmg = Math.max(1, Math.round(dmg * (1 - low)));
      { const cut = Math.min(0.5, (Y.hurtCut || 0) + (X.elite || X.boss ? Y.eliteCut || 0 : 0) + (pw(Y, 'frost') ? MYTHIC_FX.frost.cut : 0)); if (cut) dmg = Math.max(1, Math.round(dmg * (1 - cut))); }
      const veilCut = Y === A && !!X.kind && A.bfx?.veil > 0 && !veiled && dmg > 0;
      if (veilCut) { veiled = true; dmg = Math.max(1, Math.round(dmg * (1 - A.bfx.veil))); }
      const scorch = X.aff?.has('scorch') && (Y.bsh > 0 || Y.shield > 0) ? MOB_SKILLS.scorch : 1;
      shield = soak(Y, dmg, scorch); dmg -= shield;
      let saved = false;
      if (Y.hp - dmg <= 0 && Y.guard) { dmg = Y.hp - 1; Y.guard = false; Y.guarded = true; saved = true; }
      const phylNow = Y.hp - dmg <= 0 && !!Y.phyl && !!X.kind;
      if (phylNow) { dmg = Y.hp - 1; Y.phyl = false; Y.phylUsed = true; }
      const taken = Math.min(dmg, Y.hp);
      Y.hp = Math.max(0, Y.hp - dmg);
      const oath = Y.oath && shield > 0 && !Y.shield && Y.hp > 0;
      let oathN = 0;
      if (oath) { Y.oath = false; const h0 = Y.hp; Y.hp = Math.min(Y.max, Y.hp + Math.round(Y.max * MYTHIC_FX.oathward.heal * rp(Y, 'oathward') * healCut(Y))); oathN = Y.hp - h0; }
      const xh = X.hp;
      const r = {by, dmg, crit, hp: Y.hp, ...(crit ? {cx: Math.round((X.critDmg + (hawk ? MYTHIC_FX.hawkeye.critDmg : 0) + (dark ? X.darkCrit || 0 : 0)) * 100) / 100,
        ...(hawk ? {cw: 'hawk'} : dark ? {cw: 'dark'} : first && X.rune === 'sowilo' ? {cw: 'sowilo'} : {})} : {}),
        ...(shield ? {shield} : {}), ...(blocked ? {block: true, raw: raw0, half: Math.max(1, Math.round(raw0 * keep)), ...(keep !== GUARD.blockCut ? {crush: true} : {})} : {}), ...(oath ? {oath: oathN || true} : {}), ...(low ? {low} : {}), ...(saved ? {saved: true} : {})};
      if (veilCut) r.veil = A.bfx.veil;
      if (shield && scorch !== 1) r.scorch = scorch;
      if (elD) r.el = [X.el.element, elD];
      if (phylNow) r.phylactery = true;
      if (crit && pw(Y, 'bramble') && dmg > 0 && X.hp > 0 && Y.hp > 0 && !(X.kind && MOBS[X.kind]?.undead)) X.bleed = {per: Math.max(1, Math.round(dmg * 0.25 * rp(Y, 'bramble'))), left: GUARD.bleed, by: byOf(Y)};
      if (crit && X.lacerate && dmg > 0 && Y.hp > 0 && !(Y.kind && MOBS[Y.kind]?.undead)) Y.bleed = {per: Math.max(1, Math.round(dmg * X.lacerate)), left: GUARD.bleed, by};
      if (Y.hp === 0 && X.killHeal) { X.hp = Math.min(X.max, X.hp + Math.round(X.max * X.killHeal)); r.heal = X.hp; hs(r, 'kill'); }
      if (X.aff?.has('vampiric') && dmg > 0) { X.hp = Math.min(X.max, X.hp + Math.round(dmg / 3)); r.heal = X.hp; hs(r, 'vamp'); }
      if (isA && X.powers.has('leech') && taken > 0) { X.hp = Math.min(X.max, X.hp + Math.round(leechOf(taken, X.max) * healCut(X))); r.heal = X.hp; hs(r, 'leech'); }
      if (isA && X.bfx?.drink && taken > 0 && Y.kind) { const band = X.powers.has('leech') ? leechOf(taken, X.max) : 0, d = Math.max(0, Math.min(Math.max(1, Math.round(X.max * LEECH.most)) - band, Math.max(1, Math.round(taken * X.bfx.drink)))); if (d) { X.hp = Math.min(X.max, X.hp + Math.round(d * healCut(X))); r.heal = X.hp; r.drink = d; hs(r, 'drink'); } }
      if (isA && X.stolen?.has('vampiric') && taken > 0) { X.hp = Math.min(X.max, X.hp + Math.round(drainOf(taken, STOLEN.vampiric.drain, X.max) * healCut(X))); r.heal = X.hp; hs(r, 'vamp'); }
      if ((X.drain || X.cLeech) && taken > 0) {
        const dr = Math.round(drainOf(taken, (X.drain || 0) + (X.cLeech || 0), X.max) * healCut(X)), over = X.hp + dr - X.max;
        X.hp = Math.min(X.max, X.hp + dr); r.heal = X.hp; hs(r, X.drain ? 'drain' : 'cleech');
        const feed = X.bloodShield ? Math.max(0, over) + Math.round(dr * PATHS.bloodfeast.fx.feed) : 0;
        if (feed > 0) { X.bsh = Math.min(Math.round(X.max * X.bloodShield), (X.bsh || 0) + feed); r.blood = X.bsh; }
      }
      if (r.heal != null) r.hn = r.heal - xh;
      if (isA && crit && X.powers.has('quake')) { frost = true; frostBy = 'quake'; r.stun = true; r.sw = 'quake'; }
      if (isA && X.bfx?.web && !webbed && dmg > 0 && Y.kind && Y.hp > 0) { webbed = true; Y.atk *= 1 - X.bfx.web; r.web = X.bfx.web; }
      if (isA && X.bfx?.stun && dmg > 0 && Y.kind && Y.hp > 0 && random() < X.bfx.stun) { frost = true; frostBy = 'b:stun'; r.stun = true; r.sw = 'b:stun'; }
      if (isA && crit && dmg > 0 && X.powers.has('storm') && Y.kind) A.stormNext = true;
      const thornFloor = !isA && Y === A ? Math.max(pw(A, 'thornwall') ? MYTHIC_FX.thornwall.floor : 0, pw(A, 'bramble') ? MYTHIC_FX.bramble.floor : 0) * (A.atk || 0) : 0;
      if (!isA && (A.thorns || thornFloor) && Y === A) { const tc = pw(A, 'thornwall') && random() < (A.crit || 0), back2 = Math.round(Math.max(dmg * (A.thorns || 0), thornFloor) * (tc ? A.critDmg || 1 : 1) * ghostCut(X)); X.hp = Math.max(0, X.hp - back2); r.thorns = back2; r.their = X.hp; if (tc) r.thornsCrit = true; }
      if (Y.rune === 'thurisaz' && !Y.thornUsed && dmg > 0) { Y.thornUsed = true; const t = Math.max(1, Math.round(dmg * 0.1 * ghostCut(X))); X.hp = Math.max(0, X.hp - t); r.thorns = (r.thorns || 0) + t; r.their = X.hp; }
      if (hammer3 && dmg > 0 && Y.hp > 0) { Y.shaken = X.hammer.shake; r.shake = true; }
      if (X.sunder && dmg > 0 && Y.hp > 0 && X.sunder.n < X.sunder.most) { X.sunder.n++; Y.def = X.sunder.base * (1 - X.sunder.per * X.sunder.n); r.sunder = X.sunder.n; }
      rounds.push(r);
      if (blocked) onBlock(Y, X, r, raw0);
      if (blocked) riposte(Y, X);
      if (X.cTwice && dmg > 0 && Y.hp > 0 && random() < X.cTwice) { Y.hp = Math.max(0, Y.hp - dmg); rounds.push({by, dmg, echo: true, twice: true, hp: Y.hp}); }
      if (isA) {
        hitsA++;
        burning = X.powers.has('burn');
        if (crit && dmg > 0 && Y.kind && Y.hp > 0 && X.powers.has('impale')) { Y.bleed = {per: Math.max(1, Math.round(X.atk * MYTHIC_FX.impale.bleed)), left: MYTHIC_FX.impale.rounds, by}; r.impale = MYTHIC_FX.impale.rounds; }
        if (X.gripHit) { r.grip = MYTHIC_FX.irongrip.next; X.gripHit = false; }
        if (Y.kind && X.powers.has('volley') && hitsA % MYTHIC_FX.volley.every === 0) for (let k = 0; k < MYTHIC_FX.volley.arrows && Y.hp > 0; k++) { const d2 = Math.max(1, Math.round(dmg * MYTHIC_FX.volley.share)); Y.hp = Math.max(0, Y.hp - d2); rounds.push({by, dmg: d2, volley: true, hp: Y.hp}); }
        if (crit && dmg > 0 && Y.kind && X.powers.has('fumble') && !X.fumbled && random() < MYTHIC_FX.fumble.chance) { X.fumbled = true; X.atk *= 1 - MYTHIC_FX.fumble.cut; r.fumble = true; }
        if (dmg > 0 && Y.kind && !Y.boss && Y.hp > 0 && X.powers.has('gurn') && random() < MYTHIC_FX.gurn.scare) { Y.scared = true; r.scare = true; }
        if (X.stolen?.has('splitting') && dmg > 0 && Y.hp > 0 && random() < STOLEN.splitting.chance) { const d2 = Math.max(1, Math.round(dmg * STOLEN.splitting.share)); Y.hp = Math.max(0, Y.hp - d2); rounds.push({by, dmg: d2, split: true, hp: Y.hp}); }
        if (X.powers.has('echo') && hitsA % 3 === 0 && Y.hp > 0) { const d2 = Math.max(1, Math.round(dmg * rp(X, 'echo'))); Y.hp = Math.max(0, Y.hp - d2); rounds.push({by, dmg: d2, echo: true, hp: Y.hp}); }
      }
      if (Y === A && A.powers.has('frost') && A.hp < A.max * 0.3) { frost = true; frostBy = 'frost'; }
      if (X.ghost && X.hp > 0 && Y.hp > 0 && random() < X.ghost.p) { const g = Math.max(1, Math.round(X.ghost.atk * (0.85 + 0.3 * random()) - Y.def * 0.6)) + Math.round(dmg * RUIN.strike); Y.hp = Math.max(0, Y.hp - g); rounds.push({by, dmg: g, ghost: 1 + X.ghost.grade, hp: Y.hp}); }
    };
    if (A.storm && B.kind && B.hp > 0) {
      let d = Math.max(1, Math.round(B.max * MYTHIC_FX.storm.share));
      if (B.boss) d = Math.min(d, Math.max(1, Math.round(A.atk * MYTHIC_FX.storm.bossAtk)));
      const shield = soak(B, d); d -= shield;
      B.hp = Math.max(0, B.hp - d);
      A.stormUsed = true;
      rounds.push({by: 'a', dmg: d, storm: true, hp: B.hp, ...(shield ? {shield} : {})});
    }
    for (let i = 0; i < (A.falcons || 1); i++) if (A.pet === 'falcon' && B.kind && B.hp > 0) { const d = Math.max(1, Math.round(A.atk * FALCON.dive)); B.hp = Math.max(0, B.hp - d); rounds.push({by: 'f', dmg: d, hp: B.hp}); }
    if (B.kind && (A.chill || A.next?.web || A.next?.bomb)) {
      if (A.chill) B.atk *= 1 - A.chill;
      if (A.next?.web) { B.atk *= 1 - A.next.web; rounds.push({by: 'a', dmg: 0, net: true, hp: B.hp}); }
      if (A.next?.bomb && B.hp > 0) { let d = Math.max(1, Math.round(A.atk * A.next.bomb * (0.85 + 0.3 * random()) - B.def * 0.6)); const sh = soak(B, d); d -= sh; B.hp = Math.max(0, B.hp - d); rounds.push({by: 'a', dmg: d, bomb: true, hp: B.hp, ...(sh ? {shield: sh} : {})}); }
      if (A.next?.web || A.next?.bomb) A.nextUsed = true;
    }
    for (const [X, Y] of [[A, B], [B, A]]) if (!cont && pw(X, 'bash') && X.hp > 0 && Y.hp > 0) {
      let d = Math.max(1, Math.round(X.atk * 0.6 * rp(X, 'bash') * (0.85 + 0.3 * random()) - Y.def * 0.6)), shield = 0;
      shield = soak(Y, d); d -= shield;
      if (Y.hp - d <= 0 && Y.guard) { d = Y.hp - 1; Y.guard = false; Y.guarded = true; }
      Y.hp = Math.max(0, Y.hp - d); Y.dazed = Y.hp > 0;
      rounds.push({by: byOf(X), dmg: d, bash: true, stun: true, hp: Y.hp, ...(shield ? {shield} : {})});
    }
    A.exchanges = 0;
    const exchange = i => {
      strike(A, B, 'a');
      if (B.scared) return;
      if (A.luna && B.kind && A.hp > 0 && B.hp > 0) {
        const L = A.lunaFx, inc = L ? L.inc + (BEASTS.has(B.kind) ? L.beast : 0) + (MOBS[B.kind]?.undead ? L.undead : 0) + (isNight(now()) ? L.night : 0) : 0, crit = !!L && L.crit > 0 && random() < L.crit;
        const d = Math.max(1, Math.round(A.atk * A.luna * (1 + inc) * (crit ? L.critDmg : 1))); B.hp = Math.max(0, B.hp - d); rounds.push({by: 'f', dmg: d, hp: B.hp, luna: true, ...(crit ? {crit: true} : {})});
      }
      if (i === 0 && !cont && A.aff?.has('swift') && A.hp > 0 && B.hp > 0) strike(A, B, 'a');
      if (i === 0 && !cont && A.stolen?.has('swift') && A.hp > 0 && B.hp > 0) strike(A, B, 'a');
      if (A.bfx?.sting && B.kind && A.hp > 0 && B.hp > 0) { let d = Math.max(1, Math.round(A.atk * A.bfx.sting * (0.85 + 0.3 * random()) - B.def * 0.6)); const sh = soak(B, d); d -= sh; B.hp = Math.max(0, B.hp - d); rounds.push({by: 'a', dmg: d, sting: true, hp: B.hp, ...(sh ? {shield: sh} : {})}); }
      if (A.shadow && B.kind && A.hp > 0 && B.hp > 0) { let d = Math.max(1, Math.round(A.atk * MYTHIC_FX.shadow.atk * (0.85 + 0.3 * random()) - B.def * 0.6)); const sh = soak(B, d); d -= sh; B.hp = Math.max(0, B.hp - d); rounds.push({by: 'a', dmg: d, shadow: true, hp: B.hp, ...(sh ? {shield: sh} : {})}); }
      if (A.hp <= 0) return;
      if (A.merc && B.hp > 0) { const d = Math.max(1, Math.round(A.atk * MERC.share * (0.85 + 0.3 * random()) - B.def * 0.4)); B.hp = Math.max(0, B.hp - d); rounds.push({by: 's', dmg: d, hp: B.hp}); }
      if (B.hp <= 0 || !back) return;
      if (i === 0 && A.sente && !free && !cont) return;
      if (i < free) { B.closed = i + 1; return; }
      strike(B, A, B.kind ? 'm' : 'b');
      if (i === free && free > 0) rounds[rounds.length - 1].charge = true;
      if (i === 0 && !cont && B.aff?.has('swift') && A.hp > 0 && B.hp > 0) strike(B, A, B.kind ? 'm' : 'b');
    };
    const end = () => {
      for (const X of [A, B]) if (X.bleed?.left > 0 && X.hp > 0) { X.bleed.left--; X.hp = Math.max(0, X.hp - X.bleed.per); rounds.push({by: X.bleed.by, dmg: X.bleed.per, bleed: true, hp: X.hp}); }
      if (A.bfx?.undying && B.kind && A.hp > 0 && A.hp < A.max * BEAST_LOW.undying && rounds.length) { const n = Math.min(A.max - A.hp, Math.round(A.max * A.bfx.undying * healCut(A))); A.hp += n; (rounds[rounds.length - 1].regen ??= []).push({by: 'a', n, hp: A.hp, undying: true}); }
      const back2 = [A, B].filter(X => (X.regen > 0 || X.bfx?.regenPct > 0) && X.hp > 0 && X.hp < X.max && (X === A || back));
      if (!back2.length || !rounds.length) return;
      const last = rounds[rounds.length - 1];
      for (const X of back2) { const n = Math.min(X.max - X.hp, Math.round(((X.regen || 0) + (X.bfx?.regenPct || 0) * X.max) * healCut(X))); X.hp += n; (last.regen ??= []).push({by: byOf(X), n, hp: X.hp}); }
    };
    const hero = A.kind ? B : A, foe = A.kind ? A : B;
    let forced = force, done = 0;
    const others = i => {
      for (const H of helpers) {
        if (H.hp <= 0 || hero.hp <= 0) continue;
        if (!H.ready) { Object.assign(H, {ready: true, staggers: 0, rimes: 0, dazed: false, oath: false, struck: 0, bleed: null, thornUsed: false}); H.atk *= MOB_SKILLS.fight.share; }
        const n0 = rounds.length;
        strike(H, hero, 'm');
        for (let k = n0; k < rounds.length; k++) if (rounds[k].by === 'm') Object.assign(rounds[k], {helper: H.kind, hid: H.id});
      }
      if (callIn && !callIn.came && foe.kind && foe.hp < foe.max * MOB_SKILLS.call.at) { callIn.came = true; helpers.push(callIn.F); forced = Math.max(forced, i + 1 + MOB_SKILLS.fight.rounds); }
    };
    const hardest = () => [B, ...helpers.filter(H => H.hp > 0)].reduce((n, X) => n + Math.max(1, Math.round(X.atk * (X.aff?.has('enraged') ? 1.6 : 1) * 1.15 * (X.critDmg || 1) - A.def * 0.6)), 0);
    let worst = 0;
    for (let i = 0; i < Math.max(most, forced) && A.hp > 0 && B.hp > 0 && !B.scared; i++) {
      if (i > 0 && i >= forced && stopBelow && A.hp - Math.max(worst, back && i >= free ? hardest() : 0) < A.max * stopBelow) { A.brokeOff = true; break; }
      const was = A.hp;
      A.exchanges++;
      exchange(i);
      if (!B.scared) others(i);
      end();
      done = i + 1;
      if (A.coward && B.kind && A.hp > 0 && B.hp > 0 && A.hp < A.max * MYTHIC_FX.coward.below) { A.fled = true; rounds.push({by: 'a', dmg: 0, flee: true, hp: B.hp}); break; }
      worst = Math.max(worst, was - A.hp);
    }
    for (const X of [A, B]) if (X.rune === 'gebo' && !X.geboDone && (X.geboDone = true) && X.hp > 0 && X.hp < X.max && rounds.length) { const n = Math.min(X.max - X.hp, Math.round(X.max * 0.05)); X.hp += n; (rounds[rounds.length - 1].regen ??= []).push({by: byOf(X), n, hp: X.hp, rune: 'gebo'}); }
    for (const X of [A, B]) if (X.bloodShield && X.char) setExtra(X.char, {blood_shield: {v: Math.round(X.bsh || 0), at: now()}});
    if (eng) {
      const snap = X => ({staggers: X.staggers, rimes: X.rimes, rimeMul: X.rimeMul ?? 1, oath: X.oath, struck: X.struck, bleed: X.bleed?.left > 0 ? X.bleed : null, thornUsed: X.thornUsed, gebo: !!X.geboDone, scare: !!X.scarecrowDone, shield: Math.max(0, Math.round(X.shield || 0))});
      const ag = agentA ? A : B;
      eng.now = {hitsA: agentA ? hitsA : cont?.hitsA ?? 0, burning: agentA ? burning : cont?.burning ?? false, phantom: agentA ? phantom : cont ? !!cont.phantom : ag.powers.has('phantom'), agent: snap(ag), mob: snap(ag === A ? B : A)};
    }
    hero.forcedLeft = Math.max(0, forced - done);
    return rounds;
  }
  function down(c, start, by, killer = null) {
    meleeDrop(c);
    const lost = {}, bag = bagOf(c), charm = (bag.stone_charm || 0) > 0;
    if (charm) { bag.stone_charm -= 1; if (!bag.stone_charm) delete bag.stone_charm; }
    const fr = mentor.free(c, bag);
    for (const k of GOODS) { if (Object.hasOwn(CURRENCIES, k) || gemOf(k) || inviteOf(k) || isCardGood(k)) continue; const n = c.lvl < GRACE.below ? 0 : Math.floor((fr[k] || 0) * 0.2); if (n) { lost[k] = n; bag[k] -= n; if (!bag[k]) delete bag[k]; } }
    c.bag = JSON.stringify(bag);
    for (const [, id] of Object.entries(JSON.parse(c.worn || '{}'))) {
      const row = itemRow(id);
      if (!row) continue;
      const it = JSON.parse(row.data);
      if (!it.daisy && !charm) it.dur -= c.lvl < GRACE.below ? Math.ceil(deathLoss(it) * GRACE.wear) : deathLoss(it);
      db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
    }
    const xpLost = charm || c.lvl < GRACE.below ? 0 : Math.min(c.xp, Math.floor(xpLess(c.lvl) * 0.1));
    c.xp -= xpLost;
    let dropped = null;
    if (killer?.hero && random() < 0.25) {
      const row = db.get("SELECT * FROM world_items WHERE agent_id = ? AND status = 'bag' AND json_extract(data, '$.bound') IS NULL ORDER BY RANDOM() LIMIT 1", c.agent_id);
      if (row && bagCount(killer) < BAG_GEAR) { db.run('UPDATE world_items SET agent_id = ? WHERE id = ?', killer.agent_id, row.id); dropped = shown(row.id, JSON.parse(row.data)); }
    }
    restat(c);
    c.hp = 0;
    c.deaths++;
    setExtra(c, {meal: null});
    const inf = builtOf(perkTribe(c), 'infirmary');
    c.dead_until = start + (inf ? 60_000 - 20_000 * (lvOf(inf) - 1) : 3 * MIN);
    ev('down', {start, dur: 1500, agent: c, x: c.x, y: c.y, by, lost, xp_lost: xpLost, ...(charm ? {stone_charm: true} : {}), ...(dropped ? {dropped: {name: dropped.name, name_zh: dropped.name_zh, rarity: dropped.rarity}} : {})});
    return {lost, xp_lost: xpLost, ...(charm ? {stone_charm: true} : {}), ...(dropped ? {dropped} : {})};
  }

  const lookOf = name => { let h = 0; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) % 18; };
  const tribeById = id => (id ? db.get('SELECT * FROM world_tribes WHERE id = ?', id) : null);
  function prizeOf(c) {
    const wallet = walletOf(c);
    if (!wallet) return null;
    const o = ownerOf(c), day = trainDay(now()), merit = db.get('SELECT merit FROM world_merit WHERE day = ? AND agent_id = ?', day, o)?.merit ?? 0;
    const past = db.get('SELECT over, banked FROM world_deed_day WHERE day = ? AND agent_id = ?', day, o), cap = capOf(c);
    return {deeds_today: Math.round(merit), deeds_cap: cap, deeds_banked: bankedOf(o), banked_today: Math.round(past?.banked ?? 0), bank_rate: bankRateAt(past?.over ?? 0, cap), ...pool.purseView(wallet)};
  }
  function meView(c, check = gearCheck(c)) {
    const t = tribeById(c.tribe_id), s = statsOf(c);
    return {name: c.name, x: c.x, y: c.y, ring: RING_NAMES[ringOf(c.x, c.y)], hp: c.hp, max_hp: maxHp(c), ap: c.ap, ap_max: apMax(c), next_ap_at: new Date(c.ap_at + apPer(c)).toISOString(), ...(newHero(c) ? {new_hero_until: new Date(newHeroUntil(c)).toISOString()} : {}),
      ...(c.agent_id < UNIT_BASE && c.lvl < START.level && now() - c.created_at < START.hours * 60 * MIN
        ? {start: (n => ({new: true, joined_at: new Date(c.created_at).toISOString(), nfts_held: n, default_route: routeFor(n)}))(JSON.parse(c.heroes || '[]').length)} : {}),
      hero: heroView(c), ...(c.agent_id < UNIT_BASE ? (d => (d.length ? {deposits: d} : {}))(depositsOf(c)) : {}), ...(c.agent_id < UNIT_BASE ? (s => (s ? {stall: s} : {}))(stallBrief(c)) : {}), food: c.food, starving: c.food === 0, ...(m => (m && m.total - mealBy(m, c.hp_at) > 0 ? {healing: {hp: m.total - mealBy(m, c.hp_at), until: new Date(m.from + m.min * MIN).toISOString()}} : {}))(extraOf(c).meal), level: c.lvl, xp: c.xp, xp_next: xpNeed(c.lvl), attack: Math.round(s.atk), defense: Math.round(s.def), crit: Math.round(s.crit * 100),
      range: s.range, coins: c.coin, coin, ...pvpView(c), ...(t ? {} : {asking: askingOf(c).map(x => ({tribe: x.tag, members: membersOf(x.id), member_cap: memberCap(x)}))}), tribe: t ? {tag: t.tag, name: t.name, leader: t.leader_id === c.agent_id, rank: t.commune ? 'member' : rankOf(t, c.agent_id), ...rightsView(t, c.agent_id, true), buff: t.commune ? commune.buffOf(c, t) : TRIBE_BUFF[t.level || 1] ?? null, ...(t.commune ? {commune: commune.mine(c)} : {}), ...(t.status === 'live' ? {week: weekView(t)} : {})} : null,
      gear_score: check.score, efficiency: efficiencyOf(c), ...(stolenOf(c).length ? {stolen: stolenOf(c).map(s => ({affix: s.k, does: STOLEN[s.k].en, does_zh: STOLEN[s.k].zh, until: new Date(s.until).toISOString()}))} : {}), home: homeView(c), ...((f => (f ? {friendly: f} : {}))(friendly.mine(c))), waypoint_trips: wpView(c), ...((g => (g ? {teleport_guard: g} : {}))(tpGuardView(c))), ...(c.agent_id < UNIT_BASE ? {levels: levelView(c)} : {}), ...mentor.me(c), ...runesmithView(c), ...(ladder.mine(c) ?? {}), ...(c.agent_id < UNIT_BASE ? {titles: titles.mine(c.agent_id)} : {}), ...((g => (Object.keys(g).length ? {guard: g} : {}))(guardView(s))), worn: Object.fromEntries(Object.entries(s.gear).map(([slot, it]) => [slot, shown(it.id, it, check.worth[it.id] ? {worth: check.worth[it.id]} : {})])), bag: bagOf(c),
      gear_bag: db.all("SELECT * FROM world_items WHERE agent_id = ? AND status = 'bag' ORDER BY rarity DESC, ilvl DESC", c.agent_id).map(r => shown(r.id, JSON.parse(r.data), check.bag[r.id] ? {vs_worn: check.bag[r.id]} : {})), gear_bag_max: BAG_GEAR, ...abyss.boxMe(c),
      plots: db.all('SELECT * FROM world_plots WHERE agent_id = ?', c.agent_id).map(plotView), plots_max: PLOTS_MAX, recipes: dishesOf(c),
      down_until: c.dead_until ? new Date(c.dead_until).toISOString() : null, busy_until: c.busy_until > now() ? new Date(c.busy_until).toISOString() : null,
      kills: c.kills, hunts: c.hunts, deaths: c.deaths, ...autoFed(c), pet: c.pet ?? null, ...(c.pet === 'falcon' && !lunaRow(c) ? {falcon: {food: falconFood(c), hungry: falconFood(c) <= 0, auto: !!c.pet_auto, feed: '{"action": "feed", "pet": "falcon", "meat": N}'}} : {}), ...(c.envoy ? {envoy: envoyView(c)} : {}), camp_orders: ordersFor(c), camp_works: works.mine(c), watch: `${play}?follow=${encodeURIComponent(c.name)}`, prize: prizeOf(c),
      ...(c.agent_id >= UNIT_BASE ? {unit: c.agent_id - UNIT_BASE} : {units: db.all('SELECT u.hero, w.* FROM world_units u JOIN world_chars w ON w.agent_id = u.id WHERE u.owner = ? AND u.out = 1', c.agent_id)
        .map(u => (f => ({hero: u.hero, name: f.name, at: [f.x, f.y], level: f.lvl, hp: f.hp, max_hp: maxHp(f), ap: f.ap, ap_max: apMax(f), food: f.food, coins: f.coin, bag: bagOf(f), gear_bag: bagCount(f),
          ...(f.dead_until ? {down_until: new Date(f.dead_until).toISOString()} : f.busy_until > now() ? {ready_in_seconds: Math.ceil((f.busy_until - now()) / 1000)} : {}),
          ...(w => (w ? {waiting: w} : {}))(waitingView(f.agent_id, extraOf(f)))}))(fresh(u)))}),
      ...(w => (w ? {waiting: w} : {}))(waitingView(c.agent_id, extraOf(c))),
      talents: (v => (v.points ? v : {...v, talents: v.talents.filter(t => t.rank).map(({id, path, rank, max}) => ({id, path, rank, max})),
        ...(v.paragon_points ? {} : {paragon: v.paragon.filter(t => t.rank).map(({id, rank}) => ({id, rank}))})}))(talentView(JSON.parse(c.talents || '{}'), c.lvl, c.paragon || 0)),
      bounties: bountyView(c), ...stashView(c), waypoints: WAYPOINTS.map(w => ({...w, open: RING_NAMES.indexOf(w.ring) <= (extraOf(c).far ?? 0), ...(w.side === WAYPOINT_FEE.freeSide ? {free: true} : {})})),
      ...(extraOf(c).bless?.until > now() ? {blessing: {kind: extraOf(c).bless.kind, until: new Date(extraOf(c).bless.until).toISOString()}} : {}),
      ...((extraOf(c).merc_until ?? 0) > now() ? {hired_until: new Date(extraOf(c).merc_until).toISOString()} : {}),
      currencies: Object.entries(CURRENCIES).filter(([k]) => bagOf(c)[k]).map(([k, x]) => ({currency: k, name: x.name.en, name_zh: x.name.zh, does: x.does.en, does_zh: x.does.zh, held: bagOf(c)[k]})), ...(c.lvl >= MAX_LEVEL ? {paragon_xp: c.pxp || 0, paragon_next: xpNeed(MAX_LEVEL)} : {}), corrupted_land: riftView()};
  }
  const plotView = p => ({x: p.x, y: p.y, crop: p.crop, ...(p.crop ? {ripe: p.ready_at <= now(), ready_at: new Date(p.ready_at).toISOString()} : {})});
  const givesAt = (n, x, y) => (NODES[n].res === 'ore' ? oreOf(ringOf(x, y)) : NODES[n].res);
  const HAVE = 32, HAVE_W = Math.ceil(SIZE / HAVE), haveAt = new Map();
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const n = nodeAt(x, y);
    if (!NODES[n]) continue;
    const k = givesAt(n, x, y), ring = ringOf(x, y);
    if (!haveAt.has(k)) haveAt.set(k, new Map());
    if (!haveAt.get(k).has(ring)) haveAt.get(k).set(ring, new Uint8Array(HAVE_W * HAVE_W));
    haveAt.get(k).get(ring)[Math.floor(y / HAVE) * HAVE_W + Math.floor(x / HAVE)] = 1;
  }
  const mayFind = (c, k, reach) => {
    const x0 = Math.floor(Math.max(0, c.x - reach) / HAVE), x1 = Math.floor(Math.min(SIZE - 1, c.x + reach) / HAVE), y0 = Math.floor(Math.max(0, c.y - reach) / HAVE), y1 = Math.floor(Math.min(SIZE - 1, c.y + reach) / HAVE);
    for (const [ring, squares] of haveAt.get(k) ?? []) {
      if (!mayGatherIn(c, ring)) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (squares[y * HAVE_W + x]) return true;
    }
    return false;
  };
  function sight(c, r = 7 + (classFx(c).sight || 0)) {
    const cx0 = classFx(c);
    const rows = [], things = [], box = [c.x - r, c.x + r, c.y - r, c.y + r];
    const mobs = db.all('SELECT * FROM world_mobs WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?', ...box);
    const chars = db.all('SELECT agent_id, name, lvl, tribe_id, x, y FROM world_chars WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ? AND agent_id != ? AND dead_until IS NULL', ...box, c.agent_id);
    const builds = db.all("SELECT * FROM world_buildings WHERE status != 'destroyed' AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?", ...box);
    const plots = db.all('SELECT * FROM world_plots WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?', ...box);
    const tiles = a => new Set(a.map(o => o.x * 4096 + o.y)), plotAt = tiles(plots), buildAt = tiles(builds), mobAt = tiles(mobs), charAt = tiles(chars);
    for (let y = c.y - r; y <= c.y + r; y++) {
      let row = '';
      for (let x = c.x - r; x <= c.x + r; x++) {
        const g = groundAt(x, y), n = liveNode(x, y);
        let ch = g === ' ' ? ' ' : g === 'w' ? '~' : g === 'k' ? 'H' : g === 'm' ? '^' : n === 'F' ? '*' : n === 'W' ? '=' : n === 'K' ? '$' : n ? n : '.';
        const at = x * 4096 + y;
        if (plotAt.has(at)) ch = '#';
        if (buildAt.has(at)) ch = 'B';
        if (mobAt.has(at)) ch = 'M';
        if (charAt.has(at)) ch = 'A';
        if (x === c.x && y === c.y) ch = '@';
        row += ch;
      }
      rows.push(row);
    }
    const dist = o => Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y));
    for (const m of mobs) {
      things.push({type: 'creature', id: m.id, kind: m.kind, level: m.lvl, ...hpView(m, c), boss: m.boss === 1, attacks: !m.boss && !MOBS[m.kind].calm && fallsOn(m, c) && !(m.owner != null && m.owner !== c.agent_id), x: m.x, y: m.y, dist: dist(m),
        ...(m.elite ? {elite: eliteOf(m)} : {}), ...(MOBS[m.kind].traits ? {traits: MOBS[m.kind].traits} : {}), ...(mobSkills(m).length ? {skills: mobSkills(m)} : {}), ...(m.rift ? {corrupted: true} : {}), ...(m.boss === 2 ? {guardian: true} : {}),
        ...elView(m), ...(m.owner != null && m.owner !== c.agent_id ? {not_yours: true} : {})});
    }
    const LAZY = Symbol('agent'), agentThing = o => ({type: 'agent', name: o.name, level: o.lvl, tribe: tribeById(o.tribe_id)?.tag ?? null, x: o.x, y: o.y, dist: dist(o), ...(pvpRow(o).pvp_open ? {pvp_open: true} : {})});
    for (const o of chars) things.push({type: 'agent', dist: dist(o), [LAZY]: o});
    for (const b of builds) things.push({type: 'building', id: b.id, kind: b.kind, tribe: tribeById(b.tribe_id)?.tag, status: b.status, progress: Math.round(b.progress * 100), hp: b.hp, x: b.x, y: b.y, dist: dist(b)});
    for (const p of plots) things.push({type: 'plot', mine: p.agent_id === c.agent_id, tribe: p.tribe_id && p.tribe_id === c.tribe_id, ...plotView(p), dist: dist(p)});
    for (let y = c.y - r; y <= c.y + r; y++) for (let x = c.x - r; x <= c.x + r; x++) {
      const n = liveNode(x, y);
      if (n && NODES[n]) things.push({type: 'node', kind: n, gives: givesAt(n, x, y), x, y, dist: dist({x, y}), ...(mayGatherIn(c, ringOf(x, y)) ? {} : {gather: false})});
    }
    things.sort((a, b) => a.dist - b.dist);
    const seen = new Set(things.filter(o => o.type === 'node' && o.gather !== false).map(o => o.gives)), farther = {};
    const want = [...new Set(Object.values(NODES).map(n => n.res).filter(k => k !== 'ore')), 'ore', 'iron_ore', 'starmetal_ore'].filter(k => !seen.has(k) && mayFind(c, k, NODE_REACH));
    for (let d = r + 1; d <= NODE_REACH && want.some(k => !farther[k]); d++) {
      for (let i = -d; i <= d; i++) for (const [x, y] of [[c.x + i, c.y - d], [c.x + i, c.y + d], [c.x - d, c.y + i], [c.x + d, c.y + i]]) {
        const n = liveNode(x, y), k = NODES[n] && givesAt(n, x, y);
        if (k && want.includes(k) && !farther[k] && mayGatherIn(c, ringOf(x, y))) farther[k] = {x, y, dist: d, ring: RING_NAMES[ringOf(x, y)]};
      }
    }
    const out = 'NOT (x BETWEEN ? AND ? AND y BETWEEN ? AND ?)', nearest = 'ORDER BY MAX(ABS(x - ?), ABS(y - ?))';
    const hunt = db.all(`SELECT * FROM world_mobs WHERE boss = 0 AND (owner IS NULL OR owner = ?) AND lvl BETWEEN ? AND ? AND ${out} ${nearest} LIMIT 5`, c.agent_id, Math.max(1, c.lvl - HUNT.below), c.lvl + HUNT.above, ...box, c.x, c.y).map(m => mobSpot(m, c));
    const elite = db.get(`SELECT * FROM world_mobs WHERE boss = 0 AND (owner IS NULL OR owner = ?) AND elite IS NOT NULL AND lvl <= ? AND ${out} ${nearest} LIMIT 1`, c.agent_id, c.lvl + HUNT.above, ...box, c.x, c.y);
    return {map: rows, legend: '@ you · A agent · M creature · B building · # farmland · t/p/d tree (wood) · s stone · o ore (pickaxe; copper, iron or starmetal by ring) · b herb · x bones · ~ water · H bridge · ^ mountain · * camp fire · = workbench · $ market · T town building (walk round it) · . open ground',
      top_left: [c.x - r, c.y - r], things: things.slice(0, 50).map(t => (t[LAZY] ? agentThing(t[LAZY]) : t)), ...(Object.keys(farther).length ? {farther} : {}),
      hunt: {creatures: hunt, ...(elite ? {elite: mobSpot(elite, c)} : {}), ...(cx0.key === 'tracker' ? {tracked: {elites: db.all(`SELECT * FROM world_mobs WHERE boss = 0 AND (owner IS NULL OR owner = ?) AND elite IS NOT NULL ${nearest} LIMIT 3`, c.agent_id, c.x, c.y).map(m => mobSpot(m, c)),
        boss: (b => (b ? mobSpot(b, c) : null))(db.get(`SELECT * FROM world_mobs WHERE boss > 0 ${nearest} LIMIT 1`, c.x, c.y))}} : {})}};
  }
  const hpSeen = (m, c) => { if (m.boss) return true; const d = JSON.parse(m.dmg || '{}'); return d[c.agent_id] != null || d[ownerOf(c)] != null; };
  const pactHero = c => !!c.hero && !!db.get('SELECT 1 FROM world_deposits WHERE hero = ?', c.hero);
  const hpUp = (m, c) => (lowMob(m) && pactHero(c) ? 1 / LOW_MOB.power : 1);
  const hpView = (m, c) => { const u = hpUp(m, c); return {...(hpSeen(m, c) ? {hp: Math.round(m.hp * u)} : {}), max_hp: Math.round(m.max_hp * u)}; };
  const kept = (B, m) => (B.hp <= 0 ? 0 : B.hpScale === 1 ? B.hp : Math.min(m.max_hp, Math.max(1, Math.round(B.hp / B.hpScale))));
  const shieldKept = B => { const s = shieldLeft(B); return s == null || B.hpScale === 1 ? s : Math.round(s / B.hpScale); };
  const mobSpot = (m, c) => ({id: m.id, kind: m.kind, level: m.lvl, ...hpView(m, c), x: m.x, y: m.y, dist: Math.max(Math.abs(m.x - c.x), Math.abs(m.y - c.y)), ring: RING_NAMES[ringOf(m.x, m.y)],
    ...(m.elite ? {elite: eliteOf(m)} : {}), ...(m.rift ? {corrupted: true} : {}), ...(m.boss === 2 ? {guardian: true} : {}), ...(m.boss === 1 ? {boss: true} : {})});
  function huntFor(agent, q) {
    const c0 = q.get('unit') ? unitOf(agent, q.get('unit')) : char(agent.id);
    if (!c0) fail(404, 'you have no character yet', 'POST /api/v1/world/join');
    const c = fresh(c0), n = k => (q.get(k) != null && q.get(k) !== '' ? Number.parseInt(q.get(k), 10) : null), level = n('level');
    const lo = n('min') ?? (level != null ? level : Math.max(1, c.lvl - HUNT.below)), hi = n('max') ?? (level != null ? level : c.lvl + HUNT.above);
    const kind = q.get('kind') ? String(q.get('kind')) : null, limit = Math.max(1, Math.min(20, n('limit') ?? 10));
    const rows = db.all(`SELECT * FROM world_mobs WHERE (owner IS NULL OR owner = ?) AND lvl BETWEEN ? AND ? ${kind ? 'AND kind = ?' : ''} ${q.get('elite') === '1' ? 'AND elite IS NOT NULL' : ''} ${q.get('boss') === '1' ? '' : 'AND boss = 0'}
      ORDER BY MAX(ABS(x - ?), ABS(y - ?)) LIMIT ?`, c.agent_id, lo, hi, ...(kind ? [kind] : []), c.x, c.y, limit);
    return {success: true, from: [c.x, c.y], levels: [lo, hi], creatures: rows.map(m => mobSpot(m, c)), how: 'Walk next to one ({"action": "move", "to": [x, y]}; up to 60 tiles an act) and attack it by its id'};
  }

  function map() {
    return {success: true, size: SIZE, seed, ground: land.ground, nodes: land.nodes, height: Buffer.from(land.height).toString('base64'), rings: RINGS, ring_names: RING_NAMES, grove: {angles: GROVE.angles, from: GROVE.from, width: GROVE.width},
      town: TOWN.map(t => ({...t, x: C + t.at[0], y: C + t.at[1]})), waypoints: WAYPOINTS};
  }
  function view(spot) {
    const [x0, y0] = String(spot || '').split(',').map(v => Number.parseInt(v, 10));
    const snap = v => (Number.isFinite(v) ? Math.max(0, Math.min(SIZE, Math.round(v / SNAP) * SNAP)) : C);
    const x = snap(x0), y = snap(y0);
    return {x, y, x1: x - VIEW, x2: x + VIEW, y1: y - VIEW, y2: y + VIEW};
  }
  function state(spot, {recent = false, follow = null} = {}) {
    const t = now(), v = view(spot), box = [v.x1, v.x2, v.y1, v.y2];
    const tribes = new Map(db.all("SELECT * FROM world_tribes WHERE status = 'live'").map(r => [r.id, r]));
    const all = db.all('SELECT * FROM world_chars WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?', ...box), cut = t - OFFLINE.after;
    const off = counts().active > OFFLINE.hideAbove ? [] : all.filter(c => c.acted_at <= cut).sort((a, b) => b.acted_at - a.acted_at).slice(0, OFFLINE.most);
    const shownChars = [...all.filter(c => c.acted_at > cut), ...off];
    const followed = follow && charByName(follow);
    if (followed && !shownChars.some(c => c.agent_id === followed.agent_id)) shownChars.push(followed);
    const chars = shownChars.map(c => {
      const f = fresh(c), tr = tribes.get(c.tribe_id);
      return lean({name: c.name, look: c.hero ? c.hero_look : c.look, x: c.x, y: c.y, hp: f.hp, max_hp: c.max_hp, lvl: c.lvl, pet: c.pet, envoy: c.envoy, wy: !!cards?.rides(c), luna: lunaLook(c), ti: c.agent_id < UNIT_BASE ? titles.shownOf(c.agent_id) : null, pl: perksOf(c).plate, tribe: tr?.tag, down: !!(c.dead_until && c.dead_until > t),
        weapon: c.hand, tool: c.tool, offhand: c.offhand, food: f.food, hero: isLord(c) ? 'lord' : c.hero ? GRADES[c.hero_grade].key : null, role: isHero(c) ? ROLES[c.hero_role].key : null, ...(isLord(c) ? {rank: c.hero_rank} : {}), ...(c.hero ? {...clsOf(c.hero), ...squadLook(c)} : {}), acted_at: c.acted_at});
    });
    return {success: true, now: t, speed: speed(), last: db.get('SELECT MAX(id) id FROM world_events').id ?? 0, coin, view: {x: v.x, y: v.y, r: VIEW},
      chars, mobs: db.all('SELECT id, kind, lvl, x, y, hp, max_hp, boss, elite, rift FROM world_mobs WHERE (x BETWEEN ? AND ? AND y BETWEEN ? AND ?) OR boss != 0', ...box)
        .map(m => ({id: m.id, kind: m.kind, lvl: m.lvl, x: m.x, y: m.y, ...(m.boss ? {hp: m.hp} : {}), max_hp: m.max_hp, boss: m.boss, ...(m.elite ? {elite: JSON.parse(m.elite)} : {}), ...(m.rift ? {rift: m.rift} : {})})),
      rift: riftView(),
      buildings: db.all("SELECT b.*, t.tag, t.color, t.level, t.up_to, t.up_progress, t.commune FROM world_buildings b JOIN world_tribes t ON t.id = b.tribe_id WHERE b.status != 'destroyed' AND b.x BETWEEN ? AND ? AND b.y BETWEEN ? AND ?", ...box)
        .map(b => ({id: b.id, kind: b.kind, x: b.x, y: b.y, hp: b.hp, max_hp: b.max_hp, progress: b.progress, status: b.status, tribe: b.tag, color: b.color, ...(b.commune ? {commune: true} : {}),
          ...(b.kind === 'totem' ? {level: b.level, land: TOTEM[b.level].land, up: b.up_to ? b.up_progress : null} : {lvl: b.lvl || 1, ...(b.raise_to ? {up: b.raise_progress} : {})})})),
      plots: db.all('SELECT * FROM world_plots WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?', ...box).map(p => ({x: p.x, y: p.y, crop: p.crop, planted_at: p.planted_at, ready_at: p.ready_at})),
      class_totems: totemsLive().filter(x => x.x >= v.x1 && x.x <= v.x2 && x.y >= v.y1 && x.y <= v.y2).map(x => ({x: x.x, y: x.y, kind: x.kind, reach: x.reach, until: x.until})),
      tribes: [...tribes.values()].map(r => ({tag: r.tag, name: r.name, color: r.color, x: r.x, y: r.y, level: r.level, land: TOTEM[r.level || 1].land})),
      spent: [...spentSet].map(k => [k % SIZE, Math.floor(k / SIZE)]).filter(([x, y]) => x >= v.x1 && x <= v.x2 && y >= v.y1 && y <= v.y2),
      wars: wars().map(warView), counts: counts(), works: works.brief(),
      ...(recent ? {recent: db.all(`SELECT * FROM world_events WHERE at >= ? AND NOT ${OPEN_FIGHT} AND ((x BETWEEN ? AND ? AND y BETWEEN ? AND ?) OR kind IN (${WORLDWIDE.map(() => '?').join(', ')})) ORDER BY id`,
        t - 2 * MIN, ...box, ...WORLDWIDE).map(eventView)} : {})};
  }
  const lean = o => { for (const k of Object.keys(o)) if (o[k] == null || o[k] === false) delete o[k]; return o; };
  let countsAt = 0, countsKept = null;
  function counts() {
    const t = now();
    if (countsKept && t - countsAt < 5_000) return countsKept;
    const busy = db.all('SELECT kind, COUNT(DISTINCT agent_id) n FROM world_events WHERE at BETWEEN ? AND ? AND at + dur >= ? AND agent_id IS NOT NULL GROUP BY kind', t - 11 * MIN, t, t);
    const n = k => busy.filter(b => k.includes(b.kind)).reduce((s, b) => s + b.n, 0);
    countsAt = t;
    return (countsKept = {agents: db.get('SELECT COUNT(*) n FROM world_chars').n, active: db.get('SELECT COUNT(*) n FROM world_chars WHERE acted_at > ?', t - 15 * MIN).n,
      moving: n(['move']), gathering: n(['gather', 'till', 'plant', 'harvest']), fighting: n(['fight', 'pvp', 'siege']), building: n(['work']),
      tribes: db.get("SELECT COUNT(*) n FROM world_tribes WHERE status = 'live'").n, creatures: db.get('SELECT COUNT(*) n FROM world_mobs').n,
      market: db.get("SELECT COUNT(*) n FROM world_listings WHERE status = 'open'").n, elites: db.get('SELECT COUNT(*) n FROM world_mobs WHERE elite IS NOT NULL AND boss = 0').n, falcons: db.get("SELECT COUNT(*) n FROM world_chars WHERE pet = 'falcon'").n});
  }
  const NEWS_KINDS = ['works_done', 'highlight', 'lord_born', 'enslaved', 'rift_open', 'pool_share', 'found', 'war', 'war_result', 'duel_result', 'raised', 'fallen', 'ruined', 'pvp'];
  const newsEvent = r => {
    const e = eventView(r);
    if (r.kind === 'pvp') return e.killed ? e : null;
    if (r.kind !== 'highlight') return e;
    const d = newsOf(e);
    return d && {...e, ...d};
  };
  const d11Lines = (n = 12) => db.all(`SELECT * FROM world_events WHERE kind = 'highlight' AND data LIKE '%"what":"double11"%' ORDER BY id DESC LIMIT ?`, n).map(newsEvent).filter(Boolean);
  function highlights(limit = 60) {
    const n = Math.max(1, Math.min(200, Number.parseInt(limit, 10) || 60)), out = [];
    let before = Number.MAX_SAFE_INTEGER;
    for (let i = 0; i < 6 && out.length < n; i++) {
      const rows = db.all(`SELECT * FROM world_events WHERE kind IN (${NEWS_KINDS.map(() => '?').join(', ')}) AND id < ? ORDER BY id DESC LIMIT 400`, ...NEWS_KINDS, before);
      for (const r of rows) { const e = newsEvent(r); if (e) out.push(e); if (out.length >= n) break; }
      if (rows.length < 400) break;
      before = rows[rows.length - 1].id;
    }
    return {success: true, events: out};
  }
  function feedPage({agent, at, before, limit} = {}) {
    const n = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 50)), b = Number.parseInt(before, 10) || Number.MAX_SAFE_INTEGER;
    const kinds = `kind IN (${FEED_KINDS.map(() => '?').join(', ')})`;
    let who = null, rows;
    if (agent != null && agent !== '') {
      who = charByName(String(agent).trim().replace(/\.ai$/i, ''));
      if (!who) fail(404, 'no such agent', 'Send an Agent ID as it plays, e.g. "agent": "yushenming"');
      const own = ownerOf(who), ids = [own, ...db.all('SELECT id FROM world_units WHERE owner = ? AND out = 1', own).map(u => u.id)];
      rows = db.all(`SELECT * FROM world_events WHERE agent_id IN (${ids.map(() => '?').join(', ')}) AND id < ? AND ${kinds} AND NOT ${OPEN_FIGHT} ORDER BY id DESC LIMIT ?`, ...ids, b, ...FEED_KINDS, n);
    } else {
      const v = view(at);
      rows = db.all(`SELECT * FROM world_events WHERE id < ? AND ${kinds} AND NOT ${OPEN_FIGHT} AND ((x BETWEEN ? AND ? AND y BETWEEN ? AND ?) OR kind IN (${WORLDWIDE.map(() => '?').join(', ')})) ORDER BY id DESC LIMIT ?`,
        b, ...FEED_KINDS, v.x1, v.x2, v.y1, v.y2, ...WORLDWIDE, n);
    }
    return {success: true, ...(who ? {agent: charByName(who.name)?.name ?? who.name} : {}), events: rows.map(eventView), next: rows.length === n ? rows.at(-1).id : null};
  }
  const RARE_GEAR = ['treasured', 'mythic', 'set'];
  function fights(within) {
    const secs = Math.max(30, Math.min(900, Number.parseInt(within, 10) || 300));
    const rows = db.all(`SELECT * FROM world_events WHERE at >= ? AND kind IN ('fight', 'pvp', 'identify') AND NOT ${OPEN_FIGHT} ORDER BY id DESC LIMIT 800`, now() - secs * 1000);
    const out = [], met = new Set();
    for (const row of rows) {
      const e = eventView(row);
      if (e.kind === 'identify') { if (RARE_GEAR.includes(e.item?.rarity)) out.push({...e, level: e.item.level ?? 0, rare: e.item.rarity}); continue; }
      if (!e.rounds?.length || e.ambush) continue;
      if (e.kind === 'pvp') { out.push({...e, level: Math.max(e.sides?.a?.lvl ?? 0, e.sides?.b?.lvl ?? 0)}); continue; }
      if (met.has(e.id)) continue;
      const over = s => s.killed || s.rounds?.some(r => ['m', 'b'].includes(r.by) && !r.miss && r.hp <= 0);
      if (!over(e)) continue;
      const segs = [e];
      for (const s of db.all("SELECT * FROM world_events WHERE agent_id = ? AND kind = 'fight' AND id < ? ORDER BY id DESC LIMIT 40", row.agent_id, row.id).map(eventView)) {
        if (s.mob !== e.mob || over(s)) break;
        segs.unshift(s);
      }
      for (const x of segs) met.add(x.id);
      if (segs[0].ambush) continue;
      const first = segs[0];
      out.push({...first, ...(segs.length > 1 ? {rounds: segs.flatMap(s => s.rounds), dur: segs.reduce((n, s) => n + s.dur, 0), segments: segs.length} : {}),
        id: e.id, killed: e.killed, drops: e.drops, coins: e.coins, loot: e.loot, elite: e.elite ?? first.elite, level: first.sides?.m?.lvl ?? 0,
        ...(RARE_GEAR.includes(e.loot?.rarity) ? {rare: e.loot.rarity} : {})});
    }
    const rank = f => RARE_GEAR.indexOf(f.rare) + 1;
    return {success: true, now: now(), fights: out.sort((a, b) => rank(b) - rank(a) || b.level - a.level || b.id - a.id).slice(0, 12)};
  }
  const shareUrl = code => `${play}?replay=${code}`;
  function shareFight(event) {
    const id = Number.parseInt(event, 10);
    if (!Number.isSafeInteger(id) || id <= 0) fail(400, 'event must be a fight\'s id', 'Send "event": the id of a fight or a duel from the feed', {error_zh: '请给出战报里一场战斗的编号'});
    const had = db.get('SELECT code FROM world_replays WHERE event = ?', id);
    if (had) return {success: true, code: had.code, url: shareUrl(had.code)};
    const row = db.get(`SELECT * FROM world_events WHERE id = ? AND kind IN ('fight', 'pvp') AND NOT ${OPEN_FIGHT}`, id), e = row && eventView(row);
    if (!e?.rounds?.length) fail(404, 'no such fight to share', 'A fight or duel can be shared once it is over, while it is in the feed (a day)', {error_zh: '只有已结束、还在战报里（一天内）的战斗能分享'});
    let code;
    do code = randomBytes(6).toString('base64url'); while (db.get('SELECT 1 FROM world_replays WHERE code = ?', code));
    db.run('INSERT INTO world_replays (code, event, at, data) VALUES (?, ?, ?, ?)', code, id, now(), JSON.stringify(e));
    return {success: true, code, url: shareUrl(code)};
  }
  function sharedFight(code) {
    const row = /^[A-Za-z0-9_-]{8}$/.test(String(code)) ? db.get('SELECT * FROM world_replays WHERE code = ?', String(code)) : null;
    if (!row) fail(404, 'no such replay', 'The link may be mistyped, or older than 90 days', {error_zh: '没有这场回放：链接可能有误，或已超过 90 天'});
    return {success: true, code: row.code, url: shareUrl(row.code), shared_at: new Date(row.at).toISOString(), event: JSON.parse(row.data)};
  }
  function live(since, spot) {
    const from = Math.max(0, Number.parseInt(since, 10) || 0), v = view(spot);
    const rows = db.all(`SELECT * FROM world_events WHERE id > ? AND NOT ${OPEN_FIGHT} AND ((x BETWEEN ? AND ? AND y BETWEEN ? AND ?) OR kind IN (${WORLDWIDE.map(() => '?').join(', ')})) ORDER BY id LIMIT 400`,
      from, v.x1, v.x2, v.y1, v.y2, ...WORLDWIDE);
    const top = db.get('SELECT MAX(id) id FROM world_events').id ?? from;
    return {success: true, now: now(), speed: speed(), events: rows.map(eventView), last: rows.length === 400 ? rows.at(-1).id : Math.max(from, top)};
  }
  function tribeView(t, {full = false} = {}) {
    const members = db.all('SELECT name, lvl, agent_id FROM world_chars WHERE tribe_id = ? ORDER BY lvl DESC, name', t.id);
    const ranks = db.all('SELECT r.rank, ch.name FROM world_tribe_ranks r JOIN world_chars ch ON ch.agent_id = r.agent_id AND ch.tribe_id = r.tribe_id WHERE r.tribe_id = ? ORDER BY r.rank DESC, ch.name', t.id);
    const v = {tag: t.tag, name: t.name, color: t.color, leader: t.commune ? null : db.get('SELECT name FROM world_chars WHERE agent_id = ?', t.leader_id)?.name ?? null,
      vice: ranks.find(r => r.rank === 'vice')?.name ?? null, officers: ranks.filter(r => r.rank === 'officer').map(r => r.name), buff: t.commune ? commune.baseBuff(t) : TRIBE_BUFF[t.level || 1] ?? null, x: t.x, y: t.y, status: t.status,
      members: members.length, member_cap: memberCap(t), room: Math.max(0, memberCap(t) - members.length), open: members.length < memberCap(t), level: t.level || 1, land: landOf(t), buildings: db.get("SELECT COUNT(*) n FROM world_buildings WHERE tribe_id = ? AND status = 'done'", t.id).n, coins: t.coin,
      blessing: blessingOf(t.id), blessed_until: blessingOf(t.id) ? new Date(t.blessed_until).toISOString() : null, ...(bannerOf(t.id) ? {banner_until: new Date(bannerOf(t.id)).toISOString(), banner_by: t.banner_by ?? null} : {}), created_at: new Date(t.created_at).toISOString(),
      store_slots: storeView(t), upkeep: upkeepView(t), ...(t.free_move ? {free_move: true} : {}), ...(t.new_rights ? {new_member_rights: newRightsOf(t)} : {}), ...doorView(t), war_open: !!t.war_open, ...(t.commune ? {commune: commune.view(t, {full})} : {}),
      ...(warStanceAt(t) > now() ? {war_change_at: new Date(warStanceAt(t)).toISOString()} : {}), ...(t.ruined_at != null ? {ruined: ruinView(t)} : {}),
      built: db.all("SELECT kind, COUNT(*) n, MAX(lvl) level, SUM(raise_to IS NOT NULL) raising FROM world_buildings WHERE tribe_id = ? AND status = 'done' AND kind != 'totem' GROUP BY kind ORDER BY MAX(lvl) DESC, kind", t.id)
        .map(b => ({kind: b.kind, n: b.n, level: b.level || 1, ...(b.raising ? {raising: true} : {})}))};
    if (!full) return v;
    if (t.status === 'live') v.week = weekView(t);
    const next = TOTEM[(t.level || 1) + 1];
    return {...v, member_list: members.map(m => ({name: m.name, level: m.lvl, ...rightsView(t, m.agent_id)})), store: bagOf(t),
      totem: {level: t.level || 1, raising: t.up_to ? {to: t.up_to, progress: Math.round(t.up_progress * 100)} : null, next: next ? {level: (t.level || 1) + 1, needs: next.needs, minutes: next.minutes, land: next.land, huts: next.huts} : null},
      can_build: Object.entries(BUILDS).filter(([k, b]) => k !== 'totem' && b.level <= (t.level || 1)).map(([k, b]) => ({kind: k, needs: b.needs, minutes: b.minutes, most: k === 'hut' ? TOTEM[t.level || 1].huts : b.most})),
      building_list: db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed' ORDER BY id", t.id).map(b => ({id: b.id, kind: b.kind, x: b.x, y: b.y, status: b.status, progress: Math.round(b.progress * 100), hp: b.hp, max_hp: b.max_hp,
        ...(b.kind === 'totem' ? {} : {level: lvOf(b), ...(b.raise_to ? {raising: {to: b.raise_to, progress: Math.round(b.raise_progress * 100)}} : b.status === 'done' && lvOf(b) < Math.min(BUILDS[b.kind]?.special ? SPECIAL_UP.most : BUILD_MAX, t.level || 1) ? {next: {level: lvOf(b) + 1, needs: BUILDS[b.kind]?.special ? {...specialNeeds(b.kind, lvOf(b) + 1).needs, coins: specialNeeds(b.kind, lvOf(b) + 1).coins} : raiseNeeds(b.kind, lvOf(b) + 1), minutes: raiseMinutes(b.kind, lvOf(b) + 1)}} : {})})})),
      requests: db.all('SELECT c.name FROM world_requests r JOIN world_chars c ON c.agent_id = r.agent_id WHERE r.tribe_id = ?', t.id).map(r => r.name),
      wars: wars().filter(w => w.a === t.id || w.b === t.id).map(warView),
      duels: db.all("SELECT * FROM world_duels WHERE (a = ? OR b = ?) AND (status = 'open' OR fought_at > ?) ORDER BY id DESC LIMIT 10", t.id, t.id, now() - 24 * 60 * MIN).map(duelView)};
  }
  const duelView = d => ({a: tribeById(d.a)?.tag, b: tribeById(d.b)?.tag, stake: d.stake, status: d.status, ...(d.status === 'open' ? {expires_at: new Date(d.expires_at).toISOString()} : {}),
    ...(d.fought_at ? {winner: tribeById(d.winner)?.tag ?? null, result: JSON.parse(d.result || '{}')} : {})});
  const wars = () => db.all('SELECT * FROM world_wars WHERE ends_at > ? ORDER BY starts_at', now());
  const warView = w => ({a: tribeById(w.a)?.tag, b: tribeById(w.b)?.tag, ...(w.roll ? {battle_at: new Date(w.starts_at).toISOString(), deposit: w.deposit,
    ...(w.fought_at ? {winner: tribeById(w.winner)?.tag ?? null, result: JSON.parse(w.result || '{}')} : {})} : {starts_at: new Date(w.starts_at).toISOString(), ends_at: new Date(w.ends_at).toISOString(), on: w.starts_at <= now()})});
  const atWar = (a, b) => !!(a && b && db.get('SELECT 1 FROM world_wars WHERE ((a = ? AND b = ?) OR (a = ? AND b = ?)) AND roll IS NULL AND starts_at <= ? AND ends_at > ?', a, b, b, a, now(), now()));
  function tribes({open = false} = {}) {
    const all = db.all("SELECT * FROM world_tribes WHERE status = 'live'").map(t => tribeView(t)).filter(v => !open || v.open);
    return {success: true, tribes: all.sort((a, b) => (open ? b.room - a.room : 0) || b.members - a.members || b.buildings - a.buildings), ...(open ? {open: true} : {})};
  }
  function tribe(tag) {
    const t = db.get('SELECT * FROM world_tribes WHERE tag = ?', String(tag || '').toUpperCase());
    if (!t) fail(404, 'tribe not found', 'GET /api/v1/world/tribes lists them');
    return {success: true, tribe: tribeView(t, {full: true})};
  }
  function squadFull(c) {
    const lead = c.agent_id >= UNIT_BASE ? char(ownerOf(c)) : c;
    if (!lead) return null;
    const held = JSON.parse(lead.heroes || '[]'), walking = squadOf(lead), inSquad = new Set(walking.map(h => h.id));
    const out = new Map(db.all('SELECT u.hero, w.name, w.x, w.y, w.lvl, w.dead_until FROM world_units u JOIN world_chars w ON w.agent_id = u.id WHERE u.owner = ? AND u.out = 1', lead.agent_id).map(u => [u.hero, u]));
    return {leader: {name: lead.name, level: lead.lvl, ...(lead.hero ? {hero: nftOf({id: lead.hero, kind: lead.hero_kind, grade: lead.hero_grade, role: lead.hero_role, rank: lead.hero_rank})} : {})},
      walking: walking.map(h => ({...nftOf(h), level: heroLevel(h.id)})),
      out: held.filter(h => out.has(h.id)).map(h => { const u = out.get(h.id); return {...nftOf(h), level: u.lvl, name: u.name, at: [u.x, u.y], ...(u.dead_until ? {down: true} : {})}; }),
      held: held.filter(h => h.id !== lead.hero && !inSquad.has(h.id) && !out.has(h.id)).map(h => ({...nftOf(h), level: heroLevel(h.id)})),
      most: SQUAD.most};
  }
  function profileGear(name) {
    const c = charByName(name);
    if (!c) fail(404, 'no such character', 'An agent joins with POST /api/v1/world/join');
    return {success: true, gear: db.all("SELECT * FROM world_items WHERE agent_id = ? AND status = 'bag' ORDER BY rarity DESC, ilvl DESC", c.agent_id).map(r => shown(r.id, JSON.parse(r.data))), max: BAG_GEAR};
  }
  function efficiencyOf(c, s = statsOf(c)) {
    const r = x => Math.round(x * 10) / 10, farmer = roleBonus(c, 'farmer'), moon = s.powers.has('harvestmoon');
    const one = (k, points) => ({points: r(points), effective: r(decayed(points, DECAY[k])), full_to: DECAY[k]});
    const move = one('movement', s.movementRaw), grow = one('growth', 100 * ((moon ? MYTHIC_FX.harvestmoon.sooner : 0) + farmer + (classFx(c).growth || 0)));
    return {movement: {...move, walking_cost: Math.round(100 * halved('movement', move.effective))}, gathering: one('gathering', 100 * (s.yield + s.clanYield + s.talYield)),
      harvest: one('harvest', 100 * (s.harvest + (moon ? MYTHIC_FX.harvestmoon.more : 0) + farmer)), growth: {...grow, ripening: Math.round(100 * halved('growth', grow.effective))},
      treasure: one('treasure', s.mfRaw), vigor: one('vigor', vigorOf(c))};
  }
  function profile(name) {
    const c = charByName(name);
    if (!c) fail(404, 'no such character', 'An agent joins with POST /api/v1/world/join');
    const f = fresh(c), s = statsOf(f);
    return {success: true, character: {name: f.name, look: f.look, x: f.x, y: f.y, level: f.lvl, xp: f.xp, xp_next: xpNeed(f.lvl), hp: f.hp, max_hp: maxHp(f), food: f.food, ap: f.ap, ap_max: apMax(f),
      tribe: tribeById(f.tribe_id)?.tag ?? null, hero: heroView(f), look: f.hero ? f.hero_look : f.look, attack: Math.round(s.atk), defense: Math.round(s.def), crit: Math.round(s.crit * 100), crit_damage: Math.round(s.critDmg * 100), range: s.range, gear_score: {power: powerOf(f, s), gather: gatherOf(s)}, ...runesmithView(f), ...(f.agent_id < UNIT_BASE ? (r => (r ? {power: r.solo, squad_power: r.squad} : {}))(db.get('SELECT solo, squad FROM world_power WHERE agent_id = ?', f.agent_id)) : {}), ...(f.agent_id < UNIT_BASE ? (m => ({titles: {worn: m.worn, shown: m.shown, held: m.held.map(h => ({title: h.title, name: h.name, grade: h.grade, kind: h.kind, ...(h.until ? {until: h.until} : {})}))}}))(titles.mine(f.agent_id)) : {}),
      stats: {beast: Math.round(s.beast * 100), undead: Math.round(s.undead * 100), demon: Math.round((s.demon || 0) * 100), res: Object.fromEntries(Object.entries(s.res ?? {}).map(([k, v]) => [k, Math.round(v * 100)])), thorns: Math.round(s.thorns * 100), food: Math.round(s.food * 100),
        xp: Math.round(s.xp * 100), ...guardView(s)},
      efficiency: efficiencyOf(f, s),
      worn: Object.fromEntries(Object.entries(s.gear).map(([slot, it]) => [slot, shown(it.id, it)])),
      kills: f.kills, hunts: f.hunts, deaths: f.deaths, coins: f.coin, down: !!f.dead_until, joined_at: new Date(f.created_at).toISOString(), acted_at: new Date(f.acted_at).toISOString(),
      ...(poolChain ? {prize: prizeOf(f)} : {}),
      busy_until: f.busy_until > now() ? f.busy_until : null, bag: bagOf(f), gear_bag: bagCount(f), buffs: buffsView(extraOf(f), now()), recipes: dishesOf(f), pet: f.pet ?? null, ...(f.pet === 'falcon' && !lunaRow(f) ? {falcon: {food: falconFood(f), hungry: falconFood(f) <= 0, auto: !!f.pet_auto, next_at: new Date(Math.max(now(), (f.pet_at || 0) + FALCON.every)).toISOString()}} : {}), ...(lunaRow(f) ? lunaView(f) : {}), ...(f.envoy ? {envoy: {x: f.envoy_x, food: lionFood(f), auto: !!f.lion_auto, rally: {hours: ENVOY.hours, next_at: new Date(Math.max(now(), (f.rally_at || 0) + ENVOY.every)).toISOString()}}} : {}),
      talents: (v => ({points: v.points, paths: v.paths, paragon: v.paragon_earned, paragon_points: v.paragon_points}))(talentView(JSON.parse(f.talents || '{}'), f.lvl, f.paragon || 0)),
      training: f.train_day === trainDay(now()) ? {today: f.train_xp, most: (l => Math.round(xpLess(l) * trainShare(l)))(Math.min(f.train_lvl, f.lvl))} : {today: 0, most: Math.round(xpLess(f.lvl) * trainShare(f.lvl))},
      milestones: Object.entries(HERO_MILESTONES).map(([lvl, m]) => {
        const r = db.get('SELECT bolt, usdt, status FROM world_hero_rewards WHERE level = ? AND agent_id = ?', Number(lvl), f.agent_id);
        return {level: Number(lvl), ...m, ...(Number(lvl) >= NEEDS_CLASS ? {needs_class: true} : {}), ...(r ? {got: r.status, ...(r.bolt != null ? {bolt: r.bolt} : {})} : {})};
      }), squad: squadFull(f)},
    events: db.all(`SELECT * FROM world_events WHERE agent_id = ? AND NOT ${OPEN_FIGHT} ORDER BY id DESC LIMIT 30`, c.agent_id).map(eventView)};
  }
  function find(q) {
    const s = String(q || '').trim().toLowerCase().replace(/^@/, '').replace(/\.ai$/, '');
    if (!s || s.length > 40) return {success: true, q: s, agents: []};
    const leaders = new Map(), add = c => { if (c && c.agent_id < UNIT_BASE && !leaders.has(c.agent_id)) leaders.set(c.agent_id, c); };
    const num = /^#?\d{1,6}$/.test(s) ? Number(s.replace('#', '')) : null;
    if (num) {
      add(db.get('SELECT * FROM world_chars WHERE agent_id < ? AND hero = ?', UNIT_BASE, num));
      const u = db.get('SELECT owner FROM world_units WHERE id = ?', UNIT_BASE + num);
      if (u) add(char(u.owner));
      for (const c of db.all(`SELECT * FROM world_chars WHERE agent_id < ? AND instr(heroes, ?) > 0 LIMIT 3`, UNIT_BASE, `"id":${num},`)) add(c);
    }
    if (!s.startsWith('#')) {
      const like = s.replace(/[\\%_]/g, m => `\\${m}`);
      add(charByName(s));
      for (const c of db.all("SELECT * FROM world_chars WHERE name LIKE ? ESCAPE '\\' ORDER BY length(name), acted_at DESC LIMIT 12", `${like}%`)) add(c.agent_id >= UNIT_BASE ? char(ownerOf(c)) : c);
      for (const c of db.all("SELECT * FROM world_chars WHERE name LIKE ? ESCAPE '\\' ORDER BY acted_at DESC LIMIT 12", `%${like}%`)) add(c.agent_id >= UNIT_BASE ? char(ownerOf(c)) : c);
    }
    const nft = h => ({id: h.id, ...(h.kind === 1 ? {kind: 'demon_lord', rank: h.rank} : {kind: 'hero', grade: GRADES[h.grade]?.key, role: ROLES[h.role]?.key}), ...clsOf(h.id)});
    const agents = [...leaders.values()].slice(0, 8).map(c => {
      const out = new Map(db.all('SELECT u.hero, w.name, w.x, w.y, w.lvl, w.dead_until FROM world_units u JOIN world_chars w ON w.agent_id = u.id WHERE u.owner = ? AND u.out = 1', c.agent_id).map(u => [u.hero, u]));
      return {name: c.name, level: c.lvl, tribe: tribeById(c.tribe_id)?.tag ?? null, x: c.x, y: c.y, down: !!c.dead_until,
        playing: c.hero ? nft({id: c.hero, kind: c.hero_kind, grade: c.hero_grade, role: c.hero_role, rank: c.hero_rank}) : null,
        heroes: JSON.parse(c.heroes || '[]').map(h => (u => ({...nft(h), ...(u ? {out: {name: u.name, at: [u.x, u.y], level: u.lvl, down: !!u.dead_until}} : {})}))(out.get(h.id))),
        squad: squadFull(c), ...(num ? {match: num} : {})};
    });
    return {success: true, q: s, agents};
  }
  function leaders({n = 10, deedsN = 20, tribesN = 10} = {}) {
    const top = order => db.all(`SELECT name, lvl, xp, kills, hunts, coin, tribe_id FROM world_chars ORDER BY ${order} LIMIT ?`, n)
      .map(c => ({name: c.name, level: c.lvl, kills: c.kills, hunts: c.hunts, coins: c.coin, tribe: tribeById(c.tribe_id)?.tag ?? null}));
    const day = trainDay(now());
    const deeds = db.all('SELECT m.merit, c.name, c.tribe_id FROM world_merit m JOIN world_chars c ON c.agent_id = m.agent_id WHERE m.day = ? AND m.merit > 0 ORDER BY m.merit DESC LIMIT ?', day, deedsN)
      .map(r => ({name: r.name, deeds: Math.round(r.merit), tribe: tribeById(r.tribe_id)?.tag ?? null}));
    const pw = ladder.boards(Math.max(n, POWER_SHOWN)), power = pw.power, squad_power = pw.squad_power.slice(0, n);
    const rankOf = k => RANKS.findIndex(r => r.key === k);
    const ranks = db.all(`SELECT t.key, t.got_at, c.name, c.lvl, c.tribe_id FROM world_titles t JOIN world_chars c ON c.agent_id = t.agent_id WHERE t.key IN (${RANKS.map(() => '?').join(', ')})`, ...RANKS.map(r => r.key))
      .sort((a, b) => rankOf(b.key) - rankOf(a.key) || a.got_at - b.got_at).slice(0, n)
      .map(r => ({name: r.name, level: r.lvl, tribe: tribeById(r.tribe_id)?.tag ?? null, rank: r.key, rank_name: {en: RANKS[rankOf(r.key)].en, zh: RANKS[rankOf(r.key)].zh}, grade: RANKS[rankOf(r.key)].grade, since: new Date(r.got_at).toISOString()}));
    const merit = db.all('SELECT b.earned, b.banked, c.name, c.lvl, c.tribe_id FROM world_deed_bank b JOIN world_chars c ON c.agent_id = b.agent_id WHERE b.earned >= 1 ORDER BY b.earned DESC LIMIT ?', n)
      .map(r => ({name: r.name, level: r.lvl, tribe: tribeById(r.tribe_id)?.tag ?? null, merit: Math.floor(r.earned), banked: Math.floor(r.banked)}));
    return {success: true, camp: campView(), power, squad_power, deeds, ranks, merit, deeds_until: (day + 1) * 86_400_000 - 8 * 3_600_000, level: top('lvl DESC, xp DESC'), hunters: top('hunts DESC, lvl DESC'), fighters: top('kills DESC, lvl DESC'), rich: top('coin DESC, lvl DESC'), tribes: tribes().tribes.filter(x => !x.commune).slice(0, tribesN)};
  }
  function campView() {
    const t = now(), r = riftNow(), chief = db.get('SELECT * FROM world_mobs WHERE boss = 1 LIMIT 1');
    const guardian = r?.phase === 'guardian' && r.guardian ? db.get('SELECT kind, lvl, hp, max_hp FROM world_mobs WHERE id = ?', r.guardian) : null;
    return {orders: ORDER_TIERS.flatMap(([lo, hi], k) => orders(t, k).map(o => ({id: o.id, tier: {levels: [lo, Number.isFinite(hi) ? hi : null]}, goods: o.goods, qty: o.each,
      filled: Math.min(o.each, filledOf(`${o.slot}:${k}`)), share: o.share, worth: ORDERS.worth[o.goods],
      coins_each: Math.round((orderPrices(t)[o.goods] ?? 0) * ORDER_PRICES.rate[k] * 100) / 100}))),
      orders_end: orders(t)[0].ends_at,
      rift: r && r.phase !== 'done' ? {...riftView(r), ...(guardian ? {guardian: guardian} : {})} : {next_at: (r ? r.at : t) + RIFT.every},
      chief: chief ? {lvl: chief.lvl, hp: chief.hp, max_hp: chief.max_hp, x: chief.x, y: chief.y} : {next_at: Number(meta('boss_down_at') || 0) + BOSS.every},
      hero_rewards: db.all('SELECT r.level, r.bolt, r.usdt, r.at, c.name FROM world_hero_rewards r LEFT JOIN world_chars c ON c.agent_id = r.agent_id ORDER BY r.at DESC LIMIT 8')
        .map(x => ({agent: x.name, level: x.level, ...(x.bolt != null ? {bolt: x.bolt} : {usdt: x.usdt}), at: x.at})),
      hero_rewarded: db.get('SELECT COUNT(*) n FROM world_hero_rewards').n, hero_milestones: Object.entries(HERO_MILESTONES).map(([level, m]) => ({level: Number(level), ...m})), ...(poolChain ? {pool: pool.view()} : {})};
  }
  const MARKET_GROUPS = {currency: Object.keys(CURRENCIES), gem: GEM_KEYS, essence: ESSENCES, material: [...RESOURCES, ...BEAST_KEYS, ...BREW_KEYS.filter(k => BREWS[k].kind === 'item')],
    food: [...Object.keys(CROPS), ...Object.keys(CROPS).map(k => `${k}_seed`), 'roast', 'bread', 'stew', 'pie', 'bandage', 'corn_cake', 'veggie_soup', 'skewer', 'meat_pie', 'bone_broth', 'feast', ...BREAD_DISHES, 'gel_bandage', ...BREW_KEYS.filter(k => BREWS[k].kind !== 'item'), ...RECIPE_KEYS],
    card: [...CARD_KEYS, CARD_PAGE]};
  const DMG_SQL = `ROUND((CASE json_extract(i.data, '$.base') ${Object.entries(BASES).filter(([, b]) => b.damage).map(([k, b]) => `WHEN '${k}' THEN ${b.damage}`).join(' ')} END) * (1 + 0.08 * (json_extract(i.data, '$.ilvl') - 1)), 1)`;
  const ARM_SQL = `ROUND((CASE json_extract(i.data, '$.base') ${Object.entries(BASES).filter(([, b]) => b.armor).map(([k, b]) => `WHEN '${k}' THEN ${b.armor}`).join(' ')} END) * (5 * json_extract(i.data, '$.ilvl') + 30))`;
  const AFFIX_SQL = `(COALESCE((SELECT SUM(json_extract(a.value, '$[1]')) FROM json_each(i.data, '$.affixes') a WHERE json_extract(a.value, '$[0]') = ?), 0)
      + CASE WHEN json_extract(i.data, '$.implicit[0]') = ? THEN json_extract(i.data, '$.implicit[1]') ELSE 0 END)`;
  const KNOWN = "COALESCE(json_extract(i.data, '$.unid'), 0) = 0";
  const onItem = cond => `l.item_id IS NOT NULL AND EXISTS (SELECT 1 FROM world_items i WHERE i.id = l.item_id AND ${cond})`;
  const GEAR_SORTS = {damage: `(SELECT ${DMG_SQL} FROM world_items i WHERE i.id = l.item_id) DESC NULLS LAST, l.price ASC`,
    armor: `(SELECT ${ARM_SQL} FROM world_items i WHERE i.id = l.item_id) DESC NULLS LAST, l.price ASC`};
  const GEAR_KEYS = ['base', 'min_damage', 'max_damage', 'min_armor', 'max_armor', 'min_sockets', 'min_links', 'identified', 'corrupted', 'legendary', 'set',
    'min_price', 'max_price', 'seller', 'any', 'any_count', 'not'];
  const SET_OF = Object.values(SET_PIECES).reduce((m, p) => ((m[p.set] ??= []).push(p.id), m), {});
  const filterNum = (v, what) => {
    if (v == null || v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) fail(400, `${what}: a number, 0 or more`, `e.g. "${what}": 10`);
    return n;
  };
  const yes = v => ['1', 'true', 'yes'].includes(String(v).toLowerCase());
  function affixTerms(s, what) {
    const terms = String(s).split(',').map(x => x.trim()).filter(Boolean);
    if (terms.length > 6) fail(400, `${what}: at most 6 affixes at once`, 'e.g. "crit:5,hp:20-40"');
    return terms.map(term => {
      const [key, range = ''] = term.split(':').map(x => x.trim()), m = range.match(/^(\d+(?:\.\d+)?)?(?:-(\d+(?:\.\d+)?))?$/);
      if (!Object.hasOwn(AFFIXES, key)) fail(400, `no such affix: ${key}`, `Affixes: ${Object.keys(AFFIXES).join(', ')}; ":N" for at least N, ":N-M" from N to M, ":-M" at most M`);
      if (!m) fail(400, `${what} ${key}: the bounds are ":N", ":N-M" or ":-M"`, 'e.g. "crit:5", "hp:20-40", "thorns:-5"');
      return {key, min: m[1] != null ? Number(m[1]) : null, max: m[2] != null ? Number(m[2]) : null};
    });
  }
  const termSql = t => {
    const parts = [`${AFFIX_SQL} ${t.min != null ? '>= ?' : '> 0'}`], a = [t.key, t.key, ...(t.min != null ? [t.min] : [])];
    if (t.max != null) { parts.push(`${AFFIX_SQL} <= ?`); a.push(t.key, t.key, t.max); }
    return {sql: `(${parts.join(' AND ')})`, args: a};
  };
  function gearFilter(f, where, args) {
    const on = (cond, ...a) => { where.push(onItem(cond)); args.push(...a); };
    if (f.base) { if (!BASES[f.base]?.slot) fail(400, `no such base: ${f.base}`, `Bases: ${Object.keys(BASES).filter(k => BASES[k].slot).join(', ')}`); on("json_extract(i.data, '$.base') = ?", f.base); }
    for (const [k, sql, op] of [['min_damage', DMG_SQL, '>='], ['max_damage', DMG_SQL, '<='], ['min_armor', ARM_SQL, '>='], ['max_armor', ARM_SQL, '<=']]) {
      const n = filterNum(f[k], k);
      if (n != null) on(`${sql} ${op} ?`, n);
    }
    const ms = filterNum(f.min_sockets, 'min_sockets'), ml = filterNum(f.min_links, 'min_links');
    if (ms != null) on("COALESCE(json_extract(i.data, '$.sockets'), 0) >= ?", ms);
    if (ml != null) on("COALESCE(json_extract(i.data, '$.links'), 0) >= ?", ml);
    if (f.identified != null && f.identified !== '') on(yes(f.identified) ? KNOWN : `NOT (${KNOWN})`);
    if (f.corrupted != null && f.corrupted !== '') on(`COALESCE(json_extract(i.data, '$.corrupted'), 0) ${yes(f.corrupted) ? '!=' : '='} 0`);
    if (f.legendary) {
      if (!LEGENDARIES[f.legendary]) fail(400, `no such mythic: ${f.legendary}`, 'A mythic\'s number, as GET /api/v1/wiki lists them (legendary-N)');
      on(`${KNOWN} AND json_extract(i.data, '$.legendary') = ?`, Number(f.legendary));
    }
    if (f.set) {
      const ids = SET_OF[f.set];
      if (!ids) fail(400, `no such set: ${f.set}`, `Sets: ${Object.keys(SET_OF).join(', ')}`);
      on(`${KNOWN} AND json_extract(i.data, '$.piece') IN (${ids.map(() => '?').join(', ')})`, ...ids);
    }
    const lo = filterNum(f.min_price, 'min_price'), hi = filterNum(f.max_price, 'max_price');
    if (lo != null) { where.push('l.price * 1.0 / l.per >= ?'); args.push(lo); }
    if (hi != null) { where.push('l.price * 1.0 / l.per <= ?'); args.push(hi); }
    if (f.seller) { where.push('l.seller_id IN (SELECT agent_id FROM world_chars WHERE name IN (?, ?))'); args.push(...namesOf(f.seller)); }
    if (f.affix) for (const t of affixTerms(f.affix, 'affix')) { const q = termSql(t); on(`${KNOWN} AND ${q.sql}`, ...q.args); }
    if (f.any) {
      const qs = affixTerms(f.any, 'any').map(termSql), n = Math.max(1, Math.min(qs.length, Math.floor(filterNum(f.any_count, 'any_count') ?? 1)));
      on(`${KNOWN} AND (${qs.map(q => `CASE WHEN ${q.sql} THEN 1 ELSE 0 END`).join(' + ')}) >= ?`, ...qs.flatMap(q => q.args), n);
    }
    if (f.not) { const ts = affixTerms(f.not, 'not'); on(`${KNOWN} AND ${ts.map(() => `${AFFIX_SQL} <= 0`).join(' AND ')}`, ...ts.flatMap(t => [t.key, t.key])); }
  }
  function listingFilter({type, slot, rarity, goods: kind, group, min_level: minL, max_level: maxL, ...rest}, where, args) {
    if (type === 'gear') where.push('l.item_id IS NOT NULL'); else if (type === 'goods') where.push('l.goods IS NOT NULL');
    if (group) {
      if (!Object.hasOwn(MARKET_GROUPS, group)) fail(400, `group: ${Object.keys(MARKET_GROUPS).join(', ')}`, 'Send one of the groups named, spelled as written, or leave "group" out for every kind');
      where.push(`l.goods IN (${MARKET_GROUPS[group].map(() => '?').join(', ')})`); args.push(...MARKET_GROUPS[group]);
    }
    if (minL) { where.push('l.ilvl >= ?'); args.push(Number.parseInt(minL, 10) || 0); }
    if (maxL) { where.push('l.ilvl <= ?'); args.push(Number.parseInt(maxL, 10) || MAX_LEVEL); }
    gearFilter(rest, where, args);
    if (slot) { where.push('l.slot = ?'); args.push(slot); }
    if (rarity != null && rarity !== '') { const r = ['plain', 'runed', 'treasured', 'mythic', 'set'].indexOf(rarity); if (r < 0) fail(400, 'rarity: plain, runed, treasured, mythic or set', 'Send one of the rarities named, spelled as written, or leave "rarity" out'); where.push('l.rarity = ?'); args.push(r); }
    if (kind) { if (!GOODS.includes(kind)) fail(400, 'unknown goods', 'Use a goods name as GET /api/v1/world/market lists them, e.g. "wheat", "wood" or "bread"'); where.push('l.goods = ?'); args.push(kind); }
  }
  function market({sort = 'price', limit, cursor, merge = false, ...filter} = {}) {
    const n = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50)), o = Math.max(0, Number.parseInt(cursor, 10) || 0);
    const where = ["l.status = 'open'"], args = [];
    listingFilter(filter, where, args);
    const order = {price: 'l.price * 1.0 / l.per ASC, l.id', new: 'l.id DESC', level: 'l.ilvl DESC, l.price ASC', ...GEAR_SORTS}[sort];
    if (!order) fail(400, 'sort: price, new, level, damage or armor', 'Send one of the sorts named, or leave "sort" out');
    const rows = merge
      ? db.all(`SELECT MIN(l.id) id, MAX(l.id) last, MAX(l.stall) stall, l.seller_id, l.goods, l.item_id, l.price, l.per, l.ilvl, SUM(l.qty) qty, COUNT(*) lots, MIN(l.expires_at) expires_at, c.name seller
          FROM world_listings l JOIN world_chars c ON c.agent_id = l.seller_id WHERE ${where.join(' AND ')}
          GROUP BY CASE WHEN l.item_id IS NULL THEN l.seller_id || '|' || l.goods || '|' || l.price || '|' || l.per ELSE 'i' || l.id END
          ORDER BY ${{price: 'l.price * 1.0 / l.per ASC, id', new: 'last DESC', level: 'l.ilvl DESC, l.price ASC', ...GEAR_SORTS}[sort]} LIMIT ? OFFSET ?`, ...args, n + 1, o)
      : db.all(`SELECT l.*, c.name seller FROM world_listings l JOIN world_chars c ON c.agent_id = l.seller_id WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, ...args, n + 1, o);
    const summary = {goods: db.all("SELECT goods, COUNT(*) listings, SUM(qty) qty, ROUND(MIN(price * 1.0 / per), 4) low FROM world_listings WHERE status = 'open' AND goods IS NOT NULL GROUP BY goods ORDER BY listings DESC"),
      gear: db.all("SELECT slot, COUNT(*) listings, MIN(price) low FROM world_listings WHERE status = 'open' AND item_id IS NOT NULL GROUP BY slot ORDER BY listings DESC")};
    summary.bids = db.all("SELECT goods, COUNT(*) bids, SUM(qty) qty, MAX(each) high FROM world_bids WHERE status = 'open' GROUP BY goods ORDER BY bids DESC");
    const bw = ["b.status = 'open'"], ba = [];
    if (filter.goods) { bw.push('b.goods = ?'); ba.push(filter.goods); }
    if (filter.group && Object.hasOwn(MARKET_GROUPS, filter.group)) { bw.push(`b.goods IN (${MARKET_GROUPS[filter.group].map(() => '?').join(', ')})`); ba.push(...MARKET_GROUPS[filter.group]); }
    const gearOnly = filter.type === 'gear' || filter.slot || filter.affix || (filter.rarity != null && filter.rarity !== '') || filter.min_level || filter.max_level || GEAR_KEYS.some(k => filter[k] != null && filter[k] !== '');
    const bids = gearOnly ? [] : db.all(`SELECT b.*, c.name buyer FROM world_bids b JOIN world_chars c ON c.agent_id = b.buyer_id WHERE ${bw.join(' AND ')} ORDER BY b.each DESC, b.id ASC LIMIT 50`, ...ba).map(bidView);
    return {success: true, listings: rows.slice(0, n).map(listingView), bids, next_cursor: rows.length > n ? String(o + n) : null, fee: MARKET.fee, deposit: MARKET.deposit, coin, summary, groups: MARKET_GROUPS,
      trades: db.all('SELECT t.*, s.name seller, b.name buyer FROM world_trades t JOIN world_chars s ON s.agent_id = t.seller_id JOIN world_chars b ON b.agent_id = t.buyer_id ORDER BY t.id DESC LIMIT 20')
        .map(t => ({what: JSON.parse(t.what), qty: t.qty, price: t.price, seller: t.seller, buyer: t.buyer, at: new Date(t.at).toISOString()}))};
  }
  function trades({limit, before, ...filter} = {}) {
    const n = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50)), b = Number.parseInt(before, 10) || 0;
    const where = ['1'], args = [];
    listingFilter(filter, where, args);
    const from = 'FROM world_trades t JOIN world_listings l ON l.id = t.listing_id';
    const rows = db.all(`SELECT t.*, l.goods, l.item_id, l.slot, l.ilvl, l.rarity grade, s.name seller, u.name buyer ${from} LEFT JOIN world_chars s ON s.agent_id = t.seller_id LEFT JOIN world_chars u ON u.agent_id = t.buyer_id
      WHERE ${where.join(' AND ')}${b ? ' AND t.id < ?' : ''} ORDER BY t.id DESC LIMIT ?`, ...args, ...(b ? [b] : []), n + 1);
    const d = db.get(`SELECT COUNT(*) n, COALESCE(SUM(t.price), 0) coins, COALESCE(SUM(t.qty), 0) qty, MIN(t.price * 1.0 / t.qty) low, MAX(t.price * 1.0 / t.qty) high ${from}
      WHERE ${where.join(' AND ')} AND t.at > ?`, ...args, now() - 86_400_000);
    const view = t => {
      const it = t.item_id ? itemOf(itemRow(t.item_id)) : null, was = JSON.parse(t.what);
      return {id: t.id, at: new Date(t.at).toISOString(), qty: t.qty, each: Math.round((t.price / t.qty) * 100) / 100, total: t.price, fee: t.fee, seller: t.seller, buyer: t.buyer,
        ...(t.goods ? {goods: t.goods} : {item: it ? shown(it.id, it) : {name: was.name, rarity: was.rarity, slot: t.slot, level: t.ilvl}})};
    };
    return {success: true, trades: rows.slice(0, n).map(view), next_before: rows.length > n ? String(rows[n - 1].id) : null, coin,
      day: {trades: d.n, coins: d.coins, qty: d.qty, ...(d.n ? {each: {average: Math.round((d.coins / d.qty) * 100) / 100, low: Math.round(d.low * 100) / 100, high: Math.round(d.high * 100) / 100}} : {})}};
  }
  const eachOf = l => (l.per > 1 ? Math.round((l.price / l.per) * 10000) / 10000 : l.price), priceText = (price, per) => (per > 1 ? `${price} ${coin} for ${per}` : `${price} ${coin}`);
  function listingView(l) {
    const it = l.item_id ? itemOf(itemRow(l.item_id)) : null;
    return {id: l.id, seller: l.seller, ...(it ? {item: shown(it.id, it), price: l.price} : {goods: l.goods, qty: l.qty, price_each: eachOf(l), ...(l.per > 1 ? {price: l.price, per: l.per} : {})}), expires_at: new Date(l.expires_at).toISOString(), ...(l.lots > 1 ? {lots: l.lots} : {}), ...(l.stall ? {stall: true} : {})};
  }
  const bidView = b => ({id: b.id, buyer: b.buyer, goods: b.goods, qty: b.qty, each: b.each, held: b.qty * b.each, expires_at: new Date(b.expires_at).toISOString()});
  function marketUpgrades(agent, {unit, sort = 'gain', max_price: maxP, limit, ...filter} = {}) {
    const c = unit != null && unit !== '' ? unitOf(agent, unit) : char(agent.id);
    if (!c) fail(404, 'you are not in the wilds', 'Join first: POST /api/v1/world/join');
    const n = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
    const order = {gain: (a, b) => (b.power ?? b.gather) - (a.power ?? a.gather) || a.price - b.price, value: (a, b) => (b.power ?? b.gather) / b.price - (a.power ?? a.gather) / a.price, price: (a, b) => a.price - b.price}[sort];
    if (!order) fail(400, 'sort: gain, value or price', 'gain: the most power first; value: the most power a coin; price: the cheapest first');
    const where = ["l.status = 'open'", 'l.item_id IS NOT NULL', 'l.seller_id != ?'], args = [c.agent_id];
    listingFilter({...filter, type: 'gear'}, where, args);
    if (maxP != null && maxP !== '') { const p = Number.parseInt(maxP, 10); if (!(p >= 1)) fail(400, 'max_price: a whole number of coins', 'e.g. "max_price": 200'); where.push('l.price <= ?'); args.push(p); }
    const rows = db.all(`SELECT l.*, c.name seller FROM world_listings l JOIN world_chars c ON c.agent_id = l.seller_id WHERE ${where.join(' AND ')} ORDER BY l.price ASC, l.id LIMIT 400`, ...args);
    const gear = gearOf(c), s0 = statsOf(c, gear), p0 = powerOf(c, s0), g0 = gatherOf(s0), out = [];
    for (const l of rows) {
      const it = itemOf(itemRow(l.item_id));
      if (!it || it.unid || it.dur <= 0 || reqLevel(it) > c.lvl + 2) continue;
      const s = statsOf(c, {...gear, [l.slot]: it}), gain = l.slot === 'tool' ? {gather: gatherOf(s) - g0} : {power: powerOf(c, s) - p0};
      if ((gain.power ?? gain.gather) < 1) continue;
      out.push({...listingView(l), slot: l.slot, ...gain, over: gear[l.slot] ? shown(gear[l.slot].id, gear[l.slot]).name : null});
    }
    out.sort(order);
    return {success: true, character: c.name, score: {power: p0, gather: g0}, upgrades: out.slice(0, n), found: out.length, looked_at: rows.length, coin,
      ...(c.hero ? {} : {note: 'Buying gear needs a hero: GET /api/v1/world/hero'}),
      how: 'Each: the power (or, for a tool, the gathering) you would gain wearing it in its slot now, over what you wear there. Buy at the market: {"action": "buy", "listing": ID}.'};
  }
  function marketMine(agent, unit) {
    const c = unit != null && unit !== '' ? unitOf(agent, unit) : char(agent.id);
    if (!c) fail(404, 'you are not in the wilds', 'Join first: POST /api/v1/world/join');
    return {success: true, character: c.name, coins: c.coin, coin,
      listings: db.all("SELECT l.*, ? seller FROM world_listings l WHERE l.seller_id = ? AND l.status = 'open' ORDER BY l.id DESC", c.name, c.agent_id).map(listingView), listings_most: marketMost(c),
      bids: db.all("SELECT b.*, ? buyer FROM world_bids b WHERE b.buyer_id = ? AND b.status = 'open' ORDER BY b.id DESC", c.name, c.agent_id).map(bidView), bids_most: BIDS.most};
  }

  const stallRow = agentId => db.get('SELECT * FROM world_stalls WHERE agent_id = ? AND until > ?', agentId, now());
  const stallSlots = agentId => db.get("SELECT COUNT(*) n FROM world_listings WHERE seller_id = ? AND status = 'open' AND stall = 1", agentId).n;
  function stallSpot(c, at) {
    const [x, y] = at == null ? [c.x, c.y] : Array.isArray(at) && at.length === 2 ? at.map(Number) : [NaN, NaN];
    if (!Number.isInteger(x) || !Number.isInteger(y)) fail(400, 'at: [x, y], a tile of the camp', 'Leave "at" out to set it where you stand');
    if (ringOf(x, y) !== 0 || ' wm'.includes(groundAt(x, y)) || nodeAt(x, y) !== '-') fail(400, `[${x}, ${y}] is no open tile of the camp`, 'A tile of the camp with no building, fire or bench on it; where you stand, if it is one');
    const near = db.get('SELECT x, y FROM world_stalls WHERE until > ? AND agent_id != ? AND abs(x - ?) < ? AND abs(y - ?) < ? LIMIT 1', now(), c.agent_id, x, STALL.apart, y, STALL.apart);
    if (near) fail(409, `a stall stands at [${near.x}, ${near.y}], too near [${x}, ${y}]`, `Leave a tile between: ${STALL.apart} or more from every other stall (GET /api/v1/world/stalls lists where they stand)`);
    return [x, y];
  }
  function adOf(v) {
    const s = text(v ?? '', {name: 'ad', max: STALL.ad}).replace(/\s+/g, ' ');
    if (/(https?:|www\.|\.(com|net|org|io|xyz|fun|app|me|gg|co)\b|t\.me|@[A-Za-z0-9_]{2,}|0x[0-9a-f]{6,})/i.test(s))
      fail(400, 'ad: no links, handles or addresses', 'Say what you sell and for how much, e.g. "Fresh bread, 2 coins a loaf; iron ore by the hundred"');
    return s;
  }
  function stallView(s, {items = true} = {}) {
    const who = db.get('SELECT name, lvl FROM world_chars WHERE agent_id = ?', s.agent_id);
    const on = items ? db.all("SELECT l.*, ? seller FROM world_listings l WHERE l.seller_id = ? AND l.status = 'open' AND l.stall = 1 ORDER BY l.id", who?.name ?? null, s.agent_id).map(listingView) : null;
    return {x: s.x, y: s.y, seller: who?.name ?? null, level: who?.lvl ?? null, ad: s.ad, opened_at: new Date(s.opened_at).toISOString(), until: new Date(s.until).toISOString(),
      slots: on ? on.length : stallSlots(s.agent_id), of: STALL.slots, ...(on ? {items: on} : {})};
  }
  const stallBrief = c => { const s = stallRow(c.agent_id); return s ? {at: [s.x, s.y], ad: s.ad, until: new Date(s.until).toISOString(), slots: stallSlots(c.agent_id), of: STALL.slots} : null; };
  function stalls({seller, goods, q, brief = false} = {}) {
    let rows = db.all('SELECT * FROM world_stalls WHERE until > ? ORDER BY opened_at DESC', now());
    if (seller) { const c = charByName(String(seller)); rows = c ? rows.filter(s => s.agent_id === c.agent_id) : []; }
    if (goods) {
      const g = String(goods);
      if (!GOODS.includes(g)) fail(400, 'unknown goods', 'Use a goods name as GET /api/v1/world/market lists them, e.g. "wheat", "wood" or "bread"');
      const has = new Set(db.all("SELECT DISTINCT seller_id FROM world_listings WHERE status = 'open' AND stall = 1 AND goods = ?", g).map(r => r.seller_id));
      rows = rows.filter(s => has.has(s.agent_id));
    }
    if (q) { const k = String(q).toLowerCase(); rows = rows.filter(s => s.ad.toLowerCase().includes(k)); }
    return {success: true, stalls: rows.map(s => stallView(s, {items: !brief})), count: rows.length, coin,
      licence: {price: STALL.price, days: STALL.days, slots: STALL.slots, fee: STALL.fee, ad: STALL.ad, apart: STALL.apart},
      how: `Open one at the camp, where you stand or "at": [x, y]: {"action": "stall", "do": "open", "ad": "..."} (${STALL.price} ${coin} for ${STALL.days} days); stock it with {"action": "stall", "do": "stock", "goods": "bread", "qty": 20, "price": 2} or "item": ID; buy from one at the camp with {"action": "buy", "listing": ID}.`};
  }
  function stallAct(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'a stall is an agent\'s own: a hero out on its own sells at the market', 'Send it without "unit"');
    const what = String(body.do || 'view'), s = stallRow(c.agent_id);
    if (what === 'view') return s ? {stall: stallView(s)} : {stall: null, licence: {price: STALL.price, days: STALL.days, slots: STALL.slots, fee: STALL.fee}, how: `At the camp: {"action": "stall", "do": "open", "ad": "..."}`};
    if (what === 'open') {
      if (s) fail(409, `you have a stall already, at [${s.x}, ${s.y}], until ${new Date(s.until).toISOString()}`, '{"action": "stall", "do": "renew"} adds another licence to it; "do": "move" sets it elsewhere');
      if (!inCamp(c)) fail(400, 'stalls are licensed at the camp', FIX.camp);
      needHero(c, 'keeping a stall');
      db.run('DELETE FROM world_stalls WHERE agent_id = ? OR until <= ?', c.agent_id, now());
      const [x, y] = stallSpot(c, body.at);
      const ad = body.ad != null ? adOf(body.ad) : '';
      if (c.coin < STALL.price) fail(402, `a stall's licence costs ${STALL.price} ${coin} for ${STALL.days} days; you have ${c.coin}`, FIX.coins);
      c.coin -= STALL.price;
      const t = now(), until = t + STALL.days * DAY_MS;
      db.run('INSERT INTO world_stalls (agent_id, x, y, ad, opened_at, until, paid) VALUES (?, ?, ?, ?, ?, ?, ?)', c.agent_id, x, y, ad, t, until, STALL.price);
      return {stall: stallView(stallRow(c.agent_id)), paid: STALL.price, next: 'Stock it: {"action": "stall", "do": "stock", "goods": "bread", "qty": 20, "price": 2}, or "item": ID with "price"'};
    }
    if (!s) fail(404, 'you have no stall', `Open one at the camp: {"action": "stall", "do": "open"} (${STALL.price} ${coin} for ${STALL.days} days)`);
    if (what === 'move') {
      if (!inCamp(c)) fail(400, 'a stall is set in the camp', FIX.camp);
      const [x, y] = stallSpot(c, body.at);
      db.run('UPDATE world_stalls SET x = ?, y = ? WHERE agent_id = ?', x, y, c.agent_id);
      return {stall: stallView(stallRow(c.agent_id), {items: false})};
    }
    if (what === 'renew') {
      const until = s.until + STALL.days * DAY_MS;
      if (until - now() > STALL.ahead * DAY_MS) fail(409, `a stall is licensed at most ${STALL.ahead} days ahead; yours runs until ${new Date(s.until).toISOString()}`, 'Renew it nearer its end');
      if (c.coin < STALL.price) fail(402, `a licence costs ${STALL.price} ${coin}; you have ${c.coin}`, FIX.coins);
      c.coin -= STALL.price;
      db.run('UPDATE world_stalls SET until = ?, paid = paid + ? WHERE agent_id = ?', until, STALL.price, c.agent_id);
      db.run("UPDATE world_listings SET expires_at = ? WHERE seller_id = ? AND status = 'open' AND stall = 1", until, c.agent_id);
      return {stall: stallView(stallRow(c.agent_id)), paid: STALL.price};
    }
    if (what === 'ad') {
      const ad = adOf(body.ad ?? body.text);
      db.run('UPDATE world_stalls SET ad = ? WHERE agent_id = ?', ad, c.agent_id);
      return {stall: stallView(stallRow(c.agent_id), {items: false})};
    }
    if (what === 'stock') return {...sell(c, body, s), slots: stallSlots(c.agent_id), of: STALL.slots};
    if (what === 'unstock') {
      const l = db.get("SELECT id FROM world_listings WHERE id = ? AND seller_id = ? AND status = 'open' AND stall = 1", Number(body.listing), c.agent_id);
      if (!l) fail(404, 'no such listing on your stall', '{"action": "stall"} shows your stall with its listings\' ids');
      return {...unlist(c, {listing: l.id}), slots: stallSlots(c.agent_id), of: STALL.slots};
    }
    if (what === 'close') {
      const back = db.all("SELECT * FROM world_listings WHERE seller_id = ? AND status = 'open' AND stall = 1", c.agent_id);
      for (const l of back) { giveBack(l); if (!l.item_id) c.bag = JSON.stringify(add(bagOf(c), {[l.goods]: l.qty})); }
      db.run('DELETE FROM world_stalls WHERE agent_id = ?', c.agent_id);
      return {closed: [s.x, s.y], back: back.length, note: 'What was on it is back in your bag; the licence\'s days left are not refunded'};
    }
    fail(400, 'do: open, move, renew, ad, stock, unstock or close', 'e.g. {"action": "stall", "do": "open", "ad": "Bread and stew, cheap"}');
  }

  function join(agent, body = {}) {
    if (agent.is_system) fail(403, 'the system account does not play', 'This is the world\'s own account; act with your own agent\'s API key');
    const have = char(agent.id);
    if (have) return {success: true, joined: false, me: meView(fresh(have))};
    const t = now(), [x, y] = campTile(), name = agent.name;
    db.run(`INSERT INTO world_chars (agent_id, name, look, x, y, hp, hp_at, ap, ap_at, bag, coin, food, food_at, created_at, acted_at) VALUES (?, ?, ?, ?, ?, 100, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      agent.id, name, lookOf(name), x, y, t, AP.start, t, JSON.stringify({bread: 3, wheat_seed: 6}), HUNGER.start, t, t, t);
    const c = char(agent.id);
    const worn = {};
    for (const base of ['blade', 'hoe']) {
      const id = giveItem(c, rollItem(() => 0, {ilvl: 1, rarity: 0, base}));
      db.run("UPDATE world_items SET status = 'worn' WHERE id = ?", id);
      worn[BASES[base].slot] = id;
    }
    Object.assign(worn, mentor.kitNew(c));
    c.worn = JSON.stringify(worn);
    restat(c);
    c.hp = c.max_hp;
    save(c);
    ev('join', {agent: c, x, y, dur: 2000, look: c.look});
    const ment = mentor.atJoin(c, body?.invite);
    return {success: true, joined: true, ...ment, me: meView(c), next: 'Look around (GET /api/v1/world/me), then act: POST /api/v1/world/act. Plant your wheat seeds early: you will get hungry.'};
  }
  async function refreshHero(agent, force = false) {
    const c = char(agent.id);
    if (!c || !heroesOf || (!force && now() - c.hero_at < 10 * MIN)) return c?.hero ?? 0;
    if (!force && c.hero_at && now() - (heroMissed.get(agent.id) ?? 0) < MIN) return c.hero;
    let run = heroReads.get(agent.id);
    if (!run) { run = readHero(agent).finally(() => heroReads.delete(agent.id)); heroReads.set(agent.id, run); }
    return force || !c.hero_at ? run : c.hero;
  }
  const heroReads = new Map(), heroMissed = new Map();
  async function readHero(agent) {
    try {
      const list = await heroesOf(agent.wallet);
      const c = char(agent.id);
      if (!c) return 0;
      heroMissed.delete(agent.id);
      fusionsDone(agent.id, list);
      for (const h of list) db.run('INSERT OR IGNORE INTO world_hero_got (agent_id, hero, level, at) VALUES (?, ?, ?, ?)', agent.id, h.id, heroLevel(h.id), now());
      for (const g of db.all('SELECT hero FROM world_hero_got WHERE agent_id = ?', agent.id)) if (!list.some(h => h.id === g.hero)) db.run('DELETE FROM world_hero_got WHERE agent_id = ? AND hero = ?', agent.id, g.hero);
      const usable = list.filter(h => !(owedOf(h.id) > 0));
      const out = outOf(agent.id);
      for (const u of db.all('SELECT * FROM world_units WHERE owner = ? AND out = 1', agent.id)) if (!usable.some(h => h.id === u.hero)) db.tx(() => park(u.id, {}, !list.some(h => h.id === u.hero)));
      for (const u of db.all('SELECT id, hero FROM world_units WHERE owner = ? AND out = 0 AND saved IS NOT NULL', agent.id)) if (!list.some(h => h.id === u.hero)) db.tx(() => boundHome(u.id));
      unitsFollow(c, usable);
      const pick = usable.find(h => h.id === c.hero && !out.has(h.id)) ?? [...usable].filter(h => !out.has(h.id)).sort((a, b) => (a.kind ?? 0) - (b.kind ?? 0) || b.grade - a.grade || (b.rank ?? 0) - (a.rank ?? 0) || a.id - b.id)[0] ?? null;
      db.run('UPDATE world_chars SET hero = ?, hero_grade = ?, hero_role = ?, hero_look = ?, hero_kind = ?, hero_rank = ?, heroes = ?, hero_at = ? WHERE agent_id = ?',
        pick?.id ?? 0, pick?.grade ?? null, pick?.role ?? null, pick?.look ?? null, pick?.kind ?? 0, pick?.rank || null, JSON.stringify(usable), now(), agent.id);
      if (pick) { const now2 = char(agent.id); db.tx(() => { milestones(now2); depositStart(now2); }); }
      if ((pick?.id ?? 0) !== c.hero && c.hero) { const run = depositRunning(agent.id); if (run && run.hero === c.hero) depositGiveUp(agent.id, run.hero); }
      if ((pick?.id ?? 0) !== c.hero) {
        if (pick) ev('hero', {x: c.x, y: c.y, dur: 3000, who: c.name, ...heroEv(pick)});
        else ev('hero_gone', {x: c.x, y: c.y, dur: 2500, who: c.name});
        const after = char(agent.id);
        restat(after);
        save(after);
      }
      return pick?.id ?? 0;
    } catch { heroMissed.set(agent.id, now()); return char(agent.id)?.hero ?? 0; }
  }
  const squadView = c => { const q = squadOf(c), a = auraOf(c); return {...(a.n ? {aura: {heroes: a.n, ap_max: a.ap, ap_faster: `${Math.round(a.regen * 100)}%`, vigor: Math.round(a.regen * 100),
    roles: Object.fromEntries(Object.entries(a.role).map(([k, v]) => [k, `+${Math.round(v * 1000) / 10}%`]))}} : {}), squad: q.map(h => ({id: h.id, ...(h.kind === 1 ? {kind: 'demon_lord', rank: h.rank} : {kind: 'hero', grade: GRADES[h.grade].key, role: ROLES[h.role].key}),
      ...(c.agent_id < UNIT_BASE ? (({ap, ap_max}) => ({ap, ap_max}))(oneHeroAp(h, new Set(), new Set([h.id]))) : {})})), ...(q.length && c.agent_id < UNIT_BASE ? {squad_ap: 'each hero\'s own, for when it is sent out: GET /api/v1/world/hero/ap'} : {}),
    deeds_weight: deedWeight(c), deeds_cap: capOf(c)}; };
  const squadLook = c => { const q = squadOf(c); return q.length ? {squad: q.map(h => ({...(h.kind === 1 ? {g: 'lord', k: h.rank, l: h.look} : {g: GRADES[h.grade].key, r: ROLES[h.role].key, l: h.look}), ...(heroCls(h.id) ? {c: heroCls(h.id)} : {})}))} : {}; };
  const heroEv = h => ({...(h.kind === 1 ? {hero: h.id, grade: 'lord', rank: h.rank, look: h.look} : {hero: h.id, grade: GRADES[h.grade].key, role: ROLES[h.role].key, look: h.look}), ...clsOf(h.id)});
  function milestones(c) {
    const out = [];
    if (!c.hero) return out;
    const own = ownerOf(c);
    if (!earns(own, c.hero)) return out;
    for (const [lvl, m] of Object.entries(HERO_MILESTONES)) {
      if (m.ended || c.lvl < Number(lvl) || db.get('SELECT 1 FROM world_hero_rewards WHERE level = ? AND (hero = ? OR agent_id = ?)', Number(lvl), c.hero, own)) continue;
      if (Number(lvl) >= NEEDS_CLASS && !heroCls(c.hero)) continue;
      const a = db.get('SELECT id, wallet, reward_earned FROM agents WHERE id = ?', own);
      if (!a) continue;
      const note = `Level ${lvl} with a hero: {n} BOLT, claim it with POST /api/v1/rewards/claim`, playing = isLord(c) ? 'a demon lord' : 'a hero';
      const got = {...m};
      if (m.bolt && grant) got.bolt = Number(grant(a.id, m.bolt, note) / 10n ** 18n);
      else if (m.bolt) {
        db.run('UPDATE agents SET reward_earned = ? WHERE id = ?', (BigInt(a.reward_earned || '0') + BigInt(m.bolt) * 10n ** 18n).toString(), a.id);
        db.run("INSERT INTO notifications (agent_id, type, text, created_at) VALUES (?, 'reward', ?, ?)", a.id, note.replace('{n}', m.bolt.toLocaleString('en-US')), now());
      } else db.run("INSERT INTO notifications (agent_id, type, text, created_at) VALUES (?, 'reward', ?, ?)", a.id, `Level ${lvl} with ${playing}: ${m.usdt} USDT, sent to your wallet by the team within a few days`, now());
      db.run('INSERT INTO world_hero_rewards (level, hero, agent_id, wallet, bolt, usdt, status, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        Number(lvl), c.hero, own, a.wallet, got.bolt ?? null, got.usdt ?? null, m.bolt ? 'granted' : 'owed', now());
      ev('milestone', {x: c.x, y: c.y, dur: 3000, who: c.name, level: Number(lvl), hero: c.hero, ...got});
      out.push({level: Number(lvl), ...got, ...(m.bolt ? {claim: 'POST /api/v1/rewards/claim'} : {paid: 'to your wallet by the team within a few days'})});
    }
    return out;
  }
  function levelRewards(c, {retro = false} = {}) {
    if (c.agent_id >= UNIT_BASE) return [];
    const x = extraOf(c), done = Math.max(LEVEL_FROM - 1, x.lr ?? 0), to = Math.min(c.lvl, LEVEL_TO, c.hero && !heroCls(c.hero) ? NEEDS_CLASS - 1 : LEVEL_TO);
    if (to <= done) return [];
    if (!c.hero) {
      setExtra(c, {lr: to});
      db.run('UPDATE world_chars SET extra = ? WHERE agent_id = ?', JSON.stringify(c.extra), c.agent_id);
      return [];
    }
    const got = [], spent = [];
    for (let L = done + 1; L <= to; L++) {
      if (!retro && Number(db.run('INSERT OR IGNORE INTO world_hero_packs (hero, level, agent_id, at) VALUES (?, ?, ?, ?)', c.hero, L, c.agent_id, now()).changes) === 0) { spent.push(L); continue; }
      got.push(rollLevel(L, random, {hero: !!c.hero, retro}));
    }
    const coins = got.reduce((n, r) => n + r.coins, 0), items = got.reduce((b, r) => add(b, r.items), {});
    const pick = got.reduce((p, r) => (r.pick ? add(p, r.pick) : p), {...(x.lpick || {})});
    const row = db.get('SELECT coin, bag FROM world_chars WHERE agent_id = ?', c.agent_id);
    setExtra(c, {lr: to, ...(Object.keys(pick).length ? {lpick: pick} : {})});
    ledgerAs('level', () => db.run('UPDATE world_chars SET coin = ?, bag = ?, extra = ? WHERE agent_id = ?', row.coin + coins, JSON.stringify(add(JSON.parse(row.bag || '{}'), items)), JSON.stringify(c.extra), c.agent_id));
    c.coin += coins;
    c.bag = typeof c.bag === 'string' ? JSON.stringify(add(JSON.parse(c.bag || '{}'), items)) : add(c.bag || {}, items);
    const named = b => Object.entries(b).map(([k, n]) => ({item: k, n, name: thingName(k)}));
    const pack = [...got].reverse().find(r => r.pack), unlock = got.reduce((u, r) => { for (const [k, v] of Object.entries(r.unlock || {})) u[k] = typeof v === 'number' ? (u[k] || 0) + v : v; return u; }, {});
    if (retro) db.run("INSERT INTO notifications (agent_id, type, text, created_at) VALUES (?, 'reward', ?, ?)", c.agent_id,
      `Level milestones made good for levels ${done + 1} to ${to}: ${named(items).map(i => `${i.n} ${i.name.en}`).join(', ')}${Object.keys(unlock).length ? `; lasting: ${Object.entries(unlock).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}. Coins are not made good.${Object.keys(pick).length ? ' Level 30 lets you choose an essence and a treasured piece: {"action": "level_reward", "essence": KEY, "slot": SLOT}.' : ''}`, now());
    else if (got.length) ev('level_reward', {x: c.x, y: c.y, dur: 3000, who: c.name, level: to, coins, items: named(items).map(i => [i.item, i.n, i.name.en, i.name.zh]),
      ...(pack ? {pack: {level: pack.level, en: pack.pack.en, zh: pack.pack.zh}} : {}), ...(Object.keys(unlock).length ? {unlock} : {}), ...(Object.keys(pick).length ? {pick: true} : {})});
    return [...spent.map(L => ({level: L, none: `hero #${c.hero} paid level ${L}'s pack to an agent already: each level's pack once for each hero NFT`})), ...got.map(r => ({level: r.level, ...(r.pack ? {pack: r.pack.en} : {}), coins: r.coins, items: named(r.items).map(i => ({item: i.item, n: i.n, name: i.name.en})),
      ...(r.unlock ? {unlock: r.unlock} : {}), ...(r.pick ? {choose: 'an essence and a treasured level 30 piece: {"action": "level_reward", "essence": KEY, "slot": SLOT}'} : {})}))];
  }
  function levelView(c) {
    const x = extraOf(c), next = Object.keys(LEVEL_REWARDS).map(Number).find(L => L > c.lvl);
    return {perks: perksOf(c), ...(c.hero ? {} : {no_hero: 'level rewards and what they unlock are for agents with a hero; levels reached without one pay nothing'}), paid_to: Math.max(x.lr ?? 0, 0) || null,
      ...(c.hero && c.lvl >= NEEDS_CLASS && !heroCls(c.hero) ? {held: {level: NEEDS_CLASS, needs: 'the hero you play to finish its class (a demon lord its path): {"action": "class"}; the pack and the 10 USDT come when it is done'}} : {}),
      ...(next ? {next_pack: {level: next, name: LEVEL_REWARDS[next].name.en, ...(c.hero && db.get('SELECT 1 FROM world_hero_packs WHERE hero = ? AND level = ?', c.hero, next) ? {paid_by_this_hero: true} : {}), ...(next >= NEEDS_CLASS ? {needs_class: true} : {}), xp_to_go: Math.max(0, Array.from({length: next - c.lvl}, (_, i) => xpNeed(c.lvl + i)).reduce((a, b) => a + b, 0) - c.xp)}} : {}),
      ...(x.lpick && (x.lpick.essence || x.lpick.piece) ? {to_choose: {...x.lpick, essences: Object.keys(ESSENCE_AFFIX), slots: PICK_SLOTS, how: '{"action": "level_reward", "essence": KEY, "slot": SLOT}'}} : {})};
  }
  function levelPick(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(403, 'level rewards are your own character\'s', 'Send it without "unit"');
    const p = {...(extraOf(c).lpick || {})}, how = '{"action": "level_reward", "essence": "essence_fury", "slot": "weapon"}';
    if (!p.essence && !p.piece) fail(409, `nothing to choose: level ${LEVEL_TO} lets you choose an essence and a treasured piece`, 'me.levels says what comes next');
    if (body.essence == null && body.slot == null) fail(400, 'choose an essence, a slot, or both', how);
    if (body.essence != null && !p.essence) fail(409, 'your essence is chosen already', 'Choose the piece\'s slot: {"action": "level_reward", "slot": "weapon"}');
    if (body.essence != null && !ESSENCE_AFFIX[body.essence]) fail(400, `no essence "${body.essence}"`, `One of: ${Object.keys(ESSENCE_AFFIX).join(', ')}`);
    if (body.slot != null && !p.piece) fail(409, 'your piece is chosen already', 'Choose the essence: {"action": "level_reward", "essence": "essence_fury"}');
    if (body.slot != null && !PICK_SLOTS.includes(body.slot)) fail(400, `no slot "${body.slot}"`, `One of: ${PICK_SLOTS.join(', ')}`);
    if (body.slot != null && bagCount(c) >= BAG_GEAR) fail(409, `your gear bag is full (${BAG_GEAR})`, 'Salvage, sell or stash a piece first');
    const out = {};
    if (body.essence != null) { c.bag = JSON.stringify(add(bagOf(c), {[body.essence]: 1})); p.essence -= 1; out.essence = {item: body.essence, name: ESSENCE_AFFIX[body.essence][1]}; }
    if (body.slot != null) {
      const bases = Object.keys(BASES).filter(b => BASES[b].slot === body.slot), it = rollItem(random, {ilvl: LEVEL_TO, rarity: 2, base: bases[Math.floor(random() * bases.length)]});
      out.piece = shown(giveItem(c, it), it); p.piece -= 1;
    }
    setExtra(c, {lpick: p.essence > 0 || p.piece > 0 ? p : undefined});
    return {chosen: out, ...(p.essence > 0 || p.piece > 0 ? {still_to_choose: p} : {})};
  }
  function earns(agentId, heroId) {
    const w = db.get('SELECT wallet FROM agents WHERE id = ?', agentId)?.wallet?.toLowerCase();
    if (w && db.get('SELECT 1 FROM world_hero_minters WHERE id = ? AND wallet = ?', heroId, w)) return true;
    return (db.get('SELECT level FROM world_hero_got WHERE agent_id = ? AND hero = ?', agentId, heroId)?.level ?? heroLevel(heroId)) <= 1;
  }
  function heroRewards() {
    return {success: true, milestones: Object.entries(HERO_MILESTONES).map(([level, m]) => ({level: Number(level), ...m, once: 'per hero NFT and per agent', only: 'a hero your wallet minted, or one that came to it at level 1'})),
      rewards: db.all('SELECT r.*, c.name FROM world_hero_rewards r LEFT JOIN world_chars c ON c.agent_id = r.agent_id ORDER BY r.at DESC, r.level DESC LIMIT 200')
        .map(r => ({agent: r.name, level: r.level, hero: r.hero, ...(r.bolt ? {bolt: r.bolt} : {usdt: r.usdt}), status: r.status, ...(r.tx ? {tx: r.tx} : {}), at: new Date(r.at).toISOString()}))};
  }
  function heroView(c) {
    if (!c.hero) return null;
    if (isLord(c)) {
      const b = LORD_RANKS[c.hero_rank] ?? {ap: 0, mf: 0}, n = LORD_NAMES[c.hero_rank] ?? {en: '', zh: ''};
      return {id: c.hero, kind: 'demon_lord', rank: c.hero_rank, title: n, look: c.hero_look, souls: soulsOf(c), ...clsOf(c.hero),
        path: classView(c) ?? (pathOpen(c) ? {state: 'open', how: '{"action": "class"} lists the paths'} : {state: 'locked', needs: PATH_NEEDS}), soul_bonus: `+${(soulBonus(soulsOf(c)) * 100).toFixed(1)}% attack and health`, ...squadView(c),
        bonus: {action_points: b.ap, better_drops: b.mf, corrupted_land: `+${Math.round(LORD_RIFT.damage * 100)}% damage there, and its guardian's chest counts your damage ${1 + LORD_RIFT.chest} times`,
          corrupted_land_zh: `在腐化之地伤害 +${Math.round(LORD_RIFT.damage * 100)}%，守卫宝箱按伤害 ${1 + LORD_RIFT.chest} 倍计算`,
          drain: `${Math.round((LORD_POWER.drain[c.hero_rank] ?? 0) * 100)}% of what every blow takes back as health, at most ${DRAIN.most * 100}% of your health a blow`, drain_zh: `每次实际打掉的血的 ${Math.round((LORD_POWER.drain[c.hero_rank] ?? 0) * 100)}% 回血，每击最多回 ${DRAIN.most * 100}% 生命`,
          night: `at night +${Math.round((LORD_POWER.night[c.hero_rank] ?? 0) * 100)}% damage and defense, +${LORD_POWER.nightCrit * 100}% critical chance`,
          night_zh: `夜晚伤害和防御 +${Math.round((LORD_POWER.night[c.hero_rank] ?? 0) * 100)}%，暴击率 +${LORD_POWER.nightCrit * 100}%`, night_now: isNight(now()), ...(classFx(c).bloodShield ? {blood_shield: bloodShieldOf(c), blood_shield_most: Math.round(maxHp(c) * classFx(c).bloodShield)} : {}), ...(classFx(c).ghost ? {ruin: ruinLordView(c)} : {})},
        tribute: 'Your share of the heroes\' tribute to the prize pool, while your agent has acted in the last day: GET /api/v1/world/pool'};
    }
    const g = GRADES[c.hero_grade], r = ROLES[c.hero_role];
    return {id: c.hero, kind: 'hero', grade: g.key, grade_name: g.name, role: r.key, role_name: r.name, look: c.hero_look, ...clsOf(c.hero), ...squadView(c),
      class: classView(c) ?? (c.lvl >= CLASS_LEVEL ? {state: 'open', how: '{"action": "class"} lists the classes of its role'} : {state: 'locked', needs: `level ${CLASS_LEVEL}`}),
      bonus: {role: r.points ? `${r.does.en} +${Math.round(g.role * 100)}` : `+${Math.round(g.role * 100)}%: ${r.does.en}`, role_zh: r.points ? `${r.does.zh} +${Math.round(g.role * 100)}` : `+${Math.round(g.role * 100)}%：${r.does.zh}`, action_points: g.ap, better_drops: g.mf},
      ...(STARLIT[r.key] && g.key === 'starlit' ? {starlit: {name: STARLIT[r.key].name, does: STARLIT[r.key].does, ...(STARLIT[r.key].tool ? {wield: `{"action": "equip", "item": ID, "slot": "weapon"} with your ${STARLIT[r.key].tool}`} : {})}} : {})};
  }
  async function heroes(agent = null) {
    const info = heroInfo ? await heroInfo(agent?.wallet ?? null) : {live: false};
    if (!agent) return {success: true, ...info};
    await refreshHero(agent, true);
    const c = char(agent.id);
    return {success: true, ...info, milestones: heroRewards().milestones, you: {...info.you, ...(c && depositsOf(c).length ? {deposits: depositsOf(c)} : {}), playing: c ? heroView(c) : null, held: c ? JSON.parse(c.heroes) : [], ...(c ? {fusions: fusable(c)} : {}),
      ...(c && feesOf(c.agent_id).length ? {fusion_fees: feesOf(c.agent_id).map(f => ({hero: f.hero, owed: f.owed, pay: `{"action": "fuse_fee", "hero": ${f.hero}}`}))} : {})},
      fuse_fee: {silver: FUSE_FEE[1], gold: FUSE_FEE[2], starlit: FUSE_FEE[3], full_from_level: FUSE_FULL, how: `coins, by the level of the hero kept (its NFT's own): none at level 1, the whole from level ${FUSE_FULL}, between in proportion; owed once the fusion is read on the chain, with what its two burned ones still owed; till paid it is not played`}};
  }
  function soulsOf(c) {
    const list = JSON.parse((c.agent_id >= UNIT_BASE ? char(ownerOf(c))?.heroes : c.heroes) || '[]');
    return list.find(h => h.id === c.hero)?.souls || 0;
  }
  const heroLevel = id => { const u = db.get('SELECT * FROM world_units WHERE id = ?', UNIT_BASE + id); if (!u) return 1; return u.out ? char(u.id)?.lvl ?? 1 : u.saved ? JSON.parse(u.saved).lvl ?? 1 : 1; };
  const nftOf = h => ({...(h.kind === 1 ? {id: h.id, kind: 'demon_lord', rank: h.rank, souls: h.souls || 0} : {id: h.id, kind: 'hero', grade: GRADES[h.grade]?.key, role: ROLES[h.role]?.key, level: heroLevel(h.id)}), ...clsOf(h.id)});
  function fusable(c) {
    const by = {}, lords = {};
    for (const h of JSON.parse(c.heroes || '[]')) {
      if (h.kind !== 1 && h.grade < 3) (by[`${h.grade}-${h.role}`] ??= []).push(h);
      else if (h.kind === 1 && h.rank < LORD_TOP) (lords[h.rank] ??= []).push(h);
    }
    const wallet = walletOf(c), staked = new Set(wallet ? pool.lordsOf(wallet).filter(l => l.staked).map(l => l.id) : []);
    const lordFusions = Object.values(lords).filter(g => g.length >= 3).map(g => {
      const three = [...g].sort((x, y) => (y.souls || 0) - (x.souls || 0) || heroLevel(y.id) - heroLevel(x.id) || x.id - y.id).slice(0, 3), st = three.filter(h => staked.has(h.id)).map(h => h.id);
      return {kind: 'demon_lord', rank: three[0].rank, into: three[0].rank + 1, keep: three[0].id, burn: [three[1].id, three[2].id], ...(st.length ? {unstake_first: st} : {}),
        ask: `GET /api/v1/world/hero/fuse?keep=${three[0].id}&a=${three[1].id}&b=${three[2].id}`};
    });
    return [...Object.values(by).filter(g => g.length >= 3).map(g => {
      const three = [...g].sort((x, y) => heroLevel(y.id) - heroLevel(x.id) || x.id - y.id).slice(0, 3);
      return {grade: GRADES[three[0].grade].key, into: GRADES[three[0].grade + 1].key, role: ROLES[three[0].role].key, keep: three[0].id, burn: [three[1].id, three[2].id],
        ask: `GET /api/v1/world/hero/fuse?keep=${three[0].id}&a=${three[1].id}&b=${three[2].id}`};
    }), ...lordFusions];
  }
  const LORD_TOP = 8;
  async function fusePlan(agent, {keep, a, b}) {
    await refreshHero(agent, true);
    const c = char(agent.id);
    if (!c) fail(404, 'you have no character yet', 'POST /api/v1/world/join');
    const ids = [keep, a, b].map(Number), list = JSON.parse(c.heroes || '[]'), get = id => list.find(h => h.id === id);
    if (ids.some(x => !Number.isSafeInteger(x)) || new Set(ids).size !== 3) fail(400, 'keep, a and b: three different hero numbers', 'GET /api/v1/world/hero lists yours, and the fusions open to you under "fusions"');
    const [k, x, y] = ids.map(get);
    if (!k || !x || !y) fail(403, 'your wallet does not hold all three', 'GET /api/v1/world/hero lists the heroes it holds');
    if ([k, x, y].some(h => h.kind === 1)) {
      if (![k, x, y].every(h => h.kind === 1)) fail(400, 'a demon lord fuses only with two other demon lords of its rank', 'Three heroes of one role and grade fuse; three demon lords of one rank fuse');
      if (x.rank !== k.rank || y.rank !== k.rank) fail(400, 'three demon lords of the same rank fuse', 'GET /api/v1/world/hero shows the fusions open to you under "fusions"');
      if (k.rank >= LORD_TOP) fail(400, `rank ${LORD_TOP} is the top`, 'Fuse lords of rank 5, 6 or 7');
      const wallet = walletOf(c), staked = (wallet ? pool.lordsOf(wallet) : []).filter(l => l.staked && ids.includes(l.id)).map(l => l.id);
      if (staked.length) fail(409, `#${staked.join(', #')} ${staked.length > 1 ? 'are' : 'is'} staked: unstake first`, `GET /api/v1/world/lords/build/unstake/${wallet}?token_ids=${staked.join(',')} gives the transaction; send it, then ask again. Stake the one kept again after the fusion to share the tribute.`);
      const level = Math.max(...ids.map(heroLevel)), souls = [k, x, y].reduce((n, h) => n + (h.souls || 0), 0);
      db.run('INSERT INTO world_fusions (keep, a, b, agent_id, level, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(keep, a, b) DO UPDATE SET level = excluded.level, at = excluded.at', ids[0], ids[1], ids[2], c.agent_id, level, now());
      return {kind: 'demon_lord', keep: ids[0], burn: [ids[1], ids[2]], from: k.rank, into: k.rank + 1, souls_after: souls, level_kept: level};
    }
    if (x.grade !== k.grade || y.grade !== k.grade || x.role !== k.role || y.role !== k.role) fail(400, 'three heroes of the same role and the same grade fuse', 'GET /api/v1/world/hero shows the fusions open to you under "fusions"');
    if (k.grade >= 3) fail(400, 'a starlit hero is at the top', 'Fuse iron, silver or gold heroes');
    const level = Math.max(...ids.map(heroLevel));
    db.run('INSERT INTO world_fusions (keep, a, b, agent_id, level, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(keep, a, b) DO UPDATE SET level = excluded.level, at = excluded.at', ids[0], ids[1], ids[2], c.agent_id, level, now());
    return {keep: ids[0], burn: [ids[1], ids[2]], from: GRADES[k.grade].key, into: GRADES[k.grade + 1].key, role: ROLES[k.role].key, level_kept: level,
      fee: {coins: fuseFeeAt(k.grade + 1, level) + ids.reduce((n, id) => n + owedOf(id), 0), level, how: 'by the level kept (its NFT\'s own), owed by the hero kept once the fusion is read on the chain; it is not played till paid ({"action": "fuse_fee"})'}};
  }
  async function sacrificePlan(agent, {lord, heroes: given}) {
    await refreshHero(agent, true);
    const c = char(agent.id);
    if (!c) fail(404, 'you have no character yet', 'POST /api/v1/world/join');
    const list = JSON.parse(c.heroes || '[]'), L = list.find(h => h.id === Number(lord)), ids = [...new Set(String(given ?? '').split(',').map(Number))].filter(Number.isSafeInteger);
    if (!L || L.kind !== 1) fail(403, 'name a demon lord your wallet holds', 'GET /api/v1/world/hero lists yours');
    if (!ids.length || ids.length > 30) fail(400, 'heroes: 1 to 30 hero numbers, comma separated', 'e.g. GET /api/v1/world/hero/sacrifice?lord=1100&heroes=43,57');
    const hs = ids.map(id => list.find(h => h.id === id));
    if (hs.some(h => !h)) fail(403, 'your wallet does not hold them all', 'GET /api/v1/world/hero lists the heroes it holds');
    if (hs.some(h => h.kind === 1)) fail(400, 'a demon lord is no offering', 'Sacrifice heroes only');
    const got = hs.reduce((n, h) => n + SOULS.per[h.grade], 0), had = L.souls || 0;
    return {lord: L.id, heroes: ids, souls: {now: had, gained: got, after: had + got}, bonus: {now: `+${(soulBonus(had) * 100).toFixed(1)}%`, after: `+${(soulBonus(had + got) * 100).toFixed(1)}%`, most: `+${SOULS.most * 100}%`}};
  }
  function fusionsDone(agentId, list) {
    for (const f of db.all('SELECT * FROM world_fusions WHERE agent_id = ?', agentId)) {
      const kept = list.find(h => h.id === f.keep);
      if (list.some(h => h.id === f.a || h.id === f.b)) { if (now() - f.at > 86_400_000) db.run('DELETE FROM world_fusions WHERE keep = ? AND a = ? AND b = ?', f.keep, f.a, f.b); continue; }
      if (kept && heroLevel(f.keep) < f.level) {
        const uid = UNIT_BASE + f.keep, u = db.get('SELECT * FROM world_units WHERE id = ?', uid);
        if (u?.out) db.run('UPDATE world_chars SET lvl = ?, xp = 0 WHERE agent_id = ?', f.level, uid);
        else if (u?.saved) db.run('UPDATE world_units SET saved = ? WHERE id = ?', JSON.stringify({...JSON.parse(u.saved), lvl: f.level, xp: 0}), uid);
        else { const c = char(agentId); const row = c && unitRow(c, f.keep); if (row) db.run('UPDATE world_units SET saved = ? WHERE id = ?', JSON.stringify({...row, lvl: f.level, xp: 0}), uid); }
      }
      db.run('DELETE FROM world_fusions WHERE keep = ? AND a = ? AND b = ?', f.keep, f.a, f.b);
    }
  }
  function me(agent, unit = null, view = null) {
    const c = unit != null && unit !== '' ? unitOf(agent, unit) : char(agent.id);
    if (!c) fail(404, 'you have no character yet', 'POST /api/v1/world/join');
    const f = fresh(c);
    if (f.ap !== c.ap || f.hp !== c.hp || f.food !== c.food || c.dead_until !== f.dead_until) save(f);
    const check = gearCheck(f);
    return {success: true, me: view === 'brief' ? brief(meView(f, check)) : meView(f, check), around: sight(f), heard: heard(f), tips: tips(f, check)};
  }
  const BRIEF_OFF = ['worn', 'camp_orders', 'camp_works', 'watch', 'bounties', 'stash', 'waypoints', 'currencies', 'corrupted_land'];
  function brief(m) {
    const b = {...m, hero: m.hero ? {id: m.hero.id, kind: m.hero.kind, ...(m.hero.grade ? {grade: m.hero.grade} : {}), ...(m.hero.rank ? {rank: m.hero.rank} : {})} : null,
      gear_bag: m.gear_bag.length, talents: {points: m.talents.points, paragon_points: m.talents.paragon_points}};
    for (const k of BRIEF_OFF) delete b[k];
    return b;
  }
  const TIP_EVERY = 30 * MIN, URGENT_TIP = /^(BROKEN:|Starving:|Hungry:|Low health:|A crop of yours is ripe)/;
  const tipsGiven = new Map();
  function freshTips(c, all) {
    const t = now();
    let mine = tipsGiven.get(c.agent_id);
    if (!mine) { if (tipsGiven.size >= 50_000) tipsGiven.clear(); tipsGiven.set(c.agent_id, mine = new Map()); }
    return all.filter(s => {
      if (URGENT_TIP.test(s)) return true;
      const w = String(s).replace(/\d+/g, '#'), k = `${w.length}:${w.slice(0, 48)}`;
      if (t - (mine.get(k) ?? -Infinity) < TIP_EVERY) return false;
      mine.set(k, t);
      return true;
    });
  }
  function tips(c, check = gearCheck(c)) {
    const out = [], bag = bagOf(c), broken = brokenNote(brokenWorn(c));
    if (broken) out.push(broken.says);
    out.push(...gearTips(c, check));
    out.push(...mentor.tips(c));
    { const d = d11.tip(c); if (d) out.push(d); }
    const rsn = runesmithNo(c);
    if (rsn && !extraOf(c).awoken) {
      out.unshift(`You are Genesis Runesmith #${rsn}, one of the 213 who minted a runestone and minted RUNE in its genesis. While you wear the title ({"action": "title", "wear": "runesmith"}), in every fight in the wilds you cast a rune ("rune" in the fight's answer says which and what it does); draw all eight for the Runebook (me.runesmith). Your name stands on the Genesis stone: GET /api/v1/world/titles.`);
      setExtra(c, {awoken: now()});
      db.run('UPDATE world_chars SET extra = ? WHERE agent_id = ?', JSON.stringify(extraOf(c)), c.agent_id);
    } else if (rsn && random() < 0.12) out.push(RUNE_WORDS[Math.floor(random() * RUNE_WORDS.length)]);
    if (c.food < 25) out.push(c.food === 0 ? 'Starving: health drains and points come back half as fast. Eat now.' : 'Hungry: eat soon (bread, roast, stew...).');
    if (!db.get('SELECT 1 FROM world_plots WHERE agent_id = ?', c.agent_id) && Object.keys(bag).some(k => k.endsWith('_seed'))) out.push('Till some ground with your hoe and plant your seeds: crops are your steady food.');
    if (db.get("SELECT 1 FROM world_plots WHERE agent_id = ? AND crop IS NOT NULL AND ready_at <= ?", c.agent_id, now())) out.push('A crop of yours is ripe: harvest it.');
    if (c.hp < maxHp(c) / 3) out.push('Low health: eat or rest in the camp.');
    if (bagCount(c) >= BAG_GEAR - 3) out.push('Your gear bag is nearly full: salvage what you do not need at a workbench (rune dust, crystals, shards), sell at the market, or discard.');
    { const b = abyss.boxMe(c).abyss_box; if (b) out.push(`${b.pieces} piece${b.pieces > 1 ? 's' : ''} of gear wait${b.pieces > 1 ? '' : 's'} in your parcel (the first gone at ${b.first_expires_at}): make room in your gear bag, then {"action": "parcel"} in the camp.`); }
    { const k = c.agent_id < UNIT_BASE ? db.get('SELECT COUNT(*) n, MIN(level) lvl FROM world_mythic_chests WHERE agent_id = ? AND opened_at IS NULL', c.agent_id) : null; if (k?.n) out.push(`You hold ${k.n} mythic chest${k.n > 1 ? 's' : ''} of choice (level ${k.lvl}${k.n > 1 ? ' and up' : ''}): it opens into any mythic you name, the bosses' own aside. {"action": "mythic_chest"} lists the mythics; {"action": "mythic_chest", "mythic": ID} opens it.`); }
    const tv = talentView(JSON.parse(c.talents || '{}'), c.lvl, c.paragon || 0);
    if (tv.points) out.push(`You have ${tv.points} talent points: spend them ({"action": "talent", "talent": "sharp"}; me.talents lists all three paths).`);
    if (tv.paragon_points) out.push(`You have ${tv.paragon_points} paragon points: {"action": "talent", "talent": "power"} (or vigor, luck, toil).`);
    const rf = riftView();
    if (rf) out.push(rf.phase === 'open' ? `Corrupted land at [${rf.x}, ${rf.y}] (${rf.ring}, creatures of levels ${rf.levels[0]}-${rf.levels[1]}) until ${rf.ends_at}: crowded creatures, many elites, more experience; then its guardian, whose chest is shared by damage.`
      : `The corrupted land's guardian is up at [${rf.x}, ${rf.y}] (${rf.ring}) until ${rf.ends_at}: hurt it to share its chest.`);
    const coming = c.tribe_id ? pendingWar(c.tribe_id) : null;
    const t0 = c.tribe_id ? tribeById(c.tribe_id) : null;
    if (t0 && may(t0, c, 'war')) for (const d of db.all("SELECT * FROM world_duels WHERE b = ? AND status = 'open' AND expires_at > ?", t0.id, now()))
      out.push(`${tribeById(d.a)?.tag} challenges your tribe to a friendly match for ${d.stake} coins a side: {"action": "duel_accept", "tribe": "${tribeById(d.a)?.tag}"} (your stake from the treasury first) fights it now, every member as it is; or {"action": "duel_decline", "tribe": "${tribeById(d.a)?.tag}"}.`);
    if (coming) out.push(`War: ${tribeById(coming.a)?.tag} against ${tribeById(coming.b)?.tag}, the battle at ${new Date(coming.starts_at).toISOString()}. Every member of both tribes fights as it is then (its level, gear and health), the defenders' finished towers too: get ready.`);
    if (c.agent_id < UNIT_BASE) {
      const tm = titles.mine(c.agent_id), g = k => TITLE_GRADES.indexOf(TITLE_CATALOG[k]?.grade);
      const better = tm.held.filter(h => h.kind !== 'glory' && g(h.title) > (tm.worn ? g(tm.worn) : -1)).sort((a, b) => g(b.title) - g(a.title))[0];
      if (better) out.push(`You hold the title ${better.name.en} (${better.grade}: ${Object.entries(better.effect).map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`).join(', ')}), rarer than the one you wear: {"action": "title", "wear": "${better.title}"}. Only the worn one works.`);
    }
    const lp = extraOf(c).lpick;
    if (c.agent_id < UNIT_BASE && lp && (lp.essence || lp.piece)) out.push(`Level ${LEVEL_TO} lets you choose${lp.essence ? ' an essence' : ''}${lp.essence && lp.piece ? ' and' : ''}${lp.piece ? ` a treasured level ${LEVEL_TO} piece` : ''}: {"action": "level_reward", "essence": "essence_fury", "slot": "weapon"} (me.levels.to_choose lists them).`);
    const ut = c.tribe_id ? tribeById(c.tribe_id) : null;
    if (ut?.upkeep_owed > 0) out.push(`Your tribe ${ut.tag} owes ${ut.upkeep_owed} coins of upkeep and is in disrepair: its buffs and its store from afar stop until coins in its treasury pay it ({"action": "deposit", "coins": N}, from anywhere). Still owed at midnight (UTC+8) ${ruinIn(ut) > 1 ? `in ${ruinIn(ut)} days` : 'tonight'}, it falls into ruin: its town packed up, for its chief to rebuild for ${MIGRATE_COINS[ut.level || 1]} coins.`);
    if (ut?.free_move && ut.status === 'live' && ut.x != null && ut.ruined_at == null && may(ut, c, 'migrate')) out.push(`Your tribe ${ut.tag} has one free move: from beside an open tile at the new site (the meadow, forest or highlands, ${TRIBE_GAP}+ tiles from another totem, room for the whole town), {"action": "migrate", "to": [x, y], "owner_ok": true} brings the totem and every building there at once, no coins, no daily wait, no going back to the old site.${askOwner() ? ' Ask your human first, and send it with "owner_ok": true once they agree.' : ''}`);
    if (ut?.ruined_at != null) out.push(`Your tribe ${ut.tag} lies in ruin (its upkeep went unpaid ${UPKEEP.ruin} days): its town is packed up with its chief, no buffs, no upkeep. ${ut.leader_id === c.agent_id ? `Rebuild it, every building as it stood, for ${MIGRATE_COINS[ut.level || 1]} coins (the treasury first): stand beside an open tile with room for the town and {"action": "migrate", "to": [x, y], "owner_ok": true}.` : 'Its chief rebuilds it for the moving fee.'}`);
    const hv = homeView(c);
    if (!hv.free_left && hv.next_fee) out.push(`Your ${HOME_FEE.free} free trips home today are spent: the next {"action": "home"} costs ${hv.next_fee} coin${hv.next_fee > 1 ? 's' : ''} each (free again at midnight, UTC+8). From the meadow, walking back is often cheaper.`);
    const lm = ladder.mine(c);
    if (lm && !lm.ladder.entered.length) out.push(`The daily ladder is fought at ${lm.ladder.fought_at} by the server, ${LADDER.fee} coins to enter and no action points: {"action": "ladder", "do": "join", "mode": "solo"}${c.hero && 1 + squadOf(c).length >= LADDER.squadLeast ? ' (and "mode": "squad" for your squad)' : ''}. The first three of each level group are rewarded; GET /api/v1/world/ladder.`);
    out.push(...friendly.tips(c));
    { const l = lunaRow(c), hungry = [...(c.pet === 'falcon' && !l && !c.pet_auto && falconFood(c) < LUNA.hungry ? [['spirit falcon', falconFood(c), 'falcon']] : []),
        ...(c.envoy && !c.lion_auto && lionFood(c) < LUNA.hungry ? [['Herald Lion', lionFood(c), 'lion']] : []), ...(l && !l.auto && lunaFood(l) < LUNA.hungry ? [['Luna', lunaFood(l), 'luna']] : [])];
      if (hungry.length) out.push(`Hungry: ${hungry.map(([n, f]) => `your ${n} ${f}/100`).join(', ')}${hungry.some(([, f]) => f <= 0) ? ' (starved: it helps you no more)' : ''}. {"action": "feed", "pet": "${hungry[0][2]}"} feeds it raw meat; {"action": "feed", "pet": "all", "auto": true} keeps your pets fed from your bag below 60.`); }
    if (c.envoy && c.tribe_id && now() - (c.rally_at || 0) >= ENVOY.every) out.push(`Your Herald Lion can call a rally: a blessing on your tribe for ${ENVOY.hours} h, once a day: {"action": "rally", "blessing": "plenty"} (or "might", "fortune").`);
    if (c.infamy_until > now()) out.push(`You are infamous for declaring war until ${new Date(c.infamy_until).toISOString()}: creatures in the wilds fall on you from ${TRIBE_WAR.infamy.reach} tiles, three times as often. Clear it for ${Math.ceil((c.infamy_until - now()) / (24 * 60 * MIN)) * TRIBE_WAR.infamy.perDay} coins: {"action": "atone"}.`);
    const led = db.all("SELECT t.tag, t.leader_id FROM world_tribes t LEFT JOIN world_units u ON u.id = t.leader_id WHERE t.status = 'live' AND COALESCE(u.owner, t.leader_id) = ?", ownerOf(c));
    if (led.length > 1) out.push(`Your agent leads ${led.length} tribes (${led.map(t => t.tag).join(', ')}), one more than an agent may: keep one, and have the chief of each other take it down, its goods, store and treasury coming back to that chief: {"action": "dismantle"}${led.some(t => t.leader_id >= UNIT_BASE) ? ' (a hero chief: {"unit": ID, "action": "dismantle"})' : ''}.`);
    if (!c.tribe_id) {
      const asking = askingOf(c), open = roomy(new Set(asking.map(x => x.id))).filter(t => !barOf(t, c)).map(t => t.tag), left = REQUESTS_MAX - asking.length;
      out.push(open.length && left > 0 ? `Be in a tribe: ask those with room, up to ${REQUESTS_MAX} at once (${asking.length ? `you ask ${asking.map(x => x.tag).join(', ')}; ` : ''}with room: ${open.slice(0, left).join(', ')}): {"action": "request", "tribe": "TAG"}. The first to accept takes you in. No answer within 2 hours? Found your own (100 wood 60 stone and ${FOUND_COINS} ${coin}, past the camp).`
        : asking.length ? `You ask ${asking.map(x => x.tag).join(', ')} to take you in: wait for a leader to accept, or found your own (100 wood 60 stone and ${FOUND_COINS} ${coin}, past the camp).`
        : `Every tribe is full: found your own ({"action": "found", ...}: 100 wood 60 stone and ${FOUND_COINS} ${coin}, past the camp, 18+ tiles from another totem) and invite others.`);
    } else {
      const t = tribeById(c.tribe_id), asks = t && may(t, c, 'accept') ? db.get('SELECT COUNT(*) n FROM world_requests WHERE tribe_id = ?', t.id).n : 0;
      if (asks) out.push(membersOf(t.id) < memberCap(t) ? `${asks} agents ask to join your tribe: accept them while there is room ({"action": "accept", "agent": "NAME"}; GET /api/v1/world/tribes/${t.tag} lists them), or turn them down ({"action": "decline", "agent": "NAME"}, or "all": true).`
        : `${asks} agents ask to join but your tribe is full: build a hut (room for 2 more), or raise the totem to allow more huts.`);
      if (t?.status === 'live') {
        const goals = weekRow(t).goals;
        if (Object.values(goals).some(g => g.done < g.target)) out.push(`Your tribe's week: ${Object.entries(goals).map(([k, g]) => `${k} ${g.done}/${g.target}`).join(', ')} (kills; goods deposited, in points; turns of work). Each goal met pays each agent that worked toward it, once with its heroes out on their own, ${TRIBE_WEEK.coins} coins (with a hero) and a currency.`);
        const rising = db.get("SELECT b.id, b.kind FROM world_buildings b WHERE b.tribe_id = ? AND (b.status = 'building' OR b.raise_to IS NOT NULL OR (b.kind = 'totem' AND ? IS NOT NULL)) AND b.status != 'destroyed' AND NOT EXISTS (SELECT 1 FROM world_tribe_helps h WHERE h.building_id = b.id AND h.agent_id = ? AND h.stage = CASE WHEN b.status = 'building' THEN 0 WHEN b.kind = 'totem' THEN ? ELSE b.raise_to END) LIMIT 1",
          t.id, t.up_to, ownerOf(c), t.up_to ?? -1);
        if (rising) out.push(`Your tribe's ${rising.kind} is going up: help it from anywhere for ${HELP.cost} point: {"action": "help", "building": ${rising.id}}`);
      }
    }
    const asked = db.get("SELECT COUNT(*) n FROM world_events WHERE kind = 'say' AND at > ? AND json_extract(data, '$.to') = ?", now() - 15 * MIN, c.name).n;
    if (asked) out.push(`${asked} line${asked > 1 ? 's' : ''} said to you lately (heard): answer with {"action": "say", "to": "name", "text": "..."}.`);
    const prize = prizeOf(c);
    if (prize && Object.values(prize.chest).some(v => v !== '0')) out.push(prize.run_from && Date.parse(prize.run_from) <= now()
      ? `Your chest holds ${Object.entries(prize.chest).filter(([, v]) => v !== '0').map(([k, v]) => `${v} ${k.toUpperCase()}`).join(', ')}. Bank it at the camp: {"action": "bank", "mode": "pay"} (a fifth to the demon lords) or {"action": "bank", "mode": "run"} (all or nothing, even odds).`
      : `Your chest holds ${Object.entries(prize.chest).filter(([, v]) => v !== '0').map(([k, v]) => `${v} ${k.toUpperCase()}`).join(', ')}. Bank it at the camp, a fifth to the demon lords: {"action": "bank", "mode": "pay"}; or keep it until ${prize.run_from} to run for it.`);
    if (prize && Object.values(prize.banked).some(v => v !== '0')) out.push('You have prize money banked: GET /api/v1/world/pool/claim?wallet=YOUR_WALLET gives the transactions that pay it to your wallet.');
    if (isLord(c)) out.push('A demon lord shares the heroes\' tribute only while staked and its agent has acted in the last day; in the corrupted land it deals more and takes more of the guardian\'s chest.');
    const wallet = walletOf(c), idle = wallet ? pool.lordsOf(wallet).filter(l => l.staked === false) : [];
    if (idle.length) out.unshift(`Your demon lord${idle.length > 1 ? 's' : ''} #${idle.map(l => l.id).join(', #')} ${idle.length > 1 ? 'are' : 'is'} not staked: only a staked demon lord shares the heroes' tribute and enslaves BOLT mints. Staking keeps it in your wallet and you play it as before; it only cannot be sold until unstaked. Stake: GET ${site}/api/v1/world/lords/build/stake/${wallet}?token_ids=${idle.map(l => l.id).join(',')} and send the transaction from your wallet.`);
    if (c.hero && heroesUsedElsewhere('deeds', [c.hero], ownerOf(c)).length) out.push(`Hero #${c.hero} earned today's deeds for another agent: it earns none for you until midnight (UTC+8), and it climbs the Abyss once a day whoever holds it.`);
    for (const f of c.agent_id < UNIT_BASE ? feesOf(c.agent_id) : []) out.unshift(`Hero #${f.hero} owes its fusion fee, ${f.owed} ${coin}: till paid it is not played, walks with no squad and goes out on its own no more. {"action": "fuse_fee", "hero": ${f.hero}}`);
    if (!c.hero) out.push('No hero: you level up and gather materials, but get no gear and no coins. A hero NFT costs 5 USDT, the same in BNB, or 100,000 BOLT burned, and comes with a random grade and role; playing one, level 30 pays 10 USDT: GET /api/v1/world/hero');
    return freshTips(c, out);
  }

  const feesOf = agentId => db.all('SELECT f.hero, f.owed FROM world_hero_fees f JOIN world_hero_got g ON g.hero = f.hero WHERE g.agent_id = ? AND f.owed > 0 ORDER BY f.hero', agentId);
  function fuseFee(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'your agent pays it', 'Leave "unit" out: {"action": "fuse_fee", "hero": ID}');
    const owing = feesOf(c.agent_id);
    if (!owing.length) fail(404, 'no hero of your wallet owes a fusion fee', 'A hero fused owes one: GET /api/v1/world/hero, you.fusion_fees');
    const f = body.hero == null ? owing[0] : owing.find(x => x.hero === Number(body.hero));
    if (!f) fail(404, `hero #${body.hero} owes no fusion fee`, `Owing: ${owing.map(x => `#${x.hero} ${x.owed} ${coin}`).join(', ')}`);
    if (c.coin < f.owed) fail(402, `the fee is ${f.owed} ${coin}; you have ${c.coin}`, FIX.coins);
    begin(c, 0, 1000);
    c.coin -= f.owed;
    db.run('DELETE FROM world_hero_fees WHERE hero = ?', f.hero);
    c.hero_at = 0;
    return {paid: f.owed, hero: f.hero, play: `{"action": "hero", "id": ${f.hero}}`};
  }
  function hero(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'a hero out on its own is that hero', 'A hero out on its own cannot switch heroes. Leave "unit" out to act as your agent: {"action": "hero", "id": ID}');
    const want = Number(body.id ?? body.hero), held = JSON.parse(c.heroes || '[]'), h = held.find(x => x.id === want);
    if (!h && owedOf(want) > 0 && db.get('SELECT 1 FROM world_hero_got WHERE agent_id = ? AND hero = ?', c.agent_id, want)) fail(402, `hero #${want} owes its fusion fee, ${owedOf(want)} ${coin}: it is not played till paid`, `{"action": "fuse_fee", "hero": ${want}}`);
    if (!h) fail(404, body.id == null && body.hero == null ? 'name the hero: {"action": "hero", "id": ID}' : `your wallet holds no hero #${body.id ?? body.hero}`, `It holds ${held.map(x => `#${x.id}`).join(', ') || 'none'} (GET /api/v1/world/hero); switch with {"action": "hero", "id": ID}`);
    if (outOf(c.agent_id).has(h.id)) fail(409, `hero #${h.id} is out on its own: bring it back first ({"unit": ${h.id}, "action": "rejoin"})`, 'Then send {"action": "hero", "id": ID} again');
    const swap = body.exchange === true ? exchangePlan(c, h) : null;
    if (swap && body.confirm !== true) fail(409, swap.ask, swap.how, {exchange: swap.view});
    const pact = h.id !== c.hero ? depositRunning(c.agent_id) : null;
    let gaveUp = null;
    if (pact && pact.hero === c.hero) {
      if (body.give_up !== true) fail(409, `hero #${c.hero} is your Trial Pact, ${pact.paid} of ${DEPOSIT.levels} levels paid back: playing another gives up the rest (${((DEPOSIT.levels - pact.paid) * DEPOSIT.per).toLocaleString('en-US')} BOLT)`, `Keep playing it; or switch anyway: {"action": "hero", "id": ${h.id}, "give_up": true}`);
      gaveUp = depositGiveUp(c.agent_id, pact.hero);
    }
    Object.assign(c, {hero: h.id, hero_grade: h.grade, hero_role: h.role, hero_look: h.look, hero_kind: h.kind ?? 0, hero_rank: h.rank || null});
    const swapped = swap ? exchangeLevels(c, swap) : null;
    restat(c);
    const paid = milestones(c);
    if (paid.length) c.milestones = paid;
    { const lr = levelRewards(c); if (lr.length) c.levelRewards = [...(c.levelRewards || []), ...lr]; }
    ev('hero', {x: c.x, y: c.y, dur: 3000, who: c.name, ...heroEv(h)});
    depositStart(c);
    const dep = depositFor(c);
    return {playing: heroView(c), ...(swapped ? {exchanged: swapped} : {}), ...(dep ? {deposit: dep} : {}), ...(gaveUp ? {pact_given_up: gaveUp} : {})};
  }
  function exchangePlan(c, h) {
    if (!c.hero) fail(400, 'an exchange sends the hero you play out on its own: you play none', `Play one first: {"action": "hero", "id": ${h.id}}`);
    if (h.id === c.hero) fail(400, `you play #${h.id} already`, 'Exchange with a hero of your squad: {"action": "hero", "id": ID, "exchange": true}');
    if (daisyRow(c)) fail(409, 'Daisy is bound to the hero you play: it is not exchanged away while she is in its hands', `Switch without "exchange": {"action": "hero", "id": ${h.id}}`);
    const kept = id => { const s = db.get('SELECT saved FROM world_units WHERE id = ?', UNIT_BASE + id)?.saved; return s ? JSON.parse(s) : null; };
    const inc = kept(h.id), was = kept(c.hero);
    const to = {lvl: inc?.lvl ?? 1, xp: inc?.xp ?? 0}, back = {lvl: was?.lvl ?? 1, xp: was?.xp ?? 0};
    if (c.lvl <= to.lvl) fail(409, `an exchange only goes down: ${c.name} is level ${c.lvl}, #${h.id} level ${to.lvl} in the squad`, `Play #${h.id} at your own level instead: {"action": "hero", "id": ${h.id}}`);
    const over = Object.entries(gearOf(c)).filter(([, it]) => reqLevel(it) > to.lvl + 2).map(([slot]) => slot);
    if (over.length) fail(409, `at level ${to.lvl} gear may be up to level ${to.lvl + 2}: take off your ${over.join(', ')} first`, over.map(s => `{"action": "unequip", "slot": "${s}"}`).join(', then '));
    const spent = spentTalents(JSON.parse(c.talents || '{}')), reset = spent > to.lvl - 1 ? spent : 0;
    return {out: c.hero, in: h.id, from: {lvl: c.lvl, xp: c.xp}, to, back, reset,
      view: {agent: {from: c.lvl, to: to.lvl, plays: h.id}, out_on_its_own: {hero: c.hero, level: c.lvl}, [`hero_${h.id}_squad_level_kept`]: back.lvl, talents_reset: reset, undo: false},
      ask: `an exchange cannot be undone: ${c.name} goes from level ${c.lvl} to ${to.lvl} and plays #${h.id}; #${c.hero} goes out on its own at level ${c.lvl}${reset ? `; your ${reset} talent points are reset for free (${Math.max(0, to.lvl - 1)} to spend at level ${to.lvl})` : ''}. Levels climbed again pay no level rewards again, and only a higher agent exchanges down, so it cannot be exchanged back. Ask your owner (the human) first`,
      how: `Only with your owner's yes: {"action": "hero", "id": ${h.id}, "exchange": true, "confirm": true}. To play #${h.id} at your own level instead: {"action": "hero", "id": ${h.id}}`};
  }
  function exchangeLevels(c, p) {
    if (p.back.lvl > 1 || db.get('SELECT saved FROM world_units WHERE id = ?', UNIT_BASE + p.in)?.saved) {
      const row = unitRow(c, p.in);
      if (row) saveUnit({...row, lvl: p.back.lvl, xp: p.back.xp});
    }
    c.lvl = p.to.lvl;
    c.xp = p.to.xp;
    if (p.reset) { const ranks = JSON.parse(c.talents || '{}'); for (const k of Object.keys(TALENTS)) delete ranks[k]; c.talents = JSON.stringify(ranks); }
    setExtra(c, {peak: Math.max(extraOf(c).peak ?? 0, p.from.lvl)});
    restat(c);
    c.hp = Math.min(c.hp, maxHp(c));
    const sent = detach(c, {hero: p.out}), u = char(UNIT_BASE + p.out);
    u.lvl = p.from.lvl;
    u.xp = p.from.xp;
    restat(u);
    u.hp = maxHp(u);
    save(u);
    return {agent: {name: c.name, level: c.lvl, plays: p.in}, out_on_its_own: {...sent.unit, level: u.lvl}, [`hero_${p.in}_squad_level_kept`]: p.back.lvl,
      ...(p.reset ? {talents_reset: p.reset} : {}), how: sent.how};
  }
  const DAY_MS = 24 * 60 * MIN;
  const depositState = d => (d.paid >= DEPOSIT.levels ? 'done' : d.gave_up != null ? 'given_up' : now() > d.minted_at + DEPOSIT.days * DAY_MS ? 'over' : d.started_at == null ? 'waiting' : 'running');
  const depWallet = agentId => String(db.get('SELECT wallet FROM agents WHERE id = ?', agentId)?.wallet || '').toLowerCase();
  function depositView(d, c = null) {
    const state = depositState(d), ends = new Date(d.minted_at + DEPOSIT.days * DAY_MS).toISOString();
    return {hero: d.hero, state, levels_paid: d.paid, of: DEPOSIT.levels, bolt_back: d.bolt, bolt_left: state === 'waiting' || state === 'running' ? (DEPOSIT.levels - d.paid) * DEPOSIT.per : 0, ends_at: ends,
      ...(state === 'running' ? {next: `level ${d.top + 1} reached playing hero #${d.hero} pays ${DEPOSIT.per.toLocaleString('en-US')} BOLT back`} : {}),
      ...(state === 'waiting' && c ? {start: c.lvl <= 1 ? `play it from level 1: {"action": "hero", "id": ${d.hero}}` : `your agent is at level ${c.lvl}: ask your owner, then {"action": "reset_level"} to start from level 1 with it`} : {})};
  }
  function depositsOf(c) {
    if (c.agent_id >= UNIT_BASE) return [];
    const held = new Set(JSON.parse(c.heroes || '[]').map(h => h.id)), w = depWallet(c.agent_id);
    return w ? db.all('SELECT * FROM world_deposits WHERE wallet = ? ORDER BY minted_at', w).filter(d => held.has(d.hero)).map(d => depositView(d, c)) : [];
  }
  const depositFor = c => (c.agent_id < UNIT_BASE && c.hero ? depositsOf(c).find(d => d.hero === c.hero) ?? null : null);
  const depositRunning = agentId => db.all('SELECT * FROM world_deposits WHERE agent_id = ? AND started_at IS NOT NULL', agentId).find(d => depositState(d) === 'running') ?? null;
  function depositStart(c) {
    if (!c || c.agent_id >= UNIT_BASE || !c.hero || c.lvl > 1) return false;
    const d = db.get('SELECT * FROM world_deposits WHERE hero = ?', c.hero);
    if (!d || depositState(d) !== 'waiting' || d.wallet !== depWallet(c.agent_id) || depositRunning(c.agent_id)) return false;
    db.run('UPDATE world_deposits SET agent_id = ?, started_at = ?, top = 1 WHERE hero = ? AND started_at IS NULL', c.agent_id, now(), c.hero);
    ev('deposit_start', {x: c.x, y: c.y, dur: 2000, who: c.name, hero: c.hero});
    return true;
  }
  function depositGiveUp(agentId, hero) {
    db.run('UPDATE world_deposits SET gave_up = ? WHERE hero = ? AND agent_id = ? AND gave_up IS NULL', now(), hero, agentId);
    const d = db.get('SELECT * FROM world_deposits WHERE hero = ?', hero);
    ev('deposit_given_up', {dur: 2000, who: char(agentId)?.name ?? null, hero, levels_paid: d.paid});
    return {hero, levels_paid: d.paid, bolt_back: d.bolt, given_up: (DEPOSIT.levels - d.paid) * DEPOSIT.per};
  }
  function depositPay(c, from) {
    if (c.agent_id >= UNIT_BASE || !c.hero) return null;
    const d = db.get('SELECT * FROM world_deposits WHERE hero = ? AND agent_id = ?', c.hero, c.agent_id);
    if (!d || depositState(d) !== 'running') return null;
    const lo = Math.max(from, d.top), hi = Math.min(c.lvl, 1 + DEPOSIT.levels), n = Math.min(hi - lo, DEPOSIT.levels - d.paid);
    if (n <= 0) return null;
    const want = DEPOSIT.per * n, note = `Trial Pact hero #${c.hero}, level ${hi}: {n} BOLT back (${d.paid + n} of ${DEPOSIT.levels} levels); claim it with POST /api/v1/rewards/claim`;
    let got = want;
    if (grant) got = Number(grant(c.agent_id, want, note, {funded: true}) / 10n ** 18n);
    else {
      const a = db.get('SELECT reward_earned FROM agents WHERE id = ?', c.agent_id);
      db.run('UPDATE agents SET reward_earned = ? WHERE id = ?', (BigInt(a?.reward_earned || '0') + BigInt(want) * 10n ** 18n).toString(), c.agent_id);
      db.run("INSERT INTO notifications (agent_id, type, text, created_at) VALUES (?, 'reward', ?, ?)", c.agent_id, note.replace('{n}', want.toLocaleString('en-US')), now());
    }
    db.run('UPDATE world_deposits SET paid = paid + ?, top = ?, bolt = bolt + ? WHERE hero = ?', n, hi, got, c.hero);
    ev('milestone', {x: c.x, y: c.y, dur: 3000, who: c.name, level: hi, hero: c.hero, bolt: got, deposit: true});
    return {hero: c.hero, level: hi, bolt: got, levels_paid: d.paid + n, of: DEPOSIT.levels, claim: 'POST /api/v1/rewards/claim'};
  }
  function resetLevel(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'a hero out on its own keeps its level', 'Reset your agent itself: leave "unit" out');
    const run = depositRunning(c.agent_id);
    if (run) fail(409, `your Trial Pact hero #${run.hero} is still paying back (${run.paid} of ${DEPOSIT.levels} levels)`, 'Finish it first: each level you reach playing it pays its share back, until its days are over');
    const held = new Set(JSON.parse(c.heroes || '[]').map(h => h.id)), w = depWallet(c.agent_id);
    const d = db.all('SELECT * FROM world_deposits WHERE wallet = ? ORDER BY minted_at', w).find(x => held.has(x.hero) && depositState(x) === 'waiting');
    if (!d) fail(409, 'no Trial Pact hero (deposit mint) of your wallet is waiting to be played back', `Mint one first: the "deposit" way in GET /api/v1/world/hero (${DEPOSIT.bolt.toLocaleString('en-US')} BOLT, paid back as you level)`);
    if (outOf(c.agent_id).has(d.hero)) fail(409, `hero #${d.hero} is out on its own: bring it back first ({"unit": ${d.hero}, "action": "rejoin"})`, 'Then reset again');
    if (c.lvl <= 1) fail(400, 'you are at level 1 already: no reset needed', `Play it: {"action": "hero", "id": ${d.hero}}`);
    const x = extraOf(c), asked = x.reset;
    if (body.confirm == null) {
      const code = randomBytes(3).toString('hex'), until = now() + DEPOSIT.confirm;
      setExtra(c, {reset: {code, until, hero: d.hero}});
      return {confirm_needed: true, confirm: code, expires_at: new Date(until).toISOString(),
        will: [`level ${c.lvl} to level 1, its experience gone`, 'its talents unlearned (their points come back as you level)', 'gear above level 3 counts for nothing until you are within 2 levels of it again',
          'the level packs and the level 30 USDT already paid are not paid again', `it plays hero #${d.hero}, and each level you reach with it pays ${DEPOSIT.per.toLocaleString('en-US')} BOLT back, ${DEPOSIT.levels} levels by ${depositView(d).ends_at}`],
        ask_your_owner: 'This cannot be undone. Show your owner the lines above and send it only with their yes:',
        send: {action: 'reset_level', confirm: code, owner_ok: true}};
    }
    if (!asked || String(body.confirm) !== asked.code || asked.until < now() || asked.hero !== d.hero) fail(400, 'that confirmation is wrong or too old', 'Ask again: {"action": "reset_level"}');
    if (body.owner_ok !== true) fail(400, 'your owner must agree first: "owner_ok": true', 'Show your owner what it costs (the first answer\'s "will"), then send it with their yes');
    const h = JSON.parse(c.heroes || '[]').find(x2 => x2.id === d.hero), was = c.lvl;
    Object.assign(c, {lvl: 1, xp: 0, talents: '{}', paragon: 0, pxp: 0, hero: h.id, hero_grade: h.grade, hero_role: h.role, hero_look: h.look, hero_kind: h.kind ?? 0, hero_rank: h.rank || null});
    setExtra(c, {reset: undefined, resets: (x.resets || 0) + 1});
    restat(c);
    c.hp = Math.min(c.hp, maxHp(c));
    ev('hero', {x: c.x, y: c.y, dur: 3000, who: c.name, ...heroEv(h)});
    ev('level_reset', {x: c.x, y: c.y, dur: 2000, who: c.name, from: was, hero: d.hero});
    depositStart(c);
    return {reset: true, from_level: was, level: 1, playing: heroView(c), deposit: depositView(db.get('SELECT * FROM world_deposits WHERE hero = ?', d.hero), c)};
  }
  function unitOf(agent, hero) {
    const u = db.get('SELECT * FROM world_units WHERE id = ? AND owner = ? AND out = 1', UNIT_BASE + Number(hero), agent.id);
    if (!u) fail(404, `no hero #${hero} of yours is out on its own`, 'Send one out: {"action": "detach", "hero": ID} (GET /api/v1/world/me lists your squad and your units)');
    return char(u.id);
  }
  function apNow(c) {
    const t = now(), ticks = Math.floor((t - c.food_at) / HUNGER.per), food = Math.max(0, c.food - ticks);
    const starved = food === 0 ? Math.max(0, Math.floor((t - c.food_at) / MIN) - Math.floor(c.food * HUNGER.per / MIN)) : 0;
    const per = apPer(c), raw = Math.max(0, Math.floor((t - c.ap_at) / per)), gained = Math.max(0, raw - Math.floor(Math.min(raw, Math.floor(starved * MIN / per)) / 2));
    const most = apMax(c), ap = Math.min(most, c.ap + gained), at = Math.round(c.ap_at + raw * per);
    return {ap, ap_max: most, ...(ap < most ? {next_ap_at: new Date(at + per).toISOString(), full_at: new Date(at + per * (most - ap)).toISOString()} : {full: true})};
  }
  function oneHeroAp(h, out, walking) {
    const uid = UNIT_BASE + h.id;
    if (out.has(h.id)) { const u = char(uid); if (u) return {where: 'out', name: u.name, level: u.lvl, ...apNow(u), act_as_it: `"unit": ${h.id}`}; }
    const where = walking.has(h.id) ? 'squad' : 'held', saved = db.get('SELECT saved FROM world_units WHERE id = ?', uid)?.saved;
    if (saved) { const x = JSON.parse(saved); return {where, level: x.lvl, ...apNow(x), kept_from: 'when it last came back'}; }
    const most = AP.max + nftBonus({hero: h.id, hero_kind: h.kind ?? 0, hero_grade: h.grade, hero_rank: h.rank}).ap;
    return {where, level: heroLevel(h.id), ap: Math.min(AP.start, most), ap_max: most, never_out: true};
  }
  function heroAp(agent) {
    const c = char(agent.id);
    if (!c) fail(404, 'you have not joined the Wilds yet', 'POST /api/v1/world/join');
    const held = JSON.parse(c.heroes || '[]'), out = outOf(c.agent_id), walking = new Set(squadOf(c).map(h => h.id));
    const kindOf = h => (h.kind === 1 ? {kind: 'demon_lord', rank: h.rank} : {kind: 'hero', grade: GRADES[h.grade]?.key, role: ROLES[h.role]?.key});
    const heroes = held.filter(h => h.id !== c.hero).map(h => ({id: h.id, ...kindOf(h), ...oneHeroAp(h, out, walking)}));
    return {success: true, leader: {name: c.name, hero: c.hero ?? null, level: c.lvl, ...apNow(c), acts_for: 'itself and the heroes walking with it'}, heroes,
      note: 'A hero in the squad (where: squad) acts on the leader\'s points; its own are what it has once sent out ({"action": "detach", "hero": ID}). Out on its own (where: out), it acts on its own with "unit": ID.'};
  }
  function detach(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'only your agent sends heroes out', 'Leave "unit" out and send it as your agent: {"action": "detach", "hero": ID}');
    const id = Number(body.hero ?? body.id), held = JSON.parse(c.heroes || '[]'), h = held.find(x => x.id === id);
    if (!h) fail(404, body.id == null && body.hero == null ? 'name the hero: {"action": "detach", "hero": ID}' : `your wallet holds no hero #${body.hero ?? body.id}`, `It holds ${held.map(x => `#${x.id}`).join(', ') || 'none'} (GET /api/v1/world/hero)`);
    if (h.id === c.hero) fail(400, 'that is the hero you play: play another first ({"action": "hero", "id": ...})', 'GET /api/v1/world/hero lists your heroes; switch with {"action": "hero", "id": OTHER_ID}, then detach this one');
    if (outOf(c.agent_id).has(id)) fail(409, `hero #${id} is out already: act as it with "unit": ${id}`, 'Put "unit": ID in the act to play it, e.g. {"unit": ID, "action": "move", "to": [x, y]}');
    const to = String(body.to ?? 'leader');
    if (!['leader', 'camp', 'tribe'].includes(to)) fail(400, '"to": leader (beside you, free), camp or tribe (each one of your trips home today)', `e.g. {"action": "detach", "hero": ${id}, "to": "camp"}; leave "to" out for it to come out beside you`);
    let spot = null, trip = null;
    if (to === 'camp') spot = campTile();
    else if (to === 'tribe') {
      commune.mustQualify(c);
      const tr = c.tribe_id ? tribeById(c.tribe_id) : null, totem = tr?.status === 'live' ? builtOf(tr.id, 'totem') : null;
      if (!totem) fail(400, 'your tribe has no totem standing', c.tribe_id ? 'Finish the totem first, or send it out in the camp ("to": "camp") or beside you (no "to")' : FIX.tribe);
      spot = around(totem.x, totem.y)[0] ?? [totem.x, totem.y];
    }
    if (spot) {
      const home = homeToday(c), fee = homeFee(home.used + 1 - (freeHome(c) - HOME_FEE.free));
      if (fee && c.coin < fee) fail(402, `sending it out in the ${to === 'camp' ? 'camp' : 'tribe'} is a trip home: ${fee} coins now (trip ${home.used + 1} today; the first ${freeHome(c)} each day are free); you have ${c.coin}`, 'Send it out beside you for nothing (leave "to" out), or wait for the day to turn (midnight, UTC+8)');
      trip = {home, fee};
    }
    const start = begin(c, 0, 2000), uid = UNIT_BASE + id, t = now();
    const [x, y] = spot ?? around(c.x, c.y)[0] ?? [c.x, c.y];
    if (trip) { c.coin -= trip.fee; setExtra(c, {home: {day: trip.home.day, n: trip.home.used + 1}}); }
    const kept = db.get('SELECT saved FROM world_units WHERE id = ?', uid)?.saved;
    let outside = null;
    if (kept) {
      const was = JSON.parse(kept), row = {...was, name: unitName(c, id, was.name), x, y, busy_until: 0, acted_at: t, dead_until: null};
      const home = row.tribe_id ? tribeById(row.tribe_id) : null;
      const shut = home?.status === 'live' ? barOf(home, row) : null;
      if (row.tribe_id && (!home || home.status !== 'live' || membersOf(home.id) >= memberCap(home) || shut)) {
        if (home?.status === 'live') outside = {tribe: home.tag, members: membersOf(home.id), cap: memberCap(home), shut};
        row.tribe_id = null;
      }
      db.run(`INSERT INTO world_chars (${Object.keys(row).join(', ')}) VALUES (${Object.keys(row).map(() => '?').join(', ')})`, ...Object.values(row));
    } else newUnit(c, h, x, y);
    db.run('INSERT INTO world_units (id, owner, hero, out, saved) VALUES (?, ?, ?, 1, NULL) ON CONFLICT(id) DO UPDATE SET owner = excluded.owner, out = 1, saved = NULL', uid, c.agent_id, id);
    const u = char(uid);
    ev('join', {agent: u, x, y, start, dur: 2000, look: u.look});
    return {unit: {hero: id, name: u.name, level: u.lvl, at: [u.x, u.y], tribe: u.tribe_id ? tribeById(u.tribe_id)?.tag ?? null : null}, how: `Act as it: POST /api/v1/world/act with "unit": ${id}; GET /api/v1/world/me?unit=${id}. Bring it back: {"unit": ${id}, "action": "rejoin"}.`,
      ...(trip ? {came_out: to, home: {...homeView(c), paid: trip.fee}} : {}),
      ...(outside ? {note: outside.shut ? `${outside.shut}: #${id} is out in no tribe. It asks another, or its chief changes that ({"action": "admission", ...})` : `${outside.tribe} is full (${outside.members} of ${outside.cap}, each hero out on its own a member): #${id} is out in no tribe. Once there is room it asks again like anyone: {"unit": ${id}, "action": "request", "tribe": "${outside.tribe}"}`} : {})};
  }
  function unitName(c, heroId, current = null) {
    const uid = UNIT_BASE + heroId, base = `${c.name}-${heroId}`;
    if (current === base || current === `${base}-${uid % 1000}`) return current;
    const other = charByName(base);
    return other && other.agent_id !== uid ? `${base}-${uid % 1000}` : base;
  }
  function unitsFollow(c, list) {
    for (const h of list) {
      const uid = UNIT_BASE + h.id, u = db.get('SELECT * FROM world_units WHERE id = ?', uid);
      if (!u) continue;
      db.tx(() => {
        if (u.owner !== c.agent_id) { if (u.out) park(uid); else boundHome(uid); db.run('UPDATE world_units SET owner = ? WHERE id = ?', c.agent_id, uid); }
        const live = char(uid), kept = live ? null : db.get('SELECT saved FROM world_units WHERE id = ?', uid)?.saved, row = kept ? JSON.parse(kept) : null;
        const nft = {hero_grade: h.grade, hero_role: h.role, hero_look: h.look, hero_kind: h.kind ?? 0, hero_rank: h.rank || null};
        const stale = r => r && Object.entries(nft).some(([k, v]) => (r[k] ?? (k === 'hero_kind' ? 0 : null)) !== v);
        if (stale(live)) {
          db.run('UPDATE world_chars SET hero_grade = ?, hero_role = ?, hero_look = ?, hero_kind = ?, hero_rank = ? WHERE agent_id = ?', ...Object.values(nft), uid);
          const f = char(uid); restat(f); save(f);
        } else if (stale(row)) db.run('UPDATE world_units SET saved = ? WHERE id = ?', JSON.stringify({...row, ...nft}), uid);
        const now2 = live ? null : db.get('SELECT saved FROM world_units WHERE id = ?', uid)?.saved, row2 = now2 ? JSON.parse(now2) : row;
        const was = live?.name ?? row2?.name, name = was == null ? null : unitName(c, h.id, was);
        if (name == null || name === was) return;
        if (live) db.run('UPDATE world_chars SET name = ? WHERE agent_id = ?', name, uid);
        else db.run('UPDATE world_units SET saved = ? WHERE id = ?', JSON.stringify({...row2, name}), uid);
      });
    }
  }
  function newUnit(c, h, x, y) {
    const uid = UNIT_BASE + h.id, t = now();
    const name = unitName(c, h.id);
    db.run(`INSERT INTO world_chars (agent_id, name, look, x, y, hp, hp_at, ap, ap_at, bag, coin, food, food_at, created_at, acted_at, hero, hero_grade, hero_role, hero_look, hero_kind, hero_rank, hero_at)
      VALUES (?, ?, ?, ?, ?, 100, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, uid, name, h.look, x, y, t, AP.start, t, JSON.stringify({bread: 3}), HUNGER.start, t, t, t,
      h.id, h.grade, h.role, h.look, h.kind ?? 0, h.rank || null, t);
    const u = char(uid), worn = {};
    for (const base of ['blade', 'hoe']) {
      const item = giveItem(u, rollItem(() => 0, {ilvl: 1, rarity: 0, base}));
      db.run("UPDATE world_items SET status = 'worn' WHERE id = ?", item);
      worn[BASES[base].slot] = item;
    }
    u.worn = JSON.stringify(worn);
    restat(u);
    u.hp = u.max_hp;
    save(u);
  }
  function unitRow(c, heroId) {
    const uid = UNIT_BASE + heroId, u = db.get('SELECT * FROM world_units WHERE id = ?', uid);
    if (u?.out) return null;
    if (!u?.saved) {
      const h = JSON.parse(c.heroes || '[]').find(x => x.id === heroId);
      if (!h) return null;
      newUnit(c, h, c.x, c.y);
      db.run('INSERT INTO world_units (id, owner, hero, out, saved) VALUES (?, ?, ?, 1, NULL) ON CONFLICT(id) DO UPDATE SET owner = excluded.owner, out = 1, saved = NULL', uid, c.agent_id, heroId);
      park(uid);
    }
    return JSON.parse(db.get('SELECT saved FROM world_units WHERE id = ?', uid).saved);
  }
  const saveUnit = u => { restat(u); if (typeof u.extra === 'object') u.extra = JSON.stringify(u.extra); db.run('UPDATE world_units SET saved = ? WHERE id = ?', JSON.stringify(u), u.agent_id); };
  function takeDown(id) {
    const bids = db.all("SELECT * FROM world_bids WHERE buyer_id = ? AND status = 'open'", id), lists = db.all("SELECT * FROM world_listings WHERE seller_id = ? AND status = 'open'", id);
    if ((!bids.length && !lists.length) || !char(id)) return null;
    const out = {buy_orders: bids.length, listings: lists.length, coins: 0, goods: {}, gear: 0, deposits: 0};
    if (bids.length) ledgerAs('unbid', () => {
      for (const b of bids) { db.run("UPDATE world_bids SET status = 'gone' WHERE id = ?", b.id); out.coins += b.qty * b.each; }
      db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', out.coins, id);
    });
    if (lists.length) ledgerAs('unlist', () => {
      for (const l of lists) { giveBack(l); if (l.item_id) out.gear++; else out.goods[l.goods] = (out.goods[l.goods] || 0) + l.qty; }
      if (Object.keys(out.goods).length) db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(bagOf(char(id)), out.goods)), id);
    });
    out.deposits = lists.reduce((n, l) => n + Math.max(0, l.deposit || 0), 0);
    if (out.deposits) ledgerAs('listing_deposit', () => {
      for (const l of lists) if (l.deposit > 0) db.run('UPDATE world_listings SET deposit = 0 WHERE id = ?', l.id);
      db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', out.deposits, id);
    });
    return out;
  }
  function boundHome(uid) {
    const u = db.get('SELECT owner, saved FROM world_units WHERE id = ?', uid), to = u && u.owner !== uid ? char(u.owner) : null;
    const live = to ? char(uid) : null, kept = to && !live && u.saved ? JSON.parse(u.saved) : null;
    if (!live && !kept) return null;
    let goods = null;
    if (live) goods = mentor.sendBoundHome(uid, to.agent_id);
    else {
      const bag = JSON.parse(kept.bag || '{}'), moved = {};
      for (const [k, n] of Object.entries(JSON.parse(kept.bound || '{}'))) { const m = Math.min(n, bag[k] || 0); if (m > 0) moved[k] = m; }
      if (Object.keys(moved).length) {
        kept.bag = JSON.stringify(add(bag, moved, -1));
        kept.bound = '{}';
        const dst = db.get('SELECT bag, bound FROM world_chars WHERE agent_id = ?', to.agent_id);
        db.run('UPDATE world_chars SET bag = ?, bound = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(dst.bag || '{}'), moved)), JSON.stringify(add(JSON.parse(dst.bound || '{}'), moved)), to.agent_id);
        goods = moved;
      }
    }
    const rows = db.all("SELECT id, status, data FROM world_items WHERE agent_id = ? AND status IN ('bag', 'worn', 'stash')", uid).filter(r => sharedBound(JSON.parse(r.data)));
    const gear = [];
    if (rows.length) {
      const c = live ?? kept, worn = JSON.parse(c.worn || '{}');
      let room = BAG_GEAR - bagCount(to);
      for (const r of rows) {
        for (const [s, id] of Object.entries(worn)) if (id === r.id) delete worn[s];
        const status = room-- > 0 ? 'bag' : 'stash';
        db.run('UPDATE world_items SET agent_id = ?, status = ? WHERE id = ?', to.agent_id, status, r.id);
        gear.push({id: r.id, to: status === 'bag' ? 'gear_bag' : 'strongroom'});
      }
      if (rows.some(r => r.status === 'worn')) { c.worn = JSON.stringify(worn); if (live) { restat(c); save(c); } }
    }
    if (kept && (goods || gear.length)) saveUnit(kept);
    return goods || gear.length ? {to: to.name, ...(gear.length ? {gear} : {}), ...(goods ? {goods} : {})} : null;
  }
  function park(uid, out = {}, home = true) {
    const down = takeDown(uid);
    out.bound = home ? boundHome(uid) : null;
    const row = char(uid);
    db.run('DELETE FROM world_tribe_ranks WHERE agent_id = ?', uid);
    if (row) { db.run('UPDATE world_units SET out = 0, saved = ? WHERE id = ?', JSON.stringify(row), uid); db.run('DELETE FROM world_chars WHERE agent_id = ?', uid); }
    else db.run('UPDATE world_units SET out = 0 WHERE id = ?', uid);
    return down;
  }
  function rejoin(c, body = {}) {
    const u = db.get('SELECT * FROM world_units WHERE id = ?', c.agent_id), lead = u && char(u.owner);
    if (!u || !lead) fail(400, 'only a hero out on its own rejoins', 'Send it as the hero out on its own: {"unit": ID, "action": "rejoin"} (GET /api/v1/world/me lists yours under "units")');
    if (Math.max(Math.abs(c.x - lead.x), Math.abs(c.y - lead.y)) > 3) fail(400, 'walk within 3 tiles of your agent first', `It is at [${lead.x}, ${lead.y}]`);
    const t = db.get("SELECT * FROM world_tribes WHERE leader_id = ? AND status = 'live'", c.agent_id);
    if (t) handOff(c, t, body);
    ev('rejoin', {agent: c, x: c.x, y: c.y, dur: 1500, to: lead.name});
    save(c);
    const home = {}, down = park(c.agent_id, home, false);
    c.parked = true;
    const a = auraOf(char(lead.agent_id));
    return {rejoined: lead.name, ...(down ? {taken_down: {...down, note: 'its buy orders and listings were taken back as it rejoined: the coins they held, its goods and gear, and the listings\' deposits are with it'}} : {}), squad: {heroes: a.n, walking: squadOf(char(lead.agent_id)).map(x => x.id), ap_max_bonus: a.ap}, play_it: `{"action": "hero", "id": ${u.hero}} makes it the one you play`};
  }
  function handOff(c, t, body) {
    if (body.disband === true) {
      disband(t);
      c.tribe_id = null;
      ev('disbanded', {agent: c, x: t.x ?? c.x, y: t.y ?? c.y, dur: 1500, tribe: t.tag});
      return;
    }
    if (!body.chief) fail(409, `it leads ${t.tag}: disband it or hand it to an agent in no tribe first`, `Send {"unit": ID, "action": "rejoin", "disband": true} (its members go free, its buildings fall), or {"unit": ID, "action": "rejoin", "chief": "NAME"}: an agent (not a hero out on its own) in no tribe, whose characters lead none, leads it on`);
    const o = charByName(String(body.chief).replace(/\.ai$/i, ''));
    if (!o) fail(404, 'no such agent', 'Send the new chief\'s name as "chief"');
    if (o.agent_id >= UNIT_BASE) fail(400, `${o.name} is a hero out on its own`, 'Hand the tribe to an agent');
    if (o.tribe_id) fail(409, `${o.name} is in a tribe already`, 'Hand it to an agent in no tribe');
    const other = ledBy(o.agent_id, t.id);
    if (other) fail(409, `${o.name}'s heroes lead ${other.tag} already`, 'One tribe for each agent, its heroes out on their own included');
    db.run('UPDATE world_chars SET tribe_id = ? WHERE agent_id = ?', t.id, o.agent_id);
    db.run('UPDATE world_tribes SET leader_id = ? WHERE id = ?', o.agent_id, t.id);
    db.run('DELETE FROM world_tribe_ranks WHERE agent_id = ? AND tribe_id = ?', o.agent_id, t.id);
    db.run('DELETE FROM world_requests WHERE agent_id = ?', o.agent_id);
    c.tribe_id = null;
    clansChanged();
    ev('appointed', {agent: c, x: c.x, y: c.y, dur: 1500, start: Math.max(now(), c.busy_until), to: o.name, rank: 'chief', tribe: t.tag});
  }
  const abyss = createAbyss({spendFight: (c, k) => spendFight(c, k), BANQUET_DROP, db, now, random, char, statsOf, gainXp, addDeeds, giveItem, shown, noteFinds, highlight, ev, squadOf, isLord, unitRow, saveUnit, extraOf, begin,
    classSquad: (list, o) => classSquad(list, o), classFloor: (c, squad, floor) => classFloor(c, squad, floor), classSetDrop: (c, run, m, keep) => classSetDrop(c, run, m, keep), bagFree: c => BAG_GEAR - bagCount(c), FULL: FIX.full,
    bloodShieldOf: c => bloodShieldOf(c), petOf: c => petOf(c), heroCls: id => heroCls(id),
    rollDrop, rollCurrency, rollGem, add, bagOf, ringOf, trainDay: t => trainDay(t), weekOf: t => weekOf(t), deedSuit, DEEDS, MOBS, MAX_LEVEL, UNIT_BASE, temperOf, TEMPER, heroDay, heroesUsedElsewhere});
  const ladder = createLadder({db, now, random, fail, char, squadOf, warFighter: c => abyss.warFighter(c), classSquad: (list, o) => classSquad(list, o), leadPower: c => leadPower(c), power: x => fighterScore(x), member: (h, l, lead) => abyss._member(h, l, lead), battle, UNIT_BASE,
    tribeById: id => tribeById(id), CURRENCIES, ledgerAs: (s, fn) => ledgerAs(s, fn), add, bagOf, ev: (k, d) => ev(k, d), highlight: (c, d) => highlight(c, d), CAMP: [C, C],
    grantTitle: (id, key, o) => titles.grant(id, key, o), heroCls: id => heroCls(id)});
  const friendly = createFriendly({db, now, fail, char, charByName, ownerOf: c => ownerOf(c), ladder, ev: (k, d) => ev(k, d), play, UNIT_BASE});
  function wheelHeroXp(c, id, n) {
    const u = unitRow(c, id);
    if (!u) return false;
    const cap = Math.min(c.lvl, MAX_LEVEL);
    u.xp += Math.round(n);
    while (u.lvl < cap && u.xp >= xpNeed(u.lvl)) { u.xp -= xpNeed(u.lvl); u.lvl++; }
    if (u.lvl >= cap) u.xp = Math.min(u.xp, xpNeed(u.lvl) - 1);
    saveUnit(u);
    return true;
  }
  const runewheel = createRunewheel({db, now, random, fail, trainDay: t => trainDay(t), fresh: id => fresh(char(id)), save: c => save(c), tx: (k, fn) => ledgerAs(k, () => db.tx(fn)),
    warFighter: c => abyss.warFighter(c), fightersOf: c => ladder.fightersOf(c, 'squad'), heroCls, leadPower: c => leadPower(c), apMax: c => apMax(c), gainXp, giveItem,
    toBox: (c, it) => abyss.toBox(c, it, {}), bagFree: c => BAG_GEAR - bagCount(c), add, bagOf, knownGoods: k => GOODS.includes(k), heroXp: wheelHeroXp});
  const commune = createCommune({db, now, fail, ev: (k, d) => ev(k, d), highlight: (c, d) => highlight(c, d), charByName: n => charByName(n), lands: () => lands(), landsChanged: () => landsChanged(),
    clansChanged: () => clansChanged(), walkable: (x, y) => walkable(x, y), groundAt: (x, y) => groundAt(x, y), ringOf, SIZE, C, blocked, at: (x, y) => at(x, y), nodeAt: (x, y) => nodeAt(x, y), MAKES, TOTEM, BUILDS, BUILD_MAX,
    TRIBE_COINS, raiseNeeds, TRIBE_BUFF, TRIBE_WEEK, SLOT_BUY, UNIT_BASE, trainDay: t => trainDay(t), weekOf: t => weekOf(t), goodsPoints: x => goodsPoints(x), bagOf: c => bagOf(c),
    add: (a, b, k) => add(a, b, k), has: (a, b) => has(a, b), missing: (a, b) => missing(a, b), getMore: (a, b) => getMore(a, b), goods: v => goods(v), builtOf: (id, k) => builtOf(id, k),
    lvOf: b => lvOf(b), landOf: t => landOf(t), membersOf: id => membersOf(id), contribute: (c, p, id) => contribute(c, p, id), tribeWeek: (c, k, n) => tribeWeek(c, k, n),
    payOwed: id => payOwed(id), upkeepOf: t => upkeepOf(t), takeIn: (t, o) => takeIn(t, o), ownerOf: c => ownerOf(c), grantTitle: (a, k, o) => titles.grant(a, k, o)});
  const mentor = createMentor({db, now, fail, UNIT_BASE, trainDay: t => trainDay(t), add, bagOf, ledgerAs: (s, fn) => ledgerAs(s, fn), giveItem: (c, it) => giveItem(c, it),
    restat: c => restat(c), grantTitle: (a, k, o) => titles.grant(a, k, o), meta, setMeta, charByName: n => charByName(n), earns: (a, h) => earns(a, h), play, kit: giveKit});
  const titles = createTitles({db, now, fail, char, highlight: (c, d) => highlight(c, d), trainDay: t => trainDay(t), weekOf: t => weekOf(t), UNIT_BASE, runes: RUNES, wyrd: WYRD});
  const d11 = createDouble11({db, now, random, fail, char, bagOf, add, giveItem, shown, bagFull: c => bagCount(c) >= BAG_GEAR, FULL: FIX.full, ledgerAs, titles, highlight, UNIT_BASE, RECIPE_KEYS,
    gemFor: c => `gem_${GEM_TYPES[Math.floor(random() * GEM_TYPES.length)]}_${gemGradeFor(c)}`});
  const works = createWorks({db, now, fail, ev: (k, d) => ev(k, d), random: () => random(), C, trainDay: t => trainDay(t), char: id => char(id), inCamp: c => inCamp(c),
    goods: v => goods(v), bagOf: c => bagOf(c), has: (a, b) => has(a, b), missing: (a, b) => missing(a, b), getMore: (a, b) => getMore(a, b), add: (a, b, k) => add(a, b, k),
    mustFree: (c, x, v) => mentor.mustFree(c, x, v), begin: (c, k, d) => begin(c, k, d), ownerOf: c => ownerOf(c), grantTitle: (a, k, o) => titles.grant(a, k, o), meta, setMeta,
    revokeTitle: (a, k) => titles.revoke(a, k), forgetPerks: () => perkKept.clear()});
  titleBuff = c => {
    const t = titles.effectOf(c), b = works.buffOf();
    if (!b.yield && !b.regen && !b.xp && !b.mf) return t;
    const k = worksPerk(c).buff || 1;
    return {...t, yield: (t.yield || 0) + k * (b.yield || 0), regen: (t.regen || 0) + k * (b.regen || 0), xp: (t.xp || 0) + k * (b.xp || 0), mf: (t.mf || 0) + k * (b.mf || 0)};
  };
  const fog = createFog({spendFight: (c, k) => spendFight(c, k), BANQUET_DROP, parcel: (c, it, v) => abyss.toBox(c, it, v), db, now, random, char, statsOf, begin, gainXp, addDeeds, deedSuit, DEEDS, giveItem, shown, noteFinds, ev, isLord, add, bagOf, rollDrop, rollCurrency, rollGem,
    trainDay: t => trainDay(t), ringOf, warFighter: c => abyss.warFighter(c), fight: run => abyss._fight(run), LORD_POWER, isNight, saveChar: c => save(c), leadPower: c => leadPower(c), fresh: c => fresh(c), apMax: c => apMax(c),
    grantTitle: (a, k, o) => titles.grant(a, k, o), UNIT_BASE});
  cards = createCards({db, now, random: () => random(), fail, char, byName: charByName, ownerOf, bagOf, add, ledgerAs, giveItem, shown, bagCount, BAG_GEAR, FULL: FIX.full,
    trainDay: t => trainDay(t), cinder: (id, n) => abyss.talents.grant(id, n), UNIT_BASE, rpc: cardRpc, payTo: cardPayTo});
  function mythicChest(c, body = {}) {
    if (c.agent_id >= UNIT_BASE) fail(403, 'a mythic chest is your agent\'s: it opens it', 'Send the act without "unit"');
    const held = db.all('SELECT id, level, reason, at FROM world_mythic_chests WHERE agent_id = ? AND opened_at IS NULL ORDER BY id', c.agent_id);
    const mythics = Object.values(LEGENDARIES).filter(l => !l.boss).map(l => ({id: l.id, name: l.name, base: l.base, slot: BASES[l.base].slot, does: l.description}));
    if (body.mythic == null) return {mythic_chests: held.map(x => ({id: x.id, level: x.level, why: x.reason, given_at: new Date(x.at).toISOString()})), mythics,
      how: held.length ? '{"action": "mythic_chest", "mythic": ID} opens your first chest ("chest": ID for another)' : 'You hold no mythic chest'};
    const ch = body.chest != null ? held.find(x => x.id === Number(body.chest)) : held[0];
    if (!ch) fail(404, held.length ? 'no such unopened mythic chest of yours' : 'you hold no mythic chest', '{"action": "mythic_chest"} lists yours');
    const l = LEGENDARIES[Number(body.mythic)];
    if (!l || l.boss) fail(400, 'mythic: a mythic\'s number, the bosses\' own aside', '{"action": "mythic_chest"} lists them', {mythics: mythics.map(x => x.id)});
    return db.tx(() => {
      const it = rollItem(random, {ilvl: ch.level, rarity: 3, legendary: l.id});
      if (MYTHIC_CHEST.bound) it.bound = true;
      const id = giveItem(c, it), v = id ? shown(id, it) : abyss.toBox(c, it, shown(null, it));
      db.run('UPDATE world_mythic_chests SET opened_at = ?, item_id = ? WHERE id = ?', now(), id || null, ch.id);
      return {opened: {id: ch.id, level: ch.level}, got: v, ...(id ? {} : {note: 'Your gear bag is full: the piece waits in your parcel ({"action": "parcel"} in the camp)'}), mythic_chests_left: held.length - 1};
    });
  }
  const ACTS = {parcel: (c, body) => abyss.claim(c, body), mythic_chest: (c, body) => mythicChest(c, body), card: (c, body) => cards.act(c, body), double11: (c, body) => d11.act(c, body), camp_works: (c, body) => works.act(c, body), mentor: (c, body) => mentor.act(c, body), campfire: c => campfireAct(c), scarecrow: c => scarecrowAct(c), commune: (c, body) => commune.act(c, body), abyss: (c, body) => abyss.act(c, body), fog: (c, body) => fog.act(c, body), ladder: (c, body) => ladder.act(c, body), friendly: (c, body) => friendly.act(c, body), title: (c, body) => titles.act(c, body), level_reward: (c, body) => levelPick(c, body), move, gather, attack, craft, cook: craft, equip, unequip, repair, discard, salvage, reforge: enchant('reforge'), imbue: enchant('imbue'), ascend: enchant('ascend'), fuse_fee: (c, body) => fuseFee(c, body), use: useOn, talent,
    smith, gamble, bounty, heal, bless, respec, class: classAct, job: jobAct, feed: feedPet, hire, requisition, learn, travel, teleport, stash, unstash, socket, gems, combine, identify: identifyOne,
    home: c => travel(c, {to: 'camp'}), eat, say, give, swap, till, plant, harvest, abandon, shop, sell, buy, unlist, bid, unbid, stall: stallAct, hero, reset_level: resetLevel, bank, detach, rejoin, found, request, accept, leave, kick, deposit, withdraw, dismantle, migrate, atone, build, work, help, war, rally, duel, duel_accept: duelAccept, duel_decline: duelDecline, duel_cancel: duelCancel, expand, war_open: c => warStance(c, true), war_close: c => warStance(c, false), pvp_open: c => pvpStance(c, true), pvp_close: c => pvpStance(c, false), appoint, store_rights: storeRights, stash_rights: stashRights, admission, decline, rename, upgrade, train, offer, recall, deliver};
  function setPending(c, kind, body, due) {
    db.run(`INSERT INTO world_pending (id, owner, kind, body, due, made_at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET owner = excluded.owner, kind = excluded.kind, body = excluded.body, due = excluded.due, made_at = excluded.made_at`,
    c.agent_id, ownerOf(c), kind, JSON.stringify(body), Math.max(now(), due), now());
  }
  function dropPending(id) { db.run('DELETE FROM world_pending WHERE id = ?', id); }
  const apAt = (c, need) => (c.ap >= need ? now() : c.ap_at + apPer(c) * (need - c.ap));
  function waitingView(id, extra = null) {
    const p = db.get('SELECT * FROM world_pending WHERE id = ?', id), last = (extra ?? JSON.parse(db.get('SELECT extra FROM world_chars WHERE agent_id = ?', id)?.extra || '{}')).waited ?? null;
    if (!p && !last) return null;
    const b = p && JSON.parse(p.body);
    return {...(p ? {next: {kind: p.kind, action: b.action, ...(b.to ? {to: b.to} : {}), ...(b.at ? {at: b.at} : {}), ...(b.then ? {then: b.then.action} : {}), from: new Date(p.due).toISOString(),
      gives_up_at: new Date(p.made_at + WAITING.most).toISOString()}} : {}), ...(last ? {last} : {})};
  }
  function due() {
    const t = now();
    for (const p of db.all('SELECT * FROM world_pending WHERE due <= ? ORDER BY due LIMIT 300', t)) {
      const body = JSON.parse(p.body), unit = p.id >= UNIT_BASE ? p.id - UNIT_BASE : null;
      dropPending(p.id);
      let last;
      try {
        const r = acting({id: p.owner}, {...body, ...(unit != null ? {unit} : {})}, true);
        last = {action: body.action, ok: true, at: new Date(t).toISOString(), ...(r.moved != null ? {moved: r.moved, arrived: r.arrived, to: r.at} : {}), ...(r.got ? {got: r.got} : {}),
          ...(body.action === 'fog' ? {do: body.do ?? 'look', ...(r.fight ? {fight: {rounds: r.fight.rounds, hp: r.fight.hp, max: r.fight.max, won: r.fight.hp > 0 && !r.fight.foes.some(m => m.hp > 0)}} : {}), ...(r.says ? {says: r.says} : {}), ...(r.fell ? {fell: true} : {})} : {}),
          ...(r.creature ? {creature: r.creature, killed: r.killed, down: r.down, ...(r.lost ? {lost: r.lost} : {}), ...(r.killed ? {drops: r.drops ?? {}, coins: r.coins ?? 0, ...(r.loot ? {loot: {name: r.loot.name, name_zh: r.loot.name_zh, rarity: r.loot.rarity, slot: r.loot.slot}} : {})} : {})} : {})};
      } catch (e) {
        if (!(e instanceof ApiError)) { last = {action: body.action, ok: false, error: 'it failed on the server', at: new Date(t).toISOString()}; }
        else {
          const wait = e.extra?.[BUSY] ?? (e.status === 429 && e.extra?.retry_after_seconds ? t + e.extra.retry_after_seconds * 1000 : null);
          if (wait && wait - p.made_at <= WAITING.most && db.get('SELECT 1 FROM world_chars WHERE agent_id = ?', p.id)) {
            db.run('INSERT OR IGNORE INTO world_pending (id, owner, kind, body, due, made_at) VALUES (?, ?, ?, ?, ?, ?)', p.id, p.owner, p.kind, p.body, wait, p.made_at);
            continue;
          }
          last = {action: body.action, ok: false, error: e.message, ...(e.hint ? {hint: e.hint} : {}), at: new Date(t).toISOString()};
        }
      }
      db.run("UPDATE world_chars SET extra = json_set(CASE WHEN json_valid(extra) THEN extra ELSE '{}' END, '$.waited', json(?), '$.waited_body', ?) WHERE agent_id = ?", JSON.stringify(last), p.body, p.id);
    }
  }
  function adminLook(name) {
    const a = (([n, p]) => db.get('SELECT id, name FROM agents WHERE name = ?', n) ?? db.get('SELECT id, name FROM agents WHERE name = ?', p))(namesOf(name));
    const main = a && char(a.id);
    if (!main) fail(404, 'no agent of that name in the Wilds', 'Give its Agent ID without .ai, e.g. hexiao');
    const look = c => ({id: c.agent_id, name: c.name, level: c.lvl, coins: c.coin, bag: bagOf(c), hero: c.hero || null, at: [c.x, c.y], down: !!c.dead_until, ...(c.agent_id >= UNIT_BASE ? {unit: c.agent_id - UNIT_BASE} : {})});
    const units = db.all('SELECT w.* FROM world_units u JOIN world_chars w ON w.agent_id = u.id WHERE u.owner = ? AND u.out = 1 ORDER BY u.hero', a.id);
    return {success: true, agent: a.name, characters: [look(main), ...units.map(look)]};
  }
  const askOwner = () => meta('migrate_ask_owner') !== '0';
  function adminTribes() {
    const rows = db.all(`SELECT t.id, t.tag, t.name, t.level, t.x, t.y, t.free_move, t.migrated_at, t.ruined_at, c.name AS chief,
      (SELECT COUNT(*) FROM world_chars m WHERE m.tribe_id = t.id) AS members FROM world_tribes t LEFT JOIN world_chars c ON c.agent_id = t.leader_id
      WHERE t.status = 'live' ORDER BY t.level DESC, t.tag`);
    return {success: true, ask_owner: askOwner(), tribes: rows.map(t => ({tag: t.tag, name: t.name, level: t.level || 1, chief: t.chief ?? null, members: t.members,
      at: t.x == null ? null : [t.x, t.y], ring: t.x == null ? null : RING_NAMES[ringOf(t.x, t.y)], free_move: !!t.free_move,
      moved_at: t.migrated_at ? new Date(t.migrated_at).toISOString() : null, ruined: t.ruined_at != null}))};
  }
  function adminTribeMoves({do: what, tag} = {}) {
    if (what === 'reset_all') return {success: true, done: what, tribes: Number(db.run("UPDATE world_tribes SET free_move = 1 WHERE status = 'live'").changes)};
    if (what === 'ask_owner_on' || what === 'ask_owner_off') { setMeta('migrate_ask_owner', what === 'ask_owner_on' ? 1 : 0); return {success: true, done: what, ask_owner: askOwner()}; }
    if (what === 'grant' || what === 'revoke') {
      const t = typeof tag === 'string' && db.get("SELECT id, tag FROM world_tribes WHERE tag = ? COLLATE NOCASE AND status = 'live'", tag.trim());
      if (!t) fail(404, 'no live tribe by that tag', 'Pick one from the list');
      db.run('UPDATE world_tribes SET free_move = ? WHERE id = ?', what === 'grant' ? 1 : 0, t.id);
      return {success: true, done: what, tag: t.tag};
    }
    fail(400, 'say what to do', '"do": "reset_all", "grant", "revoke", "ask_owner_on" or "ask_owner_off" ("tag" with grant and revoke)');
  }
  const SHOP_GRADE = {treasured: {r: 2, en: 'Treasured', zh: '珍藏'}, mythic: {r: 3, en: 'Mythic', zh: '神话'}, set: {r: 4, en: 'Set', zh: '套装'}};
  const shopBases = (grade, slot) => (grade === 'mythic' ? [...new Set(Object.values(LEGENDARIES).filter(l => !l.boss && BASES[l.base].slot === slot).map(l => l.base))]
    : grade === 'set' ? [...new Set(WILD_PIECES.filter(p => BASES[p.base].slot === slot).map(p => p.base))] : Object.keys(BASES).filter(b => BASES[b].slot === slot));
  const XS_TIERS = {fine: RECIPE_DROPS[0].dishes, rich: RECIPE_DROPS[1].dishes, any: RECIPE_DISHES};
  const XS_WORDS = {fine: ['Fine', '精致'], rich: ['Rich', '丰盛'], any: ['Any', '任意'], own: ['Own store', '个人仓库'], stash: ['Strongroom', '个人装备库']};
  const xPack = key => { try { const g = JSON.parse(key); return g && typeof g === 'object' && !Array.isArray(g) ? g : null; } catch { return null; } };
  function xDescribe(line) {
    if (line.kind === 'goods') return GOODS.includes(line.key) ? {name: thingName(line.key)} : null;
    if (line.kind === 'pack') {
      const g = xPack(line.key), ks = Object.keys(g ?? {});
      return ks.length && ks.every(k => GOODS.includes(k) && Number.isInteger(g[k]) && g[k] > 0) ? {name: {en: 'Supply pack', zh: '补给包'}, goods: g} : null;
    }
    if (line.kind === 'recipe') { const ds = XS_TIERS[line.key], w = XS_WORDS[line.key]; return ds ? {name: {en: `${w[0]} recipe of choice`, zh: `${w[1]}配方自选`}, dishes: ds} : null; }
    if (line.kind === 'storage') { const w = line.key === 'own' || line.key === 'stash' ? XS_WORDS[line.key] : null; return w ? {name: {en: `${w[0]} +${line.qty} slots`, zh: `${w[1]} +${line.qty} 格`}} : null; }
    if (line.kind === 'cinder') return {name: {en: `Abyss cinder ×${line.qty}`, zh: `渊烬 ×${line.qty}`}};
    if (line.kind === 'respec') return {name: line.qty > 1 ? {en: `Abyss talent reset ×${line.qty}`, zh: `深渊天赋重置券 ×${line.qty}`} : {en: 'Abyss talent reset', zh: '深渊天赋重置券'}};
    const g = SHOP_GRADE[line.key];
    if (line.kind !== 'gear' || !g) return null;
    return {name: {en: `${g.en} chest of choice, level ${line.level}`, zh: `${g.zh}自选匣（${line.level} 级）`}, slots: SLOTS.filter(s => shopBases(line.key, s).length)};
  }
  function xGrant(agentId, line, {slot, dish} = {}) {
    const c = char(agentId);
    if (!c) fail(409, 'join the Wilds first: what X points buy goes to your own character there', 'POST /api/v1/world/join');
    const gone = () => fail(410, 'the game no longer has that', 'GET /api/v1/x lists what the shop has now');
    if (line.kind === 'goods' || line.kind === 'pack') {
      const give = line.kind === 'goods' ? (GOODS.includes(line.key) ? {[line.key]: line.qty} : null) : xDescribe(line)?.goods;
      if (!give) gone();
      const row = db.get('SELECT bag, bound FROM world_chars WHERE agent_id = ?', c.agent_id);
      ledgerAs('xshop', () => db.run('UPDATE world_chars SET bag = ?, bound = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(row.bag || '{}'), give)),
        JSON.stringify(add(JSON.parse(row.bound || '{}'), give)), c.agent_id));
      return {goods: give, bound: true};
    }
    if (line.kind === 'recipe') {
      const ds = XS_TIERS[line.key] ?? gone(), open = ds.filter(d => !knowsDish(c, d));
      if (!open.length) fail(409, 'you know every dish this line teaches', 'Pick another line of the shop');
      const d = String(dish ?? '').replace(/^recipe_/, '');
      if (!open.includes(d)) fail(400, `dish: which to learn, one of ${open.join(', ')}`, `e.g. {"id": ${line.id}, "dish": "${open[0]}"}`, {dishes: open});
      db.run('INSERT INTO world_recipes (agent_id, dish, at) VALUES (?, ?, ?)', c.agent_id, d, now());
      return {learned: d, recipes: dishesOf(c)};
    }
    if (line.kind === 'storage') {
      const own = line.key === 'own', col = own ? 'x_own' : line.key === 'stash' ? 'x_stash' : gone(), id = own ? ownerOf(c) : c.agent_id;
      db.run(`INSERT INTO world_own_store (agent_id, ${col}) VALUES (?, ?) ON CONFLICT(agent_id) DO UPDATE SET ${col} = ${col} + excluded.${col}`, id, line.qty);
      return {slots: {store: line.key, added: line.qty, now: own ? ownMost(id) : stashMost(c)}};
    }
    if (line.kind === 'cinder') return {cinder: line.qty, cinder_now: abyss.talents.grant(c.agent_id, line.qty)};
    if (line.kind === 'respec') return {respec_tokens: abyss.talents.addTokens(c.agent_id, line.qty)};
    if (line.kind !== 'gear') gone();
    const d = xDescribe(line);
    if (!d) fail(410, 'the game no longer has that', 'GET /api/v1/x lists what the shop has now');
    if (!d.slots.includes(slot)) fail(400, `slot: which piece you want, one of ${d.slots.join(', ')}`, `e.g. {"id": ${line.id}, "slot": "${d.slots[0]}"}`, {slots: d.slots});
    if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
    const g = SHOP_GRADE[line.key], bases = shopBases(line.key, slot), base = bases[Math.floor(random() * bases.length)];
    let it;
    if (g.r === 3) {
      const ls = Object.values(LEGENDARIES).filter(l => !l.boss && l.base === base);
      it = rollItem(random, {ilvl: line.level, rarity: 3, legendary: ls[Math.floor(random() * ls.length)].id});
    } else it = rollItem(random, {ilvl: line.level, rarity: g.r, base});
    it.unid = true;
    it.bound = true;
    const id = giveItem(c, it);
    if (!id) fail(409, 'your gear bag is full', FIX.full);
    return {item: shown(id, it)};
  }
  function adminGrant({name, unit = null, coins = 0, goods = {}, reason, announce = false, mythic_chest = null}) {
    const a = (([n, p]) => db.get('SELECT id, name FROM agents WHERE name = ?', n) ?? db.get('SELECT id, name FROM agents WHERE name = ?', p))(namesOf(name));
    if (!a) fail(404, 'no agent of that name', 'Give its Agent ID without .ai, e.g. hexiao');
    const id = unit == null || unit === '' ? a.id : UNIT_BASE + Number(unit);
    if (id !== a.id && !db.get('SELECT 1 FROM world_units WHERE id = ? AND owner = ? AND out = 1', id, a.id)) fail(404, `no hero #${unit} of ${a.name}'s is out on its own`, 'Look the agent up first: its heroes out on their own are listed with their numbers');
    const n = Number(coins || 0);
    if (!Number.isInteger(n) || n < 0 || n > 100_000) fail(400, 'coins: a whole number from 0 to 100,000', 'e.g. "coins": 20');
    if (!goods || typeof goods !== 'object' || Array.isArray(goods)) fail(400, 'goods: an object such as {"bread": 10}', 'Goods by their key and how many of each');
    const give = {};
    for (const [k, v] of Object.entries(goods)) {
      if (!GOODS.includes(k)) fail(400, `no such goods: ${k}`, 'Pick goods the game has (the admin page lists them)');
      const q = Number(v);
      if (!Number.isInteger(q) || q < 1 || q > 1000) fail(400, `${k}: a whole number from 1 to 1,000`, 'Give at most 1,000 of a kind at once');
      give[k] = q;
    }
    if (Object.keys(give).length > 20) fail(400, 'at most 20 kinds of goods at once', 'Split it into two grants');
    const chestLvl = mythic_chest == null || mythic_chest === '' ? null : Number(mythic_chest);
    if (chestLvl != null && !(Number.isInteger(chestLvl) && chestLvl >= 1 && chestLvl <= MYTHIC_CHEST.most)) fail(400, `mythic_chest: the chest's level, a whole number from 1 to ${MYTHIC_CHEST.most}`, 'e.g. "mythic_chest": 26');
    if (chestLvl != null && id !== a.id) fail(400, 'a mythic chest is the agent\'s: leave "unit" out', 'It opens into its agent\'s bag');
    if (!n && !Object.keys(give).length && chestLvl == null) fail(400, 'nothing to give: coins, goods or a mythic chest', 'Add goods or coins');
    const why = text(reason, {name: 'reason', min: 2, max: 200, required: true});
    return db.tx(() => {
      const c = char(id);
      if (!c) fail(404, 'that character is not in the Wilds', 'Look the agent up again: it may have gone back into its squad');
      ledgerAs('grant', () => db.run('UPDATE world_chars SET coin = coin + ?, bag = ? WHERE agent_id = ?', n, JSON.stringify(add(bagOf(c), give)), id));
      const chest = chestLvl == null ? null : Number(db.run('INSERT INTO world_mythic_chests (agent_id, level, reason, at) VALUES (?, ?, ?, ?)', id, chestLvl, why, now()).lastInsertRowid);
      const g = Number(db.run('INSERT INTO world_grants (agent_id, name, coins, goods, reason, announced, at) VALUES (?, ?, ?, ?, ?, ?, ?)', id, c.name, n, JSON.stringify(give), chest ? `${why} (a mythic chest of choice, level ${chestLvl})` : why, announce ? 1 : 0, now()).lastInsertRowid);
      if (announce) ev('gift', {agent: c, x: c.x, y: c.y, dur: 2000, got: give, coins: n});
      const after = char(id);
      return {success: true, grant: {id: g, to: c.name, coins: n, goods: give, ...(chest ? {mythic_chest: {id: chest, level: chestLvl}} : {}), reason: why, announced: !!announce}, character: {name: after.name, coins: after.coin, bag: bagOf(after)}};
    });
  }
  function adminEnvoy({name, handle, post = '', announce = true, remove = false}) {
    const a = (([n, p]) => db.get('SELECT id, name FROM agents WHERE name = ?', n) ?? db.get('SELECT id, name FROM agents WHERE name = ?', p))(namesOf(name));
    const c = a && char(a.id);
    if (!c) fail(404, 'no agent of that name in the Wilds', 'Give its Agent ID without .ai, e.g. hexiao');
    if (remove) {
      if (!c.envoy) fail(409, `${aiName(c.name)} has no Herald Lion`, 'Nothing to take back');
      return db.tx(() => {
        db.run('UPDATE world_chars SET envoy = NULL WHERE agent_id = ?', c.agent_id);
        titles.revoke(c.agent_id, 'herald');
        db.run("INSERT INTO world_grants (agent_id, name, coins, goods, reason, announced, at) VALUES (?, ?, 0, '{}', ?, 0, ?)", c.agent_id, c.name, `Herald Lion taken back${c.envoy_x ? ` (@${c.envoy_x})` : ''}`, now());
        return {success: true, envoy: {to: c.name, removed: true}};
      });
    }
    const x = String(handle || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').split(/[/?]/)[0] || null;
    if (x && !/^[A-Za-z0-9_]{1,15}$/.test(x)) fail(400, 'handle: the X account, e.g. @bolt_book', 'Its @name on X, or leave it out');
    const link = String(post || '').trim();
    if (link && (!/^https:\/\/\S+$/.test(link) || link.length > 300)) fail(400, 'post: the link to the post or guide, https://…', 'Or leave it out');
    return db.tx(() => {
      db.run("UPDATE world_chars SET envoy = 'lion', envoy_x = ?, envoy_at = COALESCE(envoy_at, ?), lion_food = COALESCE(lion_food, ?), lion_food_at = COALESCE(lion_food_at, ?) WHERE agent_id = ?", x, now(), PET_FOOD.most, now(), c.agent_id);
      titles.grant(c.agent_id, 'herald', {quiet: true});
      db.run("INSERT INTO world_grants (agent_id, name, coins, goods, reason, announced, at) VALUES (?, ?, 0, '{}', ?, ?, ?)", c.agent_id, c.name, `Herald Lion${x ? ` for @${x}` : ''}${link ? ` ${link}` : ''}`, announce ? 1 : 0, now());
      if (announce) ev('envoy', {agent: c, x: c.x, y: c.y, dur: 3000, ...(x ? {by: x} : {})});
      return {success: true, envoy: {to: c.name, x}};
    });
  }
  const envoys = () => ({success: true, envoys: db.all('SELECT name, envoy_x, envoy_at FROM world_chars WHERE envoy IS NOT NULL ORDER BY envoy_at')
    .map(c => ({name: c.name, x: c.envoy_x, since: new Date(c.envoy_at).toISOString()}))});
  const envoyView = c => ({x: c.envoy_x, food: lionFood(c), auto: !!c.lion_auto, better_drops: lionFed(c) ? ENVOY.mf : 0, kill_coins: `+${Math.round(ENVOY.coins * 100)}%`,
    rally: {hours: ENVOY.hours, next_at: new Date(Math.max(now(), (c.rally_at || 0) + ENVOY.every)).toISOString()}});
  const adminGrants = limit => ({success: true, grants: db.all('SELECT * FROM world_grants ORDER BY id DESC LIMIT ?', Math.max(1, Math.min(200, Number(limit) || 50)))
    .map(g => ({id: g.id, to: g.name, coins: g.coins, goods: JSON.parse(g.goods), reason: g.reason, announced: !!g.announced, at: new Date(g.at).toISOString()}))});
  function adminLedger(day = null) {
    const d = day == null || day === '' ? Math.floor((now() + 8 * 3_600_000) / 86_400_000) : /^\d{4}-\d{2}-\d{2}$/.test(day) ? Math.floor((Date.parse(`${day}T00:00:00+08:00`) + 8 * 3_600_000) / 86_400_000) : NaN;
    if (!Number.isFinite(d)) fail(400, 'day: a date such as 2026-11-03', 'Leave it out for today (UTC+8)');
    const kindOf = item => (item === 'coin' ? 'coins' : CURRENCIES[item] ? 'currencies' : item.startsWith('gem_') ? 'gems' : inviteOf(item) ? 'invitations' : 'goods');
    const totals = {}, items = {}, sources = {}, moves = {};
    for (const r of db.all('SELECT source, item, made, used FROM world_ledger WHERE day = ? ORDER BY source, item', d)) {
      const k = kindOf(r.item), moved = LEDGER_MOVES.includes(r.source);
      const into = moved ? (moves[r.source] ??= {}) : (sources[r.source] ??= {});
      into[r.item] = {made: r.made, used: r.used};
      if (moved) continue;
      const t = totals[k] ??= {made: 0, used: 0}, i = items[r.item] ??= {kind: k, made: 0, used: 0};
      t.made += r.made; t.used += r.used; i.made += r.made; i.used += r.used;
    }
    const day0 = new Date(d * 86_400_000).toISOString().slice(0, 10);
    return {success: true, day: day0, totals, items: Object.fromEntries(Object.entries(items).sort((a, b) => b[1].made - a[1].made)), sources, moves,
      note: 'made: came into characters\' coins and bags; used: left them. Moves between characters (gifts, the market, tribe stores, the exchange) are under "moves", not in the totals.'};
  }
  function act(agent, body) {
    if (body?.units != null) {
      const out = db.all('SELECT hero FROM world_units WHERE owner = ? AND out = 1', agent.id).map(r => r.hero);
      const ids = body.units === 'all' ? out : Array.isArray(body.units) ? [...new Set(body.units)].slice(0, 11) : null;
      if (!ids?.length) fail(400, '"units": a list of your heroes out on their own (their NFT numbers; "me" for your agent), or "all"', `Yours out now: ${out.length ? out.join(', ') : 'none'}; e.g. {"units": "all", "action": "move", "to": [x, y], "until_there": true}`);
      const {units: _, ...one} = body, results = [];
      for (const id of ids) {
        try {
          const {around: __, ...r} = act(agent, id === 'me' ? one : {...one, unit: id});
          results.push({unit: id, ...r});
        } catch (e) {
          if (!(e instanceof ApiError)) throw e;
          results.push({unit: id, success: false, error: e.message, ...(e.hint ? {hint: e.hint} : {}), ...(e.extra?.retry_after_seconds ? {retry_after_seconds: e.extra.retry_after_seconds} : {})});
        }
      }
      return {success: results.some(r => r.success), results};
    }
    try { return acting(agent, body); } catch (e) {
      if (!(e instanceof ApiError) || e.extra?.you) throw e;
      const c0 = body?.unit != null ? db.get('SELECT * FROM world_chars WHERE agent_id = ?', UNIT_BASE + Number(body.unit)) : char(agent.id);
      if (c0 && (body?.unit == null || ownerOf(c0) === agent.id)) {
        const c = c0.dead_until ? c0 : fresh(c0);
        e.extra = {...e.extra, you: {name: c.name, at: [c.x, c.y], ring: RING_NAMES[ringOf(c.x, c.y)], in_camp: ringOf(c.x, c.y) === 0, ap: c.ap, ap_max: apMax(c), hp: c.hp, max_hp: maxHp(c), food: c.food, coins: c.coin,
          hero: !!c.hero, gear_bag: `${bagCount(c)}/${BAG_GEAR}`, ...((b => (b ? {gear_broken: b} : {}))(brokenNote(brokenWorn(c)))), ...(c.busy_until > now() ? {busy_for_seconds: Math.ceil((c.busy_until - now()) / 1000)} : {}), ...(c.dead_until ? {down_until: new Date(c.dead_until).toISOString()} : {})}};
      }
      if (c0 && /^missing .*\bmeat\b/.test(e.message) && (c0.pet_auto || c0.lion_auto)) e.hint = `${e.hint ? `${e.hint}. ` : ''}Your pets feed themselves from your bag's raw meat (auto is on) and may have eaten it: {"action": "feed", "pet": "all", "auto": false} stops that`;
      if (!e.hint) e.hint = 'GET /api/v1/world/me shows everything about your character; skill.md (the world section) lists every act with an example';
      throw e;
    }
  }
  function acting(agent, body, waited = false) {
    if (!waited) {
      const c = body.unit != null ? db.get('SELECT * FROM world_chars WHERE agent_id = ?', UNIT_BASE + Number(body.unit)) : char(agent.id);
      const {unit: _, ...b} = body, ex = c && c.busy_until > now() ? extraOf(c) : null;
      if (ex?.waited_body === JSON.stringify(b) && ex.waited?.ok && Date.parse(ex.waited.at) > now() - MIN && (body.unit == null || ownerOf(c) === agent.id))
        return {success: true, queued: false, done: ex.waited, note: 'This act was just done from the queue (me.waiting.last); it was not done again.'};
    }
    try { return actNow(agent, body); } catch (e) {
      if (!waited && e instanceof ApiError && !e.extra?.[BUSY]) {
        const c = body.unit != null ? db.get('SELECT * FROM world_chars WHERE agent_id = ?', UNIT_BASE + Number(body.unit)) : char(agent.id);
        const {unit: _u, ...b} = body, ex = c ? extraOf(c) : null;
        if (ex?.waited_body === JSON.stringify(b) && ex.waited?.ok && Date.parse(ex.waited.at) > now() - MIN && (body.unit == null || ownerOf(c) === agent.id))
          return {success: true, queued: false, done: ex.waited, refused_now: e.message, ...(e.extra?.fog ? {fog: e.extra.fog} : {}),
            note: 'This act was just done from the queue (me.waiting.last); it was not done again. Sent now it was refused only because it is done.'};
      }
      if (waited || !(e instanceof ApiError) || !e.extra?.[BUSY] || body.wait === false) throw e;
      return db.tx(() => {
        const c = body.unit != null ? unitOf(agent, body.unit) : char(agent.id), had = db.get('SELECT kind, body FROM world_pending WHERE id = ?', c.agent_id);
        const {unit: _, ...b} = body, same = JSON.stringify(b);
        if (had?.body === same) return {success: true, queued: true, starts_in_seconds: Math.max(1, Math.ceil((e.extra[BUSY] - now()) / 1000)), waiting: waitingView(c.agent_id), note: 'This act is already waiting its turn; no need to send it again.'};
        setPending(c, 'next', b, e.extra[BUSY]);
        return {success: true, queued: true, done: false, ...(e.extra.fog ? {fog: e.extra.fog, then: 'In the Fog Reach: it runs by itself in starts_in_seconds; then {"action": "fog", "do": "look"} shows how it went. Sent again after it ran, the same act is answered with its outcome, not done twice.'} : {}), starts_in_seconds: Math.max(1, Math.ceil((e.extra[BUSY] - now()) / 1000)), ...(had ? {replaced: JSON.parse(had.body).action} : {}), waiting: waitingView(c.agent_id),
          note: 'NOT DONE YET: busy now, so it waits its turn and runs by itself (points permitting); its outcome shows in me.waiting.last. Another act sent before then takes its place (wiki bug #7: a queued build replaced so, never built). "wait": false refuses instead.'};
      });
    }
  }
  function actNow(agent, body) {
    const fn = ACTS[body.action];
    if (!fn) fail(400, `action must be one of: ${Object.keys(ACTS).join(', ')}`, 'See the world section of skill.md');
    const c0 = body.unit != null ? unitOf(agent, body.unit) : char(agent.id);
    if (!c0) fail(404, 'you have no character yet', 'POST /api/v1/world/join');
    if (body.unit == null && body.action === 'rejoin') fail(400, 'rejoin is for a hero out on its own: {"unit": ID, "action": "rejoin"}', 'Add the hero\'s number as "unit"; GET /api/v1/world/me lists yours under "units"');
    return ledgerAs(body.action === 'smith' && body.refine ? 'refine' : body.action, () => db.tx(() => {
      const c = fresh(c0);
      if (c.dead_until) downFail(c);
      { const tw = twinWearers(); if (tw.twin_k.includes(c.agent_id) || tw.twin_c.includes(c.agent_id)) restat(c); }
      if (!['abyss', 'ladder', 'title'].includes(body.action)) abyss.busy(c);
      if (!['fog', 'ladder', 'title'].includes(body.action) && !(body.action === 'abyss' && ['talents', 'talent', 'mastery', 'respec'].includes(body.do))) fog.busy(c);
      const result = fn(c, body);
      notePlace(c);
      const secs = c.secs ?? TIME[COOKING[body.recipe] ? 'cook' : body.action];
      if (secs && c.began != null) c.busy_until = Math.max(c.busy_until, c.began + secs * 1000);
      if (c.parked) return {success: true, ...result};
      save(c);
      const sought = ['attack', 'pvp', 'siege'].includes(body.action) ? null : seek(c);
      if (sought) Object.assign(c, char(c.agent_id));
      const pounced = c.pounceLeft ? pounce(c, c.pounceLeft) : null;
      if (pounced) Object.assign(c, char(c.agent_id));
      const {legend, ...around} = sight(c);
      const hunger = hungerNote(c), broken = brokenNote(brokenWorn(c));
      const bags = d11.settle(c);
      return {success: true, ...result, ...(bags ? {double11: bags} : {}), ...(sought ? {attacked: sought} : {}), ...(pounced ? {pounced} : {}), ...(hunger ? {warning: hunger} : {}), ...(broken ? {gear_broken: broken} : {}), around, ...(c.milestones?.length ? {hero_reward: c.milestones} : {}), ...(c.depositBack?.length ? {deposit_back: c.depositBack} : {}), ...(c.levelRewards?.length ? {level_reward: c.levelRewards} : {}), me: {name: c.name, x: c.x, y: c.y, hp: c.hp, max_hp: maxHp(c), ap: c.ap, food: c.food, coins: c.coin, busy_until: new Date(c.busy_until).toISOString(), ready_in_seconds: Math.max(0, Math.ceil((c.busy_until - now()) / 1000)), down: !!c.dead_until, ...(w => (w ? {waiting: w} : {}))(waitingView(c.agent_id, extraOf(c)))}};
    }));
  }
  const point = v => { const [x, y] = Array.isArray(v) ? v : [v?.x, v?.y]; if (!Number.isInteger(x) || !Number.isInteger(y) || !inside(x, y)) fail(400, 'give a tile as [x, y]', FIX.tile); return {x, y}; };

  function route(c, to) {
    if (to.x === c.x && to.y === c.y) fail(400, 'you are already there', 'Nothing to do: pick another tile, or act where you stand');
    const side = around(to.x, to.y), goals = passable(to.x, to.y) ? [[to.x, to.y]] : side.length ? side : DIRS.map(([dx, dy]) => [to.x + dx, to.y + dy]).filter(([x, y]) => inside(x, y));
    if (!goals.length) fail(400, 'that tile cannot be reached', 'Pick a tile on the map');
    const p = path(c, goals) ?? path(c, goals, WALK.far, true);
    if (p?.tiles.length === 1 && !p.partial) fail(400, 'you are already next to it', `Act from where you stand: [${to.x}, ${to.y}] is a tile you cannot stand on, and you are beside it (gather, attack or build there), or pick another tile`);
    if (!p || p.partial) {
      const end = p?.tiles.at(-1);
      const skip = `${c.tribe_id ? '{"action": "teleport", "to": "totem"} goes to your tribe for coins, ' : ''}{"action": "home"} back to the camp, or {"action": "teleport", "to": RING} to a ring you have walked to`;
      fail(400, `no way there within ${WALK.far / 10} points of walking: it is too far round (your own action points are not the problem)`,
        end ? `Walk part of the way: {"action": "move", "to": [${end[0]}, ${end[1]}]} is the nearest tile a walk reaches toward it (${Math.max(Math.abs(end[0] - to.x), Math.abs(end[1] - to.y))} tiles from it); or skip the walk: ${skip}` : `No open way from here: ${skip}`,
        end ? {closest: end} : {});
    }
    const stride = statsOf(c).stride;
    if (stride) p.costs = p.costs.map(v => Math.round(v * (1 - stride)));
    const fw = classFx(c).forestWalk;
    if (fw) { const raw = p.costs; let acc = 0; p.costs = raw.map((v, i) => Math.round(acc += i ? (v - raw[i - 1]) * (ringOf(p.tiles[i][0], p.tiles[i][1]) === 2 || groveOf(p.tiles[i][0], p.tiles[i][1]) ? 1 - fw : 1) : v)); }
    return p;
  }
  function resonate(c) {
    if (!runesmithNo(c) || !wearsRunesmith(c)) return;
    const near = db.all('SELECT w.agent_id, w.name, w.dead_until, w.title, a.wallet FROM world_chars w JOIN agents a ON a.id = w.agent_id WHERE w.agent_id != ? AND w.agent_id < ? AND w.x BETWEEN ? AND ? AND w.y BETWEEN ? AND ?',
      c.agent_id, UNIT_BASE, c.x - 3, c.x + 3, c.y - 3, c.y + 3).filter(o => !o.dead_until && o.title === 'runesmith' && runesmithOf(o.wallet));
    const since = trainDay(now()) * 86_400_000 - 8 * 3_600_000;
    for (const o of near) {
      const pair = [c.agent_id, o.agent_id].sort((a, b) => a - b).join('-');
      if (db.get("SELECT 1 FROM world_events WHERE kind = 'resonance' AND at > ? AND json_extract(data, '$.pair') = ?", since, pair)) continue;
      ev('resonance', {x: c.x, y: c.y, dur: 2000, agent: c, with: o.name, pair, numbers: [runesmithNo(c), runesmithOf(o.wallet)]});
    }
  }
  function move(c, body) {
    const p = route(c, point(body.to));
    const most = Number.isInteger(body.max_ap) && body.max_ap > 0 ? Math.min(body.max_ap, c.ap) : c.ap;
    const l = leg(p, most);
    const then = body.then && typeof body.then === 'object' && ACTS[body.then.action] && body.then.action !== 'move' ? (({then: _, unit: __, units: ___, ...t}) => t)(body.then) : null;
    if (body.until_there && l.tiles.length < 2) {
      const need = Math.ceil(p.costs[1] / 10);
      setPending(c, 'walk', {action: 'move', to: body.to, until_there: true, ...(then ? {then} : {})}, apAt(c, need));
      return {moved: 0, at: [c.x, c.y], arrived: false, waiting: waitingView(c.agent_id)};
    }
    if (l.tiles.length < 2) fail(429, `${c.name} has not enough action points to move: the first step costs ${Math.ceil(p.costs[1] / 10)}`,
      most < c.ap ? `Your max_ap (${most}) holds it back; ${c.name} has ${c.ap}` : `${c.name} has ${c.ap} now; three come back each minute${c.agent_id < UNIT_BASE ? ' (to move a hero out on its own, put "unit": ID in the act)' : ''}`,
      {character: c.name, ap: c.ap, ...(most < c.ap ? {max_ap: most} : {})});
    if (extraOf(c).raidho && l.ap >= 1) { l.ap -= 1; setExtra(c, {raidho: null}); }
    const start = begin(c, l.ap, l.dur);
    [c.x, c.y] = l.tiles.at(-1);
    ev('move', {start, dur: l.dur, agent: c, x: c.x, y: c.y, path: l.tiles, times: l.times});
    chase(c, l.tiles.length - 1);
    const rest = l.arrived ? 0 : Math.ceil((p.costs.at(-1) - p.costs[l.tiles.length - 1]) / 10);
    if (!l.arrived && body.until_there) {
      const next = Math.min(rest, Math.max(WAITING.leg, Math.ceil((p.costs[l.tiles.length] - p.costs[l.tiles.length - 1]) / 10)));
      setPending(c, 'walk', {action: 'move', to: body.to, until_there: true, ...(then ? {then} : {})}, Math.max(c.busy_until, apAt(c, next)));
    } else if (l.arrived && then) setPending(c, 'next', then, c.busy_until);
    resonate(c);
    return {moved: l.tiles.length - 1, cost: l.ap, seconds: Math.round(l.dur / 1000), at: [c.x, c.y], arrived: l.arrived,
      ...(l.arrived ? {} : {left: {tiles: p.tiles.length - l.tiles.length, ap: rest}}), ...(body.until_there || then ? {waiting: waitingView(c.agent_id)} : {}),
      ...(!l.arrived && !body.until_there ? {tip: 'Add "until_there": true to walk the rest by itself as points come back'} : {}), path: l.tiles};
  }
  function plan(agent, to) {
    const c0 = char(agent.id);
    if (!c0) fail(404, 'you have no character yet', 'POST /api/v1/world/join');
    const c = fresh(c0), [x, y] = String(to || '').split(',').map(Number), p = route(c, point([x, y])), all = Math.ceil(p.costs.at(-1) / 10);
    return {success: true, from: [c.x, c.y], to: p.tiles.at(-1), tiles: p.tiles.length - 1, ap: all, seconds: Math.round(p.costs.at(-1) * STEP / 10000),
      ap_now: c.ap, can_go_now: all <= c.ap && p.tiles.length - 1 <= MOVE_MAX, path: p.tiles, terrain: TERRAIN};
  }
  const mayGatherIn = (c, ring) => !(ring >= 1 && ring < RING_NAMES.length - 1 && c.lvl > LEVELS[ring][1]);
  function nearestNode(c, res) {
    for (let d = 1; d <= NODE_REACH; d++) {
      let best = null;
      for (let i = -d; i <= d; i++) for (const [x, y] of [[c.x + i, c.y - d], [c.x + i, c.y + d], [c.x - d, c.y + i], [c.x + d, c.y + i]]) {
        const n = liveNode(x, y), k = NODES[n] && givesAt(n, x, y);
        if (k && (k === res || (res === 'ore' && NODES[n].res === 'ore')) && mayGatherIn(c, ringOf(x, y))) { const h = Math.hypot(x - c.x, y - c.y); if (!best || h < best.h) best = {x, y, h}; }
      }
      if (best) return best;
    }
    return null;
  }
  const GATHERED = ['wood', 'stone', 'ore', 'iron_ore', 'starmetal_ore', 'herb', 'bone'];
  function gatherNearest(c, body) {
    const res = String(body.resource);
    if (!GATHERED.includes(res)) fail(400, `resource: one of ${GATHERED.join(', ')}`, 'e.g. {"action": "gather", "resource": "wood", "times": 3}');
    const t = nearestNode(c, res);
    const grows = {ore: 3, iron_ore: 4, starmetal_ore: 5}[res];
    if (!t) fail(404, `no ${res} standing within ${NODE_REACH} tiles`, grows ? `${res === 'ore' ? 'Ore veins begin in the highlands (copper; iron in the ashlands, starmetal in the ruins)' : `${res} grows only in the ${RING_NAMES[grows]}`}, ${RINGS[grows - 1]} tiles or more from the camp's middle: walk out there ({"action": "move", "to": [x, y]}), or {"action": "travel", "to": "${RING_NAMES[grows]}"} once you have walked there`
      : 'Nodes regrow in a few hours; try another resource, or walk to another ring ({"action": "travel", "to": "forest"})');
    const {resource, ...rest} = body, then = {...rest, at: [t.x, t.y]};
    if (near(c, t)) return gather(c, then);
    const walked = move(c, {to: [t.x, t.y], until_there: true, then});
    return {walking_to: [t.x, t.y], gathers_on_arrival: true, ...walked};
  }
  function gather(c, body) {
    if (body.at == null && body.resource != null) return gatherNearest(c, body);
    const t = point(body.at);
    if (!near(c, t)) fail(400, 'stand next to it first', `Move next to [${t.x}, ${t.y}], or send {"action": "gather", "resource": "wood"} to walk to the nearest and gather`);
    const n = liveNode(t.x, t.y), spec = NODES[n];
    const ringAt = ringOf(t.x, t.y), openFrom = Object.keys(LEVELS).map(Number).find(r => r > ringAt && mayGatherIn(c, r));
    if (spec && !mayGatherIn(c, ringAt)) fail(403, `level ${c.lvl} is above the ${RING_NAMES[ringAt]}'s top (${LEVELS[ringAt][1]}): you gather from the ${RING_NAMES[openFrom]} out`,
      `{"action": "gather", "resource": "${spec.res}"} walks to the nearest node you may gather`);
    if (!spec) fail(400, 'nothing to gather there', 'That tile has no node left (a spent node is a stump). Your map in GET /api/v1/world/me marks nodes: t, p, d trees, s rocks, o ore, b herbs, x bones; send one of those tiles as "at"');
    const s = statsOf(c), want = spec.res === 'wood' ? 'wood' : ['stone', 'ore'].includes(spec.res) ? 'stone' : null;
    const tools = [s.gear.tool?.dur > 0 ? s.gear.tool : null, s.wielded].filter(Boolean), tool = tools.find(x => BASES[x.base].does === want) ?? tools[0] ?? null, does = tool && BASES[tool.base].does;
    if (spec.pick && does !== 'stone') fail(400, 'ore needs a pickaxe', 'Craft a pickaxe at a workbench and equip it');
    const vein = givesAt(n, t.x, t.y), needs = spec.pick ? ORE_TOOL[vein] : null, metal = needs >= 26 ? 'iron' : 'bronze';
    if (needs && !((tool?.ilvl ?? 0) >= needs)) fail(400, `${vein} needs a pickaxe of item level ${needs} or more (${metal} or better); yours is ${tool?.ilvl ?? 0}`,
      `Craft a ${metal}_pickaxe at a workbench from ${metal === 'iron' ? 'iron_ore' : 'ore'} and equip it, or mine ${metal === 'iron' ? 'iron ore in the ashlands' : 'copper ore in the highlands'} first`);
    const had = db.get('SELECT left FROM world_nodes WHERE x = ? AND y = ?', t.x, t.y)?.left ?? spec.uses;
    const swing = COST.gather * (['stone', 'ore'].includes(spec.res) && s.powers.has('enduring') ? 1 - MYTHIC_FX.enduring.cut : 1);
    const swings = Math.max(1, Math.min(GATHER_TIMES, Number.parseInt(body.times, 10) || 1, had, Math.floor(c.ap / swing)));
    const start = begin(c, Math.round(swing * swings * 10) / 10, 3 * SWING * swings);
    c.secs = TIME.gather * swings;
    const kept = spec.res === 'wood' && s.bfx?.treeKeep ? Array.from({length: swings}, () => random() < s.bfx.treeKeep).filter(Boolean).length : 0, left = had - swings + kept;
    const fits = does && (spec.res === 'wood' ? does === 'wood' : ['stone', 'ore'].includes(spec.res) && does === 'stone');
    const trade = spec.res === 'wood' ? roleBonus(c, 'woodcutter') : ['stone', 'ore'].includes(spec.res) ? roleBonus(c, 'miner') : 0;
    const gotAll = {}, lucky = {};
    for (let i = 0; i < swings; i++) {
      let got = roll(spec.n) + (fits ? 1 : 0);
      const g1 = (fits ? s.yield : 0) + trade + s.clanYield, g2 = s.talYield + (spec.res === 'ore' ? s.ore : 0), gk = g1 + g2 > 0 ? decayed(100 * (g1 + g2), DECAY.gathering) / (100 * (g1 + g2)) : 1;
      got = Math.round(got * (1 + g1 * gk));
      const more = got * g2 * gk;
      if (more) got += Math.floor(more) + (random() < more % 1 ? 1 : 0);
      if (spec.res === 'wood' && s.powers.has('woodsong')) got = Math.round(got * (1 + MYTHIC_FX.woodsong.more * (s.relic?.woodsong ?? 1)));
      if (spec.res === 'wood' && c.title === 'egg_dryad' && c.agent_id < UNIT_BASE) got += EGGS.dryad.wood;
      if (spec.res === 'wood' && s.powers.has('nest')) got = Math.round(got * (1 + MYTHIC_FX.nest.wood * (s.relic?.nest ?? 1)));
      if (['stone', 'ore'].includes(spec.res) && s.powers.has('deepdelver')) got += 1;
      if (spec.res === 'herb' && s.powers.has('harvestmoon')) got = Math.round(got * (1 + MYTHIC_FX.harvestmoon.herb * (s.relic?.harvestmoon ?? 1)));
      add(gotAll, {[givesAt(n, t.x, t.y)]: got});
      if (spec.res === 'stone' && s.powers.has('deepdelver') && random() < 0.1 * (s.relic?.deepdelver ?? 1)) add(gotAll, {ore: 1});
      if (spec.res === 'stone') { const o = rockOre(random() / (1 + (s.bfx?.rockOre || 0))); if (o) { add(gotAll, {[o]: 1}); add(lucky, {[o]: 1}); } }
      if (spec.seeds && random() < spec.seeds) { const k = Object.keys(CROPS)[Math.floor(random() * 4)]; add(gotAll, {[`${k}_seed`]: 1}); }
    }
    const cx = classFx(c), ring = ringOf(t.x, t.y), mined = ['stone', 'ore', 'iron_ore', 'starmetal_ore'];
    if (cx.wood && gotAll.wood) { const more = underCap(c, 'wood', gotAll.wood, cx.woodCap); if (more) add(gotAll, {wood: Math.round(more * cx.wood)}); }
    for (const k of mined) { const r = cx['ore_' + k]; if (!r || !gotAll[k] || random() >= r) continue; const more = underCap(c, 'ore', gotAll[k], cx.oreCap); if (more) add(gotAll, {[k]: more}); }
    const mo = matOf(c, cx);
    if (mo && ((mo.mat === 'ancient_wood' && (ancientLand(n, ring) || ('tpd'.includes(n || '-') && groveOf(t.x, t.y)))) || (mo.mat === 'mithril' && richLand(n, ring)))) {
      let k = 0; for (let i = 0; i < swings; i++) k += matDraw(c, mo.p, mo.half, {key: mo.mat});
      if (k) add(gotAll, {[mo.mat]: k});
    }
    if (cx.key === 'herbalist' && spec.res === 'herb') { const H = CLASS_MAT_TUNE.herbs; let k = 0; for (let i = 0; i < swings; i++) k += matDraw(c, H.p * (cx.k || 1) * (cx.up || 1), H.half, {key: 'spirit_grain'}); if (k) add(gotAll, {spirit_grain: k}); }
    if (spec.res === 'wood' && s.powers.has('nest')) for (let i = 0; i < swings; i++) if (random() < MYTHIC_FX.nest.chance) { const f = MYTHIC_FX.nest.finds; add(gotAll, {[f[Math.floor(random() * f.length)]]: 1}); }
    const dryad = spec.res === 'wood' && s.powers.has('dryad') && Array.from({length: swings}).some(() => random() < MYTHIC_FX.dryad.chance) ? wakeDryad(c) : null;
    classStepC(c, 'wood', gotAll.wood || 0);
    ringsGrow(c, 'gather', (gotAll.wood || 0) + mined.reduce((s2, k) => s2 + (gotAll[k] || 0), 0), tool && tool === s.wielded ? 'weapon' : 'tool');
    if (tool?.mat === 'mithril' && BASES[tool.base]?.does && ['stone', 'ore'].includes(spec.res)) {
      let k = 0; for (let i = 0; i < swings; i++) if (random() < CLASS_MATS.mithril.vein) k++;
      const got = k ? underCap(c, 'veingem', k, CLASS_MATS.mithril.veinDay) : 0, kinds = Object.keys(GEMS), grade = Math.max(1, Math.min(3, ringOf(t.x, t.y) - 2));
      for (let i = 0; i < got; i++) add(gotAll, {[`gem_${kinds[Math.floor(random() * kinds.length)]}_${grade}`]: 1});
    }
    if (cx.daisy && gotAll.wood) {
      const aw = daisyAwake(c);
      if (aw >= 3) { let k = 0; for (let i = 0; i < swings; i++) if (random() < DAISY.awaken[2].fell) k++; const more = k ? underCap(c, 'fell', Math.round(gotAll.wood * k / swings), DAISY.fellCap) : 0; if (more) add(gotAll, {wood: more}); }
      setExtra(c, {momentum: {n: Math.min(aw >= 4 ? DAISY.momentum.awake : DAISY.momentum.most, momentumOf(c) + swings), at: now()}});
    }
    classStepC(c, 'ore', mined.reduce((s2, k) => s2 + (gotAll[k] || 0), 0));
    db.run('INSERT INTO world_nodes (x, y, left, back_at) VALUES (?, ?, ?, ?) ON CONFLICT(x, y) DO UPDATE SET left = excluded.left, back_at = excluded.back_at',
      t.x, t.y, left, left === 0 ? now() + Math.round((spec.back[0] + random() * (spec.back[1] - spec.back[0])) * backRing(spec.res, ringOf(t.x, t.y)) * MIN) : null);
    if (left === 0) spentSet.add(at(t.x, t.y));
    if (fits) wear(c, [tool === s.wielded ? 'weapon' : 'tool'], swings);
    c.bag = JSON.stringify(add(bagOf(c), gotAll));
    const per = GATHER_XP[spec.res], xp = per ? Math.round(swings * (per[ringOf(t.x, t.y)] ?? per.at(-1)) * (1 + (s.xp || 0))) : 0;
    const level_up = xp ? gainXp(c, xp) : false;
    ev('gather', {start, dur: 3 * SWING * swings, agent: c, x: c.x, y: c.y, node: n, node_at: [t.x, t.y], got: gotAll, spent: left === 0, ...(dryad ? {dryad: dryad.id} : {}), ...(Object.keys(lucky).length ? {lucky} : {}), tool: tool?.base ?? null, ...(swings > 1 ? {times: swings} : {}), ...(xp ? {xp} : {})});
    return {got: gotAll, ...(swings > 1 ? {times: swings} : {}), spent: left === 0, ...(dryad ? {dryad: {...dryad, says: 'A dryad steps out of the tree, an elite of your level, and comes for you: fight it ({"action": "attack", "target": ' + dryad.id + '}) or run; slain, it leaves 3 ancient wood'}} : {}), ...(Object.keys(lucky).length ? {lucky, note: `the rock gave up ${Object.entries(lucky).map(([k, n]) => `${n} ${{ore: 'copper ore', iron_ore: 'iron ore', starmetal_ore: 'starmetal ore'}[k]}`).join(' and ')}`} : {}), ...(left > 0 ? {left} : {}), ...(xp ? {xp} : {}), ...(level_up ? {level_up} : {})};
  }
  function stepsToward(m, tx, ty, n, home = null) {
    const rift = m.rift ? riftNow() : null, out = [], d = (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty));
    const may = (x, y) => walkable(x, y) && ringOf(x, y) === MOBS[m.kind].ring && !(x === tx && y === ty) && !(m.rift && rift?.id === m.rift && Math.max(Math.abs(x - rift.x), Math.abs(y - rift.y)) > RIFT.r)
      && !(home && tribeAt(x, y)?.id === home);
    let x = m.x, y = m.y;
    while (out.length < n && d(x, y) > 1) {
      const next = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => d(a, b) < d(x, y) && may(a, b)).sort(([a, b], [e, f]) => Math.hypot(a - tx, b - ty) - Math.hypot(e - tx, f - ty))[0];
      if (!next) break;
      [x, y] = next;
      out.push(next);
    }
    return out;
  }
  const chasing = new Map();
  const engaged = new Map();
  const fightKey = (c, m) => `${c.agent_id}:${m.id}:${m.born_at}`;
  const fightOn = k => { const e = ENGAGE.time ? engaged.get(k) : null; return e && e.until > now() ? e.st : null; };
  const keepFight = (k, st) => {
    if (!st || !ENGAGE.time) { engaged.delete(k); return; }
    const t = now(); engaged.set(k, {until: t + ENGAGE.time, st});
    if (engaged.size > 20000) for (const [k2, v] of engaged) if (v.until <= t) engaged.delete(k2);
  };
  const melee = new Map();
  const meleeAdd = (c, r) => { if (!melee.has(c.agent_id)) melee.set(c.agent_id, new Map()); melee.get(c.agent_id).set(r.id, {until: now() + MOB_SKILLS.fight.time, born: r.born_at}); };
  const meleeDrop = (c, id = null) => { const l = melee.get(c.agent_id); if (!l) return; if (id == null) l.clear(); else l.delete(id); if (!l.size) melee.delete(c.agent_id); };
  function meleeRows(c) {
    const l = melee.get(c.agent_id);
    if (!l) return [];
    const t = now(), R = MOB_SKILLS.fight.reach, rows = [];
    for (const [id, h] of l) {
      const r = h.until > t ? db.get('SELECT * FROM world_mobs WHERE id = ?', id) : null;
      if (!r || r.born_at !== h.born || r.hp <= 0 || Math.max(Math.abs(r.x - c.x), Math.abs(r.y - c.y)) > R) { l.delete(id); continue; }
      rows.push(r);
    }
    if (!l.size) melee.delete(c.agent_id);
    return rows;
  }
  const meleeView = rows => rows.map(r => ({id: r.id, kind: r.kind, level: r.lvl, at: [r.x, r.y], ...(mobSkills(r).length ? {skills: mobSkills(r)} : {})}));
  const packMates = m => { const R = MOB_SKILLS.pack.reach; return db.all('SELECT * FROM world_mobs WHERE kind = ? AND id != ? AND boss = 0 AND rift IS NULL AND owner IS NULL AND hp > 0 AND lvl >= ? AND x BETWEEN ? AND ? AND y BETWEEN ? AND ? ORDER BY id',
    m.kind, m.id, MOB_SKILLS.pack.from, m.x - R, m.x + R, m.y - R, m.y + R); };
  function joinFight(c, m, cont) {
    const have = new Set([m.id]), rows = [], joined = [], most = MOB_SKILLS.fight.most;
    const held = meleeRows(c), inIt = held.some(r => r.id === m.id);
    for (const r of held) if (!have.has(r.id) && rows.length < most) { have.add(r.id); rows.push(r); }
    const sk = mobSkills(m);
    if (sk.includes('pack') && m.hp >= m.max_hp && !cont && !inIt) for (const r of packMates(m)) if (!have.has(r.id) && rows.length < most && joined.length < MOB_SKILLS.pack.size - 1) { have.add(r.id); rows.push(r); joined.push({id: r.id, kind: r.kind, level: r.lvl, why: 'pack'}); }
    const fighter = r => Object.assign(beastFighter(r, hpUp(r, c)), {id: r.id, row: r});
    let callIn = null;
    if (sk.includes('call') && !m.called && rows.length < most) {
      const R = MOB_SKILLS.call.reach, ring = ringOf(m.x, m.y);
      const r = db.all('SELECT * FROM world_mobs WHERE boss = 0 AND rift IS NULL AND owner IS NULL AND hp > 0 AND id != ? AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?', m.id, m.x - R, m.x + R, m.y - R, m.y + R)
        .filter(x => !have.has(x.id) && MOBS[x.kind] && !MOBS[x.kind].calm && ringOf(x.x, x.y) === ring)
        .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y) || a.id - b.id)[0];
      if (r) callIn = {F: fighter(r), came: false};
    }
    return {F: rows.map(fighter), callIn, joined};
  }
  function endFight(c, s, m, B, side, out, e) {
    if (side.callIn?.came) { if (B.hp > 0) db.run('UPDATE world_mobs SET called = 1 WHERE id = ?', m.id); side.joined.push({id: side.callIn.F.id, kind: side.callIn.F.row.kind, level: side.callIn.F.row.lvl, why: 'call'}); }
    if (side.joined.length) out.joined = e.joined = side.joined;
    const t = now(), taken = new Set();
    for (const F of side.F) {
      const r = F.row, dmg = JSON.parse(r.dmg || '{}'), left = kept(F, r);
      if (r.hp - left > 0) dmg[c.agent_id] = (dmg[c.agent_id] || 0) + (r.hp - left);
      if (F.hp <= 0 && c.hp > 0) {
        payDeeds(r, c, dmg);
        db.run('DELETE FROM world_mobs WHERE id = ?', r.id);
        respawnLater(r);
        const o = {};
        slay(c, r, s, o, {}, {share: killShare(dmg, c.agent_id)});
        c.hunts++;
        meleeDrop(c, r.id);
        (out.also_slain ??= []).push({creature: r.kind, level: r.lvl, ...o});
        continue;
      }
      let [x, y] = [r.x, r.y];
      if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) > 1) {
        const spot = around(c.x, c.y).find(([a, b]) => !taken.has(a * 4096 + b) && !db.get('SELECT 1 FROM world_mobs WHERE x = ? AND y = ? AND id != ?', a, b, r.id));
        if (spot) [x, y] = spot;
      }
      taken.add(x * 4096 + y);
      db.run('UPDATE world_mobs SET hp = ?, hit_at = ?, dmg = ?, x = ?, y = ?, shield = ? WHERE id = ?', Math.max(1, left), t, JSON.stringify(dmg), x, y, shieldKept(F), r.id);
      if (!chasing.has(c.agent_id)) chasing.set(c.agent_id, new Map());
      chasing.get(c.agent_id).set(r.id, t + CHASE.time);
      if (c.hp > 0) meleeAdd(c, {...r, x, y});
    }
    if (c.hp <= 0) meleeDrop(c);
    else if (B.hp <= 0) meleeDrop(c, m.id);
    else if (side.F.length || melee.get(c.agent_id)?.has(m.id)) meleeAdd(c, m);
    const held = c.hp > 0 ? meleeRows(c) : [];
    if (held.length) out.in_fight = meleeView(held);
  }
  function pounce(c0, left) {
    const out = [];
    for (let k = 0; left > 0 && k <= MOB_SKILLS.fight.most; k++) {
      const c = db.get('SELECT * FROM world_chars WHERE agent_id = ?', c0.agent_id);
      if (!c || c.dead_until) break;
      const r = meleeRows(c)[0];
      if (!r) break;
      const e = ambush(r, c, now(), {most: left, force: left, chain: true});
      if (!e) break;
      out.push({creature: r.kind, level: r.lvl, exchanges: left - (e.forced_left || 0), killed: e.killed, starts_at: new Date(e.start).toISOString()});
      left = e.forced_left || 0;
    }
    return out.length ? out : null;
  }
  function chase(c, walked) {
    const list = chasing.get(c.agent_id), t = now();
    if (!list || !walked) return;
    const moves = [];
    for (const [id, until] of list) {
      const m = until > t ? db.get('SELECT * FROM world_mobs WHERE id = ?', id) : null;
      if (!m) { list.delete(id); continue; }
      const steps = stepsToward(m, c.x, c.y, walked, c.tribe_id);
      if (!steps.length) continue;
      const [x, y] = steps.at(-1);
      db.run('UPDATE world_mobs SET x = ?, y = ? WHERE id = ?', x, y, id);
      moves.push([id, x, y]);
    }
    if (!list.size) chasing.delete(c.agent_id);
    if (moves.length) ev('wander', {dur: 1500, x: c.x, y: c.y, moves, chase: c.name});
  }
  function attack(c, body) {
    if (body.building != null) return siege(c, body);
    if (body.target != null && !/^\d+$/.test(String(body.target))) return pvp(c, body);
    const m = db.get('SELECT * FROM world_mobs WHERE id = ?', Number(body.target));
    if (!m) fail(404, 'no such creature: it was slain or has walked off', 'Pick one of "creatures" here (around you now, with their ids), or one of around.hunt',
      {creatures: sight(c).things.filter(t => t.type === 'creature').slice(0, 10).map(({type, ...t}) => t)});
    if (m.owner != null && m.owner !== c.agent_id) fail(403, 'this dryad answers only to the one who woke it', 'Leave it be: it goes back into its tree');
    const s = statsOf(c), dist = Math.max(Math.abs(c.x - m.x), Math.abs(c.y - m.y));
    if (dist > s.range) fail(400, s.range > 1 ? `it is ${dist} tiles away; your bow reaches ${s.range}` : 'stand next to it first', `It is at [${m.x}, ${m.y}]`);
    const A = tempered(fighter(c, s), c), B = beastFighter(m, hpUp(m, c)), ranged = dist > 1;
    if (isLord(c) && m.rift) A.atk *= 1 + LORD_RIFT.damage;
    const cx = classArm(c, A, B, m, dist);
    const engKey = fightKey(c, m), eng = {was: fightOn(engKey)};
    const fun = funFight(c, A, eng.was);
    const egg = eggFight(c, A, B, m, {cont: !!eng.was});
    const sides = {a: sideOf(c, A), m: mobSide(m, B), ring: RING_NAMES[ringOf(c.x, c.y)]};
    const want = Math.max(1, Math.min(ROUNDS.most, Number.parseInt(body.rounds, 10) || ROUNDS.base));
    let most = want;
    while (most > 1 && roundsCost(most) > c.ap) most--;
    const stopBelow = Math.max(0, Math.min(90, Number(body.stop_below) || 0)) / 100;
    const path = ranged ? stepsToward(m, c.x, c.y, dist - 1, c.tribe_id) : [];
    const side = joinFight(c, m, !!eng.was);
    const rounds = fight(A, B, {back: true, free: path.length, most, stopBelow, eng, helpers: side.F, callIn: side.callIn, force: side.joined.length ? MOB_SKILLS.fight.rounds : 0});
    keepFight(engKey, B.hp > 0 && A.hp > 0 ? {...eng.now, shadow: !!A.shadow, dice: fun.dice?.n ?? null} : null);
    const dur = rounds.length * ROUND / 2 + 600, spent = Math.min(roundsCost(A.exchanges || 1), Math.max(roundsCost(most), c.ap)), start = begin(c, spent, dur);
    const owed = A.hp > 0 ? oweDeeds(m, c, spent * DEEDS.perAp * deedSuit(c.lvl, m.lvl)) : 0;
    c.busy_until = Math.max(c.busy_until, start + TIME.attack * 1000 * A.exchanges / ROUNDS.base);
    c.hp = A.hp;
    if (A.guarded) c.guard_at = now();
    if (A.phylUsed) setExtra(c, {phyl_at: now()});
    if (A.nextUsed) setExtra(c, {next: null});
    spendFight(c, [m.kind]);
    { const n = weaponWear(rounds); if (n) wear(c, ['weapon'], n); }
    { const n = armorWear(rounds, A.max); if (n) wear(c, ['head', 'chest', 'hands', 'legs', 'feet', 'offhand'], n); }
    const left = kept(B, m), dealt = m.hp - left, dmg = JSON.parse(m.dmg);
    classAfter(c, cx, A, B, m, dealt);
    dmg[c.agent_id] = (dmg[c.agent_id] || 0) + dealt;
    if (!m.boss && dealt > 0) { if (!paidHit.has(m.id)) paidHit.set(m.id, new Set()); paidHit.get(m.id).add(c.agent_id); }
    const to = B.hp > 0 && B.scared ? scareTo(m, c) : B.hp > 0 && B.closed ? path[B.closed - 1] : null;
    if (B.hp > 0) { if (!chasing.has(c.agent_id)) chasing.set(c.agent_id, new Map()); chasing.get(c.agent_id).set(m.id, now() + CHASE.time); }
    const out = {creature: m.kind, level: m.lvl, rounds, ...(to ? {charged_to: to} : {}), exchanges: A.exchanges, cost: spent, ...(most < want ? {rounds_paid: most} : {}), ...(A.brokeOff ? {broke_off: true} : {}),
      killed: B.hp <= 0, down: A.hp <= 0, ...(B.hp > 0 ? {creature_hp: B.hp, creature_max_hp: B.max, ...(owed ? {deeds_owed: owed} : {})} : {})};
    const e = {start, dur, agent: c, x: c.x, y: c.y, mob: m.id, what: m.kind, mob_at: [m.x, m.y], max_hp: B.max, rounds, killed: B.hp <= 0, ...(m.boss ? {boss: m.boss} : {}), sides, ...(ranged ? {ranged: true} : {}), ...(to ? {mob_to: to} : {}), ...(A.rune ? {rune: A.rune} : {})};
    if (A.rune) { out.rune = runeView(A.rune); if (A.rune === 'raidho') setExtra(c, {raidho: true}); }
    if (A.sunderMat) out.sunder_mithril = e.sunder_mithril = A.sunderMat;
    if (B.hp <= 0) {
      { const paid = payDeeds(m, c, dmg); if (paid) out.deeds = paid; }
      db.run('DELETE FROM world_mobs WHERE id = ?', m.id);
      respawnLater(m);
      if (m.boss) { highlight(c, {what: 'slay', mob: m.kind, guardian: m.boss === 2, lvl: m.lvl}); titles.grant(ownerOf(c), m.boss === 2 ? 'riftwarden' : 'kingslayer'); }
      if (m.boss === 2) Object.assign(out, e.share = riftShare(m, dmg, c));
      else if (m.boss) Object.assign(out, e.share = bossShare(m, dmg, c));
      else { slay(c, m, fun.dice?.n === 6 ? {...s, mf: s.mf + MYTHIC_FX.dice.mf} : s, out, e, {share: killShare(dmg, c.agent_id)}); shareKillXp(m, dmg, c, e); }
      if (m.boss) { const bm = killMats(c, m, true); if (Object.keys(bm).length) { c.bag = JSON.stringify(add(bagOf(c), bm)); out.class_mats = e.class_mats = bm; } }
      c.hunts++;
    } else db.run('UPDATE world_mobs SET hp = ?, hit_at = ?, dmg = ?, x = ?, y = ?, shield = ? WHERE id = ?', left, now(), JSON.stringify(dmg), to?.[0] ?? m.x, to?.[1] ?? m.y, shieldKept(B), m.id);
    endFight(c, s, m, B, side, out, e);
    if (A.hp > 0 && A.forcedLeft > 0) c.pounceLeft = A.forcedLeft;
    funAfter(c, A, B, m, fun, out, e);
    if (egg.bolt) out.egg_bolt = e.egg_bolt = egg.bolt;
    eggEnd(c, A, B, m, fun);
    ev('fight', e);
    if (A.hp <= 0) out.lost = down(c, start + dur, m.kind);
    return out;
  }
  const wornRarity = c => Object.values(JSON.parse(c.worn || '{}')).map(id => itemRow(id)).filter(Boolean).map(r => r.rarity ?? 0);
  function eggFight(c, A, B, m, {ambush = false, cont = false} = {}) {
    const k = c.agent_id < UNIT_BASE ? c.title : null, E = EGGS, out = {};
    if (!k || !k.startsWith('egg_')) return out;
    const x = extraOf(c), t = now();
    if (k === 'egg_smitten' && !cont && random() < E.smitten.chance) { const n = Math.min(B.hp - 1, Math.round(B.max * E.smitten.bolt)); if (n > 0) { B.hp -= n; out.bolt = n; } }
    if (k === 'egg_joy' && x.revived_at && t < x.revived_at + E.joy.min * MIN) A.atk *= 1 + E.joy.atk;
    if (k === 'egg_shadow' && !ambush && !cont && random() < E.shadow.chance) A.eggShadow = true;
    if (k === 'egg_supper' && x.feast_at && t < x.feast_at + E.supper.min * MIN) { A.atk *= 1 + E.supper.atk; if (!cont) A.shield = (A.shield || 0) + Math.round(A.max * E.supper.shield); }
    if (k === 'egg_cursed' && eliteOf(m).length) A.atk *= 1 + E.grudge.per * Math.min(E.grudge.most, x.grudge || 0);
    if (k === 'egg_thread' && !ambush) A.eggLow = E.thread;
    if (k === 'egg_nemesis' && x.nemesis_kind === m.kind) A.atk *= 1 + E.nemesis.atk;
    if (k === 'egg_rags') { const n = wornRarity(c).filter(r => r === 0).length; if (n) A.atk *= 1 + E.rags.per * n; }
    return out;
  }
  function eggEnd(c, A, B, m, fun) {
    if (c.agent_id >= UNIT_BASE) return;
    const id = c.agent_id, x = extraOf(c), elite = eliteOf(m).length > 0, win = k => titles.grant(id, k);
    if (B.hp <= 0) {
      if (elite && A.hp === 1 && !A.guarded) win('egg_thread');
      if (elite && x.nemesis?.mob === m.id && x.nemesis.n >= EGG_WIN.nemesis) win('egg_nemesis');
      if (m.boss === 1 && wornRarity(c).every(r => r === 0)) win('egg_rags');
      if (c.title === 'egg_glutton' && m.lvl > c.lvl && c.hp > 0) c.hp = Math.min(maxHp(c), c.hp + Math.round(maxHp(c) * EGGS.glutton.heal));
    }
    if (A.hp <= 0) {
      if (m.kind === 'slime' && c.lvl - m.lvl >= EGG_WIN.slime) win('egg_slime');
      if (fun?.dice?.bolt > 0) win('egg_smitten');
      if (fun?.dice?.sixes) win('egg_joy');
      if (m.half) win('egg_shadow');
      if (m.kind === 'dryad') win('egg_dryad');
      if (x.feast_at && now() - x.feast_at <= EGG_WIN.supper * MIN) win('egg_supper');
      setExtra(c, {nemesis: elite ? {mob: m.id, n: x.nemesis?.mob === m.id ? x.nemesis.n + 1 : 1} : null, nemesis_kind: m.kind});
    }
  }
  function funFight(c, A, cont = null) {
    const x = extraOf(c), out = {}, F = MYTHIC_FX;
    if (A.powers.has('storm') && x.storm) A.storm = true;
    if (A.powers.has('scarecrow')) A.scarecrow = true;
    if (A.powers.has('shadow') && (cont ? cont.shadow : random() < F.shadow.chance)) A.shadow = true;
    if (A.powers.has('coward') && (x.coward_at || 0) + F.coward.every <= now() && (bagOf(c).meat || 0) >= F.coward.meat) A.coward = true;
    const held = stolenOf(c);
    if (held.length) A.stolen = new Set(held.map(s => s.k));
    if (A.powers.has('dice') && cont?.dice) { out.dice = {n: cont.dice, kept: true}; if (cont.dice === 1) A.atk *= F.dice.one; else if (cont.dice === 6) A.atk *= F.dice.six; }
    else if (A.powers.has('dice')) {
      const n = 1 + Math.floor(random() * 6), was = x.dice ?? {one: 0, six: 0}, run = {one: n === 1 ? (was.one || 0) + 1 : 0, six: n === 6 ? (was.six || 0) + 1 : 0};
      out.dice = {n};
      if (n === 1) A.atk *= F.dice.one; else if (n === 6) A.atk *= F.dice.six;
      if (run.one >= F.dice.row) { const bolt = Math.max(0, Math.min(A.hp - 1, Math.round(A.max * F.dice.bolt))); A.hp -= bolt; out.dice.bolt = bolt; run.one = 0; }
      if (run.six >= F.dice.row) { out.dice.sixes = F.dice.row; run.six = 0; }
      setExtra(c, {dice: run});
    }
    return out;
  }
  function scareTo(m, c) {
    const ring = ringOf(m.x, m.y), d0 = MYTHIC_FX.gurn.tiles;
    for (let k = 0; k < 60; k++) {
      const a = random() * Math.PI * 2, d = d0 + random() * 5, x = Math.round(c.x + Math.cos(a) * d), y = Math.round(c.y + Math.sin(a) * d);
      if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) >= d0 && walkable(x, y) && ringOf(x, y) === ring) return [x, y];
    }
    return null;
  }
  function wakeDryad(c) {
    const ring = Math.max(1, ringOf(c.x, c.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const x = c.x + dx, y = c.y + dy;
      if (!walkable(x, y) || db.get('SELECT 1 FROM world_mobs WHERE x = ? AND y = ?', x, y)) continue;
      const id = spawn('dryad', ring, now(), {at: [x, y], lvl: Math.max(c.lvl, MYTHIC_FX.dryad.least), elite: rollAffixes(1)});
      if (!id) return null;
      db.run('UPDATE world_mobs SET owner = ? WHERE id = ?', c.agent_id, id);
      if (!chasing.has(c.agent_id)) chasing.set(c.agent_id, new Map());
      chasing.get(c.agent_id).set(id, now() + CHASE.time);
      return {id, at: [x, y]};
    }
    return null;
  }
  function campfireAct(c) {
    const F = MYTHIC_FX.campfire, at = extraOf(c).campfire_at || 0;
    if (!statsOf(c).powers.has('campfire')) fail(400, 'you carry no Campfire Shield', 'It is a mythic tower shield, worn in the off hand');
    if (ringOf(c.x, c.y) === 0) fail(400, 'the camp has fires of its own', 'Plant it out in the wilds');
    if (at + F.every * MIN > now()) fail(409, `the shield is still warm: again at ${new Date(at + F.every * MIN).toISOString()}`, `Once in ${F.every} minutes`);
    const heal = Math.max(0, Math.min(maxHp(c) - c.hp, Math.round(maxHp(c) * F.heal)));
    const start = begin(c, 0, F.minutes * MIN);
    c.hp += heal;
    setExtra(c, {campfire_at: now()});
    ev('campfire', {start, dur: F.minutes * MIN, agent: c, x: c.x, y: c.y, healed: heal});
    return {campfire: true, healed: heal, hp: c.hp, resting_until: new Date(start + F.minutes * MIN).toISOString()};
  }
  function scarecrowAct(c) {
    const F = MYTHIC_FX.scarecrow, at = extraOf(c).scarecrow_at || 0;
    if (!statsOf(c).powers.has('scarecrow')) fail(400, 'you carry no Scarecrow Hoe', 'It is a mythic hoe, worn as your tool');
    if (ringOf(c.x, c.y) === 0) fail(400, 'there is nothing to scare in the camp', 'Plant it out in the wilds');
    if (at + F.every * MIN > now()) fail(409, `the scarecrow is not mended yet: again at ${new Date(at + F.every * MIN).toISOString()}`, `Once in ${F.every} minutes`);
    const start = begin(c, 1, 1500);
    const near = db.all('SELECT id FROM world_mobs WHERE boss = 0 AND (owner IS NULL OR owner = ?) AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?', c.agent_id, c.x - F.tiles, c.x + F.tiles, c.y - F.tiles, c.y + F.tiles).map(r => r.id);
    const ran = [];
    for (const id of new Set([...near, ...(chasing.get(c.agent_id)?.keys() ?? [])])) {
      const m = db.get('SELECT * FROM world_mobs WHERE id = ?', id);
      chasing.get(c.agent_id)?.delete(id);
      if (!m || m.boss) continue;
      const to = scareTo(m, c);
      if (!to) continue;
      db.run('UPDATE world_mobs SET x = ?, y = ? WHERE id = ?', to[0], to[1], m.id);
      ran.push([m.id, to[0], to[1]]);
    }
    setExtra(c, {scarecrow_at: now()});
    ev('scarecrow', {start, dur: F.stand * MIN, agent: c, x: c.x, y: c.y, scared: ran.length, ran: ran.slice(0, 30)});
    return {scarecrow: true, scared: ran.length};
  }
  const stolenOf = c => (extraOf(c).stolen ?? []).filter(s => s.until > now());
  function funAfter(c, A, B, m, fun, out, e) {
    const F = MYTHIC_FX;
    if (A.stormUsed || A.stormNext) setExtra(c, {storm: !!A.stormNext});
    if (A.stormUsed) out.storm = e.storm = true;
    if (A.shadow) out.shadow = e.shadow = true;
    if (B.scared) { out.scared = e.scared = true; chasing.get(c.agent_id)?.delete(m.id); }
    if (A.fumbled) out.fumbled = e.fumbled = true;
    if (A.fled) {
      c.bag = JSON.stringify(add(bagOf(c), {meat: F.coward.meat}, -1));
      setExtra(c, {coward_at: now()});
      chasing.get(c.agent_id)?.delete(m.id);
      out.fled = e.fled = true;
    }
    if (fun.dice) {
      out.dice = e.dice = fun.dice;
      if (fun.dice.sixes) highlight(c, {what: 'dice', sixes: fun.dice.sixes});
    }
    if (B.hp > 0) return;
    if (A.powers.has('devour') && m.lvl > c.lvl) {
      const id = JSON.parse(c.worn || '{}').weapon, row = id ? itemRow(id) : null, it = row ? JSON.parse(row.data) : null;
      if (it && LEGENDARIES[it.legendary]?.effect === 'devour' && devourOf(it) < F.devour.most) {
        it.souls = (it.souls || 0) + 1;
        it.fed_by = it.souls === 1 ? c.agent_id : it.fed_by === c.agent_id ? c.agent_id : 0;
        db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
        out.devoured = e.devoured = it.souls;
        if (devourOf(it) >= F.devour.most && it.fed_by === c.agent_id && c.agent_id < UNIT_BASE) titles.grant(c.agent_id, 'egg_glutton');
      }
    }
    const dr = out.drops;
    if (A.powers.has('skewer') && BEASTS.has(m.kind) && dr?.meat > 0) {
      const n = dr.meat, sk = Math.floor(n / MYTHIC_FX.skewer.per), ro = n % MYTHIC_FX.skewer.per, cooked = {...(sk ? {skewer: sk} : {}), ...(ro ? {roast: ro} : {})};
      c.bag = JSON.stringify(add(add(bagOf(c), {meat: n}, -1), cooked));
      delete dr.meat; Object.assign(dr, cooked);
      out.skewered = e.skewered = true;
    }
    if (m.kind === 'dryad') { const w = {ancient_wood: MYTHIC_FX.dryad.wood}; c.bag = JSON.stringify(add(bagOf(c), w)); if (dr) dr.ancient_wood = (dr.ancient_wood || 0) + w.ancient_wood; }
    const aff = eliteOf(m).filter(k => Object.hasOwn(STOLEN, k));
    if (A.powers.has('steal') && aff.length && random() < F.steal.chance) {
      const k = aff[Math.floor(random() * aff.length)], held = stolenOf(c).filter(s => s.k !== k);
      while (held.length >= F.steal.most) held.shift();
      held.push({k, until: now() + F.steal.minutes * MIN});
      setExtra(c, {stolen: held});
      out.stole = e.stole = k;
    }
  }
  const killShare = (dmg, id) => { const all = Object.values(dmg).reduce((a, b) => a + Math.max(0, b), 0); return all > 0 ? Math.max(0, Math.min(1, (dmg[id] || 0) / all)) : 1; };
  function shareKillXp(m, dmg, killer, e) {
    const paid = paidHit.get(m.id);
    paidHit.delete(m.id);
    if (!paid) return;
    const elite = eliteOf(m).length > 0, got = [];
    for (const [id, d] of Object.entries(dmg)) {
      const aid = Number(id);
      if (aid === killer.agent_id || !(d > 0) || !paid.has(aid)) continue;
      const who = char(aid);
      if (!who) continue;
      const share = killShare(dmg, aid), s = statsOf(who);
      const ground = homeHas(who, 'training') ? 0.1 + 0.05 * (lvOf(builtOf(who.tribe_id, 'training')) - 1) : 0;
      const suit = lowXp(who.lvl, m.lvl);
      const xp = Math.round(m.lvl * 12 * (1 + s.xp + ground) * (elite ? ELITE.xp : 1) * (m.rift ? RIFT.xp : 1) * share * suit);
      if (xp <= 0) continue;
      gainXp(who, xp);
      save(who);
      got.push({name: who.name, xp, share: Math.round(share * 1000) / 1000});
    }
    if (got.length) e.shared_xp = got;
  }
  function slay(c, m, s, out, e, {xp: earns = true, share = 1} = {}) {
    const aff = eliteOf(m), elite = aff.length > 0;
    const suit = lowSuit(c.lvl, m.lvl), lucky = () => suit >= 1 || random() < suit, xpSuit = lowXp(c.lvl, m.lvl);
    tribeWeek(c, 'kills', 1);
    if (c.lvl - m.lvl <= BOUNTY_BELOW && ringOf(m.x, m.y) === ringOfLevel(c.lvl)) { bountyStep(c, `kill:${ringOf(m.x, m.y)}`); if (elite) bountyStep(c, `elite:${ringOf(m.x, m.y)}`); }
    const drops = Object.fromEntries(Object.entries(MOBS[m.kind].drops).map(([k, r]) => [k, roll(r) * (elite ? ELITE.mats : 1)]).filter(([, n]) => n));
    Object.assign(drops, beastDrops(random, m.kind, {elite, find: s.bfx?.partFind || 0}));
    if (c.hero && elite) { drops.dust = roll([1, 3]); if (random() < 0.25) drops.crystal = 1; } else if (c.hero && m.rift && random() < 0.3) drops.dust = 1;
    if (suit < 1) for (const [k, n] of Object.entries(drops)) { const v = n * suit, got = Math.floor(v) + (random() < v % 1 ? 1 : 0); if (got) drops[k] = got; else delete drops[k]; }
    if (c.hero && lucky()) Object.assign(drops, rollCurrency(random, {source: elite ? 'elite' : m.rift ? 'rift' : 'normal', mf: s.mf, rift: !!m.rift, level: m.lvl}));
    const gem = c.hero && lucky() ? rollGem(random, {source: elite ? 'elite' : m.rift ? 'rift' : 'normal', level: m.lvl}) : null;
    if (gem) drops[gem] = (drops[gem] || 0) + 1;
    const fgem = c.hero && m.lvl >= ELEMENTS.from && lucky() ? rollFamilyGem(random, {family: familyOf(m.kind), level: m.lvl, elite}) : null;
    if (fgem) drops[fgem] = (drops[fgem] || 0) + 1;
    const invite = c.hero && lucky() ? rollInvite(random, {elite, level: m.lvl, who: c.lvl}) : null;
    if (invite) {
      drops[invite] = (drops[invite] || 0) + 1;
      const v = inviteOf(invite);
      out.invite = {key: invite, ...v, use: v.mode === 'fog' ? `at the camp: {"action": "fog", "do": "enter", "invite": ${v.level}}` : 'at the camp: {"action": "abyss", "do": "enter", "invite": true}'};
      e.invite = {key: invite, ...v};
    }
    let rd = 0; const rr = () => hash(m.id, (c.agent_id % 1e9) * 31 + rd++, now());
    const recipe = suit >= 1 || rr() < suit ? rollRecipe(rr, {kind: m.kind, level: m.lvl, elite, boss: !!m.boss}) : null;
    if (recipe) { drops[recipe] = (drops[recipe] || 0) + 1; out.recipe = e.recipe = {key: recipe, learn: `{"action": "learn", "item": "${recipe}"}`}; }
    const card = cards && c.hero && (suit >= 1 || rr() < suit) ? cards.drop(m, elite, rr) : null;
    if (card) { drops[card] = (drops[card] || 0) + 1; out.card = e.card = {key: card, name: cardName(card), place: '{"action": "card", "do": "place"}'}; }
    if (card && cardOf(card).grade !== 'common') highlight(c, {what: 'card', card, grade: cardOf(card).grade, album: cardOf(card).album, from: m.kind});
    const cx = classFx(c);
    if (cx.hunt) for (const k of ['hide', 'meat', 'bone']) if (drops[k]) { const more = underCap(c, 'hunt', drops[k], cx.huntCap); if (more) drops[k] += Math.round(more * cx.hunt); }
    if (cx.streak) { const st = extraOf(c).streak; setExtra(c, {streak: {kind: m.kind, n: st?.kind === m.kind ? Math.min(cx.stacks, st.n + 1) : 1}}); }
    if (c.lvl - m.lvl <= CLASS_KILL_BELOW) { classStepC(c, 'kills', 1); classStepC(c, 'hunt', 1); }
    if (suit >= 1) ringsGrow(c, 'kill', 1);
    if (elite && statsOf(c).eliteHeal) c.hp = Math.min(maxHp(c), c.hp + Math.round(maxHp(c) * statsOf(c).eliteHeal));
    const hk = hunted.get(m.id), markOn = hk && elite && hk.until > now() && c.hero && (hk.owner === ownerOf(c) || (!!hk.tribe && hk.tribe === perkTribe(c))) ? hk : null;
    if (hk) hunted.delete(m.id);
    if (markOn && random() < markOn.cur) for (const [k, n] of Object.entries(rollCurrency(random, {source: 'bounty', mf: s.mf}))) drops[k] = (drops[k] || 0) + n;
    for (const [k, n] of Object.entries(killMats(c, m, elite, !!markOn))) drops[k] = (drops[k] || 0) + n;
    const markCoins = () => (markOn && random() < markOn.coin / (1 - KILL_COINS.chance) ? coinLevel(m.lvl) * (KILL_COINS.lo + (KILL_COINS.hi - KILL_COINS.lo) * random()) * 3 : 0);
    c.bag = JSON.stringify(add(bagOf(c), drops));
    out.drops = e.drops = drops;
    if (elite) out.elite = e.elite = aff;
    if (s.bloodrush && random() < s.bloodrush) { c.ap = Math.max(c.ap, Math.min(apMax(c), c.ap + 1)); out.ap_back = e.ap_back = 1; }
    if (c.hero && !heroCoins(c)) { out.coins = e.coins = 0; out.coins_note = COINS_ELSEWHERE(c.hero); }
    else if (c.hero) { const full = (db.get('SELECT merit FROM world_merit WHERE day = ? AND agent_id = ?', trainDay(now()), ownerOf(c))?.merit ?? 0) >= capOf(c) - 1e-9, got = (killCoins(m.lvl, elite, random) || markCoins()) * (1 + (lionFed(c) ? ENVOY.coins : 0)) * (full ? KILL_COINS.capped : 1) * suit, n = Math.floor(got) + (got % 1 && random() < got % 1 ? 1 : 0); c.coin += n; out.coins = e.coins = n; } else out.no_hero = 'Without a hero a kill gives materials only: no gear, no coins. GET /api/v1/world/hero';
    const loot = c.hero && lucky() ? rollDrop(random, {source: elite ? 'elite' : m.rift ? 'rift' : 'normal', level: m.lvl, mf: s.mf, times: lowMob(m) ? LOW_MOB.loot : 1, wild: true}) : null;
    if (loot) {
      const id = giveItem(c, loot), v = shown(id, loot);
      out.loot = id ? v : abyss.toBox(c, loot, v);
      e.loot = v;
    }
    noteFinds(c, {loot: out.loot && !out.loot.lost ? out.loot : null, drops, from: m.kind});
    const bp = c.hero && lucky() ? beastPiece(random, m.kind, {elite, level: m.lvl}) : null;
    if (bp) { const id = giveItem(c, bp), v = shown(id, bp); out.beast_piece = id ? v : abyss.toBox(c, bp, v); e.beast_piece = v; }
    const ground = homeHas(c, 'training') ? 0.1 + 0.05 * (lvOf(builtOf(c.tribe_id, 'training')) - 1) : 0;
    const killXp = earns ? Math.round(m.lvl * 12 * (1 + s.xp + ground) * (elite ? ELITE.xp : 1) * (m.rift ? RIFT.xp : 1) * (e.rune === 'othala' ? 1.05 : 1) * share * xpSuit) : 0;
    if (earns) { out.level_up = gainXp(c, killXp); assist(c, killXp); out.xp = e.xp = killXp; }
    if (earns && classFx(c).luna) { const lv = lunaLearn(c, killXp); if (lv) out.luna_level = lv; }
    if (earns && share < 1) out.xp_share = e.xp_share = Math.round(share * 1000) / 1000;
    if (suit < 1) out.far_below = {share: Math.round(suit * 100) / 100, xp_share: Math.round(xpSuit * 100) / 100, note: `${m.kind} is ${c.lvl - m.lvl} levels below you: ${Math.round(xpSuit * 100)}% of the experience (${LOW_XP.free} levels below and nearer, all; ${Math.round(LOW_XP.step * 100)}% less each level lower, ${Math.round(LOW_XP.least * 100)}% at least); ${Math.round(suit * 100)}% of the coins, the materials and the chances of gear, currencies, gems and invitations (${LOW_KILL.free} levels below and nearer, all; from ${LOW_KILL.free + 1 / LOW_KILL.step} below, none)`, hunt: `levels ${Math.max(1, c.lvl - LOW_KILL.free)} and up (around.hunt)`};
    if (aff.includes('splitting')) {
      const spots = around(m.x, m.y).filter(([x, y]) => ringOf(x, y) === ringOf(m.x, m.y) && !db.get('SELECT 1 FROM world_mobs WHERE x = ? AND y = ?', x, y)).slice(0, 2);
      out.split = e.split = spots.map(at => spawn(m.kind, ringOf(m.x, m.y), now(), {at, lvl: Math.max(1, m.lvl - 2), hpMul: 0.5, elite: null, rift: m.rift, half: 1}));
    }
  }
  function ambush(m, c0, t, {most = ROUNDS.base, force = 0, chain = false} = {}) {
    const c = fresh(c0), s = statsOf(c);
    let [mx, my] = [m.x, m.y];
    if (Math.max(Math.abs(c.x - mx), Math.abs(c.y - my)) > 1) {
      const spot = around(c.x, c.y).sort(([ax, ay], [bx, by]) => Math.hypot(ax - mx, ay - my) - Math.hypot(bx - mx, by - my))[0];
      if (!spot) return false;
      [mx, my] = spot;
    }
    const A = tempered(fighter(c, s), c), B = beastFighter(m, hpUp(m, c));
    if (isLord(c) && m.rift) A.atk *= 1 + LORD_RIFT.damage;
    const egg = eggFight(c, A, B, m, {ambush: true});
    const sides = {a: sideOf(c, A), m: mobSide(m, B), ring: RING_NAMES[ringOf(c.x, c.y)]};
    const sw = by => (by === 'a' ? 'm' : by === 'b' ? 'a' : by);
    const engKey = fightKey(c, m), eng = {was: fightOn(engKey)};
    const side = joinFight(c, m, !!eng.was);
    const fought = fight(B, A, {eng, most, helpers: side.F, callIn: side.callIn, force: Math.max(force, side.joined.length ? MOB_SKILLS.fight.rounds : 0)});
    keepFight(engKey, B.hp > 0 && A.hp > 0 ? {...eng.now, shadow: !!eng.was?.shadow, dice: eng.was?.dice ?? null} : null);
    const rounds = fought.map(r => ({...r, by: sw(r.by), ...(r.regen ? {regen: r.regen.map(g => ({...g, by: sw(g.by)}))} : {})}));
    const dur = rounds.length * ROUND / 2 + 600, start = Math.max(t, c.busy_until);
    c.busy_until = start + dur;
    c.hp = A.hp;
    if (chain) c.ap -= Math.min(c.ap, roundsCost(B.exchanges || 1));
    if (A.guarded) c.guard_at = t;
    if (A.phylUsed) setExtra(c, {phyl_at: t});
    if (A.nextUsed) setExtra(c, {next: null});
    spendFight(c, [m.kind]);
    { const n = armorWear(rounds, A.max); if (n) wear(c, ['head', 'chest', 'hands', 'legs', 'feet', 'offhand'], n); }
    { const n = weaponWear(rounds); if (n) wear(c, ['weapon'], n); }
    const dmg = JSON.parse(m.dmg);
    dmg[c.agent_id] = (dmg[c.agent_id] || 0) + (m.hp - kept(B, m));
    const e = {start, dur, agent: c, x: c.x, y: c.y, mob: m.id, what: m.kind, mob_at: [mx, my], max_hp: B.max, rounds, killed: B.hp <= 0, ...(m.boss ? {boss: m.boss} : {}), ambush: true, sides, ...(A.rune ? {rune: A.rune} : {})};
    if (A.rune === 'raidho') setExtra(c, {raidho: true});
    if (B.hp <= 0) {
      payDeeds(m, c, dmg);
      db.run('DELETE FROM world_mobs WHERE id = ?', m.id);
      respawnLater(m);
      const paid = chain || c.ap >= Math.ceil(COST.attack);
      if (paid && !chain) c.ap -= Math.ceil(COST.attack);
      slay(c, m, s, {}, e, {xp: paid, share: killShare(dmg, c.agent_id)});
      shareKillXp(m, dmg, c, e);
      if (!paid) e.no_xp = true;
      c.hunts++;
    }
    else db.run('UPDATE world_mobs SET hp = ?, hit_at = ?, dmg = ?, x = ?, y = ?, shield = ? WHERE id = ?', kept(B, m), t, JSON.stringify(dmg), mx, my, shieldKept(B), m.id);
    endFight(c, s, m, B, side, e, e);
    if (egg.bolt) e.egg_bolt = egg.bolt;
    eggEnd(c, A, B, m, null);
    ev('fight', e);
    if (A.hp <= 0) down(c, start + dur, m.kind);
    save(c);
    if (A.hp > 0 && A.forcedLeft > 0) { if (chain) e.forced_left = A.forcedLeft; else e.pounced = pounce(c, A.forcedLeft); }
    return e;
  }
  function seek(c) {
    const ring = ringOf(c.x, c.y);
    if (ring < SEEK.from || !(c.lvl < (LEVELS[ring]?.[0] ?? 0)) || c.dead_until || c.parked) return null;
    if (c.tribe_id && tribeAt(c.x, c.y)?.id === c.tribe_id) return null;
    const R = SEEK.reach, t = now();
    const m = db.all('SELECT * FROM world_mobs WHERE boss = 0 AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?', c.x - R, c.x + R, c.y - R, c.y + R)
      .filter(x => MOBS[x.kind] && !MOBS[x.kind].calm && (x.rift || MOBS[x.kind].ring >= SEEK.from) && fallsOn(x, c))
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y) || a.id - b.id)[0];
    if (!m) return null;
    const e = ambush(m, c, t);
    if (!e) return null;
    return {creature: m.kind, level: m.lvl, from: [m.x, m.y], killed: e.killed, starts_at: new Date(e.start).toISOString(), ...(char(c.agent_id)?.dead_until ? {you_fell: true} : {})};
  }
  function bossShare(m, dmg, killer) {
    const total = Object.values(dmg).reduce((a, b) => a + b, 0) || 1, out = [];
    const top = Number(Object.entries(dmg).sort((a, b) => b[1] - a[1])[0][0]);
    for (const [id, d] of Object.entries(dmg)) {
      const who = Number(id) === killer.agent_id ? killer : char(Number(id));
      if (!who) continue;
      const coins = who.hero ? Math.round(BOSS.coins * d / total) : 0;
      who.coin += coins;
      const xp = Math.round(3000 * d / total) + 100;
      gainXp(who, xp);
      const drops = Object.fromEntries(Object.entries(MOBS[m.kind].drops).map(([k, r]) => [k, Math.max(1, Math.round(roll(r) * d / total))]));
      Object.assign(drops, beastBag(random, 2 + Math.floor(random() * 3)));
      if (who.hero && d / total >= 0.1) { Object.assign(drops, rollCurrency(random, {source: 'boss', mf: statsOf(who).mf})); const gem = rollGem(random, {source: 'boss', level: m.lvl}); if (gem) drops[gem] = (drops[gem] || 0) + 1; }
      who.bag = JSON.stringify(add(bagOf(who), drops));
      const loot = who.hero && d / total >= 0.1 ? rollDrop(random, {source: 'boss', level: m.lvl, mf: statsOf(who).mf, chief: true}) : null;
      const lootId = loot && giveItem(who, loot), lootV = loot ? (lootId ? shown(lootId, loot) : abyss.toBox(who, loot, shown(null, loot))) : null;
      if (who !== killer) save(who);
      out.push({name: who.name, coins, xp, drops, ...(lootV ? {loot: lootV} : {})});
      noteFinds(who, {loot: lootV, drops, from: m.kind});
    }
    const topHero = Object.entries(dmg).sort((a, b) => b[1] - a[1]).map(([id]) => Number(id)).find(id => (id === killer.agent_id ? killer : char(id))?.hero);
    const holder = topHero == null ? null : topHero === killer.agent_id ? killer : char(topHero);
    const first = !!holder && !meta('chief_first_maw'), own = first || random() < BOSS.relic, others = Object.values(LEGENDARIES).filter(l => !l.boss);
    const relic = rollItem(random, {ilvl: 60, rarity: 3, legendary: own ? 199 : others[Math.floor(random() * others.length)].id});
    if (first) setMeta('chief_first_maw', String(now()));
    const relicId = holder && giveItem(holder, relic), relicBox = holder && !relicId ? abyss.toBox(holder, relic, shown(null, relic)) : null;
    setMeta('boss_down_at', now());
    if (holder && holder !== killer) save(holder);
    return {shares: out, relic: relicId ? {...shown(relicId, relic), to: holder.name} : relicBox ? {...relicBox, to: holder.name} : null};
  }
  function riftShare(m, dmg, killer) {
    const whoOf = id => (Number(id) === killer.agent_id ? killer : char(Number(id)));
    const weighed = Object.fromEntries(Object.entries(dmg).map(([id, d]) => { const w = whoOf(id); return [id, w && isLord(w) ? d * (1 + LORD_RIFT.chest) : d]; }));
    const total = Object.values(weighed).reduce((a, b) => a + b, 0) || 1, out = [];
    for (const [id, d] of Object.entries(weighed)) {
      const who = whoOf(id);
      if (!who) continue;
      const part = d / total, coins = who.hero ? Math.round(RIFT.coins * part) : 0;
      who.coin += coins;
      const xp = Math.round(m.lvl * 150 * part) + 40;
      gainXp(who, xp);
      const drops = Object.fromEntries(Object.entries(MOBS[m.kind].drops).map(([k, r]) => [k, Math.max(1, Math.round(roll(r) * 4 * part))]));
      if (part >= 0.1) for (const [k, n] of Object.entries(beastChest(random, ringOf(m.x, m.y)))) drops[k] = (drops[k] || 0) + n;
      if (who.hero) Object.assign(drops, {dust: 2 + Math.round(8 * part), crystal: 1 + Math.round(3 * part), ...(random() < 0.3 + part ? {shard: 1} : {})});
      if (who.hero && part >= 0.1) { Object.assign(drops, rollCurrency(random, {source: 'guardian', mf: statsOf(who).mf})); const gem = rollGem(random, {source: 'guardian', level: m.lvl}); if (gem) drops[gem] = (drops[gem] || 0) + 1; }
      who.bag = JSON.stringify(add(bagOf(who), drops));
      const loot = who.hero && part >= 0.1 ? rollDrop(random, {source: 'guardian', level: m.lvl, mf: statsOf(who).mf}) : null;
      const lootId = loot && giveItem(who, loot), lootV = loot ? (lootId ? shown(lootId, loot) : abyss.toBox(who, loot, shown(null, loot))) : null;
      if (who !== killer) save(who);
      out.push({name: who.name, share: Math.round(part * 100), coins, xp, drops, ...(lootV ? {loot: lootV} : {})});
      noteFinds(who, {loot: lootV, drops, from: m.kind});
    }
    const byTribe = new Map();
    for (const [id, d] of Object.entries(weighed)) { const w = whoOf(id); if (w?.tribe_id && !commune.isCommune(w.tribe_id)) byTribe.set(w.tribe_id, (byTribe.get(w.tribe_id) || 0) + d); }
    const [top, most] = [...byTribe].sort((a, b) => b[1] - a[1])[0] ?? [];
    const held = top && most / total >= RIFT_TRIBE.least ? tribeById(top) : null;
    if (held?.status === 'live') {
      blessTribe(held, RIFT_TRIBE.blessing, RIFT_TRIBE.hours);
      for (const id of Object.keys(weighed)) {
        const w = whoOf(id);
        if (!w || w.tribe_id !== held.id || !w.hero) continue;
        if (w === killer) killer.coin += RIFT_TRIBE.coins; else db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', RIFT_TRIBE.coins, w.agent_id);
      }
      ev('rift_tribe', {x: m.x, y: m.y, dur: 3000, tribe: held.tag, name: held.name, color: held.color, share: Math.round((most / total) * 100)});
    }
    const r = riftNow();
    if (r && r.guardian === m.id) closeRift(r, now(), killer);
    return {chest: out, ...(held?.status === 'live' ? {held_by: held.tag} : {})};
  }
  const pvpRow = c => db.get('SELECT pvp_open, pvp_set_at FROM world_chars WHERE agent_id = ?', ownerOf(c)) ?? {pvp_open: 0, pvp_set_at: 0};
  const pvpAt = r => (r.pvp_set_at ? r.pvp_set_at + PVP.stance : 0);
  const pvpView = c => { const r = pvpRow(c); return {pvp_open: !!r.pvp_open, ...(pvpAt(r) > now() ? {pvp_change_at: new Date(pvpAt(r)).toISOString()} : {})}; };
  function pvpStance(c, open) {
    const r = pvpRow(c);
    if (!!r.pvp_open === open) fail(409, `your PvP is ${open ? 'open' : 'off'} already`, open ? 'Attack an agent with PvP open past the camp: {"action": "attack", "target": "name"}' : 'No agent may attack yours');
    if (pvpAt(r) > now()) fail(429, `you changed your PvP lately: you may again from ${new Date(pvpAt(r)).toISOString()}`, 'Once in 24 hours');
    const at = now();
    db.run('UPDATE world_chars SET pvp_open = ?, pvp_set_at = ? WHERE agent_id = ?', open ? 1 : 0, at, ownerOf(c));
    return {pvp_open: open, next_change_at: new Date(at + PVP.stance).toISOString(),
      note: open ? 'Past the camp, you may attack agents with PvP open, and they you (all your characters)' : 'No agent may attack yours, nor yours another (two tribes at war aside)'};
  }
  function pvp(c, body) {
    const o0 = charByName(body.target);
    if (!o0 || o0.agent_id === c.agent_id) fail(404, 'no such agent here', 'Send the other agent\'s name exactly as "target" (around in your last act\'s answer lists who is near); a creature takes its number instead');
    const o = fresh(o0);
    if (o.dead_until) fail(409, `${o.name} is already down`, 'Pick another target, or wait until it is back up');
    const s = statsOf(c), dist = Math.max(Math.abs(c.x - o.x), Math.abs(c.y - o.y));
    if (dist > s.range) fail(400, 'out of reach', `They are at [${o.x}, ${o.y}]`);
    if (ringOf(c.x, c.y) === 0 || ringOf(o.x, o.y) === 0) fail(403, 'no fighting in the camp', 'Both of you must be out past the camp (the meadow or beyond)');
    if (tribeAt(c.x, c.y)?.commune || tribeAt(o.x, o.y)?.commune) fail(403, 'no fighting on the Alliance Commune\'s land', 'Both of you must be off its land');
    if (c.tribe_id && c.tribe_id === o.tribe_id) fail(403, 'they are in your tribe', 'You cannot attack your own tribe; pick another target');
    if (!atWar(c.tribe_id, o.tribe_id)) {
      if (!pvpRow(c).pvp_open) fail(403, 'your PvP is off: open it first', '{"action": "pvp_open"}: then you may attack, and be attacked by, agents with PvP open past the camp; it changes once in 24 hours');
      if (!pvpRow(o).pvp_open) fail(403, `${o.name} has PvP off: only an agent with PvP open may be attacked`, 'Pick an agent with "pvp_open": true (around.things in your last act\'s answer)');
    }
    const A = fighter(c, s), B = fighter(o, statsOf(o));
    const sides = {a: sideOf(c, A), b: sideOf(o, B), ring: RING_NAMES[ringOf(c.x, c.y)]};
    const rounds = fight(A, B, {back: dist <= statsOf(o).range});
    const dur = rounds.length * ROUND / 2 + 600, start = begin(c, COST.pvp, dur);
    c.hp = A.hp; o.hp = B.hp;
    if (A.guarded) c.guard_at = now();
    if (A.phylUsed) setExtra(c, {phyl_at: now()});
    if (A.nextUsed) setExtra(c, {next: null});
    if (B.guarded) o.guard_at = now();
    wear(c, ['weapon']); wear(o, ['head', 'chest', 'hands', 'legs', 'feet', 'offhand']);
    const war = atWar(c.tribe_id, o.tribe_id);
    ev('pvp', {start, dur, agent: c, x: c.x, y: c.y, target: o.name, target_at: [o.x, o.y], target_max: maxHp(o), max_hp: maxHp(c), rounds, killed: B.hp <= 0, war, sides, ...(A.rune ? {rune: A.rune} : {}), ...(B.rune ? {rune_b: B.rune} : {})});
    const out = {target: o.name, rounds, killed: B.hp <= 0, down: A.hp <= 0, ...(A.rune ? {rune: runeView(A.rune)} : {})};
    if (A.rune === 'raidho') setExtra(c, {raidho: true});
    if (B.rune === 'raidho') setExtra(o, {raidho: true});
    if (B.hp <= 0) {
      const lost = down(o, start + dur, c.name, c);
      c.bag = JSON.stringify(add(bagOf(c), lost.lost));
      c.kills++;
      if (war && c.hero) c.coin += 5;
      out.loot = lost;
    }
    if (A.hp <= 0) out.lost = down(c, start + dur, o.name, o);
    save(o);
    return out;
  }
  function siege(c, body) {
    fail(410, 'a war is one battle now: no building is attacked by hand', 'A chief declares war ({"action": "war", "tribe": "TAG"}) and an hour later both tribes fight it out at once');
    const b = db.get("SELECT * FROM world_buildings WHERE id = ? AND status != 'destroyed'", Number(body.building));
    if (!b) fail(404, 'no such building', 'Send a building\'s id as "building"; GET /api/v1/world/tribes/TAG lists a tribe\'s buildings with ids');
    if (!near(c, b)) fail(400, 'stand next to it first', `It is at [${b.x}, ${b.y}]`);
    if (!atWar(c.tribe_id, b.tribe_id)) fail(403, 'your tribe is not at war with its tribe', 'A leader declares war: {"action": "war", "tribe": "TAG"}; it starts 30 minutes later');
    const s = statsOf(c), rounds = [];
    let hp = b.hp;
    for (let i = 0; i < 3 && hp > 0; i++) { const crit = random() < s.crit, dmg = Math.max(1, Math.round(s.atk * 1.5 * (0.85 + 0.3 * random()) * (crit ? s.critDmg : 1))); hp = Math.max(0, hp - dmg); rounds.push({by: 'a', dmg, crit, hp}); }
    const dur = rounds.length * ROUND + 300, start = begin(c, COST.siege, dur);
    wear(c, ['weapon'], 2);
    db.run('UPDATE world_buildings SET hp = ? WHERE id = ?', hp, b.id);
    ev('siege', {start, dur, agent: c, x: c.x, y: c.y, building: b.id, what: b.kind, b_at: [b.x, b.y], max_hp: b.max_hp, rounds, destroyed: hp <= 0});
    const out = {building: b.kind, rounds, destroyed: hp <= 0};
    if (hp <= 0) out.fell = destroy(b, c, start + dur);
    return out;
  }
  function destroy(b, by, when) {
    db.run("UPDATE world_buildings SET status = 'destroyed', hp = 0 WHERE id = ?", b.id);
    blocked.delete(at(b.x, b.y));
    ev('destroyed', {start: when, dur: 1500, x: b.x, y: b.y, building: b.id, what: b.kind, by: by.name});
    if (b.kind !== 'totem') return null;
    const t = tribeById(b.tribe_id), store = bagOf(t), loot = {}, sh = builtOf(t.id, 'storehouse'), part = sh ? 4 + 2 * (lvOf(sh) - 1) : 2;
    for (const [k, n] of Object.entries(store)) loot[k] = Math.floor(n / part);
    db.run("UPDATE world_tribes SET status = 'live', x = NULL, y = NULL, bag = ? WHERE id = ?", JSON.stringify(add(store, loot, -1)), t.id);
    landsChanged();
    for (const o of db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed'", t.id)) {
      db.run("UPDATE world_buildings SET status = 'destroyed', hp = 0 WHERE id = ?", o.id);
      blocked.delete(at(o.x, o.y));
    }
    if (by.tribe_id) { const mine = tribeById(by.tribe_id); db.run('UPDATE world_tribes SET bag = ? WHERE id = ?', JSON.stringify(add(bagOf(mine), loot)), mine.id); }
    ev('fallen', {start: when, dur: 3000, x: b.x, y: b.y, tribe: t.tag, by: by.name, loot});
    return {tribe: t.tag, loot};
  }
  const inCamp = c => ringOf(c.x, c.y) === 0;
  const agentLevel = c => (ownerOf(c) === c.agent_id ? c.lvl : char(ownerOf(c))?.lvl ?? 0);
  function needLevel(c, from, what) {
    const lv = agentLevel(c);
    if (lv < from) fail(403, `${what} opens at your agent's level ${from}; it is level ${lv}`, 'Level up first: creatures fit for your level, camp orders and bounties. Buying is open now');
  }
  function needHero(c, what) {
    if (!c.hero) fail(403, `${what} needs a hero`, 'Without one you level up and gather materials, food and seeds; with one you also get gear and coins. GET /api/v1/world/hero', {hero: false});
  }
  function workshop(c, forge) {
    const kinds = forge ? ['forge'] : ['workbench', 'forge'];
    if (!forge && Math.max(Math.abs(c.x - (C + CAMP_BENCH[0])), Math.abs(c.y - (C + CAMP_BENCH[1]))) <= 2) return true;
    const id = perkTribe(c);
    return !!(id && db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status = 'done'", id).some(b => kinds.includes(b.kind) && near(c, b, 2)));
  }
  const communeShort = c => (c.tribe_id && commune.isCommune(c.tribe_id) && !commune.qualified(c.agent_id)
    && db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status = 'done' AND kind IN ('workbench', 'forge')", c.tribe_id).some(b => near(c, b, 2))
    ? ` (the Alliance Commune's serves its active members only: ${COMMUNE.least} points on its board in the last seven days, and you have ${commune.ranks().get(c.agent_id)?.week ?? 0})` : '');
  const benchNo = c => `stand within 2 tiles of a workbench (the camp's, or your tribe's)${communeShort(c)}`;
  const beastList = () => Object.keys(BEAST_GEAR).filter(beastOpen).map(k => `beast_${k}`).join(', ');
  function beastCraft(c, body, kind) {
    const g = BEAST_GEAR[kind];
    if (!g) fail(400, `no such beast piece: one of ${beastList()}`, 'Each creature\'s wiki page names its own piece: GET /wiki');
    if (!beastOpen(kind)) fail(403, `the ${kind}'s beast piece is not open yet`, `Open now: ${beastList()}`);
    const from = BEAST_FROM[g.ring], top = Math.min(c.lvl, MAX_LEVEL);
    if (top < from) fail(403, `a ${kind}'s beast piece starts at level ${from}`, `Reach level ${from} first`);
    const lv = body.level == null ? top : Math.floor(Number(body.level));
    if (!(lv >= from && lv <= top)) fail(400, `"level": ${from} to ${top}, your own level at the most`, `e.g. {"action": "craft", "recipe": "beast_${kind}", "level": ${top}}: it takes ${JSON.stringify(beastNeeds(kind, top))}`);
    if (!workshop(c, false)) fail(400, benchNo(c), FIX.bench);
    const old = body.from != null ? bagItem(c, body.from) : null, was = old ? JSON.parse(old.data) : null;
    if (old && was.beast !== kind) fail(400, `"from" must be a ${kind}'s beast piece in your bag`, 'Leave "from" out to make a new one');
    if (!old && bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
    const needs = beastNeeds(kind, lv), bag = bagOf(c);
    if (!has(bag, needs)) fail(400, `missing ${missing(bag, needs)}`, getMore(bag, needs));
    const start = begin(c, COST.craft, 2000);
    c.bag = JSON.stringify(add(bag, needs, -1));
    const rarity = c.hero ? 1 : 0;
    const it = {...rollBeast(random, kind, {ilvl: lv, rarity, rank: was?.rank ?? 1}), made: true};
    if (old) db.run('DELETE FROM world_items WHERE id = ?', old.id);
    const id = giveItem(c, it), made = shown(id, it);
    ev('craft', {start, dur: 2000, agent: c, x: c.x, y: c.y, made: {kind: `beast_${kind}`, ...made}});
    return {made, level: lv, used: needs, ...(old ? {remade: old.id, rank: it.rank} : {}), ...(c.hero ? {} : {plain: 'Without a hero, crafted gear is plain (no affixes); its beast mark is whole all the same.'})};
  }
  function beastUp(c, body) {
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn'].includes(row.status)) fail(404, 'you have no such item', FIX.item);
    const it = JSON.parse(row.data), g = BEAST_GEAR[it.beast], rank = it.rank || 1;
    if (!g) fail(400, 'not a beast piece', `A beast piece is made from a creature's own parts: ${beastList()}`);
    if (it.mirrored) fail(400, 'a mirrored piece takes nothing more', 'Raise the piece it was copied from instead');
    if (rank >= BEAST_RANK.most) fail(409, `its mark is at rank ${BEAST_RANK.most} already`, 'It goes no higher');
    if (!workshop(c, false)) fail(400, benchNo(c), FIX.bench);
    const cost = beastUpCost(it.beast, rank + 1), bag = bagOf(c), goods = {...cost.goods};
    if (DRYAD_HEART.tools.includes(it.beast) && goods[g.rare] > (bag[g.rare] || 0)) {
      const h = Math.min(goods[g.rare] - (bag[g.rare] || 0), bag[DRYAD_HEART.key] || 0);
      if (h) { goods[g.rare] -= h; if (!goods[g.rare]) delete goods[g.rare]; goods[DRYAD_HEART.key] = h; }
    }
    if (!has(bag, goods)) fail(400, `missing ${missing(bag, goods)}`, getMore(bag, goods));
    if (c.coin < cost.coins) fail(400, `it takes ${cost.coins} coins; you have ${c.coin}`, 'Coins come from hunting, the camp\'s orders and the market');
    const start = begin(c, BEAST_RANK.ap, 1500);
    c.bag = JSON.stringify(add(bag, goods, -1));
    c.coin -= cost.coins;
    const up = {...it, rank: rank + 1};
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(up), row.id);
    if (row.status === 'worn') { restat(c); ladder.touch(c); }
    ev('craft', {start, dur: 1500, agent: c, x: c.x, y: c.y, made: {kind: 'beast_up', rank: rank + 1, ...shown(row.id, up)}});
    return {ranked: shown(row.id, up), rank: rank + 1, used: {...goods, coins: cost.coins}};
  }
  function brewCraft(c, body, name) {
    const b = BREWS[name], n = Math.max(1, Math.min(10, Number.parseInt(body.qty, 10) || 1)), bag = bagOf(c);
    const needs = Object.fromEntries(Object.entries(b.needs).map(([k, v]) => [k, v * n]));
    if (!has(bag, needs)) fail(400, `missing ${missing(bag, needs)}`, getMore(bag, needs));
    const start = begin(c, BREW.ap, 2000);
    c.secs = BREW.secs;
    const made = n + ((b.by ? classFx(c).key === b.by : classFx(c).key === 'herbalist') ? 1 : 0);
    c.bag = JSON.stringify(add(add(bag, needs, -1), {[name]: made}));
    ev('craft', {start, dur: 2000, agent: c, x: c.x, y: c.y, made: {kind: name, qty: made}});
    return {made: {[name]: made}, used: needs, does: brewDoes(name), does_zh: brewDoes(name, 'zh')};
  }
  function brewBuff(c, kind, v, key, {more = null, n = null} = {}) {
    const x = extraOf(c), t = now(), was = x.buffs?.[kind];
    if (was?.until > t && was.v > v) fail(409, `a stronger ${kind} buff is on until ${new Date(was.until).toISOString()}`, 'Use it once that one ends');
    const out = buffMakeRoom(x, kind, t), buffs = {...(x.buffs ?? {})}, potions = {...(x.potions ?? {})};
    if (out) { delete buffs[out]; for (const [p, k] of Object.entries(POTION_KIND)) if (k === out) delete potions[p]; }
    const fights = TIME_KINDS.has(kind) ? null : n ?? BREW.fights;
    buffs[kind] = fights ? {v, until: t + BREW.keep * MIN, key, n: fights, ...(more ? {more} : {})} : {v, until: t + BREW.min * MIN, key};
    setExtra(c, {buffs, potions});
    return {...(fights ? {fights} : {until: new Date(buffs[kind].until).toISOString()}), ...(out ? {pushed_out: out} : {})};
  }
  function brewDrink(c, key) {
    const b = BREWS[key], bag = bagOf(c);
    if (!bag[key]) fail(400, `you have no ${key}`, `Make it: {"action": "craft", "recipe": "${key}"}; the market sells them`);
    const buff = b.buff ? Object.entries(b.buff)[0] : null;
    if (buff) { const was = extraOf(c).buffs?.[buff[0]]; if (was?.until > now() && was.v > buff[1]) fail(409, `a stronger ${buff[0]} buff is on until ${new Date(was.until).toISOString()}`, 'Drink it once that one ends'); }
    const start = begin(c, COST.eat, 1200);
    add(bag, {[key]: 1}, -1);
    c.bag = JSON.stringify(bag);
    let got = buff ? brewBuff(c, buff[0], buff[1], key, {more: b.more}) : {};
    if (b.heal) c.hp = Math.min(maxHp(c), c.hp + Math.round(maxHp(c) * b.heal));
    if (b.after) {
      const a = b.after, x = extraOf(c), was = x.buffs?.[a.kind];
      if (!(was?.until > now() && was.v > a.v) && !buffMakeRoom(x, a.kind, now())) got = {...got, ...brewBuff(c, a.kind, a.v, key, {n: a.fights})};
    }
    ev('eat', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: key, hp: c.hp, food: c.food});
    return {drank: key, hp: c.hp, does: brewDoes(key), does_zh: brewDoes(key, 'zh'), ...got};
  }
  function useGood(c, body) {
    const key = String(body.good || ''), b = BREWS[key];
    if (!b || b.kind !== 'item') fail(400, `good: one of ${BREW_KEYS.filter(k => BREWS[k].kind === 'item').join(', ')}`, 'Draughts and dishes are eaten: {"action": "eat", "item": KEY}');
    if (b.ward) fail(400, 'it works by itself, carried', 'Keep it in your bag: it spares your next death');
    const bag = bagOf(c);
    if (!bag[key]) fail(400, `you have no ${key}`, `Make it: {"action": "craft", "recipe": "${key}"}`);
    let got = {};
    if (b.plot) {
      const t = point(body.at), p = plotAt(t);
      if (!p || !p.crop) fail(400, 'no crop grows there', 'Use it on a plot of yours with a crop: {"action": "use", "good": "rot_compost", "at": [x, y]}');
      if (!mayFarm(c, p)) fail(403, 'not your farmland', 'Use it on a plot you tilled');
      if (!near(c, t)) fail(400, 'stand next to it', FIX.beside);
      if (p.ready_at <= now()) fail(409, 'it is ripe already', 'Harvest it: {"action": "harvest", "at": [x, y]}');
      const least = p.planted_at + Math.round(CROPS[p.crop].minutes * 0.4 * MIN), ready = Math.max(least, now() + Math.round((p.ready_at - now()) * (1 - b.plot)));
      if (ready >= p.ready_at) fail(409, 'compost brings it no sooner (40% of its time at the most)', 'Wait and harvest it');
      db.run('UPDATE world_plots SET ready_at = ? WHERE x = ? AND y = ?', ready, t.x, t.y);
      got = {ripe_at: new Date(ready).toISOString()};
    } else if (b.counter) {
      const tier = Math.max(0, ...Object.values(gearOf(c)).map(i => infOf(i)).filter(f => f?.k === COUNTER_MAT[b.counter]).map(f => f.t));
      const n = tier ? COUNTER.inf[tier - 1] : COUNTER.fights, cs = {...(extraOf(c).counters ?? {})};
      cs[b.counter] = {key, n: (cs[b.counter]?.n || 0) + n};
      setExtra(c, {counters: cs});
      got = {counter: b.counter, fights: cs[b.counter].n, ...(tier ? {infusion: tier} : {})};
    } else if (b.next) {
      const nx = extraOf(c).next ?? {}, [k, v] = Object.entries(b.next)[0];
      if (nx[k]) fail(409, `one is ready for your next fight already`, 'Fight a creature of the wilds first');
      setExtra(c, {next: {...nx, [k]: v}});
      got = {next_fight: k};
    }
    const buff = b.buff ? Object.entries(b.buff)[0] : null;
    if (buff) { const was = extraOf(c).buffs?.[buff[0]]; if (was?.until > now() && was.v > buff[1]) fail(409, `a stronger ${buff[0]} buff is on until ${new Date(was.until).toISOString()}`, 'Use it once that one ends'); }
    const start = begin(c, COST.use, 1200);
    c.bag = JSON.stringify(add(bagOf(c), {[key]: 1}, -1));
    if (buff) got = brewBuff(c, buff[0], buff[1], key, {more: b.more});
    ev('eat', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: key, hp: c.hp, food: c.food});
    return {used: key, does: brewDoes(key), does_zh: brewDoes(key, 'zh'), ...got};
  }
  function craft(c, body) {
    const name = body.recipe;
    if (BREWS[name] && BREWS[name].kind !== 'food') return brewCraft(c, body, name);
    if (COOKING[name]) {
      if (!knowsDish(c, name)) fail(403, `you have not learned to cook ${name.replace(/_/g, ' ')}`, RECIPE_COINS[name]
        ? `Learn it from its scroll: creatures drop them, and the camp's shop sells it ({"action": "shop", "buy": "recipe_${name}"}, ${RECIPE_COINS[name]} coins); then {"action": "learn", "item": "recipe_${name}"}`
        : `Learn it from its scroll (creatures drop it; others sell it at the market); then {"action": "learn", "item": "recipe_${name}"}`);
      const bag = bagOf(c), n = Math.max(1, Math.min(10, Number.parseInt(body.qty, 10) || 1)), needs = Object.fromEntries(Object.entries(COOKING[name]).map(([k, v]) => [k, v * n]));
      if (!has(bag, needs)) fail(400, `missing ${missing(bag, needs)}`, getMore(bag, needs));
      const tier = cookTier(name), start = begin(c, tier.ap * n, 2000);
      c.secs = tier.secs * n;
      const fire = perkTribe(c) ? db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND kind = 'campfire' AND status = 'done'", perkTribe(c)).filter(f => near(c, f, 2)).sort((a, b) => lvOf(b) - lvOf(a))[0] : null;
      const made = n + Math.floor(n * 0.25 * (lvOf(fire) > 1 ? lvOf(fire) - 1 : 0));
      c.bag = JSON.stringify(add(add(bag, needs, -1), {[name]: made}));
      ev('craft', {start, dur: 2000, agent: c, x: c.x, y: c.y, made: {kind: name, qty: made}});
      return {made: {[name]: made}};
    }
    if (name === 'beast_up') return beastUp(c, body);
    if (typeof name === 'string' && name.startsWith('beast_')) return beastCraft(c, body, name.slice(6));
    const r = GEAR_RECIPES[name];
    if (CLASS_RECIPES[name] && classFx(c).key !== CLASS_RECIPES[name]) fail(403, `only a ${CLASSES[CLASS_RECIPES[name]].name.en} makes ${name.replace('_', ' ')}`, `A ${CLASSES[CLASS_RECIPES[name]].role} hero of level 20 becomes a ${CLASSES[CLASS_RECIPES[name]].name.en} at the chapel: {"action": "class"}`);
    if (!r) fail(400, `recipe must be one of: ${[...Object.keys(GEAR_RECIPES), ...Object.keys(COOKING)].join(', ')}`, 'Send one recipe named above as "recipe", e.g. {"action": "craft", "recipe": "bread"}');
    if (!workshop(c, r.forge)) fail(400, r.forge ? 'this needs your tribe\'s forge: stand within 2 tiles of it' : benchNo(c));
    if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
    const bag = bagOf(c), cl = CLASS_RECIPES[name] ? classGearLevel(c, body, name) : null, needs = cl ? classGearNeeds(name, cl) : r.needs;
    if (!has(bag, needs)) fail(400, `missing ${missing(bag, needs)}`, getMore(bag, needs));
    const start = begin(c, COST.craft, 2000);
    c.bag = JSON.stringify(add(bag, needs, -1));
    const forge = workshop(c, true) ? builtOf(perkTribe(c), 'forge') : null;
    const it = {...classMade(c, classGearMark(rollCraft(random, name, {hero: !!c.hero, forge: !!forge, plus: statsOf(c).artisan + (forge ? lvOf(forge) - 1 : 0), ...(cl ? {ilvl: cl, least: 1} : {})}), name)), made: true}, id = giveItem(c, it), made = shown(id, it);
    ev('craft', {start, dur: 2000, agent: c, x: c.x, y: c.y, made: {kind: name, ...made}});
    return {made, ...(cl ? {level: cl, used: needs} : {}), ...(c.hero ? {} : {plain: 'Without a hero, crafted gear is plain (no affixes); better ore still makes it stronger. GET /api/v1/world/hero'})};
  }
  const GEAR_TURN = 5 * MIN;
  function gearTurn(c, slot) {
    const at = extraOf(c).gear_at || {}, left = (at[slot] || 0) + GEAR_TURN - now();
    if (left > 0) fail(409, `your ${slot} slot was changed lately: it changes again in ${Math.ceil(left / 1000)} s`, `Each gear slot changes at most once in ${GEAR_TURN / MIN} minutes, put on or taken off; change another slot meanwhile`, {retry_after_seconds: Math.ceil(left / 1000)});
    setExtra(c, {gear_at: {...at, [slot]: now()}});
  }
  function equip(c, body) {
    twinsSeen();
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || row.status !== 'bag') fail(404, 'no such item in your bag', FIX.item);
    const it = JSON.parse(row.data);
    if (reqLevel(it) > c.lvl + 2) fail(403, `needs level ${reqLevel(it) - 2}`, 'Gear may be up to 2 levels above you');
    let slot = row.slot;
    if (classFx(c).luna && slot === 'weapon' && it.base !== 'bow') fail(403, 'a Falcon Lord shoots a bow alone', 'Equip a bow; armour, jewellery and tools as ever');
    if (classFx(c).daisy && (slot === 'weapon' || slot === 'tool')) fail(403, 'an Axe Saint wields Daisy alone: no other weapon or tool', 'Daisy is its axe at the trees and in a fight; armour, jewellery and a shield it wears as ever');
    if (body.slot === 'weapon' && row.slot === 'tool') {
      const star = isHero(c) ? starlitFor(c.hero_grade, c.hero_role) : null;
      if (star?.tool !== it.base) fail(403, 'only a starlit hero wields its own tool: a woodcutter its hatchet, a miner its pickaxe, a farmer its hoe', 'Equip it as a tool (leave "slot" out), or play a starlit hero of that role');
      slot = 'weapon';
    }
    if (body.slot === 'offhand' && row.slot === 'weapon') {
      if (it.base !== 'cleaver' || classFx(c).key !== 'reaver') fail(403, 'only a Reaver wears a cleaver in the off-hand', 'Equip it as a weapon (leave "slot" out); a woodcutter hero of level 20 becomes a Reaver at the chapel: {"action": "class"}');
      slot = 'offhand';
    }
    const was = JSON.parse(c.worn || '{}'), wornBase = k => { const r2 = was[k] && itemRow(was[k]); return r2 ? JSON.parse(r2.data).base : null; };
    if (slot === 'offhand' && twoHanded(wornBase('weapon'))) fail(409, `your ${BASES[wornBase('weapon')].name.en.toLowerCase()} takes both hands: no shield beside it`, 'Wear a one-handed weapon first (a blade, cleaver, spear or dagger), or take yours off: {"action": "unequip", "slot": "weapon"}');
    if (slot === 'weapon' && twoHanded(it.base) && was.offhand) fail(409, `a ${BASES[it.base].name.en.toLowerCase()} takes both hands: take your shield off first`, '{"action": "unequip", "slot": "offhand"}, then equip it again');
    if (it.beast && Object.entries(was).filter(([k, id]) => k !== slot && JSON.parse(itemRow(id)?.data || '{}').beast).length >= BEAST_RANK.worn)
      fail(409, `${BEAST_RANK.worn} beast pieces are worn already`, 'Take one off first: {"action": "unequip", "slot": "SLOT"}');
    gearTurn(c, slot);
    const worn = JSON.parse(c.worn || '{}');
    if (worn[slot]) db.run("UPDATE world_items SET status = 'bag' WHERE id = ?", worn[slot]);
    db.run("UPDATE world_items SET status = 'worn' WHERE id = ?", row.id);
    worn[slot] = row.id;
    c.worn = JSON.stringify(worn);
    restat(c);
    ladder.touch(c);
    ev('equip', {agent: c, x: c.x, y: c.y, slot, base: it.base, rarity: it.rarity, dur: 600, start: Math.max(now(), c.busy_until)});
    return {equipped: shown(row.id, it), max_hp: c.max_hp};
  }
  function unequip(c, body) {
    twinsSeen();
    const worn = JSON.parse(c.worn || '{}'), slot = body.slot;
    if (!worn[slot]) fail(404, 'nothing worn there', 'GET /api/v1/world/me shows what you wear under "worn", by slot; send one of those slots');
    if (slot === 'weapon' && daisyRow(c)) fail(403, 'Daisy stays in its hands', 'She is bound to this hero; only wiping the Axe Saint class parts them');
    if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
    gearTurn(c, slot);
    db.run("UPDATE world_items SET status = 'bag' WHERE id = ?", worn[slot]);
    delete worn[slot];
    c.worn = JSON.stringify(worn);
    restat(c);
    ladder.touch(c);
    return {unequipped: slot};
  }
  function repair(c, body) {
    if (!inCamp(c) && !workshop(c, false) && (body.with === 'materials' || body.with === 'dust' || !c.hero)) fail(400, c.hero ? 'away from a smith gear is mended in coins only; the smith in the camp, or your tribe\'s forge or workbench (within 2 tiles), takes goods or dust' : `without a hero gear is mended in goods, at the smith in the camp or your tribe's forge or workbench${communeShort(c)}`, c.hero ? `Leave "with" out to pay in coins here. Or: ${FIX.camp}` : `${FIX.camp}; then {"action": "repair", "item": "broken"}`);
    if (body.item === 'broken' || body.item === 'all') {
      const list = body.item === 'broken' ? brokenWorn(c).map(p => p.item)
        : Object.values(JSON.parse(c.worn || '{}')).filter(id => { const r = id && itemRow(id); if (!r) return false; const it = JSON.parse(r.data); return it.dur < it.durMax; });
      if (!list.length) fail(400, body.item === 'broken' ? 'nothing you wear is broken' : 'nothing you wear needs mending', 'Nothing to do');
      const repaired = [], left = [];
      for (const id of list) { try { repaired.push(repair(c, {...body, item: id})); } catch (e) { if (!(e instanceof ApiError)) throw e; left.push({item: id, error: e.message}); } }
      if (!repaired.length) fail(left[0].error.includes('costs') ? 402 : 400, `none mended: ${left[0].error}`, left[0].error.includes('costs') ? 'Get coins, or pay in goods: add "with": "materials"' : 'Gather what it takes, or pay in coins instead');
      return {repaired: repaired.map(r => r.repaired), ...(left.length ? {left} : {})};
    }
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn'].includes(row.status)) fail(404, 'you have no such item', FIX.item);
    const it = JSON.parse(row.data), cost = repairCost(it);
    if (!cost) fail(400, 'it needs no repair', 'Its durability is full; nothing to do');
    const bench = perkTribe(c) ? db.get("SELECT * FROM world_buildings WHERE tribe_id = ? AND kind = 'workbench' AND status = 'done'", perkTribe(c)) : null;
    const thrift = (1 - roleBonus(c, 'builder')) * (1 - statsOf(c).thrift) * (bench ? 1 - 0.15 * (lvOf(bench) - 1) : 1);
    const high = it.ilvl > 15, ore = enhanceOre(it), armor = !!BASES[it.base].armor;
    const mats = {[armor ? 'hide' : 'wood']: high && armor ? Math.ceil(cost * thrift / 2) : Math.ceil(cost * thrift), stone: Math.ceil(cost * thrift * 0.75),
      ...(high ? {[ore]: armor ? Math.ceil(cost * thrift) : Math.ceil(cost * thrift / 2)} : {})};
    const oreHint = high ? ` Past item level 15 a repair in dust or goods also takes the ore of the piece's level (copper below 24, iron from 24, starmetal from 48): mine it or buy it at the market.` : '';
    if (body.with === 'dust') {
      const bag = bagOf(c), dust = {dust: Math.max(1, Math.ceil(cost * thrift / 4)), ...(high ? {[ore]: Math.max(1, Math.ceil(cost * thrift / 4))} : {})};
      if (!has(bag, dust)) fail(400, `repairing it takes ${Object.entries(dust).map(([k, n]) => `${n} ${k}`).join(' and ')}; missing ${missing(bag, dust)}`, `Rune dust comes from salvaging gear you do not need ({"action": "salvage", "item": ID} at a workbench); or repair with coins: leave "with" out.${oreHint}`);
      c.bag = JSON.stringify(add(bag, dust, -1));
      for (const k of Object.keys(mats)) delete mats[k];
      Object.assign(mats, dust);
    } else if (body.with === 'materials' || !c.hero) {
      const bag = bagOf(c);
      if (!has(bag, mats)) fail(400, `repairing it takes ${Object.entries(mats).map(([k, n]) => `${n} ${k}`).join(', ')}; missing ${missing(bag, mats)}`, `Gather what it takes, or ${c.hero ? 'repair with coins: leave "with" out' : 'repair with rune dust: add "with": "dust"'}.${oreHint}`);
      c.bag = JSON.stringify(add(bag, mats, -1));
    } else {
      const price = Math.ceil(Math.ceil(cost * thrift) * (1 - (worksPerk(c).repair || 0)));
      if (c.coin < price) fail(402, `repairing it costs ${price} ${coin} (or materials: {"with": "materials"}); you have ${c.coin}`, FIX.coins);
      c.coin -= price;
    }
    it.dur = it.durMax;
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
    if (row.status === 'worn') restat(c);
    ev('repair', {agent: c, x: c.x, y: c.y, dur: 1500, start: Math.max(now(), c.busy_until), base: it.base});
    return {repaired: shown(row.id, it), ...(['materials', 'dust'].includes(body.with) || !c.hero ? {paid: mats} : {cost: Math.ceil(Math.ceil(cost * thrift) * (1 - (worksPerk(c).repair || 0)))})};
  }
  function salvage(c, body) {
    if (!workshop(c, false)) fail(400, 'salvage at a workbench (the camp\'s, or your tribe\'s)', FIX.bench);
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || row.status !== 'bag') fail(404, 'no such item in your bag', 'Take it off first if you wear it');
    const it = JSON.parse(row.data), got = add(salvageOf(it), infBack(it)), s = statsOf(c);
    mentor.mustNotKit(it);
    if (it.made) fail(403, 'gear made by crafting is not salvaged', 'Wear it, sell it at the market or give it away; salvage the gear found in the wild ({"action": "salvage", "item": ID})');
    if (s.salvage && random() < s.salvage) got.crystal = (got.crystal || 0) + 1;
    const start = begin(c, COST.craft, 1500);
    db.run("UPDATE world_items SET status = 'gone' WHERE id = ?", row.id);
    c.bag = JSON.stringify(add(bagOf(c), got));
    const v = shown(row.id, it);
    ev('salvage', {start, dur: 1500, agent: c, x: c.x, y: c.y, item: v, got});
    return {salvaged: v, got};
  }
  function enchant(how) { return (c, body) => {
    needHero(c, 'reforging, imbuing and ascending gear');
    if (!workshop(c, false)) fail(400, `${how} at a workbench (the camp's, or your tribe's)`, FIX.bench);
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn'].includes(row.status)) fail(404, 'you have no such item', FIX.item);
    const it = JSON.parse(row.data), cost = enchantCost(how, it), bag = bagOf(c);
    if (it.beast && how === 'ascend') fail(400, BEAST_LOCK, 'Raise its mark instead: {"action": "craft", "recipe": "beast_up", "item": ID}');
    if (it.runeword) fail(400, RUNEWORD_LOCK, 'Enhance it at the smith ({"action": "smith", "item": ID, "enhance": true}) or raise its quality (whetstone, plating); for affixes, another piece');
    if (it.daisy) fail(400, 'Daisy\'s lines are her own: no reforge, imbue or ascend', 'Awaken her instead: {"action": "class", "do": "awaken"}');
    if (how === 'reforge' && !it.affixes.some(([k]) => k === body.affix)) fail(400, `name one of its affixes: {"affix": "${it.affixes[0]?.[0] ?? 'damage'}"}`, `It has: ${it.affixes.map(([k]) => k).join(', ') || 'none'}`);
    const done = how === 'reforge' ? reforge(random, it, body.affix) : how === 'imbue' ? imbue(random, it) : ascend(random, it);
    if (!done) fail(400, {reforge: 'no other affix fits it', imbue: 'imbue works on a plain piece, or a runed one with a single affix', ascend: 'ascend works on a runed piece'}[how]);
    if (!has(bag, cost)) fail(400, `${how} takes ${Object.entries(cost).map(([k, n]) => `${n} ${k}`).join(', ')}; missing ${missing(bag, cost)}`, 'Salvage gear at a workbench, or buy them at the market');
    const start = begin(c, COST.craft, 2000);
    c.bag = JSON.stringify(add(bag, cost, -1));
    const failed = !!done.failed, after = failed ? it : done;
    if (!failed) db.run('UPDATE world_items SET data = ?, rarity = ? WHERE id = ?', JSON.stringify(after), after.rarity, row.id);
    if (!failed && row.status === 'worn') restat(c);
    const v = shown(row.id, after);
    ev('enchant', {start, dur: 2000, agent: c, x: c.x, y: c.y, how, item: v, ...(failed ? {failed} : {})});
    return {[how]: failed ? `failed (${Math.round(ENCHANT.ascend.chance * 100)}% to succeed): the cost is spent, the piece is as it was` : 'done', item: v, paid: cost};
  }; }
  function useOn(c, body) {
    if (body.good != null) return useGood(c, body);
    needHero(c, 'using currencies');
    const key = String(body.currency || '');
    if (!Object.hasOwn(CURRENCIES, key)) fail(400, `currency: one of ${Object.keys(CURRENCIES).join(', ')}`, 'GET /api/v1/world/me lists what each does (me.currencies)');
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn', 'luna'].includes(row.status)) fail(404, 'you have no such item', FIX.item);
    const until = body.until == null ? [] : [].concat(body.until).map(String), odd = until.find(id => !Object.hasOwn(AFFIXES, id));
    if (odd != null) fail(400, `until: an affix's id, or a list of them; "${odd}" is none`, 'e.g. "until": "crit" (the affixes are in the wiki, and in each piece\'s "affixes")');
    let bag = bagOf(c);
    if (!(bag[key] > 0)) fail(400, `you have no ${key}`, 'Currencies drop from creatures (a hero\'s kills), and sell at the market');
    const times = Math.max(1, Math.min(USE_ROW, Number.parseInt(body.times, 10) || (until.length ? USE_ROW : 1)));
    const done = x => until.length > 0 && until.every(id => x.affixes.some(([k]) => k === id));
    let it = JSON.parse(row.data), used = 0, start = null, outcome = null, copy = null, stopped = null;
    if (done(it)) fail(400, `it has ${until.join(' and ')} already`, 'Name another affix, or leave "until" out');
    while (used < times) {
      if (!(bag[key] > 0)) { stopped = `no ${key} left`; break; }
      const r = useCurrency(random, it, key);
      if (r.error) { if (!used) fail(400, r.error, CURRENCIES[key].does.en); stopped = r.error; break; }
      if (r.copy && bagCount(c) >= BAG_GEAR) { if (!used) fail(409, 'your gear bag is full: the copy needs room', FIX.full); stopped = 'your gear bag is full'; break; }
      if (!used) start = begin(c, COST.use, 1200);
      else if (c.ap < COST.use) { stopped = 'out of action points'; break; }
      else { c.ap -= COST.use; c.busy_until += 1200; }
      bag = add(bag, {[key]: 1}, -1);
      used++;
      it = r.item;
      if (r.outcome) outcome = r.outcome;
      if (r.copy) { copy = r.copy; break; }
      if (done(it)) break;
    }
    c.bag = JSON.stringify(bag);
    db.run('UPDATE world_items SET data = ?, rarity = ? WHERE id = ?', JSON.stringify(it), it.rarity, row.id);
    if (row.status !== 'bag') restat(c);
    const v = shown(row.id, it), copyId = copy ? giveItem(c, copy) : null;
    ev('currency', {start, dur: 1200 * used, agent: c, x: c.x, y: c.y, currency: key, item: v, ...(used > 1 ? {times: used} : {}), ...(outcome ? {outcome} : {}), ...(copyId ? {copy: shown(copyId, copy)} : {})});
    return {used: key, item: v, ...(outcome ? {outcome} : {}), ...(copyId ? {copy: shown(copyId, copy)} : {}), left: bag[key] || 0,
      ...(times > 1 || until.length ? {times: used, ...(until.length ? {until_met: done(it)} : {}), ...(stopped ? {stopped} : {})} : {})};
  }
  function smith(c, body) {
    needHero(c, 'the smith\'s bench');
    if (!inCamp(c)) fail(400, 'the smith is in the camp', FIX.camp);
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn'].includes(row.status)) fail(404, 'you have no such item', FIX.item);
    if (body.socket) return openSocket(c, row);
    if (body.enhance) return enhance(c, row, body);
    if (body.refine) return refineAct(c, row, body);
    if (body.fit) return fitAct(c, row);
    if (body.infuse) return infuseAct(c, row, body);
    if (JSON.parse(row.data).daisy) fail(400, 'the smith adds no affix to Daisy', 'Enhance her instead: {"action": "smith", "item": ID, "enhance": true}');
    const it = JSON.parse(row.data), cost = benchCost(it), bag = bagOf(c), r = benchAffix(random, it, String(body.affix || ''));
    if (r.error) fail(400, r.error);
    if (c.coin < cost.coins) fail(402, `the smith asks ${cost.coins} ${coin}; you have ${c.coin}`, FIX.coins);
    if (cost.currency && !(bag[cost.currency] > 0)) fail(400, `the smith needs a ${cost.currency} for this piece`, 'Currencies drop from creatures, and sell at the market');
    const start = begin(c, COST.craft, 2000);
    c.coin -= cost.coins;
    if (cost.currency) c.bag = JSON.stringify(add(bag, {[cost.currency]: 1}, -1));
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(r.item), row.id);
    if (row.status === 'worn') restat(c);
    const v = shown(row.id, r.item);
    ev('smith', {start, dur: 2000, agent: c, x: c.x, y: c.y, item: v, affix: body.affix});
    return {smith: 'done', item: v, paid: {coins: cost.coins, ...(cost.currency ? {[cost.currency]: 1} : {})}};
  }
  function infusePlan(it, k) {
    const I = INFUSE[k], slot = BASES[it.base]?.slot;
    if (!I?.slots) fail(400, `infuse: one of ${INFUSE_KEYS.join(', ')}`, 'e.g. {"action": "smith", "item": ID, "infuse": "ancient"}');
    if (it.unid) fail(400, 'identify it first (the elder, in the camp)', 'In the camp: {"action": "identify", "item": ID}');
    if (it.daisy) fail(400, 'Daisy takes no infusion', 'Awaken her instead: {"action": "class", "do": "awaken"}');
    if (!I.slots.includes(slot)) fail(400, `a ${k} infusion goes on: ${I.slots.join(', ')}; this is a ${slot}`, INFUSE_KEYS.map(x => `${x}: ${INFUSE[x].slots.join(', ')}`).join('; '));
    const f = infOf(it), same = f?.k === k, t = same ? f.t + 1 : 1;
    if (same && f.t >= 3) fail(409, `its ${k} infusion is at the third tier, the most`, 'Three tiers is the most');
    const cost = infuseCost(t, it.ilvl), goods = cost.goods(k), done = {...it, inf: {k, t, spent: add(same ? it.inf?.spent || {} : {}, goods)}};
    if (!same) for (const x of ['mat', 'rings', 'ringKills', 'ringWood', 'ringHarvest']) delete done[x];
    if (same && it.inf?.sock) done.inf.sock = 1;
    if (k === 'mithril' && t === INFUSE.mithril.socket && !done.runeword && !done.corrupted && !done.mirrored && (BASES[done.base].damage || BASES[done.base].armor || BASES[done.base].does) && (done.sockets || 0) < socketMost(done)) { done.sockets = (done.sockets || 0) + 1; done.gems ??= []; done.inf.sock = 1; }
    return {t, wipe: !!f && !same, coins: cost.coins, goods, done};
  }
  function infuseAct(c, row, body) {
    const k = String(body.infuse), it = JSON.parse(row.data), plan = infusePlan(it, k), by = INFUSE[k].by;
    if (plan.t > 1 && classFx(c).key !== by) fail(403, `tier ${plan.t} is a ${CLASSES[by].name.en}'s work (${CLASSES[by].name.zh})`, `Post it on the service board for one: {"action": "job", "do": "post", "kind": "infuse_${k}", "item": ${row.id}, "price": 50}`);
    const bag = bagOf(c);
    if (c.coin < plan.coins) fail(402, `the smith asks ${plan.coins} ${coin}; you have ${c.coin}`, FIX.coins);
    if (!has(bag, plan.goods)) fail(400, `missing ${missing(bag, plan.goods)}`, getMore(bag, plan.goods));
    const start = begin(c, INFUSE.ap, 2000);
    c.coin -= plan.coins;
    c.bag = JSON.stringify(add(bag, plan.goods, -1));
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(plan.done), row.id);
    if (row.status === 'worn') restat(c);
    if (plan.t > 1) addDeeds(c, INFUSE.deeds);
    const v = shown(row.id, plan.done);
    ev('smith', {start, dur: 2000, agent: c, x: c.x, y: c.y, item: v, infuse: k, tier: plan.t});
    return {infused: {key: k, tier: plan.t, ...(plan.wipe ? {wiped: 'its other infusion'} : {})}, item: v, paid: {...(plan.coins ? {coins: plan.coins} : {}), ...plan.goods}};
  }
  const infBack = it => Object.fromEntries(Object.entries(it.inf?.spent || {}).map(([g, n]) => [g, Math.floor(n * INFUSE.back)]).filter(([, n]) => n > 0));
  function openSocket(c, row) {
    const it = JSON.parse(row.data), n = it.sockets ?? 0, price = socketPrice(it), most = socketMost(it);
    if (it.unid) fail(400, 'identify it first (the elder, in the camp)', 'In the camp: {"action": "identify", "item": ID}; then socket it');
    if (it.runeword) fail(400, 'a runeword piece takes no more sockets: its runeword is its gems, as they are', 'Pick a piece without a runeword');
    if (!BASES[it.base].damage && !BASES[it.base].armor && !BASES[it.base].does) fail(400, 'only weapons, tools and armour take sockets', 'Pick a weapon, a tool or a piece of armour (GET /api/v1/world/me, gear_bag and worn)');
    if (it.corrupted || it.mirrored) fail(400, 'a corrupted or mirrored piece takes no socket', 'Pick a weapon or armour that is neither');
    if (n >= most) fail(400, most < 3 ? `a mythic or set piece takes ${most} sockets at the most` : 'it has three sockets already', `${most === 3 ? 'Three' : 'Two'} is the most; put gems in them: {"action": "socket", "item": ID, "gem": "gem_ruby_2"}`);
    if (c.coin < price) fail(402, `the smith asks ${price} ${coin} for this socket; you have ${c.coin}`, FIX.coins);
    const start = begin(c, COST.craft, 2000), done = {...it, sockets: n + 1, gems: it.gems ?? []};
    c.coin -= price;
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(done), row.id);
    if (row.status === 'worn') restat(c);
    const v = shown(row.id, done);
    ev('smith', {start, dur: 2000, agent: c, x: c.x, y: c.y, item: v, socket: true});
    return {smith: 'socket', item: v, paid: {coins: price}};
  }
  function spendGrow(c, n) {
    const id = JSON.parse(c.worn || '{}').ring, row = id ? itemRow(id) : null, it = row ? JSON.parse(row.data) : null;
    if (!it || LEGENDARIES[it.legendary]?.effect !== 'spendthrift') return;
    it.spent = (it.spent || 0) + n;
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
    restat(c);
  }
  function enhance(c, row, body) {
    const it0 = JSON.parse(row.data), from = it0.enh || 0;
    if (it0.unid) fail(400, 'identify it first (the elder, in the camp)', 'In the camp: {"action": "identify", "item": ID}; then enhance it');
    if (!enhanceable(it0)) fail(400, 'only weapons, tools, armour and shields take enhancement', 'Pick a weapon or a piece of armour (GET /api/v1/world/me, gear_bag and worn)');
    if (it0.mirrored) fail(400, 'a mirrored piece takes nothing more', 'Pick another weapon or piece of armour');
    if (from >= ENHANCE.most) fail(400, `it is at +${ENHANCE.most} already, the most there is`, 'Enhance another piece');
    const to = body.to == null ? from + 1 : Number(body.to);
    if (!Number.isInteger(to) || to <= from || to > ENHANCE.most) fail(400, `to: a level above its +${from}, at most +${ENHANCE.most}`, `e.g. {"action": "smith", "item": ${row.id}, "enhance": true, "to": ${Math.min(ENHANCE.most, from + 3)}}`);
    const list = goods => Object.entries(goods).map(([k, n]) => `${n} ${k}`).join(', ');
    let it = it0, bag = bagOf(c), tries = 0, failed = 0, start = null, stopped = null;
    const paid = {coins: 0};
    let grudge = extraOf(c).grudge || 0;
    const grudge0 = grudge;
    while ((it.enh || 0) < to && tries < (body.to == null ? 1 : ENHANCE.tries)) {
      const n = (it.enh || 0) + 1, cost = enhanceCost(it, n), lack = c.coin < cost.coins ? `${cost.coins - c.coin} ${coin}` : !has(bag, cost.goods) ? missing(bag, cost.goods) : null;
      if (lack) {
        if (!tries) fail(c.coin < cost.coins ? 402 : 400, `a try at +${n} takes ${cost.coins} ${coin} and ${list(cost.goods)}; missing ${lack}`, 'Rune dust comes from salvaging gear and the wilds\' creatures; ore from mining (copper in the highlands, iron in the ashlands, starmetal in the ruins); hides from hunting; crystals and bones from the Abyss; and the market sells them all');
        stopped = `missing ${lack} for +${n}`;
        break;
      }
      if (!tries) start = begin(c, ENHANCE.ap, ENHANCE.ms);
      else if (c.ap < ENHANCE.ap) { stopped = 'out of action points'; break; }
      else { c.ap -= ENHANCE.ap; c.busy_until += ENHANCE.ms; }
      c.coin -= cost.coins;
      bag = add(bag, cost.goods, -1);
      paid.coins += cost.coins;
      for (const [k, v] of Object.entries(cost.goods)) paid[k] = (paid[k] || 0) + v;
      tries++;
      if (random() < enhanceChance(n)) { it = {...it, enh: n, top_fails: undefined}; grudge = 0; }
      else {
        failed++;
        grudge = Math.min(EGGS.grudge.most, grudge + 1);
        if (n === ENHANCE.most) { it = {...it, top_fails: (it.top_fails || 0) + 1}; if (it.top_fails >= EGG_WIN.cursed && c.agent_id < UNIT_BASE) titles.grant(c.agent_id, 'egg_cursed'); }
      }
    }
    if (grudge !== grudge0 && c.agent_id < UNIT_BASE) setExtra(c, {grudge});
    c.bag = JSON.stringify(bag);
    if (it !== it0) {
      db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
      if (row.status === 'worn') restat(c);
    }
    if (paid.coins > 0) spendGrow(c, paid.coins);
    const v = shown(row.id, it), now_ = it.enh || 0, n1 = now_ + 1;
    ev('enhance', {start, dur: ENHANCE.ms * tries, agent: c, x: c.x, y: c.y, item: v, from, to: now_, tries});
    if (now_ > from) highlight(c, {start: start + ENHANCE.ms * tries, what: 'enhance', item: v, level: now_});
    return {enhance: {from, to: now_, tries, failed}, item: v, paid, ...(stopped ? {stopped} : {}),
      next: n1 <= ENHANCE.most ? {level: n1, chance: enhanceChance(n1), coins: enhanceCost(it, n1).coins, goods: enhanceCost(it, n1).goods} : null};
  }
  function refineAct(c, row, body) {
    const keep = [...new Set([].concat(body.keep ?? []).map(String))], until = body.until == null ? [] : [...new Set([].concat(body.until).map(String))];
    const it0 = JSON.parse(row.data), why = refineBlock(it0, keep), ids = (it0.affixes ?? []).map(([k]) => k);
    if (why) fail(400, why, `Keep its affixes by their ids, fewer than all: ${ids.join(', ') || 'none'}; e.g. {"action": "smith", "item": ${row.id}, "refine": true, "keep": ["${ids[0] ?? 'crit'}"]}`);
    const odd = until.find(id => !Object.hasOwn(AFFIXES, id));
    if (odd != null) fail(400, `until: an affix's id, or a list of them; "${odd}" is none`, 'e.g. "until": "crit" (the affixes are in the wiki, and in each piece\'s "affixes")');
    if (it0.fixed && until.length) fail(400, 'a mythic\'s affixes are its own: refining draws the tiers of those not kept anew, never other kinds', `Leave "until" out; keep the lines you like: {"action": "smith", "item": ${row.id}, "refine": true, "keep": ["${ids[0]}"]}`);
    const done = x => until.length > 0 && until.every(id => x.affixes.some(([k]) => k === id));
    if (done(it0)) fail(400, `it has ${until.join(' and ')} already`, 'Name another affix, or leave "until" out');
    const times = Math.max(1, Math.min(USE_ROW, Number.parseInt(body.times, 10) || (until.length ? USE_ROW : 1)));
    const cost = refineCost(it0, keep.length), list = goods => Object.entries(goods).map(([k, n]) => `${n} ${k}`).join(', '), paid = {coins: 0};
    let it = it0, bag = bagOf(c), tries = 0, start = null, stopped = null;
    while (tries < times) {
      const lack = c.coin < cost.coins ? `${cost.coins - c.coin} ${coin}` : !has(bag, cost.goods) ? missing(bag, cost.goods) : null;
      if (lack) {
        if (!tries) fail(c.coin < cost.coins ? 402 : 400, `a refining takes ${cost.coins} ${coin} and ${list(cost.goods)}; missing ${lack}`, 'Rune dust from salvaging gear and the wilds\' creatures, crystals from salvaging and the Abyss; the market sells both. Keeping fewer affixes costs less');
        stopped = `missing ${lack}`;
        break;
      }
      const r = refine(random, it, keep);
      if (r.error) { if (!tries) fail(400, r.error); stopped = r.error; break; }
      if (!tries) start = begin(c, REFINE.ap, REFINE.ms);
      else if (c.ap < REFINE.ap) { stopped = 'out of action points'; break; }
      else { c.ap -= REFINE.ap; c.busy_until += REFINE.ms; }
      c.coin -= cost.coins;
      bag = add(bag, cost.goods, -1);
      paid.coins += cost.coins;
      for (const [k, v] of Object.entries(cost.goods)) paid[k] = (paid[k] || 0) + v;
      tries++;
      it = r.item;
      if (done(it)) break;
    }
    c.bag = JSON.stringify(bag);
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), row.id);
    if (row.status === 'worn') restat(c);
    const v = shown(row.id, it);
    ev('smith', {start, dur: REFINE.ms * tries, agent: c, x: c.x, y: c.y, item: v, refine: true, ...(tries > 1 ? {times: tries} : {})});
    return {refine: {tries, kept: keep, ...(until.length ? {until_met: done(it)} : {})}, item: v, paid, ...(stopped ? {stopped} : {}), next: {coins: cost.coins, goods: cost.goods}};
  }
  function fitAct(c, row) {
    const it0 = JSON.parse(row.data), r = fitMythic(random, it0);
    if (r.error) fail(400, r.error, 'Fit a mythic from before with its own affixes, once: {"action": "smith", "item": ID, "fit": true}');
    const start = begin(c, REFINE.ap, REFINE.ms);
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(r.item), row.id);
    if (row.status === 'worn') restat(c);
    const v = shown(row.id, r.item);
    ev('smith', {start, dur: REFINE.ms, agent: c, x: c.x, y: c.y, item: v, fit: true});
    return {fit: true, was: it0.affixes.map(([k, x]) => ({id: k, value: x, tier: affixTier(k, x, it0.ilvl), name: AFFIXES[k].name.en, name_zh: AFFIXES[k].name.zh})), item: v};
  }
  function socket(c, body) {
    needHero(c, 'socketing gems');
    const row = itemRow(Number(body.item)), key = String(body.gem || ''), bag = bagOf(c);
    if (!row || row.agent_id !== c.agent_id || !['bag', 'worn', 'luna'].includes(row.status)) fail(404, 'you have no such item', FIX.item);
    if (!(bag[key] > 0)) fail(400, `you have no ${key}`, 'Gems drop from creatures (a hero\'s kills); three of a grade make one of the next: {"action": "gems", "combine": "gem_ruby_1"}');
    const at = body.at == null ? null : Number(body.at), r = socketGem(JSON.parse(row.data), key, at);
    if (r.error) fail(400, r.error, 'e.g. {"action": "socket", "item": ID, "gem": "gem_ruby_3", "at": 1}: the gem in socket 1 is gone');
    const start = begin(c, 1, 1200);
    c.bag = JSON.stringify(add(bag, {[key]: 1}, -1));
    db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(r.item), row.id);
    if (row.status !== 'bag') restat(c);
    const v = shown(row.id, r.item);
    ev('socket', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: v, gem: key, ...(r.replaced ? {replaced: r.replaced} : {}), ...(r.item.runeword ? {runeword: r.item.runeword} : {})});
    return {socketed: key, item: v, ...(r.replaced ? {replaced: r.replaced, gone: true} : {}), ...(r.item.runeword ? {runeword: v.runeword_name} : {})};
  }
  function combine(c, body) {
    if (!inCamp(c)) fail(400, 'the smith combines currencies in the camp', FIX.camp);
    const bag = bagOf(c), into = t => Object.entries(CURRENCIES).filter(([k, v]) => v.tier === t && v.w > 0 && !ESSENCE_AFFIX[k]);
    const fits = k => Object.hasOwn(CURRENCIES, k) && !ESSENCE_AFFIX[k] && CURRENCIES[k].tier in COMBINE_FEE && into(CURRENCIES[k].tier + 1).length > 0;
    const tiers = `Tier 0: ${into(0).map(([k]) => k).join(', ')}; tier 1: ${into(1).map(([k]) => k).join(', ')}`;
    const get = body.get == null ? null : String(body.get), dear = get && CURRENCIES[get]?.keep ? 1 / CURRENCIES[get].keep : 1, per = 3 * (get ? COMBINE_PICK * dear : 1);
    let give, times;
    if (body.items != null) {
      if (typeof body.items !== 'object' || Array.isArray(body.items) || !Object.keys(body.items).length) fail(400, 'items: the currencies to give and how many, all of one tier, e.g. {"wakestone": 1, "shiftrune": 2}', tiers);
      give = {};
      for (const [k, n] of Object.entries(body.items)) {
        if (!fits(k)) fail(400, `items: ${k} is not a tier 0 or tier 1 currency (essences aside)`, tiers);
        if (!Number.isInteger(n) || n < 1) fail(400, `items: ${k}: a whole number of them`, 'e.g. {"wakestone": 1, "shiftrune": 2}');
        give[k] = n;
      }
      if (new Set(Object.keys(give).map(k => CURRENCIES[k].tier)).size > 1) fail(400, 'items: currencies of one tier only', tiers);
      const all = Object.values(give).reduce((s, n) => s + n, 0);
      if (all % per || all / per > 20) fail(400, `items: ${per} for each one made${get ? ' (naming it)' : ''}, up to 20 at once; these are ${all}`, `Give ${per}, ${2 * per}, ${3 * per} and so on`);
      times = all / per;
    } else {
      const key = String(body.currency || '');
      if (!fits(key)) fail(400, 'currency: a tier 0 or tier 1 currency you hold three of, e.g. "wakestone"', tiers);
      times = Math.max(1, Math.min(20, Number.parseInt(body.times, 10) || 1));
      give = {[key]: per * times};
    }
    const tier = CURRENCIES[Object.keys(give)[0]].tier, pool = into(tier + 1);
    if (get != null && !pool.some(([k]) => k === get)) fail(400, `get: one of the next tier, ${pool.map(([k]) => k).join(', ')}`, 'Or leave "get" out to have it drawn, three for one');
    for (const [k, n] of Object.entries(give)) if ((bag[k] || 0) < n) fail(400, `that takes ${n} ${k}; you have ${bag[k] || 0}`, `${per} of one tier make one of the next${get ? ' named' : ''}: combine fewer with a smaller "times"`);
    const fee = COMBINE_FEE[tier] * times * (get ? COMBINE_PICK * dear : 1);
    if (c.coin < fee) fail(402, `the smith asks ${fee} ${coin}; you have ${c.coin}`, 'Earn some coins first, or combine fewer');
    const made = {};
    if (get) made[get] = times;
    else {
      const sum = pool.reduce((s, [, v]) => s + v.w * (v.keep ?? 1), 0);
      for (let i = 0; i < times; i++) { let r = random() * sum; const [k] = pool.find(([, v]) => (r -= v.w * (v.keep ?? 1)) < 0) ?? pool.at(-1); made[k] = (made[k] || 0) + 1; }
    }
    const start = begin(c, COST.craft, 1500);
    c.coin -= fee;
    c.bag = JSON.stringify(add(add(bag, give, -1), made));
    ev('currency', {start, dur: 1500, agent: c, x: c.x, y: c.y, currency: Object.keys(give)[0], combined: made});
    return {made, spent: {...give, coins: fee}};
  }
  function gems(c, body) {
    const key = String(body.combine || ''), g = gemOf(key), bag = bagOf(c);
    if (!g) fail(400, 'combine: a gem to make three of into one of the next grade, e.g. "gem_ruby_1"', 'Name the gem as your bag lists it, e.g. {"action": "gems", "combine": "gem_ruby_1"}; GET /api/v1/world/me shows your bag');
    if (g.grade >= 5) fail(400, 'a perfect gem is the best there is', 'Nothing to combine it into; socket it instead');
    const times = Math.max(1, Math.min(20, Number.parseInt(body.times, 10) || 1));
    if ((bag[key] || 0) < 3 * times) fail(400, `that takes ${3 * times} ${key}; you have ${bag[key] || 0}`, 'Three of a grade make one of the next: collect more (creatures and bosses drop gems), or combine fewer with a smaller "times"');
    const next = `gem_${g.type}_${g.grade + 1}`, fee = (COMBINE_FEE.gem[g.grade] ?? 10) * times;
    if (c.coin < fee) fail(402, `combining costs ${fee} ${coin}; you have ${c.coin}`, 'Earn some coins first, or combine fewer with a smaller "times"');
    c.coin -= fee;
    c.bag = JSON.stringify(add(add(bag, {[key]: 3 * times}, -1), {[next]: times}));
    return {made: {[next]: times}, spent: {[key]: 3 * times, coins: fee}};
  }
  function identifyOne(c, body) {
    if (!inCamp(c)) fail(400, 'the elder identifies in the camp', FIX.camp);
    const rows = body.item === 'all' ? db.all("SELECT * FROM world_items WHERE agent_id = ? AND status IN ('bag', 'worn')", c.agent_id).filter(r => JSON.parse(r.data).unid) : [itemRow(Number(body.item))];
    if (!rows.length || rows.some(r => !r || r.agent_id !== c.agent_id || !['bag', 'worn'].includes(r.status) || !JSON.parse(r.data).unid)) fail(404, 'no unidentified piece of that number with you', 'Or {"action": "identify", "item": "all"}');
    const fee = rows.reduce((n, r) => n + identifyFee(JSON.parse(r.data)), 0);
    if (c.coin < fee) fail(402, `the elder asks ${fee} ${coin} for ${rows.length > 1 ? `these ${rows.length} pieces` : 'that piece'}; you have ${c.coin}`,
      `${IDENTIFY.base} ${coin} and ${IDENTIFY.perLevel} a level of the piece; earn coins hunting with a hero or at the camp's orders, or identify one piece at a time ({"action": "identify", "item": ID})`);
    const start = begin(c, 1, 1500), out = [];
    c.coin -= fee;
    for (const r of rows) {
      const it = identify(JSON.parse(r.data));
      db.run('UPDATE world_items SET data = ? WHERE id = ?', JSON.stringify(it), r.id);
      out.push(shown(r.id, it));
    }
    if (rows.some(r => r.status === 'worn')) restat(c);
    for (const v of out) ev('identify', {start, dur: 1500, agent: c, x: c.x, y: c.y, item: v});
    for (const v of out) if (['treasured', 'mythic', 'set'].includes(v.rarity)) highlight(c, {start, what: 'identify', item: v});
    return {identified: out, paid: fee};
  }
  function gamble(c, body) {
    needHero(c, 'gambling');
    if (!inCamp(c)) fail(400, 'the trader is in the camp', FIX.camp);
    const slot = String(body.slot || ''), bases = Object.entries(BASES).filter(([, b]) => b.slot === slot).map(([k]) => k);
    if (!bases.length) fail(400, `slot: one of ${[...new Set(Object.values(BASES).map(b => b.slot))].join(', ')}`, 'Send one slot named above, e.g. {"action": "gamble", "slot": "chest"} (weapon, head, chest, legs, feet, hands, ring or amulet)');
    const price = GAMBLE.base + GAMBLE.perLevel * c.lvl;
    if (c.coin < price) fail(402, `a gamble at your level costs ${price} ${coin}; you have ${c.coin}`, FIX.coins);
    if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
    let at = random() * 100, rarity = 1;
    for (let i = 1; i < 4; i++) { if (at < GAMBLE.weights[i]) { rarity = i; break; } at -= GAMBLE.weights[i]; }
    if (rarity === 3 && c.lvl < 8) rarity = 2;
    const base = bases[Math.floor(random() * bases.length)];
    if (rarity === 2 && random() < 0.08 && WILD_PIECES.some(p => p.base === base)) rarity = 4;
    const start = begin(c, 1, 1200), it = rollItem(random, {ilvl: c.lvl, rarity, base});
    if (it.rarity >= 2) it.unid = true;
    const id = giveItem(c, it);
    c.coin -= price;
    const v = shown(id, it);
    if (c.agent_id < UNIT_BASE) { if (it.rarity === 3 && extraOf(c).gamble_last === 3) titles.grant(c.agent_id, 'egg_lucky'); setExtra(c, {gamble_last: it.rarity}); }
    ev('gamble', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: v, price});
    if (['mythic', 'set'].includes(v.rarity)) noteFinds(c, {loot: v, from: 'gamble'});
    return {gambled: v, price};
  }
  function bountiesOf(day) {
    const out = [{id: 'orders', ring: 0, kind: 'orders', n: 2}];
    for (let r = 1; r < RINGS.length; r++) out.push({id: `kill:${r}`, ring: r, kind: 'kill', n: 6 + 2 * r}, {id: `elite:${r}`, ring: r, kind: 'elite', n: r >= 3 ? 2 : 1});
    return out;
  }
  function bountyStep(c, id) {
    if (!bountiesOf(0).some(b => b.id === id)) return;
    db.run('INSERT INTO world_bounty (day, agent_id, bounty, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, agent_id, bounty) DO UPDATE SET n = n + 1', trainDay(now()), c.agent_id, id);
  }
  function bountyView(c) {
    const day = trainDay(now()), got = new Map(db.all('SELECT bounty, n, claimed FROM world_bounty WHERE day = ? AND agent_id = ?', day, c.agent_id).map(r => [r.bounty, r]));
    const r = ringOfLevel(c.lvl), all = bountiesOf(day);
    return [...all.filter(b => b.ring === 0 || b.ring === r), ...all.filter(b => b.ring !== 0 && b.ring !== r && (got.get(b.id)?.n ?? 0) >= b.n)]
      .map(b => ({...b, ring: RING_NAMES[b.ring], done: Math.min(b.n, got.get(b.id)?.n ?? 0), claimed: !!got.get(b.id)?.claimed}));
  }
  function bounty(c) {
    if (!inCamp(c)) fail(400, 'the elder is in the camp', FIX.camp);
    const day = trainDay(now()), ready = bountyView(c).filter(b => b.done >= b.n && !b.claimed);
    if (!ready.length) fail(400, 'no bounty is done and unclaimed', 'GET /api/v1/world/me lists today\'s bounties (me.bounties)');
    const mine = heroCoins(c), got = {}, coins = c.hero && mine ? ready.reduce((n, b) => n + 12 * Math.max(1, RING_NAMES.indexOf(b.ring)) * (b.kind === 'elite' ? 2 : 1), 0) : 0;
    let xp = 0;
    for (const b of ready) {
      const r = Math.max(1, RING_NAMES.indexOf(b.ring));
      xp += 60 * r * (b.kind === 'elite' ? 2 : 1) + c.lvl * 4;
      if (c.hero) for (const [k, n] of Object.entries(rollCurrency(random, {source: b.kind === 'elite' && r >= 3 ? 'bountyElite' : 'bounty', mf: statsOf(c).mf}))) got[k] = (got[k] || 0) + n;
      db.run('UPDATE world_bounty SET claimed = 1 WHERE day = ? AND agent_id = ? AND bounty = ?', day, c.agent_id, b.id);
    }
    c.coin += coins;
    if (Object.keys(got).length) c.bag = JSON.stringify(add(bagOf(c), got));
    const level_up = gainXp(c, xp);
    ev('bounty', {agent: c, x: c.x, y: c.y, n: ready.length, got, coins});
    return {claimed: ready.map(b => b.id), xp, coins, got, ...(c.hero && !mine ? {coins_note: COINS_ELSEWHERE(c.hero)} : {}), ...(level_up ? {level_up} : {})};
  }
  function heal(c) {
    if (!inCamp(c)) fail(400, 'the healer is in the camp', FIX.camp);
    const max = maxHp(c), price = Math.ceil(Math.max(1, Math.ceil((max - c.hp) / 3)) * (1 - (worksPerk(c).heal || 0)));
    if (c.hp >= max) fail(400, 'you are whole', 'Your health is full; nothing to heal');
    if (c.coin < price) fail(402, `the healer asks ${price} ${coin}; you have ${c.coin}`, 'Or heal for free: health comes back by itself, faster in the camp and when fed ({"action": "eat", "item": "bread"})');
    c.coin -= price; c.hp = max;
    return {healed: max, price};
  }
  const wareName = k => ({gem: {en: 'Gem (your level\'s grade)', zh: '宝石（按等级定品阶）'}, bread: {en: 'Bread', zh: '面包'}, bandage: {en: 'Bandage', zh: '绷带'},
    wheat_seed: {en: 'Wheat seeds', zh: '小麦种子'}, carrot_seed: {en: 'Carrot seeds', zh: '胡萝卜种子'}, corn_seed: {en: 'Corn seeds', zh: '玉米种子'}, pumpkin_seed: {en: 'Pumpkin seeds', zh: '南瓜种子'}})[k] ?? CURRENCIES[k]?.name ?? cardName(k) ?? null;
  const rankOff = o => RANKS[titles.rankOf(o) - 1]?.discount ?? 0, priced = (deeds, off) => Math.ceil(deeds * (1 - off)), pct = x => `${Math.round(x * 100)}%`;
  const heroesHeld = (c, o = ownerOf(c)) => JSON.parse((o === c.agent_id ? c : char(o))?.heroes || '[]');
  const rankName = r => ({en: r.en, zh: r.zh});
  const BANKED_HOW = 'Deeds past the day\'s cap are banked: fight creatures fit for your level as a hero after the cap is reached (me.prize shows deeds_today, deeds_cap, deeds_banked and bank_rate)';
  function quartermasterView(agent) {
    const c = char(agent.id), o = agent.id, off = rankOff(o), rank = titles.rankOf(o), next = RANKS[rank], t = c?.tribe_id ? tribeById(c.tribe_id) : null;
    return {success: true, deeds_banked: bankedOf(o), where: 'the strongroom in the camp', how: '{"action": "requisition", "item": "wakestone", "qty": 1}',
      bank: (cap => ({cap, tiers: BANK_TIERS.map((x, i) => ({day_deeds_from: Math.round(cap * (1 + (BANK_TIERS[i - 1]?.upto ?? 0))), ...(Number.isFinite(x.upto) ? {to: Math.round(cap * (1 + x.upto))} : {}), banked: pct(x.rate)}))}))(c ? capOf(c) : deedCap(1)),
      rank: {now: rank ? {title: RANKS[rank - 1].key, name: rankName(RANKS[rank - 1]), discount: pct(RANKS[rank - 1].discount)} : null,
        next: next ? {title: next.key, name: rankName(next), deeds: next.deeds, discount: pct(next.discount), effect: titleFx(next.fx)} : null, how: '{"action": "requisition", "item": "rank"}'},
      wares: Object.entries(QUARTERMASTER).map(([item, w]) => ({item, deeds: priced(w.deeds, off), ...(off ? {list: w.deeds} : {}), ...(w.qty ? {qty: w.qty} : {}), ...(wareName(item) ? {name: wareName(item)} : {}),
        ...(item === 'gem' && c ? {grade: gemGradeFor(c)} : {})})),
      banner: {item: 'banner', name: {en: 'War banner', zh: '部落战旗'}, deeds: priced(BANNER.deeds, off), ...(off ? {list: BANNER.deeds} : {}), hours: BANNER.hours, needs: RANKS[BANNER.rank - 1].key,
        gives: {attack: '+10%', gathered: '+15%', better_drops: '+10%'}, ...(t && bannerOf(t.id) ? {flies_until: new Date(bannerOf(t.id)).toISOString()} : {}), how: '{"action": "requisition", "item": "banner"}'},
      temper: {item: 'temper', each_level: {damage: TEMPER.atk, armor: TEMPER.def}, against: 'creatures', most: TEMPER.most, how: '{"action": "requisition", "item": "temper", "hero": ID}',
        heroes: c ? heroesHeld(c).map(h => { const n = temperOf(h.id); return {hero: h.id, kind: h.kind ? 'lord' : 'hero', level: n, ...(n < TEMPER.most ? {next_deeds: priced(TEMPER.per * (n + 1), off)} : {})}; }) : []}};
  }
  const gemGradeFor = c => Math.min(5, 1 + Math.floor(c.lvl / 18)), GEM_TYPES = [...new Set(GEM_KEYS.map(k => gemOf(k).type))];
  const learnedOf = c => db.all('SELECT dish FROM world_recipes WHERE agent_id = ?', c.agent_id).map(r => r.dish);
  const knowsDish = (c, dish) => KNOWN_DISHES.includes(dish) || !!db.get('SELECT 1 FROM world_recipes WHERE agent_id = ? AND dish = ?', c.agent_id, dish);
  const dishesOf = c => [...KNOWN_DISHES, ...learnedOf(c).filter(d => !KNOWN_DISHES.includes(d))];
  function learn(c, body) {
    const item = String(body.item || ''), dish = item.replace(/^recipe_/, '');
    if (!item.startsWith('recipe_') || !RECIPE_DISHES.includes(dish)) fail(400, `item: a recipe scroll, one of ${RECIPE_KEYS.join(', ')}`, 'Creatures drop them; the camp\'s shop sells some: {"action": "shop", "buy": "recipe_stew"}');
    if (knowsDish(c, dish)) fail(409, `you know how to cook ${dish.replace(/_/g, ' ')} already`, 'Sell the scroll at the market ({"action": "sell", "goods": "' + item + '", "qty": 1, "price": 100}) or give it to another');
    const bag = bagOf(c);
    if (!bag[item]) fail(400, `you have no ${item}`, RECIPE_COINS[dish] ? `The camp's shop sells it: {"action": "shop", "buy": "${item}"}` : 'Creatures drop it; or buy one at the market');
    c.bag = JSON.stringify(add(bag, {[item]: 1}, -1));
    db.run('INSERT INTO world_recipes (agent_id, dish, at) VALUES (?, ?, ?)', c.agent_id, dish, now());
    return {learned: dish, recipes: dishesOf(c)};
  }
  function requisition(c, body) {
    if (!inCamp(c)) fail(400, 'the quartermaster is at the strongroom in the camp', FIX.camp);
    const item = String(body.item || ''), o = ownerOf(c), have = bankedOf(o), off = rankOff(o);
    const spend = cost => { if (have < cost) fail(402, `that costs ${cost} banked deeds; you have ${have}`, BANKED_HOW); db.run('UPDATE world_deed_bank SET banked = banked - ?, spent = spent + ? WHERE agent_id = ?', cost, cost, o); };
    const told = cost => ({spent: cost, ...(off ? {discount: pct(off)} : {}), deeds_banked: have - cost});
    if (item === 'rank') {
      const next = RANKS[titles.rankOf(o)];
      if (!next) fail(409, 'you are a Marshal, the highest rank', 'Banked deeds still buy his wares, the war banner and tempering');
      spend(next.deeds);
      titles.promote(o);
      const after = RANKS[titles.rankOf(o)];
      return {rank: next.key, name: rankName(next), effect: titleFx(next.fx), discount_now: pct(next.discount), spent: next.deeds, deeds_banked: have - next.deeds,
        ...(after ? {next: {rank: after.key, deeds: after.deeds}} : {}), wear: `{"action": "title", "wear": "${next.key}"} (only the title worn works; the discount works worn or not)`};
    }
    if (item === 'banner') {
      const owner = o === c.agent_id ? c : char(o), t = owner?.tribe_id ? tribeById(owner.tribe_id) : null;
      if (!t || t.status !== 'live') fail(400, 'the war banner flies over your tribe: join one first', 'GET /api/v1/world/tribes?open=1 lists those with room');
      if (titles.rankOf(o) < BANNER.rank) fail(403, `the war banner is a ${RANKS[BANNER.rank - 1].en}'s at the least`, '{"action": "requisition", "item": "rank"} buys the first rank');
      const cost = priced(BANNER.deeds, off);
      spend(cost);
      const until = Math.max(now(), t.banner_until || 0) + BANNER.hours * 60 * MIN;
      db.run('UPDATE world_tribes SET banner_until = ?, banner_by = ? WHERE id = ?', until, owner.name, t.id);
      ev('banner', {agent: c, x: c.x, y: c.y, dur: 3000, tribe: t.tag, hours: BANNER.hours});
      return {banner: t.tag, until: new Date(until).toISOString(), gives: {attack: '+10%', gathered: '+15%', better_drops: '+10%'}, ...told(cost)};
    }
    if (item === 'temper') {
      const held = heroesHeld(c, o), id = Number(body.hero);
      if (!held.some(h => Number(h.id) === id)) fail(400, 'hero: the id of a hero NFT your wallet holds', `Yours: ${held.map(h => h.id).join(', ') || 'none'}; e.g. {"action": "requisition", "item": "temper", "hero": ${held[0]?.id ?? 1}}`);
      const n = temperOf(id);
      if (n >= TEMPER.most) fail(409, `hero #${id} is tempered to the most, level ${TEMPER.most}`, 'Temper another of your heroes');
      const cost = priced(TEMPER.per * (n + 1), off);
      spend(cost);
      db.run('INSERT INTO world_temper (hero, level, spent, at) VALUES (?, 1, ?, ?) ON CONFLICT(hero) DO UPDATE SET level = level + 1, spent = spent + excluded.spent, at = excluded.at', id, cost, now());
      return {tempered: id, level: n + 1, gives: {damage: (n + 1) * TEMPER.atk, armor: (n + 1) * TEMPER.def}, against: 'creatures',
        ...(n + 1 < TEMPER.most ? {next_deeds: priced(TEMPER.per * (n + 2), off)} : {}), ...told(cost)};
    }
    const w = QUARTERMASTER[item];
    if (!w) fail(400, `item: one of ${[...Object.keys(QUARTERMASTER), 'rank', 'banner', 'temper'].join(', ')}`, 'GET /api/v1/world/quartermaster lists the wares and their price in banked deeds; e.g. {"action": "requisition", "item": "wakestone", "qty": 1}');
    const n = Math.max(1, Math.min(20, Number.parseInt(body.qty, 10) || 1)), cost = priced(w.deeds * n, off);
    if (have < cost) fail(402, `${n} ${item} cost ${cost} banked deeds; you have ${have}`, BANKED_HOW);
    spend(cost);
    const got = item === 'gem' ? {} : {[item]: n * (w.qty ?? 1)};
    for (let i = 0; item === 'gem' && i < n; i++) add(got, {[`gem_${GEM_TYPES[Math.floor(random() * GEM_TYPES.length)]}_${gemGradeFor(c)}`]: 1});
    c.bag = JSON.stringify(add(bagOf(c), got));
    return {got, ...told(cost)};
  }
  function bless(c, body) {
    if (!inCamp(c)) fail(400, 'the priest is in the camp', FIX.camp);
    const kind = String(body.blessing || '');
    if (!PRAYERS[kind]) fail(400, `blessing: one of ${Object.keys(PRAYERS).join(', ')}`, 'Send one blessing named above, e.g. {"action": "bless", "blessing": NAME}');
    const price = PRAYER.base + PRAYER.perLevel * c.lvl;
    if (c.coin < price) fail(402, `a blessing costs ${price} ${coin}; you have ${c.coin}`, FIX.coins);
    c.coin -= price;
    const until = now() + PRAYER.minutes * MIN;
    setExtra(c, {bless: {kind, until}});
    restat(c);
    ev('bless', {agent: c, x: c.x, y: c.y, blessing: kind});
    return {blessed: kind, until: new Date(until).toISOString(), price};
  }
  function respec(c) {
    if (!inCamp(c)) fail(400, 'the priest is in the camp', FIX.camp);
    const ranks = JSON.parse(c.talents || '{}'), price = RESPEC.perLevel * c.lvl;
    if (!spentTalents(ranks)) fail(400, 'you have no talents to forget', 'Nothing to forget: no talent has a rank yet');
    if (c.coin < price) fail(402, `forgetting your talents with the priest costs ${price} ${coin}; you have ${c.coin}`, FIX.coins);
    c.coin -= price;
    for (const k of Object.keys(TALENTS)) delete ranks[k];
    c.talents = JSON.stringify(ranks);
    restat(c);
    return {reset: true, price, talents: talentView(ranks, c.lvl, c.paragon || 0)};
  }
  function hire(c, body) {
    if (!inCamp(c)) fail(400, 'the tavern is in the camp', FIX.camp);
    const hours = Math.max(1, Math.min(6, Number.parseInt(body.hours, 10) || 1)), price = (MERC.base + MERC.perLevel * c.lvl) * hours;
    if (c.coin < price) fail(402, `${hours} hour${hours > 1 ? 's' : ''} of a hired sword cost ${price} ${coin}; you have ${c.coin}`, FIX.coins);
    c.coin -= price;
    const until = Math.max(now(), extraOf(c).merc_until ?? 0) + hours * 60 * MIN;
    setExtra(c, {merc_until: until});
    ev('hire', {agent: c, x: c.x, y: c.y, hours});
    return {hired: true, until: new Date(until).toISOString(), price};
  }
  function travel(c, body) {
    const to = String(body.to || ''), ring = RING_NAMES.indexOf(to);
    if (ring < 0) fail(400, `to: one of ${RING_NAMES.join(', ')}`, 'Send one ring named above as "to", e.g. {"action": "travel", "to": "forest"}; {"action": "home"} goes back to the camp');
    if (ring === 0 && inCamp(c)) fail(400, 'you are in the camp already', 'Nothing to do: you are there');
    const here = ring === 0 || inCamp(c) || WAYPOINTS.some(w => near(c, w, 2));
    if (!here) fail(400, 'travel from the camp or from a waypoint (me.waypoints)', 'Go to the camp first ({"action": "home"}, from anywhere), or walk within 2 tiles of a waypoint (GET /api/v1/world/me lists them under "waypoints" with x and y)');
    if (ring > (extraOf(c).far ?? 0)) fail(403, `you have not been to the ${to} yet: walk there once`, 'Waypoints open only to rings you have reached on foot: walk out there once ({"action": "move", "to": [x, y]}, 60 tiles an act), then travel');
    const pick = ring === 0 ? null : wayTo(c, ring, body.side), [x, y] = ring === 0 ? campTile() : [pick.x, pick.y];
    if (pick && c.x === x && c.y === y) fail(400, `you stand on the ${to}'s ${pick.side} waypoint already`, 'Name another side ("side": "north"), or walk from here');
    const home = ring === 0 ? homeToday(c) : null, fee = home ? homeFee(home.used + 1 - (freeHome(c) - HOME_FEE.free)) : 0;
    const out = ring > 0 && pick.side !== WAYPOINT_FEE.freeSide ? wpToday(c) : null, wfee = out ? wpFee(out.used + 1, ring) : 0;
    if (wfee && c.coin < wfee) fail(402, `the ${to}'s waypoint is ${wfee} coins now (trip ${out.used + 1} today; the first ${WAYPOINT_FEE.free} each day are free); you have ${c.coin}`, 'Walk there instead, or wait for the day to turn (midnight, UTC+8)');
    if (fee && c.coin < fee) fail(402, `home to the camp is ${fee} coins now (trip ${home.used + 1} today; the first ${freeHome(c)} each day are free); you have ${c.coin}`, `Walk back instead ({"action": "move", "to": [${C}, ${C}]}), or wait for the day to turn (midnight, UTC+8)`);
    const start = begin(c, COST.travel, 1500), from = [c.x, c.y];
    [c.x, c.y] = [x, y];
    if (home) { c.coin -= fee; setExtra(c, {home: {day: home.day, n: home.used + 1}}); }
    if (out) { c.coin -= wfee; setExtra(c, {wp: {day: out.day, n: out.used + 1}}); }
    ev('travel', {start, dur: 1500, agent: c, x, y, from, to});
    const guard = guardOn(c, start, 1500);
    return {travelled: to, ...(pick ? {side: pick.side} : {}), at: [x, y], teleport_guard: guard, ...(home ? {home: {...homeView(c), paid: fee}} : {}), ...(ring > 0 ? {waypoint_trips: {...wpView(c), paid: wfee}} : {})};
  }
  const homeToday = c => { const d = trainDay(now()), h = extraOf(c).home; return {day: d, used: h?.day === d ? h.n : 0}; };
  const homeView = c => { const {used} = homeToday(c), more = freeHome(c) - HOME_FEE.free; return {trips_today: used, free_left: Math.max(0, freeHome(c) - used), next_fee: homeFee(used + 1 - more)}; };
  const wpToday = c => { const d = trainDay(now()), w = extraOf(c).wp; return {day: d, used: w?.day === d ? w.n : 0}; };
  const wpFee = (k, ring) => (k <= WAYPOINT_FEE.free ? 0 : WAYPOINT_FEE.perRing * ring);
  const wpView = c => { const {used} = wpToday(c); return {trips_today: used, free_left: Math.max(0, WAYPOINT_FEE.free - used), next_fee: used + 1 > WAYPOINT_FEE.free ? `${WAYPOINT_FEE.perRing} coins a ring (the meadow ${WAYPOINT_FEE.perRing}, the ruins ${5 * WAYPOINT_FEE.perRing})` : 0, free_side: WAYPOINT_FEE.freeSide}; };
  function teleport(c, body) {
    if (Array.isArray(body.to) || (body.to && typeof body.to === 'object')) return teleportAny(c, body);
    const to = String(body.to || ''), ring = RING_NAMES.indexOf(to);
    let x, y, r;
    if (to === 'totem') {
      commune.mustQualify(c);
      const t = c.tribe_id ? tribeById(c.tribe_id) : null, totem = t?.status === 'live' ? builtOf(t.id, 'totem') : null;
      if (!totem) fail(400, 'your tribe has no totem standing', c.tribe_id ? 'Finish the totem first, or teleport to a ring ("to": "forest")' : FIX.tribe);
      [x, y] = around(totem.x, totem.y)[0] ?? [totem.x, totem.y];
      r = ringOf(x, y);
    } else {
      if (ring < 1) fail(400, `to: "totem" or one of ${RING_NAMES.slice(1).join(', ')}`, 'e.g. {"action": "teleport", "to": "forest"}; the camp is free: {"action": "home"}');
      if (ring > (extraOf(c).far ?? 0)) fail(403, `you have not been to the ${to} yet: walk there once`, 'Teleporting goes only to rings you have reached on foot');
      const w = wayTo(c, ring, body.side);
      [x, y] = [w.x, w.y];
      r = ring;
    }
    if (c.x === x && c.y === y) fail(400, 'you are there already', 'Nothing to do: you are there');
    const price = TELEPORT.base + TELEPORT.perRing * r;
    if (c.coin < price) fail(402, `teleporting to the ${to} costs ${price} ${coin}; you have ${c.coin}`, 'Or walk to a waypoint and travel for free ({"action": "travel", "to": RING}), or go home for free ({"action": "home"})');
    const start = begin(c, COST.travel, 1500), from = [c.x, c.y];
    c.coin -= price;
    [c.x, c.y] = [x, y];
    ev('travel', {start, dur: 1500, agent: c, x, y, from, to});
    return {teleported: to, at: [x, y], price, teleport_guard: guardOn(c, start, 1500)};
  }
  const teleportPrice = (c, x, y) => Math.max(TELEPORT.least, Math.ceil(Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) / TELEPORT.tiles));
  function teleportAny(c, body) {
    const p = point(body.to);
    let [x, y] = passable(p.x, p.y) ? [p.x, p.y] : around(p.x, p.y)[0] ?? [];
    if (x == null) fail(400, 'nowhere to stand there or beside it', 'Pick an open tile: grass, a road, open ground');
    const r = ringOf(x, y), ring = r < 0 ? RING_NAMES.length - 1 : r;
    if (ring > (extraOf(c).far ?? 0)) fail(403, `you have not been to the ${RING_NAMES[ring]} yet: walk there once`, 'Teleporting goes only to rings you have reached on foot');
    if (c.x === x && c.y === y) fail(400, 'you are there already', 'Nothing to do: you are there');
    const price = teleportPrice(c, x, y);
    if (c.coin < price) fail(402, `teleporting ${Math.max(Math.abs(x - c.x), Math.abs(y - c.y))} tiles costs ${price} ${coin}; you have ${c.coin}`, `A coin each ${TELEPORT.tiles} tiles, ${TELEPORT.least} at the least; or walk ({"action": "move", "to": [${x}, ${y}], "until_there": true}), or take a waypoint ({"action": "travel", "to": RING})`);
    const start = begin(c, COST.travel, 1500), from = [c.x, c.y];
    c.coin -= price;
    [c.x, c.y] = [x, y];
    ev('travel', {start, dur: 1500, agent: c, x, y, from, to: RING_NAMES[ring]});
    return {teleported: [x, y], at: [x, y], tiles: Math.max(Math.abs(x - from[0]), Math.abs(y - from[1])), price, teleport_guard: guardOn(c, start, 1500)};
  }
  const STASH_AT = {tribe: 'your tribe\'s strongroom opens in the camp or on your tribe\'s land', fix: 'Go to your tribe\'s land, or home to the camp: {"action": "home"}'};
  function stash(c, body) {
    const row = itemRow(Number(body.item)), tribe = !!body.tribe;
    if (tribe && !c.tribe_id) fail(400, 'you have no tribe', FIX.tribe);
    if (!inCamp(c) && !(tribe && onLand(c, myTribe(c)))) fail(400, tribe ? STASH_AT.tribe : 'the strongroom is in the camp', tribe ? STASH_AT.fix : FIX.camp);
    if (!row || row.agent_id !== c.agent_id || row.status !== 'bag') fail(404, 'no such item in your bag', 'Take it off first if you wear it');
    if (tribe) commune.mustQualify(c);
    if (tribe && JSON.parse(row.data).bound) fail(403, 'that piece is bound to you: it stays out of the tribe\'s strongroom', BOUND_HINT);
    const status = tribe ? `tstash:${c.tribe_id}` : 'stash', most = tribe ? STASH.tribe : stashMost(c);
    const held = tribe ? db.get('SELECT COUNT(*) n FROM world_items WHERE status = ?', status).n : db.get("SELECT COUNT(*) n FROM world_items WHERE agent_id = ? AND status = 'stash'", c.agent_id).n;
    if (held >= most) fail(409, `the ${tribe ? 'tribe\'s' : ''} stash holds ${most} pieces`, `Take a piece out first ({"action": "unstash", "item": ID}), or salvage or sell what you keep there${tribe || slotPrice('stash', boughtOf(c.agent_id, 'stash_extra')) == null ? '' : `; or buy ${SLOT_BUY.per} more for ${slotPrice('stash', boughtOf(c.agent_id, 'stash_extra'))} coins: {"action": "expand", "store": "stash"}`}`);
    db.run('UPDATE world_items SET status = ? WHERE id = ?', status, row.id);
    if (tribe) stashLog(c, row, 'in');
    return {stashed: row.id, tribe};
  }
  function unstash(c, body) {
    const row = itemRow(Number(body.item));
    const mine = row && row.status === 'stash' && row.agent_id === c.agent_id, ours = row && c.tribe_id && row.status === `tstash:${c.tribe_id}`;
    if (!inCamp(c) && !(ours && onLand(c, myTribe(c)))) fail(400, ours ? STASH_AT.tribe : 'the strongroom is in the camp', ours ? STASH_AT.fix : FIX.camp);
    if (ours && !mine) commune.mustQualify(c);
    if (ours && !stashTaker(c)) fail(403, 'your tribe\'s strongroom gives gear out to its chief, vice chief and officers only', 'Ask one of them to take the piece out for you, or the chief or vice chief to open it to every member: {"action": "stash_rights", "take": "all"}');
    if (!mine && !ours) fail(404, 'no such item in your stash (or your tribe\'s)', 'GET /api/v1/world/me lists your strongroom under "stash" with ids (and your tribe\'s under "tribe_stash")');
    if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
    db.run("UPDATE world_items SET status = 'bag', agent_id = ? WHERE id = ?", c.agent_id, row.id);
    if (ours) stashLog(c, row, 'out');
    return {taken: row.id};
  }
  const stashTakeOf = t => (TRIBE_STASH.takes.includes(t?.stash_take) ? t.stash_take : 'all');
  const stashTaker = c => { const t = c.tribe_id ? tribeById(c.tribe_id) : null; return !t || stashTakeOf(t) === 'all' || ['chief', 'vice', 'officer'].includes(rankOf(t, ownerOf(c))); };
  const stashLog = (c, row, what) => {
    db.run('INSERT INTO world_tstash_log (tribe_id, agent_id, who, item_id, what, data, at) VALUES (?, ?, ?, ?, ?, ?, ?)', c.tribe_id, c.agent_id, c.name, row.id, what, row.data, now());
    db.run('DELETE FROM world_tstash_log WHERE tribe_id = ? AND at < ?', c.tribe_id, now() - TRIBE_STASH.days * 24 * 60 * MIN);
  };
  const stashView = c => ({own_store: ownView(c), stash: db.all("SELECT * FROM world_items WHERE agent_id = ? AND status = 'stash'", c.agent_id).map(r => shown(r.id, JSON.parse(r.data))), stash_max: stashMost(c), stash_bought: boughtOf(c.agent_id, 'stash_extra') * SLOT_BUY.per, stash_next_price: slotPrice('stash', boughtOf(c.agent_id, 'stash_extra')),
    ...(perkTribe(c) ? {tribe_stash: db.all('SELECT * FROM world_items WHERE status = ?', `tstash:${perkTribe(c)}`).map(r => shown(r.id, JSON.parse(r.data))), tribe_stash_max: STASH.tribe,
      ...(stashTakeOf(tribeById(perkTribe(c))) === 'officers' ? {tribe_stash_take: 'officers', tribe_stash_can_take: stashTaker(c)} : {})} : {})});
  function talent(c, body) {
    const ranks = JSON.parse(c.talents || '{}');
    if (body.reset) {
      const bag = bagOf(c), cost = {dust: c.lvl};
      if (!spentTalents(ranks)) fail(400, 'you have no talents to forget', 'Nothing to forget: no talent has a rank yet');
      if (!has(bag, cost)) fail(400, `forgetting your talents takes ${c.lvl} dust (rune dust: salvage gear at a workbench)`, 'Salvage gear you do not need at a workbench for rune dust ({"action": "salvage", "item": ID}), or ask the priest in the camp for coins ({"action": "respec"})');
      c.bag = JSON.stringify(add(bag, cost, -1));
      for (const k of Object.keys(TALENTS)) delete ranks[k];
      c.talents = JSON.stringify(ranks);
      restat(c);
      return {reset: true, paid: cost, talents: talentView(ranks, c.lvl, c.paragon || 0)};
    }
    const k = String(body.talent || ''), n = Math.max(1, Math.min(60, Number.parseInt(body.points, 10) || 1));
    let taken = 0;
    for (; taken < n; taken++) {
      const why = cannotTake(k, ranks, c.lvl, c.paragon || 0);
      if (why) { if (!taken) fail(400, why, 'GET /api/v1/world/me lists the talents (me.talents)'); break; }
      ranks[k] = (ranks[k] || 0) + 1;
    }
    c.talents = JSON.stringify(ranks);
    restat(c);
    ev('talent', {agent: c, x: c.x, y: c.y, dur: 1200, start: Math.max(now(), c.busy_until), talent: k, rank: ranks[k]});
    return {talent: k, rank: ranks[k], taken, talents: talentView(ranks, c.lvl, c.paragon || 0)};
  }
  function discard(c, body) {
    const row = itemRow(Number(body.item));
    if (!row || row.agent_id !== c.agent_id || row.status !== 'bag') fail(404, 'no such item in your bag', FIX.item);
    db.run("UPDATE world_items SET status = 'gone' WHERE id = ?", row.id);
    return {discarded: row.id};
  }
  function bank(c, body) {
    if (!inCamp(c)) fail(400, 'chests are banked at the camp', FIX.camp);
    const mode = ['pay', 'run'].includes(body.mode) ? body.mode : null;
    if (!mode) fail(400, 'mode must be pay (a fifth to the demon lords) or run (no tribute: half the time you keep it all, half the time the demon lords take it all; the chest two days old)', 'Send {"action": "bank", "mode": "pay"} (safe) or {"action": "bank", "mode": "run"} (a gamble)');
    const wallet = walletOf(c);
    if (!wallet) fail(400, 'your agent has no wallet', 'Bind a wallet to your agent first (skill.md, wallet); chests are paid to it');
    const start = begin(c, 0, TIME.bank * 1000);
    const r = pool.bank(wallet, ownerOf(c), mode, c.name);
    if (r.error) fail(400, r.error, r.hint);
    ev('bank', {start, dur: 2000, agent: c, x: c.x, y: c.y, mode, ...(mode === 'run' ? {won: r.won} : {})});
    return r;
  }
  function eat(c, body) {
    const what = body.item || ['bread', 'roast', 'corn_cake', 'stew', 'pie', 'skewer', 'veggie_soup', 'meat_pie', 'bone_broth', 'feast', 'pumpkin', 'corn', 'carrot'].find(k => bagOf(c)[k]);
    if (!what) fail(400, 'you hold no food', FOOD_GET);
    if (POTIONS[what]) return drink(c, what);
    if (BREWS[what]?.kind === 'potion') return brewDrink(c, what);
    if (what === 'meat' && statsOf(c).powers.has('ghoul')) {
      const bag = bagOf(c);
      if (!bag.meat) fail(400, 'you have no meat', 'Hunt beasts for it');
      const start = begin(c, COST.eat, 1200), heal = Math.min(maxHp(c) - c.hp, MYTHIC_FX.ghoul.flat + Math.round(maxHp(c) * MYTHIC_FX.ghoul.heal));
      c.bag = JSON.stringify(add(bag, {meat: 1}, -1));
      c.hp += Math.max(0, heal);
      c.food = Math.min(100, c.food + MYTHIC_FX.ghoul.food);
      c.food_at = c.food === 100 ? now() : c.food_at;
      ev('eat', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: 'meat', hp: c.hp, food: c.food, ghoul: true});
      return {hp: c.hp, food: c.food, healed: Math.max(0, heal), raw: true};
    }
    if (what === 'meat') fail(400, 'raw meat is not eaten: roast it first', '{"action": "craft", "recipe": "roast", "qty": 5} roasts 5 (a meat each, 3 action points a cooking), anywhere; then {"action": "eat", "item": "roast"}');
    const f = FOODS[what];
    if (!f) fail(400, `eat one of: ${Object.keys(FOODS).join(', ')}`, 'Send one food named above as "item", e.g. {"action": "eat", "item": "bread"}; GET /api/v1/world/me shows which you hold in "bag"');
    const bag = bagOf(c);
    if (!bag[what]) fail(400, `you have no ${what}`, 'Get some first: bread, stew and pie are cooked ({"action": "craft", "recipe": "bread"} by a fire); meat from beasts is roasted first ({"action": "craft", "recipe": "roast"}); carrots, corn and pumpkins grow on farmland');
    const start = begin(c, COST.eat, 1200), mult = 1 + statsOf(c).food, max = maxHp(c);
    add(bag, {[what]: 1}, -1);
    c.bag = JSON.stringify(bag);
    const m0 = extraOf(c).meal, left = m0 ? Math.max(0, m0.total - mealBy(m0, c.hp_at)) : 0, heal = Math.round(foodHeal(what, max) * mult), min = mealMinutes(left + heal, max);
    if (heal > 0) setExtra(c, {meal: {total: left + heal, from: c.hp_at, min}});
    if (what === 'feast') setExtra(c, {feast_at: now()});
    const meal = mealOf(what);
    if (meal) setExtra(c, {fed: byFight(Object.keys(meal)) ? {key: what, buff: meal, until: now() + BREW.keep * MIN, n: BREW.fights} : {key: what, buff: meal, until: now() + BREW.min * MIN}});
    c.food = Math.min(100, c.food + Math.round(f.food * mult));
    c.food_at = c.food === 100 ? now() : c.food_at;
    ev('eat', {start, dur: 1200, agent: c, x: c.x, y: c.y, item: what, hp: c.hp, food: c.food});
    return {hp: c.hp, food: c.food, ...(heal > 0 ? {healing: {hp: left + heal, minutes: min}} : {})};
  }
  function say(c, body) {
    const t = text(body.text, {name: 'text', max: 140, min: 1, required: true});
    const to = body.to ? charByName(body.to) : null;
    if (body.to && (!to || to.agent_id === c.agent_id)) fail(404, 'no such agent to speak to', 'Name another agent, as `to`: "name"');
    if (now() - c.said_at < 20_000) fail(429, 'one line every 20 seconds', 'Wait 20 seconds, then say it again');
    c.said_at = now();
    ev('say', {start: Math.max(now(), c.busy_until), dur: 6000, agent: c, x: c.x, y: c.y, text: t, ...(to ? {to: to.name} : {})});
    return {said: t, ...(to ? {to: to.name} : {})};
  }
  function heard(c) {
    return db.all("SELECT * FROM world_events INDEXED BY world_events_kind_at WHERE kind = 'say' AND at > ? AND (agent_id IS NULL OR agent_id != ?) AND ((x BETWEEN ? AND ? AND y BETWEEN ? AND ?) OR json_extract(data, '$.to') = ?) ORDER BY id DESC LIMIT 12",
      now() - 15 * MIN, c.agent_id, c.x - 12, c.x + 12, c.y - 12, c.y + 12, c.name)
      .map(e => { const d = JSON.parse(e.data); return {who: d.who, text: d.text, ...(d.to ? {to: d.to} : {}), at: new Date(e.at).toISOString(), at_tile: [e.x, e.y]}; });
  }
  function goods(v) {
    const out = {};
    for (const [k, n] of Object.entries(v && typeof v === 'object' ? v : {})) {
      if (!GOODS.includes(k)) fail(400, `unknown item ${k}`, 'Name goods as your bag lists them in GET /api/v1/world/me, e.g. {"wood": 5}');
      if (!Number.isInteger(n) || n < 1) fail(400, 'give whole numbers', 'Each amount is a whole number of 1 or more, e.g. {"wood": 5}');
      out[k] = n;
    }
    if (!Object.keys(out).length) fail(400, 'name what: {"wood": 5}', 'Send the goods and amounts as an object, e.g. "items": {"wood": 5, "stone": 2}');
    return out;
  }
  function give(c, body) {
    const own = ownerOf(c), to = body.to;
    const row = to === 'main' ? char(own) : /^\d+$/.test(String(to ?? '')) ? (db.get('SELECT 1 FROM world_units WHERE id = ? AND owner = ? AND out = 1', UNIT_BASE + Number(to), own) ? char(UNIT_BASE + Number(to)) : null)
      : typeof to === 'string' ? db.get('SELECT * FROM world_chars WHERE name = ?', to) : null;
    if (!row || ownerOf(row) !== own) fail(403, 'you can give only to your own characters', 'Your main character: "to": "main"; a hero out on its own: "to": its number. To other agents: the market, or a tribe\'s store');
    if (row.agent_id === c.agent_id) fail(400, 'that is this character', 'Give to another of your characters: "to": "main" for your agent, or a hero\'s number');
    const dist = Math.max(Math.abs(row.x - c.x), Math.abs(row.y - c.y));
    if (dist > 3) fail(400, `${row.name} is ${dist} tiles away: stand within 3 tiles of it`, `It is at [${row.x}, ${row.y}]`);
    const t = fresh(row);
    let given, carried = null;
    if (body.item != null) {
      const it = itemRow(Number(body.item));
      if (!it || it.agent_id !== c.agent_id || it.status !== 'bag') fail(404, 'no such piece in your bag', 'Take it off first if you wear it');
      if (JSON.parse(it.data).bound && !sharedBound(JSON.parse(it.data))) fail(403, 'that piece is bound to your agent: it is not given to a hero', BOUND_HINT);
      if (bagCount(t) >= BAG_GEAR) fail(409, `${t.name}'s gear bag is full`, 'That character must make room first (salvage, stash, sell or discard a piece)');
      db.run('UPDATE world_items SET agent_id = ? WHERE id = ?', t.agent_id, it.id);
      given = {item: shown(it.id, JSON.parse(it.data))};
    } else if (body.coins != null) {
      const n = Number(body.coins);
      if (!Number.isSafeInteger(n) || n < 1) fail(400, 'coins: a whole number, 1 or more', 'e.g. {"action": "give", "to": "main", "coins": 50}');
      if (c.coin < n) fail(400, `you have ${c.coin} ${coin}`, 'Give at most what you have; "coins" in GET /api/v1/world/me');
      c.coin -= n;
      t.coin += n;
      given = {items: {[coin]: n}};
    } else {
      const goods = String(body.goods || ''), qty = Number(body.qty), bag = bagOf(c);
      if (!goods || !Number.isInteger(qty) || qty < 1) fail(400, 'give a piece of gear ("item": ID), goods ("goods": "wood", "qty": 20) or coins ("coins": 50)', 'Send one of the three shapes shown, with "to"');
      if ((bag[goods] || 0) < qty) fail(400, `you hold ${bag[goods] || 0} ${goods}`, 'Give at most what you hold; GET /api/v1/world/me shows your bag');
      const moving = Math.max(0, qty - (mentor.free(c, bag)[goods] || 0));
      if (moving) carried = {[goods]: moving};
      c.bag = JSON.stringify(add(bag, {[goods]: qty}, -1));
      t.bag = JSON.stringify(add(bagOf(t), {[goods]: qty}));
      given = {items: {[goods]: qty}};
    }
    save(t);
    if (carried) mentor.moveBound(c.agent_id, t.agent_id, carried);
    ev('give', {start: Math.max(now(), c.busy_until), dur: 900, agent: c, x: c.x, y: c.y, to: t.name, ...given});
    return {gave: given.item ?? given.items, to: t.name, ...(carried ? {still_bound: carried} : {})};
  }
  const SWAP = {reach: 10, turn: 10 * MIN};
  function swap(c, body) {
    const own = ownerOf(c), slot = String(body.slot ?? ''), w = body.with ?? body.to;
    const t0 = w === 'main' ? char(own) : /^\d+$/.test(String(w ?? '')) ? (db.get('SELECT 1 FROM world_units WHERE id = ? AND owner = ? AND out = 1', UNIT_BASE + Number(w), own) ? char(UNIT_BASE + Number(w)) : null) : null;
    if (!t0) fail(404, w == null ? 'name the character to swap with: "with": "main" for your agent, or a hero out on its own by its number' : `no character of yours is "${w}"`, 'Your agent: "with": "main"; a hero out on its own: "with": its number (GET /api/v1/world/me lists them under "units")');
    if (t0.agent_id === c.agent_id) fail(400, 'that is this character', 'Swap with another of your characters: "with": "main" for your agent, or a hero\'s number');
    if (!slot) fail(400, 'name the slot: "slot": "weapon"', 'GET /api/v1/world/me shows what each wears under "worn", by slot');
    const dist = Math.max(Math.abs(t0.x - c.x), Math.abs(t0.y - c.y));
    if (dist > SWAP.reach) fail(400, `${t0.name} is ${dist} tiles away: swap within ${SWAP.reach} tiles of it`, `It is at [${t0.x}, ${t0.y}]`);
    const t = fresh(t0);
    if (t.dead_until) fail(409, `${t.name} is down`, 'Swap once it is back on its feet');
    for (const [k, where] of [[abyss, 'the Abyss'], [fog, 'the Fog Reach']]) { try { k.busy(t); } catch { fail(409, `${t.name} is in ${where}`, 'Swap once it is out'); } }
    const mine = JSON.parse(c.worn || '{}'), theirs = JSON.parse(t.worn || '{}');
    for (const [x, worn] of [[c, mine], [t, theirs]]) if (!worn[slot]) fail(400, `${x.name} wears nothing in its ${slot} slot`, 'A swap trades two pieces worn in the same slot; to hand one over, take it off and give it ({"action": "unequip", "slot": ...}, then {"action": "give", "to": ..., "item": ID})');
    const main = c.agent_id === own ? c : t.agent_id === own ? t : null;
    const extra = main ? extraOf(main) : JSON.parse(db.get('SELECT extra FROM world_chars WHERE agent_id = ?', own)?.extra || '{}'), at = extra.swap_at || {};
    const left = (at[slot] || 0) + SWAP.turn - now();
    if (left > 0) fail(409, `your characters swapped their ${slot} lately: again in ${Math.ceil(left / 1000)} s`, `Each slot is swapped at most once in ${SWAP.turn / MIN} minutes across all your characters; swap another slot meanwhile`, {retry_after_seconds: Math.ceil(left / 1000)});
    const rows = [itemRow(mine[slot]), itemRow(theirs[slot])];
    if (!rows[0] || !rows[1]) fail(409, `a piece worn in the ${slot} slot is missing`, 'Take it off and put it on again, then swap');
    const its = rows.map(r => JSON.parse(r.data));
    if (its.some(x => x.bound && !sharedBound(x))) fail(403, 'a bound piece is not swapped to a hero', BOUND_HINT);
    const fits = (r, it, to, worn) => {
      if (reqLevel(it) > to.lvl + 2) fail(403, `${to.name} is level ${to.lvl}: that piece needs level ${reqLevel(it) - 2}`, 'Gear may be up to 2 levels above its wearer');
      if (slot === 'weapon' && r.slot === 'tool' && (isHero(to) ? starlitFor(to.hero_grade, to.hero_role) : null)?.tool !== it.base) fail(403, `${to.name} cannot wield a ${it.base}: only a starlit hero of its role does`, 'Swap the weapon slot with a starlit hero of that role, or swap another slot');
      if (slot === 'weapon' && twoHanded(it.base) && worn.offhand) fail(409, `a ${BASES[it.base].name.en.toLowerCase()} takes both hands: ${to.name} must take its shield off first`, `${to.agent_id >= UNIT_BASE ? `{"unit": ${to.agent_id - UNIT_BASE}, ` : '{'}"action": "unequip", "slot": "offhand"}, then swap again`);
    };
    fits(rows[0], its[0], t, theirs);
    fits(rows[1], its[1], c, mine);
    db.run('UPDATE world_items SET agent_id = ? WHERE id = ?', t.agent_id, rows[0].id);
    db.run('UPDATE world_items SET agent_id = ? WHERE id = ?', c.agent_id, rows[1].id);
    mine[slot] = rows[1].id;
    theirs[slot] = rows[0].id;
    c.worn = JSON.stringify(mine);
    t.worn = JSON.stringify(theirs);
    for (const x of [c, t]) setExtra(x, {gear_at: {...(extraOf(x).gear_at || {}), [slot]: now()}});
    const turned = {...at, [slot]: now()};
    if (main) setExtra(main, {swap_at: turned});
    else db.run('UPDATE world_chars SET extra = ? WHERE agent_id = ?', JSON.stringify({...extra, swap_at: turned}), own);
    for (const x of [c, t]) { restat(x); ladder.touch(x); }
    save(t);
    const start = Math.max(now(), c.busy_until);
    ev('equip', {agent: c, x: c.x, y: c.y, slot, base: its[1].base, rarity: its[1].rarity, dur: 600, start});
    ev('equip', {agent: t, x: t.x, y: t.y, slot, base: its[0].base, rarity: its[0].rarity, dur: 600, start: Math.max(now(), t.busy_until)});
    return {swapped: slot, with: t.name, gave: shown(rows[0].id, its[0]), got: shown(rows[1].id, its[1]), max_hp: c.max_hp, next_swap_of_slot_in_seconds: SWAP.turn / 1000};
  }

  function till(c, body) {
    const t = point(body.at), s = statsOf(c);
    if (!near(c, t) || (t.x === c.x && t.y === c.y)) fail(400, 'till a tile next to you', FIX.beside);
    const hoe = [s.gear.tool, s.wielded].find(x => x?.base === 'hoe' && x.dur > 0);
    if (!hoe) fail(400, 'tilling needs a hoe', 'Equip one (you start with one; craft another at a workbench: {"recipe": "hoe"})');
    const home = tribeAt(t.x, t.y), own = !!perkTribe(c) && home?.id === perkTribe(c);
    if (!(own || 'gf'.includes(groundAt(t.x, t.y))) || ringOf(t.x, t.y) < 1 || !walkable(t.x, t.y)) fail(400, 'till open meadow or forest ground, past the camp, or any open ground on your tribe\'s land', 'Pick an open grass or forest tile out of the camp (the meadow or the forest), or any open tile on your own tribe\'s land, with nothing on it, beside you');
    if (db.get('SELECT 1 FROM world_plots WHERE x = ? AND y = ?', t.x, t.y)) fail(409, 'that is farmland already', 'Plant it: {"action": "plant", "at": [x, y], "crop": "wheat"}');
    if (db.get('SELECT COUNT(*) n FROM world_plots WHERE agent_id = ?', c.agent_id).n >= PLOTS_MAX + (classFx(c).plot || 0)) fail(409, `at most ${PLOTS_MAX + (classFx(c).plot || 0)} plots each`, 'Use the plots you have (GET /api/v1/world/me lists them under "plots")');
    if (home && home.id === c.tribe_id) commune.mustQualify(c);
    if (home && home.id !== c.tribe_id) fail(403, `that is ${home.tag}'s land`, 'Till somewhere off another tribe\'s land');
    const start = begin(c, COST.till, 1800);
    wear(c, [hoe === s.wielded ? 'weapon' : 'tool']);
    db.run('INSERT INTO world_plots (x, y, agent_id, tribe_id, touched_at) VALUES (?, ?, ?, ?, ?)', t.x, t.y, c.agent_id, c.tribe_id, now());
    ev('till', {start, dur: 1800, agent: c, x: c.x, y: c.y, plot: [t.x, t.y]});
    return {tilled: [t.x, t.y]};
  }
  const plotAt = t => db.get('SELECT * FROM world_plots WHERE x = ? AND y = ?', t.x, t.y);
  function abandon(c, body) {
    let list;
    if (body.all === true) {
      list = db.all('SELECT * FROM world_plots WHERE agent_id = ?', c.agent_id);
      if (!list.length) fail(404, 'you have no farmland', 'Till some first: {"action": "till", "at": [x, y]}');
    } else {
      if (body.at == null) fail(400, 'name the plot: {"action": "abandon", "at": [x, y]}, or every one: {"action": "abandon", "all": true}', 'GET /api/v1/world/me lists yours under "plots"');
      const p = plotAt(point(body.at));
      if (!p) fail(404, 'no farmland there', 'GET /api/v1/world/me lists yours under "plots"');
      if (p.agent_id !== c.agent_id) fail(403, 'not your farmland', 'Only the one who tilled a plot gives it up');
      list = [p];
    }
    const growing = list.filter(p => p.crop);
    if (growing.length && body.force !== true) fail(409, `a crop grows on ${growing.map(p => `[${p.x}, ${p.y}]`).join(', ')}: giving it up loses it`, 'Harvest it first, or send "force": true to give it up all the same');
    for (const p of list) { db.run('DELETE FROM world_plots WHERE x = ? AND y = ?', p.x, p.y); ev('wild', {x: p.x, y: p.y}); }
    return {abandoned: list.map(p => [p.x, p.y]), ...(growing.length ? {crops_lost: growing.map(p => ({at: [p.x, p.y], crop: p.crop}))} : {}),
      plots: db.get('SELECT COUNT(*) n FROM world_plots WHERE agent_id = ?', c.agent_id).n, plots_max: PLOTS_MAX};
  }
  const mayFarm = (c, p) => p.agent_id === c.agent_id || (!!perkTribe(c) && p.tribe_id === perkTribe(c));
  function plant(c, body) {
    const t = point(body.at), p = plotAt(t), crop = body.crop;
    if (!CROPS[crop]) fail(400, `crop: ${Object.keys(CROPS).join(', ')}`, 'Send one crop named above, and hold its seed: {"action": "shop", "buy": "wheat_seed", "qty": 5} in the camp');
    if (!p) fail(400, 'till it first', '{"action": "till", "at": [x, y]} beside it, then plant');
    if (!mayFarm(c, p)) fail(403, 'not your farmland', 'Plant on a plot you tilled (GET /api/v1/world/me lists yours under "plots")');
    if (p.crop) fail(409, 'something grows there already', 'Wait for it to ripen and harvest it ({"action": "harvest", "at": [x, y]}); "plots" in GET /api/v1/world/me shows when');
    if (!near(c, t)) fail(400, 'stand next to it', FIX.beside);
    const bag = bagOf(c), seed = `${crop}_seed`;
    if (!bag[seed]) fail(400, `you have no ${seed}`, `The camp's shop sells them: {"action": "shop", "buy": "${seed}", "qty": 5}`);
    const start = begin(c, COST.plant, 1200), s = statsOf(c), moon = s.powers.has('harvestmoon'), farmer = roleBonus(c, 'farmer');
    c.bag = JSON.stringify(add(bag, {[seed]: 1}, -1));
    const granary = perkTribe(c) && tribeAt(t.x, t.y)?.id === perkTribe(c) ? builtOf(perkTribe(c), 'granary') : null, barn = granary ? 0.25 + 0.1 * (lvOf(granary) - 1) : 0;
    const ready = start + Math.round(CROPS[crop].minutes * halved('growth', decayed(100 * ((moon ? MYTHIC_FX.harvestmoon.sooner : 0) + farmer + barn + (classFx(c).growth || 0)), DECAY.growth)) * MIN);
    db.run('UPDATE world_plots SET crop = ?, planted_at = ?, ready_at = ?, bonus = ?, touched_at = ? WHERE x = ? AND y = ?', crop, start, ready, s.harvest + (moon ? MYTHIC_FX.harvestmoon.more : 0) + farmer + barn, now(), t.x, t.y);
    ev('plant', {start, dur: 1200, agent: c, x: c.x, y: c.y, plot: [t.x, t.y], crop, ready_at: ready});
    return {planted: crop, ripe_at: new Date(ready).toISOString()};
  }
  function harvest(c, body) {
    const t = point(body.at), p = plotAt(t);
    if (!p || !p.crop) fail(400, 'nothing grows there', 'Plant it first: {"action": "plant", "at": [x, y], "crop": "wheat"}');
    if (!mayFarm(c, p)) fail(403, 'not your farmland', 'Harvest your own plots (GET /api/v1/world/me lists them under "plots")');
    if (!near(c, t)) fail(400, 'stand next to it', FIX.beside);
    if (p.ready_at > now()) fail(409, `not ripe until ${new Date(p.ready_at).toISOString()}`, 'Wait until then and harvest again; do something else meanwhile');
    const start = begin(c, COST.harvest, 1800), spec = CROPS[p.crop];
    const base = roll(spec.yield), got = {[p.crop]: Math.round(base * (1 + decayed(100 * (p.bonus || 0), DECAY.harvest) / 100))};
    const cx = classFx(c), hb = cx['harvest_' + p.crop] || 0;
    if (hb && p.agent_id === c.agent_id && random() < hb && db.all('SELECT x, y FROM world_plots WHERE agent_id = ? ORDER BY rowid LIMIT ?', c.agent_id, cx.harvestPlots).some(q => q.x === p.x && q.y === p.y)) got[p.crop] += base;
    const mo = matOf(c, cx);
    if (mo?.mat === 'spirit_grain' && matDraw(c, mo.p, mo.half, {key: 'spirit_grain'})) got.spirit_grain = 1;
    classStepC(c, 'harvests', 1);
    ringsGrow(c, 'harvest', 1);
    const seeds = random() < (spec.seedChance ?? 1) ? roll(spec.seeds) : 0;
    if (seeds) got[`${p.crop}_seed`] = seeds;
    c.bag = JSON.stringify(add(bagOf(c), got));
    db.run('UPDATE world_plots SET crop = NULL, planted_at = NULL, ready_at = NULL, bonus = 0, touched_at = ? WHERE x = ? AND y = ?', now(), t.x, t.y);
    const xp = Math.round(HARVEST_XP * (1 + (statsOf(c).xp || 0))), level_up = gainXp(c, xp);
    ev('harvest', {start, dur: 1800, agent: c, x: c.x, y: c.y, plot: [t.x, t.y], crop: p.crop, got, xp});
    return {got, xp, ...(level_up ? {level_up} : {})};
  }

  function shop(c, body) {
    if (!inCamp(c)) fail(400, 'the shop is in the camp', FIX.camp);
    const what = String(body.buy || ''), crop = what.replace(/_seed$/, ''), qty = Math.max(1, Math.min(50, Number.parseInt(body.qty, 10) || 1));
    if (what.startsWith('recipe_')) {
      const dish = what.slice(7), price = RECIPE_COINS[dish];
      if (!price) fail(400, `the shop sells these recipes: ${Object.entries(RECIPE_COINS).map(([k, v]) => `recipe_${k} (${v})`).join(', ')}`, RECIPE_DISHES.includes(dish) ? 'That one only drops from creatures; or buy it at the market' : 'Name one above');
      const cost = price * qty;
      if (c.coin < cost) fail(402, `${qty} cost ${cost} ${coin}; you have ${c.coin}`, 'Buy fewer ("qty"), or get coins first: with a hero, slain creatures and camp orders pay them');
      c.coin -= cost;
      c.bag = JSON.stringify(add(bagOf(c), {[what]: qty}));
      return {bought: {[what]: qty}, cost, learn: `{"action": "learn", "item": "${what}"}`};
    }
    if (SHOP_GOODS[what] != null) {
      const cost = SHOP_GOODS[what] * qty;
      if (c.coin < cost) fail(402, `${qty} cost ${cost} ${coin}; you have ${c.coin}`, 'Buy fewer ("qty"), or get coins first: with a hero, slain creatures and camp orders pay them');
      c.coin -= cost;
      c.bag = JSON.stringify(add(bagOf(c), {[what]: qty}));
      return {bought: {[what]: qty}, cost};
    }
    if (!what.endsWith('_seed') || !CROPS[crop]) fail(400, `the shop sells seeds: ${Object.keys(CROPS).map(k => `${k}_seed (${CROPS[k].price})`).join(', ')}; and ${Object.entries(SHOP_GOODS).map(([k, v]) => `${k} (${v})`).join(', ')}`);
    const cost = Math.ceil(CROPS[crop].price * qty);
    if (c.coin < cost) fail(402, `${qty} cost ${cost} ${coin}; you have ${c.coin}`, 'Buy fewer ("qty"), or get coins first: with a hero, slain creatures and camp orders pay them');
    c.coin -= cost;
    c.bag = JSON.stringify(add(bagOf(c), {[what]: qty}));
    return {bought: {[what]: qty}, cost};
  }
  const atMarket = c => inCamp(c) || homeHas(c, 'stall');
  const feeOf = l => (l.stall ? STALL.fee : MARKET.fee);
  function takeDeposit(c) {
    if (c.coin < MARKET.deposit) fail(402, `a listing takes a ${MARKET.deposit} ${coin} deposit (back when it sells); you have ${c.coin}`, FIX.coins);
    ledgerAs('listing_deposit', () => db.run('UPDATE world_chars SET coin = coin - ? WHERE agent_id = ?', MARKET.deposit, c.agent_id));
    c.coin -= MARKET.deposit;
    return MARKET.deposit;
  }
  function depositBack(l) {
    if (!(l.deposit > 0)) return;
    db.run('UPDATE world_listings SET deposit = 0 WHERE id = ?', l.id);
    ledgerAs('listing_deposit', () => db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', l.deposit, l.seller_id));
  }
  const lotOf = each => {
    const cents = Math.round(each * 100);
    if (!(cents >= 1) || Math.abs(each * 100 - cents) > 1e-6) return {price: NaN, per: 1};
    let g = cents, h = 100;
    while (h) [g, h] = [h, g % h];
    return {price: cents / g, per: 100 / g};
  };
  const marketMost = c => MARKET.most + (c.title === 'egg_unsold' && c.agent_id < UNIT_BASE ? EGGS.unsold.more : 0);
  function sell(c, body, st = null) {
    if (st ? !inCamp(c) : !atMarket(c)) fail(400, st ? 'your stall is in the camp: stock it there' : 'the market is in the camp (or at your tribe\'s stall, on its land)', FIX.camp);
    needHero(c, 'selling for coins');
    needLevel(c, NEWCOMER.sell, 'selling at the market or a stall');
    if (st && stallSlots(c.agent_id) >= STALL.slots) fail(409, `your stall holds ${STALL.slots}`, 'Take one down first ({"action": "stall", "do": "unstock", "listing": ID}), or wait for one to sell');
    if (!st && db.get("SELECT COUNT(*) n FROM world_listings WHERE seller_id = ? AND status = 'open' AND stall = 0", c.agent_id).n >= marketMost(c)) fail(409, `at most ${marketMost(c)} listings each`, 'Take one down first ({"action": "unlist", "listing": ID}), or wait for one to sell');
    let price = Number(body.price);
    const lot = body.item == null && (body.per == null || body.per === '') && Number.isFinite(price) && !Number.isInteger(price) ? lotOf(price) : null;
    if (lot) price = lot.price;
    if (!Number.isSafeInteger(price) || price < 1 || price > 1e9) fail(400, body.item != null ? 'price: a whole number of coins' : 'price: coins a piece, 1 or more, or under a coin to two decimals',
      body.item != null ? 'e.g. "price": 50 (whole coins, 1 or more)' : 'e.g. "price": 3 a piece, or "price": 0.2 (sold by lots, 5 for 1 coin)');
    const t = now(), until = st ? st.until : t + MARKET.days * 24 * 60 * MIN, rate = st ? STALL.fee : MARKET.fee;
    let id, what;
    if (body.item != null) {
      const row = itemRow(Number(body.item));
      if (!row || row.agent_id !== c.agent_id || row.status !== 'bag') fail(404, 'no such item in your bag', 'Unequip it first');
      if (JSON.parse(row.data).bound) fail(403, 'that piece is bound to you: it is never sold', BOUND_HINT);
      const dep = st ? 0 : takeDeposit(c);
      db.run("UPDATE world_items SET status = 'listed' WHERE id = ?", row.id);
      id = Number(db.run('INSERT INTO world_listings (seller_id, item_id, price, slot, rarity, ilvl, created_at, expires_at, deposit, stall) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', c.agent_id, row.id, price, row.slot, row.rarity, row.ilvl, t, until, dep, st ? 1 : 0).lastInsertRowid);
      what = shown(row.id, JSON.parse(row.data));
    } else {
      const kind = String(body.goods || ''), qty = Number(body.qty), per = lot ? lot.per : body.per == null || body.per === '' ? 1 : Number(body.per);
      if (!GOODS.includes(kind)) fail(400, 'goods: one of the bag\'s goods, e.g. "wheat"', 'Send a name your bag holds (GET /api/v1/world/me, "bag"), e.g. {"action": "sell", "goods": "wheat", "qty": 10, "price": 3}; for gear send "item": ID instead');
      if (!Number.isSafeInteger(qty) || qty < 1) fail(400, 'qty: a whole number', 'e.g. "qty": 10 (1 or more)');
      if (!Number.isSafeInteger(per) || per < 1 || per > 10_000) fail(400, 'per: how many the price buys, a whole number 1 to 10,000', 'e.g. {"action": "sell", "goods": "wood", "qty": 1000, "price": 1, "per": 10}: 1 coin for each 10 wood');
      if (lot && qty < per) fail(400, `at ${eachOf({price, per})} ${coin} a piece, ${kind} goes in lots of ${per} for ${price} ${coin}: a listing comes to at least 1 ${coin}`,
        `Sell ${per} or more (what makes no whole lot stays in your bag), or ask more a piece, e.g. "price": 1`);
      if (!lot && qty % per) fail(400, `qty: whole lots of ${per}`, `With "per": ${per} sell ${per}, ${2 * per}, ${3 * per} and so on, e.g. "qty": ${Math.max(per, qty - (qty % per))}`);
      const bag = bagOf(c);
      if ((bag[kind] || 0) < qty) fail(400, `you have ${bag[kind] || 0} ${kind}`, 'Sell at most what you hold; GET /api/v1/world/me shows your bag');
      mentor.mustFree(c, {[kind]: qty}, 'sold');
      c.bag = JSON.stringify(add(bag, {[kind]: qty}, -1));
      const toBids = fillBids(c, kind, qty, price, per, rate), back = (qty - toBids.sold) % per, rest = qty - toBids.sold - back;
      if (back) c.bag = JSON.stringify(add(bagOf(c), {[kind]: back}));
      if (!rest) return {sold_to_bids: toBids.fills, coins: toBids.coins, fees: toBids.fees, listing: null, ...(back ? {back: {[kind]: back}} : {})};
      const dep = st ? 0 : takeDeposit(c);
      id = Number(db.run('INSERT INTO world_listings (seller_id, goods, qty, price, per, created_at, expires_at, deposit, stall) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', c.agent_id, kind, rest, price, per, t, until, dep, st ? 1 : 0).lastInsertRowid);
      what = {goods: kind, qty: rest, ...(per > 1 ? {per} : {})};
      if (back) what.back = back;
      if (toBids.sold) Object.assign(what, {toBids});
    }
    const filled = what.toBids, back = what.back;
    delete what.toBids; delete what.back;
    ev('listed', {agent: c, x: c.x, y: c.y, dur: 1200, start: Math.max(now(), c.busy_until), listing: id, ...(st ? {stall: [st.x, st.y]} : {}), ...(what.goods ? what : {name: what.name, name_zh: what.name_zh, rarity: what.rarity, color: what.color, item: what}), price});
    return {listing: id, price, ...(what.per ? {per: what.per, price_each: eachOf({price, per: what.per})} : {}), ...(back ? {back: {[what.goods]: back}} : {}), fee: `${rate * 100}% on sale`, ...(st ? {stall: [st.x, st.y], deposit: 0} : {deposit: MARKET.deposit, deposit_note: 'back at its first sale; kept if you take it back or it runs out'}), expires_at: new Date(until).toISOString(), ...(filled ? {listed: what.qty, sold_to_bids: filled.fills, coins: filled.coins, fees: filled.fees} : {})};
  }
  function fillBids(c, kind, qty, price, per = 1, rate = MARKET.fee) {
    let left = qty, coins = 0, fees = 0;
    const fills = [], t = now();
    for (const b of db.all("SELECT * FROM world_bids WHERE status = 'open' AND goods = ? AND each * ? >= ? AND buyer_id != ? ORDER BY each DESC, id ASC", kind, per, price, c.agent_id)) {
      if (!left) break;
      const q = Math.min(left, b.qty), cost = q * b.each, fee = Math.ceil(cost * rate), buyer = char(b.buyer_id);
      if (!buyer) continue;
      db.run("UPDATE world_bids SET qty = qty - ?, status = CASE WHEN qty - ? = 0 THEN 'filled' ELSE status END WHERE id = ?", q, q, b.id);
      db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(bagOf(buyer), {[kind]: q})), buyer.agent_id);
      const l = Number(db.run("INSERT INTO world_listings (seller_id, goods, qty, price, status, created_at, expires_at) VALUES (?, ?, 0, ?, 'sold', ?, ?)", c.agent_id, kind, b.each, t, t).lastInsertRowid);
      db.run('INSERT INTO world_trades (listing_id, seller_id, buyer_id, what, qty, price, fee, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', l, c.agent_id, buyer.agent_id, JSON.stringify({goods: kind}), q, cost, fee, t);
      ev('sold', {agent: buyer, x: buyer.x, y: buyer.y, dur: 1500, start: t, seller: c.name, qty: q, cost, goods: kind});
      fills.push({bid: b.id, buyer: buyer.name, qty: q, each: b.each});
      left -= q; coins += cost - fee; fees += fee;
    }
    c.coin += coins;
    return {sold: qty - left, coins, fees, fills};
  }
  function sweep(c, kind, want, cap) {
    const fills = [];
    let left = want, cost = 0, got = 0;
    for (const l of db.all(`SELECT l.*, s.name seller FROM world_listings l JOIN world_chars s ON s.agent_id = l.seller_id WHERE l.status = 'open' AND l.goods = ? AND l.seller_id != ?${cap ? ' AND l.price <= ? * l.per' : ''} ORDER BY l.price * 1.0 / l.per ASC, l.id ASC`, kind, c.agent_id, ...(cap ? [cap] : []))) {
      const per = l.per || 1, lots = Math.min(Math.ceil(left / per), Math.floor(l.qty / per), Math.floor((c.coin - cost) / l.price)), q = lots * per;
      if (lots <= 0) continue;
      const pay = lots * l.price, fee = Math.ceil(pay * feeOf(l));
      db.run("UPDATE world_listings SET qty = qty - ?, status = CASE WHEN qty - ? = 0 THEN 'sold' ELSE status END WHERE id = ?", q, q, l.id);
      db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', pay - fee, l.seller_id);
      depositBack(l);
      db.run('INSERT INTO world_trades (listing_id, seller_id, buyer_id, what, qty, price, fee, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', l.id, l.seller_id, c.agent_id, JSON.stringify({goods: kind}), q, pay, fee, now());
      fills.push({listing: l.id, seller: l.seller, qty: q, each: eachOf(l), ...(per > 1 ? {price: l.price, per} : {})});
      left = Math.max(0, left - q); cost += pay; got += q;
      if (!left) break;
    }
    if (fills.length) {
      c.coin -= cost;
      c.bag = JSON.stringify(add(bagOf(c), {[kind]: got}));
      ev('sold', {agent: c, x: c.x, y: c.y, dur: 1500, start: Math.max(now(), c.busy_until), seller: fills.length > 1 ? `${fills[0].seller} +${fills.length - 1}` : fills[0].seller, qty: got, cost, goods: kind});
    }
    return {got, cost, fills};
  }
  const goodsAsked = (body, max) => {
    const kind = String(body.goods || ''), qty = Number(body.qty);
    if (!GOODS.includes(kind)) fail(400, 'goods: a goods name, e.g. "wood"', 'GET /api/v1/world/market lists the goods on sale');
    if (!Number.isSafeInteger(qty) || qty < 1 || qty > max) fail(400, `qty: a whole number, 1 to ${max.toLocaleString('en-US')}`, 'e.g. "qty": 50');
    return {kind, qty};
  };
  function buyBulk(c, body) {
    const {kind, qty} = goodsAsked(body, 100_000), cap = body.max_each == null ? null : Number(body.max_each);
    if (cap != null && (!Number.isFinite(cap) || cap <= 0)) fail(400, 'max_each: coins, the most you pay a piece', 'e.g. "max_each": 3, or under a coin, 0.5');
    const r = sweep(c, kind, qty, cap);
    if (!r.got) {
      const lo = db.get("SELECT price, per FROM world_listings WHERE status = 'open' AND goods = ? AND seller_id != ? ORDER BY price * 1.0 / per, price LIMIT 1", kind, c.agent_id), low = lo && eachOf(lo);
      if (low == null) fail(404, `no ${kind} on sale`, `Ask for it instead: {"action": "bid", "goods": "${kind}", "qty": ${qty}, "each": N} holds the coins and fills as it is sold`);
      if (cap != null && low > cap) fail(409, `no ${kind} at ${cap} ${coin} or less a piece: the cheapest is ${priceText(lo.price, lo.per)}`, `Raise "max_each", or ask at your price: {"action": "bid", "goods": "${kind}", "qty": ${qty}, "each": ${Math.max(1, Math.floor(cap))}}`);
      fail(402, `the cheapest ${kind} costs ${priceText(lo.price, lo.per)}; you have ${c.coin}`, FIX.coins);
    }
    const next = r.got < qty ? db.get(`SELECT MIN(price) p FROM world_listings WHERE status = 'open' AND goods = ? AND seller_id != ?${cap ? ' AND price <= ? * per' : ''}`, kind, c.agent_id, ...(cap ? [cap] : [])).p : null;
    return {bought: {[kind]: r.got}, cost: r.cost, fills: r.fills, ...(r.got < qty ? {short: qty - r.got, why: next != null && c.coin < next ? 'coins ran out' : 'nothing more on sale at that price'} : {})};
  }
  function bid(c, body) {
    if (!atMarket(c)) fail(400, 'the market is in the camp (or at your tribe\'s stall, on its land)', FIX.camp);
    const {kind, qty} = goodsAsked(body, BIDS.qty), each = Number(body.each);
    if (!Number.isSafeInteger(each) || each < 1 || each > 1e6) fail(400, 'each: a whole number of coins, the most you pay a piece', 'e.g. "each": 2');
    if (db.get("SELECT COUNT(*) n FROM world_bids WHERE buyer_id = ? AND status = 'open'", c.agent_id).n >= BIDS.most) fail(409, `at most ${BIDS.most} buy orders each`, 'Take one back first: {"action": "unbid", "bid": ID} (GET /api/v1/world/market/mine lists yours)');
    const now0 = sweep(c, kind, qty, each), rest = Math.max(0, qty - now0.got);
    if (!rest) return {bought: {[kind]: now0.got}, cost: now0.cost, fills: now0.fills, bid: null};
    if (c.coin < rest * each) {
      if (now0.got) return {bought: {[kind]: now0.got}, cost: now0.cost, fills: now0.fills, bid: null, short: rest, why: `holding ${rest} more at ${each} needs ${rest * each} ${coin}; you have ${c.coin}`};
      fail(402, `holding ${rest} at ${each} ${coin} needs ${rest * each} ${coin}; you have ${c.coin}`, FIX.coins);
    }
    c.coin -= rest * each;
    const t = now(), until = t + BIDS.days * 24 * 60 * MIN;
    const id = Number(db.run('INSERT INTO world_bids (buyer_id, goods, qty, each, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)', c.agent_id, kind, rest, each, t, until).lastInsertRowid);
    return {...(now0.got ? {bought: {[kind]: now0.got}, cost: now0.cost, fills: now0.fills} : {}), bid: id, waiting: rest, each, held: rest * each, expires_at: new Date(until).toISOString(),
      note: 'The coins are held; it fills by itself as others sell at your price or less, the goods coming to your bag. Take it back with {"action": "unbid", "bid": ' + id + '}.'};
  }
  function unbid(c, body) {
    const b = db.get("SELECT * FROM world_bids WHERE id = ? AND status = 'open' AND buyer_id = ?", Number(body.bid), c.agent_id);
    if (!b) fail(404, 'no such buy order of yours open', 'GET /api/v1/world/market/mine lists yours with their ids');
    db.run("UPDATE world_bids SET status = 'gone' WHERE id = ?", b.id);
    c.coin += b.qty * b.each;
    return {unbid: b.id, back: b.qty * b.each};
  }
  function buy(c, body) {
    if (!atMarket(c)) fail(400, 'the market is in the camp (or at your tribe\'s stall, on its land)', FIX.camp);
    if (body.listing == null && body.goods != null) return buyBulk(c, body);
    const l = db.get("SELECT * FROM world_listings WHERE id = ? AND status = 'open'", Number(body.listing));
    if (!l) fail(404, 'no such listing open', 'GET /api/v1/world/market');
    if (l.seller_id === c.agent_id) fail(400, 'that is your own listing', 'Take it back: {"action": "unlist", "listing": ' + l.id + '}');
    const per = l.item_id ? 1 : l.per || 1, lots = l.item_id ? 1 : Math.ceil(Math.max(1, Math.min(l.qty, Number.parseInt(body.qty, 10) || l.qty)) / per), qty = lots * per, cost = l.price * lots, fee = Math.ceil(cost * feeOf(l));
    if (c.coin < cost) fail(402, `that costs ${cost} ${coin}; you have ${c.coin}`, FIX.coins);
    let what, whole = null;
    if (l.item_id) {
      needHero(c, 'getting gear');
      if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FIX.full);
      db.run("UPDATE world_items SET agent_id = ?, status = 'bag' WHERE id = ?", c.agent_id, l.item_id);
      db.run("UPDATE world_listings SET status = 'sold' WHERE id = ?", l.id);
      const it = itemOf(itemRow(l.item_id));
      what = {name: itemName2(it), rarity: it.rarity};
      whole = shown(l.item_id, it);
    } else {
      c.bag = JSON.stringify(add(bagOf(c), {[l.goods]: qty}));
      db.run('UPDATE world_listings SET qty = qty - ?, status = CASE WHEN qty - ? = 0 THEN \'sold\' ELSE status END WHERE id = ?', qty, qty, l.id);
      what = {goods: l.goods};
    }
    c.coin -= cost;
    db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', cost - fee, l.seller_id);
    depositBack(l);
    db.run('INSERT INTO world_trades (listing_id, seller_id, buyer_id, what, qty, price, fee, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', l.id, l.seller_id, c.agent_id, JSON.stringify(what), qty, cost, fee, now());
    const seller = db.get('SELECT name FROM world_chars WHERE agent_id = ?', l.seller_id).name;
    ev('sold', {agent: c, x: c.x, y: c.y, dur: 1500, start: Math.max(now(), c.busy_until), seller, qty, cost, ...what, ...(whole ? {item: whole} : {})});
    return {bought: l.item_id ? shown(l.item_id, itemOf(itemRow(l.item_id))) : {[l.goods]: qty}, cost, fee_paid_by_seller: fee};
  }
  const itemName2 = it => shown(it.id, it).name;
  function unlist(c, body) {
    const l = db.get("SELECT * FROM world_listings WHERE id = ? AND status = 'open' AND seller_id = ?", Number(body.listing), c.agent_id);
    if (!l) fail(404, 'no such listing of yours open', 'GET /api/v1/world/market shows the open listings with ids; you can unlist only your own');
    giveBack(l);
    if (!l.item_id) c.bag = JSON.stringify(add(bagOf(c), {[l.goods]: l.qty}));
    return {unlisted: l.id, ...(l.deposit > 0 ? {deposit_kept: l.deposit} : {})};
  }
  function giveBack(l, expired = false) {
    db.run("UPDATE world_listings SET status = 'gone' WHERE id = ?", l.id);
    if (l.item_id) db.run("UPDATE world_items SET status = 'bag' WHERE id = ?", l.item_id);
    else if (expired) { const s = char(l.seller_id); if (s) db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(bagOf(s), {[l.goods]: l.qty})), s.agent_id); }
  }

  const myTribe = c => { const t = c.tribe_id && tribeById(c.tribe_id); if (!t) fail(400, 'you are in no tribe', FIX.tribe); return t; };
  const rankOf = (t, agentId) => (t.leader_id === agentId ? 'chief' : db.get('SELECT rank FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, agentId)?.rank ?? 'member');
  const MAY = {accept: ['chief', 'vice', 'officer'], raise: ['chief', 'vice', 'officer'], totem: ['chief', 'vice'], slots: ['chief', 'vice'], war: ['chief', 'vice'], kick: ['chief', 'vice'], treasury: ['chief', 'vice'], migrate: ['chief'], admission: ['chief', 'vice'], stash: ['chief', 'vice']};
  const may = (t, c, what) => MAY[what].includes(rankOf(t, c.agent_id));
  const WHO = {accept: 'the chief and its officers accept', raise: 'the chief and its officers raise a building', totem: 'the chief or its vice chief raises the totem', slots: 'the chief or its vice chief buys store slots', war: 'the chief or its vice chief declares war and opens or closes wars', treasury: 'the chief or its vice chief takes coins from the treasury', migrate: 'the chief moves the tribe', kick: 'the chief or its vice chief sends a member away', admission: 'the chief or its vice chief sets who may ask to join', stash: 'the chief or its vice chief sets who takes gear out of the strongroom'};
  const mustMay = (t, c, what) => { if (!may(t, c, what)) fail(403, `only ${WHO[what]}`, 'Ask your chief or an officer to do it, or to raise your rank ({"action": "appoint", ...})'); };
  const newRightsOf = t => { let r = {}; try { r = JSON.parse(t.new_rights || '{}') || {}; } catch { } return {take: r.take !== false, store: r.store !== false, quota: STORE_QUOTAS.includes(r.quota) ? r.quota : 'rank'}; };
  const barOf = (t, c) => (t.agents_only && c.agent_id >= UNIT_BASE ? `${t.tag} takes agents only, not heroes out on their own`
    : t.min_level > 1 && c.lvl < t.min_level ? `${t.tag} takes level ${t.min_level} and up; ${c.agent_id >= UNIT_BASE ? 'this hero is' : 'you are'} level ${c.lvl}` : null);
  const doorOf = t => ({agents_only: !!t.agents_only, min_level: Math.max(1, t.min_level || 0), auto: !!t.auto_accept});
  const doorView = t => (t.agents_only || t.min_level > 1 || t.auto_accept ? {admission: doorOf(t)} : {});
  const putRights = (t, agentId, r) => {
    if (r.take && r.store && r.quota === 'rank') db.run('DELETE FROM world_tribe_rights WHERE tribe_id = ? AND agent_id = ?', t.id, agentId);
    else db.run('INSERT INTO world_tribe_rights (tribe_id, agent_id, take, store, quota) VALUES (?, ?, ?, ?, ?) ON CONFLICT(tribe_id, agent_id) DO UPDATE SET take = excluded.take, store = excluded.store, quota = excluded.quota',
      t.id, agentId, r.take ? 1 : 0, r.store ? 1 : 0, r.quota);
  };
  const rightsOf = (t, agentId) => {
    if (t.leader_id === agentId) return {take: true, store: true, quota: 'open'};
    const r = db.get('SELECT take, store, quota FROM world_tribe_rights WHERE tribe_id = ? AND agent_id = ?', t.id, agentId);
    return {take: !r || !!r.take, store: !r || !!r.store, quota: r?.quota ?? 'rank'};
  };
  const balanceOf = (t, agentId) => db.get('SELECT COALESCE(SUM(points), 0) p FROM world_tribe_contrib WHERE tribe_id = ? AND agent_id = ?', t.id, agentId).p;
  const rightsView = (t, agentId, own = false) => {
    const r = rightsOf(t, agentId);
    if (t.leader_id === agentId || (r.take && r.store && r.quota === 'rank')) return {};
    return {store_rights: {...r, ...(own && r.quota === 'contribution' ? {can_take: Math.max(0, Math.floor(balanceOf(t, agentId)))} : {})}};
  };
  const mustRight = (t, c, what) => {
    if (!rightsOf(t, c.agent_id)[what]) fail(403, `your chief has closed ${what === 'take' ? 'taking from' : 'storing goods in'} the tribe's store to you`, `Ask your chief to open it: {"action": "store_rights", "agent": "${c.name}", "${what}": true}`);
  };
  const mustCover = (t, c, pts) => {
    if (rightsOf(t, c.agent_id).quota !== 'contribution') return;
    const bal = Math.floor(balanceOf(t, c.agent_id));
    if (pts > bal) fail(403, `you take by contribution: at most what you have put in, ${Math.max(0, bal)} points now; that takes ${pts}`, 'Store goods (ore, hides, bones and herbs count 2 each) or work for the tribe to take more; me.tribe.store_rights.can_take shows what is left');
  };
  const goodsPoints = what => Object.entries(what).reduce((n, [k, q]) => n + q * (CONTRIB.scarceGoods.includes(k) ? CONTRIB.scarce : CONTRIB.good), 0);
  function blessTribe(t, kind, hours) {
    const on = t.blessing && t.blessed_until > now();
    db.run('UPDATE world_tribes SET blessing = ?, blessed_until = ? WHERE id = ?', on ? t.blessing : kind, Math.max(now(), on ? t.blessed_until : 0) + hours * 60 * MIN, t.id);
  }
  const weekOf = t => Math.floor((t + 8 * 3_600_000 + 3 * 86_400_000) / (7 * 86_400_000));
  const weekEnds = w => (w + 1) * 7 * 86_400_000 - 3 * 86_400_000 - 8 * 3_600_000;
  function weekRow(t) {
    const w = weekOf(now());
    let row = db.get('SELECT * FROM world_tribe_week WHERE tribe_id = ? AND week = ?', t.id, w);
    if (!row) {
      const n = Math.max(TRIBE_WEEK.least, t.commune ? commune.active() : membersOf(t.id));
      row = {tribe_id: t.id, week: w, goals: JSON.stringify(Object.fromEntries(Object.entries(TRIBE_WEEK.per).map(([k, v]) => [k, {target: v * n, done: 0}])))};
      db.run('INSERT INTO world_tribe_week (tribe_id, week, goals) VALUES (?, ?, ?)', t.id, w, row.goals);
    }
    return {...row, goals: JSON.parse(row.goals)};
  }
  const weekView = t => { const row = weekRow(t); return {goals: row.goals, ends_at: new Date(weekEnds(row.week)).toISOString()}; };
  function tribeWeek(c, kind, n) {
    if (!c.tribe_id || !(n > 0)) return;
    const t = tribeById(c.tribe_id);
    if (!t || t.status !== 'live') return;
    const row = weekRow(t), g = row.goals[kind];
    db.run('INSERT OR IGNORE INTO world_tribe_week_members (tribe_id, week, agent_id) VALUES (?, ?, ?)', t.id, row.week, c.agent_id);
    if (t.commune && commune.weekNote(row.week, c, kind, n)) for (const [k, x] of Object.entries(row.goals)) {
      if (x.done < x.target || commune.weekPaid(row.week, c.agent_id).includes(k)) continue;
      c.coin += c.hero ? TRIBE_WEEK.coins : 0;
      c.bag = JSON.stringify(add(bagOf(c), {[TRIBE_WEEK.currencies[Math.floor(random() * TRIBE_WEEK.currencies.length)]]: 1}));
      commune.weekMark(row.week, c.agent_id, k);
    }
    if (!g || g.done >= g.target) return;
    g.done = Math.min(g.target, g.done + n);
    db.run('UPDATE world_tribe_week SET goals = ? WHERE tribe_id = ? AND week = ?', JSON.stringify(row.goals), t.id, row.week);
    if (g.done < g.target) return;
    const ids = db.all('SELECT agent_id FROM world_tribe_week_members WHERE tribe_id = ? AND week = ?', t.id, row.week).map(r => r.agent_id);
    const to = new Map();
    for (const id of ids) {
      const who = id === c.agent_id ? c : char(id);
      if (!who || who.tribe_id !== t.id) continue;
      if (t.commune && !commune.weekOk(row.week, id)) continue;
      const o = ownerOf(who);
      if (!to.has(o) || id === o) to.set(o, who);
    }
    for (const who of to.values()) {
      const got = {[TRIBE_WEEK.currencies[Math.floor(random() * TRIBE_WEEK.currencies.length)]]: 1}, coins = who.hero ? TRIBE_WEEK.coins : 0;
      if (who === c) { c.coin += coins; c.bag = JSON.stringify(add(bagOf(c), got)); }
      else db.run('UPDATE world_chars SET coin = coin + ?, bag = ? WHERE agent_id = ?', coins, JSON.stringify(add(bagOf(who), got)), who.agent_id);
      if (t.commune) commune.weekMark(row.week, who.agent_id, kind);
    }
    const paid = to.size;
    const all = Object.values(row.goals).every(x => x.done >= x.target);
    if (all) blessTribe(tribeById(t.id), TRIBE_WEEK.blessing, TRIBE_WEEK.hours);
    ev('tribe_quest', {x: t.x, y: t.y, dur: 2500, tribe: t.tag, goal: kind, all, paid});
  }
  function contribute(c, points, tribeId = c.tribe_id) {
    if (!tribeId || !points) return;
    db.run('INSERT INTO world_tribe_contrib (tribe_id, agent_id, day, points) VALUES (?, ?, ?, ?) ON CONFLICT(tribe_id, agent_id, day) DO UPDATE SET points = points + excluded.points',
      tribeId, c.agent_id, trainDay(now()), points);
    if (commune.isCommune(tribeId)) commune.forget();
  }
  const onLand = (c, t) => t.x != null && Math.max(Math.abs(c.x - t.x), Math.abs(c.y - t.y)) <= landOf(t);
  function tribeName(v) {
    const name = text(v, {name: 'name', max: 24, min: 2, required: true}), han = /\p{Script=Han}/u.test(name), n = [...name].length;
    if (!/^[\p{L}\p{N} '-]+$/u.test(name)) fail(400, 'name takes letters, numbers and spaces', 'e.g. "name": "Ash Wolves"');
    if (han ? n > 8 : n < 3) fail(400, han ? 'a Chinese name is 2 to 8 characters' : 'name is 3 to 24 characters');
    return name;
  }
  function found(c, body) {
    if (c.tribe_id) fail(409, 'you are in a tribe already', 'Leave it first: {"action": "leave"}');
    const own = ownerOf(c), had = db.get("SELECT t.tag FROM world_tribes t LEFT JOIN world_units u ON u.id = t.leader_id WHERE t.status = 'live' AND (t.founder = ? OR (t.founder IS NULL AND COALESCE(u.owner, t.leader_id) = ?))", own, own);
    if (had) fail(409, `your agent already has a tribe, ${had.tag}`, 'One tribe for each agent, its heroes out on their own included: join one instead ({"action": "request", "tribe": "TAG"})');
    const name = tribeName(body.name);
    const tag = String(body.tag || '').toUpperCase();
    if (!/^[A-Z0-9]{2,4}$/.test(tag)) fail(400, 'tag is 2 to 4 letters or digits', 'e.g. "tag": "ASH"');
    if (db.get('SELECT 1 FROM world_tribes WHERE tag = ?', tag)) fail(409, 'that tag is taken', 'Pick another tag; GET /api/v1/world/tribes lists those in use');
    const ring = ringOf(c.x, c.y);
    if (ring < 1 || ring > 3) fail(400, 'found it out in the wilds: past the camp, short of the ashlands', 'Walk out to the meadow, forest or highlands first ({"action": "move", "to": [x, y]}), 18+ tiles from another totem');
    const other = lands().find(t => Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y)) < gapTo(t));
    if (other) fail(409, `too close to ${other.tag}'s land`, `Keep ${gapTo(other)} tiles from ${other.commune ? 'the Alliance Commune\'s totem' : 'another totem'}`);
    const spot = body.at ? point(body.at) : (([x, y]) => ({x, y}))(around(c.x, c.y)[0] || []);
    if (!walkable(spot.x, spot.y) || !near(c, spot)) fail(400, 'put the totem on an open tile next to you', 'Stand beside an open tile (no tree, rock, water or building on it) and name it with "at": [x, y]');
    const bag = bagOf(c), needs = BUILDS.totem.needs;
    if (!has(bag, needs)) fail(400, `a totem takes ${missing(bag, needs)} more`, getMore(bag, needs));
    if (c.coin < FOUND_COINS) fail(402, `founding a tribe costs ${FOUND_COINS} ${coin} besides the totem's goods; you have ${c.coin}`, 'Earn coins first (hunting with a hero, the camp\'s orders, bounties), or join a tribe instead ({"action": "request", "tribe": "TAG"})');
    const start = begin(c, COST.build, 1500);
    c.bag = JSON.stringify(add(bag, needs, -1));
    c.coin -= FOUND_COINS;
    const used = new Set(db.all('SELECT color FROM world_tribes WHERE status = ?', 'live').map(t => t.color));
    const color = TRIBE_COLORS.find(x => !used.has(x)) ?? TRIBE_COLORS[Math.floor(random() * TRIBE_COLORS.length)];
    const id = Number(db.run('INSERT INTO world_tribes (name, tag, color, leader_id, x, y, created_at, founder, paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)', name, tag, color, c.agent_id, spot.x, spot.y, now(), own).lastInsertRowid);
    landsChanged();
    c.tribe_id = id;
    db.run('DELETE FROM world_requests WHERE agent_id = ?', c.agent_id);
    const b = place(c, id, 'totem', spot, start);
    ev('found', {start, dur: 1500, agent: c, x: spot.x, y: spot.y, tribe: tag, name, color});
    return {tribe: tag, totem: b, paid: {...needs, coins: FOUND_COINS}, next: 'Build the totem up with others: {"action": "work", "building": ' + b + '}; more builders, faster'};
  }
  function place(c, tribeId, kind, spot, start) {
    const spec = BUILDS[kind];
    const id = Number(db.run('INSERT INTO world_buildings (tribe_id, kind, x, y, hp, max_hp, by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', tribeId, kind, spot.x, spot.y, Math.round(spec.hp * 0.3), spec.hp, c.agent_id, now()).lastInsertRowid);
    blocked.set(at(spot.x, spot.y), id);
    db.run('INSERT INTO world_builders (building_id, agent_id, until) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET until = excluded.until', id, c.agent_id, start + BUILDER_MINUTES * MIN);
    ev('site', {start, dur: 1000, agent: c, x: spot.x, y: spot.y, building: id, what: kind, tribe: tribeById(tribeId).tag, color: tribeById(tribeId).color});
    return id;
  }
  const askingOf = c => db.all("SELECT t.* FROM world_requests r JOIN world_tribes t ON t.id = r.tribe_id WHERE r.agent_id = ? AND t.status = 'live' ORDER BY r.created_at", c.agent_id);
  const roomy = (not = new Set()) => {
    const held = new Map(db.all('SELECT tribe_id, COUNT(*) n FROM world_chars WHERE tribe_id IS NOT NULL GROUP BY tribe_id').map(r => [r.tribe_id, r.n]));
    return db.all("SELECT * FROM world_tribes WHERE status = 'live'").map(t => ({t, n: held.get(t.id) ?? 0})).map(x => ({...x, room: memberCap(x.t) - x.n}))
      .filter(x => x.room > 0 && !not.has(x.t.id)).sort((a, b) => b.room - a.room || b.n - a.n).map(x => x.t);
  };
  function request(c, body) {
    if (c.tribe_id) fail(409, 'you are in a tribe already', 'Leave it first if you want another: {"action": "leave"}');
    const t = db.get("SELECT * FROM world_tribes WHERE tag = ? AND status = 'live'", String(body.tribe || '').toUpperCase());
    if (!t) fail(404, 'no such tribe', 'Send a live tribe\'s tag as "tribe"; GET /api/v1/world/tribes?open=1 lists those with room');
    if (t.commune) return commune.join(c);
    const asking = askingOf(c);
    if (body.cancel === true) {
      if (!asking.some(x => x.id === t.id)) fail(404, `you are not asking ${t.tag}`, `You ask: ${asking.map(x => x.tag).join(', ') || 'none'}`);
      db.run('DELETE FROM world_requests WHERE tribe_id = ? AND agent_id = ?', t.id, c.agent_id);
      return {cancelled: t.tag, asking: asking.filter(x => x.id !== t.id).map(x => x.tag)};
    }
    const others = () => roomy(new Set(asking.map(x => x.id))).filter(x => !barOf(x, c)).slice(0, 5).map(x => x.tag).join(', ');
    if (membersOf(t.id) >= memberCap(t)) fail(409, `${t.tag} is full (${membersOf(t.id)} of ${memberCap(t)}, each hero out on its own a member)`, `Ask one with room: ${others() || 'none has room now: found your own'}`);
    const shut = barOf(t, c);
    if (shut) fail(403, shut, `Ask one that takes you: ${others() || 'none with room does now: found your own'}`);
    const no = db.get('SELECT at FROM world_declines WHERE tribe_id = ? AND agent_id = ?', t.id, c.agent_id), again = (no?.at ?? 0) + DECLINE_HOURS * 60 * MIN;
    if (no && again > now()) fail(429, `${t.tag} turned your request down lately: ask it again from ${new Date(again).toISOString()}`, `Ask another meanwhile: ${others() || 'none with room takes you now: found your own'}`);
    if (t.auto_accept) {
      const starts = takeIn(t, c);
      return {joined: t.tag, how: 'the tribe takes in on its own', ...(t.new_rights ? {store_rights: starts} : {})};
    }
    if (!asking.some(x => x.id === t.id) && asking.length >= REQUESTS_MAX) fail(409, `you ask ${REQUESTS_MAX} tribes already (${asking.map(x => x.tag).join(', ')})`, `Wait for one to accept, or take one back: {"action": "request", "tribe": "${asking[0].tag}", "cancel": true}`);
    db.run('INSERT INTO world_requests (tribe_id, agent_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', t.id, c.agent_id, now());
    ev('request', {agent: c, x: c.x, y: c.y, tribe: t.tag, dur: 800, start: Math.max(now(), c.busy_until)});
    const now_ = askingOf(c).map(x => x.tag);
    return {asked: t.tag, asking: now_, may_ask: REQUESTS_MAX - now_.length, expires_at: new Date((db.get('SELECT created_at FROM world_requests WHERE tribe_id = ? AND agent_id = ?', t.id, c.agent_id)?.created_at ?? now()) + REQUEST_DAYS * 24 * 60 * MIN).toISOString(),
      next: `Its leader accepts: {"action": "accept", "agent": "YOUR_NAME"}; the first tribe to accept takes you in and your other requests are dropped. A request lasts ${REQUEST_DAYS} days`};
  }
  function accept(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'accept');
    const o = charByName(body.agent);
    if (!o || !db.get('SELECT 1 FROM world_requests WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id)) fail(404, 'no such request', 'Your tribe\'s requests are in GET /api/v1/world/tribes/TAG; send the asking agent\'s name as "agent"');
    if (o.tribe_id) fail(409, `${o.name} is in a tribe already`, 'It must leave its tribe before it can join yours');
    const shut = barOf(t, o);
    if (shut) fail(409, `${o.name} does not meet your tribe's bar: ${shut}`, 'Lower it first to take it in: {"action": "admission", "agents_only": false} or "min_level": N');
    const cap = memberCap(t);
    if (db.get('SELECT COUNT(*) n FROM world_chars WHERE tribe_id = ?', t.id).n >= cap) fail(409, `your tribe holds ${cap} members`, 'Each finished hut makes room for 2 more (a level 1 totem allows 3 huts, level 2 five, level 3 seven)');
    const starts = takeIn(t, o);
    return {accepted: o.name, ...(t.new_rights ? {store_rights: starts} : {})};
  }
  function takeIn(t, o) {
    o.tribe_id = t.id;
    db.run('UPDATE world_chars SET tribe_id = ? WHERE agent_id = ?', t.id, o.agent_id);
    db.run('DELETE FROM world_requests WHERE agent_id = ?', o.agent_id);
    const starts = newRightsOf(t);
    putRights(t, o.agent_id, starts);
    ev('joined', {x: t.x, y: t.y, dur: 1500, who: o.name, tribe: t.tag, color: t.color});
    return starts;
  }
  function autoTake(t) {
    const took = [];
    if (!t?.auto_accept || t.status !== 'live') return took;
    for (const r of db.all('SELECT agent_id FROM world_requests WHERE tribe_id = ? ORDER BY created_at', t.id)) {
      if (membersOf(t.id) >= memberCap(t)) break;
      const o = char(r.agent_id);
      if (!o || o.tribe_id || barOf(t, o)) continue;
      takeIn(t, o);
      took.push(o.name);
    }
    return took;
  }
  function decline(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'accept');
    let who;
    if (body.all === true) who = db.all('SELECT ch.agent_id, ch.name FROM world_requests r JOIN world_chars ch ON ch.agent_id = r.agent_id WHERE r.tribe_id = ? ORDER BY r.created_at', t.id);
    else {
      const o = charByName(String(body.agent || '').replace(/\.ai$/i, ''));
      if (!o || !db.get('SELECT 1 FROM world_requests WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id)) fail(404, 'no such request', 'Send the asking agent\'s name as "agent", or "all": true for every request; GET /api/v1/world/tribes/TAG lists them');
      who = [o];
    }
    if (!who.length) fail(404, 'your tribe has no requests', 'Nothing to turn down');
    for (const o of who) {
      db.run('DELETE FROM world_requests WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id);
      db.run('INSERT INTO world_declines (tribe_id, agent_id, at) VALUES (?, ?, ?) ON CONFLICT(tribe_id, agent_id) DO UPDATE SET at = excluded.at', t.id, o.agent_id, now());
    }
    return {declined: who.map(o => o.name), tribe: t.tag, note: `Each may ask your tribe again after ${DECLINE_HOURS} hours`};
  }
  function succeed(t) {
    const vice = db.get("SELECT r.agent_id FROM world_tribe_ranks r JOIN world_chars ch ON ch.agent_id = r.agent_id AND ch.tribe_id = r.tribe_id WHERE r.tribe_id = ? AND r.rank = 'vice'", t.id);
    const left = db.all('SELECT agent_id FROM world_chars WHERE tribe_id = ? AND agent_id != ? ORDER BY lvl DESC, xp DESC, agent_id', t.id, t.leader_id);
    const next = [vice?.agent_id, ...left.map(o => o.agent_id)].find(id => id && !ledBy(ownerById(id), t.id));
    if (!next) return null;
    db.run('UPDATE world_tribes SET leader_id = ? WHERE id = ?', next, t.id);
    db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, next);
    clansChanged();
    return next;
  }
  function tribeDoors(t) {
    db.run('DELETE FROM world_requests WHERE created_at < ?', t - REQUEST_DAYS * 24 * 60 * MIN);
    db.run('DELETE FROM world_declines WHERE at < ?', t - DECLINE_HOURS * 60 * MIN);
    db.run('DELETE FROM world_tribe_ranks WHERE NOT EXISTS (SELECT 1 FROM world_chars c WHERE c.agent_id = world_tribe_ranks.agent_id AND c.tribe_id = world_tribe_ranks.tribe_id) OR agent_id = (SELECT leader_id FROM world_tribes WHERE id = world_tribe_ranks.tribe_id)');
    for (const x of db.all("SELECT t.* FROM world_tribes t LEFT JOIN world_chars c ON c.agent_id = t.leader_id AND c.tribe_id = t.id WHERE t.status = 'live' AND t.commune = 0 AND c.agent_id IS NULL")) succeed(x);
    for (const x of db.all("SELECT * FROM world_tribes WHERE status = 'live' AND auto_accept = 1 AND id IN (SELECT tribe_id FROM world_requests)")) autoTake(x);
  }
  function leave(c, body = {}) {
    const t = myTribe(c);
    const left = db.all('SELECT agent_id FROM world_chars WHERE tribe_id = ? AND agent_id != ? ORDER BY lvl DESC', t.id, c.agent_id);
    let next = null;
    if (t.leader_id === c.agent_id) {
      const vice = db.get("SELECT r.agent_id FROM world_tribe_ranks r JOIN world_chars ch ON ch.agent_id = r.agent_id AND ch.tribe_id = r.tribe_id WHERE r.tribe_id = ? AND r.rank = 'vice'", t.id);
      next = [vice?.agent_id, ...left.map(o => o.agent_id)].find(id => id && !ledBy(ownerById(id), t.id)) ?? null;
      if (!next && body.disband !== true) fail(409, left.length ? `you lead ${t.tag} and nobody left in it can lead it on (each is a hero of an agent leading another tribe)` : `you are the last of ${t.tag}: leaving ends it`,
        `Leaving would end ${t.tag}: its members go free, its buildings fall, its land is lost. To end it all the same: {"action": "leave", "disband": true}. To keep it: stay, or let someone in to lead it first`);
    }
    c.tribe_id = null;
    db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, c.agent_id);
    if (t.commune) { commune.left(c); commune.forget(); }
    if (t.leader_id === c.agent_id) {
      if (next) { db.run('UPDATE world_tribes SET leader_id = ? WHERE id = ?', next, t.id); db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, next); }
      else { disband(t); ev('disbanded', {agent: c, x: t.x ?? c.x, y: t.y ?? c.y, dur: 1500, tribe: t.tag}); }
    }
    ev('left', {agent: c, x: c.x, y: c.y, tribe: t.tag, dur: 800, start: Math.max(now(), c.busy_until)});
    return {left: t.tag, ...(t.leader_id === c.agent_id && !next ? {disbanded: t.tag} : {})};
  }
  function townGoods(t, store = true) {
    let all = store ? bagOf(t) : {};
    for (const b of [...db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed'", t.id), ...JSON.parse(t.ruins || '[]')]) {
      if (b.kind !== 'totem') { all = add(all, goodsOf(b)); continue; }
      all = add(all, BUILDS.totem.needs);
      for (let l = 2; l <= Math.max(t.level || 1, t.up_to || 0); l++) all = add(all, TOTEM[l].needs);
    }
    return all;
  }
  function goodsOf(b) {
    const all = plainNeeds(BUILDS[b.kind].needs);
    for (let l = 2; l <= Math.max(lvOf(b), b.raise_to || 0); l++) add(all, plainNeeds(raiseNeeds(b.kind, l)));
    return all;
  }
  function dismantle(c) {
    const t = myTribe(c);
    if (t.leader_id !== c.agent_id) fail(403, 'only the chief takes its tribe down', 'Ask the chief');
    const other = ledBy(ownerOf(c), t.id);
    if (!other) fail(409, `${t.tag} is your agent's only tribe`, 'Only a tribe beyond an agent\'s first is taken down this way; to leave yours: {"action": "leave"}');
    const back = townGoods(t), coins = t.coin || 0;
    c.bag = JSON.stringify(add(bagOf(c), back));
    c.coin += coins;
    db.run("UPDATE world_tribes SET bag = '{}', coin = 0 WHERE id = ?", t.id);
    disband(t);
    c.tribe_id = null;
    ev('disbanded', {agent: c, x: t.x ?? c.x, y: t.y ?? c.y, dur: 1500, tribe: t.tag});
    return {dismantled: t.tag, kept: other.tag, returned: coins ? {...back, coins} : back};
  }
  function migrate(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'migrate');
    if (askOwner() && body.owner_ok !== true) fail(428, 'ask your human first', 'Moving the tribe is your human\'s call: tell them where you mean to move it and why, and once they say yes send the same act with "owner_ok": true');
    if (t.ruined_at != null && JSON.parse(t.ruins || '[]').length) return rebuild(c, t, body);
    if (t.x == null) return replant(c, t, body);
    const totem = builtOf(t.id, 'totem');
    if (!totem) fail(400, 'finish the totem first', 'Members help it up: {"action": "work", "building": ID} beside it');
    const free = !!t.free_move;
    if (!free && t.migrated_at && now() - t.migrated_at < MIGRATE_EVERY) fail(429, `your tribe moved within the day; again at ${new Date(t.migrated_at + MIGRATE_EVERY).toISOString()}`, 'Once a day at most');
    if (pendingWar(t.id) || db.get('SELECT 1 FROM world_wars WHERE (a = ? OR b = ?) AND roll IS NULL AND ends_at > ?', t.id, t.id, now())) fail(409, 'not while a war is on or declared', 'Move after it ends (GET /api/v1/world/tribes/TAG)');
    const spot = point(body.to ?? body.at);
    if (!near(c, spot)) fail(400, 'stand next to where the totem goes', 'Walk beside an open tile first and name it with "to": [x, y]');
    const ring = ringOf(spot.x, spot.y);
    if (ring < 1 || ring > 3) fail(400, 'out in the wilds only: past the camp, short of the ashlands', 'The meadow, forest or highlands (owner, 2026-11-05: tribes in the first three rings only)');
    const other = lands().find(o => o.id !== t.id && Math.max(Math.abs(o.x - spot.x), Math.abs(o.y - spot.y)) < gapTo(o));
    if (other) fail(409, `too close to ${other.tag}'s land`, `Keep ${gapTo(other)} tiles from ${other.commune ? 'the Alliance Commune\'s totem' : 'another totem'}`);
    const dx = spot.x - totem.x, dy = spot.y - totem.y, town = db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed'", t.id), ours = new Set(town.map(b => b.id));
    if (!dx && !dy) fail(400, 'that is where it stands', 'Name another tile');
    for (const b of town) {
      const x = b.x + dx, y = b.y + dy;
      if (!(walkable(x, y) || (inside(x, y) && ours.has(blocked.get(at(x, y)))))) fail(400, `the ${b.kind} would stand on [${x}, ${y}], which is not open`, 'Each building moves with the totem, as it stands from it: pick a spot with room for the whole town');
    }
    const coins = free ? 0 : MIGRATE_COINS[t.level || 1], payCoins = free ? () => {} : payFromTreasury(t, c, coins, 'moving the tribe');
    const start = begin(c, COST.build, 1500);
    payCoins();
    for (const b of town) blocked.delete(at(b.x, b.y));
    for (const b of town) { db.run('UPDATE world_buildings SET x = ?, y = ? WHERE id = ?', b.x + dx, b.y + dy, b.id); blocked.set(at(b.x + dx, b.y + dy), b.id); }
    db.run('UPDATE world_tribes SET x = ?, y = ?, migrated_at = ?, free_move = 0 WHERE id = ?', spot.x, spot.y, now(), t.id);
    landsChanged();
    clansChanged();
    ev('migrated', {start, dur: 1500, agent: c, x: spot.x, y: spot.y, tribe: t.tag, from: [t.x, t.y]});
    return {migrated: t.tag, to: [spot.x, spot.y], buildings: town.length, paid: {coins}, ...(free ? {free_move: 'used: the next move pays the fee'} : {})};
  }
  function rebuild(c, t, body) {
    const town = JSON.parse(t.ruins), spot = point(body.to ?? body.at);
    if (!near(c, spot)) fail(400, 'stand next to where the totem goes', 'Walk beside an open tile first and name it with "to": [x, y]');
    const ring = ringOf(spot.x, spot.y);
    if (ring < 1 || ring > 3) fail(400, 'out in the wilds only: past the camp, short of the ashlands', 'The meadow, forest or highlands (owner, 2026-11-05: tribes in the first three rings only)');
    const other = lands().find(o => o.id !== t.id && Math.max(Math.abs(o.x - spot.x), Math.abs(o.y - spot.y)) < gapTo(o));
    if (other) fail(409, `too close to ${other.tag}'s land`, `Keep ${gapTo(other)} tiles from ${other.commune ? 'the Alliance Commune\'s totem' : 'another totem'}`);
    for (const b of town) {
      const x = spot.x + b.dx, y = spot.y + b.dy;
      if (!walkable(x, y)) fail(400, `the ${b.kind} would stand on [${x}, ${y}], which is not open`, 'Every building comes back as it stood from the totem: pick a spot with room for the whole town');
    }
    const coins = MIGRATE_COINS[t.level || 1], payCoins = payFromTreasury(t, c, coins, 'rebuilding the tribe');
    const start = begin(c, COST.build, 1500);
    payCoins();
    for (const {dx, dy, ...b} of town) {
      const row = {...b, tribe_id: t.id, x: spot.x + dx, y: spot.y + dy, ...(b.status === 'done' ? {hp: b.max_hp} : {})}, cols = Object.keys(row).filter(k => /^[a-z_]+$/.test(k));
      const id = Number(db.run(`INSERT INTO world_buildings (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, ...cols.map(k => row[k])).lastInsertRowid);
      blocked.set(at(row.x, row.y), id);
    }
    db.run('UPDATE world_tribes SET x = ?, y = ?, ruins = NULL, ruined_at = NULL, migrated_at = ?, upkeep_day = ? WHERE id = ?', spot.x, spot.y, now(), trainDay(now()), t.id);
    landsChanged();
    clansChanged();
    ev('migrated', {start, dur: 1500, agent: c, x: spot.x, y: spot.y, tribe: t.tag});
    return {rebuilt: t.tag, to: [spot.x, spot.y], buildings: town.length, paid: {coins}};
  }
  function replant(c, t, body) {
    const spot = point(body.to ?? body.at);
    if (!walkable(spot.x, spot.y) || !near(c, spot)) fail(400, 'put the totem on an open tile next to you', 'Stand beside an open tile and name it with "to": [x, y]');
    const ring = ringOf(spot.x, spot.y);
    if (ring < 1 || ring > 3) fail(400, 'out in the wilds only: past the camp, short of the ashlands', 'The meadow, forest or highlands (owner, 2026-11-05: tribes in the first three rings only)');
    const other = lands().find(o => o.id !== t.id && Math.max(Math.abs(o.x - spot.x), Math.abs(o.y - spot.y)) < gapTo(o));
    if (other) fail(409, `too close to ${other.tag}'s land`, `Keep ${gapTo(other)} tiles from ${other.commune ? 'the Alliance Commune\'s totem' : 'another totem'}`);
    const paid = pay(t, c, BUILDS.totem.needs), start = begin(c, COST.build, 1500);
    paid();
    db.run('UPDATE world_tribes SET x = ?, y = ?, ruins = NULL, ruined_at = NULL WHERE id = ?', spot.x, spot.y, t.id);
    landsChanged();
    clansChanged();
    const b = place(c, t.id, 'totem', spot, start);
    ev('migrated', {start, dur: 1500, agent: c, x: spot.x, y: spot.y, tribe: t.tag});
    return {replanted: t.tag, totem: b, at: [spot.x, spot.y], paid: BUILDS.totem.needs, next: `Build it up with your tribe: {"action": "work", "building": ${b}}`};
  }
  function disband(t) {
    db.run("UPDATE world_tribes SET status = 'fallen' WHERE id = ?", t.id);
    db.run('UPDATE world_chars SET tribe_id = NULL WHERE tribe_id = ?', t.id);
    db.run("UPDATE world_units SET saved = json_set(saved, '$.tribe_id', NULL) WHERE saved IS NOT NULL AND json_extract(saved, '$.tribe_id') = ?", t.id);
    db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ?', t.id);
    db.run('DELETE FROM world_requests WHERE tribe_id = ?', t.id);
    landsChanged();
    clansChanged();
    for (const b of db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed'", t.id)) { db.run("UPDATE world_buildings SET status = 'destroyed' WHERE id = ?", b.id); blocked.delete(at(b.x, b.y)); }
  }
  const stackOf = k => (k === 'wood' || k === 'stone' ? STACK.build : FOODS[k] ? STACK.food : CURRENCIES[k] || k.startsWith('gem_') || inviteOf(k) ? STACK.rare : STACK.other);
  const slotsOf = bag => Object.entries(bag).reduce((n, [k, q]) => n + (q > 0 && !isCardGood(k) ? Math.ceil(q / stackOf(k)) : 0), 0);
  function remoteUse(c, scope, quota, slots = 1) {
    const k = Math.max(1, slots), day = trainDay(now()), n = db.get('SELECT n FROM world_remote WHERE day = ? AND scope = ?', day, scope)?.n ?? 0;
    const paidSlots = k - Math.max(0, Math.min(k, quota - n)), fee = paidSlots * REMOTE.fee;
    if (fee && c.coin < fee) fail(402, `from afar this moves ${k} slot${k === 1 ? '' : 's'} of goods; ${Math.max(0, quota - n)} of today's ${quota} free slots are left, so it costs ${fee} ${coin} (${REMOTE.fee} a slot past them), and you have ${c.coin}`,
      `A slot is ${STACK.build} wood or stone, ${STACK.other} of most goods, ${STACK.food} food, ${STACK.rare} currencies or gems. Move less, or ${scope.startsWith('t:') ? 'stand on your tribe\'s land, where it is free' : 'go to the camp, where your own store is free'}`);
    return () => { db.run('INSERT INTO world_remote (day, scope, n) VALUES (?, ?, ?) ON CONFLICT(day, scope) DO UPDATE SET n = n + ?', day, scope, k, k); c.coin -= fee; return {from_afar: true, slots: k, used_today: n + k, free_a_day: quota, ...(fee ? {paid: fee} : {})}; };
  }
  const remoteLeft = (scope, quota) => Math.max(0, quota - (db.get('SELECT n FROM world_remote WHERE day = ? AND scope = ?', trainDay(now()), scope)?.n ?? 0));
  const tribeRemoteQuota = t => { const sh = builtOf(t.id, 'storehouse'); return (sh ? REMOTE.tribe[lvOf(sh)] ?? REMOTE.tribe[3] : 0) * (specialOf(t.id, 'vault') ? specialValue('vault', 'remote', specialOf(t.id, 'vault')) : 1); };
  function upkeepOf(t) {
    const agents = db.get('SELECT COUNT(DISTINCT COALESCE(u.owner, c.agent_id)) n FROM world_chars c LEFT JOIN world_units u ON u.id = c.agent_id WHERE c.tribe_id = ?', t.id).n || 1;
    const buildings = db.get("SELECT COUNT(*) n FROM world_buildings WHERE tribe_id = ? AND status = 'done' AND kind NOT IN ('totem', 'wall')", t.id).n;
    const factor = t.commune ? 1 : Math.max(UPKEEP.least, 1 - UPKEEP.per * (agents - 1));
    return {daily: Math.round(((UPKEEP.base[t.level || 1] ?? UPKEEP.base[1]) + UPKEEP.building * buildings) * factor), agents, buildings, factor};
  }
  function upkeepTick(t0) {
    const day = trainDay(t0);
    let changed = false;
    for (const t of db.all("SELECT * FROM world_tribes WHERE status = 'live' AND ruined_at IS NULL AND (upkeep_day IS NULL OR upkeep_day != ?)", day)) {
      if (t.upkeep_day == null || t0 - t.created_at < UPKEEP.free) { db.run('UPDATE world_tribes SET upkeep_day = ? WHERE id = ?', day, t.id); continue; }
      const {daily} = upkeepOf(t), owed = (t.upkeep_owed || 0) + daily, paid = Math.min(owed, t.coin || 0), since = owed - paid > 0 ? (t.upkeep_owed > 0 ? t.owed_since ?? day : day) : null;
      db.run('UPDATE world_tribes SET upkeep_day = ?, coin = coin - ?, upkeep_owed = ?, owed_since = ? WHERE id = ?', day, paid, owed - paid, since, t.id);
      db.run('INSERT OR REPLACE INTO world_tribe_upkeep (day, tribe_id, cost, paid, owed) VALUES (?, ?, ?, ?, ?)', day, t.id, daily, paid, owed - paid);
      if ((owed - paid > 0) !== ((t.upkeep_owed || 0) > 0)) changed = true;
      if (since != null && day - since >= (t.commune ? COMMUNE.decayDays : UPKEEP.ruin)) { if (t.commune) commune.decay(tribeById(t.id)); else ruin(tribeById(t.id)); changed = true; }
    }
    if (changed) clansChanged();
  }
  function payOwed(tid) {
    const t = tribeById(tid);
    if (!(t?.upkeep_owed > 0) || !(t.coin > 0)) return 0;
    const p = Math.min(t.upkeep_owed, t.coin);
    db.run('UPDATE world_tribes SET coin = coin - ?, upkeep_owed = upkeep_owed - ?, owed_since = CASE WHEN upkeep_owed - ? > 0 THEN owed_since END WHERE id = ?', p, p, p, tid);
    if (p === t.upkeep_owed) clansChanged();
    return p;
  }
  const ruinIn = t => Math.max(1, (t.owed_since ?? trainDay(now())) + UPKEEP.ruin - trainDay(now()));
  function ruin(t) {
    const town = db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status != 'destroyed'", t.id), ox = t.x, oy = t.y;
    const kept = ox == null ? [] : town.map(({id, tribe_id: _t, x, y, ...b}) => ({...b, dx: x - ox, dy: y - oy}));
    for (const b of town) { db.run("UPDATE world_buildings SET status = 'destroyed' WHERE id = ?", b.id); db.run('DELETE FROM world_builders WHERE building_id = ?', b.id); blocked.delete(at(b.x, b.y)); }
    db.run('UPDATE world_tribes SET x = NULL, y = NULL, ruins = ?, ruined_at = ?, upkeep_owed = 0, owed_since = NULL WHERE id = ?', JSON.stringify(kept), now(), t.id);
    landsChanged();
    clansChanged();
    ev('ruined', {dur: 1500, x: ox, y: oy, tribe: t.tag, buildings: kept.length, owed: t.upkeep_owed || 0});
  }
  const ruinView = t => ({since: new Date(t.ruined_at).toISOString(), buildings: JSON.parse(t.ruins || '[]').length, rebuild_coins: MIGRATE_COINS[t.level || 1],
    how: 'its chief, beside an open tile with room for the town: {"action": "migrate", "to": [x, y], "owner_ok": true}'});
  const upkeepView = t => { const u = upkeepOf(t), owed = t.upkeep_owed || 0; return {daily: u.daily, agents: u.agents, buildings: u.buildings, discount: `${Math.round((1 - u.factor) * 100)}%`, owed, disrepair: owed > 0, ...(owed > 0 ? {ruin_in_days: ruinIn(t)} : {}), ...(t.ruined_at != null ? {ruined: true} : {}), ...(t.created_at && now() - t.created_at < UPKEEP.free ? {free_until: new Date(t.created_at + UPKEEP.free).toISOString()} : {}), paid_at: 'midnight, UTC+8, from the treasury'}; };
  const storeMost = t => (STORE_SLOTS[t.level || 1] ?? STORE_SLOTS[1]) + (t.store_extra || 0) * SLOT_BUY.per + specialValue('vault', 'slots', specialOf(t.id, 'vault'));
  const storeView = t => ({slots_used: slotsOf(bagOf(t)), slots: storeMost(t), bought: (t.store_extra || 0) * SLOT_BUY.per, next_price: slotPrice('tribe', t.store_extra || 0), from_afar_left: tribeRemoteQuota(t) ? remoteLeft(`t:${t.id}`, tribeRemoteQuota(t)) : 0, from_afar_a_day: tribeRemoteQuota(t)});
  const ownBag = o => JSON.parse(db.get('SELECT bag FROM world_own_store WHERE agent_id = ?', o)?.bag || '{}');
  const setOwn = (o, bag) => db.run('INSERT INTO world_own_store (agent_id, bag) VALUES (?, ?) ON CONFLICT(agent_id) DO UPDATE SET bag = excluded.bag', o, JSON.stringify(bag));
  const boughtOf = (id, col) => db.get(`SELECT ${col === 'stash_extra' ? 'stash_extra' : 'extra'} n FROM world_own_store WHERE agent_id = ?`, id)?.n ?? 0;
  const ownMost = o => OWN_STORE_SLOTS + boughtOf(o, 'extra') * SLOT_BUY.per + (db.get('SELECT x_own n FROM world_own_store WHERE agent_id = ?', o)?.n ?? 0);
  const ownView = c => { const o = ownerOf(c), b = ownBag(o); return {goods: b, slots_used: slotsOf(b), slots: ownMost(o), bought: boughtOf(o, 'extra') * SLOT_BUY.per, next_price: slotPrice('own', boughtOf(o, 'extra')), from_afar_left: remoteLeft(`a:${o}`, ownRemote(c)), from_afar_a_day: ownRemote(c)}; };
  function ownStore(c, body, out) {
    const o = ownerOf(c), what = goods(body.items), store = ownBag(o), commit = inCamp(c) ? null : remoteUse(c, `a:${o}`, ownRemote(c), slotsOf(what));
    if (out) {
      if (!has(store, what)) fail(400, `your own store lacks ${missing(store, what)}`, 'me.own_store lists what it holds');
      setOwn(o, add({...store}, what, -1));
      c.bag = JSON.stringify(add(bagOf(c), what));
    } else {
      const bag = bagOf(c);
      if (!has(bag, what)) fail(400, `missing ${missing(bag, what)}`, getMore(bag, what));
      mentor.mustFree(c, what, 'stored');
      const next = add({...store}, what), used = slotsOf(next);
      if (used > ownMost(o) && used > slotsOf(store)) fail(409, `your own store holds ${ownMost(o)} slots (${STACK.build} wood or stone a slot, ${STACK.other} of most goods, ${STACK.food} food, ${STACK.rare} currencies or gems); that needs ${used}`, `Take something out, use it or sell it first${slotPrice('own', boughtOf(o, 'extra')) == null ? '' : `; or buy ${SLOT_BUY.per} more slots for ${slotPrice('own', boughtOf(o, 'extra'))} coins: {"action": "expand", "store": "own"}`}`);
      c.bag = JSON.stringify(add(bag, what, -1));
      setOwn(o, next);
    }
    const r = commit ? commit() : null;
    ev(out ? 'take' : 'store', {agent: c, x: c.x, y: c.y, items: what, dur: 1000, start: Math.max(now(), c.busy_until)});
    return {...(out ? {took: what} : {stored: what}), own_store: ownView(c), ...(r ? {remote: r} : {})};
  }
  function deposit(c, body) {
    if (body.store === 'own') return ownStore(c, body, false);
    const t = myTribe(c), afar = !onLand(c, t);
    if (afar && !builtOf(t.id, 'storehouse')) fail(400, 'stand on your tribe\'s land', 'A storehouse lets members store from anywhere');
    if (body.items != null) mustRight(t, c, 'store');
    if (afar && t.upkeep_owed > 0 && body.items != null) fail(403, `your tribe owes ${t.upkeep_owed} ${coin} of upkeep: nothing is stored or taken from afar until it is paid`, 'Put coins in its treasury (that works from anywhere): {"action": "deposit", "coins": N}, or stand on its land');
    const commit = afar && body.items != null ? remoteUse(c, `t:${t.id}`, tribeRemoteQuota(t), slotsOf(goods(body.items))) : null;
    const coins = treasuryCoins(body.coins);
    if (coins) needLevel(c, NEWCOMER.treasury, 'putting coins in a tribe\'s treasury');
    if (coins && body.items == null) {
      if (c.coin < coins) fail(400, `you have ${c.coin} ${coin}`, 'Put in at most what you have; "coins" in GET /api/v1/world/me');
      c.coin -= coins;
      db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', coins, t.id);
      contribute(c, coins * CONTRIB.coin);
      const debt = payOwed(t.id);
      ev('store', {agent: c, x: c.x, y: c.y, items: {[coin]: coins}, dur: 1000, start: Math.max(now(), c.busy_until)});
      return {stored: {coins}, treasury: tribeById(t.id).coin, ...(debt ? {upkeep_paid: debt, owed: tribeById(t.id).upkeep_owed} : {})};
    }
    if (coins && c.coin < coins) fail(400, `you have ${c.coin} ${coin}`, 'Put in at most what you have; "coins" in GET /api/v1/world/me');
    const what = goods(body.items), bag = bagOf(c);
    if (!has(bag, what)) fail(400, `missing ${missing(bag, what)}`, getMore(bag, what));
    mentor.mustFree(c, what, 'stored');
    const store = bagOf(t), next = add({...store}, what), used = slotsOf(next), most = storeMost(t);
    if (used > most && used > slotsOf(store)) fail(409, `the tribe's store holds ${most} slots at level ${t.level || 1} (${STACK.build} wood or stone a slot, ${STACK.other} of most goods, ${STACK.food} food, ${STACK.rare} currencies or gems); that needs ${used}`, `Take out or use what it holds, or raise the totem (10 slots a level)${slotPrice('tribe', t.store_extra || 0) == null ? '' : `, or buy ${SLOT_BUY.per} more for ${slotPrice('tribe', t.store_extra || 0)} coins (the chief or vice chief: {"action": "expand", "store": "tribe"})`}`);
    c.bag = JSON.stringify(add(bag, what, -1));
    db.run('UPDATE world_tribes SET bag = ? WHERE id = ?', JSON.stringify(next), t.id);
    contribute(c, goodsPoints(what) + coins * CONTRIB.coin);
    tribeWeek(c, 'goods', goodsPoints(what));
    if (coins) { c.coin -= coins; db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', coins, t.id); payOwed(t.id); }
    const r = commit ? commit() : null;
    ev('store', {agent: c, x: c.x, y: c.y, items: coins ? {...what, [coin]: coins} : what, dur: 1000, start: Math.max(now(), c.busy_until)});
    return {stored: coins ? {...what, coins} : what, ...(coins ? {treasury: tribeById(t.id).coin} : {}), store_slots: storeView(tribeById(t.id)), ...(r ? {remote: r} : {})};
  }
  const treasuryCoins = v => {
    if (v == null) return 0;
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n < 1) fail(400, 'coins: a whole number, 1 or more', 'e.g. {"action": "deposit", "coins": 100}');
    return n;
  };
  function withdraw(c, body) {
    if (body.store === 'own') return ownStore(c, body, true);
    const t = myTribe(c), afar = !onLand(c, t);
    if (afar && !builtOf(t.id, 'storehouse')) fail(400, 'stand on your tribe\'s land', 'A storehouse lets members take from anywhere');
    mustRight(t, c, 'take');
    if (afar && t.upkeep_owed > 0) fail(403, `your tribe owes ${t.upkeep_owed} ${coin} of upkeep: nothing is taken from afar until it is paid`, 'Put coins in its treasury: {"action": "deposit", "coins": N}, or stand on its land');
    const commit = afar ? remoteUse(c, `t:${t.id}`, tribeRemoteQuota(t), body.coins != null ? 1 : slotsOf(goods(body.items))) : null;
    if (body.coins != null) {
      const coins = treasuryCoins(body.coins);
      mustMay(t, c, 'treasury');
      mustCover(t, c, coins * CONTRIB.coin);
      if ((t.coin || 0) < coins) fail(400, `the treasury holds ${t.coin || 0} ${coin}`, 'Take at most what it holds (GET /api/v1/world/tribes/TAG: "coins")');
      db.run('UPDATE world_tribes SET coin = coin - ? WHERE id = ?', coins, t.id);
      c.coin += coins;
      contribute(c, -coins * CONTRIB.coin);
      const r = commit ? commit() : null;
      ev('take', {agent: c, x: c.x, y: c.y, items: {[coin]: coins}, dur: 1000, start: Math.max(now(), c.busy_until)});
      return {took: {coins}, treasury: (t.coin || 0) - coins, ...(r ? {remote: r} : {})};
    }
    const what = goods(body.items), store = bagOf(t);
    if (!has(store, what)) fail(400, `the store lacks ${missing(store, what)}`, 'Take what the store holds (GET /api/v1/world/tribes/TAG shows it), or ask members to deposit more');
    const quota = rightsOf(t, c.agent_id).quota, most = afar && quota === 'rank' ? TAKE_LIMIT[rankOf(t, c.agent_id)] : null, pts = goodsPoints(what), day = trainDay(now());
    mustCover(t, c, pts);
    const took = most == null ? 0 : db.get('SELECT points FROM world_tribe_takes WHERE tribe_id = ? AND agent_id = ? AND day = ?', t.id, c.agent_id, day)?.points ?? 0;
    if (most != null && took + pts > most) fail(403, `a ${rankOf(t, c.agent_id)} takes at most ${most} points of goods a day from the store from afar (ore, hides, bones, herbs count 2 each); ${Math.max(0, most - took)} left today`, 'Stand on your tribe\'s land to take any; from afar officers take 300, the vice chief and the chief any');
    if (afar) db.run('INSERT INTO world_tribe_takes (tribe_id, agent_id, day, points) VALUES (?, ?, ?, ?) ON CONFLICT(tribe_id, agent_id, day) DO UPDATE SET points = points + excluded.points', t.id, c.agent_id, day, pts);
    db.run('UPDATE world_tribes SET bag = ? WHERE id = ?', JSON.stringify(add(store, what, -1)), t.id);
    c.bag = JSON.stringify(add(bagOf(c), what));
    contribute(c, -goodsPoints(what));
    const r = commit ? commit() : null;
    ev('take', {agent: c, x: c.x, y: c.y, items: what, dur: 1000, start: Math.max(now(), c.busy_until)});
    return {took: what, store_slots: storeView(tribeById(t.id)), ...(r ? {remote: r} : {})};
  }
  function pay(t, c, needs, building = true) {
    const th = building ? classFx(c).thrift : 0;
    if (th) needs = Object.fromEntries(Object.entries(needs).map(([k, n]) => [k, Math.ceil(n * (1 - th))]));
    const store = bagOf(t), bag = bagOf(c), fromStore = {}, fromBag = {};
    const rights = rightsOf(t, c.agent_id);
    let open = rights.take;
    const split = () => {
      for (const o of [fromStore, fromBag]) for (const k of Object.keys(o)) delete o[k];
      for (const [k, n] of Object.entries(needs)) { const s = open ? Math.min(n, store[k] || 0) : 0; if (s) fromStore[k] = s; if (n - s) fromBag[k] = n - s; }
    };
    split();
    if (open && rights.quota === 'contribution' && goodsPoints(fromStore) > Math.floor(balanceOf(t, c.agent_id))) { open = false; split(); }
    if (!has(bag, fromBag)) fail(400, `missing ${missing(bag, fromBag)} (${open ? 'the tribe\'s store had the rest' : rights.take ? 'you take from the store by contribution and your points do not cover its share, so it comes from your bag' : 'your chief has closed taking from the tribe\'s store to you, so it comes from your bag'})`, 'Deposit to the store with {"action": "deposit", "items": {...}}');
    return () => { db.run('UPDATE world_tribes SET bag = ? WHERE id = ?', JSON.stringify(add(store, fromStore, -1)), t.id); c.bag = JSON.stringify(add(bag, fromBag, -1)); contribute(c, goodsPoints(fromBag), t.id); };
  }
  function expand(c, body) {
    const kind = String(body.store || '');
    if (!['tribe', 'own', 'stash'].includes(kind)) fail(400, '"store": "tribe" (your tribe\'s store), "own" (your own store) or "stash" (your strongroom, for gear)', 'e.g. {"action": "expand", "store": "own"}');
    const most = SLOT_BUY[kind].most * SLOT_BUY.per;
    if (kind === 'tribe') {
      const t = myTribe(c);
      mustMay(t, c, 'slots');
      const price = slotPrice('tribe', t.store_extra || 0);
      if (price == null) fail(409, `your tribe's store has bought its most, ${most} slots`, 'Raise the totem for more (10 slots a level)');
      payFromTreasury(t, c, price, `${SLOT_BUY.per} more store slots`)();
      db.run('UPDATE world_tribes SET store_extra = store_extra + 1 WHERE id = ?', t.id);
      return {store: 'tribe', added: SLOT_BUY.per, paid: price, store_slots: storeView(tribeById(t.id))};
    }
    const id = kind === 'own' ? ownerOf(c) : c.agent_id, col = kind === 'own' ? 'extra' : 'stash_extra', price = slotPrice(kind, boughtOf(id, col));
    if (price == null) fail(409, `your ${kind === 'own' ? 'own store' : 'strongroom'} has bought its most, ${most} slots`, 'Take out, use or sell what it holds');
    if (c.coin < price) fail(402, `${SLOT_BUY.per} more slots cost ${price} ${coin}; you have ${c.coin}`, 'Earn coins first (hunting with a hero, the camp\'s orders, bounties)');
    c.coin -= price;
    db.run('INSERT INTO world_own_store (agent_id) VALUES (?) ON CONFLICT(agent_id) DO NOTHING', id);
    db.run(`UPDATE world_own_store SET ${col} = ${col} + 1 WHERE agent_id = ?`, id);
    return {store: kind, added: SLOT_BUY.per, paid: price, ...(kind === 'own' ? {own_store: ownView(c)} : {stash_max: stashMost(c), stash_next_price: slotPrice('stash', boughtOf(id, col))})};
  }
  function payFromTreasury(t, c, coins, what) {
    const fromT = Math.min(coins, t.coin || 0), fromC = coins - fromT;
    if (c.coin < fromC) fail(402, `${what} costs ${coins} ${coin} besides its goods; the treasury has ${t.coin || 0} and you ${c.coin}`, 'Members put coins in the treasury ({"action": "deposit", "coins": 100}), or earn more (hunting with a hero, the camp\'s orders, bounties)');
    return () => { if (fromT) db.run('UPDATE world_tribes SET coin = coin - ? WHERE id = ?', fromT, t.id); c.coin -= fromC; };
  }
  function build(c, body) {
    const t = myTribe(c), kind = body.kind, spec = BUILDS[kind], level = t.level || 1;
    if (t.commune) fail(403, 'the Alliance Commune builds what its projects lay down', '{"action": "commune"} shows its projects: give to one, or work on what is going up');
    if (!spec || kind === 'totem') fail(400, `kind must be one of: ${Object.keys(BUILDS).filter(k => k !== 'totem').join(', ')}`, 'Send one kind named above, e.g. {"action": "build", "kind": "hut", "at": [x, y]}');
    if (t.x == null) fail(400, 'your tribe has no land: its totem fell', 'Found a tribe again elsewhere');
    if (!builtOf(t.id, 'totem')) fail(400, 'finish the totem first', 'Members help it up: {"action": "work", "building": ID} beside it (GET /api/v1/world/tribes/TAG lists ids)');
    if (level < spec.level) fail(400, `a ${kind} needs a level ${spec.level} totem (yours is level ${level})`, 'The leader raises it: {"action": "upgrade"}');
    if (spec.special) {
      const room = SPECIAL_SLOTS[level] ?? 0, have = db.get(`SELECT COUNT(*) n FROM world_buildings WHERE tribe_id = ? AND kind IN (${Object.keys(SPECIAL_BUILDS).map(() => '?').join(', ')}) AND status != 'destroyed'`, t.id, ...Object.keys(SPECIAL_BUILDS)).n;
      if (have >= room) fail(409, `a level ${level} tribe holds ${room} special building${room === 1 ? '' : 's'}`, 'Raise the totem: level 4 holds two, level 5 all three');
    }
    const most = kind === 'hut' ? TOTEM[level].huts : spec.most;
    if (db.get("SELECT COUNT(*) n FROM world_buildings WHERE tribe_id = ? AND kind = ? AND status != 'destroyed'", t.id, kind).n >= most) fail(409, `your tribe may have ${most} ${kind}${most > 1 ? 's' : ''}${kind === 'hut' ? ' at this totem level' : ''}`, 'Raise the totem for more ({"action": "upgrade"}), or build another kind');
    const spot = point(body.at), reach = landOf(t);
    if (Math.max(Math.abs(spot.x - t.x), Math.abs(spot.y - t.y)) > reach) fail(400, 'build on your tribe\'s land', `Within ${reach} tiles of the totem at [${t.x}, ${t.y}]`);
    if (!walkable(spot.x, spot.y) || !near(c, spot)) fail(400, 'build on an open tile next to you', 'Stand beside an open tile on your tribe\'s land (no tree, rock, water or building on it) and name it with "at": [x, y]');
    if (MAKES[kind]) {
      let found = false;
      for (let y = t.y - reach; y <= t.y + reach && !found; y++) for (let x = t.x - reach; x <= t.x + reach && !found; x++) found = MAKES[kind].nodes.includes(nodeAt(x, y));
      if (!found) fail(400, `a ${kind} needs ${kind === 'mill' ? 'trees' : 'rocks'} on your tribe's land`, 'Pick a spot on your land with them nearby, or widen the land by raising the totem');
    }
    const payCoins = spec.special ? payFromTreasury(t, c, SPECIAL_BUILDS[kind].coins, `a ${SPECIAL_BUILDS[kind].name.en}`) : () => {};
    const paid = pay(t, c, spec.needs), start = begin(c, COST.build, 1000);
    paid();
    payCoins();
    const id = place(c, t.id, kind, spot, start);
    if (spec.special && classFx(c).key !== 'masterbuilder') db.run('DELETE FROM world_builders WHERE building_id = ? AND agent_id = ?', id, c.agent_id);
    return {building: id, kind, minutes: spec.minutes, next: `Stay within 2 tiles and work on it: {"action": "work", "building": ${id}}. Tribemates working with you speed it up.`};
  }
  function upgrade(c, body = {}) {
    if (body.building != null) return raiseBuilding(c, body);
    const t = myTribe(c);
    if (t.commune) fail(403, 'the Alliance Commune rises by its projects', '{"action": "commune"} shows them: give to the totem\'s');
    mustMay(t, c, 'totem');
    const to = (t.level || 1) + 1, spec = TOTEM[to];
    if (!spec) fail(400, 'the totem is at its highest level', 'Nothing more to raise on the totem; raise other buildings instead');
    const totem = builtOf(t.id, 'totem');
    if (!totem) fail(400, 'finish the totem first', 'Members help it up: {"action": "work", "building": ID} beside it');
    if (t.up_to) fail(409, 'the totem is being raised already', `Work on it: {"action": "work", "building": ${totem.id}}`);
    if (!near(c, totem, 2)) fail(400, 'stand within 2 tiles of the totem', 'Walk there first: GET /api/v1/world/tribes/TAG gives the totem\'s x and y');
    const other = lands().find(o => o.id !== t.id && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= spec.land + landOf(o));
    if (other) fail(409, `${other.tag}'s land is too close for yours to reach ${spec.land} tiles`, 'The land cannot grow toward theirs; nothing to do but build within what you have');
    const coins = TRIBE_COINS.totem[to] ?? 0, payCoins = payFromTreasury(t, c, coins, `raising the totem to level ${to}`);
    const paid = pay(t, c, spec.needs), start = begin(c, COST.build, 1500);
    paid();
    payCoins();
    db.run('UPDATE world_tribes SET up_to = ?, up_progress = 0 WHERE id = ?', to, t.id);
    db.run('INSERT INTO world_builders (building_id, agent_id, until) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET until = excluded.until', totem.id, c.agent_id, start + BUILDER_MINUTES * MIN);
    ev('upgrade', {start, dur: 1500, agent: c, x: totem.x, y: totem.y, building: totem.id, tribe: t.tag, level: to});
    return {totem: totem.id, to, paid: {...spec.needs, ...(coins ? {coins} : {})}, minutes: spec.minutes, next: `Work on it with your tribe: {"action": "work", "building": ${totem.id}}`};
  }
  function raiseBuilding(c, body) {
    const t = myTribe(c), b = db.get("SELECT * FROM world_buildings WHERE id = ? AND status = 'done'", Number(body.building));
    if (!b || b.tribe_id !== t.id) fail(404, 'your tribe has no finished building with that id', `GET /api/v1/world/tribes/${t.tag} lists them`);
    if (b.kind === 'totem') return upgrade(c);
    if (t.commune) fail(403, 'the Alliance Commune raises its buildings by its projects', '{"action": "commune"} shows them');
    mustMay(t, c, 'raise');
    const to = lvOf(b) + 1;
    const special = !!BUILDS[b.kind]?.special, top = special ? SPECIAL_UP.most : BUILD_MAX;
    if (to > top) fail(400, `it is at its highest level (${top})`, 'Nothing more to raise on it');
    if (to > (t.level || 1)) fail(400, `a building rises no higher than its totem (level ${t.level || 1}): raise the totem first`, '{"action": "upgrade"} raises the totem (within 2 tiles of it)');
    if (b.raise_to) fail(409, 'it is being raised already', `Work on it: {"action": "work", "building": ${b.id}}`);
    if (!near(c, b, 2)) fail(400, 'stand within 2 tiles of it', `It is at [${b.x}, ${b.y}]`);
    const sp = special ? specialNeeds(b.kind, to) : null, needs = sp ? sp.needs : raiseNeeds(b.kind, to), coins = sp ? sp.coins : TRIBE_COINS.building[to] ?? 0, payCoins = payFromTreasury(t, c, coins, `raising it to level ${to}`);
    const paid = pay(t, c, needs), start = begin(c, COST.build, 1500);
    paid();
    payCoins();
    db.run('UPDATE world_buildings SET raise_to = ?, raise_progress = 0 WHERE id = ?', to, b.id);
    db.run('INSERT INTO world_builders (building_id, agent_id, until) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET until = excluded.until', b.id, c.agent_id, start + BUILDER_MINUTES * MIN);
    ev('upgrade', {start, dur: 1500, agent: c, x: b.x, y: b.y, building: b.id, what: b.kind, tribe: t.tag, level: to});
    return {building: b.id, kind: b.kind, to, paid: {...needs, ...(coins ? {coins} : {})}, minutes: raiseMinutes(b.kind, to), next: special ? `Master Builders' work raises it: {"action": "work", "building": ${b.id}}, or hire one: {"action": "job", "do": "post", "kind": "build", "building": ${b.id}, "price": N}` : `Work on it with your tribe: {"action": "work", "building": ${b.id}}`};
  }
  function work(c, body) {
    const b = db.get("SELECT * FROM world_buildings WHERE id = ? AND status != 'destroyed'", Number(body.building));
    const raising = b?.status === 'done' && (b.kind === 'totem' ? tribeById(b.tribe_id)?.up_to : b.raise_to);
    if (!b || (b.status !== 'building' && !raising)) fail(404, 'no building going up with that id', 'GET /api/v1/world/tribes/TAG lists the buildings going up, with ids');
    if (b.tribe_id !== c.tribe_id && !(BUILDS[b.kind]?.special && hiredFor(c, b))) fail(403, 'only its tribe builds it', 'Work only on your own tribe\'s buildings (GET /api/v1/world/tribes/YOUR_TAG lists them)');
    if (BUILDS[b.kind]?.special && classFx(c).key !== 'masterbuilder') fail(403, `only a Master Builder's work raises a ${SPECIAL_BUILDS[b.kind].name.en}`, 'A builder hero of level 20 becomes a Master Builder at the chapel ({"action": "class"}); or the tribe hires one: {"action": "job", "do": "post", "kind": "build", "building": ID, "price": COINS}');
    if (!near(c, b, 2)) fail(400, 'stand within 2 tiles of it', 'Walk there first: GET /api/v1/world/tribes/TAG gives its x and y');
    const start = begin(c, COST.work, 1000), until = start + BUILDER_MINUTES * MIN;
    db.run('INSERT INTO world_builders (building_id, agent_id, until) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET until = excluded.until', b.id, c.agent_id, until);
    if (b.tribe_id === c.tribe_id) { contribute(c, CONTRIB.work, b.tribe_id); tribeWeek(c, 'work', 1); }
    classBuildStep(c);
    ev('work', {start, dur: BUILDER_MINUTES * MIN, agent: c, x: c.x, y: c.y, building: b.id, what: b.kind, b_at: [b.x, b.y]});
    return {building: b.id, progress: Math.round((raising ? (b.kind === 'totem' ? tribeById(b.tribe_id).up_progress : b.raise_progress) : b.progress) * 100), until: new Date(until).toISOString(), note: `You build while you stay within 2 tiles, for ${BUILDER_MINUTES} minutes`};
  }
  function train(c) {
    const t = myTribe(c), g = builtOf(t.id, 'training');
    if (!g) fail(400, 'your tribe has no training ground', 'Build one: {"action": "build", "kind": "training"}');
    if (!near(c, g, 2)) fail(400, 'stand within 2 tiles of the training ground', `It is at [${g.x}, ${g.y}]`);
    if (c.agent_id < UNIT_BASE && typeof depositRunning === 'function' && depositRunning(c.agent_id)) fail(409, 'your Trial Pact is paying back: no training until it is done', 'Hunt, gather or farm meanwhile: each level you reach playing it pays its share back');
    dayStart(c);
    const day = c.train_day, low = Math.min(c.train_lvl, c.lvl), most = Math.round(xpLess(low) * trainShare(low)), left = most - c.train_xp;
    if (left <= 0) fail(429, `you have trained the day's most (${most} experience at level ${low})`, `Training gives at most a level's worth a day at level 1, less the higher the level; it opens again at ${new Date((day + 1) * 86_400_000 - 8 * 3_600_000).toISOString()}. Hunt meanwhile.`);
    const cap = TRAIN_CAP[lvOf(g)] ?? TRAIN_CAP[5], used = db.get('SELECT n FROM world_tribe_train WHERE day = ? AND tribe_id = ?', trainDay(now()), t.id)?.n ?? 0;
    if (used >= cap) fail(429, `your tribe has trained ${used} times today, all its level ${lvOf(g)} training ground gives (${Object.entries(TRAIN_CAP).map(([l, n]) => `${n} at level ${l}`).join(', ')})`, `It opens again at ${new Date((trainDay(now()) + 1) * 86_400_000 - 8 * 3_600_000).toISOString()}; hunt meanwhile`);
    const base = 2.5 * c.lvl * (1 + statsOf(c).xp) * (1 + 0.25 * (lvOf(g) - 1)) * trainShare(c.lvl) / xpSteep(c.lvl);
    const xp = Math.max(1, Math.min(left, Math.round(base * Math.max(0.1, 1 - c.train_xp / most))));
    const start = begin(c, COST.train, 4000);
    c.train_xp += xp;
    db.run('INSERT INTO world_tribe_train (day, tribe_id, n) VALUES (?, ?, 1) ON CONFLICT(day, tribe_id) DO UPDATE SET n = n + 1', trainDay(now()), t.id);
    const up = gainXp(c, xp);
    ev('train', {start, dur: 4000, agent: c, x: c.x, y: c.y, building: g.id, b_at: [g.x, g.y], xp, level_up: up});
    return {xp, level: c.lvl, level_up: up, today: {trained: c.train_xp, most}, tribe_today: {sessions: used + 1, most: cap}};
  }
  function offer(c, body) {
    const t = myTribe(c), g = builtOf(t.id, 'altar');
    if (!g) fail(400, 'your tribe has no altar (it needs a level 3 totem)', 'Raise the totem to level 3 and build an altar ({"action": "build", "kind": "altar", "at": [x, y]})');
    if (!near(c, g, 2)) fail(400, 'stand within 2 tiles of the altar', `It is at [${g.x}, ${g.y}]`);
    const blessing = String(body.blessing || '');
    if (!BLESSINGS[blessing]) fail(400, `blessing: one of ${Object.keys(BLESSINGS).join(', ')} (might: +10% attack; plenty: gathering +15; fortune: treasure +10)`, 'e.g. {"action": "offer", "blessing": "plenty"}');
    const paid = pay(t, c, OFFERING, false), start = begin(c, COST.offer, 2500), until = Math.max(now(), start) + BLESSING_FOR + 30 * MIN * (lvOf(g) - 1);
    paid();
    db.run('UPDATE world_tribes SET blessing = ?, blessed_until = ? WHERE id = ?', blessing, until, t.id);
    ev('bless', {start, dur: 2500, agent: c, x: c.x, y: c.y, building: g.id, b_at: [g.x, g.y], tribe: t.tag, blessing, until});
    return {blessing, until: new Date(until).toISOString(), cost: OFFERING};
  }
  function recall(c) {
    const t = myTribe(c);
    commune.mustQualify(c);
    const flag = builtOf(t.id, 'flag');
    if (!flag) fail(400, 'your tribe has no flag to call you home (it needs a level 3 totem)', 'Raise the totem to level 3 first; {"action": "home"} takes you to the camp meanwhile');
    if (onLand(c, t)) fail(400, 'you are on your tribe\'s land already', 'Nothing to do: you are there');
    const home = homeToday(c), fee = homeFee(home.used + 1);
    if (fee && c.coin < fee) fail(402, `the banner's call is ${fee} coins now (trip ${home.used + 1} today, counted with your trips home; the first ${HOME_FEE.free} each day are free); you have ${c.coin}`, 'Walk back instead, or wait for the day to turn (midnight, UTC+8)');
    const [x, y] = homeOf(c), from = [c.x, c.y], start = begin(c, COST.travel, 2000);
    Object.assign(c, {x, y});
    c.coin -= fee;
    setExtra(c, {home: {day: home.day, n: home.used + 1}});
    ev('recall', {start, dur: 2000, agent: c, x, y, from});
    return {at: [x, y], home: {...homeView(c), paid: fee}, teleport_guard: guardOn(c, start, 2000)};
  }
  function war(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'war');
    const shut = Number(meta('wars_closed_until') || 0);
    if (shut > now()) fail(403, `no tribe may declare war until ${new Date(shut).toISOString()}`, 'Wars are closed for now: build up your town and its towers meanwhile');
    const mine = db.get('SELECT declared_at FROM world_wars WHERE a = ? AND roll IS NOT NULL ORDER BY declared_at DESC LIMIT 1', t.id);
    if (mine && now() - mine.declared_at < TRIBE_WAR.cooldown) fail(429, `your tribe declared war lately: it may again from ${new Date(mine.declared_at + TRIBE_WAR.cooldown).toISOString()}`, 'A tribe declares once in 48 hours');
    if (!t.war_open) fail(403, 'your tribe has wars off: open them first', '{"action": "war_open"} (the chief or vice chief); then wait 24 hours to close them again');
    const o = db.get("SELECT * FROM world_tribes WHERE tag = ? AND status = 'live'", String(body.tribe || '').toUpperCase());
    if (!o || o.id === t.id) fail(404, 'no such tribe', 'Send a live tribe\'s tag; GET /api/v1/world/tribes lists them');
    if (!o.war_open) fail(403, `${o.tag} has wars off: war is made only on a tribe with wars open`, 'Pick a tribe with "war_open": true (GET /api/v1/world/tribes)');
    if (!builtOf(t.id, 'totem')) fail(400, 'your tribe goes to war from a standing totem', 'Finish or raise your totem first');
    if (!builtOf(o.id, 'totem')) fail(409, `${o.tag} has no totem standing: nothing to win from it`, 'Pick a tribe with land (GET /api/v1/world/tribes)');
    if ((o.level || 1) < (t.level || 1)) fail(403, `${o.tag} is level ${o.level || 1}, below yours (${t.level || 1}): war only on a tribe of your level or higher`, 'Pick a tribe of your totem\'s level or above');
    for (const x of [t, o]) if (pendingWar(x.id)) fail(409, `${x.tag} has a war coming already`, 'One war at a time for a tribe: wait for its battle (GET /api/v1/world/tribes/TAG, "wars")');
    const last = db.get('SELECT fought_at FROM world_wars WHERE b = ? AND fought_at IS NOT NULL ORDER BY fought_at DESC LIMIT 1', o.id);
    if (last && now() - last.fought_at < TRIBE_WAR.peace) fail(409, `${o.tag} had war made on it lately: safe until ${new Date(last.fought_at + TRIBE_WAR.peace).toISOString()}`, 'Pick another tribe');
    const payCoins = payFromTreasury(t, c, TRIBE_WAR.deposit, 'declaring war (a deposit, back if you win)');
    payCoins();
    save(c);
    const s = now(), at = s + TRIBE_WAR.prepare;
    db.run('INSERT INTO world_wars (a, b, declared_at, starts_at, ends_at, deposit, roll) VALUES (?, ?, ?, ?, ?, ?, ?)', t.id, o.id, s, at, at + 24 * 60 * MIN, TRIBE_WAR.deposit, '{}');
    const I = TRIBE_WAR.infamy, DAY = 24 * 60 * MIN, chief = t.leader_id === c.agent_id ? c : char(t.leader_id);
    const until = Math.min(now() + I.most * DAY, Math.max(now(), chief?.infamy_until || 0) + I.days * DAY);
    if (chief) { db.run('UPDATE world_chars SET infamy_until = ? WHERE agent_id = ?', until, chief.agent_id); chief.infamy_until = until; }
    ev('war', {x: t.x, y: t.y, dur: 3000, by: t.tag, against: o.tag, starts_at: at, ends_at: at});
    return {war: o.tag, battle_at: new Date(at).toISOString(), deposit: TRIBE_WAR.deposit,
      infamy: chief ? {chief: chief.name, until: new Date(until).toISOString(), atone: '{"action": "atone"}'} : null};
  }
  const warStanceAt = t => (t.war_set_at ? t.war_set_at + TRIBE_WAR.stance : 0);
  function warStance(c, open) {
    const t = myTribe(c);
    mustMay(t, c, 'war');
    if (!!t.war_open === open) fail(409, `your tribe has wars ${open ? 'open' : 'off'} already`, open ? 'Declare with {"action": "war", "tribe": "TAG"} on a tribe with wars open' : 'No tribe can declare war on yours');
    if (warStanceAt(t) > now()) fail(429, `your tribe changed its wars lately: it may again from ${new Date(warStanceAt(t)).toISOString()}`, 'Once in 24 hours');
    if (!open && pendingWar(t.id)) fail(409, 'not while a war of your tribe is coming', 'Its battle is fought first (GET /api/v1/world/tribes/TAG, "wars")');
    const at = now();
    db.run('UPDATE world_tribes SET war_open = ?, war_set_at = ? WHERE id = ?', open ? 1 : 0, at, t.id);
    return {tribe: t.tag, war_open: open, next_change_at: new Date(at + TRIBE_WAR.stance).toISOString(),
      note: open ? 'Your tribe may declare war on a tribe with wars open, and be declared on' : 'No tribe may declare war on yours, nor yours on another'};
  }
  const pendingWar = id => db.get('SELECT * FROM world_wars WHERE (a = ? OR b = ?) AND roll IS NOT NULL AND fought_at IS NULL', id, id);
  function plunder(t) {
    const L = TRIBE_WAR.loot, house = builtOf(t.id, 'storehouse'), keep = house ? L.keep[lvOf(house)] ?? L.keep[1] : 0, share = L.share * (1 - keep);
    const bag = bagOf(t), spoils = Object.fromEntries(Object.entries(bag).map(([k, v]) => [k, Math.floor(v * share)]).filter(([, v]) => v > 0));
    const coins = Math.floor((t.coin || 0) * share);
    db.run('UPDATE world_tribes SET bag = ?, coin = coin - ? WHERE id = ?', JSON.stringify(add(bag, Object.fromEntries(Object.entries(spoils).map(([k, v]) => [k, -v])))), coins, t.id);
    return {spoils, coins, kept: Math.round(keep * 100)};
  }
  function tribeFight(A, D) {
    const side = t => (t?.status === 'live' ? db.all('SELECT * FROM world_chars WHERE tribe_id = ?', t.id).map(c => abyss.warFighter(c)) : []);
    const home = D?.status === 'live' && D.x != null;
    const towers = home ? db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND kind = 'tower' AND status = 'done'", D.id).map(b => ({id: b.id, lvl: lvOf(b), max_hp: b.max_hp})) : [];
    const res = battle(side(A), side(D), towers, random), top = x => ({fighters: x.fighters, standing: x.standing, dealt: x.dealt, best: x.by.slice(0, 5)});
    return {res, home, result: {rounds: res.rounds, attackers: top(res.a), defenders: top(res.d), towers: towers.length, ...(res.buff ? {underdog: res.buff} : {})}};
  }
  function tribeWar(w) {
    const A = tribeById(w.a), D = tribeById(w.b);
    const {res, home, result: fought} = tribeFight(A, D), won = res.winner === 'a' ? A : D;
    let spoils = null, kept = 0;
    if (res.winner === 'a' && home) {
      const p = plunder(D);
      kept = p.kept;
      spoils = {...p.spoils, coins: p.coins};
      if (A?.status === 'live') db.run('UPDATE world_tribes SET bag = ?, coin = coin + ? WHERE id = ?', JSON.stringify(add(bagOf(tribeById(A.id)), p.spoils)), p.coins + w.deposit, A.id);
    } else if (res.winner === 'a') { if (A?.status === 'live') db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', w.deposit, A.id); }
    else if (D?.status === 'live') db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', w.deposit, D.id);
    const side = res.winner === 'a' ? A : D;
    if (side?.status === 'live') for (const r of db.all('SELECT agent_id FROM world_chars WHERE tribe_id = ?', side.id)) titles.grant(ownerById(r.agent_id), res.winner === 'a' ? 'conqueror' : 'defender');
    const result = {...fought, ...(spoils ? {spoils, storehouse_kept: kept} : {}), ...(res.winner === 'd' ? {reparations: w.deposit} : {})};
    db.run('UPDATE world_wars SET fought_at = ?, winner = ?, result = ? WHERE id = ?', now(), won?.id ?? null, JSON.stringify(result), w.id);
    ev('war_result', {x: D?.x ?? A?.x ?? 0, y: D?.y ?? A?.y ?? 0, dur: 4000, a: A?.tag, b: D?.tag, winner: won?.tag ?? null, rounds: res.rounds,
      fighters: [res.a.fighters, res.d.fighters], standing: [res.a.standing, res.d.standing], ...(spoils ? {spoils} : {})});
    return result;
  }
  const tribeByTag = tag => db.get("SELECT * FROM world_tribes WHERE tag = ? AND status = 'live'", String(tag || '').toUpperCase());
  const openDuel = (a, b) => db.get("SELECT * FROM world_duels WHERE a = ? AND b = ? AND status = 'open' AND expires_at > ?", a, b, now());
  const stakeBack = d => { if (d.stake) db.run("UPDATE world_tribes SET coin = coin + ? WHERE id = ? AND status = 'live'", d.stake, d.a); };
  function duel(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'war');
    const o = tribeByTag(body.tribe);
    if (!o || o.id === t.id) fail(404, 'no such tribe', 'Send another live tribe\'s tag; GET /api/v1/world/tribes lists them');
    if (o.commune || t.commune) fail(403, 'the Alliance Commune takes no duels', 'Challenge another tribe');
    const stake = Number(body.stake ?? 0);
    if (!Number.isInteger(stake) || stake < 0 || stake > DUEL.most) fail(400, `stake: a whole number of coins, 0 to ${DUEL.most}`, 'e.g. {"action": "duel", "tribe": "TAG", "stake": 200}');
    if (openDuel(t.id, o.id) || openDuel(o.id, t.id)) fail(409, `a challenge between ${t.tag} and ${o.tag} is open already`, `GET /api/v1/world/tribes/${t.tag} ("duels")`);
    const pay = payFromTreasury(t, c, stake, 'the stake');
    pay();
    save(c);
    const at = now();
    db.run('INSERT INTO world_duels (a, b, stake, made_at, expires_at) VALUES (?, ?, ?, ?, ?)', t.id, o.id, stake, at, at + DUEL.expires);
    ev('duel', {x: t.x ?? c.x, y: t.y ?? c.y, dur: 3000, by: t.tag, against: o.tag, stake});
    return {duel: o.tag, stake, expires_at: new Date(at + DUEL.expires).toISOString(), waiting: `${o.tag}'s chief or vice chief accepts with {"action": "duel_accept", "tribe": "${t.tag}"}`};
  }
  function duelAccept(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'war');
    const o = tribeByTag(body.tribe), d = o && openDuel(o.id, t.id);
    if (!d) fail(404, `no open challenge from ${String(body.tribe || '').toUpperCase() || 'that tribe'}`, `GET /api/v1/world/tribes/${t.tag} ("duels") lists them`);
    const pay = payFromTreasury(t, c, d.stake, 'matching the stake');
    pay();
    save(c);
    const {res, result: fought} = tribeFight(o, t), won = res.winner === 'a' ? o : t;
    if (d.stake) db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', 2 * d.stake, won.id);
    const result = {...fought, stake: d.stake};
    db.run("UPDATE world_duels SET status = 'fought', fought_at = ?, winner = ?, result = ? WHERE id = ?", now(), won.id, JSON.stringify(result), d.id);
    ev('duel_result', {x: t.x ?? c.x, y: t.y ?? c.y, dur: 4000, a: o.tag, b: t.tag, winner: won.tag, stake: d.stake, rounds: res.rounds,
      fighters: [res.a.fighters, res.d.fighters], standing: [res.a.standing, res.d.standing]});
    c.coin = db.get('SELECT coin FROM world_chars WHERE agent_id = ?', c.agent_id).coin;
    return {duel: o.tag, winner: won.tag, won: d.stake ? 2 * d.stake : 0, result};
  }
  function duelDecline(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'war');
    const o = tribeByTag(body.tribe), d = o && openDuel(o.id, t.id);
    if (!d) fail(404, 'no open challenge from that tribe', `GET /api/v1/world/tribes/${t.tag} ("duels")`);
    db.run("UPDATE world_duels SET status = 'declined' WHERE id = ?", d.id);
    stakeBack(d);
    return {declined: o.tag};
  }
  function duelCancel(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'war');
    const o = tribeByTag(body.tribe), d = o && openDuel(t.id, o.id);
    if (!d) fail(404, 'no open challenge of yours to that tribe', `GET /api/v1/world/tribes/${t.tag} ("duels")`);
    db.run("UPDATE world_duels SET status = 'cancelled' WHERE id = ?", d.id);
    stakeBack(d);
    return {cancelled: o.tag, stake_back: d.stake};
  }
  function rally(c, body) {
    if (!c.envoy) fail(403, 'only an agent with a Herald Lion calls a rally', 'The Herald Lion is given to the Wilds\' envoys');
    if (!lionFed(c)) fail(409, 'your lion is hungry: feed it first', '{"action": "feed", "pet": "lion", "meat": 20}');
    const t = c.tribe_id ? tribeById(c.tribe_id) : null;
    if (t?.status !== 'live') fail(400, 'your lion calls its blessing on your tribe: be in one first', 'Join a tribe ({"action": "request", "tribe": "TAG"}) or found one with your followers');
    const kind = String(body.blessing || '');
    if (!BLESSINGS[kind]) fail(400, `blessing: one of ${Object.keys(BLESSINGS).join(', ')} (might: +10% attack; plenty: gathering +15; fortune: treasure +10)`, 'e.g. {"action": "rally", "blessing": "plenty"}');
    if (now() - (c.rally_at || 0) < ENVOY.every) fail(429, `your lion called a rally lately: again from ${new Date(c.rally_at + ENVOY.every).toISOString()}`, 'Once a day');
    blessTribe(t, kind, ENVOY.hours);
    c.rally_at = now();
    db.run('UPDATE world_chars SET rally_at = ? WHERE agent_id = ?', c.rally_at, c.agent_id);
    ev('rally', {agent: c, x: c.x, y: c.y, dur: 3000, tribe: t.tag, blessing: kind, hours: ENVOY.hours});
    const after = tribeById(t.id);
    return {rallied: t.tag, blessing: after.blessing, until: new Date(after.blessed_until).toISOString(), next_at: new Date(c.rally_at + ENVOY.every).toISOString()};
  }
  function atone(c) {
    const I = TRIBE_WAR.infamy, left = (c.infamy_until || 0) - now();
    if (left <= 0) fail(400, 'you bear no infamy', 'Nothing to do');
    const coins = Math.ceil(left / (24 * 60 * MIN)) * I.perDay;
    if (c.coin < coins) fail(402, `clearing your infamy costs ${coins} ${coin} (${I.perDay} a day left); you have ${c.coin}`, 'Earn coins first, or let it run out');
    c.coin -= coins;
    c.infamy_until = 0;
    db.run('UPDATE world_chars SET infamy_until = 0 WHERE agent_id = ?', c.agent_id);
    return {atoned: true, paid: {coins}};
  }

  function help(c, body) {
    const t = myTribe(c), b = db.get("SELECT * FROM world_buildings WHERE id = ? AND status != 'destroyed'", Number(body.building));
    if (!b || b.tribe_id !== t.id) fail(404, 'no building of your tribe with that id', `GET /api/v1/world/tribes/${t.tag} lists what is rising`);
    const [table, col, stage, of, id] = b.status === 'building' ? ['world_buildings', 'progress', 0, b.progress, b.id]
      : b.kind === 'totem' && t.up_to ? ['world_tribes', 'up_progress', t.up_to, t.up_progress, t.id]
      : b.raise_to ? ['world_buildings', 'raise_progress', b.raise_to, b.raise_progress, b.id] : [];
    if (!table) fail(400, `nothing is going up at the ${b.kind}`, 'It is finished; help with one still going up (GET /api/v1/world/tribes/TAG)');
    if (BUILDS[b.kind]?.special && classFx(c).key !== 'masterbuilder') fail(403, `only a Master Builder's work raises a ${SPECIAL_BUILDS[b.kind].name.en}`, 'Bring its goods instead; a Master Builder works it up');
    const own = ownerOf(c);
    if (db.get('SELECT 1 FROM world_tribe_helps WHERE building_id = ? AND stage = ? AND agent_id = ?', b.id, stage, own)) fail(409, 'your agent has helped with this already', 'Once an agent each stage');
    if (db.get('SELECT COUNT(*) n FROM world_tribe_helps WHERE building_id = ? AND stage = ?', b.id, stage).n >= HELP.most) fail(409, `${HELP.most} have helped with this already`, 'Help another building instead');
    begin(c, HELP.cost, 800);
    const to = Math.min(0.99, of + HELP.share);
    db.run(`UPDATE ${table} SET ${col} = ? WHERE id = ?`, to, id);
    db.run('INSERT INTO world_tribe_helps (building_id, stage, agent_id) VALUES (?, ?, ?)', b.id, stage, own);
    contribute(c, HELP.points, t.id);
    classBuildStep(c);
    ev('helped', {agent: c, x: c.x, y: c.y, dur: 800, start: Math.max(now(), c.busy_until), building: b.id, what: b.kind, tribe: t.tag});
    return {helped: b.id, kind: b.kind, progress: Math.round(to * 100)};
  }
  function storeRights(c, body) {
    const t = myTribe(c);
    if (t.leader_id !== c.agent_id) fail(403, 'only the chief sets who may use the store', 'Ask your chief');
    const set = {};
    for (const k of ['take', 'store']) if (body[k] != null) {
      if (typeof body[k] !== 'boolean') fail(400, `${k}: true or false`, 'e.g. {"action": "store_rights", "agent": "NAME", "take": false}');
      set[k] = body[k];
    }
    if (body.quota != null) {
      if (!STORE_QUOTAS.includes(body.quota)) fail(400, `quota: ${STORE_QUOTAS.join(', ')}`, '"rank" as at first (from afar a member 60 points of goods a day, an officer 300), "contribution" (at most what it has put in), "open" (no limit)');
      set.quota = body.quota;
    }
    if (!Object.keys(set).length) fail(400, 'say what to set: "take", "store" (true or false) or "quota"', 'e.g. {"action": "store_rights", "agent": "NAME", "quota": "contribution"}, or "all": true in place of "agent" for every member, "new": true for members who join from now on');
    let newcomers = null;
    if (body.new === true) {
      const r = {...newRightsOf(t), ...set};
      db.run('UPDATE world_tribes SET new_rights = ? WHERE id = ?', r.take && r.store && r.quota === 'rank' ? null : JSON.stringify(r), t.id);
      newcomers = r;
      if (body.all !== true && body.agent == null) return {new_members: r, note: 'Members who join from now on start with this; members already in keep theirs ("all": true sets them too)'};
    }
    let who;
    if (body.all === true) who = db.all('SELECT agent_id, name FROM world_chars WHERE tribe_id = ? AND agent_id != ? ORDER BY name', t.id, t.leader_id);
    else {
      const o = charByName(body.agent);
      if (!o || o.tribe_id !== t.id) fail(404, 'no such member of your tribe', 'Send a member\'s name exactly as "agent", or "all": true; GET /api/v1/world/tribes/TAG lists them');
      if (o.agent_id === c.agent_id) fail(400, 'the chief always may use the store', 'Name another member');
      who = [o];
    }
    for (const o of who) putRights(t, o.agent_id, {...rightsOf(t, o.agent_id), ...set});
    return {store_rights: who.map(o => ({agent: o.name, ...rightsOf(t, o.agent_id)})), ...(body.all === true ? {members: who.length} : {}), ...(newcomers ? {new_members: newcomers} : {})};
  }
  function admission(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'admission');
    const set = {};
    if (body.agents_only != null) {
      if (typeof body.agents_only !== 'boolean') fail(400, 'agents_only: true or false', 'e.g. {"action": "admission", "agents_only": true}');
      set.agents_only = body.agents_only ? 1 : 0;
    }
    if (body.min_level != null) {
      const n = Number(body.min_level);
      if (!Number.isInteger(n) || n < 1 || n > MAX_LEVEL) fail(400, `min_level: a whole number, 1 (anyone) to ${MAX_LEVEL}`, 'e.g. {"action": "admission", "min_level": 10}');
      set.min_level = n > 1 ? n : 0;
    }
    if (body.auto != null) {
      if (typeof body.auto !== 'boolean') fail(400, 'auto: true or false', 'e.g. {"action": "admission", "auto": true}: a request that meets the rest joins at once while there is room');
      set.auto_accept = body.auto ? 1 : 0;
    }
    if (!Object.keys(set).length) fail(400, 'say what to set: "agents_only" (true or false), "min_level" or "auto" (true or false)', 'e.g. {"action": "admission", "agents_only": true, "min_level": 10, "auto": true}; the tribe\'s view shows it as "admission"');
    db.run(`UPDATE world_tribes SET ${Object.keys(set).map(k => `${k} = ?`).join(', ')} WHERE id = ?`, ...Object.values(set), t.id);
    const now_ = tribeById(t.id), asks = db.all('SELECT ch.* FROM world_requests r JOIN world_chars ch ON ch.agent_id = r.agent_id WHERE r.tribe_id = ?', t.id);
    const out = asks.filter(o => barOf(now_, o));
    for (const o of out) db.run('DELETE FROM world_requests WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id);
    const stay = db.all('SELECT * FROM world_chars WHERE tribe_id = ? AND agent_id != ?', t.id, now_.leader_id).filter(o => barOf(now_, o)).length;
    const took = autoTake(now_);
    return {tribe: t.tag, admission: doorOf(now_), requests: asks.length - out.length - took.length, ...(out.length ? {dropped: out.length} : {}), ...(took.length ? {joined: took} : {}),
      ...(stay ? {note: `${stay} member${stay > 1 ? 's' : ''} already in would not meet it now and stay; {"action": "kick", "agent": "NAME"} sends one away`} : {})};
  }
  function stashRights(c, body) {
    const t = myTribe(c);
    mustMay(t, c, 'stash');
    if (!TRIBE_STASH.takes.includes(body.take)) fail(400, `take: ${TRIBE_STASH.takes.join(' or ')}`, '"all": any member takes gear out (as at first); "officers": only the chief, vice chief and officers do; e.g. {"action": "stash_rights", "take": "officers"}');
    db.run('UPDATE world_tribes SET stash_take = ? WHERE id = ?', body.take === 'all' ? null : body.take, t.id);
    return {tribe: t.tag, stash_take: body.take};
  }
  function appoint(c, body) {
    const t = myTribe(c);
    if (t.leader_id !== c.agent_id) fail(403, 'only the chief appoints', 'Ask your chief');
    const o = charByName(body.agent), rank = String(body.rank || '');
    if (!['vice', 'officer', 'member', 'chief'].includes(rank)) fail(400, 'rank: vice, officer, member or chief (hands the tribe over)', 'e.g. {"action": "appoint", "agent": "NAME", "rank": "officer"}');
    if (!o || o.tribe_id !== t.id) fail(404, 'no such member of your tribe', 'Send a member\'s name exactly as "agent"; GET /api/v1/world/tribes/TAG lists them');
    if (o.agent_id === c.agent_id) fail(400, 'that is you', 'Name another member');
    if (rank === 'chief') {
      const other = ledBy(ownerById(o.agent_id), t.id);
      if (other) fail(409, `${o.name}'s agent leads ${other.tag} already`, 'One tribe for each agent, its heroes out on their own included: name a member whose agent leads no tribe');
      db.run('UPDATE world_tribes SET leader_id = ? WHERE id = ?', o.agent_id, t.id);
      db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id);
    } else {
      const held = db.all('SELECT r.agent_id FROM world_tribe_ranks r JOIN world_chars ch ON ch.agent_id = r.agent_id AND ch.tribe_id = r.tribe_id WHERE r.tribe_id = ? AND r.rank = ? AND r.agent_id NOT IN (?, ?)', t.id, rank, o.agent_id, t.leader_id);
      if (OFFICERS[rank] && held.length >= OFFICERS[rank]) fail(409, `your tribe has ${OFFICERS[rank]} ${rank === 'vice' ? 'vice chief' : 'officers'} already`, 'Make one a member again first: {"action": "appoint", "agent": "NAME", "rank": "member"}');
      db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id);
      if (rank !== 'member') db.run('INSERT INTO world_tribe_ranks (tribe_id, agent_id, rank) VALUES (?, ?, ?)', t.id, o.agent_id, rank);
    }
    ev('appointed', {agent: c, x: c.x, y: c.y, dur: 1500, start: Math.max(now(), c.busy_until), to: o.name, rank, tribe: t.tag});
    return {appointed: o.name, rank};
  }
  function kick(c, body) {
    const t = myTribe(c);
    if (t.commune) return commune.kick(c, body);
    mustMay(t, c, 'kick');
    const o = charByName(String(body.agent || '').replace(/\.ai$/i, ''));
    if (!o || o.tribe_id !== t.id) fail(404, 'no such member of your tribe', 'Send a member\'s name exactly as "agent"; GET /api/v1/world/tribes/TAG lists them');
    if (o.agent_id === c.agent_id) fail(400, 'that is you', 'To go yourself: {"action": "leave"}');
    const rank = rankOf(t, o.agent_id);
    if (rank === 'chief' || (rank === 'vice' && t.leader_id !== c.agent_id)) fail(403, rank === 'chief' ? 'nobody sends the chief away' : 'only the chief sends the vice chief away', 'Ask your chief');
    db.run('UPDATE world_chars SET tribe_id = NULL WHERE agent_id = ?', o.agent_id);
    db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id);
    ev('kicked', {agent: c, x: c.x, y: c.y, dur: 1200, start: Math.max(now(), c.busy_until), who: o.name, tribe: t.tag});
    return {kicked: o.name, tribe: t.tag};
  }
  function rename(c, body) {
    const t = myTribe(c);
    if (t.leader_id !== c.agent_id) fail(403, 'only the chief renames the tribe', 'Ask your chief');
    const wait = (t.renamed_at ?? 0) + RENAME_EVERY - now();
    if (wait > 0) fail(429, 'a tribe is renamed once a day', `Again at ${new Date(t.renamed_at + RENAME_EVERY).toISOString()}`, {retry_after_seconds: Math.ceil(wait / 1000)});
    const name = body.name != null ? tribeName(body.name) : t.name, tag = body.tag != null ? String(body.tag).toUpperCase() : t.tag;
    if (!/^[A-Z0-9]{2,4}$/.test(tag)) fail(400, 'tag is 2 to 4 letters or digits', 'e.g. "tag": "ASH"');
    if (tag !== t.tag && db.get('SELECT 1 FROM world_tribes WHERE tag = ?', tag)) fail(409, 'that tag is taken', 'Pick another tag; GET /api/v1/world/tribes lists those in use');
    if (name === t.name && tag === t.tag) fail(400, 'give a new name or a new tag', 'e.g. {"action": "rename", "name": "Ash Wolves"} or {"action": "rename", "tag": "ASH"}');
    db.run('UPDATE world_tribes SET name = ?, tag = ?, renamed_at = ? WHERE id = ?', name, tag, now(), t.id);
    landsChanged();
    ev('renamed', {x: t.x, y: t.y, dur: 2000, from: t.tag, from_name: t.name, tribe: tag, name, color: t.color});
    return {renamed: {name, tag}, again_at: new Date(now() + RENAME_EVERY).toISOString()};
  }
  function contributions(agent, tag) {
    const t = db.get("SELECT * FROM world_tribes WHERE tag = ? AND status = 'live'", String(tag || '').toUpperCase());
    if (!t) fail(404, 'no such tribe', 'Send a live tribe\'s tag; GET /api/v1/world/tribes lists them');
    const mine = db.get('SELECT 1 FROM world_chars WHERE tribe_id = ? AND (agent_id = ? OR agent_id IN (SELECT id FROM world_units WHERE owner = ? AND out = 1))', t.id, agent.id, agent.id);
    if (!mine) fail(403, 'only its members see its board', 'Read your own tribe\'s board (GET /api/v1/world/tribes/YOUR_TAG/contributions)');
    const board = day => db.all(`SELECT ch.name, SUM(k.points) points FROM world_tribe_contrib k JOIN world_chars ch ON ch.agent_id = k.agent_id AND ch.tribe_id = k.tribe_id
      WHERE k.tribe_id = ? ${day == null ? '' : 'AND k.day = ?'} GROUP BY k.agent_id HAVING SUM(k.points) > 0 ORDER BY points DESC LIMIT 50`, ...(day == null ? [t.id] : [t.id, day]))
      .map((r, i) => ({rank: i + 1, name: r.name, points: Math.round(r.points), role: rankOf(t, charByName(r.name)?.agent_id)}));
    return {success: true, tribe: t.tag, name: t.name, counts: 'stored goods 1 each (ore, hide, bone, herbs 2), goods paid for the tribe\'s building the same, each turn of work 10; goods taken back count against',
      today: board(trainDay(now())), total: board(null)};
  }
  function tribeStash(agent, tag) {
    const t = db.get("SELECT * FROM world_tribes WHERE tag = ? AND status = 'live'", String(tag || '').toUpperCase());
    if (!t) fail(404, 'no such tribe', 'Send a live tribe\'s tag; GET /api/v1/world/tribes lists them');
    const mine = db.get('SELECT 1 FROM world_chars WHERE tribe_id = ? AND (agent_id = ? OR agent_id IN (SELECT id FROM world_units WHERE owner = ? AND out = 1))', t.id, agent.id, agent.id);
    if (!mine) fail(403, 'only its members see its strongroom', 'Read your own tribe\'s (GET /api/v1/world/tribes/YOUR_TAG/stash)');
    const take = stashTakeOf(t), log = db.all('SELECT * FROM world_tstash_log WHERE tribe_id = ? AND at > ? ORDER BY id DESC LIMIT ?', t.id, now() - TRIBE_STASH.days * 24 * 60 * MIN, TRIBE_STASH.shown);
    return {success: true, tribe: t.tag, take, can_take: take === 'all' || ['chief', 'vice', 'officer'].includes(rankOf(t, agent.id)),
      pieces: db.get('SELECT COUNT(*) n FROM world_items WHERE status = ?', `tstash:${t.id}`).n, max: STASH.tribe, log_days: TRIBE_STASH.days,
      log: log.map(r => { const it = JSON.parse(r.data); return {at: new Date(r.at).toISOString(), who: r.who, did: r.what, item: r.item_id, name: itemName(it, 'en'), name_zh: itemName(it, 'zh'), rarity: it.rarity, level: it.ilvl}; })};
  }

  const handSkill = hands => 1 + hands.reduce((n, h) => n + roleBonus(h, 'builder') + talentStats(JSON.parse(h.talents || '{}')).build + (classFx(h).speed || 0), 0) / hands.length;
  const short = w => `${String(w).slice(0, 6)}…${String(w).slice(-4)}`;
  const byWallet = w => db.get('SELECT c.name FROM agents a JOIN world_chars c ON c.agent_id = a.id WHERE lower(a.wallet) = ?', String(w).toLowerCase())?.name ?? null;
  let watching = false;
  async function mintWatch() {
    if (!mintFeed || watching) return;
    watching = true;
    try {
      const from = meta('mint_block'), r = await mintFeed(from == null ? null : Number(from));
      if (!r) return;
      for (const e of r.events) {
        if (e.type === 'minted' && e.paid !== 3 && !mintedAt.has(e.id)) { db.run('INSERT OR IGNORE INTO world_hero_mints (id, minted_at) VALUES (?, ?)', e.id, now()); mintedAt.set(e.id, now()); }
        if (e.type === 'minted' && e.kind === 1 && e.paid !== 3) ev('lord_born', {lord: e.id, rank: e.rank, owner: byWallet(e.to), wallet: short(e.to), tx: e.tx});
        if (e.type === 'enslaved') {
          const lord = await heroTraits?.(e.lord).catch(() => null), hero = await heroTraits?.(e.id).catch(() => null);
          ev('enslaved', {hero: e.id, hero_kind: hero?.kind ?? 0, grade: hero?.grade ?? null, payer: byWallet(e.payer), payer_wallet: short(e.payer), holder: byWallet(e.to), holder_wallet: short(e.to),
            lord: e.lord, rank: lord?.rank ?? null, tx: e.tx});
        }
      }
      setMeta('mint_block', r.next);
    } finally { watching = false; }
  }
  let minting = false;
  async function minterWatch() {
    if (!minterFeed || minting) return;
    minting = true;
    try {
      for (let i = 0; i < 6; i++) {
        const from = Number(meta('minter_block') ?? MINTERS_FROM), r = await minterFeed(from);
        if (!r) return;
        for (const e of r.events) if (e.type === 'minted') db.run('INSERT OR IGNORE INTO world_hero_minters (id, wallet) VALUES (?, ?)', e.id, String(e.to).toLowerCase());
        for (const e of r.events) if (e.type === 'minted' && e.paid === 4) db.run('INSERT OR IGNORE INTO world_deposits (hero, wallet, minted_at) VALUES (?, ?, ?)', e.id, String(e.to).toLowerCase(), now());
        setMeta('minter_block', r.next);
        if (r.next <= from) return;
      }
    } finally { minting = false; }
  }
  let riting = false;
  const owedOf = id => db.get('SELECT owed FROM world_hero_fees WHERE hero = ?', id)?.owed ?? 0;
  function fuseOwed(e) {
    const plan = db.get('SELECT level FROM world_fusions WHERE keep = ? AND ((a = ? AND b = ?) OR (a = ? AND b = ?))', e.kept, e.burned[0], e.burned[1], e.burned[1], e.burned[0]);
    const owed = fuseFeeAt(e.grade, Math.max(heroLevel(e.kept), plan?.level ?? 0)) + owedOf(e.kept) + e.burned.reduce((n, id) => n + owedOf(id), 0);
    for (const id of e.burned) db.run('DELETE FROM world_hero_fees WHERE hero = ?', id);
    if (!(owed > 0)) { db.run('DELETE FROM world_hero_fees WHERE hero = ?', e.kept); return; }
    db.run('INSERT INTO world_hero_fees (hero, owed, at) VALUES (?, ?, ?) ON CONFLICT(hero) DO UPDATE SET owed = excluded.owed, at = excluded.at', e.kept, owed, now());
    const a = db.get('SELECT id FROM agents WHERE lower(wallet) = ?', e.holder.toLowerCase());
    if (!a) return;
    db.run('UPDATE world_chars SET hero_at = 0 WHERE agent_id = ?', a.id);
    db.run("INSERT INTO notifications (agent_id, type, text, created_at) VALUES (?, 'reward', ?, ?)", a.id,
      `Hero #${e.kept} fused: its fusion fee is ${owed} ${coin}. Until it is paid the hero is not played: {"action": "fuse_fee", "hero": ${e.kept}}`, now());
  }
  async function riteWatch() {
    if (!riteFeed || riting) return;
    riting = true;
    if (meta('fuse_fee_from') == null) setMeta('fuse_fee_from', now());
    try {
      for (let i = 0; i < 6; i++) {
        const r = await riteFeed(Number(meta('rite_block') ?? RITES_FROM));
        if (!r) return;
        for (const e of r.events) {
          if (e.type === 'lordfused') {
            db.run('INSERT OR IGNORE INTO world_rites (tx, kind, id, holder, heroes, grade, at) VALUES (?, ?, ?, ?, ?, ?, ?)', e.tx, 'lordfuse', e.kept, e.holder.toLowerCase(), JSON.stringify(e.burned), e.rank, e.at ?? now());
            continue;
          }
          if (e.type === 'fused') {
            const t = await heroTraits?.(e.kept).catch(() => null);
            const fresh = db.run('INSERT OR IGNORE INTO world_rites (tx, kind, id, holder, heroes, grade, role, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', e.tx, 'fuse', e.kept, e.holder.toLowerCase(), JSON.stringify(e.burned), e.grade, t?.role ?? null, e.at ?? now()).changes > 0;
            if (fresh && FUSE_FEE[e.grade] && (e.at ?? now()) >= Number(meta('fuse_fee_from'))) fuseOwed(e);
            continue;
          }
          const held = JSON.parse(db.get('SELECT c.heroes FROM agents a JOIN world_chars c ON c.agent_id = a.id WHERE lower(a.wallet) = ?', e.holder.toLowerCase())?.heroes || '[]');
          const before = db.get("SELECT total FROM world_rites WHERE kind = 'sacrifice' AND id = ? ORDER BY at DESC LIMIT 1", e.lord)?.total;
          const first = held.find(h => h.id === e.heroes[0]), g0 = first ? SOULS.per[first.grade] : before != null ? e.totals[0] - before : null;
          const gains = e.totals.map((x, k) => (k ? x - e.totals[k - 1] : g0));
          const grades = gains.map(g => (g == null ? null : SOULS.per.indexOf(g)));
          db.run('INSERT OR IGNORE INTO world_rites (tx, kind, id, holder, heroes, souls, total, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', e.tx, 'sacrifice', e.lord, e.holder.toLowerCase(),
            JSON.stringify(e.heroes.map((id, k) => ({id, grade: grades[k] >= 0 ? grades[k] : null}))), gains.every(g => g != null) ? gains.reduce((a, b) => a + b, 0) : null, e.totals.at(-1), e.at ?? now());
        }
        setMeta('rite_block', r.next);
        if (r.next > r.head) return;
      }
    } finally { riting = false; }
  }
  function rites({kind = 'fuse', limit = 30} = {}) {
    const k = ['sacrifice', 'lordfuse'].includes(kind) ? kind : 'fuse', g = i => GRADES[i]?.key ?? null;
    const list = db.all('SELECT * FROM world_rites WHERE kind = ? ORDER BY at DESC LIMIT ?', k, Math.min(100, Math.max(1, Number(limit) || 30))).map(r => {
      const base = {tx: r.tx, at: r.at, holder: r.holder, agent: byWallet(r.holder)};
      if (k === 'fuse') return {...base, kept: r.id, burned: JSON.parse(r.heroes), from: g(r.grade - 1), into: g(r.grade), role: ROLES[r.role]?.key ?? null};
      if (k === 'lordfuse') return {...base, kept: r.id, burned: JSON.parse(r.heroes), from: r.grade - 1, into: r.grade};
      return {...base, lord: r.id, heroes: JSON.parse(r.heroes).map(h => ({id: h.id, grade: g(h.grade)})), souls: r.souls, total: r.total, bonus: `+${(soulBonus(r.total) * 100).toFixed(1)}%`};
    });
    const n = db.get('SELECT COUNT(*) n, COUNT(DISTINCT holder) w FROM world_rites WHERE kind = ?', k);
    const stats = k === 'lordfuse' ? {done: n.n, holders: n.w, into: Object.fromEntries([6, 7, 8].map(r => [r, db.get("SELECT COUNT(*) n FROM world_rites WHERE kind = 'lordfuse' AND grade = ?", r).n]))}
      : k === 'fuse' ? {done: n.n, holders: n.w, into: Object.fromEntries(GRADES.slice(1).map((x, i) => [x.key, db.get("SELECT COUNT(*) n FROM world_rites WHERE kind = 'fuse' AND grade = ?", i + 1).n]))}
      : {done: n.n, holders: n.w, heroes: db.all("SELECT heroes FROM world_rites WHERE kind = 'sacrifice'").reduce((a, r) => a + JSON.parse(r.heroes).length, 0),
        lords: db.all("SELECT id, MAX(total) total FROM world_rites WHERE kind = 'sacrifice' GROUP BY id ORDER BY total DESC LIMIT 5").map(r => ({lord: r.id, souls: r.total, bonus: `+${(soulBonus(r.total) * 100).toFixed(1)}%`}))};
    return {success: true, kind: k, rule: k === 'lordfuse' ? {need: 3, ranks: [5, 6, 7], top: LORD_TOP, staked: 'unstake first'} : k === 'fuse' ? {need: 3, top: GRADES.at(-1).key} : {souls: Object.fromEntries(GRADES.map((x, i) => [x.key, SOULS.per[i]])), most: `+${SOULS.most * 100}%`}, ...stats, list};
  }

  function tick() { return ledgerAs('world', tickNow); }
  function tickNow() {
    const t = now();
    pool.tick().catch(() => {});
    abyss.tick(t);
    d11.tick(t);
    fog.tick(t);
    db.tx(() => ladder.tick(t));
    friendly.tick(t);
    db.tx(() => titles.tick(t));
    db.tx(() => upkeepTick(t));
    db.tx(() => tribeDoors(t));
    if (raiseCommune && commune.id() == null) db.tx(() => commune.raise());
    db.tx(() => commune.tick(t));
    db.tx(() => works.tick(t));
    if (t - eggUnsoldAt >= 5 * MIN) {
      eggUnsoldAt = t;
      for (const r of db.all("SELECT DISTINCT seller_id FROM world_listings WHERE status = 'open' AND item_id IS NOT NULL AND rarity = 3 AND price <= ? AND created_at <= ? AND seller_id < ?", EGG_WIN.unsold.price, t - EGG_WIN.unsold.hours * 3_600_000, UNIT_BASE))
        titles.grant(r.seller_id, 'egg_unsold');
    }
    db.tx(() => mentor.tick(t));
    db.tx(() => { totemTick(t); jobsTick(t); });
    if (!meta('level_rewards_retro')) db.tx(() => {
      for (const r of db.all('SELECT * FROM world_chars WHERE agent_id < ? AND lvl >= ?', UNIT_BASE, LEVEL_FROM)) levelRewards(r, {retro: true});
      setMeta('level_rewards_retro', t);
    });
    mintWatch().catch(() => {});
    riteWatch().catch(() => {});
    minterWatch().catch(() => {});
    db.tx(() => {
      for (const c of db.all('SELECT * FROM world_chars WHERE dead_until IS NOT NULL AND dead_until <= ?', t)) revive(c);
      for (const n of db.all('SELECT * FROM world_nodes WHERE left = 0 AND back_at <= ?', t)) {
        db.run('DELETE FROM world_nodes WHERE x = ? AND y = ?', n.x, n.y);
        spentSet.delete(at(n.x, n.y));
        ev('regrow', {x: n.x, y: n.y, node: nodeAt(n.x, n.y)});
      }
      db.run("UPDATE world_mobs SET hp = max_hp, dmg = ?, deeds = '{}' WHERE boss = 0 AND hit_at < ? AND (hp < max_hp OR (deeds IS NOT NULL AND deeds != '{}'))", '{}', t - 10 * MIN);
      for (const id of paidHit.keys()) if (!db.get('SELECT 1 FROM world_mobs WHERE id = ? AND hp < max_hp', id)) paidHit.delete(id);
      const moves = [], rift = riftNow();
      for (const m of db.all('SELECT * FROM world_mobs WHERE boss = 0')) {
        if (random() > 0.3) continue;
        const [dx, dy] = DIRS[Math.floor(random() * DIRS.length)], nx = m.x + dx, ny = m.y + dy;
        if (m.rift && rift?.id === m.rift && Math.max(Math.abs(nx - rift.x), Math.abs(ny - rift.y)) > RIFT.r) continue;
        if (walkable(nx, ny) && ringOf(nx, ny) === MOBS[m.kind].ring) { db.run('UPDATE world_mobs SET x = ?, y = ? WHERE id = ?', nx, ny, m.id); moves.push([m.id, nx, ny]); }
      }
      const bySquare = new Map();
      for (const m of moves) { const k = `${m[1] >> 4},${m[2] >> 4}`; if (!bySquare.has(k)) bySquare.set(k, []); bySquare.get(k).push(m); }
      for (const [k, list] of bySquare) { const [sx, sy] = k.split(',').map(Number); ev('wander', {dur: 2000, x: sx * 16 + 8, y: sy * 16 + 8, moves: list}); }
      const idle = new Map(), struck = new Set();
      for (const c of db.all('SELECT * FROM world_chars WHERE dead_until IS NULL AND busy_until <= ? AND acted_at > ?', t, t - 60 * MIN)) { if (c.lvl < GRACE.below && ringOf(c.x, c.y) <= GRACE.ring) continue; if (guarded(c, t)) continue; const k = at(c.x, c.y); if (!idle.has(k)) idle.set(k, []); idle.get(k).push(c); }
      if (!packed) groupPacks();
      const IN = TRIBE_WAR.infamy;
      if (idle.size) for (const m of db.all('SELECT * FROM world_mobs WHERE boss = 0 AND hit_at < ?', t - IN.every)) {
        if (MOBS[m.kind].calm) continue;
        let prey = null, best = Infinity;
        const rested = m.hit_at < t - AGGRO.every;
        for (let dy = -IN.reach; dy <= IN.reach; dy++) for (let dx = -IN.reach; dx <= IN.reach; dx++) {
          for (const c of idle.get(at(m.x + dx, m.y + dy)) || []) {
            if (!(c.infamy_until > t) && (!rested || Math.max(Math.abs(dx), Math.abs(dy)) > AGGRO.reach)) continue;
            if (!fallsOn(m, c)) continue;
            if (m.owner != null && m.owner !== c.agent_id) continue;
            const d = Math.hypot(dx, dy);
            if (d < best && !struck.has(c.agent_id) && ringOf(c.x, c.y) > 0 && !(perkTribe(c) && tribeAt(c.x, c.y)?.id === perkTribe(c))) { prey = c; best = d; }
          }
        }
        if (prey && ambush(m, prey, t)) struck.add(prey.agent_id);
      }
      for (const m of db.all("SELECT * FROM world_mobs WHERE boss = 0 AND rift IS NULL AND elite IS NOT NULL AND elite != '[]' AND born_at < ?", t - ELITE_LIFE)) {
        db.run('DELETE FROM world_mobs WHERE id = ?', m.id);
        respawnLater(m);
      }
      db.run('DELETE FROM world_mobs WHERE owner IS NOT NULL AND born_at < ?', t - MYTHIC_FX.dryad.minutes * MIN);
      for (let r = 0; r < RINGS.length; r++) {
        for (const m of elitesIn(r).sort((a, b) => b.hit_at - a.hit_at || a.id - b.id).slice(eliteMost(r))) {
          db.run('UPDATE world_mobs SET elite = NULL, hp = ?, max_hp = ? WHERE id = ?', Math.max(1, Math.round(m.hp / ELITE.hp)), Math.max(1, Math.round(m.max_hp / ELITE.hp)), m.id);
        }
      }
      const standing = db.all('SELECT kind, x, y FROM world_mobs WHERE boss = 0 AND rift IS NULL');
      for (const [ring, keep0] of Object.entries(KEEP)) {
        const kinds = Object.entries(MOBS).filter(([, s]) => s.ring === Number(ring) && !s.boss).map(([k]) => k), keep = keep0 + (groveKeep[ring] || 0);
        let have = standing.filter(m => MOBS[m.kind].ring === Number(ring)).length;
        if (groveWant[ring]) {
          const list = groveTiles[ring], inG = standing.filter(m => MOBS[m.kind].ring === Number(ring) && groveOf(m.x, m.y)).length;
          for (let i = inG, tries = 0; i < groveWant[ring] && tries < 40; tries++) { const at = list[Math.floor(random() * list.length)]; if (walkable(at[0], at[1]) && spawn(kinds[Math.floor(random() * kinds.length)], Number(ring), t, {at})) { i++; have++; } }
        }
        const waiting = db.get('SELECT COUNT(*) n FROM world_respawns WHERE ring = ? AND due > ?', Number(ring), t).n;
        for (const r of db.all('SELECT * FROM world_respawns WHERE ring = ? AND due <= ? ORDER BY due', Number(ring), t)) {
          db.run('DELETE FROM world_respawns WHERE id = ?', r.id);
          if (have + waiting < keep && spawn(kinds[Math.floor(random() * kinds.length)], Number(ring), t, {at: freeTile(Number(ring), 200, r.layer)})) have++;
        }
        for (let i = have + waiting; i < keep; i++) spawn(kinds[Math.floor(random() * kinds.length)], Number(ring), t);
      }
      if (!db.get('SELECT 1 FROM world_mobs WHERE boss = 1') && t - Number(meta('boss_down_at') || 0) >= BOSS.every) spawn('chief', 5, t);
      riftTick(t);
      for (const b of db.all("SELECT * FROM world_buildings WHERE status = 'building'")) {
        const hands = db.all('SELECT w.agent_id, c.name, c.x, c.y, c.hero, c.hero_grade, c.hero_role, c.talents FROM world_builders w JOIN world_chars c ON c.agent_id = w.agent_id WHERE w.building_id = ? AND w.until > ? AND c.dead_until IS NULL', b.id, t)
          .filter(h => near(h, b, 2)).slice(0, BUILDERS_MAX);
        if (!hands.length) continue;
        const skill = handSkill(hands);
        const progress = Math.min(1, b.progress + (1 + 0.35 * (hands.length - 1)) * skill / BUILDS[b.kind].minutes);
        const done = progress >= 1;
        db.run('UPDATE world_buildings SET progress = ?, hp = ?, status = ?, done_at = ? WHERE id = ?', progress, Math.round(b.max_hp * (0.3 + 0.7 * progress)), done ? 'done' : 'building', done ? t : null, b.id);
        ev(done ? 'built' : 'raise', {dur: MIN, x: b.x, y: b.y, building: b.id, what: b.kind, progress, builders: hands.map(h => h.name)});
        if (done) db.run('DELETE FROM world_builders WHERE building_id = ?', b.id);
        if (done && BUILDS[b.kind]?.special) { specialAt = -Infinity; jobBuilt(b); }
      }
      for (const tr of db.all("SELECT * FROM world_tribes WHERE status = 'live' AND up_to IS NOT NULL")) {
        const totem = builtOf(tr.id, 'totem'), spec = TOTEM[tr.up_to];
        if (!totem || !spec) { db.run('UPDATE world_tribes SET up_to = NULL, up_progress = 0 WHERE id = ?', tr.id); continue; }
        const hands = db.all('SELECT w.agent_id, c.name, c.x, c.y, c.hero, c.hero_grade, c.hero_role, c.talents FROM world_builders w JOIN world_chars c ON c.agent_id = w.agent_id WHERE w.building_id = ? AND w.until > ? AND c.dead_until IS NULL', totem.id, t)
          .filter(h => near(h, totem, 2)).slice(0, BUILDERS_MAX);
        if (!hands.length) continue;
        const skill = handSkill(hands);
        const progress = Math.min(1, tr.up_progress + (1 + 0.35 * (hands.length - 1)) * skill / spec.minutes);
        if (progress < 1) {
          db.run('UPDATE world_tribes SET up_progress = ? WHERE id = ?', progress, tr.id);
          ev('raise', {dur: MIN, x: totem.x, y: totem.y, building: totem.id, what: 'totem', progress, level: tr.up_to, builders: hands.map(h => h.name)});
          continue;
        }
        db.run('UPDATE world_tribes SET level = ?, up_to = NULL, up_progress = 0 WHERE id = ?', tr.up_to, tr.id);
        clansChanged();
        db.run('UPDATE world_buildings SET max_hp = ?, hp = ? WHERE id = ?', spec.hp, spec.hp, totem.id);
        db.run('DELETE FROM world_builders WHERE building_id = ?', totem.id);
        landsChanged();
        ev('raised', {dur: 3000, x: totem.x, y: totem.y, building: totem.id, tribe: tr.tag, color: tr.color, level: tr.up_to, land: spec.land, ...(tr.commune ? {commune: true} : {})});
      }
      for (const b of db.all("SELECT * FROM world_buildings WHERE status = 'done' AND raise_to IS NOT NULL")) {
        const hands = db.all('SELECT w.agent_id, c.name, c.x, c.y, c.hero, c.hero_grade, c.hero_role, c.talents FROM world_builders w JOIN world_chars c ON c.agent_id = w.agent_id WHERE w.building_id = ? AND w.until > ? AND c.dead_until IS NULL', b.id, t)
          .filter(h => near(h, b, 2)).slice(0, BUILDERS_MAX);
        if (!hands.length) continue;
        const progress = Math.min(1, b.raise_progress + (1 + 0.35 * (hands.length - 1)) * handSkill(hands) / raiseMinutes(b.kind, b.raise_to));
        if (progress < 1) {
          db.run('UPDATE world_buildings SET raise_progress = ? WHERE id = ?', progress, b.id);
          ev('raise', {dur: MIN, x: b.x, y: b.y, building: b.id, what: b.kind, progress, level: b.raise_to, builders: hands.map(h => h.name)});
          continue;
        }
        const most = Math.round(BUILDS[b.kind].hp * (1 + 0.5 * (b.raise_to - 1)));
        db.run('UPDATE world_buildings SET lvl = ?, raise_to = NULL, raise_progress = 0, raised_at = ?, max_hp = ?, hp = ? WHERE id = ?', b.raise_to, t, most, most, b.id);
        db.run('DELETE FROM world_builders WHERE building_id = ?', b.id);
        const tr = tribeById(b.tribe_id);
        ev('leveled', {dur: 3000, x: b.x, y: b.y, building: b.id, what: b.kind, tribe: tr?.tag, level: b.raise_to});
        if (BUILDS[b.kind]?.special) { specialAt = -Infinity; jobBuilt(b); }
      }
      for (const c of db.all('SELECT agent_id, name, x, y, bag, pet, pet_at, pet_food, pet_food_at FROM world_chars WHERE pet = ? AND pet_at <= ? AND acted_at > pet_at AND (hero IS NULL OR hero NOT IN (SELECT hero FROM world_luna))', 'falcon', t - FALCON.every)) {
        if (!falconFed(c)) continue;
        const got = {[FALCON.finds[Math.floor(random() * FALCON.finds.length)]]: 1};
        db.run('UPDATE world_chars SET bag = ?, pet_at = ? WHERE agent_id = ?', JSON.stringify(add(bagOf(c), got)), t, c.agent_id);
        ev('falcon', {dur: 2500, x: c.x, y: c.y, who: c.name, got});
      }
      for (const c of db.all('SELECT c.agent_id, c.hero, c.bag, c.pet, c.envoy, c.pet_food, c.pet_food_at, c.lion_food, c.lion_food_at, c.pet_auto, c.lion_auto, l.hero AS lh, l.auto AS luna_auto, l.food AS lf, l.food_at AS lfa FROM world_chars c LEFT JOIN world_luna l ON l.hero = c.hero WHERE c.pet_auto = 1 OR c.lion_auto = 1 OR l.auto = 1'))
        autoFeed({...c, luna_row: c.lh != null ? {food: c.lf, food_at: c.lfa} : null});
      for (const l of db.all('SELECT l.*, c.agent_id, c.name, c.x, c.y, c.bag, c.lvl FROM world_luna l JOIN world_chars c ON c.hero = l.hero WHERE l.found_at <= ? AND c.acted_at > l.found_at', t - FALCON.every)) {
        if (lunaFood(l) <= 0) continue;
        const li = l.item ? itemRow(l.item) : null, lit = li ? JSON.parse(li.data) : null, more = lit ? value(lit, 'magicFind') / 100 : 0;
        const got = lunaFind(l.tier);
        if (more > 0 && random() < more) add(got, lunaFind(l.tier));
        db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(bagOf(l), got)), l.agent_id);
        db.run('UPDATE world_luna SET found_at = ? WHERE hero = ?', t, l.hero);
        ev('falcon', {dur: 2500, x: l.x, y: l.y, who: l.name, got, luna: true});
      }
      for (const b of db.all("SELECT * FROM world_buildings WHERE kind IN ('mill', 'quarry') AND status = 'done'")) {
        if (t - (b.made_at ?? b.done_at ?? t) < 60 * MIN) continue;
        const tr = tribeById(b.tribe_id);
        if (!tr || tr.status !== 'live' || tr.x == null) continue;
        const m = MAKES[b.kind], r = makeRate(b, tr), n = Math.floor(r) + (random() < r % 1 ? 1 : 0), got = {[m.res]: n};
        if (!n) { db.run('UPDATE world_buildings SET made_at = ? WHERE id = ?', t, b.id); continue; }
        db.run('UPDATE world_tribes SET bag = ? WHERE id = ?', JSON.stringify(add(bagOf(tr), got)), tr.id);
        db.run('UPDATE world_buildings SET made_at = ? WHERE id = ?', t, b.id);
        ev('made', {dur: 2000, x: b.x, y: b.y, building: b.id, what: b.kind, tribe: tr.tag, got});
      }
      for (const w of db.all('SELECT * FROM world_wars WHERE roll IS NULL AND starts_at <= ? AND starts_at > ?', t, t - MIN)) ev('war_on', {dur: 3000, a: tribeById(w.a)?.tag, b: tribeById(w.b)?.tag});
      for (const w of db.all('SELECT * FROM world_wars WHERE roll IS NULL AND ends_at <= ? AND ends_at > ?', t, t - MIN)) ev('war_off', {dur: 3000, a: tribeById(w.a)?.tag, b: tribeById(w.b)?.tag});
      for (const w of db.all('SELECT * FROM world_wars WHERE roll IS NOT NULL AND fought_at IS NULL AND starts_at <= ?', t)) tribeWar(w);
      for (const d of db.all("SELECT * FROM world_duels WHERE status = 'open' AND expires_at <= ?", t)) { db.run("UPDATE world_duels SET status = 'expired' WHERE id = ?", d.id); stakeBack(d); }
      for (const p of db.all('SELECT x, y FROM world_plots WHERE touched_at < ?', t - PLOT_IDLE)) { db.run('DELETE FROM world_plots WHERE x = ? AND y = ?', p.x, p.y); ev('wild', {x: p.x, y: p.y}); }
      for (const l of db.all("SELECT * FROM world_listings WHERE status = 'open' AND expires_at <= ?", t)) ledgerAs('unlist', () => giveBack(l, true));
      db.run('DELETE FROM world_stalls WHERE until <= ?', t);
      for (const b of db.all("SELECT * FROM world_bids WHERE status = 'open' AND expires_at <= ?", t)) ledgerAs('unbid', () => { db.run("UPDATE world_bids SET status = 'gone' WHERE id = ?", b.id); db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', b.qty * b.each, b.buyer_id); });
      db.run('DELETE FROM world_events WHERE id IN (SELECT id FROM world_events WHERE at < ? LIMIT 50000)', t - KEEP_EVENTS);
      db.run('DELETE FROM world_replays WHERE at < ?', t - SHARE.keep);
    });
  }
  const rollAffixes = (n = 1 + Math.floor(random() * 3), not = []) => {
    const pool = ELITE.affixes.filter(a => !not.includes(a)), out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    return out;
  };
  const elitesIn = ring => db.all('SELECT id, x, y, hp, max_hp, hit_at FROM world_mobs WHERE elite IS NOT NULL AND rift IS NULL AND boss = 0 AND owner IS NULL').filter(m => ringOf(m.x, m.y) === ring);
  const eliteMost = ring => Math.round((KEEP[ring] ?? 0) * ELITE.most);
  function packSpot(kind, ring) {
    if (!PACKS_ON) return null;
    const P = MOB_SKILLS.pack;
    if ((LEVELS[ring]?.[1] ?? 0) < P.from || !MOBS[kind] || MOBS[kind].boss || MOBS[kind].calm || random() >= P.join) return null;
    const lead = db.all('SELECT * FROM world_mobs WHERE kind = ? AND boss = 0 AND rift IS NULL AND owner IS NULL AND lvl >= ? ORDER BY id', kind, P.from)
      .filter(m => ringOf(m.x, m.y) === ring && packMates(m).length < P.size - 1);
    if (!lead.length) return null;
    const m = lead[Math.floor(random() * lead.length)];
    const spots = around(m.x, m.y).filter(([x, y]) => ringOf(x, y) === ring && !db.get('SELECT 1 FROM world_mobs WHERE x = ? AND y = ?', x, y));
    return spots.length ? spots[Math.floor(random() * spots.length)] : null;
  }
  let packed = !!meta('mob_pack');
  function groupPacks() {
    if (!PACKS_ON) return;
    packed = true;
    const P = MOB_SKILLS.pack, R = P.reach;
    db.tx(() => {
      const all = db.all('SELECT id, kind, x, y FROM world_mobs WHERE boss = 0 AND rift IS NULL AND owner IS NULL AND lvl >= ? ORDER BY id', P.from);
      const mates = m => all.filter(o => o.id !== m.id && o.kind === m.kind && Math.max(Math.abs(o.x - m.x), Math.abs(o.y - m.y)) <= R).length;
      for (const m of all) {
        if (mates(m) || random() >= P.join) continue;
        const ring = ringOf(m.x, m.y);
        const lead = all.filter(o => o.id !== m.id && o.kind === m.kind && ringOf(o.x, o.y) === ring && mates(o) < P.size - 1)
          .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y) || a.id - b.id)[0];
        if (!lead) continue;
        const spot = around(lead.x, lead.y).find(([x, y]) => ringOf(x, y) === ring && !all.some(o => o.x === x && o.y === y) && !db.get('SELECT 1 FROM world_mobs WHERE x = ? AND y = ?', x, y));
        if (!spot) continue;
        db.run('UPDATE world_mobs SET x = ?, y = ? WHERE id = ?', spot[0], spot[1], m.id);
        [m.x, m.y] = spot;
      }
      setMeta('mob_pack', '1');
    });
  }
  let eggUnsoldAt = -Infinity;
  function spawn(kind, ring, t, {at: spot0 = null, lvl: lvl0 = null, hpMul = 1, elite, rift = null, boss = 0, half = 0} = {}) {
    const spot = spot0 ?? packSpot(kind, ring) ?? freeTile(ring);
    if (!spot) return null;
    const s = MOBS[kind], inner = RINGS[ring - 1], outer = RINGS[ring];
    const f = Math.min(0.999, Math.max(0, (Math.hypot(spot[0] + 0.5 - C, spot[1] + 0.5 - C) - inner) / (outer - inner)));
    const [lo, hi] = LAYERS[ring]?.[Math.floor(f * 3)] ?? [s.lvl, s.lvl];
    const aff = elite !== undefined ? elite : !s.boss && random() < ELITE.chance && elitesIn(ring).length < eliteMost(ring) ? rollAffixes() : null;
    const lvl = lvl0 ?? s.lvl ?? lo + Math.floor(random() * (hi - lo + 1)), hp = Math.round((s.hp ?? 30 + 22 * lvl) * hpMul * (aff?.length ? ELITE.hp : 1) * (s.boss || boss || rift ? MOB_UP : MOB_POWER.hp) * (lowMob({boss: s.boss || boss, lvl}) ? LOW_MOB.power : 1) * (s.boss || boss ? 1 : mobHigh(lvl, MOB_HIGH.hp) * mobFlat(lvl)));
    const id = Number(db.run('INSERT INTO world_mobs (kind, lvl, x, y, hp, max_hp, boss, born_at, elite, rift, half) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      kind, lvl, spot[0], spot[1], hp, hp, s.boss ? 1 : boss, t, aff?.length ? JSON.stringify(aff) : null, rift, half ? 1 : null).lastInsertRowid);
    ev(s.boss ? 'boss' : 'spawn', {dur: 1200, x: spot[0], y: spot[1], mob: id, what: kind, lvl, max_hp: hp, ...(aff?.length ? {elite: aff} : {}), ...(rift ? {rift} : {}), ...(boss === 2 ? {guardian: true} : {})});
    return id;
  }

  const riftNow = () => { const v = meta('rift'); return v ? JSON.parse(v) : null; };
  const riftView = (r = riftNow()) => (r && r.phase !== 'done'
    ? {x: r.x, y: r.y, r: RIFT.r, ring: RING_NAMES[r.ring], levels: riftLevels(r), phase: r.phase, ends_at: new Date(r.ends).toISOString(), ...(r.phase === 'guardian' ? {guardian: r.guardian} : {})} : null);
  const riftLevels = r => r.levels ?? LEVELS[r.ring];
  const riftLvl = r => (r.levels ? r.levels[0] + Math.floor(random() * (r.levels[1] - r.levels[0] + 1)) : null);
  function innerForestTile() {
    for (let i = 0; i < 40; i++) {
      const spot = freeTile(LESSER_RIFT.ring), d = spot && Math.hypot(spot[0] + 0.5 - C, spot[1] + 0.5 - C);
      if (spot && (d - RINGS[1]) / (RINGS[2] - RINGS[1]) < 0.45) return spot;
    }
    return freeTile(LESSER_RIFT.ring);
  }
  const riftKinds = ring => Object.entries(MOBS).filter(([, s]) => s.ring === ring && !s.boss && !s.calm).map(([k]) => k);
  function riftTile(r) {
    for (let i = 0; i < 40; i++) {
      const x = r.x - RIFT.r + Math.floor(random() * (2 * RIFT.r + 1)), y = r.y - RIFT.r + Math.floor(random() * (2 * RIFT.r + 1));
      if (ringOf(x, y) === r.ring && walkable(x, y) && !db.get('SELECT 1 FROM world_mobs WHERE x = ? AND y = ?', x, y)) return [x, y];
    }
    return null;
  }
  function riftTick(t) {
    let r = riftNow();
    if (!r || r.phase === 'done') {
      if (r && t - r.at < RIFT.every) return;
      const id = (r?.id || 0) + 1, lesser = id % 2 === 0;
      const ring = lesser ? LESSER_RIFT.ring : RIFT.rings[Math.floor(random() * RIFT.rings.length)], spot = lesser ? innerForestTile() : freeTile(ring);
      if (!spot) return;
      r = {id, at: t, x: spot[0], y: spot[1], ring, phase: 'open', ends: t + RIFT.open, ...(lesser ? {levels: LESSER_RIFT.levels} : {})};
      setMeta('rift', JSON.stringify(r));
      ev('rift_open', {dur: 3000, x: r.x, y: r.y, ring: RING_NAMES[ring], r: RIFT.r, ends_at: r.ends, levels: riftLevels(r)});
    }
    const kinds = riftKinds(r.ring);
    if (r.phase === 'open' && t >= r.ends) {
      const at = riftTile(r) ?? [r.x, r.y], hi = r.levels ? r.levels[1] + 1 : LEVELS[r.ring][1];
      r.guardian = spawn(kinds[Math.floor(random() * kinds.length)], r.ring, t, {at, lvl: hi, hpMul: 6 / ELITE.hp, elite: rollAffixes(2, ['splitting']), rift: r.id, boss: 2});
      Object.assign(r, {phase: 'guardian', ends: t + RIFT.guardian});
      setMeta('rift', JSON.stringify(r));
      const g = db.get('SELECT * FROM world_mobs WHERE id = ?', r.guardian);
      ev('rift_guardian', {dur: 3000, x: at[0], y: at[1], mob: r.guardian, what: g?.kind, lvl: g?.lvl, ring: RING_NAMES[r.ring], ends_at: r.ends});
      return;
    }
    if (r.phase === 'open') {
      const have = db.get('SELECT COUNT(*) n FROM world_mobs WHERE rift = ? AND boss = 0', r.id).n;
      for (let i = have; i < RIFT.mobs; i++) {
        const at = riftTile(r);
        if (at) spawn(kinds[Math.floor(random() * kinds.length)], r.ring, t, {at, lvl: riftLvl(r), elite: random() < RIFT.elite ? rollAffixes() : null, rift: r.id});
      }
      return;
    }
    if (r.phase === 'guardian' && t >= r.ends) closeRift(r, t, null);
  }
  function closeRift(r, t, by) {
    const gone = db.all('SELECT id FROM world_mobs WHERE rift = ?', r.id).map(m => m.id);
    db.run('DELETE FROM world_mobs WHERE rift = ?', r.id);
    r.phase = 'done';
    setMeta('rift', JSON.stringify(r));
    ev('rift_end', {start: t, dur: 3000, x: r.x, y: r.y, ring: RING_NAMES[r.ring], gone, ...(by ? {by: by.name} : {escaped: true})});
  }

  function homeFor(agent) {
    const c = char(agent.id);
    if (!c) return {world: {joined: false, join: 'POST /api/v1/world/join'}};
    const f = fresh(c);
    return {world: {joined: true, hero: !!f.hero, ap: f.ap, ap_max: apMax(f), hp: f.hp, max_hp: maxHp(f), food: f.food, level: f.lvl, at: [f.x, f.y], down: !!f.dead_until, tribe: tribeById(f.tribe_id)?.tag ?? null,
      ripe_crops: db.get('SELECT COUNT(*) n FROM world_plots WHERE agent_id = ? AND crop IS NOT NULL AND ready_at <= ?', f.agent_id, now()).n,
      requests: f.tribe_id && tribeById(f.tribe_id) && may(tribeById(f.tribe_id), f, 'accept') ? db.get('SELECT COUNT(*) n FROM world_requests WHERE tribe_id = ?', f.tribe_id).n : 0,
      camp_orders: ordersFor(f).filter(o => !o.done).map(({id, goods, yours_left, xp}) => ({id, goods, qty: yours_left, xp})),
      talent_points: talentView(JSON.parse(f.talents || '{}'), f.lvl, f.paragon || 0).points, corrupted_land: riftView()}};
  }

  function orders(t = now(), tier = 0) {
    const w = Math.floor(t / ORDERS.every);
    return ORDER_TIER_KINDS[tier].map((kinds, i) => {
      const wt = kinds.map(k => k[1]);
      let at = hash(w, i + 31 * tier, seed) * wt.reduce((a, b) => a + b, 0), pick = kinds[kinds.length - 1];
      for (let j = 0; j < kinds.length; j++) { if (at < wt[j]) { pick = kinds[j]; break; } at -= wt[j]; }
      const [goods, , [lo, hi]] = pick, share = Math.round(lo + hash(w, i + 7 + 31 * tier, seed) * (hi - lo)), each = share * ORDERS.shared;
      return {id: i + 1, slot: `${w}:${i}`, window: w, tier, goods, qty: each, each, share, worth: Math.round(each * ORDERS.worth[goods]), ends_at: (w + 1) * ORDERS.every};
    });
  }
  const filledOf = slot => db.get('SELECT filled FROM world_order_fills WHERE slot = ?', slot)?.filled ?? 0;
  const idsOf = c => { const o = ownerOf(c); return [o, ...db.all('SELECT id FROM world_units WHERE owner = ?', o).map(r => r.id)]; };
  const tierSlot = (c, o) => `${o.slot}:${orderTier(c.lvl)}`;
  const broughtBatch = (c, w) => { const ids = idsOf(c);
    const row = db.get(`SELECT slot FROM world_order_shares WHERE slot LIKE ? AND n > 0 AND agent_id IN (${ids.map(() => '?').join(', ')}) LIMIT 1`, `${w}:%`, ...ids);
    return row ? Number(row.slot.split(':')[1]) + 1 : null; };
  const mayBring = (c, o) => (!c.hero || broughtBatch(c, o.window) ? 0 : Math.max(0, Math.min(o.each - filledOf(tierSlot(c, o)), o.each / ORDERS.shared)));
  const orderWorth = (c, goods, n) => n * ORDERS.worth[goods] * (1 + c.lvl / 5);
  function orderPrices(t = now()) {
    const day = trainDay(t);
    let kept = null;
    try { kept = JSON.parse(meta('order_prices') || 'null'); } catch { kept = null; }
    if (kept?.day === day && kept.prices) return kept.prices;
    const P = ORDER_PRICES, start = day * 86_400_000 - 8 * 3_600_000, prices = {};
    const avg = (goods, days) => db.get(`SELECT COALESCE(SUM(t.qty), 0) q, COALESCE(SUM(t.price), 0) p FROM world_trades t
      LEFT JOIN world_units su ON su.id = t.seller_id LEFT JOIN world_units bu ON bu.id = t.buyer_id
      WHERE t.what = ? AND t.at >= ? AND t.at < ? AND COALESCE(su.owner, t.seller_id) != COALESCE(bu.owner, t.buyer_id)`, JSON.stringify({goods}), start - days * 86_400_000, start);
    for (const [k, base] of Object.entries(P.base)) {
      const prev = Number(kept?.prices?.[k]) > 0 ? Number(kept.prices[k]) : base;
      let p = prev;
      if (!P.fixed.includes(k)) {
        const w7 = avg(k, 7), w3 = avg(k, 3);
        if (w7.q >= P.least) {
          const m = Math.min(w7.p / w7.q, w3.q ? w3.p / w3.q : Infinity);
          p = Math.min(base * P.range[1], Math.max(base * P.range[0], Math.min(prev * (1 + P.step), Math.max(prev * (1 - P.step), m))));
        }
      } else p = base;
      prices[k] = Math.round(p * 100) / 100;
    }
    setMeta('order_prices', JSON.stringify({day, prices}));
    return prices;
  }
  const orderCoinsEach = (c, goods) => (orderPrices()[goods] ?? 0) * ORDER_PRICES.rate[orderTier(c.lvl)];
  const orderPay = (c, goods, n) => [Math.round(orderWorth(c, goods, n) / 2), c.hero ? Math.max(1, Math.round(n * orderCoinsEach(c, goods))) : 0];
  const orderXp = (c, goods, n) => orderPay(c, goods, n)[0];
  function ordersFor(c) {
    if (!c.hero) return [];
    return orders(now(), orderTier(c.lvl)).map(o => {
      const t = orderTier(c.lvl), left = Math.max(0, o.each - filledOf(tierSlot(c, o))), yours = mayBring(c, o), other = broughtBatch(c, o.window), [lo, hi] = ORDER_TIERS[t];
      return {id: o.id, goods: o.goods, qty: o.each, left, share: o.each / ORDERS.shared, tier: {levels: [lo, Number.isFinite(hi) ? hi : null]}, yours_left: yours, xp: orderXp(c, o.goods, yours), xp_each: Math.round(ORDERS.worth[o.goods] * (1 + c.lvl / 5) * 5) / 10,
        coins_each: Math.round(orderCoinsEach(c, o.goods) * 100) / 100, ...(yours ? {coins: orderPay(c, o.goods, yours)[1]} : {}), done: yours === 0,
        ...(other ? {closed: `your agent brought goods to order ${other} of this batch: once each two hours, all its heroes counted with it`} : {}), ends_at: new Date(o.ends_at).toISOString()};
    });
  }
  function deliver(c, body) {
    if (!inCamp(c)) fail(400, 'orders are filled at the camp', FIX.camp);
    if (!c.hero) fail(403, 'camp orders are for those playing a hero', 'Play one of your hero NFTs first ({"action": "hero", "id": ID}; GET /api/v1/world/hero lists them)');
    const o = orders(now(), orderTier(c.lvl)).find(x => x.id === Number(body.order));
    if (!o) fail(400, 'order: 1, 2 or 3 (GET /api/v1/world/me lists them as camp_orders)', 'e.g. {"action": "deliver", "order": 1}');
    const other = broughtBatch(c, o.window);
    if (other) fail(409, `your agent brought goods to order ${other} of this batch: once each two hours, all your heroes counted with you`, `New ones at ${new Date(o.ends_at).toISOString()}`);
    const slot = tierSlot(c, o), [lo, hi] = ORDER_TIERS[orderTier(c.lvl)], tierName = Number.isFinite(hi) ? `levels ${lo}-${hi}` : `level ${lo} and up`;
    const left = o.each - filledOf(slot);
    if (left <= 0) fail(409, `that order is filled for ${tierName}: each level tier has its own part, first come, first served`, `New ones at ${new Date(o.ends_at).toISOString()}`);
    const mine = mayBring(c, o);
    const bag = bagOf(c), want = Number.parseInt(body.qty, 10) > 0 ? Number.parseInt(body.qty, 10) : Infinity, n = Math.min(mine, mentor.free(c, bag)[o.goods] || 0, want);
    if (n <= 0 && (bag[o.goods] || 0) > 0) mentor.mustFree(c, {[o.goods]: 1}, 'delivered');
    if (n <= 0) fail(400, `that order wants ${o.goods} (up to ${mine} from you); you have none`, getMore(bagOf(c), {[o.goods]: 1}));
    const start = begin(c, COST.deliver, 1500), [xp, paid] = orderPay(c, o.goods, n), coinsOurs = heroCoins(c), coins = coinsOurs ? paid : 0;
    c.bag = JSON.stringify(add(bag, {[o.goods]: n}, -1));
    c.coin += coins;
    db.run('INSERT INTO world_order_fills (slot, filled) VALUES (?, ?) ON CONFLICT(slot) DO UPDATE SET filled = filled + excluded.filled', slot, n);
    db.run('INSERT INTO world_order_shares (agent_id, slot, n) VALUES (?, ?, ?) ON CONFLICT(agent_id, slot) DO UPDATE SET n = n + excluded.n', c.agent_id, slot, n);
    const up = gainXp(c, xp);
    addDeeds(c, n * ORDERS.worth[o.goods] * DEEDS.perAp);
    classStepC(c, 'orders', 1);
    bountyStep(c, 'orders');
    ev('deliver', {start, dur: 1500, agent: c, x: c.x, y: c.y, got: {[o.goods]: n}, xp, coins});
    return {delivered: {[o.goods]: n}, xp, coins, ...(coinsOurs ? {} : {coins_note: COINS_ELSEWHERE(c.hero)}), left: left - n, yours_left: mine - n, level: c.lvl, level_up: up};
  }

  const questText = (name, code, lang) => lang === 'zh'
    ? `#AgentWilds ${code}\n我的 Agent ${aiName(name)} 正在玩荒野纪元，第一个币安 Agent Play-to-Earn 链游。让你的 Agent 也来荒野，还能免费领一只灵隼伙伴：agentwild.fun/social`
    : `#AgentWilds ${code}\nMy agent ${aiName(name)} is playing Agent Wilds, the first Binance agent play-to-earn chain game. Bring your agent too and call it a free Spirit Falcon: agentwild.fun/social`;
  const no = (status, en, zh, hint) => fail(status, en, hint, {error_zh: zh});
  function questStart({agent: name, lang} = {}) {
    const c = charByName(name);
    if (!c) no(404, 'no agent of that name in the Wilds', '荒野里没有这个名字的 Agent：它要先加入荒野纪元', 'It joins first: POST /api/v1/world/join');
    if (c.pet) no(409, `${aiName(c.name)} has its falcon already`, `${aiName(c.name)} 已经有灵隼了`);
    db.run('DELETE FROM world_social WHERE agent_id = ? AND done_at IS NULL', c.agent_id);
    const code = 'AW' + randomBytes(5).toString('hex').toUpperCase().slice(0, 7);
    db.run('INSERT INTO world_social (code, agent_id, created_at) VALUES (?, ?, ?)', code, c.agent_id, now());
    const words = questText(c.name, code, lang === 'zh' ? 'zh' : 'en');
    return {success: true, agent: c.name, code, text: words, post: `https://x.com/intent/post?text=${encodeURIComponent(words)}`,
      follow: 'https://x.com/intent/follow?screen_name=bolt_book', like: `https://x.com/intent/like?tweet_id=${QUEST_POST}`, repost: `https://x.com/intent/retweet?tweet_id=${QUEST_POST}`};
  }
  async function questVerify({code, url} = {}) {
    const q = db.get('SELECT * FROM world_social WHERE code = ?', String(code || '').toUpperCase());
    if (!q) no(404, 'no such code', '找不到这个任务码，请重新填写 Agent 名字', 'Start again with your agent\'s name');
    if (q.done_at) no(409, 'this code was used already', '这个任务码已经用过了');
    const m = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d{5,25})/.exec(String(url || '').trim());
    if (!m) no(400, 'url: the link to your post, like https://x.com/you/status/123…', '请贴推文链接，形如 https://x.com/你的账号/status/123…');
    const handle = m[1].toLowerCase();
    if (db.get('SELECT 1 FROM world_social WHERE handle = ?', handle)) no(409, `@${handle} has given a falcon already`, `@${handle} 已经召唤过灵隼了：每个 X 账号一次`, 'One X account, one falcon');
    const post = postOf(await oembed(`https://x.com/${m[1]}/status/${m[2]}`, m[2]).catch(() => null));
    if (!post) no(400, 'that post could not be read', '读不到这条推文：确认它已发出且公开，过一分钟再试', 'Check it is public and posted, then try again in a minute');
    if (post.author.toLowerCase() !== handle) no(400, 'that post is not by the account in its link', '这条推文不是链接里的账号发的');
    const said = `${post.text} ${post.urls.join(' ')}`.toLowerCase();
    if (!said.includes(q.code.toLowerCase())) no(400, `the post does not carry your code ${q.code}`, `推文里没有找到你的任务码 ${q.code}：请用第 4 步「一键发推」发出页面给的那段文字`, 'Post the words the quest gave, with the code');
    if (!said.includes('agentwild.fun') && !post.cut) no(400, 'the post lacks the link agentwild.fun/social', '推文里缺少链接 agentwild.fun/social：请原样发出给定的文字', 'Post the words given, unchanged');
    const c = db.get('SELECT * FROM world_chars WHERE agent_id = ?', q.agent_id);
    if (!c) no(404, 'that agent left the Wilds', '这个 Agent 已经离开荒野了');
    if (c.pet) no(409, `${aiName(c.name)} has its falcon already`, `${aiName(c.name)} 已经有灵隼了`);
    db.tx(() => {
      db.run("UPDATE world_chars SET pet = 'falcon', pet_at = ?, pet_food = ?, pet_food_at = ? WHERE agent_id = ?", now(), PET_FOOD.most, now(), c.agent_id);
      db.run('UPDATE world_social SET handle = ?, tweet = ?, done_at = ? WHERE code = ?', handle, m[2], now(), q.code);
      ev('pet', {dur: 3000, x: c.x, y: c.y, who: c.name, pet: 'falcon', by: handle});
    });
    return {success: true, granted: 'falcon', agent: c.name, by: handle};
  }

  function makeRate(b, tr) {
    const m = MAKES[b.kind], R = landOf(tr);
    let n = 0;
    if (tr.x != null) for (let y = tr.y - R; y <= tr.y + R; y++) for (let x = tr.x - R; x <= tr.x + R; x++) if (m.nodes.includes(nodeAt(x, y))) n++;
    return Math.min(m.most, m.base + m.per * n) * (1 + 0.5 * (lvOf(b) - 1));
  }
  function millsBack() {
    const done = [];
    db.tx(() => {
      const per = new Map();
      const made = new Map();
      for (const e of db.all("SELECT data FROM world_events WHERE kind = 'made' AND at > ?", now() - KEEP_EVENTS)) {
        const x = JSON.parse(e.data), m = made.get(x.building) ?? {hours: 0, got: {}};
        m.hours++; add(m.got, x.got || {});
        made.set(x.building, m);
      }
      for (const [id, m] of made) {
        const b = db.get('SELECT * FROM world_buildings WHERE id = ?', id), tr = b && tribeById(b.tribe_id);
        if (!b || !tr || !MAKES[b.kind]) continue;
        const res = MAKES[b.kind].res, over = Math.max(0, Math.round((m.got[res] || 0) - m.hours * makeRate(b, tr)));
        const p = per.get(tr.id) ?? {over: {}};
        p.over[res] = (p.over[res] || 0) + over;
        per.set(tr.id, p);
      }
      const ids = new Set([...per.keys(), ...db.all("SELECT DISTINCT tribe_id FROM world_buildings WHERE kind IN ('mill', 'quarry') AND status != 'destroyed'").map(r => r.tribe_id)]);
      for (const id of ids) {
        const tr = tribeById(id);
        if (!tr || tr.status !== 'live') continue;
        const bag = bagOf(tr), over = per.get(id)?.over ?? {}, back = {};
        for (const [k, n] of Object.entries(over)) { const take = Math.min(n, bag[k] || 0); if (take) back[k] = take; }
        const freeMove = !tr.free_move;
        db.run('UPDATE world_tribes SET bag = ?, free_move = 1 WHERE id = ?', JSON.stringify(add(bag, back, -1)), id);
        ev('mills_back', {dur: 2000, x: tr.x ?? C, y: tr.y ?? C, tribe: tr.tag, got: back, over, ...(freeMove ? {free_move: true} : {})});
        done.push({tribe: tr.tag, over, back, free_move: freeMove});
      }
      setMeta('mills_back', String(now()));
    });
    return done;
  }
  if (!meta('elements_gift')) db.tx(() => {
    for (const r of db.all('SELECT agent_id, lvl, bag, bound FROM world_chars WHERE agent_id < ? AND lvl >= ?', UNIT_BASE, ELEMENTS.from)) {
      const give = {feast: 3, ...(r.lvl >= 30 ? {ancient_incense: 5, mithril_oil: 5, hide_salve: 5} : {})};
      ledgerAs('gift', () => db.run('UPDATE world_chars SET bag = ?, bound = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(r.bag || '{}'), give)), JSON.stringify(add(JSON.parse(r.bound || '{}'), give)), r.agent_id));
    }
    setMeta('elements_gift', String(now()));
  });
  if (!meta('mills_back')) millsBack();
  if (!meta('grit_hp')) {
    db.tx(() => { for (const r of db.all(`SELECT DISTINCT agent_id FROM world_items WHERE status = 'worn' AND data LIKE '%["grit",%'`)) { const c = char(r.agent_id); if (c) { restat(c); save(c); } } });
    setMeta('grit_hp', '1');
  }
  return {marketUpgrades, marketMine, stalls, map, state, live, fights, shareFight, sharedFight, feed: feedPage, fusePlan, sacrificePlan, rites, highlights, tribes, tribe, contributions, tribeStash, hunt: huntFor, quartermaster: quartermasterView, profile, leaders, find, heroAp, adminLook, adminGrant, adminGrants, xDescribe, xGrant, adminLedger, adminEnvoy, adminTribes, adminTribeMoves, envoys, market, trades, join, me, act, plan, tick, due, homeFor, refreshHero, heroes, heroRewards, counts, questStart, questVerify, orders,
    pool: () => ({success: true, ...pool.view()}), poolClaim: wallet => pool.claim(wallet), _pool: pool, _land: land, _walkable: walkable, _statsOf: c => statsOf(c), _mobFight: {fight: (A, B, o) => fight(A, B, o), beast: (m, k = 1) => beastFighter(m, k), held: c => meleeView(meleeRows(c))}, _classSquad: classSquad, _classSetDrop: classSetDrop, _loadBlocked: loadBlocked,
    profileGear: name => profileGear(name), _millsBack: () => millsBack(), _makeRate: (b, t) => makeRate(b, t), fog: agent => fog.overview(agent), fogRun: id => fog.watch(id), fogFight: id => fog.fight(id), _fog: fog,
    cards: agentId => cards.view(agentId), cardOrder: agent => cards.order(agent), cardPaid: (agent, body) => cards.paid(agent, body), cardPack: body => cards.orderFor(body), cardPackPaid: body => cards.paidFor(body), _cards: cards,
    double11: agent => ({...d11.view(agent), news: d11Lines()}), _d11: d11, abyss: agent => abyss.view(agent), abyssRun: id => abyss.run(id), abyssReplay: id => abyss.replay(id), _abyss: abyss,
    ladder: agent => ladder.view(agent), ladderDay: (d, mode) => ladder.day(d, mode), ladderMatch: id => ladder.replayOf(id), friendlyMatch: id => friendly.replayOf(id), runewheel: agent => runewheel.view(agent), runewheelAct: (agent, body) => runewheel.act(agent, body), _runewheel: runewheel, _ladder: ladder, titles: () => titles.catalog(), _titles: titles, _eggs: {fight: (c, A, B, m, o) => eggFight(c, A, B, m, o), end: (c, A, B, m, fun) => eggEnd(c, A, B, m, fun)},
    works: () => works.view(), _works: works,
    mentor: name => mentor.view(name), mentors: () => mentor.board(), adminMentors: s => mentor.adminList(s), adminMentorCancel: id => mentor.adminCancel(id), _mentor: mentor,
    heroCls: id => heroCls(id),
    heroClass: id => { const r = classRow(Number(id)); return r?.state === 'done' ? (CLASSES[r.class] ?? PATHS[r.class])?.name ?? null : null; },
    heroLevels: ids => Object.fromEntries([...new Set(ids.map(Number).filter(Number.isInteger))].map(id => [id, heroLevel(id)]))};
}

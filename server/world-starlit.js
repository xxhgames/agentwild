export const STARLIT_GRADE = 3;
export const STARLIT = {
  woodcutter: {tool: 'hatchet', damage: 9, convert: {yield: ['damage', 1.5]}, wielding: {atk: 0.10},
    squad: {cleave: 1}, short: {en: 'Starlit: War Hatchet, its axe a weapon', zh: '星辉 · 战斧：斧头当武器'},
    name: {en: 'War Hatchet', zh: '战斧'}, does: {en: 'Wields its hatchet as a weapon (damage 9; its gathering on it becomes damage %, 1.5 times; +10% damage), and still fells trees with it.', zh: '可以把伐木斧当武器（基础伤害 9；斧头的采集力按 1.5 倍转成伤害%；伤害再 +10%），装在武器栏也照样能伐木。'}},
  miner: {tool: 'pickaxe', damage: 11, convert: {yield: ['damage', 1.5]}, pierce: 0.5,
    squad: {pierce: true, atk: 1.15}, short: {en: 'Starlit: Rockbreaker, its pickaxe a weapon that pierces', zh: '星辉 · 碎岩：矿镐当武器，无视半防'},
    name: {en: 'Rockbreaker', zh: '碎岩'}, does: {en: 'Wields its pickaxe as a weapon (damage 11; its gathering on it becomes damage %, 1.5 times), its blows ignore half the enemy\'s defence, and it still mines with it.', zh: '可以把矿镐当武器（基础伤害 11；矿镐的采集力按 1.5 倍转成伤害%），攻击无视敌人一半防御，装在武器栏也照样能采矿。'}},
  hunter: {bow: {range: 4, atk: 0.20}, slay: 1.5, falcons: 2,
    squad: {atk: 1.6, firstCrit: true}, short: {en: 'Starlit: Hawkeye, bows reach 4 tiles', zh: '星辉 · 鹰眼：弓射 4 格'},
    name: {en: 'Hawkeye', zh: '鹰眼'}, does: {en: 'Bows reach 4 tiles and hit 20% harder; damage to beasts and the undead counts half again; the spirit falcon dives twice.', zh: '弓射程 4 格、伤害 +20%；对野兽、对亡灵的伤害加成再乘 1.5；灵隼每场俯冲两次。'}},
  builder: {armor: 0.25, sturdyHp: 1, aoe: 0.20,
    squad: {hp: 1.4, def: 2, draw: 4, aoe: 0.30}, short: {en: 'Starlit: Bulwark, more armour and health', zh: '星辉 · 铁壁：护甲和生命更高'},
    name: {en: 'Bulwark', zh: '铁壁'}, does: {en: 'Armour from gear +25%; every 1% of maximum durability on its gear adds 1 health; it takes 20% less from sweeps, novas and blasts.', zh: '装备护甲 +25%；装备上每 1% 耐久上限加 1 点生命；受到的横扫、新星、爆发伤害 −20%。'}},
  farmer: {tool: 'hoe', damage: 7, range: 2, convert: {yield: ['damage', 1]}, harvestHp: 4, killHeal: 0.08, food: 0.5,
    squad: {mend: 0.08, mends: 2}, short: {en: 'Starlit: Bounty, its hoe a weapon, kills heal', zh: '星辉 · 丰饶：锄头当武器，击杀回血'},
    name: {en: 'Bounty', zh: '丰饶'}, does: {en: 'Wields its hoe as a weapon (damage 7, reach 2 tiles; its gathering becomes damage %, each point of harvest 4 health); each kill heals 8% of its health; food heals half again; it still tills with it.', zh: '可以把锄头当武器（基础伤害 7，攻击距离 2 格；锄头的采集力转成伤害%，每 1 点丰收力加 4 点生命）；每次击杀回复 8% 生命；食物回复 +50%；装在武器栏也照样能耕种。'}},
};
export const ROLE_KEYS = ['woodcutter', 'miner', 'hunter', 'builder', 'farmer'];
export const starlitFor = (grade, role) => (grade === STARLIT_GRADE ? STARLIT[ROLE_KEYS[role]] ?? null : null);
export const LOOKS_AS = {hatchet: 'cleaver', pickaxe: 'maul', hoe: 'spear'};
export const toolDamage = (spec, item) => spec.damage * (1 + 0.08 * (item.ilvl - 1));

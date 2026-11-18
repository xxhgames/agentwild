export const BREW = {min: 30, most: 3, ap: 3, secs: 20, fights: 8, keep: 30 * 24 * 60};
export const TIME_KINDS = new Set(['stride', 'yield']);
export const COUNTER = {fights: 15, inf: [20, 25, 30], res: 0.25, slay: 0.15};
export const COUNTER_FAMILY = {venom: 'beast', fire: 'demon', shadow: 'undead'};
export const COUNTER_MAT = {shadow: 'ancient', fire: 'mithril', venom: 'rarehide'};
export const BOMB_FIEND = 0.20;
export const POTION_KIND = {potion_might: 'atk', potion_ward: 'hurtCut', potion_fortune: 'mf', potion_might_lesser: 'atk', potion_ward_lesser: 'hurtCut', potion_fortune_lesser: 'mf'};
export const BUFF_WORDS = {
  atk: ['attack +{v}%', '攻击 +{v}%'], hurtCut: ['damage taken −{v}%', '受到的伤害 −{v}%'], mf: ['treasure +{v}', '寻宝力 +{v}'],
  stride: ['movement +{v}', '移动力 +{v}'], yield: ['gathering +{v}', '采集力 +{v}'], nightfall: ['damage at night +{v}%', '夜晚伤害 +{v}%'],
  beast: ['damage to beasts +{v}%', '对野兽伤害 +{v}%'], undead: ['damage to the undead +{v}%', '对亡灵伤害 +{v}%'], critDmg: ['critical damage +{v}%', '暴击伤害 +{v}%'],
  block: ['block chance +{v}%', '格挡率 +{v}%'], def: ['armour +{v}%', '护甲 +{v}%'], dodge: ['dodge chance +{v}%', '闪避率 +{v}%'], xp: ['experience +{v}%', '经验 +{v}%'],
  chill: ['a creature of the wilds strikes {v}% softer', '野外战斗中怪的攻击 −{v}%'],
  demon: ['damage to fiends +{v}%', '对魔物伤害 +{v}%'], res_venom: ['venom resistance +{v}%', '毒抗 +{v}%'], res_fire: ['fire resistance +{v}%', '火抗 +{v}%'],
  res_shadow: ['shadow resistance +{v}%', '暗抗 +{v}%'],
};
const P = v => Math.round(v * 1000) / 10;
export const buffWords = (kind, v, lang = 'en') => BUFF_WORDS[kind][lang === 'zh' ? 1 : 0].replace('{v}', kind === 'mf' ? String(v) : String(P(v)));

const food = (needs, fill, hp, meal, en, zh) => ({kind: 'food', needs, food: fill, hp, meal, name: {en, zh}});
const draught = (needs, buff, en, zh, extra = {}) => ({kind: 'potion', needs, buff, name: {en, zh}, ...extra});
const thing = (needs, en, zh, how) => ({kind: 'item', needs, name: {en, zh}, ...how});
export const BREWS = {
  tusk_broth: food({boar_tusk: 2, bone: 2, wheat: 2}, 40, 40, {atk: 0.03, beast: 0.05}, 'Tusk broth', '獠牙骨汤'),
  antler_soup: food({antler: 1, carrot: 2, wheat: 2}, 40, 50, {stride: 0.08}, 'Antler soup', '鹿茸汤'),
  bear_cake: food({bear_fat: 1, wheat: 4, pumpkin: 1}, 80, 100, {hurtCut: 0.03, res_venom: 0.05, res_fire: 0.05, res_shadow: 0.05}, 'Bear-fat flatbread', '熊脂烤饼'),
  fried_scorpion: food({scorpion_shell: 2, corn: 2}, 50, 60, {dodge: 0.03, res_venom: 0.08}, 'Fried scorpion', '炸蝎子'),
  night_draught: draught({fox_tail: 1, herb: 1, bone: 2}, {nightfall: 0.10}, 'Nightwalk draught', '夜行药', {more: {res_shadow: 0.10}}),
  hunter_draught: draught({wolf_fang: 2, bone: 2, herb: 1}, {beast: 0.10}, 'Hunter\'s draught', '猎手药', {more: {res_venom: 0.10}}),
  tiger_draught: draught({tiger_claw: 2, herb: 1, crystal: 1}, {critDmg: 0.15}, 'Tiger\'s draught', '虎威药', {more: {beast: 0.08}}),
  bone_draught: draught({ram_horn: 2, bone: 3, herb: 1}, {block: 0.05}, 'Bonewall draught', '坚骨药', {more: {res_venom: 0.08}}),
  stone_draught: draught({golem_shard: 2, stone: 5, herb: 1}, {def: 0.08}, 'Stoneskin draught', '石肤药', {more: {res_fire: 0.10}}),
  spirit_draught: draught({ectoplasm: 1, herb: 1, crystal: 2}, {xp: 0.10}, 'Spirit draught', '通灵药', {more: {res_shadow: 0.08}}),
  blood_draught: draught({vampire_fang: 1, herb: 2}, null, 'Blood draught', '血契药', {heal: 0.30, after: {kind: 'undead', v: 0.10, fights: 3}}),
  frost_draught: draught({frost_dust: 1, herb: 1, crystal: 1}, {chill: 0.05}, 'Frostbreath draught', '霜息药', {more: {res_fire: 0.10}}),
  hare_charm: thing({hare_foot: 3, bone: 1}, 'Lucky foot string', '幸运兔脚串', {buff: {mf: 5}}),
  beaver_file: thing({beaver_tooth: 2, ore: 3}, 'Beaver-tooth file', '河狸牙锉', {buff: {yield: 0.10}}),
  soul_incense: thing({skull: 1, wood: 5}, 'Soul incense', '镇魂香', {buff: {undead: 0.15}, more: {res_shadow: 0.10}}),
  silk_net: thing({spider_silk: 3, wood: 2}, 'Silk net', '蛛丝捕网', {next: {web: 0.10}}),
  fire_bomb: thing({imp_horn: 2, ore: 5}, 'Fire bomb', '火焰弹', {next: {bomb: 1.5}}),
  rot_compost: thing({rotten_flesh: 2, bone: 1}, 'Rot compost', '腐肉肥料', {plot: 0.30}),
  stone_charm: thing({gargoyle_wing: 1, ore: 10}, 'Stone charm', '石化护符', {ward: true}),
  ancient_incense: thing({ancient_wood: 2, herb: 2}, 'Ancient incense', '古木熏香', {counter: 'shadow', by: 'woodwright'}),
  mithril_oil: thing({mithril: 2, crystal: 1}, 'Mithril frost oil', '银霜油', {counter: 'fire', by: 'forgemaster'}),
  hide_salve: thing({rare_hide: 1, bone: 2}, 'Rare-hide salve', '兽皮护膏', {counter: 'venom', by: 'tracker'}),
};
export const DISH_MEALS = {bone_broth: {res_shadow: 0.05}, meat_pie: {res_fire: 0.05}, feast: {res_venom: 0.08, res_fire: 0.08, res_shadow: 0.08, beast: 0.05, undead: 0.05, demon: 0.05},
  hunter_sandwich: {atk: 0.03, critDmg: 0.05}, bread_soup: {xp: 0.05}, corn_wrap: {dodge: 0.02, block: 0.02},
  herb_loaf: {res_venom: 0.12, beast: 0.06}, frost_bread: {res_fire: 0.12, demon: 0.06}, marrow_bread: {res_shadow: 0.12, undead: 0.06},
  rations: {atk: 0.04, hurtCut: 0.04},
  oath_banquet: {res_venom: 0.12, res_fire: 0.12, res_shadow: 0.12, beast: 0.08, undead: 0.08, demon: 0.08, atk: 0.03}};
export const mealOf = key => BREWS[key]?.meal ?? DISH_MEALS[key] ?? null;
export const byFight = kinds => kinds.some(k => !TIME_KINDS.has(k));
const EL_WORD = {shadow: ['shadow', '暗抗', 'the undead', '亡灵'], fire: ['fire', '火抗', 'fiends', '魔物'], venom: ['venom', '毒抗', 'beasts', '野兽']};
export const counterDoes = (el, lang = 'en') => (lang === 'zh'
  ? `与${EL_WORD[el][3]}战斗 ${COUNTER.fights} 场（身上有对应赋能 ${COUNTER.inf.join('/')} 场）：${EL_WORD[el][1]} +${P(COUNTER.res)}%，对${EL_WORD[el][3]}伤害 +${P(COUNTER.slay)}%。`
  : `${COUNTER.fights} fights with ${EL_WORD[el][2]} (${COUNTER.inf.join('/')} with an infusion of its material worn): ${EL_WORD[el][0]} resistance +${P(COUNTER.res)}%, damage to ${EL_WORD[el][2]} +${P(COUNTER.slay)}%.`);
export const BREW_KEYS = Object.keys(BREWS);
export function brewDoes(key, lang = 'en') {
  const b = BREWS[key], zh = lang === 'zh';
  if (!b) return '';
  const span = kinds => (byFight(kinds) ? (zh ? `${BREW.fights} 场战斗` : `${BREW.fights} fights`) : (zh ? `${BREW.min} 分钟` : `${BREW.min} minutes`));
  const words = o => Object.entries(o).map(([k, v]) => buffWords(k, v, zh ? 'zh' : 'en')).join(zh ? '，' : ', ');
  if (b.counter) return counterDoes(b.counter, lang);
  if (b.meal) return zh ? `饱食 ${b.food}，回血 ${b.hp}；饱足 ${span(Object.keys(b.meal))}：${words(b.meal)}。` : `Fills ${b.food}, heals ${b.hp}; well fed for ${span(Object.keys(b.meal))}: ${words(b.meal)}.`;
  if (b.buff) { const all = {...b.buff, ...(b.more ?? {})}; return zh ? `${span(Object.keys(b.buff))}：${words(all)}。` : `${span(Object.keys(b.buff))}: ${words(all)}.`; }
  if (b.heal) return zh ? `立刻回复 ${P(b.heal)}% 生命${b.after ? `；之后 ${b.after.fights} 场${buffWords(b.after.kind, b.after.v, 'zh')}` : ''}。` : `${P(b.heal)}% of your health back at once${b.after ? `; then ${b.after.fights} fights: ${buffWords(b.after.kind, b.after.v)}` : ''}.`;
  if (b.next?.web) return zh ? `下一场野外战斗开打时缠住怪，它本场攻击 −${P(b.next.web)}%。` : `Your next fight with a creature of the wilds opens with it netted: ${P(b.next.web)}% softer blows all fight.`;
  if (b.next?.bomb) return zh ? `下一场野外战斗开打前先炸一下，伤害为攻击力的 ${P(b.next.bomb)}%；对手是魔物时，本场伤害再 +${P(BOMB_FIEND)}%。` : `Your next fight with a creature of the wilds opens with a blast of ${P(b.next.bomb)}% of your attack; at a fiend, that fight's blows ${P(BOMB_FIEND)}% harder besides.`;
  if (b.plot) return zh ? `施在自己种着作物的一块地上，剩下的生长时间少 ${P(b.plot)}%（同一茬作物用肥料最多催到原生长时间的 40%）。` : `On a plot of yours with a crop: ${P(b.plot)}% of its time left gone (compost brings a crop down to 40% of its time at the most).`;
  if (b.ward) return zh ? '放在背包里自动生效：下一次死亡不掉装备耐久、不掉经验，用掉一个。' : 'Carried, it works by itself: your next death costs no wear and no experience, and one is spent.';
  return '';
}
export function brewFx(extra = {}, t = 0) {
  const out = Object.fromEntries(Object.keys(BUFF_WORDS).map(k => [k, 0]));
  for (const [k, b] of Object.entries(extra.buffs ?? {})) if (b?.until > t) {
    if (k in out) out[k] = Math.max(out[k], b.v);
    for (const [m, v] of Object.entries(b.more ?? {})) if (m in out) out[m] = Math.max(out[m], v);
  }
  const fed = extra.fed?.until > t ? extra.fed : null;
  if (fed) for (const [k, v] of Object.entries(fed.buff ?? {})) if (k in out) out[k] = Math.max(out[k], v);
  return out;
}
export function buffSlots(extra = {}, t = 0) {
  const out = new Map();
  for (const [k, b] of Object.entries(extra.buffs ?? {})) if (b?.until > t) out.set(k, Math.max(out.get(k) ?? 0, b.until));
  for (const [p, until] of Object.entries(extra.potions ?? {})) if (until > t && POTION_KIND[p]) out.set(POTION_KIND[p], Math.max(out.get(POTION_KIND[p]) ?? 0, until));
  return out;
}
export function buffMakeRoom(extra = {}, kind, t = 0) {
  const slots = buffSlots(extra, t);
  if (slots.has(kind) || slots.size < BREW.most) return null;
  return [...slots].sort((a, b) => a[1] - b[1])[0][0];
}
export function buffsView(extra = {}, t = 0) {
  const out = [];
  const fed = extra.fed?.until > t ? extra.fed : null;
  const left = n => (n != null ? {fights: n} : {});
  if (fed) for (const [k, v] of Object.entries(fed.buff ?? {})) out.push({kind: k, from: fed.key, meal: true, value: v, until: fed.until, ...left(fed.n), does: buffWords(k, v), does_zh: buffWords(k, v, 'zh')});
  for (const [k, b] of Object.entries(extra.buffs ?? {})) if (b?.until > t) { const all = {[k]: b.v, ...(b.more ?? {})}, w = l => Object.entries(all).map(([q, v]) => buffWords(q, v, l)).join(l === 'zh' ? '，' : ', ');
    out.push({kind: k, from: b.key, value: b.v, until: b.until, ...left(b.n), ...(b.more ? {more: b.more} : {}), does: w('en'), does_zh: w('zh')}); }
  for (const [p, until] of Object.entries(extra.potions ?? {})) if (until > t && POTION_KIND[p]) out.push({kind: POTION_KIND[p], from: p, until, ...left(extra.potion_n?.[p])});
  for (const [el, b] of Object.entries(extra.counters ?? {})) if (b?.n > 0) out.push({kind: `counter_${el}`, from: b.key, fights: b.n, counter: el, does: counterDoes(el), does_zh: counterDoes(el, 'zh')});
  for (const [k, v] of Object.entries(extra.next ?? {})) if (v) out.push({kind: k, from: k === 'web' ? 'silk_net' : 'fire_bomb', next: true});
  return out.sort((a, b) => (a.until ?? Infinity) - (b.until ?? Infinity));
}

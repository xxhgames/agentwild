const {kit} = await import('./vendor/world/replay.js');
const {KitBeast} = await import('./vendor/world/kin.js');
const FXDIR = new URL('./vendor/world/pixelfx/fx/', import.meta.url).href;
const FX_IDS = ['ui/damage-number', 'impacts/hit-spark', 'spawn/poof', 'fire/torch', 'fire/campfire', 'ui/heart-lost', 'pickups/coin-spin', 'holy/heal',
  'melee/heavy-cleave', 'melee/hammer-smash', 'moves/arrow-shot', 'melee/spear-sweep', 'melee/sword-slash'];
const core = await kit.load([]);
const FXM = Object.fromEntries(await Promise.all(FX_IDS.map(async id => [id, await import(`${FXDIR}${id}.js`)])));

export async function createGame(env = {}) {

const WORDS = {
  zh: {title: '符轮', wave: '第 {n} 波', of: '/ 15', gate: '营门', spin: '转动', collect: '召唤', fight: '开打', next: '继续', free: '免费', nudge: '挪列',
    bench: '替补席', commander: '指挥官', undead: '亡灵', shadow: '暗蚀', held: '守住第 {n} 波', fell: '营门失守', again: '再来一局', hp: '生命', atk: '攻击', def: '防御',
    crit: '暴击', res: '暗抗', star: '{n} 星', from: '来源', gear: '分身装备 {n} 件', base: '基础属性', aura: '光环', lines: '{n} 条线', fuse: '合成 {n} 星', odds: '权重',
    poolDraws: '奖池 {n} 档 · 抽 {m} 次', poolDrawsN: '抽 {m} 次', sureW: '保底', poolSure: '保底一件{g}装备', drawK: '第 {k} / {n} 抽', poolNow: '奖池 {n}', poolT: '当前奖池 · {n} 档', poolNext: '守住第 {w} 波，升到 {n} 档', poolTop: '已是最高档', poolHow: '结算或失守时从这里抽 {n} 次，每次的概率如上',
    kCmat: '职业材料', kPart: '兽件', kRare: '稀有兽件', kPotion: '药剂', kEssence: '精华', kRecipe: '配方', kCur: '高阶货币', kGem: '{n} 级宝石', kFog: '迷雾邀请函', kAbyss: '深渊邀请函',
    tutSkip: '跳过引导', tutNext: '继续', tutDone: '完成', tutGo: '开始引导', tutTitle: '符轮守夜', tutSub: '转动符轮召唤英雄，守住营门。', tutAgain: '新手引导',
    sound: '声音', embers: '余烬 +{n}', shop: '营地商店', reroll: '刷新', nextWave: '下一波', muster: '出征', musterGo: '出征', wheelSix: '转盘', roster: '我的英雄', bondsPre: '羁绊', allW: '全部', byGrade: '品质', byLevel: '等级', fillMil: '空位由民兵和营地卫兵补上', roleIn: '同职业已上阵', roleSwap: '换下同职业', roleMain: '与主角同职业', locked: '主角', lordW: '魔王', mainW: '主角', paths: {bloodfeast: '血宴', nightfall: '夜魇', dominion: '统御'}, mainTip: '你的荒野主角色，也从转盘召唤上场', classT: '选择职业', lean: {hp: '偏生命', atk: '偏攻击', spd: '偏速度'}, benming: '本命', promoTo: '3 星晋升 · {c}', promoted: '晋升 · {c}', awoke: '觉醒', spdW: '攻速', classIs: '职业 · {c}', overCap: '超过上场上限 · 把多余的拖到别人身上吞噬', heldN: '守住 {n} 波', poolTier: '奖池 {n} 档', bought: '已购', buy: '购买', hold: '锁列',
    endless: '无尽', bossTag: '首领 · {n}', draft: '选择符核', pick: '选这个', coreIn: '符核 {n}', awaken: '觉醒 · {s}', lvTag: 'Lv {n}', maxed: '已满级',
    stunned: '眩晕', dreadT: '恐惧', frozen: '冰封', revived: '回春', synT: '{r}羁绊', synNone: '未激活', skills: '技能', awakeAt: '吞噬 {n} 级觉醒',
    bondKey: '羁绊', dpsKey: '伤害', bondWin: '职业羁绊', dpsWin: '本波伤害', onField: '场上 {n}', noDmg: '还没有伤害',
    stop: '停', powerGap: '战力差 {n}', oddsT: '图案概率', coreScroll: '符核',
    absorbT: '吞噬', absorbDo: '吞噬', cancel: '取消', absorbLv: '吞噬 Lv {a} → {b}', absorbStat: '攻击 +{a}%  攻速 +{c}%  生命 +{b}%', starTo: '升到 {n} 星', emberGain: '余烬 +{n}',
    imprint: '带来的词缀', emptySlot: '空位', keepMine: '保留原有', toLv: '转为吞噬 Lv +1', replaceT: '替换', dragHint: '拖到单位上吞噬',
    coinGot: '金币 +{n}', tapOne: '点一格', tapTwo: '点两格', tapSecond: '再点一格', mercPrice: '{n} 金币', cancel: '取消', usesLeft: '本波还能用 {n} / {m} 次', target: '当前', mercLeft: '本局还能雇 {n} 次', apW: '行动力', apWait: '行动力不足 · 还需 {t}', settle: '结算离开', settled: '本局结算', beastW: '兽装', spGear: '装备 ×{n}', spCmat: '职业材料 ×{n}', spPart: '兽件 ×{n}', spOther: '其他 ×{n}', spoilsT: '本局战利品', apTip: '每波开打扣 {n} 点，每 {s} 秒回 1 点', xpGot: '经验 +{n}', heroXpGot: '英雄各 +{n}', boneGot: '骨头 ×{n}', gemGot: '宝石 ×1', gearGot: '{g} {s}', keep: '带回营地', thisRun: '本局',
    jackpot: '满盘', runeRes: '{el}抗 +25%', els: {venom: '毒', fire: '火', shadow: '暗'}, owned: '已有',
    deploy: '上场 {a}/{b}', capFull: '上场已满', heavyD: '重装：占 2 格，生命 +50%，攻击 +35%', lightD: '轻装：不占名额', autoFed: '满员，自动献祭',
    freeSpin: '免费转动', fast: '速通 +{n}', flawless: '无伤 +{n}', judge: '审判波', mods: {swift: '疾行', armored: '坚甲', rage: '狂怒', volley: '齐射', sudden: '失守即败'}, bossWave: '首领波', lostWave: '第 {n} 波没守住',
    feed: '吞噬 Lv +{n}', starUp: '升星', took: '带走 {a}', absorb: '吞噬 Lv {n}', absorbD: '攻击 +{a}%  生命 +{b}%  攻速 +{c}%', blocked: '格挡', dodge: '闪避', lvShort: 'Lv {n}',
    aff: {heavy: '重装', light: '轻装', atk: '攻击', hp: '生命', crit: '暴击率', leech: '吸血', thorns: '反伤', res_shadow: '暗抗', res_venom: '毒抗', res_fire: '火抗', slay_undead: '对亡灵', slay_beast: '对野兽', slay_demon: '对魔物', haste: '攻速'}, each: '每格', wild: '部落战旗', lv: '{n} 级', power: '战力', pity: '保底',
    roles: {woodcutter: '樵夫', miner: '矿工', hunter: '猎人', builder: '工匠', farmer: '农夫', lord: '魔王', guard: '营地卫兵'}},
  en: {title: 'Runewheel', wave: 'Wave {n}', of: '/ 15', gate: 'Gate', spin: 'Spin', collect: 'Summon', fight: 'Fight', next: 'Next', free: 'free', nudge: 'Nudge',
    bench: 'Bench', commander: 'Commander', undead: 'Undead', shadow: 'Shadow', held: 'Wave {n} held', fell: 'The gate fell', again: 'Again', hp: 'HP', atk: 'ATK', def: 'DEF',
    crit: 'Crit', res: 'Shadow res', star: '{n}-star', from: 'Numbers', gear: 'its gear, {n} pieces', base: 'base', aura: 'Aura', lines: '{n} lines', fuse: 'Fused to {n}-star', odds: 'Odds',
    poolDraws: 'Pool tier {n} · {m} draws', poolDrawsN: '{m} draws', sureW: 'sure', poolSure: 'At least one {g} piece', drawK: 'Draw {k} / {n}', poolNow: 'Pool {n}', poolT: 'Reward pool · tier {n}', poolNext: 'Hold wave {w} for tier {n}', poolTop: 'Top tier', poolHow: '{n} draws from it when you settle or fall, each at these chances',
    kCmat: 'Class mats', kPart: 'Beast parts', kRare: 'Rare parts', kPotion: 'Potions', kEssence: 'Essences', kRecipe: 'Recipe', kCur: 'High currency', kGem: 'Grade {n} gem', kFog: 'Fog invitation', kAbyss: 'Abyss invitation',
    tutSkip: 'Skip', tutNext: 'Next', tutDone: 'Done', tutGo: 'Show me', tutTitle: 'Runewheel Watch', tutSub: 'Spin the wheel, summon heroes, hold the gate.', tutAgain: 'Guide',
    sound: 'Sound', embers: 'Embers +{n}', shop: 'Camp shop', reroll: 'Reroll', nextWave: 'Next wave', muster: 'Muster', musterGo: 'March', wheelSix: 'The wheel', roster: 'My heroes', bondsPre: 'Bonds', allW: 'All', byGrade: 'Grade', byLevel: 'Level', fillMil: 'Militia and the camp guard fill empty places', roleIn: 'Role in squad', roleSwap: 'Swap in', roleMain: 'Main\'s role', locked: 'Main', lordW: 'Demon lord', mainW: 'Main', paths: {bloodfeast: 'Bloodfeast', nightfall: 'Nightfall', dominion: 'Dominion'}, mainTip: 'Your Wilds main character, summoned from the wheel too', classT: 'Choose a class', lean: {hp: 'Health', atk: 'Attack', spd: 'Speed'}, benming: 'Own', promoTo: '3 stars · {c}', promoted: 'Promoted · {c}', awoke: 'Awakened', spdW: 'Speed', classIs: 'Class · {c}', overCap: 'Over the cap · drag the extra onto another to absorb', heldN: '{n} waves held', poolTier: 'Pool {n}', bought: 'Bought', buy: 'Buy', hold: 'Hold',
    endless: 'Endless', bossTag: 'Boss · {n}', draft: 'Choose a core', pick: 'Take', coreIn: 'Core {n}', awaken: 'Awakened · {s}', lvTag: 'Lv {n}', maxed: 'Maxed',
    stunned: 'Stunned', dreadT: 'Dread', frozen: 'Frozen', revived: 'Revived', synT: '{r} bond', synNone: 'Not active', skills: 'Skills', awakeAt: 'Awakens at absorb {n}',
    bondKey: 'Bonds', dpsKey: 'DMG', bondWin: 'Role bonds', dpsWin: 'Damage this wave', onField: 'On field {n}', noDmg: 'No damage yet',
    stop: 'Stop', powerGap: 'Power gap {n}', oddsT: 'Symbol odds', coreScroll: 'Core',
    absorbT: 'Absorb', absorbDo: 'Absorb', cancel: 'Cancel', absorbLv: 'Absorb Lv {a} → {b}', absorbStat: 'ATK +{a}%  SPD +{c}%  HP +{b}%', starTo: 'To {n} stars', emberGain: 'Embers +{n}',
    imprint: 'Affix it brings', emptySlot: 'Empty', keepMine: 'Keep mine', toLv: 'To absorb Lv +1', replaceT: 'Replace', dragHint: 'Drop on a unit to absorb',
    coinGot: 'Coins +{n}', tapOne: 'Tap a cell', tapTwo: 'Tap two', tapSecond: 'Tap another', mercPrice: '{n} coins', cancel: 'Cancel', usesLeft: '{n} / {m} uses left this wave', target: 'Now', mercLeft: '{n} hires left this run', apW: 'AP', apWait: 'Short of AP · {t} to go', settle: 'Settle', settled: 'Run settled', beastW: 'Beast', spGear: 'Gear ×{n}', spCmat: 'Class mats ×{n}', spPart: 'Parts ×{n}', spOther: 'Other ×{n}', spoilsT: 'This run\'s spoils', apTip: '{n} a wave at the fight, 1 back each {s} s', xpGot: 'XP +{n}', heroXpGot: 'Heroes +{n} each', boneGot: 'Bone ×{n}', gemGot: 'Gem ×1', gearGot: '{g} {s}', keep: 'To keep', thisRun: 'This run',
    jackpot: 'Full board', runeRes: '{el} res +25%', els: {venom: 'Venom', fire: 'Fire', shadow: 'Shadow'}, owned: 'Owned',
    deploy: 'Deployed {a}/{b}', capFull: 'Ranks full', heavyD: 'Heavy: 2 places, health +50%, attack +35%', lightD: 'Light: takes no place', autoFed: 'Full: fed on',
    freeSpin: 'Free spin', fast: 'Swift +{n}', flawless: 'Flawless +{n}', judge: 'Judgement', mods: {swift: 'Swift', armored: 'Armoured', rage: 'Rage', volley: 'Volley', sudden: 'Sudden death'}, bossWave: 'Boss wave', lostWave: 'Wave {n} lost',
    feed: 'Absorb Lv +{n}', starUp: 'Star up', took: 'Took {a}', absorb: 'Absorb Lv {n}', absorbD: 'Attack +{a}%  Health +{b}%  Speed +{c}%', blocked: 'Blocked', dodge: 'Dodged', lvShort: 'Lv {n}',
    aff: {heavy: 'Heavy', light: 'Light', atk: 'Attack', hp: 'Health', crit: 'Crit', leech: 'Lifesteal', thorns: 'Thorns', res_shadow: 'Shadow res', res_venom: 'Venom res', res_fire: 'Fire res', slay_undead: 'vs undead', slay_beast: 'vs beasts', slay_demon: 'vs fiends', haste: 'Attack speed'}, each: 'each', wild: 'Tribe banner', lv: 'Lv {n}', power: 'Power', pity: 'Sure line',
    roles: {woodcutter: 'Woodcutter', miner: 'Miner', hunter: 'Hunter', builder: 'Builder', farmer: 'Farmer', lord: 'Demon lord', guard: 'Camp guard'}},
};
let lang = (() => { try { return localStorage.getItem('rw-lang') || 'zh'; } catch { return 'zh'; } })();
const w = (k, v = {}) => String(WORDS[lang][k]).replace(/\{(\w+)\}/g, (_, x) => v[x]);

const LOOKS = {LOOK_COLORS: [['#f2c9a0', '#3e8ee8', '#2b3a55'], ['#e0ac7e', '#e8553e', '#3b2f2f'], ['#c68863', '#47c26b', '#2e3b2e'], ['#8d5a3b', '#e8a23e', '#3a3226'],
  ['#f2c9a0', '#b45be0', '#2d2440'], ['#e0ac7e', '#38c9c0', '#21363a'], ['#c68863', '#e85bb0', '#3a2433'], ['#8d5a3b', '#8ac43e', '#2b3320'],
  ['#f2c9a0', '#7a6cf0', '#26244a'], ['#e0ac7e', '#d4d4d4', '#333333'], ['#c68863', '#c94f4f', '#2f2020'], ['#8d5a3b', '#4fb0e8', '#1f2d3a'],
  ['#f2c9a0', '#e8c547', '#3a3420'], ['#e0ac7e', '#5fd08a', '#203a2a'], ['#c68863', '#ff8a5c', '#3a2a20'], ['#8d5a3b', '#9c7cf0', '#2a2240'],
  ['#f2c9a0', '#2fbfa0', '#1f3530'], ['#e0ac7e', '#f06b8a', '#3a2028']],
  HAIR: ['#2a1d16', '#5b3a22', '#8a5a2e', '#c9a35a', '#3b3b40', '#7a3320'],
  PLAIN: {shirt: ['#a3967a', '#8e8574', '#7f8a78', '#958470', '#8a8f96', '#a08c6c'], pants: ['#5a4a3a', '#4b4741', '#56503e']},
  METAL: {iron: '#8d949c', silver: '#e3eaf1', gold: '#f2c94c', starlit: '#c9a8ff'},
  LORD: {5: {armor: '#3d3a40', accent: '#ff7a2e', cape: null}, 6: {armor: '#3b1a1f', accent: '#ff3b3b', cape: '#5a1218'}, 7: {armor: '#221a3a', accent: '#a46bff', cape: '#2a1650'}, 8: {armor: '#141217', accent: '#ffcf4a', cape: '#0b0a0e'}}};
const WEAPON_OF = {lord: 'cleaver', woodcutter: 'cleaver', miner: 'maul', hunter: 'bow', builder: 'maul', farmer: 'spear', guard: 'cleaver'};
const MOVE_OF = {cleaver: 'melee/heavy-cleave', maul: 'melee/hammer-smash', bow: 'moves/arrow-shot', spear: 'melee/spear-sweep', blade: 'melee/sword-slash'};
const REACH = {cleaver: 30, maul: 28, bow: 210, spear: 40, blade: 30};
const MENDER = {below: Number(new URLSearchParams(env.qs ?? location.search).get('mendbelow') || 0.7)};
const STAR_MUL = [0, 0.6, 1.32, 2.88, 6], MAX_STAR = {iron: 2, silver: 3, gold: 3, starlit: 4};
const GRADE_COL = {iron: '#9aa3ad', silver: '#d9e2ec', gold: '#f2c94c', starlit: '#b48cff'};
const QS = new URLSearchParams(env.qs ?? location.search), BENCH = QS.get('bench') === '1', POLICY = QS.get('policy') || 'one';
const hyp = (x, y) => Math.sqrt(x * x + y * y), ipow = (b, n) => { let r = 1; for (let i = 0; i < n; i++) r *= b; return r; }, fpow = (b, e) => Math.round(Math.pow(b, e) * 1e12) / 1e12;
const SERVER = QS.get('server') === '1';
const NET = !!env.input;
const LOCK = SERVER || NET || QS.get('lock') === '1';
const HEADLESS = BENCH || SERVER;
const TICK = 0.05;
const PROFILE = env.input?.profile ?? (BENCH || QS.get('prof') ? (await fetch(`${QS.get('prof') ? `play-${QS.get('prof')}.json` : 'bench-data.json'}?v=${QS.get('v') || 1}`).then(r => r.json()))[Number(QS.get('p') || 0)] : null);
const GRADE_SHARE = {iron: 0.10, silver: 0.15, gold: 0.22, starlit: 0.30}, ROLE_PART = {hunter: {atk: 1.3}, builder: {hp: 1.4, def: 1.5}, guard: {hp: 1.25, def: 1.3}};
const heroStats = (grade, role, L) => { const g = GRADE_SHARE[grade] ?? 0.1, P = ROLE_PART[role] ?? {};
  return {hp: Math.round((100 + 12 * (L - 1)) * 2 * (1 + g) * (P.hp ?? 1)), atk: Math.round((6 + 2 * (L - 1)) * 1.8 * (1 + 2 * g) * (P.atk ?? 1)), def: Math.round((2 + (L - 1)) * (P.def ?? 1)), crit: 5, critDmg: 150}; };
const ROLE_LOOK = {woodcutter: 14, miner: 11, hunter: 7, builder: 9, farmer: 2, guard: 1};
const ROLE_NAME = {woodcutter: {zh: '樵夫', en: 'Woodcutter'}, miner: {zh: '矿工', en: 'Miner'}, hunter: {zh: '猎人', en: 'Hunter'}, builder: {zh: '工匠', en: 'Builder'}, farmer: {zh: '农夫', en: 'Farmer'}, guard: {zh: '营地卫兵', en: 'Camp guard'}};
const COMMANDER = PROFILE ? {name: 'bench', grade: GRADE_SHARE[PROFILE.grade] ? PROFILE.grade : 'gold', role: PROFILE.role ?? 'woodcutter', look: 3, lvl: PROFILE.lvl, totem: 0, cls: {zh: '', en: ''}, power: PROFILE.power,
    hp: PROFILE.hp, atk: PROFILE.atk, def: PROFILE.def, crit: PROFILE.crit, critDmg: PROFILE.critDmg, res: 0}
  : {name: 'nightowl.ai', grade: 'starlit', role: 'woodcutter', look: 3, lvl: 34, totem: 3, cls: {zh: '斩林客', en: 'Reaver'}, power: 1980, hp: 980, atk: 290, def: 110, crit: 24, critDmg: 225, res: 41};
const MAIN = PROFILE ? (PROFILE.kind === 'demon_lord'
  ? {name: {zh: '主角 · 魔王', en: 'You · lord'}, grade: 'starlit', role: 'lord', path: ['bloodfeast', 'nightfall', 'dominion'].includes(PROFILE.cls) ? PROFILE.cls : null, look: 3, lvl: PROFILE.lvl, hp: PROFILE.hp, atk: PROFILE.atk, def: PROFILE.def, crit: PROFILE.crit, critDmg: PROFILE.critDmg, main: true}
  : {name: {zh: '主角', en: 'You'}, grade: GRADE_SHARE[PROFILE.grade] ? PROFILE.grade : 'gold', role: PROFILE.role ?? 'woodcutter', cls: PROFILE.cls, look: 3, lvl: PROFILE.lvl, hp: PROFILE.hp, atk: PROFILE.atk, def: PROFILE.def, crit: PROFILE.crit, critDmg: PROFILE.critDmg, main: true})
  : {name: {zh: 'nightowl.ai', en: 'nightowl.ai'}, grade: 'starlit', role: 'woodcutter', cls: 'reaver', look: 3, lvl: 34, hp: 980, atk: 290, def: 110, crit: 24, critDmg: 225, main: true};
const ROSTER = {...(PROFILE ? (() => {
  const drill = Number(QS.get('drill') ?? 0.6), mil = Number(QS.get('mil') ?? 0.45), roles = ['woodcutter', 'miner', 'hunter', 'builder', 'farmer'];
  const list = PROFILE.heroes.map(h => { const L = Math.max(h.lvl, Math.ceil(PROFILE.lvl * drill)); if (L === h.lvl) return h; const f = heroStats(h.grade, h.role, L);
    return {...h, lvl: L, hp: Math.max(h.hp, f.hp), atk: Math.max(h.atk, f.atk), def: Math.max(h.def, f.def)}; });
  return Object.fromEntries(list.map((h, i) => [`h${i}`, {name: {zh: `${h.militia ? '民兵' : ROLE_NAME[h.role].zh}${i + 1}`, en: `${h.militia ? 'Militia' : ROLE_NAME[h.role].en} ${i + 1}`}, grade: h.grade, role: h.role, id: h.id ?? null,
    cls: h.cls, look: ROLE_LOOK[h.role] ?? 1, lvl: h.lvl, hp: h.hp, atk: h.atk, def: h.def, crit: h.crit, critDmg: h.critDmg, gear: h.from === 'unit' ? 1 : 0, ...(h.role === 'farmer' ? {heal: 0.06} : {})}]));
})() : {
  mk: {name: {zh: '神射手', en: 'Marksman'}, grade: 'gold', role: 'hunter', cls: 'marksman', look: 7, lvl: 31, ...heroStats('gold', 'hunter', 31), gear: 0},
  sd: {name: {zh: '破军者', en: 'Sunderer'}, grade: 'gold', role: 'miner', cls: 'sunderer', look: 11, lvl: 29, ...heroStats('gold', 'miner', 29), gear: 9},
  hb: {name: {zh: '药师', en: 'Herbalist'}, grade: 'silver', role: 'farmer', cls: 'herbalist', look: 2, lvl: 26, ...heroStats('silver', 'farmer', 26), gear: 0, heal: 0.06},
  bd: {name: {zh: '工匠', en: 'Builder'}, grade: 'silver', role: 'builder', look: 9, lvl: 22, ...heroStats('silver', 'builder', 22), gear: 0},
  wc: {name: {zh: '樵夫', en: 'Woodcutter'}, grade: 'iron', role: 'woodcutter', look: 14, lvl: 18, ...heroStats('iron', 'woodcutter', 18), gear: 0},
  tr: {name: {zh: '追猎者', en: 'Tracker'}, grade: 'silver', role: 'hunter', cls: 'tracker', look: 7, lvl: 24, ...heroStats('silver', 'hunter', 24), gear: 0},
  hm: {name: {zh: '重锤师', en: 'Hammerwright'}, grade: 'gold', role: 'builder', cls: 'hammerwright', look: 9, lvl: 27, ...heroStats('gold', 'builder', 27), gear: 0},
  fo: {name: {zh: '林地巡守', en: 'Forester'}, grade: 'silver', role: 'woodcutter', cls: 'forester', look: 14, lvl: 21, ...heroStats('silver', 'woodcutter', 21), gear: 0},
  hl: {name: {zh: '农夫', en: 'Farmer'}, grade: 'iron', role: 'farmer', look: 2, lvl: 15, ...heroStats('iron', 'farmer', 15), gear: 0, heal: 0.06},
})};
const SQUAD = {me: MAIN}, KEYS = [], WILD = 'wild';
let wheelReady = false;
const GRADE_ORDER = {starlit: 4, gold: 3, silver: 2, iron: 1};
const oneEach = sel => { const seen = new Set([MAIN.role]); return sel.filter(k => ROSTER[k] && !seen.has(ROSTER[k].role) && seen.add(ROSTER[k].role)); };
const autoFive = () => oneEach(Object.keys(ROSTER).sort((a, b) => (GRADE_ORDER[ROSTER[b].grade] - GRADE_ORDER[ROSTER[a].grade]) || ROSTER[b].lvl - ROSTER[a].lvl)).slice(0, 5);
function setSquad(sel) {
  for (const k of Object.keys(SQUAD)) if (k !== 'me') delete SQUAD[k];
  const roles = ['woodcutter', 'miner', 'hunter', 'builder', 'farmer'], L = Math.max(1, Math.ceil(MAIN.lvl * Number(QS.get('mil') ?? 0.45)));
  oneEach(sel).slice(0, 5).forEach(k => { SQUAD[k] = ROSTER[k]; });
  const had = new Set(Object.values(SQUAD).map(H => H.role)), free = roles.filter(r => !had.has(r));
  for (let i = 0; i < free.length && Object.keys(SQUAD).length < 6; i++) { const role = free[i]; SQUAD[`m${i}`] = {name: {zh: `民兵${i + 1}`, en: `Militia ${i + 1}`}, grade: 'iron', role, cls: null, look: ROLE_LOOK[role] ?? 1, lvl: L, militia: true, ...heroStats('iron', role, L), gear: 0, ...(role === 'farmer' ? {heal: 0.06} : {})}; }
  for (let i = 0; Object.keys(SQUAD).length < 6; i++) SQUAD[`g${i}`] = {name: {zh: '营地卫兵', en: 'Camp guard'}, grade: 'iron', role: 'guard', cls: null, look: 1, lvl: L, guard: true, ...heroStats('iron', 'guard', L), gear: 0};
  KEYS.length = 0; KEYS.push(...Object.keys(SQUAD));
  if (wheelReady) { for (const k of Object.keys(WEIGHTS)) if (!WILDS.has(k)) delete WEIGHTS[k]; for (const k of KEYS) WEIGHTS[k] = 16; }
}
const MUSTER_KEY = `rw-muster${QS.get('prof') ? `-${QS.get('prof')}` : ''}`;
setSquad((() => { if (BENCH) return autoFive(); if (LOCK) return env.input?.sel ?? autoFive(); try { const v = (JSON.parse(localStorage.getItem(MUSTER_KEY) || 'null') ?? []).filter(k => ROSTER[k]); if (v.length) return v; } catch {} return autoFive(); })());
const RUNES = ['venom', 'fire', 'shadow'], WILDS = new Set([WILD, ...RUNES]);
const RUNE0 = Number(QS.get('runes') ?? 1);
const WEIGHTS = {...Object.fromEntries(KEYS.map(k => [k, 16])), [WILD]: 0, ...Object.fromEntries(['venom', 'fire', 'shadow'].map(r => [r, RUNE0]))};
wheelReady = true;
const EL_COL = {venom: '#7fd04a', fire: '#ff6b3d', shadow: '#b48cff'};
const PAID = (QS.get('paid') || '2,3,4,5,6,7').split(',').map(Number);
const AFFIXES = {atk: [8, 20], hp: [10, 25], crit: [5, 15], leech: [2, 5], thorns: [5, 15], res_shadow: [10, 20], res_venom: [10, 20], res_fire: [10, 20],
  slay_undead: [10, 20], slay_beast: [10, 20], slay_demon: [10, 20], haste: [8, 16]};
const AFF_COUNT = {iron: 1, silver: 1, gold: 2, starlit: 2};
const AWAKE_AT = [10, 20, 30];
const CLASS_ARROW = 0.05, BENMING = 0.15;
const CLASSES = {
  forester: {role: 'woodcutter', name: {zh: '林地巡守', en: 'Forester'}, lean: 'hp', ar: {hp: 2, atk: 0, spd: 1}, sk: ['tough'], promo: {zh: '古林巡守', en: 'Old-Wood Warden'}, psk: 'frenzy'},
  woodwright: {role: 'woodcutter', name: {zh: '林木匠', en: 'Woodwright'}, lean: 'spd', ar: {hp: 1, atk: 0, spd: 2}, sk: ['whirl'], promo: {zh: '巧木大匠', en: 'Grain Master'}, psk: 'quick'},
  reaver: {role: 'woodcutter', name: {zh: '斩林客', en: 'Reaver'}, lean: 'atk', ar: {hp: -1, atk: 3, spd: 1}, sk: ['streak'], promo: {zh: '双斧狂客', en: 'Twin-Axe Reaver'}, psk: 'frenzy'},
  elderwarden: {role: 'woodcutter', name: {zh: '古木卫', en: 'Elder Warden'}, lean: 'hp', star: true, ar: {hp: 3, atk: 1, spd: 0}, sk: ['whirl', 'tough'], promo: {zh: '万木之王', en: 'King of Wood'}, psk: 'streak'},
  prospector: {role: 'miner', name: {zh: '探脉者', en: 'Prospector'}, lean: 'spd', ar: {hp: 0, atk: 1, spd: 2}, sk: ['quick'], promo: {zh: '深脉行者', en: 'Deepvein Walker'}, psk: 'quake'},
  forgemaster: {role: 'miner', name: {zh: '熔炉匠', en: 'Forgemaster'}, lean: 'atk', ar: {hp: 0, atk: 3, spd: -1}, sk: ['sharp'], promo: {zh: '炉心宗师', en: 'Forge Heart'}, psk: 'crush'},
  sunderer: {role: 'miner', name: {zh: '破军者', en: 'Sunderer'}, lean: 'hp', ar: {hp: 2, atk: 1, spd: 0}, sk: ['rout'], promo: {zh: '破阵将', en: 'Line Breaker'}, psk: 'crush'},
  starsmith: {role: 'miner', name: {zh: '星铁巨匠', en: 'Starsmith'}, lean: 'atk', star: true, ar: {hp: 1, atk: 3, spd: 0}, sk: ['crush', 'sharp'], promo: {zh: '陨星锻王', en: 'Meteor Smith'}, psk: 'rout'},
  tracker: {role: 'hunter', name: {zh: '追猎者', en: 'Tracker'}, lean: 'spd', ar: {hp: 0, atk: 1, spd: 2}, sk: ['first'], promo: {zh: '影踪猎手', en: 'Shadow Tracker'}, psk: 'quick'},
  marksman: {role: 'hunter', name: {zh: '神射手', en: 'Marksman'}, lean: 'atk', ar: {hp: -1, atk: 3, spd: 0}, sk: ['hawk'], promo: {zh: '穿云神射', en: 'Cloud Piercer'}, psk: 'pierce'},
  bounty: {role: 'hunter', name: {zh: '赏金猎人', en: 'Bounty Hunter'}, lean: 'atk', ar: {hp: 0, atk: 2, spd: 1}, sk: ['bounty'], promo: {zh: '悬赏之王', en: 'Price on Heads'}, psk: 'pierce'},
  moonshot: {role: 'hunter', name: {zh: '月影射手', en: 'Moonshot'}, lean: 'spd', star: true, ar: {hp: 0, atk: 2, spd: 2}, sk: ['pierce', 'first'], promo: {zh: '月蚀之弓', en: 'Eclipse Bow'}, psk: 'hawk'},
  masterbuilder: {role: 'builder', name: {zh: '大匠', en: 'Master Builder'}, lean: 'hp', ar: {hp: 3, atk: 0, spd: 0}, sk: ['brace'], promo: {zh: '筑城宗师', en: 'Wall Maker'}, psk: 'tough'},
  hammerwright: {role: 'builder', name: {zh: '重锤师', en: 'Hammerwright'}, lean: 'atk', ar: {hp: 1, atk: 2, spd: 0}, sk: ['quake'], promo: {zh: '撼地锤师', en: 'Earth Shaker'}, psk: 'sharp'},
  totemkeeper: {role: 'builder', name: {zh: '图腾师', en: 'Totem Keeper'}, lean: 'hp', ar: {hp: 2, atk: -1, spd: 1}, sk: ['taunt'], promo: {zh: '万灵图腾', en: 'Totem of All'}, psk: 'recoil'},
  wallheart: {role: 'builder', name: {zh: '城墙之心', en: 'Wallheart'}, lean: 'hp', star: true, ar: {hp: 3, atk: 1, spd: 0}, sk: ['taunt', 'brace'], promo: {zh: '不落之城', en: 'Unfallen Keep'}, psk: 'recoil'},
  harvestlord: {role: 'farmer', name: {zh: '丰收地主', en: 'Harvest Lord'}, lean: 'hp', ar: {hp: 3, atk: 0, spd: 0}, sk: ['tough'], promo: {zh: '万顷之主', en: 'Lord of Fields'}, psk: 'shelter'},
  herbalist: {role: 'farmer', name: {zh: '药师', en: 'Herbalist'}, lean: 'spd', ar: {hp: 1, atk: -1, spd: 2}, sk: ['potent'], promo: {zh: '回春圣手', en: 'Spring Healer'}, psk: 'revive'},
  shaman: {role: 'farmer', name: {zh: '唤灵萨满', en: 'Spirit Shaman'}, lean: 'atk', ar: {hp: 1, atk: 1, spd: 1}, sk: ['song'], promo: {zh: '万灵歌者', en: 'Choir of Spirits'}, psk: 'shelter'},
  springherald: {role: 'farmer', name: {zh: '春神使', en: 'Spring Herald'}, lean: 'spd', star: true, ar: {hp: 2, atk: 0, spd: 2}, sk: ['potent', 'shelter'], promo: {zh: '万物复苏', en: 'All Things Wake'}, psk: 'revive'}};
const CLASS_BY = {woodcutter: ['forester', 'woodwright', 'reaver', 'elderwarden'], miner: ['prospector', 'forgemaster', 'sunderer', 'starsmith'], hunter: ['tracker', 'marksman', 'bounty', 'moonshot'],
  builder: ['masterbuilder', 'hammerwright', 'totemkeeper', 'wallheart'], farmer: ['harvestlord', 'herbalist', 'shaman', 'springherald']};
const GRADE_PAIR = {iron: [0, 1], silver: [1, 2], gold: [2, 0], starlit: [3, 2]};
const ROLE_LEAN = {lord: 'atk', woodcutter: 'atk', miner: 'atk', builder: 'hp', farmer: 'hp', hunter: 'spd', guard: 'hp'};
const WILDS_CLASS = {marksman: 'marksman', sunderer: 'sunderer', herbalist: 'herbalist', forester: 'forester', woodwright: 'woodwright', reaver: 'reaver', prospector: 'prospector', forgemaster: 'forgemaster',
  tracker: 'tracker', bounty_hunter: 'bounty', bounty: 'bounty', master_builder: 'masterbuilder', masterbuilder: 'masterbuilder', hammerwright: 'hammerwright', totem_keeper: 'totemkeeper', totemkeeper: 'totemkeeper',
  harvest_lord: 'harvestlord', harvestlord: 'harvestlord', spirit_shaman: 'shaman', shaman: 'shaman'};
function classOptions(u) {
  const role = u.h.role, ids = CLASS_BY[role]; if (!ids) return [];
  const out = GRADE_PAIR[u.h.grade ?? 'iron'].map(i => ids[i]);
  const fed = u.fed ?? {}, lean = Object.entries(fed).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (lean) { const c = ids.slice(0, 3).find(id => CLASSES[id].lean === lean && !out.includes(id)); if (c) out.push(c); }
  const own = WILDS_CLASS[u.h.cls]; if (own && CLASSES[own]?.role === role && !out.includes(own)) { if (out.length < 3) out.push(own); else out[2] = own; }
  return out;
}
const classMul = u => { const C = CLASSES[u.cls2]; if (!C) return {hp: 1, atk: 1, spd: 1};
  const st = (u.star ?? 1) >= 4 ? 1 : 0, own = u.benming ? BENMING : 0, m = k => 1 + CLASS_ARROW * (C.ar[k] + st);
  return {hp: m('hp') * (1 + own), atk: m('atk') * (1 + own), spd: m('spd')}; };
const CLASS_SKILLS = {lord: ['drain'], marksman: ['far', 'first', 'pierce', 'hawk'], sunderer: ['break', 'crush', 'quake', 'rout'], herbalist: ['mend', 'potent', 'shelter', 'revive'],
  builder: ['hold', 'taunt', 'brace', 'recoil'], woodcutter: ['cleave', 'streak', 'whirl', 'frenzy'], miner: ['break', 'crush', 'quake', 'rout'], hunter: ['far', 'first', 'pierce', 'hawk'], farmer: ['mend', 'potent', 'shelter', 'revive']};
const SKILL = {drain: {zh: ['吸血', '打掉的血回 15%，每击最多回 5% 生命'], en: ['Lifesteal', '15% of damage back as health, 5% of health a blow at most']},
  night: {zh: ['夜晚之力', '伤害 +25%，受到伤害 −15%，暴击率 +5%'], en: ['Night power', 'Damage +25%, damage taken −15%, crit +5%']},
  bloodshield: {zh: ['血盾', '满血后多吸的血变成护盾，最多 25% 生命，每波清零'], en: ['Blood shield', 'Lifesteal past full health a shield, 25% of health at most, cleared each wave']},
  bloodpact: {zh: ['血契', '吸到的血三分之一给伤得最重的友军'], en: ['Blood pact', 'A third of the lifesteal to the most hurt ally']},
  endless: {zh: ['永夜', '夜晚之力再提高 50%'], en: ['Endless night', 'Night power half again']},
  darkstrike: {zh: ['暗袭', '每波前 2 击必定暴击，暴击伤害 +30%'], en: ['Dark strike', "A wave's first 2 blows critical, +30% critical damage"]},
  lead: {zh: ['领军', '场上每有一名友军伤害 +2%，最多 +18%'], en: ['Leading', '+2% damage an ally on the field, 18% at most']},
  orders: {zh: ['军令', '人数最多的职业羁绊多算一人'], en: ['Orders', 'The most numerous trade counts one more for its bond']},
  tough: {zh: ['坚韧', '生命 +20%'], en: ['Tough', 'Health +20%']}, quick: {zh: ['迅捷', '攻速 +15%'], en: ['Quick', 'Attack speed +15%']},
  sharp: {zh: ['锋锐', '攻击 +15%'], en: ['Sharp', 'Attack +15%']}, bounty: {zh: ['悬赏', '对首领伤害 +25%'], en: ['Bounty', 'Bosses take +25%']},
  song: {zh: ['灵歌', '身边的友军攻击 +8%'], en: ['Spirit song', 'Allies near +8% attack']},
  far: {zh: ['远射', '离目标越远伤害越高，最多 +9%'], en: ['Long shot', 'Farther targets take more, up to +9%']},
  first: {zh: ['先手', '每波第一箭伤害 ×2，并眩晕 0.5 秒'], en: ['First strike', "A wave's first arrow ×2 and stuns 0.5 s"]},
  pierce: {zh: ['穿云', '箭穿过去，后面的怪受 50% 伤害'], en: ['Pierce', 'The one behind takes 50%']},
  hawk: {zh: ['鹰眼', '暴击率 +15%，暴击伤害 ×2.6'], en: ['Hawk eye', 'Crit +15%, crits ×2.6']},
  break: {zh: ['破甲', '命中叠 1 层，每层受到伤害 +4%，最多 3 层'], en: ['Break', 'Each hit a stack, +4% damage taken, 3 at most']},
  crush: {zh: ['碎骨', '对破甲满层的怪伤害 +15%'], en: ['Crush', '+15% on a fully broken foe']},
  quake: {zh: ['震地', '每第 4 击眩晕附近的怪 0.6 秒'], en: ['Quake', 'Every 4th blow stuns those near 0.6 s']},
  rout: {zh: ['破阵', '破甲最多 5 层，每层 +6%'], en: ['Rout', 'Break to 5 stacks, +6% each']},
  mend: {zh: ['药香', '治疗受伤最重的友军'], en: ['Mend', 'Heals the most hurt']},
  potent: {zh: ['药力', '治疗量 +30%'], en: ['Potency', 'Heals +30%']},
  shelter: {zh: ['护佑', '被治疗的友军 3 秒内受到伤害 −20%'], en: ['Shelter', 'The healed take −20% for 3 s']},
  revive: {zh: ['回春', '每波第一个倒下的友军以 40% 生命站起'], en: ['Renewal', "A wave's first to fall rises at 40%"]},
  hold: {zh: ['坚守', '受到伤害 −10%'], en: ['Hold', 'Takes −10%']},
  taunt: {zh: ['嘲讽', '相邻两排近处的怪先打它'], en: ['Taunt', 'Foes near it in the next rows strike it first']},
  brace: {zh: ['加固', '受到伤害再 −15%'], en: ['Brace', 'Takes −15% more']},
  recoil: {zh: ['反震', '反弹 20% 受到的伤害'], en: ['Recoil', 'Returns 20% of blows taken']},
  cleave: {zh: ['劈砍', '同时劈到第二个怪，50% 伤害'], en: ['Cleave', 'A second foe takes 50%']},
  streak: {zh: ['连斩', '本波每击杀一个怪伤害 +4%，最多 5 层'], en: ['Streak', '+4% a kill this wave, 5 at most']},
  whirl: {zh: ['旋斧', '每第 5 击打到范围内所有怪'], en: ['Whirl', 'Every 5th blow hits all in reach']},
  frenzy: {zh: ['狂伐', '生命低于一半时攻速 +20%'], en: ['Frenzy', 'Below half health, +20% speed']}};
const LORD_PATH = {bloodfeast: ['bloodshield', 'bloodpact'], nightfall: ['endless', 'darkstrike'], dominion: ['lead', 'orders']};
const skillsOf = u => { if (!u?.h) return []; const st = u.star ?? 1;
  if (u.h.role === 'lord') { const P = LORD_PATH[u.h.path] ?? []; return ['drain', ...(st >= 2 ? ['night'] : []), ...(st >= 3 && P[0] ? [P[0]] : []), ...(st >= 4 && P[1] ? [P[1]] : [])]; }
  const base = (CLASS_SKILLS[u.h.role] ?? [])[0], C = CLASSES[u.cls2];
  return [base, ...(C ? C.sk : []), ...(C && (u.star ?? 1) >= 3 ? [C.psk] : [])].filter(Boolean); };
const has = (u, sk) => !!u?.h && skillsOf(u).includes(sk);
const unityCrit = () => { if (!relicLv('r_unity')) return 0; const n = new Set(onField().map(u => u.h.role)).size; return n >= 5 ? 0.2 : n * relicV('r_unity'); };
const BOND = {woodcutter: {at: [2, 4], v: [0.08, 0.16]}, miner: {at: [2, 4], v: [0.08, 0.16]}, hunter: {at: [2, 4], v: [0.06, 0.12]}, farmer: {at: [2, 4], v: [0.02, 0.04]}, builder: {at: [2, 4], v: [1, 2]}};
const BOND_D = {woodcutter: {zh: '攻击 +8% / +16%', en: 'Attack +8% / +16%'}, miner: {zh: '受到伤害 −8% / −16%', en: 'Damage taken −8% / −16%'}, hunter: {zh: '暴击率 +6% / +12%', en: 'Crit +6% / +12%'},
  farmer: {zh: '每 5 秒回复 2% / 4% 生命', en: '2% / 4% health every 5 s'}, builder: {zh: '营门护盾 1 / 2 层', en: 'Gate shield 1 / 2'}};
const onField = () => G.units.filter(u => u.alive || G.phase !== 'fight');
const ordersRole = () => { if (!onField().some(u => has(u, 'orders'))) return null; const c = {}; for (const u of onField()) if (u.h.role !== 'lord') c[u.h.role] = (c[u.h.role] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; };
const bondTier = role => { if (!BOND[role]) return 0; const n = onField().filter(u => u.h.role === role).length + (ordersRole() === role ? 1 : 0) + (G.bondPlus?.[role] ?? 0), at = BOND[role].at; return n >= at[1] ? 2 : n >= at[0] ? 1 : 0; };
const bondV = role => { const t = bondTier(role); return t ? BOND[role].v[t - 1] : 0; };
const LUCK = {nat: 0.2274, debt: [-3, 3],
  early: {2: {most: 1, at: {3: 0.25, 4: 0.6, 5: 1}}, 3: {most: 2, at: {4: 0.2, 5: 0.55, 6: 1}}},
  streak: {from: 4, at: {4: 0.15, 5: 0.3, 6: 0.5, 7: 0.75}, sure: 8},
  round: {fromSpin: 3, at: {2: 0.7, 3: 0.7, 4: 0.7, 5: 0.7, 6: 0.45, 7: 0.2}},
  dryWaves: 3, dryFrom: 4};
const BOSSES = [{kind: 'skeleton', key: 'bonewright', name: {zh: '骨匠', en: 'The Bonewright'}, hp: 22, atk: 2.6, sp: 18, skills: ['bones', 'boneward']},
  {kind: 'vampire', key: 'hollow', name: {zh: '空洞之王', en: 'The Hollow King'}, hp: 54, atk: 4.2, sp: 20, skills: ['drain', 'dread']},
  {kind: 'lich', key: 'seer', name: {zh: '霜之先知', en: 'The Frost Seer'}, hp: 136, atk: 6, sp: 16, skills: ['nova', 'freeze']}];
const BOSS_K = {hp: Number(QS.get('bhp') || 1), atk: Number(QS.get('batk') || 1)};
const BOSS_SK = {cleave: {r: 34, share: Number(QS.get('cleave') || 0)}, bones: {every: Number(QS.get('bevery') || 14), n: 2}, boneward: {at: 0.5, shield: 3}, drain: {share: 0.3}, dread: {every: 10, n: 2, secs: 1.5}, nova: {every: 9, atk: 0.25}, freeze: {every: 12, secs: 2}};
const ENDLESS = {from: 31, hp: Number(QS.get('ehp') || 0.08), atk: Number(QS.get('eatk') || 0.04)};
const endlessMul = (k, past) => ipow(1 + ENDLESS[k], past);
const TIER_PRICE = {C: [4, 6, 8], U: [6, 9], R: [9], L: [12]}, TIER_COL = {C: '#8a3a2a', U: '#2a5a8a', R: '#6a3a8a', L: '#a8641a'}, TIER_ODDS = {C: 50, U: 30, R: 13, L: 7};
const TIER_NAME = {zh: {C: '普通', U: '稀有', R: '史诗', L: '传说'}, en: {C: 'Common', U: 'Uncommon', R: 'Rare', L: 'Legendary'}};
const RELIC_LV = {r_fire: [0.02, 0.03, 0.04], r_gate: [2, 4, 6], r_shadow: [0.15, 0.25, 0.35], r_horn: [0.08, 0.12, 0.16], r_flag: [1, 2],
  m_axe: [0.06, 0.09, 0.12], m_chisel: [0.06, 0.09, 0.12], m_arrow: [0.05, 0.08, 0.11], m_herb: [0.08, 0.12, 0.16], m_plan: [0.05, 0.08, 0.11],
  r_barricade: [3, 4, 5], r_caltrops: [0.3, 0.4, 0.5], r_wake: [0.5, 0.8, 1], r_watchhorn: [0.2, 0.3, 0.4],
  r_oath: [0.06, 0.1], r_pact: [0.3, 0.4], r_whistle: [0.5, 0.8],
  r_eyrie: [0.3], r_forge: [1], r_totem: [0.6], r_boar: [1], r_unity: [0.03], r_crate: [1], r_anvil: [0.35]};
const RELIC_AT = {r_fire: {zh: '每 6 秒回复 {v}% 生命', en: '{v}% health every 6 s', pct: true}, r_gate: {zh: '营门上限 +{v}', en: 'Gate +{v}'},
  r_shadow: {zh: '全体暗抗 +{v}%', en: 'Shadow res +{v}%', pct: true}, r_horn: {zh: '全体伤害 +{v}%', en: 'All damage +{v}%', pct: true}, r_flag: {zh: '上场名额 +{v}', en: 'Places +{v}'},
  m_axe: {zh: '樵夫攻击 +{v}%', en: 'Woodcutters attack +{v}%', pct: true}, m_chisel: {zh: '矿工生命 +{v}%', en: 'Miners health +{v}%', pct: true},
  m_arrow: {zh: '猎人攻速 +{v}%', en: 'Hunters speed +{v}%', pct: true}, m_herb: {zh: '治疗量 +{v}%', en: 'Heals +{v}%', pct: true}, m_plan: {zh: '工匠受伤 −{v}%', en: 'Builders take −{v}%', pct: true},
  r_barricade: {zh: '中路拒马挡 {v} 秒', en: 'Mid barricade {v} s'}, r_caltrops: {zh: '营门前的怪减速 {v}%', en: 'Gate foes slowed {v}%', pct: true},
  r_wake: {zh: '被控制早醒 {v} 秒', en: 'Wake {v} s sooner'}, r_watchhorn: {zh: '首次漏怪后攻速 +{v}%', en: 'First leak: speed +{v}%', pct: true},
  r_oath: {zh: '每空 1 名额攻击 +{v}%', en: '+{v}% attack per empty place', pct: true}, r_pact: {zh: '攻击 +{v}%，治疗减半', en: 'Attack +{v}%, heals halved', pct: true},
  r_whistle: {zh: '溢出伤害 {v}% 留给首领', en: '{v}% of overkill to the boss', pct: true},
  r_eyrie: {zh: '后排中间成哨塔', en: 'Back middle a tower'}, r_forge: {zh: '溢出治疗换余烬', en: 'Overheal to embers'}, r_totem: {zh: '营门前立图腾', en: 'A totem at the gate'},
  r_boar: {zh: '每波野猪冲阵', en: 'A boar charges each wave'}, r_unity: {zh: '每种职业暴击 +3%', en: '+3% crit per role'}, r_crate: {zh: '每波借 1 件遗物', en: 'A relic lent each wave'},
  r_anvil: {zh: '生命 +35%，攻速 −15%', en: 'Health +35%, speed −15%'}};
const ownedLv = k => G.relics.filter(x => x === k).length;
const relicLv = k => (G.lent === k ? RELIC_LV[k].length : ownedLv(k));
const relicText = (k, lv) => { const A = RELIC_AT[k], v = RELIC_LV[k][Math.max(1, Math.min(lv, RELIC_LV[k].length)) - 1]; return A[lang].replace('{v}', A.pct ? Math.round(v * 100) : v); };
const roleOf = u => u.h?.role;
const healMul = () => (relicLv('r_pact') ? 0.5 : 1) * (1 + relicV('m_herb'));
function heal(u, v) { const want = Math.round(v * healMul() * (G.wave >= ENDLESS.from && G.t - G.fightT0 > 60 ? 0.5 : 1)), room = u.max - u.hp; u.hp = Math.min(u.max, u.hp + want);
  if (relicLv('r_forge') && want > room) { G.forge = (G.forge ?? 0) + (want - Math.max(0, room)) / u.max; while (G.forge >= 1) { G.forge -= 1; G.embers++; const [x, y] = posOf(u); toast('+1', x, y - 60, '#ffb07a'); } } }
const relicV = k => (relicLv(k) ? RELIC_LV[k][relicLv(k) - 1] : 0);
const relicPrice = k => TIER_PRICE[SHOP_ITEMS[k].tier][ownedLv(k)];
const CORE_EVERY = [5, 10, 10, 15, 15, 15, 20, 20], CORE_LATER = 25;
const EYRIE_SLOT = 3, onTower = u => !!relicLv('r_eyrie') && u.slot === EYRIE_SLOT && WEAPON_OF[u.h?.role] === 'bow',
  TOTEM_X = 300, BARRICADE_X = 470, CALTROP_X = 345;
const FEED = {atk: 0.01, hp: 0.015, speed: 0.005, half: 30, speedTenth: 200, slots: {iron: 2, silver: 2, gold: 3, starlit: 3},
  starAt: {iron: [5], silver: [6, 14], gold: [8, 18], starlit: [10, 20, 32]}, ember: 1};
const effLv = (L, steps) => { let e = 0, from = 0; for (const [to, r] of steps) { e += Math.max(0, Math.min(L, to) - from) * r; from = to; if (L <= to) break; } return e; };
const feedMul = u => { const L = u.lv ?? 0, e = effLv(L, [[FEED.half, 1], [Infinity, 0.5]]), es = effLv(L, [[FEED.half, 1], [FEED.speedTenth, 0.5], [Infinity, 0.1]]);
  return {atk: 1 + FEED.atk * e, hp: 1 + FEED.hp * e, speed: 1 + FEED.speed * es}; };
const CAP = {base: 5, flagMost: 2, heavy: 0.06, light: 0.05};
const capOf = () => CAP.base + G.relics.filter(k => k === 'r_flag').length;
const costOf = u => ((u.aff ?? []).some(a => a.k === 'heavy') ? 2 : (u.aff ?? []).some(a => a.k === 'light') ? 0 : 1);
const usedPlaces = () => G.units.filter(u => u.alive || G.phase !== 'fight').reduce((x, u) => x + costOf(u), 0);
const AFF_COL = {heavy: '#ffd65a', light: '#e6e6e6', atk: '#ff8a5c', hp: '#0ecb81', crit: '#ffe066', leech: '#f6465d', thorns: '#c8ccd4', res_shadow: '#b48cff', res_venom: '#7fd04a', res_fire: '#ff6b3d', slay_undead: '#b48cff', slay_beast: '#7fd04a', slay_demon: '#ff6b3d', haste: '#4fc3e8'};
const FREE = {first: Number(QS.get('free1') ?? 5), rest: Number(QS.get('freer') ?? 0)};
const freeNow = () => (G.wave === 1 && (G.runN ?? 1) === 1 ? FREE.first : FREE.rest) + (G.base.freeSpins - 1);
const spinsMax = () => freeNow() + (G.wave >= ENDLESS.from && QS.get('endfree') === '1' ? 0 : PAID.length);
const PRICE_W = Number(QS.get('pw') || 0);
const priceOf = i => (i < freeNow() ? 0 : Math.round((PAID[i - freeNow()] ?? 99) * (1 + PRICE_W * ((G?.wave ?? 1) - 1))));

const LW = 640, LH = 360;
const SMALL = QS.get('small') === '1';
const cv = document.getElementById('c'), out = cv.getContext('2d');
const buf = Object.assign(document.createElement('canvas'), {width: LW, height: LH}), g = buf.getContext('2d');
g.imageSmoothingEnabled = false;
let S = 2, dpr = 1;
function fit() {
  dpr = Math.min(2, devicePixelRatio || 1);
  S = Math.max(1, Math.floor(Math.min(innerWidth / LW, innerHeight / LH)));
  if (Math.min(innerWidth / LW, innerHeight / LH) < 1) S = Math.min(innerWidth / LW, innerHeight / LH);
  cv.style.width = `${LW * S}px`; cv.style.height = `${LH * S}px`;
  cv.width = Math.round(LW * S * dpr); cv.height = Math.round(LH * S * dpr);
}
addEventListener('resize', fit); fit();
const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});
const hexN = h => core.hex(h);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const lerpHex = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const px = (c, x, y, col, w2 = 1, h2 = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w2, h2); };

const FX0 = 220, FY0 = 30, FW = 410, FH = 252;
const field = canvas(FW, FH), f = field.getContext('2d');
const PAL = {
  ink: '#1a1022', ink2: '#2a1c34',
  stone: ['#1a1022', '#2b2236', '#3a2f48', '#4e4260', '#6a5c80', '#8a7ca0'],
  parch: ['#5e4c36', '#8a7454', '#b8a47c', '#d4c49c', '#e8dcc0', '#f6eedb'],
  wood: ['#1a1022', '#3a2418', '#5a3a24', '#7a5232', '#9c6e42'],
  brass: ['#3a2410', '#6d4a10', '#a8741a', '#e0a82a', '#ffd65a', '#fff2b0'],
  sky: ['#0d0b1c', '#13122a', '#1a1a3a', '#22244a', '#2c305a', '#363c6a'],
  leaf: ['#0f1a1e', '#15282a', '#1c3a34', '#26503e', '#346a4a', '#4a8458', '#6aa26a'],
  trunk: ['#2a1c2a', '#40303a', '#5a4448', '#7a5e58'],
  grass: ['#121c1c', '#172620', '#1d3026', '#253a2a', '#2e4a30'],
  earth: ['#241a22', '#33262a', '#453630', '#58463a', '#6e5a48'],
  moon: ['#f6efd6', '#e2dac6', '#b9b2c4', '#8a86a8'],
};
const INK = PAL.ink;
function canopy(cx2, circles, ramp, {light = [0.62, -0.78], spark = PAL.leaf[6]} = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y, r] of circles) { x0 = Math.min(x0, x - r - 1); y0 = Math.min(y0, y - r - 1); x1 = Math.max(x1, x + r + 1); y1 = Math.max(y1, y + r + 1); }
  const inside = (x, y) => { let best = null, bv = -1; for (const [cx3, cy3, r] of circles) { const v = r - hyp(x - cx3, y - cy3); if (v >= 0 && v > bv) { bv = v; best = [cx3, cy3, r]; } } return best; };
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
    const c0 = inside(x + 0.5, y + 0.5);
    if (!c0) { if (inside(x + 1.5, y + 0.5) || inside(x - 0.5, y + 0.5) || inside(x + 0.5, y + 1.5) || inside(x + 0.5, y - 0.5)) px(cx2, x, y, INK); continue; }
    const [cx3, cy3, r] = c0, nx = (x + 0.5 - cx3) / r, ny = (y + 0.5 - cy3) / r, d = nx * light[0] + ny * light[1] + (rnd() - 0.5) * 0.25 + BAYER[(y & 3) * 4 + (x & 3)] / 40;
    const t = d > 0.55 ? 3 : d > 0.15 ? 2 : d > -0.35 ? 1 : 0;
    px(cx2, x, y, ramp[t]);
    if (t === 3 && rnd() < 0.08) px(cx2, x, y, spark);
  }
}
function trunk(cx2, x, top, bot, w2) {
  for (let y = top; y < bot; y++) { const flare = y > bot - 5 ? (y - (bot - 5)) : 0; for (let dx = -Math.floor(w2 / 2) - flare; dx <= Math.floor(w2 / 2) + flare; dx++) px(cx2, x + dx, y, dx <= -Math.floor(w2 / 2) - flare + 0 ? INK : dx >= Math.floor(w2 / 2) + flare ? INK : dx > 0 ? PAL.trunk[3] : y % 7 === 0 ? PAL.trunk[0] : PAL.trunk[1]); }
}
const fg = canvas(FW, FH), fgc = fg.getContext('2d');
function paintField() {
  seed = 11;
  const HOR = 120;
  for (let y = 0; y < HOR + 8; y++) for (let x = 0; x < FW; x++) {
    const t = y / HOR * (PAL.sky.length - 1), i = Math.floor(t), k = t - i, b = BAYER[(y & 3) * 4 + (x & 3)] / 16;
    px(f, x, y, PAL.sky[Math.min(PAL.sky.length - 1, i + (k > b ? 1 : 0))]);
  }
  const MX = 336, MY = 36;
  for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) { const d = hyp(x, y); if (d > 13 && d < 30 && (30 - d) / 17 * 0.5 > BAYER[((y + 32) & 3) * 4 + ((x + 32) & 3)] / 16) px(f, MX + x, MY + y, d < 20 ? PAL.sky[5] : PAL.sky[4]); }
  for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const d = hyp(x, y); if (d > 12.3) continue; const lit = (x - 3) * -0.05 + (y + 2) * 0.04; px(f, MX + x, MY + y, d > 11.4 ? PAL.moon[3] : lit < -0.3 ? PAL.moon[0] : lit < 0.15 ? PAL.moon[1] : PAL.moon[2]); }
  [[-4, -3, 2.5], [4, 3, 2], [3, -6, 1.6], [-3, 6, 2]].forEach(([x, y, r]) => { for (let a = 0; a < 40; a++) { const dx = rnd() * r * 2 - r, dy = rnd() * r * 2 - r; if (dx * dx + dy * dy < r * r) px(f, MX + x + dx, MY + y + dy, PAL.moon[2]); } });
  let h = 96;
  for (let x = 0; x < FW; x++) { h += (rnd() - 0.5) * 1.4 + Math.sin(x / 41) * 0.22; h = Math.max(84, Math.min(106, h)); const top = Math.round(h); for (let y = top; y < HOR + 10; y++) px(f, x, y, y === top ? PAL.sky[5] : y < top + 3 ? PAL.sky[3] : PAL.sky[2]); }
  for (let x = -10; x < FW + 10; x += 9 + Math.floor(rnd() * 7)) { const y = 116 + Math.floor(rnd() * 5), r = 6 + Math.floor(rnd() * 5); canopy(f, [[x, y, r], [x + r * 0.8, y + 2, r * 0.7], [x - r * 0.7, y + 3, r * 0.6]], [PAL.leaf[0], PAL.leaf[1], PAL.leaf[1], PAL.leaf[2]], {spark: PAL.leaf[2]}); }
  for (let y = 124; y < FH; y++) for (let x = 0; x < FW; x++) {
    const d = (y - 124) / (FH - 124), b = BAYER[(y & 3) * 4 + (x & 3)] / 16, n = rnd();
    let col = PAL.grass[Math.min(4, 1 + Math.floor(d * 2 + b + 0.2 * Math.sin(x / 17 + y / 7)))];
    if (n < 0.03) col = PAL.grass[4];
    const cx3 = (x - 170) / 158, cy3 = (y - 196) / 64, e = cx3 * cx3 + cy3 * cy3 + (rnd() - 0.5) * 0.1;
    if (e < 1) col = e > 0.9 ? PAL.earth[0] : PAL.earth[1 + ((d * 2 + b) > 1.1 ? 1 : 0) + (n < 0.04 ? 1 : 0)];
    px(f, x, y, col);
  }
  for (let i = 0; i < 300; i++) {
    const x = Math.floor(rnd() * FW), y = 128 + Math.floor(rnd() * (FH - 130)), cx3 = (x - 170) / 158, cy3 = (y - 196) / 64;
    if (cx3 * cx3 + cy3 * cy3 < 0.95) { if (rnd() < 0.35) { px(f, x, y, PAL.earth[4]); px(f, x + 1, y, PAL.earth[3]); px(f, x, y + 1, INK); } continue; }
    const col = rnd() < 0.5 ? PAL.leaf[3] : PAL.leaf[4];
    px(f, x, y - 2, col); px(f, x - 1, y - 1, col); px(f, x + 1, y - 1, col); px(f, x, y, PAL.grass[0]);
  }
  const tree = (x, base, r) => { trunk(f, x, base - r - 6, base, 4); canopy(f, [[x, base - r - 14, r], [x - r * 0.75, base - r - 8, r * 0.72], [x + r * 0.8, base - r - 9, r * 0.7], [x + r * 0.2, base - r * 1.6 - 10, r * 0.6]], [PAL.leaf[1], PAL.leaf[2], PAL.leaf[3], PAL.leaf[4]]); };
  tree(300, 140, 15); tree(372, 146, 18); tree(250, 132, 11); tree(118, 128, 10);
  for (const [sx, sy] of SLOT_XY) {
    const x = sx - FX0, y = sy - FY0;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -16; dx <= 16; dx++) {
      const e = (dx / 15.5) ** 2 + (dy / 4.6) ** 2;
      if (e > 1.12) continue;
      px(f, x + dx, y + dy, e > 0.86 ? INK : dy < -1 ? PAL.stone[4] : dy < 2 ? PAL.stone[3] : PAL.stone[2]);
    }
    [[-3, 0], [-2, -1], [-1, 0], [0, 1], [1, 0], [2, -1], [3, 0]].forEach(([dx, dy]) => px(f, x + dx, y + dy, '#7a5ac0'));
  }
  const GX = 6;
  for (let i = 0; i < 6; i++) {
    const x = GX + i * 7, top = 100 + (i % 2) * 5, bot = FH - 2;
    for (let y = top; y < bot; y++) {
      const tip = y - top < 5 ? Math.floor((y - top) / 1.6) : 3;
      for (let dx = -tip - 1; dx <= tip + 1; dx++) px(f, x + dx, y, Math.abs(dx) === tip + 1 ? INK : dx === tip ? PAL.wood[4] : y % 11 === 0 ? PAL.wood[1] : dx < 0 ? PAL.wood[2] : PAL.wood[3]);
    }
    for (const ly of [126, 196]) { px(f, x - 4, ly, PAL.parch[1], 9, 1); px(f, x - 4, ly + 1, PAL.parch[0], 9, 1); }
  }
  for (let y = 148; y < 238; y++) for (let x = GX + 2; x < GX + 36; x++) px(f, x, y, (x - GX) % 8 === 0 ? INK : y % 22 === 0 ? PAL.wood[1] : (x - GX) % 8 < 3 ? PAL.wood[3] : PAL.wood[2]);
  px(f, GX + 1, 147, INK, 36, 1); px(f, GX + 18, 148, INK, 1, 90);
  for (const y of [166, 214]) { px(f, GX + 2, y, PAL.stone[4], 34, 2); px(f, GX + 2, y + 2, INK, 34, 1); for (let x = GX + 5; x < GX + 36; x += 8) px(f, x, y, PAL.moon[1]); }
  for (let y = 110; y < 138; y++) for (let x = GX + 26; x < GX + 38; x++) { if (y > 132 && (x - GX - 26) % 6 > 2) continue; px(f, x, y, x === GX + 26 || x === GX + 37 || y === 110 ? INK : x === GX + 27 ? '#8a1a26' : '#c8203a'); }
  [[31, 118], [32, 117], [32, 118], [32, 119], [33, 118], [32, 120], [32, 121], [31, 122], [33, 122]].forEach(([x, y]) => px(f, GX + x, y + 2, PAL.brass[4]));
  for (let x = -8; x < FW + 8; x += 14 + Math.floor(rnd() * 10)) { const y = FH + 2 - Math.floor(rnd() * 4), r = 7 + Math.floor(rnd() * 5); canopy(fgc, [[x, y, r], [x + r * 0.9, y + 2, r * 0.75], [x - r * 0.8, y + 3, r * 0.7]], [PAL.leaf[0], PAL.leaf[1], PAL.leaf[2], PAL.leaf[3]]); }
}

const chrome = canvas(LW, LH), c = chrome.getContext('2d');
const WOOD = PAL.wood, STONE = PAL.stone, BRASS = PAL.brass;
function bevel(x, y, w2, h2, P, {inset = false} = {}) {
  c.fillStyle = INK; c.fillRect(x, y, w2, h2);
  c.fillStyle = P[2]; c.fillRect(x + 1, y + 1, w2 - 2, h2 - 2);
  c.fillStyle = inset ? P[1] : P[3]; c.fillRect(x + 1, y + 1, w2 - 2, 1); c.fillRect(x + 1, y + 1, 1, h2 - 2);
  c.fillStyle = inset ? P[3] : P[1]; c.fillRect(x + 1, y + h2 - 2, w2 - 2, 1); c.fillRect(x + w2 - 2, y + 1, 1, h2 - 2);
}
function chips(x, y, w2, h2, every = 31) {
  seed = x * 13 + y * 7 + w2;
  const notch = (nx, ny, horiz, out) => {
    const len = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < len; i++) { const ax = horiz ? nx + i : nx, ay = horiz ? ny : ny + i; c.clearRect(ax, ay, 1, 1); px(c, horiz ? ax : ax + (out ? -1 : 1), horiz ? ay + (out ? -1 : 1) : ay, INK); }
  };
  for (let i = 8 + Math.floor(rnd() * 10); i < w2 - 8; i += every + Math.floor(rnd() * 20)) { notch(x + i, y, true, false); if (rnd() < 0.7) notch(x + i + 7, y + h2 - 1, true, true); }
  for (let i = 8 + Math.floor(rnd() * 10); i < h2 - 8; i += every + Math.floor(rnd() * 20)) { notch(x, y + i, false, false); if (rnd() < 0.7) notch(x + w2 - 1, y + i + 5, false, true); }
}
function slab(x, y, w2, h2, {inset = false} = {}) {
  c.fillStyle = 'rgba(10,6,16,.65)'; c.fillRect(x + 4, y + 4, w2, h2);
  bevel(x, y, w2, h2, STONE, {inset});
  seed = x + y * 3;
  for (let i = 0; i < w2 * h2 / 60; i++) { const fx = x + 3 + Math.floor(rnd() * (w2 - 6)), fy = y + 3 + Math.floor(rnd() * (h2 - 6)); px(c, fx, fy, rnd() < 0.5 ? STONE[1] : STONE[3]); if (rnd() < 0.2) px(c, fx + 1, fy, STONE[3]); }
  chips(x, y, w2, h2);
}
function plaque(x, y, w2, h2 = 13) {
  for (let j = 0; j < h2; j++) {
    const rag = (j % 3 === 1 ? 1 : 0) + (j % 5 === 0 ? 1 : 0);
    for (let i = rag; i < w2 - rag; i++) px(c, x + i, y + j, j === 0 || j === h2 - 1 || i === rag || i === w2 - rag - 1 ? INK : j === 1 ? PAL.parch[5] : j >= h2 - 3 ? PAL.parch[2] : (i * 7 + j * 3) % 23 === 0 ? PAL.parch[3] : PAL.parch[4]);
  }
  for (const dx of [3, w2 - 4]) { px(c, x + dx, y + 3, PAL.wood[3]); px(c, x + dx, y + h2 - 4, PAL.wood[3]); }
}
function plank(x, y, w2, h2) {
  bevel(x, y, w2, h2, WOOD);
  seed = x * 7 + y;
  for (let i = 0; i < w2 * h2 / 40; i++) { const gx = x + 2 + Math.floor(rnd() * (w2 - 6)), gy = y + 2 + Math.floor(rnd() * (h2 - 4)); px(c, gx, gy, WOOD[1], 3 + Math.floor(rnd() * 6), 1); }
  for (const nx of [x + 3, x + w2 - 4]) for (const ny of [y + 3, y + h2 - 4]) { px(c, nx, ny, PAL.moon[1]); px(c, nx + 1, ny + 1, STONE[2]); }
}
function frame(x, y, w2, h2) {
  const ring = (d, col) => { c.fillStyle = col; c.fillRect(x - d, y - d, w2 + d * 2, 1); c.fillRect(x - d, y + h2 + d - 1, w2 + d * 2, 1); c.fillRect(x - d, y - d, 1, h2 + d * 2); c.fillRect(x + w2 + d - 1, y - d, 1, h2 + d * 2); };
  c.fillStyle = 'rgba(10,6,16,.65)'; c.fillRect(x + 4, y + h2 + 4, w2 + 4, 4); c.fillRect(x + w2 + 4, y + 4, 4, h2 + 4);
  ring(5, INK); ring(4, STONE[4]); ring(3, STONE[3]); ring(2, STONE[2]); ring(1, INK);
  c.fillStyle = STONE[1]; c.fillRect(x - 4, y + h2 + 3, w2 + 8, 1); c.fillRect(x + w2 + 3, y - 4, 1, h2 + 8);
  chips(x - 5, y - 5, w2 + 10, h2 + 10, 37);
  for (const [cx2, cy2, sx, sy] of [[x - 5, y - 5, 1, 1], [x + w2 + 4, y - 5, -1, 1], [x - 5, y + h2 + 4, 1, -1], [x + w2 + 4, y + h2 + 4, -1, -1]]) {
    for (let i = 0; i < 10; i++) for (let k = 0; k < 3; k++) { px(c, cx2 + i * sx, cy2 + k * sy, k === 0 ? INK : i < 2 || k === 1 ? BRASS[4] : BRASS[2]); px(c, cx2 + k * sx, cy2 + i * sy, k === 0 ? INK : i < 2 || k === 1 ? BRASS[4] : BRASS[2]); }
    px(c, cx2 + 4 * sx, cy2 + 4 * sy, BRASS[5]); px(c, cx2 + 5 * sx, cy2 + 5 * sy, BRASS[3]);
  }
}
const CAB = {x: 6, y: 4, w: 200, h: 350}, WIN = {x: 22, y: 66, w: 168, h: 160}, TILE = 52, STEP = 54, COLW = 58;
const SPIN_BTN = {x: 22, y: 274, w: 130, h: 30}, STOP_BTN = {x: 156, y: 274, w: 34, h: 30}, PRICE_Y = 246, NUDGE_Y = 232, LEVER = {x: 207, y: 92};
const TRAY = {x: 220, y: 288, w: 410, h: 62}, BAND = {y: 8, h: 22}, FRAME = {y: 8, h: 342};
const SLOT_XY = [];
for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) SLOT_XY.push([320 + col * 52, 178 + r * 38]);
const CMD_XY = [276, 216];
function paintChrome() {
  slab(CAB.x, CAB.y, CAB.w, CAB.h);
  for (let x = CAB.x + 4; x < CAB.x + CAB.w - 4; x++) { px(c, x, CAB.y + 48, INK); px(c, x, CAB.y + 49, BRASS[x % 6 ? 2 : 4]); px(c, x, CAB.y + 50, BRASS[1]); }
  px(c, WIN.x - 5, WIN.y - 5, INK, WIN.w + 10, WIN.h + 10);
  for (let i = 0; i < WIN.w + 8; i++) { px(c, WIN.x - 4 + i, WIN.y - 4, BRASS[i % 7 ? 3 : 5]); px(c, WIN.x - 4 + i, WIN.y - 3, BRASS[2]); px(c, WIN.x - 4 + i, WIN.y + WIN.h + 3, BRASS[1]); px(c, WIN.x - 4 + i, WIN.y + WIN.h + 2, BRASS[2]); }
  for (let j = 0; j < WIN.h + 8; j++) { px(c, WIN.x - 4, WIN.y - 4 + j, BRASS[3]); px(c, WIN.x - 3, WIN.y - 4 + j, BRASS[2]); px(c, WIN.x + WIN.w + 3, WIN.y - 4 + j, BRASS[1]); px(c, WIN.x + WIN.w + 2, WIN.y - 4 + j, BRASS[2]); }
  px(c, CAB.x + CAB.w - 2, LEVER.y - 4, INK, 6, 92);
  plaque(CAB.x + 12, 308, 52, 13);
  for (let x = CAB.x + 6; x < CAB.x + CAB.w - 6; x++) { px(c, x, 325, INK); px(c, x, 326, STONE[1]); }
  c.fillStyle = '#1b1622'; c.fillRect(FX0, FRAME.y, FW, FY0 - FRAME.y); c.fillRect(FX0, FY0 + FH, FW, FRAME.y + FRAME.h - FY0 - FH);
  frame(FX0, FRAME.y, FW, FRAME.h);
  for (const yy of [FY0 - 2, FY0 + FH]) { c.fillStyle = INK; c.fillRect(FX0, yy, FW, 2); c.fillStyle = STONE[3]; c.fillRect(FX0, yy + (yy < FY0 ? 0 : 1), FW, 1); }
}

const walking = weapon => { const R0 = core.READY, wpn = weapon ? {weapon} : {}, P = (ffx, fbx, ffy, fby, crouch) => ({...R0, ...wpn, ffx, fbx, ffy, fby, crouch, lean: 3});
  return {meta: {duration: 520, loop: true, actor: 2}, act: {poses: [[0, P(9, -7, -4, -4, 3)], [130, P(2, 1, -4, -9, 2)], [260, P(-7, 9, -4, -4, 3)], [390, P(1, 2, -9, -4, 2)], [520, P(9, -7, -4, -4, 3)]]}, draw() {}}; };
function figure(h, {flip = false} = {}) {
  const weapon = WEAPON_OF[h.role], side = {hero: h.grade, role: h.role, look: h.look, weapon};
  const dress = kit.dress(side, LOOKS), FW2 = 260, FH2 = 110, AX = 70, AY = 96;
  const fr = core.createFrame(FW2, FH2), cnv = canvas(FW2, FH2), cx = cnv.getContext('2d'), img = cx.createImageData(FW2, FH2);
  const o = {h, weapon, dress, fr, cnv, cx, img, AX, AY, flip, s: {white: 0, red: 0, alpha: 1}, act: null, walking: false};
  o.stand = () => { o.walking = false; o.busy = false; o.act = core.createAct(kit.standing(kit.WEAPON[weapon] ?? null), {x: AX, y: AY, flip: o.flip}); o.act.at = AX; o.act.ground = AY; };
  o.walk = (face = o.flip) => { if (o.walking && face === o.flip) return; if (o.busy) return; o.flip = face; o.walking = true; o.act = core.createAct(walking(kit.WEAPON[weapon] ?? null), {x: AX, y: AY, flip: o.flip}); o.act.at = AX; o.act.ground = AY; };
  o.halt = () => { if (o.walking) o.stand(); };
  o.perform = (onHit) => {
    const m = FXM[MOVE_OF[weapon]];
    if (!m) return onHit?.();
    o.walking = false; o.busy = true; o.act = core.createAct(m, {x: AX, y: AY, flip: o.flip, seed: 3}); o.act.at = AX; o.act.ground = AY;
    let first = true; o.act.onHit = () => { if (first) { first = false; onHit?.(); } };
  };
  o.draw = (dt, t) => {
    if (!o.act) o.stand();
    o.act.update(dt);
    core.clearFrame(fr);
    if (o.act.pose) dress.gear(fr, o.act, o.flip, o.s, t * 1000, 'back');
    o.act.draw(fr, {body: true, target: false, skin: dress.skin(o.s)});
    if (o.act.pose) dress.gear(fr, o.act, o.flip, o.s, t * 1000, 'front');
    core.composite(fr, img.data, null); cx.putImageData(img, 0, 0);
    if (SMALL) { o.half ??= canvas(FW2 / 2, FH2 / 2); const hx = o.half.getContext('2d'); hx.imageSmoothingEnabled = false; hx.clearRect(0, 0, FW2 / 2, FH2 / 2); hx.drawImage(cnv, 0, 0, FW2, FH2, 0, 0, FW2 / 2, FH2 / 2); }
    if (o.act.done()) { o.busy = false; o.stand(); }
    if (o.s.white > 0) o.s.white -= dt * 4;
    if (o.s.red > 0) o.s.red -= dt * 3;
  };
  o.stand();
  return o;
}
const CHIBI = {W: 48, H: 44, AX: 24, AY: 41, ink: '#140a10', hit: {axe: 0.75, cleaver: 0.75, maul: 0.86, hammer: 0.86, spear: 0.65, bow: 1.2}, hold: 1.5};
const SKIN = ['#d39a72', '#f2c49b', '#ffe0c0'];
const ARROW = {speed: 420, min: 0.16, max: 0.7, arc: 22};
const BOLT_COL = ['#3a2260', '#7a4ac0', '#b48cff', '#efe6ff'];
function drawArrow(x, y, ang, k) {
  const c = Math.cos(ang), sn = Math.sin(ang), at = i => [Math.round(x - c * i), Math.round(y - sn * i)];
  for (let i = 10; i <= 16; i += 2) { const [sx, sy] = at(i); g.fillStyle = `rgba(255,246,220,${0.10 + 0.05 * (16 - i) / 2})`; g.fillRect(sx, sy, 1, 1); }
  for (let i = 0; i <= 8; i++) { const [sx, sy] = at(i); px(g, sx, sy + 1, 'rgba(20,10,16,.55)'); }
  for (let i = 0; i <= 8; i++) { const [sx, sy] = at(i); px(g, sx, sy, i < 2 ? '#e6edf5' : i < 7 ? '#a8784a' : '#f0e8ff'); }
  const [hx, hy] = at(1); px(g, Math.round(hx - sn), Math.round(hy + c), '#8d949c'); px(g, Math.round(hx + sn), Math.round(hy - c), '#8d949c');
  for (const d of [7, 8]) { const [fx, fy] = at(d); px(g, Math.round(fx - sn), Math.round(fy + c), '#c4463a'); px(g, Math.round(fx + sn), Math.round(fy - c), '#c4463a'); }
}
const SCARF = {iron: ['#5d636c', '#8d949c'], silver: ['#9aa6b4', '#dfe6ee'], gold: ['#b07a14', '#f0c040'], starlit: ['#7a5ac8', '#c9a8ff']};
const LOOK = {
  woodcutter: {cloth: ['#6e1c1a', '#9c2c26', '#c4463a'], plaid: '#5a1414', pants: ['#3a2a1c', '#5a4028'], tool: 'axe'},
  miner: {cloth: ['#34405a', '#4a5a78', '#6a7c9c'], pants: ['#2a2a32', '#44444e'], tool: 'maul'},
  hunter: {cloth: ['#3e4a1c', '#5a6a2a', '#7a8c3c'], pants: ['#3a2a1c', '#5a4028'], tool: 'bow'},
  builder: {cloth: ['#2a4478', '#3a5a9a', '#5a7cbc'], shirt: ['#c8c2b0', '#ece6d6'], pants: ['#2a4478', '#3a5a9a'], tool: 'hammer'},
  guard: {cloth: ['#4a3a2a', '#6a5238', '#8a6c4a'], tabard: ['#1e5a5a', '#2e8080'], pants: ['#2a2a32', '#44444e'], tool: 'cleaver', shield: true},
  farmer: {cloth: ['#b4ab92', '#e0d8c0', '#f6f0e0'], sash: ['#2e6e2e', '#4a9a4a'], pants: ['#5a4a30', '#7a6644'], tool: 'spear'},
  lord: {cloth: ['#2c2638', '#4a4060', '#6e6189'], trim: ['#a8781c', '#e0b040'], cape: ['#5a1020', '#8a1c2c', '#b42c3c'], pants: ['#1e1a28', '#2c2638'], tool: 'cleaver'},
  commander: {cloth: ['#2c2638', '#4a4060', '#6e6189'], trim: ['#a8781c', '#e0b040'], cape: ['#5a1020', '#8a1c2c', '#b42c3c'], pants: ['#1e1a28', '#2c2638'], tool: 'cleaver'}};
const chibiCache = new Map();
function chibiFrame(lookKey, grade, pose, walk, bob) {
  const key = `${lookKey}|${grade}|${pose}|${walk}|${bob}`;
  if (chibiCache.has(key)) return chibiCache.get(key);
  const L = LOOK[lookKey], cv = canvas(CHIBI.W, CHIBI.H), c = cv.getContext('2d'), P = (x, y, col, w2 = 1, h2 = 1) => px(c, x, y, col, w2, h2);
  const line = (x0, y0, x1, y1, col) => { const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { P(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  const b = bob, cmd = lookKey === 'commander';
  if (cmd) { for (let y = 29; y <= 39; y++) { const w2 = y < 33 ? 4 : 5 + ((y - 33) >> 1); P(19 - w2 + 1, y + b * (y < 36 ? 1 : 0), L.cape[1], w2, 1); P(19 - w2 + 1, y + b * (y < 36 ? 1 : 0), L.cape[0], 1, 1); } }
  const fl = walk < 0 ? 0 : [1, 0, -1, 0][walk], bl = -fl;
  P(21 + bl, 37, L.pants[0], 2, 3); P(21 + bl, 40, CHIBI.ink, 2, 1);
  P(25 + fl, 37, L.pants[1], 2, 3); P(25 + fl, 40, '#1e1418', 2, 1);
  for (let y = 30; y <= 36; y++) { const x0 = y === 30 || y === 36 ? 20 : 19, x1 = y === 30 || y === 36 ? 27 : 28;
    for (let x = x0; x <= x1; x++) P(x, y + b, x <= 20 ? L.cloth[0] : x >= 27 ? L.cloth[2] : L.cloth[1]); }
  if (L.plaid) { for (const x of [22, 25]) for (let y = 31; y <= 35; y++) P(x, y + b, L.plaid); P(19, 33 + b, L.plaid, 10, 1); }
  if (L.shirt) { P(20, 30 + b, L.shirt[1], 8, 2); P(20, 30 + b, L.shirt[0], 1, 2); P(21, 32 + b, L.shirt[1], 1, 3); P(26, 32 + b, L.shirt[1], 1, 3); }
  if (L.tabard) { P(22, 30 + b, L.tabard[1], 4, 6); P(22, 30 + b, L.tabard[0], 1, 6); P(23, 33 + b, '#c8b060', 2, 1); }
  if (L.sash) { for (let i = 0; i < 6; i++) P(20 + i, 31 + i + b, L.sash[1], 2, 1); P(20, 31 + b, L.sash[0]); }
  if (cmd) { P(19, 30 + b, L.trim[1], 10, 1); P(23, 31 + b, L.trim[0], 2, 5); P(19, 35 + b, L.trim[0], 10, 1); }
  else P(19, 35 + b, '#2a1c14', 10, 1);
  P(18, 31 + b, L.cloth[0], 2, 3); P(18, 34 + b, SKIN[0], 2, 1);
  if (L.shield) { for (let y = -5; y <= 5; y++) { const hw = Math.round(Math.sqrt(30 - y * y)); for (let x = -hw; x <= hw; x++) { const d = hyp(x, y); P(17 + x, 33 + y + b, d > 4.6 ? '#5d636c' : d < 1.5 ? '#c8ccd4' : x + y < 0 ? '#9c6e42' : '#7a5232'); } } P(16, 31 + b, '#a8b0ba'); }
  const sc = SCARF[grade] ?? SCARF.iron; P(20, 29 + b, sc[1], 8, 1); P(20, 30 + b, sc[0], 2, 1); P(26, 30 + b, sc[0], 2, 1);
  const HW = [4, 5, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4];
  HW.forEach((hw, i) => { const y = 16 + i + b; for (let x = 24 - hw; x <= 24 + hw; x++) P(x, y, x <= 24 - hw + 1 ? SKIN[0] : x >= 24 + hw - 1 && i > 2 ? SKIN[2] : SKIN[1]); });
  P(26, 23 + b, '#1a1018', 1, 2); P(29, 23 + b, '#1a1018', 1, 2); P(26, 22 + b, '#ffffff'); P(29, 22 + b, '#ffffff');
  P(25, 25 + b, '#ea8c8c'); P(30, 25 + b, '#ea8c8c'); P(28, 26 + b, SKIN[0], 1, 1);
  const H = (x, y, col, w2 = 1, h2 = 1) => P(x, y + b, col, w2, h2);
  if (lookKey === 'woodcutter') {
    for (let y = 15; y <= 19; y++) { const hw = y === 15 ? 4 : y === 16 ? 5 : 6; H(24 - hw, y, '#9c2c26', hw * 2 + 1, 1); H(24 + hw - 1, y, '#c4463a', 2, 1); } H(18, 19, '#6e1c1a', 13, 1);
    H(23, 13, '#f4efe0', 2, 2); H(18, 20, '#5a3420', 2, 3);
    H(21, 24, '#6a3e22', 2, 2); H(21, 26, '#6a3e22', 10, 1); H(22, 27, '#6a3e22', 8, 1); H(23, 28, '#5a3018', 6, 1); H(26, 26, '#8a5a34', 3, 1); H(27, 25, '#3a1e10', 2, 1);
  } else if (lookKey === 'miner') {
    for (let y = 14; y <= 19; y++) { const hw = y === 14 ? 4 : y === 15 ? 6 : 7; H(24 - hw, y, y === 19 ? '#c48412' : '#f0b424', hw * 2 + 1, 1); } H(27, 15, '#fff0a0', 3, 1);
    H(30, 16, '#fffbe0', 2, 2); H(32, 16, '#ffe066'); H(32, 17, '#ffe066'); H(18, 20, '#1e1a22', 2, 2);
  } else if (lookKey === 'hunter') {
    for (let y = 14; y <= 22; y++) { const hw = y === 14 ? 3 : y === 15 ? 5 : 6; H(24 - hw, y, y < 17 ? '#4a8a3e' : '#3e7a3a', hw * 2 + 1, 1); }
    for (let y = 20; y <= 28; y++) H(18, y, '#2a5228', 4 - (y > 25 ? 1 : 0), 1);
    H(16, 14, '#2a5228', 3, 2); H(29, 15, '#7ab05a', 2, 1);
    for (let y = 20; y <= 27; y++) for (let x = 22; x <= 30; x++) if (!(y === 27 && x > 28)) { const keep = (x === 26 || x === 29) && (y === 22 || y === 23 || y === 24) || (y === 25 && (x === 25 || x === 30)) || (y === 26 && x === 28);
      if (!keep) H(x, y, x >= 29 ? SKIN[2] : SKIN[1]); }
    P(26, 23 + b, '#1a1018', 1, 2); P(29, 23 + b, '#1a1018', 1, 2); P(26, 22 + b, '#ffffff'); P(29, 22 + b, '#ffffff'); P(25, 25 + b, '#ea8c8c'); P(30, 25 + b, '#ea8c8c');
  } else if (lookKey === 'builder') {
    for (let y = 15; y <= 18; y++) { const hw = y === 15 ? 4 : y === 16 ? 5 : 6; H(24 - hw, y, '#2e5ab0', hw * 2 + 1, 1); } H(26, 15, '#5a86d8', 3, 1);
    H(29, 19, '#1e3e80', 5, 1); H(18, 19, '#5a3a24', 2, 3); H(25, 25, '#5a3a24', 6, 1); H(26, 26, '#5a3a24', 1, 1); H(29, 26, '#5a3a24', 1, 1);
  } else if (lookKey === 'guard') {
    for (let y = 13; y <= 18; y++) { const hw = y === 13 ? 3 : y === 14 ? 5 : 6; H(24 - hw, y, y < 15 ? '#c8ccd4' : '#8d949c', hw * 2 + 1, 1); } H(25, 14, '#eef2f6', 3, 1);
    H(15, 19, '#5d636c', 19, 1); H(16, 18, '#a8b0ba', 17, 1); H(18, 20, '#3a2a1c', 2, 2);
  } else if (lookKey === 'farmer') {
    for (let y = 13; y <= 17; y++) { const hw = y === 13 ? 3 : 5; H(24 - hw, y, '#e8c060', hw * 2 + 1, 1); } H(26, 13, '#fff0a0', 3, 1); H(19, 16, '#4a9a4a', 11, 1);
    H(14, 18, '#d4a840', 21, 1); H(15, 19, '#b8902c', 19, 1); H(30, 18, '#f0d070', 4, 1); H(18, 20, '#6a4a2a', 2, 2);
  } else if (cmd) {
    for (let y = 14; y <= 20; y++) { const hw = y === 14 ? 4 : y === 15 ? 6 : 7; H(24 - hw, y, y > 18 ? '#2c2638' : '#4a4060', hw * 2 + 1, 1); } H(26, 15, '#6e6189', 4, 1); H(17, 19, L.trim[1], 15, 1);
    for (const [x, y] of [[17, 15], [16, 14], [16, 13], [17, 12]]) H(x, y, '#e8dcc0'); for (const [x, y] of [[31, 15], [32, 14], [32, 13], [31, 12]]) H(x, y, '#e8dcc0'); H(16, 15, '#b8a888'); H(32, 15, '#b8a888');
    P(26, 23 + b, '#ff6b3d', 1, 2); P(29, 23 + b, '#ff6b3d', 1, 2); P(26, 22 + b, '#ffe066'); P(29, 22 + b, '#ffe066');
  }
  const T = L.tool, wood = '#7a5232', woodL = '#9c6e42', metal = ['#5d636c', '#a8b0ba', '#e6eaf0'];
  let hx = 28, hy = 33;
  if (pose === 'wind') { hx = 32; hy = 19; } else if (pose === 'swing') { hx = 31; hy = 31; } else if (pose === 'draw') { hx = 27; hy = 30; } else if (pose === 'thrust') { hx = 31; hy = 32; } else { hx = 30; hy = 33; }
  if (T === 'bow') {
    const bx = pose === 'draw' ? 32 : 31;
    for (let y = 23; y <= 37; y++) { const off = y < 25 || y > 35 ? -1 : 0; P(bx + off + (y === 24 || y === 36 ? 0 : 1), y + b, y === 30 ? woodL : wood); }
    const sx = pose === 'draw' ? 27 : bx; line(bx, 24 + b, sx, 30 + b, '#e8e0c8'); line(sx, 30 + b, bx, 36 + b, '#e8e0c8');
    if (pose === 'draw') { line(27, 30 + b, 37, 30 + b, '#c8a070'); P(38, 30 + b, metal[2]); P(37, 29 + b, metal[1]); P(37, 31 + b, metal[1]); P(26, 29 + b, '#e8e0c8'); P(26, 31 + b, '#e8e0c8'); }
    hx = pose === 'draw' ? 27 : 31; hy = 30;
  } else if (T === 'spear') {
    const [x0, x1] = pose === 'wind' ? [16, 31] : pose === 'thrust' ? [22, 38] : [null, null];
    if (x0 != null) { line(x0, 32 + b, x1, 32 + b, wood); P(x1 + 1, 31 + b, metal[1], 2, 3); P(x1 + 3, 32 + b, metal[2]); P(x1 + 1, 31 + b, metal[2]); }
    else { line(29, 39, 29, 14 + b, wood); P(28, 11 + b, metal[1], 3, 3); P(29, 10 + b, metal[2]); P(28, 13 + b, metal[0], 3, 1); }
    hy = pose === 'rest' ? 32 : 32;
  } else {
    const big = T === 'cleaver', hammer = T === 'hammer' || T === 'maul', mw = T === 'maul' ? 5 : big ? 4 : 4;
    if (pose === 'wind') { line(hx, hy + 1 + b, hx - 5, hy - 8 + b, wood); const ex = hx - 5, ey = hy - 8 + b;
      if (hammer) { P(ex - 3, ey - 3, metal[1], mw, 4); P(ex - 3, ey - 3, metal[2], mw, 1); } else { P(ex - 4, ey - 2, metal[1], big ? 6 : 5, 3); P(ex - 4, ey - 2, metal[2], big ? 6 : 5, 1); P(ex, ey + 1, metal[0], 1, 1); } }
    else if (pose === 'swing') { line(hx, hy + b, hx + 7, hy - 1 + b, wood); const ex = hx + 7, ey = hy - 1 + b;
      if (hammer) { P(ex, ey - 1, metal[1], 4, mw); P(ex + 3, ey - 1, metal[2], 1, mw); } else { P(ex, ey, metal[1], 3, big ? 6 : 5); P(ex + 2, ey, metal[2], 1, big ? 6 : 5); } }
    else { line(hx + 1, hy + 1 + b, hx + 4, hy - 8 + b, wood); const ex = hx + 4, ey = hy - 8 + b;
      if (hammer) { P(ex - 2, ey - 3, metal[1], mw, 4); P(ex - 2, ey - 3, metal[2], mw, 1); P(ex + mw - 3, ey - 2, metal[2], 1, 3); }
      else { P(ex + 1, ey - 2, metal[1], big ? 4 : 3, big ? 7 : 5); P(ex + (big ? 4 : 3), ey - 2, metal[2], 1, big ? 7 : 5); P(ex - 1, ey - 1, metal[0], 1, 2); } }
  }
  P(hx, hy + b, SKIN[1], 2, 2); P(hx, hy + 1 + b, SKIN[0], 2, 1);
  const img = c.getImageData(0, 0, CHIBI.W, CHIBI.H), d = img.data, out = new Uint8ClampedArray(d), at = (x, y) => (x < 0 || y < 0 || x >= CHIBI.W || y >= CHIBI.H ? 0 : d[(y * CHIBI.W + x) * 4 + 3]);
  for (let y = 0; y < CHIBI.H; y++) for (let x = 0; x < CHIBI.W; x++) { if (at(x, y)) continue; if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { const i = (y * CHIBI.W + x) * 4; out[i] = 0x14; out[i + 1] = 0x0a; out[i + 2] = 0x10; out[i + 3] = 255; } }
  c.putImageData(new ImageData(out, CHIBI.W, CHIBI.H), 0, 0);
  chibiCache.set(key, cv);
  return cv;
}
function chibi(h) {
  const lookKey = h.commander || h.role === 'lord' ? 'commander' : LOOK[h.role] ? h.role : 'woodcutter', tool = LOOK[lookKey].tool;
  const cnv = canvas(CHIBI.W, CHIBI.H), cx = cnv.getContext('2d');
  const o = {h, cnv, AX: CHIBI.AX, AY: CHIBI.AY, flip: false, s: {white: 0, red: 0, alpha: 1}, act: null, walking: false, busy: false};
  const loop = kind => ({kind, t: 0, update(dt) { this.t += dt; }, done: () => false});
  o.stand = () => { o.walking = false; o.busy = false; o.act = loop('idle'); };
  o.walk = (face = o.flip) => { if (o.busy) return; if (o.walking && face === o.flip) return; o.flip = face; o.walking = true; o.act = loop('walk'); };
  o.halt = () => { if (o.walking) o.stand(); };
  o.perform = (onHit, rel = null) => {
    const kind = tool === 'bow' ? 'bow' : tool === 'spear' ? 'spear' : 'melee', hitAt = CHIBI.hit[tool] ?? 0.75;
    o.walking = false; o.busy = true;
    o.act = {kind, t: 0, hitAt, rel, hit: false, update(dt) { this.t += dt; if (!this.hit && this.t >= hitAt) { this.hit = true; onHit?.(); } }, done() { return this.t >= hitAt + CHIBI.hold; }};
  };
  const pick = () => {
    const A = o.act, t = A.t;
    if (A.kind === 'walk') { const f = Math.floor(t / 0.13) % 4; return ['rest', f, f % 2]; }
    const h0 = A.hitAt - 0.04;
    if (A.kind === 'melee') return [t < h0 ? 'wind' : t < A.hitAt + 0.3 ? 'swing' : 'rest', -1, 0];
    if (A.kind === 'spear') return [t < h0 ? 'wind' : t < A.hitAt + 0.3 ? 'thrust' : 'rest', -1, 0];
    if (A.kind === 'bow') return [t < (A.rel ?? A.hitAt) ? 'draw' : 'rest', -1, 0];
    return ['rest', -1, Math.floor(t * 1.6) % 2];
  };
  o.draw = (dt) => {
    if (!o.act) o.stand();
    if (!LOCK) { o.act.update(dt); if (o.act.done()) o.stand(); }
    const [pose, walk, bob] = pick(), fr = chibiFrame(lookKey, h.grade, pose, walk, bob);
    cx.clearRect(0, 0, CHIBI.W, CHIBI.H);
    cx.save(); if (o.flip) { cx.translate(CHIBI.W, 0); cx.scale(-1, 1); } cx.drawImage(fr, 0, 0); cx.restore();
    const tint = o.s.white > 0 ? ['255,255,255', Math.min(1, o.s.white) * 0.8] : o.s.red > 0 ? ['246,70,93', Math.min(1, o.s.red) * 0.6] : null;
    if (tint) { cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = `rgba(${tint[0]},${tint[1]})`; cx.fillRect(0, 0, CHIBI.W, CHIBI.H); cx.globalCompositeOperation = 'source-over'; }
    if (SMALL) o.half = cnv;
    if (o.s.white > 0) o.s.white -= dt * 4;
    if (o.s.red > 0) o.s.red -= dt * 3;
  };
  o.stand();
  return o;
}
const FIG = QS.get('figs') === 'full' ? figure : chibi;
const MON = {W: 56, H: 50, AX: 28, AY: 47};
const FALL = {flash: 0.12, knock: 0.16, slide: 5, fallFrom: 0.06, fallTo: 0.44, steps: 6, dust: 0.4, lieTo: 1.2, fade: 0.85};
const MON_PAL = {
  skeleton: {skin: ['#a89878', '#d8ccb0', '#f4ecd8'], body: ['#a89878', '#d8ccb0', '#f4ecd8'], eye: '#7ff0ff'},
  imp: {skin: ['#8a2418', '#c8402a', '#ec6a46'], body: ['#8a2418', '#b8382a', '#e05a3a'], eye: '#ffe066', wing: ['#4a1010', '#7a1c1c']},
  zombie: {skin: ['#5a7a4a', '#7e9c6a', '#a4c08a'], body: ['#2e3a5a', '#46587a', '#62769a'], eye: '#f4f4c0'},
  lich: {skin: ['#24142e', '#3a2448', '#3a2448'], body: ['#2e1a44', '#4a2a6a', '#6a3a9a'], eye: '#7aff9a', orb: ['#2aa85a', '#7aff9a', '#e0ffe8']},
  ghost: {skin: ['#a8c8d8', '#d8eef4', '#f6ffff'], body: ['#a8c8d8', '#d8eef4', '#f6ffff'], eye: '#141020'},
  gargoyle: {skin: ['#4a4a58', '#6e6e7e', '#9696a6'], body: ['#3e3e4c', '#5a5a6a', '#7e7e8e'], eye: '#ff6b3d', wing: ['#2e2e3a', '#4a4a58']},
  vampire: {skin: ['#b8b0c8', '#e0dae8', '#f6f2fa'], body: ['#14101c', '#241c30', '#3a3048'], eye: '#ff3b4d', cape: ['#5a1020', '#9a1c30']},
  golem: {skin: ['#5a4a3a', '#7e6c56', '#a08c72'], body: ['#4a3c2e', '#6e5c48', '#927e64'], eye: '#7fdcff'},
  hog: {skin: ['#5a3420', '#8a5a3a', '#b07a52'], body: ['#5a3420', '#8a5a3a', '#b07a52'], eye: '#1a1010'}};
const monCache = new Map();
function monFrame(kind, pose, boss) {
  const key = `${kind}|${pose}|${boss ?? ''}`; if (monCache.has(key)) return monCache.get(key);
  const cv = canvas(MON.W, MON.H), c = cv.getContext('2d'), P = (x, y, col, w2 = 1, h2 = 1) => px(c, x, y, col, w2, h2);
  const line = (x0, y0, x1, y1, col) => { const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { P(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  const L = boss === 'frost' ? {...MON_PAL.lich, body: ['#1e3a6a', '#3a6aa8', '#7aaee0'], skin: ['#0e1e3a', '#1e3a6a', '#1e3a6a'], eye: '#bff0ff', orb: ['#3a8ac8', '#bff0ff', '#ffffff']} : MON_PAL[kind];
  const walk = pose.startsWith('walk') ? Number(pose[4]) : -1, fl = walk < 0 ? 0 : [1, 0, -1, 0][walk], bob = walk === 1 || walk === 3 ? 1 : 0;
  const hurt = pose === 'hurt' ? -1 : 0, lean = pose === 'strike' ? 2 : pose === 'wind' ? -1 : hurt, cx = 26 + lean, fy = 45;
  const ghost = kind === 'ghost', float = ghost || kind === 'lich', big = kind === 'golem';
  const head = (hx, top, HW, pal, shadeCols = 2) => HW.forEach((hw, i) => { for (let x = hx - hw; x <= hx + hw; x++) P(x, top + i, x < hx - hw + shadeCols ? pal[0] : x >= hx + hw - 1 && i > 1 ? pal[2] : pal[1]); });
  const yb = bob + (float ? Math.round(Math.sin((walk < 0 ? 0 : walk) * 1.6)) : 0);
  if (kind === 'hog') {
    const by = 33 + yb;
    for (let y = 0; y < 10; y++) { const hw = [6, 8, 9, 10, 10, 10, 10, 9, 8, 6][y]; for (let x = 20 - hw; x <= 20 + hw; x++) P(x, by + y, y < 2 ? L.body[2] : y > 7 ? L.body[0] : L.body[1]); }
    for (let i = 0; i < 6; i++) P(14 + i * 2, by - 1 + (i % 2), '#3a2010', 1, 2);
    head(32, by - 1, [3, 4, 5, 5, 5, 5, 4, 3], L.skin, 1);
    P(37, by + 3, '#e8a8a0', 2, 3); P(38, by + 4, '#7a3a3a'); P(35, by + 1, L.eye, 1, 2); P(35, by, '#ffffff');
    P(35, by + 6, '#f4efe0', 1, 2); P(36, by + 5, '#f4efe0');
    for (const [lx, ph] of [[14, 1], [18, -1], [24, 1], [28, -1]]) P(lx + (walk < 0 ? 0 : fl * ph), by + 9, '#3a2010', 2, 3);
    P(9, by + 2, '#3a2010', 2, 1); P(8, by + 1, '#3a2010');
  } else {
    if (L.wing) { const wy = (kind === 'gargoyle' ? 26 : 30) + yb, span = kind === 'gargoyle' ? 9 : 6, flap = walk % 2 === 1 ? 2 : 0;
      for (let i = 0; i < span; i++) { line(cx - 4, wy + 4, cx - 5 - i, wy - 2 - flap + (i > span - 3 ? i - span + 3 : 0), i % 3 ? L.wing[1] : L.wing[0]); } }
    if (L.cape) for (let y = 31; y <= 43; y++) P(cx - 7 - ((y - 31) >> 2), y + yb * (y < 40 ? 1 : 0), y > 41 ? L.cape[0] : L.cape[1], 5 + ((y - 31) >> 2), 1);
    if (ghost) { for (let y = 34; y <= 42; y++) { const hw = 7 - Math.max(0, y - 39); for (let x = cx - hw; x <= cx + hw; x++) if (!(y >= 40 && (x + walk) % 3 === 0)) P(x, y + yb, x < cx - hw + 2 ? L.body[0] : L.body[1]); } }
    else if (kind === 'lich') { for (let y = 33; y <= 44; y++) { const hw = 4 + ((y - 33) >> 2); for (let x = cx - hw; x <= cx + hw; x++) if (!(y === 44 && x % 2)) P(x, y, x < cx - hw + 2 ? L.body[0] : x > cx + hw - 2 ? L.body[2] : L.body[1]); } }
    else { const lw = big ? 3 : 2, lx = big ? 5 : 3, lc = kind === 'skeleton' ? L.body[1] : L.body[0];
      P(cx - lx - (big ? 1 : 0) - fl, 40, lc, kind === 'skeleton' ? 1 : lw, 4); P(cx + lx - 2 + fl, 40, kind === 'skeleton' ? L.body[2] : L.body[1], kind === 'skeleton' ? 1 : lw, 4);
      P(cx - lx - 1 - fl, 44, '#1e1418', lw + 1, 1); P(cx + lx - 2 + fl, 44, '#1e1418', lw + 1, 1); }
    const bw = big ? 9 : kind === 'gargoyle' ? 6 : 4, btop = big ? 27 : 32, bbot = big ? 40 : 39;
    if (!ghost && kind !== 'lich') for (let y = btop; y <= bbot; y++) { const hw = bw - (y === btop || y === bbot ? 1 : 0); for (let x = cx - hw; x <= cx + hw; x++) P(x, y + yb, x < cx - hw + 2 ? L.body[0] : x > cx + hw - 2 ? L.body[2] : L.body[1]); }
    if (kind === 'skeleton') { for (const y of [33, 35, 37]) P(cx - 3, y + yb, '#1a1018', 7, 1); P(cx, 32 + yb, L.body[2], 1, 7); }
    if (kind === 'zombie') { P(cx - 4, 36 + yb, '#2a2a3a', 2, 2); P(cx + 2, 34 + yb, L.skin[1], 2, 2); P(cx - 1, 39 + yb, '#2e3a5a', 1, 2); }
    if (kind === 'vampire') { P(cx - 1, 32 + yb, '#e8e4f0', 3, 3); P(cx, 33 + yb, '#9a1c30'); }
    if (big) { P(cx - 2, 31 + yb, L.eye, 4, 4); P(cx - 1, 32 + yb, '#ffffff', 2, 2); P(cx - 3, 30 + yb, '#3a5a7a', 6, 1); P(cx - 3, 35 + yb, '#3a5a7a', 6, 1); }
    if (kind === 'imp') { line(cx - 4, 38 + yb, cx - 9, 35 + yb, L.body[0]); P(cx - 11, 33 + yb, L.body[0], 2, 2); P(cx - 12, 33 + yb, L.body[0]); }
    const top = (big ? 19 : 17) + yb + (pose === 'hurt' ? 1 : 0), hx = cx + (big ? 0 : 1);
    const HW = big ? [4, 5, 6, 6, 6, 6, 6, 5, 4] : ghost ? [4, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7] : [4, 5, 6, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4];
    if (kind === 'lich') { head(hx, top - 1, [3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4], L.body, 2); for (let i = 3; i < 12; i++) for (let x = hx - 4; x <= hx + 5; x++) if (!(i === 3 && (x === hx - 4 || x === hx + 5))) P(x, top + i, '#0e0814'); }
    else head(hx, top, HW, L.skin);
    const ey = top + (big ? 4 : ghost ? 5 : 6);
    if (kind === 'imp') { P(hx - 5, top - 2, '#3a1010', 2, 2); P(hx - 6, top - 3, '#3a1010'); P(hx + 4, top - 2, '#3a1010', 2, 2); P(hx + 5, top - 3, '#3a1010'); }
    if (kind === 'gargoyle') { line(hx - 4, top + 1, hx - 7, top - 3, '#2e2e3a'); line(hx + 4, top + 1, hx + 6, top - 3, '#2e2e3a'); P(hx - 7, top - 4, '#2e2e3a'); }
    if (kind === 'vampire') { for (let i = 0; i < 4; i++) P(hx - 7 + i, top + i, '#141018', 14 - i * 2 - (i > 1 ? 4 : 0), 1); P(hx - 7, top + 4, '#141018', 3, 6); P(hx, top + 3, '#141018', 2, 2); }
    if (kind === 'zombie') { P(hx - 6, top + 1, '#3a4a2a', 4, 1); P(hx + 1, top, '#3a4a2a', 3, 1); }
    if (boss === 'crown' || boss === 'bone') { const cc = boss === 'bone' ? ['#a89878', '#f4ecd8'] : ['#a8781c', '#f0c040'];
      P(hx - 5, top - 2, cc[1], 11, 2); for (const x of [hx - 5, hx - 1, hx + 3]) P(x, top - 5, cc[1], 2, 3); P(hx - 5, top - 1, cc[0], 11, 1); if (boss === 'crown') P(hx - 1, top - 2, '#ff3b4d', 2, 1); }
    if (boss === 'frost') { for (const [x, y] of [[hx - 6, top - 3], [hx - 2, top - 5], [hx + 2, top - 4], [hx + 5, top - 2]]) { P(x, y, '#bff0ff', 1, 3); P(x, y, '#ffffff'); } }
    const shut = pose === 'hurt' || pose === 'die', dizzy = pose === 'stun', roar = pose === 'roar' || pose === 'strike';
    const eyeAt = [hx + 1, hx + 4];
    for (const ex of eyeAt) {
      if (dizzy) { P(ex - 1, ey - 1, L.eye); P(ex + 1, ey - 1, L.eye); P(ex, ey, L.eye); P(ex - 1, ey + 1, L.eye); P(ex + 1, ey + 1, L.eye); continue; }
      if (shut) { P(ex - 1, ey + 1, ghost ? L.eye : '#1a1018', 3, 1); continue; }
      if (kind === 'skeleton') { P(ex - 1, ey - 1, '#1a1018', 2, 3); P(ex, ey, L.eye); continue; }
      if (kind === 'lich' || kind === 'golem') { P(ex - 1, ey, L.eye, 2, 2); P(ex - 1, ey, '#ffffff'); continue; }
      if (ghost) { P(ex - 1, ey, L.eye, 2, 3); P(ex - 1, ey, '#5a6a7a'); continue; }
      P(ex - 1, ey, '#1a1018', 2, 2); P(ex, ey, L.eye);
    }
    const my = ey + (big ? 3 : 4);
    if (kind === 'skeleton') { for (let x = hx - 1; x <= hx + 5; x++) P(x, my + (roar ? 1 : 0), x % 2 ? '#1a1018' : L.skin[2]); if (roar) P(hx - 1, my, '#1a1018', 7, 1); }
    else if (kind === 'imp') { P(hx, my, '#3a0a0a', 6, roar ? 3 : 2); P(hx + 1, my, '#f4efe0', 1, 1); P(hx + 4, my, '#f4efe0', 1, 1); }
    else if (kind === 'zombie') { P(hx, my, '#2a1a1a', 5, roar ? 2 : 1); for (let x = hx; x < hx + 5; x += 2) P(x, my - 1, '#2a1a1a'); }
    else if (ghost) { P(hx + 2, my, '#141020', 2, roar ? 3 : 2); }
    else if (kind === 'vampire') { P(hx + 1, my, '#5a1020', 4, roar ? 2 : 1); P(hx + 1, my + 1, '#ffffff'); P(hx + 4, my + 1, '#ffffff'); }
    else if (kind === 'gargoyle') { P(hx + 1, my, '#1a1018', 5, roar ? 2 : 1); P(hx + 2, my, '#d8d8e0'); P(hx + 5, my, '#d8d8e0'); }
    else if (big) { P(hx, my, '#2a2018', 4, 1); }
    const sx = cx + (big ? 6 : 3), sy = (big ? 30 : 34) + yb, armC = kind === 'skeleton' ? L.body[1] : kind === 'lich' ? L.body[1] : L.skin[1];
    const [hx2, hy2] = pose === 'wind' ? [sx + 1, sy - 6] : pose === 'strike' ? [sx + 6, sy + 1] : [sx + 3, sy + 2];
    if (!ghost) line(sx, sy, hx2, hy2, armC); else P(sx + 2, sy + 1, L.body[1], 2, 2);
    if (kind === 'skeleton') {
      const [tx, ty] = pose === 'wind' ? [hx2 - 4, hy2 - 7] : pose === 'strike' ? [hx2 + 7, hy2 + 2] : [hx2 + 2, hy2 - 7];
      line(hx2, hy2, tx, ty, '#c8ccd4'); P(hx2 - 1, hy2, '#8a5a2a', 3, 1);
      if (boss !== 'bone') { P(cx - 8, 33 + yb, '#5a3a1a', 4, 5); P(cx - 7, 34 + yb, '#8a5a2a', 2, 3); P(cx - 7, 35 + yb, '#c8ccd4'); }
    } else if (kind === 'lich') {
      line(hx2, 44, hx2, top - 2, '#5a3a24'); P(hx2 - 1, top - 5, L.orb[1], 3, 3); P(hx2 - 1, top - 5, L.orb[2]); P(hx2 + 1, top - 3, L.orb[0]);
    } else if (kind === 'vampire') { P(hx2, hy2, L.skin[1], 2, 2); P(hx2 + 2, hy2, '#d8d0e0', 2, 1); }
    else if (big) { P(hx2 - 1, hy2 - 1, L.skin[1], 5, 5); P(hx2 - 1, hy2 - 1, L.skin[2], 5, 1); P(cx - 10, sy + 2, L.skin[0], 5, 5); }
    else if (!ghost) { P(hx2, hy2, L.skin[2], 2, 2); P(hx2 + 2, hy2, '#f4efe0'); }
  }
  const img = c.getImageData(0, 0, MON.W, MON.H), d = img.data, out = new Uint8ClampedArray(d), at = (x, y) => (x < 0 || y < 0 || x >= MON.W || y >= MON.H ? 0 : d[(y * MON.W + x) * 4 + 3]);
  for (let y = 0; y < MON.H; y++) for (let x = 0; x < MON.W; x++) { if (at(x, y)) continue; if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { const i = (y * MON.W + x) * 4; out[i] = 0x14; out[i + 1] = 0x0a; out[i + 2] = 0x10; out[i + 3] = 255; } }
  c.putImageData(new ImageData(out, MON.W, MON.H), 0, 0);
  monCache.set(key, cv); return cv;
}
const MON_BOSS = {skeleton: 'bone', vampire: 'crown', lich: 'frost'};
class ChibiBeast {
  constructor(kind, boss = false) { this.kind = MON_PAL[kind] ? kind : 'skeleton'; this.boss = boss ? MON_BOSS[this.kind] ?? 'crown' : null; this.t = 0; this.move = null; this.height = kind === 'golem' ? 34 : 28; this.speed = 150; this.out = canvas(MON.W, MON.H); }
  play(name, reach = 0) {
    const T = {bite: [0.51, 1.17], heavy: [0.83, 1.49], recoil: [null, 0.4], roar: [null, 0.9], die: [null, 2.4]}[name] ?? [null, 0.1];
    this.move = {id: name, t: 0, end: T[1], hit: T[0], final: name === 'die', reach};
    return new Promise(go => { this.move.go = go; if (this.move.hit == null) setTimeout(go, 0); });
  }
  get dying() { return !!this.move?.final; }
  update(dt) { this.t += dt; const m = this.move; if (!m) return; const was = m.t; m.t += dt;
    if (m.id === 'die' && was < FALL.fallTo && m.t >= FALL.fallTo && this.kind !== 'ghost') SND.thud();
    if (m.hit != null && !m.landed && m.t >= m.hit) { m.landed = true; m.go?.({}); }
    if (m.t >= m.end && !m.final) { if (!m.landed) m.go?.({}); this.move = null; } }
  pose() { const m = this.move; if (!m) return ['rest', 0];
    if (m.id === 'walk') return [`walk${Math.floor(m.t / 0.13) % 4}`, 0];
    if (m.id === 'stun') return ['stun', 0];
    if (m.id === 'recoil') return ['hurt', 0];
    if (m.id === 'roar') return ['roar', 0];
    if (m.id === 'die') return ['die', Math.min(1, m.t / 0.8)];
    if (m.id === 'bite' || m.id === 'heavy') return m.t < m.hit - 0.05 ? ['wind', 0] : m.t < m.hit + 0.25 ? ['strike', 4] : ['rest', 0];
    return ['rest', 0]; }
  get dx() { const [, k] = this.pose(); return this.move?.id === 'die' ? 0 : k; }
  draw(ctx, x, ground, {flip = true, white = 0, red = 0, alpha = 1} = {}) {
    const [pose, k] = this.pose(), fr = monFrame(this.kind, pose === 'die' ? 'hurt' : pose, this.boss), o = this.out.getContext('2d');
    const dt2 = pose === 'die' ? this.move.t : 0;
    if (pose === 'die' && dt2 < FALL.flash) white = Math.max(white, 1 - dt2 / FALL.flash);
    o.clearRect(0, 0, MON.W, MON.H); o.drawImage(fr, 0, 0);
    const tint = white > 0 ? ['255,255,255', Math.min(1, white)] : red > 0 ? ['246,70,93', Math.min(0.6, red)] : null;
    if (tint) { o.globalCompositeOperation = 'source-atop'; o.fillStyle = `rgba(${tint[0]},${tint[1]})`; o.fillRect(0, 0, MON.W, MON.H); o.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (pose !== 'die') {
      ctx.globalAlpha = alpha * (this.kind === 'ghost' ? 0.85 : 1);
      const px2 = Math.round(x + (flip ? -this.dx : this.dx));
      if (flip) { ctx.translate(px2 + MON.AX, 0); ctx.scale(-1, 1); ctx.drawImage(this.out, 0, Math.round(ground - MON.AY)); }
      else ctx.drawImage(this.out, px2 - MON.AX, Math.round(ground - MON.AY));
      ctx.restore(); return;
    }
    const F = FALL, t = dt2, back = flip ? 1 : -1;
    const kb = Math.min(1, t / F.knock), slide = Math.round((1 - (1 - kb) ** 2) * F.slide) * back;
    const ft = Math.max(0, Math.min(1, (t - F.fallFrom) / (F.fallTo - F.fallFrom))), bounce = t > F.fallTo && t < F.fallTo + 0.14 ? Math.sin((t - F.fallTo) / 0.14 * Math.PI) : 0;
    const ang = Math.round(ft * ft * F.steps) / F.steps * (Math.PI / 2) - bounce * 0.18;
    const fade = this.kind === 'ghost' ? Math.max(0, 1 - t / 1.2) : Math.max(0, 1 - Math.max(0, t - F.lieTo) / F.fade), sink = Math.round(Math.max(0, t - F.lieTo) / F.fade * 4);
    ctx.globalAlpha = alpha * fade * (this.kind === 'ghost' ? 0.85 : 1);
    const fx0 = Math.round(x + slide), fy0 = Math.round(ground + sink - Math.sin(ang) * 4 - bounce * 2);
    ctx.translate(fx0, fy0); if (flip) ctx.scale(-1, 1); ctx.rotate(-ang);
    ctx.drawImage(this.out, -MON.AX, -MON.AY);
    ctx.restore();
    if (this.kind === 'ghost') return;
    const head = fx0 + back * Math.round(Math.sin(ang) * 22);
    if (t > F.fallTo - 0.04 && t < F.fallTo + F.dust) { const e = (t - F.fallTo + 0.04) / (F.dust + 0.04);
      for (let i = 0; i < 6; i++) { const dx = (i - 2.5) * (6 + e * 10), dy = -e * (3 + (i % 3) * 3); ctx.fillStyle = `rgba(150,140,170,${0.55 * (1 - e)})`; ctx.fillRect(Math.round(head - back * 8 + dx), Math.round(ground - 2 + dy), i % 2 ? 2 : 3, 2); } }
    if (t > F.lieTo) { const e = (t - F.lieTo) / F.fade;
      for (let i = 0; i < 3; i++) { const mx = Math.round(fx0 + back * (8 + i * 9) + Math.sin(t * 3 + i) * 2), my = Math.round(ground - 6 - e * (14 + i * 5)); ctx.fillStyle = `rgba(232,224,255,${0.6 * (1 - e)})`; ctx.fillRect(mx, my, 1, 1); } }
  }
}
const Beast = QS.get('mobs') === 'kit' ? KitBeast : ChibiBeast;
const tiles = {}, emblems = {};
const METAL_RAMP = {iron: ['#4a5058', '#8d949c', '#c8ccd4'], silver: ['#7a8696', '#cdd6e0', '#ffffff'], gold: ['#8a5a10', '#e0a82a', '#fff2b0'], starlit: ['#5a3c9a', '#b48cff', '#efe6ff']};
const WOODR = ['#5a3a24', '#7a5232', '#9c6e42'];
const ICON16 = {
  barricade: ['................', '..b..........b..', '..lb........bl..', '...lb......bl...', '....lb....bl....', '.....lb..bl.....', 'bbbbbbbbbbbbbbbb', 'llllllllllllllll', 'BBBBBBBBBBBBBBBB', '.....bl..lb.....', '....bl....lb....', '...bl......lb...', '..bl........lb..', '..b..........b..'],
  caltrops: ['................', '...m............', '..mMm......m....', '...m......mMm...', '...d.......m....', '...........d....', '.......m........', '......mMm.......', '.......m........', '.......d........', '..m.........m...', '.mMm.......mMm..', '..m.........m...', '..d.........d...'],
  wake: ['................', '.........gg.....', '........gGg.....', '.......gGg......', '...gg..gG.......', '..gGGg.G........', '...gGGgG...gg...', '.....GG...gGGg..', '.....G...gGGg...', '.....G..GGg.....', '.....G.G........', '.....GG.........', '.....G..........', '.....G..........', '....GG..........'],
  oath: ['................', '................', '................', '..y....y....y...', '..yy..yyy..yy...', '..yyy.yyy.yyy...', '..yyyyyyyyyyy...', '..yYyYyryYyYy...', '..yyyyyyyyyyy...', '..YYYYYYYYYYY...'],
  dagger: ['................', '.............MM.', '............MMm.', '...........MMm..', '..........MMm...', '.........MMm....', '........MMm.....', '...y...MMm......', '....y.MMm.......', '.....YMm........', '.....bY.........', '....bb.y........', '...bb...........', '..Bb.....r......', '.........rr.....', '.........rr.....'],
  whistle: ['................', '................', '..ww............', '.wWww...........', '..wWWww.........', '...wwWWww.......', '.....wwWWww.....', '.......wwWWw....', '.........wwWw...', '..........wPWw..', '...........wwww.', '............ww..'],
  tower: ['................', '....rrrrrrr.....', '...BbbbbbbbbB...', '...bllllllllb...', '...b.b....b.b...', '...b..b..b..b...', '...b...bb...b...', '...b..b..b..b...', '...b.b....b.b...', '...bb......bb...', '...b.b....b.b...', '...b..b..b..b...', '...b...bb...b...', '..BBB......BBB..'],
  forge: ['.......o........', '......oyo.......', '.....oyWyo......', '.....oyyyo......', '......ooo.......', '................', '..dddddddddd....', '.dMMMMMMMMMMdd..', '..ddmmmmmmdd....', '.....dmmd.......', '.....dmmd.......', '....dmmmmd......', '...dddddddd.....'],
  totem: ['.....yyyyy......', '....bbbbbbb.....', '....bWbbbWb.....', '....bbbrbbb.....', '....bbrrrbb.....', '....BBBBBBB.....', '..ll.lllll.ll...', '....lWlllWl.....', '....lllllll.....', '....lBBBBBl.....', '....BBBBBBB.....', '.....bbbbb......', '.....bbbbb......', '.....bbbbb......', '....BBBBBBB.....'],
  boar: ['................', '...B........B...', '..BbB......BbB..', '..BbbBBBBBBbbB..', '...BbbbbbbbbB...', '...bbWbbbbWbb...', '...bbbbbbbbbb...', '..bbbbllllbbbb..', '..wbbllBBllbbw..', '..wwblBllBlbww..', '...w.llllll.w...', '......bbbb......'],
  unity: ['................', '.......y........', '......yyy.......', '..g...yyy...o...', '..gg..yYy..oo...', '...gg.yYy.oo....', '....gyyYyyo.....', '....yyYYYyy.....', '....pyyYyyc.....', '...pp.yYy.cc....', '..pp..yyy..cc...', '..p...yyy...c...', '.......y........'],
  crate: ['................', '..BBBBBBBBBBBB..', '..BllllllllllB..', '..BlBbbbbbbBlB..', '..BlbBbbbbBblB..', '..BlbbBbbBbblB..', '..BlbbbBBbbblB..', '..BlbbbBBbbblB..', '..BlbbBbbBbblB..', '..BlbBbbbbBblB..', '..BlBbbbbbbBlB..', '..BllllllllllB..', '..BBBBBBBBBBBB..'],
  anvil: ['................', '................', '................', '..dddddddddd....', '.dMMMMMMMMMMdd..', 'dMmmmmmmmmmmMd..', '..ddmmmmmmdd....', '.....dmmd.......', '.....dmmd.......', '....dmmmmd......', '...dmmmmmmd.....', '..dddddddddd....'],
  book: ['................', '..RRRRRRRRRR....', '..RxxxxxxxxRw...', '..RxxxxxxxxRw...', '..RxxyyyyxxRw...', '..RxxyxxyxxRw...', '..RxxyyyyxxRw...', '..RxxxxxxxxRw...', '..RxxxxxxxxRw...', '..RxxxxxxxxRw...', '..RRRRRRRRRRw...', '...wwwwwwwwww...']};
const CORE_ICON = new Set(['bell', 'shield', 'mirror', 'eclipse', 'scroll', 'hourglass', 'ban', 'crown', 'cascade', 'swap', 'hammer', 'stack', 'chevron', 'crowd', 'star', 'jar', 'shell', 'eye', 'flower', 'fang']);
const PAL16 = {w: '#e8dcc0', W: '#fff2b0', b: '#8a5a2a', B: '#5a3a1a', l: '#b07a3a', m: '#8d949c', M: '#c8ccd4', d: '#5c5c6c', r: '#c8203a', R: '#6a1a20', g: '#7fd04a', G: '#3a8a2a', y: '#ffd65a', Y: '#c98a12', o: '#ff6b3d', p: '#b48cff', P: '#6a4ca0', c: '#8fd8ff'};
const BOOK_COL = {axe: '#a8741a', chisel: '#7a7a8c', arrow: '#3a7a2a', herb: '#4aa83a', plan: '#a8463a'};
function emblemArt(role, grade) {
  const A = Array.from({length: 16}, () => Array(16).fill(null)), M = METAL_RAMP[grade] ?? METAL_RAMP.iron;
  const set = (x, y, col) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) A[y][x] = col; };
  const handle = (x, y0, y1) => { for (let y = y0; y <= y1; y++) { set(x, y, WOODR[2]); set(x + 1, y, WOODR[0]); } };
  if (role === 'lord') {
    for (let x = 3; x <= 12; x++) { set(x, 10, M[1]); set(x, 11, M[1]); set(x, 12, M[0]); }
    for (const px0 of [3, 7, 11]) { set(px0, 9, M[2]); set(px0 + 1, 9, M[1]); set(px0, 8, M[2]); set(px0 + 1, 8, M[2]); if (px0 === 7) { set(7, 7, M[2]); set(8, 7, M[2]); set(7, 6, M[2]); } }
    set(5, 11, '#ff6b3d'); set(10, 11, '#ff6b3d'); set(7, 11, '#c9a8ff'); set(8, 11, '#c9a8ff');
    for (const [x, y] of [[2, 9], [1, 8], [1, 7], [1, 6], [2, 5], [3, 4]]) set(x, y, '#e8dcc0'); for (const [x, y] of [[13, 9], [14, 8], [14, 7], [14, 6], [13, 5], [12, 4]]) set(x, y, '#e8dcc0');
  } else if (role === 'woodcutter') {
    handle(5, 2, 15);
    const wid = [0, 3, 5, 6, 7, 7, 7, 6, 4, 2];
    for (let y = 1; y < 10; y++) for (let i = 0; i < wid[y]; i++) set(7 + i, y, i === wid[y] - 1 ? M[2] : y < 3 ? M[2] : y > 7 ? M[0] : M[1]);
    for (let y = 2; y < 8; y++) set(7, y, M[0]);
  } else if (role === 'miner') {
    handle(7, 4, 15);
    for (let x = 0; x < 16; x++) { const yc = 1 + Math.round(((x - 7.5) / 7.5) ** 2 * 3); set(x, yc, x < 8 ? M[2] : M[1]); set(x, yc + 1, M[1]); if (x > 2 && x < 13) set(x, yc + 2, M[0]); }
    set(6, 3, M[0]); set(9, 3, M[0]);
  } else if (role === 'hunter') {
    for (let y = 0; y < 16; y++) { const x = 3 + Math.round(5 * Math.sin(Math.PI * y / 15)); set(x, y, WOODR[2]); set(x + 1, y, WOODR[0]); }
    for (let y = 1; y < 15; y++) set(3, y, '#e8dcc0');
    for (let x = 1; x < 14; x++) set(x, 8, WOODR[1]);
    set(13, 7, M[2]); set(14, 8, M[2]); set(13, 9, M[1]); set(12, 8, M[1]); set(13, 8, M[1]);
    set(1, 7, '#c8203a'); set(2, 7, '#c8203a'); set(1, 9, '#c8203a'); set(2, 9, '#c8203a');
  } else if (role === 'builder') {
    handle(7, 6, 15);
    for (let y = 1; y < 6; y++) for (let x = 2; x < 14; x++) set(x, y, y === 1 ? M[2] : y === 5 ? M[0] : x === 2 || x === 13 ? M[0] : M[1]);
    for (let x = 3; x < 13; x++) set(x, 2, x < 7 ? M[2] : M[1]);
  } else if (role === 'guard') {
    for (let y = 1; y < 15; y++) { const hw = y < 9 ? 6 : Math.max(0, 6 - Math.round((y - 8) * 0.95)); for (let x = 8 - hw; x < 8 + hw; x++) { const rim = x === 8 - hw || x === 8 + hw - 1 || y === 1;
      set(x, y, rim ? (x < 8 ? M[2] : M[1]) : x >= 7 && x <= 8 ? '#2e8080' : x < 7 ? WOODR[2] : WOODR[1]); } }
    for (let x = 3; x < 13; x++) set(x, 5, '#1e5a5a'); set(7, 6, M[2]); set(8, 6, M[1]); set(7, 7, M[1]); set(8, 7, M[0]);
  } else if (role === 'farmer') {
    handle(7, 6, 15);
    for (let x = 3; x < 13; x++) set(x, 6, M[1]);
    for (const tx of [3, 7, 12]) for (let y = 1; y < 6; y++) set(tx + (tx === 7 ? 0 : 0), y, y === 1 ? M[2] : M[1]);
    set(8, 1, M[2]); for (let y = 2; y < 6; y++) set(8, y, M[0]);
  } else if (RUNES.includes(role)) {
    const col = EL_COL[role];
    for (let y = 1; y < 15; y++) for (let x = 2; x < 14; x++) { const e = ((x - 7.5) / 6) ** 2 + ((y - 8) / 7) ** 2; if (e < 1) set(x, y, e > 0.7 ? '#6a5c80' : y < 6 ? '#a89cc0' : '#8a7ca0'); }
    const SIGN = {venom: ['..x..', '.xxx.', 'xxxxx', 'xxxxx', '.xxx.'], fire: ['..x..', '.xx..', '.xxx.', 'xxxxx', '.xxx.'], shadow: ['.xxx.', 'xx...', 'x....', 'xx...', '.xxx.']}[role];
    SIGN.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') set(5 + i, 5 + j, col); }));
  } else if (role === 'nudge') {
    [[7, 1], [6, 2], [7, 2], [8, 2], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3]].forEach(([x, y]) => { set(x, y, '#ffd65a'); set(x, 15 - y, '#ffd65a'); });
    for (let y = 4; y < 12; y++) { set(7, y, '#c8ccd4'); set(8, y, '#8d949c'); }
  } else if (role === 'hold') {
    for (let y = 2; y < 8; y++) { set(4, y, '#8d949c'); set(11, y, '#8d949c'); } for (let x = 5; x < 11; x++) set(x, 2, '#c8ccd4');
    for (let y = 7; y < 15; y++) for (let x = 2; x < 14; x++) set(x, y, y === 7 ? '#ffd65a' : '#e0a82a');
    set(7, 10, '#3a2410'); set(8, 10, '#3a2410'); set(7, 11, '#3a2410'); set(8, 12, '#3a2410');
  } else if (role === 'coin') {
    for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const e = ((x - 7.5) / 6) ** 2 + ((y - 7.5) / 6) ** 2; if (e < 1) set(x, y, e > 0.7 ? '#a8741a' : x + y < 13 ? '#fff2b0' : '#e0a82a'); }
    for (let y = 5; y < 11; y++) set(8, y, '#a8741a');
  } else if (role === 'gate') {
    for (let i = 0; i < 4; i++) for (let y = 3 + (i % 2); y < 15; y++) { set(2 + i * 3, y, '#9c6e42'); set(3 + i * 3, y, '#7a5232'); }
    for (let x = 1; x < 15; x++) { set(x, 7, '#c8ccd4'); set(x, 11, '#c8ccd4'); }
  } else if (role === 'horn') {
    for (let x = 2; x < 14; x++) { const t2 = (x - 2) / 11, hh = Math.round(1 + t2 * 3); for (let y = 8 - hh; y <= 8 + hh; y++) set(x, y + Math.round(Math.sin(t2 * 2) * -2), x > 11 ? '#fff2b0' : '#e8dcc0'); }
    set(2, 7, '#a8741a'); set(2, 8, '#a8741a'); for (let x = 4; x < 12; x += 3) set(x, 10, '#a8741a');
  } else if (role === 'ember') {
    [[7, 2], [6, 4], [7, 4], [8, 4], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [6, 10], [7, 10], [8, 10]].forEach(([x, y]) => { set(x, y, '#ff6b3d'); set(x, y + 1, '#ff6b3d'); });
    [[7, 6], [7, 7], [7, 8], [6, 8], [8, 8], [7, 9], [7, 10]].forEach(([x, y]) => set(x, y, '#ffd65a'));
  } else if (CORE_ICON.has(role)) {
    const disc = (cx, cy, r, f) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = hyp(x - cx, y - cy), v = d <= r ? f(x, y, d) : null; if (v) set(x, y, v); } };
    const rect = (x0, y0, w, h, col) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, col); };
    const G0 = '#8a5a10', G1 = '#e0a82a', G2 = '#fff2b0', S0 = '#5c5c6c', S1 = '#8d949c', S2 = '#c8ccd4';
    if (role === 'bell') { for (let y = 2; y < 12; y++) { const hw = Math.round(2 + (y - 2) * 0.55); for (let x = 8 - hw; x < 8 + hw; x++) set(x, y, x < 7 ? G2 : x < 10 ? G1 : G0); }
      rect(2, 12, 12, 1, G0); rect(7, 1, 2, 1, G1); disc(8, 14, 1.2, () => G1); }
    else if (role === 'shield') { for (let y = 1; y < 15; y++) { const hw = y < 9 ? 6 : Math.max(0, 6 - (y - 8)); for (let x = 8 - hw; x < 8 + hw; x++) set(x, y, x === 8 - hw || x === 7 + hw || y === 1 ? S2 : '#e8dcc0'); }
      for (let y = 2; y < 13; y++) set(7, y, '#c8203a'), set(8, y, '#c8203a'); for (let x = 3; x < 13; x++) set(x, 5, '#c8203a'), set(x, 6, '#c8203a'); }
    else if (role === 'mirror') { disc(7.5, 6.5, 5.6, (x, y, d) => d > 4.6 ? G1 : x + y < 10 ? '#e6f6ff' : '#8fd8ff'); rect(7, 12, 2, 3, G0); rect(5, 14, 6, 1, G1); }
    else if (role === 'eclipse') { disc(7.5, 7.5, 7, (x, y, d) => d > 5.6 ? (x + y < 14 ? G2 : G1) : '#2a2436'); disc(9.5, 6, 1.2, () => '#4a3f55'); }
    else if (role === 'scroll') { rect(3, 3, 10, 10, '#e8dcc0'); rect(2, 2, 12, 2, '#b07a3a'); rect(2, 12, 12, 2, '#b07a3a'); for (const y of [6, 8, 10]) rect(5, y, 6, 1, '#8a5a2a'); set(10, 10, '#c8203a'); set(11, 10, '#c8203a'); }
    else if (role === 'hourglass') { rect(3, 1, 10, 1, '#8a5a2a'); rect(3, 14, 10, 1, '#8a5a2a'); for (let y = 2; y < 14; y++) { const hw = Math.abs(y - 7.5) < 1 ? 1 : Math.round(Math.abs(y - 7.5) * 0.8) + 1;
        for (let x = 8 - hw; x < 8 + hw; x++) set(x, y, (y < 7 && y > 4) || y > 10 ? G1 : '#c8e6ff'); } }
    else if (role === 'ban') { rect(3, 2, 10, 12, '#e8dcc0'); for (const y of [5, 7, 9]) rect(5, y, 6, 1, '#b07a3a'); disc(8, 8, 6.5, (x, y, d) => d > 5.2 ? '#c8203a' : null); for (let i = 0; i < 10; i++) set(3 + i, 3 + i, '#c8203a'), set(4 + i, 3 + i, '#c8203a'); }
    else if (role === 'crown') { rect(2, 9, 12, 4, G1); rect(2, 12, 12, 1, G0); for (const [x0, h] of [[2, 4], [7, 6], [12, 4]]) for (let y = 9 - h; y < 9; y++) for (let x = x0; x < x0 + 2; x++) set(x, y, y === 9 - h ? G2 : G1);
      set(5, 10, '#c8203a'); set(10, 10, '#c8203a'); set(7, 10, '#8fd8ff'); set(8, 10, '#8fd8ff'); }
    else if (role === 'cascade') { for (const [x0, y0, col] of [[2, 1, '#7fd04a'], [6, 4, '#8fd8ff'], [10, 7, '#ffd65a'], [6, 10, '#b48cff'], [2, 10, '#ff6b3d']]) { rect(x0, y0, 4, 4, col); set(x0, y0, '#ffffff'); }
      for (const [x, y] of [[3, 6], [3, 8], [11, 3], [11, 5], [7, 1], [7, 2]]) set(x, y, S1); }
    else if (role === 'swap') { for (let x = 2; x < 13; x++) set(x, 5, G1); for (const [x, y] of [[12, 3], [13, 4], [13, 5], [13, 6], [12, 7], [11, 3], [11, 7]]) set(x, y, G1);
      for (let x = 3; x < 14; x++) set(x, 10, '#8fd8ff'); for (const [x, y] of [[3, 8], [2, 9], [2, 10], [2, 11], [3, 12], [4, 8], [4, 12]]) set(x, y, '#8fd8ff'); }
    else if (role === 'hammer') { rect(2, 2, 9, 5, S1); rect(2, 2, 9, 1, S2); rect(2, 6, 9, 1, S0); for (let i = 0; i < 9; i++) { set(7 + Math.round(i * 0.6), 7 + i, '#9c6e42'); set(8 + Math.round(i * 0.6), 7 + i, '#5a3a24'); } }
    else if (role === 'stack') { for (const y0 of [11, 8, 5, 2]) { rect(3, y0, 10, 3, G1); rect(3, y0, 10, 1, G2); rect(3, y0 + 2, 10, 1, G0); } rect(12, 1, 3, 1, '#7fd04a'); rect(13, 0, 1, 3, '#7fd04a'); }
    else if (role === 'chevron') { for (const y0 of [2, 7]) for (let i = 0; i < 6; i++) { set(7 - i, y0 + i, '#7fd04a'); set(8 + i, y0 + i, '#7fd04a'); set(7 - i, y0 + i + 1, '#3a8a2a'); set(8 + i, y0 + i + 1, '#3a8a2a'); } }
    else if (role === 'crowd') { for (const [cx, cy, col] of [[4, 5, '#c8ccd4'], [12, 5, '#c8ccd4'], [8, 4, '#ffd65a']]) { disc(cx, cy, 2, () => col); for (let y = cy + 3; y < 15; y++) for (let x = cx - 2; x <= cx + 2; x++) set(x, y, col === '#ffd65a' ? G1 : S1); } }
    else if (role === 'star') { const P = [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7.2; return [7.5 + Math.cos(a) * r, 8 + Math.sin(a) * r]; });
      const inside = (x, y) => { let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (inside(x + 0.5, y + 0.5)) set(x, y, x + y < 14 ? '#efe6ff' : '#b48cff'); }
    else if (role === 'jar') { disc(8, 9.5, 5.5, (x, y, d) => d > 4.6 ? '#5a3a24' : x < 7 ? '#c8945a' : '#9c6e42'); rect(5, 2, 6, 3, '#9c6e42'); rect(5, 2, 6, 1, '#c8945a'); disc(8, 2, 1.5, () => G1); }
    else if (role === 'shell') { for (let t = 0; t < 14; t += 0.08) { const r = 0.5 + t * 0.48, x = 8 + Math.cos(t * 1.4) * r, y = 8 + Math.sin(t * 1.4) * r; set(Math.round(x), Math.round(y), t > 9 ? '#efe6ff' : '#b48cff'); } }
    else if (role === 'eye') { for (let y = 3; y < 13; y++) { const hw = Math.round(7 * Math.sqrt(Math.max(0, 1 - ((y - 8) / 5) ** 2))); for (let x = 8 - hw; x < 8 + hw; x++) set(x, y, '#e8dcc0'); }
      disc(7.5, 8, 2.6, () => '#3a8a2a'); disc(7.5, 8, 1.2, () => '#1a1424'); set(6, 7, '#ffffff'); }
    else if (role === 'flower') { for (const [cx, cy] of [[8, 3.5], [12, 7], [10.5, 12], [5.5, 12], [4, 7]]) disc(cx, cy, 2.4, () => '#c9a8ff'); disc(8, 8.5, 2.2, () => G1); }
    else if (role === 'fang') { for (let y = 2; y < 15; y++) { const hw = Math.max(0, Math.round((15 - y) * 0.35)); for (let x = 8 - hw; x <= 8 + hw; x++) set(x, y, x < 8 ? '#fff6e8' : '#d8c8a8'); } rect(4, 1, 9, 2, '#c8203a'); }
  } else if (ICON16[role] || role.startsWith('book_')) {
    const map = ICON16[role] ?? ICON16.book, tint = BOOK_COL[role.slice(5)];
    map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; set(x, y, ch === 'x' ? tint : ch === 'R' && tint ? '#3a2418' : PAL16[ch]); }));
  } else {
    for (let y = 0; y < 16; y++) set(3, y, y < 15 ? '#c8ccd4' : '#8d949c');
    for (let y = 1; y < 11; y++) for (let x = 4; x < 14; x++) { if (y > 7 && x > 10 - (y - 8)) continue; set(x, y, x === 4 ? '#8a1a26' : '#c8203a'); }
    [[8, 3], [8, 4], [8, 5], [8, 6], [7, 4], [9, 4], [7, 6], [9, 6]].forEach(([x, y]) => set(x, y, '#ffd65a'));
  }
  return A;
}
function drawArt(x2, A, ox, oy, s, ink = INK) {
  const on = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && A[y][x];
  for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) { x2.fillStyle = ink; x2.fillRect(ox + x * s, oy + y * s, s, s); }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (A[y][x]) { x2.fillStyle = A[y][x]; x2.fillRect(ox + x * s, oy + y * s, s, s); }
}
function paintTiles() {
  for (const k of ['nudge', 'hold', 'coin', 'gate', 'horn', 'fire', 'ember', 'banner', ...CORE_ICON, ...Object.keys(ICON16), ...Object.keys(BOOK_COL).map(b => `book_${b}`)]) emblems[`i_${k}`] = emblemArt(k, 'gold');
  for (const r of ['woodcutter', 'miner', 'hunter', 'farmer', 'builder']) emblems[`role_${r}`] = emblemArt(r, 'silver');
  for (const k of [...new Set([...KEYS, ...Object.keys(ROSTER)]), WILD, ...RUNES]) {
    const t2 = canvas(TILE, TILE), x = t2.getContext('2d'), H = SQUAD[k] ?? ROSTER[k];
    const grade = WILDS.has(k) ? null : H.grade, A = emblemArt(k === WILD ? 'banner' : RUNES.includes(k) ? k : H.role, grade ?? 'iron');
    emblems[k] = A;
    seed = k.length * 31 + (grade?.length ?? 3);
    for (let y = 0; y < TILE; y++) for (let i = 0; i < TILE; i++) {
      const d = hyp(i - TILE / 2, y - TILE / 2) / (TILE * 0.62), b = BAYER[(y & 3) * 4 + (i & 3)] / 16;
      let col = d < 0.55 + b * 0.2 ? PAL.parch[4] : d < 0.85 + b * 0.15 ? PAL.parch[3] : PAL.parch[2];
      if (rnd() < 0.04) col = PAL.parch[2];
      x.fillStyle = col; x.fillRect(i, y, 1, 1);
    }
    if (RUNES.includes(k)) for (let y = 0; y < TILE; y++) for (let i = 0; i < TILE; i++) { const d = hyp(i - TILE / 2, y - TILE / 2); if (d < 22 && (22 - d) / 22 * 0.7 > BAYER[(y & 3) * 4 + (i & 3)] / 16) { x.fillStyle = lerpHex(PAL.parch[3], EL_COL[k], 0.4); x.fillRect(i, y, 1, 1); } }
    if (grade) for (let y = 0; y < TILE; y++) for (let i = 0; i < TILE; i++) { const d = hyp(i - TILE / 2, y - TILE / 2 - 1); if (d < 19 && (19 - d) / 19 * 0.6 > BAYER[(y & 3) * 4 + (i & 3)] / 16) { x.fillStyle = lerpHex(PAL.parch[3], GRADE_COL[grade], 0.35); x.fillRect(i, y, 1, 1); } }
    drawArt(x, A, TILE / 2 - 16, TILE / 2 - 17, 2);
    x.fillStyle = INK; x.fillRect(0, 0, TILE, 1); x.fillRect(0, TILE - 1, TILE, 1); x.fillRect(0, 0, 1, TILE); x.fillRect(TILE - 1, 0, 1, TILE);
    x.fillStyle = PAL.parch[5]; x.fillRect(1, 1, TILE - 2, 1); x.fillStyle = PAL.parch[1]; x.fillRect(1, TILE - 2, TILE - 2, 1);
    if (grade) { const G2 = [[2, 0], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4]]; G2.forEach(([gx, gy]) => { x.fillStyle = INK; x.fillRect(TILE - 9 + gx, 3 + gy, 1, 1); }); G2.filter(([gx, gy]) => Math.abs(gx - 2) + Math.abs(gy - 2) < 2).forEach(([gx, gy]) => { x.fillStyle = gy < 2 ? '#ffffff' : GRADE_COL[grade]; x.fillRect(TILE - 9 + gx, 3 + gy, 1, 1); }); }
    tiles[k] = t2;
  }
}

let R = (() => { let s = 20261117 + Number(QS.get('seed') || 0) * 7919; return () => ((s = (s * 48271) % 2147483647) / 2147483647); })();
function reseed(seed) { const lcg = s0 => { let s = (s0 % 2147483646) + 1; return () => ((s = (s * 48271) % 2147483647) / 2147483647); }; R = lcg((seed >>> 0) * 7919 + 20261117); RS = lcg((seed >>> 0) * 104729 + 7331); }
const CORE_W = {banned: null, totem: null, rally: null};
const weightOf = k => k === CORE_W.banned ? 0 : (WEIGHTS[k] + (k === CORE_W.totem ? 4 : 0)) * (k === CORE_W.rally ? 2 : 1);
const pick = () => { const ks = Object.keys(WEIGHTS), tot = ks.reduce((a, k) => a + weightOf(k), 0); let x = R() * tot; for (const k of ks) if ((x -= weightOf(k)) < 0) return k; return KEYS[0]; };
const strip = () => Array.from({length: 40}, pick);
const G = {
  phase: 'prep', wave: 8, gate: 4, gateMax: 5, coins: 1240, spins: 0, free: 1, dry: 0, embers: 9, holds: [false, false, false], holdLeft: 0,
  base: {free: 1, holds: 0, freeSpins: 1, reverse: false}, cores: [], relics: [], coreN: 0, coreIn: CORE_EVERY[0], draftDue: false, coreUse: {},
  luck: {streak: 0, debt: 0, wonWave: false, earlyUsed: false, earned: 0, dry: 0, force: false, spinWave: 0}, gateShield: 0, shop: null, t: 0, shake: 0, sel: null, hover: null, sound: (() => { try { return localStorage.getItem('rw-sound') !== 'off'; } catch { return true; } })(), msg: null,
  reels: [0, 1, 2].map(() => ({strip: strip(), off: 0, from: 0, to: 0, t0: 0, dur: 0, spinning: false, bounce: 0})),
  grid: null, lines: [], units: [], bench: [], foes: [], fx: [], orbs: [], toasts: [], bolts: [], arrows: [], bursts: [], banner: null, leverT: 0, judge: null,
};
function rollAff(k) {
  const keys = Object.keys(AFFIXES), out = [];
  const r0 = R(); if (r0 < CAP.heavy) out.push({k: 'heavy', v: 50}); else if (r0 < CAP.heavy + CAP.light) out.push({k: 'light', v: 0});
  const n = AFF_COUNT[SQUAD[k].grade] + out.length;
  while (out.length < n) { const a = keys[Math.floor(R() * keys.length)]; if (out.some(o => o.k === a)) continue; const [lo, hi] = AFFIXES[a]; out.push({k: a, v: lo + Math.round(R() * (hi - lo))}); }
  return out;
}
const affOf = (u, k) => (u.aff ?? []).filter(a => a.k === k).reduce((x, a) => x + a.v / 100, 0);
const heavyOf = u => (u.aff ?? []).some(a => a.k === 'heavy');
const songOf = u => (G.phase === 'fight' && u.pos && living().some(o => o !== u && has(o, 'song') && o.pos && hyp(o.pos[0] - u.pos[0], o.pos[1] - u.pos[1]) < 60) ? 1.08 : 1);
const maxOf = u => Math.round(u.h.hp * STAR_MUL[u.star] * classMul(u).hp * (has(u, 'tough') ? 1.2 : 1) * (1 + affOf(u, 'hp')) * feedMul(u).hp * (heavyOf(u) ? 1.5 : 1) * (roleOf(u) === 'miner' ? 1 + relicV('m_chisel') : 1) * (1 + relicV('r_anvil')));
const lordAtk = u => (has(u, 'night') ? (has(u, 'endless') ? 1.375 : 1.25) : 1) * (has(u, 'lead') ? 1 + 0.02 * Math.min(9, onField().filter(o => o !== u).length) : 1);
const atkOf = u => u.h.atk * STAR_MUL[u.star] * classMul(u).atk * lordAtk(u) * (has(u, 'sharp') ? 1.15 : 1) * songOf(u) * (1 + affOf(u, 'atk')) * feedMul(u).atk * (heavyOf(u) ? 1.35 : 1) * (1 + relicV('r_horn')) * (1 + bondV('woodcutter')) * (roleOf(u) === 'woodcutter' ? 1 + relicV('m_axe') : 1)
  * (1 + relicV('r_oath') * Math.max(0, capOf() - usedPlaces())) * (1 + relicV('r_pact')) * (onTower(u) ? 1 + relicV('r_eyrie') : 1) * (1 + (G.vowAtk ?? 0));
const unit = (k, star, slot, extra = {}) => { const h = SQUAD[k], fg = FIG(h); const u = {k, h, star, slot, fg, cd: 0.4 + R(), alive: true, born: -9, aff: extra.aff ?? rollAff(k), lv: extra.lv ?? 0, res: extra.res ?? {}}; u.max = maxOf(u); u.hp = u.max; return u; };
const slotPos = i => SLOT_XY[i];
const posOf = u => u.pos ?? slotPos(u.slot);
const AGGRO = QS.get('aggro') || 'nearest';
const MOVE = {speed: 46, contact: 17, bossContact: 30, rowTol: 12, retarget: 0.5, cmdLeash: 80, leash: QS.get('leash') ? {ahead: Number(QS.get('leash')), behind: 30, side: 44} : null};
const HAND = Number(QS.get('hand') ?? 1);
const dealHand = () => Object.entries(SQUAD).sort((a, b) => (MAX_STAR[b[1].grade] - MAX_STAR[a[1].grade]) || b[1].atk - a[1].atk).slice(0, HAND).map(([k], i) => unit(k, 1, [3, 4][i] ?? i));
G.units = BENCH ? dealHand() : [];
if (!BENCH) { G.phase = 'muster'; G.muster = {sel: KEYS.filter(k => ROSTER[k]), filter: null, sort: 'grade'}; }
if (BENCH) Object.assign(G, {wave: 1, gate: 5, gateMax: 5, coins: 100000, embers: 0});
G.runN = Number(QS.get('run') || 1);
if (QS.get('debug') === '1' || BENCH) Object.assign(globalThis, {G, sndAll: () => SND, sndVoices: () => sndVoices, sndRender: async (k, arg) => { const keep = [ac, bus, roomIn, noiseBuf], was = G.sound; G.sound = true; sndOffline = true; for (const x in sndLast) delete sndLast[x]; sndEnds = []; setupAudio(new OfflineAudioContext(2, 48000 * 4, 48000)); const off = ac; SND[k](arg); [ac, bus, roomIn, noiseBuf] = keep; sndOffline = false; G.sound = was; const b = await off.startRendering(), d = b.getChannelData(0); let pk = 0, last = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > pk * 0.03) last = i; return {k, peak: +pk.toFixed(3), ms: Math.round(last / 48)}; }, coreRar: k => SHOP_ITEMS[k].rar, collectNow: () => collect(), giveCore: k => { SHOP_ITEMS[k].buy(); G.cores.push(k); }, coreKeys: () => Object.keys(SHOP_ITEMS).filter(k => SHOP_ITEMS[k].kind === 'core'), spin: a => spin(a), tapCore: k => tapCore(k), tapCell: (r, c) => tapCell(r, c), stopReel: c => stopReel(c), gridNow: () => gridNow(), setCell: (r, c, k) => setCell(r, c, k), coreW: () => CORE_W, dealDraft: () => dealDraft(), usesLeft: k => usesLeft(k), nudge: (c, d) => nudge(c, d), openMerc: () => openMerc(), takeMerc: k => takeMerc(k), bankWave, leaveRun, apNow: () => apNow(), spendAp, dayTake: () => DAY, apState: () => APS, spoilsSum, rollPrize, place, land, capOf, usedPlaces, costOf, unit, swapIn, askAbsorb, doAbsorb, openShop, endRun, openDraft, starred, pickClass, classOptions, march, openMuster, chibiFrame: (...a) => chibiFrame(...a), monFrame: (...a) => monFrame(...a), luckChance, startPrep, fight, atkOf, maxOf, refreshUnits, relicLv, posOf, fightStep: dt => benchStep(dt, false), drawNow: dt => draw(dt)});
G.bench = [];
if (!BENCH && ['mk', 'hb', 'sd', 'bd', 'wc'].every(k => SQUAD[k])) for (const [col, r] of G.reels.entries()) { r.off = 10 * STEP; const start = [['mk', 'hb', 'sd'], ['bd', 'mk', 'wc'], ['sd', 'wc', 'hb']][col]; r.strip[12] = start[0]; r.strip[11] = start[1]; r.strip[10] = start[2]; }

const visible = r => { const n = Math.round(r.off / STEP); return [r.strip[(n + 2) % r.strip.length], r.strip[(n + 1) % r.strip.length], r.strip[n % r.strip.length]]; };
const gridNow = () => [0, 1, 2].map(row => [0, 1, 2].map(col => visible(G.reels[col])[row]));
const LINES = [[[0, 0], [0, 1], [0, 2]], [[1, 0], [1, 1], [1, 2]], [[2, 0], [2, 1], [2, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 1], [1, 1], [2, 1]], [[0, 2], [1, 2], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 2], [1, 1], [2, 0]]];
function evaluate(grid) {
  const lines = [];
  for (const L of LINES) {
    const ks = L.map(([r, c2]) => grid[r][c2]), real = ks.filter(k => !WILDS.has(k));
    if (!real.length) continue;
    const k = real[0];
    if (real.every(x => x === k)) lines.push({cells: L, k});
  }
  const out = [];
  for (const ln of lines) {
    let o = out.find(x => x.k === ln.k);
    if (!o) out.push(o = {k: ln.k, lines: [], runes: new Set()});
    o.lines.push(ln);
    for (const [r, c2] of ln.cells) if (RUNES.includes(grid[r][c2])) o.runes.add(grid[r][c2]);
  }
  for (const o of out) { o.banner = o.lines.some(l => l.cells.some(([r, c2]) => grid[r][c2] === WILD)); o.n = o.lines.length; o.star = 1 + (G.base.bannerCrown && o.banner ? 1 : 0); }
  const all = grid.flat(), reals = new Set(all.filter(k => !WILDS.has(k)));
  const jackpot = reals.size === 1 ? [...reals][0] : null;
  if (jackpot) { const o = out.find(x => x.k === jackpot); if (o) { o.star = Math.min(2, MAX_STAR[SQUAD[jackpot].grade]); o.jackpot = true; } }
  return {lines, summons: out, jackpot};
}

const AUDIO = {vol: 0.55, room: 0.16, gap: {tick: 0.022, hit: 0.035, swing: 0.045, bow: 0.06, heal: 0.18, core: 0.12, hover: 0.06, die: 0.05, block: 0.08, thud: 0.06}, voices: 28};
let ac = null, bus = null, roomIn = null, noiseBuf = null;
const sndLast = {}; let sndVoices = 0, sndEnds = [], sndOffline = false;
function setupAudio(ctx) {
  ac = ctx;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
  bus = ac.createGain(); bus.gain.value = AUDIO.vol; bus.connect(comp); comp.connect(ac.destination);
  const len = Math.round(ac.sampleRate * 1.1), ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  const conv = ac.createConvolver(); conv.buffer = ir; roomIn = ac.createGain(); roomIn.gain.value = AUDIO.room; roomIn.connect(conv); conv.connect(bus);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
}
function audio() {
  if (!G.sound || HEADLESS) return null;
  try {
    if (!ac) setupAudio(new AudioContext());
    if (ac.state !== 'running' && !sndOffline) { ac.resume(); return null; }
  } catch { return null; }
  return ac;
}
function sndOk(name) { const gap = AUDIO.gap[name]; sndEnds = sndEnds.filter(t => t > ac.currentTime); sndVoices = sndEnds.length; if (sndVoices >= AUDIO.voices) return false; if (gap && ac && ac.currentTime - (sndLast[name] ?? -9) < gap) return false; if (ac) sndLast[name] = ac.currentTime; return true; }
function voice(node, t1) { sndEnds.push(t1); node.stop(t1 + 0.05); }
function envGain(t0, vol, attack, dur, wet) {
  const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * sndMul), t0 + Math.max(0.002, attack));
  gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); gn.connect(bus); if (wet) { const s = ac.createGain(); s.gain.value = wet; gn.connect(s); s.connect(roomIn); } return gn;
}
function tone({type = 'sine', f0, f1 = f0, dur = 0.2, vol = 0.1, at = 0, attack = 0.005, wet = 0, lp = 0, detune = 0}) {
  const A = audio(); if (!A) return; const t0 = A.currentTime + at, o = A.createOscillator(), gn = envGain(t0, vol, attack, dur, wet);
  o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  if (lp) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); f.connect(gn); } else o.connect(gn);
  o.start(t0); voice(o, t0 + dur);
}
function hiss({dur = 0.15, vol = 0.1, at = 0, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, attack = 0.003, wet = 0, rate = 1}) {
  const A = audio(); if (!A) return; const t0 = A.currentTime + at, s = A.createBufferSource(), f = A.createBiquadFilter(), gn = envGain(t0, vol, attack, dur, wet);
  s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
  s.connect(f); f.connect(gn); s.start(t0, Math.random() * 0.5); voice(s, t0 + dur);
}
function bell(f, {dur = 0.6, vol = 0.08, at = 0, ratio = 3.5, index = 2.2, wet = 0.35} = {}) {
  const A = audio(); if (!A) return; const t0 = A.currentTime + at, car = A.createOscillator(), mod = A.createOscillator(), mg = A.createGain(), gn = envGain(t0, vol, 0.003, dur, wet);
  car.frequency.value = f; mod.frequency.value = f * ratio; mg.gain.setValueAtTime(f * index, t0); mg.gain.exponentialRampToValueAtTime(f * 0.05, t0 + dur);
  mod.connect(mg); mg.connect(car.frequency); car.connect(gn); car.start(t0); mod.start(t0); voice(car, t0 + dur); mod.stop(t0 + dur + 0.05);
}
const thump = (f0, f1, dur, vol, at = 0, wet = 0.1) => tone({type: 'sine', f0, f1, dur, vol, at, attack: 0.002, wet});
const vary = (v, by = 0.08) => v * (1 + (Math.random() * 2 - 1) * by);
const NOTE = n => 440 * 2 ** ((n - 69) / 12);
function later(fn, secs) { (G.later ??= []).push({at: G.t + secs, fn}); }
function runLater() { if (!G.later?.length) return; const due = G.later.filter(x => x.at <= G.t); G.later = G.later.filter(x => x.at > G.t); due.forEach(x => x.fn()); }
const SND = {
  lever: () => { [0, 0.035, 0.07].forEach((t, i) => { hiss({dur: 0.03, vol: 0.09, at: t, f0: 3200 - i * 400, q: 4}); tone({type: 'square', f0: 900 - i * 120, dur: 0.02, vol: 0.025, at: t}); });
    thump(150, 55, 0.18, 0.22, 0.1); hiss({dur: 0.12, vol: 0.06, at: 0.1, type: 'lowpass', f0: 900, f1: 300}); },
  tick: () => { if (!audio() || !sndOk('tick')) return; hiss({dur: 0.018, vol: 0.05, f0: vary(2600, 0.15), q: 6}); tone({type: 'square', f0: vary(1500, 0.1), f1: 1100, dur: 0.012, vol: 0.012}); },
  stop: (col = 0) => { const p = 1 + col * 0.06; thump(190 * p, 85, 0.13, 0.2); hiss({dur: 0.05, vol: 0.09, f0: 1300 * p, q: 2.5}); tone({type: 'triangle', f0: 760 * p, f1: 600 * p, dur: 0.07, vol: 0.04, wet: 0.15}); },
  line: (i = 0) => { const base = 72 + Math.min(i, 6) * 2; [0, 4, 7, 12].forEach((s, j) => bell(NOTE(base + s), {dur: 0.5 + j * 0.1, vol: 0.055, at: j * 0.055, ratio: 2, index: 1.4})); },
  jackpot: () => { [0, 4, 7, 12, 16, 19, 24].forEach((s, j) => bell(NOTE(72 + s), {dur: 0.9, vol: 0.06, at: j * 0.06, ratio: 2, index: 1.6}));
    hiss({dur: 1.4, vol: 0.05, at: 0.1, type: 'highpass', f0: 3000, f1: 9000, attack: 0.3, wet: 0.5}); thump(110, 45, 0.5, 0.25); },
  stamp: () => { thump(170, 60, 0.16, 0.26); hiss({dur: 0.08, vol: 0.1, type: 'lowpass', f0: 1800, f1: 400}); bell(NOTE(84), {dur: 0.25, vol: 0.025, ratio: 2.8}); },
  nudge: () => { hiss({dur: 0.09, vol: 0.06, f0: 700, f1: 1600, q: 3}); tone({type: 'square', f0: 520, f1: 760, dur: 0.05, vol: 0.02}); later(() => SND.stop(1), 0.09); },
  core: () => { if (!audio() || !sndOk('core')) return; bell(NOTE(81), {dur: 0.45, vol: 0.05, ratio: 3, index: 1.2}); bell(NOTE(88), {dur: 0.5, vol: 0.04, at: 0.06, ratio: 3, index: 1.2});
    hiss({dur: 0.35, vol: 0.025, type: 'highpass', f0: 5000, f1: 8000, attack: 0.05, wet: 0.4}); },
  coin: () => { bell(NOTE(91), {dur: 0.22, vol: 0.05, ratio: 2.76, index: 1.5, wet: 0.15}); bell(NOTE(96), {dur: 0.32, vol: 0.05, at: 0.05, ratio: 2.76, index: 1.5, wet: 0.15}); },
  denied: () => tone({type: 'square', f0: 120, f1: 95, dur: 0.12, vol: 0.05, lp: 700}),
  click: () => { hiss({dur: 0.025, vol: 0.05, f0: 2400, q: 3}); tone({type: 'triangle', f0: 1150, f1: 900, dur: 0.03, vol: 0.03}); },
  hover: () => { if (!audio() || !sndOk('hover')) return; hiss({dur: 0.06, vol: 0.018, type: 'highpass', f0: 4000, f1: 6000, attack: 0.02}); },
  scroll: () => { for (let i = 0; i < 6; i++) hiss({dur: 0.05, vol: 0.05 - i * 0.005, at: i * 0.05, f0: 2600 - i * 250, q: 1.5}); thump(120, 70, 0.12, 0.08, 0.3); },
  shuffle: () => { [0, 0.06, 0.12].forEach(t => hiss({dur: 0.05, vol: 0.05, at: t, f0: vary(2200), q: 1.2})); },
  sign: () => { thump(130, 70, 0.14, 0.15); hiss({dur: 0.1, vol: 0.06, type: 'lowpass', f0: 1400, f1: 500}); },
  summon: () => { hiss({dur: 0.32, vol: 0.06, f0: 400, f1: 2600, q: 1.5, attack: 0.12}); thump(140, 60, 0.16, 0.2, 0.28); bell(NOTE(84), {dur: 0.4, vol: 0.03, at: 0.28}); },
  absorb: () => { tone({type: 'sine', f0: 180, f1: 900, dur: 0.55, vol: 0.06, attack: 0.25}); hiss({dur: 0.55, vol: 0.05, f0: 500, f1: 3500, q: 2, attack: 0.3});
    [0, 4, 7].forEach((s, j) => bell(NOTE(84 + s), {dur: 0.35, vol: 0.04, at: 0.55 + j * 0.04})); },
  starUp: () => { [0, 4, 7, 12, 16].forEach((s, j) => bell(NOTE(76 + s), {dur: 0.6, vol: 0.05, at: j * 0.07, ratio: 2, index: 1.3}));
    hiss({dur: 0.8, vol: 0.035, at: 0.1, type: 'highpass', f0: 4000, f1: 9000, attack: 0.2, wet: 0.5}); },
  classUp: () => { [0, 7, 12, 16, 19, 24].forEach((s, j) => bell(NOTE(67 + s), {dur: 1.1, vol: 0.05, at: j * 0.09, ratio: 2, index: 1.1}));
    [55, 62, 67].forEach(n => tone({type: 'triangle', f0: NOTE(n), dur: 1.6, vol: 0.03, attack: 0.3, wet: 0.5, lp: 1800}));
    hiss({dur: 1.5, vol: 0.03, type: 'highpass', f0: 5000, f1: 9000, attack: 0.4, wet: 0.6}); },
  heal: () => { if (!audio() || !sndOk('heal')) return; tone({type: 'sine', f0: NOTE(84), dur: 0.4, vol: 0.025, attack: 0.12, wet: 0.5}); tone({type: 'sine', f0: NOTE(91), dur: 0.45, vol: 0.02, attack: 0.15, at: 0.05, wet: 0.5}); },
  swing: weapon => { if (!audio() || !sndOk('swing')) return; const heavy = weapon === 'maul';
    hiss({dur: heavy ? 0.2 : 0.13, vol: heavy ? 0.07 : 0.055, f0: vary(heavy ? 300 : 700), f1: vary(heavy ? 1000 : 2400), q: 2.2, attack: heavy ? 0.08 : 0.05}); },
  bow: () => { if (!audio() || !sndOk('bow')) return; tone({type: 'triangle', f0: vary(260, 0.05), f1: 190, dur: 0.12, vol: 0.05}); hiss({dur: 0.03, vol: 0.05, f0: 3000, q: 3});
    hiss({dur: 0.16, vol: 0.03, at: 0.04, type: 'highpass', f0: 3500, f1: 6000, attack: 0.06}); },
  hit: (crit = false) => { if (!audio() || !sndOk('hit')) return; hiss({dur: 0.06, vol: 0.09, f0: vary(950, 0.15), q: 1.4}); thump(vary(140), 60, 0.09, 0.14);
    tone({type: 'square', f0: vary(2200, 0.1), f1: 1600, dur: 0.02, vol: 0.015}); if (crit) bell(NOTE(93), {dur: 0.3, vol: 0.04, ratio: 3.7, index: 2.6, wet: 0.2}); },
  block: () => { if (!audio() || !sndOk('block')) return; bell(vary(1300, 0.05), {dur: 0.25, vol: 0.05, ratio: 2.41, index: 3, wet: 0.2}); hiss({dur: 0.05, vol: 0.06, type: 'highpass', f0: 3000}); },
  stun: () => { thump(110, 50, 0.2, 0.18); hiss({dur: 0.15, vol: 0.05, type: 'lowpass', f0: 900, f1: 300}); },
  foeDie: () => { if (!audio() || !sndOk('die')) return; tone({type: 'sawtooth', f0: vary(170), f1: 55, dur: 0.3, vol: 0.05, lp: 700}); hiss({dur: 0.22, vol: 0.06, at: 0.05, type: 'lowpass', f0: 1500, f1: 300}); },
  heroDown: () => { tone({type: 'triangle', f0: NOTE(69), f1: NOTE(57), dur: 0.45, vol: 0.06, lp: 1500, wet: 0.3}); hiss({dur: 0.25, vol: 0.05, type: 'lowpass', f0: 1200, f1: 300}); },
  roar: () => { tone({type: 'sawtooth', f0: 95, f1: 62, dur: 0.7, vol: 0.09, attack: 0.08, lp: 600, wet: 0.3}); tone({type: 'sawtooth', f0: 142, f1: 90, dur: 0.6, vol: 0.05, attack: 0.1, lp: 800});
    hiss({dur: 0.6, vol: 0.05, type: 'lowpass', f0: 900, f1: 300, attack: 0.1}); },
  cast: () => { hiss({dur: 0.35, vol: 0.05, f0: 600, f1: 3200, q: 3, attack: 0.15, wet: 0.3}); tone({type: 'triangle', f0: NOTE(62), f1: NOTE(74), dur: 0.35, vol: 0.04, attack: 0.1, wet: 0.4});
    bell(NOTE(86), {dur: 0.3, vol: 0.025, at: 0.18, ratio: 3.3, index: 2}); },
  thud: () => { if (!audio() || !sndOk('thud')) return; thump(vary(110), 50, 0.16, 0.12); hiss({dur: 0.12, vol: 0.04, type: 'lowpass', f0: 900, f1: 250}); },
  boom: () => { thump(90, 35, 0.6, 0.3); hiss({dur: 0.5, vol: 0.12, type: 'lowpass', f0: 2500, f1: 200, wet: 0.3}); },
  gate: () => { thump(85, 38, 0.45, 0.32); hiss({dur: 0.35, vol: 0.1, type: 'lowpass', f0: 800, f1: 200}); tone({type: 'square', f0: 70, f1: 50, dur: 0.25, vol: 0.03, lp: 400}); },
  horn: () => { [NOTE(50), NOTE(57)].forEach((f, j) => tone({type: 'sawtooth', f0: f * 0.97, f1: f, dur: 0.75, vol: 0.05, attack: 0.08, lp: 1100, wet: 0.35, at: j * 0.02})); thump(100, 45, 0.3, 0.22); },
  judgement: () => { bell(NOTE(43), {dur: 1.6, vol: 0.14, ratio: 1.41, index: 3.5, wet: 0.5}); bell(NOTE(55), {dur: 1.2, vol: 0.05, ratio: 1.41, index: 2.5, at: 0.02}); thump(80, 40, 0.5, 0.25); },
  bossWave: () => { [0, 0.28, 0.56].forEach((t, i) => thump(75, 38, 0.35, 0.3 + i * 0.03, t, 0.3));
    tone({type: 'sawtooth', f0: NOTE(38), dur: 1.2, vol: 0.06, attack: 0.25, lp: 600, wet: 0.4, at: 0.5}); tone({type: 'sawtooth', f0: NOTE(45), dur: 1.1, vol: 0.04, attack: 0.25, lp: 700, at: 0.55}); },
  win: () => { [0, 4, 7, 12].forEach((s, j) => bell(NOTE(72 + s), {dur: j === 3 ? 0.9 : 0.35, vol: 0.06, at: j * 0.09, ratio: 2, index: 1.3}));
    [60, 64, 67].forEach(n => tone({type: 'triangle', f0: NOTE(n), dur: 0.9, vol: 0.025, attack: 0.05, at: 0.27, wet: 0.4, lp: 2200})); },
  defeat: () => { [67, 63, 60, 55].forEach((n, j) => tone({type: 'triangle', f0: NOTE(n), dur: j === 3 ? 1.1 : 0.32, vol: 0.06, at: j * 0.22, lp: 1400, wet: 0.4})); thump(70, 35, 0.6, 0.2, 0.66); },
  prize: rank => { const r = Math.max(0, Math.min(3, rank)); SND.stamp();
    const steps = [[0, 7, 12], [0, 4, 7, 12, 16], [0, 4, 7, 12, 16, 19, 24], [0, 4, 7, 11, 12, 16, 19, 23, 24]][r];
    steps.forEach((s, j) => bell(NOTE(72 + s), {dur: 0.6 + r * 0.2, vol: 0.055, at: 0.08 + j * (0.07 - r * 0.008), ratio: 2, index: 1.2 + r * 0.2}));
    if (r >= 2) hiss({dur: 1 + r * 0.4, vol: 0.04, at: 0.1, type: 'highpass', f0: 4000, f1: 10000, attack: 0.3, wet: 0.6});
    if (r >= 3) [48, 55, 60, 64].forEach(n => tone({type: 'triangle', f0: NOTE(n), dur: 2.2, vol: 0.03, attack: 0.4, at: 0.2, wet: 0.6, lp: 2000})); },
};
const SND_GAIN = {tick: 10, stop: 2.8, lever: 0.9, line: 1.1, jackpot: 1.5, stamp: 1.7, nudge: 10, core: 1.4, coin: 1.6, denied: 4.5, click: 10, hover: 2.4,
  scroll: 0.85, shuffle: 2.7, sign: 2.3, summon: 0.65, absorb: 1.8, starUp: 1.35, classUp: 1.25, heal: 1.7, swing: 5, bow: 1.6, hit: 2.5, block: 2.4, stun: 1.9,
  foeDie: 2.5, cast: 1.6, thud: 2.2, heroDown: 4.3, roar: 1.9, boom: 1.6, gate: 2.1, horn: 2.5, judgement: 1.4, bossWave: 0.75, win: 1.8, defeat: 0.75, prize: 1.8};
let sndMul = 1;
for (const [k, f] of Object.entries(SND)) SND[k] = (...a) => { const was = sndMul; sndMul = SND_GAIN[k] ?? 1; try { f(...a); } finally { sndMul = was; } };
if (HEADLESS) for (const k of Object.keys(SND)) SND[k] = () => {};
addEventListener('pointerdown', () => { if (G.sound && ac?.state === 'suspended') ac.resume(); }, {passive: true});
const fxFrame = core.createFrame(LW, LH), fxCnv = canvas(LW, LH), fxCx = fxCnv.getContext('2d'), fxImg = fxCx.createImageData(LW, LH);
function play(id, x, y, o = {}) { if (HEADLESS) return null; const m = FXM[id]; if (!m) return null; const e = core.createFx(m, {x: Math.round(x), y: Math.round(y), seed: 1 + (G.fx.length % 7), ...o}); G.fx.push(e); return e; }
const torches = [];
function ambient() {
  torches.push(core.createFx(FXM['fire/torch'], {x: FX0 + 9, y: FY0 + 150, seed: 2}), core.createFx(FXM['fire/torch'], {x: FX0 + 41, y: FY0 + 150, seed: 5}));
  torches.push(core.createFx(FXM['fire/campfire'], {x: FX0 + 62, y: FY0 + 244, seed: 4, light: 0.8}));
}
const coinFx = () => core.createFx(FXM['pickups/coin-spin'], {x: 0, y: 0, seed: 3});
let barCoin = null;

function luckChance() {
  const L = G.luck, wv = G.wave, n = L.streak + 1, idx = L.spinWave;
  if (wv === 1 && idx === 1) return 1;
  if (L.force) return 1 / Math.max(1, spinsMax() - G.spins + 1);
  let c = 0;
  const E = LUCK.early[wv];
  if (E) { if (!L.earlyUsed && L.earned < E.most) c = n >= Math.max(...Object.keys(E.at).map(Number)) ? 1 : E.at[n] ?? 0; }
  else if (wv >= LUCK.streak.from) c = n >= LUCK.streak.sure ? 1 : LUCK.streak.at[n] ?? 0;
  const rc = LUCK.round.at[wv]; if (rc && !L.wonWave && idx >= LUCK.round.fromSpin) c = Math.max(c, rc);
  return c;
}
function luckSpin(want, force = false) {
  const L = G.luck; L.spinWave++;
  let won = evaluate(want).lines.length > 0;
  if (!won && (force || R() < luckChance())) {
    const cands = [];
    for (const ln of LINES) { const ks = ln.map(([r, c]) => want[r][c]); for (const k of KEYS) { if (ks.filter(x => x === k).length !== 2) continue;
      const [r, c] = ln[ks.findIndex(x => x !== k)]; if (G.holds[c] || WILDS.has(want[r][c])) continue;
      const t2 = want.map(row => [...row]); t2[r][c] = k; if (evaluate(t2).lines.length === 1) cands.push({t2, k}); } }
    if (cands.length) { const tot = cands.reduce((x, o) => x + WEIGHTS[o.k], 0); let at = R() * tot; const o = cands.find(o2 => (at -= WEIGHTS[o2.k]) < 0) ?? cands[0];
      want = o.t2; won = true; if (LUCK.early[G.wave]) L.earlyUsed = true; if (L.force) L.force = false; }
  }
  if (won) { L.streak = 0; L.wonWave = true; L.debt = Math.max(LUCK.debt[0], L.debt - (1 - LUCK.nat)); }
  else { L.streak++; L.debt = Math.min(LUCK.debt[1], L.debt + LUCK.nat); }
  return want;
}
const nextPrice = () => { const p = priceOf(G.spins); if (p <= 0) return p; return Math.ceil(G.halfNext ? p / 2 : p) * (G.betArmed ? 2 : 1); };
function spin(again = false) {
  if (G.phase !== 'prep' || (!again && G.spins >= spinsMax())) return;
  const price = again ? 0 : nextPrice(), bet = !again && G.betArmed && priceOf(G.spins) > 0;
  if (G.coins < price) { SND.denied(); return; }
  const rig = G.forceRig ?? tutRig();
  if (G.grid) collect(true);
  G.coins -= price; G.lastPrice = price; G.betNow = bet; G.betArmed = false; if (!again && priceOf(G.spins) > 0) G.halfNext = false;
  G.mode = null; G.merc = null; G.reb = null;
  if (!again) { G.spins++; if (--G.coreIn <= 0) { G.draftDue = true; G.coreN++; G.coreIn = CORE_EVERY[G.coreN] ?? CORE_LATER; } }
  G.phase = 'spinning'; G.lines = []; G.grid = null; G.leverT = G.t;
  SND.lever(); SND.coin(); tutEvent('spin');
  if (!again) G.spinTotal = (G.spinTotal ?? 0) + 1;
  G.starNow = !again && hasCore('c_starspin') && G.spinTotal % 6 === 0; if (G.starNow) coreToast('c_starspin');
  if (G.hammerArmed && usesLeft('c_hammer') > 0) {
    G.hammerArmed = false; useCore('c_hammer', true); G.luck.spinWave++; CORE_W.rally = null;
    G.reels.forEach(r => { for (let i = 0; i < r.strip.length; i++) r.strip[i] = pick(); Object.assign(r, {manual: true, spinning: true, mt: G.t}); });
    G.holds = [false, false, false]; return;
  }
  const now0 = gridNow();
  let want = now0.map(r => r.map(() => pick()));
  for (let col = 0; col < 3; col++) if (G.holds[col]) for (let r = 0; r < 3; r++) want[r][col] = now0[r][col];
  if (G.base.bannerEvery && !again && G.spinTotal % 5 === 0) { const col = [1, 0, 2].find(c => !G.holds[c]); if (col != null) want[1][col] = WILD; }
  if (hasCore('c_firstbanner') && !again && G.spins === 1 && !G.holds[1]) want[1][1] = WILD;
  want = luckSpin(want, (hasCore('c_patience') && G.dry >= 2) || rig);
  CORE_W.rally = null;
  G.reels.forEach((r, col) => {
    if (G.holds[col] && want.every((row, i) => row[col] === now0[i][col])) { r.spinning = false; return; }
    const n = Math.round(r.off / STEP) + 18 + col * 5, len = r.strip.length;
    r.strip[n % len] = want[2][col]; r.strip[(n + 1) % len] = want[1][col]; r.strip[(n + 2) % len] = want[0][col];
    Object.assign(r, {from: r.off, to: n * STEP, t0: G.t, dur: 0.9 + col * 0.32, spinning: true});
  });
  G.holds = [false, false, false];
}
const backOut = k => { const s = 1.2; k -= 1; return k * k * ((s + 1) * k + s) + 1; };
function reelsUpdate() {
  let any = false;
  for (const [col, r] of G.reels.entries()) {
    if (!r.spinning) continue;
    any = true;
    if (r.manual) { const was = Math.floor(r.off / STEP); r.off += (G.t - r.mt) * STEP * 9; r.mt = G.t; if (Math.floor(r.off / STEP) !== was) SND.tick(); continue; }
    const k = Math.min(1, (G.t - r.t0) / r.dur), was = Math.floor(r.off / STEP);
    r.off = r.from + (r.to - r.from) * backOut(k);
    if (Math.floor(r.off / STEP) !== was && k < 0.9) SND.tick();
    if (k >= 1) { r.off = r.to; r.spinning = false; r.bounce = G.t; SND.stop(col); G.shake = Math.max(G.shake, 1.5); void col; }
  }
  if (!any && G.phase === 'spinning') { G.phase = 'prep'; settle(); }
}
function settle() {
  G.grid = gridNow();
  let ev = evaluate(G.grid);
  const fromNudge = G.nudging, fromCascade = G.cascading; G.nudging = false; G.cascading = false;
  if (fromNudge) { if (hasCore('c_crownreel') && ev.lines.length > (G.nudgeBefore ?? 0)) { G.free++; coreToast('c_crownreel'); } }
  else if (!ev.lines.length && !fromCascade) { const r = rescue(); if (r === 'again') { G.lines = []; G.dry++; return; } if (r) { G.grid = gridNow(); ev = evaluate(G.grid); } }
  G.sumMods = summonMods(ev, G.grid);
  if (ev.lines.length) onWin(ev); else if (!fromNudge && !fromCascade) onMiss();
  if (fromNudge) { if (G.nudgeNext) G.nudgeNext[G.nudgeCol] = pick(); } else dealNudgeNext();
  if (ev.lines.length && !fromNudge && usesLeft('c_cascade') > 0) { G.phase = 'wait'; later(() => { cascade(ev); G.cascading = true; G.phase = 'prep'; settle(); }, 0.85); }
  if (ev.lines.length >= 5 && !ev.jackpot) G.embers += 2;
  if (ev.jackpot) { SND.jackpot(); const jc = WAVE_COIN.jackpot * Math.max(PAID[0], priceOf(Math.max(0, G.spins - 1))); G.coins += jc; if (BENCH) BOT.earned = (BOT.earned ?? 0) + jc; G.jackpotAt = G.t; G.shake = 2; G.embers += 5; toast(w('jackpot'), WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, '#ffe066'); }
  G.lines = ev.lines.map((l, i) => ({...l, at: G.t + i * 0.18}));
  if (ev.lines.length) setFace('laugh');
  G.lines.forEach((l, i) => setTimeout(() => SND.line(i), i * 180));
  G.dry = ev.lines.length ? 0 : G.dry + 1;
}
function hold(col) {
  if (G.phase !== 'prep' || !G.grid) return;
  if (G.holds[col]) { G.holds[col] = false; G.holdLeft++; return; }
  if (G.holdLeft <= 0) return;
  G.holds[col] = true; G.holdLeft--; SND.tick();
}
const canNudgeCol = col => G.phase === 'prep' && !!G.grid && G.spins >= 1 && !G.mode && (G.free > 0 || G.reb?.col === col);
const canNudge = () => [0, 1, 2].some(canNudgeCol);
function nudge(col, dir) {
  if (!canNudgeCol(col) || (dir < 0 && !G.base.reverse)) return;
  if (G.reb?.col === col && G.free <= 0) G.reb = null;
  else { G.free--; G.reb = null; if (usesLeft('c_rebound') > 0) { useCore('c_rebound', true); G.reb = {col}; } }
  const r = G.reels[col], L = r.strip.length, n = Math.round(r.off / STEP), wrap = i => ((i % L) + L) % L;
  const out = r.strip[wrap(dir > 0 ? n : n + 2)];
  r.strip[wrap(dir > 0 ? n + 3 : n - 1)] = hasCore('c_loop') ? out : dir > 0 && G.nudgeNext ? G.nudgeNext[col] : pick();
  if (usesLeft('c_nudgegold') > 0) { useCore('c_nudgegold', true); G.embers++; }
  G.nudging = true; G.nudgeCol = col; G.nudgeBefore = G.grid ? evaluate(G.grid).lines.length : 0; G.lastPrice = 0;
  Object.assign(r, {from: r.off, to: r.off + dir * STEP, t0: G.t, dur: 0.28, spinning: true});
  G.phase = 'spinning'; SND.nudge();
}
function collect(quiet = false) {
  if (!G.grid) return;
  if (!quiet) tutEvent('collect');
  const ev = evaluate(G.grid), mods = G.sumMods ?? {}, all = [...(G.preSum ?? []), ...ev.summons.map(s => ({...s, mods: mods[s.k]}))];
  G.grid = null; G.lines = []; G.preSum = null; G.sumMods = null;
  if (!all.length) return;
  all.flatMap(s => { const m = s.mods ?? {extra: 0, star: 0}, st = Math.min(MAX_STAR[SQUAD[s.k].grade] ?? 4, s.star + m.star);
    return Array.from({length: (s.n ?? 1) + m.extra}, (_, j) => ({...s, star: st, line: s.lines[j] ?? s.lines[0]})); }).forEach((s, i) => {
    const from = cellCenter(...s.line.cells[1]);
    G.luck.earned++;
    later(() => {
      const placed = place(s.k, s.star);
      if (!placed) return;
      placed.runes = [...s.runes];
      if (s.jackpot) for (const u of G.units) u.hp = u.max;
      G.orbs.push({x0: from[0], y0: from[1], x1: placed.x, y1: placed.y - 14, t0: G.t, dur: 0.55, col: GRADE_COL[SQUAD[s.k].grade], done: () => land(placed)});
      if (!quiet) SND.summon();
    }, i * 0.26);
  });
}
const hasCore = k => G.cores.includes(k);
const usesLeft = k => { const it = SHOP_ITEMS[k]; if (!it?.per || !hasCore(k)) return 0; return it.per * (G.echo === k && hasCore('c_echo') ? 2 : 1) - (G.coreUse[k] ?? 0); };
const useCore = (k, quiet = false) => { G.coreUse[k] = (G.coreUse[k] ?? 0) + 1; if (!quiet) coreToast(k); };
function coreToast(k, extra = '') { SND.core(); toast(`${SHOP_ITEMS[k].name[lang]}${extra}`, WIN.x + WIN.w / 2, WIN.y + WIN.h / 2 - 6, CORE_RAR[SHOP_ITEMS[k].rar].col); G.coreFlash = {k, t0: G.t}; }
function setCell(r, c, k) { const rl = G.reels[c], L = rl.strip.length, n = Math.round(rl.off / STEP); rl.strip[(((n + 2 - r) % L) + L) % L] = k; (G.flashCells ??= []).push({r, c, t0: G.t}); }
function rescue() {
  const grid = () => gridNow(), lineOf = (gr, k) => LINES.filter(L => { const ks = L.map(([r, c]) => gr[r][c]); return ks.filter(x => x === k).length === 2; });
  const won = () => evaluate(gridNow()).lines.length > 0;
  if (usesLeft('c_patch') > 0) {
    const gr = grid(); for (const L of LINES) { const ks = L.map(([r, c]) => gr[r][c]), real = ks.filter(x => !WILDS.has(x));
      const k = real.find(x => real.filter(y => y === x).length + ks.filter(y => WILDS.has(y)).length >= 2);
      if (!k) continue; const i = ks.findIndex(x => x !== k && !WILDS.has(x)); if (i < 0) continue;
      setCell(L[i][0], L[i][1], k); useCore('c_patch'); return true; }
  }
  if (usesLeft('c_oathshield') > 0) {
    const gr = grid(); let keep = null;
    for (const k of KEYS) { const L = lineOf(gr, k)[0]; if (L) { keep = L.filter(([r, c]) => gr[r][c] === k); break; } }
    if (keep) { useCore('c_oathshield'); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!keep.some(([r2, c2]) => r2 === r && c2 === c)) setCell(r, c, pick()); if (won()) return true; }
  }
  if (usesLeft('c_mirror') > 0) { const gr = grid(), t2 = gr.map(row => [...row]); for (let r = 0; r < 3; r++) t2[r][2] = gr[r][0];
    if (evaluate(t2).lines.length) { useCore('c_mirror'); for (let r = 0; r < 3; r++) setCell(r, 2, gr[r][0]); return true; } }
  if (usesLeft('c_eclipse') > 0) { const gr = grid(), t2 = gr.map(row => [...row]); t2[1][1] = WILD;
    if (evaluate(t2).lines.length) { useCore('c_eclipse'); setCell(1, 1, WILD); return true; } }
  if (usesLeft('c_bell') > 0 && G.phase === 'prep') { useCore('c_bell'); G.phase = 'wait'; later(() => { G.phase = 'prep'; spin(true); }, 0.55); return 'again'; }
  return false;
}
function summonMods(ev, grid) {
  const mods = {};
  const add = (k, o) => { const m = mods[k] ??= {extra: 0, star: 0}; m.extra += o.extra ?? 0; m.star += o.star ?? 0; };
  for (const s of ev.summons) {
    if (G.betNow) add(s.k, {extra: s.n});
    if (hasCore('c_banner_twin') && s.banner) add(s.k, {extra: 1});
    if (hasCore('c_streak') && s.k === G.lastWinK) add(s.k, {extra: 1});
    if (usesLeft('c_crowd') > 0 && grid.flat().filter(x => x === s.k).length >= 5) { useCore('c_crowd'); add(s.k, {extra: 1, star: 1}); }
    if (hasCore('c_starspin') && G.starNow) add(s.k, {star: 1});
    if (hasCore('c_benming') && G.units.some(u => u.alive && u.k === s.k && u.benming)) add(s.k, {star: 1});
  }
  return mods;
}
function onWin(ev) {
  if (usesLeft('c_refund') > 0 && G.lastPrice > 0) { useCore('c_refund', true); coreToast('c_refund', ` +${G.lastPrice}`); G.coins += G.lastPrice; if (BENCH) BOT.earned = (BOT.earned ?? 0) + G.lastPrice; }
  if (hasCore('c_jar')) G.jar = Math.min(5, (G.jar ?? 0) + ev.lines.length);
  if (hasCore('c_bondres')) { const by = {}; for (const l of ev.lines) { const r = SQUAD[l.k]?.role; if (r && BOND[r]) by[r] = (by[r] ?? 0) + 1; }
    for (const [r, n] of Object.entries(by)) if (n >= 2 && !(G.bondPlus ??= {})[r]) { G.bondPlus[r] = 1; coreToast('c_bondres', ` · ${WORDS[lang].roles[r]}`); } }
  if (ev.summons.some(s => s.k === 'me')) {
    if (hasCore('c_vow')) G.vowAtk = Math.min(0.15, (G.vowAtk ?? 0) + 0.05);
    if (hasCore('c_lordmark') && MAIN.role === 'lord' && !G.lordMark) { G.lordMark = true; coreToast('c_lordmark'); }
  }
  G.lastWinK = ev.summons[0]?.k ?? G.lastWinK;
}
function onMiss() {
  if (usesLeft('c_glean') > 0 && G.lastPrice > 1) { const back = Math.floor(G.lastPrice / 2); useCore('c_glean', true); coreToast('c_glean', ` +${back}`); G.coins += back; if (BENCH) BOT.earned = (BOT.earned ?? 0) + back; }
  if (usesLeft('c_cinder') > 0) { useCore('c_cinder', true); G.embers++; }
}
function cascade(ev) {
  useCore('c_cascade');
  (G.preSum ??= []).push(...ev.summons.map(s => ({...s, mods: G.sumMods?.[s.k]})));
  const gone = new Set(ev.lines.flatMap(l => l.cells.map(([r, c]) => `${r},${c}`))), gr = gridNow();
  for (let c = 0; c < 3; c++) {
    const stay = [0, 1, 2].filter(r => !gone.has(`${r},${c}`)).map(r => gr[r][c]), col = [...Array(3 - stay.length).fill(null).map(() => pick()), ...stay];
    for (let r = 0; r < 3; r++) if (col[r] !== gr[r][c]) setCell(r, c, col[r]);
  }
}
function dealNudgeNext() { G.nudgeNext = [0, 1, 2].map(() => pick()); if (hasCore('c_bannerreel')) G.nudgeNext[Math.floor(R() * 3)] = WILD; }
const MERC = {price: 4, perRun: 3};
function openMerc() { if (usesLeft('c_merc') <= 0 || (G.mercRun ?? 0) >= MERC.perRun || G.coins < MERC.price || G.phase !== 'prep') return; const ks = KEYS.filter(k => !WILDS.has(k) && k !== 'me'); G.merc = {opts: [0, 1, 2].map(() => ks[Math.floor(R() * ks.length)]), t0: G.t}; }
function takeMerc(k) {
  if (!G.merc) return; G.merc = null; G.coins -= MERC.price; G.mercRun = (G.mercRun ?? 0) + 1; useCore('c_merc');
  const placed = place(k, 1); if (!placed) return;
  const from = [WIN.x + WIN.w / 2, WIN.y + WIN.h / 2];
  G.orbs.push({x0: from[0], y0: from[1], x1: placed.x, y1: placed.y - 14, t0: G.t, dur: 0.55, col: GRADE_COL[SQUAD[k].grade], done: () => land(placed)}); SND.summon();
}
function tapCore(k) {
  const it = SHOP_ITEMS[k]; if (!it?.act || G.phase !== 'prep') return;
  if (G.mode?.k === k) { G.mode = null; return; }
  if (it.act === 'bet') { G.betArmed = !G.betArmed; return; }
  if (it.act === 'hammer') { if (usesLeft(k) > 0) G.hammerArmed = !G.hammerArmed; return; }
  if (it.act === 'merc') return openMerc();
  if (it.act === 'swap' && (!G.grid || usesLeft(k) <= 0)) return;
  if (it.act === 'ban' && usesLeft(k) <= 0) return;
  G.mode = {k, act: it.act, first: null};
}
function tapCell(r, c) {
  const M = G.mode; if (!M) return; const k0 = gridNow()[r][c];
  if (M.act === 'ban' || M.act === 'totem') { if (WILDS.has(k0)) return;
    if (M.act === 'ban') { CORE_W.banned = k0; useCore('c_ban', true); coreToast('c_ban', ` · ${SQUAD[k0].name[lang]}`); }
    else { G.totemK = k0; coreToast('c_totem', ` · ${SQUAD[k0].name[lang]}`); }
    G.mode = null; return; }
  if (M.act === 'swap') {
    if (!M.first) { M.first = [r, c]; return; }
    const [r1, c1] = M.first; if (r1 === r && c1 === c) { M.first = null; return; }
    const a = gridNow()[r1][c1]; setCell(r1, c1, k0); setCell(r, c, a); useCore('c_swap'); G.mode = null; rejudge(); }
}
function rejudge() { G.grid = gridNow(); const ev = evaluate(G.grid); G.sumMods = summonMods(ev, G.grid); G.lines = ev.lines.map((l, i) => ({...l, at: G.t + i * 0.18})); if (ev.lines.length) { setFace('laugh'); onWin(ev); } }
const ROLE_SLOTS = {guard: [6, 7, 8, 3, 4, 5], lord: [4, 3, 5], builder: [6, 7, 8], miner: [6, 7, 8], woodcutter: [3, 4, 5], hunter: [0, 1, 2], farmer: [3, 4, 5, 0, 1, 2]};
function place(k, star) {
  const h = SQUAD[k];
  const aff = rollAff(k), cost = costOf({aff});
  const pref = ROLE_SLOTS[h.role];
  const free = [...pref, 0, 1, 2, 3, 4, 5, 6, 7, 8].find(i => !G.units.some(u => u.alive && u.slot === i));
  if (free != null) { const [x, y] = slotPos(free); return {x, y, slot: free, k, star, aff}; }
  const to = G.units.filter(u => u.alive).sort((a, c2) => (c2.k === k) - (a.k === k) || a.star - c2.star)[0];
  if (to) { const [x, y] = slotPos(to.slot); return {x, y, feedTo: to, k, star, aff}; }
  return null;
}
function land(p) {
  if (p.feedTo) { toast(w('autoFed'), p.x, p.y - 74, '#c8c0e0'); return feedTo(p.feedTo, {k: p.k, star: p.star, aff: p.aff}); }
  ring(p.x, p.y);
  G.shake = Math.max(G.shake, 1);
  const u = unit(p.k, p.star, p.slot, {aff: p.aff});
  u.born = G.t; u.fg.s.white = 1; u.res = Object.fromEntries((p.runes ?? []).map(el => [el, 0.25]));
  for (const el of p.runes ?? []) toast(w('runeRes', {el: WORDS[lang].els[el]}), p.x, p.y - 56, EL_COL[el]);
  G.units.push(u);
  if (u.star >= 2) starred(u);
}
function ring(x, y) { (G.rings ??= []).push({x, y, t0: G.t}); }
function toast(text, x, y, col = '#ffffff') { if (HEADLESS) return; G.toasts.push({text, x, y, col, t0: G.t}); }

const creature = L => ({hp: 30 + 22 * L, atk: 5 + 3.2 * L, def: 1 + 1.6 * L});
const DUNGEON = {hp: Number(QS.get('dhp') || 0.9), atk: Number(QS.get('datk') || 0.9), armor: 0.6};
const FOE = {skeleton: [1, 1, 26, 'shield'], imp: [1.1, 1.5, 36, null], zombie: [3.4, 1.5, 18, 'regen'], lich: [2.2, 1.5, 22, 'ranged'],
  ghost: [2.4, 1.7, 32, 'phase'], gargoyle: [6, 2.3, 30, null], vampire: [10, 3.4, 28, null], golem: [16, 3, 16, null]};
const FOE_ABBR = {sk: 'skeleton', im: 'imp', zo: 'zombie', li: 'lich', gh: 'ghost', ga: 'gargoyle', va: 'vampire', go: 'golem'};
const WAVES = {1: ['sk1'], 2: ['sk2'], 3: ['sk2 im1', 'sk3'], 4: ['sk3 im1', 'sk2 im2'], 5: ['zo1 sk2', 'zo1 im1 sk1'],
  6: ['zo1 im2', 'zo1 li1 sk1'], 7: ['zo1 li1 im1', 'zo2 sk1', 'li2 im2'], 8: ['zo2 li1', 'zo1 li2 im1'], 9: ['zo2 li2', 'zo1 li2 im2'],
  11: ['gh1 zo1 li1 im1', 'gh2 im2'], 12: ['gh2 zo1 li1', 'ga1 zo1 im2'], 13: ['ga1 gh2 li1', 'gh2 zo2 li1'], 14: ['ga1 gh2 li2', 'ga2 zo1 im2'], 15: ['ga2 gh2 li1'],
  16: ['ga2 gh2 li2', 'ga1 gh3 zo1 li1'], 17: ['ga2 gh2 zo1 li1', 'ga3 li2 im1'], 18: ['ga2 gh3 li2', 'ga3 zo2 li1'], 19: ['ga3 gh2 li2', 'ga2 gh3 zo1 li1'],
  21: ['go1 ga2 li2', 'va1 gh3 li1'], 22: ['go1 ga2 gh1 li1', 'va1 ga2 li2'], 23: ['go1 va1 ga2 li1', 'va2 gh2 li2'], 24: ['go1 va1 ga2 li2', 'go2 ga1 li2'], 25: ['go1 va2 ga2'],
  26: ['go2 va1 ga2 li1', 'va2 ga3 li2'], 27: ['go2 va2 li2', 'go1 va2 ga2 li2'], 28: ['go2 va2 ga2 li1', 'go1 va3 ga2 li1'], 29: ['go2 va2 ga2 li2', 'go2 va3 ga1 li2']};
function rollWave(wave) {
  if (isBoss(wave)) return [];
  const at = wave > 30 ? 20 + (wave % 10) : wave, opts = WAVES[at] ?? WAVES[29], pick = opts[Math.floor(R() * opts.length)].split(' ');
  return pick.flatMap(t => Array(Number(t.slice(2))).fill(FOE_ABBR[t.slice(0, 2)]));
}
const SQUAD_LVL = Math.round((COMMANDER.lvl + Object.values(SQUAD).reduce((x, h) => x + h.lvl, 0) / Object.keys(SQUAD).length) / 2);
const FOE_LV = {ref: QS.get('lvref') || 'cmd', from: Number(QS.get('lvfrom') ?? -3), per: Number(QS.get('lvper') || 0)};
const foeLevel = () => Math.max(1, (FOE_LV.ref === 'squad' ? SQUAD_LVL : COMMANDER.lvl) + FOE_LV.from + Math.floor(FOE_LV.per * (G.wave - 1)));
const REWARD = {xp: 24, judgeXp: 2, bossXp: 4, cmdShare: 0.5, bone: [2, 3], gearFrom: 99, gearChance: 0,
  judge: {treasured: 0.3}, boss: {10: {least: 1}, 20: {least: 2}, 30: {least: 2, mythic: 0.1, set: 0.08}}, treasuredOdd: 0.1};
const MATS = {dust: [1, 5], crystalEvery: 3, iron: 2, starmetal: 2, gemFrom: 10,
  cur: [['whetstone', 7], ['plating', 7], ['shiftrune', 7], ['chiselstone', 7], ['chancestone', 3], ['stormstone', 3], ['crownseal', 2], ['linkstone', 2]]};
const MAT_NAME = {zh: {stone: '石头', ore: '矿石', dust: '符尘', crystal: '灵晶', iron_ore: '铁矿石', starmetal_ore: '星铁矿', gem: '宝石', whetstone: '磨刀石', plating: '护甲片', shiftrune: '易符石', chiselstone: '凿孔石',
  chancestone: '机会石', stormstone: '乱流石', crownseal: '王冠印', linkstone: '链结石'}, en: {stone: 'Stone', ore: 'Ore', dust: 'Rune dust', crystal: 'Crystal', iron_ore: 'Iron ore', starmetal_ore: 'Starmetal', gem: 'Gem',
  whetstone: 'Whetstone', plating: 'Plating', shiftrune: 'Shiftrune', chiselstone: 'Chiselstone', chancestone: 'Chancestone', stormstone: 'Stormstone', crownseal: 'Crownseal', linkstone: 'Linkstone'}};
const MAT_COL = {dust: '#c8c0e0', crystal: '#8fd8ff', iron_ore: '#c8ccd4', starmetal_ore: '#b48cff', gem: '#7fd04a'};
const GEAR_SLOTS = {zh: {weapon: '武器', head: '头盔', chest: '胸甲', legs: '护腿', feet: '靴子'}, en: {weapon: 'weapon', head: 'helm', chest: 'chest', legs: 'legs', feet: 'boots'}};
const GRADE_NAME = {zh: ['普通', '符刻', '珍藏', '神话', '套装'], en: ['Plain', 'Runed', 'Treasured', 'Mythic', 'Set']};
const GEAR_COL = ['#c8ccd4', '#8fb4ff', '#ffd65a', '#ff8a5c', '#0ecb81'];
const isBoss = wave => wave % 10 === 0;
const WAVE_COIN = {P: PAID[0], base: Number(QS.get('cbase') || 0.5), fast: 0.2, fastSecs: 45, clean: 0.1, fail: 0.1, boss: [0.25, 4, 10], chest: [0.5, 15, 40], jackpot: 3};
const chanceInt = x => Math.floor(x) + (R() < x - Math.floor(x) ? 1 : 0);
function waveCoins(held) {
  const W = WAVE_COIN, secs = G.t - G.fightT0, down = G.downThisWave ?? 0;
  if (!held) return chanceInt(W.fail * W.P);
  let c = chanceInt(W.P * (W.base + W.fast * Math.max(0, 1 - secs / W.fastSecs) + W.clean * Math.max(0, 1 - down / 3)));
  const roll = ([p, lo, hi]) => (R() < p ? lo + Math.floor(R() * (hi - lo + 1)) : 0);
  if (isBoss(G.wave)) c += roll(G.wave >= ENDLESS.from ? W.chest : W.boss);
  return c;
}
const AP = {per: 6.5, max: 300, regenSecs: 20, off: BENCH || (LOCK && !NET) || QS.get('ap') === 'off'};
const SPOILS = {
  kills: {normal: 1, judge: 2, boss: 4},
  drops: {skeleton: {bone: [1, 3], iron_ore: [0, 1]}, zombie: {bone: [0, 2], herb: [0, 1]}, imp: {bone: [0, 1], iron_ore: [0, 1]}, lich: {bone: [2, 4], starmetal_ore: [0, 1]},
    ghost: {bone: [1, 2], starmetal_ore: [0, 1]}, vampire: {bone: [1, 3], starmetal_ore: [0, 2]}, gargoyle: {stone: [3, 7], starmetal_ore: [0, 2]}, golem: {stone: [2, 5], ore: [0, 2]}},
  cur: {normal: 0.045, elite: 0.3, boss: 1}, gem: {normal: 0.03, elite: 0.15, boss: 1},
  beastFrom: [1, 7, 19, 33, 47],
  beastRate: [[0.20, 0.01, 1 / 2000], [0.25, 0.015, 1 / 2000], [0.30, 0.02, 1 / 1500], [0.35, 0.03, 1 / 1000], [0.40, 0.04, 1 / 800]],
  classMat: {p: 0.08, half: 12},
  gear: {
    normal: {chance: 0.135, w: [55, 32, 11, 2], wild: true, set: 0},
    judge: {chance: 0.25, w: [30, 45, 20, 5], set: 0.12},
    boss: {chance: 0.5, w: [0, 40, 45, 15], least: 2, set: 0.5}},
  cut: {treasured: 0.7, mythic: 0.9}, mythicFrom: 10,
  hiHalf: 3,
};
let RS = (() => { let s = 7331 + Number(QS.get('seed') || 0) * 104729; return () => ((s = (s * 48271) % 2147483647) / 2147483647); })();
const pickW = list => { let at = RS() * list.reduce((x, [wt]) => x + wt, 0); return list.find(([wt]) => (at -= wt) < 0)[1]; };
const anyOf = list => list[Math.floor(RS() * list.length)];
const BEAST = {skeleton: ['skull', 'cursed_skull', {zh: '骨刺盾', en: 'Ribcage Shield'}], imp: ['imp_horn', 'ember_core', {zh: '怒焰劈斧', en: 'Imp\'s Fury Cleaver'}],
  zombie: ['rotten_flesh', 'unrotting_heart', {zh: '缝尸护腿', en: 'Stitched Greaves'}], lich: ['frost_dust', 'phylactery_shard', {zh: '命匣护符', en: 'Phylactery Charm'}],
  ghost: ['ectoplasm', 'soul_wick', {zh: '幽魂面纱', en: 'Wraithveil Helm'}], gargoyle: ['gargoyle_wing', 'watcher_eye', {zh: '石像鬼塔盾', en: 'Gargoyle Bulwark'}],
  vampire: ['vampire_fang', 'bloodmoon_stone', {zh: '血月之刃', en: 'Bloodmoon Blade'}], golem: ['golem_shard', 'golem_heart', {zh: '魔像镐', en: 'Golemcore Pick'}]};
const ROLE_MAT = {woodcutter: 'ancient_wood', miner: 'mithril', hunter: 'rare_hide', farmer: 'spirit_grain'};
const CLASS_MATS = Object.values(ROLE_MAT);
const POTIONS = ['potion_restore_lesser', 'potion_might_lesser', 'potion_ward_lesser', 'potion_fortune_lesser'];
const ESSENCES = ['essence_fury', 'essence_hawk', 'essence_bear', 'essence_iron', 'essence_magpie', 'essence_sage'];
const RECIPES = ['recipe_stew', 'recipe_skewer', 'recipe_meat_pie', 'recipe_bone_broth', 'recipe_tusk_broth', 'recipe_antler_soup', 'recipe_gel_bandage'];
const GEMS = ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst'];
const GOODS_NAME = {
  zh: {hide: '兽皮', meat: '肉', bone: '骨头', herb: '草药', bandage: '绷带', roast: '烤肉', feast: '猎人盛宴', ancient_wood: '古木', mithril: '秘银', rare_hide: '珍兽皮', spirit_grain: '灵谷',
    skull: '头骨', cursed_skull: '诅咒头骨', imp_horn: '小鬼角', ember_core: '烬火核', rotten_flesh: '腐肉', unrotting_heart: '不腐之心', frost_dust: '霜骨粉', phylactery_shard: '命匣碎片',
    ectoplasm: '灵质', soul_wick: '幽魂灯芯', gargoyle_wing: '石像鬼翼片', watcher_eye: '守望之眼', vampire_fang: '吸血鬼尖牙', bloodmoon_stone: '血月石', golem_shard: '魔像碎岩', golem_heart: '魔像之心',
    potion_restore_lesser: '淡回春药', potion_might_lesser: '淡力量药', potion_ward_lesser: '淡坚韧药', potion_fortune_lesser: '淡寻宝药',
    essence_fury: '怒火精华', essence_hawk: '鹰眼精华', essence_bear: '巨熊精华', essence_iron: '铁壁精华', essence_magpie: '喜鹊精华', essence_sage: '智者精华',
    recipe_stew: '配方·炖肉', recipe_skewer: '配方·烤肉串', recipe_meat_pie: '配方·肉馅饼', recipe_bone_broth: '配方·骨头浓汤', recipe_tusk_broth: '配方·獠牙骨汤', recipe_antler_soup: '配方·鹿茸汤', recipe_gel_bandage: '配方·凝胶绷带',
    abyss_invite: '深渊远征邀请函', fog: '迷雾秘境邀请函 Lv.{n}', gem: {ruby: '红宝石', sapphire: '蓝宝石', emerald: '祖母绿', topaz: '黄玉', amethyst: '紫水晶'}, gemLv: '{g} {n} 级'},
  en: {hide: 'Hide', meat: 'Meat', bone: 'Bone', herb: 'Herb', bandage: 'Bandage', roast: 'Roast', feast: 'Hunter\'s feast', ancient_wood: 'Ancient wood', mithril: 'Mithril', rare_hide: 'Rare hide', spirit_grain: 'Spirit grain',
    skull: 'Skull', cursed_skull: 'Cursed skull', imp_horn: 'Imp horn', ember_core: 'Ember core', rotten_flesh: 'Rotten flesh', unrotting_heart: 'Unrotting heart', frost_dust: 'Frost bone dust', phylactery_shard: 'Phylactery shard',
    ectoplasm: 'Ectoplasm', soul_wick: 'Soul wick', gargoyle_wing: 'Gargoyle wing', watcher_eye: 'Watcher\'s eye', vampire_fang: 'Vampire fang', bloodmoon_stone: 'Bloodmoon stone', golem_shard: 'Golem shard', golem_heart: 'Golem heart',
    potion_restore_lesser: 'Lesser restoring draught', potion_might_lesser: 'Lesser draught of might', potion_ward_lesser: 'Lesser draught of warding', potion_fortune_lesser: 'Lesser draught of fortune',
    essence_fury: 'Essence of fury', essence_hawk: 'Essence of the hawk', essence_bear: 'Essence of the bear', essence_iron: 'Essence of iron', essence_magpie: 'Essence of the magpie', essence_sage: 'Essence of the sage',
    recipe_stew: 'Recipe: stew', recipe_skewer: 'Recipe: skewer', recipe_meat_pie: 'Recipe: meat pie', recipe_bone_broth: 'Recipe: bone broth', recipe_tusk_broth: 'Recipe: tusk broth', recipe_antler_soup: 'Recipe: antler soup', recipe_gel_bandage: 'Recipe: gel bandage',
    abyss_invite: 'Abyss invitation', fog: 'Fog Reach invitation Lv.{n}', gem: {ruby: 'Ruby', sapphire: 'Sapphire', emerald: 'Emerald', topaz: 'Topaz', amethyst: 'Amethyst'}, gemLv: '{g} {n}'}};
const goodsName = k => { const N = GOODS_NAME[lang];
  if (k.startsWith('gem_')) { const [, g, n] = k.split('_'); return N.gemLv.replace('{g}', N.gem[g]).replace('{n}', n); }
  if (k.startsWith('fog_invite_')) return N.fog.replace('{n}', k.slice(11));
  return N[k] ?? MAT_NAME[lang][k] ?? k; };
const goodsKind = k => CLASS_MATS.includes(k) ? 'cmat' : Object.values(BEAST).some(b => b[0] === k) ? 'part' : Object.values(BEAST).some(b => b[1] === k) ? 'rare'
  : POTIONS.includes(k) ? 'potion' : ESSENCES.includes(k) ? 'essence' : k.startsWith('gem_') ? 'gem' : k.endsWith('invite') || k.startsWith('fog_invite') ? 'invite' : 'other';
const KIND_COL = {cmat: '#f0b46a', part: '#d6b88a', rare: '#ff9a6a', potion: '#8fd8ff', essence: '#c9a8ff', gem: '#7fd04a', invite: '#ffe066', other: '#c8c0e0'};
const DAY_KEY = `rw-day${QS.get('prof') ? `-${QS.get('prof')}` : ''}`, today = () => new Date().toISOString().slice(0, 10);
const DAY = (() => { if (BENCH || LOCK) return env.input?.day ?? {d: today(), hi: 0, mats: {}}; try { const v = JSON.parse(localStorage.getItem(DAY_KEY) || 'null'); if (v?.d === today()) return v; } catch {} return {d: today(), hi: 0, mats: {}}; })();
const saveDay = () => { if (BENCH || LOCK) return; try { localStorage.setItem(DAY_KEY, JSON.stringify(DAY)); } catch {} };
const AP_KEY = `rw-ap${QS.get('prof') ? `-${QS.get('prof')}` : ''}`;
const APS = (() => { try { const v = JSON.parse(localStorage.getItem(AP_KEY) || 'null'); if (v && typeof v.ap === 'number') return v; } catch {} return {ap: AP.max, at: Date.now()}; })();
const apNow = () => AP.off ? AP.max : NET ? (G.apNow ?? 0) : Math.min(AP.max, APS.ap + (Date.now() - APS.at) / 1000 / AP.regenSecs);
const apWait = () => Math.max(0, Math.ceil((AP.per - apNow()) * AP.regenSecs));
function spendAp() { if (NET) { if ((G.apNow ?? 0) < AP.per) return false; G.apNow -= AP.per; G.apUsed = (G.apUsed ?? 0) + AP.per; return true; } G.apUsed = (G.apUsed ?? 0) + AP.per; if (AP.off) return true; const a = apNow(); if (a < AP.per) return false; APS.ap = a - AP.per; APS.at = Date.now(); try { localStorage.setItem(AP_KEY, JSON.stringify(APS)); } catch {} return true; }
const ringOf = L => SPOILS.beastFrom.filter(l => L >= l).length - 1;
function rollGear(kind, L, grade = null) {
  const T = SPOILS.gear[kind];
  if (grade == null) {
    if (RS() >= T.chance) return null;
    const w = [...T.w], C = SPOILS.cut;
    if (L < SPOILS.mythicFrom) { w[2] += w[3]; w[3] = 0; }
    if (T.wild) { w[2] *= Math.min(1, L / 20); w[3] *= Math.min(1, L / 30); }
    w[1] += w[2] * (1 - C.treasured) + w[3] * (1 - C.mythic); w[2] *= C.treasured; w[3] *= C.mythic;
    let at = RS() * w.reduce((a, b) => a + b, 0); grade = 0; for (let i = 0; i < 4; i++) { if (at < w[i]) { grade = i; break; } at -= w[i]; }
    grade = Math.max(grade, T.least ?? 0);
    if (grade >= 2 && RS() < T.set) grade = 4;
  }
  if (grade === 3 && L < SPOILS.mythicFrom) grade = 2;
  if (grade >= 2 && RS() >= fpow(0.5, DAY.hi / SPOILS.hiHalf)) grade = 1;
  if (grade >= 2) { DAY.hi++; saveDay(); }
  return {grade, slot: anyOf(Object.keys(GEAR_SLOTS.en)), lvl: L};
}
const addGoods = (bag, k, n = 1) => { bag[k] = (bag[k] ?? 0) + n; };
function bankWave() {
  const L = foeLevel(), pot = REWARD.xp * L * (isBoss(G.wave) ? REWARD.bossXp : isJudge(G.wave) ? REWARD.judgeXp : 1), heroes = new Set(G.units.map(u => u.k)).size;
  const R0 = G.runBank ??= {xp: 0, heroXp: 0, gear: [], goods: {}, kinds: []};
  R0.xp += Math.round(heroes ? pot * REWARD.cmdShare : pot); R0.heroXp += heroes ? Math.round(pot * (1 - REWARD.cmdShare) / heroes) : 0;
  const kind = isBoss(G.wave) ? 'boss' : isJudge(G.wave) ? 'judge' : 'normal', kills = SPOILS.kills[kind];
  const foes = isBoss(G.wave) ? [BOSSES[(G.wave / 10 - 1) % BOSSES.length].kind] : (G.waveList?.length ? G.waveList : ['skeleton']);
  for (const f of foes) if (!R0.kinds.includes(f)) R0.kinds.push(f);
  const [pp, pr, pc] = SPOILS.beastRate[ringOf(L)];
  for (let i = 0; i < kills; i++) {
    const f = anyOf(foes), src = kind === 'normal' ? 'normal' : kind === 'boss' && i === 0 ? 'boss' : 'elite';
    for (const [k, [lo, hi]] of Object.entries(SPOILS.drops[f] ?? SPOILS.drops.skeleton)) { const n = lo + Math.floor(RS() * (hi - lo + 1)); for (let j = 0; j < n; j++) addGoods(R0.goods, k); }
    if (RS() < SPOILS.cur[src]) addGoods(R0.goods, pickW(MATS.cur.map(([c, wt]) => [wt, c])));
    if (RS() < SPOILS.gem[src]) addGoods(R0.goods, `gem_${anyOf(GEMS)}_${Math.min(5, 1 + Math.floor(L / 18) + (src === 'elite' ? 1 : src === 'boss' ? 2 : 0) + (RS() < 0.15 ? 1 : 0))}`);
    const b = BEAST[f] ?? BEAST.skeleton;
    if (RS() < pp) addGoods(R0.goods, b[0]);
    if (RS() < pr) addGoods(R0.goods, b[1]);
    if (RS() < pc) R0.gear.push({grade: 1, beast: b[2], kind: BEAST[f] ? f : 'skeleton', slot: 'beast', lvl: L});
  }
  for (const role of new Set(onField().map(u => u.h.role))) {
    if (role === 'lord' || role === 'guard') continue;
    const k = ROLE_MAT[role] ?? anyOf(CLASS_MATS), got = DAY.mats[k] ?? 0;
    if (RS() < SPOILS.classMat.p * fpow(0.5, got / SPOILS.classMat.half)) { addGoods(R0.goods, k); DAY.mats[k] = got + 1; saveDay(); }
  }
  const piece = rollGear(kind, L); if (piece) R0.gear.push(piece);
}
const POOLS = [
  [[19.5, ['g', 'bandage', 2]], [19.5, ['g', 'roast', 2]], [14.6, ['g', 'herb', 4]], [19.5, ['g', 'dust', 4]], [13, ['part', 1]], [3.2, ['recipe', 1]], [5.4, ['g', 'herb', 2]], [5.4, ['g', 'dust', 2]]],
  [[21.7, ['cmat', 1]], [26, ['part', 1]], [6.5, ['potion', 1]], [4.3, ['g', 'feast', 1]], [6.5, ['gem', 1, 1]], [6.5, ['gear', 1]], [14.2, ['g', 'roast', 2]], [14.2, ['g', 'bandage', 2]]],
  [[21.7, ['cmat', 2]], [6.5, ['rare', 1]], [29.4, ['potion', 1]], [13, ['cur', 1]], [4.3, ['gem', 2, 1]], [7.4, ['gear', 2]], [0.9, ['gear', 3]], [0.4, ['beast']], [16.4, ['g', 'feast', 1]]],
  [[24.4, ['cmat', 2]], [9.8, ['rare', 1]], [3.9, ['essence', 1]], [11.7, ['g', 'starmetal_ore', 1]], [3.2, ['gem', 3, 1]], [5.5, ['gear', 2]], [1.3, ['fog']], [1, ['gear', 3]], [0.3, ['gear', 4]], [0.3, ['beast']], [19.3, ['g', 'feast', 1]], [19.3, ['potion', 1]]],
  [[21.7, ['cmat', 3]], [14.6, ['rare', 1]], [9.8, ['essence', 1]], [8.1, ['g', 'starmetal_ore', 2]], [6.5, ['gem', 3, 1]], [4.5, ['gear', 2]], [1.6, ['fog']], [1.3, ['gear', 3]], [0.3, ['gear', 4]], [0.3, ['beast']], [15.7, ['g', 'feast', 2]], [15.7, ['potion', 1]]],
  [[21.7, ['cmat', 3]], [15.6, ['rare', 1]], [11.7, ['essence', 1]], [10.4, ['g', 'starmetal_ore', 2]], [2.6, ['gem', 4, 1]], [2.6, ['gear', 2]], [1.3, ['abyss']], [1.6, ['gear', 3]], [0.5, ['gear', 4]], [0.5, ['beast']], [15.8, ['g', 'feast', 2]], [15.8, ['potion', 2]]]];
const DRAWS = [2, 3, 3, 4, 4, 5];
const SURE_GEAR = [0, 1, 2, 2, 2, 2];
function rollPrize(tier, real = false) {
  const [kind, a, b] = pickW(POOLS[tier]), L = foeLevel(), kinds = G.runBank?.kinds?.length ? G.runBank.kinds : ['skeleton'];
  const roles = [...new Set(G.units.map(u => u.h?.role).filter(r => r && r !== 'lord'))];
  switch (kind) {
    case 'g': return {mat: [a, b]};
    case 'cmat': return {mat: [roles.length ? ROLE_MAT[anyOf(roles)] ?? anyOf(CLASS_MATS) : anyOf(CLASS_MATS), a]};
    case 'part': return {mat: [(BEAST[anyOf(kinds)] ?? BEAST.skeleton)[0], a]};
    case 'rare': return {mat: [(BEAST[anyOf(kinds)] ?? BEAST.skeleton)[1], a]};
    case 'potion': return {mat: [anyOf(POTIONS), a]};
    case 'essence': return {mat: [anyOf(ESSENCES), a]};
    case 'recipe': return {mat: [anyOf(RECIPES), a]};
    case 'cur': return {mat: [pickW(MATS.cur.map(([c, wt]) => [wt, c])), a]};
    case 'gem': return {mat: [`gem_${anyOf(GEMS)}_${a}`, b]};
    case 'fog': return {mat: [`fog_invite_${Math.max(1, L)}`, 1]};
    case 'abyss': return {mat: ['abyss_invite', 1]};
    case 'beast': { const k = anyOf(kinds); return {gear: {grade: 1, beast: (BEAST[k] ?? BEAST.skeleton)[2], kind: BEAST[k] ? k : 'skeleton', slot: 'beast', lvl: L}}; }
    default: return real ? {gear: rollGear('boss', L, a)} : {gear: {grade: a, slot: anyOf(Object.keys(GEAR_SLOTS.en)), lvl: L}};
  }
}
const gearText = g => g.beast ? `${w('beastW')} · ${g.beast[lang]}` : `${GRADE_NAME[lang][g.grade]} · ${GEAR_SLOTS[lang][g.slot]}`;
const prizeText = P => (P.gear ? gearText(P.gear) : `${goodsName(P.mat[0])} ×${P.mat[1]}`) + (P.sure ? ` · ${w('sureW')}` : '');
const poolNow = () => Math.min(POOLS.length - 1, Math.floor(Math.max(0, G.wave - 1) / 10));
function poolLines(tier) {
  const P = POOLS[tier], tot = P.reduce((a, [wt]) => a + wt, 0);
  const one = ([kind, a, b]) => {
    switch (kind) {
      case 'g': return [`${goodsName(a)} ×${b}`, KIND_COL[goodsKind(a)]];
      case 'cmat': return [`${w('kCmat')} ×${a}`, KIND_COL.cmat];
      case 'part': return [`${w('kPart')} ×${a}`, KIND_COL.part];
      case 'rare': return [`${w('kRare')} ×${a}`, KIND_COL.rare];
      case 'potion': return [`${w('kPotion')} ×${a}`, KIND_COL.potion];
      case 'essence': return [`${w('kEssence')} ×${a}`, KIND_COL.essence];
      case 'recipe': return [`${w('kRecipe')} ×${a}`, KIND_COL.other];
      case 'cur': return [`${w('kCur')} ×${a}`, KIND_COL.other];
      case 'gem': return [`${w('kGem', {n: a})} ×${b}`, KIND_COL.gem];
      case 'fog': return [w('kFog'), KIND_COL.invite];
      case 'abyss': return [w('kAbyss'), KIND_COL.invite];
      case 'beast': return [w('beastW'), '#ff9a6a'];
      default: return [`${GRADE_NAME[lang][a]} · ${lang === 'zh' ? '装备' : 'gear'}`, GEAR_COL[a]];
    }
  };
  return [...P].sort((x, y) => y[0] - x[0]).map(([wt, pz]) => { const [t, c] = one(pz), pc = wt / tot * 100; return [`${t}  ${pc < 1 ? '<1' : Math.round(pc)}%`, c]; });
}
const prizeRank = P => P.gear ? (P.gear.beast ? 1 : Math.min(3, P.gear.grade)) : ['rare', 'invite', 'gem', 'essence'].includes(goodsKind(P.mat[0])) ? 1 : 0;
const prizeCol = P => P.gear ? (P.gear.beast ? '#ff9a6a' : GEAR_COL[P.gear.grade]) : MAT_COL[P.mat[0]] ?? KIND_COL[goodsKind(P.mat[0])];
function spoilsSum(bank) {
  const gear = bank.gear ?? [], goods = Object.entries(bank.goods ?? {}), n = kind => goods.filter(([k]) => goodsKind(k) === kind).reduce((a, [, v]) => a + v, 0);
  const best = gear.reduce((m, x) => Math.max(m, x.beast ? 1.5 : x.grade), -1), cm = n('cmat'), pt = n('part') + n('rare'), other = goods.reduce((a, [, v]) => a + v, 0) - cm - pt;
  const row = [...(gear.length ? [[w('spGear', {n: gear.length}), best === 1.5 ? '#ff9a6a' : GEAR_COL[Math.floor(best)]]] : []), ...(cm ? [[w('spCmat', {n: cm}), KIND_COL.cmat]] : []),
    ...(pt ? [[w('spPart', {n: pt}), KIND_COL.part]] : []), ...(other ? [[w('spOther', {n: other}), KIND_COL.other]] : [])];
  const byG = {}; for (const x of gear) { const t = x.beast ? gearText(x) : GRADE_NAME[lang][x.grade]; byG[t] = byG[t] ?? {n: 0, col: x.beast ? '#ff9a6a' : GEAR_COL[x.grade], g: x.beast ? 1.5 : x.grade}; byG[t].n++; }
  const order = ['cmat', 'rare', 'part', 'gem', 'essence', 'potion', 'invite', 'other'];
  const lines = [...Object.entries(byG).sort((a, b) => b[1].g - a[1].g).map(([t, v]) => [`${t} ×${v.n}`, v.col]),
    ...goods.sort((a, b) => order.indexOf(goodsKind(a[0])) - order.indexOf(goodsKind(b[0])) || b[1] - a[1]).map(([k, v]) => [`${goodsName(k)} ×${v}`, KIND_COL[goodsKind(k)]])];
  return {row, lines};
}
function endRun() {
  const held = Math.max(0, G.wave - 1), tier = Math.min(POOLS.length - 1, Math.floor(held / 10)), n = DRAWS[tier];
  const prizes = Array.from({length: n}, () => rollPrize(tier, true));
  if (!prizes.some(pz => pz.gear)) prizes[n - 1] = {gear: rollGear('boss', foeLevel(), SURE_GEAR[tier]), sure: true};
  const strips = prizes.map((pz, k) => [...Array.from({length: k ? 9 : 14}, () => rollPrize(Math.min(POOLS.length - 1, tier + (RS() < 0.3 ? 1 : 0)))), pz]);
  const score = pz => prizeRank(pz) * 2 + (pz.gear ? 1 : 0), best = prizes.reduce((m, pz) => score(pz) > score(m) ? pz : m, prizes[0]);
  const bank = G.runBank ?? {xp: 0, heroXp: 0, gear: [], goods: {}, kinds: []};
  return {held, tier, prize: best, prizes, strips, n, bank: {...bank, gear: [...bank.gear], goods: {...bank.goods}}, reveal: G.t + 0.7, doneAt: G.t + 0.7 + REVEAL.dur + (n - 1) * REVEAL.next};
}
const JUDGE = {swift: {sp: 1.4}, armored: {hp: 1.5}, rage: {atk: 1.3}, volley: {liches: 3}, sudden: {}};
const isJudge = wave => wave % 10 === 5;
const isSudden = wave => isJudge(wave) || isBoss(wave);
const SUDDEN = {wipeSecs: 2.5, judgeDelay: 3};
function fight() {
  if (G.phase !== 'prep') return;
  if (!spendAp()) { SND.denied(); return; }
  if (G.grid) collect();
  G.phase = 'fight'; G.fightT0 = G.t; G.gateAtFight = G.gate; tutEvent('fight');
  if (isBoss(G.wave)) SND.bossWave(); else if (isJudge(G.wave)) SND.judgement(); else SND.horn();
  const past = Math.max(0, G.wave - (ENDLESS.from - 1));
  const lv = foeLevel(), C = creature(lv), hm = C.hp * DUNGEON.hp * endlessMul('hp', past), am = C.atk * DUNGEON.atk * endlessMul('atk', past), J = G.judge ? JUDGE[G.judge] : {};
  G.wipeT = null; G.breached = false;
  G.lent = null;
  if (relicLv('r_crate')) { const pool = Object.keys(RELIC_LV).filter(k => !['r_gate', 'r_flag', 'r_crate'].includes(k) && !ownedLv(k)); if (pool.length) { G.lent = pool[Math.floor(R() * pool.length)]; toast(`${lang === 'zh' ? '借用' : 'Lent'} · ${SHOP_ITEMS[G.lent].name[lang]}`, FX0 + FW / 2, FY0 + 60, '#ffd65a'); } }
  refreshUnits();
  G.gateShield = bondV('builder'); G.revived = false; G.downThisWave = 0; G.hornUsed = false; G.hornT = 0;
  G.barricade = relicLv('r_barricade') ? {until: G.t + relicV('r_barricade')} : null;
  G.boar = relicLv('r_boar') ? {x: 290, y: 216, t0: G.t + 0.8, b: new Beast('hog'), hit: new Set()} : null;
  for (const u of G.units) { u.shot = false; u.kills = 0; u.blows = 0; u.stunT = 0; u.shelterT = 0; u.dmgW = 0; u.pos = [...slotPos(u.slot)]; u.foe = null; }
  if (isBoss(G.wave)) {
    const B = BOSSES[(G.wave / 10 - 1) % BOSSES.length], b = new Beast(B.kind, true), hp = Math.round(B.hp * BOSS_K.hp * hm);
    G.whistleDue = true;
    G.foes.push({kind: B.kind, b, x: FX0 + FW * 0.86, y: 216, row: 1, hp, max: hp, atk: Math.round(B.atk * BOSS_K.atk * am), def: C.def, sp: B.sp, skill: null, shield: 0, lv: lv + 2, cd: 1.5, alive: true, busy: 0, boss: B, skills: B.skills, t: {}});
  }
  const list = G.waveList ?? rollWave(G.wave); G.spawnQ = [];
  for (const kind of list.concat(Array(J.liches ?? 0).fill('lich'))) {
    const [hk, ak, sp0, skill] = FOE[kind], y = 176 + Math.round(R() * 80), row = Math.max(0, Math.min(2, Math.round((y - 178) / 38))), hp = Math.round(hk * hm * (J.hp ?? 1));
    G.spawnQ.push({kind, b: new Beast(kind), x: FX0 + FW * (0.78 + R() * 0.14), y, row, hp, max: hp, atk: Math.round(ak * am * (J.atk ?? 1)), def: C.def, sp: sp0 * (J.sp ?? 1), skill, shield: skill === 'shield' ? 1 : 0, lv, cd: 1 + R(), alive: true, busy: 0});
  }
  G.spawnAt = G.t + (isJudge(G.wave) ? SUDDEN.judgeDelay : 0.3);
  G.foes.sort((a, b2) => a.y - b2.y);
}
const IMP_HEAD = {W: 46, H: 44}, impCache = new Map();
function impFace(mood, blink) {
  const key = `${mood}|${blink}`; if (impCache.has(key)) return impCache.get(key);
  const cv = canvas(IMP_HEAD.W, IMP_HEAD.H), c = cv.getContext('2d'), P = (x, y, col, w2 = 1, h2 = 1) => px(c, x, y, col, w2, h2);
  const ST = ['#2e2640', '#3e3552', '#5d5078', '#8070a0', '#a898c8'], BONE = ['#8a7a5c', '#b8a888', '#e8dcc0'], cx = 23;
  for (const side of [-1, 1]) { const H = (dx, y, col) => P(cx + side * dx - (side < 0 ? 1 : 0), y, col);
    [[14, 12], [15, 11], [16, 10], [16, 9], [17, 8], [17, 7], [17, 6], [16, 5]].forEach(([dx, y], i) => { H(dx, y, BONE[i < 3 ? 1 : 2]); H(dx + 1, y, BONE[i < 2 ? 0 : 1]); H(dx - 1, y + 1, BONE[0]); }); }
  const HW = {8: 12, 9: 15, 10: 17, 11: 18, 36: 17, 37: 16, 38: 14, 39: 11};
  for (let y = 8; y <= 39; y++) { const hw = HW[y] ?? 19;
    for (let x = cx - hw; x < cx + hw; x++) { const rel = (x - (cx - hw)) / (hw * 2);
      P(x, y, rel < 0.12 ? ST[1] : y > 34 ? ST[1] : rel > 0.72 && y < 18 ? ST[3] : ST[2]); } }
  P(cx + 6, 10, ST[4], 7, 1); P(cx + 9, 11, ST[4], 5, 1);
  P(cx - 15, 19, ST[1], 30, 1);
  P(cx - 2, 12, '#e0b040', 4, 1); P(cx - 3, 13, '#e0b040', 1, 4); P(cx + 2, 13, '#e0b040', 1, 4); P(cx - 2, 17, '#e0b040', 4, 1);
  P(cx - 2, 13, '#4fc3e8', 4, 4); P(cx - 1, 13, '#bff0ff', 1, 2); P(cx + 1, 16, '#2a8ab8', 1, 1);
  const eye = ex => {
    if (mood === 'laugh') { for (const [dx, dy] of [[-3, 1], [-2, 0], [-1, -1], [0, -1], [1, -1], [2, 0], [3, 1]]) P(ex + dx, 25 + dy, '#ffd65a'); return; }
    if (mood === 'hurt') { const d = ex < cx ? 1 : -1; for (let i = 0; i < 4; i++) { P(ex - d * 2 + d * i, 22 + i, '#f6465d'); P(ex - d * 2 + d * i, 28 - i, '#f6465d'); } return; }
    if (blink) { P(ex - 3, 25, ST[0], 7, 1); return; }
    P(ex - 2, 21, ST[0], 5, 1); P(ex - 3, 22, ST[0], 7, 6); P(ex - 2, 28, ST[0], 5, 1);
    P(ex - 2, 22, '#ffd65a', 5, 6); P(ex - 3, 23, '#ffd65a', 7, 4); P(ex - 2, 22, '#fff6c4', 2, 2);
    P(ex, 24, '#3a1a08', 2, 3); P(ex + 1, 24, '#6a3a10');
  };
  eye(cx - 9); eye(cx + 8);
  if (mood === 'laugh') { P(cx - 8, 30, ST[0], 16, 6); P(cx - 7, 30, '#f4efe0', 14, 1); for (let x = cx - 6; x < cx + 6; x += 3) P(x, 30, ST[0]); P(cx - 4, 33, '#c8203a', 8, 2); P(cx - 2, 33, '#f6465d', 3, 1); }
  else if (mood === 'hurt') { for (let i = 0; i < 14; i++) P(cx - 7 + i, 32 + (i % 4 < 2 ? 0 : 1), ST[0]); }
  else { P(cx - 7, 32, ST[0], 14, 1); P(cx - 8, 31, ST[0]); P(cx + 7, 31, ST[0]); P(cx - 4, 33, '#f4efe0', 1, 2); P(cx + 3, 33, '#f4efe0', 1, 2); }
  const img = c.getImageData(0, 0, IMP_HEAD.W, IMP_HEAD.H), d = img.data, out = new Uint8ClampedArray(d), at = (x, y) => (x < 0 || y < 0 || x >= IMP_HEAD.W || y >= IMP_HEAD.H ? 0 : d[(y * IMP_HEAD.W + x) * 4 + 3]);
  for (let y = 0; y < IMP_HEAD.H; y++) for (let x = 0; x < IMP_HEAD.W; x++) { if (at(x, y)) continue; if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { const i = (y * IMP_HEAD.W + x) * 4; out[i] = 0x14; out[i + 1] = 0x0a; out[i + 2] = 0x10; out[i + 3] = 255; } }
  c.putImageData(new ImageData(out, IMP_HEAD.W, IMP_HEAD.H), 0, 0);
  impCache.set(key, cv); return cv;
}
function drawHead() {
  const F = G.face ?? {mood: 'idle', t0: 0}, age = G.t - F.t0, mood = age < (F.mood === 'laugh' ? 1.4 : 0.8) ? F.mood : 'idle';
  const cx = CAB.x + CAB.w / 2, bob = mood === 'laugh' ? Math.round(Math.sin(G.t * 18)) : 0, shake = mood === 'hurt' ? Math.round(Math.sin(G.t * 50) * 2) : 0;
  const x0 = Math.round(cx - IMP_HEAD.W / 2) + shake, y0 = 3 + bob, blink = mood === 'idle' && (G.t % 4) < 0.12;
  g.drawImage(impFace(mood, blink), x0, y0);
}
function drawWindows() {
  if (!G.win) return;
  const I = IMP, wd = 172, x = FX0 + FW - wd - 6, y = FY0 + 34, rows = G.win === 'bond' ? Object.keys(BOND) : null;
  const items = G.win === 'dps' ? [...G.units.map(u => [u.h.name[lang], u.dmgW ?? 0, u.k])].filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]) : [];
  const ht = 22 + (rows ? rows.length * 24 : Math.max(1, items.length) * 16) + 6;
  px(g, x - 1, y - 1, I.ink, wd + 2, ht + 2); px(g, x, y, I.edge, wd, ht); px(g, x + 1, y + 1, I.fill, wd - 2, ht - 2);
  px(g, x + 3, y + 3, I.plate, wd - 6, 14);
  say(w(G.win === 'bond' ? 'bondWin' : 'dpsWin'), x + wd / 2, y + 10, {size: 8, col: I.text, align: 'center', base: 'middle'});
  if (rows) rows.forEach((role, i) => {
    const ry = y + 22 + i * 24, n = onField().filter(u => u.h.role === role).length, t = bondTier(role);
    px(g, x + 4, ry, I.ink, wd - 8, 21); px(g, x + 5, ry + 1, t ? '#3a3020' : I.slot, wd - 10, 19);
    g.globalAlpha = t ? 1 : 0.5; drawArt(g, emblems[`role_${role}`], x + 7, ry + 3, 1); g.globalAlpha = 1;
    say(`${WORDS[lang].roles[role]}  ${n}`, x + 28, ry + 6, {size: 8, col: t ? '#ffe066' : I.text, base: 'middle'});
    say(BOND_D[role][lang], x + 28, ry + 15, {size: 8, col: t ? '#e6dcef' : I.dim, base: 'middle'});
    for (let j = 0; j < 2; j++) px(g, x + wd - 22 + j * 8, ry + 4, t > j ? '#ffd65a' : I.plate, 6, 6);
  });
  else if (!items.length) say(w('noDmg'), x + wd / 2, y + 30, {size: 8, col: I.dim, align: 'center', base: 'middle'});
  else { const top = items[0][1]; items.forEach(([nm, d, kk], i) => { const ry = y + 22 + i * 16;
    if (kk) g.drawImage(tiles[kk], 6, 4, 40, 44, x + 5, ry, 12, 13); px(g, x + 20, ry + 2, I.plate, wd - 26, 10); px(g, x + 20, ry + 2, '#8a5a6e', Math.round((wd - 26) * d / top), 10);
    say(nm, x + 23, ry + 7, {size: 8, col: I.text, base: 'middle'}); say(d.toLocaleString('en'), x + wd - 8, ry + 7, {size: 8, col: '#ffe066', align: 'right', base: 'middle'}); }); }
  region(x, y, wd, ht, () => { G.win = null; });
}
function setFace(mood) { G.face = {mood, t0: G.t}; }
function drawBand() {
  const y = BAND.y + 1;
  { const x = FX0 + 6; px(g, x, y, INK, 22, 3); px(g, x + 1, y + 1, PAL.wood[3], 20, 1); px(g, x + 2, y + 3, INK, 18, 15); px(g, x + 3, y + 3, PAL.parch[4], 16, 14); px(g, x, y + 17, INK, 22, 3); px(g, x + 1, y + 18, PAL.wood[3], 20, 1);
    say(G.coreIn, x + 11, y + 10, {size: 8, col: '#3a2418', align: 'center', base: 'middle', shadow: null}); region(x, y, 22, 20, null, {tip: 'core'}); }
  { const x = FX0 + 32, used = usedPlaces(), cap = capOf(), over = used > cap;
    const HELM = ['..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx', 'xx.x.x.xx', 'xx.....xx', '.x.....x.'];
    px(g, x, y, INK, 46, 20); px(g, x + 1, y + 1, over ? (Math.sin(G.t * 2.2 * Math.PI * 2) > 0 ? '#7a1424' : '#3a0a14') : '#2c2434', 44, 18);
    HELM.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') px(g, x + 4 + i, y + 7 + j, j < 2 ? '#c8ccd4' : '#8d949c'); }));
    say(`${used}/${cap}`, x + 30, y + 10, {size: 8, col: over ? '#f6465d' : '#e6e6e6', align: 'center', base: 'middle'}); region(x, y, 46, 20, null, {tip: 'places'}); }
  { const cx = FX0 + FW / 2 - 30, wd = 162, x = cx - wd / 2;
    px(g, x, y + 2, INK, wd, 16); px(g, x + 1, y + 3, '#2c2434', wd - 2, 14); px(g, x + 1, y + 3, '#4a3f55', wd - 2, 1);
    for (const gx of [x - 4, x + wd - 4]) { px(g, gx, y + 5, INK, 9, 9); px(g, gx + 2, y + 7, '#7a4a9a', 5, 5); px(g, gx + 3, y + 7, '#c9a8ff', 2, 2); }
    say(w('wave', {n: G.wave}), x + 10, y + 10, {size: 8, col: '#fff', base: 'middle'});
    if (G.phase !== 'muster') { const t = poolNow(), tw = 74, tx = Math.round(cx - tw / 2), ty = y + 21;
      for (const rx of [tx + 8, tx + tw - 9]) px(g, rx, y + 18, BRASS[1], 1, 3);
      px(g, tx, ty, INK, tw, 14); px(g, tx + 1, ty + 1, '#2c2434', tw - 2, 12); px(g, tx + 1, ty + 1, '#c98a12', tw - 2, 1);
      say(w('poolNow', {n: t + 1}), tx + 6, ty + 7, {size: 8, col: '#ffd65a', base: 'middle'});
      for (let i = 0; i < POOLS.length; i++) px(g, tx + tw - 40 + i * 6, ty + 4, i <= t ? (i === t ? '#ffe066' : '#c98a12') : '#3a2f4c', 4, 6);
      region(tx, ty, tw, 14, null, {tip: {pool: true}}); }
    if (G.wave >= ENDLESS.from) say(w('endless'), x + 64, y + 10, {size: 8, col: '#ff9a6a', base: 'middle'});
    else { const t0 = Math.floor((G.wave - 1) / 10) * 10; for (let i = 0; i < 10; i++) { const n = t0 + i + 1; pip(x + 52 + i * 8, y + 6, 7, 8, n < G.wave ? 'done' : n === G.wave ? 'now' : isBoss(n) ? 'boss' : isJudge(n) ? 'judge' : ''); } } }
  const kx = FX0 + FW - 46;
  button({x: kx - 112, y: y + 2, w: 36, h: 15}, G.win === 'bond' ? 'y' : 'g', w('bondKey'), {on: () => { G.win = G.win === 'bond' ? null : 'bond'; }});
  button({x: kx - 74, y: y + 2, w: 36, h: 15}, G.win === 'dps' ? 'y' : 'g', w('dpsKey'), {on: () => { G.win = G.win === 'dps' ? null : 'dps'; }});
  button({x: kx - 36, y: y + 2, w: 34, h: 15}, (G.speed ?? 1) > 1 ? 'y' : 'g', `${G.speed ?? 1}×`, {on: () => { G.speed = ((G.speed ?? 1) % 3) + 1; }});
  const sk = {x: kx, y: y + 2, w: 18, h: 15}, lk = {x: FX0 + FW - 25, y: y + 2, w: 22, h: 15};
  button(sk, 'g', G.sound ? 'on' : 'off', {on: () => { G.sound = !G.sound; try { localStorage.setItem('rw-sound', G.sound ? 'on' : 'off'); } catch {} if (G.sound) SND.coin(); }});
  button(lk, 'g', lang === 'zh' ? 'EN' : '中', {on: () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('rw-lang', lang); } catch {} }});
}
function drawHearts() {
  const x = FX0 + 9; for (let yy = FY0; yy < FY0 + 14 + G.gateMax * 11; yy += 2) px(g, x, yy, yy % 4 ? '#9c8a6a' : '#6e5e46');
  for (let i = 0; i < G.gateMax; i++) heart(x - 4, FY0 + 6 + i * 11, i < G.gate);
}
function drawOdds() {
  const x = WIN.x + 10, y = WIN.y + 10, wd = WIN.w - 20, ht = WIN.h - 20, n0 = hits.length;
  px(g, x - 1, y - 1, INK, wd + 2, ht + 2); px(g, x, y, PAL.parch[4], wd, ht); px(g, x, y, PAL.parch[2], wd, 2); px(g, x, y + ht - 2, PAL.parch[2], wd, 2);
  say(w('oddsT'), x + wd / 2, y + 9, {size: 8, col: '#3a2418', align: 'center', base: 'middle', shadow: null});
  const tot = Object.values(WEIGHTS).reduce((a, b) => a + b, 0), rows = [...KEYS.map(k => [emblems[k], WEIGHTS[k], SQUAD[k].name[lang]]), [emblems[WILD], WEIGHTS[WILD], lang === 'zh' ? '战旗' : 'Banner'], [emblems.shadow, RUNES.reduce((a, r) => a + WEIGHTS[r], 0), lang === 'zh' ? '属性符' : 'Runes']];
  rows.forEach(([A, v, nm], i) => { const ry = y + 20 + i * 17; drawArt(g, A, x + 8, ry, 1); say(nm, x + 30, ry + 8, {size: 8, col: '#3a2418', base: 'middle', shadow: null}); say(`${(v / tot * 100).toFixed(1)}%`, x + wd - 8, ry + 8, {size: 8, col: '#8a3a2a', align: 'right', base: 'middle', shadow: null}); });
  region(x, y, wd, ht, () => { G.showOdds = false; });
  for (let i = n0; i < hits.length; i++) hits[i].top = true;
}
function stopReel(col) { const r = G.reels[col]; if (!r?.manual) return; r.manual = false; Object.assign(r, {from: r.off, to: Math.ceil(r.off / STEP) * STEP, t0: G.t, dur: 0.16, spinning: true}); }
function stopReels() { if (G.reels.some(r => r.manual)) { G.reels.forEach((r, c) => stopReel(c)); return; } for (const r of G.reels) if (r.spinning) { const k = Math.min(0.92, (G.t - r.t0) / r.dur); r.t0 = G.t - k * 0.25; r.dur = 0.25; } }
function powerGap() {
  const mine = G.units.filter(u => u.alive).reduce((a, u) => a + Math.sqrt(atkOf(u) * u.max), 0);
  const C = creature(foeLevel()), past = Math.max(0, G.wave - (ENDLESS.from - 1)), J = G.judge ? JUDGE[G.judge] : {};
  const one = ([hk, ak]) => Math.sqrt(C.atk * ak * DUNGEON.atk * (J.atk ?? 1) * C.hp * hk * DUNGEON.hp * (J.hp ?? 1)), B = isBoss(G.wave) ? BOSSES[(G.wave / 10 - 1) % BOSSES.length] : null;
  const theirs = ((G.waveList ?? []).reduce((a, k) => a + one(FOE[k]), 0) + (B ? one([B.hp * BOSS_K.hp, B.atk * BOSS_K.atk]) : 0)) * Math.sqrt(endlessMul('hp', past) * endlessMul('atk', past));
  return Math.round((mine / Math.max(1, theirs) - 1) * 100);
}
function drawDrag() {
  const [x, y] = G.hover, T = dropTarget(x, y);
  if (T?.unit) { const [ux, uy] = slotPos(T.unit.slot); g.globalAlpha = 0.6 + 0.3 * Math.sin(G.t * 8); for (let a = 0; a < 40; a++) { const t2 = a / 40 * Math.PI * 2; px(g, ux + Math.cos(t2) * 16, uy + 1 + Math.sin(t2) * 5, '#ffd65a', 2, 1); } g.globalAlpha = 1;
    say(w('absorbT'), ux, uy - 56, {size: 8, col: '#ffe066', align: 'center', base: 'middle'}); }
  else if (T?.slot != null) { const [sx, sy] = SLOT_XY[T.slot]; px(g, sx - 15, sy - 1, 'rgba(252,213,53,.35)', 31, 5); }
  else if (T?.bench != null) { const bx = TRAY.x + 166 + T.bench * 40, by = TRAY.y + 16; px(g, bx - 1, by - 1, '#fcd535', 38, 1); px(g, bx - 1, by + 40, '#fcd535', 38, 1); px(g, bx - 1, by - 1, '#fcd535', 1, 42); px(g, bx + 36, by - 1, '#fcd535', 1, 42); }
  g.globalAlpha = 0.85; g.drawImage(tiles[G.drag.k], 6, 4, 40, 44, Math.round(x - 16), Math.round(y - 18), 32, 35); g.globalAlpha = 1;
}
const IMP = {fill: '#3e3546', edge: '#5d4f68', ink: '#221b29', plate: '#2c2434', slot: '#4a3f55', mauve: '#8a5a6e', green: '#5f8a55', text: '#e6dcef', dim: '#a497b3'};
function drawConfirm() {
  const C = G.confirm, P = C.P, k = Math.min(1, (G.t - C.t0) / 0.18), n0 = hits.length, I = IMP;
  { const [ux, uy] = slotPos(C.eater.slot); g.globalAlpha = 0.7 + 0.3 * Math.sin(G.t * 6); for (let a = 0; a < 44; a++) { const t2 = a / 44 * Math.PI * 2; px(g, ux + Math.cos(t2) * 17, uy + 1 + Math.sin(t2) * 5, '#ffd65a', 2, 1); } g.globalAlpha = 1; }
  const x = 10, y = Math.round(26 + (1 - k) * 10), pw = 196, ph = 328;
  for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; if (t.x >= x - 4 && t.x < x + pw + 4 && t.y >= 24 && t.y < 360) texts.splice(i, 1); }
  px(g, x - 1, y - 1, I.ink, pw + 2, ph + 2); px(g, x, y, I.edge, pw, ph); px(g, x + 1, y + 1, I.fill, pw - 2, ph - 2);
  px(g, x + 3, y + 3, I.ink, pw - 6, 20); px(g, x + 4, y + 4, I.plate, pw - 8, 18); px(g, x + 4, y + 22, I.edge, pw - 8, 1);
  say(`${w('absorbT')} · ${C.eater.h.name[lang]}`, x + pw / 2, y + 13, {size: 8, col: I.text, align: 'center', base: 'middle'});
  const tile = (kk, tx, star) => { px(g, tx - 1, y + 29, I.ink, 34, 37); g.drawImage(tiles[kk], 6, 4, 40, 44, tx, y + 30, 32, 35); for (let s2 = 0; s2 < star; s2++) px(g, tx + 2 + s2 * 6, y + 67, '#ffe066', 4, 3); };
  tile(C.b.k, x + 34, C.b.star); tile(C.eater.k, x + pw - 66, P.star1);
  for (let i = 0; i < 20; i++) px(g, x + 76 + i, y + 47, I.dim, 1, 2); for (let i = 0; i < 5; i++) px(g, x + 94 + i, y + 43 + i, I.dim, 1, 10 - 2 * i);
  const gy = y + 78;
  px(g, x + 8, gy, I.ink, 54, 10); px(g, x + 9, gy + 1, I.slot, 52, 9);
  say(`Lv ${P.lv0} → ${P.lv1 + (C.choice === 'convert' ? 1 : 0)}`, x + 35, gy + 5, {size: 8, col: '#ffe066', align: 'center', base: 'middle'});
  px(g, x + 8, gy + 10, I.ink, pw - 16, 30); px(g, x + 9, gy + 11, I.plate, pw - 18, 28);
  say(w('absorbStat', {a: P.atk, b: P.hp, c: P.speed}), x + pw / 2, gy + 19, {size: 8, col: I.text, align: 'center', base: 'middle'});
  const extra = [...(P.star1 > C.eater.star ? [w('starTo', {n: P.star1})] : []), ...P.awaken.map(nm => w('awaken', {s: nm})), ...(P.embers ? [w('emberGain', {n: P.embers})] : [])];
  if (extra.length) say(extra.join(' · '), x + pw / 2, gy + 31, {size: 8, col: '#ffb07a', align: 'center', base: 'middle'});
  let yy = gy + 48;
  const row = (ry, label, col, {lit = false, on = null, iconCol = null} = {}) => {
    px(g, x + 8, ry, I.ink, pw - 16, 18); px(g, x + 9, ry + 1, lit ? '#5a4a1c' : I.slot, pw - 18, 16);
    px(g, x + 9, ry + 1, I.ink, 16, 16); px(g, x + 10, ry + 2, iconCol ?? '#d8d0e0', 14, 14);
    say(label, x + 30, ry + 9, {size: 8, col, base: 'middle'});
    if (on) region(x + 8, ry, pw - 16, 18, on);
  };
  if (P.incoming) {
    const inc = P.incoming, incT = `${WORDS[lang].aff[inc.k]} +${inc.v}%`;
    say(w('imprint'), x + 10, yy, {size: 8, col: I.dim, base: 'top'}); yy += 11;
    row(yy, incT, '#ffe066', {lit: true, iconCol: AFF_COL[inc.k]}); yy += 24;
    const slots = FEED.slots[C.eater.h.grade], choose = !P.room && !P.same;
    for (let i = 0; i < slots; i++) {
      const a = P.mine[i], sel = C.choice?.replace === i, into = !a && C.choice === 'take' && i === P.mine.length;
      const label = sel || into ? incT : a ? `${WORDS[lang].aff[a.k]} +${a.v}%` : w('emptySlot');
      row(yy, label, sel || into ? '#ffe066' : a ? (AFF_COL[a.k] ?? I.text) : I.dim, {lit: sel || into, iconCol: sel || into ? AFF_COL[inc.k] : a ? AFF_COL[a.k] : I.plate, on: a && choose ? () => { C.choice = {replace: i}; } : null});
      yy += 20;
    }
    if (choose) {
      yy += 2; const bw = (pw - 20) / 2;
      button({x: x + 8, y: yy, w: bw, h: 16}, C.choice === 'convert' ? 'y' : 'g', w('toLv'), {on: () => { C.choice = 'convert'; }});
      button({x: x + 12 + bw, y: yy, w: bw, h: 16}, C.choice === 'keep' ? 'y' : 'g', w('keepMine'), {on: () => { C.choice = 'keep'; }});
    }
  }
  const fy = y + ph - 34;
  px(g, x + 8, fy, I.ink, 28, 28); px(g, x + 9, fy + 1, over(x + 8, fy, 28, 28) ? '#79a86c' : I.green, 26, 26); px(g, x + 9, fy + 1, '#8fbf80', 26, 1);
  ICONS.check.forEach((r2, j) => [...r2].forEach((ch2, i) => { if (ch2 === 'x') px(g, x + 18 + i, fy + 11 + j, '#eaffe0'); }));
  region(x + 8, fy, 28, 28, doAbsorb);
  px(g, x + 42, fy + 6, I.ink, pw - 50, 16); px(g, x + 43, fy + 7, over(x + 42, fy + 6, pw - 50, 16) ? '#a06e84' : I.mauve, pw - 52, 14); px(g, x + 43, fy + 7, '#b07e94', pw - 52, 1);
  say(w('cancel'), x + 42 + (pw - 50) / 2, fy + 14, {size: 8, col: '#f6eaf0', align: 'center', base: 'middle'});
  region(x + 42, fy + 6, pw - 50, 16, () => { G.confirm = null; });
  for (let i = n0; i < hits.length; i++) hits[i].modal = true;
}
function drawMuster() {
  const M = G.muster, I = IMP;
  for (let i = texts.length - 1; i >= 0; i--) texts.splice(i, 1);
  hits.length = 0;
  g.fillStyle = '#0d0b14'; g.fillRect(0, 0, 640, 360);
  for (let i = 0; i < 90; i++) { const x = (i * 97) % 640, y = (i * 53) % 360; px(g, x, y, i % 7 ? '#2a2436' : '#4a3f55'); }
  say(w('muster'), 22, 22, {size: 16, col: '#ffe066', base: 'middle', shadow: '#6a2c00'});
  const panel = (x, y, wd, ht) => { px(g, x - 1, y - 1, I.ink, wd + 2, ht + 2); px(g, x, y, I.edge, wd, ht); px(g, x + 1, y + 1, I.fill, wd - 2, ht - 2); };
  const L = {x: 16, y: 40, w: 232, h: 264};
  panel(L.x, L.y, L.w, L.h);
  say(w('wheelSix'), L.x + 10, L.y + 11, {size: 8, col: I.dim, base: 'middle'});
  const six = ['me', ...M.sel.slice(0, 5)];
  const have = new Set([MAIN.role, ...M.sel.slice(0, 5).map(k => ROSTER[k]?.role)]), fills = [...['woodcutter', 'miner', 'hunter', 'builder', 'farmer'].filter(r => !have.has(r)), 'guard', 'guard', 'guard', 'guard', 'guard'];
  for (let i = 0; i < 6; i++) {
    const k = six[i], sx = L.x + 12 + (i % 3) * 72, sy = L.y + 24 + Math.floor(i / 3) * 78;
    px(g, sx - 1, sy - 1, I.ink, 66, 70); px(g, sx, sy, k ? '#1a1724' : '#0e0d14', 64, 68);
    if (!k) { for (let q = 2; q < 64; q += 4) { px(g, sx + q, sy, '#2e2a3c', 2, 1); px(g, sx + q, sy + 67, '#2e2a3c', 2, 1); } const f = fills[i - 1 - M.sel.slice(0, 5).length];
      say(f === 'guard' ? WORDS[lang].roles.guard : lang === 'zh' ? '民兵' : 'Militia', sx + 32, sy + 30, {size: 8, col: '#5d5774', align: 'center', base: 'middle'});
      if (f !== 'guard') say(WORDS[lang].roles[f], sx + 32, sy + 42, {size: 8, col: '#4a4458', align: 'center', base: 'middle'}); continue; }
    const H = k === 'me' ? SQUAD.me : ROSTER[k];
    g.drawImage(tiles[k], 6, 4, 40, 44, sx + 12, sy + 4, 40, 44);
    say(H.name[lang], sx + 32, sy + 54, {size: 8, col: '#fff', align: 'center', base: 'middle'});
    if (k === 'me') say(w('locked'), sx + 32, sy + 63, {size: 8, col: '#ffd65a', align: 'center', base: 'middle'});
    else { say(w('lv', {n: H.lvl}), sx + 32, sy + 63, {size: 8, col: I.dim, align: 'center', base: 'middle'}); region(sx, sy, 64, 68, () => { M.sel = M.sel.filter(x => x !== k); }); }
  }
  const by = L.y + 186; say(w('bondsPre'), L.x + 10, by, {size: 8, col: I.dim, base: 'middle'});
  const counts = {}; for (const k of six) { const H = k === 'me' ? SQUAD.me : ROSTER[k]; if (H && H.role !== 'lord') counts[H.role] = (counts[H.role] ?? 0) + 1; }
  ['woodcutter', 'miner', 'hunter', 'builder', 'farmer'].forEach((role, j) => {
    const n = counts[role] ?? 0, t = n >= 4 ? 2 : n >= 2 ? 1 : 0, bx = L.x + 10 + (j % 3) * 74, ry = by + 12 + Math.floor(j / 3) * 30;
    g.globalAlpha = t ? 1 : 0.45; drawArt(g, emblems[`role_${role}`], bx, ry, 1); g.globalAlpha = 1;
    say(`${n}`, bx + 22, ry + 6, {size: 8, col: t ? '#ffe066' : I.dim, base: 'middle'});
    for (let q = 0; q < 2; q++) px(g, bx + 32 + q * 8, ry + 3, t > q ? '#ffd65a' : I.plate, 6, 6);
  });
  const R2 = {x: 260, y: 40, w: 364, h: 264};
  panel(R2.x, R2.y, R2.w, R2.h);
  say(w('roster'), R2.x + 10, R2.y + 11, {size: 8, col: I.dim, base: 'middle'});
  const tabs = [[null, w('allW')], ...['woodcutter', 'miner', 'hunter', 'builder', 'farmer'].map(r => [r, WORDS[lang].roles[r]])];
  tabs.forEach(([r, label], j) => button({x: R2.x + 54 + j * 42, y: R2.y + 4, w: 40, h: 15}, M.filter === r ? 'y' : 'g', label, {on: () => { M.filter = r; }}));
  button({x: R2.x + R2.w - 46, y: R2.y + 4, w: 40, h: 15}, 'g', M.sort === 'grade' ? w('byGrade') : w('byLevel'), {on: () => { M.sort = M.sort === 'grade' ? 'level' : 'grade'; }});
  const list = Object.keys(ROSTER).filter(k => !M.filter || ROSTER[k].role === M.filter)
    .sort((a, b) => M.sort === 'grade' ? (GRADE_ORDER[ROSTER[b].grade] - GRADE_ORDER[ROSTER[a].grade]) || ROSTER[b].lvl - ROSTER[a].lvl : ROSTER[b].lvl - ROSTER[a].lvl);
  list.slice(0, 16).forEach((k, i) => {
    const H = ROSTER[k], cx2 = R2.x + 8 + (i % 4) * 88, cy2 = R2.y + 24 + Math.floor(i / 4) * 59, on = M.sel.includes(k), full = M.sel.length >= 5, hov = over(cx2, cy2, 84, 56);
    const mainRole = H.role === SQUAD.me.role, twin = !on && M.sel.find(x => ROSTER[x].role === H.role), shut = mainRole || (!on && !twin && full);
    px(g, cx2 - 1, cy2 - 1, I.ink, 86, 58); px(g, cx2, cy2, on ? '#2a2236' : hov && !shut ? '#3a3050' : I.slot, 84, 56);
    if (on) { px(g, cx2, cy2, '#ffd65a', 84, 1); px(g, cx2, cy2 + 55, '#ffd65a', 84, 1); px(g, cx2, cy2, '#ffd65a', 1, 56); px(g, cx2 + 83, cy2, '#ffd65a', 1, 56); }
    const dim = mainRole || (twin && !hov);
    g.globalAlpha = on ? 0.55 : dim ? 0.35 : 1; g.drawImage(tiles[k], 6, 4, 40, 44, cx2 + 4, cy2 + 4, 30, 33); g.globalAlpha = 1;
    say(H.name[lang], cx2 + 38, cy2 + 10, {size: 8, col: dim ? I.dim : GRADE_COL[H.grade] ?? '#fff', base: 'middle'});
    say(w('lv', {n: H.lvl}), cx2 + 38, cy2 + 22, {size: 8, col: I.dim, base: 'middle'});
    const own = CLASSES[WILDS_CLASS[H.cls]];
    if (mainRole || twin) say(mainRole ? w('roleMain') : hov ? w('roleSwap') : w('roleIn'), cx2 + 6, cy2 + 47, {size: 8, col: twin && hov ? '#ffe066' : I.dim, base: 'middle'});
    else say(own ? own.name[lang] : WORDS[lang].roles[H.role], cx2 + 6, cy2 + 47, {size: 8, col: own ? '#c9a8ff' : I.dim, base: 'middle'});
    if (!mainRole) region(cx2, cy2, 84, 56, () => { if (on) M.sel = M.sel.filter(x => x !== k); else if (twin) M.sel = M.sel.map(x => x === twin ? k : x); else if (!full) M.sel = [...M.sel, k]; });
  });
  if (M.sel.length < 5) say(w('fillMil'), 612, 313, {size: 8, col: I.dim, align: 'right', base: 'middle'});
  say(`${w('apW')} ${AP.off ? '∞' : `${Math.floor(apNow())} / ${AP.max}`}`, 500, 336, {size: 8, col: !AP.off && apNow() < AP.per ? '#f6465d' : '#8fd8ff', align: 'right', base: 'middle'});
  region(420, 328, 84, 16, null, {tip: {ap: true}});
  button({x: 512, y: 322, w: 112, h: 28}, 'y', w('musterGo'), {glow: true, on: march});
  if (!G.tut) button({x: 16, y: 324, w: 64, h: 22}, 'g', w('tutAgain'), {on: tutStart});
}
function starred(u) {
  if (u.h.role === 'lord') { const sk = skillsOf(u).at(-1), [x, y] = slotPos(u.slot); if (sk && sk !== u.lastSk) { u.lastSk = sk; toast(SKILL[sk][lang][0], x, y - 86, '#c9a8ff'); }
    const r0 = u.max ? u.hp / u.max : 1; u.max = maxOf(u); u.hp = Math.round(u.max * r0); return; }
  if (u.star >= 2 && !u.cls2) {
    const opts = classOptions(u);
    if (opts.length && (BENCH || opts.length === 1)) return pickClass(u, opts.find(id => WILDS_CLASS[u.h.cls] === id) ?? opts[0]);
    if (opts.length && !(G.picks ??= []).some(p => p.u === u)) G.picks.push({u, opts, sel: null, t0: G.t});
    return;
  }
  const [x, y] = slotPos(u.slot), C = CLASSES[u.cls2]; if (!C) { const r0 = u.max ? u.hp / u.max : 1; u.max = maxOf(u); u.hp = Math.round(u.max * r0); return; }
  if (u.star >= 3 && !u.promoted) { u.promoted = true; SND.classUp(); toast(w('promoted', {c: C.promo[lang]}), x, y - 98, '#c9a8ff'); }
  if (u.star >= 4 && !u.awoke) { u.awoke = true; toast(w('awoke'), x, y - 110, '#ffd65a'); }
  const r0 = u.max ? u.hp / u.max : 1; u.max = maxOf(u); u.hp = Math.round(u.max * r0);
}
function pickClass(u, id) {
  SND.stamp(); u.cls2 = id; u.benming = WILDS_CLASS[u.h.cls] === id;
  const [x, y] = slotPos(u.slot); toast(CLASSES[id].name[lang], x, y - 86, '#c9a8ff'); ring(x, y); u.fg.s.white = 0.8;
  starred(u);
}
function drawPick() {
  const C = G.picks[0], u = C.u, k = Math.min(1, (G.t - C.t0) / 0.18), n0 = hits.length, I = IMP;
  { const [ux, uy] = slotPos(u.slot); g.globalAlpha = 0.7 + 0.3 * Math.sin(G.t * 6); for (let a = 0; a < 44; a++) { const t2 = a / 44 * Math.PI * 2; px(g, ux + Math.cos(t2) * 17, uy + 1 + Math.sin(t2) * 5, '#c9a8ff', 2, 1); } g.globalAlpha = 1; }
  const x = 10, y = Math.round(26 + (1 - k) * 10), pw = 196, ph = 328;
  for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; if (t.x >= x - 4 && t.x < x + pw + 4 && t.y >= 24 && t.y < 360) texts.splice(i, 1); }
  px(g, x - 1, y - 1, I.ink, pw + 2, ph + 2); px(g, x, y, I.edge, pw, ph); px(g, x + 1, y + 1, I.fill, pw - 2, ph - 2);
  px(g, x + 3, y + 3, I.ink, pw - 6, 20); px(g, x + 4, y + 4, I.plate, pw - 8, 18); px(g, x + 4, y + 22, I.edge, pw - 8, 1);
  say(`${w('classT')} · ${u.h.name[lang]}`, x + pw / 2, y + 13, {size: 8, col: I.text, align: 'center', base: 'middle'});
  const LEAN_COL = {hp: '#0ecb81', atk: '#ff8a5c', spd: '#8fd8ff'};
  const tri = (tx, ty, up) => { const col = up ? '#0ecb81' : '#f6465d'; for (let j = 0; j < 3; j++) px(g, tx + (up ? 2 - j : j), ty + j, col, up ? 1 + j * 2 : 5 - j * 2, 1); };
  const ch = 82, gap = 6;
  C.opts.forEach((id, i) => {
    const K = CLASSES[id], cy = y + 30 + i * (ch + gap), sel = C.sel === id, own = WILDS_CLASS[u.h.cls] === id, hov = over(x + 8, cy, pw - 16, ch);
    px(g, x + 8, cy, I.ink, pw - 16, ch); px(g, x + 9, cy + 1, sel ? '#4a3a6a' : hov ? '#3a3050' : I.slot, pw - 18, ch - 2);
    if (sel) { px(g, x + 8, cy, '#c9a8ff', pw - 16, 1); px(g, x + 8, cy + ch - 1, '#c9a8ff', pw - 16, 1); px(g, x + 8, cy, '#c9a8ff', 1, ch); px(g, x + pw - 9, cy, '#c9a8ff', 1, ch); }
    say(K.name[lang], x + 16, cy + 10, {size: 12, col: K.star ? '#c9a8ff' : '#fff', base: 'middle'});
    const tags = [[WORDS[lang].lean[K.lean], LEAN_COL[K.lean]], ...(own ? [[w('benming'), '#ffd65a']] : [])];
    tags.forEach(([t, col], j) => say(t, x + pw - 14 - j * 46, cy + 10, {size: 8, col, align: 'right', base: 'middle'}));
    [['hp', w('hp')], ['atk', w('atk')], ['spd', w('spdW')]].forEach(([key, label], j) => {
      const ax2 = x + 16 + j * 60, n = K.ar[key];
      say(label, ax2, cy + 25, {size: 8, col: I.dim, base: 'middle'});
      for (let q = 0; q < Math.abs(n); q++) tri(ax2 + 26 + q * 7, cy + 23, n > 0);
      if (!n) px(g, ax2 + 26, cy + 25, I.dim, 5, 1);
    });
    const sk = K.sk.map(k2 => SKILL[k2][lang][0]).join(' · ');
    say(sk, x + 16, cy + 41, {size: 8, col: '#ff9a6a', base: 'middle'});
    say(SKILL[K.sk[0]][lang][1], x + 16, cy + 54, {size: 8, col: I.text, base: 'middle'});
    if (MAX_STAR[u.h.grade] >= 3) say(w('promoTo', {c: K.promo[lang]}), x + 16, cy + 69, {size: 8, col: '#c9a8ff', base: 'middle'});
    region(x + 8, cy, pw - 16, ch, () => { C.sel = id; });
  });
  const fy = y + ph - 34, ok = !!C.sel;
  px(g, x + 8, fy, I.ink, 28, 28); px(g, x + 9, fy + 1, ok ? (over(x + 8, fy, 28, 28) ? '#79a86c' : I.green) : '#3a3a3a', 26, 26); if (ok) px(g, x + 9, fy + 1, '#8fbf80', 26, 1);
  ICONS.check.forEach((r2, j) => [...r2].forEach((ch2, i) => { if (ch2 === 'x') px(g, x + 18 + i, fy + 11 + j, ok ? '#eaffe0' : '#666'); }));
  if (ok) region(x + 8, fy, 28, 28, () => { G.picks.shift(); pickClass(u, C.sel); });
  for (let i = n0; i < hits.length; i++) hits[i].modal = true;
}
function refreshUnits() { for (const u of G.units) { const r0 = u.max ? u.hp / u.max : 1; u.max = maxOf(u); u.hp = Math.round(u.max * r0); } }
function relicsAct(dt) {
  const B = G.boar;
  if (B && G.t >= B.t0) {
    if (B.b.move?.id !== 'walk') B.b.move = {id: 'walk', t: 0, parts: [['move', 1e9, {speed: 260}]], end: 1e9};
    B.b.update(dt); B.x += 260 * dt;
    for (const fo of G.foes) if (fo.alive && !B.hit.has(fo) && Math.abs(fo.x - B.x) < 16 && Math.abs(fo.y - B.y) < 30) {
      B.hit.add(fo); const d = Math.round(COMMANDER.atk * relicV('r_boar')); fo.hp -= d; fo.white = 0.5; if (!fo.boss) fo.x += 40; stun(fo, 0.4);
      play('ui/damage-number', fo.x, fo.y - 30, {text: `${d}`}); if (fo.hp <= 0) { fo.alive = false; fo.dying = G.t; fo.b.play('die'); } }
    if (B.x > FX0 + FW + 30) G.boar = null;
  }
  if (G.whistleDue && G.whistle > 0) { const bo = G.foes.find(fo => fo.boss && fo.alive && fo.x < FX0 + FW - 20);
    if (bo) { G.whistleDue = false; bo.hp -= G.whistle; bo.white = 0.8; G.shake = 4; toast(`${lang === 'zh' ? '骨哨' : 'Whistle'} ${G.whistle}`, bo.x, bo.y - 90, '#e6e6e6'); G.whistle = 0; if (bo.hp <= 0) { bo.alive = false; bo.dying = G.t; bo.b.play('die'); } } }
}
function bossAct(fo, dt) {
  const B = fo.boss, T = fo.t;
  for (const k of fo.skills) T[k] = (T[k] ?? 0) + dt;
  const L = living(), stunU = (u, secs, word, col) => { u.stunT = G.t + Math.max(0.2, secs - relicV('r_wake')); const [x, y] = posOf(u); toast(word, x, y - 50, col); };
  if (fo.skills.includes('bones') && T.bones >= BOSS_SK.bones.every) { T.bones = 0; fo.b.play('roar'); SND.roar();
    for (let i = 0; i < BOSS_SK.bones.n; i++) { const [hk, ak, sp0] = FOE.skeleton, C2 = creature(fo.lv - 2), row = Math.floor(R() * 3), hp = Math.round(C2.hp * hk * DUNGEON.hp * 0.8);
      G.foes.push({kind: 'skeleton', b: new Beast('skeleton'), x: fo.x + 10, y: 178 + row * 38, row, hp, max: hp, atk: Math.round(C2.atk * ak * DUNGEON.atk * 0.9), sp: sp0, skill: null, shield: 0, lv: fo.lv - 2, cd: 1, alive: true, busy: 0, noGate: true}); } }
  if (fo.skills.includes('boneward') && !fo.warded && fo.hp < fo.max * BOSS_SK.boneward.at) { fo.warded = true; fo.shield = BOSS_SK.boneward.shield; fo.b.play('roar'); SND.roar(); }
  if (fo.skills.includes('dread') && T.dread >= BOSS_SK.dread.every) { T.dread = 0; fo.b.play('roar'); SND.roar(); G.shake = 3;
    [...L].sort((a, b2) => atkOf(b2) - atkOf(a)).slice(0, BOSS_SK.dread.n).forEach(u => stunU(u, BOSS_SK.dread.secs, w('dreadT'), '#b48cff')); }
  if (fo.skills.includes('nova') && T.nova >= BOSS_SK.nova.every) { T.nova = 0; fo.b.play('roar'); SND.roar(); G.shake = 4;
    for (const u of L) strikeUnit(fo, u, BOSS_SK.nova.atk); }
  if (fo.skills.includes('freeze') && T.freeze >= BOSS_SK.freeze.every) { T.freeze = 0;
    const u = [...L].sort((a, b2) => posOf(b2)[0] - posOf(a)[0])[0]; if (u) stunU(u, BOSS_SK.freeze.secs, w('frozen'), '#8fd8ff'); }
}
const living = () => G.units.filter(u => u.alive);
const foeScore = (p, fo) => hyp(fo.x - p[0], (fo.y - p[1]) * 1.6) + (fo.x - FX0) * 0.25;
function pickFoe(m, p, ok = () => true) {
  if (m.foe?.alive && ok(m.foe) && G.t < (m.pickAt ?? 0)) return m.foe;
  m.pickAt = G.t + MOVE.retarget;
  const crowd = fo => G.units.filter(o => o !== m && o.alive !== false && o.foe === fo).length * 22, sc = fo => foeScore(p, fo) + crowd(fo);
  const best = G.foes.filter(fo => fo.alive && ok(fo)).sort((a, b2) => sc(a) - sc(b2))[0];
  if (best && (!m.foe?.alive || !ok(m.foe) || sc(best) < sc(m.foe) * 0.7)) m.foe = best;
  else if (!m.foe?.alive || !ok(m.foe)) m.foe = null;
  return m.foe;
}
function stride(m, p, to, dt, speed) {
  const dx = to[0] - p[0], dy = to[1] - p[1], d = hyp(dx, dy);
  if (d < 1.5) { m.fg.halt(); return true; }
  if (m.fg.busy) return false;
  const k = Math.min(1, speed * dt / d); p[0] += dx * k; p[1] += dy * k;
  m.fg.walk(dx < -0.5 ? true : dx > 0.5 ? false : m.fg.flip);
  return false;
}
const FAN = [[0, 0], [0, -10], [0, 10], [-12, -5], [-12, 5], [-22, 0]];
function stepTo(u, dt) {
  if (!u.pos || (u.stunT ?? 0) > G.t) return;
  const bow = WEAPON_OF[u.h.role] === 'bow', tower = onTower(u);
  if (tower || (u.h.heal && u.mending)) return;
  if (bow) {
    const near = G.foes.filter(f => f.alive).sort((a, b2) => Math.abs(a.x - u.pos[0]) - Math.abs(b2.x - u.pos[0]))[0];
    if (!near) { stride(u, u.pos, slotPos(u.slot), dt, MOVE.speed); return; }
    if (Math.abs(near.x - u.pos[0]) < REACH.bow - 10) { stride(u, u.pos, u.pos, dt, MOVE.speed); return; }
    const side = u.pos[0] > near.x ? 1 : -1; stride(u, u.pos, [near.x + side * (REACH.bow - 40), u.pos[1]], dt, MOVE.speed * feedMul(u).speed); return;
  }
  const [hx, hy] = slotPos(u.slot), L = MOVE.leash, fo = pickFoe(u, u.pos, L ? f => f.x - hx < L.ahead + MOVE.contact && hx - f.x < L.behind && Math.abs(f.y - hy) <= L.side : () => true);
  if (!fo) { stride(u, u.pos, slotPos(u.slot), dt, MOVE.speed); return; }
  const mates = living().filter(o => o.foe === fo && o.pos), i = Math.max(0, mates.indexOf(u)), [ox, oy] = FAN[i % FAN.length];
  const side = u.pos[0] > fo.x + 4 ? 1 : -1, reach = fo.boss ? MOVE.bossContact : MOVE.contact;
  stride(u, u.pos, [fo.x + side * (reach - ox), Math.max(FY0 + 120, Math.min(FY0 + FH - 14, fo.y + oy))], dt, MOVE.speed * feedMul(u).speed);
}
function walkHome(dt) {
  for (const u of G.units) if (u.pos && u.alive) { if (stride(u, u.pos, slotPos(u.slot), dt, MOVE.speed * 1.4)) { u.pos = null; u.fg.flip = false; u.fg.stand(); } }
}
const busyMove = fo => fo.b.move && fo.b.move.id !== 'walk' && fo.b.move.id !== 'stand';
function walk(fo) { if (busyMove(fo)) return; if (fo.b.move?.id !== 'walk') fo.b.move = {id: 'walk', t: 0, parts: [['move', 1e9, {speed: fo.sp}]], end: 1e9}; }
function stand(fo) { if (fo.b.move?.id === 'walk') fo.b.move = null; }
function stun(fo, secs) { if (!fo.alive) return; fo.blow = null; fo.b.move = {id: 'stun', t: 0, parts: [['stun', secs]], end: secs}; fo.busy = Math.max(fo.busy, secs); fo.stunT = Math.max(fo.stunT ?? 0, G.t + secs); }
function leak(n = 1) {
  G.breached = true;
  if (isSudden(G.wave)) { G.gate = 0; setFace('hurt'); return; }
  if (relicLv('r_watchhorn') && !G.hornUsed) { G.hornUsed = true; G.hornT = G.t + 4; toast(lang === 'zh' ? '守夜号角' : 'Watch horn', FX0 + 90, FY0 + 100, '#ffd65a'); }
  if (G.gateShield > 0) { G.gateShield--; toast(lang === 'zh' ? '护盾' : 'Shield', FX0 + 40, FY0 + 120, '#8fb4ff'); return; }
  G.gate = Math.max(0, G.gate - n); setFace('hurt');
}
function strikeUnit(fo, u, mul = 1) {
  const over = Math.max(0, G.t - G.fightT0 - (G.wave >= ENDLESS.from ? 60 : 120));
  if (over) mul *= G.wave >= ENDLESS.from ? ipow(1.06, over) : 1 + 0.02 * over;
  const ward = (u.res?.shadow ?? 0) + affOf(u, 'res_shadow') + relicV('r_shadow');
  const cut = (has(u, 'night') ? (has(u, 'endless') ? 0.775 : 0.85) : 1) * (1 - bondV('miner')) * (roleOf(u) === 'builder' ? 1 - relicV('m_plan') : 1) * (has(u, 'hold') ? 0.9 : 1) * (has(u, 'brace') ? 0.85 : 1) * ((u.shelterT ?? 0) > G.t ? 0.8 : 1);
  const d = Math.max(1, Math.round((fo.atk * mul * (0.85 + R() * 0.3) - u.h.def * STAR_MUL[u.star] * DUNGEON.armor) * (1 - 0.32 * Math.min(0.75, ward)) * cut));
  if (fo.boss && fo.skills.includes('drain')) fo.hp = Math.min(fo.max, fo.hp + Math.round(d * BOSS_SK.drain.share));
  if (has(u, 'recoil') && fo.alive) { fo.hp -= Math.round(d * 0.2); if (fo.hp <= 0) { fo.alive = false; fo.dying = G.t; fo.b.play('die'); } }
  const [x, y] = posOf(u);
  u.hp -= u.bshield > 0 ? (() => { const a = Math.min(u.bshield, d); u.bshield -= a; return d - a; })() : d; u.fg.s.red = 0.6;
  const th = affOf(u, 'thorns'); if (th > 0 && fo.alive) { fo.hp -= Math.round(d * th); if (fo.hp <= 0) { fo.alive = false; fo.dying = G.t; fo.b.play('die'); } }
  if (u.hp <= 0) {
    if (!G.revived && living().some(o => o !== u && has(o, 'revive'))) { G.revived = true; u.hp = Math.round(u.max * 0.4); toast(w('revived'), x, y - 50, '#0ecb81'); SND.starUp(); play('holy/heal', x, y); return; }
    u.alive = false; SND.heroDown(); G.downThisWave = (G.downThisWave ?? 0) + 1; play('spawn/poof', x, y);
  }
}
function fightUpdate(dt) {
  if (G.phase !== 'fight') return walkHome(dt);
  if (G.spawnAt != null && G.t >= G.spawnAt) { G.spawnAt = null; for (const fo of G.spawnQ) play('spawn/poof', fo.x, fo.y); G.foes.push(...G.spawnQ); G.spawnQ = []; G.foes.sort((a, b2) => a.y - b2.y); }
  relicsAct(dt);
  for (const fo of G.foes) {
    if (!fo.alive) { if (fo.dying) fo.b.update(dt); continue; }
    fo.b.update(dt);
    fo.cd -= dt; fo.busy -= dt;
    if (fo.skill === 'regen' && G.t - G.fightT0 < 45) fo.hp = Math.min(fo.max, fo.hp + fo.max * 0.02 * dt);
    if (fo.skill === 'ranged' && living().length) {
      const tgt = living().sort((a, b2) => posOf(b2)[0] - posOf(a)[0])[0], tx2 = tgt ? posOf(tgt)[0] : FX0 + 52;
      if (fo.x > tx2 + (G.t - (fo.hurtT ?? G.fightT0) > 6 ? 24 : 130)) { if (fo.busy <= 0) { fo.x -= fo.sp * dt; walk(fo); } continue; }
      stand(fo);
      if (fo.cd <= 0) {
        fo.cd = 2.4; fo.busy = 0.8; fo.b.play('roar'); SND.cast();
        const [ex, ey] = tgt ? posOf(tgt) : [FX0 + 40, fo.y];
        if (!HEADLESS) G.bursts.push({x: fo.x - 6, y: fo.y - 30, t0: G.t, dur: 0.25, r: 7, col: BOLT_COL});
        G.bolts.push({x0: fo.x - 6, y0: fo.y - 30, x1: ex, y1: ey - 18, t0: G.t, dur: 0.6, done: () => {
          if (!HEADLESS) G.bursts.push({x: ex, y: ey - 18, t0: G.t, dur: 0.35, r: 11, col: BOLT_COL});
          if (!fo.alive) return;
          if (!tgt) { leak(); G.shake = 3; SND.gate(); return; }
          if (!tgt.alive) return;
          strikeUnit(fo, tgt);
        }});
      }
      continue;
    }
    if (fo.blow && G.t >= fo.blow.at) { const {tgt, m} = fo.blow; fo.blow = null;
      if (tgt.alive) { const [hx, hy] = posOf(tgt); strikeUnit(fo, tgt, m);
        if (fo.boss) for (const o of living()) { if (o === tgt) continue; const [ox, oy] = posOf(o); if (hyp(ox - hx, (oy - hy) * 1.5) < BOSS_SK.cleave.r) strikeUnit(fo, o, m * BOSS_SK.cleave.share); } } }
    if (!fo.alive) continue;
    if (fo.boss) bossAct(fo, dt);
    if ((fo.stunT ?? 0) > G.t) continue;
    const taunter = living().filter(u => has(u, 'taunt') && Math.abs(posOf(u)[1] - fo.y) < 60 && posOf(u)[0] < fo.x && fo.x - posOf(u)[0] < 70)[0];
    const free = u => !(onTower(u) && !fo.boss);
    let ahead = taunter;
    if (!ahead && AGGRO === 'nearest') { const d = u => { const [ux, uy] = posOf(u), dx = ux - fo.x, dy = (uy - fo.y) * 2; return dx * dx + dy * dy; }; ahead = living().filter(free).sort((a, b2) => d(a) - d(b2))[0]; }
    else if (!ahead && AGGRO === 'front') ahead = living().filter(free).sort((a, b2) => posOf(b2)[0] - posOf(a)[0])[0];
    else if (!ahead) ahead = living().filter(u => free(u) && Math.abs(posOf(u)[1] - fo.y) < (fo.boss ? 60 : AGGRO === 'near' ? 46 : 22) && posOf(u)[0] < fo.x + 4)
      .sort((a, b2) => (posOf(b2)[0] - Math.abs(posOf(b2)[1] - fo.y)) - (posOf(a)[0] - Math.abs(posOf(a)[1] - fo.y)))[0];
    const [ax, ay] = ahead ? posOf(ahead) : [FX0 + 52, fo.y], tx = ahead ? ax + 18 : FX0 + 52;
    const lined = AGGRO === 'row' || fo.boss || !ahead || Math.abs(ay - fo.y) <= 6;
    if (!lined && fo.busy <= 0 && (fo.stunT ?? 0) <= G.t) { fo.y += Math.sign(ay - fo.y) * Math.min(Math.abs(ay - fo.y), fo.sp * 0.7 * dt); walk(fo); }
    const held = G.barricade && G.t < G.barricade.until && Math.abs(fo.y - 216) < 22 && fo.x > BARRICADE_X && fo.x - fo.sp * dt <= BARRICADE_X + 6;
    if (held) stand(fo);
    else if (fo.x > tx + 2) { if (fo.busy <= 0) { fo.x -= fo.sp * dt * (fo.x < CALTROP_X && relicLv('r_caltrops') ? 1 - relicV('r_caltrops') : 1); walk(fo); } }
    else if (ahead && AGGRO !== 'row' && fo.x < ax - 4) { if (fo.busy <= 0) { fo.x += fo.sp * dt; walk(fo); } }
    else if (!ahead) {
      fo.alive = false; if (!fo.noGate) leak(fo.boss ? 3 : 1);
      play('ui/heart-lost', 228 + (G.gate) * 12, 12); play('spawn/poof', fo.x, fo.y);
    } else if (!lined) { }
    else if (fo.cd > 0) stand(fo);
    else {
      fo.cd = 1.6; fo.busy = 0.9;
      stand(fo);
      const heavy = R() < 0.3; if (heavy) { fo.cd = 2.2; fo.busy = 1.4; }
      fo.b.play(heavy ? 'heavy' : 'bite', 8); fo.blow = {at: G.t + (heavy ? 0.83 : 0.51), tgt: ahead, m: heavy ? 1.5 : 1};
    }
  }
  for (const u of living()) stepTo(u, dt);
  const hurt = (u, tgt, d0, isCrit) => {
    if (tgt.boss && has(u, 'bounty')) d0 *= 1.25;
    if (!tgt.alive) return;
    if (tgt.shield > 0) { tgt.shield--; toast(w('blocked'), tgt.x, tgt.y - 44, '#c8ccd4'); SND.block(); return; }
    if (tgt.skill === 'phase' && R() < 0.25) { toast(w('dodge'), tgt.x, tgt.y - 44, '#c8c0e0'); return; }
    const brk = (tgt.brk ?? 0) * (tgt.brkV ?? 0.04), d = Math.round(Math.max(1, d0 - (tgt.def ?? 0) * DUNGEON.armor) * (1 + brk));
    if (u.aff) { const lee = affOf(u, 'leech'); if (lee > 0) heal(u, d * Math.min(0.05, lee)); }
    if (has(u, 'drain')) { const v = Math.min(d * 0.15, u.max * 0.05) * (G.lordMark ? 2 : 1), room = u.max - u.hp; heal(u, v);
      if (has(u, 'bloodshield') && v > room) u.bshield = Math.min(u.max * 0.25, (u.bshield ?? 0) + v - Math.max(0, room));
      if (has(u, 'bloodpact')) { const o = living().filter(x => x !== u && x.hp < x.max).sort((a, b2) => a.hp / a.max - b2.hp / b2.max)[0]; if (o) heal(o, v / 3); } }
    tgt.hp -= d; tgt.white = 0.5; tgt.hurtT = G.t; SND.hit(isCrit); if (u.h) u.dmgW = (u.dmgW ?? 0) + d; else G.cmdDmg = (G.cmdDmg ?? 0) + d;
    if (has(u, 'break')) { const most = has(u, 'rout') ? 5 : 3; tgt.brk = Math.min(most, (tgt.brk ?? 0) + 1); tgt.brkV = has(u, 'rout') ? 0.06 : 0.04; }
    if (u.weapon === 'maul' && u.h?.role === 'miner' && tgt.hp > 0) stun(tgt, 0.8); else if (!busyMove(tgt)) tgt.b.play('recoil');
    play('impacts/hit-spark', tgt.x - 4, tgt.y - 12);
    play('ui/damage-number', tgt.x + Math.round(R() * 16 - 8), tgt.y - 30 - Math.round(R() * 8), {text: `${d}`, palette: isCrit ? ['#1a1408', '#3a2a08', '#86520c', '#c48412', '#f0b424', '#ffe066', '#fff6c4', '#ffffff'] : ['#16101e', '#2a2236', '#4e4260', '#8a7ca0', '#c8c0e0', '#e6e0f4', '#f6f2ff', '#ffffff']});
    if (tgt.hp <= 0) { if (relicLv('r_whistle') && !tgt.boss) G.whistle = (G.whistle ?? 0) + Math.round(-tgt.hp * relicV('r_whistle')); tgt.alive = false; tgt.dying = G.t; tgt.b.play('die'); SND.foeDie(); if (has(u, 'streak')) u.kills = Math.min(5, (u.kills ?? 0) + 1); }
  };
  const hit = (u, x, y, atk, crit) => {
    const reach = u.weapon === 'bow' ? REACH.bow : REACH[u.weapon] + 10, inReach = u.weapon === 'bow' || !u.pos ? G.foes.filter(fo => fo.alive && (u.weapon === 'bow' ? Math.abs(fo.x - x) : fo.x - x) < reach && (u.weapon === 'bow' || fo.x > x - 4))
      : G.foes.filter(fo => fo.alive && Math.abs(fo.x - x) <= (fo.boss ? MOVE.bossContact : MOVE.contact) + 8 && Math.abs(fo.y - y) <= (fo.boss ? 40 : MOVE.rowTol + 4));
    const tgt = [...inReach].sort((a, b2) => (Math.abs(a.y - y) >= 22) - (Math.abs(b2.y - y) >= 22) || a.x - b2.x)[0];
    if (!tgt) return false;
    u.blows = (u.blows ?? 0) + 1;
    if (u.pos && u.fg) u.fg.flip = tgt.x < x;
    let rel = null;
    if (u.weapon === 'bow') { const land = CHIBI.hit.bow, fly = Math.max(ARROW.min, Math.min(ARROW.max, Math.abs(tgt.x - x) / ARROW.speed)); rel = land - fly;
      if (!HEADLESS) G.arrows.push({u, tgt, rel: G.t + rel, land: G.t + land, tx: tgt.x, ty: tgt.y}); later(() => SND.bow(), rel); } else SND.swing(u.weapon);
    const firstShot = has(u, 'first') && !u.shot; if (firstShot) u.shot = true;
    u.fg.perform(() => {
      if (!tgt.alive) return;
      const hawk = has(u, 'hawk'), isCrit = R() < crit + (u.aff ? affOf(u, 'crit') : 0) + bondV('hunter') + (hawk ? 0.15 : 0) + unityCrit();
      const cd = (u.h?.critDmg ?? COMMANDER.critDmg) / 100 + (u.darkNow ? 0.3 : 0);
      let mul = (1 + (u.aff ? affOf(u, 'slay_undead') : 0)) * (isCrit ? cd + (hawk ? 0.4 : 0) : 1) * (0.85 + R() * 0.3);
      if (has(u, 'far')) mul *= 1 + Math.min(0.09, 0.03 * Math.floor(Math.abs(tgt.x - x) / 40));
      if (has(u, 'crush') && (tgt.brk ?? 0) >= (has(u, 'rout') ? 5 : 3)) mul *= 1.15;
      if (has(u, 'streak')) mul *= 1 + 0.04 * (u.kills ?? 0);
      if (firstShot) { mul *= 2; stun(tgt, 0.5); }
      const d = Math.round(atk * mul);
      hurt(u, tgt, d, isCrit);
      const rest = inReach.filter(fo => fo !== tgt && fo.alive);
      if (has(u, 'whirl') && u.blows % 5 === 0) rest.forEach(fo => hurt(u, fo, d, false));
      else if (has(u, 'cleave') && rest.length) hurt(u, rest.sort((a, b2) => hyp(a.x - tgt.x, a.y - tgt.y) - hyp(b2.x - tgt.x, b2.y - tgt.y))[0], Math.round(d * 0.5), false);
      if (has(u, 'pierce')) { const behind = G.foes.filter(fo => fo.alive && fo !== tgt && fo.x > tgt.x && Math.abs(fo.y - tgt.y) < 22).sort((a, b2) => a.x - b2.x)[0]; if (behind) hurt(u, behind, Math.round(d * 0.5), false); }
      if (has(u, 'quake') && u.blows % 4 === 0) { SND.stun(); G.foes.filter(fo => fo.alive && hyp(fo.x - tgt.x, fo.y - tgt.y) < 40).forEach(fo => stun(fo, 0.6)); }
    }, rel);
    return true;
  };
  for (const u of living()) {
    u.cd -= dt;
    if (u.cd > 0) continue;
    const [x, y] = posOf(u);
    if ((u.stunT ?? 0) > G.t) { u.cd = 0.1; continue; }
    u.mending = false;
    if (u.h.heal) { const hurt = living().filter(o => o.hp < o.max * MENDER.below).sort((a, b2) => a.hp / a.max - b2.hp / b2.max)[0]; if (hurt) { const v = Math.round(hurt.max * u.h.heal * STAR_MUL[u.star] * feedMul(u).atk * (has(u, 'potent') ? 1.3 : 1)); heal(hurt, v); SND.heal(); if (has(u, 'shelter')) hurt.shelterT = G.t + 3; play('holy/heal', ...posOf(hurt)); u.cd = 2.2; u.mending = true; continue; } }
    u.weapon = WEAPON_OF[u.h.role];
    u.darkNow = has(u, 'darkstrike') && (u.blows ?? 0) < 2;
    if (hit(u, x, y, atkOf(u), u.darkNow ? 1 : (u.h.crit ?? 5) / 100 + (has(u, 'night') ? (has(u, 'endless') ? 0.075 : 0.05) : 0))) u.cd = (1.3 + R() * 0.4) / (1 + affOf(u, 'haste')) / feedMul(u).speed / classMul(u).spd / (has(u, 'quick') ? 1.15 : 1) / (has(u, 'frenzy') && u.hp < u.max / 2 ? 1.2 : 1) / (roleOf(u) === 'hunter' ? 1 + relicV('m_arrow') : 1) / ((G.hornT ?? 0) > G.t ? 1 + relicV('r_watchhorn') : 1) * (relicLv('r_anvil') ? 1.15 : 1); else u.cd = 0.25;
  }
  G.regenT = (G.regenT ?? 0) + dt;
  if (G.regenT >= 1) { G.regenT -= 1; G.tick = (G.tick ?? 0) + 1;
    const fb = bondV('farmer'), rf = relicV('r_fire');
    for (const u of living()) { if (fb && G.tick % 5 === 0) heal(u, u.max * fb); if (rf && G.tick % 6 === 0) heal(u, u.max * rf); }
    if (relicLv('r_totem') && G.tick % 2 === 0) for (const fo of G.foes) if (fo.alive && fo.x < TOTEM_X + 12) { const d = Math.round(COMMANDER.atk * (relicV('r_totem') + 0.1 * COMMANDER.totem)); fo.hp -= d; fo.white = 0.4; play('ui/damage-number', fo.x, fo.y - 30, {text: `${d}`}); if (fo.hp <= 0) { fo.alive = false; fo.dying = G.t; fo.b.play('die'); } } }
  if (isSudden(G.wave) && G.spawnAt == null && !living().length && G.foes.some(fo => fo.alive)) { G.wipeT ??= G.t; if (G.t - G.wipeT >= SUDDEN.wipeSecs) G.gate = 0; }
  else G.wipeT = null;
  if (G.gate > 0 && G.spawnAt == null && G.foes.every(fo => !fo.alive) && G.foes.every(fo => !fo.dying || G.t - fo.dying > 2.2)) {
    if (living().length || !G.breached) {
      const fast = G.t - G.fightT0 < 28 ? 2 : 0, flawless = G.gate === G.gateAtFight ? 2 : 0;
      const jar = G.jar ?? 0; G.jar = 0; G.foes = []; G.phase = 'won'; G.banner = {t0: G.t, held: true, embers: 6 + fast + flawless + Math.floor(G.wave / 5), fast, flawless, got: {coin: waveCoins(true) + jar}}; bankWave(); G.coins += G.banner.got.coin; if (BENCH) BOT.earned = (BOT.earned ?? 0) + G.banner.got.coin; SND.win();
    } else { G.foes = []; G.phase = 'won'; const c = waveCoins(false); G.coins += c; if (BENCH) BOT.earned = (BOT.earned ?? 0) + c; G.banner = {t0: G.t, held: false, lost: true, coin: c}; SND.defeat(); }
  }
  if (G.gate <= 0 && G.phase === 'fight') { G.phase = 'won'; const c = waveCoins(false); G.coins += c; if (BENCH) BOT.earned = (BOT.earned ?? 0) + c; G.banner = {t0: G.t, held: false, over: true, coin: c, end: endRun()}; SND.defeat(); }
}
function leaveRun() { if (G.phase !== 'prep') return; G.phase = 'won'; G.banner = {t0: G.t, held: false, over: true, left: true, coin: 0, end: endRun()}; }
function openMuster() { G.banner = null; G.foes = []; G.phase = 'muster'; G.muster = {sel: KEYS.filter(k => ROSTER[k]), filter: null, sort: G.muster?.sort ?? 'grade'}; }
function march() {
  const sel = G.muster.sel; try { localStorage.setItem(MUSTER_KEY, JSON.stringify(sel)); } catch {}
  setSquad(sel); WEIGHTS[WILD] = 0; for (const r of RUNES) WEIGHTS[r] = RUNE0;
  paintTiles(); for (const r of G.reels) { r.strip = strip(); r.off = 0; r.from = 0; r.to = 0; r.spinning = false; }
  Object.assign(CORE_W, {banned: null, totem: null, rally: null});
  Object.assign(G, {coreUse: {}, echo: null, mercRun: 0, spinTotal: 0, lastWinK: null, preSum: null, sumMods: null, nudgeNext: null, embers: 0, relics: [], cores: [], coreN: 0, coreIn: CORE_EVERY[0], draftDue: false, base: {free: 1, holds: 0, freeSpins: 1, reverse: false}, gateMax: 5, grid: null, lines: [], shop: null, muster: null,
    luck: {streak: 0, debt: 0, wonWave: false, earlyUsed: false, earned: 0, dry: 0, force: false, spinWave: 0}});
  G.runN = QS.get('run') ? Number(QS.get('run')) - 1 : (DAY.runs ?? 0); DAY.runs = G.runN + 1; saveDay();
  newRun(); tutEvent('march');
}
function newRun() { G.runBank = null; G.picks = []; G.gate = G.gateMax; G.wave = 1; G.runN = (G.runN ?? 1) + 1; G.banner = null; G.units = dealHand(); return startPrep(); }
function nextWave() {
  if (!G.banner) return;
  if (G.banner.over) return BENCH ? newRun() : NET ? env.again?.() : openMuster();
  G.embers += G.banner.embers ?? 0;
  G.banner = null; G.wave++;
  openShop();
}
function startPrep() {
  { const L = G.luck; if (G.wave >= LUCK.dryFrom && L.spinWave > 0) { L.dry = L.wonWave ? 0 : L.dry + 1; if (L.dry >= LUCK.dryWaves) { L.force = true; L.dry = 0; } }
    L.wonWave = false; L.earlyUsed = false; L.spinWave = 0; }
  G.judge = isJudge(G.wave) ? (QS.get('jmods') === '1' ? Object.keys(JUDGE)[Math.floor(R() * 4)] : 'sudden') : null;
  G.waveList = rollWave(G.wave);
  for (const m of G.units) if (m.pos) { m.pos = null; m.foe = null; m.fg.flip = false; m.fg.stand(); }
  G.phase = 'prep'; G.spins = 0; G.free = G.base.free; G.holdLeft = G.base.holds; G.holds = [false, false, false]; G.dry = 0; G.shop = null;
  G.coreUse = {}; CORE_W.banned = null; CORE_W.rally = null; Object.assign(G, {bondPlus: {}, vowAtk: 0, lordMark: false, jar: 0, halfNext: false, betArmed: false, hammerArmed: false, mode: null, merc: null, reb: null}); dealNudgeNext();
  for (const u of G.units) { u.alive = true; u.hp = u.max; }
}

const CORE_RAR = {C: {zh: '普通', en: 'Common', col: '#e6e6e6'}, U: {zh: '罕见', en: 'Uncommon', col: '#7fd04a'}, R: {zh: '稀有', en: 'Rare', col: '#8fb4ff'}, L: {zh: '传说', en: 'Legend', col: '#ffb04a'}};
const DRAFT_ODDS = [[75, 20, 5, 0], [70, 22, 7, 1], [64, 25, 9, 2], [58, 27, 12, 3], [52, 29, 15, 4], [46, 31, 17, 6], [40, 33, 20, 7], [35, 35, 22, 8]].map(([C, U, R2, L]) => ({C, U, R: R2, L}));
const SHOP_ITEMS = {
  ...Object.fromEntries(KEYS.map(k => [`c_${k}`, {kind: 'core', rar: 'C', price: 4, icon: k, name: {zh: `${SQUAD[k].name.zh}符核`, en: `${SQUAD[k].name.en} core`}, does: {zh: '它的出现率 +6', en: 'Its weight +6'}, buy: () => { WEIGHTS[k] += 6; }}])),
  c_bell: {kind: 'core', rar: 'C', once: true, per: 1, icon: 'bell', name: {zh: '回声铃', en: 'Echo bell'}, does: {zh: '每波第一次没中线，免费再转一次', en: "A wave's first miss: spin again, free"}, buy: () => {}},
  c_oathshield: {kind: 'core', rar: 'C', once: true, per: 1, icon: 'shield', name: {zh: '守誓者之盾', en: 'Oathguard shield'}, does: {zh: '没中线时，某条线上已有两个相同英雄：锁住这两格，其余格免费重转', en: 'A miss with two alike on a line: they stay, the rest spin again, free'}, buy: () => {}},
  c_cinder: {kind: 'core', rar: 'C', once: true, per: 3, icon: 'ember', name: {zh: '余烬回炉', en: 'Cinder hearth'}, does: {zh: '没中线得 1 余烬，每波最多 3', en: 'A miss: an ember, three a wave'}, buy: () => {}},
  c_mirror: {kind: 'core', rar: 'U', once: true, per: 1, icon: 'mirror', name: {zh: '镜湖', en: 'Mirror lake'}, does: {zh: '没中线时，第三列变成第一列的样子', en: 'A miss: the third reel becomes the first'}, buy: () => {}},
  c_eclipse: {kind: 'core', rar: 'U', once: true, per: 1, icon: 'eclipse', name: {zh: '日蚀之夜', en: 'Night of the Eclipse'}, does: {zh: '没中线时，中间格变成战旗', en: 'A miss: the middle cell turns banner'}, buy: () => {}},
  c_glean: {kind: 'core', rar: 'U', once: true, per: 2, icon: 'coin', name: {zh: '拾遗者', en: 'Gleaner'}, does: {zh: '没中线的转，返还这一转一半的金币', en: "A miss: half the spin's coins back"}, buy: () => {}},
  c_patch: {kind: 'core', rar: 'R', once: true, per: 1, icon: 'scroll', name: {zh: '补缺符', en: 'Mending rune'}, does: {zh: '没中线但某条线只差一格：自动补上那一格', en: 'A miss one cell short of a line: that cell is mended'}, buy: () => {}},
  c_patience: {kind: 'core', rar: 'R', once: true, icon: 'hourglass', name: {zh: '旧王的耐心', en: "The Old King's patience"}, does: {zh: '连续 2 转没中线，下一转必中一线', en: 'After two misses in a row, the next spin wins a line'}, buy: () => {}},
  c_ban: {kind: 'core', rar: 'C', once: true, per: 1, act: 'ban', icon: 'ban', name: {zh: '驱逐令', en: 'Writ of exile'}, does: {zh: '点符核再点一格：那个英雄本波不再出现', en: 'Tap it, then a cell: that hero comes no more this wave'}, buy: () => {}},
  c_totem: {kind: 'core', rar: 'C', once: true, act: 'totem', icon: 'totem', name: {zh: '部落图腾', en: 'Tribe totem'}, does: {zh: '选一个英雄出现率 +4（点符核再点一格可换，开打前）', en: 'One hero +4 weight (tap it, then a cell, to change)'}, buy: () => { CORE_W.totem = 'me'; }},
  c_rally: {kind: 'core', rar: 'C', once: true, icon: 'horn', name: {zh: '召集号', en: 'Rallying horn'}, does: {zh: '吞噬之后，下一转被吞的那个英雄出现率翻倍', en: 'After an absorb, the eaten hero twice as likely next spin'}, buy: () => {}},
  c_vow: {kind: 'core', rar: 'U', once: true, icon: 'crown', name: {zh: '主角之誓', en: "The lead's vow"}, does: {zh: '主角色出现率 +4；主角色每次连线，本波全体攻击 +5%（最多 15%）', en: 'Your main +4 weight; each of its lines +5% attack this wave (15% most)'}, buy: () => { WEIGHTS.me += 4; }},
  c_cascade: {kind: 'core', rar: 'U', once: true, per: 1, icon: 'cascade', name: {zh: '连营', en: 'Linked camps'}, does: {zh: '每波第一次中线后，中线的格子消失、上面落下新图案，能再连一次', en: "A wave's first win: its cells vanish, new ones fall, and may win again"}, buy: () => {}},
  c_swap: {kind: 'core', rar: 'R', once: true, per: 1, act: 'swap', icon: 'swap', name: {zh: '换位令', en: 'Writ of exchange'}, does: {zh: '转完后点符核，再点两格交换', en: 'After a spin, tap it, then two cells to swap'}, buy: () => {}},
  c_hammer: {kind: 'core', rar: 'R', once: true, per: 1, act: 'hammer', icon: 'hammer', name: {zh: '定轴锤', en: 'Axle hammer'}, does: {zh: '点符核后转动：三列由你一列一列停', en: 'Tap it, then spin: you stop the reels one by one'}, buy: () => {}},
  c_firstbanner: {kind: 'core', rar: 'R', once: true, icon: WILD, name: {zh: '首转战旗', en: 'First banner'}, does: {zh: '每波第一转中间格必是战旗', en: "A wave's first spin: a banner in the middle"}, buy: () => {}},
  c_banner_twin: {kind: 'core', rar: 'L', once: true, icon: WILD, name: {zh: '战旗双召', en: 'Banner twins'}, does: {zh: '用到战旗的连线，多召一个同英雄', en: 'A line through a banner brings one more'}, buy: () => {}},
  c_bet: {kind: 'core', rar: 'C', once: true, act: 'bet', icon: 'stack', name: {zh: '加注', en: 'Raise'}, does: {zh: '点符核开关：这一转多付一转的钱，中线召唤数翻倍', en: 'Tap to raise: the spin costs double, its summons double'}, buy: () => {}},
  c_streak: {kind: 'core', rar: 'U', once: true, icon: 'chevron', name: {zh: '乘胜', en: 'Pressing on'}, does: {zh: '和上一转同一个英雄再次中线，多召一个', en: 'The same hero winning again: one more'}, buy: () => {}},
  c_crowd: {kind: 'core', rar: 'R', once: true, per: 1, icon: 'crowd', name: {zh: '群聚', en: 'Muster call'}, does: {zh: '中线的英雄在盘面上有 5 个以上：多召一个，并 +1 星', en: 'A winner with five or more on the board: one more, +1 star'}, buy: () => {}},
  c_bondres: {kind: 'core', rar: 'R', once: true, icon: 'unity', name: {zh: '羁绊共鸣', en: 'Kindred echo'}, does: {zh: '一转里有两条以上同职业的线：本波这个职业的羁绊人数 +1', en: 'Two lines of one trade in a spin: that bond counts one more this wave'}, buy: () => {}},
  c_starspin: {kind: 'core', rar: 'L', once: true, icon: 'star', name: {zh: '星辉转', en: 'Starlit spin'}, does: {zh: '每第 6 转是星辉转，这一转的连线全部 +1 星', en: 'Every 6th spin is starlit: its lines +1 star'}, buy: () => {}},
  c_refund: {kind: 'core', rar: 'U', once: true, per: 1, icon: 'coin', name: {zh: '头彩返还', en: 'First-win rebate'}, does: {zh: '每波第一次中线，返还这一转的金币', en: "A wave's first win: the spin's coins back"}, buy: () => {}},
  c_feedcut: {kind: 'core', rar: 'C', once: true, per: 1, icon: 'fang', name: {zh: '吞噬折扣', en: "Glutton's discount"}, does: {zh: '每波第一次吞噬后，下一转半价', en: "A wave's first absorb: the next spin half price"}, buy: () => {}},
  c_merc: {kind: 'core', rar: 'C', once: true, per: 1, act: 'merc', icon: 'scroll', name: {zh: '雇佣契约', en: 'Sellsword contract'}, does: {zh: '点符核花 4 金币，从 3 个 1 星英雄里挑一个上场（一局 3 次）', en: 'Tap it, 4 coins: one of three heroes at one star (three a run)'}, buy: () => {}},
  c_jar: {kind: 'core', rar: 'U', once: true, icon: 'jar', name: {zh: '赏金罐', en: 'Bounty jar'}, does: {zh: '每条中线往罐里存 1 金币（最多 5）；守住这波拿走，失守全丢', en: 'A coin a line into the jar (5 most); hold the wave to take it'}, buy: () => {}},
  c_benming: {kind: 'core', rar: 'R', once: true, icon: 'flower', name: {zh: '本命共鸣', en: 'Own-class echo'}, does: {zh: '场上已转本命职业的英雄，再连线时 +1 星', en: 'A hero already in its own class: its lines +1 star'}, buy: () => {}},
  c_lordmark: {kind: 'core', rar: 'L', once: true, need: () => MAIN.role === 'lord', icon: 'dagger', name: {zh: '魔王之印', en: "The lord's mark"}, does: {zh: '主角色连线时，本波吸血翻倍', en: "Your main's line: lifesteal doubled this wave"}, buy: () => {}},
  c_echo: {kind: 'core', rar: 'L', once: true, act: 'echo', icon: 'shell', name: {zh: '回响之核', en: 'Echo shell'}, does: {zh: '点符核再点另一个"每波几次"的符核：它每波多用一轮', en: 'Tap it, then another per-wave core: that one twice the uses'}, buy: () => { G.echo = G.cores.find(k => SHOP_ITEMS[k]?.per) ?? null; }},
  c_banner_seed: {kind: 'core', rar: 'C', price: 4, icon: WILD, name: {zh: '战旗种子', en: 'Banner seed'}, does: {zh: '每格约 3% 出现部落战旗，可叠加', en: 'About 3% a cell for the banner, stacks'}, buy: () => { WEIGHTS[WILD] += 3; }},
  c_banner_every: {kind: 'core', rar: 'U', price: 6, once: true, icon: WILD, name: {zh: '战旗号令', en: 'Banner order'}, does: {zh: '每第 5 转必出一面战旗', en: 'Every 5th spin brings a banner'}, buy: () => { G.base.bannerEvery = true; }},
  c_banner_crown: {kind: 'core', rar: 'R', price: 6, once: true, icon: WILD, name: {zh: '战旗加冕', en: 'Banner crown'}, does: {zh: '用到战旗的召唤多一星', en: 'A summon through a banner +1 star'}, buy: () => { G.base.bannerCrown = true; }},
  c_runes: {kind: 'core', rar: 'U', price: 5, icon: 'shadow', name: {zh: '元素符核', en: 'Element core'}, does: {zh: '三种属性符出现率翻倍', en: 'Element runes twice as likely'}, buy: () => { for (const r of RUNES) WEIGHTS[r] *= 2; }},
  c_free: {kind: 'core', rar: 'R', price: 7, once: true, icon: 'coin', name: {zh: '旧王的赏钱', en: "The Old King's purse"}, does: {zh: '每波多一次免费转动', en: 'One more free spin a wave'}, buy: () => { G.base.freeSpins++; }},
  c_nudge: {kind: 'core', rar: 'C', price: 4, icon: 'nudge', name: {zh: '活动转轴', en: 'Loose axle'}, does: {zh: '每波挪列 +1', en: '+1 nudge a wave'}, buy: () => { G.base.free++; }},
  c_preview: {kind: 'core', rar: 'C', once: true, icon: 'eye', name: {zh: '挪列预告', en: 'Reel glass'}, does: {zh: '每列上方显示挪下来会是哪个图案', en: 'Over each reel, what a nudge brings in'}, buy: () => {}},
  c_nudgegold: {kind: 'core', rar: 'C', once: true, per: 2, icon: 'ember', name: {zh: '挪金', en: 'Shifting embers'}, does: {zh: '每挪一次得 1 余烬，每波最多 2', en: 'An ember a nudge, two a wave'}, buy: () => {}},
  c_loop: {kind: 'core', rar: 'U', once: true, icon: 'nudge', name: {zh: '环轴', en: 'Looped axle'}, does: {zh: '挪出去的图案从另一头回来，不出新图案', en: 'What a nudge pushes out comes back at the other end'}, buy: () => {}},
  c_hold: {kind: 'core', rar: 'U', price: 5, once: true, icon: 'nudge', name: {zh: '逆转轴', en: 'Reverse axis'}, does: {zh: '挪列可以往上挪', en: 'Nudges may go up'}, buy: () => { G.base.reverse = true; }},
  c_rebound: {kind: 'core', rar: 'R', once: true, per: 1, icon: 'nudge', name: {zh: '回弹轴', en: 'Rebound axle'}, does: {zh: '挪完一列，可以马上再挪同一列一次', en: 'A nudged reel may be nudged once more at once'}, buy: () => {}},
  c_bannerreel: {kind: 'core', rar: 'R', once: true, icon: WILD, name: {zh: '战旗轴', en: 'Banner reel'}, does: {zh: '每转随机一列，下一个挪进来的是战旗', en: 'Each spin, one reel: the next nudge brings a banner'}, buy: () => {}},
  c_crownreel: {kind: 'core', rar: 'L', once: true, icon: 'crown', name: {zh: '金冠轴', en: 'Crowned axle'}, does: {zh: '挪出新的连线时，不扣挪列次数', en: 'A nudge that makes a new line is not spent'}, buy: () => {}},
  r_fire: {kind: 'relic', tier: 'C', price: 5, icon: 'fire', name: {zh: '不灭营火', en: 'Undying fire'}, does: {zh: '战斗中每 6 秒回复 2% / 3% / 4% 生命', en: '2% / 3% / 4% health every 6 s'}, buy: () => {}},
  r_gate: {kind: 'relic', tier: 'C', price: 6, icon: 'gate', name: {zh: '加固栅栏', en: 'Braced palisade'}, does: {zh: '营门上限 +1 / +2 / +3，并回满', en: 'Gate +1 / +2 / +3, and mended'}, buy: () => { G.gateMax += 1; G.gate = G.gateMax; }},
  r_shadow: {kind: 'relic', tier: 'C', price: 6, icon: 'shadow', name: {zh: '骨髓护符', en: 'Marrow charm'}, does: {zh: '全体暗抗 +15% / 25% / 35%', en: 'Shadow res +15% / 25% / 35%'}, buy: () => {}},
  r_flag: {kind: 'relic', tier: 'C', price: 6, icon: 'banner', name: {zh: '指挥旗', en: 'Command flag'}, does: {zh: '上场名额 +1 / +2', en: 'Places +1 / +2'}, buy: () => {}},
  r_horn: {kind: 'relic', tier: 'C', price: 7, icon: 'horn', name: {zh: '战号', en: 'War horn'}, does: {zh: '全体伤害 +8% / 12% / 16%', en: 'All damage +8% / 12% / 16%'}, buy: () => {}},
  m_axe: {kind: 'relic', tier: 'C', icon: 'book_axe', name: {zh: '斧谱', en: 'Axe manual'}, does: {zh: '樵夫攻击 +6% / 9% / 12%', en: 'Woodcutters attack +6% / 9% / 12%'}, buy: () => {}},
  m_chisel: {kind: 'relic', tier: 'C', icon: 'book_chisel', name: {zh: '凿谱', en: 'Chisel manual'}, does: {zh: '矿工生命 +6% / 9% / 12%', en: 'Miners health +6% / 9% / 12%'}, buy: () => {}},
  m_arrow: {kind: 'relic', tier: 'C', icon: 'book_arrow', name: {zh: '箭谱', en: 'Arrow manual'}, does: {zh: '猎人攻速 +5% / 8% / 11%', en: 'Hunters speed +5% / 8% / 11%'}, buy: () => {}},
  m_herb: {kind: 'relic', tier: 'C', icon: 'book_herb', name: {zh: '药谱', en: 'Herb manual'}, does: {zh: '治疗量 +8% / 12% / 16%', en: 'Heals +8% / 12% / 16%'}, buy: () => {}},
  m_plan: {kind: 'relic', tier: 'C', icon: 'book_plan', name: {zh: '图谱', en: 'Builder manual'}, does: {zh: '工匠受到伤害 −5% / 8% / 11%', en: 'Builders take −5% / 8% / 11%'}, buy: () => {}},
  r_barricade: {kind: 'relic', tier: 'C', icon: 'barricade', name: {zh: '断木拒马', en: 'Felled barricade'}, does: {zh: '每波开打时中路横一根拒马，挡住怪 3 / 4 / 5 秒', en: 'Each wave a barricade holds the middle row 3 / 4 / 5 s'}, buy: () => {}},
  r_caltrops: {kind: 'relic', tier: 'C', icon: 'caltrops', name: {zh: '营门蒺藜', en: 'Gate caltrops'}, does: {zh: '走到营门前的怪减速 30% / 40% / 50%', en: 'Foes near the gate slowed 30% / 40% / 50%'}, buy: () => {}},
  r_wake: {kind: 'relic', tier: 'C', icon: 'wake', name: {zh: '醒神草', en: 'Wakeleaf'}, does: {zh: '被恐惧、冰封、眩晕的单位早醒 0.5 / 0.8 / 1 秒', en: 'Dread, frost and stuns end 0.5 / 0.8 / 1 s sooner'}, buy: () => {}},
  r_watchhorn: {kind: 'relic', tier: 'C', icon: 'horn', name: {zh: '守夜号角', en: 'Watch horn'}, does: {zh: '每波第一次漏怪时，全体攻速 +20% / 30% / 40%，4 秒', en: "A wave's first leak: speed +20% / 30% / 40% for 4 s"}, buy: () => {}},
  r_oath: {kind: 'relic', tier: 'U', icon: 'oath', name: {zh: '旧王的誓言', en: "The Old King's oath"}, does: {zh: '上场名额每空 1 个，全体攻击 +6% / 10%', en: '+6% / 10% attack for each empty place'}, buy: () => {}},
  r_pact: {kind: 'relic', tier: 'U', icon: 'dagger', name: {zh: '血契匕首', en: 'Blood-pact dagger'}, does: {zh: '全体攻击 +30% / 40%，受到的治疗减半', en: 'Attack +30% / 40%, heals received halved'}, buy: () => {}},
  r_whistle: {kind: 'relic', tier: 'U', icon: 'whistle', name: {zh: '骨哨', en: 'Bone whistle'}, does: {zh: '击杀溢出的伤害 50% / 80% 存起来，下一个首领出场时一次打出', en: '50% / 80% of overkill stored for the next boss'}, buy: () => {}},
  r_eyrie: {kind: 'relic', tier: 'R', icon: 'tower', name: {zh: '鹰巢哨塔', en: 'Eyrie tower'}, does: {zh: '后排中间那格成哨塔：弓手站上去攻击 +30%，近战怪打不到它', en: 'The back middle place a tower: an archer there +30% attack, out of melee reach'}, buy: () => {}},
  r_forge: {kind: 'relic', tier: 'R', icon: 'forge', name: {zh: '熔炉余火', en: 'Forge cinders'}, does: {zh: '溢出的治疗累计满一个单位的最大生命，余烬 +1', en: "Overheal: an ember for each unit's full health of it"}, buy: () => {}},
  r_totem: {kind: 'relic', tier: 'R', icon: 'totem', name: {zh: '图腾柱', en: 'Totem post'}, does: {zh: '营门前立图腾：碰到的怪每 2 秒受指挥官攻击 60% 的伤害，部落图腾每级再 +10%', en: "At the gate: foes take 60% of the commander's attack every 2 s, +10% a tribe totem level"}, buy: () => {}},
  r_boar: {kind: 'relic', tier: 'L', icon: 'boar', name: {zh: '驯野猪', en: 'Tamed boar'}, does: {zh: '每波开打时野猪沿中路冲出，撞退路上的怪，造成指挥官攻击 100% 的伤害', en: "Each wave a boar charges the middle row: 100% of the commander's attack, knocked back"}, buy: () => {}},
  r_unity: {kind: 'relic', tier: 'L', icon: 'unity', name: {zh: '联盟徽记', en: 'Alliance crest'}, does: {zh: '场上每有 1 种职业暴击 +3%，5 种都在时 +20%', en: '+3% crit per role on the field, +20% with all five'}, buy: () => {}},
  r_crate: {kind: 'relic', tier: 'L', icon: 'crate', name: {zh: '流浪商人的货箱', en: "Wanderer's crate"}, does: {zh: '每波随机借 1 件你没有的遗物，满级，只用这一波', en: "Each wave a relic you lack, lent at its top level"}, buy: () => {}},
  r_anvil: {kind: 'relic', tier: 'L', icon: 'anvil', name: {zh: '沉重铁砧', en: 'Heavy anvil'}, does: {zh: '全体生命 +35%，攻速 −15%', en: 'Health +35%, speed −15%'}, buy: () => {}},
};
function dealShop() {
  const pool = Object.keys(SHOP_ITEMS).filter(k => SHOP_ITEMS[k].kind === 'relic' && ownedLv(k) < RELIC_LV[k].length);
  const out = [];
  while (out.length < 4 && pool.length) { const tot = pool.reduce((x, k) => x + TIER_ODDS[SHOP_ITEMS[k].tier], 0); let at = R() * tot; const i = Math.max(0, pool.findIndex(k => (at -= TIER_ODDS[SHOP_ITEMS[k].tier]) < 0)); out.push(pool.splice(i, 1)[0]); }
  return out.map(k => ({k, sold: false}));
}
function openShop() { G.phase = 'shop'; G.shop = {offers: dealShop(), rerolls: 0, t0: G.t}; }
function dealDraft() {
  const pool = Object.keys(SHOP_ITEMS).filter(k => { const it = SHOP_ITEMS[k]; return it.kind === 'core' && !(it.once && G.cores.includes(k)) && (!it.need || it.need()); });
  const odds = DRAFT_ODDS[Math.min(DRAFT_ODDS.length - 1, Math.max(0, G.coreN - 1))], out = [];
  while (out.length < 3 && pool.length) {
    const rars = Object.keys(CORE_RAR).filter(r => pool.some(k => SHOP_ITEMS[k].rar === r)), tot = rars.reduce((x, r) => x + odds[r], 0);
    let at = R() * tot, rar = rars.find(r => (at -= odds[r]) < 0) ?? rars[0];
    const of = pool.filter(k => SHOP_ITEMS[k].rar === rar), k = of[Math.floor(R() * of.length)];
    out.push(k); pool.splice(pool.indexOf(k), 1);
  }
  return out.map(k => ({k, sold: false}));
}
function openDraft() { G.draftDue = false; G.phase = 'draft'; G.shop = {offers: dealDraft(), rerolls: 0, t0: G.t, draft: true}; SND.scroll(); }
function take(o) { const it = SHOP_ITEMS[o.k]; it.buy(); G.cores.push(o.k); SND.stamp(); G.shop = null; G.phase = 'prep'; }
function buy(o) {
  const it = SHOP_ITEMS[o.k], price = it.kind === 'relic' ? relicPrice(o.k) : it.price;
  if (o.sold || G.embers < price) return;
  G.embers -= price; o.sold = true; it.buy(); SND.coin(); SND.stamp();
  (it.kind === 'core' ? G.cores : G.relics).push(o.k);
  refreshUnits();
}
function reroll() {
  const cost = 1 + G.shop.rerolls;
  if (G.embers < cost) return;
  G.embers -= cost; G.shop.rerolls++; G.shop.offers = G.shop.draft ? dealDraft() : dealShop(); G.shop.t0 = G.t; SND.shuffle();
}

const texts = [];
function say(text, x, y, {size = 8, col = '#e6e6e6', align = 'left', shadow = INK, base = 'top', font = 'px', wrap = 0} = {}) { texts.push({text: String(text), x, y, size, col, align, shadow, base, font, wrap}); }
const cellCenter = (r, col) => [WIN.x + col * COLW + TILE / 2, WIN.y + r * STEP + TILE / 2];
const hits = [];
function region(x, y, w2, h2, on, extra = {}) { hits.push({x, y, w: w2, h: h2, on, ...extra}); }
const over = (x, y, w2, h2) => G.hover && G.hover[0] >= x && G.hover[0] < x + w2 && G.hover[1] >= y && G.hover[1] < y + h2;

function button(b, face, label, {sub = null, disabled = false, on = null, glow = false} = {}) {
  const hov = over(b.x, b.y, b.w, b.h) && !disabled, down = hov && G.mouseDown;
  const P = face === 'y' ? ['#3a2f00', '#c48412', '#fcd535', '#ffe066', '#fff6c4'] : face === 'j' ? ['#02140c', '#06603c', '#0ecb81', '#6ff0b8', '#c8ffe6'] : ['#09080d', '#211e2c', '#2e2a3c', '#433e56', '#5d5774'];
  const y = b.y + (down ? 2 : 0), h2 = b.h - (down ? 2 : 0);
  if (glow && !disabled) { g.fillStyle = face === 'y' ? `rgba(252,213,53,${0.10 + 0.06 * Math.sin(G.t * 4)})` : `rgba(14,203,129,${0.10 + 0.05 * Math.sin(G.t * 4)})`; g.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8); }
  g.fillStyle = INK; g.fillRect(b.x, b.y + 2, b.w, b.h);
  g.fillStyle = disabled ? '#2a2a2a' : P[0]; g.fillRect(b.x, y, b.w, h2);
  g.fillStyle = disabled ? '#3a3a3a' : hov ? P[3] : P[2]; g.fillRect(b.x + 1, y + 1, b.w - 2, h2 - 2);
  g.fillStyle = disabled ? '#444' : P[4]; g.fillRect(b.x + 1, y + 1, b.w - 2, 1); g.fillStyle = disabled ? '#444' : P[3]; g.fillRect(b.x + 1, y + 2, 1, h2 - 4);
  g.fillStyle = disabled ? '#222' : P[1]; g.fillRect(b.x + 1, y + h2 - 3, b.w - 2, 2);
  const ink = disabled ? '#666' : face === 'y' || face === 'j' ? '#140a02' : '#e6e6e6';
  if (ICONS[label]) { const I = ICONS[label], ix = Math.round(b.x + b.w / 2 - I[0].length / 2), iy = Math.round(y + h2 / 2 - I.length / 2); I.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') px(g, ix + i, iy + j, ch === 'x' ? ink : INK); })); }
  else say(label, b.x + b.w / 2 - (sub != null ? 10 : 0), y + h2 / 2 - 1, {size: 12, col: ink, align: 'center', base: 'middle', shadow: face === 'y' || face === 'j' ? null : INK});
  if (sub != null) { drawCoin(b.x + b.w / 2 + 18, y + h2 / 2 - 4, 8); say(sub, b.x + b.w / 2 + 28, y + h2 / 2 - 1, {size: 12, col: ink, base: 'middle', shadow: null}); }
  if (!disabled && on) region(b.x, b.y, b.w, b.h, on);
}
const ICONS = {
  up: ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx'], lock: ['.xxx.', 'x...x', 'x...x', 'xxxxx', 'xx.xx', 'xxxxx'], down: ['xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  check: ['......x', '.....xx', 'x...xx.', 'xx.xx..', '.xxx...', '..x....'],
  on: ['..x....', '.xx..x.', 'xxx.x.x', 'xxx.x.x', '.xx..x.', '..x....'], off: ['..x....', '.xx....', 'xxx.x.x', 'xxx..x.', '.xx.x.x', '..x....'],
};
const STAR5 = ['..x..', '.xxx.', 'xxxxx', '.xxx.', '.x.x.'];
const COIN8 = ['..yyyy..', '.yYYYYy.', 'yYwYYYYo', 'yYYooYYo', 'yYYooYYo', 'yYYYYYYo', '.oYYYYo.', '..oooo..'];
function drawCoin(x, y, s = 8) { COIN8.forEach((row, j) => [...row].forEach((ch, i) => { const col = {y: '#c48412', Y: '#f0b424', w: '#fff6c4', o: '#86520c'}[ch]; if (col) px(g, x + i * s / 8, y + j * s / 8, col, Math.ceil(s / 8), Math.ceil(s / 8)); })); }
function heart(x, y, on) {
  const H = ['.rr.rr.', 'rRRrRRr', 'rRRRRRr', '.rRRRr.', '..rRr..', '...r...'];
  H.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; px(g, x + i, y + j, on ? (ch === 'R' ? (i < 3 && j < 2 ? '#ff9a8a' : '#f6465d') : '#8c1420') : (ch === 'R' ? '#2a1418' : '#140a0c')); }));
}
function pip(x, y, w2, h2, state) {
  const col = state === 'done' ? ['#06603c', '#0ecb81'] : state === 'now' ? ['#c48412', '#fcd535'] : state === 'boss' ? ['#4a0b12', '#2a0e12'] : state === 'judge' ? ['#3a1440', '#26102c'] : ['#16141e', '#211e2c'];
  px(g, x, y, INK, w2, h2); px(g, x + 1, y + 1, col[1], w2 - 2, h2 - 2); px(g, x + 1, y + h2 - 2, col[0], w2 - 2, 1);
}

const TUT_KEY = 'rw-tut';
const fieldRect = () => ({x: FX0, y: FY0, w: FW, h: FH});
const TUT_STEPS = [
  {id: 'welcome', when: () => G.phase === 'muster', poster: true},
  {id: 'pick', when: () => G.phase === 'muster', rect: () => ({x: 14, y: 36, w: 612, h: 272}), allow: true, wait: 'next', at: {x: 176, y: 294},
    zh: '主角之外再选 5 位英雄上阵，每种职业一位。', en: 'Pick 5 heroes besides your main, one of each trade.'},
  {id: 'march', when: () => G.phase === 'muster', rect: () => ({x: 512, y: 322, w: 112, h: 28}), allow: true, wait: 'march',
    zh: '选好了就出征。', en: 'Ready? March.'},
  {id: 'spin', when: () => G.phase === 'prep' && !G.reels.some(r => r.spinning) && !G.orbs.length && !(G.grid && G.lines.length), rect: () => SPIN_BTN, allow: true, wait: 'spin', rig: true, at: {x: 214, y: 276},
    zh: '转动符轮：一行三格相同，就召唤那位英雄。', en: 'Spin: three alike in a line summons that hero.'},
  {id: 'line', when: () => G.phase === 'prep' && G.grid && !G.reels.some(r => r.spinning) && G.lines.every(l => G.t >= l.at + 0.3), rect: () => WIN, wait: 'next', at: {x: 214, y: 120},
    zh: '连上了！连得越多召得越多，两条线交叉的格子还会升星。', en: 'A line! More lines, more heroes; a cell on two lines adds a star.',
    alt: () => !G.lines.length && {zh: '这次没连上。再转一次试试。', en: 'No line this time. Spin again.'}},
  {id: 'collect', when: () => G.phase === 'prep' && G.grid && G.lines.length, rect: () => SPIN_BTN, allow: true, wait: 'collect', at: {x: 214, y: 276}, skip: () => G.grid && !G.lines.length,
    zh: '点召唤，把英雄送上战场。', en: 'Summon to send them to the field.'},
  {id: 'field', when: () => G.phase === 'prep' && !G.orbs.length && !G.reels.some(r => r.spinning), rect: fieldRect, wait: 'next',
    zh: '鼠标移到英雄身上看属性，按住拖动可以换位置。', en: 'Hover a hero for its numbers; drag to move it.'},
  {id: 'absorb', when: () => G.phase === 'prep' && !G.orbs.length, rect: fieldRect, wait: 'next',
    zh: '把一位英雄拖到另一位身上就是吞噬：等级变高，同一位英雄还能升星。', en: 'Drag one hero onto another to absorb it: it levels up, and the same hero adds a star.'},
  {id: 'nudge', when: () => G.phase === 'prep' && !G.orbs.length, rect: () => ({x: WIN.x, y: NUDGE_Y - 1, w: WIN.w, h: 16}), wait: 'next', at: {x: 214, y: 210},
    zh: '差一格时，用这里把一列往下挪一格。每波一次。', en: 'One short? Nudge a column down a cell, once a wave.'},
  {id: 'core', when: () => G.phase === 'prep' && !G.orbs.length, rect: () => ({x: FX0 + 4, y: BAND.y - 1, w: 26, h: 24}), wait: 'next',
    zh: '这是离下一卷符核还要转几次。符核三选一，会改变转盘的结果。', en: 'Spins to the next core. Pick one of three; cores bend the wheel.'},
  {id: 'fight', when: () => G.phase === 'prep' && !G.orbs.length && !G.picks?.length, rect: () => ({x: TRAY.x + 330, y: TRAY.y + 22, w: 74, h: 28}), wait: 'fight', soft: true,
    zh: '准备好就开打。每波花 6.5 行动力，英雄会自己战斗。', en: 'Ready? Fight. A wave costs 6.5 action points; heroes fight on their own.'},
  {id: 'defend', when: () => G.phase === 'fight', wait: 'next', soft: true, auto: 7,
    zh: '怪物冲向左边的营门。英雄全倒或营门被破，这波就失守。', en: 'Creatures charge the gate on the left. Lose every hero or the gate and the wave falls.'},
  {id: 'won', when: () => G.banner && !G.banner.end && G.t - G.banner.t0 > 0.8, rect: fieldRect, wait: 'next', at: {x: 6, y: 236},
    zh: '守住了！每波返还金币；经验和战利品攒到这局结束一起发。', en: 'Held! Each wave returns coins; XP and spoils pay out when the run ends.',
    alt: () => !G.banner?.held && {zh: '这波没守住，不要紧，下一波再来。', en: 'The wave fell. No matter: on to the next.'}},
  {id: 'shop', when: () => G.phase === 'shop', rect: fieldRect, wait: 'next', at: {x: 6, y: 236},
    zh: '营地商店：用余烬买遗物，整局有效。', en: 'Camp shop: spend embers on relics that last the run.'},
  {id: 'waves', when: () => G.phase === 'prep' && !G.banner, rect: () => ({x: FX0 + FW / 2 - 115, y: BAND.y + 1, w: 170, h: 20}), wait: 'next',
    zh: '第 5、15、25 波是审判，第 10、20、30 波是首领：这几波失守，这局直接结束。', en: 'Waves 5, 15, 25 are judgements, 10, 20, 30 bosses: lose one and the run ends.'},
  {id: 'end', when: () => G.phase === 'prep' || !!G.banner?.end, wait: 'next', last: true,
    zh: '行动力不够时可以结算离开，按守住的波数抽奖，守得越远抽得越多。剩下的就靠你了！', en: 'Short on action points? Settle and leave: draws by the waves held, more the further you go. The rest is yours!'},
];
const tutDone = () => { try { return localStorage.getItem(TUT_KEY) === 'done'; } catch { return false; } };
G.tut = HEADLESS || tutDone() || QS.get('tut') === '0' ? null : {i: 0, t0: 0};
function tutStep() { if (!G.tut) return null; let S2 = TUT_STEPS[G.tut.i]; while (S2?.skip?.()) { G.tut.i++; S2 = TUT_STEPS[G.tut.i]; } return S2 ?? null; }
function tutEnd() { G.tut = null; G.tutView = null; try { localStorage.setItem(TUT_KEY, 'done'); } catch {} }
function tutNext() { if (!G.tut) return; const S2 = TUT_STEPS[G.tut.i]; if (S2?.last) { tutEnd(); SND.starUp(); return; }
  if (S2?.id === 'line' && !G.lines.length) { G.tut.i = TUT_STEPS.findIndex(s => s.id === 'spin'); G.tut.shown = false; return; }
  G.tut.i++; G.tut.shown = false;
}
function tutEvent(name) { const S2 = tutStep(); if (S2 && S2.wait === name) tutNext(); }
function tutStart() { G.tut = {i: G.phase === 'muster' ? 1 : 3, t0: G.t}; SND.click(); }
const tutRig = () => tutStep()?.rig === true;
function drawTut() {
  G.tutView = null;
  let S2 = tutStep(); if (!S2) return;
  if (G.banner?.end && !S2.last) { G.tut.i = TUT_STEPS.length - 1; S2 = tutStep(); }
  if (!S2.when()) return;
  if (!G.tut.shown) { G.tut.shown = true; G.tut.t0 = G.t; if (!S2.poster) SND.hover(); }
  if (S2.auto && G.t - G.tut.t0 > S2.auto) { tutNext(); return; }
  const mark = texts.length;
  G.tutCover = [];
  if (S2.poster) { drawTutPoster(); G.tutView = {mark, hole: null, block: true, cover: G.tutCover}; return; }
  const R0 = S2.rect?.() ?? null, k = Math.min(1, (G.t - G.tut.t0) / 0.25);
  if (!S2.soft) {
    g.fillStyle = `rgba(4,3,8,${0.7 * k})`;
    if (R0) { const x0 = R0.x - 3, y0 = R0.y - 3, x1 = R0.x + R0.w + 3, y1 = R0.y + R0.h + 3;
      g.fillRect(0, 0, LW, y0); g.fillRect(0, y1, LW, LH - y1); g.fillRect(0, y0, x0, y1 - y0); g.fillRect(x1, y0, LW - x1, y1 - y0); }
    else g.fillRect(0, 0, LW, LH);
  }
  if (R0) {
    const p = 0.5 + 0.5 * Math.sin(G.t * 5), x0 = R0.x - 3, y0 = R0.y - 3, wd = R0.w + 6, ht = R0.h + 6;
    g.fillStyle = `rgba(255,224,102,${0.35 + 0.4 * p})`; g.fillRect(x0, y0, wd, 1); g.fillRect(x0, y0 + ht - 1, wd, 1); g.fillRect(x0, y0, 1, ht); g.fillRect(x0 + wd - 1, y0, 1, ht);
    const c = 5 + Math.round(p * 2);
    for (const [bx, by, sx, sy] of [[x0 - 2, y0 - 2, 1, 1], [x0 + wd + 1, y0 - 2, -1, 1], [x0 - 2, y0 + ht + 1, 1, -1], [x0 + wd + 1, y0 + ht + 1, -1, -1]]) {
      px(g, Math.min(bx, bx + sx * (c - 1)), by, '#ffe066', c, 2); px(g, bx - (sx < 0 ? 1 : 0), Math.min(by, by + sy * (c - 1)), '#ffe066', 2, c); }
  }
  drawTutCard(S2, R0, k);
  G.tutView = {mark, hole: R0, block: !S2.soft, allow: !!S2.allow, cover: G.tutCover};
}
function drawTutCard(S2, R0, k) {
  const A = S2.alt?.() || S2, text = A[lang] ?? A.zh, I = IMP, cw = 236, ch = 62;
  let x = R0 ? Math.round(R0.x + R0.w / 2 - cw / 2) : Math.round(FX0 + FW / 2 - cw / 2), y = !R0 ? FY0 + 34 : R0.h > 150 ? R0.y + 30 : R0.y + R0.h / 2 > 180 ? R0.y - ch - 12 : R0.y + R0.h + 12;
  if (S2.soft && !R0) y = FY0 + 30;
  if (S2.at) ({x, y} = S2.at);
  x = Math.max(6, Math.min(LW - cw - 6, x)); y = Math.max(6, Math.min(LH - ch - 6, y)) + Math.round((1 - backOut(k)) * 8);
  G.tutCover.push({x: x - 1, y: y - 1, w: cw + 2, h: ch + 2});
  px(g, x - 1, y - 1, I.ink, cw + 2, ch + 2); px(g, x, y, I.edge, cw, ch); px(g, x + 1, y + 1, I.fill, cw - 2, ch - 2); px(g, x + 1, y + 1, '#5a4670', cw - 2, 1);
  const face = impFace(G.t - G.tut.t0 < 0.6 ? 'laugh' : 'idle', (G.t % 4) < 0.12), fs = Math.min(1, 40 / face.height);
  g.drawImage(face, x + 4, y + Math.round((ch - face.height * fs) / 2) - 4, Math.round(face.width * fs), Math.round(face.height * fs));
  say(text, x + 54, y + 7, {size: 8, col: '#f0e8ff', wrap: cw - 62});
  const step = TUT_STEPS.indexOf(S2), total = TUT_STEPS.length - 1;
  for (let i = 1; i <= total; i++) px(g, x + 54 + (i - 1) * 4, y + ch - 9, i <= step ? '#ffe066' : '#3a2f4c', 2, 2);
  tutKey({x: x + cw - 112, y: y + ch - 19, w: 54, h: 15}, 'g', w('tutSkip'), tutEnd);
  if (S2.wait === 'next') tutKey({x: x + cw - 54, y: y + ch - 19, w: 48, h: 15}, 'y', S2.last ? w('tutDone') : w('tutNext'), tutNext, true);
}
function tutKey(b, face, label, on, glow = false) { button(b, face, label, {on, glow}); hits[hits.length - 1].tut = true; }
function drawTutPoster() {
  const k = Math.min(1, (G.t - G.tut.t0) / 0.5), cx = 320, cy = 150;
  g.fillStyle = `rgba(4,3,8,${0.82 * k})`; g.fillRect(0, 0, LW, LH);
  const pw = 300, ph = 230, x0 = cx - pw / 2, y0 = 60 + Math.round((1 - backOut(k)) * 20);
  G.tutCover.push({x: x0 - 2, y: y0 - 2, w: pw + 4, h: ph + 4});
  px(g, x0 - 2, y0 - 2, INK, pw + 4, ph + 4); px(g, x0, y0, '#2a1f3a', pw, ph); px(g, x0 + 1, y0 + 1, '#3a2d50', pw - 2, 1);
  for (let i = 0; i < pw; i += 6) { px(g, x0 + i, y0 - 2, BRASS[i % 12 ? 3 : 5], 3, 2); px(g, x0 + i, y0 + ph, BRASS[1], 3, 2); }
  g.save(); g.beginPath(); g.rect(x0, y0, pw, ph); g.clip();
  for (let i = 0; i < 12; i++) { const a = G.t * 0.35 + (i * Math.PI) / 6; g.fillStyle = `rgba(201,168,255,${0.07 * k})`; g.beginPath(); g.moveTo(cx, y0 + 78);
    g.lineTo(cx + Math.cos(a) * 260, y0 + 78 + Math.sin(a) * 260); g.lineTo(cx + Math.cos(a + 0.2) * 260, y0 + 78 + Math.sin(a + 0.2) * 260); g.closePath(); g.fill(); }
  seed = 7; for (let i = 0; i < 26; i++) { const sx = x0 + Math.floor(rnd() * pw), sy = y0 + Math.floor(rnd() * ph), tw = Math.sin(G.t * (2 + rnd() * 3) + i);
    if (tw > 0.3) { px(g, sx, sy, tw > 0.85 ? '#fff6c4' : '#c9a8ff'); if (tw > 0.85) { px(g, sx - 1, sy, '#c9a8ff'); px(g, sx + 1, sy, '#c9a8ff'); px(g, sx, sy - 1, '#c9a8ff'); px(g, sx, sy + 1, '#c9a8ff'); } } }
  g.restore();
  const face = impFace(Math.sin(G.t * 1.3) > 0.7 ? 'laugh' : 'idle', (G.t % 3.5) < 0.12), bob = Math.round(Math.sin(G.t * 2.4) * 2);
  g.drawImage(face, Math.round(cx - face.width), y0 + 30 + bob, face.width * 2, face.height * 2);
  say(w('tutTitle'), cx, y0 + 150, {size: 22, col: '#ffe066', align: 'center', base: 'middle', shadow: '#6a2c00'});
  say(w('tutSub'), cx, y0 + 174, {size: 8, col: '#e6dcff', align: 'center', base: 'middle'});
  tutKey({x: cx - 100, y: y0 + ph - 38, w: 120, h: 26}, 'y', w('tutGo'), () => { SND.click(); tutNext(); }, true);
  tutKey({x: cx + 28, y: y0 + ph - 38, w: 72, h: 26}, 'g', w('tutSkip'), tutEnd);
}
function draw(dt) {
  texts.length = 0; hits.length = 0;
  const sh = G.shake > 0 ? [Math.round((Math.random() - 0.5) * G.shake), Math.round((Math.random() - 0.5) * G.shake)] : [0, 0];
  G.shake = Math.max(0, G.shake - dt * 14);
  g.save(); g.translate(sh[0], sh[1]);
  g.fillStyle = '#050407'; g.fillRect(-8, -8, LW + 16, LH + 16);
  g.drawImage(field, FX0, FY0);
  seed = 99;
  for (let i = 0; i < 46; i++) { const x = FX0 + Math.floor(rnd() * FW), y = FY0 + Math.floor(rnd() * 80), tw = Math.sin(G.t * (1 + rnd() * 2) + i) > 0.6; px(g, x, y, tw ? '#e8e6ff' : '#6a6e9a'); }
  for (let b = 0; b < 3; b++) { const y = FY0 + 150 + b * 26, off = (G.t * (6 + b * 3)) % 160; g.fillStyle = `rgba(150,160,200,${0.045 - b * 0.01})`; for (let x = -160; x < FW; x += 160) g.fillRect(FX0 + x + off, y, 110, 6 + b * 2); }
  g.drawImage(chrome, 0, 0);

  drawHead();
  const money = (x, y, icon, n, col) => { px(g, x, y, INK, 56, 15); px(g, x + 1, y + 1, '#2c2434', 54, 13); px(g, x + 1, y + 1, '#4a3f55', 54, 1); px(g, x + 2, y + 2, INK, 11, 11); icon(x + 3, y + 3); say(n, x + 52, y + 8, {size: 8, col, align: 'right', base: 'middle'}); };
  money(CAB.x + 8, 32, (x, y) => drawArt(g, emblems.i_ember, x - 3, y - 3, 0.6), G.embers, '#ffb07a');
  money(CAB.x + CAB.w - 64, 32, (x, y) => drawCoin(x, y, 9), G.coins.toLocaleString('en'), '#ffe066');
  if (!barCoin) { barCoin = coinFx(); barCoin.options.x = -99; }
  drawBand();
  const spinning = G.reels.some(r => r.spinning), won = G.grid && G.lines.length;
  const lamps = 14;
  for (let i = 0; i < lamps; i++) {
    const x = WIN.x - 2 + Math.round(i * (WIN.w + 4) / (lamps - 1)), y = WIN.y - 11;
    const on = spinning ? (Math.floor(G.t * 18) - i) % 4 === 0 : won ? Math.floor(G.t * 6) % 2 === i % 2 : i % 3 === Math.floor(G.t * 1.5) % 3;
    px(g, x - 2, y - 2, INK, 5, 5); px(g, x - 1, y - 1, on ? '#ffe066' : '#5a3a08', 3, 3); if (on) { px(g, x, y - 1, '#fff6c4'); g.fillStyle = 'rgba(255,224,102,.18)'; g.fillRect(x - 3, y - 3, 7, 7); }
  }
  const GLYPHS = [['x.x', '.x.', 'x.x', '.x.', 'x.x'], ['xxx', 'x..', 'xx.', 'x..', 'xxx'], ['.x.', 'xxx', '.x.', '.x.', '.x.'], ['x..', 'x.x', 'xxx', '..x', '..x'], ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'], ['.x.', 'x.x', 'x.x', 'x.x', '.x.']];
  for (const side of [CAB.x + 7, CAB.x + CAB.w - 11]) for (let i = 0; i < 6; i++) {
    const y = WIN.y + 6 + i * 26, lit = spinning ? (Math.floor(G.t * 10) + i + (side > 100 ? 3 : 0)) % 6 < 2 : won ? 1 : 0.25 + 0.15 * Math.sin(G.t * 2 + i);
    const col = lit === true || lit === 1 ? '#c9a8ff' : lit ? lerpHex('#2a2240', '#7a5ac0', lit) : '#2a2240';
    GLYPHS[i].forEach((row, j) => [...row].forEach((ch, q) => { if (ch === 'x') px(g, side + q, y + j, col); }));
    if (lit === true || lit === 1) { g.fillStyle = 'rgba(180,140,255,.12)'; g.fillRect(side - 2, y - 2, 7, 9); }
  }
  g.save(); g.beginPath(); g.rect(WIN.x, WIN.y, WIN.w, WIN.h); g.clip();
  g.fillStyle = PAL.parch[0]; g.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  for (const [col, r] of G.reels.entries()) {
    const x = WIN.x + col * COLW, base = Math.floor(r.off / STEP), frac = r.off - base * STEP, len = r.strip.length;
    const speed = r.spinning ? Math.abs((r.to - r.from) / r.dur) * (1 - Math.min(1, (G.t - r.t0) / r.dur)) : 0;
    for (let j = -1; j <= 3; j++) {
      const k = r.strip[(((base + 2 - j) % len) + len) % len], y = WIN.y + j * STEP + frac;
      if (speed > 260) { g.globalAlpha = 0.35; g.drawImage(tiles[k], x, Math.round(y - 10)); g.drawImage(tiles[k], x, Math.round(y + 10)); g.globalAlpha = 1; }
      g.drawImage(tiles[k], x, Math.round(y));
    }
    [[0, 0.55], [3, 0.38], [7, 0.24], [12, 0.12]].forEach(([d, a]) => { g.fillStyle = `rgba(26,16,34,${a})`; g.fillRect(x, WIN.y + d, TILE, 3 + (d ? 2 : 0)); g.fillRect(x, WIN.y + WIN.h - d - 3 - (d ? 2 : 0), TILE, 3 + (d ? 2 : 0)); });
    g.fillStyle = 'rgba(255,250,235,.10)'; g.fillRect(x + 8, WIN.y, 4, WIN.h);
  }
  g.restore();
  for (let col = 1; col < 3; col++) { const x = WIN.x + col * COLW - 4; px(g, x, WIN.y, INK, 4, WIN.h); px(g, x + 1, WIN.y, BRASS[2], 1, WIN.h); px(g, x + 2, WIN.y, BRASS[1], 1, WIN.h); }
  for (const l of G.lines) {
    if (G.t < l.at) continue;
    const k = Math.min(1, (G.t - l.at) / 0.22), pts = l.cells.map(([r, col]) => cellCenter(r, col));
    for (const [r, col] of l.cells) { const x = WIN.x + col * COLW, y = WIN.y + r * STEP; g.strokeStyle = INK; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.fillStyle = i === 1 ? '#0ecb81' : i === 0 ? '#6ff0b8' : '#06603c'; g.fillRect(x - 1 + i, y - 1 + i, TILE + 2 - i * 2, 1); g.fillRect(x - 1 + i, y + TILE - i, TILE + 2 - i * 2, 1); g.fillRect(x - 1 + i, y - 1 + i, 1, TILE + 2 - i * 2); g.fillRect(x + TILE - i, y - 1 + i, 1, TILE + 2 - i * 2); } }
    const [a, b] = [pts[0], pts[2]], n = Math.round(hyp(b[0] - a[0], b[1] - a[1]) * k);
    for (let i = 0; i <= n; i += 2) { const q = i / Math.max(1, hyp(b[0] - a[0], b[1] - a[1])), x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q; px(g, x - 2, y - 2, INK, 5, 5); px(g, x - 1, y - 1, (i / 2) % 2 ? '#0ecb81' : '#c8ffe6', 3, 3); }
  }
  if (G.grid && G.lines.length && G.lines.every(l => G.t >= l.at)) { const ev = evaluate(G.grid); for (const s of ev.summons.filter(x => x.star >= 2)) {
    const cells = s.lines.flatMap(l => l.cells), shared = cells.find(([r, col]) => cells.filter(([r2, c2]) => r2 === r && c2 === col).length > 1) ?? s.lines[0].cells[1];
    const [cx2, cy2] = cellCenter(...shared), pulse = 1 + Math.sin(G.t * 8);
    g.fillStyle = `rgba(252,213,53,${0.15 + 0.08 * pulse})`; g.fillRect(cx2 - TILE / 2 - 3, cy2 - TILE / 2 - 3, TILE + 6, TILE + 6);
    for (let n = 0; n < s.star; n++) STAR5.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') px(g, cx2 - s.star * 3.5 + n * 7 + i, cy2 + TILE / 2 - 10 + j, ch === 'x' ? '#ffe066' : '#3a2f00'); }));
    for (const el of s.runes) { px(g, cx2 + 14, cy2 - TILE / 2 + 3, INK, 7, 7); px(g, cx2 + 15, cy2 - TILE / 2 + 4, EL_COL[el], 5, 5); }
  } }
  if (G.jackpotAt && G.t - G.jackpotAt < 1.2) { const k = 1 - (G.t - G.jackpotAt) / 1.2; g.fillStyle = `rgba(255,214,90,${0.16 * k})`; g.fillRect(WIN.x, WIN.y, WIN.w, WIN.h); }
  G.flashCells = (G.flashCells ?? []).filter(f => G.t - f.t0 < 0.6);
  for (const f of G.flashCells) { const a = 0.55 * (1 - (G.t - f.t0) / 0.6); g.fillStyle = `rgba(255,246,196,${a.toFixed(2)})`; g.fillRect(WIN.x + f.c * COLW, WIN.y + f.r * STEP, TILE, TILE); }
  if (hasCore('c_preview') && G.nudgeNext && G.phase !== 'muster') for (let c = 0; c < 3; c++) {
    const x = WIN.x + c * COLW + TILE / 2 - 7, y = WIN.y - 15, k = G.nudgeNext[c], T = tiles[k];
    px(g, x - 1, y - 1, INK, 16, 14); px(g, x, y, '#1a1724', 14, 12); if (T) g.drawImage(T, 6, 4, 40, 44, x + 1, y, 12, 12); }
  if (G.mode && ['ban', 'totem', 'swap'].includes(G.mode.act)) {
    const pulse = 0.5 + 0.5 * Math.sin(G.t * 7), col = G.mode.act === 'ban' ? '246,70,93' : '252,213,53';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const x = WIN.x + c * COLW, y = WIN.y + r * STEP, k = gridNow()[r][c], pickable = G.mode.act === 'swap' || !WILDS.has(k), sel = G.mode.first && G.mode.first[0] === r && G.mode.first[1] === c;
      if (!pickable) { g.fillStyle = 'rgba(8,6,14,.55)'; g.fillRect(x, y, TILE, TILE); continue; }
      const a = sel ? 1 : 0.35 + 0.4 * pulse; g.fillStyle = `rgba(${col},${a.toFixed(2)})`;
      g.fillRect(x, y, TILE, 2); g.fillRect(x, y + TILE - 2, TILE, 2); g.fillRect(x, y, 2, TILE); g.fillRect(x + TILE - 2, y, 2, TILE);
      region(x, y, TILE, TILE, () => tapCell(r, c));
    }
  }
  if (G.merc) {
    px(g, WIN.x - 2, WIN.y - 2, INK, WIN.w + 4, WIN.h + 4); px(g, WIN.x, WIN.y, '#1a1426', WIN.w, WIN.h);
    say(`${SHOP_ITEMS.c_merc.name[lang]} · ${w('mercPrice', {n: MERC.price})}`, WIN.x + WIN.w / 2, WIN.y + 12, {size: 8, col: '#ffe066', align: 'center', base: 'middle'});
    G.merc.opts.forEach((k, i) => { const x = WIN.x + 6 + i * 54, y = WIN.y + 26, hov = over(x, y, 50, 96), H = SQUAD[k];
      px(g, x - 1, y - 1, INK, 52, 98); px(g, x, y, hov ? '#3a3050' : '#24202e', 50, 96); if (hov) { px(g, x, y, '#ffd65a', 50, 1); px(g, x, y + 95, '#ffd65a', 50, 1); }
      g.drawImage(tiles[k], 6, 4, 40, 44, x + 5, y + 6, 40, 44);
      say(H.name[lang], x + 25, y + 62, {size: 8, col: GRADE_COL[H.grade] ?? '#fff', align: 'center', base: 'middle'});
      say(w('star', {n: 1}), x + 25, y + 76, {size: 8, col: '#929292', align: 'center', base: 'middle'});
      region(x, y, 50, 96, () => takeMerc(k)); });
    button({x: WIN.x + WIN.w / 2 - 30, y: WIN.y + WIN.h - 30, w: 60, h: 18}, 'g', w('cancel'), {on: () => { G.merc = null; }});
  }
  if (G.reels.some(r => r.manual)) for (let c = 0; c < 3; c++) {
    const x0 = WIN.x + c * COLW; if (!G.reels[c].manual) continue;
    region(x0, WIN.y, TILE, WIN.h, () => stopReel(c));
  }
  G.holds.forEach((h, col) => { if (!h) return; const x = WIN.x + col * COLW; g.fillStyle = 'rgba(224,168,42,.16)'; g.fillRect(x, WIN.y, TILE, WIN.h); px(g, x, WIN.y, '#ffd65a', TILE, 2); px(g, x, WIN.y + WIN.h - 2, '#ffd65a', TILE, 2); drawArt(g, emblems.i_hold, x + TILE / 2 - 8, WIN.y + WIN.h / 2 - 8, 1); });
  const lk2 = Math.min(1, (G.t - G.leverT) / 0.55), pull = lk2 < 0.35 ? lk2 / 0.35 : 1 - (lk2 - 0.35) / 0.65, ang = -1.35 + pull * 1.75;
  const PX0 = LEVER.x + 2, PY0 = LEVER.y + 56;
  px(g, PX0 - 4, PY0 - 8, INK, 9, 17); px(g, PX0 - 3, PY0 - 7, BRASS[2], 7, 15); px(g, PX0 - 3, PY0 - 7, BRASS[4], 7, 1); px(g, PX0 - 3, PY0 + 7, BRASS[1], 7, 1);
  const L = 46, ex = PX0 + Math.cos(ang) * L, ey = PY0 + Math.sin(ang) * L;
  for (let i = 0; i <= L; i++) { const x = PX0 + Math.cos(ang) * i, y = PY0 + Math.sin(ang) * i; px(g, x - 1, y - 1, INK, 3, 3); }
  for (let i = 0; i <= L; i++) { const x = PX0 + Math.cos(ang) * i, y = PY0 + Math.sin(ang) * i; px(g, x, y, i % 6 < 3 ? '#c8ccd4' : '#8d949c'); }
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = hyp(x, y); if (d <= 5.4) px(g, ex + x, ey + y, d > 4.5 ? '#2a060c' : x + y < -3 ? '#ffb4a8' : x + y < 1 ? '#f6465d' : '#a01824'); }
  px(g, PX0 - 1, PY0 - 1, BRASS[5], 3, 3);
  if (G.phase === 'prep' && G.spins < spinsMax()) region(LEVER.x - 8, LEVER.y - 4, 22, 70, () => spin());

  for (let col = 0; col < 3; col++) {
    const x0 = WIN.x + col * COLW, nudgeOk = canNudgeCol(col);
    if (G.reels[col].manual) { button({x: x0 + 8, y: NUDGE_Y, w: 36, h: 14}, 'y', w('stop'), {glow: true, on: () => stopReel(col)}); continue; }
    if (G.base.reverse) { button({x: x0 + 10, y: NUDGE_Y, w: 16, h: 14}, 'g', 'up', {disabled: !nudgeOk, on: () => nudge(col, -1)}); button({x: x0 + 26, y: NUDGE_Y, w: 16, h: 14}, 'g', 'down', {disabled: !nudgeOk, on: () => nudge(col, 1)}); }
    else button({x: x0 + 18, y: NUDGE_Y, w: 16, h: 14}, 'g', 'down', {disabled: !nudgeOk, on: () => nudge(col, 1)});
  }
  if (G.mode && ['ban', 'totem', 'swap'].includes(G.mode.act)) say(w(G.mode.act === 'swap' ? (G.mode.first ? 'tapSecond' : 'tapTwo') : 'tapOne'), WIN.x, PRICE_Y + 6, {size: 8, col: G.mode.act === 'ban' ? '#ff9a8a' : '#ffe066', base: 'middle'});
  else say(`${w('nudge')} ${G.free}`, WIN.x, PRICE_Y + 6, {size: 8, col: '#a89cc0', base: 'middle'});
  const nS = spinsMax(), x00 = WIN.x + WIN.w - nS * 15;
  for (let i = 0; i < nS; i++) {
    const x = x00 + i * 15, y = PRICE_Y, free = priceOf(i) === 0;
    px(g, x, y, INK, 12, 12); px(g, x + 1, y + 1, '#16141e', 10, 10);
    if (i < G.spins) { if (free) { px(g, x + 2, y + 2, '#0ecb81', 8, 8); px(g, x + 3, y + 3, '#6ff0b8', 3, 2); } else drawCoin(x + 2, y + 2, 8); }
    else if (i === G.spins && G.phase === 'prep') { const on = Math.sin(G.t * 6) > 0, c2 = free ? (on ? '#6ff0b8' : '#0ecb81') : (on ? '#fcd535' : '#c48412'); px(g, x, y, c2, 12, 1); px(g, x, y + 11, c2, 12, 1); px(g, x, y, c2, 1, 12); px(g, x + 11, y, c2, 1, 12); }
    else if (free) px(g, x + 4, y + 4, '#06603c', 4, 4);
    say(free ? (lang === 'zh' ? '免' : 'F') : priceOf(i), x + 6, y + 15, {size: 8, col: i < G.spins ? '#5c5c5c' : i === G.spins ? (free ? '#6ff0b8' : '#ffe066') : '#929292', align: 'center'});
  }
  if (G.grid && G.lines.length) button(SPIN_BTN, 'y', w('collect'), {glow: true, on: () => collect()});
  else if (G.spins < spinsMax() && priceOf(G.spins) === 0) button(SPIN_BTN, 'y', w('freeSpin'), {disabled: G.phase !== 'prep', glow: true, on: () => spin()});
  else button(SPIN_BTN, 'y', w('spin'), {sub: G.spins < spinsMax() ? nextPrice() : '–', disabled: G.phase !== 'prep' || G.spins >= spinsMax() || G.coins < nextPrice(), glow: true, on: () => spin()});
  button(STOP_BTN, 'g', w('stop'), {disabled: !G.reels.some(r => r.spinning), on: stopReels});
  say(w('odds'), CAB.x + 38, 315, {size: 8, col: '#3a2418', align: 'center', base: 'middle', shadow: null});
  region(CAB.x + 12, 308, 52, 13, () => { G.showOdds = !G.showOdds; });
  if (G.showOdds) drawOdds();
  [...new Set([...G.cores, ...G.relics])].slice(0, 20).forEach((k, i) => { const it = SHOP_ITEMS[k], A = emblems[`i_${it.icon}`] ?? emblems[it.icon], x = i < 12 ? CAB.x + 8 + i * 16 : CAB.x + 70 + (i - 12) * 16, y = i < 12 ? 332 : 312;
    const left = it.per ? usesLeft(k) : null, armed = G.mode?.k === k || (k === 'c_bet' && G.betArmed) || (k === 'c_hammer' && G.hammerArmed) || (G.echo === k && hasCore('c_echo') && G.mode?.k === 'c_echo');
    const rim = it.kind === 'core' ? CORE_RAR[it.rar]?.col ?? INK : INK;
    px(g, x, y, armed ? (Math.sin(G.t * 8) > 0 ? '#fff6c4' : '#ffd65a') : INK, 15, 15); px(g, x + 1, y + 1, '#1a1724', 13, 13); if (it.kind === 'core') px(g, x + 1, y + 13, rim, 13, 1);
    g.globalAlpha = left === 0 ? 0.35 : 1; if (A) drawArt(g, A, x + 1, y + 1, 0.8125); g.globalAlpha = 1;
    const lv = it.kind === 'relic' ? ownedLv(k) : 0; if (lv > 1) say(lv, x + 13, y + 11, {size: 8, col: '#ffe066', align: 'right', base: 'middle'});
    if (left != null && left > 0) say(left, x + 14, y + 11, {size: 8, col: '#8fd8ff', align: 'right', base: 'middle'});
    const tap = it.act && G.phase === 'prep' ? () => { if (G.mode?.act === 'echo' && k !== 'c_echo') { if (it.per) { G.echo = k; coreToast('c_echo', ` · ${it.name[lang]}`); } G.mode = null; return; } tapCore(k); } : (G.mode?.act === 'echo' && it.per ? () => { G.echo = k; coreToast('c_echo', ` · ${it.name[lang]}`); G.mode = null; } : null);
    region(x, y, 15, 15, tap, {tip: {item: k}}); });
  if (G.sel) for (const i of SLOT_XY.keys()) { const [x, y] = SLOT_XY[i]; if (!G.units.some(u => u.alive && u.slot === i)) { g.fillStyle = `rgba(252,213,53,${0.18 + 0.1 * Math.sin(G.t * 6)})`; g.fillRect(x - 15, y - 4, 31, 9); region(x - 16, y - 30, 32, 40, () => moveSel(i)); } }
  G.rings = (G.rings ?? []).filter(r => G.t - r.t0 < 0.45);
  for (const r of G.rings) { const k = (G.t - r.t0) / 0.45, rx = 8 + k * 12, ry = 2 + k * 3; g.globalAlpha = 1 - k; for (let a = 0; a < 40; a++) { const t2 = a / 40 * Math.PI * 2; px(g, r.x + Math.cos(t2) * rx, r.y + Math.sin(t2) * ry, '#ffe066'); } g.globalAlpha = 1; }
  const bodies = [];
  for (const u of G.units) if (u.alive) bodies.push({y: posOf(u)[1], draw: () => drawUnit(u, dt)});
  for (const fo of G.foes) if (fo.alive || (fo.dying && G.t - fo.dying < 2.3)) bodies.push({y: fo.y, draw: () => { if (fo.boss) { const c2 = tmpB.getContext('2d'); c2.clearRect(0, 0, 300, 200); fo.b.draw(c2, 150, 160, {flip: true, white: fo.white > 0 ? (fo.white -= dt * 3, 0.5) : 0}); g.drawImage(tmpB, 75, 60, 150, 110, Math.round(fo.x) - 150, fo.y - 200, 300, 220); if (fo.alive && fo.shield > 0) { px(g, fo.x + 22, fo.y - 70, INK, 6, 7); px(g, fo.x + 23, fo.y - 69, '#c8ccd4', 4, 4); } return; } if (SMALL) { tmpB.getContext('2d').clearRect(0, 0, 300, 200); fo.b.draw(tmpB.getContext('2d'), 150, 160, {flip: true, white: fo.white > 0 ? (fo.white -= dt * 3, 0.5) : 0}); g.drawImage(tmpB, 0, 0, 300, 200, Math.round(fo.x) - 75, fo.y - 80, 150, 100); } else fo.b.draw(g, Math.round(fo.x), fo.y, {flip: true, white: fo.white > 0 ? (fo.white -= dt * 3, 0.5) : 0}); if (fo.alive) { const by = fo.y - (Beast === ChibiBeast ? fo.b.height + 4 : 40); bar(fo.x - 10, by, 20, fo.hp / fo.max, '#f6465d'); if (fo.shield > 0) { px(g, fo.x + 12, by - 3, INK, 6, 7); px(g, fo.x + 13, by - 2, '#c8ccd4', 4, 4); px(g, fo.x + 14, by + 2, '#8d949c', 2, 1); } } }});
  if (G.boar && G.t >= G.boar.t0) { const B = G.boar; bodies.push({y: B.y + 0.5, draw: () => B.b.draw(g, Math.round(B.x), B.y, {flip: false})}); }
  if (G.phase === 'fight' && G.barricade && G.t < G.barricade.until) bodies.push({y: 214, draw: () => drawArt(g, emblems.i_barricade, BARRICADE_X - 8, 202, 1)});
  if (relicLv('r_totem')) bodies.push({y: 160, draw: () => drawArt(g, emblems.i_totem, TOTEM_X - 8, 146, 1)});
  if (relicLv('r_eyrie')) { const [ex, ey] = SLOT_XY[EYRIE_SLOT]; bodies.push({y: ey - 0.5, draw: () => { px(g, ex - 13, ey - 1, '#5a3a1a', 27, 4); px(g, ex - 12, ey - 1, '#8a5a2a', 25, 2); px(g, ex - 11, ey + 3, '#5a3a1a', 2, 5); px(g, ex + 9, ey + 3, '#5a3a1a', 2, 5); }}); }
  if (relicLv('r_caltrops')) for (let i = 0; i < 9; i++) { const cx3 = CALTROP_X - 40 + (i * 37) % 44, cy3 = 182 + (i * 53) % 78; px(g, cx3, cy3, '#8d949c', 3, 1); px(g, cx3 + 1, cy3 - 1, '#c8ccd4', 1, 3); }
  bodies.sort((a, b) => a.y - b.y).forEach(b => b.draw());
  g.drawImage(fg, FX0, FY0);
  drawHearts();
  { let bx = FX0 + 6; for (const role of Object.keys(BOND)) { const n = onField().filter(u => u.h.role === role).length; if (!n) continue; const t = bondTier(role);
      px(g, bx, FY0 + 6, t === 2 ? '#ffd65a' : t === 1 ? '#c98a12' : INK, 30, 20); px(g, bx + 1, FY0 + 7, '#1a1724', 28, 18);
      g.globalAlpha = t ? 1 : 0.45; drawArt(g, emblems[`role_${role}`], bx + 2, FY0 + 8, 1); g.globalAlpha = 1;
      say(n, bx + 24, FY0 + 17, {size: 8, col: t ? '#ffe066' : '#929292', align: 'center', base: 'middle'});
      if (G.phase === 'prep' || G.phase === 'fight') region(bx, FY0 + 6, 30, 20, null, {tip: {bond: role}}); bx += 33; } }
  for (const o of G.orbs) {
    const k = Math.min(1, (G.t - o.t0) / o.dur), e = 1 - (1 - k) ** 2, x = o.x0 + (o.x1 - o.x0) * e, y = o.y0 + (o.y1 - o.y0) * e - Math.sin(k * Math.PI) * 50;
    for (let i = 1; i <= 3; i++) { const kk = Math.max(0, k - i * 0.03), ee = 1 - (1 - kk) ** 2; px(g, o.x0 + (o.x1 - o.x0) * ee - 1, o.y0 + (o.y1 - o.y0) * ee - Math.sin(kk * Math.PI) * 50 - 1, o.col, 2, 2); }
    px(g, x - 2, y - 2, INK, 5, 5); px(g, x - 1, y - 1, o.col, 3, 3); px(g, x, y - 1, '#ffffff', 1, 1);
    if (k >= 1 && !o.fired) { o.fired = true; o.done(); }
  }
  G.orbs = G.orbs.filter(o => !o.fired);
  for (const b of G.bolts) {
    const k = Math.min(1, (G.t - b.t0) / b.dur), at = q => [b.x0 + (b.x1 - b.x0) * q, b.y0 + (b.y1 - b.y0) * q - Math.sin(q * Math.PI) * 14], [x, y] = at(k);
    for (let i = 6; i >= 1; i--) { const q = Math.max(0, k - i * 0.035), [tx, ty] = at(q), sz = i > 3 ? 1 : 2; px(g, tx - sz / 2, ty - sz / 2, i > 3 ? BOLT_COL[0] : BOLT_COL[1], sz, sz); }
    const fl = Math.floor(G.t * 20) % 2;
    g.fillStyle = `rgba(180,140,255,${0.18 + 0.08 * fl})`; g.fillRect(Math.round(x) - 6, Math.round(y) - 6, 13, 13); g.fillRect(Math.round(x) - 4, Math.round(y) - 4, 9, 9);
    px(g, x - 3, y - 3, INK, 7, 7); px(g, x - 2, y - 2, BOLT_COL[1], 5, 5); px(g, x - 1, y - 1, BOLT_COL[2], 3, 3); px(g, x, y - 1 + fl, BOLT_COL[3], 1, 1);
    for (let i = 0; i < 3; i++) { const a = G.t * 9 + i * 2.094; px(g, x + Math.round(Math.cos(a) * 5), y + Math.round(Math.sin(a) * 5), i === 0 ? BOLT_COL[3] : BOLT_COL[2]); }
    if (k >= 1 && !b.fired) { b.fired = true; b.done(); }
  }
  G.bolts = G.bolts.filter(b => !b.fired);
  for (const a of G.arrows) {
    if (G.t < a.rel) continue;
    if (a.x0 == null) { const [ux, uy] = posOf(a.u); a.x0 = ux + (a.u.fg?.flip ? -9 : 9); a.y0 = uy - 20; }
    if (a.tgt.alive) { a.tx = a.tgt.x; a.ty = a.tgt.y; }
    const k = Math.min(1, (G.t - a.rel) / Math.max(0.01, a.land - a.rel)), x1 = a.tx - 2, y1 = a.ty - 16, h = Math.min(ARROW.arc, Math.abs(x1 - a.x0) * 0.12);
    const x = a.x0 + (x1 - a.x0) * k, y = a.y0 + (y1 - a.y0) * k - Math.sin(k * Math.PI) * h;
    drawArrow(x, y, Math.atan2((y1 - a.y0) - Math.cos(k * Math.PI) * Math.PI * h, x1 - a.x0), k);
  }
  G.arrows = G.arrows.filter(a => G.t < a.land && G.phase === 'fight');
  for (const b of G.bursts) {
    const k = (G.t - b.t0) / b.dur; if (k > 1) continue; const r = b.r * (1 - (1 - k) ** 2), n = 12;
    if (k < 0.3) { px(g, b.x - 2, b.y - 2, b.col[3], 5, 5); px(g, b.x - 3, b.y, b.col[2], 7, 1); px(g, b.x, b.y - 3, b.col[2], 1, 7); }
    for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + k; px(g, b.x + Math.round(Math.cos(a) * r), b.y + Math.round(Math.sin(a) * r * 0.8), k < 0.5 ? b.col[2] : b.col[1]); }
  }
  G.bursts = G.bursts.filter(b => G.t - b.t0 < b.dur);
  core.clearFrame(fxFrame);
  for (const e of torches) { e.update(dt); e.draw(fxFrame); }
  if (barCoin) { barCoin.options.x = -99; }
  for (let i = G.fx.length - 1; i >= 0; i--) { const e = G.fx[i]; e.update(dt); e.draw(fxFrame); if (e.done()) G.fx.splice(i, 1); }
  core.composite(fxFrame, fxImg.data, null); fxCx.putImageData(fxImg, 0, 0);
  g.drawImage(fxCnv, 0, 0);
  G.toasts = G.toasts.filter(t => G.t - t.t0 < 1.4);
  for (const t of G.toasts) { const k = (G.t - t.t0) / 1.4; say(t.text, t.x, t.y - k * 16, {size: 8, col: t.col, align: 'center', base: 'middle'}); }
  drawCoin(592 - 4 - 40, 7, 8);

  const cmdBox = {x: TRAY.x + 6, y: TRAY.y + 6, w: 150, h: 50}, M = SQUAD.me;
  px(g, cmdBox.x, cmdBox.y, INK, 42, 50); px(g, cmdBox.x + 1, cmdBox.y + 1, '#120e1c', 40, 48);
  g.drawImage(tiles.me, 6, 4, 40, 44, cmdBox.x + 4, cmdBox.y + 5, 34, 38);
  say(M.name[lang], cmdBox.x + 48, cmdBox.y + 4, {size: 8, col: '#fff'});
  const who = M.role === 'lord' ? `${w('lordW')}${M.path ? ` · ${WORDS[lang].paths[M.path]}` : ''}` : `${WORDS[lang].roles[M.role]}${CLASSES[WILDS_CLASS[M.cls]] ? ` · ${CLASSES[WILDS_CLASS[M.cls]].name[lang]}` : ''}`;
  say(`${who} · ${w('lv', {n: M.lvl})}`, cmdBox.x + 48, cmdBox.y + 16, {size: 8, col: GRADE_COL[M.grade] ?? GRADE_COL.starlit});
  say(w('mainW'), cmdBox.x + 48, cmdBox.y + 30, {size: 8, col: '#ffd65a'});
  region(cmdBox.x, cmdBox.y, cmdBox.w, cmdBox.h, null, {tip: {unit: G.units.find(u => u.k === 'me' && u.alive) ?? null, bench: null, main: true}});
  if (G.phase === 'prep' && usedPlaces() > capOf()) { const k = 0.6 + 0.4 * Math.sin(G.t * 6);
    say(w('overCap'), TRAY.x + 245, TRAY.y + 31, {size: 8, col: `rgba(246,70,93,${k.toFixed(2)})`, align: 'center', base: 'middle', shadow: INK}); }
  const wv = {x: TRAY.x + 330, y: TRAY.y + 6};
  say(`${w('undead')} · ${w('lvShort', {n: foeLevel()})}`, wv.x, wv.y, {size: 8, col: '#b48cff'});
  say((isBoss(G.wave) ? 1 : (G.waveList ?? []).length) + ' ×', wv.x + 76, wv.y, {size: 8, col: '#929292', align: 'right'});
  const apShort = !AP.off && apNow() < AP.per;
  button({x: wv.x, y: wv.y + 16, w: 74, h: 28}, 'j', w('fight'), {disabled: G.phase !== 'prep' || usedPlaces() > capOf() || !!G.picks?.length || apShort, on: fight});
  {
    const ax = TRAY.x + 172, ay = TRAY.y + 8, aw = 140, a = apNow(), f = Math.max(0, Math.min(1, a / AP.max));
    say(w('apW'), ax, ay + 4, {size: 8, col: '#8fd8ff', base: 'middle'});
    say(AP.off ? '∞' : `${Math.floor(a)} / ${AP.max}`, ax + aw, ay + 4, {size: 8, col: apShort ? '#f6465d' : '#e6e6e6', align: 'right', base: 'middle'});
    px(g, ax, ay + 11, INK, aw, 6); px(g, ax + 1, ay + 12, '#1a2a36', aw - 2, 4); px(g, ax + 1, ay + 12, apShort ? '#f6465d' : '#4ab8f0', Math.round((aw - 2) * f), 4); px(g, ax + 1, ay + 12, '#bfeaff', Math.round((aw - 2) * f), 1);
    for (let q = 1; q < 6; q++) px(g, ax + Math.round(aw * q / 6), ay + 12, INK, 1, 4);
    region(ax, ay, aw, 18, null, {tip: {ap: true}});
    if (apShort && G.phase === 'prep' && usedPlaces() <= capOf()) { const t = apWait();
      say(w('apWait', {t: `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`}), ax, ay + 27, {size: 8, col: '#f6465d', base: 'middle'});
      button({x: ax + aw - 64, y: ay + 34, w: 64, h: 16}, 'g', w('settle'), {on: leaveRun}); } }

  { const bo = G.foes.find(fo => fo.boss && fo.alive); if (bo || (G.phase === 'prep' && isBoss(G.wave))) {
      const B = bo ? bo.boss : BOSSES[(G.wave / 10 - 1) % BOSSES.length], x = FX0 + FW / 2, y = FY0 + 14;
      px(g, x - 70, y - 7, INK, 140, bo ? 22 : 15); px(g, x - 69, y - 6, '#2a0a14', 138, bo ? 20 : 13); px(g, x - 69, y - 6, '#c8203a', 138, 1);
      say(w('bossTag', {n: B.name[lang]}), x, y, {size: 8, col: '#ff9a8a', align: 'center', base: 'middle'});
      if (bo) bar(x - 64, y + 8, 128, bo.hp / bo.max, '#f6465d'); } }
  { const bx = FX0 + FW - 116, by = FY0 + 6, bar2 = (yy, t, col) => { px(g, bx, yy, INK, 110, 13); px(g, bx + 1, yy + 1, '#2c2434', 108, 11); px(g, bx + 1, yy + 1, '#4a3f55', 108, 1); say(t, bx + 55, yy + 7, {size: 8, col, align: 'center', base: 'middle'}); };
    let yy = by; if (isSudden(G.wave)) { bar2(yy, `${w(isBoss(G.wave) ? 'bossWave' : 'judge')} · ${WORDS[lang].mods[G.judge ?? 'sudden'] ?? WORDS[lang].mods.sudden}`, '#ff9a8a'); yy += 15; }
    if (G.phase === 'prep') { const gp = powerGap(); bar2(yy, w('powerGap', {n: `${gp >= 0 ? '+' : ''}${gp}%`}), gp >= 0 ? '#6ff0b8' : '#f6465d'); } }

  drawWindows();
  if (G.drag?.live && G.hover) drawDrag();
  if (G.confirm) drawConfirm();
  else if (G.picks?.length) drawPick();
  if (G.phase === 'muster') drawMuster();
  if (G.banner) drawBanner();
  if (G.phase === 'shop' || G.phase === 'draft') drawShop();
  if (!LOCK && G.draftDue && G.phase === 'prep' && !G.reels.some(r => r.spinning) && !G.orbs.length) openDraft();
  drawTut();
  g.restore();

  out.setTransform(1, 0, 0, 1, 0, 0);
  out.imageSmoothingEnabled = false;
  out.drawImage(buf, 0, 0, cv.width, cv.height);
  const k = S * dpr;
  const TV = G.tutView; let ti = -1;
  for (const tx of texts) {
    ti++; if (TV && ti < TV.mark && TV.cover?.some(r2 => tx.x >= r2.x && tx.x < r2.x + r2.w && tx.y >= r2.y && tx.y < r2.y + r2.h)) continue;
    out.globalAlpha = TV && ti < TV.mark && (TV.block || TV.poster) && !(TV.hole && tx.x >= TV.hole.x - 3 && tx.x <= TV.hole.x + TV.hole.w + 3 && tx.y >= TV.hole.y - 3 && tx.y <= TV.hole.y + TV.hole.h + 3) ? 0.28 : 1;
    out.font = `${Math.round(tx.size * k)}px ${tx.font === 'px' ? '"BB Pixel", "PingFang SC", monospace' : '"Geist Mono", monospace'}`;
    out.textAlign = tx.align; out.textBaseline = tx.base;
    const x = (tx.x + sh[0]) * k, y0 = (tx.y + sh[1]) * k;
    let lines = [tx.text];
    if (tx.wrap) { lines = []; let cur = ''; const parts = tx.text.match(/\s+|[\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]|[^\s\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF]+/g) ?? [];
      for (const p2 of parts) { if (cur && !/^[。，、！？：；）」』,.!?:;)]$/.test(p2) && out.measureText((cur + p2).trimEnd()).width > tx.wrap * k) { lines.push(cur.trimEnd()); cur = p2.trimStart(); } else cur += p2; }
      if (cur) lines.push(cur.trimEnd()); }
    lines.forEach((line, i) => { const y = y0 + i * (tx.size + 3) * k;
      if (tx.shadow) { out.fillStyle = tx.shadow; out.fillText(line, x + Math.max(1, k * 0.75), y + Math.max(1, k * 0.75)); }
      out.fillStyle = tx.col; out.fillText(line, x, y); });
  }
  out.globalAlpha = 1;
  drawTip();
}
const tmpB = canvas(300, 200);
function bar(x, y, w2, k, col) { px(g, x - 1, y - 1, INK, w2 + 2, 4); px(g, x, y, '#2a1418', w2, 2); px(g, x, y, col, Math.max(0, Math.round(w2 * k)), 2); }
function drawUnit(u, dt) {
  const [x, y] = posOf(u).map(Math.round), fg = u.fg;
  fg.draw(dt, G.t);
  const col = GRADE_COL[u.h.grade];
  g.globalAlpha = 0.5 + 0.2 * Math.sin(G.t * 3 + u.slot);
  for (const [inset, dy] of [[6, -2], [2, -1], [0, 0], [2, 1], [6, 2]]) px(g, x - 13 + inset, y + dy, col, 26 - inset * 2, 1);
  g.globalAlpha = 1;
  const appear = Math.min(1, (G.t - u.born) / 0.4);
  g.globalAlpha = appear;
  if (SMALL) g.drawImage(fg.half, x - fg.AX / 2, y - fg.AY / 2); else g.drawImage(fg.cnv, x - fg.AX, y - fg.AY);
  g.globalAlpha = 1;
  const max = MAX_STAR[u.h.grade];
  const top = y - (FIG === chibi ? 36 : 46);
  for (let s = 0; s < max; s++) { px(g, x - max * 3 + s * 6, top, INK, 5, 5); px(g, x - max * 3 + s * 6 + 1, top + 1, s < u.star ? '#ffe066' : '#2e2a3c', 3, 3); }
  (u.aff ?? []).forEach((a, i) => { px(g, x + max * 3 + 1 + i * 5, top, INK, 5, 5); px(g, x + max * 3 + 2 + i * 5, top + 1, AFF_COL[a.k], 3, 3); });
  if (G.sel?.bench != null) { g.globalAlpha = 0.45 + 0.25 * Math.sin(G.t * 6); for (let a = 0; a < 30; a++) { const t2 = a / 30 * Math.PI * 2; px(g, x + Math.cos(t2) * 15, y + Math.sin(t2) * 4, '#ffd65a'); } g.globalAlpha = 1; }
  if (G.phase === 'fight') bar(x - 10, top + 7, 20, u.hp / u.max, '#0ecb81');
  if (G.sel?.unit === u) { g.globalAlpha = 0.6; px(g, x - 15, y + 4, '#fcd535', 31, 1); g.globalAlpha = 1; }
  if (G.phase === 'prep') region(x - 14, y - 44, 28, 48, () => { if (G.sel?.bench != null) swapIn(G.sel.bench, u.slot); else G.sel = G.sel?.unit === u ? null : {unit: u}; }, {tip: {unit: u}});
}
function moveSel(slot) {
  if (G.sel?.unit) { G.sel.unit.slot = slot; G.sel = null; }
  else if (G.sel?.bench != null) swapIn(G.sel.bench, slot);
}
function feed(bi, u) {
  const b = G.bench[bi]; if (!b || !u) return;
  G.bench[bi] = null; G.sel = null;
  feedTo(u, b);
}
function feedPlan(u, b) {
  const gain = 1 + Math.floor((b.lv ?? 0) / 3), lv0 = u.lv ?? 0, lv1 = lv0 + gain;
  const at = FEED.starAt[u.h.grade], star1 = Math.max(u.star, 1 + at.filter(t => lv1 >= t).length);
  const list = CLASS_SKILLS[u.h.cls] ?? CLASS_SKILLS[u.h.role] ?? [], awaken = [];
  const m0 = feedMul({lv: lv0}), m1 = feedMul({lv: lv1}), sr = STAR_MUL[star1] / STAR_MUL[u.star], pc = x => Math.round((x - 1) * 1000) / 10;
  const mine = (u.aff ?? []).filter(a => AFFIXES[a.k]), room = mine.length < FEED.slots[u.h.grade];
  const rel = a => (a.v - AFFIXES[a.k][0]) / (AFFIXES[a.k][1] - AFFIXES[a.k][0] || 1);
  const incoming = (b.aff ?? []).filter(a => AFFIXES[a.k]).sort((a, c) => rel(c) - rel(a))[0] ?? null;
  const same = incoming && mine.find(m => m.k === incoming.k);
  return {gain, lv0, lv1, star1, awaken, atk: pc(m1.atk / m0.atk * sr), hp: pc(m1.hp / m0.hp * sr), speed: pc(m1.speed / m0.speed), incoming, room, same,
    embers: (b.aff ?? []).filter(a => AFFIXES[a.k]).length * FEED.ember, mine};
}
function feedTo(u, b, choice = null) {
  const P = feedPlan(u, b);
  { const r = SQUAD[b.k]?.role, ln = ROLE_LEAN[r]; if (ln) (u.fed ??= {})[ln] = (u.fed[ln] ?? 0) + 1; }
  if (hasCore('c_rally')) CORE_W.rally = b.k;
  if (usesLeft('c_feedcut') > 0) { useCore('c_feedcut'); G.halfNext = true; }
  u.lv = P.lv1;
  const [x, y] = slotPos(u.slot);
  toast(w('feed', {n: P.gain}), x, y - 50, '#ffd65a'); SND.absorb();
  if (P.star1 > u.star) { u.star = P.star1; toast(w('starUp'), x, y - 74, '#ffe066'); later(() => SND.starUp(), 0.6); starred(u); }
  if (P.embers) G.embers += P.embers;
  const mine = u.aff ?? (u.aff = []), inc = P.incoming;
  let ch = choice ?? (inc && (P.same ? (P.same.v < inc.v ? 'take' : 'keep') : P.room ? 'take' : 'keep'));
  if (inc && ch === 'take') { const have = mine.find(m => m.k === inc.k); if (have) have.v = Math.max(have.v, inc.v); else mine.push({...inc}); toast(w('took', {a: `${WORDS[lang].aff[inc.k]} +${inc.v}%`}), x, y - 62, AFF_COL[inc.k]); }
  else if (inc && ch?.replace != null) { const real = mine.filter(a => AFFIXES[a.k]), old = real[ch.replace]; if (old) mine.splice(mine.indexOf(old), 1, {...inc}); toast(w('took', {a: `${WORDS[lang].aff[inc.k]} +${inc.v}%`}), x, y - 62, AFF_COL[inc.k]); }
  else if (inc && ch === 'convert') { u.lv += 1; const at = FEED.starAt[u.h.grade], s2 = 1 + at.filter(t => u.lv >= t).length; if (s2 > u.star) { u.star = s2; starred(u); } }
  for (const [el, v] of Object.entries(b.res ?? {})) (u.res ??= {})[el] = Math.max(u.res[el] ?? 0, v);
  const r0 = u.hp / u.max; u.max = maxOf(u); u.hp = Math.round(u.max * r0);
  ring(x, y); u.fg.s.white = 0.8; SND.summon();
}
function askAbsorb(eater, victim) {
  const b = victim.bench != null ? G.bench[victim.bench] : {k: victim.unit.k, star: victim.unit.star, aff: victim.unit.aff, lv: victim.unit.lv, res: victim.unit.res};
  if (!b || eater === victim.unit) return;
  const P = feedPlan(eater, b);
  G.confirm = {eater, victim, b, P, choice: P.incoming ? (P.same ? (P.same.v < P.incoming.v ? 'take' : 'keep') : P.room ? 'take' : 'convert') : null, t0: G.t};
  G.sel = null;
}
function doAbsorb() {
  const C = G.confirm; if (!C) return;
  G.confirm = null;
  if (C.victim.bench != null) G.bench[C.victim.bench] = null;
  else G.units.splice(G.units.indexOf(C.victim.unit), 1);
  feedTo(C.eater, C.b, C.choice);
}
function swapIn(bi, slot) {
  const b = G.bench[bi]; if (!b) return;
  const there = G.units.find(u => u.alive && u.slot === slot);
  if (there) return BENCH ? feed(bi, there) : askAbsorb(there, {bench: bi});
  if (usedPlaces() + costOf(b) > capOf()) { const [x, y] = slotPos(slot); toast(w('capFull'), x, y - 50, '#f6465d'); G.sel = null; return; }
  const nu = unit(b.k, b.star, slot, b); nu.born = G.t;
  G.bench[bi] = there ? {k: there.k, star: there.star, aff: there.aff, lv: there.lv, res: there.res} : null;
  if (there) G.units.splice(G.units.indexOf(there), 1);
  G.units.push(nu); G.sel = null;
  ring(...slotPos(slot));
}
const SHOP = {counter: 120, panel: {x: 8, y: 128, w: FW - 16, h: 92}, split: 262, info: {x: FW - 142, y: 6, w: 134, h: 112}};
const shopWall = canvas(FW, FH), shopFront = canvas(FW, FH), keeper = [canvas(56, 52), canvas(56, 52)], SCROLL = {w: 104, h: 156}, scrollSheet = canvas(104, 156);
function paintShop() {
  seed = 41;
  const s = shopWall.getContext('2d'), top = SHOP.counter;
  for (let y = 0; y < top; y++) for (let x = 0; x < FW; x++) px(s, x, y, y / top > BAYER[(y & 3) * 4 + (x & 3)] / 16 + 0.35 ? '#15162a' : '#1b1d34');
  const SIL = ['#2c2f4e', '#363a5e', '#424770'];
  for (const sy of [38, 78, 116]) {
    let x = 7;
    while (x < FW - 12) {
      const kind = Math.floor(rnd() * 5);
      if (kind === 0) { const w2 = 6 + Math.floor(rnd() * 4), h2 = 8 + Math.floor(rnd() * 6); px(s, x, sy - h2, SIL[1], w2, h2); px(s, x + 1, sy - h2 - 2, SIL[1], w2 - 2, 2); px(s, x, sy - h2 - 3, SIL[2], w2, 1); px(s, x + 1, sy - h2 + 2, SIL[2], 1, h2 - 4); x += w2 + 3; }
      else if (kind === 1) { const h2 = 10 + Math.floor(rnd() * 6); px(s, x, sy - h2 + 4, SIL[1], 4, h2 - 4); px(s, x + 1, sy - h2, SIL[1], 2, 4); px(s, x, sy - h2 + 5, SIL[2], 1, h2 - 6); x += 7; }
      else if (kind === 2) { const w2 = 10 + Math.floor(rnd() * 6), h2 = 6 + Math.floor(rnd() * 3); px(s, x, sy - h2, SIL[0], w2, h2); px(s, x, sy - h2, SIL[2], w2, 1); px(s, x + Math.floor(w2 / 2) - 1, sy - h2 + 2, SIL[2], 2, 2); x += w2 + 3; }
      else if (kind === 3) { const n = 3 + Math.floor(rnd() * 4); for (let i = 0; i < n; i++) { const h2 = 9 + Math.floor(rnd() * 5); px(s, x + i * 3, sy - h2, SIL[i % 2], 2, h2); px(s, x + i * 3, sy - h2 + 2, SIL[2], 2, 1); } x += n * 3 + 3; }
      else x += 6 + Math.floor(rnd() * 10);
    }
    px(s, 0, sy, PAL.wood[3], FW, 1); px(s, 0, sy + 1, PAL.wood[2], FW, 2); px(s, 0, sy + 3, INK, FW, 1); px(s, 0, sy + 4, 'rgba(8,6,14,.5)', FW, 2);
  }
  for (const vx of [0, 136, 272, FW - 5]) { px(s, vx, 0, INK, 5, top); px(s, vx + 1, 0, PAL.wood[2], 3, top); px(s, vx + 1, 0, PAL.wood[3], 1, top); }
  const c2 = shopFront.getContext('2d');
  px(c2, 0, top, INK, FW, 1); px(c2, 0, top + 1, '#d8b888', FW, 1); px(c2, 0, top + 2, '#b08c62', FW, 2); px(c2, 0, top + 4, '#6e4e3a', FW, 1); px(c2, 0, top + 5, INK, FW, 1);
  for (let y = top + 6; y < FH; y++) for (let x = 0; x < FW; x++) px(c2, x, y, x % 18 === 0 ? '#22121c' : x % 18 === 1 ? '#4e2c3a' : (y * 3 + x * 7) % 29 === 0 ? '#341c28' : '#3c2230');
  keeper.forEach((K, blink) => {
    const k = K.getContext('2d'), cx = 28, CL = ['#121c26', '#1b2c36', '#26404c', '#345868'];
    const inside = (x, y) => hyp((x - cx) / 13, (y - 16) / 14) <= 1 || (y >= 26 && hyp((x - cx) / 25, (y - 52) / 26) <= 1);
    for (let y = 0; y < 52; y++) for (let x = 0; x < 56; x++) {
      if (!inside(x + 0.5, y + 0.5)) { if (inside(x + 1.5, y + 0.5) || inside(x - 0.5, y + 0.5) || inside(x + 0.5, y + 1.5) || inside(x + 0.5, y - 0.5)) px(k, x, y, INK); continue; }
      const lit = -(x - cx) / 26 - (y - 20) / 40 + BAYER[(y & 3) * 4 + (x & 3)] / 40;
      px(k, x, y, CL[lit > 0.35 ? 3 : lit > 0 ? 2 : lit > -0.4 ? 1 : 0]);
    }
    for (let y = 12; y < 30; y++) for (let x = cx - 9; x <= cx + 9; x++) { const d = hyp((x - cx) / 8, (y - 21) / 8); if (d <= 1) px(k, x, y, d > 0.85 ? CL[0] : '#08070d'); }
    for (let a = Math.PI * 1.05; a < Math.PI * 1.95; a += 0.06) px(k, Math.round(cx + Math.cos(a) * 9.6), Math.round(21 + Math.sin(a) * 9.6), PAL.brass[3]);
    for (const ex of [cx - 4, cx + 3]) { if (blink) px(k, ex, 20, '#7a3a1a', 2, 1); else { px(k, ex, 18, '#5a2e1a', 2, 1); px(k, ex, 19, '#ffd27a', 2, 1); px(k, ex, 20, '#ff7a2a', 2, 1); } }
    for (let y = 24; y < 43; y++) { const half = Math.max(0, Math.round(6 - (y - 24) * 0.33)); for (let x = cx - half; x <= cx + half; x++) px(k, x, y, x === cx - half || x === cx + half || y === 42 ? '#5e5a72' : (x + y) % 3 === 0 ? PAL.moon[3] : PAL.moon[2]); }
  });
  const q = scrollSheet.getContext('2d'), SW = SCROLL.w, SH = SCROLL.h;
  for (let y = 0; y < SH; y++) { const notch = (y * 13) % 17 === 0 ? 1 : 0; for (let x = notch; x < SW - ((y * 7) % 19 === 0 ? 1 : 0); x++) {
    const edge = x === notch || x === SW - 1 - ((y * 7) % 19 === 0 ? 1 : 0), b = BAYER[(y & 3) * 4 + (x & 3)] / 16, side = Math.min(x, SW - 1 - x);
    px(q, x, y, edge ? INK : side < 3 ? PAL.parch[2] : side < 6 ? (b < 0.5 ? PAL.parch[2] : PAL.parch[3]) : (b < 0.85 ? PAL.parch[4] : PAL.parch[3])); } }
  const bx = SW / 2 - 23, by = 12;
  px(q, bx, by, INK, 46, 46); px(q, bx + 1, by + 1, PAL.parch[1], 44, 44); px(q, bx + 2, by + 2, '#3a2c24', 42, 42); px(q, bx + 2, by + 2, '#4a3a2e', 42, 1);
  for (let x = 14; x < SW - 14; x += 2) px(q, x, 66, PAL.parch[2]);
}
function plumPanel(x, y, w2, h2, fill = IMP.fill) {
  px(g, x + 2, y + 3, 'rgba(8,6,14,.55)', w2, h2);
  px(g, x + 1, y, IMP.ink, w2 - 2, h2); px(g, x, y + 1, IMP.ink, w2, h2 - 2);
  px(g, x + 2, y + 1, IMP.edge, w2 - 4, h2 - 2); px(g, x + 1, y + 2, IMP.edge, w2 - 2, h2 - 4);
  px(g, x + 2, y + 2, fill, w2 - 4, h2 - 4); px(g, x + 2, y + 2, lerpHex(fill, '#ffffff', 0.08), w2 - 4, 1);
}
function hangSign(cx, label) {
  const wS = 108, hS = 20, x = Math.round(cx - wS / 2), y = FY0 + 8;
  for (const rx of [x + 10, x + wS - 11]) for (let ry = FY0; ry < y + 2; ry += 2) px(g, rx, ry, ((ry - FY0) / 2) % 2 ? '#9c8a6a' : '#6e5e46', 1, 2);
  plumPanel(x, y, wS, hS, '#3a3048');
  say(label, x + wS / 2, y + hS / 2, {size: 12, col: '#efe3ff', align: 'center', base: 'middle'});
}
function drawShop() {
  const S2 = G.shop, k = Math.min(1, (G.t - S2.t0) / 0.35), clamp01 = v => Math.max(0, Math.min(1, v));
  if (!shopWall.painted) { paintShop(); shopWall.painted = true; }
  region(FX0, FY0, FW, FH, () => {});
  for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; if (t.x >= FX0 && t.x < FX0 + FW && t.y >= FY0 && t.y < FY0 + FH) texts.splice(i, 1); }
  if (S2.draft) return drawDraft(S2);
  g.drawImage(shopWall, FX0, FY0);
  const kx = FX0 + 22, ky = FY0 + SHOP.counter - 46 + (Math.sin(G.t * 1.6) > 0.6 ? -1 : 0);
  g.drawImage(keeper[G.t % 3.6 > 3.46 ? 1 : 0], kx, ky);
  g.drawImage(shopFront, FX0, FY0);
  const hand = (x, y) => { px(g, x + 1, y - 1, INK, 7, 1); px(g, x, y, INK, 9, 5); px(g, x + 1, y, '#c49276', 7, 4); px(g, x + 1, y, '#e0b494', 7, 1); px(g, x + 3, y + 1, '#9a6a56', 1, 3); px(g, x + 5, y + 1, '#9a6a56', 1, 3); };
  hand(kx + 6, FY0 + SHOP.counter - 2); hand(kx + 41, FY0 + SHOP.counter - 2);
  hangSign(FX0 + 190, w('shop'));
  const P = SHOP.panel, x0 = FX0 + P.x, y0 = FY0 + P.y;
  plumPanel(x0, y0, P.w, P.h); px(g, x0 + SHOP.split, y0 + 5, IMP.ink, 1, P.h - 10); px(g, x0 + SHOP.split + 1, y0 + 5, IMP.edge, 1, P.h - 10);
  const offers = S2.offers;
  if (S2.sel == null || !offers[S2.sel] || offers[S2.sel].sold) { const i = offers.findIndex(o => !o.sold); S2.sel = i >= 0 ? i : S2.sel ?? 0; }
  let focus = offers[S2.sel] ? {k: offers[S2.sel].k, o: offers[S2.sel]} : null;
  offers.forEach((o, i) => {
    const it = SHOP_ITEMS[o.k], sw = 58, sh2 = 78, x = x0 + 7 + i * (sw + 6), y = y0 + 7 + Math.round((1 - backOut(clamp01(k * 1.3 - i * 0.12))) * 18);
    const price = relicPrice(o.k), lvNext = ownedLv(o.k) + (o.sold ? 0 : 1), maxLv = RELIC_LV[o.k].length, hov = over(x, y, sw, sh2), tc = TIER_COL[it.tier];
    if (hov) focus = {k: o.k, o};
    px(g, x + 2, y + 3, lerpHex(tc, '#000000', 0.35), sw, sh2);
    px(g, x, y, INK, sw, sh2); px(g, x + 1, y + 1, IMP.slot, sw - 2, sh2 - 2); px(g, x + 1, y + 1, tc, sw - 2, 3);
    px(g, x + 5, y + 8, INK, sw - 10, 42); px(g, x + 6, y + 9, IMP.plate, sw - 12, 40); px(g, x + 6, y + 9, IMP.ink, sw - 12, 1);
    const A = emblems[`i_${it.icon}`] ?? emblems[it.icon]; if (A) drawArt(g, A, x + sw / 2 - 16, y + 13, 2);
    for (let l = 0; l < maxLv; l++) px(g, x + sw / 2 - maxLv * 3 + l * 6, y + 53, l < lvNext ? '#ffd65a' : IMP.ink, 4, 3);
    if (o.sold) { px(g, x + 1, y + 1, 'rgba(20,16,26,.72)', sw - 2, sh2 - 2); const I = ICONS.check; I.forEach((row, j) => [...row].forEach((ch, c) => { if (ch !== '.') px(g, x + sw / 2 - 7 + c * 2, y + 30 + j * 2, '#6ff0b8', 2, 2); })); }
    else { drawArt(g, emblems.i_ember, x + 9, y + 58, 1); say(price, x + 27, y + 66, {size: 12, col: G.embers >= price ? '#ffb07a' : '#7a6a80', base: 'middle'}); }
    const chosen = S2.sel === i, edge = chosen ? '#fcd535' : hov ? IMP.mauve : null;
    if (edge) { px(g, x - 1, y - 1, edge, sw + 2, 1); px(g, x - 1, y + sh2, edge, sw + 2, 1); px(g, x - 1, y - 1, edge, 1, sh2 + 2); px(g, x + sw, y - 1, edge, 1, sh2 + 2); }
    region(x, y, sw, sh2, () => { if (S2.sel === i && !o.sold) buy(o); else S2.sel = i; });
  });
  const own = [...new Set(G.relics)], bx0 = x0 + SHOP.split + 7, by0 = y0 + 9;
  for (let i = 0; i < 24; i++) {
    const x = bx0 + (i % 6) * 19, y = by0 + Math.floor(i / 6) * 19, kk = own[i];
    px(g, x, y, IMP.ink, 18, 18); px(g, x + 1, y + 1, kk ? IMP.slot : IMP.plate, 16, 16);
    if (!kk) continue;
    const it = SHOP_ITEMS[kk], A = emblems[`i_${it.icon}`] ?? emblems[it.icon]; if (A) drawArt(g, A, x + 1, y + 1, 1);
    say(ownedLv(kk), x + 17, y + 18, {size: 8, col: '#ffd65a', align: 'right', base: 'bottom'});
    if (over(x, y, 18, 18)) { focus = {k: kk}; px(g, x, y, IMP.mauve, 18, 1); px(g, x, y + 17, IMP.mauve, 18, 1); px(g, x, y, IMP.mauve, 1, 18); px(g, x + 17, y, IMP.mauve, 1, 18); }
    region(x, y, 18, 18, () => {});
  }
  const I = SHOP.info, ix = FX0 + I.x, iy = FY0 + I.y;
  plumPanel(ix, iy, I.w, I.h);
  if (focus) {
    const it = SHOP_ITEMS[focus.k], lvShow = focus.o ? ownedLv(focus.k) + (focus.o.sold ? 0 : 1) : ownedLv(focus.k);
    px(g, ix + 3, iy + 3, IMP.slot, I.w - 6, 15); px(g, ix + 3, iy + 3, TIER_COL[it.tier], I.w - 6, 2);
    say(it.name[lang], ix + I.w / 2, iy + 11, {size: 10, col: '#ffe6b0', align: 'center', base: 'middle'});
    say(`${TIER_NAME[lang][it.tier]} · ${w('lvTag', {n: lvShow})}`, ix + I.w / 2, iy + 22, {size: 8, col: lerpHex(TIER_COL[it.tier], '#ffffff', 0.5), align: 'center'});
    say(relicText(focus.k, lvShow), ix + 7, iy + 35, {size: 8, col: IMP.text, wrap: I.w - 14});
    if (focus.o && !focus.o.sold) { const o = focus.o, price = relicPrice(o.k); button({x: ix + 8, y: iy + I.h - 25, w: I.w - 16, h: 20}, 'y', `${w('buy')} · ${price}`, {disabled: G.embers < price, on: () => buy(o)}); }
    else if (focus.o) say(w('bought'), ix + I.w / 2, iy + I.h - 15, {size: 10, col: '#6ff0b8', align: 'center', base: 'middle'});
  }
  const rc = 1 + S2.rerolls;
  button({x: x0, y: FY0 + FH - 28, w: 96, h: 22}, 'g', `${w('reroll')} · ${rc}`, {disabled: G.embers < rc, on: reroll});
  button({x: x0 + P.w - 100, y: FY0 + FH - 28, w: 100, h: 22}, 'y', w('nextWave'), {glow: true, on: startPrep});
}
function drawDraft(S2) {
  g.fillStyle = 'rgba(10,8,20,.8)'; g.fillRect(FX0, FY0, FW, FH);
  hangSign(FX0 + FW / 2, w('draft'));
  const n = S2.offers.length, sw = SCROLL.w, gap = 18, xs = FX0 + Math.round(FW / 2 - (n * sw + (n - 1) * gap) / 2), top = FY0 + 38;
  S2.offers.forEach((o, i) => {
    const it = SHOP_ITEMS[o.k], kk = Math.max(0, Math.min(1, (G.t - S2.t0 - 0.12 * i) / 0.45)), open = Math.round((1 - (1 - kk) ** 3) * SCROLL.h), x = xs + i * (sw + gap);
    const hov = kk >= 1 && over(x - 4, top, sw + 8, SCROLL.h + 12), y = top - (hov ? 2 : 0);
    if (hov) { g.fillStyle = `rgba(252,213,53,${0.12 + 0.06 * Math.sin(G.t * 4)})`; g.fillRect(x - 4, y + 2, sw + 8, open + 10); }
    if (open > 0) g.drawImage(scrollSheet, 0, 0, sw, open, x, y + 6, sw, open);
    if (open >= 60) { const A = emblems[`i_${it.icon}`] ?? emblems[it.icon]; if (A) drawArt(g, A, x + sw / 2 - 16, y + 6 + 19, 2); }
    if (kk >= 1) {
      if (it.rar) { const tw = lang === 'zh' ? 30 : 58; px(g, x + sw / 2 - tw / 2 - 1, y + 6 + 54, INK, tw + 2, 13); px(g, x + sw / 2 - tw / 2, y + 6 + 55, '#24202e', tw, 11); px(g, x + sw / 2 - tw / 2, y + 6 + 55, CORE_RAR[it.rar].col, tw, 1);
        say(CORE_RAR[it.rar][lang], x + sw / 2, y + 6 + 61, {size: 8, col: CORE_RAR[it.rar].col, align: 'center', base: 'middle'}); }
      say(it.name[lang], x + sw / 2, y + 6 + 72, {size: 10, col: '#3a2418', align: 'center', shadow: null});
      say(it.does[lang], x + 8, y + 6 + 88, {size: 8, col: '#5e4c36', shadow: null, wrap: sw - 16});
      if (hov) say(w('pick'), x + sw / 2, y + 6 + SCROLL.h - 10, {size: 10, col: '#6a4ca0', align: 'center', base: 'middle', shadow: null});
      region(x - 4, top, sw + 8, SCROLL.h + 12, () => take(o));
    }
    for (const ry of [y, y + 6 + open]) {
      px(g, x - 4, ry, INK, sw + 8, 6); px(g, x - 3, ry + 1, PAL.wood[3], sw + 6, 1); px(g, x - 3, ry + 2, PAL.wood[2], sw + 6, 2); px(g, x - 3, ry + 4, PAL.wood[1], sw + 6, 1);
      for (const kx of [x - 8, x + sw + 4]) { px(g, kx, ry - 1, INK, 4, 8); px(g, kx + 1, ry, '#5a2a3a', 2, 6); px(g, kx + 1, ry, '#8a4a5a', 1, 2); }
    }
  });
  const rc = 1 + S2.rerolls;
  button({x: FX0 + 16, y: FY0 + FH - 28, w: 96, h: 22}, 'g', `${w('reroll')} · ${rc}`, {disabled: G.embers < rc, on: reroll});
}
function drawBanner() {
  const B = G.banner, k = Math.min(1, (G.t - B.t0) / 0.5), held = B.held, E = B.end;
  const x0 = FX0, wB = FW;
  if (k > 0.3) for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; if (t.x >= FX0 && t.x < FX0 + FW && t.y >= FY0 && t.y < FY0 + FH) texts.splice(i, 1); }
  g.fillStyle = `rgba(4,3,8,${0.78 * k})`; g.fillRect(x0, FY0, wB, FH);
  const cx = x0 + wB / 2, cy = E ? FY0 + 50 : FY0 + 102, stopped = E && G.t >= E.doneAt;
  const col = E && stopped ? hexRgb(prizeCol(E.prize)) : held || B.left ? '252,213,53' : '246,70,93';
  g.save(); g.beginPath(); g.rect(FX0, FY0, FW, FH); g.clip();
  const rcy = E ? FY0 + 148 : cy;
  for (let i = 0; i < 12; i++) {
    const a = G.t * 0.4 + (i * Math.PI) / 6;
    g.fillStyle = `rgba(${col},${(stopped ? 0.1 : 0.06) * k})`; g.beginPath(); g.moveTo(cx, rcy); g.lineTo(cx + Math.cos(a) * 280, rcy + Math.sin(a) * 280); g.lineTo(cx + Math.cos(a + 0.18) * 280, rcy + Math.sin(a + 0.18) * 280); g.fill();
  }
  g.restore();
  const sc = 0.6 + 0.4 * backOut(k);
  const title = held ? w('held', {n: G.wave}) : B.lost ? w('lostWave', {n: G.wave}) : B.left ? w('settled') : w('fell');
  say(title, cx, cy, {size: Math.round(26 * sc), col: held || B.left ? '#ffe066' : '#f6465d', align: 'center', base: 'middle', shadow: held || B.left ? '#6a2c00' : '#3a0a14'});
  const chips = (row, ly, rim, fill) => row.forEach(([t, c2], i) => {
    const bw = Math.min(96, Math.floor((FW - 8) / row.length) - 4), lx = Math.round(cx - row.length * (bw + 4) / 2 + i * (bw + 4) + 2); px(g, lx, ly, INK, bw, 16); px(g, lx + 1, ly + 1, fill, bw - 2, 14); px(g, lx + 1, ly + 1, rim, bw - 2, 1);
    say(t, lx + bw / 2, ly + 8, {size: 8, col: c2, align: 'center', base: 'middle'}); });
  if (E) { if (k >= 1) drawDraw(B, E, cx, chips); return; }
  if (k >= 1) {
    if (held) {
      chips([[w('coinGot', {n: B.got.coin}), '#ffe066']], cy + 22, '#c98a12', '#1a1408');
      chips([[w('embers', {n: B.embers ?? 0}), '#c9a8ff'], ...(B.fast ? [[w('fast', {n: B.fast}), '#c9a8ff']] : []), ...(B.flawless ? [[w('flawless', {n: B.flawless}), '#c9a8ff']] : [])], cy + 40, '#6a4ca0', '#120e1c');
    } else if (B.coin) chips([[w('coinGot', {n: B.coin}), '#ffe066']], cy + 22, '#c98a12', '#1a1408');
    button({x: cx - 40, y: cy + 66, w: 80, h: 26}, 'y', w('next'), {glow: true, on: nextWave});
  }
}
const REVEAL = {dur: 1.6, row: 22, next: 1.05, spin: 0.85};
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
function drawDraw(B, E, cx, chips) {
  say(w('heldN', {n: E.held}), cx, FY0 + 74, {size: 8, col: '#e6e6e6', align: 'center', base: 'middle'});
  const bw = 18, gap = 4, n = POOLS.length, bx = Math.round(cx - (n * bw + (n - 1) * gap) / 2), by = FY0 + 84;
  for (let i = 0; i < n; i++) {
    const lit = i <= E.tier, x = bx + i * (bw + gap);
    px(g, x, by, INK, bw, 8); px(g, x + 1, by + 1, lit ? '#fcd535' : '#2e2a3c', bw - 2, 6); if (lit) px(g, x + 1, by + 1, '#fff6c4', bw - 2, 1);
  }
  say(w('poolDraws', {n: E.tier + 1, m: E.n}), cx, by + 16, {size: 8, col: '#ffd65a', align: 'center', base: 'middle'});
  const rw = 196, rh = REVEAL.row * 3, rx = Math.round(cx - rw / 2), ry = FY0 + 112, R0 = REVEAL.row;
  const startOf = k => E.reveal + (k ? REVEAL.dur + (k - 1) * REVEAL.next + (REVEAL.next - REVEAL.spin) : 0), durOf = k => k ? REVEAL.spin : REVEAL.dur;
  const stopAt = k => startOf(k) + durOf(k), stopped = G.t >= E.doneAt, cur = Math.min(E.n - 1, E.prizes.findIndex((_, k) => G.t < stopAt(k)) === -1 ? E.n - 1 : E.prizes.findIndex((_, k) => G.t < stopAt(k)));
  const got = E.prizes.filter((_, k) => G.t >= stopAt(k)).length;
  if (stopped) { const a = 0.22 + 0.08 * Math.sin(G.t * 5); g.fillStyle = `rgba(${hexRgb(prizeCol(E.prize))},${a})`; g.fillRect(rx + 30, FY0, rw - 60, FH); }
  px(g, rx - 4, ry - 4, INK, rw + 8, rh + 8); for (let i = 0; i < rw + 6; i++) { px(g, rx - 3 + i, ry - 3, BRASS[i % 7 ? 3 : 5]); px(g, rx - 3 + i, ry + rh + 2, BRASS[1]); }
  for (let j = 0; j < rh + 6; j++) { px(g, rx - 3, ry - 3 + j, BRASS[3]); px(g, rx + rw + 2, ry - 3 + j, BRASS[1]); }
  px(g, rx, ry, '#120e1c', rw, rh);
  for (let k = 0; k < got; k++) if (!(E.heard ??= [])[k]) { E.heard[k] = true; if (k < E.n - 1) { SND.stamp(); if (prizeRank(E.prizes[k]) >= 1) SND.core(); } }
  if (!stopped) {
    const show = cur > 0 && G.t < startOf(cur) ? cur - 1 : cur;
    const e = Math.max(0, Math.min(1, (G.t - startOf(show)) / durOf(show))), ease = 1 - (1 - e) ** 3, strip = E.strips[show], pos = ease * (strip.length - 1), landed = e >= 1;
    g.save(); g.beginPath(); g.rect(rx, ry, rw, rh); g.clip();
    for (let i = Math.floor(pos) - 2; i <= Math.floor(pos) + 2; i++) {
      const it = strip[i]; if (!it || Math.abs(i - pos) > 1.3) continue;
      const yy = ry + rh / 2 + (i - pos) * R0, mid = Math.abs(i - pos) < 0.5;
      say(prizeText(it), cx, yy, {size: mid && landed ? 12 : 8, col: mid ? prizeCol(it) : '#5d5774', align: 'center', base: 'middle', shadow: INK});
    }
    g.restore();
    px(g, rx, ry + R0 - 1, '#4a3f55', rw, 1); px(g, rx, ry + 2 * R0, '#4a3f55', rw, 1);
    say(w('drawK', {k: show + 1, n: E.n}), rx + rw - 4, ry + 6, {size: 8, col: '#8a7ca0', align: 'right', base: 'middle'});
    const tickI = Math.floor(pos); if (G.t >= startOf(show) && !landed && tickI !== E.tickI) { E.tickI = tickI; SND.tick(); }
    E.prizes.slice(0, got).forEach((pz, k) => { const col2 = k % 2, row = Math.floor(k / 2), lx = Math.round(cx - 98 + col2 * 100), ly = ry + rh + 8 + row * 15;
      px(g, lx, ly, INK, 96, 13); px(g, lx + 1, ly + 1, '#1a1724', 94, 11); say(prizeText(pz), lx + 48, ly + 7, {size: 8, col: prizeCol(pz), align: 'center', base: 'middle'}); });
    return;
  }
  const rows = Math.ceil(E.n / 2), rh2 = Math.min(R0, Math.floor((rh - 4) / rows));
  E.prizes.forEach((pz, k) => { const col2 = E.n === 1 ? 0.5 : k % 2, row = Math.floor(k / 2), lx = Math.round(rx + 4 + col2 * (rw - 8) / 2), ly = Math.round(ry + 2 + (rh - 4 - rows * rh2) / 2 + row * rh2);
    if (pz === E.prize) px(g, lx, ly + 1, `rgba(${hexRgb(prizeCol(pz))},0.18)`, (rw - 8) / 2, rh2 - 2);
    say(prizeText(pz), lx + (rw - 8) / 4, ly + rh2 / 2, {size: 8, col: prizeCol(pz), align: 'center', base: 'middle', shadow: INK}); });
  if (!E.sounded) { E.sounded = true; SND.prize(prizeRank(E.prize)); G.shake = Math.max(G.shake, 2); }
  chips([[w('xpGot', {n: E.bank.xp.toLocaleString('en')}), '#ffd98a'], ...(E.bank.heroXp ? [[w('heroXpGot', {n: E.bank.heroXp.toLocaleString('en')}), '#ffd98a']] : [])], ry + rh + 6, '#c98a12', '#1a1408');
  const S2 = spoilsSum(E.bank);
  if (S2.row.length) { chips(S2.row, ry + rh + 25, '#6a4ca0', '#120e1c'); region(cx - 200, ry + rh + 25, 400, 16, null, {tip: {spoils: E.bank}}); }
  button({x: cx - 44, y: ry + rh + 45, w: 88, h: 24}, 'y', w('again'), {glow: true, on: nextWave});
}
function drawTip() {
  if (G.confirm || G.drag?.live) return;
  const h0 = hits.find(h2 => h2.tip && G.hover && G.hover[0] >= h2.x && G.hover[0] < h2.x + h2.w && G.hover[1] >= h2.y && G.hover[1] < h2.y + h2.h);
  if (!h0) return;
  let lines;
  if (h0.tip?.ap) lines = [[`${w('apW')} ${AP.off ? '∞' : `${Math.floor(apNow())} / ${AP.max}`}`, '#8fd8ff'], [w('apTip', {n: AP.per, s: AP.regenSecs}), '#e6e6e6']];
  else if (h0.tip?.spoils) { const L2 = spoilsSum(h0.tip.spoils).lines; lines = [[w('spoilsT'), '#ffd65a'], ...(L2.length > 22 ? [...L2.slice(0, 21), [`… +${L2.length - 21}`, '#929292']] : L2)]; }
  else if (h0.tip?.pool) { const t = poolNow(); lines = [[w('poolT', {n: t + 1}) + ` · ${w('poolDrawsN', {m: DRAWS[t]})}`, '#ffd65a'], ...poolLines(t), [w('poolSure', {g: GRADE_NAME[lang][SURE_GEAR[t]]}), GEAR_COL[SURE_GEAR[t]]], [t < POOLS.length - 1 ? w('poolNext', {w: (t + 1) * 10, n: t + 2}) : w('poolTop'), '#8fd8ff'], [w('poolHow', {n: DRAWS[t]}), '#929292']]; }
  else if (h0.tip === 'core') lines = [[w('coreScroll'), '#c9a8ff'], [w('coreIn', {n: G.coreIn}), '#e6e6e6']];
  else if (h0.tip === 'places') lines = [[w('deploy', {a: usedPlaces(), b: capOf()}), '#e6e6e6']];
  else if (h0.tip?.bond) { const r = h0.tip.bond, t = bondTier(r); lines = [[w('synT', {r: WORDS[lang].roles[r]}), t ? '#ffd65a' : '#929292'], [`2 / 4: ${BOND_D[r][lang]}`, '#e6e6e6'], ...(t ? [] : [[w('synNone'), '#929292']])]; }
  else if (h0.tip?.item) { const k = h0.tip.item, it = SHOP_ITEMS[k], tgt = k === 'c_totem' ? CORE_W.totem : k === 'c_ban' ? CORE_W.banned : null;
    lines = [[it.name[lang] + (it.tier ? ` · ${TIER_NAME[lang][it.tier]}` : it.rar ? ` · ${CORE_RAR[it.rar][lang]}` : ''), it.kind === 'core' ? CORE_RAR[it.rar]?.col ?? '#c9a8ff' : '#ff9a6a'], [it.does[lang], '#e6e6e6'],
      ...(it.per ? [[w('usesLeft', {n: usesLeft(k), m: it.per * (G.echo === k && hasCore('c_echo') ? 2 : 1)}), '#8fd8ff']] : []), ...(tgt && SQUAD[tgt] ? [[`${w('target')}: ${SQUAD[tgt].name[lang]}`, '#ffe066']] : []),
      ...(k === 'c_echo' && G.echo ? [[`${w('target')}: ${SHOP_ITEMS[G.echo].name[lang]}`, '#ffe066']] : []), ...(k === 'c_merc' ? [[w('mercLeft', {n: MERC.perRun - (G.mercRun ?? 0)}), '#929292']] : []),
      [`${w('owned')}: ${[...G.cores, ...G.relics].filter(x => x === k).length}`, '#929292']]; }
  else if (h0.tip?.main && !h0.tip.unit) { const M = SQUAD.me; lines = [[M.name[lang], GRADE_COL[M.grade] ?? GRADE_COL.starlit], [w('mainTip'), '#929292'],
    [`${w('hp')} ${M.hp.toLocaleString('en')}  ${w('atk')} ${M.atk.toLocaleString('en')}  ${w('def')} ${M.def}`, '#e6e6e6'], ...skillsOf({h: M, star: 4}).map(sk => [`${SKILL[sk][lang][0]}${lang === 'zh' ? '：' : ': '}${SKILL[sk][lang][1]}`, '#ff9a6a'])]; }
  else {
    const u = h0.tip.unit, b = h0.tip.bench != null ? G.bench[h0.tip.bench] : null, k = u ? u.k : b?.k, star = u ? u.star : b?.star;
    if (!k) return;
    const h = SQUAD[k], m = STAR_MUL[star];
    lines = [[`${h.name[lang]} · ${w('star', {n: star})}`, GRADE_COL[h.grade]], [`${WORDS[lang].roles[h.role]} · ${w('lv', {n: h.lvl})}`, '#929292'],
      [`${w('hp')} ${(u ? u.max : Math.round(h.hp * m)).toLocaleString('en')}  ${w('atk')} ${Math.round(u ? atkOf(u) : h.atk * m)}  ${w('def')} ${Math.round(h.def * m)}`, '#e6e6e6'],
      [`${w('from')}: ${h.gear ? w('gear', {n: h.gear}) : w('base')}`, h.gear ? '#0ecb81' : '#929292'],
      ...Object.keys(u?.res ?? {}).map(el => [w('runeRes', {el: WORDS[lang].els[el]}), EL_COL[el]]),
      ...((u ?? b)?.aff ?? []).map(a => [a.k === 'heavy' ? w('heavyD') : a.k === 'light' ? w('lightD') : `${WORDS[lang].aff[a.k]} +${a.v}%`, AFF_COL[a.k] ?? '#ffd65a']),
      ...(() => { const o = u ?? b, C = CLASSES[o?.cls2];
        const head = C ? [[w('classIs', {c: (o.star ?? 1) >= 3 ? C.promo[lang] : C.name[lang]}) + (o.benming ? ` · ${w('benming')}` : ''), '#c9a8ff']] : [];
        return [...head, ...skillsOf(o.h ? o : {...o, h}).map(sk => [`${SKILL[sk][lang][0]}${lang === 'zh' ? '：' : ': '}${SKILL[sk][lang][1]}`, '#ff9a6a'])]; })(),
      ...((u ?? b)?.lv ? (() => { const m = feedMul(u ?? b), pc = v => Math.round((v - 1) * 100); return [[w('absorb', {n: (u ?? b).lv}), '#ffd65a'], [w('absorbD', {a: pc(m.atk), b: pc(m.hp), c: pc(m.speed)}), '#c8c0e0']]; })() : [])];
  }
  const k = S * dpr, pad = 8 * k, lh = 13 * k;
  out.font = `${Math.round(10 * k)}px "BB Pixel", "PingFang SC", monospace`;
  const wT = Math.max(...lines.map(([t]) => out.measureText(t).width)) + pad * 2, hT = lines.length * lh + pad * 2 - 3 * k;
  let x = (G.hover[0] + 12) * k, y = (G.hover[1] + 12) * k;
  if (x + wT > cv.width) x = G.hover[0] * k - wT - 12 * k;
  if (y + hT > cv.height) y = G.hover[1] * k - hT - 12 * k;
  y = Math.max(y, 12 * k); x = Math.max(x, 2 * k);
  for (const rx of [x + 10 * k, x + wT - 11 * k]) for (let ry = y - 12 * k; ry < y; ry += 2 * k) { out.fillStyle = (ry / k) % 4 < 2 ? '#9c8a6a' : '#6e5e46'; out.fillRect(rx, ry, k, 2 * k); }
  out.fillStyle = INK; out.fillRect(x + 3 * k, y + 3 * k, wT, hT);
  out.fillStyle = '#2c2434'; out.fillRect(x, y, wT, hT);
  out.fillStyle = '#4a3f55'; out.fillRect(x, y, wT, k);
  out.strokeStyle = '#5d4f68'; out.lineWidth = Math.max(1, k); out.strokeRect(x + k / 2, y + k / 2, wT - k, hT - k);
  out.textAlign = 'left'; out.textBaseline = 'top';
  lines.forEach(([t, col], i) => { out.fillStyle = col; out.fillText(t, x + pad, y + pad + i * lh); });
}

const toLow = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LW, (e.clientY - r.top) / r.height * LH]; };
cv.addEventListener('pointermove', e => { G.hover = toLow(e); if (G.drag && !G.drag.live && hyp(G.hover[0] - G.drag.x0, G.hover[1] - G.drag.y0) > 4) { G.drag.live = true; G.sel = null; } const hv = [...hits].reverse().find(h2 => h2.on && G.hover[0] >= h2.x && G.hover[0] < h2.x + h2.w && G.hover[1] >= h2.y && G.hover[1] < h2.y + h2.h); cv.style.cursor = hv ? 'pointer' : 'default';
  const hk = hv ? `${hv.x},${hv.y}` : null; if (hk !== G.hoverKey) { G.hoverKey = hk; if (hk && !G.mouseDown) SND.hover(); } });
cv.addEventListener('pointerleave', () => { G.hover = null; });
const unitBox = (u, x, y) => { const [ux, uy] = slotPos(u.slot); return x >= ux - 14 && x < ux + 14 && y >= uy - 44 && y < uy + 6; };
const benchBox = (i, x, y) => { const bx = TRAY.x + 166 + i * 40, by = TRAY.y + 16; return x >= bx && x < bx + 36 && y >= by && y < by + 40; };
function dragFrom(x, y) {
  if (G.phase !== 'prep' || G.confirm || G.banner || G.shop) return null;
  const u = G.units.find(o => o.alive && unitBox(o, x, y)); if (u) return {u, k: u.k};
  const i = G.bench.findIndex((b, j) => b && benchBox(j, x, y)); if (i >= 0) return {bench: i, k: G.bench[i].k};
  return null;
}
function dropTarget(x, y) {
  const D = G.drag;
  const t = G.units.find(o => o.alive && o !== D.u && unitBox(o, x, y)); if (t) return {unit: t};
  const sl = SLOT_XY.findIndex(([sx, sy]) => Math.abs(x - sx) < 22 && y >= sy - 44 && y < sy + 10);
  if (sl >= 0 && !G.units.some(o => o.alive && o.slot === sl)) return {slot: sl};
  const bi = G.bench.findIndex((_, j) => benchBox(j, x, y)); if (bi >= 0) return {bench: bi};
  return null;
}
function drop(x, y) {
  const D = G.drag, T = dropTarget(x, y); if (!T) return;
  if (T.unit) return askAbsorb(T.unit, D.u ? {unit: D.u} : {bench: D.bench});
  if (D.u) {
    if (T.slot != null) { D.u.slot = T.slot; return; }
    const b = G.bench[T.bench], entry = {k: D.u.k, star: D.u.star, aff: D.u.aff, lv: D.u.lv, res: D.u.res};
    if (!b) { G.bench[T.bench] = entry; G.units.splice(G.units.indexOf(D.u), 1); return; }
    if (usedPlaces() - costOf(D.u) + costOf(b) > capOf()) { const [ux, uy] = slotPos(D.u.slot); toast(w('capFull'), ux, uy - 50, '#f6465d'); return; }
    const slot = D.u.slot; G.units.splice(G.units.indexOf(D.u), 1); G.bench[T.bench] = entry;
    const nu = unit(b.k, b.star, slot, b); nu.born = G.t; G.units.push(nu); ring(...slotPos(slot)); return;
  }
  if (T.slot != null) return swapIn(D.bench, T.slot);
  if (T.bench !== D.bench) { const t2 = G.bench[T.bench]; G.bench[T.bench] = G.bench[D.bench]; G.bench[D.bench] = t2; }
}
cv.addEventListener('pointerdown', e => { G.mouseDown = true; G.hover = toLow(e); const [x, y] = G.hover, TV = G.tutView, held = TV?.block && !(TV.allow && TV.hole && x >= TV.hole.x - 3 && x < TV.hole.x + TV.hole.w + 3 && y >= TV.hole.y - 3 && y < TV.hole.y + TV.hole.h + 3), src = held ? null : dragFrom(x, y); G.drag = src ? {...src, x0: x, y0: y, live: false} : null; });
cv.addEventListener('pointerup', e => {
  G.mouseDown = false;
  const [x, y] = toLow(e);
  if (G.drag?.live) { if (LOCK) { const D = G.drag; G.drag = null; submit({t: 'drag', x0: D.x0, y0: D.y0, x, y}); } else { drop(x, y); G.drag = null; } return; }
  G.drag = null;
  const inR = (r2, m = 0) => r2 && x >= r2.x - m && x < r2.x + r2.w + m && y >= r2.y - m && y < r2.y + r2.h + m, TV = G.tutView;
  const ht = [...hits].reverse().find(h2 => h2.on && h2.tut && inR(h2)); if (ht) { ht.on(); return; }
  if (TV?.block && !(TV.allow && inR(TV.hole, 3))) return;
  const h0 = [...hits].reverse().find(h2 => h2.on && (!G.confirm || h2.modal) && x >= h2.x && x < h2.x + h2.w && y >= h2.y && y < h2.y + h2.h);
  if (LOCK) { if (h0 || G.sel) submit({t: 'click', x, y}); return; }
  if (h0) { SND.click(); h0.on(); } else if (G.sel) G.sel = null;
});
function keyAction(k) { if (G.confirm) { if (k === 'Enter') doAbsorb(); else if (k === 'Escape') G.confirm = null; return; } if (k === ' ' || k === 'Enter') { if (G.banner) nextWave(); else if (G.phase === 'shop') startPrep(); else if (G.phase === 'draft') return; else if (G.grid && G.lines.length) collect(); else if (G.phase === 'prep') spin(); } }
addEventListener('keydown', e => { if (G.tutView?.block) { if ((e.key === ' ' || e.key === 'Enter') && tutStep()?.wait === 'next') { e.preventDefault(); tutNext(); } return; }
  if (![' ', 'Enter', 'Escape'].includes(e.key) || (e.key === 'Escape' && !G.confirm)) return; e.preventDefault();
  if (LOCK) submit({t: 'key', k: e.key}); else keyAction(e.key); });

G.judge = isJudge(G.wave) ? 'sudden' : null; G.waveList = rollWave(G.wave);
paintField();
paintChrome();
paintTiles();
ambient();
let last = performance.now(), acc = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const sp = G.phase === 'fight' ? (G.speed ?? 1) : 1;
  if (LOCK) { if (!G.waiting) { acc += dt * sp; let n = 0; while (acc >= TICK && n < 12) { lockStep(TICK); acc -= TICK; n++; } if (n >= 12) acc = 0; } }
  else for (let i = 0; i < sp; i++) { G.t += dt; runLater(); reelsUpdate(); fightUpdate(dt); }
  draw(dt * sp);
  requestAnimationFrame(loop);
}
const BENCH_MAX = Number(QS.get('max') || 30), BOT = {spent: 0, done: false, wall: performance.now(), fights: 0};
const botSpins = () => Math.min(spinsMax(), POLICY === 'earn' ? spinsMax() : POLICY === 'free' ? freeNow() : POLICY === 'one' ? freeNow() + 1 : POLICY === 'two' ? freeNow() + 2 : POLICY === 'three' ? freeNow() + 3 : POLICY === 'four' ? freeNow() + 4 : spinsMax());
function botArrange() {
  for (let guard = 0; guard < 12 && usedPlaces() > capOf(); guard++) {
    const live = G.units.filter(u => u.alive), rank = u => u.star * 100 + (u.lv ?? 0) + (MAX_STAR[u.h.grade] ?? 2) * 0.1;
    const victim = live.filter(u => costOf(u) > 0).sort((a, c) => rank(a) - rank(c) || (c.born ?? 0) - (a.born ?? 0))[0]; if (!victim || live.length < 2) break;
    const eater = live.filter(u => u !== victim).sort((a, c) => (c.k === victim.k) - (a.k === victim.k) || (MAX_STAR[c.h.grade] - MAX_STAR[a.h.grade]) || c.star - a.star)[0]; if (!eater) break;
    G.units.splice(G.units.indexOf(victim), 1);
    feedTo(eater, {k: victim.k, star: victim.star, aff: victim.aff, lv: victim.lv, res: victim.res});
  }
}
const SMART = QS.get('smart') === '1';
const nVis = (r, n) => { const L = r.strip.length, m = i => ((i % L) + L) % L; return [r.strip[m(n + 2)], r.strip[m(n + 1)], r.strip[m(n)]]; };
const boardScore = gr => { const ev = evaluate(gr); return ev.summons.reduce((x, o) => x + o.star * (o.n ?? 1), 0) * 10 + ev.lines.length; };
function botNudge() {
  if (!canNudge()) return false;
  const now = boardScore(G.grid), tot = Object.values(WEIGHTS).reduce((x, v) => x + v, 0); let best = null;
  for (let col = 0; col < 3; col++) for (const dir of G.base.reverse ? [1, -1] : [1]) {
    let ev = 0;
    for (const [k, wt] of Object.entries(WEIGHTS)) { if (!wt) continue;
      const c = G.grid.map(row => row[col]), next = dir > 0 ? [k, c[0], c[1]] : [c[1], c[2], k];
      ev += wt / tot * boardScore(G.grid.map((row, i) => row.map((v, cc) => (cc === col ? next[i] : v)))); }
    if (ev > now + 0.5 && (!best || ev > best.ev)) best = {col, dir, ev};
  }
  if (!best) return false;
  nudge(best.col, best.dir); BOT.nudges = (BOT.nudges ?? 0) + 1; return true;
}
function botHold() {}
function relicScore(k) {
  const F = onField(), n = role => F.filter(u => u.h.role === role).length, roles = new Set(F.map(u => u.h.role)).size;
  const S = {r_horn: 10, r_pact: 9, r_anvil: 8, r_flag: usedPlaces() >= capOf() ? 12 : 3, r_unity: roles >= 3 ? 9 : 2, r_oath: capOf() - usedPlaces() >= 1 ? 6 : 1,
    r_totem: 7, r_boar: 7, r_barricade: 5, r_caltrops: 5, r_gate: G.gate <= 3 ? 8 : 3, r_fire: 6, r_shadow: 3, r_wake: isBoss(G.wave + 1) || isBoss(G.wave + 2) ? 6 : 3,
    r_whistle: 5, r_eyrie: n('hunter') ? 7 : 2, r_forge: n('farmer') ? 4 : 1, r_crate: 6,
    m_axe: 3 * n('woodcutter'), m_chisel: 3 * n('miner'), m_arrow: 3 * n('hunter'), m_herb: 3 * n('farmer'), m_plan: 3 * n('builder')};
  return S[k] ?? 3;
}
function botShop() {
  if (SMART) {
    for (let guard = 0; guard < 12; guard++) {
      const can = G.shop.offers.filter(o => !o.sold && G.embers >= relicPrice(o.k)).map(o => ({o, v: relicScore(o.k) / relicPrice(o.k)})).sort((a, b) => b.v - a.v);
      if (can.length && relicScore(can[0].o.k) >= 4) { buy(can[0].o); continue; }
      const rc = 1 + G.shop.rerolls;
      if (G.shop.rerolls < 2 && G.embers >= rc + 6) { reroll(); BOT.rerolls = (BOT.rerolls ?? 0) + 1; continue; }
      if (can.length) { buy(can[0].o); continue; }
      break;
    }
    return;
  }
  for (let guard = 0; guard < 10; guard++) {
    const can = G.shop.offers.filter(o => !o.sold && G.embers >= relicPrice(o.k)).sort((a, b) => relicPrice(b.k) - relicPrice(a.k));
    if (!can.length) break; buy(can[0]);
  }
}
function botDraft() {
  if (SMART) {
    const main = Object.keys(SQUAD).map(k => [k, G.units.filter(u => u.k === k).reduce((x, u) => x + u.star + (u.lv ?? 0) / 10, 0)]).sort((a, b) => b[1] - a[1])[0][0];
    const pref = ['c_starspin', 'c_banner_twin', 'c_free', 'c_patience', 'c_patch', 'c_crowd', `c_${main}`, 'c_cascade', 'c_bell', 'c_streak', 'c_nudge', 'c_hold', 'c_banner_crown', 'c_banner_every', 'c_firstbanner', 'c_eclipse', 'c_mirror', 'c_oathshield', 'c_refund', 'c_glean'];
    let o = pref.map(k => G.shop.offers.find(x => x.k === k)).find(Boolean);
    if (!o && G.shop.rerolls < 1 && G.embers >= 1) { reroll(); BOT.rerolls = (BOT.rerolls ?? 0) + 1; return; }
    take(o ?? G.shop.offers[0]); return;
  }
  const best = Object.entries(SQUAD).sort((a, b) => (MAX_STAR[b[1].grade] - MAX_STAR[a[1].grade]) || b[1].atk - a[1].atk)[0][0];
  const o = G.shop.offers.find(x => x.k === 'c_free') ?? G.shop.offers.find(x => x.k === `c_${best}`) ?? G.shop.offers[0];
  take(o);
}
function botFinish(fell) {
  BOT.done = true;
  const r = {smart: SMART, nudges: BOT.nudges ?? 0, holds: BOT.holds ?? 0, rerolls: BOT.rerolls ?? 0, lost: BOT.lost ?? 0, earned: BOT.earned ?? 0, net: BOT.spent - (BOT.earned ?? 0), p: Number(QS.get('p')), policy: POLICY, seed: Number(QS.get('seed') || 0), lvl: COMMANDER.lvl, power: COMMANDER.power, real: (PROFILE?.heroes ?? []).length, held: fell ? G.wave - 1 : G.wave, coins: BOT.spent,
    units: G.units.length, stars: G.units.map(u => u.star), lv: G.units.map(u => u.lv ?? 0), relics: G.relics.length, cores: G.cores.length, gate: G.gate, secs: Math.round(G.t), wall: Math.round(performance.now() - BOT.wall), log: BOT.log ?? [], stall: !!BOT.stall, ap: G.apUsed ?? 0, gear: (G.runBank?.gear ?? []).reduce((m, x) => { const k = x.beast ? 'beast' : x.grade; m[k] = (m[k] ?? 0) + 1; return m; }, {}), goods: G.runBank?.goods ?? {}, xp: G.runBank?.xp ?? 0, dayHi: DAY.hi};
  globalThis.BENCH_RESULT = r; try { parent.postMessage({bench: r}, '*'); } catch {}
}
function bot() {
  if (BOT.done) return;
  if (G.later?.length || G.orbs.length || G.reels.some(r => r.spinning)) return;
  if (G.banner && !G.banner.logged) { G.banner.logged = true; (BOT.log ??= []).push([G.wave, G.units.filter(u => u.alive).length, G.units.length, G.gateAtFight - G.gate, Math.round(G.t - G.fightT0), G.foes.filter(f => f.alive).length, BOT.spent, G.units.map(u => `${u.k}${u.star}*${u.lv ?? 0}`).join(' '), G.banner.held ? 'H' : G.banner.lost ? 'L' : 'X']); }
  if (G.banner) { if (G.banner.over) return botFinish(true); if (G.banner.lost) BOT.lost = (BOT.lost ?? 0) + 1; if (G.wave >= BENCH_MAX) return botFinish(false); nextWave(); return; }
  if (G.phase === 'shop') { botShop(); startPrep(); return; }
  if (G.phase === 'draft') { botDraft(); return; }
  if (G.draftDue && G.phase === 'prep') { openDraft(); return; }
  if (G.phase !== 'prep') return;
  if (SMART && G.grid && botNudge()) return;
  if (SMART && G.grid) botHold();
  if (G.grid && G.lines.length) { collect(); return; }
  if (G.grid) G.grid = null;
  if (G.spins < botSpins() && G.coins >= priceOf(G.spins) && (POLICY !== 'earn' || priceOf(G.spins) <= (BOT.earned ?? 0) - BOT.spent)) { spin(); BOT.spent += G.lastPrice ?? 0; return; }
  botArrange();
  BOT.fights++; fight();
  if (BOT.fights > 400) botFinish(false);
}
function botGuard() { if (!BOT.done && G.phase === 'fight' && G.t - G.fightT0 > 600) { BOT.stall = true; botFinish(true); }
}
function benchStep(dt, play = true) {
  G.t += dt;
  runLater(); reelsUpdate(); fightUpdate(dt);
  for (const o of G.orbs) if (!o.fired && G.t - o.t0 >= o.dur) { o.fired = true; o.done(); }
  G.orbs = G.orbs.filter(o => !o.fired);
  for (const b of G.bolts) if (!b.fired && G.t - b.t0 >= b.dur) { b.fired = true; b.done(); }
  G.bolts = G.bolts.filter(b => !b.fired);
  for (const fg of G.units.filter(u => u.alive).map(u => u.fg)) { if (!fg.act) fg.stand(); fg.act.update(dt); if (fg.act.done()) fg.stand(); }
  G.fx.length = 0;
  if (play) { botGuard(); bot(); }
}
function lockStep(dt = TICK) {
  G.tick = (G.tick ?? 0) + 1; G.t += dt;
  runLater(); reelsUpdate(); fightUpdate(dt);
  for (const o of G.orbs) if (!o.fired && G.t - o.t0 >= o.dur) { o.fired = true; o.done(); }
  G.orbs = G.orbs.filter(o => !o.fired);
  for (const b of G.bolts) if (!b.fired && G.t - b.t0 >= b.dur) { b.fired = true; b.done(); }
  G.bolts = G.bolts.filter(b => !b.fired);
  for (const fg of G.units.filter(u => u.alive).map(u => u.fg)) { if (!fg.act) fg.stand(); fg.act.update(dt); if (fg.act.done()) fg.stand(); }
  if (G.draftDue && G.phase === 'prep' && !G.reels.some(r => r.spinning) && !G.orbs.length) openDraft();
}
function applyAction(a) {
  if (a.tick != null) catchUp(a.tick);
  reseed(a.seed ?? 0); G.forceRig = a.rig ? true : undefined;
  if (a.w) { G.coins = a.w.coins; G.apNow = a.w.ap; if (a.w.day) Object.assign(DAY, a.w.day); }
  if (a.t === 'click') { G.hover = [a.x, a.y]; draw(0);
    const h0 = [...hits].reverse().find(h2 => h2.on && !h2.tut && (!G.confirm || h2.modal) && a.x >= h2.x && a.x < h2.x + h2.w && a.y >= h2.y && a.y < h2.y + h2.h);
    if (h0) { SND.click(); h0.on(); } else if (G.sel) G.sel = null; }
  else if (a.t === 'drag') { G.sel = null; const src = dragFrom(a.x0, a.y0); if (src) { G.drag = {...src, x0: a.x0, y0: a.y0, live: true}; drop(a.x, a.y); } G.drag = null; }
  else if (a.t === 'key') keyAction(a.k);
  else if (a.t === 'do') {
    G.refused = null; restUntil();
    try { agentAct(a.name, a.args ?? {}); restUntil(); } catch (e) { G.refused = String(e?.message ?? e); }
  }
  G.forceRig = undefined;
  (G.log ??= []).push({...a});
  if (QS.get('trace') === '1') (G.trace ??= []).push(hashState());
}
function catchUp(tick) { if (tick < (G.tick ?? 0)) throw new Error(`move at step ${tick}, the run is at ${G.tick}`); let n = 0; while ((G.tick ?? 0) < tick) { lockStep(TICK); if (++n > 3e6) throw new Error('too far ahead'); } }
function submit(a) {
  a.tick = G.tick ?? 0; if (tutRig()) a.rig = true;
  if (env.send) { G.waiting = true; env.send(a).then(r => { G.waiting = false; if (r) applyAction({...a, ...r}); }, () => { G.waiting = false; }); return; }
  applyAction({...a, seed: Math.floor(Math.random() * 2 ** 32)});
}
function hashState() {
  const u = G.units.map(x => [x.k, x.star, x.lv ?? 0, x.slot, Math.round(x.hp ?? 0), x.alive ? 1 : 0, x.cls2 ?? '']);
  return JSON.stringify({tick: G.tick ?? 0, t: Math.round(G.t * 1000), phase: G.phase, wave: G.wave, coins: G.coins, embers: G.embers, gate: G.gate, spins: G.spins, u,
    bench: G.bench.map(b => b && [b.k, b.star]), cores: G.cores, relics: G.relics, grid: G.grid, lines: G.lines.length, picks: (G.picks ?? []).length,
    banner: G.banner ? [G.banner.held ? 1 : 0, G.banner.lost ? 1 : 0, G.banner.over ? 1 : 0] : null, bank: G.runBank, prizes: G.banner?.end?.prizes ?? null,
    foes: G.foes.filter(f => f.alive).map(f => [f.kind, Math.round(f.hp), Math.round(f.x)]), weights: WEIGHTS});
}
const WATCH = Number(QS.get('watch') || 0);
function watchLoop() { if (!G.pause) { for (let i = 0; i < WATCH && !BOT.done; i++) benchStep(0.05); draw(0.05 * WATCH); } if (!BOT.done) setTimeout(watchLoop, 16); else draw(0); }
function benchLoop() {
  if (WATCH) return watchLoop();
  const until = performance.now() + 30;
  while (!BOT.done && performance.now() < until) benchStep(0.05);
  if (!BOT.done) setTimeout(benchLoop, 0); else draw(0);
}
if (BENCH) benchLoop(); else if (!SERVER) requestAnimationFrame(loop);
const nameOf = k => SQUAD[k] ? `${SQUAD[k].name.en}${k === 'me' ? '' : ` (${SQUAD[k].role})`}` : k === WILD ? 'banner (wild)' : RUNES.includes(k) ? `${k} rune (wild)` : k;
const atRest = () => G.phase !== 'spinning' && G.phase !== 'fight' && !G.reels.some(r => r.spinning) && !G.orbs.length && !G.bolts.length && !(G.later?.length)
  && !(G.draftDue && G.phase === 'prep') && (!G.banner || G.t - G.banner.t0 > 0.6) && (!G.banner?.end || G.t >= G.banner.end.doneAt);
function restUntil(most = 20000) { let n = 0; while (!atRest() && n++ < most) lockStep(TICK); return n; }
function agentAct(name, a) {
  const n = i => Math.floor(Number(i) || 0), fail2 = m => { throw Object.assign(new Error(m), {agent: true}); };
  switch (name) {
    case 'march': {
      if (G.phase !== 'muster') fail2('march: only at the muster');
      if (Array.isArray(a.heroes)) { const keys = a.heroes.map(id => Object.keys(ROSTER).find(k => ROSTER[k].id === Number(id))).filter(Boolean); G.muster.sel = oneEach(keys).slice(0, 5); }
      return march();
    }
    case 'spin': if (G.phase !== 'prep' || G.spins >= spinsMax() || G.coins < nextPrice()) fail2('spin: not now (spins used, coins short, or not in the prep)'); if (G.grid && G.lines.length) collect(true); return spin();
    case 'collect': if (!(G.grid && G.lines.length)) fail2('collect: no line to summon'); return collect();
    case 'nudge': { const col = n(a.col) - 1; if (!(col >= 0 && col < 3) || !canNudgeCol(col)) fail2('nudge: col 1-3, after a spin, a nudge left'); return nudge(col, 1); }
    case 'arrange': return botArrange();
    case 'absorb': { const live = G.units.filter(u => u.alive), from = live[n(a.unit) - 1], into = live[n(a.into) - 1];
      if (G.phase !== 'prep' || !from || !into || from === into) fail2('absorb: unit and into, numbers from field (1..)'); askAbsorb(into, {unit: from}); return doAbsorb(); }
    case 'class': { const p = G.picks?.[0]; if (!p) fail2('class: no hero waits to choose'); const id = p.opts[n(a.pick) - 1]; if (!id) fail2(`class: pick 1-${p.opts.length}`); G.picks.shift(); return pickClass(p.u, id); }
    case 'core': { if (G.phase !== 'draft') fail2('core: no draft open'); const o = G.shop.offers[n(a.pick) - 1]; if (!o) fail2(`core: pick 1-${G.shop.offers.length}`); return take(o); }
    case 'buy': { if (G.phase !== 'shop') fail2('buy: only in the camp shop'); const o = G.shop.offers[n(a.pick) - 1]; if (!o || o.sold || G.embers < relicPrice(o.k)) fail2('buy: pick an offer not sold, embers enough'); return buy(o); }
    case 'reroll': if (!G.shop || G.embers < 1 + G.shop.rerolls) fail2('reroll: in a shop or draft, embers enough'); return reroll();
    case 'leave_shop': if (G.phase !== 'shop') fail2('leave_shop: only in the camp shop'); return startPrep();
    case 'fight': if (G.phase !== 'prep' || usedPlaces() > capOf() || G.picks?.length) fail2('fight: in the prep, places enough (arrange), classes chosen'); if (G.grid && G.lines.length) collect(true); return fight();
    case 'next': if (!G.banner) fail2('next: no wave ended'); return nextWave();
    case 'settle': if (G.phase !== 'prep') fail2('settle: in the prep'); return leaveRun();
    default: fail2(`do: one of march, spin, collect, nudge, arrange, absorb, class, core, buy, reroll, leave_shop, fight, next, settle`);
  }
}
function agentView() {
  const live = G.units.filter(u => u.alive), E = G.banner?.end;
  const offer = o => ({name: SHOP_ITEMS[o.k].name.en, does: SHOP_ITEMS[o.k].does.en, ...(SHOP_ITEMS[o.k].rar ? {rarity: CORE_RAR[SHOP_ITEMS[o.k].rar].en} : {}), ...(G.phase === 'shop' ? {price: relicPrice(o.k), sold: !!o.sold} : {})});
  const v = {phase: G.phase, wave: G.wave, gate: G.gate, gate_max: G.gateMax, coins: G.coins, action_points: Math.floor(apNow() * 10) / 10, embers: G.embers,
    pool_tier: poolNow() + 1, draws_at_end: DRAWS[poolNow()]};
  if (G.phase === 'muster') v.muster = {main: nameOf('me'), heroes: Object.values(ROSTER).map(h => ({id: h.id, role: h.role, grade: h.grade, level: h.lvl})), chosen: G.muster.sel.map(k => ROSTER[k]?.id ?? null)};
  if (['prep', 'draft', 'shop'].includes(G.phase)) {
    v.spins = {done: G.spins, most: spinsMax(), next_price: G.spins < spinsMax() ? nextPrice() : null, nudges_left: G.free ?? 0};
    if (G.grid) v.wheel = {rows: G.grid.map(r => r.map(nameOf)), lines: G.lines.map(l => nameOf(l.k)), summon_waiting: !!G.lines.length};
    v.field = live.map((u, i) => ({n: i + 1, hero: nameOf(u.k), star: u.star, level: u.lv ?? 0, class: u.cls2 ? CLASSES[u.cls2]?.name.en : null}));
    v.places = {used: usedPlaces(), most: capOf()};
    v.cores = G.cores.map(k => SHOP_ITEMS[k].name.en); v.relics = [...new Set(G.relics)].map(k => `${SHOP_ITEMS[k].name.en} ${ownedLv(k)}`);
    if (G.picks?.length) v.choose_class = {hero: nameOf(G.picks[0].u.k), options: G.picks[0].opts.map((id, i) => ({pick: i + 1, name: CLASSES[id].name.en}))};
    if (G.phase !== 'prep') v.offers = G.shop.offers.map((o, i) => ({pick: i + 1, ...offer(o)}));
    if (G.phase !== 'prep') v.reroll_price = 1 + G.shop.rerolls;
  }
  if (G.banner && !E) v.wave_end = G.banner.held ? {held: true, coins: G.banner.got.coin, embers: G.banner.embers ?? 0} : {held: false, coins: G.banner.coin ?? 0};
  if (E) v.run_end = {waves_held: E.held, pool_tier: E.tier + 1, prizes: E.prizes.map(prizeText), experience: E.bank.xp, hero_experience: E.bank.heroXp};
  const can = G.phase === 'muster' ? ['march'] : G.phase === 'draft' ? ['core', 'reroll'] : G.phase === 'shop' ? ['buy', 'reroll', 'leave_shop'] : G.banner ? (E ? [] : ['next'])
    : G.phase === 'prep' ? [...(G.picks?.length ? ['class'] : []), ...(G.grid && G.lines.length ? ['collect'] : []), ...(G.spins < spinsMax() && G.coins >= nextPrice() ? ['spin'] : []),
      ...([0, 1, 2].some(c => canNudgeCol(c)) ? ['nudge'] : []), ...(usedPlaces() > capOf() ? ['arrange', 'absorb'] : ['absorb']), ...(usedPlaces() <= capOf() && !G.picks?.length && apNow() >= AP.per ? ['fight'] : []), 'settle'] : [];
  v.can = can;
  return v;
}
function summary() {
  const E = G.banner?.end;
  return {tick: G.tick ?? 0, phase: G.phase, wave: G.wave, coins: G.coins, apUsed: G.apUsed ?? 0, day: JSON.parse(JSON.stringify(DAY)), spins: G.spins ?? 0, runs: DAY.runs ?? 0,
    ended: !!E, end: E ? {held: E.held, tier: E.tier, prizes: E.prizes, bank: E.bank} : null, heroes: [...new Set(G.units.map(u => SQUAD[u.k]?.id).filter(x => x != null))]};
}
const api = {G, act: applyAction, catchUp, summary, view: agentView, rest: restUntil, atRest, step: lockStep, hash: hashState, log: () => G.log ?? [], trace: () => G.trace ?? [], regions: () => hits.filter(h => h.on && !h.tut).map(h => [h.x, h.y, h.w, h.h]), get tick() { return G.tick ?? 0; }};
if (LOCK && !SERVER) globalThis.RW = api;
return api;
}
if (!globalThis.RW_MANUAL) globalThis.RW_GAME = await createGame();

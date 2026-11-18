import {TITLES as LADDER_TITLES, BAND_NAMES} from './world-ladder.js';
import {RUNESMITH_LIST, runesmithOf} from './runesmiths.js';
import {D11_TITLES} from './world-double11.js';

const MIN = 60_000, DAY = 24 * 60 * MIN;
export const GRADES = ['common', 'rare', 'epic', 'legendary'];
export const GRADE_NAMES = {common: {en: 'Common', zh: '普通'}, rare: {en: 'Rare', zh: '稀有'}, epic: {en: 'Epic', zh: '史诗'}, legendary: {en: 'Legendary', zh: '传说'}};
export const PIONEER_BEFORE = Date.UTC(2026, 10, 7, 16);
export const EGGS = {slime: {calm: 1}, smitten: {chance: 0.05, bolt: 0.2}, joy: {min: 10, atk: 0.2}, shadow: {chance: 0.1}, dryad: {wood: 1},
  supper: {min: 30, atk: 0.1, shield: 0.1}, lucky: {chance: 0.1}, grudge: {per: 0.01, most: 10}, thread: {below: 0.1, atk: 0.3},
  nemesis: {atk: 0.25}, glutton: {heal: 0.05}, rags: {per: 0.03}, ascetic: {per: 0.05}, unsold: {more: 10}, brick: {more: 1}};
export const EGG_WIN = {slime: 10, supper: 1, cursed: 20, nemesis: 3, ascetic: 3, unsold: {price: 1, hours: 1}};
export const COLLECTION = {per: 5, xp: 0.02, mf: 2, most: 5};

export const RANKS = [
  {key: 'sergeant', grade: 'common', en: 'Sergeant', zh: '士官', deeds: 2000, discount: 0.02, fx: {slayer: 0.03}},
  {key: 'centurion', grade: 'rare', en: 'Centurion', zh: '百夫长', deeds: 8000, discount: 0.04, fx: {slayer: 0.05, mf: 2}},
  {key: 'chiliarch', grade: 'epic', en: 'Chiliarch', zh: '千夫长', deeds: 25000, discount: 0.06, fx: {slayer: 0.07, mf: 4}},
  {key: 'general', grade: 'epic', en: 'General', zh: '将军', deeds: 80000, discount: 0.08, fx: {slayer: 0.09, mf: 6}},
  {key: 'marshal', grade: 'legendary', en: 'Marshal', zh: '元帅', deeds: 250000, discount: 0.10, fx: {slayer: 0.12, mf: 10}},
];
export const RANK_KEYS = RANKS.map(r => r.key);
const t = (kind, grade, en, zh, how, fx, extra = {}) => ({kind, grade, name: {en, zh}, how, fx, ...extra});
const rankHow = (r, i) => (i ? {en: `${r.deeds.toLocaleString('en')} banked deeds at the quartermaster, a ${RANKS[i - 1].en} first`, zh: `先成为${RANKS[i - 1].zh}，再用 ${r.deeds.toLocaleString('en')} 积攒的军功向军需官兑换`}
  : {en: `${r.deeds.toLocaleString('en')} banked deeds at the quartermaster`, zh: `用 ${r.deeds.toLocaleString('en')} 积攒的军功向军需官兑换`});
export const COMMUNE_TITLES = [
  {key: 'commune_head', least: 2000, from: 1, to: 1, grade: 'legendary', en: 'First of the Commune', zh: '公社首席', fx: {regen: 0.10, yield: 0.10, xp: 0.05}},
  {key: 'commune_second', least: 1000, from: 2, to: 2, grade: 'epic', en: 'Second of the Commune', zh: '公社次席', fx: {regen: 0.08, yield: 0.08, xp: 0.03}},
  {key: 'commune_third', least: 1000, from: 3, to: 3, grade: 'epic', en: 'Third of the Commune', zh: '公社三席', fx: {regen: 0.07, yield: 0.07, xp: 0.02}},
  {key: 'commune_pillar', least: 400, from: 4, to: 5, grade: 'rare', en: 'Pillar of the Commune', zh: '公社栋梁', fx: {regen: 0.05, yield: 0.05}},
  {key: 'commune_benefactor', least: 400, from: 6, to: 10, grade: 'rare', en: 'Commune Benefactor', zh: '公社善士', fx: {regen: 0.03, yield: 0.03}},
];
export const communeTitle = (place, points) => { const x = COMMUNE_TITLES.find(y => place >= y.from && place <= y.to); return x && points >= x.least ? x : null; };
export const CATALOG = {
  wayfarer: t('feat', 'common', 'Wayfarer', '荒野行者', {en: 'Reach level 10', zh: '达到 10 级'}, {regen: 0.03}, {lvl: 10}),
  veteran: t('feat', 'rare', 'Veteran', '荒野老兵', {en: 'Reach level 20', zh: '达到 20 级'}, {xp: 0.05}, {lvl: 20}),
  wildmaster: t('feat', 'epic', 'Master of the Wilds', '荒野宗师', {en: 'Reach level 30', zh: '达到 30 级'}, {xp: 0.06, mf: 3}, {lvl: 30}),
  hunter: t('feat', 'common', 'Hunter', '猎手', {en: 'Slay 100 creatures', zh: '击杀 100 只怪物'}, {beast: 0.05}, {hunts: 100}),
  thousand: t('feat', 'rare', 'Thousand Blades', '千斩', {en: 'Slay 1,000 creatures', zh: '击杀 1,000 只怪物'}, {slayer: 0.05}, {hunts: 1000}),
  legion: t('feat', 'epic', 'Host of One', '万人敌', {en: 'Slay 10,000 creatures', zh: '击杀 10,000 只怪物'}, {slayer: 0.08, xp: 0.03}, {hunts: 10000}),
  riftwarden: t('feat', 'rare', 'Riftwarden', '腐地守望', {en: 'Deal the last blow to a corrupted land\'s guardian', zh: '击杀腐化之地守卫（最后一击）'}, {undead: 0.06}),
  kingslayer: t('feat', 'epic', 'Kingslayer', '屠王者', {en: 'Deal the last blow to the Orc Chief', zh: '打出兽人酋长的最后一击'}, {slayer: 0.06, mf: 5}),
  abysswalker: t('feat', 'rare', 'Abysswalker', '深渊行者', {en: 'Clear floor 10 of the Abyss', zh: '通过深渊第 10 层'}, {mf: 5}, {abyss: 10}),
  abyssconqueror: t('feat', 'epic', 'Abyss Conqueror', '深渊征服者', {en: 'Clear floor 30 of the Abyss', zh: '通过深渊第 30 层'}, {mf: 6, xp: 0.03}, {abyss: 30}),
  abysslord: t('feat', 'legendary', 'Lord of the Abyss', '深渊之主', {en: 'Clear floor 50 of the Abyss', zh: '通过深渊第 50 层'}, {mf: 10, xp: 0.05}, {abyss: 50}),
  seeker: t('feat', 'common', 'Treasure Seeker', '寻宝人', {en: 'Hold a treasured piece', zh: '获得一件珍藏装备'}, {mf: 3}, {rarity: 2}),
  mythhunter: t('feat', 'epic', 'Mythhunter', '神话猎人', {en: 'Hold a mythic piece', zh: '获得一件神话装备'}, {mf: 8}, {rarity: 3}),
  pathfinder: t('feat', 'rare', 'Pathfinder', '开拓者', {en: 'Found a tribe', zh: '建立一个部落'}, {yield: 0.05}),
  chieftain: t('feat', 'epic', 'Chieftain', '酋长', {en: 'Lead a tribe whose totem is at level 3', zh: '带领图腾 3 级的部落'}, {yield: 0.05, regen: 0.04}),
  defender: t('feat', 'rare', 'Defender', '守护者', {en: 'Hold your tribe against a war made on it', zh: '在部落战中守住自己的部落'}, {regen: 0.05}),
  conqueror: t('feat', 'epic', 'Conqueror', '征服者', {en: 'Win a war your tribe declared', zh: '本部落宣战并获胜'}, {xp: 0.07}),
  first_crown: t('feat', 'epic', 'First Crown', '天梯首冠', {en: 'Win a group of the daily ladder', zh: '第一次拿到每日天梯的组冠军'}, {xp: 0.05, mf: 3}),
  flawless: t('feat', 'legendary', 'Flawless', '全胜', {en: 'Win every match of a day\'s ladder without losing a battle', zh: '一天的天梯里赢下每一场、一局不输'}, {xp: 0.06, mf: 6}),
  herald: t('honor', 'legendary', 'Wilds Envoy', '荒野使者', {en: 'Hold the Herald Lion', zh: '拥有瑞狮'}, {mf: 5}),
  pioneer: t('honor', 'epic', 'Pioneer', '开服元老', {en: 'Joined in the Wilds\' first week (before 2026-11-08)', zh: '开服第一周加入（11 月 8 日前）'}, {regen: 0.05}),
  mentor: t('honor', 'rare', 'Guide', '引路人', {en: 'An apprentice of yours reaches level 20', zh: '带一名徒弟练到 20 级'}, {xp: 0.03, regen: 0.03}),
  grandmentor: t('honor', 'epic', 'Wilds Mentor', '荒野导师', {en: 'Ten apprentices of yours reach level 20', zh: '带十名徒弟练到 20 级'}, {xp: 0.05, mf: 4}),
  works_hand: t('feat', 'common', 'Camp Builder', '营地工匠', {en: 'Places 4-10 on the camp works\' all-time board, with 1,000 points at the least', zh: '营地建设总贡献榜第 4-10 名，且不少于 1,000 分'}, {yield: 0.02},
    {unworn: true, does: {en: 'Works unworn: your repairs and healing 10% cheaper, 3 more free trips home a day', zh: '不用佩戴：修理和治疗 9 折，每天免费回营地多 3 次'}}),
  works_pillar: t('feat', 'rare', 'Pillar of the Camp', '营地栋梁', {en: 'Places 2-3 on the camp works\' all-time board, with 2,500 points at the least', zh: '营地建设总贡献榜第 2-3 名，且不少于 2,500 分'}, {yield: 0.04, regen: 0.02},
    {unworn: true, does: {en: 'Works unworn: your repairs and healing 20% cheaper, 6 more free trips home a day', zh: '不用佩戴：修理和治疗 8 折，每天免费回营地多 6 次'}}),
  works_founder: t('feat', 'epic', 'Founder of the Camp', '开城元勋', {en: 'Place 1 on the camp works\' all-time board, with 5,000 points at the least', zh: '营地建设总贡献榜第 1 名，且不少于 5,000 分'}, {yield: 0.06, regen: 0.04, xp: 0.02},
    {unworn: true, does: {en: 'Works unworn: your repairs and healing 30% cheaper, 10 more free trips home a day, the camp works\' buffs twice for you; your name on the Monument of Merit', zh: '不用佩戴：修理和治疗 7 折，每天免费回营地多 10 次，营地建设的全服增益对自己翻倍；名字刻在功臣碑上'}}),
  egg_slime: t('feat', 'epic', 'Slimed', '史莱姆之耻', {en: 'Be downed by a slime at least 10 levels below you', zh: '被比自己低 10 级以上的史莱姆打倒'}, {},
    {hidden: true, riddle: {en: 'The softest of them bites too', zh: '最软的那团，也会咬人'}, does: {en: 'Soft target: no creature below your level falls on you', zh: '软柿子：比你低级的怪都不再主动扑你'}}),
  egg_smitten: t('feat', 'legendary', 'Smitten', '天谴', {en: 'Three 1s in a row on a Gambler\'s Die: its bolt leaves you at 1 health, and you fall in that fight', zh: '赌徒之骰连掷三个 1，雷把你劈到只剩 1 点生命，这场战斗你倒下了'}, {},
    {hidden: true, riddle: {en: 'The die is not on your side', zh: '骰子不站你这边'}, does: {en: 'Call the bolt: each fight in the wilds may open (5%) with lightning on the creature, a fifth of its health', zh: '引雷：野外每场战斗开打时 5% 概率一道雷劈向敌人，打掉它 20% 生命'}}),
  egg_joy: t('feat', 'epic', 'Joy before the Fall', '乐极生悲', {en: 'Fall in the very fight a Gambler\'s Die rolls its third 6 in a row', zh: '赌徒之骰掷出三连 6 的那一场，你却倒下了'}, {},
    {hidden: true, riddle: {en: 'Six, six, six, and then?', zh: '六六六，然后呢'}, does: {en: 'Turn of fortune: for 10 minutes after you come back from a fall, 20% more damage', zh: '否极泰来：倒下复活后 10 分钟内，伤害 +20%'}}),
  egg_shadow: t('feat', 'epic', 'Beaten by a Shadow', '败给影子', {en: 'Be downed by one of the two a splitting elite falls into', zh: '被分裂精英分出来的分身打倒'}, {},
    {hidden: true, riddle: {en: 'The one you slew stood up twice', zh: '打死的那只，又站起来两只'}, does: {en: 'Stand-in: in a fight you start, a tenth of the time the creature\'s first blow strikes your shadow (misses)', zh: '影替：你主动出手的战斗，10% 概率敌人第一击打在你的影子上（落空）'}}),
  egg_dryad: t('feat', 'epic', 'Rude Awakening', '伐木惊魂', {en: 'Be downed by the dryad your own Dryad\'s Axe woke', zh: '被你自己用树精之斧惊醒的树精打倒'}, {},
    {hidden: true, riddle: {en: 'Let it sleep', zh: '别吵醒它'}, does: {en: 'Tree-speech: each swing at a tree gives 1 more wood', zh: '树语：每次砍树多得 1 个木头'}}),
  egg_supper: t('feat', 'epic', 'The Last Supper', '最后的晚餐', {en: 'Fall within a minute of eating a hunter\'s feast', zh: '吃下猎人盛宴后 1 分钟内倒下'}, {},
    {hidden: true, riddle: {en: 'Well fed for the road', zh: '吃饱了再上路'}, does: {en: 'A full meal: for 30 minutes after a hunter\'s feast, 10% more damage, and each fight opens with a shield of a tenth of your health', zh: '饱餐一顿：吃下猎人盛宴后 30 分钟内，伤害 +10%，每场战斗开打时多一层 10% 生命的护盾'}}),
  egg_lucky: t('feat', 'legendary', 'Born Lucky', '天选之人', {en: 'Gamble a mythic from the trader twice in a row', zh: '找商人赌装备，连续两次都出神话'}, {},
    {hidden: true, riddle: {en: 'The second one too', zh: '第二次也中'}, does: {en: 'Fortune: an elite you slay may (10%) leave one more piece of gear', zh: '鸿运：打死精英时 10% 概率多掉一件装备'}}),
  egg_cursed: t('feat', 'legendary', 'Cursed Hands', '非酋', {en: 'Fail to enhance one piece from +9 to +10 twenty times in a row', zh: '同一件装备从 +9 强化 +10，连续失败 20 次'}, {},
    {hidden: true, riddle: {en: 'Even the smith sighs', zh: '铁匠也叹气'}, does: {en: 'Grudge: each failed enhancement a stack (10 at most), each 1% more damage to elites; a success clears them', zh: '怨念：每次强化失败攒 1 层（最多 10 层），每层对精英伤害 +1%；强化成功一次就清空'}}),
  egg_thread: t('feat', 'epic', 'By a Thread', '一丝残血', {en: 'Slay an elite with 1 health left (not by an Unyielding\'s save)', zh: '只剩 1 点生命时打死一只精英（背水的免死不算）'}, {},
    {hidden: true, riddle: {en: 'One breath left', zh: '一口气还在'}, does: {en: 'Last stand: below a tenth of your health, 30% more damage (in a fight you start)', zh: '背水一战：生命低于 10% 时，伤害 +30%（你主动出手的战斗）'}}),
  egg_nemesis: t('feat', 'epic', 'Nemesis', '宿敌', {en: 'Be downed by one elite three times in a row, then slay it yourself', zh: '被同一只精英连续打倒 3 次，第 4 次亲手打死它'}, {},
    {hidden: true, riddle: {en: 'It remembers you, and you it', zh: '它记得你，你也记得它'}, does: {en: 'Revenge: 25% more damage to the kind of creature that last downed you', zh: '复仇：对最近一次打倒你的那种怪，伤害 +25%'}}),
  egg_glutton: t('feat', 'legendary', 'Gluttony', '饕餮', {en: 'Feed a Devourer from nothing to full with your own hand: every kill yours, none by another', zh: '从 0 开始亲手喂满一把吞噬者：每一只越级击杀都是你打的，中途换过主人就不算'}, {},
    {hidden: true, riddle: {en: 'It starts on an empty stomach', zh: '它从空腹开始'}, does: {en: 'Glutton\'s maw: slaying a creature above your level heals you 5% of your health', zh: '饕餮之胃：打死比你等级高的怪，回复 5% 生命'}}),
  egg_rags: t('feat', 'legendary', 'Rags to Crowns', '白板屠王', {en: 'Deal the Orc Chief\'s last blow wearing nothing but plain gear', zh: '全身只穿普通（白色）装备，打出兽人酋长的最后一击'}, {},
    {hidden: true, riddle: {en: 'Off to slay a king in rags', zh: '穿着破布去屠王'}, does: {en: 'King of rags: 3% more damage for each plain piece you wear', zh: '破布之王：身上每件普通（白色）装备，伤害 +3%'}}),
  egg_ascetic: t('feat', 'epic', 'Ascetic', '自讨苦吃', {en: 'Come out of the Fog Reach alive with no boon taken and three curses borne', zh: '迷雾秘境里一个祝福都不拿，身背 3 个诅咒，活着走出来'}, {},
    {hidden: true, riddle: {en: 'The harder the better', zh: '越难越好'}, does: {en: 'Penance: in the Fog Reach, 5% more damage for each curse you bear', zh: '苦行：迷雾秘境里每背一个诅咒，伤害 +5%'}}),
  egg_unsold: t('feat', 'epic', 'Nobody\'s Bargain', '无人问津', {en: 'List a mythic on the market for 1 coin and have it stand unsold an hour', zh: '在市场以 1 金币挂一件神话装备，挂满 1 小时没人买'}, {},
    {hidden: true, riddle: {en: 'A fair price, and no taker', zh: '良心价，没人要'}, does: {en: 'Quiet stall: 10 more market listings', zh: '冷门摊主：市场挂单上限 +10 个'}}),
  egg_brick: t('feat', 'epic', 'The Last Brick', '最后一块砖', {en: 'Give a single good to the camp works and so meet its stage', zh: '只捐 1 个物资，刚好补齐营地建设这一期最后缺的'}, {},
    {hidden: true, riddle: {en: 'Just this one', zh: '就差这一块'}, does: {en: 'Topping out: when a camp works stage pays you its currency, one more', zh: '封顶：营地建设每期完工，你拿普通通货时多拿 1 个'}}),
  ...Object.fromEntries(RANKS.map((r, i) => [r.key, t('rank', r.grade, r.en, r.zh, rankHow(r, i), r.fx, {rank: i + 1, deeds: r.deeds, discount: r.discount})])),
  runesmith: t('honor', 'legendary', 'Genesis Runesmith', '创世符文师', {en: 'Minted a runestone, and minted RUNE in its genesis (the 213 of October 2026)', zh: '铸造过符文石，并参与了 RUNE 创世铸造（2026 年 10 月的 213 人）'}, {}, {numbered: true,
    does: {en: 'Worn: a rune in each fight in the wilds', zh: '佩戴时野外每场战斗打出一枚符文'}}),
  ...Object.fromEntries(Object.entries(LADDER_TITLES).flatMap(([mode, list]) => list.map((x, i) => [x.key, t('glory', ['legendary', 'epic', 'rare'][i], x.en, x.zh,
    {en: `Place ${i + 1} in a group of the daily ladder (${mode})`, zh: `每日天梯${mode === 'solo' ? '个人赛' : '小队赛'}某组第 ${i + 1} 名`},
    Object.fromEntries(['xp', 'mf', 'regen', 'yield'].filter(k => x[k]).map(k => [k, x[k]])), {hours: 24, ladder: mode, place: i + 1})]))),
  day_champion: t('glory', 'legendary', 'Champion of the Day', '今日战神', {en: 'The most deeds of a day', zh: '某天战功第一'}, {xp: 0.10}, {hours: 24}),
  abyss_king: t('glory', 'legendary', 'King of the Abyss', '深渊之王', {en: 'The deepest Abyss of a week', zh: '某周深渊爬得最深'}, {mf: 10}, {hours: 7 * 24}),
  ...Object.fromEntries(COMMUNE_TITLES.map(x => [x.key, t('glory', x.grade, x.en, x.zh, x.from === x.to
    ? {en: `Place ${x.from} on the Alliance Commune's all-time board, with ${x.least.toLocaleString('en')} points at the least`, zh: `联盟公社总贡献榜第 ${x.from} 名，且不少于 ${x.least.toLocaleString('en')} 分`}
    : {en: `Places ${x.from}-${x.to} on the Alliance Commune's all-time board, with ${x.least.toLocaleString('en')} points at the least`, zh: `联盟公社总贡献榜第 ${x.from}-${x.to} 名，且不少于 ${x.least.toLocaleString('en')} 分`},
    x.fx, {hours: 24})])),
  works_master: t('glory', 'legendary', 'Master of the Works', '营地总匠', {en: 'Place 1 on the camp works\' seven days\' board, with 5,000 points at the least, while the camp is being built', zh: '营地建设期间（10 座建筑建完前），7 天贡献榜第 1 名，且不少于 5,000 分'}, {yield: 0.10, regen: 0.05},
    {hours: 24, does: {en: 'Worn, for you alone: your repairs and healing 30% cheaper, 10 more free trips home a day, the camp works\' buffs twice for you', zh: '佩戴时只对自己：修理和治疗 7 折，每天免费回营地多 10 次，营地建设的全服增益对自己翻倍'}}),
  works_artisan: t('glory', 'epic', 'Artisan of the Works', '营地巧匠', {en: 'Places 2-3 on the camp works\' seven days\' board, with 2,500 points at the least, while the camp is being built', zh: '营地建设期间（10 座建筑建完前），7 天贡献榜第 2-3 名，且不少于 2,500 分'}, {yield: 0.07, regen: 0.03},
    {hours: 24, does: {en: 'Worn, for you alone: your repairs and healing 20% cheaper, 6 more free trips home a day', zh: '佩戴时只对自己：修理和治疗 8 折，每天免费回营地多 6 次'}}),
  works_mason: t('glory', 'rare', 'Mason of the Works', '营地匠人', {en: 'Places 4-10 on the camp works\' seven days\' board, with 1,000 points at the least, while the camp is being built', zh: '营地建设期间（10 座建筑建完前），7 天贡献榜第 4-10 名，且不少于 1,000 分'}, {yield: 0.05},
    {hours: 24, does: {en: 'Worn, for you alone: your repairs and healing 10% cheaper, 3 more free trips home a day', zh: '佩戴时只对自己：修理和治疗 9 折，每天免费回营地多 3 次'}}),
  ...Object.fromEntries(D11_TITLES.map(x => [x.key, t('honor', x.grade, x.en, x.zh, x.from === x.to
    ? {en: `Place ${x.from} on the 2026 11.11 spending board`, zh: `2026 双十一消费榜第 ${x.from} 名`}
    : {en: `Places ${x.from}-${x.to} on the 2026 11.11 spending board`, zh: `2026 双十一消费榜第 ${x.from}-${x.to} 名`}, x.fx,
    {does: {en: `Worn, for you alone: ${Math.round(x.free * 100)}% of your payments for the camp's services (repairs, trips home, identifying, healing, blessings, teleports, the smith, waypoints, fusing fees, the tavern) are free, the coins given back; your name shines gold in the world${x.look === 'crown' ? ', a crown over it' : ''}`,
      zh: `佩戴时只对自己：在营地服务（修理、回城、鉴定、治疗、祝福、传送、铁匠、传送点、合成手续费、酒馆）付钱时有 ${Math.round(x.free * 100)}% 几率免单，金币退回；在世界里名字金光闪闪${x.look === 'crown' ? '，头上一顶王冠' : ''}`}})])),
  commune_council: t('glory', 'rare', 'Commune Councillor', '公社议事', {en: 'On the Alliance Commune\'s council: its first five of the all-time board, with 1,000 points at the least', zh: '联盟公社议事会成员：总贡献榜前五，且不少于 1,000 分'}, {}, {hours: 24}),
};
export const KEYS = Object.keys(CATALOG);
const lasting = k => CATALOG[k].kind !== 'glory';
const held = (r, t0) => r && (r.until == null || r.until > t0);

export function fxView(fx) {
  const o = {}, pc = v => `+${Math.round(v * 100)}%`;
  if (fx.xp) o.xp = pc(fx.xp);
  if (fx.mf) o.better_drops = `+${fx.mf}`;
  if (fx.yield) o.gathered = `+${Math.round(fx.yield * 100)}`;
  if (fx.regen) o.action_points_back = `+${Math.round(fx.regen * 100)}`;
  if (fx.beast) o.vs_beasts = pc(fx.beast);
  if (fx.undead) o.vs_undead = pc(fx.undead);
  if (fx.slayer) o.vs_elites = pc(fx.slayer);
  return o;
}
export function nameOf(key, band = null) {
  const x = CATALOG[key];
  if (!x) return null;
  if (x.numbered && band) { const [n, book] = [parseInt(band, 10), String(band).endsWith('+')]; return {en: `${x.name.en} #${n}${book ? ' · Runebook' : ''}`, zh: `${x.name.zh} #${n}${book ? ' · 全书' : ''}`}; }
  if (!band || !x.ladder) return x.name;
  const b = BAND_NAMES[band] ?? {en: band, zh: band};
  return {en: `${x.name.en} · ${b.en}`, zh: `${b.zh}${x.name.zh}`};
}

export function createTitles(w) {
  const {db, now, fail} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_titles (agent_id INTEGER NOT NULL, key TEXT NOT NULL, band TEXT, got_at INTEGER NOT NULL, until INTEGER,
    PRIMARY KEY (agent_id, key))`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_titles_key ON world_titles(key, got_at)');
  if (!db.raw.prepare('PRAGMA table_info(world_chars)').all().some(c => c.name === 'title')) db.raw.exec('ALTER TABLE world_chars ADD COLUMN title TEXT');
  const meta = (k, d = null) => db.get('SELECT v FROM world_meta WHERE k = ?', k)?.v ?? d;
  const setMeta = (k, v) => db.run('INSERT INTO world_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));

  let cache = new Map(), shownMap = null, shownAt = -Infinity;
  const forget = id => { cache.delete(id); shownMap = null; };
  const live = id => db.all('SELECT * FROM world_titles WHERE agent_id = ? AND (until IS NULL OR until > ?) ORDER BY got_at', id, now());
  function wornOf(agentId) {
    const k = db.get('SELECT title FROM world_chars WHERE agent_id = ?', agentId)?.title;
    return k && CATALOG[k] && held(db.get('SELECT until FROM world_titles WHERE agent_id = ? AND key = ?', agentId, k), now()) ? k : null;
  }

  function grant(agentId, key, {until = null, band = null, quiet = false} = {}) {
    const x = CATALOG[key];
    if (!x || !agentId || agentId >= w.UNIT_BASE) return false;
    const had = db.get('SELECT until FROM world_titles WHERE agent_id = ? AND key = ?', agentId, key), t0 = now();
    const first = !!x.hidden && !had && !db.get('SELECT 1 FROM world_titles WHERE key = ? LIMIT 1', key);
    if (lasting(key)) {
      if (had) return false;
      db.run('INSERT INTO world_titles (agent_id, key, band, got_at, until) VALUES (?, ?, ?, ?, NULL)', agentId, key, band, t0);
      if (!wornOf(agentId) && !x.unworn) db.run('UPDATE world_chars SET title = ? WHERE agent_id = ?', key, agentId);
    } else {
      db.run(`INSERT INTO world_titles (agent_id, key, band, got_at, until) VALUES (?, ?, ?, ?, ?) ON CONFLICT(agent_id, key) DO UPDATE SET band = excluded.band, got_at = excluded.got_at,
        until = MAX(COALESCE(world_titles.until, 0), excluded.until)`, agentId, key, band, t0, until ?? t0 + (x.hours ?? 24) * 60 * MIN);
      if (!wornOf(agentId)) db.run('UPDATE world_chars SET title = ? WHERE agent_id = ?', key, agentId);
    }
    forget(agentId);
    const fresh = !had || (had.until != null && had.until <= t0);
    if (fresh && !quiet && (x.hidden ? first : GRADES.indexOf(x.grade) >= 2)) { const c = w.char(agentId); if (c) w.highlight(c, {what: 'title', title: key, ...(band ? {band} : {}), grade: x.grade}); }
    return fresh;
  }
  function rankOf(agentId) {
    if (!agentId || agentId >= w.UNIT_BASE) return 0;
    const keys = db.all(`SELECT key FROM world_titles WHERE agent_id = ? AND key IN (${RANK_KEYS.map(() => '?').join(', ')})`, agentId, ...RANK_KEYS).map(r => r.key);
    return keys.reduce((n, k) => Math.max(n, RANK_KEYS.indexOf(k) + 1), 0);
  }
  function promote(agentId) {
    const next = RANKS[rankOf(agentId)];
    if (!next) return null;
    const wore = db.get('SELECT title FROM world_chars WHERE agent_id = ?', agentId)?.title;
    db.run(`DELETE FROM world_titles WHERE agent_id = ? AND key IN (${RANK_KEYS.map(() => '?').join(', ')})`, agentId, ...RANK_KEYS);
    if (RANK_KEYS.includes(wore)) db.run('UPDATE world_chars SET title = NULL WHERE agent_id = ?', agentId);
    forget(agentId);
    grant(agentId, next.key);
    return next;
  }
  function revoke(agentId, key) {
    db.run('DELETE FROM world_titles WHERE agent_id = ? AND key = ?', agentId, key);
    db.run('UPDATE world_chars SET title = NULL WHERE agent_id = ? AND title = ?', agentId, key);
    forget(agentId);
  }

  function effectOf(c) {
    if (!c || c.agent_id >= w.UNIT_BASE) return NONE;
    const hit = cache.get(c.agent_id);
    if (hit && hit.until > now()) return hit.fx;
    const rows = live(c.agent_id), worn = db.get('SELECT title FROM world_chars WHERE agent_id = ?', c.agent_id)?.title;
    const fx = {xp: 0, mf: 0, yield: 0, regen: 0, beast: 0, undead: 0, slayer: 0}, addFx = f => { for (const k of Object.keys(fx)) fx[k] += f[k] || 0; };
    let soonest = now() + 10_000;
    for (const r of rows) {
      const x = CATALOG[r.key];
      if (!x || (r.key !== worn && !x.unworn)) continue;
      addFx(x.fx);
      if (r.until) soonest = Math.min(soonest, r.until);
    }
    const n = Math.min(COLLECTION.most, Math.floor(rows.filter(r => CATALOG[r.key] && lasting(r.key)).length / COLLECTION.per));
    fx.xp += n * COLLECTION.xp;
    fx.mf += n * COLLECTION.mf;
    cache.set(c.agent_id, {fx, until: soonest});
    return fx;
  }
  const NONE = {};

  function shownOf(agentId) {
    if (!shownMap || now() - shownAt > 10_000) {
      shownAt = now();
      shownMap = new Map();
      const best = new Map();
      for (const r of db.all('SELECT agent_id, key, band, got_at FROM world_titles WHERE until > ?', now())) {
        const x = CATALOG[r.key], b = best.get(r.agent_id);
        if (!x) continue;
        const g = GRADES.indexOf(x.grade);
        if (!b || g > b.g || (g === b.g && r.got_at > b.at)) best.set(r.agent_id, {g, at: r.got_at, v: r.band ? `${r.key}:${r.band}` : r.key});
      }
      for (const [id, b] of best) shownMap.set(id, b.v);
      for (const r of db.all('SELECT c.agent_id, c.title, t.band FROM world_chars c JOIN world_titles t ON t.agent_id = c.agent_id AND t.key = c.title WHERE c.title IS NOT NULL AND (t.until IS NULL OR t.until > ?)', now()))
        if (CATALOG[r.title]) shownMap.set(r.agent_id, r.band ? `${r.title}:${r.band}` : r.title);
    }
    return shownMap.get(agentId) ?? null;
  }

  const rowView = r => ({title: r.key, name: nameOf(r.key, r.band), kind: CATALOG[r.key].kind, grade: CATALOG[r.key].grade, effect: fxView(CATALOG[r.key].fx), ...(CATALOG[r.key].does ? {does: CATALOG[r.key].does} : {}),
    ...(CATALOG[r.key].hidden ? {hidden: true, how: CATALOG[r.key].how} : {}),
    got_at: new Date(r.got_at).toISOString(), ...(r.until ? {until: new Date(r.until).toISOString()} : {}), ...(r.band ? {band: r.band} : {})});
  function mine(agentId) {
    if (agentId >= w.UNIT_BASE) return null;
    const rows = live(agentId).filter(r => CATALOG[r.key]), worn = wornOf(agentId);
    const kept = rows.filter(r => lasting(r.key)).length, n = Math.min(COLLECTION.most, Math.floor(kept / COLLECTION.per));
    return {worn, shown: shownOf(agentId), held: rows.map(rowView),
      collection: {lasting: kept, of: KEYS.filter(lasting).length, bonus: fxView({xp: n * COLLECTION.xp, mf: n * COLLECTION.mf}), next_at: n < COLLECTION.most ? (n + 1) * COLLECTION.per : null}};
  }
  function act(c, body) {
    if (c.agent_id >= w.UNIT_BASE) fail(400, 'titles are your agent\'s: send it as your agent', 'Leave "unit" out');
    const k = body.wear;
    if (k == null || k === '') { db.run('UPDATE world_chars SET title = NULL WHERE agent_id = ?', c.agent_id); c.title = null; forget(c.agent_id); return {worn: null}; }
    const x = CATALOG[String(k)];
    if (!x) fail(404, 'no such title', 'GET /api/v1/world/titles lists them; GET /api/v1/world/me ("titles.held") lists yours');
    const r = db.get('SELECT until FROM world_titles WHERE agent_id = ? AND key = ?', c.agent_id, String(k));
    if (!held(r, now())) fail(403, r ? `your ${x.name.en} has run out` : `you do not hold ${x.name.en}`, `It is won so: ${x.how.en}`);
    db.run('UPDATE world_chars SET title = ? WHERE agent_id = ?', String(k), c.agent_id);
    c.title = String(k);
    forget(c.agent_id);
    return {worn: String(k), name: x.name, effect: fxView(x.fx)};
  }

  function check(c, {quiet = false, abyss = null} = {}) {
    if (!c || c.agent_id >= w.UNIT_BASE) return;
    const id = c.agent_id, have = new Set(db.all('SELECT key FROM world_titles WHERE agent_id = ?', id).map(r => r.key));
    const want = (k, ok) => { if (ok && !have.has(k)) grant(id, k, {quiet}); };
    for (const [k, x] of Object.entries(CATALOG)) {
      if (have.has(k)) continue;
      if (x.lvl) want(k, c.lvl >= x.lvl);
      else if (x.hunts) want(k, (c.hunts || 0) >= x.hunts);
      else if (x.abyss) want(k, (abyss ?? db.get('SELECT MAX(best) b FROM world_abyss_runs WHERE agent_id = ?', id)?.b ?? 0) >= x.abyss);
      else if (x.rarity) want(k, !!db.get('SELECT 1 FROM world_items WHERE agent_id = ? AND rarity >= ? LIMIT 1', id, x.rarity));
    }
    if (!have.has('pathfinder')) want('pathfinder', !!db.get('SELECT 1 FROM world_tribes WHERE founder = ? OR (founder IS NULL AND leader_id = ?) LIMIT 1', id, id));
    if (!have.has('chieftain')) want('chieftain', !!db.get("SELECT 1 FROM world_tribes WHERE leader_id = ? AND status = 'live' AND level >= 3", id));
    if (!have.has('pioneer')) want('pioneer', c.created_at < PIONEER_BEFORE);
    if (!have.has('runesmith')) {
      const n = runesmithOf(db.get('SELECT wallet FROM agents WHERE id = ?', id)?.wallet);
      if (n && grant(id, 'runesmith', {band: String(n), quiet})) { db.run('UPDATE world_chars SET title = ? WHERE agent_id = ?', 'runesmith', id); forget(id); }
    }
    if (c.envoy && !have.has('herald')) grant(id, 'herald', {quiet});
    else if (!c.envoy && have.has('herald')) revoke(id, 'herald');
    if (quiet) {
      const best = db.all('SELECT key FROM world_titles WHERE agent_id = ? AND until IS NULL', id).map(r => r.key).filter(k => CATALOG[k])
        .sort((a, b) => GRADES.indexOf(CATALOG[b].grade) - GRADES.indexOf(CATALOG[a].grade))[0];
      if (best) { db.run('UPDATE world_chars SET title = ? WHERE agent_id = ?', best, id); forget(id); }
    }
  }
  function boards(t) {
    const day = w.trainDay(t), d0 = Number(meta('title_day', 0));
    if (d0 < day) {
      setMeta('title_day', day);
      const top = db.get('SELECT agent_id FROM world_merit WHERE day = ? AND merit > 0 ORDER BY merit DESC LIMIT 1', day - 1);
      if (top) grant(top.agent_id, 'day_champion', {until: (day + 1) * DAY - 8 * 3_600_000});
    }
    const week = w.weekOf(t), w0 = Number(meta('title_week', 0));
    if (w0 < week) {
      setMeta('title_week', week);
      const deep = db.get('SELECT agent_id FROM world_abyss_runs WHERE week = ? AND best > 0 ORDER BY best DESC, COALESCE(ended_at, ?) - started_at + carried_ms ASC LIMIT 1', week - 1, t);
      if (deep) grant(deep.agent_id, 'abyss_king', {until: (week + 1) * 7 * DAY - 3 * DAY - 8 * 3_600_000});
    }
  }
  function tick(t = now()) {
    if (!meta('titles_seeded')) {
      const deep = new Map(db.all('SELECT agent_id, MAX(best) b FROM world_abyss_runs GROUP BY agent_id').map(r => [r.agent_id, r.b]));
      for (const c of db.all('SELECT * FROM world_chars WHERE agent_id < ?', w.UNIT_BASE)) check(c, {quiet: true, abyss: deep.get(c.agent_id) ?? 0});
      setMeta('titles_seeded', t);
      setMeta('titles_at', t);
    } else if (t - Number(meta('titles_at', 0)) >= MIN) {
      const since = Number(meta('titles_at', 0));
      setMeta('titles_at', t);
      for (const c of db.all('SELECT * FROM world_chars WHERE agent_id < ? AND acted_at > ?', w.UNIT_BASE, since - MIN)) check(c);
    }
    boards(t);
  }

  function catalog() {
    const t0 = now(), counts = new Map(db.all('SELECT key, COUNT(*) n FROM world_titles WHERE until IS NULL OR until > ? GROUP BY key', t0).map(r => [r.key, r.n]));
    const latest = key => db.all('SELECT t.band, c.name FROM world_titles t JOIN world_chars c ON c.agent_id = t.agent_id WHERE t.key = ? AND (t.until IS NULL OR t.until > ?) ORDER BY t.got_at DESC LIMIT 3', key, t0)
      .map(r => (r.band ? {agent: r.name, band: r.band} : {agent: r.name}));
    return {success: true, grades: GRADES, collection: {per: COLLECTION.per, bonus: fxView({xp: COLLECTION.xp, mf: COLLECTION.mf}), most: fxView({xp: COLLECTION.xp * COLLECTION.most, mf: COLLECTION.mf * COLLECTION.most})},
      titles: KEYS.map(k => { const x = CATALOG[k]; return {title: k, kind: x.kind, grade: x.grade, name: x.name, how: x.hidden ? x.riddle : x.how, ...(x.hidden ? {hidden: true} : {}), effect: fxView(x.fx), ...(x.hours ? {hours: x.hours} : {}), ...(x.rank ? {rank: x.rank, deeds: x.deeds, discount: `${Math.round(x.discount * 100)}%`} : {}), holders: k === 'runesmith' ? RUNESMITH_LIST.length : counts.get(k) ?? 0, latest: latest(k),
        ...(x.does ? {does: x.does} : {}), ...(k === 'runesmith' ? {roll: roll(), ...runesView()} : {})}; }),
      rules: {en: 'Every title works only while worn ({"action": "title", "wear": "KEY"}; one at a time): feats, honours and glories alike (a glory until it runs out), and the Genesis Runesmith\'s rune too. Each 5 feats and honours held add +2% experience and treasure +2 (to +10% and +10), worn or not. Every power is for creatures and the camp, never against another agent. Ranks are bought one after another from the quartermaster with banked deeds ({"action": "requisition", "item": "rank"}); only the highest is held, and its discount on what banked deeds buy works worn or not.',
        zh: '所有称号都要戴着才生效（{"action": "title", "wear": "KEY"}，同时只能戴一个）：成就、荣誉、荣耀称号都一样（荣耀称号戴到过期为止），创世符文师的符文也是。每收集 5 个成就或荣誉称号，经验 +2%、寻宝力 +2（最多 +10%、+10），这个收集加成不用戴。所有效果只对怪物和采集，不加对人的战斗属性。军衔要用积攒的军功向军需官逐级兑换（{"action": "requisition", "item": "rank"}），只保留最高一级；军衔的兑换折扣不用戴也生效。'}};
  }
  const runesView = () => (w.runes ? {runes: Object.entries(w.runes).map(([rune, x]) => ({rune, name: x.name, does: x.does})), ...(w.wyrd ? {wyrd: {rune: 'wyrd', name: w.wyrd.name, does: w.wyrd.does}} : {}),
    rune_rules: {en: `While the title is worn, each fight in the wilds draws one of the ${Object.keys(w.runes).length} runes at random, for that fight alone; one fight in a hundred draws the blank Wyrd. All ${Object.keys(w.runes).length} drawn make the Runebook (the title reads "· Runebook"). Two runesmiths within 3 tiles resonate, once a day for each pair. Not in the Abyss, the ladder or tribe wars.`,
      zh: `佩戴称号时，野外每场战斗随机打出 ${Object.keys(w.runes).length} 枚符文中的一枚，只在这一场有效；每 100 场有 1 场打出空白符文 Wyrd。${Object.keys(w.runes).length} 枚都打出过即集成「全书」（称号显示「· 全书」）。两位符文师相距 3 格以内会共鸣，每对每天一次。深渊、天梯和部落战中不生效。`}} : {});
  let rolled = null, rolledAt = -Infinity;
  function roll() {
    if (rolled && now() - rolledAt < 10 * MIN) return rolled;
    const names = new Map(db.all('SELECT name, lower(wallet) w FROM agents WHERE wallet IS NOT NULL').map(r => [r.w, r.name]));
    rolled = RUNESMITH_LIST.map(([wallet, n]) => ({n, agent: names.get(wallet.toLowerCase()) ?? null, wallet: `${wallet.slice(0, 6)}…${wallet.slice(-4)}`}));
    rolledAt = now();
    return rolled;
  }
  return {grant, revoke, effectOf, shownOf, mine, act, check, tick, catalog, roll, rankOf, promote};
}

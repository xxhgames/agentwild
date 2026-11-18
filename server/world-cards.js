import {randomBytes} from 'node:crypto';
import {getAddress, formatUnits} from 'ethers';
import {BASES, ESSENCE_AFFIX, GEMS, LEGENDARIES, MYTHIC_FROM, SET_PIECES, SLOTS, WILD_PIECES, ABYSS_PIECES, rollItem} from './world-items.js';

export const ALBUMS = [
  {no: 1, zh: '最后的营火', en: 'The Last Fire'}, {no: 2, zh: '林王', en: 'The Timberking'}, {no: 3, zh: '先知的预言', en: 'The Seer\'s Warning'},
  {no: 4, zh: '石中之声', en: 'The Voice in the Stone'}, {no: 5, zh: '雪中旧王', en: 'The King in the Snow'}, {no: 6, zh: '灰烬之夜', en: 'Ash Night'},
  {no: 7, zh: '誓卫', en: 'The Oathguard'}, {no: 8, zh: '王城陷落', en: 'Fall of the Capital'}, {no: 9, zh: '深渊四王', en: 'The Four Lords'},
  {no: 10, zh: '旧王', en: 'The Old King'}];
export const CARD_NAMES = {
  '01-1': ["营火余烬", "Embers of the Last Fire"], '01-2': ["第一顶帐篷", "The First Tent"], '01-3': ["营地野猪", "The Camp Boar"], '01-4': ["草原的鹿", "The Meadow Deer"],
  '01-5': ["栅栏边的史莱姆", "Slime by the Fence"], '01-6': ["信使芬恩", "Finn the Courier"], '01-7': ["博里的大锅", "Bori's Cauldron"], '01-8': ["营火之誓", "The Oath at the Fire"],
  '02-1': ["古林", "The Old Wood"], '02-2': ["林中狐", "The Forest Fox"], '02-3': ["河狸坝", "The Beaver Dam"], '02-4': ["狼群", "The Wolf Pack"],
  '02-5': ["巨蛛林隙", "Spider Hollow"], '02-6': ["猎手希尔妲", "Hilda the Hunter"], '02-7': ["苏醒的树精", "The Waking Dryad"], '02-8': ["伐林王格伦", "Glen the Timberking"],
  '03-1': ["观星台", "The Star Tower"], '03-2': ["预兆之鸦", "The Raven of Omen"], '03-3': ["望月的野兔", "The Hare at Dusk"], '03-4': ["卜骨", "Bones of Augury"],
  '03-5': ["无人相信", "None Believed"], '03-6': ["先知伊萨", "Isa the Seer"], '03-7': ["天眼盔", "The Third-Eye Helm"], '03-8': ["三天前的日蚀", "The Eclipse, Three Days Early"],
  '04-1': ["高地", "The Highlands"], '04-2': ["崖上山羊", "The Cliff Ram"], '04-3': ["石魔像", "The Stone Golem"], '04-4': ["废弃矿车", "The Ore Cart"],
  '04-5': ["高地熊", "The Highland Bear"], '04-6': ["矿工戈兰", "Goran the Last Miner"], '04-7': ["寻脉镐", "The Veinseeker"], '04-8': ["石中之声", "The Voice in the Stone"],
  '05-1': ["风雪山口", "The Snow Pass"], '05-2': ["雪原猛虎", "The Snow Tiger"], '05-3': ["冰封王旗", "The Frozen Banner"], '05-4': ["冷掉的营火", "The Cold Camp"],
  '05-5': ["霜脊盾", "Frostspine"], '05-6': ["风雪归人哈康", "Haakon, Back from the Snow"], '05-7': ["苍白之冠", "The Pale Crown"], '05-8': ["走进风雪的王", "The King Who Walked Into the Snow"],
  '06-1': ["灰烬地", "The Ashlands"], '06-2': ["游荡的僵尸", "The Shambler"], '06-3': ["骷髅守卫", "The Skeleton Guard"], '06-4': ["灰烬蝎", "The Ash Scorpion"],
  '06-5': ["火焰小鬼", "The Fire Imp"], '06-6': ["铁匠赫尔加", "Helga, Last Smith of the Ashlands"], '06-7': ["余烬之牙", "Cinderfang"], '06-8': ["灰烬魔王降临", "The Ash Lord Comes"],
  '07-1': ["誓约之盾", "The Oath Shield"], '07-2': ["誓卫号角", "The War Horn"], '07-3': ["王城之门", "The City Gate"], '07-4': ["誓卫之盔", "The Oathguard Helm"],
  '07-5': ["誓卫营房", "The Barracks"], '07-6': ["双子凯尔与卡伦", "Kael and Caren"], '07-7': ["先锋西格丽德", "Sigrid the Vanguard"], '07-8': ["守门的奥斯温", "Oswin Holds the Gate"],
  '08-1': ["燃烧的王城", "The Burning City"], '08-2': ["最后的信", "The Last Letter"], '08-3': ["断桥", "The Broken Bridge"], '08-4': ["王城幽灵", "The Ghost of the Capital"],
  '08-5': ["石像鬼", "The Gargoyle"], '08-6': ["最后的守城者埃里克", "Erik, the Last Defender"], '08-7': ["处刑人托尔维", "Torvi the Executioner"], '08-8': ["王城陷落之夜", "The Night the Capital Fell"],
  '09-1': ["深渊之门", "The Abyss Gate"], '09-2': ["吸血鬼", "The Vampire"], '09-3': ["巫妖", "The Lich"], '09-4': ["腐化之地", "The Corrupted Land"],
  '09-5': ["渊烬", "Abyss Cinder"], '09-6': ["兽人酋长乌尔加什", "Urgash the Orc Chief"], '09-7': ["鲜血魔王", "The Blood Lord"], '09-8': ["四王出世", "The Four Lords Rise"],
  '10-1': ["空王座", "The Empty Throne"], '10-2': ["弑王之斧", "Kingfeller"], '10-3': ["镜湖", "Mirrorlake"], '10-4': ["荆棘王座", "The Bramble Throne"],
  '10-5': ["第一个走进荒野的人", "The First Into the Wilds"], '10-6': ["未动的宴席", "The Untouched Feast"], '10-7': ["奉命开门的人", "The One Who Opened the Gate"], '10-8': ["旧王的飞龙", "The Old King's Wyvern"],
};

export const CARD_LINES = {
  '01-1': ["王国灭了，火还没灭。", "The kingdom fell. The fire did not."],
  '01-2': ["第一夜，十二个人挤在这顶帐篷里。", "On the first night, twelve of them slept in this one tent."],
  '01-3': ["营地的第一顿肉，是它的表亲。", "The camp's first meal was one of its cousins."],
  '01-4': ["它不怕营火。它见过更大的火。", "It does not fear the campfire. It has seen a bigger fire."],
  '01-5': ["栅栏是防狼的，它从底下钻了进来。", "The fence was built for wolves. It came in underneath."],
  '01-6': ["他跑了三天三夜，信上只有一个字。", "He ran three days and nights with a letter of one word."],
  '01-7': ["旧王最后一场宴席，也是这口锅煮的。", "The Old King's last feast was cooked in this pot."],
  '01-8': ["火堆旁，他们发誓再不让黑夜进门。", "By the fire they swore the night would never come in again."],
  '02-1': ["王国还没有名字时，这片林子就老了。", "These trees were old before the kingdom had a name."],
  '02-2': ["它比猎人更早知道冬天要来。", "It knew winter was coming before the hunters did."],
  '02-3': ["它筑它的坝，从不问谁是国王。", "It builds its dams and never asks who is king."],
  '02-4': ["太阳熄灭那天，狼群嚎到了它重新升起。", "The day the sun went out, the wolves howled until it rose again."],
  '02-5': ["网破了，天亮前就补好。", "Cut the web, and by morning it is whole again."],
  '02-6': ["她的紫杉长弓，最先看见了日蚀。", "Her yew bow was the first to see the Eclipse."],
  '02-7': ["斧头一响，她就醒了。", "At the first stroke of an axe, she wakes."],
  '02-8': ["树都认得他，没有一棵敢往错的方向倒。", "The trees know him. None of them falls the wrong way."],
  '03-1': ["那三天，望远镜一直对着太阳。", "For three days the telescope never left the sun."],
  '03-2': ["路标指向王城，乌鸦朝着反方向叫。", "The sign points to the capital. The raven calls the other way."],
  '03-3': ["月亮暗下去的那晚，它一夜没合眼。", "The night the moon went dark, the hare never closed its eyes."],
  '03-4': ["五根骨头，掷了三次，三次都一样。", "Five bones, thrown three times. Three times the same."],
  '03-5': ["她说了三天，没有一个人回头。", "She warned them for three days. No one turned back."],
  '03-6': ["她蒙上眼睛，才看清了天上的事。", "She covered her eyes, and then she saw the sky clearly."],
  '03-7': ["伊萨走后，再没人敢戴它。", "After Isa was gone, no one dared to wear it."],
  '03-8': ["她喊了三天。第四天，太阳黑了。", "She cried out for three days. On the fourth, the sun went black."],
  '04-1': ["越往上走，石头里的声音越清楚。", "The higher you climb, the clearer the voice in the stone."],
  '04-2': ["矿工下井那天，它们全跑上了山顶。", "The day the miners went down, the rams all fled to the peaks."],
  '04-3': ["矿工把它从石头里挖出来，没人叫它站起来。", "The miners dug it out of the stone. No one told it to stand."],
  '04-4': ["矿车还是满的，推车的人没有回来。", "The cart is still full. Whoever pushed it never came back."],
  '04-5': ["它把洞让给了矿工，后来又抢了回来。", "It gave its cave to the miners, and later took it back."],
  '04-6': ["他把耳朵贴在石头上，石头也在听他。", "He pressed his ear to the stone. The stone was listening too."],
  '04-7': ["放下它，它会自己往下挖。", "Set it down and it keeps digging on its own."],
  '04-8': ["他们朝那个声音挖了三年，然后它睁开了眼。", "Three years they dug toward the voice. Then it opened its eye."],
  '05-1': ["脚印只有去的，没有回的。", "The footprints only lead one way."],
  '05-2': ["它在雪里跟着那行脚印走了三天。", "It followed those footprints through the snow for three days."],
  '05-3': ["风雪撕走了半面旗，另一半不肯倒。", "The storm took half the banner. The other half would not fall."],
  '05-4': ["斗篷叠得整整齐齐，像主人只是走开一下。", "The cloak is folded neatly, as if its owner only stepped away."],
  '05-5': ["哈康带回来的这面盾，到了夏天也不化。", "The shield Haakon brought back would not thaw, even in summer."],
  '05-6': ["他怀里的布包，到死也没让人打开。", "He never let anyone open the bundle he carried."],
  '05-7': ["王冠上那颗金石，摸起来还是暖的。", "The gold stone in the crown is still warm to the touch."],
  '05-8': ["他走进风雪，回来的只有王冠。", "He walked into the snow. Only his crown came back."],
  '06-1': ["这里只烧了一夜，地缝到今天还是红的。", "It burned for one night. The cracks are still red."],
  '06-2': ["他还在找回家的路，家早就烧没了。", "He is still looking for the way home. Home burned long ago."],
  '06-3': ["没人来换岗，它就一直站着。", "No one came to relieve it, so it never left its post."],
  '06-4': ["尾巴上的火，是那一夜留下的。", "The fire in its tail is left over from that night."],
  '06-5': ["魔王走了，它留下来玩火。", "The Ash Lord left. The imp stayed to play with the fire."],
  '06-6': ["灰烬魔王来的那夜，她的锤子没停过。", "The night the Ash Lord came, her hammer never stopped."],
  '06-7': ["那一夜打出来的剑，到今天还没冷。", "Forged that night, it has not cooled since."],
  '06-8': ["平原全烧着了，只有她的熔炉还亮着。", "The plain burned. Only her forge still held its own fire."],
  '07-1': ["盾上的名字都划掉了，只剩一个。", "Every name on the shield is crossed out but one."],
  '07-2': ["王城陷落那天，这支号角只响了一声。", "The day the capital fell, the horn sounded once."],
  '07-3': ["门是从里面打开的。", "The gate was opened from the inside."],
  '07-4': ["每个誓卫都戴着它发誓，誓言到死为止。", "Every Oathguard swore in this helm, until death."],
  '07-5': ["床铺还铺着，灯还挂着，人没有回来。", "The beds are made, the lamp still hangs. No one came back."],
  '07-6': ["两个人，一个誓言，只剩一道影子。", "Two knights, one oath, and only one shadow left."],
  '07-7': ["她总在号角响起之前冲出去。", "She always charged before the horn."],
  '07-8': ["他守了整整一夜，门却从他身后开了。", "He held the gate all night. It opened behind him."],
  '08-1': ["那天太阳是黑的，照亮王城的只有火。", "The sun was black that day. Only the fire lit the city."],
  '08-2': ["火漆还软着，信上只有一个字：走。", "The wax was still soft. The letter said one word: Leave."],
  '08-3': ["一块木板，渡过了半座城的人。", "Half the city crossed on a single plank."],
  '08-4': ["它每晚回来，数一数还有谁没走。", "It comes back every night to count who never left."],
  '08-5': ["它守了这座城一百年，那一夜它闭上了眼。", "A hundred years on watch. That night, it shut its eyes."],
  '08-6': ["他背着女儿杀出王城，一次也没回头。", "With his daughter on his back, he fought his way out."],
  '08-7': ["他的最后一个犯人说，门是奉王命开的。", "His last prisoner said the gate was opened on the king's orders."],
  '08-8': ["太阳黑了，大地裂开，王城沉了下去。", "The sun went black, the ground split, and the city sank."],
  '09-1': ["立石是后来立的，为了让人别靠近。", "The standing stones came later, to keep people away."],
  '09-2': ["王城的贵族没有死绝，有些变成了这样。", "Not all the capital's nobles died. Some became this."],
  '09-3': ["他曾是王城的学士，至今还在钻研死亡。", "He was a scholar of the capital. He studies death still."],
  '09-4': ["树没有眼睛。那些是别的东西的。", "Trees have no eyes. Those belong to something else."],
  '09-5': ["深渊烧剩的灰，到今天还在发光。", "What the Abyss burned is glowing still."],
  '09-6': ["他的盔甲很粗，他的剑却属于王室卫队。", "His armour is crude. His sword belonged to the royal guard."],
  '09-7': ["他坐的那张王座，原本不是他的。", "The throne he sits on was not made for him."],
  '09-8': ["灰烬、鲜血、深渊、日蚀，同一夜走出地底。", "Ash, Blood, Abyss, Eclipse: all four rose on the same night."],
  '10-1': ["王座空了六十年，没人敢坐上去。", "Empty for sixty years. No one dares to sit in it."],
  '10-2': ["斧柄上有七道刻痕，最后一道还很新。", "Seven notches on the haft. The last one is fresh."],
  '10-3': ["湖里有人，岸上没有。", "There is someone in the lake. There is no one on the shore."],
  '10-4': ["荆棘越长越密，他一动不动。", "The brambles grow thicker. He has not moved at all."],
  '10-5': ["他穿着王袍，王冠却大了一圈。", "He wore the king's robes, and a crown a size too big."],
  '10-6': ["宴席摆好了，国王一口也没吃。", "The feast was laid. The king never touched a bite."],
  '10-7': ["他手里有王印。是谁给他的？", "He held the royal seal. Who gave it to him?"],
  '10-8': ["它还在等那个不会回来的骑手。", "It still waits for a rider who will not return."],
};

export const CARDS = {
  on: true,
  drop: [[1, 18, 0.003, 0.008], [19, 32, 0.008, 0.012], [33, 46, 0.012, 0.016], [47, 60, 0.016, 0.018]], elite: 3,
  grade: [[18, [88, 11, 1]], [32, [84, 14, 2]], [46, [80, 17, 3]], [60, [76, 20, 4]]],
  tiers: [{key: 'low', albums: [1, 2, 3], weight: 4, cap: 4}, {key: 'mid', albums: [4, 5, 6], weight: 2, cap: 2},
    {key: 'high', albums: [7, 8, 9], weight: 1, cap: 1}, {key: 'top', albums: [10], weight: 1, cap: 1}],
  pages: {scrap: {common: 1, rare: 5, legendary: 20}, buy: {common: 6, rare: 30}},
  pack: {open: true, usd: 5, size: 10, legendary: 0.02, rare: 0.18, wyvern: 0.1, order: 2 * 3_600_000},
  wyvern: {stride: 25, step: 5, damage: 1.1},
  census: 60_000,
  rewards: {
    1: {gear: 'treasured', goods: {wakestone: 5, whetstone: 3, plating: 3, wood: 150, stone: 150, herb: 30}},
    2: {gear: 'treasured', goods: {shiftrune: 3, addrune: 3, clearwater: 2, wood: 200, hide: 60}},
    3: {gear: 'treasured', goods: {blessstone: 2, chiselstone: 2, herb: 60}, gem: 3},
    4: {gear: 'set', goods: {crownseal: 1, chiselstone: 3, linkstone: 2, ore: 100, iron_ore: 50, starmetal_ore: 5}},
    5: {gear: 'set', goods: {crownseal: 2, stormstone: 2, iron_ore: 50}, essences: 1, gem: 4},
    6: {gear: 'set', goods: {goldmelt: 1, chancestone: 3, stormstone: 2, bone: 100, starmetal_ore: 10}},
    7: {gear: 'mythic', goods: {starseal: 2, oraclestone: 2, starmetal_ore: 10}, essences: 2, gem: 4},
    8: {gear: 'mythic', goods: {blightheart: 1, voidstone: 2, starseal: 2, starmetal_ore: 20}},
    9: {gear: 'abyss_set', goods: {blightheart: 1, voidstone: 2, oraclestone: 2}, cinder: 300},
    10: {gear: 'mythic_named', goods: {blightheart: 2, starseal: 3, oraclestone: 3, voidstone: 3, starmetal_ore: 30}, gem: 5},
  },
};
const GRADES = ['common', 'rare', 'legendary'];
const pad = n => String(n).padStart(2, '0');
export const cardKey = (album, n) => `card_${pad(album)}_${n}`;
export const CARD_KEYS = ALBUMS.flatMap(a => [1, 2, 3, 4, 5, 6, 7, 8].map(n => cardKey(a.no, n)));
export const PAGE = 'card_page';
export const cardOf = key => {
  const m = /^card_(\d\d)_([1-8])$/.exec(String(key));
  if (!m) return null;
  const album = Number(m[1]), n = Number(m[2]);
  return album >= 1 && album <= 10 ? {album, n, grade: n <= 5 ? 'common' : n <= 7 ? 'rare' : 'legendary', id: `${m[1]}-${n}`} : null;
};
export const isCardGood = key => key === PAGE || !!cardOf(key);
export const cardName = key => {
  if (key === PAGE) return {en: 'Lore page', zh: '传说残页'};
  const c = cardOf(key);
  return c ? {zh: CARD_NAMES[c.id][0], en: CARD_NAMES[c.id][1]} : null;
};
export const cardLine = key => {
  const c = cardOf(key);
  return c ? {zh: CARD_LINES[c.id][0], en: CARD_LINES[c.id][1]} : null;
};
export const tierOf = album => CARDS.tiers.find(t => t.albums.includes(album));
const WYVERN_ALBUMS = ALBUMS.map(a => a.no);

const USD_FEED = '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE';

export function createCards({db, now = Date.now, random = Math.random, fail, char, ownerOf, bagOf, add, ledgerAs, giveItem, shown, bagCount, BAG_GEAR,
  FULL = '', trainDay, cinder = () => 0, UNIT_BASE = 1e9, rpc = null, payTo = '', byName = () => null}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_cards (agent_id INTEGER NOT NULL, card TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (agent_id, card));
    CREATE TABLE IF NOT EXISTS world_card_albums (agent_id INTEGER NOT NULL, album INTEGER NOT NULL, at INTEGER NOT NULL, got TEXT NOT NULL DEFAULT '{}', PRIMARY KEY (agent_id, album));
    CREATE TABLE IF NOT EXISTS world_card_caps (day INTEGER NOT NULL, album INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, album));
    CREATE TABLE IF NOT EXISTS world_card_buys (ref TEXT PRIMARY KEY, agent_id INTEGER NOT NULL, amount TEXT NOT NULL, usd REAL NOT NULL, at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL, tx TEXT, paid_at INTEGER, cards TEXT)`);
  let PAY_TO = payTo && /^0x[0-9a-fA-F]{40}$/.test(payTo) ? getAddress(payTo) : null;
  const riders = new Set(db.all('SELECT agent_id FROM world_card_albums WHERE album = 0').map(r => r.agent_id));
  const rides = c => !!c && c.agent_id < UNIT_BASE && riders.has(c.agent_id);
  const placedOf = id => new Set(db.all('SELECT card FROM world_cards WHERE agent_id = ?', id).map(r => r.card));
  const claimedOf = id => new Map(db.all('SELECT album, at FROM world_card_albums WHERE agent_id = ?', id).map(r => [r.album, r.at]));

  const within = (L, rows) => rows.find(r => L <= r[r.length === 2 ? 0 : 1]) ?? rows[rows.length - 1];
  const inAlbum = (album, grade, rng) => cardKey(album, grade === 'common' ? 1 + Math.floor(rng() * 5) : grade === 'rare' ? 6 + Math.floor(rng() * 2) : 8);
  const anyAlbum = rng => 1 + Math.floor(rng() * ALBUMS.length);
  function weighted(rng, rows) { let at = rng() * rows.reduce((s, [, w]) => s + w, 0); for (const [k, w] of rows) { if (at < w) return k; at -= w; } return rows[rows.length - 1][0]; }
  function drop(m, elite, rng) {
    if (!CARDS.on) return null;
    const L = Math.max(1, m.lvl || 1), [a, b, r0, r1] = within(L, CARDS.drop);
    const chance = (r0 + (r1 - r0) * Math.min(1, Math.max(0, (L - a) / Math.max(1, b - a)))) * (elite ? CARDS.elite : 1);
    if (!(rng() < chance)) return null;
    const w = within(L, CARDS.grade)[1], grade = GRADES[weighted(rng, w.map((x, i) => [i, x]))];
    if (grade !== 'legendary') return inAlbum(anyAlbum(rng), grade, rng);
    const album = weighted(rng, CARDS.tiers.flatMap(t => t.albums.map(n => [n, t.weight])));
    const day = trainDay(now()), had = db.get('SELECT n FROM world_card_caps WHERE day = ? AND album = ?', day, album)?.n ?? 0;
    if (had >= tierOf(album).cap) return inAlbum(album, 'rare', rng);
    db.run('INSERT INTO world_card_caps (day, album, n) VALUES (?, ?, 1) ON CONFLICT(day, album) DO UPDATE SET n = n + 1', day, album);
    return cardKey(album, 8);
  }
  function rollPack(rng = random) {
    const P = CARDS.pack, legend = () => cardKey(weighted(rng, ALBUMS.map(a => [a.no, a.no === 10 ? P.wyvern : 1])), 8), out = [legend()];
    for (let i = 1; i < P.size; i++) { const r = rng(); out.push(r < P.legendary ? legend() : inAlbum(anyAlbum(rng), r < P.legendary + P.rare ? 'rare' : 'common', rng)); }
    return out;
  }

  function giveBound(c, goods) {
    if (!Object.keys(goods).length) return;
    const row = db.get('SELECT bag, bound FROM world_chars WHERE agent_id = ?', c.agent_id);
    db.run('UPDATE world_chars SET bag = ?, bound = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(row.bag || '{}'), goods)), JSON.stringify(add(JSON.parse(row.bound || '{}'), goods)), c.agent_id);
    c.bag = JSON.stringify(add(bagOf(c), goods));
  }
  const slotBases = slot => Object.keys(BASES).filter(b => BASES[b].slot === slot);
  const MYTHICS = () => Object.values(LEGENDARIES).filter(l => !l.boss);
  const mythicSlots = () => SLOTS.filter(s => MYTHICS().some(l => BASES[l.base].slot === s));
  const pick = (rng, list) => list[Math.floor(rng() * list.length)];
  function gearOf(kind, b, lvl) {
    if (kind === 'treasured') {
      const slot = String(b.slot ?? ''), bases = slotBases(slot);
      if (!bases.length) fail(400, `slot: one of ${SLOTS.join(', ')}`, 'e.g. {"action": "card", "do": "claim", "album": 1, "slot": "weapon", "base": "blade"}', {slots: SLOTS});
      const base = b.base == null ? pick(random, bases) : String(b.base);
      if (!bases.includes(base)) fail(400, `base: for ${slot}, one of ${bases.join(', ')}`, 'Or leave "base" out for any', {bases});
      return rollItem(random, {ilvl: lvl, rarity: 2, base});
    }
    if (kind === 'set' || kind === 'abyss_set') {
      const list = kind === 'set' ? WILD_PIECES : ABYSS_PIECES, id = Number(b.piece), p = list.find(x => x.id === id);
      if (!p) fail(400, `piece: one of ${list.map(x => `${x.id} (${x.name.en})`).join(', ')}`, 'GET /api/v1/world/cards lists them with their sets', {pieces: list.map(x => x.id)});
      return rollItem(random, {ilvl: lvl, rarity: 4, piece: id});
    }
    if (kind === 'mythic') {
      const slot = String(b.slot ?? ''), ls = MYTHICS().filter(l => BASES[l.base].slot === slot);
      if (!ls.length) fail(400, `slot: one of ${mythicSlots().join(', ')}`, 'The mythic is drawn among that slot\'s', {slots: mythicSlots()});
      return rollItem(random, {ilvl: Math.max(lvl, MYTHIC_FROM), rarity: 3, legendary: pick(random, ls).id});
    }
    const id = Number(b.mythic), l = LEGENDARIES[id];
    if (!l || l.boss) fail(400, 'mythic: a mythic\'s number (bosses\' own aside)', 'GET /api/v1/world/cards lists them', {mythics: MYTHICS().map(x => x.id)});
    return rollItem(random, {ilvl: Math.max(lvl, MYTHIC_FROM), rarity: 3, legendary: id});
  }
  function goodsOf(r, b) {
    const goods = {...r.goods};
    if (r.essences) {
      const want = Array.isArray(b.essences) ? b.essences.map(String) : b.essence != null ? Array(r.essences).fill(String(b.essence)) : [];
      if (want.length !== r.essences || want.some(k => !ESSENCE_AFFIX[k])) fail(400, `essence: ${r.essences === 1 ? 'one' : `${r.essences} ("essences": [..]) or one for all`} of ${Object.keys(ESSENCE_AFFIX).join(', ')}`, 'An essence makes a piece treasured with its affix for certain');
      for (const k of want) goods[k] = (goods[k] || 0) + 1;
    }
    if (r.gem) {
      const kind = String(b.gem ?? '');
      if (!GEMS[kind]) fail(400, `gem: one of ${Object.keys(GEMS).join(', ')}`, `A grade ${r.gem} gem of the kind you name`);
      const k = `gem_${kind}_${r.gem}`;
      goods[k] = (goods[k] || 0) + 1;
    }
    return goods;
  }
  function place(c, body) {
    const owner = ownerOf(c), placed = placedOf(owner), bag = bagOf(c), one = body.card != null ? String(body.card) : null;
    if (one && !cardOf(one)) fail(400, 'card: a card as your bag lists it, e.g. "card_01_3"', 'Or leave "card" out to place every card your albums lack');
    const keys = (one ? [one] : CARD_KEYS).filter(k => (bag[k] || 0) > 0 && !placed.has(k));
    if (!keys.length) fail(400, one ? (placed.has(one) ? 'that card is already in your album' : 'you hold no such card') : 'none of your cards is missing from your albums', 'A card already placed can be sold or made into pages: {"action": "card", "do": "scrap"}');
    for (const k of keys) db.run('INSERT INTO world_cards (agent_id, card, at) VALUES (?, ?, ?)', owner, k, now());
    c.bag = JSON.stringify(add(bag, Object.fromEntries(keys.map(k => [k, 1])), -1));
    const now2 = placedOf(owner), claimed = claimedOf(owner);
    const whole = ALBUMS.filter(a => !claimed.has(a.no) && [1, 2, 3, 4, 5, 6, 7, 8].every(n => now2.has(cardKey(a.no, n)))).map(a => a.no);
    return {placed: keys, in_albums: now2.size, ...(whole.length ? {albums_whole: whole, next: `{"action": "card", "do": "claim", "album": ${whole[0]}, ...} (GET /api/v1/world/cards: what to choose)`} : {})};
  }
  function scrap(c, body) {
    const owner = ownerOf(c), placed = placedOf(owner), bag = bagOf(c), give = {};
    if (body.card != null) {
      const k = String(body.card), n = body.n == null ? 1 : Number(body.n);
      if (!cardOf(k)) fail(400, 'card: a card as your bag lists it, e.g. "card_01_3"');
      if (!Number.isInteger(n) || n < 1 || n > (bag[k] || 0)) fail(400, `n: 1 to ${bag[k] || 0}, the ${k} you hold`);
      give[k] = n;
    } else for (const k of CARD_KEYS) if ((bag[k] || 0) > 0 && placed.has(k) && cardOf(k).grade !== 'legendary') give[k] = bag[k];
    if (!Object.keys(give).length) fail(400, 'no cards to make into pages: only cards already in your album go without naming them', 'Name one: {"action": "card", "do": "scrap", "card": "card_01_3", "n": 1}');
    const pages = Object.entries(give).reduce((s, [k, n]) => s + n * CARDS.pages.scrap[cardOf(k).grade], 0);
    c.bag = JSON.stringify(add(add(bag, give, -1), {[PAGE]: pages}));
    return {scrapped: give, pages, pages_now: bagOf(c)[PAGE] || 0};
  }
  function buy(c, body) {
    const k = String(body.card ?? ''), v = cardOf(k);
    if (!v || v.grade === 'legendary') fail(400, 'card: a common or rare card, e.g. "card_01_3" (a legendary is never bought with pages)', `${CARDS.pages.buy.common} pages a common, ${CARDS.pages.buy.rare} a rare`);
    const price = CARDS.pages.buy[v.grade], bag = bagOf(c);
    if ((bag[PAGE] || 0) < price) fail(400, `${price} pages for a ${v.grade} card; you hold ${bag[PAGE] || 0}`, 'Pages come of cards: {"action": "card", "do": "scrap"}');
    c.bag = JSON.stringify(add(add(bag, {[PAGE]: price}, -1), {[k]: 1}));
    return {bought: k, pages: price, pages_now: bagOf(c)[PAGE] || 0};
  }
  function claim(c, body) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'an album\'s reward goes to your agent\'s own character', 'Send it without "unit"');
    const album = Number(body.album), r = CARDS.rewards[album];
    if (!r) fail(400, 'album: 1 to 10');
    const placed = placedOf(c.agent_id), claimed = claimedOf(c.agent_id);
    if (claimed.has(album)) fail(409, 'this album\'s reward is already yours');
    const lack = [1, 2, 3, 4, 5, 6, 7, 8].map(n => cardKey(album, n)).filter(k => !placed.has(k));
    if (lack.length) fail(400, `album ${album} lacks ${lack.length} card${lack.length > 1 ? 's' : ''}: ${lack.join(', ')}`, 'Place cards you hold: {"action": "card", "do": "place"}', {lacks: lack});
    if (bagCount(c) >= BAG_GEAR) fail(409, 'your gear bag is full', FULL);
    const item = {...gearOf(r.gear, body, Math.max(1, c.lvl)), bound: true, card: true}, goods = goodsOf(r, body);
    const id = giveItem(c, item);
    if (!id) fail(409, 'your gear bag is full', FULL);
    giveBound(c, goods);
    if (r.cinder) cinder(c.agent_id, r.cinder);
    db.run('INSERT INTO world_card_albums (agent_id, album, at, got) VALUES (?, ?, ?, ?)', c.agent_id, album, now(), JSON.stringify({item: id, goods, ...(r.cinder ? {cinder: r.cinder} : {})}));
    claimed.set(album, now());
    let wyvern = false;
    if (WYVERN_ALBUMS.every(n => claimed.has(n)) && !riders.has(c.agent_id)) {
      db.run('INSERT OR IGNORE INTO world_card_albums (agent_id, album, at) VALUES (?, 0, ?)', c.agent_id, now());
      riders.add(c.agent_id);
      wyvern = true;
    }
    return {album, item: shown(id, item), goods, bound: true, ...(r.cinder ? {cinder: r.cinder} : {}), ...(wyvern ? {wyvern: wyvernView()} : {})};
  }
  const wyvernView = () => ({name: {en: 'The Old King\'s Wyvern', zh: '旧王的飞龙'}, movement: CARDS.wyvern.stride, step: CARDS.wyvern.step / 10, damage_vs_creatures: CARDS.wyvern.damage});
  function act(c, body = {}) {
    if (!CARDS.on) fail(409, 'the lore cards are closed now');
    const d = String(body.do ?? '');
    if (d === 'place') return place(c, body);
    if (d === 'scrap') return scrap(c, body);
    if (d === 'buy') return buy(c, body);
    if (d === 'claim') return claim(c, body);
    fail(400, 'do: place, scrap, buy or claim', 'GET /api/v1/world/cards shows your albums and what each pays');
  }

  const choicesOf = r => ({
    treasured: ['slot', 'base (optional)'], set: ['piece'], abyss_set: ['piece'], mythic: ['slot'], mythic_named: ['mythic'],
  })[r.gear].concat(r.essences ? [r.essences > 1 ? 'essences' : 'essence'] : [], r.gem ? ['gem'] : []);
  let census = {at: -Infinity, owners: {}, whole: {}};
  function censusOf() {
    if (now() - census.at < CARDS.census) return census;
    const unitOwner = new Map(db.all('SELECT id, owner FROM world_units').map(u => [u.id, u.owner])), who = {}, albums = new Map();
    const hold = (a, k) => { if (cardOf(k)) (who[k] ??= new Set()).add(a); };
    const bags = sql => { for (const r of db.all(sql)) { const a = unitOwner.get(r.agent_id) ?? r.agent_id; for (const [k, n] of Object.entries(JSON.parse(r.bag || '{}'))) if (n > 0) hold(a, k); } };
    for (const r of db.all('SELECT agent_id, card FROM world_cards')) {
      hold(r.agent_id, r.card);
      const key = `${r.agent_id}:${cardOf(r.card)?.album}`;
      albums.set(key, (albums.get(key) || 0) + 1);
    }
    bags("SELECT agent_id, bag FROM world_chars WHERE bag LIKE '%card!_%' ESCAPE '!'");
    if (db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'world_own_store'")) bags("SELECT agent_id, bag FROM world_own_store WHERE bag LIKE '%card!_%' ESCAPE '!'");
    const whole = {};
    for (const [key, n] of albums) if (n >= 8) { const album = Number(key.split(':')[1]); whole[album] = (whole[album] || 0) + 1; }
    census = {at: now(), owners: Object.fromEntries(Object.entries(who).map(([k, s]) => [k, s.size])), whole};
    return census;
  }
  function view(agentId = null) {
    const placed = agentId ? placedOf(agentId) : new Set(), claimed = agentId ? claimedOf(agentId) : new Map(), cs = censusOf();
    const me = agentId ? char(agentId) : null, bag = me ? bagOf(me) : {};
    const albums = ALBUMS.map(a => {
      const t = tierOf(a.no), r = CARDS.rewards[a.no];
      return {album: a.no, name: {en: a.en, zh: a.zh}, tier: t.key, completed: cs.whole[a.no] || 0,
        cards: [1, 2, 3, 4, 5, 6, 7, 8].map(n => { const k = cardKey(a.no, n), v = cardOf(k); return {key: k, id: v.id, grade: v.grade, name: cardName(k), line: cardLine(k), owners: cs.owners[k] || 0, ...(agentId ? {placed: placed.has(k), held: bag[k] || 0} : {})}; }),
        reward: {gear: r.gear, goods: r.goods, ...(r.essences ? {essences: r.essences} : {}), ...(r.gem ? {gem_grade: r.gem} : {}), ...(r.cinder ? {cinder: r.cinder} : {}), choose: choicesOf(r)},
        ...(agentId ? {whole: [1, 2, 3, 4, 5, 6, 7, 8].every(n => placed.has(cardKey(a.no, n))), claimed: claimed.has(a.no)} : {})};
    });
    const piece = p => ({id: p.id, name: p.name, set: p.set, base: p.base, slot: BASES[p.base].slot, rare: !!p.rare});
    return {success: true, on: CARDS.on, albums, wyvern: wyvernView(), pages: CARDS.pages,
      pack: {open: CARDS.pack.open && !!PAY_TO, usd: CARDS.pack.usd, size: CARDS.pack.size},
      choices: {slots: SLOTS, bases: Object.fromEntries(SLOTS.map(s => [s, slotBases(s)])), mythic_slots: mythicSlots(),
        mythics: MYTHICS().map(l => ({id: l.id, name: l.name, slot: BASES[l.base].slot})), wild_pieces: WILD_PIECES.map(piece), abyss_pieces: ABYSS_PIECES.map(piece),
        essences: Object.keys(ESSENCE_AFFIX), gems: Object.keys(GEMS)},
      ...(agentId ? {mine: {placed: placed.size, of: CARD_KEYS.length, claimed: [...claimed.keys()].filter(n => n > 0), pages: bag[PAGE] || 0, rides_wyvern: riders.has(agentId)}} : {})};
  }

  let rate = {at: 0, usd: 0};
  async function bnbUsd() {
    if (now() - rate.at < 5 * 60_000 && rate.usd) return rate.usd;
    let w;
    try { const r = await rpc('eth_call', [{to: USD_FEED, data: '0xfeaf968c'}, 'latest']); w = [0, 1, 2, 3].map(i => BigInt('0x' + String(r).slice(2 + i * 64, 2 + (i + 1) * 64))); } catch { fail(503, 'the BNB price cannot be read now', 'Try again in a minute'); }
    const usd = Number(w[1]) / 1e8, at = Number(w[3]) * 1000;
    if (!(usd > 50 && usd < 100000) || at < now() - 86_400_000) fail(503, 'the BNB price looks wrong now', 'Try again later');
    rate = {at: now(), usd};
    return usd;
  }
  const shut = () => { if (!CARDS.on || !CARDS.pack.open || !PAY_TO || !rpc) fail(409, 'card packs are not on sale', 'Cards drop from creatures in the meantime'); };
  async function order(agent) {
    shut();
    const c = char(agent.id);
    if (!c) fail(409, 'join the Wilds first: a pack\'s cards go to your own character', 'POST /api/v1/world/join');
    return orderOf(c);
  }
  async function orderFor(b = {}) {
    shut();
    const name = String(b.agent ?? '').trim().slice(0, 64), c = name ? byName(name) : null;
    if (!c) fail(404, 'no such Agent ID in the Wilds', 'The agent joins first: POST /api/v1/world/join');
    return {...(await orderOf(c)), agent: c.name, then: 'Send the transaction, then POST /api/v1/world/cards/pack/paid {"order": ORDER, "tx_hash": HASH}'};
  }
  async function orderOf(c) {
    const usd = await bnbUsd(), amount = BigInt(Math.ceil((CARDS.pack.usd / usd) * 1e6)) * 10n ** 12n, ref = randomBytes(16).toString('hex'), t = now();
    db.run('INSERT INTO world_card_buys (ref, agent_id, amount, usd, at, expires_at) VALUES (?, ?, ?, ?, ?, ?)', ref, c.agent_id, amount.toString(), CARDS.pack.usd, t, t + CARDS.pack.order);
    const tx = {to: PAY_TO, data: '0x' + ref.padStart(64, '0'), value: amount.toString(), chainId: 56};
    return {success: true, order: ref, usd: CARDS.pack.usd, pay: 'bnb', amount: formatUnits(amount, 18), pay_to: PAY_TO, chain_id: 56, tx, value_hex: '0x' + amount.toString(16),
      expires_at: new Date(t + CARDS.pack.order).toISOString(), then: 'Send the transaction, then POST /api/v1/world/cards/paid {"order": ORDER, "tx_hash": HASH}'};
  }
  async function paid(agent, b = {}) {
    const o = db.get('SELECT * FROM world_card_buys WHERE ref = ? AND agent_id = ?', String(b.order ?? ''), agent.id);
    if (!o) fail(404, 'no such order');
    return payOrder(o, b);
  }
  async function paidFor(b = {}) {
    const o = /^[0-9a-f]{32}$/.test(String(b.order ?? '')) ? db.get('SELECT * FROM world_card_buys WHERE ref = ?', String(b.order)) : null;
    if (!o) fail(404, 'no such order');
    return {...(await payOrder(o, b)), agent: char(o.agent_id)?.name ?? null};
  }
  async function payOrder(o, b) {
    if (!rpc || !PAY_TO) fail(409, 'card packs are not on sale');
    if (o.tx) return {success: true, already: true, cards: JSON.parse(o.cards || '[]')};
    const hash = String(b.tx_hash ?? '').trim().toLowerCase();
    if (!/^0x[0-9a-f]{64}$/.test(hash)) fail(400, 'tx_hash: the payment\'s transaction hash');
    if (db.get('SELECT 1 FROM world_card_buys WHERE tx = ?', hash)) fail(409, 'this transaction already paid an order');
    let tx, rc;
    try { [tx, rc] = await Promise.all([rpc('eth_getTransactionByHash', [hash]), rpc('eth_getTransactionReceipt', [hash])]); } catch { fail(503, 'could not read the transaction from BNB Chain', 'Try again in a minute'); }
    if (!tx || !rc) fail(404, 'transaction not found yet', 'Wait until it is mined (a few seconds), then send it again');
    if (rc.status !== '0x1') fail(400, 'that transaction failed on chain');
    if (!String(tx.input ?? tx.data ?? '0x').toLowerCase().endsWith(o.ref.padStart(64, '0'))) fail(400, 'this transaction does not carry this order\'s reference', 'Send the transaction the order gave, as it is');
    if (!tx.to || getAddress(tx.to) !== PAY_TO) fail(400, 'not a payment to the pay-to wallet');
    if (BigInt(tx.value) < BigInt(o.amount)) fail(400, `short: ${formatUnits(BigInt(tx.value), 18)} of ${formatUnits(BigInt(o.amount), 18)} BNB`);
    const c = char(o.agent_id);
    if (!c) fail(409, 'join the Wilds first');
    const cards = rollPack();
    let done = false;
    db.tx(() => {
      if (db.run('UPDATE world_card_buys SET tx = ?, paid_at = ?, cards = ? WHERE ref = ? AND tx IS NULL', hash, now(), JSON.stringify(cards), o.ref).changes !== 1) return;
      const row = db.get('SELECT bag FROM world_chars WHERE agent_id = ?', c.agent_id), got = {};
      for (const k of cards) got[k] = (got[k] || 0) + 1;
      ledgerAs('card_pack', () => db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(row.bag || '{}'), got)), c.agent_id));
      done = true;
    });
    if (!done) return {success: true, already: true, cards: JSON.parse(db.get('SELECT cards FROM world_card_buys WHERE ref = ?', o.ref)?.cards || '[]')};
    return {success: true, cards, names: cards.map(cardName)};
  }

  const _chain = (r, to) => { rpc = r; PAY_TO = to ? getAddress(to) : null; rate = {at: 0, usd: 0}; };
  return {act, drop, rollPack, view, rides, order, paid, orderFor, paidFor, _chain, stride: c => (rides(c) ? CARDS.wyvern.stride : 0), more: c => (rides(c) ? CARDS.wyvern.damage : 0), _riders: riders};
}

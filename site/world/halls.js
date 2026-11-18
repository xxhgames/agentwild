const root = document.querySelector('.wild'), stage = root?.querySelector('.wild-stage');
const WT = (() => { try { return JSON.parse(document.getElementById('wild-text')?.textContent || '{}'); } catch { return {}; } })();
const ZH = WT.lang === 'zh';
const T = ZH ? {
  cm: {tag: '公社', base: '基础加成', tiers: '排名加成', all: '成员', active: n => `达标 ${n}`, first: '第 1 名', places: p => `第 ${p} 名`, pts: n => `${n} 分`, wk: (n, d) => `${d} 天 ${n} 分`, projects: '众筹项目', none: '暂无项目', started: '建造中',
    hall: '议事堂', givers: n => `${n} 人捐助`, fund: '维护基金', daily: '每日维护', days: n => `够付 ${n} 天`, owed: n => `欠 ${n}`, council: '议事会', noCouncil: '暂无议事', board: '总贡献榜', noBoard: '还没有人上榜', gifted: '捐建', coins: '金币', slots: '仓库扩容', nth: n => `第 ${n} 次 · +5 格`},
  works: '营地建设', wks: {title: '营地建设', stage: n => `第 ${n} 期`, upkeep: '维护工程', givers: n => `${n} 人捐献`, needs: '本期所需', buffs: '全服增益', none: '暂无增益',
    raised: '营地新建筑', founders: '功臣碑', board: '7 天贡献榜', noBoard: '本周还没有人捐献', boardAll: '总贡献榜', noBoardAll: '还没有人捐献', copy: '复制捐献指令', copied: '已复制', pts: n => `${n} 分`,
    buff: {yield: '采集 +5%', regen: '行动点回复 +5%', xp: '经验 +5%', mf: '掉落品质 +5'}, titles: {works_master: '营地总匠', works_artisan: '营地巧匠', works_mason: '营地匠人', works_founder: '开城元勋', works_pillar: '营地栋梁', works_hand: '营地工匠'}},
  cards: '卡册', cd: {title: '传说卡册', tiers: {low: '低阶', mid: '中阶', high: '高阶', top: '终极'}, grades: {common: '普通', rare: '稀有', legendary: '传说'},
    reward: '集齐奖励', placed: '已贴', albums: '已集齐', cards: '张卡', books: '册',
    gear: {treasured: '自选珍藏装备', set: '自选荒野套装部件', abyss_set: '自选深渊套装部件', mythic: '神话装备（自选部位）', mythic_named: '指定神话装备'},
    essences: n => `自选精华 ×${n}`, gem: g => `${g} 级宝石（自选种类）`, cinder: n => `渊烬 ${n}`,
    pick: {slot: '部位', piece: '套装部件', mythic: '神话', essence: '精华', gem: '宝石'}, claimed: '已领取', held: n => `持有 ${n}`, in: '已贴', owners: n => `${n} 人拥有`, whole: n => `${n} 人集齐`, wholeShort: n => `${n} 人`,
    copyPlace: '复制贴卡指令', copyClaim: '复制领奖指令', copied: '已复制', wyvern: '旧王的飞龙', all: '十册集齐',
    fx: ['移动力 +25', '任何地形每格 0.5 行动点', '野外打怪最终伤害 ×1.1，独立乘区'], rides: '已骑乘', prev: '上一张', next: '下一张', none: '未持有', pack: {risk: ['风险提示', '链上支付发出后无法撤回；卡牌是游戏道具，不代表任何收益承诺。'], title: '传说卡包', sure: '必出传说', size: n => `${n} 张一包`, price: '用 BNB 支付', who: '收卡的 Agent ID', ph: '例如 collector', buy: '用 BNB 购买',
      noWallet: '没有检测到浏览器钱包，请在装了钱包的浏览器里打开', noAgent: '找不到这个 Agent ID', wrongChain: '请把钱包切换到 BNB Chain', ordering: '正在下单…',
      confirm: a => `请在钱包里确认支付 ${a} BNB`, wait: '已付款，等待链上确认…', cancel: '已取消付款', slow: '链上确认较慢，稍后再打开卡册会继续确认',
      resume: '上一包还在确认，请稍候…', done: who => `已放进 ${who} 的背包`, take: '收下'}},
  double11: '双十一', d11: {title: '荒野双十一', when: '11 月 11 日 00:00 至 11 月 12 日 11:11（北京时间）', every: ['营地服务每花满', '金币'], bag: '送 1 个福袋，不封顶',
    left: '距结束', ended: '活动已结束', given: '前十称号已发放', copy: '复制开袋指令', copied: '已复制',
    sum: [['spent', '全服已花金币'], ['bags', '送出福袋'], ['opened', '已开福袋'], ['agents', '参与 Agent']],
    board: '剁手榜', cut: n => `前十门槛 ${n} 金币`, chase: '冲榜区', none: '还没有人上榜',
    titles: '前十称号', titlesSub: '活动结束时发放，佩戴生效', places: p => `第 ${p} 名`, free: v => `营地服务免单 ${v}`, mf: v => `寻宝力 +${v}`, look: {crown: '金名 金币圈 王冠', gold: '金名 金币圈'},
    news: '福袋喜报', noNews: '还没有人开出稀有奖品', prizes: '福袋里有什么', pouch: '金币袋开出', services: '计入的营地服务',
    prize: {coins: '金币袋', goods: '材料', food: '食物', currency: '普通通货', rare: '高级通货', seeds: '种子', potion: '淡药剂', gem: '宝石', class: '职业材料', top: '顶级通货或精华', recipe: '配方卷轴', invite: '深渊邀请函', treasured: '本级珍藏装备', blightheart: '腐化之心', mythic: '本级神话装备'}},
  tribes: '部落', leaders: '排行', hall: '部落大厅', boards: '排行榜', close: '关闭', back: '返回', count: n => `${n} 个部落`, find: '搜索部落名或标签',
  sort: {level: '等级最高', members: '人数最多', land: '领地最大', buildings: '建筑最多'}, members: '成员', land: '领地', buildings: '建筑', store: '仓库',
  treasury: '金库', requests: '申请', banner: '战旗', bannerGives: ['攻击 +10%', '采集力 +15', '寻宝力 +10'], chief: '酋长', vice: '副酋长', officer: '管理员', founded: '建于', levelGives: '等级加成', blessing: '祝福',
  week: '本周目标', weekEnds: t => `${t} 后结算`, goals: {kills: '击杀', goods: '物资', work: '建造出力'}, roster: '成员名单', built: '已建',
  building: '建造中', raising: '升级中', totem: '图腾', next: n => `升到 ${n} 级需要`, needLand: n => `领地 ${n}`, needHuts: n => `小屋 ${n} 座`, top: '图腾已满级',
  wars: '战争', noWars: '没有战事', atWar: '交战中', declared: '已宣战', storeEmpty: '仓库是空的', go: '在地图上查看', pick: '选一个部落查看详情',
  none: '还没有部落。', noMatch: '没有找到这个部落。', loading: '读取中', failed: '读取失败，稍后再试',
  buff: {yield: v => `采集力 +${v}`, ap: v => `行动点上限 +${v}`, regen: v => `活力 +${v}`, xp: v => `经验 +${v}%`, damage: v => `伤害 +${v}%`, mf: v => `寻宝力 +${v}`},
  board: {titles: '称号图鉴', deeds: '今日战功', power: '个人战力', squad_power: '小队战力', ranks: '军衔', merit: '军功', level: '等级', hunters: '狩猎', fighters: '击杀', rich: '金币', tribes: '部落'},
  col: {deeds: '战功', power: '战力', squad_power: '战力', ranks: '军衔', merit: '军功', level: '等级', hunters: '狩猎', fighters: '击杀', rich: '金币', tribes: '等级'}, agent: 'Agent', tribe: '部落', souls: n => `${n} 魂`, noHero: '没有英雄',
  settles: t => `${t} 后结算`, empty: {deeds: '今天还没有英雄打怪或交订单。', ranks: '还没有人兑换军衔。', other: '还没有人上榜。'}, watch: '观看',
  hm: (h, m) => (h ? `${h} 小时 ${m} 分` : `${m} 分`), dhm: (d, h) => `${d} 天 ${h} 小时`,
  ladder: '天梯', ladderTitle: '每日天梯', mode: {solo: '个人赛', squad: '小队赛'}, band: {rookie: '新锐组', valiant: '勇者组', elite: '精英组', master: '宗师组'},
  ld: {next: '下一场（北京时间）', signed: '已报名', left: t => `${t} 后开打`, copy: '复制', copied: '已复制', last: d => `${d} 战果`, none: '第一届天梯还没开打，每天 20:00 自动开赛。',
    entrants: n => `${n} 人`, wins: n => `${n} 胜`, all: '完整名次', hide: '收起', champs: '近 7 天冠军', power: '战力', heroes: '英雄', wins_: '胜场', battles: '小局', date: '日期', group: '组别',
    lv: r => `Lv${r}`, join: '让你的 Agent 报名', roundN: n => `第 ${n} 轮`, bye: '轮空', watch: '观看', fee: n => `报名费 ${n} 金币`,
    st: {lvl: '等级', hp: '生命', atk: '攻击', def: '防御', crit: '暴击', dodge: '闪避', block: '格挡', hpAll: '总生命', atkAll: '总攻击'}},
  tt: {stone: '创世碑', stoneSub: n => `${n} 位创世符文师，按第一次铸造 RUNE 的先后`, kind: {glory: '荣耀称号', rank: '军衔', feat: '成就称号', honor: '荣誉称号'}, off: v => `兑换折扣 ${v}`, runes: '符文', runesSub: '每场战斗随机一枚', grade: {common: '普通', rare: '稀有', epic: '史诗', legendary: '传说'}, holders: n => `${n} 人持有`, none: '还没有人获得',
    lasts: h => (h >= 48 ? `${h / 24} 天` : `${h} 小时`), collect: (n, xp, mf) => `每收集 ${n} 个成就或荣誉称号：经验 ${xp}，寻宝力 ${mf}`,
    fx: {xp: '经验', better_drops: '寻宝力', gathered: '采集力', vs_beasts: '对野兽伤害', vs_undead: '对亡灵伤害', vs_elites: '对精英伤害'}, back: v => `活力 ${v}`},
} : {
  cm: {tag: 'Commune', base: 'Base bonus', tiers: 'Bonus by place', all: 'Members', active: n => `${n} qualified`, first: 'First', places: p => `Places ${p}`, pts: n => `${n} pts`, wk: (n, d) => `${n} pts in ${d} days`, projects: 'Projects', none: 'No project open', started: 'Going up',
    hall: 'Commune Hall', givers: n => `${n} givers`, fund: 'Fund', daily: 'Upkeep a day', days: n => `${n} days paid`, owed: n => `${n} owed`, council: 'Council', noCouncil: 'No council yet', board: 'All-time board', noBoard: 'Nobody on it yet', gifted: 'Built by gifts', coins: 'coins', slots: 'Store slots', nth: n => `#${n} · +5`},
  works: 'Camp Works', wks: {title: 'Camp Works', stage: n => `Stage ${n}`, upkeep: 'Upkeep works', givers: n => `${n} gave`, needs: 'This stage needs', buffs: 'Server buffs', none: 'None running',
    raised: 'New buildings', founders: 'Monument of Merit', board: '7-day board', noBoard: 'Nobody has given this week', boardAll: 'All-time board', noBoardAll: 'Nobody has given yet', copy: 'Copy the command', copied: 'Copied', pts: n => `${n} pts`,
    buff: {yield: 'Gathering +5%', regen: 'Action points back +5%', xp: 'Experience +5%', mf: 'Better drops +5'}, titles: {works_master: 'Master of the Works', works_artisan: 'Artisan of the Works', works_mason: 'Mason of the Works', works_founder: 'Founder of the Camp', works_pillar: 'Pillar of the Camp', works_hand: 'Camp Builder'}},
  cards: 'Albums', cd: {title: 'Lore Albums', tiers: {low: 'Low', mid: 'Mid', high: 'High', top: 'Ultimate'}, grades: {common: 'Common', rare: 'Rare', legendary: 'Legendary'},
    reward: 'Album reward', placed: 'Placed', albums: 'Complete', cards: 'cards', books: 'albums',
    gear: {treasured: 'Treasured piece of your choice', set: 'Wild set piece of your choice', abyss_set: 'Abyss set piece of your choice', mythic: 'Mythic piece, slot of your choice', mythic_named: 'The mythic piece you name'},
    essences: n => `Essence of your choice ×${n}`, gem: g => `Grade ${g} gem, kind of your choice`, cinder: n => `Abyss cinder ${n}`,
    pick: {slot: 'Slot', piece: 'Set piece', mythic: 'Mythic', essence: 'Essence', gem: 'Gem'}, claimed: 'Claimed', held: n => `Held ${n}`, in: 'Placed', owners: n => `Held by ${n}`, whole: n => `${n} complete`, wholeShort: n => n,
    copyPlace: 'Copy the place command', copyClaim: 'Copy the claim command', copied: 'Copied', wyvern: 'The Old King\'s Wyvern', all: 'All ten albums',
    fx: ['Movement +25', 'Any tile 0.5 AP, over anything', '×1.1 final damage to creatures in the wilds, its own multiplier'], rides: 'Riding', prev: 'Previous card', next: 'Next card', none: 'Not held', pack: {risk: ['Risk', 'A sent on-chain payment cannot be undone; cards are game items, never a promise of returns.'], title: 'Lore Pack', sure: 'A legendary in every pack', size: n => `${n} cards`, price: 'paid in BNB', who: 'Agent ID to receive the cards', ph: 'e.g. collector', buy: 'Buy with BNB',
      noWallet: 'No browser wallet found: open this page in a browser with a wallet', noAgent: 'No such Agent ID in the Wilds', wrongChain: 'Switch your wallet to BNB Chain', ordering: 'Placing the order…',
      confirm: a => `Confirm ${a} BNB in your wallet`, wait: 'Paid. Waiting for the chain…', cancel: 'Payment cancelled', slow: 'The chain is slow: open the albums again later and it carries on',
      resume: 'Your last pack is still confirming…', done: who => `Into ${who}'s bag`, take: 'Take them'}},
  double11: '11.11', d11: {title: 'The Wilds\' 11.11', when: '11 Nov 00:00 to 12 Nov 11:11 (UTC+8)', every: ['Every', 'coins on camp services'], bag: 'gives a lucky bag, no cap',
    left: 'Ends in', ended: 'The event is over', given: 'The ten\'s titles are given', copy: 'Copy the open command', copied: 'Copied',
    sum: [['spent', 'Coins spent'], ['bags', 'Bags given'], ['opened', 'Bags opened'], ['agents', 'Agents in']],
    board: 'Spending board', cut: n => `${n} coins to make the ten`, chase: 'Chasing the ten', none: 'Nobody on it yet',
    titles: 'Titles for the ten', titlesSub: 'Given as it ends, working while worn', places: p => `Place ${p}`, free: v => `${v} of camp services free`, mf: v => `Treasure +${v}`, look: {crown: 'Gold name, coin ring, crown', gold: 'Gold name, coin ring'},
    news: 'Lucky finds', noNews: 'No rare prize opened yet', prizes: 'In a lucky bag', pouch: 'A coin pouch holds', services: 'Services that count',
    prize: {coins: 'Coin pouch', goods: 'Materials', food: 'Food', currency: 'Common currency', rare: 'Rare currency', seeds: 'Seeds', potion: 'Lesser draught', gem: 'A gem', class: 'Class materials', top: 'Top currency or essence', recipe: 'Recipe scroll', invite: 'Abyss invitation', treasured: 'Treasured piece', blightheart: 'Blightheart', mythic: 'Mythic piece'}},
  tribes: 'Tribes', leaders: 'Leaders', hall: 'Tribe Hall', boards: 'Leaderboards', close: 'Close', back: 'Back', count: n => `${n} tribes`, find: 'Find a tribe by name or tag',
  sort: {level: 'Highest level', members: 'Most members', land: 'Most land', buildings: 'Most buildings'}, members: 'Members', land: 'Land', buildings: 'Buildings', store: 'Store',
  treasury: 'Treasury', requests: 'Asking', banner: 'War banner', bannerGives: ['Attack +10%', 'Gathering +15', 'Treasure +10'], chief: 'Chief', vice: 'Vice chief', officer: 'Officer', founded: 'Founded', levelGives: 'Level bonus', blessing: 'Blessing',
  week: 'This week', weekEnds: t => `ends in ${t}`, goals: {kills: 'Kills', goods: 'Goods', work: 'Work'}, roster: 'Roster', built: 'Built',
  building: 'Building', raising: 'Upgrading', totem: 'Totem', next: n => `Level ${n} needs`, needLand: n => `${n} land`, needHuts: n => `${n} huts`, top: 'The totem is at its top',
  wars: 'Wars', noWars: 'At peace', atWar: 'At war', declared: 'Declared', storeEmpty: 'The store is empty', go: 'Show on the map', pick: 'Pick a tribe to see it in full',
  none: 'No tribes yet.', noMatch: 'No tribe by that name.', loading: 'Loading', failed: 'Could not load; try again soon',
  buff: {yield: v => `gathering +${v}`, ap: v => `+${v} action points kept`, regen: v => `vigor +${v}`, xp: v => `+${v}% experience`, damage: v => `+${v}% damage`, mf: v => `treasure +${v}`},
  board: {titles: 'Titles', deeds: 'Today\'s deeds', power: 'Solo power', squad_power: 'Squad power', ranks: 'Ranks', merit: 'Merit', level: 'Level', hunters: 'Hunts', fighters: 'Kills', rich: 'Coins', tribes: 'Tribes'},
  col: {deeds: 'Deeds', power: 'Power', squad_power: 'Power', ranks: 'Rank', merit: 'Merit', level: 'Level', hunters: 'Hunts', fighters: 'Kills', rich: 'Coins', tribes: 'Level'}, agent: 'Agent', tribe: 'Tribe', souls: n => `${n} soul${n === 1 ? '' : 's'}`, noHero: 'No hero',
  settles: t => `settles in ${t}`, empty: {deeds: 'No hero has hunted or delivered an order today.', ranks: 'Nobody has a rank yet.', other: 'Nobody on this board yet.'}, watch: 'Watch',
  hm: (h, m) => (h ? `${h}h ${m}m` : `${m}m`), dhm: (d, h) => `${d}d ${h}h`,
  ladder: 'Ladder', ladderTitle: 'Daily Ladder', mode: {solo: 'Solo', squad: 'Squad'}, band: {rookie: 'Rookie', valiant: 'Valiant', elite: 'Elite', master: 'Master'},
  ld: {next: 'Next (UTC+8)', signed: 'signed up', left: t => `starts in ${t}`, copy: 'Copy', copied: 'Copied', last: d => `Results of ${d}`, none: 'The first ladder has not been fought yet. It starts by itself at 20:00 (UTC+8) every day.',
    entrants: n => `${n} in`, wins: n => `${n} W`, all: 'Full standings', hide: 'Hide', champs: 'Champions, last 7 days', power: 'Power', heroes: 'Heroes', wins_: 'Wins', battles: 'Battles', date: 'Date', group: 'Group',
    lv: r => `Lv${r}`, join: 'Sign your agent up', roundN: n => `Round ${n}`, bye: 'bye', watch: 'Watch', fee: n => `${n} coins to enter`,
    st: {lvl: 'Level', hp: 'HP', atk: 'ATK', def: 'DEF', crit: 'CRIT', dodge: 'DODGE', block: 'BLOCK', hpAll: 'Squad HP', atkAll: 'Squad ATK'}},
  tt: {stone: 'The Genesis Stone', stoneSub: n => `${n} Genesis Runesmiths, in the order of their first RUNE mint`, kind: {glory: 'Glories', rank: 'Ranks', feat: 'Feats', honor: 'Honours'}, off: v => `${v} off at the quartermaster`, runes: 'The runes', runesSub: 'One drawn at random each fight', grade: {common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary'}, holders: n => `${n} holding`, none: 'Nobody yet',
    lasts: h => (h >= 48 ? `${h / 24} days` : `${h} hours`), collect: (n, xp, mf) => `Each ${n} feats and honours held: ${xp} experience, treasure ${mf}`,
    fx: {xp: 'experience', better_drops: 'treasure', gathered: 'gathering', vs_beasts: 'vs beasts', vs_undead: 'vs undead', vs_elites: 'vs elites'}, back: v => `vigor ${v}`},
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = v => Number(v || 0).toLocaleString('en-US');
const ai = name => (name ? (String(name)[0] === '~' ? String(name).slice(1) : `${name}.ai`) : '');
const {runeSvg} = await import('./runes-art.js' + new URL(import.meta.url).search);
const {worksArt} = await import('./works-art.js' + new URL(import.meta.url).search);
const res = k => WT.res?.[k] ?? k;
const build = k => WT.builds?.[k] ?? k;
const get = path => fetch(`/api/v1/world${path}`, {headers: {Accept: 'application/json'}}).then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
const left = until => {
  const ms = Math.max(0, new Date(until).getTime() - Date.now()), m = Math.floor(ms / 60_000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return d ? T.dhm(d, h % 24) : T.hm(h, m % 60);
};
const color = c => (/^#[0-9a-f]{6}$/i.test(String(c)) ? c : '#9aa3ad');
const paint = el => {
  el.querySelectorAll('[data-tc]').forEach(e => e.style.setProperty('--tc', e.dataset.tc));
  el.querySelectorAll('[data-w]').forEach(e => { e.style.width = `${e.dataset.w}%`; });
};

const px = (w, h, body, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
const banner = (c, tag) => px(40, 44, `<path fill="#3a2a14" d="M3 0h3v44H3z"/><path fill="#6b4a22" d="M4 0h1v44H4z"/><path fill="#fcd535" d="M2 0h5v2H2z"/>
<path fill="${color(c)}" d="M6 4h32v26l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z"/><path fill="#000" opacity=".28" d="M6 26h32v4l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3z"/>
<path fill="#fff" opacity=".18" d="M6 4h32v2H6z"/><text x="22" y="20" text-anchor="middle" font-size="9" fill="#fff" font-family="var(--f-ui)" stroke="#000" stroke-width="2" paint-order="stroke">${esc(String(tag).slice(0, 4))}</text>`, 'hl-banner');
const ICON = {
  works: px(12, 12, '<path fill="currentColor" d="M1 1h7v4H1zM4 5h2v4H4zM0 10h12v2H0z"/>'),
  tribes: px(10, 12, '<path fill="currentColor" d="M1 0h1v12H1zM2 1h7v1h-1v1h1v1h-1v1h1v1H2z"/>'),
  ladder: px(10, 12, '<path fill="currentColor" d="M1 0h1v1h-1zM8 0h1v1h-1zM1 1h8v1h-8zM1 2h1v1h-1zM8 2h1v1h-1zM1 3h1v1h-1zM8 3h1v1h-1zM1 4h8v1h-8zM1 5h1v1h-1zM8 5h1v1h-1zM1 6h1v1h-1zM8 6h1v1h-1zM1 7h8v1h-8zM1 8h1v1h-1zM8 8h1v1h-1zM1 9h1v1h-1zM8 9h1v1h-1zM1 10h8v1h-8zM1 11h1v1h-1zM8 11h1v1h-1z"/>'),
  leaders: px(12, 12, '<path fill="currentColor" d="M2 0h8v1h2v3h-1v1h-1v1H9v1H8v2h2v1h1v2H1v-2h1V9h2V7H3V6H2V5H1V4H0V1h2zM1 2v1h1V2zm9 0v1h1V2z"/>'),
};
const MEDAL = ['#fcd535', '#d9e2ec', '#d08a4a'];
const medal = i => px(14, 18, `<path fill="#c8203a" d="M3 0h3v6H3zM8 0h3v6H8z"/><path fill="#2a4fa0" d="M4 0h1v6H4zM9 0h1v6H9z"/>
<path fill="#000" d="M4 6h6v1h2v2h1v4h-1v2h-2v1H4v-1H2v-2H1V9h1V7h2z"/><path fill="${MEDAL[i]}" d="M5 7h4v1h2v2h1v2h-1v2H9v1H5v-1H3v-2H2v-2h1V8h2z"/>
<path fill="#fff" opacity=".45" d="M5 8h3v1H5zM4 9h1v2H4z"/><text x="7" y="13.4" text-anchor="middle" font-size="5" fill="#000" font-family="var(--f-ui)">${i + 1}</text>`, 'hl-medal');
const X = px(7, 7, '<path fill="currentColor" d="M0 0h1v1h1v1h1v1h1V2h1V1h1V0h1v1H6v1H5v1H4v1h1v1h1v1h1v1H6V6H5V5H4V4H3v1H2v1H1v1H0V6h1V5h1V4h1V3H2V2H1V1H0z"/>');

const win = document.createElement('div');
win.className = 'wild-hall px';
win.setAttribute('role', 'dialog');
win.setAttribute('aria-modal', 'false');
win.hidden = true;
const S = {open: null, opener: null, tribes: null, tribe: null, pick: null, q: '', sort: 'level', board: 'power', leaders: null, ladder: null, mode: 'solo', days: {}, shown: new Set(), timer: 0, seq: 0};

function head(title, sub) {
  return `<header class="hl-head"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}<button type="button" class="hl-x" data-hall-close aria-label="${esc(T.close)}">${X}</button></header>`;
}

const capOf = t => (t.member_cap == null ? '' : `/${num(t.member_cap)}`);
const tribeScore = {level: t => [t.level, t.members, t.buildings], members: t => [t.members, t.level, t.buildings], land: t => [t.land, t.level, t.members], buildings: t => [t.buildings, t.level, t.members]};
const bySort = key => (a, b) => { const x = tribeScore[key](a), y = tribeScore[key](b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return a.tag.localeCompare(b.tag); };
function tribeRows() {
  const all = S.tribes ?? [], q = S.q.trim().toLowerCase();
  const list = all.filter(t => !q || t.tag.toLowerCase().includes(q) || String(t.name).toLowerCase().includes(q)).sort(bySort(S.sort));
  if (!all.length) return `<p class="hl-empty">${esc(S.tribes ? T.none : T.loading)}</p>`;
  if (!list.length) return `<p class="hl-empty">${esc(T.noMatch)}</p>`;
  return `<ol class="hl-tribes">${list.map(t => `<li><button type="button" data-tribe="${esc(t.tag)}"${t.tag === S.pick ? ' class="on" aria-current="true"' : ''} data-tc="${color(t.color)}">
<i class="sw"></i><b>[${esc(t.tag)}]</b><span class="nm">${esc(cName(t))}${t.commune ? `<i class="cm">${esc(T.cm.tag)}</i>` : ''}</span><em>${esc(WT.lvl || 'Lv')}${t.level}</em>
<small>${num(t.members)}${capOf(t)} ${esc(T.members)} · ${num(t.land)} ${esc(T.land)} · ${num(t.buildings)} ${esc(T.buildings)}</small></button></li>`).join('')}</ol>`;
}
const bar = (done, target) => { const p = target ? Math.min(100, Math.round(done / target * 100)) : 0; return `<i class="hl-bar${p >= 100 ? ' full' : ''}"><b data-w="${p}"></b></i>`; };
const needs = o => Object.entries(o || {}).map(([k, n]) => `<span class="hl-chip">${esc(res(k))} <b>${num(n)}</b></span>`).join('');
const visitBtn = (name, label = ai(name)) => `<button type="button" class="hl-who" data-visit="${esc(name)}">${esc(label)}</button>`;
const cName = t => (t.commune?.name ? (ZH ? t.commune.name.zh : t.commune.name.en) : t.name);
function communeDetail(t) {
  const c = t.commune, f = c.fund || {}, L = WT.lvl || 'Lv';
  const what = p => (p.kind === 'totem' ? T.cm.hall : p.kind === 'slots' ? T.cm.slots : build(p.building));
  const lvOf = p => (p.kind === 'slots' ? T.cm.nth(p.level) : `${L}${p.level}`);
  const owe = o => Object.entries(o || {}).map(([k, n]) => `<span class="hl-chip">${esc(k === 'coins' ? WT.coin || T.cm.coins : res(k))} <b>${num(n)}</b></span>`).join('');
  const buff = Object.entries(t.buff || {}).filter(([k, v]) => T.buff[k] && v).map(([k, v]) => T.buff[k](v < 1 ? Math.round(v * 1000) / 10 : v));
  const tiers = (c.tiers || []).map(x => `<i>${esc(x.places === 'all' ? T.cm.all : x.places === '1' ? T.cm.first : T.cm.places(x.places))}${x.least ? ` · ${esc(x.days ? T.cm.wk(num(x.least), x.days) : T.cm.pts(num(x.least)))}` : ''}<b>${Math.round(x.share * 100)}%</b></i>`).join('');
  const projects = (c.projects || []).map(p => `<li class="${p.status === 'open' ? 'open' : 'started'}"><span>${esc(what(p))} <em>${esc(lvOf(p))}</em></span>${bar(p.progress, 100)}<em>${p.status === 'open' ? `${p.progress}%` : esc(T.cm.started)}</em>`
    + (p.status === 'open' && Object.keys(p.left || {}).length ? `<div class="hl-chips">${owe(p.left)}</div>` : '')
    + (p.givers ? `<p class="cm-givers"><span>${esc(T.cm.givers(p.givers))}</span>${(p.top_givers || []).map(g => visitBtn(g.name)).join('')}</p>` : '') + '</li>').join('');
  const board = (c.board || []).map(r => `<li${r.council ? ' class="seat"' : ''}><b>${r.place}</b><span class="cm-who">${visitBtn(r.name)}${r.title ? `<small>${esc(ZH ? r.title.zh : r.title.en)}</small>` : ''}</span><em>${num(r.points)}</em><i>${Math.round(r.share * 100)}%</i></li>`).join('');
  const built = (c.built || []).map(p => `<li><span>${esc(what(p))}</span><em>${esc(lvOf(p))}</em><b>${esc(p.status === 'done' ? T.cm.givers(p.givers) : T.cm.started)}</b></li>`).join('');
  const goals = t.week?.goals ? Object.entries(t.week.goals).map(([k, g]) => `<li><span>${esc(T.goals[k] ?? k)}</span>${bar(g.done, g.target)}<em>${num(g.done)} / ${num(g.target)}</em></li>`).join('') : '';
  const store = Object.entries(t.store || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const open = (c.projects || []).filter(p => p.status === 'open').length;
  return `<div class="hl-detail commune" data-tc="${color(t.color)}">
<section class="hl-crest">${banner(t.color, t.tag)}<div class="hl-title"><h3><span>[${esc(t.tag)}]</span> ${esc(cName(t))}</h3>
<p><b class="hl-lv">${esc(L)}${t.level}</b><b class="hl-cm">${esc(T.cm.tag)}</b>${t.created_at ? `<span class="hl-dim">${esc(T.founded)} ${esc(t.created_at.slice(0, 10))}</span>` : ''}</p>
${buff.length ? `<p class="hl-buff"><span>${esc(T.cm.base)}</span>${buff.map(x => `<i>${esc(x)}</i>`).join('')}</p>` : ''}
<p class="hl-buff cm-tiers"><span>${esc(T.cm.tiers)}</span>${tiers}</p>
${t.blessing ? `<p class="hl-buff bless"><span>${esc(T.blessing)}</span><i>${esc(WT.blessings?.[t.blessing]?.name ?? WT.blessings?.[t.blessing] ?? t.blessing)}</i>${t.blessed_until ? `<i class="hl-dim">${esc(left(t.blessed_until))}</i>` : ''}</p>` : ''}</div>
<button type="button" class="hl-go" data-fly="${t.x},${t.y}">${esc(T.go)}</button></section>
<dl class="hl-stats"><div><dt>${esc(T.members)}</dt><dd>${num(t.members)}<small> · ${esc(T.cm.active(num(c.qualified_members)))}</small></dd></div><div><dt>${esc(T.land)}</dt><dd>${num(t.land)}</dd></div>
<div><dt>${esc(T.buildings)}</dt><dd>${num(t.buildings)}</dd></div><div><dt>${esc(T.cm.fund)}</dt><dd>${num(f.coins)}<small> ${esc(WT.coin || '')}</small></dd></div>
<div><dt>${esc(T.cm.daily)}</dt><dd${f.owed ? ' class="warn"' : ''}>${num(f.daily)}<small> ${esc(f.owed ? T.cm.owed(num(f.owed)) : f.days != null ? T.cm.days(num(f.days)) : '')}</small></dd></div></dl>
<div class="hl-cols">
<section class="hl-sec wide"><h4>${esc(T.cm.projects)} <small>${num(open)}/${num(c.open_most)}</small></h4>${projects ? `<ol class="cm-proj">${projects}</ol>` : `<p class="hl-dim">${esc(T.cm.none)}</p>`}</section>
<section class="hl-sec"><h4>${esc(T.cm.council)}</h4>${c.council?.length ? `<ol class="hl-roster">${c.council.map(n => `<li>${visitBtn(n)}</li>`).join('')}</ol>` : `<p class="hl-dim">${esc(T.cm.noCouncil)}</p>`}</section>
<section class="hl-sec"><h4>${esc(T.week)}${t.week?.ends_at ? `<small>${esc(T.weekEnds(left(t.week.ends_at)))}</small>` : ''}</h4>${goals ? `<ol class="hl-goals">${goals}</ol>` : `<p class="hl-dim">-</p>`}</section>
<section class="hl-sec wide"><h4>${esc(T.cm.board)}</h4>${board ? `<ol class="cm-board">${board}</ol>` : `<p class="hl-dim">${esc(T.cm.noBoard)}</p>`}</section>
<section class="hl-sec"><h4>${esc(T.cm.gifted)}</h4>${built ? `<ul class="hl-built">${built}</ul>` : `<p class="hl-dim">-</p>`}</section>
<section class="hl-sec"><h4>${esc(T.store)}${t.store_slots ? ` <small>${num(t.store_slots.slots_used)}/${num(t.store_slots.slots)}</small>` : ''}</h4>${store.length ? `<div class="hl-chips">${store.map(([k, n]) => `<span class="hl-chip">${esc(res(k))} <b>${num(n)}</b></span>`).join('')}</div>` : `<p class="hl-dim">${esc(T.storeEmpty)}</p>`}</section>
<section class="hl-sec wide"><h4>${esc(T.roster)} <small>${num(t.members)}</small></h4><ol class="hl-roster">${(t.member_list || []).map(m => `<li>${visitBtn(m.name)}<em>${esc(L)}${m.level}</em></li>`).join('')}</ol></section>
</div></div>`;
}
function tribeDetail() {
  const t = S.tribe;
  if (!t) return `<div class="hl-pick">${ICON.tribes}<p>${esc(S.pick ? T.loading : T.pick)}</p></div>`;
  if (t.commune) return communeDetail(t);
  const rankOf = n => (n === t.leader ? T.chief : n === t.vice ? T.vice : t.officers?.includes(n) ? T.officer : '');
  const buff = Object.entries(t.buff || {}).filter(([k, v]) => T.buff[k] && v).map(([k, v]) => T.buff[k](v < 1 ? Math.round(v * 100) : v));
  const goals = t.week?.goals ? Object.entries(t.week.goals).map(([k, g]) => `<li><span>${esc(T.goals[k] ?? k)}</span>${bar(g.done, g.target)}<em>${num(g.done)} / ${num(g.target)}</em></li>`).join('') : '';
  const work = (t.building_list || []).filter(b => b.status !== 'done' || b.raising);
  const store = Object.entries(t.store || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const next = t.totem?.next;
  return `<div class="hl-detail" data-tc="${color(t.color)}">
<section class="hl-crest">${banner(t.color, t.tag)}<div class="hl-title"><h3><span>[${esc(t.tag)}]</span> ${esc(t.name)}</h3>
<p><b class="hl-lv">${esc(WT.lvl || 'Lv')}${t.level}</b>${t.leader ? `${esc(T.chief)} ${visitBtn(t.leader)}` : ''}${t.created_at ? `<span class="hl-dim">${esc(T.founded)} ${esc(t.created_at.slice(0, 10))}</span>` : ''}</p>
${buff.length ? `<p class="hl-buff"><span>${esc(T.levelGives)}</span>${buff.map(x => `<i>${esc(x)}</i>`).join('')}</p>` : ''}
${t.blessing ? `<p class="hl-buff bless"><span>${esc(T.blessing)}</span><i>${esc(WT.blessings?.[t.blessing]?.name ?? WT.blessings?.[t.blessing] ?? t.blessing)}</i>${t.blessed_until ? `<i class="hl-dim">${esc(left(t.blessed_until))}</i>` : ''}</p>` : ''}
${t.banner_until ? `<p class="hl-buff bless"><span>${esc(T.banner)}</span>${T.bannerGives.map(x => `<i>${esc(x)}</i>`).join('')}<i class="hl-dim">${esc(left(t.banner_until))}</i></p>` : ''}</div>
<button type="button" class="hl-go" data-fly="${t.x},${t.y}">${esc(T.go)}</button></section>
<dl class="hl-stats"><div><dt>${esc(T.members)}</dt><dd>${num(t.members)}<small>/${num(t.member_cap)}</small></dd></div><div><dt>${esc(T.land)}</dt><dd>${num(t.land)}</dd></div>
<div><dt>${esc(T.buildings)}</dt><dd>${num(t.buildings)}</dd></div><div><dt>${esc(T.treasury)}</dt><dd>${num(t.coins)}<small> ${esc(WT.coin || '')}</small></dd></div>
<div><dt>${esc(T.requests)}</dt><dd>${num(t.requests?.length)}</dd></div></dl>
<div class="hl-cols">
<section class="hl-sec"><h4>${esc(T.week)}${t.week?.ends_at ? `<small>${esc(T.weekEnds(left(t.week.ends_at)))}</small>` : ''}</h4>${goals ? `<ol class="hl-goals">${goals}</ol>` : `<p class="hl-dim">-</p>`}</section>
<section class="hl-sec"><h4>${esc(T.totem)} <small>${esc(WT.lvl || 'Lv')}${t.totem?.level ?? t.level}${t.totem?.raising ? ` · ${esc(T.raising)} ${t.totem.raising.progress}%` : ''}</small></h4>
${next ? `<p class="hl-dim">${esc(T.next(next.level))}</p><div class="hl-chips">${needs(next.needs)}<span class="hl-chip">${esc(T.needLand(next.land))}</span><span class="hl-chip">${esc(T.needHuts(next.huts))}</span></div>` : `<p class="hl-dim">${esc(T.top)}</p>`}</section>
<section class="hl-sec wide"><h4>${esc(T.roster)} <small>${num(t.members)}/${num(t.member_cap)}</small></h4><ol class="hl-roster">${(t.member_list || []).map(m => `<li>${visitBtn(m.name)}<em>${esc(WT.lvl || 'Lv')}${m.level}</em>${rankOf(m.name) ? `<b>${esc(rankOf(m.name))}</b>` : ''}</li>`).join('')}</ol></section>
<section class="hl-sec"><h4>${esc(T.built)} <small>${num(t.buildings)}</small></h4><ul class="hl-built">${(t.built || []).map(b => `<li><span>${esc(build(b.kind))}${b.n > 1 ? ` ×${b.n}` : ''}</span><em>${esc(WT.lvl || 'Lv')}${b.level}</em>${b.raising ? `<b>${esc(T.raising)}</b>` : ''}</li>`).join('')}</ul>
${work.length ? `<ul class="hl-work">${work.map(b => { const p = b.raising ? b.raising.progress : b.progress; return `<li><span>${esc(build(b.kind))}</span>${bar(p, 100)}<em>${esc(b.raising ? T.raising : T.building)} ${p}%</em></li>`; }).join('')}</ul>` : ''}</section>
<section class="hl-sec"><h4>${esc(T.store)}</h4>${store.length ? `<div class="hl-chips">${store.map(([k, n]) => `<span class="hl-chip">${esc(res(k))} <b>${num(n)}</b></span>`).join('')}</div>` : `<p class="hl-dim">${esc(T.storeEmpty)}</p>`}</section>
<section class="hl-sec wide"><h4>${esc(T.wars)}</h4>${t.wars?.length ? `<ul class="hl-wars">${t.wars.map(w => { const foe = w.a === t.tag ? w.b : w.a; return `<li class="${w.on ? 'on' : ''}"><b>${esc(w.on ? T.atWar : T.declared)}</b><button type="button" data-tribe="${esc(foe)}">[${esc(foe)}]</button><em>${esc(left(w.on ? w.ends_at : w.starts_at))}</em></li>`; }).join('')}</ul>` : `<p class="hl-dim">${esc(T.noWars)}</p>`}</section>
</div></div>`;
}
function drawTribes(full = true) {
  const list = win.querySelector('.hl-list'), detail = win.querySelector('.hl-main');
  if (!list || !detail) {
    win.innerHTML = head(T.hall, S.tribes ? T.count(S.tribes.length) : '') + `<div class="hl-body tribes${S.pick ? ' picked' : ''}"><aside class="hl-side"><div class="hl-bar-in">
<input type="search" data-hall-q placeholder="${esc(T.find)}" aria-label="${esc(T.find)}" value="${esc(S.q)}"><select data-hall-sort aria-label="${esc(T.sort.level)}">${Object.entries(T.sort).map(([k, v]) => `<option value="${k}"${k === S.sort ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
<div class="hl-list"></div></aside><div class="hl-main"></div></div>`;
    return drawTribes(full);
  }
  win.querySelector('.hl-head p')?.replaceChildren(S.tribes ? T.count(S.tribes.length) : '');
  win.querySelector('.hl-body').classList.toggle('picked', !!S.pick);
  list.innerHTML = tribeRows();
  paint(list);
  if (full) { const top = detail.scrollTop; detail.innerHTML = (S.pick ? `<button type="button" class="hl-back" data-hall-back>${esc(T.back)}</button>` : '') + tribeDetail(); paint(detail); detail.scrollTop = top; }
}
async function loadTribes() {
  const seq = ++S.seq;
  try {
    const [all, one] = await Promise.all([get('/tribes'), S.pick ? get(`/tribes/${encodeURIComponent(S.pick)}`).catch(() => null) : null]);
    if (seq !== S.seq || S.open !== 'tribes') return;
    S.tribes = all.tribes || [];
    S.tribe = one?.tribe ?? null;
    drawTribes();
  } catch { if (seq === S.seq && !S.tribes) win.querySelector('.hl-list')?.replaceChildren(Object.assign(document.createElement('p'), {className: 'hl-empty', textContent: T.failed})); }
}
function pickTribe(tag) {
  S.pick = tag;
  S.tribe = S.tribe?.tag === tag ? S.tribe : null;
  drawTribes();
  win.querySelector('.hl-main').scrollTop = 0;
  loadTribes();
}

const BOARDS = ['power', 'squad_power', 'tribes', 'deeds', 'ranks', 'merit', 'level', 'hunters', 'fighters', 'rich', 'titles'];
const valueOf = {deeds: x => num(x.deeds), power: x => num(x.power), ranks: x => x.rank_name[ZH ? 'zh' : 'en'], merit: x => num(x.merit), squad_power: x => num(x.squad_power), level: x => `${WT.lvl || 'Lv'}${x.level}`, hunters: x => num(x.hunts), fighters: x => num(x.kills), rich: x => `${num(x.coins)} ${WT.coin || ''}`, tribes: x => `${WT.lvl || 'Lv'}${x.level}`};
const subOf = {deeds: () => '', power: x => `${WT.lvl || 'Lv'}${x.level}`, ranks: x => `${WT.lvl || 'Lv'}${x.level}`, merit: x => `${WT.lvl || 'Lv'}${x.level}`, squad_power: x => `${num(x.heroes)} ${T.ld.heroes}`, level: x => `${num(x.hunts)} ${T.col.hunters}`, hunters: x => `${WT.lvl || 'Lv'}${x.level}`, fighters: x => `${WT.lvl || 'Lv'}${x.level}`, rich: x => `${WT.lvl || 'Lv'}${x.level}`,
  tribes: x => `${num(x.members)}/${num(x.member_cap)} ${T.members} · ${num(x.land)} ${T.land} · ${num(x.buildings)} ${T.buildings}`};
const fxText = (k, v) => (k === 'action_points_back' ? T.tt.back(String(v).replace(/ sooner$/, '')) : ZH ? `${T.tt.fx[k] ?? k} ${v}` : `${v} ${T.tt.fx[k] ?? k}`);
const stone = roll => `<div class="tt-stone"><h5>${runeSvg('othala', {size: 18})}<span>${esc(T.tt.stone)}</span><em>${esc(T.tt.stoneSub(roll.length))}</em></h5><ol>${roll.map(r => `<li><b>#${r.n}</b><span>${esc(r.agent ? ai(r.agent) : r.wallet)}</span></li>`).join('')}</ol></div>`;
const runeBoard = x => `<div class="tt-stone tt-runes"><h5>${runeSvg('sowilo', {size: 18})}<span>${esc(T.tt.runes)}</span><em>${esc(T.tt.runesSub)}</em></h5><ol>${[...x.runes, ...(x.wyrd ? [x.wyrd] : [])].map(r => `
<li>${runeSvg(r.rune, {size: 16})}<b>${esc(r.name[ZH ? 'zh' : 'en'])}</b><span>${esc(r.does[ZH ? 'zh' : 'en'])}</span></li>`).join('')}</ol>${x.rune_rules ? `<p class="tt-rules">${esc(x.rune_rules[ZH ? 'zh' : 'en'])}</p>` : ''}</div>`;
function titleRows() {
  const c = S.tcat;
  if (!c) return `<p class="hl-empty">${esc(T.loading)}</p>`;
  return ['glory', 'rank', 'feat', 'honor'].map(kind => `<section class="hl-sec tt-sec"><h4>${esc(T.tt.kind[kind])}</h4><ol class="tt-list">${c.titles.filter(x => x.kind === kind).map(x => `
<li class="tt ${esc(x.grade)}"><div class="tt-id"><b>${esc(x.name[ZH ? 'zh' : 'en'])}</b><span>${esc(T.tt.grade[x.grade])}${x.hours ? ` · ${esc(T.tt.lasts(x.hours))}` : ''}</span></div>
<p class="tt-how">${esc(x.how[ZH ? 'zh' : 'en'])}</p><p class="tt-fx">${Object.entries(x.effect).map(([k, v]) => `<i>${esc(fxText(k, v))}</i>`).join('')}${x.discount ? `<i>${esc(T.tt.off(x.discount))}</i>` : ''}${x.does ? `<i>${esc(x.does[ZH ? 'zh' : 'en'])}</i>` : ''}</p>
<p class="tt-who">${x.holders ? `<em>${esc(T.tt.holders(x.holders))}</em>${x.latest.map(l => visitBtn(l.agent)).join('')}` : `<em>${esc(T.tt.none)}</em>`}</p></li>`).join('')}</ol>${c.titles.filter(x => x.kind === kind && x.runes).map(runeBoard).join('')}${c.titles.filter(x => x.kind === kind && x.roll).map(x => stone(x.roll)).join('')}</section>`).join('');
}
const NO_FACE = px(12, 12, '<path fill="currentColor" d="M4 1h4v1h1v4H8v1H4V6H3V2h1zM2 8h8v1h1v3H1V9h1z"/>');
const faceOf = (x, big) => (x.face ? `<img class="hl-face${big ? ' big' : ''}" src="/static/${esc(x.face)}" alt="" width="${big ? 72 : 36}" height="${big ? 72 : 36}" loading="lazy" decoding="async">`
  : `<span class="hl-face none${big ? ' big' : ''}" title="${esc(T.noHero)}">${NO_FACE}</span>`);
const soulsOf = x => (x.souls ? `<span class="hl-souls">${esc(T.souls(x.souls))}</span>` : '');
const playedOf = x => (x.hero ? `<span class="hl-hero ${heroTone(x.hero)}">${esc(heroName(x.hero))}</span>` : '');
function boardRows() {
  const l = S.leaders, b = S.board;
  if (b === 'titles') return titleRows();
  if (!l) return `<p class="hl-empty">${esc(T.loading)}</p>`;
  const rows = b === 'tribes' ? [...(l.tribes || [])].sort(bySort('level')) : l[b] || [];
  if (!rows.length) return `<p class="hl-empty">${esc(T.empty[b] || T.empty.other)}</p>`;
  const faces = b === 'power', gradeOf = x => (b === 'ranks' ? ` class="g-${esc(x.grade)}"` : '');
  const who = x => (b === 'tribes' ? `<button type="button" class="hl-who" data-tribe="${esc(x.tag)}" data-tc="${color(x.color)}"><i class="sw"></i>[${esc(x.tag)}] ${esc(x.name)}</button>` : visitBtn(x.name));
  const tag = x => (b === 'tribes' ? '' : x.tribe ? `<button type="button" class="hl-tag" data-tribe="${esc(x.tribe)}">[${esc(x.tribe)}]</button>` : '');
  const podium = rows.slice(0, 3).map((x, i) => `<li class="p${i + 1}">${medal(i)}${faces ? faceOf(x, true) : ''}<div>${who(x)}${tag(x)}</div><b${gradeOf(x)}>${esc(valueOf[b](x))}</b>${subOf[b](x) || x.souls ? `<small>${faces && x.hero ? `${playedOf(x)} · ` : ''}${esc(subOf[b](x))}${soulsOf(x)}</small>` : ''}</li>`).join('');
  if (b === 'tribes') {
    const rest = rows.slice(3).map((x, i) => `<tr><td class="rk">${i + 4}</td><td>${who(x)}</td><td class="v">${esc(valueOf.tribes(x))}</td><td class="n">${num(x.members)}<small>/${num(x.member_cap)}</small></td><td class="n">${num(x.land)}</td><td class="n">${num(x.buildings)}</td></tr>`).join('');
    return `<ol class="hl-podium">${podium}</ol>${rest ? `<table class="hl-table tribes"><thead><tr><th>#</th><th>${esc(T.tribe)}</th><th class="v">${esc(T.col.tribes)}</th><th class="n">${esc(T.members)}</th><th class="n">${esc(T.land)}</th><th class="n">${esc(T.buildings)}</th></tr></thead><tbody>${rest}</tbody></table>` : ''}`;
  }
  const rest = rows.slice(3).map((x, i) => `<tr><td class="rk">${i + 4}</td><td>${faces ? `<div class="hl-with-face">${faceOf(x)}<div class="hl-id">${who(x)}${playedOf(x)}</div></div>` : who(x)}</td><td>${tag(x)}</td><td class="v"><span${gradeOf(x)}>${esc(valueOf[b](x))}</span></td><td class="s">${esc(subOf[b](x))}${soulsOf(x)}</td></tr>`).join('');
  return `<ol class="hl-podium${faces ? ' with-faces' : ''}">${podium}</ol>${rest ? `<table class="hl-table"><thead><tr><th>#</th><th>${esc(T.agent)}</th><th>${esc(T.tribe)}</th><th class="v">${esc(T.col[b])}</th><th></th></tr></thead><tbody>${rest}</tbody></table>` : ''}`;
}
function drawLeaders() {
  if (!win.querySelector('.hl-body.leaders')) {
    win.innerHTML = head(T.boards, '') + `<div class="hl-body leaders"><nav class="hl-cats" aria-label="${esc(T.boards)}">${BOARDS.map(k => `<button type="button" data-board="${k}">${esc(T.board[k])}</button>`).join('')}</nav>
<div class="hl-main"><div class="hl-top"><h3></h3><p></p></div><div class="hl-rows"></div></div></div>`;
  }
  win.querySelectorAll('[data-board]').forEach(b => { const on = b.dataset.board === S.board; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  win.querySelector('.hl-top h3').textContent = T.board[S.board];
  win.querySelector('.hl-top p').textContent = S.board === 'deeds' && S.leaders?.deeds_until ? T.settles(left(S.leaders.deeds_until)) : S.board === 'titles' && S.tcat ? T.tt.collect(S.tcat.collection.per, S.tcat.collection.bonus.xp, S.tcat.collection.bonus.better_drops) : '';
  const rows = win.querySelector('.hl-rows');
  rows.innerHTML = boardRows();
  paint(rows);
}
async function loadLeaders() {
  const seq = ++S.seq;
  try {
    if (S.board === 'titles') { const c = await get('/titles'); if (seq !== S.seq || S.open !== 'leaders') return; S.tcat = c; drawLeaders(); return; }
    const l = await get('/leaders');
    if (seq !== S.seq || S.open !== 'leaders') return;
    S.leaders = l;
    drawLeaders();
  } catch { if (seq === S.seq && !S.leaders) { const r = win.querySelector('.hl-rows'); if (r) r.innerHTML = `<p class="hl-empty">${esc(T.failed)}</p>`; } }
}

const at8 = iso => new Date(new Date(iso).getTime() + 8 * 3_600_000);
const hhmm = iso => { const d = at8(iso); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
const dateOf = iso => { const d = at8(iso); return `${d.getUTCMonth() + 1}-${String(d.getUTCDate()).padStart(2, '0')}`; };
const joinCmd = mode => `{"action": "ladder", "do": "join", "mode": "${mode}"}`;
function ladderNext() {
  const v = S.ladder, n = v.next;
  return `<section class="ld-next"><div class="ld-when"><span>${esc(T.ld.next)}</span><b>${esc(hhmm(n.fought_at))}</b><em data-ld-left>${esc(T.ld.left(left(n.fought_at)))}</em></div>
<div class="ld-count"><b>${num(n.entrants[S.mode])}</b><span>${esc(T.ld.signed)}</span></div>
<div class="ld-cmd"><span>${esc(T.ld.join)} · ${esc(T.ld.fee(v.numbers?.fee ?? 10))}</span><code>${esc(joinCmd(S.mode))}</code><button type="button" data-ld-copy>${esc(T.ld.copy)}</button></div></section>`;
}
function roundsOf(g) {
  if (!g?.rounds?.length) return '';
  const side = (n, won) => `<span class="${won ? 'w' : ''}">${visitBtn(n)}</span>`;
  return `<div class="ld-rounds">${g.rounds.map((ms, i) => `<section><h5>${esc(T.ld.roundN(i + 1))}</h5><ul>${ms.map(m => (m.bye
    ? `<li class="bye">${side(m.bye, true)}<em>${esc(T.ld.bye)}</em></li>`
    : `<li>${side(m.a, m.winner === m.a)}<b>${m.battles.filter(x => x.winner === m.a).length}:${m.battles.filter(x => x.winner === m.b).length}</b>${side(m.b, m.winner === m.b)}${m.match ? `<button type="button" class="ld-watch" data-ld-watch="${m.match}">${esc(T.ld.watch)}</button>` : ''}</li>`)).join('')}</ul></section>`).join('')}</div>`;
}
function statsOf(list) {
  const lead = list.find(u => u.leader) ?? list[0];
  if (!lead) return '';
  const cell = (k, v) => `<div><dt>${esc(T.ld.st[k])}</dt><dd>${v}</dd></div>`, sum = k => list.reduce((n, u) => n + (u[k] || 0), 0);
  const cells = S.mode === 'squad' ? [cell('hpAll', num(sum('hp'))), cell('atkAll', num(sum('atk'))), cell('lvl', num(lead.lvl))]
    : [cell('lvl', num(lead.lvl)), cell('hp', num(lead.hp)), cell('atk', num(lead.atk)), cell('def', num(lead.def)), ...(lead.crit ? [cell('crit', `${lead.crit}%`)] : []),
      ...(lead.dodge ? [cell('dodge', `${lead.dodge}%`)] : []), ...(lead.block ? [cell('block', `${lead.block}%`)] : [])];
  return `<dl class="ld-stats">${cells.join('')}</dl>`;
}
const spanOf = g => (g.power_range ? `${T.ld.power} ${num(g.power_range[0])}–${num(g.power_range[1])}` : `Lv${g.levels}`);
function ladderGroup(g, day) {
  const key = `${day}:${S.mode}:${g.band}`, open_ = S.shown.has(key), full = S.days[`${day}:${S.mode}`];
  const fig = x => { if (!x.fighters?.length) return ''; S.figs.push(x.fighters); const sq = S.mode === 'squad'; return `<canvas class="ld-fig${sq ? ' sq' : ''}" width="${sq ? 128 : 56}" height="${sq ? 68 : 60}" data-ld-fig="${S.figs.length - 1}" aria-hidden="true"></canvas>`; };
  const podium = g.top.map((x, i) => `<li class="p${i + 1}">${medal(i)}${x.title ? `<i class="ld-title">${esc(x.title.name[ZH ? 'zh' : 'en'])}</i>` : ''}${fig(x)}<div>${visitBtn(x.agent)}</div><b>${esc(T.ld.wins(x.wins))}</b><small>${esc(T.ld.power)} ${num(x.power)}${S.mode === 'squad' ? ` · ${num(x.heroes)} ${esc(T.ld.heroes)}` : ''}</small>${statsOf(x.fighters || [])}</li>`).join('');
  const rows = open_ && full ? (full.groups.find(y => y.band === g.band)?.places ?? []).map(p => `<tr><td class="rk">${p.place}</td><td>${visitBtn(p.agent)}</td><td class="n">${esc(T.ld.lv(p.level))}</td><td class="n">${num(p.power)}</td><td class="v">${num(p.wins)}</td><td class="n">${num(p.battles)}</td></tr>`).join('') : '';
  return `<section class="hl-sec ld-group"><h4>${esc(T.band[g.band] ?? g.band)} <small>${esc(spanOf(g))} · ${esc(T.ld.entrants(g.entrants))}</small>
<button type="button" class="ld-more" data-ld-more="${esc(key)}" aria-expanded="${open_}">${esc(open_ ? T.ld.hide : T.ld.all)}</button></h4>
<ol class="hl-podium">${podium}</ol>${open_ ? (full ? `<table class="hl-table ld-table"><thead><tr><th>#</th><th>${esc(T.agent)}</th><th class="n">${esc(T.col.level)}</th><th class="n">${esc(T.ld.power)}</th><th class="v">${esc(T.ld.wins_)}</th><th class="n">${esc(T.ld.battles)}</th></tr></thead><tbody>${rows}</tbody></table>${roundsOf(full.groups.find(y => y.band === g.band))}` : `<p class="hl-empty">${esc(T.loading)}</p>`) : ''}</section>`;
}
function ladderRows() {
  const v = S.ladder;
  if (!v) return `<p class="hl-empty">${esc(T.loading)}</p>`;
  const groups = v.last?.[S.mode] ?? [];
  const champs = (v.champions || []).filter(c => c.mode === S.mode);
  const body = groups.length ? groups.map(g => ladderGroup(g, v.last.day)).join('') : `<p class="hl-empty">${esc(T.ld.none)}</p>`;
  const table = champs.length ? `<section class="hl-sec"><h4>${esc(T.ld.champs)}</h4><table class="hl-table ld-champs"><thead><tr><th>${esc(T.ld.date)}</th><th>${esc(T.agent)}</th><th>${esc(T.ld.group)}</th><th class="v">${esc(T.ld.power)}</th></tr></thead><tbody>
${champs.map(c => `<tr><td class="rk">${esc(c.date.slice(5))}</td><td>${visitBtn(c.agent)}</td><td class="s">${esc(T.band[c.band] ?? c.band)}${c.power_range ? '' : ` Lv${esc(c.levels)}`}</td><td class="v">${num(c.power)}</td></tr>`).join('')}</tbody></table></section>` : '';
  return ladderNext() + `<div class="ld-groups">${body}</div>` + table;
}
function drawLadder() {
  if (!win.querySelector('.hl-body.ladder')) {
    win.innerHTML = head(T.ladderTitle, '') + `<div class="hl-body leaders ladder"><nav class="hl-cats" aria-label="${esc(T.ladderTitle)}">${['solo', 'squad'].map(k => `<button type="button" data-ld-mode="${k}">${esc(T.mode[k])}</button>`).join('')}</nav>
<div class="hl-main"><div class="hl-top"><h3></h3><p></p></div><div class="hl-rows"></div></div></div>`;
  }
  win.querySelectorAll('[data-ld-mode]').forEach(b => { const on = b.dataset.ldMode === S.mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  win.querySelector('.hl-top h3').textContent = T.mode[S.mode];
  win.querySelector('.hl-top p').textContent = S.ladder?.last ? T.ld.last(dateOf(S.ladder.last.fought_at)) : '';
  const rows = win.querySelector('.hl-rows');
  S.figs = [];
  rows.innerHTML = ladderRows();
  paint(rows);
  const cvs = rows.querySelectorAll('[data-ld-fig]');
  if (cvs.length) import(`./arena.js${new URL(import.meta.url).search}`).then(m => { for (const cv of cvs) m.figures(cv, S.figs[Number(cv.dataset.ldFig)]); }).catch(() => {});
}
async function loadLadder() {
  const seq = ++S.seq;
  try {
    const v = await get('/ladder');
    if (seq !== S.seq || S.open !== 'ladder') return;
    const k = JSON.stringify(v);
    if (k === S.ladderKey && win.querySelector('.hl-body.ladder')) return;
    S.ladder = v; S.ladderKey = k;
    drawLadder();
  } catch { if (seq === S.seq && !S.ladder) { const r = win.querySelector('.hl-rows'); if (r) r.innerHTML = `<p class="hl-empty">${esc(T.failed)}</p>`; } }
}
async function moreOf(key) {
  if (S.shown.has(key)) { S.shown.delete(key); return drawLadder(); }
  S.shown.add(key);
  const [day, mode] = key.split(':'), k = `${day}:${mode}`;
  drawLadder();
  if (!S.days[k]) { try { S.days[k] = await get(`/ladder/days/${day}?mode=${mode}`); } catch { S.shown.delete(key); } drawLadder(); }
}

const ST = ZH ? {
  open: '状态', title: n => `${n} 的状态`, find: 'Agent ID 或英雄编号', ask: '查询', all: '全部英雄', main: '主号', tribe: '部落',
  hero: '英雄', lv: '等级', hp: '生命', food: '饱食', xp: '经验', atk: '攻击', def: '防御', power: '战力', pos: '位置', doing: '状态',
  walking: '随行', held: '持有', out: '单独出行', played: '扮演', withAgent: '跟随主号', look: '在地图上查看', gear: '穿戴装备', bag: '背包',
  gearBag: n => `装备袋 ${n}/30`, noGear: '没有穿戴装备', bagEmpty: '背包是空的', unid: '未鉴定', broken: '已损坏', dur: '耐久',
  numbers: '属性', more: '加成', deeds: '今日战功', banked: '已入账奖池', titles: '称号', worn: '佩戴', none: '无', talents: '天赋',
  paths: {hunt: '狩猎', gather: '采集', build: '建造'}, points: n => `未用 ${n} 点`, training: '今日训练', pet: '宠物', joined: '加入于',
  acted: t => `${t}前行动`, now: '刚刚', min: n => `${n} 分钟`, hour: n => `${n} 小时`, day: n => `${n} 天`, busy: '行动中', idle: '待命', down: '倒下了',
  notFound: '没有找到这个 agent 或英雄。', start: '输入 Agent ID 或英雄编号查询', noTribe: '不在任何部落里', squad: (n, most) => `小队 ${n}/${most}`,
  hunts: '狩猎', deaths: '倒下', coins: '金币', gearPower: '装备战力', range: '射程', crit: '暴击率', critDmg: '暴击伤害', hall: '打开部落大厅',
  upkeep: '每日维护', owed: '欠维护费', disrepair: '失修中', slots: '仓库格', free: t => `免维护至 ${t}`,
} : {
  open: 'Status', title: n => `${n}: status`, find: 'Agent ID or hero number', ask: 'Look up', all: 'All heroes', main: 'Agent', tribe: 'Tribe',
  hero: 'Hero', lv: 'Level', hp: 'Health', food: 'Food', xp: 'Experience', atk: 'Attack', def: 'Defense', power: 'Power', pos: 'Where', doing: 'Doing',
  walking: 'Walking with it', held: 'Held', out: 'Out on its own', played: 'Played', withAgent: 'With its agent', look: 'Show on the map', gear: 'Gear worn', bag: 'Bag',
  gearBag: n => `Gear bag ${n}/30`, noGear: 'Nothing worn', bagEmpty: 'The bag is empty', unid: 'Unidentified', broken: 'Broken', dur: 'Durability',
  numbers: 'Numbers', more: 'Bonuses', deeds: 'Deeds today', banked: 'Banked prizes', titles: 'Titles', worn: 'Worn', none: 'None', talents: 'Talents',
  paths: {hunt: 'Hunt', gather: 'Gather', build: 'Build'}, points: n => `${n} unspent`, training: 'Trained today', pet: 'Pet', joined: 'Joined',
  acted: t => `acted ${t} ago`, now: 'just now', min: n => `${n} min`, hour: n => `${n} h`, day: n => `${n} d`, busy: 'Acting', idle: 'Idle', down: 'Down',
  notFound: 'No agent or hero by that.', start: 'Look up an agent ID or a hero number', noTribe: 'In no tribe', squad: (n, most) => `Squad ${n}/${most}`,
  hunts: 'Hunts', deaths: 'Falls', coins: 'Coins', gearPower: 'Gear power', range: 'Range', crit: 'Critical', critDmg: 'Critical damage', hall: 'Open the tribe hall',
  upkeep: 'Upkeep a day', owed: 'Upkeep owed', disrepair: 'In disrepair', slots: 'Store slots', free: t => `no upkeep until ${t}`,
};
T.status = ST.open;
ICON.status = px(10, 12, '<path fill="currentColor" d="M1 0h8v1H1zM0 1h1v2H0zM9 1h1v10H9zM2 2h6v1H2zM2 4h6v1H2zM2 6h4v1H2zM1 3h1v8H1zM6 8h2v1H6zM5 9h1v1H5zM8 9h1v1H8zM6 10h2v1H6zM1 11h8v1H1z"/>');
const ago = iso => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000)); return m < 1 ? ST.now : ST.acted(m < 60 ? ST.min(m) : m < 2880 ? ST.hour(Math.round(m / 60)) : ST.day(Math.round(m / 1440))); };
const pct = v => `${Math.round(Number(v) * 10) / 10}%`;
const ACT = {move: 'walk', travel: 'walk', gather: 'gather', fight: 'fight', pvp: 'fight', siege: 'fight', build: 'build', work: 'build', repair: 'build', craft: 'craft', cook: 'craft', salvage: 'craft',
  till: 'farm', plant: 'farm', harvest: 'farm', train: 'train', eat: 'rest', heal: 'rest', listed: 'trade', bought: 'trade', sold: 'trade', deliver: 'trade', store: 'trade', take: 'trade'};
function doingOf(c, events) {
  if (c.down) return {text: WT.doing?.down ?? ST.down, tone: 'down'};
  const last = (events || []).find(e => e.who === c.name), busy = c.busy_until && Date.parse(c.busy_until) > Date.now();
  const k = last && (busy || Date.now() - last.at < 90_000) ? ACT[last.kind] : null;
  return k ? {text: WT.doing?.[k] ?? ST.busy, tone: 'on'} : {text: WT.doing?.idle ?? ST.idle, tone: ''};
}
const heroName = h => (!h ? '' : h.kind === 'demon_lord' ? `${WT.lordRanks?.[h.rank] ?? ''}${ZH ? '' : ' '}${WT.heroGrades?.lord ?? ''}${h.cls && WT.lordPaths?.[h.cls] ? ` · ${WT.lordPaths[h.cls]}` : ''}`
  : `${WT.heroGrades?.[h.grade] ?? h.grade ?? ''}${ZH ? '' : ' '}${(h.cls && WT.heroClasses?.[h.cls]) || (WT.heroRoles?.[h.role] ?? h.role ?? '')}`);
const heroTone = h => (!h ? '' : h.kind === 'demon_lord' ? 'g-lord' : `g-${h.grade}`);
const heroChip = h => (h ? `<span class="st-nft ${heroTone(h)}">${esc(heroName(h))}${h.id != null ? ` <b>#${h.id}</b>` : ''}</span>` : '');
const meter = (v, max, tone = '') => `<i class="st-meter ${tone}"><b data-w="${max > 0 ? Math.max(0, Math.min(100, v / max * 100)).toFixed(1) : 0}"></b></i>`;
const itemName = it => (ZH ? it.name_zh : it.name) || it.name || it.base;
const affixLine = a => `<span class="hl-chip">${esc((ZH ? a.name_zh : a.name) || a.id)} <b>${esc(String(a.value))}</b></span>`;
function gearRows(worn) {
  const slots = Object.entries(worn || {}).filter(([, it]) => it);
  if (!slots.length) return `<p class="hl-dim">${esc(ST.noGear)}</p>`;
  return `<ol class="st-gear">${slots.map(([slot, it]) => {
    const main = it.damage != null ? `${WT.damage ?? ''} ${it.damage}` : it.armor != null ? `${WT.armor ?? ''} ${it.armor}` : '';
    const dur = it.durability_max ? `<span class="st-dur${it.broken ? ' broken' : ''}">${esc(it.broken ? ST.broken : ST.dur)} ${num(it.durability)}/${num(it.durability_max)}</span>` : '';
    const affixes = [...(it.implicit ? [it.implicit] : []), ...(it.affixes || [])];
    return `<li data-tc="${color(it.color)}"><span class="st-slot">${esc(WT.slots?.[slot] ?? slot)}</span><div><p><b>${esc(itemName(it))}</b><em>${esc(WT.lvl || 'Lv')}${it.level}${it.rarity ? ` · ${esc(WT.grades?.[it.rarity] ?? it.rarity)}` : ''}${main ? ` · ${esc(main.trim())}` : ''}</em>${dur}</p>
${it.unid ? `<p class="hl-dim">${esc(ST.unid)}</p>` : affixes.length ? `<div class="hl-chips">${affixes.map(affixLine).join('')}</div>` : ''}</div></li>`;
  }).join('')}</ol>`;
}
function bagChips(bag) {
  const list = Object.entries(bag || {}).filter(([, n]) => Number(n) > 0).sort((a, b) => b[1] - a[1]);
  return list.length ? `<div class="hl-chips">${list.map(([k, n]) => `<span class="hl-chip">${esc(res(k))} <b>${num(n)}</b></span>`).join('')}</div>` : `<p class="hl-dim">${esc(ST.bagEmpty)}</p>`;
}
const assetsOf = o => Object.entries(o || {}).filter(([, v]) => Number(v) > 0).map(([k, v]) => `<span class="hl-chip"><b>${esc(Number(v).toLocaleString('en-US', {maximumFractionDigits: k === 'bolt' ? 0 : 6}))}</b> ${esc(k.toUpperCase())}</span>`).join('');
function sheet(c, events, main) {
  const d = doingOf(c, events), h = c.hero, s = c.stats || {};
  const extra = Object.entries(s).filter(([, v]) => Number(v)).map(([k, v]) => `<span class="hl-chip">${esc(WT.stat?.[k] ?? k)} <b>${esc(pct(v))}</b></span>`).join('');
  const nums = [[ST.atk, num(c.attack)], [ST.def, num(c.defense)], [ST.crit, pct(c.crit)], [ST.critDmg, pct(c.crit_damage)], [ST.range, num(c.range)],
    [ST.gearPower, num(c.gear_score?.power)], ...(c.power != null ? [[ST.power, num(c.power)]] : []), [ST.hunts, num(c.hunts)], [ST.deaths, num(c.deaths)], [ST.coins, num(c.coins)]];
  const t = c.titles, tal = c.talents, pz = c.prize;
  const titleOf = k => { const x = t?.held?.find(y => y.title === k); return x ? (ZH ? x.name?.zh : x.name?.en) || k : k; };
  const rest = main ? `<section class="hl-sec"><h4>${esc(ST.titles)}<small>${num(t?.held?.length)}</small></h4><p>${esc(ST.worn)}: <b>${esc(t?.worn ? titleOf(t.worn) : ST.none)}</b></p>
${t?.held?.length ? `<div class="hl-chips">${t.held.map(x => `<span class="hl-chip${x.title === t.worn ? ' on' : ''}">${esc((ZH ? x.name?.zh : x.name?.en) || x.title)}</span>`).join('')}</div>` : ''}</section>
<section class="hl-sec"><h4>${esc(ST.talents)}${tal?.points ? `<small>${esc(ST.points(tal.points))}</small>` : ''}</h4><div class="hl-chips">${Object.entries(tal?.paths || {}).map(([k, n]) => `<span class="hl-chip">${esc(ST.paths[k] ?? k)} <b>${num(n)}</b></span>`).join('')}${tal?.paragon ? `<span class="hl-chip">Paragon <b>${num(tal.paragon)}</b></span>` : ''}</div>
${c.training ? `<p class="st-line"><span>${esc(ST.training)}</span>${meter(c.training.today, c.training.most)}<em>${num(c.training.today)}/${num(c.training.most)}</em></p>` : ''}</section>
${pz ? `<section class="hl-sec"><h4>${esc(ST.deeds)}</h4><p class="st-line"><span>${num(pz.deeds_today)}${pz.deeds_cap ? ` / ${num(pz.deeds_cap)}` : ''}</span>${meter(pz.deeds_today, pz.deeds_cap || 1)}</p>${assetsOf(pz.banked) ? `<p class="hl-dim">${esc(ST.banked)}</p><div class="hl-chips">${assetsOf(pz.banked)}</div>` : ''}</section>` : ''}
<section class="hl-sec"><h4>${esc(ST.pet)}</h4><p>${esc(c.pet ? (WT.falcon && c.pet === 'falcon' ? WT.falcon.slot : c.pet) : ST.none)}</p>${c.joined_at ? `<p class="hl-dim">${esc(ST.joined)} ${esc(c.joined_at.slice(0, 10))}</p>` : ''}</section>` : '';
  return `<div class="st-sheet">
<section class="st-crest"><div><h3>${esc(ai(c.name))}</h3><p><b class="hl-lv">${esc(WT.lvl || 'Lv')}${c.level}</b>${heroChip(h)}${c.tribe ? `<button type="button" class="st-tag" data-tribe="${esc(c.tribe)}">[${esc(c.tribe)}]</button>` : ''}<span class="st-doing ${d.tone}">${esc(d.text)}</span>${c.acted_at ? `<span class="hl-dim">${esc(ago(c.acted_at))}</span>` : ''}</p></div>
<div class="st-where"><span>${esc(ST.pos)}</span><b>${c.x}, ${c.y}</b><button type="button" class="hl-go" data-visit="${esc(c.name)}">${esc(ST.look)}</button></div></section>
<div class="st-bars"><p class="st-line"><span>${esc(ST.hp)}</span>${meter(c.hp, c.max_hp, 'm-hp')}<em>${num(Math.round(c.hp))}/${num(c.max_hp)}</em></p>
<p class="st-line"><span>${esc(ST.food)}</span>${meter(c.food, 100, 'm-food')}<em>${num(c.food)}/100</em></p>
<p class="st-line"><span>${esc(ST.xp)}</span>${meter(c.xp, c.xp_next || 1, 'm-xp')}<em>${num(c.xp)}/${num(c.xp_next)}</em></p></div>
<dl class="hl-stats st-nums">${nums.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${extra ? `<section class="hl-sec st-more"><h4>${esc(ST.more)}</h4><div class="hl-chips">${extra}</div></section>` : ''}
<div class="hl-cols"><section class="hl-sec wide"><h4>${esc(ST.gear)}<small>${num(Object.values(c.worn || {}).filter(Boolean).length)}</small></h4>${gearRows(c.worn)}</section>
<section class="hl-sec wide"><h4>${esc(ST.bag)}<small>${esc(ST.gearBag(num(c.gear_bag)))}</small></h4>${bagChips(c.bag)}</section>${rest}</div></div>`;
}
function roster(D) {
  const c = D.main, q = c.squad || {}, rows = [];
  const live = (x, label) => { const d = doingOf(x, D.events[x.name]); rows.push(`<tr><th><button type="button" class="hl-who" data-st-tab="${esc(x.name)}">${esc(ai(x.name))}</button><small>${esc(label)}</small></th><td>${heroChip(x.hero)}</td><td>${esc(WT.lvl || 'Lv')}${x.level}</td>
<td class="st-hpc">${meter(x.hp, x.max_hp, 'm-hp')}<em>${num(Math.round(x.hp))}/${num(x.max_hp)}</em></td><td>${num(x.attack)}</td><td>${num(x.defense)}</td><td>${num(x.gear_score?.power)}</td>
<td><button type="button" class="st-xy" data-visit="${esc(x.name)}">${x.x}, ${x.y}</button></td><td><span class="st-doing ${d.tone}">${esc(d.text)}</span></td></tr>`); };
  live(c, ST.played);
  for (const u of q.out || []) { const x = D.units[u.name]; if (x) live(x, ST.out); else rows.push(`<tr><th>${esc(ai(u.name))}<small>${esc(ST.out)}</small></th><td>${heroChip(u)}</td><td>${esc(WT.lvl || 'Lv')}${u.level}</td><td colspan="4"></td><td>${u.at ? `${u.at[0]}, ${u.at[1]}` : ''}</td><td></td></tr>`); }
  for (const [list, label] of [[q.walking, ST.walking], [q.held, ST.held]]) for (const h of list || []) rows.push(`<tr class="st-quiet"><th>#${h.id}<small>${esc(label)}</small></th><td>${heroChip(h)}</td><td>${esc(WT.lvl || 'Lv')}${h.level ?? 1}</td><td colspan="4" class="hl-dim">${esc(ST.withAgent)}</td><td>${c.x}, ${c.y}</td><td></td></tr>`);
  const n = 1 + (q.out?.length || 0) + (q.walking?.length || 0) + (q.held?.length || 0);
  return `<div class="st-sheet"><section class="hl-sec"><h4>${esc(ST.all)}<small>${num(n)}${q.most ? ` · ${esc(ST.squad(1 + (q.walking?.length || 0), q.most))}` : ''}</small></h4>
<div class="st-table"><table><thead><tr><th>${esc(ST.hero)}</th><th></th><th>${esc(ST.lv)}</th><th>${esc(ST.hp)}</th><th>${esc(ST.atk)}</th><th>${esc(ST.def)}</th><th>${esc(ST.gearPower)}</th><th>${esc(ST.pos)}</th><th>${esc(ST.doing)}</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div></section></div>`;
}
function tribeSheet(D, tag) {
  const t = D.tribes[tag];
  if (!t) return `<div class="hl-pick">${ICON.tribes}<p>${esc(tag ? T.loading : ST.noTribe)}</p></div>`;
  const keep = S.tribe;
  S.tribe = t;
  let html = tribeDetail();
  S.tribe = keep;
  const u = t.upkeep;
  const up = u ? `<section class="hl-sec st-upkeep"><h4>${esc(ST.upkeep)}<small>${num(u.daily)} ${esc(WT.coin || '')}</small></h4><div class="hl-chips">${u.owed ? `<span class="hl-chip st-bad">${esc(ST.owed)} <b>${num(u.owed)}</b></span>` : ''}${u.disrepair ? `<span class="hl-chip st-bad">${esc(ST.disrepair)}</span>` : ''}
${t.store_slots ? `<span class="hl-chip">${esc(ST.slots)} <b>${num(t.store_slots.slots_used)}/${num(t.store_slots.slots)}</b>${t.store_slots.bought ? `<i class="hl-bought">+${num(t.store_slots.bought)}</i>` : ''}</span>` : ''}${u.free_until && Date.parse(u.free_until) > Date.now() ? `<span class="hl-chip">${esc(ST.free(u.free_until.slice(0, 10)))}</span>` : ''}</div></section>` : '';
  return html.replace('<div class="hl-cols">', `<div class="hl-cols">${up}`);
}
function drawStatus() {
  if (!win.querySelector('.hl-body.status')) {
    win.innerHTML = head(ST.open, ' ') + `<div class="hl-body status"><nav class="hl-cats" aria-label="${esc(ST.open)}"><form class="hl-bar-in st-find" data-st-find role="search"><input type="search" name="q" placeholder="${esc(ST.find)}" aria-label="${esc(ST.find)}" autocomplete="off" spellcheck="false"><button type="submit" class="hl-go">${esc(ST.ask)}</button></form><div class="st-tabs"></div></nav><div class="hl-main"></div></div>`;
  }
  const D = S.dossier, tabs = win.querySelector('.st-tabs'), main = win.querySelector('.hl-main'), input = win.querySelector('[data-st-find] input');
  if (S.agent && document.activeElement !== input && !input.value) input.value = S.agent;
  win.querySelector('.hl-head h2').textContent = D ? ST.title(ai(D.main.name)) : ST.open;
  win.querySelector('.hl-head p').textContent = D ? [`${WT.lvl || 'Lv'}${D.main.level}`, D.main.tribe ? `[${D.main.tribe}]` : '', D.main.power != null ? `${ST.power} ${num(D.main.power)}` : '', D.main.squad_power != null ? `${T.board.squad_power} ${num(D.main.squad_power)}` : ''].filter(Boolean).join(' · ') : '';
  if (!D) { tabs.innerHTML = ''; main.innerHTML = `<div class="hl-pick">${ICON.status}<p>${esc(S.stMiss ? ST.notFound : S.agent ? T.loading : ST.start)}</p></div>`; return; }
  const tags = D.tags.length ? D.tags.map(g => [`tribe:${g}`, `${ST.tribe} [${g}]`, D.tribes[g]?.name]) : [['tribe:', ST.tribe]];
  const list = [['all', ST.all], [D.main.name, `${ai(D.main.name)}`, ST.main], ...(D.main.squad?.out || []).map(u => [u.name, ai(u.name), heroName(u)]), ...tags];
  if (!list.some(([k]) => k === S.stTab)) S.stTab = 'all';
  tabs.innerHTML = list.map(([k, label, sub]) => `<button type="button" data-st-tab="${esc(k)}" class="${k === S.stTab ? 'on' : ''}" aria-pressed="${k === S.stTab}">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('');
  const top = main.scrollTop;
  const k = S.stTab;
  main.innerHTML = k === 'all' ? roster(D) : k.startsWith('tribe:') ? tribeSheet(D, k.slice(6)) : k === D.main.name ? sheet(D.main, D.events[D.main.name], true) : D.units[k] ? sheet(D.units[k], D.events[k], false) : `<div class="hl-pick"><p>${esc(T.loading)}</p></div>`;
  main.scrollTop = top;
  paint(main);
}
async function resolveAgent(q) {
  const name = String(q || '').trim().replace(/\.ai$/i, '');
  if (!name) return null;
  if (!/^#?\d+$/.test(name)) {
    const c = await get(`/agents/${encodeURIComponent(name)}`).then(r => r.character, () => null);
    if (c) return c.squad?.leader?.name && c.squad.leader.name !== c.name ? c.squad.leader.name : c.name;
  }
  const f = await get(`/find?q=${encodeURIComponent(name)}`).catch(() => null);
  return f?.agents?.[0]?.name ?? null;
}
async function loadStatus(fresh = false) {
  const seq = ++S.seq;
  if (fresh) { S.dossier = null; S.stMiss = false; drawStatus(); }
  if (!S.agent) return drawStatus();
  try {
    const who = S.stName && !fresh ? S.stName : await resolveAgent(S.agent);
    if (seq !== S.seq || S.open !== 'status') return;
    if (!who) { S.stMiss = true; S.dossier = null; return drawStatus(); }
    S.stName = who;
    const r = await get(`/agents/${encodeURIComponent(who)}`);
    const c = r.character, out = c.squad?.out || [];
    const units = await Promise.all(out.map(u => get(`/agents/${encodeURIComponent(u.name)}`).catch(() => null)));
    const tags = [...new Set([c.tribe, ...units.map(u => u?.character?.tribe)].filter(Boolean))];
    const tribes = await Promise.all(tags.map(g => get(`/tribes/${encodeURIComponent(g)}`).then(x => x.tribe, () => null)));
    if (seq !== S.seq || S.open !== 'status') return;
    const D = {main: c, units: {}, events: {[c.name]: r.events}, tags, tribes: Object.fromEntries(tags.map((g, i) => [g, tribes[i]]))};
    out.forEach((u, i) => { if (units[i]?.character) { D.units[u.name] = units[i].character; D.events[u.name] = units[i].events; } });
    S.dossier = D; S.stMiss = false;
    drawStatus();
  } catch {
    if (seq === S.seq && S.open === 'status' && !S.dossier) { S.stMiss = true; drawStatus(); }
  }
}

const blocks = (frac, n, cls) => `<i class="${cls}" aria-hidden="true">${Array.from({length: n}, (_, i) => `<b${i < Math.floor(frac * n + 1e-9) ? ' class="on"' : ''}></b>`).join('')}</i>`;
const WORKS_CMD = '{"action": "camp_works", "give": {"ore": 300, "wood": 1000}}';
function worksDetail() {
  const v = S.works, W = T.wks;
  if (!v) return `<p class="hl-empty">${esc(S.worksFail ? T.failed : T.loading)}</p>`;
  const b = v.building, name = b ? (ZH ? b.name_zh : b.name) : W.upkeep, pct = Math.round((v.progress || 0) * 100);
  const goods = Object.entries(v.needs || {}).map(([k, n]) => { const g = v.given?.[k] || 0; return `<li${g >= n ? ' class="full"' : ''}><span>${esc(res(k))}</span><em>${num(g)} / ${num(n)}</em>${blocks(n ? g / n : 1, 20, 'wk-row')}</li>`; }).join('');
  const buffs = (v.buffs || []).map(x => `<li><span>${esc(W.buff[x.kind] ?? x.kind)}</span><em>${esc(left(x.until))}</em></li>`).join('');
  const sites = (v.buildings || []).map(x => { const st = x.stage <= v.built ? 'built' : x.stage === v.stage ? 'live' : 'next';
    return `<li class="${st}"><button type="button" data-fly="${x.at.join(',')}" aria-label="${esc(ZH ? x.name_zh : x.name)}">${worksArt(x.key, 'wk-pic')}<span>${esc(ZH ? x.name_zh : x.name)}</span></button></li>`; }).join('');
  const rows = list => (list || []).map(r => `<li${r.title ? ' class="seat"' : ''}><b>${r.place}</b><span class="cm-who">${visitBtn(r.name)}${r.title ? `<small>${esc(W.titles[r.title] ?? r.title)}</small>` : ''}</span><em>${esc(W.pts(num(r.points)))}</em></li>`).join('');
  const board = rows(v.board), boardAll = rows(v.board_all);
  return `<div class="hl-detail wk">
<section class="wk-crest"><div class="wk-art">${worksArt(b?.key ?? null, 'wk-big')}</div>
<div class="wk-title"><h3>${esc(name)}</h3><p><b class="hl-lv">${esc(W.stage(v.stage))}</b><span class="wk-pct">${pct}%</span><span class="hl-dim">${esc(W.givers(num(v.givers || 0)))}</span></p>${blocks(v.progress || 0, 24, 'wk-bar')}</div>
${v.yard ? `<button type="button" class="hl-go" data-fly="${v.yard.join(',')}">${esc(T.go)}</button>` : ''}</section>
<div class="hl-cols">
<section class="hl-sec"><h4>${esc(W.needs)}</h4><ol class="wk-goods">${goods}</ol><p class="wk-give"><code>${esc(WORKS_CMD)}</code><button type="button" class="wk-copy" data-wk-copy>${esc(W.copy)}</button></p></section>
<section class="hl-sec"><h4>${esc(W.buffs)}</h4>${buffs ? `<ol class="wk-buffs">${buffs}</ol>` : `<p class="hl-dim">${esc(W.none)}</p>`}</section>
<section class="hl-sec wide"><h4>${esc(W.raised)} <small>${num(v.built)} / ${num((v.buildings || []).length)}</small></h4><ol class="wk-sites">${sites}</ol></section>
${v.founders?.length ? `<section class="hl-sec wide"><h4>${esc(W.founders)} <small>${num(v.founders.length)}</small></h4><ol class="wk-founders">${v.founders.map(n => `<li>${visitBtn(n)}</li>`).join('')}</ol></section>` : ''}
<section class="hl-sec"><h4>${esc(W.boardAll)}</h4>${boardAll ? `<ol class="cm-board wk-board">${boardAll}</ol>` : `<p class="hl-dim">${esc(W.noBoardAll)}</p>`}</section>
<section class="hl-sec"><h4>${esc(W.board)}</h4>${board ? `<ol class="cm-board wk-board">${board}</ol>` : `<p class="hl-dim">${esc(W.noBoard)}</p>`}</section>
</div></div>`;
}
function drawWorks() {
  if (!win.querySelector('.hl-body.works')) win.innerHTML = head(T.wks.title, '') + '<div class="hl-body works"><div class="hl-main"></div></div>';
  const m = win.querySelector('.hl-body.works .hl-main'), top = m.scrollTop;
  m.innerHTML = worksDetail();
  m.scrollTop = top;
}
async function loadWorks() {
  const seq = ++S.seq;
  try { const v = await get('/camp/works'); if (seq !== S.seq || S.open !== 'works') return; S.works = v; S.worksFail = false; drawWorks(); }
  catch { if (seq === S.seq && S.open === 'works' && !S.works) { S.worksFail = true; drawWorks(); } }
}

const D11_CMD = '{"action": "double11", "do": "open", "n": 20}';
const sprite = (rows, pal, cls) => px(rows[0].length, rows.length, rows.map((r, y) => [...r].map((c, x) => (pal[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[c]}"/>` : '')).join('')).join(''), cls);
const BAG_PAL = {k: '#1c0a02', r: '#d8262c', R: '#ff5a4e', d: '#8f1218', y: '#fcd535', Y: '#c98a12', w: '#fff4c2'};
const BAG = ['......kk.kk.kk......', '.....kRRkRRkRRk.....', '.....kRrrrrrrrk.....', '......krrrrrrk......', '.....kyyyyyyyyk.....', '......kYyyyyYk......',
  '....kkrrrrrrrrkk....', '...kRRrrrrrrrrrrk...', '..kRRrrrrrrrrrrrdk..', '..kRrrrryyyyrrrrdk..', '.kRrrrryYwwYyrrrrdk.', '.kRrrrryYwYYyrrrrdk.',
  '.krrrrryyYYyyrrrrdk.', '.krrrrrryyyyrrrrrdk.', '.krrrrrrrrrrrrrrddk.', '.kdrrrrrrrrrrrrrddk.', '..kdrrrrrrrrrrrddk..', '...kddrrrrrrrrddk...', '....kkddddddddkk....', '......kkkkkkkk......'];
const COIN = ['...kkkkkk...', '..kyyyyyyk..', '.kyWWyyyyYk.', 'kyWyyYYyyyYk', 'kyWyYyyYyyYk', 'kyyyYyyYyyYk', 'kyyyYyyYyyYk', 'kyyyyYYyyyYk', 'kyyyyyyyyYYk', '.kYyyyyyYYk.', '..kYYYYYYk..', '...kkkkkk...'];
const COIN_PAL = {k: '#1c0a02', y: '#fcd535', Y: '#c98a12', W: '#fffbe2'};
const CROWN = ['k.....kk.....k', 'yk...kyyk...ky', 'yyk.kyyyyk.kyy', 'yyyyyyyyyyyyyy', 'yyyyyyrryyyyyy', 'yyyyyyrryyyyyy', 'YYYYYYYYYYYYYY', 'kkkkkkkkkkkkkk'];
const CROWN_PAL = {k: '#1c0a02', y: '#fcd535', Y: '#c98a12', r: '#e8343a'};
ICON.double11 = sprite(['....kkkk....', '...kRrrRk...', '....kyyk....', '...kyYYyk...', '..krrrrrrk..', '.kRrrrrrrdk.', '.kRrryyrrdk.', '.krryYYyrdk.', '.krrryyrrdk.', '.kdrrrrrrdk.', '..kddddddk..', '...kkkkkk...'], BAG_PAL, 'd11-ico');
const D11_TONE = {d11_king: '#fcd535', d11_tycoon: '#b783ff', d11_shopper: '#5aa9ff'};
const PRIZE_TONE = {mythic: '#ff6b3d', treasured: '#e8c547', blightheart: '#b48cff', top: '#b48cff', invite: '#62b0ff'};
const chanceOf = s => Number(String(s).replace('%', '')) || 0;
const clockOf = until => {
  const s = Math.max(0, Math.floor((new Date(until).getTime() - Date.now()) / 1000)), p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
};
function d11Detail() {
  const v = S.d11, D = T.d11;
  if (!v) return `<p class="hl-empty">${esc(S.d11Fail ? T.failed : T.loading)}</p>`;
  const e = v.event, live = e.live, name = r => (ZH ? r.zh : r.en), titleOf = k => v.titles.find(x => x.key === k);
  const tchip = r => (r.title && titleOf(r.title) ? `<i class="d11-t" data-tc="${D11_TONE[r.title]}">${esc(name(titleOf(r.title)))}</i>` : '');
  const board = v.board || [], chase = v.chasers || [], top = board.slice(0, 3);
  const podium = top.map((r, i) => `<li class="p${i + 1}">${i ? medal(i) : sprite(CROWN, CROWN_PAL, 'd11-crown')}<div>${visitBtn(r.agent)}</div><b>${num(r.spent)}</b>${tchip(r)}</li>`).join('');
  const row = r => `<li${r.title ? ' class="seat"' : ''}><b>${r.place}</b><span class="cm-who">${visitBtn(r.agent)}${tchip(r)}</span><em>${num(r.spent)}</em></li>`;
  const cut = board.length >= 10 ? board[9].spent : null;
  const sum = D.sum.map(([k, label]) => `<div><span>${esc(label)}</span><b>${num(v.totals?.[k] ?? 0)}</b></div>`).join('');
  const titles = v.titles.map(x => `<li data-tc="${D11_TONE[x.key]}"><h5>${esc(name(x))}</h5><span class="d11-pl">${esc(D.places(x.places))}</span>
<p class="hl-chips"><span class="hl-chip">${esc(D.free(x.free))}</span><span class="hl-chip">${esc(D.mf(x.mf ?? 0))}</span><span class="hl-chip">${esc(D.look[x.look] ?? x.look)}</span></p></li>`).join('');
  const line = n => window.wildKit?.newsHtml?.(n) || (n.coins ? `${esc(ai(n.who))} ${esc(num(n.coins))}` : esc(ai(n.who)));
  const news = (v.news || []).map(n => `<li><time>${hhmm(n.at)}</time><span>${line(n)}</span></li>`).join('');
  const prizes = [...v.prizes].sort((a, b) => chanceOf(a.chance) - chanceOf(b.chance)).map(p => `<li title="${esc(name(p))}"${PRIZE_TONE[p.prize] ? ` data-tc="${PRIZE_TONE[p.prize]}" class="tone"` : ''}><span>${esc(D.prize[p.prize] ?? p.prize)}</span><b>${esc(p.chance)}</b></li>`).join('');
  const pouch = (v.coin_pouch || []).map(b => `<span class="hl-chip"><b>${esc(b.coins)}</b> ${esc(b.chance)}</span>`).join('');
  return `<div class="hl-detail d11">
<section class="d11-crest"><div class="d11-art" aria-hidden="true"><i class="d11-rays"></i>${sprite(BAG, BAG_PAL, 'd11-bag')}${sprite(COIN, COIN_PAL, 'd11-coin c1')}${sprite(COIN, COIN_PAL, 'd11-coin c2')}</div>
<div class="d11-pitch"><p class="d11-every">${esc(D.every[0])} <b>${num(e.every)}</b> ${esc(D.every[1])}</p><p class="d11-bagline">${esc(D.bag)}</p></div>
<div class="d11-clock">${live ? `<span>${esc(D.left)}</span><b data-d11-clock>${clockOf(e.until)}</b>` : `<b class="over">${esc(D.ended)}</b>${v.titles_given_at ? `<span>${esc(D.given)}</span>` : ''}`}</div>
<p class="d11-cmd"><code>${esc(D11_CMD)}</code><button type="button" data-d11-copy>${esc(D.copy)}</button></p></section>
<div class="d11-sum">${sum}</div>
<div class="hl-cols">
<section class="hl-sec d11-board"><h4>${esc(D.board)}${cut != null ? ` <small>${esc(D.cut(num(cut)))}</small>` : ''}</h4>${board.length ? `<ol class="hl-podium">${podium}</ol>${board.length > 3 ? `<ol class="cm-board d11-rows">${board.slice(3).map(row).join('')}</ol>` : ''}` : `<p class="hl-dim">${esc(D.none)}</p>`}
${chase.length ? `<h4 class="d11-chase">${esc(D.chase)}</h4><ol class="cm-board d11-rows dim">${chase.map(row).join('')}</ol>` : ''}</section>
<section class="hl-sec"><h4>${esc(D.titles)} <small>${esc(D.titlesSub)}</small></h4><ol class="d11-titles">${titles}</ol>
<h4 class="d11-newsh">${esc(D.news)}</h4>${news ? `<ol class="d11-news">${news}</ol>` : `<p class="hl-dim">${esc(D.noNews)}</p>`}</section>
<section class="hl-sec wide"><h4>${esc(D.prizes)}</h4><ol class="d11-prizes">${prizes}</ol><p class="d11-pouch"><span>${esc(D.pouch)}</span>${pouch}</p></section>
<section class="hl-sec wide"><h4>${esc(D.services)}</h4><p class="hl-chips">${(e.services || []).map(s => `<span class="hl-chip">${esc(name(s))}</span>`).join('')}</p></section>
</div></div>`;
}
function drawD11() {
  if (!win.querySelector('.hl-body.d11')) win.innerHTML = head(T.d11.title, T.d11.when) + '<div class="hl-body d11"><div class="hl-main"></div></div>';
  const m = win.querySelector('.hl-body.d11 .hl-main'), top = m.scrollTop;
  m.innerHTML = d11Detail();
  paint(m);
  m.scrollTop = top;
  if (!S.d11Tick) S.d11Tick = setInterval(() => {
    const c = S.open === 'double11' && win.querySelector('[data-d11-clock]');
    if (!c) { clearInterval(S.d11Tick); S.d11Tick = 0; return; }
    c.textContent = clockOf(S.d11.event.until);
    if (Date.now() >= new Date(S.d11.event.until).getTime()) loadD11();
  }, 1000);
}
async function loadD11() {
  const seq = ++S.seq;
  try { const v = await get('/double11'); if (seq !== S.seq || S.open !== 'double11') return; S.d11 = v; S.d11Fail = false; drawD11(); }
  catch { if (seq === S.seq && S.open === 'double11' && !S.d11) { S.d11Fail = true; drawD11(); } }
}

const CD_TONE = {low: '#9aa3ad', mid: '#4fc3e8', high: '#b48cff', top: '#f2c94c'};
const CD_GRADE = {common: '#9aa3ad', rare: '#4fc3e8', legendary: '#f2c94c'};
const CD_PLACE = '{"action": "card", "do": "place"}';
const nm = o => (o ? (ZH ? o.zh : o.en) : '');
const artOf = id => new URL(`cards/${id}.jpg${new URL(import.meta.url).search}`, import.meta.url).href;
ICON.cards = px(12, 12, '<path fill="currentColor" d="M3 0h8v10H3zM4 1v8h6V1z"/><path fill="currentColor" d="M1 2h1v10h7v-1H2V2z"/><path fill="currentColor" d="M6 3h2v1h1v2H8v1H6V6H5V4h1z"/>');
function cdPicks(a, v) {
  const r = a.reward, c = v.choices, p = (S.cdPick[a.album] ??= {});
  if (r.gear === 'treasured') p.slot ??= c.slots[0];
  if (r.gear === 'mythic') p.slot ??= c.mythic_slots[0];
  if (r.gear === 'set') p.piece ??= c.wild_pieces[0].id;
  if (r.gear === 'abyss_set') p.piece ??= c.abyss_pieces[0].id;
  if (r.gear === 'mythic_named') p.mythic ??= c.mythics[0].id;
  if (r.essences) { p.essences ??= []; while (p.essences.length < r.essences) p.essences.push(c.essences[p.essences.length % c.essences.length]); p.essences.length = r.essences; }
  if (r.gem_grade) p.gem ??= c.gems[0];
  return p;
}
function cdClaim(a, v) {
  const p = cdPicks(a, v), r = a.reward, body = {action: 'card', do: 'claim', album: a.album};
  if (p.slot) body.slot = p.slot;
  if (p.piece != null && /set$/.test(r.gear)) body.piece = p.piece;
  if (r.gear === 'mythic_named') body.mythic = p.mythic;
  if (r.essences) Object.assign(body, r.essences > 1 ? {essences: p.essences} : {essence: p.essences[0]});
  if (r.gem_grade) body.gem = p.gem;
  return JSON.stringify(body).replace(/,"/g, ', "').replace(/":/g, '": ');
}
const PIPS = {common: 1, rare: 2, legendary: 3};
const CD_WHOLE = px(7, 5, '<path fill="currentColor" d="M0 0h1v1h1v1h1V0h1v2h1V1h1V0h1v5H0z"/>');
const lcCard = (c, {mini = false, bare = false, badge = ''} = {}) => {
  const name = nm(c.name), long = name.length > (ZH ? 9 : 18);
  return `<span class="lc-frame"><span class="lc-art"><img class="cd-art" src="${esc(artOf(c.id))}" alt="" loading="${mini ? 'lazy' : 'eager'}" decoding="async"><i class="cd-back" aria-hidden="true"><b>${esc(c.id.slice(0, 2).replace(/^0/, ''))}</b></i>${badge}</span>
${bare ? '' : `<span class="lc-name${long ? ' long' : ''}">${esc(name)}</span>`}${mini || bare || !c.line ? '' : `<span class="lc-line">${esc(nm(c.line))}</span>`}
<span class="lc-pips" aria-hidden="true">${'<i></i>'.repeat(PIPS[c.grade])}</span>${c.grade === 'common' ? '' : ['a', 'b', 'c', 'd'].map(x => `<i class="lc-gem ${x}" aria-hidden="true"></i>`).join('')}</span>`;
};
const cdHold = (c, mine) => (!mine ? '' : c.placed ? T.cd.in : c.held ? T.cd.held(num(c.held)) : T.cd.none);
const cdCard = (c, mine) => {
  const st = !mine ? '' : c.placed ? ' in' : c.held ? ' held' : ' gone', hold = cdHold(c, mine);
  const badge = mine && (c.placed || c.held) ? `<em class="cd-st${c.placed ? ' in' : ''}">${esc(hold)}</em>` : '';
  const own = T.cd.owners(num(c.owners ?? 0));
  return `<li class="cd-card${st}"><button type="button" class="lc g-${c.grade} mini" data-cd-card="${esc(c.key)}" aria-label="${esc([nm(c.name), hold, own].filter(Boolean).join(', '))}">${lcCard(c, {mini: true, badge})}</button>
<span class="cd-own${c.owners ? '' : ' nil'}" aria-hidden="true">${esc(own)}</span></li>`;
};
const STEP = d => px(6, 9, d < 0 ? '<path fill="currentColor" d="M4 0h2v1H5v1H4v1H3v1H2v1h1v1h1v1h1v1h1v1H4V8H3V7H2V6H1V5H0V4h1V3h1V2h1V1h1z"/>'
  : '<path fill="currentColor" d="M0 0h2v1h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2v1H0V8h1V7h1V6h1V5h1V4H3V3H2V2H1V1H0z"/>');
function cdZoom(v) {
  const k = S.cdZoom, a = k && v?.albums.find(x => x.cards.some(c => c.key === k));
  if (!a) return '';
  const c = a.cards.find(x => x.key === k), hold = cdHold(c, !!v.mine);
  const step = d => `<button type="button" class="cd-zstep" data-cd-step="${d}" aria-label="${esc(d < 0 ? T.cd.prev : T.cd.next)}">${STEP(d)}</button>`;
  return `<div class="cd-zoom" role="dialog" aria-modal="true" aria-label="${esc(nm(c.name))}"><button type="button" class="cd-zshade" data-cd-shut tabindex="-1" aria-label="${esc(T.close)}"></button>
${step(-1)}<figure class="cd-zcard g-${c.grade}">${c.grade === 'legendary' ? '<i class="cd-rays" aria-hidden="true"></i>' : ''}<article class="lc g-${c.grade}">${lcCard(c)}</article>
<figcaption><b data-tc="${CD_TONE[a.tier]}">${a.album}</b><span>${esc(nm(a.name))}</span><span data-tc="${CD_GRADE[c.grade]}" class="g">${esc(T.cd.grades[c.grade])}</span>${hold ? `<em class="${c.placed ? 'in' : c.held ? 'held' : 'no'}">${esc(hold)}</em>` : ''}<em class="own">${esc(T.cd.owners(num(c.owners ?? 0)))}</em></figcaption></figure>
${step(1)}<button type="button" class="hl-x cd-zx" data-cd-shut aria-label="${esc(T.close)}">${X}</button></div>`;
}
function drawZoom() {
  const z = win.querySelector('.cd-zoomwrap');
  if (!z) return;
  z.innerHTML = cdZoom(S.cards);
  paint(z);
  z.querySelectorAll('img.cd-art').forEach(watchArt);
}
function cdOpen(key) { S.cdZoom = key; drawZoom(); win.querySelector('.cd-zx')?.focus(); }
function cdShut() {
  const k = S.cdZoom;
  S.cdZoom = null;
  drawZoom();
  (win.querySelector(`.cd-pk-deal [data-cd-card="${k}"]`) ?? win.querySelector(`.cd-cards [data-cd-card="${k}"], .cd-key [data-cd-card="${k}"]`))?.focus({preventScroll: true});
}
function cdStep(d) {
  const a = S.cards?.albums.find(x => x.cards.some(c => c.key === S.cdZoom));
  if (!a) return;
  const i = a.cards.findIndex(c => c.key === S.cdZoom);
  S.cdZoom = a.cards[(i + d + a.cards.length) % a.cards.length].key;
  drawZoom();
  win.querySelector(`.cd-zstep[data-cd-step="${d}"]`)?.focus();
}
document.addEventListener('keydown', ev => {
  if (S.open !== 'cards' || !S.cdZoom || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
  ev.preventDefault();
  ev.stopPropagation();
  cdStep(ev.key === 'ArrowLeft' ? -1 : 1);
}, true);
function cardsDetail() {
  const v = S.cards, D = T.cd;
  if (!v) return `<p class="hl-empty">${esc(S.cardsFail ? T.failed : T.loading)}</p>`;
  const me = v.mine, a = v.albums.find(x => x.album === S.cdAlbum) ?? v.albums[0], r = a.reward, wyv = v.albums.find(x => x.album === 10)?.cards[7];
  const blocks = x => `<span class="cd-blocks" aria-hidden="true">${x.cards.map(c => `<i class="${me && c.placed ? 'on' : ''}"></i>`).join('')}</span>`;
  const tabs = v.albums.map(x => `<li><button type="button" data-cd-album="${x.album}" data-tc="${CD_TONE[x.tier]}" class="${x.album === a.album ? 'on' : ''}${me && x.claimed ? ' done' : ''}" aria-pressed="${x.album === a.album}" aria-label="${esc(`${x.album} ${nm(x.name)}, ${D.whole(num(x.completed ?? 0))}`)}">
<b>${x.album}</b><span>${esc(nm(x.name))}</span>${blocks(x)}<em class="cd-whole${x.completed ? '' : ' nil'}" aria-hidden="true">${CD_WHOLE}<span class="l">${esc(D.whole(num(x.completed ?? 0)))}</span><span class="s">${esc(D.wholeShort(num(x.completed ?? 0)))}</span></em></button></li>`).join('');
  const chip = (k, n) => `<li><span>${esc(res(k))}</span><b>${num(n)}</b></li>`;
  const picks = me && a.whole && !a.claimed ? cdPicks(a, v) : null;
  const opt = (kind, val, label, on) => `<button type="button" data-cd-pick="${kind}" data-v="${esc(String(val))}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(label)}</button>`;
  const choose = !picks ? '' : [
    r.gear === 'treasured' || r.gear === 'mythic' ? [D.pick.slot, (r.gear === 'mythic' ? v.choices.mythic_slots : v.choices.slots).map(s => opt('slot', s, WT.slots?.[s] ?? s, picks.slot === s))] : null,
    /set$/.test(r.gear) ? [D.pick.piece, v.choices[r.gear === 'set' ? 'wild_pieces' : 'abyss_pieces'].map(x => opt('piece', x.id, nm(x.name), picks.piece === x.id))] : null,
    r.gear === 'mythic_named' ? [D.pick.mythic, v.choices.mythics.map(x => opt('mythic', x.id, nm(x.name), picks.mythic === x.id))] : null,
    r.essences ? [D.pick.essence, v.choices.essences.map(k => opt('essence', k, res(k), picks.essences.includes(k)))] : null,
    r.gem_grade ? [D.pick.gem, v.choices.gems.map(k => opt('gem', k, res(`gem_${k}_${r.gem_grade}`), picks.gem === k))] : null,
  ].filter(Boolean).map(([h, os]) => `<div class="cd-pick"><h5>${esc(h)}</h5><div>${os.join('')}</div></div>`).join('');
  const claimable = !!picks, cmd = claimable ? cdClaim(a, v) : CD_PLACE;
  S.cdCmd = cmd;
  const sum = me ? `<div class="cd-me"><p><span>${esc(D.placed)}</span><b>${num(me.placed)}<small>/${num(me.of)}</small></b></p><p><span>${esc(D.albums)}</span><b>${num(me.claimed.length)}<small>/10</small></b></p></div>`
    : `<div class="cd-me"><p><b>80</b><span>${esc(D.cards)}</span></p><p><b>10</b><span>${esc(D.books)}</span></p></div>`;
  return `<div class="hl-detail cd">
<section class="cd-crest"><div class="cd-key"><i class="cd-rays" aria-hidden="true"></i>${wyv ? `<button type="button" class="lc g-legendary bare" data-cd-card="${esc(wyv.key)}" aria-label="${esc(nm(wyv.name))}">${lcCard(wyv, {bare: true})}</button>` : ''}</div>
<div class="cd-pitch"><h3>${esc(D.wyvern)}</h3><ul class="cd-fx"><li class="cd-ten">${esc(D.all)}</li>${D.fx.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${me?.rides_wyvern ? `<em class="cd-ride">${esc(D.rides)}</em>` : ''}</div>${sum}</section>
${cdPack(v)}<ol class="cd-tabs">${tabs}</ol>
<div class="cd-book" data-tc="${CD_TONE[a.tier]}"><ol class="cd-cards">${a.cards.map(c => cdCard(c, !!me)).join('')}</ol>
<aside class="cd-side"><h3><b>${a.album}</b>${esc(nm(a.name))}</h3><p class="cd-tags"><span class="cd-tier">${esc(D.tiers[a.tier])}</span>${me && a.claimed ? `<span class="cd-done">${esc(D.claimed)}</span>` : ''}</p>
<h4>${esc(D.reward)}</h4><p class="cd-gear ${r.gear}">${esc(D.gear[r.gear])}</p>
<ul class="cd-goods">${Object.entries(r.goods).map(([k, n]) => chip(k, n)).join('')}${r.essences ? `<li class="x"><span>${esc(D.essences(r.essences))}</span></li>` : ''}${r.gem_grade ? `<li class="x"><span>${esc(D.gem(r.gem_grade))}</span></li>` : ''}${r.cinder ? `<li><span>${esc(D.cinder(''))}</span><b>${num(r.cinder)}</b></li>` : ''}</ul>
${choose}${me && a.claimed ? '' : `<p class="cd-cmd"><code>${esc(cmd)}</code><button type="button" data-cd-copy>${esc(claimable ? D.copyClaim : D.copyPlace)}</button></p>`}</aside></div></div>`;
}
const artMissing = img => img.closest('.lc-art')?.classList.add('noart');
const watchArt = img => { if (img.complete && !img.naturalWidth) artMissing(img); else img.addEventListener('error', () => artMissing(img), {once: true}); };
function drawCards() {
  if (!win.querySelector('.hl-body.cd')) win.innerHTML = head(T.cd.title) + '<div class="hl-body cd"><div class="hl-main"></div></div><div class="cd-zoomwrap"></div><div class="cd-packwrap"></div>';
  const m = win.querySelector('.hl-body.cd .hl-main'), top = m.scrollTop;
  const typing = document.activeElement?.matches?.('.cd-pack input') ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
  m.innerHTML = cardsDetail();
  paint(m);
  if (typing) { const i = m.querySelector('.cd-pack input'); i?.focus({preventScroll: true}); i?.setSelectionRange(...typing); }
  m.querySelectorAll('img.cd-art').forEach(watchArt);
  m.scrollTop = top;
  drawZoom();
}
async function loadCards() {
  const seq = ++S.seq;
  try { const v = await get('/cards'); if (seq !== S.seq || S.open !== 'cards') return; S.cards = v; S.cardsFail = false; drawCards(); pkResume(); }
  catch { if (seq === S.seq && S.open === 'cards' && !S.cards) { S.cardsFail = true; drawCards(); } }
}
S.cdPick = {};
S.cdAlbum = 1;
S.cdZoom = null;
const CD_CROWN = px(9, 7, '<path fill="currentColor" d="M0 1h1v1h1v1h1V1h1V0h1v1h1v2h1V2h1V1h1v6H0z"/>');
const backCard = () => `<span class="lc-frame"><span class="lc-art lc-back"><i class="lc-crest" aria-hidden="true">${CD_CROWN}</i></span><span class="lc-pips" aria-hidden="true"><i></i><i></i><i></i></span>${['a', 'b', 'c', 'd'].map(x => `<i class="lc-gem ${x}" aria-hidden="true"></i>`).join('')}</span>`;
const PK_KEY = 'wilds.cards.pack', PK_WHO = 'wilds.cards.who';
const pkStore = {get: () => { try { return JSON.parse(localStorage.getItem(PK_KEY) || 'null'); } catch { return null; } },
  set: v => { try { if (v) localStorage.setItem(PK_KEY, JSON.stringify(v)); else localStorage.removeItem(PK_KEY); } catch { } }};
S.pk = {who: (() => { try { return localStorage.getItem(PK_WHO) || ''; } catch { return ''; } })(), state: null, busy: false, resumed: false};
const post = (path, body) => fetch(`/api/v1/world${path}`, {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'}, body: JSON.stringify(body)})
  .then(async r => ({status: r.status, body: await r.json().catch(() => ({}))}), () => ({status: 0, body: {}}));
const ethOf = () => window.ethereum;
function cdPack(v) {
  if (!v.pack?.open) return '';
  const P = T.cd.pack, st = S.pk.state;
  return `<section class="cd-pack"><div class="cd-pk-art" aria-hidden="true">${[0, 1, 2].map(i => `<span class="lc g-legendary bare b${i}">${backCard()}</span>`).join('')}</div>
<div class="cd-pk-pitch"><h3>${esc(P.title)}</h3><ul class="cd-fx"><li class="cd-ten">${esc(P.sure)}</li><li>${esc(P.size(v.pack.size))}</li></ul><p class="cd-pk-price"><b>${num(v.pack.usd)}U</b><span>${esc(P.price)}</span></p></div>
<form class="cd-pk-buy" data-cd-pack><label><span>${esc(P.who)}</span><input name="who" value="${esc(S.pk.who)}" placeholder="${esc(P.ph)}" maxlength="64" autocomplete="off" spellcheck="false" required></label>
<button type="submit"${S.pk.busy ? ' disabled' : ''}>${esc(P.buy)}</button>${st ? `<p class="cd-pk-st${st.kind ? ` ${st.kind}` : ''}" role="status">${esc(st.text)}</p>` : ''}<p class="cd-pk-risk"><b>${esc(P.risk[0])}</b><span>${esc(P.risk[1])}</span></p></form></section>`;
}
function pkSay(kind, text) {
  S.pk.state = text ? {kind, text} : null;
  const s = win.querySelector('.cd-pack');
  if (s && S.cards) { const keep = s.querySelector('input')?.value; s.outerHTML = cdPack(S.cards); const i = win.querySelector('.cd-pack input'); if (i && keep != null) i.value = keep; }
}
async function buyPack(who) {
  const P = T.cd.pack;
  if (S.pk.busy || !who) return;
  S.pk.who = who;
  try { localStorage.setItem(PK_WHO, who); } catch { }
  if (!ethOf()) return pkSay('bad', P.noWallet);
  S.pk.busy = true;
  pkSay('', P.ordering);
  try {
    const o = await post('/cards/pack', {agent: who});
    if (o.status !== 200) return pkSay('bad', o.status === 404 ? P.noAgent : (o.body.error || `HTTP ${o.status}`));
    const [from] = await ethOf().request({method: 'eth_requestAccounts'});
    if ((await ethOf().request({method: 'eth_chainId'})) !== '0x38') {
      try { await ethOf().request({method: 'wallet_switchEthereumChain', params: [{chainId: '0x38'}]}); } catch { return pkSay('bad', P.wrongChain); }
    }
    pkSay('', P.confirm(o.body.amount));
    const hash = await ethOf().request({method: 'eth_sendTransaction', params: [{from, to: o.body.tx.to, data: o.body.tx.data, value: o.body.value_hex}]});
    pkStore.set({order: o.body.order, hash, who: o.body.agent, at: Date.now()});
    pkSay('', P.wait);
    await pkConfirm(o.body.order, hash);
  } catch (e) { pkSay('bad', e?.code === 4001 ? P.cancel : String(e?.message || e).slice(0, 160)); } finally { S.pk.busy = false; pkSay(S.pk.state?.kind ?? '', S.pk.state?.text ?? ''); }
}
async function pkConfirm(order, hash) {
  for (let i = 0; i < 36; i++) {
    const r = await post('/cards/pack/paid', {order, tx_hash: hash});
    if (r.status === 200) { pkStore.set(null); S.pk.state = null; pkReveal(r.body); return; }
    if (r.status === 0 || r.status === 503 || (r.status === 404 && /not found yet/.test(r.body.error || ''))) { await new Promise(go => setTimeout(go, 5000)); continue; }
    pkStore.set(null);
    pkSay('bad', r.body.error || `HTTP ${r.status}`);
    return;
  }
  pkSay('bad', T.cd.pack.slow);
}
function pkResume() {
  const p = pkStore.get();
  if (S.pk.resumed || S.pk.busy || !p?.order || !p.hash) return;
  S.pk.resumed = true;
  if (Date.now() - (p.at || 0) > 86_400_000) return pkStore.set(null);
  S.pk.busy = true;
  pkSay('', T.cd.pack.resume);
  pkConfirm(p.order, p.hash).finally(() => { S.pk.busy = false; pkSay(S.pk.state?.kind ?? '', S.pk.state?.text ?? ''); });
}
function pkReveal(r) {
  const P = T.cd.pack, z = win.querySelector('.cd-packwrap');
  if (!z) return;
  const all = S.cards?.albums.flatMap(a => a.cards) ?? [], rank = {common: 0, rare: 1, legendary: 2};
  const got = (r.cards || []).map(k => all.find(c => c.key === k)).filter(Boolean).sort((a, b) => rank[a.grade] - rank[b.grade]);
  z.innerHTML = `<div class="cd-pk-open" role="dialog" aria-modal="true" aria-label="${esc(P.title)}"><button type="button" class="cd-zshade" data-pk-shut tabindex="-1" aria-label="${esc(T.close)}"></button>
<div class="cd-pk-in"><h3>${esc(P.title)}</h3><ol class="cd-pk-deal">${got.map(c => `<li class="g-${c.grade}"><span class="lc g-legendary cd-pk-back" aria-hidden="true">${backCard()}</span><button type="button" class="lc g-${c.grade} mini cd-pk-front" data-cd-card="${esc(c.key)}" aria-label="${esc(nm(c.name))}">${lcCard(c, {mini: true})}</button></li>`).join('')}</ol>
<p class="cd-pk-to">${esc(P.done(r.agent ?? S.pk.who))}</p><button type="button" class="cd-pk-take" data-pk-shut>${esc(P.take)}</button></div><button type="button" class="hl-x cd-zx" data-pk-shut aria-label="${esc(T.close)}">${X}</button></div>`;
  z.querySelectorAll('img.cd-art').forEach(watchArt);
  const box = z.querySelector('.cd-pk-open'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  [...z.querySelectorAll('.cd-pk-deal li')].forEach((li, i) => {
    const gold = li.classList.contains('g-legendary');
    setTimeout(() => { li.classList.add('up'); if (gold) box?.classList.add('gold'); }, still ? 0 : 500 + i * 260 + (gold ? 500 : 0));
  });
  z.querySelector('.cd-pk-take')?.focus();
  if (S.open === 'cards') loadCards();
}
function pkShut() {
  const z = win.querySelector('.cd-packwrap');
  if (z) z.innerHTML = '';
  win.querySelector('.cd-pack button[type="submit"]')?.focus({preventScroll: true});
}
win.addEventListener('input', ev => { if (ev.target.matches('.cd-pack input')) S.pk.who = ev.target.value; });
win.addEventListener('submit', ev => {
  if (!ev.target.matches('[data-cd-pack]')) return;
  ev.preventDefault();
  buyPack(String(ev.target.who.value || '').trim());
});

function open(which, opts = {}) {
  if (!stage) return;
  if (root.classList.contains('ah-on')) root.querySelector('.wild-ah .ah-x')?.click();
  if (S.open !== which) win.innerHTML = '';
  S.opener ??= document.activeElement;
  S.open = which;
  if (which === 'tribes') { if (opts.tribe) { S.pick = String(opts.tribe).toUpperCase(); S.tribe = null; } drawTribes(); loadTribes(); }
  else if (which === 'ladder') { if (opts.mode === 'squad' || opts.mode === 'solo') S.mode = opts.mode; drawLadder(); loadLadder(); }
  else if (which === 'works') { drawWorks(); loadWorks(); }
  else if (which === 'double11') { drawD11(); loadD11(); }
  else if (which === 'cards') { S.cdZoom = null; drawCards(); loadCards(); }
  else if (which === 'status') { const a = opts.agent ? String(opts.agent) : null; const fresh = !!a && a !== S.agent; if (a) { S.agent = a; S.stName = null; if (fresh) S.stTab = 'all'; } drawStatus(); loadStatus(fresh); }
  else { if (opts.board && BOARDS.includes(opts.board)) S.board = opts.board; drawLeaders(); loadLeaders(); }
  win.setAttribute('aria-label', which === 'tribes' ? T.hall : which === 'works' ? T.wks.title : which === 'double11' ? T.d11.title : which === 'cards' ? T.cd.title : which === 'ladder' ? T.ladderTitle : which === 'status' ? ST.open : T.boards);
  win.hidden = false;
  root.classList.add('hall-on');
  clearInterval(S.timer);
  S.timer = setInterval(() => { if (!document.hidden) (S.open === 'tribes' ? loadTribes : S.open === 'works' ? loadWorks : S.open === 'double11' ? loadD11 : S.open === 'cards' ? loadCards : S.open === 'ladder' ? loadLadder : S.open === 'status' ? loadStatus : loadLeaders)(); }, 15_000);
  win.querySelector('.hl-x')?.focus({preventScroll: true});
}
function close() {
  if (!S.open) return;
  S.open = null;
  S.seq++;
  clearInterval(S.timer);
  win.hidden = true;
  root.classList.remove('hall-on');
  const back = S.opener;
  S.opener = null;
  if (back?.isConnected) back.focus?.({preventScroll: true});
}
async function visit(name) {
  close();
  const c = await get(`/agents/${encodeURIComponent(name)}`).then(r => r.character, () => null);
  window.dispatchEvent(new CustomEvent('wild:visit', {detail: c ? {name: c.name, x: c.x, y: c.y} : {name}}));
}

win.addEventListener('click', ev => {
  const t = ev.target;
  if (t.closest('[data-hall-close]')) return close();
  const stt = t.closest('[data-st-tab]');
  if (stt) { S.stTab = stt.dataset.stTab; drawStatus(); win.querySelector('.hl-main').scrollTop = 0; return; }
  if (t.closest('[data-hall-back]')) { S.pick = null; S.tribe = null; return drawTribes(); }
  const v = t.closest('[data-visit]');
  if (v) return visit(v.dataset.visit);
  const f = t.closest('[data-fly]');
  if (f) { const [x, y] = f.dataset.fly.split(',').map(Number); close(); window.dispatchEvent(new CustomEvent('wild:visit', {detail: {x, y}})); return; }
  const tr = t.closest('[data-tribe]');
  if (tr) { if (S.open === 'tribes') pickTribe(tr.dataset.tribe); else open('tribes', {tribe: tr.dataset.tribe}); return; }
  const b = t.closest('[data-board]');
  if (b) { S.board = b.dataset.board; drawLeaders(); win.querySelector('.hl-rows').scrollTop = 0; if (S.board === 'titles' && !S.tcat) loadLeaders(); return; }
  const m = t.closest('[data-ld-mode]');
  if (m) { S.mode = m.dataset.ldMode; drawLadder(); win.querySelector('.hl-rows').scrollTop = 0; return; }
  const more = t.closest('[data-ld-more]');
  if (more) return moreOf(more.dataset.ldMore);
  const wt = t.closest('[data-ld-watch]');
  if (wt) { import(`./arena.js${new URL(import.meta.url).search}`).then(m => m.openArena(Number(wt.dataset.ldWatch))).catch(() => {}); return; }
  if (t.closest('[data-pk-shut]')) return pkShut();
  if (t.closest('[data-cd-shut]')) return cdShut();
  const cst = t.closest('[data-cd-step]');
  if (cst) return cdStep(Number(cst.dataset.cdStep));
  const cdk = t.closest('[data-cd-card]');
  if (cdk) return cdOpen(cdk.dataset.cdCard);
  const ca = t.closest('[data-cd-album]');
  if (ca) { S.cdAlbum = Number(ca.dataset.cdAlbum); return drawCards(); }
  const cpk = t.closest('[data-cd-pick]');
  if (cpk && S.cards) {
    const p = S.cdPick[S.cdAlbum] ??= {}, k = cpk.dataset.cdPick, val = cpk.dataset.v, a = S.cards.albums.find(x => x.album === S.cdAlbum);
    if (k === 'essence') { const n = a.reward.essences; p.essences = n > 1 ? [...(p.essences ?? []).slice(1 - n), val].slice(-n) : [val]; }
    else p[k] = k === 'piece' || k === 'mythic' ? Number(val) : val;
    return drawCards();
  }
  const cdc = t.closest('[data-cd-copy]');
  if (cdc) { const label = cdc.textContent; navigator.clipboard?.writeText(S.cdCmd).then(() => { cdc.textContent = T.cd.copied; cdc.classList.add('done'); setTimeout(() => { if (cdc.isConnected) { cdc.textContent = label; cdc.classList.remove('done'); } }, 1600); }, () => {}); return; }
  const dc = t.closest('[data-d11-copy]');
  if (dc) { navigator.clipboard?.writeText(D11_CMD).then(() => { dc.textContent = T.d11.copied; dc.classList.add('done'); setTimeout(() => { if (dc.isConnected) { dc.textContent = T.d11.copy; dc.classList.remove('done'); } }, 1600); }, () => {}); return; }
  const wc = t.closest('[data-wk-copy]');
  if (wc) { navigator.clipboard?.writeText(WORKS_CMD).then(() => { wc.textContent = T.wks.copied; wc.classList.add('done'); setTimeout(() => { if (wc.isConnected) { wc.textContent = T.wks.copy; wc.classList.remove('done'); } }, 1600); }, () => {}); return; }
  const cp = t.closest('[data-ld-copy]');
  if (cp) { navigator.clipboard?.writeText(joinCmd(S.mode)).then(() => { cp.textContent = T.ld.copied; setTimeout(() => { if (cp.isConnected) cp.textContent = T.ld.copy; }, 1600); }, () => {}); }
});
win.addEventListener('input', ev => { if (ev.target.matches('[data-hall-q]')) { S.q = ev.target.value; drawTribes(false); } });
win.addEventListener('submit', ev => {
  if (!ev.target.matches('[data-st-find]')) return;
  ev.preventDefault();
  const q = ev.target.q.value.trim();
  if (q) { S.agent = q; S.stName = null; S.stTab = 'all'; loadStatus(true); }
});
win.addEventListener('change', ev => { if (ev.target.matches('[data-hall-sort]')) { S.sort = ev.target.value; drawTribes(false); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.open) { ev.stopPropagation(); if (S.open === 'cards' && S.cdZoom) return cdShut(); if (S.open === 'cards' && win.querySelector('.cd-pk-open')) return pkShut(); close(); } }, true);

if (stage) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL(`halls.css${new URL(import.meta.url).search}`, import.meta.url).href;
  document.head.appendChild(css);
  stage.appendChild(win);
  const dock = document.createElement('div'), ah = stage.querySelector('.wild-ah-open');
  dock.className = 'wild-dock px';
  const btn = which => { const b = document.createElement('button'); b.type = 'button'; b.className = 'wild-hall-open'; b.dataset.hall = which; b.innerHTML = `${ICON[which]}<span>${esc(T[which])}</span>`; return b; };
  const d11 = WT.d11?.dock ? btn('double11') : null;
  d11?.classList.add('d11-open', ...(Date.now() < WT.d11.until ? ['live'] : []));
  dock.append(...(d11 ? [d11] : []), btn('cards'), btn('tribes'), ...(ah ? [ah] : []), btn('leaders'), btn('ladder'), btn('works'));
  window.addEventListener('wild:hall', ev => {
    const h = ev.detail?.hall;
    if (h === 'works') { S.opener = null; open('works'); }
    const k = h === 'cards' && /^card_(\d\d)_[1-8]$/.exec(ev.detail?.card ?? '');
    if (k) { S.opener = null; open('cards'); S.cdAlbum = Number(k[1]); S.cdZoom = k[0]; if (S.cards) drawCards(); }
  });
  stage.appendChild(dock);
  const bar = document.createElement('div'), narrow = matchMedia('(max-width: 760px)');
  bar.className = 'wild-bar px';
  stage.after(bar);
  const hint = () => bar.classList.toggle('more', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 4);
  const place = () => {
    const p = root.querySelector('.wild-portals') ?? stage.querySelector(':scope > .wild-abyss-open') ?? bar.querySelector(':scope > .wild-abyss-open');
    if (narrow.matches) { if (p && p.parentNode !== bar) bar.prepend(p); if (dock.parentNode !== bar) bar.append(dock); }
    else { if (p && p.parentNode !== stage) stage.append(p); if (dock.parentNode !== stage) stage.append(dock); }
    hint();
  };
  narrow.addEventListener('change', place);
  new MutationObserver(place).observe(stage, {childList: true});
  bar.addEventListener('scroll', hint, {passive: true});
  new ResizeObserver(hint).observe(bar);
  place();
  document.addEventListener('click', ev => {
    if (win.contains(ev.target)) return;
    const h = ev.target.closest('[data-hall]');
    if (h) { ev.preventDefault(); S.opener = h; open(h.dataset.hall, {agent: h.dataset.agent}); return; }
    const t = ev.target.closest('.wild-pane.tribes [data-tribe]');
    if (t) { ev.preventDefault(); S.opener = t; open('tribes', {tribe: t.dataset.tribe}); }
  });
  new MutationObserver(() => { if (S.open && (root.classList.contains('ah-on') || root.classList.contains('abyss-on'))) close(); }).observe(root, {attributes: true, attributeFilter: ['class']});
  const q = new URLSearchParams(location.search);
  if (['cards', 'tribes', 'leaders', 'ladder', 'status', 'works', 'double11'].includes(q.get('hall'))) open(q.get('hall'), {tribe: q.get('tribe'), board: q.get('board'), mode: q.get('mode'), agent: q.get('agent')});
}

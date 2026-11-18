const {Beast, BEASTS, STANDERS} = await import('./beasts.js' + new URL(import.meta.url).search);
const {KitBeast, KIN} = await import('./kin.js' + new URL(import.meta.url).search);

const aiN = n => (n ? (String(n)[0] === '~' ? String(n).slice(1) : `${n}.ai`) : '');
const root = document.querySelector('.wild'), stage = root?.querySelector('.wild-stage');
const WT = (() => { try { return JSON.parse(document.getElementById('wild-text')?.textContent || '{}'); } catch { return {}; } })();
const ZH = WT.lang === 'zh';
const T = ZH ? {
  title: '深渊远征', open: '深渊远征', close: '关闭', floor: n => `第 ${n} 层`, pack: n => `精英 ${n}`, boss: '层主', climbing: '正在攀登', none: '此刻没有小队在塔中',
  idle: '营地传送门已开启。集齐 5 名以上英雄的 agent 可以进入，每天一次，都从第 1 层开始。', fights: '战斗', board: '本周榜', spoils: '战利品', recent: '最近远征',
  deepest: '最深层数', fastest: '最快通关第 5 层', heroes: n => `${n} 英雄`, left: '剩余', watch: '回放', live: '直播中', round: n => `第 ${n} 回合`,
  status: {live: '攀登中', left: '主动撤离', fallen: '领队倒下', timeout: '时间耗尽', top: '登顶'}, kills: '击杀', coins: '金币', items: '装备', noFights: '还没有交战。',
  noBoard: '本周还没有成绩。', down: '倒下', ghost: '亡魂', rise: '亡魂归队', leader: '领队', cleared: n => `第 ${n} 层 攻克`, slain: s => `${s} 陨落`, onward: '继续观战', again: '再看一遍',
  ended: '远征结束', reached: n => (n ? `最深第 ${n} 层` : '未过第 1 层'), speed: '播放速度', nova: '新星', chain: '连锁', hunt: '猎弱', sweep: '横扫', blast: '爆发', gather: '蓄力', enrage: '狂暴', summon: '召唤', split: '分裂', mend: '治疗', miss: '落空', crit: '暴击',
  cleave: '顺劈', riposte: '反击', bash: '盾击', mirror: '反弹', bleed: '流血', dodge: '闪避', block: '格挡', regen: '回春',
  hold: {stun: '眩晕', cage: '骨牢', dread: '恐惧', freeze: '冰封'}, held: '无法行动', free: '解控', heal: '回复', embers: '余烬复燃', warcry: '战吼', stone: '石肤', unfinished: '未完', won: '胜利', on: '战斗继续', fell: '全军覆没', role: {woodcutter: '樵夫', miner: '矿工', hunter: '猎人', builder: '工匠', farmer: '农夫'}, lord: '魔王', seconds: s => `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`,
} : {
  title: 'The Abyss Expedition', open: 'Abyss Expedition', close: 'Close', floor: n => `Floor ${n}`, pack: n => `Elites ${n}`, boss: 'Boss', climbing: 'Climbing now', none: 'No squad is in the tower now',
  idle: 'The camp\'s portal is open. An agent with five heroes or more may go in, once a day, always from the first floor.', fights: 'Fights', board: 'This week', spoils: 'Spoils', recent: 'Latest climbs',
  deepest: 'Deepest floor', fastest: 'Fastest to clear floor 5', heroes: n => `${n} heroes`, left: 'Left', watch: 'Replay', live: 'Live', round: n => `Round ${n}`,
  status: {live: 'Climbing', left: 'Came out', fallen: 'Leader down', timeout: 'Time up', top: 'Summit'}, kills: 'Kills', coins: 'Coins', items: 'Gear', noFights: 'No fights yet.',
  noBoard: 'No climbs this week yet.', down: 'DOWN', ghost: 'GHOST', rise: 'RISEN', leader: 'Leader', cleared: n => `Floor ${n} cleared`, slain: s => `${s} falls`, onward: 'Watch on', again: 'Watch again',
  ended: 'The climb is over', reached: n => (n ? `Deepest: floor ${n}` : 'No floor cleared'), speed: 'Play speed', nova: 'NOVA', chain: 'CHAIN', hunt: 'PREY', sweep: 'SWEEP', blast: 'BLAST', gather: 'GATHERING', enrage: 'ENRAGED', summon: 'SUMMONS', split: 'SPLITS', mend: 'MEND', miss: 'MISS', crit: 'CRIT',
  cleave: 'CLEAVE', riposte: 'RIPOSTE', bash: 'BASH', mirror: 'MIRROR', bleed: 'BLEED', dodge: 'DODGE', block: 'BLOCK', regen: 'RENEW',
  hold: {stun: 'STUNNED', cage: 'BONE CAGE', dread: 'DREAD', freeze: 'FROZEN'}, held: 'HELD', free: 'FREED', heal: 'HEAL', embers: 'EMBERS', warcry: 'WARCRY', stone: 'STONESKIN', unfinished: 'Unfinished', won: 'VICTORY', on: 'THE FIGHT GOES ON', fell: 'THE SQUAD FELL', role: {woodcutter: 'Woodcutter', miner: 'Miner', hunter: 'Hunter', builder: 'Builder', farmer: 'Farmer'}, lord: 'Demon lord', seconds: s => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`,
};
const mobName = k => WT.mobs?.[k] ?? k;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nm = o => (o && typeof o === 'object' ? (ZH ? o.zh : o.en) ?? o.en : o);

const MOB_ART = {
  skeleton: {p: {f: '#e8e2cc', k: '#1a1010', g: '#a8a290'}, a: [
    '...ffff.....', '..ffffff....', '..kffkff....', '..ffffff....', '...ffff.....', '....ff......', '.ffffffff...', 'f.fgfgfg.f..', 'f.ffffff.f..', '...fgfg.....', '...f..f.....', '...f..f.....', '...f..f.....', '..ff..ff....']},
  zombie: {p: {h: '#2e4a24', f: '#7fae5c', k: '#c8203a', c: '#5a6b8c', t: '#3a4560', p: '#4a3f35', s: '#2a2420'}, a: [
    '....hhhh....', '...hhhhhh...', '...ffffff...', '...kffff....', '...ffffff...', '....ffff....', 'ffccccccc...', 'ff.cctccc...', '...ccccct...', '...cccccc...', '...pp..pp...', '...pp..pp...', '...pp..pp...', '..ss...ss...']},
  spider: {p: {b: '#2a2228', r: '#c8203a', w: '#e8e2cc', l: '#1a1418'}, a: [
    '......bbbbbbbb..', '..r..bbbbbbbbbb.', '.bbbbbbbrrbbbbbb', 'rbbbbbbbbbbbbbbb', 'wbbbbbbbbbbbbbb.', '.lbllbllbllb....', 'l.l.l.l.l.l.l...', 'l..l..l..l..l...']},
  wolf: {p: {g: '#8a8f9c', l: '#c8ccd4', k: '#1a1010', y: '#e8c547', d: '#5a5e68'}, a: [
    '..g.g...........', '..ggg...........', '.yggg...........', 'kgggg.......ddd.', '.lgggggggggggggd', '..lggggggggggg.d', '..lgggggggggg...', '...llllllllll...', '...g.g....g.g...', '...d.d....d.d...']},
  imp: {p: {r: '#d4382e', d: '#6e1a14', y: '#f2c94c', w: '#f4efe0', o: '#ffb02e'}, a: [
    '.w......w...', '.ww.rrr.w...', '...rrrrr....', '...yrrrr....', '...rrrrr....', 'dd..rrr..dd.', 'ddd.rrrr.ddd', '.ddrrrrrrdd.', 'o.rrrrrrr...', 'oo.rrrrr....', '...rr.rr....', '...rr.rr....', '..dd..dd....']},
  scorpion: {p: {o: '#8a4a2a', d: '#6e3a20', k: '#1a1010'}, a: [
    '..........oo....', '...........oo...', '............o...', '.oo........o....', 'oo.o.......o....', 'oo..oooooooo....', '.okoooooooooo...', '..oooooooooo....', '..d.d.d.d.d.d...']},
  golem: {p: {s: '#8d8a82', l: '#9c9990', d: '#6d6a64', m: '#5c8a3a', e: '#7fe3ff'}, a: [
    '....mmmmm.....', '....sssss.....', '....esses.....', '....sssss.....', '.lllssssslll..', 'lllsssssssslll', 'lll.sssess.lll', 'ss..sssss...ss', 'ss..sssss...ss', 'll..sssss...ll',
    '....dd..dd....', '....dd..dd....', '....dd..dd....', '...ddd..ddd...']},
  ghost: {p: {g: '#cfe4ff', b: '#9fbce8', k: '#1a2440'}, a: [
    '....gggg....', '..gggggggg..', '.gggggggggg.', '.gkkggkkggg.', '.gggggggggg.', '.ggggkkgggg.', '.gggggggggg.', '.bgggggggggb', '.bggggggggb.', '.b.gb.gb.gb.']},
  vampire: {p: {h: '#14101a', f: '#e8dcd8', k: '#c8203a', c: '#1d1620', r: '#a8182e', p: '#2a2030', s: '#100c14'}, a: [
    '....hhhh....', '...hhhhhh...', '...hfffff...', '...kffff....', '...ffffff...', '.rcccffcccr.', 'rcccccccccr.', 'rccccrcccccr', 'rcccccccccr.', '.rccccccccr.', '..cpp..ppc..', '...pp..pp...', '...pp..pp...', '..ss...ss...']},
  gargoyle: {p: {s: '#6e6684', d: '#4a4458', e: '#ff6b3d', l: '#3a3446'}, a: [
    '..d.......ll....', '..dd.....llll...', '.ssss...lllll...', '.essss.lll.ll...', 'sssss.lll..l....', '.ssss.ll........', '..ssssssss......', '.ssssssssss.....', 'dsdsssssssd.....',
    'd.ssssssss......', '...ssssss.......', '...ss..ss.......', '...ss..ss.......', '..ll..ll........']},
  lich: {p: {h: '#3a2a5a', f: '#c8c2ac', k: '#7fe3ff', g: '#e8c547', p: '#b48cff', s: '#3a3428'}, a: [
    'k...g.g.g...', 'kk.ggggg....', 's..hhhhhhh..', 's..hfffffh..', 's..hkffkfh..', 's..hfffffh..', 's...hhhhh...', 'shhhhhhhhh..', 'sfhhphhhhhf.', 's.hhphhhhh..', 's.hhphhhhh..',
    's.hhphhhhhh.', 's.hhhhhhhhhh', 's.hhhhhhhhhh']},
};
const LOOKS = [['#f2c9a0', '#3e8ee8', '#2b3a55'], ['#e0ac7e', '#e8553e', '#3b2f2f'], ['#c68863', '#47c26b', '#2e3b2e'], ['#8d5a3b', '#e8a23e', '#3a3226'],
  ['#f2c9a0', '#b45be0', '#2d2440'], ['#e0ac7e', '#38c9c0', '#21363a'], ['#c68863', '#e85bb0', '#3a2433'], ['#8d5a3b', '#8ac43e', '#2b3320'],
  ['#f2c9a0', '#7a6cf0', '#26244a'], ['#e0ac7e', '#d4d4d4', '#333333'], ['#c68863', '#c94f4f', '#2f2020'], ['#8d5a3b', '#4fb0e8', '#1f2d3a'],
  ['#f2c9a0', '#e8c547', '#3a3420'], ['#e0ac7e', '#5fd08a', '#203a2a'], ['#c68863', '#ff8a5c', '#3a2a20'], ['#8d5a3b', '#9c7cf0', '#2a2240'],
  ['#f2c9a0', '#2fbfa0', '#1f3530'], ['#e0ac7e', '#f06b8a', '#3a2028']];
const GRADE = {iron: '#9aa3ad', silver: '#d9e2ec', gold: '#f2c94c', starlit: '#b48cff', lord: '#ff3b3b'};
function heroArt(h) {
  const lord = h.kind === 'lord', [skin0, shirt0, legs0] = LOOKS[(h.look ?? 0) % LOOKS.length];
  const p = {s: lord ? '#8a8f9c' : skin0, c: lord ? '#1d1a22' : shirt0, l: lord ? '#14121a' : legs0, b: '#2a1a10', e: lord ? '#ff3b3b' : '#1a1010', w: '#c8ccd4', h: '#3a2418', g: GRADE[h.grade] ?? GRADE.iron};
  const g = Array.from({length: 16}, () => [...'............']);
  const put = (x, y, ch) => { if (y >= 0 && y < 16 && x >= 0 && x < 12) g[y][x] = ch; };
  const fill = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, ch); };
  if (h.grade === 'gold' || h.grade === 'starlit' || lord) { p.k = lord ? '#3a0c10' : h.grade === 'gold' ? '#a8182e' : '#1c1a4a'; fill(2, 6, 3, 13, 'k'); if (h.grade === 'starlit') { put(2, 8, 'y'); put(3, 11, 'y'); p.y = '#fff6b0'; } }
  fill(4, 2, 7, 5, 's'); put(7, 3, 'e'); fill(4, 1, 7, 1, 'h'); put(4, 2, 'h');
  fill(3, 6, 8, 10, 'c'); fill(4, 11, 5, 14, 'l'); fill(6, 11, 7, 14, 'l'); fill(4, 15, 5, 15, 'b'); fill(6, 15, 7, 15, 'b');
  fill(9, 7, 9, 8, 's');
  fill(10, 3, 10, 7, 'w'); put(9, 6, 'b'); put(11, 6, 'b');
  const role = lord ? null : h.role;
  if (role === 'woodcutter') { p.r = '#b5452f'; fill(3, 0, 8, 1, 'r'); put(8, 1, 'r'); p.d = '#6b4a2e'; fill(5, 5, 7, 5, 'd'); put(7, 4, 'd'); }
  else if (role === 'miner') { p.m = '#e8c547'; p.o = '#fff6b0'; fill(3, 0, 8, 1, 'm'); put(8, 1, 'o'); fill(4, 9, 7, 10, 'l'); }
  else if (role === 'hunter') { p.n = '#3e6b34'; fill(3, 0, 7, 1, 'n'); fill(3, 2, 3, 6, 'n'); put(8, 1, 'n'); fill(10, 2, 10, 8, 'b'); put(11, 1, 'b'); put(11, 9, 'b'); }
  else if (role === 'builder') { p.o = '#e8842e'; fill(3, 0, 8, 1, 'o'); put(9, 1, 'o'); p.a = '#8a5a34'; fill(4, 8, 7, 11, 'a'); }
  else if (role === 'farmer') { p.t = '#d4b058'; fill(2, 1, 9, 1, 't'); fill(4, 0, 7, 0, 't'); p.v = '#5a7aa8'; fill(4, 7, 7, 11, 'v'); }
  if (lord) { p.x = '#2a2228'; put(4, 0, 'x'); put(3, 0, 'x'); put(7, 0, 'x'); put(8, 0, 'x'); put(3, 1, 'x'); put(8, 1, 'x'); fill(2, 6, 3, 7, 'x'); fill(8, 6, 9, 7, 'x'); }
  else if (h.grade && h.grade !== 'iron') { fill(2, 6, 3, 7, 'g'); fill(8, 6, 9, 6, 'g'); }
  if (h.grade === 'starlit') { p.q = '#fff6b0'; put(4, 0, 'q'); put(6, 0, 'q'); put(5, 0, 'q'); }
  return {p, a: g.map(r => r.join(''))};
}
const artCache = new Map();
function sprite(art, s, flip = false) {
  const key = `${art.a.join('|')}${JSON.stringify(art.p)}:${s}:${flip}`;
  if (artCache.has(key)) return artCache.get(key);
  const c = document.createElement('canvas'), w = art.a[0].length, h = art.a.length;
  c.width = w * s; c.height = h * s;
  const x = c.getContext('2d');
  art.a.forEach((row, y) => [...row].forEach((ch, i) => { if (ch !== '.' && art.p[ch]) { x.fillStyle = art.p[ch]; x.fillRect((flip ? w - 1 - i : i) * s, y * s, s, s); } }));
  artCache.set(key, c);
  return c;
}
const BLAST = {bone: '#e8e2cc', fire: '#ff6b3d', shadow: '#9b3cff', frost: '#7fe3ff', seal: '#e8c547'};

const ROLE_WEAPON = {woodcutter: 'cleaver', miner: 'maul', hunter: 'bow', builder: 'maul', farmer: 'spear'};
const weaponOf = q => q.weapon ?? (q.kind === 'lord' ? 'blade' : ROLE_WEAPON[q.role] ?? 'blade');
const PFX = {
  spark: 'impacts/hit-spark', crit: 'impacts/crit-hit', claw: 'melee/claw-swipe', block: 'impacts/shield-block', heal: 'nature/healing-bloom', poof: 'spawn/poof',
  dark: 'shadow/dark-explosion', soul: 'spawn/soul-rise', beam: 'pickups/loot-beam', coins: 'spawn/coin-drop', portal: 'spawn/spawn-portal', rage: 'shadow/shadow-flames',
  charge: 'arcane/spell-charge', slam: 'impacts/ground-slam', thorns: 'nature/thorns', feather: 'holy/feather-burst',
  stunned: 'status/stunned', frozen: 'status/frozen', dread: 'status/confused', cage: 'shadow/grasping-hands', free: 'holy/feather-burst', embers: 'fire/spirit-flame',
  warcry: 'status/rage', stone: 'status/petrified',
  ghost: 'shadow/shadow-tendrils', summon: 'spawn/summon-rise'};
const HOLD_FX = {stun: 'stunned', cage: 'stunned', dread: 'dread', freeze: 'frozen'};
const BLAST_FX = {bone: 'shadow/necro-skulls', fire: 'explosions/big-explosion', shadow: 'shadow/dark-explosion', frost: 'ice/frost-nova', seal: 'holy/smite'};
const DASH = 120;
let K = null, core = null, kitP = null, pfx = null, dressBook = null;
const live = [];
let dtS = 0, jolt = [0, 0];
function loadKit() {
  kitP ??= (async () => {
    const v = new URL(import.meta.url).search;
    const [{kit}, {WILD_LOOKS}] = await Promise.all([import('./replay.js' + v), import('./wild.js' + v)]);
    const c = await kit.load([...new Set([...Object.values(kit.MOVES).flat(), kit.ECHO, kit.MERC, ...Object.values(PFX), ...Object.values(BLAST_FX)])]);
    if (!c) return null;
    K = kit; core = c;
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    pfx = {frame: c.createFrame(W, H), img: new ImageData(W, H), oc, octx: oc.getContext('2d')};
    const dressed = new Map();
    dressBook = q => { const key = `${q.kind}|${q.grade}|${q.role}|${q.rank}|${q.look}`; if (!dressed.has(key)) dressed.set(key, K.dress({hero: q.kind === 'lord' ? 'lord' : q.grade, role: q.role, rank: q.rank, look: q.look}, WILD_LOOKS)); return dressed.get(key); };
    for (const q of actors.Q) stand(q);
    return K;
  })().catch(() => null);
  return kitP;
}
function stand(q) {
  if (!pfx) return;
  q.dr = dressBook(q);
  const down = q.alpha < 1, pose = down ? {...core.READY, crouch: 10, lean: 6, fy: -12, by: -12} : null;
  const mod = down ? {meta: {duration: 3600, loop: false, actor: 2}, act: {poses: [[0, pose]]}, draw() {}} : K.standing(K.WEAPON[weaponOf(q)]);
  q.act = core.createAct(mod, {x: q.x, y: q.y, seed: 1 + (q.id % 7)});
  q.act.at = q.x; q.act.ground = q.y;
  q.st = {white: 0, red: 0, dim: down, down: false, alpha: 1, ghost: !!q.ghost && !down};
  q.moving = false;
}
function perform(q, id, at) {
  const m = K?.mod(id);
  if (!m || !q.act) return new Promise(go => setTimeout(go, 240 / speed));
  q.want = Math.max(-24, Math.min(DASH, at - K.reachOf(m) - q.x - (q.spread ?? 0)));
  q.act = core.createAct(m, {x: q.x, y: q.y, seed: 3 + (q.id % 5)});
  q.act.at = q.x; q.act.ground = q.y; q.moving = true;
  return new Promise(go => { let first = true; q.act.onHit = h => { if (first) { first = false; go(h); } }; setTimeout(go, 1600 / speed); });
}
function brief(id, ms, x, y, o = {}) { const f = fxAt(id, x, y, o); if (f) setTimeout(() => f.stop?.(), ms / speed); return f; }
function fxAt(id, x, y, o = {}) {
  const m = K?.mod(id);
  if (!m) return null;
  const f = core.createFx(m, {x: Math.round(x), y: Math.round(y), seed: 1 + (live.length % 7), ...o});
  live.push(f);
  return f;
}

const W = 384, H = 176, FLOOR = 150;
let box = null, cv, ctx, cur = null, runs = [], view = null, timer = 0, raf = 0, last = 0, speed = 1, play = null, idleT = 0, seenFights = new Set(), lastRun = null, posterOn = false;
const openBtn = document.createElement('button');
function build() {
  box = document.createElement('div');
  box.className = 'wild-abyss px';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', T.title);
  box.hidden = true;
  box.innerHTML = `<header class="ab-head"><h2>${esc(T.title)}</h2><nav class="ab-runs" aria-label="${esc(T.climbing)}"></nav>
<button type="button" class="ab-x" aria-label="${esc(T.close)}"><svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg></button></header>
<div class="ab-body">
  <section class="ab-view"><div class="ab-room"><canvas width="${W}" height="${H}"></canvas>
    <div class="ab-hud"><b class="ab-floor"></b><ol class="ab-stages"></ol><span class="ab-clock"></span></div>
    <div class="ab-pops" aria-hidden="true"></div><div class="ab-banner" hidden></div>
    <div class="ab-poster" hidden></div>
    <button type="button" class="ab-speed" aria-label="${esc(T.speed)}">1×</button></div></section>
  <aside class="ab-tower" aria-label="${esc(T.title)}"><ol></ol></aside>
</div>
<ul class="ab-squad"></ul>
<div class="ab-foot"><div class="ab-tabs" role="tablist">${['fights', 'board', 'spoils'].map((k, i) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${i === 0}">${esc(T[k])}</button>`).join('')}</div><div class="ab-pane"></div></div>`;
  stage.appendChild(box);
  cv = box.querySelector('canvas');
  ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  box.querySelector('.ab-x').addEventListener('click', close);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { if (posterOn) hidePoster(); else close(); } });
  box.querySelector('.ab-runs').addEventListener('click', e => { const b = e.target.closest('[data-run]'); if (b) pick(Number(b.dataset.run)); });
  box.querySelector('.ab-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; for (const x of box.querySelectorAll('.ab-tabs button')) x.setAttribute('aria-selected', String(x === b)); pane(); });
  box.querySelector('.ab-pane').addEventListener('click', e => {
    const f = e.target.closest('[data-fight]'); if (f) { replay(Number(f.dataset.fight)); return; }
    const r = e.target.closest('[data-run]'); if (r) pick(Number(r.dataset.run));
  });
  box.querySelector('.ab-speed').addEventListener('click', e => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; e.currentTarget.textContent = `${speed}×`; });
}
async function open(detail = {}) {
  if (!stage) return;
  if (!box) build();
  box.hidden = false;
  root.classList.add('abyss-on');
  loadKit();
  box.querySelector('.ab-x').focus({preventScroll: true});
  await refresh(detail.run ?? null);
  if (detail.fight) replay(detail.fight);
  clearInterval(timer);
  timer = setInterval(() => refresh(), 4000);
  cancelAnimationFrame(raf);
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function close() { if (!box) return; box.hidden = true; root.classList.remove('abyss-on'); clearInterval(timer); cancelAnimationFrame(raf); play = null; hidePoster(); openBtn.focus({preventScroll: true}); }

const getJson = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
async function refresh(want = null) {
  const v = await getJson('/api/v1/world/abyss');
  if (!v) return;
  view = v;
  runs = v.live;
  const id = want ?? cur?.run.run ?? runs[0]?.run ?? v.recent[0]?.run ?? null;
  if (id) await load(id); else { cur = null; draw(); }
  if (!cur) { tower(); squadBar(); }
  chips();
  pane();
}
async function load(id) {
  const r = await getJson(`/api/v1/world/abyss/runs/${id}`);
  if (!r) return;
  const fresh = cur?.run.run !== id;
  const before = cur;
  cur = r;
  if (fresh) { seenFights = new Set(r.fights.map(f => f.id)); play = null; setScene(r.run.squad, r.run.foes, r.run.floor); lastRun = r.run.status; }
  else {
    const next = r.fights.find(f => !seenFights.has(f.id));
    for (const f of r.fights) seenFights.add(f.id);
    if (next && !play) replay(next.id);
    else if (!play) setScene(r.run.squad, r.run.foes, r.run.floor);
    if (before?.run.status === 'live' && r.run.status !== 'live' && !next) endPoster();
  }
  hud(); tower(); squadBar(); pane();
}
function pick(id) { load(id).then(chips); }

let actors = {Q: [], F: []}, fx = [], shake = 0, flash = null, floorNow = 1;
const slotOf = i => {
  if (i === 0) return {x: 30, y: FLOOR + 6, spread: 0};
  const col = Math.floor((i - 1) / 3), rank = (i - 1) % 3;
  return {x: 82 + col * 46 + rank * 9, y: FLOOR - 5 + rank * 10, spread: (2 - col) * 16 + rank * 7};
};
function foeSlot(j, n, boss) {
  if (boss) return {x: 296, y: FLOOR + 2};
  const k = j % 6;
  return {x: 226 + (k % 3) * 42 + (k >= 3 ? 20 : 0), y: FLOOR - 6 + (k >= 3 ? 12 : 0) - (k % 3) * 2};
}
function setScene(squad, foes, floor) {
  floorNow = floor;
  actors.Q = squad.map((h, i) => ({...h, ...slotOf(i), home: slotOf(i), off: 0, want: 0, hit: 0, alpha: h.up === false || h.hp <= 0 ? 0.35 : 1, hpShow: h.hp}));
  actors.F = foes.map((m, j) => mkFoe(m, j, foes));
  fx = [];
  for (const f of live) f.stop?.();
  live.length = 0;
  for (const q of actors.Q) stand(q);
}
function mkFoe(m, j, all) {
  const boss = !!m.boss, s = foeSlot(j, all.length, boss && !m.add);
  return {...m, ...s, home: s, off: 0, hit: 0, alpha: m.hp > 0 ? 1 : 0, hpShow: m.hp, rise: 0, big: boss && !m.add,
    beast: KIN[m.kind] ? new KitBeast(m.kind) : BEASTS[m.kind] ? new Beast(m.kind) : null, stander: KIN[m.kind] ? null : STANDERS[m.kind] ?? null, want: 0, fo: 0};
}
const sizeOf = m => (m.stander?.scale ?? 1) * (m.big ? 1.45 : 1);
const foeBox = m => (m.beast ? [Math.round(30 * sizeOf(m)), Math.round(m.beast.height * sizeOf(m))] : m.stander && pfx ? [Math.round(18 * sizeOf(m)), Math.round(38 * sizeOf(m))]
  : [(MOB_ART[m.kind] ?? MOB_ART.skeleton).a[0].length * (m.big ? 5 : 3), (MOB_ART[m.kind] ?? MOB_ART.skeleton).a.length * (m.big ? 5 : 3)]);
const ease = t => 1 - (1 - t) ** 3;
function frame(t) {
  const dt = Math.min(64, t - last) * speed;
  last = t;
  idleT += dt;
  dtS = dt / 1000;
  if (play) step(dt);
  draw();
  raf = requestAnimationFrame(frame);
}
function room() {
  const g = ctx;
  g.fillStyle = '#0d0a16'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < FLOOR; y += 10) for (let x = -((y / 10) % 2) * 12; x < W; x += 24) {
    const v = 22 + ((x * 7 + y * 13) % 9) - y / 14;
    g.fillStyle = `rgb(${v + 6}, ${v}, ${v + 18})`; g.fillRect(x + 1, y + 1, 22, 8);
  }
  for (const wx of [92, 196]) {
    g.fillStyle = '#05030a'; g.fillRect(wx, 24, 26, 46); g.fillRect(wx + 3, 20, 20, 4); g.fillRect(wx + 7, 17, 12, 3);
    g.fillStyle = '#2a1050'; g.fillRect(wx + 2, 50, 22, 20);
    g.fillStyle = '#4a1c88'; g.fillRect(wx + 2, 62, 22, 8);
    for (let i = 0; i < 5; i++) { const ey = 70 - ((idleT / 40 + i * 17 + wx) % 46); g.fillStyle = i % 2 ? '#c77dff' : '#ff9a4a'; g.fillRect(wx + 4 + ((i * 7 + wx) % 18), ey, 1, 1); }
    g.fillStyle = '#3a3446'; g.fillRect(wx - 2, 70, 30, 3);
  }
  for (const tx of [52, 160, 268]) {
    g.fillStyle = '#3a2a1a'; g.fillRect(tx, 56, 3, 10);
    const f = Math.sin(idleT / 90 + tx) > 0;
    g.fillStyle = '#ff6b3d'; g.fillRect(tx - 1, 50 - (f ? 1 : 0), 5, 6);
    g.fillStyle = '#ffd77a'; g.fillRect(tx, 51, 3, 3);
    g.fillStyle = 'rgba(255, 140, 60, .06)'; g.fillRect(tx - 18, 36, 39, 40);
  }
  const seal = floorNow % 5 === 0;
  g.fillStyle = seal ? '#3a2a08' : '#2a0c3a'; g.fillRect(146, 6, 40, 34); g.fillRect(150, 40, 32, 4); g.fillRect(156, 44, 20, 3);
  g.fillStyle = seal ? '#e8c547' : '#9b3cff'; g.fillRect(146, 6, 40, 2);
  g.font = '16px "BB Pixel", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#000'; g.fillText(String(floorNow), 167, 25);
  g.fillStyle = seal ? '#ffe07a' : '#e6ccff'; g.fillText(String(floorNow), 166, 24);
  g.fillStyle = '#1a1424'; g.fillRect(0, FLOOR, W, H - FLOOR);
  for (let x = 0; x < W; x += 16) { g.fillStyle = (x / 16) % 2 ? '#241c30' : '#201828'; g.fillRect(x, FLOOR + 1, 15, 6); }
  g.fillStyle = '#3a3446'; g.fillRect(0, FLOOR, W, 1);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#3a3446' : '#4a4458'; g.fillRect(352 + i * 4, FLOOR - 8 - i * 9, 40, 9); }
  g.fillStyle = 'rgba(199, 125, 255, .12)'; g.fillRect(352, 0, 32, FLOOR);
}
function draw() {
  if (!ctx) return;
  ctx.save();
  ctx.translate(jolt[0], jolt[1]);
  if (shake > 0) { ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake)); shake = Math.max(0, shake - 0.6); }
  room();
  if (!cur) { ctx.restore(); return; }
  const bob = k => Math.round(Math.sin(idleT / 260 + k) * 1);
  for (const m of [...actors.F].sort((a, b) => a.y - b.y)) {
    if (m.alpha <= 0) continue;
    const fig = m.stander && pfx, art = MOB_ART[m.kind] ?? MOB_ART.skeleton, img = m.beast || fig ? null : sprite(art, m.big ? 5 : 3), [w, h] = foeBox(m);
    const x = Math.round(m.x - w / 2 - m.off - m.fo), y = Math.round(m.y - h - m.rise + (img ? bob(m.x) : 0));
    ctx.globalAlpha = m.alpha;
    if (m.elite?.length || m.big) { ctx.fillStyle = m.big ? (m.enraged ? 'rgba(255, 59, 59, .28)' : 'rgba(155, 60, 255, .22)') : 'rgba(155, 60, 255, .16)'; ctx.fillRect(x - 3, y + h - 4, w + 6, 5); }
    if (m.beast) {
      m.beast.update(dtS);
      ctx.save(); ctx.translate(Math.round(m.x - m.off), Math.round(m.y - m.rise)); ctx.scale(sizeOf(m), sizeOf(m));
      m.beast.draw(ctx, 0, 0, {flip: true, white: m.hit > 70 ? 1 : 0, alpha: m.alpha, tint: m.enraged ? '#ff3a2a' : null});
      ctx.restore();
      if (m.hit > 0) m.hit -= 16 * speed;
    } else if (img) {
      ctx.drawImage(img, x, y);
      if (m.hit > 0) { ctx.globalAlpha = m.alpha * Math.min(1, m.hit / 120); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img, x, y); ctx.globalCompositeOperation = 'source-over'; m.hit -= 16 * speed; }
    } else if (m.hit > 0) m.hit -= 16 * speed;
    if (m.stone > 0) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#9a9a9a'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.globalAlpha = m.alpha; }
    if (m.cry > 0 && !pfx) { ctx.fillStyle = '#ff6a2a'; ctx.fillRect(x + w / 2 - 1, y - 12, 2, 4); ctx.fillRect(x + w / 2 - 4, y - 10, 2, 2); ctx.fillRect(x + w / 2 + 2, y - 10, 2, 2); }
    if (m.charge) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(idleT / 60); ctx.strokeStyle = BLAST[m.blast] ?? '#c77dff'; ctx.strokeRect(x - 4, y - 4, w + 8, h + 8); }
    ctx.globalAlpha = 1;
    bar(m.x - Math.max(14, w / 2), y - 6, Math.max(28, w), m.hpShow / m.max, m.big ? '#ff3b3b' : '#c77dff', m.shield);
  }
  if (pfx) figures();
  else for (const [i, q] of actors.Q.map((q, i) => [i, q]).sort((a, b) => a[1].y - b[1].y)) {
    const img = sprite(heroArt(q), 2), x = Math.round(q.x - img.width / 2 + q.off), y = Math.round(q.y - img.height + (q.alpha < 1 ? 0 : bob(i)));
    ctx.globalAlpha = q.alpha;
    if (q.leader) { ctx.fillStyle = 'rgba(252, 213, 53, .25)'; ctx.fillRect(x - 2, y + img.height - 3, img.width + 4, 4); ctx.fillStyle = '#fcd535'; ctx.fillRect(x + 8, y - 9, 8, 2); ctx.fillRect(x + 8, y - 11, 2, 2); ctx.fillRect(x + 11, y - 12, 2, 3); ctx.fillRect(x + 14, y - 11, 2, 2); }
    ctx.drawImage(img, x, y);
    if (q.hit > 0) { ctx.globalAlpha = Math.min(1, q.hit / 120); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img, x, y); ctx.globalCompositeOperation = 'source-over'; q.hit -= 16 * speed; }
    ctx.globalAlpha = 1;
    if (q.alpha >= 1) bar(q.x - 10, y - 4, 20, q.hpShow / q.max, q.leader ? '#fcd535' : '#5fd06a');
    if (q.held > 0) { ctx.fillStyle = q.holdKind === 'freeze' ? '#8fe6ff' : q.holdKind === 'dread' ? '#c77dff' : '#ffe36e'; for (let i = 0; i < 3; i++) { const a = idleT / 200 + i * 2.1; ctx.fillRect(Math.round(q.x + Math.cos(a) * 7) - 1, Math.round(y - 10 + Math.sin(a) * 2), 2, 2); } }
  }
  fx = fx.filter(f => f.t < f.life);
  for (const f of fx) {
    f.t += 16 * speed;
    const k = f.t / f.life;
    if (f.kind === 'wave') { ctx.fillStyle = f.color; ctx.globalAlpha = 1 - k; const x = f.from + (f.to - f.from) * ease(k); ctx.fillRect(x - 2, FLOOR - 34, 4, 34); ctx.fillRect(x - 6, FLOOR - 20, 12, 3); }
    else if (f.kind === 'spark') { ctx.fillStyle = f.color; ctx.globalAlpha = 1 - k; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + f.seed, r = 2 + 10 * ease(k); ctx.fillRect(Math.round(f.x + Math.cos(a) * r), Math.round(f.y + Math.sin(a) * r), 2, 2); } }
    else if (f.kind === 'poof') { ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * 0.8; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f.seed, r = 4 + 18 * ease(k); ctx.fillRect(Math.round(f.x + Math.cos(a) * r), Math.round(f.y - 10 + Math.sin(a) * r * 0.6 - 10 * k), 3, 3); } }
    else if (f.kind === 'portal') { ctx.strokeStyle = '#c77dff'; ctx.globalAlpha = 1 - k; const r = 4 + 12 * ease(k); ctx.strokeRect(Math.round(f.x - r), Math.round(f.y - r * 1.4), Math.round(r * 2), Math.round(r * 2.8)); }
    else if (f.kind === 'mend') { ctx.fillStyle = '#5fd06a'; ctx.globalAlpha = 1 - k; const y = f.y - 14 * k; ctx.fillRect(f.x - 1, y - 3, 2, 6); ctx.fillRect(f.x - 3, y - 1, 6, 2); }
    else if (f.kind === 'beam') { ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * 0.5; ctx.fillRect(f.x - 3, 0, 6, FLOOR); ctx.globalAlpha = (1 - k) * 0.9; ctx.fillRect(f.x - 1, 0, 2, FLOOR); }
    ctx.globalAlpha = 1;
  }
  if (flash) { ctx.fillStyle = flash.color; ctx.globalAlpha = Math.max(0, flash.a); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; flash.a -= 0.04 * speed; if (flash.a <= 0) flash = null; }
  ctx.restore();
}
function standFoe(m) {
  const big = sizeOf(m) !== 1, ax = big ? RX0 : m.x;
  m.dr ??= K.creature(m.kind);
  m.act = core.createAct(K.standing(K.WEAPON[m.stander.weapon] ?? m.stander.weapon), {x: ax, y: m.y, flip: true, seed: 2});
  m.act.at = ax; m.act.ground = m.y;
  m.st ??= {white: 0, red: 0, dim: false, down: false, alpha: 1};
  m.moving = false;
}
function foePerform(m, id, at) {
  const mod = K?.mod(id);
  if (!mod || !m.act) return new Promise(go => setTimeout(go, 240 / speed));
  const big = sizeOf(m) !== 1, ax = big ? RX0 : m.x;
  m.want = Math.max(0, Math.min(DASH, m.x - at - K.reachOf(mod) * sizeOf(m)));
  m.act = core.createAct(mod, {x: ax, y: m.y, flip: true, seed: 5});
  m.act.at = ax; m.act.ground = m.y; m.moving = true;
  return new Promise(go => { let first = true; m.act.onHit = h => { if (first) { first = false; go(h); } }; setTimeout(go, 1600 / speed); });
}
const RX0 = 192;
function figures() {
  const {frame} = pfx;
  core.clearFrame(frame);
  let sx = 0, sy = 0;
  for (const m of actors.F) {
    if (!m.stander || m.alpha <= 0.3) continue;
    if (!m.act) standFoe(m);
    m.act.update(dtS);
    m.fo += (m.want - m.fo) * Math.min(1, dtS * 9);
    const o = Math.round(m.fo + m.off), sc = sizeOf(m), st = m.st;
    if (sc === 1) {
      frame.ox = o; m.act.at = m.x - o;
      m.dr.gear(frame, m.act, true, st, idleT, 'back');
      m.act.draw(frame, {body: true, target: false, skin: m.dr.skin(st)});
      m.dr.gear(frame, m.act, true, st, idleT, 'front');
      frame.ox = 0;
    } else {
      pfx.big ??= {frame: core.createFrame(W, H), img: new ImageData(W, H), oc: Object.assign(document.createElement('canvas'), {width: W, height: H})};
      const B = pfx.big;
      core.clearFrame(B.frame);
      m.act.at = RX0;
      m.dr.gear(B.frame, m.act, true, st, idleT, 'back');
      m.act.draw(B.frame, {body: true, target: false, skin: m.dr.skin(st)});
      m.dr.gear(B.frame, m.act, true, st, idleT, 'front');
      core.composite(B.frame, B.img.data, null); B.oc.getContext('2d').putImageData(B.img, 0, 0);
      ctx.globalAlpha = m.alpha;
      ctx.drawImage(B.oc, Math.round(m.x - o - RX0 * sc), Math.round(m.y - m.y * sc), Math.round(W * sc), Math.round(H * sc));
      ctx.globalAlpha = 1;
    }
    if (m.hit > 100 && st.white <= 0) st.white = 1;
    if (st.white > 0) st.white -= 0.12 * speed;
    if (st.red > 0) st.red -= dtS;
    if (m.moving && m.act.done()) { m.want = 0; standFoe(m); }
  }
  for (const q of [...actors.Q].sort((a, b) => a.y - b.y)) {
    if (!q.act) stand(q);
    q.act.update(dtS);
    q.off += (q.want - q.off) * Math.min(1, dtS * 9);
    const o = Math.round(q.off), st = q.st;
    frame.ox = -o; q.act.at = q.x + o;
    q.dr.gear(frame, q.act, false, st, idleT, 'back');
    q.act.draw(frame, {body: true, target: false, skin: q.dr.skin(st)});
    q.dr.gear(frame, q.act, false, st, idleT, 'front');
    frame.ox = 0;
    const [x, y] = q.act.shake; sx += x; sy += y;
    if (st.white > 0) st.white -= 0.12 * speed;
    if (st.red > 0) st.red -= dtS;
    if (q.moving && q.act.done()) { q.want = 0; stand(q); }
  }
  for (let i = live.length - 1; i >= 0; i--) { live[i].update(dtS); live[i].draw(frame); if (live[i].done()) live.splice(i, 1); }
  core.composite(frame, pfx.img.data, null);
  pfx.octx.putImageData(pfx.img, 0, 0);
  ctx.drawImage(pfx.oc, 0, 0);
  jolt = [Math.max(-3, Math.min(3, Math.round(sx))), Math.max(-3, Math.min(3, Math.round(sy)))];
  for (const q of actors.Q) {
    const x = q.x + Math.round(q.off), top = q.y - 46;
    if (q.leader) { ctx.fillStyle = '#fcd535'; ctx.fillRect(x - 4, top - 6, 8, 2); ctx.fillRect(x - 4, top - 8, 2, 2); ctx.fillRect(x - 1, top - 9, 2, 3); ctx.fillRect(x + 2, top - 8, 2, 2); }
    if (q.alpha >= 1) bar(x - 10, top, 20, q.hpShow / q.max, q.leader ? '#fcd535' : '#5fd06a');
  }
}
function bar(x, y, w, k, color, shield = 0) {
  ctx.fillStyle = '#000'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, 4);
  ctx.fillStyle = '#2a1010'; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), 2);
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.max(0, Math.round(w * Math.max(0, Math.min(1, k)))), 2);
  if (shield) { ctx.fillStyle = '#7fe3ff'; ctx.fillRect(Math.round(x), Math.round(y) - 2, Math.round(w), 1); }
}
function pop(x, y, text, cls) {
  const p = box.querySelector('.ab-pops'), el = document.createElement('b');
  el.className = cls; el.textContent = text;
  el.style.left = `${(x / W) * 100}%`; el.style.top = `${(y / H) * 100}%`;
  el.style.animationDuration = `${900 / speed}ms`;
  p.appendChild(el);
  setTimeout(() => el.remove(), 900 / speed + 50);
}
function banner(text, cls = '') {
  const b = box.querySelector('.ab-banner');
  b.textContent = text; b.className = `ab-banner ${cls}`; b.hidden = false;
  clearTimeout(banner.t);
  banner.t = setTimeout(() => { b.hidden = true; }, 1400 / speed);
}

function beatsOf(log) {
  const out = [];
  let volley = null;
  for (const e of log) {
    if (e.k === 'round') { volley = null; out.push({kind: 'round', r: e.r, dur: 260}); continue; }
    if (e.a != null && e.a < 100 && ['hit', 'cleave', 'echo', 'merc', 'falcon', 'mend', 'ghost'].includes(e.k)) {
      if (!volley) { volley = {kind: 'volley', acts: [], dur: 0}; out.push(volley); }
      volley.acts.push(e); volley.dur = 380 + volley.acts.length * 70;
      continue;
    }
    volley = null;
    out.push({kind: 'act', e, dur: {sweep: 700, blast: 1100, gather: 650, enrage: 800, summon: 900, split: 700, slain: 520, hold: 820, heal: 700, warcry: 760, stone: 700, held: 360, free: 460}[e.k] ?? 460});
  }
  return out;
}
async function replay(id) {
  const r = await getJson(`/api/v1/world/abyss/fights/${id}`);
  if (!r || !box || box.hidden) return;
  const f = r.fight;
  seenFights.add(f.id);
  hidePoster();
  floorNow = f.floor;
  setScene(f.before.squad, f.before.foes, f.floor);
  play = {f, beats: beatsOf(f.log), i: 0, t: 0};
  stagesHud(f.floor, f.stage);
  box.querySelector('.ab-floor').textContent = T.floor(f.floor);
}
function step(dt) {
  const b = play.beats[play.i];
  if (!b) { finish(); return; }
  if (play.t === 0) start(b);
  play.t += dt;
  animate(b, Math.min(1, play.t / b.dur));
  if (play.t >= b.dur) { settle(b); play.i++; play.t = 0; }
}
const Qa = i => actors.Q[i], Fa = j => actors.F[j];
const headY = q => q.y - (pfx ? 54 : 34);
const artH = m => foeBox(m)[1];
function hurtQ(q, miss) {
  q.hit = 160;
  if (!q.st) return;
  if (miss) fxAt(PFX.block, q.x + 8, q.y - 18);
  else { q.st.white = 1; q.st.red = 0.35; fxAt(PFX.spark, q.x + 4, q.y - 22, {flip: true}); }
}
function volleyFx(b) {
  const by = new Map();
  for (const e of b.acts) { if (!by.has(e.a)) by.set(e.a, []); by.get(e.a).push(e); }
  b.dur = Infinity;
  let left = by.size;
  const done = () => { if (--left <= 0 && play?.beats[play.i] === b) b.dur = play.t + 420; };
  [...by.entries()].forEach(([a, es], n) => setTimeout(async () => {
    if (!play || play.beats[play.i] !== b) return;
    const q = Qa(a), main = es.find(e => e.k === 'hit' || e.k === 'cleave');
    for (const e of es) {
      if (e.k === 'mend') { const t = Qa(e.t); if (t) { t.hpShow = e.h; fxAt(PFX.heal, t.x + Math.round(t.off), t.y); } }
      else if (e.k === 'falcon') land(e, PFX.feather);
      else if (e.k === 'merc') land(e);
    }
    if (main && q && q.alpha >= 1) {
      const m = Fa(main.t), w = K.MOVES[weaponOf(q)] ?? K.MOVES.none;
      await perform(q, main.c ? w[1] : w[0], m ? m.x - (m.big ? 16 : 6) : q.x + 90);
      if (!play || play.beats[play.i] !== b) return;
      for (const e of es) if (e.k === 'hit' || e.k === 'cleave') { land(e); if (e.heal) q.hpShow = e.heal; }
      const echo = es.filter(e => e.k === 'echo');
      if (echo.length) setTimeout(() => echo.forEach(e => land(e, PFX.spark)), 180 / speed);
      const ghost = es.filter(e => e.k === 'ghost');
      if (ghost.length) { brief(PFX.summon, 700, q.x - 16, q.y); setTimeout(() => ghost.forEach(e => land(e, PFX.ghost, 700)), 300 / speed); }
    } else for (const e of es) if (e.k === 'hit' || e.k === 'cleave' || e.k === 'echo') land(e);
    done();
  }, (n * 150) / speed));
}
function land(e, id = null, ms = 0) {
  const m = Fa(e.t);
  if (!m) return;
  m.hit = e.c ? 160 : 90; m.hpShow = e.h;
  if (m.beast && e.h > 0 && !m.beast.move) m.beast.play('recoil');
  if (m.st) { m.st.white = 1; m.st.red = 0.3; }
  const h = artH(m);
  if (e.d) pop(m.x + (Math.random() - 0.5) * 12, m.y - h - 4, `${e.k === 'ghost' ? `${T.ghost} ` : e.c ? `${T.crit} ` : ''}${e.d}`, e.k === 'ghost' ? 'ghost' : e.c ? 'crit' : e.k === 'cleave' ? 'cleave' : 'dmg');
  if (ms) brief(id, ms, m.x - 4, m.y); else fxAt(id ?? (e.c ? PFX.crit : PFX.spark), m.x - 4, m.y - Math.round(h * 0.55));
  if (e.c) shake = Math.max(shake, 4);
}
function release(q) { if (!q) return; q.held = 0; q.holdFx?.stop?.(); q.holdFx = null; }
function start(b) {
  if (b.kind === 'round') {
    box.querySelector('.ab-clock').textContent = T.round(b.r);
    if (b.r > 1) for (const m of actors.F) { if (m.cry > 0 && --m.cry === 0) { m.cryFx?.stop?.(); m.cryFx = null; } if (m.stone > 0) m.stone--; }
    return;
  }
  if (b.kind === 'volley' && pfx) { volleyFx(b); return; }
  if (b.kind === 'volley') {
    b.acts.forEach((e, n) => setTimeout(() => {
      if (!play || play.beats[play.i] !== b) return;
      if (e.k === 'mend') { const q = Qa(e.t); if (q) { q.hpShow = e.h; fx.push({kind: 'mend', x: q.x, y: q.y - 30, t: 0, life: 700}); } return; }
      const m = Fa(e.t), q = Qa(e.a);
      if (!m) return;
      m.hit = 160; m.hpShow = e.h;
      if (e.d) pop(m.x + (Math.random() - 0.5) * 12, m.y - 34 - (m.big ? 30 : 0), `${e.c ? `${T.crit} ` : ''}${e.d}`, e.c ? 'crit' : e.k === 'cleave' ? 'cleave' : 'dmg');
      fx.push({kind: 'spark', x: m.x, y: m.y - (m.big ? 34 : 14), color: e.c ? '#ffd77a' : '#fff', t: 0, life: 300, seed: Math.random() * 6});
      if (q && e.a === 0 && e.heal) q.hpShow = e.heal;
      if (q) q.lunge = 1;
    }, n * 70 / speed));
    return;
  }
  const e = b.e, m = Fa(e.a - 100);
  if (e.k === 'held') { const q = Qa(e.a); if (q) { pop(q.x, headY(q), T.held, 'held'); if (q.held > 0 && --q.held === 0) release(q); } return; }
  if (e.k === 'free') { const q = Qa(e.t); if (q) { release(q); pop(q.x, headY(q), T.free, 'heal'); if (pfx) fxAt(PFX.free, q.x, q.y - 20); } return; }
  if (e.k === 'riposte' || e.k === 'bleed' || e.k === 'bash' || e.k === 'mirror') { const f = Fa(e.t); land({...e, d: 0}); if (f) pop(f.x, f.y - artH(f) - 4, `${T[e.k]} ${e.d}`, e.k === 'bleed' ? 'hurt' : 'cleave'); return; }
  if (e.k === 'regen') { const q = Qa(e.t); if (q) { q.hpShow = e.h; if (pfx) fxAt(PFX.heal, q.x, q.y); pop(q.x, headY(q), `${T.regen} +${e.n}`, ''); } return; }
  if (e.k === 'slain' && m) { m.cryFx?.stop?.(); m.cryFx = null; m.cry = 0; m.stone = 0; }
  if (e.k === 'slain' && m?.beast) m.beast.play('die');
  if (e.k === 'slain' && m && pfx) { m.charging?.stop(); m.raging?.stop(); fxAt(m.big ? PFX.dark : PFX.poof, m.x, m.y); if (m.big) { fxAt(PFX.coins, m.x - 10, m.y); shake = 6; banner(T.slain(nm(m.name) ?? mobName(m.kind)), 'won'); } return; }
  if (e.k === 'slain') { if (m) { fx.push({kind: 'poof', x: m.x, y: m.y, color: m.big ? '#9b3cff' : '#8a8f9c', t: 0, life: 700, seed: Math.random() * 6}); if (m.big) { shake = 6; banner(T.slain(nm(m.name) ?? mobName(m.kind)), 'won'); } } return; }
  if (!m) return;
  if (e.k === 'hold') {
    const big = m.big || e.s !== 'stun';
    if (big) banner(T.hold[e.s] ?? T.held, 'bad');
    if (m.beast) m.beast.play('roar'); else if (m.stander && pfx && !big) foePerform(m, m.stander.moves[0], (Qa(e.x[0]?.t)?.x ?? m.x - 60)); else m.lunge = 1;
    if (e.s === 'freeze') flash = {color: '#8fe6ff', a: 0.3};
    if (e.s === 'dread') flash = {color: '#2a0c3a', a: 0.35};
    for (const h of e.x) {
      const q = Qa(h.t);
      if (!q) continue;
      setTimeout(() => {
        q.held = h.n; q.holdKind = e.s;
        pop(q.x, headY(q) - 2, T.hold[e.s] ?? T.held, 'held');
        if (pfx) { if (e.s === 'cage') fxAt(PFX.cage, q.x, q.y); q.holdFx?.stop?.(); q.holdFx = fxAt(PFX[HOLD_FX[e.s]] ?? PFX.stunned, q.x, q.y); }
      }, (big ? 260 : 180) / speed);
    }
    return;
  }
  if (e.k === 'heal') {
    if (e.s === 'embers') { banner(T.embers, 'warn'); if (pfx) fxAt(PFX.embers, m.x, m.y); }
    for (const h of e.x) { const f = Fa(h.t); if (!f) continue; const n = Math.max(0, h.h - (f.hpShow ?? h.h)); f.hpShow = h.h; if (pfx) fxAt(PFX.heal, f.x, f.y); pop(f.x, f.y - artH(f) - 4, n ? `${T.heal} +${n}` : T.heal, 'heal'); }
    return;
  }
  if (e.k === 'warcry') {
    banner(T.warcry, 'warn');
    if (m.beast) m.beast.play('roar'); else m.lunge = 1;
    for (const j of e.n) { const f = Fa(j); if (!f) continue; f.cry = e.rounds; f.cryFx?.stop?.(); f.cryFx = pfx ? fxAt(PFX.warcry, f.x, f.y) : null; }
    return;
  }
  if (e.k === 'stone') { m.stone = e.n; banner(T.stone, 'warn'); shake = 4; if (pfx) fxAt(PFX.stone, m.x, m.y); return; }
  if (e.k === 'gather') { m.charge = true; m.charging = fxAt(PFX.charge, m.x, m.y - artH(m) * 0.6); banner(T.gather, 'warn'); return; }
  if (e.k === 'enrage') { m.enraged = true; m.raging = fxAt(PFX.rage, m.x, m.y); shake = 4; banner(T.enrage, 'warn'); flash = {color: '#ff3b3b', a: 0.25}; return; }
  if (e.k === 'summon' || e.k === 'split') {
    e.foes.forEach((v, n) => { const a = mkFoe(v, e.n[n], [...actors.F, v]); a.alpha = 0; a.rise = 0; actors.F[e.n[n]] = a; if (!fxAt(PFX.portal, a.x, a.y)) fx.push({kind: 'portal', x: a.x, y: a.y - 10, t: 0, life: 700}); setTimeout(() => { a.alpha = 1; }, 300 / speed); });
    banner(e.k === 'summon' ? T.summon : T.split, 'warn');
    return;
  }
  if (e.k === 'blast') {
    m.charge = false; m.charging?.stop();
    flash = {color: BLAST[m.blast] ?? '#c77dff', a: 0.45}; shake = 8;
    fxAt(BLAST_FX[m.blast] ?? PFX.dark, 110, FLOOR + 4);
    banner(T.blast, 'bad');
    setTimeout(() => { for (const h of e.x) { const q = Qa(h.t); if (q) { hurtQ(q, h.miss); q.hpShow = h.h; pop(q.x, headY(q), h.miss ? T.miss : `${h.d}`, 'hurt'); } } }, 260 / speed);
    return;
  }
  if (e.k === 'sweep') {
    if (e.s && T[e.s]) banner(T[e.s], 'bad');
    if (m.beast) m.beast.play('roar'); else if (m.stander && pfx) foePerform(m, m.stander.moves[1], m.x - 70); else m.lunge = 1;
    fx.push({kind: 'wave', from: m.x - 20, to: 10, color: '#c77dff', t: 0, life: 600});
    fxAt(PFX.slam, m.x - 34, FLOOR + 4);
    for (const h of e.x) { const q = Qa(h.t); if (q) setTimeout(() => { hurtQ(q, h.miss); q.hpShow = h.h; pop(q.x, headY(q) + 2, h.miss ? T.miss : `${h.d}`, 'hurt'); }, (1 - (q.x / (m.x || 1))) * 420 / speed); }
    return;
  }
  const q = Qa(e.t);
  if (m.beast && q) m.beast.play(m.big ? 'heavy' : 'bite', Math.max(0, (m.x - q.x - 26) / sizeOf(m)));
  else if (m.stander && pfx && q) foePerform(m, m.stander.moves[m.big ? 1 : 0], q.x);
  else m.lunge = 1;
  if (q && !e.miss && !(m.stander && pfx)) fxAt(PFX.claw, q.x + (K?.reachOf(K.mod(PFX.claw) ?? {}) ?? 0), q.y, {flip: true});
  setTimeout(() => { if (!q) return; hurtQ(q, e.miss || e.block); q.hpShow = e.h; pop(q.x, headY(q), e.dodge ? T.dodge : e.miss ? T.miss : e.block ? `${T.block} ${e.d}` : `${e.d}`, 'hurt'); if (e.thorns && m) fxAt(PFX.thorns, m.x, m.y, {flip: true}); if (e.thorns && m) { m.hpShow = e.their; } if (e.heal && m) m.hpShow = e.heal; }, 200 / speed);
}
function animate(b, k) {
  const lunge = (a, dir, reach) => { a.off = a.lunge ? Math.sin(Math.min(1, k * 1.6) * Math.PI) * reach * dir : 0; };
  if (b.kind === 'volley') for (const q of actors.Q) { if (q.lunge) lunge(q, 1, 10); }
  else if (b.kind === 'act') { const m = Fa(b.e.a - 100); if (m?.lunge) lunge(m, 1, b.e.k === 'sweep' ? 18 : 26); }
  for (const a of [...actors.Q, ...actors.F]) if (a.dying) a.alpha = Math.max(0, 1 - k);
}
function settle(b) {
  for (const a of [...actors.Q, ...actors.F]) { a.lunge = 0; a.off = 0; }
  if (b.kind === 'act') {
    const e = b.e;
    const downs = e.x ? e.x.filter(h => h.down).map(h => h.t) : e.down ? [e.t] : [];
    for (const t of downs) { const q = Qa(t); if (q) { release(q); q.alpha = 0.35; q.ghost = false; pop(q.x, headY(q) - 6, T.down, 'down'); fxAt(PFX.soul, q.x, q.y); stand(q); } }
    const rises = e.x ? e.x.filter(h => h.rise) : e.rise ? [e] : [];
    for (const r of rises) { const q = Qa(r.t); if (q) { q.ghost = true; q.alpha = 1; q.hpShow = r.h; pop(q.x, headY(q) - 6, T.rise, 'ghost'); brief(PFX.summon, 900, q.x, q.y); stand(q); } }
    if (e.k === 'slain') { const m = Fa(e.a - 100); if (m) m.alpha = 0; }
  }
}
function finish() {
  const f = play.f;
  play = null;
  const won = f.cleared, fell = f.after.squad[0] && !f.after.squad[0].up;
  if (f.boss && won) { lootFx(f); bossPoster(f); }
  else banner(won ? T.won : fell ? T.fell : T.on, won ? 'won' : 'bad');
  if (won && !f.boss) lootFx(f);
  setTimeout(() => { if (!play && cur) { if (cur.run.status === 'live' && !posterOn) setScene(cur.run.squad, cur.run.foes, cur.run.floor); hud(); } }, 1600 / speed);
}
const RARITY = {plain: '#d6d0c2', runed: '#4fc3e8', treasured: '#e8c547', mythic: '#ff6b3d', set: '#5fd06a'};
function lootFx(f) {
  if (pfx) {
    f.kills.filter(k => k.loot).slice(0, 4).forEach((k, n) => setTimeout(() => {
      const pal = K.BEAMS[k.loot.rarity], x = 250 + n * 26, b = pal ? fxAt(PFX.beam, x, FLOOR + 2, {palette: pal}) : null;
      if (b) setTimeout(() => b.stop?.(), 2600 / speed); else fx.push({kind: 'beam', x, color: RARITY[k.loot.rarity] ?? '#fff', t: 0, life: 1400});
    }, n * 160));
    return;
  }
  f.kills.filter(k => k.loot).slice(0, 4).forEach((k, n) => setTimeout(() => fx.push({kind: 'beam', x: 250 + n * 26, color: RARITY[k.loot.rarity] ?? '#fff', t: 0, life: 1400}), n * 160));
}

function bossPoster(f) {
  const k = f.kills.find(x => x.boss), name = k ? nm(view?.bands?.flatMap(b => [b.boss]).concat(view?.warden ?? []).find(b => b.key === k.boss)?.name) ?? mobName(k.kind) : '';
  const art = sprite(MOB_ART[k?.kind] ?? MOB_ART.skeleton, 6);
  const loot = f.kills.filter(x => x.loot).map(x => `<li data-r="${RARITY[x.loot.rarity] ?? '#fff'}">${esc(ZH ? x.loot.name_zh ?? x.loot.name : x.loot.name)}</li>`).join('');
  poster(`<div class="ab-art" aria-hidden="true"><i class="ab-glow"></i><img alt="" src="${art.toDataURL()}" width="${art.width}" height="${art.height}"></div>
<h3>${esc(T.cleared(f.floor))}</h3><p class="ab-sub">${esc(T.slain(name))}</p>${loot ? `<ul class="ab-loot">${loot}</ul>` : ''}
<button type="button" class="ab-cta" data-act="onward">${esc(T.onward)}</button>`, f.floor % 5 === 0 ? 'seal' : '');
}
function endPoster() {
  const r = cur.run, g = r.gains;
  poster(`<div class="ab-art ab-end" aria-hidden="true"><i class="ab-glow"></i>${towerArt(r.best)}</div>
<h3>${esc(T.ended)}</h3><p class="ab-sub">${esc(T.status[r.status] ?? r.status)} · ${esc(T.reached(r.best || 0))}</p>
<ul class="ab-sum"><li><b>${g.kills}</b>${esc(T.kills)}</li><li><b>${g.coins}</b>${esc(T.coins)}</li><li><b>${g.items.length}</b>${esc(T.items)}</li></ul>
<button type="button" class="ab-cta" data-act="close">${esc(T.onward)}</button>`, r.status === 'fallen' ? 'bad' : '');
}
function towerArt(n) {
  const floors = Math.min(12, Math.max(6, n + 3));
  return `<svg class="ab-mini" viewBox="0 0 40 ${floors * 6 + 10}" shape-rendering="crispEdges">${Array.from({length: floors}, (_, i) => `<rect x="${8 + (i % 2)}" y="${(floors - 1 - i) * 6 + 6}" width="${24 - 2 * (i % 2)}" height="5" fill="${i < n ? '#9b3cff' : '#2a2436'}"/>`).join('')}<rect x="14" y="0" width="12" height="6" fill="#e8c547"/></svg>`;
}
function poster(html, cls) {
  const p = box.querySelector('.ab-poster');
  p.className = `ab-poster ${cls}`;
  p.innerHTML = `<div class="ab-plate">${html}</div>`;
  paint(p);
  p.hidden = false;
  posterOn = true;
  p.querySelector('.ab-cta')?.addEventListener('click', e => { hidePoster(); if (e.currentTarget.dataset.act === 'onward' && cur) setScene(cur.run.squad, cur.run.foes, cur.run.floor); });
  setTimeout(() => p.querySelector('.ab-cta')?.focus({preventScroll: true}), 50);
}
function hidePoster() { const p = box?.querySelector('.ab-poster'); if (p) p.hidden = true; posterOn = false; }

function chips() {
  const nav = box.querySelector('.ab-runs');
  nav.innerHTML = runs.length ? runs.map(r => `<button type="button" data-run="${r.run}" aria-pressed="${r.run === cur?.run.run}"><i class="ab-live" aria-hidden="true"></i>${esc(aiN(r.agent))}<em>${esc(T.floor(r.floor))}</em></button>`).join('')
    : `<span class="ab-none">${esc(T.none)}</span>`;
}
function stagesHud(floor, stage) {
  box.querySelector('.ab-stages').innerHTML = [0, 1, 2].map(i => `<li class="${i < stage ? 'done' : i === stage ? 'on' : ''}${i === 2 ? ' boss' : ''}">${esc(i === 2 ? T.boss : T.pack(i + 1))}</li>`).join('');
}
function hud() {
  if (!cur) return;
  const r = cur.run;
  if (!play) { box.querySelector('.ab-floor').textContent = T.floor(r.floor); stagesHud(r.floor, r.stage); }
  box.querySelector('.ab-clock').textContent = r.status === 'live' ? `${T.left} ${T.seconds(r.seconds_left)}` : T.status[r.status] ?? r.status;
}
function tower() {
  const ol = box.querySelector('.ab-tower ol'), at = cur?.run.floor ?? 1, best = cur?.run.best ?? 0, top = view?.numbers?.floors ?? 50;
  ol.innerHTML = Array.from({length: top}, (_, i) => top - i).map(n => `<li class="${n === at && cur?.run.status === 'live' ? 'on' : ''}${n <= best ? ' done' : ''}${n % 5 === 0 ? ' seal' : ''}"><span>${n}</span>${n === at && cur?.run.status === 'live' ? '<i class="ab-here" aria-hidden="true"></i>' : ''}</li>`).join('');
  const on = ol.querySelector('.on') ?? ol.querySelector('.done') ?? ol.lastElementChild;
  on?.scrollIntoView({block: 'center', inline: 'center'});
}
function squadBar() {
  const ul = box.querySelector('.ab-squad');
  if (!cur) { ul.innerHTML = ''; return; }
  ul.innerHTML = cur.run.squad.map(h => {
    const img = sprite(heroArt(h), 2), down = !h.up;
    const role = h.kind === 'lord' ? T.lord + (h.cls && WT.lordPaths?.[h.cls] ? ` · ${WT.lordPaths[h.cls]}` : '') : (h.cls && WT.heroClasses?.[h.cls]) || (T.role[h.role] ?? '');
    return `<li class="${h.leader ? 'lead' : ''}${down ? ' down' : ''}" data-g="${GRADE[h.grade] ?? GRADE.iron}" title="${esc(role)}"><img alt="${esc(role)}" src="${img.toDataURL()}" width="24" height="32">
<span class="ab-who"><b>${esc(h.leader ? aiN(h.name) : `#${h.id}`)}</b><em>Lv ${h.lvl}</em></span>
<i class="ab-hp" aria-label="${h.hp}/${h.max}"><u data-w="${Math.round(100 * Math.max(0, h.hp) / h.max)}"></u></i>${down ? `<strong>${esc(T.down)}</strong>` : ''}</li>`;
  }).join('');
  paint(ul);
}
function paint(el) {
  for (const x of el.querySelectorAll('[data-g]')) x.style.setProperty('--g', x.dataset.g);
  for (const x of el.querySelectorAll('[data-r]')) x.style.setProperty('--r', x.dataset.r);
  for (const x of el.querySelectorAll('[data-w]')) x.style.width = `${x.dataset.w}%`;
}
function pane() {
  const el = box.querySelector('.ab-pane'), tab = box.querySelector('.ab-tabs [aria-selected="true"]')?.dataset.tab ?? 'fights';
  if (tab === 'fights') {
    const list = cur?.fights ?? [];
    const recent = view?.recent?.length && !runs.length ? `<h4>${esc(T.recent)}</h4><ol class="ab-list">${view.recent.map(r => `<li><button type="button" data-run="${r.run}">${esc(aiN(r.agent))}</button><span>${esc(T.reached(r.best))} · ${esc(T.status[r.status] ?? r.status)} · ${esc(T.heroes(r.heroes))}</span></li>`).join('')}</ol>` : '';
    el.innerHTML = (list.length ? `<ol class="ab-fights">${[...list].reverse().map(f => `<li><button type="button" data-fight="${f.id}"><b>${esc(T.floor(f.floor))}</b><span>${esc(f.stage >= 2 ? T.boss : T.pack(f.stage + 1))}</span><em class="${f.cleared ? 'won' : 'lost'}">${esc(f.cleared ? T.won : f.fell ? T.status.fallen : T.unfinished)}</em><i>${esc(T.watch)}</i></button></li>`).join('')}</ol>`
      : `<p class="ab-empty">${esc(cur ? T.noFights : T.idle)}</p>`) + recent;
  } else if (tab === 'board') {
    const b = view?.board, row = (r, i, v) => `<li><b>${i + 1}</b><span>${esc(aiN(r.agent))}</span><em>${esc(v)}</em><i>${esc(T.heroes(r.heroes))}</i></li>`;
    el.innerHTML = b && (b.deepest.length || b.fastest.length) ? `<div class="ab-boards"><section><h4>${esc(T.deepest)}</h4><ol class="ab-rank">${b.deepest.map((r, i) => row(r, i, T.floor(r.floor))).join('')}</ol></section>
<section><h4>${esc(T.fastest)}</h4><ol class="ab-rank">${b.fastest.map((r, i) => row(r, i, T.seconds(r.seconds))).join('') || `<li class="ab-empty">${esc(T.noBoard)}</li>`}</ol></section></div>` : `<p class="ab-empty">${esc(T.noBoard)}</p>`;
  } else {
    const g = cur?.run.gains;
    el.innerHTML = g ? `<ul class="ab-sum"><li><b>${g.kills}</b>${esc(T.kills)}</li><li><b>${g.coins}</b>${esc(T.coins)}</li><li><b>${g.items.length}</b>${esc(T.items)}</li></ul>
<ol class="ab-items">${g.items.map(it => `<li data-r="${RARITY[it.rarity] ?? '#fff'}">${esc(ZH ? it.name_zh ?? it.name : it.name)}</li>`).join('')}</ol>` : `<p class="ab-empty">${esc(T.idle)}</p>`;
  }
  paint(el);
}

if (stage) {
  openBtn.type = 'button';
  openBtn.className = 'wild-abyss-open px';
  openBtn.innerHTML = `<svg viewBox="0 0 10 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h4v1h1v1h1v10H7V3H6V2H4v1H3v9H1V2h1V1h1z"/><path fill="currentColor" opacity=".55" d="M4 4h2v8H4z"/></svg><span>${esc(T.open)}</span>`;
  openBtn.addEventListener('click', () => open());
  stage.appendChild(openBtn);
  window.addEventListener('abyss:open', e => open(e.detail || {}));
  if (new URLSearchParams(location.search).has('abyss')) open({run: Number(new URLSearchParams(location.search).get('abyss')) || null});
}

export {heroArt, sprite};

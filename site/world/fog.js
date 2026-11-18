const root = document.querySelector('.wild'), stage = root?.querySelector('.wild-stage');
const WT = (() => { try { return JSON.parse(document.getElementById('wild-text')?.textContent || '{}'); } catch { return {}; } })();
const ZH = WT.lang === 'zh';
const T = ZH ? {
  title: '迷雾秘境', open: '迷雾秘境', close: '关闭', live: '直播中', recent: '最近', week: '本周', none: '此刻没有人在雾中',
  idle: '营地可进入。一名英雄空降到随机生成的三层迷雾里，搜刮、战斗，活着撤离才能带走战利品。', layer: ['浅雾', '浓雾', '永夜'],
  hp: '生命', oil: '灯油', tide: '雾潮', bag: '背包', pouch: '安全袋', boons: '增益', curses: '诅咒', kills: '击杀', searched: '搜刮', worth: '价值',
  status: {live: '探索中', out: '撤离成功', lost: '迷失', timeout: '超时', quit: '放弃'}, replay: '回放中', outTitle: '撤离成功', lostTitle: '迷失在雾中',
  outLine: (n, c) => `带出 ${n} 件战利品${c ? `，${c} 金币` : ''}`, lostLine: n => (n ? `只保住安全袋里的 ${n} 件` : '背包全部遗失'), onward: '继续观战', deepest: '最深',
  noRuns: '还没有记录。', lord: '魔王', things: {start: '落地点', gate: '撤离点', exit: '首领撤离点', paid: '摆渡人', stairs: '下层入口', crate: '木箱', remains: '遗骸', ore: '矿堆', vault: '宝库',
    drop: '空投', pack: '怪群', elite: '精英', boss: '首领', shrine: '增益祭坛', spring: '泉水', fire: '篝火', herbs: '草药', life: '生命祭坛', supply: '补给箱', merchant: '商人', curse: '诅咒祭坛',
    gamble: '赌徒宝箱', surge: '雾潮', rift: '裂隙', scrap: '地图残页', pillar: '光柱'},
  tiles: {'#': '岩壁', '.': '空地', '~': '水', ',': '泥沼', '^': '荆棘', _: '冰面', '=': '木桥', O: '裂隙'}, fogTile: '未探索',
  mode3d: '3D', mode2d: '地图', pause: '暂停', play: '播放', speed: '播放速度', again: '重播', stepOf: (n, m) => `${n} / ${m} 步`, downLine: '更深，更暗，更危险',
  boonGot: '获得增益：', setOn: '流派成型', curseGot: '背负诅咒：', blessed: '魔王受到诅咒祭坛的祝福', leave: '离开', bought: {boon: '买下增益', heal: '买药回满血', oil: '买下灯油', cleanse: '净化诅咒'},
  mimic: '宝箱怪！', oilUp: '+40 灯油', surgeLine: '视野只剩一格', key: '宝库钥匙', exitOpen: '首领倒下，原地出现撤离点', fled: '逃跑', tideLevel: n => `雾潮 ${n} 级`, tideLine: '视野缩小，怪物变强，光柱和空投出现',
  ambush: '伏击！', spotted: '被发现了', golden: '金色祭坛', goldenLine: '雾神的眷顾就在其中', hold: '守住撤离点', met: '遭遇怪物', won: '胜利', dodge: '闪避', miss: '落空', blast: '爆发', enrage: '狂暴', held: '眩晕', coins: '金币', dark: '灯油耗尽', timeUp: '时间耗尽',
} : {
  title: 'The Fog Reach', open: 'Fog Reach', close: 'Close', live: 'Live', recent: 'Latest', week: 'This week', none: 'No one is in the fog now',
  idle: 'Open from the camp. One hero is dropped into three layers of fog drawn for its run: it searches, fights, and keeps its haul only if it gets out alive.', layer: ['Shallow Mist', 'Thick Fog', 'Endless Night'],
  hp: 'Health', oil: 'Oil', tide: 'Tide', bag: 'Bag', pouch: 'Pouch', boons: 'Boons', curses: 'Curses', kills: 'Kills', searched: 'Searched', worth: 'Worth',
  status: {live: 'Exploring', out: 'Got out', lost: 'Lost', timeout: 'Time up', quit: 'Gave up'}, replay: 'Replaying', outTitle: 'Extracted', lostTitle: 'Lost in the fog',
  outLine: (n, c) => `${n} lots brought out${c ? `, ${c} coins` : ''}`, lostLine: n => (n ? `Only the pouch's ${n} kept` : 'The whole bag lost'), onward: 'Watch on', deepest: 'Deepest',
  noRuns: 'Nothing yet.', lord: 'Demon lord', things: {start: 'Landing', gate: 'Way out', exit: 'Boss\'s way out', paid: 'Ferryman', stairs: 'Way down', crate: 'Crate', remains: 'Remains', ore: 'Ore', vault: 'Vault',
    drop: 'Supply drop', pack: 'Pack', elite: 'Elites', boss: 'Boss', shrine: 'Shrine', spring: 'Spring', fire: 'Campfire', herbs: 'Herbs', life: 'Altar of life', supply: 'Supply box', merchant: 'Merchant', curse: 'Curse altar',
    gamble: 'Gambler\'s chest', surge: 'Fog surge', rift: 'Rift', scrap: 'Scrap of map', pillar: 'Pillar of light'},
  tiles: {'#': 'Rock', '.': 'Ground', '~': 'Water', ',': 'Mud', '^': 'Thorns', _: 'Ice', '=': 'Bridge', O: 'Rift'}, fogTile: 'Unexplored',
  mode3d: '3D', mode2d: 'Map', pause: 'Pause', play: 'Play', speed: 'Play speed', again: 'Play again', stepOf: (n, m) => `${n} / ${m} steps`, downLine: 'Deeper, darker, deadlier',
  boonGot: 'Boon: ', setOn: ' set complete', curseGot: 'Cursed: ', blessed: 'The curse altar blesses a demon lord', leave: 'Left be', bought: {boon: 'Bought a boon', heal: 'Bought healing', oil: 'Bought oil', cleanse: 'Cleansed a curse'},
  mimic: 'A mimic!', oilUp: '+40 oil', surgeLine: 'Sight down to one tile', key: 'Vault key', exitOpen: 'The boss falls: a way out opens', fled: 'Fled', tideLevel: n => `Fog tide ${n}`, tideLine: 'Less sight, stronger creatures; a pillar of light and a supply drop',
  ambush: 'Ambush!', spotted: 'Spotted', golden: 'A golden shrine', goldenLine: 'The Grace of the Fog lies on it', hold: 'Hold the way out', met: 'Creatures', won: 'Victory', dodge: 'DODGE', miss: 'MISS', blast: 'BLAST', enrage: 'ENRAGED', held: 'STUNNED', coins: 'coins', dark: 'The oil is out', timeUp: 'Time up',
};
T.zh = ZH; T.layers = T.layer;
Object.assign(T, ZH ? {watchView: '观战', mineView: '我的秘境', back: '返回'} : {watchView: 'Watch', mineView: 'My run', back: 'Back'});
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nm = o => (o && typeof o === 'object' ? (ZH ? o.zh : o.en) ?? o.en : o);
const SIGHT = [3, 2, 1];

const PX = 12;
const TILE = {
  '#': ['#2b3236', '#3d474c', '#1a1f22'], '.': ['#1b2624', '#21302d', '#172120'], '~': ['#0e2c44', '#15405f', '#0a2134'], ',': ['#3a2c1c', '#4a3824', '#2c2014'],
  '^': ['#2a1a22', '#5e2a3c', '#1f1218'], _: ['#7fbfd4', '#b4e2ef', '#5d9fb5'], '=': ['#5a3e22', '#7a5530', '#3e2a16'], O: ['#2a1240', '#9b3cff', '#1a0a2a'],
};
const GLYPH = {
  exit: ['..xx..', '.xwwx.', 'xwwwwx', 'xwwwwx', '.xwwx.', '..xx..'], stairs: ['xxxxxx', '....xx', '..xxxx', '..xx..', 'xxxx..', 'xx....'], chest: ['.xxxx.', 'xxxxxx', 'xwwwwx', 'xxwwxx', 'xxxxxx', 'xxxxxx'],
  bones: ['x....x', '.x..x.', '..xx..', '..xx..', '.x..x.', 'x....x'], ore: ['......', '..x...', '.xwx..', 'xxxxx.', 'xwxxwx', 'xxxxxx'], vault: ['.xxxx.', 'x.ww.x', 'xxxxxx', 'xwxxwx', 'xxwwxx', 'xxxxxx'],
  foe: ['.x..x.', 'xxxxxx', 'xwxxwx', 'xxxxxx', '.xxxx.', '.x..x.'], boss: ['x.xx.x', 'xxxxxx', 'xwxxwx', 'xxxxxx', 'xxxxxx', '.x..x.'], shrine: ['..xx..', '.xwwx.', '..xx..', '..xx..', '.xxxx.', 'xxxxxx'],
  drop: ['xx..xx', 'xwxxwx', '.xwwx.', '.xwwx.', 'xwxxwx', 'xx..xx'], heal: ['..xx..', '..xx..', 'xxwwxx', 'xxwwxx', '..xx..', '..xx..'], fire: ['..x...', '.xwx..', '.xwwx.', 'xwwwx.', 'xxxxxx', '.x..x.'],
  coin: ['.xxxx.', 'xwwwwx', 'xwxxwx', 'xwxxwx', 'xwwwwx', '.xxxx.'], skull: ['.xxxx.', 'xxxxxx', 'xwxxwx', 'xxxxxx', '.x..x.', '.xxxx.'], spark: ['..x...', '..x...', 'xxwxx.', '..x...', '..x...', '......'],
};
const THING = {
  start: ['exit', '#5fe0c8'], gate: ['exit', '#5fe0c8'], exit: ['exit', '#ffd77a'], pillar: ['exit', '#fff1b0'], paid: ['coin', '#f2c94c'], stairs: ['stairs', '#c9a7ff'],
  crate: ['chest', '#b07a3c'], remains: ['bones', '#d8d2bc'], ore: ['ore', '#8fa3b0'], vault: ['vault', '#f2c94c'], drop: ['drop', '#5fe0c8'],
  pack: ['foe', '#e2574c'], elite: ['foe', '#ff9a3c'], boss: ['boss', '#ff3b5c'], shrine: ['shrine', '#c77dff'], spring: ['heal', '#5fd3ff'], fire: ['fire', '#ffb02e'],
  herbs: ['heal', '#7ff09a'], life: ['heal', '#ff7a9c'], supply: ['heal', '#ffd77a'], merchant: ['coin', '#ffd77a'], curse: ['skull', '#b07aff'], gamble: ['chest', '#c77dff'],
  surge: ['spark', '#9fbce8'], rift: ['spark', '#c77dff'], scrap: ['spark', '#e8e2cc'],
};
const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

let play = null, playLoad = null, view = 'watch', hoverRaf = 0;
let box, cv, ctx, open = false, list = {live: [], recent: [], week: []}, cur = null, data = null, tab = 'live', timer = 0, layerShown = null, ended = new Set(), raf = 0, hover = null;
const btn = document.createElement('button');
function build() {
  box = document.createElement('div');
  box.className = 'wild-fog px';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', T.title);
  box.hidden = true;
  box.innerHTML = `<header class="fg-head"><h2>${esc(T.title)}</h2><nav class="fg-runs" aria-label="${esc(T.live)}"></nav>
<div class="fg-switch" role="tablist"><button type="button" role="tab" data-view="watch" aria-selected="true">${esc(T.watchView)}</button><button type="button" role="tab" data-view="mine" aria-selected="false">${esc(T.mineView)}</button></div>
<button type="button" class="fg-x" aria-label="${esc(T.close)}"><svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg></button></header>
<div class="fg-body">
  <section class="fg-view"><div class="fg-map"><canvas class="fg-2d"></canvas><div class="fg-3d" hidden></div><div class="fg-tip" hidden></div>
    <div class="fg-modes" role="tablist"><button type="button" role="tab" data-mode="3d" aria-selected="true">${esc(T.mode3d)}</button><button type="button" role="tab" data-mode="2d" aria-selected="false">${esc(T.mode2d)}</button></div>
    <div class="fg-layers" role="tablist"></div><div class="fg-poster" hidden></div></div><p class="fg-idle">${esc(T.idle)}</p><div class="fp-card" hidden></div></section>
  <aside class="fg-side"></aside>
</div>
<div class="fg-foot"><div class="fg-tabs" role="tablist">${['live', 'recent', 'week'].map(k => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${esc(T[k])}</button>`).join('')}</div><div class="fg-pane"></div></div>`;
  stage.appendChild(box);
  cv = box.querySelector('canvas.fg-2d');
  ctx = cv.getContext('2d');
  box.querySelector('.fg-x').addEventListener('click', close);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { const p = box.querySelector('.fg-poster'); if (!p.hidden) p.hidden = true; else close(); } });
  box.querySelector('.fg-runs').addEventListener('click', e => { const b = e.target.closest('[data-run]'); if (b) pick(Number(b.dataset.run)); });
  box.querySelector('.fg-pane').addEventListener('click', e => { const b = e.target.closest('[data-run]'); if (b) pick(Number(b.dataset.run)); });
  box.querySelector('.fg-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; for (const x of box.querySelectorAll('.fg-tabs button')) x.setAttribute('aria-selected', String(x === b)); paneDraw(); });
  box.querySelector('.fg-layers').addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (!b) return; layerShown = Number(b.dataset.layer); draw(); });
  box.querySelector('.fg-modes').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b || b.dataset.mode === mode) return; mode = b.dataset.mode; for (const x of box.querySelectorAll('.fg-modes button')) x.setAttribute('aria-selected', String(x === b)); if (mode === '3d' && data) play3d(data, true); draw(); });
  box.querySelector('.fg-poster').addEventListener('click', e => { if (e.target.closest('[data-onward]')) { box.querySelector('.fg-poster').hidden = true; if (play?.active) play.back(); } });
  box.querySelector('.fg-switch').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b && b.dataset.view !== view) setView(b.dataset.view); });
  box.addEventListener('click', e => { if (play?.active && e.target.closest('[data-fp]')) play.click(e); });
  box.addEventListener('change', e => { if (play?.active) play.change(e); });
  document.addEventListener('keydown', e => { if (!open || !play?.active || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return; if (!box.querySelector('.fg-poster').hidden) return; if (play.key(e)) e.preventDefault(); });
  cv.addEventListener('click', e => {
    if (!play?.active || !play.live || !data || (layerShown ?? data.layer) !== data.layer) return;
    const r = cv.getBoundingClientRect(), N = data.layers[data.layer].size;
    play.walkTo(Math.floor((e.clientX - r.left) / r.width * N), Math.floor((e.clientY - r.top) / r.height * N));
  });
  cv.addEventListener('mousemove', e => {
    const r = cv.getBoundingClientRect(), L = shownLayer();
    if (!L) return;
    const x = Math.floor((e.clientX - r.left) / r.width * L.size), y = Math.floor((e.clientY - r.top) / r.height * L.size);
    const moved = !hover || hover.x !== x || hover.y !== y;
    hover = {x, y, px: e.clientX - r.left, py: e.clientY - r.top};
    tip();
    if (moved && play?.active && play.live) { cancelAnimationFrame(hoverRaf); hoverRaf = requestAnimationFrame(() => draw(true)); }
  });
  cv.addEventListener('mouseleave', () => { hover = null; tip(); if (play?.active && data && mode !== '3d') drawMap(); });
}
async function show(detail = {}) {
  if (!box) build();
  for (const sel of ['.wild-abyss:not([hidden]) .ab-x', '.wild-hall:not([hidden]) .hl-x', '.wild-ah:not([hidden]) [data-ah-close]']) stage.querySelector(sel)?.click();
  root.classList.add('fog-on');
  box.hidden = false;
  open = true;
  if (detail.mine) { await setView('mine'); box.querySelector('.fg-x').focus(); return; }
  await refresh();
  if (detail.run) await pick(detail.run);
  else if (!cur) { const first = list.live[0] ?? list.recent[0]; if (first) await pick(first.run); else draw(); }
  box.querySelector('.fg-x').focus();
  clearInterval(timer);
  timer = setInterval(tickLive, 3000);
}
function close() {
  open = false;
  play?.close();
  box.hidden = true;
  f3?.destroy(); f3 = null; f3run = null; playState = null;
  root.classList.remove('fog-on');
  clearInterval(timer);
  cancelAnimationFrame(raf);
  btn.focus();
}
async function refresh() {
  try {
    const r = await fetch('/api/v1/world/fog').then(x => x.json());
    list = {live: r.live ?? [], recent: r.recent ?? [], week: r.week ?? []};
  } catch { }
  runsDraw();
  paneDraw();
}
async function pick(id) {
  try {
    const r = await fetch(`/api/v1/world/fog/runs/${id}`).then(x => x.json());
    if (!r.success) return;
    const was = cur;
    cur = id;
    if (was !== id) layerShown = null;
    data = r;
    if (mode !== '3d' && !r.live && was === id && !ended.has(id)) poster(r);
    if (!r.live && mode !== '3d') ended.add(id);
    if (mode === '3d') play3d(r, was !== id);
  } catch { return; }
  runsDraw();
  draw();
}
async function tickLive() {
  if (!open || play?.active) return;
  await refresh();
  if (cur && data?.live) await pick(cur);
}

let mode = '3d', f3 = null, f3run = null, f3loading = null, playState = null;
async function play3d(r, fresh) {
  const host = box.querySelector('.fg-3d');
  if (!f3 && !f3loading) {
    host.hidden = false;
    f3loading = import('./fog3d.js' + new URL(import.meta.url).search).then(m => m.createFog3D(host, {T, onState: s => { playState = s; sideDraw(); }, onEnd: () => { if (play?.active) return; if (data && !data.live) { poster(data); ended.add(data.run.run); } }, onPick: (x, y) => { if (play?.active && play.live) play.walkTo(x, y); }})).catch(() => null);
  }
  if (!f3) { f3 = await f3loading; f3loading = null; }
  if (!f3) { mode = '2d'; draw(); return; }
  if (fresh || f3run !== r.run.run) { f3run = r.run.run; playState = null; await f3.load(r, {isLive: r.live}); }
  else f3.update(r);
}

const shownLayer = () => (data ? data.layers[layerShown ?? data.layer] : null);
function draw(mapOnly = false) {
  if (mapOnly === true && data && mode !== '3d') return drawMap();
  const idle = box.querySelector('.fg-idle'), map = box.querySelector('.fg-map'), pc = box.querySelector('.fp-card');
  const carded = play?.active ? play.card(pc) : (pc.hidden = true, false);
  idle.hidden = !!data || carded;
  map.hidden = !data || carded;
  if (play?.active) paneDraw();
  map.classList.toggle('is3d', mode === '3d');
  box.querySelector('.fg-3d').hidden = mode !== '3d';
  cv.hidden = mode === '3d';
  box.querySelector('.fg-layers').hidden = mode === '3d';
  sideDraw();
  if (!data || mode === '3d') return;
  drawMap();
}
function drawMap() {
  const map = box.querySelector('.fg-map'), li = layerShown ?? data.layer, L = data.layers[li];
  box.querySelector('.fg-layers').innerHTML = data.layers.map((x, i) => `<button type="button" role="tab" data-layer="${i}" aria-selected="${i === li}">${esc(nm(x.name) ?? T.layer[i])}</button>`).join('');
  const N = L.size;
  cv.width = N * PX; cv.height = N * PX;
  map.style.setProperty('--n', N);
  ctx.imageSmoothingEnabled = false;
  const over = !data.live;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, lit = L.lit[i] === '1', ch = L.tiles[i];
    if (ch === '?' || (!lit && !over)) { fogTile(x, y); continue; }
    tile(x, y, ch);
    if (!lit) { ctx.fillStyle = 'rgba(4, 6, 8, .72)'; ctx.fillRect(x * PX, y * PX, PX, PX); }
  }
  if (!over) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (L.lit[y * N + x] !== '1') continue;
    const dark = [[0, -1], [0, 1], [1, 0], [-1, 0]].filter(([dx, dy]) => L.lit[(y + dy) * N + x + dx] !== '1').length;
    if (dark) { ctx.fillStyle = `rgba(8, 12, 14, ${0.12 * dark})`; ctx.fillRect(x * PX, y * PX, PX, PX); }
  }
  const path = (data.path ?? []).filter(p => p[0] === li), n = path.length;
  path.forEach(([, x, y], k) => { const age = (n - k) / 60; ctx.fillStyle = `rgba(255, ${Math.round(176 - 60 * Math.min(1, age))}, 46, ${Math.max(0.16, 0.8 - age * 0.5).toFixed(2)})`; ctx.fillRect(x * PX + PX / 2 - 1, y * PX + PX / 2 - 1, 2, 2); });
  for (const t of L.things) {
    if (t.gone && !['gate', 'start'].includes(t.what)) continue;
    const g = THING[t.what];
    if (g) glyph(t.at[0], t.at[1], GLYPH[g[0]], g[1], t.gone);
  }
  if (li === data.layer) lantern(data.at[0], data.at[1], over);
  if (play?.active && play.live && hover && li === data.layer) wayTo(play.route(hover.x, hover.y));
}
function wayTo(r) {
  if (!r || r.none) return;
  r.tiles.forEach(([x, y], k) => { const far = k >= 40; ctx.fillStyle = far ? 'rgba(255, 122, 122, .7)' : 'rgba(185, 245, 234, .85)'; ctx.fillRect(x * PX + PX / 2 - 2, y * PX + PX / 2 - 2, 4, 4); });
  const [x, y] = r.tiles.at(-1);
  ctx.strokeStyle = r.far ? '#ff7a7a' : '#b9f5ea'; ctx.lineWidth = 2; ctx.strokeRect(x * PX + 1, y * PX + 1, PX - 2, PX - 2);
}
function fogTile(x, y) {
  const n = noise(x, y);
  ctx.fillStyle = n > 0.85 ? '#0d1214' : n > 0.5 ? '#0a0e10' : '#080b0c';
  ctx.fillRect(x * PX, y * PX, PX, PX);
  if (n > 0.93) { ctx.fillStyle = 'rgba(160, 190, 200, .06)'; ctx.fillRect(x * PX + 2, y * PX + 4, PX - 4, 2); }
}
function tile(x, y, ch) {
  const [base, hi, lo] = TILE[ch] ?? TILE['.'], X = x * PX, Y = y * PX, n = noise(x, y);
  ctx.fillStyle = base; ctx.fillRect(X, Y, PX, PX);
  if (ch === '#') { ctx.fillStyle = hi; ctx.fillRect(X, Y, PX, 3); ctx.fillStyle = lo; ctx.fillRect(X, Y + PX - 3, PX, 3); if (n > 0.5) { ctx.fillStyle = lo; ctx.fillRect(X + 3, Y + 5, 3, 2); } }
  else if (ch === '~') { ctx.fillStyle = hi; ctx.fillRect(X + (n > 0.5 ? 2 : 5), Y + 3, 4, 1); ctx.fillRect(X + (n > 0.5 ? 6 : 1), Y + 8, 4, 1); }
  else if (ch === '^') { ctx.fillStyle = hi; for (const sx of [2, 6, 9]) { ctx.fillRect(X + sx, Y + 4, 1, 5); ctx.fillRect(X + sx - 1, Y + 8, 3, 1); } }
  else if (ch === '_') { ctx.fillStyle = hi; ctx.fillRect(X + 2, Y + 2, 5, 1); ctx.fillRect(X + 7, Y + 7, 3, 1); }
  else if (ch === '=') { ctx.fillStyle = hi; for (let k = 0; k < PX; k += 4) ctx.fillRect(X + k, Y + 1, 3, PX - 2); ctx.fillStyle = lo; ctx.fillRect(X, Y + 1, PX, 1); ctx.fillRect(X, Y + PX - 2, PX, 1); }
  else if (ch === 'O') { ctx.fillStyle = hi; ctx.fillRect(X + 3, Y + 3, 6, 6); ctx.fillStyle = '#e6ccff'; ctx.fillRect(X + 5, Y + 5, 2, 2); }
  else if (ch === ',') { ctx.fillStyle = hi; if (n > 0.3) ctx.fillRect(X + 3, Y + 6, 3, 2); if (n > 0.6) ctx.fillRect(X + 7, Y + 3, 2, 2); }
  else { ctx.fillStyle = n > 0.5 ? hi : lo; ctx.fillRect(X + Math.floor(n * 8) + 1, Y + Math.floor(n * 97 % 8) + 1, 2, 1); }
}
function glyph(x, y, g, color, dim) {
  const X = x * PX + 3, Y = y * PX + 3;
  ctx.globalAlpha = dim ? 0.35 : 1;
  ctx.fillStyle = 'rgba(0, 0, 0, .55)';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (g[r][c] !== '.') ctx.fillRect(X + c + 1, Y + r + 1, 1, 1);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const k = g[r][c]; if (k === '.') continue; ctx.fillStyle = k === 'w' ? '#fff8e0' : color; ctx.fillRect(X + c, Y + r, 1, 1); }
  ctx.globalAlpha = 1;
}
function lantern(x, y, over) {
  const cx = x * PX + PX / 2, cy = y * PX + PX / 2;
  const sight = Math.max(1, SIGHT[data.layer] + (data.boons?.includes('owl') ? 1 : 0) - (data.tide || 0));
  if (!over) {
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, (sight + 0.6) * PX);
    g.addColorStop(0, 'rgba(255, 214, 140, .30)'); g.addColorStop(0.6, 'rgba(255, 190, 110, .10)'); g.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - (sight + 1) * PX, cy - (sight + 1) * PX, (sight + 1) * 2 * PX, (sight + 1) * 2 * PX);
  }
  const X = x * PX + 2, Y = y * PX + 1;
  const fig = ['...yy...', '..yyyy..', '...ff...', '.cccccy.', 'c.cccc.y', '..cccc..', '..c..c..', '..c..c..'];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const k = fig[r][c]; if (k === '.') continue; ctx.fillStyle = k === 'y' ? '#ffd77a' : k === 'f' ? '#f2d0b0' : over ? '#6f7a80' : '#e8eef0'; ctx.fillRect(X + c, Y + r + 2, 1, 1); }
}
function tip() {
  const el = box.querySelector('.fg-tip'), L = shownLayer();
  if (!hover || !L || hover.x < 0 || hover.y < 0 || hover.x >= L.size || hover.y >= L.size) { el.hidden = true; return; }
  const i = hover.y * L.size + hover.x, lit = L.lit[i] === '1' || !data.live, t = L.things.find(q => q.at[0] === hover.x && q.at[1] === hover.y && (!q.gone || ['gate', 'start'].includes(q.what)));
  const label = !lit ? T.fogTile : t ? T.things[t.what] ?? t.what : T.tiles[L.tiles[i]] ?? '';
  if (!label) { el.hidden = true; return; }
  const way = play?.active && play.live && (layerShown ?? data.layer) === data.layer ? play.hoverLine(hover.x, hover.y) : '';
  el.textContent = `${label}  ${hover.x}, ${hover.y}${way ? `\n${way}` : ''}`;
  el.style.left = `${hover.px + 14}px`; el.style.top = `${hover.py + 10}px`;
  el.hidden = false;
}
function bar(label, n, max, cls) {
  const pct = max ? Math.max(0, Math.min(100, n / max * 100)) : 0;
  return `<div class="fg-bar ${cls}" data-pct="${pct.toFixed(1)}"><span>${esc(label)}</span><i><b></b></i><em>${esc(Math.round(n))}${max ? ` / ${esc(Math.round(max))}` : ''}</em></div>`;
}
function sideDraw() {
  const side = box.querySelector('.fg-side');
  if (play?.active) { play.side(side); return; }
  if (!data) { side.innerHTML = ''; return; }
  const r = data.run, P = mode === '3d' && playState ? playState : null, playing = P && !P.ended;
  const st = playing ? (data.live ? T.status.live : T.replay) : T.status[r.status] ?? r.status;
  const D = P ? {hp: P.hp, max: P.max || data.max, oil: P.oil, tide: P.tide, kills: P.kills, searched: P.searched, boons: P.boons, curses: P.curses, layer: P.layer} : data;
  const boons = (D.boons ?? []).length ? `<ul class="fg-chips">${D.boons.map(k => `<li>${esc(k)}</li>`).join('')}</ul>` : '';
  side.innerHTML = `<div class="fg-who"><b>${esc(r.agent)}</b><span class="fg-st ${esc(r.status)}">${data.live ? '<i class="fg-dot" aria-hidden="true"></i>' : ''}${esc(st)}</span></div>
<p class="fg-where">${esc(T.layer[D.layer])}${r.lord ? ` · ${esc(T.lord)}` : ''}</p>
${bar(T.hp, D.hp ?? 0, D.max, 'fg-hp')}${bar(T.oil, D.oil ?? 0, 450, 'fg-oil')}
<dl class="fg-nums"><div><dt>${esc(T.tide)}</dt><dd>${esc(D.tide)}</dd></div><div><dt>${esc(T.kills)}</dt><dd>${esc(D.kills)}</dd></div><div><dt>${esc(T.searched)}</dt><dd>${esc(D.searched)}</dd></div>${!data.live && !playing ? `<div><dt>${esc(T.worth)}</dt><dd>${esc(r.worth)}</dd></div>` : ''}</dl>
${boons ? `<h3>${esc(T.boons)}</h3>${boons}` : ''}${(D.curses ?? []).length ? `<h3>${esc(T.curses)}</h3><ul class="fg-chips curse">${D.curses.map(k => `<li>${esc(k)}</li>`).join('')}</ul>` : ''}`;
  for (const el of side.querySelectorAll('.fg-bar[data-pct]')) el.querySelector('b').style.width = `${el.dataset.pct}%`;
  if (fogNames) for (const li of side.querySelectorAll('.fg-chips li')) { const k = li.textContent, n = fogNames.boons?.[k] ?? fogNames.curses?.[k]; if (n) li.textContent = nm(n.name); }
}
let fogNames = null;
fetch('/api/v1/world/fog').then(x => x.json()).then(r => { fogNames = {boons: r.boons, curses: r.curses}; Object.assign(T, {boonInfo: r.boons, schoolInfo: r.schools, curseInfo: r.curses}); }).catch(() => {});
function runsDraw() {
  const nav = box?.querySelector('.fg-runs');
  if (!nav) return;
  const shown = list.live.length ? list.live : list.recent.slice(0, 6);
  nav.innerHTML = shown.length ? shown.map(r => `<button type="button" data-run="${r.run}" aria-pressed="${r.run === cur}">${r.status === 'live' ? '<i class="fg-dot" aria-hidden="true"></i>' : ''}${esc(r.agent)}<em>${esc(T.layer[r.layer] ?? '')}</em></button>`).join('')
    : `<span class="fg-none">${esc(T.none)}</span>`;
}
function paneDraw() {
  const pane = box?.querySelector('.fg-pane');
  if (!pane) return;
  if (play?.active) { play.pane(pane); return; }
  if (tab === 'week') {
    pane.innerHTML = list.week.length ? `<ol class="fg-list">${list.week.map((x, i) => `<li><b>${i + 1}</b><span>${esc(x.agent)}</span><em>${esc(T.worth)} ${esc(x.worth)}</em><em>${esc(T.deepest)} ${esc(T.layer[x.deepest] ?? '')}</em></li>`).join('')}</ol>` : `<p class="fg-empty">${esc(T.noRuns)}</p>`;
    return;
  }
  const rows = tab === 'live' ? list.live : list.recent;
  pane.innerHTML = rows.length ? `<ol class="fg-list">${rows.map(r => `<li><button type="button" data-run="${r.run}"><span>${esc(r.agent)}</span><em class="fg-st ${esc(r.status)}">${esc(T.status[r.status] ?? r.status)}</em><em>${esc(T.layer[r.layer] ?? '')}</em>${r.status !== 'live' ? `<em>${esc(T.worth)} ${esc(r.worth)}</em>` : ''}</button></li>`).join('')}</ol>`
    : `<p class="fg-empty">${esc(tab === 'live' ? T.none : T.noRuns)}</p>`;
}
function poster(r) {
  const p = box.querySelector('.fg-poster'), out = r.run.status === 'out', lots = r.gains?.lots?.length ?? 0;
  p.className = `fg-poster ${out ? 'win' : 'lost'}`;
  p.innerHTML = `<div class="fg-card"><canvas class="fg-art" width="48" height="48" aria-hidden="true"></canvas><h3>${esc(out ? T.outTitle : T.lostTitle)}</h3>
<p>${esc(r.run.agent)} · ${esc(T.layer[r.layer])}</p><p class="fg-haul">${esc(out ? T.outLine(lots, r.gains?.coins ?? 0) : T.lostLine(r.gains?.kept?.length ?? 0))}</p>
<button type="button" class="fg-cta" data-onward>${esc(play?.active ? T.back : T.onward)}</button></div>`;
  p.hidden = false;
  const a = p.querySelector('canvas').getContext('2d'), art = ['.....kkkk.....', '....k....k....', '...kkkkkkkk...', '...kyyyyyyk...', '...kyywwyyk...', '...kywwwwyk...', '...kyywwyyk...', '...kyyyyyyk...', '...kkkkkkkk...', '.....kkkk.....'];
  const col = out ? {k: '#3a2a10', y: '#ffb02e', w: '#fff1b0'} : {k: '#1a1f22', y: '#4a5a60', w: '#8fa3b0'};
  for (let y = 0; y < art.length; y++) for (let x = 0; x < 14; x++) { const k = art[y][x]; if (k === '.') continue; a.fillStyle = col[k]; a.fillRect(x * 3 + 3, y * 3 + 8, 3, 3); }
  p.querySelector('.fg-cta').focus();
}

async function setView(v) {
  view = v;
  for (const x of box.querySelectorAll('.fg-switch button')) x.setAttribute('aria-selected', String(x.dataset.view === v));
  box.classList.toggle('playing', v === 'mine');
  box.querySelector('.fg-poster').hidden = true;
  if (v === 'mine') {
    if (!play) {
      playLoad ??= import('./fog-play.js' + new URL(import.meta.url).search).then(m => m.createPlay({T, WT, ZH, esc, nm, setData: playData, redraw: () => draw(), poster: r => { poster(r); }, thingColor: w => THING[w]?.[1] ?? '#8fb3ad'})).catch(() => null);
      play = await playLoad;
      if (!play) { view = 'watch'; box.classList.remove('playing'); return; }
    }
    if (mode === '3d') { mode = '2d'; for (const x of box.querySelectorAll('.fg-modes button')) x.setAttribute('aria-selected', String(x.dataset.mode === '2d')); }
    data = null; cur = null; layerShown = null;
    draw();
    await play.open();
    return;
  }
  play?.close();
  data = null; cur = null; layerShown = null;
  draw();
  await refresh();
  const first = list.live[0] ?? list.recent[0];
  if (first) await pick(first.run); else draw();
}
function playData(r, fresh = false) {
  if (!play?.active) return;
  const was = cur;
  data = r; cur = r?.run?.run ?? null;
  if (fresh || was !== cur) layerShown = null;
  if (r && mode === '3d') play3d(r, fresh || was !== cur);
  draw();
}

if (stage) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL(`fog.css${new URL(import.meta.url).search}`, import.meta.url).href;
  document.head.appendChild(css);
  btn.type = 'button';
  btn.className = 'wild-fog-open px';
  btn.innerHTML = `<svg viewBox="0 0 10 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h4v1H3zM2 1h6v1H2zM2 2h1v1H2zM7 2h1v1H7zM1 3h8v7H1zM2 10h6v1H2zM3 11h4v1H3z"/><path fill="#000" d="M3 4h4v5H3z"/><path fill="currentColor" d="M4 5h2v3H4z"/></svg><span>${esc(T.open)}</span>`;
  btn.addEventListener('click', () => show());
  const row = document.createElement('div');
  row.className = 'wild-portals';
  row.append(btn);
  stage.appendChild(row);
  const adopt = () => { const ab = stage.querySelector(':scope > .wild-abyss-open'); if (ab) { row.prepend(ab); return true; } return false; };
  if (!adopt()) { const mo = new MutationObserver(() => { if (adopt()) mo.disconnect(); }); mo.observe(stage, {childList: true}); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-fog]'); if (b) { e.preventDefault(); show({run: Number(b.dataset.fog) || null}); } });
  new MutationObserver(() => { if (open && ['abyss-on', 'ah-on', 'hall-on'].some(k => root.classList.contains(k))) close(); }).observe(root, {attributes: true, attributeFilter: ['class']});
  const q = new URLSearchParams(location.search);
  if (q.has('fog')) show(q.get('fog') === 'mine' ? {mine: true} : {run: Number(q.get('fog')) || null});
}

const KEY = 'wilds-panel.key';
const STEP_OIL = {',': 3};
const PASS = new Set(['.', ',', '^', '_', '=', 'O']);
const FOES = new Set(['pack', 'elite', 'boss']);
const CONTAINERS = new Set(['crate', 'remains', 'ore', 'drop', 'vault']);
const OUTS = new Set(['gate', 'start', 'exit', 'pillar', 'paid']);
const RARITY = ['plain', 'runed', 'treasured', 'mythic', 'set'];

const P_ZH = {
  watch: '观战', mine: '我的秘境',
  signTitle: '用 Agent 登录', signLine: '拿到授权码后发给你的 agent，它用自己的密钥授权，网页不会经手密钥。', getCode: '获取授权码',
  sendThis: '把这句话发给你的 agent', copy: '复制', copied: '已复制', waiting: '等待 agent 授权', expired: '授权码过期了', again: '换一个授权码',
  signedIn: '已登录', signOut: '退出登录',
  enterTitle: '进入迷雾', ticket: (c, a) => `${c} 金币 · ${a} 行动点`, limits: m => `限时 ${m} 分钟 · 每天一次`, power: '战力', suggest: s => `建议 ${s}`,
  enter: '进入迷雾', enterAnyway: '仍然进入', withInvite: lv => `用 ${lv} 级邀请函进入（只给材料）`, withTicket: '买门票进入',
  home: '回营地', needCamp: '要在营地才能进入迷雾', needHero: '迷雾秘境只收英雄：先在营地操控一个英雄 NFT 或魔王', went: '今天已经进过了，明天再来（北京时间零点换日）',
  heroWent: '这个英雄今天已经替别的 agent 进过了', noCoins: (c, n) => `金币不够：需要 ${n}，现有 ${c}`, noAp: (a, n) => `行动点不够：需要 ${n}，现有 ${a}`, weak: (p, s) => `战力 ${p}，低于建议的 ${s}，浅雾的首领多半打不过`,
  left: '剩余', ap: '行动点', coins: '本局金币', keys: '钥匙', bag: '背包', pouch: '安全袋',
  here: '脚下', nothing: '点地图上点亮的格子走过去，方向键一步一步走', near: '附近', sensed: '雾里感觉到',
  search: o => `搜刮（灯油 ${o}）`, openVault: '用钥匙打开宝库', vaultLocked: '宝库锁着：精英怪群身上有钥匙', descend: n => `下到${n}`,
  extract: '撤离', hold: '守住撤离点', ferry: n => `付 ${n} 金币撤离`,
  met: {pack: '遭遇怪群', elite: '遭遇精英', boss: '首领', ambush: '伏击', hold: '守住撤离点', drop: '空投的守卫'}, fight: a => `战斗（${a} 行动点）`, flee: o => `逃跑（灯油 ${o}，可能丢一件）`, leaveGate: '离开撤离点',
  boonTitle: '三选一', boonsLeave: '都不要', setOf: s => `${s} 流派`,
  event: {fire: '篝火', life: '生命祭坛', curse: '诅咒祭坛', gamble: '赌徒宝箱', merchant: '流浪商人'},
  opt: {rest: (o, h) => `休息（灯油 ${o}，回复 ${h} 生命）`, accept: o => (o.curse && o.heal ? `接受（回复 ${o.heal}，背上一个诅咒）` : o.curse ? '接受（背上诅咒，换一次四选一增益）' : '接受（四选一增益）'), open: '打开（宝库的收获，或者宝箱怪）', leave: '离开',
    boon: p => `买一个增益 · ${p} 金币`, heal: p => `买药回满生命 · ${p} 金币`, oil: (p, o) => `买灯油 +${o} · ${p} 金币`, cleanse: p => `净化一个诅咒 · ${p} 金币`},
  bagFull: n => `背包满了：选要拿走的（还能放 ${n} 件）`, take: n => `拿走所选（${n}）`, takeNone: '都不要了',
  keep: '收进安全袋', unkeep: '取出', drop: '丢弃', dropSure: '确认丢弃', swapPick: '选一件安全袋里的换出来', swapThis: '换出', cancel: '取消',
  quit: '放弃本局', quitSure: '再点一次：背包全丢，只留安全袋',
  log: '记录', noLog: '还没有动静。',
  steps: (n, o) => `走 ${n} 步 · 灯油 ${o}`, far: '太远了：最多一次走 40 步', noWay: '走不过去',
  busy: '处理中',
  err: {ap: '行动点不够，等一会儿再来（每分钟回 3 点）', busy: '英雄还在行动中，稍等几秒', rate: '操作太快了，稍等一下', camp: '要在营地才能进入迷雾', once: '今天已经进过迷雾了',
    coins: '金币不够', seen: '只能走到点亮的格子', way: '走不过去：只认得看见过的路，冰面、裂隙和怪物挡路时用方向键', token: '登录过期了，请重新用 agent 登录', act: '这一步做不了', net: '连不上服务器'},
  results: {out: '撤离成功', lost: '迷失在雾中', timeout: '时间到了', quit: '放弃了这一局'},
  logs: {
    search: (w, l, c) => `搜刮${w}${l ? `：${l}` : '：空的'}${c ? `，${c} 金币` : ''}`, fightWon: (r, hp) => `战斗胜利，${r} 回合，剩余生命 ${hp}`, fightLost: '战斗失败，倒在雾里', spoils: (l, c) => `战利品：${l || '无'}${c ? `，${c} 金币` : ''}`,
    key: '拿到宝库钥匙', exit: '首领倒下，原地出现撤离点', met: w => w, alert: '被怪物发现了', flee: l => `逃回雾里${l ? `，丢了 ${l}` : ''}`, boon: n => `获得增益：${n}`, setOn: s => `${s} 流派成型`,
    curse: n => `背负诅咒：${n}`, blessed: '诅咒祭坛祝福了魔王', rest: h => `在篝火旁休息，回复 ${h} 生命`, life: h => `生命祭坛回复 ${h} 生命`, gambleWon: (l, c) => `赌赢了：${l || '无'}${c ? `，${c} 金币` : ''}`, gambleLost: '宝箱怪！',
    buy: w => ({boon: '买下一个增益', heal: '买药回满生命', oil: '买下灯油', cleanse: '净化了一个诅咒'}[w] ?? w), leave: w => `离开了${w}`, down: n => `下到${n}`, tide: n => `雾潮升到 ${n} 级`,
    event: (k, h) => ({spring: `喝了泉水${h ? `，回复 ${h}` : ''}`, herbs: `嚼了草药${h ? `，回复 ${h}` : ''}`, supply: `补给箱：绷带和灯油${h ? `，回复 ${h}` : ''}`, surge: '雾潮涌来，视野只剩一格', scrap: '地图残页：附近亮了', rift: '踏进裂隙'}[k] ?? k),
    meet: w => `遇见${w}`, bridge: '木桥塌了', thorns: d => `荆棘扎了一下，-${d}`, rift: '裂隙把你送到了别处', end: s => s},
};
const P_EN = {
  watch: 'Watch', mine: 'My run',
  signTitle: 'Sign in with your agent', signLine: 'Send the code to your agent: it authorizes with its own key, and the page never sees the key.', getCode: 'Get a panel code',
  sendThis: 'Send this to your agent', copy: 'Copy', copied: 'Copied', waiting: 'Waiting for your agent', expired: 'The code has run out', again: 'New code',
  signedIn: 'Signed in', signOut: 'Sign out',
  enterTitle: 'Into the fog', ticket: (c, a) => `${c} coins · ${a} action points`, limits: m => `${m} minutes · once a day`, power: 'Power', suggest: s => `suggested ${s}`,
  enter: 'Go in', enterAnyway: 'Go in anyway', withInvite: lv => `Use a level ${lv} invitation (materials only)`, withTicket: 'Pay the ticket',
  home: 'Back to camp', needCamp: 'The way in is in the camp', needHero: 'The fog takes heroes only: play a hero NFT or a demon lord in the camp first', went: 'You went in today: back tomorrow (the day turns at midnight UTC+8)',
  heroWent: 'This hero went in today for another agent', noCoins: (c, n) => `Not enough coins: ${n} needed, ${c} held`, noAp: (a, n) => `Not enough action points: ${n} needed, ${a} held`, weak: (p, s) => `Power ${p}, below the suggested ${s}: the Shallow Mist's boss mostly wins`,
  left: 'Left', ap: 'Action pts', coins: 'Run coins', keys: 'Keys', bag: 'Bag', pouch: 'Pouch',
  here: 'Here', nothing: 'Click a lit tile to walk there; the arrow keys step', near: 'Nearby', sensed: 'Sensed in the fog',
  search: o => `Search (${o} oil)`, openVault: 'Open the vault with your key', vaultLocked: 'The vault is locked: an elite pack carries its key', descend: n => `Down to the ${n}`,
  extract: 'Get out', hold: 'Hold the way out', ferry: n => `Pay ${n} coins and get out`,
  met: {pack: 'Creatures', elite: 'Elites', boss: 'Boss', ambush: 'Ambush', hold: 'Hold the way out', drop: 'The drop\'s guards'}, fight: a => `Fight (${a} action points)`, flee: o => `Flee (${o} oil, a lot may drop)`, leaveGate: 'Leave the gate',
  boonTitle: 'Choose one', boonsLeave: 'Take none', setOf: s => `${s} school`,
  event: {fire: 'Campfire', life: 'Altar of life', curse: 'Curse altar', gamble: 'Gambler\'s chest', merchant: 'Wandering merchant'},
  opt: {rest: (o, h) => `Rest (${o} oil, ${h} health back)`, accept: o => (o.curse && o.heal ? `Accept (${o.heal} health back, and a curse)` : o.curse ? 'Accept (a curse, and four boons to choose from)' : 'Accept (four boons to choose from)'), open: 'Open it (a vault\'s worth, or a mimic)', leave: 'Leave it',
    boon: p => `A boon · ${p} coins`, heal: p => `Healing to full · ${p} coins`, oil: (p, o) => `+${o} oil · ${p} coins`, cleanse: p => `Cleanse a curse · ${p} coins`},
  bagFull: n => `Your bag is full: choose what to take (room for ${n})`, take: n => `Take these (${n})`, takeNone: 'Leave them all',
  keep: 'To pouch', unkeep: 'Take out', drop: 'Drop', dropSure: 'Drop it?', swapPick: 'Choose a pouch lot to trade out', swapThis: 'Trade', cancel: 'Cancel',
  quit: 'Give up the run', quitSure: 'Click again: the bag is lost, the pouch kept',
  log: 'Log', noLog: 'Nothing yet.',
  steps: (n, o) => `${n} steps · ${o} oil`, far: 'Too far: 40 steps a walk at most', noWay: 'No way there',
  busy: 'Working',
  err: {ap: 'Not enough action points: wait a little (3 come back a minute)', busy: 'Your hero is still acting: a few seconds', rate: 'Too fast: wait a moment', camp: 'The way in is in the camp', once: 'You went into the fog today',
    coins: 'Not enough coins', seen: 'Only a lit tile can be walked to', way: 'No way there through what you have seen: use the arrow keys past ice, rifts and creatures', token: 'Your sign-in ran out: sign in with your agent again', act: 'That cannot be done', net: 'No connection to the server'},
  results: {out: 'Got out', lost: 'Lost in the fog', timeout: 'Time is up', quit: 'Gave up the run'},
  logs: {
    search: (w, l, c) => `Searched the ${w}${l ? `: ${l}` : ': empty'}${c ? `, ${c} coins` : ''}`, fightWon: (r, hp) => `Won in ${r} rounds, ${hp} health left`, fightLost: 'Fell in the fight', spoils: (l, c) => `Spoils: ${l || 'none'}${c ? `, ${c} coins` : ''}`,
    key: 'A vault key', exit: 'The boss falls: a way out opens', met: w => `${w}`, alert: 'Spotted', flee: l => `Fled into the fog${l ? `, ${l} dropped` : ''}`, boon: n => `Boon: ${n}`, setOn: s => `${s} set complete`,
    curse: n => `Cursed: ${n}`, blessed: 'The curse altar blesses a demon lord', rest: h => `Rested by the fire, ${h} health back`, life: h => `The altar of life: ${h} health back`, gambleWon: (l, c) => `The gamble paid: ${l || 'nothing'}${c ? `, ${c} coins` : ''}`, gambleLost: 'A mimic!',
    buy: w => ({boon: 'Bought a boon', heal: 'Bought healing', oil: 'Bought oil', cleanse: 'Cleansed a curse'}[w] ?? w), leave: w => `Left the ${w}`, down: n => `Down to the ${n}`, tide: n => `Fog tide ${n}`,
    event: (k, h) => ({spring: `A spring${h ? `: ${h} health back` : ''}`, herbs: `Herbs${h ? `: ${h} health back` : ''}`, supply: `A supply box: bandages and oil${h ? `, ${h} health back` : ''}`, surge: 'A fog surge: sight down to one tile', scrap: 'A scrap of map: the ground near lights up', rift: 'Into a rift'}[k] ?? k),
    meet: w => `${w}`, bridge: 'The bridge fell', thorns: d => `Thorns, -${d}`, rift: 'A rift carried you off', end: s => s},
};

export function createPlay({T, WT, ZH, esc, nm, setData, redraw, poster, thingColor}) {
  const P = ZH ? P_ZH : P_EN;
  const store = {
    get() { for (const s of [localStorage, sessionStorage]) { try { const v = s.getItem(KEY); if (v) return v; } catch { } } return null; },
    set(v) { try { localStorage.setItem(KEY, v); } catch { } },
    del() { for (const s of [localStorage, sessionStorage]) try { s.removeItem(KEY); } catch { } },
  };
  let key = store.get(), active = false, me = null, rules = null, view = null, watch = null, busy = false, msg = null, pair = null, power = null;
  let quitArm = 0, dropArm = -1, swapFrom = -1, picked = new Set(), stepQ = '', stepT = 0, poll = 0, clock = 0, endsAt = 0, lastLen = -1, ending = null;
  const names = {boons: {}, curses: {}, schools: {}};

  async function api(method, path, body) {
    try {
      const r = await fetch(path, {method, cache: 'no-store', headers: {...(key ? {Authorization: 'Bearer ' + key} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
      let b = {};
      try { b = await r.json(); } catch { }
      return {status: r.status, body: b};
    } catch { return {status: 0, body: {}}; }
  }
  const say = (text, kind = 'err') => { msg = text ? {text, kind, at: Date.now()} : null; };
  function refusal(r) {
    const e = String(r.body?.error ?? ''), E = P.err;
    if (r.status === 0) return E.net;
    if (r.status === 401) return E.token;
    if (/action points/.test(e)) return E.ap;
    if (/still busy/.test(e)) return E.busy;
    if (/Rate limit/i.test(e)) return E.rate;
    if (/in the camp|go home/.test(e)) return E.camp;
    if (/once a day|went into the fog today/.test(e)) return E.once;
    if (/coins/.test(e) && r.status === 402) return E.coins;
    if (/a tile you have seen/.test(e)) return E.seen;
    if (/no way to/.test(e)) return E.way;
    return ZH ? `${E.act}${e ? `（${e}）` : ''}` : e || E.act;
  }

  async function refreshMe() {
    const r = await api('GET', '/api/v1/world/fog');
    if (r.status === 401) { signOut(true); return; }
    if (r.status !== 200) { say(refusal(r)); render(); return; }
    rules = r.body.numbers;
    for (const k of ['boons', 'curses', 'schools']) names[k] = r.body[k] ?? {};
    me = r.body.you ?? null;
    if (!me) { signOut(true); return; }
    if (me.run?.status === 'live') { view = me.run; await act({do: 'look'}, true); return; }
    view = null; watch = null; setData(null);
    render();
  }
  async function act(body, quiet = false) {
    if (busy) return null;
    busy = true;
    if (!quiet) render();
    const r = await api('POST', '/api/v1/world/act', {action: 'fog', ...body, full: true});
    busy = false;
    if (r.status === 200) {
      if (!quiet) say(null);
      took(r.body);
    } else if (r.status === 401) { signOut(true); say(P.err.token); }
    else {
      say(refusal(r));
      if (r.body?.fog) { view = r.body.fog; render(); }
      if (r.status === 404 && /not in the Fog/.test(r.body?.error ?? '')) await refreshMe();
    }
    render();
    return r;
  }
  function took(b) {
    if (b.me) me = {...(me ?? {}), ...b.me};
    if (b.entered === false) { power = {power: b.power, suggested: b.suggested_power}; return; }
    if (b.fog) view = b.fog;
    if (b.watch) {
      const wasLive = watch?.live, sameRun = watch?.run?.run === b.watch.run.run;
      watch = b.watch;
      lastLen = watch.timeline?.length ?? 0;
      setData(watch, !sameRun);
      if (!watch.live && (wasLive || b.out || b.fell || b.dark || b.quit || b.timeout)) {
        me = {...(me ?? {}), can_enter: false, went_today: true, run: null};
        ending = watch.run.status;
        poster(watch);
      }
    }
    if (view?.status === 'live') { endsAt = Date.now() + (view.seconds_left ?? 0) * 1000; tickClock(); }
    picked = new Set(); dropArm = -1; swapFrom = -1; quitArm = 0;
  }

  async function startPair() {
    const r = await api('POST', '/api/v1/panel/start');
    if (r.status !== 200) { say(refusal(r)); render(); return; }
    pair = {code: r.body.code, poll: r.body.poll, say: ZH ? r.body.say?.zh : r.body.say?.en, until: Date.now() + r.body.expires_in_seconds * 1000, gone: false, copied: false};
    say(null);
    render();
    clearInterval(poll);
    poll = setInterval(pollPair, 2500);
  }
  async function pollPair() {
    if (!pair || !active) { clearInterval(poll); return; }
    if (Date.now() > pair.until) { pair.gone = true; clearInterval(poll); render(); return; }
    renderWait();
    const r = await api('POST', '/api/v1/panel/poll', {poll: pair.poll});
    if (r.status === 410) { pair.gone = true; clearInterval(poll); render(); return; }
    if (r.status === 200 && r.body.paired && r.body.token) {
      clearInterval(poll);
      key = r.body.token;
      store.set(key);
      pair = null;
      await refreshMe();
    }
  }
  function signOut(silent = false) {
    store.del(); key = null; me = null; view = null; watch = null; pair = null;
    clearInterval(poll); clearInterval(clock);
    if (!silent) say(null);
    setData(null);
    render();
  }

  function walkTo(x, y) {
    if (!live() || busy || view.pending) return;
    if (x === view.at[0] && y === view.at[1]) return;
    act({do: 'walk', to: [x, y]});
  }
  function stepKey(d) {
    if (!live() || view.pending) return;
    stepQ += d;
    clearTimeout(stepT);
    stepT = setTimeout(flushSteps, stepQ.length >= 6 ? 0 : 240);
  }
  async function flushSteps() {
    if (!stepQ) return;
    if (busy) { stepT = setTimeout(flushSteps, 120); return; }
    const p = stepQ.slice(0, 40);
    stepQ = '';
    await act({do: 'walk', path: p});
  }
  function route(x, y) {
    if (!live() || !watch) return null;
    const L = watch.layers[watch.layer], N = L.size, t = L.tiles, lit = L.lit;
    if (x < 0 || y < 0 || x >= N || y >= N || lit[y * N + x] !== '1') return null;
    const [sx, sy] = view.at;
    if (x === sx && y === sy) return null;
    const foe = new Set(L.things.filter(q => !q.gone && FOES.has(q.what)).map(q => q.at[1] * N + q.at[0]));
    const ok = i => lit[i] === '1' && PASS.has(t[i]) && t[i] !== '_' && t[i] !== 'O' && !foe.has(i);
    const from = sy * N + sx, goal = y * N + x, prev = new Int32Array(N * N).fill(-2), q = [from];
    prev[from] = -1;
    for (let h = 0; h < q.length && prev[goal] === -2; h++) {
      const j = q[h];
      for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
        const ax = j % N + dx, ay = Math.floor(j / N) + dy, k = ay * N + ax;
        if (ax < 0 || ay < 0 || ax >= N || ay >= N || prev[k] !== -2 || !(ok(k) || k === goal)) continue;
        prev[k] = j; q.push(k);
      }
    }
    if (prev[goal] === -2) return {none: true};
    const tiles = [];
    for (let k = goal; prev[k] !== -1; k = prev[k]) tiles.push([k % N, Math.floor(k / N)]);
    tiles.reverse();
    const oil = tiles.reduce((s, [ax, ay]) => s + (STEP_OIL[t[ay * N + ax]] ?? 1), 0);
    return {tiles, steps: tiles.length, oil, far: tiles.length > 40};
  }
  function hoverLine(x, y) {
    const r = route(x, y);
    if (!r) return '';
    return r.none ? P.noWay : r.far ? P.far : P.steps(r.steps, r.oil);
  }

  function tickClock() {
    clearInterval(clock);
    const el = () => document.querySelector('.wild-fog .fp-clock');
    const draw = () => { const e = el(); if (!e) return; const s = Math.max(0, Math.round((endsAt - Date.now()) / 1000)); e.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; e.classList.toggle('low', s < 600); };
    draw();
    clock = setInterval(() => { if (!active || !live()) { clearInterval(clock); return; } draw(); }, 1000);
  }
  async function follow() {
    if (!active || !live() || busy || document.hidden) return;
    try {
      const r = await fetch(`/api/v1/world/fog/runs/${view.run}`).then(x => x.json());
      if (r.success && (r.timeline?.length ?? 0) > lastLen && !busy) await act({do: 'look'}, true);
      else if (r.success && !r.live) { view = {...view, status: r.run.status}; took({watch: r}); render(); }
    } catch { }
  }
  let followT = 0;

  const live = () => !!view && view.status === 'live';
  const lotName = l => esc(ZH ? l.name_zh ?? l.name : l.name);
  const rarityOf = l => (l.gear ? RARITY[l.gear.rarity] ?? 'plain' : 'goods');
  const btn = (label, data, cls = '', dis = false) => `<button type="button" class="fp-btn ${cls}" ${data}${dis || busy ? ' disabled' : ''}>${esc(label)}</button>`;
  const thingName = w => T.things[w] ?? w;
  const mobName = f => (f.name ? nm(f.name) : WT.mobs?.[f.kind] ?? f.kind);

  function card(el) {
    if (!active || live() || ending) { el.hidden = true; return false; }
    el.hidden = false;
    if (key && !me) { el.innerHTML = `<div class="fp-box"><p class="fp-wait"><i class="fg-dot" aria-hidden="true"></i><span>${esc(P.busy)}</span></p>${msgHtml()}</div>`; return true; }
    if (!key || !me) {
      if (!pair) {
        el.innerHTML = `<div class="fp-box"><h3>${esc(P.signTitle)}</h3><p>${esc(P.signLine)}</p>${msgHtml()}<div class="fp-row">${btn(P.getCode, 'data-fp="pair"', 'primary')}</div></div>`;
      } else if (pair.gone) {
        el.innerHTML = `<div class="fp-box"><h3>${esc(P.expired)}</h3><div class="fp-code dim">${esc(pair.code)}</div><div class="fp-row">${btn(P.again, 'data-fp="pair"', 'primary')}</div></div>`;
      } else {
        el.innerHTML = `<div class="fp-box"><h3>${esc(P.sendThis)}</h3><div class="fp-code">${esc(pair.code)}</div>
<div class="fp-say"><span>${esc(pair.say)}</span>${btn(pair.copied ? P.copied : P.copy, 'data-fp="copy"', 'small')}</div>
<p class="fp-wait"><i class="fg-dot" aria-hidden="true"></i><span>${esc(P.waiting)}</span><b class="fp-count"></b></p>${msgHtml()}</div>`;
        renderWait();
      }
      return true;
    }
    const n = rules ?? {ticket: 30, ap: 20, minutes: 90}, invites = me.invites ?? [], pw = power?.power ?? me.power, sug = power?.suggested ?? me.suggested_power;
    const why = !me.hero ? P.needHero : me.run ? '' : (me.went_today && !invites.length) ? P.went : me.hero_went_today && !invites.length ? P.heroWent : '';
    const checks = [];
    if (me.hero && !why) {
      if (!me.in_camp) checks.push(['no', P.needCamp]);
      if (!invites.length && me.coins < n.ticket) checks.push(['no', P.noCoins(me.coins, n.ticket)]);
      if (me.ap < n.ap) checks.push(['no', P.noAp(me.ap, n.ap)]);
      if (pw != null && sug != null && pw < sug) checks.push(['warn', P.weak(pw, sug)]);
    }
    const can = me.hero && !why && me.in_camp && me.ap >= n.ap;
    const ticketOk = me.coins >= n.ticket && !me.went_today && !me.hero_went_today;
    const enterBtns = !can ? '' : [
      ticketOk ? btn(power ? P.enterAnyway : P.enter, `data-fp="enter"${power ? ' data-sure="1"' : ''}`, 'primary') : '',
      ...invites.map(v => btn(P.withInvite(v.level), `data-fp="enter" data-invite="${v.level}"${power ? ' data-sure="1"' : ''}`, ticketOk ? '' : 'primary')),
    ].join('');
    el.innerHTML = `<div class="fp-box wide"><h3>${esc(P.enterTitle)}</h3>
<p class="fp-who"><b>${esc(me.name ?? '')}</b>${pw != null ? `<span>${esc(P.power)} ${esc(pw)}</span><em>${esc(P.suggest(sug))}</em>` : ''}</p>
<dl class="fp-facts"><div><dt>${esc(P.ap)}</dt><dd>${esc(Math.floor(me.ap))}${me.ap_max ? ` / ${esc(me.ap_max)}` : ''}</dd></div><div><dt>${esc(ZH ? '金币' : 'Coins')}</dt><dd>${esc(me.coins)}</dd></div></dl>
<p class="fp-cost">${esc(P.ticket(n.ticket, n.ap))} · ${esc(P.limits(n.minutes))}</p>
${why ? `<p class="fp-why">${esc(why)}</p>` : ''}${checks.length ? `<ul class="fp-checks">${checks.map(([k, s]) => `<li class="${k}">${esc(s)}</li>`).join('')}</ul>` : ''}${msgHtml()}
<div class="fp-row">${enterBtns}${me.hero && !why && !me.in_camp ? btn(P.home, 'data-fp="home"', 'primary') : ''}</div>
<button type="button" class="fp-out" data-fp="signout">${esc(P.signOut)}</button></div>`;
    return true;
  }
  function renderWait() {
    const b = document.querySelector('.wild-fog .fp-count');
    if (b && pair) { const s = Math.max(0, Math.round((pair.until - Date.now()) / 1000)); b.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  }
  const msgHtml = () => (msg ? `<p class="fp-msg ${msg.kind}" role="status">${esc(msg.text)}</p>` : '');

  function side(el) {
    if (ending && watch) { el.innerHTML = `<div class="fg-who"><b>${esc(me?.name ?? watch.run.agent)}</b><span class="fg-st ${esc(ending)}">${esc(P.results[ending] ?? ending)}</span></div><p class="fg-where">${esc(T.layer[watch.layer] ?? '')}</p><div class="fp-col">${btn(T.back, 'data-fp="back"', 'primary')}</div>`; return; }
    if (!live()) { el.innerHTML = active && me ? `<div class="fg-who"><b>${esc(me.name ?? '')}</b><span class="fg-st">${esc(P.signedIn)}</span></div>` : ''; return; }
    const v = view, L = T.layer[v.layer] ?? '';
    const bar = (label, n, max, cls) => `<div class="fg-bar ${cls}" data-pct="${(max ? Math.max(0, Math.min(100, n / max * 100)) : 0).toFixed(1)}"><span>${esc(label)}</span><i><b></b></i><em>${esc(Math.round(n))}${max ? ` / ${esc(Math.round(max))}` : ''}</em></div>`;
    el.innerHTML = `<div class="fg-who"><b>${esc(me?.name ?? watch?.run?.agent ?? '')}</b><span class="fg-st live"><i class="fg-dot" aria-hidden="true"></i><span class="fp-clock"></span></span></div>
<p class="fg-where">${esc(L)}${v.tide ? ` · ${esc(T.tideLevel(v.tide))}` : ''}</p>
${bar(T.hp, v.hp, v.max, 'fg-hp')}${bar(T.oil, v.oil, Math.max(450, v.oil), 'fg-oil')}
<dl class="fg-nums"><div><dt>${esc(P.ap)}</dt><dd>${esc(me?.ap != null ? Math.floor(me.ap) : '')}</dd></div><div><dt>${esc(P.coins)}</dt><dd>${esc(v.coins)}</dd></div><div><dt>${esc(T.kills)}</dt><dd>${esc(v.kills)}</dd></div><div><dt>${esc(P.keys)}</dt><dd>${esc(v.keys)}</dd></div></dl>
<section class="fp-act" aria-live="polite">${actHtml()}</section>
${msgHtml()}
${lotsHtml()}
${(v.boons ?? []).length ? `<h3>${esc(T.boons)}</h3><ul class="fg-chips">${v.boons.map(b => `<li data-school="${esc(b.school)}">${esc(nm(b.name))}</li>`).join('')}</ul>` : ''}
${(v.curses ?? []).length ? `<h3>${esc(T.curses)}</h3><ul class="fg-chips curse">${v.curses.map(c => `<li>${esc(nm(c.name))}</li>`).join('')}</ul>` : ''}
<div class="fp-quit">${btn(quitArm ? P.quitSure : P.quit, 'data-fp="quit"', 'danger' + (quitArm ? ' armed' : ''))}</div>`;
    for (const b of el.querySelectorAll('.fg-bar[data-pct]')) b.querySelector('b').style.width = `${b.dataset.pct}%`;
    for (const s of el.querySelectorAll('[data-swatch]')) s.style.setProperty('--c', s.dataset.swatch);
    for (const b of el.querySelectorAll('.fp-foes b[data-pct]')) b.style.width = `${b.dataset.pct}%`;
    tickClock();
  }
  function actHtml() {
    const v = view, pend = v.pending;
    if (pend?.type === 'fight') {
      const ap = rules?.fight_ap ?? 6.5;
      return `<h3 class="fp-h danger">${esc(P.met[pend.from] ?? P.met.pack)}</h3><ul class="fp-foes">${pend.foes.map(f => `<li class="${f.boss ? 'boss' : f.elite ? 'elite' : ''}"><span>${esc(mobName(f))}</span><em>Lv ${esc(f.lvl)}</em><i><b data-pct="${(f.max ? f.hp / f.max * 100 : 0).toFixed(1)}"></b></i></li>`).join('')}</ul>
<div class="fp-col">${btn(P.fight(ap), 'data-fp="fight"', 'primary', (me?.ap ?? 99) < ap)}${btn(pend.from === 'hold' ? P.leaveGate : P.flee(rules?.flee ?? 15), 'data-fp="flee"')}</div>`;
    }
    if (pend?.type === 'boon') {
      return `<h3 class="fp-h boon">${esc(P.boonTitle)}</h3><div class="fp-col">${pend.options.map((o, i) => `<button type="button" class="fp-boon" data-fp="choose" data-pick="${i}" data-school="${esc(o.school)}"${busy ? ' disabled' : ''}><b>${esc(nm(o.name))}</b><span>${esc(nm(o.does))}</span><kbd>${i + 1}</kbd></button>`).join('')}${btn(P.boonsLeave, 'data-fp="choose" data-pick="-1"', 'small')}</div>`;
    }
    if (pend?.type === 'event') {
      const label = o => (o.do === 'rest' ? P.opt.rest(o.oil, o.heal) : o.do === 'accept' ? P.opt.accept(o) : o.do === 'open' ? P.opt.open : o.do === 'leave' ? P.opt.leave
        : o.do === 'oil' ? P.opt.oil(o.price, o.oil) : P.opt[o.do] ? P.opt[o.do](o.price) : o.do);
      return `<h3 class="fp-h">${esc(P.event[pend.kind] ?? pend.kind)}</h3><div class="fp-col">${pend.options.map((o, i) => btn(label(o), `data-fp="choose" data-pick="${i}"`, o.do === 'leave' ? 'small' : '', o.price != null && o.price > v.coins)).join('')}</div>`;
    }
    if (pend?.type === 'bag') {
      const room = v.bag_slots - v.bag.length;
      return `<h3 class="fp-h">${esc(P.bagFull(room))}</h3><ul class="fp-lots pick">${pend.lots.map((l, i) => `<li><label><input type="checkbox" data-take="${i}"${picked.has(i) ? ' checked' : ''}><span class="r-${rarityOf(l)}">${lotName(l)}</span></label></li>`).join('')}</ul>
<div class="fp-col">${btn(P.take(picked.size), 'data-fp="take"', 'primary', !picked.size || picked.size > room)}${btn(P.takeNone, 'data-fp="take-none"', 'small')}</div>`;
    }
    const here = (v.seen ?? []).filter(s => s.steps_away === 0), out = [];
    for (const h of here) {
      if (CONTAINERS.has(h.what) && h.what !== 'vault') out.push(btn(P.search(rules?.search ?? 3), 'data-fp="search"', 'primary'));
      else if (h.what === 'vault') out.push(v.keys ? btn(P.openVault, 'data-fp="search"', 'primary') : `<p class="fp-why">${esc(P.vaultLocked)}</p>`);
      else if (h.what === 'stairs') out.push(btn(P.descend(T.layer[v.layer + 1] ?? ''), 'data-fp="descend"', 'primary'));
      else if (h.what === 'paid') out.push(btn(P.ferry(rules?.paid ?? 40), 'data-fp="extract"', 'primary'));
      else if (OUTS.has(h.what)) out.push(btn(h.what === 'gate' && v.layer > 0 && !h.fire ? P.hold : P.extract, 'data-fp="extract"', 'gold'));
    }
    const near = (v.seen ?? []).filter(s => s.steps_away > 0).slice(0, 6);
    const sensed = v.senses ?? [];
    return `${out.length ? `<h3 class="fp-h">${esc(P.here)} · ${esc(here.map(h => thingName(h.what)).join(' · '))}</h3><div class="fp-col">${out.join('')}</div>` : `<p class="fp-hint">${esc(P.nothing)}</p>`}
${near.length ? `<h3>${esc(P.near)}</h3><ul class="fp-near">${near.map(s => `<li><button type="button" data-fp="goto" data-x="${s.at[0]}" data-y="${s.at[1]}"${busy ? ' disabled' : ''}><i data-swatch="${esc(thingColor(s.what))}" aria-hidden="true"></i><span>${esc(thingName(s.what))}</span><em>${esc(s.steps_away)}</em></button></li>`).join('')}</ul>` : ''}
${sensed.length ? `<h3>${esc(P.sensed)}</h3><ul class="fp-sensed">${sensed.map(s => `<li><span>${esc(thingName(s.what === 'container' ? 'crate' : s.what))}</span><em>${esc(way(s.way))}${s.near ? (ZH ? '，很近' : ', near') : ''}</em></li>`).join('')}</ul>` : ''}`;
  }
  const WAYS_ZH = {N: '北', NE: '东北', E: '东', SE: '东南', S: '南', SW: '西南', W: '西', NW: '西北'};
  const way = d => (ZH ? WAYS_ZH[d] ?? d : d);
  function lotsHtml() {
    const v = view;
    const bag = v.bag.map((l, i) => `<li><span class="r-${rarityOf(l)}">${lotName(l)}</span><span class="fp-lot-act">${swapFrom >= 0 ? '' : btn(P.keep, `data-fp="keep" data-slot="${i}"`, 'tiny')}${btn(dropArm === i ? P.dropSure : P.drop, `data-fp="drop" data-slot="${i}"`, 'tiny' + (dropArm === i ? ' armed' : ''))}</span></li>`).join('');
    const pouch = v.pouch.map((l, i) => `<li><span class="r-${rarityOf(l)}">${lotName(l)}</span><span class="fp-lot-act">${swapFrom >= 0 ? btn(P.swapThis, `data-fp="swap" data-slot="${i}"`, 'tiny primary') : btn(P.unkeep, `data-fp="unkeep" data-slot="${i}"`, 'tiny', v.bag.length >= v.bag_slots)}</span></li>`).join('');
    return `<h3>${esc(P.bag)} <em>${esc(v.bag.length)} / ${esc(v.bag_slots)}</em></h3>${bag ? `<ul class="fp-lots">${bag}</ul>` : ''}
<h3>${esc(P.pouch)} <em>${esc(v.pouch.length)} / ${esc(v.pouch_slots)}</em></h3>${swapFrom >= 0 ? `<p class="fp-hint">${esc(P.swapPick)} ${btn(P.cancel, 'data-fp="swap-cancel"', 'tiny')}</p>` : ''}${pouch ? `<ul class="fp-lots pouch">${pouch}</ul>` : ''}`;
  }

  function pane(el) {
    const tl = (watch?.timeline ?? []).slice(-40).reverse();
    el.innerHTML = `<h3 class="fp-logh">${esc(P.log)}</h3>` + (tl.length ? `<ol class="fp-log">${tl.map(e => { const s = logLine(e); return s ? `<li class="${esc(e.k)}${e.k === 'fight' ? (e.won ? ' won' : ' lost') : ''}">${esc(s)}</li>` : ''; }).join('')}</ol>` : `<p class="fg-empty">${esc(P.noLog)}</p>`);
  }
  const lots = ls => (ls ?? []).map(l => (ZH ? l.name_zh ?? l.name : l.name)).join(ZH ? '、' : ', ');
  function logLine(e) {
    const G = P.logs, bn = k => nm(names.boons[k]?.name) ?? k, cn = k => nm(names.curses[k]?.name) ?? k;
    switch (e.k) {
      case 'search': return G.search(thingName(e.what), lots(e.lots), e.coins);
      case 'fight': return e.won ? G.fightWon(e.rounds, e.hp) : G.fightLost;
      case 'spoils': return `${G.spoils(lots(e.lots), e.coins)}${e.key ? ` · ${G.key}` : ''}${e.exit ? ` · ${G.exit}` : ''}`;
      case 'met': return G.met(P.met[e.from] ?? thingName(e.from));
      case 'alert': return G.alert;
      case 'flee': return G.flee(e.lost ? (ZH ? e.lost.name_zh ?? e.lost.name : e.lost.name) : '');
      case 'boon': return `${G.boon(bn(e.key))}${e.set ? ` · ${G.setOn(nm(names.schools[e.set]?.name) ?? e.set)}` : ''}`;
      case 'curse': return e.blessed ? G.blessed : G.curse(cn(e.curse));
      case 'rest': return G.rest(e.healed);
      case 'life': return `${G.life(e.healed)}${e.curse ? ` · ${G.curse(cn(e.curse))}` : ''}`;
      case 'gamble': return e.won ? G.gambleWon(lots(e.lots), e.coins) : G.gambleLost;
      case 'buy': return G.buy(e.what);
      case 'leave': return G.leave(P.event[e.kind] ?? thingName(e.kind));
      case 'down': return G.down(T.layer[e.layer] ?? '');
      case 'tide': return G.tide(e.level);
      case 'event': return G.event(e.kind, e.healed);
      case 'meet': return G.meet(e.golden ? T.golden : P.event[e.kind] ?? thingName(e.kind));
      case 'bridge': return G.bridge;
      case 'thorns': return G.thorns(e.d);
      case 'rift': return G.rift;
      case 'end': return P.results[e.status] ?? e.status;
      default: return '';
    }
  }

  function render() {
    redraw();
  }

  async function click(e) {
    const b = e.target.closest('[data-fp]');
    if (!b || b.disabled) return false;
    const f = b.dataset.fp, slot = Number(b.dataset.slot);
    if (f !== 'quit') quitArm = 0;
    if (f !== 'drop') dropArm = -1;
    switch (f) {
      case 'pair': await startPair(); break;
      case 'copy': try { await navigator.clipboard.writeText(pair?.say ?? ''); if (pair) pair.copied = true; render(); } catch { } break;
      case 'signout': signOut(); break;
      case 'back': await back(); break;
      case 'enter': { const body = {do: 'enter', ...(b.dataset.invite ? {invite: Number(b.dataset.invite)} : {}), ...(b.dataset.sure ? {sure: true} : {})}; await act(body); if (live()) power = null; else if (!power) await refreshMeQuiet(); break; }
      case 'home': { busy = true; render(); const r = await api('POST', '/api/v1/world/act', {action: 'home'}); busy = false; if (r.status !== 200) say(refusal(r)); await refreshMeQuiet(); break; }
      case 'fight': await act({do: 'fight'}); break;
      case 'flee': await act({do: 'flee'}); break;
      case 'choose': await act({do: 'choose', pick: Number(b.dataset.pick)}); break;
      case 'take': await act({do: 'take', lots: [...picked]}); break;
      case 'take-none': await act({do: 'take', lots: []}); break;
      case 'search': await act({do: 'search'}); break;
      case 'descend': await act({do: 'descend'}); break;
      case 'extract': await act({do: 'extract'}); break;
      case 'goto': walkTo(Number(b.dataset.x), Number(b.dataset.y)); break;
      case 'keep': if (view.pouch.length >= view.pouch_slots) { swapFrom = slot; render(); } else await act({do: 'keep', slot}); break;
      case 'swap': { const from = swapFrom; swapFrom = -1; await act({do: 'keep', slot: from, swap: slot}); break; }
      case 'swap-cancel': swapFrom = -1; render(); break;
      case 'unkeep': await act({do: 'unkeep', slot}); break;
      case 'drop': if (dropArm === slot) { dropArm = -1; await act({do: 'drop', slot}); } else { dropArm = slot; render(); } break;
      case 'quit': if (quitArm && Date.now() - quitArm < 6000) { quitArm = 0; await act({do: 'quit'}); } else { quitArm = Date.now(); render(); } break;
      default: return false;
    }
    return true;
  }
  async function back() { ending = null; await refreshMe(); }
  async function refreshMeQuiet() { const m = msg; await refreshMe(); if (m && !msg) msg = m; render(); }
  function change(e) {
    const c = e.target.closest('[data-take]');
    if (!c) return;
    const i = Number(c.dataset.take);
    if (c.checked) picked.add(i); else picked.delete(i);
    render();
  }
  function onKey(e) {
    if (!active || e.target.closest?.('input, textarea')) return false;
    const d = {ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E', w: 'N', s: 'S', a: 'W', d: 'E', W: 'N', S: 'S', A: 'W', D: 'E'}[e.key];
    if (d && live() && !view.pending) { stepKey(d); return true; }
    if (/^[1-4]$/.test(e.key) && view?.pending?.type === 'boon' && Number(e.key) <= view.pending.options.length && !busy) { act({do: 'choose', pick: Number(e.key) - 1}); return true; }
    return false;
  }

  return {
    get active() { return active; },
    get live() { return live(); },
    get busy() { return busy; },
    async open() {
      active = true;
      key = store.get();
      clearInterval(followT);
      followT = setInterval(follow, 5000);
      if (key) await refreshMe(); else render();
    },
    back,
    close() { active = false; ending = null; clearInterval(poll); clearInterval(clock); clearInterval(followT); clearTimeout(stepT); stepQ = ''; pair = null; },
    card, side, pane, click, change, key: onKey, walkTo, route, hoverLine,
    owns(id) { return !!view && view.run === id; },
  };
}

import {rollItem, rollBeast} from './world-items.js';

export const RUNEWHEEL = {wave: 6.5, ahead: 400_000, cache: 100, moves: 20_000};
const DAY_HI = 'rw_hi', DAY_RUNS = 'rw_runs', MATS = ['ancient_wood', 'mithril', 'rare_hide', 'spirit_grain'];

function bareBrowser() {
  const g = globalThis, noop = () => {};
  const ctx = cv => new Proxy({canvas: cv, getImageData: (x, y, w2, h) => ({data: new Uint8ClampedArray(Math.max(1, w2 * h * 4)), width: w2, height: h}),
    createImageData: (w2, h) => ({data: new Uint8ClampedArray(Math.max(1, (w2.width ?? w2) * (w2.height ?? h) * 4)), width: w2.width ?? w2, height: w2.height ?? h}),
    measureText: t => ({width: String(t).length * 6}), createLinearGradient: () => ({addColorStop: noop}), createRadialGradient: () => ({addColorStop: noop}), createPattern: () => ({})},
  {get: (o, k) => (k in o ? o[k] : noop), set: (o, k, v) => { o[k] = v; return true; }});
  const canvas = () => { const cv = {width: 300, height: 150, style: {}, addEventListener: noop, removeEventListener: noop, toDataURL: () => 'data:,', getBoundingClientRect: () => ({left: 0, top: 0, width: 640, height: 360})};
    let c2; cv.getContext = () => (c2 ??= ctx(cv)); return cv; };
  const store = new Map(), put = (k, v) => { if (g[k] === undefined) g[k] = v; };
  put('document', {createElement: t => (t === 'canvas' ? canvas() : {style: {}, appendChild: noop, addEventListener: noop}), getElementById: () => canvas(), body: {appendChild: noop, style: {}}, addEventListener: noop});
  put('location', {search: '', href: 'https://server/runewheel/'});
  put('localStorage', {getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)});
  put('requestAnimationFrame', noop); put('innerWidth', 640); put('innerHeight', 360); put('devicePixelRatio', 1);
  put('ImageData', class { constructor(data, w2, h) { this.data = data; this.width = w2; this.height = h; } });
  put('parent', {postMessage: noop}); put('addEventListener', noop);
}
let gameCode = null;
const loadGame = () => (gameCode ??= (async () => { bareBrowser(); globalThis.RW_MANUAL = true; return (await import(new URL('../site/runewheel/play.js', import.meta.url).href)).createGame; })());

export function createRunewheel(w) {
  const {db, now, random, fail} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_runewheel (agent_id INTEGER PRIMARY KEY, made_at INTEGER NOT NULL, moved_at INTEGER NOT NULL, input TEXT NOT NULL,
    log TEXT NOT NULL DEFAULT '[]', done INTEGER NOT NULL DEFAULT 0, runs INTEGER NOT NULL DEFAULT 0, result TEXT)`);
  const games = new Map(), queues = new Map();
  const rowOf = id => db.get('SELECT * FROM world_runewheel WHERE agent_id = ?', id);
  const day = () => w.trainDay(now());
  const count = (hero, k) => db.get('SELECT n FROM world_class_day WHERE day = ? AND hero = ? AND k = ?', day(), hero, k)?.n ?? 0;
  const bump = (hero, k, n) => { if (n > 0) db.run('INSERT INTO world_class_day (day, hero, k, n) VALUES (?, ?, ?, ?) ON CONFLICT(day, hero, k) DO UPDATE SET n = n + excluded.n', day(), hero, k, n); };
  const dayOf = c => ({d: String(day()), hi: count(c.hero, DAY_HI), mats: Object.fromEntries(MATS.map(k => [k, count(c.hero, k)])), runs: count(c.hero, DAY_RUNS)});
  const factsOf = c => ({coins: c.coin, ap: c.ap, day: dayOf(c)});

  function inputOf(c) {
    if (!c.hero) fail(403, 'the Runewheel needs a hero: the one you play', 'Sign in with a hero NFT', {error_zh: '符轮守夜需要英雄：用英雄 NFT 登录'});
    const lead = w.warFighter(c), lord = lead.kind === 'lord', all = w.fightersOf(c);
    const profile = {lvl: c.lvl, kind: lord ? 'demon_lord' : 'hero', grade: lord ? null : lead.grade, role: lord ? null : lead.role, cls: w.heroCls(c.hero),
      hp: lead.max ?? lead.hp, atk: lead.atk, def: lead.def, crit: lead.crit ?? 5, critDmg: lead.critDmg ?? 150, power: Math.round(w.leadPower(c) || 0),
      heroes: all.slice(1).filter(h => h.kind !== 'lord' && h.role).map(h => ({id: h.id, grade: h.grade, role: h.role, cls: w.heroCls(h.id), lvl: h.fights ?? h.lvl, hp: h.max ?? h.hp, atk: h.atk, def: h.def, crit: 5, critDmg: 150, from: 'base'}))};
    return {profile, sel: null};
  }
  async function gameOf(row) {
    const log = JSON.parse(row.log), held = games.get(row.agent_id);
    if (held && held.made === row.made_at && held.n === log.length) { games.delete(row.agent_id); games.set(row.agent_id, held); return held; }
    const createGame = await loadGame();
    const game = await createGame({qs: 'server=1&tut=0', input: JSON.parse(row.input)});
    for (const a of log) game.act(a);
    const g = {game, made: row.made_at, n: log.length};
    games.set(row.agent_id, g);
    while (games.size > RUNEWHEEL.cache) games.delete(games.keys().next().value);
    return g;
  }
  const serial = (id, fn) => { const p = (queues.get(id) ?? Promise.resolve()).then(fn, fn); queues.set(id, p.catch(() => {})); return p; };

  function open(c) {
    const r = rowOf(c.agent_id);
    if (r && !r.done) return r;
    const input = inputOf(c), t = now();
    db.run(`INSERT INTO world_runewheel (agent_id, made_at, moved_at, input, log, done, runs) VALUES (?, ?, ?, ?, '[]', 0, 0)
      ON CONFLICT(agent_id) DO UPDATE SET made_at = excluded.made_at, moved_at = excluded.moved_at, input = excluded.input, log = '[]', done = 0, result = NULL`, c.agent_id, t, t, JSON.stringify(input));
    return rowOf(c.agent_id);
  }
  const runView = r => ({run: {made_at: r.made_at, input: JSON.parse(r.input), moves: JSON.parse(r.log)}});

  function applyMove(c, r, g, m) {
    const log = JSON.parse(r.log);
    if (log.length >= RUNEWHEEL.moves) fail(429, 'this run has too many moves', 'Settle it and begin another');
    const t = ['click', 'drag', 'key'].includes(m?.t) ? m.t : fail(400, 'a move: {t: "click", x, y} | {t: "drag", x0, y0, x, y} | {t: "key", k}');
    const num = v => (Number.isFinite(Number(v)) ? Number(v) : fail(400, 'a move\'s place is two numbers'));
    const tick = Math.floor(num(m.tick ?? 0)), at = g.game.tick;
    if (tick < at) fail(409, `the run is at step ${at}; this move was at ${tick}`, 'Load the run again (GET /api/v1/world/runewheel)', {at});
    if (tick - at > RUNEWHEEL.ahead) fail(400, 'that move is too far ahead of the run');
    const move = {t, tick, ...(t === 'click' ? {x: num(m.x), y: num(m.y)} : t === 'drag' ? {x0: num(m.x0), y0: num(m.y0), x: num(m.x), y: num(m.y)} : {k: [' ', 'Enter', 'Escape'].includes(m.k) ? m.k : fail(400, 'a key: " ", "Enter" or "Escape"')})};
    if (m.rig && !r.runs) move.rig = true;
    const s0 = g.game.summary();
    g.game.catchUp(tick);
    const s1 = g.game.summary();
    book(c, s0, s1);
    move.seed = Math.floor(random() * 2 ** 32);
    move.w = factsOf(c);
    g.game.act(move);
    const s2 = g.game.summary();
    book(c, {coins: move.w.coins, apUsed: s1.apUsed, day: move.w.day}, s2);
    log.push(move); g.n = log.length;
    const paid = s2.ended && !s0.ended ? pay(c, s2) : null;
    db.run('UPDATE world_runewheel SET log = ?, moved_at = ?, done = ?, runs = runs + ?, result = COALESCE(?, result) WHERE agent_id = ?',
      JSON.stringify(log), now(), paid ? 1 : 0, paid ? 1 : 0, paid ? JSON.stringify(paid) : null, c.agent_id);
    if (paid) games.delete(c.agent_id);
    const after = s2;
    return {move: {seed: move.seed, w: move.w, rig: !!move.rig}, run: {step: after.tick, phase: after.phase, wave: after.wave, coins: c.coin, ap: c.ap}, ...(paid ? {ended: paid} : {})};
  }
  function agentMove(c, r, g, body) {
    const log = JSON.parse(r.log);
    if (log.length >= RUNEWHEEL.moves) fail(429, 'this run has too many moves', 'Settle it and begin another');
    const name = String(body.act ?? ''), int = v => (v === undefined ? undefined : Number.isFinite(Number(v)) ? Math.floor(Number(v)) : fail(400, `${name}: its numbers must be numbers`));
    const args = Object.fromEntries(Object.entries({col: int(body.col), pick: int(body.pick), unit: int(body.unit), into: int(body.into),
      heroes: Array.isArray(body.heroes) ? body.heroes.slice(0, 5).map(int) : undefined}).filter(([, v]) => v !== undefined));
    const s0 = g.game.summary();
    const move = {t: 'do', name, args, tick: g.game.tick, seed: Math.floor(random() * 2 ** 32), w: factsOf(c)};
    g.game.act(move);
    if (g.game.G.refused) { games.delete(c.agent_id); fail(400, g.game.G.refused, 'See "can" in {"do": "look"}'); }
    const s2 = g.game.summary();
    book(c, {coins: move.w.coins, apUsed: s0.apUsed, day: move.w.day}, s2);
    log.push(move); g.n = log.length;
    const paid = s2.ended && !s0.ended ? pay(c, s2) : null;
    db.run('UPDATE world_runewheel SET log = ?, moved_at = ?, done = ?, runs = runs + ?, result = COALESCE(?, result) WHERE agent_id = ?',
      JSON.stringify(log), now(), paid ? 1 : 0, paid ? 1 : 0, paid ? JSON.stringify(paid) : null, c.agent_id);
    const view = g.game.view();
    if (paid) games.delete(c.agent_id);
    return {view: {...view, coins: c.coin, action_points: Math.floor(c.ap * 10) / 10}, ...(paid ? {ended: paid} : {})};
  }
  function book(c, from, to) {
    const coins = to.coins - from.coins;
    if (coins) c.coin = Math.max(0, c.coin + coins);
    const ap = to.apUsed - from.apUsed;
    if (ap > 0) { if (c.ap >= w.apMax(c)) c.ap_at = now(); c.ap = Math.max(0, c.ap - ap); }
    bump(c.hero, DAY_HI, (to.day.hi ?? 0) - (from.day.hi ?? 0));
    for (const k of MATS) bump(c.hero, k, (to.day.mats?.[k] ?? 0) - (from.day.mats?.[k] ?? 0));
    bump(c.hero, DAY_RUNS, (to.day.runs ?? 0) - (from.day.runs ?? 0));
  }
  function syncTo(c, r, g, tick) {
    if (!Number.isFinite(tick) || tick < g.game.tick || tick - g.game.tick > RUNEWHEEL.ahead) fail(400, 'sync to a step at or past the run\'s');
    const s0 = g.game.summary();
    g.game.catchUp(Math.floor(tick));
    const s1 = g.game.summary();
    book(c, s0, s1);
    const paid = s1.ended && !s0.ended ? pay(c, s1) : null;
    const rec = {t: 'key', k: 'Tab', tick: s1.tick, seed: Math.floor(random() * 2 ** 32), w: factsOf(c)};
    g.game.act(rec);
    const log = JSON.parse(r.log); log.push(rec); g.n = log.length;
    db.run('UPDATE world_runewheel SET log = ?, moved_at = ?, done = ?, runs = runs + ?, result = COALESCE(?, result) WHERE agent_id = ?',
      JSON.stringify(log), now(), paid ? 1 : 0, paid ? 1 : 0, paid ? JSON.stringify(paid) : null, c.agent_id);
    if (paid) games.delete(c.agent_id);
    return {run: {step: s1.tick, phase: s1.phase, wave: s1.wave, coins: c.coin, ap: c.ap}, ...(paid ? {ended: paid} : {})};
  }
  function pay(c, s) {
    const E = s.end, bank = E.bank ?? {}, got = {xp: 0, hero_xp: 0, goods: {}, gear: 0};
    if (bank.xp > 0) { w.gainXp(c, bank.xp); got.xp = bank.xp; }
    if (bank.heroXp > 0) for (const id of s.heroes) if (w.heroXp(c, id, bank.heroXp)) got.hero_xp += bank.heroXp;
    const goods = {...(bank.goods ?? {})}, gear = [...(bank.gear ?? [])];
    for (const p of E.prizes ?? []) { if (p.gear) gear.push(p.gear); else if (p.mat) goods[p.mat[0]] = (goods[p.mat[0]] ?? 0) + p.mat[1]; }
    const known = Object.fromEntries(Object.entries(goods).filter(([k, n]) => n > 0 && w.knownGoods(k)));
    if (Object.keys(known).length) { c.bag = JSON.stringify(w.add(w.bagOf(c), known)); got.goods = known; }
    for (const p of gear) {
      const ilvl = Math.max(1, Math.round(p.lvl || c.lvl));
      const it = p.beast ? (p.kind ? rollBeast(random, p.kind, {ilvl, rarity: 1}) : null) : rollItem(random, {ilvl, rarity: Math.max(0, Math.min(4, Math.round(p.grade) || 0))});
      if (!it) continue;
      if (it.rarity >= 2) it.unid = true;
      if (w.bagFree(c) > 0) w.giveItem(c, it); else w.toBox(c, it, 'runewheel');
      got.gear++;
    }
    return {held: E.held, tier: E.tier + 1, ...got};
  }

  return {
    view: async agent => { const c = w.fresh(agent.id); const r = open(c); const last = r.result ? JSON.parse(r.result) : null; return {...runView(r), runs_ended: r.runs, ...(last ? {last} : {})}; },
    act: (agent, body = {}) => serial(agent.id, async () => {
      let r0 = rowOf(agent.id);
      if (body.do === 'look' || body.do === 'play') {
        const last = r0?.done && r0.result ? JSON.parse(r0.result) : null;
        if (!r0 || r0.done) { w.tx('runewheel', () => { const c = w.fresh(agent.id); open(c); w.save(c); }); r0 = rowOf(agent.id); }
        const g = await gameOf(r0);
        if (body.do === 'look') { const c = w.fresh(agent.id); return {view: {...g.game.view(), coins: c.coin, action_points: Math.floor(c.ap * 10) / 10}, ...(last ? {last_run: last} : {})}; }
        return w.tx('runewheel', () => { const c = w.fresh(agent.id), r = rowOf(agent.id); if (!r || r.done || r.made_at !== r0.made_at) fail(409, 'the run changed: look again'); const out = agentMove(c, r, g, body); w.save(c); return out; });
      }
      if (body.do === 'new' || !r0 || r0.done) return w.tx('runewheel', () => { const c = w.fresh(agent.id); const r = open(c); w.save(c); return runView(r); });
      if (body.do !== 'move' && body.do !== 'sync') fail(400, 'do: "look", "play" (with act), "move" (with a move), "sync" (with its step) or "new"');
      const g = await gameOf(r0);
      return w.tx('runewheel', () => { const c = w.fresh(agent.id), r = rowOf(agent.id); if (!r || r.done || r.made_at !== r0.made_at) fail(409, 'the run changed: load it again'); const out = body.do === 'sync' ? syncTo(c, r, g, Number(body.tick)) : applyMove(c, r, g, body.move ?? {}); w.save(c); return out; });
    }),
    _games: games,
  };
}

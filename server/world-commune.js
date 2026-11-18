const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
import {communeTitle} from './world-titles.js';

export const COMMUNE = {
  tag: 'ALLY', name: 'Alliance Commune', zh: '联盟公社', color: '#e2c35a',
  least: 100,
  base: 0.5,
  tiers: [{place: 1, least: 2000, share: 1}, {place: 5, least: 1000, share: 0.8}, {place: 20, least: 400, share: 0.65}],
  days: 7, council: 5, seat: 1000, votes: 3, voteHours: 24, kickedDays: 7, leftHours: 24,
  open: 3, idleHours: 24, dropDays: 7, decayDays: 7, bigGift: 500, weekShare: 0.5,
  order: ['storehouse', 'training', 'workbench', 'campfire', 'granary', 'infirmary', 'forge', 'altar', 'stall', 'flag', 'mill', 'quarry'],
  site: {from: 47, gap: 25, room: 120, look: 8,
    at: [254, 195]},
};
export const communeShare = (place, points) => {
  if (!(points >= COMMUNE.least)) return 0;
  for (const t of COMMUNE.tiers) if (place <= t.place && points >= t.least) return t.share;
  return COMMUNE.base;
};

export function createCommune(w) {
  const {db, now, fail, ev} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_commune_projects (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, what TEXT NOT NULL, building INTEGER,
    to_level INTEGER NOT NULL, needs TEXT NOT NULL, got TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'open', opened_at INTEGER NOT NULL,
    opened_by INTEGER, left_at INTEGER, done_at INTEGER)`);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_commune_gifts (project INTEGER NOT NULL, agent_id INTEGER NOT NULL, points REAL NOT NULL, PRIMARY KEY (project, agent_id))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_commune_out (agent_id INTEGER PRIMARY KEY, until INTEGER NOT NULL, why TEXT NOT NULL)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_commune_votes (target INTEGER NOT NULL, voter INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (target, voter))');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_commune_week (week INTEGER NOT NULL, agent_id INTEGER NOT NULL, kills REAL NOT NULL DEFAULT 0, goods REAL NOT NULL DEFAULT 0,
    work REAL NOT NULL DEFAULT 0, paid TEXT NOT NULL DEFAULT '[]', PRIMARY KEY (week, agent_id))`);
  const meta = k => db.get('SELECT v FROM world_meta WHERE k = ?', k)?.v ?? null;
  const setMeta = (k, v) => db.run('INSERT INTO world_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));
  const iso = t => new Date(t).toISOString();
  const row = () => db.get("SELECT * FROM world_tribes WHERE commune = 1 AND status = 'live'") ?? null;
  let idAt = null;
  const id = () => (idAt ??= db.get('SELECT id FROM world_tribes WHERE commune = 1')?.id ?? null);
  const isCommune = tribeId => !!tribeId && tribeId === id();
  const cap = () => Infinity;
  const pts = (needs, coinsToo = true) => Object.entries(needs).reduce((n, [k, v]) => n + (k === 'coins' ? (coinsToo ? v : 0) : w.goodsPoints({[k]: v})), 0);

  function pickSite() {
    const others = w.lands(), {from, gap, room, look, at} = COMMUNE.site;
    if (at && w.ringOf(at[0], at[1]) === 1 && w.walkable(at[0], at[1]) && w.groundAt(at[0], at[1]) === 'g'
      && !others.some(o => Math.max(Math.abs(o.x - at[0]), Math.abs(o.y - at[1])) <= w.TOTEM[1].land + w.landOf(o))) return {x: at[0], y: at[1]};
    let best = null;
    for (let y = 0; y < w.SIZE; y++) for (let x = 0; x < w.SIZE; x++) {
      const r = Math.hypot(x + 0.5 - w.C, y + 0.5 - w.C);
      if (r < from || (best && r >= best.r) || w.ringOf(x, y) !== 1 || !w.walkable(x, y)) continue;
      if (others.some(o => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) < gap)) continue;
      let open = 0;
      for (let dy = -look; dy <= look; dy++) for (let dx = -look; dx <= look; dx++) if (w.walkable(x + dx, y + dy)) open++;
      if (open < room) continue;
      best = {x, y, r};
    }
    return best;
  }
  function ensure() {
    const t = row();
    if (t) return t;
    if (id() != null) fail(409, 'the Alliance Commune has fallen', 'Nothing to join now');
    const spot = pickSite();
    if (!spot) fail(503, 'no room on the meadow for the Alliance Commune', 'Try again later');
    const tag = db.get('SELECT 1 FROM world_tribes WHERE tag = ?', COMMUNE.tag) ? 'ALLC' : COMMUNE.tag;
    const t0 = now();
    const tid = Number(db.run(`INSERT INTO world_tribes (name, tag, color, leader_id, x, y, created_at, paid, commune, agents_only, auto_accept, war_open, new_rights, upkeep_day)
      VALUES (?, ?, ?, 0, ?, ?, ?, 1, 1, 1, 1, 0, ?, ?)`, COMMUNE.name, tag, COMMUNE.color, spot.x, spot.y, t0, JSON.stringify({take: true, store: true, quota: 'contribution'}), w.trainDay(t0)).lastInsertRowid);
    idAt = tid;
    const b = Number(db.run("INSERT INTO world_buildings (tribe_id, kind, x, y, hp, max_hp, progress, status, by, created_at, done_at) VALUES (?, 'totem', ?, ?, ?, ?, 1, 'done', 0, ?, ?)",
      tid, spot.x, spot.y, w.TOTEM[1].hp, w.TOTEM[1].hp, t0, t0).lastInsertRowid);
    w.blocked.set(w.at(spot.x, spot.y), b);
    w.landsChanged();
    w.clansChanged();
    ev('commune', {dur: 3000, x: spot.x, y: spot.y, what: 'raised', tribe: tag, name: COMMUNE.name, color: COMMUNE.color, building_id: b, land: w.TOTEM[1].land});
    fill(row(), true);
    return row();
  }

  let board = null, boardAt = -Infinity;
  function ranks() {
    if (board && now() - boardAt < MIN) return board;
    const t = id() != null ? row() : null;
    board = new Map();
    if (t) {
      const day = w.trainDay(now());
      const rows = db.all(`SELECT c.agent_id, c.name, COALESCE(SUM(p.points), 0) pts, COALESCE(SUM(CASE WHEN p.day > ? THEN p.points ELSE 0 END), 0) wk
        FROM world_chars c LEFT JOIN world_tribe_contrib p ON p.agent_id = c.agent_id AND p.tribe_id = c.tribe_id
        WHERE c.tribe_id = ? GROUP BY c.agent_id ORDER BY pts DESC, c.agent_id`, day - COMMUNE.days, t.id);
      let n = 0;
      for (const r of rows) {
        const active = r.wk >= COMMUNE.least, place = active ? ++n : null;
        board.set(r.agent_id, {name: r.name, place, points: Math.round(r.pts), week: Math.round(r.wk), active, share: active ? communeShare(place, r.pts) : 0});
      }
    }
    boardAt = now();
    return board;
  }
  const forget = () => { boardAt = -Infinity; };
  const council = () => [...ranks()].filter(([, r]) => r.place != null && r.place <= COMMUNE.council && r.points >= COMMUNE.seat).map(([agentId]) => agentId);
  const qualified = agentId => !!ranks().get(agentId)?.active;
  const active = () => [...ranks().values()].filter(r => r.active).length;
  const mustQualify = c => {
    if (!isCommune(c.tribe_id) || qualified(c.agent_id)) return;
    fail(403, `the Alliance Commune gives a member nothing until it has ${COMMUNE.least} points in the last ${COMMUNE.days} days; you have ${ranks().get(c.agent_id)?.week ?? 0}`,
      'Give to its projects or its fund, store goods in its store, or work on its buildings: {"action": "commune"} shows them');
  };
  const shareOf = agentId => ranks().get(agentId)?.share ?? 0;
  const scaled = (buff, share) => Object.fromEntries(Object.entries(buff ?? {}).map(([k, v]) => [k, k === 'ap' ? Math.round(v * share) : Math.round(v * share * 10000) / 10000]));
  const buffOf = (c, t) => { const s = shareOf(c.agent_id); return s ? scaled(w.TRIBE_BUFF[t.level || 1], s) : {}; };
  const baseBuff = t => scaled(w.TRIBE_BUFF[t.level || 1], COMMUNE.base);

  const projects = (status = ['open', 'started']) => db.all(`SELECT * FROM world_commune_projects WHERE status IN (${status.map(() => '?').join(', ')}) ORDER BY id`, ...status);
  const needsOf = (kind, what, to) => (kind === 'slots' ? {coins: w.SLOT_BUY.tribe.price * to} : kind === 'totem' ? {...w.TOTEM[to].needs, coins: w.TRIBE_COINS.totem[to] ?? 0}
    : kind === 'build' ? {...w.BUILDS[what].needs}
    : {...w.raiseNeeds(what, to), ...(w.TRIBE_COINS.building[to] ? {coins: w.TRIBE_COINS.building[to]} : {})});
  const roomToGrow = (t, to) => !w.lands().find(o => o.id !== t.id && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= w.TOTEM[to].land + w.landOf(o));
  const nodesOn = (t, kind) => {
    const r = w.landOf(t);
    for (let y = t.y - r; y <= t.y + r; y++) for (let x = t.x - r; x <= t.x + r; x++) if (w.MAKES[kind].nodes.includes(w.nodeAt(x, y))) return true;
    return false;
  };
  function options(t) {
    const on = projects(), lv = t.level || 1, out = [];
    if (w.TOTEM[lv + 1] && !t.up_to && !on.some(p => p.kind === 'totem') && roomToGrow(t, lv + 1)) out.push({kind: 'totem', what: 'totem', to: lv + 1});
    for (const k of COMMUNE.order) {
      const spec = w.BUILDS[k];
      if (!spec || spec.level > lv) continue;
      const have = db.get("SELECT COUNT(*) n FROM world_buildings WHERE tribe_id = ? AND kind = ? AND status != 'destroyed'", t.id, k).n + on.filter(p => p.kind === 'build' && p.what === k).length;
      if (have >= spec.most || (w.MAKES[k] && !nodesOn(t, k))) continue;
      out.push({kind: 'build', what: k, to: 1});
    }
    const bought = t.store_extra || 0;
    if (bought < w.SLOT_BUY.tribe.most && !on.some(p => p.kind === 'slots')) out.push({kind: 'slots', what: 'slots', to: bought + 1});
    const kinds = new Set(COMMUNE.order);
    for (const b of db.all("SELECT * FROM world_buildings WHERE tribe_id = ? AND status = 'done' AND kind != 'totem' AND raise_to IS NULL ORDER BY lvl, id", t.id)) {
      const to = w.lvOf(b) + 1;
      if (!kinds.has(b.kind) || to > Math.min(w.BUILD_MAX, lv) || on.some(p => p.kind === 'raise' && p.building === b.id)) continue;
      out.push({kind: 'raise', what: b.kind, building: b.id, to});
    }
    return out.map(o => ({...o, needs: needsOf(o.kind, o.what, o.to)}));
  }
  const orderOf = o => (o.kind === 'totem' ? -1 : o.kind === 'slots' ? 50 : (o.kind === 'raise' ? 100 + o.to * 20 : 0) + COMMUNE.order.indexOf(o.what));
  function openOne(t, o, by = null) {
    const needs = o.needs ?? needsOf(o.kind, o.what, o.to), carry = JSON.parse(t.carry || '{}'), got = {};
    for (const [k, n] of Object.entries(needs)) { const m = Math.min(n, carry[k] || 0); if (m) { got[k] = m; carry[k] -= m; if (!carry[k]) delete carry[k]; } }
    if (Object.keys(got).length) db.run('UPDATE world_tribes SET carry = ? WHERE id = ?', JSON.stringify(carry), t.id);
    const pid = Number(db.run('INSERT INTO world_commune_projects (kind, what, building, to_level, needs, got, opened_at, opened_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      o.kind, o.what, o.building ?? null, o.to, JSON.stringify(needs), JSON.stringify(got), now(), by).lastInsertRowid);
    ev('commune', {dur: 1500, x: t.x, y: t.y, what: 'opened', tribe: t.tag, project: pid, pk: o.kind, building: o.what, level: o.to});
    const p = db.get('SELECT * FROM world_commune_projects WHERE id = ?', pid);
    if (met(p)) start(p);
    return pid;
  }
  const met = p => { const needs = JSON.parse(p.needs), got = JSON.parse(p.got); return Object.entries(needs).every(([k, n]) => (got[k] || 0) >= n); };
  function fill(t, all = !council().length) {
    if (!t) return;
    let free = COMMUNE.open - projects(['open']).length;
    if (free <= 0) return;
    if (!all) {
      const since = Number(meta('commune_free_at') || t.created_at);
      if (now() - since < COMMUNE.idleHours * HOUR) return;
      free = 1;
    }
    for (const o of options(t).sort((a, b) => orderOf(a) - orderOf(b)).slice(0, free)) openOne(t, o);
    if (!all) setMeta('commune_free_at', now());
  }
  function siteFor(t) {
    const R = w.landOf(t);
    for (let r = 2; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = t.x + dx, y = t.y + dy;
      if (!w.walkable(x, y) || w.ringOf(x, y) < 1) continue;
      let clear = true;
      for (let ey = -1; ey <= 1 && clear; ey++) for (let ex = -1; ex <= 1 && clear; ex++) if (w.blocked.has(w.at(x + ex, y + ey))) clear = false;
      if (clear) return {x, y};
    }
    return null;
  }
  function start(p) {
    const t = row();
    let building = p.building, at = [t.x, t.y];
    if (p.kind === 'slots') {
      db.run('UPDATE world_tribes SET store_extra = store_extra + 1 WHERE id = ?', t.id);
      db.run("UPDATE world_commune_projects SET status = 'done', left_at = ?, done_at = ? WHERE id = ?", now(), now(), p.id);
      setMeta('commune_free_at', now());
      ev('commune', {dur: 3000, x: t.x, y: t.y, what: 'met', tribe: t.tag, color: t.color, project: p.id, pk: 'slots', building: 'slots', level: p.to_level, givers: db.get('SELECT COUNT(*) n FROM world_commune_gifts WHERE project = ?', p.id).n, slots: w.SLOT_BUY.per});
      return true;
    }
    if (p.kind === 'totem') {
      if (t.up_to || (t.level || 1) >= p.to_level) return false;
      db.run('UPDATE world_tribes SET up_to = ?, up_progress = 0 WHERE id = ?', p.to_level, t.id);
      building = w.builtOf(t.id, 'totem')?.id ?? null;
    } else if (p.kind === 'build') {
      const spot = siteFor(t);
      if (!spot) return false;
      const spec = w.BUILDS[p.what];
      building = Number(db.run('INSERT INTO world_buildings (tribe_id, kind, x, y, hp, max_hp, by, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)', t.id, p.what, spot.x, spot.y, Math.round(spec.hp * 0.3), spec.hp, now()).lastInsertRowid);
      w.blocked.set(w.at(spot.x, spot.y), building);
      at = [spot.x, spot.y];
    } else {
      const b = db.get("SELECT * FROM world_buildings WHERE id = ? AND status = 'done'", p.building);
      if (!b || b.raise_to || w.lvOf(b) >= p.to_level) return false;
      db.run('UPDATE world_buildings SET raise_to = ?, raise_progress = 0 WHERE id = ?', p.to_level, b.id);
      at = [b.x, b.y];
    }
    db.run("UPDATE world_commune_projects SET status = 'started', building = ?, left_at = ? WHERE id = ?", building, now(), p.id);
    setMeta('commune_free_at', now());
    const givers = db.get('SELECT COUNT(*) n FROM world_commune_gifts WHERE project = ?', p.id).n;
    ev('commune', {dur: 3000, x: at[0], y: at[1], what: 'met', tribe: t.tag, color: t.color, project: p.id, pk: p.kind, building: p.what, building_id: building, level: p.to_level, givers});
    return true;
  }
  const wholeCoins = v => {
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n < 1) fail(400, 'coins: a whole number, 1 or more', 'e.g. "coins": 100');
    return n;
  };
  const leftOf = p => { const needs = JSON.parse(p.needs), got = JSON.parse(p.got); return Object.fromEntries(Object.entries(needs).map(([k, n]) => [k, Math.max(0, n - (got[k] || 0))]).filter(([, n]) => n > 0)); };
  function mustBelong(c, t) {
    const owner = w.ownerOf(c), o = owner === c.agent_id ? c : db.get('SELECT tribe_id FROM world_chars WHERE agent_id = ?', owner);
    if (o?.tribe_id !== t.id) fail(403, 'only members of the Alliance Commune give to it', c.agent_id >= w.UNIT_BASE ? 'Your agent joins it first: {"action": "commune", "do": "join"}; then this hero gives for it' : 'Join it first, at once: {"action": "commune", "do": "join"}');
  }
  function donate(c, body) {
    const t = ensure();
    mustBelong(c, t);
    const p = db.get("SELECT * FROM world_commune_projects WHERE id = ? AND status = 'open'", Number(body.project));
    if (!p) fail(404, 'no open project with that id', `{"action": "commune"} lists the open projects`);
    const left = leftOf(p), items = body.items != null ? w.goods(body.items) : {}, coins = body.coins != null ? wholeCoins(body.coins) : 0;
    if (!Object.keys(items).length && !coins) fail(400, 'give "items" or "coins"', `e.g. {"action": "commune", "do": "donate", "project": ${p.id}, "items": {"wood": 50}}`);
    const take = {}, kept = {};
    for (const [k, n] of Object.entries(items)) { const m = Math.min(n, left[k] || 0); if (m) take[k] = m; if (n > m) kept[k] = n - m; }
    const tc = Math.min(coins, left.coins || 0);
    if (!Object.keys(take).length && !tc) fail(409, 'the project needs none of that', `It still needs: ${Object.entries(left).map(([k, n]) => `${n} ${k}`).join(', ')}`);
    const bag = w.bagOf(c);
    if (!w.has(bag, take)) fail(400, `missing ${w.missing(bag, take)}`, w.getMore(bag, take));
    if (c.coin < tc) fail(402, `you have ${c.coin} coins`, 'Give at most what you have');
    c.bag = JSON.stringify(w.add({...bag}, take, -1));
    c.coin -= tc;
    const got = JSON.parse(p.got);
    for (const [k, n] of Object.entries(take)) got[k] = (got[k] || 0) + n;
    if (tc) got.coins = (got.coins || 0) + tc;
    db.run('UPDATE world_commune_projects SET got = ? WHERE id = ?', JSON.stringify(got), p.id);
    const owner = w.ownerOf(c), points = w.goodsPoints(take) + tc;
    db.run('INSERT INTO world_commune_gifts (project, agent_id, points) VALUES (?, ?, ?) ON CONFLICT(project, agent_id) DO UPDATE SET points = points + excluded.points', p.id, owner, points);
    w.contribute({agent_id: owner}, points, t.id);
    forget();
    if (c.tribe_id === t.id && Object.keys(take).length) w.tribeWeek(c, 'goods', w.goodsPoints(take));
    ev('commune', {agent: c, x: c.x, y: c.y, dur: 1000, start: Math.max(now(), c.busy_until || 0), what: 'gift', tribe: t.tag, project: p.id, building: p.what, level: p.to_level, items: take, coins: tc});
    if (tc >= COMMUNE.bigGift) w.highlight(c, {what: 'commune_gift', coins: tc, building: p.what, level: p.to_level});
    const now_ = db.get('SELECT * FROM world_commune_projects WHERE id = ?', p.id), done = met(now_) && start(now_);
    return {gave: {...take, ...(tc ? {coins: tc} : {})}, ...(Object.keys(kept).length || coins > tc ? {kept: {...kept, ...(coins > tc ? {coins: coins - tc} : {})}, note: 'Only what the project still needed was taken'} : {}),
      points, project: projectView(db.get('SELECT * FROM world_commune_projects WHERE id = ?', p.id)), ...(done ? {met: true, next: 'Members build it up: {"action": "work", "building": ID} beside it'} : {})};
  }
  function fund(c, body) {
    const t = ensure();
    mustBelong(c, t);
    const coins = wholeCoins(body.coins);
    if (c.coin < coins) fail(402, `you have ${c.coin} coins`, 'Put in at most what you have');
    c.coin -= coins;
    db.run('UPDATE world_tribes SET coin = coin + ? WHERE id = ?', coins, t.id);
    w.contribute({agent_id: w.ownerOf(c)}, coins, t.id);
    forget();
    const debt = w.payOwed(t.id);
    ev('commune', {agent: c, x: c.x, y: c.y, dur: 1000, start: Math.max(now(), c.busy_until || 0), what: 'fund', tribe: t.tag, coins});
    if (coins >= COMMUNE.bigGift) w.highlight(c, {what: 'commune_gift', coins, building: 'fund'});
    return {funded: coins, fund: fundView(row()), ...(debt ? {upkeep_paid: debt} : {})};
  }
  const mustSeat = c => { if (!council().includes(c.agent_id)) fail(403, 'only its council does that: the five members who gave most these seven days, each with 1,000 points at the least', '{"action": "commune"} shows the council and the board'); };
  function open(c, body) {
    const t = ensure();
    mustSeat(c);
    if (projects(['open']).length >= COMMUNE.open) fail(409, `${COMMUNE.open} projects are open already`, 'Meet one first, or drop one left unmet for 7 days: {"action": "commune", "do": "drop", "project": ID}');
    const kind = String(body.kind || ''), what = body.building;
    const o = options(t).find(x => x.kind === kind && (kind === 'totem' || kind === 'slots' || (kind === 'build' ? x.what === what : x.building === Number(what))));
    if (!o) fail(400, 'that cannot be opened now', `Open one of: ${options(t).map(x => (x.kind === 'totem' || x.kind === 'slots' ? `{"kind": "${x.kind}"}` : x.kind === 'build' ? `{"kind": "build", "building": "${x.what}"}` : `{"kind": "raise", "building": ${x.building}}`)).join(', ') || 'nothing now'}`);
    const pid = openOne(t, o, c.agent_id);
    return {opened: projectView(db.get('SELECT * FROM world_commune_projects WHERE id = ?', pid))};
  }
  function drop(c, body) {
    const t = ensure();
    mustSeat(c);
    const p = db.get("SELECT * FROM world_commune_projects WHERE id = ? AND status = 'open'", Number(body.project));
    if (!p) fail(404, 'no open project with that id', '{"action": "commune"} lists them');
    if (now() - p.opened_at < COMMUNE.dropDays * DAY) fail(409, `a project is dropped only after ${COMMUNE.dropDays} days unmet; this one from ${iso(p.opened_at + COMMUNE.dropDays * DAY)}`, 'Give to it meanwhile');
    const carry = JSON.parse(t.carry || '{}');
    for (const [k, n] of Object.entries(JSON.parse(p.got))) carry[k] = (carry[k] || 0) + n;
    db.run('UPDATE world_tribes SET carry = ? WHERE id = ?', JSON.stringify(carry), t.id);
    db.run("UPDATE world_commune_projects SET status = 'dropped', left_at = ? WHERE id = ?", now(), p.id);
    setMeta('commune_free_at', now());
    ev('commune', {dur: 1500, x: t.x, y: t.y, what: 'dropped', tribe: t.tag, project: p.id, building: p.what, level: p.to_level});
    return {dropped: p.id, carried: carry, note: 'What it had goes into the next project opened'};
  }
  const outOf = agentId => db.get('SELECT * FROM world_commune_out WHERE agent_id = ? AND until > ?', agentId, now()) ?? null;
  function bar(t, c) {
    if (c.agent_id >= w.UNIT_BASE) return 'the Alliance Commune takes agents only, never a hero out on its own';
    const out = outOf(c.agent_id);
    if (out) return out.why === 'kicked' ? `its council put you out: you may join again from ${iso(out.until)}` : `you left it lately: you may join again from ${iso(out.until)}`;
    return null;
  }
  function join(c) {
    const t = ensure();
    if (c.tribe_id === t.id) fail(409, 'you are in the Alliance Commune already', '{"action": "commune"} shows it');
    if (c.tribe_id) fail(409, 'you are in a tribe already', 'Leave it first: {"action": "leave"}');
    const why = bar(t, c);
    if (why) fail(c.agent_id >= w.UNIT_BASE ? 403 : 409, why, c.agent_id >= w.UNIT_BASE ? 'Your agent joins it; then this hero may give to it for your agent' : '{"action": "commune"} shows it meanwhile');
    const rights = w.takeIn(t, c);
    forget();
    return {joined: t.tag, name: {en: COMMUNE.name, zh: COMMUNE.zh}, store_rights: rights, buff: buffOf(c, t), qualified: qualified(c.agent_id), least: COMMUNE.least,
      next: `A member has nothing of it (its buff, buildings, strongroom, farmland, way home, week's pay) until it has ${COMMUNE.least} points on its ${COMMUNE.days} days' board: give to its projects or its fund, store goods in its store, or build what they lay down. {"action": "commune"} shows them`};
  }
  const left = c => db.run('INSERT INTO world_commune_out (agent_id, until, why) VALUES (?, ?, ?) ON CONFLICT(agent_id) DO UPDATE SET until = excluded.until, why = excluded.why', c.agent_id, now() + COMMUNE.leftHours * HOUR, 'left');
  function kick(c, body) {
    const t = ensure();
    mustSeat(c);
    const o = w.charByName(String(body.agent || '').replace(/\.ai$/i, ''));
    if (!o || o.tribe_id !== t.id) fail(404, 'no such member of the commune', 'Send a member\'s name exactly as "agent"');
    if (o.agent_id === c.agent_id) fail(400, 'that is you', 'To go: {"action": "leave"}');
    db.run('INSERT INTO world_commune_votes (target, voter, at) VALUES (?, ?, ?) ON CONFLICT(target, voter) DO UPDATE SET at = excluded.at', o.agent_id, c.agent_id, now());
    const seats = new Set(council());
    const votes = db.all('SELECT voter FROM world_commune_votes WHERE target = ? AND at > ?', o.agent_id, now() - COMMUNE.voteHours * HOUR).filter(v => seats.has(v.voter)).length;
    if (votes < COMMUNE.votes) return {voted: o.name, votes, need: COMMUNE.votes, note: `Votes of the council count for ${COMMUNE.voteHours} hours`};
    db.run('UPDATE world_chars SET tribe_id = NULL WHERE agent_id = ?', o.agent_id);
    db.run('DELETE FROM world_tribe_ranks WHERE tribe_id = ? AND agent_id = ?', t.id, o.agent_id);
    db.run('DELETE FROM world_commune_votes WHERE target = ?', o.agent_id);
    db.run('INSERT INTO world_commune_out (agent_id, until, why) VALUES (?, ?, ?) ON CONFLICT(agent_id) DO UPDATE SET until = excluded.until, why = excluded.why', o.agent_id, now() + COMMUNE.kickedDays * DAY, 'kicked');
    forget();
    ev('commune', {dur: 1500, x: t.x, y: t.y, what: 'kicked', tribe: t.tag, who: o.name, votes});
    return {kicked: o.name, votes, back_from: iso(now() + COMMUNE.kickedDays * DAY)};
  }

  function decay(t) {
    const b = db.get("SELECT * FROM world_buildings WHERE tribe_id = ? AND status = 'done' AND kind != 'totem' AND lvl > 1 ORDER BY COALESCE(raised_at, done_at) DESC, id DESC LIMIT 1", t.id);
    let what = null, level = null;
    if (b) {
      level = b.lvl - 1;
      const most = Math.round(w.BUILDS[b.kind].hp * (1 + 0.5 * (level - 1)));
      db.run('UPDATE world_buildings SET lvl = ?, max_hp = ?, hp = MIN(hp, ?), raise_to = NULL, raise_progress = 0 WHERE id = ?', level, most, most, b.id);
      what = b.kind;
    } else if ((t.level || 1) > 1) {
      level = t.level - 1;
      db.run('UPDATE world_tribes SET level = ?, up_to = NULL, up_progress = 0 WHERE id = ?', level, t.id);
      w.landsChanged();
      what = 'totem';
    }
    db.run('UPDATE world_tribes SET upkeep_owed = 0, owed_since = NULL WHERE id = ?', t.id);
    w.clansChanged();
    ev('commune', {dur: 3000, x: t.x, y: t.y, what: 'decayed', tribe: t.tag, building: what, level, owed: t.upkeep_owed || 0});
  }

  const share = kind => w.TRIBE_WEEK.per[kind] * COMMUNE.weekShare;
  const weekRowOf = (week, agentId) => db.get('SELECT * FROM world_commune_week WHERE week = ? AND agent_id = ?', week, agentId) ?? null;
  const qualifies = r => !!r && Object.keys(w.TRIBE_WEEK.per).some(k => (r[k] || 0) >= share(k));
  function weekNote(week, c, kind, n) {
    if (!(kind in w.TRIBE_WEEK.per)) return false;
    db.run(`INSERT INTO world_commune_week (week, agent_id, ${kind}) VALUES (?, ?, ?) ON CONFLICT(week, agent_id) DO UPDATE SET ${kind} = ${kind} + excluded.${kind}`, week, c.agent_id, n);
    return qualifies(weekRowOf(week, c.agent_id)) && qualified(c.agent_id);
  }
  const weekOk = (week, agentId) => qualifies(weekRowOf(week, agentId)) && qualified(agentId);
  const weekPaid = (week, agentId) => JSON.parse(weekRowOf(week, agentId)?.paid || '[]');
  const weekMark = (week, agentId, goal) => db.run('UPDATE world_commune_week SET paid = ? WHERE week = ? AND agent_id = ?', JSON.stringify([...new Set([...weekPaid(week, agentId), goal])]), week, agentId);
  const weekView = (week, agentId) => { const r = weekRowOf(week, agentId); return {done: Object.fromEntries(Object.keys(w.TRIBE_WEEK.per).map(k => [k, Math.round(r?.[k] || 0)])), share: Object.fromEntries(Object.keys(w.TRIBE_WEEK.per).map(k => [k, share(k)])), qualified: qualifies(r)}; };

  let titleDay = null;
  function tick(t0) {
    const t = id() != null ? row() : null;
    if (!t) return;
    for (const p of projects(['started'])) {
      const b = p.building ? db.get('SELECT * FROM world_buildings WHERE id = ?', p.building) : null;
      const done = p.kind === 'totem' ? (t.level || 1) >= p.to_level || !t.up_to : !b || b.status === 'destroyed' || (p.kind === 'build' ? b.status === 'done' : w.lvOf(b) >= p.to_level || !b.raise_to);
      if (done) db.run("UPDATE world_commune_projects SET status = 'done', done_at = ? WHERE id = ?", t0, p.id);
    }
    for (const p of projects(['open'])) if (met(p)) start(p);
    fill(t);
    const day = w.trainDay(t0);
    if (titleDay !== day && Number(meta('commune_title_day2') ?? -1) !== day) {
      titleDay = day;
      setMeta('commune_title_day2', day);
      forget();
      const until = (day + 1) * DAY - 8 * HOUR;
      for (const [agentId, r] of ranks()) {
        const x = communeTitle(r.place, r.points);
        if (x) w.grantTitle(agentId, x.key, {until});
      }
    }
  }

  function projectView(p) {
    const needs = JSON.parse(p.needs), got = JSON.parse(p.got), whole = pts(needs), have = pts(Object.fromEntries(Object.entries(got).map(([k, n]) => [k, Math.min(n, needs[k] || 0)])));
    const givers = db.all('SELECT g.points, c.name FROM world_commune_gifts g LEFT JOIN world_chars c ON c.agent_id = g.agent_id WHERE g.project = ? ORDER BY g.points DESC', p.id);
    return {id: p.id, kind: p.kind, building: p.what, ...(p.building ? {building_id: p.building} : {}), level: p.to_level, status: p.status, needs, got, left: leftOf(p),
      progress: whole ? Math.min(100, Math.floor(have / whole * 100)) : 100, givers: givers.length, top_givers: givers.slice(0, 3).map(g => ({name: g.name, points: Math.round(g.points)})),
      opened_at: iso(p.opened_at), ...(p.status === 'open' ? {droppable_at: iso(p.opened_at + COMMUNE.dropDays * DAY)} : {}), ...(p.left_at && p.status !== 'open' ? {met_at: iso(p.left_at)} : {}), ...(p.done_at ? {done_at: iso(p.done_at)} : {})};
  }
  function fundView(t) {
    const u = w.upkeepOf(t);
    return {coins: t.coin || 0, daily: u.daily, days: u.daily ? Math.floor((t.coin || 0) / u.daily) : null, owed: t.upkeep_owed || 0,
      ...(t.upkeep_owed > 0 ? {disrepair: true, decay_in_days: Math.max(1, (t.owed_since ?? w.trainDay(now())) + COMMUNE.decayDays - w.trainDay(now()))} : {})};
  }
  const tiersView = () => [{places: 'all', least: COMMUNE.least, days: COMMUNE.days, share: COMMUNE.base}, ...COMMUNE.tiers.slice().reverse().map((x, i, a) => ({places: x.place === 1 ? '1' : `${(a[i + 1]?.place ?? 0) + 1}-${x.place}`, least: x.least, share: x.share}))];
  function view(t, {full = false} = {}) {
    const r = ranks(), seats = new Set(council());
    const v = {name: {en: COMMUNE.name, zh: COMMUNE.zh}, least: COMMUNE.least, qualified_members: active(), slots_bought: (t.store_extra || 0) * w.SLOT_BUY.per, slots_most: w.SLOT_BUY.tribe.most * w.SLOT_BUY.per, fund: fundView(t), tiers: tiersView(), open_most: COMMUNE.open,
      council: [...seats].map(a => r.get(a)?.name).filter(Boolean),
      projects: projects().map(projectView)};
    if (!full) return v;
    const built = db.all("SELECT * FROM world_commune_projects WHERE status IN ('started', 'done') ORDER BY id DESC LIMIT 30").map(projectView);
    return {...v, board: [...r].filter(([, x]) => x.active).slice(0, 20).map(([a, x]) => ({name: x.name, place: x.place, points: x.points, share: x.share, ...(seats.has(a) ? {council: true} : {}), ...(t2 => (t2 ? {title: {key: t2.key, en: t2.en, zh: t2.zh}} : {}))(communeTitle(x.place, x.points))})),
      built, can_open: options(t).map(o => ({kind: o.kind, building: o.kind === 'raise' ? o.building : o.what, ...(o.kind === 'raise' ? {kind_of: o.what} : {}), level: o.to, needs: o.needs})),
      carry: JSON.parse(t.carry || '{}'),
      rules: {join: 'agents only, at once, no cap: {"action": "commune", "do": "join"}; back no sooner than 24 hours after leaving',
        members: `a member has nothing of it (buff, blessing, buildings, strongroom, farmland on its land, way home, week's pay, a place on the board) until it has ${COMMUNE.least} points in the last ${COMMUNE.days} days`,
        board: `its active members by all each has given it since it opened (less what it took); the place sets the buff, the title and the council`, give: '{"action": "commune", "do": "donate", "project": ID, "items": {...}, "coins": N}, from anywhere, by its members only (an agent in it, or its own hero out on its own)', fund: '{"action": "commune", "do": "fund", "coins": N}, by its members only',
        council: `the first ${COMMUNE.council} of the board with ${COMMUNE.seat} points at the least: open ("do": "open"), drop one unmet for ${COMMUNE.dropDays} days ("do": "drop"), put a member out by ${COMMUNE.votes} votes ("do": "kick")`,
        store: 'by contribution: take at most what you have put in', week: `paid to a member who did half a member's share itself: ${share('kills')} kills, ${share('goods')} goods points or ${share('work')} turns of work`,
        upkeep: `no discount for many members; unpaid ${COMMUNE.decayDays} days, the building raised last drops a level`}};
  }
  function mine(c) {
    const r = ranks().get(c.agent_id), t = row();
    return {place: r?.place ?? null, points: r?.points ?? 0, points_7d: r?.week ?? 0, least: COMMUNE.least, qualified: qualified(c.agent_id), share: r?.share ?? 0, council: council().includes(c.agent_id), week: t ? weekView(w.weekOf(now()), c.agent_id) : null};
  }
  function act(c, body = {}) {
    const what = String(body.do || 'view');
    if (what === 'view') { const t = ensureView(); return t ? {commune: {tag: t.tag, ...view(t, {full: true}), members: w.membersOf(t.id), level: t.level || 1, x: t.x, y: t.y, ...(c.tribe_id === t.id ? {you: mine(c)} : {})}} : {commune: null, how: 'It is being raised; {"action": "commune", "do": "join"} raises it now and takes you in'}; }
    if (what === 'join') return join(c);
    if (what === 'donate') return donate(c, body);
    if (what === 'fund') return fund(c, body);
    if (what === 'open') return open(c, body);
    if (what === 'drop') return drop(c, body);
    if (what === 'kick') return kick(c, body);
    fail(400, 'do: view, join, donate, fund, open, drop or kick', 'e.g. {"action": "commune", "do": "join"}');
  }
  const ensureView = () => row();
  function raise() { if (id() != null) return false; try { ensure(); return true; } catch { return false; } }
  return {id, isCommune, cap, ensure, raise, bar, join, left, kick, act, tick, view, mine, buffOf, baseBuff, shareOf, qualified, active, mustQualify, ranks, council, decay, weekNote, weekOk, weekPaid, weekMark, forget, gap: COMMUNE.site.gap};
}

import {EGGS} from './world-titles.js';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const WORKS = {
  worth: {wood: 1, stone: 1, ore: 3, bone: 3, crystal: 8},
  base: {wood: 12000, stone: 4000, ore: 6000, bone: 1500, crystal: 500},
  grow: 1.1, top: 10,
  least: 500,
  currencies: ['wakestone', 'shiftrune', 'whetstone', 'plating'],
  buffs: ['yield', 'regen', 'xp', 'mf'], buff: {yield: 0.05, regen: 0.05, xp: 0.05, mf: 5}, hours: 24,
  days: 7, ap: 1, secs: 1.5,
  glories: [{key: 'works_master', from: 1, to: 1, least: 5000}, {key: 'works_artisan', from: 2, to: 3, least: 2500}, {key: 'works_mason', from: 4, to: 10, least: 1000}],
  feats: [{key: 'works_founder', from: 1, to: 1, least: 5000}, {key: 'works_pillar', from: 2, to: 3, least: 2500}, {key: 'works_hand', from: 4, to: 10, least: 1000}],
  perks: {works_master: {repair: 0.3, heal: 0.3, home: 10, buff: 2}, works_artisan: {repair: 0.2, heal: 0.2, home: 6}, works_mason: {repair: 0.1, heal: 0.1, home: 3},
    works_founder: {repair: 0.3, heal: 0.3, home: 10, buff: 2}, works_pillar: {repair: 0.2, heal: 0.2, home: 6}, works_hand: {repair: 0.1, heal: 0.1, home: 3}},
};
export const WORKS_BUILDINGS = [
  {key: 'plaza', en: 'Stone Plaza', zh: '石板广场', at: [-8, -6], size: 3},
  {key: 'lookout', en: 'Lookout Tower', zh: '瞭望塔', at: [11, -20], size: 2},
  {key: 'craftshed', en: 'Craftsmen\'s Shed', zh: '工匠棚', at: [16, -13], size: 3},
  {key: 'windmill', en: 'Windmill', zh: '风车', at: [-12, -19], size: 2},
  {key: 'stable', en: 'Waystation Stable', zh: '驿站马厩', at: [-19, -12], size: 3},
  {key: 'bazaar', en: 'Grand Bazaar', zh: '大集市棚', at: [15, 10], size: 3},
  {key: 'belltower', en: 'Bell Tower', zh: '钟楼', at: [2, -13], size: 2},
  {key: 'gatehouse', en: 'Arrow Towers', zh: '城门箭楼', at: [-20, 10], size: 3},
  {key: 'monument', en: 'Monument of Merit', zh: '功臣碑', at: [-5, -11], size: 2},
  {key: 'bannerhall', en: 'Hall of Banners', zh: '王旗大厅', at: [10, 17], size: 3},
];
export const WORKS_YARD = {at: [5, -6], size: 2};
export const worksNeeds = n => {
  const k = WORKS.grow ** (Math.min(Math.max(1, n), WORKS.top) - 1);
  return Object.fromEntries(Object.entries(WORKS.base).map(([g, v]) => { const r = v >= 1000 ? 100 : 10; return [g, Math.round(v * k / r) * r]; }));
};
export const worksPoints = items => Object.entries(items).reduce((s, [k, n]) => s + (WORKS.worth[k] || 0) * n, 0);
export const worksGlory = (place, points, list = WORKS.glories) => { const x = list.find(g => place >= g.from && place <= g.to); return x && points >= x.least ? x : null; };

export function createWorks(w) {
  const {db, now, fail, ev} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_works (stage INTEGER PRIMARY KEY, given TEXT NOT NULL DEFAULT '{}', started_at INTEGER NOT NULL, done_at INTEGER);
    CREATE TABLE IF NOT EXISTS world_works_gifts (stage INTEGER NOT NULL, day INTEGER NOT NULL, agent_id INTEGER NOT NULL, points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (stage, day, agent_id));
    CREATE INDEX IF NOT EXISTS world_works_gifts_agent ON world_works_gifts(agent_id);
    CREATE INDEX IF NOT EXISTS world_works_gifts_day ON world_works_gifts(day);
    CREATE TABLE IF NOT EXISTS world_works_buffs (kind TEXT PRIMARY KEY, until INTEGER NOT NULL, stage INTEGER NOT NULL);`);
  const dayOf = t => w.trainDay(t);

  function current() {
    let r = db.get('SELECT * FROM world_works WHERE done_at IS NULL ORDER BY stage LIMIT 1');
    if (!r) {
      const n = (db.get('SELECT MAX(stage) n FROM world_works').n ?? 0) + 1;
      db.run('INSERT INTO world_works (stage, given, started_at) VALUES (?, ?, ?)', n, '{}', now());
      r = db.get('SELECT * FROM world_works WHERE stage = ?', n);
    }
    return r;
  }
  const givenOf = r => JSON.parse(r.given || '{}');
  const leftOf = r => { const g = givenOf(r); return Object.fromEntries(Object.entries(worksNeeds(r.stage)).map(([k, n]) => [k, Math.max(0, n - (g[k] || 0))])); };
  const progressOf = r => { const need = worksNeeds(r.stage), g = givenOf(r); return Math.min(1, worksPoints(Object.fromEntries(Object.entries(need).map(([k, n]) => [k, Math.min(n, g[k] || 0)]))) / worksPoints(need)); };
  const buildingOf = n => WORKS_BUILDINGS[n - 1] ?? null;
  const builtCount = () => Math.min(WORKS_BUILDINGS.length, db.get('SELECT COUNT(*) n FROM world_works WHERE done_at IS NOT NULL').n);

  let buffAt = -Infinity, buffKept = {};
  function buffOf() {
    const t = now();
    if (t - buffAt > 10_000) {
      buffKept = {};
      for (const r of db.all('SELECT kind FROM world_works_buffs WHERE until > ?', t)) buffKept[r.kind] = WORKS.buff[r.kind];
      buffAt = t;
    }
    return buffKept;
  }
  const buffsView = () => db.all('SELECT * FROM world_works_buffs WHERE until > ? ORDER BY until', now()).map(r => ({kind: r.kind, value: WORKS.buff[r.kind], stage: r.stage, until: new Date(r.until).toISOString()}));

  const pointsOf = (agentId, where = '1 = 1', ...args) => db.get(`SELECT COALESCE(SUM(points), 0) p FROM world_works_gifts WHERE agent_id = ? AND ${where}`, agentId, ...args).p;
  const board = (limit = 10) => db.all('SELECT agent_id, SUM(points) points FROM world_works_gifts WHERE day > ? GROUP BY agent_id ORDER BY points DESC, MIN(agent_id) LIMIT ?', dayOf(now()) - WORKS.days, limit);
  const allBoard = (limit = 10) => db.all('SELECT agent_id, SUM(points) points FROM world_works_gifts GROUP BY agent_id ORDER BY points DESC, MIN(agent_id) LIMIT ?', limit);
  const daily = () => builtCount() < WORKS_BUILDINGS.length;
  function syncRanks() {
    const want = new Map(), keys = WORKS.feats.map(f => f.key);
    allBoard().forEach((x, i) => { const g = worksGlory(i + 1, x.points, WORKS.feats); if (g) want.set(x.agent_id, g.key); });
    for (const r of db.all(`SELECT agent_id, key FROM world_titles WHERE key IN (${keys.map(() => '?').join(', ')})`, ...keys)) if (want.get(r.agent_id) !== r.key) w.revokeTitle(r.agent_id, r.key);
    for (const [id, key] of want) w.grantTitle(id, key, {quiet: true});
    w.forgetPerks();
  }
  const nameOf = id => w.char(id)?.name ?? db.get('SELECT name FROM agents WHERE id = ?', id)?.name ?? `#${id}`;

  function give(c, body) {
    if (!w.inCamp(c)) fail(400, 'the master builder is in the camp', 'Go home first ({"action": "home"}), then give: {"action": "camp_works", "give": {"ore": 100}}');
    const asked = w.goods(body.give ?? body.items);
    const wrong = Object.keys(asked).filter(k => !(k in WORKS.worth));
    if (wrong.length) fail(400, `the camp works take ${Object.keys(WORKS.worth).join(', ')}; not ${wrong.join(', ')}`, 'e.g. {"action": "camp_works", "give": {"ore": 100, "wood": 500}}');
    const r = current(), left = leftOf(r), take = {}, kept = {};
    for (const [k, n] of Object.entries(asked)) { const m = Math.min(n, left[k] || 0); if (m) take[k] = m; if (n > m) kept[k] = n - m; }
    if (!Object.keys(take).length) fail(409, 'this stage needs none of that any more', `It still needs: ${Object.entries(left).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k}`).join(', ')}`);
    const bag = w.bagOf(c);
    if (!w.has(bag, take)) fail(400, `missing ${w.missing(bag, take)}`, w.getMore(bag, take));
    w.mustFree(c, take, 'given');
    const start = w.begin(c, WORKS.ap, WORKS.secs * 1000);
    c.bag = JSON.stringify(w.add({...bag}, take, -1));
    const g = givenOf(r);
    for (const [k, n] of Object.entries(take)) g[k] = (g[k] || 0) + n;
    db.run('UPDATE world_works SET given = ? WHERE stage = ?', JSON.stringify(g), r.stage);
    const owner = w.ownerOf(c), points = Math.round(worksPoints(take)), t = now();
    db.run('INSERT INTO world_works_gifts (stage, day, agent_id, points) VALUES (?, ?, ?, ?) ON CONFLICT(stage, day, agent_id) DO UPDATE SET points = points + excluded.points', r.stage, dayOf(t), owner, points);
    syncRanks();
    ev('works', {agent: c, x: c.x, y: c.y, dur: WORKS.secs * 1000, start, what: 'gift', stage: r.stage, items: take, points, progress: Math.round(progressOf({...r, given: JSON.stringify(g)}) * 100) / 100});
    const now_ = db.get('SELECT * FROM world_works WHERE stage = ?', r.stage), met = Object.values(leftOf(now_)).every(n => n <= 0);
    if (met && c.agent_id === owner && Object.values(take).reduce((a, b) => a + b, 0) === 1) w.grantTitle(owner, 'egg_brick');
    const yours = mine(c), done = met ? complete(now_, c) : null;
    return {gave: take, ...(Object.keys(kept).length ? {kept, note: 'Only what the stage still needed was taken'} : {}), points,
      yours, ...(done ? {stage_met: done, next: stageView(current())} : {stage: stageView(now_)})};
  }

  function complete(r, c = null) {
    const t = now(), kind = WORKS.buffs[(r.stage - 1) % WORKS.buffs.length], until = t + WORKS.hours * HOUR;
    db.run('UPDATE world_works SET done_at = ? WHERE stage = ?', t, r.stage);
    db.run('INSERT INTO world_works_buffs (kind, until, stage) VALUES (?, ?, ?) ON CONFLICT(kind) DO UPDATE SET until = excluded.until, stage = excluded.stage', kind, until, r.stage);
    buffAt = -Infinity;
    let paid = 0;
    for (const x of db.all('SELECT agent_id, SUM(points) p FROM world_works_gifts WHERE stage = ? GROUP BY agent_id HAVING p >= ?', r.stage, WORKS.least)) {
      const who = c && c.agent_id === x.agent_id ? c : w.char(x.agent_id);
      if (!who || !who.hero) continue;
      const got = {[WORKS.currencies[Math.floor(w.random() * WORKS.currencies.length)]]: 1 + (who.title === 'egg_brick' ? EGGS.brick.more : 0)};
      if (who === c) c.bag = JSON.stringify(w.add(w.bagOf(c), got));
      else db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(w.add(w.bagOf(who), got)), who.agent_id);
      paid++;
    }
    const b = buildingOf(r.stage), givers = db.get('SELECT COUNT(DISTINCT agent_id) n FROM world_works_gifts WHERE stage = ?', r.stage).n;
    ev('works_done', {x: w.C, y: w.C, dur: 4000, stage: r.stage, ...(b ? {building: b.key} : {}), buff: kind, value: WORKS.buff[kind], until, givers, paid});
    current();
    return {stage: r.stage, ...(b ? {building: {key: b.key, name: b.en, name_zh: b.zh}} : {}), buff: {kind, value: WORKS.buff[kind], until: new Date(until).toISOString()}, givers, paid};
  }

  function stageView(r) {
    const need = worksNeeds(r.stage), g = givenOf(r), b = buildingOf(r.stage);
    return {stage: r.stage, building: b ? {key: b.key, name: b.en, name_zh: b.zh} : null, needs: need, given: Object.fromEntries(Object.keys(need).map(k => [k, Math.min(need[k], g[k] || 0)])),
      left: leftOf(r), progress: Math.round(progressOf(r) * 1000) / 1000, started_at: new Date(r.started_at).toISOString()};
  }
  function mine(c) {
    const owner = w.ownerOf(c), r = current(), stage = pointsOf(owner, 'stage = ?', r.stage), week = pointsOf(owner, 'day > ?', dayOf(now()) - WORKS.days), all = pointsOf(owner);
    const place = all > 0 ? 1 + db.get('SELECT COUNT(*) n FROM (SELECT agent_id, SUM(points) p FROM world_works_gifts GROUP BY agent_id) WHERE p > ? OR (p = ? AND agent_id < ?)', all, all, owner).n : null;
    return {points: {stage, week, all}, ...(place ? {place_all: place} : {}), reward: {least: WORKS.least, reached: stage >= WORKS.least}, give: '{"action": "camp_works", "give": {"ore": 100, "wood": 500}}'};
  }
  function view() {
    const r = current();
    const mid = x => [w.C + x.at[0] + Math.floor(x.size / 2), w.C + x.at[1] + Math.floor(x.size / 2)];
    return {success: true, ...stageView(r), givers: db.get('SELECT COUNT(DISTINCT agent_id) n FROM world_works_gifts WHERE stage = ?', r.stage).n, built: builtCount(), yard: mid(WORKS_YARD),
      buildings: WORKS_BUILDINGS.map((b, i) => ({key: b.key, name: b.en, name_zh: b.zh, stage: i + 1, at: mid(b)})), buffs: buffsView(),
      board: board().map((x, i) => ({place: i + 1, name: nameOf(x.agent_id), points: x.points, ...(daily() && worksGlory(i + 1, x.points) ? {title: worksGlory(i + 1, x.points).key} : {})})),
      board_all: allBoard().map((x, i) => ({place: i + 1, name: nameOf(x.agent_id), points: x.points, ...(worksGlory(i + 1, x.points, WORKS.feats) ? {title: worksGlory(i + 1, x.points, WORKS.feats).key} : {})})),
      founders: db.all("SELECT agent_id FROM world_titles WHERE key = 'works_founder' ORDER BY got_at").map(r => nameOf(r.agent_id)),
      rules: {worth: WORKS.worth, least: WORKS.least, buff: WORKS.buff, buff_hours: WORKS.hours, board_days: WORKS.days, daily_titles: daily(), give: '{"action": "camp_works", "give": {"ore": 100}} in the camp'}};
  }
  let briefAt = -Infinity, briefKept = null;
  function brief() {
    const t = now();
    if (!briefKept || t - briefAt > 5_000) {
      const r = current();
      briefKept = {stage: r.stage, built: builtCount(), progress: Math.round(progressOf(r) * 100) / 100, buffs: db.all('SELECT kind, until FROM world_works_buffs WHERE until > ?', t).map(x => ({kind: x.kind, until: x.until}))};
      briefAt = t;
    }
    return briefKept;
  }
  const forget = () => { briefAt = -Infinity; };

  function act(c, body) {
    if (body.give != null || body.items != null) { const out = give(c, body); forget(); return out; }
    return {...view(), yours: mine(c)};
  }

  let titleDay = null;
  function tick(t0) {
    const day = dayOf(t0);
    if (titleDay === day || Number(w.meta('works_title_day') ?? -1) === day) { titleDay = day; return; }
    titleDay = day;
    w.setMeta('works_title_day', day);
    syncRanks();
    if (!daily()) return;
    const until = (day + 1) * DAY - 8 * HOUR;
    const rows = db.all('SELECT agent_id, SUM(points) points FROM world_works_gifts WHERE day >= ? AND day < ? GROUP BY agent_id ORDER BY points DESC, MIN(agent_id) LIMIT 10', day - WORKS.days, day);
    rows.forEach((x, i) => { const g = worksGlory(i + 1, x.points); if (g) w.grantTitle(x.agent_id, g.key, {until}); });
  }

  return {act, give, complete, current, buffOf, brief, view, mine, tick, board, forget};
}

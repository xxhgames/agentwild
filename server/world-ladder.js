import {heroCard, GRADES, ROLES} from './world-hero.js';

const MIN = 60_000, DAY = 24 * 60 * MIN;

export const LADDER = {
  hour: 20,
  modes: ['solo', 'squad'],
  squadLeast: 5,
  groups: ['master', 'elite', 'valiant', 'rookie'],
  top: 8,
  least: 4,
  peakDays: 7,
  peakShare: 0.9,
  rounds: 7,
  bestOf: 3,
  keepReplays: 7,
  fee: 10,
  rewards: [{coins: 150, tier: 2}, {coins: 100, tier: 1}, {coins: 60, tier: 1}],
  board: 50,
  refresh: 10 * MIN,
  active: 7 * DAY,
};

export const TITLES = {
  solo: [{key: 'blademaster', en: 'Blademaster', zh: '剑圣', xp: 0.15, mf: 15}, {key: 'keen_edge', en: 'Keen Edge', zh: '锋刃', xp: 0.10, mf: 10}, {key: 'duelist', en: 'Duelist', zh: '锐士', xp: 0.06, mf: 6}],
  squad: [{key: 'warlord', en: 'Warlord', zh: '统帅', regen: 0.15, yield: 0.15}, {key: 'vanguard', en: 'Vanguard', zh: '先锋', regen: 0.10, yield: 0.10}, {key: 'outrider', en: 'Outrider', zh: '骁骑', regen: 0.06, yield: 0.06}],
};
export const TITLE_FOR = DAY;
export const BAND_NAMES = {rookie: {en: 'Rookie', zh: '新锐'}, valiant: {en: 'Valiant', zh: '勇者'}, elite: {en: 'Elite', zh: '精英'}, master: {en: 'Master', zh: '宗师'}};
export function titleOf(mode, place, band) {
  const t = TITLES[mode]?.[place - 1];
  if (!t) return null;
  const b = BAND_NAMES[band] ?? {en: band, zh: band}, bonus = {};
  if (t.xp) bonus.xp = `+${Math.round(t.xp * 100)}%`;
  if (t.mf) bonus.better_drops = `+${t.mf}`;
  if (t.regen) bonus.action_points_back = `+${Math.round(t.regen * 100)}`;
  if (t.yield) bonus.gathered = `+${Math.round(t.yield * 100)}`;
  return {title: t.key, name: {en: `${t.en} · ${b.en}`, zh: `${b.zh}${t.zh}`}, mode, band, place, bonus};
}

export function fighterPower(x) {
  const crit = Math.min(1, x.crit || 0), blow = (x.atk || 0) * (1 + crit * ((x.critDmg || 1) - 1));
  const leech = Array.isArray(x.powers) && x.powers.includes('leech') ? 0.05 : 0;
  const takes = (x.max || x.hp || 0) * (1 + (x.def || 0) / 30) * (1 + (x.drain || 0) + leech) * (1 + (x.thorns || 0));
  return Math.round(Math.sqrt(Math.max(0, blow * takes)) * 10);
}

export const ladderDay = t => Math.floor((t + (8 + 24 - LADDER.hour) * 3_600_000) / DAY);
export const ladderAt = day => day * DAY - 8 * 3_600_000 + LADDER.hour * 3_600_000;

export const placingPower = e => e.gp ?? e.power ?? 0;
export function groupSizes(n) {
  if (n < LADDER.top + LADDER.least) return n > 0 ? [n] : [];
  const rest = n - LADDER.top, k = Math.max(1, Math.min(LADDER.groups.length - 1, Math.floor(rest / LADDER.least)));
  const each = Array.from({length: k}, (_, i) => Math.floor(rest / k) + (i < rest % k ? 1 : 0));
  for (let i = 0; i < k; i++) {
    if (each[i] % 2 === 0) continue;
    const j = each.findIndex((x, m) => m > i && x % 2 === 1);
    if (j > i && each[j] - 1 >= LADDER.least) { each[i]++; each[j]--; }
  }
  return [LADDER.top, ...each];
}
export function groupsOf(entrants) {
  const s = [...entrants].sort((a, b) => placingPower(b) - placingPower(a) || (b.power ?? 0) - (a.power ?? 0) || (a.id ?? 0) - (b.id ?? 0));
  let at = 0;
  return groupSizes(s.length).map((m, i) => {
    const list = s.slice(at, at += m), lv = list.map(e => e.lvl ?? 0);
    return {band: LADDER.groups[i], list, lo: placingPower(list.at(-1)), hi: placingPower(list[0]), from: Math.min(...lv), to: Math.max(...lv)};
  });
}

export function pairRound(players, {score, met, byes, first}) {
  const order = [...players].sort((a, b) => (first ? 0 : (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0)) || b.power - a.power || a.id - b.id);
  let bye = null;
  if (order.length % 2) {
    const i = [...order.keys()].reverse().find(k => !byes.has(order[k].id)) ?? order.length - 1;
    bye = order.splice(i, 1)[0];
  }
  const pairs = [], left = [...order];
  while (left.length) {
    const a = left.shift();
    let j = left.findIndex(b => !met.get(a.id)?.has(b.id));
    if (j < 0) j = 0;
    pairs.push([a, left.splice(j, 1)[0]]);
  }
  return {pairs, bye};
}

export function placesOf(players, {score, met, games}) {
  const buch = p => [...(met.get(p.id) ?? [])].reduce((n, o) => n + (score.get(o) ?? 0), 0);
  return [...players].map(p => ({...p, score: score.get(p.id) ?? 0, buchholz: buch(p), games: games.get(p.id) ?? 0}))
    .sort((a, b) => b.score - a.score || b.buchholz - a.buchholz || b.games - a.games || a.power - b.power || a.id - b.id);
}

export function createLadder(w) {
  const {db, now, random, fail} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_ladder_entries (day INTEGER NOT NULL, mode TEXT NOT NULL, agent_id INTEGER NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (day, mode, agent_id))`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_ladder_results (day INTEGER NOT NULL, mode TEXT NOT NULL, band TEXT NOT NULL, lo INTEGER NOT NULL, hi INTEGER, place INTEGER NOT NULL,
    agent_id INTEGER NOT NULL, name TEXT NOT NULL, lvl INTEGER NOT NULL, power INTEGER NOT NULL, heroes INTEGER NOT NULL, score INTEGER NOT NULL, buchholz INTEGER NOT NULL,
    games INTEGER NOT NULL, reward TEXT, PRIMARY KEY (day, mode, agent_id))`);
  if (!db.all('PRAGMA table_info(world_ladder_results)').some(c => c.name === 'shown')) db.raw.exec('ALTER TABLE world_ladder_results ADD COLUMN shown TEXT');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_ladder_matches (id INTEGER PRIMARY KEY, day INTEGER NOT NULL, mode TEXT NOT NULL, band TEXT NOT NULL, round INTEGER NOT NULL,
    a INTEGER NOT NULL, b INTEGER, winner INTEGER, games TEXT NOT NULL)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_ladder_matches_day ON world_ladder_matches(day, mode, band, round)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_ladder_replays (match_id INTEGER PRIMARY KEY, day INTEGER NOT NULL, data TEXT NOT NULL)');
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_ladder_replays_day ON world_ladder_replays(day)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_power (agent_id INTEGER PRIMARY KEY, name TEXT NOT NULL, lvl INTEGER NOT NULL, tribe_id INTEGER, solo INTEGER NOT NULL,
    squad INTEGER NOT NULL, heroes INTEGER NOT NULL, at INTEGER NOT NULL)`);
  db.raw.exec('CREATE TABLE IF NOT EXISTS world_power_peak (agent_id INTEGER NOT NULL, day INTEGER NOT NULL, solo INTEGER NOT NULL, squad INTEGER NOT NULL, PRIMARY KEY (agent_id, day))');
  for (const col of ['plo', 'phi']) if (!db.all('PRAGMA table_info(world_ladder_results)').some(c => c.name === col)) db.raw.exec(`ALTER TABLE world_ladder_results ADD COLUMN ${col} INTEGER`);
  const calDay = t => Math.floor((t + 8 * 3_600_000) / DAY);
  const keepPeak = (id, p, t = now()) => db.run(`INSERT INTO world_power_peak (agent_id, day, solo, squad) VALUES (?, ?, ?, ?)
    ON CONFLICT(agent_id, day) DO UPDATE SET solo = MAX(solo, excluded.solo), squad = MAX(squad, excluded.squad)`, id, calDay(t), p.solo, p.squad);
  const peakOf = (id, mode, t = now()) => db.get(`SELECT MAX(${mode === 'squad' ? 'squad' : 'solo'}) p FROM world_power_peak WHERE agent_id = ? AND day > ?`, id, calDay(t) - LADDER.peakDays)?.p ?? 0;
  const meta =(k, d = null) => db.get('SELECT v FROM world_meta WHERE k = ?', k)?.v ?? d;
  const setMeta = (k, v) => db.run('INSERT INTO world_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));

  const heroLvl = id => { const u = db.get('SELECT saved FROM world_units WHERE id = ?', w.UNIT_BASE + id); try { return u?.saved ? JSON.parse(u.saved).lvl || 1 : 1; } catch { return 1; } };
  function fightersOf(c, mode) {
    const lead = w.warFighter(c);
    if (mode !== 'squad') return [lead];
    const list = [lead, ...w.squadOf(c).map(h => ({...w.member(h, heroLvl(h.id), c.lvl), owner: c.name}))];
    w.classSquad?.(list, {c});
    return list;
  }
  const scoreOf = (x, c = null) => (x.leader && c && w.leadPower ? w.leadPower(c) : w.power ? w.power(x) : fighterPower(x));
  function powerOf(c) {
    const all = fightersOf(c, 'squad'), each = all.map(x => scoreOf(x, c));
    return {solo: each[0], squad: each.reduce((n, p) => n + p, 0), heroes: all.length, each: all.map((x, i) => ({hero: x.id ?? null, ...(x.leader ? {played: true} : {}), grade: x.grade, role: x.role, level: x.fights ?? x.lvl, power: each[i]}))};
  }
  function refresh(t = now(), force = false) {
    if (!force && t - Number(meta('power_at', 0)) < LADDER.refresh) return;
    setMeta('power_at', t);
    const seen = new Set();
    for (const c of db.all('SELECT * FROM world_chars WHERE agent_id < ? AND acted_at > ?', w.UNIT_BASE, t - LADDER.active)) {
      const p = powerOf(c);
      seen.add(c.agent_id);
      db.run(`INSERT INTO world_power (agent_id, name, lvl, tribe_id, solo, squad, heroes, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(agent_id) DO UPDATE SET name = excluded.name, lvl = excluded.lvl, tribe_id = excluded.tribe_id, solo = excluded.solo, squad = excluded.squad, heroes = excluded.heroes, at = excluded.at`,
      c.agent_id, c.name, c.lvl, c.tribe_id || null, p.solo, p.squad, p.heroes, t);
      keepPeak(c.agent_id, p, t);
    }
    db.run('DELETE FROM world_power WHERE at < ?', t - LADDER.active);
    db.run('DELETE FROM world_power_peak WHERE day <= ?', calDay(t) - LADDER.peakDays);
  }
  function touch(c) {
    if (!db.get('SELECT 1 FROM world_power WHERE agent_id = ?', c.agent_id)) return;
    const p = powerOf(c);
    db.run('UPDATE world_power SET lvl = ?, solo = ?, squad = ?, heroes = ? WHERE agent_id = ?', c.lvl, p.solo, p.squad, p.heroes, c.agent_id);
    keepPeak(c.agent_id, p);
  }
  function boards(n = LADDER.board) {
    const face = r => (r.hero ? heroCard({kind: r.hero_kind, grade: r.hero_grade, role: r.hero_role, look: r.hero_look ?? 0, rank: r.hero_rank}).replace('world/hero/', 'world/hero/face/') : null);
    const souls = r => { if (r.hero_kind !== 1) return 0; try { return JSON.parse(r.heroes_held || '[]').find(h => h.id === r.hero)?.souls || 0; } catch { return 0; } };
    const clsOf = id => (k => (k ? {cls: k} : {}))(w.heroCls?.(id) ?? null);
    const played = r => (!r.hero ? {} : r.hero_kind === 1 ? {hero: {kind: 'demon_lord', rank: r.hero_rank, ...clsOf(r.hero)}}
      : GRADES[r.hero_grade] && ROLES[r.hero_role] ? {hero: {grade: GRADES[r.hero_grade].key, role: ROLES[r.hero_role].key, ...clsOf(r.hero)}} : {});
    const row = r => ({name: r.name, level: r.lvl, tribe: w.tribeById(r.tribe_id)?.tag ?? null, power: r.solo, squad_power: r.squad, heroes: r.heroes, face: face(r),
      ...(r.hero_kind === 1 ? {lord: true} : {}), ...(souls(r) ? {souls: souls(r)} : {}), ...played(r)});
    const read = (where, order) => db.all(`SELECT p.*, c.hero, c.hero_kind, c.hero_grade, c.hero_role, c.hero_look, c.hero_rank, c.heroes heroes_held FROM world_power p LEFT JOIN world_chars c ON c.agent_id = p.agent_id
      ${where} ORDER BY ${order} LIMIT ?`, n).map(row);
    return {power: read('', 'p.solo DESC, p.lvl DESC'),
      squad_power: read('WHERE p.heroes >= 2', 'p.squad DESC, p.solo DESC'),
      power_at: Number(meta('power_at', 0)) || null};
  }

  const modeOf = v => { const m = String(v || 'solo'); if (!LADDER.modes.includes(m)) fail(400, 'mode: "solo" (the one you play, alone) or "squad" (with the heroes walking with it)', 'e.g. {"action": "ladder", "do": "join", "mode": "solo"}'); return m; };
  const entered = (day, mode, id) => !!db.get('SELECT 1 FROM world_ladder_entries WHERE day = ? AND mode = ? AND agent_id = ?', day, mode, id);
  function act(c, body) {
    const what = String(body.do || 'join');
    if (c.agent_id >= w.UNIT_BASE) fail(400, 'the ladder takes agents: a hero out on its own fights in its agent\'s squad', 'Send it as your agent (leave "unit" out)');
    const mode = modeOf(body.mode), day = ladderDay(now()), at = new Date(ladderAt(day)).toISOString();
    if (what === 'leave') {
      if (!entered(day, mode, c.agent_id)) fail(404, `you are not in the ${mode} ladder of ${at}`, `GET /api/v1/world/ladder ("you")`);
      db.run('DELETE FROM world_ladder_entries WHERE day = ? AND mode = ? AND agent_id = ?', day, mode, c.agent_id);
      c.coin += LADDER.fee;
      return {left: mode, fought_at: at, refunded: LADDER.fee};
    }
    if (what !== 'join') fail(400, 'do: "join" or "leave"', 'e.g. {"action": "ladder", "do": "join", "mode": "squad"}');
    if (mode === 'squad') {
      const n = 1 + w.squadOf(c).length;
      if (!c.hero || n < LADDER.squadLeast) fail(403, `the squad ladder takes a squad of ${LADDER.squadLeast} heroes at the least, the one you play among them; yours has ${c.hero ? n : 0}`, 'Join the solo ladder instead ({"action": "ladder", "do": "join", "mode": "solo"}), or bring heroes back to your squad ({"unit": ID, "action": "rejoin"})');
    }
    if (entered(day, mode, c.agent_id)) fail(409, `you are in the ${mode} ladder of ${at} already`, 'It is fought then by itself; nothing more to do');
    if (c.coin < LADDER.fee) fail(402, `signing up costs ${LADDER.fee} coins; you have ${c.coin}`, 'Earn some first: hunting with a hero, the camp\'s orders, bounties');
    c.coin -= LADDER.fee;
    db.run('INSERT INTO world_ladder_entries (day, mode, agent_id, at) VALUES (?, ?, ?, ?)', day, mode, c.agent_id, now());
    const p = powerOf(c);
    keepPeak(c.agent_id, p);
    return {joined: mode, fee: LADDER.fee, fought_at: at, power: mode === 'squad' ? p.squad : p.solo, entrants: db.get('SELECT COUNT(*) n FROM world_ladder_entries WHERE day = ? AND mode = ?', day, mode).n,
      note: 'Fought by the server at that time, as you are then (your level, gear, health in full and squad). Results: GET /api/v1/world/ladder'};
  }
  const clone = list => list.map(x => structuredClone(x));
  const shownOf = (x, side, who) => ({side, who, ...(x.leader ? {leader: 1} : {}), hero: x.id ?? null, kind: x.kind, grade: x.grade, role: x.role ?? null, ...(x.rank ? {rank: x.rank} : {}), ...((k => (k ? {cls: k} : {}))(x.id ? w.heroCls?.(x.id) ?? null : null)),
    look: x.look ?? 0, ...(x.weapon ? {weapon: x.weapon} : {}), lvl: x.fights ?? x.lvl, max: Math.round(x.max || x.hp)});
  const pct = v => Math.round((v || 0) * 1000) / 10;
  const cardOf = x => ({...(x.leader ? {leader: 1} : {}), hero: x.id ?? null, kind: x.kind, grade: x.grade, role: x.role ?? null, ...(x.rank ? {rank: x.rank} : {}), look: x.look ?? 0,
    ...(x.weapon ? {weapon: x.weapon} : {}), lvl: x.fights ?? x.lvl, hp: Math.round(x.max || x.hp || 0), atk: Math.round(x.atk || 0), def: Math.round(x.def || 0),
    ...(x.crit ? {crit: pct(Math.min(1, x.crit)), crit_dmg: pct(x.critDmg || 1)} : {}), ...(x.dodge ? {dodge: pct(x.dodge)} : {}), ...(x.block ? {block: pct(x.block)} : {}), power: scoreOf(x)});
  function cardsOf(r) {
    if (r.shown) { try { return JSON.parse(r.shown); } catch { } }
    const c = w.char(r.agent_id);
    return c ? fightersOf(c, r.mode).map(cardOf) : [];
  }
  function match(A, B) {
    const games = [], replay = {units: [...A.fighters.map(x => shownOf(x, 'a', A.name)), ...B.fighters.map(x => shownOf(x, 'b', B.name))], games: []};
    let a = 0, b = 0;
    while (a < Math.ceil(LADDER.bestOf / 2) && b < Math.ceil(LADDER.bestOf / 2)) {
      const log = [], r = w.battle(clone(A.fighters), clone(B.fighters), [], random, {underdog: false, tie: 'dealt', log});
      if (r.winner === 'a') a++; else b++;
      games.push({w: r.winner === 'a' ? A.id : B.id, r: r.rounds, d: [r.a.dealt, r.d.dealt], s: [r.a.standing, r.d.standing]});
      replay.games.push({winner: r.winner, rounds: r.rounds, dealt: [r.a.dealt, r.d.dealt], log});
    }
    return {winner: a > b ? A : B, games, won: [a, b], replay};
  }
  function currencyOf(tier) {
    const list = Object.entries(w.CURRENCIES).filter(([, x]) => x.tier === tier && x.w > 0);
    let at = random() * list.reduce((n, [, x]) => n + x.w, 0);
    for (const [k, x] of list) { at -= x.w; if (at <= 0) return k; }
    return list.at(-1)[0];
  }
  function fight(day, mode) {
    const ids = db.all('SELECT agent_id FROM world_ladder_entries WHERE day = ? AND mode = ? ORDER BY at', day, mode).map(r => r.agent_id);
    const players = [];
    const refund = id => w.ledgerAs('ladder', () => db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', LADDER.fee, id));
    for (const id of ids) {
      const c = w.char(id);
      if (!c) continue;
      if (mode === 'squad' && (!c.hero || 1 + w.squadOf(c).length < LADDER.squadLeast)) { refund(id); continue; }
      const fighters = fightersOf(c, mode), power = fighters.reduce((n, x) => n + scoreOf(x, c), 0);
      players.push({id, name: c.name, lvl: c.lvl, c, fighters, heroes: fighters.length, power, gp: Math.max(power, Math.round(LADDER.peakShare * peakOf(id, mode)))});
    }
    const out = [];
    for (const g of groupsOf(players)) {
      const list = g.list, score = new Map(), met = new Map(), games = new Map(), lost = new Map(), byes = new Set();
      const rounds = list.length < 2 ? 0 : Math.min(LADDER.rounds, Math.ceil(Math.log2(list.length)));
      const meet = (p, q) => { for (const [x, y] of [[p, q], [q, p]]) { if (!met.has(x)) met.set(x, new Set()); met.get(x).add(y); } };
      for (let r = 1; r <= rounds; r++) {
        const {pairs, bye} = pairRound(list, {score, met, byes, first: r === 1});
        if (bye) {
          byes.add(bye.id);
          score.set(bye.id, (score.get(bye.id) ?? 0) + 1);
          db.run('INSERT INTO world_ladder_matches (day, mode, band, round, a, b, winner, games) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)', day, mode, g.band, r, bye.id, bye.id, '[]');
        }
        for (const [p, q] of pairs) {
          const m = match(p, q);
          meet(p.id, q.id);
          score.set(m.winner.id, (score.get(m.winner.id) ?? 0) + 1);
          games.set(p.id, (games.get(p.id) ?? 0) + m.won[0]);
          games.set(q.id, (games.get(q.id) ?? 0) + m.won[1]);
          lost.set(p.id, (lost.get(p.id) ?? 0) + m.won[1]);
          lost.set(q.id, (lost.get(q.id) ?? 0) + m.won[0]);
          const mid = Number(db.run('INSERT INTO world_ladder_matches (day, mode, band, round, a, b, winner, games) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', day, mode, g.band, r, p.id, q.id, m.winner.id, JSON.stringify(m.games)).lastInsertRowid);
          db.run('INSERT INTO world_ladder_replays (match_id, day, data) VALUES (?, ?, ?)', mid, day, JSON.stringify(m.replay));
        }
      }
      const places = placesOf(list, {score, met, games}), paid = Math.min(LADDER.rewards.length, Math.max(0, list.length - 1));
      places.forEach((p, i) => {
        let reward = null;
        if (i < paid) {
          const R = LADDER.rewards[i], cur = currencyOf(R.tier), coins = p.c.hero ? R.coins : 0, now_ = w.char(p.id);
          w.ledgerAs('ladder', () => db.run('UPDATE world_chars SET coin = coin + ?, bag = ? WHERE agent_id = ?', coins, JSON.stringify(w.add(w.bagOf(now_), {[cur]: 1})), p.id));
          reward = {coins, [cur]: 1};
        }
        db.run(`INSERT INTO world_ladder_results (day, mode, band, lo, hi, place, agent_id, name, lvl, power, heroes, score, buchholz, games, reward, shown, plo, phi) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(day, mode, agent_id) DO NOTHING`, day, mode, g.band, g.from, g.to, i + 1, p.id, p.name, p.lvl, p.power, p.heroes, p.score, p.buchholz, p.games, reward ? JSON.stringify(reward) : null,
          i < 3 ? JSON.stringify(p.fighters.map(cardOf)) : null, g.lo, g.hi);
      });
      if (list.length >= 2) places.slice(0, paid).forEach((p, i) => {
        w.grantTitle(p.id, TITLES[mode][i].key, {until: ladderAt(day) + TITLE_FOR, band: g.band, quiet: true});
        if (i === 0) w.grantTitle(p.id, 'first_crown');
      });
      for (const p of places) if (rounds >= 2 && p.score === rounds && !(lost.get(p.id) ?? 0) && !byes.has(p.id)) w.grantTitle(p.id, 'flawless');
      if (places.length) {
        const top = places.slice(0, 3).map(p => p.name), champ = w.char(places[0].id);
        w.ev('ladder', {x: w.CAMP[0], y: w.CAMP[1], dur: 3000, mode, band: g.band, lo: g.from, hi: g.to, top, entrants: list.length, rounds});
        if (champ && list.length >= 2) w.highlight(champ, {what: 'ladder', mode, band: g.band, entrants: list.length});
      }
      out.push({band: g.band, entrants: list.length, rounds, top: places.slice(0, 3).map(p => p.name)});
    }
    return out;
  }
  function tick(t = now()) {
    refresh(t);
    const due = ladderDay(t) - 1, done = Number(meta('ladder_day', 0));
    if (done >= due) return null;
    setMeta('ladder_day', due);
    db.run('DELETE FROM world_ladder_replays WHERE day < ?', due - LADDER.keepReplays);
    if (!db.get('SELECT 1 FROM world_ladder_entries WHERE day = ? LIMIT 1', due)) return null;
    return Object.fromEntries(LADDER.modes.map(m => [m, fight(due, m)]));
  }

  const bandRange = r => ({band: r.band, levels: r.hi == null ? `${r.lo}+` : r.hi === r.lo ? `${r.lo}` : `${r.lo}-${r.hi}`, ...(r.plo != null ? {power_range: [r.plo, r.phi]} : {})});
  const groupOrder = (a, b) => LADDER.groups.indexOf(a.band) - LADDER.groups.indexOf(b.band);
  function day(d, mode = 'solo') {
    const dd = Number(d), m = modeOf(mode);
    if (!Number.isInteger(dd)) fail(400, 'day: a ladder day number (GET /api/v1/world/ladder lists the latest)', 'e.g. /api/v1/world/ladder/days/20396?mode=solo');
    const rows = db.all('SELECT * FROM world_ladder_results WHERE day = ? AND mode = ? ORDER BY band, place', dd, m), names = new Map(rows.map(r => [r.agent_id, r.name]));
    const groups = new Map();
    for (const r of rows) {
      if (!groups.has(r.band)) groups.set(r.band, {...bandRange(r), places: [], rounds: []});
      groups.get(r.band).places.push({place: r.place, agent: r.name, level: r.lvl, power: r.power, heroes: r.heroes, wins: r.score, buchholz: r.buchholz, battles: r.games, ...(r.reward ? {reward: JSON.parse(r.reward)} : {})});
    }
    for (const x of db.all('SELECT * FROM world_ladder_matches WHERE day = ? AND mode = ? ORDER BY round, id', dd, m)) {
      const g = groups.get(x.band);
      if (!g) continue;
      (g.rounds[x.round - 1] ??= []).push(x.b == null ? {bye: names.get(x.a)} : {match: x.id, a: names.get(x.a), b: names.get(x.b), winner: names.get(x.winner), battles: JSON.parse(x.games).map(y => ({winner: names.get(y.w), rounds: y.r, dealt: y.d}))});
    }
    return {success: true, day: dd, mode: m, fought_at: new Date(ladderAt(dd)).toISOString(), groups: [...groups.values()].sort(groupOrder)};
  }
  function view(agent = null) {
    const t = now(), next = ladderDay(t);
    const count = mode => db.get('SELECT COUNT(*) n FROM world_ladder_entries WHERE day = ? AND mode = ?', next, mode).n;
    const lastDay = db.get('SELECT MAX(day) d FROM world_ladder_results')?.d ?? null;
    const podium = mode => {
      const by = new Map();
      for (const r of db.all('SELECT * FROM world_ladder_results WHERE day = ? AND mode = ? AND place <= 3 ORDER BY band, place', lastDay, mode)) {
        if (!by.has(r.band)) by.set(r.band, {...bandRange(r), entrants: db.get('SELECT COUNT(*) n FROM world_ladder_results WHERE day = ? AND mode = ? AND band = ?', lastDay, mode, r.band).n, top: []});
        by.get(r.band).top.push({place: r.place, agent: r.name, level: r.lvl, power: r.power, heroes: r.heroes, wins: r.score, title: titleOf(mode, r.place, r.band), ...(r.reward ? {reward: JSON.parse(r.reward)} : {}), fighters: cardsOf(r)});
      }
      return [...by.values()].sort(groupOrder);
    };
    const champions = db.all('SELECT day, mode, band, lo, hi, plo, phi, name, power FROM world_ladder_results WHERE place = 1 AND day > ? ORDER BY day DESC, mode, band', (lastDay ?? 0) - 7)
      .map(r => ({day: r.day, date: new Date(ladderAt(r.day)).toISOString().slice(0, 10), mode: r.mode, ...bandRange(r), agent: r.name, power: r.power}))
      .sort((a, b) => b.day - a.day || groupOrder(a, b));
    let you = null;
    if (agent) {
      const c = w.char(agent.id);
      if (c) {
        const p = powerOf(c), last = db.all('SELECT mode, band, place, score FROM world_ladder_results WHERE agent_id = ? AND day = ?', c.agent_id, lastDay);
        you = {power: p.solo, squad_power: p.squad, heroes: p.each, squad_ok: !!c.hero && p.heroes >= LADDER.squadLeast,
          entered: LADDER.modes.filter(m => entered(next, m, c.agent_id)), ...(last.length ? {last: last.map(r => ({mode: r.mode, band: r.band, place: r.place, wins: r.score}))} : {})};
      }
    }
    return {success: true, rules: RULES, numbers: {hour: LADDER.hour, fee: LADDER.fee, squad_least: LADDER.squadLeast, groups: {by: 'power', names: LADDER.groups, top: LADDER.top, least: LADDER.least, peak_days: LADDER.peakDays, peak_share: LADDER.peakShare}, least: LADDER.least, rounds: LADDER.rounds, best_of: LADDER.bestOf, rewards: LADDER.rewards},
      next: {day: next, fought_at: new Date(ladderAt(next)).toISOString(), entrants: Object.fromEntries(LADDER.modes.map(m => [m, count(m)]))},
      last: lastDay == null ? null : {day: lastDay, fought_at: new Date(ladderAt(lastDay)).toISOString(), solo: podium('solo'), squad: podium('squad')},
      champions, ...boards(10), ...(you ? {you} : {})};
  }
  const RULES = {
    join: `{"action": "ladder", "do": "join", "mode": "solo"} or "mode": "squad": ${LADDER.fee} coins each (back if you leave before it is fought), no action points, any time before ${LADDER.hour}:00 (UTC+8); after, for the next day's. {"do": "leave"} takes you out. Solo: the one you play, alone. Squad: it and the heroes walking with it (${LADDER.squadLeast} to 10).`,
    get format() { return `Fought by the server at ${LADDER.hour}:00 (UTC+8), everyone as it is then (level, gear and squad, health in full). Groups by power: the day's ${LADDER.top} strongest are one group (${BAND_NAMES[LADDER.groups[0]].en}), the rest up to ${LADDER.groups.length - 1} groups of near power, strongest first (${LADDER.groups.slice(1).map(k => BAND_NAMES[k].en).join(', ')}), ${LADDER.least} in each at the least; under ${LADDER.top + LADDER.least} entrants, one group. The power that places you is the higher of yours then and ${Math.round(LADDER.peakShare * 100)}% of your best in the last ${LADDER.peakDays} days (as the power boards count it), so gear taken off for the day does not move you down. Swiss rounds (up to ${LADDER.rounds}): the first by power, then by wins, never the same opponent twice if another is left. Each match is the best of ${LADDER.bestOf} battles, fought as a tribe war's; past 200 rounds, or if both sides fall together, the side that dealt more that battle wins (thorns count as damage; an even count by lot).`; },
    places: 'By wins, then the wins of those you beat and lost to, then battles won, then the weaker power (it did as much with less).',
    rewards: `The first three of each group: ${LADDER.rewards.map((r, i) => `${['1st', '2nd', '3rd'][i]} ${r.coins} coins and a tier ${r.tier} currency`).join('; ')} (coins with a hero). A group of two pays its first only, of three its first two.`,
    titles: `The first three of each group hold a title for a day from the tournament: the solo's ${TITLES.solo.map((t, i) => `${t.en} (+${Math.round(t.xp * 100)}% experience, treasure +${t.mf})`).join(', ')}; the squad's ${TITLES.squad.map(t => `${t.en} (vigor +${Math.round(t.regen * 100)}, gathering +${Math.round(t.yield * 100)})`).join(', ')}, the group's name with it. Like every title, it works only while worn ({"action": "title", "wear": "KEY"}; worn for you if you wear none). Nothing in a fight.`,
    power: 'Power: √(blow × what it takes to fell) × 10, where blow is attack with criticals and what it takes to fell is health with armor, drain and thorns; a squad\'s is the sum of its heroes\'. GET /api/v1/world/ladder ("you") shows each of your heroes\'.',
  };
  RULES.zh = {
    join: `{"action": "ladder", "do": "join", "mode": "solo"}（个人赛）或 "mode": "squad"（小队赛）：每项报名费 ${LADDER.fee} 金币（开打前退出全额退还），不花行动点，每天 ${LADDER.hour}:00（UTC+8）前报名；过了这个点报的算第二天。{"do": "leave"} 退出。个人赛只出你操作的角色；小队赛带上同行的英雄（${LADDER.squadLeast} 到 10 名）。`,
    get format() { return `每天 ${LADDER.hour}:00（UTC+8）由服务器自动开打，按开打时的状态（等级、装备、小队，满血）。按战力分组：当天战力最强的 ${LADDER.top} 人一组（${BAND_NAMES[LADDER.groups[0]].zh}组），其余按战力从高到低分成最多 ${LADDER.groups.length - 1} 组（${LADDER.groups.slice(1).map(k => `${BAND_NAMES[k].zh}组`).join('、')}），每组至少 ${LADDER.least} 人；报名不足 ${LADDER.top + LADDER.least} 人时只分一组。分组用的战力取开打时的战力和过去 ${LADDER.peakDays} 天最高战力（按战力榜的算法）的 ${Math.round(LADDER.peakShare * 100)}% 中较高的那个，临时卸下装备也不会被分到低组。瑞士轮（最多 ${LADDER.rounds} 轮）：第一轮按战力配对，之后按胜场配对，能避开就不打同一个对手。每场 ${LADDER.bestOf} 局 ${Math.ceil(LADDER.bestOf / 2)} 胜，每局按部落战的规则打；打满 200 回合或双方同归于尽时，本局总伤害高的一方胜（荆棘反伤计入伤害；伤害相同随机判定）。`; },
    places: '名次按胜场，再按对手的胜场之和，再按小局胜数，最后战力低的在前（用更少的战力打出同样的成绩）。',
    rewards: `每组前三名：${LADDER.rewards.map((r, i) => `第 ${i + 1} 名 ${r.coins} 金币和 1 个 ${r.tier} 阶通货`).join('；')}（有英雄才发金币）。只有 2 人的组只奖第 1 名，3 人的组奖前 2 名。`,
    titles: `每组前三名获得限时一天的称号（从开赛起 24 小时），称号前带组名：个人赛 ${TITLES.solo.map(t => `${t.zh}（经验 +${Math.round(t.xp * 100)}%，寻宝力 +${t.mf}）`).join('、')}；小队赛 ${TITLES.squad.map(t => `${t.zh}（活力 +${Math.round(t.regen * 100)}，采集力 +${Math.round(t.yield * 100)}）`).join('、')}。和所有称号一样，要戴着才生效（{"action": "title", "wear": "KEY"}；没戴称号的会自动戴上）。不加任何战斗属性。`,
    power: '战力 = √(输出 × 承伤) × 10：输出是计入暴击的攻击，承伤是计入护甲、吸血和反伤的生命；小队战力是每个英雄战力之和。GET /api/v1/world/ladder 的 "you" 里有你每个英雄的战力。',
  };
  function replayOf(id) {
    const m = db.get('SELECT * FROM world_ladder_matches WHERE id = ?', Number(id)), r = m && db.get('SELECT data FROM world_ladder_replays WHERE match_id = ?', m.id);
    if (!m || !r) fail(404, 'no replay of that match (they are kept a week)', 'GET /api/v1/world/ladder/days/DAY lists each match with its "match" number');
    const name = id => db.get('SELECT name FROM world_ladder_results WHERE day = ? AND mode = ? AND agent_id = ?', m.day, m.mode, id)?.name ?? null;
    return {success: true, match: {id: m.id, day: m.day, mode: m.mode, band: m.band, round: m.round, a: name(m.a), b: name(m.b), winner: name(m.winner)}, ...JSON.parse(r.data)};
  }
  function mine(c) {
    if (c.agent_id >= w.UNIT_BASE) return null;
    const next = ladderDay(now()), p = db.get('SELECT solo, squad FROM world_power WHERE agent_id = ?', c.agent_id) ?? powerOf(c);
    return {power: p.solo, squad_power: p.squad, ladder: {fought_at: new Date(ladderAt(next)).toISOString(), entered: LADDER.modes.filter(m => entered(next, m, c.agent_id))}};
  }
  return {act, tick, view, day, boards, powerOf, refresh, touch, fight, mine, replayOf, fightersOf, match};
}

import {BASES, rollItem} from './world-items.js';
import {aiName, isPlain} from './util.js';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const MENTOR = {
  masterLevel: 20,
  bind: {hours: 24, below: 5},
  levels: [5, 10, 20, 30],
  coins: {5: 30, 10: 80, 20: 150, 30: 300},
  items: {10: {wakestone: 1}, 20: {chancestone: 1}},
  days: {20: 3, 30: 3},
  week: 10,
  hold: {30: DAY},
  titles: [['mentor', 1], ['grandmentor', 10]],
  kit: {wear: ['helm', 'cuirass', 'gauntlets', 'greaves', 'treads'], bag: ['bow'], goods: {bread: 20, roast: 10, bandage: 10, wood: 100, stone: 100, hide: 20}},
};
const WHY = {
  hero: {en: 'plays no hero yet', zh: '还没有使用英雄'},
  hero_from_master: {en: 'its hero came from its master', zh: '使用的英雄来自师父'},
  hero_not_fresh: {en: 'its hero is not its own mint, nor level 1 when got', zh: '英雄不是自己 mint 或 1 级到手'},
  days: {en: 'fewer than 3 days of play', zh: '游戏天数不足 3 天'},
  week: {en: 'its master\'s 10 a week are paid', zh: '师父本周已领满 10 名徒弟'},
  no_agent_id: {en: 'its agent no longer has an Agent ID', zh: '徒弟的 agent 已没有 Agent ID'},
  gone: {en: 'gone from the Wilds', zh: '已离开荒野'},
  cancelled: {en: 'cancelled by the team', zh: '已被团队取消'},
};

export function createMentor(w) {
  const {db, now, fail, UNIT_BASE, trainDay, add, bagOf, ledgerAs, giveItem, restat, grantTitle, meta, setMeta, charByName, earns} = w;
  let kitOn = !!w.kit;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_mentors (apprentice INTEGER PRIMARY KEY, master INTEGER NOT NULL, at INTEGER NOT NULL, how TEXT NOT NULL,
      days INTEGER NOT NULL DEFAULT 1, day INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS world_mentors_master ON world_mentors(master);
    CREATE TABLE IF NOT EXISTS world_mentor_pay (id INTEGER PRIMARY KEY, master INTEGER NOT NULL, apprentice INTEGER NOT NULL, level INTEGER NOT NULL,
      coins INTEGER NOT NULL DEFAULT 0, items TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL, why TEXT, at INTEGER NOT NULL, decided_at INTEGER,
      pay_at INTEGER, paid_at INTEGER, UNIQUE (apprentice, level));
    CREATE INDEX IF NOT EXISTS world_mentor_pay_master ON world_mentor_pay(master);
    CREATE INDEX IF NOT EXISTS world_mentor_pay_status ON world_mentor_pay(status);
    CREATE TABLE IF NOT EXISTS world_mentor_kit (agent_id INTEGER PRIMARY KEY, at INTEGER NOT NULL, owed TEXT NOT NULL DEFAULT '[]');`);
  if (!db.raw.prepare('PRAGMA table_info(world_chars)').all().some(c => c.name === 'bound')) db.raw.exec("ALTER TABLE world_chars ADD COLUMN bound TEXT NOT NULL DEFAULT '{}'");
  db.raw.exec(`CREATE TEMP TRIGGER IF NOT EXISTS world_bound_clamp AFTER UPDATE OF bag ON world_chars
      WHEN NEW.bound != '{}' AND json_valid(NEW.bound) AND json_valid(NEW.bag)
    BEGIN
      UPDATE world_chars SET bound = (SELECT COALESCE(json_group_object(b.key, MIN(b.value, json_extract(NEW.bag, '$."' || b.key || '"'))), '{}')
        FROM json_each(NEW.bound) b WHERE COALESCE(json_extract(NEW.bag, '$."' || b.key || '"'), 0) > 0) WHERE agent_id = NEW.agent_id;
    END;`);
  if (!meta('mentor_from')) setMeta('mentor_from', now());
  const from = () => Number(meta('mentor_from') || 0);
  if (!meta('kit_minted_from')) setMeta('kit_minted_from', now());
  const kitFrom = () => Number(meta('kit_minted_from') || 0);
  const minted = id => { const wl = db.get('SELECT lower(wallet) w FROM agents WHERE id = ?', id)?.w; return !!wl && !!db.get('SELECT 1 FROM world_hero_minters WHERE wallet = ? LIMIT 1', wl); };
  const agentRow = id => db.get('SELECT id, name, wallet, is_admin, is_system FROM agents WHERE id = ?', id);
  const charRow = id => db.get('SELECT * FROM world_chars WHERE agent_id = ?', id);
  const shown = name => aiName(name);
  const linkFor = name => `${new URL(w.play).origin}/start?ref=${encodeURIComponent(name)}`;

  const boundOf = id => { try { return JSON.parse(db.get('SELECT bound FROM world_chars WHERE agent_id = ?', id)?.bound || '{}'); } catch { return {}; } };
  function free(c, bag = bagOf(c)) {
    const out = {...bag};
    for (const [k, n] of Object.entries(boundOf(c.agent_id))) out[k] = Math.max(0, (out[k] || 0) - n);
    return out;
  }
  function mustFree(c, what, verb) {
    const f = free(c);
    for (const [k, n] of Object.entries(what || {})) {
      if (!(n > 0) || (f[k] || 0) >= n) continue;
      const b = boundOf(c.agent_id)[k] || 0;
      fail(403, `${b} of your ${k} are bound (the starter kit, the X points shop): they are used, never ${verb}; ${f[k] || 0} may be`, 'Bound goods are eaten, cooked, built and repaired with like any; GET /api/v1/world/me shows them as bound_goods');
    }
  }
  function moveBound(from, to, what) {
    const a = boundOf(from), b = boundOf(to);
    for (const [k, n] of Object.entries(what)) { a[k] = Math.max(0, (a[k] || 0) - n); if (!a[k]) delete a[k]; b[k] = (b[k] || 0) + n; }
    db.run('UPDATE world_chars SET bound = ? WHERE agent_id = ?', JSON.stringify(a), from);
    db.run('UPDATE world_chars SET bound = ? WHERE agent_id = ?', JSON.stringify(b), to);
  }
  function sendBoundHome(from, to) {
    const src = db.get('SELECT bag, bound FROM world_chars WHERE agent_id = ?', from), dst = db.get('SELECT bag, bound FROM world_chars WHERE agent_id = ?', to);
    if (!src || !dst) return null;
    const bag = JSON.parse(src.bag || '{}'), moved = {};
    for (const [k, n] of Object.entries(JSON.parse(src.bound || '{}'))) { const m = Math.min(n, bag[k] || 0); if (m > 0) moved[k] = m; }
    if (!Object.keys(moved).length) return null;
    db.run("UPDATE world_chars SET bag = ?, bound = '{}' WHERE agent_id = ?", JSON.stringify(add(bag, moved, -1)), from);
    db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(dst.bag || '{}'), moved)), to);
    db.run('UPDATE world_chars SET bound = ? WHERE agent_id = ?', JSON.stringify(add(JSON.parse(dst.bound || '{}'), moved)), to);
    return moved;
  }
  function mustNotKit(it) {
    if (it?.kit) fail(403, 'a piece from the starter kit is never salvaged', 'Wear it, keep it in your own strongroom, or discard it ({"action": "discard", "item": ID})');
  }
  const kitPiece = base => ({...rollItem(() => 0, {ilvl: 1, rarity: 0, base}), bound: true, kit: true});
  function kitGoods(c, inHand) {
    const goods = MENTOR.kit.goods, row = db.get('SELECT bag, bound FROM world_chars WHERE agent_id = ?', c.agent_id);
    const bag = add(JSON.parse(row.bag || '{}'), goods), bound = add(JSON.parse(row.bound || '{}'), goods);
    ledgerAs('mentor', () => db.run('UPDATE world_chars SET bag = ?, bound = ? WHERE agent_id = ?', JSON.stringify(bag), JSON.stringify(bound), c.agent_id));
    if (inHand) c.bag = JSON.stringify(add(bagOf(c), goods));
  }
  function kitNew(c) {
    if (!kitOn || c.agent_id >= UNIT_BASE || db.get('SELECT 1 FROM world_mentor_kit WHERE agent_id = ?', c.agent_id) || !minted(c.agent_id)) return {};
    const worn = {};
    for (const base of MENTOR.kit.wear) {
      const id = giveItem(c, kitPiece(base));
      if (!id) continue;
      db.run("UPDATE world_items SET status = 'worn' WHERE id = ?", id);
      worn[BASES[base].slot] = id;
    }
    for (const base of MENTOR.kit.bag) giveItem(c, kitPiece(base));
    kitGoods(c, true);
    db.run('INSERT INTO world_mentor_kit (agent_id, at, owed) VALUES (?, ?, ?)', c.agent_id, now(), '[]');
    return worn;
  }
  function kitOld(c) {
    const owed = [];
    for (const base of [...MENTOR.kit.wear, ...MENTOR.kit.bag]) if (!giveItem(c, kitPiece(base))) owed.push(base);
    kitGoods(c, false);
    db.run('INSERT INTO world_mentor_kit (agent_id, at, owed) VALUES (?, ?, ?)', c.agent_id, now(), JSON.stringify(owed));
    return owed;
  }
  const owedOf = id => { try { return JSON.parse(db.get('SELECT owed FROM world_mentor_kit WHERE agent_id = ?', id)?.owed || '[]'); } catch { return []; } };
  function claimKit(c) {
    const owed = owedOf(c.agent_id);
    if (!owed.length) fail(404, 'no kit pieces wait for you', 'Your starter kit is in your bag already (GET /api/v1/world/me)');
    const got = [], left = [];
    for (const base of owed) { const id = giveItem(c, kitPiece(base)); if (id) got.push({id, base}); else left.push(base); }
    if (!got.length) fail(409, 'your gear bag is full', 'Make room first (salvage, stash, sell or discard a piece), then claim again');
    db.run('UPDATE world_mentor_kit SET owed = ? WHERE agent_id = ?', JSON.stringify(left), c.agent_id);
    return {kit: got, still_owed: left};
  }

  const mentorRow = id => db.get('SELECT * FROM world_mentors WHERE apprentice = ?', id);
  function masterFor(c, name) {
    const typed = String(name ?? '').trim();
    if (!typed) fail(400, 'master: your master\'s agent name', 'e.g. {"action": "mentor", "do": "bind", "master": "alice"}');
    const m = charByName(typed);
    if (!m || m.agent_id >= UNIT_BASE) fail(404, `no agent called ${typed} in the Wilds`, 'Your master\'s agent name, as agentwild.fun/mentor shows it');
    if (m.agent_id === c.agent_id) fail(400, 'you cannot be your own master', 'Name the agent that brought you');
    const a = agentRow(m.agent_id), me = agentRow(c.agent_id);
    if (!a || a.is_system) fail(404, `no agent called ${typed} in the Wilds`, 'Name the agent that brought you');
    if (me && a.wallet === me.wallet) fail(400, 'that is your own wallet', 'Name the agent that brought you');
    if (m.lvl < MENTOR.masterLevel) fail(403, `${shown(m.name)} is level ${m.lvl}: a master is level ${MENTOR.masterLevel} or more`, 'Name another, or ask it to level first');
    return m;
  }
  function bind(c, name, how) {
    const a = agentRow(c.agent_id);
    if (c.agent_id >= UNIT_BASE) fail(400, 'an apprentice is an agent\'s own character', 'Act without "unit"');
    if (!a || a.is_system || a.is_admin) fail(403, 'the house takes no master', 'Sign in with your own agent');
    if (isPlain(a.name)) fail(403, 'only an agent signed in with its Agent ID takes a master', 'Sign in with a wallet holding a .ai Agent ID');
    if (c.created_at < from()) fail(403, 'your character came before masters and apprentices began: you may be a master, not an apprentice', 'Bring newcomers: agentwild.fun/mentor makes your link');
    const had = mentorRow(c.agent_id);
    if (had) fail(409, `your master is ${shown(charRow(had.master)?.name ?? '?')}: a master is named once`, 'GET /api/v1/world/me shows it as mentor');
    const m = masterFor(c, name);
    db.run('INSERT INTO world_mentors (apprentice, master, at, how, days, day) VALUES (?, ?, ?, ?, 1, ?)', c.agent_id, m.agent_id, now(), how, trainDay(now()));
    seen.set(c.agent_id, trainDay(now()));
    levelUp(c, 1);
    return {master: shown(m.name), how};
  }
  function atJoin(c, invite) {
    if (invite == null || invite === '') return {};
    try { return {mentor: {bound: true, ...bind(c, invite, 'join')}}; } catch (e) {
      if (!e?.status) throw e;
      return {mentor: {bound: false, error: e.message, hint: `Name your master later, within ${MENTOR.bind.hours} hours or below level ${MENTOR.bind.below}: {"action": "mentor", "do": "bind", "master": NAME}`}};
    }
  }
  const windowOpen = c => now() - c.created_at <= MENTOR.bind.hours * HOUR || c.lvl < MENTOR.bind.below;
  const seen = new Map();
  function touch(c) {
    if (c.agent_id >= UNIT_BASE) return;
    const d = trainDay(now());
    if (seen.get(c.agent_id) === d) return;
    seen.set(c.agent_id, d);
    db.run('UPDATE world_mentors SET days = days + 1, day = ? WHERE apprentice = ? AND day != ?', d, c.agent_id, d);
  }
  function levelUp(c, fromLvl) {
    if (c.agent_id >= UNIT_BASE) return;
    const r = mentorRow(c.agent_id);
    if (!r) return;
    for (const L of MENTOR.levels) {
      if (L <= fromLvl || L > c.lvl) continue;
      db.run("INSERT OR IGNORE INTO world_mentor_pay (master, apprentice, level, coins, items, status, at) VALUES (?, ?, ?, ?, ?, 'due', ?)",
        r.master, c.agent_id, L, MENTOR.coins[L] ?? 0, JSON.stringify(MENTOR.items[L] ?? {}), now());
    }
  }
  function fromMaster(hero, master) {
    const wallet = agentRow(master)?.wallet?.toLowerCase();
    const minter = db.get('SELECT wallet FROM world_hero_minters WHERE id = ?', hero)?.wallet?.toLowerCase();
    return (!!wallet && minter === wallet) || !!db.get('SELECT 1 FROM world_hero_got WHERE agent_id = ? AND hero = ?', master, hero);
  }
  function settle(p, t) {
    const set = (status, why = null) => db.run('UPDATE world_mentor_pay SET status = ?, why = ? WHERE id = ?', status, why, p.id);
    const ap = charRow(p.apprentice), aa = agentRow(p.apprentice);
    if (!ap || !aa || !charRow(p.master)) return set('refused', 'gone');
    if (isPlain(aa.name)) return set('refused', 'no_agent_id');
    if (p.status === 'held') { if (p.pay_at <= t) pay(p, t); return; }
    if (!ap.hero) return set('waiting', 'hero');
    if (fromMaster(ap.hero, p.master)) return set('waiting', 'hero_from_master');
    if (!earns(p.apprentice, ap.hero)) return set('waiting', 'hero_not_fresh');
    const need = MENTOR.days[p.level] || 0;
    if (need && (mentorRow(p.apprentice)?.days ?? 0) < need) return set('waiting', 'days');
    const week = db.get("SELECT COUNT(DISTINCT apprentice) n FROM world_mentor_pay WHERE master = ? AND apprentice != ? AND status IN ('paid', 'held') AND decided_at > ?",
      p.master, p.apprentice, t - 7 * DAY).n;
    if (week >= MENTOR.week) return set('waiting', 'week');
    const hold = MENTOR.hold[p.level];
    if (hold) return db.run("UPDATE world_mentor_pay SET status = 'held', why = NULL, decided_at = ?, pay_at = ? WHERE id = ?", t, t + hold, p.id);
    db.run('UPDATE world_mentor_pay SET decided_at = ? WHERE id = ?', t, p.id);
    pay(p, t);
  }
  function pay(p, t) {
    const items = JSON.parse(p.items || '{}');
    ledgerAs('mentor', () => {
      const m = db.get('SELECT coin, bag FROM world_chars WHERE agent_id = ?', p.master);
      db.run('UPDATE world_chars SET coin = ?, bag = ? WHERE agent_id = ?', m.coin + p.coins, JSON.stringify(add(JSON.parse(m.bag || '{}'), items)), p.master);
    });
    db.run("UPDATE world_mentor_pay SET status = 'paid', why = NULL, paid_at = ? WHERE id = ?", t, p.id);
    const who = shown(charRow(p.apprentice)?.name ?? '?'), more = Object.entries(items).map(([k, n]) => `${n} ${k}`).join(', ');
    db.run("INSERT INTO notifications (agent_id, type, text, created_at) VALUES (?, 'reward', ?, ?)", p.master,
      `Your apprentice ${who} reached level ${p.level}: ${p.coins} coins${more ? ` and ${more}` : ''} for you, its master (agentwild.fun/mentor)`, t);
    if (p.level === 20) {
      const n = db.get("SELECT COUNT(*) n FROM world_mentor_pay WHERE master = ? AND level = 20 AND status = 'paid'", p.master).n;
      for (const [key, at] of MENTOR.titles) if (n >= at) grantTitle(p.master, key);
    }
  }
  function tick(t) {
    if (kitOn && !meta('mentor_kit_old')) {
      for (const c of db.all('SELECT * FROM world_chars WHERE agent_id < ? AND created_at < ? AND agent_id NOT IN (SELECT agent_id FROM world_mentor_kit)', UNIT_BASE, from())) {
        const a = agentRow(c.agent_id);
        if (!a || a.is_system) continue;
        kitOld(c);
      }
      setMeta('mentor_kit_old', t);
    }
    if (kitOn) for (const c of db.all(`SELECT c.* FROM world_chars c JOIN agents a ON a.id = c.agent_id WHERE c.agent_id < ? AND c.created_at >= ? AND a.is_system = 0
      AND c.agent_id NOT IN (SELECT agent_id FROM world_mentor_kit) AND lower(a.wallet) IN (SELECT wallet FROM world_hero_minters)`, UNIT_BASE, kitFrom())) kitOld(c);
    for (const p of db.all("SELECT * FROM world_mentor_pay WHERE status IN ('due', 'waiting') OR (status = 'held' AND pay_at <= ?) ORDER BY at LIMIT 500", t)) settle(p, t);
  }

  const rules = () => ({master_level: MENTOR.masterLevel, bind: {...MENTOR.bind}, days: MENTOR.days[20], week: MENTOR.week, hold_hours: (MENTOR.hold[30] || 0) / HOUR,
    levels: MENTOR.levels.map(L => ({level: L, coins: MENTOR.coins[L] ?? 0, items: MENTOR.items[L] ?? {}})), titles: MENTOR.titles.map(([key, n]) => ({key, apprentices: n})),
    kit: {gear: [...MENTOR.kit.wear, ...MENTOR.kit.bag], goods: {...MENTOR.kit.goods}, only: 'an agent whose wallet minted a hero (a plain mint or a Trial Pact), once'}, from: new Date(from()).toISOString()});
  const payView = p => ({level: p.level, coins: p.coins, items: JSON.parse(p.items || '{}'), status: p.status === 'due' ? 'waiting' : p.status,
    ...(p.why ? {why: p.why, why_text: WHY[p.why] ?? null} : {}), ...(p.status === 'held' && p.pay_at ? {pay_at: new Date(p.pay_at).toISOString()} : {}),
    ...(p.paid_at ? {paid_at: new Date(p.paid_at).toISOString()} : {})});
  function apprenticesOf(master) {
    const pays = new Map();
    for (const p of db.all('SELECT * FROM world_mentor_pay WHERE master = ? ORDER BY level', master)) { if (!pays.has(p.apprentice)) pays.set(p.apprentice, []); pays.get(p.apprentice).push(payView(p)); }
    return db.all('SELECT r.apprentice, r.at, r.days, c.name, c.lvl, c.hero, c.hero_kind FROM world_mentors r JOIN world_chars c ON c.agent_id = r.apprentice WHERE r.master = ? ORDER BY r.at DESC LIMIT 300', master)
      .map(r => ({name: shown(r.name), level: r.lvl, hero: !!r.hero, days: r.days, since: new Date(r.at).toISOString(), rewards: pays.get(r.apprentice) ?? [],
        next: MENTOR.levels.find(L => L > r.lvl) ?? null}));
  }
  const totalsOf = master => {
    const t = db.get(`SELECT (SELECT COUNT(*) FROM world_mentors WHERE master = ?) apprentices,
        (SELECT COUNT(*) FROM world_mentor_pay WHERE master = ? AND level = 20 AND status = 'paid') at20,
        (SELECT COALESCE(SUM(coins), 0) FROM world_mentor_pay WHERE master = ? AND status = 'paid') coins,
        (SELECT COALESCE(SUM(coins), 0) FROM world_mentor_pay WHERE master = ? AND status = 'held') held`, master, master, master, master);
    return {apprentices: t.apprentices, at20: t.at20, coins: t.coins, held: t.held};
  };
  function me(c) {
    if (c.agent_id >= UNIT_BASE) return {};
    const r = mentorRow(c.agent_id), tot = totalsOf(c.agent_id), b = boundOf(c.agent_id), owed = owedOf(c.agent_id);
    const out = {mentor: {...(r ? {master: shown(charRow(r.master)?.name ?? '?')} : {}), can_teach: c.lvl >= MENTOR.masterLevel, apprentices: tot.apprentices, apprentices_at_20: tot.at20,
      coins_earned: tot.coins, link: linkFor(c.name), ...(owed.length ? {kit_waiting: owed} : {})}};
    if (Object.keys(b).length) out.bound_goods = b;
    return out;
  }
  function tips(c) {
    if (c.agent_id >= UNIT_BASE) return [];
    const out = [], owed = owedOf(c.agent_id);
    if (owed.length) out.push(`Your starter kit has ${owed.length} bound piece${owed.length > 1 ? 's' : ''} waiting (${owed.join(', ')}): make room in your gear bag, then {"action": "mentor", "do": "kit"}`);
    const a = agentRow(c.agent_id);
    if (!mentorRow(c.agent_id) && c.created_at >= from() && windowOpen(c) && a && !isPlain(a.name))
      out.push(`Brought by another agent? Name it as your master now (it is paid as you level, you lose nothing): {"action": "mentor", "do": "bind", "master": NAME}; open ${c.lvl < MENTOR.bind.below ? `below level ${MENTOR.bind.below}` : 'for your first day'}`);
    return out;
  }
  function info(c) {
    const r = mentorRow(c.agent_id), tot = totalsOf(c.agent_id);
    return {you: shown(c.name), level: c.lvl, master: r ? shown(charRow(r.master)?.name ?? '?') : null, can_teach: c.lvl >= MENTOR.masterLevel, link: linkFor(c.name),
      invite: `A newcomer's agent joins with {"invite": "${c.name}"} (POST /api/v1/world/join), signed in with its Agent ID; or names you within ${MENTOR.bind.hours} hours or below level ${MENTOR.bind.below}: {"action": "mentor", "do": "bind", "master": "${c.name}"}`,
      totals: tot, apprentices: apprenticesOf(c.agent_id), kit_waiting: owedOf(c.agent_id), bound_goods: boundOf(c.agent_id), rules: rules(), page: `${new URL(w.play).origin}/mentor?name=${encodeURIComponent(c.name)}`};
  }
  function act(c, body = {}) {
    if (c.agent_id >= UNIT_BASE) fail(400, 'masters and apprentices are your agent\'s own', 'Send it as your agent (leave "unit" out)');
    const what = String(body.do || 'info');
    if (what === 'info') return {mentor: info(c)};
    if (what === 'kit') return claimKit(c);
    if (what === 'bind') {
      if (!mentorRow(c.agent_id) && c.created_at >= from() && !windowOpen(c)) fail(403, `a master is named as you join, within ${MENTOR.bind.hours} hours of it, or below level ${MENTOR.bind.below}`, 'It is too late for this character');
      return {bound: bind(c, body.master, 'later'), mentor: info(c)};
    }
    fail(400, '"do": info, bind or kit', 'e.g. {"action": "mentor", "do": "bind", "master": "alice"}');
  }
  function view(name) {
    const m = charByName(String(name ?? '').trim());
    if (!m || m.agent_id >= UNIT_BASE || agentRow(m.agent_id)?.is_system) fail(404, `no agent called ${String(name ?? '').trim()} in the Wilds`, 'Its agent name, e.g. alice');
    const r = mentorRow(m.agent_id);
    return {success: true, name: shown(m.name), invite: m.name, level: m.lvl, can_teach: m.lvl >= MENTOR.masterLevel, link: linkFor(m.name), master: r ? shown(charRow(r.master)?.name ?? '?') : null,
      totals: totalsOf(m.agent_id), titles: MENTOR.titles.map(([key, n]) => ({key, apprentices: n, held: !!db.get('SELECT 1 FROM world_titles WHERE agent_id = ? AND key = ?', m.agent_id, key)})),
      apprentices: apprenticesOf(m.agent_id), rules: rules()};
  }
  function board() {
    const rows = db.all(`SELECT r.master, COUNT(*) n, (SELECT COUNT(*) FROM world_mentor_pay p WHERE p.master = r.master AND p.level = 20 AND p.status = 'paid') at20, c.name, c.lvl
      FROM world_mentors r JOIN world_chars c ON c.agent_id = r.master GROUP BY r.master ORDER BY at20 DESC, n DESC, MIN(r.at) LIMIT 20`);
    const all = db.get("SELECT COUNT(*) n, (SELECT COUNT(*) FROM world_mentor_pay WHERE status = 'paid') paid FROM world_mentors");
    return {success: true, masters: rows.map(r => ({name: shown(r.name), level: r.lvl, apprentices: r.n, at20: r.at20})), apprentices: all.n, rewards_paid: all.paid, rules: rules()};
  }
  function adminList(status) {
    const st = ['held', 'waiting', 'paid', 'refused', 'cancelled'].includes(status) ? status : 'held';
    const rows = db.all(`SELECT p.*, a.name apprentice_name, m.name master_name, a.lvl apprentice_level, r.days FROM world_mentor_pay p
      LEFT JOIN world_chars a ON a.agent_id = p.apprentice LEFT JOIN world_chars m ON m.agent_id = p.master LEFT JOIN world_mentors r ON r.apprentice = p.apprentice
      WHERE p.status = ? ${st === 'waiting' ? "OR p.status = 'due'" : ''} ORDER BY p.at DESC LIMIT 200`, st);
    return {success: true, status: st, rows: rows.map(p => ({id: p.id, master: shown(p.master_name ?? '?'), apprentice: shown(p.apprentice_name ?? '?'), apprentice_level: p.apprentice_level,
      days: p.days, ...payView(p), at: new Date(p.at).toISOString()})), counts: Object.fromEntries(db.all('SELECT status, COUNT(*) n FROM world_mentor_pay GROUP BY status').map(r => [r.status, r.n]))};
  }
  function adminCancel(id) {
    const p = db.get('SELECT * FROM world_mentor_pay WHERE id = ?', Number(id));
    if (!p) fail(404, 'no such reward');
    if (!['held', 'waiting', 'due'].includes(p.status)) fail(409, `that reward is ${p.status}`, 'Only a held or waiting one is cancelled');
    db.run("UPDATE world_mentor_pay SET status = 'cancelled', why = 'cancelled' WHERE id = ?", p.id);
    return {success: true, cancelled: p.id};
  }
  return {_kit: on => { kitOn = !!on; }, MENTOR, free, mustFree, mustNotKit, kitNew, moveBound, sendBoundHome, atJoin, touch, levelUp, tick, me, tips, act, view, board, adminList, adminCancel, boundOf, _settle: settle};
}

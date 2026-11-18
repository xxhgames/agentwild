import {formatUnits} from 'ethers';

const DAY = 86_400_000;
export const POOL = {share: 0.10, tax: 0.20, run: 0.5, runAfter: 2 * DAY, active: DAY, assets: ['bnb', 'usdt', 'bolt']};
export const GRADE_WEIGHT = [1, 1.2, 1.5, 2];
export const DEED_CAP = {base: 1500, perHero: 300, most: 10};
export const DEED_CAP_PLAIN = {base: 300, perHero: 300, most: 10};
export const deedCap = (heroes, plain = false) => { const k = plain ? DEED_CAP_PLAIN : DEED_CAP; return k.base + k.perHero * (Math.min(k.most, Math.max(1, heroes)) - 1); };
export const LORD_RANKS = {5: {ap: 30, mf: 5}, 6: {ap: 45, mf: 8}, 7: {ap: 60, mf: 12}, 8: {ap: 90, mf: 20}};
export const LORD_RIFT = {damage: 0.30, chest: 0.50};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS world_merit (day INTEGER NOT NULL, agent_id INTEGER NOT NULL, merit REAL NOT NULL, PRIMARY KEY (day, agent_id));
CREATE TABLE IF NOT EXISTS world_merit_nopool (day INTEGER NOT NULL, agent_id INTEGER NOT NULL, merit REAL NOT NULL, PRIMARY KEY (day, agent_id));
CREATE TABLE IF NOT EXISTS world_purse (wallet TEXT NOT NULL, asset TEXT NOT NULL, chest TEXT NOT NULL DEFAULT '0', bank TEXT NOT NULL DEFAULT '0', PRIMARY KEY (wallet, asset));
CREATE TABLE IF NOT EXISTS world_chest_since (wallet TEXT PRIMARY KEY, since INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS world_pool_days (day INTEGER PRIMARY KEY, at INTEGER NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS world_pool_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL, wallet TEXT, agent_id INTEGER, asset TEXT, amount TEXT, data TEXT);
CREATE INDEX IF NOT EXISTS world_pool_log_wallet ON world_pool_log (wallet, at);
`;

const big = v => BigInt(v || '0');
export const fmt = (wei, places = 6) => { const s = formatUnits(big(wei), 18); const [i, f = ''] = s.split('.'); const t = f.slice(0, places).replace(/0+$/, ''); return t ? `${i}.${t}` : i; };

export function createPool({db, now = Date.now, random = Math.random, dayOf, chain = null, sign = null, activeWallets = () => new Set(), ev = () => {}}) {
  db.raw.exec(SCHEMA);
  let lords = [], listed = new Set(), balances = null, paid = null, readAt = 0, running = false;

  const purse = (wallet, asset) => db.get('SELECT * FROM world_purse WHERE wallet = ? AND asset = ?', wallet, asset) ?? {wallet, asset, chest: '0', bank: '0'};
  const setPurse = p => db.run('INSERT INTO world_purse (wallet, asset, chest, bank) VALUES (?, ?, ?, ?) ON CONFLICT(wallet, asset) DO UPDATE SET chest = excluded.chest, bank = excluded.bank',
    p.wallet, p.asset, String(p.chest), String(p.bank));
  const log = (kind, wallet, agentId, asset, amount, data = null) =>
    db.run('INSERT INTO world_pool_log (at, kind, wallet, agent_id, asset, amount, data) VALUES (?, ?, ?, ?, ?, ?, ?)', now(), kind, wallet, agentId, asset, String(amount), data ? JSON.stringify(data) : null);
  const sum = (col, asset) => db.all(`SELECT ${col} v FROM world_purse WHERE asset = ?`, asset).reduce((s, r) => s + big(r.v), 0n);
  const chestOf = wallet => Object.fromEntries(POOL.assets.map(a => [a, big(purse(wallet, a).chest)]));
  const since = wallet => db.get('SELECT since FROM world_chest_since WHERE wallet = ?', wallet)?.since ?? null;

  function addMerit(agentId, merit, cap = Infinity) {
    if (!(merit > 0)) return 0;
    const day = dayOf(now()), have = db.get('SELECT merit FROM world_merit WHERE day = ? AND agent_id = ?', day, agentId)?.merit ?? 0;
    const add = Math.min(merit, cap - have);
    if (!(add > 0)) return 0;
    db.run('INSERT INTO world_merit (day, agent_id, merit) VALUES (?, ?, ?) ON CONFLICT(day, agent_id) DO UPDATE SET merit = merit + excluded.merit', day, agentId, add);
    return add;
  }

  function free() {
    if (!balances) return null;
    return Object.fromEntries(POOL.assets.map(a => {
      const owed = sum('chest', a) + sum('bank', a) - (paid?.[a] ?? 0n);
      const f = balances[a] - (owed > 0n ? owed : 0n);
      return [a, f > 0n ? f : 0n];
    }));
  }

  function share(day) {
    const f = free();
    const rows = db.all('SELECT m.agent_id, m.merit - COALESCE(n.merit, 0) merit, a.wallet FROM world_merit m JOIN agents a ON a.id = m.agent_id LEFT JOIN world_merit_nopool n ON n.day = m.day AND n.agent_id = m.agent_id WHERE m.day = ? AND m.merit - COALESCE(n.merit, 0) > 1e-9', day)
      .filter(r => r.wallet);
    const total = rows.reduce((s, r) => s + Math.round(r.merit * 1000), 0);
    const out = {day, heroes: rows.length, merit: Math.round(total / 1000), pay: {}, paid: {}};
    db.tx(() => {
      for (const a of POOL.assets) {
        const pay = f[a] * BigInt(Math.round(POOL.share * 10_000)) / 10_000n;
        out.pay[a] = String(pay);
        let given = 0n;
        if (pay > 0n && total > 0) for (const r of rows) {
          const n = pay * BigInt(Math.round(r.merit * 1000)) / BigInt(total);
          if (n <= 0n) continue;
          const wallet = r.wallet.toLowerCase(), p = purse(wallet, a);
          if (!POOL.assets.some(x => big(purse(wallet, x).chest) > 0n) && since(wallet) == null) db.run('INSERT OR REPLACE INTO world_chest_since (wallet, since) VALUES (?, ?)', wallet, now());
          p.chest = big(p.chest) + n;
          setPurse(p);
          log('share', wallet, r.agent_id, a, n, {day});
          given += n;
        }
        out.paid[a] = String(given);
      }
      db.run('INSERT INTO world_pool_days (day, at, data) VALUES (?, ?, ?)', day, now(), JSON.stringify(out));
    });
    if (rows.length) ev('pool_share', {dur: 6000, heroes: rows.length, bnb: fmt(out.paid.bnb), usdt: fmt(out.paid.usdt, 2), bolt: fmt(out.paid.bolt, 0)});
    return out;
  }

  async function tick(force = false) {
    if (!chain || running) return;
    running = true;
    try {
      if (force || now() - readAt > 5 * 60_000) {
        [balances, paid, lords] = await Promise.all([chain.balances(), chain.paidOut(), chain.lords()]);
        lords = lords.map(l => ({...l, holder: String(l.holder).toLowerCase()}));
        readAt = now();
      }
      if (chain.listed) listed = await chain.listed().catch(() => listed);
      const today = dayOf(now());
      const last = db.get('SELECT MAX(day) d FROM world_pool_days')?.d;
      const due = db.all('SELECT DISTINCT day FROM world_merit WHERE day < ? AND day > ? ORDER BY day', today, last ?? -1).map(r => r.day);
      for (const d of due) share(d);
    } finally { running = false; }
  }

  function activeLords() {
    const live = activeWallets(now() - POOL.active);
    return lords.filter(l => l.staked !== false && live.has(l.holder) && !listed.has(l.id));
  }

  function tribute(amounts, from, kind) {
    const ls = activeLords(), weight = ls.reduce((s, l) => s + l.rank, 0), out = {};
    for (const a of POOL.assets) {
      const n = amounts[a] ?? 0n;
      if (n <= 0n || !weight) continue;
      for (const l of ls) {
        const part = n * BigInt(l.rank) / BigInt(weight);
        if (part <= 0n) continue;
        const p = purse(l.holder, a);
        p.bank = big(p.bank) + part;
        setPurse(p);
        log(kind, l.holder, null, a, part, {from, lord: l.id});
        out[l.holder] = (out[l.holder] || 0) + 1;
      }
    }
    return {lords: ls.length, to: Object.keys(out).length};
  }

  function bank(wallet, agentId, mode, who) {
    wallet = String(wallet).toLowerCase();
    const chest = chestOf(wallet);
    if (!POOL.assets.some(a => chest[a] > 0n)) return {error: 'your chest is empty', hint: 'Play a hero: each day a tenth of the pool is shared among the heroes by their deeds, into their chests.'};
    const s = since(wallet);
    if (mode === 'run' && s != null && now() - s < POOL.runAfter)
      return {error: `the chest must be two days old to run with it (from ${new Date(s + POOL.runAfter).toISOString()})`, hint: '{"action": "bank", "mode": "pay"} banks it now, a fifth to the demon lords.'};
    const kept = {}, lost = {};
    let won = null;
    if (mode === 'run') won = random() < POOL.run;
    for (const a of POOL.assets) {
      const n = chest[a];
      if (mode === 'run') { kept[a] = won ? n : 0n; lost[a] = won ? 0n : n; }
      else { lost[a] = n * BigInt(Math.round(POOL.tax * 100)) / 100n; kept[a] = n - lost[a]; }
    }
    db.tx(() => {
      for (const a of POOL.assets) {
        const p = purse(wallet, a);
        p.chest = 0n;
        p.bank = big(p.bank) + kept[a];
        setPurse(p);
        if (chest[a] > 0n) log(mode === 'run' ? (won ? 'run_won' : 'run_lost') : 'bank', wallet, agentId, a, kept[a], {chest: String(chest[a]), lost: String(lost[a])});
      }
      db.run('DELETE FROM world_chest_since WHERE wallet = ?', wallet);
    });
    const t = tribute(lost, wallet, mode === 'run' ? 'seized' : 'tribute');
    const show = o => Object.fromEntries(POOL.assets.filter(a => chest[a] > 0n).map(a => [a, fmt(o[a], a === 'usdt' ? 4 : a === 'bolt' ? 0 : 6)]));
    ev(mode === 'run' ? 'pool_run' : 'pool_bank', {dur: 4000, who, won, kept: show(kept), lost: show(lost), lords: t.lords});
    return {mode, ...(mode === 'run' ? {won} : {}), kept: show(kept), to_lords: show(lost), lords_sharing: t.lords,
      ...(t.lords ? {} : {note: 'No demon lord was active in the last day: what they would take stays in the pool.'}), claim: 'GET /api/v1/world/pool/claim?wallet=YOUR_WALLET'};
  }

  function purseView(wallet) {
    wallet = String(wallet || '').toLowerCase();
    const s = since(wallet);
    return {chest: Object.fromEntries(POOL.assets.map(a => [a, fmt(purse(wallet, a).chest)])), banked: Object.fromEntries(POOL.assets.map(a => [a, fmt(purse(wallet, a).bank)])),
      chest_since: s ? new Date(s).toISOString() : null, run_from: s ? new Date(s + POOL.runAfter).toISOString() : null,
      lords: lords.filter(l => l.holder === wallet).map(l => ({id: l.id, rank: l.rank}))};
  }

  async function claim(wallet) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(wallet || '')) return {status: 400, error: 'wallet must be an address'};
    wallet = wallet.toLowerCase();
    if (!chain || !sign) return {status: 503, error: 'the pool is not live yet'};
    const done = await chain.claimed(wallet), deadline = Math.floor(now() / 1000) + 3600, out = [];
    for (const a of POOL.assets) {
      const cumulative = big(purse(wallet, a).bank);
      if (cumulative <= (done[a] ?? 0n)) continue;
      const asset = chain.assetOf(a), signature = await sign(wallet, asset, cumulative, deadline);
      out.push({asset: a, token: asset, amount: fmt(cumulative - (done[a] ?? 0n)), cumulative: String(cumulative), deadline, signature, tx: chain.claimTx(wallet, asset, cumulative, deadline, signature)});
    }
    return {success: true, wallet, claims: out, ...(out.length ? {how: 'Send each tx (to, data) from any wallet: the contract pays this wallet. Valid for an hour; ask again after.'} : {note: 'Nothing banked to claim.'})};
  }

  function view() {
    const f = free(), last = db.get('SELECT * FROM world_pool_days ORDER BY day DESC LIMIT 1'), today = dayOf(now());
    const top = db.all('SELECT m.agent_id, m.merit, c.name FROM world_merit m LEFT JOIN world_chars c ON c.agent_id = m.agent_id WHERE m.day = ? ORDER BY m.merit DESC LIMIT 10', today);
    const ls = activeLords();
    return {live: !!chain, rules: {daily_share: POOL.share, tribute: POOL.tax, run_odds: POOL.run, run_after_hours: POOL.runAfter / 3_600_000, lords_active_hours: POOL.active / 3_600_000},
      holds: balances ? Object.fromEntries(POOL.assets.map(a => [a, fmt(balances[a])])) : null, free: f ? Object.fromEntries(POOL.assets.map(a => [a, fmt(f[a])])) : null,
      next_share: f ? Object.fromEntries(POOL.assets.map(a => [a, fmt(f[a] / 10n)])) : null, next_share_at: new Date(((today + 1) * DAY) - 8 * 3_600_000).toISOString(),
      last: last ? {...JSON.parse(last.data), at: new Date(last.at).toISOString()} : null,
      today: top.map(r => ({agent: r.name, merit: Math.round(r.merit)})), lords: {all: lords.length, active: ls.length, staked: lords.filter(l => l.staked !== false).length, listed: lords.filter(l => listed.has(l.id)).length, ranks: [5, 6, 7, 8].map(r => lords.filter(l => l.rank === r).length)},
      recent: db.all("SELECT l.*, c.name FROM world_pool_log l LEFT JOIN world_chars c ON c.agent_id = l.agent_id WHERE l.kind IN ('bank', 'run_won', 'run_lost') ORDER BY l.id DESC LIMIT 12")
        .map(r => ({kind: r.kind, agent: r.name, asset: r.asset, kept: fmt(r.amount), lost: fmt(JSON.parse(r.data || '{}').lost), at: new Date(r.at).toISOString()}))};
  }

  return {addMerit, tick, share, bank, purseView, claim, view, isLord: wallet => lords.some(l => l.holder === String(wallet).toLowerCase()), lordsOf: wallet => lords.filter(l => l.holder === String(wallet).toLowerCase())};
}

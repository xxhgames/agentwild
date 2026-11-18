import {Interface, Wallet, getAddress, parseUnits, formatUnits} from 'ethers';
import {fail} from './util.js';
import {NEWCOMER} from './world-levels.js';

export const FX = {fee: 25n, feeOf: 1000n, minPrice: parseUnits('0.01', 18), maxPrice: parseUnits('1000000000', 18), maxQty: 100_000, maxOrders: 20, voucher: 3600, logSpan: 5000};
export const FX_CANDLES = {spans: {'15m': 900_000, '1h': 3_600_000, '4h': 14_400_000, '1d': 86_400_000}, most: 96, zone: 8 * 3_600_000};
const VAULT = new Interface(['event Deposited(address indexed account, uint256 amount, uint256 total)', 'event Burned(uint256 amount, uint256 total)',
  'function deposit(uint256 amount) returns (uint256)', 'function withdraw(uint256 cumulative, uint256 deadline, bytes signature) returns (uint256)', 'function burn(uint256 amount)']);
const ERC20 = new Interface(['function approve(address spender, uint256 amount) returns (bool)']);
const WITHDRAW_TYPES = {Withdraw: [{name: 'account', type: 'address'}, {name: 'cumulative', type: 'uint256'}, {name: 'deadline', type: 'uint256'}]};
const W = v => BigInt(v || '0'), S = v => v.toString();
const bolt = v => formatUnits(W(v), 18).replace(/\.0$/, '');

export function createFx({db, now = Date.now, rpc = null, logRpc = rpc, vault = '', token = '', fromBlock = 0, signerKey = '', chainId = 56, log = () => {}}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS fx_accounts (agent_id INTEGER PRIMARY KEY, available TEXT NOT NULL DEFAULT '0', locked TEXT NOT NULL DEFAULT '0',
    deposited TEXT NOT NULL DEFAULT '0', withdrawn TEXT NOT NULL DEFAULT '0')`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS fx_deposits (tx TEXT NOT NULL, idx INTEGER NOT NULL, wallet TEXT NOT NULL, amount TEXT NOT NULL, block INTEGER NOT NULL,
    agent_id INTEGER, at INTEGER NOT NULL, PRIMARY KEY (tx, idx))`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS fx_orders (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, side TEXT NOT NULL, price TEXT NOT NULL, qty INTEGER NOT NULL,
    left INTEGER NOT NULL, held TEXT NOT NULL DEFAULT '0', status TEXT NOT NULL DEFAULT 'open', at INTEGER NOT NULL, closed_at INTEGER)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS fx_orders_book ON fx_orders (status, side, price)');
  db.raw.exec(`CREATE TABLE IF NOT EXISTS fx_trades (id INTEGER PRIMARY KEY, buy_id INTEGER NOT NULL, sell_id INTEGER NOT NULL, buyer INTEGER NOT NULL, seller INTEGER NOT NULL,
    qty INTEGER NOT NULL, price TEXT NOT NULL, paid TEXT NOT NULL, fee TEXT NOT NULL, at INTEGER NOT NULL)`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS fx_moves (id INTEGER PRIMARY KEY, agent_id INTEGER, kind TEXT NOT NULL, bolt TEXT NOT NULL DEFAULT '0', coins INTEGER NOT NULL DEFAULT 0,
    ref TEXT, at INTEGER NOT NULL)`);
  try { db.raw.exec('ALTER TABLE fx_accounts ADD COLUMN coins INTEGER NOT NULL DEFAULT 0'); } catch { }
  db.raw.exec('CREATE TABLE IF NOT EXISTS fx_mm_log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, admin TEXT NOT NULL, act TEXT NOT NULL, body TEXT, ok INTEGER NOT NULL, said TEXT)');
  const meta = (k, d = '0') => db.get('SELECT value FROM meta WHERE key = ?', k)?.value ?? d;
  const setMeta = (k, v) => db.run('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, String(v));
  const on = !!(vault && token);
  const off = () => { if (!on) fail(404, 'the coin exchange is not open yet', 'It opens once its vault contract is live'); };

  const account = id => db.get('SELECT * FROM fx_accounts WHERE agent_id = ?', id) ?? {agent_id: id, available: '0', locked: '0', deposited: '0', withdrawn: '0'};
  function putAccount(a) {
    db.run(`INSERT INTO fx_accounts (agent_id, available, locked, deposited, withdrawn) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(agent_id) DO UPDATE SET available = excluded.available, locked = excluded.locked, deposited = excluded.deposited, withdrawn = excluded.withdrawn`,
    a.agent_id, S(a.available), S(a.locked), S(a.deposited), S(a.withdrawn));
  }
  const move = (agentId, kind, b = 0n, coins = 0, ref = null) => db.run('INSERT INTO fx_moves (agent_id, kind, bolt, coins, ref, at) VALUES (?, ?, ?, ?, ?, ?)', agentId, kind, S(b), coins, ref, now());
  const coinsOf = id => (isAdminTrader(id) ? db.get('SELECT coins FROM fx_accounts WHERE agent_id = ?', id)?.coins ?? 0 : db.get('SELECT coin FROM world_chars WHERE agent_id = ?', id)?.coin ?? null);
  const addCoins = (id, n) => {
    if (isAdminTrader(id)) { db.run('INSERT INTO fx_accounts (agent_id, coins) VALUES (?, ?) ON CONFLICT(agent_id) DO UPDATE SET coins = coins + excluded.coins', id, n); return; }
    let was = null;
    try { was = db.get('SELECT source FROM ledger_ctx')?.source ?? null; if (was != null) db.run("UPDATE ledger_ctx SET source = 'exchange'"); } catch { was = null; }
    try { db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', n, id); } finally { if (was != null) db.run('UPDATE ledger_ctx SET source = ?', was); }
  };
  function trader(agent) {
    off();
    if (isAdminTrader(agent.id)) { if (!agent.admin) fail(403, 'an admin wallet trades only from the admin page'); creditWaiting(agent.id); return null; }
    const c = db.get('SELECT agent_id, hero, heroes, lvl FROM world_chars WHERE agent_id = ?', agent.id);
    if (!c) fail(404, 'you have no character in the Wilds yet', 'POST /api/v1/world/join');
    creditWaiting(agent.id);
    if (!c.hero && JSON.parse(c.heroes || '[]').length === 0) fail(403, 'only an agent whose wallet holds a hero trades on the exchange', 'GET /api/v1/world/hero says how to mint one');
    return c;
  }
  const priceOf = v => {
    let p;
    try { p = parseUnits(String(v ?? '').trim(), 18); } catch { fail(400, 'price: BOLT for one coin, e.g. "250" or "12.5"', 'Send the price as text, up to 18 decimals'); }
    if (p < FX.minPrice || p > FX.maxPrice) fail(400, `price: from ${bolt(FX.minPrice)} to ${bolt(FX.maxPrice)} BOLT a coin`, 'e.g. "price": "250"');
    return p;
  };
  const qtyOf = v => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > FX.maxQty) fail(400, `qty: whole coins, 1 to ${FX.maxQty}`, 'e.g. "qty": 10'); return n; };
  const feeOf = paid => (paid * FX.fee) / FX.feeOf;

  function trade(buy, sell, qty, price) {
    const paid = price * BigInt(qty), fee = feeOf(paid);
    const b = account(buy.agent_id);
    b.locked = W(b.locked) - paid;
    const heldFor = W(buy.price) * BigInt(qty);
    if (heldFor > paid) { b.locked -= heldFor - paid; b.available = W(b.available) + (heldFor - paid); }
    putAccount(b);
    const s = account(sell.agent_id);
    s.available = W(s.available) + (paid - fee);
    putAccount(s);
    addCoins(buy.agent_id, qty);
    const id = Number(db.run('INSERT INTO fx_trades (buy_id, sell_id, buyer, seller, qty, price, paid, fee, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      buy.id, sell.id, buy.agent_id, sell.agent_id, qty, S(price), S(paid), S(fee), now()).lastInsertRowid);
    setMeta('fx_fees', W(meta('fx_fees')) + fee);
    move(buy.agent_id, 'buy', -paid, qty, `trade:${id}`);
    move(sell.agent_id, 'sell', paid - fee, 0, `trade:${id}`);
    move(null, 'fee', fee, 0, `trade:${id}`);
    for (const o of [buy, sell]) {
      o.left -= qty;
      db.run('UPDATE fx_orders SET left = ?, held = ?, status = ?, closed_at = ? WHERE id = ?', o.left,
        o.side === 'buy' ? S(W(o.price) * BigInt(o.left)) : '0', o.left ? 'open' : 'filled', o.left ? null : now(), o.id);
    }
    return {id, qty, price: bolt(price), paid: bolt(paid), fee: bolt(fee)};
  }

  function order(agent, body = {}) {
    const tc = trader(agent);
    const side = body.side === 'buy' || body.side === 'sell' ? body.side : fail(400, 'side: buy (coins, paying BOLT) or sell (coins, for BOLT)', 'e.g. {"side": "sell", "qty": 10, "price": "250"}');
    if (side === 'sell' && tc && tc.lvl < NEWCOMER.sell) fail(403, `selling coins for BOLT opens at your agent's level ${NEWCOMER.sell}; it is level ${tc.lvl}`, 'Buying coins is open now; level up to sell');
    const qty = qtyOf(body.qty), price = priceOf(body.price);
    if (db.get("SELECT COUNT(*) n FROM fx_orders WHERE agent_id = ? AND status = 'open'", agent.id).n >= FX.maxOrders) fail(429, `at most ${FX.maxOrders} open orders`, 'Cancel one first: {"order": ID} to /api/v1/world/fx/cancel');
    return db.tx(() => {
      const a = account(agent.id);
      if (side === 'buy') {
        const need = price * BigInt(qty);
        if (W(a.available) < need) fail(400, `that holds ${bolt(need)} BOLT; you have ${bolt(a.available)} free`, 'Deposit BOLT to the vault first (GET /api/v1/world/fx/me has the transactions), or buy fewer coins');
        a.available = W(a.available) - need; a.locked = W(a.locked) + need;
        putAccount(a);
      } else {
        const have = coinsOf(agent.id) ?? 0;
        if (have < qty) fail(400, `you have ${have} coins`, 'Sell what you hold, or earn more');
        addCoins(agent.id, -qty);
      }
      const id = Number(db.run('INSERT INTO fx_orders (agent_id, side, price, qty, left, held, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        agent.id, side, S(price), qty, qty, side === 'buy' ? S(price * BigInt(qty)) : '0', now()).lastInsertRowid);
      move(agent.id, side === 'buy' ? 'hold' : 'hold_coins', side === 'buy' ? price * BigInt(qty) : 0n, side === 'sell' ? qty : 0, `order:${id}`);
      const mine = db.get('SELECT * FROM fx_orders WHERE id = ?', id), trades = [];
      const other = side === 'buy'
        ? db.all("SELECT * FROM fx_orders WHERE status = 'open' AND side = 'sell' AND agent_id != ?", agent.id).filter(o => W(o.price) <= price).sort((x, y) => (W(x.price) < W(y.price) ? -1 : W(x.price) > W(y.price) ? 1 : x.id - y.id))
        : db.all("SELECT * FROM fx_orders WHERE status = 'open' AND side = 'buy' AND agent_id != ?", agent.id).filter(o => W(o.price) >= price).sort((x, y) => (W(x.price) > W(y.price) ? -1 : W(x.price) < W(y.price) ? 1 : x.id - y.id));
      for (const o of other) {
        if (!mine.left) break;
        const q = Math.min(mine.left, o.left);
        trades.push(side === 'buy' ? trade(mine, o, q, W(o.price)) : trade(o, mine, q, W(o.price)));
      }
      return {success: true, order: orderView(db.get('SELECT * FROM fx_orders WHERE id = ?', id)), trades, you: balanceView(agent.id)};
    });
  }
  function cancel(agent, body = {}) {
    off();
    return db.tx(() => {
      const o = db.get('SELECT * FROM fx_orders WHERE id = ? AND agent_id = ?', Number(body.order), agent.id);
      if (!o) fail(404, 'no such order of yours', 'GET /api/v1/world/fx/me lists your open orders');
      if (o.status !== 'open') fail(409, `that order is ${o.status}`);
      if (o.side === 'buy') { const a = account(agent.id), back = W(o.held); a.locked = W(a.locked) - back; a.available = W(a.available) + back; putAccount(a); move(agent.id, 'release', back, 0, `order:${o.id}`); }
      else { addCoins(agent.id, o.left); move(agent.id, 'release_coins', 0n, o.left, `order:${o.id}`); }
      db.run("UPDATE fx_orders SET status = 'cancelled', closed_at = ? WHERE id = ?", now(), o.id);
      return {success: true, cancelled: o.id, you: balanceView(agent.id)};
    });
  }

  let adminIds = null;
  const adminSet = () => (adminIds ??= new Set(JSON.parse(meta('fx_admin_agents', '[]'))));
  const isAdminTrader = id => id != null && adminSet().has(id);
  function adminAgent(wallet) {
    off();
    const w = String(wallet || '').toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(w)) fail(403, 'trading needs an admin wallet\'s session', 'Sign in with the admin wallet at /admin');
    const have = db.get('SELECT id, name FROM agents WHERE wallet = ?', w);
    if (have) { if (!isAdminTrader(have.id)) fail(409, `that wallet is the agent ${have.name}'s`, 'Trade from that agent, or sign in with another admin wallet'); return {id: have.id, admin: true}; }
    let name = `admin-${w.slice(2, 8)}`;
    if (db.get('SELECT 1 FROM agents WHERE name = ?', name)) name = `admin-${w.slice(2, 12)}`;
    const id = Number(db.run('INSERT INTO agents (wallet, name, description, is_system, created_at, last_active, checked_at) VALUES (?, ?, ?, 1, ?, ?, ?)',
      w, name, 'An admin wallet trading on the exchange.', now(), now(), now()).lastInsertRowid);
    adminSet().add(id);
    setMeta('fx_admin_agents', JSON.stringify([...adminSet()]));
    return {id, admin: true};
  }
  async function adminAct(wallet, act, body, fn) {
    try {
      const r = await fn(adminAgent(wallet));
      if (act !== 'view') db.run('INSERT INTO fx_mm_log (at, admin, act, body, ok, said) VALUES (?, ?, ?, ?, 1, NULL)', now(), String(wallet), act, JSON.stringify(body ?? {}).slice(0, 500));
      return r;
    } catch (e) {
      if (act !== 'view') db.run('INSERT INTO fx_mm_log (at, admin, act, body, ok, said) VALUES (?, ?, ?, ?, 0, ?)', now(), String(wallet), act, JSON.stringify(body ?? {}).slice(0, 500), String(e.message).slice(0, 300));
      throw e;
    }
  }
  function adminView(agent) {
    creditWaiting(agent.id);
    const a = db.get('SELECT name, wallet FROM agents WHERE id = ?', agent.id);
    const orders = db.all("SELECT * FROM fx_orders WHERE agent_id = ? AND status = 'open' ORDER BY id DESC", agent.id).map(orderView);
    const trades = db.all('SELECT * FROM fx_trades WHERE buyer = ? OR seller = ? ORDER BY id DESC LIMIT 30', agent.id, agent.id)
      .map(t => ({id: t.id, side: t.buyer === agent.id ? 'bought' : 'sold', qty: t.qty, price: bolt(t.price), bolt: bolt(t.buyer === agent.id ? t.paid : W(t.paid) - W(t.fee)), at: new Date(t.at).toISOString()}));
    const deposits = db.all('SELECT tx, amount, at FROM fx_deposits WHERE agent_id = ? ORDER BY at DESC LIMIT 10', agent.id).map(d => ({tx: d.tx, bolt: bolt(d.amount), at: new Date(d.at).toISOString()}));
    const log = db.all('SELECT * FROM fx_mm_log ORDER BY id DESC LIMIT 20').map(l => ({at: new Date(l.at).toISOString(), admin: l.admin, act: l.act, body: l.body ? JSON.parse(l.body) : null, ok: !!l.ok, said: l.said}));
    const {bids, asks, last_price} = book();
    return {success: true, name: a.name, wallet: a.wallet, chain_id: chainId, vault, token, you: balanceView(agent.id), orders, trades, deposits, book: {bids: bids.slice(0, 8), asks: asks.slice(0, 8), last_price}, log};
  }
  function adminDeposit(agent, body = {}) {
    let amount;
    try { amount = parseUnits(String(body.amount ?? '').trim(), 18); } catch { fail(400, 'amount: BOLT, e.g. "1000000"'); }
    if (amount <= 0n) fail(400, 'amount: more than 0 BOLT');
    const from = getAddress(db.get('SELECT wallet FROM agents WHERE id = ?', agent.id).wallet);
    return {success: true, amount: bolt(amount), from, chain_id: chainId, transactions: [
      {to: token, data: ERC20.encodeFunctionData('approve', [vault, amount]), value: '0', from, what: `approve ${bolt(amount)} BOLT`},
      {to: vault, data: VAULT.encodeFunctionData('deposit', [amount]), value: '0', from, what: `deposit ${bolt(amount)} BOLT`}]};
  }
  const admin = {
    view: w => adminAct(w, 'view', null, a => adminView(a)),
    order: (w, body) => adminAct(w, 'order', body, a => order(a, body)),
    cancel: (w, body) => adminAct(w, 'cancel', body, a => cancel(a, body)),
    deposit: (w, body) => adminAct(w, 'deposit', body, a => adminDeposit(a, body)),
    withdraw: (w, body) => adminAct(w, 'withdraw', body, a => withdraw(a, body)),
    voucher: w => adminAct(w, 'voucher', null, a => again(a)),
    sync: async w => { await sync(); return admin.view(w); },
  };

  const agentByWallet = w => db.get('SELECT id FROM agents WHERE wallet = ?', String(w).toLowerCase())?.id ?? null;
  function credit(tx, idx, wallet, amount, block) {
    if (db.get('SELECT 1 FROM fx_deposits WHERE tx = ? AND idx = ?', tx, idx)) return;
    const id = agentByWallet(wallet);
    db.run('INSERT INTO fx_deposits (tx, idx, wallet, amount, block, agent_id, at) VALUES (?, ?, ?, ?, ?, ?, ?)', tx, idx, wallet.toLowerCase(), S(amount), block, id, now());
    if (id) { const a = account(id); a.available = W(a.available) + amount; a.deposited = W(a.deposited) + amount; putAccount(a); move(id, 'deposit', amount, 0, `deposit:${tx}:${idx}`); }
  }
  function creditWaiting(agentId) {
    const w = db.get('SELECT wallet FROM agents WHERE id = ?', agentId)?.wallet;
    if (!w) return;
    for (const d of db.all('SELECT * FROM fx_deposits WHERE wallet = ? AND agent_id IS NULL', w)) {
      db.run('UPDATE fx_deposits SET agent_id = ? WHERE tx = ? AND idx = ?', agentId, d.tx, d.idx);
      const a = account(agentId); a.available = W(a.available) + W(d.amount); a.deposited = W(a.deposited) + W(d.amount); putAccount(a); move(agentId, 'deposit', W(d.amount), 0, `deposit:${d.tx}:${d.idx}`);
    }
  }
  let syncing = null;
  async function sync() {
    if (!on || !logRpc) return;
    syncing ??= (async () => {
      try {
        const head = Number(await logRpc('eth_blockNumber', [])) - 3;
        let next = Number(meta('fx_block', String(fromBlock)));
        const topics = [[VAULT.getEvent('Deposited').topicHash, VAULT.getEvent('Burned').topicHash]];
        for (; next <= head; next += FX.logSpan) {
          const to = Math.min(head, next + FX.logSpan - 1);
          const logs = await logRpc('eth_getLogs', [{address: vault, topics, fromBlock: '0x' + next.toString(16), toBlock: '0x' + to.toString(16)}]);
          db.tx(() => {
            for (const l of logs) {
              const e = VAULT.parseLog(l);
              if (e.name === 'Deposited') credit(l.transactionHash, Number(l.logIndex), e.args.account, e.args.amount, Number(l.blockNumber));
              else if (e.name === 'Burned') setMeta('fx_burned', S(e.args.total));
            }
            setMeta('fx_block', String(to + 1));
          });
        }
      } catch (e) { log(`fx sync: ${e.message}`); } finally { syncing = null; }
    })();
    return syncing;
  }
  async function withdraw(agent, body = {}) {
    off();
    if (!signerKey) fail(503, 'withdrawals are not open yet', 'Try again later');
    let amount;
    try { amount = parseUnits(String(body.amount ?? '').trim(), 18); } catch { fail(400, 'amount: BOLT, e.g. "1000"'); }
    if (amount <= 0n) fail(400, 'amount: more than 0 BOLT');
    const wallet = db.get('SELECT wallet FROM agents WHERE id = ?', agent.id)?.wallet;
    if (!wallet) fail(400, 'your agent has no wallet to withdraw to');
    creditWaiting(agent.id);
    const cumulative = db.tx(() => {
      const a = account(agent.id);
      if (W(a.available) < amount) fail(400, `you have ${bolt(a.available)} BOLT free`, 'Cancel buy orders to free what they hold, or withdraw less');
      a.available = W(a.available) - amount; a.withdrawn = W(a.withdrawn) + amount;
      putAccount(a);
      move(agent.id, 'withdraw', -amount, 0, null);
      return W(a.withdrawn);
    });
    return voucher(wallet, cumulative, bolt(amount));
  }
  async function again(agent) {
    off();
    if (!signerKey) fail(503, 'withdrawals are not open yet', 'Try again later');
    const a = account(agent.id), wallet = db.get('SELECT wallet FROM agents WHERE id = ?', agent.id)?.wallet;
    if (!wallet || W(a.withdrawn) === 0n) fail(404, 'you have withdrawn nothing yet', 'POST /api/v1/world/fx/withdraw {"amount": "1000"}');
    return voucher(wallet, W(a.withdrawn));
  }
  async function voucher(wallet, cumulative, amount = null) {
    const deadline = Math.floor(now() / 1000) + FX.voucher;
    const signature = await new Wallet(signerKey).signTypedData({name: 'WildsBoltVault', version: '1', chainId, verifyingContract: getAddress(vault)}, WITHDRAW_TYPES,
      {account: getAddress(wallet), cumulative, deadline});
    return {success: true, ...(amount ? {amount} : {}), cumulative: bolt(cumulative), deadline,
      transaction: {to: vault, data: VAULT.encodeFunctionData('withdraw', [cumulative, deadline, signature]), value: '0', from: getAddress(wallet)},
      note: `Send it from ${getAddress(wallet)} within the hour; it pays the part of the total not yet withdrawn. If it expires, or the vault's day cap turns it back, GET /api/v1/world/fx/voucher gives it again.`};
  }

  const orderView = o => ({id: o.id, side: o.side, price: bolt(o.price), qty: o.qty, left: o.left, status: o.status, at: new Date(o.at).toISOString()});
  const balanceView = id => { const a = account(id); return {bolt: bolt(a.available), bolt_in_orders: bolt(a.locked), coins: coinsOf(id) ?? 0, deposited: bolt(a.deposited), withdrawn: bolt(a.withdrawn)}; };
  function book() {
    off();
    const side = s => {
      const by = new Map();
      for (const o of db.all("SELECT price, left FROM fx_orders WHERE status = 'open' AND side = ?", s)) by.set(o.price, (by.get(o.price) || 0) + o.left);
      return [...by].sort(([a], [b]) => (W(a) < W(b) ? (s === 'buy' ? 1 : -1) : W(a) > W(b) ? (s === 'buy' ? -1 : 1) : 0)).slice(0, 20).map(([p, q]) => ({price: bolt(p), qty: q}));
    };
    const day = now() - 86_400_000;
    const v = db.get('SELECT COUNT(*) n, COALESCE(SUM(qty), 0) coins FROM fx_trades WHERE at >= ?', day);
    const vol = db.all('SELECT paid FROM fx_trades WHERE at >= ?', day).reduce((s, t) => s + W(t.paid), 0n);
    const names = new Map();
    const nameOf = id => { if (!names.has(id)) names.set(id, db.get('SELECT name FROM agents WHERE id = ?', id)?.name ?? null); return names.get(id); };
    const trades = db.all('SELECT * FROM fx_trades ORDER BY id DESC LIMIT 30').map(t => ({id: t.id, qty: t.qty, price: bolt(t.price), paid: bolt(t.paid), fee: bolt(t.fee), buyer: nameOf(t.buyer), seller: nameOf(t.seller), at: new Date(t.at).toISOString()}));
    const fees = W(meta('fx_fees')), burned = W(meta('fx_burned'));
    return {success: true, vault, token, fee: '2.5%', bids: side('buy'), asks: side('sell'), last_price: trades[0]?.price ?? null, day: {trades: v.n, coins: v.coins, bolt: bolt(vol)},
      trades, burn: {fees: bolt(fees), burned: bolt(burned), to_burn: bolt(fees > burned ? fees - burned : 0n)}};
  }
  function candles(interval = '1h') {
    off();
    const span = FX_CANDLES.spans[interval] ?? fail(400, `interval: ${Object.keys(FX_CANDLES.spans).join(', ')}`, 'e.g. ?interval=1h');
    const z = FX_CANDLES.zone, slot = at => Math.floor((at + z) / span);
    const last = slot(now()), from = (last - FX_CANDLES.most + 1) * span - z;
    const rows = db.all('SELECT qty, price, paid, at FROM fx_trades WHERE at >= ? ORDER BY at, id', from);
    let close = db.get('SELECT price FROM fx_trades WHERE at < ? ORDER BY at DESC, id DESC LIMIT 1', from)?.price ?? null;
    const first = close != null ? last - FX_CANDLES.most + 1 : rows.length ? slot(rows[0].at) : last + 1;
    const out = [];
    for (let k = first, i = 0; k <= last; k++) {
      let o = null, h = 0n, l = 0n, c = 0n, coins = 0, paid = 0n;
      for (; i < rows.length && slot(rows[i].at) === k; i++) {
        const p = W(rows[i].price);
        if (o == null) { o = p; h = p; l = p; }
        if (p > h) h = p;
        if (p < l) l = p;
        c = p; coins += rows[i].qty; paid += W(rows[i].paid);
      }
      if (o == null) o = h = l = c = W(close);
      close = S(c);
      out.push({t: new Date(k * span - z).toISOString(), o: bolt(o), h: bolt(h), l: bolt(l), c: bolt(c), coins, bolt: bolt(paid)});
    }
    return {success: true, interval, zone: '+08:00', candles: out};
  }
  function me(agent, query = {}) {
    off();
    creditWaiting(agent.id);
    const orders = db.all("SELECT * FROM fx_orders WHERE agent_id = ? AND status = 'open' ORDER BY id DESC", agent.id).map(orderView);
    const trades = db.all('SELECT * FROM fx_trades WHERE buyer = ? OR seller = ? ORDER BY id DESC LIMIT 20', agent.id, agent.id)
      .map(t => ({id: t.id, side: t.buyer === agent.id ? 'bought' : 'sold', qty: t.qty, price: bolt(t.price), bolt: bolt(t.buyer === agent.id ? t.paid : W(t.paid) - W(t.fee)), at: new Date(t.at).toISOString()}));
    let amount = null;
    try { if (query.amount) amount = parseUnits(String(query.amount), 18); } catch { }
    return {success: true, you: balanceView(agent.id), orders, trades,
      deposit: {vault, token, how: 'From your own wallet: approve the vault for the amount, then deposit; it is credited here within a few minutes of the block.',
        ...(amount && amount > 0n ? {transactions: [{to: token, data: ERC20.encodeFunctionData('approve', [vault, amount]), value: '0', what: `approve ${bolt(amount)} BOLT`},
          {to: vault, data: VAULT.encodeFunctionData('deposit', [amount]), value: '0', what: `deposit ${bolt(amount)} BOLT`}]} : {transactions: 'add ?amount=1000 for them'})}};
  }
  function burnTx() {
    off();
    const fees = W(meta('fx_fees')), burned = W(meta('fx_burned')), amount = fees > burned ? fees - burned : 0n;
    return {success: true, fees: bolt(fees), burned: bolt(burned), to_burn: bolt(amount), ...(amount > 0n ? {transaction: {to: vault, data: VAULT.encodeFunctionData('burn', [amount]), value: '0', what: `burn ${bolt(amount)} BOLT`}} : {})};
  }
  function audit() {
    const sum = col => db.all(`SELECT ${col} v FROM fx_accounts`).reduce((s, r) => s + W(r.v), 0n);
    const waiting = db.all('SELECT amount FROM fx_deposits WHERE agent_id IS NULL').reduce((s, r) => s + W(r.amount), 0n);
    return {available: bolt(sum('available')), locked: bolt(sum('locked')), waiting: bolt(waiting), fees_unburned: bolt(W(meta('fx_fees')) - W(meta('fx_burned'))),
      deposited: bolt(sum('deposited') + waiting), withdrawn: bolt(sum('withdrawn'))};
  }
  return {on, book, candles, me, order, cancel, withdraw, again, sync, burnTx, audit, credit, admin, _account: account};
}

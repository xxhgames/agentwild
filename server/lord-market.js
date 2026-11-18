import {Interface, formatUnits, parseUnits} from 'ethers';
import {fail, WALLET} from './util.js';
import {BSC, GRADES, ROLES} from './world-hero.js';

const MARKET = new Interface([
  'function listingsPage(uint256 offset, uint256 limit) view returns (tuple(uint256 tokenId, address seller, uint256 price, uint64 expiresAt, bool valid)[])',
  'function bidsPage(uint256 offset, uint256 limit) view returns (tuple(uint256 bidId, address bidder, uint256 tokenId, uint256 amount, uint64 expiresAt, uint8 rank)[])',
  'function feeBps() view returns (uint256)', 'function poolShareBps() view returns (uint256)', 'function paused() view returns (bool)',
  'function listing(uint256 tokenId) view returns (tuple(address seller, uint64 expiresAt, uint256 price))',
  'function bidOf(uint256 bidId) view returns (tuple(address bidder, uint64 expiresAt, uint256 tokenId, uint256 amount))', 'function bidRankOf(uint256 bidId) view returns (uint8)',
  'function list(uint256 tokenId, uint256 price, uint256 durationDays)', 'function cancelListing(uint256 tokenId)', 'function buy(uint256 tokenId, uint256 price)',
  'function buyMany(uint256[] tokenIds, uint256[] maxPrices)', 'function bid(uint256 tokenId, uint256 amount, uint256 durationDays)', 'function bidMany(uint256 count, uint256 each, uint256 durationDays)',
  'function bidRank(uint8 rank, uint256 count, uint256 each, uint256 durationDays)', 'function cancelBid(uint256 bidId)', 'function cancelBids(uint256[] bidIds)', 'function acceptBid(uint256 bidId, uint256 tokenId)',
  'event Sale(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price, uint256 fee, uint256 toPool, uint8 kind, uint256 bidId)',
  'function bidHero(uint8 grade, uint8 role, uint256 count, uint256 each, uint256 durationDays)', 'function bidClassOf(uint256 bidId) view returns (uint8)']);
const HEROES = new Interface(['function lords() view returns (uint256[] ids, uint8[] ranks, address[] holders)', 'function heroOf(uint256) view returns (tuple(uint8 kind, uint8 grade, uint8 role, uint8 look, uint8 rank))',
  'function getApproved(uint256) view returns (address)', 'function isApprovedForAll(address, address) view returns (bool)', 'function approve(address to, uint256 tokenId)',
  'function stakedLords() view returns (uint256[] ids)', 'function stakeLords(uint256[] ids)', 'function unstakeLords(uint256[] ids)',
  'function heroesOf(address) view returns (uint256[] ids, tuple(uint8 kind, uint8 grade, uint8 role, uint8 look, uint8 rank)[] traits)', 'function ownerOf(uint256) view returns (address)']);
const ERC20 = new Interface(['function allowance(address, address) view returns (uint256)', 'function balanceOf(address) view returns (uint256)', 'function approve(address spender, uint256 amount) returns (bool)']);
export const LORD_MARKET = {fee: 0.05, poolShare: 0.5, days: [1, 7, 30, 90], minPrice: 1, heroMinPrice: 5, ranks: [5, 6, 7, 8]};
const GRADE_KEYS = GRADES.map(g => g.key), ROLE_KEYS = ROLES.map(r => r.key);
const heroBits = t => ({kind: 'hero', grade: GRADE_KEYS[Number(t.grade)] ?? null, role: ROLE_KEYS[Number(t.role)] ?? null, look: Number(t.look)});
const classBits = c => (c ? {grade: GRADE_KEYS[Math.floor((c - 1) / 6)], role: ROLE_KEYS[(c - 1) % 6] ?? null} : null);
const usd = wei => Number(formatUnits(wei, 18));
const PAGE = 500, LOG_SPAN = 4_000, RECENT = 2_000, TRADES = 200;

export function createLordMarket({rpc, logRpc = rpc, address, heroes, usdt = BSC.usdt, fromBlock = 0, db = null, now = Date.now, log = () => {}}) {
  const call = async (to, iface, fn, args = [], block = 'latest') => iface.decodeFunctionResult(fn, await rpc('eth_call', [{to, data: iface.encodeFunctionData(fn, args)}, block]));
  const tx = (to, iface, fn, args, what) => ({to, data: iface.encodeFunctionData(fn, args), value: '0', what});
  db?.run('CREATE TABLE IF NOT EXISTS lord_market_sales (tx TEXT NOT NULL, idx INTEGER NOT NULL, block INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (tx, idx))');
  const saved = db ? Number(db.get("SELECT value FROM meta WHERE key = 'lord_market_block'")?.value ?? 0) : 0;
  const keyOf = new WeakMap();
  const load = () => db.all('SELECT tx, idx, data FROM lord_market_sales ORDER BY block, idx').map(r => { const s = JSON.parse(r.data); keyOf.set(s, [r.tx, r.idx]); return s; });
  const sales = {next: Math.max(fromBlock, saved), list: db ? load() : [], stamps: new Map()};
  const setMeta = (key, value) => db?.run('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
  const nodes = [logRpc].flat(), whole = new Map(), topic = MARKET.getEvent('Sale').topicHash, hex = n => '0x' + n.toString(16);
  const getLogs = (i, from, to) => nodes[i]('eth_getLogs', [{address, topics: [topic], fromBlock: hex(from), toBlock: hex(to)}]);
  async function keepsAll(i) {
    const first = db?.get('SELECT tx, block FROM lord_market_sales ORDER BY block, idx LIMIT 1');
    if (!first) return true;
    const w = whole.get(i);
    if (w && (w.ok || now() - w.at < 3_600_000)) return w.ok;
    const ok = await getLogs(i, first.block, first.block).then(ls => ls.some(l => l.transactionHash === first.tx), () => null);
    if (ok !== null) whole.set(i, {ok, at: now()});
    return !!ok;
  }
  async function logsOf(from, to, head) {
    let last = null;
    for (let i = 0; i < nodes.length; i++) {
      if (head - from > RECENT && !await keepsAll(i)) continue;
      try { return await getLogs(i, from, to); } catch (e) { last = e; }
    }
    throw last ?? new Error(`no log node keeps the blocks from ${from}`);
  }
  async function keep(l) {
    const e = MARKET.parseLog(l), block = Number(l.blockNumber);
    if (!sales.stamps.has(block)) sales.stamps.set(block, Number((await rpc('eth_getBlockByNumber', [hex(block), false]).catch(() => nodes[0]('eth_getBlockByNumber', [hex(block), false]))).timestamp) * 1000);
    const s = {token_id: Number(e.args.tokenId), seller: e.args.seller, buyer: e.args.buyer, price: e.args.price.toString(), price_usdt: usd(e.args.price),
      to_pool_usdt: usd(e.args.toPool), via: Number(e.args.kind) === 1 ? 'offer' : 'listing', tx: l.transactionHash, at: sales.stamps.get(block)};
    const idx = Number(l.logIndex ?? 0);
    if (db && !db.run('INSERT OR IGNORE INTO lord_market_sales (tx, idx, block, data) VALUES (?, ?, ?, ?)', l.transactionHash, idx, block, JSON.stringify(s)).changes) return false;
    keyOf.set(s, [l.transactionHash, idx]);
    sales.list.push(s);
    return true;
  }
  async function readSales(tip) {
    const head = tip - 3;
    for (let from = sales.next; from <= head; from += LOG_SPAN) {
      const to = Math.min(head, from + LOG_SPAN - 1);
      for (const l of await logsOf(from, to, head)) await keep(l);
      sales.next = to + 1;
      setMeta('lord_market_block', sales.next);
    }
  }
  let rescanned = !db, rescanning = null, salesReading = null;
  async function rescan() {
    const at = db.get("SELECT value FROM meta WHERE key = 'lord_market_rescan'")?.value;
    if (at === 'done') { rescanned = true; return; }
    const end = sales.next;
    for (let from = Math.max(fromBlock, Number(at ?? 0)); from < end; from += LOG_SPAN) {
      const to = Math.min(end - 1, from + LOG_SPAN - 1);
      let found = 0;
      for (const l of await logsOf(from, to, Infinity)) found += await keep(l) ? 1 : 0;
      if (found) { sales.list = load(); log(`lord market: ${found} sales found again in blocks ${from}-${to}`); }
      setMeta('lord_market_rescan', to + 1);
    }
    setMeta('lord_market_rescan', 'done');
    rescanned = true;
  }
  let kept = null, reading = null;
  const heroKept = new Map();
  async function read() {
    if (kept && now() - kept.at < 15_000) return kept.view;
    reading ??= (async () => {
      try {
        const head = Number(await rpc('eth_blockNumber', [])), block = '0x' + head.toString(16);
        const [[listings], [bids], [fee], [share], [paused], [ids, ranks, holders]] = await Promise.all([call(address, MARKET, 'listingsPage', [0, PAGE], block), call(address, MARKET, 'bidsPage', [0, PAGE], block),
          call(address, MARKET, 'feeBps', [], block), call(address, MARKET, 'poolShareBps', [], block), call(address, MARKET, 'paused', [], block), call(heroes, HEROES, 'lords', [], block)]);
        const nowSales = salesReading ??= readSales(head).catch(e => log(`lord market sales: ${e.message}`)).finally(() => { salesReading = null; });
        await Promise.race([nowSales, new Promise(r => setTimeout(r, 4_000).unref?.())]);
        if (!rescanned) rescanning ??= rescan().catch(e => log(`lord market rescan: ${e.message}`)).finally(() => { rescanning = null; });
        const staked = await call(heroes, HEROES, 'stakedLords', [], block).then(([s]) => new Set(s.map(Number)), () => null);
        const lords = new Map(ids.map((id, i) => [Number(id), {rank: Number(ranks[i]), holder: holders[i].toLowerCase(), staked: !!staked?.has(Number(id))}])), t = now();
        const traitOf = async id => { if (lords.has(id)) return {kind: 'lord', rank: lords.get(id).rank}; const k = heroKept.get(id); if (k && t - k.at < 10 * 60_000) return k.v;
          const v = await call(heroes, HEROES, 'heroOf', [id], block).then(([h]) => (Number(h.kind) === 1 ? {kind: 'lord', rank: Number(h.rank)} : heroBits(h)), () => null); heroKept.set(id, {v, at: t}); return v; };
        const live = listings.filter(l => l.valid && !staked?.has(Number(l.tokenId)));
        const open = (await Promise.all(live.map(async l => ({token_id: Number(l.tokenId), ...(await traitOf(Number(l.tokenId))), seller: l.seller, price: l.price.toString(),
          price_usdt: usd(l.price), expires_at: new Date(Number(l.expiresAt) * 1000).toISOString()})))).map(l => ({rank: null, ...l})).sort((a, b) => a.price_usdt - b.price_usdt);
        const fresh = bids.filter(b => Number(b.expiresAt) * 1000 > t);
        const offers = (await Promise.all(fresh.map(async b => {
          const id = Number(b.tokenId) || null, cls = !id && !Number(b.rank) ? await call(address, MARKET, 'bidClassOf', [b.bidId], block).then(([c]) => Number(c), () => 0) : 0;
          return {bid_id: Number(b.bidId), bidder: b.bidder, token_id: id, rank: Number(b.rank) || null, ...(cls ? {hero: classBits(cls)} : {}), ...(id && !lords.has(id) ? {piece: await traitOf(id)} : {}),
            amount: b.amount.toString(), amount_usdt: usd(b.amount), expires_at: new Date(Number(b.expiresAt) * 1000).toISOString()};
        }))).sort((a, b) => b.amount_usdt - a.amount_usdt);
        const heroOpen = open.filter(l => l.kind === 'hero');
        const isHero = x => (x.piece ? x.piece.kind !== 'lord' : !lords.has(x.token_id));
        const pieceOf = async x => {
          if (x.piece || lords.has(x.token_id)) return x;
          const v = await traitOf(x.token_id);
          if (!v) return {...x, piece: {kind: 'hero'}};
          x.piece = v;
          const k = keyOf.get(x);
          if (k) db.run('UPDATE lord_market_sales SET data = ? WHERE tx = ? AND idx = ?', JSON.stringify(x), k[0], k[1]);
          return x;
        };
        const shown = {hero: 0, lord: 0}, latest = [...sales.list].reverse().filter(x => shown[isHero(x) ? 'hero' : 'lord']++ < TRADES);
        const part = hero => { const xs = sales.list.filter(x => isHero(x) === hero), d = xs.filter(x => x.at > t - 86_400_000);
          return {day: Math.round(d.reduce((a, x) => a + x.price_usdt, 0) * 100) / 100, total: Math.round(xs.reduce((a, x) => a + x.price_usdt, 0) * 100) / 100, sales_day: d.length, to_pool: Math.round(xs.reduce((a, x) => a + x.to_pool_usdt, 0) * 100) / 100}; };
        const day = sales.list.filter(s => s.at > t - 86_400_000), sum = xs => Math.round(xs.reduce((a, s) => a + s.price_usdt, 0) * 100) / 100;
        const view = {success: true, market: address, heroes, usdt, fee_bps: Number(fee), pool_share_bps: Number(share), paused,
          listings: open, bids: offers, trades: await Promise.all(latest.map(pieceOf)),
          floor_usdt: open.find(l => l.kind === 'lord')?.price_usdt ?? null, top_offer_usdt: offers.find(b => !b.hero && !b.piece)?.amount_usdt ?? null,
          hero_floor_usdt: Object.fromEntries(GRADE_KEYS.map(g => [g, heroOpen.find(l => l.grade === g)?.price_usdt ?? null])), hero_listings: heroOpen.length, by_kind: {lord: part(false), hero: part(true)}, volume_usdt: {day: sum(day), total: sum(sales.list)}, sales_day: day.length,
          to_pool_usdt: Math.round(sales.list.reduce((a, s) => a + s.to_pool_usdt, 0) * 100) / 100,
          lords: ids.length, owners: new Set(holders.map(h => h.toLowerCase())).size, by_rank: Object.fromEntries(LORD_MARKET.ranks.map(r => [r, ranks.filter(x => Number(x) === r).length])),
          staking: staked !== null, staked: staked?.size ?? 0,
          lord_list: [...lords].map(([id, l]) => ({token_id: id, rank: l.rank, holder: l.holder, staked: l.staked}))};
        kept = {at: now(), view};
        return view;
      } catch (e) {
        if (kept) { log(`lord market: ${e.message}`); return kept.view; }
        throw e;
      } finally { reading = null; }
    })();
    return reading;
  }
  async function mine(wallet) {
    if (!WALLET.test(wallet || '')) fail(400, 'wallet: a 0x address', 'The wallet is 0x and 40 hex characters, e.g. 0x1234...abcd');
    const v = await read(), w = wallet.toLowerCase();
    const listed = new Map(v.listings.filter(l => l.seller.toLowerCase() === w).map(l => [l.token_id, l]));
    const held = await call(heroes, HEROES, 'heroesOf', [wallet]).then(([ids, t]) => ids.map((id, i) => ({token_id: Number(id), ...heroBits(t[i]), k: Number(t[i].kind)})).filter(h => h.k === 0).map(({k, ...h}) => h), () => []);
    return {success: true, wallet: w, lords: v.lord_list.filter(l => l.holder === w).map(l => ({...l, listing: listed.get(l.token_id) ?? null})),
      heroes: held.map(h => ({...h, listing: listed.get(h.token_id) ?? null})), bids: v.bids.filter(b => b.bidder.toLowerCase() === w)};
  }
  const amountOf = (v, name, least = LORD_MARKET.minPrice) => {
    const s = String(v ?? '').trim();
    if (!/^\d+(\.\d{1,6})?$/.test(s) || Number(s) < least) fail(400, `${name}: at least ${least} USDT, e.g. "25" or "12.5"`, 'Send the price as text in USDT, e.g. "25" (up to 6 decimals)');
    return parseUnits(s, 18);
  };
  const daysOf = v => { const d = Number(v ?? 30); if (!LORD_MARKET.days.includes(d)) fail(400, `days: one of ${LORD_MARKET.days.join(', ')}`, 'Leave "days" out for 30, or send one of the values named'); return d; };
  const idOf = (v, name = 'token_id') => { const n = Number(v); if (!Number.isInteger(n) || n < 1) fail(400, `${name}: a number`, 'Send the token id as a whole number, e.g. 12'); return n; };
  async function allowFor(wallet, amount) {
    const [have] = await call(usdt, ERC20, 'allowance', [wallet, address]);
    const [bal] = await call(usdt, ERC20, 'balanceOf', [wallet]);
    if (bal < amount) fail(400, `this wallet holds ${usd(bal)} USDT; it needs ${usd(amount)}`, 'Top up the wallet with USDT on BNB Chain first, or offer less');
    return have >= amount ? [] : [tx(usdt, ERC20, 'approve', [address, amount], `approve ${usd(amount)} USDT`)];
  }
  async function approveLord(wallet, id) {
    const [[one], [all]] = await Promise.all([call(heroes, HEROES, 'getApproved', [id]), call(heroes, HEROES, 'isApprovedForAll', [wallet, address])]);
    return one.toLowerCase() === address.toLowerCase() || all ? [] : [tx(heroes, HEROES, 'approve', [address, id], `let the market move #${id}`)];
  }
  async function build(action, wallet, q = {}) {
    if (!WALLET.test(wallet || '')) fail(400, 'wallet: a 0x address', 'The wallet is 0x and 40 hex characters, e.g. 0x1234...abcd');
    const v = await read(), w = wallet.toLowerCase();
    if (v.paused && !['cancel-listing', 'cancel-bid', 'stake', 'unstake'].includes(action)) fail(409, 'the market is paused: only taking back works', 'Listing, buying and offers are closed for now; cancel-listing, cancel-bid, stake and unstake still work');
    const lordOf = id => v.lord_list.find(l => l.token_id === id);
    const heroAt = async id => { const [[h], [who]] = await Promise.all([call(heroes, HEROES, 'heroOf', [id]), call(heroes, HEROES, 'ownerOf', [id])]).catch(() => [[null], [null]]); return h && Number(h.kind) === 0 ? {...heroBits(h), holder: who.toLowerCase(), g: Number(h.grade), r: Number(h.role)} : null; };
    let txs;
    switch (action) {
      case 'list': {
        const id = idOf(q.token_id), l = lordOf(id), h = l ? null : await heroAt(id);
        if (!l && !h) fail(400, `#${id} is neither a hero nor a demon lord`, 'GET /api/v1/world/lords/market/WALLET lists the heroes and demon lords this wallet holds');
        if ((l ?? h).holder !== w) fail(403, `#${id} is not this wallet's`, 'Use one this wallet holds (GET /api/v1/world/lords/market/WALLET)');
        if (l?.staked) fail(409, `#${id} is staked: unstake it first (a staked lord cannot be sold)`, 'Build the unstake first: action "unstake" with "token_ids": "ID"');
        const price = amountOf(q.price_usdt, 'price_usdt', l ? LORD_MARKET.minPrice : LORD_MARKET.heroMinPrice);
        txs = [tx(address, MARKET, 'list', [id, price, daysOf(q.days)], `list ${l ? 'lord' : 'hero'} #${id}`), ...await approveLord(w, id)];
        break;
      }
      case 'stake': case 'unstake': {
        if (!v.staking) fail(409, 'staking opens with the hero contract\'s upgrade', 'Not open yet; nothing to do now');
        const ids = [...new Set(String(q.token_ids ?? q.token_id ?? '').split(',').filter(Boolean).map(x => idOf(x)))];
        if (!ids.length) fail(400, 'token_ids: the lords, e.g. "12,40"', 'Send the lords\' ids, comma-separated, as "token_ids"');
        for (const id of ids) {
          const l = lordOf(id);
          if (!l) fail(400, `#${id} is not a demon lord`, 'GET /api/v1/world/lords/market/WALLET lists the demon lords this wallet holds');
          if (l.holder !== w) fail(403, `#${id} is not this wallet's`, 'Use a lord this wallet holds (GET /api/v1/world/lords/market/WALLET)');
          if (action === 'stake' && l.staked) fail(409, `#${id} is staked already`, 'Nothing to do: it is staked');
          if (action === 'unstake' && !l.staked) fail(409, `#${id} is not staked`, 'Nothing to do: it is not staked');
        }
        txs = [tx(heroes, HEROES, action === 'stake' ? 'stakeLords' : 'unstakeLords', [ids], `${action} lord${ids.length > 1 ? 's' : ''} #${ids.join(', #')}`)];
        break;
      }
      case 'cancel-listing': { const id = idOf(q.token_id); txs = [tx(address, MARKET, 'cancelListing', [id], `take #${id} off sale`)]; break; }
      case 'buy': {
        const id = idOf(q.token_id), l = v.listings.find(x => x.token_id === id);
        if (!l) fail(404, `#${id} is not for sale`, 'GET /api/v1/world/lords/market');
        if (l.seller.toLowerCase() === w) fail(400, 'that is this wallet\'s own listing', 'To take it down use action "cancel-listing"; to buy, pick another lord (GET /api/v1/world/lords/market)');
        txs = [...await allowFor(w, BigInt(l.price)), tx(address, MARKET, 'buy', [id, BigInt(l.price)], `buy ${l.kind === 'hero' ? 'hero' : 'lord'} #${id} for ${l.price_usdt} USDT`)];
        break;
      }
      case 'buy-many': {
        let picks = v.listings.filter(l => l.seller.toLowerCase() !== w);
        if (q.token_ids) { const want = new Set(String(q.token_ids).split(',').map(x => idOf(x))); picks = picks.filter(l => want.has(l.token_id)); }
        else {
          const most = amountOf(q.max_price_usdt, 'max_price_usdt'), rank = q.rank ? Number(q.rank) : null, grade = q.grade || null, role = q.role || null;
          const kind = q.kind === 'hero' || grade || role ? 'hero' : 'lord';
          picks = picks.filter(l => l.kind === kind && BigInt(l.price) <= most && (rank == null || l.rank === rank) && (!grade || l.grade === grade) && (!role || l.role === role)).slice(0, Math.min(100, idOf(q.count ?? 1, 'count')));
        }
        if (!picks.length) fail(404, 'nothing for sale matches', 'Fewer or no filters, or a higher price cap; GET /api/v1/world/lords/market shows what is listed');
        const total = picks.reduce((a, l) => a + BigInt(l.price), 0n);
        txs = [...await allowFor(w, total), tx(address, MARKET, 'buyMany', [picks.map(l => l.token_id), picks.map(l => BigInt(l.price))], `buy ${picks.length} for ${usd(total)} USDT`)];
        break;
      }
      case 'bid': {
        const id = idOf(q.token_id), amount = amountOf(q.price_usdt, 'price_usdt');
        if (!lordOf(id) && !await heroAt(id)) fail(400, `#${id} is neither a hero nor a demon lord`, 'GET /api/v1/world/lords/market lists what is for sale');
        txs = [...await allowFor(w, amount), tx(address, MARKET, 'bid', [id, amount, daysOf(q.days)], `offer ${usd(amount)} USDT for #${id}`)];
        break;
      }
      case 'bid-many': {
        const each = amountOf(q.price_usdt, 'price_usdt'), count = idOf(q.count ?? 1, 'count'), days = daysOf(q.days), rank = q.rank ? Number(q.rank) : null;
        if (count > 100) fail(400, 'count: at most 100', 'Send "count" from 1 to 100');
        if (rank != null && !LORD_MARKET.ranks.includes(rank)) fail(400, 'rank: 5, 6, 7 or 8', 'Send one of them as "rank", or leave it out');
        txs = [...await allowFor(w, each * BigInt(count)), rank == null ? tx(address, MARKET, 'bidMany', [count, each, days], `${count} offers of ${usd(each)} USDT for any lord`)
          : tx(address, MARKET, 'bidRank', [rank, count, each, days], `${count} offers of ${usd(each)} USDT for any rank ${rank} lord`)];
        break;
      }
      case 'bid-hero': {
        const g = GRADE_KEYS.indexOf(String(q.grade ?? '')), r = q.role ? ROLE_KEYS.indexOf(String(q.role)) : 5;
        if (g < 0) fail(400, `grade: ${GRADE_KEYS.join(', ')}`, 'Send the grade by its name, e.g. "grade": "gold"');
        if (r < 0) fail(400, `role: ${ROLE_KEYS.join(', ')}, or leave it out for any role`, 'Send the role by its name, e.g. "role": "miner"');
        const each = amountOf(q.price_usdt, 'price_usdt'), count = idOf(q.count ?? 1, 'count');
        if (count > 100) fail(400, 'count: at most 100', 'Send "count" from 1 to 100');
        txs = [...await allowFor(w, each * BigInt(count)), tx(address, MARKET, 'bidHero', [g, r, count, each, daysOf(q.days)], `${count} offers of ${usd(each)} USDT for any ${GRADE_KEYS[g]} ${r === 5 ? 'hero' : ROLE_KEYS[r]}`)];
        break;
      }
      case 'accept': {
        const bidId = idOf(q.bid_id, 'bid_id'), id = idOf(q.token_id), b = v.bids.find(x => x.bid_id === bidId), l = lordOf(id), h = l ? null : await heroAt(id);
        if (!b) fail(404, `offer ${bidId} is not open`, 'It was taken or taken back; GET /api/v1/world/lords/market lists the open offers');
        if (!(l ?? h) || (l ?? h).holder !== w) fail(403, `#${id} is not this wallet's`, 'Accept with one this wallet holds (GET /api/v1/world/lords/market/WALLET)');
        if (b.token_id && b.token_id !== id) fail(400, 'that offer is for another piece', 'Accept it with the one it names');
        if (b.hero && (!h || h.grade !== b.hero.grade || (b.hero.role && h.role !== b.hero.role))) fail(400, `that offer is for a ${b.hero.grade} ${b.hero.role ?? 'hero'}`, 'Accept it with a hero of that grade (and role)');
        if (!b.token_id && !b.hero && (!l || (b.rank && b.rank !== l.rank))) fail(400, 'that offer is for a demon lord' + (b.rank ? ` of rank ${b.rank}` : ''), 'Accept it with a lord (of the rank) it names');
        txs = [...await approveLord(w, id), tx(address, MARKET, 'acceptBid', [bidId, id], `sell #${id} for ${b.amount_usdt} USDT`)];
        break;
      }
      case 'cancel-bid': {
        const ids = String(q.bid_ids ?? q.bid_id ?? '').split(',').filter(Boolean).map(x => idOf(x, 'bid_id'));
        if (!ids.length) fail(400, 'bid_id: the offer to take back (or bid_ids: several, comma-separated)', 'Your open offers, with ids, are in GET /api/v1/world/lords/market/WALLET');
        txs = [ids.length === 1 ? tx(address, MARKET, 'cancelBid', [ids[0]], `take back offer ${ids[0]}`) : tx(address, MARKET, 'cancelBids', [ids], `take back ${ids.length} offers`)];
        break;
      }
      default: fail(400, 'action: list, cancel-listing, buy, buy-many, bid, bid-many, bid-hero, accept or cancel-bid', 'Send one of the actions named, as the path\'s :action');
    }
    return {success: true, action, wallet: w, chain_id: 56, transactions: txs};
  }
  return {address, read, mine, build, live: !!address};
}

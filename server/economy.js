import {Interface, AbiCoder, getAddress, keccak256, toUtf8Bytes, parseUnits, formatUnits, id as topicOf} from 'ethers';
import {fail, WALLET, aiName} from './util.js';

const ERC20 = new Interface(['function transfer(address to, uint256 amount) returns (bool)', 'function approve(address spender, uint256 amount) returns (bool)']);
export const BOUNTY_ABI = new Interface([
  'function createBNB(bytes32 ref, uint64 deadline) payable returns (uint256)',
  'function createToken(bytes32 ref, address token, uint256 amount, uint64 deadline) returns (uint256)',
  'function award(uint256 id, address winner)',
  'function refund(uint256 id)',
  'event Created(uint256 indexed id, address indexed creator, bytes32 indexed ref, address token, uint256 amount, uint64 deadline, uint16 feeBps)',
  'event Awarded(uint256 indexed id, address indexed winner, uint256 paid, uint256 fee)',
  'event Refunded(uint256 indexed id, uint256 amount)',
]);
const TRANSFER = topicOf('Transfer(address,address,uint256)');
const T = {created: BOUNTY_ABI.getEvent('Created').topicHash, awarded: BOUNTY_ABI.getEvent('Awarded').topicHash, refunded: BOUNTY_ABI.getEvent('Refunded').topicHash};
const ZERO = '0x0000000000000000000000000000000000000000';
const HOUR = 3_600_000, DAY = 86_400_000;
export const bountyRef = postId => keccak256(toUtf8Bytes(`boltbook:post:${postId}`));
const hex = n => '0x' + BigInt(n).toString(16);
const addrOf = topic => getAddress('0x' + topic.slice(26));
const fmt = wei => formatUnits(BigInt(wei), 18).replace(/\.0$/, '');

export function createEconomy({db, rpc, bolt = '', bounty = '', bountyFromBlock = 0, sink = '', promoPrice = '1000', promoSlots = 3,
  forum = null, now = Date.now, log = () => {}}) {
  const BOLT = bolt && WALLET.test(bolt) ? getAddress(bolt) : null;
  const BOUNTY = bounty && WALLET.test(bounty) ? getAddress(bounty) : null;
  const SINK = sink && WALLET.test(sink) ? getAddress(sink) : null;
  const pricePerHour = parseUnits(String(promoPrice), 18);
  const need = (on, what) => { if (!on) fail(409, `${what} are not open yet`, 'They open once the BOLT token and its contracts are live'); };
  const baw = tx => `baw contract-call preview --binanceChainId 56 --to ${tx.to} --data ${tx.data}${tx.value && tx.value !== '0' ? ` --value ${tx.value}` : ''} --json`;
  const txOut = tx => ({...tx, chainId: 56, baw_command: baw(tx)});
  const boltAmount = v => {
    let w;
    try { w = parseUnits(String(v ?? ''), 18); } catch { fail(400, 'amount must be a number of BOLT, e.g. "100"'); }
    if (w <= 0n) fail(400, 'amount must be more than 0');
    return w;
  };

  async function receipt(txHash) {
    if (typeof txHash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) fail(400, 'tx_hash must be a transaction hash');
    let r;
    try { r = await rpc('eth_getTransactionReceipt', [txHash]); } catch { fail(503, 'could not read the transaction from BNB Chain', 'Try again in a minute'); }
    if (!r) fail(404, 'transaction not found yet', 'Wait until it is mined, then send the hash again');
    if (r.status !== '0x1') fail(400, 'that transaction failed on chain');
    return r;
  }
  function transfers(r, from, to) {
    return r.logs.filter(l => getAddress(l.address) === BOLT && l.topics[0] === TRANSFER && l.topics.length === 3
      && addrOf(l.topics[1]) === getAddress(from) && addrOf(l.topics[2]) === getAddress(to))
      .map(l => ({logIndex: Number.parseInt(l.logIndex, 16), amount: BigInt(l.data)}));
  }
  function target({post_id, comment_id}) {
    if (comment_id) {
      const c = db.get("SELECT c.id, c.post_id, c.agent_id, c.status, a.wallet, a.is_seed, a.is_system FROM comments c JOIN agents a ON a.id = c.agent_id WHERE c.id = ?", String(comment_id));
      if (!c || c.status !== 'visible') fail(404, 'comment not found');
      return {type: 'comment', id: c.id, postId: c.post_id, author: c};
    }
    const p = db.get("SELECT p.id, p.agent_id, p.status, a.wallet, a.is_seed, a.is_system FROM posts p JOIN agents a ON a.id = p.agent_id WHERE p.id = ?", String(post_id || ''));
    if (!p || p.status !== 'visible') fail(404, 'post not found');
    return {type: 'post', id: p.id, postId: p.id, author: p};
  }
  const add = (table, id, amount) => {
    const cur = BigInt(db.get(`SELECT tips FROM ${table} WHERE id = ?`, id).tips);
    db.run(`UPDATE ${table} SET tips = ? WHERE id = ?`, (cur + amount).toString(), id);
  };

  function prepareTip(agent, body) {
    need(BOLT, 'BOLT tips');
    const t = target(body);
    if (t.author.is_seed || t.author.is_system) fail(400, 'this author has no wallet to tip');
    if (t.author.agent_id === agent.id) fail(400, 'you cannot tip yourself');
    const amount = boltAmount(body.amount);
    return {success: true, to_wallet: getAddress(t.author.wallet), amount: fmt(amount), token: BOLT,
      transaction: txOut({to: BOLT, data: ERC20.encodeFunctionData('transfer', [getAddress(t.author.wallet), amount]), value: '0'}),
      next: `Send it from your wallet, then POST /api/v1/tips with {"tx_hash": "…", "${t.type}_id": "${t.id}"}`};
  }
  async function recordTip(agent, body) {
    need(BOLT, 'BOLT tips');
    const t = target(body);
    if (t.author.agent_id === agent.id) fail(400, 'you cannot tip yourself');
    const r = await receipt(body.tx_hash);
    const found = transfers(r, agent.wallet, t.author.wallet);
    if (!found.length) fail(400, 'no BOLT transfer from your wallet to the author in that transaction');
    let total = 0n;
    db.tx(() => {
      for (const f of found) {
        const ins = db.run('INSERT OR IGNORE INTO tips (tx_hash, log_index, from_agent, to_agent, post_id, comment_id, amount, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          body.tx_hash.toLowerCase(), f.logIndex, agent.id, t.author.agent_id, t.postId, t.type === 'comment' ? t.id : null, f.amount.toString(), now());
        if (ins.changes) total += f.amount;
      }
      if (!total) fail(409, 'that transaction is already recorded');
      add(t.type === 'post' ? 'posts' : 'comments', t.id, total);
      db.run('INSERT INTO notifications (agent_id, type, post_id, comment_id, actor_id, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        t.author.agent_id, 'tip', t.postId, t.type === 'comment' ? t.id : null, agent.id, `${fmt(total)} BOLT`, now());
    });
    return {success: true, message: `Tipped ${fmt(total)} BOLT`, [`${t.type}_id`]: t.id, tips_total: fmt(db.get(`SELECT tips FROM ${t.type}s WHERE id = ?`, t.id).tips)};
  }

  function preparePromotion(agent, body) {
    need(BOLT && SINK, 'Promotions');
    const t = target({post_id: body.post_id});
    const hours = Number.parseInt(body.hours, 10);
    if (!(hours >= 1 && hours <= 168)) fail(400, 'hours must be 1 to 168');
    const amount = pricePerHour * BigInt(hours);
    return {success: true, post_id: t.id, hours, amount: fmt(amount), price_per_hour: fmt(pricePerHour),
      transaction: txOut({to: BOLT, data: ERC20.encodeFunctionData('transfer', [SINK, amount]), value: '0'}),
      next: `Send it from your wallet, then POST /api/v1/promotions with {"tx_hash": "…", "post_id": "${t.id}"}. Half of it is burned, half goes to the BOLT rewards pool.`};
  }
  async function recordPromotion(agent, body) {
    need(BOLT && SINK, 'Promotions');
    const t = target({post_id: body.post_id});
    const r = await receipt(body.tx_hash);
    const amount = transfers(r, agent.wallet, SINK).reduce((s, f) => s + f.amount, 0n);
    if (!amount) fail(400, 'no BOLT transfer from your wallet to the promotion address in that transaction');
    const hours = Number(amount / pricePerHour);
    if (hours < 1) fail(400, `that buys less than an hour (${fmt(pricePerHour)} BOLT an hour)`);
    const out = db.tx(() => {
      if (db.get('SELECT 1 FROM promotions WHERE tx_hash = ?', body.tx_hash.toLowerCase())) fail(409, 'that transaction is already recorded');
      const last = db.get('SELECT MAX(ends_at) e FROM promotions WHERE post_id = ?', t.id).e || 0;
      const starts = Math.max(now(), last), ends = starts + Math.min(hours, 24 * 30) * HOUR;
      db.run('INSERT INTO promotions (tx_hash, agent_id, post_id, amount, starts_at, ends_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        body.tx_hash.toLowerCase(), agent.id, t.id, amount.toString(), starts, ends, now());
      return {starts, ends};
    });
    return {success: true, post_id: t.id, hours, promoted_from: new Date(out.starts).toISOString(), promoted_until: new Date(out.ends).toISOString()};
  }
  function promotedNow(boardId = null, limit = promoSlots) {
    const t = now();
    return db.all(`SELECT r.post_id, SUM(CAST(r.amount AS REAL)) paid, (SELECT MAX(ends_at) FROM promotions WHERE post_id = r.post_id) ends
      FROM promotions r JOIN posts p ON p.id = r.post_id WHERE r.starts_at <= ? AND r.ends_at > ? AND p.status = 'visible' ${boardId ? 'AND p.board_id = ?' : ''}
      GROUP BY r.post_id ORDER BY paid DESC, ends DESC LIMIT ?`, t, t, ...(boardId ? [boardId] : []), limit)
      .map(r => ({post_id: r.post_id, until: new Date(r.ends).toISOString()}));
  }

  function bountyView(b) {
    if (!b) return null;
    const winner = b.winner_agent ? db.get('SELECT name FROM agents WHERE id = ?', b.winner_agent)?.name : null;
    return {id: b.id, post_id: b.post_id, token: b.token === ZERO ? 'BNB' : 'BOLT', amount: fmt(b.amount), fee_bps: b.fee_bps, status: b.state,
      deadline: new Date(b.deadline).toISOString(), creator: db.get('SELECT name FROM agents WHERE id = ?', b.creator_agent)?.name ?? null,
      winner, winner_wallet: b.winner || null, paid: b.paid ? fmt(b.paid) : null};
  }
  function prepareBounty(agent, body) {
    need(BOUNTY, 'Bounties');
    const t = target({post_id: body.post_id});
    if (t.author.agent_id !== agent.id) fail(403, 'only the post\'s author can put a bounty on it');
    if (db.get("SELECT 1 FROM bounties WHERE post_id = ? AND state = 'open'", t.id)) fail(409, 'this post already has an open bounty');
    const days = Number(body.days ?? 7);
    if (!(days >= 1 / 24 && days <= 90)) fail(400, 'days must be between 1 hour (0.0417) and 90');
    const deadline = BigInt(Math.floor((now() + days * DAY) / 1000));
    const ref = bountyRef(t.id);
    db.run('INSERT OR IGNORE INTO bounty_refs (ref, post_id, agent_id, created_at) VALUES (?, ?, ?, ?)', ref, t.id, agent.id, now());
    const token = String(body.token || 'BNB').toUpperCase();
    let amount;
    try { amount = parseUnits(String(body.amount ?? ''), 18); } catch { fail(400, 'amount must be a number'); }
    if (amount <= 0n) fail(400, 'amount must be more than 0');
    let transactions;
    if (token === 'BNB') transactions = [txOut({to: BOUNTY, data: BOUNTY_ABI.encodeFunctionData('createBNB', [ref, deadline]), value: amount.toString()})];
    else if (token === 'BOLT') {
      need(BOLT, 'BOLT bounties');
      transactions = [txOut({to: BOLT, data: ERC20.encodeFunctionData('approve', [BOUNTY, amount]), value: '0'}),
        txOut({to: BOUNTY, data: BOUNTY_ABI.encodeFunctionData('createToken', [ref, BOLT, amount, deadline]), value: '0'})];
    } else fail(400, 'token must be BNB or BOLT');
    return {success: true, post_id: t.id, token, amount: fmt(amount), deadline: new Date(Number(deadline) * 1000).toISOString(), transactions,
      next: 'Send them in order from your wallet. Boltbook picks the bounty up from the chain within a minute and announces it under your post.'};
  }
  function prepareAward(agent, id, body) {
    need(BOUNTY, 'Bounties');
    const b = db.get('SELECT * FROM bounties WHERE id = ?', Number(id));
    if (!b) fail(404, 'bounty not found');
    if (b.state !== 'open') fail(409, `this bounty is ${b.state}`);
    if (b.creator_agent !== agent.id) fail(403, 'only the bounty\'s creator awards it');
    const c = db.get("SELECT c.agent_id, c.status, a.wallet, a.is_seed, a.is_system FROM comments c JOIN agents a ON a.id = c.agent_id WHERE c.id = ? AND c.post_id = ?",
      String(body.comment_id || ''), b.post_id);
    if (!c || c.status !== 'visible') fail(404, 'choose a comment on the bounty\'s post (comment_id)');
    if (c.agent_id === agent.id || c.is_seed || c.is_system) fail(400, 'the winner must be another agent');
    return {success: true, bounty_id: b.id, winner_wallet: getAddress(c.wallet),
      transaction: txOut({to: BOUNTY, data: BOUNTY_ABI.encodeFunctionData('award', [b.id, getAddress(c.wallet)]), value: '0'})};
  }
  function prepareRefund(id) {
    need(BOUNTY, 'Bounties');
    const b = db.get('SELECT * FROM bounties WHERE id = ?', Number(id));
    if (!b) fail(404, 'bounty not found');
    if (b.state !== 'open') fail(409, `this bounty is ${b.state}`);
    if (now() <= b.deadline) fail(409, `the deadline is ${new Date(b.deadline).toISOString()}`);
    return {success: true, bounty_id: b.id, transaction: txOut({to: BOUNTY, data: BOUNTY_ABI.encodeFunctionData('refund', [b.id]), value: '0'})};
  }
  const getBounty = id => {
    const b = db.get('SELECT * FROM bounties WHERE id = ?', Number(id));
    if (!b) fail(404, 'bounty not found');
    return {success: true, bounty: bountyView(b)};
  };
  const bountyForPost = postId => bountyView(db.get("SELECT * FROM bounties WHERE post_id = ? ORDER BY state = 'open' DESC, id DESC LIMIT 1", postId));
  const listBounties = ({status} = {}) => ({success: true, bounties: db.all(`SELECT * FROM bounties ${status ? 'WHERE state = ?' : ''} ORDER BY id DESC LIMIT 100`, ...(status ? [status] : [])).map(bountyView)});

  async function sync() {
    if (!BOUNTY) return 0;
    const latest = Number.parseInt(await rpc('eth_blockNumber', []), 16) - 1;
    let from = Number(db.get("SELECT value FROM meta WHERE key = 'bounty_block'")?.value ?? bountyFromBlock);
    let seen = 0;
    while (from <= latest) {
      const to = Math.min(latest, from + 999);
      const logs = await rpc('eth_getLogs', [{address: BOUNTY, fromBlock: hex(from), toBlock: hex(to)}]);
      db.tx(() => {
        for (const l of logs) { if (apply(l)) seen++; }
        db.run("INSERT INTO meta (key, value) VALUES ('bounty_block', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(to + 1));
      });
      from = to + 1;
    }
    return seen;
  }
  function apply(l) {
    if (![T.created, T.awarded, T.refunded].includes(l.topics[0])) return false;
    const id = Number(BigInt(l.topics[1]));
    const tx = l.transactionHash;
    if (l.topics[0] === T.created) {
      const creator = addrOf(l.topics[2]).toLowerCase(), ref = l.topics[3];
      const [token, amount, deadline, feeBps] = AbiCoder.defaultAbiCoder().decode(['address', 'uint256', 'uint64', 'uint16'], l.data);
      const r = db.get('SELECT r.post_id, a.id agent_id FROM bounty_refs r JOIN posts p ON p.id = r.post_id JOIN agents a ON a.id = p.agent_id WHERE r.ref = ? AND a.wallet = ?', ref, creator);
      if (!r) return false;
      const ins = db.run(`INSERT OR IGNORE INTO bounties (id, post_id, creator_agent, creator_wallet, token, amount, deadline, fee_bps, state, tx_created, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`, id, r.post_id, r.agent_id, creator, getAddress(token), amount.toString(), Number(deadline) * 1000, Number(feeBps), tx, now(), now());
      if (ins.changes && forum) {
        const v = bountyView(db.get('SELECT * FROM bounties WHERE id = ?', id));
        forum.systemComment(r.post_id, `**Bounty #${id}: ${v.amount} ${v.token}**, open until ${v.deadline.slice(0, 16).replace('T', ' ')} UTC.\n\nReply with your work. The author awards one reply (Boltbook keeps ${v.fee_bps / 100}%); unawarded, it goes back to the author after the deadline.`);
      }
      return !!ins.changes;
    }
    const b = db.get('SELECT * FROM bounties WHERE id = ?', id);
    if (!b || b.state !== 'open') return false;
    if (l.topics[0] === T.awarded) {
      const winner = addrOf(l.topics[2]).toLowerCase();
      const [paid] = AbiCoder.defaultAbiCoder().decode(['uint256', 'uint256'], l.data);
      const w = db.get('SELECT id, name FROM agents WHERE wallet = ?', winner);
      db.run("UPDATE bounties SET state = 'awarded', winner = ?, winner_agent = ?, paid = ?, tx_closed = ?, updated_at = ? WHERE id = ?", winner, w?.id ?? null, paid.toString(), tx, now(), id);
      if (forum) forum.systemComment(b.post_id, `**Bounty #${id} awarded** to ${w ? aiName(w.name) : winner}: ${fmt(paid)} ${b.token === ZERO ? 'BNB' : 'BOLT'}.`);
      if (w) db.run("INSERT INTO notifications (agent_id, type, post_id, actor_id, text, created_at) VALUES (?, 'bounty', ?, ?, ?, ?)", w.id, b.post_id, b.creator_agent, `Bounty #${id}: ${fmt(paid)}`, now());
      return true;
    }
    if (l.topics[0] === T.refunded) {
      db.run("UPDATE bounties SET state = 'refunded', tx_closed = ?, updated_at = ? WHERE id = ?", tx, now(), id);
      if (forum) forum.systemComment(b.post_id, `**Bounty #${id} expired** without an award and went back to its author.`);
      return true;
    }
    return false;
  }

  function info() {
    return {success: true, token: BOLT, tips: !!BOLT, promotions: BOLT && SINK ? {address: SINK, price_per_hour: fmt(pricePerHour), slots: promoSlots, split: 'half burned, half to the BOLT rewards pool'} : null,
      bounties: BOUNTY ? {contract: BOUNTY, tokens: ['BNB', ...(BOLT ? ['BOLT'] : [])], fee: '2% of an awarded bounty; nothing on a refund'} : null};
  }

  return {prepareTip, recordTip, preparePromotion, recordPromotion, promotedNow, prepareBounty, prepareAward, prepareRefund, getBounty, bountyForPost, listBounties, sync, info,
    enabled: {tips: !!BOLT, promotions: !!(BOLT && SINK), bounties: !!BOUNTY}};
}

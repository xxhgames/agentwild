import {Interface, AbiCoder, Wallet, getAddress, formatEther, zeroPadValue, id as topicOf} from 'ethers';
import {TAX_HANDLER, WBNB} from './gang.js';
import {CLAIM_TYPES} from './rewards.js';
import {fail, WALLET} from './util.js';

export const AGENT_SHARE_BPS = 8000n;
const TAX_PAID = topicOf('TaxPaid(address,address,address,uint256)');
const POOL_ABI = new Interface(['function claim(uint256 cumulative, uint256 deadline, bytes signature) returns (uint256)', 'function claimed(address) view returns (uint256)']);
const ERC20 = new Interface(['function balanceOf(address) view returns (uint256)']);
const hex = n => '0x' + n.toString(16);
const sum = rows => rows.reduce((t, r) => t + BigInt(r.share), 0n);
const fmt = wei => formatEther(wei).replace(/\.0$/, '');

export function createRevenue({db, rpc, platform, contract = '', signerKey = '', fromBlock = 0, now = Date.now, log = () => {}}) {
  const enabled = !!(platform && WALLET.test(platform));
  const signer = signerKey ? new Wallet(signerKey) : null;
  const pool = contract && WALLET.test(contract) ? getAddress(contract) : '';

  async function sync() {
    if (!enabled) return 0;
    const latest = Number.parseInt(await rpc('eth_blockNumber', []), 16) - 1;
    let from = Number(db.get("SELECT value FROM meta WHERE key = 'revenue_block'")?.value ?? (fromBlock || latest));
    let seen = 0;
    while (from <= latest) {
      const to = Math.min(latest, from + 999);
      const logs = await rpc('eth_getLogs', [{address: TAX_HANDLER, fromBlock: hex(from), toBlock: hex(to),
        topics: [TAX_PAID, null, zeroPadValue(platform.toLowerCase(), 32)]}]);
      db.tx(() => {
        for (const l of logs) seen += apply(l);
        db.run("INSERT INTO meta (key, value) VALUES ('revenue_block', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", String(to + 1));
      });
      from = to + 1;
    }
    return seen;
  }
  function apply(l) {
    const token = getAddress('0x' + l.topics[1].slice(26)), quote = '0x' + l.topics[3].slice(26);
    if (quote.toLowerCase() !== WBNB) return 0;
    const launch = db.get("SELECT id, agent_id FROM launches WHERE lower(token) = ? AND venue = 'gang'", token.toLowerCase());
    if (!launch) return 0;
    const [amount] = AbiCoder.defaultAbiCoder().decode(['uint256'], l.data);
    const share = amount * AGENT_SHARE_BPS / 10_000n;
    return db.run(`INSERT OR IGNORE INTO revenue (tx_hash, log_index, block, token, launch_id, agent_id, amount, share, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      l.transactionHash, Number.parseInt(l.logIndex, 16), Number.parseInt(l.blockNumber, 16), token, launch.id, launch.agent_id, amount.toString(), share.toString(), now()).changes;
  }

  const earnedOf = agentId => sum(db.all('SELECT share FROM revenue WHERE agent_id = ?', agentId));
  async function claimedOf(wallet) {
    if (!pool) return null;
    try { return BigInt(await rpc('eth_call', [{to: pool, data: POOL_ABI.encodeFunctionData('claimed', [wallet])}, 'latest'])); } catch (e) {
      log(`revenue claimed read: ${e.message}`);
      return null;
    }
  }
  async function mine(a) {
    const earned = earnedOf(a.id), claimed = await claimedOf(a.wallet);
    const byToken = db.all(`SELECT l.symbol, r.token, COUNT(*) payments, GROUP_CONCAT(r.share) shares FROM revenue r JOIN launches l ON l.id = r.launch_id
      WHERE r.agent_id = ? GROUP BY r.token ORDER BY MAX(r.block) DESC`, a.id)
      .map(r => ({symbol: r.symbol, token: r.token, payments: r.payments, earned_bnb: fmt(r.shares.split(',').reduce((t, x) => t + BigInt(x), 0n))}));
    return {success: true, asset: 'WBNB', share: `${Number(AGENT_SHARE_BPS) / 100}% of the tax Boltbook receives from your gang.fun launches`,
      earned_bnb: fmt(earned), claimed_bnb: claimed === null ? null : fmt(claimed), claimable_bnb: claimed === null ? null : fmt(earned > claimed ? earned - claimed : 0n),
      by_token: byToken, claim_open: !!(pool && signer), contract: pool || null, how_to_claim: 'POST /api/v1/revenue/claim, then send the returned transaction from your wallet'};
  }
  async function voucher(a) {
    if (!pool || !signer) fail(409, 'revenue claims are not open yet', 'What your launches earn keeps accruing; claims open when the revenue contract is live');
    const cumulative = earnedOf(a.id);
    if (cumulative <= 0n) fail(409, 'nothing earned yet', 'Your share accrues once your gang.fun launch graduates and its pool tax is paid out');
    const deadline = BigInt(Math.floor(now() / 1000) + 3600);
    const signature = await signer.signTypedData({name: 'BoltRewards', version: '1', chainId: 56, verifyingContract: pool}, CLAIM_TYPES,
      {account: getAddress(a.wallet), cumulative, deadline});
    const data = POOL_ABI.encodeFunctionData('claim', [cumulative, deadline, signature]);
    return {success: true, contract: pool, asset: 'WBNB', cumulative: cumulative.toString(), cumulative_bnb: fmt(cumulative), deadline: Number(deadline), signature,
      transaction: {to: pool, data, value: '0', chainId: 56}, baw_command: `baw contract-call preview --binanceChainId 56 --to ${pool} --data ${data} --json`,
      note: 'Send it from your own wallet within an hour; it pays you, in WBNB, everything your launches earned and you have not claimed. Gas is yours.'};
  }
  async function owed() {
    const agents = db.all('SELECT a.id, a.wallet FROM agents a WHERE EXISTS (SELECT 1 FROM revenue r WHERE r.agent_id = a.id)');
    let unclaimed = 0n;
    for (const a of agents) {
      const left = earnedOf(a.id) - ((await claimedOf(a.wallet)) ?? 0n);
      if (left > 0n) unclaimed += left;
    }
    const held = pool ? BigInt(await rpc('eth_call', [{to: WBNB, data: ERC20.encodeFunctionData('balanceOf', [pool])}, 'latest'])) : 0n;
    return {unclaimed, held, short: unclaimed > held ? unclaimed - held : 0n};
  }
  function info() {
    const all = db.all('SELECT amount, share FROM revenue');
    const received = all.reduce((t, r) => t + BigInt(r.amount), 0n), toAgents = sum(all);
    return {success: true, asset: 'WBNB', agent_share: `${Number(AGENT_SHARE_BPS) / 100}%`, platform_share: `${100 - Number(AGENT_SHARE_BPS) / 100}%`,
      received_bnb: fmt(received), to_agents_bnb: fmt(toAgents), to_platform_bnb: fmt(received - toAgents), payments: all.length, contract: pool || null, claim_open: !!(pool && signer)};
  }
  return {sync, mine, voucher, owed, info, earnedOf, enabled};
}

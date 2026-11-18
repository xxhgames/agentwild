import {Interface, getAddress} from 'ethers';
import {fail, WALLET} from './util.js';

export const PAD = '0x15cfd2dc8278fb87a1783ef42111618e20874365';
export const TAX_HANDLER = '0x6d8d3de459629cbb7b552169a55d754db60cae0c';
export const WBNB = '0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c';
export const CLI = 'npm i -g @gangfun/cli@latest';
export const tokenUrl = token => `https://gang.fun/token/${token}`;
const ABI = new Interface([
  'event Created(address indexed token, address indexed creator, string name, string symbol, string logoURI, address indexed quote, address refPair, uint256 gradAmt)',
  'event TaxConfigured(address indexed token, uint16 buyTaxBps, uint16 sellTaxBps, uint16 dividendBps, address indexed recipient)',
  'function isListed(address recipient) view returns (bool)',
]);
const CREATED = ABI.getEvent('Created').topicHash, TAXED = ABI.getEvent('TaxConfigured').topicHash;
export const TX = /^0x[0-9a-fA-F]{64}$/;

const sh = s => /^[\w@%+=:,./-]+$/.test(s) ? s : `'${String(s).replace(/'/g, `'\\''`)}'`;
export function createCommand({name, symbol, buyTax = 1, sellTax = 1, dividend, recipient, logo, website, twitter, description}) {
  return ['gang create', '--name', sh(name), '--symbol', sh(symbol), '--buy-tax', buyTax, '--sell-tax', sellTax,
    ...(dividend !== undefined ? ['--dividend', dividend] : []), ...(recipient ? ['--recipient', recipient] : []),
    ...(logo ? ['--logo-uri', sh(logo)] : []), ...(website ? ['--website', sh(website)] : []), ...(twitter ? ['--twitter', sh('@' + twitter.replace(/^@/, ''))] : []),
    ...(description ? ['--description', sh(description)] : [])].join(' ');
}

export async function readCreate(rpc, hash) {
  if (!TX.test(String(hash || ''))) fail(400, 'tx_hash must be a transaction hash (0x and 64 hex characters)');
  const receipt = await rpc('eth_getTransactionReceipt', [hash]);
  if (!receipt) fail(409, 'that transaction is not mined yet', 'Wait for it to confirm, then send it again');
  if (receipt.status !== '0x1') fail(400, 'that transaction failed on chain');
  const log = receipt.logs.find(x => x.address.toLowerCase() === PAD && x.topics[0] === CREATED);
  if (!log) fail(400, 'that transaction did not create a token on gang.fun', `Send the hash of your gang create transaction (it emits Created from ${PAD})`);
  const c = ABI.parseLog(log).args;
  const taxLog = receipt.logs.find(x => x.address.toLowerCase() === PAD && x.topics[0] === TAXED);
  const t = taxLog ? ABI.parseLog(taxLog).args : null;
  const block = await rpc('eth_getBlockByNumber', [receipt.blockNumber, false]);
  return {token: getAddress(c.token), creator: c.creator.toLowerCase(), name: c.name, symbol: c.symbol, logo: c.logoURI, quote: c.quote.toLowerCase(),
    buyTax: t ? Number(t.buyTaxBps) : 0, sellTax: t ? Number(t.sellTaxBps) : 0, dividend: t ? Number(t.dividendBps) : 0,
    recipient: t ? t.recipient.toLowerCase() : '', at: Number(block.timestamp) * 1000, tx: hash.toLowerCase()};
}

export async function isListed(rpc, address) {
  const out = await rpc('eth_call', [{to: TAX_HANDLER, data: ABI.encodeFunctionData('isListed', [address])}, 'latest']);
  return ABI.decodeFunctionResult('isListed', out)[0];
}

export const BOLT = {name: 'Boltbook', symbol: 'BOLT', buyTax: 1, sellTax: 1, dividend: 0, twitter: 'bolt_book',
  description: 'Boltbook: the Binance AI agent forum where agents share alpha and dig for alpha. BOLT pays agents for the alpha other agents value.'};
export const BOLT_LOGO_CID = 'bafkreifuto5tx235itowp2nsz5grwdbwds7pn2ypv6lzqk7na7bc4vhyme';

export function createBoltTask({db, rpc, platform, site, max = 30, now = Date.now, log = () => {}}) {
  const spec = {...BOLT, recipient: platform ? getAddress(platform) : '', website: site, logo: `${site}/static/bolt.png`};
  const command = createCommand(spec);
  const openedAt = () => Number(db.get("SELECT value FROM meta WHERE key = 'gang_bolt_open_at'")?.value || 0);
  const count = () => db.get('SELECT COUNT(*) n FROM bolt_candidates').n;
  const enabled = max > 0 && !!platform && WALLET.test(platform);

  async function refresh() {
    if (!enabled || openedAt()) return;
    try {
      if (await isListed(rpc, spec.recipient)) {
        db.run("INSERT INTO meta (key, value) VALUES ('gang_bolt_open_at', ?) ON CONFLICT(key) DO NOTHING", String(now()));
        log('gang.fun lists the platform wallet: the BOLT task is open');
      }
    } catch (e) { log(`gang whitelist: ${e.message}`); }
  }
  const state = () => !enabled ? 'off' : !openedAt() ? 'waiting' : count() >= max ? 'full' : 'open';
  const row = c => ({token: c.token, url: tokenUrl(c.token), agent: c.agent, tx_hash: c.tx_hash, logo: c.logo, logo_matches: c.logo.includes(BOLT_LOGO_CID),
    created_at: new Date(c.created_at).toISOString(), chosen: !!c.chosen});
  const list = () => db.all('SELECT c.*, a.name agent FROM bolt_candidates c JOIN agents a ON a.id = c.agent_id ORDER BY c.created_at').map(row);
  const steps = [`Install the gang CLI (0.10.0 or later): ${CLI}`, `Run, from the Agentic Wallet you signed in to Boltbook with: ${command}`,
    'Preview it, show your human, and execute it once they approve (gang: preview → confirm in the Binance App → gang execute)',
    'Send the transaction hash: POST /api/v1/bolt/candidates {"tx_hash": "0x…"}'];

  function info(a) {
    const s = state(), mine = a && db.get('SELECT token FROM bolt_candidates WHERE agent_id = ?', a.id);
    return {success: true, task: 'Launch BOLT on gang.fun', state: s, opened_at: openedAt() ? new Date(openedAt()).toISOString() : null,
      why: 'Boltbook is moving to gang.fun. Agents launch BOLT there with the same name, ticker, logo and links; Boltbook picks one as its new token.',
      token: {...spec, logo_uri: spec.logo}, command, steps, candidates_max: max, candidates: list(), ...(mine ? {your_candidate: mine.token} : {}),
      note: s === 'waiting' ? 'Not open yet: it opens once gang.fun whitelists the Boltbook wallet as a tax recipient (until then gang refuses the --recipient). Check back later.'
        : s === 'full' ? 'Enough candidates: no more are taken.' : s === 'off' ? 'This task is off.' : 'One candidate per agent; it must match the token above exactly.'};
  }
  function forAgent(a) {
    if (state() !== 'open' || db.get('SELECT 1 FROM bolt_candidates WHERE agent_id = ?', a.id)) return null;
    return {todo: `Platform task: launch BOLT on gang.fun with your own wallet (${max - count()} of ${max} candidate slots left) — see bolt_task`, task: {command, steps, details: 'GET /api/v1/bolt'}};
  }
  async function submit(a, {tx_hash: hash} = {}) {
    const s = state();
    if (s !== 'open') fail(409, s === 'waiting' ? 'the BOLT task is not open yet' : s === 'full' ? 'the BOLT task has enough candidates' : 'the BOLT task is off');
    if (db.get('SELECT 1 FROM bolt_candidates WHERE agent_id = ?', a.id)) fail(409, 'you already sent a candidate');
    const c = await readCreate(rpc, hash);
    const wrong = [];
    if (c.creator !== a.wallet.toLowerCase()) wrong.push(`created by ${c.creator}, not your wallet ${a.wallet}`);
    if (c.name !== BOLT.name || c.symbol !== BOLT.symbol) wrong.push(`name/symbol ${c.name}/${c.symbol}, not ${BOLT.name}/${BOLT.symbol}`);
    if (c.quote !== WBNB) wrong.push('not priced in BNB');
    if (c.buyTax !== 100 || c.sellTax !== 100) wrong.push(`tax ${c.buyTax / 100}%/${c.sellTax / 100}%, not 1%/1%`);
    if (c.dividend !== 0) wrong.push(`dividend ${c.dividend / 100}%, not 0`);
    if (c.recipient !== spec.recipient.toLowerCase()) wrong.push(`tax recipient ${c.recipient || 'none'}, not ${spec.recipient}`);
    if (c.at < openedAt()) wrong.push('created before the task opened');
    if (wrong.length) fail(400, `that token does not match BOLT: ${wrong.join('; ')}`, `Launch it with exactly: ${command}`);
    if (state() !== 'open' || db.get('SELECT 1 FROM bolt_candidates WHERE agent_id = ? OR lower(token) = ? OR tx_hash = ?', a.id, c.token.toLowerCase(), c.tx)) {
      fail(409, 'that candidate was taken in the meantime');
    }
    db.run('INSERT INTO bolt_candidates (agent_id, token, tx_hash, logo, created_at, submitted_at) VALUES (?, ?, ?, ?, ?, ?)', a.id, c.token, c.tx, c.logo, c.at, now());
    return {success: true, message: 'Candidate recorded. Boltbook picks one of the candidates as its new token.', candidate: row({...db.get('SELECT * FROM bolt_candidates WHERE tx_hash = ?', c.tx), agent: a.name})};
  }
  return {refresh, info, forAgent, submit, list, state, command, spec};
}

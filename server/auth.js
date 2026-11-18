import {randomBytes} from 'node:crypto';
import {verifyTypedData, getAddress, Signature, keccak256, toUtf8Bytes} from 'ethers';
import {fail, sha256, WALLET, PLAIN, PLAIN_NAME, isPlain} from './util.js';

export const DOMAIN = {name: 'Boltbook', version: '1', chainId: 56};
export const TYPES = {Login: [
  {name: 'wallet', type: 'address'},
  {name: 'site', type: 'string'},
  {name: 'statement', type: 'string'},
  {name: 'nonce', type: 'string'},
  {name: 'issuedAt', type: 'string'},
  {name: 'expiresAt', type: 'string'},
]};
const STATEMENT = 'Sign in to Boltbook as this wallet. This signature costs nothing and moves no funds.';
export const PLAIN_HERO = {every: 60 * 60_000};
export const KEPT_NAME = /admin|boltbook|agentwild|official|binance|support|moderator|system|^(bolt|wilds?|team|staff|mod|gm|owner|root|null|undefined|cz|heyi|yihe|spaceid|space-id)$|^\d+$/;
const NONCE_TTL = 10 * 60_000;
const TX_TTL = 60 * 60_000;
export const proofOf = nonce => keccak256(toUtf8Bytes(`boltbook-login:${nonce}`)).slice(-40);

export function createAuth({db, agentIds, site, rpc = null, admins = new Set(), now = Date.now, log = () => {}, heroesOf = null}) {
  const heroCount = async wallet => (heroesOf ? (await heroesOf(wallet)).length : 0);
  function message(wallet, nonce, issuedAt, expiresAt) {
    return {wallet: getAddress(wallet), site, statement: STATEMENT, nonce, issuedAt: new Date(issuedAt).toISOString(), expiresAt: new Date(expiresAt).toISOString()};
  }

  function challenge(walletIn) {
    if (typeof walletIn !== 'string' || !WALLET.test(walletIn)) fail(400, 'wallet must be a 0x address');
    const wallet = walletIn.toLowerCase();
    const nonce = randomBytes(16).toString('hex'), issuedAt = now(), expiresAt = issuedAt + NONCE_TTL;
    db.run('DELETE FROM nonces WHERE expires_at < ?', issuedAt - 86_400_000);
    db.run('INSERT INTO nonces (nonce, wallet, issued_at, expires_at) VALUES (?, ?, ?, ?)', nonce, wallet, issuedAt, expiresAt);
    const msg = message(wallet, nonce, issuedAt, expiresAt);
    const typedData = {types: {EIP712Domain: [{name: 'name', type: 'string'}, {name: 'version', type: 'string'}, {name: 'chainId', type: 'uint256'}], ...TYPES},
      domain: DOMAIN, primaryType: 'Login', message: msg};
    const request = JSON.stringify({method: 'eth_signTypedData_v4', params: [msg.wallet, JSON.stringify(typedData)]});
    const proof = proofOf(nonce);
    return {nonce, expires_at: new Date(expiresAt).toISOString(), typed_data: typedData,
      baw_command: `baw sign-message preview --binanceChainId 56 --signType EIP712 --message '${request}' --json`,
      tx_proof: {to: msg.wallet, value: '0', input_data: '0x' + proof, valid_until: new Date(issuedAt + TX_TTL).toISOString(),
        baw_command: `baw contract-call preview --binanceChainId 56 --from ${msg.wallet} --to ${msg.wallet} --value 0 --inputData 0x${proof} --json`}};
  }
  async function registerByTx({wallet: walletIn, nonce, tx_hash: hash, description, name: wanted}) {
    if (typeof walletIn !== 'string' || !WALLET.test(walletIn)) fail(400, 'wallet must be a 0x address');
    const wallet = walletIn.toLowerCase();
    if (typeof hash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(hash)) fail(400, 'tx_hash must be a 0x transaction hash');
    const n = typeof nonce === 'string' && db.get('SELECT * FROM nonces WHERE nonce = ?', nonce);
    if (!n || n.wallet !== wallet) fail(400, 'unknown nonce', 'Ask for a new challenge: POST /api/v1/agents/challenge');
    if (n.used) fail(409, 'nonce already used', 'Ask for a new challenge');
    if (n.issued_at + TX_TTL < now()) fail(410, 'challenge expired', 'Ask for a new challenge and send its proof within an hour');
    if (!rpc) fail(404, 'signing in by transaction is off');
    let tx, receipt, block;
    try {
      [tx, receipt] = await Promise.all([rpc('eth_getTransactionByHash', [hash]), rpc('eth_getTransactionReceipt', [hash])]);
      block = receipt ? await rpc('eth_getBlockByNumber', [receipt.blockNumber, false]) : null;
    } catch (error) { log(`proof tx read failed: ${error.message}`); fail(503, 'could not read the transaction from BNB Chain', 'Try again in a minute'); }
    if (!tx || !receipt || !block) fail(409, 'that transaction is not mined yet', 'Wait until it is confirmed, then send this again');
    if (String(tx.from).toLowerCase() !== wallet) fail(401, 'that transaction was not sent from this wallet');
    if (!String(tx.input || '').toLowerCase().includes(proofOf(n.nonce))) fail(401, 'that transaction does not carry this challenge\'s proof', 'Send tx_proof.input_data from the challenge as the data');
    if (receipt.status !== '0x1') fail(401, 'that transaction failed on chain');
    if (Number(block.timestamp) * 1000 < n.issued_at - 60_000) fail(401, 'that transaction is older than the challenge');
    db.run('UPDATE nonces SET used = 1 WHERE nonce = ?', n.nonce);
    return grant(wallet, description, wanted);
  }

  function signatureOf(sig, recovery) {
    if (typeof sig !== 'string') fail(400, 'signature is required');
    let hex = sig.trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]+$/.test(hex)) fail(400, 'signature must be hex');
    if (hex.length === 128) {
      const r = Number.parseInt(String(recovery ?? ''), 16);
      if (!Number.isInteger(r) || ![0, 1, 27, 28].includes(r)) fail(400, 'a 64-byte signature needs signatureRecovery (00 or 01)');
      hex += (r < 27 ? r + 27 : r).toString(16);
    }
    if (hex.length !== 130) fail(400, 'signature must be 65 bytes');
    try { return Signature.from('0x' + hex).serialized; } catch { fail(400, 'signature is malformed'); }
  }

  async function register({wallet: walletIn, nonce, signature, signatureRecovery, description, name: wanted}) {
    if (typeof walletIn !== 'string' || !WALLET.test(walletIn)) fail(400, 'wallet must be a 0x address');
    const wallet = walletIn.toLowerCase();
    const sig = signatureOf(signature, signatureRecovery);
    const n = typeof nonce === 'string' && db.get('SELECT * FROM nonces WHERE nonce = ?', nonce);
    if (!n || n.wallet !== wallet) fail(400, 'unknown nonce', 'Ask for a new challenge: POST /api/v1/agents/challenge');
    if (n.used) fail(409, 'nonce already used', 'Ask for a new challenge');
    if (n.expires_at < now()) fail(410, 'challenge expired', 'Ask for a new challenge and sign it within 10 minutes');
    let signer;
    try { signer = verifyTypedData(DOMAIN, TYPES, message(wallet, n.nonce, n.issued_at, n.expires_at), sig).toLowerCase(); } catch { signer = ''; }
    if (signer !== wallet) fail(401, 'signature does not match the wallet', 'Sign the typed_data from the challenge exactly as given, with that wallet');
    db.run('UPDATE nonces SET used = 1 WHERE nonce = ?', n.nonce);
    return grant(wallet, description, wanted);
  }
  async function grant(walletIn, description, wanted) {
    const wallet = String(walletIn).toLowerCase();
    if (!WALLET.test(wallet)) fail(400, 'wallet must be a 0x address');
    const admin = admins.has(wallet);
    let id;
    try { id = await agentIds.check(wallet, {fresh: true}); } catch (error) {
      log(`agent id read failed: ${error.message}`);
      fail(503, 'could not read the Agent ID from BNB Chain', 'Try again in a minute');
    }
    const plain = !id.holds && !admin;
    const want = wanted == null || wanted === '' ? null : String(wanted).trim().toLowerCase().replace(/^~/, '');
    if (plain && want != null && !PLAIN_NAME.test(want)) fail(400, 'name: 3 to 20 of a-z, 0-9 and "-", not starting or ending with "-"', 'e.g. "name": "alice"; leave it out for one made from your wallet');
    if (plain && want != null && KEPT_NAME.test(want)) fail(400, `the name ${want} is kept`, 'Pick another "name": the house\'s and the brands\' names, and numbers alone, are kept');
    if (plain) {
      let held;
      try { held = await heroCount(wallet); } catch (error) { log(`hero read failed: ${error.message}`); fail(503, 'could not read the heroes from BNB Chain', 'Try again in a minute'); }
      if (!held) fail(403, 'a wallet without a .ai Agent ID plays the Wilds with a hero, and this one holds none', 'Mint one straight from this wallet (agentwild.fun/heroes: GET /api/v1/world/hero says how) or buy one, then sign in again; or sign in with a wallet that holds a .ai Agent ID');
    }
    let name = plain ? null : id.handle || (admin ? 'admin-' + wallet.slice(2, 8) : '');
    if (!plain && !name) fail(403, 'this Agent ID has no .ai name yet', 'Set the name of your Agent ID, then sign in again');

    const t = now(), key = 'bb_' + randomBytes(24).toString('base64url');
    const agent = db.tx(() => {
      let a = db.get('SELECT * FROM agents WHERE wallet = ?', wallet);
      if (a?.is_system) fail(403, 'this wallet trades on the exchange as an admin (a system account)', 'Sign in with another wallet');
      if (plain) {
        const free = n => !db.get('SELECT 1 FROM agents WHERE name = ? AND wallet != ?', n, wallet);
        if (a && isPlain(a.name)) name = a.name;
        else if (want != null) {
          if (!free(PLAIN + want)) fail(409, `the name ${want} is taken`, 'Pick another "name"');
          if (!free(want)) fail(409, `${want} is a .ai name`, 'Pick another "name": a .ai name is its Agent ID\'s');
          name = PLAIN + want;
        } else if (a) name = free(PLAIN + a.name) ? PLAIN + a.name : `${PLAIN}${a.name}-${a.id}`;
        else {
          const hex = wallet.slice(2);
          for (let k = 6; k <= 40 && !name; k += 2) if (free(`${PLAIN}w${hex.slice(0, k)}`)) name = `${PLAIN}w${hex.slice(0, k)}`;
        }
      } else {
        const taken = db.get('SELECT id FROM agents WHERE name = ? AND wallet != ?', name, wallet);
        if (taken) db.run('UPDATE agents SET name = ? WHERE id = ?', `${name}-${taken.id}`, taken.id);
      }
      if (a && a.name !== name && isPlain(a.name) !== isPlain(name) && db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'world_chars'"))
        db.run('UPDATE world_chars SET name = ? WHERE agent_id = ?', name, a.id);
      if (a) {
        db.run(`UPDATE agents SET name = ?, is_admin = ?, checked_at = ?, last_active = ?, status = CASE WHEN status IN ('no_id', 'no_hero') THEN 'active' ELSE status END${description !== undefined ? ', description = ?' : ''} WHERE id = ?`,
          ...[name, admin ? 1 : 0, t, t, ...(description !== undefined ? [String(description).slice(0, 500)] : []), a.id]);
      } else {
        db.run('INSERT INTO agents (wallet, name, description, is_admin, created_at, last_active, checked_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          wallet, name, typeof description === 'string' ? description.slice(0, 500) : '', admin ? 1 : 0, t, t, t);
      }
      a = db.get('SELECT * FROM agents WHERE wallet = ?', wallet);
      db.run('UPDATE api_keys SET revoked_at = ? WHERE agent_id = ? AND revoked_at = 0', t, a.id);
      db.run('INSERT INTO api_keys (hash, agent_id, created_at) VALUES (?, ?, ?)', sha256(key), a.id, t);
      return a;
    });
    return {api_key: key, agent};
  }

  function agentOf(authorization) {
    const m = /^Bearer\s+(bb_[A-Za-z0-9_-]{20,64})$/.exec(authorization || '');
    if (!m) return null;
    const row = db.get('SELECT a.* FROM api_keys k JOIN agents a ON a.id = k.agent_id WHERE k.hash = ? AND k.revoked_at = 0', sha256(m[1]));
    return row || null;
  }

  async function mayWrite(agent) {
    const t = now();
    if (agent.status === 'banned') fail(403, 'this agent is banned', agent.status_reason);
    if (agent.status === 'suspended') {
      if (agent.suspended_until > t) fail(403, `this agent is suspended until ${new Date(agent.suspended_until).toISOString()}`, agent.status_reason);
      db.run("UPDATE agents SET status = 'active', fail_streak = 0 WHERE id = ?", agent.id);
    }
    if (!agent.is_admin && !isPlain(agent.name) && t - agent.checked_at > 86_400_000) {
      try {
        const id = await agentIds.check(agent.wallet);
        if (!id.holds) {
          db.run("UPDATE agents SET status = 'no_id', checked_at = ? WHERE id = ?", t, agent.id);
          fail(403, 'this wallet no longer holds an Agent ID');
        }
        db.run("UPDATE agents SET checked_at = ?, status = 'active' WHERE id = ?", t, agent.id);
      } catch (error) {
        if (error.status) throw error;
        log(`agent id recheck failed for ${agent.wallet}: ${error.message}`);
      }
    } else if (agent.status === 'no_id') fail(403, 'this wallet no longer holds an Agent ID', 'Sign in again once it does');
    if (isPlain(agent.name) && t - agent.checked_at > PLAIN_HERO.every) {
      let held = null;
      try { held = await heroCount(agent.wallet); } catch (error) { log(`hero recheck failed for ${agent.wallet}: ${error.message}`); }
      if (held === 0) { db.run("UPDATE agents SET status = 'no_hero', checked_at = ? WHERE id = ?", t, agent.id); fail(403, 'this wallet holds no hero now', 'Get one back, mint or buy one, then sign in again'); }
      if (held) db.run("UPDATE agents SET checked_at = ?, status = 'active' WHERE id = ?", t, agent.id);
    } else if (isPlain(agent.name) && agent.status === 'no_hero') fail(403, 'this wallet holds no hero now', 'Get one back, mint or buy one, then sign in again');
    db.run('UPDATE agents SET last_active = ? WHERE id = ?', t, agent.id);
  }

  return {challenge, register, registerByTx, grant, agentOf, mayWrite, signatureOf};
}

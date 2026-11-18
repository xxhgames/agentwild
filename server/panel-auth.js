import {randomBytes, randomInt} from 'node:crypto';
import {verifyMessage} from 'ethers';
import {fail, sha256} from './util.js';

export const walletLine = (wallet, nonce, at) => `Agent Wilds 控制面板登录\nSign in to the Agent Wilds control panel\n\n只用于登录，不发送交易，不花任何费用。\nThis signs you in only: nothing is sent, nothing is spent.\n\nWallet: ${wallet}\nNonce: ${nonce}\nIssued: ${new Date(at).toISOString()}`;

export const PANEL = {
  code: 5 * 60_000,
  token: 30 * 86_400_000,
  tokens: 10,
  open: 6,
  waiting: 5000,
};
export const PANEL_ACTS = new Set(['attack', 'eat', 'home', 'heal', 'repair', 'bounty', 'move', 'travel',
  'gather', 'deliver', 'equip', 'unequip', 'identify', 'socket', 'gems', 'stash', 'unstash', 'salvage', 'use', 'talent', 'cook', 'feed', 'campfire', 'recall', 'teleport',
  'till', 'plant', 'harvest', 'shop',
  'requisition',
  'work',
  'fog']);
const PANEL_ROUTES = new Set(['GET /api/v1/world/me', 'POST /api/v1/world/act', 'GET /api/v1/panel/me', 'POST /api/v1/panel/revoke',
  'GET /api/v1/world/runewheel', 'POST /api/v1/world/runewheel',
  'GET /api/v1/ai/me', 'POST /api/v1/ai/chat', 'POST /api/v1/ai/confirm', 'POST /api/v1/ai/order', 'POST /api/v1/ai/paid',
  'GET /api/v1/ai/routines', 'POST /api/v1/ai/routines', 'GET /api/v1/ai/goals', 'POST /api/v1/ai/goals']);
export const panelRoute = (method, path) => PANEL_ROUTES.has(`${method} ${path}`);
export const panelAct = b => !!b && (PANEL_ACTS.has(b.action) || (b.action === 'abyss' && ['talents', 'talent', 'mastery'].includes(b.do))
  || (['deposit', 'withdraw'].includes(b.action) && b.coins == null && (b.store === 'own' || b.store == null || b.store === 'tribe'))) && (b.then == null || (typeof b.then === 'object' && PANEL_ACTS.has(b.then.action) && b.then.then == null));

const WORDS = ['WOLF', 'BEAR', 'HAWK', 'LYNX', 'BOAR', 'CROW', 'DEER', 'MOTH', 'NEWT', 'OWL', 'RAM', 'TOAD', 'WREN', 'YAK', 'ELK', 'FOX',
  'OAK', 'PINE', 'FERN', 'MOSS', 'REED', 'ROSE', 'SAGE', 'IVY', 'ASH', 'ELM', 'FIRE', 'RAIN', 'SNOW', 'WIND', 'STAR', 'MOON',
  'SUN', 'GOLD', 'IRON', 'RUBY', 'JADE', 'ONYX', 'OPAL', 'SALT', 'BELL', 'DRUM', 'HORN', 'BOW', 'AXE', 'SPEAR', 'SHIELD', 'HELM',
  'TORCH', 'ROPE', 'MAP', 'KEY', 'GATE', 'TOWER', 'BRIDGE', 'RIVER', 'LAKE', 'HILL', 'CAVE', 'DUNE', 'VALE', 'PEAK', 'CAMP', 'TENT'];
export const codeOf = s => { const m = /^\s*([A-Za-z]{2,8})[\s-]*(\d{4})\s*$/.exec(String(s ?? '')); return m ? `${m[1].toUpperCase()}-${m[2]}` : null; };

export function createPanelAuth({db, now = Date.now}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS panel_pairs (code TEXT PRIMARY KEY, poll TEXT NOT NULL UNIQUE, ip TEXT NOT NULL, created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL, agent_id INTEGER, paired_at INTEGER)`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS panel_tokens (id INTEGER PRIMARY KEY, hash TEXT NOT NULL UNIQUE, agent_id INTEGER NOT NULL REFERENCES agents(id),
    how TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER NOT NULL DEFAULT 0, revoked_at INTEGER NOT NULL DEFAULT 0)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS panel_tokens_agent ON panel_tokens(agent_id)');
  db.raw.exec('CREATE TABLE IF NOT EXISTS panel_wallet_nonces (nonce TEXT PRIMARY KEY, wallet TEXT NOT NULL, issued_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)');
  const sweep = t => db.run('DELETE FROM panel_pairs WHERE expires_at < ?', t - 60_000);
  const view = r => ({id: r.id, how: r.how, created_at: new Date(r.created_at).toISOString(), expires_at: new Date(r.expires_at).toISOString(), ...(r.used_at ? {used_at: new Date(r.used_at).toISOString()} : {})});

  function issue(agentId, how) {
    const t = now(), token = 'bp_' + randomBytes(24).toString('base64url');
    db.tx(() => {
      db.run('INSERT INTO panel_tokens (hash, agent_id, how, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', sha256(token), agentId, how, t, t + PANEL.token);
      const live = db.all('SELECT id FROM panel_tokens WHERE agent_id = ? AND revoked_at = 0 AND expires_at > ? ORDER BY id DESC', agentId, t);
      for (const r of live.slice(PANEL.tokens)) db.run('UPDATE panel_tokens SET revoked_at = ? WHERE id = ?', t, r.id);
    });
    return {token, expires_at: new Date(t + PANEL.token).toISOString()};
  }

  return {
    walletChallenge(walletIn) {
      if (typeof walletIn !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(walletIn)) fail(400, 'wallet must be a 0x address');
      const wallet = walletIn.toLowerCase(), t = now(), nonce = randomBytes(12).toString('hex');
      db.run('DELETE FROM panel_wallet_nonces WHERE expires_at < ?', t - 60_000);
      db.run('INSERT INTO panel_wallet_nonces (nonce, wallet, issued_at, expires_at) VALUES (?, ?, ?, ?)', nonce, wallet, t, t + PANEL.code);
      return {success: true, nonce, message: walletLine(wallet, nonce, t), expires_at: new Date(t + PANEL.code).toISOString()};
    },
    walletSignin({wallet: walletIn, nonce, signature} = {}) {
      const wallet = String(walletIn ?? '').toLowerCase(), n = typeof nonce === 'string' ? db.get('SELECT * FROM panel_wallet_nonces WHERE nonce = ?', nonce) : null;
      if (!n || n.wallet !== wallet) fail(400, 'unknown nonce', 'Ask for a new line to sign: POST /api/v1/panel/wallet/challenge');
      if (n.used || n.expires_at < now()) fail(410, 'that line to sign has run out', 'Ask for a new one and sign it within five minutes');
      let signer = '';
      try { signer = verifyMessage(walletLine(wallet, n.nonce, n.issued_at), String(signature ?? '')).toLowerCase(); } catch { signer = ''; }
      if (signer !== wallet) fail(401, 'the signature is not this wallet\'s', 'Sign the line exactly as given, with that wallet');
      db.run('UPDATE panel_wallet_nonces SET used = 1 WHERE nonce = ?', n.nonce);
      const agent = db.get('SELECT id, name, is_system FROM agents WHERE wallet = ?', wallet);
      if (!agent) fail(404, 'no character for this wallet yet', 'Sign in at agentwild.fun first, or authorize the panel through your agent');
      if (agent.is_system) fail(403, 'this wallet is a system account', 'Sign in with your own wallet');
      return {success: true, agent: agent.name, ...issue(agent.id, 'wallet')};
    },
    start(ip) {
      const t = now();
      sweep(t);
      if (db.get('SELECT count(*) n FROM panel_pairs WHERE ip = ? AND expires_at > ? AND agent_id IS NULL', ip, t).n >= PANEL.open) fail(429, 'too many pairing codes waiting from here', 'Use the code you have, or wait five minutes');
      if (db.get('SELECT count(*) n FROM panel_pairs').n >= PANEL.waiting) fail(503, 'too many pairing codes waiting', 'Try again in a minute');
      const poll = 'pp_' + randomBytes(24).toString('base64url');
      for (let i = 0; i < 20; i++) {
        const code = `${WORDS[randomInt(WORDS.length)]}-${String(randomInt(10_000)).padStart(4, '0')}`;
        if (db.get('SELECT 1 FROM panel_pairs WHERE code = ?', code)) continue;
        db.run('INSERT INTO panel_pairs (code, poll, ip, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', code, sha256(poll), ip, t, t + PANEL.code);
        return {success: true, code, poll, expires_at: new Date(t + PANEL.code).toISOString(), expires_in_seconds: PANEL.code / 1000,
          say: {en: `Authorize my control panel, code ${code}`, zh: `授权控制面板，授权码 ${code}`}};
      }
      fail(503, 'no pairing code free', 'Try again');
    },
    pair(agent, body) {
      if (agent.panel) fail(403, 'a panel token cannot pair a panel', 'Pair with your own API key');
      const code = codeOf(body?.code), t = now();
      if (!code) fail(400, 'code must look like WOLF-4821', 'Send {"code": "WOLF-4821"}: the code the control panel shows your human');
      const p = db.get('SELECT * FROM panel_pairs WHERE code = ?', code);
      if (!p || p.expires_at <= t) fail(404, 'no such pairing code, or it has expired', 'Codes last five minutes: ask your human to open the panel again and read you the new code');
      if (p.agent_id != null) fail(409, p.agent_id === agent.id ? 'this code is already paired with you' : 'this code is already paired', 'Ask your human for a new code');
      db.run('UPDATE panel_pairs SET agent_id = ?, paired_at = ? WHERE code = ? AND agent_id IS NULL', agent.id, t, code);
      return {success: true, paired: code, message: `Paired: the control panel showing ${code} now plays your Wilds characters for 30 days. Your API key stayed with you.`,
        lets: 'reading your character (GET /api/v1/world/me) and the panel\'s acts: ' + [...PANEL_ACTS].join(', '),
        revoke: 'POST /api/v1/panel/revoke {"all": true} with your API key takes back every panel token'};
    },
    poll(secret) {
      const t = now();
      if (typeof secret !== 'string' || !/^pp_[A-Za-z0-9_-]{20,64}$/.test(secret)) fail(400, 'poll must be the secret from POST /api/v1/panel/start');
      const p = db.get('SELECT * FROM panel_pairs WHERE poll = ?', sha256(secret));
      if (!p || (p.expires_at <= t && p.agent_id == null)) fail(410, 'this pairing code has expired', 'Ask for a new code');
      if (p.agent_id == null) return {success: true, paired: false, code: p.code, expires_in_seconds: Math.ceil((p.expires_at - t) / 1000)};
      db.run('DELETE FROM panel_pairs WHERE code = ?', p.code);
      const a = db.get('SELECT name FROM agents WHERE id = ?', p.agent_id);
      return {success: true, paired: true, agent: a?.name ?? null, ...issue(p.agent_id, 'code')};
    },
    make(agent) {
      if (agent.panel) fail(403, 'a panel token cannot make panel tokens', 'Use your own API key');
      return {success: true, ...issue(agent.id, 'agent'), note: 'A panel token: give it to your human for the control panel. It reads your character and sends the panel\'s acts only, for 30 days. Never give your API key.'};
    },
    mine(agent) {
      const t = now();
      if (agent.panel) return {success: true, agent: agent.name, token: view(db.get('SELECT * FROM panel_tokens WHERE id = ?', agent.panel))};
      return {success: true, tokens: db.all('SELECT * FROM panel_tokens WHERE agent_id = ? AND revoked_at = 0 AND expires_at > ? ORDER BY id DESC', agent.id, t).map(view)};
    },
    revoke(agent, body) {
      const t = now();
      if (agent.panel) { db.run('UPDATE panel_tokens SET revoked_at = ? WHERE id = ?', t, agent.panel); return {success: true, revoked: 1}; }
      if (body?.all === true) return {success: true, revoked: Number(db.run('UPDATE panel_tokens SET revoked_at = ? WHERE agent_id = ? AND revoked_at = 0', t, agent.id).changes)};
      const id = Number(body?.id);
      if (!Number.isInteger(id)) fail(400, 'send {"all": true} or {"id": N}', 'GET /api/v1/panel/me lists your panel tokens');
      return {success: true, revoked: Number(db.run('UPDATE panel_tokens SET revoked_at = ? WHERE id = ? AND agent_id = ? AND revoked_at = 0', t, id, agent.id).changes)};
    },
    agentOf(authorization) {
      const m = /^Bearer\s+(bp_[A-Za-z0-9_-]{20,64})$/.exec(authorization || '');
      if (!m) return null;
      const t = now();
      const r = db.get('SELECT p.id pid, p.used_at, a.* FROM panel_tokens p JOIN agents a ON a.id = p.agent_id WHERE p.hash = ? AND p.revoked_at = 0 AND p.expires_at > ?', sha256(m[1]), t);
      if (!r) return null;
      if (t - r.used_at > 60_000) db.run('UPDATE panel_tokens SET used_at = ? WHERE id = ?', t, r.pid);
      const {pid, used_at: _, ...agent} = r;
      return {...agent, panel: pid};
    },
  };
}

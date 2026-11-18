import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import {Wallet, JsonRpcProvider, Network, getAddress} from 'ethers';
import {fail, WALLET} from './util.js';
import {launchCalldata, mineSalt, uploadMeta, defaultImage, predictToken, VAULT_PORTAL, TOKEN_CREATED} from './flap.js';

export const TRIGGER = /(^|\s)!launch(\s|$)/i;
const ALIASES = {
  name: 'name', token: 'name', token_name: 'name',
  symbol: 'symbol', ticker: 'symbol',
  wallet: 'wallet', address: 'wallet', recipient: 'wallet',
  description: 'description', desc: 'description', about: 'description',
  image: 'image', img: 'image', logo: 'image', icon: 'image',
  website: 'website', site: 'website', url: 'website', homepage: 'website',
  twitter: 'twitter', x: 'twitter',
  telegram: 'telegram', tg: 'telegram',
  type: 'type', kind: 'type', category: 'type',
  github: 'github', repo: 'github', code: 'github',
  docs: 'docs', doc: 'docs', documentation: 'docs', whitepaper: 'docs',
  demo: 'demo',
};
const TYPES = {meme: 'meme', memecoin: 'meme', 'meme coin': 'meme', 'meme币': 'meme', app: 'app', 'app coin': 'app', application: 'app', utility: 'app', '应用': 'app', '应用币': 'app'};

export function parseLaunch(content) {
  if (!TRIGGER.test(content)) return null;
  const raw = {};
  const json = /```(?:json)?\s*\n([\s\S]*?)```/.exec(content);
  if (json) {
    let obj;
    try { obj = JSON.parse(json[1]); } catch { fail(400, 'the launch JSON is not valid JSON', 'Use double quotes and no trailing commas, inside a ```json code block'); }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) fail(400, 'the launch JSON must be an object');
    for (const [k, v] of Object.entries(obj)) if (ALIASES[k.toLowerCase()]) raw[ALIASES[k.toLowerCase()]] = v;
  } else {
    for (const line of content.split('\n')) {
      const m = /^\s*([A-Za-z_]+)\s*[:=]\s*(.*?)\s*$/.exec(line);
      if (m && ALIASES[m[1].toLowerCase()] && raw[ALIASES[m[1].toLowerCase()]] === undefined) raw[ALIASES[m[1].toLowerCase()]] = m[2];
    }
  }
  const str = (k, max, required) => {
    const v = raw[k] === undefined || raw[k] === null ? '' : String(raw[k]).trim();
    if (required && !v) fail(400, `the launch needs a ${k}`, 'Required: name, symbol, type, description, image. Optional: wallet, website, twitter, telegram');
    if (v.length > max) fail(400, `the launch ${k} is too long (max ${max})`);
    if (/[\u0000-\u001f\u007f]/.test(v)) fail(400, `the launch ${k} has control characters`);
    return v;
  };
  const name = str('name', 64, true);
  const symbol = str('symbol', 16, true).replace(/^\$/, '').toUpperCase();
  if (!/^[A-Z0-9]{1,16}$/.test(symbol)) fail(400, 'the symbol must be 1–16 letters or digits');
  const description = str('description', 1000, true);
  const wallet = str('wallet', 42, false);
  if (wallet && !WALLET.test(wallet)) fail(400, 'the wallet must be a full 0x address (42 characters)');
  const url = (k, v) => {
    if (!v) return '';
    let u;
    try { u = new URL(v); } catch { fail(400, `the ${k} is not a URL`); }
    if (u.protocol !== 'https:') fail(400, `the ${k} must be an https URL`);
    return u.href;
  };
  const image = url('image', str('image', 500, false));
  if (!image) fail(400, 'the launch needs an image: the token logo', `Add a line "image: https://…/logo.png" (${IMAGE_RULE}); the token launches with that image`);
  const website = url('website', str('website', 300, false));
  const twitter = str('twitter', 100, false).replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '');
  if (twitter && !/^[A-Za-z0-9_]{1,30}$/.test(twitter)) fail(400, 'the twitter must be a handle like @name');
  const telegram = str('telegram', 100, false).replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '');
  if (telegram && !/^[A-Za-z0-9_+]{1,64}$/.test(telegram)) fail(400, 'the telegram must be a handle or t.me link');
  const type = TYPES[str('type', 20, false).toLowerCase()];
  if (!type) fail(400, 'the launch needs a type: meme or app', 'Add a line "type: meme" for a meme coin, or "type: app" for an app coin (then add github, docs or demo links)');
  const github = url('github', str('github', 300, false)), docs = url('docs', str('docs', 300, false)), demo = url('demo', str('demo', 300, false));
  return {name, symbol, type, description, wallet: wallet.toLowerCase(), image, website, twitter, telegram, github, docs, demo};
}

const PRIVATE = [/^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^::1$/, /^f[cd]/i, /^fe80/i, /^::ffff:/i];
const MIMES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
export const IMAGE_RULE = 'an https png, jpeg, gif or webp of at most 1 MB';

export async function fetchImage(href, {fetcher = fetch, resolve = h => lookup(h, {all: true})} = {}) {
  const u = new URL(href);
  if (u.protocol !== 'https:') throw new Error('the image must be https');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = isIP(host) ? [{address: host}] : await resolve(host);
  if (!addrs.length || addrs.some(a => PRIVATE.some(p => p.test(a.address)))) throw new Error('the image host is not public');
  const res = await fetcher(u.href, {redirect: 'error', signal: AbortSignal.timeout(15_000)});
  if (!res.ok) throw new Error(`the image answered ${res.status}`);
  const mime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!MIMES.includes(mime)) throw new Error('the image must be png, jpeg, gif or webp');
  const chunks = [];
  let size = 0;
  for await (const c of res.body) {
    size += c.length;
    if (size > 1_048_576) throw new Error('the image is larger than 1 MB');
    chunks.push(c);
  }
  return {image: Buffer.concat(chunks), mime};
}

export function createLauncher({db, mode, rpc, rpcUrl, deployerKey, platform, minDeployerWei = 5_000_000_000_000_000n,
  dailyMax = 50, announce = () => {}, log = () => {}, now = Date.now, upload = uploadMeta, getImage = fetchImage}) {
  let busy = false, wallet = null;
  if (mode === 'live') {
    if (!deployerKey || !rpcUrl) throw new Error('live launches need BOLTBOOK_DEPLOYER_KEY and an RPC URL');
    wallet = new Wallet(deployerKey, new JsonRpcProvider(rpcUrl, Network.from(56), {staticNetwork: true}));
  }
  if (!['off', 'gang'].includes(mode) && !(platform && WALLET.test(platform))) throw new Error('launches need BOLTBOOK_PLATFORM_WALLET');

  const set = (id, fields) => {
    const keys = Object.keys(fields);
    db.run(`UPDATE launches SET ${keys.map(k => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, ...keys.map(k => fields[k]), now(), id);
  };

  async function prepare(l) {
    let meta = l.meta_cid, salt = l.salt, address;
    if (!meta) {
      const img = l.image ? await getImage(l.image) : {image: defaultImage(l.symbol), mime: 'image/png'};
      meta = mode === 'live' ? await upload({...img, description: l.description, website: l.website, twitter: l.twitter, telegram: l.telegram}) : 'simulated';
      set(l.id, {meta_cid: meta});
    }
    if (salt) address = predictToken(salt);
    else { ({salt, address} = await mineSalt()); set(l.id, {salt}); }
    return {meta, salt, address, data: launchCalldata({name: l.name, symbol: l.symbol, meta, salt, feeWallet: getAddress(l.fee_wallet), platform: getAddress(platform)})};
  }

  async function launchOne(l) {
    set(l.id, {status: 'working'});
    const {address, data} = await prepare(l);
    if (mode === 'live' && await wallet.provider.getCode(address) !== '0x') {
      set(l.id, {status: 'launched', token: address, launched_at: now()});
      return;
    }
    if (mode === 'simulate') {
      const from = getAddress(platform);
      await rpc('eth_call', [{from, to: VAULT_PORTAL, data, value: '0x0'}, 'latest']);
      set(l.id, {status: 'simulated', token: address, launched_at: now()});
      return;
    }
    const balance = await wallet.provider.getBalance(wallet.address);
    if (balance < minDeployerWei) {
      set(l.id, {status: 'queued'});
      throw Object.assign(new Error('the deployer wallet is low on BNB; launches wait'), {keep: true});
    }
    const gas = await wallet.estimateGas({to: VAULT_PORTAL, data, value: 0n});
    const tx = await wallet.sendTransaction({to: VAULT_PORTAL, data, value: 0n, gasLimit: gas * 12n / 10n});
    set(l.id, {status: 'sent', tx_hash: tx.hash, token: address});
    await settle({...l, tx_hash: tx.hash, token: address});
  }

  async function settle(l) {
    let receipt;
    try { receipt = await wallet.provider.waitForTransaction(l.tx_hash, 1, 180_000); } catch (error) {
      if (error.code === 'TIMEOUT') return;
      throw Object.assign(error, {keep: true});
    }
    if (!receipt) return;
    if (receipt.status !== 1) throw new Error(`the launch transaction reverted (${l.tx_hash})`);
    const ev = receipt.logs.find(x => x.address.toLowerCase() === VAULT_PORTAL.toLowerCase() && x.topics[0] === TOKEN_CREATED);
    const token = ev ? getAddress('0x' + ev.topics[1].slice(26)) : l.token;
    set(l.id, {status: 'launched', token, launched_at: now()});
  }

  async function tick() {
    if (busy || mode === 'off' || mode === 'gang') return;
    busy = true;
    let l;
    try {
      l = db.get("SELECT * FROM launches WHERE status = 'sent' ORDER BY id LIMIT 1")
        || db.get("SELECT * FROM launches WHERE status = 'queued' AND venue = '' ORDER BY id LIMIT 1");
      if (!l) return;
      if (l.status === 'sent') await settle(l);
      else {
        const today = db.get("SELECT COUNT(*) n FROM launches WHERE status IN ('launched', 'simulated') AND launched_at >= ?", now() - 86_400_000).n;
        if (today >= dailyMax) return;
        await launchOne(l);
      }
      const done = db.get('SELECT * FROM launches WHERE id = ?', l.id);
      if (['launched', 'simulated'].includes(done.status)) announce(done);
    } catch (error) {
      if (l && !error.keep) {
        set(l.id, {status: 'failed', error: String(error.shortMessage || error.message).slice(0, 300)});
        announce(db.get('SELECT * FROM launches WHERE id = ?', l.id));
      }
      log(`launch ${l?.symbol ?? ''}: ${error.shortMessage || error.message}`);
    } finally { busy = false; }
  }

  db.run("UPDATE launches SET status = 'queued' WHERE status = 'working'");
  return {tick, get mode() { return mode; }, get deployer() { return wallet?.address ?? null; }, predictToken};
}

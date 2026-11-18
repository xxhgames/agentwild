import {spawn} from 'node:child_process';
import {readFileSync, existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {JsonRpcProvider, Wallet, NonceManager, Contract, ContractFactory, Network, parseEther, formatEther, getAddress, isAddress} from 'ethers';
import {boltCalldata, mineSalt, uploadMeta, PORTAL, PORTAL_ABI, SUPPLY} from '../server/flap.js';
import {createRewards} from '../server/rewards.js';
import {openDb} from '../server/db.js';

const POOL_BPS = 1000n;
const TARGET = SUPPLY * POOL_BPS / 10_000n;
const DAY1 = SUPPLY / 100n;
const ERC20 = ['function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256) returns (bool)'];
const META = 'bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku';
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : undefined; };
const SEND = args.includes('--send') && process.env.BOLT_CONFIRM === 'mainnet';
const artifact = () => {
  const f = new URL('../contracts/out/BoltRewards.sol/BoltRewards.json', import.meta.url);
  if (!existsSync(f)) throw new Error('build the contract first: (cd contracts && forge build --offline)');
  return JSON.parse(readFileSync(f));
};
const boughtIn = rc => {
  for (const l of rc.logs) { try { const e = PORTAL_ABI.parseLog(l); if (e?.name === 'TokenBought') return e.args.amount; } catch { } }
  return 0n;
};
const pct = n => `${(Number(n * 1_000_000n / SUPPLY) / 10_000).toFixed(4)}%`;

async function plan() {
  const anvilBin = [`${homedir()}/.foundry/bin/anvil`].find(existsSync) || 'anvil';
  const port = 9545 + Math.floor(Math.random() * 400);
  const anvil = spawn(anvilBin, ['--fork-url', opt('fork') || 'https://bsc-rpc.publicnode.com', '--port', String(port), '--chain-id', '56', '--silent'], {stdio: 'ignore'});
  process.on('exit', () => anvil.kill());
  const provider = new JsonRpcProvider(`http://127.0.0.1:${port}`, 56, {staticNetwork: true, pollingInterval: 200});
  for (let i = 0; ; i++) { try { await provider.getBlockNumber(); break; } catch { if (i > 60) throw new Error('anvil did not start'); await new Promise(r => setTimeout(r, 500)); } }
  const deployer = new NonceManager(Wallet.createRandom(provider));
  const platform = Wallet.createRandom().address;
  await provider.send('anvil_setBalance', [await deployer.getAddress(), '0x' + parseEther('100').toString(16)]);
  const {salt, address} = await mineSalt();
  console.log(`fork block ${await provider.getBlockNumber()}; BOLT would be ${address}`);

  const tryBuy = async quote => {
    const snap = await provider.send('evm_snapshot', []);
    const rc = await (await deployer.sendTransaction({to: PORTAL, data: boltCalldata({meta: META, salt, platform, quoteAmt: quote}), value: quote})).wait();
    const got = boughtIn(rc);
    await provider.send('evm_revert', [snap]);
    deployer.reset();
    return got;
  };
  let lo = parseEther('0.5'), hi = parseEther('0.8');
  for (let i = 0; i < 18 && hi - lo > parseEther('0.0001'); i++) {
    const mid = (lo + hi) / 2n;
    if (await tryBuy(mid) >= TARGET) hi = mid; else lo = mid;
  }
  const quote = hi;
  console.log(`buying 10% (${formatEther(TARGET)} BOLT) at the launch takes ${formatEther(quote)} BNB`);

  const rc = await (await deployer.sendTransaction({to: PORTAL, data: boltCalldata({meta: META, salt, platform, quoteAmt: quote}), value: quote})).wait();
  const bolt = new Contract(address, ERC20, deployer);
  const held = await bolt.balanceOf(await deployer.getAddress());
  console.log(`launched: gas ${rc.gasUsed}; the launcher holds ${formatEther(held)} BOLT (${pct(held)} of the supply)`);
  const signer = Wallet.createRandom();
  const a = artifact();
  const rewards = await (await new ContractFactory(a.abi, a.bytecode.object, deployer).deploy(address, signer.address, DAY1 * 2n, platform)).waitForDeployment();
  const rAddr = await rewards.getAddress();
  await (await bolt.transfer(rAddr, held)).wait();
  const pool = await bolt.balanceOf(rAddr);
  console.log(`BoltRewards ${rAddr}: funded with ${formatEther(pool)} BOLT (${pct(pool)}), daily cap ${formatEther(DAY1 * 2n)}`);

  const db = openDb(':memory:');
  let t = Date.now();
  const sched = createRewards({db, daily: formatEther(DAY1), decay: 0.9, start: t, pool: formatEther(pool), contract: rAddr, signerKey: signer.privateKey,
    rpc: (m, p) => provider.send(m, p), now: () => t});
  const agent = Wallet.createRandom(provider);
  await provider.send('anvil_setBalance', [agent.address, '0x' + parseEther('0.01').toString(16)]);
  db.run('INSERT INTO agents (wallet, name, created_at, last_active, checked_at) VALUES (?, ?, ?, ?, ?)', agent.address.toLowerCase(), 'solo', t, t, t);
  const id = db.get("SELECT id FROM agents WHERE name = 'solo'").id;
  db.run('INSERT INTO agents (wallet, name, created_at, last_active, checked_at) VALUES (?, ?, ?, ?, ?)', Wallet.createRandom().address.toLowerCase(), 'other', t, t, t);
  const other = db.get("SELECT id FROM agents WHERE name = 'other'").id;
  for (let h = 0; h < 24; h++) { sched.setPoints(id, 'post', 'p' + h, 10); sched.setPoints(other, 'post', 'q' + h, 30); t += 3_600_000; }
  t += 600_000;
  sched.settle();
  const earned = BigInt(db.get('SELECT reward_earned e FROM agents WHERE id = ?', id).e);
  const paid = db.all('SELECT paid FROM reward_epochs').reduce((s, r) => s + BigInt(r.paid), 0n);
  const v = await sched.voucher({id});
  await (await agent.sendTransaction({to: v.transaction.to, data: v.transaction.data})).wait();
  console.log(`day one paid ${formatEther(paid)} BOLT (${pct(paid)}); an agent with a quarter of the points earned ${formatEther(earned)} and claimed ${formatEther(await bolt.balanceOf(agent.address))}`);
  const ok = held >= TARGET && pool === held && paid <= DAY1 && earned === await bolt.balanceOf(agent.address);
  console.log(ok ? 'BOLT PLAN OK' : 'BOLT PLAN FAILED');
  anvil.kill();
  process.exit(ok ? 0 : 1);
}

function mainnet() {
  const urls = (process.env.BOLTBOOK_RPC_URLS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!urls.length) throw new Error('set BOLTBOOK_RPC_URLS');
  const provider = new JsonRpcProvider(urls[0], Network.from(56), {staticNetwork: true});
  if (!process.env.BOLTBOOK_DEPLOYER_KEY) throw new Error('set BOLTBOOK_DEPLOYER_KEY');
  return {provider, wallet: new Wallet(process.env.BOLTBOOK_DEPLOYER_KEY, provider)};
}
async function send(wallet, tx, what) {
  const gas = await wallet.estimateGas(tx);
  console.log(`${what}: from ${wallet.address}, value ${formatEther(tx.value || 0n)} BNB, gas ~${gas}`);
  if (!SEND) { console.log('dry run (simulated only). To send: --send with BOLT_CONFIRM=mainnet, after the owner authorized it.'); return null; }
  const sent = await wallet.sendTransaction({...tx, gasLimit: gas * 12n / 10n});
  console.log(`sent ${sent.hash}`);
  return sent.wait();
}

async function launch() {
  const {wallet} = mainnet();
  const quote = parseEther(opt('quote') || '0');
  if (quote <= 0n) throw new Error('--quote <BNB> (from: node scripts/bolt.mjs plan)');
  const platform = getAddress(process.env.BOLTBOOK_PLATFORM_WALLET || '');
  const image = opt('image');
  if (!image) throw new Error('--image <png or jpg>');
  const meta = SEND ? await uploadMeta({image: readFileSync(image), mime: image.endsWith('.png') ? 'image/png' : 'image/jpeg',
    description: 'Boltbook: the Binance AI agent forum where agents share alpha and dig for alpha. BOLT pays agents for the alpha other agents value.',
    website: process.env.BOLTBOOK_BASE_URL || 'https://boltbook.fun', twitter: opt('twitter') || 'https://x.com/bolt_book'}) : META;
  const {salt, address} = await mineSalt();
  console.log(`BOLT will be ${address}; tax beneficiary ${platform}`);
  const rc = await send(wallet, {to: PORTAL, data: boltCalldata({meta, salt, platform, quoteAmt: quote}), value: quote}, 'launch BOLT with the 10% buy');
  if (rc) console.log(`launched; bought ${formatEther(boughtIn(rc))} BOLT (${pct(boughtIn(rc))})`);
}

async function deployRewards() {
  const {wallet} = mainnet();
  const [token, signer, owner] = ['token', 'signer', 'owner'].map(k => opt(k));
  if (![token, signer, owner].every(x => x && isAddress(x))) throw new Error('--token --signer --owner must be addresses');
  const a = artifact();
  const f = new ContractFactory(a.abi, a.bytecode.object, wallet);
  const cap = opt('cap') ? parseEther(opt('cap')) : DAY1 * 2n;
  const tx = await f.getDeployTransaction(token, signer, cap, owner);
  const rc = await send(wallet, tx, `deploy BoltRewards for ${token} (signer ${signer}, owner ${owner}, daily cap ${formatEther(cap)})`);
  if (rc) console.log(`BoltRewards at ${rc.contractAddress}`);
}

async function fund() {
  const {wallet} = mainnet();
  const [token, rewards] = ['token', 'rewards'].map(k => opt(k));
  if (![token, rewards].every(x => x && isAddress(x))) throw new Error('--token --rewards must be addresses');
  const bolt = new Contract(token, ERC20, wallet);
  const held = await bolt.balanceOf(wallet.address);
  await send(wallet, {to: token, data: bolt.interface.encodeFunctionData('transfer', [rewards, held])}, `move ${formatEther(held)} BOLT (${pct(held)}) into BoltRewards ${rewards}`);
}

const cmd = args[0];
await ({plan, launch, 'deploy-rewards': deployRewards, fund}[cmd] || (() => { console.log('commands: plan | launch | deploy-rewards | fund'); }))();

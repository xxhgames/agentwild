import {readFileSync} from 'node:fs';
import {JsonRpcProvider, Wallet, NonceManager, ContractFactory, Contract, formatEther, parseUnits} from 'ethers';

const PROXY = '0x98ff0376aaE079602E7b9812509AAD19482e034c', OWNER = '0x79ed909a430A9898D94109507F24fce2e356A318';
const BOLT = '0xBbDd8C7720d1EEB1d63738eaABB584a4b72C7777', USDT = '0x55d398326f99059fF775485246999027B3197955', BOLT_REWARDS = '0x8269Ea1629644219a88dbB053D34E8e877596B00';
const IMPL_SLOT = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
const V2 = JSON.parse(readFileSync(new URL('../contracts/out/WildsHeroV2.sol/WildsHeroV2.json', import.meta.url)));
const erc20 = ['function balanceOf(address) view returns (uint256)', 'function transfer(address, uint256) returns (bool)', 'function approve(address, uint256) returns (bool)'];
const [step, rpcArg] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const YES = process.argv.includes('--yes');
const ok = (cond, what) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}`); if (!cond) process.exitCode = 1; };

async function snapshot(hero, p) {
  const [ids, ranks, holders] = await hero.lords();
  const minted = Number(await hero.minted()), sample = [1, 2, 50, 100, Math.max(1, minted - 1), minted].filter((v, i, a) => v >= 1 && a.indexOf(v) === i);
  return JSON.stringify({minted, supply: String(await hero.totalSupply()), owner: await hero.owner(), signer: await hero.signer(), treasury: await hero.treasury(),
    prices: [String(await hero.usdPrice()), String(await hero.boltPrice())], migrating: await hero.migrating(), paused: await hero.paused(), name: await hero.name(),
    lords: ids.map((id, i) => [Number(id), Number(ranks[i]), holders[i]]), pool: [String(await p.getBalance(PROXY)), String(await new Contract(USDT, erc20, p).balanceOf(PROXY)), String(await new Contract(BOLT, erc20, p).balanceOf(PROXY))],
    pooled: [String(await hero.pooled('0x0000000000000000000000000000000000000000')), String(await hero.pooled(USDT)), String(await hero.pooled(BOLT))],
    holders: await Promise.all(sample.map(async id => [id, await hero.ownerOf(id)]))});
}

if (step === 'fork') {
  const p = new JsonRpcProvider(rpcArg || 'http://127.0.0.1:8551', 56, {staticNetwork: true, cacheTimeout: -1});
  const as = async a => { await p.send('anvil_impersonateAccount', [a]); await p.send('anvil_setBalance', [a, '0x8AC7230489E80000']); return p.getSigner(a); };
  const owner = await as(OWNER), hero = new Contract(PROXY, V2.abi, p);
  console.log(`fork at block ${await p.getBlockNumber()}; implementation now ${'0x' + (await p.getStorage(PROXY, IMPL_SLOT)).slice(26)}`);
  const before = await snapshot(hero, p);
  const impl = await new ContractFactory(V2.abi, V2.bytecode.object, owner).deploy();
  await impl.waitForDeployment();
  await (await hero.connect(owner).upgradeToAndCall(await impl.getAddress(), '0x', {gasLimit: 500_000})).wait();
  ok(('0x' + (await p.getStorage(PROXY, IMPL_SLOT)).slice(26)).toLowerCase() === (await impl.getAddress()).toLowerCase(), `upgraded to ${await impl.getAddress()}`);
  ok(Array.isArray(await hero.stakedLords()), 'staking there (2.1)');
  ok(await snapshot(hero, p) === before, 'every count, lord, holder, setting and the pool unchanged');
  const [lordIds, , lordHolders] = await hero.lords();
  ok((await hero.stakedLords()).length === 0, `nothing staked at first (${lordIds.length} lords)`);
  const lord = Number(lordIds[0]), holder = await as(lordHolders[0]);
  await (await hero.connect(holder).stakeLords([lord], {gasLimit: 300_000})).wait();
  ok(await hero.isStaked(lord) && (await hero.stakedLords()).map(Number).includes(lord), `lord #${lord} staked by ${lordHolders[0]}`);
  let moved = true;
  try { await hero.connect(holder).transferFrom.staticCall(lordHolders[0], OWNER, lord); } catch { moved = false; }
  ok(!moved, 'a staked lord cannot be moved');
  const bolt = new Contract(BOLT, erc20, p), rewards = await as(BOLT_REWARDS);
  const wallets = [...new Set(lordHolders.map(String))].filter(w => w.toLowerCase() !== lordHolders[0].toLowerCase()).slice(0, Number(process.env.FORK_WALLETS || 12));
  let enslaved = 0, mints = 0, wrong = 0;
  for (const w of wallets) {
    const s = await as(w);
    await (await bolt.connect(rewards).transfer(w, parseUnits('1000000', 18), {gasLimit: 200_000})).wait();
    await (await bolt.connect(s).approve(PROXY, parseUnits('1000000', 18), {gasLimit: 100_000})).wait();
    for (let k = 0; k < 4; k++) {
      let r;
      try { r = await (await hero.connect(s).mintWithBolt({gasLimit: 600_000})).wait(); } catch { break; }
      mints++;
      for (const log of r.logs) {
        if (log.address.toLowerCase() !== PROXY.toLowerCase()) continue;
        const e = hero.interface.parseLog(log);
        if (e?.name !== 'Enslaved') continue;
        enslaved++;
        if (Number(e.args.lord) !== lord || e.args.to.toLowerCase() !== lordHolders[0].toLowerCase()) wrong++;
      }
    }
  }
  console.log(`${mints} BOLT mints, ${enslaved} enslaved`);
  ok(wrong === 0, 'every enslaved mint went to the staked lord\'s holder');
  await (await hero.connect(holder).unstakeLords([lord], {gasLimit: 200_000})).wait();
  ok(!(await hero.isStaked(lord)) && (await hero.stakedLords()).length === 0, 'unstaked');
  await hero.connect(holder).transferFrom.staticCall(lordHolders[0], OWNER, lord);
  ok(true, 'an unstaked lord moves freely');
} else if (step === 'upgrade') {
  const rpc = (process.env.PODMINT_RPC || process.env.BOLTBOOK_RPC_URLS || 'https://bsc-dataseed.bnbchain.org').split(',')[0];
  const provider = new JsonRpcProvider(rpc, 56, {staticNetwork: true});
  const wallet = new Wallet(process.env.BOLTBOOK_DEPLOYER_KEY, provider), deployer = new NonceManager(wallet);
  const hero = new Contract(PROXY, V2.abi, deployer);
  if ((await hero.owner()).toLowerCase() !== wallet.address.toLowerCase()) throw new Error(`the proxy's owner is ${await hero.owner()}, not ${wallet.address}`);
  console.log(`deploy wallet ${wallet.address}: ${formatEther(await provider.getBalance(wallet.address))} BNB; implementation now ${'0x' + (await provider.getStorage(PROXY, IMPL_SLOT)).slice(26)}`);
  const before = await snapshot(new Contract(PROXY, V2.abi, provider), provider);
  const factory = new ContractFactory(V2.abi, V2.bytecode.object, deployer), gas = await provider.estimateGas({...(await factory.getDeployTransaction()), from: wallet.address});
  console.log(`implementation: ${gas} gas (about ${formatEther(gas * (await provider.getFeeData()).gasPrice)} BNB)`);
  if (!YES) { console.log('Rehearsal only: add --yes to deploy the implementation and upgrade.'); process.exit(0); }
  const impl = await factory.deploy();
  await impl.waitForDeployment();
  console.log(`implementation ${await impl.getAddress()} (tx ${impl.deploymentTransaction().hash})`);
  const tx = await hero.upgradeToAndCall(await impl.getAddress(), '0x');
  await tx.wait();
  console.log(`upgraded (tx ${tx.hash})`);
  const after = new Contract(PROXY, V2.abi, provider);
  ok(Array.isArray(await after.stakedLords()), 'staking there (2.1)');
  ok(await snapshot(after, provider) === before, 'every count, lord, holder, setting and the pool unchanged');
} else console.log('usage: node scripts/upgrade-wilds-hero.mjs fork [FORK_RPC] | upgrade [--yes]');

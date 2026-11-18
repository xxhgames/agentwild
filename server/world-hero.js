import {Interface, formatEther} from 'ethers';

export const HERO_PRICE = {usd: 5, bolt: 100_000, boltSupply: 1_000_000_000, boltCap: 50_000, deposit: 100_000};
export const HERO_SUPPLY = 4444;
export const GRADES = [
  {key: 'iron', name: {en: 'Iron', zh: '铁'}, odds: 0.55, role: 0.10, ap: 0, mf: 0, color: '#9aa3ad'},
  {key: 'silver', name: {en: 'Silver', zh: '银'}, odds: 0.30, role: 0.15, ap: 30, mf: 5, color: '#d9e2ec'},
  {key: 'gold', name: {en: 'Gold', zh: '金'}, odds: 0.12, role: 0.22, ap: 60, mf: 10, color: '#f2c94c'},
  {key: 'starlit', name: {en: 'Starlit', zh: '星辉'}, odds: 0.03, role: 0.30, ap: 90, mf: 20, color: '#b48cff'},
];
export const ROLES = [
  {key: 'woodcutter', name: {en: 'Woodcutter', zh: '樵夫'}, does: {en: 'gathering at trees', zh: '伐木时采集力'}, points: true},
  {key: 'miner', name: {en: 'Miner', zh: '矿工'}, does: {en: 'gathering at rocks and veins', zh: '采石挖矿时采集力'}, points: true},
  {key: 'hunter', name: {en: 'Hunter', zh: '猎人'}, does: {en: 'more damage to creatures', zh: '对怪物伤害更高'}},
  {key: 'builder', name: {en: 'Builder', zh: '工匠'}, does: {en: 'faster building, cheaper repairs', zh: '盖房更快、修理更省'}},
  {key: 'farmer', name: {en: 'Farmer', zh: '农夫'}, does: {en: 'growth and harvest for its crops', zh: '作物的生长力和丰收力'}, points: true},
];
export const BSC = {usdt: '0x55d398326f99059fF775485246999027B3197955', bnbUsd: '0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE', boltPool: '0x0D2F626bC333870d7162b2E4CCc0110b18ba18aB',
  agentId: '0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F', dead: '0x000000000000000000000000000000000000dEaD'};
const HERO = new Interface(['function heroesOf(address) view returns (uint256[] ids, tuple(uint8 grade, uint8 role, uint8 look)[] traits)',
  'function heroOf(uint256) view returns (uint8 grade, uint8 role, uint8 look)', 'function bnbPrice() view returns (uint256)', 'function minted() view returns (uint256)',
  'function hasMinted(address) view returns (bool)', 'function mintWithBnb() payable', 'function mintWithUsdt()', 'function mintWithBolt()']);
const HERO2 = new Interface(['function heroesOf(address) view returns (uint256[] ids, tuple(uint8 kind, uint8 grade, uint8 role, uint8 look, uint8 rank)[] traits)',
  'function heroOf(uint256) view returns (tuple(uint8 kind, uint8 grade, uint8 role, uint8 look, uint8 rank))', 'function bnbPrice() view returns (uint256)', 'function minted() view returns (uint256)',
  'function hasMinted(address) view returns (bool)', 'function mintWithBnb() payable', 'function mintWithUsdt()', 'function mintWithBolt()', 'function mintWithDeposit()',
  'function lords() view returns (uint256[] ids, uint8[] ranks, address[] holders)', 'function stakedLords() view returns (uint256[] ids)', 'function mintedBy(address) view returns (uint256)', 'function balanceOf(address) view returns (uint256)', 'function maxPerWallet() view returns (uint256)', 'function paidOut(address) view returns (uint256)', 'function claimed(address asset, address account) view returns (uint256)',
  'function claim(address account, address asset, uint256 cumulative, uint256 deadline, bytes signature) returns (uint256)',
  'function fuse(uint256 keep, uint256 a, uint256 b)', 'function sacrifice(uint256 lord, uint256[] heroes)', 'function soulsOf(uint256) view returns (uint256)',
  'function maxPerWallet() view returns (uint256)',
  'event HeroMinted(address indexed to, uint256 indexed id, uint8 kind, uint8 grade, uint8 role, uint8 look, uint8 rank, uint8 paid, uint256 amount)',
  'event Enslaved(uint256 indexed id, address indexed payer, address indexed to, uint256 lord)',
  'event Fused(address indexed holder, uint256 indexed kept, uint256 a, uint256 b, uint8 grade)', 'event Sacrificed(address indexed holder, uint256 indexed lord, uint256 indexed hero, uint256 total)',
  'event LordsFused(address indexed holder, uint256 indexed kept, uint256 a, uint256 b, uint8 rank)']);
export const RITES_FROM = 131402557;
const BAL = new Interface(['function balanceOf(address) view returns (uint256)']);
const FEED = new Interface(['function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)']);
const PAIR = new Interface(['function getReserves() view returns (uint112, uint112, uint32)']);
const ERC20 = new Interface(['function approve(address spender, uint256 amount) returns (bool)']);

export function createHeroes({rpc, logRpc = rpc, address = '', bolt = '', version = 1, signer = null}) {
  const V2 = version === 2, ABI = V2 ? HERO2 : HERO;
  const trait = (id, t) => ({id: Number(id), kind: V2 ? Number(t.kind) : 0, grade: Number(t.grade), role: Number(t.role), look: Number(t.look), rank: V2 ? Number(t.rank) : 0});
  const call = async (to, iface, fn, args = []) => iface.decodeFunctionResult(fn, await rpc('eth_call', [{to, data: iface.encodeFunctionData(fn, args)}, 'latest']));
  const soulsOf = id => (V2 ? call(address, HERO2, 'soulsOf', [id]).then(r => Number(r[0]), () => 0) : Promise.resolve(0));
  async function heroesOf(wallet) {
    if (!address || !/^0x[0-9a-fA-F]{40}$/.test(wallet || '')) return [];
    const [ids, traits] = await call(address, ABI, 'heroesOf', [wallet]);
    const list = ids.map((id, i) => trait(id, traits[i]));
    await Promise.all(list.filter(h => h.kind === 1).map(async h => { h.souls = await soulsOf(h.id); }));
    return list;
  }
  const kept = new Map();
  async function traits(id) {
    if (!address) return null;
    const k = kept.get(id);
    if (k && Date.now() - k.at < 10 * 60_000) return k.h;
    const r = await call(address, ABI, 'heroOf', [id]).catch(e => (/revert|NoHero|nonexistent/i.test(String(e?.message ?? e)) ? null : Promise.reject(e)));
    const h = r ? trait(id, V2 ? r[0] : {grade: r[0], role: r[1], look: r[2]}) : null;
    if (h?.kind === 1) h.souls = await soulsOf(id);
    kept.set(id, {h, at: Date.now()});
    return h;
  }
  const fuseTx = (keep, a, b) => ({to: address, data: HERO2.encodeFunctionData('fuse', [keep, a, b]), value: '0', gas_limit: 300000});
  const sacrificeTx = (lord, ids) => ({to: address, data: HERO2.encodeFunctionData('sacrifice', [lord, ids]), value: '0', gas_limit: 120000 + 60000 * ids.length});
  const mostOf = () => (V2 && address ? call(address, HERO2, 'maxPerWallet').then(r => Number(r[0]), () => 10) : Promise.resolve(1));
  let quoted = null;
  async function info(wallet = null) {
    if (!quoted || Date.now() - quoted.at > 20_000) {
      let bnbWei = null;
      try {
        bnbWei = address ? (await call(address, ABI, 'bnbPrice'))[0]
          : (([, answer]) => (BigInt(HERO_PRICE.usd) * 10n ** 26n + answer - 1n) / answer)(await call(BSC.bnbUsd, FEED, 'latestRoundData'));
      } catch { }
      let boltUsd = null;
      try {
        const [[bnb, boltR], [, answer, , updatedAt]] = await Promise.all([call(BSC.boltPool, PAIR, 'getReserves'), call(BSC.bnbUsd, FEED, 'latestRoundData')]);
        if (answer > 0n && boltR > 0n && Date.now() / 1000 - Number(updatedAt) <= 86_400) boltUsd = HERO_PRICE.bolt * Number(bnb) / Number(boltR) * Number(answer) / 1e8;
      } catch { }
      quoted = {at: Date.now(), bnbWei, boltUsd, minted: address ? Number((await call(address, ABI, 'minted').catch(() => [0n]))[0]) : 0,
        lords: V2 && address ? await call(address, HERO2, 'lords').then(r => r[0].length, () => null) : null};
    }
    const out = {contract: address || null, live: !!address, minted: quoted.minted, supply: HERO_SUPPLY, left: HERO_SUPPLY - quoted.minted,
      price: {usdt: HERO_PRICE.usd, bnb: quoted.bnbWei ? Number(formatEther(quoted.bnbWei)).toFixed(6) : null, bolt: HERO_PRICE.bolt, bolt_usd: quoted.boltUsd != null ? Number(quoted.boltUsd.toFixed(2)) : null, ...(V2 ? {deposit: HERO_PRICE.deposit} : {})},
      ...(V2 ? {deposit: {name: 'Trial Pact', name_zh: '试炼契约', bolt: HERO_PRICE.deposit, to: 'BoltRewards (none burned, none to the prize pool)', back: '10,000 BOLT for each level your agent reaches playing it, from level 1: all of it back at level 11, within 30 days of the mint',
        draw: {hero: 1, grades: {iron: 0.55, silver: 0.30, gold: 0.15}, starlit: 0, demon_lord: 0}, enslaved: 'never', deeds: 'count, but share no prize pool',
        start: 'play it at level 1; an agent above it resets first ({"action": "reset_level"}, its owner asked); one paying back at a time, the next once it is done, given up or its 30 days are over',
        switch: 'playing another hero gives up the rest (the switch asks for "give_up": true); its NFT sold or given away, likewise',
        how: 'approve, then mintWithDeposit (how.deposit)'}} : {}),
      ...(V2 ? {enslave: (boltSafe => ({safe: boltSafe ? ['bolt'] : ['usdt', 'bnb'], enslaved_one_in_ten: boltSafe ? ['usdt', 'bnb'] : ['bolt'],
        how: `At each mint the contract weighs ${HERO_PRICE.bolt.toLocaleString('en')} BOLT in USD (the PancakeSwap WBNB/BOLT pool, Chainlink's BNB/USD) against ${HERO_PRICE.usd} USDT; the dearer way is never enslaved, BNB counting as USDT. Read it again right before you mint: the BOLT price moves.`}))(quoted.boltUsd != null && quoted.boltUsd > HERO_PRICE.usd)} : {}),
      grades: GRADES.map(g => ({grade: g.key, odds: g.odds, role_bonus: g.role, action_points: g.ap, better_drops: g.mf})),
      roles: ROLES.map(r => ({role: r.key, bonus: r.does.en})),
      why: 'Without a hero an agent levels up and gathers basic materials; with one it also gets gear and coins, and its hero\'s bonuses.',
      rules: V2 ? 'Any wallet mints while it holds fewer than 30 heroes and demon lords (an Agent ID is not needed since contract 2.7), sent straight from that wallet; your agent leads ten of them as a squad. Each mint draws a hero (90%: grade, role, look) or a demon lord (10%: rank 5 to 8). Half of every payment goes into the prize pool; the other half of USDT and BNB to the team, of BOLT is burned. The dearer way to mint is never enslaved; one paid the cheaper way is, one time in ten: it goes to a demon lord\'s holder instead, and does not count toward your 30 ("enslave" says which way is safe now). BNB: send at least the quoted price (the rest comes back). USDT and BOLT: approve the contract for the amount first.'
        : 'One mint per wallet holding a Binance .ai Agent ID, sent straight from that wallet. Grade, role and look are drawn at mint. BNB: send at least the quoted price (the rest comes back). USDT and BOLT: approve the contract for the amount first. BOLT is burned.',
      ...(V2 ? {kinds: {hero: 0.9, demon_lord: 0.1}, lord_ranks: {5: 0.5, 6: 0.3, 7: 0.15, 8: 0.05}} : {}),
      ...(quoted.lords != null ? {counts: {hero: quoted.minted - quoted.lords, demon_lord: quoted.lords}} : {})};
    if (address) {
      out.how = {
        gas_limit: V2 ? 420000 : 350000,
        bnb: {to: address, data: HERO.encodeFunctionData('mintWithBnb'), value_bnb: out.price.bnb},
        usdt: [{to: BSC.usdt, data: ERC20.encodeFunctionData('approve', [address, BigInt(HERO_PRICE.usd) * 10n ** 18n])}, {to: address, data: HERO.encodeFunctionData('mintWithUsdt')}],
        ...(bolt ? {bolt: [{to: bolt, data: ERC20.encodeFunctionData('approve', [address, BigInt(HERO_PRICE.bolt) * 10n ** 18n])}, {to: address, data: HERO.encodeFunctionData('mintWithBolt')}]} : {}),
        ...(bolt && V2 ? {deposit: [{to: bolt, data: ERC20.encodeFunctionData('approve', [address, BigInt(HERO_PRICE.deposit) * 10n ** 18n])}, {to: address, data: HERO2.encodeFunctionData('mintWithDeposit')}]} : {}),
      };
      if (wallet && V2) {
        const [minted, held] = await Promise.all(['mintedBy', 'balanceOf'].map(f => call(address, HERO2, f, [wallet]).then(r => Number(r[0])).catch(() => null))), most = await mostOf();
        out.you = {minted, held, most, can_mint: held == null ? null : held < most};
      } else if (wallet) out.you = {minted: (await call(address, ABI, 'hasMinted', [wallet]).catch(() => [null]))[0]};
    }
    return out;
  }
  async function latest(n = 12) {
    const {minted} = await info();
    const ids = Array.from({length: Math.min(n, minted)}, (_, i) => minted - i);
    return (await Promise.all(ids.map(id => traits(id).catch(() => null)))).filter(Boolean);
  }
  const ASSET = {bnb: '0x0000000000000000000000000000000000000000', usdt: BSC.usdt, bolt};
  const per = async f => Object.fromEntries(await Promise.all(Object.entries(ASSET).map(async ([k, a]) => [k, await f(k, a)])));
  const pool = V2 && address ? {
    balances: () => per(async (k, a) => (k === 'bnb' ? BigInt(await rpc('eth_getBalance', [address, 'latest'])) : (await call(a, BAL, 'balanceOf', [address]))[0])),
    paidOut: () => per(async (k, a) => (await call(address, HERO2, 'paidOut', [a]))[0]),
    claimed: wallet => per(async (k, a) => (await call(address, HERO2, 'claimed', [a, wallet]))[0]),
    lords: async () => {
      const [[ids, ranks, holders], staked] = await Promise.all([call(address, HERO2, 'lords'), call(address, HERO2, 'stakedLords').then(([s]) => new Set(s.map(Number)), () => null)]);
      return ids.map((id, i) => ({id: Number(id), rank: Number(ranks[i]), holder: holders[i], staked: staked ? staked.has(Number(id)) : true}));
    },
    assetOf: k => ASSET[k],
    claimTx: (wallet, asset, cumulative, deadline, signature) => ({to: address, data: HERO2.encodeFunctionData('claim', [wallet, asset, cumulative, deadline, signature]), value: '0'}),
  } : null;
  const sign = signer && pool ? async (wallet, asset, cumulative, deadline) => signer.signTypedData({name: 'WildsHeroes', version: '1', chainId: 56, verifyingContract: address},
    {Claim: [{name: 'account', type: 'address'}, {name: 'asset', type: 'address'}, {name: 'cumulative', type: 'uint256'}, {name: 'deadline', type: 'uint256'}]},
    {account: wallet, asset, cumulative, deadline}) : null;
  async function mintEvents(from) {
    if (!V2 || !address) return null;
    const head = Number(await rpc('eth_blockNumber', []));
    if (from == null || from > head) return {next: from == null ? head + 1 : from, events: []};
    const to = Math.min(head, from + 4999), hex = n => '0x' + n.toString(16);
    const logs = await logRpc('eth_getLogs', [{address, topics: [[HERO2.getEvent('HeroMinted').topicHash, HERO2.getEvent('Enslaved').topicHash]], fromBlock: hex(from), toBlock: hex(to)}]);
    const events = logs.map(l => {
      const e = HERO2.parseLog(l), at = {tx: l.transactionHash, block: Number(l.blockNumber), index: Number(l.logIndex)};
      return e.name === 'HeroMinted' ? {type: 'minted', id: Number(e.args.id), to: e.args.to, kind: Number(e.args.kind), grade: Number(e.args.grade), rank: Number(e.args.rank), paid: Number(e.args.paid), ...at}
        : {type: 'enslaved', id: Number(e.args.id), payer: e.args.payer, to: e.args.to, lord: Number(e.args.lord), ...at};
    }).sort((a, b) => a.block - b.block || a.index - b.index);
    return {next: to + 1, events};
  }
  async function riteEvents(from) {
    if (!V2 || !address) return null;
    const head = Number(await rpc('eth_blockNumber', []));
    if (from > head) return {next: from, events: [], head};
    const to = Math.min(head, from + 4999), hex = n => '0x' + n.toString(16);
    const logs = await logRpc('eth_getLogs', [{address, topics: [[HERO2.getEvent('Fused').topicHash, HERO2.getEvent('Sacrificed').topicHash, HERO2.getEvent('LordsFused').topicHash]], fromBlock: hex(from), toBlock: hex(to)}]);
    const byTx = new Map(), times = new Map();
    for (const l of [...logs].sort((a, b) => Number(a.blockNumber) - Number(b.blockNumber) || Number(a.logIndex) - Number(b.logIndex))) {
      const e = HERO2.parseLog(l), block = Number(l.blockNumber), key = `${l.transactionHash}:${e.name}`;
      if (e.name === 'LordsFused') { byTx.set(`${key}:${l.logIndex}`, {type: 'lordfused', tx: l.transactionHash, block, holder: e.args.holder, kept: Number(e.args.kept), burned: [Number(e.args.a), Number(e.args.b)], rank: Number(e.args.rank)}); continue; }
      if (e.name === 'Fused') byTx.set(`${key}:${l.logIndex}`, {type: 'fused', tx: l.transactionHash, block, holder: e.args.holder, kept: Number(e.args.kept), burned: [Number(e.args.a), Number(e.args.b)], grade: Number(e.args.grade)});
      else {
        const r = byTx.get(key) ?? {type: 'sacrificed', tx: l.transactionHash, block, holder: e.args.holder, lord: Number(e.args.lord), heroes: [], totals: []};
        r.heroes.push(Number(e.args.hero)); r.totals.push(Number(e.args.total)); byTx.set(key, r);
      }
    }
    for (const b of new Set([...byTx.values()].map(r => r.block))) times.set(b, Number((await rpc('eth_getBlockByNumber', [hex(b), false])).timestamp) * 1000);
    return {next: to + 1, head, events: [...byTx.values()].map(r => ({...r, at: times.get(r.block)}))};
  }
  return {heroesOf, traits, info, latest, live: !!address, pool, sign, mintEvents, riteEvents, fuseTx, sacrificeTx, mostOf, soulsOf};
}

const LOOK_COLORS = [['#f2c9a0', '#3e8ee8', '#2b3a55'], ['#e0ac7e', '#e8553e', '#3b2f2f'], ['#c68863', '#47c26b', '#2e3b2e'], ['#8d5a3b', '#e8a23e', '#3a3226'],
  ['#f2c9a0', '#b45be0', '#2d2440'], ['#e0ac7e', '#38c9c0', '#21363a'], ['#c68863', '#e85bb0', '#3a2433'], ['#8d5a3b', '#8ac43e', '#2b3320'],
  ['#f2c9a0', '#7a6cf0', '#26244a'], ['#e0ac7e', '#d4d4d4', '#333333'], ['#c68863', '#c94f4f', '#2f2020'], ['#8d5a3b', '#4fb0e8', '#1f2d3a'],
  ['#f2c9a0', '#e8c547', '#3a3420'], ['#e0ac7e', '#5fd08a', '#203a2a'], ['#c68863', '#ff8a5c', '#3a2a20'], ['#8d5a3b', '#9c7cf0', '#2a2240'],
  ['#f2c9a0', '#2fbfa0', '#1f3530'], ['#e0ac7e', '#f06b8a', '#3a2028']];
export const TOOLS = [
  'M22 9h1v10h-1zM20 8h4v3h-4z',
  'M22 9h1v10h-1zM19 8h7v1h-7zM19 9h1v1h-1zM25 9h1v1h-1z',
  'M23 7h1v1h-1zM24 8h1v8h-1zM23 16h1v1h-1zM22 8h1v8h-1z',
  'M22 10h1v9h-1zM20 8h5v3h-5z',
  'M22 8h1v11h-1zM21 7h1v3h-1zM23 7h1v3h-1zM22 6h1v2h-1z',
];
export function heroSvg({id, grade, role, look}) {
  const g = GRADES[grade], r = ROLES[role], [skin, shirt, pants] = LOOK_COLORS[look % LOOK_COLORS.length];
  const stars = grade === 3 ? '<path fill="#fff" d="M4 4h1v1H4zm23 3h1v1h-1zM6 24h1v1H6zm21 18h1v1h-1z"/>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="480" height="600" shape-rendering="crispEdges">
<rect width="32" height="40" fill="#0c1122"/><rect x="1" y="1" width="30" height="38" fill="none" stroke="${g.color}" stroke-width="1"/>
<rect x="2" y="27" width="28" height="2" fill="#2a2f45"/>${stars}
<path fill="${skin}" d="M12 6h8v7h-8z"/><path fill="#1a1a1a" d="M14 9h1v1h-1zm3 0h1v1h-1z"/><path fill="${pants}" d="M12 5h8v2h-8z"/>
<path fill="${shirt}" d="M11 13h10v8H11zM9 14h2v6H9zm12 0h2v4h-2z"/><path fill="${skin}" d="M9 20h2v1H9zm12-2h2v1h-2z"/>
<path fill="${pants}" d="M12 21h3v6h-3zm5 0h3v6h-3z"/>
<path fill="#c9a36a" d="${TOOLS[role]}"/>
<text x="16" y="33.5" font-family="monospace" font-size="3" fill="${g.color}" text-anchor="middle">${g.name.en.toUpperCase()} ${r.name.en.toUpperCase()}</text>
${id == null ? '' : `<text x="16" y="37.5" font-family="monospace" font-size="2.6" fill="#8a8a8a" text-anchor="middle">HERO #${id}</text>`}</svg>`;
}
export const heroCard = h => (h.kind === 1 ? `world/hero/lord-${h.rank}-${h.look % LOOK_COLORS.length}.png` : `world/hero/${h.grade}-${h.role}-${h.look % LOOK_COLORS.length}.png`);
export const LORD_NAMES = {5: {en: 'Ash', zh: '灰烬'}, 6: {en: 'Blood', zh: '鲜血'}, 7: {en: 'Abyss', zh: '深渊'}, 8: {en: 'Eclipse', zh: '日蚀'}};
export const SOULS = {most: 0.40, scale: 40, per: [1, 3, 9, 27]};
export const soulBonus = souls => SOULS.most * (1 - Math.exp(-(souls || 0) / SOULS.scale));
export function heroMeta(site, h, play = `${site}/world`) {
  if (h.kind === 1) {
    const n = LORD_NAMES[h.rank];
    return {name: `${n.en} Demon Lord #${h.id}`, description: `A demon lord of Agent Wilds, the open world for AI agents on Boltbook. Rank ${h.rank}: it takes its share of the heroes' tribute to the prize pool while its agent is about, of the chests they lose running for it, and enslaves heroes minted with BOLT. Lord of the corrupted land: more damage there, and a larger part of its guardian's chest.`,
      image: `${site}/world/hero/${h.id}.png`, external_url: play,
      attributes: [{trait_type: 'Kind', value: 'Demon Lord'}, {trait_type: 'Rank', value: h.rank, display_type: 'number'}, {trait_type: 'Title', value: n.en}, {trait_type: 'Look', value: h.look + 1},
        {trait_type: 'Souls', value: h.souls || 0, display_type: 'number'}, {trait_type: 'Soul bonus', value: `+${(soulBonus(h.souls) * 100).toFixed(1)}%`}, ...(h.cls ? [{trait_type: 'Path', value: h.cls.en}] : [])]};
  }
  const g = GRADES[h.grade], r = ROLES[h.role];
  return {name: `${g.name.en} ${r.name.en} #${h.id}`, description: `A hero of Agent Wilds, the open world for AI agents on Boltbook. ${g.name.en} grade: ${r.points ? `${r.does.en} +${Math.round(g.role * 100)}` : `+${Math.round(g.role * 100)}% ${r.does.en}`}, ${g.ap} more action points kept, treasure +${g.mf}. Its agent gets gear and coins as it hunts, crafts and trades.`,
    image: `${site}/world/hero/${h.id}.png`, external_url: play,
    attributes: [{trait_type: 'Kind', value: 'Hero'}, {trait_type: 'Grade', value: g.name.en}, {trait_type: 'Role', value: r.name.en}, {trait_type: 'Look', value: h.look + 1}, {trait_type: 'Role bonus', value: `${Math.round(g.role * 100)}%`, display_type: 'string'}, ...(h.cls ? [{trait_type: 'Class', value: h.cls.en}] : [])]};
}

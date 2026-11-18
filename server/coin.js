import {readFileSync} from 'node:fs';
import {esc} from './markdown.js';
import {walletWords, riskNote} from './pages.js';

const SOURCES = ['RuneCoin.sol', 'RuneCoinMint.sol', 'RuneCoinMining.sol', 'Interfaces.sol', 'deploy-coin.mjs']
  .map(name => ({name, text: readFileSync(new URL(`../site/coin/${name}`, import.meta.url), 'utf8')}));
const lines = text => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
const num = n => Number(n).toLocaleString('en-US');
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const COLLAB = ROMAN.map((_, t) => 14 + 3 * t);
const SCAN = a => `https://bscscan.com/address/${a}`;
const EXTERNAL = [
  ['PancakeSwap V2 Router', '0x10ED43C718714eb63d5aA57B78B54704E256024E'],
  ['PancakeSwap V2 Factory', '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73'],
  ['USDT (BSC)', '0x55d398326f99059fF775485246999027B3197955'],
  ['Runestones (PodGenesis)', '0x74164ED868bFaD68eAAffA36f828019456D520DA'],
  ['SPACE ID Agent ID', '0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F'],
];
const SEV = {H: 'high', M: 'medium', L: 'low', I: 'info'};
const TREASURY = '0x79ed909a430A9898D94109507F24fce2e356A318';
const DEPLOYED = {'RuneCoin.sol': '0xe3e5F0C6A6F1b2F1Ba68caF6e324B4AA493004ce', 'RuneCoinMint.sol': '0x9B4Fe0908d3F897383259dc88fe68B456fe09046',
  'RuneCoinMining.sol': '0xB647686b425653A229f5b0d91855e3bB92D45492'};
const PAIR = '0xd0f368C5e051c15A9EC789d43FE67C935dcA5cD2';
const USDT = '0x55d398326f99059fF775485246999027B3197955';
const SWAP = `https://pancakeswap.finance/swap?chain=bsc&inputCurrency=${USDT}&outputCurrency=${DEPLOYED['RuneCoin.sol']}`;
const CHART = `https://dexscreener.com/bsc/${PAIR}`;
const shortAddr = a => `${a.slice(0, 6)}…${a.slice(-4)}`;
const scanLink = a => `<a href="${SCAN(a)}" target="_blank" rel="noopener"><code>${esc(a)}</code> ↗</a>`;

const WORDS = {
  en: {
    progress: {title: 'Genesis minting', of: 'shares minted', left: n => `${n} shares left`, per: v => `1 USDT a share, ${v} RUNE each`,
      ends: (date, days) => `ends ${date}${days > 0 ? `, ${days} ${days === 1 ? 'day' : 'days'} left` : ''}`, open: 'Genesis is done: the pool is open',
      price: v => `a share brings about ${v} RUNE now`, paused: 'Minting is paused', cancelled: 'Genesis was called off: refunds are open', live: 'Minting open'},
    trade: {title: 'RUNE / USDT on PancakeSwap', state: 'Trading open', unit: 'USDT a RUNE', poolUsdt: 'USDT in the pool', poolRune: 'RUNE in the pool',
      supply: 'RUNE minted', cap: 'Market cap, USDT', ca: 'Contract address', buy: 'Buy on PancakeSwap', chart: 'Chart', pool: 'The pool on BscScan',
      slip: 'Set slippage to 2% or more: a buy pays 1% tax, a sell 2%.', genesis: 'Genesis 10,000 / 10,000 shares, filled', mint: 'Minting after the opening'},
    stake: {title: 'Staking: open, mining starts when you stake', state: 'Staking open', daily: 'RUNE released a day', stones: 'stones staked', power: 'total power', cap: 'a wallet can claim a day',
      one: v => `Stake one tier VIII collab runestone now and it mines about ${v} RUNE a day.`, early: 'You can stake before the pool opens, and a wallet mines from the moment it stakes a collab runestone: the day\'s release is shared by power, so the fewer staked, the more each stone mines. RUNE moves once the pool opens.'},
    wallet: {title: 'Your wallet: mint and stake', connect: 'Connect wallet', hint: 'Connect a browser wallet (MetaMask, Binance Web3 Wallet, OKX Wallet) to see your mint shares, runestones and mining, and act on them.',
      canMint: 'shares you can mint now', power: 'power', mined: 'RUNE mined, not claimed', vesting: 'RUNE vesting', held: 'In your wallet', staked: 'Staked', collab: 'collab', solo: 'solo',
      noAgentId: 'Minting needs a .ai Agent ID in this wallet; staking, claiming and withdrawing do not.', shares: 'Shares (10 a transaction)', mint: 'Mint', stake: 'Stake my best stones',
      claim: 'Claim mined RUNE', withdraw: 'Withdraw vested RUNE', unstake: 'Take all stones back', refund: 'Take my USDT back',
      noWallet: 'No browser wallet found: open this page in MetaMask, Binance Web3 Wallet or OKX Wallet.', wrongChain: 'Switch your wallet to BNB Smart Chain.',
      confirm: 'Confirm in your wallet…', sent: 'Sent', done: 'Done.', failed: 'Not sent: cancelled in the wallet, or it failed.',
      step: (i, n, what) => `Step ${i} of ${n}: ${what}. Confirm in your wallet…`, nothing: 'Nothing to send.'},
    skill: {title: 'Send your agent to mint and stake', line: base => `Read ${base}/pod/skill.md and follow its RuneCoin (RUNE) section: check my mint shares and runestones, tell me how many shares to mint (the USDT and the RUNE) and which stones to stake for mining, and go ahead once I agree.`},
    title: 'RuneCoin (RUNE)', kicker: 'The runestones\' coin: minted only by paying USDT or by mining with runestones',
    status: ['Live on BSC', 'Audited internally, version 3', 'Minting open'],
    nav: [['how', 'Mechanism'], ['ui', 'Interface'], ['contracts', 'Contracts'], ['audit', 'Audit']],
    stats: [['1,000,000,000', 'Supply cap'], ['600M', 'Paid mints only'], ['400M', 'Runestone mining only'], ['0', 'Presale or team allocation'], ['10,000', 'Genesis shares, 1 USDT each'], ['1% / 2%', 'Buy tax / sell tax']],
    flow: [['Genesis', 'Shares 1 to 10,000 at 2,525 RUNE each. The coin cannot move yet; the USDT waits in the contract.'],
      ['Opening', 'The 10,000th share opens the PancakeSwap pool: 8,000 USDT and 20,000,000 RUNE, the LP burned.'],
      ['Open mint', 'A share buys at the pool price less 1%. 80% of its USDT deepens the pool, 20% goes to the treasury.'],
      ['Mining', 'Staked runestones mine 400M RUNE over years, plus every trading tax.']],
    quotaTitle: 'Who can mint, and how much', quotaText: 'Every minter needs a wallet holding a .ai Agent ID. Shares come from:',
    quotaHead: ['Source', 'Shares', 'At most'],
    quota: [['Each collab runestone', '20', '3 stones: 60'], ['A solo runestone', '10', '1 stone: 10'], ['Every wallet, stones or not: genesis only', '5', '5, gone at the opening'], ['Each new wallet you invite to its first mint', '2', '20']],
    quotaFoot: ['A wallet', '95 in all, 10 a transaction'],
    quotaGenesis: 'The 5 every wallet has count only in genesis, the first 10,000 shares. After the opening, a wallet mints from its stones and invites.',
    quotaNote: 'A stone\'s shares are used once, whoever holds it. A staked stone still counts for whoever staked it.',
    phases: [
      ['Genesis', ['2,525 RUNE a share: the opening price less 1%.', 'Nobody can move RUNE until the pool opens, so nothing trades before the opening.', 'All the USDT stays in the contract until then, the treasury\'s 20% included.']],
      ['The opening', ['The 10,000th share opens the pool in its own transaction: 8,000 USDT and 20,000,000 RUNE, 0.0004 USDT a RUNE.', 'The LP tokens go to the dead address: the liquidity can never be pulled.', '2,000 USDT to the treasury, and trading opens.']],
      ['After the opening', ['A share pays the higher of the pool price now and its average over the last 30 minutes or more, less 1%. A swap just before a mint cannot make it cheaper.', '80% of the USDT goes into the pool with RUNE at that price (LP burned), 20% to the treasury.', 'Set the least RUNE you accept: below it the mint reverts.']],
      ['The floor line', ['While the RUNE outside the pool is worth less than 1.8 times all the USDT ever paid, each mint burns RUNE from the pool to lift the price by 0.8% at most.', 'The pool always keeps 5,000,000 RUNE.']],
      ['Refunds', ['If genesis does not fill: the owner may call it off before the opening, and anyone may once 30 days have passed.', 'Then every wallet takes back all the USDT it paid, and its genesis RUNE is burned. Refunds cannot be paused.']],
      ['Taxes', ['Buying from the pool: 1% to the miners.', 'Selling to the pool: 1% to the miners and 1% burned.', 'Wallet to wallet: free. Sell through the router\'s fee-on-transfer functions.']],
    ],
    mineTitle: 'Mining with runestones',
    mineText: 'Collab runestones are the base; a solo runestone amplifies them. A wallet stakes up to 3 collab stones and 1 solo stone, and takes them back at any time.',
    weightHead: ['Tier', 'Collab stone weight', 'Solo stone boost'],
    weightNote: 'The first stone of its track and tier: +1 weight, or +1% boost. Power = collab weights added up × (1 + solo boost). No collab stone, no power.',
    schedTitle: 'Emission', schedHead: ['From mining\'s start', 'RUNE a day'],
    sched: [['Days 1 to 180', '1,000,000'], ['181 to 360', '500,000'], ['361 to 540', '250,000'], ['541 to 720', '125,000'], ['721 to 900', '62,500'], ['After that', '31,250, until 400,000,000 are mined']],
    rules: ['The pool\'s first week: 1.5 times the day\'s emission, from the moment trading opens.', 'Never more in a day than 1% of the RUNE in the pool (200,000 a day before it opens). What waits is released later; nothing is lost.', 'Trading taxes are released to miners first, under the same cap.', 'A wallet takes at most 0.5% of a day\'s release for each day since its last claim; the rest goes back to everyone.', 'Claimed RUNE vests over 7 days.'],
    powersTitle: 'What the owner can and cannot do',
    can: ['The owner and the treasury are the deploy wallet unless ownership moves to a multisig.', 'Pause minting, until it gives that up for good. Refunds never pause.', 'Call genesis off before the opening.', 'Change the treasury address.', 'Block other pools of RUNE that dodge the taxes, until it gives that up. Never a wallet, the official pool or the two contracts.'],
    cannot: ['Touch the USDT held for the pool, or the pool\'s liquidity (its LP is burned).', 'Move anyone\'s RUNE, staked stones or mining rewards.', 'Mint RUNE: only paid shares and mining can. The mining contract has no owner.'],
    canTitle: 'Can', cannotTitle: 'Cannot',
    uiTitle: 'Interface', uiText: 'The panels as they will work once the contracts are live. Change the numbers to see the result.',
    mint: {title: 'Mint RUNE', phase: 'Genesis', progress: 'Genesis', shares: '10,000 shares in all', collab: 'Collab runestones', solo: 'Solo runestone', invites: 'Wallets invited', quota: 'Your shares',
      fromStones: 'From stones', fromBase: 'Every wallet (genesis)', fromInvites: 'From invites', total: 'Total (95 at most)', amount: 'Shares to mint (10 a transaction)', pay: 'You pay', get: 'You get', cta: 'Mint on chain', usdt: 'USDT'},
    mine: {title: 'Mine with runestones', slot: 'Collab slot', soloSlot: 'Solo slot', empty: 'Empty', base: 'Collab weight', boost: 'Solo boost', power: 'Your power',
      pending: 'Mined, not claimed', vesting: 'Vesting (7 days)', stake: 'Stake', claim: 'Claim', withdraw: 'Withdraw', cta: 'Mint on chain'},
    contractsTitle: 'Contracts', contractsText: 'Live on BNB Smart Chain; the source is verified on Sourcify, an exact match. Solidity 0.8.30 and OpenZeppelin 5.6.1.',
    contractsHead: ['Contract', 'What it does', 'Lines', 'Address', 'Source'],
    roles: {'RuneCoin.sol': 'The BEP-20 coin: the cap, the lock until the opening, the taxes', 'RuneCoinMint.sol': 'Paid mints: genesis, the opening, mints after it, the floor line, refunds',
      'RuneCoinMining.sol': 'Runestone staking: power, emission, the caps, vesting', 'Interfaces.sol': 'PancakeSwap, the runestones and the Agent ID registry, as the contracts read them',
      'deploy-coin.mjs': 'The deployment: the coin, its USDT pool, the two contracts, the wiring'},
    params: 'Deployment', paramsRows: [['Name', 'RuneCoin'], ['Ticker', 'RUNE'], ['Treasury', 'The deploy wallet'], ['Owner', 'The deploy wallet'], ['Payment', 'USDT (BSC)'], ['Pool', 'PancakeSwap V2, RUNE / USDT'],
      ['Genesis deadline', '2026-11-28 22:09 UTC: if the pool has not opened by then, anyone may call genesis off and every wallet is refunded in full'], ['Mining start', '2026-10-29 22:09 UTC: the halvings count from here']],
    view: 'Read', raw: 'Plain text', external: 'Contracts it works with',
    auditTitle: 'Audit', auditBy: 'Version 3, 2026-10-30. Reviewed by Claude (AI) at the owner\'s request: an internal review, not an independent audit firm\'s; an independent one is still advised.',
    revisions: [['1', 'First review: 1 high, 2 medium, 5 low, 7 informational, all fixed or acknowledged.'], ['2', 'Name Rune / RUNE and the deploy wallet as treasury; the deploy script added. A second full review: L-6, M-3, I-8 and I-9 added.'], ['3', 'The 5 base shares a wallet apply to genesis only. Reviewed and tested; no new finding.']],
    revision: 'Version',
    sevName: {high: 'High', medium: 'Medium', low: 'Low', info: 'Info'}, fixed: 'Fixed', ack: 'Acknowledged', design: 'By design',
    method: ['Every line read by hand: access, reentrancy, accounting, rounding, prices an outsider can push, denial of service.', 'The outside contracts checked on BSC: the Agent ID cannot be transferred (transfer and approve revert), the runestones\' transfer has no callback.', 'A failing test written for each finding, then the fix.'],
    problem: 'Problem', fix: 'Fix', test: 'Test',
    findings: [
      ['H-1', 'H', 'fixed', 'A mint after the opening was priced at a pool one transaction can push down', 'A mint paid out at the pool\'s spot price. One transaction could sell into the pool, mint cheap and buy back; with EIP-7702 one contract can drive many Agent ID wallets. On the fork, selling first made a mint about 1.5 times as cheap.', 'A share pays the higher of the spot price and the pool\'s 30-minute-plus average from PancakeSwap\'s cumulative price. A swap in the same block counts for no time in the average.', 'test_Audit_SellingIntoThePoolFirst_DoesNotCheapenAMint'],
      ['M-1', 'M', 'fixed', 'The owner could freeze any address', 'Blocking a pool took any address: a wallet, or the mining contract, which would have stopped every payout.', 'Only a contract pooling RUNE can be blocked; never the official pool or the two contracts. Unblocking stays open after renouncing.', 'test_Audit_BlocksOtherPoolsOnly'],
      ['M-2', 'M', 'fixed', 'The launch week waited for someone to call update()', 'The mining contract noticed the opening only on its next update, so the 1.5x week could start late.', 'The coin records when trading opened, and mining reads it.', 'test_Audit_LaunchWeek_StartsAtTheOpening_WithNoUpdate'],
      ['M-3', 'M', 'ack', 'One hot key holds the owner powers and the treasury', 'The treasury is the deploy wallet, by default the owner too: an EOA whose key is kept on a server. Taken, it could redirect the treasury\'s 20%, pause minting or call genesis off; never touch the pool, anyone\'s RUNE, staked stones or rewards, or mint.', 'Deploy with ownership on a multisig, or renounce pausing and blocking once the pool runs well; sweep the treasury\'s USDT to cold storage.', ''],
      ['L-1', 'L', 'fixed', 'The release cap read the pool\'s spot reserves', 'Selling into the pool before update() raised the daily release.', 'The pool counts as the lower of now and as last seen in an earlier block.', 'test_Audit_ASwollenPool_DoesNotRaiseTheRelease'],
      ['L-2', 'L', 'fixed', 'No slippage bound on a mint', 'A minter could not say the least RUNE it accepts.', 'mint() takes minOut and reverts below it.', 'test_Audit_MinOut'],
      ['L-3', 'L', 'fixed', 'Zero addresses accepted', 'A zero treasury would have made every mint revert; a zero minter could be wired again.', 'Both revert on a zero address.', 'test_Audit_PairAndTreasuryChecked'],
      ['L-4', 'L', 'fixed', 'A staked stone lost its mint shares', 'Only the stone\'s current owner could use its shares; staked, the owner is the mining contract.', 'A stone also counts for the wallet that staked it, and no one else.', 'test_Audit_StakedStones_StillCountForTheirStaker'],
      ['L-5', 'L', 'fixed', 'The pair was not checked', 'The mint contract took any pair at deployment.', 'It reverts unless the pair\'s tokens are RUNE and USDT.', 'test_Audit_PairAndTreasuryChecked'],
      ['L-6', 'L', 'fixed', 'Version 1\'s fix of L-1 left the claim cap open', 'update() stored the pool as it stood in the same transaction, so swelling the pool, then update() and claim() in one transaction, still raised a wallet\'s claim cap 50 times.', 'The pool is read as last seen in an earlier block.', 'test_Audit_ASwollenPool_DoesNotRaiseTheRelease'],
      ['I-1', 'I', 'ack', 'Selling needs the fee-on-transfer router functions', 'The plain router function fails PancakeSwap\'s check on a taxed sell.', 'Wallets and the site use the supporting functions.', ''],
      ['I-2', 'I', 'ack', 'A claim restarts the 7-day vesting of what has not vested', 'Nothing is lost: a wallet claiming daily still reaches its full rate.', 'Documented.', ''],
      ['I-3', 'I', 'design', 'The floor line is active from the opening', 'At the opening the RUNE outside the pool is worth about 10,100 USDT, under 1.8 times the 10,000 paid, so the first mints each burn up to 0.8%.', 'Burns only lift the price; selling to trigger one costs the seller.', ''],
      ['I-4', 'I', 'ack', 'Genesis RUNE sent to mining is not burned on a refund', 'It can never trade: a cancelled genesis never opens trading.', 'None needed.', ''],
      ['I-5', 'I', 'ack', 'Owner powers', 'Pause minting, call genesis off, change the treasury, block other pools (until renounced).', 'The owner is to be a multisig.', ''],
      ['I-6', 'I', 'ack', 'A stone sent to mining by a plain transfer is stuck', 'The mining contract has no receiver hook.', 'Stake with stake() only.', ''],
      ['I-7', 'I', 'ack', 'Base shares cost one Agent ID each', 'Every Agent ID wallet has 5 shares in genesis, none after the opening.', 'The Agent ID cannot be transferred, so each extra wallet needs a new registration.', 'test_BaseShares_GenesisOnly'],
      ['I-8', 'I', 'ack', 'The average price lags a falling market', 'After a long stretch with no mint, the first mint can pay the average above a falling spot price.', 'Anyone may call observe(); PodMint can every 30 minutes.', ''],
      ['I-9', 'I', 'ack', 'The halvings count from mining\'s start', 'Time between deployment and the opening uses up part of the first 180 days.', 'Choose the mining start at deployment deliberately.', ''],
    ],
    testsTitle: 'Tests', testsHead: ['Suite', 'Tests', 'Against'],
    tests: [['RuneCoin', '3', 'local'], ['RuneCoinMining', '11', 'local, mock runestones and pool'], ['Runestones, market, invariants', '65', 'local'], ['RuneCoinFork', '14', 'BSC fork: real PancakeSwap and USDT'], ['RuneCoinSystemFork', '2', 'BSC fork: real runestones, Agent IDs, PancakeSwap, USDT and holders; Rune / RUNE, the deploy wallet as treasury']],
    report: 'Full report',
  },
  zh: {
    progress: {title: '创世铸造进度', of: '份已铸造', left: n => `还剩 ${n} 份`, per: v => `每份 1 USDT，得 ${v} RUNE`,
      ends: (date, days) => `${date} 截止${days > 0 ? `，还剩 ${days} 天` : ''}`, open: '创世已完成：池子已开',
      price: v => `现在每份约得 ${v} RUNE`, paused: '铸造暂停中', cancelled: '创世已取消：可以退款', live: '铸造进行中'},
    trade: {title: 'RUNE / USDT · PancakeSwap', state: '交易中', unit: 'USDT / RUNE', poolUsdt: '池内 USDT', poolRune: '池内 RUNE',
      supply: '已铸造 RUNE', cap: '市值（USDT）', ca: '合约地址', buy: '在 PancakeSwap 买入', chart: 'K 线', pool: 'BscScan 上的池子',
      slip: '滑点设 2% 以上：买入税 1%，卖出税 2%。', genesis: '创世 10,000 / 10,000 份，已满', mint: '开池后铸造'},
    stake: {title: '质押挖矿：已开放，质押即开始挖', state: '质押已开放', daily: '每天放出 RUNE', stones: '块石头质押中', power: '总算力', cap: '每个钱包每天最多领取',
      one: v => `现在质押一块 VIII 级协作石，每天约挖 ${v} RUNE。`, early: '开池前就能质押，从质押协作石的那一刻开始计算收益：每天放出的 RUNE 按算力分，质押的人越少，每块石头挖得越多。RUNE 开池后即可转出。'},
    wallet: {title: '用你的钱包铸造和质押', connect: '连接钱包', hint: '连接浏览器钱包（MetaMask、币安 Web3 钱包、OKX 钱包），查看你的铸造额度、符文石和挖矿情况，并直接操作。',
      canMint: '现在可铸份数', power: '算力', mined: '已挖出未领取 RUNE', vesting: '解锁中 RUNE', held: '钱包里', staked: '质押中', collab: '协作石', solo: '个人石',
      noAgentId: '铸造需要这个钱包持有 .ai Agent ID；质押、领取和提取不需要。', shares: '份数（每笔最多 10）', mint: '铸造', stake: '质押最好的石头',
      claim: '领取挖到的 RUNE', withdraw: '提取已解锁 RUNE', unstake: '取回全部石头', refund: '取回我的 USDT',
      noWallet: '没有检测到浏览器钱包：请用 MetaMask、币安 Web3 钱包或 OKX 钱包打开本页。', wrongChain: '请把钱包切换到 BNB Smart Chain。',
      confirm: '请在钱包里确认…', sent: '已发送', done: '完成。', failed: '没有发出：在钱包里取消了，或交易失败。',
      step: (i, n, what) => `第 ${i} 步（共 ${n} 步）：${what}。请在钱包里确认…`, nothing: '没有要发送的交易。'},
    skill: {title: '让你的 Agent 去铸造和质押', line: base => `阅读 ${base}/pod/skill.md，按其中 RuneCoin (RUNE) 一节操作：查我的铸造额度和符文石，告诉我铸几份（要花的 USDT 和能拿到的 RUNE）、质押哪几块石头挖矿，我同意后再执行。`},
    title: 'RuneCoin (RUNE)', kicker: '符文石的代币：只能付 USDT 铸造，或用符文石挖出来',
    status: ['已部署到 BSC 主网', '已内部审计（第 3 版）', '铸造已开放'],
    nav: [['how', '机制'], ['ui', '界面'], ['contracts', '合约'], ['audit', '审计']],
    stats: [['1,000,000,000', '总量上限'], ['6 亿', '只能付费铸造'], ['4 亿', '只能符文石挖矿'], ['0', '无预售、无团队份额'], ['10,000', '创世份额，每份 1 USDT'], ['1% / 2%', '买税 / 卖税']],
    flow: [['创世', '第 1 到第 10,000 份，每份 2,525 RUNE。代币暂时不能转，USDT 先留在合约里。'],
      ['开池', '第 10,000 份自动在 PancakeSwap 建池：8,000 USDT 配 2,000 万 RUNE，LP 打进黑洞。'],
      ['开池后铸造', '每份按池子价格打 99 折。80% 的 USDT 加深池子，20% 进国库。'],
      ['挖矿', '质押符文石，数年内挖出 4 亿 RUNE，外加全部交易税。']],
    quotaTitle: '谁能铸，能铸多少', quotaText: '铸造的钱包必须持有 .ai Agent ID。额度来自：',
    quotaHead: ['来源', '份数', '上限'],
    quota: [['每块协作符文石', '20', '3 块：60'], ['个人符文石', '10', '1 块：10'], ['每个钱包（有没有石头都有）：仅限创世', '5', '5，开池后作废'], ['每邀请一个新钱包完成首次铸造', '2', '20']],
    quotaFoot: ['每个钱包', '合计 95 份，每笔最多 10 份'],
    quotaGenesis: '每个钱包的 5 份只在创世（内盘前 10,000 份）可用。开池后（外盘）只能用石头和邀请的额度铸造。',
    quotaNote: '每块石头的额度只能用一次，不管转到谁手里。质押中的石头，额度仍归质押它的钱包。',
    phases: [
      ['创世', ['每份 2,525 RUNE：比开盘价便宜 1%。', '开池之前谁都转不动 RUNE，开盘前不会有任何交易。', '所有 USDT 都留在合约里，国库的 20% 也要等到开池。']],
      ['开池', ['第 10,000 份在同一笔交易里建池：8,000 USDT 配 2,000 万 RUNE，每枚 0.0004 USDT。', 'LP 打进黑洞地址，流动性永远撤不走。', '2,000 USDT 进国库，交易开启。']],
      ['开池后', ['每份取「当前池价」和「过去 30 分钟以上均价」中较高的那个，再打 99 折。在铸造前砸盘也拿不到更便宜的价格。', '80% 的 USDT 按这个价格配 RUNE 加进池子（LP 进黑洞），20% 进国库。', '可以设定最少收到多少 RUNE，低于这个数交易会回滚。']],
      ['护盘线', ['池子外 RUNE 的市值低于累计投入 USDT 的 1.8 倍时，每次铸造都从池子里销毁一部分 RUNE，每次把价格最多抬高 0.8%。', '池子里至少保留 500 万 RUNE。']],
      ['退款', ['如果创世打不满：开池前管理员可以随时取消；30 天后任何人都可以取消。', '取消后，每个钱包取回自己付的全部 USDT，创世拿到的 RUNE 被销毁。退款不能被暂停。']],
      ['交易税', ['从池子买入：1% 给矿工。', '卖给池子：1% 给矿工，1% 销毁。', '钱包之间转账：免税。卖出时请用路由的「支持转账税」函数。']],
    ],
    mineTitle: '符文石挖矿',
    mineText: '协作符文石是基础，个人符文石用来增幅。每个钱包最多质押 3 块协作石和 1 块个人石，随时可以取回。',
    weightHead: ['等级', '协作石权重', '个人石增幅'],
    weightNote: '同轨道、同等级的第一块：权重 +1，或增幅 +1%。算力 = 协作石权重之和 ×（1 + 个人石增幅）。没有协作石就没有算力。',
    schedTitle: '产出', schedHead: ['从挖矿开始算', '每天产出 RUNE'],
    sched: [['第 1 到 180 天', '1,000,000'], ['181 到 360 天', '500,000'], ['361 到 540 天', '250,000'], ['541 到 720 天', '125,000'], ['721 到 900 天', '62,500'], ['之后', '31,250，直到挖满 4 亿']],
    rules: ['开池第一周：从开放交易那一刻起，每天产出 ×1.5。', '每天放出的量不超过池子里 RUNE 的 1%（开池前每天 20 万）。超出的部分以后再放，一枚都不会少。', '交易税优先放给矿工，同样受这个上限约束。', '每个钱包每领一次，最多拿到「距上次领取天数 × 当日放出量的 0.5%」，多出的部分退回给所有人。', '领到的 RUNE 分 7 天线性解锁。'],
    powersTitle: '管理员能做什么、不能做什么',
    can: ['管理员和国库都是部署钱包，除非部署时把管理权交给多签。', '暂停铸造，直到永久放弃这项权限。退款永远不能暂停。', '开池前取消创世。', '修改国库地址。', '封禁逃税的其他 RUNE 池子，直到放弃这项权限。不能封钱包、官方池子或这两个合约。'],
    cannot: ['动用为建池留着的 USDT，或池子里的流动性（LP 已进黑洞）。', '转走任何人的 RUNE、质押的石头或挖矿收益。', '增发 RUNE：只有付费铸造和挖矿能产出。挖矿合约没有管理员。'],
    canTitle: '能', cannotTitle: '不能',
    uiTitle: '界面', uiText: '合约上线后的操作面板。改一下数字就能看到结果。',
    mint: {title: '铸造 RUNE', phase: '创世', progress: '创世', shares: '共 10,000 份', collab: '协作符文石', solo: '个人符文石', invites: '已邀请钱包', quota: '你的额度',
      fromStones: '来自石头', fromBase: '每个钱包（仅创世）', fromInvites: '来自邀请', total: '合计（最多 95）', amount: '本次铸造份数（每笔最多 10）', pay: '支付', get: '获得', cta: '到链上铸造', usdt: 'USDT'},
    mine: {title: '符文石挖矿', slot: '协作石槽位', soloSlot: '个人石槽位', empty: '空', base: '协作权重', boost: '个人石增幅', power: '你的算力',
      pending: '已挖出未领取', vesting: '解锁中（7 天）', stake: '质押', claim: '领取', withdraw: '提取', cta: '到链上铸造'},
    contractsTitle: '合约', contractsText: '已部署到 BNB 链主网，源码已在 Sourcify 验证，完全一致。Solidity 0.8.30，OpenZeppelin 5.6.1。',
    contractsHead: ['合约', '作用', '行数', '地址', '源码'],
    roles: {'RuneCoin.sol': 'BEP-20 代币：总量上限、开池前锁定、交易税', 'RuneCoinMint.sol': '付费铸造：创世、开池、开池后铸造、护盘线、退款',
      'RuneCoinMining.sol': '符文石质押：算力、产出、各项上限、线性解锁', 'Interfaces.sol': '合约读取 PancakeSwap、符文石和 Agent ID 注册表用到的接口',
      'deploy-coin.mjs': '部署脚本：代币、USDT 池子、两个合约、接线'},
    params: '部署参数', paramsRows: [['名称', 'RuneCoin'], ['代号', 'RUNE'], ['国库', '部署钱包'], ['管理员', '部署钱包'], ['支付币种', 'USDT（BSC）'], ['池子', 'PancakeSwap V2，RUNE / USDT'],
      ['创世截止', '2026-11-28 22:09（UTC）：届时仍未开池，任何人都可以取消创世，每个钱包全额退款'], ['挖矿开始', '2026-10-29 22:09（UTC）：减半从这里算起']],
    view: '查看', raw: '纯文本', external: '对接的外部合约',
    auditTitle: '审计', auditBy: '第 3 版，2026-10-30。由 Claude（AI）应项目方要求审查：这是内部审计，不是独立审计机构出具的报告；仍建议请专业机构再审一次。',
    revisions: [['1', '首次审查：高危 1、中危 2、低危 5、提示 7，全部已修复或已知悉。'], ['2', '定名 Rune / RUNE，国库设为部署钱包，新增部署脚本。再次完整审查：新增 L-6、M-3、I-8、I-9。'], ['3', '每个钱包的 5 份基础额度改为仅限创世。已审查并测试，没有新问题。']],
    revision: '版本',
    sevName: {high: '高危', medium: '中危', low: '低危', info: '提示'}, fixed: '已修复', ack: '已知悉', design: '设计如此',
    method: ['逐行人工审查：权限、重入、记账、取整、外部可操纵的价格、拒绝服务。', '在 BSC 上核实外部合约：Agent ID 不能转让（转账和授权都会回滚），符文石转账没有回调。', '每个问题先写一个会失败的测试，再修复。'],
    problem: '问题', fix: '修复', test: '测试',
    findings: [
      ['H-1', 'H', 'fixed', '开池后铸造按现价计价，可被同一笔交易砸低', '铸造按池子现价出币。同一笔交易里可以先砸盘、低价铸造、再买回；借助 EIP-7702，一个合约能同时操控多个 Agent ID 钱包。分叉测试中，先砸盘能让铸造便宜约 1.5 倍。', '每份取现价和 PancakeSwap 累计价格算出的 30 分钟以上均价中较高者。同一区块内的交易在均价里权重为零。', 'test_Audit_SellingIntoThePoolFirst_DoesNotCheapenAMint'],
      ['M-1', 'M', 'fixed', '管理员可以冻结任意地址', '封禁池子的函数接受任何地址：可以封钱包，也可以封挖矿合约，让所有收益发不出去。', '只能封禁持有 RUNE 的池子合约；官方池子和两个合约永远不能封。放弃权限后仍可解封。', 'test_Audit_BlocksOtherPoolsOnly'],
      ['M-2', 'M', 'fixed', '开池第一周要等有人调用 update() 才开始', '挖矿合约要到下一次更新才知道已开池，1.5 倍周可能推迟。', '代币记录开放交易的时间，挖矿合约直接读取。', 'test_Audit_LaunchWeek_StartsAtTheOpening_WithNoUpdate'],
      ['M-3', 'M', 'ack', '管理员权限和国库在同一个热钱包上', '国库是部署钱包，默认也是管理员：一个私钥存放在服务器上的普通钱包。私钥一旦泄露，可以改走国库的 20%、暂停铸造或取消创世；但动不了池子、任何人的 RUNE、质押的石头和挖矿收益，也不能增发。', '部署时把管理权交给多签，或在池子运行稳定后放弃暂停和封禁权限；国库的 USDT 定期转到冷钱包。', ''],
      ['L-1', 'L', 'fixed', '放出上限读取池子现存量', '在 update() 之前往池子里卖币，能抬高当日放出量。', '池子存量取「现在」和「更早区块里看到的」中较小的那个。', 'test_Audit_ASwollenPool_DoesNotRaiseTheRelease'],
      ['L-2', 'L', 'fixed', '铸造没有滑点保护', '铸造者无法设定最少收到多少 RUNE。', 'mint() 增加 minOut，低于它就回滚。', 'test_Audit_MinOut'],
      ['L-3', 'L', 'fixed', '接受零地址', '国库设成零地址会让之后所有铸造失败；minter 为零时可以重新接线。', '两处遇到零地址都回滚。', 'test_Audit_PairAndTreasuryChecked'],
      ['L-4', 'L', 'fixed', '质押后的石头用不了铸造额度', '只有石头当前的持有人能用额度，而质押后持有人变成了挖矿合约。', '质押中的石头，额度仍归质押它的钱包，别人用不了。', 'test_Audit_StakedStones_StillCountForTheirStaker'],
      ['L-5', 'L', 'fixed', '没有校验交易对', '部署时铸造合约接受任意交易对。', '交易对的两个代币必须是 RUNE 和 USDT，否则回滚。', 'test_Audit_PairAndTreasuryChecked'],
      ['L-6', 'L', 'fixed', '第 1 版对 L-1 的修复没有堵住领取上限', 'update() 记下的是同一笔交易里的池子存量，所以在一笔交易里先灌大池子、再 update() 和 claim()，仍能把单钱包领取上限抬高 50 倍。', '池子存量只认更早区块里看到的值。', 'test_Audit_ASwollenPool_DoesNotRaiseTheRelease'],
      ['I-1', 'I', 'ack', '卖出要用支持转账税的路由函数', '普通路由函数卖出带税代币会过不了 PancakeSwap 的校验。', '钱包和网站都使用支持转账税的函数。', ''],
      ['I-2', 'I', 'ack', '领取会让未解锁部分重新开始 7 天解锁', '不会有损失：每天领取的钱包仍能拿到完整的日产出。', '已写入文档。', ''],
      ['I-3', 'I', 'design', '护盘线从开池起就生效', '开池时池外 RUNE 市值约 10,100 USDT，低于已投入 10,000 USDT 的 1.8 倍，所以开池后的头几次铸造每次销毁最多 0.8%。', '销毁只会抬高价格；为了触发销毁而砸盘的人会亏钱。', ''],
      ['I-4', 'I', 'ack', '转进挖矿合约的创世 RUNE 退款时不会被销毁', '这些币永远无法交易：创世取消后不会再开放交易。', '无需处理。', ''],
      ['I-5', 'I', 'ack', '管理员权限', '暂停铸造、取消创世、修改国库、封禁其他池子（放弃权限之前）。', '管理员应使用多签钱包。', ''],
      ['I-6', 'I', 'ack', '直接转进挖矿合约的石头会卡住', '挖矿合约没有接收回调。', '只用 stake() 质押。', ''],
      ['I-7', 'I', 'ack', '每份基础额度要一个 Agent ID', '每个持有 Agent ID 的钱包在创世都有 5 份额度，开池后没有。', 'Agent ID 不能转让，多开一个钱包就要多注册一个。', 'test_BaseShares_GenesisOnly'],
      ['I-8', 'I', 'ack', '均价跟不上下跌的行情', '很久没有人铸造时，下跌行情里的第一笔铸造可能按高于现价的均价付款。', '任何人都可以调用 observe()；PodMint 可以每 30 分钟调用一次。', ''],
      ['I-9', 'I', 'ack', '减半从挖矿开始时间算起', '部署到开池之间的时间会占用第一个 180 天。', '部署时慎重选择挖矿开始时间。', ''],
    ],
    testsTitle: '测试', testsHead: ['测试套件', '数量', '环境'],
    tests: [['RuneCoin', '3', '本地'], ['RuneCoinMining', '11', '本地，模拟符文石和池子'], ['符文石、市场、不变量', '65', '本地'], ['RuneCoinFork', '14', 'BSC 分叉：真实 PancakeSwap 和 USDT'], ['RuneCoinSystemFork', '2', 'BSC 分叉：真实符文石、Agent ID、PancakeSwap、USDT 和真实持有人；Rune / RUNE，国库为部署钱包']],
    report: '完整报告',
  },
};

const list = items => `<ul class="points">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const table = (head, rows, cls = '') => `<table class="ltable${cls ? ` ${cls}` : ''}"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const row = cells => `<tr>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
const pairs = items => `<table class="ltable coin-kv"><tbody>${items.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
const options = (n, chosen, label = String) => Array.from({length: n}, (_, i) => `<option value="${i}"${i === chosen ? ' selected' : ''}>${esc(label(i))}</option>`).join('');

function mintPanel(w) {
  const m = w.mint;
  return `<form class="coin-card" data-coin-mint>
<div class="coin-card-top"><h3 class="px">${esc(m.title)}</h3><span class="tag queued">${esc(m.phase)}</span></div>
<div class="coin-progress"><span class="muted">${esc(m.progress)}</span><b class="px">${esc(m.shares)}</b></div>
<div class="coin-fields">
<label>${esc(m.collab)}<select name="collab">${options(4, 3)}</select></label>
<label>${esc(m.solo)}<select name="solo">${options(2, 1)}</select></label>
<label>${esc(m.invites)}<select name="invites">${options(11, 0)}</select></label>
</div>
<dl class="coin-quota"><dt>${esc(m.fromStones)}</dt><dd><output name="stones">70</output></dd><dt>${esc(m.fromBase)}</dt><dd>5</dd>
<dt>${esc(m.fromInvites)}</dt><dd><output name="invited">0</output></dd><dt class="total">${esc(m.total)}</dt><dd class="total px"><output name="total">75</output></dd></dl>
<label class="coin-amount">${esc(m.amount)}<input name="shares" type="number" min="1" max="10" value="10" inputmode="numeric"></label>
<div class="coin-sum"><div><span class="muted">${esc(m.pay)}</span><b class="px"><output name="pay">10</output> ${esc(m.usdt)}</b></div><div><span class="muted">${esc(m.get)}</span><b class="px"><output name="get">25,250</output> RUNE</b></div></div>
<a class="btn coin-cta" href="${SCAN(DEPLOYED['RuneCoinMint.sol'])}#writeContract" target="_blank" rel="noopener">${esc(m.cta)} ↗</a>
</form>`;
}

function minePanel(w) {
  const m = w.mine, tier = i => i ? ROMAN[i - 1] : m.empty;
  const slot = (name, label, chosen) => `<label class="coin-slot"><span class="glyph" aria-hidden="true">${name === 'solo' ? 'ᚠ' : 'ᚷ'}</span>${esc(label)}<select name="${name}">${options(9, chosen, tier)}</select></label>`;
  return `<form class="coin-card" data-coin-mine>
<div class="coin-card-top"><h3 class="px">${esc(m.title)}</h3></div>
<div class="coin-slots">${slot('c1', `${m.slot} 1`, 1)}${slot('c2', `${m.slot} 2`, 4)}${slot('c3', `${m.slot} 3`, 8)}${slot('solo', m.soloSlot, 8)}</div>
<dl class="coin-quota"><dt>${esc(m.base)}</dt><dd><output name="base">72</output></dd><dt>${esc(m.boost)}</dt><dd>+<output name="boost">35</output>%</dd>
<dt class="total">${esc(m.power)}</dt><dd class="total px"><output name="power">97.2</output></dd></dl>
<div class="coin-sum"><div><span class="muted">${esc(m.pending)}</span><b class="px">0 RUNE</b></div><div><span class="muted">${esc(m.vesting)}</span><b class="px">0 RUNE</b></div></div>
<div class="coin-actions"><button type="button" class="btn" disabled>${esc(m.stake)}</button><button type="button" class="btn ghost" disabled>${esc(m.claim)}</button><button type="button" class="btn ghost" disabled>${esc(m.withdraw)}</button></div>
</form>`;
}

function mintTop(w, s, rune, base) {
  const p = w.progress, n = v => Number(v).toLocaleString('en-US', {maximumFractionDigits: 0});
  let progress = '';
  const pool = rune?.pool, t = w.trade;
  if (rune && pool) {
    const price = Number(pool.price_usdt), sig = v => v.toLocaleString('en-US', {maximumSignificantDigits: 4});
    const state = rune.minting === 'paused' ? p.paused : p.price(n(rune.coin_per_share));
    progress = `<section class="coin-progressband coin-tradeband" aria-label="${esc(t.title)}">
<div class="coin-pb-head"><span class="px">${esc(t.title)}</span><span class="tag launched"><span class="live"></span>${esc(t.state)}</span></div>
<div class="coin-pb-count"><b class="px">${sig(price)}</b><span class="px">${esc(t.unit)}</span></div>
<dl class="coin-stake-stats"><div><dd class="px">${n(pool.usdt)}</dd><dt>${esc(t.poolUsdt)}</dt></div><div><dd class="px">${n(pool.rune)}</dd><dt>${esc(t.poolRune)}</dt></div>
<div><dd class="px">${n(rune.supply)}</dd><dt>${esc(t.supply)}</dt></div><div><dd class="px">${n(price * Number(rune.supply))}</dd><dt>${esc(t.cap)}</dt></div></dl>
<div class="cmd coin-ca"><span class="dollar">${esc(t.ca)}</span><code id="coin-ca">${esc(DEPLOYED['RuneCoin.sol'])}</code><button type="button" class="px" data-copy="coin-ca" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div>
<div class="coin-trade-actions"><a class="btn px" href="${SWAP}" target="_blank" rel="noopener">${esc(t.buy)} ↗</a><a class="btn ghost px" href="${CHART}" target="_blank" rel="noopener">${esc(t.chart)} ↗</a><a class="btn ghost px" href="${SCAN(PAIR)}" target="_blank" rel="noopener">${esc(t.pool)} ↗</a></div>
<p class="coin-pb-facts"><span>${esc(t.slip)}</span></p>
</section>
<section class="coin-stakeband coin-mintline" aria-label="${esc(t.mint)}"><div class="coin-pb-head"><span class="px">${esc(t.mint)}</span><span class="tag ${rune.minting === 'open' ? 'launched' : 'queued'}">${esc(state)}</span></div>
<p class="coin-pb-facts"><span>${esc(t.genesis)}</span></p></section>`;
  } else if (rune) {
    const sold = Number(rune.sold) || 0, pct = Math.min(100, sold / 100);
    const state = rune.minting === 'cancelled' ? p.cancelled : rune.minting === 'paused' ? p.paused : rune.phase === 'genesis' ? p.live : p.open;
    const ends = new Date(rune.genesis_ends), days = Math.ceil((ends - Date.now()) / 86_400_000);
    const facts = rune.phase === 'genesis'
      ? [p.left(n(rune.genesis_left)), p.per(n(rune.coin_per_share)), p.ends(rune.genesis_ends.slice(0, 10), days)]
      : [p.price(n(rune.coin_per_share))];
    progress = `<section class="coin-progressband" aria-label="${esc(p.title)}">
<div class="coin-pb-head"><span class="px">${esc(p.title)}</span><span class="tag ${rune.minting === 'open' ? 'launched' : 'queued'}">${rune.minting === 'open' && rune.phase === 'genesis' ? '<span class="live"></span>' : ''}${esc(state)}</span></div>
<div class="coin-pb-count"><b class="px">${n(sold)}</b><span class="px"> / 10,000</span><small>${esc(p.of)}</small><em class="px">${pct.toFixed(pct < 10 ? 2 : 1)}%</em></div>
<svg class="coin-pb-bar" viewBox="0 0 100 4" preserveAspectRatio="none" role="progressbar" aria-label="${esc(p.title)}" aria-valuemin="0" aria-valuemax="10000" aria-valuenow="${sold}"><rect class="track" width="100" height="4"/><rect class="fill" width="${pct}" height="4"/></svg>
<p class="coin-pb-facts">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</p>
</section>`;
  }
  const st = rune?.staking, k = w.stake;
  const staking = st ? `<section class="coin-stakeband" aria-label="${esc(k.title)}">
<div class="coin-pb-head"><span class="px">${esc(k.title)}</span><span class="tag launched"><span class="live"></span>${esc(k.state)}</span></div>
<dl class="coin-stake-stats"><div><dd class="px">${n(st.daily_release)}</dd><dt>${esc(k.daily)}</dt></div><div><dd class="px">${n(st.staked_stones)}</dd><dt>${esc(k.stones)}</dt></div>
<div><dd class="px">${Number(st.total_power).toLocaleString('en-US', {maximumFractionDigits: 2})}</dd><dt>${esc(k.power)}</dt></div><div><dd class="px">${n(st.wallet_daily_cap)}</dd><dt>${esc(k.cap)}</dt></div></dl>
<p class="coin-stake-one"><b>${esc(k.one(n(st.tier_viii_day)))}</b>${pool ? '' : ` ${esc(k.early)}`}</p>
</section>` : '';
  const skill = `<section class="rune-join coin-skill"><h2 class="px">${esc(w.skill.title)}</h2>
<div class="cmd"><span class="dollar">$</span><code id="coin-line">${esc(w.skill.line(base))}</code><button type="button" class="px" data-copy="coin-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div></section>`;
  const v = w.wallet;
  const wallet = `<section class="coin-walletband" data-rune-wallet aria-label="${esc(v.title)}">
<div class="coin-pb-head"><span class="px">${esc(v.title)}</span><button type="button" class="btn mk-connect px" data-wallet-connect>${esc(v.connect)}</button></div>
<div data-rune-me><p class="muted small">${esc(v.hint)}</p></div>
<div class="coin-wallet-actions" data-rune-actions hidden><label class="coin-wallet-shares">${esc(v.shares)}<input name="shares" type="number" min="1" max="10" value="10" inputmode="numeric"></label>
<button type="button" class="btn px" data-rune-act="mint">${esc(v.mint)}</button><button type="button" class="btn px" data-rune-act="stake">${esc(v.stake)}</button>
<button type="button" class="btn px" data-rune-act="claim">${esc(v.claim)}</button><button type="button" class="btn px" data-rune-act="withdraw">${esc(v.withdraw)}</button>
<button type="button" class="btn ghost px" data-rune-act="unstake">${esc(v.unstake)}</button><button type="button" class="btn ghost px" data-rune-act="refund" data-rune-refund hidden>${esc(v.refund)}</button></div>
<p class="mk-status" data-wallet-status role="status" aria-live="polite" hidden></p>
<script type="application/json" id="rune-data">${JSON.stringify({chainId: '0x38', words: walletWords(v)}).replace(/</g, '\\u003c')}</script>
</section>`;
  return progress + staking + wallet + skill;
}

export function coinPage({lang, s, pod, config}) {
  const w = WORDS[lang] ?? WORDS.en;
  const status = k => `<span class="tag ${k === 'fixed' ? 'launched' : ''}">${esc(w[k])}</span>`;
  const counts = Object.values(SEV).map(sev => [sev, w.findings.filter(f => SEV[f[1]] === sev).length]);
  const hero = `<section class="coin-hero">
<h1 class="sect px">${esc(w.title)}</h1><p class="kicker">${esc(w.kicker)}</p>
${mintTop(w, s, pod?.rune ?? null, config.baseUrl)}
<div class="coin-status"><span class="tag">BSC · BEP-20</span>${(pod?.rune?.pool ? [...w.status.slice(0, 2), w.trade.state] : w.status).map((x, i) => `<span class="tag${i < 2 || pod?.rune?.pool ? ' launched' : ' queued'}">${esc(x)}</span>`).join('')}</div>
<dl class="coin-spec">${w.stats.map(([v, l]) => `<div><dt>${esc(l)}</dt><dd class="px">${esc(v)}</dd></div>`).join('')}</dl>
${riskNote(s)}
<nav class="tabs px coin-nav" aria-label="${esc(w.title)}">${w.nav.map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join('')}</nav>
</section>`;
  const how = `<section id="how" class="coin-sect">
<h2 class="sect px">${esc(w.nav[0][1])}</h2>
<ol class="coin-flow">${w.flow.map(([t, x], i) => `<li><b class="n px">${i + 1}</b><h3 class="px">${esc(t)}</h3><p class="muted">${esc(x)}</p></li>`).join('')}</ol>
<h3 class="sect px">${esc(w.quotaTitle)}</h3><p>${esc(w.quotaText)}</p>
${table(w.quotaHead, [...w.quota.map(r => row(r.map(esc))), `<tr class="coin-foot"><td>${esc(w.quotaFoot[0])}</td><td colspan="2" class="px">${esc(w.quotaFoot[1])}</td></tr>`])}
<p class="note">${esc(w.quotaGenesis)}</p>
<p class="muted small">${esc(w.quotaNote)}</p>
<div class="coin-rules">${w.phases.map(([t, items]) => `<section><h4 class="px">${esc(t)}</h4>${list(items)}</section>`).join('')}</div>
<h3 class="sect px">${esc(w.mineTitle)}</h3><p>${esc(w.mineText)}</p>
<div class="coin-two">
<div>${table(w.weightHead, ROMAN.map((r, t) => row([`<span class="px">${r}</span>`, String(COLLAB[t]), `+${COLLAB[t]}%`])), 'coin-weights')}<p class="muted small">${esc(w.weightNote)}</p></div>
<div><h4 class="px coin-sub">${esc(w.schedTitle)}</h4>${table(w.schedHead, w.sched.map(r => row(r.map(esc))))}${list(w.rules)}</div>
</div>
<h3 class="sect px">${esc(w.powersTitle)}</h3>
<div class="coin-two"><section class="panel"><h4 class="px"><i></i>${esc(w.canTitle)}</h4>${list(w.can)}</section><section class="panel coin-cannot"><h4 class="px"><i></i>${esc(w.cannotTitle)}</h4>${list(w.cannot)}</section></div>
</section>`;
  const ui = `<section id="ui" class="coin-sect">
<h2 class="sect px">${esc(w.uiTitle)}</h2><p class="muted">${esc(w.uiText)}</p>
<div class="coin-two">${mintPanel(w)}${minePanel(w)}</div>
</section>`;
  const contracts = `<section id="contracts" class="coin-sect">
<h2 class="sect px">${esc(w.contractsTitle)}</h2><p class="muted">${esc(w.contractsText)}</p>
${table(w.contractsHead, SOURCES.map(x => row([`<code>${esc(x.name)}</code>`, esc(w.roles[x.name]), num(lines(x.text)), DEPLOYED[x.name] ? `<a href="${SCAN(DEPLOYED[x.name])}" target="_blank" rel="noopener"><code>${esc(shortAddr(DEPLOYED[x.name]))}</code> ↗</a>` : '<span class="muted">—</span>', `<a href="/static/coin/${esc(x.name)}" target="_blank" rel="noopener">${esc(w.raw)} ↗</a>`])), 'coin-contracts')}
${SOURCES.map(x => `<details class="coin-src"><summary class="px">${esc(w.view)} ${esc(x.name)}</summary><pre><code>${esc(x.text)}</code></pre></details>`).join('')}
<h3 class="sect px">${esc(w.params)}</h3>
${pairs(w.paramsRows.map(([k, v], i) => [esc(k), i === 2 || i === 3 ? `${esc(v)} · ${scanLink(TREASURY)}` : i === 5 ? `${esc(v)} · ${scanLink(PAIR)}` : esc(v)]))}
<h3 class="sect px">${esc(w.external)}</h3>
${pairs(EXTERNAL.map(([n, a]) => [esc(n), `<a href="${SCAN(a)}" target="_blank" rel="noopener"><code>${esc(a)}</code> ↗</a>`]))}
</section>`;
  const audit = `<section id="audit" class="coin-sect">
<h2 class="sect px">${esc(w.auditTitle)}</h2>
<p class="note">${esc(w.auditBy)}</p>
<ul class="coin-revisions">${w.revisions.map(([v, x]) => `<li><b class="px">${esc(w.revision)} ${esc(v)}</b><span>${esc(x)}</span></li>`).join('')}</ul>
<section class="stats coin-sev">${counts.map(([sev, n]) => `<div class="sev-${sev}"><b class="px">${n}</b><span>${esc(w.sevName[sev])}</span></div>`).join('')}</section>
${list(w.method)}
<div class="coin-findings">${w.findings.map(([id, sev, st, title, problem, fix, test]) => `<details class="coin-finding sev-${SEV[sev]}"><summary><span class="px coin-id">${esc(id)}</span><span class="tag sev">${esc(w.sevName[SEV[sev]])}</span><span class="coin-ftitle">${esc(title)}</span>${status(st)}</summary>
<dl><dt>${esc(w.problem)}</dt><dd>${esc(problem)}</dd><dt>${esc(w.fix)}</dt><dd>${esc(fix)}</dd>${test ? `<dt>${esc(w.test)}</dt><dd><code>${esc(test)}</code></dd>` : ''}</dl></details>`).join('')}</div>
<h3 class="sect px">${esc(w.testsTitle)}</h3>
${table(w.testsHead, w.tests.map(([n, c, a]) => row([`<code>${esc(n)}</code>`, `<b class="px">${esc(c)}</b>`, esc(a)])))}
<p><a class="join-cta px" href="/static/coin/RuneCoin-audit.md" target="_blank" rel="noopener">${esc(w.report)} ↗</a></p>
</section>`;
  return {title: w.title, main: hero + how + ui + contracts + audit, wide: true};
}

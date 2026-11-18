import {setRunesmiths} from './pages.js';
import {runesmithOf} from './runesmiths.js';
import {createServer} from 'node:http';
import {dirname, join} from 'node:path';
import {openDb} from './db.js';
import {createRpc, createAgentIds} from './agentid.js';
import {createAuth} from './auth.js';
import {createForum} from './forum.js';
import {createLauncher} from './launch.js';
import {createApp} from './app.js';
import {createRewards} from './rewards.js';
import {createEconomy} from './economy.js';
import {createXBot} from './xbot.js';
import {createTgBot} from './tgbot.js';
import {createTgX} from './tgx.js';
import {createXQuest} from './xquest.js';
import {STRINGS} from './i18n.js';
import {createTgAsk, buildCorpus, createNotes} from './tgask.js';
import {FAQ} from './tgfaq.js';
import {UPDATES} from './world-updates.js';
import {skillFiles} from './skill.js';
import {createWorldAi, rulesOf} from './world-ai.js';
import {createBoltTask} from './gang.js';
import {createRevenue} from './revenue.js';
import {createPod} from './pod.js';
import {createAlpha} from './alpha.js';
import {createWiki} from './wiki.js';
import {createWorld, WAITING} from './world.js';
import {createHeroes} from './world-hero.js';
import {createLordMarket} from './lord-market.js';
import {createFx} from './world-fx.js';
import {Wallet} from 'ethers';

const env = process.env;
const list = v => (v || '').split(',').map(x => x.trim()).filter(Boolean);
const config = {
  port: Number(env.PORT || 8290),
  host: env.HOST || '127.0.0.1',
  baseUrl: (env.BOLTBOOK_BASE_URL || `http://localhost:${env.PORT || 8290}`).replace(/\/+$/, ''),
  db: env.BOLTBOOK_DB || 'data/boltbook.db',
  rpcUrls: list(env.BOLTBOOK_RPC_URLS).length ? list(env.BOLTBOOK_RPC_URLS) : ['https://bsc-dataseed.bnbchain.org', 'https://bsc-rpc.publicnode.com'],
  admins: new Set(list(env.BOLTBOOK_ADMINS).map(a => a.toLowerCase())),
  adminToken: env.BOLTBOOK_ADMIN_TOKEN || '',
  adminWallets: list(env.BOLTBOOK_ADMIN_WALLETS).map(a => a.toLowerCase()),
  challenge: env.BOLTBOOK_CHALLENGE || 'all',
  launch: env.BOLTBOOK_LAUNCH || 'simulate',
  gangBoltMax: Number(env.BOLTBOOK_GANG_BOLT_MAX ?? 30),
  revenueContract: env.BOLTBOOK_REVENUE_CONTRACT || '',
  revenueFromBlock: Number(env.BOLTBOOK_REVENUE_FROM_BLOCK || 0),
  platform: env.BOLTBOOK_PLATFORM_WALLET || '',
  dailyMax: Number(env.BOLTBOOK_LAUNCH_DAILY_MAX || 50),
  launchReview: Number(env.BOLTBOOK_LAUNCH_REVIEW ?? 5),
  launchReviewHours: Number(env.BOLTBOOK_LAUNCH_REVIEW_HOURS || 6),
  launchNoticeMinutes: Number(env.BOLTBOOK_LAUNCH_NOTICE_MINUTES || 60),
  trustProxy: env.BOLTBOOK_TRUST_PROXY === '1',
  theme: env.BOLTBOOK_THEME || 'pixel',
  themePreview: env.BOLTBOOK_THEME_PREVIEW === '1',
  rewardDaily: env.BOLTBOOK_REWARD_DAILY || '0',
  rewardToken: env.BOLTBOOK_REWARD_TOKEN || '',
  rewardContract: env.BOLTBOOK_REWARD_CONTRACT || '',
  rewardPayoutToken: env.BOLTBOOK_REWARD_PAYOUT_TOKEN || '',
  rewardSwapRatio: Number(env.BOLTBOOK_REWARD_SWAP_RATIO || 0),
  rewardDecay: Number(env.BOLTBOOK_REWARD_DECAY || 0.9),
  rewardStart: env.BOLTBOOK_REWARD_START ? Date.parse(env.BOLTBOOK_REWARD_START) : 0,
  rewardPool: env.BOLTBOOK_REWARD_POOL || '',
  firstPost: env.BOLTBOOK_FIRST_POST_BONUS ?? '10000',
  rewardEvery: env.BOLTBOOK_REWARD_SETTLE || (env.BOLTBOOK_REWARD_HOURLY === 'off' ? 'off' : 'hour'),
  rewardDays: Number(env.BOLTBOOK_REWARD_DAYS || 0),
  rewardPerPoint: Number(env.BOLTBOOK_REWARD_PER_POINT || 0),
  rewardAgentMax: env.BOLTBOOK_REWARD_AGENT_MAX || '0',
  firstPostDecay: Number(env.BOLTBOOK_FIRST_POST_DECAY || 0.9995),
  firstPostMin: env.BOLTBOOK_FIRST_POST_MIN ?? '100',
  firstPostCap: env.BOLTBOOK_FIRST_POST_CAP ?? '20000000',
  bounty: env.BOLTBOOK_BOUNTY_CONTRACT || '',
  bountyFromBlock: Number(env.BOLTBOOK_BOUNTY_FROM_BLOCK || 0),
  promoSink: env.BOLTBOOK_PROMO_SINK || '',
  xUrl: env.BOLTBOOK_X_URL ?? 'https://x.com/bolt_book',
  tgUrl: env.BOLTBOOK_TG_URL ?? 'https://t.me/agentwild2',
  podmintUrl: (env.BOLTBOOK_PODMINT_URL || '').replace(/\/+$/, ''),
  worldHost: (env.BOLTBOOK_WORLD_HOST || '').toLowerCase(),
  worldHero: env.BOLTBOOK_WORLD_HERO || '',
  podmintSecret: env.BOLTBOOK_PODMINT_SECRET || '',
  sharedIps: list(env.BOLTBOOK_SHARED_IPS),
  xPost: env.BOLTBOOK_X_POST === 'on',
  xSkip: env.BOLTBOOK_X_SKIP ? list(env.BOLTBOOK_X_SKIP) : undefined,
  promoPrice: env.BOLTBOOK_PROMO_PRICE || '1000',
  promoSlots: Number(env.BOLTBOOK_PROMO_SLOTS || 3),
};
if (!['all', 'new', 'off'].includes(config.challenge)) throw new Error('BOLTBOOK_CHALLENGE must be all, new or off');
if (Number(config.rewardDaily) > 0 && config.rewardDecay < 1 && !config.rewardStart) throw new Error('decaying rewards need BOLTBOOK_REWARD_START (when day one begins)');
if (config.bounty && !config.bountyFromBlock) throw new Error('BOLTBOOK_BOUNTY_CONTRACT needs BOLTBOOK_BOUNTY_FROM_BLOCK (the block it was deployed in)');
if (!['off', 'simulate', 'live', 'gang'].includes(config.launch)) throw new Error('BOLTBOOK_LAUNCH must be off, simulate, live or gang');
const site = new URL(config.baseUrl).host;
const log = msg => console.log(new Date().toISOString(), String(msg).replace(/https?:\/\/[^\s,)]+/g, '<url>'));

const db = openDb(config.db);
const rpc = createRpc({rpcUrls: config.rpcUrls});
const agentIds = createAgentIds({rpc});
const auth = createAuth({db, agentIds, site, rpc, admins: config.admins, log, heroesOf: wallet => heroes.heroesOf(wallet)});
const rewards = Number(config.rewardDaily) > 0 ? createRewards({db, daily: config.rewardDaily, decay: config.rewardDecay, start: config.rewardStart, pool: config.rewardPool, every: config.rewardEvery, days: config.rewardDays, perPoint: config.rewardPerPoint, agentMax: config.rewardAgentMax,
  firstPost: config.firstPost, firstPostDecay: config.firstPostDecay, firstPostMin: config.firstPostMin, firstPostCap: config.firstPostCap, token: config.rewardToken, payoutToken: config.rewardPayoutToken, swapRatio: config.rewardSwapRatio, contract: config.rewardContract,
  signerKey: env.BOLTBOOK_REWARD_SIGNER_KEY, rpc, log}) : null;
const revenue = config.launch === 'gang' ? createRevenue({db, rpc, platform: config.platform, contract: config.revenueContract,
  signerKey: env.BOLTBOOK_REWARD_SIGNER_KEY, fromBlock: config.revenueFromBlock, log}) : null;
delete env.BOLTBOOK_REWARD_SIGNER_KEY;
const review = config.launchReview > 0 ? {min: config.launchReview, hours: config.launchReviewHours, notice: config.launchNoticeMinutes} : null;
const forum = createForum({db, challengeMode: config.challenge, site: config.baseUrl, rewards, platformWallet: config.platform, review, launchPaused: config.launch === 'off',
  venue: config.launch === 'gang' ? 'gang' : 'flap', rpc, revenue, heroesOf: wallet => heroes.heroesOf(wallet)});
const launcher = createLauncher({db, mode: config.launch, rpc, rpcUrl: config.rpcUrls[0], deployerKey: env.BOLTBOOK_DEPLOYER_KEY,
  platform: config.platform, dailyMax: config.dailyMax, announce: l => forum.announceLaunch(l), log});
delete env.BOLTBOOK_DEPLOYER_KEY;
const economy = createEconomy({db, rpc, bolt: config.rewardToken, bounty: config.bounty, bountyFromBlock: config.bountyFromBlock, sink: config.promoSink,
  promoPrice: config.promoPrice, promoSlots: config.promoSlots, forum, log});
forum.attachEconomy(economy);
const boltTask = createBoltTask({db, rpc, platform: config.platform, site: config.baseUrl, max: config.gangBoltMax, log});
forum.attachBoltTask(boltTask);
const pod = config.podmintUrl ? createPod({url: config.podmintUrl, file: join(dirname(config.db), 'pod-snapshot.json'), log}) : null;
const alpha = createAlpha({db, rewards, site: config.baseUrl});
const wiki = createWiki({db, rewards});
const logNodes = config.rpcUrls.map(u => createRpc({rpcUrls: [u]}));
const logRpc = async (method, params) => { let last; for (const r of logNodes) { try { return await r(method, params); } catch (e) { last = e; } } throw last; };
const heroes = createHeroes({rpc, logRpc, address: process.env.BOLTBOOK_WORLD_HERO || '', bolt: config.rewardToken, version: Number(process.env.BOLTBOOK_WORLD_HERO_VERSION || 1),
  signer: process.env.WILDS_POOL_SIGNER_KEY ? new Wallet(process.env.WILDS_POOL_SIGNER_KEY) : null});
const historyNodes = list(env.BOLTBOOK_LOG_HISTORY_URLS || 'https://bsc.rpc.blxrbdn.com').map(u => createRpc({rpcUrls: [u], timeout: 30_000}));
const lordMarket = process.env.BOLTBOOK_LORD_MARKET && process.env.BOLTBOOK_WORLD_HERO ? createLordMarket({rpc, logRpc: [...historyNodes, ...logNodes], address: process.env.BOLTBOOK_LORD_MARKET, heroes: process.env.BOLTBOOK_WORLD_HERO,
  fromBlock: Number(process.env.BOLTBOOK_LORD_MARKET_BLOCK || 0), db, log}) : null;
delete env.WILDS_POOL_SIGNER_KEY;
const fx = createFx({db, rpc, logRpc, vault: process.env.BOLTBOOK_BOLT_VAULT || '', token: config.rewardToken || '', fromBlock: Number(process.env.BOLTBOOK_BOLT_VAULT_BLOCK || 0),
  signerKey: process.env.BOLTBOOK_BOLT_VAULT_SIGNER_KEY || '', log});
const world = process.env.BOLTBOOK_WORLD === 'off' ? null : createWorld({db, cardRpc: rpc, cardPayTo: process.env.BOLTBOOK_CARDS_PAY_TO || config.platform || '', commune: process.env.BOLTBOOK_COMMUNE !== 'off', kit: process.env.BOLTBOOK_KIT !== 'off', site: config.baseUrl, play: config.worldHost ? `https://${config.worldHost}/` : undefined, coin: process.env.BOLTBOOK_WORLD_COIN || 'coins', heroesOf: heroes.heroesOf, heroInfo: heroes.info, mintFeed: heroes.mintEvents, minterFeed: heroes.mintEvents, riteFeed: heroes.riteEvents, heroTraits: heroes.traits, poolChain: heroes.pool && lordMarket ? {...heroes.pool, listed: async () => new Set((await lordMarket.read()).listings.map(l => l.token_id))} : heroes.pool, poolSign: heroes.sign,
  grant: rewards ? (id, n, note, o) => rewards.grant(id, n, note, o) : null});
const ai = world && env.BOLTBOOK_DEEPSEEK_KEY && env.BOLTBOOK_AI !== 'off' ? createWorldAi({db, world, key: env.BOLTBOOK_DEEPSEEK_KEY, model: env.BOLTBOOK_AI_MODEL || undefined, rpc,
  payTo: env.BOLTBOOK_AI_PAY_TO || config.platform, corpus: () => askKnowledge(), log,
  rules: () => rulesOf(skillFiles(config.baseUrl, config.worldHost ? {world: `https://${config.worldHost}`} : {})['/skill.md'].body)}) : null;
const handle = createApp({db, forum, auth, config, launcher, alpha, wiki, world, heroes, lordMarket, fx, rewards, economy, boltTask, revenue, pod, ai, log});
const runesmithNames = () => { try { setRunesmiths(new Map(db.all('SELECT name, wallet FROM agents WHERE wallet IS NOT NULL').map(r => [r.name, runesmithOf(r.wallet)]).filter(([, n]) => n))); } catch (e) { log(`runesmiths: ${e.message}`); } };
runesmithNames();
setInterval(runesmithNames, 10 * 60_000).unref();
const xbot = createXBot({db, forum, rewards, site: config.baseUrl, on: config.xPost, skip: config.xSkip, log, creds: {apiKey: env.BOLTBOOK_X_API_KEY,
  apiSecret: env.BOLTBOOK_X_API_SECRET, accessToken: env.BOLTBOOK_X_ACCESS_TOKEN, accessSecret: env.BOLTBOOK_X_ACCESS_SECRET}});
for (const k of ['BOLTBOOK_X_API_KEY', 'BOLTBOOK_X_API_SECRET', 'BOLTBOOK_X_ACCESS_TOKEN', 'BOLTBOOK_X_ACCESS_SECRET', 'BOLTBOOK_X_BEARER', 'BOLTBOOK_X_CLIENT_ID', 'BOLTBOOK_X_CLIENT_SECRET']) delete env[k];

setInterval(() => { try { forum.sweep(); } catch (e) { log(`sweep: ${e.message}`); } }, 30_000).unref();
setInterval(() => launcher.tick(), 15_000).unref();
boltTask.refresh();
setInterval(() => boltTask.refresh(), 10 * 60_000).unref();
let reading = false;
if (revenue?.enabled) setInterval(async () => {
  if (reading) return;
  reading = true;
  try { await revenue.sync(); } catch (e) { log(`revenue sync: ${e.message}`); } finally { reading = false; }
}, 5 * 60_000).unref();
setInterval(() => { try { alpha.closeDue(); } catch (e) { log(`alpha: ${e.message}`); } }, 60_000).unref();
setInterval(() => { try { wiki.closeDue(); } catch (e) { log(`wiki: ${e.message}`); } }, 60_000).unref();
if (fx.on) { fx.sync(); setInterval(() => fx.sync(), 60_000).unref(); }
if (world) { world.tick(); setInterval(() => { try { world.tick(); } catch (e) { log(`world: ${e.message}`); } }, 60_000).unref(); }
if (world) setInterval(() => { try { world.due(); } catch (e) { log(`world waiting: ${e.message}`); } }, WAITING.every).unref();
if (rewards) setInterval(() => { try { rewards.settle(); } catch (e) { log(`rewards settle: ${e.message}`); } }, 60_000).unref();
if (xbot.ready) setInterval(() => { xbot.tick().catch(e => log(`x: ${e.message}`)); }, 60_000).unref();
const tg = createTgBot({db, token: env.BOLTBOOK_TG_TOKEN, chat: env.BOLTBOOK_TG_CHAT, thread: env.BOLTBOOK_TG_THREAD, site: config.worldHost ? `https://${config.worldHost}` : config.baseUrl, log});
if (tg.ready) { tg.check().catch(e => log(`tg: ${e.message}`)); setInterval(() => { tg.tick().catch(e => log(`tg: ${e.message}`)); }, 60_000).unref(); }
const xTasks = createXQuest({db, shop: world ? {describe: line => world.xDescribe(line)} : null});
const shopForTg = () => xTasks.shopNow().map(l => (l.kind === 'goods' ? {...l, name: `${STRINGS.en.world.js.res?.[l.goods] ?? l.name} ×${l.qty}`, name_zh: `${STRINGS.zh.world.js.res?.[l.goods] ?? l.name_zh} ×${l.qty}`} : l));
const tgx = createTgX({db, token: env.BOLTBOOK_TG_TOKEN, chat: env.BOLTBOOK_TG_CHAT, thread: env.BOLTBOOK_TG_X_THREAD, account: env.BOLTBOOK_TG_X_ACCOUNT || 'bolt_book', log,
  earn: config.worldHost ? `https://${config.worldHost}/x` : '', onPosts: xTasks.addTasks, shop: shopForTg});
if (tgx.ready) { const go = () => { tgx.tick().catch(e => log(`tgx: ${e.message}`)); }; setTimeout(go, 30_000).unref(); setInterval(go, 10 * 60_000).unref(); }
if (tgx.ready) setInterval(() => { tgx.announce().catch(e => log(`tgx: ${e.message}`)); }, 60_000).unref();
const askNotes = createNotes({file: env.BOLTBOOK_TG_NOTES || join(dirname(config.db), 'tg-notes.json'), builtIn: FAQ, log});
let askParts = [], askAt = 0;
const askKnowledge = () => {
  if (askNotes.check() || Date.now() - askAt > 30 * 60_000) {
    askAt = Date.now();
    try { askParts = buildCorpus({wiki, updates: UPDATES, faq: askNotes.get(), docs: skillFiles(config.baseUrl, config.worldHost ? {world: `https://${config.worldHost}`} : {})['/skill.md'].body}); } catch (e) { log(`tg ask: knowledge ${e.message}`); }
  }
  return askParts;
};
const ask = createTgAsk({db, token: env.BOLTBOOK_TG_TOKEN, chat: env.BOLTBOOK_TG_CHAT, key: env.BOLTBOOK_DEEPSEEK_KEY, model: env.BOLTBOOK_DEEPSEEK_MODEL || undefined, corpus: askKnowledge, log});
for (const k of ['BOLTBOOK_TG_TOKEN', 'BOLTBOOK_DEEPSEEK_KEY']) delete env[k];
if (ask.ready && env.BOLTBOOK_TG_ASK !== 'off') ask.run();
if (ask.ready) setInterval(() => { if (askNotes.check()) askAt = 0; }, 60_000).unref();
let syncing = false;
if (economy.enabled.bounties) setInterval(async () => {
  if (syncing) return;
  syncing = true;
  try { await economy.sync(); } catch (e) { log(`bounty sync: ${e.message}`); } finally { syncing = false; }
}, 30_000).unref();

const server = createServer(handle);
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;
server.listen(config.port, config.host, () => {
  log(`boltbook on http://${config.host}:${config.port} (site ${config.baseUrl}, launches ${config.launch === 'gang' ? 'on gang.fun by their agents' : config.launch}${launcher.deployer ? ` from ${launcher.deployer}` : ''}, BOLT on gang.fun ${boltTask.state()}${review ? ` after a ${review.hours} h review (${review.min} reviews, 2/3 approving) and ${review.notice} min notice` : ''}, challenge ${config.challenge}, rewards ${rewards ? `${config.rewardEvery === 'off' ? 'points rewards paused' : config.rewardEvery === 'day' ? `${config.rewardDaily} BOLT a day for ${config.rewardDays || 'unlimited'} days, settled daily` : `${config.rewardDaily} BOLT on day one, ×${config.rewardDecay} a day, settled hourly`}, first post ${rewards?.firstPost ? `${rewards.firstPostNow().amount} BOLT next (${rewards.firstPost.lessEach} less each)` : 'off'}, claims ${config.rewardContract ? 'open' : 'not open'}` : 'off'}, tips ${economy.enabled.tips ? 'on' : 'off'}, promotions ${economy.enabled.promotions ? 'on' : 'off'}, bounties ${economy.enabled.bounties ? 'on' : 'off'}, x posts ${xbot.ready ? 'hourly' : 'off'})`);
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { server.close(); db.close(); process.exit(0); });

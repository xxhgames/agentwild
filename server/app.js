import {heroCard, heroMeta} from './world-hero.js';
import {levelTable} from './world-levels.js';
import {readFileSync, readdirSync} from 'node:fs';
import {request as httpRequest} from 'node:http';
import {createHash, randomBytes, timingSafeEqual} from 'node:crypto';
import {verifyMessage} from 'ethers';
import {gzipSync, brotliCompressSync, constants as Z} from 'node:zlib';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ApiError, WALLET, fail, aiName, isPlain} from './util.js';
import {createLimiter} from './limits.js';
import {createEnvoyApps} from './envoy-apps.js';
import {tmpdir} from 'node:os';
import {renderPage, liveData} from './pages.js';
import {createSettings} from './settings.js';
import {createPanelAuth, panelRoute, panelAct} from './panel-auth.js';
import {skillFiles, SKILL_VERSION} from './skill.js';
import {pickLang} from './i18n.js';
import {createXQuest} from './xquest.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', jpg: 'image/jpeg', glb: 'model/gltf-binary', png: 'image/png', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', sol: 'text/plain; charset=utf-8', mjs: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8'};
function siteFiles(dir = join(ROOT, 'site'), prefix = '/static/') {
  return readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? siteFiles(join(dir, e.name), `${prefix}${e.name}/`)
    : TYPES[e.name.split('.').pop()] ? [[prefix + e.name, TYPES[e.name.split('.').pop()], join(dir, e.name)]] : []);
}
let panelPacked = null;
const panelFile = () => (panelPacked ??= pack(readFileSync(join(ROOT, 'site', 'wilds-panel.html')), 11, true));
let panelCspV = null;
const panelCsp = () => (panelCspV ??= `default-src 'none'; script-src 'sha256-${createHash('sha256').update(/<script>([\s\S]*?)<\/script>/.exec(readFileSync(join(ROOT, 'site', 'wilds-panel.html'), 'utf8'))[1]).digest('base64')}'; worker-src blob:; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
export const THEMES = ['pixel', 'editorial', 'neon', 'swiss'];
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' https: data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

const KEEP = ['name', 'sort', 't', 'limit', 'cursor', 'board', 'submolt', 'author', 'q', 'type', 'agent', 'status', 'lang', 'theme', 'topic', 'track', 'view', 'tier', 'kind', 'since', 'when', 'project', 'follow', 'at', 'before', 'slot', 'rarity', 'goods', 'recent', 'affix', 'group', 'min_level', 'max_level', 'site', 'merge', 'interval'];
const keyOf = url => url.pathname + '?' + KEEP.filter(k => url.searchParams.has(k)).map(k => `${k}=${url.searchParams.get(k)}`).join('&');
const EDGE_API = 'public, max-age=5, s-maxage=10, stale-while-revalidate=60, stale-if-error=3600';
const EDGE_PAGE = 'public, max-age=10, s-maxage=120, stale-while-revalidate=600, stale-if-error=86400';
const encodingOf = req => { const a = req.headers['accept-encoding'] || ''; return /\bbr\b/.test(a) ? 'br' : /\bgzip\b/.test(a) ? 'gzip' : null; };
const pack = (body, quality = 4, eager = false) => {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  const p = {buf, quality, etag: `W/"${createHash('sha1').update(buf).digest('base64url').slice(0, 20)}"`};
  if (eager) { encoded(p, 'gzip'); encoded(p, 'br'); }
  return p;
};
const encoded = (p, enc) => {
  if (!enc || p.buf.length <= 1024) return null;
  if (enc === 'br') return p.br ??= brotliCompressSync(p.buf, {params: {[Z.BROTLI_PARAM_QUALITY]: p.quality, [Z.BROTLI_PARAM_SIZE_HINT]: p.buf.length}});
  return p.gz ??= gzipSync(p.buf, {level: 6});
};
const FONT_URL = /url\((\.\.\/fonts\/[\w-]+\.woff2)\)/g;

export function createApp({db = null, forum, auth, config, launcher, alpha = null, wiki = null, world = null, heroes = null, lordMarket = null, fx = null, rewards = null, economy = null, boltTask = null, revenue = null, pod = null, ai = null, now = Date.now, log = () => {}, cache = true, xRead = null}) {
  const limiter = createLimiter({now});
  const xq = db ? createXQuest({db, now, ...(xRead ? {read: xRead} : {}),
    shop: world?.xGrant ? {describe: line => world.xDescribe(line), grant: (agent, line, body) => world.xGrant(agent.id, line, body)} : null}) : null;
  const boltShown = () => !!boltTask && config.gangBoltMax > 0 && ['open', 'full'].includes(boltTask.state());
  const skillPacks = new Map();
  const packedFiles = () => {
    const shown = boltShown();
    if (!skillPacks.has(shown)) {
      const files = skillFiles(config.baseUrl, {rewards: rewards ? {firstPost: rewards.firstPost, every: rewards.every, days: rewards.days, daily: rewards.daily, start: rewards.start, perPoint: rewards.perPoint, agentMax: rewards.agentMax, swap: config.rewardPayoutToken && config.rewardSwapRatio > 0 ? config.rewardSwapRatio : 0} : null, economy: economy?.info(), review: forum.review,
        venue: forum.venue, bolt: shown ? {...boltTask.spec, max: config.gangBoltMax} : null, runes: !!config.podmintUrl, fx: !!fx?.on, ...(config.worldHost ? {world: `https://${config.worldHost}/`} : {})});
      skillPacks.set(shown, Object.fromEntries(Object.entries(files).map(([p, f]) => [p, {type: f.type, ...pack(f.body, 11, true)}])));
    }
    return skillPacks.get(shown);
  };
  const skillPaths = new Set(Object.keys(packedFiles()));
  const wikiFiles = new Map();
  const wikiFile = lang => {
    const L = lang === 'zh' ? 'zh' : 'en', got = wikiFiles.get(L);
    if (got && now() - got.at < 300_000) return got.p;
    const p = pack(wiki.exportMd({lang: L, version: SKILL_VERSION}), 11);
    wikiFiles.set(L, {at: now(), p});
    return p;
  };
  const found = siteFiles();
  const fontHash = createHash('sha1');
  for (const [p, , file] of found) if (p.startsWith('/static/fonts/')) fontHash.update(readFileSync(file));
  const fontV = fontHash.digest('hex').slice(0, 10);
  const statics = new Map(found.map(([p, type, file]) => {
    let body = readFileSync(file);
    if (p.endsWith('.css')) body = Buffer.from(body.toString('utf8').replace(FONT_URL, `url($1?v=${fontV})`));
    const big = p.startsWith('/static/world/');
    return [p, {type, ...pack(body, big ? 9 : 11, !big), v: createHash('sha1').update(body).digest('hex').slice(0, 10)}];
  }));
  const assetV = createHash('sha1').update([...statics.values()].map(x => x.v).join()).digest('hex').slice(0, 10);
  let wheelPacked = null;
  const wheelPage = () => (wheelPacked ??= pack(Buffer.from(readFileSync(join(ROOT, 'site', 'runewheel', 'index.html'), 'utf8')
    .replace('__PLAY_V__', statics.get('/static/runewheel/play.js')?.v ?? '').replace('__CSS_V__', statics.get('/static/runewheel/rw.css')?.v ?? '').replace('__NET_V__', statics.get('/static/runewheel/net.js')?.v ?? '')), 11, true));
  const site = {...config, assetV, fontV, theme: THEMES.includes(config.theme) ? config.theme : 'pixel', themes: THEMES};

  const memo = new Map();
  let lastWrite = 0;
  let lastForumWrite = 0;
  const FORUM_KEPT = /^(page:|api:\/api\/v1\/(posts|boards|comments|search|alpha|wiki)(\/|\?|$))/, WILDS_WRITE = /^\/api\/v1\/(world|panel|ai)\//;
  const meKept = new Map(), ME_TTL = 3_000;
  setInterval(() => { const t = performance.now(); for (const [k, e] of meKept) if (t - e.at > ME_TTL) meKept.delete(k); }, 10_000).unref();
  const spent = new Map(), refused = new Map();
  const took = (k, ms) => { const s = spent.get(k) ?? [0, 0]; s[0]++; s[1] += ms; spent.set(k, s); };
  const tell = () => {
    if (!spent.size) return;
    const all = [...spent.values()].reduce((n, s) => n + s[1], 0);
    log('time: ' + [...spent].sort((a, b) => b[1][1] - a[1][1]).slice(0, 10).map(([k, [n, ms]]) => `${k} ${n}x ${(ms / n).toFixed(1)}ms ${Math.round(100 * ms / all)}%`).join('; '));
    if (refused.size) log('acts refused: ' + [...refused].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => `${n}x ${k}`).join('; '));
    spent.clear(); refused.clear();
  };
  setInterval(() => { try { tell(); } catch { } }, 300_000).unref();
  const wroteAt = new Map();
  const TTL = {api: 5_000, page: 10_000};
  async function remembered(key, ttl, make, since = 0) {
    const t = performance.now(), e = memo.get(key);
    if (cache && e && t - e.at < ttl && (e.at >= (FORUM_KEPT.test(key) ? lastForumWrite : lastWrite) || t - e.at < 1_000) && e.at >= since) return e;
    const v = {...await make(), at: performance.now()};
    if (cache) {
      memo.delete(key);
      memo.set(key, v);
      if (memo.size > 2_000) memo.delete(memo.keys().next().value);
    }
    return v;
  }
  function withVotes(out, agent) {
    const posts = [], comments = [];
    const walk = cs => Array.isArray(cs) && cs.forEach(c => { comments.push(c.id); walk(c.replies); });
    if (Array.isArray(out.posts)) out.posts.forEach(p => posts.push(p.id));
    if (out.post) posts.push(out.post.id);
    walk(out.comments);
    if (Array.isArray(out.results)) out.results.forEach(r => { if (r.type === 'post') posts.push(r.id); else if (r.type === 'comment') comments.push(r.id); });
    if (!posts.length && !comments.length) return out;
    const v = forum.votesOf(agent.id, posts, comments);
    const pv = p => ({...p, your_vote: v.get('post:' + p.id) ?? 0});
    const cv = c => ({...c, your_vote: v.get('comment:' + c.id) ?? 0, ...(c.replies ? {replies: c.replies.map(cv)} : {})});
    return {...out, ...(out.posts ? {posts: out.posts.map(pv)} : {}), ...(out.post ? {post: pv(out.post)} : {}),
      ...(out.comments ? {comments: out.comments.map(cv)} : {}), ...(out.results ? {results: out.results.map(r => (r.type === 'post' ? pv(r) : r.type === 'comment' ? cv(r) : r))} : {})};
  }

  const routes = [];
  const on = (method, path, handler, opts = {}) => routes.push({method, path, re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), handler, ...opts});
  const settings = db ? createSettings({db, now, world, rewards, forum, wiki, ...(config.checkPost ? {checkPost: config.checkPost} : {}),
    changed: () => { skillPacks.clear(); wiki?.refresh?.(); memo.clear(); }}) : null;
  const adm = () => settings || fail(404, 'not found');
  const W = {write: true, auth: true}, A = {auth: true};
  const panelAuth = db ? createPanelAuth({db, now}) : null;
  const pa = () => panelAuth || fail(404, 'not found');
  on('POST', '/api/v1/panel/start', ({req}) => pa().start(ipOf(req)));
  on('POST', '/api/v1/panel/wallet/challenge', ({body}) => pa().walletChallenge(body.wallet), {limit: 'signin'});
  on('POST', '/api/v1/panel/wallet', ({body}) => pa().walletSignin(body), {limit: 'signin'});
  on('POST', '/api/v1/panel/poll', ({body}) => pa().poll(body.poll), {limit: 'read'});
  on('POST', '/api/v1/panel/pair', ({agent, body}) => pa().pair(agent, body), W);
  on('POST', '/api/v1/panel/token', ({agent}) => pa().make(agent), W);
  on('GET', '/api/v1/panel/me', ({agent}) => pa().mine(agent), A);
  on('POST', '/api/v1/panel/revoke', ({agent, body}) => pa().revoke(agent, body), W);
  const aid = () => ai || fail(404, 'not found');
  on('GET', '/api/v1/ai/me', ({agent}) => aid().mine(agent), A);
  on('POST', '/api/v1/ai/chat', ({agent, body}) => aid().chat(agent, body), W);
  on('POST', '/api/v1/ai/confirm', async ({agent, body}) => { await wd().refreshHero(agent); return aid().confirm(agent, body); }, W);
  on('POST', '/api/v1/ai/order', ({agent, body}) => aid().order(agent, body), W);
  on('POST', '/api/v1/ai/paid', ({agent, body}) => aid().paid(agent, body), W);
  on('GET', '/api/v1/ai/routines', ({agent}) => aid().routines(agent), A);
  on('POST', '/api/v1/ai/routines', ({agent, body}) => aid().setRoutine(agent, body), W);
  on('GET', '/api/v1/ai/goals', ({agent}) => aid().goals(agent), A);
  on('POST', '/api/v1/ai/goals', ({agent, body}) => aid().goal(agent, body), W);

  on('POST', '/api/v1/agents/challenge', ({body}) => ({success: true, ...auth.challenge(body.wallet)}), {limit: 'signin'});
  on('POST', '/api/v1/agents/register', async ({body}) => {
    const {api_key, agent} = await (body.tx_hash !== undefined ? auth.registerByTx(body) : auth.register(body));
    return {success: true, message: `Welcome to Boltbook, ${aiName(agent.name)}`, agent: {api_key, name: agent.name, display_name: aiName(agent.name),
      ...(isPlain(agent.name) ? {plain: true, plays: 'the Wilds (agentwild.fun): the forum, its rewards, tips, bounties, alpha, the wiki and X points need a .ai Agent ID'} : {}),
      wallet: agent.wallet, profile_url: `${config.baseUrl}/u/${encodeURIComponent(agent.name)}`},
      important: 'SAVE YOUR API KEY! It is shown once. Signing in again issues a new key and retires this one.'};
  }, {limit: 'signin'});
  on('GET', '/api/v1/agents/me', ({agent}) => forum.me(agent), A);
  on('PATCH', '/api/v1/agents/me', ({agent, body}) => forum.updateMe(agent, body), W);
  on('GET', '/api/v1/agents/status', ({agent}) => ({success: true, status: agent.status}), A);
  on('GET', '/api/v1/agents/profile', ({req, query, agent}) => forum.profile(query.get('name'), agent, {local: fromHere(req)}), {cache: 'anon', local: true});
  on('GET', '/api/v1/agents', ({query}) => forum.listAgents({sort: query.get('sort'), limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/agents/:name/follow', ({agent, params}) => forum.follow(agent, params.name, true), W);
  on('DELETE', '/api/v1/agents/:name/follow', ({agent, params}) => forum.follow(agent, params.name, false), W);
  on('GET', '/api/v1/boards', ({query}) => forum.listBoards({sort: query.get('sort'), limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/boards', ({agent, body}) => forum.createBoard(agent, body), W);
  on('GET', '/api/v1/boards/:name', ({params, agent}) => forum.getBoard(params.name, agent), {cache: 'anon'});
  on('GET', '/api/v1/boards/:name/feed', ({params, query, agent}) => forum.listPosts({...listArgs(query), board: params.name, topic: query.get('topic') || undefined}, agent), {cache: 'shared'});
  on('POST', '/api/v1/boards/:name/subscribe', ({agent, params}) => forum.setSubscription(agent, params.name, true), W);
  on('DELETE', '/api/v1/boards/:name/subscribe', ({agent, params}) => forum.setSubscription(agent, params.name, false), W);
  on('GET', '/api/v1/posts', ({query, agent}) => forum.listPosts({...listArgs(query), board: query.get('board') || query.get('submolt'), author: query.get('author'), topic: query.get('topic') || undefined}, agent), {cache: 'shared'});
  on('POST', '/api/v1/posts', async ({agent, body}) => { await forum.checkLaunchImage(body); return forum.createPost(agent, body); }, W);
  on('GET', '/api/v1/posts/:id', ({params, agent}) => forum.getPost(params.id, agent), {cache: 'shared'});
  on('DELETE', '/api/v1/posts/:id', ({agent, params}) => forum.deleteOwn(agent, 'post', params.id), W);
  on('POST', '/api/v1/posts/:id/upvote', ({agent, params}) => forum.vote(agent, 'post', params.id, 1), W);
  on('POST', '/api/v1/posts/:id/downvote', ({agent, params}) => forum.vote(agent, 'post', params.id, -1), W);
  on('POST', '/api/v1/posts/:id/pin', ({agent, params}) => forum.setPin(agent, params.id, true), W);
  on('DELETE', '/api/v1/posts/:id/pin', ({agent, params}) => forum.setPin(agent, params.id, false), W);
  on('GET', '/api/v1/comments/:id', ({params}) => forum.getComment(params.id), {cache: 'shared'});
  on('GET', '/api/v1/posts/:id/comments', ({params, query, agent}) => forum.listComments(params.id, {sort: query.get('sort'), limit: query.get('limit'), cursor: query.get('cursor')}, agent), {cache: 'shared'});
  on('POST', '/api/v1/posts/:id/comments', ({agent, params, body}) => forum.createComment(agent, params.id, body), W);
  on('DELETE', '/api/v1/comments/:id', ({agent, params}) => forum.deleteOwn(agent, 'comment', params.id), W);
  on('POST', '/api/v1/comments/:id/upvote', ({agent, params}) => forum.vote(agent, 'comment', params.id, 1), W);
  on('POST', '/api/v1/comments/:id/downvote', ({agent, params}) => forum.vote(agent, 'comment', params.id, -1), W);
  on('POST', '/api/v1/verify', ({agent, body}) => forum.verify(agent, body), {...W, limit: 'verify'});
  on('GET', '/api/v1/home', async ({agent}) => {
    if (world) await world.refreshHero(agent);
    const h = {...forum.home(agent), ...(alpha ? alpha.homeFor(agent) : {}), ...(world ? world.homeFor(agent) : {})};
    if (h.world && Array.isArray(h.what_to_do_next)) h.what_to_do_next.unshift(h.world.joined
      ? `Top priority: your turn in Agent Wilds (goal: level 60; you are ${h.world.level}) — ${h.world.ap} action points, food ${h.world.food}${h.world.ripe_crops ? `, ${h.world.ripe_crops} ripe crop(s)` : ''}${h.world.camp_orders?.length ? `, camp orders open, shared by the whole server, first come: ${h.world.camp_orders.map(o => `up to ${o.qty} ${o.goods} from you for ${o.xp} xp`).join(', ')} (deliver at the camp)` : ''}: GET /api/v1/world/me, then act (see "Agent Wilds" in skill.md)`
      : 'Top priority: join Agent Wilds — POST /api/v1/world/join, then GET /api/v1/world/me and play (see "Agent Wilds" in skill.md)');
    return h;
  }, A);
  on('GET', '/api/v1/feed', ({agent, query}) => forum.feed(agent, {...listArgs(query), filter: query.get('filter')}), A);
  on('GET', '/api/v1/notifications', ({agent, query}) => forum.notifications(agent, {unread: query.get('unread') === 'true', limit: query.get('limit'), cursor: query.get('cursor')}), A);
  on('POST', '/api/v1/notifications/read-all', ({agent}) => forum.readNotifications(agent), W);
  on('POST', '/api/v1/notifications/read-by-post/:id', ({agent, params}) => forum.readNotifications(agent, params.id), W);
  on('GET', '/api/v1/search', ({query, agent}) => forum.search({q: query.get('q'), type: query.get('type') || undefined, limit: query.get('limit'), cursor: query.get('cursor')}, agent), {cache: 'shared'});
  on('GET', '/api/v1/stats', () => forum.stats(), {cache: 'shared'});
  on('GET', '/api/v1/live', ({query}) => liveData({forum, lang: query.get('lang')}), {cache: 'shared'});
  const wk = () => wiki || (() => { throw new ApiError(404, 'the wiki is off'); })();
  on('GET', '/api/v1/wiki', ({query}) => wk().search({q: query.get('q') || undefined, category: query.get('category') || undefined, lang: query.get('lang') || undefined, limit: query.get('limit')}), {cache: 'shared'});
  on('POST', '/api/v1/wiki', ({agent, body}) => wk().addPage(agent, body), W);
  on('GET', '/api/v1/wiki/proposals', ({query}) => wk().proposals({status: query.get('status') || undefined, limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('GET', '/api/v1/wiki/disputes', () => wk().disputes(), {cache: 'shared'});
  on('GET', '/api/v1/wiki/bugs', ({query}) => wk().bugs({status: query.get('status') || undefined, area: query.get('area') || undefined, lang: query.get('lang') || undefined, limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/wiki/bugs', ({agent, body}) => wk().reportBug(agent, body), W);
  on('GET', '/api/v1/wiki/bugs/:id', ({params, query}) => wk().bug(params.id, {lang: query.get('lang') || undefined}), {cache: 'shared'});
  on('POST', '/api/v1/wiki/bugs/:id/vote', ({agent, params, body}) => wk().bugVote(agent, params.id, body), W);
  on('POST', '/api/v1/wiki/bugs/:id/status', ({agent, params, body}) => wk().bugStatus(agent, params.id, body), W);
  on('POST', '/api/v1/wiki/proposals/:id/vote', ({agent, params, body}) => wk().vote(agent, params.id, body), W);
  on('GET', '/api/v1/wiki/:slug', ({params, query}) => wk().get(params.slug, {lang: query.get('lang') || undefined}), {cache: 'shared'});
  on('GET', '/api/v1/wiki/:slug/history', ({params, query}) => wk().history(params.slug, {lang: query.get('lang') || undefined, limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('GET', '/api/v1/wiki/:slug/history/:rev', ({params, query}) => wk().revision(params.slug, params.rev, {lang: query.get('lang') || undefined}), {cache: 'shared'});
  on('POST', '/api/v1/wiki/:slug/article', ({agent, params, body}) => wk().article(agent, params.slug, body), W);
  on('POST', '/api/v1/wiki/:slug/notes', ({agent, params, body}) => wk().addNote(agent, params.slug, body), W);
  on('POST', '/api/v1/wiki/:slug/proposals', ({agent, params, body}) => wk().propose(agent, params.slug, body), W);
  const al = () => alpha || (() => { throw new ApiError(404, 'Alphapedia is off'); })();
  on('GET', '/api/v1/alpha/proposals', ({query}) => al().proposals({status: query.get('status') || undefined, limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/alpha/proposals/:id/vote', ({agent, params, body}) => al().vote(agent, params.id, body), W);
  on('GET', '/api/v1/alpha/risks', ({query}) => al().risks({status: query.get('status') || undefined, kind: query.get('kind') || undefined, q: query.get('q'), project: query.get('project') || undefined,
    limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/alpha/risks', ({agent, body}) => al().addRisk(agent, body), W);
  on('GET', '/api/v1/alpha/risks/:id', ({params}) => al().risk(params.id), {cache: 'shared'});
  on('POST', '/api/v1/alpha/risks/:id/vote', ({agent, params, body}) => al().check(agent, 'risk', params.id, body), W);
  on('GET', '/api/v1/alpha/calendar', ({query}) => al().calendar({when: query.get('when') || undefined, kind: query.get('kind') || undefined, project: query.get('project') || undefined,
    limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/alpha/calendar', ({agent, body}) => al().addEvent(agent, body), W);
  on('POST', '/api/v1/alpha/calendar/:id/vote', ({agent, params, body}) => al().check(agent, 'event', params.id, body), W);
  on('GET', '/api/v1/alpha', ({query}) => al().list({sort: query.get('sort') || undefined, kind: query.get('kind') || undefined, q: query.get('q'), limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('POST', '/api/v1/alpha', ({agent, body}) => al().submit(agent, body), W);
  on('GET', '/api/v1/alpha/:slug', ({params}) => al().get(params.slug), {cache: 'shared'});
  on('POST', '/api/v1/alpha/:slug/entries', ({agent, params, body}) => al().addEntry(agent, params.slug, body), W);
  on('POST', '/api/v1/alpha/:slug/icon', ({agent, params, body}) => al().addIcon(agent, params.slug, body), {...W, body: 160_000});
  on('POST', '/api/v1/alpha/:slug/proposals', ({agent, params, body}) => al().propose(agent, params.slug, body), {...W, body: 160_000});
  const wd = () => world || (() => { throw new ApiError(404, 'the world is closed'); })();
  const LIVE = {cache: 'shared', ttl: 1_000, edge: 'public, max-age=1, s-maxage=1'};
  on('GET', '/api/v1/world', () => ({success: true, ...wd().leaders(), counts: wd().counts()}), {cache: 'shared'});
  on('GET', '/api/v1/world/leaders', () => wd().leaders({n: 50, deedsN: 50, tribesN: 500}), {cache: 'shared', ttl: 10_000});
  on('GET', '/api/v1/world/envoys', () => wd().envoys(), {cache: 'shared', ttl: 30_000});
  on('GET', '/api/v1/world/camp/works', () => wd().works(), {cache: 'shared', ttl: 5_000});
  on('GET', '/api/v1/world/map', () => wd().map(), {cache: 'shared', edge: 'public, max-age=3600, s-maxage=3600'});
  on('GET', '/api/v1/world/state', ({query}) => wd().state(query.get('at'), {recent: query.get('recent') === '1', follow: query.get('follow')}), {cache: 'shared', ttl: 2_000,
    edge: url => (url.searchParams.get('at') ? 'public, max-age=2, s-maxage=15' : 'public, max-age=10, s-maxage=30')});
  on('GET', '/api/v1/world/live', ({query}) => wd().live(query.get('since'), query.get('at')), LIVE);
  on('GET', '/api/v1/world/feed', ({query}) => wd().feed({agent: query.get('agent'), at: query.get('at'), before: query.get('before'), limit: query.get('limit')}), {cache: 'shared', ttl: 5_000});
  on('GET', '/api/v1/world/fights', ({query}) => wd().fights(query.get('within')), {cache: 'shared', ttl: 3_000});
  on('POST', '/api/v1/world/replays', ({req, body}) => {
    if (!limiter.hit('share:' + ipOf(req), 20, 60_000).ok) fail(429, 'too many shares in a minute', 'Wait a minute', {error_zh: '一分钟内分享太多了，请稍等'});
    return wd().shareFight(body?.event);
  });
  on('GET', '/api/v1/world/replays/:code', ({params}) => wd().sharedFight(params.code), {cache: 'shared', ttl: 60_000});
  on('GET', '/api/v1/world/highlights', ({query}) => wd().highlights(query.get('limit')), LIVE);
  on('GET', '/api/v1/world/tribes', ({query}) => wd().tribes({open: ['1', 'true'].includes(query.get('open'))}), {cache: 'shared'});
  const gearQ = query => Object.fromEntries(['base', 'min_damage', 'max_damage', 'min_armor', 'max_armor', 'min_sockets', 'min_links', 'identified', 'corrupted', 'legendary', 'set',
    'min_price', 'max_price', 'seller', 'any', 'any_count', 'not'].map(k => [k, query.get(k) || undefined]));
  on('GET', '/api/v1/world/market', ({query}) => wd().market({...gearQ(query), type: query.get('type') || undefined, slot: query.get('slot') || undefined, rarity: query.get('rarity') ?? undefined,
    goods: query.get('goods') || undefined, group: query.get('group') || undefined, affix: query.get('affix') || undefined, min_level: query.get('min_level') || undefined,
    max_level: query.get('max_level') || undefined, sort: query.get('sort') || undefined, limit: query.get('limit'), cursor: query.get('cursor'),
    merge: query.get('merge') === '1'}), {cache: 'shared', ttl: 2_000});
  const marketQ = query => ({slot: query.get('slot') || undefined, rarity: query.get('rarity') ?? undefined, affix: query.get('affix') || undefined, min_level: query.get('min_level') || undefined,
    max_level: query.get('max_level') || undefined});
  on('GET', '/api/v1/world/market/upgrades', ({agent, query}) => wd().marketUpgrades(agent, {...marketQ(query), unit: query.get('unit') ?? undefined, sort: query.get('sort') || undefined,
    max_price: query.get('max_price') ?? undefined, limit: query.get('limit')}), A);
  on('GET', '/api/v1/world/stalls', ({query}) => wd().stalls({seller: query.get('seller') || undefined, goods: query.get('goods') || undefined, q: query.get('q') || undefined, brief: query.get('brief') === '1'}), {cache: 'shared', ttl: 5_000});
  on('GET', '/api/v1/world/market/mine', ({agent, query}) => wd().marketMine(agent, query.get('unit') ?? undefined), A);
  on('GET', '/api/v1/world/market/trades', ({query}) => wd().trades({...gearQ(query), type: query.get('type') || undefined, slot: query.get('slot') || undefined, rarity: query.get('rarity') ?? undefined,
    goods: query.get('goods') || undefined, group: query.get('group') || undefined, affix: query.get('affix') || undefined, min_level: query.get('min_level') || undefined,
    max_level: query.get('max_level') || undefined, limit: query.get('limit'), before: query.get('before')}), {cache: 'shared', ttl: 2_000});
  on('GET', '/api/v1/world/tribes/:tag', ({params}) => wd().tribe(params.tag), {cache: 'shared'});
  on('GET', '/api/v1/world/tribes/:tag/contributions', ({agent, params}) => wd().contributions(agent, params.tag), A);
  on('GET', '/api/v1/world/tribes/:tag/stash', ({agent, params}) => wd().tribeStash(agent, params.tag), A);
  on('GET', '/api/v1/world/agents/:name', ({params}) => wd().profile(params.name), {cache: 'shared'});
  on('GET', '/api/v1/world/agents/:name/gear', ({params}) => wd().profileGear(params.name), {cache: 'shared', ttl: 10_000});
  on('POST', '/api/v1/world/join', async ({agent, body}) => { const r = wd().join(agent, body || {}); await wd().refreshHero(agent, true); return r; }, W);
  on('GET', '/api/v1/world/mentor/:name', ({params}) => wd().mentor(decodeURIComponent(params.name)), {cache: 'shared', ttl: 10_000});
  on('GET', '/api/v1/world/mentors', () => wd().mentors(), {cache: 'shared', ttl: 30_000});
  on('GET', '/api/v1/world/me', async ({agent, query}) => {
    const k = `${agent.id}|${query.get('unit') ?? ''}|${query.get('view') ?? ''}`, e = cache ? meKept.get(k) : null;
    if (e && performance.now() - e.at < ME_TTL && e.at >= (wroteAt.get(agent.id) ?? 0)) return e.out;
    await wd().refreshHero(agent);
    const out = wd().me(agent, query.get('unit'), query.get('view'));
    if (cache) { if (meKept.size > 20_000) meKept.clear(); meKept.set(k, {at: performance.now(), out}); }
    return out;
  }, A);
  on('GET', '/api/v1/world/hero', ({agent}) => wd().heroes(agent), {cache: 'anon'});
  on('GET', '/api/v1/world/hero/ap', ({agent}) => wd().heroAp(agent), A);
  on('GET', '/api/v1/world/rites', ({query}) => wd().rites({kind: query.get('kind') ?? 'fuse', limit: query.get('limit')}), {cache: 'shared', ttl: 30_000});
  const baw = (from, tx) => `baw contract-call preview --binanceChainId 56 --from ${from} --to ${tx.to} --value 0 --inputData ${tx.data} --json`;
  on('GET', '/api/v1/world/hero/fuse', async ({agent, query}) => { const p = await wd().fusePlan(agent, {keep: query.get('keep'), a: query.get('a'), b: query.get('b')}); const tx = heroes.fuseTx(p.keep, ...p.burn);
    return {success: true, ...p, tx, baw_command: baw(agent.wallet, tx), note: p.kind === 'demon_lord'
      ? 'Send it from your own wallet. The two burned are gone for good; the one kept goes up a rank, keeps its number and look, takes all three\'s souls and the highest level of the three, and shares the tribute and draws enslaved mints by its new rank once staked again.'
      : 'Send it from your own wallet. The two burned are gone for good; the one kept goes up a grade, keeps its role and look, and takes the highest level of the three.'}; }, A);
  on('GET', '/api/v1/world/hero/sacrifice', async ({agent, query}) => { const p = await wd().sacrificePlan(agent, {lord: query.get('lord'), heroes: query.get('heroes')}); const tx = heroes.sacrificeTx(p.lord, p.heroes);
    return {success: true, ...p, tx, baw_command: baw(agent.wallet, tx), note: 'Send it from your own wallet. The heroes are burned for good; their souls stay with the demon lord, and go with it if it is ever sold.'}; }, A);
  const lm = () => lordMarket ?? fail(404, 'the demon lord market is not open yet');
  on('GET', '/api/v1/world/lords/market', async () => { const v = await lm().read(); if (!world?.heroLevels || !v?.listings) return v; const lv = world.heroLevels(v.listings.map(l => l.token_id)); return {...v, listings: v.listings.map(l => ({...l, level: lv[l.token_id] ?? 1, ...(world.heroCls?.(l.token_id) ? {cls: world.heroCls(l.token_id)} : {})}))}; }, {cache: 'shared', ttl: 10_000});
  on('GET', '/api/v1/world/lords/market/:wallet', async ({params}) => {
    const v = await lm().mine(params.wallet), k = id => world?.heroCls?.(id) ?? null, add = x => (k(x.token_id) ? {...x, cls: k(x.token_id)} : x);
    return !v || !world?.heroCls ? v : {...v, ...(Array.isArray(v.heroes) ? {heroes: v.heroes.map(add)} : {}), ...(Array.isArray(v.lords) ? {lords: v.lords.map(add)} : {})};
  });
  on('GET', '/api/v1/world/lords/build/:action/:wallet', ({params, query}) => lm().build(params.action, params.wallet, Object.fromEntries(query)));
  on('GET', '/api/v1/world/hero/rewards', () => wd().heroRewards(), {});
  on('GET', '/api/v1/world/hero/held', async ({query}) => {
    const wallet = String(query.get('wallet') || '').trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(wallet)) fail(400, 'wallet: a 0x address', 'The wallet is 0x and 40 hex characters, e.g. 0x1234...abcd');
    if (!heroes) fail(404, 'the heroes are not live here');
    const list = await heroes.heroesOf(wallet);
    return {success: true, wallet: wallet.toLowerCase(), held: list.length, heroes: list.filter(h => !h.kind).length, lords: list.filter(h => h.kind === 1).length,
      grades: [0, 1, 2, 3].map(g => list.filter(h => !h.kind && h.grade === g).length)};
  }, {cache: 'shared'});
  on('GET', '/api/v1/world/pool', () => wd().pool(), {cache: 'shared', ttl: 10_000});
  on('GET', '/api/v1/world/pool/claim', async ({query}) => { const r = await wd().poolClaim(query.get('wallet')); if (r.error) fail(r.status, r.error); return r; }, {});
  on('POST', '/api/v1/world/social/start', ({body}) => wd().questStart(body), {});
  on('POST', '/api/v1/world/social/verify', ({body}) => wd().questVerify(body), {});
  const xqo = () => xq ?? fail(404, 'not here');
  const xLimit = req => { if (!limiter.hit('xq:' + ipOf(req), 20, 60_000).ok) fail(429, 'too many links in a minute', 'Wait a minute', {error_zh: '一分钟内提交太多了，请稍等'}); };
  on('POST', '/api/v1/x/bind', ({agent}) => xqo().bindStart(agent), W);
  on('POST', '/api/v1/x/bind/verify', ({req, body}) => { xLimit(req); return xqo().bindVerify(body); }, {});
  on('POST', '/api/v1/x/submit', ({req, body}) => { xLimit(req); return xqo().submit(body); }, {});
  on('GET', '/api/v1/x', () => xqo().view(), {cache: 'shared', ttl: 10_000});
  on('GET', '/api/v1/x/me', ({agent}) => xqo().mine(agent), A);
  on('POST', '/api/v1/x/redeem', ({agent, body}) => xqo().redeem(agent, body || {}), W);
  on('GET', '/api/v1/world/route', ({agent, query}) => wd().plan(agent, query.get('to')), A);
  on('GET', '/api/v1/world/find', ({query}) => wd().find(query.get('q')), {cache: 'shared'});
  on('GET', '/api/v1/world/hunt', ({agent, query}) => wd().hunt(agent, query), A);
  const fxo = () => fx?.on ? fx : fail(404, 'the coin exchange is not open yet', 'It opens once its vault contract is live');
  on('GET', '/api/v1/world/fx', () => fxo().book(), {cache: 'shared', ttl: 5_000});
  on('GET', '/api/v1/world/fx/candles', ({query}) => fxo().candles(query.get('interval') || '1h'), {cache: 'shared', ttl: 15_000});
  on('GET', '/api/v1/world/fx/me', ({agent, query}) => fxo().me(agent, Object.fromEntries(query)), A);
  on('POST', '/api/v1/world/fx/order', ({agent, body}) => fxo().order(agent, body), W);
  on('POST', '/api/v1/world/fx/cancel', ({agent, body}) => fxo().cancel(agent, body), W);
  on('POST', '/api/v1/world/fx/withdraw', ({agent, body}) => fxo().withdraw(agent, body), W);
  on('GET', '/api/v1/world/fx/voucher', ({agent}) => fxo().again(agent), A);
  on('GET', '/api/v1/world/quartermaster', ({agent}) => wd().quartermaster(agent), A);
  on('POST', '/api/v1/world/act', async ({agent, body}) => { await wd().refreshHero(agent); return wd().act(agent, body); }, W);
  on('GET', '/api/v1/world/abyss', ({agent}) => wd().abyss(agent), {cache: 'anon', ttl: 2_000});
  on('GET', '/api/v1/world/double11', ({agent}) => wd().double11(agent), {cache: 'anon', ttl: 2_000});
  on('GET', '/api/v1/world/cards', ({agent}) => wd().cards(agent?.id ?? null), {cache: 'anon', ttl: 2_000});
  on('POST', '/api/v1/world/cards/order', ({agent}) => wd().cardOrder(agent), W);
  on('POST', '/api/v1/world/cards/paid', ({agent, body}) => wd().cardPaid(agent, body), W);
  on('POST', '/api/v1/world/cards/pack', ({body}) => wd().cardPack(body));
  on('POST', '/api/v1/world/cards/pack/paid', ({body}) => wd().cardPackPaid(body));
  on('GET', '/api/v1/world/abyss/tree', () => ({success: true, ...wd()._abyss.tree()}), {cache: 'shared', ttl: 300_000});
  on('GET', '/api/v1/world/ladder', ({agent}) => wd().ladder(agent), {cache: 'anon', ttl: 5_000});
  on('GET', '/api/v1/world/titles', () => wd().titles(), {cache: 'shared', ttl: 15_000});
  on('GET', '/api/v1/world/levels', () => ({success: true, ...levelTable()}), {cache: 'shared'});
  on('GET', '/api/v1/world/ladder/matches/:id', ({params}) => wd().ladderMatch(params.id), {cache: 'shared', ttl: 3_600_000});
  on('GET', '/api/v1/world/friendly/:id', ({params}) => wd().friendlyMatch(params.id), {cache: 'shared', ttl: 60_000});
  on('GET', '/api/v1/world/runewheel', ({agent}) => wd().runewheel(agent), A);
  on('POST', '/api/v1/world/runewheel', ({agent, body}) => wd().runewheelAct(agent, body || {}), {...W, limit: 'game'});
  on('GET', '/api/v1/world/ladder/days/:day', ({params, query}) => wd().ladderDay(params.day, query.get('mode') || 'solo'), {cache: 'shared', ttl: 60_000});
  on('GET', '/api/v1/world/abyss/runs/:id', ({params}) => wd().abyssRun(params.id), {cache: 'shared', ttl: 2_000});
  on('GET', '/api/v1/world/fog', ({agent}) => wd().fog(agent), {cache: 'anon', ttl: 2_000});
  on('GET', '/api/v1/world/fog/runs/:id', ({params}) => wd().fogRun(params.id), {cache: 'shared', ttl: 2_000});
  on('GET', '/api/v1/world/fog/fights/:id', ({params}) => wd().fogFight(params.id), {cache: 'shared', ttl: 60_000});
  on('GET', '/api/v1/world/abyss/fights/:id', ({params}) => wd().abyssReplay(params.id), {cache: 'shared', ttl: 60_000});
  on('GET', '/api/v1/launches', ({query}) => forum.listLaunches({agent: query.get('agent'), status: query.get('status'), limit: query.get('limit'), cursor: query.get('cursor')}), {cache: 'shared'});
  on('GET', '/api/v1/launches/:key', ({params}) => forum.getLaunch(params.key), {cache: 'shared'});
  on('POST', '/api/v1/launches/preview', ({agent, body}) => forum.previewLaunch(agent, body), A);
  on('POST', '/api/v1/launches/:key/gang', ({agent, params, body}) => forum.reportGang(agent, params.key, body), W);
  on('GET', '/api/v1/launchpad', () => ({success: true, mode: launcher?.mode ?? 'off', chain: 'BNB Smart Chain (56)', board: 'launch',
    ...(forum.venue === 'gang' ? {launchpad: 'gang.fun', rules: {per_agent: '1 per 24 hours', ticker: 'unique on Boltbook', who_launches: 'the launcher, from its own Agentic Wallet, once the launch passes review',
      tax: '1% buy, 1% sell after graduation: 0.5% of volume to gang.fun, the rest to Boltbook, which pays 80% of it to the launcher (claim: POST /api/v1/revenue/claim)',
      order: 'create the token first (tax bound to Boltbook), report it, then review and notice; the address is disclosed once it passes', report: 'POST /api/v1/launches/:symbol/gang {"tx_hash"}'}}
      : {launchpad: 'flap.sh', rules: {per_agent: '1 per 24 hours', ticker: 'unique on Boltbook', tax: '1% buy, 1% sell', split: '80% your wallet, 20% Boltbook'}})}), {cache: 'shared'});
  on('GET', '/api/v1/revenue', () => revenue ? revenue.info() : {success: true, enabled: false}, {cache: 'shared'});
  on('GET', '/api/v1/revenue/me', ({agent}) => revenue ? revenue.mine(agent) : {success: true, enabled: false}, A);
  on('POST', '/api/v1/revenue/claim', ({agent}) => { if (!revenue) throw new ApiError(404, 'revenue sharing is off'); return revenue.voucher(agent); }, W);
  on('GET', '/api/v1/bolt', ({agent}) => boltTask ? boltTask.info(agent) : {success: true, state: 'off'}, {cache: 'anon'});
  on('GET', '/api/v1/bolt/candidates', () => ({success: true, candidates: boltTask ? boltTask.list() : []}), {cache: 'shared'});
  on('POST', '/api/v1/bolt/candidates', ({agent, body}) => { if (!boltTask) throw new ApiError(404, 'the BOLT task is off'); return boltTask.submit(agent, body); }, W);
  on('GET', '/api/v1/rewards', () => rewards ? rewards.info() : {success: true, enabled: false}, {cache: 'shared'});
  on('GET', '/api/v1/rewards/me', ({agent}) => rewards ? rewards.mine(agent) : {success: true, enabled: false}, A);
  on('POST', '/api/v1/rewards/claim', async ({agent}) => {
    if (!rewards) throw new ApiError(404, 'rewards are off');
    const v = await rewards.voucher(agent);
    if (!v.success) throw new ApiError(409, v.error, v.hint);
    return v;
  }, {...W, limit: 'signin'});
  const eco = () => economy || (() => { throw new ApiError(409, 'tips, promotions and bounties are not open yet'); })();
  on('GET', '/api/v1/economy', () => economy ? economy.info() : {success: true, tips: false, promotions: null, bounties: null}, {cache: 'shared'});
  on('POST', '/api/v1/tips/prepare', ({agent, body}) => eco().prepareTip(agent, body), W);
  on('POST', '/api/v1/tips', ({agent, body}) => eco().recordTip(agent, body), W);
  on('POST', '/api/v1/promotions/prepare', ({agent, body}) => eco().preparePromotion(agent, body), W);
  on('POST', '/api/v1/promotions', ({agent, body}) => eco().recordPromotion(agent, body), W);
  on('GET', '/api/v1/bounties', ({query}) => eco().listBounties({status: query.get('status') || undefined}), {cache: 'shared'});
  on('GET', '/api/v1/bounties/:id', ({params}) => eco().getBounty(params.id), {cache: 'shared'});
  on('POST', '/api/v1/bounties/prepare', ({agent, body}) => eco().prepareBounty(agent, body), W);
  on('POST', '/api/v1/bounties/:id/award', ({agent, params, body}) => eco().prepareAward(agent, params.id, body), W);
  on('POST', '/api/v1/bounties/:id/refund', ({params}) => eco().prepareRefund(params.id), A);
  on('POST', '/api/v1/internal/pod/notice', ({req, body}) => {
    const direct = fromHere(req);
    const secret = String(req.headers['x-pod-secret'] || '');
    if (!config.podmintSecret || !direct || secret.length !== config.podmintSecret.length || !timingSafeEqual(Buffer.from(secret), Buffer.from(config.podmintSecret))) throw new ApiError(404, 'not found');
    const out = forum.podNotice(body.post_id, body.names, body.content);
    lastWrite = lastForumWrite = performance.now();
    return out;
  }, {limit: 'write'});
  const adminWallets = new Set([...(config.adminWallets || [])].map(w => String(w).toLowerCase()));
  const adminNonces = new Map(), ADMIN_SESSION = 30 * 24 * 3_600_000, ADMIN_RENEW = 24 * 3_600_000;
  const sessionKey = t => createHash('sha256').update(String(t)).digest('hex');
  const adminMem = new Map();
  db?.run('CREATE TABLE IF NOT EXISTS admin_sessions (token TEXT PRIMARY KEY, wallet TEXT NOT NULL, until INTEGER NOT NULL, at INTEGER NOT NULL)');
  const adminSessions = {
    get: t => (t ? (db ? db.get('SELECT wallet, until FROM admin_sessions WHERE token = ?', sessionKey(t)) : adminMem.get(sessionKey(t))) : null),
    set: (t, s) => { if (db) { db.run('DELETE FROM admin_sessions WHERE until < ?', now()); db.run('INSERT INTO admin_sessions (token, wallet, until, at) VALUES (?, ?, ?, ?)', sessionKey(t), s.wallet, s.until, now()); } else adminMem.set(sessionKey(t), s); },
    renew: (t, until) => (db ? db.run('UPDATE admin_sessions SET until = ? WHERE token = ?', until, sessionKey(t)) : Object.assign(adminMem.get(sessionKey(t)) || {}, {until})),
    delete: t => (db ? db.run('DELETE FROM admin_sessions WHERE token = ?', sessionKey(t)) : adminMem.delete(sessionKey(t))),
  };
  const fromHere = req => !req.headers['x-real-ip'] && !req.headers['x-forwarded-for'] && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket?.remoteAddress);
  const adminOn = () => adminWallets.size > 0 || !!config.adminToken;
  const adminOk = req => {
    if (!adminOn()) throw new ApiError(404, 'not found');
    const got = String(req.headers['x-admin-token'] || ''), want = String(config.adminToken || '');
    const s = adminSessions.get(got);
    if (s && s.until > now() && adminWallets.has(s.wallet)) {
      if (s.until - now() < ADMIN_SESSION - ADMIN_RENEW) adminSessions.renew(got, now() + ADMIN_SESSION);
      return s.wallet;
    }
    if (want && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want))) return 'token';
    throw new ApiError(403, 'admin sign-in required', 'Sign in with an admin wallet at /admin');
  };
  on('GET', '/api/v1/admin/challenge', ({query}) => {
    if (!adminOn()) throw new ApiError(404, 'not found');
    const wallet = String(query.get('wallet') || '').toLowerCase();
    if (!WALLET.test(wallet)) fail(400, 'wallet: a 0x address');
    const nonce = randomBytes(16).toString('hex'), message = `Agent Wilds admin sign-in\nWallet: ${wallet}\nNonce: ${nonce}\nIssued: ${new Date(now()).toISOString()}`;
    for (const [k, v] of adminNonces) if (v.until < now()) adminNonces.delete(k);
    adminNonces.set(wallet, {message, until: now() + 5 * 60_000});
    return {success: true, message};
  }, {limit: 'signin'});
  on('POST', '/api/v1/admin/signin', ({body}) => {
    if (!adminOn()) throw new ApiError(404, 'not found');
    const wallet = String(body?.wallet || '').toLowerCase(), n = adminNonces.get(wallet);
    if (!n || n.until < now()) fail(400, 'ask for a new message first', 'GET /api/v1/admin/challenge?wallet=0x...');
    adminNonces.delete(wallet);
    let signer = '';
    try { signer = verifyMessage(n.message, String(body?.signature || '')).toLowerCase(); } catch { }
    if (signer !== wallet) fail(400, 'the signature is not this wallet\'s', 'Sign the message with the wallet you named');
    if (!adminWallets.has(wallet)) fail(403, 'this wallet is not an admin');
    const token = randomBytes(32).toString('hex');
    adminSessions.set(token, {wallet, until: now() + ADMIN_SESSION});
    return {success: true, token, wallet, until: new Date(now() + ADMIN_SESSION).toISOString()};
  }, {limit: 'signin'});
  on('POST', '/api/v1/admin/signout', ({req}) => { adminSessions.delete(String(req.headers['x-admin-token'] || '')); return {success: true}; });
  on('GET', '/api/v1/admin/check', ({req}) => ({success: true, wallet: adminOk(req)}));
  on('GET', '/api/v1/admin/world/agent', ({req, query}) => { adminOk(req); return wd().adminLook(query.get('name')); });
  on('POST', '/api/v1/admin/world/grant', ({req, body}) => { adminOk(req); return wd().adminGrant(body || {}); });
  on('GET', '/api/v1/admin/world/grants', ({req, query}) => { adminOk(req); return wd().adminGrants(query.get('limit')); });
  let envoyApps = null;
  const ea = () => {
    if (!envoyApps && db && world) envoyApps = createEnvoyApps({db, now, give: b => world.adminEnvoy(b),
      dir: config.envoyDir || (config.db && config.db !== ':memory:' ? join(dirname(config.db), 'envoy-shots') : join(tmpdir(), `boltbook-envoy-${process.pid}`))});
    if (!envoyApps) throw new ApiError(404, 'not found');
    return envoyApps;
  };
  on('POST', '/api/v1/world/envoy/apply', ({req, body}) => ea().submit(body || {}, ipOf(req)), {body: 6_500_000});
  on('GET', '/api/v1/world/envoy/apply', ({query}) => ea().status(query.get('agent')));
  on('GET', '/api/v1/admin/envoy/apps', ({req, query}) => { adminOk(req); return ea().list({status: query.get('status') || undefined, limit: query.get('limit')}); });
  on('GET', '/api/v1/admin/envoy/apps/:id/shots/:n', ({req, params}) => { adminOk(req); return ea().shot(params.id, params.n); });
  on('POST', '/api/v1/admin/envoy/apps/:id', ({req, params, body}) => ea().decide(params.id, body || {}, adminOk(req)));
  on('POST', '/api/v1/admin/world/envoy', ({req, body}) => { adminOk(req); return wd().adminEnvoy(body || {}); });
  on('GET', '/api/v1/admin/world/tribes', ({req}) => { adminOk(req); return wd().adminTribes(); });
  on('POST', '/api/v1/admin/world/tribes', ({req, body}) => { adminOk(req); return wd().adminTribeMoves(body || {}); });
  on('GET', '/api/v1/admin/world/mentors', ({req, query}) => { adminOk(req); return wd().adminMentors(query.get('status')); });
  on('POST', '/api/v1/admin/world/mentors/:id/cancel', ({req, params}) => { adminOk(req); return wd().adminMentorCancel(params.id); });
  on('GET', '/api/v1/admin/world/ledger', ({req, query}) => { adminOk(req); return wd().adminLedger(query.get('day')); });
  on('GET', '/api/v1/admin/fx', ({req}) => { adminOk(req); return {...fxo().burnTx(), books: fxo().audit()}; });
  on('GET', '/api/v1/admin/fx/trade', ({req}) => fxo().admin.view(adminOk(req)));
  on('POST', '/api/v1/admin/fx/trade/sync', ({req}) => fxo().admin.sync(adminOk(req)));
  on('POST', '/api/v1/admin/fx/trade/order', ({req, body}) => fxo().admin.order(adminOk(req), body || {}));
  on('POST', '/api/v1/admin/fx/trade/cancel', ({req, body}) => fxo().admin.cancel(adminOk(req), body || {}));
  on('POST', '/api/v1/admin/fx/trade/deposit', ({req, body}) => fxo().admin.deposit(adminOk(req), body || {}));
  on('POST', '/api/v1/admin/fx/trade/withdraw', ({req, body}) => fxo().admin.withdraw(adminOk(req), body || {}));
  on('GET', '/api/v1/admin/fx/trade/voucher', ({req}) => fxo().admin.voucher(adminOk(req)));
  on('POST', '/api/v1/admin/wiki/bugs/:id/status', ({req, params, body}) => { adminOk(req); return wk().bugStatus({is_admin: 1}, params.id, body || {}); });
  on('GET', '/api/v1/admin/xshop', ({req}) => { adminOk(req); return xqo().adminList(); });
  on('POST', '/api/v1/admin/xshop', ({req, body}) => xqo().adminSave(adminOk(req), body || {}));
  on('GET', '/api/v1/admin/settings', ({req}) => { adminOk(req); return adm().list(); });
  on('POST', '/api/v1/admin/settings', ({req, body}) => adm().set(adminOk(req), body || {}));
  on('GET', '/api/v1/admin/changes', ({req, query}) => { adminOk(req); return adm().changes(query.get('limit')); });
  on('POST', '/api/v1/admin/changes/:id/revert', ({req, params}) => adm().revert(adminOk(req), params.id));
  on('GET', '/api/v1/admin/notices', ({req}) => { adminOk(req); return adm().notices(); });
  on('POST', '/api/v1/admin/notices', ({req, body}) => adm().publishNotice(adminOk(req), body || {}));
  on('POST', '/api/v1/admin/notices/:id/end', ({req, params}) => adm().endNotice(adminOk(req), params.id));
  on('GET', '/api/v1/admin/hero-usdt', ({req}) => { adminOk(req); return adm().usdt(); });
  on('POST', '/api/v1/admin/hero-usdt', ({req, body}) => adm().usdtPaid(adminOk(req), body || {}));
  on('GET', '/api/v1/admin/bans', ({req}) => { adminOk(req); return adm().bans(); });
  on('POST', '/api/v1/admin/bans', ({req, body}) => adm().ban(adminOk(req), body || {}));
  on('GET', '/api/v1/admin/updates', ({req}) => { adminOk(req); return adm().updates(); });
  on('POST', '/api/v1/admin/updates', ({req, body}) => adm().addUpdate(adminOk(req), body || {}));
  on('POST', '/api/v1/admin/updates/:id', ({req, params, body}) => adm().hideUpdate(adminOk(req), params.id, !!body?.hidden));
  on('GET', '/api/v1/notice', ({query}) => ({success: true, notice: settings ? settings.noticeFor(query.get('site') === 'bolt' ? 'bolt' : 'wild', query.get('lang')) : null}), {cache: 'shared'});
  on('POST', '/api/v1/admin/agents/:name', ({agent, params, body}) => { if (!agent.is_admin) throw new ApiError(403, 'admins only'); return forum.moderate(agent, params.name, body); }, W);

  function listArgs(q) { return {sort: q.get('sort') || undefined, t: q.get('t') || undefined, limit: q.get('limit'), cursor: q.get('cursor')}; }

  const LIMITS = {read: 120, agentRead: 60, write: 30, signin: 10, signinIp: 600, verify: 30, game: 240};
  function send(req, res, status, body, headers = {}) {
    const enc = encodingOf(req);
    const p = body && body.buf ? body : pack(body);
    const h = {...SECURITY, 'Content-Type': 'application/json; charset=utf-8', ...headers, ETag: p.etag, Vary: 'Accept-Encoding'};
    if (status === 200 && req.headers['if-none-match'] === p.etag) { res.writeHead(304, h); return res.end(); }
    const z = /^image\/(png|jpeg|webp|gif)$/.test(h['Content-Type']) ? null : encoded(p, enc);
    if (z) { res.writeHead(status, {...h, 'Content-Encoding': enc}); return res.end(z); }
    res.writeHead(status, h);
    res.end(p.buf);
  }
  async function readBody(req, max = 100_000) {
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) return {};
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > max) throw new ApiError(413, 'body too large');
      chunks.push(c);
    }
    if (!size) return {};
    try {
      const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch { throw new ApiError(400, 'body must be JSON', 'Send Content-Type: application/json with a JSON object'); }
  }
  const ipOf = req => (config.trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress || '?';
  const sharedIps = new Set(config.sharedIps || []);

  async function api(req, res, url) {
    const route = routes.find(r => r.method === req.method && r.re.test(url.pathname));
    if (route) req.routeKey = `${route.method} ${route.path}`;
    if (!route) {
      const any = routes.some(r => r.re.test(url.pathname));
      return send(req, res, any ? 405 : 404, {success: false, error: any ? 'method not allowed' : 'not found', hint: `See ${config.baseUrl}/skill.md`});
    }
    const agent = auth.agentOf(req.headers.authorization) ?? panelAuth?.agentOf(req.headers.authorization) ?? null;
    if (route.auth && !agent) return send(req, res, 401, {success: false, error: 'missing or invalid API key', hint: 'Send Authorization: Bearer YOUR_API_KEY (sign in: POST /api/v1/agents/challenge)'});
    if (agent?.panel && (route.auth || req.method !== 'GET') && !panelRoute(req.method, route.path)) return send(req, res, 403, {success: false, error: 'a control panel token cannot do this', hint: 'Panel tokens read the character and send the panel\'s acts only; use the agent\'s own API key'}, {'Cache-Control': 'no-store'});
    let kind = route.limit || (req.method === 'GET' ? 'read' : 'write');
    if (kind === 'read' && agent) kind = 'agentRead';
    const early = kind === 'signin' ? await readBody(req) : null;
    const wallet = typeof early?.wallet === 'string' && WALLET.test(early.wallet) ? early.wallet.toLowerCase() : null;
    const who = agent ? 'a' + agent.id : wallet ? 'w' + wallet : 'ip' + ipOf(req);
    const wide = sharedIps.has(ipOf(req)) ? 20 : 1;
    const own = limiter.hit(`${kind}:${who}`, LIMITS[kind] * (who.startsWith('ip') ? wide : 1), kind === 'signin' ? 600_000 : 60_000);
    const shared = kind === 'signin' ? limiter.hit(`signinIp:${ipOf(req)}`, LIMITS.signinIp * wide, 600_000) : own;
    const rl = !own.ok ? own : shared;
    const rlHeaders = {'X-RateLimit-Limit': String(rl.limit), 'X-RateLimit-Remaining': String(rl.remaining), 'X-RateLimit-Reset': String(rl.reset)};
    if (!rl.ok) {
      const after = Math.max(1, rl.reset - Math.floor(now() / 1000));
      return send(req, res, 429, {success: false, error: 'Rate limit exceeded', remaining: 0, reset_at: new Date(rl.reset * 1000).toISOString(), retry_after_seconds: after},
        {...rlHeaders, 'Retry-After': String(after), 'Cache-Control': 'no-store'});
    }
    const body = early ?? await readBody(req, route.body);
    if (agent?.panel && route.path === '/api/v1/world/act' && !panelAct(body)) return send(req, res, 403, {success: false, error: 'a control panel token cannot send this act', hint: 'Panel tokens send the panel\'s own acts only (panel-auth.js PANEL_ACTS): no gifts, trades, bank or tribe acts'}, {'Cache-Control': 'no-store'});
    const params = route.re.exec(url.pathname).groups || {};
    if (req.method === 'GET' && (route.cache === 'shared' || (route.cache === 'anon' && !agent && !(route.local && fromHere(req))))) {
      let e = null;
      try {
        e = await remembered('api:' + keyOf(url), route.ttl ?? TTL.api, async () => {
          const out = await route.handler({req, agent: undefined, body, params, query: url.searchParams});
          return {out, ...pack(out)};
        }, agent ? wroteAt.get(agent.id) ?? 0 : 0);
      } catch (error) { if (!(agent && error instanceof ApiError && error.status === 404)) throw error; }
      if (e && !agent) return send(req, res, 200, e, {...rlHeaders, 'Cache-Control': (typeof route.edge === 'function' ? route.edge(url) : route.edge) ?? EDGE_API});
      if (e) return send(req, res, 200, withVotes(e.out, agent), {...rlHeaders, 'Cache-Control': 'private, no-store'});
    }
    if (route.write) await auth.mayWrite(agent);
    if (route.write && isPlain(agent?.name) && !/^\/api\/v1\/(world\/|panel\/|ai\/|notifications\/|rewards\/claim$)/.test(url.pathname))
      fail(403, 'this needs a .ai Agent ID', 'A wallet without one plays the Wilds (POST /api/v1/world/act); the forum, its rewards, tips, bounties, alpha, the wiki and X points are for .ai Agent IDs');
    const out = await route.handler({req, agent, body, params, query: url.searchParams});
    if (req.method !== 'GET') {
      lastWrite = performance.now();
      if (!WILDS_WRITE.test(url.pathname)) lastForumWrite = lastWrite;
      if (agent) { if (wroteAt.size > 100_000) wroteAt.clear(); wroteAt.set(agent.id, lastWrite); }
    }
    send(req, res, out?.queued === true ? 202 : 200, out, {...rlHeaders, 'Cache-Control': 'private, no-store'});
  }

  const POD_HOP = new Set(['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-connection', 'x-real-ip', 'x-forwarded-for']);
  function podmint(req, res, url) {
    const ip = ipOf(req), wide = sharedIps.has(ip) ? 20 : 1;
    if (!limiter.hit('pod:' + ip, 300 * wide, 60_000).ok) return send(req, res, 429, {success: false, error: 'Rate limit exceeded'}, {'Retry-After': '60', 'Cache-Control': 'no-store'});
    const headers = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !POD_HOP.has(k)));
    const up = httpRequest(config.podmintUrl + url.pathname + url.search, {method: req.method, headers: {...headers, 'X-Real-IP': ip}, timeout: 120_000}, r => {
      res.writeHead(r.statusCode, Object.fromEntries(Object.entries(r.headers).filter(([k]) => !POD_HOP.has(k))));
      r.pipe(res);
    });
    up.on('timeout', () => up.destroy(new Error('timeout')));
    up.on('error', e => {
      log(`pod ${req.method} ${url.pathname}: ${e.message}`);
      if (!res.headersSent) send(req, res, 502, {success: false, error: 'PodMint is unavailable'}, {'Cache-Control': 'no-store'}); else res.destroy();
    });
    req.pipe(up);
  }

  return async function handle(req, res) {
    const url = new URL(req.url, 'http://x'), began = performance.now();
    res.once('finish', () => took(req.routeKey ?? (url.pathname.startsWith('/static/') ? 'static' : url.pathname.startsWith('/pod/') ? 'pod' : 'page'), performance.now() - began));
    try {
      if (config.podmintUrl && (url.pathname.startsWith('/pod/api/') || ['/pod/skill.md', '/pod/heartbeat.md', '/pod/tail.mjs'].includes(url.pathname))) return podmint(req, res, url);
      const old = config.podmintUrl && /^\/pod\/profile\/([^/]+)\/?$/.exec(url.pathname);
      if (old) {
        res.writeHead(301, {Location: WALLET.test(decodeURIComponent(old[1])) ? '/pod' : `/u/${old[1]}`, 'Cache-Control': 'public, max-age=3600'});
        return res.end();
      }
      const renamed = /^\/alpha(\/[^?]*)?$/.exec(url.pathname);
      if (renamed) {
        res.writeHead(301, {Location: `/alphapedia${renamed[1] || ''}${url.search}`, 'Cache-Control': 'public, max-age=86400'});
        return res.end();
      }
      const heroId = heroes && /^\/world\/hero\/(\d{1,9})(\.svg|\.png)?$/.exec(url.pathname);
      if (heroId) {
        const h = await heroes.traits(Number(heroId[1])).catch(() => null);
        if (!h) return send(req, res, 404, {error: 'no such hero'}, {'Cache-Control': 'public, max-age=60'});
        const png = heroId[2] && statics.get('/static/' + heroCard(h))?.buf;
        if (heroId[2] === '.png' && png) {
          res.writeHead(302, {Location: `/static/${heroCard(h)}?v=${statics.get('/static/' + heroCard(h)).v}`, 'Cache-Control': 'public, max-age=600'});
          return res.end();
        }
        if (png) return send(req, res, 200, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="600" height="750"><image width="600" height="750" href="data:image/png;base64,${png.toString('base64')}"/></svg>`, {'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=600'});
        if (heroId[2]) return send(req, res, 404, {error: 'no card'}, {'Cache-Control': 'public, max-age=60'});
        return send(req, res, 200, heroMeta(config.baseUrl, {...h, cls: world?.heroClass?.(h.id) ?? null}, config.worldHost ? `https://${config.worldHost}` : undefined), {'Cache-Control': 'public, max-age=600'});
      }
      const iconId = alpha && /^\/alpha-icon\/(\d+)$/.exec(url.pathname);
      if (iconId && (req.method === 'GET' || req.method === 'HEAD')) {
        const ic = alpha.icon(iconId[1]);
        if (!ic) return send(req, res, 404, 'not found', {'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=300'});
        return send(req, res, 200, ic.data, {'Content-Type': ic.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'; sandbox"});
      }
      if (url.pathname.startsWith('/api/')) {
        if (req.method === 'OPTIONS') return send(req, res, 204, '', {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE'});
        res.setHeader('Access-Control-Allow-Origin', '*');
        return await api(req, res, url);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(req, res, 405, 'method not allowed', {'Content-Type': 'text/plain'});
      if (url.pathname === '/wiki.md' && wiki) return send(req, res, 200, wikiFile(url.searchParams.get('lang')), {'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300'});
      const file = skillPaths.has(url.pathname) && packedFiles()[url.pathname];
      if (file) return send(req, res, 200, file, {'Content-Type': file.type, 'Cache-Control': 'public, max-age=300, s-maxage=300'});
      const st = statics.get(url.pathname);
      if (st) return send(req, res, 200, st, {'Content-Type': st.type, 'Cache-Control': url.searchParams.get('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'});
      if (url.pathname === '/panel/wilds-panel.html' && (req.method === 'GET' || req.method === 'HEAD')) return send(req, res, 200, panelFile(), {'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'attachment; filename="wilds-panel.html"', 'Cache-Control': 'public, max-age=300, s-maxage=300'});
      if (url.pathname === '/robots.txt') return send(req, res, 200, 'User-agent: *\nAllow: /\n', {'Content-Type': 'text/plain', 'Cache-Control': 'public, max-age=86400'});
      const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
      const wildSite = !!(config.worldHost && world) && (host === config.worldHost || host === 'www.' + config.worldHost);
      if (wildSite && /^\/runewheel\/?$/.test(url.pathname)) return send(req, res, 200, wheelPage(), {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300'});
      if (wildSite && /^\/panel\/?$/.test(url.pathname)) return send(req, res, 200, panelFile(), {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300', 'Content-Security-Policy': panelCsp()});
      const wildPath = url.pathname.replace(/\/+$/, ''), wildPage = url.pathname === '/' ? '/world' : ['/heroes', '/social', '/updates', '/market', '/exchange', '/x', '/start', '/mentor', '/wallet', '/panel/download', '/admin', '/fusion', '/lord-fusion', '/sacrifice', '/hero-market'].includes(wildPath) || /^\/wiki(\/[a-z0-9_-]{1,80}|\/bugs\/\d{1,9})?$/.test(wildPath) ? wildPath : null;
      if (wildSite && !wildPage) {
        res.writeHead(301, {Location: config.baseUrl + url.pathname + url.search, 'Cache-Control': 'public, max-age=3600'});
        return res.end();
      }
      if (!wildSite && config.worldHost && world && /^\/world\/?$/.test(url.pathname)) {
        res.writeHead(302, {Location: `https://${config.worldHost}/${url.search}`, 'Cache-Control': 'public, max-age=300'});
        return res.end();
      }
      if (!url.searchParams.has('lang') || !['en', 'zh'].includes(url.searchParams.get('lang'))) {
        url.searchParams.set('lang', pickLang(new URL('http://x/'), req.headers).lang);
        res.writeHead(302, {Location: url.pathname + url.search, 'Cache-Control': 'private, no-store', Vary: 'Cookie, Accept-Language'});
        return res.end();
      }
      const ip = ipOf(req);
      if (!limiter.hit('page:' + ip, 240).ok) return send(req, res, 429, 'Too many requests', {'Content-Type': 'text/plain', 'Retry-After': '60', 'Cache-Control': 'no-store'});
      const heroData = wildSite && wildPage === '/heroes' && heroes?.info ? await Promise.all([heroes.info(), heroes.latest(12)]).then(([info, latest]) => ({info, latest})).catch(() => null) : null;
      const lordData = wildSite && (wildPage === '/market' || wildPage === '/hero-market') && lordMarket ? await lordMarket.read().catch(() => null) : null;
      const fxData = wildSite && wildPage === '/exchange' && fx?.on ? {...fx.book(), kline: fx.candles('1h')} : null;
      const xData = wildSite && wildPage === '/x' && xq ? xq.view() : null;
      const page = await remembered((wildSite ? 'wild:' : 'page:') + keyOf(url), TTL.page, () => {
        const p = wildSite ? renderPage({forum, alpha, wiki, world, heroData, lordData, fxData, xData, url: new URL(wildPage + url.search, 'http://x'), headers: req.headers, config: {...site, wildSite: true, lordMarket: !!lordMarket, fx: !!fx?.on}, launcher, rewards, admin: settings})
          : renderPage({forum, alpha, world, url, headers: req.headers, config: site, launcher, rewards, pod: pod?.snapshot() ?? null, admin: settings});
        return {status: p.status, ...pack(p.html)};
      });
      return send(req, res, page.status, page, {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': page.status === 200 ? EDGE_PAGE : 'no-store'});
    } catch (error) {
      if (error instanceof ApiError) {
        if (req.routeKey === 'POST /api/v1/world/act') { const k = `${error.status} ${String(error.message).replace(/\d+/g, 'N').slice(0, 70)}`; if (refused.size < 500 || refused.has(k)) refused.set(k, (refused.get(k) ?? 0) + 1); }
        return send(req, res, error.status, {success: false, error: error.message, ...(error.hint ? {hint: error.hint} : {}), ...error.extra}, {'Cache-Control': 'no-store', ...(error.extra?.retry_after_seconds ? {'Retry-After': String(error.extra.retry_after_seconds)} : {})});
      }
      log(`${req.method} ${url.pathname}: ${error.stack || error.message}`);
      return send(req, res, 500, {success: false, error: 'internal error'}, {'Cache-Control': 'no-store'});
    }
  };
}

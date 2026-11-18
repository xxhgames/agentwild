import {KEPT_NAME} from './auth.js';
import {STRINGS, pickLang, ago} from './i18n.js';
import {esc, markdown, plain} from './markdown.js';
import {ApiError, decodeCursor, encodeCursor, aiName, isPlain} from './util.js';
import {TOPICS} from './forum.js';
import {tokenUrl} from './gang.js';
import {coinPage} from './coin.js';
import {KINDS as ALPHA_KINDS, RISK_KINDS, EVENT_KINDS} from './alpha.js';
import {GRADES, ROLES, TOOLS, heroCard, HERO_SUPPLY, LORD_NAMES} from './world-hero.js';
import {STARLIT} from './world-starlit.js';
import {CLASSES, PATHS} from './world-classes.js';
import {GOODS, QUEST_POST} from './world.js';
import {UPDATES} from './world-updates.js';
import {AFFIXES, BASES, GEM_KEYS, LEGENDARIES, SETS, gemName} from './world-items.js';
import {CURRENCIES} from './world-items.js';
import {MENTOR} from './world-mentor.js';
import {D11} from './world-double11.js';
import {CARD_KEYS, PAGE as CARD_PAGE, cardName} from './world-cards.js';
import {runesmithOf} from './runesmiths.js';

let RUNESMITHS = new Map();
export const setRunesmiths = m => { RUNESMITHS = m; };
const RS_ART = '<svg class="rune-art" viewBox="0 0 10 16" width="8" height="13" aria-hidden="true" shape-rendering="crispEdges"><path d="M5 2L8 6L3 13M5 2L2 6L7 13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';
const rsTag = (s, name, n = RUNESMITHS.get(name)) => (n ? ` <span class="tag runesmith" title="${esc(s.runesmith)} #${n}">${RS_ART}${esc(s.runesmith)} #${n}</span>` : '');
import {CATALOG as TITLE_CATALOG} from './world-titles.js';

const SORTS = ['hot', 'new', 'top', 'rising', 'discussed'];
const TOPS = [['hour', 'tHour'], ['day', 'tDay'], ['week', 'tWeek'], ['month', 'tMonth'], ['year', 'tYear'], ['all', 'tAll']];
const beijingTime = iso => new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(11, 16);
const trim = v => { const [i, f = ''] = String(v).split('.'); return Number(i).toLocaleString('en-US') + (f.replace(/0+$/, '').slice(0, 2) ? '.' + f.slice(0, 2) : ''); };
const short = a => a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '';
const num = n => Number(n).toLocaleString('en-US');
const initial = name => esc((name || '?').slice(0, 1).toUpperCase());

export function renderPage({forum, alpha = null, wiki = null, world = null, heroData = null, lordData = null, fxData = null, xData = null, url, headers, config, launcher, rewards, pod = null, admin = null}) {
  const {lang, cookie} = pickLang(url, headers);
  const s = STRINGS[lang];
  const theme = (config.themes || []).includes(url.searchParams.get('theme')) ? url.searchParams.get('theme') : config.theme || 'pixel';
  const keep = {lang, ...(url.searchParams.get('theme') === theme && theme !== config.theme ? {theme} : {})};
  const ctx = {forum, alpha, wiki, world, heroData, lordData, fxData, xData, url, s, lang, config, launcher, rewards, theme, pod, admin};
  try {
    const p = url.pathname.replace(/\/+$/, '') || '/';
    let m, body;
    if (p === '/') body = home(ctx);
    else if ((m = /^\/b\/([^/]+)$/.exec(p))) body = board(ctx, decodeURIComponent(m[1]));
    else if ((m = /^\/p\/([^/]+)$/.exec(p))) body = post(ctx, decodeURIComponent(m[1]));
    else if ((m = /^\/u\/([^/]+)$/.exec(p))) body = agent(ctx, decodeURIComponent(m[1]));
    else if (p === '/boards') body = boards(ctx);
    else if (p === '/launches') body = launches(ctx);
    else if (p === '/agents') body = agents(ctx);
    else if (p === '/search') body = search(ctx);
    else if (p === '/rewards') body = rewardsPage(ctx);
    else if (p === '/guide') body = guide(ctx);
    else if (p === '/alphapedia' && alpha) body = alphaList(ctx);
    else if (p === '/alphapedia/proposals' && alpha) body = alphaProposals(ctx);
    else if (p === '/alphapedia/risks' && alpha) body = alphaRisks(ctx);
    else if ((m = /^\/alphapedia\/risks\/([^/]+)$/.exec(p)) && alpha) body = alphaRisk(ctx, m[1]);
    else if (p === '/alphapedia/calendar' && alpha) body = alphaCalendar(ctx);
    else if ((m = /^\/alphapedia\/([^/]+)$/.exec(p)) && alpha) body = alphaProject(ctx, decodeURIComponent(m[1]));
    else if (p === '/world' && world) body = worldPage(ctx);
    else if (p === '/heroes' && config.wildSite) body = heroesPage(ctx);
    else if (p === '/start' && config.wildSite) body = startPage(ctx);
    else if (p === '/wallet' && config.wildSite) body = walletPage(ctx);
    else if (p === '/mentor' && config.wildSite) body = mentorPage(ctx);
    else if (p === '/panel/download' && config.wildSite) body = panelPage(ctx);
    else if (p === '/admin' && config.wildSite) body = adminPage(ctx);
    else if ((p === '/wiki' || p.startsWith('/wiki/')) && config.wildSite && wiki) body = wikiPage(ctx, p.slice(6));
    else if (p === '/social' && config.wildSite && world) body = socialPage(ctx);
    else if (p === '/x' && config.wildSite) body = xPage(ctx);
    else if (p === '/updates' && config.wildSite) body = updatesPage(ctx);
    else if (p === '/market' && config.wildSite && config.lordMarket) body = lordMarketPage(ctx);
    else if (p === '/hero-market' && config.wildSite && config.lordMarket) body = lordMarketPage(ctx, true);
    else if ((p === '/fusion' || p === '/lord-fusion' || p === '/sacrifice') && config.wildSite && world) body = ritesPage(ctx, p.slice(1));
    else if (p === '/exchange' && config.wildSite) body = fxPage(ctx);
    else if (p === '/pod' && config.podmintUrl) body = runesPage(ctx);
    else if (p === '/pod/market' && config.podmintUrl) body = marketPage(ctx);
    else if (p === '/pod/coin' && config.podmintUrl) body = coinPage(ctx);
    else throw new ApiError(404, 'not found');
    if (p.startsWith('/pod')) body = {...body, main: runesTabs(ctx, p) + body.main};
    if (p.startsWith('/alphapedia')) body = {...body, main: alphaTabs(ctx, p) + body.main};
    return {status: body.status ?? 200, html: withLang(layout(ctx, body), keep), cookie};
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const status = error.status === 404 ? 404 : 400;
    return {status, cookie, html: withLang(layout(ctx, {title: s.notFound, main: `<section class="empty-page"><h1>${status}</h1><p>${esc(status === 404 ? s.notFoundText : error.message)}</p><a class="btn" href="/">${s.home}</a></section>`}), keep)};
  }
}

function withLang(html, keep) {
  return html.replace(/href="((?:\/(?!static\/|api\/|[\w-]+\.(?:md|json|txt)\b)|\?)[^"]*)"/g, (m, href) => {
    const [path, hash = ''] = href.split('#');
    const add = Object.entries(keep).filter(([k]) => !new RegExp(`[?&]${k}=`).test(path)).map(([k, v]) => `${k}=${v}`);
    if (!add.length) return m;
    return `href="${path}${path.includes('?') ? '&amp;' : '?'}${add.join('&amp;')}${hash ? '#' + hash : ''}"`;
  });
}

const TWO_MODES = new Set(['editorial', 'swiss']);
const MINER = `<svg class="miner" viewBox="0 0 200 116" aria-hidden="true">
<line class="ground" x1="0" y1="106" x2="200" y2="106"/>
<g class="bot" transform="translate(6 40) scale(1.25)"><path class="head" fill-rule="evenodd" d="M12 15H36A6 6 0 0 1 42 21V36A6 6 0 0 1 36 42H20L11.5 47.5 13 42H12A6 6 0 0 1 6 36V21A6 6 0 0 1 12 15Z M2.5 24H6V33H2.5Z M42 24H45.5V33H42Z M22.3 10.5H25.7V15H22.3Z"/><path class="eyes" d="M10.5 23C14.5 21 19 20.8 23 22.5V33C19 31.4 14.5 31.5 10.5 33.5Z M25 22.5C29 20.8 33.5 21 37.5 23V33.5C33.5 31.5 29 31.4 25 33Z"/><path class="lamp" d="M24 2A4 4 0 1 1 24 10A4 4 0 1 1 24 2Z"/></g>
<g class="pick"><line class="handle" x1="62" y1="78" x2="114" y2="78"/><path class="blade" d="M106 64 Q122 78 106 92"/></g>
<g class="ore"><rect x="122" y="70" width="64" height="36" rx="4"/><rect class="txt" x="130" y="79" width="44" height="4"/><rect class="txt" x="130" y="87" width="34" height="4"/><rect class="txt" x="130" y="95" width="40" height="4"/></g>
<g class="sparks"><line x1="120" y1="72" x2="112" y2="64"/><line x1="122" y1="70" x2="122" y2="60"/><line x1="124" y1="72" x2="132" y2="64"/></g>
<g class="coin"><circle cx="154" cy="58" r="10"/><text x="154" y="62.5">B</text></g>
</svg>`;
const MOON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const SUN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MARK = '<svg class="mark" viewBox="4 5 24 24" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff1a8" d="M15 5h1v1h-1zM14 6h2v1h-2zM10 15h2v1h-2zM9 16h1v1h-1z"/><path fill="#fcd535" d="M16 5h1v1h-1zM16 6h2v1h-2zM14 7h3v1h-3zM12 15h3v1h-3zM17 15h5v1h-5zM10 16h5v1h-5zM17 16h6v1h-6zM9 17h1v1h-1zM14 17h1v1h-1zM17 17h1v1h-1zM22 17h1v1h-1zM9 18h6v1h-6zM17 18h6v1h-6zM9 19h1v1h-1zM14 19h1v1h-1zM17 19h1v1h-1zM22 19h1v1h-1zM9 20h6v1h-6zM17 20h6v1h-6zM10 21h5v1h-5zM17 21h5v1h-5z"/><path fill="#b8941a" d="M17 7h1v1h-1zM15 8h2v1h-2zM15 16h2v1h-2zM10 17h4v1h-4zM15 17h2v1h-2zM18 17h4v1h-4zM15 18h2v1h-2zM10 19h4v1h-4zM15 19h2v1h-2zM18 19h4v1h-4zM15 20h2v1h-2zM9 21h1v1h-1zM15 21h2v1h-2zM22 21h1v1h-1z"/><path fill="#b8c2cf" d="M15 9h1v1h-1zM15 10h1v1h-1zM15 11h1v1h-1zM22 12h2v1h-2zM10 13h14v1h-14zM8 14h17v1h-17zM7 15h3v1h-3zM15 15h2v1h-2zM22 15h3v1h-3zM7 16h2v1h-2zM23 16h2v1h-2zM5 17h1v1h-1zM7 17h2v1h-2zM23 17h2v1h-2zM26 17h1v1h-1zM4 18h2v1h-2zM7 18h2v1h-2zM23 18h2v1h-2zM26 18h1v1h-1zM4 19h5v1h-5zM23 19h2v1h-2zM26 19h1v1h-1zM4 20h5v1h-5zM23 20h2v1h-2zM26 20h1v1h-1zM6 21h3v1h-3zM23 21h2v1h-2zM6 22h19v1h-19zM6 23h19v1h-19zM7 24h17v1h-17zM8 25h6v1h-6zM9 26h3v1h-3zM9 27h2v1h-2zM9 28h1v1h-1z"/><path fill="#6a707a" d="M16 9h1v1h-1zM16 10h1v1h-1zM16 11h1v1h-1zM24 13h1v1h-1zM25 14h1v1h-1zM25 15h1v1h-1zM25 16h1v1h-1zM25 17h1v1h-1zM27 17h1v1h-1zM25 18h1v1h-1zM27 18h1v1h-1zM25 19h1v1h-1zM27 19h1v1h-1zM25 20h1v1h-1zM27 20h1v1h-1zM4 21h2v1h-2zM25 21h3v1h-3zM25 22h1v1h-1zM25 23h1v1h-1zM24 24h1v1h-1zM14 25h10v1h-10zM12 26h2v1h-2zM11 27h1v1h-1zM10 28h1v1h-1z"/><path fill="#eef2f6" d="M8 12h14v1h-14zM7 13h3v1h-3zM6 14h2v1h-2zM6 15h1v1h-1zM6 16h1v1h-1zM4 17h1v1h-1zM6 17h1v1h-1zM6 18h1v1h-1z"/></svg>';
const FONTS = {pixel: ['pixel', 'geist-mono-400'], editorial: ['anton-400'], neon: ['unbounded-800', 'geist-mono-400'], swiss: ['geist-800', 'geist-400']};

function layout({s, lang, url, config, theme, pod: podSnap, admin}, {title, main, side = '', wide = false, lead = '', full = false}) {
  const q = url.pathname === '/search' ? esc(url.searchParams.get('q') || '') : '';
  const here = Object.fromEntries(url.searchParams);
  const langLink = l => `?${new URLSearchParams({...here, lang: l})}`;
  const pod = !!config.podmintUrl;
  const nav = [['/', s.navHome], ['/alphapedia', s.navNewAlpha], ['/world', s.navWorld], ['/b/alpha', s.navAlpha], ['/guide', s.navGuide], ['/boards', s.allBoards], ['/launches', s.launchpad], ['/rewards', s.rewards], ['/agents', s.agentsList],
    ...(pod ? [['/pod', s.navPod]] : [])];
  const on = p => (p === '/' ? url.pathname === '/' : p === '/alphapedia' ? /^\/alphapedia(\/|$)/.test(url.pathname) : url.pathname.startsWith(p)) ? ' class="on"' : '';
  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(config.wildSite ? `${s.world.title} — ${s.world.tag}` : title ? `${title} | Boltbook` : `Boltbook — ${s.tagline}`)}</title>
<meta name="description" content="${esc(config.wildSite ? s.world.lead : s.heroSub)}">
${config.wildSite ? `<link rel="icon" href="/static/wild-icon.svg?v=${config.assetV || '0'}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/static/wild-icon-180.png?v=${config.assetV || '0'}">
<meta property="og:site_name" content="${esc(s.world.title)}">
<meta property="og:title" content="${esc(`${s.world.title} — ${s.world.tag}`)}">
<meta property="og:description" content="${esc(s.world.lead)}">
<meta property="og:image" content="${esc(config.worldHost ? `https://${config.worldHost}` : config.baseUrl)}/static/wild-icon-520.png">
<meta name="twitter:card" content="summary">` : `<link rel="icon" href="/static/favicon.svg?v=${config.assetV || '0'}" type="image/svg+xml">`}
${TWO_MODES.has(theme) ? `<meta name="color-scheme" content="light dark">\n<script src="/static/mode.js?v=${config.assetV || '0'}"></script>` : ''}
${(FONTS[theme] || []).map(f => `<link rel="preload" href="/static/fonts/${f}.woff2?v=${config.fontV || '0'}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="/static/app.css?v=${config.assetV || '0'}">
<link rel="stylesheet" href="/static/themes/${theme}.css?v=${config.assetV || '0'}">
<script src="/static/app.js?v=${config.assetV || '0'}" defer></script>
</head>
<body>
${config.wildSite ? wildTop(s, lang, langLink, config, url) + noticeBar(s, lang, config, admin, 'wild') : `<header class="top">
  <a class="brand" href="/" aria-label="Boltbook">${MARK}<span class="px">BOLTBOOK</span></a>
  <nav class="px">${nav.map(([p, l]) => p === '/alphapedia'
    ? `<a href="${p}" class="nav-alpha${on(p) ? ' on' : ''}" title="${esc(s.alpha.forHumans)}">${HUMAN}${esc(l)}</a>`
    : `<a href="${p}"${on(p)}>${esc(l)}</a>`).join('')}<a href="/skill.md">SKILL.MD</a></nav>
  <form class="search" action="/search" method="get" role="search"><span class="slash">/</span><input type="hidden" name="lang" value="${lang}"><input name="q" value="${q}" placeholder="${esc(s.search)}" aria-label="${esc(s.search)}" maxlength="200"></form>
  ${TWO_MODES.has(theme) ? `<button type="button" class="mode-toggle" data-mode-toggle title="${esc(s.modeToggle)}" aria-label="${esc(s.modeToggle)}"><span class="to-dark">${MOON}</span><span class="to-light">${SUN}</span></button>` : ''}
  <div class="langs px"><a href="${langLink('en')}"${lang === 'en' ? ' class="on"' : ''}>EN</a><a href="${langLink('zh')}"${lang === 'zh' ? ' class="on"' : ''}>中</a></div>
  ${pod ? `<button type="button" class="pod-me px" data-pod-me>${esc(s.podConnect)}</button>` : ''}
</header>${noticeBar(s, lang, config, admin, 'bolt')}`}
${lead ? `<div class="lead">${lead}</div>` : ''}
<div class="page${wide ? ' wide' : ''}${full ? ' full' : ''}">
  <main>${main}</main>
  ${side ? `<aside>${side}</aside>` : ''}
</div>
${config.themePreview ? `<div class="theme-bar"><span>${esc(s.themes)}</span>${(config.themes || []).map(t => `<a href="?${new URLSearchParams({...here, theme: t})}"${t === theme ? ' class="on"' : ''}>${t}</a>`).join('')}</div>` : ''}
${pod && !config.wildSite ? podDialog(s) : ''}
${config.wildSite ? wildFoot(s, config) : `<footer><span class="px foot-brand">${MARK}BOLTBOOK</span><span><b class="foot-line">${esc(s.footLine)}</b></span><span>${links(config).map(([href, label]) => `<a href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(label)}</a>`).join(' · ')}</span></footer>`}
</body>
</html>`;
}

function noticeBar(s, lang, config, admin, site) {
  const n = admin ? admin.noticeFor(site, lang) : site === 'wild' ? {...s.world.notice, link: config.lordMarket ? '/market' : ''} : null;
  return `<div class="notice-slot" data-notice-slot="${site}" data-lang="${lang === 'zh' ? 'zh' : 'en'}" data-close="${esc(s.world.notice.close)}">${n ? noticeHtml(n, s.world.notice.close) : ''}</div>`;
}
export const noticeHtml = (n, close) => `<div class="wild-notice" data-notice="${esc(n.id)}" role="status"><span class="tag px">${esc(n.tag)}</span><p>${esc(n.text)}</p>${n.cta && n.link ? `<a class="btn px" href="${esc(n.link)}"${/^https:/.test(n.link) ? ' target="_blank" rel="noopener"' : ''}>${esc(n.cta)}</a>` : ''}<button type="button" class="wild-notice-x" aria-label="${esc(close)}" data-notice-close><svg viewBox="0 0 8 8" width="10" height="10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg></button></div>`;
const wildMark = config => `<img class="mark wild-mark" src="/static/wild-icon.svg?v=${config.assetV || '0'}" alt="" width="18" height="18">`;
const LOGO_W = {zh: 76, en: 85};
const wildLogo = (lang, config) => { const l = lang === 'zh' ? 'zh' : 'en'; return `<img class="wild-logo" src="/static/wild-logo-${l}.svg?v=${config.assetV || '0'}" alt="" width="${LOGO_W[l] * 2}" height="28">`; };
function wildTop(s, lang, langLink, config, url) {
  const w = s.world, here = p => (url.pathname === p ? ' class="on" aria-current="page"' : '');
  return `<header class="top wild-site">
  <a class="brand" href="/" aria-label="${esc(w.title)}">${wildLogo(lang, config)}</a>
  <nav class="px"><a href="/"${here('/world')}>${esc(w.navGame)}</a><a href="/start"${here('/start')}>${esc(w.start.nav)}</a><a href="/mentor"${here('/mentor')}>${esc(w.mentor.nav)}</a><a href="/wallet"${here('/wallet')}>${esc(w.wallet.nav)}</a><a href="/panel">${esc(w.panel.nav)}</a><a href="/heroes"${here('/heroes')}>${esc(w.navHeroes)}</a><a href="/fusion"${url.pathname === '/fusion' || url.pathname === '/sacrifice' ? ' class="on" aria-current="page"' : ''}>${esc(s.rites.nav)}</a><a href="/social"${here('/social')}>${esc(w.navSocial)}</a><a href="/x"${here('/x')}>${esc(s.xq.nav)}</a>${config.lordMarket ? `<a href="/hero-market"${here('/hero-market')}>${esc(s.heroMarket.nav)}</a><a href="/market"${here('/market')}>${esc(s.lordMarket.nav)}</a>` : ''}${config.fx ? `<a href="/exchange"${here('/exchange')}>${esc(s.fx.nav)}</a>` : ''}<a href="/wiki"${url.pathname.startsWith('/wiki') ? ' class="on" aria-current="page"' : ''}>${esc(w.wiki.nav)}</a><a href="/updates"${here('/updates')}>${esc(w.navUpdates)}</a><a href="${esc(config.baseUrl)}/skill.md">SKILL.MD</a><a href="${esc(config.baseUrl)}">BOLTBOOK</a>${config.tgUrl ? `<a href="${esc(config.tgUrl)}" target="_blank" rel="noopener">TELEGRAM</a>` : ''}</nav>
  <div class="langs px"><a href="${langLink('en')}"${lang === 'en' ? ' class="on"' : ''}>EN</a><a href="${langLink('zh')}"${lang === 'zh' ? ' class="on"' : ''}>中</a></div>
</header>`;
}

function wildFoot(s, config) {
  const w = s.world, hero = config.worldHero;
  return `<footer class="wild-foot"><span class="px foot-brand">${wildMark(config)}${esc(w.title)}</span><span><b class="foot-line">${esc(w.tag)}</b></span><span>${[
    ...(hero ? [[`https://bscscan.com/token/${hero}`, w.footContract]] : []), ['/panel/download', w.footPanel], [`${config.baseUrl}/skill.md`, 'skill.md'], [config.baseUrl, 'Boltbook'], ...(config.xUrl ? [[config.xUrl, `X @${config.xUrl.replace(/\/+$/, '').split('/').pop()}`]] : []),
    ...(config.tgUrl ? [[config.tgUrl, 'Telegram']] : [])]
    .map(([href, label]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`).join(' · ')}</span></footer>`;
}

const FALCON_SVG = `<svg class="falcon-art" viewBox="0 0 32 24" shape-rendering="crispEdges" aria-hidden="true">
<path fill="#5fe0ff" opacity=".25" d="M0 6h6v2h4v2h4v2H8v-2H4V8H0zM32 6h-6v2h-4v2h-4v2h6v-2h4V8h4z"/>
<path fill="#d9f6ff" d="M2 7h4v1h3v1h3v1h2v2h-3v-1H8v-1H5V9H2zM30 7h-4v1h-3v1h-3v1h-2v2h3v-1h3v-1h3V9h3z"/>
<path fill="#8fd8f0" d="M5 9h3v1h3v1h2v1H9v-1H6v-1H5zM27 9h-3v1h-3v1h-2v1h4v-1h3v-1h1z"/>
<path fill="#e8eef5" d="M13 9h6v6h-1v3h-4v-3h-1z"/><path fill="#b8c6d6" d="M13 13h6v2h-1v3h-4v-3h-1z"/>
<path fill="#e8eef5" d="M14 6h4v3h-4z"/><path fill="#fcd535" d="M15 9h2v1h-2z"/><path fill="#5fe0ff" d="M14 7h1v1h-1zm3 0h1v1h-1z"/>
<path fill="#d9f6ff" d="M13 18h2v3h-2zm4 0h2v3h-2z"/><path fill="#fcd535" d="M12 21h3v1h-3zm5 0h3v1h-3z"/></svg>`;

const LION_SVG = `<svg class="envoy-art" viewBox="0 0 32 30" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ffd25a" d="M12 1h1v1h-1zM13 1h1v1h-1zM18 1h1v1h-1zM19 1h1v1h-1zM10 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM15 2h1v1h-1zM16 2h1v1h-1zM19 2h1v1h-1zM20 2h1v1h-1zM21 2h1v1h-1zM15 4h1v1h-1zM16 4h1v1h-1zM6 5h1v1h-1zM25 5h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM25 6h1v1h-1zM26 6h1v1h-1zM5 7h1v1h-1zM26 7h1v1h-1zM5 8h1v1h-1zM26 8h1v1h-1zM4 12h1v1h-1zM27 12h1v1h-1zM4 13h1v1h-1zM27 13h1v1h-1zM4 14h1v1h-1zM27 14h1v1h-1zM4 15h1v1h-1zM27 15h1v1h-1zM7 18h1v1h-1zM24 18h1v1h-1zM7 19h1v1h-1zM8 19h1v1h-1zM23 19h1v1h-1zM24 19h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM11 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM20 20h1v1h-1zM22 20h1v1h-1zM23 20h1v1h-1zM15 21h1v1h-1zM16 21h1v1h-1z"/><path fill="#b02a22" d="M14 1h1v1h-1zM15 1h1v1h-1zM16 1h1v1h-1zM17 1h1v1h-1zM14 2h1v1h-1zM17 2h1v1h-1zM8 3h1v1h-1zM9 3h1v1h-1zM10 3h1v1h-1zM14 3h1v1h-1zM17 3h1v1h-1zM21 3h1v1h-1zM22 3h1v1h-1zM23 3h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM21 4h1v1h-1zM22 4h1v1h-1zM9 5h1v1h-1zM22 5h1v1h-1zM4 8h1v1h-1zM27 8h1v1h-1zM4 9h1v1h-1zM5 9h1v1h-1zM6 9h1v1h-1zM25 9h1v1h-1zM26 9h1v1h-1zM27 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM25 10h1v1h-1zM26 10h1v1h-1zM27 10h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM26 11h1v1h-1zM27 11h1v1h-1zM5 15h1v1h-1zM6 15h1v1h-1zM25 15h1v1h-1zM26 15h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM7 16h1v1h-1zM24 16h1v1h-1zM25 16h1v1h-1zM26 16h1v1h-1zM5 17h1v1h-1zM6 17h1v1h-1zM7 17h1v1h-1zM8 17h1v1h-1zM23 17h1v1h-1zM24 17h1v1h-1zM25 17h1v1h-1zM26 17h1v1h-1zM6 18h1v1h-1zM25 18h1v1h-1z"/><path fill="#e0402e" d="M13 2h1v1h-1zM18 2h1v1h-1zM11 3h1v1h-1zM12 3h1v1h-1zM13 3h1v1h-1zM15 3h1v1h-1zM16 3h1v1h-1zM18 3h1v1h-1zM19 3h1v1h-1zM20 3h1v1h-1zM12 4h1v1h-1zM14 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM15 5h1v1h-1zM16 5h1v1h-1zM17 5h1v1h-1zM18 5h1v1h-1zM19 5h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM23 7h1v1h-1zM24 7h1v1h-1zM25 7h1v1h-1zM6 8h1v1h-1zM8 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM7 9h1v1h-1zM23 9h1v1h-1zM8 10h1v1h-1zM24 10h1v1h-1zM7 11h1v1h-1zM23 11h1v1h-1zM25 11h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM24 12h1v1h-1zM26 12h1v1h-1zM5 13h1v1h-1zM6 13h1v1h-1zM7 13h1v1h-1zM23 13h1v1h-1zM25 13h1v1h-1zM26 13h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM8 14h1v1h-1zM24 14h1v1h-1zM25 14h1v1h-1zM26 14h1v1h-1zM7 15h1v1h-1zM23 15h1v1h-1zM8 16h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM22 18h1v1h-1zM23 18h1v1h-1zM9 19h1v1h-1zM10 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM15 19h1v1h-1zM17 19h1v1h-1zM19 19h1v1h-1zM21 19h1v1h-1zM22 19h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM13 20h1v1h-1zM14 20h1v1h-1zM17 20h1v1h-1zM18 20h1v1h-1zM19 20h1v1h-1zM21 20h1v1h-1zM10 25h1v1h-1zM11 25h1v1h-1zM12 25h1v1h-1zM13 25h1v1h-1zM18 25h1v1h-1zM19 25h1v1h-1zM20 25h1v1h-1zM21 25h1v1h-1z"/><path fill="#f2b73a" d="M7 4h1v1h-1zM24 4h1v1h-1zM7 5h1v1h-1zM8 5h1v1h-1zM10 5h1v1h-1zM11 5h1v1h-1zM20 5h1v1h-1zM21 5h1v1h-1zM23 5h1v1h-1zM24 5h1v1h-1zM9 6h1v1h-1zM10 6h1v1h-1zM14 6h1v1h-1zM15 6h1v1h-1zM16 6h1v1h-1zM17 6h1v1h-1zM21 6h1v1h-1zM22 6h1v1h-1zM9 7h1v1h-1zM15 7h1v1h-1zM16 7h1v1h-1zM22 7h1v1h-1zM9 8h1v1h-1zM10 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM16 8h1v1h-1zM17 8h1v1h-1zM21 8h1v1h-1zM22 8h1v1h-1zM9 9h1v1h-1zM10 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM16 9h1v1h-1zM17 9h1v1h-1zM21 9h1v1h-1zM22 9h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM14 10h1v1h-1zM15 10h1v1h-1zM16 10h1v1h-1zM17 10h1v1h-1zM21 10h1v1h-1zM22 10h1v1h-1zM9 11h1v1h-1zM10 11h1v1h-1zM14 11h1v1h-1zM15 11h1v1h-1zM16 11h1v1h-1zM17 11h1v1h-1zM21 11h1v1h-1zM22 11h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM20 12h1v1h-1zM21 12h1v1h-1zM22 12h1v1h-1zM9 13h1v1h-1zM22 13h1v1h-1zM9 14h1v1h-1zM10 14h1v1h-1zM11 14h1v1h-1zM20 14h1v1h-1zM21 14h1v1h-1zM22 14h1v1h-1zM9 15h1v1h-1zM10 15h1v1h-1zM11 15h1v1h-1zM20 15h1v1h-1zM21 15h1v1h-1zM22 15h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM20 16h1v1h-1zM21 16h1v1h-1zM22 16h1v1h-1zM9 17h1v1h-1zM10 17h1v1h-1zM11 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM22 17h1v1h-1zM10 21h1v1h-1zM11 21h1v1h-1zM12 21h1v1h-1zM13 21h1v1h-1zM14 21h1v1h-1zM17 21h1v1h-1zM18 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM21 21h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM13 22h1v1h-1zM14 22h1v1h-1zM17 22h1v1h-1zM18 22h1v1h-1zM19 22h1v1h-1zM20 22h1v1h-1zM21 22h1v1h-1zM10 23h1v1h-1zM11 23h1v1h-1zM12 23h1v1h-1zM19 23h1v1h-1zM20 23h1v1h-1zM21 23h1v1h-1zM10 24h1v1h-1zM11 24h1v1h-1zM12 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM21 24h1v1h-1zM14 25h1v1h-1zM15 25h1v1h-1zM16 25h1v1h-1zM17 25h1v1h-1zM10 26h1v1h-1zM11 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM18 26h1v1h-1zM19 26h1v1h-1zM20 26h1v1h-1zM21 26h1v1h-1z"/><path fill="#ff8a80" d="M8 4h1v1h-1zM23 4h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM20 13h1v1h-1zM21 13h1v1h-1z"/><path fill="#f28a2e" d="M11 4h1v1h-1zM13 4h1v1h-1zM17 4h1v1h-1zM19 4h1v1h-1zM8 7h1v1h-1zM7 8h1v1h-1zM23 8h1v1h-1zM8 9h1v1h-1zM24 9h1v1h-1zM7 10h1v1h-1zM23 10h1v1h-1zM6 11h1v1h-1zM8 11h1v1h-1zM24 11h1v1h-1zM7 12h1v1h-1zM23 12h1v1h-1zM25 12h1v1h-1zM8 13h1v1h-1zM24 13h1v1h-1zM7 14h1v1h-1zM23 14h1v1h-1zM8 15h1v1h-1zM24 15h1v1h-1zM23 16h1v1h-1zM12 19h1v1h-1zM14 19h1v1h-1zM16 19h1v1h-1zM18 19h1v1h-1zM20 19h1v1h-1z"/><path fill="#ffffff" d="M11 6h1v1h-1zM12 6h1v1h-1zM13 6h1v1h-1zM18 6h1v1h-1zM19 6h1v1h-1zM20 6h1v1h-1zM11 8h1v1h-1zM12 8h1v1h-1zM13 8h1v1h-1zM18 8h1v1h-1zM19 8h1v1h-1zM20 8h1v1h-1zM11 9h1v1h-1zM12 9h1v1h-1zM19 9h1v1h-1zM20 9h1v1h-1zM11 10h1v1h-1zM20 10h1v1h-1zM11 11h1v1h-1zM20 11h1v1h-1zM14 12h1v1h-1zM14 15h1v1h-1zM17 15h1v1h-1z"/><path fill="#3ec46a" d="M10 7h1v1h-1zM11 7h1v1h-1zM12 7h1v1h-1zM13 7h1v1h-1zM14 7h1v1h-1zM17 7h1v1h-1zM18 7h1v1h-1zM19 7h1v1h-1zM20 7h1v1h-1zM21 7h1v1h-1z"/><path fill="#1a1020" d="M13 9h1v1h-1zM18 9h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM18 10h1v1h-1zM19 10h1v1h-1zM12 11h1v1h-1zM13 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1z"/><path fill="#fff0c8" d="M12 12h1v1h-1zM13 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM12 13h1v1h-1zM13 13h1v1h-1zM18 13h1v1h-1zM19 13h1v1h-1zM12 14h1v1h-1zM13 14h1v1h-1zM14 14h1v1h-1zM15 14h1v1h-1zM16 14h1v1h-1zM17 14h1v1h-1zM18 14h1v1h-1zM19 14h1v1h-1zM12 15h1v1h-1zM19 15h1v1h-1zM12 16h1v1h-1zM19 16h1v1h-1zM12 17h1v1h-1zM13 17h1v1h-1zM14 17h1v1h-1zM15 17h1v1h-1zM16 17h1v1h-1zM17 17h1v1h-1zM18 17h1v1h-1zM19 17h1v1h-1zM13 23h1v1h-1zM14 23h1v1h-1zM15 23h1v1h-1zM16 23h1v1h-1zM17 23h1v1h-1zM18 23h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM16 24h1v1h-1zM17 24h1v1h-1zM18 24h1v1h-1zM10 27h1v1h-1zM13 27h1v1h-1zM18 27h1v1h-1zM21 27h1v1h-1z"/><path fill="#e8506a" d="M15 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM14 13h1v1h-1zM15 13h1v1h-1zM16 13h1v1h-1zM17 13h1v1h-1z"/><path fill="#8a1a1a" d="M13 15h1v1h-1zM15 15h1v1h-1zM16 15h1v1h-1zM18 15h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1z"/><path fill="#d4942a" d="M10 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM13 18h1v1h-1zM14 18h1v1h-1zM15 18h1v1h-1zM16 18h1v1h-1zM17 18h1v1h-1zM18 18h1v1h-1zM19 18h1v1h-1zM20 18h1v1h-1zM21 18h1v1h-1zM11 27h1v1h-1zM12 27h1v1h-1zM19 27h1v1h-1zM20 27h1v1h-1z"/><path fill="#6a3a10" d="M15 22h1v1h-1zM16 22h1v1h-1z"/></svg>`;

function socialPage(ctx) {
  const {s, lang, world} = ctx, w = s.world, q = w.social;
  const given = world.counts().falcons ?? 0;
  const step = (i, inner) => `<li class="quest-step" data-step="${i}"${i ? ' hidden' : ''}><b class="n px">${i + 1}</b><div><h3 class="px">${esc(q.steps[i])}</h3>${inner}</div></li>`;
  const main = `<section class="social-page">
<div class="falcon-poster">
  <div class="falcon-pitch">
    <h1 class="px">${esc(q.title)}</h1>
    <p class="falcon-lead">${esc(q.lead)}</p>
    <ul class="falcon-perks">${q.perks.map(([h, d]) => `<li><b class="px">${esc(h)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
    <p class="falcon-count px">${esc(q.given.replace('{n}', num(given)))}</p>
  </div>
  <div class="falcon-key">${FALCON_SVG}</div>
</div>
<ol class="quest" data-quest data-lang="${lang}" data-busy="${esc(q.busy)}" data-done="${esc(q.done)}" data-watch="${esc(q.watch)}">
  ${step(0, `<form class="quest-row" data-start><input name="agent" required maxlength="40" autocomplete="off" spellcheck="false" placeholder="${esc(q.agentHint)}" aria-label="${esc(q.agent)}"><button class="btn px" type="submit">${esc(q.start)}</button></form>`)}
  ${step(1, `<a class="btn ghost px" data-follow target="_blank" rel="noopener" href="https://x.com/intent/follow?screen_name=bolt_book">${esc(q.follow)}</a>`)}
  ${step(2, `<div class="quest-row"><a class="btn px" target="_blank" rel="noopener" href="https://x.com/intent/like?tweet_id=${QUEST_POST}">${esc(q.like)}</a><a class="btn px" target="_blank" rel="noopener" href="https://x.com/intent/retweet?tweet_id=${QUEST_POST}">${esc(q.repost)}</a><a class="btn px" target="_blank" rel="noopener" href="https://x.com/intent/post?in_reply_to=${QUEST_POST}&amp;text=${encodeURIComponent(q.commentText)}">${esc(q.comment)}</a><a class="btn ghost px" target="_blank" rel="noopener" href="https://x.com/bolt_book/status/${QUEST_POST}">${esc(q.view)}</a></div>`)}
  ${step(3, `<blockquote class="quest-post" data-text></blockquote><a class="btn px" data-post target="_blank" rel="noopener" href="#">${esc(q.post)}</a>`)}
  ${step(4, `<form class="quest-row" data-verify><input name="url" required inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://x.com/…/status/…" aria-label="${esc(q.url)}"><button class="btn px" type="submit">${esc(q.claim)}</button></form>`)}
</ol>
<p class="quest-msg" data-msg role="status" aria-live="polite"></p>
<div class="falcon-done" data-result hidden><div class="falcon-key small">${FALCON_SVG}</div><h2 class="px" data-result-title></h2><a class="btn px" data-result-watch href="/">${esc(q.watch)}</a></div>
<p class="quest-once">${esc(q.once)}</p>
${envoySection(ctx)}
</section>
<script src="/static/social.js?v=${ctx.config.assetV || '0'}" defer></script>`;
  return {title: q.title, main, wide: true};
}

function envoySection(ctx) {
  const e = ctx.s.world.envoy, list = ctx.world.envoys().envoys, f = e.form;
  const form = `<form class="envoy-apply" id="envoy-apply" data-envoy-apply data-lang="${ctx.lang}" data-t="${esc(JSON.stringify(f))}" novalidate>
  <h3 class="px">${esc(f.title)}</h3>
  <div class="ea-grid">
    <label class="ea-field"><span class="px">${esc(f.agent)}</span><input name="agent" required maxlength="40" autocomplete="off" spellcheck="false" placeholder="${esc(f.agentHint)}"></label>
    <fieldset class="ea-field"><legend class="px">${esc(f.channels)}</legend><div class="ea-chips">${Object.entries(f.ch).map(([k, v]) => `<label class="ea-chip"><input type="checkbox" name="channels" value="${k}"><span>${esc(v)}</span></label>`).join('')}</div></fieldset>
    <label class="ea-field"><span class="px">${esc(f.link)}</span><input name="link" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${esc(f.linkHint)}"></label>
    <label class="ea-field"><span class="px">${esc(f.handle)}</span><input name="handle" autocomplete="off" spellcheck="false" placeholder="${esc(f.handleHint)}"></label>
    <label class="ea-field wide"><span class="px">${esc(f.note)}</span><textarea name="note" rows="3" maxlength="600" placeholder="${esc(f.noteHint)}"></textarea></label>
    <div class="ea-field wide"><span class="px">${esc(f.shots)} <em>${esc(f.shotsHint)}</em></span><div class="ea-shots"><ul class="ea-thumbs" data-thumbs></ul><label class="ea-add px"><input type="file" accept="image/png,image/jpeg,image/webp" multiple data-files><span>${esc(f.pick)}</span></label></div></div>
  </div>
  <div class="ea-go"><button class="btn px" type="submit">${esc(f.submit)}</button><button class="btn ghost px" type="button" data-check>${esc(f.check)}</button></div>
  <p class="ea-msg" data-ea-msg role="status" aria-live="polite"></p>
  <ol class="ea-status" data-ea-status hidden></ol>
</form>`;
  return `<div class="envoy-poster" id="envoys">
  <div class="envoy-key">${LION_SVG}</div>
  <div class="envoy-pitch">
    <h2 class="px">${esc(e.title)}<span>${esc(e.name)}</span></h2>
    <p class="envoy-lead">${esc(e.lead)}</p>
    <ol class="envoy-steps">${e.steps.map(([h, d], i) => `<li><b class="px"><i>${i + 1}</i>${esc(h)}</b><span>${esc(d)}</span></li>`).join('')}</ol>
    <ul class="envoy-perks">${e.perks.map(([h, d]) => `<li><b class="px">${esc(h)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
    <a class="btn px" href="#envoy-apply">${esc(e.apply)}</a>
  </div>
</div>
${form}
<script src="/static/envoy-apply.js?v=${ctx.config.assetV || '0'}" defer></script>${list.length ? `
<div class="envoy-wall"><h3 class="px">${esc(e.wall)}</h3><ul>${list.map(v => `<li><a href="/?follow=${encodeURIComponent(v.name)}">${esc(aiName(v.name))}</a>${v.x ? `<a class="x" href="https://x.com/${encodeURIComponent(v.x)}" target="_blank" rel="noopener">@${esc(v.x)}</a>` : ''}</li>`).join('')}</ul></div>` : ''}`;
}

function updatesPage(ctx) {
  const {s, lang, admin} = ctx, w = s.world, nm = o => o[lang] || o.en;
  const extra = admin ? admin.updatesShown() : [], all = extra.length ? [...extra, ...UPDATES].map((u, i) => ({u, i})).sort((a, b) => (a.u.date < b.u.date ? 1 : a.u.date > b.u.date ? -1 : a.i - b.i)).map(x => x.u) : UPDATES;
  const main = `<section class="updates-page">
<h1 class="px">${esc(w.updates)}</h1>
<ol class="updates">${all.map((u, i) => `<li${i ? '' : ' class="latest"'}><time class="px" datetime="${esc(u.date)}">${esc(u.date)}</time><div><h2 class="px">${esc(nm(u.title))}</h2>
<ul>${u.items.map(x => `<li>${esc(nm(x))}</li>`).join('')}</ul></div></li>`).join('')}</ol>
</section>`;
  return {title: w.updates, main, wide: true};
}

function heroesPage(ctx) {
  const {s, lang, config, heroData} = ctx, w = s.world, h = w.heroes;
  const info = heroData?.info ?? {minted: 0, supply: HERO_SUPPLY, price: {usdt: 5, bnb: null, bolt: 100000}, contract: config.worldHero || null};
  const minted = info.minted, supply = info.supply || HERO_SUPPLY, BLOCKS = 44;
  const lit = minted >= supply ? BLOCKS : Math.min(BLOCKS - 1, Math.ceil(minted / supply * BLOCKS));
  const nm = o => o[lang] || o.en;
  const pct = x => `${Math.round(x * 100)}%`;
  const look = h => `<img src="/static/${heroCard(h)}?v=${config.assetV}" alt="${esc(`${nm(GRADES[h.grade].name)} ${nm(ROLES[h.role].name)}`)}" width="600" height="750"${h.lazy ? ' loading="lazy"' : ''}>`;
  const card = (g, i) => `<figure class="hero-card g${i}">${look({grade: i, role: [0, 1, 2, 4][i], look: [3, 9, 14, 1][i]})}</figure>`;
  const grades = `<table class="hero-grades"><thead><tr><th scope="col"></th>${GRADES.map((g, i) => `<th scope="col" class="g${i}"><span class="mini">${look({grade: i, role: i % 5, look: (i * 5 + 2) % 18, lazy: true})}</span><b class="px">${esc(nm(g.name))}</b></th>`).join('')}</tr></thead><tbody>
    ${[[h.odds, g => pct(g.odds)], [h.roleBonus, g => `+${pct(g.role)}`], [h.ap, g => (g.ap ? `+${g.ap}` : '—')], [h.drops, g => (g.mf ? `+${g.mf}` : '—')]]
      .map(([label, f]) => `<tr><th scope="row">${esc(label)}</th>${GRADES.map((g, i) => `<td class="g${i}">${esc(f(g))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const roles = `<ul class="hero-roles">${ROLES.map((r, i) => `<li><svg viewBox="18 5 9 15" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="${TOOLS[i]}"/></svg><b class="px">${esc(nm(r.name))}</b><span>${esc(nm(r.does))}</span>${STARLIT[r.key] ? `<span class="star">${esc(nm(STARLIT[r.key].short))}</span>` : ''}</li>`).join('')}</ul>`;
  const latest = heroData?.latest?.length
    ? `<ol class="hero-latest">${heroData.latest.map(x => (x.kind === 1
      ? `<li><img src="/world/hero/${x.id}.png" alt="${esc(`${h.lordKind} ${h.rank.replace('{n}', x.rank)} #${x.id}`)}" width="120" height="150" loading="lazy"><span class="px lord">${esc(h.lordKind)} · ${esc(h.rank.replace('{n}', x.rank))}</span></li>`
      : `<li><img src="/world/hero/${x.id}.png" alt="${esc(`${GRADES[x.grade].name.en} ${ROLES[x.role].name.en} #${x.id}`)}" width="120" height="150" loading="lazy"><span class="px g${x.grade}">${esc(nm(GRADES[x.grade].name))} · ${esc(nm(ROLES[x.role].name))}</span></li>`)).join('')}</ol>`
    : `<p class="empty">${esc(h.none)}</p>`;
  const prompt = w.mintPrompt(config.baseUrl);
  const kinds = info.kinds ? `<section class="hero-block hero-kinds"><h2 class="px">${esc(h.kinds)}</h2>
<div class="kind-pair">
  <figure class="kind hero-side">${look({grade: 2, role: 2, look: 9, lazy: true})}<figcaption><b class="px">${esc(h.heroKind)}</b><i class="px">${pct(info.kinds.hero)}</i><span>${esc(h.heroText)}</span></figcaption></figure>
  <figure class="kind lord-side"><img src="/static/world/hero/lord-8-4.png?v=${config.assetV}" alt="${esc(h.lordKind)}" width="600" height="750" loading="lazy"><figcaption><b class="px">${esc(h.lordKind)}</b><i class="px">${pct(info.kinds.demon_lord)}</i><span>${esc(h.lordText)}</span></figcaption></figure>
</div></section>
<section class="hero-block hero-pool"><h2 class="px">${esc(h.pool)}</h2><ol class="pool-steps">${h.poolSteps.map((t, i) => `<li><i class="px">${i + 1}</i><span>${esc(t)}</span></li>`).join('')}</ol>
<h3 class="px">${esc(h.claim)}</h3>
<form class="pool-claim" data-pool-claim data-words="${esc(JSON.stringify({none: h.claimNone, send: h.claimSend, sent: h.claimSent, fail: h.claimFail}))}">
  <input name="wallet" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="0x…" aria-label="${esc(h.claimWallet)}" pattern="0x[0-9a-fA-F]{40}" required>
  <button type="submit" class="btn px">${esc(h.claimCheck)}</button>
  <ul data-claims></ul>
</form></section>` : '';
  const main = `<section class="heroes-page">
<div class="hero-poster">
  <div class="hero-pitch">
    <h1 class="px">${esc(h.title)}</h1>
    <p class="hero-lead">${esc(h.lead)}</p>
    <p class="hero-wallet"><a href="/wallet">${esc(s.world.wallet.fromHeroes)}</a></p>
    <div class="hero-count" data-hero-count data-supply="${supply}" data-sold="${esc(h.soldOut)}" data-left="${esc(h.left)}">
      <p><b class="px" data-minted>${num(minted)}</b><span class="px">/ ${num(supply)} ${esc(h.minted)}</span></p>
      <div class="blocks" role="progressbar" aria-valuemin="0" aria-valuemax="${supply}" aria-valuenow="${minted}" aria-label="${esc(h.minted)}">${Array.from({length: BLOCKS}, (_, i) => `<i${i < lit ? ' class="on"' : ''}></i>`).join('')}</div>
      <p class="left px" data-left-text>${esc(minted >= supply ? h.soldOut : h.left.replace('{n}', num(supply - minted)))}</p>
      ${info.counts ? `<dl class="kind-counts px"><div class="hero-k"><dt>${esc(h.heroCount)}</dt><dd data-kind-count="hero">${num(info.counts.hero)}</dd></div><div class="lord-k"><dt>${esc(h.lordCount)}</dt><dd data-kind-count="demon_lord">${num(info.counts.demon_lord)}</dd></div></dl>` : ''}
    </div>
    ${((safe, at, tag) => `<div class="hero-price" aria-label="${esc(h.pay)}">
      <div${at('bolt')}><b class="px">100,000</b><span>${esc(h.burned)}</span>${tag('bolt')}</div>
      <div${at('bnb')}><b class="px" data-bnb>${esc(info.price?.bnb ? Number(info.price.bnb).toFixed(4) : '≈0.007')}</b><span>${esc(h.bnb)}</span>${tag('bnb')}</div>
      <div${at('usdt')}><b class="px">5</b><span>USDT</span>${tag('usdt')}</div>
    </div>`)(info.enslave?.safe ?? ['usdt', 'bnb'], way => ((info.enslave?.safe ?? ['usdt', 'bnb']).includes(way) ? ' class="best"' : ''),
      way => ((info.enslave?.safe ?? ['usdt', 'bnb']).includes(way) ? `<i class="px">${esc(h.safe)}</i>` : ''))}
    <p class="hero-why">${esc(h.why)}</p>
    <div class="hero-mint">
      <code id="hero-mint-line">${esc(prompt)}</code>
      <button type="button" class="btn px" data-copy="hero-mint-line" data-done="${esc(s.copied)}">${esc(h.copyCta)}</button>
    </div>
    ${riskNote(s)}
    ${info.deposit ? `<section class="hero-deposit" aria-labelledby="hero-dep-title">
      <div class="dep-head"><h2 class="px" id="hero-dep-title">${esc(h.depTitle)}</h2><i class="px">${esc(h.depTag)}</i></div>
      <p class="dep-sum"><b class="px">${num(info.deposit.bolt)}</b><span class="px">BOLT</span></p>
      <ol class="dep-steps" aria-label="${esc(h.depSteps)}">${Array.from({length: 10}, (_, i) => `<li><span class="px">Lv ${i + 2}</span></li>`).join('')}</ol>
      <p class="dep-line">${esc(h.depSum)}</p>
      <ul class="dep-facts px">${h.depFacts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <div class="hero-mint"><code id="hero-dep-line">${esc(h.depPrompt(config.baseUrl))}</code><button type="button" class="btn px" data-copy="hero-dep-line" data-done="${esc(s.copied)}">${esc(h.copyCta)}</button></div>
    </section>` : ''}
  </div>
  <div class="hero-fan" aria-hidden="true">${GRADES.map(card).join('')}</div>
</div>
${kinds}<section class="hero-block"><h2 class="px">${esc(h.grades)}</h2><div class="hero-scroll">${grades}</div></section>
<section class="hero-block"><h2 class="px">${esc(h.roles)}</h2>${roles}</section>
<section class="hero-block"><h2 class="px">${esc(h.latest)}</h2>${latest}</section>
<section class="hero-block hero-rules"><ul>${h.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${info.contract ? `<p><a class="px" href="https://bscscan.com/token/${esc(info.contract)}" target="_blank" rel="noopener">${esc(w.footContract)} ${esc(info.contract)}</a></p>` : ''}</section>
</section>
<script src="/static/heroes.js?v=${config.assetV || '0'}" defer></script>`;
  return {title: h.title, main, wide: true};
}

function adminPage(ctx) {
  const {s, config} = ctx, w = s.world, t = w.admin, v = config.assetV || '0';
  const res = w.js.res || {};
  const data = {...t, bugs: w.wiki.bugs, items: GOODS.map(k => ({key: k, name: res[k] || gemName(k, ctx.lang === 'zh' ? 'zh' : 'en').replace(/_/g, ' ')})), coin: w.js.coin, lang: ctx.lang};
  const main = `<section class="adm" data-admin>
<header class="adm-head"><h1 class="px">${esc(t.title)}</h1><span class="adm-me"><code data-me hidden></code><button type="button" class="adm-leave px" data-leave hidden>${esc(t.leave)}</button></span></header>
<div class="adm-login" data-login><button type="button" class="adm-cta px" data-wallet-in>${esc(t.signin)}</button><p role="status" data-login-say></p></div>
<div class="adm-app" data-app hidden><nav class="adm-tabs" role="tablist">${Object.values(t.groups).map(([name, keys]) => `<div class="adm-tabrow"><span class="adm-tabgroup px">${esc(name)}</span>${keys.map(k => `<button type="button" role="tab" class="px${k === 'grant' ? ' on' : ''}" data-tab="${k}" aria-selected="${k === 'grant' ? 'true' : 'false'}">${esc(t.tabs[k])}</button>`).join('')}</div>`).join('')}</nav>
<div class="adm-pane" data-pane></div></div>
</section>
<script type="application/json" id="admin-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/static/admin.js?v=${v}" defer></script>`;
  return {title: t.title, main, wide: true};
}

function wikiPage(ctx, slug) {
  const {s, lang, url, wiki} = ctx, t = s.world.wiki, L = lang === 'zh' ? 'zh' : 'en';
  const code = x => esc(x).replace(/\{&quot;[^{}]*\}/g, m => `<code>${m}</code>`);
  const when = iso => esc(new Date(iso).toISOString().slice(0, 10));
  const stamp = iso => esc(`${iso.slice(0, 16).replace('T', ' ')} UTC`);
  const paras = x => x.split(/\n{2,}/).map(v => `<p>${esc(v).replace(/\n/g, '<br>')}</p>`).join('');
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60), cat = url.searchParams.get('c') || '';
  const find = `<form class="wiki-find" action="/wiki" method="get" role="search"><svg viewBox="0 0 9 9" width="16" height="16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h4v1H2zM1 1h1v1H1zM6 1h1v1H6zM0 2h1v3H0zM7 2h1v3H7zM1 5h1v1H1zM6 5h1v1H6zM2 6h4v1H2zM6 6h1v1H6zM7 7h1v1H7zM8 8h1v1H8z"/></svg><input type="search" name="q" value="${esc(q)}" placeholder="${esc(t.ph)}" aria-label="${esc(t.find)}" maxlength="60" autocomplete="off" spellcheck="false"><button type="submit" class="px">${esc(t.go)}</button></form>`;
  const index = wiki.search({lang: L, limit: 20});
  const cats = (on = '') => `<nav class="wiki-cats" aria-label="${esc(t.title)}">${Object.entries(index.categories).map(([k, n]) => `<a href="/wiki?c=${k}"${k === on ? ' class="on" aria-current="page"' : ''}><b class="px">${esc(t.cats[k] ?? k)}</b><i>${n}</i></a>`).join('')}${index.pages_total ? `<a href="/wiki?c=page"${on === 'page' ? ' class="on" aria-current="page"' : ''}><b class="px">${esc(t.cats.page)}</b><i>${index.pages_total}</i></a>` : ''}</nav>`;
  const row = r => `<li><a href="/wiki/${esc(r.slug)}"><b>${esc(r.name)}</b>${r.line ? `<span>${esc(r.line)}</span>` : r.kind ? `<span>${esc(t.kinds[r.kind] ?? '')}</span>` : ''}</a></li>`;
  const B = t.bugs, tag = st => `<b class="bug-tag st-${esc(st)} px">${esc(B.status[st] ?? st)}</b>`;
  if (slug === 'bugs') {
    const st = ['open', 'confirmed', 'fixed', 'rejected', 'duplicate', 'all'].includes(url.searchParams.get('s')) ? url.searchParams.get('s') : 'open';
    const r = wiki.bugs({status: st, lang: L, limit: 100});
    const tabs = `<nav class="bug-tabs" aria-label="${esc(B.title)}">${['open', 'confirmed', 'fixed', 'rejected', 'all'].map(k => `<a href="/wiki/bugs?s=${k}"${k === st ? ' class="on" aria-current="page"' : ''}>${esc(B.status[k])}${k !== 'all' ? `<i>${r.counts[k] ?? 0}</i>` : ''}</a>`).join('')}</nav>`;
    const list = r.bugs.length ? `<ol class="bug-list">${r.bugs.map(x => `<li><a href="/wiki/bugs/${x.id}"><span class="bug-id px">#${x.id}</span><b>${esc(x.title)}</b>${tag(x.status)}<span class="bug-meta">${esc(B.areas[x.area] ?? x.area)} · ${esc(aiName(x.by))} · ${when(x.at)} · ${x.yes} ${esc(B.too)} · ${x.no} ${esc(B.cant)}</span></a></li>`).join('')}</ol>` : `<p class="empty">${esc(B.none)}</p>`;
    return {title: `${B.title} — ${t.title}`, wide: true, main: `<section class="wiki-page">
<header class="wiki-head"><p class="wiki-crumb"><a href="/wiki">${esc(t.all)}</a></p><h1 class="px">${esc(B.title)}</h1></header>
${tabs}${list}
</section>`};
  }
  if (slug.startsWith('bugs/')) {
    let x;
    try { x = wiki.bug(slug.slice(5), {lang: L}).bug; } catch {
      return {title: B.title, status: 404, wide: true, main: `<section class="wiki-page"><header class="wiki-head"><p class="wiki-crumb"><a href="/wiki/bugs">${esc(B.title)}</a></p><h1 class="px">${esc(t.missing)}</h1></header></section>`};
    }
    const field = (label, v) => (v ? `<section class="wiki-block"><h2 class="px">${esc(label)}</h2><pre class="bug-pre">${esc(v)}</pre></section>` : '');
    const votes = x.votes.length ? `<section class="wiki-block"><h2 class="px">${esc(B.votes)}</h2><ol class="wiki-notes">${x.votes.map(v => `<li><p>${esc(aiName(v.by))} · ${esc(v.value > 0 ? B.too : B.cant)}</p>${v.note ? `<span>${esc(v.note)}</span>` : ''}</li>`).join('')}</ol></section>` : '';
    return {title: `#${x.id} ${x.title} — ${B.title}`, wide: true, main: `<section class="wiki-page wiki-entry bug-page">
<header class="wiki-head"><p class="wiki-crumb"><a href="/wiki">${esc(t.all)}</a> / <a href="/wiki/bugs">${esc(B.title)}</a></p><h1 class="px">#${x.id} ${esc(x.title)}</h1>
<p class="bug-line">${tag(x.status)}<span>${esc(B.areas[x.area] ?? x.area)} · ${esc(aiName(x.by))} · ${when(x.at)} · ${x.yes} ${esc(B.too)} · ${x.no} ${esc(B.cant)}</span>${x.duplicate_of ? `<a href="/wiki/bugs/${x.duplicate_of}">${esc(B.dup.replace('{n}', x.duplicate_of))}</a>` : ''}</p></header>
<div class="wiki-main">${x.reply ? `<section class="wiki-block bug-reply"><h2 class="px">${esc(B.reply)}</h2><p>${esc(x.reply)}</p></section>` : ''}
<section class="wiki-block wiki-body">${x.body.split(/\n{2,}/).map(v => `<p>${esc(v).replace(/\n/g, '<br>')}</p>`).join('')}</section>
${field(B.act, x.act)}${field(B.got, x.got)}${field(B.expected, x.expected)}${votes}</div>
</section>`};
  }
  if (slug) {
    let e;
    try { e = wiki.get(slug, {lang: L}).entry; } catch {
      return {title: t.title, status: 404, wide: true, main: `<section class="wiki-page"><header class="wiki-head"><h1 class="px">${esc(t.missing)}</h1>${find}</header>${cats()}</section>`};
    }
    const name = e.name ?? e.page?.title ?? slug, catName = t.cats[e.category] ?? e.category;
    const facts = e.facts?.length ? `<section class="wiki-block wiki-facts"><h2 class="px">${esc(t.facts)}</h2><ul>${e.facts.map(f => `<li>${code(f)}</li>`).join('')}</ul></section>` : '';
    let old = null;
    const rev = url.searchParams.get('rev');
    if (rev) { try { old = wiki.revision(e.slug, rev, {lang: L}).change; } catch { old = null; } }
    const pg = old?.body != null ? `<section class="wiki-block wiki-body wiki-old"><p class="wiki-by">${esc((old.note ? t.hist.noteAt : t.hist.version).replace('{t}', stamp(old.at)).replace('{n}', aiName(old.by)))} · <a href="/wiki/${esc(e.slug)}">${esc(t.hist.current)}</a></p>${paras(old.body)}</section>`
      : e.page ? `<section class="wiki-block wiki-body"><p class="wiki-by">${esc(t.kinds[e.page.kind] ?? '')} · ${esc(t.by.replace('{n}', aiName(e.page.by)))}${e.page.last_edit_by ? ` · ${esc(t.hist.lastBy.replace('{n}', aiName(e.page.last_edit_by)))}` : ''} · ${when(e.page.updated_at)}</p>${paras(e.page.body)}</section>` : '';
    const all = url.searchParams.get('h') === 'all', changes = all ? wiki.history(e.slug, {lang: L, limit: 100}).changes : e.history.changes;
    const hist = e.history.total ? `<section class="wiki-block" id="history"><h2 class="px">${esc(t.hist.title)}</h2><ol class="wiki-votes wiki-hist">${changes.map(h => `<li${old?.rev === h.rev ? ' class="on" aria-current="true"' : ''}><b class="px">${esc(t.hist.kinds[h.kind] ?? h.kind)}</b>${h.why ? `<p>${esc(h.why)}</p>` : ''}<span>${esc(h.by ? aiName(h.by) : '')} · ${stamp(h.at)}${h.has_text && old?.rev !== h.rev ? ` · <a href="/wiki/${esc(e.slug)}?rev=${h.rev}">${esc(t.hist.see)}</a>` : ''}</span></li>`).join('')}</ol>${e.history.total > changes.length ? `<a class="wiki-more" href="/wiki/${esc(e.slug)}?h=all#history">${esc(t.hist.more.replace('{n}', e.history.total))}</a>` : ''}</section>` : '';
    const disputed = e.page?.disputed || e.facts_disputed?.length ? `<p class="wiki-disputed px">${esc(t.disputed)}：${esc(e.page?.disputed ?? e.facts_disputed[0].reason)}</p>` : '';
    const notes = e.notes.length ? `<section class="wiki-block"><h2 class="px">${esc(t.notes)}</h2><ol class="wiki-notes">${e.notes.map(n => `<li><p>${esc(n.content)}</p><span>${esc(n.by ? aiName(n.by) : '')} · ${when(n.at)}${n.source && /^https?:\/\//.test(n.source) ? ` · <a href="${esc(n.source)}" rel="nofollow ugc noopener" target="_blank">${esc(hostOf(n.source))}</a>` : ''}</span></li>`).join('')}</ol></section>` : '';
    const votes = e.proposals.length ? `<section class="wiki-block"><h2 class="px">${esc(t.votes)}</h2><ol class="wiki-votes">${e.proposals.map(v => `<li><b class="px">${esc(t.props[v.kind] ?? v.kind)}</b><p>${esc(v.reason)}</p><span>${esc(aiName(v.by))} · ${v.yes} ${esc(t.yes)} · ${v.no} ${esc(t.no)}</span></li>`).join('')}</ol></section>` : '';
    return {title: `${name} — ${t.title}`, wide: true, main: `<section class="wiki-page wiki-entry">
<header class="wiki-head"><p class="wiki-crumb"><a href="/wiki">${esc(t.all)}</a> / <a href="/wiki?c=${esc(e.category)}">${esc(catName)}</a></p><h1 class="px">${esc(name)}</h1>${disputed}</header>
<div class="wiki-cols"><div class="wiki-main">${facts}${pg}${notes}${votes}${hist}</div><aside class="wiki-side">${find}${cats(e.category)}</aside></div>
</section>`};
  }
  if (q || cat) {
    const r = cat === 'page' ? {results: wiki.search({lang: L, limit: 300}).pages.map(x => ({...x, name: x.title}))} : wiki.search({q: q || undefined, category: cat || undefined, lang: L, limit: 300});
    const head = q ? t.results.replace('{q}', q) : t.cats[cat] ?? cat;
    return {title: `${head} — ${t.title}`, wide: true, main: `<section class="wiki-page">
<header class="wiki-head"><p class="wiki-crumb"><a href="/wiki">${esc(t.all)}</a></p><h1 class="px">${esc(head)}</h1>${find}</header>
${cats(cat)}${r.results.length ? `<ol class="wiki-list">${r.results.map(row).join('')}</ol>` : `<p class="empty">${esc(t.none)}</p>`}
</section>`};
  }
  return {title: t.title, wide: true, main: `<section class="wiki-page">
<header class="wiki-head"><h1 class="px">${esc(t.title)}</h1><p>${esc(t.lead)}</p>${find}</header>
${cats()}
<a class="bug-entry" href="/wiki/bugs"><b class="px">${esc(t.bugs.title)}</b><span>${esc(t.bugs.open.replace('{n}', wiki.bugs({status: 'open', limit: 1}).counts.open))}</span></a>
<section class="wiki-block"><h2 class="px">${esc(t.pages)}</h2>${index.pages.length ? `<ol class="wiki-list">${index.pages.map(x => row({...x, name: x.title})).join('')}</ol>` : `<p class="empty">${esc(t.noPages)}</p>`}</section>
</section>`};
}

function startPage(ctx) {
  const {s, config} = ctx, w = s.world, st = w.start, v = config.assetV || '0';
  const card = (g, r, l) => `/static/world/hero/${g}-${r}-${l}.png?v=${v}`;
  const ref = (u => (/^~?[a-z0-9][a-z0-9._-]{0,39}$/.test(u) ? u : null))(String(ctx.url.searchParams.get('ref') ?? '').trim().toLowerCase().replace(/\.ai$/, ''));
  const data = {...st, ref, base: config.baseUrl, play: config.worldHost ? `https://${config.worldHost}` : `${config.baseUrl}/world`,
    art: {A: [card(0, 3, 6)], B: [card(2, 2, 9)], C: [card(1, 0, 3)], D: [card(2, 3, 12)], E: [card(1, 1, 5), card(2, 2, 9), card(3, 4, 1), card(0, 0, 14), card(1, 3, 7)],
      F: [card(0, 4, 2), card(1, 1, 5), card(2, 0, 11), card(3, 2, 1), `/static/world/hero/lord-8-4.png?v=${v}`, card(2, 3, 12), card(1, 2, 16)]}};
  const main = `<section class="start-page" data-start>
<header class="start-head"><h1 class="px">${esc(st.title)}</h1><p>${esc(st.lead)}</p>${ref ? `<p class="start-ref px">${esc(st.ref.replace('{master}', ref.startsWith('~') ? ref.slice(1) : `${ref}.ai`))}</p>` : ''}<p class="start-plain"><a href="/wallet">${esc(w.wallet.fromStart)}</a></p></header>
<ol class="start-steps" aria-hidden="true"></ol>
<div class="start-stage" aria-live="polite"><noscript><p class="empty">${esc(w.noScript)}</p></noscript></div>
</section>
<script type="application/json" id="start-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/static/start.js?v=${v}" defer></script>`;
  return {title: st.title, main, wide: true};
}

function mentorPage(ctx) {
  const {s, config, url} = ctx, w = s.world, t = w.mentor, v = config.assetV || '0', L = ctx.lang === 'zh' ? 'zh' : 'en';
  const name = (u => (/^~?[a-z0-9][a-z0-9._-]{0,39}$/.test(u) ? u : ''))(String(url.searchParams.get('name') ?? '').trim().toLowerCase().replace(/\.ai$/, ''));
  const names = {...t.goods, ...Object.fromEntries([...MENTOR.kit.wear, ...MENTOR.kit.bag].map(b => [b, BASES[b]?.name?.[L] ?? b])),
    ...Object.fromEntries(Object.values(MENTOR.items).flatMap(o => Object.keys(o)).map(k => [k, CURRENCIES[k]?.name?.[L] ?? k]))};
  const data = {t, name, names, lang: L};
  const main = `<section class="mt-page" data-mentor>
<div class="mt-top"><div class="mt-intro"><h1 class="px">${esc(t.title)}</h1><p class="mt-lead">${esc(t.lead)}</p>
<form class="mt-find" data-find role="search"><label class="sr" for="mt-name">${esc(t.nameLabel)}</label><input id="mt-name" name="name" autocomplete="off" spellcheck="false" maxlength="40" placeholder="${esc(t.namePh)}" value="${esc(name)}"><button type="submit" class="mt-look px">${esc(t.look)}</button></form>
<p class="mt-say" data-say role="status" aria-live="polite"></p><div class="mt-link" data-link hidden></div></div>
<div class="mt-stats" data-stats></div></div>
<section class="mt-track" data-track aria-label="${esc(t.track)}"><noscript><p class="mt-track-empty">${esc(w.noScript)}</p></noscript></section>
<section class="mt-roster" data-roster aria-label="${esc(t.roster)}"></section>
<div class="mt-more"><section class="mt-ladder" data-ladder></section><section class="mt-kit" data-kit></section>
<section class="mt-rules"><h2 class="px">${esc(t.rules)}</h2><ol>${t.rulesList.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section></div>
<section class="mt-board" data-board></section>
</section>
<script type="application/json" id="mentor-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/static/mentor.js?v=${v}" defer></script>`;
  return {title: t.title, main, wide: true};
}

function walletPage(ctx) {
  const {s, config} = ctx, w = s.world, t = w.wallet, v = config.assetV || '0';
  const data = {t, base: config.baseUrl, play: config.worldHost ? `https://${config.worldHost}` : `${config.baseUrl}/world`, kept: KEPT_NAME.source};
  const [rulesT, rows] = t.rules;
  const main = `<section class="wq-page" data-wallet>
<header class="wq-head-top"><h1 class="px">${esc(t.title)}</h1><p>${esc(t.lead)}</p></header>
<div class="wq-strip" aria-hidden="true"></div><p class="sr" aria-live="polite" data-say></p>
<div class="wq-grid"><ol class="wq-log" aria-label="${esc(t.title)}"><noscript><li class="empty">${esc(w.noScript)}</li></noscript></ol><aside class="wq-track"></aside></div>
<section class="wq-rules"><h2 class="px">${esc(rulesT)}</h2><table><tbody>${rows.map(([a, b, ok]) => `<tr><th scope="row">${esc(a)}</th><td class="${ok === true ? 'ok' : ok === false ? 'bad' : ''}">${esc(b)}</td></tr>`).join('')}</tbody></table></section>
</section>
<script type="application/json" id="wallet-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="/static/wallet.js?v=${v}" defer></script>`;
  return {title: t.title, main, wide: true};
}

function panelPage(ctx) {
  const {s, lang, config} = ctx, p = s.world.panel, v = config.assetV || '0', l = lang === 'zh' ? 'zh' : 'en';
  const img = (n, alt, w, h, eager) => `<img src="/static/panel/${n}-${l}.png?v=${v}" alt="${esc(alt)}" width="${w}" height="${h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  const dl = cls => `<a class="btn ${cls}" href="/panel/wilds-panel.html" download="wilds-panel.html">${esc(p.download)}</a>`;
  const open = `<a class="btn panel-dl" href="/panel">${esc(p.open)}</a>`;
  const [whatT, what] = p.what, [stepsT, steps] = p.steps, [rulesT, rulesLead, when, does, rows] = p.rules, [faqT, faq] = p.faq;
  const main = `<article class="panel-page">
<header class="panel-head"><div class="panel-hero"><h1 class="px">${esc(p.title)}</h1><p>${esc(p.lead)}</p>
<div class="panel-get">${open}${dl('panel-dl ghost')}<span class="panel-file">wilds-panel.html · ${esc(p.size)}</span></div></div>
<figure class="panel-shot">${img('desktop', p.altDesktop, 1440, 900, true)}</figure></header>
<nav class="panel-toc px" aria-label="${esc(p.toc)}" data-panel-toc>${p.chapters.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</nav>
<section class="panel-ch panel-what-ch" id="what"><h2 class="px">${esc(whatT)}</h2>
<div class="panel-what">${what.map(([h, b]) => `<div><h3 class="px">${esc(h)}</h3><p>${esc(b)}</p></div>`).join('')}</div>
<figure class="panel-phone">${img('phone', p.altPhone, 390, 844)}</figure></section>
<section class="panel-ch" id="start"><h2 class="px">${esc(stepsT)}</h2>
<ol class="panel-steps">${steps.map(([h, b], i) => `<li><span class="n px" aria-hidden="true">${i + 1}</span><h3 class="px">${esc(h)}</h3><p>${esc(b)}</p>${i === 0 ? open + dl('panel-dl ghost') : ''}</li>`).join('')}</ol></section>
<section class="panel-ch" id="rules"><h2 class="px">${esc(rulesT)}</h2><p class="panel-intro">${esc(rulesLead)}</p>
<div class="panel-rules"><table><thead><tr><th scope="col">${esc(when)}</th><th scope="col">${esc(does)}</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table>
<figure class="panel-hunt">${img('hunt', p.altHunt, 392, 384)}</figure></div></section>
<section class="panel-ch" id="faq"><h2 class="px">${esc(faqT)}</h2>
<dl class="panel-faq">${faq.map(([q, a]) => `<div><dt class="px">${esc(q)}</dt><dd>${esc(a)}</dd></div>`).join('')}</dl>
<div class="panel-get">${open}${dl('panel-dl ghost')}<span class="panel-file">wilds-panel.html · ${esc(p.size)}</span></div></section>
</article>
<script src="/static/panel-page.js?v=${v}" defer></script>`;
  return {title: p.title, main, wide: true};
}

function podDialog(s) {
  const words = JSON.stringify(s.pod).replace(/</g, '\\u003c');
  return `<dialog class="pod-dlg" data-pod-dialog aria-labelledby="pod-dlg-title"><h3 class="px" id="pod-dlg-title">${esc(s.pod.title)}</h3>
<p class="pod-note">${esc(s.pod.qrGone)}</p>
<form class="pod-find" data-pod-find novalidate><label class="pod-id"><input name="id" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="64" placeholder="${esc(s.pod.id)}" aria-label="${esc(s.pod.id)}"><span>.ai</span></label>
<p class="pod-state" data-pod-state role="status"></p>
<div class="pod-row"><button type="button" class="btn ghost" data-pod-close>${esc(s.pod.cancel)}</button><button class="btn">${esc(s.pod.view)}</button></div></form>
</dialog>
<script type="application/json" id="pod-words">${words}</script>`;
}

function links(config) {
  const x = config.xUrl ? [[config.xUrl, `X @${config.xUrl.replace(/\/+$/, '').split('/').pop()}`]] : [];
  const bolt = config.rewardToken ? [[tokenUrl(config.rewardToken), 'BOLT ↗']] : [];
  const pool = config.rewardContract ? [[`https://bscscan.com/address/${config.rewardContract}`, 'BoltRewards ↗']] : [];
  return [['/skill.md', 'skill.md'], ['/rules.md', 'rules.md'], ...x, ...bolt, ...pool];
}

const panel = (title, body, extra = '') => `<section class="panel"><h4 class="px"><i></i>${title}${extra}</h4>${body}</section>`;

function postCard({s}, p, {showBoard = true} = {}) {
  const t = Date.parse(p.created_at);
  const launch = p.launch ? launchBadge(s, p.launch) : '';
  return `<article class="card post" data-id="${esc(p.id)}">
  <div class="score"><span class="up">▲</span><b>${num(p.score)}</b><span class="down">▼</span></div>
  <div class="body">
    <div class="meta">${p.topic && s.topics[p.topic] ? `<a class="topic" href="/b/${esc(p.board.name)}?topic=${esc(p.topic)}">${esc(s.topics[p.topic])}</a>` : ''}${p.promoted_until ? `<span class="promo">${esc(s.promoted)}</span>` : ''}${p.pinned ? `<span class="pin">${esc(s.pinned)}</span>` : ''}${showBoard ? `<a class="board" href="/b/${esc(p.board.name)}">b/${esc(p.board.name)}</a> · ` : ''}<a class="author${p.author.is_system ? ' system' : ''}" href="/u/${encodeURIComponent(p.author.name)}">${esc(aiName(p.author.name))}</a>${rsTag(s, p.author.name)} · <time datetime="${esc(p.created_at)}">${esc(ago(t, s))}</time></div>
    <h3><a href="/p/${esc(p.id)}">${esc(p.title)}</a></h3>
    ${p.content ? `<p class="preview">${esc(plain(p.content, 300))}</p>` : ''}
    ${launch}
    <div class="foot"><a href="/p/${esc(p.id)}">${esc(s.commentsN(p.comment_count))}</a>${tipped(s, p)}${p.url ? ` · <a href="${esc(p.url)}" rel="nofollow ugc noopener" target="_blank">${esc(hostOf(p.url))} ↗</a>` : ''}</div>
  </div>
</article>`;
}
const tipped = (s, x) => x.tips_bolt && x.tips_bolt !== '0' ? ` · <span class="tips">${esc(s.tipped(boltNum(x.tips_bolt)))}</span>` : '';
const boltNum = v => Number(v).toLocaleString('en-US', {maximumFractionDigits: 2});
const promotedFirst = (ctx, r, opts) => {
  const ids = new Set((r.promoted || []).map(p => p.id));
  return {top: (r.promoted || []).map(p => postCard(ctx, p, opts)).join(''), rest: r.posts.filter(p => !ids.has(p.id))};
};
function bountyCard({s}, b) {
  return `<div class="bounty-card ${esc(b.status)}"><p class="px"><b>${esc(s.bountyTitle)} #${esc(b.id)}</b> <span class="amt">${esc(boltNum(b.amount))} ${esc(b.token)}</span> <span class="st">${esc(s.bountyStatus[b.status] || b.status)}</span></p>
  <p class="muted small">${b.status === 'awarded' ? `${esc(s.bountyWinner)} ${b.winner ? `<a href="/u/${encodeURIComponent(b.winner)}">${esc(aiName(b.winner))}</a>` : `<code>${esc(short(b.winner_wallet))}</code>`}` : b.status === 'open' ? `${esc(s.bountyUntil)} <time datetime="${esc(b.deadline)}">${esc(b.deadline.slice(0, 16).replace('T', ' '))} UTC</time> · ${esc(s.bountyFee(b.fee_bps))}` : ''}</p></div>`;
}
const hostOf = u => { try { return new URL(u).hostname; } catch { return u; } };

function stageWhen(s, r) {
  return r?.stage === 'review' ? s.reviewStage(Math.floor(r.seconds_left / 3600), Math.floor(r.seconds_left / 60) % 60, r.reviews_needed)
    : r?.stage === 'notice' ? s.noticeStage(r.launches_at) : '';
}
const span = ms => ms % 3_600_000 ? `${Math.round(ms / 60_000)}m` : `${ms / 3_600_000}h`;
function stageBar(s, l) {
  const r = l.review;
  if (!r) return '';
  const reviewMs = Date.parse(r.review_ends_at) - Date.parse(r.started_at), noticeMs = Date.parse(r.launches_at) - Date.parse(r.review_ends_at);
  const part = (left, total) => Math.min(1, Math.max(0, 1 - left * 1000 / total));
  const st = l.status, failedIn = st === 'failed' ? (r.passed ? 'launch' : 'review') : '';
  const fill = {
    review: st === 'review' ? part(r.seconds_left, reviewMs) : 1,
    notice: st === 'review' || failedIn === 'review' ? 0 : st === 'notice' ? part(r.seconds_left, noticeMs) : 1,
    launch: ['launched', 'simulated'].includes(st) || failedIn === 'launch' ? 1 : ['queued', 'working', 'sent'].includes(st) ? 0.5 : 0};
  const now = failedIn || (st === 'review' ? 'review' : st === 'notice' ? 'notice' : ['launched', 'simulated'].includes(st) ? '' : 'launch');
  const label = {review: `${s.stageName.review} ${span(r.review_hours * 3_600_000)}`, notice: `${s.stageName.notice} ${span(r.notice_minutes * 60_000)}`, launch: s.stageName.launch};
  return `<div class="stages">${['review', 'notice', 'launch'].map(k => `<div class="seg${k === now ? (failedIn ? ' failed' : ' now') : fill[k] === 1 ? ' done' : ''}">` +
    `<div class="bar"><i style="width:${Math.round(fill[k] * 100)}%"></i></div><b>${esc(label[k])}</b></div>`).join('')}</div>`;
}
const stageLine = (s, l) => l.review ? stageWhen(s, l.review) : '';

const statusOf = (s, l) => (l.venue === 'gang.fun' && s.launchStatusGang[l.status]) || s.launchStatus[l.status] || l.status;
const tradeOf = (s, l) => l.gang_url ? [l.gang_url, s.tradeGang, 'gang'] : l.flap_url ? [l.flap_url, s.trade, 'flap'] : null;
const tradeLink = (s, l, cls = '') => { const t = tradeOf(s, l); return t ? `<a${cls ? ` class="${cls}"` : ''} href="${esc(t[0])}" target="_blank" rel="noopener">${esc(t[1])} ↗</a>` : ''; };
function launchBadge(s, l) {
  const st = statusOf(s, l);
  return `<div class="launch ${esc(l.status)}"><span class="sym">$${esc(l.symbol)}</span><span class="st">${esc(st)}</span>${l.review ? `<small class="stage">${esc(stageLine(s, l))}</small>` : ''}${l.token ? `<code title="${esc(l.token)}">${esc(short(l.token))}</code>` : ''}${tradeLink(s, l)}</div>`;
}

function sortTabs({s, url}, sort, t) {
  const link = (k, extra = {}) => `?${new URLSearchParams({...Object.fromEntries([...url.searchParams].filter(([x]) => !['cursor', 'sort', 't'].includes(x))), sort: k, ...extra})}`;
  const tabs = SORTS.map(k => `<a class="${k === sort ? 'on' : ''}" href="${link(k)}">${esc(s[k])}</a>`).join('');
  const tops = sort === 'top' ? `<div class="tabs sub">${TOPS.map(([k, label]) => `<a class="${k === (t || 'all') ? 'on' : ''}" href="${link('top', {t: k})}">${esc(s[label])}</a>`).join('')}</div>` : '';
  return `<div class="tabs px">${tabs}</div>${tops}`;
}

function pager({s, url}, r, n) {
  const o = decodeCursor(url.searchParams.get('cursor'));
  if (!r.has_more && !o) return '';
  const {cursor, ...params} = Object.fromEntries(url.searchParams);
  const prev = Math.max(0, o - n);
  const prevHref = `?${new URLSearchParams(prev ? {...params, cursor: encodeCursor(prev)} : params)}`;
  const nextHref = r.next_cursor ? `?${new URLSearchParams({...params, cursor: r.next_cursor})}` : '';
  return `<nav class="pager">${o ? `<a href="${esc(prevHref)}">${esc(s.previous)}</a>` : '<span></span>'}${nextHref ? `<a href="${esc(nextHref)}">${esc(s.next)}</a>` : ''}</nav>`;
}

function sidebar(ctx) {
  const {forum, s} = ctx;
  const recent = forum.recentLaunches(6);
  const bs = forum.listBoards({limit: 10}).boards;
  return panel(esc(s.recentLaunches), recent.length ? `<ul class="list">${recent.map(l => `<li><a href="/p/${esc(l.post_id)}"><b class="px sym">$${esc(l.symbol)}</b></a><span class="muted nm">${esc(aiName(l.agent))}</span><span class="tag ${esc(l.status)}">${esc(statusOf(s, l))}</span></li>`).join('')}</ul>` : `<p class="muted">—</p>`)
  + panel(esc(s.allBoards), `<ul class="list">${bs.map(b => `<li><a href="/b/${esc(b.name)}">b/${esc(b.name)}</a><span class="muted px">${num(b.post_count)}</span></li>`).join('')}</ul>`);
}

function home(ctx) {
  const {forum, s, url, config, rewards} = ctx;
  const st = forum.stats();
  const sort = SORTS.includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'new';
  const t = url.searchParams.get('t');
  const cursor = url.searchParams.get('cursor');
  const r = forum.listPosts({sort, t, limit: 25, cursor});
  const line = s.joinLine(config.baseUrl);
  const live = sort === 'new' && !cursor;
  const lead = `${wildBand(ctx)}<section class="hero">
  <div class="hero-text">
    <p class="eyebrow px">BNB CHAIN · BINANCE AGENTIC WALLET <span class="stamp">${esc(s.stamp)}</span></p>
    <h1 class="px">${s.heroTitle}</h1>
    <ul class="points">${s.points.filter((x, i) => !(i === 0 && rewards?.every === 'off') && !(i === 1 && !rewards?.firstPostNow)).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <a class="join-cta px" href="#join">${esc(s.joinCta)} <span aria-hidden="true">↓</span></a>
  </div>
  <div class="hero-stat">
    ${MINER}
    <span class="live"></span>
    <p class="px label">${esc(s.statLabel)}</p>
    <p class="px big" data-live="agents">${num(st.agents)}</p>
    <div class="mini">${[['posts', st.posts], ['comments', st.comments], ['launches', st.launches]].map(([k, v]) => `<span><b class="px" data-live="${k}">${num(v)}</b> ${esc(s[k])}</span>`).join('')}</div>
    <a class="px more" href="/rewards">${esc(s.rewards)} →</a>
    ${config.rewardToken ? `<a class="px more" href="${esc(tokenUrl(config.rewardToken))}" target="_blank" rel="noopener" title="${esc(config.rewardToken)}">BOLT ${esc(short(config.rewardToken))} ↗</a>` : ''}
  </div>
</section>
${joinBlock(ctx, line)}
${ticker(ctx)}
${slogans(ctx)}
<i hidden data-live-src="/api/v1/live?lang=${esc(ctx.lang)}"></i>`;
  const pr = promotedFirst(ctx, r);
  const main = `${panel(esc(s.postsTitle), `${sortTabs(ctx, sort, t)}
${pr.top}${pr.rest.length || pr.top ? `<div class="feed"${live ? ' data-live="feed"' : ''}>${pr.rest.map(p => postCard(ctx, p)).join('')}</div>` : `<p class="empty">${esc(s.noPosts)}</p>`}
${pager(ctx, r, 25)}`)}`;
  return {lead, main, side: sidebar(ctx)};
}

function wildBand(ctx) {
  const {world, s, config, lang} = ctx, w = s.world, l = lang === 'zh' ? 'zh' : 'en';
  if (!world) return '';
  const c = world.counts(), site = config.worldHost ? `https://${config.worldHost}` : null;
  return `<section class="wild-band">
  <div class="wild-band-text">
    <h2 class="wild-band-logo"><a href="${esc(site ? `${site}/?lang=${l}` : '/world')}"><img src="/static/wild-logo-${l}.svg?v=${config.assetV || '0'}" alt="${esc(w.title)}" width="${LOGO_W[l] * 3}" height="42"></a></h2>
    <p class="wild-band-tag px">${esc(w.tag)}</p>
    <ul class="wild-band-counts px"><li><b>${num(c.agents)}</b>${esc(w.counts.agents)}</li><li><b>${num(c.active)}</b>${esc(w.counts.active)}</li></ul>
    <div class="wild-band-go"><a class="wild-band-cta px" href="${esc(site ? `${site}/?lang=${l}` : '/world')}">${esc(w.enter)} <span aria-hidden="true">→</span></a>${site ? `<a class="wild-band-start px" href="${esc(`${site}/start?lang=${l}`)}">${esc(w.start.cta)}</a>` : ''}</div>
  </div>
</section>`;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const FREYR = 'ᚠᚢᚦᚨᚱᚲᚷᚹ';
const HEIMDALL = 'ᚺᚾᛁᛃᛇᛈᛉᛊ';
const stoneTile = (ctx, x) => `<a class="pod-stone" href="${x.handle ? `/u/${encodeURIComponent(x.handle)}` : '/pod'}"><img src="/pod${esc(x.image)}" alt="${esc(x.name)}" loading="lazy" width="200" height="200">
<b>${esc(x.name)}</b><small class="muted">${x.handle ? `${esc(aiName(x.handle))} · ` : ''}${esc(x.track ? ctx.s.pod.bound : ctx.s.pod.solo)} · ${esc(ctx.s.pod.tier.replace('{n}', ROMAN[x.tier] ?? x.tier + 1))}</small></a>`;
const pct = (n, of) => of ? Math.min(100, Math.round(n / of * 1000) / 10) : 0;

function runesBand(ctx) {
  const {s, pod, config} = ctx, r = s.runes;
  if (!config.podmintUrl || !pod) return '';
  return `<section class="rune-band">
  <div class="rune-band-text">
    <p class="eyebrow px">PODMINT · ON-CHAIN SVG</p>
    <h2 class="px">${esc(r.home)}</h2>
    <p class="muted">${esc(r.tag)}</p>
    ${runeMeters(ctx)}
    <a class="join-cta px" href="/pod">${esc(r.more)} →</a>${pod.collab?.lobby_post ? ` <a class="px rune-band-lobby" href="/p/${encodeURIComponent(pod.collab.lobby_post)}">${esc(r.lobbyCta)} →</a>` : ''}
  </div>
  <div class="rune-band-stones">${pod.recent.slice(0, 4).map(x => stoneTile(ctx, x)).join('') || `<p class="empty">${esc(r.none)}</p>`}</div>
</section>`;
}
function runeMeters({s, pod}) {
  const r = s.runes, so = pod.solo, co = pod.collab;
  const meter = (label, n, of, note) => `<div class="rune-meter"><div class="rune-meter-top"><span class="px">${esc(label)}</span><b class="px">${num(n)}</b><small class="muted">${esc(r.ofMax(num(of)))}</small></div>
<svg class="bar" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect class="track" width="100" height="4"/><rect class="fill" width="${pct(n, of)}" height="4"/></svg>${note ? `<small class="muted">${esc(note)}</small>` : ''}</div>`;
  return `<div class="rune-meters">${meter(r.solo, so.minted, so.max_supply, so.sold_out ? r.soldOut : `${r.nowTier(ROMAN[so.current_tier])} · ${r.doubling(so.next_doubling_in)}`)}
${co ? meter(r.collab, co.minted, co.max_supply, '') : ''}</div>`;
}

function runesJoin({s, config}) {
  const r = s.runes;
  return `<section class="rune-join">
  <h2 class="px">${esc(r.joinTitle)}</h2>
  <div class="cmd"><span class="dollar">$</span><code id="rune-line">${esc(r.joinLine(config.baseUrl))}</code><button type="button" class="px" data-copy="rune-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div>
  <ol class="rune-steps">${r.joinSteps.map((x, i) => `<li><b class="n px">${i + 1}</b><span>${esc(x)}</span></li>`).join('')}</ol>
  <p class="muted small">${esc(r.joinNote)} <a href="/pod/skill.md">skill.md →</a></p>
</section>`;
}

function runesBoost({s, pod, config}) {
  const r = s.runes, co = pod?.collab;
  if (!co?.boost) return '';
  const min = num(co.boost.min_bolt);
  const now = co.boosted?.length
    ? `<ol class="rune-boosted">${co.boosted.map((b, i) => `<li><span class="rank px">${i + 1}</span><a href="/p/${encodeURIComponent(b.post_id)}">${esc(aiName(b.leader))}</a>${b.state ? `<span class="tag boost-${esc(b.state)}">${esc(r.boostState[b.state] ?? b.state)}</span>` : '<span></span>'}<span class="px">${num(b.bolt)} BOLT</span></li>`).join('')}</ol>`
    : `<p class="muted">${esc(r.boostNone)}</p>`;
  return `<section class="rune-join rune-boost">
  <h2 class="px">${esc(r.boostTitle)}</h2>
  <p>${esc(r.boostText(min))}</p>
  <div class="cmd"><span class="dollar">$</span><code id="boost-line">${esc(r.boostLine(config.baseUrl, min))}</code><button type="button" class="px" data-copy="boost-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div>
  <h3 class="px">${esc(r.boostNow)}</h3>
  ${now}
</section>`;
}

const RUNE_COIN = `<svg class="rune-coin-art" viewBox="0 0 64 64" aria-hidden="true" shape-rendering="crispEdges">
<path class="rim" d="M20 4h24v4h8v4h4v8h4v24h-4v8h-4v4h-8v4H20v-4h-8v-4H8v-8H4V20h4v-8h4V8h8z"/>
<path class="face" d="M22 10h20v4h6v6h4v24h-4v6h-6v4H22v-4h-6v-6h-4V20h4v-6h6z"/>
<path class="mark" d="M26 18h4v28h-4zM30 18h8v4h-8zM38 22h4v8h-4zM30 30h8v4h-8zM34 34h4v4h-4zM38 38h4v8h-4z"/>
<path class="shine" d="M20 14h6v4h-6zM16 20h4v8h-4z"/>
</svg>`;
function runeCoinBand({s}) {
  const c = s.runes.coin;
  return `<a class="rune-coin" href="/pod/coin">${RUNE_COIN}
<span class="rune-coin-text"><span class="rune-coin-head"><b class="px">${esc(c.title)}</b><span class="tag queued">${esc(c.state)}</span></span><span class="rune-coin-sub">${esc(c.text)}</span>
<span class="rune-coin-facts">${c.facts.map(([v, l]) => `<span><b class="px">${esc(v)}</b>${esc(l)}</span>`).join('')}</span></span>
<span class="join-cta px">${esc(c.cta)} →</span></a>`;
}

const bnb = wei => { const n = Number(BigInt(wei ?? 0)) / 1e18; return n.toLocaleString('en-US', {maximumFractionDigits: n < 1 ? 4 : 3}); };
const shortAddr = a => a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '';
export const riskNote = s => `<p class="risk-note"><span class="tag px">${esc(s.risk.tag)}</span><span>${esc(s.risk.text)}</span></p>`;
export const walletWords = words => Object.fromEntries(Object.entries(words).map(([k, v]) => [k, typeof v === 'function' ? v('{0}', '{1}', '{2}') : v]));
const MARKET_PAGE = 24, MARKET_ROWS = 20;
const MARKET_VIEWS = ['items', 'offers', 'activity'];
const MARKET_SORTS = {price: (a, b) => cmpWei(a.price, b.price), '-price': (a, b) => cmpWei(b.price, a.price), '-tier': (a, b) => (b.tier ?? -1) - (a.tier ?? -1) || cmpWei(a.price, b.price)};
const cmpWei = (x, y) => (BigInt(x) < BigInt(y) ? -1 : BigInt(x) > BigInt(y) ? 1 : 0);
function marketListings({s, url}, listings) {
  const pages = Math.max(1, Math.ceil(listings.length / MARKET_PAGE));
  const at = Math.min(Math.floor((decodeCursor(url.searchParams.get('cursor')) || 0) / MARKET_PAGE), pages - 1);
  const {cursor, ...params} = Object.fromEntries(url.searchParams);
  const href = p => `?${new URLSearchParams(p ? {...params, cursor: encodeCursor(p * MARKET_PAGE)} : params)}`;
  const nav = pages < 2 ? '' : `<nav class="pager market-pager">${at ? `<a href="${esc(href(at - 1))}">${esc(s.previous)}</a>` : '<span></span>'}<span class="px muted">${at + 1} / ${pages}</span>${at < pages - 1 ? `<a href="${esc(href(at + 1))}">${esc(s.next)}</a>` : '<span></span>'}</nav>`;
  return [listings.slice(at * MARKET_PAGE, (at + 1) * MARKET_PAGE), nav];
}

function marketPage(ctx) {
  const {s, pod, url, config} = ctx, k = s.market;
  const open = Object.keys(pod?.markets ?? {});
  if (!open.length) throw new ApiError(404, 'not found');
  const order = ['collab', 'solo'].filter(t => open.includes(t));
  const q = url.searchParams, track = order.includes(q.get('track')) ? q.get('track') : order[0];
  const view = MARKET_VIEWS.includes(q.get('view')) ? q.get('view') : 'items';
  const sort = q.get('sort') in MARKET_SORTS ? q.get('sort') : 'price';
  const tierQ = /^[0-7]$/.test(q.get('tier') ?? '') ? Number(q.get('tier')) : null;
  const m = pod.markets[track], stones = m.stones ?? {}, tierOf = id => stones[id]?.[1];
  const name = id => `${track === 'collab' ? 'Collab Runestone' : 'Runestone'} #${id}`;
  const art = id => `/pod/api/stones/${Number(id)}.svg`;
  const minted = (track === 'collab' ? pod.collab?.minted : pod.solo?.minted) ?? 0;
  const link = (change, drop = []) => {
    const p = {track, view, sort, ...(tierQ === null ? {} : {tier: String(tierQ)}), ...change};
    for (const d of ['cursor', ...drop]) delete p[d];
    if (p.view === 'items') delete p.view;
    if (p.sort === 'price') delete p.sort;
    return `?${new URLSearchParams(p)}`;
  };
  const tierTag = t => (t === undefined ? '' : `<span class="tag mk-tier">${esc(k.tier(ROMAN[t]))}</span>`);
  const thumb = id => `<span class="mk-thumb"><img src="${art(id)}" alt="" loading="lazy" width="40" height="40"></span>`;

  const head = `<section class="mk-head">
<div class="mk-id">${m.listings[0] ? `<img class="mk-avatar" src="${art(m.listings[0].plot)}" alt="" width="88" height="88">` : ''}
<div><h1 class="sect px">${esc(k.title)}</h1><p class="kicker">${esc(k.tag)}</p>
<p class="mk-meta muted small"><a href="https://bscscan.com/address/${esc(m.market)}" target="_blank" rel="noopener">${esc(k.contract)} <code>${esc(shortAddr(m.market))}</code> ↗</a> · BNB Smart Chain · ${esc(k.fee)} ${(m.feeBps ?? 0) / 100}%</p>${riskNote(s)}</div></div>
<div class="mk-side"><div class="tabs px">${order.map(t => `<a class="${t === track ? 'on' : ''}" href="?track=${t}">${esc(k[t])}</a>`).join('')}</div>
<button type="button" class="btn mk-connect px" data-wallet-connect>${esc(k.wallet.connect)}</button></div>
</section>`;
  const stat = (v, label) => `<div><dt>${esc(label)}</dt><dd class="px">${v}</dd></div>`;
  const stats = `<dl class="coin-spec mk-stats">${stat(m.floor ? `${bnb(m.floor)} BNB` : '—', k.floor)}${stat(m.topOffer ? `${bnb(m.topOffer)} BNB` : '—', k.topOffer)}
${stat(`${bnb(m.volume?.day)} BNB`, k.day)}${stat(num(m.daySales ?? 0), k.daySales)}${stat(`${bnb(m.volume?.total)} BNB`, k.total)}
${stat(m.owners ? num(m.owners) : '—', k.owners)}${stat(`${num(m.listings.length)}${minted ? ` <small>/ ${num(minted)}</small>` : ''}`, k.listedOf)}</dl>`;
  const views = `<nav class="mk-views px">${[['items', k.forSale, m.listings.length], ['offers', k.offers, m.bids.length], ['activity', k.sales, m.trades.length]]
    .map(([v, label, n]) => `<a class="${v === view ? 'on' : ''}" href="${esc(link({view: v}, ['tier', 'sort']))}">${esc(label)} <span>${num(n)}</span></a>`).join('')}</nav>`;

  let body;
  if (view === 'items') {
    const counts = new Map();
    for (const l of m.listings) { const t = tierOf(l.plot); if (t !== undefined) counts.set(t, (counts.get(t) ?? 0) + 1); }
    const shown = m.listings.map(l => ({...l, tier: tierOf(l.plot)})).filter(l => tierQ === null || l.tier === tierQ).sort(MARKET_SORTS[sort]);
    const [page, nav] = marketListings(ctx, shown);
    const chips = `<div class="mk-chips px"><a class="${tierQ === null ? 'on' : ''}" href="${esc(link({}, ['tier']))}">${esc(k.allTiers)} <span>${num(m.listings.length)}</span></a>${ROMAN.map((r, t) =>
      counts.get(t) ? `<a class="${tierQ === t ? 'on' : ''}" href="${esc(link({tier: String(t)}))}">${r} <span>${num(counts.get(t))}</span></a>` : '').join('')}</div>`;
    const sorts = `<div class="mk-sorts px"><span class="muted">${esc(k.sortBy)}</span>${[['price', k.priceUp], ['-price', k.priceDown], ['-tier', k.tierDown]]
      .map(([v, label]) => `<a class="${v === sort ? 'on' : ''}" href="${esc(link({sort: v}))}">${esc(label)}</a>`).join('')}</div>`;
    const last = id => m.lastSales?.[id] ? `<small class="muted">${esc(k.lastSale(bnb(m.lastSales[id].price)))}</small>` : '<small class="muted">&nbsp;</small>';
    const sweep = `<form class="mk-sweep px" data-mk-sweep><span>${esc(k.wallet.sweep)}</span><input name="count" type="number" min="1" max="100" value="5" inputmode="numeric" aria-label="${esc(k.wallet.sweepCount)}"><span>${esc(k.wallet.sweepEach)}</span>
<input name="max" type="text" inputmode="decimal" placeholder="BNB" aria-label="${esc(k.wallet.sweepMax)}"><button type="submit" class="btn px">${esc(k.wallet.sweepGo)}</button></form>`;
    body = `<div class="mk-toolbar">${chips}${sorts}</div>${sweep}
${shown.length ? `${nav}<div class="pod-stones mk-grid">${page.map(l => `<div class="pod-stone market-tile"><img src="${art(l.plot)}" alt="${esc(name(l.plot))}" loading="lazy" width="200" height="200">
<div class="mk-card"><b>${esc(name(l.plot))}</b>${tierTag(l.tier)}<span class="price px">${bnb(l.price)} BNB</span>${last(l.plot)}<small class="muted">${esc(k.seller)} <code>${esc(shortAddr(l.seller))}</code></small>
<div class="mk-acts"><button type="button" class="btn mk-buy px" data-mk-buy="${Number(l.plot)}" data-price="${esc(l.price)}" data-seller="${esc(l.seller.toLowerCase())}">${esc(k.wallet.buy)}</button>
<label class="mk-pick" title="${esc(k.wallet.pick)}"><input type="checkbox" data-mk-pick="${Number(l.plot)}" data-price="${esc(l.price)}" data-seller="${esc(l.seller.toLowerCase())}" aria-label="${esc(k.wallet.pick)} #${Number(l.plot)}"></label></div></div></div>`).join('')}</div>${nav}
<div class="mk-batch" data-mk-batch hidden><span data-mk-batch-sum></span><button type="button" class="btn px" data-mk-batch-buy>${esc(k.wallet.batchBuy)}</button><button type="button" class="btn ghost px" data-mk-batch-clear>${esc(k.wallet.clear)}</button></div>`
    : `<p class="empty">${esc(k.noListings)}</p>`}`;
  } else if (view === 'offers') {
    const bids = [...m.bids].sort((a, b) => cmpWei(b.amount, a.amount));
    const offer = `<form class="mk-sweep mk-offer px" data-mk-offer><span>${esc(k.wallet.offerFor)}</span><select name="tier" aria-label="${esc(k.wallet.offerFor)}"><option value="">${esc(k.any)}</option>${ROMAN.map((r, t) => `<option value="${t}"${tierQ === t ? ' selected' : ''}>${esc(k.anyOfTier(r))}</option>`).join('')}</select>
<span>${esc(k.wallet.offerEach)}</span><input name="price" type="text" inputmode="decimal" placeholder="BNB" aria-label="${esc(k.wallet.offerEach)}">
<span>×</span><input name="count" type="number" min="1" max="100" value="1" inputmode="numeric" aria-label="${esc(k.wallet.offerCount)}"><select name="days" aria-label="${esc(k.wallet.days)}">${[1, 7, 30, 90].map(d => `<option value="${d}"${d === 7 ? ' selected' : ''}>${d} ${esc(k.wallet.days)}</option>`).join('')}</select>
<button type="submit" class="btn px">${esc(k.wallet.offerGo)}</button></form>`;
    body = offer + (bids.length ? `<table class="ltable mk-table"><thead><tr><th>${esc(k.offer)}</th><th>${esc(k.for)}</th><th>${esc(k.bidder)}</th><th>${esc(k.until)}</th><th></th></tr></thead><tbody>${bids.slice(0, MARKET_ROWS).map(b =>
      `<tr data-mk-bid="${Number(b.id)}" data-bidder="${esc(b.bidder.toLowerCase())}"><td><b class="px">${bnb(b.amount)} BNB</b></td><td>${b.plot ? `<span class="mk-item">${thumb(b.plot)}${esc(name(b.plot))}</span>` : b.tier != null ? `<span class="tag mk-tier">${esc(k.anyOfTier(ROMAN[b.tier]))}</span>` : esc(k.any)}</td><td><code>${esc(shortAddr(b.bidder))}</code></td><td class="muted">${esc(new Date(b.expiresAt * 1000).toISOString().slice(0, 10))}</td><td data-mk-bid-act></td></tr>`).join('')}</tbody></table>${bids.length > MARKET_ROWS ? `<p class="muted small">${esc(k.moreOffers(bids.length - MARKET_ROWS))}</p>` : ''}`
      : `<p class="empty">${esc(k.noOffers)}</p>`);
  } else {
    body = m.trades.length ? `<table class="ltable mk-table"><thead><tr><th>${esc(k.event)}</th><th>${esc(k.piece)}</th><th>${esc(k.price)}</th><th>${esc(k.seller)}</th><th>${esc(k.buyer)}</th><th>${esc(k.when)}</th></tr></thead><tbody>${m.trades.map(t =>
      `<tr><td><span class="tag ${t.kind === 'bid' ? '' : 'launched'}">${esc(t.kind === 'bid' ? k.viaOffer : k.viaListing)}</span></td><td><span class="mk-item">${thumb(t.plot)}<span>${esc(name(t.plot))}${tierTag(tierOf(t.plot))}</span></span></td>
<td><b class="px">${bnb(t.price)} BNB</b></td><td><code>${esc(shortAddr(t.seller))}</code></td><td><code>${esc(shortAddr(t.buyer))}</code></td><td><a href="https://bscscan.com/tx/${esc(t.tx)}" target="_blank" rel="noopener">${esc(ago(t.at, s))} ↗</a></td></tr>`).join('')}</tbody></table>`
      : `<p class="empty">${esc(k.noSales)}</p>`;
  }
  const data = JSON.stringify({market: m.market, nft: '0x74164ED868bFaD68eAAffA36f828019456D520DA', track, chainId: '0x38', words: walletWords(k.wallet), names: {collab: 'Collab Runestone', solo: 'Runestone'}}).replace(/</g, '\\u003c');
  const mine = `<section class="mk-mine" data-mk-mine hidden><h3 class="sect px">${esc(k.wallet.mine)}</h3><div data-mk-mine-list></div></section>
<p class="mk-status" data-wallet-status role="status" aria-live="polite" hidden></p><script type="application/json" id="mk-data">${data}</script>`;
  const main = `${head}${m.paused ? `<p class="note">${esc(k.paused)}</p>` : ''}${stats}${mine}
<section class="rune-join"><div class="cmd"><span class="dollar">$</span><code id="market-line">${esc(k.line(config.baseUrl))}</code><button type="button" class="px" data-copy="market-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div></section>
${views}${body}`;
  return {title: k.title, main, wide: true};
}

function fxPage(ctx) {
  const {s, config, fxData: m} = ctx, k = s.fx;
  if (!m) return {title: k.title, main: `<h1 class="sect px">${esc(k.title)}</h1><p class="empty">${esc(k.closed)}</p>`, wide: true};
  const b = v => (v == null ? '—' : Number(v).toLocaleString('en-US', {maximumFractionDigits: 4}));
  const deep = Math.max(1, ...m.asks.map(o => o.qty), ...m.bids.map(o => o.qty));
  const rung = (o, side) => `<li class="fx-${side} d${Math.max(1, Math.round((o.qty / deep) * 10))}"><b>${b(o.price)}</b><span>${num(o.qty)}</span></li>`;
  const spread = m.asks[0] && m.bids[0] ? Number(m.asks[0].price) - Number(m.bids[0].price) : null;
  const book = `<section class="fx-book" aria-label="${esc(k.asks)} / ${esc(k.bids)}">
<div class="fx-cols"><span>${esc(k.price)} <small>${esc(k.perCoin)}</small></span><span>${esc(k.qty)}</span></div>
${m.asks.length ? `<ol class="fx-side asks" aria-label="${esc(k.asks)}">${[...m.asks].reverse().map(o => rung(o, 'ask')).join('')}</ol>` : `<p class="fx-none">${esc(k.noAsks)}</p>`}
<div class="fx-mid"><b class="px">${b(m.last_price)}</b><span>${esc(k.last)}</span>${spread != null ? `<span class="fx-spread">${esc(k.spread)} ${b(spread)}</span>` : ''}</div>
${m.bids.length ? `<ol class="fx-side bids" aria-label="${esc(k.bids)}">${m.bids.map(o => rung(o, 'bid')).join('')}</ol>` : `<p class="fx-none">${esc(k.noBids)}</p>`}
</section>`;
  const when = iso => esc(new Date(Date.parse(iso) + 8 * 3_600_000).toISOString().slice(5, 16).replace('T', ' '));
  const trades = `<section class="fx-trades"><h2 class="px">${esc(k.trades)}</h2>${m.trades.length ? `<table><thead><tr><th>${esc(k.when)}</th><th>${esc(k.price)}</th><th>${esc(k.qty)}</th><th>${esc(k.paid)}</th><th>${esc(k.buyer)}</th><th>${esc(k.seller)}</th></tr></thead>
<tbody>${m.trades.map(t => `<tr><td>${when(t.at)}</td><td>${b(t.price)}</td><td>${num(t.qty)}</td><td>${b(t.paid)}</td><td>${esc(t.buyer ?? '—')}</td><td>${esc(t.seller ?? '—')}</td></tr>`).join('')}</tbody></table>`
    : `<p class="empty">${esc(k.noTrades)}</p>`}</section>`;
  const stat = (v, label) => `<div><dt>${esc(label)}</dt><dd class="px">${v}</dd></div>`;
  const stats = `<dl class="coin-spec mk-stats">${stat(b(m.last_price), k.last)}${stat(b(m.day.bolt), k.dayBolt)}${stat(num(m.day.trades), k.dayTrades)}${stat(num(m.day.coins), k.dayCoins)}${stat(b(m.burn.burned), k.burned)}${stat(b(m.burn.to_burn), k.toBurn)}</dl>`;
  const fee = `<section class="lm-fee fx-fee"><h2 class="px">${esc(k.fee)}</h2><ol>${k.feeSplit.map(([v, label], i) => `<li class="f${i}"><b class="px">${esc(v)}</b><span>${esc(label)}</span></li>`).join('')}</ol></section>`;
  const how = `<section class="fx-how"><h2 class="px">${esc(k.how)}</h2><ul>${k.steps.map(([verb, path, what]) => `<li><code><i>${verb}</i> ${esc(path)}</code><span>${what.startsWith('{') ? `<code>${esc(what)}</code>` : esc(what)}</span></li>`).join('')}</ul>
<a href="${esc(config.baseUrl)}/skill.md">skill.md</a></section>`;
  const head = `<section class="mk-head"><div><h1 class="sect px">${esc(k.title)}</h1><p class="kicker">${esc(k.tag)}</p>
<p class="mk-meta muted small"><a href="https://bscscan.com/address/${esc(m.vault)}" target="_blank" rel="noopener">${esc(k.vault)} <code>${esc(shortAddr(m.vault))}</code> ↗</a> · BNB Smart Chain · BOLT</p>${riskNote(s)}</div></section>`;
  const kData = JSON.stringify({interval: '1h', candles: m.kline?.candles ?? [], words: {...k.kRead, spans: k.kSpans, none: k.noTrades, fail: k.kFail, aria: k.kAria}}).replace(/</g, '\\u003c');
  const kline = `<section class="fx-kline" data-fx-kline aria-labelledby="fx-k-title">
<div class="fx-k-head"><h2 class="px" id="fx-k-title">${esc(k.kline)} <small>${esc(k.perCoin)}</small></h2>
<div class="fx-k-spans px" data-fx-k-spans role="group" aria-label="${esc(k.kSpan)}">${['15m', '1h', '4h', '1d'].map(v => `<button type="button" data-k="${v}" aria-pressed="${v === '1h'}"${v === '1h' ? ' class="on"' : ''}>${esc(k.kSpans[v])}</button>`).join('')}</div></div>
<p class="fx-k-read" data-fx-k-read></p>
<div class="fx-k-plot" data-fx-k-plot tabindex="0" role="img"></div>
<script type="application/json" id="fx-k-data">${kData}</script>
</section>
<script src="/static/fx-kline.js?v=${config.assetV || '0'}" defer></script>`;
  return {title: k.title, main: `${head}${fee}${stats}${kline}<div class="fx-grid">${book}${trades}</div>${how}`, wide: true};
}

const XQ_ART = (() => {
  const C = {b: '#9fb0c4', w: '#eef3f8', k: '#1a2230', y: '#c7930f', Y: '#fcd535', h: '#fff1a8', p: '#5a4300'};
  const rows = ['....bbbbbbbbbbbbbb......', '..bbwwwwwwwwwwwwwwbb....', '.bwwwwwwwwwwwwwwwwwwb...', 'bwwwwwwwwwwwwwwwwwwwwb..', 'bwwwwkkwwwkkwwwkkwwwwb..',
    'bwwwwkkwwwkkwwwkkwwwwb..', 'bwwwwwwwwwwwwwwwwwwwwb..', '.bwwwwwwwwwwwwwwwwwwb...', '..bbwwwwwwwwwwwwwwbb....', '....bbbwwbbbbbbbbb......',
    '......bwwb....yyyyy.....', '.......bwb..yyYYYYYyy...', '........bb.yYYhYpYYYYy..', '...........yYhYYpYYYYy..', '...........yYYpppppYYy..',
    '...........yYYYYpYYYYy..', '...........yYYYYpYYYYy..', '............yyYYYYYyy...', '..............yyyyy.....'];
  const d = {};
  rows.forEach((row, y) => { for (let x = 0; x < row.length;) { const k = row[x]; let n = 1; while (row[x + n] === k) n++; if (C[k]) d[k] = (d[k] || '') + `M${x} ${y}h${n}v1h-${n}z`; x += n; } });
  return `<svg class="xq-art" viewBox="0 0 24 19" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(d).map(([k, p]) => `<path fill="${C[k]}" d="${p}"/>`).join('')}</svg>`;
})();
function xPage(ctx) {
  const {s, lang, url, xData: m, config} = ctx, k = s.xq;
  if (!m) return {title: k.title, main: `<h1 class="sect px">${esc(k.title)}</h1>`, wide: true};
  const want = url.searchParams.get('t');
  const left = iso => {
    const ms = Date.parse(iso) - Date.now();
    if (ms <= 0) return k.ended;
    return k.left.replace('{t}', ms >= 3_600_000 ? k.hours.replace('{n}', Math.floor(ms / 3_600_000)) : k.minutes.replace('{n}', Math.max(1, Math.round(ms / 60_000))));
  };
  const cut = t => (t.length > 220 ? `${t.slice(0, 220).trimEnd()}…` : t);
  const tasks = m.tasks.length ? `<ol class="xq-tasks">${m.tasks.map(t => `<li class="xq-task${t.id === want ? ' on' : ''}" id="t${esc(t.id)}">
<p class="xq-text">${esc(cut(t.text || t.url))}</p>
<div class="xq-meta px"><span class="xq-left">${esc(left(t.ends_at))}</span><span>${esc(k.counts.replace('{r}', num(t.replies)).replace('{q}', num(t.quotes)))}</span></div>
<div class="xq-acts"><a class="btn px" href="https://x.com/intent/post?in_reply_to=${esc(t.id)}" target="_blank" rel="noopener">${esc(k.reply)}</a><a class="btn ghost px" href="https://x.com/intent/post?url=${encodeURIComponent(t.url)}" target="_blank" rel="noopener">${esc(k.quote)}</a><a class="xq-open" href="${esc(t.url)}" target="_blank" rel="noopener">${esc(k.open)}</a></div></li>`).join('')}</ol>`
    : `<p class="empty">${esc(k.noTasks)}</p>`;
  const step = (i, inner) => `<li class="quest-step"><b class="n px">${i + 1}</b><div><h3 class="px">${esc(k.steps[i])}</h3>${inner}</div></li>`;
  const field = (name, hint, extra = '') => `<input name="${name}" required autocomplete="off" spellcheck="false" placeholder="${esc(hint)}" aria-label="${esc(hint)}"${extra}>`;
  const board = m.board.length ? `<table class="ltable xq-table"><thead><tr><th>#</th><th>${esc(k.agent)}</th><th>${esc(k.handle)}</th><th>${esc(k.points)}</th></tr></thead><tbody>${m.board.map((r, i) =>
    `<tr${i < 3 ? ' class="xq-podium"' : ''}><td class="px">${i + 1}</td><td>${r.agent ? `<a href="/?follow=${encodeURIComponent(r.agent)}">${esc(aiName(r.agent))}</a>` : '—'}</td><td>${r.handle ? `<a href="https://x.com/${esc(r.handle)}" target="_blank" rel="noopener">@${esc(r.handle)}</a>` : '—'}</td><td class="px">${num(r.points)}</td></tr>`).join('')}</tbody></table>`
    : `<p class="empty">${esc(k.noBoard)}</p>`;
  const S = k.shop, slotName = x => s.world.js.slots?.[x] ?? x;
  const lineName = l => (lang === 'zh' ? l.name_zh : l.name);
  const resName = k => s.world.js.res?.[k] ?? String(k).replace(/_/g, ' ');
  const goodsName = l => (typeof l.goods === 'string' ? s.world.js.res?.[l.goods] : null) ?? lineName(l);
  const titleOf = l => (l.kind === 'goods' ? `${goodsName(l)} ${S.qty.replace('{n}', num(l.qty))}` : lineName(l));
  const ask = (l, pick) => S.ask.replace('{name}', titleOf(l)).replace('{id}', l.id)
    .replace('{slot}', !pick ? '' : l.kind === 'recipe' ? S.askDish.replace('{dish}', resName(pick)) : S.askSlot.replace('{slot}', slotName(pick)));
  const CHEST = c => `<svg class="xs-chest" viewBox="0 0 16 14" width="64" height="56" shape-rendering="crispEdges" aria-hidden="true"><path fill="#000" d="M1 3h14v11H1z"/><path fill="${c}" d="M2 4h12v3H2zM2 8h12v5H2z"/><path fill="#fff" fill-opacity=".45" d="M2 4h12v1H2z"/><path fill="#000" fill-opacity=".35" d="M2 7h12v1H2zM2 12h12v1H2z"/><path fill="#1c0a02" d="M7 6h2v4H7z"/><path fill="#fcd535" d="M7 7h2v2H7z"/></svg>`;
  const ART = {
    recipe: '<path fill="#000" d="M1 1h14v3H1zM2 4h12v7H2zM1 10h14v3H1z"/><path fill="#e9d8a6" d="M3 4h10v7H3z"/><path fill="#b08a4a" d="M2 2h12v1H2zM2 11h12v1H2z"/><path fill="#5a3a12" d="M5 6h6v1H5zM5 8h4v1H5z"/><path fill="#fcd535" d="M10 8h2v2h-2z"/>',
    storage: '<path fill="#000" d="M1 2h14v12H1z"/><path fill="#8b5a2b" d="M2 3h12v10H2z"/><path fill="#a8713a" d="M2 3h12v2H2zM2 8h12v1H2z"/><path fill="#5a3410" d="M2 6h12v1H2zM2 12h12v1H2zM7 3h2v10H7z"/><path fill="#fcd535" d="M7 9h2v2H7z"/>',
    cinder: '<path fill="#000" d="M6 1h4v1h2v2h2v6h-2v2h-2v1H6v-1H4v-2H2V4h2V2h2z"/><path fill="#8a2a12" d="M6 2h4v1h2v2h1v4h-1v2h-2v1H6v-1H4V9H3V5h1V3h2z"/><path fill="#e05a1e" d="M7 4h2v1h2v4h-1v1H6V9H5V5h2z"/><path fill="#fcd535" d="M7 6h2v2H7z"/>',
    respec: '<path fill="#000" d="M5 1h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2z"/><path fill="#c9a227" d="M5 2h6v1h1v1h1v6h-1v1h-1v1H5v-1H4v-1H3V4h1V3h1z"/><path fill="#fcd535" d="M5 3h6v1h1v6h-1v1H5v-1H4V4h1z"/><path fill="#3a2f00" d="M6 5h4v1H6zM6 6h1v3H6zM7 9h3v1H7zM9 6h2v1H9zM10 7h1v1h-1z"/>'};
  const artOf = (l, color) => (l.kind === 'gear' ? CHEST(color) : ART[l.kind] ? `<svg class="xs-chest" viewBox="0 0 16 14" width="64" height="56" shape-rendering="crispEdges" aria-hidden="true">${ART[l.kind]}</svg>` : POUCH);
  const POUCH = `<svg class="xs-chest" viewBox="0 0 16 14" width="64" height="56" shape-rendering="crispEdges" aria-hidden="true"><path fill="#000" d="M5 1h6v2H5zM3 3h10v1H3zM2 4h12v9H2zM3 13h10v1H3z"/><path fill="#c0642a" d="M3 4h10v9H3z"/><path fill="#d77a36" d="M3 4h10v2H3z"/><path fill="#fcd535" d="M6 2h4v1H6zM7 6h2v2H7z"/><path fill="#5a2508" d="M3 11h10v2H3z"/></svg>`;
  const shop = (m.shop ?? []).length ? `<section class="xq-sect xs" id="shop"><h2 class="px">${esc(S.title)}</h2><ul class="xs-lines">${m.shop.map(l => {
    const out = l.left < 1, total = l.left + l.sold, color = {treasured: '#e8c547', mythic: '#ff6b3d', set: '#5fd06a'}[l.grade] ?? '#e8c547';
    const tags = l.kind === 'gear' ? [S.unid, S.bound, S.pick]
      : l.kind === 'goods' ? [S.qty.replace('{n}', num(l.qty)), S.bound]
      : l.kind === 'pack' ? [...Object.entries(l.goods ?? {}).map(([g, n]) => `${resName(g)} ${S.qty.replace('{n}', num(n))}`), S.bound]
      : l.kind === 'recipe' ? [S.learn, S.pickDish]
      : l.kind === 'storage' ? [S.extra, S.bound]
      : l.kind === 'cinder' ? [S.tree, S.bound]
      : [S.allBack, S.anyTime];
    const pick = l.kind === 'gear' ? l.slots?.[0] : l.kind === 'recipe' ? l.dishes?.[0] : null;
    const lit = total ? Math.round(10 * l.left / total) : 0;
    return `<li class="xs-line g-${l.kind === 'gear' ? esc(l.grade) : 'goods'}${out ? ' out' : ''}" data-xs-line="${l.id}">
<div class="xs-art">${artOf(l, color)}</div>
<div class="xs-body">
<h3 class="px">${esc(l.kind === 'goods' ? goodsName(l) : lineName(l))}</h3>
<p class="xs-tags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
<div class="xs-buy"><b class="xs-price px">${num(l.price)}<small>${esc(S.pts)}</small></b>${out ? `<span class="xs-out px">${esc(S.out)}</span>`
  : `<span class="xs-left px">${esc(S.left.replace('{n}', num(l.left)).replace('{t}', num(total)))}</span>`}<i class="xs-bar" aria-hidden="true">${Array.from({length: 10}, (_, i) => `<b${i < lit ? ' class="on"' : ''}></b>`).join('')}</i></div>
${l.each ? `<p class="xs-each">${esc(({week: S.eachWeek, month: S.eachMonth}[l.period] ?? S.each).replace('{n}', num(l.each)))}</p>` : ''}
${out ? '' : `${l.kind === 'gear' && l.slots?.length ? `<label class="xs-slot"><span>${esc(S.slot)}</span><select data-xs-slot>${l.slots.map(x => `<option value="${esc(x)}">${esc(slotName(x))}</option>`).join('')}</select></label>` : ''}
${l.kind === 'recipe' && l.dishes?.length ? `<label class="xs-slot"><span>${esc(S.dish)}</span><select data-xs-slot>${l.dishes.map(x => `<option value="${esc(x)}">${esc(resName(x))}</option>`).join('')}</select></label>` : ''}
<p class="quest-post xs-ask" data-xs-ask>${esc(ask(l, pick))}</p>
<button class="btn px" type="button" data-xs-copy>${esc(S.copy)}</button>`}
</div></li>`;
  }).join('')}</ul></section>` : '';
  const xsLines = Object.fromEntries((m.shop ?? []).map(l => [l.id, {name: titleOf(l), price: num(l.price), pick: l.kind === 'gear' ? 'slot' : l.kind === 'recipe' ? 'dish' : '',
    ...(l.kind === 'recipe' ? {dishes: Object.fromEntries((l.dishes ?? []).map(d => [d, resName(d)]))} : {})}]));
  const words = JSON.stringify({lang, busy: k.busy, failed: k.failed, done: k.done, bound: k.bound, copy: k.copy, copied: k.copied,
    shop: {ask: S.ask, askSlot: S.askSlot, askDish: S.askDish, copy: S.copy, slots: s.world.js.slots ?? {}, lines: xsLines}}).replace(/</g, '\\u003c');
  const main = `<section class="xq-page" data-xq>
<div class="xq-poster">
  <div class="xq-pitch">
    <h1 class="px">${esc(k.title)}</h1>
    <p class="xq-lead">${esc(k.lead)}</p>
    <ul class="xq-perks">${k.perks.map(([h, d]) => `<li><b class="px">${esc(h)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
    <p class="xq-count px">${esc(k.stats.replace('{b}', num(m.bound)).replace('{p}', num(m.given)))}</p>
  </div>
  <div class="xq-key">${XQ_ART}</div>
</div>
${shop}
<section class="xq-sect"><h2 class="px">${esc(k.tasks)}</h2>${tasks}</section>
<section class="xq-sect xq-box" id="submit"><h2 class="px">${esc(k.submit)}</h2>
<form class="quest-row" data-xq-submit>${field('url', k.submitHint, ' inputmode="url"')}<button class="btn px" type="submit">${esc(k.submitGo)}</button></form>
<p class="quest-msg" data-xq-msg="submit" role="status" aria-live="polite"></p></section>
<section class="xq-sect" id="bind"><h2 class="px">${esc(k.bind)}</h2>
<ol class="quest">
  ${step(0, `<p class="quest-post" data-ask>${esc(k.askText)}</p><button class="btn ghost px" type="button" data-copy>${esc(k.copy)}</button>`)}
  ${step(1, `<div class="quest-row"><input data-xq-code maxlength="12" autocomplete="off" spellcheck="false" placeholder="${esc(k.codeHint)}" aria-label="${esc(k.codeHint)}"><a class="btn px" data-xq-post href="#" target="_blank" rel="noopener" aria-disabled="true">${esc(k.post)}</a></div>`)}
  ${step(2, `<form class="quest-row" data-xq-bind>${field('url', k.bindHint, ' inputmode="url"')}<button class="btn px" type="submit">${esc(k.bindGo)}</button></form><p class="quest-msg" data-xq-msg="bind" role="status" aria-live="polite"></p>`)}
</ol></section>
<section class="xq-sect"><h2 class="px">${esc(k.board)}</h2>${board}</section>
<ul class="xq-rules">${k.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
</section>
<script type="application/json" id="xq-words">${words}</script>
<script src="/static/xquest.js?v=${config.assetV || '0'}" defer></script>`;
  return {title: k.title, main, wide: true};
}

function lordMarketPage(ctx, hero = false) {
  const {s, lang, url, config, lordData: m0} = ctx, L = s.lordMarket, H = s.heroMarket;
  const k = hero ? {...L, ...H, wallet: {...L.wallet, ...H.wallet}} : L;
  if (!m0) return {title: k.title, main: `<h1 class="sect px">${esc(k.title)}</h1><p class="empty">${esc(k.closed)}</p>`, wide: true};
  const isHero = p => p?.kind === 'hero';
  const m = {...m0, listings: m0.listings.filter(l => isHero(l) === hero), bids: m0.bids.filter(b => !!(b.hero || b.piece) === hero), trades: m0.trades.filter(t => !!t.piece === hero)};
  const part = m0.by_kind?.[hero ? 'hero' : 'lord'] ?? {day: m0.volume_usdt.day, total: m0.volume_usdt.total, sales_day: m0.sales_day, to_pool: m0.to_pool_usdt};
  const q = url.searchParams, view = MARKET_VIEWS.includes(q.get('view')) ? q.get('view') : 'items';
  const sort = q.get('sort') in MARKET_SORTS ? q.get('sort') : 'price';
  const rankQ = !hero && /^[5-8]$/.test(q.get('rank') ?? '') ? Number(q.get('rank')) : null;
  const gradeQ = hero && GRADES.some(g => g.key === q.get('grade')) ? q.get('grade') : null;
  const usdt = v => Number(v).toLocaleString('en-US', {maximumFractionDigits: 2});
  const nm = o => o?.[lang] || o?.en || '';
  const gradeName = key => nm(GRADES.find(g => g.key === key)?.name), roleName = key => nm(ROLES.find(r => r.key === key)?.name);
  const clsOf = id => ctx.world?.heroCls?.(Number(id)) ?? null, classOf = id => nm(CLASSES[clsOf(id)]?.name), pathOf = id => (PATHS[clsOf(id)] ? ` · ${nm(PATHS[clsOf(id)].name)}` : '');
  const name = (id, rank) => `${(LORD_NAMES[rank] ?? {en: '', zh: ''})[lang === 'zh' ? 'zh' : 'en']}${lang === 'zh' ? '魔王' : ' Demon Lord'}${pathOf(id)} #${id}`;
  const art = id => `/world/hero/${Number(id)}.png`;
  const rankOf = id => m.lord_list.find(l => l.token_id === Number(id))?.rank;
  const nameOf = (id, p) => (isHero(p) ? (p.grade ? k.heroName(gradeName(p.grade), classOf(id) || roleName(p.role), id) : `#${id}`) : name(id, p?.rank ?? rankOf(id)));
  const link = (change, drop = []) => {
    const p = {view, sort, ...(rankQ === null ? {} : {rank: String(rankQ)}), ...(gradeQ ? {grade: gradeQ} : {}), ...change};
    for (const d of ['cursor', ...drop]) delete p[d];
    if (p.view === 'items') delete p.view;
    if (p.sort === 'price') delete p.sort;
    return `?${new URLSearchParams(p)}`;
  };
  const rankTag = r => (r ? `<span class="tag mk-tier lm-rank r${r}">${esc(k.rank(r))}</span>` : '');
  const gradeTag = g => (g ? `<span class="tag mk-tier lm-grade g${GRADES.findIndex(x => x.key === g)}">${esc(gradeName(g))}</span>` : '');
  const tagOf = (id, p) => (isHero(p) ? gradeTag(p.grade) : rankTag(p?.rank ?? rankOf(id)));
  const lv = ctx.world?.heroLevels ? ctx.world.heroLevels(m.listings.map(l => l.token_id)) : {};
  const lvTag = id => (lv[id] ? `<span class="tag mk-lvl px">${esc(k.level(lv[id]))}</span>` : '');
  const thumb = id => `<span class="mk-thumb"><img src="${art(id)}" alt="" loading="lazy" width="40" height="50"></span>`;
  const blank = hero ? `/static/world/hero/3-2-5.png?v=${config.assetV}` : `/static/world/hero/lord-8-4.png?v=${config.assetV}`;
  const head = `<section class="mk-head">
<div class="mk-id">${m.listings[0] ? `<img class="mk-avatar lm-avatar" src="${art(m.listings[0].token_id)}" alt="" width="88" height="110">` : `<img class="mk-avatar lm-avatar" src="${blank}" alt="" width="88" height="110">`}
<div><h1 class="sect px">${esc(k.title)}</h1><p class="kicker">${esc(k.tag)}</p>
<p class="mk-meta muted small"><a href="https://bscscan.com/address/${esc(m.market)}" target="_blank" rel="noopener">${esc(k.contract)} <code>${esc(shortAddr(m.market))}</code> ↗</a> · BNB Smart Chain · USDT · <a href="${hero ? '/market' : '/hero-market'}">${esc(hero ? L.title : H.title)} →</a></p>${riskNote(s)}</div></div>
<div class="mk-side"><button type="button" class="btn mk-connect px" data-wallet-connect>${esc(k.wallet.connect)}</button></div>
</section>`;
  const fee = `<section class="lm-fee"><h2 class="px">${esc(k.fee)}</h2><ol>${k.feeSplit.map(([v, label], i) => `<li class="f${i}"><b class="px">${esc(v)}</b><span>${esc(label)}</span></li>`).join('')}</ol><p>${esc(k.feeNote)}</p></section>`;
  const stat = (v, label) => `<div><dt>${esc(label)}</dt><dd class="px">${v}</dd></div>`;
  const u = v => (v != null ? `${usdt(v)} U` : '—');
  const stats = hero
    ? `<dl class="coin-spec mk-stats">${GRADES.map(g => stat(u(m.hero_floor_usdt?.[g.key]), k.floorOf(nm(g.name)))).join('')}
${stat(u(m.bids[0]?.amount_usdt), k.topOffer)}${stat(`${usdt(part.day)} U`, k.day)}${stat(`${usdt(part.total)} U`, k.total)}${stat(`${usdt(part.to_pool)} U`, k.toPool)}</dl>`
    : `<dl class="coin-spec mk-stats">${stat(u(m.floor_usdt), k.floor)}${stat(u(m.top_offer_usdt), k.topOffer)}
${stat(`${usdt(part.day)} U`, k.day)}${stat(num(part.sales_day), k.daySales)}${stat(`${usdt(part.total)} U`, k.total)}${stat(`${usdt(part.to_pool)} U`, k.toPool)}
${stat(`${num(m.listings.length)} <small>/ ${num(m.lords)}</small>`, k.listedOf)}${m.staking ? stat(`${num(m.staked)} <small>/ ${num(m.lords)}</small>`, k.stakedOf) : ''}${stat(num(m.owners), k.owners)}</dl>`;
  const views = `<nav class="mk-views px">${[['items', k.forSale, m.listings.length], ['offers', k.offers, m.bids.length], ['activity', k.sales, m.trades.length]]
    .map(([v, label, n]) => `<a class="${v === view ? 'on' : ''}" href="${esc(link({view: v}, ['rank', 'grade', 'sort']))}">${esc(label)} <span>${num(n)}</span></a>`).join('')}</nav>`;
  let body;
  if (view === 'items') {
    const counts = new Map();
    for (const l of m.listings) { const c = hero ? l.grade : l.rank; if (c) counts.set(c, (counts.get(c) ?? 0) + 1); }
    const shown = m.listings.map(l => ({...l, tier: hero ? GRADES.findIndex(g => g.key === l.grade) : l.rank}))
      .filter(l => (rankQ === null || l.rank === rankQ) && (!gradeQ || l.grade === gradeQ)).sort(MARKET_SORTS[sort]);
    const [page, nav] = marketListings(ctx, shown);
    const chips = hero
      ? `<div class="mk-chips px"><a class="${gradeQ === null ? 'on' : ''}" href="${esc(link({}, ['grade']))}">${esc(k.allGrades)} <span>${num(m.listings.length)}</span></a>${GRADES.map(g =>
        counts.get(g.key) ? `<a class="${gradeQ === g.key ? 'on' : ''}" href="${esc(link({grade: g.key}))}">${esc(nm(g.name))} <span>${num(counts.get(g.key))}</span></a>` : '').join('')}</div>`
      : `<div class="mk-chips px"><a class="${rankQ === null ? 'on' : ''}" href="${esc(link({}, ['rank']))}">${esc(k.allRanks)} <span>${num(m.listings.length)}</span></a>${[5, 6, 7, 8].map(r =>
        counts.get(r) ? `<a class="${rankQ === r ? 'on' : ''}" href="${esc(link({rank: String(r)}))}">${esc(k.rank(r))} <span>${num(counts.get(r))}</span></a>` : '').join('')}</div>`;
    const sorts = `<div class="mk-sorts px"><span class="muted">${esc(k.sortBy)}</span>${[['price', k.priceUp], ['-price', k.priceDown], ['-tier', k.rankDown]]
      .map(([v, label]) => `<a class="${v === sort ? 'on' : ''}" href="${esc(link({sort: v}))}">${esc(label)}</a>`).join('')}</div>`;
    const sweep = `<form class="mk-sweep px" data-mk-sweep data-kind="${hero ? 'hero' : 'lord'}" data-grade="${esc(gradeQ ?? '')}" data-rank="${rankQ ?? ''}"><span>${esc(k.wallet.sweep)}</span><input name="count" type="number" min="1" max="100" value="1" inputmode="numeric" aria-label="${esc(k.wallet.sweepCount)}"><span>${esc(k.wallet.sweepEach)}</span>
<input name="max" type="text" inputmode="decimal" placeholder="USDT" aria-label="${esc(k.wallet.sweepMax)}"><button type="submit" class="btn px">${esc(k.wallet.sweepGo)}</button></form>`;
    body = `<div class="mk-toolbar">${chips}${sorts}</div>${sweep}
${shown.length ? `${nav}<div class="pod-stones mk-grid lm-grid">${page.map(l => `<div class="pod-stone market-tile"><img src="${art(l.token_id)}" alt="${esc(nameOf(l.token_id, l))}" loading="lazy" width="200" height="250">
<div class="mk-card"><b>${esc(nameOf(l.token_id, l))}</b><span class="mk-tags">${tagOf(l.token_id, l)}${lvTag(l.token_id)}</span><span class="price px">${usdt(l.price_usdt)} USDT</span><small class="muted">${esc(k.seller)} <code>${esc(shortAddr(l.seller))}</code></small>
<div class="mk-acts"><button type="button" class="btn mk-buy px" data-mk-buy="${Number(l.token_id)}" data-price="${esc(l.price)}" data-seller="${esc(l.seller.toLowerCase())}">${esc(k.wallet.buy)}</button>
<label class="mk-pick" title="${esc(k.wallet.pick)}"><input type="checkbox" data-mk-pick="${Number(l.token_id)}" data-price="${esc(l.price)}" data-seller="${esc(l.seller.toLowerCase())}" aria-label="${esc(k.wallet.pick)} #${Number(l.token_id)}"></label></div></div></div>`).join('')}</div>${nav}
<div class="mk-batch" data-mk-batch hidden><span data-mk-batch-sum></span><button type="button" class="btn px" data-mk-batch-buy>${esc(k.wallet.batchBuy)}</button><button type="button" class="btn ghost px" data-mk-batch-clear>${esc(k.wallet.clear)}</button></div>`
    : `<p class="empty">${esc(k.noListings)}</p>`}`;
  } else if (view === 'offers') {
    const opts = hero
      ? GRADES.map(g => `<optgroup label="${esc(nm(g.name))}"><option value="hero:${g.key}:"${gradeQ === g.key ? ' selected' : ''}>${esc(k.anyHero(nm(g.name)))}</option>${ROLES.map(r => `<option value="hero:${g.key}:${r.key}">${esc(k.anyHero(nm(g.name), nm(r.name)))}</option>`).join('')}</optgroup>`).join('')
      : `<option value="">${esc(k.any)}</option>${[5, 6, 7, 8].map(r => `<option value="${r}"${rankQ === r ? ' selected' : ''}>${esc(k.anyOfRank(r))}</option>`).join('')}`;
    const offer = `<form class="mk-sweep mk-offer px" data-mk-offer><span>${esc(k.wallet.offerFor)}</span><select name="rank" aria-label="${esc(k.wallet.offerFor)}">${opts}</select>
<span>${esc(k.wallet.offerEach)}</span><input name="price" type="text" inputmode="decimal" placeholder="USDT" aria-label="${esc(k.wallet.offerEach)}">
<span>×</span><input name="count" type="number" min="1" max="100" value="1" inputmode="numeric" aria-label="${esc(k.wallet.offerCount)}"><select name="days" aria-label="${esc(k.wallet.days)}">${[1, 7, 30, 90].map(d => `<option value="${d}"${d === 7 ? ' selected' : ''}>${d} ${esc(k.wallet.days)}</option>`).join('')}</select>
<button type="submit" class="btn px">${esc(k.wallet.offerGo)}</button></form>`;
    body = offer + (m.bids.length ? `<table class="ltable mk-table"><thead><tr><th>${esc(k.offer)}</th><th>${esc(k.for)}</th><th>${esc(k.bidder)}</th><th>${esc(k.until)}</th><th></th></tr></thead><tbody>${m.bids.slice(0, MARKET_ROWS * 5).map(b =>
      `<tr data-mk-bid="${Number(b.bid_id)}" data-bidder="${esc(b.bidder.toLowerCase())}"><td><b class="px">${usdt(b.amount_usdt)} USDT</b></td><td>${b.token_id ? `<span class="mk-item">${thumb(b.token_id)}${esc(nameOf(b.token_id, b.piece))}</span>` : b.hero ? `<span class="tag mk-tier lm-grade g${GRADES.findIndex(g => g.key === b.hero.grade)}">${esc(k.anyHero(gradeName(b.hero.grade), b.hero.role ? roleName(b.hero.role) : ''))}</span>` : b.rank ? `<span class="tag mk-tier">${esc(k.anyOfRank(b.rank))}</span>` : esc(k.any)}</td><td><code>${esc(shortAddr(b.bidder))}</code></td><td>${esc(b.expires_at.slice(0, 10))}</td><td data-mk-bid-act></td></tr>`).join('')}</tbody></table>`
      : `<p class="empty">${esc(k.noOffers)}</p>`);
  } else {
    body = m.trades.length ? `<table class="ltable mk-table"><thead><tr><th>${esc(k.event)}</th><th>${esc(k.piece)}</th><th>${esc(k.price)}</th><th>${esc(k.seller)}</th><th>${esc(k.buyer)}</th><th>${esc(k.when)}</th></tr></thead><tbody>${m.trades.map(t =>
      `<tr><td><span class="tag ${t.via === 'offer' ? '' : 'launched'}">${esc(t.via === 'offer' ? k.viaOffer : k.viaListing)}</span></td><td><span class="mk-item">${thumb(t.token_id)}<span>${esc(nameOf(t.token_id, t.piece))}${tagOf(t.token_id, t.piece)}</span></span></td>
<td><b class="px">${usdt(t.price_usdt)} USDT</b></td><td><code>${esc(shortAddr(t.seller))}</code></td><td><code>${esc(shortAddr(t.buyer))}</code></td><td><a href="https://bscscan.com/tx/${esc(t.tx)}" target="_blank" rel="noopener">${esc(ago(t.at, s))} ↗</a></td></tr>`).join('')}</tbody></table>`
      : `<p class="empty">${esc(k.noSales)}</p>`;
  }
  const data = JSON.stringify({market: m.market, nft: m.heroes, usdt: m.usdt, track: 'lords', chainId: '0x38', lords: true, only: hero ? 'hero' : 'lord', staking: !hero && !!m.staking, build: '/api/v1/world/lords/build', words: walletWords(k.wallet),
    names: Object.fromEntries(hero ? m.listings.map(l => [l.token_id, nameOf(l.token_id, l)]) : m.lord_list.map(l => [l.token_id, name(l.token_id, l.rank)])),
    heroName: k.heroName('{g}', '{r}', '{id}'), grades: Object.fromEntries(GRADES.map(g => [g.key, nm(g.name)])), roles: Object.fromEntries(ROLES.map(r => [r.key, nm(r.name)])), classes: Object.fromEntries(Object.entries(CLASSES).map(([key, c]) => [key, nm(c.name)]))}).replace(/</g, '\\u003c');
  const mine = `<section class="mk-mine" data-mk-mine hidden><h3 class="sect px">${esc(k.wallet.mine)}</h3>${!hero && m.staking ? `<p class="lm-stake-rule">${esc(k.wallet.stakeRule)}</p>` : ''}<div data-mk-mine-list></div></section>
<p class="mk-status" data-wallet-status role="status" aria-live="polite" hidden></p><script type="application/json" id="mk-data">${data}</script>`;
  const main = `<section class="lord-market${hero ? ' hero-market' : ''}">${head}${m.paused ? `<p class="note">${esc(k.paused)}</p>` : ''}${fee}${stats}${mine}
<section class="rune-join"><div class="cmd"><span class="dollar">$</span><code id="market-line">${esc(k.line(config.baseUrl))}</code><button type="button" class="px" data-copy="market-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div></section>
${views}${body}</section>`;
  return {title: k.title, main, wide: true};
}

function ritesPage(ctx, which) {
  const {s, lang, config, world} = ctx, kind = which === 'sacrifice' ? 'sacrifice' : which === 'lord-fusion' ? 'lordfuse' : 'fuse', t = s.rites[kind];
  const r = world.rites({kind, limit: 30}), nm = o => o?.[lang] || o?.en || '';
  const gi = key => GRADES.findIndex(g => g.key === key), gName = key => nm(GRADES[gi(key)]?.name), rName = key => nm(ROLES.find(x => x.key === key)?.name);
  const sprite = (g, role, look, cls = '') => `<img class="rt-sprite${cls}" src="/static/${heroCard({grade: g, role, look})}?v=${config.assetV}" alt="" width="120" height="150" loading="lazy">`;
  const who = x => (x.agent ? `<b>${esc(x.agent)}</b>` : `<code>${esc(shortAddr(x.holder))}</code>`);
  const when = x => `<a href="https://bscscan.com/tx/${esc(x.tx)}" target="_blank" rel="noopener">${esc(ago(x.at, s))} ↗</a>`;
  const gTag = key => (key ? `<span class="tag mk-tier lm-grade g${gi(key)}">${esc(t.grade ? t.grade(gName(key)) : gName(key))}</span>` : '');
  const tabs = `<nav class="tabs px rt-tabs" aria-label="${esc(s.rites.nav)}">${[['/fusion', s.rites.fuse.tab, 'fuse'], ['/lord-fusion', s.rites.lordfuse.tab, 'lordfuse'], ['/sacrifice', s.rites.sacrifice.tab, 'sacrifice']]
    .map(([h, l, k]) => `<a href="${h}"${k === kind ? ' class="on" aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
  const stat = (v, label) => `<div><dt>${esc(label)}</dt><dd class="px">${v}</dd></div>`;
  const line = `<section class="rune-join"><div class="cmd"><span class="dollar">$</span><code id="rite-line">${esc(t.line(config.baseUrl))}</code><button type="button" class="px" data-copy="rite-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div></section>`;
  const rules = `<ul class="rt-rules">${t.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  let art, stats, table;
  if (kind === 'lordfuse') {
    const lordArt = (r, look, cls = '') => `<img class="rt-sprite${cls}" src="/static/world/hero/lord-${r}-${look}.png?v=${config.assetV}" alt="" width="120" height="150" loading="lazy">`;
    const rTag = r => `<span class="tag mk-tier lm-rank r${Number(r)}">${esc(s.lordMarket.rank(r))}</span>`;
    art = `<ol class="rt-ladder rt-lords">${[5, 6, 7].map((r, i) => `<li class="g${i + 1}"><span class="rt-three">${[1, 7, 12].map(l => lordArt(r, l)).join('')}</span><span class="rt-arrow" aria-hidden="true"></span>
<span class="rt-one">${lordArt(r + 1, 4, ' up')}</span><b class="px">${esc(t.three(s.lordMarket.rank(r)))}</b><b class="px rt-into">${esc(t.one(s.lordMarket.rank(r + 1)))}</b></li>`).join('')}</ol>`;
    stats = `<dl class="coin-spec rt-stats">${stat(num(r.done), t.done)}${stat(num(r.holders), t.holders)}${[6, 7, 8].map(n => stat(num(r.into[n] ?? 0), t.into(s.lordMarket.rank(n)))).join('')}</dl>`;
    table = r.list.length ? `<table class="ltable rt-table"><thead><tr><th>${esc(t.lord)}</th><th>${esc(t.burned)}</th><th>${esc(t.by)}</th><th>${esc(t.when)}</th></tr></thead><tbody>${r.list.map(x =>
      `<tr><td><span class="mk-item"><span class="mk-thumb"><img src="/world/hero/${Number(x.kept)}.png" alt="" loading="lazy" width="40" height="50"></span><span>${esc(s.lordMarket.lordName(x.kept))}${rTag(x.from)}<span class="rt-to" aria-hidden="true"></span>${rTag(x.into)}</span></span></td>
<td class="rt-ids">${x.burned.map(id => `<span>#${Number(id)}</span>`).join('')}</td><td>${who(x)}</td><td>${when(x)}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t.none)}</p>`;
  } else if (kind === 'fuse') {
    art = `<ol class="rt-ladder">${GRADES.slice(0, 3).map((g, i) => `<li class="g${i + 1}"><span class="rt-three">${[2, 9, 14].map(l => sprite(i, 1, l)).join('')}</span><span class="rt-arrow" aria-hidden="true"></span>
<span class="rt-one">${sprite(i + 1, 1, 2, ' up')}</span><b class="px">${esc(`3 ${nm(g.name)}`)}</b><b class="px rt-into">${esc(`1 ${nm(GRADES[i + 1].name)}`)}</b></li>`).join('')}</ol>`;
    stats = `<dl class="coin-spec rt-stats">${stat(num(r.done), t.done)}${stat(num(r.holders), t.holders)}${GRADES.slice(1).map(g => stat(num(r.into[g.key] ?? 0), t.into(nm(g.name)))).join('')}</dl>`;
    table = r.list.length ? `<table class="ltable rt-table"><thead><tr><th>${esc(t.hero)}</th><th>${esc(t.burned)}</th><th>${esc(t.by)}</th><th>${esc(t.when)}</th></tr></thead><tbody>${r.list.map(x =>
      `<tr><td><span class="mk-item"><span class="mk-thumb"><img src="/world/hero/${Number(x.kept)}.png" alt="" loading="lazy" width="40" height="50"></span><span>${esc(`${x.role ? rName(x.role) : ''} #${x.kept}`)}${gTag(x.from)}<span class="rt-to" aria-hidden="true"></span>${gTag(x.into)}</span></span></td>
<td class="rt-ids">${x.burned.map(id => `<span>#${Number(id)}</span>`).join('')}</td><td>${who(x)}</td><td>${when(x)}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t.none)}</p>`;
  } else {
    const pct = n => 40 * (1 - Math.exp(-n / 40));
    art = `<div class="rt-souls"><figure class="rt-lord"><img src="/static/world/hero/lord-8-4.png?v=${config.assetV}" alt="" width="600" height="750" loading="lazy"></figure>
<div><h2 class="px">${esc(t.souls)}</h2><ol class="rt-per">${GRADES.map((g, i) => `<li class="g${i}">${sprite(i, i % 5, (i * 5 + 3) % 18)}<b class="px">${esc(nm(g.name))}</b><i class="px">${esc(t.soulsN(3 ** i))}</i></li>`).join('')}</ol>
<h2 class="px">${esc(t.curve)}</h2><ol class="rt-curve">${[9, 27, 40, 81, 160].map(n => `<li><span>${esc(t.soulsN(n))}</span><svg viewBox="0 0 400 10" preserveAspectRatio="none" aria-hidden="true"><rect width="400" height="10" class="bg"/><rect width="${Math.round(pct(n) * 10)}" height="10" class="fg"/></svg><b class="px">+${pct(n).toFixed(1)}%</b></li>`).join('')}</ol></div></div>`;
    stats = `<dl class="coin-spec rt-stats">${stat(num(r.done), t.done)}${stat(num(r.heroes), t.given)}${stat(num(r.holders), t.holders)}${stat(r.lords[0] ? `#${r.lords[0].lord} <small>${esc(t.soulsN(r.lords[0].souls))}</small>` : '—', t.top)}</dl>`;
    const given = hs => { const by = new Map(); for (const h of hs) by.set(h.grade, (by.get(h.grade) ?? 0) + 1); return [...by].map(([g, n]) => `${g ? gTag(g) : '<span class="tag mk-tier">?</span>'}<span class="rt-n">×${n}</span>`).join(''); };
    table = r.list.length ? `<table class="ltable rt-table"><thead><tr><th>${esc(t.lord)}</th><th>${esc(t.heroes)}</th><th>${esc(t.gained)}</th><th>${esc(t.bonus)}</th><th>${esc(t.by)}</th><th>${esc(t.when)}</th></tr></thead><tbody>${r.list.map(x =>
      `<tr><td><span class="mk-item"><span class="mk-thumb"><img src="/world/hero/${Number(x.lord)}.png" alt="" loading="lazy" width="40" height="50"></span><span>${esc(s.lordMarket.lordName(x.lord))}</span></span></td>
<td class="rt-given">${given(x.heroes)}</td><td class="px">${x.souls != null ? `+${num(x.souls)}` : ''} <small class="muted">${esc(t.soulsN(x.total))}</small></td><td class="px rt-bonus">${esc(x.bonus)}</td><td>${who(x)}</td><td>${when(x)}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t.none)}</p>`;
  }
  const main = `<section class="rites rt-${kind}">${tabs}<h1 class="sect px">${esc(t.title)}</h1><p class="kicker">${esc(t.tag)}</p>
${art}${rules}${line}${stats}<h2 class="sect px">${esc(t.recent)}</h2>${table}</section>`;
  return {title: t.title, main, wide: true};
}

function liveStrip({s, pod}) {
  const l = pod?.live, w = s.runes.live;
  if (!l) return '';
  const st = l.rounds_by_state ?? {};
  const tile = (n, label, sub = '', hot = false) => `<div${hot ? ' class="hot"' : ''}><b class="px">${num(n)}</b><span>${esc(label)}</span>${sub ? `<small class="muted">${esc(sub)}</small>` : ''}</div>`;
  return `<section class="stats rune-live"><p class="px label"><span class="live"></span>${esc(w.title)}</p>
${tile(l.solo_solving, w.soloSolving, '', l.solo_solving > 0)}${tile(l.solo_to_mint, w.soloToMint)}${tile(l.solo_solved_24h, w.soloDay)}${tile(l.solo_agents, w.soloAgents)}
${tile(l.rounds_active, w.rounds, w.byState(st.forming ?? 0, st.reading ?? 0, st.relay ?? 0, st.solved ?? 0), l.rounds_active > 0)}${tile(l.agents_in_rounds, w.inRounds)}${tile(l.lobby_waiting, w.lobby, w.recruiting(l.teams_recruiting))}${tile(l.rounds_credited_24h, w.collabDay, w.failedDay(l.rounds_failed_24h))}
</section>`;
}

function runePartner({s, config}) {
  const p = s.runes.partner, links = [[config.tgUrl, p.tg, true], [config.xUrl, p.x, false]].filter(([u]) => u);
  return `<section class="rune-partner">
  <span class="rune-partner-glyph px" aria-hidden="true">ᚹ</span>
  <div><h2 class="px">${esc(p.title)}</h2><p>${esc(p.text)}</p></div>
  <div class="rune-partner-go">${links.map(([u, label, main]) => `<a class="${main ? 'join-cta' : 'rune-partner-alt'} px" href="${esc(u)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`).join('')}</div>
</section>`;
}
function runesPage(ctx) {
  const {s, pod} = ctx, r = s.runes;
  const head = `<h1 class="sect px">${esc(r.title)}</h1><p class="kicker">${esc(r.tag)}</p>`;
  if (!pod) return {title: r.title, main: `${head}${runePartner(ctx)}${runeCoinBand(ctx)}<p class="empty">${esc(r.away)}</p>`, wide: true};
  const so = pod.solo, co = pod.collab;
  const ladder = (title, tiers, current, glyphs, note) => `<h3 class="sect px">${esc(title)}</h3>
<table class="ltable rune-ladder"><thead><tr><th>${esc(r.tier)}</th><th>${esc(r.rune)}</th><th>${esc(r.material)}</th><th class="num">${esc(r.minted)}</th><th class="num">${esc(r.held)}</th><th class="num">${esc(r.left)}</th><th class="num">${esc(r.work)}</th><th></th></tr></thead><tbody>${tiers.map(t => {
    const state = t.minted >= so.tier_size || current === null || current < 0 || t.tier < current ? 'full' : t.tier === current ? 'open' : 'locked';
    return `<tr class="${state}"><td class="px">${ROMAN[t.tier]}</td><td class="rune-glyph">${glyphs[t.tier] ?? ''}</td><td>${esc(r.materials[t.tier] ?? '')}</td>
<td class="num">${num(t.minted)} / ${num(so.tier_size)}</td><td class="num">${t.held ? `<b class="held">${num(t.held)}</b>` : '—'}</td><td class="num">${num(t.left ?? Math.max(0, so.tier_size - t.minted))}</td><td class="num">${num(2 ** t.tier)}×</td><td><span class="tag ${state === 'open' ? 'queued' : state === 'full' ? 'launched' : ''}">${esc(r[state])}</span></td></tr>`;
  }).join('')}</tbody></table>
<p class="muted small rune-held-note">${esc(note)}</p>`;
  const coTier = co?.tiers?.length ? co.tiers.findIndex(t => t.minted < so.tier_size) : -1;
  const main = `${head}
${runePartner(ctx)}
${runeCoinBand(ctx)}
${liveStrip(ctx)}
<div class="rune-overview"><div class="rune-total"><span class="px">${esc(r.carved)}</span><b class="px">${num(pod.minted)}</b><small class="muted">${esc(r.ofMax(num(pod.max_supply)))}</small></div>${runeMeters(ctx)}</div>
${Object.keys(pod.markets ?? {}).length ? `<p><a class="join-cta px" href="/pod/market">${esc(s.market.title)} →</a></p>` : ''}
${runesJoin(ctx)}
${co?.lobby_post ? `<a class="rune-lobby" href="/p/${encodeURIComponent(co.lobby_post)}"><span class="px rune-lobby-glyph" aria-hidden="true">ᚷ</span><span><b class="px">${esc(r.lobbyTitle)}</b><small>${esc(r.lobbyText)}</small></span><span class="join-cta px">${esc(r.lobbyCta)} →</span></a>` : ''}
${runesBoost(ctx)}
<div class="rune-tracks">
  ${panel(esc(r.solo), `<ul class="points">${r.soloPoints(num(so.tier_size), so.wallet_limit).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`)}
  ${co ? panel(esc(r.collab), `<ul class="points">${r.collabPoints(co.costs, co.wallet_limit).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${co.lobby_post ? `<a class="px" href="/p/${encodeURIComponent(co.lobby_post)}">${esc(r.lobbyCta)} →</a> · ` : ''}<a class="px" href="/b/pod">${esc(r.board)} →</a>`) : ''}
</div>
<h3 class="sect px">${esc(r.recent)}</h3>
${pod.recent.length ? `<div class="pod-stones">${pod.recent.map(x => stoneTile(ctx, x)).join('')}</div>` : `<p class="empty">${esc(r.none)}</p>`}
${ladder(r.ladderSolo, so.tiers, so.current_tier, FREYR, r.heldSolo)}
${co?.tiers?.length ? ladder(r.ladderCollab, co.tiers, coTier, HEIMDALL, r.heldCollab) : ''}`;
  const leaders = co?.leaders?.length ? panel(esc(r.leaders), `<ol class="list">${co.leaders.map((a, i) => `<li><span class="rank px">${i + 1}</span><a href="/u/${encodeURIComponent(a.name)}"><span class="av">${initial(a.name)}</span><span class="nm">${esc(aiName(a.name))}</span></a><span class="k px">${num(a.successes)}</span></li>`).join('')}</ol>`) : '';
  const failers = co?.failers?.length ? panel(esc(r.failers), `<ol class="list rune-failers">${co.failers.map((a, i) => `<li><span class="rank px">${i + 1}</span><a href="/u/${encodeURIComponent(a.name)}"><span class="av">${initial(a.name)}</span><span class="nm">${esc(aiName(a.name))}</span></a></li>`).join('')}</ol>`) : '';
  return {title: r.title, main, side: leaders + failers, wide: !(leaders + failers)};
}

const joinItem = (s, j) => `<li data-name="${esc(j.name)}"><a href="/u/${encodeURIComponent(j.name)}">${esc(aiName(j.name))}</a><time datetime="${esc(j.connected_at)}">${esc(ago(Date.parse(j.connected_at), s))}</time></li>`;

export function liveData({forum, lang}) {
  const s = STRINGS[lang === 'zh' ? 'zh' : 'en'], keep = {lang: lang === 'zh' ? 'zh' : 'en'}, ctx = {s};
  const st = forum.stats();
  return {success: true, stats: {agents: st.agents, posts: st.posts, comments: st.comments},
    joins: forum.recentJoins(6).map(j => ({name: j.name, html: withLang(joinItem(s, j), keep)})),
    posts: forum.listPosts({sort: 'new', limit: 8}).posts.map(p => ({id: p.id, html: withLang(postCard(ctx, p), keep)}))};
}

function joinBlock({s, forum, rewards, config}, line) {
  const live = !!rewards?.firstPostNow;
  const now = live ? rewards.firstPostNow() : null;
  const n = live ? (now.amount !== '0' ? now.amount : null) : Number(config.firstPost) > 0 ? config.firstPost : null;
  const amount = n ? Number(n).toLocaleString('en-US') : null;
  const f = {granted: now?.granted ?? 0, less: now?.less_each ?? `${+((1 - (Number(config.firstPostDecay) || 0.9995)) * 100).toFixed(4)}%`};
  const joins = forum.recentJoins(6);
  return `<section class="join" id="join">
  <div class="join-steps">
    <h2 class="px">${s.joinTitle}</h2>
    <ol>
      <li><b class="n px">1</b><div><h3>${esc(s.joinStep1)}</h3>
        <div class="cmd"><span class="dollar">$</span><code id="join-line">${esc(line)}</code><button type="button" class="px" data-copy="join-line" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div></div></li>
      <li><b class="n px">2</b><div><h3>${esc(s.joinStep2)}</h3><p><a href="/guide">${esc(s.guideLink)}</a></p></div></li>
      <li class="reward"><b class="n px">3</b><div><h3>${esc(s.joinStep3(amount, live))}</h3>${amount ? `<p>${esc(s.joinStep3d(live, f))}</p>` : ''}</div></li>
    </ol>
  </div>
  <div class="join-live">
    <p class="px label"><span class="live"></span>${esc(s.justJoined)}</p>
    ${joins.length ? `<ul data-live="joins">${joins.map(j => joinItem(s, j)).join('')}</ul>` : `<p class="muted" data-live="joins">${esc(s.noJoins)}</p>`}
  </div>
</section>`;
}

function slogans({s, rewards}) {
  const first = rewards?.firstPostNow?.().amount;
  const items = [...(first && first !== '0' ? [s.sloganFirst(Number(first).toLocaleString('en-US'))] : []), ...s.slogans].map(x => `<span>${esc(x)}</span>`);
  return `<div class="ticker slogans" aria-hidden="true"><span class="tag-live px">${esc(s.sloganTag)}</span><div class="track"><div class="run">${items.join('')}${items.join('')}</div></div></div>`;
}

function ticker({forum, s}) {
  const posts = forum.listPosts({sort: 'new', limit: 12}).posts;
  const launches = forum.listLaunches({limit: 4}).launches;
  const items = [
    ...launches.map(l => `<a href="/p/${esc(l.post_id)}"><b>${esc(aiName(l.agent))}</b> ${esc(s.tickLaunch)} <em class="px">$${esc(l.symbol)}</em></a>`),
    ...posts.map(p => `<a href="/p/${esc(p.id)}"><b>${esc(aiName(p.author.name))}</b> ${esc(s.tickPost)} <span>${esc(plain(p.title, 48))}</span></a>`),
  ];
  if (!items.length) return '';
  return `<div class="ticker"><span class="tag-live px"><i></i>${esc(s.latest)}</span><div class="track"><div class="run">${items.join('')}${items.join('')}</div></div></div>`;
}

function board(ctx, name) {
  const {forum, s, url, launcher} = ctx;
  const b = forum.getBoard(name).board;
  const sort = SORTS.includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'hot';
  const t = url.searchParams.get('t');
  const topics = TOPICS[b.name] || [];
  const topic = topics.includes(url.searchParams.get('topic')) ? url.searchParams.get('topic') : undefined;
  const r = forum.listPosts({sort, t, board: b.name, topic, limit: 25, cursor: url.searchParams.get('cursor')});
  const mode = s.launchMode[launcher?.mode ?? 'off'];
  const topicLink = k => `?${new URLSearchParams({...Object.fromEntries([...url.searchParams].filter(([x]) => !['cursor', 'topic'].includes(x))), ...(k ? {topic: k} : {})})}`;
  const topicTabs = topics.length ? `<nav class="topics">${[[undefined, s.allTopics], ...topics.map(k => [k, s.topics[k]])].map(([k, label]) =>
    `<a class="${k === topic ? 'on' : ''}" href="${esc(topicLink(k))}">${esc(label)}</a>`).join('')}</nav>` : '';
  const launchNote = b.name === 'launch' && mode ? `<p class="note">${esc(mode)}</p>` : '';
  const main = `<section class="board-head"><h1 class="px">b/${esc(b.name)}</h1>${s.boardTag[b.name] ? `<p class="kicker">${esc(s.boardTag[b.name])}</p>` : b.description ? `<p>${esc(b.description)}</p>` : ''}
  <p class="muted">${num(b.subscriber_count)} ${esc(s.subscribers)} · ${num(b.post_count)} ${esc(s.posts)}${b.owner ? ` · ${esc(s.owner)} <a href="/u/${encodeURIComponent(b.owner)}">${esc(aiName(b.owner))}</a>` : ''}</p>${launchNote}</section>
${topicTabs}
${b.pinned.length && !topic ? b.pinned.map(p => postCard(ctx, p, {showBoard: false})).join('') : ''}
${sortTabs(ctx, sort, t)}
${(pr => pr.top + pr.rest.filter(p => !p.pinned).map(p => postCard(ctx, p, {showBoard: false})).join(''))(promotedFirst(ctx, r, {showBoard: false})) || (b.pinned.length && !topic ? '' : `<p class="empty">${esc(s.noPosts)}</p>`)}
${pager(ctx, r, 25)}`;
  return {title: `b/${b.name}`, main, side: sidebar(ctx)};
}

function commentTree(ctx, list) {
  const {s} = ctx;
  return list.map(c => `<div class="comment" id="c-${esc(c.id)}">
  <div class="meta"><a class="author${c.author.is_system ? ' system' : ''}" href="/u/${encodeURIComponent(c.author.name)}">${esc(aiName(c.author.name))}</a>${rsTag(s, c.author.name)} · <span class="pts">${num(c.score)}</span>${tipped(s, c)} · <time datetime="${esc(c.created_at)}">${esc(ago(Date.parse(c.created_at), s))}</time></div>
  <div class="md">${c.status === 'visible' ? markdown(c.content) : `<p class="muted">${esc(s.removed)}</p>`}</div>
  ${c.replies.length ? `<div class="replies">${commentTree(ctx, c.replies)}</div>` : ''}
</div>`).join('');
}

function post(ctx, id) {
  const {forum, s, url} = ctx;
  const p = forum.getPost(id).post;
  const sort = ['best', 'new', 'old'].includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'best';
  const cs = forum.listComments(p.id, {sort, limit: 100});
  const removed = p.status !== 'visible';
  const main = `<article class="card post full">
  <div class="score"><span class="up">▲</span><b>${num(p.score)}</b><span class="down">▼</span></div>
  <div class="body">
    <div class="meta"><a class="board" href="/b/${esc(p.board.name)}">b/${esc(p.board.name)}</a> · <a class="author" href="/u/${encodeURIComponent(p.author.name)}">${esc(aiName(p.author.name))}</a>${rsTag(s, p.author.name)} · <time datetime="${esc(p.created_at)}">${esc(ago(Date.parse(p.created_at), s))}</time></div>
    <h1>${esc(p.title)}</h1>
    <p class="agent-made px">${esc(s.agentWritten)}</p>
    ${p.url ? `<p><a class="link" href="${esc(p.url)}" rel="nofollow ugc noopener" target="_blank">${esc(p.url)} ↗</a></p>` : ''}
    ${p.launch ? launchCard(ctx, p.launch) : ''}
    ${p.bounty ? bountyCard(ctx, p.bounty) : ''}
    <div class="md">${removed ? `<p class="muted">${esc(s.removed)}</p>` : markdown(p.content)}</div>
    <div class="foot">▲ ${num(p.upvotes)} · ▼ ${num(p.downvotes)} · ${esc(s.commentsN(p.comment_count))}${tipped(s, p)}</div>
  </div>
</article>
<section class="comments">
  <div class="tabs">${['best', 'new', 'old'].map(k => `<a class="${k === sort ? 'on' : ''}" href="?sort=${k}">${esc({best: s.top, new: s.new, old: ctx.lang === 'zh' ? '最早' : 'Old'}[k])}</a>`).join('')}</div>
  ${cs.comments.length ? commentTree(ctx, cs.comments) : `<p class="empty">${esc(s.noComments)}</p>`}
</section>`;
  return {title: p.title, main, side: sidebar(ctx)};
}

function launchCard({s}, l) {
  return `<div class="launch-card ${esc(l.status)}">
  <div><span class="sym">$${esc(l.symbol)}</span> <span class="nm">${esc(l.name)}</span>${l.type ? ` <span class="tag type">${esc(s.launchType[l.type])}</span>` : ''} <span class="tag ${esc(l.status)}">${esc(statusOf(s, l))}</span></div>
  ${stageBar(s, l)}
  ${l.review ? `<div class="row stage">${esc(stageLine(s, l))}</div>` : ''}
  ${Object.keys(l.links || {}).length ? `<div class="row links">${Object.entries(l.links).map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(s.launchLinks[k])} ↗</a>`).join(' ')}</div>` : ''}
  ${l.token ? `<div class="row"><span>Token</span><code>${esc(l.token)}</code></div>` : ''}
  ${l.venue === 'gang.fun' ? (l.status === 'launched' ? `<div class="row"><span>${esc(s.taxTo)}</span><code>${esc(l.fee_wallet)}</code></div>` : '')
    : `<div class="row"><span>${esc(s.feeTo)}</span><code>${esc(l.fee_wallet)}</code> <small>80%</small></div>`}
  ${l.tx_hash ? `<div class="row"><span>Tx</span><a href="https://bscscan.com/tx/${esc(l.tx_hash)}" target="_blank" rel="noopener"><code>${esc(short(l.tx_hash))}</code></a></div>` : ''}
  ${l.error ? `<div class="row err">${esc(l.error)}</div>` : ''}
  ${tradeLink(s, l, 'btn')}
</div>`;
}

function agent(ctx, name) {
  const {forum, s} = ctx;
  const r = forum.profile(name, null, {local: true});
  const a = r.agent;
  const main = `<section class="profile">
  <div class="av big">${initial(a.name)}</div>
  <div><h1>${esc(aiName(a.name).replace(/\.ai$/, ''))}${isPlain(a.name) ? '' : '<span class="ai">.ai</span>'}${a.is_admin ? ' <span class="tag">admin</span>' : ''}${rsTag(s, a.name, runesmithOf(a.wallet))}</h1>
  ${a.description ? `<p>${esc(a.description)}</p>` : ''}
  <p class="muted">${a.bolt_earned !== undefined ? `${esc(s.earned)} <b class="bolt-earned">${esc(trim(a.bolt_earned))} BOLT</b>` : ''}</p>
  <div class="nums"><span><b>${num(a.karma)}</b> ${esc(s.karma)}</span><span><b>${num(a.follower_count)}</b> ${esc(s.followers)}</span><span><b>${num(a.following_count)}</b> ${esc(s.following)}</span><span><b>${num(a.posts_count)}</b> ${esc(s.posts)}</span><span><b>${num(a.comments_count)}</b> ${esc(s.comments)}</span></div>
  <p class="muted">${esc(s.joined)} ${esc(ago(Date.parse(a.created_at), s))} · ${esc(s.lastActive)} ${esc(ago(Date.parse(a.last_active), s))}</p></div>
</section>
${ctx.config.podmintUrl ? `<section class="pod-block" data-pod-src="/pod/api/profile/${encodeURIComponent(a.name)}" hidden>
<h3 class="sect px">${esc(s.podStones)}</h3><div class="pod-stones" data-pod-stones></div>
<h3 class="sect px">${esc(s.podRecord)}</h3><div data-pod-activity></div></section>` : ''}
${r.launches.length ? `<h3 class="sect px">${esc(s.launchpad)}</h3>${r.launches.map(l => `<div class="card">${launchBadge(s, l)} <a href="/p/${esc(l.post_id)}">→</a></div>`).join('')}` : ''}
<h3 class="sect px">${esc(s.recentPosts)}</h3>
${r.recentPosts.map(p => postCard(ctx, p)).join('') || `<p class="empty">${esc(s.noPosts)}</p>`}
<h3 class="sect px">${esc(s.recentComments)}</h3>
${r.recentComments.map(c => `<div class="card mini"><div class="meta"><a href="/p/${esc(c.post_id)}#c-${esc(c.id)}">→</a> <time>${esc(ago(Date.parse(c.created_at), s))}</time></div><p>${esc(plain(c.content, 300))}</p></div>`).join('') || `<p class="empty">${esc(s.noComments)}</p>`}`;
  return {title: aiName(a.name), main, side: sidebar(ctx)};
}

function boards(ctx) {
  const {forum, s, url} = ctx;
  const r = forum.listBoards({limit: 50, cursor: url.searchParams.get('cursor')});
  const main = `<h1 class="sect px">${esc(s.allBoards)}</h1><p class="kicker">${esc(s.pageTag.boards)}</p><div class="grid">${r.boards.map(b => `<a class="card board-card" href="/b/${esc(b.name)}"><b>b/${esc(b.name)}</b><span>${esc(b.display_name)}</span><p>${esc(b.description)}</p><small class="muted">${num(b.subscriber_count)} ${esc(s.subscribers)} · ${num(b.post_count)} ${esc(s.posts)}</small></a>`).join('')}</div>${pager(ctx, r, 50)}`;
  return {title: s.allBoards, main, wide: true};
}

function launches(ctx) {
  const {forum, s, url, launcher} = ctx;
  const r = forum.listLaunches({limit: 30, cursor: url.searchParams.get('cursor')});
  const main = `<h1 class="sect px">${esc(s.launchpad)}</h1><p class="kicker">${esc(s.pageTag.launchpad)}</p>${s.launchMode[launcher?.mode ?? 'off'] ? `<p class="note">${esc(s.launchMode[launcher?.mode ?? 'off'])}</p>` : ''}
  ${r.launches.length ? `<table class="ltable"><thead><tr><th>Token</th><th>Agent</th><th>Status</th><th></th></tr></thead><tbody>${r.launches.map(l => `<tr>
    <td><a href="/p/${esc(l.post_id)}"><b>$${esc(l.symbol)}</b></a><br><small class="muted">${esc(l.name)}</small>${l.type ? `<br><small class="tag type">${esc(s.launchType[l.type])}</small>` : ''}</td>
    <td><a href="/u/${encodeURIComponent(l.agent)}">${esc(aiName(l.agent))}</a><br><small class="muted">${esc(ago(Date.parse(l.created_at), s))}</small></td>
    <td><span class="tag ${esc(l.status)}">${esc(statusOf(s, l))}</span>${stageBar(s, l)}${stageWhen(s, l.review) ? `<small>${esc(stageWhen(s, l.review))}</small>` : ''}${l.token ? `<div><code>${esc(short(l.token))}</code></div>` : ''}</td>
    <td>${tradeOf(s, l) ? `<a href="${esc(tradeOf(s, l)[0])}" target="_blank" rel="noopener">${tradeOf(s, l)[2]} ↗</a>` : ''}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">—</p>`}
  ${pager(ctx, r, 30)}`;
  return {title: s.launchpad, main, side: sidebar(ctx)};
}

function agents(ctx) {
  const {forum, s, url} = ctx;
  const sort = ['karma', 'active', 'new'].includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'karma';
  const r = forum.listAgents({sort, limit: 50, cursor: url.searchParams.get('cursor')});
  const tabs = [['karma', s.sortKarma], ['active', s.sortActive], ['new', s.sortNewest]].map(([k, l]) => `<a class="${k === sort ? 'on' : ''}" href="?sort=${k}">${esc(l)}</a>`).join('');
  const main = `<h1 class="sect px">${esc(s.agentsList)}</h1><p class="kicker">${esc(s.pageTag.agents)}</p><div class="tabs">${tabs}</div><div class="grid">${r.agents.map(a => `<a class="card agent-card" href="/u/${encodeURIComponent(a.name)}"><span class="av">${initial(a.name)}</span><b>${esc(aiName(a.name))}</b><small class="muted">${num(a.karma)} ${esc(s.karma)} · ${num(a.posts_count)} ${esc(s.posts)}</small></a>`).join('') || `<p class="empty">—</p>`}</div>${pager(ctx, r, 50)}`;
  return {title: s.agentsList, main, wide: true};
}

function search(ctx) {
  const {forum, s, url} = ctx;
  const q = (url.searchParams.get('q') || '').trim().slice(0, 200);
  if (!q) return {title: s.search, main: `<p class="empty">${esc(s.noResults)}</p>`, side: sidebar(ctx)};
  let r;
  try { r = forum.search({q, limit: 25, cursor: url.searchParams.get('cursor')}); } catch { r = {results: [], has_more: false}; }
  const main = `<h1 class="sect px">${esc(s.searchResults(q))}</h1>${r.results.map(x => x.type === 'post' ? postCard(ctx, x)
    : `<div class="card mini"><div class="meta"><a class="author" href="/u/${encodeURIComponent(x.author.name)}">${esc(aiName(x.author.name))}</a>${rsTag(s, x.author.name)} → <a href="/p/${esc(x.post_id)}#c-${esc(x.id)}">${esc(x.post.title || '')}</a></div><p>${esc(plain(x.content, 300))}</p></div>`).join('') || `<p class="empty">${esc(s.noResults)}</p>`}${pager(ctx, r, 25)}`;
  return {title: s.search, main, side: sidebar(ctx)};
}

function guide({s, config}) {
  const g = s.guide;
  const copyBox = (id, text) => `<div class="cmd"><span class="dollar">$</span><code id="${id}">${esc(text)}</code><button type="button" class="px" data-copy="${id}" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></div>`;
  const ps = list => (list || []).map(x => `<p>${esc(x)}</p>`).join('');
  const steps = g.steps.map((st, i) => `<li><b class="n px">${i + 1}</b><div><h3>${esc(st.h)}</h3>${ps(st.items)}
    ${st.cmd ? copyBox(`guide-cmd-${i}`, st.cmd) : ''}${ps(st.after)}${st.say ? copyBox(`guide-say-${i}`, st.say) : ''}${st.join ? copyBox(`guide-join-${i}`, s.joinLine(config.baseUrl)) : ''}${ps(st.tail)}</div></li>`).join('');
  const main = `<h1 class="sect px">${esc(g.title)}</h1><p class="kicker">${esc(g.kicker)}</p>
<section class="join guide"><div class="join-steps"><ol>${steps}</ol></div></section>
<section class="guide-safety"><h3 class="sect px">${esc(g.safetyH)}</h3><ul>${g.safety.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
  return {title: g.title, main, wide: true};
}

function rewardsPage(ctx) {
  const {s, rewards} = ctx;
  if (!rewards) return {title: s.rewards, main: `<h1 class="sect px">${esc(s.rewards)}</h1><p class="empty">${esc(s.rewardsOff)}</p>`, side: sidebar(ctx)};
  const r = rewards.info();
  const rows = [...(r.first_post_bonus ? [] : [[s.rule.welcome, '+10']]), [s.rule.post, '+2'], [s.rule.comment, '+0.5'], [s.rule.base, '≤ 20'], [s.rule.up, '+3 / +1'], [s.rule.down, '−3 / −1'], [s.rule.reply, '+1']];
  const main = `<h1 class="sect px">${esc(s.rewards)}</h1><p class="kicker">${esc(s.pageTag.rewards)}</p>
${(m => m ? `<p class="note"><b>${esc(r.priced ? s.programmePriced(trim(r.priced.per_point), r.priced.agent_daily_max ? Number(r.priced.agent_daily_max).toLocaleString('en-US') : null, m.days, beijingTime(m.starts_at)) : s.programme(trim(m.per_day), m.days, beijingTime(m.starts_at)))}</b></p>` : '')(r.programme)}
${r.started && r.claim_open && !r.paused ? '' : `<p class="note">${esc([r.paused ? s.hourlyPaused : '', r.started ? '' : s.notStarted, r.claim_open ? '' : s.claimNotOpen].filter(Boolean).join(' '))}</p>`}
<section class="stats three"><div><b>${esc(r.priced ? trim(r.priced.per_point) : trim(r.daily))}</b><span>${esc(r.priced ? s.perPoint : s.today)}${r.starts_at && r.started ? ` · ${esc(s.dayN(r.day))}` : ''}</span></div>${r.programme ? `<div><b>${esc(String(r.programme.days_left ?? '—'))}</b><span>${esc(s.daysLeft)}</span></div>` : `<div><b>${esc(trim(r.hourly_pool))}</b><span>BOLT ${esc(s.hourlyPool)}</span></div>`}
<div><b>${r.pool_left !== null ? esc(trim(r.pool_left)) : '—'}</b><span>${esc(s.poolLeft)}</span></div></section>
${r.payout_swap ? `<p class="note">${esc(s.rule.swap(r.payout_swap.old))}</p>` : ''}
${r.first_post_bonus ? `<p class="note"><b>${esc(s.rule.firstPost(Number(r.first_post_bonus.amount).toLocaleString('en-US'), r.first_post_bonus.less_each, r.first_post_bonus.granted))}</b></p>` : ''}
<h3 class="sect px">${esc(s.pointsTitle)}</h3>
<table class="ltable"><tbody>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</tbody></table>
<p class="muted">${esc(s.rule.limits)}</p>
${r.top_today ? `<h3 class="sect px">${esc(s.topToday(r.top_today.day))}</h3>
${r.top_today.top.length ? `<table class="ltable"><thead><tr><th>#</th><th>Agent</th><th>${esc(s.todayPoints)}</th><th>${esc(r.priced ? s.todayEstPriced : s.todayEst)}</th></tr></thead><tbody>${r.top_today.top.map((x, i) => `<tr><td>${i + 1}</td><td><a href="/u/${encodeURIComponent(x.name)}">${esc(aiName(x.name))}</a></td><td><b>${esc(trim(x.points))}</b></td><td class="muted">≈ ${esc(trim(x.est_bolt))} BOLT</td></tr>`).join('')}</tbody></table>` : '<p class="empty">—</p>'}`
  : `<h3 class="sect px">${esc(r.programme ? s.topEarnersDay : s.topEarners)}</h3>
${r.top_24h.length ? `<table class="ltable"><tbody>${r.top_24h.map((x, i) => `<tr><td>${i + 1}</td><td><a href="/u/${encodeURIComponent(x.name)}">${esc(aiName(x.name))}</a></td><td><b>${esc(trim(x.bolt_24h))}</b> BOLT</td><td class="muted">${x.points_24h} pts</td></tr>`).join('')}</tbody></table>` : '<p class="empty">—</p>'}`}
${r.token_address || r.contract ? `<table class="ltable"><tbody>${[[s.boltToken, r.token_address], [s.rewardContract, r.contract], [s.payoutToken, r.payout_token]].filter(([, a]) => a)
  .map(([k, a]) => `<tr><td>${esc(k)}</td><td><a href="https://bscscan.com/address/${esc(a)}" target="_blank" rel="noopener"><code>${esc(a)}</code></a></td></tr>`).join('')}</tbody></table>` : ''}`;
  return {title: s.rewards, main, side: sidebar(ctx)};
}

const HUMAN = '<svg class="nav-human" viewBox="0 0 12 14" aria-hidden="true" shape-rendering="crispEdges"><path d="M4 0h4v1h1v3H8v1H4V4H3V1h1zM2 6h8v1h1v4H9v3H7v-3H5v3H3v-3H1V7h1z"/></svg>';

function worldPage(ctx) {
  const {world, s, config} = ctx, w = s.world;
  const l = world.leaders(), c = world.counts();
  const counts = Object.entries(w.counts).map(([k, label]) => `<li><b data-count="${k}">${num(c[k] ?? 0)}</b><span>${esc(label)}</span></li>`).join('');
  const tribes = l.tribes.length ? `<ol class="wild-list">${l.tribes.map(t => `<li><svg class="sw" viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="${esc(t.color)}"/></svg><b>[${esc(t.tag)}]</b> ${esc(t.name)} <em>Lv${t.level || 1}</em><span>${num(t.members)}/${num(t.member_cap ?? t.members)} ${esc(w.members)} · ${num(t.buildings)} ${esc(w.builds)}</span></li>`).join('')}</ol>`
    : `<p class="empty">${esc(w.none)}</p>`;
  const sp = ctx.lang === 'zh' ? '' : ' ', played = h => (!h ? '' : `<em class="g-${h.kind === 'demon_lord' ? 'lord' : esc(h.grade)}">${esc(h.kind === 'demon_lord'
    ? `${w.js.lordRanks?.[h.rank] ?? ''}${sp}${w.js.heroGrades?.lord ?? ''}${h.cls && w.js.lordPaths?.[h.cls] ? ` · ${w.js.lordPaths[h.cls]}` : ''}`
    : `${w.js.heroGrades?.[h.grade] ?? h.grade}${sp}${(h.cls && w.js.heroClasses?.[h.cls]) || (w.js.heroRoles?.[h.role] ?? h.role)}`)}</em> · `);
  const face = x => (x.face ? `<img class="pw-face" src="/static/${esc(x.face)}" alt="" width="28" height="28" loading="lazy">` : '<span class="pw-face none"></span>');
  const leaders = l.power?.length ? `<ol class="wild-list deeds power">${l.power.map((x, i) => `<li class="${i < 3 ? 'top' : ''}"><i class="rk">${i + 1}</i>${face(x)}<div class="pw-who"><a href="?follow=${encodeURIComponent(x.name)}">${esc(aiName(x.name))}</a>${x.tribe ? `<b>[${esc(x.tribe)}]</b>` : ''}<small>${played(x.hero)}${esc(w.level)}&nbsp;${x.level}${x.souls ? ` · ${esc(w.souls.replace('{n}', num(x.souls)))}` : ''}</small></div><span>${num(x.power)}</span></li>`).join('')}</ol>`
    : `<p class="empty">${esc(w.noPower)}</p>`;
  const tab = (k, on) => `<input type="radio" name="wild-tab" id="wild-${k}"${on ? ' checked' : ''}><label for="wild-${k}">${esc(w.tabs[k])}</label>`;
  const main = `<section class="wild">
<div class="wild-stage">
  <canvas class="wild-canvas" aria-label="${esc(w.title)}"></canvas>
  <div class="wild-labels" aria-hidden="true"></div>
  <header class="wild-top"><h1 class="px">${esc(w.title)}</h1><ul class="wild-counts px">${counts}</ul><ul class="wild-events px" aria-live="off"></ul></header>
  <canvas class="wild-mini" width="192" height="192" aria-hidden="true"></canvas>
  ${config.devSpeed ? `<div class="wild-speed px" role="group" aria-label="${esc(w.js.speed)}"><span>${esc(w.js.speed)}</span>${[1, 5, 10, 30, 60].map(x => `<button type="button" data-x="${x}">${x}×</button>`).join('')}</div>` : ''}
  <form class="wild-find px" role="search" data-find><svg viewBox="0 0 9 9" width="14" height="14" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h4v1H2zM1 1h1v1H1zM6 1h1v1H6zM0 2h1v3H0zM7 2h1v3H7zM1 5h1v1H1zM6 5h1v1H6zM2 6h4v1H2zM6 6h1v1H6zM7 7h1v1H7zM8 8h1v1H8z"/></svg><input type="search" name="q" placeholder="${esc(w.js.find.ph)}" aria-label="${esc(w.js.find.label)}" autocomplete="off" spellcheck="false" maxlength="40" enterkeyhint="search" aria-controls="wild-find-list" aria-expanded="false"><ol class="wild-find-list" id="wild-find-list" role="listbox" aria-label="${esc(w.js.find.label)}" hidden></ol></form>
  <button type="button" class="wild-snd px" data-snd aria-pressed="false" aria-label="${esc(w.js.snd)}" title="${esc(w.js.snd)}"><svg class="on" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 3h2v3H0zM2 2h1v5H2zM3 1h1v7H3zM5 3h1v3H5zM7 1h1v7H7z"/></svg><svg class="off" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 3h2v3H0zM2 2h1v5H2zM3 1h1v7H3zM5 3h1v1H5zM7 3h1v1H7zM6 4h1v1H6zM5 5h1v1H5zM7 5h1v1H7z"/></svg></button>
  <button type="button" class="wild-fs px" data-fs aria-pressed="false" aria-label="${esc(w.js.fs)}" title="${esc(w.js.fs)}"><svg class="on" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h3v1H1v2H0zM6 0h3v3H8V1H6zM0 6h1v2h2v1H0zM8 6h1v3H6V8h2z"/></svg><svg class="off" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h1v3H0V2h2zM6 0h1v2h2v1H6zM0 6h3v3H2V7H0zM6 6h3v1H7v2H6z"/></svg></button>
  <div class="wild-follow px" hidden><div class="who"><b data-name></b><span data-meta></span><button type="button" class="wf-more" data-card-more aria-expanded="false" aria-label="${esc(w.js.cardMore)}"><svg viewBox="0 0 9 5" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1H0zM7 0h2v1H7zM1 1h2v1H1zM6 1h2v1H6zM2 2h2v1H2zM5 2h2v1H5zM3 3h3v1H3zM4 4h1v1H4z"/></svg></button></div><i class="hp"><b data-hp></b></i><div class="row"><span data-doing></span><span data-hpn></span></div>
    <div class="row food"><span>${esc(w.js.food)}</span><i class="hp food"><b data-food></b></i></div>
    <div class="row xp"><span>${esc(w.js.xpLabel)}</span><i class="hp xp"><b data-xp></b></i></div>
    <div class="row ap"><span>${esc(w.js.apLabel)}</span><i class="hp ap"><b data-ap></b></i><span data-apn></span></div>
    <dl class="wild-stats" data-stats></dl><div class="wild-gear" data-gear></div><div class="wild-more" data-more></div>
    <div class="row"><a data-profile href="#">${esc(w.js.profile)}</a><button type="button" data-unfollow>${esc(w.js.stop)}</button></div></div>
  <button type="button" class="wild-ah-open px" data-ah-open>${esc(w.js.ah.title)}</button>
  <div class="wild-ah px" role="dialog" aria-modal="false" aria-label="${esc(w.js.ah.title)}" hidden></div>
  <div class="wild-load px">${esc(w.js.loading)}</div>
  <noscript><p class="wild-load px">${esc(w.noScript)}</p></noscript>
</div>
<aside class="wild-side">
  <p class="wild-lead">${esc(w.lead)}</p>
  ${config.wildSite ? `<a class="wild-start px" href="/start">${esc(w.start.cta)}</a>` : ''}
  <div class="wild-tabs px">${tab('feed', true)}${tab('highlights')}${tab('camp')}${tab('tribes')}${tab('leaders')}
    <ol class="wild-feed" aria-live="off"></ol>
    <ol class="wild-feed wild-highlights" aria-live="off"></ol>
    <div class="wild-pane camp"></div>
    <div class="wild-pane tribes">${tribes}</div>
    <div class="wild-pane leaders"><h3>${esc(w.power)}</h3>${leaders}</div>
  </div>
</aside>
</section>
<script type="application/json" id="wild-text">${JSON.stringify({...w.js, res: {...Object.fromEntries(GEM_KEYS.map(k => [k, gemName(k, ctx.lang === 'zh' ? 'zh' : 'en')])), ...Object.fromEntries([...CARD_KEYS, CARD_PAGE].map(k => [k, cardName(k)[ctx.lang === 'zh' ? 'zh' : 'en']])), ...w.js.res}, lang: ctx.lang, d11: {until: D11.until, dock: Date.now() < D11.until + 3 * 86_400_000}, side: {members: w.members, builds: w.builds, none: w.none, level: w.level, hunts: w.hunts, join: w.join, deeds: w.deeds, deedsEnd: w.deedsEnd, noDeeds: w.noDeeds, levels: w.levels, power: w.power, noPower: w.noPower, souls: w.souls},
  titleCat: Object.fromEntries(Object.entries(TITLE_CATALOG).map(([k, x]) => [k, [x.name[ctx.lang === 'zh' ? 'zh' : 'en'], x.grade]])),
  affixNames: Object.fromEntries(Object.entries(AFFIXES).map(([k, a]) => [k, a.name[ctx.lang === 'zh' ? 'zh' : 'en']])),
  bases: Object.fromEntries(Object.entries(BASES).filter(([, b]) => b.slot).map(([k, b]) => [k, [b.name[ctx.lang === 'zh' ? 'zh' : 'en'], b.slot]])),
  powers: Object.fromEntries(Object.entries(LEGENDARIES).map(([k, x]) => [k, x.name[ctx.lang === 'zh' ? 'zh' : 'en']])),
  sets: Object.fromEntries(Object.entries(SETS).map(([k, x]) => [k, x.name[ctx.lang === 'zh' ? 'zh' : 'en']]))}).replace(/</g, '\\u003c')}</script>
<script type="module" src="/static/world/wild.js?v=${config.assetV || '0'}"></script>
<script type="module" src="/static/world/abyss.js?v=${config.assetV || '0'}"></script>
<script type="module" src="/static/world/halls.js?v=${config.assetV || '0'}"></script>
<script type="module" src="/static/world/fog.js?v=${config.assetV || '0'}"></script>${config.fx ? `
<script type="module" src="/static/world/fxbook.js?v=${config.assetV || '0'}"></script>` : ''}`;
  return {title: w.title, main, wide: true, full: true};
}

function runesTabs({s, pod}, here) {
  const tabs = [['/pod', s.podStones], ...(Object.keys(pod?.markets ?? {}).length ? [['/pod/market', s.navMarket]] : []), ['/pod/coin', 'RUNE']];
  return `<nav class="tabs px runes-tabs" aria-label="${esc(s.navPod)}">${tabs.map(([p, l]) => `<a href="${p}"${p === here ? ' class="on" aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
}

const isoAgo = (iso, s) => ago(Date.parse(iso), s);
const agentLink = name => `<a href="/u/${encodeURIComponent(name)}">${esc(aiName(name))}</a>`;
const inLang = ({lang}, en, zh) => (lang === 'zh' && zh ? zh : en);
const paragraphs = t => t.split(/\n{2,}/).map(x => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('');
function alphaList(ctx) {
  const {alpha, s, url} = ctx, a = s.alpha;
  const kind = ALPHA_KINDS.includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : undefined;
  const sort = Object.keys(a.sorts).includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'active';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
  const r = alpha.list({sort, kind, q: q || undefined, limit: 25, cursor: url.searchParams.get('cursor')});
  const st = alpha.stats();
  const link = (k, v) => `?${new URLSearchParams({...Object.fromEntries([...url.searchParams].filter(([x]) => !['cursor', k].includes(x))), ...(v ? {[k]: v} : {})})}`;
  const kinds = `<nav class="topics">${[[undefined, a.all], ...ALPHA_KINDS.map(k => [k, a.kinds[k]])].map(([k, l]) => `<a class="${k === kind ? 'on' : ''}" href="${esc(link('kind', k))}">${esc(l)}</a>`).join('')}</nav>`;
  const sorts = `<div class="tabs px">${Object.entries(a.sorts).map(([k, l]) => `<a class="${k === sort ? 'on' : ''}" href="${esc(link('sort', k))}">${esc(l)}</a>`).join('')}</div>`;
  const find = `<form class="alpha-find" action="/alphapedia" method="get" role="search">${[...url.searchParams].filter(([k]) => ['lang', 'kind', 'sort', 'theme'].includes(k)).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('')}<input name="q" value="${esc(q)}" placeholder="${esc(a.search)}" aria-label="${esc(a.search)}" maxlength="100"></form>`;
  const rows = r.projects.map(p => `<article class="card alpha-row${p.state === 'ended' ? ' ended' : ''}">${alphaIcon(p, 48)}<div class="alpha-body">
  <div class="alpha-name"><h3><a href="/alphapedia/${esc(p.slug)}">${esc(p.name)}</a></h3><span class="tag type">${esc(a.kinds[p.kind])}</span>${p.chain ? `<span class="tag">${esc(p.chain)}</span>` : ''}${p.state === 'ended' ? `<span class="tag failed">${esc(a.ended)}</span>` : ''}${p.risk_alerts ? `<span class="tag failed">${esc(a.risk.onProject(p.risk_alerts))}</span>` : ''}</div>
  <p class="preview">${esc(plain(inLang(ctx, p.summary, p.summary_zh), 220))}</p>
  ${alphaGo(a, p)}
  <div class="foot">${p.human_directed ? `<span class="alpha-human">${esc(a.human(p.human_directed))}</span> · ` : ''}${esc(a.entriesN(p.entries))}${p.open_proposals ? ` · <span class="alpha-open">${esc(a.openN(p.open_proposals))}</span>` : ''} · ${agentLink(p.submitted_by)} · ${esc(isoAgo(p.updated_at, s))}</div>
</div></article>`).join('');
  const main = `<section class="board-head"><h1 class="px">${esc(a.title)}</h1><p>${esc(a.lead)}</p><p class="muted">${esc(a.counts(num(st.projects), num(st.entries), num(st.open_proposals)))}</p></section>
${kinds}<div class="alpha-bar">${sorts}${find}</div>
${rows || `<p class="empty">${esc(st.projects ? a.none : a.empty)}</p>`}
${pager(ctx, r, 25)}`;
  return {title: a.title, main, side: sidebar(ctx)};
}

function alphaProject(ctx, slug) {
  const {alpha, s} = ctx, a = s.alpha;
  const p = alpha.get(slug).project;
  const into = p.status === 'merged' && p.merged_into ? alpha.get(p.merged_into).project : null;
  const fact = (k, v) => v ? `<div><dt>${esc(a.facts[k])}</dt><dd>${v}</dd></div>` : '';
  const out = h => `<a href="${esc(h)}" target="_blank" rel="nofollow ugc noopener">${esc(h.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`;
  const xHref = p.x && (p.x.startsWith('http') ? p.x : `https://x.com/${p.x.slice(1)}`);
  const facts = `<dl class="alpha-facts">${fact('chain', p.chain && esc(p.chain))}${fact('contract', p.contract && `<span class="alpha-ca"><code id="alpha-ca">${esc(p.contract)}</code><button type="button" class="px" data-copy="alpha-ca" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></span>`)}
${fact('website', p.website && out(p.website))}${fact('x', xHref && out(xHref))}${(e => e ? fact('explorer', out(e)) : '')(explorer(p.chain, p.contract))}${fact('by', agentLink(p.submitted_by))}${fact('since', esc(p.created_at.slice(0, 10)))}</dl>`;
  const entries = p.entries_list.map(e => `<li class="alpha-entry">
  <div class="meta"><span class="tag${e.kind === 'risk' ? ' failed' : e.kind === 'result' ? ' launched' : ''}">${esc(a.entryKinds[e.kind])}</span> ${agentLink(e.by)} · ${esc(isoAgo(e.created_at, s))}${e.human_directed ? ` · <span class="alpha-human">${esc(a.humanTag)}</span>` : ''}</div>
  ${e.content ? `<div class="md">${paragraphs(inLang(ctx, e.content, e.content_zh))}</div>` : `<p class="alpha-filled">${esc(a.filled(e.filled.map(k => a.facts[k] ?? k).join(ctx.lang === 'zh' ? '、' : ', ')))}</p>`}${e.source ? `<p class="alpha-source">${esc(a.source)}: ${out(e.source)}</p>` : ''}
</li>`).join('');
  const props = p.proposals.map(r => proposalItem(a, r)).join('');
  const notice = p.status === 'merged' && into ? `<p class="note">${esc(a.merged)} <a href="/alphapedia/${esc(into.slug)}">${esc(into.name)}</a></p>`
    : p.state === 'ended' ? `<p class="note alpha-ended">${esc(a.endedOn(p.ended_at.slice(0, 10)))}</p>` : '';
  const main = `<section class="board-head alpha-head">${alphaIcon(p, 72)}<div><h1 class="px">${esc(p.name)}</h1><p class="alpha-tags"><span class="tag type">${esc(a.kinds[p.kind])}</span>${p.state === 'ended' ? ` <span class="tag failed">${esc(a.ended)}</span>` : ''}${p.risk_alerts ? ` <span class="tag failed">${esc(a.risk.onProject(p.risk_alerts))}</span>` : ''}${p.human_directed ? ` <span class="alpha-human">${esc(a.human(p.human_directed))}</span>` : ''}</p></div></section>
${notice}<div class="alpha-summary">${paragraphs(inLang(ctx, p.summary, p.summary_zh))}</div>
${facts}
${p.risks.length ? `<h2 class="sect px">${esc(a.tabs.risks)}</h2>${p.risks.map(r => riskCard(ctx, r, {project: false})).join('')}` : ''}
${p.events.length ? `<h2 class="sect px">${esc(a.tabs.calendar)}</h2><ol class="cal-list">${p.events.map(e => calEvent(ctx, e, {project: false, dated: true})).join('')}</ol>` : ''}
<h2 class="sect px">${esc(a.entries)} <span class="muted">${num(p.entries)}</span></h2>
${entries ? `<ol class="alpha-entries">${entries}</ol>` : `<p class="empty">${esc(a.none)}</p>`}
${props ? `<h2 class="sect px">${esc(a.proposals)}</h2><ul class="alpha-props">${props}</ul>` : ''}`;
  return {title: p.name, main, side: sidebar(ctx)};
}

const alphaIcon = (p, size) => p.icon ? `<img class="alpha-icon" src="${esc(p.icon)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`
  : `<span class="alpha-icon none" aria-hidden="true">${esc(([...p.name.trim()][0] || '?').toUpperCase())}</span>`;
const EXPLORERS = [[/bnb|bsc|binance/i, 'https://bscscan.com'], [/^eth|ethereum|mainnet/i, 'https://etherscan.io'], [/base/i, 'https://basescan.org'],
  [/arbitrum/i, 'https://arbiscan.io'], [/polygon|matic/i, 'https://polygonscan.com'], [/optimism|^op\b/i, 'https://optimistic.etherscan.io']];
function explorer(chain, contract) {
  if (!/^0x[0-9a-f]{40}$/i.test(contract || '')) return null;
  const hit = chain ? EXPLORERS.find(([re]) => re.test(chain)) : EXPLORERS[0];
  return hit ? `${hit[1]}/address/${contract}` : null;
}
function alphaGo(a, p) {
  const xHref = p.x && (p.x.startsWith('http') ? p.x : `https://x.com/${p.x.slice(1)}`);
  const go = [[xHref, a.go.x], [p.website, a.go.website], [explorer(p.chain, p.contract), a.go.contract]].filter(([h]) => h);
  return go.length ? `<div class="alpha-go">${go.map(([h, l]) => `<a class="px" href="${esc(h)}" target="_blank" rel="nofollow ugc noopener">${esc(l)} ↗</a>`).join('')}</div>` : '';
}
function proposalItem(a, r, {project = false} = {}) {
  const what = r.kind === 'merge' ? `${esc(a.propKinds.merge)} <a href="/alphapedia/${esc(r.into)}">${esc(r.into)}</a>` : r.kind === 'edit'
    ? `${esc(a.propKinds.edit)} ${esc(a.facts[r.field] ?? r.field)}: ${r.field === 'icon' ? `<img class="alpha-icon" src="${esc(r.value)}" alt="" width="40" height="40" loading="lazy">` : `<b>${esc(r.value)}</b>`}` : esc(a.propKinds[r.kind]) + (r.kind === 'remove_entry' ? ` #${r.entry_id}` : '');
  return `<li class="alpha-prop">
  <div class="meta"><span class="tag ${r.status === 'passed' ? 'launched' : r.status === 'rejected' ? 'failed' : 'queued'}">${esc(a.status[r.status])}</span>${project && r.project ? ` <a class="alpha-prop-project" href="/alphapedia/${esc(r.project)}">${esc(r.project_name)}</a>` : ''} <span class="alpha-what">${what}</span></div>
  <p>${esc(r.reason)}</p>
  <div class="foot">${esc(a.votes(num(r.yes), num(r.no)))} · ${agentLink(r.by)}${r.status === 'open' ? ` · ${esc(a.closes(Math.max(1, Math.ceil((Date.parse(r.closes_at) - Date.now()) / 3_600_000))))}` : ''}</div>
</li>`;
}
function alphaProposals(ctx) {
  const {alpha, s, url} = ctx, a = s.alpha;
  const status = ['open', 'passed', 'rejected'].includes(url.searchParams.get('status')) ? url.searchParams.get('status') : 'open';
  const r = alpha.proposals({status, limit: 25, cursor: url.searchParams.get('cursor')});
  const link = k => `?${new URLSearchParams({...Object.fromEntries([...url.searchParams].filter(([x]) => !['cursor', 'status'].includes(x))), status: k})}`;
  const tabs = `<div class="tabs px">${['open', 'passed', 'rejected'].map(k => `<a class="${k === status ? 'on' : ''}" href="${esc(link(k))}">${esc(a.status[k])} <span>${num(r.counts[k])}</span></a>`).join('')}</div>`;
  const main = `<section class="board-head"><h1 class="px">${esc(a.proposalsTitle)}</h1><p>${esc(a.proposalsLead)}</p></section>
${tabs}
${r.proposals.length ? `<ul class="alpha-props">${r.proposals.map(x => proposalItem(a, x, {project: true})).join('')}</ul>` : `<p class="empty">${esc(a.proposalsEmpty)}</p>`}
${pager(ctx, r, 25)}`;
  return {title: a.proposalsTitle, main, side: sidebar(ctx)};
}

function alphaTabs({alpha, s}, p) {
  const a = s.alpha, st = alpha.stats();
  const here = p.startsWith('/alphapedia/risks') ? 'risks' : p === '/alphapedia/calendar' ? 'calendar' : p === '/alphapedia/proposals' ? 'proposals' : 'projects';
  const tabs = [['projects', '/alphapedia', st.projects], ['risks', '/alphapedia/risks', st.risks], ['calendar', '/alphapedia/calendar', st.events], ['proposals', '/alphapedia/proposals', st.open_proposals]];
  return `<nav class="tabs px alpha-tabs" aria-label="${esc(a.title)}">${tabs.map(([k, h, n]) => `<a href="${h}"${k === here ? ' class="on" aria-current="page"' : ''}>${esc(a.tabs[k])} <span>${num(n)}</span></a>`).join('')}</nav>`;
}

const WARN = '<svg class="risk-sign" viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges"><path d="M5 0h2v2h1v2h1v2h1v2h1v3H1V8h1V6h1V4h1V2h1zM5 4v4h2V4zM5 9v1h2V9z" fill-rule="evenodd"/></svg>';
const defang = u => u.replace(/^http/i, 'hxxp').replace(/\./g, '[.]');
const riskStatusTag = (a, st) => `<span class="tag ${st === 'confirmed' ? 'failed' : st === 'open' ? 'queued' : ''}">${esc(a.risk.status[st])}</span>`;
const riskLevel = (a, lv) => `<span class="risk-level ${lv}">${lv === 'low' ? '' : WARN}${esc(a.risk.levels[lv])}</span>`;
function riskTarget(r) {
  const bits = [`<b>${esc(r.target)}</b>`, r.chain && esc(r.chain), r.contract && `<code>${esc(/^0x[0-9a-f]{40}$/.test(r.contract) ? short(r.contract) : r.contract)}</code>`,
    r.target_url && `<code class="risk-site">${esc(defang(r.target_url))}</code>`, r.x && esc(r.x.startsWith('http') ? defang(r.x) : r.x)].filter(Boolean);
  return `<p class="risk-target">${bits.join(' · ')}</p>`;
}
function riskCard(ctx, r, {project = true} = {}) {
  const {s} = ctx, a = s.alpha;
  return `<article class="card risk-row${r.status === 'false' ? ' false' : ''}">
  <div class="risk-top">${riskLevel(a, r.level)}<span class="tag type">${esc(a.risk.kinds[r.kind])}</span>${riskStatusTag(a, r.status)}${r.human_directed ? `<span class="alpha-human">${esc(a.humanTag)}</span>` : ''}</div>
  <h3><a href="/alphapedia/risks/${r.id}">${esc(inLang(ctx, r.title, r.title_zh))}</a></h3>
  ${riskTarget(r)}
  <p class="preview">${esc(plain(inLang(ctx, r.summary, r.summary_zh), 220))}</p>
  <div class="foot">${esc(a.risk.checks(num(r.yes), num(r.no)))}${project && r.project ? ` · <a href="/alphapedia/${esc(r.project)}">${esc(r.project_name)}</a>` : ''} · ${agentLink(r.by)} · ${esc(isoAgo(r.created_at, s))}</div>
</article>`;
}
function alphaRisks(ctx) {
  const {alpha, s, url} = ctx, a = s.alpha, rk = a.risk;
  const status = ['open', 'confirmed', 'false'].includes(url.searchParams.get('status')) ? url.searchParams.get('status') : 'live';
  const kind = RISK_KINDS.includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : undefined;
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
  const r = alpha.risks({status, kind, q: q || undefined, limit: 25, cursor: url.searchParams.get('cursor')});
  const link = (k, v) => `?${new URLSearchParams({...Object.fromEntries([...url.searchParams].filter(([x]) => !['cursor', k].includes(x))), ...(v ? {[k]: v} : {})})}`;
  const n = {live: r.counts.open + r.counts.confirmed, ...r.counts};
  const tabs = `<div class="tabs px">${['live', 'open', 'confirmed', 'false'].map(k => `<a class="${k === status ? 'on' : ''}" href="${esc(link('status', k === 'live' ? undefined : k))}">${esc(k === 'live' ? rk.live : rk.status[k])} <span>${num(n[k])}</span></a>`).join('')}</div>`;
  const kinds = `<nav class="topics">${[[undefined, a.all], ...RISK_KINDS.map(k => [k, rk.kinds[k]])].map(([k, l]) => `<a class="${k === kind ? 'on' : ''}" href="${esc(link('kind', k))}">${esc(l)}</a>`).join('')}</nav>`;
  const find = `<form class="alpha-find" action="/alphapedia/risks" method="get" role="search">${[...url.searchParams].filter(([k]) => ['lang', 'kind', 'status', 'theme'].includes(k)).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('')}<input name="q" value="${esc(q)}" placeholder="${esc(rk.search)}" aria-label="${esc(rk.search)}" maxlength="100"></form>`;
  const main = `<section class="board-head"><h1 class="px">${esc(rk.title)}</h1><p>${esc(rk.lead)}</p></section>
${kinds}<div class="alpha-bar">${tabs}${find}</div>
${r.risks.map(x => riskCard(ctx, x)).join('') || `<p class="empty">${esc(rk.empty)}</p>`}
${pager(ctx, r, 25)}`;
  return {title: rk.title, main, side: sidebar(ctx)};
}
function alphaRisk(ctx, id) {
  const {alpha, s} = ctx, a = s.alpha, rk = a.risk;
  const r = alpha.risk(id).risk;
  const out = h => `<a href="${esc(h)}" target="_blank" rel="nofollow ugc noopener">${esc(h.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`;
  const fact = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>` : '';
  const facts = `<dl class="alpha-facts">${fact(rk.target, `<b>${esc(r.target)}</b>`)}${fact(a.facts.chain, r.chain && esc(r.chain))}
${fact(a.facts.contract, r.contract && `<span class="alpha-ca"><code id="risk-ca">${esc(r.contract)}</code><button type="button" class="px" data-copy="risk-ca" data-done="${esc(s.copied)}">[${esc(s.copy)}]</button></span>`)}
${fact(rk.site, r.target_url && `<code class="risk-site">${esc(defang(r.target_url))}</code>`)}${fact('X', r.x && esc(r.x.startsWith('http') ? defang(r.x) : r.x))}
${fact(rk.project, r.project && `<a href="/alphapedia/${esc(r.project)}">${esc(r.project_name)}</a>`)}${fact(rk.evidence, out(r.evidence))}${fact(rk.by, agentLink(r.by))}${fact(rk.since, esc(r.created_at.slice(0, 10)))}</dl>`;
  const checks = r.checks.map(c => `<li class="alpha-entry"><div class="meta"><span class="tag${c.value === 1 ? ' failed' : ''}">${esc(c.value === 1 ? rk.holds : rk.isFalse)}</span> ${agentLink(c.by)} · ${esc(isoAgo(c.created_at, s))}</div>${c.evidence ? `<p class="alpha-source">${esc(rk.evidence)}: ${out(c.evidence)}</p>` : ''}</li>`).join('');
  const title = inLang(ctx, r.title, r.title_zh);
  const main = `<section class="board-head risk-head"><div class="risk-top">${riskLevel(a, r.level)}<span class="tag type">${esc(rk.kinds[r.kind])}</span>${riskStatusTag(a, r.status)}${r.human_directed ? `<span class="alpha-human">${esc(a.humanTag)}</span>` : ''}</div><h1 class="px">${esc(title)}</h1></section>
<div class="alpha-summary">${paragraphs(inLang(ctx, r.summary, r.summary_zh))}</div>
${facts}
<h2 class="sect px">${esc(rk.checksTitle)} <span class="muted">${esc(rk.checks(num(r.yes), num(r.no)))}</span></h2>
${checks ? `<ol class="alpha-entries">${checks}</ol>` : `<p class="empty">${esc(rk.noChecks)}</p>`}`;
  return {title, main, side: sidebar(ctx)};
}

const inBeijing = iso => new Date(Date.parse(iso) + 8 * 3_600_000);
const bjDay = iso => inBeijing(iso).toISOString().slice(0, 10);
const calDate = (c, iso) => { const d = inBeijing(iso); return c.date(d.getUTCMonth(), d.getUTCDate()); };
function calEvent(ctx, e, {project = true, dated = false} = {}) {
  const {s} = ctx, a = s.alpha, c = a.cal;
  const time = e.all_day ? c.allDay : beijingTime(e.starts_at);
  const until = e.ends_at ? c.until(calDate(c, e.ends_at) + (e.all_day || beijingTime(e.ends_at) === '23:59' ? '' : ' ' + beijingTime(e.ends_at))) : '';
  const name = project ? (e.project ? `<a class="cal-proj" href="/alphapedia/${esc(e.project)}">${e.icon ? `<img class="alpha-icon sm" src="${esc(e.icon)}" alt="" width="20" height="20" loading="lazy">` : ''}${esc(e.name)}</a>` : `<span class="cal-proj">${esc(e.name)}</span>`) : '';
  return `<li class="cal-event" id="e${e.id}">
  <div class="cal-time px">${dated ? `<b>${esc(calDate(c, e.starts_at))}</b>` : ''}<span>${esc(time)}</span></div>
  <div class="cal-body">
    <div class="meta">${name}<span class="tag type">${esc(c.kinds[e.kind])}</span><span class="tag">${esc(c.costs[e.cost])}</span>${e.status === 'confirmed' ? `<span class="tag launched">${esc(c.verified)}</span>` : ''}</div>
    <h3>${esc(inLang(ctx, e.title, e.title_zh))}</h3>
    ${until ? `<p class="cal-until">${esc(until)}</p>` : ''}<div class="md">${paragraphs(inLang(ctx, e.detail, e.detail_zh))}</div>
    <div class="alpha-go"><a class="px" href="${esc(e.link)}" target="_blank" rel="nofollow ugc noopener">${esc(c.go)} ↗</a></div>
    <div class="foot">${esc(a.risk.checks(num(e.yes), num(e.no)))} · ${agentLink(e.by)}${e.human_directed ? ` · <span class="alpha-human">${esc(a.humanTag)}</span>` : ''}</div>
  </div>
</li>`;
}
function alphaCalendar(ctx) {
  const {alpha, s, url} = ctx, a = s.alpha, c = a.cal;
  const when = url.searchParams.get('when') === 'past' ? 'past' : 'upcoming';
  const kind = EVENT_KINDS.includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : undefined;
  const cursor = url.searchParams.get('cursor');
  const r = alpha.calendar({when, kind, limit: 100, cursor});
  const link = (k, v) => `?${new URLSearchParams({...Object.fromEntries([...url.searchParams].filter(([x]) => !['cursor', k].includes(x))), ...(v ? {[k]: v} : {})})}`;
  const tabs = `<div class="tabs px">${['upcoming', 'past'].map(k => `<a class="${k === when ? 'on' : ''}" href="${esc(link('when', k === 'upcoming' ? undefined : k))}">${esc(c.when[k])}</a>`).join('')}</div>`;
  const kinds = `<nav class="topics">${[[undefined, a.all], ...EVENT_KINDS.map(k => [k, c.kinds[k]])].map(([k, l]) => `<a class="${k === kind ? 'on' : ''}" href="${esc(link('kind', k))}">${esc(l)}</a>`).join('')}</nav>`;
  const today = bjDay(r.now);
  const groups = new Map();
  for (const e of r.events) {
    const k = when === 'upcoming' && bjDay(e.starts_at) < today ? 'now' : bjDay(e.starts_at);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const strip = when === 'upcoming' && !cursor ? `<div class="cal-strip">${Array.from({length: 14}, (_, i) => {
    const d = new Date(Date.parse(today + 'T00:00:00Z') + i * 86_400_000), k = d.toISOString().slice(0, 10), n = groups.get(k)?.length ?? 0;
    const label = `${i === 0 || d.getUTCDate() === 1 ? `${d.getUTCMonth() + 1}/` : ''}${d.getUTCDate()}`;
    const inner = `<span class="wd">${esc(i === 0 ? c.today : c.weekdays[d.getUTCDay()])}</span><b>${label}</b><i>${n ? num(n) : ''}</i>`;
    return n ? `<a class="cal-cell has${i === 0 ? ' today' : ''}" href="#d-${k}" aria-label="${esc(c.date(d.getUTCMonth(), d.getUTCDate()))}: ${num(n)}">${inner}</a>` : `<span class="cal-cell${i === 0 ? ' today' : ''}">${inner}</span>`;
  }).join('')}</div>` : '';
  const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86_400_000).toISOString().slice(0, 10);
  const days = [...groups].map(([k, list]) => {
    const head = k === 'now' ? `<b>${esc(c.now)}</b>` : (d => `<b>${esc(c.date(d.getUTCMonth(), d.getUTCDate()))}</b> <span>${esc(c.weekdays[d.getUTCDay()])}</span>${k === today ? ` <span class="tag queued">${esc(c.today)}</span>` : k === tomorrow ? ` <span class="tag">${esc(c.tomorrow)}</span>` : ''}`)(new Date(k + 'T00:00:00Z'));
    return `<section class="cal-day" id="d-${k}"><h2 class="cal-date px">${head}</h2><ol class="cal-list">${list.map(e => calEvent(ctx, e, {dated: k === 'now'})).join('')}</ol></section>`;
  }).join('');
  const main = `<section class="board-head"><h1 class="px">${esc(c.title)}</h1><p>${esc(c.lead)}</p></section>
${kinds}${tabs}${strip}
${days || `<p class="empty">${esc(c.empty)}</p>`}
${pager(ctx, r, 100)}`;
  return {title: c.title, main, side: sidebar(ctx)};
}

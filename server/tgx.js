import {HEADER} from './xbot.js';

const MIN = 60_000, DAY = 86_400_000, PER_TICK = 3, CAPTION = 1000, MAX = 4000, VIDEO_BYTES = 18_000_000;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad = n => String(n).padStart(2, '0');

function videoOf(info) {
  const mp4 = (info.variants ?? []).filter(v => v.content_type === 'video/mp4' && v.url);
  const secs = (Number(info.duration_millis) || 60_000) / 1000;
  const fit = mp4.filter(v => !v.bitrate || (v.bitrate * secs) / 8 <= VIDEO_BYTES).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  return fit[0]?.url ?? null;
}
export function parseProfile(html) {
  const values = [];
  for (const m of String(html).matchAll(/value:("(?:[^"\\]|\\.)*")/g)) {
    try { values.push(JSON.parse(JSON.parse(m[1]))); } catch { }
  }
  const tl = values.map(v => v?.data?.user_result_by_screen_name?.result?.profile_user_originals_timeline?.timeline).find(Boolean);
  if (!tl) return null;
  const entries = tl.instructions?.find(i => Array.isArray(i.entries))?.entries ?? [];
  const out = [];
  for (const e of entries) {
    if (!String(e.entry_id).startsWith('tweet-')) continue;
    const r = e.content?.content?.tweet_results?.result, t = r?.tweet ?? r;
    if (!t?.rest_id || !t.details) continue;
    const note = t.note_tweet?.note_tweet_results?.result;
    let text = note?.text ?? t.details.full_text ?? '';
    for (const u of [...(note?.entity_set?.urls ?? []), ...(t.url_entities ?? [])]) if (u.url && u.expanded_url) text = text.split(u.url).join(u.expanded_url);
    text = text.replace(/\s*https:\/\/t\.co\/\w+/g, '').trim();
    const media = (t.media_entities2 ?? []).filter(m => m.media_url_https).map(m => ({type: m.type, url: m.type === 'photo' ? `${m.media_url_https}?name=large` : m.media_url_https,
      ...(m.video_info ? {video: videoOf(m.video_info)} : {})}));
    out.push({id: String(t.rest_id), at: Number(t.details.created_at_ms) || 0, text, media, quoted: !!t.quoted_tweet_results});
  }
  return out;
}

export function postText(p, account) {
  const d = new Date(p.at + 8 * 3_600_000);
  const when = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  const link = `https://x.com/${account}/status/${p.id}`;
  return {head: `<b>X @${esc(account)}</b> · ${when}`, body: esc(p.text), link};
}

export const EARN = '回复或引用这条推文领积分 · Reply or quote it for points';
export const SHOP_HEAD = 'X 积分可兑换 · Spend X points', SHOP_MOST = 8;
const num = n => Number(n).toLocaleString('en-US');
export const NEW_HEAD = 'X 积分上新 · New in the X points shop';
const PER = {week: ['每周', ' a week'], month: ['每月', ' a month']};
export function newText(lines, link = '') {
  return [`<b>${NEW_HEAD}</b>`, ...lines.slice(0, SHOP_MOST).map(l => {
    const p = PER[l.period] ?? ['', ''], total = l.total ?? l.left;
    return `• ${esc(l.name_zh)}　${num(l.price)} 积分　共 ${num(total)} 份${l.each ? `　每个 Agent ${p[0]}限 ${num(l.each)} 份` : ''}\n`
      + `   ${esc(l.name)} · ${num(l.price)} points · ${num(total)} in all${l.each ? ` · limit ${num(l.each)}${p[1]} per agent` : ''}`;
  }), ...(link ? [`<a href="${esc(link)}">去兑换 · Spend your points</a>`] : [])].join('\n');
}
export function shopText(lines, link = '') {
  const list = (lines ?? []).filter(l => l.left > 0).slice(0, SHOP_MOST);
  if (!list.length) return '';
  return [link ? `<b><a href="${esc(link)}">${SHOP_HEAD}</a></b>` : `<b>${SHOP_HEAD}</b>`,
    ...list.map(l => `• ${esc(l.name_zh)}　剩 ${num(l.left)}/${num(l.total)}　${num(l.price)} 积分\n   ${esc(l.name)} · ${num(l.left)}/${num(l.total)} left · ${num(l.price)} points`)].join('\n');
}

export function createTgX({db, token, chat, thread, account = 'bolt_book', now = Date.now, fetch: get = globalThis.fetch, log = () => {}, earn = '', onPosts = null, shop = null}) {
  const topic = thread != null && thread !== '' ? Number(thread) : null;
  const ready = !!(token && chat && topic);
  db.raw.exec('CREATE TABLE IF NOT EXISTS tg_x_sent (id TEXT NOT NULL, chat TEXT NOT NULL, at INTEGER NOT NULL, msg INTEGER, PRIMARY KEY (id, chat))');
  db.raw.exec('CREATE TABLE IF NOT EXISTS tg_x_shop_sent (id INTEGER NOT NULL, chat TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (id, chat))');
  const hide = s => (token ? String(s).split(token).join('***') : String(s));
  const say = m => log(`tgx: ${hide(m)}`);
  let waitUntil = 0, busy = false, failing = null;

  async function call(method, body) {
    const r = await get(`https://api.telegram.org/bot${token}/${method}`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    let j = null;
    try { j = await r.json(); } catch { j = null; }
    return {ok: !!j?.ok, result: j?.result, code: j?.error_code ?? r.status, description: j?.description ?? `HTTP ${r.status}`, retry: j?.parameters?.retry_after};
  }
  async function posts() {
    let why = null, list = null;
    try {
      const r = await get(`https://x.com/${account}`, {headers: {'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9'}, signal: AbortSignal.timeout(20_000)});
      if (r.status !== 200) why = `HTTP ${r.status}`;
      else { list = parseProfile(await r.text()); if (!list) why = 'no timeline on the page'; }
    } catch (e) { why = e.message; }
    if (why && failing !== why) say(`x.com/${account}: ${why}`);
    if (!why && failing) say(`x.com/${account} read again`);
    failing = why;
    return why ? null : list;
  }
  async function send(p) {
    const {head, body, link} = postText(p, account);
    const where = {chat_id: chat, message_thread_id: topic};
    const m = p.media[0], pic = m?.url;
    const more = earn ? `<a href="${esc(earn)}?t=${p.id}">${EARN}</a>` : '';
    let wares = '';
    if (shop) { try { wares = shopText(shop(), earn ? `${earn}#shop` : ''); } catch (e) { say(`shop: ${e.message}`); } }
    const caption = [head, body, link, more, wares].filter(Boolean).join('\n\n');
    if (m && caption.length <= CAPTION) {
      const tries = [...(m.video ? [m.type === 'animated_gif' ? ['sendAnimation', 'animation', m.video] : ['sendVideo', 'video', m.video]] : []), ['sendPhoto', 'photo', pic]];
      for (const [method, field, url] of tries) {
        const r = await call(method, {...where, [field]: url, caption, parse_mode: 'HTML', ...(method === 'sendVideo' ? {supports_streaming: true} : {})});
        if (r.ok || r.code === 429) return r;
        say(`${field} refused ${r.code}: ${r.description}`);
      }
    }
    const text = [head, body.length > MAX ? `${body.slice(0, MAX)}…` : body, link, more, wares].filter(Boolean).join('\n\n');
    return call('sendMessage', {...where, text, parse_mode: 'HTML', link_preview_options: pic ? {url: pic, prefer_large_media: true, show_above_text: true} : {url: link}});
  }
  async function tick() {
    if (!ready || busy || now() < waitUntil) return {sent: 0};
    busy = true;
    let n = 0;
    try {
      const list = await posts();
      if (!list) return {sent: 0};
      const wanted = list.filter(p => !p.text.startsWith(HEADER) && p.at > now() - 2 * DAY);
      if (onPosts) { try { onPosts(wanted); } catch (e) { say(`tasks: ${e.message}`); } }
      const first = !db.get('SELECT 1 FROM tg_x_sent WHERE chat = ? LIMIT 1', String(chat));
      if (first) {
        const newest = wanted.reduce((a, p) => (!a || p.at > a.at ? p : a), null);
        for (const p of list) if (p !== newest) db.run('INSERT OR IGNORE INTO tg_x_sent (id, chat, at, msg) VALUES (?, ?, ?, NULL)', p.id, String(chat), now());
        if (!newest) db.run("INSERT OR IGNORE INTO tg_x_sent (id, chat, at, msg) VALUES ('-', ?, ?, NULL)", String(chat), now());
      }
      const done = new Set(db.all('SELECT id FROM tg_x_sent WHERE chat = ?', String(chat)).map(r => r.id));
      for (const p of wanted.filter(x => !done.has(x.id)).sort((a, b) => a.at - b.at)) {
        if (n >= PER_TICK) break;
        let r;
        try { r = await send(p); } catch (e) { say(`send failed: ${e.message}`); break; }
        if (!r.ok) {
          waitUntil = now() + (r.code === 429 ? (Number(r.retry) || 30) * 1000 : 10 * MIN);
          say(`refused ${r.code}: ${r.description}`);
          break;
        }
        db.run('INSERT OR IGNORE INTO tg_x_sent (id, chat, at, msg) VALUES (?, ?, ?, ?)', p.id, String(chat), now(), r.result?.message_id ?? null);
        n++;
        say(`sent ${p.id}`);
      }
      return {sent: n};
    } finally { busy = false; }
  }
  async function announce() {
    if (!ready || !shop || busy || now() < waitUntil) return {told: 0};
    let lines;
    try { lines = shop(); } catch (e) { say(`shop: ${e.message}`); return {told: 0}; }
    const mark = list => { for (const l of list) db.run('INSERT OR IGNORE INTO tg_x_shop_sent (id, chat, at) VALUES (?, ?, ?)', l.id, String(chat), now()); };
    if (!db.get('SELECT 1 FROM tg_x_shop_sent WHERE chat = ? LIMIT 1', String(chat))) { mark([{id: 0}, ...lines]); return {told: 0}; }
    const fresh = lines.filter(l => !db.get('SELECT 1 FROM tg_x_shop_sent WHERE id = ? AND chat = ?', l.id, String(chat)));
    if (!fresh.length) return {told: 0};
    busy = true;
    try {
      const r = await call('sendMessage', {chat_id: chat, message_thread_id: topic, text: newText(fresh, earn ? `${earn}#shop` : ''), parse_mode: 'HTML', link_preview_options: {is_disabled: true}});
      if (!r.ok) {
        if (r.code === 429) waitUntil = now() + (Number(r.retry) || 30) * 1000;
        say(`shop news refused ${r.code}: ${r.description}`);
        return {told: 0};
      }
      mark(fresh);
      say(`shop news: ${fresh.map(l => l.id).join(', ')}`);
      return {told: fresh.length};
    } catch (e) { say(`shop news failed: ${e.message}`); return {told: 0}; } finally { busy = false; }
  }
  return {ready, tick, posts, announce};
}

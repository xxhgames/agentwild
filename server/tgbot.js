import {createHash} from 'node:crypto';
import {UPDATES} from './world-updates.js';

const MAX = 4096, MIN = 60_000, PER_TICK = 5;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const entryKey = u => createHash('sha1').update(`${u.date}|${u.title.en}`).digest('hex').slice(0, 16);
export function entryText(u, site) {
  const block = lang => [`<b>${esc(u.title[lang])}</b>`, ...u.items.map(i => `• ${esc(i[lang])}`)].join('\n');
  return [`荒野纪元更新 · Agent Wilds update · ${esc(u.date)}`, block('zh'), block('en'), `${site}/updates`].join('\n\n');
}
export function parts(text) {
  if (text.length <= MAX) return [text];
  const out = [];
  let cur = '';
  const push = piece => { if (cur && (cur + '\n' + piece).length > MAX) { out.push(cur); cur = ''; } cur = cur ? `${cur}\n${piece}` : piece; };
  for (const para of text.split('\n\n')) {
    for (const line of (para + '\n').split('\n').slice(0, -1).concat(para === '' ? [] : [''])) {
      if (line.length <= MAX) push(line);
      else for (let i = 0; i < line.length; i += MAX) push(line.slice(i, i + MAX));
    }
  }
  if (cur) out.push(cur.replace(/\n+$/, ''));
  return out.map(p => p.replace(/\n{3,}/g, '\n\n').trim()).filter(Boolean);
}

export function createTgBot({db, token, chat, thread = null, site = 'https://agentwild.fun', now = Date.now, fetch: get = globalThis.fetch, log = () => {}}) {
  const topic = thread != null && thread !== '' ? Number(thread) : null;
  const ready = !!(token && chat);
  db.raw.exec('CREATE TABLE IF NOT EXISTS tg_sent (key TEXT NOT NULL, chat TEXT NOT NULL, at INTEGER NOT NULL, msg INTEGER, PRIMARY KEY (key, chat))');
  const hide = s => (token ? String(s).split(token).join('***') : String(s));
  const say = m => log(`tg: ${hide(m)}`);
  let waitUntil = 0, busy = false;

  function entries() {
    const admin = db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'admin_updates'")
      ? db.all('SELECT date, title_en, title_zh, items FROM admin_updates WHERE hidden = 0 ORDER BY id').map(u => ({date: u.date, title: {en: u.title_en, zh: u.title_zh}, items: JSON.parse(u.items)}))
      : [];
    return [...UPDATES.slice().reverse(), ...admin].map((u, i) => ({u, i})).sort((a, b) => a.u.date.localeCompare(b.u.date) || a.i - b.i).map(x => x.u);
  }
  const sent = () => new Set(db.all('SELECT key FROM tg_sent WHERE chat = ?', String(chat)).map(r => r.key));
  if (ready && !db.get('SELECT 1 FROM tg_sent WHERE chat = ? LIMIT 1', String(chat))) {
    const t = now();
    for (const u of entries()) db.run('INSERT OR IGNORE INTO tg_sent (key, chat, at, msg) VALUES (?, ?, ?, NULL)', entryKey(u), String(chat), t);
  }

  async function call(method, body) {
    const r = await get(`https://api.telegram.org/bot${token}/${method}`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    let j = null;
    try { j = await r.json(); } catch { j = null; }
    return {status: r.status, ok: !!j?.ok, result: j?.result, code: j?.error_code ?? r.status, description: j?.description ?? `HTTP ${r.status}`, retry: j?.parameters?.retry_after};
  }
  async function tick() {
    if (!ready || busy || now() < waitUntil) return {sent: 0};
    busy = true;
    let n = 0;
    try {
      const done = sent();
      for (const u of entries()) {
        const key = entryKey(u);
        if (done.has(key)) continue;
        if (n >= PER_TICK) break;
        let msg = null;
        for (const text of parts(entryText(u, site))) {
          let r;
          try { r = await call('sendMessage', {chat_id: chat, ...(topic ? {message_thread_id: topic} : {}), text, parse_mode: 'HTML', link_preview_options: {is_disabled: true}}); } catch (e) { say(`send failed: ${e.message}`); return {sent: n}; }
          if (!r.ok) {
            waitUntil = now() + (r.code === 429 ? (Number(r.retry) || 30) * 1000 : 10 * MIN);
            say(`refused ${r.code}: ${r.description}`);
            return {sent: n};
          }
          msg ??= r.result?.message_id ?? null;
        }
        db.run('INSERT OR IGNORE INTO tg_sent (key, chat, at, msg) VALUES (?, ?, ?, ?)', key, String(chat), now(), msg);
        n++;
        say(`sent ${u.date} ${u.title.en}`);
      }
      return {sent: n};
    } finally { busy = false; }
  }
  async function check() {
    if (!ready) return null;
    const me = await call('getMe', {}), ch = await call('getChat', {chat_id: chat});
    say(me.ok && ch.ok ? `@${me.result.username} posts to ${ch.result.title || ch.result.username || chat}${topic ? `, topic ${topic}` : ''}` : `check: ${me.ok ? '' : `getMe ${me.description} `}${ch.ok ? '' : `getChat ${ch.description}`}`);
    return {bot: me.ok ? me.result.username : null, chat: ch.ok ? (ch.result.title || ch.result.username) : null};
  }
  return {ready, tick, check, entries, _sent: sent};
}

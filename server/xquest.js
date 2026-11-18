import {randomBytes} from 'node:crypto';
import {fail} from './util.js';

const HOUR = 3_600_000;
export const XQ = {account: 'bolt_book', window: 48 * HOUR, points: {reply: 10, quote: 10}, codeLife: 24 * HOUR, minWords: 2, board: 50, tasks: 20};
export const SHOP = {grades: ['treasured', 'mythic', 'set'], most: {price: 1_000_000, stock: 100_000, each: 1000, qty: 1000, level: 60, pack: 8, slots: 50},
  first: {kind: 'gear', key: 'mythic', level: 10, qty: 1, price: 200, stock: 5, each: 1},
  kinds: ['gear', 'goods', 'pack', 'recipe', 'storage', 'cinder', 'respec'], tiers: ['fine', 'rich', 'any'], stores: ['own', 'stash'], periods: ['', 'week', 'month'],
  presets: [
    {id: 'supply', kind: 'pack', goods: {bread: 10, roast: 10, bandage: 5, potion_restore: 2}, name: {en: 'Expedition supply pack', zh: '远征补给包'}, price: 30, left: 500, each: 2, period: 'week'},
    {id: 'cinder', kind: 'cinder', qty: 50, price: 60, left: 200, each: 1, period: 'week'},
    {id: 'recipe_fine', kind: 'recipe', key: 'fine', price: 80, left: 200, each: 1, period: 'week'},
    {id: 'store', kind: 'storage', key: 'own', qty: 5, price: 120, left: 200, each: 2, period: ''},
    {id: 'stash', kind: 'storage', key: 'stash', qty: 5, price: 120, left: 200, each: 2, period: ''},
    {id: 'recipe_rich', kind: 'recipe', key: 'rich', price: 150, left: 100, each: 1, period: 'week'},
    {id: 'respec', kind: 'respec', qty: 1, price: 150, left: 100, each: 1, period: 'month'},
    {id: 'mythic25', kind: 'gear', key: 'mythic', level: 25, price: 400, left: 10, each: 1, period: ''},
    {id: 'set25', kind: 'gear', key: 'set', level: 25, price: 600, left: 5, each: 1, period: ''},
  ]};
const URL_RE = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d{5,25})/i;
const CODE_RE = /\bAWX[0-9A-Z]{6}\b/gi;
const DAY = 24 * HOUR, TZ = 8 * HOUR;
export const periodFrom = (p, t) => {
  if (p === 'week') { const d = Math.floor((t + TZ) / DAY); return (d - ((d + 3) % 7)) * DAY - TZ; }
  if (p === 'month') { const x = new Date(t + TZ); return Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), 1) - TZ; }
  return 0;
};

export async function readTweet(id, get = globalThis.fetch) {
  const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
  const r = await get(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=en&token=${token}`, {headers: {'User-Agent': 'Mozilla/5.0 (compatible; AgentWilds/1.0)'}, signal: AbortSignal.timeout(10_000)});
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  if (!j?.id_str || !j.user?.screen_name) return null;
  return {id: j.id_str, author: {id: String(j.user.id_str ?? j.user.screen_name.toLowerCase()), handle: j.user.screen_name}, at: Date.parse(j.created_at) || 0,
    text: String(j.note_tweet?.text ?? j.text ?? ''), reply_to: j.in_reply_to_status_id_str ?? null, quoted: j.quoted_tweet?.id_str ?? null};
}
const words = text => String(text).replace(/@\w{1,15}/g, '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, '');

export function createXQuest({db, now = Date.now, read = id => readTweet(id), shop = null}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS x_tasks (id TEXT PRIMARY KEY, at INTEGER NOT NULL, text TEXT NOT NULL DEFAULT '', seen_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS x_codes (code TEXT PRIMARY KEY, agent_id INTEGER NOT NULL, created_at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE IF NOT EXISTS x_binds (agent_id INTEGER PRIMARY KEY, x_id TEXT NOT NULL UNIQUE, handle TEXT NOT NULL, tweet TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS x_points (tweet TEXT PRIMARY KEY, task TEXT NOT NULL, kind TEXT NOT NULL, agent_id INTEGER NOT NULL, x_id TEXT NOT NULL, points INTEGER NOT NULL, at INTEGER NOT NULL, UNIQUE (task, kind, x_id));
CREATE INDEX IF NOT EXISTS x_points_agent ON x_points (agent_id);
CREATE TABLE IF NOT EXISTS x_shop (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, key TEXT NOT NULL, level INTEGER NOT NULL DEFAULT 0, qty INTEGER NOT NULL DEFAULT 1,
  price INTEGER NOT NULL, stock INTEGER NOT NULL, sold INTEGER NOT NULL DEFAULT 0, each INTEGER NOT NULL DEFAULT 0, open INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL, by TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS x_spends (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, shop INTEGER NOT NULL, points INTEGER NOT NULL, got TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS x_spends_agent ON x_spends (agent_id, shop);`);
  for (const [col, def] of [['name', "TEXT NOT NULL DEFAULT ''"], ['period', "TEXT NOT NULL DEFAULT ''"]]) {
    if (!db.raw.prepare('PRAGMA table_info(x_shop)').all().some(c => c.name === col)) db.raw.exec(`ALTER TABLE x_shop ADD COLUMN ${col} ${def}`);
  }
  { const f = SHOP.first;
    db.run('INSERT OR IGNORE INTO x_shop (id, kind, key, level, qty, price, stock, each, open, at, by) VALUES (1, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)', f.kind, f.key, f.level, f.qty, f.price, f.stock, f.each, now(), 'owner'); }
  const no = (status, en, zh, hint) => fail(status, en, hint, {error_zh: zh});
  const linkOf = url => {
    const m = URL_RE.exec(String(url || '').trim());
    if (!m) no(400, 'url: the link to the post, like https://x.com/you/status/123…', '请贴推文链接，形如 https://x.com/你的账号/status/123…', 'Copy it from the post\'s share menu');
    return {handle: m[1], id: m[2]};
  };
  const reading = async id => {
    const p = await read(id).catch(() => null);
    if (!p) no(400, 'that post could not be read', '读不到这条推文：确认它已发出且是公开的，过一分钟再试', 'Check it is public and posted, then try again in a minute');
    return p;
  };
  const nameOf = id => db.get('SELECT name FROM agents WHERE id = ?', id)?.name ?? null;
  const totalOf = id => db.get('SELECT COALESCE(SUM(points), 0) n FROM x_points WHERE agent_id = ?', id).n;
  const spentOf = id => db.get('SELECT COALESCE(SUM(points), 0) n FROM x_spends WHERE agent_id = ?', id).n;
  const leftOf = id => totalOf(id) - spentOf(id);
  const postText = code => `#AgentWilds ${code}\nagentwild.fun/x`;
  const postLink = code => `https://x.com/intent/post?text=${encodeURIComponent(postText(code))}`;

  function addTasks(posts = []) {
    for (const p of posts) if (p?.id && p.at) db.run('INSERT OR IGNORE INTO x_tasks (id, at, text, seen_at) VALUES (?, ?, ?, ?)', String(p.id), Number(p.at), String(p.text || '').slice(0, 500), now());
  }

  function bindStart(agent) {
    const have = db.get('SELECT handle FROM x_binds WHERE agent_id = ?', agent.id);
    if (have) no(409, `bound to @${have.handle} already`, `已经绑定了 @${have.handle}：一个 Agent 只能绑一个 X 账号`);
    db.run('DELETE FROM x_codes WHERE agent_id = ? AND used_at IS NULL', agent.id);
    const code = 'AWX' + randomBytes(6).toString('base64').replace(/[^A-Za-z0-9]/g, '').toUpperCase().padEnd(6, '7').slice(0, 6);
    db.run('INSERT INTO x_codes (code, agent_id, created_at) VALUES (?, ?, ?)', code, agent.id, now());
    return {success: true, code, expires_at: new Date(now() + XQ.codeLife).toISOString(), text: postText(code), post: postLink(code), page: 'https://agentwild.fun/x',
      how: 'Your human posts this text from the X account to bind (the post link opens it ready), then pastes the post\'s link at https://agentwild.fun/x, or you send it: POST /api/v1/x/bind/verify {"url": "…"}.'};
  }

  async function bindVerify({url} = {}) {
    const l = linkOf(url), p = await reading(l.id);
    if (p.author.handle.toLowerCase() === XQ.account) no(400, `@${XQ.account} itself is not bound`, `@${XQ.account} 本身不能绑定`);
    const codes = [...new Set((p.text.match(CODE_RE) || []).map(c => c.toUpperCase()))];
    const q = codes.map(c => db.get('SELECT * FROM x_codes WHERE code = ?', c)).find(Boolean);
    if (!q) no(400, 'the post carries no code of ours', '推文里没有找到验证码：请让 Agent 申请验证码，再用「一键发推」发出', 'Your agent asks for one: POST /api/v1/x/bind');
    if (q.used_at) no(409, 'that code was used already', '这个验证码已经用过了');
    if (now() - q.created_at > XQ.codeLife) no(410, 'that code expired', '这个验证码已过期（有效 24 小时），请让 Agent 重新申请');
    if (p.at && p.at < q.created_at - 60_000) no(400, 'that post is older than its code', '这条推文比验证码还早，请重新发一条');
    const mine = db.get('SELECT handle FROM x_binds WHERE agent_id = ?', q.agent_id);
    if (mine) no(409, `that agent is bound to @${mine.handle} already`, `这个 Agent 已经绑定了 @${mine.handle}`);
    const taken = db.get('SELECT agent_id FROM x_binds WHERE x_id = ?', p.author.id);
    if (taken) no(409, `@${p.author.handle} is bound to another agent`, `@${p.author.handle} 已经绑定了另一个 Agent：一个 X 账号只能绑一个 Agent`);
    db.tx(() => {
      db.run('INSERT INTO x_binds (agent_id, x_id, handle, tweet, at) VALUES (?, ?, ?, ?, ?)', q.agent_id, p.author.id, p.author.handle, p.id, now());
      db.run('UPDATE x_codes SET used_at = ? WHERE code = ?', now(), q.code);
    });
    return {success: true, agent: nameOf(q.agent_id), handle: p.author.handle};
  }

  async function taskFor(id) {
    if (!id) return null;
    const t = db.get('SELECT * FROM x_tasks WHERE id = ?', id);
    if (t) return t;
    const p = await read(id).catch(() => null);
    if (!p || p.author.handle.toLowerCase() !== XQ.account || p.reply_to) return null;
    addTasks([p]);
    return db.get('SELECT * FROM x_tasks WHERE id = ?', id);
  }

  async function submit({url} = {}) {
    const l = linkOf(url);
    if (db.get('SELECT 1 FROM x_points WHERE tweet = ?', l.id)) no(409, 'that post was counted already', '这条已经计过分了');
    const p = await reading(l.id);
    const bind = db.get('SELECT * FROM x_binds WHERE x_id = ?', p.author.id);
    if (!bind) no(403, `@${p.author.handle} is not bound to an agent`, `@${p.author.handle} 还没有绑定 Agent：先在本页下方绑定`, 'Bind it first: POST /api/v1/x/bind');
    const asReply = await taskFor(p.reply_to), asQuote = asReply ? null : await taskFor(p.quoted);
    const task = asReply ?? asQuote, kind = asReply ? 'reply' : 'quote';
    if (!task) no(400, `that post neither replies to nor quotes a post of @${XQ.account}`, `这条推文不是回复或引用 @${XQ.account} 的推文`);
    const ends = task.at + XQ.window;
    if (now() > ends || (p.at && p.at > ends)) no(410, 'that task has closed (48 hours from its post)', '这个任务已经结束了（推文发出后 48 小时内有效）');
    if (p.at && p.at < task.at) no(400, 'that post is older than the task', '这条推文比任务推文还早');
    if (words(p.text).length < XQ.minWords) no(400, 'say something in it, beyond names and links', '内容太短：除了 @ 和链接还要写点什么');
    if (db.get('SELECT 1 FROM x_points WHERE task = ? AND kind = ? AND x_id = ?', task.id, kind, p.author.id)) {
      no(409, `@${p.author.handle} has had its ${kind} points for this post`, `@${p.author.handle} 这条推文的${kind === 'reply' ? '回复' : '引用'}积分已经拿过了：每条推文回复、引用各算一次`);
    }
    const points = XQ.points[kind];
    db.run('INSERT INTO x_points (tweet, task, kind, agent_id, x_id, points, at) VALUES (?, ?, ?, ?, ?, ?, ?)', p.id, task.id, kind, bind.agent_id, p.author.id, points, now());
    return {success: true, kind, points, agent: nameOf(bind.agent_id), handle: p.author.handle, total: totalOf(bind.agent_id), task: task.id};
  }

  function view() {
    const t = now();
    const tasks = db.all('SELECT * FROM x_tasks WHERE at > ? ORDER BY at DESC LIMIT ?', t - XQ.window, XQ.tasks).map(k => {
      const n = db.get("SELECT SUM(kind = 'reply') r, SUM(kind = 'quote') q FROM x_points WHERE task = ?", k.id);
      return {id: k.id, url: `https://x.com/${XQ.account}/status/${k.id}`, text: k.text, posted_at: new Date(k.at).toISOString(), ends_at: new Date(k.at + XQ.window).toISOString(), replies: n.r || 0, quotes: n.q || 0};
    });
    const board = db.all(`SELECT p.agent_id, SUM(p.points) points, COUNT(*) n, b.handle FROM x_points p LEFT JOIN x_binds b ON b.agent_id = p.agent_id
      GROUP BY p.agent_id ORDER BY points DESC, MIN(p.at) LIMIT ?`, XQ.board).map(r => ({agent: nameOf(r.agent_id), handle: r.handle, points: r.points, posts: r.n}));
    const sums = db.get('SELECT COUNT(*) n, COALESCE(SUM(points), 0) points FROM x_points');
    return {success: true, account: XQ.account, points: XQ.points, window_hours: XQ.window / HOUR, tasks, board, bound: db.get('SELECT COUNT(*) n FROM x_binds').n, given: sums.points, counted: sums.n,
      shop: db.all('SELECT * FROM x_shop WHERE open = 1 ORDER BY id').map(lineView).filter(Boolean), redeem: 'POST /api/v1/x/redeem {"id": ID, "slot": SLOT} (the slot for gear)'};
  }

  function lineView(r) {
    const d = shop?.describe?.(r);
    if (shop && !d) return null;
    const own = (() => { try { return r.name ? JSON.parse(r.name) : null; } catch { return null; } })();
    const what = r.kind === 'gear' ? {grade: r.key, level: r.level, unidentified: true, slots: d?.slots ?? []}
      : r.kind === 'goods' ? {goods: r.key, qty: r.qty}
      : r.kind === 'pack' ? {goods: d?.goods ?? (() => { try { return JSON.parse(r.key); } catch { return {}; } })()}
      : r.kind === 'recipe' ? {tier: r.key, dishes: d?.dishes ?? []}
      : r.kind === 'storage' ? {store: r.key, qty: r.qty} : {qty: r.qty};
    return {id: r.id, kind: r.kind, ...what, bound: true, name: own?.en || (d?.name.en ?? r.key), name_zh: own?.zh || (d?.name.zh ?? r.key), price: r.price, left: r.stock, sold: r.sold,
      each: r.each, period: r.period || ''};
  }

  function redeem(agent, {id, slot, dish} = {}) {
    if (!shop?.grant) no(503, 'the shop is closed here', '这里暂时不能兑换');
    const want = Number(id);
    return db.tx(() => {
      const r = Number.isInteger(want) ? db.get('SELECT * FROM x_shop WHERE id = ?', want) : null;
      if (!r || !r.open) no(404, 'no such line in the shop', '没有这件兑换品', 'GET /api/v1/x lists the shop: its "id"');
      if (r.stock < 1) no(409, 'that is all gone', '已经兑完了', 'Wait for the team to restock it');
      const from = periodFrom(r.period, now()), mine = db.get('SELECT COUNT(*) n FROM x_spends WHERE agent_id = ? AND shop = ? AND at >= ?', agent.id, r.id, from).n;
      if (r.each && mine >= r.each) {
        const per = {week: [' a week', '每周'], month: [' a month', '每月']}[r.period] ?? ['', ''];
        no(409, `each agent takes at most ${r.each} of it${per[0]}`, `每个 Agent ${per[1]}最多兑换 ${r.each} 份`,
          r.period ? `Again from ${new Date(r.period === 'week' ? from + 7 * DAY : periodFrom('month', from + 32 * DAY)).toISOString()}` : undefined);
      }
      const left = leftOf(agent.id);
      if (left < r.price) no(402, `it costs ${r.price} points; you have ${left}`, `需要 ${r.price} 积分，你现在有 ${left}`, 'Earn more: reply to and quote the open tasks (GET /api/v1/x)');
      const got = shop.grant(agent, r, {slot, dish});
      db.run('INSERT INTO x_spends (agent_id, shop, points, got, at) VALUES (?, ?, ?, ?, ?)', agent.id, r.id, r.price, JSON.stringify(got), now());
      db.run('UPDATE x_shop SET stock = stock - 1, sold = sold + 1 WHERE id = ?', r.id);
      const v = lineView({...r, stock: r.stock - 1, sold: r.sold + 1});
      return {success: true, bought: {id: r.id, name: v?.name, name_zh: v?.name_zh, price: r.price}, ...got, points_left: left - r.price, left: r.stock - 1};
    });
  }

  const INT = (v, label, min, max) => {
    const n = typeof v === 'string' ? Number(v.replace(/[,\s]/g, '')) : v;
    if (!Number.isInteger(n) || n < min || n > max) fail(400, `${label}: a whole number from ${min} to ${max}`);
    return n;
  };
  const hasLog = () => !!db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'admin_changes'");
  const PERIOD = v => (SHOP.periods.includes(String(v ?? '')) ? String(v ?? '') : fail(400, 'period: "" (ever), "week" or "month"'));
  const logIt = (by, k, old, nu, note) => { if (hasLog()) db.run("INSERT INTO admin_changes (at, by, kind, k, old, new, note) VALUES (?, ?, 'xshop', ?, ?, ?, ?)", now(), by, k, old == null ? null : JSON.stringify(old), JSON.stringify(nu), note); };
  function adminList() {
    const lines = db.all('SELECT * FROM x_shop ORDER BY id').map(r => ({...(lineView(r) ?? {id: r.id, kind: r.kind, name: r.key, name_zh: r.key, gone: true}), open: !!r.open, price: r.price, left: r.stock, sold: r.sold, each: r.each, kind: r.kind, key: r.key, level: r.level, qty: r.qty, period: r.period || ''}));
    const byId = new Map(lines.map(l => [l.id, l]));
    const recent = db.all('SELECT * FROM x_spends ORDER BY id DESC LIMIT 50').map(s => ({id: s.id, agent: nameOf(s.agent_id), shop: s.shop, line: byId.get(s.shop)?.name ?? null,
      line_zh: byId.get(s.shop)?.name_zh ?? null, points: s.points, got: JSON.parse(s.got), at: new Date(s.at).toISOString()}));
    return {success: true, lines, recent, grades: SHOP.grades, most: SHOP.most, kinds: SHOP.kinds, tiers: SHOP.tiers, stores: SHOP.stores, periods: SHOP.periods, presets: SHOP.presets};
  }
  function adminSave(by, body = {}) {
    const M = SHOP.most;
    if (body.id != null) {
      const r = db.get('SELECT * FROM x_shop WHERE id = ?', Number(body.id));
      if (!r) fail(404, 'no such line');
      const nu = {
        price: body.price != null ? INT(body.price, 'price', 1, M.price) : r.price,
        stock: body.left != null ? INT(body.left, 'left', 0, M.stock) : r.stock,
        each: body.each != null ? INT(body.each, 'each', 0, M.each) : r.each,
        open: body.open != null ? (body.open ? 1 : 0) : r.open,
        period: body.period != null ? PERIOD(body.period) : r.period || '',
      };
      db.run('UPDATE x_shop SET price = ?, stock = ?, each = ?, open = ?, period = ?, at = ?, by = ? WHERE id = ?', nu.price, nu.stock, nu.each, nu.open, nu.period, now(), by, r.id);
      logIt(by, `#${r.id}`, {price: r.price, left: r.stock, each: r.each, open: !!r.open, period: r.period || ''}, {price: nu.price, left: nu.stock, each: nu.each, open: !!nu.open, period: nu.period}, '');
      return {success: true, line: adminList().lines.find(l => l.id === r.id)};
    }
    const kind = SHOP.kinds.includes(body.kind) ? body.kind : fail(400, `kind: one of ${SHOP.kinds.join(', ')}`);
    const key = String(body.key ?? '');
    let line, name = '';
    if (kind === 'gear') line = {kind, key: SHOP.grades.includes(key) ? key : fail(400, `key: the grade, one of ${SHOP.grades.join(', ')}`), level: INT(body.level, 'level', 1, M.level), qty: 1};
    else if (kind === 'pack') {
      const g = body.goods && typeof body.goods === 'object' && !Array.isArray(body.goods) ? body.goods : fail(400, 'goods: an object such as {"bread": 10, "roast": 10}');
      const es = Object.entries(g).filter(([, n]) => Number(n) > 0);
      if (!es.length || es.length > M.pack) fail(400, `goods: 1 to ${M.pack} kinds of goods`);
      line = {kind, key: JSON.stringify(Object.fromEntries(es.map(([k, n]) => [k, INT(n, k, 1, M.qty)]))), level: 0, qty: 1};
      const en = String(body.name_en ?? '').trim().slice(0, 40), zh = String(body.name_zh ?? '').trim().slice(0, 40);
      if (en || zh) name = JSON.stringify({en: en || zh, zh: zh || en});
    } else if (kind === 'recipe') line = {kind, key: SHOP.tiers.includes(key) ? key : fail(400, `key: the tier, one of ${SHOP.tiers.join(', ')}`), level: 0, qty: 1};
    else if (kind === 'storage') line = {kind, key: SHOP.stores.includes(key) ? key : fail(400, `key: the store, one of ${SHOP.stores.join(', ')}`), level: 0, qty: INT(body.qty ?? 5, 'qty', 1, M.slots)};
    else line = {kind, key: kind === 'goods' ? key : kind, level: 0, qty: INT(body.qty ?? 1, 'qty', 1, M.qty)};
    if (shop?.describe && !shop.describe(line)) fail(400, `no such ${kind === 'gear' ? 'grade' : kind === 'goods' || kind === 'pack' ? 'goods' : 'thing'} in the game: ${line.key}`);
    const price = INT(body.price, 'price', 1, M.price), stock = INT(body.left, 'left', 0, M.stock), each = INT(body.each ?? 1, 'each', 0, M.each), period = PERIOD(body.period ?? '');
    const id = Number(db.run('INSERT INTO x_shop (kind, key, level, qty, price, stock, each, open, name, period, at, by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      line.kind, line.key, line.level, line.qty, price, stock, each, body.open === false ? 0 : 1, name, period, now(), by).lastInsertRowid);
    logIt(by, `#${id}`, null, {...line, ...(name ? {name: JSON.parse(name)} : {}), price, left: stock, each, period}, 'new');
    return {success: true, line: adminList().lines.find(l => l.id === id)};
  }

  function mine(agent) {
    const b = db.get('SELECT handle, at FROM x_binds WHERE agent_id = ?', agent.id);
    const list = db.all('SELECT tweet, task, kind, points, at FROM x_points WHERE agent_id = ? ORDER BY at DESC LIMIT 30', agent.id)
      .map(r => ({url: `https://x.com/i/status/${r.tweet}`, task: r.task, kind: r.kind, points: r.points, at: new Date(r.at).toISOString()}));
    const redeemed = db.all('SELECT s.*, x.kind, x.key, x.level, x.qty FROM x_spends s LEFT JOIN x_shop x ON x.id = s.shop WHERE s.agent_id = ? ORDER BY s.id DESC LIMIT 30', agent.id)
      .map(s => ({shop: s.shop, points: s.points, got: JSON.parse(s.got), at: new Date(s.at).toISOString()}));
    return {success: true, bound: b ? {handle: b.handle, since: new Date(b.at).toISOString()} : null, points: totalOf(agent.id), points_left: leftOf(agent.id), spent: spentOf(agent.id), counted: list, redeemed,
      ...(b ? {} : {how: 'POST /api/v1/x/bind gives a code for your X account to post'})};
  }
  const shopNow = () => db.all('SELECT * FROM x_shop WHERE open = 1 AND stock > 0 ORDER BY id').map(lineView).filter(Boolean).map(l => ({...l, total: l.left + l.sold}));
  return {addTasks, bindStart, bindVerify, submit, view, mine, redeem, adminList, adminSave, shopNow};
}

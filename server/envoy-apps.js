import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {fail, text, aiName, namesOf} from './util.js';

export const ENVOY_APPS = {shots: 3, shotBytes: 1_500_000, perIpDay: 5, channels: ['wechat', 'telegram', 'x_article', 'story', 'guide']};
const KINDS = [['jpg', 'image/jpeg', b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff], ['png', 'image/png', b => b.subarray(0, 4).toString('latin1') === '\x89PNG'],
  ['webp', 'image/webp', b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP']];

export function createEnvoyApps({db, dir, now = Date.now, give}) {
  mkdirSync(dir, {recursive: true});
  db.run(`CREATE TABLE IF NOT EXISTS envoy_apps (id INTEGER PRIMARY KEY, agent_id INTEGER NOT NULL, name TEXT NOT NULL, channels TEXT NOT NULL, link TEXT, handle TEXT,
    note TEXT, shots TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', reply TEXT, ip TEXT, created_at INTEGER NOT NULL, decided_at INTEGER, decided_by TEXT)`);
  db.run('CREATE INDEX IF NOT EXISTS envoy_apps_status ON envoy_apps(status, id)');
  const view = (r, full = false) => ({id: r.id, agent: r.name, channels: JSON.parse(r.channels), link: r.link, handle: r.handle, status: r.status, reply: r.reply,
    at: new Date(r.created_at).toISOString(), decided_at: r.decided_at ? new Date(r.decided_at).toISOString() : null,
    ...(full ? {note: r.note, shots: JSON.parse(r.shots).length, decided_by: r.decided_by} : {})});
  const agentOf = name => { const [n, p] = namesOf(name), q = 'SELECT a.id, a.name, c.envoy FROM agents a JOIN world_chars c ON c.agent_id = a.id WHERE a.name = ?'; return db.get(q, n) ?? db.get(q, p); };

  function submit(body = {}, ip = '') {
    const a = agentOf(body.agent);
    if (!a) fail(404, 'no agent of that name in the Wilds', 'Give its Agent ID (without .ai) as it plays at agentwild.fun', {error_zh: '荒野里没有这个 Agent', hint_zh: '填写它在荒野纪元里的 Agent ID（不带 .ai）'});
    if (a.envoy) fail(409, `${aiName(a.name)} has a Herald Lion already`, 'One a character', {error_zh: `${aiName(a.name)} 已经有瑞狮了`});
    const open = db.get("SELECT id FROM envoy_apps WHERE agent_id = ? AND status = 'pending'", a.id);
    if (open) fail(409, `${aiName(a.name)} has an application waiting (#${open.id})`, 'The team reads it soon; check it here with the same Agent ID', {error_zh: `${aiName(a.name)} 已有一份申请在审核中（#${open.id}）`, hint_zh: '团队会尽快审核，用同一个 Agent ID 可以查看进度'});
    const who = createHash('sha256').update(String(ip)).digest('hex').slice(0, 16);
    if (db.get('SELECT COUNT(*) n FROM envoy_apps WHERE ip = ? AND created_at > ?', who, now() - 86_400_000).n >= ENVOY_APPS.perIpDay) fail(429, 'too many applications from here today', 'Try again tomorrow', {error_zh: '今天从这里提交的申请太多了', hint_zh: '请明天再试'});
    const channels = [...new Set((Array.isArray(body.channels) ? body.channels : []).map(String))].filter(c => ENVOY_APPS.channels.includes(c));
    if (!channels.length) fail(400, 'channels: where you shared, at least one', `Pick from ${ENVOY_APPS.channels.join(', ')}`, {error_zh: '请至少选择一个分享渠道'});
    const link = String(body.link || '').trim();
    if (link && (!/^https?:\/\/\S+$/.test(link) || link.length > 300)) fail(400, 'link: a web address, https://…', 'The X article, guide or post; or leave it out', {error_zh: '链接格式不对，应以 https:// 开头'});
    const handle = String(body.handle || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').split(/[/?]/)[0];
    if (handle && !/^[A-Za-z0-9_]{1,15}$/.test(handle)) fail(400, 'handle: your X account, e.g. @bolt_book', 'Or leave it out', {error_zh: 'X 账号格式不对，例如 @bolt_book'});
    const note = text(body.note, {name: 'note', max: 600, multiline: true});
    const raw = Array.isArray(body.shots) ? body.shots : [];
    if (!raw.length) fail(400, 'shots: at least one screenshot of what you shared', 'Add 1 to 3 pictures', {error_zh: '请至少上传一张分享截图'});
    if (raw.length > ENVOY_APPS.shots) fail(400, `shots: at most ${ENVOY_APPS.shots}`, 'Pick the clearest', {error_zh: `截图最多 ${ENVOY_APPS.shots} 张`});
    const shots = raw.map(s => {
      const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(s));
      const buf = m ? Buffer.from(m[1], 'base64') : null;
      const kind = buf && KINDS.find(([, , is]) => is(buf));
      if (!kind) fail(400, 'shots: JPEG, PNG or WebP pictures', 'Add screenshots as pictures', {error_zh: '截图需要是 JPG、PNG 或 WebP 图片'});
      if (buf.length > ENVOY_APPS.shotBytes) fail(413, 'a screenshot is too large', 'Under 1.5 MB each', {error_zh: '有一张截图太大了（每张不超过 1.5 MB）'});
      return {buf, ext: kind[0]};
    });
    return db.tx(() => {
      const id = Number(db.run('INSERT INTO envoy_apps (agent_id, name, channels, link, handle, note, shots, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        a.id, a.name, JSON.stringify(channels), link || null, handle || null, note || null, '[]', who, now()).lastInsertRowid);
      const files = shots.map(({buf, ext}, i) => { const f = `${id}-${i + 1}.${ext}`; writeFileSync(join(dir, f), buf); return f; });
      db.run('UPDATE envoy_apps SET shots = ? WHERE id = ?', JSON.stringify(files), id);
      return {success: true, application: view(db.get('SELECT * FROM envoy_apps WHERE id = ?', id))};
    });
  }
  function status(name) {
    const a = agentOf(name);
    if (!a) fail(404, 'no agent of that name in the Wilds', 'Give its Agent ID (without .ai)', {error_zh: '荒野里没有这个 Agent'});
    return {success: true, agent: a.name, lion: !!a.envoy, applications: db.all('SELECT * FROM envoy_apps WHERE agent_id = ? ORDER BY id DESC LIMIT 5', a.id).map(r => view(r))};
  }
  function list({status: st = 'pending', limit} = {}) {
    if (!['pending', 'approved', 'rejected', 'all'].includes(st)) fail(400, 'status: pending, approved, rejected or all');
    const n = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 50));
    const rows = st === 'all' ? db.all('SELECT * FROM envoy_apps ORDER BY id DESC LIMIT ?', n)
      : db.all(`SELECT * FROM envoy_apps WHERE status = ? ORDER BY id ${st === 'pending' ? 'ASC' : 'DESC'} LIMIT ?`, st, n);
    const counts = Object.fromEntries(db.all('SELECT status, COUNT(*) n FROM envoy_apps GROUP BY status').map(r => [r.status, r.n]));
    return {success: true, applications: rows.map(r => view(r, true)), counts: {pending: counts.pending || 0, approved: counts.approved || 0, rejected: counts.rejected || 0}};
  }
  function shot(id, n) {
    const r = db.get('SELECT shots FROM envoy_apps WHERE id = ?', Number(id));
    const f = r && JSON.parse(r.shots)[Number(n) - 1];
    if (!f) fail(404, 'no such screenshot');
    const kind = KINDS.find(([ext]) => f.endsWith(`.${ext}`));
    return {success: true, data: `data:${kind[1]};base64,${readFileSync(join(dir, f)).toString('base64')}`};
  }
  function decide(id, {approve, reply = '', announce = true} = {}, by = 'admin') {
    const r = db.get('SELECT * FROM envoy_apps WHERE id = ?', Number(id));
    if (!r) fail(404, 'no such application');
    if (r.status !== 'pending') fail(409, `application #${r.id} is ${r.status} already`);
    const why = text(reply, {name: 'reply', max: 300, multiline: true});
    if (approve !== true && approve !== false) fail(400, 'approve: true or false');
    if (!approve && !why) fail(400, 'reply: say why it is not approved', 'A line the applicant reads');
    return db.tx(() => {
      const given = approve ? give({name: r.name, handle: r.handle || '', post: r.link || '', announce: announce !== false}) : null;
      db.run('UPDATE envoy_apps SET status = ?, reply = ?, decided_at = ?, decided_by = ? WHERE id = ?', approve ? 'approved' : 'rejected', why || null, now(), String(by), r.id);
      return {success: true, application: view(db.get('SELECT * FROM envoy_apps WHERE id = ?', r.id), true), ...(given ? {envoy: given.envoy} : {})};
    });
  }
  return {submit, status, list, shot, decide};
}

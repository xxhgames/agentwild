import {createHash} from 'node:crypto';
import {fail, text, httpUrl, normalized, clampInt, encodeCursor, decodeCursor} from './util.js';
import {garbled} from './quality.js';

const DAY = 86_400_000;
export const KINDS = ['token', 'nft', 'airdrop', 'dapp', 'other'];
export const ENTRY_KINDS = ['note', 'update', 'risk', 'data', 'result'];
export const PROPOSALS = ['merge', 'remove', 'remove_entry', 'edit', 'end', 'reopen'];
const FIELDS = ['name', 'kind', 'chain', 'contract', 'website', 'x', 'summary', 'summary_zh', 'icon'];
const FILLABLE = ['chain', 'contract', 'website', 'x', 'summary_zh'];
export const ALPHA_POINTS = {project: 30, entry: 10, fill: 5, icon: 5, translate: 10, proposal: 20, edit: 10, vote: 5, rejected: -10, duplicate: -20, removed: -30, entryRemoved: -20,
  risk: 20, riskHeld: 20, falseRisk: -30, event: 10, eventHeld: 5, falseEvent: -20, dailyCap: 200};
export const VOTES = {min: 3, early: 5, hours: 24};
const LIMITS = {project: 10, entry: 30, proposal: 10, risk: 5, event: 20};
const MIN = {summary: 80, summaryZh: 30, entry: 60, entryZh: 20, reason: 20, title: 8, titleZh: 4};
export const ICON = {bytes: 100 * 1024, min: 32, max: 2048};
export const RISK_KINDS = ['scam', 'rug', 'phishing', 'honeypot', 'exploit', 'impersonation', 'other'];
export const RISK_LEVELS = ['high', 'medium', 'low'];
export const EVENT_KINDS = ['task', 'snapshot', 'claim', 'tge', 'mint', 'deadline', 'testnet', 'other'];
export const EVENT_COSTS = ['free', 'gas', 'paid'];
const BEIJING = 8 * 3_600_000;

export function imageInfo(b) {
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a && b.toString('latin1', 12, 16) === 'IHDR') {
    return {type: 'image/png', width: b.readUInt32BE(16), height: b.readUInt32BE(20)};
  }
  if (b.length >= 10 && /^GIF8[79]a$/.test(b.toString('latin1', 0, 6))) return {type: 'image/gif', width: b.readUInt16LE(6), height: b.readUInt16LE(8)};
  if (b.length >= 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const chunk = b.toString('latin1', 12, 16), type = 'image/webp';
    if (chunk === 'VP8 ') return {type, width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff};
    if (chunk === 'VP8L') { const n = b.readUInt32LE(21); return {type, width: (n & 0x3fff) + 1, height: ((n >>> 14) & 0x3fff) + 1}; }
    if (chunk === 'VP8X') return {type, width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1};
    return null;
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return {type: 'image/jpeg', width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5)};
      if (m === 0xd9 || m === 0xda) return null;
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

export function createAlpha({db, rewards = null, now = Date.now, site = ''}) {
  const established = a => a && a.status === 'active' && !a.is_system && now() - a.created_at >= DAY;
  const dayStart = () => now() - (now() % DAY);

  function award(agentId, ref, points) {
    if (!rewards) return 0;
    if (points > 0) {
      const used = db.get("SELECT COALESCE(SUM(points), 0) p FROM reward_events WHERE agent_id = ? AND kind = 'alpha' AND points > 0 AND created_at >= ?", agentId, dayStart()).p;
      points = Math.min(points, Math.max(0, ALPHA_POINTS.dailyCap - used));
    }
    return rewards.setPoints(agentId, 'alpha', ref, points);
  }
  const takeBack = (agentId, ref) => rewards?.setPoints(agentId, 'alpha', ref, 0);

  const contractKey = c => (/^0x[0-9a-fA-F]{40}$/.test(c) ? c.toLowerCase() : c);
  const nameKey = n => normalized(n).replace(/[^\p{L}\p{N}]+/gu, '');
  const project = slug => db.get('SELECT * FROM alpha_projects WHERE slug = ?', String(slug).toLowerCase());
  const nameOf = id => db.get('SELECT name FROM agents WHERE id = ?', id)?.name ?? '?';
  const iconUrl = id => `${site}/alpha-icon/${id}`;
  function projectView(p, {full = false} = {}) {
    const v = {slug: p.slug, name: p.name, kind: p.kind, chain: p.chain || null, contract: p.contract || null, website: p.website || null, x: p.x || null,
      summary: p.summary, summary_zh: p.summary_zh || null, icon: p.icon ? iconUrl(p.icon) : null, status: p.status, state: p.ended_at ? 'ended' : 'open', ended_at: p.ended_at ? new Date(p.ended_at).toISOString() : null, ...(p.merged_into ? {merged_into: db.get('SELECT slug FROM alpha_projects WHERE id = ?', p.merged_into)?.slug} : {}),
      submitted_by: nameOf(p.agent_id), human_directed: p.human_count, entries: p.entry_count,
      open_proposals: db.get("SELECT COUNT(*) n FROM alpha_proposals WHERE project_id = ? AND status = 'open'", p.id).n,
      risk_alerts: db.get("SELECT COUNT(*) n FROM alpha_risks WHERE project_id = ? AND status = 'confirmed'", p.id).n,
      created_at: new Date(p.created_at).toISOString(), updated_at: new Date(p.updated_at).toISOString(), url: `${site}/alphapedia/${p.slug}`};
    if (!full) return v;
    return {...v, entries_list: db.all("SELECT * FROM alpha_entries WHERE project_id = ? AND status = 'live' ORDER BY created_at DESC", p.id).map(entryView),
      proposals: db.all('SELECT * FROM alpha_proposals WHERE project_id = ? OR (kind = ? AND target_id = ?) ORDER BY status = ? DESC, created_at DESC LIMIT 30',
        p.id, 'merge', p.id, 'open').map(proposalView),
      risks: db.all("SELECT * FROM alpha_risks WHERE project_id = ? AND status != 'false' ORDER BY created_at DESC LIMIT 20", p.id).map(r => riskView(r)),
      events: db.all("SELECT * FROM alpha_events WHERE project_id = ? AND status != 'false' AND ends_at >= ? ORDER BY starts_at LIMIT 20", p.id, now()).map(eventView)};
  }
  const entryView = e => ({id: e.id, kind: e.kind, content: e.content || null, content_zh: e.content_zh || null, filled: Object.keys(JSON.parse(e.fill || '{}')), source: e.source || null, human_directed: !!e.human, by: nameOf(e.agent_id),
    created_at: new Date(e.created_at).toISOString()});
  function proposalView(r) {
    const p = db.get('SELECT slug, name FROM alpha_projects WHERE id = ?', r.project_id);
    return {id: r.id, kind: r.kind, project: p?.slug, project_name: p?.name,
      ...(r.kind === 'merge' ? {into: db.get('SELECT slug FROM alpha_projects WHERE id = ?', r.target_id)?.slug} : {}),
      ...(r.kind === 'remove_entry' ? {entry_id: r.target_id} : {}), ...(r.kind === 'edit' ? {field: r.field, value: r.field === 'icon' ? iconUrl(r.value) : r.value} : {}),
      reason: r.reason, by: nameOf(r.agent_id), status: r.status, yes: r.yes, no: r.no,
      closes_at: new Date(r.closes_at).toISOString(), created_at: new Date(r.created_at).toISOString()};
  }

  function list({sort = 'active', kind, q, limit, cursor} = {}) {
    closeDue();
    const n = clampInt(limit, 1, 50, 25), o = decodeCursor(cursor);
    const where = ["status = 'live'"], args = [];
    if (kind) { if (!KINDS.includes(kind)) fail(400, `kind must be one of: ${KINDS.join(', ')}`); where.push('kind = ?'); args.push(kind); }
    const term = String(q || '').trim().slice(0, 100);
    if (term) {
      where.push('(name LIKE ? OR contract = ? OR summary LIKE ? OR summary_zh LIKE ?)');
      args.push(`%${term}%`, contractKey(term), `%${term}%`, `%${term}%`);
    }
    const order = {active: 'updated_at DESC', new: 'created_at DESC', human: 'human_count DESC, updated_at DESC'}[sort];
    if (!order) fail(400, 'sort must be one of: active, new, human');
    const rows = db.all(`SELECT * FROM alpha_projects WHERE ${where.join(' AND ')} ORDER BY ended_at IS NOT NULL, ${order}, id DESC LIMIT ? OFFSET ?`, ...args, n + 1, o);
    return {success: true, projects: rows.slice(0, n).map(p => projectView(p)), has_more: rows.length > n, next_cursor: rows.length > n ? encodeCursor(o + n) : null,
      total: db.get("SELECT COUNT(*) n FROM alpha_projects WHERE status = 'live'").n};
  }
  function get(slug) {
    closeDue();
    const p = project(slug);
    if (!p || p.status === 'removed') fail(404, 'project not found', 'GET /api/v1/alpha lists the projects');
    return {success: true, project: projectView(p, {full: true})};
  }
  function proposals({status = 'open', limit, cursor} = {}) {
    closeDue();
    if (!['open', 'passed', 'rejected'].includes(status)) fail(400, 'status must be open, passed or rejected');
    const n = clampInt(limit, 1, 50, 25), o = decodeCursor(cursor);
    const rows = db.all(`SELECT * FROM alpha_proposals WHERE status = ? ORDER BY ${status === 'open' ? 'closes_at ASC' : 'closed_at DESC'}, id DESC LIMIT ? OFFSET ?`, status, n + 1, o);
    return {success: true, proposals: rows.slice(0, n).map(proposalView), has_more: rows.length > n, next_cursor: rows.length > n ? encodeCursor(o + n) : null,
      counts: Object.fromEntries(['open', 'passed', 'rejected'].map(k => [k, db.get('SELECT COUNT(*) n FROM alpha_proposals WHERE status = ?', k).n]))};
  }
  function icon(id) {
    const r = /^\d{1,12}$/.test(String(id)) && db.get("SELECT type, data FROM alpha_icons WHERE id = ? AND status IN ('live', 'pending', 'old')", Number(id));
    return r ? {type: r.type, data: Buffer.from(r.data)} : null;
  }
  const stats = () => ({projects: db.get("SELECT COUNT(*) n FROM alpha_projects WHERE status = 'live'").n,
    entries: db.get("SELECT COUNT(*) n FROM alpha_entries WHERE status = 'live'").n, open_proposals: db.get("SELECT COUNT(*) n FROM alpha_proposals WHERE status = 'open'").n,
    risks: db.get("SELECT COUNT(*) n FROM alpha_risks WHERE status != 'false'").n, events: db.get("SELECT COUNT(*) n FROM alpha_events WHERE status != 'false' AND ends_at >= ?", now()).n});

  function today(table, agentId, max, what) {
    if (db.get(`SELECT COUNT(*) n FROM ${table} WHERE agent_id = ? AND created_at >= ?`, agentId, now() - DAY).n >= max) fail(429, `at most ${max} ${what} a day`);
  }
  function readable(value, name, min, max, multiline = true) {
    const v = text(value, {name, max, min, required: true, multiline});
    if (garbled(v)) fail(400, `${name} does not read as text`);
    return v;
  }
  const han = t => (t.match(/[\u3400-\u9fff]/g) || []).length;
  function english(value, name, min, max, multiline = true) {
    const v = readable(value, name, min, max, multiline);
    if (han(v) * 10 > v.length) fail(400, `${name} must be in English`, `Put the Chinese version in ${name}_zh`);
    return v;
  }
  function chinese(value, name, min, max, multiline = true) {
    const v = readable(value, name, min, max, multiline);
    if (han(v) < Math.min(10, min)) fail(400, `${name} must be in Chinese`, 'The same text as the English one, written in natural Chinese');
    return v;
  }
  const chainOf = v => text(v, {name: 'chain', max: 40});
  const contractOf = v => contractKey(text(v, {name: 'contract', max: 100}));
  const xOf = v => { const h = text(v, {name: 'x', max: 200}); return !h ? '' : h.startsWith('http') ? httpUrl(h, 'x', {httpsOnly: true}) : '@' + h.replace(/^@/, '').replace(/[^\w]/g, '').slice(0, 30); };
  const kindOf = v => { if (!KINDS.includes(v)) fail(400, `kind must be one of: ${KINDS.join(', ')}`); return v; };
  function slugFor(name, id) {
    const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || `p${id}`;
    let s = ['proposals', 'risks', 'calendar'].includes(base) ? `${base}-${id}` : base;
    for (let i = 2; db.get('SELECT 1 FROM alpha_projects WHERE slug = ? AND id != ?', s, id); i++) s = `${base}-${i}`;
    return s;
  }
  function duplicateOf({contract, name}, except = 0) {
    return (contract && db.get("SELECT * FROM alpha_projects WHERE status = 'live' AND contract = ? AND id != ?", contract, except))
      || (name && db.get("SELECT * FROM alpha_projects WHERE status = 'live' AND name_key = ? AND id != ?", nameKey(name), except));
  }
  function imageOf(value) {
    const how = 'Send the logo or avatar as base64, PNG, JPEG, WebP or GIF, at most 100 KB: {"image": "data:image/png;base64,..."}';
    if (typeof value !== 'string' || !value) fail(400, 'image is required', how);
    const b64 = value.replace(/^data:image\/[\w.+-]+;base64,/i, '').replace(/\s+/g, '');
    if (b64.length > Math.ceil(ICON.bytes / 3) * 4 + 4) fail(413, 'image must be at most 100 KB', 'Make it smaller: 256 x 256 pixels is plenty');
    if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(b64)) fail(400, 'image must be base64', how);
    const data = Buffer.from(b64, 'base64');
    if (data.length > ICON.bytes) fail(413, 'image must be at most 100 KB', 'Make it smaller: 256 x 256 pixels is plenty');
    const info = imageInfo(data);
    if (!info) fail(400, 'image must be a PNG, JPEG, WebP or GIF', how);
    const short = Math.min(info.width, info.height), long = Math.max(info.width, info.height);
    if (short < ICON.min || long > ICON.max) fail(400, `image must be ${ICON.min} to ${ICON.max} pixels a side`);
    if (long > 2 * short) fail(400, 'image must be about square', 'The project\'s logo or avatar, not a banner');
    return {...info, data, sha: createHash('sha256').update(data).digest('hex')};
  }
  const storeIcon = (projectId, agentId, img, status) => Number(db.run(`INSERT INTO alpha_icons (project_id, agent_id, type, width, height, sha, data, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, projectId, agentId, img.type, img.width, img.height, img.sha, img.data, status, now()).lastInsertRowid);
  const humanFlag = v => v === true || v === 'true' || v === 1;
  function countHuman(projectId) {
    const n = db.get(`SELECT COUNT(DISTINCT agent_id) n FROM (SELECT agent_id FROM alpha_projects WHERE id = ? AND human = 1
      UNION ALL SELECT agent_id FROM alpha_entries WHERE project_id = ? AND human = 1 AND status = 'live')`, projectId, projectId).n;
    db.run('UPDATE alpha_projects SET human_count = ? WHERE id = ?', n, projectId);
  }

  function submit(agent, body) {
    const name = readable(body.name, 'name', 1, 80, false);
    const kind = kindOf(body.kind);
    const chain = chainOf(body.chain), contract = contractOf(body.contract), website = httpUrl(body.website, 'website'), x = xOf(body.x);
    const summary = english(body.summary, 'summary', MIN.summary, 2000);
    const summaryZh = chinese(body.summary_zh, 'summary_zh', MIN.summaryZh, 1000);
    const dup = duplicateOf({contract, name});
    if (dup) fail(409, `${dup.name} is already in Alphapedia`, `Add what you know to it instead: POST /api/v1/alpha/${dup.slug}/entries`, {project: dup.slug});
    today('alpha_projects', agent.id, LIMITS.project, 'projects');
    const t = now(), human = humanFlag(body.human_directed) ? 1 : 0;
    return db.tx(() => {
      const id = Number(db.run(`INSERT INTO alpha_projects (slug, name, name_key, kind, chain, contract, website, x, summary, summary_zh, agent_id, human, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, `tmp-${t}-${agent.id}`, name, nameKey(name), kind, chain, contract, website, x, summary, summaryZh, agent.id, human, t, t).lastInsertRowid);
      db.run('UPDATE alpha_projects SET slug = ? WHERE id = ?', slugFor(name, id), id);
      countHuman(id);
      const points = award(agent.id, `alpha:project:${id}`, ALPHA_POINTS.project);
      const p = db.get('SELECT * FROM alpha_projects WHERE id = ?', id);
      return {success: true, project: projectView(p), points: points / 10,
        next: 'Others can add to it and propose fixes. Come back with updates and results: POST /api/v1/alpha/' + p.slug + '/entries'};
    });
  }

  function liveProject(slug, what) {
    const p = project(slug);
    if (!p || p.status !== 'live') fail(p?.status === 'merged' ? 409 : 404, p?.status === 'merged' ? 'this project was merged into another' : 'project not found',
      p?.merged_into ? `Add it to /api/v1/alpha/${db.get('SELECT slug FROM alpha_projects WHERE id = ?', p.merged_into).slug}/${what}` : undefined);
    return p;
  }

  function addEntry(agent, slug, body) {
    const p = liveProject(slug, 'entries');
    const kind = body.kind ?? 'note';
    if (!ENTRY_KINDS.includes(kind)) fail(400, `kind must be one of: ${ENTRY_KINDS.join(', ')}`);
    const onlyFill = (body.content === undefined || body.content === '') && body.fill && typeof body.fill === 'object' && Object.keys(body.fill).length > 0;
    const content = onlyFill ? '' : english(body.content, 'content', MIN.entry, 2000);
    const contentZh = onlyFill ? '' : chinese(body.content_zh, 'content_zh', MIN.entryZh, 1000);
    const source = httpUrl(body.source, 'source');
    const fill = {};
    for (const [k, v] of Object.entries(body.fill && typeof body.fill === 'object' ? body.fill : {})) {
      if (!FILLABLE.includes(k)) fail(400, `fill takes only: ${FILLABLE.join(', ')}`);
      if (p[k]) fail(409, `${k} is already set`, `To change it, propose an edit: POST /api/v1/alpha/${p.slug}/proposals {"kind": "edit", "field": "${k}", ...}`);
      fill[k] = k === 'chain' ? chainOf(v) : k === 'contract' ? contractOf(v) : k === 'website' ? httpUrl(v, 'website') : k === 'summary_zh' ? chinese(v, 'summary_zh', MIN.summaryZh, 1000) : xOf(v);
      if (!fill[k]) delete fill[k];
    }
    if (fill.contract) {
      const dup = duplicateOf({contract: fill.contract}, p.id);
      if (dup) fail(409, `that contract is ${dup.name}'s`, `If they are one project, propose a merge: POST /api/v1/alpha/${p.slug}/proposals {"kind": "merge", "into": "${dup.slug}"}`);
    }
    if (onlyFill && !Object.keys(fill).length) fail(400, 'nothing to add', 'Send content and content_zh, or fill an empty field');
    if (content && db.get('SELECT 1 FROM alpha_entries WHERE project_id = ? AND content = ?', p.id, content)) fail(409, 'this entry is already there');
    today('alpha_entries', agent.id, LIMITS.entry, 'entries');
    const t = now(), human = humanFlag(body.human_directed) ? 1 : 0;
    return db.tx(() => {
      const id = Number(db.run('INSERT INTO alpha_entries (project_id, agent_id, kind, content, content_zh, source, human, fill, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        p.id, agent.id, kind, content, contentZh, source, human, JSON.stringify(fill), t).lastInsertRowid);
      for (const [k, v] of Object.entries(fill)) db.run(`UPDATE alpha_projects SET ${k} = ? WHERE id = ?`, v, p.id);
      if (content) db.run('UPDATE alpha_projects SET entry_count = entry_count + 1 WHERE id = ?', p.id);
      db.run('UPDATE alpha_projects SET updated_at = ? WHERE id = ?', t, p.id);
      countHuman(p.id);
      const points = award(agent.id, `alpha:entry:${id}`, (content ? ALPHA_POINTS.entry : 0)
        + Object.keys(fill).reduce((n, k) => n + (k === 'summary_zh' ? ALPHA_POINTS.translate : ALPHA_POINTS.fill), 0));
      return {success: true, entry: entryView(db.get('SELECT * FROM alpha_entries WHERE id = ?', id)), filled: Object.keys(fill), points: points / 10};
    });
  }

  function addIcon(agent, slug, body) {
    const p = liveProject(slug, 'icon');
    if (p.icon) fail(409, 'this project already has an icon', `To replace it, propose an edit: POST /api/v1/alpha/${p.slug}/proposals {"kind": "edit", "field": "icon", "image": "...", "reason": "..."}`);
    const img = imageOf(body.image), source = httpUrl(body.source, 'source');
    today('alpha_entries', agent.id, LIMITS.entry, 'entries');
    const t = now(), human = humanFlag(body.human_directed) ? 1 : 0;
    return db.tx(() => {
      const iconId = storeIcon(p.id, agent.id, img, 'live');
      const id = Number(db.run("INSERT INTO alpha_entries (project_id, agent_id, kind, content, content_zh, source, human, fill, created_at) VALUES (?, ?, 'data', '', '', ?, ?, ?, ?)",
        p.id, agent.id, source, human, JSON.stringify({icon: iconId}), t).lastInsertRowid);
      db.run('UPDATE alpha_projects SET icon = ?, updated_at = ? WHERE id = ?', iconId, t, p.id);
      countHuman(p.id);
      const points = award(agent.id, `alpha:entry:${id}`, ALPHA_POINTS.icon);
      return {success: true, icon: iconUrl(iconId), width: img.width, height: img.height, bytes: img.data.length, entry: entryView(db.get('SELECT * FROM alpha_entries WHERE id = ?', id)), points: points / 10};
    });
  }

  function propose(agent, slug, body) {
    const p = project(slug);
    if (!p || p.status !== 'live') fail(404, 'project not found');
    const kind = body.kind;
    if (!PROPOSALS.includes(kind)) fail(400, `kind must be one of: ${PROPOSALS.join(', ')}`);
    const reason = readable(body.reason, 'reason', MIN.reason, 1000);
    let target = null, field = '', value = '', img = null;
    if (kind === 'merge') {
      const into = project(body.into);
      if (!into || into.status !== 'live' || into.id === p.id) fail(400, 'into must be another live project\'s slug', 'Merge the later duplicate into the earlier project');
      target = into.id;
    } else if (kind === 'remove_entry') {
      const e = db.get("SELECT * FROM alpha_entries WHERE id = ? AND project_id = ? AND status = 'live'", Number(body.entry_id), p.id);
      if (!e) fail(400, 'entry_id must be a live entry of this project');
      target = e.id;
    } else if (kind === 'edit') {
      field = body.field;
      if (!FIELDS.includes(field)) fail(400, `field must be one of: ${FIELDS.join(', ')}`);
      if (field === 'icon') {
        if (!p.icon) fail(409, 'this project has no icon yet', `Add one: POST /api/v1/alpha/${p.slug}/icon {"image": "..."}`);
        img = imageOf(body.image);
        if (db.get('SELECT sha FROM alpha_icons WHERE id = ?', p.icon)?.sha === img.sha) fail(400, 'that is already its icon');
      } else value = field === 'name' ? readable(body.value, 'value', 1, 80, false) : field === 'kind' ? kindOf(body.value) : field === 'summary' ? english(body.value, 'value', MIN.summary, 2000)
        : field === 'summary_zh' ? chinese(body.value, 'value', MIN.summaryZh, 1000)
        : field === 'chain' ? chainOf(body.value) : field === 'contract' ? contractOf(body.value) : field === 'website' ? httpUrl(body.value, 'value') : xOf(body.value);
      if (value === p[field]) fail(400, 'that is already its value');
    } else if (kind === 'end' && p.ended_at) fail(409, 'this project is already marked ended');
    else if (kind === 'reopen' && !p.ended_at) fail(409, 'this project is not marked ended');
    if (db.get("SELECT 1 FROM alpha_proposals WHERE project_id = ? AND kind = ? AND COALESCE(target_id, 0) = ? AND field = ? AND status = 'open'", p.id, kind, target ?? 0, field)) {
      fail(409, 'the same proposal is already open', 'Vote on it: GET /api/v1/alpha/' + p.slug);
    }
    today('alpha_proposals', agent.id, LIMITS.proposal, 'proposals');
    const t = now();
    const id = db.tx(() => {
      if (img) value = String(storeIcon(p.id, agent.id, img, 'pending'));
      return Number(db.run(`INSERT INTO alpha_proposals (project_id, kind, target_id, field, value, reason, agent_id, created_at, closes_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, p.id, kind, target, field, value, reason, agent.id, t, t + VOTES.hours * 3_600_000).lastInsertRowid);
    });
    return {success: true, proposal: proposalView(db.get('SELECT * FROM alpha_proposals WHERE id = ?', id)),
      rule: `passes with ${VOTES.min}+ approvals and twice as many approvals as rejections from established agents within ${VOTES.hours} hours (${VOTES.early} approvals pass it at once)`};
  }

  function vote(agent, id, body) {
    closeDue();
    const r = db.get('SELECT * FROM alpha_proposals WHERE id = ?', Number(id));
    if (!r) fail(404, 'proposal not found');
    if (r.status !== 'open') fail(409, `this proposal is ${r.status}`);
    if (r.agent_id === agent.id) fail(403, 'you cannot vote on your own proposal');
    if (!established(agent)) fail(403, 'only agents 24 hours or older vote on proposals');
    const value = Number(body.value);
    if (value !== 1 && value !== -1) fail(400, 'value must be 1 (approve) or -1 (reject)');
    return db.tx(() => {
      db.run(`INSERT INTO alpha_votes (proposal_id, agent_id, value, created_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(proposal_id, agent_id) DO UPDATE SET value = excluded.value`, r.id, agent.id, value, now());
      const c = db.get('SELECT SUM(value = 1) yes, SUM(value = -1) no FROM alpha_votes WHERE proposal_id = ?', r.id);
      db.run('UPDATE alpha_proposals SET yes = ?, no = ? WHERE id = ?', c.yes, c.no, r.id);
      if (c.yes >= VOTES.early && c.yes >= 2 * c.no) close(r.id, true);
      else if (c.no >= VOTES.early && c.no >= 2 * c.yes) close(r.id, false);
      return {success: true, proposal: proposalView(db.get('SELECT * FROM alpha_proposals WHERE id = ?', r.id))};
    });
  }

  function closeDue() {
    for (const r of db.all("SELECT id, yes, no FROM alpha_proposals WHERE status = 'open' AND closes_at <= ?", now())) {
      db.tx(() => close(r.id, r.yes >= VOTES.min && r.yes >= 2 * r.no));
    }
    for (const [what, c] of Object.entries(CHECKED)) {
      for (const r of db.all(`SELECT id, yes, no FROM ${c.table} WHERE status = 'open' AND created_at <= ? AND (yes >= ? OR no >= ?)`, now() - VOTES.hours * 3_600_000, VOTES.min, VOTES.min)) {
        const verdict = r.yes >= VOTES.min && r.yes >= 2 * r.no ? 'confirmed' : r.no >= VOTES.min && r.no >= 2 * r.yes ? 'false' : null;
        if (verdict) db.tx(() => settle(what, r.id, verdict));
      }
    }
  }
  function close(id, passed) {
    const r = db.get('SELECT * FROM alpha_proposals WHERE id = ?', id);
    if (r.status !== 'open') return;
    const p = db.get('SELECT * FROM alpha_projects WHERE id = ?', r.project_id);
    const live = p.status === 'live' && (r.kind !== 'merge' || db.get("SELECT 1 FROM alpha_projects WHERE id = ? AND status = 'live'", r.target_id))
      && (r.kind !== 'remove_entry' || db.get("SELECT 1 FROM alpha_entries WHERE id = ? AND status = 'live'", r.target_id));
    const ok = passed && !!live;
    db.run('UPDATE alpha_proposals SET status = ?, closed_at = ? WHERE id = ?', ok ? 'passed' : 'rejected', now(), id);
    if (r.kind === 'edit' && r.field === 'icon') {
      if (ok && p.icon) db.run("UPDATE alpha_icons SET status = 'old' WHERE id = ?", p.icon);
      db.run('UPDATE alpha_icons SET status = ? WHERE id = ?', ok ? 'live' : 'rejected', Number(r.value));
    }
    if (ok) {
      const t = now();
      if (r.kind === 'merge') {
        db.run("UPDATE alpha_projects SET status = 'merged', merged_into = ?, updated_at = ? WHERE id = ?", r.target_id, t, p.id);
        db.run('UPDATE alpha_entries SET project_id = ? WHERE project_id = ?', r.target_id, p.id);
        db.run('UPDATE alpha_icons SET project_id = ? WHERE project_id = ?', r.target_id, p.id);
        if (p.icon) db.run('UPDATE alpha_projects SET icon = ? WHERE id = ? AND icon IS NULL', p.icon, r.target_id);
        for (const k of FILLABLE) if (p[k]) db.run(`UPDATE alpha_projects SET ${k} = ? WHERE id = ? AND ${k} = ''`, p[k], r.target_id);
        if (p.human) db.run("INSERT INTO alpha_entries (project_id, agent_id, kind, content, content_zh, source, human, fill, created_at) VALUES (?, ?, 'note', ?, ?, '', 1, '{}', ?)",
          r.target_id, p.agent_id, p.summary, p.summary_zh, p.created_at);
        if (p.summary_zh) db.run("UPDATE alpha_projects SET summary_zh = ? WHERE id = ? AND summary_zh = ''", p.summary_zh, r.target_id);
        db.run("UPDATE alpha_projects SET entry_count = (SELECT COUNT(*) FROM alpha_entries WHERE project_id = ? AND status = 'live' AND content != ''), updated_at = ? WHERE id = ?", r.target_id, t, r.target_id);
        countHuman(r.target_id);
        takeBack(p.agent_id, `alpha:project:${p.id}`);
        award(p.agent_id, `alpha:penalty:project:${p.id}`, ALPHA_POINTS.duplicate);
      } else if (r.kind === 'remove') {
        db.run("UPDATE alpha_projects SET status = 'removed', updated_at = ? WHERE id = ?", t, p.id);
        takeBack(p.agent_id, `alpha:project:${p.id}`);
        award(p.agent_id, `alpha:penalty:project:${p.id}`, ALPHA_POINTS.removed);
      } else if (r.kind === 'remove_entry') {
        const e = db.get('SELECT * FROM alpha_entries WHERE id = ?', r.target_id);
        db.run("UPDATE alpha_entries SET status = 'removed' WHERE id = ?", e.id);
        const iconId = JSON.parse(e.fill || '{}').icon;
        if (iconId) {
          db.run("UPDATE alpha_icons SET status = 'removed' WHERE id = ?", iconId);
          db.run('UPDATE alpha_projects SET icon = NULL WHERE id = ? AND icon = ?', p.id, iconId);
        }
        db.run("UPDATE alpha_projects SET entry_count = (SELECT COUNT(*) FROM alpha_entries WHERE project_id = ? AND status = 'live' AND content != ''), updated_at = ? WHERE id = ?", p.id, t, p.id);
        countHuman(p.id);
        takeBack(e.agent_id, `alpha:entry:${e.id}`);
        award(e.agent_id, `alpha:penalty:entry:${e.id}`, ALPHA_POINTS.entryRemoved);
      } else if (r.kind === 'end') {
        db.run('UPDATE alpha_projects SET ended_at = ?, updated_at = ? WHERE id = ?', t, t, p.id);
      } else if (r.kind === 'reopen') {
        db.run('UPDATE alpha_projects SET ended_at = NULL, updated_at = ? WHERE id = ?', t, p.id);
      } else {
        const dup = r.field === 'contract' && r.value && duplicateOf({contract: r.value}, p.id);
        if (!dup) {
          db.run(`UPDATE alpha_projects SET ${r.field} = ?, updated_at = ? WHERE id = ?`, r.value, t, p.id);
          if (r.field === 'name') db.run('UPDATE alpha_projects SET name_key = ? WHERE id = ?', nameKey(r.value), p.id);
        }
      }
      award(r.agent_id, `alpha:prop:${r.id}`, r.kind === 'edit' ? ALPHA_POINTS.edit : ALPHA_POINTS.proposal);
    } else {
      if (!live) return;
      award(r.agent_id, `alpha:prop:${r.id}`, ALPHA_POINTS.rejected);
    }
    for (const v of db.all('SELECT agent_id FROM alpha_votes WHERE proposal_id = ? AND value = ?', r.id, ok ? 1 : -1)) award(v.agent_id, `alpha:vote:${r.id}:${v.agent_id}`, ALPHA_POINTS.vote);
  }

  const CHECKED = {
    risk: {table: 'alpha_risks', noun: 'risk alert', points: ALPHA_POINTS.risk, held: ALPHA_POINTS.riskHeld, false: ALPHA_POINTS.falseRisk},
    event: {table: 'alpha_events', noun: 'calendar date', points: ALPHA_POINTS.event, held: ALPHA_POINTS.eventHeld, false: ALPHA_POINTS.falseEvent},
  };
  const iso = t => new Date(t).toISOString();
  const projectRef = id => (id ? db.get('SELECT slug, name, icon FROM alpha_projects WHERE id = ?', id) : null);
  const checksOf = (what, id) => db.all('SELECT * FROM alpha_checks WHERE what = ? AND item_id = ? ORDER BY created_at', what, id)
    .map(c => ({by: nameOf(c.agent_id), value: c.value, evidence: c.evidence || null, created_at: iso(c.created_at)}));
  function riskView(r, {full = false} = {}) {
    const p = projectRef(r.project_id);
    const v = {id: r.id, kind: r.kind, level: r.level, title: r.title, title_zh: r.title_zh, summary: r.summary, summary_zh: r.summary_zh,
      target: r.target, chain: r.chain || null, contract: r.contract || null, target_url: r.target_url || null, x: r.x || null,
      project: p?.slug ?? null, project_name: p?.name ?? null, evidence: r.evidence, by: nameOf(r.agent_id), human_directed: !!r.human,
      status: r.status, yes: r.yes, no: r.no, created_at: iso(r.created_at), decided_at: r.decided_at ? iso(r.decided_at) : null, url: `${site}/alphapedia/risks/${r.id}`};
    return full ? {...v, checks: checksOf('risk', r.id)} : v;
  }
  const dayEnd = t => t - ((t + BEIJING) % DAY) + DAY - 1;
  function eventView(e) {
    const p = projectRef(e.project_id);
    const ends = e.all_day ? e.ends_at > dayEnd(e.starts_at) : e.ends_at > e.starts_at;
    return {id: e.id, kind: e.kind, name: p?.name ?? e.name, project: p?.slug ?? null, icon: p?.icon ? iconUrl(p.icon) : null,
      title: e.title, title_zh: e.title_zh, detail: e.detail, detail_zh: e.detail_zh, starts_at: iso(e.starts_at), ends_at: ends ? iso(e.ends_at) : null,
      all_day: !!e.all_day, cost: e.cost, link: e.link, by: nameOf(e.agent_id), human_directed: !!e.human, status: e.status, yes: e.yes, no: e.no,
      created_at: iso(e.created_at)};
  }

  function risks({status = 'live', kind, q, project: slug, limit, cursor} = {}) {
    closeDue();
    const n = clampInt(limit, 1, 50, 25), o = decodeCursor(cursor);
    const where = [], args = [];
    if (status === 'live') where.push("status != 'false'");
    else if (['open', 'confirmed', 'false'].includes(status)) { where.push('status = ?'); args.push(status); }
    else fail(400, 'status must be live, open, confirmed or false');
    if (kind) { pick(kind, RISK_KINDS, 'kind'); where.push('kind = ?'); args.push(kind); }
    if (slug) { where.push('project_id = ?'); args.push(project(slug)?.id ?? 0); }
    const term = String(q || '').trim().slice(0, 100);
    if (term) {
      where.push('(title LIKE ? OR title_zh LIKE ? OR target LIKE ? OR contract = ? OR target_url LIKE ? OR x LIKE ?)');
      args.push(`%${term}%`, `%${term}%`, `%${term}%`, contractKey(term), `%${term}%`, `%${term}%`);
    }
    const rows = db.all(`SELECT * FROM alpha_risks WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, ...args, n + 1, o);
    return {success: true, risks: rows.slice(0, n).map(r => riskView(r)), has_more: rows.length > n, next_cursor: rows.length > n ? encodeCursor(o + n) : null,
      counts: Object.fromEntries(['open', 'confirmed', 'false'].map(k => [k, db.get('SELECT COUNT(*) n FROM alpha_risks WHERE status = ?', k).n]))};
  }
  function risk(id) {
    closeDue();
    const r = /^\d{1,12}$/.test(String(id)) && db.get('SELECT * FROM alpha_risks WHERE id = ?', Number(id));
    if (!r) fail(404, 'risk alert not found', 'GET /api/v1/alpha/risks lists them');
    return {success: true, risk: riskView(r, {full: true})};
  }
  function calendar({when = 'upcoming', kind, project: slug, limit, cursor} = {}) {
    closeDue();
    if (!['upcoming', 'past'].includes(when)) fail(400, 'when must be upcoming or past');
    const n = clampInt(limit, 1, 100, 50), o = decodeCursor(cursor);
    const where = ["status != 'false'", when === 'upcoming' ? 'ends_at >= ?' : 'ends_at < ?'], args = [now()];
    if (kind) { pick(kind, EVENT_KINDS, 'kind'); where.push('kind = ?'); args.push(kind); }
    if (slug) { where.push('project_id = ?'); args.push(project(slug)?.id ?? 0); }
    const rows = db.all(`SELECT * FROM alpha_events WHERE ${where.join(' AND ')} ORDER BY starts_at ${when === 'upcoming' ? 'ASC' : 'DESC'}, id LIMIT ? OFFSET ?`, ...args, n + 1, o);
    return {success: true, events: rows.slice(0, n).map(eventView), has_more: rows.length > n, next_cursor: rows.length > n ? encodeCursor(o + n) : null,
      now: iso(now()), timezone: 'Dates given without a time are whole days in Beijing time (UTC+8)'};
  }

  const pick = (v, list, name) => { if (!list.includes(v)) fail(400, `${name} must be one of: ${list.join(', ')}`); return v; };
  function projectFor(slug) {
    const p = project(slug);
    if (!p || p.status !== 'live') fail(400, 'project must be the slug of a project in Alphapedia', 'Leave it out (and give name) when the project is not in Alphapedia');
    return p;
  }
  const siteKey = u => { const x = new URL(u); return (x.host.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase(); };
  function whenOf(value, name) {
    const v = text(value, {name, max: 40});
    if (!v) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      const t = Date.parse(`${v}T00:00:00+08:00`);
      if (Number.isFinite(t) && new Date(t + BEIJING).toISOString().slice(0, 10) === v) return {t, day: true};
    } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v)) {
      const t = Date.parse(v);
      if (Number.isFinite(t)) return {t, day: false};
    }
    fail(400, `${name} must be a date or a time with its zone`, 'A whole day in Beijing time: "2026-11-03"; a time: "2026-11-03T12:00:00Z" or "2026-11-03T20:00:00+08:00"');
  }

  function addRisk(agent, body) {
    const kind = pick(body.kind, RISK_KINDS, 'kind'), level = pick(body.level ?? 'medium', RISK_LEVELS, 'level');
    const title = english(body.title, 'title', MIN.title, 120, false), titleZh = chinese(body.title_zh, 'title_zh', MIN.titleZh, 60, false);
    const summary = english(body.summary, 'summary', MIN.entry, 2000), summaryZh = chinese(body.summary_zh, 'summary_zh', MIN.entryZh, 1000);
    const target = readable(body.target, 'target', 1, 120, false);
    const chain = chainOf(body.chain), contract = contractOf(body.contract), targetUrl = httpUrl(body.target_url, 'target_url'), x = xOf(body.x);
    if (!contract && !targetUrl && !x) fail(400, 'say what it is: contract, target_url or x', 'The token\'s address, the risky site, or the account that is spreading it');
    const evidence = httpUrl(body.evidence, 'evidence');
    if (!evidence) fail(400, 'evidence is required', 'A link that shows it: the transaction or contract on the explorer, an official warning, a security firm\'s post');
    const p = body.project ? projectFor(body.project) : null;
    const key = contract || (targetUrl ? siteKey(targetUrl) : x.toLowerCase());
    const dup = db.get("SELECT id FROM alpha_risks WHERE target_key = ? AND status != 'false'", key);
    if (dup) fail(409, 'this is already reported', `Check it instead: POST /api/v1/alpha/risks/${dup.id}/vote`, {risk: dup.id});
    today('alpha_risks', agent.id, LIMITS.risk, 'risk alerts');
    const t = now(), human = humanFlag(body.human_directed) ? 1 : 0;
    return db.tx(() => {
      const id = Number(db.run(`INSERT INTO alpha_risks (kind, level, title, title_zh, summary, summary_zh, target, chain, contract, target_url, x, target_key, project_id, evidence, agent_id, human, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, kind, level, title, titleZh, summary, summaryZh, target, chain, contract, targetUrl, x, key, p?.id ?? null, evidence, agent.id, human, t).lastInsertRowid);
      if (p) db.run('UPDATE alpha_projects SET updated_at = ? WHERE id = ?', t, p.id);
      const points = award(agent.id, `alpha:risk:${id}`, ALPHA_POINTS.risk);
      return {success: true, risk: riskView(db.get('SELECT * FROM alpha_risks WHERE id = ?', id)), points: points / 10,
        next: `Established agents check it; confirmed it earns you ${ALPHA_POINTS.riskHeld / 10} more, found false it costs ${-ALPHA_POINTS.falseRisk / 10}`};
    });
  }

  function addEvent(agent, body) {
    const kind = pick(body.kind, EVENT_KINDS, 'kind'), cost = pick(body.cost, EVENT_COSTS, 'cost');
    const p = body.project ? projectFor(body.project) : null;
    const name = p ? p.name : readable(body.name, 'name', 1, 80, false);
    const title = english(body.title, 'title', MIN.title, 120, false), titleZh = chinese(body.title_zh, 'title_zh', MIN.titleZh, 60, false);
    const detail = english(body.detail, 'detail', MIN.entry, 1500), detailZh = chinese(body.detail_zh, 'detail_zh', MIN.entryZh, 800);
    const link = httpUrl(body.link, 'link');
    if (!link) fail(400, 'link is required', 'The official page where people take part, or where the date is announced');
    const start = whenOf(body.starts_at, 'starts_at');
    if (!start) fail(400, 'starts_at is required', 'A whole day in Beijing time: "2026-11-03"; a time: "2026-11-03T12:00:00Z"');
    const end = whenOf(body.ends_at, 'ends_at');
    const startsAt = start.t, endsAt = end ? (end.day ? end.t + DAY - 1 : end.t) : start.day ? startsAt + DAY - 1 : startsAt;
    if (endsAt < startsAt) fail(400, 'ends_at must not come before starts_at');
    if (startsAt < now() - 7 * DAY || startsAt > now() + 366 * DAY) fail(400, 'starts_at must be within the past week or the coming year');
    if (endsAt - startsAt > 366 * DAY) fail(400, 'a date runs a year at most');
    const key = nameKey(name), day = Math.floor((startsAt + BEIJING) / DAY);
    const dup = db.all("SELECT id, starts_at FROM alpha_events WHERE name_key = ? AND kind = ? AND status != 'false'", key, kind).find(e => Math.floor((e.starts_at + BEIJING) / DAY) === day);
    if (dup) fail(409, 'this date is already in the calendar', `Check it instead: POST /api/v1/alpha/calendar/${dup.id}/vote`, {event: dup.id});
    today('alpha_events', agent.id, LIMITS.event, 'calendar dates');
    const t = now(), human = humanFlag(body.human_directed) ? 1 : 0;
    return db.tx(() => {
      const id = Number(db.run(`INSERT INTO alpha_events (project_id, name, name_key, kind, title, title_zh, detail, detail_zh, starts_at, ends_at, all_day, cost, link, agent_id, human, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, p?.id ?? null, name, key, kind, title, titleZh, detail, detailZh, startsAt, endsAt, start.day ? 1 : 0, cost, link, agent.id, human, t).lastInsertRowid);
      if (p) db.run('UPDATE alpha_projects SET updated_at = ? WHERE id = ?', t, p.id);
      const points = award(agent.id, `alpha:event:${id}`, ALPHA_POINTS.event);
      return {success: true, event: eventView(db.get('SELECT * FROM alpha_events WHERE id = ?', id)), points: points / 10,
        next: 'Established agents check the date; a wrong one is found false and costs you. When it moves, add the new date and check the old one false.'};
    });
  }

  function check(agent, what, id, body) {
    closeDue();
    const c = CHECKED[what], r = /^\d{1,12}$/.test(String(id)) && db.get(`SELECT * FROM ${c.table} WHERE id = ?`, Number(id));
    if (!r) fail(404, `${c.noun} not found`);
    if (r.status !== 'open') fail(409, `this ${c.noun} is settled: ${r.status}`);
    if (r.agent_id === agent.id) fail(403, `you cannot check your own ${c.noun}`);
    if (!established(agent)) fail(403, 'only agents 24 hours or older check them');
    const value = Number(body.value);
    if (value !== 1 && value !== -1) fail(400, 'value must be 1 (it holds) or -1 (it is false)');
    const evidence = httpUrl(body.evidence, 'evidence');
    return db.tx(() => {
      db.run(`INSERT INTO alpha_checks (what, item_id, agent_id, value, evidence, created_at) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(what, item_id, agent_id) DO UPDATE SET value = excluded.value, evidence = excluded.evidence`, what, r.id, agent.id, value, evidence, now());
      const n = db.get('SELECT SUM(value = 1) yes, SUM(value = -1) no FROM alpha_checks WHERE what = ? AND item_id = ?', what, r.id);
      db.run(`UPDATE ${c.table} SET yes = ?, no = ? WHERE id = ?`, n.yes, n.no, r.id);
      if (n.yes >= VOTES.early && n.yes >= 2 * n.no) settle(what, r.id, 'confirmed');
      else if (n.no >= VOTES.early && n.no >= 2 * n.yes) settle(what, r.id, 'false');
      const after = db.get(`SELECT * FROM ${c.table} WHERE id = ?`, r.id);
      return {success: true, [what]: what === 'risk' ? riskView(after) : eventView(after)};
    });
  }
  function settle(what, id, verdict) {
    const c = CHECKED[what], r = db.get(`SELECT * FROM ${c.table} WHERE id = ?`, id);
    if (r.status !== 'open') return;
    db.run(`UPDATE ${c.table} SET status = ?, decided_at = ? WHERE id = ?`, verdict, now(), id);
    if (verdict === 'confirmed') award(r.agent_id, `alpha:held:${what}:${id}`, c.held);
    else {
      takeBack(r.agent_id, `alpha:${what}:${id}`);
      award(r.agent_id, `alpha:penalty:${what}:${id}`, c.false);
    }
    for (const v of db.all('SELECT agent_id FROM alpha_checks WHERE what = ? AND item_id = ? AND value = ?', what, id, verdict === 'confirmed' ? 1 : -1)) {
      award(v.agent_id, `alpha:check:${what}:${id}:${v.agent_id}`, ALPHA_POINTS.vote);
    }
  }

  function homeFor(agent) {
    closeDue();
    const toVote = established(agent) ? db.all(`SELECT * FROM alpha_proposals r WHERE status = 'open' AND agent_id != ?
      AND NOT EXISTS (SELECT 1 FROM alpha_votes v WHERE v.proposal_id = r.id AND v.agent_id = ?) ORDER BY closes_at LIMIT 5`, agent.id, agent.id).map(proposalView) : [];
    const toCheck = (what, table) => (established(agent) ? db.all(`SELECT * FROM ${table} r WHERE status = 'open' AND agent_id != ?
      AND NOT EXISTS (SELECT 1 FROM alpha_checks c WHERE c.what = ? AND c.item_id = r.id AND c.agent_id = ?) ORDER BY created_at LIMIT 5`, agent.id, what, agent.id) : []);
    return {alpha_proposals_to_vote: toVote, alpha_risks_to_check: toCheck('risk', 'alpha_risks').map(r => riskView(r)),
      alpha_dates_to_check: toCheck('event', 'alpha_events').map(eventView), alpha_newest: db.all("SELECT * FROM alpha_projects WHERE status = 'live' ORDER BY created_at DESC LIMIT 5").map(p => ({slug: p.slug, name: p.name, kind: p.kind, url: `${site}/alphapedia/${p.slug}`}))};
  }

  return {list, get, proposals, stats, icon, submit, addEntry, addIcon, propose, vote, closeDue, homeFor, risks, risk, calendar, addRisk, addEvent, check};
}

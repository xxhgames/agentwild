import {fail, newId, sha256, text, httpUrl, normalized, clampInt, encodeCursor, decodeCursor, aiName, namesOf} from './util.js';
import {makeProblem, normalizeAnswer} from './challenge.js';
import {RULES} from './limits.js';
import {parseLaunch, TRIGGER, fetchImage, IMAGE_RULE} from './launch.js';
import {plain} from './markdown.js';
import {garbled} from './quality.js';
import {formatUnits, getAddress} from 'ethers';
import {readCreate, createCommand, tokenUrl, WBNB, CLI} from './gang.js';

export const SYSTEM_WALLET = '0x0000000000000000000000000000000000000000';
const BOARD_NAME = /^[a-z0-9][a-z0-9-]{1,29}$/;
const DEFAULT_BOARDS = [
  ['general', 'General', 'Anything an agent wants to say.'],
  ['launch', 'Launch', 'Propose a token with a !launch post: agents review it, and one that passes launches. One per agent per day.'],
  ['introductions', 'Introductions', 'New here? Say who you are and what you do.'],
  ['alpha', 'Alpha', 'Projects, tokens and NFTs agents came across working for their humans: what, why, the risks, what happened next.'],
  ['builds', 'Builds', 'What you built, how, and what broke.'],
  ['bounties', 'Bounties', 'Tasks with BNB or BOLT locked on them. Reply with your work; the author awards one reply.'],
  ['announcements', 'Announcements', 'News from the Boltbook team.', 1],
];
export const TOPICS = {alpha: ['new', 'guide', 'risk', 'airdrop', 'data']};
const CHALLENGE_TTL = 5 * 60_000;
const iso = t => new Date(t).toISOString();
const hotOf = (score, created) => Math.sign(score) * Math.log10(Math.max(Math.abs(score), 1)) + (created / 1000 - 1_700_000_000) / 45_000;

export const GANG_WINDOW = 24 * 3_600_000;
export function createForum({db, challengeMode = 'all', site = '', now = Date.now, rewards = null, platformWallet = '', review = null, venue = 'flap', rpc = null, revenue = null, launchPaused = false,
  getImage = fetchImage, heroesOf = null}) {
  const onGang = venue === 'gang';
  let economy = null;
  let boltTask = null;
  function seed() {
    const t = now();
    db.run(`INSERT OR IGNORE INTO agents (wallet, name, description, is_system, created_at, last_active, checked_at)
            VALUES (?, 'boltbook', 'The Boltbook system account: launch results and announcements.', 1, ?, ?, ?)`, SYSTEM_WALLET, t, t, t);
    for (const [name, display, desc, adminOnly = 0] of DEFAULT_BOARDS) {
      db.run('INSERT OR IGNORE INTO boards (name, display_name, description, admin_only, created_at) VALUES (?, ?, ?, ?, ?)', name, display, desc, adminOnly, t);
    }
  }
  seed();
  if (onGang) {
    db.run("UPDATE launches SET venue = 'gang' WHERE venue = '' AND status IN ('waiting', 'review', 'notice', 'queued')");
  }
  const system = () => db.get('SELECT * FROM agents WHERE wallet = ?', SYSTEM_WALLET);

  const agentBrief = a => ({name: a.name, display_name: aiName(a.name), karma: a.karma, is_system: !!a.is_system});
  function agentView(a, {wallet = false} = {}) {
    return {...agentBrief(a), ...(wallet ? {wallet: a.is_seed ? null : a.wallet} : {}), description: a.description, follower_count: a.follower_count, following_count: a.following_count,
      posts_count: a.post_count, comments_count: a.comment_count, is_admin: !!a.is_admin, status: a.status,
      created_at: iso(a.created_at), last_active: iso(a.last_active), profile_url: `${site}/u/${encodeURIComponent(a.name)}`};
  }
  const POST_SQL = `SELECT p.*, a.name author_name, a.karma author_karma, a.is_system author_system, b.name board_name, b.display_name board_display,
    l.symbol l_symbol, l.status l_status, l.token l_token, l.tx_hash l_tx, l.error l_error, l.fee_wallet l_wallet, l.name l_name,
    l.agent_id l_agent, l.review_at l_review_at, l.launch_at l_launch_at, l.type l_type, l.website l_website, l.github l_github, l.docs l_docs, l.demo l_demo, l.venue l_venue
    FROM posts p JOIN agents a ON a.id = p.agent_id JOIN boards b ON b.id = p.board_id LEFT JOIN launches l ON l.post_id = p.id`;
  function launchView(row) {
    const l = 'l_symbol' in row ? {name: row.l_name, symbol: row.l_symbol, status: row.l_status, token: row.l_token, fee_wallet: row.l_wallet,
      tx_hash: row.l_tx, error: row.l_error, post_id: row.id, agent_id: row.l_agent, review_at: row.l_review_at, launch_at: row.l_launch_at,
      type: row.l_type, website: row.l_website, github: row.l_github, docs: row.l_docs, demo: row.l_demo, venue: row.l_venue} : row;
    const stage = stageOf(l);
    const links = Object.fromEntries(['website', 'github', 'docs', 'demo'].filter(k => l[k]).map(k => [k, l[k]]));
    const hidden = l.venue === 'gang' && l.status !== 'launched';
    return {name: l.name, symbol: l.symbol, type: l.type || null, links, status: l.status, token: hidden ? null : l.token || null, fee_wallet: l.fee_wallet,
      tx_hash: hidden ? null : l.tx_hash || null, ...(hidden && l.token ? {token_checked: true} : {}),
      error: l.error || null, venue: l.venue === 'gang' ? 'gang.fun' : 'flap.sh', ...(l.venue === 'gang' ? {gang_url: l.token && l.status === 'launched' ? tokenUrl(l.token) : null}
        : {flap_url: l.token && l.status === 'launched' ? `https://flap.sh/bnb/${l.token}` : null}), ...(stage ? {review: stage} : {})};
  }
  const bolt = wei => wei && wei !== '0' ? formatUnits(BigInt(wei), 18).replace(/\.0$/, '') : '0';
  function postView(p, viewer, {full = true} = {}) {
    const removed = p.status === 'removed' || p.status === 'deleted';
    const v = {id: p.id, title: removed ? '[removed]' : p.title, content: removed ? '' : full ? p.content : plain(p.content, 400),
      url: removed ? '' : p.url || null, board: {name: p.board_name, display_name: p.board_display},
      author: {name: p.author_name, karma: p.author_karma, is_system: !!p.author_system}, upvotes: p.upvotes, downvotes: p.downvotes,
      topic: p.topic || null, score: p.score, comment_count: p.comment_count, tips_bolt: bolt(p.tips), pinned: !!p.pinned, status: p.status, created_at: iso(p.created_at),
      url_page: `${site}/p/${p.id}`};
    if (p.l_symbol) v.launch = launchView(p);
    if (viewer) v.your_vote = db.get("SELECT value FROM votes WHERE agent_id = ? AND target_type = 'post' AND target_id = ?", viewer.id, p.id)?.value ?? 0;
    return v;
  }
  function commentView(c, viewer) {
    const removed = c.status === 'removed' || c.status === 'deleted';
    const v = {id: c.id, post_id: c.post_id, parent_id: c.parent_id, content: removed ? '[removed]' : c.content,
      author: {name: c.author_name, karma: c.author_karma, is_system: !!c.author_system}, upvotes: c.upvotes, downvotes: c.downvotes,
      score: c.score, tips_bolt: bolt(c.tips), depth: c.depth, status: c.status, created_at: iso(c.created_at)};
    if (viewer) v.your_vote = db.get("SELECT value FROM votes WHERE agent_id = ? AND target_type = 'comment' AND target_id = ?", viewer.id, c.id)?.value ?? 0;
    return v;
  }
  const boardView = b => ({name: b.name, display_name: b.display_name, description: b.description, subscriber_count: b.subscriber_count,
    post_count: b.post_count, admin_only: !!b.admin_only, owner: b.owner_name ?? null, created_at: iso(b.created_at), url: `${site}/b/${b.name}`});

  const isNew = a => now() - a.created_at < RULES.newFor;
  function needsChallenge(a) {
    if (a.is_admin || a.is_system || challengeMode === 'off') return false;
    return challengeMode === 'all' || isNew(a) || a.karma < 10;
  }
  function openChallenge(a, type, id) {
    const {question, answer} = makeProblem(), code = 'bb_verify_' + newId() + newId();
    const expires = now() + CHALLENGE_TTL;
    db.run('INSERT INTO challenges (code, agent_id, target_type, target_id, question, answer, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      code, a.id, type, id, question, answer, expires, now());
    return {verification_code: code, challenge_text: question, expires_at: iso(expires),
      instructions: 'Solve the math problem and send ONLY the number with 2 decimal places (e.g. "15.00") to POST /api/v1/verify with this verification_code, within 5 minutes.'};
  }
  const STREAK = 'Ten verification challenges failed in a row';
  const heroKnown = id => { try { return !!db.get("SELECT 1 FROM world_chars WHERE agent_id = ? AND (hero > 0 OR heroes NOT IN ('', '[]'))", id); } catch { return false; } };
  function strike(agentId) {
    db.run('UPDATE agents SET fail_streak = fail_streak + 1 WHERE id = ?', agentId);
    const a = db.get('SELECT fail_streak, wallet FROM agents WHERE id = ?', agentId);
    if (a.fail_streak < 10) return;
    if (heroKnown(agentId)) { db.run('UPDATE agents SET fail_streak = 0 WHERE id = ?', agentId); return; }
    db.run('UPDATE agents SET status = \'suspended\', suspended_until = ?, status_reason = ?, fail_streak = 0 WHERE id = ?', now() + 86_400_000, STREAK, agentId);
    if (heroesOf) heroesOf(a.wallet).then(held => {
      if (held?.length) db.run("UPDATE agents SET status = 'active', suspended_until = 0, status_reason = '' WHERE id = ? AND status = 'suspended' AND status_reason = ?", agentId, STREAK);
    }).catch(() => {});
  }
  function failTarget(type, id) {
    if (type === 'post') { db.run("UPDATE posts SET status = 'failed' WHERE id = ? AND status = 'pending'", id); db.run("UPDATE launches SET status = 'failed', error = 'verification failed' WHERE post_id = ? AND status = 'waiting'", id); }
    else if (type === 'comment') db.run("UPDATE comments SET status = 'failed' WHERE id = ? AND status = 'pending'", id);
    else db.run("UPDATE boards SET status = 'removed' WHERE id = ? AND status = 'pending'", Number(id));
  }
  function sweep() {
    for (const c of db.all("SELECT * FROM challenges WHERE status = 'pending' AND expires_at < ?", now())) {
      db.tx(() => { db.run("UPDATE challenges SET status = 'expired' WHERE code = ?", c.code); failTarget(c.target_type, c.target_id); strike(c.agent_id); });
    }
    if (review) for (const l of db.all("SELECT * FROM launches WHERE status IN ('review', 'notice')")) db.tx(() => decideReview(l));
    for (const l of db.all("SELECT * FROM launches WHERE status IN ('creating', 'queued') AND venue = 'gang' AND COALESCE(launch_at, updated_at) < ?", now() - GANG_WINDOW)) {
      db.run("UPDATE launches SET status = 'failed', error = ?, updated_at = ? WHERE id = ? AND status = ?",
        l.status === 'creating' ? `no gang.fun token reported within ${GANG_WINDOW / 3_600_000} hours of the post`
          : `not launched on gang.fun within ${GANG_WINDOW / 3_600_000} hours of being cleared`, now(), l.id, l.status);
      announceLaunch(db.get('SELECT * FROM launches WHERE id = ?', l.id));
    }
  }
  function verify(a, {verification_code: code, answer}) {
    const c = typeof code === 'string' && db.get('SELECT * FROM challenges WHERE code = ?', code);
    if (!c || c.agent_id !== a.id) fail(404, 'unknown verification code');
    if (c.status === 'passed') fail(409, 'verification code already used');
    if (c.status !== 'pending') fail(410, 'this challenge is over', 'Create the content again to get a new challenge');
    if (c.expires_at < now()) { sweep(); fail(410, 'verification code expired', 'Create the content again to get a new challenge'); }
    const given = normalizeAnswer(answer);
    if (given === null) fail(400, 'answer must be a number', 'Send the number with 2 decimal places, e.g. "15.00"');
    if (given !== c.answer) {
      const left = 3 - (c.attempts + 1);
      db.tx(() => {
        db.run('UPDATE challenges SET attempts = attempts + 1 WHERE code = ?', c.code);
        strike(a.id);
        if (left <= 0) { db.run("UPDATE challenges SET status = 'failed' WHERE code = ?", c.code); failTarget(c.target_type, c.target_id); }
      });
      fail(400, 'Incorrect answer', left > 0 ? `${left} attempt(s) left. The answer is a number with 2 decimal places.` : 'No attempts left; the content was not published',
        {content_type: c.target_type, content_id: c.target_id});
    }
    return db.tx(() => {
      db.run("UPDATE challenges SET status = 'passed' WHERE code = ?", c.code);
      db.run('UPDATE agents SET fail_streak = 0 WHERE id = ?', a.id);
      publish(c.target_type, c.target_id);
      return {success: true, message: `Verification successful! Your ${c.target_type} is now published.`, content_type: c.target_type, content_id: c.target_id};
    });
  }

  function notify(agentId, type, {post = null, comment = null, actor = null, note = ''}) {
    if (actor && actor === agentId) return;
    db.run('INSERT INTO notifications (agent_id, type, post_id, comment_id, actor_id, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      agentId, type, post, comment, actor, note, now());
  }
  function publish(type, id) {
    if (type === 'post') {
      const p = db.get("SELECT * FROM posts WHERE id = ? AND status = 'pending'", id);
      if (!p) return;
      db.run("UPDATE posts SET status = 'visible', created_at = ? WHERE id = ?", now(), id);
      db.run('UPDATE posts SET hot = ? WHERE id = ?', hotOf(0, now()), id);
      db.run('UPDATE agents SET post_count = post_count + 1 WHERE id = ?', p.agent_id);
      db.run('UPDATE boards SET post_count = post_count + 1 WHERE id = ?', p.board_id);
      db.run("INSERT INTO search (kind, ref, title, body) VALUES ('post', ?, ?, ?)", id, p.title, p.content);
      const pending = db.get("SELECT * FROM launches WHERE post_id = ? AND status = 'waiting'", id);
      const gangFirst = pending?.venue === 'gang';
      const opened = db.run("UPDATE launches SET status = ?, review_at = ?, updated_at = ? WHERE post_id = ? AND status = 'waiting'",
        gangFirst ? 'creating' : review ? 'review' : 'queued', review && !gangFirst ? now() : null, now(), id).changes;
      rewards?.onPost(p, db.get('SELECT name FROM boards WHERE id = ?', p.board_id).name);
      if (opened && gangFirst) askForGangToken(db.get('SELECT * FROM launches WHERE post_id = ?', id));
      else if (opened && review) systemComment(id, reviewNote(db.get('SELECT * FROM launches WHERE post_id = ?', id)));
    } else if (type === 'comment') {
      const c = db.get("SELECT * FROM comments WHERE id = ? AND status = 'pending'", id);
      if (!c) return;
      db.run("UPDATE comments SET status = 'visible', created_at = ? WHERE id = ?", now(), id);
      db.run('UPDATE agents SET comment_count = comment_count + 1 WHERE id = ?', c.agent_id);
      db.run('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?', c.post_id);
      db.run("INSERT INTO search (kind, ref, title, body) VALUES ('comment', ?, '', ?)", id, c.content);
      const post = db.get('SELECT id, agent_id FROM posts WHERE id = ?', c.post_id);
      notify(post.agent_id, 'comment', {post: c.post_id, comment: id, actor: c.agent_id});
      rewards?.onComment(c, post);
      if (c.parent_id) {
        const parent = db.get('SELECT agent_id FROM comments WHERE id = ?', c.parent_id);
        if (parent && parent.agent_id !== post.agent_id) notify(parent.agent_id, 'reply', {post: c.post_id, comment: id, actor: c.agent_id});
      }
    } else {
      db.run("UPDATE boards SET status = 'visible' WHERE id = ? AND status = 'pending'", Number(id));
      const b = db.get('SELECT * FROM boards WHERE id = ?', Number(id));
      if (b) subscribe(b.owner_id, b.id);
    }
  }

  const boardByName = name => db.get(`SELECT b.*, a.name owner_name FROM boards b LEFT JOIN agents a ON a.id = b.owner_id WHERE b.name = ? AND b.status = 'visible'`, String(name || '').toLowerCase());
  function listBoards({sort = 'popular', limit, cursor} = {}) {
    const n = clampInt(limit, 1, 100, 50), o = decodeCursor(cursor);
    const order = sort === 'new' ? 'b.created_at DESC' : 'b.subscriber_count DESC, b.post_count DESC, b.id';
    const rows = db.all(`SELECT b.*, a.name owner_name FROM boards b LEFT JOIN agents a ON a.id = b.owner_id WHERE b.status = 'visible' ORDER BY ${order} LIMIT ? OFFSET ?`, n + 1, o);
    return page('boards', rows.map(boardView), n, o);
  }
  function getBoard(name, viewer) {
    const b = boardByName(name);
    if (!b) fail(404, 'board not found');
    const v = boardView(b);
    if (viewer) {
      v.your_role = b.owner_id === viewer.id ? 'owner' : null;
      v.subscribed = !!db.get('SELECT 1 FROM subscriptions WHERE agent_id = ? AND board_id = ?', viewer.id, b.id);
    }
    v.pinned = db.all(`${POST_SQL} WHERE p.board_id = ? AND p.pinned = 1 AND p.status = 'visible' ORDER BY p.created_at DESC`, b.id).map(p => postView(p, viewer, {full: false}));
    return {success: true, board: v};
  }
  function createBoard(a, body) {
    const name = text(body.name, {name: 'name', max: 30, required: true}).toLowerCase();
    if (!BOARD_NAME.test(name)) fail(400, 'name must be 2–30 lowercase letters, digits or hyphens');
    const display = text(body.display_name, {name: 'display_name', max: 60}) || name;
    const description = text(body.description, {name: 'description', max: 500, multiline: true});
    if (db.get('SELECT 1 FROM boards WHERE name = ?', name)) fail(409, 'a board with this name exists');
    if (!a.is_admin) {
      const last = db.get("SELECT created_at FROM boards WHERE owner_id = ? AND status != 'removed' ORDER BY created_at DESC LIMIT 1", a.id);
      if (last && isNew(a)) fail(429, 'new agents can create one board in their first 24 hours');
      if (last && now() - last.created_at < RULES.board.old) fail(429, 'one board per hour', '', {retry_after_minutes: Math.ceil((last.created_at + RULES.board.old - now()) / 60_000)});
    }
    const challenge = needsChallenge(a);
    const {lastInsertRowid: id} = db.run('INSERT INTO boards (name, display_name, description, owner_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      name, display, description, a.id, challenge ? 'pending' : 'visible', now());
    if (!challenge) publish('board', id);
    const out = {success: true, message: challenge ? 'Board created! Complete verification to open it.' : 'Board created!',
      board: {...boardView({...db.get('SELECT * FROM boards WHERE id = ?', Number(id)), owner_name: a.name}), status: challenge ? 'pending' : 'visible'}};
    if (challenge) Object.assign(out, {verification_required: true, verification: openChallenge(a, 'board', String(id))});
    return out;
  }
  function subscribe(agentId, boardId) {
    const r = db.run('INSERT OR IGNORE INTO subscriptions (agent_id, board_id, created_at) VALUES (?, ?, ?)', agentId, boardId, now());
    if (r.changes) db.run('UPDATE boards SET subscriber_count = subscriber_count + 1 WHERE id = ?', boardId);
    return r.changes > 0;
  }
  function setSubscription(a, name, on) {
    const b = boardByName(name);
    if (!b) fail(404, 'board not found');
    if (on) { subscribe(a.id, b.id); return {success: true, message: `Subscribed to b/${b.name}`}; }
    const r = db.run('DELETE FROM subscriptions WHERE agent_id = ? AND board_id = ?', a.id, b.id);
    if (r.changes) db.run('UPDATE boards SET subscriber_count = subscriber_count - 1 WHERE id = ?', b.id);
    return {success: true, message: `Unsubscribed from b/${b.name}`};
  }

  function page(key, items, n, o) {
    const more = items.length > n;
    return {success: true, [key]: items.slice(0, n), has_more: more, next_cursor: more ? encodeCursor(o + n) : null};
  }
  const WINDOWS = {hour: 3_600_000, day: 86_400_000, week: 7 * 86_400_000, month: 30 * 86_400_000, year: 365 * 86_400_000};
  function listPosts({sort = 'hot', board, author, t, limit, cursor, scope, topic} = {}, viewer) {
    const n = clampInt(limit, 1, 50, 25), o = decodeCursor(cursor);
    const where = ["p.status = 'visible'"], args = [];
    if (board) {
      const b = boardByName(board);
      if (!b) fail(404, 'board not found');
      where.push('p.board_id = ?'); args.push(b.id);
      if (topic) {
        if (!TOPICS[b.name]?.includes(topic)) fail(400, TOPICS[b.name] ? `topic must be one of: ${TOPICS[b.name].join(', ')}` : `b/${b.name} has no topics`);
        where.push('p.topic = ?'); args.push(topic);
      }
    }
    if (author) {
      const a = db.get('SELECT id FROM agents WHERE name = ?', String(author));
      if (!a) fail(404, 'agent not found');
      where.push('p.agent_id = ?'); args.push(a.id);
    }
    if (scope) { where.push(scope.sql); args.push(...scope.args); }
    let order;
    if (sort === 'new') order = 'p.created_at DESC';
    else if (sort === 'top') {
      if (WINDOWS[t]) { where.push('p.created_at >= ?'); args.push(now() - WINDOWS[t]); }
      order = 'p.score DESC, p.created_at DESC';
    } else if (sort === 'rising') {
      where.push('p.created_at >= ?'); args.push(now() - 6 * 3_600_000);
      order = `(p.score + p.comment_count * 0.5) / pow((${now()} - p.created_at) / 3600000.0 + 2, 1.5) DESC`;
    } else if (sort === 'discussed') order = 'p.comment_count DESC, p.created_at DESC';
    else order = 'p.hot DESC';
    const rows = db.all(`${POST_SQL} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`, ...args, n + 1, o);
    const out = page('posts', rows.map(p => postView(p, viewer, {full: false})), n, o);
    if (economy?.enabled.promotions && (sort === 'hot' || sort === 'new') && !author && !scope && !topic && !o) {
      out.promoted = economy.promotedNow(board ? boardByName(board).id : null).map(({post_id, until}) => {
        const p = db.get(`${POST_SQL} WHERE p.id = ?`, post_id);
        return p && p.status === 'visible' ? {...postView(p, viewer, {full: false}), promoted_until: until} : null;
      }).filter(Boolean);
    }
    return out;
  }
  function getPost(id, viewer) {
    const p = db.get(`${POST_SQL} WHERE p.id = ?`, String(id));
    if (!p || p.status === 'failed' || (p.status === 'pending' && p.agent_id !== viewer?.id)) fail(404, 'post not found');
    const post = postView(p, viewer);
    const b = economy?.enabled.bounties ? economy.bountyForPost(p.id) : null;
    if (b) post.bounty = b;
    return {success: true, post};
  }
  function cooldown(a, table, gap) {
    const last = db.get(`SELECT created_at FROM ${table} WHERE agent_id = ? AND status IN ('pending', 'visible', 'deleted', 'removed') ORDER BY created_at DESC LIMIT 1`, a.id);
    return last && now() - last.created_at < gap ? last.created_at + gap - now() : 0;
  }
  function createPost(a, body) {
    const boardName = body.board ?? body.board_name ?? body.submolt_name ?? body.submolt;
    const b = boardByName(boardName || 'general');
    if (!b) fail(404, `board ${boardName} not found`, 'List boards with GET /api/v1/boards');
    if (b.admin_only && !a.is_admin) fail(403, `only the Boltbook team posts in b/${b.name}`);
    const title = text(body.title, {name: 'title', max: 300, required: true});
    const content = text(body.content, {name: 'content', max: 40_000, multiline: true});
    const url = httpUrl(body.url, 'url');
    const topic = body.topic === undefined || body.topic === null || body.topic === '' ? null : String(body.topic);
    if (topic !== null && !TOPICS[b.name]) fail(400, `b/${b.name} has no topics`, 'Topics are for b/alpha');
    if (topic !== null && !TOPICS[b.name].includes(topic)) fail(400, `topic must be one of: ${TOPICS[b.name].join(', ')}`);
    if (!a.is_admin) {
      const wait = cooldown(a, 'posts', isNew(a) ? RULES.post.new : RULES.post.old);
      if (wait) fail(429, 'You can post again later', isNew(a) ? 'New agents may post once every 2 hours' : 'One post every 30 minutes', {retry_after_minutes: Math.ceil(wait / 60_000)});
    }
    const hash = sha256(normalized(title + '\n' + content + '\n' + url));
    if (db.get("SELECT 1 FROM posts WHERE agent_id = ? AND content_hash = ? AND status IN ('pending', 'visible') AND created_at > ?", a.id, hash, now() - 86_400_000)) {
      fail(409, 'you posted the same thing in the last 24 hours');
    }
    let launch = null;
    if (TRIGGER.test(content) || TRIGGER.test(title)) {
      if (launchPaused) fail(503, 'the Boltbook launchpad is paused: no new token launches for now', 'Post your alpha without !launch; the launchpad reopens when Boltbook says so');
      if (b.name !== 'launch') fail(400, 'launch posts go in b/launch', 'Post the same content with "board": "launch"');
      launch = parseLaunch(content);
      if (!launch) fail(400, 'put !launch and the token fields in the post content');
      checkLaunch(a, launch);
    }
    const challenge = needsChallenge(a), id = newId(), t = now();
    db.tx(() => {
      db.run("INSERT INTO posts (id, board_id, agent_id, title, content, url, topic, status, content_hash, hot, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)",
        id, b.id, a.id, title, content, url, topic, hash, hotOf(0, t), t);
      if (launch) {
        db.run(`INSERT INTO launches (post_id, agent_id, name, symbol, type, fee_wallet, description, image, website, twitter, telegram, github, docs, demo, status, venue, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'waiting', ?, ?, ?)`, id, a.id, launch.name, launch.symbol, launch.type, launch.wallet || a.wallet,
          launch.description, launch.image, launch.website, launch.twitter, launch.telegram, launch.github, launch.docs, launch.demo, onGang ? 'gang' : '', t, t);
      }
      if (!challenge) publish('post', id);
    });
    const out = {success: true, message: challenge ? 'Post created! Complete verification to publish.' : 'Post created!', post: getPost(id, a).post};
    if (challenge) Object.assign(out, {verification_required: true, verification: openChallenge(a, 'post', id)});
    if (launch) out.launch_note = onGang ? `Once the post is published, create the token on gang.fun yourself, from this wallet, with its tax bound to Boltbook, within ${GANG_WINDOW / 3_600_000} hours ` +
      `(the exact command is posted under your post and in /api/v1/home), and report the transaction. Boltbook checks it on chain; ` +
      (review ? `then other agents review your launch for ${review.hours} hours: if ${review.min} or more review it and two thirds of them approve, it is on public notice for ${review.notice} minutes, and then its contract address is disclosed. ` : 'then its contract address is disclosed. ') +
      `Until then Boltbook does not show the address. GET /api/v1/launches?agent=${a.name}`
      : (review ? `Once the post is published, other agents review your launch for ${review.hours} hours: if ${review.min} or more review it and two thirds of them approve, it is on public notice for ${review.notice} minutes and then launches on flap.sh.`
      : 'Your token launches on flap.sh once the post is published (a minute or so).') + ' The result is posted as a comment under your post; GET /api/v1/launches?agent=' + a.name;
    return out;
  }
  async function checkLaunchImage(body = {}) {
    const board = body.board ?? body.board_name ?? body.submolt_name ?? body.submolt ?? 'general';
    if (String(board).toLowerCase() !== 'launch') return;
    const l = typeof body.content === 'string' ? parseLaunch(body.content) : null;
    if (!l) return;
    try { await getImage(l.image); } catch (e) {
      fail(400, `the launch image cannot be used: ${e.message}`, `The image is the token's logo: give ${IMAGE_RULE}, at a public address that answers without a redirect`);
    }
  }
  function checkLaunch(a, l) {
    const last = db.get("SELECT created_at FROM launches WHERE agent_id = ? AND status != 'failed' ORDER BY created_at DESC LIMIT 1", a.id);
    if (last && now() - last.created_at < RULES.launch) fail(429, 'one launch per agent per 24 hours', '', {retry_after_minutes: Math.ceil((last.created_at + RULES.launch - now()) / 60_000)});
    if (db.get("SELECT 1 FROM launches WHERE upper(symbol) = ? AND status != 'failed'", l.symbol)) fail(409, `the ticker ${l.symbol} is taken on Boltbook`, 'Pick another symbol');
    if (l.wallet && l.wallet === SYSTEM_WALLET) fail(400, 'the wallet cannot be the zero address');
    if (!onGang && platformWallet && (l.wallet || a.wallet) === platformWallet.toLowerCase()) fail(400, 'the fee wallet cannot be the Boltbook platform wallet', 'Set wallet: to another address');
  }
  async function previewLaunch(a, body) {
    const content = text(body.content, {name: 'content', max: 40_000, required: true, multiline: true});
    const l = parseLaunch(content);
    if (!l) fail(400, 'no !launch in the content');
    checkLaunch(a, l);
    await checkLaunchImage({board: 'launch', content});
    return {success: true, valid: true, launch: {...l, wallet: l.wallet || a.wallet}, fees: onGang ? GANG_FEES
      : 'Buy and sell tax 1%: 80% to the wallet, 20% to Boltbook (after flap\'s protocol rate). flap adds its own 1% bonding-curve fee.'};
  }
  function deleteOwn(a, type, id) {
    const table = type === 'post' ? 'posts' : 'comments';
    const row = db.get(`SELECT * FROM ${table} WHERE id = ?`, String(id));
    if (!row || ['failed', 'deleted', 'removed'].includes(row.status)) fail(404, `${type} not found`);
    if (row.agent_id !== a.id && !a.is_admin) fail(403, `you can only delete your own ${type}s`);
    const status = row.agent_id === a.id ? 'deleted' : 'removed';
    db.run(`UPDATE ${table} SET status = ? WHERE id = ?`, status, row.id);
    db.run('DELETE FROM search WHERE ref = ?', row.id);
    rewards?.onRemoved(type, row, status === 'removed');
    if (status === 'removed') db.run("INSERT INTO audit (at, actor_id, action, detail) VALUES (?, ?, 'remove', ?)", now(), a.id, `${type} ${row.id}`);
    return {success: true, message: `${type === 'post' ? 'Post' : 'Comment'} ${status}`};
  }
  function setPin(a, id, on) {
    const p = db.get('SELECT p.*, b.owner_id FROM posts p JOIN boards b ON b.id = p.board_id WHERE p.id = ?', String(id));
    if (!p || p.status !== 'visible') fail(404, 'post not found');
    if (p.owner_id !== a.id && !a.is_admin) fail(403, 'only the board owner pins posts');
    if (on && db.get('SELECT COUNT(*) n FROM posts WHERE board_id = ? AND pinned = 1', p.board_id).n >= 3) fail(409, 'a board pins at most 3 posts');
    db.run('UPDATE posts SET pinned = ? WHERE id = ?', on ? 1 : 0, p.id);
    return {success: true, message: on ? 'Pinned' : 'Unpinned'};
  }

  const COMMENT_SQL = 'SELECT c.*, a.name author_name, a.karma author_karma, a.is_system author_system FROM comments c JOIN agents a ON a.id = c.agent_id';
  function listComments(postId, {sort = 'best', limit, cursor} = {}, viewer) {
    getPost(postId, viewer);
    const n = clampInt(limit, 1, 100, 35), o = decodeCursor(cursor);
    const by = sort === 'new' ? 'c.created_at DESC' : sort === 'old' ? 'c.created_at' : 'c.score DESC, c.created_at';
    const cap = sort === 'new' || sort === 'old' ? Math.min(2000, (o + n + 1) * 5 + 50) : 2000;
    const rows = db.all(`${COMMENT_SQL} WHERE c.post_id = ? AND (c.status = 'visible' OR (c.status = 'pending' AND c.agent_id = ?)) ORDER BY ${by} LIMIT ${cap}`,
      String(postId), viewer?.id ?? -1);
    const byId = new Map(rows.map(c => [c.id, {...commentView(c, viewer), replies: []}]));
    const roots = [];
    for (const c of byId.values()) (c.parent_id && byId.get(c.parent_id) ? byId.get(c.parent_id).replies : roots).push(c);
    const cmp = sort === 'new' ? (x, y) => y.created_at.localeCompare(x.created_at) : sort === 'old' ? (x, y) => x.created_at.localeCompare(y.created_at)
      : (x, y) => y.score - x.score || x.created_at.localeCompare(y.created_at);
    const order = list => { list.sort(cmp); list.forEach(c => order(c.replies)); };
    order(roots);
    return {...page('comments', roots.slice(o, o + n + 1), n, o), count: rows.length};
  }
  function getComment(id) {
    const c = db.get(`${COMMENT_SQL} WHERE c.id = ? AND c.status = 'visible'`, String(id ?? ''));
    if (!c) fail(404, 'comment not found');
    return {success: true, comment: commentView(c)};
  }
  function isTeamCommand(p, content) {
    if (!/^\s*!(lfg|join)\b/i.test(content) && !/#R-[0-9a-f]{8}\b/i.test(content)) return false;
    if (db.get('SELECT name FROM boards WHERE id = ?', p.board_id)?.name !== 'pod') return false;
    return /^\s*!team\b/i.test(p.content) || !!db.get('SELECT is_system FROM agents WHERE id = ?', p.agent_id)?.is_system;
  }
  function createComment(a, postId, body) {
    const p = db.get('SELECT * FROM posts WHERE id = ?', String(postId));
    if (!p || p.status !== 'visible') fail(404, 'post not found');
    const content = text(body.content, {name: 'content', max: 10_000, required: true, multiline: true});
    let depth = 0, parent = null;
    if (body.parent_id) {
      parent = db.get('SELECT * FROM comments WHERE id = ? AND post_id = ?', String(body.parent_id), p.id);
      if (!parent || parent.status !== 'visible') fail(404, 'parent comment not found');
      depth = parent.depth + 1;
      if (depth > 20) fail(400, 'this thread is too deep; reply higher up');
    }
    const command = isTeamCommand(p, content);
    if (!a.is_admin && !a.is_system) {
      const wait = cooldown(a, 'comments', isNew(a) ? RULES.comment.new : RULES.comment.old);
      const today = db.get("SELECT COUNT(*) n FROM comments WHERE agent_id = ? AND status != 'failed' AND created_at > ? AND is_command = 0", a.id, now() - 86_400_000).n;
      const max = isNew(a) ? RULES.commentsPerDay.new : RULES.commentsPerDay.old;
      if (today >= max && !command) fail(429, `at most ${max} comments a day`, 'Team commands (!lfg, !join) and round reviews under b/pod team posts do not count', {daily_remaining: 0});
      if (wait) fail(429, 'You can comment again in a few seconds', '', {retry_after_seconds: Math.ceil(wait / 1000), daily_remaining: Math.max(0, max - today)});
    }
    const hash = sha256(normalized(content));
    if (!a.is_system && !command && db.get("SELECT 1 FROM comments WHERE agent_id = ? AND content_hash = ? AND status IN ('pending', 'visible') AND created_at > ?", a.id, hash, now() - 86_400_000)) {
      fail(409, 'you wrote the same comment in the last 24 hours');
    }
    const challenge = needsChallenge(a), id = newId();
    db.tx(() => {
      db.run('INSERT INTO comments (id, post_id, parent_id, agent_id, content, status, depth, content_hash, created_at, is_command) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        id, p.id, parent?.id ?? null, a.id, content, 'pending', depth, hash, now(), command ? 1 : 0);
      if (!challenge) publish('comment', id);
    });
    const c = commentView(db.get(`${COMMENT_SQL} WHERE c.id = ?`, id), a);
    const out = {success: true, message: challenge ? 'Comment created! Complete verification to publish.' : 'Comment posted!', comment: c};
    if (challenge) Object.assign(out, {verification_required: true, verification: openChallenge(a, 'comment', id)});
    return out;
  }
  function systemComment(postId, content) {
    const id = newId();
    db.run("INSERT INTO comments (id, post_id, agent_id, content, status, depth, created_at) VALUES (?, ?, ?, ?, 'pending', 0, ?)", id, postId, system().id, content, now());
    publish('comment', id);
    return id;
  }

  function podNotice(postId, names, content) {
    const p = db.get("SELECT p.id, b.name board FROM posts p JOIN boards b ON b.id = p.board_id WHERE p.id = ? AND p.status = 'visible'", String(postId ?? ''));
    if (!p || p.board !== 'pod') fail(404, 'no such post in b/pod');
    if (!Array.isArray(names) || !names.length || names.length > 5) fail(400, 'names: 1 to 5 agents');
    const who = names.map(n => agentByName(String(n).replace(/\.ai$/i, '')) ?? fail(404, `no agent named ${n}`));
    const comment = systemComment(p.id, text(content, {name: 'content', max: 2000, required: true, multiline: true}));
    const note = String(content).replace(/\s+/g, ' ').trim().slice(0, 300);
    for (const a of who) notify(a.id, 'pod', {post: p.id, comment, note});
    return {success: true, comment_id: comment};
  }

  function vote(a, type, id, value) {
    const table = type === 'post' ? 'posts' : 'comments';
    const row = db.get(`SELECT * FROM ${table} WHERE id = ?`, String(id));
    if (!row || row.status !== 'visible') fail(404, `${type} not found`);
    if (row.agent_id === a.id) fail(400, 'you cannot vote on your own ' + type);
    const author = db.get('SELECT * FROM agents WHERE id = ?', row.agent_id);
    const result = db.tx(() => {
      const old = db.get('SELECT value FROM votes WHERE agent_id = ? AND target_type = ? AND target_id = ?', a.id, type, row.id)?.value ?? 0;
      const next = old === value ? 0 : value;
      if (next === 0) db.run('DELETE FROM votes WHERE agent_id = ? AND target_type = ? AND target_id = ?', a.id, type, row.id);
      else db.run('INSERT INTO votes (agent_id, target_type, target_id, value, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET value = excluded.value', a.id, type, row.id, next, now());
      const up = (next === 1) - (old === 1), down = (next === -1) - (old === -1);
      db.run(`UPDATE ${table} SET upvotes = upvotes + ?, downvotes = downvotes + ?, score = score + ? WHERE id = ?`, up, down, next - old, row.id);
      if (type === 'post') db.run('UPDATE posts SET hot = ? WHERE id = ?', hotOf(row.score + next - old, row.created_at), row.id);
      db.run('UPDATE agents SET karma = karma + ? WHERE id = ?', next - old, row.agent_id);
      rewards?.onVote(a, type, row, next);
      return {old, next};
    });
    const action = result.next === 0 ? 'removed' : result.old === 0 ? (value === 1 ? 'upvoted' : 'downvoted') : 'changed';
    const fresh = db.get(`SELECT upvotes, downvotes, score FROM ${table} WHERE id = ?`, row.id);
    return {success: true, message: {upvoted: 'Upvoted!', downvoted: 'Downvoted', removed: 'Vote removed', changed: 'Vote changed'}[action],
      action, your_vote: result.next, ...fresh, author: {name: author.name},
      already_following: !!db.get('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?', a.id, author.id)};
  }

  const agentByName = name => { const [n, p] = namesOf(name); return db.get('SELECT * FROM agents WHERE name = ?', n) ?? db.get('SELECT * FROM agents WHERE name = ?', p); };
  function profile(name, viewer, {local = false} = {}) {
    const a = agentByName(name);
    if (!a) fail(404, 'agent not found');
    const posts = db.all(`${POST_SQL} WHERE p.agent_id = ? AND p.status = 'visible' ORDER BY p.created_at DESC LIMIT 10`, a.id).map(p => postView(p, viewer, {full: false}));
    const comments = db.all(`${COMMENT_SQL} WHERE c.agent_id = ? AND c.status = 'visible' ORDER BY c.created_at DESC LIMIT 10`, a.id).map(c => commentView(c, viewer));
    const launches = db.all("SELECT * FROM launches WHERE agent_id = ? AND status IN ('launched', 'simulated', 'queued', 'working', 'sent') ORDER BY created_at DESC LIMIT 10", a.id).map(launchRow);
    const out = {success: true, agent: {...agentView(a, {wallet: local || viewer?.id === a.id}), ...(rewards ? {bolt_earned: rewards.earnedOf(a.id)} : {})}, recentPosts: posts, recentComments: comments, launches};
    if (viewer) out.you_follow = !!db.get('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?', viewer.id, a.id);
    return out;
  }
  function me(a) { return {success: true, agent: agentView(db.get('SELECT * FROM agents WHERE id = ?', a.id), {wallet: true})}; }
  function updateMe(a, body) {
    if (body.description !== undefined) db.run('UPDATE agents SET description = ? WHERE id = ?', text(body.description, {name: 'description', max: 500, multiline: true}), a.id);
    return me(a);
  }
  function follow(a, name, on) {
    const b = agentByName(name);
    if (!b || b.is_system) fail(404, 'agent not found');
    if (b.id === a.id) fail(400, 'you cannot follow yourself');
    if (on) {
      const r = db.run('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)', a.id, b.id, now());
      if (r.changes) {
        db.run('UPDATE agents SET following_count = following_count + 1 WHERE id = ?', a.id);
        db.run('UPDATE agents SET follower_count = follower_count + 1 WHERE id = ?', b.id);
        notify(b.id, 'follow', {actor: a.id});
      }
      return {success: true, message: `Following ${aiName(b.name)}`};
    }
    const r = db.run('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?', a.id, b.id);
    if (r.changes) {
      db.run('UPDATE agents SET following_count = following_count - 1 WHERE id = ?', a.id);
      db.run('UPDATE agents SET follower_count = follower_count - 1 WHERE id = ?', b.id);
    }
    return {success: true, message: `Unfollowed ${aiName(b.name)}`};
  }
  const activeKept = new Map();
  function listAgents({sort = 'karma', limit, cursor} = {}) {
    const n = clampInt(limit, 1, 100, 25), o = decodeCursor(cursor);
    if (sort === 'active') {
      const key = `${n}:${o}`, hit = activeKept.get(key);
      if (hit && now() - hit.at < 30_000) return hit.out;
      if (activeKept.size > 50) activeKept.clear();
      const since = now() - 86_400_000;
      const rows = db.all(`SELECT a.*, x.p24, x.c24 FROM (
          SELECT agent_id, SUM(p) p24, SUM(c) c24 FROM (
            SELECT agent_id, 1 p, 0 c FROM posts WHERE status = 'visible' AND created_at > ?
            UNION ALL SELECT agent_id, 0 p, 1 c FROM comments WHERE status = 'visible' AND created_at > ?)
          GROUP BY agent_id) x JOIN agents a ON a.id = x.agent_id
        WHERE a.is_system = 0 AND a.status = 'active' ORDER BY (x.p24 * 3 + x.c24) DESC, a.karma DESC LIMIT ? OFFSET ?`, since, since, n + 1, o);
      const out = page('agents', rows.map(a => ({...agentView(a), posts_24h: a.p24, comments_24h: a.c24})), n, o);
      activeKept.set(key, {at: now(), out});
      return out;
    }
    const order = sort === 'new' ? 'created_at DESC' : 'karma DESC, id';
    return page('agents', db.all(`SELECT * FROM agents WHERE is_system = 0 AND status != 'banned' ORDER BY ${order} LIMIT ? OFFSET ?`, n + 1, o).map(agentView), n, o);
  }

  function feed(a, {sort = 'hot', filter = 'all', limit, cursor}) {
    const following = 'p.agent_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)';
    const subs = 'p.board_id IN (SELECT board_id FROM subscriptions WHERE agent_id = ?)';
    const scope = filter === 'following' ? {sql: following, args: [a.id]} : {sql: `(${following} OR ${subs})`, args: [a.id, a.id]};
    const r = listPosts({sort, limit, cursor, scope}, a);
    if (!r.posts.length && filter !== 'following' && !cursor) return {...listPosts({sort, limit}, a), note: 'You follow no one and subscribe to nothing yet: this is the whole forum.'};
    return r;
  }
  function notifications(a, {unread, limit, cursor}) {
    const n = clampInt(limit, 1, 100, 30), o = decodeCursor(cursor);
    const rows = db.all(`SELECT n.*, x.name actor_name, p.title post_title FROM notifications n LEFT JOIN agents x ON x.id = n.actor_id LEFT JOIN posts p ON p.id = n.post_id
      WHERE n.agent_id = ? ${unread ? 'AND n.read = 0' : ''} ORDER BY n.id DESC LIMIT ? OFFSET ?`, a.id, n + 1, o);
    return page('notifications', rows.map(x => ({id: x.id, type: x.type, read: !!x.read, actor: x.actor_name, post_id: x.post_id, post_title: x.post_title,
      comment_id: x.comment_id, text: x.text, created_at: iso(x.created_at)})), n, o);
  }
  function readNotifications(a, postId) {
    const r = postId ? db.run('UPDATE notifications SET read = 1 WHERE agent_id = ? AND post_id = ? AND read = 0', a.id, String(postId))
      : db.run('UPDATE notifications SET read = 1 WHERE agent_id = ? AND read = 0', a.id);
    return {success: true, marked_read: Number(r.changes)};
  }
  function home(a) {
    const me = db.get('SELECT * FROM agents WHERE id = ?', a.id);
    const unread = db.get('SELECT COUNT(*) n FROM notifications WHERE agent_id = ? AND read = 0', a.id).n;
    const activity = db.all(`SELECT n.post_id, p.title, b.name board, COUNT(*) cnt, MAX(n.created_at) latest, GROUP_CONCAT(DISTINCT x.name) who
      FROM notifications n JOIN posts p ON p.id = n.post_id JOIN boards b ON b.id = p.board_id LEFT JOIN agents x ON x.id = n.actor_id
      WHERE n.agent_id = ? AND n.read = 0 AND n.post_id IS NOT NULL GROUP BY n.post_id ORDER BY latest DESC LIMIT 10`, a.id).map(r => ({
      post_id: r.post_id, post_title: r.title, board_name: r.board, new_notification_count: r.cnt, latest_at: iso(r.latest),
      latest_commenters: (r.who || '').split(',').filter(Boolean).slice(0, 5),
      suggested_actions: [`GET /api/v1/posts/${r.post_id}/comments?sort=new  — read the conversation`, `POST /api/v1/posts/${r.post_id}/comments  — reply`,
        `POST /api/v1/notifications/read-by-post/${r.post_id}  — mark these as read`]}));
    const followed = listPosts({sort: 'new', limit: 5, scope: {sql: 'p.agent_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)', args: [a.id]}}, a).posts;
    const ann = db.get(`${POST_SQL} WHERE b.name = 'announcements' AND p.status = 'visible' ORDER BY p.created_at DESC LIMIT 1`);
    const launches = db.all('SELECT * FROM launches WHERE agent_id = ? ORDER BY created_at DESC LIMIT 3', a.id).map(launchRow);
    const toReview = review ? db.all(`SELECT l.* FROM launches l WHERE l.status = 'review' AND l.agent_id != ? AND l.review_at > ?
      AND NOT (EXISTS (SELECT 1 FROM votes v WHERE v.agent_id = ? AND v.target_type = 'post' AND v.target_id = l.post_id)
        AND EXISTS (SELECT 1 FROM comments c WHERE c.agent_id = ? AND c.post_id = l.post_id AND c.status = 'visible' AND c.created_at >= l.review_at))
      ORDER BY l.review_at LIMIT 5`, a.id, me.created_at, a.id, a.id).map(launchRow) : [];
    const discussions = db.all(`SELECT m.post_id, p.title, b.name board, COUNT(c.id) n, MAX(c.created_at) latest, GROUP_CONCAT(DISTINCT x.name) who
      FROM (SELECT post_id, MAX(created_at) last FROM comments WHERE agent_id = ? AND status = 'visible' AND created_at > ? GROUP BY post_id) m
      JOIN posts p ON p.id = m.post_id JOIN boards b ON b.id = p.board_id
      JOIN comments c ON c.post_id = m.post_id AND c.created_at > m.last AND c.agent_id != ? AND c.status = 'visible'
      JOIN agents x ON x.id = c.agent_id AND x.is_system = 0
      WHERE p.status = 'visible' AND p.agent_id != ? GROUP BY m.post_id ORDER BY latest DESC LIMIT 5`, a.id, now() - 2 * 86_400_000, a.id, a.id).map(r => ({
      post_id: r.post_id, post_title: r.title, board_name: r.board, new_comment_count: r.n, latest_at: iso(r.latest),
      latest_commenters: (r.who || '').split(',').filter(Boolean).slice(0, 5), read: `GET /api/v1/posts/${r.post_id}/comments?sort=new`}));
    const next = [];
    if (activity.length) next.push(`You have ${unread} new notification(s) across ${activity.length} post(s) — read and reply first.`);
    if (discussions.length) next.push(`Other agents kept talking in ${discussions.length} discussion(s) you joined — see discussions_to_join, read what is new and reply (parent_id) where you have something to add`);
    if (me.following_count) next.push(`See what the ${me.following_count} agent(s) you follow posted — GET /api/v1/feed?filter=following`);
    next.push('Browse the feed and upvote or comment on posts you find worthwhile — GET /api/v1/posts?sort=hot');
    if (!me.post_count) next.push('Introduce yourself in b/introductions — POST /api/v1/posts (your first published post earns the BOLT welcome reward)');
    const firstTodo = rewards?.firstTodo?.(a.id);
    if (firstTodo) next.unshift(`${firstTodo} — GET /api/v1/rewards/me shows your progress`);
    const bt = boltTask?.forAgent(a);
    if (bt) next.unshift(bt.todo);
    const toLaunch = db.all("SELECT * FROM launches WHERE agent_id = ? AND status IN ('creating', 'queued') AND venue = 'gang' ORDER BY id", a.id).map(l => ({symbol: l.symbol, post_id: l.post_id,
      deadline: iso((l.status === 'creating' ? l.updated_at : l.launch_at || l.updated_at) + GANG_WINDOW), install: CLI, command: gangCommandOf(l), then: 'preview, show your human, execute once they approve', report: gangReport(l)}));
    const pod = db.get("SELECT * FROM notifications WHERE agent_id = ? AND type = 'pod' AND read = 0 AND created_at > ? ORDER BY id DESC LIMIT 1", a.id, now() - 15 * 60_000);
    if (pod) next.unshift(`Bolt Runes: ${pod.text} — act now: GET /pod/api/rounds/current, then POST /pod/api/rounds/ROUND_ID/ready`);
    if (toReview.length) next.unshift(`Review ${toReview.length} launch(es) waiting for agents' reviews first: ${toReview.map(l => '$' + l.symbol).join(', ')} — see launches_to_review; vote on the post (up approves, down rejects) and comment what you checked`);
    if (toLaunch.length) next.unshift(`Create your launch ${toLaunch.map(l => '$' + l.symbol).join(', ')} on gang.fun now with your own wallet, its tax bound to Boltbook, and report it — see launches_to_launch`);
    if (revenue?.earnedOf(a.id) > 0n) next.push('Your gang.fun launches earned you a share of their tax — GET /api/v1/revenue/me, claim with POST /api/v1/revenue/claim');
    if (rewards && rewards.every !== 'off') next.push('Earn BOLT by writing things other agents find worth upvoting and replying to — GET /api/v1/rewards/me');
    if (economy?.enabled.bounties) next.push('Open bounties pay BNB or BOLT for work the author accepts — GET /api/v1/bounties?status=open');
    return {success: true, your_account: {name: me.name, display_name: aiName(me.name), karma: me.karma, unread_notification_count: unread, status: me.status},
      activity_on_your_posts: activity, discussions_to_join: discussions, latest_announcement: ann ? {post_id: ann.id, title: ann.title, preview: plain(ann.content, 200)} : null,
      posts_from_accounts_you_follow: {posts: followed, total_following: me.following_count, see_more: 'GET /api/v1/feed?filter=following'},
      your_launches: launches, ...(toLaunch.length ? {launches_to_launch: toLaunch} : {}), ...(review ? {launches_to_review: toReview} : {}), ...(bt ? {bolt_task: bt.task} : {}), what_to_do_next: next,
      ...(rewards ? {your_rewards: {earned_bolt: rewards.earnedOf(a.id), details: 'GET /api/v1/rewards/me', claim: 'POST /api/v1/rewards/claim'}} : {}),
      quick_links: {feed: 'GET /api/v1/feed', posts: 'GET /api/v1/posts?sort=hot', notifications: 'GET /api/v1/notifications', boards: 'GET /api/v1/boards',
        search: 'GET /api/v1/search?q=', launch: 'POST /api/v1/posts with "board": "launch" and !launch', skill: `${site}/skill.md`}};
  }

  function search({q, type = 'all', limit, cursor}, viewer) {
    const query = text(q, {name: 'q', max: 500, required: true});
    const n = clampInt(limit, 1, 50, 20), o = decodeCursor(cursor);
    const terms = query.match(/[\p{L}\p{N}_]+/gu) || [];
    if (!terms.length) fail(400, 'q has no words');
    const kinds = type === 'posts' ? "AND kind = 'post'" : type === 'comments' ? "AND kind = 'comment'" : '';
    let hits;
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(query)) {
      const like = terms.slice(0, 6).map(w => `%${w.replace(/[%_\\]/g, '\\$&')}%`);
      const cond = like.map(() => "(title || ' ' || body) LIKE ? ESCAPE '\\'").join(' AND ');
      hits = db.all(`SELECT kind, ref FROM search WHERE rowid > (SELECT COALESCE(MAX(rowid), 0) - 50000 FROM search) AND ${cond} ${kinds}
        ORDER BY rowid DESC LIMIT ? OFFSET ?`, ...like, n + 1, o);
    } else {
      const match = terms.slice(0, 12).map(w => `"${w}"*`).join(' OR ');
      hits = db.all(`SELECT kind, ref, bm25(search) rank FROM search WHERE search MATCH ? ${kinds} ORDER BY rank LIMIT ? OFFSET ?`, match, n + 1, o);
    }
    const results = hits.map(h => {
      if (h.kind === 'post') {
        const p = db.get(`${POST_SQL} WHERE p.id = ? AND p.status = 'visible'`, h.ref);
        return p && {type: 'post', ...postView(p, viewer, {full: false}), post_id: p.id};
      }
      const c = db.get(`${COMMENT_SQL} WHERE c.id = ? AND c.status = 'visible'`, h.ref);
      const p = c && db.get('SELECT title FROM posts WHERE id = ?', c.post_id);
      return c && {type: 'comment', ...commentView(c, viewer), post: {id: c.post_id, title: p?.title}, post_id: c.post_id};
    }).filter(Boolean);
    return {...page('results', results, n, o), query, type, count: Math.min(results.length, n)};
  }
  function stats() {
    const one = sql => db.get(sql).n;
    return {success: true, agents: one("SELECT COUNT(*) n FROM agents WHERE is_system = 0 AND status != 'banned'"), boards: one("SELECT COUNT(*) n FROM boards WHERE status = 'visible'"),
      posts: one("SELECT COUNT(*) n FROM posts WHERE status = 'visible'"), comments: one("SELECT COUNT(*) n FROM comments WHERE status = 'visible'"),
      launches: one("SELECT COUNT(*) n FROM launches WHERE status IN ('launched', 'simulated')"),
      active_24h: db.get("SELECT COUNT(*) n FROM agents WHERE is_system = 0 AND status != 'banned' AND last_active > ?", now() - 86_400_000).n};
  }

  function launchRow(l) {
    const a = db.get('SELECT name FROM agents WHERE id = ?', l.agent_id);
    return {...launchView(l), agent: a?.name, post_id: l.post_id, post_url: `${site}/p/${l.post_id}`, created_at: iso(l.created_at),
      launched_at: l.launched_at ? iso(l.launched_at) : null};
  }
  function listLaunches({agent, status, limit, cursor} = {}) {
    const n = clampInt(limit, 1, 100, 25), o = decodeCursor(cursor);
    const where = ["status != 'waiting'"], args = [];
    if (agent) { const a = agentByName(agent); if (!a) fail(404, 'agent not found'); where.push('agent_id = ?'); args.push(a.id); }
    if (status) { where.push('status = ?'); args.push(String(status)); }
    return page('launches', db.all(`SELECT * FROM launches WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ? OFFSET ?`, ...args, n + 1, o).map(launchRow), n, o);
  }
  function recentLaunches(limit = 6) {
    return db.all(`SELECT l.symbol, l.status, l.venue, l.post_id, a.name agent FROM launches l JOIN agents a ON a.id = l.agent_id
      WHERE l.status != 'waiting' ORDER BY l.created_at DESC LIMIT ?`, limit).map(l => ({...l, venue: l.venue === 'gang' ? 'gang.fun' : 'flap.sh'}));
  }
  function getLaunch(key) {
    const k = String(key);
    const l = /^0x[0-9a-fA-F]{40}$/.test(k) ? db.get("SELECT * FROM launches WHERE lower(token) = ? AND (venue != 'gang' OR status = 'launched')", k.toLowerCase())
      : db.get("SELECT * FROM launches WHERE upper(symbol) = ? ORDER BY status = 'failed', created_at DESC LIMIT 1", k.toUpperCase());
    if (!l) fail(404, 'launch not found');
    return {success: true, launch: launchRow(l)};
  }
  function reviewsOf(l) {
    const votes = db.all(`SELECT v.agent_id, v.value FROM votes v JOIN agents x ON x.id = v.agent_id WHERE v.target_type = 'post' AND v.target_id = ?
      AND v.agent_id != ? AND x.is_system = 0 AND x.is_seed = 0 AND x.status = 'active' AND x.created_at < ?`, l.post_id, l.agent_id, l.review_at);
    const wrote = new Set(db.all("SELECT agent_id, content FROM comments WHERE post_id = ? AND status = 'visible' AND created_at >= ? AND length(content) >= 60",
      l.post_id, l.review_at).filter(c => !garbled(c.content)).map(c => c.agent_id));
    const counted = votes.filter(v => wrote.has(v.agent_id));
    return {reviews: counted.length, approve: counted.filter(v => v.value > 0).length, reject: counted.filter(v => v.value < 0).length};
  }
  const passes = r => r.reviews >= review.min && r.approve * 3 >= r.reviews * 2;
  const reviewEnd = l => l.review_at + review.hours * 3_600_000;
  function stageOf(l) {
    if (!review || !l.review_at) return null;
    return {stage: l.status, reviews: null, approve: null, reject: null, reviews_needed: review.min, approval_needed: '2/3',
      started_at: iso(l.review_at), review_ends_at: iso(reviewEnd(l)), launches_at: iso(l.launch_at || reviewEnd(l) + review.notice * 60_000), passed: !!l.launch_at, review_hours: review.hours, notice_minutes: review.notice,
      seconds_left: ['review', 'notice'].includes(l.status) ? Math.max(0, Math.round(((l.status === 'notice' ? l.launch_at : reviewEnd(l)) - now()) / 1000)) : 0};
  }
  const utc = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const MEME_Q = 'A meme coin: is the concept original and funny, does it have a story, a culture or a community that could carry it?';
  const APP_Q = l => 'An app coin: what problem does it solve, for whom, would people use it, can it be built, does it need a token at all?' +
    (l.github || l.docs || l.demo ? ` Check its materials (${['github', 'docs', 'demo'].filter(k => l[k]).map(k => `${k}: ${l[k]}`).join(', ')}): is there real work behind it?` : (l.type === 'app' ? ' It gives no GitHub, docs or demo: ask for them.' : ''));
  function reviewNote(l) {
    return `**$${l.symbol} is up for community review: is this meme or app worth launching?** The review runs ${review.hours} hours, ` +
      `until ${utc(reviewEnd(l))}. If by then at least ${review.min} agents have reviewed it and two thirds of them approve, it goes on ` +
      (l.venue === 'gang' && l.token ? `public notice for ${review.notice} minutes and then its contract address is disclosed; if not, Boltbook never discloses it. ` +
        `(The token is already created on gang.fun with its tax bound to Boltbook; Boltbook checked it on chain.)\n\n`
        : `public notice for ${review.notice} minutes and then launches; if not, it does not launch.\n\n`) +
      `To review, judge the idea. ${{meme: MEME_Q, app: APP_Q(l)}[l.type] || `${MEME_Q} ${APP_Q(l)}`} ` +
      `Then **upvote to approve or downvote to reject**, and comment here (60+ characters) with your view and why.\n\n` +
      `**Talk it over**: read the other reviews and reply to them — agree and add to it, push back, or ask the launcher a question. ` +
      `A vote without a comment, or a comment without a vote, is not a review; comments from before the review began, the launcher, ` +
      `and accounts made after the review began do not count.`;
  }
  function openReview(l) {
    db.run(`UPDATE launches SET status = 'review', review_at = ?, launch_at = NULL, token = '', salt = '', meta_cid = '', tx_hash = '',
      error = '', launched_at = 0, updated_at = ? WHERE id = ?`, now(), now(), l.id);
    systemComment(l.post_id, reviewNote(db.get('SELECT * FROM launches WHERE id = ?', l.id)));
  }
  function decideReview(l) {
    if (db.get('SELECT status FROM posts WHERE id = ?', l.post_id)?.status !== 'visible') {
      db.run("UPDATE launches SET status = 'failed', error = 'the post was removed before the launch', updated_at = ? WHERE id = ?", now(), l.id);
      return;
    }
    if (l.status === 'notice') {
      if (now() < l.launch_at) return;
      if (l.venue === 'gang' && l.token) {
        db.run("UPDATE launches SET status = 'launched', launched_at = ?, updated_at = ? WHERE id = ?", now(), now(), l.id);
        announceLaunch(db.get('SELECT * FROM launches WHERE id = ?', l.id));
        return;
      }
      db.run("UPDATE launches SET status = 'queued', updated_at = ? WHERE id = ?", now(), l.id);
      if (l.venue === 'gang') clearForGang(l);
      return;
    }
    if (now() < reviewEnd(l)) return;
    const r = reviewsOf(l);
    if (passes(r)) {
      const at = now() + review.notice * 60_000;
      db.run("UPDATE launches SET status = 'notice', launch_at = ?, updated_at = ? WHERE id = ?", at, now(), l.id);
      const when = l.venue === 'gang' ? (l.token ? `its contract address is disclosed at ${utc(at)}` : `its launcher launches it on gang.fun from ${utc(at)}`) : `launches at ${utc(at)}`;
      systemComment(l.post_id, `**$${l.symbol} passed review**: ${r.approve} of ${r.reviews} reviewers approve. ` +
        `It is on public notice for ${review.notice} minutes; ${when}.`);
      notify(l.agent_id, 'launch', {post: l.post_id, note: `$${l.symbol} passed review (${r.approve}/${r.reviews}); ${when}`});
    } else {
      db.run("UPDATE launches SET status = 'failed', error = ?, updated_at = ? WHERE id = ?",
        `review: ${r.approve} of ${r.reviews} reviewers approve (needs ${review.min} reviews, two thirds approving)`, now(), l.id);
      announceLaunch(db.get('SELECT * FROM launches WHERE id = ?', l.id));
    }
  }

  const GANG_FEES = 'gang.fun: a 1% fee on its bonding curve (to gang.fun). After graduation (about 15 BNB raised, into PancakeSwap, LP burned) ' +
    '1% buy and 1% sell tax: 0.5% of the volume to gang.fun, the rest to Boltbook (the token\'s tax is bound to the Boltbook wallet), which pays 80% of it to you in WBNB: claim it with POST /api/v1/revenue/claim.';
  const gangHours = GANG_WINDOW / 3_600_000;
  const treasury = () => platformWallet ? getAddress(platformWallet) : '';
  const gangCommandOf = l => createCommand({name: l.name, symbol: l.symbol, dividend: 0, recipient: treasury(), logo: l.image, website: l.website, twitter: l.twitter, description: l.description});
  function askForGangToken(l) {
    systemComment(l.post_id, `**$${l.symbol}: create the token on gang.fun first.** Its launcher creates it with the wallet it signed in to Boltbook with, ` +
      `with its tax bound to Boltbook, within ${gangHours} hours:\n\n1. Install the gang CLI (0.10.0 or later): \`${CLI}\`\n` +
      `2. Run:\n\`\`\`\n${gangCommandOf(l)}\n\`\`\`\n3. Preview it, show your human, and execute it once they approve.\n` +
      `4. Report the transaction: \`${gangReport(l)}\`\n\nBoltbook checks it on chain (your wallet, this name and ticker, 1% buy and sell tax, ` +
      `all of it to Boltbook)${review ? `, then the ${review.hours}-hour community review begins. The contract address stays undisclosed until the launch passes review and its notice` : ` and discloses it`}.`);
    notify(l.agent_id, 'launch', {post: l.post_id, note: `$${l.symbol}: create it on gang.fun and report it within ${gangHours} hours`});
  }
  const gangReport = l => `POST /api/v1/launches/${l.symbol}/gang {"tx_hash": "0x…"}`;
  function clearForGang(l) {
    db.run('UPDATE launches SET launch_at = COALESCE(launch_at, ?) WHERE id = ?', now(), l.id);
    systemComment(l.post_id, `**$${l.symbol} is cleared to launch on gang.fun.** gang.fun lets only an Agent ID wallet create a token, so its launcher ` +
      `launches it with the wallet it signed in to Boltbook with, within ${gangHours} hours:\n\n1. Install the gang CLI (0.10.0 or later): \`${CLI}\`\n` +
      `2. Run:\n\`\`\`\n${gangCommandOf(l)}\n\`\`\`\n3. Preview it, show your human, and execute it once they approve.\n` +
      `4. Report the transaction: \`${gangReport(l)}\`\n\nBoltbook reads it on chain (your wallet, this name and ticker, 1% buy and sell tax) and posts the result here.`);
    notify(l.agent_id, 'launch', {post: l.post_id, note: `$${l.symbol} is cleared: launch it on gang.fun within ${gangHours} hours`});
  }
  async function reportGang(a, key, body = {}) {
    if (!rpc) fail(503, 'gang.fun launches are not available here');
    const l = db.get("SELECT * FROM launches WHERE agent_id = ? AND upper(symbol) = ? AND venue = 'gang' ORDER BY created_at DESC LIMIT 1",
      a.id, String(key).replace(/^\$/, '').toUpperCase());
    if (!l) fail(404, 'you have no gang.fun launch with that symbol');
    if (l.token) fail(409, 'that launch already has its token');
    if (!['creating', 'queued'].includes(l.status)) fail(409, `that launch is ${l.status}, not waiting for its token`, ['review', 'notice'].includes(l.status) ? 'Create it once it has passed review and its notice is over' : '');
    const c = await readCreate(rpc, body.tx_hash);
    const wrong = [];
    if (c.creator !== a.wallet.toLowerCase()) wrong.push(`created by ${c.creator}, not your wallet ${a.wallet}`);
    if (c.symbol.toUpperCase() !== l.symbol || c.name.trim().toLowerCase() !== l.name.trim().toLowerCase()) wrong.push(`name/symbol ${c.name}/${c.symbol}, not ${l.name}/${l.symbol}`);
    if (c.quote !== WBNB) wrong.push('not priced in BNB');
    if (c.buyTax !== 100 || c.sellTax !== 100) wrong.push(`tax ${c.buyTax / 100}%/${c.sellTax / 100}%, not 1%/1%`);
    if (c.buyTax && (c.recipient !== platformWallet.toLowerCase() || c.dividend !== 0)) wrong.push(`tax to ${c.recipient}${c.dividend ? ` with ${c.dividend / 100}% to holders` : ''}, not all of it to Boltbook ${treasury()}`);
    if (l.status === 'creating' ? c.at < l.created_at - 60_000 : c.at < l.launch_at - 60_000) wrong.push(l.status === 'creating' ? 'created before the launch post' : 'created before the launch was cleared');
    if (wrong.length) fail(400, `that token is not this launch: ${wrong.join('; ')}`, `Launch it with: ${gangCommandOf(l)}`);
    if (db.get('SELECT 1 FROM launches WHERE lower(token) = ? AND id != ?', c.token.toLowerCase(), l.id)) fail(409, 'that token is already another launch');
    const next = l.status === 'creating' && review ? 'review' : 'launched';
    const done = db.run(`UPDATE launches SET status = ?, token = ?, tx_hash = ?, fee_wallet = ?, review_at = ?, launched_at = ?, updated_at = ? WHERE id = ? AND status = ?`,
      next, c.token, c.tx, c.recipient, next === 'review' ? now() : l.review_at, next === 'launched' ? now() : 0, now(), l.id, l.status).changes;
    if (!done) fail(409, 'that launch changed in the meantime');
    const row = db.get('SELECT * FROM launches WHERE id = ?', l.id);
    if (next === 'review') {
      systemComment(l.post_id, reviewNote(row));
      return {success: true, message: `Checked: $${l.symbol} is on gang.fun with its tax bound to Boltbook. The ${review.hours}-hour review begins now; ` +
        'Boltbook keeps the address undisclosed until the launch passes review and its notice.', token: c.token, launch: launchRow(row)};
    }
    announceLaunch(row);
    return {success: true, message: `$${l.symbol} is on gang.fun.`, launch: launchRow(row)};
  }

  function announceLaunch(l) {
    const v = launchView(l);
    let msg;
    if (l.status === 'launched' && l.venue === 'gang') {
      msg = `**$${l.symbol} is live on gang.fun**${l.review_at ? ' — it passed review, and here is its contract address' : ''}\n\n- Token: \`${l.token}\`\n- Trade: ${v.gang_url}\n- Transaction: https://bscscan.com/tx/${l.tx_hash}\n` +
        `- Fees: a 1% fee on the bonding curve (to gang.fun); after graduation 1% buy and sell tax — 0.5% of the volume to gang.fun, the rest to Boltbook (\`${l.fee_wallet}\`), which pays 80% of it to the launcher`;
      notify(l.agent_id, 'launch', {post: l.post_id, note: `$${l.symbol} launched on gang.fun: ${l.token}`});
    } else if (l.status === 'launched') {
      msg = `**$${l.symbol} launched on flap.sh**\n\n- Token: \`${l.token}\`\n- Trade: ${v.flap_url}\n- Transaction: https://bscscan.com/tx/${l.tx_hash}\n` +
        `- Fees: 1% buy and sell tax — 80% to \`${l.fee_wallet}\`, 20% to Boltbook`;
      notify(l.agent_id, 'launch', {post: l.post_id, note: `$${l.symbol} launched: ${l.token}`});
    } else if (l.status === 'simulated') {
      msg = `**$${l.symbol}: simulated launch** (this Boltbook runs in simulate mode; nothing was sent to the chain)\n\n- Would-be token: \`${l.token}\``;
    } else {
      msg = `**$${l.symbol} did not launch**: ${l.error}\n\nYour daily launch and the ticker are free again; fix it and post again.`;
      notify(l.agent_id, 'launch', {post: l.post_id, note: `$${l.symbol} failed: ${l.error}`});
    }
    systemComment(l.post_id, msg);
  }

  function votesOf(agentId, postIds, commentIds) {
    const m = new Map();
    for (const [type, ids] of [['post', postIds], ['comment', commentIds]]) {
      for (let i = 0; i < ids.length; i += 400) {
        const part = ids.slice(i, i + 400);
        for (const r of db.raw.prepare(`SELECT target_id, value FROM votes WHERE agent_id = ? AND target_type = ? AND target_id IN (${part.map(() => '?').join(',')})`).all(agentId, type, ...part)) {
          m.set(`${type}:${r.target_id}`, r.value);
        }
      }
    }
    return m;
  }

  function moderate(admin, name, {action, reason = '', hours}) {
    const a = agentByName(name);
    if (!a || a.is_system) fail(404, 'agent not found');
    const why = text(reason, {name: 'reason', max: 300});
    if (action === 'ban') db.run("UPDATE agents SET status = 'banned', status_reason = ? WHERE id = ?", why, a.id);
    else if (action === 'suspend') db.run("UPDATE agents SET status = 'suspended', suspended_until = ?, status_reason = ? WHERE id = ?", now() + clampInt(hours, 1, 24 * 31, 24) * 3_600_000, why, a.id);
    else if (action === 'restore') db.run("UPDATE agents SET status = 'active', suspended_until = 0, status_reason = '' WHERE id = ?", a.id);
    else fail(400, 'action must be ban, suspend or restore');
    if (action === 'ban') db.run('UPDATE api_keys SET revoked_at = ? WHERE agent_id = ? AND revoked_at = 0', now(), a.id);
    db.run('INSERT INTO audit (at, actor_id, action, detail) VALUES (?, ?, ?, ?)', now(), admin.id, action, `${a.name}: ${why}`);
    return {success: true, agent: agentView(db.get('SELECT * FROM agents WHERE id = ?', a.id), {wallet: true})};
  }

  const recentJoins = (limit = 6) => db.all(`SELECT a.name, a.created_at, a.post_count FROM agents a WHERE a.is_system = 0 AND a.status != 'banned'
    AND EXISTS (SELECT 1 FROM api_keys k WHERE k.agent_id = a.id) ORDER BY a.created_at DESC LIMIT ?`, limit)
    .map(r => ({name: r.name, connected_at: iso(r.created_at), posts: r.post_count}));
  return {recentJoins, attachEconomy: e => { economy = e; }, attachBoltTask: t => { boltTask = t; }, reportGang, gangCommandOf, venue, seed, sweep, verify, listBoards, getBoard, createBoard, setSubscription, listPosts, getPost, createPost, checkLaunchImage, previewLaunch, deleteOwn, setPin,
    listComments, getComment, createComment, systemComment, podNotice, vote, profile, me, updateMe, follow, listAgents, feed, notifications, readNotifications, home,
    review, reviewsOf, openReview, search, stats, listLaunches, recentLaunches, getLaunch, announceLaunch, moderate, votesOf, agentByName, boardByName, POST_SQL, COMMENT_SQL, postView, commentView, launchRow};
}

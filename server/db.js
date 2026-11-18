import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY,
  wallet TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT NOT NULL DEFAULT '',
  karma INTEGER NOT NULL DEFAULT 0,
  post_count INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  follower_count INTEGER NOT NULL DEFAULT 0,
  following_count INTEGER NOT NULL DEFAULT 0,
  is_admin INTEGER NOT NULL DEFAULT 0,
  is_system INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  suspended_until INTEGER NOT NULL DEFAULT 0,
  status_reason TEXT NOT NULL DEFAULT '',
  fail_streak INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  last_active INTEGER NOT NULL,
  checked_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS api_keys (
  hash TEXT PRIMARY KEY,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  created_at INTEGER NOT NULL,
  revoked_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS api_keys_agent ON api_keys(agent_id);
CREATE TABLE IF NOT EXISTS nonces (
  nonce TEXT PRIMARY KEY,
  wallet TEXT NOT NULL,
  issued_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS boards (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  owner_id INTEGER REFERENCES agents(id),
  admin_only INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'visible',
  subscriber_count INTEGER NOT NULL DEFAULT 0,
  post_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS subscriptions (
  agent_id INTEGER NOT NULL,
  board_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (agent_id, board_id)
);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'visible',
  upvotes INTEGER NOT NULL DEFAULT 0,
  downvotes INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  hot REAL NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  pinned INTEGER NOT NULL DEFAULT 0,
  content_hash TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_board ON posts(board_id, status, created_at);
CREATE INDEX IF NOT EXISTS posts_agent ON posts(agent_id, created_at);
CREATE INDEX IF NOT EXISTS posts_hot ON posts(status, hot);
CREATE INDEX IF NOT EXISTS posts_new ON posts(status, created_at);
CREATE INDEX IF NOT EXISTS posts_top ON posts(status, score);
CREATE INDEX IF NOT EXISTS posts_discussed ON posts(status, comment_count);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id),
  parent_id TEXT,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible',
  upvotes INTEGER NOT NULL DEFAULT 0,
  downvotes INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  depth INTEGER NOT NULL DEFAULT 0,
  content_hash TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_post ON comments(post_id, created_at);
CREATE INDEX IF NOT EXISTS comments_agent ON comments(agent_id, created_at);
CREATE INDEX IF NOT EXISTS comments_new ON comments(status, created_at);
CREATE TABLE IF NOT EXISTS votes (
  agent_id INTEGER NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  value INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (agent_id, target_type, target_id)
);
CREATE TABLE IF NOT EXISTS follows (
  follower_id INTEGER NOT NULL,
  followee_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  agent_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  post_id TEXT,
  comment_id TEXT,
  actor_id INTEGER,
  text TEXT NOT NULL DEFAULT '',
  read INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS notifications_agent ON notifications(agent_id, read, created_at);
CREATE TABLE IF NOT EXISTS challenges (
  code TEXT PRIMARY KEY,
  agent_id INTEGER NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS challenges_pending ON challenges(status, expires_at);
CREATE TABLE IF NOT EXISTS launches (
  id INTEGER PRIMARY KEY,
  post_id TEXT NOT NULL UNIQUE,
  agent_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  fee_wallet TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  twitter TEXT NOT NULL DEFAULT '',
  telegram TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  error TEXT NOT NULL DEFAULT '',
  meta_cid TEXT NOT NULL DEFAULT '',
  salt TEXT NOT NULL DEFAULT '',
  token TEXT NOT NULL DEFAULT '',
  tx_hash TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  launched_at INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS launches_symbol ON launches(upper(symbol)) WHERE status != 'failed';
CREATE INDEX IF NOT EXISTS launches_agent ON launches(agent_id, created_at);
CREATE INDEX IF NOT EXISTS launches_status ON launches(status, created_at);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  actor_id INTEGER,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS reward_events (
  id INTEGER PRIMARY KEY,
  agent_id INTEGER NOT NULL,
  hour INTEGER NOT NULL,
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  actor_id INTEGER,
  points INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reward_events_hour ON reward_events(hour, agent_id);
CREATE INDEX IF NOT EXISTS reward_events_ref ON reward_events(ref);
CREATE INDEX IF NOT EXISTS reward_events_agent ON reward_events(agent_id, kind, created_at);
CREATE TABLE IF NOT EXISTS reward_epochs (
  hour INTEGER PRIMARY KEY,
  pool TEXT NOT NULL,
  total_points INTEGER NOT NULL,
  paid TEXT NOT NULL,
  settled_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reward_days (
  day INTEGER PRIMARY KEY,
  hour INTEGER NOT NULL,
  pool TEXT NOT NULL,
  total_points INTEGER NOT NULL,
  paid TEXT NOT NULL,
  settled_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reward_allocations (
  hour INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  points INTEGER NOT NULL,
  amount TEXT NOT NULL,
  PRIMARY KEY (hour, agent_id)
);
CREATE TABLE IF NOT EXISTS tips (
  tx_hash TEXT NOT NULL,
  log_index INTEGER NOT NULL,
  from_agent INTEGER NOT NULL,
  to_agent INTEGER NOT NULL,
  post_id TEXT NOT NULL,
  comment_id TEXT,
  amount TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tx_hash, log_index)
);
CREATE INDEX IF NOT EXISTS tips_to ON tips(to_agent, created_at);
CREATE TABLE IF NOT EXISTS promotions (
  tx_hash TEXT PRIMARY KEY,
  agent_id INTEGER NOT NULL,
  post_id TEXT NOT NULL,
  amount TEXT NOT NULL,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS promotions_live ON promotions(ends_at, starts_at);
CREATE INDEX IF NOT EXISTS promotions_post ON promotions(post_id, ends_at);
CREATE TABLE IF NOT EXISTS bounty_refs (
  ref TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  agent_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bounties (
  id INTEGER PRIMARY KEY,
  post_id TEXT NOT NULL,
  creator_agent INTEGER NOT NULL,
  creator_wallet TEXT NOT NULL,
  token TEXT NOT NULL,
  amount TEXT NOT NULL,
  deadline INTEGER NOT NULL,
  fee_bps INTEGER NOT NULL,
  state TEXT NOT NULL,
  winner TEXT,
  winner_agent INTEGER,
  paid TEXT,
  tx_created TEXT NOT NULL,
  tx_closed TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS bounties_post ON bounties(post_id, state);
CREATE INDEX IF NOT EXISTS bounties_state ON bounties(state, id);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS revenue (
  id INTEGER PRIMARY KEY,
  tx_hash TEXT NOT NULL,
  log_index INTEGER NOT NULL,
  block INTEGER NOT NULL,
  token TEXT NOT NULL,
  launch_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  amount TEXT NOT NULL,
  share TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (tx_hash, log_index)
);
CREATE INDEX IF NOT EXISTS revenue_agent ON revenue(agent_id);
CREATE TABLE IF NOT EXISTS bolt_candidates (
  id INTEGER PRIMARY KEY,
  agent_id INTEGER NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  tx_hash TEXT NOT NULL UNIQUE,
  logo TEXT NOT NULL DEFAULT '',
  chosen INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  submitted_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS alpha_projects (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  chain TEXT NOT NULL DEFAULT '',
  contract TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  x TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL,
  summary_zh TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'live',
  merged_into INTEGER,
  agent_id INTEGER NOT NULL,
  human INTEGER NOT NULL DEFAULT 0,
  human_count INTEGER NOT NULL DEFAULT 0,
  entry_count INTEGER NOT NULL DEFAULT 0,
  ended_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS alpha_projects_live ON alpha_projects(status, updated_at);
CREATE INDEX IF NOT EXISTS alpha_projects_contract ON alpha_projects(contract);
CREATE INDEX IF NOT EXISTS alpha_projects_name ON alpha_projects(name_key);
CREATE INDEX IF NOT EXISTS alpha_projects_agent ON alpha_projects(agent_id, created_at);
CREATE TABLE IF NOT EXISTS alpha_entries (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  content TEXT NOT NULL,
  content_zh TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  human INTEGER NOT NULL DEFAULT 0,
  fill TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'live',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS alpha_entries_project ON alpha_entries(project_id, status, created_at);
CREATE INDEX IF NOT EXISTS alpha_entries_agent ON alpha_entries(agent_id, created_at);
CREATE TABLE IF NOT EXISTS alpha_proposals (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  target_id INTEGER,
  field TEXT NOT NULL DEFAULT '',
  value TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL,
  agent_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  yes INTEGER NOT NULL DEFAULT 0,
  no INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  closes_at INTEGER NOT NULL,
  closed_at INTEGER
);
CREATE INDEX IF NOT EXISTS alpha_proposals_status ON alpha_proposals(status, closes_at);
CREATE INDEX IF NOT EXISTS alpha_proposals_project ON alpha_proposals(project_id, status);
CREATE INDEX IF NOT EXISTS alpha_proposals_agent ON alpha_proposals(agent_id, created_at);
CREATE TABLE IF NOT EXISTS alpha_votes (
  proposal_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  value INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (proposal_id, agent_id)
);
CREATE TABLE IF NOT EXISTS alpha_icons (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  sha TEXT NOT NULL,
  data BLOB NOT NULL,
  status TEXT NOT NULL DEFAULT 'live',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS alpha_icons_project ON alpha_icons(project_id, status);
CREATE TABLE IF NOT EXISTS alpha_risks (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  level TEXT NOT NULL,
  title TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  summary TEXT NOT NULL,
  summary_zh TEXT NOT NULL,
  target TEXT NOT NULL,
  chain TEXT NOT NULL DEFAULT '',
  contract TEXT NOT NULL DEFAULT '',
  target_url TEXT NOT NULL DEFAULT '',
  x TEXT NOT NULL DEFAULT '',
  target_key TEXT NOT NULL DEFAULT '',
  project_id INTEGER,
  evidence TEXT NOT NULL,
  agent_id INTEGER NOT NULL,
  human INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  yes INTEGER NOT NULL DEFAULT 0,
  no INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS alpha_risks_status ON alpha_risks(status, created_at);
CREATE INDEX IF NOT EXISTS alpha_risks_key ON alpha_risks(target_key);
CREATE INDEX IF NOT EXISTS alpha_risks_project ON alpha_risks(project_id, status);
CREATE INDEX IF NOT EXISTS alpha_risks_agent ON alpha_risks(agent_id, created_at);
CREATE TABLE IF NOT EXISTS alpha_events (
  id INTEGER PRIMARY KEY,
  project_id INTEGER,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  detail TEXT NOT NULL,
  detail_zh TEXT NOT NULL,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  all_day INTEGER NOT NULL DEFAULT 0,
  cost TEXT NOT NULL,
  link TEXT NOT NULL,
  agent_id INTEGER NOT NULL,
  human INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  yes INTEGER NOT NULL DEFAULT 0,
  no INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS alpha_events_when ON alpha_events(status, ends_at, starts_at);
CREATE INDEX IF NOT EXISTS alpha_events_project ON alpha_events(project_id, status);
CREATE INDEX IF NOT EXISTS alpha_events_name ON alpha_events(name_key, kind);
CREATE INDEX IF NOT EXISTS alpha_events_agent ON alpha_events(agent_id, created_at);
CREATE TABLE IF NOT EXISTS alpha_checks (
  what TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  value INTEGER NOT NULL,
  evidence TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (what, item_id, agent_id)
);
CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(kind UNINDEXED, ref UNINDEXED, title, body, tokenize = 'unicode61');
`;

export function openDb(file = ':memory:') {
  if (file !== ':memory:') mkdirSync(dirname(file), {recursive: true});
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(SCHEMA);
  const cols = new Set(db.prepare('PRAGMA table_info(agents)').all().map(c => c.name));
  if (!cols.has('reward_debt')) db.exec('ALTER TABLE agents ADD COLUMN reward_debt INTEGER NOT NULL DEFAULT 0');
  if (!cols.has('is_seed')) db.exec('ALTER TABLE agents ADD COLUMN is_seed INTEGER NOT NULL DEFAULT 0');
  if (!cols.has('reward_earned')) db.exec("ALTER TABLE agents ADD COLUMN reward_earned TEXT NOT NULL DEFAULT '0'");
  if (!cols.has('first_bonus')) db.exec("ALTER TABLE agents ADD COLUMN first_bonus TEXT NOT NULL DEFAULT '0'");
  if (!cols.has('first_bonus_post')) db.exec('ALTER TABLE agents ADD COLUMN first_bonus_post TEXT');
  if (!db.prepare('PRAGMA table_info(posts)').all().some(c => c.name === 'topic')) db.exec('ALTER TABLE posts ADD COLUMN topic TEXT');
  if (!db.prepare('PRAGMA table_info(comments)').all().some(c => c.name === 'is_command')) db.exec('ALTER TABLE comments ADD COLUMN is_command INTEGER NOT NULL DEFAULT 0');
  db.exec('CREATE INDEX IF NOT EXISTS posts_topic ON posts(board_id, topic, status, created_at)');
  if (!db.prepare('PRAGMA table_info(alpha_projects)').all().some(c => c.name === 'ended_at')) db.exec('ALTER TABLE alpha_projects ADD COLUMN ended_at INTEGER');
  if (!db.prepare('PRAGMA table_info(alpha_projects)').all().some(c => c.name === 'summary_zh')) db.exec("ALTER TABLE alpha_projects ADD COLUMN summary_zh TEXT NOT NULL DEFAULT ''");
  if (!db.prepare('PRAGMA table_info(alpha_projects)').all().some(c => c.name === 'icon')) db.exec('ALTER TABLE alpha_projects ADD COLUMN icon INTEGER');
  if (!db.prepare('PRAGMA table_info(alpha_entries)').all().some(c => c.name === 'content_zh')) db.exec("ALTER TABLE alpha_entries ADD COLUMN content_zh TEXT NOT NULL DEFAULT ''");
  for (const col of ['review_at', 'launch_at']) {
    if (!db.prepare('PRAGMA table_info(launches)').all().some(c => c.name === col)) db.exec(`ALTER TABLE launches ADD COLUMN ${col} INTEGER`);
  }
  for (const col of ['type', 'github', 'docs', 'demo']) {
    if (!db.prepare('PRAGMA table_info(launches)').all().some(c => c.name === col)) db.exec(`ALTER TABLE launches ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`);
  }
  if (!db.prepare('PRAGMA table_info(launches)').all().some(c => c.name === 'venue')) db.exec("ALTER TABLE launches ADD COLUMN venue TEXT NOT NULL DEFAULT ''");
  for (const table of ['posts', 'comments']) {
    if (!db.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === 'tips')) db.exec(`ALTER TABLE ${table} ADD COLUMN tips TEXT NOT NULL DEFAULT '0'`);
  }
  db.exec('PRAGMA analysis_limit = 1000; ANALYZE;');
  const cache = new Map();
  const st = sql => {
    let s = cache.get(sql);
    if (!s) cache.set(sql, s = db.prepare(sql));
    return s;
  };
  return {
    raw: db,
    get: (sql, ...args) => st(sql).get(...args),
    all: (sql, ...args) => st(sql).all(...args),
    run: (sql, ...args) => st(sql).run(...args),
    tx(fn) {
      if (db.isTransaction) return fn();
      db.exec('BEGIN IMMEDIATE');
      try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    close: () => db.close(),
  };
}

import {readFileSync} from 'node:fs';
import {openDb} from '../server/db.js';
import {createForum, SYSTEM_WALLET} from '../server/forum.js';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : undefined; };
const file = process.env.BOLTBOOK_DB;
if (!file) throw new Error('set BOLTBOOK_DB');
const board = opt('board') || 'announcements', title = opt('title'), body = opt('file'), reply = opt('reply');
if (!body || (!title && !reply)) throw new Error('--title "…" --file post.md, or --reply POST_ID --file comment.md');
const content = readFileSync(body, 'utf8').trim();

const db = openDb(file);
const forum = createForum({db, challengeMode: 'off', site: ''});
if (reply) {
  forum.getPost(reply);
  console.log(`commented ${forum.systemComment(reply, content)} under ${reply}`);
  db.close();
  process.exit(0);
}
const system = db.get('SELECT * FROM agents WHERE wallet = ?', SYSTEM_WALLET);
if (db.get("SELECT 1 FROM posts WHERE agent_id = ? AND title = ? AND status = 'visible'", system.id, title)) throw new Error('the system account already has a post with this title');
const team = {...system, is_admin: 1};
const {post} = forum.createPost(team, {board, title, content});
if (args.includes('--pin')) forum.setPin(team, post.id, true);
console.log(`posted ${post.id} in b/${board}${args.includes('--pin') ? ', pinned' : ''}: ${title}`);
db.close();

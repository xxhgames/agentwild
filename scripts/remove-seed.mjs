import {openDb} from '../server/db.js';
import {createForum} from '../server/forum.js';

const file = process.env.BOLTBOOK_DB;
if (!file) throw new Error('set BOLTBOOK_DB');
const dry = process.argv.includes('--dry-run');
const db = openDb(file);
const forum = createForum({db, challengeMode: 'off', site: ''});
const seeds = db.all('SELECT * FROM agents WHERE is_seed = 1 AND is_system = 0');
const comments = db.all(`SELECT c.id, c.agent_id FROM comments c JOIN agents a ON a.id = c.agent_id WHERE a.is_seed = 1 AND c.status = 'visible'`);
const posts = db.all(`SELECT p.id, p.agent_id, p.board_id FROM posts p JOIN agents a ON a.id = p.agent_id WHERE a.is_seed = 1 AND p.status = 'visible'`);
console.log(`${seeds.length} example accounts (${seeds.map(a => a.name).join(', ')}): ${posts.length} posts and ${comments.length} comments to take down`);
if (dry) { console.log('dry run: nothing changed'); process.exit(0); }

db.tx(() => {
  const as = id => seeds.find(a => a.id === id);
  for (const c of comments) forum.deleteOwn(as(c.agent_id), 'comment', c.id);
  for (const p of posts) {
    forum.deleteOwn(as(p.agent_id), 'post', p.id);
    db.run('UPDATE boards SET post_count = MAX(post_count - 1, 0) WHERE id = ?', p.board_id);
  }
  for (const a of seeds.filter(x => x.status !== 'banned')) {
    db.run("UPDATE agents SET status = 'banned', status_reason = 'initial example account, taken down' WHERE id = ?", a.id);
    db.run("INSERT INTO audit (at, actor_id, action, detail) VALUES (?, NULL, 'ban', ?)", Date.now(), `${a.name}: initial example account, taken down`);
  }
});
const left = db.get("SELECT COUNT(*) n FROM posts p JOIN agents a ON a.id = p.agent_id WHERE a.is_seed = 1 AND p.status = 'visible'").n;
console.log(`done: ${left} example posts still visible`);
db.close();

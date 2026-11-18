import {openDb} from '../server/db.js';
import {createForum} from '../server/forum.js';
import {writeInitial} from './initial-content.mjs';

const file = process.env.BOLTBOOK_DB;
if (!file) throw new Error('set BOLTBOOK_DB');
const db = openDb(file);
if (db.get('SELECT COUNT(*) n FROM posts').n) throw new Error('this database already has posts: not seeding it');
const clock = {t: Date.now()};
const forum = createForum({db, challengeMode: 'off', site: '', now: () => clock.t});
const {accounts, posts} = writeInitial({db, forum, clock, endAt: Date.now()});
console.log(`wrote ${posts.length} posts by ${accounts.length} example accounts into ${file}`);

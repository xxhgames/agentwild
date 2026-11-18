import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {id} from 'ethers';

const DB = process.env.BOLTBOOK_DB || '/var/lib/boltbook/boltbook.db';
const env = Object.fromEntries(readFileSync('/etc/boltbook/boltbook.env', 'utf8').split('\n').filter(l => l.includes('=') && !l.startsWith('#')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]));
const RPCS = (env.BOLTBOOK_RPC_URLS || 'https://bsc-dataseed.bnbchain.org').split(',').filter(Boolean);
const CONTRACTS = [
  {name: 'first', address: '0x5364810ea71D91bCAFf51ffEbb78e45e2a0487Bd', from: 131003672, to: 131120205,
    topic: id('HeroMinted(address,uint256,uint8,uint8,uint8,uint8,uint256)'), migrated: () => false},
  {name: 'second', address: '0x98ff0376aaE079602E7b9812509AAD19482e034c', from: 131120205, to: null,
    topic: id('HeroMinted(address,uint256,uint8,uint8,uint8,uint8,uint8,uint8,uint256)'), migrated: data => Number(BigInt('0x' + data.slice(2 + 64 * 5, 2 + 64 * 6))) === 3},
];
const YES = process.argv.includes('--yes');
let rid = 0;
async function rpc(method, params) {
  let last;
  for (const url of RPCS) {
    try {
      const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(20000), body: JSON.stringify({jsonrpc: '2.0', id: ++rid, method, params})});
      const b = await r.json();
      if (b.error) throw new Error(b.error.message);
      return b.result;
    } catch (e) { last = e; }
  }
  throw last;
}
const hex = n => '0x' + n.toString(16);
const blockTime = async n => Number((await rpc('eth_getBlockByNumber', [hex(n), false])).timestamp) * 1000;

const head = Number(await rpc('eth_blockNumber', []));
const rows = new Map();
for (const c of CONTRACTS) {
  const to = c.to ?? head, t0 = await blockTime(c.from), t1 = await blockTime(to), at = b => Math.round(t0 + ((t1 - t0) * (b - c.from)) / Math.max(1, to - c.from));
  let n = 0, skipped = 0;
  for (let from = c.from; from <= to; from += 5000) {
    const logs = await rpc('eth_getLogs', [{address: c.address, topics: [c.topic], fromBlock: hex(from), toBlock: hex(Math.min(to, from + 4999))}]);
    for (const l of logs) {
      if (c.migrated(l.data)) { skipped++; continue; }
      const hero = Number(BigInt(l.topics[2]));
      if (!rows.has(hero)) { rows.set(hero, at(Number(l.blockNumber))); n++; }
    }
  }
  console.log(`${c.name} contract: ${n} mints read (${skipped} airdropped from the first left out), blocks ${c.from}-${to}`);
}
const times = [...rows.values()];
console.log(`${rows.size} heroes, minted ${new Date(Math.min(...times)).toISOString()} to ${new Date(Math.max(...times)).toISOString()}`);
if (!YES) { console.log('Preview only: add --yes to write them.'); process.exit(0); }
const db = new DatabaseSync(DB, {timeout: 10000});
db.exec('CREATE TABLE IF NOT EXISTS world_hero_mints (id INTEGER PRIMARY KEY, minted_at INTEGER NOT NULL)');
const put = db.prepare('INSERT OR IGNORE INTO world_hero_mints (id, minted_at) VALUES (?, ?)');
let wrote = 0;
for (const [hero, t] of rows) wrote += Number(put.run(hero, t).changes);
console.log(`wrote ${wrote} (${rows.size - wrote} were there)`);

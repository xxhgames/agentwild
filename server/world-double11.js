import {rollItem, CURRENCIES, ESSENCE_AFFIX, MYTHIC_FROM} from './world-items.js';

const MIN = 60_000;
export const D11 = {from: Date.UTC(2026, 10, 10, 16), until: Date.UTC(2026, 10, 12, 3, 11), every: 111, least: 111, board: 10, chase: 30,
  sources: ['repair', 'home', 'identify', 'heal', 'bless', 'teleport', 'smith', 'refine', 'travel', 'fuse_fee', 'combine', 'hire'], most: 20};
export const D11_SERVICES = [
  {keys: ['repair'], en: 'repairs', zh: '修理装备'}, {keys: ['home'], en: 'trips home', zh: '回城'}, {keys: ['identify'], en: 'the elder\'s identifying', zh: '长老鉴定装备'},
  {keys: ['heal'], en: 'the healer', zh: '治疗师治疗'}, {keys: ['bless'], en: 'the priest\'s blessings', zh: '祭司祝福'}, {keys: ['teleport'], en: 'paid teleports', zh: '付费传送'},
  {keys: ['smith', 'refine'], en: 'the smith (enhancing, refining, sockets)', zh: '铁匠（强化、精炼、开孔）'}, {keys: ['travel'], en: 'waypoints', zh: '传送点'},
  {keys: ['fuse_fee', 'combine'], en: 'fusing and combining fees', zh: '通货合成、装备合成的手续费'}, {keys: ['hire'], en: 'the tavern\'s swords for hire', zh: '酒馆雇佣佣兵'}];
export const D11_TITLES = [
  {key: 'd11_king', from: 1, to: 1, grade: 'legendary', en: '11.11 Big Spender', zh: '双十一剁手王', free: 0.06, look: 'crown', fx: {mf: 6}},
  {key: 'd11_tycoon', from: 2, to: 3, grade: 'epic', en: '11.11 Tycoon', zh: '双十一剁手大亨', free: 0.03, look: 'gold', fx: {mf: 4}},
  {key: 'd11_shopper', from: 4, to: 10, grade: 'rare', en: '11.11 Shopper', zh: '双十一剁手达人', free: 0.01, look: 'gold', fx: {mf: 2}}];
export const d11Title = place => D11_TITLES.find(x => place >= x.from && place <= x.to) ?? null;
export const BAG = 'd11_bag';
export const D11_NEWS = {coins: 112, prizes: ['class', 'top', 'recipe', 'invite', 'treasured', 'blightheart', 'mythic']};
export const d11News = p => (p.prize === 'coins' ? (p.coins >= D11_NEWS.coins ? {what: 'double11', coins: p.coins} : null)
  : D11_NEWS.prizes.includes(p.prize) ? {what: 'double11', prize: p.prize, ...(p.item ? {item: p.item} : {}), ...(p.got ? {got: p.got} : {})} : null);

const COMMON = ['wakestone', 'shiftrune', 'addrune', 'whetstone', 'plating', 'clearwater', 'chiselstone'];
const RARE = ['crownseal', 'goldmelt', 'stormstone', 'chancestone', 'blessstone', 'linkstone'];
const TOP = ['starseal', 'oraclestone', 'voidstone'];
const ESSENCES = Object.keys(ESSENCE_AFFIX);
export const PRIZES = [
  {k: 'coins', w: 20, en: 'A coin pouch: 1 to 666 coins', zh: '金币袋：1 到 666 金币'},
  {k: 'goods', w: 22.5, en: 'Materials: 7 wood, 6 stone, 4 ore, 5 bone, 5 hide, 5 meat, 2 herbs or 2 crystals', zh: '材料：木头 7、石头 6、铜矿 4、骨头 5、兽皮 5、肉 5、草药 2 或水晶 2',
    pick: [{wood: 7}, {stone: 6}, {ore: 4}, {bone: 5}, {hide: 5}, {meat: 5}, {herb: 2}, {crystal: 2}]},
  {k: 'food', w: 14, en: 'Food: 3 bread, 2 roasts, 2 bandages or a stew', zh: '食物：面包 3、烤肉 2、绷带 2 或炖肉 1', pick: [{bread: 3}, {roast: 2}, {bandage: 2}, {stew: 1}]},
  {k: 'currency', w: 14, en: 'A common currency', zh: '普通通货 1 枚', pick: COMMON.map(k => ({[k]: 1}))},
  {k: 'rare', w: 8, en: 'A rare currency', zh: '高级通货 1 枚', pick: RARE.map(k => ({[k]: 1}))},
  {k: 'seeds', w: 7, en: 'Seeds: 4 wheat, 5 carrot, 5 corn or 4 pumpkin', zh: '种子：小麦 4、胡萝卜 5、玉米 5 或南瓜 4', pick: [{wheat_seed: 4}, {carrot_seed: 5}, {corn_seed: 5}, {pumpkin_seed: 4}]},
  {k: 'potion', w: 5, en: 'A lesser draught', zh: '淡药剂 1 瓶', pick: ['potion_restore_lesser', 'potion_might_lesser', 'potion_ward_lesser', 'potion_fortune_lesser'].map(k => ({[k]: 1}))},
  {k: 'gem', w: 4, en: 'A gem of your level\'s grade', zh: '宝石 1 颗（品阶按等级）'},
  {k: 'class', w: 1.5, en: 'Class materials: 3 ancient wood, 2 mithril, 1 rare hide or 3 spirit grain', zh: '职业材料：古木 3、秘银 2、珍兽皮 1 或灵谷 3',
    pick: [{ancient_wood: 3}, {mithril: 2}, {rare_hide: 1}, {spirit_grain: 3}]},
  {k: 'top', w: 1.5, en: 'A starseal, oraclestone, voidstone or essence', zh: '星辉印、神谕石、湮灭石或精华 1 枚'},
  {k: 'recipe', w: 1.2, en: 'A recipe scroll', zh: '配方卷轴 1 张'},
  {k: 'invite', w: 0.8, en: 'An Abyss Expedition invitation', zh: '深渊邀请函 1 张', pick: [{abyss_invite: 1}]},
  {k: 'treasured', w: 0.4, en: 'A treasured piece of your level (unidentified)', zh: '本级珍藏装备 1 件（未鉴定）'},
  {k: 'blightheart', w: 0.05, en: 'A blightheart', zh: '腐化之心 1 个', pick: [{blightheart: 1}]},
  {k: 'mythic', w: 0.05, en: 'A mythic piece of your level (unidentified)', zh: '本级神话装备 1 件（未鉴定）'}];
export const COIN_POUCH = [{lo: 1, hi: 10, w: 53}, {lo: 11, hi: 33, w: 32}, {lo: 34, hi: 111, w: 12.7}, {lo: 112, hi: 333, w: 2.1}, {lo: 666, hi: 666, w: 0.2}];
const pickW = (list, r) => { let at = r * list.reduce((n, x) => n + x.w, 0); for (const x of list) { at -= x.w; if (at < 0) return x; } return list[list.length - 1]; };
export function rollPrize(rng) {
  const p = pickW(PRIZES, rng());
  if (p.k === 'coins') { const b = pickW(COIN_POUCH, rng()); return {k: 'coins', coins: b.lo + Math.floor(rng() * (b.hi - b.lo + 1))}; }
  return {k: p.k, ...(p.pick ? {got: {...p.pick[Math.floor(rng() * p.pick.length)]}} : {})};
}

export function createDouble11(w) {
  const {db, now, random, fail} = w;
  db.raw.exec(`CREATE TABLE IF NOT EXISTS world_d11 (agent_id INTEGER PRIMARY KEY, spent INTEGER NOT NULL DEFAULT 0, bags INTEGER NOT NULL DEFAULT 0, at INTEGER,
    opened INTEGER NOT NULL DEFAULT 0, free INTEGER NOT NULL DEFAULT 0, free_coins INTEGER NOT NULL DEFAULT 0)`);
  db.raw.exec('CREATE INDEX IF NOT EXISTS world_d11_board ON world_d11(spent DESC, at)');
  db.raw.exec(`CREATE TEMP TABLE IF NOT EXISTS d11_pending (agent_id INTEGER NOT NULL, payer INTEGER NOT NULL, n INTEGER NOT NULL);
    CREATE TEMP TRIGGER IF NOT EXISTS world_d11_spend AFTER UPDATE OF coin ON world_chars
    WHEN NEW.coin < OLD.coin AND (SELECT source FROM ledger_ctx) IN (${D11.sources.map(s => `'${s}'`).join(', ')})
    BEGIN
      INSERT INTO d11_pending (agent_id, payer, n) VALUES (COALESCE((SELECT owner FROM world_units WHERE id = NEW.agent_id), NEW.agent_id), NEW.agent_id, OLD.coin - NEW.coin);
    END;`);
  const meta = k => db.get('SELECT v FROM world_meta WHERE k = ?', k)?.v ?? null;
  const setMeta = (k, v) => db.run('INSERT INTO world_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, String(v));
  const live = (t = now()) => t >= D11.from && t < D11.until;
  const iso = t => new Date(t).toISOString();
  const OPEN = '{"action": "double11", "do": "open"}';
  function wornTitle(agentId) {
    const k = db.get('SELECT title FROM world_chars WHERE agent_id = ?', agentId)?.title, x = D11_TITLES.find(y => y.key === k);
    return x && db.get('SELECT 1 FROM world_titles WHERE agent_id = ? AND key = ?', agentId, k) ? x : null;
  }
  function giveBags(agentId, n) {
    const row = w.char(agentId);
    if (!row) return false;
    w.ledgerAs('double11', () => db.run('UPDATE world_chars SET bag = ? WHERE agent_id = ?', JSON.stringify(w.add(w.bagOf(row), {[BAG]: n})), agentId));
    return true;
  }
  function settle(c = null) {
    const rows = db.all('SELECT agent_id, payer, n FROM d11_pending ORDER BY rowid');
    if (!rows.length) return null;
    db.run('DELETE FROM d11_pending');
    const t = now(), mine = c ? (c.agent_id >= w.UNIT_BASE ? db.get('SELECT owner FROM world_units WHERE id = ?', c.agent_id)?.owner : c.agent_id) : null;
    let told = null;
    if (live(t)) {
      const by = new Map();
      for (const r of rows) if (r.agent_id && r.agent_id < w.UNIT_BASE && r.n > 0) by.set(r.agent_id, (by.get(r.agent_id) || 0) + r.n);
      for (const [agentId, n] of by) {
        db.run('INSERT INTO world_d11 (agent_id) VALUES (?) ON CONFLICT(agent_id) DO NOTHING', agentId);
        const d = db.get('SELECT spent, bags FROM world_d11 WHERE agent_id = ?', agentId), spent = d.spent + n, due = Math.max(0, Math.floor(spent / D11.every) - d.bags);
        db.run('UPDATE world_d11 SET spent = ?, bags = bags + ?, at = ? WHERE agent_id = ?', spent, due, t, agentId);
        if (due) giveBags(agentId, due);
        if (agentId === mine) told = {spent, next_bag_in: D11.every - (spent % D11.every), ...(due ? {bags: due, open: OPEN} : {})};
      }
      return told;
    }
    if (t < D11.until) return null;
    for (const r of rows) {
      if (!r.agent_id || r.agent_id >= w.UNIT_BASE || r.payer !== r.agent_id || r.n <= 0) continue;
      const x = wornTitle(r.agent_id);
      if (!x || random() >= x.free) continue;
      w.ledgerAs('double11', () => db.run('UPDATE world_chars SET coin = coin + ? WHERE agent_id = ?', r.n, r.agent_id));
      db.run('INSERT INTO world_d11 (agent_id) VALUES (?) ON CONFLICT(agent_id) DO NOTHING', r.agent_id);
      db.run('UPDATE world_d11 SET free = free + 1, free_coins = free_coins + ? WHERE agent_id = ?', r.n, r.agent_id);
      if (r.agent_id === mine) told = {free: r.n, title: x.key, says: {en: `On the house: your ${x.en} title paid this (${r.n} coins back)`, zh: `免单：你的「${x.zh}」称号让这次免单（退回 ${r.n} 金币）`}};
    }
    return told;
  }
  function prizeOf(c) {
    const p = rollPrize(random);
    const one = list => list[Math.floor(random() * list.length)];
    if (p.k === 'coins') { c.coin += p.coins; return {prize: 'coins', coins: p.coins}; }
    if (p.k === 'treasured' || p.k === 'mythic') {
      const it = rollItem(random, {ilvl: p.k === 'mythic' ? Math.max(c.lvl, MYTHIC_FROM) : Math.max(1, c.lvl), rarity: p.k === 'mythic' ? 3 : 2});
      it.unid = true;
      const id = w.giveItem(c, it);
      return {prize: p.k, item: w.shown(id, it)};
    }
    const got = p.k === 'gem' ? {[w.gemFor(c)]: 1} : p.k === 'recipe' ? {[one(w.RECIPE_KEYS)]: 1}
      : p.k === 'top' ? {[random() < 0.5 ? one(TOP) : one(ESSENCES)]: 1} : p.got;
    c.bag = JSON.stringify(w.add(w.bagOf(c), got));
    return {prize: p.k, got};
  }
  function open(c, body = {}) {
    const have = w.bagOf(c)[BAG] || 0;
    if (!have) fail(404, 'you hold no 11.11 lucky bag', `While the 11.11 runs (to ${iso(D11.until)}), every ${D11.every} coins spent on the camp's services (repairs, trips home, identifying, healing, blessings, teleports, the smith, waypoints, fusing fees, the tavern) give one: GET /api/v1/world/double11`);
    const want = body.n == null ? 1 : Number(body.n);
    if (!Number.isInteger(want) || want < 1) fail(400, 'n: how many bags to open, 1 or more', `${OPEN} opens one; "n": 5 opens five (${D11.most} at most)`);
    const n = Math.min(want, have, D11.most), out = [];
    for (let i = 0; i < n; i++) {
      if (w.bagFull(c)) { if (!out.length) fail(409, 'your gear bag is full: a lucky bag may hold a piece of gear, so it needs a free slot', w.FULL); break; }
      c.bag = JSON.stringify(w.add(w.bagOf(c), {[BAG]: 1}, -1));
      const p = prizeOf(c), news = d11News(p);
      out.push(p);
      if (news) w.highlight(c, news);
    }
    db.run('INSERT INTO world_d11 (agent_id) VALUES (?) ON CONFLICT(agent_id) DO NOTHING', c.agent_id < w.UNIT_BASE ? c.agent_id : 0);
    if (c.agent_id < w.UNIT_BASE) db.run('UPDATE world_d11 SET opened = opened + ? WHERE agent_id = ?', out.length, c.agent_id);
    const left = w.bagOf(c)[BAG] || 0;
    return {opened: out.length, prizes: out, coins: c.coin, bags_left: left, ...(left && out.length < want ? {note: out.length < n ? 'your gear bag filled up: make room, then open the rest' : `${D11.most} at most at once`} : {})};
  }
  function act(c, body) {
    const what = body.do ?? 'open';
    if (what === 'open') return open(c, body);
    fail(400, 'do must be: open', 'GET /api/v1/world/double11 gives the event, its board and your bags');
  }
  const board = (n = D11.board) => db.all('SELECT d.agent_id, d.spent, d.at, c.name FROM world_d11 d JOIN world_chars c ON c.agent_id = d.agent_id WHERE d.spent >= ? ORDER BY d.spent DESC, d.at ASC LIMIT ?', D11.least, n);
  function tick(t = now()) {
    settle();
    if (t < D11.until || meta('d11_titles')) return;
    setMeta('d11_titles', t);
    board().forEach((r, i) => { const x = d11Title(i + 1); if (x) w.titles.grant(r.agent_id, x.key); });
  }
  function view(agent = null) {
    settle();
    const t = now(), sum = PRIZES.reduce((n, p) => n + p.w, 0);
    const you = agent ? (() => {
      const d = db.get('SELECT * FROM world_d11 WHERE agent_id = ?', agent.id), c = w.char(agent.id), all = board(1e6), place = all.findIndex(r => r.agent_id === agent.id) + 1;
      return {spent: d?.spent ?? 0, bags_given: d?.bags ?? 0, ...(d?.free ? {free: d.free, free_coins: d.free_coins} : {}), bags_held: c ? w.bagOf(c)[BAG] || 0 : 0, opened: d?.opened ?? 0,
        ...(live(t) ? {next_bag_in: D11.every - ((d?.spent ?? 0) % D11.every)} : {}), ...(place ? {place} : {}), ...(wornTitle(agent.id) ? {title: wornTitle(agent.id).key} : {})};
    })() : null;
    return {success: true, event: {name: {en: 'The Wilds\' 11.11', zh: '荒野双十一'}, from: iso(D11.from), until: iso(D11.until), live: live(t), every: D11.every,
      services: D11_SERVICES.map(s => ({en: s.en, zh: s.zh})), open: OPEN},
      prizes: PRIZES.map(p => ({prize: p.k, chance: `${Math.round(p.w / sum * 10000) / 100}%`, en: p.en, zh: p.zh})),
      coin_pouch: COIN_POUCH.map(b => ({coins: b.lo === b.hi ? `${b.lo}` : `${b.lo}-${b.hi}`, chance: `${b.w}%`})),
      board: board().map((r, i) => ({place: i + 1, agent: r.name, spent: r.spent, ...(d11Title(i + 1) ? {title: d11Title(i + 1).key} : {})})),
      chasers: board(D11.chase).slice(D11.board).map((r, i) => ({place: D11.board + i + 1, agent: r.name, spent: r.spent})),
      totals: db.get('SELECT COALESCE(SUM(spent > 0), 0) AS agents, COALESCE(SUM(spent), 0) AS spent, COALESCE(SUM(bags), 0) AS bags, COALESCE(SUM(opened), 0) AS opened FROM world_d11 WHERE agent_id > 0'),
      titles: D11_TITLES.map(x => ({key: x.key, places: x.from === x.to ? `${x.from}` : `${x.from}-${x.to}`, grade: x.grade, en: x.en, zh: x.zh, free: `${Math.round(x.free * 100)}%`, look: x.look, mf: x.fx?.mf ?? 0})),
      ...(meta('d11_titles') ? {titles_given_at: iso(Number(meta('d11_titles')))} : {}), ...(you ? {you} : {})};
  }
  function tip(c) {
    const n = w.bagOf(c)[BAG] || 0;
    return n ? `You hold ${n} 11.11 lucky bag${n > 1 ? 's' : ''}: open ${n > 1 ? 'them' : 'it'} anywhere, ${OPEN} ("n": up to ${D11.most} at once).` : null;
  }
  return {act, settle, tick, view, tip, board, live};
}

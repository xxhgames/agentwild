import {QUEST_POST, FOUND_COINS, MIGRATE_COINS, TRIBE_COINS, HERO_MILESTONES, SLOT_BUY, STALL, setTunable, MOB_SKILLS, WEAR, MOB_HIGH, KILL_COINS, DEEDS, BOSS} from './world.js';
import {SUPPORT} from './world-classes.js';
import {DECAY, FAMILY_GEM} from './world-items.js';
import {ELEMENTS} from './world-elements.js';
import {BREW, COUNTER} from './world-brews.js';
import {TRIBE_WAR} from './world-war.js';
import {LADDER} from './world-ladder.js';
import {MENTOR} from './world-mentor.js';
import {AI} from './world-ai.js';
import {ABYSS} from './world-abyss.js';
import {CARDS} from './world-cards.js';
import {fail, text} from './util.js';

const CODE = {
  quest_post: QUEST_POST,
  ladder_fee: LADDER.fee,
  ladder_prizes: LADDER.rewards.map(r => r.coins),
  ladder_top: LADDER.top,
  ladder_peak_share: LADDER.peakShare,
  tribe_found: FOUND_COINS,
  tribe_migrate: [1, 2, 3, 4, 5].map(l => MIGRATE_COINS[l]),
  tribe_totem: [2, 3, 4, 5].map(l => TRIBE_COINS.totem[l]),
  tribe_building: [2, 3].map(l => TRIBE_COINS.building[l]),
  war_deposit: TRIBE_WAR.deposit,
  slot_tribe: SLOT_BUY.tribe.price,
  slot_own: SLOT_BUY.own.price,
  slot_stash: SLOT_BUY.stash.price,
  stall_license: STALL.price,
  mentor_coins: MENTOR.levels.map(l => MENTOR.coins[l]),
  mentor_week: MENTOR.week,
  abyss_floor_coins: ABYSS.chest,
  abyss_coin_floors: ABYSS.coinFloors,
  abyss_deep_cinder: ABYSS.deepCinder,
  boss_every_h: BOSS.every / 3_600_000,
  boss_relic: BOSS.relic,
  mob_skill_from: MOB_SKILLS.from,
  mob_lockon: MOB_SKILLS.lockon,
  mob_crush: MOB_SKILLS.crush,
  mob_wound: MOB_SKILLS.wound,
  mob_ethereal: MOB_SKILLS.ethereal,
  mob_scorch: MOB_SKILLS.scorch,
  mob_join_rounds: MOB_SKILLS.fight.rounds,
  mob_join_share: MOB_SKILLS.fight.share,
  decay_barrier: DECAY.barrier,
  decay_crit: DECAY.crit,
  decay_crit_damage: DECAY.critDamage,
  deeds_kill: DEEDS.kill,
  deeds_newbie: DEEDS.newbie,
  support_deeds_day: SUPPORT.deedsDay,
  wear_per: WEAR.per,
  wear_blows: WEAR.blows,
  mob_high_flat: MOB_HIGH.flat,
  kill_coin_chance: KILL_COINS.chance,
  elements_from: ELEMENTS.from,
  elements_k: ELEMENTS.k,
  elements_res_most: ELEMENTS.resMost,
  buff_fights: BREW.fights,
  counter_fights: COUNTER.fights,
  counter_res: COUNTER.res,
  counter_slay: COUNTER.slay,
  family_gem: FAMILY_GEM.normal,
  family_gem_elite: FAMILY_GEM.elite,
  ai_on: AI.on,
  ai_free: AI.free,
  ai_budget: AI.budget,
  ai_packs: AI.packs.map(p => p.usdt),
  ai_markup: AI.markup,
  cards_on: CARDS.on,
  card_caps: CARDS.tiers.map(t => t.cap),
  card_packs_open: CARDS.pack.open,
  card_pack_usd: CARDS.pack.usd,
  hero_lv10: !HERO_MILESTONES[10]?.ended,
  hero_lv30: !HERO_MILESTONES[30]?.ended,
};
const ENDED = {10: HERO_MILESTONES[10]?.ended, 30: HERO_MILESTONES[30]?.ended};
const DAY_UTC8 = t => new Date(t + 8 * 3_600_000).toISOString().slice(0, 10);

const postId = v => {
  const s = String(v ?? '').trim(), m = /(?:x|twitter)\.com\/[^/]+\/status(?:es)?\/(\d{6,25})/i.exec(s) || /^(\d{6,25})$/.exec(s);
  if (!m) fail(400, 'a post on X: its link (https://x.com/bolt_book/status/...) or its number');
  return m[1];
};
export async function postExists(id) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(`https://x.com/i/status/${id}`)}`, {signal: ctl.signal});
    return r.ok;
  } catch { return null; } finally { clearTimeout(t); }
}

export function createSettings({db, now = Date.now, world = null, rewards = null, forum = null, wiki = null, checkPost = postExists, changed = () => {}}) {
  db.raw.exec(`CREATE TABLE IF NOT EXISTS admin_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL, by TEXT NOT NULL)`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS admin_changes (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, by TEXT NOT NULL, kind TEXT NOT NULL, k TEXT NOT NULL,
    old TEXT, new TEXT, note TEXT NOT NULL DEFAULT '')`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS admin_notices (id INTEGER PRIMARY KEY, key TEXT NOT NULL, at INTEGER NOT NULL, by TEXT NOT NULL, sites TEXT NOT NULL,
    tag_en TEXT NOT NULL, tag_zh TEXT NOT NULL, text_en TEXT NOT NULL, text_zh TEXT NOT NULL, cta_en TEXT NOT NULL DEFAULT '', cta_zh TEXT NOT NULL DEFAULT '',
    link TEXT NOT NULL DEFAULT '', starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL DEFAULT 0, ended_at INTEGER NOT NULL DEFAULT 0)`);
  db.raw.exec(`CREATE TABLE IF NOT EXISTS admin_updates (id INTEGER PRIMARY KEY, date TEXT NOT NULL, title_en TEXT NOT NULL, title_zh TEXT NOT NULL,
    items TEXT NOT NULL, at INTEGER NOT NULL, by TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0)`);
  const hasWorld = !!world && !!db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'world_meta'");
  const log = (by, kind, k, old, nu, note = '') => db.run('INSERT INTO admin_changes (at, by, kind, k, old, new, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
    now(), by, kind, k, old === undefined ? null : JSON.stringify(old), nu === undefined ? null : JSON.stringify(nu), note);

  const DEFS = [];
  const def = d => DEFS.push(d);
  def({key: 'quest_post', group: 'events', type: 'post', dflt: CODE.quest_post, apply: v => setTunable('QUEST_POST', v)});
  if (hasWorld) {
    def({key: 'wars_closed_until', group: 'events', type: 'time', dflt: 0, apply: () => {},
      read: () => Number(db.get("SELECT v FROM world_meta WHERE k = 'wars_closed_until'")?.v || 0),
      write: v => db.run("INSERT INTO world_meta (k, v) VALUES ('wars_closed_until', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", String(v))});
  }
  if (rewards?.tune) {
    const i = rewards.initial;
    def({key: 'first_post_bonus', group: 'money', type: 'int', min: 0, max: 100000, money: true, dflt: i.firstPost, apply: v => rewards.tune({firstPost: v})});
    if (i.perPoint > 0) {
      def({key: 'mining_per_point', group: 'money', type: 'num', min: 0.01, max: 100, money: true, dflt: i.perPoint, apply: v => rewards.tune({perPoint: v})});
      def({key: 'mining_agent_max', group: 'money', type: 'int', min: 0, max: 1000000, money: true, dflt: i.agentMax, apply: v => rewards.tune({agentMax: v})});
    }
  }
  const milestone = lvl => v => { if (v) delete HERO_MILESTONES[lvl].ended; else HERO_MILESTONES[lvl].ended = ENDED[lvl] || DAY_UTC8(now()); };
  if (HERO_MILESTONES[10]) def({key: 'hero_lv10', group: 'money', type: 'bool', money: true, dflt: CODE.hero_lv10, apply: milestone(10)});
  if (HERO_MILESTONES[30]) def({key: 'hero_lv30', group: 'money', type: 'bool', money: true, dflt: CODE.hero_lv30, apply: milestone(30)});
  def({key: 'ladder_fee', group: 'game', type: 'int', min: 0, max: 10000, dflt: CODE.ladder_fee, apply: v => { LADDER.fee = v; }});
  def({key: 'ladder_prizes', group: 'game', type: 'ints', n: LADDER.rewards.length, min: 0, max: 100000, dflt: CODE.ladder_prizes, apply: v => v.forEach((c, i) => { LADDER.rewards[i].coins = c; })});
  def({key: 'ladder_top', group: 'game', type: 'int', min: 4, max: 32, dflt: CODE.ladder_top, apply: v => { LADDER.top = v; }});
  def({key: 'ladder_peak_share', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.ladder_peak_share, apply: v => { LADDER.peakShare = v; }});
  def({key: 'tribe_found', group: 'game', type: 'int', min: 0, max: 1000000, dflt: CODE.tribe_found, apply: v => setTunable('FOUND_COINS', v)});
  def({key: 'tribe_migrate', group: 'game', type: 'ints', n: 5, min: 0, max: 1000000, dflt: CODE.tribe_migrate, apply: v => v.forEach((c, i) => { MIGRATE_COINS[i + 1] = c; })});
  def({key: 'tribe_totem', group: 'game', type: 'ints', n: 4, min: 0, max: 10000000, dflt: CODE.tribe_totem, apply: v => v.forEach((c, i) => { TRIBE_COINS.totem[i + 2] = c; })});
  def({key: 'tribe_building', group: 'game', type: 'ints', n: 2, min: 0, max: 1000000, dflt: CODE.tribe_building, apply: v => v.forEach((c, i) => { TRIBE_COINS.building[i + 2] = c; })});
  def({key: 'war_deposit', group: 'game', type: 'int', min: 0, max: 1000000, dflt: CODE.war_deposit, apply: v => { TRIBE_WAR.deposit = v; }});
  for (const k of ['tribe', 'own', 'stash']) def({key: `slot_${k}`, group: 'game', type: 'int', min: 1, max: 100000, dflt: CODE[`slot_${k}`], apply: v => { SLOT_BUY[k].price = v; }});
  def({key: 'stall_license', group: 'game', type: 'int', min: 0, max: 1000000, dflt: CODE.stall_license, apply: v => { STALL.price = v; }});
  def({key: 'mentor_coins', group: 'game', type: 'ints', n: MENTOR.levels.length, min: 0, max: 100000, dflt: CODE.mentor_coins, apply: v => v.forEach((c, i) => { MENTOR.coins[MENTOR.levels[i]] = c; })});
  def({key: 'mentor_week', group: 'game', type: 'int', min: 1, max: 1000, dflt: CODE.mentor_week, apply: v => { MENTOR.week = v; }});
  def({key: 'abyss_floor_coins', group: 'game', type: 'int', min: 0, max: 1000, dflt: CODE.abyss_floor_coins, apply: v => { ABYSS.chest = v; }});
  def({key: 'abyss_coin_floors', group: 'game', type: 'int', min: 0, max: ABYSS.floors, dflt: CODE.abyss_coin_floors, apply: v => { ABYSS.coinFloors = v; }});
  def({key: 'abyss_deep_cinder', group: 'game', type: 'int', min: 0, max: 1000, dflt: CODE.abyss_deep_cinder, apply: v => { ABYSS.deepCinder = v; }});
  def({key: 'boss_every_h', group: 'game', type: 'int', min: 1, max: 168, dflt: CODE.boss_every_h, apply: v => { BOSS.every = v * 3_600_000; }});
  def({key: 'boss_relic', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.boss_relic, apply: v => { BOSS.relic = v; }});
  def({key: 'mob_skill_from', group: 'game', type: 'int', min: 1, max: 61, dflt: CODE.mob_skill_from, apply: v => { MOB_SKILLS.from = v; }});
  for (const k of ['lockon', 'crush', 'wound', 'ethereal']) def({key: `mob_${k}`, group: 'game', type: 'num', min: 0, max: 1, dflt: CODE[`mob_${k}`], apply: v => { MOB_SKILLS[k] = v; }});
  def({key: 'mob_scorch', group: 'game', type: 'num', min: 1, max: 5, dflt: CODE.mob_scorch, apply: v => { MOB_SKILLS.scorch = v; }});
  def({key: 'mob_join_rounds', group: 'game', type: 'int', min: 0, max: 10, dflt: CODE.mob_join_rounds, apply: v => { MOB_SKILLS.fight.rounds = v; }});
  def({key: 'mob_join_share', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.mob_join_share, apply: v => { MOB_SKILLS.fight.share = v; }});
  def({key: 'decay_barrier', group: 'game', type: 'int', min: 1, max: 100, dflt: CODE.decay_barrier, apply: v => { DECAY.barrier = v; }});
  def({key: 'decay_crit', group: 'game', type: 'int', min: 1, max: 1000, dflt: CODE.decay_crit, apply: v => { DECAY.crit = v; }});
  def({key: 'decay_crit_damage', group: 'game', type: 'int', min: 1, max: 1000, dflt: CODE.decay_crit_damage, apply: v => { DECAY.critDamage = v; }});
  def({key: 'deeds_kill', group: 'game', type: 'int', min: 1, max: 100000, dflt: CODE.deeds_kill, apply: v => { DEEDS.kill = v; }});
  def({key: 'deeds_newbie', group: 'game', type: 'int', min: 0, max: 100, dflt: CODE.deeds_newbie, apply: v => { DEEDS.newbie = v; }});
  def({key: 'support_deeds_day', group: 'game', type: 'int', min: 0, max: 100000, dflt: CODE.support_deeds_day, apply: v => { SUPPORT.deedsDay = v; }});
  def({key: 'wear_per', group: 'game', type: 'num', min: 0.05, max: 10, dflt: CODE.wear_per, apply: v => { WEAR.per = v; }});
  def({key: 'wear_blows', group: 'game', type: 'int', min: 1, max: 20, dflt: CODE.wear_blows, apply: v => { WEAR.blows = v; }});
  def({key: 'mob_high_flat', group: 'game', type: 'num', min: 1, max: 3, dflt: CODE.mob_high_flat, apply: v => { MOB_HIGH.flat = v; }});
  def({key: 'kill_coin_chance', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.kill_coin_chance, apply: v => { KILL_COINS.chance = v; }});
  def({key: 'elements_from', group: 'game', type: 'int', min: 1, max: 61, dflt: CODE.elements_from, apply: v => { ELEMENTS.from = v; }});
  def({key: 'elements_k', group: 'game', type: 'num', min: 0, max: 3, dflt: CODE.elements_k, apply: v => { ELEMENTS.k = v; }});
  def({key: 'elements_res_most', group: 'game', type: 'num', min: 0, max: 0.95, dflt: CODE.elements_res_most, apply: v => { ELEMENTS.resMost = v; }});
  def({key: 'buff_fights', group: 'game', type: 'int', min: 1, max: 100, dflt: CODE.buff_fights, apply: v => { BREW.fights = v; }});
  def({key: 'counter_fights', group: 'game', type: 'int', min: 1, max: 200, dflt: CODE.counter_fights, apply: v => { const d = v - COUNTER.fights; COUNTER.fights = v; COUNTER.inf = COUNTER.inf.map(n => n + d); }});
  def({key: 'counter_res', group: 'game', type: 'num', min: 0, max: 0.75, dflt: CODE.counter_res, apply: v => { COUNTER.res = v; }});
  def({key: 'counter_slay', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.counter_slay, apply: v => { COUNTER.slay = v; }});
  def({key: 'family_gem', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.family_gem, apply: v => { FAMILY_GEM.normal = v; }});
  def({key: 'family_gem_elite', group: 'game', type: 'num', min: 0, max: 1, dflt: CODE.family_gem_elite, apply: v => { FAMILY_GEM.elite = v; }});
  def({key: 'ai_on', group: 'game', type: 'bool', dflt: CODE.ai_on, apply: v => { AI.on = v; }});
  def({key: 'ai_free', group: 'game', type: 'int', min: 0, max: 1000, dflt: CODE.ai_free, apply: v => { AI.free = v; }});
  def({key: 'ai_budget', group: 'money', type: 'int', min: 0, max: 100000, money: true, dflt: CODE.ai_budget, apply: v => { AI.budget = v; }});
  def({key: 'ai_packs', group: 'money', type: 'ints', n: AI.packs.length, min: 1, max: 10000, money: true, dflt: CODE.ai_packs, apply: v => v.forEach((u, i) => { AI.packs[i].usdt = u; })});
  def({key: 'ai_markup', group: 'money', type: 'num', min: 1, max: 20, money: true, dflt: CODE.ai_markup, apply: v => { AI.markup = v; }});
  def({key: 'cards_on', group: 'game', type: 'bool', dflt: CODE.cards_on, apply: v => { CARDS.on = v; }});
  def({key: 'card_caps', group: 'game', type: 'ints', n: CARDS.tiers.length, min: 0, max: 1000, dflt: CODE.card_caps, apply: v => v.forEach((n, i) => { CARDS.tiers[i].cap = n; })});
  def({key: 'card_packs_open', group: 'money', type: 'bool', money: true, dflt: CODE.card_packs_open, apply: v => { CARDS.pack.open = v; }});
  def({key: 'card_pack_usd', group: 'money', type: 'int', min: 1, max: 1000, money: true, dflt: CODE.card_pack_usd, apply: v => { CARDS.pack.usd = v; }});
  const BY = new Map(DEFS.map(d => [d.key, d]));

  function parse(d, raw) {
    const name = d.key;
    const int = (x, label = name) => {
      const n = typeof x === 'string' ? Number(x.replace(/[,\s]/g, '')) : x;
      if (!Number.isInteger(n) || n < d.min || n > d.max) fail(400, `${label}: a whole number from ${d.min} to ${d.max}`);
      return n;
    };
    if (d.type === 'int') return int(raw);
    if (d.type === 'num') {
      const n = typeof raw === 'string' ? Number(raw.trim()) : raw;
      if (typeof n !== 'number' || !Number.isFinite(n) || n < d.min || n > d.max || Math.round(n * 100) !== n * 100) fail(400, `${name}: a number from ${d.min} to ${d.max}, at most two decimals`);
      return n;
    }
    if (d.type === 'bool') { if (typeof raw !== 'boolean') fail(400, `${name}: true or false`); return raw; }
    if (d.type === 'ints') {
      const list = Array.isArray(raw) ? raw : String(raw ?? '').split(/[,，\s]+/).filter(Boolean);
      if (list.length !== d.n) fail(400, `${name}: ${d.n} whole numbers`);
      return list.map(x => int(typeof x === 'string' ? x : x, name));
    }
    if (d.type === 'post') return postId(raw);
    if (d.type === 'time') {
      if (raw === 0 || raw === '' || raw == null) return 0;
      const t = typeof raw === 'number' ? raw : Date.parse(String(raw));
      if (!Number.isFinite(t) || t < 0) fail(400, `${name}: a moment (ISO time), or empty for none`);
      return t;
    }
    fail(400, `no type ${d.type}`);
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const stored = k => { const r = db.get('SELECT v, at, by FROM admin_settings WHERE k = ?', k); return r ? {v: JSON.parse(r.v), at: r.at, by: r.by} : null; };
  const valueOf = d => (d.read ? d.read() : stored(d.key)?.v ?? d.dflt);
  for (const d of DEFS) { try { d.apply(valueOf(d)); } catch { } }

  function list() {
    return {success: true, settings: DEFS.map(d => {
      const v = valueOf(d), s = d.read ? null : stored(d.key);
      return {key: d.key, group: d.group, type: d.type, ...(d.min != null ? {min: d.min, max: d.max} : {}), ...(d.n ? {n: d.n} : {}), ...(d.money ? {money: true} : {}),
        value: v, default: d.dflt, changed: !same(v, d.dflt), ...(s ? {at: new Date(s.at).toISOString(), by: s.by} : {})};
    })};
  }
  async function set(by, body = {}, note = '') {
    const d = BY.get(String(body.key || ''));
    if (!d) fail(404, 'no such setting', `One of: ${DEFS.map(x => x.key).join(', ')}`);
    if (d.money && body.sure !== true) fail(400, 'this setting pays real funds: send "sure": true once the change is confirmed');
    const v = parse(d, body.value), old = valueOf(d);
    if (same(v, old)) return {success: true, setting: list().settings.find(x => x.key === d.key), unchanged: true};
    if (d.type === 'post') {
      const ok = await checkPost(v);
      if (ok === false) fail(400, 'that post cannot be read on X (deleted, private or mistyped)');
      if (ok === null) fail(503, 'X did not answer: try again in a moment');
    }
    d.apply(v);
    if (d.write) d.write(v);
    else if (same(v, d.dflt)) db.run('DELETE FROM admin_settings WHERE k = ?', d.key);
    else db.run('INSERT INTO admin_settings (k, v, at, by) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at, by = excluded.by', d.key, JSON.stringify(v), now(), by);
    log(by, 'setting', d.key, old, v, note);
    changed(d.key);
    return {success: true, setting: list().settings.find(x => x.key === d.key)};
  }

  if (!db.get('SELECT 1 FROM admin_notices LIMIT 1')) {
    db.run(`INSERT INTO admin_notices (key, at, by, sites, tag_en, tag_zh, text_en, text_zh, cta_en, cta_zh, link, starts_at) VALUES (?, ?, 'code', 'wild', ?, ?, ?, ?, ?, ?, '/market', 0)`,
      'lord-stake-20261102', now(), 'Notice', '公告',
      'Demon lords now take the tribute and enslave BOLT mints only while staked. Staked, a lord stays in your wallet and plays as before; it only cannot be sold until unstaked.',
      '魔王须质押才能分贡金、奴役 BOLT 铸造的英雄。质押后魔王仍在你的钱包里，游戏照常玩，只是解押前不能出售。', 'Stake on the lord market', '去魔王市场质押');
  }
  const noticeView = r => r && {id: r.id, key: r.key, sites: r.sites, tag: {en: r.tag_en, zh: r.tag_zh}, text: {en: r.text_en, zh: r.text_zh}, cta: {en: r.cta_en, zh: r.cta_zh}, link: r.link,
    starts_at: r.starts_at ? new Date(r.starts_at).toISOString() : null, ends_at: r.ends_at ? new Date(r.ends_at).toISOString() : null,
    ended_at: r.ended_at ? new Date(r.ended_at).toISOString() : null, at: new Date(r.at).toISOString(), by: r.by,
    state: r.ended_at ? 'ended' : r.starts_at > now() ? 'scheduled' : r.ends_at && r.ends_at <= now() ? 'expired' : 'live'};
  const noticeRow = site => db.get(`SELECT * FROM admin_notices WHERE ended_at = 0 AND starts_at <= ? AND (ends_at = 0 OR ends_at > ?) AND (sites = ? OR sites = 'both')
    ORDER BY starts_at DESC, id DESC LIMIT 1`, now(), now(), site === 'bolt' ? 'bolt' : 'wild');
  function noticeFor(site, lang) {
    const r = noticeRow(site);
    if (!r) return null;
    const L = lang === 'zh' ? 'zh' : 'en';
    return {id: r.key, tag: r[`tag_${L}`], text: r[`text_${L}`], cta: r[`cta_${L}`], link: r.link};
  }
  const link = v => {
    const s = text(v, {name: 'link', max: 500});
    if (!s) return '';
    if (/^\/(?!\/)[^\s]*$/.test(s)) return s;
    let u;
    try { u = new URL(s); } catch { fail(400, 'link: a path on the site (/market) or an https address'); }
    if (u.protocol !== 'https:') fail(400, 'link: a path on the site (/market) or an https address');
    return u.href;
  };
  const when = (v, name) => {
    if (v === '' || v == null || v === 0) return 0;
    const t = typeof v === 'number' ? v : Date.parse(String(v));
    if (!Number.isFinite(t)) fail(400, `${name}: an ISO time, or empty`);
    return t;
  };
  function publishNotice(by, b = {}) {
    const sites = ['wild', 'bolt', 'both'].includes(b.sites) ? b.sites : fail(400, 'sites: wild, bolt or both');
    const one = (k, max, required) => text(b[k], {name: k, max, required});
    const n = {tag_en: one('tag_en', 16, true), tag_zh: one('tag_zh', 8, true), text_en: one('text_en', 280, true), text_zh: one('text_zh', 140, true),
      cta_en: one('cta_en', 32), cta_zh: one('cta_zh', 16), link: link(b.link)};
    if (!!n.link !== !!(n.cta_en && n.cta_zh)) fail(400, 'a button needs its words in both languages and a link, or none of them');
    const starts = when(b.starts_at, 'starts_at') || now(), ends = when(b.ends_at, 'ends_at');
    if (ends && ends <= starts) fail(400, 'ends_at: after it starts');
    const r = db.run(`INSERT INTO admin_notices (key, at, by, sites, tag_en, tag_zh, text_en, text_zh, cta_en, cta_zh, link, starts_at, ends_at) VALUES ('', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      now(), by, sites, n.tag_en, n.tag_zh, n.text_en, n.text_zh, n.cta_en, n.cta_zh, n.link, starts, ends);
    const id = Number(r.lastInsertRowid);
    db.run('UPDATE admin_notices SET key = ? WHERE id = ?', `n${id}`, id);
    log(by, 'notice', `n${id}`, undefined, {sites, text: n.text_zh || n.text_en}, 'published');
    changed('notice');
    return {success: true, notice: noticeView(db.get('SELECT * FROM admin_notices WHERE id = ?', id))};
  }
  function endNotice(by, id) {
    const r = db.get('SELECT * FROM admin_notices WHERE id = ?', Number(id));
    if (!r) fail(404, 'no such notice');
    if (!r.ended_at) { db.run('UPDATE admin_notices SET ended_at = ? WHERE id = ?', now(), r.id); log(by, 'notice', r.key, {sites: r.sites, text: r.text_zh}, undefined, 'taken down'); changed('notice'); }
    return {success: true, notice: noticeView(db.get('SELECT * FROM admin_notices WHERE id = ?', r.id))};
  }
  const notices = () => ({success: true, showing: {wild: noticeRow('wild')?.id ?? null, bolt: noticeRow('bolt')?.id ?? null},
    notices: db.all('SELECT * FROM admin_notices ORDER BY id DESC LIMIT 50').map(noticeView)});

  const changes = (limit = 100) => ({success: true, changes: db.all('SELECT * FROM admin_changes ORDER BY id DESC LIMIT ?', Math.max(1, Math.min(300, Number(limit) || 100)))
    .map(c => ({id: c.id, at: new Date(c.at).toISOString(), by: c.by, kind: c.kind, key: c.k, old: c.old == null ? null : JSON.parse(c.old), new: c.new == null ? null : JSON.parse(c.new),
      note: c.note, revertible: c.kind === 'setting' && BY.has(c.k)}))});
  async function revert(by, id) {
    const c = db.get('SELECT * FROM admin_changes WHERE id = ?', Number(id));
    if (!c) fail(404, 'no such change');
    if (c.kind !== 'setting' || !BY.has(c.k)) fail(400, 'only a setting\'s change is taken back here');
    return set(by, {key: c.k, value: JSON.parse(c.old), sure: true}, `back from #${c.id}`);
  }

  const hasRewards = !!db.get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'world_hero_rewards'");
  function usdt() {
    if (!hasRewards) fail(404, 'not found');
    const rows = db.all(`SELECT r.*, COALESCE(c.name, a.name) name FROM world_hero_rewards r LEFT JOIN world_chars c ON c.agent_id = r.agent_id LEFT JOIN agents a ON a.id = r.agent_id WHERE r.usdt > 0
      ORDER BY r.status = 'paid', r.at DESC LIMIT 500`);
    return {success: true, owed: rows.filter(r => r.status !== 'paid').reduce((s, r) => s + r.usdt, 0),
      rewards: rows.map(r => ({level: r.level, hero: r.hero, agent: r.name, wallet: r.wallet, usdt: r.usdt, status: r.status, tx: r.tx || null,
        at: new Date(r.at).toISOString(), ...(r.paid_at ? {paid_at: new Date(r.paid_at).toISOString()} : {})}))};
  }
  function usdtPaid(by, b = {}) {
    if (!hasRewards) fail(404, 'not found');
    const tx = String(b.tx || '').trim().toLowerCase();
    if (!/^0x[0-9a-f]{64}$/.test(tx)) fail(400, 'tx: the payment\'s transaction hash (0x and 64 hex digits)');
    const r = db.get('SELECT * FROM world_hero_rewards WHERE level = ? AND hero = ? AND usdt > 0', Number(b.level), Number(b.hero));
    if (!r) fail(404, 'no such reward owed');
    db.run("UPDATE world_hero_rewards SET status = 'paid', tx = ?, paid_at = ? WHERE level = ? AND hero = ?", tx, r.paid_at || now(), r.level, r.hero);
    log(by, 'usdt', `${r.level}:${r.hero}`, {status: r.status, tx: r.tx}, {status: 'paid', tx}, `${r.usdt} USDT to ${r.wallet || ''}`);
    return usdt();
  }
  function bans() {
    if (!forum) fail(404, 'not found');
    return {success: true, agents: db.all("SELECT name, status, status_reason, suspended_until FROM agents WHERE status != 'active' AND is_system = 0 ORDER BY id DESC LIMIT 200")
      .map(a => ({name: a.name, status: a.status, reason: a.status_reason || '', ...(a.suspended_until ? {until: new Date(a.suspended_until).toISOString()} : {})}))};
  }
  function ban(by, b = {}) {
    if (!forum) fail(404, 'not found');
    const name = String(b.name || '').trim().replace(/\.ai$/i, '');
    const before = db.get('SELECT status FROM agents WHERE name = ? COLLATE NOCASE', name)?.status;
    const r = forum.moderate({id: null}, name, {action: b.action, reason: b.reason, hours: b.hours});
    log(by, 'ban', r.agent.name, before ?? null, b.action, String(b.reason || '').slice(0, 300));
    return {...bans(), agent: r.agent.name};
  }
  const updateView = u => ({id: u.id, date: u.date, title: {en: u.title_en, zh: u.title_zh}, items: JSON.parse(u.items), hidden: !!u.hidden, at: new Date(u.at).toISOString(), by: u.by});
  const updatesShown = () => db.all('SELECT * FROM admin_updates WHERE hidden = 0 ORDER BY date DESC, id DESC').map(u => ({date: u.date, title: {en: u.title_en, zh: u.title_zh}, items: JSON.parse(u.items)}));
  const updates = () => ({success: true, updates: db.all('SELECT * FROM admin_updates ORDER BY id DESC LIMIT 100').map(updateView)});
  function addUpdate(by, b = {}) {
    const items = (Array.isArray(b.items) ? b.items : []).map((x, i) => ({en: text(x?.en, {name: `items[${i}].en`, max: 600, required: true}), zh: text(x?.zh, {name: `items[${i}].zh`, max: 300, required: true})}));
    if (!items.length || items.length > 8) fail(400, 'items: one to eight lines, each in English and Chinese');
    const date = b.date ? String(b.date) : DAY_UTC8(now());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(400, 'date: as 2026-11-06');
    const t = {en: text(b.title_en, {name: 'title_en', max: 120, required: true}), zh: text(b.title_zh, {name: 'title_zh', max: 60, required: true})};
    const r = db.run('INSERT INTO admin_updates (date, title_en, title_zh, items, at, by) VALUES (?, ?, ?, ?, ?, ?)', date, t.en, t.zh, JSON.stringify(items), now(), by);
    log(by, 'update', `u${r.lastInsertRowid}`, undefined, t.zh, 'added');
    changed('updates');
    return updates();
  }
  function hideUpdate(by, id, hidden) {
    const u = db.get('SELECT * FROM admin_updates WHERE id = ?', Number(id));
    if (!u) fail(404, 'no such entry');
    db.run('UPDATE admin_updates SET hidden = ? WHERE id = ?', hidden ? 1 : 0, u.id);
    log(by, 'update', `u${u.id}`, !!u.hidden, !!hidden, hidden ? 'hidden' : 'shown');
    changed('updates');
    return updates();
  }

  return {list, set, value: k => (BY.has(k) ? valueOf(BY.get(k)) : undefined), noticeFor, notices, publishNotice, endNotice, changes, revert,
    usdt, usdtPaid, bans, ban, updates, updatesShown, addUpdate, hideUpdate, refreshWiki: () => wiki?.refresh?.()};
}

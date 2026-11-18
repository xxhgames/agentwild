const v = new URL(import.meta.url).search;
const WT = (() => { try { return JSON.parse(document.getElementById('wild-text')?.textContent || '{}'); } catch { return {}; } })();
const ZH = WT.lang === 'zh';
const T = ZH ? {
  title: '天梯回放', friendly: '友谊赛回放', close: '关闭', game: n => `第 ${n} 局`, round: n => `第 ${n} 回合`, again: '重播', speed: '播放速度', won: n => `${n} 胜`, miss: '闪避', block: '格挡',
  riposte: '反击', bleed: '流血', ghost: '亡魂', mode: {solo: '个人赛', squad: '小队赛'}, band: {rookie: '新锐组', valiant: '勇者组', elite: '精英组', master: '宗师组'}, roundOf: n => `第 ${n} 轮`, heroes: n => `${n} 名英雄`,
  failed: '回放读取失败，稍后再试', loading: '读取中',
} : {
  title: 'Ladder replay', friendly: 'Friendly match replay', close: 'Close', game: n => `Battle ${n}`, round: n => `Round ${n}`, again: 'Again', speed: 'Play speed', won: n => `${n} wins`, miss: 'DODGE', block: 'BLOCK',
  riposte: 'RIPOSTE', bleed: 'BLEED', ghost: 'GHOST', mode: {solo: 'Solo', squad: 'Squad'}, band: {rookie: 'Rookie', valiant: 'Valiant', elite: 'Elite', master: 'Master'}, roundOf: n => `Round ${n}`, heroes: n => `${n} heroes`,
  failed: 'Could not load the replay; try again soon', loading: 'Loading',
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ai = n => (n ? (String(n)[0] === '~' ? String(n).slice(1) : `${n}.ai`) : '');

const W = 384, H = 192, GROUND = 166, DASH = 110;
const ROLE_WEAPON = {woodcutter: 'cleaver', miner: 'maul', hunter: 'bow', builder: 'maul', farmer: 'spear'};
const weaponOf = u => u.weapon ?? (u.kind === 'lord' ? 'blade' : ROLE_WEAPON[u.role] ?? 'blade');
const PFX = {spark: 'impacts/hit-spark', crit: 'impacts/crit-hit', block: 'impacts/shield-block', heal: 'nature/healing-bloom', soul: 'spawn/soul-rise', poof: 'spawn/poof', thorns: 'nature/thorns',
  ghost: 'shadow/shadow-tendrils', summon: 'spawn/summon-rise'};
const GRADE = {iron: '#9aa3ad', silver: '#d9e2ec', gold: '#f2c94c', starlit: '#b48cff', lord: '#ff3b3b'};

let K = null, core = null, pfx = null, dressBook = null, kitP = null, grids = null;
function loadKit() {
  kitP ??= (async () => {
    grids = await import('./abyss.js' + v).catch(() => null);
    const [{kit}, {WILD_LOOKS}] = await Promise.all([import('./replay.js' + v), import('./wild.js' + v)]);
    const c = await kit.load([...new Set([...Object.values(kit.MOVES).flat(), ...Object.values(PFX)])]);
    if (!c) return null;
    K = kit; core = c;
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    pfx = {frame: c.createFrame(W, H), img: new ImageData(W, H), oc, octx: oc.getContext('2d')};
    const dressed = new Map();
    dressBook = u => { const key = `${u.kind}|${u.grade}|${u.role}|${u.rank}|${u.look}`; if (!dressed.has(key)) dressed.set(key, K.dress({hero: u.kind === 'lord' ? 'lord' : u.grade, role: u.role, rank: u.rank, look: u.look}, WILD_LOOKS)); return dressed.get(key); };
    return K;
  })().catch(() => null);
  return kitP;
}

const shows = new Set();
let showRaf = 0, showLast = 0;
function showFrame(now) {
  const dt = Math.min(0.05, (now - showLast) / 1000);
  showLast = now;
  for (const s of shows) {
    if (!s.cv.isConnected) { shows.delete(s); continue; }
    const {cv, ctx, units, f} = s;
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const u of units) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(Math.round(u.x - 7), u.y - 1, 14, 2); ctx.fillStyle = GRADE[u.grade] ?? GRADE.iron; ctx.globalAlpha = 0.5; ctx.fillRect(Math.round(u.x - 9), u.y, 18, 1); ctx.globalAlpha = 1; }
    if (f) {
      core.clearFrame(f.frame);
      for (const u of units) {
        u.act.update(dt);
        const st = {white: 0, red: 0, dim: false, down: false, alpha: 1};
        u.dr.gear(f.frame, u.act, false, st, now, 'back');
        u.act.draw(f.frame, {body: true, target: false, skin: u.dr.skin(st)});
        u.dr.gear(f.frame, u.act, false, st, now, 'front');
      }
      core.composite(f.frame, f.img.data, null);
      f.octx.putImageData(f.img, 0, 0);
      ctx.drawImage(f.oc, 0, 0);
    } else if (grids) for (const u of units) { const art = grids.sprite(grids.heroArt(u), 1, false); ctx.drawImage(art, Math.round(u.x - art.width / 2), u.y - art.height); }
    for (const u of units) if (u.crown) { const x = u.x, top = u.y - (f ? 44 : 32); ctx.fillStyle = '#fcd535'; ctx.fillRect(x - 3, top, 7, 2); ctx.fillRect(x - 3, top - 2, 1, 2); ctx.fillRect(x, top - 3, 1, 3); ctx.fillRect(x + 3, top - 2, 1, 2); }
  }
  showRaf = shows.size ? requestAnimationFrame(showFrame) : 0;
}
export async function figures(cv, list) {
  await loadKit();
  if (!cv.isConnected || !list?.length) return;
  const w = cv.width, h = cv.height, ctx = cv.getContext('2d'), lead = list.find(u => u.leader) ?? list[0], rest = list.filter(u => u !== lead);
  ctx.imageSmoothingEnabled = false;
  const front = rest.slice(0, 4), back = rest.slice(4, 9), step = Math.min(24, (w - 18) / 5);
  const at = [{u: lead, x: w / 2, y: h - 4, lead: list.length > 1}, ...front.map((u, i) => ({u, x: w / 2 + (i < 2 ? i - 2 : i - 1) * step, y: h - 4})),
    ...back.map((u, i) => ({u, x: w / 2 + (i - (back.length - 1) / 2) * step, y: h - 17}))];
  const units = at.sort((p, q) => p.y - q.y).map(({u, x, y, lead: crown}, i) => {
    const o = {...u, x: Math.round(x), y, i, crown};
    if (core) {
      o.dr = dressBook(o);
      o.act = core.createAct(K.standing(K.WEAPON[weaponOf(o)]), {x: o.x, y: o.y, flip: false, seed: 1 + (i % 7)});
      o.act.at = o.x; o.act.ground = o.y;
    }
    return o;
  });
  let f = null;
  if (core) { const oc = document.createElement('canvas'); oc.width = w; oc.height = h; f = {frame: core.createFrame(w, h), img: new ImageData(w, h), oc, octx: oc.getContext('2d')}; }
  for (const s of shows) if (s.cv === cv) shows.delete(s);
  shows.add({cv, ctx, units, f});
  if (!showRaf) { showLast = performance.now(); showRaf = requestAnimationFrame(showFrame); }
}

function slotOf(side, k, n) {
  if (n === 1) return {x: side === 'a' ? 132 : W - 132, y: GROUND};
  const row = k < 5 ? 0 : 1, col = k % 5, x = 168 - col * 27 - row * 14;
  return {x: side === 'a' ? x : W - x, y: GROUND - row * 13};
}

export async function openArena(id, o = {}) {
  const title = o.friendly ? T.friendly : T.title;
  const box = document.createElement('div');
  box.className = 'wild-replay arena';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', title);
  box.innerHTML = `<div class="rp-card"><header><h3>${esc(title)}</h3><button type="button" class="rp-x" aria-label="${esc(T.close)}"><svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg></button></header>
<p class="ar-sub"></p><div class="rp-stage"><div class="rp-plate l"><b></b><span></span><i class="rp-hp"><u></u><em></em></i></div><div class="rp-plate r"><b></b><span></span><i class="rp-hp"><u></u><em></em></i></div>
<canvas width="${W}" height="${H}"></canvas><div class="rp-pops"></div><div class="rp-banner" hidden></div><b class="ar-clock"></b></div>
<footer><div class="ar-games" role="tablist"></div><div class="rp-acts"><button type="button" class="rp-speed" aria-label="${esc(T.speed)}">1×</button><button type="button" class="rp-again">${esc(T.again)}</button></div></footer></div>`;
  document.body.appendChild(box);
  const $ = s => box.querySelector(s), cv = $('canvas'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let closed = false, run = 0, speed = 1, raf = 0, last = performance.now(), t0 = performance.now(), data = null, units = [], live = [], gameNow = 0;
  const close = () => { closed = true; run++; cancelAnimationFrame(raf); box.remove(); document.removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', key, true);
  $('.rp-x').addEventListener('click', close);
  $('.rp-x').focus({preventScroll: true});
  $('.rp-speed').addEventListener('click', e => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; e.currentTarget.textContent = `${speed}×`; e.currentTarget.classList.toggle('on', speed > 1); });
  $('.rp-again').addEventListener('click', () => play(gameNow));
  $('.ar-games').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) play(Number(b.dataset.g)); });
  $('.ar-clock').textContent = T.loading;

  const r = await fetch(o.friendly ? `/api/v1/world/friendly/${encodeURIComponent(id)}` : `/api/v1/world/ladder/matches/${encodeURIComponent(id)}`).then(x => (x.ok ? x.json() : null)).catch(() => null);
  if (closed) return;
  if (!r?.games) { $('.ar-clock').textContent = T.failed; return; }
  data = r;
  const m = r.match, side = s => r.units.filter(u => u.side === s);
  $('.ar-sub').textContent = o.friendly ? `${T.mode[m.mode] ?? m.mode}` : `${T.mode[m.mode] ?? m.mode} · ${T.band[m.band] ?? m.band} · ${T.roundOf(m.round)}`;
  for (const [cls, s, name] of [['l', 'a', m.a], ['r', 'b', m.b]]) {
    const p = $(`.rp-plate.${cls}`), lead = side(s)[0];
    p.querySelector('b').textContent = ai(name);
    p.querySelector('span').textContent = m.mode === 'squad' ? T.heroes(side(s).length) : `Lv ${lead?.lvl ?? 1}`;
    p.classList.toggle('won', m.winner === name);
  }
  $('.ar-games').innerHTML = r.games.map((g, i) => `<button type="button" role="tab" data-g="${i}"><span>${esc(T.game(i + 1))}</span><i class="${g.winner}">${esc(ai(g.winner === 'a' ? m.a : m.b))}</i></button>`).join('');

  function stand(u) {
    if (!pfx) return;
    u.dr ??= dressBook(u);
    const down = u.hp <= 0, mod = down ? {meta: {duration: 3600, loop: false, actor: 2}, act: {poses: [[0, {...core.READY, crouch: 10, lean: 6, fy: -12, by: -12}]]}, draw() {}} : K.standing(K.WEAPON[weaponOf(u)]);
    u.act = core.createAct(mod, {x: u.x, y: u.y, flip: u.side === 'b', seed: 1 + (u.i % 7)});
    u.act.at = u.x; u.act.ground = u.y;
    u.moving = false;
  }
  function perform(u, id, at) {
    const mod = K?.mod(id);
    if (!mod || !u.act) return wait(220);
    u.want = Math.max(-20, Math.min(DASH, Math.abs(at - u.x) - K.reachOf(mod)));
    u.act = core.createAct(mod, {x: u.x, y: u.y, flip: u.side === 'b', seed: 3 + (u.i % 5)});
    u.act.at = u.x; u.act.ground = u.y; u.moving = true;
    return new Promise(go => { let first = true; u.act.onHit = h => { if (first) { first = false; go(h); } }; setTimeout(go, 1500 / speed); });
  }
  const fxAt = (id, x, y, o = {}) => { const mod = K?.mod(id); if (!mod) return null; const f = core.createFx(mod, {x: Math.round(x), y: Math.round(y), seed: 1 + (live.length % 7), ...o}); live.push(f); return f; };
  const brief = (id, ms, x, y, o = {}) => { const f = fxAt(id, x, y, o); if (f) setTimeout(() => f.stop?.(), ms / speed); };
  const wait = ms => new Promise(go => setTimeout(go, ms / speed));
  const pop = (u, text, cls) => {
    const el = document.createElement('span');
    el.className = `rp-pop ${cls}`; el.textContent = text;
    el.style.left = `${(((u.x + (u.side === 'a' ? 1 : -1) * (u.off || 0)) / W) * 100).toFixed(1)}%`;
    el.style.top = `${(((u.y - 62) / H) * 100).toFixed(1)}%`;
    el.style.animationDuration = `${1200 / speed}ms`;
    $('.rp-pops').appendChild(el);
    setTimeout(() => el.remove(), 1250 / speed);
  };
  const bars = () => {
    for (const [cls, s] of [['l', 'a'], ['r', 'b']]) {
      const list = units.filter(u => u.side === s), f = list.reduce((n, u) => n + Math.max(0, u.hp), 0) / Math.max(1, list.reduce((n, u) => n + u.max, 0));
      const p = $(`.rp-plate.${cls}`), pc = `${(Math.max(0, Math.min(1, f)) * 100).toFixed(1)}%`;
      p.querySelector('em').style.width = pc; p.querySelector('u').style.width = pc; p.querySelector('em').classList.toggle('low', f < 0.3);
    }
  };

  function reset(gi) {
    for (const f of live) f.stop?.();
    live = [];
    const count = {a: r.units.filter(u => u.side === 'a').length, b: r.units.filter(u => u.side === 'b').length}, k = {a: 0, b: 0};
    units = r.units.map((u, i) => ({...u, i, ...slotOf(u.side, k[u.side]++, count[u.side]), hp: u.max, off: 0, want: 0, hitAt: null, alpha: 1, act: null}));
    for (const u of units) stand(u);
    $('.rp-pops').innerHTML = '';
    $('.rp-banner').hidden = true;
    box.querySelectorAll('.ar-games button').forEach((b, i) => { b.setAttribute('aria-selected', String(i === gi)); b.classList.toggle('done', i < gi); });
    bars();
  }
  async function blow(e) {
    const A = units[e.a], B = units[e.t];
    if (!A || !B) return;
    if (e.gh) {
      brief(PFX.summon, 700, A.x + (A.side === 'a' ? -16 : 16), A.y, {flip: A.side === 'b'});
      await wait(280);
      if (closed) return;
      B.hp = e.h; B.hitAt = performance.now();
      pop(B, `${T.ghost} ${e.d}`, 'ghost');
      brief(PFX.ghost, 700, B.x, B.y, {flip: B.side === 'a'});
      for (const u of [A, B]) if (u.hp <= 0 && !u.fell) fall(u);
      bars();
      return;
    }
    if (pfx && A.hp > 0) {
      const w = K.MOVES[weaponOf(A)] ?? K.MOVES.none;
      await perform(A, e.c ? w[1] : w[0], B.x);
    } else { A.lunge = 1; await wait(160); }
    if (closed) return;
    if (e.m) { pop(B, T.miss, 'miss'); fxAt(PFX.block, B.x, B.y - 20, {flip: B.side === 'a'}); }
    else {
      B.hp = e.h; B.hitAt = performance.now();
      pop(B, `${e.c ? '!' : ''}${e.d}`, e.c ? 'crit' : 'dmg');
      if (e.b) pop(B, T.block, 'shield');
      if (e.p) pop(A, T.riposte, 'thorns');
      fxAt(e.c ? PFX.crit : PFX.spark, B.x, B.y - 22, {flip: B.side === 'b'});
    }
    if (e.s != null && e.s !== A.hp) { if (e.s < A.hp) { A.hitAt = performance.now(); fxAt(PFX.thorns, A.x, A.y); } A.hp = e.s; }
    if (e.l) { pop(A, `+${e.l}`, 'heal'); fxAt(PFX.heal, A.x, A.y); }
    for (const u of [A, B]) if (u.hp <= 0 && !u.fell) fall(u);
    bars();
  }
  function fall(u) { u.fell = true; fxAt(PFX.soul, u.x, u.y - 6); fxAt(PFX.poof, u.x, u.y - 10); stand(u); }
  async function play(gi) {
    const mine = ++run, g = r.games[gi];
    if (!g) return;
    gameNow = gi;
    reset(gi);
    await wait(500);
    const byRound = new Map();
    for (const e of g.log) { if (!byRound.has(e.r)) byRound.set(e.r, []); byRound.get(e.r).push(e); }
    const solo = units.length <= 2;
    for (const [n, es] of byRound) {
      if (mine !== run) return;
      $('.ar-clock').textContent = T.round(n);
      const strikes = es.filter(e => !e.k), ends = es.filter(e => e.k);
      const gap = solo ? 900 : Math.max(70, Math.min(170, 1500 / Math.max(1, strikes.length)));
      await Promise.all(strikes.map((e, i) => wait(i * gap).then(() => (mine === run ? blow(e) : null))));
      if (mine !== run) return;
      for (const e of ends) {
        const u = units[e.t];
        if (!u) continue;
        if (e.k === 'bleed') { u.hp = e.h; u.hitAt = performance.now(); pop(u, `${T.bleed} ${e.d}`, 'thorns'); if (u.hp <= 0 && !u.fell) fall(u); }
        else if (e.k === 'regen') u.hp = e.h;
      }
      bars();
      await wait(solo ? 260 : 420);
    }
    if (mine !== run) return;
    const b = $('.rp-banner'), name = g.winner === 'a' ? r.match.a : r.match.b;
    b.textContent = T.won(ai(name)); b.className = 'rp-banner win'; b.hidden = false;
    box.querySelectorAll('.ar-games button')[gi]?.classList.add('done');
    await wait(2200);
    if (mine === run && r.games[gi + 1]) play(gi + 1);
  }

  function frame(now) {
    if (closed) return;
    const dt = Math.min(0.05, (now - last) / 1000) * speed, t = now - t0;
    last = now;
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#1a1430'); sky.addColorStop(1, '#3a2a1c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#120e18'; ctx.fillRect(0, 70, W, 34);
    for (let x = 6; x < W; x += 24) { ctx.fillStyle = x % 48 ? '#a8182e' : '#fcd535'; ctx.fillRect(x, 74, 8, 14); ctx.fillRect(x + 2, 88, 4, 3); }
    ctx.fillStyle = '#2a2010'; ctx.fillRect(0, 104, W, 4);
    ctx.fillStyle = '#6a5232'; ctx.fillRect(0, 108, W, H - 108);
    ctx.fillStyle = '#7d6440'; for (let y = 116; y < H; y += 10) for (let x = (y * 7) % 23; x < W; x += 23) ctx.fillRect(x, y, 3, 1);
    ctx.fillStyle = '#4a3a22'; ctx.fillRect(W / 2 - 1, 112, 2, H - 112);
    const order = [...units].sort((p, q) => p.y - q.y);
    for (const u of order) {
      if (u.hp <= 0) continue;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(u.x - 8), u.y - 1, 16, 2);
      ctx.fillStyle = GRADE[u.grade] ?? GRADE.iron; ctx.globalAlpha = 0.35; ctx.fillRect(Math.round(u.x - 10), u.y, 20, 1); ctx.globalAlpha = 1;
    }
    if (pfx) {
      core.clearFrame(pfx.frame);
      for (const u of order) {
        if (!u.act) stand(u);
        u.act.update(dt);
        u.off += (u.want - u.off) * Math.min(1, dt * 9);
        const o = Math.round(u.off), dir = u.side === 'a' ? 1 : -1, since = (now - (u.hitAt ?? -1e9)) * speed, st = {white: since < 100 ? 1 : 0, red: since < 350 ? 1 : 0, dim: u.hp <= 0, down: false, alpha: 1};
        pfx.frame.ox = -dir * o; u.act.at = u.x + dir * o;
        u.dr.gear(pfx.frame, u.act, u.side === 'b', st, t, 'back');
        u.act.draw(pfx.frame, {body: true, target: false, skin: u.dr.skin(st)});
        u.dr.gear(pfx.frame, u.act, u.side === 'b', st, t, 'front');
        pfx.frame.ox = 0;
        if (u.moving && u.act.done()) { u.want = 0; stand(u); }
      }
      for (let i = live.length - 1; i >= 0; i--) { live[i].update(dt); live[i].draw(pfx.frame); if (live[i].done()) live.splice(i, 1); }
      core.composite(pfx.frame, pfx.img.data, null);
      pfx.octx.putImageData(pfx.img, 0, 0);
      ctx.drawImage(pfx.oc, 0, 0);
    } else if (grids) {
      for (const u of order) {
        const art = grids.sprite(grids.heroArt(u), 2, u.side === 'b'), lunge = (u.lunge || 0) * 14 * (u.side === 'a' ? 1 : -1);
        if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 4);
        ctx.globalAlpha = u.hp > 0 ? 1 : 0.35;
        ctx.drawImage(art, Math.round(u.x - art.width / 2 + lunge), u.y - art.height);
        ctx.globalAlpha = 1;
      }
    }
    for (const u of order) {
      if (u.hp <= 0) continue;
      const x = Math.round(u.x + (u.side === 'a' ? 1 : -1) * (u.off || 0)), top = u.y - (pfx ? 50 : 36), k = Math.max(0, Math.min(1, u.hp / u.max));
      ctx.fillStyle = '#000'; ctx.fillRect(x - 11, top - 1, 22, 4);
      ctx.fillStyle = '#2a1010'; ctx.fillRect(x - 10, top, 20, 2);
      ctx.fillStyle = u.side === 'a' ? '#5fd06a' : '#ff8a5c'; ctx.fillRect(x - 10, top, Math.round(20 * k), 2);
      if (u.leader) { ctx.fillStyle = '#fcd535'; ctx.fillRect(x - 3, top - 5, 6, 2); ctx.fillRect(x - 3, top - 7, 1, 2); ctx.fillRect(x, top - 8, 1, 3); ctx.fillRect(x + 2, top - 7, 1, 2); }
    }
    raf = requestAnimationFrame(frame);
  }

  loadKit().then(() => { if (!closed) for (const u of units) stand(u); });
  raf = requestAnimationFrame(frame);
  play(0);
}

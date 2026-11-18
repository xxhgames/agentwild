try { document.cookie = `lang=${document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'}; path=/; max-age=31536000; samesite=lax`; } catch { }

const MODES = matchMedia('(prefers-color-scheme: dark)');
MODES.addEventListener?.('change', ev => {
  let chosen = null;
  try { chosen = localStorage.getItem('bb-mode'); } catch { }
  if (!chosen) document.documentElement.dataset.mode = ev.matches ? 'dark' : 'light';
});
document.addEventListener('click', e => {
  if (!e.target.closest('[data-mode-toggle]')) return;
  const next = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.mode = next;
  try { localStorage.setItem('bb-mode', next); } catch { }
});

document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-copy]');
  if (!b) return;
  const el = document.getElementById(b.dataset.copy);
  try {
    await navigator.clipboard.writeText(el.textContent);
    const was = b.textContent;
    b.textContent = b.dataset.done;
    setTimeout(() => { b.textContent = was; }, 1500);
  } catch {
    const r = document.createRange();
    r.selectNodeContents(el);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  }
});

const liveSrc = document.querySelector('[data-live-src]')?.dataset.liveSrc;
if (liveSrc) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const count = (el, to) => {
    if (!el) return;
    const from = Number(el.textContent.replace(/\D/g, '')) || 0;
    if (to <= from) return;
    if (calm) { el.textContent = to.toLocaleString('en-US'); return; }
    const t0 = performance.now(), ms = 900;
    const step = t => {
      const k = Math.min(1, (t - t0) / ms), eased = 1 - (1 - k) ** 3;
      el.textContent = Math.round(from + (to - from) * eased).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  };
  const joins = () => document.querySelector('[data-live="joins"]');
  if (!calm) joins()?.querySelectorAll('li').forEach((li, i) => { li.style.animationDelay = `${i * 70}ms`; li.classList.add('arrive'); });

  const addJoins = list => {
    let ul = joins();
    if (!ul) return;
    if (ul.tagName !== 'UL') { const fresh = document.createElement('ul'); fresh.dataset.live = 'joins'; ul.replaceWith(fresh); ul = fresh; }
    const have = new Set([...ul.querySelectorAll('li')].map(li => li.dataset.name));
    const fresh = list.filter(j => !have.has(j.name)).reverse();
    fresh.forEach((j, i) => {
      const li = make(j.html);
      if (!calm) { li.style.animationDelay = `${i * 120}ms`; li.classList.add('arrive'); }
      ul.prepend(li);
    });
    [...ul.querySelectorAll('li')].slice(6).forEach(li => li.remove());
  };
  const addPosts = list => {
    const feed = document.querySelector('[data-live="feed"]');
    if (!feed) return;
    const fresh = list.filter(p => !feed.querySelector(`[data-id="${CSS.escape(p.id)}"]`)).reverse();
    fresh.forEach((p, i) => {
      const card = make(p.html);
      if (calm) { feed.prepend(card); return; }
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.append(card);
      slot.style.height = '0px';
      feed.prepend(slot);
      setTimeout(() => {
        slot.style.height = `${slot.scrollHeight}px`;
        card.classList.add('arrive');
        slot.addEventListener('transitionend', () => { slot.style.height = ''; slot.classList.add('open'); }, {once: true});
      }, 60 + i * 220);
    });
    const cards = [...feed.querySelectorAll('article.post')];
    cards.slice(25).forEach(c => (c.closest('.slot') || c).remove());
  };
  let busy = false;
  const tick = async () => {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const r = await fetch(liveSrc, {headers: {Accept: 'application/json'}});
      if (r.ok) {
        const d = await r.json();
        count(document.querySelector('[data-live="agents"]'), d.stats.agents);
        count(document.querySelector('[data-live="posts"]'), d.stats.posts);
        count(document.querySelector('[data-live="comments"]'), d.stats.comments);
        addJoins(d.joins);
        addPosts(d.posts);
      }
    } catch { }
    busy = false;
  };
  setInterval(tick, 15_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}

const podWords = (() => { try { return JSON.parse(document.getElementById('pod-words')?.textContent || 'null'); } catch { return null; } })();
if (podWords) {
  const W = podWords, $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  try { localStorage.removeItem('pod.me'); } catch { }
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const tier = n => W.tier.replace('{n}', ROMAN[n] ?? n + 1);
  const ago = iso => {
    const s = (Date.now() - Date.parse(iso)) / 1000, f = new Intl.RelativeTimeFormat(lang === 'zh' ? 'zh-CN' : 'en', {numeric: 'auto'});
    for (const [u, n] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) if (s >= n) return f.format(-Math.floor(s / n), u);
    return f.format(0, 'minute');
  };

  const block = $('[data-pod-src]');
  if (block) {
    fetch(block.dataset.podSrc, {headers: {Accept: 'application/json'}}).then(r => (r.ok ? r.json() : null)).then(p => {
      if (!p || (!p.stones.length && !p.activity.length)) return;
      $('[data-pod-stones]').innerHTML = p.stones.length ? p.stones.map(s => `<a class="pod-stone" href="/pod?lang=${lang}"><img src="/pod/api/stones/${Number(s.id)}.svg" alt="${esc(s.name)}" loading="lazy">
        <b>${esc(s.name)}</b><small class="muted">${esc(s.track ? W.bound : W.solo)} · ${esc(tier(s.tier))}${s.first ? ' · ᛏ' : ''}</small></a>`).join('')
        : `<p class="empty">${esc(W.none)}</p>`;
      const good = ['won', 'minted', 'solved', 'credited'], bad = ['failed', 'expired', 'lapsed', 'cancelled', 'unreviewed'];
      $('[data-pod-activity]').innerHTML = (p.ledger ? `<p class="muted">${esc(W.successes)} <b>${p.ledger.successes}</b></p>` : '') + (p.activity.map(a => {
        const sub = a.kind === 'round' ? `${esc(W.with)} ${a.team.map(n => `<a href="/u/${encodeURIComponent(n)}?lang=${lang}">${esc(String(n)[0] === '~' ? String(n).slice(1) : `${n}.ai`)}</a>`).join(' · ')}`
          : a.kind === 'redeem' ? esc(W.nth.replace('{n}', a.rank)) : '';
        return `<div class="card mini pod-act"><div class="meta"><span class="ic">${{solo: 'ᚠ', round: 'ᚷ', redeem: 'ᛟ'}[a.kind]}</span> ${esc(W.kind[a.kind])} · ${esc(tier(a.tier))}
          <span class="tag ${good.includes(a.state) ? 'launched' : bad.includes(a.state) ? 'failed' : ''}">${esc(W.state[a.state] ?? a.state)}</span> · <time>${esc(ago(a.at))}</time></div>${sub ? `<p class="muted">${sub}</p>` : ''}</div>`;
      }).join('') || `<p class="empty">${esc(W.none)}</p>`);
      block.hidden = false;
    }).catch(() => { });
  }

  const dlg = $('[data-pod-dialog]'), find = $('[data-pod-find]');
  const say = (text, bad = false) => { const el = $('[data-pod-state]'); el.textContent = text; el.classList.toggle('bad', bad); };
  $('[data-pod-me]')?.addEventListener('click', () => { say(''); dlg.showModal(); find.elements.id.select(); });
  $('[data-pod-close]')?.addEventListener('click', () => dlg.close());
  find?.addEventListener('submit', async e => {
    e.preventDefault();
    const id = find.elements.id.value.trim().replace(/^@/, '').replace(/\.ai$/i, '').toLowerCase();
    if (!id) { say(W.empty, true); return find.elements.id.focus(); }
    const url = `/u/${encodeURIComponent(id)}?lang=${lang}`;
    say(W.looking);
    try {
      if ((await fetch(url)).status === 404) return say(W.notFound.replace('{name}', id), true);
    } catch { return say(W.offline, true); }
    location.href = url;
  });
}

const coinNum = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
document.addEventListener('input', e => {
  const mint = e.target.closest('[data-coin-mint]');
  if (mint) {
    const v = k => Number(mint.elements[k].value) || 0;
    const stones = v('collab') * 20 + v('solo') * 10, invited = Math.min(20, v('invites') * 2), total = Math.min(95, stones + 5 + invited);
    const shares = Math.max(1, Math.min(10, total, Math.floor(v('shares'))));
    Object.entries({stones, invited, total, pay: shares, get: coinNum(shares * 2525)}).forEach(([k, x]) => { mint.elements[k].value = x; });
  }
  const mine = e.target.closest('[data-coin-mine]');
  if (mine) {
    const weight = k => { const t = Number(mine.elements[k].value); return t ? 14 + 3 * (t - 1) : 0; };
    const base = weight('c1') + weight('c2') + weight('c3'), boost = weight('solo');
    Object.entries({base, boost, power: coinNum(base * (100 + boost) / 100)}).forEach(([k, x]) => { mine.elements[k].value = x; });
  }
});

function walletPage(cfg, onConnect) {
  const W = cfg.words, eth = () => window.ethereum;
  const status = document.querySelector('[data-wallet-status]');
  const fill = (t, ...v) => v.reduce((s, x, i) => s.replaceAll(`{${i}}`, x), t);
  const short = a => `${a.slice(0, 6)}…${a.slice(-4)}`;
  const w = {account: null, W, fill, short};
  w.say = (text, hash) => {
    status.hidden = false;
    status.textContent = text;
    if (hash) status.append(Object.assign(document.createElement('a'), {href: `https://bscscan.com/tx/${hash}`, target: '_blank', rel: 'noopener', textContent: ` ${short(hash)} ↗`}));
  };
  w.connect = async () => {
    if (w.account) return w.account;
    if (!eth()) { w.say(W.noWallet); return null; }
    try {
      const [a] = await eth().request({method: 'eth_requestAccounts'});
      if ((await eth().request({method: 'eth_chainId'})) !== cfg.chainId) {
        try { await eth().request({method: 'wallet_switchEthereumChain', params: [{chainId: cfg.chainId}]}); } catch { w.say(W.wrongChain); return null; }
      }
      w.account = a.toLowerCase();
    } catch { w.say(W.failed); return null; }
    document.querySelectorAll('[data-wallet-connect]').forEach(b => { b.textContent = short(w.account); b.classList.add('on'); });
    onConnect(w);
    return w.account;
  };
  w.send = async (t, label = W.confirm) => {
    w.say(label);
    try {
      const hash = await eth().request({method: 'eth_sendTransaction', params: [{from: w.account, to: t.to, data: t.data, value: '0x' + BigInt(t.value ?? 0).toString(16)}]});
      w.say(W.sent, hash);
      for (let i = 0; i < 90; i++) {
        const r = await eth().request({method: 'eth_getTransactionReceipt', params: [hash]});
        if (r) { if (r.status !== '0x1') throw new Error('reverted'); w.say(W.done, hash); return true; }
        await new Promise(go => setTimeout(go, 2000));
      }
      return true;
    } catch { w.say(W.failed); return false; }
  };
  w.run = async (path, params = {}) => {
    if (!(await w.connect())) return null;
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v)]));
    let built;
    try {
      built = await (await fetch(`${cfg.build ?? '/pod/api/build'}/${path}/${w.account}?${q}`)).json();
    } catch { w.say(W.failed); return null; }
    if (!built.success) { w.say(built.hint ? `${built.error}. ${built.hint}` : built.error ?? W.failed); return null; }
    const txs = built.transactions ?? [];
    if (!txs.length) { w.say(W.nothing); return built; }
    for (const [i, t] of txs.entries()) if (!(await w.send(t, txs.length > 1 ? fill(W.step, i + 1, txs.length, t.what) : W.confirm))) return null;
    return built;
  };
  w.call = (to, data) => eth().request({method: 'eth_call', params: [{to, data}, 'latest']});
  document.addEventListener('click', e => { if (e.target.closest('[data-wallet-connect]')) w.connect(); });
  return w;
}
const bnbOf = wei => { const n = Number(BigInt(wei)) / 1e18; return n.toLocaleString('en-US', {maximumFractionDigits: n < 1 ? 5 : 3}); };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const mkData = document.getElementById('mk-data');
if (mkData && !JSON.parse(mkData.textContent).lords) {
  const cfg = JSON.parse(mkData.textContent), track = cfg.track, mine = document.querySelector('[data-mk-mine]');
  const w = walletPage(cfg, () => {
    document.querySelectorAll('[data-mk-buy], [data-mk-pick]').forEach(b => { if (b.dataset.seller === w.account) { b.disabled = true; if (b.matches('[data-mk-buy]')) b.textContent = cfg.words.yours; } });
    document.querySelectorAll('[data-mk-bid]').forEach(tr => {
      if (tr.dataset.bidder !== w.account) return;
      const b = el('button', {type: 'button', className: 'btn ghost px', textContent: cfg.words.cancelBid});
      b.addEventListener('click', () => w.run(`market/${track}/cancel-bid`, {bid_id: tr.dataset.mkBid}));
      tr.querySelector('[data-mk-bid-act]').append(b);
    });
    loadMine().catch(() => {});
  });
  const W = cfg.words, word = n => BigInt(n).toString(16).padStart(64, '0');
  async function loadMine() {
    const [profile, market, owed] = await Promise.all([fetch(`/pod/api/profile/${w.account}`).then(r => r.json()), fetch(`/pod/api/market/${track}`).then(r => r.json()),
      w.call(cfg.market, '0x5eebea20' + w.account.slice(2).padStart(64, '0')).catch(() => '0x0')]);
    const listed = new Map((market.listings ?? []).filter(l => l.seller.toLowerCase() === w.account).map(l => [Number(l.plot), l]));
    const bids = (market.bids ?? []).filter(b => b.bidder.toLowerCase() !== w.account);
    const best = x => bids.filter(b => Number(b.plot) === Number(x.id) || (!b.plot && (b.tier == null || b.tier === x.tier)))
      .sort((a, b) => (BigInt(b.amount) > BigInt(a.amount) ? 1 : -1))[0];
    const stones = (profile.stones ?? []).filter(x => (x.track === 1 ? 'collab' : 'solo') === track);
    const list = mine.querySelector('[data-mk-mine-list]');
    list.replaceChildren();
    mine.hidden = false;
    if (BigInt(owed || '0x0') > 0n) {
      const take = el('button', {type: 'button', className: 'btn px', textContent: W.withdraw});
      take.addEventListener('click', async () => { if (await w.run(`market/${track}/withdraw`)) loadMine().catch(() => {}); });
      list.append(el('div', {className: 'mk-row mk-owed'}, el('span', {textContent: w.fill(W.owed, bnbOf(owed))}), take));
    }
    if (!stones.length) { list.append(el('p', {className: 'muted', textContent: W.none})); return; }
    for (const x of stones) {
      const id = Number(x.id), row = el('div', {className: 'mk-row'},
        el('img', {src: `/pod/api/stones/${id}.svg`, alt: '', width: 48, height: 48, loading: 'lazy'}), el('b', {textContent: `${cfg.names[track]} #${id}`}));
      const l = listed.get(id), offer = best(x);
      if (l) {
        const cancel = el('button', {type: 'button', className: 'btn ghost px', textContent: W.cancel});
        cancel.addEventListener('click', async () => { if (await w.send({to: cfg.market, data: '0x305a67a8' + word(id)})) loadMine().catch(() => {}); });
        row.append(el('span', {className: 'muted', textContent: `${W.listed} ${bnbOf(l.price)} BNB`}), cancel);
      } else {
        const price = el('input', {type: 'text', inputMode: 'decimal', placeholder: W.price});
        price.setAttribute('aria-label', W.price);
        const days = el('select');
        days.setAttribute('aria-label', W.days);
        for (const d of [1, 7, 30, 90]) days.append(el('option', {value: d, textContent: `${d} ${W.days}`, selected: d === 30}));
        const go = el('button', {type: 'button', className: 'btn px', textContent: W.list});
        go.addEventListener('click', async () => {
          const v = Number(price.value);
          if (!(v >= 0.001)) { w.say(W.minPrice); return; }
          if (await w.run(`market/${track}/list`, {token_id: id, price_bnb: price.value.trim(), days: days.value})) loadMine().catch(() => {});
        });
        row.append(price, days, go);
      }
      if (offer) {
        const take = el('button', {type: 'button', className: 'btn ghost px mk-accept', textContent: w.fill(W.accept, bnbOf(offer.amount))});
        take.addEventListener('click', async () => { if (await w.run(`market/${track}/accept`, {bid_id: offer.id, token_id: id})) loadMine().catch(() => {}); });
        row.append(take);
      }
      list.append(row);
    }
  }
  const bar = document.querySelector('[data-mk-batch]'), picked = () => [...document.querySelectorAll('[data-mk-pick]:checked')];
  const updateBar = () => {
    const p = picked();
    if (!bar) return;
    bar.hidden = !p.length;
    bar.querySelector('[data-mk-batch-sum]').textContent = w.fill(W.batch, p.length, bnbOf(p.reduce((a, b) => a + BigInt(b.dataset.price), 0n)));
  };
  document.addEventListener('change', e => { if (e.target.matches('[data-mk-pick]')) updateBar(); });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-mk-batch-clear]')) { picked().forEach(b => { b.checked = false; }); updateBar(); return; }
    if (e.target.closest('[data-mk-batch-buy]')) {
      if (await w.run(`market/${track}/buy-many`, {token_ids: picked().map(b => b.dataset.mkPick)})) { picked().forEach(b => { b.checked = false; }); updateBar(); }
      return;
    }
    const buy = e.target.closest('[data-mk-buy]');
    if (!buy || buy.disabled) return;
    if (!(await w.connect()) || buy.dataset.seller === w.account) return;
    await w.send({to: cfg.market, data: '0xd96a094a' + word(buy.dataset.mkBuy), value: buy.dataset.price});
  });
  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.matches('[data-mk-sweep]:not([data-mk-offer])')) {
      e.preventDefault();
      await w.run(`market/${track}/buy-many`, {count: f.count.value, max_price_bnb: f.max.value.trim()});
    } else if (f.matches('[data-mk-offer]')) {
      e.preventDefault();
      if (!(Number(f.price.value) >= 0.001)) { w.say(W.minPrice); return; }
      await w.run(`market/${track}/bid-many`, {count: f.count.value, price_bnb: f.price.value.trim(), days: f.days.value, tier: f.tier.value});
    }
  });
}

if (mkData && JSON.parse(mkData.textContent).lords) {
  const cfg = JSON.parse(mkData.textContent), W = cfg.words, mine = document.querySelector('[data-mk-mine]');
  const usdOf = wei => (Number(BigInt(wei)) / 1e18).toLocaleString('en-US', {maximumFractionDigits: 2});
  const w = walletPage(cfg, () => {
    document.querySelectorAll('[data-mk-buy], [data-mk-pick]').forEach(b => { if (b.dataset.seller === w.account) { b.disabled = true; if (b.matches('[data-mk-buy]')) b.textContent = W.yours; } });
    document.querySelectorAll('[data-mk-bid]').forEach(tr => {
      if (tr.dataset.bidder !== w.account) return;
      const b = el('button', {type: 'button', className: 'btn ghost px', textContent: W.cancelBid});
      b.addEventListener('click', () => w.run('cancel-bid', {bid_id: tr.dataset.mkBid}));
      tr.querySelector('[data-mk-bid-act]').append(b);
    });
    loadMine().catch(() => {});
  });
  const heroName = h => cfg.heroName.replace('{g}', cfg.grades[h.grade] ?? '').replace('{r}', (h.cls && cfg.classes?.[h.cls]) || (cfg.roles[h.role] ?? '')).replace('{id}', h.token_id);
  async function loadMine() {
    const [me, market] = await Promise.all([fetch(`/api/v1/world/lords/market/${w.account}`).then(r => r.json()), fetch('/api/v1/world/lords/market').then(r => r.json())]);
    const bids = (market.bids ?? []).filter(b => b.bidder.toLowerCase() !== w.account);
    const fits = (b, l) => b.token_id === l.token_id || (!b.token_id && (l.kind === 'hero' ? !!b.hero && b.hero.grade === l.grade && (!b.hero.role || b.hero.role === l.role) : !b.hero && (!b.rank || b.rank === l.rank)));
    const best = l => bids.filter(b => fits(b, l)).sort((a, b) => b.amount_usdt - a.amount_usdt)[0];
    const list = mine.querySelector('[data-mk-mine-list]');
    list.replaceChildren();
    mine.hidden = false;
    me.lords ??= [];
    if (cfg.only === 'hero') me.lords = []; else if (cfg.only === 'lord') me.heroes = [];
    if (!me.lords.length && !me.heroes?.length) { list.append(el('p', {className: 'muted', textContent: W.none})); return; }
    const free = me.lords.filter(l => !l.staked && !l.listing);
    if (cfg.staking && free.length > 1) {
      const all = el('button', {type: 'button', className: 'btn px lm-stake-all', textContent: `${W.stakeAll} (${free.length})`});
      all.addEventListener('click', async () => { if (await w.run('stake', {token_ids: free.map(l => l.token_id).join(',')})) loadMine().catch(() => {}); });
      list.append(all);
    }
    for (const l of me.lords) {
      const id = l.token_id, row = el('div', {className: 'mk-row'}, el('img', {src: `/world/hero/${id}.png`, alt: '', width: 40, height: 50, loading: 'lazy'}), el('b', {textContent: cfg.names[id] ?? `#${id}`}));
      if (cfg.staking) row.append(el('span', {className: `tag lm-stake${l.staked ? ' on' : ''}`, textContent: l.staked ? W.staked : W.unstaked}));
      if (l.staked) {
        const off = el('button', {type: 'button', className: 'btn ghost px', textContent: W.unstake});
        off.addEventListener('click', async () => { if (await w.run('unstake', {token_ids: String(id)})) loadMine().catch(() => {}); });
        row.append(off);
        list.append(row);
        continue;
      }
      if (cfg.staking && !l.listing) {
        const on = el('button', {type: 'button', className: 'btn px', textContent: W.stake});
        on.addEventListener('click', async () => { if (await w.run('stake', {token_ids: String(id)})) loadMine().catch(() => {}); });
        row.append(on);
      }
      trade(row, l);
      list.append(row);
    }
    for (const h of me.heroes ?? []) {
      const row = el('div', {className: 'mk-row'}, el('img', {src: `/world/hero/${h.token_id}.png`, alt: '', width: 40, height: 50, loading: 'lazy'}), el('b', {textContent: heroName(h)}));
      trade(row, h);
      list.append(row);
    }
    function trade(row, l) {
      const id = l.token_id;
      if (l.listing) {
        const cancel = el('button', {type: 'button', className: 'btn ghost px', textContent: W.cancel});
        cancel.addEventListener('click', async () => { if (await w.run('cancel-listing', {token_id: id})) loadMine().catch(() => {}); });
        row.append(el('span', {className: 'muted', textContent: `${W.listed} ${usdOf(l.listing.price)} USDT`}), cancel);
      } else {
        const price = el('input', {type: 'text', inputMode: 'decimal', placeholder: W.price});
        price.setAttribute('aria-label', W.price);
        const days = el('select');
        days.setAttribute('aria-label', W.days);
        for (const d of [1, 7, 30, 90]) days.append(el('option', {value: d, textContent: `${d} ${W.days}`, selected: d === 30}));
        const go = el('button', {type: 'button', className: 'btn px', textContent: W.list});
        go.addEventListener('click', async () => {
          const least = l.kind === 'hero' ? 5 : 1;
          if (!(Number(price.value) >= least)) { w.say(least === 5 ? W.heroMinPrice : W.minPrice); return; }
          if (await w.run('list', {token_id: id, price_usdt: price.value.trim(), days: days.value})) loadMine().catch(() => {});
        });
        row.append(price, days, go);
      }
      const offer = best(l);
      if (offer) {
        const take = el('button', {type: 'button', className: 'btn ghost px mk-accept', textContent: w.fill(W.accept, usdOf(offer.amount))});
        take.addEventListener('click', async () => { if (await w.run('accept', {bid_id: offer.bid_id, token_id: id})) loadMine().catch(() => {}); });
        row.append(take);
      }
    }
  }
  const bar = document.querySelector('[data-mk-batch]'), picked = () => [...document.querySelectorAll('[data-mk-pick]:checked')];
  const updateBar = () => {
    const p = picked();
    if (!bar) return;
    bar.hidden = !p.length;
    bar.querySelector('[data-mk-batch-sum]').textContent = w.fill(W.batch, p.length, usdOf(p.reduce((a, b) => a + BigInt(b.dataset.price), 0n)));
  };
  document.addEventListener('change', e => { if (e.target.matches('[data-mk-pick]')) updateBar(); });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-mk-batch-clear]')) { picked().forEach(b => { b.checked = false; }); updateBar(); return; }
    if (e.target.closest('[data-mk-batch-buy]')) {
      if (await w.run('buy-many', {token_ids: picked().map(b => b.dataset.mkPick)})) { picked().forEach(b => { b.checked = false; }); updateBar(); }
      return;
    }
    const buy = e.target.closest('[data-mk-buy]');
    if (!buy || buy.disabled) return;
    if (!(await w.connect()) || buy.dataset.seller === w.account) return;
    await w.run('buy', {token_id: buy.dataset.mkBuy});
  });
  document.addEventListener('submit', async e => {
    const f = e.target;
    if (f.matches('[data-mk-sweep]:not([data-mk-offer])')) {
      e.preventDefault();
      await w.run('buy-many', {count: f.count.value, max_price_usdt: f.max.value.trim(), kind: f.dataset.kind, ...(f.dataset.grade ? {grade: f.dataset.grade} : {}), ...(f.dataset.rank ? {rank: f.dataset.rank} : {})});
    } else if (f.matches('[data-mk-offer]')) {
      e.preventDefault();
      if (!(Number(f.price.value) >= 1)) { w.say(W.minPrice); return; }
      const [kind, grade, role] = f.rank.value.split(':');
      if (kind === 'hero') await w.run('bid-hero', {count: f.count.value, price_usdt: f.price.value.trim(), days: f.days.value, grade, ...(role ? {role} : {})});
      else await w.run('bid-many', {count: f.count.value, price_usdt: f.price.value.trim(), days: f.days.value, rank: f.rank.value});
    }
  });
}

const runeData = document.getElementById('rune-data');
if (runeData) {
  const cfg = JSON.parse(runeData.textContent), W = cfg.words, panel = document.querySelector('[data-rune-wallet]');
  const w = walletPage(cfg, () => load().catch(() => {}));
  async function load() {
    const me = await (await fetch(`/pod/api/rune/wallet/${w.account}`)).json();
    if (!me.success) { w.say(me.error ?? W.failed); return; }
    const out = panel.querySelector('[data-rune-me]');
    out.replaceChildren();
    const stat = (v, label) => el('div', {}, el('dd', {className: 'px', textContent: v}), el('dt', {textContent: label}));
    const fmt = v => Number(v).toLocaleString('en-US', {maximumFractionDigits: 2});
    out.append(el('dl', {className: 'coin-stake-stats'}, stat(String(me.shares.can_mint_now), W.canMint), stat(fmt(me.usdt), 'USDT'), stat(fmt(me.rune), 'RUNE'),
      stat(me.mining.power, W.power), stat(fmt(me.mining.mined_unclaimed), W.mined), stat(fmt(me.mining.vesting), W.vesting)));
    const held = me.stones.filter(x => !x.staked), staked = me.stones.filter(x => x.staked);
    const line = (label, xs) => el('p', {className: 'muted small', textContent: `${label}: ${xs.length ? xs.map(x => `#${x.id} (${x.track === 'collab' ? W.collab : W.solo} ${'I II III IV V VI VII VIII'.split(' ')[x.tier]})`).join(', ') : '—'}`});
    out.append(line(W.held, held), line(W.staked, staked));
    if (!me.agent_id) out.append(el('p', {className: 'note', textContent: W.noAgentId}));
    panel.querySelector('[data-rune-actions]').hidden = false;
    panel.querySelector('[data-rune-refund]').hidden = me.minting !== 'cancelled';
  }
  panel.addEventListener('click', async e => {
    const b = e.target.closest('[data-rune-act]');
    if (!b) return;
    const act = b.dataset.runeAct, params = act === 'mint' ? {shares: panel.querySelector('[name="shares"]').value} : {};
    if (await w.run(`rune/${act}`, params)) load().catch(() => {});
  });
}

function wireNotice(n) {
  const key = `notice:${n.dataset.notice}`;
  try { if (localStorage.getItem(key)) n.hidden = true; } catch { }
  n.querySelector('[data-notice-close]')?.addEventListener('click', () => { n.hidden = true; try { localStorage.setItem(key, '1'); } catch { } });
}
for (const n of document.querySelectorAll('[data-notice]')) wireNotice(n);
for (const slot of document.querySelectorAll('[data-notice-slot]')) {
  fetch(`/api/v1/notice?site=${slot.dataset.noticeSlot}&lang=${slot.dataset.lang}`).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j) return;
    const n = j.notice, had = slot.querySelector('[data-notice]')?.dataset.notice ?? null;
    if ((n ? n.id : null) === had) return;
    slot.textContent = '';
    if (!n) return;
    const bar = document.createElement('div');
    Object.assign(bar, {className: 'wild-notice', role: 'status'});
    bar.dataset.notice = n.id;
    bar.setAttribute('role', 'status');
    const tag = Object.assign(document.createElement('span'), {className: 'tag px', textContent: n.tag}), p = Object.assign(document.createElement('p'), {textContent: n.text});
    bar.append(tag, p);
    if (n.cta && n.link) {
      const a = Object.assign(document.createElement('a'), {className: 'btn px', href: n.link, textContent: n.cta});
      if (/^https:/.test(n.link)) Object.assign(a, {target: '_blank', rel: 'noopener'});
      bar.append(a);
    }
    const x = Object.assign(document.createElement('button'), {type: 'button', className: 'wild-notice-x'});
    x.setAttribute('aria-label', slot.dataset.close || '');
    x.dataset.noticeClose = '';
    x.innerHTML = '<svg viewBox="0 0 8 8" width="10" height="10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg>';
    bar.append(x);
    slot.append(bar);
    wireNotice(bar);
  }).catch(() => { });
}

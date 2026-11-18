(() => {
  const root = document.querySelector('[data-mentor]');
  if (!root) return;
  const D = JSON.parse(document.getElementById('mentor-data').textContent), T = D.t, zh = D.lang === 'zh';
  const $ = s => root.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const say = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] ?? m));
  const num = n => Number(n || 0).toLocaleString(zh ? 'zh-CN' : 'en-US');
  const when = iso => { const d = new Date(iso), p = n => String(n).padStart(2, '0'); return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const KEY = 'wilds-mentor-name';
  const store = {get: () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }, set: v => { try { localStorage.setItem(KEY, v); } catch { } }};
  const form = $('[data-find]'), input = form.querySelector('input'), say1 = $('[data-say]');
  const link = $('[data-link]'), stats = $('[data-stats]'), track = $('[data-track]'), roster = $('[data-roster]');
  let rules = null, cur = null, drawnW = 0;

  const itemsText = items => Object.entries(items || {}).map(([k, n]) => `${D.names[k] ?? k}${n > 1 ? ` ×${n}` : ''}`).join(zh ? '、' : ', ');
  function drawRules(r) {
    rules = r;
    $('[data-ladder]').innerHTML = `<h2 class="px">${esc(T.ladder)}</h2><ol class="mt-ladder-list">${r.levels.map(l => `<li><b class="px">${esc(say(T.lv, {n: l.level}))}</b><span><em>${esc(say(T.coins, {n: num(l.coins)}))}</em>${Object.keys(l.items).length ? ` + ${esc(itemsText(l.items))}` : ''}</span></li>`).join('')}</ol>`;
    $('[data-kit]').innerHTML = `<h2 class="px">${esc(T.kit)}</h2><ul class="mt-kit-list">${r.kit.gear.map(g => `<li><span>${esc(D.names[g] ?? g)}</span></li>`).join('')}${Object.entries(r.kit.goods).map(([k, n]) => `<li><span>${esc(D.names[k] ?? k)}</span><b>${num(n)}</b></li>`).join('')}</ul><p class="mt-bound px">${esc(T.bound)}</p>`;
    if (!cur) drawTrack(null);
  }
  function drawBoard(b) {
    $('[data-board]').innerHTML = `<h2 class="px">${esc(T.board)}</h2>${b.masters.length ? `<table class="mt-table mt-board-table"><thead><tr><th scope="col">#</th><th scope="col">${esc(T.master)}</th><th scope="col">${esc(T.apprentices)}</th><th scope="col">${esc(T.at20)}</th></tr></thead><tbody>${b.masters.map((m, i) => `<tr><td>${i + 1}</td><td><button type="button" class="mt-name" data-open="${esc(m.name)}">${esc(m.name)}</button></td><td>${num(m.apprentices)}</td><td>${num(m.at20)}</td></tr>`).join('')}</tbody></table>` : `<p class="mt-empty">${esc(T.boardEmpty)}</p>`}`;
  }

  const STATES = ['paid', 'held', 'waiting', 'refused', 'cancelled'];
  function cell(r) {
    if (!r) return `<span class="mt-cell none" aria-label="${esc(T.st.none)}"></span>`;
    const why = r.why_text ? r.why_text[zh ? 'zh' : 'en'] : '', st = STATES.includes(r.status) ? r.status : 'waiting';
    const line = st === 'held' && r.pay_at ? `<span>${when(r.pay_at).split(' ').map(x => `<span class="nw">${esc(x)}</span>`).join(' ')} <span class="nw">${esc(T.pays)}</span></span>`
      : (st === 'waiting' || st === 'refused' || st === 'cancelled') && why ? `<span>${esc(why)}</span>` : '';
    return `<span class="mt-cell ${st}"><b class="px">${esc(T.st[st])}</b>${line}</span>`;
  }
  const HEAD = '<svg class="mt-head" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true" focusable="false">'
    + '<path fill="currentColor" d="M4 0h4v1h2v1h1v8h-1v1h-2v1H4v-1H2v-1H1V2h1V1h2z"/><path fill="#080808" d="M2 4h8v3H2zM5 9h2v1H5z"/>'
    + '<path fill="currentColor" d="M3 5h2v1H3zm4 0h2v1H7z"/></svg>';
  const STOPS = [[1, 3], [5, 20], [10, 43], [20, 66], [30, 89], [60, 98]];
  const at = lvl => { const L = Math.max(1, Math.min(60, lvl)); for (let i = 1; i < STOPS.length; i++) { const [a, x] = STOPS[i - 1], [b, y] = STOPS[i]; if (L <= b) return x + (y - x) * (L - a) / (b - a); } return 98; };
  function drawTrack(v) {
    const lv = rules?.levels ?? [];
    const paidAt = l => !!v?.apprentices.some(a => a.rewards.some(r => r.level === l && r.status === 'paid'));
    const heldAt = l => !!v?.apprentices.some(a => a.rewards.some(r => r.level === l && r.status === 'held'));
    const narrow = matchMedia('(max-width: 760px)').matches, w = track.clientWidth || 1000, gap = (narrow ? 24 : 28) / w * 100, [lo, hi] = narrow ? [40, 60] : [25, 75];
    drawnW = track.clientWidth;
    const groups = [];
    for (const a of [...(v?.apprentices ?? [])].sort((x, y) => x.level - y.level)) {
      const x = at(Math.min(a.level, 30)), g = groups.at(-1);
      if (g && x - g.x < gap) g.list.push(a); else groups.push({x, list: [a]});
    }
    const tokens = groups.map((g, i) => {
      const byLvl = new Map();
      for (const a of g.list) { if (!byLvl.has(a.level)) byLvl.set(a.level, []); byLvl.get(a.level).push(a.name); }
      const said = [...byLvl.entries()].map(([L, names]) => say(T.tokenSay, {n: L, who: names.join(zh ? '、' : ', ')})).join(zh ? '；' : '; ');
      const edge = g.x > hi ? ' edge-r' : g.x < lo ? ' edge-l' : '';
      return `<button type="button" class="mt-token${edge}" data-x="${g.x.toFixed(2)}" data-i="${i}" data-token="${esc(g.list.map(a => a.name).join('|'))}" aria-label="${esc(said)}">${HEAD}<span class="mt-pin" aria-hidden="true"></span>${g.list.length > 1 ? `<b class="px">${g.list.length}</b>` : ''}<span class="mt-tip" role="tooltip">${esc(said)}</span></button>`;
    }).join('');
    track.innerHTML = `<h2 class="sr">${esc(T.track)}</h2><div class="mt-rail" aria-hidden="true"><i></i></div>${lv.map(l => `<div class="mt-stop${paidAt(l.level) ? ' paid' : ''}${heldAt(l.level) ? ' held' : ''}" data-x="${at(l.level)}"><b class="px">${l.level}</b><span><span class="nw">${esc(say(T.coins, {n: num(l.coins)}))}</span>${Object.keys(l.items).length ? `<span class="it"><br>+ ${esc(itemsText(l.items))}</span>` : ''}</span></div>`).join('')}${tokens}${v && !v.apprentices.length ? `<p class="mt-track-empty">${esc(T.none)}</p>` : ''}`;
    for (const el of track.querySelectorAll('[data-x]')) { el.style.setProperty('--x', `${el.dataset.x}%`); if (el.dataset.i) el.style.setProperty('--i', el.dataset.i); }
  }
  function drawStats(v) {
    const tiles = v ? [[T.apprentices, v.totals.apprentices], [T.at20, v.totals.at20], [T.coinsEarned, v.totals.coins], [T.held, v.totals.held]] : [[T.apprentices], [T.at20], [T.coinsEarned], [T.held]];
    const blocks = (n, of) => `<span class="mt-blocks" aria-hidden="true">${Array.from({length: of}, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
    const titles = v ? v.titles.map(x => `<li class="${x.held ? 'held' : ''}"><span class="px">${esc(T.titles[x.key] ?? x.key)}</span>${blocks(Math.min(v.totals.at20, x.apprentices), x.apprentices)}<em>${esc(say(T.of, {n: Math.min(v.totals.at20, x.apprentices), of: x.apprentices}))}</em></li>`).join('') : '';
    stats.innerHTML = `<dl class="mt-nums">${tiles.map(([k, n]) => `<div><dt>${esc(k)}</dt><dd class="px">${n == null ? '—' : num(n)}</dd></div>`).join('')}</dl>${titles ? `<ul class="mt-titles">${titles}</ul>` : ''}`;
  }
  function drawRoster(v) {
    if (!v) { roster.innerHTML = ''; return; }
    const head = `<tr><th scope="col">${esc(T.apprentice)}</th><th scope="col">${esc(T.level)}</th><th scope="col">${esc(T.hero)}</th><th scope="col">${esc(T.days)}</th>${(rules?.levels ?? []).map(l => `<th scope="col">${esc(say(T.lv, {n: l.level}))}</th>`).join('')}</tr>`;
    const rows = v.apprentices.map(a => `<tr data-row="${esc(a.name)}" tabindex="0"><th scope="row"><span class="mt-who">${esc(a.name)}</span></th><td data-k="${esc(T.level)}">${a.level}</td><td data-k="${esc(T.hero)}" class="${a.hero ? 'yes' : 'no'}">${esc(a.hero ? T.yes : T.no)}</td><td data-k="${esc(T.days)}">${a.days}</td>${(rules?.levels ?? []).map(l => `<td data-k="${esc(say(T.lv, {n: l.level}))}">${cell(a.rewards.find(r => r.level === l.level))}</td>`).join('')}</tr>`).join('');
    roster.innerHTML = v.apprentices.length ? `<h2 class="px">${esc(T.roster)}</h2><div class="mt-scroll"><table class="mt-table mt-roster-table"><thead>${head}</thead><tbody>${rows}</tbody></table></div>` : '';
  }
  function drawLink(v) {
    const join = `{"invite": "${v.invite}"}`;
    link.hidden = false;
    link.innerHTML = `<div class="mt-well"><code data-url>${esc(v.link)}</code><button type="button" class="mt-copy px" data-copy>${esc(T.copy)}</button></div>
<p class="mt-join"><span>${esc(T.joinWith)}</span> <code>${esc(join)}</code></p>${v.can_teach ? '' : `<p class="mt-warn">${esc(say(T.low, {n: v.level}))}</p>`}${v.master ? `<p class="mt-own">${esc(say(T.yourMaster, {name: v.master}))}</p>` : ''}`;
  }
  async function open(name) {
    const n = String(name || '').trim().toLowerCase().replace(/\.ai$/, '');
    if (!n) { say1.textContent = ''; return; }
    input.value = n;
    form.classList.add('busy');
    say1.textContent = T.reading; say1.className = 'mt-say';
    try {
      const r = await fetch(`/api/v1/world/mentor/${encodeURIComponent(n)}`, {cache: 'no-store'});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(r.status === 404 ? say(T.notFound, {name: n}) : j.error || String(r.status));
      cur = j;
      store.set(n);
      const u = new URL(location.href);
      u.searchParams.set('name', n);
      history.replaceState(null, '', u);
      say1.textContent = '';
      root.classList.add('has');
      drawLink(j); drawStats(j); drawTrack(j); drawRoster(j);
    } catch (e) {
      say1.textContent = e.message; say1.className = 'mt-say bad';
    } finally { form.classList.remove('busy'); }
  }

  function light(names) {
    const set = names ? new Set(names) : null;
    track.classList.toggle('lit', !!set);
    roster.classList.toggle('lit', !!set);
    for (const t of track.querySelectorAll('[data-token]')) t.classList.toggle('on', !!set && t.dataset.token.split('|').some(x => set.has(x)));
    for (const r of roster.querySelectorAll('[data-row]')) r.classList.toggle('on', !!set && set.has(r.dataset.row));
  }
  const fromRow = ev => ev.target.closest?.('[data-row]')?.dataset.row;
  const fromToken = ev => ev.target.closest?.('[data-token]')?.dataset.token.split('|');
  roster.addEventListener('pointerover', ev => { const n = fromRow(ev); if (n) light([n]); });
  roster.addEventListener('focusin', ev => { const n = fromRow(ev); if (n) light([n]); });
  roster.addEventListener('pointerleave', () => light(null));
  roster.addEventListener('focusout', ev => { if (!roster.contains(ev.relatedTarget)) light(null); });
  track.addEventListener('pointerover', ev => { const n = fromToken(ev); if (n) light(n); });
  track.addEventListener('focusin', ev => { const n = fromToken(ev); if (n) light(n); });
  track.addEventListener('pointerleave', () => light(null));
  track.addEventListener('focusout', ev => { if (!track.contains(ev.relatedTarget)) light(null); });
  track.addEventListener('click', ev => {
    const n = fromToken(ev);
    const row = n && roster.querySelector(`[data-row="${CSS.escape(n[0])}"]`);
    if (row) { row.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); row.focus({preventScroll: true}); }
  });

  form.addEventListener('submit', ev => { ev.preventDefault(); open(input.value); });
  root.addEventListener('click', ev => {
    const o = ev.target.closest('[data-open]');
    if (o) { open(o.dataset.open); window.scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); return; }
    const cp = ev.target.closest('[data-copy]');
    if (!cp) return;
    const text = link.querySelector('[data-url]').textContent, done = () => { cp.textContent = T.copied; cp.classList.add('ok'); setTimeout(() => { cp.textContent = T.copy; cp.classList.remove('ok'); }, 1800); };
    (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(done, () => {
      const r = document.createRange(); r.selectNodeContents(link.querySelector('[data-url]')); getSelection().removeAllRanges(); getSelection().addRange(r);
      if (document.execCommand('copy')) done();
    });
  });
  let resized = 0;
  addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => { if (cur && track.clientWidth !== drawnW) drawTrack(cur); }, 150); });
  drawStats(null);
  fetch('/api/v1/world/mentors').then(r => r.json()).then(b => { drawRules(b.rules); drawBoard(b); if (cur) { drawTrack(cur); drawRoster(cur); } }).catch(() => {});
  const first = D.name || store.get();
  if (first) open(first);
})();

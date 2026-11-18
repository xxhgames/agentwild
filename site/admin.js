(() => {
  const root = document.querySelector('[data-admin]');
  if (!root) return;
  const D = JSON.parse(document.getElementById('admin-data').textContent), B = D.bugs;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const say = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => (o[k] ?? m));
  const login = root.querySelector('[data-login]'), app = root.querySelector('[data-app]'), pane = root.querySelector('[data-pane]'), leave = root.querySelector('[data-leave]');
  const names = Object.fromEntries(D.items.map(g => [g.key, g.name]));
  const what = (goods, coins) => [...Object.entries(goods || {}).map(([k, n]) => `${n} ${names[k] || k}`), ...(coins ? [`${coins} ${D.coin}`] : [])].join(D.lang === 'zh' ? '、' : ', ');
  let token = '';
  try { token = localStorage.getItem('wilds-admin') || sessionStorage.getItem('wilds-admin') || ''; } catch { }

  async function api(path, body) {
    const r = await fetch(path, {method: body ? 'POST' : 'GET', headers: {'X-Admin-Token': token, ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store'});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || String(r.status)), {status: r.status});
    return j;
  }
  const me = root.querySelector('[data-me]'), out = login.querySelector('[data-login-say]');
  async function enter(t) {
    token = t;
    let who;
    try { who = await api('/api/v1/admin/check'); } catch (e) {
      if (e.status !== 403 && e.status !== 404) { out.textContent = String(e.message || e); return; }
      out.textContent = e.status === 404 ? D.off : '';
      token = '';
      try { localStorage.removeItem('wilds-admin'); sessionStorage.removeItem('wilds-admin'); } catch { }
      return;
    }
    try { localStorage.setItem('wilds-admin', token); } catch { }
    login.hidden = true; app.hidden = false; leave.hidden = false;
    if (who.wallet && who.wallet !== 'token') { me.textContent = `${who.wallet.slice(0, 6)}…${who.wallet.slice(-4)}`; me.hidden = false; }
    show('grant');
  }
  login.querySelector('[data-wallet-in]').addEventListener('click', async () => {
    const eth = window.ethereum;
    if (!eth?.request) { out.textContent = D.noWallet; return; }
    try {
      const [wallet] = await eth.request({method: 'eth_requestAccounts'});
      out.textContent = D.signing;
      const {message} = await fetch(`/api/v1/admin/challenge?wallet=${wallet}`, {cache: 'no-store'}).then(r => (r.ok ? r.json() : Promise.reject(Object.assign(new Error('off'), {status: r.status}))));
      const signature = await eth.request({method: 'personal_sign', params: [message, wallet]});
      const r = await fetch('/api/v1/admin/signin', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({wallet, signature})});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { out.textContent = r.status === 403 ? D.notAdmin : j.error || String(r.status); return; }
      out.textContent = '';
      enter(j.token);
    } catch (e) { out.textContent = e.status === 404 ? D.off : e.code === 4001 ? D.declined : e.message; }
  });
  leave.addEventListener('click', async () => {
    try { await api('/api/v1/admin/signout', {}); } catch { }
    try { localStorage.removeItem('wilds-admin'); sessionStorage.removeItem('wilds-admin'); } catch { }
    token = ''; location.reload();
  });

  let tab = 'grant';
  root.querySelector('.adm-tabs').addEventListener('click', ev => { const b = ev.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
  function show(k) {
    tab = k;
    for (const b of root.querySelectorAll('[data-tab]')) { b.classList.toggle('on', b.dataset.tab === k); b.setAttribute('aria-selected', String(b.dataset.tab === k)); }
    ({grant: drawGrant, envoy: drawEnvoy, apps: () => drawApps(), grants: drawGrants, tribes: () => drawTribes(), bugs: drawBugs, disputes: drawDisputes, mm: () => drawMm(),
      settings: () => drawSettings(), notice: () => drawNotice(), log: () => drawLog(), updates: () => drawUpdates(), usdt: () => drawUsdt(), bans: () => drawBans(), ledger: drawLedger, xshop: () => drawXshop(), mentors: () => drawMentors()})[k]();
  }
  const fail = e => `<p class="adm-err" role="alert">${esc(e.message)}</p>`;

  let found = null, rows = [{key: 'bread', qty: 1}];
  const goodsSelect = sel => `<select name="good" aria-label="${esc(D.goods)}">${D.items.map(g => `<option value="${esc(g.key)}"${g.key === sel ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`;
  function drawGrant(msg = '') {
    const who = found ? `<fieldset class="adm-who"><legend class="px">${esc(D.to)}</legend>${found.characters.map((c, i) => `<label class="adm-char"><input type="radio" name="who" value="${c.unit ?? ''}"${i ? '' : ' checked'}><span><b>${esc(c.unit != null ? say(D.unit, {n: c.unit}) : D.main)} · ${esc(c.name)}.ai</b><i>Lv ${c.level} · ${esc(D.coins)} ${c.coins} · ${esc(D.bag)}: ${esc(what(c.bag) || D.empty)}</i></span></label>`).join('')}</fieldset>` : '';
    pane.innerHTML = `<form class="adm-find" data-find><label class="px" for="adm-name">${esc(D.name)}</label><input id="adm-name" name="name" value="${esc(found?.agent ?? '')}" autocomplete="off" spellcheck="false" required><button type="submit" class="px">${esc(D.look)}</button></form>
${found ? `<form class="adm-grant" data-grant>${who}
<fieldset class="adm-goods"><legend class="px">${esc(D.goods)}</legend>${rows.map((r, i) => `<div class="adm-row" data-row="${i}">${goodsSelect(r.key)}<input name="qty" type="number" min="1" max="1000" step="1" value="${r.qty}" aria-label="${esc(D.qty)}"><button type="button" class="adm-x" data-del="${i}" aria-label="${esc(D.remove)}">${esc(D.remove)}</button></div>`).join('')}
<button type="button" class="adm-add px" data-add>${esc(D.add)}</button></fieldset>
<div class="adm-line"><label class="px" for="adm-coins">${esc(D.coins)}</label><input id="adm-coins" name="coins" type="number" min="0" max="100000" step="1" value="0"></div>
<div class="adm-line"><label class="px" for="adm-why">${esc(D.reason)}</label><input id="adm-why" name="reason" maxlength="200" required></div>
<label class="adm-check"><input type="checkbox" name="announce"><span>${esc(D.announce)}</span></label>
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(D.give)}</button></div></form>` : ''}${msg}`;
  }
  function readGrant(f) {
    rows = [...f.querySelectorAll('[data-row]')].map(r => ({key: r.querySelector('[name=good]').value, qty: Number(r.querySelector('[name=qty]').value) || 0}));
    const goods = {};
    for (const r of rows) if (r.qty > 0) goods[r.key] = (goods[r.key] || 0) + r.qty;
    const unit = f.querySelector('[name=who]:checked')?.value ?? '';
    const c = found.characters.find(x => String(x.unit ?? '') === unit) ?? found.characters[0];
    return {name: found.agent, ...(unit ? {unit: Number(unit)} : {}), goods, coins: Number(f.coins.value) || 0, reason: f.reason.value.trim(), announce: f.announce.checked, to: c.name};
  }
  pane.addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = ev.target;
    if (f.matches('[data-find]')) {
      try { found = await api(`/api/v1/admin/world/agent?name=${encodeURIComponent(f.name.value.trim())}`); rows = [{key: 'bread', qty: 1}]; drawGrant(); } catch (e) { found = null; drawGrant(fail(e)); }
      return;
    }
    if (f.matches('[data-grant]')) {
      const g = readGrant(f);
      if (!Object.keys(g.goods).length && !g.coins) { f.querySelector('[data-go]').insertAdjacentHTML('beforeend', `<p class="adm-err" role="alert">${esc(D.nothing)}</p>`); return; }
      f.querySelector('[data-go]').innerHTML = `<p class="adm-sure px">${esc(say(D.confirm, {to: `${g.to}.ai`, what: what(g.goods, g.coins)}))}</p><button type="button" class="adm-cta px" data-sure>${esc(D.give)}</button><button type="button" class="adm-ghost px" data-cancel>${esc(D.cancel)}</button>`;
      f.querySelector('[data-sure]').focus();
      f.querySelector('[data-sure]').addEventListener('click', async () => {
        const {to, ...body} = g;
        try {
          const r = await api('/api/v1/admin/world/grant', body);
          found = await api(`/api/v1/admin/world/agent?name=${encodeURIComponent(found.agent)}`);
          rows = [{key: 'bread', qty: 1}];
          drawGrant(`<p class="adm-ok" role="status">${esc(say(D.done, {to: `${r.character.name}.ai`, coins: r.character.coins}))}</p>`);
        } catch (e) { drawGrant(fail(e)); }
      });
      f.querySelector('[data-cancel]').addEventListener('click', () => { f.querySelector('[data-go]').innerHTML = `<button type="submit" class="adm-cta px">${esc(D.give)}</button>`; });
    }
  });
  pane.addEventListener('click', ev => {
    const f = ev.target.closest('[data-grant]');
    if (!f) return;
    if (ev.target.closest('[data-add]')) { readGrant(f); rows.push({key: 'bread', qty: 1}); redrawKeeping(f); }
    const del = ev.target.closest('[data-del]');
    if (del) { readGrant(f); rows.splice(Number(del.dataset.del), 1); if (!rows.length) rows.push({key: 'bread', qty: 1}); redrawKeeping(f); }
  });
  function redrawKeeping(f) {
    const keep = {who: f.querySelector('[name=who]:checked')?.value, coins: f.coins.value, reason: f.reason.value, announce: f.announce.checked};
    drawGrant();
    const g = pane.querySelector('[data-grant]');
    const r = [...g.querySelectorAll('[name=who]')].find(x => x.value === keep.who);
    if (r) r.checked = true;
    Object.assign(g.coins, {value: keep.coins}); Object.assign(g.reason, {value: keep.reason}); g.announce.checked = keep.announce;
  }

  const TR = D.tr;
  async function drawTribes(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/world/tribes'); } catch (e) { if (tab === 'tribes') pane.innerHTML = fail(e); return; }
    if (tab !== 'tribes') return;
    const free = r.tribes.filter(t => t.free_move).length, place = t => (t.at ? `${esc(TR.rings[t.ring] ?? t.ring)} [${t.at[0]}, ${t.at[1]}]` : '') + (t.ruined ? ` · ${esc(TR.ruined)}` : '');
    pane.innerHTML = `${msg}<div class="adm-go" data-tr-go><button type="button" class="adm-cta px" data-tr-reset>${esc(TR.reset)}</button></div>
<label class="adm-check"><input type="checkbox" data-tr-ask${r.ask_owner ? ' checked' : ''}><span>${esc(TR.ask)}</span></label>
<h2 class="adm-sub px">${esc(say(TR.holding, {n: free, all: r.tribes.length}))}</h2>
${r.tribes.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(TR.tag)}</th><th>${esc(TR.chief)}</th><th>${esc(TR.level)}</th><th>${esc(TR.where)}</th><th>${esc(TR.members)}</th><th>${esc(TR.free)}</th><th>${esc(TR.moved)}</th><th></th></tr></thead><tbody>
${r.tribes.map(t => `<tr><td><b>${esc(t.tag)}</b> ${esc(t.name)}</td><td>${t.chief ? `${esc(t.chief)}.ai` : ''}</td><td>${t.level}</td><td>${place(t)}</td><td>${t.members}</td><td>${t.free_move ? `<i class="adm-dot" aria-label="${esc(TR.yes)}"></i>` : ''}</td><td>${t.moved_at ? esc(t.moved_at.slice(0, 16).replace('T', ' ')) : ''}</td><td><button type="button" class="adm-ghost px" data-tr-one="${esc(t.tag)}" data-tr-do="${t.free_move ? 'revoke' : 'grant'}">${esc(t.free_move ? TR.take : TR.give)}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(TR.none)}</p>`}`;
  }
  pane.addEventListener('click', async ev => {
    if (tab !== 'tribes') return;
    if (ev.target.closest('[data-tr-reset]')) {
      const go = pane.querySelector('[data-tr-go]'), n = pane.querySelectorAll('[data-tr-one]').length;
      go.innerHTML = `<p class="adm-sure px">${esc(say(TR.resetSure, {n}))}</p><button type="button" class="adm-cta px" data-tr-sure>${esc(TR.reset)}</button><button type="button" class="adm-ghost px" data-tr-cancel>${esc(D.cancel)}</button>`;
      go.querySelector('[data-tr-sure]').focus();
      go.querySelector('[data-tr-sure]').addEventListener('click', async () => {
        try { const x = await api('/api/v1/admin/world/tribes', {do: 'reset_all'}); drawTribes(`<p class="adm-ok" role="status">${esc(say(TR.resetDone, {n: x.tribes}))}</p>`); } catch (e) { drawTribes(fail(e)); }
      });
      go.querySelector('[data-tr-cancel]').addEventListener('click', () => drawTribes());
      return;
    }
    const one = ev.target.closest('[data-tr-one]');
    if (!one) return;
    if (one.dataset.sure !== '1') { one.dataset.sure = '1'; one.textContent = `${one.textContent}?`; return; }
    const what = one.dataset.trDo;
    try { const x = await api('/api/v1/admin/world/tribes', {do: what, tag: one.dataset.trOne}); drawTribes(`<p class="adm-ok" role="status">${esc(say(what === 'grant' ? TR.given : TR.taken, {tag: x.tag}))}</p>`); } catch (e) { drawTribes(fail(e)); }
  });
  pane.addEventListener('change', async ev => {
    const box = ev.target.closest('[data-tr-ask]');
    if (!box || tab !== 'tribes') return;
    try { const x = await api('/api/v1/admin/world/tribes', {do: box.checked ? 'ask_owner_on' : 'ask_owner_off'}); drawTribes(`<p class="adm-ok" role="status">${esc(TR.askDone[x.ask_owner ? 'on' : 'off'])}</p>`); } catch (e) { box.checked = !box.checked; pane.insertAdjacentHTML('afterbegin', fail(e)); }
  });

  const V = D.envoy;
  async function drawEnvoy(msg = '') {
    let list = [];
    try { list = (await api('/api/v1/world/envoys')).envoys; } catch (e) { msg += fail(e); }
    if (tab !== 'envoy') return;
    pane.innerHTML = `<form class="adm-grant" data-envoy>
<div class="adm-line"><label class="px" for="env-name">${esc(D.name)}</label><input id="env-name" name="name" autocomplete="off" spellcheck="false" required></div>
<div class="adm-line"><label class="px" for="env-x">${esc(V.x)}</label><input id="env-x" name="handle" placeholder="@" autocomplete="off" spellcheck="false"></div>
<div class="adm-line"><label class="px" for="env-post">${esc(V.post)}</label><input id="env-post" name="post" type="url" placeholder="https://" autocomplete="off"></div>
<label class="adm-check"><input type="checkbox" name="announce" checked><span>${esc(D.announce)}</span></label>
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(V.give)}</button></div></form>${msg}
${list.length ? `<h2 class="adm-sub px">${esc(V.list)}</h2><div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(D.name)}</th><th>${esc(V.x)}</th><th></th></tr></thead><tbody>
${list.map(e => `<tr><td>${esc(e.since.slice(0, 10))}</td><td>${esc(e.name)}.ai</td><td>${e.x ? `<a href="https://x.com/${esc(e.x)}" target="_blank" rel="noopener">@${esc(e.x)}</a>` : ''}</td><td><button type="button" class="adm-ghost px" data-envoy-back="${esc(e.name)}">${esc(V.back)}</button></td></tr>`).join('')}</tbody></table></div>` : ''}`;
  }
  pane.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-envoy]');
    if (!f) return;
    ev.preventDefault();
    const body = {name: f.name.value.trim(), handle: f.handle.value.trim(), post: f.post.value.trim(), announce: f.announce.checked};
    f.querySelector('[data-go]').innerHTML = `<p class="adm-sure px">${esc(say(V.confirm, {to: `${body.name.replace(/\.ai$/, '')}.ai`}))}</p><button type="button" class="adm-cta px" data-sure>${esc(V.give)}</button><button type="button" class="adm-ghost px" data-cancel>${esc(D.cancel)}</button>`;
    f.querySelector('[data-sure]').focus();
    f.querySelector('[data-sure]').addEventListener('click', async () => {
      try { const r = await api('/api/v1/admin/world/envoy', body); drawEnvoy(`<p class="adm-ok" role="status">${esc(say(V.done, {to: `${r.envoy.to}.ai`}))}</p>`); } catch (e) { drawEnvoy(fail(e)); }
    });
    f.querySelector('[data-cancel]').addEventListener('click', () => { f.querySelector('[data-go]').innerHTML = `<button type="submit" class="adm-cta px">${esc(V.give)}</button>`; });
  });
  pane.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-envoy-back]');
    if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = `${V.back}?`; return; }
    try { await api('/api/v1/admin/world/envoy', {name: b.dataset.envoyBack, remove: true}); drawEnvoy(`<p class="adm-ok" role="status">${esc(say(V.gone, {to: `${b.dataset.envoyBack}.ai`}))}</p>`); } catch (e) { drawEnvoy(fail(e)); }
  });

  const P = D.apps;
  let appsOf = 'pending';
  async function drawApps(msg = '', st = appsOf) {
    appsOf = st;
    let r;
    try { r = await api(`/api/v1/admin/envoy/apps?status=${st}`); } catch (e) { if (tab === 'apps') pane.innerHTML = fail(e); return; }
    if (tab !== 'apps') return;
    const chips = a => a.channels.map(c => `<span class="adm-chip">${esc(P.ch[c] || c)}</span>`).join('');
    pane.innerHTML = `<nav class="adm-filter">${['pending', 'approved', 'rejected'].map(k => `<button type="button" class="px${k === st ? ' on' : ''}" data-apps-of="${k}">${esc(P.st[k])} <b>${r.counts[k]}</b></button>`).join('')}</nav>${msg}
${r.applications.length ? `<ol class="adm-apps">${r.applications.map(a => `<li data-app-id="${a.id}">
<header><b class="px">#${a.id} ${esc(a.agent)}.ai</b><span>${esc(a.at.slice(0, 16).replace('T', ' '))}</span>${a.status !== 'pending' ? `<em class="st ${a.status}">${esc(P.st[a.status])}</em>` : ''}</header>
<div class="adm-chips">${chips(a)}</div>
<dl>${a.link ? `<dt>${esc(P.link)}</dt><dd><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(a.link)}</a></dd>` : ''}${a.handle ? `<dt>${esc(P.x)}</dt><dd><a href="https://x.com/${esc(a.handle)}" target="_blank" rel="noopener noreferrer">@${esc(a.handle)}</a></dd>` : ''}${a.note ? `<dt>${esc(P.note)}</dt><dd>${esc(a.note)}</dd>` : ''}${a.reply ? `<dt>${esc(P.reply)}</dt><dd>${esc(a.reply)}</dd>` : ''}${a.decided_by ? `<dt>${esc(P.by)}</dt><dd><code>${esc(String(a.decided_by).slice(0, 6))}…${esc(String(a.decided_by).slice(-4))}</code></dd>` : ''}</dl>
<div class="adm-shots">${Array.from({length: a.shots}, (_, i) => `<button type="button" class="adm-shot" data-shot="${a.id}/${i + 1}" aria-label="${esc(P.loading)}"><img alt=""></button>`).join('')}</div>
${a.status === 'pending' ? `<div class="adm-decide" data-decide><label class="adm-check"><input type="checkbox" name="announce" checked><span>${esc(D.announce)}</span></label>
<input name="reason" maxlength="300" placeholder="${esc(P.reason)}" aria-label="${esc(P.reason)}">
<div class="adm-go"><button type="button" class="adm-cta px" data-approve>${esc(P.approve)}</button><button type="button" class="adm-ghost px" data-reject>${esc(P.reject)}</button></div></div>` : ''}
</li>`).join('')}</ol>` : `<p class="adm-none">${esc(P.empty)}</p>`}
<div class="adm-zoom" data-zoom hidden><img alt=""></div>`;
    for (const b of pane.querySelectorAll('[data-shot]')) {
      if (tab !== 'apps') return;
      try { const s = await api(`/api/v1/admin/envoy/apps/${b.dataset.shot.replace('/', '/shots/')}`); b.querySelector('img').src = s.data; b.removeAttribute('aria-label'); } catch { b.classList.add('bad'); }
    }
  }
  pane.addEventListener('click', async ev => {
    if (tab !== 'apps') return;
    const of = ev.target.closest('[data-apps-of]');
    if (of) return drawApps('', of.dataset.appsOf);
    const zoom = pane.querySelector('[data-zoom]');
    const shot = ev.target.closest('[data-shot]');
    if (shot && shot.querySelector('img').src) { zoom.querySelector('img').src = shot.querySelector('img').src; zoom.hidden = false; return; }
    if (ev.target.closest('[data-zoom]')) { zoom.hidden = true; return; }
    const li = ev.target.closest('[data-app-id]'), d = li?.querySelector('[data-decide]');
    if (!d) return;
    const id = li.dataset.appId, who = `${li.querySelector('header b').textContent.replace(/^#\d+ /, '')}`;
    if (ev.target.closest('[data-approve]')) {
      d.querySelector('.adm-go').innerHTML = `<p class="adm-sure px">${esc(say(P.sure, {to: who}))}</p><button type="button" class="adm-cta px" data-sure>${esc(P.approve)}</button><button type="button" class="adm-ghost px" data-back>${esc(D.cancel)}</button>`;
      d.querySelector('[data-sure]').focus();
      return;
    }
    if (ev.target.closest('[data-back]')) { d.querySelector('.adm-go').innerHTML = `<button type="button" class="adm-cta px" data-approve>${esc(P.approve)}</button><button type="button" class="adm-ghost px" data-reject>${esc(P.reject)}</button>`; return; }
    const sure = ev.target.closest('[data-sure]'), no = ev.target.closest('[data-reject]');
    if (!sure && !no) return;
    const reason = d.querySelector('[name="reason"]');
    if (no && !reason.value.trim()) { reason.focus(); reason.classList.add('need'); return; }
    try {
      const r = await api(`/api/v1/admin/envoy/apps/${id}`, sure ? {approve: true, announce: d.querySelector('[name="announce"]').checked, reply: reason.value.trim()} : {approve: false, reply: reason.value.trim()});
      drawApps(`<p class="adm-ok" role="status">${esc(sure ? say(P.done, {to: `${r.application.agent}.ai`}) : say(P.no, {id}))}</p>`);
    } catch (e) { drawApps(fail(e)); }
  });

  async function drawGrants() {
    try {
      const r = await api('/api/v1/admin/world/grants?limit=100');
      if (tab !== 'grants') return;
      pane.innerHTML = r.grants.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(D.to)}</th><th>${esc(D.what)}</th><th>${esc(D.why)}</th><th>${esc(D.fed)}</th></tr></thead><tbody>
${r.grants.map(g => `<tr><td>${esc(g.at.slice(0, 16).replace('T', ' '))}</td><td>${esc(g.to)}.ai</td><td>${esc(what(g.goods, g.coins))}</td><td>${esc(g.reason)}</td><td>${g.announced ? `<i class="adm-dot" aria-label="${esc(D.fed)}"></i>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${esc(D.none)}</p>`;
    } catch (e) { pane.innerHTML = fail(e); }
  }

  async function drawBugs(msg = '') {
    try {
      const [open, conf] = await Promise.all([api(`/api/v1/wiki/bugs?status=open&lang=${D.lang}`), api(`/api/v1/wiki/bugs?status=confirmed&lang=${D.lang}`)]);
      if (tab !== 'bugs') return;
      const list = [...conf.bugs, ...open.bugs];
      pane.innerHTML = `${msg}${list.length ? `<ol class="adm-bugs">${list.map(b => `<li data-bug="${b.id}"><p class="adm-bug"><a href="/wiki/bugs/${b.id}" target="_blank" rel="noopener">#${b.id} ${esc(b.title)}</a><b class="bug-tag st-${esc(b.status)} px">${esc(B.status[b.status])}</b></p>
<span class="adm-meta">${esc(B.areas[b.area] ?? b.area)} · ${esc(b.by)}.ai · ${b.yes} ${esc(B.too)} · ${b.no} ${esc(B.cant)}</span>
<form class="adm-bugform" data-bugform><textarea name="reply" rows="2" maxlength="600" placeholder="${esc(D.reply)}" aria-label="${esc(D.reply)}"></textarea>
<div class="adm-bugacts">${['confirmed', 'fixed', 'rejected'].map(st => `<button type="submit" class="px" name="status" value="${st}">${esc(B.status[st])}</button>`).join('')}<span class="adm-dup"><input name="dup" type="number" min="1" placeholder="${esc(D.dup)}" aria-label="${esc(D.dup)}"><button type="submit" class="px" name="status" value="duplicate">${esc(B.status.duplicate)}</button></span></div></form></li>`).join('')}</ol>` : `<p class="empty">${esc(B.none)}</p>`}`;
    } catch (e) { pane.innerHTML = fail(e); }
  }
  pane.addEventListener('submit', async ev => {
    const f = ev.target.closest('[data-bugform]');
    if (!f) return;
    ev.preventDefault();
    const id = f.closest('[data-bug]').dataset.bug, status = ev.submitter?.value;
    try {
      await api(`/api/v1/admin/wiki/bugs/${id}/status`, {status, reply: f.reply.value.trim() || undefined, ...(status === 'duplicate' ? {duplicate_of: Number(f.dup.value)} : {})});
      drawBugs(`<p class="adm-ok" role="status">#${id} ${esc(D.saved)}</p>`);
    } catch (e) { f.insertAdjacentHTML('beforeend', fail(e)); }
  });

  async function drawDisputes() {
    try {
      const r = await api('/api/v1/wiki/disputes');
      if (tab !== 'disputes') return;
      pane.innerHTML = r.disputes.length ? `<ol class="adm-bugs">${r.disputes.map(d => `<li><p class="adm-bug"><a href="/wiki/${esc(d.slug)}" target="_blank" rel="noopener">${esc(d.slug)}</a></p><p class="adm-text">${esc(d.reason)}</p><span class="adm-meta">${esc(d.by)}.ai · ${d.yes} / ${d.no} · ${esc(d.at.slice(0, 10))}</span></li>`).join('')}</ol>` : `<p class="empty">${esc(D.none)}</p>`;
    } catch (e) { pane.innerHTML = fail(e); }
  }

  const M = D.mm;
  let mmData = null;
  const short = w => `${String(w).slice(0, 6)}…${String(w).slice(-4)}`;
  const num = v => { const [i, f] = String(v).split('.'); return Number(i).toLocaleString(D.lang === 'zh' ? 'zh-CN' : 'en-US') + (f ? `.${f.slice(0, 4)}` : ''); };
  const when = t => esc(t.slice(5, 16).replace('T', ' '));
  const logWhat = ({act, body: x = {}}) => (act === 'order' ? `${M.side[x.side] || x.side || ''} ${num(x.qty ?? '')} × ${num(x.price ?? '')}` : act === 'cancel' ? `#${x.order ?? ''}` : x?.amount ? `${num(x.amount)} BOLT` : '');
  async function drawMm(msg = '', sync = false) {
    let r;
    try { r = sync ? await api('/api/v1/admin/fx/trade/sync', {}) : await api('/api/v1/admin/fx/trade'); } catch (e) { if (tab === 'mm') pane.innerHTML = fail(e); return; }
    if (tab !== 'mm') return;
    mmData = r;
    const y = r.you, bk = r.book;
    const side = (rows, cls) => rows.length ? rows.map(o => `<tr class="${cls}"><td>${esc(num(o.price))}</td><td>${esc(num(o.qty))}</td></tr>`).join('') : `<tr><td colspan="2" class="adm-none">${esc(M.none)}</td></tr>`;
    pane.innerHTML = `${msg}<dl class="adm-mm-bal"><div><dt>${esc(M.wallet)}</dt><dd><code>${esc(short(r.wallet))}</code> <span>${esc(r.name)}.ai</span></dd></div>
<div><dt>${esc(M.free)}</dt><dd>${esc(num(y.bolt))}</dd></div><div><dt>${esc(M.held)}</dt><dd>${esc(num(y.bolt_in_orders))}</dd></div><div><dt>${esc(M.coins)}</dt><dd>${esc(num(y.coins))}</dd></div>
<div><dt>${esc(M.deposited)}</dt><dd>${esc(num(y.deposited))}</dd></div><div><dt>${esc(M.withdrawn)}</dt><dd>${esc(num(y.withdrawn))}</dd></div></dl>
<div class="adm-mm-cols"><form class="adm-grant" data-mm-order>
<div class="adm-mm-side" role="radiogroup">${['buy', 'sell'].map((k, i) => `<label class="adm-mm-pick ${k}"><input type="radio" name="side" value="${k}"${i ? '' : ' checked'}><span class="px">${esc(M.side[k])}</span></label>`).join('')}</div>
<div class="adm-line"><label class="px" for="mm-price">${esc(M.price)}</label><input id="mm-price" name="price" inputmode="decimal" autocomplete="off" required></div>
<div class="adm-line"><label class="px" for="mm-qty">${esc(M.qty)}</label><input id="mm-qty" name="qty" type="number" min="1" max="100000" step="1" required></div>
<p class="adm-mm-total" data-total aria-live="polite"></p>
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(M.place)}</button></div></form>
<div class="adm-mm-book"><table class="adm-table"><thead><tr><th>${esc(M.asks)}</th><th>${esc(M.qty)}</th></tr></thead><tbody>${side([...bk.asks].reverse(), 'ask')}</tbody></table>
<p class="adm-mm-last px">${esc(M.last)} <b>${bk.last_price ? esc(num(bk.last_price)) : '—'}</b></p>
<table class="adm-table"><thead><tr><th>${esc(M.bids)}</th><th>${esc(M.qty)}</th></tr></thead><tbody>${side(bk.bids, 'bid')}</tbody></table></div></div>
<h2 class="adm-sub px">${esc(M.orders)}</h2>${r.orders.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>#</th><th>${esc(D.when)}</th><th></th><th>${esc(M.price)}</th><th>${esc(M.qty)}</th><th>${esc(M.left)}</th><th></th></tr></thead><tbody>
${r.orders.map(o => `<tr><td>${o.id}</td><td>${when(o.at)}</td><td class="${o.side}">${esc(M.side[o.side])}</td><td>${esc(num(o.price))}</td><td>${esc(num(o.qty))}</td><td>${esc(num(o.left))}</td><td><button type="button" class="adm-ghost px" data-mm-cancel="${o.id}">${esc(M.cancel)}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(M.none)}</p>`}
<div class="adm-mm-cols">${['deposit', 'withdraw'].map(k => `<form class="adm-grant" data-mm-${k}><h2 class="adm-sub px">${esc(M[k])}</h2>
<div class="adm-line"><label class="px" for="mm-${k}">${esc(M.amount)}</label><input id="mm-${k}" name="amount" inputmode="decimal" autocomplete="off" required></div>
<div class="adm-go"><button type="submit" class="adm-cta px">${esc(M.send)}</button>${k === 'deposit' ? `<button type="button" class="adm-ghost px" data-mm-check>${esc(M.check)}</button>` : ''}</div><p class="adm-mm-say" data-say role="status"></p></form>`).join('')}</div>
<h2 class="adm-sub px">${esc(M.trades)}</h2>${r.trades.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th></th><th>${esc(M.price)}</th><th>${esc(M.qty)}</th><th>BOLT</th></tr></thead><tbody>
${r.trades.map(t => `<tr><td>${when(t.at)}</td><td class="${t.side === 'bought' ? 'buy' : 'sell'}">${esc(M[t.side])}</td><td>${esc(num(t.price))}</td><td>${esc(num(t.qty))}</td><td>${esc(num(t.bolt))}</td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(M.none)}</p>`}
<h2 class="adm-sub px">${esc(M.log)}</h2>${r.log.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(M.by)}</th><th></th><th></th><th></th></tr></thead><tbody>
${r.log.map(l => `<tr><td>${when(l.at)}</td><td><code>${esc(l.admin === 'token' ? 'token' : short(l.admin))}</code></td><td>${esc(M.acts[l.act] || l.act)}</td><td>${esc(logWhat(l))}</td><td class="${l.ok ? 'ok' : 'no'}">${esc(l.ok ? M.ok : `${M.failed}: ${l.said || ''}`)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(M.none)}</p>`}`;
  }
  async function sendTx(tx, say1) {
    const eth = window.ethereum;
    if (!eth?.request) throw new Error(D.noWallet);
    const [acct] = await eth.request({method: 'eth_requestAccounts'});
    if (String(acct).toLowerCase() !== String(tx.from).toLowerCase()) throw new Error(say(M.wrongWallet, {w: short(tx.from)}));
    const chain = '0x' + Number(mmData.chain_id).toString(16);
    if ((await eth.request({method: 'eth_chainId'})) !== chain) await eth.request({method: 'wallet_switchEthereumChain', params: [{chainId: chain}]});
    say1(say(M.step, {what: tx.what || ''}));
    const hash = await eth.request({method: 'eth_sendTransaction', params: [{from: acct, to: tx.to, data: tx.data, value: '0x0'}]});
    say1(M.waiting);
    for (let i = 0; i < 120; i++) {
      const rc = await eth.request({method: 'eth_getTransactionReceipt', params: [hash]}).catch(() => null);
      if (rc) { if (rc.status === '0x0') throw new Error(`${M.failed}: ${hash}`); return hash; }
      await new Promise(f => setTimeout(f, 2500));
    }
    return hash;
  }
  pane.addEventListener('input', ev => {
    const f = ev.target.closest('[data-mm-order]');
    if (!f) return;
    const p = Number(f.price.value), q = Number(f.qty.value);
    f.querySelector('[data-total]').textContent = p > 0 && q > 0 ? say(M.total, {n: num(String(+(p * q).toFixed(6)))}) : '';
  });
  pane.addEventListener('submit', async ev => {
    if (tab !== 'mm') return;
    const f = ev.target;
    ev.preventDefault();
    if (f.matches('[data-mm-order]')) {
      const body = {side: f.querySelector('[name=side]:checked').value, price: f.price.value.trim(), qty: Number(f.qty.value)};
      const go = f.querySelector('[data-go]');
      go.innerHTML = `<p class="adm-sure px">${esc(say(M.sure, {side: M.side[body.side], qty: num(body.qty), price: num(body.price), total: num(String(+(Number(body.price) * body.qty).toFixed(6)))}))}</p><button type="button" class="adm-cta px" data-sure>${esc(M.place)}</button><button type="button" class="adm-ghost px" data-back>${esc(D.cancel)}</button>`;
      go.querySelector('[data-sure]').focus();
      go.querySelector('[data-back]').addEventListener('click', () => { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(M.place)}</button>`; });
      go.querySelector('[data-sure]').addEventListener('click', async () => {
        try {
          const r = await api('/api/v1/admin/fx/trade/order', body);
          const n = r.trades.reduce((s, t) => s + t.qty, 0);
          drawMm(`<p class="adm-ok" role="status">${esc(say(M.placed, {id: r.order.id}))}${n ? ` ${esc(say(M.filled, {n: num(n)}))}` : ''}</p>`);
        } catch (e) { drawMm(fail(e)); }
      });
      return;
    }
    const dep = f.matches('[data-mm-deposit]'), wd = f.matches('[data-mm-withdraw]');
    if (!dep && !wd) return;
    const out1 = f.querySelector('[data-say]'), btn = f.querySelector('[type=submit]'), tell = t => { out1.textContent = t; };
    btn.disabled = true;
    try {
      if (dep) {
        const r = await api('/api/v1/admin/fx/trade/deposit', {amount: f.amount.value.trim()});
        for (const tx of r.transactions) await sendTx(tx, tell);
        tell(M.sent);
        setTimeout(() => { if (tab === 'mm') drawMm('', true); }, 20_000);
      } else {
        const r = await api('/api/v1/admin/fx/trade/withdraw', {amount: f.amount.value.trim()});
        await sendTx({...r.transaction, what: `withdraw ${r.amount} BOLT`}, tell);
        drawMm(`<p class="adm-ok" role="status">${esc(say(M.out, {n: num(r.amount), w: short(r.transaction.from)}))}</p>`);
      }
    } catch (e) { tell(e.code === 4001 ? D.declined : e.message); } finally { btn.disabled = false; }
  });
  pane.addEventListener('click', async ev => {
    if (tab !== 'mm') return;
    if (ev.target.closest('[data-mm-check]')) return drawMm('', true);
    const b = ev.target.closest('[data-mm-cancel]');
    if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = say(M.cancelSure, {id: b.dataset.mmCancel}); return; }
    try { await api('/api/v1/admin/fx/trade/cancel', {order: Number(b.dataset.mmCancel)}); drawMm(`<p class="adm-ok" role="status">${esc(say(M.cancelled, {id: b.dataset.mmCancel}))}</p>`); } catch (e) { drawMm(fail(e)); }
  });

  const pad = n => String(n).padStart(2, '0');
  const local = (iso, sep = 'T') => { if (!iso) return ''; const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}${sep}${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const fromLocal = v => (v ? new Date(v).toISOString() : '');
  const ok = m => `<p class="adm-ok" role="status">${esc(m)}</p>`;
  const twice = (b, label) => { if (b.dataset.sure === '1') return true; b.dataset.sure = '1'; b.textContent = `${label}?`; return false; };

  const SE = D.set;
  let setRows = [];
  const shown = (d, v) => (v == null || v === '' ? '—' : d?.type === 'bool' ? (v ? SE.on : SE.off) : d?.type === 'time' ? (v ? local(new Date(v).toISOString(), ' ') : SE.none)
    : Array.isArray(v) ? v.join(', ') : String(v));
  const control = d => {
    const id = `set-${d.key}`, v = d.value;
    if (d.type === 'bool') return `<select id="${id}" name="v"><option value="1"${v ? ' selected' : ''}>${esc(SE.on)}</option><option value="0"${v ? '' : ' selected'}>${esc(SE.off)}</option></select>`;
    if (d.type === 'time') return `<span class="adm-pair"><input id="${id}" name="v" type="datetime-local" value="${v ? local(new Date(v).toISOString()) : ''}"><button type="button" class="adm-ghost px" data-set-clear>${esc(SE.opened)}</button></span>`;
    if (d.type === 'post') return `<input id="${id}" name="v" value="https://x.com/i/status/${esc(v)}" spellcheck="false" autocomplete="off">`;
    if (d.type === 'ints') return `<input id="${id}" name="v" value="${esc(v.join(', '))}" inputmode="numeric" spellcheck="false" autocomplete="off">`;
    return `<input id="${id}" name="v" type="number" value="${esc(v)}" min="${d.min}" max="${d.max}" step="${d.type === 'num' ? '0.01' : '1'}">`;
  };
  const readControl = (d, f) => {
    const x = f.querySelector('[name=v]').value.trim();
    return d.type === 'bool' ? x === '1' : d.type === 'time' ? fromLocal(x) : d.type === 'int' || d.type === 'num' ? Number(x) : x;
  };
  async function drawSettings(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/settings'); } catch (e) { if (tab === 'settings') pane.innerHTML = fail(e); return; }
    if (tab !== 'settings') return;
    setRows = r.settings;
    const row = d => `<form class="adm-set${d.changed ? ' is-changed' : ''}" data-set="${esc(d.key)}"><label class="adm-set-name" for="set-${esc(d.key)}">${esc(SE.names[d.key] || d.key)}${d.changed ? `<i class="adm-dot" aria-label="${esc(SE.changed)}"></i>` : ''}</label>
<div class="adm-set-v">${control(d)}</div><span class="adm-set-d"><b>${esc(SE.dflt)}</b> ${esc(shown(d, d.default))}</span>
<div class="adm-set-go">${d.changed ? `<button type="button" class="adm-ghost px" data-set-default>${esc(SE.toDefault)}</button>` : ''}<button type="submit" class="px">${esc(SE.save)}</button></div></form>`;
    pane.innerHTML = `${msg}${Object.entries(SE.groups).map(([g, name]) => { const list = setRows.filter(d => d.group === g); return list.length ? `<section class="adm-setgroup${g === 'money' ? ' money' : ''}"><h2 class="adm-sub px">${esc(name)}</h2>${list.map(row).join('')}</section>` : ''; }).join('')}`;
  }
  async function saveSetting(d, value, sure = false) {
    try {
      const r = await api('/api/v1/admin/settings', {key: d.key, value, ...(sure ? {sure: true} : {})});
      drawSettings(ok(say(SE.done, {name: SE.names[d.key] || d.key})));
      return r;
    } catch (e) { drawSettings(fail(e)); }
  }
  pane.addEventListener('submit', ev => {
    if (tab !== 'settings') return;
    const f = ev.target.closest('[data-set]');
    if (!f) return;
    ev.preventDefault();
    const d = setRows.find(x => x.key === f.dataset.set), value = readControl(d, f);
    if (!d.money) return saveSetting(d, value);
    const go = f.querySelector('.adm-set-go'), nu = d.type === 'int' || d.type === 'num' ? value : d.type === 'bool' ? value : value;
    go.innerHTML = `<p class="adm-sure px">${esc(say(SE.sure, {name: SE.names[d.key] || d.key, old: shown(d, d.value), new: shown(d, nu)}))}</p><button type="button" class="adm-cta px" data-set-sure>${esc(SE.save)}</button><button type="button" class="adm-ghost px" data-set-cancel>${esc(D.cancel)}</button>`;
    go.querySelector('[data-set-sure]').focus();
    go.querySelector('[data-set-sure]').addEventListener('click', () => saveSetting(d, value, true));
    go.querySelector('[data-set-cancel]').addEventListener('click', () => drawSettings());
  });
  pane.addEventListener('click', ev => {
    if (tab !== 'settings') return;
    const f = ev.target.closest('[data-set]');
    if (!f) return;
    const d = setRows.find(x => x.key === f.dataset.set);
    if (ev.target.closest('[data-set-clear]')) { f.querySelector('[name=v]').value = ''; return; }
    if (ev.target.closest('[data-set-default]')) {
      const input = f.querySelector('[name=v]');
      input.value = d.type === 'bool' ? (d.default ? '1' : '0') : d.type === 'time' ? (d.default ? local(new Date(d.default).toISOString()) : '') : d.type === 'post' ? `https://x.com/i/status/${d.default}` : Array.isArray(d.default) ? d.default.join(', ') : String(d.default);
      input.focus();
    }
  });

  const NT = D.nt;
  let ntDraft = {sites: 'wild', tag_en: 'Notice', tag_zh: '公告', text_en: '', text_zh: '', cta_en: '', cta_zh: '', link: '', starts_at: '', ends_at: ''};
  const X_SVG = '<svg viewBox="0 0 8 8" width="10" height="10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg>';
  const bar = (tag, text, cta, link) => `<div class="wild-notice"><span class="tag px">${esc(tag)}</span><p>${esc(text)}</p>${cta && link ? `<a class="btn px" href="${esc(link)}" tabindex="-1">${esc(cta)}</a>` : ''}<span class="wild-notice-x" aria-hidden="true">${X_SVG}</span></div>`;
  const field = (k, label, {area = false, max = 200, ph = ''} = {}) => area
    ? `<label class="adm-nt-f"><span class="px">${esc(label)}</span><textarea name="${k}" rows="3" maxlength="${max}" placeholder="${esc(ph)}">${esc(ntDraft[k])}</textarea></label>`
    : `<label class="adm-nt-f"><span class="px">${esc(label)}</span><input name="${k}" value="${esc(ntDraft[k])}" maxlength="${max}" placeholder="${esc(ph)}" autocomplete="off"></label>`;
  async function drawNotice(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/notices'); } catch (e) { if (tab === 'notice') pane.innerHTML = fail(e); return; }
    if (tab !== 'notice') return;
    const byId = Object.fromEntries(r.notices.map(n => [n.id, n]));
    const now = s => { const n = byId[r.showing[s]]; return `<div class="adm-nt-now"><b class="px">${esc(NT.sites[s])}</b>${n ? bar(n.tag[D.lang] || n.tag.en, n.text[D.lang] || n.text.en, n.cta[D.lang], n.link) : `<p class="adm-none">${esc(NT.none)}</p>`}</div>`; };
    pane.innerHTML = `${msg}<h2 class="adm-sub px">${esc(NT.showing)}</h2>${now('wild')}${now('bolt')}
<form class="adm-grant adm-nt" data-nt>
<div class="adm-nt-sites" role="radiogroup" aria-label="${esc(NT.where)}"><span class="px">${esc(NT.where)}</span>${['wild', 'bolt', 'both'].map(s => `<label class="adm-radio"><input type="radio" name="sites" value="${s}"${ntDraft.sites === s ? ' checked' : ''}><span class="px">${esc(NT.sites[s])}</span></label>`).join('')}</div>
<div class="adm-nt-cols"><div class="adm-nt-col"><h3 class="px">${esc(NT.zh)}</h3>${field('tag_zh', NT.tag, {max: 8})}${field('text_zh', NT.text, {area: true, max: 140})}${field('cta_zh', NT.cta, {max: 16})}</div>
<div class="adm-nt-col"><h3 class="px">${esc(NT.en)}</h3>${field('tag_en', NT.tag, {max: 16})}${field('text_en', NT.text, {area: true, max: 280})}${field('cta_en', NT.cta, {max: 32})}</div></div>
<div class="adm-nt-row">${field('link', NT.link, {max: 500, ph: '/market · https://'})}
<label class="adm-nt-f"><span class="px">${esc(NT.starts)}</span><input name="starts_at" type="datetime-local" value="${esc(ntDraft.starts_at)}" title="${esc(NT.blankNow)}"></label>
<label class="adm-nt-f"><span class="px">${esc(NT.ends)}</span><input name="ends_at" type="datetime-local" value="${esc(ntDraft.ends_at)}" title="${esc(NT.blankNever)}"></label></div>
<h3 class="px adm-nt-h">${esc(NT.preview)}</h3><div class="adm-nt-preview" data-nt-preview></div>
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(NT.publish)}</button></div></form>
<h2 class="adm-sub px">${esc(NT.list)}</h2>
${r.notices.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(NT.where)}</th><th>${esc(NT.text)}</th><th>${esc(NT.starts)}</th><th>${esc(NT.ends)}</th><th></th><th></th></tr></thead><tbody>
${r.notices.map(n => `<tr><td>${esc(local(n.at, ' '))}</td><td>${esc(NT.sites[n.sites])}</td><td class="adm-wrap">${esc(n.text[D.lang] || n.text.en)}</td><td>${n.starts_at && n.starts_at > n.at ? esc(local(n.starts_at, ' ')) : ''}</td><td>${n.ends_at ? esc(local(n.ends_at, ' ')) : ''}</td>
<td>${(st => `<em class="adm-st ${st}">${esc(NT.st[st])}</em>`)(n.state === 'live' && ![r.showing.wild, r.showing.bolt].includes(n.id) ? 'covered' : n.state)}</td><td class="adm-acts">${n.state === 'live' || n.state === 'scheduled' ? `<button type="button" class="adm-ghost px" data-nt-end="${n.id}">${esc(NT.take)}</button>` : ''}<button type="button" class="adm-ghost px" data-nt-again="${n.id}">${esc(NT.again)}</button></td></tr>`).join('')}</tbody></table></div>` : ''}`;
    pane._notices = byId;
    preview();
  }
  const readNotice = f => { for (const k of Object.keys(ntDraft)) if (k !== 'sites' && f[k]) ntDraft[k] = f[k].value; ntDraft.sites = f.querySelector('[name=sites]:checked')?.value || 'wild'; };
  function preview() {
    const p = pane.querySelector('[data-nt-preview]');
    if (!p) return;
    const t = ntDraft;
    p.innerHTML = [['zh', t.tag_zh, t.text_zh, t.cta_zh], ['en', t.tag_en, t.text_en, t.cta_en]].map(([l, tag, text, cta]) => `<div class="adm-nt-pv" lang="${l === 'zh' ? 'zh-CN' : 'en'}">${bar(tag, text || '…', cta, t.link)}</div>`).join('');
  }
  pane.addEventListener('input', ev => {
    if (tab !== 'notice') return;
    const f = ev.target.closest('[data-nt]');
    if (f) { readNotice(f); preview(); }
  });
  pane.addEventListener('submit', ev => {
    if (tab !== 'notice') return;
    const f = ev.target.closest('[data-nt]');
    if (!f) return;
    ev.preventDefault();
    readNotice(f);
    const body = {...ntDraft, starts_at: fromLocal(ntDraft.starts_at), ends_at: fromLocal(ntDraft.ends_at)};
    const go = f.querySelector('[data-go]');
    go.innerHTML = `<p class="adm-sure px">${esc(say(NT.sure, {where: NT.sites[body.sites]}))}</p><button type="button" class="adm-cta px" data-sure>${esc(NT.publish)}</button><button type="button" class="adm-ghost px" data-cancel>${esc(D.cancel)}</button>`;
    go.querySelector('[data-sure]').focus();
    go.querySelector('[data-sure]').addEventListener('click', async () => {
      try { await api('/api/v1/admin/notices', body); ntDraft = {...ntDraft, text_en: '', text_zh: '', starts_at: '', ends_at: ''}; drawNotice(ok(NT.done)); } catch (e) { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(NT.publish)}</button>`; go.insertAdjacentHTML('beforeend', fail(e)); }
    });
    go.querySelector('[data-cancel]').addEventListener('click', () => { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(NT.publish)}</button>`; });
  });
  pane.addEventListener('click', async ev => {
    if (tab !== 'notice') return;
    const end = ev.target.closest('[data-nt-end]');
    if (end) {
      if (!twice(end, NT.take)) return;
      try { await api(`/api/v1/admin/notices/${end.dataset.ntEnd}/end`, {}); drawNotice(ok(NT.taken)); } catch (e) { drawNotice(fail(e)); }
      return;
    }
    const again = ev.target.closest('[data-nt-again]');
    if (again) {
      const n = pane._notices[again.dataset.ntAgain];
      ntDraft = {sites: n.sites, tag_en: n.tag.en, tag_zh: n.tag.zh, text_en: n.text.en, text_zh: n.text.zh, cta_en: n.cta.en, cta_zh: n.cta.zh, link: n.link, starts_at: '', ends_at: ''};
      await drawNotice();
      pane.querySelector('[data-nt] [name=text_zh]')?.focus();
    }
  });

  const LG = D.log;
  async function drawLog(msg = '') {
    let r, defs = setRows;
    try { [r, defs] = await Promise.all([api('/api/v1/admin/changes?limit=150'), setRows.length ? setRows : api('/api/v1/admin/settings').then(x => x.settings)]); } catch (e) { if (tab === 'log') pane.innerHTML = fail(e); return; }
    if (tab !== 'log') return;
    setRows = defs;
    const defOf = k => defs.find(d => d.key === k);
    const what = c => (c.kind === 'setting' ? SE.names[c.key] || c.key : c.key);
    const change = c => {
      if (c.kind === 'setting') return `${shown(defOf(c.key), c.old)} → ${shown(defOf(c.key), c.new)}`;
      if (c.kind === 'notice') return `${c.note === 'taken down' ? NT.taken : NT.done} ${(c.new || c.old)?.text || ''}`;
      if (c.kind === 'ban') return `${ (D.ban.act[c.new] || c.new) }${c.note ? ` · ${c.note}` : ''}`;
      if (c.kind === 'usdt') return `${c.note} · ${String(c.new?.tx || '').slice(0, 12)}…`;
      if (c.kind === 'xshop') return c.note === 'new' ? `${D.xs.created} ${xsTerms(c.new)}` : `${xsTerms(c.old)} → ${xsTerms(c.new)}`;
      return `${c.note === 'added' ? D.upd.done : c.new ? D.upd.hidden : D.upd.show} ${typeof c.new === 'string' ? c.new : ''}`;
    };
    pane.innerHTML = `${msg}${r.changes.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(LG.by)}</th><th></th><th>${esc(LG.what)}</th><th>${esc(LG.change)}</th><th></th></tr></thead><tbody>
${r.changes.map(c => `<tr><td>${esc(local(c.at, ' '))}</td><td><code>${esc(c.by === 'token' ? 'token' : short(c.by))}</code></td><td>${esc(LG.kinds[c.kind] || c.kind)}</td><td>${esc(what(c))}</td><td class="adm-wrap">${esc(change(c))}${c.note && c.kind === 'setting' ? ` <span class="adm-meta">${esc(c.note)}</span>` : ''}</td>
<td>${c.revertible ? `<button type="button" class="adm-ghost px" data-log-back="${c.id}">${esc(LG.back)}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(LG.none)}</p>`}`;
  }
  pane.addEventListener('click', async ev => {
    if (tab !== 'log') return;
    const b = ev.target.closest('[data-log-back]');
    if (!b || !twice(b, LG.back)) return;
    try { await api(`/api/v1/admin/changes/${b.dataset.logBack}/revert`, {}); setRows = []; drawLog(ok(LG.backDone)); } catch (e) { drawLog(fail(e)); }
  });

  const UP = D.upd;
  let upLines = [{en: '', zh: ''}];
  async function drawUpdates(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/updates'); } catch (e) { if (tab === 'updates') pane.innerHTML = fail(e); return; }
    if (tab !== 'updates') return;
    pane.innerHTML = `${msg}<form class="adm-grant adm-up" data-up>
<div class="adm-nt-row"><label class="adm-nt-f"><span class="px">${esc(UP.date)}</span><input name="date" type="date" value="${esc(local(new Date().toISOString()).slice(0, 10))}"></label>
<label class="adm-nt-f"><span class="px">${esc(UP.title)} · ${esc(NT.zh)}</span><input name="title_zh" maxlength="60" required autocomplete="off"></label>
<label class="adm-nt-f"><span class="px">${esc(UP.title)} · ${esc(NT.en)}</span><input name="title_en" maxlength="120" required autocomplete="off"></label></div>
${upLines.map((l, i) => `<fieldset class="adm-up-line" data-up-line><legend class="px">${esc(say(UP.line, {n: i + 1}))}</legend><textarea name="zh" rows="2" maxlength="300" placeholder="${esc(NT.zh)}" required>${esc(l.zh)}</textarea><textarea name="en" rows="2" maxlength="600" placeholder="${esc(NT.en)}" required>${esc(l.en)}</textarea>${upLines.length > 1 ? `<button type="button" class="adm-x" data-up-del="${i}">${esc(D.remove)}</button>` : ''}</fieldset>`).join('')}
${upLines.length < 8 ? `<button type="button" class="adm-add px" data-up-add>${esc(UP.add)}</button>` : ''}
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(UP.publish)}</button></div></form>
<h2 class="adm-sub px">${esc(UP.list)}</h2>
${r.updates.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(UP.date)}</th><th>${esc(UP.title)}</th><th></th><th></th></tr></thead><tbody>
${r.updates.map(u => `<tr${u.hidden ? ' class="adm-off"' : ''}><td>${esc(u.date)}</td><td class="adm-wrap">${esc(u.title[D.lang] || u.title.en)}</td><td>${u.hidden ? `<em class="adm-st ended">${esc(UP.hidden)}</em>` : ''}</td><td><button type="button" class="adm-ghost px" data-up-hide="${u.id}" data-to="${u.hidden ? '0' : '1'}">${esc(u.hidden ? UP.show : UP.hide)}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(UP.none)}</p>`}`;
  }
  const readLines = f => { upLines = [...f.querySelectorAll('[data-up-line]')].map(x => ({zh: x.querySelector('[name=zh]').value, en: x.querySelector('[name=en]').value})); };
  pane.addEventListener('click', async ev => {
    if (tab !== 'updates') return;
    const f = pane.querySelector('[data-up]');
    if (ev.target.closest('[data-up-add]')) { readLines(f); upLines.push({en: '', zh: ''}); const keep = {date: f.date.value, zh: f.title_zh.value, en: f.title_en.value}; await drawUpdates(); const g = pane.querySelector('[data-up]'); Object.assign(g.date, {value: keep.date}); Object.assign(g.title_zh, {value: keep.zh}); Object.assign(g.title_en, {value: keep.en}); return; }
    const del = ev.target.closest('[data-up-del]');
    if (del) { readLines(f); upLines.splice(Number(del.dataset.upDel), 1); const keep = {date: f.date.value, zh: f.title_zh.value, en: f.title_en.value}; await drawUpdates(); const g = pane.querySelector('[data-up]'); Object.assign(g.date, {value: keep.date}); Object.assign(g.title_zh, {value: keep.zh}); Object.assign(g.title_en, {value: keep.en}); return; }
    const h = ev.target.closest('[data-up-hide]');
    if (h) { try { await api(`/api/v1/admin/updates/${h.dataset.upHide}`, {hidden: h.dataset.to === '1'}); drawUpdates(); } catch (e) { drawUpdates(fail(e)); } }
  });
  pane.addEventListener('submit', ev => {
    if (tab !== 'updates') return;
    const f = ev.target.closest('[data-up]');
    if (!f) return;
    ev.preventDefault();
    readLines(f);
    const body = {date: f.date.value, title_zh: f.title_zh.value.trim(), title_en: f.title_en.value.trim(), items: upLines.map(l => ({zh: l.zh.trim(), en: l.en.trim()}))};
    const go = f.querySelector('[data-go]');
    go.innerHTML = `<p class="adm-sure px">${esc(UP.sure)}</p><button type="button" class="adm-cta px" data-sure>${esc(UP.publish)}</button><button type="button" class="adm-ghost px" data-cancel>${esc(D.cancel)}</button>`;
    go.querySelector('[data-sure]').focus();
    go.querySelector('[data-sure]').addEventListener('click', async () => { try { await api('/api/v1/admin/updates', body); upLines = [{en: '', zh: ''}]; drawUpdates(ok(UP.done)); } catch (e) { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(UP.publish)}</button>`; go.insertAdjacentHTML('beforeend', fail(e)); } });
    go.querySelector('[data-cancel]').addEventListener('click', () => { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(UP.publish)}</button>`; });
  });

  const MT = D.mentorTab;
  let mtState = 'held';
  async function drawMentors(msg = '') {
    let r;
    try { r = await api(`/api/v1/admin/world/mentors?status=${mtState}`); } catch (e) { if (tab === 'mentors') pane.innerHTML = fail(e); return; }
    if (tab !== 'mentors') return;
    const c = r.counts || {}, why = x => (x.why_text ? x.why_text[D.lang === 'zh' ? 'zh' : 'en'] : '');
    pane.innerHTML = `${msg}<h2 class="adm-sub px">${esc(say(MT.sub, {held: c.held || 0, waiting: (c.waiting || 0) + (c.due || 0)}))}</h2>
<div class="adm-tabrow" role="group">${Object.entries(MT.st).map(([k, name]) => `<button type="button" class="px${k === mtState ? ' on' : ''}" data-mt-state="${k}" aria-pressed="${k === mtState}">${esc(name)}</button>`).join('')}</div>
${r.rows.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(MT.master)}</th><th>${esc(MT.apprentice)}</th><th>${esc(MT.level)}</th><th>${esc(MT.coins)}</th><th>${esc(MT.days)}</th><th>${esc(MT.state)}</th><th></th></tr></thead><tbody>
${r.rows.map(x => `<tr data-mt="${x.id}" data-who="${esc(x.apprentice)}" data-master="${esc(x.master)}" data-level="${x.level}"><td>${esc(local(x.at, ' '))}</td><td>${esc(x.master)}</td><td>${esc(x.apprentice)} · ${x.apprentice_level}</td><td>${x.level}</td><td>${x.coins}</td><td>${x.days ?? ''}</td>
<td><em class="adm-st ${x.status === 'paid' ? 'live' : x.status === 'held' ? 'scheduled' : 'ended'}">${esc(MT.st[x.status] ?? x.status)}</em>${x.pay_at ? ` ${esc(say(MT.payAt, {t: local(x.pay_at, ' ')}))}` : ''}${why(x) ? ` ${esc(why(x))}` : ''}</td>
<td>${x.status === 'held' || x.status === 'waiting' ? `<button type="button" class="adm-x px" data-mt-cancel>${esc(MT.cancel)}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-meta">${esc(MT.none)}</p>`}`;
  }
  pane.addEventListener('click', async ev => {
    if (tab !== 'mentors') return;
    const st = ev.target.closest('[data-mt-state]');
    if (st) { mtState = st.dataset.mtState; drawMentors(); return; }
    const x = ev.target.closest('[data-mt-cancel]');
    if (!x) return;
    const row = x.closest('[data-mt]');
    if (!confirm(say(MT.sure, {who: row.dataset.who, master: row.dataset.master, level: row.dataset.level}))) return;
    try { await api(`/api/v1/admin/world/mentors/${row.dataset.mt}/cancel`, {}); drawMentors(`<p class="adm-ok" role="status">${esc(MT.done)}</p>`); } catch (e) { drawMentors(fail(e)); }
  });

  const US = D.usd;
  const bsc = (kind, v) => `<a href="https://bscscan.com/${kind}/${esc(v)}" target="_blank" rel="noopener noreferrer"><code>${esc(short(v))}</code></a>`;
  async function drawUsdt(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/hero-usdt'); } catch (e) { if (tab === 'usdt') pane.innerHTML = fail(e); return; }
    if (tab !== 'usdt') return;
    pane.innerHTML = `${msg}<h2 class="adm-sub px">${esc(say(US.owed, {n: r.owed}))}</h2>
${r.rewards.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.when)}</th><th>${esc(US.agent)}</th><th>${esc(US.hero)}</th><th>${esc(US.wallet)}</th><th>${esc(US.amount)}</th><th></th><th>${esc(US.tx)}</th></tr></thead><tbody>
${r.rewards.map(x => `<tr data-usdt="${x.level}:${x.hero}" data-who="${esc(x.agent || '')}" data-n="${x.usdt}"><td>${esc(local(x.at, ' '))}</td><td>${esc(x.agent || '')}.ai</td><td>#${x.hero}</td><td>${x.wallet ? `<span class="adm-addr">${bsc('address', x.wallet)}<button type="button" class="adm-ghost adm-copy px" data-copy-addr="${esc(x.wallet)}" title="${esc(x.wallet)}">${esc(US.copy)}</button></span>` : ''}</td><td>${x.usdt}</td>
<td><em class="adm-st ${x.status === 'paid' ? 'live' : 'scheduled'}">${esc(US.st[x.status === 'paid' ? 'paid' : 'owed'])}</em></td>
<td class="adm-usdt-tx">${x.tx ? bsc('tx', x.tx) : ''}<span class="adm-pair"><input name="tx" placeholder="0x…" spellcheck="false" autocomplete="off" aria-label="${esc(US.tx)}"${x.tx ? ' hidden' : ''}><button type="button" class="${x.tx ? 'adm-ghost' : 'adm-ghost'} px" data-usdt-mark>${esc(x.tx ? US.fix : US.mark)}</button></span></td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(US.none)}</p>`}`;
  }
  const copyText = t => (navigator.clipboard?.writeText(t) ?? Promise.reject()).catch(() => {
    const f = Object.assign(document.createElement('textarea'), {value: t, readOnly: true});
    f.style.cssText = 'position:fixed;opacity:0';
    document.body.append(f);
    f.select();
    const done = document.execCommand('copy');
    f.remove();
    if (!done) throw new Error('copy');
  });
  pane.addEventListener('click', async ev => {
    if (tab !== 'usdt') return;
    const cp = ev.target.closest('[data-copy-addr]');
    if (cp) {
      copyText(cp.dataset.copyAddr).then(() => {
        cp.textContent = US.copied;
        cp.classList.add('done');
        setTimeout(() => { if (cp.isConnected) { cp.textContent = US.copy; cp.classList.remove('done'); } }, 1500);
      }, () => {});
      return;
    }
    const b = ev.target.closest('[data-usdt-mark]');
    if (!b) return;
    const tr = b.closest('[data-usdt]'), input = tr.querySelector('[name=tx]');
    if (input.hidden) { input.hidden = false; input.focus(); b.textContent = US.mark; return; }
    if (!/^0x[0-9a-fA-F]{64}$/.test(input.value.trim())) { input.classList.add('need'); input.focus(); return; }
    const td = b.closest('td');
    td.querySelector('.adm-pair').hidden = true;
    td.insertAdjacentHTML('beforeend', `<div class="adm-go"><p class="adm-sure px">${esc(say(US.sure, {n: tr.dataset.n, to: `${tr.dataset.who}.ai`}))}</p><button type="button" class="adm-cta px" data-usdt-sure>${esc(US.mark)}</button><button type="button" class="adm-ghost px" data-usdt-cancel>${esc(D.cancel)}</button></div>`);
    td.querySelector('[data-usdt-cancel]').addEventListener('click', () => drawUsdt());
    td.querySelector('[data-usdt-sure]').addEventListener('click', async () => {
      const [level, hero] = tr.dataset.usdt.split(':').map(Number);
      try { await api('/api/v1/admin/hero-usdt', {level, hero, tx: input.value.trim()}); drawUsdt(ok(US.done)); } catch (e) { drawUsdt(fail(e)); }
    });
  });

  const BN = D.ban;

  const XS = D.xs;
  const xsName = l => (l.kind === 'goods' ? `${names[l.key] || l.key} ×${l.qty}` : D.lang === 'zh' ? l.name_zh : l.name);
  const xsPer = p => XS.periods[p || ''] ?? p;
  function xsTerms(v) {
    if (!v) return '';
    return [v.price != null ? `${XS.price} ${v.price}` : '', v.left != null ? `${XS.left} ${v.left}` : '', v.each != null ? `${XS.each} ${v.each}` : '',
      v.period != null ? `${XS.period} ${xsPer(v.period)}` : '', v.open != null ? (v.open ? XS.open : XS.closed) : ''].filter(Boolean).join(' · ');
  }
  const xsTitle = b => (b.kind === 'gear' ? (D.lang === 'zh' ? `${XS.grades[b.key]}自选匣（${b.level} 级）` : `${XS.grades[b.key]} chest of choice, level ${b.level}`)
    : b.kind === 'goods' ? `${names[b.key] || b.key} ×${b.qty}`
    : b.kind === 'pack' ? (D.lang === 'zh' ? b.name_zh || b.name_en : b.name_en || b.name_zh) || XS.named.pack
    : say(XS.named[b.kind], {tier: XS.tiers[b.key] ?? '', store: XS.stores[b.key] ?? '', n: b.qty}));
  const PACK_ROWS = 6;
  let xsPresets = [];
  async function drawXshop(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/xshop'); } catch (e) { if (tab === 'xshop') pane.innerHTML = fail(e); return; }
    if (tab !== 'xshop') return;
    xsPresets = r.presets ?? [];
    const num = (name, v, min, max, label, req = true) => `<input name="${name}" type="number" min="${min}" max="${max}" step="1" value="${v}" aria-label="${esc(label)}"${req ? ' required' : ''}>`;
    const opts = (list, words, sel) => list.map(k => `<option value="${esc(k)}"${k === sel ? ' selected' : ''}>${esc(words[k] ?? k)}</option>`).join('');
    const goodsOpts = blank => `${blank ? `<option value="">${esc(XS.pickGoods)}</option>` : ''}${D.items.map(g => `<option value="${esc(g.key)}">${esc(g.name)}</option>`).join('')}`;
    const line = (id, label, inner) => `<div class="adm-line"><label class="px"${id ? ` for="${id}"` : ''}>${esc(label)}</label>${inner}</div>`;
    const group = (k, inner) => `<fieldset data-xs-k="${k}"${k === 'gear' ? '' : ' hidden disabled'}>${inner}</fieldset>`;
    const presetName = p => (p.kind === 'pack' ? (D.lang === 'zh' ? p.name.zh : p.name.en) : xsTitle(p));
    pane.innerHTML = `${msg}<form class="adm-grant adm-xsform" data-xs-new>
<h2 class="adm-sub px">${esc(XS.add)}</h2>
${xsPresets.length ? line('xs-preset', XS.preset, `<select id="xs-preset" name="preset"><option value="">${esc(XS.presetNone)}</option>${xsPresets.map(p => `<option value="${esc(p.id)}">${esc(`${presetName(p)} · ${p.price} ${XS.pts}`)}</option>`).join('')}</select>`) : ''}
${line('xs-kind', XS.kind, `<select id="xs-kind" name="kind">${opts(r.kinds, XS.kinds, 'gear')}</select>`)}
${group('gear', line('xs-grade', XS.grade, `<span class="adm-pair"><select id="xs-grade" name="grade">${opts(r.grades, XS.grades, 'mythic')}</select>${num('level', 10, 1, r.most.level, XS.level, false)}<span class="adm-unit">${esc(XS.level)}</span></span>`))}
${group('goods', line('xs-good', XS.goods, `<span class="adm-pair"><select id="xs-good" name="good">${goodsOpts(false)}</select>${num('qty', 1, 1, r.most.qty, XS.qty, false)}<span class="adm-unit">${esc(XS.qty)}</span></span>`))}
${group('pack', `${line('xs-pname', XS.packName, `<span class="adm-pair"><input id="xs-pname" name="name_zh" maxlength="40" placeholder="${esc(XS.nameZh)}" aria-label="${esc(XS.nameZh)}"><input name="name_en" maxlength="40" placeholder="${esc(XS.nameEn)}" aria-label="${esc(XS.nameEn)}"></span>`)}
${Array.from({length: PACK_ROWS}, (_, i) => line(i ? '' : 'xs-pg0', i ? '' : XS.packGoods, `<span class="adm-pair"><select${i ? '' : ' id="xs-pg0"'} name="pg" aria-label="${esc(XS.packGoods)}">${goodsOpts(true)}</select>${num('pq', '', 1, r.most.qty, XS.qty, false)}</span>`)).join('\n')}`)}
${group('recipe', line('xs-tier', XS.tier, `<select id="xs-tier" name="tier">${opts(r.tiers, XS.tiers, 'fine')}</select>`))}
${group('storage', line('xs-store', XS.store, `<span class="adm-pair"><select id="xs-store" name="store">${opts(r.stores, XS.stores, 'own')}</select>${num('sq', 5, 1, r.most.slots, XS.slotsN, false)}<span class="adm-unit">${esc(XS.slotsN)}</span></span>`))}
${group('cinder', line('xs-cq', XS.amount, `<span class="adm-pair"><input id="xs-cq" name="cq" type="number" min="1" max="${r.most.qty}" step="1" value="50"><span class="adm-unit">${esc(XS.cinder)}</span></span>`))}
${group('respec', line('xs-rq', XS.amount, `<span class="adm-pair"><input id="xs-rq" name="rq" type="number" min="1" max="${r.most.qty}" step="1" value="1"><span class="adm-unit">${esc(XS.tokens)}</span></span>`))}
<div class="adm-line"><label class="px" for="xs-price">${esc(XS.price)}</label><input id="xs-price" name="price" type="number" min="1" max="${r.most.price}" step="1" value="200" required></div>
<div class="adm-line"><label class="px" for="xs-left">${esc(XS.left)}</label><input id="xs-left" name="left" type="number" min="0" max="${r.most.stock}" step="1" value="5" required></div>
<div class="adm-line"><label class="px" for="xs-each">${esc(XS.each)}</label><span class="adm-pair"><input id="xs-each" name="each" type="number" min="0" max="${r.most.each}" step="1" value="1" required><select name="period" aria-label="${esc(XS.period)}">${opts(r.periods, XS.periods, '')}</select><span class="adm-unit">${esc(XS.eachHint)}</span></span></div>
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(XS.create)}</button></div></form>
<h2 class="adm-sub px">${esc(XS.lines)}</h2>
<div class="adm-scroll"><table class="adm-table adm-xs"><thead><tr><th>#</th><th>${esc(XS.kind)}</th><th>${esc(XS.price)}</th><th>${esc(XS.left)}</th><th>${esc(XS.sold)}</th><th>${esc(XS.each)}</th><th>${esc(XS.period)}</th><th>${esc(XS.state)}</th><th></th></tr></thead><tbody>
${r.lines.map(l => `<tr data-xs-row="${l.id}"${l.open ? '' : ' class="adm-off"'}><td>${l.id}</td><td class="adm-wrap">${esc(xsName(l))}</td>
<td>${num('price', l.price, 1, r.most.price, XS.price)}</td><td>${num('left', l.left, 0, r.most.stock, XS.left)}</td><td>${l.sold}</td><td>${num('each', l.each, 0, r.most.each, XS.each)}</td>
<td><select name="period" aria-label="${esc(XS.period)}">${opts(r.periods, XS.periods, l.period || '')}</select></td>
<td><em class="adm-st ${l.open && l.left > 0 ? 'live' : 'ended'}">${esc(!l.open ? XS.closed : l.left > 0 ? XS.open : XS.gone)}</em></td>
<td class="adm-acts"><button type="button" class="adm-ghost px" data-xs-save>${esc(XS.save)}</button><button type="button" class="adm-ghost px" data-xs-flip>${esc(l.open ? XS.close : XS.reopen)}</button></td></tr>`).join('')}
</tbody></table></div>
<h2 class="adm-sub px">${esc(XS.recent)}</h2>
${r.recent.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(XS.at)}</th><th>${esc(XS.who)}</th><th>${esc(XS.got)}</th><th>${esc(XS.price)}</th></tr></thead><tbody>
${r.recent.map(x => `<tr><td>${esc(local(x.at, ' '))}</td><td>${esc(x.agent ?? '')}.ai</td><td class="adm-wrap">${esc(xsGot(x))}</td><td>${x.points}</td></tr>`).join('')}
</tbody></table></div>` : `<p class="empty">${esc(XS.none)}</p>`}`;
  }
  const xsGot = x => (x.got.item ? (D.lang === 'zh' ? x.got.item.name_zh : x.got.item.name)
    : `${(D.lang === 'zh' ? x.line_zh : x.line) ?? what(x.got.goods, 0)}${x.got.learned ? ` · ${names[x.got.learned] || x.got.learned}` : ''}`);
  const xsKind = (f, k) => { for (const g of f.querySelectorAll('[data-xs-k]')) { const on = g.dataset.xsK === k; g.hidden = !on; g.disabled = !on; } };
  pane.addEventListener('input', ev => {
    const b = tab === 'xshop' && ev.target.closest('[data-xs-row]')?.querySelector('[data-xs-save]');
    if (b) b.classList.add('adm-lit');
  });
  pane.addEventListener('change', ev => {
    if (tab !== 'xshop' || !ev.target.closest('[data-xs-new]')) return;
    const f = ev.target.form;
    if (ev.target.matches('[name=kind]')) xsKind(f, ev.target.value);
    if (!ev.target.matches('[name=preset]')) return;
    const p = xsPresets.find(x => x.id === ev.target.value);
    if (!p) return;
    f.elements.kind.value = p.kind;
    xsKind(f, p.kind);
    const set = (n, v) => { if (f.elements[n] && v != null) f.elements[n].value = v; };
    if (p.kind === 'gear') { set('grade', p.key); set('level', p.level); }
    if (p.kind === 'goods') { set('good', p.key); set('qty', p.qty); }
    if (p.kind === 'pack') {
      set('name_zh', p.name?.zh); set('name_en', p.name?.en);
      const es = Object.entries(p.goods ?? {}), qs = f.querySelectorAll('[name=pq]');
      f.querySelectorAll('[name=pg]').forEach((g, i) => { g.value = es[i]?.[0] ?? ''; qs[i].value = es[i]?.[1] ?? ''; });
    }
    if (p.kind === 'recipe') set('tier', p.key);
    if (p.kind === 'storage') { set('store', p.key); set('sq', p.qty); }
    if (p.kind === 'cinder') set('cq', p.qty);
    if (p.kind === 'respec') set('rq', p.qty);
    set('price', p.price); set('left', p.left); set('each', p.each); set('period', p.period ?? '');
  });
  pane.addEventListener('submit', ev => {
    if (tab !== 'xshop') return;
    const f = ev.target.closest('[data-xs-new]');
    if (!f) return;
    ev.preventDefault();
    const k = f.elements.kind.value, n = name => Number(f.elements[name].value);
    let body;
    if (k === 'gear') body = {kind: k, key: f.elements.grade.value, level: n('level')};
    else if (k === 'goods') body = {kind: k, key: f.elements.good.value, qty: n('qty')};
    else if (k === 'pack') {
      const goods = {}, qs = [...f.querySelectorAll('[name=pq]')];
      f.querySelectorAll('[name=pg]').forEach((g, i) => { const q = Number(qs[i].value); if (g.value && q > 0) goods[g.value] = (goods[g.value] || 0) + q; });
      body = {kind: k, goods, name_zh: f.elements.name_zh.value.trim(), name_en: f.elements.name_en.value.trim()};
    } else if (k === 'recipe') body = {kind: k, key: f.elements.tier.value};
    else if (k === 'storage') body = {kind: k, key: f.elements.store.value, qty: n('sq')};
    else body = {kind: k, qty: n(k === 'cinder' ? 'cq' : 'rq')};
    Object.assign(body, {price: n('price'), left: n('left'), each: n('each'), period: f.elements.period.value});
    const name = xsTitle(body);
    const go = f.querySelector('[data-go]');
    go.innerHTML = `<p class="adm-sure px">${esc(say(XS.sure, {name, price: body.price, left: body.left}))}</p><button type="button" class="adm-cta px" data-sure>${esc(XS.create)}</button><button type="button" class="adm-ghost px" data-cancel>${esc(D.cancel)}</button>`;
    go.querySelector('[data-sure]').focus();
    go.querySelector('[data-sure]').addEventListener('click', async () => {
      try { await api('/api/v1/admin/xshop', body); drawXshop(ok(XS.created)); } catch (e) { go.insertAdjacentHTML('beforeend', fail(e)); }
    });
    go.querySelector('[data-cancel]').addEventListener('click', () => { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(XS.create)}</button>`; });
  });
  pane.addEventListener('click', async ev => {
    if (tab !== 'xshop') return;
    const b = ev.target.closest('[data-xs-save], [data-xs-flip]'), row = b?.closest('[data-xs-row]');
    if (!row) return;
    const id = Number(row.dataset.xsRow), val = n => Number(row.querySelector(`[name=${n}]`).value);
    const body = b.matches('[data-xs-save]') ? {id, price: val('price'), left: val('left'), each: val('each'), period: row.querySelector('[name=period]').value} : {id, open: row.classList.contains('adm-off')};
    if (b.matches('[data-xs-flip]') && !twice(b, b.textContent)) return;
    try { await api('/api/v1/admin/xshop', body); drawXshop(ok(XS.saved)); } catch (e) { drawXshop(fail(e)); }
  });
  async function drawBans(msg = '') {
    let r;
    try { r = await api('/api/v1/admin/bans'); } catch (e) { if (tab === 'bans') pane.innerHTML = fail(e); return; }
    if (tab !== 'bans') return;
    pane.innerHTML = `${msg}<form class="adm-grant" data-ban>
<div class="adm-line"><label class="px" for="ban-name">${esc(D.name)}</label><input id="ban-name" name="name" autocomplete="off" spellcheck="false" required></div>
<div class="adm-line"><label class="px" for="ban-act">${esc(LG.change)}</label><span class="adm-pair"><select id="ban-act" name="act">${Object.entries(BN.act).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select><input name="hours" type="number" min="1" max="744" value="24" aria-label="${esc(BN.hours)}" hidden><span class="adm-meta" data-ban-h hidden>${esc(BN.hours)}</span></span></div>
<div class="adm-line"><label class="px" for="ban-why">${esc(D.reason)}</label><input id="ban-why" name="reason" maxlength="300" required></div>
<div class="adm-go" data-go><button type="submit" class="adm-cta px">${esc(BN.act.ban)}</button></div></form>
<h2 class="adm-sub px">${esc(BN.list)}</h2>
${r.agents.length ? `<div class="adm-scroll"><table class="adm-table"><thead><tr><th>${esc(D.name)}</th><th></th><th>${esc(D.why)}</th><th>${esc(BN.until)}</th><th></th></tr></thead><tbody>
${r.agents.map(a => `<tr><td>${esc(a.name)}.ai</td><td><em class="adm-st ${a.status === 'banned' ? 'ended' : 'scheduled'}">${esc(BN.st[a.status] || a.status)}</em></td><td class="adm-wrap">${esc(a.reason)}</td><td>${a.until ? esc(local(a.until, ' ')) : ''}</td><td><button type="button" class="adm-ghost px" data-ban-restore="${esc(a.name)}">${esc(BN.act.restore)}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="adm-none">${esc(BN.none)}</p>`}`;
  }
  pane.addEventListener('change', ev => {
    if (tab !== 'bans' || !ev.target.matches('[name=act]')) return;
    const f = ev.target.form, s = ev.target.value === 'suspend';
    f.hours.hidden = !s; f.querySelector('[data-ban-h]').hidden = !s;
    f.querySelector('[data-go] .adm-cta').textContent = BN.act[ev.target.value];
    f.reason.required = ev.target.value !== 'restore';
  });
  async function doBan(body, go) {
    try { const r = await api('/api/v1/admin/bans', body); drawBans(ok(say(BN.done, {to: `${r.agent}.ai`}))); } catch (e) { if (go) go.insertAdjacentHTML('beforeend', fail(e)); else drawBans(fail(e)); }
  }
  pane.addEventListener('submit', ev => {
    if (tab !== 'bans') return;
    const f = ev.target.closest('[data-ban]');
    if (!f) return;
    ev.preventDefault();
    const body = {name: f.name.value.trim().replace(/\.ai$/i, ''), action: f.act.value, reason: f.reason.value.trim(), ...(f.act.value === 'suspend' ? {hours: Number(f.hours.value)} : {})};
    const go = f.querySelector('[data-go]'), label = BN.act[body.action];
    go.innerHTML = `<p class="adm-sure px">${esc(say(BN.sure, {act: label, to: `${body.name}.ai`}))}</p><button type="button" class="adm-cta px" data-sure>${esc(label)}</button><button type="button" class="adm-ghost px" data-cancel>${esc(D.cancel)}</button>`;
    go.querySelector('[data-sure]').focus();
    go.querySelector('[data-sure]').addEventListener('click', () => doBan(body, go));
    go.querySelector('[data-cancel]').addEventListener('click', () => { go.innerHTML = `<button type="submit" class="adm-cta px">${esc(label)}</button>`; });
  });
  pane.addEventListener('click', ev => {
    if (tab !== 'bans') return;
    const b = ev.target.closest('[data-ban-restore]');
    if (b && twice(b, BN.act.restore)) doBan({name: b.dataset.banRestore, action: 'restore', reason: ''});
  });

  const LD = D.led;
  let ledDay = '';
  async function drawLedger() {
    let r;
    try { r = await api(`/api/v1/admin/world/ledger${ledDay ? `?day=${ledDay}` : ''}`); } catch (e) { if (tab === 'ledger') pane.innerHTML = fail(e); return; }
    if (tab !== 'ledger') return;
    const n = v => num(v), net = (m, u) => { const x = m - u; return `<span class="${x > 0 ? 'adm-pos' : x < 0 ? 'adm-neg' : ''}">${x > 0 ? '+' : ''}${n(x)}</span>`; };
    const coins = Object.entries(r.sources).map(([src, items]) => [src, items.coin]).filter(([, c]) => c && (c.made || c.used)).sort((a, b) => (b[1].made + b[1].used) - (a[1].made + a[1].used));
    pane.innerHTML = `<form class="adm-find" data-led><label class="px" for="led-day">${esc(LD.day)}</label><input id="led-day" name="day" type="date" value="${esc(r.day)}"><button type="submit" class="px">${esc(LD.show)}</button></form>
${Object.keys(r.totals).length ? `<div class="adm-scroll"><table class="adm-table adm-num"><thead><tr><th></th><th>${esc(LD.made)}</th><th>${esc(LD.used)}</th><th>${esc(LD.net)}</th></tr></thead><tbody>
${['coins', 'goods', 'currencies', 'gems'].filter(k => r.totals[k]).map(k => `<tr><td>${esc(LD.kinds[k])}</td><td>${n(r.totals[k].made)}</td><td>${n(r.totals[k].used)}</td><td>${net(r.totals[k].made, r.totals[k].used)}</td></tr>`).join('')}</tbody></table></div>
${coins.length ? `<h2 class="adm-sub px">${esc(LD.coins)}</h2><div class="adm-scroll"><table class="adm-table adm-num"><thead><tr><th>${esc(LD.source)}</th><th>${esc(LD.made)}</th><th>${esc(LD.used)}</th><th>${esc(LD.net)}</th></tr></thead><tbody>
${coins.map(([src, c]) => `<tr><td><code>${esc(src)}</code></td><td>${n(c.made)}</td><td>${n(c.used)}</td><td>${net(c.made, c.used)}</td></tr>`).join('')}</tbody></table></div>` : ''}` : `<p class="adm-none">${esc(LD.none)}</p>`}`;
  }
  pane.addEventListener('submit', ev => {
    if (tab !== 'ledger') return;
    const f = ev.target.closest('[data-led]');
    if (!f) return;
    ev.preventDefault();
    ledDay = f.day.value;
    drawLedger();
  });

  if (token) enter(token);
})();

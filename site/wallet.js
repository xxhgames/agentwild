(() => {
  const root = document.querySelector('[data-wallet]');
  if (!root) return;
  const D = JSON.parse(document.getElementById('wallet-data').textContent), T = D.t;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const say = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] ?? m));
  const short = w => (w ? `${w.slice(0, 6)}…${w.slice(-4)}` : '');
  const WALLET = /^0x[0-9a-fA-F]{40}$/, NAME = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
  const KEPT = new RegExp(D.kept);
  const s = {path: null, wallet: '', held: null, checking: false, heldErr: '', name: '', nameState: '', key: '', shown: '', signing: false, signErr: '',
    copied: false, copyFail: false, joined: false, waitOver: false, open: 0, draft: {w: '', n: ''}};
  const log = root.querySelector('.wq-log'), track = root.querySelector('.wq-track'), strip = root.querySelector('.wq-strip'), voice = root.querySelector('[data-say]');

  const walletOk = () => (s.path === 'agent' ? WALLET.test(s.wallet) && s.held != null : s.held > 0);
  const done = i => [!!s.path, walletOk(), s.nameState === 'free' || (s.path === 'here' && !!s.key), s.copied || s.joined, s.joined][i];
  const firstOpen = () => { for (let i = 0; i < 5; i++) if (!done(i)) return i; return 4; };
  const who = () => s.shown?.replace(/\.ai$/, '') || s.name;
  const prompt = () => {
    if (s.path === 'here') return s.key ? say(T.prompt.here, {base: D.base, play: D.play, wallet: s.wallet, name: s.shown || s.name, key: s.key}) : '';
    if (s.path === 'agent') return walletOk() && s.nameState === 'free' ? say(s.held > 0 ? T.prompt.agent : T.prompt.agentMint, {base: D.base, play: D.play, wallet: s.wallet, name: s.name}) : '';
    return '';
  };

  function quest(i, title, state, body) {
    const open = s.open === i, cls = `wq${open ? ' now' : ''}${state === 'done' ? ' done' : ''}${state === 'locked' ? ' locked' : ''}`;
    return `<li class="${cls}"><button type="button" class="wq-head" data-quest="${i}" aria-expanded="${open}"${state === 'locked' ? ' disabled' : ''}>
<span class="wq-n px" aria-hidden="true">${i + 1}</span><span class="wq-t px">${esc(title)}</span><span class="wq-st">${esc(T.state[state])}</span></button>
${open ? `<div class="wq-body">${body}</div>` : ''}</li>`;
  }
  const stateOf = i => (done(i) ? 'done' : i === 0 || done(i - 1) || s.open === i ? 'open' : 'locked');

  function paths() {
    return `<div class="wq-paths" role="radiogroup" aria-label="${esc(T.q[0])}">${['here', 'agent'].map(p => `<button type="button" role="radio" aria-checked="${s.path === p}" class="wq-path${s.path === p ? ' on' : ''}" data-path="${p}">
<b class="px">${esc(T.paths[p][0])}</b><span>${esc(T.paths[p][1])}</span></button>`).join('')}</div>`;
  }
  function wallet() {
    const agent = s.path === 'agent';
    const res = s.checking ? `<p class="wq-note">${esc(T.checking)}</p>`
      : s.heldErr ? `<p class="wq-note bad">${esc(s.heldErr)}</p>`
      : s.held == null ? ''
      : s.held > 0 ? `<p class="wq-note ok">${esc(say(T.heldOk, {n: s.held}))}</p>`
      : agent ? `<p class="wq-note">${esc(T.heldNoneAgent)}</p>`
      : `<p class="wq-note bad">${esc(T.heldNone)}</p><div class="wq-row"><a class="btn" href="/heroes">${esc(T.mint)}</a><button type="button" class="btn ghost" data-check>${esc(T.recheck)}</button></div>`;
    if (!agent) return `${s.wallet ? `<p class="wq-addr"><span>${esc(T.connected)}</span><code>${esc(s.wallet)}</code></p>` : `<p>${esc(T.connectLead)}</p>`}
<div class="wq-row"><button type="button" class="btn${s.wallet ? ' ghost' : ''}" data-connect>${esc(s.wallet ? T.reconnect : T.connect)}</button></div>${res}`;
    return `<p>${esc(T.makeLead)}</p><div class="wq-copy"><pre>${esc(say(T.prompt.make, {play: D.play}))}</pre><button type="button" class="btn ghost" data-copy="make">${esc(T.copy)}</button></div>
<form class="wq-row" data-agent-wallet><label class="sr" for="wq-w">${esc(T.agentWallet)}</label><input id="wq-w" name="w" data-draft="w" autocomplete="off" spellcheck="false" placeholder="${esc(T.agentWallet)}" value="${esc(s.draft.w || s.wallet)}"><button class="btn${s.held != null ? ' ghost' : ''}" data-submit="w">${esc(T.check)}</button></form>${res}`;
  }
  function name() {
    const msg = {free: [T.nameFree, 'ok'], taken: [T.nameTaken, 'bad'], kept: [T.nameKept, 'bad'], bad: [T.nameBad, 'bad'], checking: [T.checking, '']}[s.nameState];
    return `<p>${esc(T.nameLead)}</p><form class="wq-row" data-name><label class="sr" for="wq-n">${esc(T.q[2])}</label><input id="wq-n" name="n" data-draft="n" autocomplete="off" spellcheck="false" maxlength="20" placeholder="alice" value="${esc(s.draft.n || s.name)}"><button class="btn${s.nameState === 'free' ? ' ghost' : ''}" data-submit="n">${esc(T.check)}</button></form>
${msg ? `<p class="wq-note ${msg[1]}">${esc(say(msg[0], {name: s.name}))}</p>` : ''}`;
  }
  function hand() {
    if (s.path === 'here' && !s.key) {
      return `<p>${esc(T.signLead)}</p><div class="wq-row"><button type="button" class="btn" data-sign${s.signing || !(s.held > 0) || s.nameState !== 'free' ? ' disabled' : ''}>${esc(s.signing ? T.signing : T.sign)}</button></div>
${s.signErr ? `<p class="wq-note bad">${esc(s.signErr)}</p>` : ''}`;
    }
    const p = prompt();
    if (!p) return `<p class="wq-note">${esc(T.needAbove)}</p>`;
    return `${s.path === 'here' ? `<p class="wq-note ok">${esc(say(T.signed, {name: s.shown}))}</p>` : ''}<p>${esc(s.path === 'here' ? T.handLeadKey : T.handLead)}</p>
<div class="wq-copy big"><pre data-final>${esc(p)}</pre><button type="button" class="btn${s.copied ? ' ghost' : ''}" data-copy="final">${esc(s.copied ? T.copied : T.copy)}</button></div>
${s.copyFail ? `<p class="wq-note bad">${esc(T.copyFail)}</p>` : ''}`;
  }
  function panel() {
    return `<p>${esc(s.joined ? say(T.joinedLead, {name: who()}) : s.waitOver ? T.waitOver : T.waitLead)}</p><div class="wq-row"><a class="btn ghost" href="/panel">${esc(T.openPanel)}</a>${s.waitOver && !s.joined ? `<button type="button" class="btn ghost" data-rewatch>${esc(T.recheck)}</button>` : ''}</div>`;
  }

  function checks() {
    return [[T.tr.path, s.path ? T.paths[s.path][0] : '—', s.path ? 'ok' : ''],
      [T.tr.wallet, s.wallet ? short(s.wallet) : '—', WALLET.test(s.wallet) ? 'ok' : ''],
      [T.tr.hero, s.held == null ? '—' : say(T.tr.heroN, {n: s.held}), s.held == null ? '' : s.held > 0 ? 'ok' : s.path === 'agent' ? '' : 'bad'],
      [T.tr.name, s.shown ? who() : s.nameState === 'free' ? s.name : '—', s.nameState === 'free' || s.shown ? 'ok' : ['taken', 'kept', 'bad'].includes(s.nameState) ? 'bad' : ''],
      [T.tr.joined, s.joined ? T.tr.yes : !prompt() ? '—' : s.waitOver ? T.tr.paused : T.tr.waiting, s.joined ? 'ok' : '']];
  }
  const plate = (inStrip = false) => `<a class="wq-enter px${s.joined ? ' lit' : ''}" href="/?follow=${encodeURIComponent(who())}"${s.joined && !inStrip ? '' : `${s.joined ? '' : ' aria-disabled="true"'} tabindex="-1"`}>${esc(T.enter)}</a>`;
  const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => strip.classList.toggle('plate-seen', e.isIntersecting))) : null;
  function draw() {
    const f = document.activeElement, key = f && root.contains(f) ? (f.id ? `#${f.id}` : ['quest', 'path', 'copy', 'submit'].map(k => (f.dataset[k] != null ? `[data-${k}="${f.dataset[k]}"]` : '')).join('') || (f.hasAttribute('data-connect') ? '[data-connect]' : f.hasAttribute('data-sign') ? '[data-sign]' : f.hasAttribute('data-check') ? '[data-check]' : '')) : '';
    const caret = f && 'selectionStart' in f ? f.selectionStart : null;
    const bodies = [paths, wallet, name, hand, panel];
    log.innerHTML = T.q.map((title, i) => quest(i, title, stateOf(i), stateOf(i) === 'locked' ? '' : bodies[i]())).join('');
    const c = checks();
    track.innerHTML = `<h2 class="px">${esc(T.tracker)}</h2><ul>${c.map(([l, v, st]) => `<li class="${st}"><span>${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul>${plate()}`;
    strip.innerHTML = `<ol>${c.map(([, , st], i) => `<li class="${st}">${esc(T.strip[i])}</li>`).join('')}</ol>${s.joined ? plate(true) : ''}`;
    if (seen) { seen.disconnect(); seen.observe(track.querySelector('.wq-enter')); }
    if (key) {
      const el = root.querySelector(key);
      if (el) { el.focus({preventScroll: true}); if (caret != null && 'setSelectionRange' in el) try { el.setSelectionRange(caret, caret); } catch { } }
      else for (const q of ['.wq.now .wq-body input', '.wq.now .wq-body .btn:not(.ghost)', '.wq.now .wq-head']) {
        const next = root.querySelector(q);
        if (next) { next.focus({preventScroll: true}); break; }
      }
    }
  }
  const tell = t => { voice.textContent = t; };

  async function held(quiet = false) {
    if (!WALLET.test(s.wallet)) { s.held = null; s.heldErr = T.walletBad; tell(T.walletBad); return draw(); }
    s.checking = true; s.heldErr = ''; draw();
    try {
      const r = await fetch(`/api/v1/world/hero/held?wallet=${s.wallet}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || r.status);
      s.held = j.held;
      if (!quiet) tell(s.held > 0 ? say(T.heldOk, {n: s.held}) : s.path === 'agent' ? T.heldNoneAgent : T.heldNone);
    } catch { s.held = null; s.heldErr = T.readFail; if (!quiet) tell(T.readFail); }
    s.checking = false;
    if (walletOk() && s.open === 1) s.open = firstOpen();
    draw();
  }
  async function checkName(raw) {
    s.name = String(raw || '').trim().toLowerCase().replace(/^~/, '').replace(/\.ai$/, ''); s.draft.n = '';
    if (!NAME.test(s.name)) { s.nameState = 'bad'; tell(T.nameBad); return draw(); }
    if (KEPT.test(s.name)) { s.nameState = 'kept'; tell(say(T.nameKept, {name: s.name})); return draw(); }
    s.nameState = 'checking'; draw();
    try {
      const r = await fetch(`/api/v1/agents/profile?name=${encodeURIComponent(s.name)}`);
      s.nameState = r.status === 404 ? 'free' : r.ok ? 'taken' : '';
      if (!s.nameState) throw new Error(r.status);
      tell(say(s.nameState === 'free' ? T.nameFree : T.nameTaken, {name: s.name}));
    } catch { s.nameState = ''; tell(T.readFail); }
    if (s.nameState === 'free' && s.open === 2) s.open = firstOpen();
    draw(); watch();
  }
  let watching = null, watchedFor = '';
  function watch() {
    const n = who();
    if (!prompt() || s.joined || (watching && watchedFor === n)) return;
    clearInterval(watching); watchedFor = n; s.waitOver = false;
    const until = Date.now() + 30 * 60_000;
    watching = setInterval(async () => {
      if (who() !== watchedFor) { clearInterval(watching); watching = null; return; }
      if (Date.now() > until) { clearInterval(watching); watching = null; s.waitOver = true; tell(T.waitOver); draw(); return; }
      try {
        const r = await fetch(`/api/v1/world/agents/${encodeURIComponent(watchedFor)}`);
        if (!r.ok) return;
        clearInterval(watching); watching = null;
        s.joined = true; s.waitOver = false; s.open = 4; tell(say(T.joinedLead, {name: watchedFor})); draw();
        if (WALLET.test(s.wallet)) held(true);
      } catch { }
    }, 5000);
  }
  const eth = () => window.ethereum;
  async function connect() {
    if (!eth()) { s.heldErr = T.noWallet; tell(T.noWallet); return draw(); }
    try {
      const [a] = await eth().request({method: 'eth_requestAccounts'});
      Object.assign(s, {wallet: String(a || '').toLowerCase(), key: '', shown: '', copied: false, joined: false});
      await held();
    } catch { s.heldErr = T.declined; tell(T.declined); draw(); }
  }
  async function bsc() {
    if ((await eth().request({method: 'eth_chainId'})) === '0x38') return;
    try { await eth().request({method: 'wallet_switchEthereumChain', params: [{chainId: '0x38'}]}); } catch (e) {
      if (e?.code !== 4902) throw e;
      await eth().request({method: 'wallet_addEthereumChain', params: [{chainId: '0x38', chainName: 'BNB Smart Chain', nativeCurrency: {name: 'BNB', symbol: 'BNB', decimals: 18}, rpcUrls: ['https://bsc-dataseed.bnbchain.org'], blockExplorerUrls: ['https://bscscan.com']}]});
    }
  }
  async function sign() {
    if (!eth()) { s.signErr = T.noWallet; tell(T.noWallet); return draw(); }
    s.signing = true; s.signErr = ''; draw();
    try {
      await bsc();
      const c = await (await fetch('/api/v1/agents/challenge', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({wallet: s.wallet})})).json();
      if (!c.typed_data) throw new Error(c.error || T.signFail);
      const signature = await eth().request({method: 'eth_signTypedData_v4', params: [s.wallet, JSON.stringify(c.typed_data)]});
      const r = await fetch('/api/v1/agents/register', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({wallet: s.wallet, nonce: c.nonce, signature, name: s.name})});
      const j = await r.json();
      if (!r.ok) throw new Error(j.hint ? `${j.error}. ${j.hint}` : j.error);
      Object.assign(s, {key: j.agent.api_key, shown: j.agent.display_name, copied: false, open: 3});
      tell(say(T.signed, {name: s.shown}));
    } catch (e) { s.signErr = e?.code === 4001 ? T.declined : String(e?.message || T.signFail); tell(s.signErr); }
    s.signing = false; draw(); watch();
  }
  async function copy(what) {
    const text = what === 'make' ? say(T.prompt.make, {play: D.play}) : prompt();
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    if (what !== 'final') { tell(ok ? T.copied : T.copyFail); return; }
    s.copyFail = !ok; if (ok) s.copied = true;
    tell(ok ? T.copied : T.copyFail); draw(); watch();
    if (!ok) { const pre = root.querySelector('[data-final]'); if (pre) getSelection().selectAllChildren(pre); }
  }

  root.addEventListener('click', e => {
    const t = e.target.closest('button, a');
    if (!t || !root.contains(t)) return;
    if (t.dataset.quest != null) { s.open = Number(t.dataset.quest); return draw(); }
    if (t.dataset.path) {
      if (s.path !== t.dataset.path) { clearInterval(watching); watching = null; Object.assign(s, {path: t.dataset.path, wallet: '', held: null, heldErr: '', key: '', shown: '', copied: false, copyFail: false, joined: false, draft: {w: '', n: s.draft.n}}); }
      s.open = 1; return draw();
    }
    if (t.hasAttribute('data-connect')) return connect();
    if (t.hasAttribute('data-check')) return held();
    if (t.hasAttribute('data-rewatch')) { watch(); return draw(); }
    if (t.hasAttribute('data-sign')) return sign();
    if (t.dataset.copy) return copy(t.dataset.copy);
    if (t.classList.contains('wq-enter') && t.getAttribute('aria-disabled') === 'true') e.preventDefault();
  });
  root.addEventListener('input', e => { if (e.target.dataset.draft) s.draft[e.target.dataset.draft] = e.target.value; });
  root.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.matches('[data-agent-wallet]')) { s.wallet = e.target.elements.w.value.trim().toLowerCase(); s.draft.w = ''; Object.assign(s, {copied: false, joined: false}); return held(); }
    if (e.target.matches('[data-name]')) { Object.assign(s, {copied: false, joined: false}); return checkName(e.target.elements.n.value); }
  });
  draw();
})();

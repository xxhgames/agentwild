(() => {
  const root = document.querySelector('[data-start]');
  if (!root) return;
  const D = JSON.parse(document.getElementById('start-data').textContent), Q = D.q, P = D.p;
  const stage = root.querySelector('.start-stage'), steps = root.querySelector('.start-steps');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const say = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => (o[k] ?? m));
  const a = {heroes: null, lords: null, tribe: null, tag: '', style: null, invest: null, chest: null, lordsDo: null, report: null, mode: null};
  const will = () => Math.max(a.heroes ?? 0, a.invest === 'to10' ? 10 : a.invest === 'to5' ? 5 : 0);
  const ORDER = ['heroes', 'tribe', 'style', 'invest', 'mode', 'chest', 'lords', 'report'];
  const asked = () => ORDER.filter(k => (k === 'mode' ? will() >= 2 : k === 'chest' ? will() > 0 : k === 'lords' ? (a.lords ?? (a.heroes ? 1 : 0)) > 0 || ['lords', 'to5', 'to10'].includes(a.invest) : true));
  let at = 0;

  function drawSteps(done) {
    const list = asked();
    steps.innerHTML = list.map((k, i) => `<li class="${done || i < at ? 'done' : i === at ? 'now' : ''}"></li>`).join('');
  }
  const tile = (key, [title, sub], on, more = '') => `<button type="button" class="start-tile${on ? ' on' : ''}" data-pick="${esc(key)}"${more}><b class="px">${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`;
  const head = (i, n, t) => `<p class="start-n px">${esc(say(D.step, {i: i + 1, n}))}</p><h2 class="px">${esc(t)}</h2>`;
  const back = () => (at > 0 ? `<button type="button" class="start-back px" data-back>${esc(D.back)}</button>` : '');

  function draw() {
    const list = asked();
    if (at >= list.length) return result();
    drawSteps(false);
    const k = list[at], n = list.length;
    if (k === 'heroes') {
      stage.innerHTML = `<div class="start-q">${head(at, n, Q.heroes.t)}
<div class="start-count" role="group" aria-label="${esc(Q.heroes.t)}">${Array.from({length: 11}, (_, i) => `<button type="button" class="${a.heroes === i ? 'on' : ''}${a.heroes != null && i <= a.heroes && i ? ' lit' : ''}" data-count="${i}"><span class="px">${i}</span></button>`).join('')}</div>
<form class="start-wallet" data-wallet><label class="px" for="start-w">${esc(D.wallet.label)}</label><input id="start-w" name="w" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(D.wallet.ph)}"><button type="submit" class="px">${esc(D.wallet.read)}</button><p data-wallet-say role="status"></p></form>
${back()}</div>`;
      return;
    }
    const o = Q[k === 'lords' ? 'lords' : k].o, cur = k === 'lords' ? a.lordsDo : a[k];
    const keys = Object.keys(o).filter(x => !(k === 'invest' && ((x === 'to5' && (a.heroes ?? 0) >= 5) || (x === 'to10' && (a.heroes ?? 0) >= 10))));
    stage.innerHTML = `<div class="start-q">${head(at, n, Q[k].t)}<div class="start-tiles${keys.length === 3 ? ' three' : ''}">${keys.map(x => tile(x, o[x], cur === x)).join('')}</div>
${k === 'tribe' && a.tribe === 'friends' ? `<form class="start-tag" data-tag><input name="tag" type="text" maxlength="6" autocomplete="off" spellcheck="false" placeholder="${esc(Q.tribe.tag)}" value="${esc(a.tag)}" aria-label="${esc(Q.tribe.tag)}"><button type="submit" class="px">OK</button></form>` : ''}${back()}</div>`;
    if (k === 'tribe' && a.tribe === 'friends') stage.querySelector('[data-tag] input').focus();
  }

  function route() {
    const n = will();
    if (!n) return 'A';
    if (n >= 10 && a.style !== 'gather' && a.style !== 'build') return 'F';
    if (n >= 5 && (a.style === 'abyss' || a.style === 'fight')) return 'E';
    if (a.tribe === 'found' || a.style === 'build') return 'D';
    if (a.style === 'gather') return 'C';
    return 'B';
  }
  function prompt() {
    const n = a.heroes ?? 0, w = will(), out = [], o = {base: D.base, play: D.play, n, to: w, tag: a.tag, cap: (Math.min(10, Math.max(1, w)) - 1) * 300 + 1500, master: D.ref};
    if (D.ref) out.push(P.invite);
    const minting = a.invest === 'to5' || a.invest === 'to10';
    if (minting) out.push(P.mint, P.heroWill);
    else out.push(n === 0 ? P.hero0 : n === 1 ? P.hero1 : P.heroN);
    if (a.mode) out.push(P[a.mode]);
    if (a.style === 'abyss') out.push(w >= 5 ? P.abyss : P.abyssLater);
    else out.push(P[a.style] ?? P.fight);
    if (a.style !== 'gather' && a.style !== 'build') out.push(P.loop);
    out.push(P.supply);
    if (w >= 5 && a.style !== 'abyss') out.push(P.abyssToo);
    if (w >= 1) out.push(a.mode === 'hardcore' ? P.deedsOut : P.deeds);
    if (!a.mode && (w >= 10 || (w >= 5 && a.style === 'gather'))) out.push(P.detach);
    out.push(a.tribe === 'friends' ? (a.tag ? P.friends : P.friendsAsk) : P[a.tribe] ?? P.join);
    if (a.invest === 'lords') out.push(P.buyLords);
    if (a.chest) out.push(P[a.chest]);
    if (a.lordsDo) out.push(P[{stake: 'stake', ask: 'askLords', keep: 'keepLords'}[a.lordsDo]]);
    out.push(P.calls);
    const what = ['level', ...(w ? ['deeds', 'chest'] : []), ...(w >= 5 ? ['abyss'] : []), ...(a.tribe === 'solo' ? [] : ['tribe'])].map(x => P.what[x]).join(P.sep);
    const gap = /[\u4e00-\u9fff]/.test(P.watch) ? '' : ' ';
    out.push([a.invest === 'none' || !a.invest ? P.askNone : P.ask, P[a.report] ?? P.day, P.watch].join(gap).replace('{what}', what));
    return `${say(P.head, o)}\n${out.map((t, i) => `${i + 1}. ${say(t, o)}`).join('\n')}`;
  }
  function result() {
    drawSteps(true);
    const r = route(), [name, line] = D.routes[r], art = D.art[r], text = prompt();
    stage.innerHTML = `<article class="start-result r-${r}">
<div class="start-art n${art.length}" aria-hidden="true">${art.map((src, i) => `<img src="${esc(src)}" alt="" width="300" height="375" data-i="${i - (art.length - 1) / 2}">`).join('')}</div>
<div class="start-route"><h2 class="px">${esc(name)}</h2><p>${esc(line)}</p>
<h3 class="px">${esc(D.send)}</h3><pre class="start-prompt" id="start-prompt" tabindex="0">${esc(text)}</pre>
<div class="start-acts"><button type="button" class="start-copy px" data-copy-prompt>${esc(D.copy)}</button><button type="button" class="start-back px" data-again>${esc(D.again)}</button></div></div>
</article>`;
    for (const img of stage.querySelectorAll('.start-art img')) img.style.setProperty('--i', img.dataset.i);
    stage.querySelector('[data-copy-prompt]').focus({preventScroll: true});
  }

  function pick(k, v) {
    if (k === 'lords') a.lordsDo = v; else a[k] = v;
    if (k === 'tribe' && v === 'friends') { draw(); return; }
    at++;
    draw();
    root.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  stage.addEventListener('click', ev => {
    const c = ev.target.closest('[data-count]');
    if (c) { a.heroes = Number(c.dataset.count); a.lords = null; pick('heroes', a.heroes); return; }
    const p = ev.target.closest('[data-pick]');
    if (p) { pick(asked()[at], p.dataset.pick); return; }
    if (ev.target.closest('[data-back]')) { at = Math.max(0, at - 1); draw(); return; }
    if (ev.target.closest('[data-again]')) { Object.keys(a).forEach(k => { a[k] = k === 'tag' ? '' : null; }); at = 0; draw(); return; }
    const cp = ev.target.closest('[data-copy-prompt]');
    if (cp) {
      const text = stage.querySelector('#start-prompt').textContent, done = () => { cp.textContent = D.copied; cp.classList.add('ok'); setTimeout(() => { cp.textContent = D.copy; cp.classList.remove('ok'); }, 1800); };
      (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(done, () => { const r = document.createRange(); r.selectNodeContents(stage.querySelector('#start-prompt')); getSelection().removeAllRanges(); getSelection().addRange(r); });
    }
  });
  stage.addEventListener('submit', ev => {
    ev.preventDefault();
    const tagForm = ev.target.closest('[data-tag]');
    if (tagForm) { a.tag = tagForm.tag.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (a.tag) { at++; draw(); } return; }
    const f = ev.target.closest('[data-wallet]');
    if (!f) return;
    const w = f.w.value.trim(), out = f.querySelector('[data-wallet-say]'), btn = f.querySelector('button');
    if (!/^0x[0-9a-fA-F]{40}$/.test(w)) { out.textContent = D.wallet.bad; return; }
    btn.disabled = true; btn.textContent = D.wallet.reading; out.textContent = '';
    fetch(`/api/v1/world/hero/held?wallet=${w}`).then(r => (r.ok ? r.json() : Promise.reject())).then(h => {
      out.textContent = say(D.wallet.got, {h: h.heroes, l: h.lords});
      a.lords = h.lords;
      setTimeout(() => { a.heroes = Math.min(10, h.held); pick('heroes', a.heroes); }, 700);
    }, () => { out.textContent = D.wallet.fail; btn.disabled = false; btn.textContent = D.wallet.read; });
  });
  draw();
})();

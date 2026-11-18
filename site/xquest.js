(() => {
  const root = document.querySelector('[data-xq]');
  if (!root) return;
  const W = JSON.parse(document.getElementById('xq-words').textContent);
  const why = b => (W.lang === 'zh' && b.error_zh) || [b.error, b.hint].filter(Boolean).join(' · ') || W.failed;
  const call = (path, body) => fetch(`/api/v1/x/${path}`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
    .then(async r => ({ok: r.ok, body: await r.json().catch(() => ({}))})).catch(() => ({ok: false, body: {}}));
  const say = (key, text, bad = false) => {
    const m = root.querySelector(`[data-xq-msg="${key}"]`);
    m.textContent = text || '';
    m.classList.toggle('bad', !!text && bad);
    m.classList.toggle('good', !!text && !bad);
  };
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  function wire(sel, key, path, done) {
    const f = root.querySelector(sel);
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const url = f.url.value.trim();
      if (!url) return;
      const b = f.querySelector('button');
      b.disabled = true;
      say(key, W.busy);
      const r = await call(path, {url});
      b.disabled = false;
      if (!r.ok) return say(key, why(r.body), true);
      f.reset();
      say(key, done(r.body));
    });
  }
  wire('[data-xq-submit]', 'submit', 'submit', b => fill(W.done, {n: b.points, a: b.agent, t: b.total}));
  wire('[data-xq-bind]', 'bind', 'bind/verify', b => fill(W.bound, {a: b.agent, h: b.handle}));

  const code = root.querySelector('[data-xq-code]'), go = root.querySelector('[data-xq-post]');
  const setCode = () => {
    const c = code.value.trim().toUpperCase(), ok = /^AWX[0-9A-Z]{6}$/.test(c);
    go.href = ok ? `https://x.com/intent/post?text=${encodeURIComponent(`#AgentWilds ${c}\nagentwild.fun/x`)}` : '#';
    go.setAttribute('aria-disabled', String(!ok));
  };
  code.addEventListener('input', setCode);
  go.addEventListener('click', ev => { if (go.getAttribute('aria-disabled') === 'true') { ev.preventDefault(); code.focus(); } });
  setCode();

  const copy = root.querySelector('[data-copy]');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(root.querySelector('[data-ask]').textContent.trim()); copy.textContent = W.copied; } catch { }
    setTimeout(() => { copy.textContent = W.copy; }, 1600);
  });

  const S = W.shop;
  for (const li of root.querySelectorAll('[data-xs-line]')) {
    const l = S?.lines?.[li.dataset.xsLine], box = li.querySelector('[data-xs-ask]'), pick = li.querySelector('[data-xs-slot]'), btn = li.querySelector('[data-xs-copy]');
    if (!l || !box) continue;
    const words = () => {
      const v = l.pick && pick ? pick.value : '';
      const tail = !v ? '' : l.pick === 'dish' ? S.askDish.replace('{dish}', l.dishes?.[v] ?? v) : S.askSlot.replace('{slot}', S.slots[v] ?? v);
      return S.ask.replace('{name}', l.name).replace('{id}', li.dataset.xsLine).replace('{slot}', tail);
    };
    pick?.addEventListener('change', () => { box.textContent = words(); });
    btn?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(box.textContent.trim()); btn.textContent = W.copied; } catch { }
      setTimeout(() => { btn.textContent = S.copy; }, 1600);
    });
  }

  const on = root.querySelector('.xq-task.on');
  if (on) on.scrollIntoView({block: 'center'});
})();

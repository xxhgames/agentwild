(() => {
  const box = document.querySelector('[data-quest]');
  if (!box) return;
  const msg = document.querySelector('[data-msg]'), steps = [...box.querySelectorAll('[data-step]')];
  let code = null, agent = null;
  const why = body => (box.dataset.lang === 'zh' && body.error_zh) || [body.error, body.hint].filter(Boolean).join(' · ') || 'Error';
  const say = (text, bad = false) => { msg.textContent = text || ''; msg.classList.toggle('bad', bad); };
  const call = (path, body) => fetch(`/api/v1/world/social/${path}`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
    .then(async r => ({ok: r.ok, body: await r.json().catch(() => ({}))}));
  const open = n => steps.forEach((s, i) => { s.hidden = i > n; s.classList.toggle('done', i === 0 && n > 0); });
  box.querySelector('[data-start]').addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = ev.currentTarget, name = f.agent.value.trim().replace(/\.ai$/i, '');
    if (!name) return;
    f.querySelector('button').disabled = true;
    say(box.dataset.busy);
    const r = await call('start', {agent: name, lang: box.dataset.lang}).catch(() => ({ok: false, body: {}}));
    f.querySelector('button').disabled = false;
    if (!r.ok) return say(why(r.body), true);
    ({code, agent} = r.body);
    box.querySelector('[data-text]').textContent = r.body.text;
    box.querySelector('[data-post]').href = r.body.post;
    say('');
    open(4);
  });
  box.querySelector('[data-verify]').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!code) return;
    const f = ev.currentTarget;
    f.querySelector('button').disabled = true;
    say(box.dataset.busy);
    const r = await call('verify', {code, url: f.url.value.trim()}).catch(() => ({ok: false, body: {}}));
    f.querySelector('button').disabled = false;
    if (!r.ok) return say(why(r.body), true);
    say('');
    box.hidden = true;
    const done = document.querySelector('[data-result]');
    done.querySelector('[data-result-title]').textContent = box.dataset.done.replace('{a}', String(agent)[0] === '~' ? String(agent).slice(1) : `${agent}.ai`);
    done.querySelector('[data-result-watch]').href = `/?follow=${encodeURIComponent(agent)}&lang=${box.dataset.lang}`;
    done.hidden = false;
  });
})();

(() => {
  const form = document.querySelector('[data-envoy-apply]');
  if (!form) return;
  const T = JSON.parse(form.dataset.t), zh = form.dataset.lang === 'zh';
  const msg = form.querySelector('[data-ea-msg]'), list = form.querySelector('[data-thumbs]'), files = form.querySelector('[data-files]');
  const add = files.closest('.ea-add'), statusBox = form.querySelector('[data-ea-status]');
  const MAX = 3, SIDE = 1600;
  const shots = [];
  const say = (text, bad = false) => { msg.textContent = text || ''; msg.classList.toggle('bad', bad); };
  const why = body => (zh && body.error_zh) || [body.error, body.hint].filter(Boolean).join(' · ') || 'Error';
  const fill = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  const agentName = () => form.agent.value.trim().replace(/\.ai$/i, '');

  async function shrink(file) {
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
    {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85);
    }
  }
  function drawThumbs() {
    list.innerHTML = shots.map((s, i) => `<li><img src="${s}" alt=""><button type="button" data-drop="${i}">${T.remove}</button></li>`).join('');
    add.hidden = shots.length >= MAX;
  }
  files.addEventListener('change', async () => {
    for (const f of [...files.files].slice(0, MAX - shots.length)) {
      try { shots.push(await shrink(f)); } catch { say(T.bad, true); }
    }
    files.value = '';
    drawThumbs();
  });
  list.addEventListener('click', ev => {
    const b = ev.target.closest('[data-drop]');
    if (!b) return;
    shots.splice(Number(b.dataset.drop), 1);
    drawThumbs();
  });

  const when = s => s.slice(0, 16).replace('T', ' ');
  async function check(name, quiet = false) {
    const r = await fetch(`/api/v1/world/envoy/apply?agent=${encodeURIComponent(name)}`, {cache: 'no-store'}).then(async x => ({ok: x.ok, body: await x.json().catch(() => ({}))})).catch(() => ({ok: false, body: {}}));
    if (!r.ok) { if (!quiet) say(why(r.body), true); return; }
    const a = r.body.applications || [];
    statusBox.hidden = false;
    statusBox.innerHTML = r.body.lion && !a.length ? `<li class="approved"><b>${fill(T.lion, {agent: r.body.agent})}</b></li>`
      : a.length ? a.map(x => `<li class="${x.status}"><b>#${x.id} ${T.st[x.status]}</b><span>${when(x.at)}</span>${x.reply ? `<p>${x.reply.replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]))}</p>` : ''}</li>`).join('')
        : `<li><span>${T.none}</span></li>`;
    if (!quiet) say('');
  }
  form.querySelector('[data-check]').addEventListener('click', () => { const n = agentName(); if (!n) { say(T.needAgent, true); form.agent.focus(); return; } check(n); });

  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const name = agentName(), channels = [...form.querySelectorAll('[name="channels"]:checked')].map(x => x.value);
    if (!name) { say(T.needAgent, true); form.agent.focus(); return; }
    if (!channels.length) { say(T.needCh, true); return; }
    if (!shots.length) { say(T.needShot, true); return; }
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    say(T.busy);
    const body = {agent: name, channels, link: form.link.value.trim(), handle: form.handle.value.trim(), note: form.note.value.trim(), shots};
    const r = await fetch('/api/v1/world/envoy/apply', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
      .then(async x => ({ok: x.ok, body: await x.json().catch(() => ({}))})).catch(() => ({ok: false, body: {}}));
    btn.disabled = false;
    if (!r.ok) { say(why(r.body), true); return; }
    say(fill(T.done, {agent: r.body.application.agent}));
    shots.length = 0;
    drawThumbs();
    for (const x of form.querySelectorAll('input:not([type="file"]):not([name="agent"]), textarea')) { if (x.type === 'checkbox') x.checked = false; else x.value = ''; }
    check(name, true);
  });
})();

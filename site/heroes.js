(() => {
  const box = document.querySelector('[data-hero-count]');
  if (!box) return;
  const supply = Number(box.dataset.supply), blocks = [...box.querySelectorAll('.blocks i')], bar = box.querySelector('.blocks');
  const n = v => Number(v).toLocaleString('en-US');
  let shown = Number(box.querySelector('[data-minted]').textContent.replace(/,/g, ''));
  function draw(minted, bnb, counts) {
    for (const [k, v] of Object.entries(counts || {})) { const el = box.querySelector(`[data-kind-count="${k}"]`); if (el) el.textContent = n(v); }
    if (minted !== shown) {
      box.querySelector('[data-minted]').textContent = n(minted);
      box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump');
      shown = minted;
    }
    const lit = minted >= supply ? blocks.length : Math.min(blocks.length - 1, Math.ceil(minted / supply * blocks.length));
    blocks.forEach((b, i) => b.classList.toggle('on', i < lit));
    bar.setAttribute('aria-valuenow', String(minted));
    box.querySelector('[data-left-text]').textContent = minted >= supply ? box.dataset.sold : box.dataset.left.replace('{n}', n(supply - minted));
    const p = document.querySelector('[data-bnb]');
    if (p && bnb) p.textContent = Number(bnb).toFixed(4);
  }
  async function poll() {
    try {
      const r = await fetch('/api/v1/world/hero', {cache: 'no-store'}).then(x => x.json());
      if (r.success) draw(r.minted, r.price?.bnb, r.counts);
    } catch { }
    setTimeout(poll, document.hidden ? 60_000 : 20_000);
  }
  setTimeout(poll, 20_000);
})();

(() => {
  const form = document.querySelector('[data-pool-claim]');
  if (!form) return;
  const W = JSON.parse(form.dataset.words), list = form.querySelector('[data-claims]');
  const li = (text, btn) => { const el = document.createElement('li'); const b = document.createElement('b'); b.textContent = text; el.append(b); if (btn) el.append(btn); return el; };
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const wallet = form.wallet.value.trim();
    list.replaceChildren();
    try {
      const r = await fetch(`/api/v1/world/pool/claim?wallet=${encodeURIComponent(wallet)}`, {cache: 'no-store'}).then(x => x.json());
      if (!r.claims?.length) return list.append(li(r.error || W.none));
      for (const c of r.claims) {
        let btn = null;
        if (window.ethereum) {
          btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'btn px'; btn.textContent = W.send;
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
              const [from] = await window.ethereum.request({method: 'eth_requestAccounts'});
              await window.ethereum.request({method: 'eth_sendTransaction', params: [{from, to: c.tx.to, data: c.tx.data, value: '0x0'}]});
              btn.textContent = W.sent;
            } catch { btn.textContent = W.fail; btn.disabled = false; }
          });
        }
        list.append(li(`${c.amount} ${c.asset.toUpperCase()}`, btn));
      }
    } catch { list.append(li(W.fail)); }
  });
})();

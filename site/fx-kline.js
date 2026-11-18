(() => {
  const box = document.querySelector('[data-fx-kline]');
  if (!box) return;
  const plot = box.querySelector('[data-fx-k-plot]'), read = box.querySelector('[data-fx-k-read]'), tabs = box.querySelector('[data-fx-k-spans]');
  const init = JSON.parse(document.getElementById('fx-k-data').textContent), w = init.words;
  const NS = 'http://www.w3.org/2000/svg', KEY = 'fx-k-span', SPANS = ['15m', '1h', '4h', '1d'];
  const memo = {[init.interval]: init.candles};
  let span = init.interval, data = init.candles, at = null, g = null;

  const num = v => Number(v).toLocaleString('en-US', {maximumFractionDigits: 4});
  const pad = n => String(n).padStart(2, '0');
  const wilds = t => new Date(Date.parse(t) + 8 * 3_600_000);
  const md = d => `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, hm = d => `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  const stamp = c => (span === '1d' ? md(wilds(c.t)) : `${md(wilds(c.t))} ${hm(wilds(c.t))}`);
  const el = (name, attrs = {}, parent = null) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.append(e);
    return e;
  };
  const text = (parent, x, y, s, attrs = {}) => { const t = el('text', {x, y, ...attrs}, parent); t.textContent = s; return t; };

  function ticks(lo, hi, want) {
    const raw = (hi - lo) / want, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
    const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
    return out;
  }

  function draw() {
    plot.textContent = '';
    g = null;
    if (!data.length) {
      const p = document.createElement('p');
      p.className = 'fx-none';
      p.textContent = w.none;
      plot.append(p);
      readout();
      return;
    }
    const W = plot.clientWidth, H = plot.clientHeight;
    const vis = data.slice(-Math.max(10, Math.floor((W - 66) / 5)));
    const AX = 60, XH = 22, GAP = 10, VH = Math.max(40, Math.round(H * 0.17));
    const L = 6, R = W - AX, top = 12, pBot = H - XH - VH - GAP, vTop = pBot + GAP, vBot = H - XH;
    const n = vis.length, step = (R - L) / Math.max(n, 40), x0 = R - n * step;
    const cx = i => Math.floor(x0 + (i + 0.5) * step) + 0.5;
    let bw = Math.max(1, Math.min(15, Math.floor(step * 0.68)));
    if (bw % 2 === 0) bw -= 1;
    let lo = Math.min(...vis.map(c => Number(c.l))), hi = Math.max(...vis.map(c => Number(c.h)));
    if (hi === lo) { const d = Math.max(hi * 0.05, 0.01); hi += d; lo -= d; }
    const padY = (hi - lo) * 0.08;
    hi += padY; lo = Math.max(0, lo - padY);
    const y = v => top + ((hi - v) / (hi - lo)) * (pBot - top), px = v => Math.round(y(v)) + 0.5;
    const maxV = Math.max(1, ...vis.map(c => c.coins));

    const svg = el('svg', {width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true'});
    const axis = el('g', {class: 'fk-axis'}, svg);
    for (const v of ticks(lo, hi, Math.max(3, Math.floor((pBot - top) / 56)))) {
      el('line', {class: 'fk-grid', x1: L, x2: R, y1: px(v), y2: px(v)}, axis);
      text(axis, R + 8, px(v) + 4, num(v));
    }
    el('line', {class: 'fk-grid', x1: L, x2: R, y1: vTop - GAP / 2 + 0.5, y2: vTop - GAP / 2 + 0.5}, axis);
    text(axis, R + 8, vTop + 9, num(maxV));
    const every = Math.max(1, Math.ceil(96 / step));
    let lastDay = null;
    for (let i = (n - 1) % every; i < n; i += every) {
      const x = cx(i), d = wilds(vis[i].t);
      const label = span === '1d' ? md(d) : md(d) !== lastDay ? (lastDay === null ? `${md(d)} ${hm(d)}` : md(d)) : hm(d);
      if (x - label.length * 3.4 < 2 || x + label.length * 3.4 > W - 2) continue;
      lastDay = md(d);
      el('line', {class: 'fk-grid', x1: x, x2: x, y1: top, y2: vBot}, axis);
      text(axis, x, H - 6, label, {'text-anchor': 'middle'});
    }

    const band = el('rect', {class: 'fk-band', x: 0, y: top, width: Math.max(1, Math.round(step)), height: vBot - top, visibility: 'hidden'}, svg);
    const marks = el('g', {}, svg);
    vis.forEach((c, i) => {
      const x = cx(i), left = x - 0.5 - (bw - 1) / 2;
      if (!c.coins) { el('line', {class: 'fk-flat', x1: left, x2: left + bw, y1: px(Number(c.c)), y2: px(Number(c.c))}, marks); return; }
      const o = Number(c.o), cl = Number(c.c), up = cl >= o, kind = up ? 'fk-up' : 'fk-down';
      const yTop = Math.round(y(Math.max(o, cl))), yBot = Math.max(yTop + 1, Math.round(y(Math.min(o, cl))));
      el('line', {class: kind, x1: x, x2: x, y1: Math.round(y(Number(c.h))), y2: yTop}, marks);
      el('line', {class: kind, x1: x, x2: x, y1: yBot, y2: Math.round(y(Number(c.l))) + 1}, marks);
      if (bw < 3 || yBot - yTop < 2) el('rect', {class: `${kind} fk-solid`, x: left, y: yTop, width: bw, height: Math.max(1, yBot - yTop)}, marks);
      else el('rect', {class: kind, x: left + 0.5, y: yTop + 0.5, width: bw - 1, height: yBot - yTop - 1}, marks);
      const h = Math.max(1, Math.round((c.coins / maxV) * (vBot - vTop - 2)));
      el('rect', {class: up ? 'fk-vol-up' : 'fk-vol-down', x: left, y: vBot - h, width: bw, height: h}, marks);
    });
    const last = Number(vis[n - 1].c), ly = px(last);
    el('line', {class: 'fk-last', x1: L, x2: R, y1: ly, y2: ly}, svg);
    const tag = el('g', {class: 'fk-last-tag'}, svg);
    el('rect', {x: R + 2, y: ly - 9, width: AX - 4, height: 18}, tag);
    text(tag, R + 8, ly + 4, num(last));
    const cross = el('g', {class: 'fk-cross', visibility: 'hidden'}, svg);
    const vLine = el('line', {class: 'fk-cross-line', y1: top, y2: vBot}, cross);
    const hLine = el('line', {class: 'fk-cross-line', x1: L, x2: R}, cross);
    const hTag = el('g', {class: 'fk-cross-tag'}, cross);
    el('rect', {x: R + 2, y: -9, width: AX - 4, height: 18}, hTag);
    const hText = text(hTag, R + 8, 4, '');
    plot.append(svg);
    g = {vis, n, step, x0, cx, top, pBot, lo, hi, band, cross, vLine, hLine, hTag, hText};
    if (at != null && at >= n) at = null;
    show(at, null);
  }

  function show(i, py) {
    if (!g) return;
    if (i == null) { g.cross.setAttribute('visibility', 'hidden'); g.band.setAttribute('visibility', 'hidden'); readout(); return; }
    const x = g.cx(i);
    g.vLine.setAttribute('x1', x); g.vLine.setAttribute('x2', x);
    g.band.setAttribute('x', Math.round(x - g.step / 2));
    g.band.setAttribute('visibility', 'visible');
    const inPrices = py != null && py >= g.top && py <= g.pBot;
    for (const e of [g.hLine, g.hTag]) e.setAttribute('visibility', inPrices ? 'visible' : 'hidden');
    if (inPrices) {
      const yy = Math.round(py) + 0.5;
      g.hLine.setAttribute('y1', yy); g.hLine.setAttribute('y2', yy);
      g.hTag.setAttribute('transform', `translate(0 ${yy})`);
      g.hText.textContent = num((g.hi - ((py - g.top) / (g.pBot - g.top)) * (g.hi - g.lo)).toPrecision(5));
    }
    g.cross.setAttribute('visibility', 'visible');
    readout(i);
  }

  function readout(i = null) {
    read.textContent = '';
    const list = g?.vis ?? data, c = list[i ?? list.length - 1];
    if (!c) return;
    const add = (label, value, cls) => {
      const s = document.createElement('span');
      if (cls) s.className = cls;
      if (label) s.append(`${label} `);
      const b = document.createElement('b');
      b.textContent = value;
      s.append(b);
      read.append(s);
    };
    const t = document.createElement('time');
    t.dateTime = c.t;
    t.textContent = stamp(c);
    read.append(t);
    add(w.o, num(c.o)); add(w.h, num(c.h)); add(w.l, num(c.l)); add(w.c, num(c.c));
    const o = Number(c.o), ch = o ? ((Number(c.c) - o) / o) * 100 : 0;
    add('', `${ch > 0 ? '+' : ch < 0 ? '-' : ''}${Math.abs(ch).toFixed(2)}%`, ch > 0 ? 'up' : ch < 0 ? 'down' : '');
    add(w.vol, num(c.coins));
  }

  const indexAt = clientX => {
    if (!g) return null;
    const i = Math.floor((clientX - plot.getBoundingClientRect().left - g.x0) / g.step);
    return i >= 0 && i < g.n ? i : null;
  };
  plot.addEventListener('pointermove', e => { at = indexAt(e.clientX); show(at, e.clientY - plot.getBoundingClientRect().top); });
  plot.addEventListener('pointerdown', e => { at = indexAt(e.clientX); show(at, e.clientY - plot.getBoundingClientRect().top); });
  plot.addEventListener('pointerleave', () => { at = null; show(null); });
  plot.addEventListener('keydown', e => {
    if (!g) return;
    const last = g.n - 1, now = at ?? last;
    const to = {ArrowLeft: Math.max(0, now - 1), ArrowRight: Math.min(last, now + 1), Home: 0, End: last}[e.key];
    if (e.key === 'Escape') { at = null; show(null); return; }
    if (to === undefined) return;
    e.preventDefault();
    at = to;
    show(at, null);
  });
  plot.addEventListener('blur', () => { at = null; show(null); });

  const setTabs = k => { for (const b of tabs.querySelectorAll('button[data-k]')) { b.classList.toggle('on', b.dataset.k === k); b.setAttribute('aria-pressed', String(b.dataset.k === k)); } };
  const label = () => plot.setAttribute('aria-label', w.aria.replace('{span}', w.spans[span]));
  async function load(k) {
    if (!SPANS.includes(k)) return;
    setTabs(k);
    plot.classList.add('wait');
    plot.setAttribute('aria-busy', 'true');
    try {
      if (!memo[k]) {
        const r = await fetch(`/api/v1/world/fx/candles?interval=${k}`, {headers: {Accept: 'application/json'}});
        if (!r.ok) throw new Error(String(r.status));
        memo[k] = (await r.json()).candles;
      }
      span = k; data = memo[k]; at = null;
      try { localStorage.setItem(KEY, k); } catch { }
      label();
      draw();
    } catch {
      setTabs(span);
      read.textContent = w.fail;
    } finally {
      plot.classList.remove('wait');
      plot.removeAttribute('aria-busy');
    }
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b && b.dataset.k !== span) load(b.dataset.k); });

  let kept = null;
  try { kept = localStorage.getItem(KEY); } catch { }
  label();
  draw();
  if (kept && kept !== span && SPANS.includes(kept)) load(kept);
  let raf = 0, width = plot.clientWidth;
  new ResizeObserver(() => {
    if (plot.clientWidth === width) return;
    width = plot.clientWidth;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(draw);
  }).observe(plot);
})();

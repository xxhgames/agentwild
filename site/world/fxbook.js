const root = document.querySelector('.wild'), stage = root?.querySelector('.wild-stage'), top = stage?.querySelector('.wild-top');
const WT = (() => { try { return JSON.parse(document.getElementById('wild-text')?.textContent || '{}'); } catch { return {}; } })();
const ZH = WT.lang === 'zh';
const T = ZH ? {title: '金币交易所', price: '价格 BOLT', qty: '金币', last: '最新成交', noAsks: '暂无卖单', noBids: '暂无买单', open: '打开交易所'}
  : {title: 'Coin Exchange', price: 'Price BOLT', qty: 'Coins', last: 'Last price', noAsks: 'No sell orders', noBids: 'No buy orders', open: 'Open the exchange'};
const ROWS = 5;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const price = v => Number(v).toLocaleString('en-US', {maximumFractionDigits: 4});
const coins = n => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)}k` : n.toLocaleString('en-US'));

if (stage && top) {
  const box = el('a', 'wild-fxbook px');
  box.href = `/exchange?lang=${ZH ? 'zh' : 'en'}`;
  box.setAttribute('aria-label', `${T.title}: ${T.open}`);
  const head = el('div', 'fxb-head'); head.append(el('b', '', T.title), el('i', 'fxb-go'));
  const cols = el('div', 'fxb-cols'); cols.append(el('span', '', T.price), el('span', '', T.qty));
  const asks = el('ol', 'fxb-side fxb-ask'), mid = el('div', 'fxb-mid'), bids = el('ol', 'fxb-side fxb-bid');
  box.append(head, cols, asks, mid, bids);
  box.hidden = true;
  stage.append(box);

  const side = (ol, list, none, most) => {
    ol.replaceChildren(...(list.length ? list.map(o => {
      const li = el('li'), bar = el('i', 'fxb-bar');
      bar.style.width = `${Math.max(4, Math.round(o.qty / most * 100))}%`;
      li.append(bar, el('b', '', price(o.price)), el('span', '', coins(o.qty)));
      return li;
    }) : [el('li', 'fxb-none', none)]));
  };
  let last = null;
  function draw(book) {
    const a = (book.asks ?? []).slice(0, ROWS), b = (book.bids ?? []).slice(0, ROWS);
    const most = Math.max(1, ...a.map(o => o.qty), ...b.map(o => o.qty));
    side(asks, [...a].reverse(), T.noAsks, most);
    side(bids, b, T.noBids, most);
    mid.replaceChildren();
    mid.classList.toggle('empty', book.last_price == null);
    if (book.last_price != null) {
      const v = el('b', 'fxb-last', price(book.last_price));
      if (last != null && Number(book.last_price) !== last) v.classList.add(Number(book.last_price) > last ? 'up' : 'down');
      mid.append(v, el('span', '', T.last));
      last = Number(book.last_price);
    }
    box.hidden = false;
    place();
  }
  function place() {
    const s = stage.getBoundingClientRect(), t = top.getBoundingClientRect();
    const y = Math.round(t.bottom - s.top + 10), room = s.height - y - 200;
    box.style.top = `${y}px`;
    box.style.maxHeight = `${Math.max(0, room)}px`;
    box.classList.toggle('tight', room < 150);
  }
  new ResizeObserver(place).observe(top);
  new ResizeObserver(place).observe(stage);
  let timer = 0;
  async function read() {
    clearTimeout(timer);
    if (document.visibilityState === 'visible') {
      try { const r = await fetch('/api/v1/world/fx', {headers: {Accept: 'application/json'}}); if (r.ok) draw(await r.json()); } catch { }
    }
    timer = setTimeout(read, 20_000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') read(); });
  read();
}

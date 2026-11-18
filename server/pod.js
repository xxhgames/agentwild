import {readFileSync, writeFileSync, renameSync} from 'node:fs';

export function createPod({url, fetcher = (...a) => fetch(...a), every = 30_000, file = null, log = () => {}}) {
  let snap = null, markets = {}, rune = null;
  if (file) try { ({snap = null, markets = {}, rune = null} = JSON.parse(readFileSync(file, 'utf8'))); } catch { }
  const keep = () => {
    if (!file) return;
    try { writeFileSync(file + '.tmp', JSON.stringify({snap, markets, rune})); renameSync(file + '.tmp', file); } catch (e) { log(`pod keep: ${e.message}`); }
  };
  const get = path => fetcher(`${url}${path}`, {signal: AbortSignal.timeout(10_000), headers: {Accept: 'application/json'}});
  async function refreshMarkets() {
    try {
      const r = await get('/pod/api/market');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const next = {};
      for (const [track, x] of Object.entries((await r.json()).markets ?? {})) {
        if (!x.open) continue;
        try {
          const v = await get(`/pod/api/market/${track}`);
          if (!v.ok) throw new Error(`HTTP ${v.status}`);
          next[track] = await v.json();
        } catch (e) { log(`pod market ${track}: ${e.message}`); if (markets[track]) next[track] = markets[track]; }
      }
      markets = next;
    } catch (e) { log(`pod markets: ${e.message}`); }
  }
  async function refreshRune() {
    try {
      const r = await get('/pod/api/rune');
      if (r.status === 404) { rune = null; return; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      rune = await r.json();
    } catch (e) { log(`pod rune: ${e.message}`); }
  }
  async function refresh() {
    await Promise.all([refreshMarkets(), refreshRune()]);
    try {
      const r = await get('/pod/api/overview');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      snap = await r.json();
    } catch (e) { log(`pod overview: ${e.message}`); }
    keep();
    return snapshot();
  }
  const snapshot = () => (snap ? {...snap, markets, rune} : null);
  const timer = every ? setInterval(refresh, every) : null;
  timer?.unref();
  refresh();
  return {snapshot, refresh, stop: () => clearInterval(timer)};
}

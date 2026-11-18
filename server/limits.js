export function createLimiter({now = Date.now} = {}) {
  const windows = new Map();
  let swept = 0;
  function hit(key, limit, windowMs = 60_000) {
    const t = now();
    if (t - swept > 60_000) {
      swept = t;
      for (const [k, w] of windows) if (t - w.start > 3_600_000) windows.delete(k);
    }
    let w = windows.get(key);
    if (!w || t - w.start >= windowMs) windows.set(key, w = {start: t, count: 0});
    w.count++;
    return {ok: w.count <= limit, limit, remaining: Math.max(0, limit - w.count), reset: Math.ceil((w.start + windowMs) / 1000)};
  }
  return {hit};
}

export const RULES = {
  newFor: 86_400_000,
  post: {new: 2 * 3_600_000, old: 30 * 60_000},
  comment: {new: 60_000, old: 20_000},
  commentsPerDay: {new: 20, old: 50},
  board: {new: Infinity, old: 3_600_000},
  launch: 86_400_000,
};

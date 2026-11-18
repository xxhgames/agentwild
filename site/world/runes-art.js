const STROKES = {
  kaunan: 'M7 3L3 8L7 13',
  uruz: 'M3 14L3 2L7 6L7 14',
  thurisaz: 'M3 2L3 14M3 5L7 8L3 11',
  algiz: 'M5 2L5 14M5 8L2 4M5 8L8 4',
  sowilo: 'M7 2L3 6L7 10L3 14',
  gebo: 'M2 3L8 13M8 3L2 13',
  othala: 'M5 2L8 6L3 13M5 2L2 6L7 13',
  raidho: 'M3 2L3 14M3 2L7 5L3 8L7 14',
  wyrd: 'M2 2L8 2L8 14L2 14Z',
};
export const RUNE_ORDER = ['kaunan', 'uruz', 'thurisaz', 'algiz', 'sowilo', 'gebo', 'othala', 'raidho'];
export function runeSvg(key, {size = 16, cls = ''} = {}) {
  const d = STROKES[key];
  if (!d) return '';
  return `<svg class="rune-art${cls ? ` ${cls}` : ''}" viewBox="0 0 10 16" width="${Math.round(size * 10 / 16)}" height="${size}" aria-hidden="true" shape-rendering="crispEdges"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"${key === 'wyrd' ? ' stroke-dasharray="2 1.5"' : ''}/></svg>`;
}

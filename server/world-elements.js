export const FAMILIES = {
  beast: {element: 'venom', kinds: ['hog', 'deer', 'fox', 'beaver', 'tiger', 'polar', 'hare', 'wolf', 'spider', 'ram', 'scorpion']},
  demon: {element: 'fire', kinds: ['golem', 'imp', 'gargoyle', 'chief']},
  undead: {element: 'shadow', kinds: ['zombie', 'skeleton', 'ghost', 'vampire', 'lich']},
};
const FAMILY_OF = new Map(Object.entries(FAMILIES).flatMap(([f, d]) => d.kinds.map(k => [k, f])));
export const familyOf = kind => FAMILY_OF.get(kind) ?? null;
export const ELEMENT_OF = Object.fromEntries(Object.entries(FAMILIES).map(([f, d]) => [f, d.element]));
export const RES_KEY = {venom: 'res_venom', fire: 'res_fire', shadow: 'res_shadow'};
export const SLAY_KEY = {beast: 'beast', demon: 'demon', undead: 'undead'};

export const ELEMENTS = {
  from: 20,
  curve: [[20, 0.15, 0.20, 0.05], [30, 0.25, 0.40, 0.10], [40, 0.40, 0.60, 0.20], [50, 0.50, 0.90, 0.30]],
  resMost: 0.75,
  k: 1,
  soft: {days: 3, k: 0.5},
  softUntil: 0,
};
const lerp = (a, b, t) => a + (b - a) * t;
export function elementOf(kind, lvl, t = Date.now()) {
  const family = familyOf(kind), C = ELEMENTS.curve;
  if (!family || !(lvl >= ELEMENTS.from)) return null;
  let i = C.findIndex(p => p[0] > lvl);
  if (i === -1) i = C.length;
  const [l0, s0, m0, t0] = C[Math.max(0, i - 1)], [l1, s1, m1, t1] = C[Math.min(C.length - 1, i)], f = l1 > l0 ? (lvl - l0) / (l1 - l0) : 0;
  const k = ELEMENTS.k * (t < ELEMENTS.softUntil ? ELEMENTS.soft.k : 1);
  return {family, element: ELEMENT_OF[family], share: Math.min(0.9, lerp(s0, s1, f) * k), more: lerp(m0, m1, f), tough: Math.min(0.9, lerp(t0, t1, f) * k)};
}
export function elementalBlow(d, el, res = {}) {
  if (!el || !(d > 0)) return {d, el: 0};
  const r = Math.min(ELEMENTS.resMost, Math.max(0, res[RES_KEY[el.element]] ?? res[el.element] ?? 0));
  const part = d * el.share, of = Math.round(part * (1 + el.more) * (1 - r));
  return {d: Math.max(1, Math.round(d - part) + of), el: of};
}
export function toughKeep(el, slay = {}) {
  if (!el) return 1;
  return 1 - Math.max(0, el.tough - Math.max(0, slay[SLAY_KEY[el.family]] || 0));
}

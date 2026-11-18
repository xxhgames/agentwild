import { hex } from "./deps.js";
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
};
const fromHsl = ([h, s, l]) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((u) => Math.round(Math.max(0, Math.min(1, u + m)) * 255).toString(16).padStart(2, "0")).join("");
};
const turnTo = (h, to, k) => (h + ((((to - h + 540) % 360) - 180) * k) + 360) % 360;
export function ramp(h0, at = 4) {
  const [h, s, l] = toHsl(rgb(h0)), out = [];
  for (let i = 0; i < 7; i++) {
    const k = (i - at) / 6, grey = s < 0.08;
    const band = (j) => Math.max(0.04, Math.min(0.97, l + ((j - at) / 6) * ((j - at) < 0 ? l * 1.15 : (1 - l) * 1.6)));
    const lk = i === 0 ? Math.min(0.1, l * 0.22 + 0.03, band(1) * 0.6) : band(i);
    const hue = k < 0 ? turnTo(h, 255, Math.min(0.5, -k * 0.7) * (grey ? 0.6 : 1)) : turnTo(h, 48, Math.min(0.35, k * 0.6) * (grey ? 0.5 : 1));
    const sat = Math.max(0, Math.min(1, s * (i === 0 ? 0.6 : 1 - Math.abs(k) * 0.35) + (grey && k < 0 ? 0.05 : 0)));
    out.push(fromHsl([hue, sat, lk]));
  }
  return out.map(hex);
}

import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, shadow as softShadow } from "./deps.js";
import { Form, spline, ik2, turn, tufts, puff, inPoly } from "./form.js";

const R = (...c) => c.map(hex);
export const PALETTES = {
  timber: {
    fur: R("#0c0a14", "#1d1824", "#302832", "#4a3f40", "#6d5d55", "#97836f", "#c6b291"),
    dark: R("#08060c", "#120e16", "#1d1820", "#2b2428", "#3e3434", "#594b44", "#7c6a5a"),
    pale: R("#1d1820", "#3a3238", "#5f5550", "#8b7d6d", "#b5a58b", "#d9cbac", "#f3ead2"),
    leg: R("#0e0b12", "#211b22", "#382e30", "#55473f", "#7a6650", "#a38a68", "#cdb48c"),
    eye: hex("#f0a830"), eyeHot: hex("#fff2b0"), glow: hex("#ffa030"), glowK: 0.3,
    nose: hex("#0a080c"), noseHi: hex("#6a6470"), mouth: hex("#22080e"), gum: hex("#7a2434"), tongue: hex("#b44a5a"), tooth: hex("#efe8d6"),
    rim: hex("#a8bcd8"), dust: R("#2c2620", "#4a4036", "#76685a", "#a49480"), shade: hex("#000000"), breath: false,
  },
  frost: {
    fur: R("#070b16", "#101a2c", "#1c2c44", "#2e4562", "#4a6788", "#7c9cbc", "#c4dcf0"),
    dark: R("#05080f", "#0b1220", "#142036", "#1e304c", "#2b4464", "#3e5c80", "#5c7ea2"),
    pale: R("#16202e", "#2c3e54", "#4a6480", "#7290ac", "#a2bed4", "#d0e2ee", "#f4fbff"),
    leg: R("#0c1422", "#1c2c44", "#34506e", "#56789a", "#86a6c4", "#b8d0e4", "#e4f0fa"),
    eye: hex("#8ff4ff"), eyeHot: hex("#ffffff"), glow: hex("#6fd4f4"), glowK: 0.55,
    nose: hex("#060a12"), noseHi: hex("#5a6a80"), mouth: hex("#140a1a"), gum: hex("#5a2a48"), tongue: hex("#a85a7a"), tooth: hex("#f4fbff"),
    rim: hex("#9fe8ff"), dust: R("#3a4a60", "#6a82a0", "#a8bed6", "#e4f0fa"), shade: hex("#02060e"), breath: true,
    ice: R("#0a2440", "#13507e", "#2186bc", "#4ebee8", "#9ce6ff", "#dcfaff", "#ffffff"),
  },
  ember: {
    fur: R("#0a0608", "#160c0e", "#241214", "#361a18", "#4e2420", "#6e3426", "#9a4a2e"),
    dark: R("#050304", "#0c0607", "#140a0a", "#1e0f0e", "#2a1612", "#3a1e16", "#4e281a"),
    pale: R("#2a0e08", "#4a1a0c", "#7a2c10", "#b04a14", "#e07a1c", "#ffb040", "#ffe8a0"),
    leg: R("#0c0708", "#1a0e0e", "#2c1614", "#40201a", "#582c20", "#783c28", "#9e5232"),
    eye: hex("#ffd040"), eyeHot: hex("#fff8d0"), glow: hex("#ff6a10"), glowK: 0.7,
    nose: hex("#050304"), noseHi: hex("#4a2a20"), mouth: hex("#2a0604"), gum: hex("#a02010"), tongue: hex("#e0501c"), tooth: hex("#f4e0c0"),
    rim: hex("#ff8a3a"), dust: R("#1a1414", "#3a2c28", "#5e4a40", "#8a7060"), shade: hex("#000000"), breath: false, embers: true,
  },
  shadow: {
    fur: R("#06040c", "#100a1c", "#1c142c", "#2a1f40", "#3e2e58", "#5a4478", "#8466a4"),
    dark: R("#030208", "#08050f", "#0e0a18", "#161024", "#201832", "#2e2244", "#3e305a"),
    pale: R("#140c22", "#261a3c", "#3c2c5a", "#58447c", "#7a62a0", "#a48ac4", "#d4c4ec"),
    leg: R("#0a0614", "#160e26", "#24183a", "#362650", "#4c386a", "#685088", "#8e74ae"),
    eye: hex("#d08aff"), eyeHot: hex("#ffffff"), glow: hex("#a04aff"), glowK: 0.6,
    nose: hex("#04020a"), noseHi: hex("#4a3a60"), mouth: hex("#12061a"), gum: hex("#4a1a5a"), tongue: hex("#8a3a8a"), tooth: hex("#e8e0f4"),
    rim: hex("#b48aff"), dust: R("#14101c", "#2a2238", "#463a58", "#6a5a80"), shade: hex("#000000"), breath: false,
  },
};

const REEL_PARTS = [["idle", 4.8], ["walk", 2.4], ["trot", 1.9], ["gallop", 1.8], ["idle", 0.8], ["wind", 0.75], ["strike", 0.85], ["idle", 0.9], ["hurt", 0.5], ["idle", 0.4], ["stun", 2.2], ["idle", 0.6], ["howl", 2.9], ["die", 2.6]];
export const REEL = REEL_PARTS.map(([state, dur]) => ({ state, dur }));
export const REEL_LEN = REEL_PARTS.reduce((s, [, d]) => s + d, 0);
export function reelAt(t) {
  let u = wrap(t, REEL_LEN);
  for (const [s, d] of REEL_PARTS) {
    if (u < d) return [s, u, d];
    u -= d;
  }
  return ["idle", 0, 1];
}
export const ACTIONS = { idle: { loop: true }, walk: { loop: true }, trot: { loop: true }, gallop: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.45 }, stun: { loop: true }, howl: { dur: 2.7 }, die: { dur: 1.6 } };

const NEUT = { nf: [10.2, 0], ff: [5.6, 0], nh: [-15.4, 0], fh: [-10.6, 0] };
const bump = (x, a, b) => (x <= a || x >= b ? 0 : Math.sin((Math.PI * (x - a)) / (b - a)));
const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

function base() {
  return {
    x: 0, y: 0, pitch: 0, flex: 0, stretch: 1, sy: 1, breath: 0,
    neck: -0.8, head: 0.06, jaw: 0, ear: 0.08, earFar: 0.08, droop: 0, eye: "open", look: 0, snarl: 0, hackle: 0, sniff: 0, tongue: 0,
    tail: { base: 1.86, curl: 0.035, amp: 0.05, hz: 0.42, stiff: 0 },
    feet: { nf: [...NEUT.nf], ff: [...NEUT.ff], nh: [...NEUT.nh], fh: [...NEUT.fh] }, flexL: { nf: 0, ff: 0, nh: 0, fh: 0 },
    glow: 1, events: [],
  };
}

const GAITS = {
  walk: { off: { nh: 0, nf: 0.25, fh: 0.5, ff: 0.75 }, duty: 0.64, L: 9, lift: [3.0, 2.2], cad: 1.0 },
  trot: { off: { nh: 0, ff: 0.02, fh: 0.5, nf: 0.52 }, duty: 0.44, L: 13, lift: [3.8, 3.0], cad: 0.52 },
  gallop: { off: { fh: 0, nh: 0.09, ff: 0.4, nf: 0.5 }, duty: 0.3, L: 22, lift: [5.5, 4.2], cad: 0.42 },
};
export const gaitFor = (speed) => (speed < 20 ? "walk" : speed < 75 ? "trot" : "gallop");
export function groundSpeed(state, speed = null) {
  const g = GAITS[state];
  if (!g) return 0;
  return speed ?? g.L / (g.duty * g.cad);
}

function gait(P, kind, t, speed) {
  const g = GAITS[kind], period = speed ? clamp(g.L / (g.duty * speed), g.cad * 0.6, g.cad * 2.2) : g.cad;
  const ph = wrap(t / period, 1), vGround = -g.L / (g.duty * period);
  for (const leg of ["nh", "nf", "fh", "ff"]) {
    const p = wrap(ph - g.off[leg], 1), front = leg[1] === "f";
    let x, y = 0, fl = 0;
    if (p < g.duty) x = g.L / 2 - (g.L * p) / g.duty;
    else {
      const q = (p - g.duty) / (1 - g.duty);
      x = -g.L / 2 + g.L * ease.inOutSine(q);
      y = -g.lift[front ? 0 : 1] * Math.sin(Math.PI * q);
      fl = Math.sin(Math.PI * Math.min(1, q * (front ? 1.35 : 1.1)));
    }
    P.feet[leg] = [NEUT[leg][0] + x, y];
    P.flexL[leg] = fl;
    if (kind !== "walk") {
      const age = p * period, far = leg[0] === "f";
      if (age < 0.32) P.events.push({ k: "dust", x: NEUT[leg][0] + g.L / 2, y: 0, age, life: 0.32, size: (kind === "gallop" ? 3.2 : 2) * (front ? 0.8 : 1), seed: leg.charCodeAt(0) * 7 + leg.charCodeAt(1) + Math.floor(t / period) * 13, vx: vGround, far });
    }
  }
  return { ph, period };
}

const ACT = {
  idle(P, st, t) {
    const D = 4.8, u = wrap(st, D);
    P.breath = Math.sin((TAU * t) / 1.7);
    P.x = 0.45 * Math.sin((TAU * u) / D);
    const sn = smooth(1.3, 1.6, u) * (1 - smooth(2.5, 2.8, u));
    P.neck += 0.34 * sn;
    P.head += 0.24 * sn + 0.03 * sn * Math.sin(t * 26);
    P.sniff = sn;
    const up = smooth(3.0, 3.3, u) * (1 - smooth(3.9, 4.3, u));
    P.neck -= 0.14 * up;
    P.head -= 0.1 * up;
    P.ear += -0.75 * spring(u - 2.85, 3.2, 8);
    P.earFar += -0.55 * spring(u - 2.92, 3.2, 8);
    P.eye = (u > 0.55 && u < 0.64) || (u > 3.95 && u < 4.04) ? "shut" : "open";
    P.tail.base = 1.86 + 0.05 * Math.sin((TAU * u) / 2.4);
  },
  walk(P, st, t, o) {
    const { ph } = gait(P, "walk", t, o.speed);
    P.y = 0.3 * Math.cos(2 * TAU * (ph - 0.12));
    P.neck = -0.74 + 0.05 * Math.sin(2 * TAU * (ph + 0.1));
    P.head = 0.08;
    P.breath = Math.sin((TAU * t) / 1.4);
    P.tail = { base: 2.14, curl: 0.05, amp: 0.07, hz: 1 / GAITS.walk.cad, stiff: 0 };
  },
  trot(P, st, t, o) {
    const { ph, period } = gait(P, "trot", t, o.speed);
    P.y = -0.7 * (0.5 - 0.5 * Math.cos(2 * TAU * (ph - 0.22)));
    P.pitch = 0.012 * Math.sin(2 * TAU * ph);
    P.neck = -0.6 + 0.03 * Math.sin(2 * TAU * (ph + 0.15));
    P.head = 0.15;
    P.ear = 0;
    P.earFar = 0;
    P.breath = Math.sin((TAU * t) / 0.9) * 0.6;
    P.tail = { base: 2.45, curl: 0.04, amp: 0.08, hz: 2 / period, stiff: 0 };
  },
  gallop(P, st, t, o) {
    const { ph, period } = gait(P, "gallop", t, o.speed);
    P.flex = 0.85 * Math.cos(TAU * (ph - 0.02));
    P.stretch = 1 - 0.05 * Math.cos(TAU * (ph - 0.02));
    P.y = -3 * bump(wrap(ph + 0.38, 1), 0, 0.42) + 0.6 * bump(ph, 0.05, 0.6);
    P.pitch = 0.07 * Math.sin(TAU * (ph - 0.2));
    P.neck = -0.42 + 0.1 * Math.sin(TAU * (ph + 0.1));
    P.head = 0.22;
    P.ear = -0.95;
    P.earFar = -0.95;
    P.jaw = 0.22;
    P.tongue = 1;
    P.breath = Math.sin(TAU * ph);
    P.tail = { base: 2.95 + 0.1 * Math.sin(TAU * ph), curl: -0.02, amp: 0.1, hz: 1 / period, stiff: 0 };
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.7, u = clamp(st / dur), e = ease.outCubic(u);
    P.y = 3.4 * e;
    P.pitch = 0.05 * e;
    P.flex = -0.15 * e;
    P.x = -1.2 * e;
    P.feet.nf[0] += 0.8 * e;
    P.feet.nh[0] -= 1.2 * e;
    P.neck = lerp(-0.8, -0.28, e);
    P.head = lerp(0.06, -0.06, e);
    P.snarl = smooth(0.15, 0.55, u);
    P.jaw = 0.1 * e;
    P.ear = 0.08 + 0.25 * e;
    P.earFar = P.ear;
    P.hackle = e;
    P.eye = u > 0.25 ? "squint" : "open";
    P.glow = 1 + 1.2 * e;
    P.breath = Math.sin((TAU * t) / 0.5) * 0.4;
    P.tail = { base: lerp(2.08, 2.8, e), curl: lerp(0.05, -0.01, e), amp: 0.02, hz: 0.4, stiff: e };
    const tr = smooth(0.6, 1, u) * 0.35;
    P.x += Math.sin(t * 57) * tr;
    P.y += Math.cos(t * 43) * tr * 0.5;
    const sc = bump(u, 0.28, 0.5);
    P.feet.nh = [P.feet.nh[0] - 2.4 * sc, -1.2 * sc];
    if (u > 0.4) P.events.push({ k: "dust", x: NEUT.nh[0] - 2.6, y: 0, age: st - 0.4 * dur, life: 0.4, size: 2.2, seed: 91, vx: -6 });
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1;
    const X = lerp(1.5, 9, tr), X0 = -1.2;
    const hindFrom = NEUT.nh[0] - 1.2;
    if (st < T1) {
      const k = ease.outQuad(st / T1), x = lerp(X0, X, k);
      Object.assign(P, { x, y: lerp(3.4, -3.2, k), stretch: lerp(1, 1.14, k), flex: lerp(-0.15, -0.9, k), pitch: lerp(0.05, -0.03, k) });
      P.feet.nf = [x + 21, lerp(0, -7, k)];
      P.feet.ff = [x + 18.5, lerp(0, -5, k)];
      P.feet.nh = st < 0.05 ? [hindFrom, 0] : [hindFrom + (x - X0) * 0.25, -1.5 * k];
      P.feet.fh = st < 0.05 ? [NEUT.fh[0], 0] : [NEUT.fh[0] + (x - X0) * 0.25, -1.2 * k];
      P.neck = lerp(-0.28, -0.5, k);
      P.head = lerp(-0.06, 0.06, k);
      P.jaw = 0.9 * (k < 0.7 ? k / 0.7 : (1 - k) / 0.3);
      P.ear = lerp(0.33, -0.6, k);
      Object.assign(P, { snarl: 1, eye: "wide", hackle: 1, glow: 2.2 });
      P.tail = { base: 2.95, curl: -0.01, amp: 0.03, hz: 1, stiff: 1 };
      if (st < 0.06) P.events.push({ k: "dust", x: hindFrom, y: 0, age: st, life: 0.35, size: 3, seed: 17, vx: -10 });
    } else if (st < T2) {
      const a = (st - T1) / (T2 - T1), land = ease.inQuad(Math.min(1, a / 0.55));
      P.x = X;
      P.y = a < 0.55 ? lerp(-3.2, 1.2, land) : lerp(1.2, 0.4, (a - 0.55) / 0.45);
      P.stretch = lerp(1.14, 0.95, land);
      P.flex = lerp(-0.9, 0.4, land);
      P.pitch = lerp(-0.03, 0.06, land);
      P.feet.nf = [X + 14, lerp(-7, 0, land)];
      P.feet.ff = [X + 11.5, lerp(-5, 0, land)];
      const hk = ease.inOutSine(a);
      P.feet.nh = [lerp(hindFrom + (X - X0) * 0.25, X - 13, hk), -2.5 * Math.sin(Math.PI * a)];
      P.feet.fh = [lerp(NEUT.fh[0] + (X - X0) * 0.25, X - 10.5, hk), -2 * Math.sin(Math.PI * a)];
      P.neck = -0.5 + 0.1 * land;
      P.head = 0.06 + 0.14 * Math.sin(a * TAU * 2) * (1 - a);
      Object.assign(P, { jaw: 0.04, snarl: 1, ear: -0.5, earFar: -0.5, eye: "wide", hackle: 1, glow: 2 });
      P.tail = { base: 2.7, curl: 0, amp: 0.15, hz: 3, stiff: 0.5 };
    } else {
      const r = smooth(T2, T3, st), e = ease.inOutSine(r);
      P.x = lerp(X, 0, e);
      P.y = lerp(0.4, 0, r);
      P.stretch = lerp(0.98, 1, r);
      P.flex = lerp(0.4, 0, r);
      P.pitch = lerp(0.06, 0, r);
      const step = (from, to, k0, k1) => {
        const k = smooth(k0, k1, r);
        return [lerp(from, to, ease.inOutSine(k)), -2.2 * Math.sin(Math.PI * k)];
      };
      P.feet.nf = step(X + 14, NEUT.nf[0], 0.05, 0.5);
      P.feet.ff = step(X + 11.5, NEUT.ff[0], 0.15, 0.6);
      P.feet.nh = step(X - 13, NEUT.nh[0], 0.35, 0.8);
      P.feet.fh = step(X - 10.5, NEUT.fh[0], 0.45, 0.9);
      P.neck = lerp(-0.4, -0.8, e);
      P.jaw = 0.22 * bump(r, 0, 0.5);
      Object.assign(P, { snarl: 1 - r, ear: lerp(-0.5, 0.08, r), earFar: lerp(-0.5, 0.08, r), hackle: 1 - r, glow: lerp(2, 1, r) });
      P.tail = { base: lerp(2.7, 2.08, r), curl: 0.05, amp: 0.05, hz: 0.5, stiff: 0 };
    }
    const sa = st - (T1 + 0.55 * (T2 - T1));
    if (sa >= 0) for (const [lx, s] of [[X + 14, 3], [X + 11.5, 4]]) P.events.push({ k: "dust", x: lx + 1, y: 0, age: sa, life: 0.4, size: 3, seed: 40 + s, vx: 0 });
    P.events.push({ k: "snap", age: st - T1 });
  },
  hurt(P, st) {
    const a = st, imp = a < 0.05 ? a / 0.05 : spring(a - 0.05, 2.4, 8);
    P.x = -2.6 * imp;
    P.y = 0.5 * Math.abs(imp);
    P.flex = 0.35 * imp;
    P.neck = -0.8 - 0.42 * imp;
    P.head = 0.06 - 0.28 * imp;
    P.jaw = 0.32 * Math.max(0, imp);
    P.ear = lerp(-1.2, 0.08, smooth(0.15, 0.45, a));
    P.earFar = P.ear;
    P.eye = a < 0.22 ? "shut" : "open";
    P.tail.base = 2.08 - 0.35 * Math.max(0, imp);
  },
  stun(P, st, t) {
    const w = Math.sin((TAU * t) / 1.9), w2 = Math.cos((TAU * t) / 1.9);
    Object.assign(P, { x: 0.9 * w, y: 1.3, pitch: 0.04 + 0.02 * w, neck: -0.25 + 0.06 * w2, head: 0.36 + 0.12 * w });
    Object.assign(P.feet, { nf: [11.2, 0], ff: [6.2, 0], nh: [-16.6, 0], fh: [-11.4, 0] });
    Object.assign(P, { ear: -0.55, earFar: -0.7, droop: 1, eye: "half", look: Math.sin(t * 2.3), jaw: 0.14, tongue: 1, glow: 0.4 });
    P.tail = { base: 1.78, curl: 0.04, amp: 0.03, hz: 0.5, stiff: 0 };
    P.breath = Math.sin((TAU * t) / 2.2) * 0.6;
  },
  howl(P, st, t) {
    const up = smooth(0.05, 0.6, st) * (1 - smooth(2.15, 2.65, st)), hold = smooth(0.55, 0.75, st) * (1 - smooth(2.0, 2.2, st));
    P.neck = -0.8 - 0.62 * up;
    P.head = 0.06 - 1.05 * up;
    P.pitch = -0.04 * up;
    P.y = -0.3 * up;
    P.jaw = 0.08 * smooth(0.2, 0.5, st) + 0.42 * hold + 0.04 * hold * Math.sin(t * 31);
    P.ear = 0.08 - 0.6 * up;
    P.earFar = P.ear;
    P.eye = up > 0.5 ? "half" : "open";
    P.breath = st < 0.55 ? smooth(0, 0.55, st) : 1 - 2 * smooth(0.6, 2.1, st);
    P.tail.base = 2.0 - 0.1 * up;
    P.howl = hold;
  },
  die(P, st) {
    const r0 = (st < 0.06 ? st / 0.06 : spring(st - 0.06, 2.2, 10)) * (1 - smooth(0.1, 0.3, st));
    const f = ease.inOutSine(smooth(0.12, 0.62, st)), h = ease.inOutSine(smooth(0.5, 1.0, st)), g = ease.outCubic(smooth(0.95, 1.4, st));
    P.x = -2 * r0 + 1.0 * f;
    P.y = 4.0 * f + 4.6 * h;
    P.pitch = 0.3 * f - 0.28 * h;
    P.flex = 0.2 * f - 0.1 * h;
    P.sy = 1 - 0.05 * h;
    P.feet.nf = [lerp(NEUT.nf[0], 14.5, f), 0];
    P.feet.ff = [lerp(NEUT.ff[0], 12, f), 0];
    P.feet.nh = [lerp(NEUT.nh[0], -9.5, h), 0];
    P.feet.fh = [lerp(NEUT.fh[0], -7.5, h), 0];
    P.neck = lerp(-0.8, -0.2, f) + 0.5 * g - 0.4 * r0;
    P.head = lerp(0.06, 0.3, f) - 0.1 * g;
    Object.assign(P, { ear: -1.1 * f, earFar: -1.2 * f, droop: f, eye: st < 0.45 ? "half" : "shut", jaw: 0.16 * f, tongue: f > 0.5 ? 1 : 0, breath: 0, glow: 1 - f });
    P.tail = { base: lerp(2.08, 2.85, h), curl: lerp(0.05, -0.04, h), amp: 0, hz: 0, stiff: 0 };
    for (const [at, xs, sd] of [[0.95, [-12, -2, 6], 3], [1.38, [P.x + 20], 7]]) for (const [i, x] of xs.entries()) P.events.push({ k: "dust", x, y: 0, age: st - at, life: 0.5, size: 2.6, seed: sd * 10 + i, vx: 0 });
  },
};

export function poseOf(o, t) {
  let state = o.state, st = o.st ?? 0, dur = o.dur;
  if (state == null) [state, st, dur] = reelAt(t);
  if (state === "move" || state === "run") state = state === "run" ? "gallop" : gaitFor(o.speed ?? 46);
  if (!ACT[state]) state = "idle";
  const P = base();
  ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
  return { state, P };
}

const TORSO = [[-21.6, -19.6], [-19.4, -22.6], [-14.5, -23.7], [-8.5, -23.1], [-2.5, -23.3], [3, -25], [7.5, -25.9], [11.4, -23.6], [13.5, -18.6], [12.8, -12.8], [9.6, -9.4], [4.5, -8.9], [-0.5, -10.6], [-4.8, -13.2], [-9.2, -14.6], [-13.2, -14.3], [-17.6, -14.6], [-21, -16.6]];
const SADDLE = [[-24, -18.6], [-15, -20.8], [-6, -20.4], [2, -21.6], [7, -22.6], [11, -21.6], [14, -19]];
const BELLY = [[-24, -16.2], [-14, -16.4], [-8, -15.2], [-3, -13.4], [3, -12.4], [8, -13.4], [11, -16.4], [13, -21]];
const MUZZLE = [[4.6, -3.0], [8.5, -2.3], [12.4, -1.5], [13.4, -0.5], [13.3, 0.6], [12.2, 1.25], [7.5, 1.7], [4.0, 2.3]];
const lineAt = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};
const saw = (v) => v - Math.floor(v) - 0.5;
const furJag = (a) => (x, y) => a * saw((x * 0.45 + y * 0.9) / 3.1);

function frame(P) {
  const LIFT = 3, px = -3, py = -17, c = Math.cos(P.pitch), s = Math.sin(P.pitch), mid = -4.5, half = 17;
  const to = (bx, by) => {
    const u = clamp((bx - mid) / half, -1.2, 1.2);
    const x = mid + (bx - mid) * P.stretch;
    let y = by - P.flex * 3 * (1 - u * u);
    y = py + (y - py) * P.sy;
    const dx = x - px, dy = y - py;
    return [px + dx * c - dy * s + P.x, py + dx * s + dy * c + P.y - LIFT];
  };
  const from = (X, Y) => {
    const dx = X - P.x - px, dy = Y - P.y + LIFT - py;
    let bx = px + dx * c + dy * s, by = py - dx * s + dy * c;
    by = py + (by - py) / P.sy;
    bx = mid + (bx - mid) / P.stretch;
    const u = clamp((bx - mid) / half, -1.2, 1.2);
    return [bx, by + P.flex * 3 * (1 - u * u)];
  };
  return { to, from };
}

const GW = 104, GH = 72, GX = -46, GY = -66, HS = 1.12;
const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);

function legOf(P, T, key) {
  const front = key[1] === "f", far = key[0] === "f";
  const root = front ? T(far ? 6.2 : 8.4, -15.6) : T(far ? -11.8 : -14.2, -17.6);
  const [fx, fy] = P.feet[key], c = P.flexL[key] ?? 0, pc = [fx, fy - 1.1];
  if (front) {
    const d = turn(0.15, 1, c * 1.9), l3 = 2.8, wr = [pc[0] - d[0] * l3, pc[1] - d[1] * l3];
    const { j, e } = ik2(root[0], root[1], wr[0], wr[1], 7.4, 10, 1);
    return { front, far, root, j, w: e, paw: [e[0] + d[0] * l3, e[1] + d[1] * l3], d };
  }
  const d = turn(0.42, 0.9, c * 0.8), l3 = 6, ho = [pc[0] - d[0] * l3, pc[1] - d[1] * l3];
  const { j, e } = ik2(root[0], root[1], ho[0], ho[1], 8.4, 9.6, -1);
  return { front, far, root, j, w: e, paw: [e[0] + d[0] * l3, e[1] + d[1] * l3], d };
}

function paintLeg(L, pal) {
  const { root: S, j: J, w: W, paw: Pw } = L, ang = Math.atan2(J[1] - S[1], J[0] - S[0]);
  F.begin();
  if (L.front) {
    F.ellipse(...lerp2(S, J, 0.35), 4.4, 3.2, ang);
    F.tube([S, J, W, Pw], [3.1, 1.8, 1.1, 1.0]);
    F.bump(...lerp2(S, J, 0.3), 5, 3.6, 0.7, ang).bump(J[0], J[1], 1.8, 1.8, 0.35);
  } else {
    const hc = lerp2(S, J, 0.42);
    F.ellipse(hc[0], hc[1], 6.2, 4.7, ang);
    F.tube([S, J, W, Pw], [4.1, 2.0, 1.2, 1.0]);
    F.ellipse(W[0] - 0.9, W[1] - 0.2, 1.1, 1.3);
    F.bump(hc[0], hc[1], 6, 5, 0.9, ang);
    const back = [];
    for (let a = 2.0; a <= 3.6; a += 0.2) back.push([hc[0] + Math.cos(ang) * Math.cos(a) * 6.2 - Math.sin(ang) * Math.sin(a) * 4.7, hc[1] + Math.sin(ang) * Math.cos(a) * 6.2 + Math.cos(ang) * Math.sin(a) * 4.7]);
    tufts(F, back, 1, back.length - 1, 2.1, 1.5, (x, y) => F.has(x, y), L.far ? 5 : 3);
  }
  F.ellipse(Pw[0] + 0.7, Pw[1] + 0.15, 2.0, 1.1, Math.atan2(L.d[1], L.d[0]) - Math.PI / 2);
  const sj = [S[0] - J[0], S[1] - J[1]], l2 = sj[0] * sj[0] + sj[1] * sj[1];
  F.paint({ R: 1.7, far: L.far ? 1 : 0, cast: 1, jag: furJag(0.04), mat: (x, y) => ((x - J[0]) * sj[0] + (y - J[1]) * sj[1] > -0.1 * l2 ? pal.fur : pal.leg) });
}

function paintToes(L, pal) {
  const [x, y] = L.paw;
  if (L.d[1] < 0.6) return;
  F.shift(x + 1.9, y - 0.8, 2);
  F.set(x + 3.1, y + 0.4, pal.fur[1]);
}

function paintTail(P, T, pal, t) {
  const tb = T(-20.2, -21.4), pts = [tb], n = 9, tl = P.tail;
  let a = tl.base;
  for (let i = 1; i <= n; i++) {
    a = tl.base + tl.curl * i + tl.amp * Math.sin(TAU * tl.hz * t - i * 0.55) * (0.4 + i / n) + (tl.stiff ? Math.sin(t * 50 + i) * 0.015 * tl.stiff : 0);
    const [px, py] = pts[i - 1];
    pts.push([px + Math.cos(a) * 1.8, py + Math.sin(a) * 1.8]);
  }
  const rs = pts.map((_, i) => {
    const u = i / n;
    return (1.6 + 2.0 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 0.8)) * (1 - 0.3 * u) + (i === n ? 0.4 : 0);
  });
  F.begin().tube(pts, rs);
  for (const side of [1, -1]) {
    const edge = pts.map(([x, y], i) => {
      const [qx, qy] = pts[Math.min(n, i + 1)], [ox, oy] = pts[Math.max(0, i - 1)], L = Math.hypot(qx - ox, qy - oy) || 1;
      return [x - ((qy - oy) / L) * rs[i] * side, y + ((qx - ox) / L) * rs[i] * side];
    });
    tufts(F, edge, 2, n, 2, 1.4, (x, y) => F.has(x, y), side > 0 ? 21 : 23, 1.1, 1.2);
  }
  F.paint({
    R: 2.2,
    jag: furJag(0.08),
    mat: (x, y) => {
      let best = 0, bd = Infinity;
      for (let i = 0; i <= n; i++) {
        const dd = (x - pts[i][0]) ** 2 + (y - pts[i][1]) ** 2;
        if (dd < bd) (bd = dd), (best = i);
      }
      return best >= 7 ? pal.tip ?? pal.dark : pal.fur;
    },
  });
}

function paintEar(P, Hf, pal, far) {
  const ang = far ? P.earFar : P.ear, dx = far ? 1.7 : 0, s = 1 - 0.3 * P.droop;
  const pts = [[-1.9, 0.3], [1.9, -0.3], [-0.6, -7.4 * s]].map(([x, y]) => turn(x, y, ang)).map(([x, y]) => Hf(x + 1.0 + dx, y - 3.1));
  F.begin().poly(pts).paint({ R: 1.3, far: far ? 1 : 0, mat: (x, y) => (Math.hypot(x - pts[2][0], y - pts[2][1]) < 1.6 ? pal.dark : pal.fur), lift: 0.08 });
  if (far) return;
  for (let k = 0.2; k <= 0.6; k += 0.13) {
    const e = lerp2(pts[1], pts[2], k), m = lerp2(e, lerp2(pts[0], pts[2], k), 0.3);
    F.shift(Math.round(m[0]), Math.round(m[1]), 1);
  }
}

function paintFace(P, Hf, pal, t) {
  const cell = (hx, hy) => Hf(hx, hy).map(Math.round);
  for (const [x, y] of [[4.6, -2.9], [5.6, -3.0], [6.6, -2.8], [3.8, -1.4], [4.6, -1.5]]) F.shift(...Hf(x, y), y < -2 ? 2 : 1);
  const [ex, ey] = cell(6.1, -1.6), ink = pal.fur[0], lid = pal.fur[1], E = pal.eye, H = pal.eyeHot;
  const put = (dx, dy, c) => F.set(ex + dx, ey + dy, c);
  const lk = Math.round(P.look);
  switch (P.eye) {
    case "shut":
      put(-1, 0, ink), put(0, 0, ink), put(1, 0, ink), put(2, -1, ink);
      break;
    case "half":
      put(-1, 0, ink), put(0, 0, mix(E, ink, 0.45)), put(1, 0, lk > 0 ? H : mix(E, ink, 0.3)), put(2, 0, ink), put(0, -1, lid), put(1, -1, lid), put(-1, -1, lid);
      break;
    case "squint":
      put(-1, 0, ink), put(0, 0, E), put(1, 0, H), put(2, 0, ink), put(-1, -1, ink), put(0, -1, ink), put(1, -1, ink), put(2, -1, ink);
      break;
    case "wide":
      put(-1, 0, ink), put(0, 0, E), put(1, 0, H), put(2, 0, ink), put(0, -1, E), put(1, -1, ink), put(-1, -1, ink);
      break;
    default:
      put(-1, 0, ink), put(0, 0, E), put(1, 0, H), put(2, 0, ink), put(0, -1, ink), put(1, -1, ink);
  }
  const [nx, ny] = cell(12.6, -0.8), tw = P.sniff > 0.3 && Math.sin(t * 40) > 0.2 ? 1 : 0;
  F.set(nx, ny - tw, pal.nose), F.set(nx + 1, ny, pal.nose), F.set(nx, ny + 1, pal.nose), F.set(nx + 1, ny + 1, pal.nose), F.set(nx, ny - tw, pal.noseHi);
  if (P.snarl > 0.3) {
    for (let x = 7; x <= 11; x++) F.set(...cell(x, 1.2), x % 2 ? pal.tooth : mix(pal.tooth, pal.mouth, 0.25));
    for (let x = 8; x <= 11; x += 1) F.set(...cell(x, 0.4), pal.gum);
    F.set(...cell(10.4, 2.2), pal.tooth);
    for (const [x, y] of [[7.6, -2.1], [8.3, -1.8], [9.3, -1.8], [10, -1.5]]) F.shift(...Hf(x, y), 2);
  } else if (P.jaw < 0.08) for (let x = 5; x <= 11.6; x += 0.8) F.shift(...Hf(x, 1.85 - (x - 5) * 0.12), 4);
}

export function draw(p, o, t) {
  const pal = typeof o.palette === "object" && o.palette?.fur ? o.palette : PALETTES[o.palette] ?? PALETTES.timber;
  const { state, P } = poseOf(o, t), { to: T, from } = frame(P);
  F.clear();
  const legs = { fh: legOf(P, T, "fh"), ff: legOf(P, T, "ff"), nh: legOf(P, T, "nh"), nf: legOf(P, T, "nf") };
  paintLeg(legs.fh, pal);
  paintLeg(legs.ff, pal);
  paintTail(P, T, pal, t);
  const NB = T(5.4, -21.6), na = P.neck + P.pitch, HJ = [NB[0] + Math.cos(na) * 8.2, NB[1] + Math.sin(na) * 8.2];
  const hb = P.head + P.pitch * 0.5;
  const Hf = (hx, hy) => {
    const [rx, ry] = turn(hx * HS, hy * HS, hb);
    return [HJ[0] + rx, HJ[1] + ry];
  };
  const Hinv = (x, y) => turn(x - HJ[0], y - HJ[1], -hb).map((v) => v / HS);
  paintEar(P, Hf, pal, true);
  if (o.shards) {
    const ice = pal.ice ?? pal.pale, grow = 1 + 0.35 * (P.hackle ?? 0);
    for (const [bx, h, w, lean] of [[-13, 6, 3.4, -0.3], [-8, 8.5, 3.8, -0.22], [-3, 10.5, 4.2, -0.15], [2, 8, 3.6, -0.08], [6.5, 5, 3, 0]]) {
      const [x0, y0] = T(bx, lineAt([[-22, -21], [-10, -23.2], [2, -24.6], [8, -25.6]], bx) + 1.5), tip = [x0 + lean * h * grow * 1.6, y0 - h * grow];
      F.begin().poly([[x0 - w / 2, y0 + 1], tip, [x0 + w / 2, y0 + 1]]).paint({ R: 1, slope: 1.6, mat: () => ice, lift: 0.1 });
      F.set(Math.round((x0 + tip[0]) / 2), Math.round((y0 + tip[1]) / 2), ice[6]);
    }
  }
  const ctrl = TORSO.map(([bx, by]) => T(bx, by + (bx > -2 && by > -14 ? 0.4 * P.breath : by < -24 && bx > 0 ? -0.15 * P.breath : 0)));
  const body = spline(ctrl, true, 4), inBody = (x, y) => F.has(x, y);
  F.begin().poly(body).tube([NB, HJ], [6.2, 4.6]);
  const nv = [HJ[0] - NB[0], HJ[1] - NB[1]], nl = Math.hypot(...nv), nn = [nv[1] / nl, -nv[0] / nl];
  const up = nn[1] < 0 ? nn : [-nn[0], -nn[1]], dn = [-up[0], -up[1]];
  tufts(F, body, 16, 28, 2.0, () => 0.9 + 1.7 * P.hackle, inBody, 11);
  tufts(F, [lerp2(NB, [NB[0] + up[0] * 6.2, NB[1] + up[1] * 6.2], 1), [HJ[0] + up[0] * 4.6, HJ[1] + up[1] * 4.6]], 1, 1, 2.1, () => 1.3 + 2 * P.hackle, inBody, 12);
  tufts(F, [[NB[0] + dn[0] * 6.2, NB[1] + dn[1] * 6.2], [HJ[0] + dn[0] * 4.6, HJ[1] + dn[1] * 4.6]], 1, 1, 1.9, 1.8, inBody, 13, 1.2, 1.1);
  tufts(F, body, 44, 57, 2.3, 1.2, inBody, 14);
  F.bump(...T(7, -20.5), 6, 4, 0.6, 1.3).bump(...T(2, -17), 9, 6.5, 0.5).bump(...T(-15, -19), 6.5, 5.5, 0.55);
  F.paint({
    R: 5,
    jag: furJag(0.035),
    mat: (x, y) => {
      if (!inPoly(body, x, y)) {
        const side = (nv[0] * (y - NB[1]) - nv[1] * (x - NB[0])) / nl;
        return side > 0.8 ? pal.pale : side < -2.6 ? pal.dark : pal.fur;
      }
      const [bx, by] = from(x, y);
      if (by > lineAt(BELLY, bx) + saw(bx / 2.3) * 0.9) return pal.pale;
      if (by < lineAt(SADDLE, bx) + saw(bx / 2.1) * 0.9) return pal.dark;
      return pal.fur;
    },
  });
  const ja = P.jaw * 0.9, jaw = [[0, -0.3], [7.8, -0.5], [7.3, 1.0], [0.3, 2.0]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 4.2, y + 1.7]);
  if (P.jaw > 0.06) {
    const cav = [[4.4, 1.0], [12.0, 0.9], jaw[1], [4.6, 2.2]].map(([x, y]) => Hf(x, y));
    F.begin().poly(cav);
    const [mx0, my0, mx1, my1] = F.box;
    for (let iy = my0; iy <= my1; iy++) for (let ix = mx0; ix <= mx1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
    F.begin();
  }
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1.2, mat: () => pal.pale, lift: -0.06 });
  F.begin();
  F.ellipse(...Hf(2.6, -0.3), 4.5 * HS, 3.9 * HS, hb).poly(MUZZLE.map(([x, y]) => Hf(x, y))).ellipse(...Hf(3.4, 1.3), 3.6 * HS, 2.5 * HS, hb);
  const ruff = [];
  for (let a = 1.2; a <= 2.9; a += 0.25) ruff.push(Hf(3.4 + Math.cos(a) * 3.6, 1.3 + Math.sin(a) * 2.5));
  tufts(F, ruff, 1, ruff.length - 1, 1.8, 1.5, (x, y) => F.has(x, y), 31, 1.1, 1.2);
  F.bump(...Hf(5.4, -2.7), 1.8, 1, 0.9, hb).bump(...Hf(3, 0.4), 2.2, 1.4, 0.7, hb).bump(...Hf(9, -1.7), 3, 0.8, 0.35, hb);
  F.paint({
    R: 2.6,
    jag: furJag(0.03),
    mat: (x, y) => {
      const [hx, hy] = Hinv(x, y);
      if (hy > 0.9 + (hx - 4) * 0.02 || (hx > 9.8 && hy > 0)) return pal.pale;
      if (hy < -2.9 && hx < 5) return pal.dark;
      return pal.fur;
    },
  });
  if (P.jaw > 0.06) {
    const fang = Hf(10.2, 1.2), lf = Hf(...[jaw[1][0] - 1.3, jaw[1][1] - 0.6]);
    F.set(Math.round(fang[0]), Math.round(fang[1]), pal.tooth), F.set(Math.round(fang[0]), Math.round(fang[1]) + 1, pal.tooth);
    if (P.jaw > 0.18) F.set(Math.round(lf[0]), Math.round(lf[1]), pal.tooth);
    if (P.tongue || P.jaw > 0.25) {
      const tg = lerp2(jaw[0], jaw[1], 0.6);
      F.set(...Hf(tg[0], tg[1] - 0.4).map(Math.round), pal.tongue);
      if (P.tongue && P.jaw > 0.15) F.set(...Hf(tg[0] + 1.2, tg[1] - 0.2).map(Math.round), pal.tongue);
    }
  }
  paintEar(P, Hf, pal, false);
  paintLeg(legs.nh, pal);
  paintLeg(legs.nf, pal);
  for (const k of ["nh", "nf"]) paintToes(legs[k], pal);
  paintFace(P, Hf, pal, t);
  F.contact();
  F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.3 });
  const air = clamp(-P.y / 6);
  if (o.shadow !== false) softShadow(p, P.x - 3, 0.5, 19 * (1 - air * 0.35) * (state === "die" ? 1.15 : 1), 2.6, pal.shade, 0.42 * (1 - air * 0.5));
  if (o.flash) {
    G.recolor(() => hex("#ffffff"));
    G.draw(p);
    return;
  }
  G.draw(p);
  const [ex, ey] = Hf(6.6, -1.6);
  if (P.eye !== "shut") p.glow(ex, ey, 3.5 + P.glow * 1.5, pal.glow, pal.glowK * P.glow);
  for (const e of P.events) {
    if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
    if (e.k === "snap" && e.age >= -0.01 && e.age < 0.09) {
      const [mx, my] = Hf(13.5, 1.2), k = clamp(e.age / 0.09);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.dot(mx + 1 + i + k * 3, my + s * (1.5 + i * 0.6 + k * 2), pal.tooth, 1 - k);
      p.glow(mx + 2, my, 6, pal.tooth, 0.4 * (1 - k));
    }
  }
  if (pal.breath || P.howl) {
    const [bx, by] = Hf(13.6, P.howl ? 0.6 : 0.2), dir = hb - (P.howl ? 0.25 : 0.1);
    const n = P.howl ? 7 : 3, per = P.howl ? 0.9 : 2.2;
    for (let i = 0; i < n; i++) {
      const k = wrap(t / per + i / n, 1), sp = (P.howl ? 14 : 7) * k;
      if (!P.howl && k > 0.55) continue;
      const a = (P.howl ? P.howl : 1) * (1 - k) * 0.55;
      const x = bx + Math.cos(dir) * sp + Math.sin(k * 6 + i) * 1.2, y = by + Math.sin(dir) * sp - k * 4;
      p.dot(x, y, pal.dust[3], a);
      if (k > 0.2) p.dot(x + 1, y, pal.dust[2], a * 0.7), p.dot(x, y - 1, pal.dust[3], a * 0.6);
    }
  }
  if (pal.embers && state !== "die")
    for (let i = 0; i < 5; i++) {
      const k = wrap(t * 0.7 + i * 0.21, 1), [sx, sy] = T(-16 + i * 6.5, -23.5);
      p.dot(sx + Math.sin(k * 7 + i) * 1.5 - k * 4, sy - k * 12, k < 0.4 ? pal.pale[6] : pal.pale[5], 1 - k);
      p.glow(sx - k * 4, sy - k * 12, 3, pal.glow, 0.3 * (1 - k));
    }
}

export const wolfFx = {
  meta: {
    name: "Wolf",
    desc: "A wolf in every action: idle, walk, trot, gallop, the crouch and the pounce, hurt, stunned, howling and dying; lit by its own form and by the scene's lights.",
    tags: ["critter", "beast", "wolf", "quadruped", "loop"],
    size: [112, 80],
    origin: [52, 70],
    duration: REEL_LEN,
    loop: true,
    fps: 30,
    bg: "ground",
    options: { palette: "timber", seed: 1 },
  },
  create(o) {
    let t = (o.seed ?? 1) * 0.37;
    return {
      update(dt) {
        t += dt;
      },
      draw(p) {
        draw(p, o, t);
      },
    };
  },
};

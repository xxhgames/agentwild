import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, turn, puff } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx, cycle, gaitSpeed, bipedRig } from "./rig.js";

const R = (...c) => c.map(hex);
const PAL = (skin, wing, horn, statue, eye, glow, crack) => ({
  skin: R(...skin), wing: R(...wing), horn: R(...horn), statue: R(...statue), eye: hex(eye), glow: hex(glow), glowK: 0.55, crack: hex(crack),
  mouth: hex("#0a0406"), tooth: hex("#e8e0cc"), rim: hex("#a8b8c8"), dust: R("#2c2a28", "#4a4640", "#76706a", "#a8a29a"), shade: hex("#000000"),
});
export const PALETTES = {
  granite: PAL(["#0e1014", "#1e222a", "#30363e", "#465058", "#626c74", "#86909a", "#b4bcc2"], ["#0c0a0e", "#1a161c", "#2a242c", "#3c343e", "#504652", "#685c6a", "#867888"], ["#0a0806", "#1a1612", "#2e2820", "#463e32", "#625846", "#867a62", "#ae9e82"], ["#16161a", "#2a2a30", "#40424a", "#5a5c64", "#787a80", "#9a9c9e", "#c4c4c0"], "#ffb030", "#ff7010", "#ff8a30"),
  obsidian: PAL(["#060408", "#100c18", "#1c1628", "#2a223a", "#3a3050", "#504470", "#706494"], ["#08040a", "#140a16", "#221226", "#321a36", "#442448", "#5a305e", "#743e7a"], ["#0c0a10", "#1c1824", "#2e283a", "#463e54", "#625870", "#86789a", "#ac9ec4"], ["#0e0e12", "#1c1c22", "#2c2c34", "#3e3e48", "#54545e", "#6e6e78", "#8e8e98"], "#d08aff", "#a040ff", "#c070ff"),
  sandstone: PAL(["#0e0806", "#1e120c", "#321e14", "#4a2e1e", "#66422a", "#8a5c3a", "#b47e52"], ["#0a0604", "#160c08", "#24140c", "#341e12", "#462a18", "#5c3820", "#78482a"], ["#100c08", "#221a12", "#38301e", "#52482e", "#706442", "#94865a", "#bcac78"], ["#1e1a14", "#3a3226", "#5a4e3a", "#7e7052", "#a2946e", "#c4b88e", "#e4dab4"], "#ffe060", "#ff9a20", "#ffd040"),
  verdigris: PAL(["#040a0a", "#0a1616", "#122624", "#1c3a36", "#2a524a", "#3e7062", "#5c9682"], ["#030808", "#081212", "#0e1e1c", "#162c28", "#203c36", "#2c5046", "#3c665a"], ["#0e0806", "#1e1208", "#32200c", "#4a3212", "#664618", "#885e22", "#ae7c30"], ["#141a18", "#26302c", "#3a4842", "#52625a", "#6e8076", "#90a296", "#b8c8bc"], "#9ff8ff", "#40d8f0", "#70f0ff"),
};
const STONE = new Map();
function stoned(pal, k) {
  const q = Math.round(clamp(k) * 8);
  if (q === 0) return pal;
  let s = STONE.get(pal);
  if (!s) STONE.set(pal, (s = []));
  if (!s[q]) s[q] = { ...pal, skin: pal.skin.map((c, i) => mix(c, pal.statue[i], q / 8)), wing: pal.wing.map((c, i) => mix(c, pal.statue[Math.max(0, i - 1)], q / 8)), horn: pal.horn.map((c, i) => mix(c, pal.statue[i], q / 8)) };
  return s[q];
}

export const { REEL, REEL_LEN, reelAt } = makeReel([["rise", 2.4], ["idle", 3.6], ["walk", 1.8], ["fly", 2.2], ["glide", 1.4], ["fly", 0.6], ["wind", 0.9], ["strike", 0.85], ["fly", 0.8], ["hurt", 0.6], ["fly", 0.4], ["stun", 2], ["idle", 0.6], ["die", 2.6]]);
export const ACTIONS = { idle: { loop: true }, walk: { loop: true }, fly: { loop: true }, glide: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, rise: { dur: 2.4 }, die: { dur: 2.0 } };
const GAITS = { walk: { off: { n: 0, f: 0.5 }, duty: 0.6, L: 7, lift: { n: 2.6, f: 2.6 }, cad: 0.8 } };
export const groundSpeed = (state, speed = null) => gaitSpeed(GAITS[state], speed);
const HOME = { n: 3.4, f: -2.2 };
const RIG = bipedRig({ hipY: 13, thigh: 7.6, shin: 7.2, ankle: 3, upper: 7, fore: 6.8, hip: { n: [0.6, -0.3], f: [-0.8, -0.6] }, sh: { n: [1.2, -14.2], f: [-0.8, -14.5] }, hunch: [-7, 3] });
const HOVER = -16;

function base() {
  return {
    x: 0, y: 0, lean: 0.5, hunch: 1, neck: -0.9, head: 0.1, jaw: 0.1, glow: 1, stone: 0, crack: 0, sink: 0,
    feet: { n: [HOME.n, 0], f: [HOME.f, 0] }, hand: { n: [3.6, 9.4], f: [1.2, 10] }, curl: { n: 1, f: 1 },
    wing: { s: 0.08, f: 0 }, tail: 0.3, flying: 0, events: [],
  };
}
const beat = (ph) => Math.cos(TAU * (ph < 0.4 ? (ph / 0.4) * 0.5 : 0.5 + ((ph - 0.4) / 0.6) * 0.5));
function hang(P, t) {
  P.feet = { n: [HOME.n + 2, P.y + 2.4 + Math.sin(t * 3) * 0.4], f: [HOME.f + 1, P.y + 2.8] };
}
const ACT = {
  idle(P, st, t) {
    const D = 4.4, u = wrap(st, D);
    P.head = 0.1 + 0.3 * bump(u, 0.8, 1.8) - 0.25 * bump(u, 2.4, 3.2);
    P.wing = { s: 0.08 + 0.25 * bump(u, 3.4, 3.9), f: 0.4 * bump(u, 3.4, 3.9) };
    P.jaw = 0.1 + 0.15 * bump(u, 1.9, 2.3);
    P.tail = 0.3 + 0.1 * Math.sin(t * 1.6);
    P.curl.n = 1 - 0.4 * bump(u, 2.0, 2.4);
  },
  walk(P, st, t, o) {
    const { ph } = cycle(P, GAITS.walk, HOME, t, o.speed);
    P.y = 0.4 * Math.cos(2 * TAU * ph);
    P.lean = 0.6;
    P.hand.n = [5 + 2 * Math.sin(TAU * ph), 9];
    P.hand.f = [3 - 2 * Math.sin(TAU * ph), 9.6];
    P.wing = { s: 0.12, f: 0.1 * Math.sin(2 * TAU * ph) };
    P.tail = 0.5 + 0.15 * Math.sin(TAU * ph);
  },
  fly(P, st, t) {
    const per = 0.56, ph = wrap(t / per, 1), b = beat(ph);
    P.flying = 1;
    P.y = HOVER - 1.6 * b;
    P.lean = 0.3;
    P.wing = { s: 1, f: b };
    P.hand.n = [3, 8];
    P.hand.f = [1, 8.6];
    P.tail = 0.9 + 0.2 * Math.sin(TAU * ph);
    hang(P, t);
    P.events.push({ k: "dust", x: -2, y: 0, age: wrap(ph - 0.25, 1) * per, life: 0.5, size: 3, seed: Math.floor(t / per) * 5, vx: 0 });
  },
  glide(P, st, t) {
    const ph = wrap(t / 1.2, 1);
    P.flying = 1;
    P.y = HOVER - 2 + Math.sin(TAU * ph);
    P.lean = 0.85;
    P.wing = { s: 0.75, f: 0.25 + 0.15 * Math.sin(TAU * ph) };
    P.hand.n = [5, 6];
    P.hand.f = [3, 7];
    P.tail = 1.2;
    hang(P, t);
    P.feet = { n: [HOME.n - 6, P.y + 1], f: [HOME.f - 7, P.y + 1.5] };
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.9, u = clamp(st / dur), e = ease.outCubic(u), per = 0.4;
    P.flying = 1;
    P.y = lerp(HOVER, HOVER - 7, e) - 1.2 * beat(wrap(t / per, 1));
    P.x = -2 * e;
    P.lean = lerp(0.3, -0.05, e);
    P.wing = { s: 1, f: lerp(beat(wrap(t / per, 1)), 0.9, e) };
    P.head = lerp(0.1, -0.35, e);
    P.jaw = lerp(0.1, 0.9, e);
    P.hand.n = lerp2([3, 8], [6, -2], e);
    P.hand.f = lerp2([1, 8.6], [4, -1], e);
    P.glow = 1 + 1.4 * e;
    P.tail = 1;
    P.screech = smooth(0.4, 0.8, u);
    hang(P, t);
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = lerp(2, 10, tr);
    P.flying = 1;
    if (st < T1) {
      const k = ease.inQuad(st / T1);
      Object.assign(P, { x: lerp(-2, X, k), y: lerp(HOVER - 7, -5, k), lean: lerp(-0.05, 0.6, k), head: lerp(-0.35, 0.2, k), jaw: 0.9 - 0.9 * k, glow: 2.4 });
      P.wing = { s: lerp(1, 0.5, k), f: lerp(0.9, 0.9, k) };
      P.hand.n = lerp2([6, -2], [11, 6], k);
      P.hand.f = lerp2([4, -1], [10, 7], k);
      P.feet = { n: [X + 6 * k, P.y + 4], f: [X + 4 * k, P.y + 4.6] };
    } else {
      const r = st < T2 ? 0 : ease.inOutSine(smooth(T2, T3, st)), b = beat(wrap((st - T1) / 0.4, 1));
      Object.assign(P, { x: lerp(X, 0, r), y: lerp(-5, HOVER, r) - 1.5 * b * r, lean: lerp(0.6, 0.3, r), head: lerp(0.2, 0.1, r), jaw: 0.1, glow: lerp(2, 1, r) });
      P.wing = { s: lerp(0.5, 1, smooth(0, 0.4, r)), f: st < T2 ? 0.9 : b };
      P.hand.n = lerp2([11, 6], [3, 8], r);
      P.hand.f = lerp2([10, 7], [1, 8.6], r);
      hang(P, t);
    }
    P.tail = 1.1;
    P.slash = st;
  },
  hurt(P, st, t) {
    const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2, 7);
    P.flying = 1;
    P.y = HOVER + 1.5 * imp;
    P.x = -2.6 * imp;
    P.lean = 0.3 - 0.35 * imp;
    P.head = 0.1 - 0.5 * imp;
    P.jaw = 0.1 + 0.5 * Math.max(0, imp);
    P.wing = { s: 1, f: -0.6 * imp };
    hang(P, t);
    P.events.push({ k: "chips", age: st });
  },
  stun(P, st, t) {
    const w = Math.sin((TAU * t) / 1.9);
    Object.assign(P, { x: 0.6 * w, y: 1.4, lean: 0.62 + 0.04 * w, head: 0.45 + 0.25 * w, neck: -0.6, jaw: 0.4, glow: 0.4 });
    P.wing = { s: 0.55, f: -0.9 };
    P.hand.n = [4, 11];
    P.hand.f = [2, 11.4];
    P.tail = 0.1;
  },
  rise(P, st, t) {
    const crack = smooth(0.3, 1.0, st), life = smooth(0.8, 1.6, st), spread = bump(st, 1.4, 2.4);
    P.stone = 1 - life;
    P.crack = crack * (1 - smooth(1.6, 2.2, st));
    P.glow = smooth(1.1, 1.4, st) * (1 + 1.2 * bump(st, 1.3, 1.9));
    P.head = lerp(0.35, 0.1, life) - 0.3 * spread;
    P.jaw = 0.1 + 0.7 * spread;
    P.wing = { s: 0.08 + 0.9 * spread, f: 0.5 * spread };
    P.screech = spread;
    if (st > 0.5 && st < 1.7) P.events.push({ k: "flakes", age: st - 0.5 });
  },
  die(P, st, t) {
    const k = smooth(0, 0.55, st), fall = ease.inQuad(smooth(0.8, 1.7, st));
    P.stone = k;
    P.glow = 1 - k;
    P.crack = bump(st, 0.5, 1.2);
    P.lean = 0.5 + 0.2 * fall;
    P.head = 0.1 + 0.3 * k;
    P.wing = { s: 0.08 + 0.2 * (1 - k), f: 0 };
    P.sink = 26 * fall;
    P.y = P.sink;
    P.feet = { n: [HOME.n, P.sink], f: [HOME.f, P.sink] };
    P.rubble = smooth(0.85, 1.6, st);
    if (st > 0.85) P.events.push({ k: "dust", x: 0, y: 0, age: st - 0.85, life: 0.9, size: 5, seed: 9, vx: 0 }, { k: "chips", age: st - 0.85 });
  },
};

export function poseOf(o, t) {
  let state = o.state, st = o.st ?? 0, dur = o.dur;
  if (state == null) [state, st, dur] = reelAt(t);
  if (state === "move" || state === "run") state = o.fly === false ? "walk" : state === "run" ? "glide" : "fly";
  if (!ACT[state]) state = "idle";
  const P = base();
  ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
  return { state, P, st };
}

const GW = 120, GH = 104, GX = -52, GY = -96;
const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);
const saw = (v) => v - Math.floor(v) - 0.5;
const stoneJag = (a) => (x, y) => a * saw((x * 0.8 + y * 0.35) / 2.2);
const TORSO = [[-4, 1.2], [-4.6, -3], [-4.2, -8], [-4.6, -12], [-3.6, -15], [-1, -17], [2.2, -17], [5, -15.2], [6.2, -11.6], [5.6, -7], [4.4, -3], [3.2, 1.2], [0, 2.2]].map(([x, y]) => [x * 1.2, y]);
const CRACKS = [[[-2.6, -14], [-1.6, -12.4], [-2.2, -10.6], [-1.2, -9]], [[3.6, -13.6], [2.6, -11.8], [3.4, -10.2]], [[0.6, -6.4], [1.6, -5], [1, -3.4]]];

function wingOf(root, s, f, far) {
  const a0 = lerp(2.25, 3.6, s) + f * 0.8 * s + (far ? 0.12 : 0), L1 = 7.6, L2 = 9.8;
  const E = [root[0] + Math.cos(a0) * L1, root[1] + Math.sin(a0) * L1];
  const a1 = a0 + lerp(-2.7, 0.25, s);
  const W = [E[0] + Math.cos(a1) * L2 * lerp(0.75, 1, s), E[1] + Math.sin(a1) * L2 * lerp(0.75, 1, s)];
  const tips = [[0.55, 18, 1.75], [1.3, 15, 1.6], [2.1, 11.4, 1.45]].map(([open, len, fold]) => {
    const a = lerp(fold, a1 + open, s), L = len * lerp(0.75, 1, s);
    return [W[0] + Math.cos(a) * L, W[1] + Math.sin(a) * L];
  });
  return { R: root, E, W, tips };
}
function paintWing(w, attach, pal, far, crack) {
  const { R: Rt, E, W, tips } = w;
  const sc = (a, b) => lerp2(lerp2(a, b, 0.5), W, 0.28);
  F.begin().poly([Rt, E, W, tips[0], sc(tips[0], tips[1]), tips[1], sc(tips[1], tips[2]), tips[2], sc(tips[2], attach), attach]);
  F.paint({ R: 2, far: far ? 1 : 0, mat: () => pal.wing, jag: stoneJag(0.03), lift: 0.04 });
  F.begin().tube([Rt, E, W], [1.4, 1.1, 0.9]);
  for (const tp of tips) F.tube([W, tp], [0.8, 0.35]);
  F.ellipse(E[0], E[1], 1.3, 1.3).ellipse(W[0], W[1], 1.1, 1.1);
  F.paint({ R: 0.9, far: far ? 1 : 0, mat: () => pal.skin, slope: 1.3 });
  F.set(Math.round(W[0]), Math.round(W[1]) - 1, pal.horn[5]);
  if (crack > 0.3) F.set(Math.round(lerp(E[0], W[0], 0.5)), Math.round(lerp(E[1], W[1], 0.5)), pal.crack);
}
function paintLimb(pts, rs, pal, far, R = 1.4) {
  F.begin().tube(pts, rs).paint({ R, far: far ? 1 : 0, mat: () => pal.skin, jag: stoneJag(0.03), slope: 1.2 });
}
function claws(at, dir, pal, n = 3, len = 2) {
  const [x, y] = at;
  for (let i = 0; i < n; i++) {
    const a = dir + (i - (n - 1) / 2) * 0.35;
    F.set(Math.round(x + Math.cos(a) * len), Math.round(y + Math.sin(a) * len), pal.horn[5]);
  }
}

export function draw(p, o, t) {
  const base = typeof o.palette === "object" && o.palette?.statue ? o.palette : PALETTES[o.palette] ?? PALETTES.granite;
  const { state, P, st } = poseOf(o, t), pal = stoned(base, P.stone), { to: T, from } = RIG.frame(P);
  F.clear();
  const arm = { n: RIG.armOf(P, T, "n"), f: RIG.armOf(P, T, "f") }, leg = { n: RIG.legOf(P, T, "n"), f: RIG.legOf(P, T, "f") };
  const wf = wingOf(T(0.2, -14.6), P.wing.s, P.wing.f, true), wn = wingOf(T(-1.6, -14.2), P.wing.s, P.wing.f, false);
  paintWing(wf, T(-3.4, -5), pal, true, P.crack);
  paintLimb([arm.f.S, arm.f.E, arm.f.W], [2.2, 1.7, 1.3], pal, true);
  paintLimb([leg.f.H, leg.f.K, leg.f.A, [leg.f.A[0] + 3, leg.f.A[1] + 2.4]], [2.9, 1.9, 1.3, 1.1], pal, true);
  const tb = T(-3.8, -1), tail = [tb];
  for (let i = 1; i <= 9; i++) {
    const a = 2.5 - P.tail * 0.6 + i * 0.12 * (1 - P.tail * 0.5) + Math.sin(t * 2.2 - i * 0.6) * 0.18;
    tail.push([tail[i - 1][0] + Math.cos(a) * 1.9, tail[i - 1][1] + Math.sin(a) * 1.9]);
  }
  const tp = tail[9], ta = Math.atan2(tp[1] - tail[8][1], tp[0] - tail[8][0]);
  F.begin().tube(tail, tail.map((_, i) => 1.5 - i * 0.11)).poly([[tp[0] + Math.cos(ta + 1.6) * 2, tp[1] + Math.sin(ta + 1.6) * 2], [tp[0] + Math.cos(ta) * 3.4, tp[1] + Math.sin(ta) * 3.4], [tp[0] + Math.cos(ta - 1.6) * 2, tp[1] + Math.sin(ta - 1.6) * 2]]);
  F.paint({ R: 1, mat: () => pal.skin, slope: 1.2 });
  F.begin().poly(TORSO.map(([x, y]) => T(x, y)));
  for (let i = 0; i < 4; i++) F.poly([T(-3.8, -14 + i * 3), T(-6.2, -13 + i * 3), T(-4, -12 + i * 3)]);
  F.bump(...T(2.6, -12), 3, 2.6, 1).bump(...T(1, -5), 3, 2.6, 0.5);
  F.paint({ R: 3, mat: () => pal.skin, jag: stoneJag(0.04), slope: 1.1 });
  for (const line of CRACKS)
    for (const [x, y] of line) {
      if (P.crack > 0.15) F.set(...T(x, y).map(Math.round), P.crack > 0.6 ? pal.crack : mix(pal.skin[2], pal.crack, P.crack));
      else F.shift(...T(x, y), 2);
    }
  paintLimb([leg.n.H, leg.n.K, leg.n.A, [leg.n.A[0] + 3, leg.n.A[1] + 2.4]], [3.1, 2.0, 1.4, 1.15], pal, false);
  claws([leg.n.A[0] + 3.4, leg.n.A[1] + 2.4], 0.2, pal);
  const NB = T(2.4, -16.4), HJ = [NB[0] + Math.cos(P.neck) * 2.4, NB[1] + Math.sin(P.neck) * 2.4], hb = P.head;
  const Hf = (x, y) => {
    const [rx, ry] = turn(x, y, hb);
    return [HJ[0] + rx, HJ[1] + ry];
  };
  const cell = (x, y) => Hf(x, y).map(Math.round);
  for (const [dx, far] of [[1.2, true], [0, false]]) {
    F.begin().tube([[0, -6.2], [-2.4, -8.8], [-5.4, -9.6], [-7.4, -8.2]].map(([x, y]) => Hf(x + dx, y - (far ? 0.3 : 0))), [1.5, 1.15, 0.8, 0.4]);
    F.paint({ R: 1, far: far ? 1 : 0, mat: () => pal.horn, slope: 1.3 });
  }
  const ja = P.jaw * 0.7, jaw = [[0, 0], [5.4, 0.2], [5.0, 1.6], [0.6, 2.0]].map(([x, y]) => turn(x, y, ja)).map(([x, y]) => [x + 1.2, y - 0.4]);
  if (P.jaw > 0.12) {
    F.begin().poly([[1.4, -0.4], [6.6, -0.6], jaw[1], [1.4, 1]].map(([x, y]) => Hf(x, y)));
    const [x0, y0, x1, y1] = F.box;
    for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) if (F.m[iy * F.w + ix]) F.set(F.x0 + ix, F.y0 + iy, pal.mouth);
  }
  F.begin().poly(jaw.map(([x, y]) => Hf(x, y))).paint({ R: 1, mat: () => pal.skin, lift: -0.04 });
  F.begin().ellipse(...Hf(1, -3.6), 4.2, 3.8, hb).poly([[3, -5.2], [5.8, -4.2], [7.4, -2.4], [7.2, -0.8], [5.2, 0], [1, 0]].map(([x, y]) => Hf(x, y)));
  F.poly([[-0.6, -4], [-4.4, -5.6], [-0.4, -2.2]].map(([x, y]) => Hf(x, y)));
  F.bump(...Hf(4, -4.6), 2, 0.9, 1, hb);
  F.paint({ R: 2.2, mat: () => pal.skin, jag: stoneJag(0.04), slope: 1.15 });
  const [ex, ey] = cell(4, -3.6);
  F.shift(ex - 1, ey - 1, 2), F.shift(ex, ey - 1, 2), F.shift(ex + 1, ey - 1, 2);
  F.set(ex, ey, P.glow > 0.2 ? pal.eye : pal.skin[1]), F.set(ex + 1, ey, P.glow > 0.2 ? mix(pal.eye, pal.glow, 0.5) : pal.skin[1]);
  for (const [x, y] of [[5.6, 0], [3.4, 0]]) F.set(...cell(x, y), pal.tooth), F.set(...cell(x, y + 1), pal.tooth);
  F.set(...cell(7, -1.8), pal.skin[1]);
  paintWing(wn, T(-3.8, -4.6), pal, false, P.crack);
  paintLimb([arm.n.S, arm.n.E, arm.n.W], [2.4, 1.8, 1.4], pal, false);
  const ad = Math.atan2(arm.n.W[1] - arm.n.E[1], arm.n.W[0] - arm.n.E[0]);
  claws([arm.n.W[0] + Math.cos(ad) * 1.2, arm.n.W[1] + Math.sin(ad) * 1.2], ad + (1 - P.curl.n) * 0.5, pal, 3, 2.2);
  F.contact();
  F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.3, clipY: P.sink > 0.2 ? 0 : null });
  const air = clamp(-P.y / 30);
  if (o.shadow !== false) softShadow(p, P.x - 1, 0.5, 13 * (1 - air * 0.5), 2.4, pal.shade, 0.42 * (1 - air * 0.6));
  if (P.rubble > 0) {
    const w = 11 * P.rubble;
    for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) {
      const h = Math.round((1 - (x / w) ** 2) * 4 * P.rubble + (rand(x + 40, 3) - 0.5) * 1.4 * P.rubble);
      for (let y = 0; y < h; y++) p.dot(x + 1, -1 - y, y === h - 1 ? base.statue[(x & 1) + 4] : base.statue[2 + ((x + y) & 1)], 1);
    }
  }
  if (o.flash) {
    G.recolor(() => hex("#ffffff"));
    G.draw(p);
    return;
  }
  G.draw(p);
  if (P.glow > 0.2) p.glow(ex + 0.5, ey, 2.5 + P.glow, pal.glow, pal.glowK * Math.min(1.4, P.glow) * 0.6);
  if (P.crack > 0.3) for (const line of CRACKS) p.glow(...T(...line[1]), 4, pal.crack, 0.25 * P.crack);
  if (P.slash != null && P.slash > 0.02 && P.slash < 0.18) {
    const k = (P.slash - 0.02) / 0.16, [wx, wy] = arm.n.W;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) p.dot(wx + 2 - j * 1.4, wy - 2 + i * 1.6 + j * 0.7, pal.tooth, (1 - k) * (1 - j / 4));
  }
  if (P.screech > 0.2) {
    const [mx, my] = Hf(7, 0.6);
    for (let i = 0; i < 2; i++) {
      const k = wrap(t * 2.4 + i * 0.5, 1), R0 = 3 + k * 11;
      for (let a = -0.6; a <= 0.6; a += 0.2) p.dot(mx + Math.cos(a) * R0, my + Math.sin(a) * R0, pal.statue[5], (1 - k) * 0.45 * P.screech);
    }
  }
  for (const e of P.events) {
    if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
    if (e.k === "chips" && e.age >= 0 && e.age < 0.7)
      for (let i = 0; i < 7; i++) {
        const [cx, cy] = T(1, -10), a = -2.6 + rand(15, i) * 2, sp = 16 + rand(16, i) * 22, y = cy + Math.sin(a) * sp * e.age + 90 * e.age * e.age;
        if (y < 0) p.dot(cx + Math.cos(a) * sp * e.age, y, base.statue[3 + (i % 3)], 1);
      }
    if (e.k === "flakes")
      for (let i = 0; i < 6; i++) {
        const k = wrap(e.age * 0.9 + i / 6, 1), [cx, cy] = T(-2 + i * 1.4, -16 + (i % 3) * 4);
        const y = cy + k * k * 22;
        if (y < 0) p.dot(cx + Math.sin(k * 6 + i) * 2, y, base.statue[4 + (i % 2)], 1 - k);
      }
  }
}

export const gargoyleFx = beastFx(
  {
    name: "Gargoyle",
    desc: "A gargoyle in every action: perched with wings folded, prowling, hovering on beating wings, gliding, rising with a screech and diving claws first, chipped, downed, waking from a statue and crumbling back to rubble.",
    tags: ["critter", "monster", "gargoyle", "flying", "loop"],
    size: [120, 104],
    origin: [52, 96],
    duration: REEL_LEN,
    options: { palette: "granite", seed: 1 },
  },
  draw,
);

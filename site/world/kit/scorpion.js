import { Grid, hex, mix, clamp, lerp, ease, smooth, wrap, TAU, spring, rand, shadow as softShadow } from "./deps.js";
import { Form, ik2, turn, tufts, puff } from "./form.js";
import { bump, jerk, lerp2, makeReel, beastFx, cycle, gaitSpeed } from "./rig.js";
import { ramp } from "./ramp.js";

export const PALETTES = {
  wilds: { body: ramp("#b06a3c", 4), leg: ramp("#5a2c18", 4), mark: ramp("#3a1a0e", 4), claw: ramp("#7e3820", 4), sting: ramp("#2a1a10", 4), eye: hex("#1a1010"), glow: hex("#ff9a40"), glowK: 0.25, fang: hex("#e8d8b0"), fangTip: hex("#f4efe0"), rim: hex("#ffc890"), dust: ["#2c2620", "#4a4036", "#76685a", "#a49480"].map(hex), shade: hex("#000000") },
};
export const ACTIONS = { idle: { loop: true }, walk: { loop: true }, run: { loop: true }, wind: {}, strike: { dur: 0.75 }, hurt: { dur: 0.6 }, stun: { loop: true }, die: { dur: 1.8 } };
const LEGS = ["n1", "n2", "n3", "n4", "f1", "f2", "f3", "f4"];
const ROOT = { n1: [2.2, 1.2], n2: [0.8, 1.6], n3: [-0.8, 1.6], n4: [-2.4, 1.2] };
const HOME = { n1: 11, n2: 4, n3: -5, n4: -13, f1: 8.5, f2: 2.5, f3: -3.5, f4: -10.5 };
const LEN = { 1: [6.8, 6.8], 2: [6.6, 6.6], 3: [6.8, 6.6], 4: [7.6, 7.4] };
const TARSUS = 2;
const K = 1.35;
for (const o of [ROOT, LEN]) for (const k in o) o[k] = o[k].map((v) => v * K);
for (const k in HOME) HOME[k] *= K;
const OFF = { n1: 0, n3: 0, f2: 0, f4: 0, n2: 0.5, n4: 0.5, f1: 0.5, f3: 0.5 };
const GAITS = {
  walk: { off: OFF, duty: 0.58, L: 8, lift: Object.fromEntries(LEGS.map((k) => [k, 2.6])), cad: 0.44 },
  run: { off: OFF, duty: 0.5, L: 13, lift: Object.fromEntries(LEGS.map((k) => [k, 3.6])), cad: 0.28 },
};
export const gaitFor = (speed) => (speed < 36 ? "walk" : "run");
export const groundSpeed = (state, speed = null) => gaitSpeed(GAITS[state], speed);

function base() {
  return { x: 0, y: 0, tilt: 0, glow: 1, curl: 0, flip: 0, claw: 0.2, reach: 0, cock: 0, sting: 0, sway: 0, slack: 0, feet: Object.fromEntries(LEGS.map((k) => [k, [HOME[k], 0]])), events: [] };
}
const ACT = {
  idle(P, st, t) {
    const D = 4, u = wrap(st, D);
    P.sway = Math.sin((TAU * t) / 2.2);
    P.cock = 0.1 * Math.sin((TAU * t) / 3.1);
    P.y = 0.2 * Math.sin((TAU * t) / 2.2);
    P.claw = 0.2 + 0.5 * Math.max(0, Math.sin(t * 8)) * bump(u, 1.2, 2.2);
    P.reach = 0.3 * bump(u, 2.6, 3.6);
    const lh = bump(u, 3.0, 3.4);
    P.feet.n4 = [HOME.n4 + 1.2 * lh, -1.6 * lh];
  },
  walk(P, st, t, o) {
    const { ph } = cycle(P, GAITS.walk, HOME, t, o.speed);
    P.y = -0.3 * Math.abs(Math.sin(2 * TAU * ph));
    P.sway = 0.5 * Math.sin(2 * TAU * ph - 0.8);
    P.claw = 0.3;
  },
  run(P, st, t, o) {
    cycle(P, GAITS.run, HOME, t, o.speed, (leg, { p }) => {
      if (leg[0] === "n" && p < 0.2) P.events.push({ k: "dust", x: HOME[leg] + GAITS.run.L / 2, y: 0, age: p * GAITS.run.cad, life: 0.25, size: 1.2, seed: leg.charCodeAt(1) + Math.floor(t / GAITS.run.cad) * 5, vx: -GAITS.run.L / (GAITS.run.duty * GAITS.run.cad) });
    });
    Object.assign(P, { y: -0.6, tilt: 0.04, claw: 0.1, cock: -0.15, sway: 0.4 * Math.sin(t * 20) });
  },
  wind(P, st, t, o) {
    const dur = o.dur ?? 0.8, u = clamp(st / dur), e = ease.outCubic(u), tr = smooth(0.6, 1, u);
    Object.assign(P, { cock: e + Math.sin(t * 40) * 0.05 * tr, claw: lerp(0.2, 1, e), reach: lerp(0, 0.6, e), tilt: -0.12 * e, x: -1.6 * e, y: -0.6 * e, glow: 1 + 1.2 * e });
    P.feet.n4 = [HOME.n4 - 1.4 * e, 0];
    P.feet.f4 = [HOME.f4 - 1.2 * e, 0];
  },
  strike(P, st, t, o) {
    const T1 = 0.09, T2 = 0.26, T3 = 0.75, tr = o.travel ?? 1, X = lerp(1.5, 6, tr);
    if (st < T1) {
      const k = ease.outQuad(st / T1);
      Object.assign(P, { x: lerp(-1.6, X, k), tilt: lerp(-0.12, 0.08, k), cock: lerp(1, -0.2, k), sting: k, claw: lerp(1, 0, k), reach: lerp(0.6, 1, k), glow: 2.2 });
    } else if (st < T2) {
      const a = (st - T1) / (T2 - T1);
      Object.assign(P, { x: X, tilt: 0.08, cock: -0.2, sting: 1 - 0.1 * Math.sin(a * TAU * 2), claw: 0, reach: 1, glow: 2 });
    } else {
      const r = ease.inOutSine(smooth(T2, T3, st));
      Object.assign(P, { x: lerp(X, 0, r), tilt: lerp(0.08, 0, r), cock: lerp(-0.2, 0, r), sting: lerp(0.9, 0, r), claw: lerp(0, 0.2, r), reach: lerp(1, 0, r), glow: lerp(2, 1, r) });
    }
    for (const leg of LEGS) P.feet[leg] = [HOME[leg] + P.x * (Number(leg[1]) <= 2 ? 0.8 : 0.4), -1.4 * bump(st, 0.26 + Number(leg[1]) * 0.05, 0.5 + Number(leg[1]) * 0.05)];
    P.snap = st - T1;
  },
  hurt(P, st) {
    const imp = st < 0.05 ? st / 0.05 : spring(st - 0.05, 2.2, 7);
    Object.assign(P, { x: -2.4 * imp, y: 0.8 * Math.max(0, imp), tilt: -0.15 * imp, cock: 0.4 * imp, claw: 0.8 * Math.max(0, imp), reach: -0.3 * imp });
    for (const k of LEGS) P.feet[k] = [HOME[k] + (HOME[k] > 0 ? 1.5 : -1.5) * Math.max(0, imp), 0];
  },
  stun(P, st, t) {
    Object.assign(P, { y: 1.4, tilt: 0.06, cock: -0.3 + 0.08 * Math.sin(t * 2), claw: 0.5, slack: 0.4, glow: 0.4 });
    for (const [i, k] of LEGS.entries()) {
      const tw = Math.max(0, Math.sin(t * (5 + i * 1.7) + i * 2)) ** 6;
      P.feet[k] = [HOME[k] + (HOME[k] > 0 ? 1 : -1), -1.8 * tw];
    }
  },
  die(P, st) {
    const flip = ease.inOutSine(smooth(0.05, 0.45, st)), curl = ease.outCubic(smooth(0.25, 1.0, st));
    Object.assign(P, { flip, y: 2.6 * flip, curl, claw: 0.6, slack: ease.inOutSine(smooth(0.2, 0.9, st)), glow: 1 - smooth(0.3, 1.3, st) });
    P.twitch = 0.6 * (jerk(st - 1.1, 5) + 0.6 * jerk(st - 1.45, 6));
    if (st > 0.4) P.events.push({ k: "dust", x: 0, y: 0, age: st - 0.42, life: 0.5, size: 3, seed: 13, vx: 0 });
  },
};
const REEL_PARTS = [["idle", 4], ["walk", 1.7], ["run", 1.04], ["idle", 0.6], ["wind", 0.8], ["strike", 0.85], ["idle", 0.8], ["hurt", 0.6], ["idle", 0.4], ["stun", 1.8], ["idle", 0.6], ["die", 2]];
export const { REEL, REEL_LEN, reelAt } = makeReel(REEL_PARTS);
export function poseOf(o, t) {
  let state = o.state, st = o.st ?? 0, dur = o.dur;
  if (state == null) [state, st, dur] = reelAt(t);
  if (state === "move") state = gaitFor(o.speed ?? 24);
  if (!ACT[state]) state = "idle";
  const P = base();
  ACT[state](P, st, t, { ...o, dur: dur ?? o.dur, speed: o.state ? o.speed : null });
  return { state, P, st };
}

const GW = 100, GH = 80, GX = -44, GY = -74;
const G = new Grid(GX, GY, GW, GH), F = new Form(GX, GY, GW, GH);
function bodyOf(P) {
  const C = [P.x + 2 * K, -5.2 * K + P.y], tilt = P.tilt, sy = 1 - 2 * P.flip;
  const head = (x, y) => { const [rx, ry] = turn(x * K, y * K * sy, tilt); return [C[0] + rx, C[1] + ry]; };
  return { C, head, tilt, sy };
}
function legOf(P, B, k) {
  const i = Number(k[1]), far = k[0] === "f", [rx, ry] = ROOT["n" + i], root = B.head(rx - (far ? 0.5 : 0), ry - (far ? 0.6 : 0));
  const [l1, l2] = LEN[i];
  let [fx, fy] = P.feet[k];
  if (P.curl) {
    const tuck = [root[0] + (i <= 2 ? 2 : -2), root[1] + (P.flip > 0.5 ? -4 : 3)];
    const tw = P.twitch ? P.twitch * Math.sin(i * 2.1 + (far ? 1 : 0)) * 2 : 0;
    [fx, fy] = lerp2([fx, fy], [tuck[0] + tw, tuck[1] - Math.abs(tw)], P.curl);
  }
  const side = fx >= root[0] ? 1 : -1, ank = [fx - side * 0.8 * K, fy - TARSUS * K * (P.flip ? -0.6 : 1)];
  const { j, e } = ik2(root[0], root[1], ank[0], ank[1], l1, l2, (side > 0 ? -1 : 1) * (P.flip > 0.5 ? -1 : 1));
  return { k, i, far, root, knee: j, ank: e, tip: [e[0] + (fx - ank[0]), e[1] + (fy - ank[1])] };
}
function paintLeg(L, pal) {
  const { root, knee, ank, tip } = L;
  F.begin().tube([root, knee, ank, tip], [1.1, 0.85, 0.6, 0.4]).ellipse(knee[0], knee[1], 1.05, 1.05);
  F.paint({ R: 0.9, far: L.far ? 1 : 0, slope: 1.3, mat: (x, y) => (Math.hypot(x - knee[0], y - knee[1]) < 0.9 ? pal.mark : pal.leg) });
}
function tailOf(P, B) {
  const pts = [B.head(-10.4, -1.6)], seg = [3.8, 3.6, 3.4, 3.2, 3].map((v) => v * K);
  let a = lerp(-1.75 - 0.3 * P.cock, -0.85, P.sting) + B.tilt;
  const curl = lerp(0.5 + 0.08 * P.cock, 0.34, P.sting);
  for (let i = 0; i < 5; i++) {
    if (i) a += curl + 0.035 * P.sway * i;
    const sa = lerp(a, 3.05 + i * 0.04, P.slack);
    const [px, py] = pts[i];
    pts.push([px + Math.cos(sa) * seg[i], py + Math.sin(sa) * seg[i] * B.sy]);
  }
  return pts;
}
function paintTail(P, B, pal) {
  const pts = tailOf(P, B), n = pts.length - 1;
  F.begin().tube(pts, [2.3, 2.1, 1.85, 1.65, 1.45, 1.3]);
  for (let i = 1; i < n; i++) F.ellipse(pts[i][0], pts[i][1], 1.9 - i * 0.1, 1.9 - i * 0.1);
  F.paint({ R: 1.3, slope: 1.25, mat: (x, y) => { let b = 0, bd = 1e9; pts.forEach(([px, py], i) => { const d = (x - px) ** 2 + (y - py) ** 2; if (d < bd) (bd = d), (b = i); }); return b > 0 && b < n && bd < 0.5 ? pal.mark : pal.body; } });
  const [ex, ey] = pts[n], [qx, qy] = pts[n - 1], dir = Math.atan2(ey - qy, ex - qx), bulb = [ex + Math.cos(dir) * 1.8, ey + Math.sin(dir) * 1.8];
  F.begin().ellipse(bulb[0], bulb[1], 2.6, 2, dir).paint({ R: 1.2, mat: () => pal.claw });
  const s1 = [bulb[0] + Math.cos(dir + 0.5) * 2.8, bulb[1] + Math.sin(dir + 0.5) * 2.8], s2 = [s1[0] + Math.cos(dir + 1.4) * 2.6, s1[1] + Math.sin(dir + 1.4) * 2.6];
  F.begin().tube([bulb, s1, s2], [1, 0.6, 0.2]).paint({ R: 0.7, slope: 1.4, mat: () => pal.sting });
  return s2;
}
function paintBody(P, B, pal) {
  F.begin();
  for (let i = 0; i < 6; i++) F.ellipse(...B.head(-1.6 - i * 1.65, -0.6 - Math.sin(i * 0.5) * 0.3), 2.4 * K, (2.5 - i * 0.12) * K, B.tilt);
  F.ellipse(...B.head(2.6, -0.4), 4.2 * K, 2.6 * K, B.tilt).poly([B.head(5.6, -1.6), B.head(7.2, 0), B.head(5.6, 1.4)]);
  F.bump(...B.head(-4, -2.2), 5, 1.2, 0.7, B.tilt).bump(...B.head(2.4, -2), 3, 1, 0.6, B.tilt);
  F.paint({ R: 2.4, slope: 1.15, mat: (x, y) => { const [u] = turn(x - B.C[0], y - B.C[1], -B.tilt); return u < -0.6 && wrap((u + 0.8) / 1.65, 1) < 0.22 ? pal.mark : pal.body; } });
}
function paintClaw(P, B, pal, far) {
  const sh = B.head(5, far ? 0.2 : 0.8), r = P.reach, dz = far ? -0.8 : 0;
  const el = [sh[0] + (2.4 + r * 1.6) * K, sh[1] + (-3.4 - r * 0.8 + dz) * K], wr = [el[0] + (2.8 + r * 2.4) * K, el[1] + (1.8 - r * 0.4) * K];
  const a = Math.atan2(wr[1] - el[1], wr[0] - el[0]) - 0.35 + 0.25 * r, hand = [wr[0] + Math.cos(a) * 2.6 * K, wr[1] + Math.sin(a) * 2.6 * K], op = 0.12 + 0.6 * P.claw;
  F.begin().tube([sh, el, wr], [1.2, 1.05, 1.3]).ellipse(hand[0], hand[1], 3.6, 2.6, a);
  const fA = [hand[0] + Math.cos(a - op) * 5.2, hand[1] + Math.sin(a - op) * 5.2], fB = [hand[0] + Math.cos(a + op * 0.7) * 4.4, hand[1] + Math.sin(a + op * 0.7) * 4.4];
  F.tube([lerp2(hand, fA, 0.2), lerp2(hand, fA, 0.7), fA], [1.5, 1, 0.35]).tube([lerp2(hand, fB, 0.2), fB], [1.2, 0.35]);
  F.bump(hand[0], hand[1] - 0.8, 2, 1.2, 0.8, a);
  F.paint({ R: 1.4, far: far ? 1 : 0, slope: 1.25, mat: (x, y) => (Math.hypot(x - el[0], y - el[1]) < 0.9 ? pal.mark : pal.claw) });
  return fA;
}

export function draw(p, o, t) {
  const pal = typeof o.palette === "object" && o.palette?.body ? o.palette : PALETTES[o.palette] ?? PALETTES.wilds;
  const { state, P } = poseOf(o, t), B = bodyOf(P);
  F.clear();
  const legs = Object.fromEntries(LEGS.map((k) => [k, legOf(P, B, k)]));
  for (const k of ["f4", "f3", "f2", "f1"]) paintLeg(legs[k], pal);
  paintClaw(P, B, pal, true);
  paintBody(P, B, pal);
  for (const k of ["n4", "n3", "n2", "n1"]) paintLeg(legs[k], pal);
  const tip = paintTail(P, B, pal);
  const claw = paintClaw(P, B, pal, false);
  const eyes = [B.head(3.4, -2.4), B.head(4.2, -2.2)].map((q) => q.map(Math.round));
  for (const [ex, ey] of eyes) F.set(ex, ey, P.glow > 0.2 ? pal.eye : pal.body[2]);
  F.contact();
  F.resolve(G, { lights: o.lights, rim: pal.rim, rimK: 0.3 });
  if (o.shadow !== false) softShadow(p, P.x - 2, 0.5, 20, 2.4, pal.shade, 0.42);
  if (o.flash) { G.recolor(() => hex("#ffffff")); G.draw(p); return; }
  G.draw(p);
  if (P.glow > 1.2) p.glow(tip[0], tip[1], 2 + P.glow, pal.glow, pal.glowK * P.glow);
  if (P.snap != null && P.snap >= -0.01 && P.snap < 0.12) {
    const k = clamp(P.snap / 0.12);
    for (let i = 0; i < 4; i++) p.dot(tip[0] - i * 1.2, tip[1] - 3 - i * 1.5 + k * 3, pal.fangTip, (1 - k) * (1 - i / 4));
    for (let i = 0; i < 3; i++) p.dot(claw[0] + 1 + i, claw[1] + (i - 1), pal.fangTip, 1 - k);
  }
  for (const e of P.events) if (e.k === "dust") puff(p, e.x, e.y, e.age, e.life, e.seed, e.size, pal.dust, e.vx);
}
export const scorpionFx = beastFx({ name: "Scorpion", desc: "A great scorpion in every action: the tail swaying over its back and the pincers working, scuttling, running, the tail cocked back and the pincers open, the sting over its head and down, hurt, dazed, and dead on its back.", tags: ["critter", "monster", "scorpion", "beast", "loop"], size: [GW, GH], origin: [-GX, -GY], duration: REEL_LEN, options: { palette: "wilds", seed: 1 } }, draw);
